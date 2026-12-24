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
            </div>`;
    };

    box.innerHTML = `
        <div class="shop-box">
            <div class="shop-wallet">
                <div>
                    <h3>7AU Points</h3>
                    <p class="shop-note">Los entregan el administrador y los moderadores. Cada marco cuesta ${fmt7au(shop.price)}.</p>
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
                        </div>`).join('')}
                </div>`}
        </div>`;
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
