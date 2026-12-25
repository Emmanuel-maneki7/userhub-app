// =====================================================================
//  MARCOS DE AVATAR Y 7AU POINTS
//  Los colores y animaciones están en marcos.css. Para agregar un marco:
//  1) súmalo a FRAMES aquí, 2) sus colores en marcos.css,
//  3) su id en FRAME_IDS del servidor (backend/server.js).
// =====================================================================
const FRAMES = [
    { id: 'sombra', name: 'Sombra', fx: 'smoke' },
    { id: 'rosa', name: 'Rosa neón', fx: 'spin' },
    { id: 'azul', name: 'Azul eléctrico', fx: 'spin' },
    { id: 'morado', name: 'Morado galaxia', fx: 'orbit' },
    { id: 'fuego', name: 'Fuego', fx: 'flicker' },
    { id: 'oro', name: 'Oro', fx: 'shine' },
    { id: 'esmeralda', name: 'Esmeralda', fx: 'pulse' },
    { id: 'hielo', name: 'Hielo', fx: 'twinkle' },
    { id: 'arcoiris', name: 'Arcoíris', fx: 'spin' },
    { id: 'plata', name: 'Plata lunar', fx: 'shine' },
    { id: 'aurora', name: 'Aurora', fx: 'pulse' },
    { id: 'atardecer', name: 'Atardecer', fx: 'spin' },
    { id: 'sangre', name: 'Sangre', fx: 'smoke' },
    { id: 'toxico', name: 'Tóxico', fx: 'flicker' },
    { id: 'sakura', name: 'Sakura', fx: 'bloom' },
    { id: 'cerezo-hielo', name: 'Cerezo de hielo', fx: 'bloom' },
    { id: 'medianoche', name: 'Medianoche', fx: 'twinkle' }
];
const frameById = (id) => FRAMES.find(f => f.id === id);

let shop = null;        // { points, frame, owned, price } de la cuenta con sesión iniciada
let shopBusy = false;

// Marco que lleva un usuario. Acepta el id de la cuenta o el de un inscrito ("usr-12")
function frameOf(id) {
    const key = String(id).replace(/^usr-/, '');
    const user = state.users.find(u => String(u.id) === key);
    return (user && user.frame) || null;
}

// Avatar con marco. Si no lleva ninguno, devuelve el avatar normal (fallback).
function framedAvatar(frameId, url, size, fallback = '') {
    const f = frameById(frameId);
    if (!f) return fallback;
    const small = size < 40; // en tamaños chicos el marco va fijo: hay muchos en pantalla a la vez
    return `<span class="fr ${small ? 'fr-sm' : 'fx-' + f.fx}${f.fx === 'bloom' ? ' fr-bloom' : ''}" data-frame="${f.id}" style="--s:${size}px" title="Marco ${escapeHtml(f.name)}">` +
        `${small ? '' : '<span class="fr-glow"></span>'}<span class="fr-ring"></span><img src="${escapeHtml(url)}" onerror="this.src='https://i.imgur.com/6VBx3io.png'" alt="">` +
        `${f.fx === 'bloom' ? '<span class="fr-deco"></span>' : ''}${small ? '' : '<span class="fr-fx"></span>'}</span>`;
}

// Decoración de toda la tarjeta, a juego con el marco que lleva el jugador:
// borde animado, cuatro esquinas y el efecto propio de cada marco (marcos.css, "DECORACIÓN DE TARJETA").
// Las esquinas se dibujan en un lienzo de 120; la esquina de la tarjeta queda en (17,17).
const CARD_CORNERS = {
    voluta: '<g fill="none" stroke-linecap="round"><path stroke-width="5" d="M13 112C6 74 12 40 17 17C40 12 74 6 112 13"/>' +
        '<path stroke-width="3.4" d="M15 70C38 72 52 56 43 43C37 35 25 40 29 48M70 15C72 38 56 52 43 43"/>' +
        '<path stroke-width="2.6" d="M13 96C27 98 35 88 30 80M96 13C98 27 88 35 80 30"/></g>' +
        '<path d="M17 2L32 17L17 32L2 17Z"/><circle cx="48" cy="48" r="3.6"/><circle cx="13" cy="113" r="3.4"/><circle cx="113" cy="13" r="3.4"/>',
    punta: '<path d="M8 118L15 78L3 88L12 52L1 56L10 26L0 0L26 10L56 1L52 12L88 3L78 15L118 8L72 26L77 36L50 27L56 52L36 36L52 56L27 50L36 77L26 72Z"/>',
    cristal: '<path d="M17 17L4 60L13 108L25 62Z"/><path d="M17 17L60 4L108 13L62 25Z"/><path d="M17 17L30 46L58 58L46 30Z"/><path d="M17 17L24 60L40 84L36 52Z"/><path d="M17 17L60 24L84 40L52 36Z"/><path d="M22 22L2 2L10 24Z"/><path d="M22 22L2 2L24 10Z"/>'
};
const CARD_STYLE = {
    sombra: 'punta', azul: 'punta', fuego: 'punta', sangre: 'punta', toxico: 'punta', hielo: 'cristal', medianoche: 'cristal'
};
let cardDecoN = 0;

function cardDeco(frameId, cls = '') {
    const f = frameById(frameId);
    if (!f) return '';
    const gid = `cdg${++cardDecoN}`;
    const art = f.fx === 'bloom' ? '<i class="cd-art"></i>' :
        `<i class="cd-art"><svg width="120" height="120" viewBox="0 0 120 120"><defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1">` +
        `<stop offset="0" class="s2"/><stop offset=".35" class="s1"/><stop offset=".6" class="s2"/><stop offset="1" class="s3"/></linearGradient></defs>` +
        `<g fill="url(#${gid})" stroke="url(#${gid})" stroke-width=".8" stroke-linejoin="round">${CARD_CORNERS[CARD_STYLE[f.id] || 'voluta']}</g></svg></i>`;
    return `<div class="cd cd-${f.fx} ${cls}" data-frame="${f.id}" aria-hidden="true"><span class="cd-glow"></span><span class="cd-ring"></span><span class="cd-fx"></span>` +
        `${[1, 2, 3, 4].map(n => `<span class="cd-c cd-c${n}">${art}</span>`).join('')}</div>`;
}

// Al descargar la carta: el generador de imágenes no dibuja degradados circulares ni colores
// heredados dentro de un SVG, así que en la copia se reemplazan por equivalentes fijos.
function freezeCardDeco(doc) {
    const live = document.querySelector('#profile-collectible > .cd');
    const deco = doc.querySelector('#profile-collectible > .cd');
    if (!live || !deco) return;
    const css = getComputedStyle(live);
    const c = n => css.getPropertyValue(`--c${n}`).trim();
    deco.querySelectorAll('.cd-glow, .cd-fx').forEach(el => el.remove());
    deco.querySelectorAll('.cd-art').forEach(el => { el.style.animation = 'none'; });
    [1, 2, 3].forEach(n => deco.querySelectorAll(`.s${n}`).forEach(s => s.setAttribute('stop-color', c(n))));
    deco.querySelector('.cd-ring').remove();
    ['left:0;right:0;top:0;height:5px', 'left:0;right:0;bottom:0;height:5px', 'left:0;top:0;bottom:0;width:5px', 'right:0;top:0;bottom:0;width:5px'].forEach((pos, i) => {
        const bar = doc.createElement('span');
        bar.style.cssText = `position:absolute;${pos};background:linear-gradient(${i < 2 ? 90 : 180}deg, ${c(1)}, ${c(2)}, ${c(3)}, ${c(2)}, ${c(1)})`;
        deco.prepend(bar);
    });
}

const hasShopAccount = () => !!(state.currentUser && Number(state.currentUser.id) > 0);
const fmt7au = (n) => Number(n || 0).toLocaleString('es-PE');

async function shopRequest(path, method = 'GET', body) {
    const res = await fetch(`${API_BASE}/shop/${path}`, {
        method,
        cache: 'no-store',
        ...(body && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || (res.status === 404 ? 'La tienda aún no está disponible en el servidor.' : `Error ${res.status}`));
    return data;
}

async function loadShop() {
    if (!hasShopAccount()) { shop = null; return; }
    const uid = state.currentUser.id;
    try {
        const data = await shopRequest('me');
        if (!state.currentUser || state.currentUser.id !== uid) return;
        const gained = shop && shop.uid === uid ? data.points - shop.points : 0;
        shop = { ...data, uid };
        if (gained > 0 && !shopBusy) showToast(`Recibiste ${fmt7au(gained)} 7AU Points.`, 'success');
    } catch (err) {
        console.error('No se pudo cargar la tienda:', err);
        if (!shop || shop.uid !== uid) shop = { uid, error: err.message };
    }
}

async function refreshShop() {
    await loadShop();
    if (isViewOpen('view-profile-card')) renderFrameShop();
}

function renderFrameShop() {
    const box = document.getElementById('frame-shop');
    if (!box) return;
    if (!hasShopAccount()) {
        box.innerHTML = state.currentUser
            ? '<div class="shop-box"><p class="shop-note">La cuenta Admin reparte los 7AU Points desde el Panel Admin, pero no usa marcos.</p></div>'
            : '';
        return;
    }
    if (!shop) { box.innerHTML = '<div class="skeleton h-40"></div>'; return; }
    if (shop.error) {
        box.innerHTML = `<div class="shop-box"><p class="shop-note">${escapeHtml(shop.error)}</p>
            <button type="button" class="btn btn-ghost" onclick="refreshShop()">Volver a intentar</button></div>`;
        return;
    }

    const url = state.currentUser.avatar || 'https://i.imgur.com/6VBx3io.png';
    const plain = `<span class="fr-none"><img src="${escapeHtml(url)}" onerror="this.src='https://i.imgur.com/6VBx3io.png'" alt=""></span>`;
    const owned = FRAMES.filter(f => shop.owned.includes(f.id));
    const forSale = FRAMES.filter(f => !shop.owned.includes(f.id));
    const missing = shop.price - shop.points;

    const mine = (id, name, preview) => {
        const on = (shop.frame || null) === id;
        return `
            <div class="shop-item ${on ? 'on' : ''}">
                ${preview}
                <b>${escapeHtml(name)}</b>
                <button type="button" onclick="equipFrame(${id ? `'${id}'` : 'null'})" ${on ? 'disabled' : ''}>${on ? 'Puesto' : (id ? 'Usar' : 'Quitar marco')}</button>
                ${id ? seeCardBtn(id) : ''}
            </div>`;
    };

    box.innerHTML = `
        <div class="shop-box">
            <div class="shop-wallet">
                <div>
                    <h3>7AU Points</h3>
                    <p class="shop-note">Los entregan el administrador y los moderadores. Cada marco cuesta ${fmt7au(shop.price)} e incluye la decoración de toda la tarjeta.</p>
                </div>
                <span class="shop-points">${fmt7au(shop.points)}</span>
            </div>
        </div>

        <div class="shop-box">
            <h3>Mis marcos</h3>
            ${owned.length === 0
                ? '<p class="shop-note">Aún no tienes marcos. Los que compres aparecerán aquí.</p>'
                : `<div class="shop-grid">
                    ${mine(null, 'Sin marco', plain)}
                    ${owned.map(f => mine(f.id, f.name, framedAvatar(f.id, url, 84))).join('')}
                   </div>`}
        </div>

        <div class="shop-box">
            <h3>Tienda de marcos</h3>
            ${forSale.length === 0 ? '<p class="shop-note">Ya tienes todos los marcos.</p>' : `
                <div class="shop-grid">
                    ${forSale.map(f => `
                        <div class="shop-item">
                            ${framedAvatar(f.id, url, 84)}
                            <b>${escapeHtml(f.name)}</b>
                            <button type="button" class="buy" onclick="buyFrame('${f.id}')" ${missing > 0 ? 'disabled' : ''}>
                                ${missing > 0 ? `Te faltan ${fmt7au(missing)}` : `Comprar por ${fmt7au(shop.price)}`}
                            </button>
                            ${seeCardBtn(f.id)}
                        </div>`).join('')}
                </div>`}
        </div>`;
}

const seeCardBtn = (id) => `<button type="button" class="see" onclick="previewCard('${id}')">Ver tarjeta</button>`;

// Muestra la carta del jugador con un marco puesto, sin comprarlo ni cambiar nada
function previewCard(startId) {
    const card = document.getElementById('profile-collectible');
    if (!card || !shop) return;
    const back = document.activeElement;
    const url = state.currentUser.avatar || 'https://i.imgur.com/6VBx3io.png';
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay card-preview';
    overlay.innerHTML = `
        <div class="cp-box" role="dialog" aria-modal="true" aria-labelledby="cp-name">
            <div class="cp-stage"></div>
            <div class="cp-nav">
                <button type="button" data-go="-1" aria-label="Marco anterior"><i class="ph-bold ph-caret-left"></i></button>
                <h3 id="cp-name" aria-live="polite"></h3>
                <button type="button" data-go="1" aria-label="Marco siguiente"><i class="ph-bold ph-caret-right"></i></button>
            </div>
            <div class="cp-actions">
                <button type="button" class="modal-btn modal-cancel" data-close>Cerrar</button>
                <button type="button" class="modal-btn modal-ok" data-act></button>
            </div>
        </div>`;
    const stage = overlay.querySelector('.cp-stage');
    const act = overlay.querySelector('[data-act]');
    let i = Math.max(0, FRAMES.findIndex(f => f.id === startId));

    const fit = () => {
        const c = stage.firstElementChild;
        const s = Math.min(1, (window.innerHeight - 210) / c.offsetHeight);
        c.style.scale = s;
        stage.style.height = `${c.offsetHeight * s}px`;
    };
    const draw = () => {
        const f = FRAMES[i];
        const copy = card.cloneNode(true);
        copy.removeAttribute('id');
        copy.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'));
        copy.querySelectorAll('.cd, .collectible-hint').forEach(el => el.remove());
        copy.classList.remove('tilt');
        copy.classList.add('has-deco');
        copy.inert = true;
        copy.insertAdjacentHTML('afterbegin', cardDeco(f.id));
        const avatar = copy.querySelector('.collectible-avatar');
        avatar.classList.add('has-frame');
        avatar.innerHTML = framedAvatar(f.id, url, 128);
        stage.replaceChildren(copy);
        overlay.querySelector('#cp-name').textContent = f.name;

        const missing = shop.price - shop.points;
        const mine = shop.owned.includes(f.id);
        const on = shop.frame === f.id;
        act.disabled = on || (!mine && missing > 0);
        act.textContent = on ? 'Puesto' : mine ? 'Usar' : missing > 0 ? `Te faltan ${fmt7au(missing)}` : `Comprar por ${fmt7au(shop.price)}`;
        fit();
    };
    const go = (n) => { i = (i + n + FRAMES.length) % FRAMES.length; draw(); };
    const close = () => {
        document.removeEventListener('keydown', onKey);
        window.removeEventListener('resize', fit);
        overlay.remove();
        if (back && back.isConnected) back.focus({ preventScroll: true });
    };
    const onKey = (e) => {
        if (e.key === 'Escape') close();
        else if (e.key === 'ArrowLeft') go(-1);
        else if (e.key === 'ArrowRight') go(1);
    };
    overlay.addEventListener('click', (e) => {
        const nav = e.target.closest('[data-go]');
        if (nav) return go(Number(nav.dataset.go));
        if (e.target === overlay || e.target.closest('[data-close]')) return close();
        if (e.target.closest('[data-act]')) {
            const f = FRAMES[i];
            close();
            shop.owned.includes(f.id) ? equipFrame(f.id) : buyFrame(f.id);
        }
    });
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', fit);
    document.body.appendChild(overlay);
    draw();
    overlay.querySelector('[data-close]').focus({ preventScroll: true });
}

// Refleja el marco nuevo en toda la página sin esperar al servidor
function applyMyFrame() {
    const me = state.users.find(u => String(u.id) === String(state.currentUser.id));
    if (me) me.frame = shop.frame;
    renderNavActions();
    renderProfileCard();
}

async function shopAction(run) {
    if (shopBusy || !shop) return;
    shopBusy = true;
    try {
        const uid = state.currentUser.id;
        const data = await run();
        if (!data) return;
        shop = { ...data.state, uid };
        applyMyFrame();
        showToast(data.message, 'success');
    } catch (err) {
        showToast(err.message || 'No se pudo completar la acción.', 'error');
        await loadShop();
        renderFrameShop();
    } finally {
        shopBusy = false;
    }
}

function buyFrame(id) {
    const f = frameById(id);
    return shopAction(async () => {
        const ok = await openModal({
            title: `Comprar "${f.name}"`,
            message: `Cuesta ${fmt7au(shop.price)} 7AU Points y te quedarán ${fmt7au(shop.points - shop.price)}. Se guardará en tu inventario.`,
            confirmText: 'Comprar'
        });
        if (!ok) return null;
        return { state: await shopRequest('buy', 'POST', { frame: id }), message: `Compraste el marco "${f.name}" y ya lo llevas puesto.` };
    });
}

function equipFrame(id) {
    return shopAction(async () => ({
        state: await shopRequest('frame', 'PUT', { frame: id }),
        message: id ? `Ahora llevas el marco "${frameById(id).name}".` : 'Te quitaste el marco.'
    }));
}

// ---------------------------------------------------------------------
//  PANEL ADMIN: repartir 7AU Points (admin y moderadores)
// ---------------------------------------------------------------------
async function renderPointsAdmin() {
    const box = document.getElementById('points-admin');
    if (!box) return;
    box.classList.toggle('hidden', !isPrivilegedUser());
    if (!isPrivilegedUser()) return;

    const select = document.getElementById('points-user');
    const current = select.value;
    select.innerHTML = '<option value="">Elige un jugador...</option>' + state.users
        .slice().sort((a, b) => String(a.nickname).localeCompare(String(b.nickname)))
        .map(u => `<option value="${u.id}">${escapeHtml(u.nickname)}</option>`).join('');
    select.value = current;

    const lists = document.getElementById('points-lists');
    try {
        const { wallets, log } = await shopRequest('points');
        const name = (id) => { const u = state.users.find(x => x.id === id); return u ? u.nickname : 'Cuenta eliminada'; };
        lists.innerHTML = `
            <div>
                <h4>Saldos</h4>
                ${wallets.length ? `<ul class="points-list">${wallets.map(w => `<li><span>${escapeHtml(name(w.userId))}</span><b>${fmt7au(w.points)}</b></li>`).join('')}</ul>`
                    : '<p class="shop-note">Todavía nadie tiene puntos.</p>'}
            </div>
            <div>
                <h4>Últimos movimientos</h4>
                ${log.length ? `<ul class="points-list">${log.map(l => `
                    <li>
                        <span>${escapeHtml(name(l.userId))}<small>${escapeHtml(l.reason || (l.amount > 0 ? 'Entrega' : 'Descuento'))}${l.givenBy ? `, por ${escapeHtml(l.givenBy)}` : ''}, ${new Date(l.createdAt).toLocaleDateString('es-PE')}</small></span>
                        <b class="${l.amount > 0 ? 'plus' : 'minus'}">${l.amount > 0 ? '+' : '−'}${fmt7au(Math.abs(l.amount))}</b>
                    </li>`).join('')}</ul>` : '<p class="shop-note">Sin movimientos.</p>'}
            </div>`;
    } catch (err) {
        lists.innerHTML = `<p class="shop-note">${escapeHtml(err.message)}</p>`;
    }
}

async function givePoints(sign) {
    const userId = Number(document.getElementById('points-user').value);
    const input = document.getElementById('points-amount');
    const reason = document.getElementById('points-reason');
    const amount = parseInt(input.value, 10);
    if (!userId) return showToast('Elige a un jugador.', 'warning');
    if (!(amount > 0)) return showToast('Escribe cuántos puntos, por ejemplo 100.', 'warning');

    const buttons = document.querySelectorAll('#points-admin .points-actions button');
    buttons.forEach(b => { b.disabled = true; });
    try {
        const { points } = await shopRequest('points', 'POST', { userId, amount: sign * amount, reason: reason.value.trim() });
        const user = state.users.find(u => u.id === userId);
        showToast(`${sign > 0 ? 'Entregaste' : 'Quitaste'} ${fmt7au(amount)} 7AU Points a ${user ? user.nickname : 'la cuenta'}. Ahora tiene ${fmt7au(points)}.`, 'success');
        input.value = '';
        reason.value = '';
        await renderPointsAdmin();
    } catch (err) {
        showToast(err.message, 'error');
    } finally {
        buttons.forEach(b => { b.disabled = false; });
    }
}
