// =====================================================================
//  TRANSMITIR UNA VENTANA DESDE LA PÁGINA
//  Un admin o moderador comparte una ventana y todos la ven en "En vivo".
//  El video pasa por Cloudflare Realtime (SFU): aquí solo se conecta a cada
//  persona, sin que la clave secreta llegue nunca al navegador.
//
//  Variables en Render (Environment). Sin ellas, el botón no aparece:
//    CF_SFU_APP_ID      App ID de Cloudflare > Realtime > Serverless SFU
//    CF_SFU_APP_SECRET  App Secret de esa misma app
// =====================================================================
const API = process.env.CF_SFU_API || 'https://rtc.live.cloudflare.com/v1';
const PREFIX = 'pantalla:';              // LiveStream.url = pantalla:<sesión>:<1 si lleva audio>
const SILENCE_MS = 90 * 1000;            // sin señales de quien transmite: se da por terminada
const JOIN_WINDOW_MS = 5 * 60 * 1000;
const JOIN_MAX = 60;                     // conexiones por IP (varias personas pueden compartir internet)

function readScreen(row) {
  if (!row || !String(row.url).startsWith(PREFIX)) return null;
  const [session, audio] = row.url.slice(PREFIX.length).split(':');
  return { session, audio: audio === '1' };
}

const validSdp = (sdp) => typeof sdp === 'string' && sdp.startsWith('v=0') && sdp.length < 200000;

function setupScreen(app, { prisma, staff, liveJson, text, validUrl, changed }) {
  const appId = String(process.env.CF_SFU_APP_ID || '').trim();
  const secret = String(process.env.CF_SFU_APP_SECRET || '').trim();
  const ready = !!(appId && secret);

  const published = new Map(); // sesión de quien transmite -> { userId, audio, at }
  const viewers = new Map();   // sesión de cada espectador -> cuándo se creó
  const joins = new Map();     // IP -> { count, first }
  let lastSignal = Date.now();

  async function sfu(method, path, body) {
    const res = await fetch(`${API}/apps/${encodeURIComponent(appId)}${path}`, {
      method, signal: AbortSignal.timeout(12000),
      headers: { Authorization: `Bearer ${secret}`, ...(body && { 'Content-Type': 'application/json' }) },
      ...(body && { body: JSON.stringify(body) })
    });
    const data = await res.json().catch(() => ({}));
    const bad = !res.ok || data.errorCode ? data : (data.tracks || []).find(t => t.errorCode);
    if (bad) throw new Error(`Cloudflare ${res.status}: ${bad.errorCode || ''} ${bad.errorDescription || ''}`.trim());
    return data;
  }

  const row = () => prisma.liveStream.findUnique({ where: { id: 1 } });

  const route = (handler) => async (req, res) => {
    res.set('Cache-Control', 'no-store');
    if (!ready) return res.status(503).json({ error: 'La transmisión de ventanas aún no está configurada en el servidor' });
    try {
      await handler(req, res);
    } catch (error) {
      console.error('[pantalla]', error.message);
      if (!res.headersSent) res.status(502).json({ error: 'No se pudo conectar con el servicio de video. Inténtalo de nuevo.' });
    }
  };

  app.get('/api/live/screen', ...staff, (req, res) => res.json({ ready }));

  // 1. Quien transmite envía su oferta y recibe la respuesta de Cloudflare
  app.post('/api/live/screen/publish', ...staff, route(async (req, res) => {
    const { sdp, tracks } = req.body || {};
    const ok = validSdp(sdp) && Array.isArray(tracks) && tracks.length >= 1 && tracks.length <= 2 &&
      tracks.every(t => t && /^[\w-]{1,16}$/.test(String(t.mid)) && ['video', 'audio'].includes(t.kind)) &&
      tracks.filter(t => t.kind === 'video').length === 1;
    if (!ok) return res.status(400).json({ error: 'Transmisión inválida' });

    const { sessionId } = await sfu('POST', '/sessions/new');
    const out = await sfu('POST', `/sessions/${sessionId}/tracks/new`, {
      sessionDescription: { type: 'offer', sdp },
      tracks: tracks.map(t => ({ location: 'local', mid: String(t.mid), trackName: t.kind }))
    });
    published.set(sessionId, { userId: req.auth.id, audio: tracks.length === 2, at: Date.now() });
    res.json({ session: sessionId, sdp: out.sessionDescription.sdp });
  }));

  // 2. Cuando el video ya está llegando, se anuncia a todos
  app.post('/api/live/screen/start', ...staff, route(async (req, res) => {
    const mine = published.get(req.body && req.body.session);
    if (!mine || mine.userId !== req.auth.id) return res.status(409).json({ error: 'Vuelve a iniciar la transmisión' });
    const name = text(req.body.name, 60) || '';
    if (name.length < 2) return res.status(400).json({ error: 'Escribe el nombre del streamer' });
    const avatar = text(req.body.avatar, 500) || '';
    if (avatar && !validUrl(avatar, 500)) return res.status(400).json({ error: 'El enlace de la foto no es válido' });

    const data = { on: true, name, title: text(req.body.title, 120) || '', avatar, url: `${PREFIX}${req.body.session}:${mine.audio ? 1 : 0}` };
    lastSignal = Date.now();
    const saved = await prisma.liveStream.upsert({ where: { id: 1 }, update: data, create: { id: 1, ...data } });
    changed();
    res.json(liveJson(saved));
  }));

  // 3. Señal periódica: si deja de llegar (se cerró la PC, se fue internet), la transmisión termina sola
  app.post('/api/live/screen/ping', ...staff, route(async (req, res) => {
    const live = await row();
    const screen = readScreen(live);
    if (!live || !live.on || !screen || screen.session !== (req.body && req.body.session)) {
      return res.status(409).json({ error: 'Esta transmisión ya terminó' });
    }
    lastSignal = Date.now();
    res.json({ ok: true });
  }));

  // Termina solo si sigue siendo la misma transmisión (otro moderador pudo empezar la suya)
  async function finish(session) {
    const done = await prisma.liveStream.updateMany({
      where: { id: 1, on: true, url: { startsWith: `${PREFIX}${session}:` } }, data: { on: false }
    });
    published.delete(session);
    if (done.count) changed();
  }

  app.post('/api/live/screen/stop', ...staff, route(async (req, res) => {
    const session = req.body && req.body.session;
    if (typeof session !== 'string' || !/^[\w-]{8,128}$/.test(session)) return res.status(400).json({ error: 'Transmisión inválida' });
    await finish(session);
    res.json({ ok: true });
  }));

  // Espectador: pide el video y recibe la oferta de Cloudflare
  app.post('/api/live/screen/watch', route(async (req, res) => {
    const now = Date.now();
    const seen = joins.get(req.ip);
    if (!seen || now - seen.first > JOIN_WINDOW_MS) joins.set(req.ip, { count: 1, first: now });
    else if (++seen.count > JOIN_MAX) return res.status(429).json({ error: 'Demasiados intentos. Espera unos minutos.' });

    const live = await row();
    const screen = readScreen(live);
    if (!live || !live.on || !screen) return res.status(404).json({ error: 'La transmisión terminó' });

    const { sessionId } = await sfu('POST', '/sessions/new');
    const out = await sfu('POST', `/sessions/${sessionId}/tracks/new`, {
      tracks: (screen.audio ? ['video', 'audio'] : ['video']).map(trackName => ({ location: 'remote', sessionId: screen.session, trackName }))
    });
    viewers.set(sessionId, now);
    res.json({ viewer: sessionId, sdp: out.sessionDescription.sdp });
  }));

  app.post('/api/live/screen/answer', route(async (req, res) => {
    const { viewer, sdp } = req.body || {};
    if (!viewers.has(viewer) || !validSdp(sdp)) return res.status(400).json({ error: 'Vuelve a entrar a la transmisión' });
    viewers.delete(viewer); // cada conexión se responde una sola vez
    await sfu('PUT', `/sessions/${viewer}/renegotiate`, { sessionDescription: { type: 'answer', sdp } });
    res.json({ ok: true });
  }));

  setInterval(async () => {
    const now = Date.now();
    for (const [k, at] of viewers) if (now - at > 60000) viewers.delete(k);
    for (const [k, v] of joins) if (now - v.first > JOIN_WINDOW_MS) joins.delete(k);
    for (const [k, v] of published) if (now - v.at > 24 * 3600 * 1000) published.delete(k);
    if (now - lastSignal < SILENCE_MS) return;
    lastSignal = now;
    try {
      const live = await row();
      const screen = live && live.on && readScreen(live);
      if (screen) await finish(screen.session);
    } catch (error) {
      console.error('[pantalla]', error.message);
    }
  }, 15000).unref();
}

module.exports = { setupScreen, readScreen };
