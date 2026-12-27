// =====================================================================
//  LINKS: cada sección y cada torneo tiene su propia dirección
//    /torneos/copa-navidad-mjl2x4ab            el torneo
//    /torneos/copa-navidad-mjl2x4ab/playoff    una parte del torneo
//  El torneo se reconoce por el código del final: si le cambian el nombre,
//  los links ya enviados siguen funcionando.
//  vercel.json hace que todas estas direcciones carguen index.html.
// =====================================================================
const VIEW_PATHS = {
    'view-home': '/',
    'view-tiers': '/ranking',
    'view-events': '/torneos',
    'view-event-history': '/historial',
    'view-live': '/en-vivo',
    'view-login': '/iniciar-sesion',
    'view-register': '/registro',
    'view-profile-card': '/perfil',
    'view-profile-edit': '/perfil/editar',
    'view-tournaments': '/control-torneos',
    'view-admin': '/admin'
};
const VIEW_TITLES = {
    'view-tiers': 'Ranking', 'view-events': 'Torneos', 'view-event-history': 'Historial',
    'view-live': 'En vivo', 'view-login': 'Iniciar sesión', 'view-register': 'Registro',
    'view-profile-card': 'Mi perfil', 'view-profile-edit': 'Editar perfil',
    'view-tournaments': 'Control de torneos', 'view-admin': 'Panel admin'
};
const EVENT_SECTIONS = { rondas: 'Rondas', tabla: 'Tabla', playoff: 'Play off' };
const ADMIN_SECTIONS = {
    'en-vivo': 'En vivo', puntos: '7AU Points', ajustes: 'Modos, Tiers y familias',
    cuentas: 'Cuentas', usuarios: 'Usuarios'
};
const HOME_TITLE = document.title;

let linkEventId = null;      // torneo que se está viendo en /torneos (en curso o ya finalizado)
let linkSegment = '';        // lo que decía el link, por si aún no se sabe el nombre del torneo
let eventSection = null;     // parte del torneo suizo que se está viendo (null = todo)
let adminSection = null;     // parte del panel admin (null = todo)
let pendingTab = null;       // pestaña del ranking pedida por el link, hasta que carguen los modos
let returnPath = null;       // a dónde volver después de iniciar sesión
let eventListLoaded = false; // ya se sabe qué torneos están en curso
let historyLoaded = false;   // ya se sabe qué torneos terminaron
let routing = false;         // se está abriendo un link: la dirección no se toca todavía
let routeSeq = 0;
let linkRetry = null;

function slugify(text) {
    return String(text || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
        .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/, '');
}

function findEventInfo(id) {
    const same = (e) => e && String(e.id) === String(id);
    return [state.activeEvent, ...state.activeEvents, ...state.eventHistory].find(same) || null;
}

// "evt-1766700000000" => código corto; cualquier otro id va completo después de "~"
function eventSegment(id) {
    const info = findEventInfo(id);
    if (!info && linkSegment && String(id) === String(linkEventId)) return encodeURIComponent(linkSegment).replace(/%7E/gi, '~');
    const name = slugify(info && info.title) || 'torneo';
    const num = /^evt-([1-9]\d{11,13})$/.exec(id);
    return num ? `${name}-${Number(num[1]).toString(36)}` : `${name}~${encodeURIComponent(id)}`;
}

function eventIdFromSegment(seg) {
    const cut = seg.indexOf('~');
    if (cut >= 0) return seg.slice(cut + 1) || seg;
    const code = seg.split('-').pop();
    return /^[0-9a-z]{7,9}$/.test(code) ? 'evt-' + parseInt(code, 36) : seg;
}

const eventPath = (id, view = 'view-events') => `${VIEW_PATHS[view]}/${eventSegment(id)}`;

function cleanPath(path) {
    return path.replace(/\/{2,}/g, '/').replace(/(.)\/$/, '$1');
}

// Dirección => qué hay que mostrar (null = no existe)
function parsePath(path) {
    let parts;
    try { parts = cleanPath(path).split('/').filter(Boolean).map(decodeURIComponent); } catch (e) { return null; }
    if (parts.length === 0 || (parts.length === 1 && parts[0] === 'index.html')) return { view: 'view-home' };
    const exact = Object.keys(VIEW_PATHS).find(v => VIEW_PATHS[v] === '/' + parts.join('/'));
    if (exact) return { view: exact };

    const [base, item, sub] = parts;
    if (base === 'torneos' && parts.length <= 3 && (!sub || EVENT_SECTIONS[sub])) {
        return { view: 'view-events', eventId: eventIdFromSegment(item), segment: item, section: sub || null };
    }
    if (parts.length !== 2) return null;
    if (base === 'control-torneos') {
        return item === 'nuevo' ? { view: 'view-tournaments', create: true }
            : { view: 'view-tournaments', eventId: eventIdFromSegment(item), segment: item };
    }
    if (base === 'ranking') return { view: 'view-tiers', tab: slugify(item) };
    if (base === 'admin' && ADMIN_SECTIONS[item]) return { view: 'view-admin', admin: item };
    return null;
}

// Lo que se está mostrando => su dirección
function currentPath() {
    const view = currentViewId();
    const base = VIEW_PATHS[view] || '/';
    if (view === 'view-events') {
        const id = linkEventId || (state.activeEvent && state.activeEvent.id);
        return id ? eventPath(id) + (eventSection ? '/' + eventSection : '') : base;
    }
    if (view === 'view-tournaments') {
        if (creatingEvent) return base + '/nuevo';
        return state.activeEvent ? eventPath(state.activeEvent.id, view) : base;
    }
    if (view === 'view-tiers') {
        if (pendingTab) return `${base}/${pendingTab}`;
        const i = state.tabs.findIndex(t => t.id === activeTabId);
        return i > 0 && slugify(state.tabs[i].name) ? `${base}/${slugify(state.tabs[i].name)}` : base;
    }
    if (view === 'view-admin' && adminSection) return `${base}/${adminSection}`;
    return base;
}

// Pone en la barra la dirección de lo que se ve. replace = false agrega un paso para "Atrás".
function syncUrl(replace = true) {
    if (routing) return;
    const view = currentViewId();
    const evt = view === 'view-events' && linkEventId ? findEventInfo(linkEventId) : null;
    const name = (evt && evt.title) || VIEW_TITLES[view];
    document.title = name ? `${name} - 7AU ESPORTS` : HOME_TITLE;

    const path = currentPath();
    if (path === cleanPath(location.pathname)) return;
    history[replace ? 'replaceState' : 'pushState'](null, '', path);
}

function goPath(path, replace = false) {
    if (path !== location.pathname) history[replace ? 'replaceState' : 'pushState'](null, '', path);
    return applyRoute();
}

// Abre lo que diga la barra de direcciones (al entrar, con "Atrás" y al tocar un link)
async function applyRoute() {
    const seq = ++routeSeq;
    let route = parsePath(location.pathname);
    if (!route) {
        showToast('Esa página no existe. Te llevamos al inicio.', 'warning');
        route = { view: 'view-home' };
    }
    // El link del panel compartido con un jugador abre la vista pública del mismo torneo
    if (route.view === 'view-tournaments' && route.eventId && !isPrivilegedUser()) route.view = 'view-events';
    if (state.currentUser && (route.view === 'view-login' || route.view === 'view-register')) route = { view: 'view-home' };

    routing = true;
    const isEvents = route.view === 'view-events';
    const openId = state.activeEvent && state.activeEvent.id;
    // /torneos a secas muestra la lista; admin y moderador conservan el torneo que tienen abierto
    const leave = openId && (route.eventId ? route.eventId !== openId : (isEvents && !isPrivilegedUser()));
    if (leave) {
        const left = await leaveOpenEvent();
        if (seq !== routeSeq) return;
        if (!left) { // queda un cambio sin guardar: se sigue en el mismo torneo
            routing = false;
            syncUrl();
            return;
        }
    }

    linkEventId = isEvents ? route.eventId || null : null;
    linkSegment = isEvents ? route.segment || '' : '';
    eventSection = route.section || null;
    adminSection = route.admin || null;
    pendingTab = route.tab || null;
    creatingEvent = false;
    if (route.eventId) openEventId = route.eventId;
    else if (isEvents && !state.activeEvent) openEventId = null;
    if (route.view === 'view-tiers' && !route.tab && state.tabs.length) activeTabId = state.tabs[0].id;

    const loading = navigateTo(route.view, true);
    if (route.eventId) autoOpenEvent = false; // si ya no existe, no se salta a otro torneo
    routing = false;
    document.documentElement.classList.remove('abriendo-link');

    if (route.view === 'view-tournaments' && isPrivilegedUser()) {
        if (route.create) return startCreatingEvent();
        if (route.eventId) {
            await loading;
            if (seq !== routeSeq || state.activeEvent || !eventListLoaded) return;
            if (findEventInfo(route.eventId)) return goPath(eventPath(route.eventId), true); // ya terminó
            showToast('Ese torneo ya no está en curso.', 'info');
        }
    }
    syncUrl();
}

window.addEventListener('popstate', () => {
    if (cleanPath(location.pathname) !== currentPath()) applyRoute();
});

// Links internos: cambian de sección sin recargar. Con Ctrl o clic central abren otra pestaña.
document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest && e.target.closest('a[data-ir]');
    if (!a) return;
    e.preventDefault();
    if (a.dataset.ir === 'torneo') openTournament(a.dataset.id);
    else if (a.dataset.ir === 'seccion') setEventSection(a.dataset.id || null);
    else if (a.dataset.ir === 'admin') setAdminSection(a.dataset.id || null);
    else goPath(a.getAttribute('href'));
});

// Después de iniciar sesión se vuelve a donde estaba
function afterLogin(defaultView) {
    const path = returnPath;
    returnPath = null;
    if (path && path !== '/') goPath(path);
    else navigateTo(defaultView);
}

// ---------------------------------------------------------------------
//  Copiar link
// ---------------------------------------------------------------------
async function copyEventLink(id, section = '') {
    const url = location.origin + eventPath(id) + (section ? '/' + section : '');
    try {
        await navigator.clipboard.writeText(url);
        showToast('Link del torneo copiado.', 'success');
    } catch (e) {
        promptDialog('Copia el link del torneo:', url, { title: 'Link del torneo', confirmText: 'Listo' });
    }
}

function copyLinkButton(id, section = '') {
    return `<button type="button" class="link-copy" onclick="copyEventLink('${escapeHtml(id)}', '${section || ''}')">
                <i class="ph-bold ph-link"></i><span>Copiar link</span>
            </button>`;
}

function sectionTabs(kind, sections, active, pathOf) {
    const tab = (key, label) => `
        <a href="${escapeHtml(pathOf(key))}" data-ir="${kind}" data-id="${key}" class="sec-tab ${key === (active || '') ? 'active' : ''}"
           ${key === (active || '') ? 'aria-current="page"' : ''}>${label}</a>`;
    return tab('', 'Todo') + Object.keys(sections).map(k => tab(k, sections[k])).join('');
}

// ---------------------------------------------------------------------
//  Partes de un torneo
// ---------------------------------------------------------------------
const isSwissEvent = (evt) => !!evt && (!evt.type || evt.type === 'SWISS');

// Barra sobre el torneo: sus partes (solo el suizo tiene varias) y el botón para copiar
function eventBarHTML(evt) {
    return `
        <div class="sec-bar">
            <nav class="sec-tabs" aria-label="Partes del torneo">
                ${isSwissEvent(evt) ? sectionTabs('seccion', EVENT_SECTIONS, eventSection, k => eventPath(evt.id) + (k ? '/' + k : '')) : ''}
            </nav>
            ${copyLinkButton(evt.id, eventSection)}
        </div>`;
}

function setEventSection(section) {
    if (section === eventSection) return;
    eventSection = section;
    renderUserEventsView(true);
    syncUrl(false);
}

function swissSectionHTML(evt) {
    const inPlayoffs = evt.status === 'PLAYOFFS' || evt.status === 'FINISHED';
    if (eventSection === 'tabla') {
        return `<h4 class="sec-title">Tabla de Posiciones</h4>${inPlayoffs ? swissStandingsHTML(evt) : swissRankingHTML(evt)}`;
    }
    if (eventSection === 'playoff') {
        return inPlayoffs
            ? `<h4 class="sec-title">Llaves de PlayOffs</h4>${directOpenRoundsHTML(evt)}${renderPlayoffsBracketHTML(evt, false)}`
            : emptyStateHTML('ph-trophy', 'El play off aún no empieza', 'Las llaves aparecerán aquí cuando terminen las rondas del suizo.');
    }
    return (evt.swissRounds || []).map((round, i) => `
        <div>
            <h4 class="sec-title">Ronda ${i + 1}${round.currentSong ? `: <span class="sec-song">${escapeHtml(round.currentSong)}</span>` : ''}</h4>
            ${swissMatchesHTML(round, i, false)}
        </div>`).reverse().join('') || emptyStateHTML('ph-hourglass', 'Aún no hay rondas', 'Aparecerán aquí cuando empiece el torneo.');
}

// El link apunta a un torneo que no está en curso: finalizado, inexistente o aún cargando
function linkedEventHTML() {
    const back = `<a href="/torneos" data-ir="" class="link-copy"><i class="ph-bold ph-arrow-left"></i><span>Ver los torneos</span></a>`;
    const idx = state.eventHistory.findIndex(e => String(e.id) === String(linkEventId));
    if (idx >= 0) {
        eventSection = null;
        return `<div class="sec-bar">${back}</div>${safeHistoryCard(state.eventHistory[idx], idx)}`;
    }
    if (!eventListLoaded || !historyLoaded) {
        clearTimeout(linkRetry);
        linkRetry = setTimeout(async () => { // el servidor puede tardar en despertar
            if (!linkEventId || state.activeEvent || !isViewOpen('view-events')) return;
            await Promise.all([fetchUsers(), fetchActiveEventFromDB()]);
            if (isViewOpen('view-events')) { renderUserEventsView(true); syncUrl(); }
        }, 5000);
        return '<p class="ev-hint" role="status">Abriendo el torneo…</p><div class="skeleton h-56"></div>';
    }
    return emptyStateHTML('ph-link-break', 'No encontramos ese torneo', 'Puede que lo hayan eliminado o que el link esté incompleto.', back);
}

// ---------------------------------------------------------------------
//  Partes del panel admin
// ---------------------------------------------------------------------
function renderAdminSections() {
    const nav = document.getElementById('admin-sections');
    if (!nav) return;
    nav.innerHTML = sectionTabs('admin', ADMIN_SECTIONS, adminSection, k => '/admin' + (k ? '/' + k : ''));
    document.querySelectorAll('#view-admin [data-parte]').forEach(el => {
        el.classList.toggle('sec-off', !!adminSection && el.dataset.parte !== adminSection);
    });
}

function setAdminSection(section) {
    if (section === adminSection) return;
    adminSection = section;
    renderAdminSections();
    syncUrl(false);
}

// Pestaña del ranking pedida por el link
function resolvePendingTab() {
    if (!pendingTab || state.tabs.length === 0) return;
    const tab = state.tabs.find(t => slugify(t.name) === pendingTab);
    activeTabId = (tab || state.tabs[0]).id;
    pendingTab = null;
}
