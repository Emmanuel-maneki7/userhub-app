require('dotenv').config();
const crypto = require('crypto');
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { PrismaClient } = require('@prisma/client');

const app = express();
const prisma = new PrismaClient();
const PORT = process.env.PORT || 3000;

// =====================================================================
//  CONFIGURACIÓN DE SEGURIDAD
//  Configura estas variables en Render (Environment):
//    ADMIN_USER      usuario del administrador principal (por defecto "admin")
//    ADMIN_PASSWORD  contraseña del administrador principal
//    JWT_SECRET      texto largo y aleatorio para firmar las sesiones
// =====================================================================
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

app.set('trust proxy', 1); // Render está detrás de un proxy: así se ve la IP real
app.disable('x-powered-by');
app.use(cors());
app.use(express.json({ limit: '1mb' }));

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
    res.json(users.map(publicUser));
  } catch (error) {
    console.error("Error al obtener usuarios:", error);
    res.status(500).json({ error: "Error al obtener la lista de usuarios" });
  }
});

// GET: Familias/Clanes
app.get('/api/clans', async (req, res) => {
  try {
    const clans = await prisma.clan.findMany({ orderBy: { name: 'asc' } });
    res.json(clans);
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

// GET: Obtener el torneo activo
app.get('/api/events/active', async (req, res) => {
  try {
    const activeEvent = await prisma.event.findFirst({
      orderBy: { updatedAt: 'desc' }
    });
    if (!activeEvent) return res.json(null);
    res.json(JSON.parse(activeEvent.data));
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

  if (!nickname || !password) {
    return res.status(400).json({ error: "Nickname y contraseña obligatorios" });
  }
  if (password.length < 4 || password.length > 72) {
    return res.status(400).json({ error: "La contraseña debe tener entre 4 y 72 caracteres" });
  }
  if (nickname.toLowerCase() === ADMIN_USER || nickname.toLowerCase() === 'admin') {
    return res.status(400).json({ error: "Ese nickname está reservado" });
  }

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

// --- EVENTOS Y TORNEOS EN VIVO ---

// POST: Guardar/Actualizar el torneo activo
app.post('/api/events/active', ...staff, async (req, res) => {
  const eventData = req.body;

  if (!eventData || (typeof eventData === 'object' && Object.keys(eventData).length === 0)) {
    try {
      await prisma.event.deleteMany({});
      return res.json(null);
    } catch (error) {
      console.error("Error al limpiar eventos:", error);
      return res.status(500).json({ error: "Error al limpiar evento" });
    }
  }

  try {
    const existing = await prisma.event.findFirst({
      orderBy: { updatedAt: 'desc' }
    });

    let saved;
    if (existing) {
      saved = await prisma.event.update({
        where: { id: existing.id },
        data: { data: JSON.stringify(eventData) }
      });
    } else {
      saved = await prisma.event.create({
        data: { data: JSON.stringify(eventData) }
      });
    }
    res.json(JSON.parse(saved.data));
  } catch (error) {
    console.error("Error al guardar evento:", error);
    res.status(400).json({ error: "No se pudo guardar el evento" });
  }
});

// DELETE: Eliminar permanentemente el torneo activo
app.delete('/api/events/active', ...staff, async (req, res) => {
  try {
    await prisma.event.deleteMany({});
    res.json({ message: "Evento activo eliminado correctamente" });
  } catch (error) {
    console.error("Error al eliminar evento activo:", error);
    res.status(500).json({ error: "No se pudo eliminar el evento activo" });
  }
});

// Errores de JSON mal formado o demasiado grande
app.use((err, req, res, next) => {
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Los datos enviados son demasiado grandes' });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'JSON inválido' });
  console.error(err);
  res.status(500).json({ error: 'Error interno del servidor' });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Servidor escuchando en el puerto ${PORT}`);
  });
}

module.exports = app;
