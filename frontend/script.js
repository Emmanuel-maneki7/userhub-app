console.log("Sistema 7AU Esports listo y conectado");

// ===== SISTEMA DE NOTIFICACIONES TOAST (ELEGANTES Y ESPORTS) =====
// Los estilos se inyectan desde aquí, así no necesitas tocar tu CSS ni tu HTML.
(function injectToastStyles() {
    if (document.getElementById('toast-styles')) return;
    const style = document.createElement('style');
    style.id = 'toast-styles';
    style.textContent = `
        #toast-container {
            position: fixed;
            top: 1.25rem;
            right: 1.25rem;
            z-index: 99999;
            display: flex;
            flex-direction: column;
            gap: 0.6rem;
            pointer-events: none;
            max-width: calc(100vw - 2.5rem);
        }
        .toast-item {
            pointer-events: auto;
            display: flex;
            align-items: center;
            gap: 0.75rem;
            min-width: 260px;
            max-width: 380px;
            padding: 0.85rem 1.1rem;
            border-radius: 0.85rem;
            background: linear-gradient(135deg, #1a0a10 0%, #2a0d18 100%);
            border: 1px solid #800020;
            border-left: 5px solid #c92a52;
            color: #f1e4e8;
            font-size: 0.85rem;
            font-weight: 600;
            box-shadow: 0 10px 30px rgba(0, 0, 0, 0.55), 0 0 18px rgba(128, 0, 32, 0.35);
            animation: toast-in 0.35s cubic-bezier(0.22, 1, 0.36, 1);
            word-break: break-word;
        }
        .toast-item.toast-success { border-left-color: #34d399; }
        .toast-item.toast-error   { border-left-color: #f43f5e; }
        .toast-item.toast-warning { border-left-color: #fbbf24; }
        .toast-item.toast-info    { border-left-color: #c92a52; }
        .toast-item i { flex-shrink: 0; }
        @keyframes toast-in {
            from { opacity: 0; transform: translateX(60px); }
            to   { opacity: 1; transform: translateX(0); }
        }
    `;
    document.head.appendChild(style);
})();

function showToast(message, type = 'info') {
    let container = document.getElementById('toast-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toast-container';
        document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = `toast-item toast-${type}`;

    let icon = 'ph-info text-wine-300';
    if (type === 'success') icon = 'ph-check-circle text-emerald-400';
    if (type === 'error') icon = 'ph-warning-circle text-rose-500';
    if (type === 'warning') icon = 'ph-bell text-amber-400';

    // El mensaje se inserta como texto (no como HTML) para evitar inyección con nicknames
    const iconEl = document.createElement('i');
    iconEl.className = `ph-bold ${icon} text-xl`;
    const textEl = document.createElement('span');
    textEl.textContent = String(message);
    toast.appendChild(iconEl);
    toast.appendChild(textEl);
    container.appendChild(toast);

    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(50px)';
        toast.style.transition = 'all 0.3s ease';
        setTimeout(() => toast.remove(), 300);
    }, 3500);
}

// Detecta el tipo de toast según el contenido del mensaje (para que cada alert() tenga su color)
function inferToastType(msg) {
    const m = String(msg).toLowerCase();
    if (msg.includes('⚠️') || m.includes('error') || m.includes('no se pudo') ||
        m.includes('incorrecto') || m.includes('rechaz') || m.includes('ocurrió un error')) return 'error';
    if (m.includes('por favor') || m.includes('no hay ') || m.includes('ya está inscrito') ||
        m.includes('ya existe') || m.includes('se necesitan') || m.includes('has alcanzado') ||
        m.includes('no coinciden') || m.includes('al menos')) return 'warning';
    if (m.includes('éxito') || m.includes('exitosamente') || m.includes('correctamente') ||
        m.includes('creado') || m.includes('creada') || m.includes('bienvenido') ||
        m.includes('sesión iniciada') || m.includes('actualizado') || m.includes('actualizada') ||
        m.includes('eliminado') || m.includes('cerrado sesión') || m.includes('ganador')) return 'success';
    return 'info';
}

// Reemplaza el alert nativo globalmente
window.alert = function (msg) {
    showToast(msg, inferToastType(String(msg)));
};

// ===== MODALES PROPIOS (reemplazan confirm() y prompt() del navegador) =====
function openModal({ title = '', message = '', confirmText = 'Aceptar', cancelText = 'Cancelar', danger = false, input = null }) {
    return new Promise(resolve => {
        const overlay = document.createElement('div');
        overlay.className = 'modal-overlay';

        const box = document.createElement('div');
        box.className = 'modal-box' + (danger ? ' modal-danger' : '');
        box.setAttribute('role', 'dialog');
        box.setAttribute('aria-modal', 'true');

        const icon = document.createElement('div');
        icon.className = 'modal-icon';
        icon.innerHTML = `<i class="ph-bold ${danger ? 'ph-warning' : 'ph-question'}"></i>`;

        const h = document.createElement('h3');
        h.textContent = title;
        const p = document.createElement('p');
        p.textContent = message;
        box.append(icon, h, p);

        let field = null;
        if (input) {
            field = document.createElement('input');
            field.className = 'modal-input';
            field.type = input.type || 'text';
            field.value = input.value != null ? input.value : '';
            box.appendChild(field);
        }

        const actions = document.createElement('div');
        actions.className = 'modal-actions';
        const cancelBtn = document.createElement('button');
        cancelBtn.type = 'button';
        cancelBtn.className = 'modal-btn modal-cancel';
        cancelBtn.textContent = cancelText;
        const okBtn = document.createElement('button');
        okBtn.type = 'button';
        okBtn.className = 'modal-btn ' + (danger ? 'modal-ok-danger' : 'modal-ok');
        okBtn.textContent = confirmText;
        actions.append(cancelBtn, okBtn);
        box.appendChild(actions);

        const close = (val) => {
            document.removeEventListener('keydown', onKey);
            overlay.classList.add('closing');
            setTimeout(() => overlay.remove(), 180);
            resolve(val);
        };
        const onKey = (e) => {
            if (e.key === 'Escape') close(input ? null : false);
            if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') close(input ? field.value : true);
        };

        cancelBtn.onclick = () => close(input ? null : false);
        okBtn.onclick = () => close(input ? field.value : true);
        overlay.addEventListener('mousedown', (e) => { if (e.target === overlay) cancelBtn.click(); });
        document.addEventListener('keydown', onKey);

        overlay.appendChild(box);
        document.body.appendChild(overlay);
        (field || okBtn).focus();
        if (field) field.select();
    });
}

function confirmDialog(message, opts = {}) {
    return openModal({
        title: opts.title || 'Confirmar acción',
        message: String(message).replace(/^⚠️\s*/, ''),
        confirmText: opts.confirmText || 'Confirmar',
        danger: !!opts.danger
    });
}

function promptDialog(message, defaultValue = '', opts = {}) {
    return openModal({
        title: opts.title || 'Ingresa un valor',
        message,
        confirmText: 'Aceptar',
        input: { value: defaultValue, type: opts.type || 'text' }
    });
}

// ===== OJITO PARA MOSTRAR / OCULTAR CONTRASEÑAS =====
function togglePassword(btn) {
    const input = btn.parentElement.querySelector('input');
    if (!input) return;
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    const icon = btn.querySelector('i');
    if (icon) icon.className = `ph-bold ${show ? 'ph-eye-slash' : 'ph-eye'}`;
    btn.setAttribute('aria-label', show ? 'Ocultar contraseña' : 'Mostrar contraseña');
    input.focus();
}

// Al cambiar de vista, todas las contraseñas vuelven a estar ocultas
function resetPasswordToggles() {
    document.querySelectorAll('.pw-toggle').forEach(btn => {
        const input = btn.parentElement.querySelector('input');
        if (input) input.type = 'password';
        const icon = btn.querySelector('i');
        if (icon) icon.className = 'ph-bold ph-eye';
        btn.setAttribute('aria-label', 'Mostrar contraseña');
    });
}

// Todas las peticiones al backend llevan el token de sesión.
// Si el servidor rechaza la acción, se muestra el motivo en vez de fallar en silencio.
(function patchFetchForAuth() {
    const nativeFetch = window.fetch ? window.fetch.bind(window) : null;
    if (!nativeFetch) return;
    let lastToast = 0;
    window.fetch = async function (input, init) {
        const url = typeof input === 'string' ? input : (input && input.url) || '';
        const token = (typeof state !== 'undefined' && state.currentUser && state.currentUser.token) || null;
        const isApi = typeof API_BASE !== 'undefined' && url.indexOf(API_BASE) === 0;
        if (isApi && token) {
            init = Object.assign({}, init);
            const headers = new Headers(init.headers || {});
            if (!headers.has('Authorization')) headers.set('Authorization', 'Bearer ' + token);
            init.headers = headers;
        }
        const res = await nativeFetch(input, init);
        try {
            const method = String((init && init.method) || 'GET').toUpperCase();
            const isLogin = url.indexOf('/users/login') !== -1;
            const isPanel = url.indexOf('/admin/users') !== -1; // el panel de cuentas muestra sus propios mensajes
            if (isApi && !isLogin && res.status === 401 && state.currentUser) {
                if (Date.now() - lastToast > 4000) {
                    lastToast = Date.now();
                    showToast('Tu sesión expiró. Vuelve a iniciar sesión para continuar.', 'warning');
                }
                state.currentUser = null;
                saveState();
                if (typeof renderNavActions === 'function') renderNavActions();
                navigateTo('view-login');
            } else if (isApi && !isPanel && res.status === 403 && method !== 'GET' && Date.now() - lastToast > 4000) {
                lastToast = Date.now();
                showToast('No tienes permisos para hacer esta acción.', 'error');
            }
        } catch (e) { /* ignorar */ }
        return res;
    };
})();

// Para probar con un backend local, define window.UH_API_BASE = 'http://localhost:3000/api' antes de cargar este archivo
const API_BASE = window.UH_API_BASE || 'https://userhub-app.onrender.com/api';
const API_URL = `${API_BASE}/users`;

const MOD_TAG = { id: 'tag-mod', name: 'MODERADOR', color: '#2563eb' };
const tagKey = (dbId) => `tag-db-${dbId}`;

let state = {
    currentUser: JSON.parse(localStorage.getItem('uh_current_user')) || null,
    tabs: [],
    tiers: [],
    // Las etiquetas vienen del servidor; MODERADOR es automática (depende del rol de la cuenta)
    tags: [MOD_TAG],
    clans: JSON.parse(localStorage.getItem('uh_clans')) || ['Sin Familia / Ninguno', 'TalentYouth', 'Audition Kings'],
    assignments: {},   // se arma con las etiquetas que devuelve el servidor para cada usuario
    users: [],
    activeEvent: JSON.parse(localStorage.getItem('uh_active_event')) || null, // el torneo abierto en este navegador
    activeEvents: [],  // resumen de todos los torneos en curso
    eventHistory: []   // historial compartido: viene del servidor
};

let activeTabId = null;

// Las sesiones guardadas antes de la actualización de seguridad no tienen token: se pide iniciar sesión de nuevo
if (state.currentUser && !state.currentUser.token) {
    state.currentUser = null;
    localStorage.removeItem('uh_current_user');
    window.addEventListener('load', () => {
        setTimeout(() => { try { showToast('Por seguridad, vuelve a iniciar sesión.', 'info'); } catch (e) { /* ignorar */ } }, 800);
    });
}

// Solo admin/mod conservan el evento activo en localStorage; el resto siempre lo pide al servidor
if (!isPrivilegedUser()) {
    state.activeEvent = null;
    localStorage.removeItem('uh_active_event');
}

// ===== HELPERS NUEVOS =====
// Normaliza el rol que venga del servidor: "moderator", "MODERADOR", "ROLE_MODERATOR"... => 'MODERATOR'
function normalizeRole(r) {
    const v = String(r || '').trim().toUpperCase().replace(/^ROLE_/, '');
    if (v === 'MODERATOR' || v === 'MODERADOR' || v === 'MOD') return 'MODERATOR';
    if (v === 'ADMIN' || v === 'ADMINISTRATOR' || v === 'ADMINISTRADOR') return 'ADMIN';
    return 'USER';
}

function currentRoleKey() {
    const cu = state.currentUser;
    if (!cu) return 'USER';
    if (String(cu.nickname || '').toLowerCase() === 'admin') return 'ADMIN';
    return normalizeRole(cu.role);
}

// Administrador y moderador tienen exactamente los mismos permisos en la página
function isPrivilegedUser() {
    const key = currentRoleKey();
    return !!state.currentUser && (key === 'ADMIN' || key === 'MODERATOR');
}

function roleChipHTML() {
    const key = currentRoleKey();
    if (key === 'ADMIN') return '<span class="role-chip role-admin">ADMIN</span>';
    if (key === 'MODERATOR') return '<span class="role-chip role-mod">MODERADOR</span>';
    return '';
}

const MAX_HISTORY = 15;

// Re-render sin tocar el servidor (se usa en TODAS las acciones del admin)
function refreshTournamentViews() {
    renderTournamentAdmin();
    renderUserEventsView(true);
    syncTournamentSetupUI();
    syncUrl();
}

// Rellena una lista del formulario cuando cambia en el torneo (sin borrar lo que se esté escribiendo)
function loadPoolField(id, evt, pool) {
    const el = document.getElementById(id);
    const text = (pool || []).join('\n');
    const key = `${evt.id}|${text}`;
    if (!el || el.dataset.loaded === key) return;
    el.dataset.loaded = key;
    el.value = text;
}

function syncPoolForms(evt) {
    if (!evt) return;
    const prefix = evt.type === 'DIRECT' ? 'direct' : (evt.type === 'SCORE' ? 'score' : 'event');
    loadPoolField(`${prefix}-song-list-input`, evt, evt.songPool);
    if (prefix === 'direct') loadPoolField('direct-lower-song-list-input', evt, evt.lowerSongPool);
    if (prefix === 'event') {
        const ti = document.getElementById('event-title-input');
        if (ti && !ti.value) ti.value = evt.title;
    }
    const t = document.getElementById(`${prefix}-allmodes-toggle`);
    const key = `${evt.id}|${(evt.gameModePool || []).join('\n')}`;
    if (t && t.dataset.loaded !== key) {
        t.dataset.loaded = key;
        fillModeForm(prefix, evt);
    }
}

function syncTournamentSetupUI() {
    renderEventLobby();
    syncPoolForms(state.activeEvent);
    const area = document.getElementById('event-registration-area');
    if (area) {
        if (state.activeEvent && (!state.activeEvent.type || state.activeEvent.type === 'SWISS') && state.activeEvent.status === 'SETUP') {
            area.classList.remove('hidden');
            renderParticipantsBadges();
        } else {
            area.classList.add('hidden');
        }
    }
    syncDirectUI();
}

// ===== GUARDADO / CARGA DEL EVENTO ACTIVO =====
// El SERVIDOR es la fuente de verdad. Cada navegador (admin, moderador o usuario) solo
// manda cambios cuando el evento realmente cambió localmente, y en cualquier otro caso
// se sincroniza con lo que diga el servidor (incluido "ya no existe").
let saveEventTimer = null;
let eventRev = 0;          // sube con cada cambio/borrado local (descarta respuestas GET atrasadas)
let eventDirty = false;    // hay cambios locales aún no confirmados por el servidor
let serverRev = null;      // versión del torneo que se conoce del servidor (0 = no hay torneo, null = desconocida)
let eventSaving = false;
let multiEvents = true;     // false si el servidor aún no se actualizó y solo admite un torneo
let creatingEvent = false;  // se está llenando el formulario de un torneo nuevo
let openEventId = (state.activeEvent && state.activeEvent.id) || sessionStorage.getItem('uh_open_event') || null;
let autoOpenEvent = true;   // con un solo torneo en curso se entra directo
const undoStacks = {};      // pasos de "Retroceder" de cada torneo abierto en esta sesión
let saveFailWarned = false;
let tournamentViewStale = false; // llegó un cambio mientras se escribía: se dibuja al terminar

function eventPayloadJson(evt) {
    // El historial de "Retroceder" NO se sincroniza (es local y pesado)
    const { historyStates, ...payload } = evt;
    return JSON.stringify(payload);
}

// Lo que se cargó de localStorage se considera ya sincronizado (no se vuelve a subir tal cual)
let lastSyncedJson = state.activeEvent ? eventPayloadJson(state.activeEvent) : null;

function persistActiveEventLocal() {
    try {
        if (openEventId) sessionStorage.setItem('uh_open_event', openEventId);
        else sessionStorage.removeItem('uh_open_event');
        if (state.activeEvent && isPrivilegedUser()) {
            localStorage.setItem('uh_active_event', JSON.stringify(state.activeEvent));
        } else {
            localStorage.removeItem('uh_active_event');
        }
    } catch (e) {
        console.error("localStorage lleno o fallando:", e);
    }
}

function saveActiveEventToDB() {
    if (!state.activeEvent) return;

    const json = eventPayloadJson(state.activeEvent);
    if (json === lastSyncedJson) return; // nada cambió: no se sube (evita resucitar eventos viejos)

    eventRev++;
    eventDirty = true;
    if (serverRev === 0) markUnsavedEvent(state.activeEvent.id);
    scheduleEventSave(300);
}

// Recuerda en este navegador un torneo nuevo que aún no llega al servidor: si se recarga la
// página antes de que se guarde, se vuelve a enviar en vez de perderse.
function markUnsavedEvent(id) {
    try {
        if (id) localStorage.setItem('uh_unsaved_event', id);
        else localStorage.removeItem('uh_unsaved_event');
    } catch (e) { /* sin almacenamiento */ }
}
function resumeUnsavedEvent() {
    const id = localStorage.getItem('uh_unsaved_event');
    if (!id || !isPrivilegedUser()) return;
    if (!state.activeEvent || state.activeEvent.id !== id) return markUnsavedEvent(null);
    serverRev = 0;
    eventDirty = true;
    scheduleEventSave(0);
}

function scheduleEventSave(ms) {
    clearTimeout(saveEventTimer);
    saveEventTimer = setTimeout(pushActiveEvent, ms);
}

// Sube el torneo indicando sobre qué versión se trabajó. Si otro admin/moderador guardó
// antes, el servidor responde 409 y se combinan los dos cambios en vez de pisarlos.
async function pushActiveEvent() {
    if (eventSaving || !state.activeEvent) return;
    eventSaving = true;
    const id = state.activeEvent.id;
    const sent = eventPayloadJson(state.activeEvent);
    let retry = 0; // ms para reintentar; null = no insistir hasta el próximo cambio
    try {
        const base = serverRev === null ? '' : `?base=${serverRev}`;
        const res = await fetch(`${API_BASE}/events/active${base}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: sent
        });
        const body = await res.json().catch(() => null);
        if (!state.activeEvent || state.activeEvent.id !== id) return; // se eliminó o reemplazó mientras tanto

        if (res.ok) {
            serverRev = (body && body._rev) || null;
            lastSyncedJson = sent;
            saveFailWarned = false;
            markUnsavedEvent(null);
        } else if (res.status === 409) {
            resolveEventConflict((body && body.current) || null);
        } else if (res.status === 401 || res.status === 403) {
            lastSyncedJson = sent; // sin permiso: se descarta lo local y se vuelve a lo del servidor
            eventDirty = false;
            fetchActiveEventFromDB().then(refreshTournamentViews);
        } else if (res.status < 500) {
            retry = null;
            showToast(`No se guardó el último cambio del torneo: ${(body && body.error) || 'error ' + res.status}`, 'error');
        } else {
            throw new Error(`HTTP ${res.status}`);
        }
    } catch (err) {
        console.error("Error guardando evento en DB:", err);
        retry = 3000;
        if (!saveFailWarned) {
            saveFailWarned = true;
            showToast('No se pudo guardar el torneo. Se reintentará solo; no cierres esta página.', 'warning');
        }
    } finally {
        eventSaving = false;
        if (state.activeEvent) {
            eventDirty = eventPayloadJson(state.activeEvent) !== lastSyncedJson;
            if (eventDirty && retry !== null) scheduleEventSave(retry);
        }
    }
}

// Otro admin/moderador guardó antes que nosotros
function resolveEventConflict(remote) {
    const local = state.activeEvent;
    const base = lastSyncedJson ? JSON.parse(lastSyncedJson) : null;
    const isNew = !base || base.id !== local.id; // torneo recién creado en este navegador

    serverRev = remote ? (remote._rev || null) : 0;
    if (remote) delete remote._rev;
    lastSyncedJson = remote ? JSON.stringify(remote) : null;
    eventRev++;

    if (isNew && (!remote || remote.id === local.id || (base && remote.id === base.id))) return; // el reemplazo ya se confirmó: se vuelve a enviar

    if (!remote || remote.id !== local.id) {
        state.activeEvent = remote;
        openEventId = remote ? remote.id : null;
        showToast(remote
            ? `Otro moderador creó el torneo "${remote.title}". Ahora se muestra ese.`
            : 'Otro moderador eliminó o finalizó este torneo.', 'warning');
    } else {
        applyMergedEvent(mergeEventValue(base, JSON.parse(eventPayloadJson(local)), remote));
    }
    persistActiveEventLocal();
    tournamentViewStale = true;
    refreshStaleTournament();
    renderUserEventsView(true);
}

// Reemplaza el torneo por la versión combinada y recalcula lo que depende de los resultados
function applyMergedEvent(merged) {
    const historyStates = (state.activeEvent && state.activeEvent.historyStates) || [];
    const evt = state.activeEvent = { ...merged, historyStates };
    if (evt.type === 'SCORE' || evt.status === 'SETUP') return;
    (evt.swissRounds || []).forEach(r => r.matches.forEach(m => {
        if (m.winnerId && ![m.playerA, m.playerB].some(p => p && String(p.id) === String(m.winnerId))) m.winnerId = null;
    }));
    if ((evt.swissRounds || []).length) updateLeaderboard();
    if (evt.direct) recomputeDirect(evt);
}

const mergeKey = (x) => {
    if (!x || typeof x !== 'object') return undefined;
    const k = [x.id, x.matchId, x.roundNumber, x.number, x.round, x.participant && x.participant.id].find(v => v !== undefined && v !== '');
    return k === undefined ? undefined : String(k);
};

// Quién juega contra quién: si cambia, los resultados de ambos lados ya no se pueden mezclar
function mergeStructure(key, v) {
    if (v.roundNumber !== undefined && v.matches) return swissPairKey(v);
    if (key === 'direct' && v.upper) {
        return `${v.size}|${v.hasLower}|` + v.upper[0].matches.map(m => [m.playerA, m.playerB].map(p => p && p.id).join('-')).join('|');
    }
    return null;
}

// Combina dos versiones (local y remote) que salieron de la misma base.
// Lo que cambió uno solo se conserva; si ambos tocaron exactamente lo mismo, queda lo local (lo último).
function mergeEventValue(base, local, remote, key = '') {
    const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    if (same(local, remote) || same(local, base)) return remote;
    if (same(remote, base)) return local;
    if (key === 'adjust') { base = base || {}; local = local || {}; remote = remote || {}; }
    if (local == null) return local;
    if (remote == null) return base == null ? local : remote;
    if (typeof local !== 'object' || typeof remote !== 'object') return local;
    if (base == null) return remote;             // los dos crearon lo mismo (ej. la ronda siguiente): vale el primero
    if (key === 'rooms' || (key === 'playoffs' && local.rounds)) return local;

    if (Array.isArray(local) && Array.isArray(remote) && Array.isArray(base)) {
        const index = (arr) => {
            const m = new Map(arr.map(x => [mergeKey(x), x]));
            return m.has(undefined) || m.size !== arr.length ? null : m;
        };
        const [b, l, r] = [base, local, remote].map(index);
        if (!b || !l || !r) return local;
        const order = same([...l.keys()], [...b.keys()]) ? [...r.keys(), ...l.keys()] : [...l.keys(), ...r.keys()];
        const out = [];
        new Set(order).forEach(k => {
            const inBase = b.has(k);
            if (inBase && (!l.has(k) || !r.has(k))) return; // alguien lo quitó
            out.push(l.has(k) && r.has(k) ? mergeEventValue(b.get(k), l.get(k), r.get(k)) : (l.get(k) || r.get(k)));
        });
        return out;
    }

    const sl = mergeStructure(key, local), sr = mergeStructure(key, remote);
    if (sl !== sr) return sl === mergeStructure(key, base) ? remote : (sr === mergeStructure(key, base) ? local : remote);

    // Dos moderadores sortearon la misma ronda a la vez: vale entero el sorteo que llegó primero
    if (!base.drawnAt && local.drawnAt && remote.drawnAt) {
        const { song, gameMode, more, bestOf, drawnAt } = remote;
        local = { ...local, song, gameMode, more, bestOf, drawnAt };
    }

    const out = {};
    new Set([...Object.keys(remote), ...Object.keys(local)]).forEach(k => {
        const v = mergeEventValue(base[k], local[k], remote[k], k);
        if (v !== undefined) out[k] = v;
    });
    return out;
}

// Dibuja el panel de torneos si quedó atrasado, salvo que se esté escribiendo en él
function refreshStaleTournament() {
    if (!tournamentViewStale || !isViewOpen('view-tournaments') || isEditingIn('view-tournaments')) return;
    tournamentViewStale = false;
    renderTournamentAdmin();
    syncTournamentSetupUI();
}

// Se llama cuando el evento se elimina o se archiva en este navegador
function markEventRemovedLocally() {
    clearTimeout(saveEventTimer);
    eventRev++;
    eventDirty = false;
    lastSyncedJson = null;
    serverRev = 0;
}

// Un evento válido siempre trae título y estado
function isValidEvent(data) {
    return !!data && typeof data === 'object' && !!data.title && !!data.status;
}

// Resumen de un torneo para la lista (mismo formato que envía el servidor)
function summarizeEvent(e) {
    const champion = getEventChampion(e);
    return {
        id: e.id,
        type: e.type || 'SWISS',
        title: e.title,
        status: e.status,
        round: e.currentRound || 0,
        rounds: (e.type === 'SCORE' ? e.totalRounds : e.maxSwissRounds) || 0,
        players: (e.participants || []).filter(p => p.id !== 'bot-bye').length,
        champion: champion ? champion.name : null
    };
}

// Torneos que puede ver esta persona (los jugadores no ven los que aún están en inscripción)
function visibleEvents() {
    const open = state.activeEvent;
    const list = state.activeEvents.map(e => (open && e.id === open.id ? { ...e, ...summarizeEvent(open) } : e));
    if (open && !list.some(e => e.id === open.id)) list.push(summarizeEvent(open));
    return list
        .filter(e => isPrivilegedUser() || e.status !== 'SETUP')
        .sort((a, b) => String(a.id).localeCompare(String(b.id)));
}

async function fetchJson(path) {
    // cache:'no-store' + parámetro único: evita que el navegador devuelva una respuesta vieja
    const res = await fetch(`${API_BASE}${path}?_=${Date.now()}`, { cache: 'no-store' });
    if (res.status === 404 || res.status === 204) return { missing: true };
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return { data: await res.json() };
}

async function fetchEventList() {
    const list = await fetchJson('/events/active/list');
    multiEvents = !list.missing;
    if (multiEvents) {
        eventListLoaded = true;
        state.activeEvents = Array.isArray(list.data) ? list.data : [];
        return null;
    }
    const only = (await fetchJson('/events/active')).data;
    eventListLoaded = true;
    state.activeEvents = isValidEvent(only) ? [{ ...summarizeEvent(only), rev: only._rev }] : [];
    return only;
}

function closeOpenEvent() {
    markUnsavedEvent(null);
    state.activeEvent = null;
    openEventId = null;
    lastSyncedJson = null;
    serverRev = 0;
    persistActiveEventLocal();
}

// Actualiza la lista de torneos en curso y el que está abierto
async function fetchActiveEventFromDB() {
    // Si hay cambios locales sin confirmar, no se pisan con datos del servidor
    const wasDirty = eventDirty;
    const revAtStart = eventRev;
    const outdated = () => wasDirty || eventDirty || revAtStart !== eventRev;

    try {
        const only = await fetchEventList();
        if (outdated()) return;

        // Con un solo torneo se entra directo, sin tener que elegir
        if (!openEventId && !creatingEvent && autoOpenEvent && !linkEventId) {
            const options = visibleEvents();
            if (options.length === 1) openEventId = options[0].id;
        }
        const item = state.activeEvents.find(e => e.id === openEventId);
        if (!item) {
            const title = state.activeEvent && state.activeEvent.title;
            const hadId = !!openEventId;
            closeOpenEvent();
            if (title) {
                // Terminó mientras lo veía: no se salta solo a otro torneo para evitar confusiones
                autoOpenEvent = false;
                if (isPrivilegedUser()) showToast(`"${title}" ya fue finalizado o eliminado.`, 'info');
            } else if (hadId) {
                return fetchActiveEventFromDB(); // el guardado de una visita anterior ya no existe
            }
            return;
        }
        if (state.activeEvent && state.activeEvent.id === item.id && item.rev && item.rev === serverRev) return; // sin cambios

        const data = multiEvents ? (await fetchJson(`/events/active/${encodeURIComponent(item.id)}`)).data : only;
        if (outdated() || openEventId !== item.id) return;
        if (!isValidEvent(data)) return closeOpenEvent();

        serverRev = data._rev || null;
        delete data._rev;
        const same = state.activeEvent && state.activeEvent.id === data.id;
        data.historyStates = (same && state.activeEvent.historyStates) || undoStacks[data.id] || [];
        state.activeEvent = data;
        lastSyncedJson = eventPayloadJson(data);
        persistActiveEventLocal();
    } catch (err) {
        console.error("Error obteniendo torneos de DB:", err); // se conserva lo que había
    }
}

// Termina de guardar el torneo abierto antes de pasar a otro. false = no se pudo guardar.
async function leaveOpenEvent() {
    for (let i = 0; i < 20 && state.activeEvent && eventDirty; i++) {
        clearTimeout(saveEventTimer);
        await pushActiveEvent();
        if (eventDirty) await new Promise(r => setTimeout(r, 200));
    }
    if (state.activeEvent && eventDirty) {
        scheduleEventSave(1000);
        showToast('El último cambio de este torneo aún no se guarda. Revisa tu conexión e inténtalo de nuevo.', 'warning');
        return false;
    }
    if (state.activeEvent) undoStacks[state.activeEvent.id] = state.activeEvent.historyStates || [];
    clearTimeout(saveEventTimer);
    eventRev++;
    eventDirty = false;
    lastChampionKey = undefined;                     // que no suene como campeón recién coronado
    Object.keys(songKeys).forEach(k => delete songKeys[k]);
    closeOpenEvent();
    return true;
}

// Entrar a un torneo de la lista
async function openTournament(id) {
    if (state.activeEvent && state.activeEvent.id === id) return;
    if (!await leaveOpenEvent()) return;
    creatingEvent = false;
    openEventId = id;
    if (isViewOpen('view-events')) {
        linkEventId = id;
        eventSection = null;
        syncUrl(false);
    } else {
        history.pushState(null, '', eventPath(id, 'view-tournaments'));
    }
    renderEventLobby();
    await fetchActiveEventFromDB();
    if (openEventId === id && !state.activeEvent) showToast('No se pudo abrir el torneo. Inténtalo de nuevo.', 'error');
    refreshTournamentViews();
}

// Mostrar el formulario para crear otro torneo (los demás siguen en curso)
async function startCreatingEvent() {
    if (creatingEvent || !await leaveOpenEvent()) return;
    creatingEvent = true;
    if (isViewOpen('view-tournaments')) syncUrl(false);
    ['event-title-input', 'direct-title-input', 'score-title-input'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = '';
    });
    refreshTournamentViews();
    const first = document.querySelector('#view-tournaments [id$="-title-input"]:not(.hidden *)');
    if (first) first.focus();
}

function eventStatusText(e) {
    if (e.champion) return `Ganador: ${e.champion}`;
    if (e.status === 'SETUP') return 'En inscripción';
    if (e.status === 'SWISS' || e.status === 'PLAYING') return `Ronda ${e.round} de ${e.rounds}`;
    return 'En PlayOffs';
}

function eventCardsHTML(list, view = 'view-events') {
    const kinds = { SWISS: ['ph-trophy', 'Torneo suizo'], DIRECT: ['ph-lightning', 'Play Off Directo'], SCORE: ['ph-list-numbers', 'Por puntaje'] };
    return list.map(e => {
        const [icon, kind] = kinds[e.type] || kinds.SWISS;
        const open = e.id === openEventId;
        return `
            <a href="${escapeHtml(eventPath(e.id, view))}" data-ir="torneo" data-id="${escapeHtml(e.id)}" class="ev-card ${open ? 'open' : ''}" ${open ? 'aria-current="true"' : ''}>
                <span class="ev-kind"><i class="ph-bold ${icon}"></i> ${kind}</span>
                <b class="ev-title">${escapeHtml(e.title)}</b>
                <span class="ev-info">${escapeHtml(eventStatusText(e))}, ${e.players} ${e.players === 1 ? 'jugador' : 'jugadores'}</span>
                <span class="ev-go">${open ? 'Abierto' : 'Entrar'}</span>
            </a>`;
    }).join('');
}

// Lista de torneos en curso (panel de moderadores y vista de jugadores)
function renderEventLobby() {
    const list = visibleEvents();
    const admin = document.getElementById('tourn-lobby');
    if (admin && isPrivilegedUser()) {
        const mode = state.activeEvent ? 'open' : (creatingEvent || list.length === 0 ? 'create' : 'pick');
        const view = document.getElementById('view-tournaments');
        ['open', 'create', 'pick'].forEach(m => view.classList.toggle('mode-' + m, m === mode));
        if (mode === 'open' && tournamentTab !== tabForEvent(state.activeEvent)) setTournamentTab(tabForEvent(state.activeEvent));

        admin.innerHTML = list.length === 0 ? '' : `
            <h3 class="ev-head">Torneos en curso</h3>
            <div class="ev-cards">
                ${eventCardsHTML(list, 'view-tournaments')}
                ${multiEvents ? `
                    <button type="button" class="ev-card ev-new ${mode === 'create' ? 'open' : ''}" onclick="startCreatingEvent()">
                        <i class="ph-bold ph-plus"></i>
                        <b class="ev-title">Crear torneo</b>
                    </button>` : ''}
            </div>
            ${mode === 'pick' ? '<p class="ev-hint">Elige a cuál quieres entrar o crea uno nuevo.</p>' : ''}
            ${mode === 'open' ? `
                <div class="sec-bar ev-share">
                    <p class="ev-info">Link para los jugadores${state.activeEvent.status === 'SETUP' ? ' (verán los versus cuando empiece)' : ''}:
                        <b>${escapeHtml(location.host + eventPath(state.activeEvent.id))}</b></p>
                    ${copyLinkButton(state.activeEvent.id)}
                </div>` : ''}`;
    }
    const pub = document.getElementById('events-lobby');
    if (pub) {
        const needed = list.length > 1 || (list.length === 1 && !state.activeEvent);
        pub.innerHTML = needed ? `
            <h3 class="ev-head">Hay ${list.length} ${list.length === 1 ? 'torneo' : 'torneos'} en curso</h3>
            <div class="ev-cards">${eventCardsHTML(list)}</div>` : '';
    }
}

// Estado del torneo justo después de cada paso (para que "Retroceder" deshaga solo ese paso)
const undoAfter = new WeakMap();

function saveState() {
    if (state.activeEvent) {
        openEventId = state.activeEvent.id;
        creatingEvent = false;
    }
    const steps = state.activeEvent && state.activeEvent.historyStates;
    const lastStep = steps && steps[steps.length - 1];
    if (lastStep && !undoAfter.has(lastStep)) undoAfter.set(lastStep, eventPayloadJson(state.activeEvent));

    try {
        localStorage.setItem('uh_clans', JSON.stringify(state.clans));

        if (state.currentUser) {
            localStorage.setItem('uh_current_user', JSON.stringify(state.currentUser));
        } else {
            localStorage.removeItem('uh_current_user');
        }
    } catch (e) {
        console.error("localStorage lleno o fallando:", e);
    }
    persistActiveEventLocal();

    // Solo admin/mod publican, y únicamente si el evento cambió respecto a lo sincronizado
    if (state.activeEvent && isPrivilegedUser()) saveActiveEventToDB();
}

async function fetchGlobalConfig() {
    try {
        const [clansRes, tiersRes, tabsRes, tagsRes, historyRes, liveRes] = await Promise.all([
            fetch(`${API_BASE}/clans`),
            fetch(`${API_BASE}/tiers`),
            fetch(`${API_BASE}/tabs`),
            fetch(`${API_BASE}/tags`),
            fetch(`${API_BASE}/events/history`, { cache: 'no-store' }),
            fetch(`${API_BASE}/live`, { cache: 'no-store' })
        ]);

        if (liveRes.ok) applyLive(await liveRes.json());

        if (tagsRes.ok) {
            const dbTags = await tagsRes.json();
            state.tags = [
                ...dbTags.map(t => ({ id: tagKey(t.id), dbId: t.id, name: t.name, color: t.color })),
                MOD_TAG
            ];
        }

        if (historyRes.ok) {
            const list = await historyRes.json();
            if (Array.isArray(list)) { state.eventHistory = list; historyLoaded = true; }
        }

        if (clansRes.ok) {
            const dbClans = await clansRes.json();
            const realClans = dbClans.map(c => c.name).filter(n => n !== 'Sin Familia / Ninguno' && !isLiveClanName(n));
            if (realClans.length > 0) {
                state.clans = ['Sin Familia / Ninguno', ...realClans];
            }
        }

        if (tabsRes.ok) {
            const dbTabs = await tabsRes.json();
            state.tabs = dbTabs;
            if (dbTabs.length > 0 && !activeTabId) {
                activeTabId = dbTabs[0].id;
            }
        }

        if (tiersRes.ok) {
            const dbTiers = await tiersRes.json();
            state.tiers = dbTiers.map(t => ({
                id: `tier-${t.id}`,
                dbId: t.id,
                name: t.name,
                color: t.color,
                tabId: t.tabId || (state.tabs.length > 0 ? state.tabs[0].id : null)
            }));
        }
    } catch (err) {
        console.error("Error al cargar configuración global:", err);
    }
}

// keepLink = true cuando se abre un link que ya eligió torneo o sección (ver rutas.js)
function navigateTo(viewId, keepLink = false) {
    const isPrivileged = isPrivilegedUser();
    const wanted = routing ? location.pathname : VIEW_PATHS[viewId];
    if (!keepLink) {
        linkEventId = eventSection = adminSection = pendingTab = null;
        linkSegment = '';
    }

    const needsAccount = ['view-admin', 'view-tournaments', 'view-profile-card', 'view-profile-edit'].includes(viewId);
    if (needsAccount && !state.currentUser) {
        viewId = 'view-login';
        returnPath = wanted;
    } else if (viewId === 'view-login' && !/^\/(iniciar-sesion|registro)/.test(location.pathname)) {
        returnPath = location.pathname;
    } else if (viewId !== 'view-login' && viewId !== 'view-register') {
        returnPath = null;
    }

    if ((viewId === 'view-admin' || viewId === 'view-tournaments') && !isPrivileged) {
        viewId = 'view-home';
        if (state.currentUser && state.currentUser.id) {
            // Puede que el admin te haya dado el rol hace poco: se pregunta al servidor y se reintenta
            fetchUsers().then(() => {
                if (isPrivilegedUser()) goPath(wanted, true);
                else showToast(`Tu cuenta es "${state.currentUser ? (state.currentUser.role || 'USER') : 'USER'}" según el servidor. Pídele al admin que te asigne el rol de Moderador y confirma que se guardó.`, 'warning');
            });
        }
    }

    resetPasswordToggles();
    if (viewId !== 'view-tournaments') creatingEvent = false;
    autoOpenEvent = true;

    const sections = document.querySelectorAll('.view-section');
    sections.forEach(section => section.classList.add('hidden'));

    const targetSection = document.getElementById(viewId);
    if (targetSection) {
        targetSection.classList.remove('hidden');
        window.scrollTo(0, 0);
    }

    syncUrl(false);
    renderNavActions();
    if (viewId !== 'view-live') {
        const liveBox = document.getElementById('live-view-container');
        if (liveBox) liveBox.innerHTML = '';
        stopWatching();
        liveRenderedSig = null;
    } else {
        renderLiveView();
        refreshLiveOnly().then(() => renderLiveView());
    }
    if (viewId === 'view-home') Promise.all([fetchUsers(), fetchActiveEventFromDB()]).then(() => { renderPublicTiers(); renderHomeStats(); });
    if (viewId === 'view-tiers') { renderPublicTiers(); fetchUsers().then(() => { renderPublicTiers(); syncUrl(); }); }
    if (viewId === 'view-admin') renderAdminSections();
    if (viewId === 'view-admin') fetchUsers().then(() => renderAdminPanel());
    let loading = null;
    if (viewId === 'view-tournaments') loading = Promise.all([fetchUsers(), fetchActiveEventFromDB()]).then(() => {
        renderTournamentAdmin();
        syncTournamentSetupUI();
        syncUrl();
    });
    if (viewId === 'view-events') {
        if (linkEventId) renderUserEventsView(true);
        loading = Promise.all([linkEventId || state.users.length === 0 ? fetchUsers() : null, fetchActiveEventFromDB()]).then(() => {
            renderUserEventsView(true);
            syncUrl();
        });
    }
    if (viewId === 'view-event-history') { renderEventHistory(); fetchUsers().then(() => renderEventHistory()); }
    if (viewId === 'view-profile-card') { renderProfileCard(); Promise.all([fetchUsers(), loadShop()]).then(() => renderProfileCard()); }
    if (viewId === 'view-profile-edit') {
        fillProfileEditForm();
        if (!profileExtrasLoaded) fetchUsers().then(() => {
            if (isViewOpen('view-profile-edit') && state.currentUser && !profileExtrasLoaded) fillProfileExtras();
        });
    }
    if (viewId === 'view-register') fillCountrySelect('reg-country', document.getElementById('reg-country').value);
    return loading;
}

// Vista visible ahora mismo (para marcar el enlace activo de la barra)
function currentViewId() {
    const v = Array.from(document.querySelectorAll('.view-section')).find(s => !s.classList.contains('hidden'));
    return v ? v.id : 'view-home';
}

function navLinkHTML(view, icon, label, extraClass = '') {
    const active = currentViewId() === view ? ' active' : '';
    return `<a href="${VIEW_PATHS[view]}" data-ir="" class="nav-link${active}${extraClass ? ' ' + extraClass : ''}" title="${label}">
                <i class="ph-bold ${icon}"></i><span>${label}</span>
            </a>`;
}

// Página del juego: se abre en otra pestaña (también está en la barra de arriba, en index.html)
const PLAY_BUTTON_HTML = `
                <a href="https://7audition.pages.dev/" aria-label="Jugar 7Audition (se abre en otra pestaña)" target="_blank" rel="noopener" class="btn btn-play">
                    <i class="ph-bold ph-game-controller" aria-hidden="true"></i>
                    <span>Jugar 7Audition</span>
                </a>`;

function renderNavActions() {
    const navContainer = document.getElementById('nav-actions');
    const ctaButtons = document.getElementById('home-cta-buttons');
    if (!navContainer) return;

    if (state.currentUser) {
        const isPrivileged = isPrivilegedUser();
        const cu = state.currentUser;
        const profileActive = ['view-profile-card', 'view-profile-edit'].includes(currentViewId()) ? ' active' : '';
        navContainer.innerHTML = `
            ${navLinkHTML('view-events', 'ph-calendar-star', 'Eventos')}
            ${navLinkHTML('view-tiers', 'ph-ranking', 'Tiers')}
            ${liveNavButtonHTML()}
            ${navLinkHTML('view-event-history', 'ph-clock-counter-clockwise', 'Historial')}
            ${isPrivileged ? `
                <span class="nav-sep" aria-hidden="true"></span>
                ${navLinkHTML('view-tournaments', 'ph-trophy', 'Torneos')}
                ${navLinkHTML('view-admin', 'ph-shield-check', 'Admin')}
            ` : ''}
            <span class="nav-sep" aria-hidden="true"></span>
            <a href="/perfil" data-ir="" class="nav-user${profileActive}" title="Mi perfil">
                ${framedAvatar(frameOf(cu.id), cu.avatar || 'https://i.imgur.com/6VBx3io.png', 30, `<img src="${escapeHtml(cu.avatar || 'https://i.imgur.com/6VBx3io.png')}" onerror="this.src='https://i.imgur.com/6VBx3io.png'" alt="">`)}
                <span class="nav-user-name">${flagOf(cu.id)}${escapeHtml(cu.nickname)}</span>${roleChipHTML()}
            </a>
            <button type="button" onclick="handleLogout()" class="nav-link nav-logout" title="Cerrar sesión" aria-label="Cerrar sesión">
                <i class="ph-bold ph-sign-out"></i><span class="sr-label">Salir</span>
            </button>
        `;

        if (ctaButtons) {
            ctaButtons.innerHTML = `
                <button onclick="navigateTo('view-events')" class="btn btn-primary">
                    <i class="ph-bold ph-calendar-star"></i>
                    <span>Ver eventos en vivo</span>
                </button>
                <button onclick="navigateTo('view-tiers')" class="btn btn-ghost">
                    <i class="ph-bold ph-ranking"></i>
                    <span>Ver tabla de Tiers</span>
                </button>${PLAY_BUTTON_HTML}
            `;
        }
    } else {
        navContainer.innerHTML = `
            ${navLinkHTML('view-tiers', 'ph-ranking', 'Tiers')}
            ${liveNavButtonHTML()}
            ${navLinkHTML('view-event-history', 'ph-clock-counter-clockwise', 'Historial')}
            <span class="nav-sep" aria-hidden="true"></span>
            ${navLinkHTML('view-login', 'ph-sign-in', 'Iniciar sesión')}
            <button type="button" onclick="navigateTo('view-register')" class="nav-cta" title="Registrarse">
                <i class="ph-bold ph-user-plus"></i><span>Registrarse</span>
            </button>
        `;

        if (ctaButtons) {
            ctaButtons.innerHTML = `
                <button onclick="navigateTo('view-register')" class="btn btn-primary">
                    <i class="ph-bold ph-user-plus"></i>
                    <span>Crear cuenta</span>
                </button>
                <button onclick="navigateTo('view-tiers')" class="btn btn-ghost">
                    <i class="ph-bold ph-ranking"></i>
                    <span>Ver tabla de Tiers</span>
                </button>${PLAY_BUTTON_HTML}
            `;
        }
    }
}

// ===== CUENTAS REGISTRADAS (Panel Admin, protegido con clave) =====
// La clave solo se guarda en memoria mientras la página está abierta.
let usersPanelKey = null;
let usersPanelList = [];

async function usersPanelRequest(path, key) {
    const res = await fetch(`${API_BASE}/admin/${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key })
    });
    const data = await res.json().catch(() => null);
    return { ok: res.ok, status: res.status, data };
}

// ===== RECUPERAR CONTRASEÑA (formulario del login) =====
function openPasswordRecovery() {
    const prefill = ((document.getElementById('login-nickname') || {}).value || '').trim();
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.innerHTML = `
        <form class="modal-box" id="recovery-form">
            <div class="modal-icon"><i class="ph-bold ph-key"></i></div>
            <h3>Recuperar contraseña</h3>
            <p>Deja tu nickname y un contacto. Un administrador te enviará una contraseña temporal; luego podrás cambiarla en "Editar perfil".</p>
            <input class="modal-input" id="recovery-nick" maxlength="64" placeholder="Tu nickname" value="${escapeHtml(prefill)}" required>
            <input class="modal-input" id="recovery-contact" maxlength="120" placeholder="WhatsApp, Discord o Facebook para responderte" required>
            <input class="modal-input" id="recovery-msg" maxlength="300" placeholder="Mensaje para el admin (opcional)">
            <div class="modal-actions">
                <button type="button" class="modal-btn modal-cancel" data-close>Cancelar</button>
                <button type="submit" class="modal-btn modal-ok">Enviar solicitud</button>
            </div>
        </form>`;
    document.body.appendChild(overlay);
    const close = () => { overlay.classList.add('closing'); setTimeout(() => overlay.remove(), 150); };
    overlay.addEventListener('click', ev => { if (ev.target === overlay || ev.target.hasAttribute('data-close')) close(); });
    const nickInput = overlay.querySelector('#recovery-nick');
    (nickInput.value ? overlay.querySelector('#recovery-contact') : nickInput).focus();
    overlay.querySelector('#recovery-form').addEventListener('submit', async ev => {
        ev.preventDefault();
        const btn = overlay.querySelector('.modal-ok');
        btn.disabled = true;
        try {
            const res = await fetch(`${API_BASE}/password-requests`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    nickname: nickInput.value.trim(),
                    contact: overlay.querySelector('#recovery-contact').value.trim(),
                    message: overlay.querySelector('#recovery-msg').value.trim()
                })
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                showToast(data.error || `No se pudo enviar (error ${res.status}).`, 'error');
                btn.disabled = false;
                return;
            }
            close();
            showToast(data.message || 'Solicitud enviada.', 'success');
        } catch (err) {
            showToast('No se pudo conectar con el servidor.', 'error');
            btn.disabled = false;
        }
    });
}

// ===== Solicitudes de recuperación (Panel Admin > Cuentas registradas) =====
let recoveryRequests = [];

async function loadRecoveryRequests() {
    if (!usersPanelKey) return;
    try {
        const r = await usersPanelRequest('password-requests', usersPanelKey);
        recoveryRequests = r.ok && Array.isArray(r.data) ? r.data : [];
    } catch (e) { recoveryRequests = []; }
    renderRecoveryRequests();
}

function renderRecoveryRequests() {
    const box = document.getElementById('recovery-requests-box');
    if (!box) return;
    if (!usersPanelKey || recoveryRequests.length === 0) {
        box.innerHTML = usersPanelKey ? `<p class="text-xs text-slate-500">No hay solicitudes de recuperación de contraseña pendientes.</p>` : '';
        return;
    }
    box.innerHTML = `
        <div class="recovery-box">
            <div class="recovery-title"><i class="ph-bold ph-bell-ringing"></i> Solicitudes para recuperar contraseña (${recoveryRequests.length})</div>
            ${recoveryRequests.map(q => `
                <div class="recovery-item">
                    <div class="min-w-0">
                        <div class="font-bold text-white">${escapeHtml(q.nickname)}</div>
                        <div class="text-xs text-slate-400">Contacto: <b class="text-slate-200">${escapeHtml(q.contact)}</b> · ${new Date(q.createdAt).toLocaleString('es-PE', { dateStyle: 'short', timeStyle: 'short' })}</div>
                        ${q.message ? `<div class="text-xs text-slate-400 mt-1">"${escapeHtml(q.message)}"</div>` : ''}
                    </div>
                    <div class="flex flex-wrap gap-2 flex-shrink-0">
                        <button onclick="resolveRecoveryRequest(${Number(q.id)})" class="px-3 py-1.5 bg-wine-700 hover:bg-wine-600 text-white rounded-lg text-xs font-bold inline-flex items-center gap-1">
                            <i class="ph-bold ph-key"></i> Crear contraseña temporal
                        </button>
                        <button onclick="dismissRecoveryRequest(${Number(q.id)})" class="px-3 py-1.5 bg-wine-900 hover:bg-wine-800 text-wine-200 rounded-lg text-xs font-semibold border border-wine-800">
                            Descartar
                        </button>
                    </div>
                </div>
            `).join('')}
        </div>`;
}

async function resolveRecoveryRequest(id) {
    if (!usersPanelKey) return;
    const q = recoveryRequests.find(x => Number(x.id) === Number(id));
    if (!q) return;
    const ok = await confirmDialog(`Se creará una contraseña temporal para "${q.nickname}" y su contraseña actual dejará de funcionar.`, {
        title: 'Recuperar contraseña', confirmText: 'Crear contraseña', danger: true
    });
    if (!ok) return;
    const r = await usersPanelRequest(`password-requests/${Number(id)}/resolve`, usersPanelKey);
    if (!r.ok) {
        if (r.data && r.data.panel) lockUsersPanel();
        alert((r.data && r.data.error) || `No se pudo atender la solicitud (error ${r.status}).`);
        await loadRecoveryRequests();
        return;
    }
    await loadRecoveryRequests();
    try { if (navigator.clipboard) navigator.clipboard.writeText(r.data.password).catch(() => {}); } catch (e) { /* ignorar */ }
    await promptDialog(`Envíale esta contraseña temporal a ${r.data.nickname} (${r.data.contact}) y pídele que la cambie en "Editar perfil". Ya no se podrá volver a ver.`, r.data.password, {
        title: 'Contraseña temporal creada'
    });
}

async function dismissRecoveryRequest(id) {
    if (!usersPanelKey) return;
    const r = await usersPanelRequest(`password-requests/${Number(id)}/dismiss`, usersPanelKey);
    if (!r.ok && r.data && r.data.panel) lockUsersPanel();
    await loadRecoveryRequests();
}

async function changeUsersPanelKey() {
    if (!usersPanelKey) return;
    const newKey = await promptDialog('Escribe la nueva clave del panel de cuentas (mínimo 6 caracteres).', '', { title: 'Cambiar clave del panel' });
    if (!newKey) return;
    const res = await fetch(`${API_BASE}/admin/users-panel/setup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newKey, currentKey: usersPanelKey })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
        alert(data.error || `No se pudo cambiar la clave (error ${res.status}).`);
        return;
    }
    usersPanelKey = newKey;
    showToast('Clave del panel actualizada.', 'success');
}

async function unlockUsersPanel(e) {
    if (e) e.preventDefault();
    const input = document.getElementById('users-panel-key');
    const key = input ? input.value : '';
    if (!key) return;
    try {
        const r = await usersPanelRequest('users-panel', key);
        if (r.status === 409 && r.data && r.data.setup) {
            // Aún no hay clave: la primera que se escriba queda como clave del panel
            const ok = await confirmDialog(`El panel de cuentas todavía no tiene clave. ¿Quieres que "${'•'.repeat(Math.min(key.length, 12))}" (lo que escribiste) sea la clave del panel?`, {
                title: 'Crear clave del panel', confirmText: 'Crear clave'
            });
            if (!ok) return;
            const res = await fetch(`${API_BASE}/admin/users-panel/setup`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ newKey: key })
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                alert(data.error || `No se pudo crear la clave (error ${res.status}).`);
                return;
            }
            showToast('Clave del panel creada. Guárdala bien.', 'success');
            return unlockUsersPanel();
        }
        if (!r.ok) {
            alert((r.data && r.data.error) || `No se pudo abrir el panel (error ${r.status}).`);
            return;
        }
        usersPanelKey = key;
        usersPanelList = Array.isArray(r.data) ? r.data : [];
        if (input) input.value = '';
        document.getElementById('users-panel-unlock').classList.add('hidden');
        document.getElementById('users-panel-content').classList.remove('hidden');
        document.getElementById('users-panel-lock').classList.remove('hidden');
        renderUsersPanel();
        loadRecoveryRequests();
    } catch (err) {
        alert('No se pudo conectar con el servidor.');
    }
}

function lockUsersPanel() {
    usersPanelKey = null;
    usersPanelList = [];
    recoveryRequests = [];
    renderRecoveryRequests();
    const body = document.getElementById('users-panel-body');
    if (body) body.innerHTML = '';
    document.getElementById('users-panel-unlock').classList.remove('hidden');
    document.getElementById('users-panel-content').classList.add('hidden');
    document.getElementById('users-panel-lock').classList.add('hidden');
}

function renderUsersPanel() {
    const body = document.getElementById('users-panel-body');
    if (!body || !usersPanelKey) return;
    const q = String((document.getElementById('users-panel-search') || {}).value || '').trim().toLowerCase();
    const list = usersPanelList.filter(u => !q || String(u.nickname).toLowerCase().includes(q) || String(u.nombres || '').toLowerCase().includes(q));
    if (list.length === 0) {
        body.innerHTML = `<tr><td colspan="6" class="py-6 px-4 text-center text-slate-500">No hay cuentas que coincidan.</td></tr>`;
        return;
    }
    body.innerHTML = list.map(u => `
        <tr>
            <td class="py-3 px-4 font-semibold text-white">${escapeHtml(u.nickname)}</td>
            <td class="py-3 px-4">${escapeHtml(u.nombres || '-')}</td>
            <td class="py-3 px-4 text-slate-400">${escapeHtml(u.familia || '-')}</td>
            <td class="py-3 px-4">${u.role === 'MODERATOR' ? '<span class="role-chip role-mod">MOD</span>' : '<span class="text-slate-400">Usuario</span>'}</td>
            <td class="py-3 px-4 text-slate-400 whitespace-nowrap">${u.createdAt ? new Date(u.createdAt).toLocaleDateString('es-PE') : '-'}</td>
            <td class="py-3 px-4">
                <button onclick="resetUserPassword(${Number(u.id)})" class="px-3 py-1.5 bg-wine-900 hover:bg-wine-800 text-wine-200 rounded-lg text-xs font-semibold inline-flex items-center gap-1 border border-wine-800 whitespace-nowrap">
                    <i class="ph-bold ph-key"></i><span>Restablecer contraseña</span>
                </button>
            </td>
        </tr>
    `).join('');
}

async function resetUserPassword(userId) {
    if (!usersPanelKey) return;
    const user = usersPanelList.find(u => Number(u.id) === Number(userId));
    if (!user) return;
    const ok = await confirmDialog(`Se creará una contraseña temporal nueva para "${user.nickname}". Su contraseña actual dejará de funcionar.`, {
        title: 'Restablecer contraseña', confirmText: 'Restablecer', danger: true
    });
    if (!ok) return;
    try {
        const r = await usersPanelRequest(`users/${Number(userId)}/reset-password`, usersPanelKey);
        if (!r.ok) {
            if (r.data && r.data.panel) lockUsersPanel();
            alert((r.data && r.data.error) || `No se pudo restablecer (error ${r.status}).`);
            return;
        }
        const pass = r.data.password;
        try { if (navigator.clipboard) navigator.clipboard.writeText(pass).catch(() => {}); } catch (e) { /* ignorar */ }
        // Se muestra en una ventana que no se cierra sola, con la contraseña lista para copiar
        await promptDialog(`Pásale esta contraseña temporal a ${r.data.nickname} y pídele que la cambie en "Editar perfil". Ya no se podrá volver a ver.`, pass, {
            title: 'Contraseña temporal creada'
        });
    } catch (err) {
        alert('No se pudo conectar con el servidor.');
    }
}

// ===== TIEMPO REAL =====
let syncVersion = null;
let syncBusy = false;
let lastFullRefresh = Date.now();

function isViewOpen(id) {
    const el = document.getElementById(id);
    return !!(el && !el.classList.contains('hidden'));
}

// ¿El usuario está escribiendo dentro de esta vista? (para no borrarle lo que escribe)
function isEditingIn(viewId) {
    const a = document.activeElement;
    const view = document.getElementById(viewId);
    return !!(a && view && view.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName));
}

async function refreshEverything() {
    const evtBefore = JSON.stringify(state.activeEvent);
    const listBefore = JSON.stringify(state.activeEvents);
    await Promise.all([fetchUsers(), fetchActiveEventFromDB()]);
    lastFullRefresh = Date.now();
    const eventChanged = JSON.stringify(state.activeEvent) !== evtBefore;

    renderNavActions();
    renderLiveBanner();
    if (isViewOpen('view-home')) { renderPublicTiers(); renderHomeStats(); }
    if (isViewOpen('view-tiers')) renderPublicTiers();
    if (isViewOpen('view-event-history')) renderEventHistory();
    if (isViewOpen('view-live')) renderLiveView();
    if (JSON.stringify(state.activeEvents) !== listBefore) renderEventLobby();
    if (isViewOpen('view-events') && (eventChanged || (linkEventId && !state.activeEvent))) renderUserEventsView(true);
    if (eventChanged) tournamentViewStale = true;
    refreshStaleTournament();
    if (isViewOpen('view-admin') && !isEditingIn('view-admin')) renderAdminPanel();
    if (isViewOpen('view-profile-card') && !shopBusy) {
        await loadShop();
        renderProfileCard();
    }
    syncUrl();
}

async function syncTick() {
    if (syncBusy || document.hidden) return;
    refreshStaleTournament();
    syncBusy = true;
    try {
        const res = await fetch(`${API_BASE}/sync`, { cache: 'no-store' });
        if (!res.ok) return;
        const { v } = await res.json();
        const changed = syncVersion !== null && v !== syncVersion;
        syncVersion = v;
        if (changed || Date.now() - lastFullRefresh > 60000) await refreshEverything();
    } catch (e) {
        /* sin conexión: se reintenta en el siguiente ciclo */
    } finally {
        syncBusy = false;
    }
}

function startRealtimeSync() {
    syncTick();
    setInterval(syncTick, 4000);
    // Al volver a la pestaña se actualiza enseguida
    document.addEventListener('visibilitychange', () => { if (!document.hidden) syncTick(); });
}

// ===== MIGRACIÓN: datos que antes solo vivían en este navegador =====
// El historial de torneos y las etiquetas VIP/PRO asignadas se suben al servidor una sola vez
// (solo admin/moderador). Después se borran del navegador.
let legacyMigrationDone = false; // una sola vez por carga de página (evita reintentos en bucle)
async function migrateLegacyLocalData() {
    if (legacyMigrationDone || !state.currentUser) return;
    if (!isPrivilegedUser()) {
        localStorage.removeItem('uh_assignments'); // en cuentas normales era solo una copia sin uso
        return;
    }
    legacyMigrationDone = true;
    let legacyHistory = null, legacyAssign = null;
    try {
        legacyHistory = JSON.parse(localStorage.getItem('uh_event_history'));
        legacyAssign = JSON.parse(localStorage.getItem('uh_assignments'));
    } catch (e) { /* datos dañados: se ignoran */ }
    const hasHistory = Array.isArray(legacyHistory) && legacyHistory.length > 0;
    const hasAssign = legacyAssign && typeof legacyAssign === 'object' && Object.keys(legacyAssign).length > 0;
    if (!hasHistory && !hasAssign) {
        localStorage.removeItem('uh_event_history');
        localStorage.removeItem('uh_assignments');
        return;
    }

    let uploaded = 0;
    try {
        if (hasHistory) {
            const onServer = new Set(state.eventHistory.map(e => e.id));
            let allOk = true;
            // Del más antiguo al más reciente, para conservar el orden
            for (const evt of legacyHistory.slice().reverse()) {
                if (!evt || !evt.title || (evt.id && onServer.has(evt.id))) continue;
                const { historyStates, ...payload } = evt;
                const res = await fetch(`${API_BASE}/events/history`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });
                if (res.ok) uploaded++; else allOk = false;
            }
            if (allOk) localStorage.removeItem('uh_event_history');
        }

        if (hasAssign) {
            const byName = {};
            state.tags.forEach(t => { if (t.dbId) byName[t.name.toUpperCase()] = t.dbId; });
            const legacyToDb = { 'tag-vip': byName.VIP, 'tag-pro': byName.PRO };
            let allOk = true;
            for (const [username, a] of Object.entries(legacyAssign)) {
                const user = state.users.find(u => (u.nickname || u.name) === username);
                if (!user || (user.tags && user.tags.length > 0)) continue; // el servidor manda si ya tiene etiquetas
                const ids = (a && Array.isArray(a.tagIds) ? a.tagIds : []).map(id => legacyToDb[id]).filter(Boolean);
                if (ids.length === 0) continue;
                const res = await fetch(`${API_BASE}/users/${user.id}/tags`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ tagIds: ids })
                });
                if (!res.ok) allOk = false;
            }
            if (allOk) localStorage.removeItem('uh_assignments');
        }
    } catch (e) {
        console.error('No se pudieron subir los datos locales antiguos:', e);
    }

    if (uploaded > 0) showToast(`Se subieron ${uploaded} torneo(s) de tu historial local al servidor.`, 'success');
    if (uploaded > 0 || hasAssign) {
        await fetchUsers();
        if (typeof renderEventHistory === 'function' && currentViewId() === 'view-event-history') renderEventHistory();
        if (currentViewId() === 'view-admin') renderAdminPanel();
        renderPublicTiers();
    }
}

async function fetchUsers() {
    try {
        await fetchGlobalConfig();
        const response = await fetch(API_URL);
        if (!response.ok) throw new Error(`Estado HTTP: ${response.status}`);
        const users = await response.json();
        state.users = users;
        syncSessionWithServer(users);

        // Etiquetas de cada usuario según el servidor.
        // La etiqueta MODERADOR depende del rol real que guarda el servidor (no se puede poner "a mano")
        const assignments = {};
        users.forEach(u => {
            const username = u.nickname || u.name;
            if (!username) return;
            const tagIds = (u.tags || []).map(t => tagKey(t.id));
            if (normalizeRole(u.role) === 'MODERATOR') tagIds.push('tag-mod');
            assignments[username] = { tagIds };
        });
        state.assignments = assignments;

        populateRegisteredUsersSelect();
        migrateLegacyLocalData();
        return users;
    } catch (error) {
        console.error('Error al conectar con el servidor:', error);
    }
}

// LÓGICA DE TORNEO SUIZO Y PLAYOFFS
// Los inscritos se guardan en el propio torneo: todos los moderadores ven y editan la misma lista
function swissSetupEvent() {
    const evt = state.activeEvent;
    return evt && (!evt.type || evt.type === 'SWISS') && evt.status === 'SETUP' ? evt : null;
}

function populateRegisteredUsersSelect() {
    const registeredOnly = state.users.filter(u => (u.nickname || u.name || '').toLowerCase() !== 'admin');
    const html = `<option value="">Seleccionar Usuario Registrado...</option>` +
        registeredOnly.map(u => `
            <option value="${u.id}">${escapeHtml(u.nickname || u.name)}</option>
        `).join('');

    ['registered-user-select', 'direct-user-select', 'score-user-select'].forEach(id => {
        const select = document.getElementById(id);
        if (!select) return;
        const cur = select.value;
        select.innerHTML = html;
        if (cur && registeredOnly.some(u => String(u.id) === cur)) select.value = cur;
    });
}

async function startNewEvent() {
    const title = document.getElementById('event-title-input').value.trim();
    const rounds = parseInt(document.getElementById('event-rounds-input').value, 10) || 3;
    const songInput = document.getElementById('event-song-list-input')?.value || '';

    if (!title) {
        alert("Por favor ingresa un nombre para el evento.");
        return;
    }

    const songPool = songInput
        .split(/[\n,]+/)
        .map(s => s.trim())
        .filter(s => s.length > 0);

    if (!(await prepareNewEvent())) return;

    state.activeEvent = {
        id: 'evt-' + Date.now(),
        type: 'SWISS',
        title,
        maxSwissRounds: rounds,
        currentRound: 0,
        status: 'SETUP',
        participants: [],
        swissRounds: [],
        leaderboard: [],
        playoffs: null,
        songPool: songPool,
        gameModePool: readModePool('event'),
        historyStates: []
    };

    saveState();
    
    refreshTournamentViews();
    alert(`Evento "${title}" creado. Ahora inscribe a los participantes.`);
}

function updateTournamentSongsFromAdmin() {
    if (!state.activeEvent) {
        alert("No hay ningún torneo activo.");
        return;
    }
    const songInput = document.getElementById('event-song-list-input')?.value || '';
    const songPool = songInput
        .split(/[\n,]+/)
        .map(s => s.trim())
        .filter(s => s.length > 0);

    state.activeEvent.songPool = songPool;
    saveState();
    alert("¡Lista de canciones actualizada con éxito!");
}

function addRegisteredPlayerToEvent() {
    const select = document.getElementById('registered-user-select');
    const userId = select.value;
    if (!userId) return;

    const user = state.users.find(u => String(u.id) === String(userId));
    const evt = swissSetupEvent();
    if (!user || !evt) return;

    const uname = user.nickname || user.name;
    if (evt.participants.some(p => p.name === uname)) {
        alert("El usuario ya está inscrito.");
        return;
    }

    evt.participants.push({
        id: `usr-${user.id}`,
        name: uname,
        avatar: user.avatar || 'https://i.imgur.com/6VBx3io.png',
        isBot: false,
        points: 0,
        playedAgainst: []
    });

    saveState();
    renderParticipantsBadges();
}

function addBotToEvent() {
    const evt = swissSetupEvent();
    if (!evt) return;
    const botInput = document.getElementById('bot-name-input');
    const name = botInput.value.trim() || `Bot_${evt.participants.length + 1}`;

    if (evt.participants.some(p => p.name === name)) {
        alert("Ya existe un participante o bot con ese nombre.");
        return;
    }

    evt.participants.push({
        id: `bot-${Date.now()}-${Math.floor(Math.random()*10000)}`,
        name: name,
        avatar: '🤖',
        isBot: true,
        points: 0,
        playedAgainst: []
    });

    botInput.value = '';
    saveState();
    renderParticipantsBadges();
}

function removeParticipantFromSetup(id) {
    const evt = swissSetupEvent();
    if (!evt) return;
    evt.participants = evt.participants.filter(p => String(p.id) !== String(id));
    saveState();
    renderParticipantsBadges();
}

function renderParticipantsBadges() {
    const container = document.getElementById('event-participants-badges');
    if (!container) return;

    const evt = swissSetupEvent();
    const list = evt ? evt.participants.filter(p => p.id !== 'bot-bye') : [];
    if (list.length === 0) {
        container.innerHTML = `<span class="text-xs text-slate-500 italic">No hay inscritos aún.</span>`;
        return;
    }

    container.innerHTML = list.map(p => `
        <span class="inline-flex items-center space-x-2 px-3 py-1 rounded-xl bg-wine-900 border border-wine-700 text-xs text-white">
            ${p.isBot ? '🤖' : `<img src="${escapeHtml(p.avatar)}" class="w-4 h-4 rounded-full object-cover">`}
            <span class="font-bold">${flagOf(p.id)}${escapeHtml(p.name)}</span>
            <button onclick="removeParticipantFromSetup('${p.id}')" class="text-slate-400 hover:text-red-400 ml-1">
                <i class="ph-bold ph-x"></i>
            </button>
        </span>
    `).join('');
}

function saveHistoryState() {
    if (!state.activeEvent) return;
    if (!state.activeEvent.historyStates) state.activeEvent.historyStates = [];
    state.activeEvent.historyStates.push(JSON.parse(JSON.stringify({
        currentRound: state.activeEvent.currentRound,
        maxSwissRounds: state.activeEvent.maxSwissRounds,
        status: state.activeEvent.status,
        participants: state.activeEvent.participants,
        swissRounds: state.activeEvent.swissRounds,
        leaderboard: state.activeEvent.leaderboard,
        playoffs: state.activeEvent.playoffs,
        direct: state.activeEvent.direct || null,
        adjust: state.activeEvent.adjust || null,
        rooms: state.activeEvent.rooms,
        scoreRounds: state.activeEvent.scoreRounds,
        totalRounds: state.activeEvent.totalRounds,
        winners: state.activeEvent.winners
    })));
    if (state.activeEvent.historyStates.length > MAX_HISTORY) {
        state.activeEvent.historyStates.shift();
    }
}

function undoTournamentStep() {
    const evt = state.activeEvent;
    if (!evt || !evt.historyStates || evt.historyStates.length === 0) {
        alert("No hay pasos anteriores para retroceder.");
        return;
    }

    const prev = evt.historyStates.pop();
    const after = undoAfter.get(prev);
    if (after) {
        // Deshace solo este paso y conserva lo que otros moderadores hicieron después
        const base = JSON.parse(after);
        applyMergedEvent(mergeEventValue(base, { ...base, ...prev }, JSON.parse(eventPayloadJson(evt))));
    } else {
        Object.assign(evt, prev);
    }

    saveState();
    refreshTournamentViews();
}

// Quita un torneo en curso del servidor
async function removeServerEvent(id, discard = false) {
    try {
        const res = await fetch(`${API_BASE}/events/active${multiEvents ? '/' + encodeURIComponent(id) + (discard ? '?discard=1' : '') : ''}`, { method: 'DELETE' });
        if (res.ok) state.activeEvents = state.activeEvents.filter(e => e.id !== id);
        else console.error("El servidor no pudo borrar el torneo. Estado HTTP:", res.status);
        return res.ok;
    } catch (err) {
        console.error("Error al borrar el torneo en el servidor:", err);
        return false;
    }
}

async function deleteActiveEvent() {
    if (!state.activeEvent) return;
    const { id, title } = state.activeEvent;

    if (!await confirmDialog(`¿Estás seguro de que deseas eliminar permanentemente el torneo "${title}"? Esta acción no se puede deshacer.`, { danger: true, confirmText: 'Eliminar torneo' })) return;

    if (!state.activeEvent || state.activeEvent.id !== id) return;
    markEventRemovedLocally();
    closeOpenEvent();
    autoOpenEvent = false;
    const ok = await removeServerEvent(id, true);
    if (ok) state.eventHistory = state.eventHistory.filter(e => e.id !== id);
    refreshTournamentViews();
    alert(ok
        ? `El torneo "${title}" ha sido eliminado.`
        : "⚠️ El servidor NO confirmó el borrado: el torneo volverá a aparecer en la lista. Inténtalo de nuevo.");
}

async function deleteHistoryEvent(index) {
    if (!isPrivilegedUser()) return;
    if (index < 0 || index >= state.eventHistory.length) return;

    const evt = state.eventHistory[index];
    const confirmacion = await confirmDialog(`¿Estás seguro de eliminar el torneo "${evt.title}" del historial?`, { danger: true, confirmText: 'Eliminar' });
    if (!confirmacion) return;

    if (evt.id) {
        try {
            const res = await fetch(`${API_BASE}/events/history/${encodeURIComponent(evt.id)}`, { method: 'DELETE' });
            if (!res.ok && res.status !== 404) throw new Error(`HTTP ${res.status}`);
        } catch (err) {
            console.error("Error al eliminar del historial:", err);
            alert("No se pudo eliminar el torneo del historial del servidor.");
            return;
        }
    }

    state.eventHistory = state.eventHistory.filter(e => e !== evt);
    renderEventHistory();
    if (isViewOpen('view-events')) renderUserEventsView(true);
    alert("Torneo eliminado del historial.");
}

// ===== ALL MODES: sorteo del modo de juego por ronda =====
// evt.gameModePool = lista de modos (vacía = desactivado). Cada ronda guarda su "gameMode".
const ALLMODES_TYPE = { event: 'SWISS', direct: 'DIRECT', score: 'SCORE' };

function readModePool(prefix) {
    const t = document.getElementById(`${prefix}-allmodes-toggle`);
    if (!t || !t.checked) return [];
    return parseSongList((document.getElementById(`${prefix}-mode-list-input`) || {}).value);
}

function toggleAllModesBox(prefix) {
    const t = document.getElementById(`${prefix}-allmodes-toggle`);
    const box = document.getElementById(`${prefix}-mode-list-box`);
    if (box) box.classList.toggle('hidden', !(t && t.checked));
}

function fillModeForm(prefix, evt) {
    const pool = (evt && evt.gameModePool) || [];
    const t = document.getElementById(`${prefix}-allmodes-toggle`);
    const ta = document.getElementById(`${prefix}-mode-list-input`);
    if (t) t.checked = pool.length > 0;
    if (ta && pool.length > 0) ta.value = pool.join('\n');
    toggleAllModesBox(prefix);
}

function pickMode(evt, avoid = []) {
    const pool = evt && evt.gameModePool;
    if (!pool || pool.length === 0) return null;
    let candidates = pool.filter(m => !avoid.includes(m));
    if (candidates.length === 0) candidates = pool;
    return candidates[Math.floor(Math.random() * candidates.length)];
}

// Todas las rondas del torneo activo (para poner o quitar modos de una vez)
function allEventRounds(evt) {
    const out = [];
    (evt.swissRounds || []).forEach(r => out.push(r));
    if (evt.playoffs && evt.playoffs.rounds) evt.playoffs.rounds.forEach(r => out.push(r));
    if (evt.direct) {
        const d = evt.direct;
        (d.upper || []).forEach(r => out.push(r));
        (d.lower || []).forEach(r => out.push(r));
        if (d.gf) out.push(d.gf);
        if (d.gfReset) out.push(d.gfReset);
    }
    (evt.scoreRounds || []).forEach(r => out.push(r));
    return out;
}

function updateModesFromAdmin(prefix) {
    const evt = state.activeEvent;
    if (!evt || evt.type !== ALLMODES_TYPE[prefix] && !(prefix === 'event' && !evt.type)) {
        alert('No hay un torneo activo de este formato. Los modos se guardarán al crear el evento.');
        return;
    }
    const t = document.getElementById(`${prefix}-allmodes-toggle`);
    const pool = readModePool(prefix);
    if (t && t.checked && pool.length === 0) {
        alert('Escribe al menos un modo en la lista.');
        return;
    }
    saveHistoryState();
    evt.gameModePool = pool;
    const direct = new Map(directRounds(evt.direct).map(x => [x.rd, x.group]));
    allEventRounds(evt).forEach(r => {
        if (direct.has(r)) { // llaves: se quitan los modos que ya no están; las rondas por sortear siguen esperando
            [r, ...(r.more || [])].forEach(g => { if (!pool.includes(g.gameMode)) delete g.gameMode; });
            if (r.song) drawRoundGames(evt, r, direct.get(r));
            return;
        }
        const games = [r, ...(r.more || [])]; // en BO3 / BO5 cada partida tiene su modo
        games.forEach(g => {
            if (pool.length === 0) delete g.gameMode;
            else if (!g.gameMode || !pool.includes(g.gameMode)) g.gameMode = pickMode(evt, games.map(x => x.gameMode));
        });
    });
    saveState();
    refreshTournamentViews();
    alert(pool.length ? `All Modes activado: ${pool.length} modo(s) para sortear en cada ronda.` : 'All Modes desactivado: solo se sortean canciones.');
}

// Línea "Modo: X" que acompaña a la canción
function modeLineHTML(mode, opts = {}) {
    if (!mode) return '';
    const reroll = opts.reroll
        ? `<button onclick="${opts.reroll}" class="mode-reroll" title="Re-sortear modo"><i class="ph-bold ph-shuffle"></i> Modo</button>`
        : '';
    return `<span class="mode-line"><i class="ph-fill ph-game-controller"></i> Modo: <b>${escapeHtml(mode)}</b>${reroll}</span>`;
}

function reRollRoundMode(roundIndex) {
    const evt = state.activeEvent;
    const r = evt && evt.swissRounds && evt.swissRounds[roundIndex];
    if (!r) return;
    saveHistoryState();
    r.gameMode = pickMode(evt, [r.gameMode]);
    saveState();
    refreshTournamentViews();
}

function rerollDirectMode(group, idx, game = 0) {
    const evt = state.activeEvent;
    const r = evt && directRoundOf(evt.direct, group, idx);
    const g = r && r.song && (game ? (r.more || [])[game - 1] : r);
    if (!g) return;
    saveHistoryState();
    g.gameMode = pickRoundMode(evt, r, group, g, g.gameMode) || undefined;
    saveState();
    refreshTournamentViews();
}

function rerollScoreMode(idx) {
    const evt = state.activeEvent;
    const r = evt && evt.scoreRounds && evt.scoreRounds[idx];
    if (!r) return;
    saveHistoryState();
    r.gameMode = pickMode(evt, [r.gameMode]);
    saveState();
    refreshTournamentViews();
}

function getRandomSong() {
    if (!state.activeEvent || !state.activeEvent.songPool || state.activeEvent.songPool.length === 0) {
        return "Canción Libre (Sin lista configurada)";
    }
    const pool = state.activeEvent.songPool;
    return pool[Math.floor(Math.random() * pool.length)];
}

function generateFirstSwissRound() {
    const evt = swissSetupEvent();
    if (!evt) return;
    if (evt.participants.length < 2) {
        alert("Se necesitan al menos 2 participantes para iniciar.");
        return;
    }

    saveHistoryState();
    state.activeEvent.status = 'SWISS';
    state.activeEvent.currentRound = 1;
    state.activeEvent.swissRounds = [];

    generatePairingsForRound(1);
    saveState();
    refreshTournamentViews();
}

// Rivales que ya se enfrentaron en rondas anteriores a "roundNum" (incluye al BOT_LIBRE)
function swissOpponentsBefore(evt, roundNum) {
    const opp = {};
    const add = (a, b) => { (opp[a] = opp[a] || new Set()).add(b); };
    (evt.swissRounds || []).forEach(r => {
        if (r.roundNumber >= roundNum) return;
        r.matches.forEach(m => {
            if (!m.playerA || !m.playerB) return;
            add(String(m.playerA.id), String(m.playerB.id));
            add(String(m.playerB.id), String(m.playerA.id));
        });
    });
    // Compatibilidad con torneos antiguos que solo guardaban playedAgainst
    (evt.participants || []).forEach(p => (p.playedAgainst || []).forEach(o => add(String(p.id), String(o))));
    return opp;
}

// Empareja sin repetir rivales. Recorre la lista (ya ordenada por puntos) y prueba
// primero con los rivales de puntaje más parecido; si se atasca, retrocede.
// "lookahead" = cuántas rondas futuras deben seguir siendo posibles sin revanchas
// (evita que una ronda deje a los jugadores sin rivales nuevos más adelante).
function pairWithoutRepeats(list, opp, lookahead = 0) {
    let steps = 0;
    const LIMIT = 200000;
    const has = (o, a, b) => !!(o[String(a.id)] && o[String(a.id)].has(String(b.id)));

    function withPairs(o, pairs) {
        const n = {};
        Object.keys(o).forEach(k => { n[k] = new Set(o[k]); });
        pairs.forEach(([a, b]) => {
            (n[String(a.id)] = n[String(a.id)] || new Set()).add(String(b.id));
            (n[String(b.id)] = n[String(b.id)] || new Set()).add(String(a.id));
        });
        return n;
    }

    // Devuelve un emparejamiento completo que cumpla accept(); null si no hay
    function search(rest, o, accept) {
        if (rest.length === 0) return accept([]) ? [] : null;
        if (++steps > LIMIT) return null;
        const p1 = rest[0];
        for (let i = 1; i < rest.length; i++) {
            const p2 = rest[i];
            if (has(o, p1, p2)) continue;
            const sub = search(rest.slice(1, i).concat(rest.slice(i + 1)), o,
                (tail) => accept([[p1, p2]].concat(tail)));
            if (sub) return [[p1, p2]].concat(sub);
        }
        return null;
    }

    function feasible(o, depth) {
        if (depth <= 0) return true;
        return !!search(list, o, (pairs) => feasible(withPairs(o, pairs), depth - 1));
    }

    let result = null;
    if (lookahead > 0) {
        result = search(list, opp, (pairs) => feasible(withPairs(opp, pairs), lookahead));
    }
    if (!result) {
        steps = 0;
        result = search(list, opp, () => true);
    }
    return result;
}

// opts.shuffle: mezcla a los jugadores con los mismos puntos (y en la ronda 1, a todos)
// opts.keep: canción / modo a conservar al volver a mezclar una ronda
function generatePairingsForRound(roundNum, opts = {}) {
    const evt = state.activeEvent;
    updateLeaderboard();

    // Orden real por puntos (del leaderboard), no por p.points
    const pointsOf = {};
    evt.leaderboard.forEach(item => { pointsOf[item.participant.id] = item.points; });

    let pool = evt.participants.filter(p => p.id !== 'bot-bye');
    if (opts.shuffle) pool = shuffleArray(pool);
    pool.sort((a, b) => (pointsOf[b.id] || 0) - (pointsOf[a.id] || 0)); // estable: respeta el orden en empates

    // Un solo BOT_LIBRE reutilizable cuando hay cantidad impar
    if (pool.length % 2 !== 0) {
        let bye = evt.participants.find(p => p.id === 'bot-bye');
        if (!bye) {
            bye = { id: 'bot-bye', name: 'BOT_LIBRE', avatar: '🤖', isBot: true, points: 0, playedAgainst: [] };
            evt.participants.push(bye);
        }
        pool.push(bye);
    }

    const opp = swissOpponentsBefore(evt, roundNum);
    // Con pocos jugadores se comprueba que las próximas rondas sigan sin revanchas
    const remaining = Math.max(0, (evt.maxSwissRounds || roundNum) - roundNum);
    const lookahead = pool.length <= 12 ? Math.min(remaining, 3) : 0;
    let pairs = pairWithoutRepeats(pool, opp, lookahead);
    let repeated = false;

    if (!pairs) {
        // No hay forma de evitar todas las revanchas (pocos jugadores para tantas rondas)
        repeated = true;
        pairs = [];
        const paired = new Set();
        for (let i = 0; i < pool.length; i++) {
            const p1 = pool[i];
            if (paired.has(p1.id)) continue;
            let p2 = pool.find((p, j) => j > i && !paired.has(p.id) && !(opp[String(p1.id)] && opp[String(p1.id)].has(String(p.id))));
            if (!p2) p2 = pool.find((p, j) => j > i && !paired.has(p.id));
            if (!p2) continue;
            paired.add(p1.id);
            paired.add(p2.id);
            pairs.push([p1, p2]);
        }
    }

    const matches = pairs.map(([p1, p2], idx) => {
        // Si le toca el bye, el jugador real gana automáticamente
        let winnerId = null;
        if (p1.id === 'bot-bye') winnerId = String(p2.id);
        if (p2.id === 'bot-bye') winnerId = String(p1.id);
        return {
            matchId: `m-${roundNum}-${idx}`,
            playerA: p1,
            playerB: p2,
            winnerId,
            pointsAwarded: 3
        };
    });

    const keep = opts.keep || {};
    evt.swissRounds.push({
        roundNumber: roundNum,
        matches,
        currentSong: keep.currentSong || getRandomSong(),
        gameMode: keep.gameMode !== undefined ? keep.gameMode : pickMode(evt),
        songRollId: keep.songRollId || Date.now(),
        isCompleted: false
    });

    updateLeaderboard();
    if (repeated) showToast('No hay suficientes jugadores para evitar todos los versus repetidos en esta ronda.', 'warning');
    return !repeated;
}

// Clave de los enfrentamientos de una ronda (para saber si la mezcla cambió algo)
function swissPairKey(round) {
    return round.matches.map(m => [String(m.playerA.id), String(m.playerB.id)].sort().join('-')).sort().join('|');
}

// "Mezclar inscritos" con la ronda ya en juego: nuevos versus sin repetir rivales anteriores
async function reshuffleSwissRound() {
    let evt = state.activeEvent;
    if (!evt || evt.status !== 'SWISS') return;
    let round = evt.swissRounds[evt.currentRound - 1];
    if (!round) return;

    const hasResults = round.matches.some(m => m.winnerId && m.playerA.id !== 'bot-bye' && m.playerB.id !== 'bot-bye');
    if (hasResults) {
        const ok = await confirmDialog('Esta ronda ya tiene ganadores marcados. Si mezclas, se borrarán los resultados de esta ronda. ¿Continuar?', {
            danger: true, confirmText: 'Mezclar inscritos'
        });
        if (!ok) return;
        evt = state.activeEvent;
        if (!evt || evt.status !== 'SWISS') return;
        round = evt.swissRounds[evt.currentRound - 1];
        if (!round) return;
    }

    saveHistoryState();
    const roundNum = round.roundNumber;
    const before = swissPairKey(round);
    const keep = { currentSong: round.currentSong, gameMode: round.gameMode, songRollId: round.songRollId };
    let changed = false;

    // Hasta 15 intentos para conseguir versus distintos a los actuales
    for (let t = 0; t < 15; t++) {
        evt.swissRounds = evt.swissRounds.filter(r => r.roundNumber !== roundNum);
        generatePairingsForRound(roundNum, { shuffle: true, keep });
        if (swissPairKey(evt.swissRounds[evt.swissRounds.length - 1]) !== before) { changed = true; break; }
    }

    saveState();
    refreshTournamentViews();
    showToast(changed
        ? 'Inscritos mezclados: nuevos versus sin repetir rivales de rondas anteriores.'
        : 'No hay otra combinación posible sin repetir versus.', changed ? 'success' : 'warning');
}

// "Mezclar inscritos" antes de empezar: cambia el orden de la lista (la ronda 1 empareja 1º vs 2º, 3º vs 4º...)
function shuffleSwissParticipants() {
    const evt = swissSetupEvent();
    if (!evt) {
        alert('Primero crea el evento e inscribe a los participantes.');
        return;
    }
    if (evt.participants.length < 2) {
        alert('Inscribe al menos 2 participantes para mezclar.');
        return;
    }
    evt.participants = shuffleArray(evt.participants);
    saveState();
    renderParticipantsBadges();
    showToast('Inscritos mezclados. La Ronda 1 emparejará en este nuevo orden.', 'success');
}

// "Mezclar inscritos" en Play Off Directo antes de generar el bracket
function shuffleDirectParticipants() {
    const evt = state.activeEvent;
    if (!evt || evt.type !== 'DIRECT' || evt.status !== 'SETUP') {
        alert('Primero crea un Play Off Directo.');
        return;
    }
    if (evt.direct) {
        reshuffleDirectBracket();
        return;
    }
    if (evt.participants.length < 2) {
        alert('Inscribe al menos 2 participantes para mezclar.');
        return;
    }
    evt.participants = shuffleArray(evt.participants);
    saveState();
    renderDirectParticipantsBadges();
    showToast('Inscritos mezclados. Al generar el bracket los versus serán aleatorios.', 'success');
}

function reRollRoundSong(roundIndex) {
    const evt = state.activeEvent;
    if (!evt || !evt.swissRounds[roundIndex]) return;

    saveHistoryState();
    evt.swissRounds[roundIndex].currentSong = getRandomSong();
    evt.swissRounds[roundIndex].songRollId = Date.now();
    saveState();
    refreshTournamentViews();
}

function setMatchWinner(roundIndex, matchIndex, winnerId, customPoints = 3) {
    const evt = state.activeEvent;
    const round = evt && evt.swissRounds[roundIndex];
    if (!round || !round.matches[matchIndex]) return;

    saveHistoryState();
    const match = round.matches[matchIndex];

    // Segundo clic sobre el mismo ganador = desmarcar
    if (String(match.winnerId) === String(winnerId)) {
        match.winnerId = null;
    } else {
        match.winnerId = String(winnerId);
        match.pointsAwarded = parseInt(customPoints, 10) || 3;
    }

    updateLeaderboard();
    saveState();
    refreshTournamentViews();
}

const STANDING_FIELDS = ['points', 'wins', 'losses'];

function updateLeaderboard() {
    const evt = state.activeEvent;
    const scores = {};

    evt.participants.forEach(p => {
        scores[p.id] = { participant: p, points: 0, wins: 0, losses: 0 };
    });

    evt.swissRounds.forEach(round => {
        round.matches.forEach(m => {
            if (!m.winnerId) return;
            const winner = scores[m.winnerId];
            const loserId = String(m.playerA.id) === String(m.winnerId) ? m.playerB.id : m.playerA.id;
            if (winner) {
                winner.points += m.pointsAwarded || 3;
                winner.wins += 1;
            }
            if (scores[loserId]) scores[loserId].losses += 1;
        });
    });

    // Ajustes hechos a mano por el admin (se suman a los resultados de las rondas)
    Object.entries(evt.adjust || {}).forEach(([id, a]) => {
        if (!scores[id]) return;
        STANDING_FIELDS.forEach(f => { scores[id][f] += a[f] || 0; });
    });

    evt.leaderboard = Object.values(scores)
        .filter(s => s.participant.id !== 'bot-bye')
        .sort((a, b) => b.points - a.points || b.wins - a.wins);
}

// El admin escribe el total que quiere ver; se guarda solo la diferencia, así los
// resultados de las siguientes rondas se siguen sumando con normalidad.
function setSwissStanding(playerId, field, value) {
    const evt = state.activeEvent;
    if (!evt || evt.status !== 'SWISS' || !STANDING_FIELDS.includes(field)) return;
    const id = String(playerId);
    const item = evt.leaderboard.find(i => String(i.participant.id) === id);
    const n = Math.min(9999, Math.max(0, parseInt(value, 10)));
    if (!item || Number.isNaN(n) || n === item[field]) {
        refreshSwissStandings();
        return;
    }

    saveHistoryState();
    const all = evt.adjust || (evt.adjust = {});
    const a = all[id] || (all[id] = { points: 0, wins: 0, losses: 0 });
    a[field] += n - item[field];
    if (STANDING_FIELDS.every(f => !a[f])) delete all[id];

    updateLeaderboard();
    saveState();
    refreshSwissStandings();
}

// Quita los ajustes manuales de un jugador: vuelve a lo ganado en las rondas
function resetSwissStanding(playerId) {
    const evt = state.activeEvent;
    if (!evt || !evt.adjust || !evt.adjust[playerId]) return;
    saveHistoryState();
    delete evt.adjust[playerId];
    updateLeaderboard();
    saveState();
    refreshSwissStandings();
}

// Solo redibuja las filas (no los botones) y conserva la casilla en la que se está escribiendo
function refreshSwissStandings() {
    setTimeout(() => {
        const body = document.getElementById('swiss-standings-body');
        if (body && state.activeEvent) {
            const act = document.activeElement;
            const key = act && body.contains(act) ? act.dataset.k : null;
            body.innerHTML = swissEditRowsHTML(state.activeEvent);
            const next = key && Array.from(body.querySelectorAll('input')).find(i => i.dataset.k === key);
            if (next) { next.focus(); next.select(); }
        }
        renderUserEventsView(true);
    }, 0);
}

function registerPlayedAgainst(roundObj) {
    const evt = state.activeEvent;
    roundObj.matches.forEach(m => {
        const p1 = evt.participants.find(p => String(p.id) === String(m.playerA.id));
        const p2 = evt.participants.find(p => String(p.id) === String(m.playerB.id));
        if (p1 && p2) {
            if (!p1.playedAgainst.includes(p2.id)) p1.playedAgainst.push(p2.id);
            if (!p2.playedAgainst.includes(p1.id)) p2.playedAgainst.push(p1.id);
        }
    });
}

// Avisa si faltan ganadores en la ronda actual y dice cuáles.
// Devuelve true si se puede seguir (no falta ninguno o se eligió continuar igual).
async function confirmPendingMatches() {
    const evt = state.activeEvent;
    const round = evt && evt.swissRounds[evt.currentRound - 1];
    const pending = ((round && round.matches) || [])
        .map((m, i) => ({ m, i }))
        .filter(({ m }) => !m.winnerId);
    if (pending.length === 0) return true;

    const list = pending.slice(0, 10).map(({ m, i }) => `${i + 1}.  ${m.playerA.name}  vs  ${m.playerB ? m.playerB.name : 'LIBRE'}`);
    if (pending.length > 10) list.push(`y ${pending.length - 10} más`);
    const go = await openModal({
        title: pending.length === 1 ? 'Falta 1 versus por marcar' : `Faltan ${pending.length} versus por marcar`,
        message: `Aún no tienen ganador:\n\n${list.join('\n')}\n\nSi continúas, nadie sumará puntos en ${pending.length === 1 ? 'ese versus' : 'esos versus'}.`,
        confirmText: 'Continuar igual',
        cancelText: 'Volver y marcar',
        danger: true
    });
    if (!go) {
        const rows = document.querySelectorAll('#swiss-admin-container .sw-match.sw-pending');
        rows.forEach(r => { r.classList.remove('sw-alert'); void r.offsetWidth; r.classList.add('sw-alert'); });
        if (rows[0]) rows[0].scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
    return go;
}

async function nextSwissRound() {
    let evt = state.activeEvent;
    let currentRoundObj = evt.swissRounds[evt.currentRound - 1];
    if (!currentRoundObj) return;

    if (!await confirmPendingMatches()) return;
    evt = state.activeEvent;
    if (!evt || evt.status !== 'SWISS' || evt.swissRounds[evt.currentRound - 1]?.roundNumber !== currentRoundObj.roundNumber) return;
    currentRoundObj = evt.swissRounds[evt.currentRound - 1];

    saveHistoryState();
    currentRoundObj.isCompleted = true;
    registerPlayedAgainst(currentRoundObj);

    if (evt.currentRound < evt.maxSwissRounds) {
        evt.currentRound += 1;
        generatePairingsForRound(evt.currentRound);
    } else {
        alert("Has alcanzado el límite de rondas suizo programadas. Puedes agregar una ronda extra o generar los PlayOffs.");
    }

    saveState();
    refreshTournamentViews();
}

async function addExtraSwissRound() {
    if (!state.activeEvent) return;
    const roundBefore = state.activeEvent.currentRound;
    if (!await confirmPendingMatches()) return;
    const evt = state.activeEvent;
    if (!evt || evt.status !== 'SWISS' || evt.currentRound !== roundBefore) return;

    saveHistoryState();

    const cur = evt.swissRounds[evt.currentRound - 1];
    if (cur) {
        cur.isCompleted = true;
        registerPlayedAgainst(cur);
    }

    evt.maxSwissRounds += 1;
    evt.currentRound += 1;
    generatePairingsForRound(evt.currentRound);
    saveState();
    refreshTournamentViews();
}

// Pregunta cuántos clasifican y si habrá Lower Bracket. Devuelve null si se cancela.
function askPlayoffOptions(total) {
    return new Promise(resolve => {
        const def = Math.min(total, total >= 8 ? 8 : 4);
        const overlay = document.createElement('div');
        overlay.className = 'modal-overlay';
        overlay.innerHTML = `
            <form class="modal-box" role="dialog" aria-modal="true">
                <div class="modal-icon"><i class="ph-bold ph-trophy"></i></div>
                <h3>Crear PlayOffs</h3>
                <p>¿Cuántos clasifican? Pasan los primeros de la tabla (hay ${total} jugadores) y se cruzan por puesto: 1º contra el último, 2º contra el penúltimo...</p>
                <input class="modal-input" type="number" min="2" max="${total}" step="1" value="${def}" required aria-label="Clasificados">
                <p>¿Habrá Lower Bracket?</p>
                <div class="seg-toggle po-lower" role="group" aria-label="Lower Bracket">
                    <button type="button" data-lower="0" class="active">Sin Lower</button>
                    <button type="button" data-lower="1">Con Lower</button>
                </div>
                <div class="modal-actions">
                    <button type="button" class="modal-btn modal-cancel">Cancelar</button>
                    <button type="submit" class="modal-btn modal-ok">Crear PlayOffs</button>
                </div>
            </form>`;
        const input = overlay.querySelector('input');
        let hasLower = false;
        const setLower = (v) => {
            hasLower = v;
            overlay.querySelectorAll('[data-lower]').forEach(b => b.classList.toggle('active', (b.dataset.lower === '1') === v));
            input.min = v ? 3 : 2; // la doble eliminación necesita al menos 3
        };
        const onKey = (e) => { if (e.key === 'Escape') close(null); };
        const close = (val) => {
            document.removeEventListener('keydown', onKey);
            overlay.classList.add('closing');
            setTimeout(() => overlay.remove(), 150);
            resolve(val);
        };
        overlay.querySelectorAll('[data-lower]').forEach(b => { b.onclick = () => setLower(b.dataset.lower === '1'); });
        overlay.querySelector('.modal-cancel').onclick = () => close(null);
        overlay.addEventListener('mousedown', e => { if (e.target === overlay) close(null); });
        overlay.querySelector('form').addEventListener('submit', e => {
            e.preventDefault();
            close({ topCount: parseInt(input.value, 10), hasLower });
        });
        document.addEventListener('keydown', onKey);
        document.body.appendChild(overlay);
        input.focus();
        input.select();
    });
}

// Los PlayOffs del suizo usan el mismo bracket que el Play Off Directo (evt.direct)
async function createPlayoffs() {
    if (!state.activeEvent || !await confirmPendingMatches() || !state.activeEvent) return;
    const opts = await askPlayoffOptions(state.activeEvent.leaderboard.length);
    const evt = state.activeEvent;
    if (!opts || !evt || evt.status !== 'SWISS') return;

    saveHistoryState();
    updateLeaderboard();

    const qualifiedIds = evt.leaderboard.slice(0, opts.topCount).map(item => String(item.participant.id));
    evt.playoffs = { topCount: qualifiedIds.length, hasLower: opts.hasLower, qualifiedIds };
    evt.direct = buildDirectBracket(evt, null);
    recomputeDirect(evt);
    saveState();
    refreshTournamentViews();
}

// Torneos suizos creados antes de unificar el bracket (guardan playoffs.rounds)
function setPlayoffWinner(roundIdx, matchIdx, winnerId) {
    const evt = state.activeEvent;
    const po = evt && evt.playoffs;
    if (!po || !po.rounds[roundIdx] || !po.rounds[roundIdx].matches[matchIdx]) return;

    saveHistoryState();

    const match = po.rounds[roundIdx].matches[matchIdx];
    const target = String(winnerId);
    // Clic sobre el que ya era ganador lo desmarca
    match.winnerId = (match.winnerId === target) ? null : target;

    // Cualquier cambio invalida las rondas siguientes y el campeón: se regeneran
    po.rounds = po.rounds.slice(0, roundIdx + 1);
    po.champion = null;
    if (evt.status === 'FINISHED') evt.status = 'PLAYOFFS';

    const currentRound = po.rounds[roundIdx];
    const allDone = currentRound.matches.every(m => m.winnerId);

    if (allDone) {
        const winners = currentRound.matches.map(m =>
            (m.playerA && String(m.playerA.id) === String(m.winnerId)) ? m.playerA : m.playerB
        ).filter(Boolean);

        if (winners.length === 1) {
            po.champion = winners[0];
            evt.status = 'FINISHED';
            alert(`🏆 ¡TENEMOS UN GANADOR DEL TORNEO!: ${winners[0].name}`);
        } else if (winners.length > 1) {
            const nextMatches = [];
            for (let i = 0; i < winners.length; i += 2) {
                nextMatches.push({
                    matchId: `po-${roundIdx + 2}-${i}`,
                    playerA: winners[i],
                    playerB: winners[i + 1] || null,
                    winnerId: winners[i + 1] ? null : String(winners[i].id)
                });
            }
            po.rounds.push({
                roundName: winners.length === 2 ? 'GRAN FINAL' : (winners.length === 4 ? 'SEMIFINAL' : `Ronda ${roundIdx + 2}`),
                matches: nextMatches,
                currentSong: getRandomSong(),
                gameMode: pickMode(evt)
            });
        }
    }

    saveState();
    refreshTournamentViews();
}

async function finishAndSaveEvent() {
    if (!state.activeEvent) return;
    const noChampion = !getEventChampion(state.activeEvent);
    if (!await confirmDialog(noChampion
        ? 'Todavía no hay campeón: faltan versus por marcar. Si finalizas ahora, el torneo se guardará sin ganador.'
        : "¿Deseas finalizar y guardar este torneo en el Historial de Eventos?",
        { confirmText: noChampion ? 'Finalizar sin ganador' : 'Finalizar y guardar', danger: noChampion })) return;
    // Se guarda la última versión, con lo que hayan marcado los demás moderadores
    if (eventDirty) await pushActiveEvent();
    await fetchActiveEventFromDB();
    if (!state.activeEvent) {
        refreshTournamentViews();
        alert('Este torneo ya fue finalizado o eliminado por otro moderador.');
        return;
    }

    // Se guarda sin el historial de "Retroceder"
    const copy = JSON.parse(JSON.stringify(state.activeEvent));
    delete copy.historyStates;
    copy.status = 'FINISHED';
    copy.finishedAt = new Date().toISOString();

    // Primero se guarda en el historial del servidor; si falla, el torneo sigue activo y no se pierde nada
    try {
        const res = await fetch(`${API_BASE}/events/history`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(copy)
        });
        if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || `error ${res.status}`);
        const saved = await res.json().catch(() => copy);
        state.eventHistory = [saved, ...state.eventHistory.filter(e => e.id !== saved.id)];
    } catch (err) {
        console.error("No se pudo guardar en el historial:", err);
        alert(`⚠️ No se pudo guardar el torneo en el historial (${err.message}). El torneo sigue activo: inténtalo de nuevo.`);
        return;
    }

    markEventRemovedLocally();
    closeOpenEvent();
    if (!await removeServerEvent(copy.id)) showToast('Se guardó en el historial, pero sigue en la lista de torneos en curso. Elimínalo desde ahí.', 'warning');

    saveState();
    alert("Torneo guardado con éxito en el Historial.");
    navigateTo('view-event-history');
}

// =====================================================================
//  SESIÓN: el rol (moderador) se sincroniza con el servidor
// =====================================================================
function syncSessionWithServer(users) {
    const cu = state.currentUser;
    if (!cu) return;
    if (!cu.id && String(cu.nickname || '').toLowerCase() === 'admin') return; // admin local: no está en la base de datos

    let me = cu.id ? users.find(u => String(u.id) === String(cu.id)) : null;
    if (!me) {
        const nick = String(cu.nickname || '').toLowerCase();
        me = users.find(u => String(u.nickname || u.name || '').toLowerCase() === nick);
    }
    if (!me) return;

    const newRole = normalizeRole(me.role);
    if (!cu.id && me.id) cu.id = me.id;
    if (cu.role === newRole) return;

    const wasPrivileged = isPrivilegedUser();
    cu.role = newRole;
    saveState();
    renderNavActions();
    const nowPrivileged = isPrivilegedUser();

    if (!wasPrivileged && nowPrivileged) {
        showToast('Ahora eres Moderador: ya tienes acceso a Control de Torneos y al Panel Admin.', 'success');
    } else if (wasPrivileged && !nowPrivileged) {
        showToast('Tu rol de Moderador fue retirado.', 'warning');
        const guarded = ['view-admin', 'view-tournaments'];
        const onGuardedView = guarded.some(id => {
            const el = document.getElementById(id);
            return el && !el.classList.contains('hidden');
        });
        if (onGuardedView) navigateTo('view-home');
    }
}

// =====================================================================
//  PLAY OFF DIRECTO (con o sin Lower Bracket)
// =====================================================================
const BYE = { id: '__bye', name: 'BYE', isBye: true };
const isBye = (p) => !!p && p.isBye === true;

let directLowerEnabled = false;
let directUiLoadedFor = null;
let tournamentTab = 'swiss';

function shuffleArray(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}

function revBits(n, bits) {
    let r = 0;
    for (let i = 0; i < bits; i++) {
        r = (r << 1) | (n & 1);
        n >>= 1;
    }
    return r;
}

function parseSongList(text) {
    return String(text || '').split(/[\n,]+/).map(s => s.trim()).filter(s => s.length > 0);
}

function pickDirectSong(pool, avoid = []) {
    if (!pool || pool.length === 0) return 'Canción Libre (Sin lista configurada)';
    let candidates = pool.filter(s => !avoid.includes(s));
    if (candidates.length === 0) candidates = pool;
    return candidates[Math.floor(Math.random() * candidates.length)];
}

// Elige uno que aún no haya salido en el torneo. Si ya salieron todos, uno de los que menos se repitió
// (y nunca el último). "avoid": lo que ya tiene la misma ronda.
function pickFresh(pool, used, avoid = []) {
    const all = [...new Set(pool || [])];
    if (!all.length) return null;
    let options = all.filter(x => !avoid.includes(x));
    if (!options.length) options = all;
    const times = (x) => used.filter(u => u === x).length;
    const min = Math.min(...options.map(times));
    options = options.filter(x => times(x) === min);
    if (min > 0 && options.length > 1) {
        const latest = options.reduce((a, b) => used.lastIndexOf(b) > used.lastIndexOf(a) ? b : a);
        options = options.filter(x => x !== latest);
    }
    return options[Math.floor(Math.random() * options.length)];
}

// ---- BO1 / BO3 / BO5 por ronda ----
// La primera partida es round.song + round.gameMode; las demás van en round.more
const BO_OPTIONS = [1, 3, 5];
const boOf = (rd) => (rd && BO_OPTIONS.includes(rd.bestOf)) ? rd.bestOf : 1;

function roundGames(rd) {
    return [{ song: rd.song, gameMode: rd.gameMode }, ...(rd.more || []).slice(0, boOf(rd) - 1)];
}

function directRoundOf(d, group, idx) {
    if (!d) return null;
    return (group === 'U' ? d.upper[idx] : group === 'L' ? d.lower[idx] : group === 'GF' ? d.gf : group === 'GR' ? d.gfReset : null) || null;
}

// Todas las rondas de las llaves, con el grupo al que pertenecen
function directRounds(d) {
    if (!d || d.legacy) return [];
    return [...(d.upper || []).map(rd => ({ rd, group: 'U' })), ...(d.lower || []).map(rd => ({ rd, group: 'L' })),
        { rd: d.gf, group: 'GF' }, { rd: d.gfReset, group: 'GR' }].filter(x => x.rd);
}

// Lo que ya salió en todo el torneo ("song" o "gameMode"), de lo más antiguo a lo más reciente
function directUsed(d, what, except) {
    return directRounds(d).map(x => x.rd).filter(rd => rd !== except)
        .sort((a, b) => (a.drawnAt || 0) - (b.drawnAt || 0))
        .flatMap(rd => roundGames(rd).map(g => g[what])).filter(Boolean);
}

const directSongPool = (evt, group) => (group === 'L' ? directLowerPool(evt) : evt.songPool) || [];

// Deja en "more" las partidas que pide el formato (BO3: 2 más, BO5: 4 más)
function fitRoundGames(rd) {
    const more = (rd.more || []).slice(0, boOf(rd) - 1);
    while (more.length < boOf(rd) - 1) more.push({ id: `g${more.length + 2}` });
    if (more.length) rd.more = more;
    else delete rd.more;
    return [rd, ...more];
}

// Modo para una partida de las llaves. Pensado para listas cortas (por ejemplo, 4 modos):
//  - en la misma ronda salen distintos; si no alcanzan (BO5 con 4), el que falta se sortea entre todos
//  - el Lower usa lo que no salió en el Upper que se juega a la par, y no repite el de su ronda anterior
function pickRoundMode(evt, rd, group, game, except) {
    const pool = [...new Set(evt.gameModePool || [])];
    const d = evt.direct;
    const modesOf = (x) => x ? roundGames(x).map(g => g.gameMode).filter(Boolean) : [];
    const minus = (list, out) => list.filter(m => !out.includes(m));
    const any = (list) => list[Math.floor(Math.random() * list.length)] || null;

    const mine = fitRoundGames(rd).filter(g => g !== game).map(g => g.gameMode).filter(Boolean);
    const options = minus(pool, except ? [except] : []);
    const free = minus(options, mine);
    if (!free.length) return any(options.length ? options : pool);

    let tiers = [];
    if (group === 'L') {
        const upper = modesOf([...d.upper].reverse().find(x => x.song));
        const before = modesOf(d.lower[d.lower.indexOf(rd) - 1]);
        tiers = [minus(minus(free, upper), before), minus(free, before)];
    } else if (group === 'U') {
        const r = d.upper.indexOf(rd) + 1;
        const pair = d.lower[r === 2 ? 0 : 2 * (r - 2) - 1]; // la ronda del Lower que se abre junto con esta
        const playing = d.lower.filter(x => x === pair || (x.song && x.matches.some(m => m.playerA && m.playerB && !matchOutcome(m))));
        tiers = [minus(free, playing.flatMap(modesOf))];
    }
    return pickFresh(tiers.find(x => x.length) || free, directUsed(d, 'gameMode', rd));
}

// Sortea lo que le falte a la ronda. Lo ya sorteado y el modo elegido a mano se respetan.
function drawRoundGames(evt, rd, group) {
    const games = fitRoundGames(rd);
    const songs = directSongPool(evt, group);
    const used = directUsed(evt.direct, 'song', rd);
    games.forEach(g => {
        if (!g.song) g.song = pickFresh(songs, used, games.filter(x => x !== g).map(x => x.song).filter(Boolean)) || pickDirectSong([]);
        if (!g.gameMode) {
            const mode = pickRoundMode(evt, rd, group, g);
            if (mode) g.gameMode = mode;
        }
    });
    if (!rd.drawnAt) rd.drawnAt = Date.now();
}

// Una ronda se sortea recién cuando se conocen todos sus cruces, es decir,
// cuando se marcó el último win pendiente de la ronda anterior.
function drawReadyRounds(evt) {
    directRounds(evt.direct).forEach(({ rd, group }) => {
        const ready = rd.matches.every(m => m.playerA && m.playerB) && directRoundStarted(rd);
        if (ready && !rd.song) drawRoundGames(evt, rd, group);
    });
}

// Al mezclar inscritos: la primera ronda conserva su sorteo. Las demás vuelven a quedar por sortear,
// con su formato y los modos que se hayan elegido a mano.
function newRoundDraw(evt, name, prev, first) {
    if (!prev) return { bestOf: roundFormat(evt, name) };
    if (!first && prev.song) return { bestOf: boOf(prev) };
    const { song, gameMode, bestOf, more, drawnAt } = prev;
    return JSON.parse(JSON.stringify({ song, gameMode: gameMode || undefined, bestOf: boOf({ bestOf }), more, drawnAt }));
}

// Formato elegido antes de generar el bracket ('*' = todas las rondas)
function roundFormat(evt, name) {
    const f = (evt.type === 'DIRECT' && evt.roundFormats) || {};
    return boOf({ bestOf: f[name] || f['*'] });
}

// Nombres de las rondas que habrá con los inscritos actuales
function plannedDirectRounds(evt) {
    const n = evt.participants.filter(p => !isBye(p)).length;
    if (n < (evt.hasLower ? 3 : 2)) return [];
    const k = Math.ceil(Math.log2(n));
    const names = Array.from({ length: k }, (_, i) => directUpperName(i + 1, k, evt.hasLower));
    if (evt.hasLower) {
        const total = 2 * (k - 1);
        for (let j = 1; j <= total; j++) names.push(directLowerName(j, total));
        names.push('GRAN FINAL');
    }
    return names;
}

const directLowerName = (j, total) => j === total ? 'LOWER FINAL' : `Lower R${j}`;

// Si no hay canciones propias para el Lower Bracket, se usan las del bracket principal
function directLowerPool(evt) {
    return (evt.lowerSongPool && evt.lowerSongPool.length > 0) ? evt.lowerSongPool : (evt.songPool || []);
}

function directUpperName(r, k, hasLower) {
    const fromEnd = k - r;
    if (!hasLower) {
        if (fromEnd === 0) return 'GRAN FINAL';
        if (fromEnd === 1) return 'SEMIFINAL';
        if (fromEnd === 2) return 'CUARTOS DE FINAL';
        return `Ronda ${r}`;
    }
    if (fromEnd === 0) return 'UPPER FINAL';
    if (fromEnd === 1) return 'UPPER SEMIFINAL';
    return `Upper R${r}`;
}

function newDirectMatch(id, a, b, srcA = null, srcB = null) {
    return { id, playerA: a, playerB: b, winnerId: null, srcA, srcB };
}
const wSrc = (br, r, m) => ({ t: 'W', br, r, m });
const lSrc = (br, r, m) => ({ t: 'L', br, r, m });

// Orden de los puestos en la llave: 1-16, 8-9, 4-13, 5-12, 2-15... (el 1º y el 2º solo se cruzan en la final)
function seedOrder(size) {
    let order = [1];
    while (order.length < size) {
        const sum = order.length * 2 + 1;
        order = order.flatMap(x => [x, sum - x]);
    }
    return order;
}

// Construye el bracket completo. En el suizo la primera ronda cruza por puesto (1º vs último,
// 2º vs penúltimo...) salvo que se pida "random"; en el Play Off Directo siempre es al azar.
function buildDirectBracket(evt, prev, random = false) {
    // En el suizo solo juegan los clasificados; en el Play Off Directo, todos los inscritos
    const po = evt.type === 'DIRECT' ? null : evt.playoffs;
    const hasLower = !!(po ? po.hasLower : evt.hasLower);
    const entrants = po
        ? po.qualifiedIds.map(id => evt.participants.find(p => String(p.id) === id)).filter(Boolean)
        : evt.participants.filter(p => !isBye(p));
    const list = entrants.map((p, i) => ({
        id: p.id, name: p.name, avatar: p.avatar, isBot: !!p.isBot, ...(po && { seed: i + 1 })
    }));
    const seeded = !!po && !random;
    const players = seeded ? list : shuffleArray(list);

    const N = players.length;
    let P = 2;
    while (P < N) P *= 2;
    const k = Math.round(Math.log2(P));
    const M = P / 2;
    const byes = P - N;
    const bits = Math.round(Math.log2(M));

    // Los BYE se reparten por el bracket (orden de bits invertidos)
    const seeds = seeded ? seedOrder(P) : null; // si faltan jugadores, los mejores puestos pasan libres
    const byeMatches = new Set(Array.from({ length: M }, (_, i) => revBits(i, bits)).slice(0, byes));

    const compatible = !!(prev && prev.size === P && !!prev.hasLower === hasLower);

    // ---- Upper Bracket
    const upper = [];
    let pi = 0;
    for (let r = 1; r <= k; r++) {
        const cnt = P / Math.pow(2, r);
        const matches = [];
        for (let i = 0; i < cnt; i++) {
            if (r === 1 && seeds) {
                matches.push(newDirectMatch(`U1-${i}`, players[seeds[2 * i] - 1], players[seeds[2 * i + 1] - 1] || BYE));
            } else if (r === 1) {
                const a = players[pi++];
                const b = byeMatches.has(i) ? BYE : players[pi++];
                matches.push(newDirectMatch(`U1-${i}`, a, b));
            } else {
                matches.push(newDirectMatch(`U${r}-${i}`, null, null, wSrc('U', r - 1, 2 * i), wSrc('U', r - 1, 2 * i + 1)));
            }
        }
        const name = directUpperName(r, k, hasLower);
        upper.push({ round: r, name, ...newRoundDraw(evt, name, compatible && prev.upper[r - 1], r === 1), matches });
    }

    // ---- Lower Bracket (doble eliminación)
    const lower = [];
    if (hasLower && k >= 2) {
        const total = 2 * (k - 1);
        for (let j = 1; j <= total; j++) {
            const cnt = P / Math.pow(2, Math.ceil(j / 2) + 1);
            const matches = [];
            for (let i = 0; i < cnt; i++) {
                let srcA, srcB;
                if (j === 1) {
                    srcA = lSrc('U', 1, 2 * i);
                    srcB = lSrc('U', 1, 2 * i + 1);
                } else if (j % 2 === 1) {
                    srcA = wSrc('L', j - 1, 2 * i);
                    srcB = wSrc('L', j - 1, 2 * i + 1);
                } else {
                    const m = j / 2;
                    srcA = wSrc('L', j - 1, i);
                    srcB = lSrc('U', m + 1, cnt - 1 - i);
                }
                matches.push(newDirectMatch(`L${j}-${i}`, null, null, srcA, srcB));
            }
            const name = directLowerName(j, total);
            lower.push({ round: j, name, ...newRoundDraw(evt, name, compatible && prev.lower[j - 1]), matches });
        }
    }

    // ---- Gran Final (solo con Lower Bracket)
    let gf = null;
    if (hasLower) {
        gf = {
            name: 'GRAN FINAL',
            ...newRoundDraw(evt, 'GRAN FINAL', compatible && prev.gf),
            matches: [newDirectMatch('GF-0', null, null, wSrc('U', k, 0), wSrc('L', 2 * (k - 1), 0))]
        };
    }

    return { size: P, k, hasLower, upper, lower, gf, gfReset: null, champion: null };
}

function findDirectMatch(d, br, r, mi) {
    if (!d) return null;
    if (br === 'U') return d.upper[r - 1] ? d.upper[r - 1].matches[mi] : null;
    if (br === 'L') return d.lower[r - 1] ? d.lower[r - 1].matches[mi] : null;
    if (br === 'GF') return d.gf ? d.gf.matches[0] : null;
    if (br === 'GR') return d.gfReset ? d.gfReset.matches[0] : null;
    return null;
}

// Resultado de un match: null si aún no se puede decidir
function matchOutcome(m) {
    const a = m.playerA;
    const b = m.playerB;
    if (a === null || a === undefined || b === null || b === undefined) return null;
    if (isBye(a) && isBye(b)) return { winner: BYE, loser: BYE };
    if (isBye(a)) return { winner: b, loser: BYE };
    if (isBye(b)) return { winner: a, loser: BYE };
    if (m.winnerId) {
        if (String(m.winnerId) === String(a.id)) return { winner: a, loser: b };
        if (String(m.winnerId) === String(b.id)) return { winner: b, loser: a };
    }
    return null;
}

function slotFrom(d, src) {
    const m = findDirectMatch(d, src.br, src.r, src.m);
    const o = m ? matchOutcome(m) : null;
    if (!o) return null;
    return src.t === 'W' ? o.winner : o.loser;
}

function refreshDirectMatch(d, m) {
    if (m.srcA) m.playerA = slotFrom(d, m.srcA);
    if (m.srcB) m.playerB = slotFrom(d, m.srcB);
    if (m.winnerId) {
        const ids = [m.playerA, m.playerB].filter(x => x && !isBye(x)).map(x => String(x.id));
        if (!ids.includes(String(m.winnerId))) m.winnerId = null; // el rival cambió: se limpia
    }
}

// Recalcula todos los cruces a partir de los ganadores marcados
function recomputeDirect(evt) {
    const d = evt.direct;
    if (!d) return;
    const prevChampion = d.champion;

    d.upper.forEach(rd => rd.matches.forEach(m => refreshDirectMatch(d, m)));
    d.lower.forEach(rd => rd.matches.forEach(m => refreshDirectMatch(d, m)));

    d.champion = null;

    if (!d.hasLower) {
        const last = d.upper[d.upper.length - 1].matches[0];
        const o = matchOutcome(last);
        if (o && !isBye(o.winner)) d.champion = o.winner;
    } else {
        const g1 = d.gf.matches[0];
        refreshDirectMatch(d, g1);
        const o1 = matchOutcome(g1);

        // Si gana el del Lower Bracket, se juega una segunda Gran Final (reset)
        if (o1 && g1.playerB && String(o1.winner.id) === String(g1.playerB.id)) {
            const prevReset = d.gfReset;
            const m2 = newDirectMatch('GR-0', g1.playerA, g1.playerB);
            if (prevReset && prevReset.matches[0].winnerId) {
                const w = String(prevReset.matches[0].winnerId);
                if (w === String(g1.playerA.id) || w === String(g1.playerB.id)) m2.winnerId = w;
            }
            d.gfReset = {
                ...(prevReset || { bestOf: boOf(d.gf) }), // mismo formato que la primera, con otro sorteo
                name: 'GRAN FINAL · RESET',
                matches: [m2]
            };
            const o2 = matchOutcome(m2);
            if (o2) d.champion = o2.winner;
        } else {
            d.gfReset = null;
            if (o1) d.champion = o1.winner;
        }
    }

    drawReadyRounds(evt);

    evt.status = d.champion ? 'FINISHED' : 'PLAYOFFS';
    if (d.champion && !prevChampion) {
        alert(`🏆 ¡TENEMOS UN GANADOR DEL TORNEO!: ${d.champion.name}`);
    }
}

function hasDirectResults(d) {
    const all = [];
    d.upper.forEach(rd => rd.matches.forEach(m => all.push(m)));
    d.lower.forEach(rd => rd.matches.forEach(m => all.push(m)));
    if (d.gf) all.push(d.gf.matches[0]);
    return all.some(m => !!m.winnerId);
}

// Campeón de cualquier tipo de torneo (suizo + playoffs, o play off directo)
function getEventChampion(e) {
    if (!e) return null;
    if (e.type === 'DIRECT') return (e.direct && e.direct.champion) || null;
    if (e.type === 'SCORE') return (e.winners && e.winners[0]) || null;
    return (e.playoffs && (e.playoffs.champion || (e.direct && e.direct.champion))) || null;
}

// ---------------------------------------------------------------------
//  ACCIONES DE LA PESTAÑA "PLAY OFF DIRECTO"
// ---------------------------------------------------------------------
// Antes de crear un torneo: termina de guardar el que estaba abierto. Los demás siguen en curso.
async function prepareNewEvent() {
    if (multiEvents) return leaveOpenEvent();
    if (state.activeEvents.length === 0) return true;
    // Servidor aún sin actualizar: solo admite un torneo
    return confirmDialog(
        `Ya hay un torneo activo: "${state.activeEvents[0].title}". Si creas uno nuevo, se reemplazará y se perderá su progreso. ¿Continuar?`,
        { danger: true, confirmText: 'Reemplazar' }
    );
}

function setTournamentTab(tab) {
    tournamentTab = tab;
    ['swiss', 'direct', 'score'].forEach(t => {
        const panel = document.getElementById('tourn-panel-' + t);
        if (panel) panel.classList.toggle('hidden', t !== tab);
        const btn = document.getElementById('tourn-tab-' + t);
        if (btn) btn.classList.toggle('active', t === tab);
    });
}

function setDirectLower(flag) {
    directLowerEnabled = !!flag;
    const no = document.getElementById('direct-lower-no');
    const yes = document.getElementById('direct-lower-yes');
    if (no) no.classList.toggle('active', !directLowerEnabled);
    if (yes) yes.classList.toggle('active', directLowerEnabled);

    const box = document.getElementById('direct-lower-songs-box');
    if (box) box.classList.toggle('hidden', !directLowerEnabled);

    const hint = document.getElementById('direct-lower-hint');
    if (hint) {
        hint.textContent = directLowerEnabled
            ? 'Doble eliminación: quien pierde cae al Lower Bracket y tiene una segunda oportunidad. Si el del Lower gana la Gran Final, se juega una segunda Gran Final (reset). Mínimo 3 jugadores.'
            : 'Eliminación simple: quien pierde queda eliminado. Mínimo 2 jugadores.';
    }
}

async function startDirectEvent() {
    const titleEl = document.getElementById('direct-title-input');
    const title = titleEl ? titleEl.value.trim() : '';
    if (!title) {
        alert('Por favor ingresa un nombre para el evento.');
        return;
    }

    const songPool = parseSongList((document.getElementById('direct-song-list-input') || {}).value);
    const lowerSongPool = parseSongList((document.getElementById('direct-lower-song-list-input') || {}).value);
    const hasLower = directLowerEnabled;

    if (!(await prepareNewEvent())) return;

    state.activeEvent = {
        id: 'evt-' + Date.now(),
        type: 'DIRECT',
        title,
        status: 'SETUP',
        hasLower,
        participants: [],
        songPool,
        lowerSongPool,
        gameModePool: readModePool('direct'),
        direct: null,
        // Campos del formato suizo (vacíos) para que el resto del código no falle
        maxSwissRounds: 0,
        currentRound: 0,
        swissRounds: [],
        leaderboard: [],
        playoffs: null,
        historyStates: []
    };

    directUiLoadedFor = state.activeEvent.id;
    saveState();
    refreshTournamentViews();
    alert(`Evento "${title}" creado. Ahora inscribe a los participantes.`);
}

function updateDirectSongs() {
    const evt = state.activeEvent;
    if (!evt || evt.type !== 'DIRECT') {
        alert('No hay ningún Play Off Directo activo.');
        return;
    }
    evt.songPool = parseSongList((document.getElementById('direct-song-list-input') || {}).value);
    evt.lowerSongPool = parseSongList((document.getElementById('direct-lower-song-list-input') || {}).value);
    saveState();
    renderDirectRoundFormats();
    alert('¡Lista de canciones actualizada con éxito! Se usará en los próximos sorteos.');
}

function addDirectPlayer() {
    const evt = state.activeEvent;
    if (!evt || evt.type !== 'DIRECT' || evt.status !== 'SETUP') return;
    const select = document.getElementById('direct-user-select');
    if (!select || !select.value) return;

    const user = state.users.find(u => String(u.id) === String(select.value));
    if (!user) return;

    const uname = user.nickname || user.name;
    if (evt.participants.some(p => p.name === uname)) {
        alert('El usuario ya está inscrito.');
        return;
    }

    evt.participants.push({
        id: `usr-${user.id}`,
        name: uname,
        avatar: user.avatar || 'https://i.imgur.com/6VBx3io.png',
        isBot: false
    });
    saveState();
    renderDirectParticipantsBadges();
}

function addDirectBot() {
    const evt = state.activeEvent;
    if (!evt || evt.type !== 'DIRECT' || evt.status !== 'SETUP') return;
    const input = document.getElementById('direct-bot-input');
    const name = (input && input.value.trim()) || `Bot_${evt.participants.length + 1}`;

    if (evt.participants.some(p => p.name === name)) {
        alert('Ya existe un participante o bot con ese nombre.');
        return;
    }

    evt.participants.push({
        id: `bot-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
        name,
        avatar: '🤖',
        isBot: true
    });
    if (input) input.value = '';
    saveState();
    renderDirectParticipantsBadges();
}

function removeDirectParticipant(id) {
    const evt = state.activeEvent;
    if (!evt || evt.type !== 'DIRECT' || evt.status !== 'SETUP') return;
    evt.participants = evt.participants.filter(p => String(p.id) !== String(id));
    saveState();
    renderDirectParticipantsBadges();
}

function renderDirectParticipantsBadges() {
    const container = document.getElementById('direct-participants-badges');
    const counter = document.getElementById('direct-count');
    const evt = state.activeEvent;
    const list = (evt && evt.type === 'DIRECT') ? evt.participants : [];
    if (counter) counter.textContent = list.length;
    renderDirectRoundFormats();
    if (!container) return;

    if (list.length === 0) {
        container.innerHTML = `<span class="text-xs text-slate-500 italic">No hay inscritos aún.</span>`;
        return;
    }

    container.innerHTML = list.map(p => `
        <span class="inline-flex items-center space-x-2 px-3 py-1 rounded-xl bg-wine-900 border border-wine-700 text-xs text-white">
            ${p.isBot ? '🤖' : `<img src="${escapeHtml(p.avatar)}" class="w-4 h-4 rounded-full object-cover">`}
            <span class="font-bold">${flagOf(p.id)}${escapeHtml(p.name)}</span>
            <button onclick="removeDirectParticipant('${p.id}')" class="text-slate-400 hover:text-red-400 ml-1">
                <i class="ph-bold ph-x"></i>
            </button>
        </span>
    `).join('');
}

function generateDirectBracketAction() {
    const evt = state.activeEvent;
    if (!evt || evt.type !== 'DIRECT' || evt.status !== 'SETUP') {
        alert('Primero crea un Play Off Directo.');
        return;
    }
    const min = evt.hasLower ? 3 : 2;
    if (evt.participants.length < min) {
        alert(`Se necesitan al menos ${min} participantes${evt.hasLower ? ' para usar Lower Bracket' : ''}.`);
        return;
    }

    saveHistoryState();
    evt.direct = buildDirectBracket(evt, null);
    recomputeDirect(evt);
    saveState();
    refreshTournamentViews();
}

async function reshuffleDirectBracket() {
    let evt = state.activeEvent;
    if (!evt || !evt.direct) return;

    if (hasDirectResults(evt.direct)) {
        const ok = await confirmDialog(
            'Ya hay resultados marcados. Si mezclas de nuevo, se reiniciarán todos los resultados del bracket. ¿Continuar?',
            { danger: true, confirmText: 'Mezclar inscritos' }
        );
        if (!ok) return;
    }

    evt = state.activeEvent;
    if (!evt || !evt.direct) return;

    saveHistoryState();
    evt.direct = buildDirectBracket(evt, evt.direct, true); // conserva las canciones ya sorteadas
    recomputeDirect(evt);
    saveState();
    refreshTournamentViews();
    showToast('Jugadores mezclados: nuevos enfrentamientos aleatorios.', 'success');
}

function setDirectWinner(group, r, mi, playerId) {
    if (group === 'PO') return setPlayoffWinner(r - 1, mi, playerId); // formato antiguo
    const evt = state.activeEvent;
    if (!evt || !evt.direct) return;
    const m = findDirectMatch(evt.direct, group, r, mi);
    if (!m) return;

    saveHistoryState();
    const target = String(playerId);
    m.winnerId = (String(m.winnerId) === target) ? null : target; // segundo clic = desmarcar
    const before = new Set(directRounds(evt.direct).filter(x => x.rd.song).map(x => x.rd.name));
    recomputeDirect(evt);
    const drawn = directRounds(evt.direct).map(x => x.rd).filter(rd => rd.song && !before.has(rd.name));
    if (drawn.length) showToast(`🎲 Ronda terminada. Sorteado: ${drawn.map(rd => rd.name).join(' y ')}`, 'success');
    saveState();
    refreshTournamentViews();
}

function rerollDirectSong(group, idx, game = 0) {
    const evt = state.activeEvent;
    const rd = evt && directRoundOf(evt.direct, group, idx);
    const g = rd && rd.song && (game ? (rd.more || [])[game - 1] : rd);
    if (!g) return;
    const pool = directSongPool(evt, group);
    if (!pool.length) return;

    saveHistoryState();
    const others = roundGames(rd).map(x => x.song);
    g.song = pickFresh(pool, directUsed(evt.direct, 'song', rd), pool.some(x => !others.includes(x)) ? others : [g.song]);
    saveState();
    refreshTournamentViews();
}

// Cambia una ronda del bracket a BO1, BO3 o BO5: conserva lo ya sorteado y sortea lo que falte
function setDirectBestOf(group, idx, value) {
    const evt = state.activeEvent;
    const rd = evt && directRoundOf(evt.direct, group, idx);
    const n = Number(value);
    if (!rd || !BO_OPTIONS.includes(n) || n === boOf(rd)) return;

    saveHistoryState();
    rd.bestOf = n;
    if (rd.song) drawRoundGames(evt, rd, group);
    else if (rd.more) fitRoundGames(rd);
    saveState();
    refreshTournamentViews();
}

// En el Lower Bracket el modo también se puede elegir a mano, antes o después del sorteo.
// Vacío = que salga sorteado.
function setDirectMode(group, idx, game, mode) {
    const evt = state.activeEvent;
    const rd = evt && group === 'L' && directRoundOf(evt.direct, group, idx);
    if (!rd || (mode && !(evt.gameModePool || []).includes(mode))) return;
    if (!mode && rd.song) return rerollDirectMode(group, idx, game);

    saveHistoryState();
    const g = fitRoundGames(rd)[game];
    if (!g) return;
    if (mode) g.gameMode = mode;
    else delete g.gameMode;
    saveState();
    refreshTournamentViews();
}

// Formato por ronda antes de generar el bracket. Sin "i" se aplica a todas; 'U' o 'L', a toda esa llave.
function setRoundFormat(value, i) {
    const evt = state.activeEvent;
    if (!evt || evt.type !== 'DIRECT' || evt.status !== 'SETUP' || !BO_OPTIONS.includes(value)) return;
    if (i === undefined) evt.roundFormats = { '*': value };
    else {
        const names = plannedDirectRounds(evt);
        const picked = i === 'U' ? names.filter(n => /^upper/i.test(n)) : i === 'L' ? names.filter(n => /^lower/i.test(n)) : [names[i]];
        evt.roundFormats = { ...(evt.roundFormats || {}), ...Object.fromEntries(picked.map(n => [n, value])) };
    }
    saveState();
    renderDirectRoundFormats();
}

function renderDirectRoundFormats() {
    const box = document.getElementById('direct-round-formats');
    const evt = state.activeEvent;
    if (!box || !evt || evt.type !== 'DIRECT') return;

    const names = plannedDirectRounds(evt);
    if (!names.length) {
        box.innerHTML = `<p class="text-xs text-slate-500 italic">Inscribe al menos ${evt.hasLower ? 3 : 2} jugadores para ver las rondas.</p>`;
        return;
    }
    const row = (label, current, arg, cls = '') => `
        <div class="bo-row ${cls}">
            <span class="bo-name">${escapeHtml(label)}</span>
            <span class="bo-opts" role="group" aria-label="${escapeHtml(label)}">
                ${BO_OPTIONS.map(n => `<button type="button" onclick="setRoundFormat(${n}${arg})" aria-pressed="${n === current}" class="${n === current ? 'active' : ''}">BO${n}</button>`).join('')}
            </span>
        </div>`;
    const formats = names.map(n => roundFormat(evt, n));
    const common = (test) => { const f = formats.filter((_, i) => test(names[i])); return f.every(x => x === f[0]) ? f[0] : 0; };
    const all = common(() => true);

    // Avisa si las listas no alcanzan para que nada se repita en todo el torneo
    const isLower = (i) => /^lower/i.test(names[i]);
    const count = (test) => formats.filter((_, i) => test(i)).reduce((a, b) => a + b, 0);
    const total = count(() => true);
    const ownLower = evt.hasLower && (evt.lowerSongPool || []).length > 0;
    const lists = [['canciones', evt.songPool, ownLower ? count(i => !isLower(i)) : total]];
    if (ownLower) lists.push(['canciones del Lower', evt.lowerSongPool, count(isLower)]);
    const short = lists.map(([what, pool, need]) => [what, new Set(pool || []).size, need]).filter(([, have, need]) => have < need);

    const modes = new Set(evt.gameModePool || []).size;
    const modeNote = !modes ? '' : `Modos: tienes ${modes}. En cada ronda salen distintos` +
        (evt.hasLower ? ' y al Lower le toca el que no salió en el Upper' : '') +
        (Math.max(...formats) > modes ? '; cuando no alcanzan, los que faltan se sortean entre todos' : '') + '.';

    box.innerHTML = `
        ${row('Todas las rondas', all, '', 'bo-all')}
        ${evt.hasLower ? row('Todo el Upper', common(n => /^upper/i.test(n)), ", 'U'") + row('Todo el Lower', common(n => /^lower/i.test(n)), ", 'L'") : ''}
        <div class="bo-grid">${names.map((n, i) => row(n, formats[i], `, ${i}`)).join('')}</div>
${modeNote ? `<p class="text-xs text-slate-400 mt-2">${modeNote}</p>` : ''}
${short.length ? `<p class="text-xs text-amber-300 mt-2">Para que ninguna se repita en todo el torneo te faltan: ${short.map(([what, have, need]) => `${need - have} ${what} (tienes ${have} de ${need})`).join(', ')}. Si no alcanzan, se repiten recién cuando ya salieron todos.</p>` : ''}
    `;
}

// Muestra / oculta áreas según el torneo activo y rellena el formulario
function syncDirectUI() {
    const evt = state.activeEvent;
    const isDirect = !!(evt && evt.type === 'DIRECT');

    const reg = document.getElementById('direct-registration-area');
    if (reg) {
        if (isDirect && evt.status === 'SETUP') {
            reg.classList.remove('hidden');
            renderDirectParticipantsBadges();
        } else {
            reg.classList.add('hidden');
        }
    }

    if (isDirect && directUiLoadedFor !== evt.id) {
        directUiLoadedFor = evt.id;
        setDirectLower(!!evt.hasLower);
        const ti = document.getElementById('direct-title-input');
        if (ti && !ti.value) ti.value = evt.title;
    }

    syncScoreUI();
}

// ---------------------------------------------------------------------
//  RENDER DEL BRACKET DIRECTO (estilo Liquipedia, compacto y con líneas)
// ---------------------------------------------------------------------
const bkKey = (br, r, m) => `${br}${r}-${m}`;

function directMatchHTML(m, group, r, mi, isAdmin) {
    const out = matchOutcome(m);
    const winId = (out && out.winner && !isBye(out.winner)) ? String(out.winner.id) : null;
    const bothReal = !!(m.playerA && m.playerB && !isBye(m.playerA) && !isBye(m.playerB));
    const ghost = isBye(m.playerA) && isBye(m.playerB);

    // De qué partidos "ganadores" viene este (para dibujar las líneas)
    const feeds = [m.srcA, m.srcB]
        .filter(s => s && s.t === 'W')
        .map(s => bkKey(s.br, s.r, s.m));

    const side = (p) => {
        if (p === null || p === undefined) {
            return `<div class="bk-side bk-tbd"><span class="bk-name">Por definir</span></div>`;
        }
        if (isBye(p)) {
            return `<div class="bk-side bk-bye"><span class="bk-name">BYE</span></div>`;
        }
        const isWin = winId === String(p.id);
        const isLose = !!winId && !isWin;
        const avatar = p.isBot
            ? '<span class="bk-bot">🤖</span>'
            : `<img src="${escapeHtml(p.avatar || '')}" class="bk-av" alt="">`;
        return `
            <div class="bk-side ${isWin ? 'bk-win' : (isLose ? 'bk-lose' : '')}" ${isWin ? `data-win="${bkKey(group, r, mi)}-${p.id}"` : ''}>
                ${p.seed ? `<span class="bk-seed" title="Puesto en la tabla">${p.seed}</span>` : ''}
                ${avatar}
                <span class="bk-name" title="${escapeHtml(p.name)}">${flagOf(p.id)}${escapeHtml(p.name)}</span>
                ${isAdmin && bothReal ? `
                    <button onclick="setDirectWinner('${group}', ${r}, ${mi}, '${p.id}')" class="bk-pick ${isWin ? 'on' : ''}" title="${isWin ? 'Quitar ganador' : 'Elegir ganador'}">✔</button>
                ` : (isWin ? '<span class="bk-tick">✔</span>' : '')}
            </div>
        `;
    };

    return `
        <div class="bk-match ${ghost ? 'bk-ghost' : ''}" data-key="${bkKey(group, r, mi)}" data-feed="${feeds.join(',')}" data-done="${winId ? 1 : 0}">
            ${side(m.playerA)}
            ${side(m.playerB)}
        </div>
    `;
}

// Los jugadores no ven la canción antes de que empiece la ronda
const directRoundStarted = (rd) => rd.matches.some(m => m.playerA && m.playerB && !isBye(m.playerA) && !isBye(m.playerB));

// Alto de la cabecera: igual en todas las rondas de la fila para que los cruces queden alineados
function directHeadLayout(rounds, isAdmin, canBo) {
    const hasBo = rounds.some(rd => boOf(rd) > 1);
    const games = Math.max(1, ...rounds.map(rd => (isAdmin || directRoundStarted(rd)) ? boOf(rd) : 0));
    return { hasBo, canBo, height: hasBo ? 42 + games * 33 : 62 + (canBo ? 22 : 0) };
}

function directRoundHTML(round, group, idx, isAdmin, layout) {
    const showSong = isAdmin || directRoundStarted(round);
    const r = round.round || 1;
    const bo = boOf(round);
    const drawn = !!round.song || group === 'PO';
    const canPick = isAdmin && group === 'L' && layout.modes.length > 0; // en el Lower el modo se puede elegir
    const wait = '🎲 Por sortear';
    const modeHTML = (g, i) => canPick ? `
        <select class="bk-mode-select" onchange="setDirectMode('L', ${idx}, ${i}, this.value)" aria-label="Modo de ${escapeHtml(round.name)}" title="Elegir modo">
            <option value="">🎲 ${drawn ? 'Sortear otro' : 'Al sorteo'}</option>
            ${layout.modes.map(m => `<option value="${escapeHtml(m)}" ${m === g.gameMode ? 'selected' : ''}>${escapeHtml(m)}${m !== g.gameMode && layout.usedModes.includes(m) ? ' (ya salió)' : ''}</option>`).join('')}
        </select>`
        : (g.gameMode ? `<span class="bk-mode" title="${escapeHtml(g.gameMode)}">🎮 ${escapeHtml(g.gameMode)}</span>` : '');
    const tools = (g, mode) => isAdmin && drawn && group !== 'PO' ? `
        <button onclick="rerollDirectSong('${group}', ${idx}, ${g})" class="bk-tool" title="Re-sortear canción">🔀</button>
        ${mode ? `<button onclick="rerollDirectMode('${group}', ${idx}, ${g})" class="bk-tool" title="Re-sortear modo">🎮</button>` : ''}
    ` : '';

    const format = layout.canBo ? `
        <select class="bk-bo-select" onchange="setDirectBestOf('${group}', ${idx}, this.value)" aria-label="Formato de ${escapeHtml(round.name)}">
            ${BO_OPTIONS.map(n => `<option value="${n}" ${n === bo ? 'selected' : ''}>BO${n}</option>`).join('')}
        </select>` : (layout.hasBo ? `<span class="bk-bo">BO${bo}</span>` : '');

    const songs = layout.hasBo
        ? (showSong && (drawn || canPick) ? Array.from({ length: bo }, (_, i) => roundGames(round)[i] || {}).map((g, i) => `
            <div class="bk-game">
                <span class="bk-num">${i + 1}</span>
                <span class="bk-gtext">
                    <span class="bk-song" title="${escapeHtml(g.song || '')}">${drawn ? escapeHtml(g.song || '') : wait}</span>
                    ${modeHTML(g, i)}
                </span>
                ${tools(i, g.gameMode)}
            </div>`).join('') : `<span class="bk-song">${wait}</span>`)
        : `
            <div class="bk-song" title="${showSong && round.song ? escapeHtml(round.song) : ''}">${showSong && round.song ? '🎵 ' + escapeHtml(round.song) : (drawn ? '&nbsp;' : wait)}</div>
            <div class="bk-line2">
                ${showSong ? modeHTML(round, 0) : ''}
                ${tools(0, round.gameMode)}
            </div>`;

    return `
        <div class="bk-col ${layout.hasBo ? 'bk-col-bo' : ''}">
            <div class="bk-head" style="height:${layout.height}px">
                <div class="bk-rname" title="${escapeHtml(round.name)}">${escapeHtml(round.name)}</div>
                ${format}
                ${songs}
            </div>
            <div class="bk-matches">
                ${round.matches.map((m, mi) => directMatchHTML(m, group, r, mi, isAdmin)).join('')}
            </div>
        </div>
    `;
}

// ---- Líneas que unen cada ronda + ajuste automático de tamaño ----
let bkScaleMode = 'auto'; // 'auto' o un número (0.4 - 1.5)
const BK_GAP = 18;        // debe coincidir con el gap del CSS (.bk-row / .bk-board)

function bkDraw(board) {
    const old = board.querySelector('svg.bk-lines');
    if (old) old.remove();

    const els = {};
    board.querySelectorAll('.bk-match[data-key]').forEach(e => { els[e.dataset.key] = e; });

    const pos = (el) => {
        let x = 0, y = 0, n = el;
        while (n && n !== board) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
        return { x, y, w: el.offsetWidth, h: el.offsetHeight };
    };

    let paths = '';
    Object.keys(els).forEach(key => {
        const t = els[key];
        const feed = (t.dataset.feed || '').split(',').filter(Boolean);
        if (!feed.length || t.classList.contains('bk-ghost')) return;
        const tp = pos(t);
        feed.forEach(fk => {
            const s = els[fk];
            if (!s || s.classList.contains('bk-ghost')) return;
            const sp = pos(s);
            const x1 = sp.x + sp.w, y1 = sp.y + sp.h / 2;
            const x2 = tp.x,        y2 = tp.y + tp.h / 2;
            const xm = x2 - BK_GAP / 2;
            const on = s.dataset.done === '1' ? ` class="on${s.querySelector('.win-in') ? ' new' : ''}"` : '';
            paths += `<path${on} pathLength="1" d="M${x1} ${y1} H${xm} V${y2} H${x2}"/>`;
        });
    });

    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'bk-lines');
    svg.setAttribute('width', board.offsetWidth);
    svg.setAttribute('height', board.offsetHeight);
    svg.innerHTML = paths;
    board.insertBefore(svg, board.firstChild);
}

function bkLayout(board) {
    if (!board) return;
    const scroll = board.parentElement;
    board.style.zoom = 1;
    if (!board.offsetWidth) return; // oculto: se reintenta cuando se muestre
    bkDraw(board);
    let s;
    if (bkScaleMode === 'auto') {
        s = Math.max(0.45, Math.min(1, (scroll.clientWidth - 28) / board.offsetWidth));
    } else {
        s = bkScaleMode;
    }
    board.style.zoom = s;
    board.dataset.scale = s;
    const wrap = board.closest('.bk-wrap');
    const pct = wrap && wrap.querySelector('.bk-pct');
    if (pct) pct.textContent = Math.round(s * 100) + '%';
}

function bkZoom(dir) {
    if (dir === 0) {
        bkScaleMode = 'auto';
    } else {
        const first = document.querySelector('.bk-board');
        const cur = first ? parseFloat(first.dataset.scale || 1) : 1;
        bkScaleMode = Math.max(0.4, Math.min(1.5, Math.round((cur + dir * 0.1) * 10) / 10));
    }
    document.querySelectorAll('.bk-board').forEach(bkLayout);
}

// Se activa solo: cada vez que aparece un bracket nuevo en pantalla (o cambia el ancho) lo acomoda
(function initBracketLayout() {
    if (window.__bkInit || typeof ResizeObserver === 'undefined') return;
    window.__bkInit = true;
    const ro = new ResizeObserver(entries => {
        entries.forEach(en => {
            const sc = en.target;
            const w = Math.round(en.contentRect.width);
            if (sc.dataset.w == w) return;
            sc.dataset.w = w;
            if (w > 0) bkLayout(sc.querySelector('.bk-board'));
        });
    });
    let raf = 0;
    const scan = () => {
        raf = 0;
        document.querySelectorAll('.bk-scroll:not([data-bk-watch])').forEach(sc => {
            sc.setAttribute('data-bk-watch', '1');
            ro.observe(sc);
        });
    };
    new MutationObserver(() => { if (!raf) raf = requestAnimationFrame(scan); })
        .observe(document.body, { childList: true, subtree: true });
    scan();
})();

function getOpenDirectRounds(evt) {
    const d = evt.direct;
    const out = [];
    if (!d) return out;
    const add = (rd) => {
        if (!rd) return;
        const open = rd.matches.some(m =>
            m.playerA && m.playerB && !isBye(m.playerA) && !isBye(m.playerB) && !matchOutcome(m));
        if (open) out.push({ label: rd.name, games: roundGames(rd), drawn: !!rd.song || d.legacy });
    };
    d.upper.forEach(add);
    d.lower.forEach(add);
    add(d.gf);
    add(d.gfReset);
    return out;
}

function directOpenRoundsHTML(evt) {
    const open = getOpenDirectRounds(evt);
    if (open.length === 0) return '';
    return `
        <div class="direct-open-grid">
            ${open.map(o => `
                <div class="direct-open">
                    <span class="direct-open-label">${escapeHtml(o.label)}${o.games.length > 1 ? ` · BO${o.games.length}` : ''} · ${o.drawn ? 'en juego' : 'siguiente'}</span>
                    ${!o.drawn ? '<span class="direct-open-song">🎲 Se sortea al terminar la ronda anterior</span>' : o.games.map((g, i) => `
                        <span class="direct-open-song">${o.games.length > 1 ? `${i + 1}.` : '🎵'} ${escapeHtml(g.song)}</span>
                        ${modeLineHTML(g.gameMode)}
                    `).join('')}
                </div>
            `).join('')}
        </div>
    `;
}

function renderDirectBracketHTML(evt, isAdmin) {
    const d = evt.direct;
    if (!d) return '';

    const usedModes = isAdmin ? directUsed(d, 'gameMode') : [];
    const canBo = isAdmin && !d.legacy;
    const row = (rounds, group) => {
        const layout = { ...directHeadLayout(rounds, isAdmin, canBo), modes: evt.gameModePool || [], usedModes };
        return rounds.map((rd, i) => directRoundHTML(rd, group, i, isAdmin, layout)).join('');
    };
    const upperHTML = row(d.upper, d.legacy ? 'PO' : 'U');
    const lowerHTML = d.hasLower ? row(d.lower, 'L') : '';
    const finalsHTML = d.gf ? row([d.gf], 'GF') + (d.gfReset ? row([d.gfReset], 'GR') : '') : '';

    return `
        <div class="direct-bracket-box">
            ${d.champion ? `
                <div class="text-center py-6 rounded-2xl bg-amber-500/10 border-2 border-amber-500 neon-gold max-w-md mx-auto">
                    <h2 class="text-3xl font-black text-amber-400 tracking-wider">🏆 GANADOR 🏆</h2>
                    <div class="flex items-center justify-center space-x-3 mt-3">
                        ${d.champion.isBot ? '<span class="text-3xl">🤖</span>' : `<img src="${escapeHtml(d.champion.avatar)}" class="w-12 h-12 rounded-full object-cover border-2 border-amber-400">`}
                        <span class="text-2xl font-bold text-white">${escapeHtml(d.champion.name)}</span>
                    </div>
                </div>
            ` : ''}

            <div class="bk-wrap">
                <div class="bk-toolbar">
                    <span>Tamaño</span>
                    <button type="button" onclick="bkZoom(-1)" title="Más pequeño">−</button>
                    <span class="bk-pct">100%</span>
                    <button type="button" onclick="bkZoom(1)" title="Más grande">+</button>
                    <button type="button" onclick="bkZoom(0)" title="Ajustar a la pantalla">Ajustar</button>
                </div>
                <div class="bk-scroll">
                    <div class="bk-board">
                        <div class="bk-main">
                            <div class="bk-label bk-label-up">⬆ ${d.hasLower ? 'Upper Bracket' : 'Bracket'}</div>
                            <div class="bk-row">${upperHTML}</div>
                            ${lowerHTML ? `
                                <div class="bk-label bk-label-low">⬇ Lower Bracket</div>
                                <div class="bk-row">${lowerHTML}</div>
                            ` : ''}
                        </div>
                        ${finalsHTML ? `<div class="bk-gf">${finalsHTML}</div>` : ''}
                    </div>
                </div>
            </div>

            ${finalsHTML ? `<p class="text-[11px] text-slate-500">Si gana el jugador del Lower Bracket la Gran Final, se juega una segunda Gran Final (reset), porque el del Upper aún no había perdido.</p>` : ''}
        </div>
    `;
}

// Panel del administrador / moderador
function renderDirectAdmin() {
    const box = document.getElementById('direct-active-admin');
    if (!box) return;
    const evt = state.activeEvent;
    if (!evt || evt.type !== 'DIRECT' || evt.status === 'SETUP' || !evt.direct) {
        box.classList.add('hidden');
        return;
    }
    box.classList.remove('hidden');
    const d = evt.direct;

    box.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-3 bg-wine-900/40 p-4 rounded-xl border border-wine-800">
            <div>
                <h4 class="text-lg font-bold text-white">${escapeHtml(evt.title)} - Play Off Directo</h4>
                <p class="text-xs text-slate-400">
                    ${d.hasLower ? 'Doble eliminación (con Lower Bracket)' : 'Eliminación simple'} · ${evt.participants.length} jugadores.
                    Elige con ✔️ al ganador de cada enfrentamiento.
                </p>
            </div>
            <div class="flex flex-wrap gap-2">
                <button onclick="undoTournamentStep()" class="px-3 py-1.5 bg-amber-950 hover:bg-amber-900 text-amber-300 rounded-lg text-xs font-bold border border-amber-800/60 flex items-center space-x-1">
                    <i class="ph-bold ph-arrow-u-up-left"></i> <span>Retroceder</span>
                </button>
                <button onclick="reshuffleDirectBracket()" class="px-3 py-1.5 bg-wine-800 hover:bg-wine-700 text-white rounded-lg text-xs font-bold border border-wine-700 flex items-center space-x-1">
                    <i class="ph-bold ph-shuffle"></i> <span>Mezclar inscritos</span>
                </button>
                ${d.champion ? `
                    <button onclick="finishAndSaveEvent()" class="px-4 py-1.5 bg-green-700 hover:bg-green-600 text-white rounded-lg text-xs font-bold shadow-lg">
                        💾 Finalizar y Guardar en Historial
                    </button>
                ` : ''}
                <button onclick="deleteActiveEvent()" class="px-3 py-1.5 bg-red-950/80 hover:bg-red-900 text-red-400 rounded-lg text-xs font-bold border border-red-800/60 transition-all flex items-center space-x-1" title="Eliminar torneo activo">
                    <i class="ph-bold ph-trash"></i> <span>Eliminar Torneo</span>
                </button>
            </div>
        </div>

        ${directOpenRoundsHTML(evt)}

        ${renderDirectBracketHTML(evt, true)}
    `;
}

// Vista de jugadores / visitantes
function renderDirectUserHTML(evt) {
    return `
        <div class="bg-wine-950/80 border border-wine-900 rounded-2xl p-6 shadow-2xl space-y-6">
            <div class="flex items-center justify-between border-b border-wine-900 pb-4">
                <div>
                    <span class="px-3 py-1 rounded-full bg-red-950 border border-red-800 text-red-400 text-xs font-bold uppercase tracking-wider animate-pulse">
                        🔴 En Vivo
                    </span>
                    <h3 class="text-2xl font-black text-white mt-2">${escapeHtml(evt.title)}</h3>
                    <p class="text-xs text-slate-400 mt-1">Play Off Directo · ${evt.direct && evt.direct.hasLower ? 'con Lower Bracket' : 'eliminación simple'}</p>
                </div>
            </div>

            ${directOpenRoundsHTML(evt)}

            ${renderDirectBracketHTML(evt, false)}
        </div>
    `;
}

// =====================================================================
//  FORMATO POR PUNTAJE (salas fijas + puntos por ronda + podio)
// =====================================================================
const SCORE_ROOM_MAX = 6;
let scoreViewRound = 0;
let scoreViewFor = null;
let scoreUiLoadedFor = null;

function fmtPts(n) {
    const v = Math.round((Number(n) || 0) * 100) / 100;
    return Number.isInteger(v) ? String(v) : String(v);
}

// Reparte a los inscritos en salas de máximo 6, lo más parejas posible (23 -> 6, 6, 6 y 5)
function buildScoreRooms(participants) {
    const ids = shuffleArray(participants).map(p => p.id);
    const N = ids.length;
    if (N === 0) return [];
    const roomCount = Math.ceil(N / SCORE_ROOM_MAX);
    const base = Math.floor(N / roomCount);
    const extra = N % roomCount;

    const rooms = [];
    let idx = 0;
    for (let i = 0; i < roomCount; i++) {
        const size = base + (i < extra ? 1 : 0);
        rooms.push({ name: `Sala ${i + 1}`, playerIds: ids.slice(idx, idx + size) });
        idx += size;
    }
    return rooms;
}

function newScoreRound(evt, number) {
    const used = (evt.scoreRounds || []).map(r => r.song);
    const usedModes = (evt.scoreRounds || []).map(r => r.gameMode).filter(Boolean);
    return { number, song: pickDirectSong(evt.songPool, used), gameMode: pickMode(evt, usedModes), songRollId: Date.now(), scores: {}, beat: {} };
}

// ===== MODO DEL TORNEO: puntos libres o Beat Up (posición + perfect) =====
const BEATUP_DEFAULTS = { posPoints: [6, 5, 4, 3, 2, 1] };
let scoreModeSelected = 'FREE';

function scoreMode(evt) {
    return evt && evt.mode === 'BEATUP' ? 'BEATUP' : 'FREE';
}

function beatConfig(evt) {
    const c = (evt && evt.beatConfig) || {};
    const pp = (Array.isArray(c.posPoints) && c.posPoints.length) ? c.posPoints : BEATUP_DEFAULTS.posPoints;
    return { posPoints: pp.map(v => Number(v) || 0) };
}

// Datos de un jugador en una ronda: posición, perfect y puntos resultantes
function scoreRoundData(evt, round, playerId) {
    if (scoreMode(evt) === 'BEATUP') {
        const b = (round && round.beat) ? round.beat[playerId] : undefined;
        const pos = (b && typeof b.pos === 'number') ? b.pos : null;
        const perfect = (b && typeof b.perfect === 'number') ? b.perfect : null;
        const cfg = beatConfig(evt);
        const posPts = pos ? (cfg.posPoints[pos - 1] || 0) : 0;
        const points = Math.round((posPts + (perfect || 0)) * 100) / 100; // el Perfect se suma tal cual
        return { pos, perfect, points, raw: undefined };
    }
    const v = (round && round.scores) ? round.scores[playerId] : undefined;
    return { pos: null, perfect: null, points: typeof v === 'number' ? v : 0, raw: v };
}

function scoreSongKey(evt, round) {
    return `${evt.id}|score|${round.number}|${round.songRollId || ''}|${round.song}`;
}

// Tabla de posiciones: suma de puntos de todas las rondas
function computeScoreStandings(evt) {
    const rounds = evt.scoreRounds || [];
    const beat = scoreMode(evt) === 'BEATUP';
    const roomOf = {};
    (evt.rooms || []).forEach(r => r.playerIds.forEach(id => { roomOf[id] = r.name; }));

    const rows = (evt.participants || []).map(p => {
        const detail = rounds.map(r => scoreRoundData(evt, r, p.id));
        const per = detail.map(d => d.points);
        const total = Math.round(per.reduce((a, b) => a + b, 0) * 100) / 100;
        const perfects = detail.reduce((a, d) => a + (d.perfect || 0), 0);
        return { player: p, per, detail, total, perfects, room: roomOf[p.id] || '-' };
    });

    // Desempate: (Beat Up) más Perfect en total, luego más puntos en las últimas rondas, luego alfabético
    rows.sort((a, b) => {
        if (b.total !== a.total) return b.total - a.total;
        if (beat && b.perfects !== a.perfects) return b.perfects - a.perfects;
        for (let i = a.per.length - 1; i >= 0; i--) {
            if (b.per[i] !== a.per[i]) return b.per[i] - a.per[i];
        }
        return String(a.player.name).localeCompare(String(b.player.name));
    });
    return rows;
}

function buildScoreWinners(evt) {
    return computeScoreStandings(evt).slice(0, 3).map((row, i) => ({
        id: row.player.id,
        name: row.player.name,
        avatar: row.player.avatar,
        isBot: !!row.player.isBot,
        points: row.total,
        place: i + 1
    }));
}

function scoreStandingsInner(evt) {
    const rows = computeScoreStandings(evt);
    const rounds = evt.scoreRounds || [];
    const beat = scoreMode(evt) === 'BEATUP';
    const medal = ['🥇', '🥈', '🥉'];

    return `
        <div class="flex items-center justify-between border-b border-wine-900 pb-2 mb-3">
            <h5 class="text-sm font-bold text-wine-300">Tabla de Posiciones${beat ? ' · Beat Up' : ''}</h5>
            <span class="text-[10px] text-slate-400">${rounds.length} ${rounds.length === 1 ? 'ronda' : 'rondas'}</span>
        </div>
        <div class="overflow-x-auto">
            <table class="w-full text-left text-xs text-slate-300">
                <thead class="text-wine-400 uppercase border-b border-wine-900/60">
                    <tr>
                        <th class="py-2 pr-2">Puesto</th>
                        <th class="py-2 pr-2">Jugador</th>
                        <th class="py-2 pr-2">Sala</th>
                        ${rounds.map(r => beat
                            ? `<th class="py-2 px-1 text-center whitespace-nowrap">Posición R${r.number}</th><th class="py-2 px-1 text-center whitespace-nowrap">Perfect R${r.number}</th>`
                            : `<th class="py-2 px-1 text-center">R${r.number}</th>`).join('')}
                        <th class="py-2 pl-2 text-center">Total</th>
                    </tr>
                </thead>
                <tbody class="divide-y divide-wine-900/40">
                    ${rows.map((row, idx) => `
                        <tr>
                            <td class="py-2 pr-2 font-bold text-wine-400">${idx < 3 && row.total > 0 ? medal[idx] : '#' + (idx + 1)}</td>
                            <td class="py-2 pr-2">
                                <div class="flex items-center space-x-2">
                                    ${row.player.isBot ? '🤖' : `<img src="${escapeHtml(row.player.avatar)}" class="w-5 h-5 rounded-full object-cover">`}
                                    <span class="font-bold text-white">${escapeHtml(row.player.name)}</span>
                                </div>
                            </td>
                            <td class="py-2 pr-2 text-slate-400">${escapeHtml(row.room)}</td>
                            ${row.detail.map(d => beat
                                ? `<td class="py-2 px-1 text-center text-slate-300">${d.pos ? d.pos + 'º' : '–'}</td><td class="py-2 px-1 text-center text-sky-300">${d.perfect !== null ? d.perfect : '–'}</td>`
                                : `<td class="py-2 px-1 text-center text-slate-300">${fmtPts(d.points)}</td>`).join('')}
                            <td class="py-2 pl-2 text-center font-extrabold text-amber-400">${fmtPts(row.total)}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
    `;
}

function scorePodiumHTML(winners) {
    if (!winners || winners.length === 0) return '';
    const order = [winners[1], winners[0], winners[2]].filter(Boolean);
    const cls = { 1: 'first', 2: 'second', 3: 'third' };
    const medal = { 1: '🥇', 2: '🥈', 3: '🥉' };

    return `
        <div class="score-podium-box" style="--tier-color:#f59e0b">
            <h4 class="direct-title text-center">🏆 Podio de Ganadores</h4>
            <div class="podium px-2 pt-8 pb-2">
                ${order.map(w => `
                    <div class="podium-card tilt ${cls[w.place]}">
                        <div class="podium-medal">${medal[w.place]}</div>
                        <div class="podium-avatar">
                            ${w.isBot ? '<span class="podium-bot">🤖</span>' : `<img src="${escapeHtml(w.avatar || '')}" onerror="this.src='https://i.imgur.com/6VBx3io.png'" alt="">`}
                        </div>
                        <span class="podium-name">${flagOf(w.id)}${escapeHtml(w.name)}</span>
                        <div class="podium-points">${fmtPts(w.points)}<small>PTS</small></div>
                    </div>
                `).join('')}
            </div>
        </div>
    `;
}

// Salas con sus jugadores. editable = campo de puntos junto a cada participante
function scoreBeatLegendHTML(evt) {
    const cfg = beatConfig(evt);
    const list = cfg.posPoints.map((v, i) => `${i + 1}º = ${fmtPts(v)}`).join(' · ');
    return `<p class="text-[11px] text-slate-400 mb-3">Puntos por posición: ${list}. Lo que escribas en <b class="text-sky-300">Perfect</b> se suma directo a la tabla (si pones 6, recibe 6 puntos). Si hay empate, gana quien tenga más Perfect.</p>`;
}

// Salas con sus jugadores. editable = campos junto a cada participante
function scoreRoomsHTML(evt, roundNumber, editable) {
    const beat = scoreMode(evt) === 'BEATUP';
    const byId = {};
    (evt.participants || []).forEach(p => { byId[p.id] = p; });
    const totals = {};
    computeScoreStandings(evt).forEach(r => { totals[r.player.id] = r.total; });
    const round = (evt.scoreRounds || [])[roundNumber - 1];
    const disabled = evt.status !== 'PLAYING';

    return `
        <div class="score-rooms">
            ${(evt.rooms || []).map((room, roomIdx) => {
                // posiciones repetidas dentro de la sala (se marcan en rojo)
                const posCount = {};
                if (beat) {
                    room.playerIds.forEach(id => {
                        const d = scoreRoundData(evt, round, id);
                        if (d.pos) posCount[d.pos] = (posCount[d.pos] || 0) + 1;
                    });
                }
                return `
                <div class="score-room">
                    <div class="score-room-head">
                        <span>${escapeHtml(room.name)}</span>
                        <small>${room.playerIds.length} jugadores</small>
                    </div>
                    ${room.playerIds.map(id => {
                        const p = byId[id];
                        if (!p) return '';
                        const d = scoreRoundData(evt, round, id);
                        const sid = escapeHtml(id);

                        let control;
                        if (!editable) {
                            control = beat
                                ? `<span class="score-pill">${d.pos ? d.pos + 'º' : '–'}</span><span class="score-pill score-pill-perf">${d.perfect !== null ? d.perfect + ' P' : '–'}</span>`
                                : `<span class="score-pill">${typeof d.raw === 'number' ? fmtPts(d.raw) : '–'}</span>`;
                        } else if (beat) {
                            control = `
                                <div class="score-inputs">
                                    <input type="number" min="1" max="${SCORE_ROOM_MAX}" step="1" inputmode="numeric"
                                           class="score-input score-input-sm ${d.pos && posCount[d.pos] > 1 ? 'score-dup' : ''}" placeholder="Pos" title="Posición en la sala"
                                           data-room="${roomIdx}" data-field="pos" data-pid="${sid}" data-round="${roundNumber}"
                                           value="${d.pos !== null ? d.pos : ''}" ${disabled ? 'disabled' : ''}
                                           onchange="setBeatUpValue(${roundNumber}, '${sid}', 'pos', this.value)">
                                    <input type="number" min="0" step="any" inputmode="decimal"
                                           class="score-input score-input-sm score-input-perf" placeholder="Perf" title="Puntos de Perfect: lo que escribas se suma directo al total"
                                           data-room="${roomIdx}" data-field="perfect" data-pid="${sid}" data-round="${roundNumber}"
                                           value="${d.perfect !== null ? d.perfect : ''}" ${disabled ? 'disabled' : ''}
                                           onchange="setBeatUpValue(${roundNumber}, '${sid}', 'perfect', this.value)">
                                </div>
                            `;
                        } else {
                            control = `
                                <input type="number" step="any" inputmode="decimal" class="score-input" placeholder="0"
                                       value="${typeof d.raw === 'number' ? d.raw : ''}" ${disabled ? 'disabled' : ''}
                                       onchange="setScorePoints(${roundNumber}, '${sid}', this.value)">
                            `;
                        }

                        return `
                            <div class="score-row">
                                <div class="flex items-center gap-2 min-w-0">
                                    ${p.isBot ? '<span class="text-base">🤖</span>' : `<img src="${escapeHtml(p.avatar)}" class="w-6 h-6 rounded-full object-cover flex-shrink-0">`}
                                    <span class="text-xs font-bold text-white truncate">${flagOf(p.id)}${escapeHtml(p.name)}</span>
                                </div>
                                <div class="flex items-center gap-2 flex-shrink-0">
                                    <span class="score-total" data-total="${sid}">Total: ${fmtPts(totals[id] || 0)}</span>
                                    ${control}
                                </div>
                            </div>
                        `;
                    }).join('')}
                </div>
            `;
            }).join('')}
        </div>
    `;
}

function scoreSongBannerHTML(evt, round, isAdmin) {
    if (!round) return '';
    return `
        <div class="bg-gradient-to-r from-wine-950 via-wine-900 to-wine-950 p-4 rounded-xl border-2 border-amber-500/80 shadow-lg flex flex-wrap items-center justify-between gap-3">
            <div class="flex items-center space-x-3">
                <div class="p-2.5 bg-amber-500/20 text-amber-400 rounded-lg text-xl border border-amber-500/40">🎵</div>
                <div>
                    <span class="text-xs font-extrabold uppercase text-amber-400 tracking-wider block">La canción de la ronda ${round.number} es:</span>
                    <span class="song-text text-lg font-black text-white">${escapeHtml(round.song)}</span>
                    ${modeLineHTML(round.gameMode, isAdmin ? { reroll: `rerollScoreMode(${round.number - 1})` } : {})}
                </div>
            </div>
            ${isAdmin ? `
                <button onclick="rerollScoreSong(${round.number - 1})" class="px-3 py-1.5 bg-amber-600 hover:bg-amber-500 text-white rounded-lg text-xs font-bold shadow-md flex items-center space-x-1">
                    <i class="ph-bold ph-shuffle"></i> <span>Re-sortear Canción</span>
                </button>
            ` : ''}
        </div>
    `;
}

// Monitor del administrador / moderador
function renderScoreAdmin() {
    const box = document.getElementById('score-active-admin');
    if (!box) return;
    const evt = state.activeEvent;
    if (!evt || evt.type !== 'SCORE' || evt.status === 'SETUP') {
        box.classList.add('hidden');
        return;
    }
    box.classList.remove('hidden');

    if (scoreViewFor !== evt.id) {
        scoreViewFor = evt.id;
        scoreViewRound = evt.currentRound;
    }
    if (!scoreViewRound || scoreViewRound > evt.scoreRounds.length) scoreViewRound = evt.currentRound;

    const finished = evt.status === 'FINISHED';
    const current = evt.scoreRounds[evt.currentRound - 1];

    box.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-3 bg-wine-900/40 p-4 rounded-xl border border-wine-800">
            <div>
                <h4 class="text-lg font-bold text-white">${escapeHtml(evt.title)} - Formato por Puntaje${scoreMode(evt) === 'BEATUP' ? ' (Beat Up)' : ''}</h4>
                <p class="text-xs text-slate-400">
                    Ronda ${evt.currentRound} de ${evt.totalRounds} · ${evt.rooms.length} salas · ${evt.participants.length} jugadores.
                    ${finished ? 'Torneo finalizado.' : (scoreMode(evt) === 'BEATUP' ? 'Modo Beat Up: escribe la posición y los Perfect de cada participante.' : 'Escribe los puntos junto a cada participante.')}
                </p>
            </div>
            <div class="flex flex-wrap gap-2">
                <button onclick="undoTournamentStep()" class="px-3 py-1.5 bg-amber-950 hover:bg-amber-900 text-amber-300 rounded-lg text-xs font-bold border border-amber-800/60 flex items-center space-x-1">
                    <i class="ph-bold ph-arrow-u-up-left"></i> <span>Retroceder</span>
                </button>
                ${!finished && evt.currentRound < evt.totalRounds ? `
                    <button onclick="nextScoreRound()" class="px-4 py-1.5 bg-green-700 hover:bg-green-600 text-white rounded-lg text-xs font-bold shadow-lg">
                        Siguiente Ronda ➔
                    </button>
                ` : ''}
                ${!finished ? `
                    <button onclick="giveScoreWinners()" class="px-4 py-1.5 bg-amber-600 hover:bg-amber-500 text-white rounded-lg text-xs font-bold shadow-lg">
                        🏆 Dar Ganadores
                    </button>
                ` : `
                    <button onclick="finishAndSaveEvent()" class="px-4 py-1.5 bg-green-700 hover:bg-green-600 text-white rounded-lg text-xs font-bold shadow-lg">
                        💾 Finalizar y Guardar en Historial
                    </button>
                `}
                <button onclick="deleteActiveEvent()" class="px-3 py-1.5 bg-red-950/80 hover:bg-red-900 text-red-400 rounded-lg text-xs font-bold border border-red-800/60 transition-all flex items-center space-x-1" title="Eliminar torneo activo">
                    <i class="ph-bold ph-trash"></i> <span>Eliminar Torneo</span>
                </button>
            </div>
        </div>

        ${finished ? scorePodiumHTML(evt.winners) : ''}

        ${scoreSongBannerHTML(evt, current, true)}

        <div class="score-round-tabs">
            ${evt.scoreRounds.map(r => `
                <button type="button" onclick="selectScoreRound(${r.number})" class="score-round-tab ${r.number === scoreViewRound ? 'active' : ''}">
                    Ronda ${r.number}
                </button>
            `).join('')}
        </div>

        <div>
            <h5 class="text-sm font-bold text-wine-300 mb-2">${scoreMode(evt) === 'BEATUP' ? 'Posición y Perfect' : 'Puntos'} de la Ronda ${scoreViewRound}</h5>
            ${scoreMode(evt) === 'BEATUP' ? scoreBeatLegendHTML(evt) : ''}
            ${scoreRoomsHTML(evt, scoreViewRound, true)}
        </div>

        <div id="score-standings-admin" class="bg-[#0c0c0e] border border-wine-900 rounded-xl p-4">
            ${scoreStandingsInner(evt)}
        </div>
    `;

    if (current) spinSongIfChanged('score-active-admin', scoreSongKey(evt, current), current.song);
}

// Vista de jugadores / visitantes
function renderScoreUserHTML(evt) {
    const finished = evt.status === 'FINISHED';
    const current = evt.scoreRounds[evt.currentRound - 1];

    return `
        <div class="bg-wine-950/80 border border-wine-900 rounded-2xl p-6 shadow-2xl space-y-6">
            <div class="flex items-center justify-between border-b border-wine-900 pb-4">
                <div>
                    <span class="px-3 py-1 rounded-full ${finished ? 'bg-green-950 border border-green-800 text-green-400' : 'bg-red-950 border border-red-800 text-red-400 animate-pulse'} text-xs font-bold uppercase tracking-wider">
                        ${finished ? '🏁 Finalizado' : '🔴 En Vivo'}
                    </span>
                    <h3 class="text-2xl font-black text-white mt-2">${escapeHtml(evt.title)}</h3>
                    <p class="text-xs text-slate-400 mt-1">Formato por puntaje · Ronda ${evt.currentRound} de ${evt.totalRounds}</p>
                </div>
            </div>

            ${finished ? scorePodiumHTML(evt.winners) : scoreSongBannerHTML(evt, current, false)}

            ${finished ? '' : `
                <div>
                    <h4 class="text-sm font-bold text-wine-300 uppercase tracking-wider mb-3">Salas - Ronda ${evt.currentRound}</h4>
                    ${scoreRoomsHTML(evt, evt.currentRound, false)}
                </div>
            `}

            <div class="bg-[#0c0c0e] border border-wine-900 rounded-xl p-4">
                ${scoreStandingsInner(evt)}
            </div>
        </div>
    `;
}

// Historial: podio + tabla final
function scoreHistoryHTML(evt) {
    return `
        ${scorePodiumHTML(evt.winners)}
        <div>
            <h4 class="text-xs font-bold text-wine-300 uppercase mb-2">Tabla de Posiciones Final</h4>
            <div class="bg-[#0c0c0e] border border-wine-900 rounded-xl p-4">
                ${scoreStandingsInner(evt)}
            </div>
        </div>
    `;
}

// ---------------------------------------------------------------------
//  ACCIONES
// ---------------------------------------------------------------------
async function startScoreEvent() {
    const titleEl = document.getElementById('score-title-input');
    const title = titleEl ? titleEl.value.trim() : '';
    if (!title) {
        alert('Por favor ingresa un nombre para el evento.');
        return;
    }
    const songPool = parseSongList((document.getElementById('score-song-list-input') || {}).value);

    if (!(await prepareNewEvent())) return;

    state.activeEvent = {
        id: 'evt-' + Date.now(),
        type: 'SCORE',
        title,
        status: 'SETUP',
        mode: scoreModeSelected,
        beatConfig: readBeatConfigFromForm(),
        participants: [],
        songPool,
        gameModePool: readModePool('score'),
        rooms: [],
        totalRounds: 3,
        currentRound: 0,
        scoreRounds: [],
        winners: null,
        // Campos del formato suizo (vacíos) para que el resto del código no falle
        maxSwissRounds: 0,
        swissRounds: [],
        leaderboard: [],
        playoffs: null,
        historyStates: []
    };

    scoreUiLoadedFor = state.activeEvent.id;
    scoreViewFor = null;
    saveState();
    refreshTournamentViews();
    alert(`Evento "${title}" creado. Ahora inscribe a los participantes.`);
}

function updateScoreSongs() {
    const evt = state.activeEvent;
    if (!evt || evt.type !== 'SCORE') {
        alert('No hay ningún torneo por puntaje activo.');
        return;
    }
    evt.songPool = parseSongList((document.getElementById('score-song-list-input') || {}).value);
    saveState();
    alert('¡Lista de canciones actualizada con éxito! Se usará en los próximos sorteos.');
}

function addScorePlayer() {
    const evt = state.activeEvent;
    if (!evt || evt.type !== 'SCORE' || evt.status !== 'SETUP') return;
    const select = document.getElementById('score-user-select');
    if (!select || !select.value) return;

    const user = state.users.find(u => String(u.id) === String(select.value));
    if (!user) return;

    const uname = user.nickname || user.name;
    if (evt.participants.some(p => p.name === uname)) {
        alert('El usuario ya está inscrito.');
        return;
    }

    evt.participants.push({
        id: `usr-${user.id}`,
        name: uname,
        avatar: user.avatar || 'https://i.imgur.com/6VBx3io.png',
        isBot: false
    });
    evt.rooms = []; // cambió la lista: hay que volver a generar las salas
    saveState();
    syncTournamentSetupUI();
}

function addScoreBot() {
    const evt = state.activeEvent;
    if (!evt || evt.type !== 'SCORE' || evt.status !== 'SETUP') return;
    const input = document.getElementById('score-bot-input');
    const name = (input && input.value.trim()) || `Bot_${evt.participants.length + 1}`;

    if (evt.participants.some(p => p.name === name)) {
        alert('Ya existe un participante o bot con ese nombre.');
        return;
    }

    evt.participants.push({
        id: `bot-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
        name,
        avatar: '🤖',
        isBot: true
    });
    if (input) input.value = '';
    evt.rooms = [];
    saveState();
    syncTournamentSetupUI();
}

function removeScoreParticipant(id) {
    const evt = state.activeEvent;
    if (!evt || evt.type !== 'SCORE' || evt.status !== 'SETUP') return;
    evt.participants = evt.participants.filter(p => String(p.id) !== String(id));
    evt.rooms = [];
    saveState();
    syncTournamentSetupUI();
}

function renderScoreParticipantsBadges() {
    const container = document.getElementById('score-participants-badges');
    const counter = document.getElementById('score-count');
    const evt = state.activeEvent;
    const list = (evt && evt.type === 'SCORE') ? evt.participants : [];
    if (counter) counter.textContent = list.length;
    if (!container) return;

    if (list.length === 0) {
        container.innerHTML = `<span class="text-xs text-slate-500 italic">No hay inscritos aún.</span>`;
        return;
    }

    container.innerHTML = list.map(p => `
        <span class="inline-flex items-center space-x-2 px-3 py-1 rounded-xl bg-wine-900 border border-wine-700 text-xs text-white">
            ${p.isBot ? '🤖' : `<img src="${escapeHtml(p.avatar)}" class="w-4 h-4 rounded-full object-cover">`}
            <span class="font-bold">${flagOf(p.id)}${escapeHtml(p.name)}</span>
            <button onclick="removeScoreParticipant('${p.id}')" class="text-slate-400 hover:text-red-400 ml-1">
                <i class="ph-bold ph-x"></i>
            </button>
        </span>
    `).join('');
}

function generateScoreRoomsAction() {
    const evt = state.activeEvent;
    if (!evt || evt.type !== 'SCORE' || evt.status !== 'SETUP') {
        alert('Primero crea un torneo por puntaje.');
        return;
    }
    if (evt.participants.length < 2) {
        alert('Se necesitan al menos 2 participantes.');
        return;
    }
    evt.rooms = buildScoreRooms(evt.participants);
    saveState();
    syncTournamentSetupUI();
}

function reshuffleScoreRooms() {
    const evt = state.activeEvent;
    if (!evt || evt.type !== 'SCORE' || evt.status !== 'SETUP') return;
    if (evt.participants.length < 2) return;
    evt.rooms = buildScoreRooms(evt.participants);
    saveState();
    syncTournamentSetupUI();
    showToast('Inscritos mezclados: salas nuevas generadas al azar.', 'success');
}

function setScoreRounds(value) {
    const evt = state.activeEvent;
    if (!evt || evt.type !== 'SCORE' || evt.status !== 'SETUP') return;
    const n = Math.max(1, Math.min(50, parseInt(value, 10) || 3));
    evt.totalRounds = n;
    const input = document.getElementById('score-rounds-input');
    if (input) input.value = n;
    saveState();
}

async function startScoreTournament() {
    let evt = state.activeEvent;
    if (!evt || evt.type !== 'SCORE' || evt.status !== 'SETUP') return;
    if (!evt.rooms || evt.rooms.length === 0) {
        alert('Primero genera las salas.');
        return;
    }

    const rounds = Math.max(1, Math.min(50, parseInt(evt.totalRounds, 10) || 3));
    const ok = await confirmDialog(
        `Se iniciará el torneo con ${evt.rooms.length} salas y ${rounds} rondas. Las salas se mantendrán iguales durante todo el torneo. ¿Comenzar?`,
        { confirmText: 'Comenzar torneo' }
    );
    if (!ok) return;

    evt = state.activeEvent;
    if (!evt || evt.type !== 'SCORE' || evt.status !== 'SETUP') return;

    saveHistoryState();
    evt.totalRounds = rounds;
    evt.status = 'PLAYING';
    evt.currentRound = 1;
    evt.scoreRounds = [newScoreRound(evt, 1)];
    evt.winners = null;
    scoreViewFor = evt.id;
    scoreViewRound = 1;

    saveState();
    refreshTournamentViews();
}

function nextScoreRound() {
    const evt = state.activeEvent;
    if (!evt || evt.type !== 'SCORE' || evt.status !== 'PLAYING') return;
    if (evt.currentRound >= evt.totalRounds) {
        alert('Estás en la última ronda. Usa "Dar Ganadores" para terminar el torneo.');
        return;
    }

    saveHistoryState();
    evt.currentRound += 1;
    evt.scoreRounds.push(newScoreRound(evt, evt.currentRound));
    scoreViewRound = evt.currentRound;

    saveState();
    refreshTournamentViews();
}

function rerollScoreSong(idx) {
    const evt = state.activeEvent;
    if (!evt || evt.type !== 'SCORE') return;
    const round = evt.scoreRounds[idx];
    if (!round) return;

    saveHistoryState();
    round.song = pickDirectSong(evt.songPool, [round.song]);
    round.songRollId = Date.now();
    saveState();
    refreshTournamentViews();
}

function selectScoreRound(n) {
    scoreViewRound = n;
    renderScoreAdmin();
}

// Guarda los puntos sin volver a dibujar los campos (así puedes seguir escribiendo con Tab)
function setScorePoints(roundNumber, playerId, value) {
    const evt = state.activeEvent;
    if (!evt || evt.type !== 'SCORE' || evt.status !== 'PLAYING') return;
    const round = evt.scoreRounds[roundNumber - 1];
    if (!round) return;
    if (!round.scores) round.scores = {};

    const raw = String(value).trim();
    const num = parseFloat(raw);
    if (raw === '' || isNaN(num)) delete round.scores[playerId];
    else round.scores[playerId] = Math.round(num * 100) / 100;

    saveState();
    refreshScoreLive();
}

// Beat Up: guarda la posición en la sala o la cantidad de Perfect de un jugador
function setBeatUpValue(roundNumber, playerId, field, value) {
    const evt = state.activeEvent;
    if (!evt || evt.type !== 'SCORE' || evt.status !== 'PLAYING' || scoreMode(evt) !== 'BEATUP') return;
    const round = evt.scoreRounds[roundNumber - 1];
    if (!round) return;
    if (!round.beat) round.beat = {};

    const entry = Object.assign({}, round.beat[playerId]);
    const raw = String(value).trim();
    let num = field === 'pos' ? parseInt(raw, 10) : parseFloat(raw);
    if (raw === '' || isNaN(num) || num < 0) {
        delete entry[field];
    } else {
        if (field === 'pos') num = Math.max(1, Math.min(SCORE_ROOM_MAX, num));
        else num = Math.round(num * 100) / 100;
        entry[field] = num;
    }
    if (Object.keys(entry).length === 0) delete round.beat[playerId];
    else round.beat[playerId] = entry;

    saveState();
    refreshScoreLive();
    markDuplicatePositions(roundNumber);

    // si el valor se ajustó (por ejemplo, posición 9 -> 6), se refleja en el campo
    const inputs = document.querySelectorAll('#score-active-admin input[data-field="' + field + '"]');
    Array.prototype.forEach.call(inputs, el => {
        if (el.dataset.pid === String(playerId) && String(el.dataset.round) === String(roundNumber)) {
            el.value = entry[field] !== undefined ? entry[field] : '';
        }
    });
}

// Marca en rojo las posiciones repetidas dentro de una misma sala
function markDuplicatePositions(roundNumber) {
    const evt = state.activeEvent;
    if (!evt || evt.type !== 'SCORE') return;
    const round = evt.scoreRounds[roundNumber - 1];
    (evt.rooms || []).forEach((room, ri) => {
        const count = {};
        room.playerIds.forEach(id => {
            const d = scoreRoundData(evt, round, id);
            if (d.pos) count[d.pos] = (count[d.pos] || 0) + 1;
        });
        const inputs = document.querySelectorAll('#score-active-admin input[data-field="pos"][data-room="' + ri + '"]');
        Array.prototype.forEach.call(inputs, el => {
            const d = scoreRoundData(evt, round, el.dataset.pid);
            el.classList.toggle('score-dup', !!(d.pos && count[d.pos] > 1));
        });
    });
}

// Actualiza la tabla y los totales sin volver a dibujar los campos (así puedes seguir escribiendo con Tab)
function refreshScoreLive() {
    const evt = state.activeEvent;
    if (!evt || evt.type !== 'SCORE') return;
    const st = document.getElementById('score-standings-admin');
    if (st) st.innerHTML = scoreStandingsInner(evt);
    const totals = {};
    computeScoreStandings(evt).forEach(r => { totals[r.player.id] = r.total; });
    document.querySelectorAll('#score-active-admin [data-total]').forEach(el => {
        el.textContent = 'Total: ' + fmtPts(totals[el.dataset.total] || 0);
    });
}

// ---- Selector de modo y configuración de puntos de Beat Up (formulario del admin)
function applyScoreModeUI(mode) {
    const free = document.getElementById('score-mode-free');
    const beat = document.getElementById('score-mode-beat');
    if (free) free.classList.toggle('active', mode !== 'BEATUP');
    if (beat) beat.classList.toggle('active', mode === 'BEATUP');
    const cfg = document.getElementById('score-beat-config');
    if (cfg) cfg.classList.toggle('hidden', mode !== 'BEATUP');
    const hint = document.getElementById('score-mode-hint');
    if (hint) {
        hint.textContent = mode === 'BEATUP'
            ? 'Beat Up: en cada ronda escribes la posición de cada jugador en su sala y los puntos de Perfect que le das (se suman directo al total). La tabla muestra POSICIÓN y PERFECT de cada ronda y el TOTAL.'
            : 'Puntos libres: escribes directamente los puntos de cada participante en cada ronda.';
    }
}

function setScoreMode(mode) {
    const evt = state.activeEvent;
    if (evt && evt.type === 'SCORE' && evt.status !== 'SETUP') {
        showToast('El modo no se puede cambiar cuando el torneo ya empezó.', 'warning');
        applyScoreModeUI(scoreMode(evt));
        return;
    }
    scoreModeSelected = mode === 'BEATUP' ? 'BEATUP' : 'FREE';
    if (evt && evt.type === 'SCORE') {
        evt.mode = scoreModeSelected;
        saveState();
    }
    applyScoreModeUI(scoreModeSelected);
}

function readBeatConfigFromForm() {
    const pp = [];
    for (let i = 1; i <= SCORE_ROOM_MAX; i++) {
        const el = document.getElementById('score-beat-pos-' + i);
        const v = parseFloat(el ? el.value : '');
        pp.push(isNaN(v) ? BEATUP_DEFAULTS.posPoints[i - 1] : v);
    }
    return { posPoints: pp };
}

function fillBeatConfigForm(cfg) {
    for (let i = 1; i <= SCORE_ROOM_MAX; i++) {
        const el = document.getElementById('score-beat-pos-' + i);
        if (el) el.value = cfg.posPoints[i - 1] !== undefined ? cfg.posPoints[i - 1] : '';
    }
}

// Se puede ajustar incluso con el torneo en marcha: la tabla se recalcula sola
function updateBeatConfig() {
    const evt = state.activeEvent;
    if (!evt || evt.type !== 'SCORE' || evt.status === 'FINISHED') return;
    evt.beatConfig = readBeatConfigFromForm();
    saveState();
    refreshScoreLive();
    if (evt.status === 'PLAYING') renderScoreAdmin();
}

async function giveScoreWinners() {
    let evt = state.activeEvent;
    if (!evt || evt.type !== 'SCORE' || evt.status !== 'PLAYING') return;

    const ok = await confirmDialog(
        'Se tomarán los 3 mejores de la tabla de posiciones y se mostrará el podio. Podrás deshacerlo con "Retroceder". ¿Dar ganadores?',
        { confirmText: 'Dar ganadores' }
    );
    if (!ok) return;

    evt = state.activeEvent;
    if (!evt || evt.type !== 'SCORE' || evt.status !== 'PLAYING') return;

    saveHistoryState();
    evt.winners = buildScoreWinners(evt);
    evt.status = 'FINISHED';
    saveState();
    refreshTournamentViews();
}

// ---------------------------------------------------------------------
//  INTERFAZ DE LA PESTAÑA
// ---------------------------------------------------------------------
function renderScoreRoomsPreview() {
    const evt = state.activeEvent;
    const grid = document.getElementById('score-rooms-grid');
    const input = document.getElementById('score-rounds-input');
    if (!evt || evt.type !== 'SCORE' || !grid) return;
    if (input) input.value = evt.totalRounds || 3;

    const byId = {};
    evt.participants.forEach(p => { byId[p.id] = p; });

    grid.innerHTML = evt.rooms.map(room => `
        <div class="score-room">
            <div class="score-room-head">
                <span>${escapeHtml(room.name)}</span>
                <small>${room.playerIds.length} jugadores</small>
            </div>
            ${room.playerIds.map(id => {
                const p = byId[id];
                if (!p) return '';
                return `
                    <div class="score-row">
                        <div class="flex items-center gap-2 min-w-0">
                            ${p.isBot ? '<span class="text-base">🤖</span>' : `<img src="${escapeHtml(p.avatar)}" class="w-6 h-6 rounded-full object-cover flex-shrink-0">`}
                            <span class="text-xs font-bold text-white truncate">${flagOf(p.id)}${escapeHtml(p.name)}</span>
                        </div>
                    </div>
                `;
            }).join('')}
        </div>
    `).join('');
}

function syncScoreUI() {
    const evt = state.activeEvent;
    const isScore = !!(evt && evt.type === 'SCORE');
    const setup = isScore && evt.status === 'SETUP';

    const reg = document.getElementById('score-registration-area');
    if (reg) {
        if (setup) {
            reg.classList.remove('hidden');
            renderScoreParticipantsBadges();
        } else {
            reg.classList.add('hidden');
        }
    }

    const preview = document.getElementById('score-rooms-preview');
    if (preview) {
        if (setup && evt.rooms && evt.rooms.length > 0) {
            preview.classList.remove('hidden');
            renderScoreRoomsPreview();
        } else {
            preview.classList.add('hidden');
        }
    }

    if (isScore && scoreUiLoadedFor !== evt.id) {
        scoreUiLoadedFor = evt.id;
        const ti = document.getElementById('score-title-input');
        if (ti && !ti.value) ti.value = evt.title;
        scoreModeSelected = scoreMode(evt);
        applyScoreModeUI(scoreModeSelected);
        fillBeatConfigForm(beatConfig(evt));
    }
}


// Avisa en cada pestaña cuando el torneo activo es de otro tipo

function tabForEvent(evt) {
    if (!evt) return 'swiss';
    if (evt.type === 'DIRECT') return 'direct';
    if (evt.type === 'SCORE') return 'score';
    return 'swiss';
}

// =====================================================================
//  EN VIVO: transmisión de un streamer (YouTube, Twitch, Facebook, TikTok, Kick u otra)
// =====================================================================
// Los datos se guardan en el servidor (/api/live) para que TODOS los vean.
// LIVE_PREFIX solo sirve para ocultar filas antiguas que la versión anterior guardaba como familias.
const LIVE_PREFIX = '__LIVE__';
state.live = null;
let liveRenderedSig = null;
let liveFormFor = null;
let liveSaving = false;

const LIVE_PLATFORMS = {
    youtube:   { label: 'YouTube',   icon: 'ph-youtube-logo',   color: '#ff0033' },
    twitch:    { label: 'Twitch',    icon: 'ph-twitch-logo',    color: '#9146ff' },
    facebook:  { label: 'Facebook',  icon: 'ph-facebook-logo',  color: '#1877f2' },
    tiktok:    { label: 'TikTok',    icon: 'ph-tiktok-logo',    color: '#fe2c55' },
    kick:      { label: 'Kick',      icon: 'ph-broadcast',      color: '#2fa30e' },
    instagram: { label: 'Instagram', icon: 'ph-instagram-logo', color: '#e1306c' },
    other:     { label: 'En vivo',   icon: 'ph-broadcast',      color: '#c92a52' }
};

function isLiveClanName(n) {
    return typeof n === 'string' && n.indexOf(LIVE_PREFIX) === 0;
}

function liveHostKey(host) {
    if (host === 'youtube.com' || host === 'youtu.be' || host === 'youtube-nocookie.com') return 'youtube';
    if (host === 'twitch.tv') return 'twitch';
    if (host === 'facebook.com' || host === 'fb.watch' || host === 'fb.com' || host === 'fb.gg') return 'facebook';
    if (host === 'tiktok.com' || host === 'vm.tiktok.com' || host === 'vt.tiktok.com') return 'tiktok';
    if (host === 'kick.com') return 'kick';
    if (host === 'instagram.com') return 'instagram';
    return 'other';
}

// Analiza el enlace: valida, detecta la plataforma y arma (si se puede) la vista previa incrustada
function parseStreamUrl(raw) {
    let text = String(raw || '').trim();
    if (!text) return { ok: false, error: 'Escribe el enlace de la transmisión.' };
    if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(text)) text = 'https://' + text;

    let u;
    try { u = new URL(text); } catch (e) { return { ok: false, error: 'El enlace no es válido.' }; }
    if (u.protocol !== 'https:' && u.protocol !== 'http:') {
        return { ok: false, error: 'El enlace debe empezar con http:// o https://' };
    }

    const host = u.hostname.toLowerCase().replace(/^(www|m|web|mbasic|mobile)\./, '');
    const key = liveHostKey(host);
    const base = LIVE_PLATFORMS[key];
    const platform = key === 'other'
        ? { key, label: host, icon: base.icon, color: base.color }
        : { key, label: base.label, icon: base.icon, color: base.color };

    const parts = u.pathname.split('/').filter(Boolean);
    const parentHost = (typeof location !== 'undefined' && location.hostname) ? location.hostname : '';
    let embed = null;
    let note = '';

    if (key === 'youtube') {
        const idRe = /^[A-Za-z0-9_-]{11}$/;
        let id = null;
        if (host === 'youtu.be' && parts[0] && idRe.test(parts[0])) id = parts[0];
        else if (u.searchParams.get('v') && idRe.test(u.searchParams.get('v'))) id = u.searchParams.get('v');
        else if ((parts[0] === 'live' || parts[0] === 'embed' || parts[0] === 'shorts') && parts[1] && idRe.test(parts[1])) id = parts[1];

        if (id) {
            embed = 'https://www.youtube.com/embed/' + id + '?autoplay=1&mute=1&playsinline=1&rel=0';
        } else if (parts[0] === 'channel' && /^UC[A-Za-z0-9_-]{22}$/.test(parts[1] || '')) {
            embed = 'https://www.youtube.com/embed/live_stream?channel=' + parts[1] + '&autoplay=1&mute=1&playsinline=1';
        } else {
            note = 'Con un enlace de canal tipo @nombre no se puede mostrar vista previa. Usa el enlace del directo (youtube.com/watch?v=...) para verla aquí.';
        }
    } else if (key === 'twitch') {
        const ch = parts[0];
        if (parentHost && ch && ch !== 'videos' && /^[A-Za-z0-9_]{3,25}$/.test(ch)) {
            embed = 'https://player.twitch.tv/?channel=' + ch + '&parent=' + encodeURIComponent(parentHost) + '&muted=true&autoplay=true';
        } else if (parentHost && ch === 'videos' && /^\d+$/.test(parts[1] || '')) {
            embed = 'https://player.twitch.tv/?video=' + parts[1] + '&parent=' + encodeURIComponent(parentHost) + '&muted=true&autoplay=true';
        }
    } else if (key === 'kick') {
        const ch = parts[0];
        if (ch && /^[A-Za-z0-9_-]{2,40}$/.test(ch)) {
            embed = 'https://player.kick.com/' + ch + '?autoplay=true&muted=true';
        }
    } else if (key === 'facebook') {
        const looksLikeVideo = host === 'fb.watch' || host === 'fb.gg' ||
            /\/(videos|watch|reel|reels|live)(\/|$)/i.test(u.pathname) || u.searchParams.has('v');
        if (looksLikeVideo) {
            embed = 'https://www.facebook.com/plugins/video.php?href=' + encodeURIComponent(u.href) + '&show_text=false&autoplay=true&mute=true';
        } else {
            note = 'Para ver la vista previa de Facebook usa el enlace directo del en vivo (facebook.com/.../videos/...). Con el enlace de la página solo se muestra un botón.';
        }
    } else if (key === 'tiktok') {
        const m = u.pathname.match(/\/video\/(\d+)/);
        if (m) embed = 'https://www.tiktok.com/embed/v2/' + m[1];
        else note = 'TikTok no permite ver sus transmisiones dentro de otras páginas: al tocar la tarjeta se abre el en vivo en TikTok.';
    } else if (key === 'instagram') {
        note = 'Instagram no permite ver sus transmisiones dentro de otras páginas: al tocar la tarjeta se abre el en vivo en Instagram.';
    }

    return { ok: true, url: u.href, host, platform, embed, note };
}

// ---------------------------------------------------------------------
//  Guardado compartido en el servidor (/api/live)
// ---------------------------------------------------------------------
function liveSignature(l) {
    return l ? `${l.on ? 1 : 0}|${l.ts}|${l.url}|${l.name}|${l.title}|${l.avatar}|${l.screen ? l.screen.id : ''}` : 'none';
}

// Datos para mostrarla: un enlace a otra plataforma o una ventana transmitida desde aquí (pantalla.js)
function liveInfo(l) {
    if (!l.screen) return parseStreamUrl(l.url);
    return { ok: true, screen: l.screen, platform: { key: 'screen', label: 'Desde la página', icon: 'ph-monitor-play', color: '#c92a52' } };
}

function applyLive(next) {
    const before = liveSignature(state.live);
    state.live = next && typeof next === 'object' ? next : null;
    if (liveSignature(state.live) !== before) onLiveChanged();
}

function onLiveChanged() {
    renderNavActions();
    renderLiveBanner();
    const v = document.getElementById('view-live');
    if (v && !v.classList.contains('hidden')) renderLiveView();
    renderLiveAdmin();
}

async function refreshLiveOnly() {
    try {
        const res = await fetch(`${API_BASE}/live`, { cache: 'no-store' });
        if (!res.ok) return;
        applyLive(await res.json());
    } catch (e) { /* sin conexión: se mantiene lo que había */ }
}

// Publica (data.on = true) o finaliza (data.on = false) la transmisión
async function persistLive(data) {
    try {
        const res = data.on
            ? await fetch(`${API_BASE}/live`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name: data.name, title: data.title, url: data.url, avatar: data.avatar })
            })
            : await fetch(`${API_BASE}/live`, { method: 'DELETE' });
        const body = await res.json().catch(() => null);
        if (!res.ok) {
            showToast((body && body.error) || `El servidor no aceptó guardar la transmisión (error ${res.status}).`, 'error');
            return false;
        }
        applyLive(body);
        return true;
    } catch (err) {
        console.error('Error guardando la transmisión:', err);
        showToast('No se pudo conectar con el servidor para guardar la transmisión.', 'error');
        return false;
    }
}

// ---------------------------------------------------------------------
//  Panel Admin: formulario
// ---------------------------------------------------------------------
function liveVal(id) {
    const el = document.getElementById(id);
    return el ? String(el.value || '').trim() : '';
}

function onLiveUrlInput() {
    const hint = document.getElementById('live-url-hint');
    if (!hint) return;
    const raw = liveVal('live-url-input');
    if (!raw) {
        hint.textContent = 'Pega el enlace del en vivo (YouTube, Twitch, Facebook, TikTok, Kick u otra página).';
        hint.className = 'text-[11px] text-slate-500';
        return;
    }
    const info = parseStreamUrl(raw);
    if (!info.ok) {
        hint.textContent = '⚠️ ' + info.error;
        hint.className = 'text-[11px] text-red-400';
    } else if (info.embed) {
        hint.textContent = `✔ ${info.platform.label}: se mostrará una vista previa dentro de la página y, al tocarla, abrirá el en vivo.`;
        hint.className = 'text-[11px] text-green-400';
    } else {
        hint.textContent = `ℹ️ ${info.platform.label}: ${info.note || 'esta plataforma no permite vista previa; se mostrará una tarjeta que abre el en vivo al tocarla.'}`;
        hint.className = 'text-[11px] text-amber-300';
    }
}

function renderLiveAdmin() {
    const status = document.getElementById('live-admin-status');
    if (!status) return;
    const live = state.live;
    renderCastPanel();

    if (live && live.on) {
        const info = liveInfo(live);
        status.innerHTML = `<span class="live-badge"><span class="live-badge-dot"></span> EN VIVO</span> <span class="text-slate-300">${escapeHtml(live.name)}${info.ok ? ' · ' + escapeHtml(info.platform.label) : ''}</span>`;
    } else {
        status.innerHTML = `<span class="text-slate-500">Sin transmisión activa</span>`;
    }

    // Rellena el formulario solo cuando cambian los datos guardados (así no se pisa lo que estás escribiendo)
    const sig = liveSignature(live);
    if (live && liveFormFor !== sig) {
        liveFormFor = sig;
        const set = (id, v) => { const el = document.getElementById(id); if (el) el.value = v || ''; };
        set('live-name-input', live.name);
        set('live-title-input', live.title);
        set('live-url-input', live.url);
        set('live-avatar-input', live.avatar);
        onLiveUrlInput();
    }

    const endBtn = document.getElementById('live-end-btn');
    if (endBtn) endBtn.classList.toggle('hidden', !(live && live.on));
}

async function saveLiveStream() {
    if (!isPrivilegedUser()) {
        showToast('Solo el administrador o un moderador puede publicar una transmisión.', 'warning');
        return;
    }
    if (liveSaving) return;

    const name = liveVal('live-name-input');
    const title = liveVal('live-title-input');
    const avatarRaw = liveVal('live-avatar-input');

    if (name.length < 2) { alert('Por favor escribe el nombre del streamer.'); return; }
    if (name.length > 60) { alert('El nombre del streamer es muy largo (máximo 60 caracteres).'); return; }
    if (title.length > 120) { alert('El título es muy largo (máximo 120 caracteres).'); return; }

    const info = parseStreamUrl(liveVal('live-url-input'));
    if (!info.ok) { alert(info.error); return; }

    let avatar = '';
    if (avatarRaw) {
        try {
            const au = new URL(/^https?:\/\//i.test(avatarRaw) ? avatarRaw : 'https://' + avatarRaw);
            if (au.protocol !== 'https:' && au.protocol !== 'http:') throw new Error('protocolo');
            avatar = au.href;
        } catch (e) {
            alert('El enlace de la foto del streamer no es válido.');
            return;
        }
    }

    liveSaving = true;
    showToast('Publicando la transmisión…', 'info');
    const ok = await persistLive({ on: true, name, title, url: info.url, avatar, ts: Date.now() });
    liveSaving = false;

    if (ok) {
        liveFormFor = liveSignature(state.live);
        renderLiveAdmin();
        alert('¡Transmisión publicada! Ya aparece en la pestaña "En vivo" para todos.');
    }
}

async function endLiveStream() {
    if (!isPrivilegedUser()) return;
    if (!state.live || !state.live.on) {
        alert('No hay ninguna transmisión activa.');
        return;
    }
    const ok = await confirmDialog('La transmisión dejará de mostrarse a los demás. Podrás volver a publicarla cuando quieras.', {
        title: 'Finalizar transmisión', confirmText: 'Finalizar', danger: true
    });
    if (!ok || !state.live) return;
    if (liveSaving) return;

    liveSaving = true;
    const done = await persistLive(Object.assign({}, state.live, { on: false, ts: Date.now() }));
    liveSaving = false;
    if (done) {
        renderLiveAdmin();
        alert('La transmisión fue finalizada correctamente.');
    }
}

// ---------------------------------------------------------------------
//  Vista pública "En vivo"
// ---------------------------------------------------------------------
function liveStageHTML(info) {
    const url = escapeHtml(info.url);
    if (info.embed) {
        return `
            <div class="live-frame">
                <iframe src="${escapeHtml(info.embed)}" title="Vista previa de la transmisión" loading="lazy"
                        allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen
                        referrerpolicy="strict-origin-when-cross-origin"></iframe>
                <a class="live-overlay" href="${url}" target="_blank" rel="noopener noreferrer" aria-label="Abrir el en vivo en ${escapeHtml(info.platform.label)}">
                    <span class="live-overlay-hint"><i class="ph-bold ph-arrow-square-out"></i> Ver en vivo en ${escapeHtml(info.platform.label)}</span>
                </a>
            </div>
        `;
    }
    return `
        <a class="live-fallback" href="${url}" target="_blank" rel="noopener noreferrer" style="--plat:${escapeHtml(info.platform.color)}">
            <span class="live-badge"><span class="live-badge-dot"></span> EN VIVO</span>
            <i class="ph-bold ${escapeHtml(info.platform.icon)}"></i>
            <strong>Toca para ver el en vivo en ${escapeHtml(info.platform.label)}</strong>
            <small>Se abrirá en una pestaña nueva</small>
        </a>
    `;
}

function renderLiveView(force) {
    const container = document.getElementById('live-view-container');
    if (!container) return;
    const live = state.live;
    const sig = liveSignature(live);
    if (!force && liveRenderedSig === sig && container.innerHTML) return; // sin cambios: no se recarga el reproductor
    liveRenderedSig = sig;

    stopWatching();
    if (!live || !live.on) {
        container.innerHTML = emptyStateHTML(
            'ph-broadcast',
            'No hay ninguna transmisión en vivo ahora',
            'Cuando haya un en vivo, aparecerá aquí con el nombre del streamer y una vista previa. Esta página se actualiza sola.',
            isPrivilegedUser()
                ? `<button onclick="navigateTo('view-admin')" class="mt-3 px-5 py-2.5 rounded-xl bg-wine-700 hover:bg-wine-600 text-white text-sm font-semibold inline-flex items-center space-x-2"><i class="ph-bold ph-gear"></i> <span>Configurar en el Panel Admin</span></button>`
                : ''
        );
        return;
    }

    const info = liveInfo(live);
    if (!info.ok) {
        container.innerHTML = emptyStateHTML('ph-warning', 'El enlace de la transmisión no es válido', 'Avisa a un administrador para que lo corrija.');
        return;
    }

    const avatar = live.avatar || 'https://i.imgur.com/6VBx3io.png';
    container.innerHTML = `
        <div class="live-wrap">
            <div class="live-head">
                <div class="live-avatar">
                    <img src="${escapeHtml(avatar)}" onerror="this.src='https://i.imgur.com/6VBx3io.png'" alt="">
                </div>
                <div class="min-w-0">
                    <div class="flex flex-wrap items-center gap-2">
                        <span class="live-badge"><span class="live-badge-dot"></span> EN VIVO</span>
                        <span class="live-platform" style="--plat:${escapeHtml(info.platform.color)}"><i class="ph-bold ${escapeHtml(info.platform.icon)}"></i> ${escapeHtml(info.platform.label)}</span>
                    </div>
                    <h3 class="live-name">${escapeHtml(live.name)}</h3>
                    ${live.title ? `<p class="live-title">${escapeHtml(live.title)}</p>` : ''}
                </div>
            </div>

            ${info.screen ? screenStageHTML() : liveStageHTML(info)}

            <div class="live-actions">
                ${info.screen ? `
                    <button type="button" class="live-btn-primary" onclick="fullScreen()">
                        <i class="ph-bold ph-corners-out"></i> <span>Pantalla completa</span>
                    </button>
                ` : `
                <a class="live-btn-primary" href="${escapeHtml(info.url)}" target="_blank" rel="noopener noreferrer">
                    <i class="ph-bold ph-arrow-square-out"></i> <span>Ver en vivo en ${escapeHtml(info.platform.label)}</span>
                </a>`}
                ${info.embed ? `
                    <button type="button" class="live-btn-secondary" onclick="toggleLiveInteractive(this)">
                        <i class="ph-bold ph-cursor-click"></i> <span>Controlar aquí</span>
                    </button>
                ` : ''}
                <button type="button" class="live-btn-secondary" onclick="copyLiveLink()">
                    <i class="ph-bold ph-copy"></i> <span>Copiar enlace</span>
                </button>
            </div>

            <p class="live-note">
                ${info.screen
                    ? (info.screen.audio ? 'El video empieza sin sonido: toca "Activar sonido" para escucharlo.' : 'Esta transmisión no lleva sonido.')
                    : info.embed
                    ? 'La vista previa va sin sonido. Toca el video para abrir el en vivo en la plataforma, o usa "Controlar aquí" para manejar el reproductor desde esta página. Si la vista previa no carga, usa el botón "Ver en vivo".'
                    : escapeHtml(info.note || 'Esta plataforma no permite vista previa dentro de otras páginas. Toca la tarjeta o el botón para abrir el en vivo.')}
            </p>
        </div>
    `;
    if (info.screen) watchScreen(info.screen);
}

function toggleLiveInteractive(btn) {
    const wrap = btn && btn.closest ? btn.closest('.live-wrap') : null;
    const frame = wrap ? wrap.querySelector('.live-frame') : null;
    if (!frame) return;
    const on = frame.classList.toggle('live-interactive');
    const label = btn.querySelector('span');
    if (label) label.textContent = on ? 'Volver a la vista previa' : 'Controlar aquí';
}

function copyLiveLink() {
    const url = state.live && (state.live.screen ? location.origin + VIEW_PATHS['view-live'] : state.live.url);
    if (!url) return;
    if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(
            () => showToast('Enlace copiado.', 'success'),
            () => showToast('No se pudo copiar el enlace.', 'error')
        );
    } else {
        showToast('Tu navegador no permite copiar automáticamente: ' + url, 'warning');
    }
}

// ---------------------------------------------------------------------
//  Botón de la barra de navegación y franja de la portada
// ---------------------------------------------------------------------
function liveNavButtonHTML() {
    const on = !!(state.live && state.live.on);
    return navLinkHTML('view-live', 'ph-broadcast', 'En vivo', on ? 'nav-live-on' : '');
}

function renderLiveBanner() {
    const banner = document.getElementById('stream-banner');
    const label = document.getElementById('stream-banner-text');
    if (!banner) return;
    const live = state.live;
    const on = !!(live && live.on);
    banner.classList.toggle('hidden', !on);
    if (on && label) {
        const info = liveInfo(live);
        label.textContent = `${live.name} está en vivo${info.ok && !info.screen ? ' en ' + info.platform.label : ''}`;
    }
}

// Versus de una ronda del suizo: cuadro compacto (A vs B) en varias columnas
function swissMatchesHTML(round, roundIdx, isAdmin) {
    const side = (p, m, idx, letter) => {
        const bye = !p || p.id === 'bot-bye';
        const isWin = !!p && !!m.winnerId && String(m.winnerId) === String(p.id);
        const cls = isWin ? 'sw-win' : (m.winnerId ? 'sw-lose' : '');
        const name = bye ? 'LIBRE' : p.name;
        const avatar = bye ? '' : (p.isBot
            ? '<span class="bk-bot">🤖</span>'
            : framedAvatar(frameOf(p.id), p.avatar || '', 30, `<img src="${escapeHtml(p.avatar || '')}" class="sw-av" alt="">`));
        return `
            <div class="sw-side sw-side-${letter.toLowerCase()} ${cls}" ${isWin ? `data-win="${roundIdx}-${idx}-${p.id}"` : ''}>
                <span class="sw-tag">${letter}</span>
                ${avatar}
                <span class="bk-name" title="${escapeHtml(name)}">${bye ? '' : flagOf(p.id)}${escapeHtml(name)}</span>
                ${isAdmin && !bye
                    ? `<button onclick="setMatchWinner(${roundIdx}, ${idx}, '${p.id}')" class="bk-pick sw-pick ${isWin ? 'on' : ''}" title="${isWin ? 'Quitar ganador' : 'Elegir ganador'}">✔</button>`
                    : (isWin ? '<span class="bk-tick">✔</span>' : '')}
            </div>`;
    };
    return `
        <div class="sw-grid">
            ${round.matches.map((m, idx) => `
                <div class="sw-match ${m.winnerId ? '' : 'sw-pending'}">
                    <span class="sw-num">${idx + 1}</span>
                    ${side(m.playerA, m, idx, 'A')}
                    <span class="sw-vs">VS</span>
                    ${side(m.playerB, m, idx, 'B')}
                </div>
            `).join('')}
        </div>`;
}

// Filas de la tabla de posiciones con puntos, victorias y derrotas editables (admin)
function swissEditRowsHTML(evt) {
    return evt.leaderboard.map((item, idx) => {
        const p = item.participant;
        const cell = (field, label) => `
            <td class="py-1 text-center">
                <input type="number" min="0" max="9999" step="1" value="${item[field]}" data-k="${p.id}:${field}"
                    aria-label="${label} de ${escapeHtml(p.name)}" class="sw-input sw-input-${field}"
                    onkeydown="if (event.key === 'Enter') this.blur()"
                    onchange="setSwissStanding('${p.id}', '${field}', this.value)">
            </td>`;
        return `
            <tr>
                <td class="py-1 font-bold text-wine-400">#${idx + 1}</td>
                <td class="py-1">
                    <div class="flex items-center space-x-2">
                        ${p.isBot ? '🤖' : `<img src="${escapeHtml(p.avatar)}" class="w-5 h-5 rounded-full object-cover">`}
                        <span class="font-bold text-white">${flagOf(p.id)}${escapeHtml(p.name)}</span>
                        ${evt.adjust && evt.adjust[p.id] ? `<button onclick="resetSwissStanding('${p.id}')" class="sw-reset" title="Quitar los cambios hechos a mano">Editado ↺</button>` : ''}
                    </div>
                </td>
                ${cell('points', 'Puntos')}${cell('wins', 'Victorias')}${cell('losses', 'Derrotas')}
            </tr>`;
    }).join('');
}

// Ecualizador que acompaña a la canción en juego
const EQ_HTML = '<span class="eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span>';

// Anima solo a los ganadores que se acaban de marcar (no a todos en cada redibujo)
const seenWins = {};
function markFreshWins(containerId) {
    const root = document.getElementById(containerId);
    const evt = state.activeEvent;
    if (!root || !evt) return;
    const prev = seenWins[containerId];
    const now = new Set();
    root.querySelectorAll('[data-win]').forEach(el => {
        now.add(el.dataset.win);
        if (prev && prev.id === evt.id && !prev.wins.has(el.dataset.win)) el.classList.add('win-in');
    });
    seenWins[containerId] = { id: evt.id, wins: now };
}

// Avance del suizo: rondas y versus ya resueltos
function swissProgressHTML(evt, round) {
    const done = round.matches.filter(m => m.winnerId).length;
    const total = round.matches.length;
    return `
        <div class="sw-progress">
            <div class="sw-rounds" role="img" aria-label="Ronda ${evt.currentRound} de ${evt.maxSwissRounds}">
                ${Array.from({ length: evt.maxSwissRounds }, (_, i) =>
                    `<span class="${i + 1 < evt.currentRound ? 'done' : (i + 1 === evt.currentRound ? 'now' : '')}" style="--p:${i + 1 === evt.currentRound ? done / total : 1}"></span>`).join('')}
            </div>
            <span class="sw-count">${done === total ? 'Todos los versus listos' : `${done} de ${total} versus listos`}</span>
        </div>`;
}

// Tabla de posiciones para los jugadores: en columnas, para verla completa
function swissRankingHTML(evt) {
    const list = evt.leaderboard;
    return `
        <ol class="rk" style="--rows:${Math.ceil(list.length / 2)}">
            ${list.map((item, i) => {
                const p = item.participant;
                return `
                    <li class="rk-row ${i < 3 && item.points > 0 ? 'rk-top' : ''}">
                        <span class="rk-pos">${i + 1}</span>
                        ${p.isBot ? '<span class="rk-av rk-bot">🤖</span>' : framedAvatar(frameOf(p.id), p.avatar, 30, `<img src="${escapeHtml(p.avatar)}" class="rk-av" alt="">`)}
                        <span class="rk-name" title="${escapeHtml(p.name)}">${flagOf(p.id)}${escapeHtml(p.name)}</span>
                        <span class="rk-wl">${item.wins}V ${item.losses}D</span>
                        <span class="rk-pts">${item.points}<small>pts</small></span>
                    </li>`;
            }).join('')}
        </ol>`;
}

// Tabla de posiciones del sistema suizo (se mantiene visible en PlayOffs y al finalizar)
function swissStandingsHTML(evt) {
    if (!evt || !evt.leaderboard || evt.leaderboard.length === 0) return '';

    const qualified = new Set();
    if (evt.playoffs && evt.playoffs.topCount) {
        (evt.playoffs.qualifiedIds || evt.leaderboard.slice(0, evt.playoffs.topCount).map(i => String(i.participant.id)))
            .forEach(id => qualified.add(id));
    }
    const roundsPlayed = (evt.swissRounds || []).length;

    return `
        <div class="bg-[#0c0c0e] border border-wine-900 rounded-xl p-4">
            <div class="flex items-center justify-between border-b border-wine-900 pb-2 mb-3">
                <h5 class="text-sm font-bold text-wine-300">Tabla de Posiciones Suizo</h5>
                <span class="text-[10px] text-slate-400">${roundsPlayed} ${roundsPlayed === 1 ? 'ronda jugada' : 'rondas jugadas'}</span>
            </div>
            <div class="overflow-x-auto">
                <table class="w-full text-left text-xs text-slate-300">
                    <thead class="text-wine-400 uppercase border-b border-wine-900/60">
                        <tr>
                            <th class="py-2">Puesto</th>
                            <th class="py-2">Jugador</th>
                            <th class="py-2 text-center">Puntos</th>
                            <th class="py-2 text-center">G / P</th>
                            <th class="py-2 text-right"></th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-wine-900/40">
                        ${evt.leaderboard.map((item, idx) => `
                            <tr>
                                <td class="py-2 font-bold text-wine-400">#${idx + 1}</td>
                                <td class="py-2">
                                    <div class="flex items-center space-x-2">
                                        ${item.participant.isBot ? '🤖' : `<img src="${escapeHtml(item.participant.avatar)}" class="w-5 h-5 rounded-full object-cover">`}
                                        <span class="font-bold text-white">${flagOf(item.participant.id)}${escapeHtml(item.participant.name)}</span>
                                    </div>
                                </td>
                                <td class="py-2 text-center font-extrabold text-amber-400">${item.points} pts</td>
                                <td class="py-2 text-center text-slate-400">${item.wins}V / ${item.losses}D</td>
                                <td class="py-2 text-right">
                                    ${qualified.has(String(item.participant.id)) ? '<span class="px-2 py-0.5 rounded-full bg-green-950 text-green-400 border border-green-800 text-[10px] font-bold">Clasificado</span>' : ''}
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        </div>
    `;
}

function renderTournamentAdmin() {
    // Play Off Directo y Formato por Puntaje tienen su propio monitor dentro de su pestaña
    const evtType = state.activeEvent ? state.activeEvent.type : null;
    const directBox = document.getElementById('direct-active-admin');
    const scoreBox = document.getElementById('score-active-admin');
    if (evtType !== 'DIRECT' && directBox) directBox.classList.add('hidden');
    if (evtType !== 'SCORE' && scoreBox) scoreBox.classList.add('hidden');

    if (evtType === 'DIRECT' || evtType === 'SCORE') {
        const swissActive = document.getElementById('active-tournament-admin');
        if (swissActive) swissActive.classList.add('hidden');
        if (evtType === 'DIRECT') { renderDirectAdmin(); markFreshWins('direct-active-admin'); }
        else renderScoreAdmin();
        maybeCelebrate(state.activeEvent);
        return;
    }

    const activeBox = document.getElementById('active-tournament-admin');
    const swissBox = document.getElementById('swiss-admin-container');

    if (!state.activeEvent || state.activeEvent.status === 'SETUP') {
        if (activeBox) activeBox.classList.add('hidden');
        return;
    }

    if (!activeBox || !swissBox) return;
    activeBox.classList.remove('hidden');

    if (state.activeEvent.status === 'SWISS') {
        const roundObj = state.activeEvent.swissRounds[state.activeEvent.currentRound - 1];
        if (!roundObj) return;

        swissBox.innerHTML = `
            <div class="flex items-center justify-between bg-wine-900/40 p-4 rounded-xl border border-wine-800">
                <div>
                    <h4 class="text-lg font-bold text-white">${escapeHtml(state.activeEvent.title)} - Ronda ${state.activeEvent.currentRound} de ${state.activeEvent.maxSwissRounds}</h4>
                    <p class="text-xs text-slate-400">Selecciona con ✔️ al ganador de cada enfrentamiento.</p>
                </div>
                <div class="flex flex-wrap justify-end gap-2">
                    <button onclick="undoTournamentStep()" class="px-3 py-1.5 bg-amber-950 hover:bg-amber-900 text-amber-300 rounded-lg text-xs font-bold border border-amber-800/60 flex items-center space-x-1">
                        <i class="ph-bold ph-arrow-u-up-left"></i> <span>Retroceder</span>
                    </button>
                    ${state.activeEvent.status === 'SWISS' ? `
                        <button onclick="reshuffleSwissRound()" class="px-3 py-1.5 bg-wine-800 hover:bg-wine-700 text-white rounded-lg text-xs font-bold border border-wine-700 flex items-center space-x-1" title="Nuevos versus para esta ronda, sin repetir rivales">
                            <i class="ph-bold ph-shuffle"></i> <span>Mezclar inscritos</span>
                        </button>
                    ` : ''}
                    <button onclick="addExtraSwissRound()" class="px-3 py-1.5 bg-wine-800 hover:bg-wine-700 text-white rounded-lg text-xs font-bold border border-wine-700">
                        + Ronda Extra
                    </button>
                    <button onclick="nextSwissRound()" class="px-4 py-1.5 bg-green-700 hover:bg-green-600 text-white rounded-lg text-xs font-bold shadow-lg">
                        Siguiente Ronda ➔
                    </button>
                    <button onclick="deleteActiveEvent()" class="px-3 py-1.5 bg-red-950/80 hover:bg-red-900 text-red-400 rounded-lg text-xs font-bold border border-red-800/60 transition-all flex items-center space-x-1" title="Eliminar torneo activo">
                        <i class="ph-bold ph-trash"></i> <span>Eliminar Torneo</span>
                    </button>
                </div>
            </div>

            ${roundObj && roundObj.currentSong ? `
                <div class="bg-gradient-to-r from-wine-950 via-wine-900 to-wine-950 p-4 rounded-xl border-2 border-amber-500/80 shadow-lg flex items-center justify-between">
                    <div class="flex items-center space-x-3">
                        <div class="p-2.5 bg-amber-500/20 text-amber-400 rounded-lg text-xl border border-amber-500/40">
                            ${EQ_HTML}
                        </div>
                        <div>
                            <span class="text-xs font-extrabold uppercase text-amber-400 tracking-wider block">La canción de esta ronda es:</span>
                            <span class="song-text text-lg font-black text-white">${escapeHtml(roundObj.currentSong)}</span>
                            ${modeLineHTML(roundObj.gameMode, { reroll: `reRollRoundMode(${state.activeEvent.currentRound - 1})` })}
                        </div>
                    </div>
                    <button onclick="reRollRoundSong(${state.activeEvent.currentRound - 1})" class="px-3 py-1.5 bg-amber-600 hover:bg-amber-500 text-white rounded-lg text-xs font-bold shadow-md flex items-center space-x-1">
                        <i class="ph-bold ph-shuffle"></i> <span>Re-sortear Canción</span>
                    </button>
                </div>
            ` : ''}

            ${swissProgressHTML(state.activeEvent, roundObj)}
            <div class="sw-layout">
            ${swissMatchesHTML(roundObj, state.activeEvent.currentRound - 1, true)}

            <div class="bg-[#0c0c0e] border border-wine-900 rounded-xl p-4">
                <div class="flex items-center justify-between border-b border-wine-900 pb-2 mb-3">
                    <h5 class="text-sm font-bold text-wine-300">Tabla de Posiciones Suizo</h5>
                    <button onclick="createPlayoffs()" class="px-4 py-1.5 bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs rounded-lg shadow-lg">
                        🏆 Crear PlayOffs
                    </button>
                </div>

                <p class="text-[11px] text-slate-500 mb-2">Escribe el total de puntos, victorias o derrotas para corregirlo. Cada casilla es independiente: cambiar victorias no cambia los puntos.</p>
                <div class="overflow-x-auto">
                <table class="w-full text-left text-xs text-slate-300">
                    <thead class="text-wine-400 uppercase border-b border-wine-900/60">
                        <tr>
                            <th class="py-2">Puesto</th>
                            <th class="py-2">Jugador</th>
                            <th class="py-2 text-center">Puntos</th>
                            <th class="py-2 text-center">Victorias</th>
                            <th class="py-2 text-center">Derrotas</th>
                        </tr>
                    </thead>
                    <tbody id="swiss-standings-body" class="divide-y divide-wine-900/40">
                        ${swissEditRowsHTML(state.activeEvent)}
                    </tbody>
                </table>
                </div>
            </div>
            </div>
        `;
        spinSongIfChanged('swiss-admin-container', songKeyFor(state.activeEvent, roundObj), roundObj.currentSong);
    }

    if (state.activeEvent.status === 'PLAYOFFS' || state.activeEvent.status === 'FINISHED') {
        const evt = state.activeEvent;

        swissBox.innerHTML = `
            <div class="flex items-center justify-between bg-wine-900/40 p-4 rounded-xl border border-wine-800">
                <div>
                    <h4 class="text-lg font-bold text-white">${escapeHtml(state.activeEvent.title)} - Fase de PlayOffs</h4>
                    <p class="text-xs text-slate-400">Selecciona al ganador de cada llave del bracket.</p>
                </div>
                <div class="flex space-x-2">
                    <button onclick="undoTournamentStep()" class="px-3 py-1.5 bg-amber-950 hover:bg-amber-900 text-amber-300 rounded-lg text-xs font-bold border border-amber-800/60 flex items-center space-x-1">
                        <i class="ph-bold ph-arrow-u-up-left"></i> <span>Retroceder</span>
                    </button>
                    ${evt.direct ? `
                        <button onclick="reshuffleDirectBracket()" class="px-3 py-1.5 bg-wine-800 hover:bg-wine-700 text-white rounded-lg text-xs font-bold border border-wine-700 flex items-center space-x-1">
                            <i class="ph-bold ph-shuffle"></i> <span>Mezclar clasificados</span>
                        </button>
                    ` : ''}
                    <button onclick="finishAndSaveEvent()" class="px-4 py-1.5 bg-green-700 hover:bg-green-600 text-white rounded-lg text-xs font-bold shadow-lg">
                        💾 Finalizar y Guardar en Historial
                    </button>
                    <button onclick="deleteActiveEvent()" class="px-3 py-1.5 bg-red-950/80 hover:bg-red-900 text-red-400 rounded-lg text-xs font-bold border border-red-800/60 transition-all flex items-center space-x-1" title="Eliminar torneo activo">
                        <i class="ph-bold ph-trash"></i> <span>Eliminar Torneo</span>
                    </button>
                </div>
            </div>

            ${directOpenRoundsHTML(evt)}

            ${renderPlayoffsBracketHTML(evt, true)}

            ${swissStandingsHTML(state.activeEvent)}
        `;
    }
    markFreshWins('swiss-admin-container');
    maybeCelebrate(state.activeEvent);
}

async function renderUserEventsView(skipFetch = false) {
    if (!skipFetch) await fetchActiveEventFromDB();
    renderEventLobby();
    const container = document.getElementById('user-events-view-container');
    if (!container) return;

    if (isViewOpen('view-events') && !linkEventId && state.activeEvent) linkEventId = state.activeEvent.id;
    if (linkEventId && (!state.activeEvent || state.activeEvent.id !== linkEventId)) {
        container.innerHTML = linkedEventHTML();
        return;
    }

    if (!state.activeEvent && visibleEvents().length > 0) {
        container.innerHTML = ''; // la lista de arriba permite elegir
        return;
    }

    if (state.activeEvent && state.activeEvent.status === 'SETUP') {
        container.innerHTML = `<div class="sec-bar">${copyLinkButton(state.activeEvent.id)}</div>`
            + emptyStateHTML('ph-hourglass', escapeHtml(state.activeEvent.title), 'Este torneo aún está en inscripción. Los versus aparecerán aquí cuando empiece, sin recargar la página.');
        return;
    }

    if (!state.activeEvent) {
        container.innerHTML = `
            <div class="bg-wine-950/60 border border-wine-900 rounded-2xl p-12 text-center space-y-4">
                <div class="w-16 h-16 rounded-2xl bg-wine-900/50 border border-wine-700/50 text-wine-400 flex items-center justify-center mx-auto">
                    <i class="ph-bold ph-calendar-x text-3xl"></i>
                </div>
                <h3 class="text-2xl font-bold text-white">Próximamente</h3>
                <p class="text-slate-400 text-sm max-w-md mx-auto">
                    No hay ningún evento o torneo en vivo en este momento. Estaremos informando en nuestras redes sociales oficiales.
                </p>
                <button onclick="navigateTo('view-tiers')" class="mt-2 px-5 py-2.5 rounded-xl bg-wine-700 hover:bg-wine-600 text-white text-sm font-semibold inline-flex items-center space-x-2">
                    <i class="ph-bold ph-ranking"></i> <span>Ver Tabla Tiers</span>
                </button>
            </div>
        `;
        return;
    }

    const evt = state.activeEvent;
    if (!isSwissEvent(evt)) eventSection = null;
    if (evt.type === 'DIRECT') {
        container.innerHTML = eventBarHTML(evt) + renderDirectUserHTML(evt);
        markFreshWins('user-events-view-container');
    maybeCelebrate(evt);
        return;
    }
    if (evt.type === 'SCORE') {
        container.innerHTML = eventBarHTML(evt) + renderScoreUserHTML(evt);
        const cur = evt.scoreRounds[evt.currentRound - 1];
        if (cur && evt.status === 'PLAYING') {
            spinSongIfChanged('user-events-view-container', scoreSongKey(evt, cur), cur.song);
        }
        markFreshWins('user-events-view-container');
    maybeCelebrate(evt);
        return;
    }
    if (eventSection) {
        container.innerHTML = `${eventBarHTML(evt)}
            <div class="bg-wine-950/80 border border-wine-900 rounded-2xl p-6 shadow-2xl space-y-6">
                <h3 class="text-2xl font-black text-white">${escapeHtml(evt.title)}</h3>
                ${swissSectionHTML(evt)}
            </div>`;
        markFreshWins('user-events-view-container');
        maybeCelebrate(evt);
        return;
    }
    const currentSwissRound = (evt.status === 'SWISS' && evt.swissRounds.length > 0) ? evt.swissRounds[evt.currentRound - 1] : null;

    container.innerHTML = eventBarHTML(evt) + `
        <div class="bg-wine-950/80 border border-wine-900 rounded-2xl p-6 shadow-2xl space-y-6">
            <div class="flex items-center justify-between border-b border-wine-900 pb-4">
                <div>
                    <span class="px-3 py-1 rounded-full bg-red-950 border border-red-800 text-red-400 text-xs font-bold uppercase tracking-wider animate-pulse">
                        🔴 En Vivo
                    </span>
                    <h3 class="text-2xl font-black text-white mt-2">${escapeHtml(evt.title)}</h3>
                </div>
            </div>

            ${currentSwissRound && currentSwissRound.currentSong ? `
                <div class="bg-gradient-to-r from-wine-950 via-wine-900 to-wine-950 p-5 rounded-2xl border-2 border-amber-500/80 shadow-2xl flex items-center space-x-4 animate-bounce-short">
                    <div class="w-12 h-12 rounded-xl bg-amber-500/20 border border-amber-500/50 text-amber-400 flex items-center justify-center text-2xl flex-shrink-0">
                        ${EQ_HTML}
                    </div>
                    <div>
                        <span class="text-xs font-black uppercase text-amber-400 tracking-widest block">La canción de esta ronda es:</span>
                        <h2 class="song-text text-xl sm:text-2xl font-black text-white drop-shadow">${escapeHtml(currentSwissRound.currentSong)}</h2>
                        ${modeLineHTML(currentSwissRound.gameMode)}
                    </div>
                </div>
            ` : ''}

            ${(evt.status === 'SWISS' && currentSwissRound) ? `
                <div class="sw-layout">
                    <div class="space-y-4">
                        <div class="sw-head">
                            <h4 class="text-sm font-bold text-wine-300 uppercase tracking-wider">Enfrentamientos - Ronda ${evt.currentRound} de ${evt.maxSwissRounds}</h4>
                            ${swissProgressHTML(evt, currentSwissRound)}
                        </div>
                        ${swissMatchesHTML(currentSwissRound, evt.currentRound - 1, false)}
                    </div>

                    <div>
                        <h4 class="text-sm font-bold text-wine-300 uppercase tracking-wider mb-4">Tabla de Posiciones</h4>
                        ${swissRankingHTML(evt)}
                    </div>
                </div>
            ` : ''}

            ${(evt.status === 'PLAYOFFS' || evt.status === 'FINISHED') ? `
                <div class="space-y-4">
                    <h4 class="text-sm font-bold text-wine-300 uppercase tracking-wider text-center">Fase Final - Llaves de PlayOffs</h4>
                    ${directOpenRoundsHTML(evt)}
                    ${renderPlayoffsBracketHTML(evt, false)}
                    ${swissStandingsHTML(evt)}
                </div>
            ` : ''}
        </div>
    `;
    if (currentSwissRound && currentSwissRound.currentSong) {
        spinSongIfChanged('user-events-view-container', songKeyFor(evt, currentSwissRound), currentSwissRound.currentSong);
    }
    markFreshWins('user-events-view-container');
    maybeCelebrate(evt);
}

// PlayOffs del suizo: mismo bracket que el Play Off Directo
function renderPlayoffsBracketHTML(evt, isAdmin = false) {
    if (!evt || !evt.playoffs) return '';
    if (!evt.playoffs.rounds) return renderDirectBracketHTML(evt, isAdmin);
    return renderDirectBracketHTML({ direct: legacyPlayoffsToBracket(evt.playoffs) }, isAdmin);
}

// Convierte el formato antiguo (playoffs.rounds) para dibujarlo con el bracket actual
function legacyPlayoffsToBracket(po) {
    const upper = po.rounds.map((rd, i) => ({
        round: i + 1,
        name: rd.roundName,
        song: rd.currentSong,
        gameMode: rd.gameMode,
        matches: rd.matches.map((m, mi) => ({
            ...m,
            playerB: m.playerB || BYE,
            srcA: i ? wSrc('PO', i, 2 * mi) : null,
            srcB: i && po.rounds[i - 1].matches[2 * mi + 1] ? wSrc('PO', i, 2 * mi + 1) : null
        }))
    }));
    // Las rondas que aún no se juegan se muestran "Por definir"
    while (upper.length && upper[upper.length - 1].matches.length > 1) {
        const r = upper.length;
        const prev = upper[r - 1].matches.length;
        const cnt = Math.ceil(prev / 2);
        upper.push({
            round: r + 1,
            name: cnt === 1 ? 'GRAN FINAL' : (cnt === 2 ? 'SEMIFINAL' : `Ronda ${r + 1}`),
            matches: Array.from({ length: cnt }, (_, i) => {
                const pair = 2 * i + 1 < prev;
                return newDirectMatch('', null, pair ? null : BYE, wSrc('PO', r, 2 * i), pair ? wSrc('PO', r, 2 * i + 1) : null);
            })
        });
    }
    return { legacy: true, hasLower: false, upper, lower: [], gf: null, champion: po.champion };
}

// Tarjeta de un torneo finalizado (Historial y link del torneo)
const historyCardHTML = (evt, idx) => `
    <div class="bg-wine-950/60 border border-wine-900 rounded-2xl p-6 space-y-4">
        <div class="flex items-center justify-between border-b border-wine-900 pb-3">
            <div class="flex flex-wrap items-center gap-2">
                <h3 class="text-xl font-bold text-white">${evt.id ? `<a href="${escapeHtml(eventPath(evt.id))}" data-ir="" class="hover:underline">${escapeHtml(evt.title)}</a>` : escapeHtml(evt.title)}</h3>
                <span class="text-xs px-3 py-1 rounded-full bg-green-950 text-green-400 border border-green-800">Finalizado</span>
                ${evt.type === 'DIRECT' ? `<span class="text-xs px-3 py-1 rounded-full bg-amber-950 text-amber-300 border border-amber-800/60">Play Off Directo${evt.hasLower ? ' · Lower Bracket' : ''}</span>` : ''}
                ${evt.type === 'SCORE' ? `<span class="text-xs px-3 py-1 rounded-full bg-amber-950 text-amber-300 border border-amber-800/60">Formato por Puntaje${evt.mode === 'BEATUP' ? ' · Beat Up' : ''} · ${(evt.scoreRounds || []).length} rondas</span>` : ''}
            </div>
            <div class="flex flex-wrap justify-end gap-2">
            ${evt.id ? copyLinkButton(evt.id) : ''}
            ${isPrivilegedUser() ? `<button onclick="deleteHistoryEvent(${idx})" class="px-3 py-1.5 bg-red-950/60 hover:bg-red-900/80 text-red-400 border border-red-800/60 rounded-xl text-xs font-semibold transition-all flex items-center space-x-1">
                <i class="ph-bold ph-trash"></i>
                <span>Eliminar Registro</span>
            </button>` : ''}
            </div>
        </div>

        ${evt.type === 'SCORE' ? scoreHistoryHTML(evt) : (evt.type === 'DIRECT' ? `
            <div>
                <h4 class="text-xs font-bold text-wine-300 uppercase mb-2">Bracket</h4>
                ${renderDirectBracketHTML(evt, false)}
            </div>
        ` : `
            <div>
                <h4 class="text-xs font-bold text-wine-300 uppercase mb-2">Tabla de Posiciones Final</h4>
                <div class="bg-[#0c0c0e] p-3 rounded-xl border border-wine-900">
                    <div class="flex flex-wrap gap-4 text-xs">
                        ${(evt.leaderboard || []).map((item, pIdx) => `
                            <span class="text-slate-300">
                                <b class="text-amber-400">#${pIdx + 1}</b> ${flagOf(item.participant.id)}${escapeHtml(item.participant.name)} (${item.points} pts)
                            </span>
                        `).join(' • ')}
                    </div>
                </div>
            </div>

            <div>
                <h4 class="text-xs font-bold text-wine-300 uppercase mb-2">PlayOffs Bracket</h4>
                ${renderPlayoffsBracketHTML(evt, false)}
            </div>
        `)}
    </div>
`;

// Si un registro está dañado, se muestra un aviso en su lugar y los demás siguen viéndose
function safeHistoryCard(evt, idx) {
    try {
        return historyCardHTML(evt, idx);
    } catch (err) {
        console.error('No se pudo mostrar un torneo del historial:', evt, err);
        return `<div class="bg-wine-950/60 border border-wine-900 rounded-2xl p-6"><b>${escapeHtml(evt && evt.title)}</b><p class="ev-info">No se pudo mostrar el detalle de este torneo.</p></div>`;
    }
}

function renderEventHistory() {
    const container = document.getElementById('history-events-container');
    if (!container) return;

    if (state.eventHistory.length === 0) {
        container.innerHTML = emptyStateHTML('ph-clock-counter-clockwise', 'Historial vacío', 'Cuando finalices un torneo, aparecerá aquí con su tabla de posiciones y su bracket.');
        return;
    }

    container.innerHTML = state.eventHistory.map(safeHistoryCard).join('');
}

// FUNCIONES DE USUARIOS Y PERFILES
async function handleRegister(e) {
    e.preventDefault();
    const nickname = document.getElementById('reg-nickname')?.value.trim();
    const password = document.getElementById('reg-password')?.value;
    const genero = document.getElementById('reg-genero')?.value || 'Otros';
    const country = document.getElementById('reg-country')?.value || '';

    if (!nickname || !password) {
        alert("Por favor completa todos los campos.");
        return;
    }

    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ nickname, password, genero, country })
        });

        if (response.ok) {
            const newUser = await response.json();
            alert("¡Usuario registrado exitosamente!");
            state.currentUser = {
                id: newUser.id,
                nickname: newUser.nickname || nickname,
                nombres: newUser.nombres || nickname,
                modo: ['NORMAL'],
                familia: state.clans[0] || 'Sin Familia / Ninguno',
                avatar: newUser.avatar || 'https://i.imgur.com/6VBx3io.png',
                genero: newUser.genero || genero,
                role: normalizeRole(newUser.role),
                token: newUser.token
            };
            saveState();
            await fetchUsers();
            navigateTo('view-profile-edit');
        } else {
            const errData = await response.json().catch(() => ({}));
            alert("Error al registrar: " + (errData.error || `Código ${response.status}`));
        }
    } catch (error) {
        console.error("Error al conectar con la API:", error);
        alert("No se pudo conectar con el servidor backend. Intenta nuevamente.");
    }
}

async function handleLogin(e) {
    e.preventDefault();
    const nickname = document.getElementById('login-nickname')?.value.trim();
    const password = document.getElementById('login-password')?.value;

    if (!nickname || !password) {
        alert("Usuario / contraseña incorrecto");
        return;
    }

    let data = null;
    let response;
    try {
        response = await fetch(`${API_BASE}/users/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ nickname, password })
        });
        data = await response.json().catch(() => null);
    } catch (err) {
        console.error("Error al conectar con la API:", err);
        alert("No se pudo conectar con el servidor. Intenta nuevamente.");
        return;
    }

    if (!response.ok || !data || !data.user || !data.token) {
        alert((data && data.error) || "Usuario / contraseña incorrecto");
        return;
    }

    const foundUser = data.user;
    const isMainAdmin = normalizeRole(foundUser.role) === 'ADMIN' && Number(foundUser.id) === 0;

    let parseModo = ['NORMAL'];
    try {
        if (isMainAdmin) parseModo = ['ALL MODES'];
        else if (foundUser.modo) {
            parseModo = foundUser.modo.startsWith('[') ? JSON.parse(foundUser.modo) : [foundUser.modo];
        }
    } catch (err) {
        parseModo = [foundUser.modo || 'NORMAL'];
    }

    state.currentUser = {
        id: foundUser.id,
        nickname: foundUser.nickname || nickname,
        nombres: foundUser.nombres || foundUser.nickname || nickname,
        modo: parseModo,
        familia: isMainAdmin ? 'Audition HQ' : (foundUser.familia || state.clans[0] || 'Sin Familia / Ninguno'),
        avatar: foundUser.avatar || 'https://i.imgur.com/6VBx3io.png',
        genero: foundUser.genero || 'Otros',
        role: normalizeRole(foundUser.role),
        token: data.token
    };
    saveState();

    if (isMainAdmin) {
        alert("Sesión iniciada como Administrador.");
        afterLogin('view-admin');
        return;
    }

    await fetchUsers();
    alert(`¡Bienvenido de nuevo, ${state.currentUser.nickname}!${currentRoleKey() === 'MODERATOR' ? ' Sesión de Moderador: tienes acceso a Control de Torneos y Panel Admin.' : ''}`);
    afterLogin('view-home');
}

function handleLogout() {
    if (cast.stream) stopCast();
    castReady = null;
    if (typeof lockUsersPanel === 'function' && usersPanelKey) lockUsersPanel();
    state.currentUser = null;
    saveState();
    alert("Has cerrado sesión.");
    navigateTo('view-home');
}

async function deleteMyAccount() {
    if (!state.currentUser || !state.currentUser.id) return;

    const confirmacion = await confirmDialog("¿Estás seguro de que deseas eliminar tu cuenta? Esta acción borra permanentemente todos tus datos y puntos.", { danger: true, confirmText: 'Eliminar mi cuenta' });
    if (!confirmacion) return;

    try {
        const response = await fetch(`${API_URL}/${state.currentUser.id}`, {
            method: 'DELETE'
        });

        if (response.ok) {
            alert("Tu cuenta ha sido eliminada correctamente.");
            handleLogout();
        } else {
            alert("No se pudo eliminar la cuenta.");
        }
    } catch (error) {
        console.error("Error al eliminar cuenta:", error);
        alert("Ocurrió un error al conectar con el servidor.");
    }
}

async function deleteUserByAdmin(userId, username) {
    if (!await confirmDialog(`¿Estás seguro de que deseas eliminar permanentemente a "${username}"?`, { danger: true, confirmText: 'Eliminar usuario' })) return;

    try {
        const response = await fetch(`${API_URL}/${userId}`, {
            method: 'DELETE'
        });

        if (response.ok) {
            alert(`Usuario ${username} eliminado con éxito.`);
            await fetchUsers();
            renderAdminUserTable();
            renderPublicTiers();
        } else {
            alert("No se pudo eliminar el usuario.");
        }
    } catch (err) {
        console.error("Error al eliminar usuario por Admin:", err);
    }
}

async function updateUserRole(userId, newRole) {
    try {
        const response = await fetch(`${API_BASE}/users/${userId}/role`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ role: newRole })
        });

        if (!response.ok) {
            alert(`No se pudo actualizar el rol (error ${response.status}).`);
            await fetchUsers();
            renderAdminUserTable();
            return;
        }

        let updated = {};
        try { updated = await response.json(); } catch (e) { updated = {}; }

        const known = state.users.find(u => String(u.id) === String(userId));
        const username = (updated && (updated.nickname || updated.name)) || (known && (known.nickname || known.name));

        if (username) {
            if (!state.assignments[username]) {
                state.assignments[username] = { tagIds: [] };
            }
            const tagIds = state.assignments[username].tagIds;
            if (newRole === 'MODERATOR' && !tagIds.includes('tag-mod')) {
                tagIds.push('tag-mod');
            } else if (newRole === 'USER') {
                state.assignments[username].tagIds = tagIds.filter(id => id !== 'tag-mod');
            }
        }

        saveState();
        await fetchUsers();
        renderAdminUserTable();
        renderPublicTiers();

        // Comprueba que el servidor realmente guardó el rol
        const after = state.users.find(u => String(u.id) === String(userId));
        const savedRole = after ? normalizeRole(after.role) : null;
        if (savedRole !== normalizeRole(newRole)) {
            showToast(`El servidor NO guardó el rol: ese usuario sigue como "${savedRole || 'desconocido'}". Revisa la ruta PUT /api/users/:id/role de tu backend (debe guardar el campo role y devolverlo en GET /api/users).`, 'error');
        } else {
            alert(`Rol actualizado a ${newRole === 'MODERATOR' ? 'Moderador' : 'Usuario'} para ${username || 'el usuario'}. En su sesión se activa solo en unos segundos.`);
        }
    } catch (err) {
        console.error("Error al actualizar rol:", err);
        alert('No se pudo conectar con el servidor para actualizar el rol.');
    }
}

function toggleModeDropdown() {
    const menu = document.getElementById('mode-dropdown-menu');
    if (menu) menu.classList.toggle('hidden');
}

function handleModeCheckboxChange(cb) {
    const allCb = document.getElementById('cb-all-modes');
    if (allCb) allCb.checked = false;
    updateModeBtnText();
}

function handleAllModesToggle(allCb) {
    const checkboxes = document.querySelectorAll('.mode-cb');
    checkboxes.forEach(cb => {
        cb.checked = allCb.checked;
    });
    updateModeBtnText();
}

function updateModeBtnText() {
    const btnText = document.getElementById('mode-btn-text');
    const allCb = document.getElementById('cb-all-modes');
    const selected = Array.from(document.querySelectorAll('.mode-cb:checked')).map(cb => cb.value);

    if (!btnText) return;
    if (allCb && allCb.checked) {
        btnText.textContent = "ALL MODES";
    } else if (selected.length === 0) {
        btnText.textContent = "Seleccionar modos...";
    } else {
        btnText.textContent = selected.join(', ');
    }
}

function getSelectedModes() {
    const allCb = document.getElementById('cb-all-modes');
    if (allCb && allCb.checked) return ['ALL MODES'];
    const selected = Array.from(document.querySelectorAll('.mode-cb:checked')).map(cb => cb.value);
    return selected.length > 0 ? selected : ['NORMAL'];
}

// ---------------------------------------------------------------------
//  PORTADA DEL PERFIL: enlace a una imagen o GIF
// ---------------------------------------------------------------------
// Convierte enlaces de página de Giphy e Imgur en el enlace directo de la imagen
function normalizeCoverUrl(value) {
    const url = String(value || '').trim();
    const giphy = url.match(/^https?:\/\/(?:www\.)?giphy\.com\/(?:gifs|stickers|embed)\/(?:[^/?#]*-)?([A-Za-z0-9]+)(?:[/?#]|$)/i);
    if (giphy) return `https://media.giphy.com/media/${giphy[1]}/giphy.gif`;
    const imgur = url.match(/^https?:\/\/(?:www\.|m\.)?imgur\.com\/([A-Za-z0-9]{5,8})(?:[?#]|$)/i);
    if (imgur) return `https://i.imgur.com/${imgur[1]}.gif`;
    return url.replace(/^http:\/\//i, 'https://');
}

// Portada como fondo. El enlace se codifica para que no pueda salirse del estilo.
function coverHTML(url, cls) {
    if (!url || !/^https:\/\//i.test(url)) return '';
    const safe = url.replace(/["'()\\\s<>&]/g, c => (c === '&' ? '&amp;' : '%' + c.charCodeAt(0).toString(16).padStart(2, '0')));
    return `<div class="cover ${cls}"><div class="cover-img" style="background-image:url('${safe}')"></div><div class="cover-fade"></div></div>`;
}

let coverCheck = 0;
function previewCover() {
    const input = document.getElementById('prof-cover');
    const box = document.getElementById('cover-preview');
    const note = document.getElementById('cover-note');
    const url = normalizeCoverUrl(input.value);
    const check = ++coverCheck;
    const help = 'Pega el enlace directo de una imagen o GIF. También sirven los enlaces de Giphy e Imgur.';
    const show = (html, text, bad = false) => {
        if (check !== coverCheck) return;
        box.innerHTML = html;
        note.textContent = text;
        note.classList.toggle('bad', bad);
    };
    document.getElementById('cover-clear').classList.toggle('hidden', !input.value.trim());
    if (!url) return show('<span>Sin portada</span>', help);
    show('<span>Cargando...</span>', help);
    const img = new Image();
    img.onload = () => show(coverHTML(url, 'cover-edit'), 'Así se verá. Si es un GIF, se mueve.');
    img.onerror = () => show('<span>No se pudo cargar</span>', 'Ese enlace no abre una imagen. Haz clic derecho sobre la imagen o GIF, elige "Copiar dirección de imagen" y pégala aquí.', true);
    img.src = url;
}

function clearCover() {
    document.getElementById('prof-cover').value = '';
    previewCover();
}

async function handleSaveProfile(e) {
    e.preventDefault();
    if (!state.currentUser) return;

    const nombres = document.getElementById('prof-nombres').value;
    const modo = getSelectedModes();
    const familia = document.getElementById('prof-familia').value;
    const avatar = document.getElementById('prof-avatar').value.trim() || 'https://i.imgur.com/6VBx3io.png';
    const genero = document.getElementById('prof-genero').value;

    const newPassword = document.getElementById('prof-new-password')?.value;
    const confirmPassword = document.getElementById('prof-confirm-password')?.value;

    const cover = normalizeCoverUrl(document.getElementById('prof-cover').value);
    const country = document.getElementById('prof-country').value;
    let updateData = { nombres, modo, familia, avatar, genero };
    // Si los datos guardados no llegaron a cargar, la portada y el país no se tocan (podrían borrarse)
    const formReady = profileExtrasLoaded;
    if (formReady || cover) updateData.cover = cover;
    if (formReady || country) updateData.country = country;

    if (newPassword || confirmPassword) {
        if (newPassword !== confirmPassword) {
            alert("⚠️ Las contraseñas ingresadas no coinciden.");
            return;
        }
        if (newPassword.length < 4) {
            alert("⚠️ La contraseña debe tener al menos 4 caracteres.");
            return;
        }
        updateData.password = newPassword;
    }

    state.currentUser.nombres = nombres;
    state.currentUser.modo = modo;
    state.currentUser.familia = familia;
    state.currentUser.avatar = avatar;
    state.currentUser.genero = genero;

    saveState();

    if (state.currentUser.id) {
        try {
            const response = await fetch(`${API_URL}/${state.currentUser.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(updateData)
            });

            if (response.ok) {
                await fetchUsers();
                renderPublicTiers();
                
                if (document.getElementById('prof-new-password')) document.getElementById('prof-new-password').value = '';
                if (document.getElementById('prof-confirm-password')) document.getElementById('prof-confirm-password').value = '';
                
                const saved = state.users.find(u => String(u.id) === String(state.currentUser.id));
                const pending = saved && ['cover', 'country'].some(k => updateData[k] !== undefined && (saved[k] || '') !== updateData[k]);
                alert(pending
                    ? "Tu perfil se guardó, pero el servidor aún no acepta la portada o el país. Inténtalo de nuevo en unos minutos."
                    : "¡Perfil actualizado correctamente!");
                navigateTo('view-profile-card');
            } else {
                const data = await response.json().catch(() => ({}));
                alert(data.error || "Ocurrió un error al guardar los cambios.");
            }
        } catch (err) {
            console.error("Error al sincronizar perfil con backend:", err);
            alert("Error al conectar con el servidor.");
        }
    }
}

let profileExtrasLoaded = false; // la portada y el país del formulario ya son los guardados

// Portada y país vienen de la lista de usuarios, que puede tardar si se entra directo por el link
function fillProfileExtras() {
    const mine = state.users.find(u => String(u.id) === String(state.currentUser.id));
    profileExtrasLoaded = !!mine;
    document.getElementById('prof-cover').value = (mine && mine.cover) || '';
    previewCover();
    fillCountrySelect('prof-country', mine && mine.country);
}

function fillProfileEditForm() {
    if (!state.currentUser) return;
    document.getElementById('prof-nickname').value = state.currentUser.nickname || '';
    document.getElementById('prof-nombres').value = state.currentUser.nombres || '';
    fillProfileExtras();
    
    const avatarVal = state.currentUser.avatar || 'https://i.imgur.com/6VBx3io.png';
    document.getElementById('prof-avatar').value = avatarVal;
    document.getElementById('avatar-preview').src = avatarVal;

    const generoSelect = document.getElementById('prof-genero');
    if (generoSelect) generoSelect.value = state.currentUser.genero || 'Otros';

    const clanSelect = document.getElementById('prof-familia');
    if (clanSelect) {
        const currentFamilia = state.currentUser.familia || 'Sin Familia / Ninguno';
        clanSelect.innerHTML = state.clans.map(clan => `
            <option value="${escapeHtml(clan)}" ${currentFamilia === clan ? 'selected' : ''}>
                ${escapeHtml(clan)}
            </option>
        `).join('');
    }

    const userModos = Array.isArray(state.currentUser.modo) ? state.currentUser.modo : [state.currentUser.modo];
    const allCb = document.getElementById('cb-all-modes');
    
    if (userModos.includes('ALL MODES')) {
        if (allCb) allCb.checked = true;
        document.querySelectorAll('.mode-cb').forEach(cb => cb.checked = true);
    } else {
        if (allCb) allCb.checked = false;
        document.querySelectorAll('.mode-cb').forEach(cb => {
            cb.checked = userModos.includes(cb.value);
        });
    }
    updateModeBtnText();
}

let profileCardRanks = [];

function renderProfileCard() {
    const container = document.getElementById('profile-card-container');
    if (!container || !state.currentUser) return;

    const me = state.users.find(u => String(u.id) === String(state.currentUser.id));
    const ranks = (me && me.tierRanks) ? [...me.tierRanks].sort((a, b) => b.puntos - a.puntos) : [];
    const best = ranks[0];
    profileCardRanks = ranks;
    const frameColor = best && best.tier && best.tier.color ? best.tier.color : '#c92a52';

    const assign = state.assignments[state.currentUser.nickname] || {};
    const userTagIds = assign.tagIds || [];
    const userTags = state.tags.filter(t => userTagIds.includes(t.id));
    const modosText = Array.isArray(state.currentUser.modo) ? state.currentUser.modo.join(', ') : (state.currentUser.modo || 'NORMAL');
    const avatarUrl = state.currentUser.avatar || 'https://i.imgur.com/6VBx3io.png';
    const generoVal = state.currentUser.genero || 'Otros';

    container.innerHTML = `
        <div class="max-w-md mx-auto">
            <div id="profile-collectible" class="collectible tilt ${me && me.cover ? 'has-cover' : ''} ${me && frameById(me.frame) ? 'has-deco' : ''}" style="--tier-color:${escapeHtml(frameColor)}">
                ${coverHTML(me && me.cover, 'cover-card')}
                ${cardDeco(me && me.frame)}
                <div class="collectible-top">
                    <span class="collectible-brand">7AU ESPORTS</span>
                    ${best && best.tier ? `<span id="card-tier-badge" class="collectible-tier" style="background:${escapeHtml(frameColor)}">${escapeHtml(best.tier.name)}</span>` : ''}
                </div>

                <div class="collectible-avatar ${me && frameById(me.frame) ? 'has-frame' : ''}">
                    ${framedAvatar(me && me.frame, avatarUrl, 128, `<img src="${escapeHtml(avatarUrl)}" onerror="this.src='https://i.imgur.com/6VBx3io.png'" alt="Avatar">`)}
                </div>

                <h2 class="collectible-name">${flagHTML(me && me.country)}${escapeHtml(state.currentUser.nickname)}</h2>
                <p class="collectible-sub">${escapeHtml(state.currentUser.nombres || 'Sin nombre asignado')} · ${escapeHtml(generoVal)}${countryName(me && me.country) ? ` · ${countryName(me.country)}` : ''}</p>
                ${roleChipHTML() ? `<div class="collectible-rolebox">${roleChipHTML()}</div>` : ''}

                <div class="collectible-points">
                    <span id="card-points">${best ? best.puntos : 0}</span><small>PTS</small>
                </div>
                <div id="card-tier-label" class="collectible-tier-label">${best && best.tier ? escapeHtml(best.tier.name) : 'Sin tier asignado'}</div>

                <div class="collectible-grid">
                    <div>
                        <span class="collectible-label">Modo preferido</span>
                        <span class="collectible-value">${escapeHtml(modosText)}</span>
                    </div>
                    <div>
                        <span class="collectible-label">Familia</span>
                        <span class="collectible-value">${escapeHtml(state.currentUser.familia || 'Sin Familia / Ninguno')}</span>
                    </div>
                </div>

                ${ranks.length > 0 ? `
                    <div class="collectible-chips">
                        ${ranks.map((tr, i) => `
                            <button type="button" class="tier-pick ${i === 0 ? 'active' : ''}" onclick="selectCardTier(${i})"
                                    style="background:${escapeHtml(tr.tier.color)}" title="Ver los puntos de este Tier">
                                ${escapeHtml(tr.tier.name)} · ${tr.puntos}
                            </button>
                        `).join('')}
                    </div>
                    ${ranks.length > 1 ? '<p class="collectible-hint" data-html2canvas-ignore="true">Toca un Tier para ver sus puntos</p>' : ''}
                ` : ''}

                ${userTags.length > 0 ? `
                    <div class="collectible-chips">
                        ${userTags.map(tag => `<span style="background:${escapeHtml(tag.color)}">${escapeHtml(tag.name)}</span>`).join('')}
                    </div>
                ` : ''}
            </div>

            <div class="flex flex-wrap items-center justify-center gap-3 mt-5">
                <button onclick="downloadProfileCard()" class="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-sm font-semibold transition-all flex items-center space-x-2">
                    <i class="ph-bold ph-download-simple"></i>
                    <span>Descargar Carta</span>
                </button>
                <button onclick="navigateTo('view-profile-edit')" class="px-4 py-2 bg-wine-700 hover:bg-wine-600 text-white rounded-xl text-sm font-semibold transition-all flex items-center space-x-2">
                    <i class="ph-bold ph-pencil"></i>
                    <span>Editar Perfil</span>
                </button>
            </div>
        </div>
        <div id="frame-shop"></div>
    `;
    renderFrameShop();
}

// Al tocar un Tier de la carta, se muestran los puntos de ese Tier
function selectCardTier(i) {
    const tr = profileCardRanks[i];
    const card = document.getElementById('profile-collectible');
    if (!tr || !card) return;

    const color = (tr.tier && tr.tier.color) || '#c92a52';
    card.style.setProperty('--tier-color', color);

    const pts = document.getElementById('card-points');
    if (pts) {
        pts.textContent = tr.puntos;
        pts.classList.remove('pts-pop');
        void pts.offsetWidth; // reinicia la animación
        pts.classList.add('pts-pop');
    }

    const label = document.getElementById('card-tier-label');
    if (label) label.textContent = tr.tier.name;

    const badge = document.getElementById('card-tier-badge');
    if (badge) {
        badge.textContent = tr.tier.name;
        badge.style.background = color;
    }

    card.querySelectorAll('.tier-pick').forEach((b, idx) => b.classList.toggle('active', idx === i));
}

async function downloadProfileCard() {
    const el = document.getElementById('profile-collectible');
    if (!el) return;
    if (typeof html2canvas !== 'function') {
        showToast('No se pudo cargar el generador de imágenes. Revisa tu conexión.', 'error');
        return;
    }
    const prevTransform = el.style.transform;
    el.style.transform = 'none';
    try {
        showToast('Generando tu carta…', 'info');
        // Con decoración, la foto incluye un margen para que no se corten las esquinas
        const m = el.classList.contains('has-deco') ? 26 : 0;
        const canvas = await html2canvas(el, {
            backgroundColor: '#1c0a11', scale: 2, useCORS: true,
            x: -m, y: -m, width: el.offsetWidth + m * 2, height: el.offsetHeight + m * 2,
            // El generador no sabe dibujar degradados circulares: el marco sale con uno simple
            onclone: (doc) => {
                freezeCardDeco(doc);
                // Tampoco dibuja texto con degradado (salía un bloque de color): va en un tono fijo
                doc.querySelectorAll('#profile-collectible *').forEach(el => {
                    if (doc.defaultView.getComputedStyle(el).webkitBackgroundClip !== 'text') return;
                    el.style.setProperty('background', 'none', 'important');
                    el.style.setProperty('color', '#ff8a3c', 'important');
                    el.style.setProperty('-webkit-text-fill-color', '#ff8a3c', 'important');
                });
                doc.querySelectorAll('#profile-collectible .fr-ring').forEach(r => {
                    const css = getComputedStyle(document.querySelector('#profile-collectible .fr'));
                    r.style.animation = 'none';
                    r.style.background = `linear-gradient(135deg, ${css.getPropertyValue('--c1')}, ${css.getPropertyValue('--c2')}, ${css.getPropertyValue('--c3')})`;
                });
            }
        });
        canvas.toBlob(blob => {
            if (!blob) { showToast('No se pudo generar la imagen.', 'error'); return; }
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = `carta-${state.currentUser.nickname}.png`;
            a.click();
            setTimeout(() => URL.revokeObjectURL(a.href), 2000);
            showToast('¡Carta descargada!', 'success');
        }, 'image/png');
    } catch (err) {
        console.error('Error generando carta:', err);
        showToast('No se pudo exportar la carta (el servidor de tu avatar bloquea la exportación).', 'error');
    } finally {
        el.style.transform = prevTransform;
    }
}

function renderAdminPanel() {
    renderAdminTabsList();
    renderAdminTiersList();
    renderAdminTagsList();
    renderAdminClansList();
    renderAdminUserTable();
    renderLiveAdmin();
    renderPointsAdmin();
}

async function handleCreateTab(e) {
    e.preventDefault();
    const nameInput = document.getElementById('tab-name');
    const name = nameInput.value.trim();
    if (!name) return;

    try {
        const response = await fetch(`${API_BASE}/tabs`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name })
        });
        if (response.ok) {
            nameInput.value = '';
            await fetchGlobalConfig();
            renderAdminPanel();
            alert(`Pestaña "${name}" creada.`);
        } else {
            const err = await response.json();
            alert("Error: " + (err.error || "No se pudo crear la pestaña"));
        }
    } catch (err) {
        console.error("Error creando pestaña:", err);
    }
}

async function deleteTab(tabId) {
    try {
        await fetch(`${API_BASE}/tabs/${tabId}`, { method: 'DELETE' });
        await fetchGlobalConfig();
        renderAdminPanel();
    } catch (err) {
        console.error("Error eliminando pestaña:", err);
    }
}

function renderAdminTabsList() {
    const container = document.getElementById('admin-tabs-list');
    const select = document.getElementById('tier-tab-select');
    if (!container) return;

    if (state.tabs.length === 0) {
        container.innerHTML = `<p class="text-xs text-slate-500 italic">No hay pestañas.</p>`;
        if (select) select.innerHTML = `<option value="">Crea una pestaña primero</option>`;
        return;
    }

    container.innerHTML = state.tabs.map(tab => `
        <div class="flex items-center justify-between p-2 rounded-xl bg-[#0c0c0e] border border-wine-900 text-xs">
            <span class="font-bold text-slate-200">${escapeHtml(tab.name)}</span>
            <button onclick="deleteTab(${tab.id})" class="text-slate-500 hover:text-red-400 transition-colors">
                <i class="ph-bold ph-trash"></i>
            </button>
        </div>
    `).join('');

    if (select) {
        select.innerHTML = state.tabs.map(tab => `
            <option value="${tab.id}">${escapeHtml(tab.name)}</option>
        `).join('');
    }
}

async function handleCreateTier(e) {
    e.preventDefault();
    const nameInput = document.getElementById('tier-name');
    const colorInput = document.getElementById('tier-color');
    const tabSelect = document.getElementById('tier-tab-select');

    const name = nameInput.value.trim();
    const color = colorInput.value;
    const tabId = tabSelect ? tabSelect.value : null;

    if (!name) return;

    try {
        await fetch(`${API_BASE}/tiers`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, color, tabId })
        });
        await fetchGlobalConfig();
        nameInput.value = '';
        renderAdminPanel();
        alert(`Tier "${name}" creado con éxito.`);
    } catch (err) {
        console.error("Error creando tier:", err);
    }
}

async function deleteTier(tierId) {
    const tier = state.tiers.find(t => t.id === tierId);
    if (!tier) return;
    if (!await confirmDialog(`¿Eliminar el tier "${tier.name}"? Los usuarios asignados perderán este Tier.`, { danger: true, confirmText: 'Eliminar tier' })) return;

    try {
        const response = await fetch(`${API_BASE}/tiers/${tier.dbId}`, { method: 'DELETE' });
        if (!response.ok) {
            const err = await response.json().catch(() => ({}));
            alert("Error: " + (err.error || "No se pudo eliminar el tier"));
            return;
        }
        await fetchUsers();
        renderAdminPanel();
        renderPublicTiers();
    } catch (err) {
        console.error("Error eliminando tier:", err);
        alert("No se pudo conectar con el servidor.");
    }
}

async function moveTier(tierId, direction) {
    const tier = state.tiers.find(t => t.id === tierId);
    if (!tier) return;

    const sameTab = state.tiers.filter(t => t.tabId === tier.tabId);
    const pos = sameTab.findIndex(t => t.id === tierId);
    const neighbor = sameTab[pos + direction];
    if (!neighbor) return;

    const i = state.tiers.findIndex(t => t.id === tier.id);
    const j = state.tiers.findIndex(t => t.id === neighbor.id);
    [state.tiers[i], state.tiers[j]] = [state.tiers[j], state.tiers[i]];

    renderAdminTiersList();
    renderPublicTiers();

    try {
        const response = await fetch(`${API_BASE}/tiers/reorder`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ids: state.tiers.map(t => t.dbId) })
        });
        if (!response.ok) throw new Error(`Estado HTTP: ${response.status}`);
    } catch (err) {
        console.error("Error guardando el orden:", err);
        alert("No se pudo guardar el orden. Se restaurará la lista.");
        await fetchGlobalConfig();
        renderAdminTiersList();
        renderPublicTiers();
    }
}

function renderAdminTiersList() {
    const container = document.getElementById('admin-tiers-list');
    if (!container) return;

    if (state.tiers.length === 0) {
        container.innerHTML = `<p class="text-xs text-slate-500 italic">No hay Tiers creados.</p>`;
        return;
    }

    container.innerHTML = state.tiers.map((tier, idx) => {
        const parentTab = state.tabs.find(t => t.id === tier.tabId);
        const tabName = parentTab ? parentTab.name : 'Sin pestaña';
        const sameTab = state.tiers.filter(t => t.tabId === tier.tabId);
        const pos = sameTab.findIndex(t => t.id === tier.id);
        const canUp = pos > 0;
        const canDown = pos < sameTab.length - 1;

        return `
            <div class="flex items-center justify-between p-2 rounded-xl bg-[#0c0c0e] border border-wine-900 text-xs">
                <div class="flex items-center space-x-2">
                    <span class="w-3 h-3 rounded-full" style="background-color: ${tier.color}"></span>
                    <div>
                        <span class="font-bold text-slate-200 block">${escapeHtml(tier.name)}</span>
                        <span class="text-[10px] text-wine-400">Modo: ${escapeHtml(tabName)}</span>
                    </div>
                </div>
                <div class="flex items-center space-x-1">
                    <button onclick="moveTier('${tier.id}', -1)" ${canUp ? '' : 'disabled'} class="text-slate-500 hover:text-wine-400 transition-colors disabled:opacity-30 disabled:cursor-not-allowed">
                        <i class="ph-bold ph-arrow-up"></i>
                    </button>
                    <button onclick="moveTier('${tier.id}', 1)" ${canDown ? '' : 'disabled'} class="text-slate-500 hover:text-wine-400 transition-colors disabled:opacity-30 disabled:cursor-not-allowed">
                        <i class="ph-bold ph-arrow-down"></i>
                    </button>
                    <button onclick="deleteTier('${tier.id}')" class="text-slate-500 hover:text-red-400 transition-colors ml-2">
                        <i class="ph-bold ph-trash"></i>
                    </button>
                </div>
            </div>
        `;
    }).join('');
}

async function handleCreateTag(e) {
    e.preventDefault();
    const nameInput = document.getElementById('tag-name');
    const colorInput = document.getElementById('tag-color');

    const name = nameInput.value.trim();
    const color = colorInput.value;

    if (!name) return;

    try {
        const res = await fetch(`${API_BASE}/tags`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, color })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
            alert(data.error || `No se pudo crear la etiqueta (error ${res.status}).`);
            return;
        }
    } catch (err) {
        alert("No se pudo conectar con el servidor.");
        return;
    }

    nameInput.value = '';
    await fetchUsers();
    renderAdminPanel();
    alert(`Etiqueta "${name}" creada.`);
}

async function deleteTag(tagId) {
    if (tagId === 'tag-mod') {
        alert("La etiqueta MODERADOR es automática: depende del rol de la cuenta.");
        return;
    }
    const tag = state.tags.find(t => t.id === tagId);
    if (!tag || !tag.dbId) return;
    if (!await confirmDialog(`¿Eliminar la etiqueta "${tag.name}"? Se quitará de todos los usuarios.`, { danger: true, confirmText: 'Eliminar' })) return;

    try {
        const res = await fetch(`${API_BASE}/tags/${tag.dbId}`, { method: 'DELETE' });
        if (!res.ok) {
            alert(`No se pudo eliminar la etiqueta (error ${res.status}).`);
            return;
        }
    } catch (err) {
        alert("No se pudo conectar con el servidor.");
        return;
    }
    await fetchUsers();
    renderAdminPanel();
    renderPublicTiers();
}

function renderAdminTagsList() {
    const container = document.getElementById('admin-tags-list');
    if (!container) return;

    if (state.tags.length === 0) {
        container.innerHTML = `<p class="text-xs text-slate-500 italic">No hay etiquetas creadas.</p>`;
        return;
    }

    container.innerHTML = state.tags.map(tag => `
        <span class="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-white shadow-sm" style="background-color: ${tag.color}">
            <span>${escapeHtml(tag.name)}</span>
            <button onclick="deleteTag('${tag.id}')" class="hover:text-slate-200 ml-1">
                <i class="ph-bold ph-x"></i>
            </button>
        </span>
    `).join('');
}

async function handleCreateClan(e) {
    e.preventDefault();
    const clanInput = document.getElementById('clan-name');
    const clanName = clanInput.value.trim();

    if (!clanName) return;

    try {
        await fetch(`${API_BASE}/clans`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name: clanName })
        });
        await fetchGlobalConfig();
        clanInput.value = '';
        renderAdminPanel();
        alert(`Familia "${clanName}" creada.`);
    } catch (err) {
        console.error("Error creando familia:", err);
    }
}

async function deleteClan(clanName) {
    try {
        await fetch(`${API_BASE}/clans/${encodeURIComponent(clanName)}`, { method: 'DELETE' });
        await fetchGlobalConfig();
        renderAdminPanel();
    } catch (err) {
        console.error("Error eliminando familia:", err);
    }
}

function renderAdminClansList() {
    const container = document.getElementById('admin-clans-list');
    if (!container) return;

    if (state.clans.length === 0) {
        container.innerHTML = `<p class="text-xs text-slate-500 italic">No hay familias creadas.</p>`;
        return;
    }

    container.innerHTML = state.clans.map(clan => `
        <div class="flex items-center justify-between p-2 rounded-xl bg-[#0c0c0e] border border-wine-900 text-xs">
            <span class="font-bold text-slate-200">${escapeHtml(clan)}</span>
            <button onclick="deleteClan('${escapeHtml(clan)}')" class="text-slate-500 hover:text-red-400 transition-colors">
                <i class="ph-bold ph-trash"></i>
            </button>
        </div>
    `).join('');
}

async function addUserToTier(userId, tierId, puntos = 0) {
    if (!tierId) return;

    try {
        await fetch(`${API_BASE}/users/${userId}/tiers`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ tierId: Number(tierId), puntos: Number(puntos) })
        });
        await fetchUsers();
        renderAdminUserTable();
        renderPublicTiers();
    } catch (err) {
        console.error("Error al asignar tier/puntos al usuario:", err);
    }
}

async function updateUserTierPoints(userId, tierId, newPoints) {
    const pts = parseInt(newPoints, 10);
    if (isNaN(pts)) return;

    try {
        await fetch(`${API_BASE}/users/${userId}/tiers`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ tierId: Number(tierId), puntos: pts })
        });
        await fetchUsers();
        renderPublicTiers();
    } catch (err) {
        console.error("Error al actualizar puntos:", err);
    }
}

async function removeUserTier(userId, tierId) {
    try {
        await fetch(`${API_BASE}/users/${userId}/tiers/${tierId}`, {
            method: 'DELETE'
        });
        await fetchUsers();
        renderAdminUserTable();
        renderPublicTiers();
    } catch (err) {
        console.error("Error al quitar tier al usuario:", err);
    }
}

function renderAdminUserTable() {
    const tbody = document.getElementById('admin-table-body');
    if (!tbody) return;

    const allUsers = state.users.filter(u => (u.nickname || u.name || '').toLowerCase() !== 'admin');

    if (allUsers.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" class="py-4 text-center text-slate-500 text-xs">No hay usuarios registrados.</td></tr>`;
        return;
    }

    tbody.innerHTML = allUsers.map(user => {
        const username = user.nickname || user.name || 'Usuario';
        const userAssign = state.assignments[username] || { tagIds: [] };
        const userRanks = user.tierRanks || [];
        const currentRole = normalizeRole(user.role);

        const assignedTierIds = userRanks.map(tr => tr.tierId);
        const availableTiers = state.tiers.filter(t => !assignedTierIds.includes(t.dbId));

        return `
            <tr class="hover:bg-wine-900/20 transition-colors border-b border-wine-900/60">
                <td class="py-3 px-4 font-semibold text-wine-400 align-top flex items-center gap-2">
                    <img src="${escapeHtml(user.avatar || 'https://i.imgur.com/6VBx3io.png')}" onerror="this.src='https://i.imgur.com/6VBx3io.png'" class="w-6 h-6 rounded-full object-cover border border-wine-800 flex-shrink-0">
                    <div>
                        <span>${flagHTML(user.country)}${escapeHtml(username)}</span>
                        <span class="block text-[10px] text-slate-500 font-normal">${escapeHtml(user.genero || 'Otros')}</span>
                    </div>
                </td>
                <td class="py-3 px-4 text-slate-300 align-top font-medium">
                    ${escapeHtml(user.nombres || 'Sin nombre asignado')}
                    <div class="mt-2">
                        <span class="block text-[10px] text-wine-400 uppercase font-semibold mb-1">Rol de la cuenta</span>
                        <select onchange="updateUserRole(${user.id}, this.value)" class="bg-wine-950 border border-wine-800 rounded-lg py-1 px-2 text-xs text-wine-300 focus:outline-none focus:border-wine-500">
                            <option value="USER" ${currentRole === 'USER' ? 'selected' : ''}>Usuario</option>
                            <option value="MODERATOR" ${currentRole === 'MODERATOR' ? 'selected' : ''}>Moderador</option>
                        </select>
                    </div>
                </td>
                
                <td class="py-3 px-4 space-y-2 align-top">
                    <div class="space-y-1.5">
                        ${userRanks.length > 0 ? userRanks.map(tr => `
                            <div class="flex items-center space-x-2 bg-[#0c0c0e] border border-wine-900 p-1.5 rounded-lg">
                                <span class="px-2 py-0.5 rounded text-[10px] font-bold text-white" style="background-color: ${tr.tier.color}">
                                    ${escapeHtml(tr.tier.name)}
                                </span>
                                <input type="number" value="${tr.puntos}" 
                                       onchange="updateUserTierPoints(${user.id},${tr.tierId}, this.value)" 
                                       class="w-16 bg-wine-950 border border-wine-800 rounded py-0.5 px-1 text-xs text-amber-400 font-bold text-center focus:outline-none focus:border-amber-500">
                                <span class="text-[10px] text-slate-500">pts</span>
                                <button onclick="removeUserTier(${user.id},${tr.tierId})" class="text-slate-500 hover:text-red-400 ml-auto transition-colors">
                                    <i class="ph-bold ph-x"></i>
                                </button>
                            </div>
                        `).join('') : '<span class="text-xs text-slate-500 italic">Sin Tiers asignados</span>'}
                    </div>

                    ${availableTiers.length > 0 ? `
                        <div class="pt-1">
                            <select onchange="addUserToTier(${user.id}, this.value)" class="bg-wine-950/80 border border-wine-800 rounded-lg py-1 px-2 text-xs text-wine-300 focus:outline-none focus:border-wine-500 w-full">
                                <option value="">+ Añadir a otro Tier...</option>
                                ${availableTiers.map(tier => `
                                    <option value="${tier.dbId}">${escapeHtml(tier.name)}</option>
                                `).join('')}
                            </select>
                        </div>
                    ` : ''}
                </td>

                <td class="py-3 px-4 align-top">
                    <div class="flex flex-wrap gap-1">
                        ${state.tags.map(tag => {
                            const isChecked = userAssign.tagIds.includes(tag.id);
                            return `
                                <button onclick="toggleUserTag('${username}', '${tag.id}')" title="${tag.id === 'tag-mod' ? 'Da o quita el rol REAL de Moderador' : 'Etiqueta visual'}" 
                                    class="px-2 py-0.5 rounded text-[11px] font-semibold border transition-all ${isChecked ? 'text-white border-transparent' : 'text-slate-500 border-wine-900 bg-[#0c0c0e]'}"
                                    style="${isChecked ? `background-color: ${tag.color}` : ''}">
                                    ${escapeHtml(tag.name)}
                                </button>
                            `;
                        }).join('')}
                    </div>
                </td>

                <td class="py-3 px-4 align-top text-center">
                    <button onclick="deleteUserByAdmin(${user.id}, '${escapeHtml(username)}')" 
                            class="p-2 bg-red-950/50 hover:bg-red-900/80 text-red-400 border border-red-800/60 rounded-lg text-xs font-bold transition-all" 
                            title="Eliminar usuario">
                        <i class="ph-bold ph-trash text-sm"></i>
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

async function toggleUserTag(username, tagId) {
    if (tagId === 'tag-mod') {
        const target = state.users.find(u => (u.nickname || u.name) === username);
        if (target) {
            const isMod = normalizeRole(target.role) === 'MODERATOR';
            updateUserRole(target.id, isMod ? 'USER' : 'MODERATOR');
        }
        return;
    }
    const target = state.users.find(u => (u.nickname || u.name) === username);
    if (!target) return;
    if (!state.assignments[username]) {
        state.assignments[username] = { tagIds: [] };
    }
    const tagIds = state.assignments[username].tagIds;
    const index = tagIds.indexOf(tagId);
    if (index > -1) tagIds.splice(index, 1);
    else tagIds.push(tagId);

    // Se muestra al instante y se guarda en el servidor
    renderAdminUserTable();
    renderPublicTiers();

    const dbIds = tagIds
        .map(id => (state.tags.find(t => t.id === id) || {}).dbId)
        .filter(Boolean);
    try {
        const res = await fetch(`${API_BASE}/users/${target.id}/tags`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ tagIds: dbIds })
        });
        if (!res.ok) showToast(`No se pudo guardar la etiqueta (error ${res.status}).`, 'error');
    } catch (err) {
        showToast('No se pudo conectar con el servidor para guardar la etiqueta.', 'error');
    }
    await fetchUsers();
    renderAdminUserTable();
    renderPublicTiers();
}

function renderTabsNavigation() {
    const container = document.getElementById('tabs-navigation');
    if (!container) return;

    if (state.tabs.length === 0) {
        container.innerHTML = `<p class="text-xs text-slate-500 italic">No hay pestañas de modos creadas.</p>`;
        return;
    }

    if (!activeTabId && state.tabs.length > 0) {
        activeTabId = state.tabs[0].id;
    }

    container.innerHTML = state.tabs.map(tab => `
        <button onclick="setActiveTab(${tab.id})" class="px-5 py-2.5 rounded-xl text-xs font-bold transition-all ${activeTabId === tab.id ? 'bg-wine-700 text-white shadow-lg shadow-wine-900/50' : 'bg-wine-950 text-slate-400 hover:bg-wine-900 border border-wine-900'}">
            ${escapeHtml(tab.name)}
        </button>
    `).join('');
}

function setActiveTab(tabId) {
    activeTabId = tabId;
    renderTabsNavigation();
    renderPublicTiers();
    syncUrl(false);
}

// ===== TIERS: vista, filtros, podio y cambios de posición =====
let tiersViewMode = localStorage.getItem('uh_tiers_view') || 'table';
const RANK_KEY = 'uh_rank_snapshots';

function loadRankSnapshots() {
    try { return JSON.parse(localStorage.getItem(RANK_KEY)) || {}; } catch (e) { return {}; }
}
function saveRankSnapshots(snaps) {
    try { localStorage.setItem(RANK_KEY, JSON.stringify(snaps)); } catch (e) { /* sin espacio */ }
}

function emptyStateHTML(icon, title, text, action = '') {
    return `
        <div class="empty-state">
            <div class="empty-icon"><i class="ph-bold ${icon}"></i></div>
            <h3>${title}</h3>
            <p>${text}</p>
            ${action}
        </div>
    `;
}

function setTiersView(mode) {
    tiersViewMode = mode;
    try { localStorage.setItem('uh_tiers_view', mode); } catch (e) { /* ignorar */ }
    renderPublicTiers();
}

function updateTiersToolbar() {
    const bt = document.getElementById('tiers-view-table');
    const bl = document.getElementById('tiers-view-list');
    if (bt) bt.classList.toggle('active', tiersViewMode === 'table');
    if (bl) bl.classList.toggle('active', tiersViewMode === 'list');

    const sel = document.getElementById('tiers-family-filter');
    if (sel && sel.options.length !== state.clans.length + 1) {
        const cur = sel.value || 'all';
        sel.innerHTML = `<option value="all">Todas las familias</option>` +
            state.clans.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
        sel.value = Array.from(sel.options).some(o => o.value === cur) ? cur : 'all';
    }
}

function getModoText(u) {
    let arr = ['NORMAL'];
    try {
        if (u.modo) arr = u.modo.startsWith('[') ? JSON.parse(u.modo) : [u.modo];
    } catch (e) {
        arr = [u.modo || 'NORMAL'];
    }
    return Array.isArray(arr) ? arr.join(', ') : String(arr);
}

function showUserCardFromEl(ev, el) {
    showUserCard(ev, el.dataset.user);
}

// Compara el ranking actual con el del día anterior (guardado en este navegador)
function computeRankDeltas(snaps, tier, members, today) {
    const key = String(tier.dbId);
    const current = {};
    members.forEach(m => { current[m.user.id] = m.rank; });

    let snap = snaps[key];
    if (!snap) snap = { day: today, current, previous: {} };
    else if (snap.day !== today) snap = { day: today, previous: snap.current || {}, current };
    else snap.current = current;
    snaps[key] = snap;

    const out = {};
    members.forEach(m => {
        const prev = snap.previous[m.user.id];
        if (prev) out[m.user.id] = prev - m.rank;
    });
    return out;
}

function deltaBadge(d) {
    if (!d) return '';
    return d > 0
        ? `<span class="rank-delta up">▲${d}</span>`
        : `<span class="rank-delta down">▼${Math.abs(d)}</span>`;
}

function renderPodium(top3, delta) {
    const order = [top3[1], top3[0], top3[2]].filter(Boolean);
    const cls = { 1: 'first', 2: 'second', 3: 'third' };
    const medal = { 1: '🥇', 2: '🥈', 3: '🥉' };

    return `
        <div class="podium px-4 pt-8 pb-2">
            ${order.map(m => {
                const u = m.user;
                const uname = u.nickname || u.name;
                const avatar = u.avatar || 'https://i.imgur.com/6VBx3io.png';
                return `
                    <div class="podium-card tilt ${cls[m.rank]}">
                        <div class="podium-medal">${medal[m.rank]}</div>
                        <div class="podium-avatar ${frameById(u.frame) ? 'has-frame' : ''}">${framedAvatar(u.frame, avatar, m.rank === 1 ? 76 : 60, `<img src="${escapeHtml(avatar)}" onerror="this.src='https://i.imgur.com/6VBx3io.png'" alt="">`)}</div>
                        <span class="podium-name cursor-pointer" data-user="${escapeHtml(uname)}" onmouseenter="showUserCardFromEl(event, this)" onmouseleave="hideUserCard()">${flagHTML(u.country)}${escapeHtml(uname)}</span>
                        <div class="podium-points">${m.puntos}<small>PTS</small></div>
                        ${deltaBadge(delta[u.id])}
                        <div class="podium-family">${escapeHtml(u.familia || 'Sin Familia / Ninguno')}</div>
                    </div>
                `;
            }).join('')}
        </div>
    `;
}

function renderTierRow(m, delta) {
    const u = m.user;
    const uname = u.nickname || u.name;
    const rank = m.rank;
    const avatar = u.avatar || 'https://i.imgur.com/6VBx3io.png';

    let rankBadge = `<span class="font-bold text-slate-400">#${rank}</span>`;
    if (rank === 1) rankBadge = `<span class="inline-flex items-center justify-center w-6 h-6 rounded-full bg-amber-500/20 text-amber-400 font-black border border-amber-500/40 text-xs">🥇</span>`;
    else if (rank === 2) rankBadge = `<span class="inline-flex items-center justify-center w-6 h-6 rounded-full bg-slate-300/20 text-slate-300 font-black border border-slate-300/40 text-xs">🥈</span>`;
    else if (rank === 3) rankBadge = `<span class="inline-flex items-center justify-center w-6 h-6 rounded-full bg-amber-700/20 text-amber-600 font-black border border-amber-700/40 text-xs">🥉</span>`;

    return `
        <tr class="hover:bg-wine-900/30 transition-colors ${rank === 1 ? 'bg-amber-500/5' : ''}">
            <td class="py-3 px-4 text-center font-bold">
                <div class="inline-flex flex-col items-center gap-0.5">${rankBadge}${deltaBadge(delta[u.id])}</div>
            </td>
            <td class="py-3 px-4">
                <div class="flex items-center gap-2 font-bold text-slate-100">
                    ${framedAvatar(u.frame, avatar, 32, `<div class="w-7 h-7 rounded-full overflow-hidden bg-wine-900 border border-wine-700/60 flex-shrink-0">
                        <img src="${escapeHtml(avatar)}" onerror="this.src='https://i.imgur.com/6VBx3io.png'" class="w-full h-full object-cover">
                    </div>`)}
                    <span class="cursor-pointer hover:text-wine-400 transition-colors" data-user="${escapeHtml(uname)}"
                          onmouseenter="showUserCardFromEl(event, this)" onmouseleave="hideUserCard()">${flagHTML(u.country)}${escapeHtml(uname)}</span>
                </div>
            </td>
            <td class="py-3 px-4 text-center font-extrabold text-amber-400">${m.puntos} pts</td>
            <td class="py-3 px-4 text-slate-300 font-medium">${escapeHtml(u.familia || 'Sin Familia / Ninguno')}</td>
            <td class="py-3 px-4 text-wine-300 font-medium">
                <span class="px-2.5 py-1 rounded-lg bg-wine-950/80 border border-wine-800 text-wine-300 text-xs font-semibold">${escapeHtml(getModoText(u))}</span>
            </td>
        </tr>
    `;
}

function renderTierTableBlock(tier, total, visible, delta, filtering) {
    const showPodium = !filtering && visible.length > 0;
    const rows = showPodium ? visible.slice(3) : visible;
    const emptyMsg = total === 0
        ? 'No hay miembros asignados a este Tier actualmente.'
        : 'Ningún jugador coincide con la búsqueda.';

    return `
        <div class="bg-wine-950/60 border border-wine-900 rounded-2xl overflow-hidden shadow-xl" style="--tier-color:${escapeHtml(tier.color)}">
            <div class="px-6 py-4 flex items-center justify-between border-b border-wine-900/80" style="border-left: 6px solid ${escapeHtml(tier.color)}">
                <h3 class="text-lg font-bold text-white flex items-center gap-2">
                    <span>${escapeHtml(tier.name)}</span>
                    <span class="text-xs px-2 py-0.5 rounded-full bg-wine-900/80 text-wine-300 font-mono">${total} miembros</span>
                </h3>
            </div>

            ${showPodium ? renderPodium(visible.slice(0, 3), delta) : ''}

            <div class="p-4 overflow-x-auto">
                ${rows.length > 0 ? `
                    <table class="w-full text-left border-collapse text-xs sm:text-sm">
                        <thead>
                            <tr class="border-b border-wine-900/80 text-wine-300 font-semibold uppercase text-[11px] tracking-wider">
                                <th class="py-3 px-4 w-16 text-center">Puesto</th>
                                <th class="py-3 px-4">Nickname</th>
                                <th class="py-3 px-4 text-center">Puntos</th>
                                <th class="py-3 px-4">Familia</th>
                                <th class="py-3 px-4">Modo</th>
                            </tr>
                        </thead>
                        <tbody class="divide-y divide-wine-900/40">
                            ${rows.map(m => renderTierRow(m, delta)).join('')}
                        </tbody>
                    </table>
                ` : (showPodium ? '' : `<p class="text-xs text-slate-500 italic py-2">${emptyMsg}</p>`)}
            </div>
        </div>
    `;
}

function renderTierListBlock(tier, total, visible, delta) {
    return `
        <div class="tierlist-row" style="--tier-color:${escapeHtml(tier.color)}">
            <div class="tierlist-label">
                <span>${escapeHtml(tier.name)}</span>
                <small>${total} miembros</small>
            </div>
            <div class="tierlist-members">
                ${visible.length > 0 ? visible.map(m => {
                    const u = m.user;
                    const uname = u.nickname || u.name;
                    const avatar = u.avatar || 'https://i.imgur.com/6VBx3io.png';
                    return `
                        <div class="tier-chip">
                            ${framedAvatar(u.frame, avatar, 34, `<img src="${escapeHtml(avatar)}" onerror="this.src='https://i.imgur.com/6VBx3io.png'" alt="">`)}
                            <div class="min-w-0">
                                <span class="chip-name cursor-pointer" data-user="${escapeHtml(uname)}" onmouseenter="showUserCardFromEl(event, this)" onmouseleave="hideUserCard()">${flagHTML(u.country)}${escapeHtml(uname)}</span>
                                <span class="chip-pts">#${m.rank} · ${m.puntos} pts</span>
                            </div>
                            ${deltaBadge(delta[u.id])}
                        </div>
                    `;
                }).join('') : `<span class="text-xs text-slate-500 italic">${total === 0 ? 'Sin miembros en este Tier.' : 'Sin resultados.'}</span>`}
            </div>
        </div>
    `;
}

function renderPublicTiers() {
    resolvePendingTab();
    renderTabsNavigation();
    updateTiersToolbar();
    const container = document.getElementById('public-tiers-container');
    if (!container) return;

    if (!state.currentUser) {
        container.innerHTML = `
            <div class="bg-wine-950/60 border border-wine-900 rounded-2xl p-8 text-center space-y-4">
                <div class="w-12 h-12 rounded-xl bg-wine-900/50 border border-wine-700/50 text-wine-400 flex items-center justify-center mx-auto">
                    <i class="ph-bold ph-lock-key text-2xl"></i>
                </div>
                <h3 class="text-xl font-bold text-white">Contenido Privado</h3>
                <p class="text-slate-400 text-sm max-w-md mx-auto">
                    Debes registrarte o iniciar sesión con tu cuenta para visualizar las tablas de posiciones TIER de 7AU Esports.
                </p>
                <div class="pt-2 flex justify-center gap-3">
                    <button onclick="navigateTo('view-login')" class="px-5 py-2 bg-wine-700 hover:bg-wine-600 text-white rounded-xl text-sm font-semibold transition-all">
                        Iniciar Sesión
                    </button>
                    <button onclick="navigateTo('view-register')" class="px-5 py-2 bg-wine-950 hover:bg-wine-900 text-slate-200 border border-wine-800 rounded-xl text-sm font-semibold transition-all">
                        Registrarse
                    </button>
                </div>
            </div>
        `;
        return;
    }

    const filteredTiers = state.tiers.filter(t => t.tabId === activeTabId);

    if (filteredTiers.length === 0) {
        container.innerHTML = emptyStateHTML('ph-ranking', 'Sin Tiers todavía', 'No hay Tiers creados para esta pestaña actualmente.');
        return;
    }

    const q = ((document.getElementById('tiers-search') || {}).value || '').trim().toLowerCase();
    const fam = (document.getElementById('tiers-family-filter') || {}).value || 'all';
    const filtering = !!q || fam !== 'all';
    const snaps = loadRankSnapshots();
    const today = new Date().toLocaleDateString('en-CA');

    const html = filteredTiers.map(tier => {
        const members = [];
        state.users.forEach(u => {
            const uname = u.nickname || u.name;
            if (!uname || uname.toLowerCase() === 'admin') return;
            const userRank = (u.tierRanks || []).find(tr => tr.tierId === tier.dbId);
            if (userRank) members.push({ user: u, puntos: userRank.puntos });
        });

        members.sort((a, b) => b.puntos - a.puntos);
        members.forEach((m, i) => { m.rank = i + 1; });

        const delta = computeRankDeltas(snaps, tier, members, today);

        const visible = members.filter(m => {
            const name = (m.user.nickname || m.user.name || '').toLowerCase();
            const famOk = fam === 'all' || (m.user.familia || 'Sin Familia / Ninguno') === fam;
            return (!q || name.includes(q)) && famOk;
        });

        return tiersViewMode === 'list'
            ? renderTierListBlock(tier, members.length, visible, delta)
            : renderTierTableBlock(tier, members.length, visible, delta, filtering);
    }).join('');

    saveRankSnapshots(snaps);
    container.innerHTML = html;
}

// ===== PORTADA: contadores animados, franja "EN VIVO" y Salón de la Fama =====
function countUp(el, to, ms = 1100) {
    if (!el) return;
    const from = parseInt(el.dataset.val || '0', 10);
    if (el.dataset.val !== undefined && from === to) return;
    el.dataset.val = to;
    const t0 = performance.now();
    (function tick(t) {
        const p = Math.min((t - t0) / ms, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(from + (to - from) * eased);
        if (p < 1) requestAnimationFrame(tick);
    })(t0);
}

function renderHomeStats() {
    const players = state.users.filter(u => (u.nickname || u.name || '').toLowerCase() !== 'admin').length;
    countUp(document.getElementById('stat-players'), players);
    countUp(document.getElementById('stat-modes'), state.tabs.length);
    countUp(document.getElementById('stat-families'), state.clans.filter(c => c !== 'Sin Familia / Ninguno').length);

    const banner = document.getElementById('live-banner');
    const title = document.getElementById('live-banner-title');
    if (banner) {
        const live = state.activeEvents.filter(e => e.status !== 'SETUP');
        banner.classList.toggle('hidden', live.length === 0);
        if (live.length && title) title.textContent = live.length === 1 ? live[0].title : `${live.length} torneos en curso`;
    }

    renderHallOfFame();
}

function renderHallOfFame() {
    const c = document.getElementById('hof-container');
    if (!c) return;

    const champs = state.eventHistory.filter(e => getEventChampion(e)).slice(0, 6);
    if (champs.length === 0) {
        c.innerHTML = emptyStateHTML('ph-crown', 'Aún no hay campeones', 'Los ganadores de cada torneo aparecerán aquí. ¡El primer nombre puede ser el tuyo!');
        return;
    }

    c.innerHTML = `
        <div class="hof-grid">
            ${champs.map(e => {
                const ch = getEventChampion(e);
                return `
                    <div class="hof-card tilt">
                        <div class="hof-crown">🏆</div>
                        <div class="hof-avatar ${!ch.isBot && frameById(frameOf(ch.id)) ? 'has-frame' : ''}">
                            ${ch.isBot ? '<span class="text-3xl">🤖</span>' : framedAvatar(frameOf(ch.id), ch.avatar, 76, `<img src="${escapeHtml(ch.avatar)}" onerror="this.src='https://i.imgur.com/6VBx3io.png'" alt="">`)}
                        </div>
                        <div class="hof-name">${flagOf(ch.id)}${escapeHtml(ch.name)}</div>
                        <div class="hof-event">${escapeHtml(e.title)}</div>
                    </div>
                `;
            }).join('')}
        </div>
    `;
}

// ===== SORTEO DE CANCIÓN estilo ruleta =====
const songKeys = {};

function songKeyFor(evt, round) {
    return `${evt.id}|${round.roundNumber}|${round.songRollId || ''}|${round.currentSong}`;
}

function spinSongIfChanged(containerId, key, finalText) {
    const el = document.querySelector(`#${containerId} .song-text`);
    if (!el) return;

    const prev = songKeys[containerId];
    songKeys[containerId] = key;
    if (prev === undefined || prev === key) return; // primera vez o sin cambios

    const pool = state.activeEvent && state.activeEvent.songPool;
    if (!pool || pool.length < 2) return;

    let n = 0;
    el.classList.add('song-spinning');
    const timer = setInterval(() => {
        n++;
        if (n >= 22) {
            clearInterval(timer);
            el.textContent = finalText;
            el.classList.remove('song-spinning');
            el.classList.add('song-landed');
            setTimeout(() => el.classList.remove('song-landed'), 700);
            return;
        }
        el.textContent = pool[Math.floor(Math.random() * pool.length)];
    }, 70);
}

// ===== CONFETI al coronar un campeón =====
let lastChampionKey;

function fireConfetti() {
    if (typeof confetti !== 'function') return;
    const colors = ['#c92a52', '#f59e0b', '#ffffff', '#e6738c'];
    confetti({ particleCount: 120, spread: 80, origin: { y: 0.65 }, colors });
    setTimeout(() => confetti({ particleCount: 80, angle: 60, spread: 70, origin: { x: 0 }, colors }), 250);
    setTimeout(() => confetti({ particleCount: 80, angle: 120, spread: 70, origin: { x: 1 }, colors }), 400);
}

function maybeCelebrate(evt) {
    const champ = getEventChampion(evt);
    const key = champ ? `${evt.id}|${champ.id}` : null;
    if (lastChampionKey === undefined) { lastChampionKey = key; return; }
    if (key && key !== lastChampionKey) fireConfetti();
    lastChampionKey = key;
}

// ===== EFECTOS: inclinación 3D en tarjetas y ripple en botones =====
function initFx() {
    if (window.matchMedia('(hover: hover)').matches) {
        document.addEventListener('pointermove', (e) => {
            const el = e.target.closest ? e.target.closest('.tilt') : null;
            document.querySelectorAll('.tilt.tilting').forEach(t => {
                if (t !== el) { t.classList.remove('tilting'); t.style.transform = ''; }
            });
            if (!el) return;
            const r = el.getBoundingClientRect();
            const x = (e.clientX - r.left) / r.width - 0.5;
            const y = (e.clientY - r.top) / r.height - 0.5;
            el.classList.add('tilting');
            el.style.transform = `perspective(800px) rotateX(${(-y * 6).toFixed(2)}deg) rotateY(${(x * 8).toFixed(2)}deg) translateY(-2px)`;
        });
    }

    document.addEventListener('pointerdown', (e) => {
        const btn = e.target.closest ? e.target.closest('button') : null;
        if (!btn || btn.classList.contains('carousel-dot')) return;
        const r = btn.getBoundingClientRect();
        const size = Math.max(r.width, r.height);
        const ripple = document.createElement('span');
        ripple.className = 'ripple';
        ripple.style.width = ripple.style.height = size + 'px';
        ripple.style.left = (e.clientX - r.left - size / 2) + 'px';
        ripple.style.top = (e.clientY - r.top - size / 2) + 'px';
        btn.appendChild(ripple);
        setTimeout(() => ripple.remove(), 600);
    });
}

function showUserCard(event, username) {
    const card = document.getElementById('user-hover-card');
    if (!card) return;

    const user = state.users.find(u => (u.nickname || u.name) === username);
    if (!user) return;

    const assign = state.assignments[username] || { tagIds: [] };
    const userTags = state.tags.filter(t => assign.tagIds.includes(t.id));
    const avatarUrl = user.avatar || 'https://i.imgur.com/6VBx3io.png';
    const generoVal = user.genero || 'Otros';
    const familiaText = user.familia || 'Sin Familia / Ninguno';
    
    let modoArr = ['NORMAL'];
    try {
        if (user.modo) {
            modoArr = user.modo.startsWith('[') ? JSON.parse(user.modo) : [user.modo];
        }
    } catch (e) {
        modoArr = [user.modo || 'NORMAL'];
    }
    const modoText = Array.isArray(modoArr) ? modoArr.join(', ') : modoArr;

    card.innerHTML = `
        ${coverHTML(user.cover, 'cover-hover')}
        ${cardDeco(user.frame, 'cd-hover')}
        <div class="relative flex items-center space-x-3 mb-3 ${user.cover ? 'with-cover' : ''}">
            ${framedAvatar(user.frame, avatarUrl, 54, `<div class="w-12 h-12 rounded-xl overflow-hidden bg-wine-900 border border-wine-700/60 flex-shrink-0">
                <img src="${escapeHtml(avatarUrl)}" onerror="this.src='https://i.imgur.com/6VBx3io.png'" class="w-full h-full object-cover">
            </div>`)}
            <div class="overflow-hidden">
                <h4 class="text-white font-bold text-sm truncate">${flagHTML(user.country)}${escapeHtml(username)}</h4>
                <p class="text-slate-400 text-xs truncate">${escapeHtml(user.nombres || 'Sin nombre')}</p>
                <span class="text-[10px] px-2 py-0.5 rounded-full bg-wine-900 text-wine-300 font-mono inline-block mt-0.5">${escapeHtml(generoVal)}${countryName(user.country) ? ` · ${countryName(user.country)}` : ''}</span>
            </div>
        </div>
        <div class="grid grid-cols-2 gap-2 text-xs py-2 border-y border-wine-900/80 mb-2">
            <div>
                <span class="block text-[10px] text-wine-400 uppercase font-semibold">Familia</span>
                <span class="text-slate-200 truncate block">${escapeHtml(familiaText)}</span>
            </div>
            <div>
                <span class="block text-[10px] text-wine-400 uppercase font-semibold">Modo</span>
                <span class="text-slate-200 truncate block">${escapeHtml(modoText)}</span>
            </div>
        </div>
        <div>
            <span class="block text-[10px] text-wine-400 uppercase font-semibold mb-1">Etiquetas</span>
            <div class="flex flex-wrap gap-1">
                ${userTags.length > 0 ? userTags.map(tag => `
                    <span class="px-2 py-0.5 rounded text-[10px] font-semibold text-white" style="background-color: ${tag.color}">
                        ${escapeHtml(tag.name)}
                    </span>
                `).join('') : '<span class="text-[10px] text-slate-500 italic">Sin etiquetas</span>'}
            </div>
        </div>
    `;

    openFloatCard(card, event);
}

// ---------------------------------------------------------------------
//  La tarjeta vuela junto al cursor: sale del punto donde está el mouse, lo sigue con
//  suavidad y cambia de lado cerca de los bordes para no salirse de la pantalla.
//  En celular se coloca junto al nombre que se tocó.
// ---------------------------------------------------------------------
const floatCard = { open: false, touch: false, x: 0, y: 0, tx: 0, ty: 0, raf: 0, last: 0, hideTimer: 0 };

function aimFloatCard(card, px, py, gap) {
    const w = card.offsetWidth, h = card.offsetHeight, m = 10;
    const top = (document.querySelector('.site-header')?.getBoundingClientRect().bottom || 0) + m;
    const nav = floatCard.touch ? 64 : 0; // menú inferior del celular
    let x = px + gap, y = py + gap;
    if (floatCard.touch) x = px - w / 2;
    else if (x + w > innerWidth - m) x = px - gap - w;
    if (y + h > innerHeight - m - nav) y = py - gap - h;
    floatCard.tx = Math.max(m, Math.min(x, innerWidth - w - m));
    floatCard.ty = Math.max(top, Math.min(y, innerHeight - h - m - nav));
}

function placeFloatCard(card) {
    card.style.translate = `${floatCard.x.toFixed(1)}px ${floatCard.y.toFixed(1)}px`;
}

function flyFloatCard(now) {
    const card = document.getElementById('user-hover-card');
    // Según el tiempo y no los cuadros: se siente igual en un equipo lento o en uno de 144 Hz
    const k = 1 - Math.exp(-Math.max(0, Math.min(now - floatCard.last, 100)) / 75);
    floatCard.last = now;
    const dx = floatCard.tx - floatCard.x, dy = floatCard.ty - floatCard.y;
    const done = Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5;
    floatCard.x = done ? floatCard.tx : floatCard.x + dx * k;
    floatCard.y = done ? floatCard.ty : floatCard.y + dy * k;
    placeFloatCard(card);
    floatCard.raf = done || !floatCard.open ? 0 : requestAnimationFrame(flyFloatCard);
}

function moveFloatCard(card, px, py, gap) {
    aimFloatCard(card, px, py, gap);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
        floatCard.x = floatCard.tx;
        floatCard.y = floatCard.ty;
        placeFloatCard(card);
    } else if (!floatCard.raf) {
        floatCard.last = performance.now();
        floatCard.raf = requestAnimationFrame(flyFloatCard);
    }
}

function openFloatCard(card, event) {
    clearTimeout(floatCard.hideTimer);
    const target = event && event.target && event.target.closest && event.target.closest('[onmouseenter^="showUserCard"]');
    const box = target ? target.getBoundingClientRect() : { left: innerWidth / 2, width: 0, top: innerHeight / 2, height: 0 };
    floatCard.touch = matchMedia('(hover: none)').matches;
    const px = floatCard.touch || !event || event.clientX === undefined ? box.left + box.width / 2 : event.clientX;
    const py = floatCard.touch || !event || event.clientY === undefined ? box.top + box.height / 2 : event.clientY;

    if (!floatCard.open) {
        // Arranca pequeña desde el cursor; al pasar de un nombre a otro solo se desliza
        floatCard.x = px - card.offsetWidth / 2;
        floatCard.y = py - card.offsetHeight / 2;
        placeFloatCard(card);
        void card.offsetWidth;
    }
    floatCard.open = true;
    card.classList.add('open');
    moveFloatCard(card, px, py, 20);
}

function hideUserCard() {
    // Pequeña espera para que no parpadee al pasar de un nombre al siguiente
    clearTimeout(floatCard.hideTimer);
    floatCard.hideTimer = setTimeout(() => {
        floatCard.open = false;
        const card = document.getElementById('user-hover-card');
        if (card) card.classList.remove('open');
    }, 140);
}

document.addEventListener('pointermove', (e) => {
    if (!floatCard.open || e.pointerType === 'touch') return;
    // Si la lista se redibujó bajo el cursor, el nombre ya no avisa que se salió: se comprueba aquí
    if (!e.target.closest || !e.target.closest('[onmouseenter^="showUserCard"]')) return hideUserCard();
    moveFloatCard(document.getElementById('user-hover-card'), e.clientX, e.clientY, 20);
});
document.addEventListener('scroll', () => { if (floatCard.open) hideUserCard(); }, { passive: true, capture: true });

function escapeHtml(str) {
    if (typeof str !== 'string') return str;
    return str.replace(/[&<>"']/g, function (m) {
        return {
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#039;'
        }[m];
    });
}

let currentSlide = 0;
const totalSlides = 2;
let carouselInterval = null;

function updateCarousel() {
    const slidesContainer = document.getElementById('carousel-slides');
    const dots = document.querySelectorAll('.carousel-dot');
    
    if (slidesContainer) {
        slidesContainer.style.transform = `translateX(-${currentSlide * 100}%)`;
    }

    dots.forEach((dot, index) => {
        if (index === currentSlide) {
            dot.classList.remove('bg-wine-900');
            dot.classList.add('bg-wine-500', 'w-6');
        } else {
            dot.classList.remove('bg-wine-500', 'w-6');
            dot.classList.add('bg-wine-900', 'w-2.5');
        }
    });
}

function nextSlide() {
    currentSlide = (currentSlide + 1) % totalSlides;
    updateCarousel();
    resetCarouselTimer();
}

function prevSlide() {
    currentSlide = (currentSlide - 1 + totalSlides) % totalSlides;
    updateCarousel();
    resetCarouselTimer();
}

function goToSlide(index) {
    currentSlide = index;
    updateCarousel();
    resetCarouselTimer();
}

function startCarouselTimer() {
    if (carouselInterval) clearInterval(carouselInterval);
    carouselInterval = setInterval(() => {
        nextSlide();
    }, 4000);
}

function resetCarouselTimer() {
    startCarouselTimer();
}

document.addEventListener('DOMContentLoaded', () => {
    const formReg = document.getElementById('form-register');
    if (formReg) formReg.addEventListener('submit', handleRegister);

    const formLog = document.getElementById('form-login');
    if (formLog) formLog.addEventListener('submit', handleLogin);


    initFx();

    document.addEventListener('click', (e) => {
        const btn = document.getElementById('mode-dropdown-btn');
        const menu = document.getElementById('mode-dropdown-menu');
        if (btn && menu && !btn.contains(e.target) && !menu.contains(e.target)) {
            menu.classList.add('hidden');
        }
    });

    fetchUsers().then(() => { renderPublicTiers(); renderHomeStats(); });
    resumeUnsavedEvent();
    applyRoute(); // abre la sección o el torneo que diga el link
    fetchActiveEventFromDB().then(() => {
        renderHomeStats();
    });
    startCarouselTimer();

    // TIEMPO REAL: cada 4 s se pregunta al servidor si algo cambió (/api/sync).
    // Si cambió (torneo, tiers, puntos, etiquetas, historial, en vivo, familias...), se recarga
    // todo y se actualiza la vista abierta. Cada 60 s se recarga igual por seguridad.
    startRealtimeSync();
});
