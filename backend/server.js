require('dotenv').config();
const crypto = require('crypto');
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { PrismaClient } = require('@prisma/client');
const { createDiscord } = require('./discord');
const { setupScreen, readScreen } = require('./pantalla');

const app = express();
const prisma = new PrismaClient();
const discord = createDiscord(prisma); // avisos en Discord (ver discord.js)
const PORT = process.env.PORT || 3000;

// =====================================================================
//  CONFIGURACIÓN DE SEGURIDAD
//  Configura estas variables en Render (Environment):
//    ADMIN_USER      usuario del administrador principal (por defecto "admin")
//    ADMIN_PASSWORD  contraseña del administrador principal
//    JWT_SECRET      texto largo y aleatorio para firmar las sesiones
//    USERS_PANEL_PASSWORD  (opcional) clave para abrir "Cuentas registradas".
//                          Si no existe, la clave se crea desde el propio Panel Admin
//                          y se guarda cifrada en la base de datos.
// =====================================================================
const USERS_PANEL_PASSWORD = process.env.USERS_PANEL_PASSWORD || '';
const ADMIN_USER = (process.env.ADMIN_USER || 'admin').toLowerCase();
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '';
if (!ADMIN_PASSWORD) {
  console.warn('[seguridad] ADMIN_PASSWORD no está configurada: el login de administrador está desactivado.');
}

let JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  JWT_SECRET = crypto.randomBytes(48).toString('hex');
  console.warn('[seguridad] JWT_SECRET no está configurada: se usa una clave temporal y las sesiones se cerrarán al reiniciar el servidor.');
}
const TOKEN_TTL = '7d';
const BCRYPT_ROUNDS = 10;
const DEFAULT_AVATAR = 'https://i.imgur.com/6VBx3io.png';
const PRIVILEGED = ['ADMIN', 'MODERATOR'];
const DEFAULT_TAGS = [{ name: 'VIP', color: '#c92a52' }, { name: 'PRO', color: '#800020' }];

app.set('trust proxy', 1); // Render está detrás de un proxy: así se ve la IP real
app.disable('x-powered-by');
app.use(cors());
// Un torneo grande (muchas rondas y fotos) pesa más que el resto de los datos
app.use('/api/events', express.json({ limit: '8mb' }));
app.use(express.json({ limit: '1mb' }));

// =====================================================================
//  TIEMPO REAL: cada cambio guardado sube la "versión" de los datos.
//  Las páginas abiertas consultan /api/sync cada pocos segundos y, si la
//  versión cambió, vuelven a cargar todo. Así todos ven lo mismo.
// =====================================================================
let dataVersion = Date.now();
app.use((req, res, next) => {
  const readOnly = req.method === 'GET' || req.path === '/api/users/login' || req.path.startsWith('/api/admin/') ||
    req.path.startsWith('/api/live/screen'); // esas rutas avisan solas cuando algo cambia
  if (!readOnly) {
    res.on('finish', () => {
      if (res.statusCode < 400) dataVersion++;
    });
  }
  next();
});

// =====================================================================
//  HELPERS
// =====================================================================
const userInclude = { tierRanks: { include: { tier: true } }, tags: true };

// Nunca se devuelve la contraseña (ni cifrada) al navegador
function publicUser(user) {
  if (!user) return user;
  const { password, ...rest } = user;
  return rest;
}

function isHashed(value) {
  return typeof value === 'string' && /^\$2[aby]\$\d{2}\$/.test(value);
}

function safeEqual(a, b) {
  const ba = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  return ba.length === bb.length && crypto.timingSafeEqual(ba, bb);
}

function hashPassword(plain) {
  return bcrypt.hash(plain, BCRYPT_ROUNDS);
}

// Compara la contraseña; si en la base todavía estaba en texto plano, la cifra al vuelo
async function verifyPassword(user, plain) {
  if (isHashed(user.password)) return bcrypt.compare(plain, user.password);
  if (!safeEqual(user.password, plain)) return false;
  await prisma.user.update({ where: { id: user.id }, data: { password: await hashPassword(plain) } });
  return true;
}

function signToken(payload) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: TOKEN_TTL });
}

function normalizeRole(r) {
  const v = String(r || '').trim().toUpperCase().replace(/^ROLE_/, '');
  if (v === 'MODERATOR' || v === 'MODERADOR' || v === 'MOD') return 'MODERATOR';
  if (v === 'ADMIN' || v === 'ADMINISTRATOR' || v === 'ADMINISTRADOR') return 'ADMIN';
  return 'USER';
}

function cleanText(value, max) {
  if (typeof value !== 'string') return undefined;
  return value.trim().slice(0, max);
}

function isHexColor(c) {
  return typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c);
}

// El historial guarda el torneo tal cual, sin el "Retroceder" (es local y pesado)
function historyPayload(evt) {
  const { historyStates, ...rest } = evt || {};
  return rest;
}

function isValidAvatar(url) {
  if (typeof url !== 'string' || url.length > 2_000_000) return false;
  return /^https?:\/\//i.test(url) || /^data:image\/(png|jpe?g|gif|webp);base64,/i.test(url);
}

// =====================================================================
//  AUTENTICACIÓN
// =====================================================================
// Lee el token "Authorization: Bearer ..." y carga el usuario con su rol ACTUAL de la base
async function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Debes iniciar sesión' });

  let payload;
  try {
    payload = jwt.verify(token, JWT_SECRET);
  } catch (e) {
    return res.status(401).json({ error: 'Tu sesión expiró. Vuelve a iniciar sesión.' });
  }

  try {
    if (payload.admin) {
      req.auth = { id: 0, role: 'ADMIN', nickname: 'Admin' };
      return next();
    }
    const user = await prisma.user.findUnique({ where: { id: Number(payload.sub) } });
    if (!user) return res.status(401).json({ error: 'La cuenta ya no existe' });
    req.auth = { id: user.id, role: normalizeRole(user.role), nickname: user.nickname };
    next();
  } catch (error) {
    console.error('Error verificando sesión:', error);
    res.status(500).json({ error: 'Error verificando la sesión' });
  }
}

// Administrador y moderador tienen los mismos permisos (igual que en la página)
function requirePrivileged(req, res, next) {
  if (!PRIVILEGED.includes(req.auth.role)) {
    return res.status(403).json({ error: 'No tienes permisos para esta acción' });
  }
  next();
}

// El propio usuario o un admin/moderador
function requireSelfOrPrivileged(req, res, next) {
  if (PRIVILEGED.includes(req.auth.role) || String(req.auth.id) === String(req.params.id)) return next();
  return res.status(403).json({ error: 'No tienes permisos para esta acción' });
}

const staff = [authenticate, requirePrivileged];

// Límite de intentos de login: 10 fallos cada 15 minutos por IP + nickname
const loginAttempts = new Map();
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_MAX_FAILS = 10;

function loginKey(req) {
  return `${req.ip}|${String(req.body?.nickname || '').toLowerCase()}`;
}
function isLoginBlocked(key) {
  const entry = loginAttempts.get(key);
  if (!entry) return false;
  if (Date.now() - entry.first > LOGIN_WINDOW_MS) {
    loginAttempts.delete(key);
    return false;
  }
  return entry.count >= LOGIN_MAX_FAILS;
}
function registerLoginFail(key) {
  const entry = loginAttempts.get(key);
  if (!entry || Date.now() - entry.first > LOGIN_WINDOW_MS) {
    loginAttempts.set(key, { count: 1, first: Date.now() });
  } else {
    entry.count++;
  }
}
setInterval(() => {
  const now = Date.now();
  for (const [k, v] of loginAttempts) if (now - v.first > LOGIN_WINDOW_MS) loginAttempts.delete(k);
}, LOGIN_WINDOW_MS).unref();

// =====================================================================
//  RUTAS PÚBLICAS
// =====================================================================
app.get('/api/health', (req, res) => {
  res.json({ message: "Backend OK" });
});

app.get('/api/sync', (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ v: dataVersion });
});

// GET: Transmisión en vivo
function liveJson(row) {
  if (!row) return null;
  const screen = readScreen(row); // ventana transmitida desde la página: no tiene enlace
  return {
    on: row.on, name: row.name, title: row.title, url: screen ? '' : row.url, avatar: row.avatar, ts: new Date(row.updatedAt).getTime(),
    ...(screen && { screen: { id: screen.session, audio: screen.audio } })
  };
}
app.get('/api/live', async (req, res) => {
  try {
    res.set('Cache-Control', 'no-store');
    res.json(liveJson(await prisma.liveStream.findUnique({ where: { id: 1 } })));
  } catch (error) {
    console.error("Error al obtener la transmisión:", error);
    res.status(500).json({ error: "Error al obtener la transmisión" });
  }
});

// GET: Pestañas con sus Tiers asociados
app.get('/api/tabs', async (req, res) => {
  try {
    const tabs = await prisma.modeTab.findMany({
      include: { tiers: { orderBy: { order: 'asc' } } },
      orderBy: { id: 'asc' }
    });
    res.json(tabs);
  } catch (error) {
    console.error("Error al obtener pestañas:", error);
    res.status(500).json({ error: "Error al obtener pestañas" });
  }
});

// GET: Usuarios (sin contraseñas)
app.get('/api/users', async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      include: userInclude,
      orderBy: { createdAt: 'desc' }
    });
    const [frames, covers, countries] = await Promise.all([equippedFrames(), profileCovers(), userCountries()]);
    res.json(users.map(u => ({ ...publicUser(u), frame: frames.get(u.id) || null, cover: covers.get(u.id) || null, country: countries.get(u.id) || null })));
  } catch (error) {
    console.error("Error al obtener usuarios:", error);
    res.status(500).json({ error: "Error al obtener la lista de usuarios" });
  }
});

// GET: Familias/Clanes
app.get('/api/clans', async (req, res) => {
  try {
    const clans = await prisma.clan.findMany({ orderBy: { name: 'asc' } });
    res.json(clans.filter(c => !String(c.name).startsWith('__LIVE__')));
  } catch (error) {
    console.error("Error al obtener familias:", error);
    res.status(500).json({ error: "Error al obtener familias" });
  }
});

// GET: Tiers globales
app.get('/api/tiers', async (req, res) => {
  try {
    const tiers = await prisma.tier.findMany({
      include: { tab: true },
      orderBy: [{ order: 'asc' }, { id: 'asc' }]
    });
    res.json(tiers);
  } catch (error) {
    console.error("Error al obtener tiers:", error);
    res.status(500).json({ error: "Error al obtener tiers" });
  }
});

// GET: Etiquetas
app.get('/api/tags', async (req, res) => {
  try {
    const tags = await prisma.tag.findMany({ orderBy: { id: 'asc' } });
    res.json(tags);
  } catch (error) {
    console.error("Error al obtener etiquetas:", error);
    res.status(500).json({ error: "Error al obtener etiquetas" });
  }
});

// GET: Historial de torneos finalizados (más reciente primero)
app.get('/api/events/history', async (req, res) => {
  try {
    res.set('Cache-Control', 'no-store');
    const rows = await prisma.eventHistory.findMany({ orderBy: { finishedAt: 'desc' } });
    const list = [];
    for (const row of rows) {
      try {
        list.push({ ...JSON.parse(row.data), id: row.eventId, finishedAt: row.finishedAt });
      } catch (e) { /* fila dañada: se omite */ }
    }
    res.json(list);
  } catch (error) {
    console.error("Error al obtener historial:", error);
    res.status(500).json({ error: "Error al obtener el historial" });
  }
});

// ----- Torneos en curso: cada uno es una fila de Event y se identifica por el "id" de sus datos
async function activeEventRows() {
  const rows = await prisma.event.findMany({ orderBy: { updatedAt: 'desc' } });
  const list = [];
  for (const row of rows) {
    try {
      const data = JSON.parse(row.data);
      if (data && data.id) list.push({ rowId: row.id, data });
    } catch (e) { /* fila dañada: se omite */ }
  }
  return list;
}

const eventChampion = (e) =>
  (e.playoffs && e.playoffs.champion) || (e.direct && e.direct.champion) || (e.winners && e.winners[0]) || null;

// Un torneo con campeón entra solo al historial, aunque nadie pulse "Finalizar y Guardar".
// Si después se deshace al campeón, sale del historial hasta que haya uno de nuevo.
async function syncHistory(evt, previous) {
  const eventId = String(evt.id);
  try {
    if (eventChampion(evt)) {
      const { _rev, ...payload } = historyPayload(evt);
      const title = cleanText(String(evt.title), 200) || 'Torneo';
      const data = JSON.stringify({ ...payload, id: eventId, status: 'FINISHED' });
      await prisma.eventHistory.upsert({ where: { eventId }, update: { title, data }, create: { eventId, title, data } });
    } else if (previous && eventChampion(previous)) {
      await prisma.eventHistory.deleteMany({ where: { eventId } });
    }
  } catch (error) {
    console.error('No se pudo actualizar el historial:', error);
  }
}

// Al iniciar: recupera los torneos que ya tenían campeón y nadie guardó en el historial
async function recoverFinishedEvents() {
  try {
    for (const { data } of await activeEventRows()) await syncHistory(data);
  } catch (error) {
    console.error('No se pudieron revisar los torneos terminados:', error);
  }
}

// Datos cortos para la lista (sin rondas ni avatares)
function eventSummary(e) {
  const champion = eventChampion(e);
  return {
    id: e.id,
    type: e.type || 'SWISS',
    title: e.title,
    status: e.status,
    round: e.currentRound || 0,
    rounds: (e.type === 'SCORE' ? e.totalRounds : e.maxSwissRounds) || 0,
    players: (e.participants || []).filter(p => p.id !== 'bot-bye').length,
    champion: champion ? champion.name : null,
    rev: e._rev || 0
  };
}

// GET: Lista de torneos en curso
app.get('/api/events/active/list', async (req, res) => {
  try {
    res.set('Cache-Control', 'no-store');
    res.json((await activeEventRows()).map(r => eventSummary(r.data)));
  } catch (error) {
    console.error("Error al obtener los torneos:", error);
    res.status(500).json({ error: "Error al obtener los torneos" });
  }
});

// GET: Un torneo en curso completo
app.get('/api/events/active/:id', async (req, res) => {
  try {
    const found = (await activeEventRows()).find(r => String(r.data.id) === req.params.id);
    if (!found) return res.status(404).json({ error: "Ese torneo ya no está en curso" });
    res.set('Cache-Control', 'no-store');
    res.json(found.data);
  } catch (error) {
    console.error("Error al obtener el torneo:", error);
    res.status(500).json({ error: "Error al obtener el torneo" });
  }
});

// ----- Vista previa de un link de torneo en WhatsApp, Discord, Facebook...
// Vercel manda aquí solo a los robots que arman la tarjeta (ver frontend/vercel.json).
const SITE_URL = (process.env.SITE_URL || 'https://userhub-app-frontend.vercel.app').replace(/\/+$/, '');
const escapeAttr = (s) => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

// Mismo formato de link que frontend/rutas.js
function eventIdFromSegment(seg) {
  const cut = seg.indexOf('~');
  if (cut >= 0) return seg.slice(cut + 1);
  const code = seg.split('-').pop();
  return /^[0-9a-z]{7,9}$/.test(code) ? 'evt-' + parseInt(code, 36) : seg;
}

async function shareInfo(id) {
  const active = (await activeEventRows()).find(r => String(r.data.id) === id);
  const past = active ? null : await prisma.eventHistory.findUnique({ where: { eventId: id } });
  const evt = active ? active.data : (past && { ...JSON.parse(past.data), status: 'FINISHED' });
  if (!evt) return null;
  const { title, status, players, champion } = eventSummary(evt);
  const state = champion ? `Ganador: ${champion}` : status === 'SETUP' ? 'En inscripción' : status === 'FINISHED' ? 'Finalizado' : 'En vivo';
  return { title, text: `${state}. ${players} ${players === 1 ? 'jugador' : 'jugadores'}. Mira los versus y resultados.` };
}

app.get('/share/torneos/:torneo', async (req, res) => {
  let info = null;
  try {
    info = await shareInfo(eventIdFromSegment(req.params.torneo));
  } catch (error) {
    console.error('Error en la vista previa del torneo:', error);
  }
  const title = escapeAttr(info ? info.title : '7AU Esports');
  const text = escapeAttr(info ? info.text : 'Ranking oficial, tablas de Tiers y torneos en vivo.');
  const url = escapeAttr(`${SITE_URL}/torneos/${encodeURIComponent(req.params.torneo)}`);
  res.set('Cache-Control', 'no-store').type('html').send(`<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8"><title>${title}</title>
<meta property="og:type" content="website"><meta property="og:site_name" content="7AU Esports">
<meta property="og:title" content="${title}"><meta property="og:description" content="${text}">
<meta property="og:url" content="${url}"><meta property="og:image" content="${escapeAttr(SITE_URL)}/logo.jpg">
</head><body><a href="${url}">${title}</a></body></html>`);
});

// GET: El torneo con el último cambio (lo usan las páginas que siguen abiertas con la versión anterior)
app.get('/api/events/active', async (req, res) => {
  try {
    const rows = await activeEventRows();
    res.json(rows.length ? rows[0].data : null);
  } catch (error) {
    console.error("Error al obtener evento activo:", error);
    res.status(500).json({ error: "Error al obtener evento activo" });
  }
});

// =====================================================================
//  REGISTRO, LOGIN Y SESIÓN
// =====================================================================
// POST: Registrar Usuario
app.post('/api/users', async (req, res) => {
  const nickname = cleanText(req.body?.nickname, 32);
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const genero = cleanText(req.body?.genero, 20);
  const country = req.body?.country;

  if (!nickname || !password) {
    return res.status(400).json({ error: "Nickname y contraseña obligatorios" });
  }
  if (password.length < 4 || password.length > 72) {
    return res.status(400).json({ error: "La contraseña debe tener entre 4 y 72 caracteres" });
  }
  if (nickname.toLowerCase() === ADMIN_USER || nickname.toLowerCase() === 'admin') {
    return res.status(400).json({ error: "Ese nickname está reservado" });
  }

  if (country && !COUNTRY_IDS.has(country)) return res.status(400).json({ error: "Ese país no está en la lista" });

  try {
    const exists = await prisma.user.findFirst({
      where: { nickname: { equals: nickname, mode: 'insensitive' } },
      select: { id: true }
    });
    if (exists) return res.status(400).json({ error: "El nickname ya se encuentra registrado" });

    const newUser = await prisma.user.create({
      data: {
        nickname,
        password: await hashPassword(password),
        nombres: nickname,
        modo: 'NORMAL',
        familia: 'Sin Familia / Ninguno',
        genero: genero || 'Otros',
        avatar: DEFAULT_AVATAR,
        role: 'USER'
      },
      include: userInclude
    });
    // Si el país no se pudo guardar, la cuenta ya existe igual: se elige luego en el perfil
    if (country) await saveCountry(newUser.id, country).catch(error => console.error('No se pudo guardar el país:', error.message));
    const token = signToken({ sub: newUser.id });
    res.status(201).json({ ...publicUser(newUser), token });
  } catch (error) {
    res.status(400).json({ error: "El nickname ya se encuentra registrado" });
  }
});

// POST: Login (usuarios y administrador principal)
app.post('/api/users/login', async (req, res) => {
  const nickname = cleanText(req.body?.nickname, 64);
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (!nickname || !password) return res.status(400).json({ error: "Faltan credenciales" });

  const key = loginKey(req);
  if (isLoginBlocked(key)) {
    return res.status(429).json({ error: "Demasiados intentos. Espera 15 minutos e inténtalo de nuevo." });
  }

  try {
    if (nickname.toLowerCase() === ADMIN_USER) {
      if (ADMIN_PASSWORD && safeEqual(password, ADMIN_PASSWORD)) {
        loginAttempts.delete(key);
        return res.json({
          message: "Login admin exitoso",
          token: signToken({ admin: true }),
          user: { id: 0, nickname: 'Admin', nombres: 'Administrador Principal', genero: 'Otros', avatar: DEFAULT_AVATAR, role: 'ADMIN' }
        });
      }
      registerLoginFail(key);
      return res.status(401).json({ error: "Nickname o contraseña incorrectos" });
    }

    const user = await prisma.user.findFirst({
      where: { nickname: { equals: nickname, mode: 'insensitive' } },
      include: userInclude
    });

    if (user && await verifyPassword(user, password)) {
      loginAttempts.delete(key);
      return res.json({ message: "Login exitoso", token: signToken({ sub: user.id }), user: publicUser(user) });
    }
    registerLoginFail(key);
    res.status(401).json({ error: "Nickname o contraseña incorrectos" });
  } catch (error) {
    console.error("Error en login:", error);
    res.status(500).json({ error: "Error en login" });
  }
});

// GET: Usuario de la sesión actual
app.get('/api/me', authenticate, async (req, res) => {
  if (req.auth.id === 0) {
    return res.json({ id: 0, nickname: 'Admin', nombres: 'Administrador Principal', genero: 'Otros', avatar: DEFAULT_AVATAR, role: 'ADMIN' });
  }
  try {
    const user = await prisma.user.findUnique({ where: { id: req.auth.id }, include: userInclude });
    res.json(publicUser(user));
  } catch (error) {
    res.status(500).json({ error: "Error al obtener la sesión" });
  }
});

// =====================================================================
//  PERFIL (el propio usuario o admin/moderador)
// =====================================================================
app.put('/api/users/:id', authenticate, requireSelfOrPrivileged, async (req, res) => {
  const { id } = req.params;
  const { modo, avatar, password } = req.body || {};
  const nombres = cleanText(req.body?.nombres, 60);
  const familia = cleanText(req.body?.familia, 80);
  const genero = cleanText(req.body?.genero, 20);

  if (avatar !== undefined && avatar !== null && avatar !== '' && !isValidAvatar(avatar)) {
    return res.status(400).json({ error: "La imagen de perfil no es válida" });
  }
  const cover = req.body?.cover; // undefined = no cambia, vacío = se quita
  if (cover && !isValidCover(cover)) {
    return res.status(400).json({ error: "El enlace de la portada no es válido: debe empezar con https://" });
  }
  const country = req.body?.country; // undefined = no cambia, vacío = se quita
  if (country && !COUNTRY_IDS.has(country)) {
    return res.status(400).json({ error: "Ese país no está en la lista" });
  }
  if (password !== undefined && password !== null && String(password).trim() !== '') {
    if (String(password).length < 4 || String(password).length > 72) {
      return res.status(400).json({ error: "La contraseña debe tener entre 4 y 72 caracteres" });
    }
  }

  try {
    const formattedModo = modo !== undefined ? (typeof modo === 'object' ? JSON.stringify(modo) : String(modo)).slice(0, 500) : undefined;
    const newPassword = password && String(password).trim() !== '' ? await hashPassword(String(password)) : undefined;

    const updatedUser = await prisma.user.update({
      where: { id: Number(id) },
      data: {
        ...(nombres !== undefined && { nombres }),
        ...(formattedModo !== undefined && { modo: formattedModo }),
        ...(familia !== undefined && { familia }),
        ...(avatar !== undefined && { avatar: avatar || DEFAULT_AVATAR }),
        ...(genero !== undefined && { genero }),
        ...(newPassword && { password: newPassword })
      },
      include: userInclude
    });
    if (cover !== undefined) await saveCover(updatedUser.id, cover);
    if (country !== undefined) await saveCountry(updatedUser.id, country);
    res.json(publicUser(updatedUser));
  } catch (error) {
    console.error("Error al actualizar perfil por ID:", error);
    res.status(400).json({ error: "No se pudo actualizar el perfil" });
  }
});

// DELETE: Eliminar Usuario (su propia cuenta, o admin/moderador)
app.delete('/api/users/:id', authenticate, requireSelfOrPrivileged, async (req, res) => {
  try {
    await prisma.user.delete({ where: { id: Number(req.params.id) } });
    res.json({ message: "Usuario eliminado correctamente" });
  } catch (error) {
    console.error("Error al eliminar usuario:", error);
    res.status(400).json({ error: "No se pudo eliminar el usuario" });
  }
});

// =====================================================================
//  RUTAS DE ADMINISTRACIÓN (admin y moderador)
// =====================================================================
// POST: Crear Pestaña
app.post('/api/tabs', ...staff, async (req, res) => {
  const name = cleanText(req.body?.name, 60);
  if (!name) return res.status(400).json({ error: "El nombre de la pestaña es obligatorio" });

  try {
    const newTab = await prisma.modeTab.create({ data: { name } });
    res.status(201).json(newTab);
  } catch (error) {
    res.status(400).json({ error: "La pestaña ya existe o no se pudo crear" });
  }
});

// DELETE: Eliminar Pestaña
app.delete('/api/tabs/:id', ...staff, async (req, res) => {
  try {
    await prisma.modeTab.delete({ where: { id: Number(req.params.id) } });
    res.json({ message: "Pestaña eliminada correctamente" });
  } catch (error) {
    res.status(400).json({ error: "No se pudo eliminar la pestaña" });
  }
});

// POST: Crear Familia (también guarda los datos de la transmisión en vivo)
app.post('/api/clans', ...staff, async (req, res) => {
  const name = cleanText(req.body?.name, 1000);
  if (!name) return res.status(400).json({ error: "El nombre de la familia es obligatorio" });

  try {
    const newClan = await prisma.clan.create({ data: { name } });
    res.status(201).json(newClan);
  } catch (error) {
    res.status(400).json({ error: "La familia ya existe o no se pudo crear" });
  }
});

// DELETE: Eliminar Familia
app.delete('/api/clans/:name', ...staff, async (req, res) => {
  try {
    await prisma.clan.delete({ where: { name: req.params.name } });
    res.json({ message: "Familia eliminada correctamente" });
  } catch (error) {
    res.status(400).json({ error: "No se pudo eliminar la familia" });
  }
});

// POST: Crear Tier
app.post('/api/tiers', ...staff, async (req, res) => {
  const name = cleanText(req.body?.name, 60);
  const { color, tabId } = req.body || {};
  if (!name) return res.status(400).json({ error: "Nombre de tier obligatorio" });

  try {
    const last = await prisma.tier.findFirst({
      orderBy: { order: 'desc' },
      select: { order: true }
    });
    const nextOrder = last ? last.order + 1 : 0;

    const newTier = await prisma.tier.upsert({
      where: { name },
      update: {
        color: color || '#800020',
        ...(tabId && { tabId: Number(tabId) })
      },
      create: {
        name,
        color: color || '#800020',
        order: nextOrder,
        tabId: tabId ? Number(tabId) : null
      }
    });
    res.status(201).json(newTier);
  } catch (error) {
    res.status(400).json({ error: "No se pudo crear el Tier" });
  }
});

// PUT: Reordenar Tiers
app.put('/api/tiers/reorder', ...staff, async (req, res) => {
  const { ids } = req.body || {};
  if (!Array.isArray(ids)) {
    return res.status(400).json({ error: "Se esperaba una lista de ids" });
  }

  try {
    await prisma.$transaction(
      ids.map((id, index) =>
        prisma.tier.update({
          where: { id: Number(id) },
          data: { order: index }
        })
      )
    );
    res.json({ message: "Orden actualizado" });
  } catch (error) {
    console.error("Error al reordenar tiers:", error);
    res.status(400).json({ error: "No se pudo guardar el orden" });
  }
});

// DELETE: Eliminar Tier
app.delete('/api/tiers/:id', ...staff, async (req, res) => {
  try {
    await prisma.tier.delete({ where: { id: Number(req.params.id) } });
    res.json({ message: "Tier eliminado correctamente" });
  } catch (error) {
    console.error("Error al eliminar tier:", error);
    res.status(400).json({ error: "No se pudo eliminar el Tier" });
  }
});

// POST: Asignar o actualizar Tier y Puntos a un Usuario
app.post('/api/users/:userId/tiers', ...staff, async (req, res) => {
  const { userId } = req.params;
  const { tierId, puntos } = req.body || {};

  if (!tierId) return res.status(400).json({ error: "tierId es obligatorio" });

  try {
    const rank = await prisma.userTierRank.upsert({
      where: {
        userId_tierId: {
          userId: Number(userId),
          tierId: Number(tierId)
        }
      },
      update: {
        ...(puntos !== undefined && { puntos: Number(puntos) || 0 })
      },
      create: {
        userId: Number(userId),
        tierId: Number(tierId),
        puntos: Number(puntos) || 0
      },
      include: { tier: true }
    });

    res.json(rank);
  } catch (error) {
    console.error("Error al asignar tier/puntos:", error);
    res.status(400).json({ error: "No se pudo asignar el tier al usuario" });
  }
});

// DELETE: Quitar un Tier a un Usuario
app.delete('/api/users/:userId/tiers/:tierId', ...staff, async (req, res) => {
  const { userId, tierId } = req.params;

  try {
    await prisma.userTierRank.delete({
      where: {
        userId_tierId: {
          userId: Number(userId),
          tierId: Number(tierId)
        }
      }
    });
    res.json({ message: "Tier removido del usuario correctamente" });
  } catch (error) {
    console.error("Error al remover tier:", error);
    res.status(400).json({ error: "No se pudo remover el Tier" });
  }
});

// PUT: Actualizar el Rol de un Usuario
app.put('/api/users/:id/role', ...staff, async (req, res) => {
  const { id } = req.params;
  const { role } = req.body || {};

  if (!['USER', 'MODERATOR'].includes(role)) {
    return res.status(400).json({ error: "Rol inválido" });
  }

  try {
    const updatedUser = await prisma.user.update({
      where: { id: Number(id) },
      data: { role },
      include: userInclude
    });
    res.json(publicUser(updatedUser));
  } catch (error) {
    console.error("Error al actualizar rol:", error);
    res.status(400).json({ error: "No se pudo actualizar el rol del usuario" });
  }
});

// --- TRANSMISIÓN EN VIVO ---

function validHttpUrl(value, max) {
  if (typeof value !== 'string' || value.length > max) return false;
  try {
    const u = new URL(value);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch (e) {
    return false;
  }
}

// PUT: Publicar o actualizar la transmisión
app.put('/api/live', ...staff, async (req, res) => {
  const name = cleanText(req.body?.name, 60) || '';
  const title = cleanText(req.body?.title, 120) || '';
  const url = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
  const avatar = typeof req.body?.avatar === 'string' ? req.body.avatar.trim() : '';

  if (name.length < 2) return res.status(400).json({ error: "Escribe el nombre del streamer" });
  if (!validHttpUrl(url, 500)) return res.status(400).json({ error: "El enlace de la transmisión no es válido" });
  if (avatar && !validHttpUrl(avatar, 500)) return res.status(400).json({ error: "El enlace de la foto no es válido" });

  try {
    const data = { on: true, name, title, url, avatar };
    const row = await prisma.liveStream.upsert({ where: { id: 1 }, update: data, create: { id: 1, ...data } });
    res.json(liveJson(row));
  } catch (error) {
    console.error("Error al guardar la transmisión:", error);
    res.status(400).json({ error: "No se pudo guardar la transmisión" });
  }
});

// DELETE: Finalizar la transmisión (se conservan los datos para volver a publicarla)
app.delete('/api/live', ...staff, async (req, res) => {
  try {
    const row = await prisma.liveStream.upsert({ where: { id: 1 }, update: { on: false }, create: { id: 1, on: false } });
    res.json(liveJson(row));
  } catch (error) {
    console.error("Error al finalizar la transmisión:", error);
    res.status(400).json({ error: "No se pudo finalizar la transmisión" });
  }
});

// Transmitir una ventana desde la página (ver pantalla.js)
setupScreen(app, { prisma, staff, liveJson, text: cleanText, validUrl: validHttpUrl, changed: () => { dataVersion++; } });

// --- CUENTAS REGISTRADAS (protegidas con USERS_PANEL_PASSWORD) ---
// Las contraseñas están cifradas y NO se pueden ver: si alguien la olvida,
// se le genera una contraseña temporal nueva.
const PANEL_SETTING = 'usersPanelHash';

async function getPanelHash() {
  const row = await prisma.appSetting.findUnique({ where: { key: PANEL_SETTING } });
  return row ? row.value : null;
}

async function checkPanelKey(given) {
  given = String(given || '').slice(0, 100);
  if (USERS_PANEL_PASSWORD) return safeEqual(given, USERS_PANEL_PASSWORD);
  const hash = await getPanelHash();
  return hash ? bcrypt.compare(given, hash) : false;
}

// GET: ¿El panel de cuentas ya tiene clave?
app.get('/api/admin/users-panel/status', ...staff, async (req, res) => {
  try {
    res.json({ configured: !!USERS_PANEL_PASSWORD || !!(await getPanelHash()), fromServer: !!USERS_PANEL_PASSWORD });
  } catch (error) {
    res.status(500).json({ error: "No se pudo revisar el panel" });
  }
});

// POST: Crear o cambiar la clave del panel (se guarda cifrada en la base de datos)
app.post('/api/admin/users-panel/setup', ...staff, async (req, res) => {
  if (USERS_PANEL_PASSWORD) {
    return res.status(400).json({ error: "La clave del panel está definida en Render (USERS_PANEL_PASSWORD); cámbiala allí." });
  }
  const newKey = typeof req.body?.newKey === 'string' ? req.body.newKey : '';
  if (newKey.length < 6 || newKey.length > 100) {
    return res.status(400).json({ error: "La clave debe tener entre 6 y 100 caracteres" });
  }
  const limiter = `panel|${req.ip}`;
  if (isLoginBlocked(limiter)) return res.status(429).json({ error: "Demasiados intentos. Espera 15 minutos." });
  try {
    const current = await getPanelHash();
    if (current && !(await bcrypt.compare(String(req.body?.currentKey || ''), current))) {
      registerLoginFail(limiter);
      return res.status(403).json({ error: "La clave actual no es correcta", panel: true });
    }
    const value = await bcrypt.hash(newKey, 12);
    await prisma.appSetting.upsert({ where: { key: PANEL_SETTING }, update: { value }, create: { key: PANEL_SETTING, value } });
    res.json({ message: current ? "Clave del panel actualizada" : "Clave del panel creada" });
  } catch (error) {
    console.error("Error al guardar la clave del panel:", error);
    res.status(500).json({ error: "No se pudo guardar la clave" });
  }
});

async function requirePanelKey(req, res, next) {
  const key = `panel|${req.ip}`;
  if (isLoginBlocked(key)) {
    return res.status(429).json({ error: "Demasiados intentos. Espera 15 minutos." });
  }
  let valid = false;
  try {
    if (!USERS_PANEL_PASSWORD && !(await getPanelHash())) {
      return res.status(409).json({ error: "Primero crea la clave del panel", setup: true });
    }
    valid = await checkPanelKey(req.body?.key);
  } catch (error) {
    console.error("Error al revisar la clave del panel:", error);
    return res.status(500).json({ error: "No se pudo revisar la clave" });
  }
  if (!valid) {
    registerLoginFail(key);
    return res.status(403).json({ error: "Clave incorrecta", panel: true }); // 403: no cierra la sesión del admin
  }
  loginAttempts.delete(key);
  next();
}

function tempPassword() {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  let out = '';
  const bytes = crypto.randomBytes(8);
  for (let i = 0; i < 8; i++) out += chars[bytes[i] % chars.length];
  return out;
}

// POST: Lista de cuentas registradas
app.post('/api/admin/users-panel', ...staff, requirePanelKey, async (req, res) => {
  try {
    const users = await prisma.user.findMany({ orderBy: { createdAt: 'desc' } });
    res.json(users.map(u => ({
      id: u.id,
      nickname: u.nickname,
      nombres: u.nombres,
      genero: u.genero,
      familia: u.familia,
      role: normalizeRole(u.role),
      createdAt: u.createdAt
    })));
  } catch (error) {
    console.error("Error al listar cuentas:", error);
    res.status(500).json({ error: "No se pudo obtener la lista de cuentas" });
  }
});

// POST: Restablecer la contraseña de un usuario (devuelve una temporal, una sola vez)
app.post('/api/admin/users/:id/reset-password', ...staff, requirePanelKey, async (req, res) => {
  try {
    const plain = tempPassword();
    const user = await prisma.user.update({
      where: { id: Number(req.params.id) },
      data: { password: await hashPassword(plain) }
    });
    res.json({ nickname: user.nickname, password: plain });
  } catch (error) {
    console.error("Error al restablecer contraseña:", error);
    res.status(400).json({ error: "No se pudo restablecer la contraseña" });
  }
});

// --- RECUPERAR CONTRASEÑA ---
// El jugador deja una solicitud desde el login; un admin/mod la atiende en
// "Cuentas registradas" y le pasa una contraseña temporal.
const recoveryHits = new Map();
const RECOVERY_WINDOW_MS = 60 * 60 * 1000;
const RECOVERY_MAX = 5;
setInterval(() => {
  const now = Date.now();
  for (const [k, v] of recoveryHits) if (now - v.first > RECOVERY_WINDOW_MS) recoveryHits.delete(k);
}, RECOVERY_WINDOW_MS).unref();

app.post('/api/password-requests', async (req, res) => {
  const nickname = cleanText(req.body?.nickname, 64);
  const contact = cleanText(req.body?.contact, 120) || '';
  const message = cleanText(req.body?.message, 300) || '';
  if (!nickname) return res.status(400).json({ error: "Escribe tu nickname" });
  if (contact.length < 3) return res.status(400).json({ error: "Escribe un contacto (WhatsApp, Discord, Facebook...) para que el admin te responda" });

  const key = req.ip;
  const hit = recoveryHits.get(key);
  if (hit && Date.now() - hit.first < RECOVERY_WINDOW_MS && hit.count >= RECOVERY_MAX) {
    return res.status(429).json({ error: "Ya enviaste varias solicitudes. Espera una hora." });
  }
  if (!hit || Date.now() - hit.first >= RECOVERY_WINDOW_MS) recoveryHits.set(key, { count: 1, first: Date.now() });
  else hit.count++;

  const ok = { message: "Solicitud enviada. Un administrador te contactará con una contraseña temporal." };
  try {
    const user = await prisma.user.findFirst({
      where: { nickname: { equals: nickname, mode: 'insensitive' } },
      select: { id: true, nickname: true }
    });
    // Por seguridad, la respuesta es la misma exista o no la cuenta
    if (!user) return res.status(201).json(ok);
    const pending = await prisma.passwordRequest.findFirst({ where: { userId: user.id, status: 'PENDING' } });
    if (pending) {
      await prisma.passwordRequest.update({ where: { id: pending.id }, data: { contact, message } });
    } else {
      await prisma.passwordRequest.create({ data: { userId: user.id, nickname: user.nickname, contact, message, status: 'PENDING' } });
    }
    res.status(201).json(ok);
  } catch (error) {
    console.error("Error al registrar solicitud de contraseña:", error);
    res.status(500).json({ error: "No se pudo enviar la solicitud" });
  }
});

// POST: Solicitudes pendientes (panel de cuentas)
app.post('/api/admin/password-requests', ...staff, requirePanelKey, async (req, res) => {
  try {
    const list = await prisma.passwordRequest.findMany({ where: { status: 'PENDING' }, orderBy: { createdAt: 'desc' } });
    res.json(list);
  } catch (error) {
    console.error("Error al listar solicitudes:", error);
    res.status(500).json({ error: "No se pudieron obtener las solicitudes" });
  }
});

// POST: Atender una solicitud -> contraseña temporal (se muestra una sola vez)
app.post('/api/admin/password-requests/:id/resolve', ...staff, requirePanelKey, async (req, res) => {
  try {
    const request = await prisma.passwordRequest.findUnique({ where: { id: Number(req.params.id) } });
    if (!request || request.status !== 'PENDING') return res.status(404).json({ error: "La solicitud ya fue atendida" });
    const plain = tempPassword();
    await prisma.user.update({ where: { id: request.userId }, data: { password: await hashPassword(plain) } });
    await prisma.passwordRequest.update({ where: { id: request.id }, data: { status: 'DONE', resolvedAt: new Date() } });
    res.json({ nickname: request.nickname, contact: request.contact, password: plain });
  } catch (error) {
    console.error("Error al atender solicitud:", error);
    res.status(400).json({ error: "No se pudo restablecer la contraseña (¿la cuenta fue eliminada?)" });
  }
});

// POST: Descartar una solicitud
app.post('/api/admin/password-requests/:id/dismiss', ...staff, requirePanelKey, async (req, res) => {
  try {
    await prisma.passwordRequest.update({ where: { id: Number(req.params.id) }, data: { status: 'DISMISSED', resolvedAt: new Date() } });
    res.json({ message: "Solicitud descartada" });
  } catch (error) {
    res.status(400).json({ error: "No se pudo descartar la solicitud" });
  }
});

// --- ETIQUETAS ---

// POST: Crear Etiqueta
app.post('/api/tags', ...staff, async (req, res) => {
  const name = cleanText(req.body?.name, 30);
  const color = isHexColor(req.body?.color) ? req.body.color : '#eab308';
  if (!name) return res.status(400).json({ error: "El nombre de la etiqueta es obligatorio" });
  if (['moderador', 'moderator'].includes(name.toLowerCase())) {
    return res.status(400).json({ error: "MODERADOR es automática: depende del rol de la cuenta" });
  }
  try {
    const tag = await prisma.tag.create({ data: { name, color } });
    res.status(201).json(tag);
  } catch (error) {
    res.status(400).json({ error: "La etiqueta ya existe o no se pudo crear" });
  }
});

// DELETE: Eliminar Etiqueta (se quita de todos los usuarios)
app.delete('/api/tags/:id', ...staff, async (req, res) => {
  try {
    await prisma.tag.delete({ where: { id: Number(req.params.id) } });
    res.json({ message: "Etiqueta eliminada" });
  } catch (error) {
    res.status(400).json({ error: "No se pudo eliminar la etiqueta" });
  }
});

// PUT: Definir las etiquetas de un usuario
app.put('/api/users/:id/tags', ...staff, async (req, res) => {
  const ids = Array.isArray(req.body?.tagIds) ? req.body.tagIds.map(Number).filter(n => Number.isInteger(n) && n > 0) : null;
  if (!ids) return res.status(400).json({ error: "Se esperaba una lista tagIds" });
  try {
    const user = await prisma.user.update({
      where: { id: Number(req.params.id) },
      data: { tags: { set: [...new Set(ids)].map(id => ({ id })) } },
      include: userInclude
    });
    res.json(publicUser(user));
  } catch (error) {
    console.error("Error al asignar etiquetas:", error);
    res.status(400).json({ error: "No se pudieron guardar las etiquetas" });
  }
});

// --- HISTORIAL DE TORNEOS ---

// POST: Guardar un torneo finalizado en el historial (si ya existe, se actualiza)
app.post('/api/events/history', ...staff, async (req, res) => {
  const evt = req.body;
  if (!evt || typeof evt !== 'object' || !evt.title) {
    return res.status(400).json({ error: "Torneo inválido" });
  }
  const payload = historyPayload(evt);
  const eventId = cleanText(String(evt.id || ''), 100) || `evt-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
  const title = cleanText(String(evt.title), 200) || 'Torneo';
  const finishedAt = evt.finishedAt && !isNaN(Date.parse(evt.finishedAt)) ? new Date(evt.finishedAt) : undefined;

  try {
    const row = await prisma.eventHistory.upsert({
      where: { eventId },
      update: { title, data: JSON.stringify({ ...payload, id: eventId }) },
      create: { eventId, title, data: JSON.stringify({ ...payload, id: eventId }), ...(finishedAt && { finishedAt }) }
    });
    res.status(201).json({ ...JSON.parse(row.data), finishedAt: row.finishedAt });
  } catch (error) {
    console.error("Error al guardar en historial:", error);
    res.status(400).json({ error: "No se pudo guardar el torneo en el historial" });
  }
});

// DELETE: Quitar un torneo del historial
app.delete('/api/events/history/:eventId', ...staff, async (req, res) => {
  try {
    await prisma.eventHistory.delete({ where: { eventId: req.params.eventId } });
    res.json({ message: "Torneo eliminado del historial" });
  } catch (error) {
    res.status(400).json({ error: "No se pudo eliminar el torneo del historial" });
  }
});

// --- EVENTOS Y TORNEOS EN VIVO ---

// Los guardados del torneo se atienden de uno en uno: así dos moderadores no se pisan
let eventQueue = Promise.resolve();
function oneAtATime(handler) {
  return (req, res) => {
    eventQueue = eventQueue.then(() => handler(req, res)).catch(error => console.error("Error en el torneo activo:", error));
    return eventQueue;
  };
}

// POST: Crear o actualizar un torneo en curso (según su id)
// ?base=N indica sobre qué versión (_rev) se trabajó (0 = torneo nuevo). Si ya no es la
// actual, responde 409 con la versión vigente para que el navegador combine los cambios.
app.post('/api/events/active', ...staff, oneAtATime(async (req, res) => {
  const eventData = req.body;
  if (!eventData || typeof eventData !== 'object' || !eventData.id || !eventData.title) {
    return res.status(400).json({ error: "Torneo inválido" });
  }

  try {
    const existing = (await activeEventRows()).find(r => String(r.data.id) === String(eventData.id));
    const current = existing ? existing.data : null;
    const currentRev = (current && current._rev) || 0;
    if (req.query.base !== undefined && (Number(req.query.base) !== currentRev || (current && !currentRev))) {
      return res.status(409).json({ error: current ? "Otro moderador modificó el torneo" : "El torneo ya no está en curso", current });
    }
    eventData._rev = Math.max(Date.now(), currentRev + 1);

    const data = JSON.stringify(eventData);
    if (existing) await prisma.event.update({ where: { id: existing.rowId }, data: { data } });
    else await prisma.event.create({ data: { data } });
    await syncHistory(eventData, current);
    discord.eventSaved(eventData);
    res.json(eventData);
  } catch (error) {
    console.error("Error al guardar evento:", error);
    res.status(400).json({ error: "No se pudo guardar el evento" });
  }
}));

async function removeEvent(res, pick) {
  try {
    const rows = await activeEventRows();
    const found = pick(rows);
    if (found) await prisma.event.delete({ where: { id: found.rowId } });
    res.json({ message: "Torneo eliminado correctamente" });
  } catch (error) {
    console.error("Error al eliminar evento activo:", error);
    res.status(500).json({ error: "No se pudo eliminar el torneo" });
  }
}

// DELETE: Quitar un torneo de los que están en curso.
// Con ?discard=1 (botón "Eliminar Torneo") se borra también del historial.
app.delete('/api/events/active/:id', ...staff, oneAtATime(async (req, res) => {
  if (req.query.discard === '1') {
    await prisma.eventHistory.deleteMany({ where: { eventId: req.params.id } })
      .catch(error => console.error('No se pudo quitar del historial:', error));
  }
  return removeEvent(res, rows => rows.find(r => String(r.data.id) === req.params.id));
}));

// DELETE sin id (páginas abiertas con la versión anterior): solo si no hay duda de cuál es
app.delete('/api/events/active', ...staff, oneAtATime(async (req, res) => {
  const rows = await activeEventRows().catch(() => null);
  if (!rows || rows.length > 1) {
    return res.status(409).json({ error: "Hay varios torneos en curso. Recarga la página e inténtalo de nuevo." });
  }
  return removeEvent(res, () => rows[0]);
}));

// =====================================================================
//  7AU POINTS Y MARCOS DE AVATAR
//  Usa tablas propias (Wallet, UserFrame, PointLog) con SQL directo: no modifica la tabla
//  de cuentas. Los colores y animaciones de cada marco están en frontend/marcos.css.
// =====================================================================
const FRAME_PRICE = 100;
const FRAME_IDS = new Set([
  'sombra', 'rosa', 'azul', 'morado', 'fuego', 'oro', 'esmeralda', 'hielo',
  'arcoiris', 'plata', 'aurora', 'atardecer', 'sangre', 'toxico', 'sakura', 'medianoche',
  'cerezo-hielo'
]);

// Marco que lleva puesto cada cuenta. Si algo falla, la lista de jugadores sigue funcionando.
async function equippedFrames() {
  try {
    const rows = await prisma.$queryRaw`SELECT "userId", "frame" FROM "Wallet" WHERE "frame" IS NOT NULL`;
    return new Map(rows.map(r => [Number(r.userId), r.frame]));
  } catch (error) {
    console.error('No se pudieron leer los marcos:', error.message);
    return new Map();
  }
}

// Portadas del perfil (imagen o GIF por enlace), en su propia tabla
async function profileCovers() {
  try {
    const rows = await prisma.$queryRaw`SELECT "userId", "url" FROM "UserCover"`;
    return new Map(rows.map(r => [Number(r.userId), r.url]));
  } catch (error) {
    console.error('No se pudieron leer las portadas:', error.message);
    return new Map();
  }
}

function isValidCover(url) {
  if (typeof url !== 'string' || url.length > 1000) return false;
  try {
    return new URL(url).protocol === 'https:';
  } catch (e) {
    return false;
  }
}

async function saveCover(userId, url) {
  if (!url) await prisma.$executeRaw`DELETE FROM "UserCover" WHERE "userId" = ${userId}::int`;
  else await prisma.$executeRaw`
    INSERT INTO "UserCover" ("userId", "url") VALUES (${userId}::int, ${url}::text)
    ON CONFLICT ("userId") DO UPDATE SET "url" = EXCLUDED."url"`;
}

// País de cada jugador, en su propia tabla (los nombres y banderas están en frontend/paises.js)
const COUNTRY_IDS = new Set([
  'ar', 'au', 'be', 'bo', 'br', 'bz', 'ca', 'ch', 'cl', 'cn', 'co', 'cr', 'cu', 'de', 'do',
  'ec', 'es', 'fr', 'gb', 'gt', 'gy', 'hn', 'ht', 'id', 'it', 'jm', 'jp', 'kr', 'mx', 'my',
  'ni', 'nl', 'pa', 'pe', 'ph', 'pr', 'pt', 'py', 'se', 'sr', 'sv', 'th', 'tt', 'us', 'uy',
  've', 'vn'
]);

async function userCountries() {
  try {
    const rows = await prisma.$queryRaw`SELECT "userId", "code" FROM "UserCountry"`;
    return new Map(rows.map(r => [Number(r.userId), r.code]));
  } catch (error) {
    console.error('No se pudieron leer los países:', error.message);
    return new Map();
  }
}

async function saveCountry(userId, code) {
  if (!code) await prisma.$executeRaw`DELETE FROM "UserCountry" WHERE "userId" = ${userId}::int`;
  else await prisma.$executeRaw`
    INSERT INTO "UserCountry" ("userId", "code") VALUES (${userId}::int, ${code}::text)
    ON CONFLICT ("userId") DO UPDATE SET "code" = EXCLUDED."code"`;
}

async function shopState(userId) {
  const [wallet] = await prisma.$queryRaw`SELECT "points", "frame" FROM "Wallet" WHERE "userId" = ${userId}::int`;
  const owned = await prisma.$queryRaw`SELECT "frame" FROM "UserFrame" WHERE "userId" = ${userId}::int ORDER BY "createdAt"`;
  return {
    price: FRAME_PRICE,
    points: wallet ? Number(wallet.points) : 0,
    frame: wallet ? wallet.frame : null,
    owned: owned.map(o => o.frame)
  };
}

// La cuenta Admin principal (id 0) no está en la base: reparte puntos, pero no compra
function requireAccount(req, res, next) {
  if (req.auth.id > 0) return next();
  res.status(400).json({ error: 'La cuenta Admin no usa marcos' });
}
const shopRoute = (handler) => async (req, res) => {
  try {
    res.set('Cache-Control', 'no-store');
    await handler(req, res);
  } catch (error) {
    console.error('Error en la tienda:', error);
    res.status(500).json({ error: 'No se pudo completar la operación. Inténtalo de nuevo.' });
  }
};

// GET: Mis puntos, mi inventario y el marco que llevo
app.get('/api/shop/me', authenticate, requireAccount, shopRoute(async (req, res) => {
  res.json(await shopState(req.auth.id));
}));

// POST: Comprar un marco. Todo ocurre en una sola instrucción: o se cobra y se entrega, o no pasa nada.
app.post('/api/shop/buy', authenticate, requireAccount, shopRoute(async (req, res) => {
  const frame = String(req.body?.frame || '');
  if (!FRAME_IDS.has(frame)) return res.status(400).json({ error: 'Ese marco no existe' });
  const userId = req.auth.id;

  const before = await shopState(userId);
  if (before.owned.includes(frame)) return res.status(409).json({ error: 'Ya tienes ese marco' });

  let paid;
  try {
    paid = await prisma.$queryRaw`
      WITH pay AS (
        UPDATE "Wallet" SET "points" = "points" - ${FRAME_PRICE}::int, "frame" = ${frame}::text
        WHERE "userId" = ${userId}::int AND "points" >= ${FRAME_PRICE}::int
        RETURNING "userId"
      ), item AS (
        INSERT INTO "UserFrame" ("userId", "frame") SELECT "userId", ${frame}::text FROM pay
      ), entry AS (
        INSERT INTO "PointLog" ("userId", "amount", "reason") SELECT "userId", ${-FRAME_PRICE}::int, ${'Compra: marco ' + frame}::text FROM pay
      )
      SELECT "userId" FROM pay`;
  } catch (error) {
    // Doble clic: la segunda compra choca con el inventario y se deshace entera (no se cobra dos veces)
    if ((await shopState(userId)).owned.includes(frame)) return res.status(409).json({ error: 'Ya tienes ese marco' });
    throw error;
  }
  if (paid.length === 0) return res.status(400).json({ error: 'No te alcanzan los 7AU Points' });
  res.json(await shopState(userId));
}));

// PUT: Ponerse un marco del inventario, o quitárselo con null
app.put('/api/shop/frame', authenticate, requireAccount, shopRoute(async (req, res) => {
  const frame = req.body?.frame ? String(req.body.frame) : null;
  const userId = req.auth.id;
  if (frame && !(await shopState(userId)).owned.includes(frame)) {
    return res.status(403).json({ error: 'No tienes ese marco' });
  }
  await prisma.$executeRaw`UPDATE "Wallet" SET "frame" = ${frame}::text WHERE "userId" = ${userId}::int`;
  res.json(await shopState(userId));
}));

// GET: Saldos y últimos movimientos (admin y moderadores)
app.get('/api/shop/points', ...staff, shopRoute(async (req, res) => {
  const wallets = await prisma.$queryRaw`SELECT "userId", "points" FROM "Wallet" WHERE "points" > 0 ORDER BY "points" DESC, "userId"`;
  const log = await prisma.$queryRaw`SELECT "userId", "amount", "reason", "givenBy", "createdAt" FROM "PointLog" ORDER BY "id" DESC LIMIT 60`;
  res.json({ wallets, log });
}));

// POST: Dar (o quitar, con número negativo) 7AU Points a una cuenta (admin y moderadores).
// Queda registrado quién hizo cada entrega.
app.post('/api/shop/points', ...staff, shopRoute(async (req, res) => {
  const userId = Number(req.body?.userId);
  const amount = Number(req.body?.amount);
  const reason = cleanText(req.body?.reason, 80) || '';
  if (!Number.isInteger(userId) || userId < 1) return res.status(400).json({ error: 'Elige a un jugador' });
  if (!Number.isInteger(amount) || amount === 0 || Math.abs(amount) > 100000) {
    return res.status(400).json({ error: 'La cantidad debe ser un número entero entre 1 y 100 000' });
  }
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true } });
  if (!user) return res.status(404).json({ error: 'Esa cuenta ya no existe' });

  await prisma.$executeRaw`INSERT INTO "Wallet" ("userId") VALUES (${userId}::int) ON CONFLICT ("userId") DO NOTHING`;
  const rows = await prisma.$queryRaw`
    WITH w AS (
      UPDATE "Wallet" SET "points" = "points" + ${amount}::int
      WHERE "userId" = ${userId}::int AND "points" + ${amount}::int BETWEEN 0 AND 10000000
      RETURNING "userId", "points"
    ), entry AS (
      INSERT INTO "PointLog" ("userId", "amount", "reason", "givenBy") SELECT "userId", ${amount}::int, ${reason}::text, ${req.auth.nickname}::text FROM w
    )
    SELECT "points" FROM w`;
  if (rows.length === 0) {
    return res.status(400).json({ error: amount < 0 ? 'No puedes quitarle más puntos de los que tiene' : 'Ese saldo es demasiado alto' });
  }
  res.json({ points: Number(rows[0].points) });
}));

// Errores de JSON mal formado o demasiado grande
app.use((err, req, res, next) => {
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Los datos enviados son demasiado grandes' });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'JSON inválido' });
  console.error(err);
  res.status(500).json({ error: 'Error interno del servidor' });
});

// =====================================================================
//  PREPARACIÓN DE LA BASE DE DATOS
//  Crea las tablas nuevas si aún no existen (no toca las que ya hay ni sus datos)
// =====================================================================
async function ensureDatabase() {
  const statements = [
    `CREATE TABLE IF NOT EXISTS "EventHistory" (
      "id" SERIAL NOT NULL,
      "eventId" TEXT NOT NULL,
      "title" TEXT NOT NULL,
      "data" TEXT NOT NULL,
      "finishedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "EventHistory_pkey" PRIMARY KEY ("id"))`,
    `CREATE UNIQUE INDEX IF NOT EXISTS "EventHistory_eventId_key" ON "EventHistory"("eventId")`,
    `CREATE TABLE IF NOT EXISTS "Tag" (
      "id" SERIAL NOT NULL,
      "name" TEXT NOT NULL,
      "color" TEXT NOT NULL DEFAULT '#eab308',
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "Tag_pkey" PRIMARY KEY ("id"))`,
    `CREATE UNIQUE INDEX IF NOT EXISTS "Tag_name_key" ON "Tag"("name")`,
    `CREATE TABLE IF NOT EXISTS "_TagToUser" ("A" INTEGER NOT NULL, "B" INTEGER NOT NULL)`,
    `CREATE UNIQUE INDEX IF NOT EXISTS "_TagToUser_AB_unique" ON "_TagToUser"("A", "B")`,
    `CREATE INDEX IF NOT EXISTS "_TagToUser_B_index" ON "_TagToUser"("B")`,
    `CREATE TABLE IF NOT EXISTS "LiveStream" (
      "id" INTEGER NOT NULL DEFAULT 1,
      "on" BOOLEAN NOT NULL DEFAULT false,
      "name" TEXT NOT NULL DEFAULT '',
      "title" TEXT NOT NULL DEFAULT '',
      "url" TEXT NOT NULL DEFAULT '',
      "avatar" TEXT NOT NULL DEFAULT '',
      "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "LiveStream_pkey" PRIMARY KEY ("id"))`,
    `CREATE TABLE IF NOT EXISTS "PasswordRequest" (
      "id" SERIAL NOT NULL,
      "userId" INTEGER NOT NULL,
      "nickname" TEXT NOT NULL,
      "contact" TEXT NOT NULL DEFAULT '',
      "message" TEXT NOT NULL DEFAULT '',
      "status" TEXT NOT NULL DEFAULT 'PENDING',
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "resolvedAt" TIMESTAMP(3),
      CONSTRAINT "PasswordRequest_pkey" PRIMARY KEY ("id"))`,
    `CREATE INDEX IF NOT EXISTS "PasswordRequest_status_idx" ON "PasswordRequest"("status")`,
    `CREATE TABLE IF NOT EXISTS "AppSetting" (
      "key" TEXT NOT NULL,
      "value" TEXT NOT NULL,
      "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "AppSetting_pkey" PRIMARY KEY ("key"))`,
    // 7AU Points y marcos (se borran solos si se elimina la cuenta)
    `CREATE TABLE IF NOT EXISTS "Wallet" (
      "userId" INTEGER NOT NULL,
      "points" INTEGER NOT NULL DEFAULT 0 CHECK ("points" >= 0),
      "frame" TEXT,
      CONSTRAINT "Wallet_pkey" PRIMARY KEY ("userId"),
      CONSTRAINT "Wallet_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE)`,
    `CREATE TABLE IF NOT EXISTS "UserFrame" (
      "userId" INTEGER NOT NULL,
      "frame" TEXT NOT NULL,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "UserFrame_pkey" PRIMARY KEY ("userId", "frame"),
      CONSTRAINT "UserFrame_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE)`,
    `CREATE TABLE IF NOT EXISTS "PointLog" (
      "id" SERIAL NOT NULL,
      "userId" INTEGER NOT NULL,
      "amount" INTEGER NOT NULL,
      "reason" TEXT NOT NULL DEFAULT '',
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "PointLog_pkey" PRIMARY KEY ("id"),
      CONSTRAINT "PointLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE)`,
    `ALTER TABLE "PointLog" ADD COLUMN IF NOT EXISTS "givenBy" TEXT NOT NULL DEFAULT ''`,
    // Portadas del perfil
    `CREATE TABLE IF NOT EXISTS "UserCover" (
      "userId" INTEGER NOT NULL,
      "url" TEXT NOT NULL,
      CONSTRAINT "UserCover_pkey" PRIMARY KEY ("userId"),
      CONSTRAINT "UserCover_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE)`,
    // País del jugador
    `CREATE TABLE IF NOT EXISTS "UserCountry" (
      "userId" INTEGER NOT NULL,
      "code" TEXT NOT NULL,
      CONSTRAINT "UserCountry_pkey" PRIMARY KEY ("userId"),
      CONSTRAINT "UserCountry_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE)`,
    // Mensajes ya enviados a Discord, para corregirlos en vez de repetirlos
    `CREATE TABLE IF NOT EXISTS "DiscordNote" (
      "eventId" TEXT NOT NULL,
      "key" TEXT NOT NULL,
      "text" TEXT NOT NULL,
      "messageIds" TEXT NOT NULL DEFAULT '',
      CONSTRAINT "DiscordNote_pkey" PRIMARY KEY ("eventId", "key"))`,
    // Limpieza: la versión anterior guardaba el en vivo como "familias" falsas
    `DELETE FROM "Clan" WHERE left("name", 8) = '__LIVE__'`,
    `DO $$ BEGIN
       IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = '_TagToUser_A_fkey') THEN
         ALTER TABLE "_TagToUser" ADD CONSTRAINT "_TagToUser_A_fkey" FOREIGN KEY ("A") REFERENCES "Tag"("id") ON DELETE CASCADE ON UPDATE CASCADE;
       END IF;
       IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = '_TagToUser_B_fkey') THEN
         ALTER TABLE "_TagToUser" ADD CONSTRAINT "_TagToUser_B_fkey" FOREIGN KEY ("B") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
       END IF;
     END $$`
  ];
  for (const sql of statements) {
    try {
      await prisma.$executeRawUnsafe(sql);
    } catch (error) {
      console.error('[base de datos] No se pudo preparar una tabla:', error.message);
    }
  }

  // Etiquetas iniciales (las que antes venían fijas en la página)
  try {
    if ((await prisma.tag.count()) === 0) {
      for (const t of DEFAULT_TAGS) await prisma.tag.create({ data: t });
    }
  } catch (error) {
    console.error('[base de datos] No se pudieron crear las etiquetas iniciales:', error.message);
  }
}

if (require.main === module) {
  ensureDatabase().then(recoverFinishedEvents).finally(() => {
    app.listen(PORT, () => {
      console.log(`Servidor escuchando en el puerto ${PORT}`);
    });
  });
}

app.ensureDatabase = ensureDatabase;
app.recoverFinishedEvents = recoverFinishedEvents;

module.exports = app;
