// =====================================================================
//  AVISOS EN DISCORD
//  Publica en un canal los versus de cada ronda, la canción y el modo, y los ganadores
//  cuando la ronda está completa. Lee lo que los moderadores guardan en la web.
//
//  Variable en Render (Environment):
//    DISCORD_WEBHOOK_URL  link del webhook del canal. Es secreto: quien lo tenga puede
//                         escribir en el canal. Sin esta variable no se avisa nada.
// =====================================================================
const SITE_URL = (process.env.SITE_URL || 'https://auditionlatamworldclass.vercel.app').replace(/\/+$/, '');
const WAIT_MS = 4000;      // se espera un poco: si corrigen o vuelven a sortear enseguida, sale un solo aviso
const MAX_TEXT = 1900;     // Discord admite 2000 caracteres por mensaje
const SUPPRESS_EMBEDS = 4;

function readWebhook(value) {
  const text = String(value || '').trim();
  if (!text) return null;
  try {
    const u = new URL(text);
    const ok = u.protocol === 'https:' && /^((ptb|canary)\.)?(discord|discordapp)\.com$/.test(u.hostname) &&
      /^\/api\/(v\d+\/)?webhooks\/\d+\/[\w-]+\/?$/.test(u.pathname);
    if (ok) return u.origin + u.pathname.replace(/\/$/, '');
  } catch (e) { /* no es un link */ }
  console.warn('[discord] DISCORD_WEBHOOK_URL no es un link de webhook de Discord: los avisos están desactivados.');
  return null;
}

// ---------------------------------------------------------------------
//  Lectura del torneo
// ---------------------------------------------------------------------
const isBye = (p) => !!p && (p.id === 'bot-bye' || p.id === 'bye' || p.isBye === true);

function winnerOf(m) {
  const { playerA: a, playerB: b } = m;
  if (isBye(a) && isBye(b)) return null;
  if (!b || isBye(b)) return a;
  if (!a || isBye(a)) return b;
  return [a, b].find(p => m.winnerId && String(p.id) === String(m.winnerId)) || null;
}

// Todas las rondas del torneo, con lo necesario para anunciarlas. "final" = de ahí sale el campeón.
function readRounds(evt) {
  const out = [];
  const add = (key, label, round, opts = {}) => {
    if (!round || !Array.isArray(round.matches)) return;
    const real = round.matches.filter(m => m && !isBye(m.playerA) && !isBye(m.playerB));
    // En las llaves, un cruce sin rival todavía está vacío: se anuncia cuando se conocen todos
    const known = opts.open ? round.matches : round.matches.filter(m => m && m.playerA && m.playerB);
    const ready = known.length === round.matches.length && real.some(m => m.playerA && m.playerB);
    const decided = real.filter(m => winnerOf(m)).length;
    out.push({
      key, label, ready, final: !!opts.final,
      done: ready && decided > 0 && (decided === real.length || !!opts.closed),
      matches: round.matches, song: round.currentSong || round.song || '', mode: round.gameMode || '',
      // BO3 / BO5: la primera partida es la de arriba y las demás van en "more"
      more: [3, 5].includes(round.bestOf) && Array.isArray(round.more) ? round.more.slice(0, round.bestOf - 1) : []
    });
  };

  const swiss = Array.isArray(evt.swissRounds) ? evt.swissRounds : [];
  swiss.forEach((r, i) => add(`S${r.roundNumber || i + 1}`, String(r.roundNumber || i + 1), r, {
    closed: i < swiss.length - 1 // ya se pasó a la siguiente ronda sin marcar algún versus
  }));

  const d = evt.direct;
  if (d) {
    const upper = d.upper || [];
    upper.forEach((r, i) => add(`U${i + 1}`, r.name, r, { final: !d.hasLower && i === upper.length - 1 }));
    (d.lower || []).forEach((r, i) => add(`L${i + 1}`, r.name, r));
    add('GF', 'GRAN FINAL', d.gf, { final: !d.gfReset });
    add('GR', 'GRAN FINAL RESET', d.gfReset, { final: true });
  }

  const po = (evt.playoffs && evt.playoffs.rounds) || []; // torneos con el play off anterior
  po.forEach((r, i) => add(`P${i + 1}`, r.roundName, r, { open: true, final: i === po.length - 1 && r.matches && r.matches.length === 1 }));
  return out;
}

// ---------------------------------------------------------------------
//  Textos
// ---------------------------------------------------------------------
// Un apodo no puede dar formato, mencionar a nadie ni convertirse en link
const plain = (text, max = 60) => String(text == null ? '' : text).replace(/\s+/g, ' ').trim().slice(0, max)
  .replace(/[\\*_~`|>#[\]()<:-]/g, '\\$&').replace(/@/g, '@\u200b');
const bold = (text, max) => `**${plain(text, max) || '?'}**`;
const shout = (p) => bold(String((p && p.name) || '').toUpperCase());
const roundTitle = (label) => plain(/^\d+$/.test(label) ? `RONDA ${label}` : /^ronda/i.test(label) ? label.toUpperCase() : String(label || 'RONDA').toUpperCase());

function eventLink(evt) {
  const id = String(evt.id);
  const name = String(evt.title || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/, '') || 'torneo';
  const num = /^evt-([1-9]\d{11,13})$/.exec(id); // mismo formato que frontend/rutas.js
  return `${SITE_URL}/torneos/${num ? `${name}-${Number(num[1]).toString(36)}` : `${name}~${encodeURIComponent(id)}`}`;
}

function versusText(evt, r) {
  const lines = r.matches.filter(m => !(isBye(m.playerA) && isBye(m.playerB))).map(m => {
    const free = !m.playerB || isBye(m.playerB) ? m.playerA : !m.playerA || isBye(m.playerA) ? m.playerB : null;
    return free ? `${bold(free.name)} pasa libre` : `${bold(m.playerA.name)} 🆚 ${bold(m.playerB.name)}`;
  });
  return [`🔴 **EN VIVO: ${roundTitle(r.label)}**`, ...lines, `👉 <${eventLink(evt)}>`].join('\n');
}

function songText(r) {
  if (!r.song) return ''; // todavía no se sortea
  const title = (text) => /^Canción Libre/i.test(text) ? 'Libre' : text;
  if (r.more.length) {
    const games = [{ song: r.song, gameMode: r.mode }, ...r.more];
    return [`🔥 **BO${games.length}**`, ...games.map((g, i) =>
      `**${i + 1}.** 🎵 ${bold(title(g.song), 150)}${g.gameMode ? ` · 🎮 ${bold(g.gameMode, 80)}` : ''}`)].join('\n');
  }
  const song = title(r.song);
  return [song && `🎵 Canción: ${bold(song, 150)}`, r.mode && `🎮 Modo: ${bold(r.mode, 80)}`].filter(Boolean).join('\n');
}

function winnersText(r) {
  const names = r.matches.map(winnerOf).filter(p => p && !isBye(p)).map(shout);
  const label = plain(String(r.label || '').replace(/^ronda\s*/i, '').toUpperCase());
  return [r.final ? '**CAMPEÓN**' : `**${names.length === 1 ? 'GANADOR' : 'GANADORES'} ${label}**`, ...names].join('\n');
}

function splitText(text) {
  const parts = [''];
  for (const line of text.split('\n')) {
    const last = parts[parts.length - 1];
    if (last && last.length + line.length + 1 > MAX_TEXT) parts.push(line);
    else parts[parts.length - 1] = last ? `${last}\n${line}` : line;
  }
  return parts;
}

// Primero los ganadores de lo que terminó y después lo que empieza
function buildNotes(evt) {
  const rounds = readRounds(evt).filter(r => r.ready);
  const winners = rounds.filter(r => r.done).map(r => ({ key: `${r.key}:win`, round: r, text: winnersText(r) }));
  const starts = rounds.flatMap(r => [
    { key: `${r.key}:vs`, round: r, text: versusText(evt, r) },
    { key: `${r.key}:song`, round: r, text: songText(r) }
  ]).filter(n => n.text);
  return [...winners, ...starts];
}

// ---------------------------------------------------------------------
//  Envío
// ---------------------------------------------------------------------
function createDiscord(prisma, opts = {}) {
  const hook = readWebhook(process.env.DISCORD_WEBHOOK_URL);
  const wait = opts.wait !== undefined ? opts.wait : WAIT_MS;
  const retryWait = opts.retryWait || 20000;
  const send = opts.fetch || globalThis.fetch;
  if (!hook || !send) return { eventSaved() {} };
  console.log('[discord] Avisos de torneos activados.');

  const latest = new Map(); // id del torneo -> espera pendiente
  let queue = Promise.resolve();

  // Nunca se escribe el link del webhook en los registros
  async function call(method, path, body) {
    for (let attempt = 0; attempt < 5; attempt++) {
      const res = await send(hook + path, {
        method, signal: AbortSignal.timeout(10000),
        ...(body && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      });
      if (res.status === 429) {
        const info = await res.json().catch(() => ({}));
        await new Promise(r => setTimeout(r, Math.min(30000, (Number(info.retry_after) || 1) * 1000 + 100)));
        continue;
      }
      if (method !== 'POST' && res.status === 404) return null; // alguien borró el mensaje en Discord
      if (!res.ok) throw new Error(`Discord respondió ${res.status}`);
      return res.status === 204 ? null : res.json();
    }
    throw new Error('Discord pidió esperar demasiadas veces');
  }

  const content = (text) => ({ content: text, allowed_mentions: { parse: [] }, flags: SUPPRESS_EMBEDS });

  // El nombre del torneo va como autor del mensaje: así se distinguen si hay varios a la vez
  function author(evt) {
    const name = String(evt.title || '').replace(/discord|clyde/gi, '').replace(/[@#:`]/g, '').replace(/\s+/g, ' ').trim().slice(0, 80);
    return /^(everyone|here)?$/i.test(name) ? '7AU ESPORTS' : name;
  }

  async function publish(evt, text, oldIds) {
    const parts = splitText(text);
    const ids = [];
    for (let i = 0; i < parts.length; i++) {
      if (oldIds[i]) {
        await call('PATCH', `/messages/${oldIds[i]}`, content(parts[i]));
        ids.push(oldIds[i]);
      } else {
        const msg = await call('POST', '?wait=true', { ...content(parts[i]), username: author(evt) });
        ids.push(String(msg.id));
      }
    }
    for (const id of oldIds.slice(parts.length)) await call('DELETE', `/messages/${id}`);
    return ids;
  }

  const save = (eventId, key, text, ids) => prisma.$executeRaw`
    INSERT INTO "DiscordNote" ("eventId", "key", "text", "messageIds")
    VALUES (${eventId}::text, ${key}::text, ${text}::text, ${ids.join(',')}::text)
    ON CONFLICT ("eventId", "key") DO UPDATE SET "text" = EXCLUDED."text", "messageIds" = EXCLUDED."messageIds"`;

  async function sync(evt) {
    const eventId = String(evt.id);
    const rows = await prisma.$queryRaw`SELECT "key", "text", "messageIds" FROM "DiscordNote" WHERE "eventId" = ${eventId}::text`;
    const sent = new Map(rows.map(r => [r.key, { text: r.text, ids: r.messageIds ? r.messageIds.split(',') : [] }]));
    const notes = buildNotes(evt);

    for (const note of notes) {
      const old = sent.get(note.key);
      if (old && (old.text === note.text || !old.ids.length)) continue;
      // Torneo que ya iba avanzado al activar los avisos: lo que ya pasó no se anuncia
      if (!old && !rows.length && note.round.done) { await save(eventId, note.key, note.text, []); continue; }
      await save(eventId, note.key, note.text, await publish(evt, note.text, old ? old.ids : []));
    }

    // Rondas que ya no existen (por ejemplo, se deshizo la segunda Gran Final)
    const keys = new Set(readRounds(evt).map(r => r.key));
    for (const [key, old] of sent) {
      if (keys.has(key.split(':')[0])) continue;
      for (const id of old.ids) await call('DELETE', `/messages/${id}`);
      await prisma.$executeRaw`DELETE FROM "DiscordNote" WHERE "eventId" = ${eventId}::text AND "key" = ${key}::text`;
    }
  }

  // Se llama cada vez que se guarda un torneo. No hace esperar al moderador ni puede romper el guardado.
  // Si Discord falla, se vuelve a intentar hasta 3 veces (salvo que entretanto se guarde algo más nuevo).
  function eventSaved(evt, retry = 0) {
    const id = String(evt.id);
    clearTimeout(latest.get(id));
    latest.set(id, setTimeout(() => {
      latest.delete(id);
      queue = queue.then(() => sync(evt)).catch(error => {
        console.error('[discord] No se pudo avisar:', error.message);
        if (retry < 3 && !latest.has(id)) eventSaved(evt, retry + 1);
      });
    }, retry ? retryWait * retry : wait));
  }

  return { eventSaved: (evt) => eventSaved(evt) };
}

module.exports = { createDiscord, buildNotes, readWebhook };
