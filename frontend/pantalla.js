// =====================================================================
//  TRANSMITIR UNA VENTANA DESDE LA PÁGINA
//  Quien transmite comparte una ventana, pestaña o pantalla; los demás la ven en "En vivo".
//  El servidor (backend/pantalla.js) conecta a cada persona con Cloudflare Realtime.
// =====================================================================
const RTC_CONFIG = { iceServers: [{ urls: 'stun:stun.cloudflare.com:3478' }], bundlePolicy: 'max-bundle' };
const CAST_QUALITY = {
    alta: { height: 720, bitrate: 2500000 },
    ahorro: { height: 480, bitrate: 1000000 }
};

const cast = { stream: null, pc: null, session: null, timer: null, starting: false, info: null, retries: 0 };
const watch = { pc: null, run: 0 };
let castReady = null; // true / false = si el servidor lo tiene configurado; 'wait' = consultando

const pause = (ms) => new Promise(r => setTimeout(r, ms));

async function screenApi(path, body, extra = {}) {
    const res = await fetch(`${API_BASE}/live/screen/${path}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}), ...extra
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw Object.assign(new Error(data.error || `Error ${res.status}`), { status: res.status });
    return data;
}

function iceReady(pc) {
    if (pc.iceGatheringState === 'complete') return Promise.resolve();
    return Promise.race([
        new Promise(r => pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') r(); })),
        pause(2000)
    ]);
}

function rtcConnected(pc, ms = 15000) {
    return new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error('El video no pudo conectarse. Puede ser la red o un firewall.')), ms);
        const check = () => {
            if (pc.connectionState === 'connected') { clearTimeout(timer); resolve(); }
            if (pc.connectionState === 'failed' || pc.connectionState === 'closed') { clearTimeout(timer); reject(new Error('Se cortó la conexión del video.')); }
        };
        pc.addEventListener('connectionstatechange', check);
        check();
    });
}

// El audio de un juego va en estéreo y con más calidad que una llamada de voz
function stereoSdp(sdp) {
    const m = /a=rtpmap:(\d+) opus\/48000/i.exec(sdp);
    if (!m) return sdp;
    return sdp.replace(new RegExp(`(a=fmtp:${m[1]} [^\\r\\n]*)`), (line) =>
        /(^|[; ])stereo=/.test(line) ? line : `${line};stereo=1;sprop-stereo=1;maxaveragebitrate=128000`);
}

// ---------------------------------------------------------------------
//  Quien transmite
// ---------------------------------------------------------------------
const canCast = () => !!(navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia && window.RTCPeerConnection);

async function checkCastReady() {
    if (castReady !== null || !isPrivilegedUser()) return;
    castReady = 'wait';
    try {
        const res = await fetch(`${API_BASE}/live/screen`, { cache: 'no-store' });
        if (!res.ok && res.status !== 404) throw new Error(`HTTP ${res.status}`);
        castReady = res.ok && !!(await res.json()).ready;
    } catch (e) {
        setTimeout(() => { if (castReady === 'wait') { castReady = null; renderCastPanel(); } }, 15000); // servidor dormido o sin conexión
    }
    renderCastPanel();
}

function renderCastPanel() {
    const box = document.getElementById('cast-panel');
    if (!box) return;
    checkCastReady();

    let html;
    if (cast.stream) {
        const audio = cast.stream.getAudioTracks().length > 0;
        html = `
            <div class="cast-on">
                <video id="cast-preview" class="cast-preview" muted autoplay playsinline></video>
                <div class="cast-text">
                    <b>${cast.session && !cast.starting ? 'Estás transmitiendo' : 'Conectando…'}</b>
                    <p>${audio ? 'Con audio.' : 'Sin audio: detén y vuelve a transmitir marcando la opción de compartir audio.'} No cierres ni recargues esta pestaña.</p>
                    <button type="button" class="live-btn-primary" onclick="stopCast()"><i class="ph-bold ph-stop-circle"></i> <span>Dejar de transmitir</span></button>
                </div>
            </div>`;
    } else if (!canCast()) {
        html = '<p class="cast-note">Para transmitir una ventana entra desde una computadora con Chrome o Edge.</p>';
    } else if (castReady === false) {
        html = '<p class="cast-note">Falta conectar el servicio de video en el servidor (CF_SFU_APP_ID y CF_SFU_APP_SECRET).</p>';
    } else {
        html = `
            <div class="cast-row">
                <label class="cast-quality">Calidad
                    <select id="cast-quality">
                        <option value="alta">Alta (720p)</option>
                        <option value="ahorro">Para internet lento (480p)</option>
                    </select>
                </label>
                <button type="button" class="live-btn-primary" onclick="startCast()" ${castReady !== true || cast.starting ? 'disabled' : ''}>
                    <i class="ph-bold ph-monitor-play"></i> <span>Transmitir ventana</span>
                </button>
            </div>
            <p class="cast-note">Se usan el nombre, el título y la foto de abajo. Para que se oiga, marca la opción de compartir audio al elegir la ventana. Si no aparece, comparte la pantalla completa.</p>`;
    }
    if (box.dataset.html === html) return;
    box.dataset.html = html;
    box.innerHTML = html;
    const v = document.getElementById('cast-preview');
    if (v) v.srcObject = cast.stream;
}

async function publishCast() {
    const q = CAST_QUALITY[cast.info.quality] || CAST_QUALITY.alta;
    const video = cast.stream.getVideoTracks()[0];
    const audio = cast.stream.getAudioTracks()[0];
    const pc = new RTCPeerConnection(RTC_CONFIG);
    if (cast.pc) cast.pc.close();
    cast.pc = pc;

    const height = video.getSettings().height || q.height;
    const list = [[video, pc.addTransceiver(video, {
        direction: 'sendonly',
        sendEncodings: [{ maxBitrate: q.bitrate, maxFramerate: 30, scaleResolutionDownBy: Math.max(1, height / q.height) }]
    })]];
    if (audio) list.push([audio, pc.addTransceiver(audio, { direction: 'sendonly' })]);

    await pc.setLocalDescription(await pc.createOffer());
    await iceReady(pc);
    const { session, sdp } = await screenApi('publish', {
        sdp: pc.localDescription.sdp, tracks: list.map(([t, tr]) => ({ mid: tr.mid, kind: t.kind }))
    });
    await pc.setRemoteDescription({ type: 'answer', sdp: stereoSdp(sdp) });
    await rtcConnected(pc);
    if (!cast.stream || cast.pc !== pc) return; // se detuvo mientras conectaba

    const live = await screenApi('start', { session, name: cast.info.name, title: cast.info.title, avatar: cast.info.avatar });
    if (!cast.stream || cast.pc !== pc) { screenApi('stop', { session }).catch(() => {}); return; }
    cast.session = session;
    cast.starting = false;
    cast.retries = 0;
    applyLive(live);

    pc.addEventListener('connectionstatechange', () => {
        if (cast.pc === pc && pc.connectionState === 'failed') reconnectCast();
    });
}

// Si se cae internet un momento, vuelve a publicar la misma ventana
async function reconnectCast() {
    if (!cast.stream || cast.starting) return;
    cast.starting = true;
    renderCastPanel();
    while (cast.stream && cast.retries++ < 6) {
        try { return await publishCast(); } catch (e) { await pause(3000); }
    }
    if (cast.stream) {
        stopCast();
        showToast('Se perdió la conexión y la transmisión terminó.', 'error');
    }
}

async function startCast() {
    if (!isPrivilegedUser() || cast.stream || cast.starting) return;
    const name = liveVal('live-name-input') || (state.currentUser && state.currentUser.nickname) || '';
    if (name.length < 2) { alert('Por favor escribe el nombre del streamer.'); return; }
    const avatar = liveVal('live-avatar-input');
    if (avatar && !/^https?:\/\//i.test(avatar)) { alert('El enlace de la foto del streamer no es válido.'); return; }
    const quality = (document.getElementById('cast-quality') || {}).value || 'alta';

    // El navegador solo abre el selector justo después del clic: por eso va antes de cualquier otra cosa
    let stream;
    cast.starting = true;
    try {
        stream = await navigator.mediaDevices.getDisplayMedia({
            video: { displaySurface: 'window', frameRate: { ideal: 30, max: 30 } },
            audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
            systemAudio: 'include', windowAudio: 'window', selfBrowserSurface: 'exclude', surfaceSwitching: 'include'
        });
    } catch (e) {
        cast.starting = false;
        if (e.name !== 'NotAllowedError') showToast('No se pudo capturar la ventana. Prueba con otra o con la pantalla completa.', 'error');
        return;
    }

    if (state.live && state.live.on && !await confirmDialog(`Ahora se muestra "${state.live.name}". ¿Quieres reemplazarla por tu ventana?`, { title: 'Ya hay una transmisión', confirmText: 'Reemplazar' })) {
        stream.getTracks().forEach(t => t.stop());
        cast.starting = false;
        return;
    }

    const video = stream.getVideoTracks()[0];
    video.contentHint = 'motion';
    video.addEventListener('ended', () => { if (cast.stream === stream) stopCast(); }); // "Dejar de compartir" del navegador
    Object.assign(cast, { stream, retries: 0, info: { name, title: liveVal('live-title-input'), avatar, quality } });
    renderCastPanel();

    try {
        await publishCast();
        if (!cast.session) return;
        renderCastPanel();
        clearInterval(cast.timer);
        cast.timer = setInterval(pingCast, 15000);
        showToast(stream.getAudioTracks().length ? '¡Ya estás en vivo para todos!' : 'Estás en vivo, pero sin audio.', stream.getAudioTracks().length ? 'success' : 'warning');
    } catch (e) {
        stopCast();
        showToast(e.message || 'No se pudo iniciar la transmisión.', 'error');
    }
}

async function pingCast() {
    const session = cast.session;
    if (!session || cast.starting) return;
    try {
        await screenApi('ping', { session });
    } catch (e) {
        if (e.status === 409 && cast.session === session) {
            stopCast();
            showToast('Tu transmisión terminó: otro moderador la finalizó o publicó otra.', 'warning');
        }
    }
}

function stopCast() {
    const { stream, pc, session } = cast;
    clearInterval(cast.timer);
    Object.assign(cast, { stream: null, pc: null, session: null, timer: null, starting: false, info: null });
    if (stream) stream.getTracks().forEach(t => t.stop());
    if (pc) pc.close();
    if (session) screenApi('stop', { session }, { keepalive: true }).then(refreshLiveOnly).catch(() => {});
    renderCastPanel();
}

window.addEventListener('beforeunload', (e) => { if (cast.stream) { e.preventDefault(); e.returnValue = ''; } });
window.addEventListener('pagehide', () => { if (cast.stream) stopCast(); });

// ---------------------------------------------------------------------
//  Quien mira
// ---------------------------------------------------------------------
function screenStageHTML() {
    return `
        <div class="live-frame">
            <video id="screen-video" class="screen-video" muted autoplay playsinline></video>
            <p id="screen-status" class="screen-status" role="status">Conectando con la transmisión…</p>
            <button type="button" id="screen-sound" class="screen-sound hidden" onclick="unmuteScreen()"><i class="ph-bold ph-speaker-high"></i> <span>Activar sonido</span></button>
        </div>`;
}

function setScreenStatus(text) {
    const el = document.getElementById('screen-status');
    if (el) { el.textContent = text; el.classList.toggle('hidden', !text); }
}

function unmuteScreen() {
    const v = document.getElementById('screen-video');
    if (!v) return;
    v.muted = false;
    v.volume = 1;
    v.play().catch(() => {});
    document.getElementById('screen-sound').classList.add('hidden');
}

function fullScreen() {
    const v = document.getElementById('screen-video');
    if (!v) return;
    if (v.requestFullscreen) v.requestFullscreen().catch(() => {});
    else if (v.webkitEnterFullscreen) v.webkitEnterFullscreen(); // iPhone
}

function stopWatching() {
    watch.run++;
    if (watch.pc) watch.pc.close();
    watch.pc = null;
}

// Se llama cuando el reproductor ya está en pantalla
async function watchScreen(screen) {
    stopWatching();
    const run = watch.run;
    const video = document.getElementById('screen-video');
    if (!video) return;

    if (cast.stream && cast.session === screen.id) { // quien transmite ve su propia ventana, sin sonido para no hacer eco
        video.srcObject = cast.stream;
        setScreenStatus('');
        return;
    }

    for (let attempt = 0; run === watch.run; attempt++) {
        try {
            await connectViewer(screen, video, run);
            return;
        } catch (e) {
            if (run !== watch.run) return;
            if (e.status === 404) { setScreenStatus('La transmisión terminó.'); refreshLiveOnly(); return; }
            if (attempt >= 5) { setScreenStatus('No se pudo cargar el video. Recarga la página o prueba con otra red.'); return; }
            setScreenStatus('Reconectando…');
            await pause(1500 * (attempt + 1));
        }
    }
}

async function connectViewer(screen, video, run) {
    const { viewer, sdp } = await screenApi('watch');
    if (run !== watch.run) return;
    if (watch.pc) watch.pc.close();
    const pc = watch.pc = new RTCPeerConnection(RTC_CONFIG);
    const stream = new MediaStream();
    pc.addEventListener('track', (e) => { stream.addTrack(e.track); });

    await pc.setRemoteDescription({ type: 'offer', sdp });
    const answer = await pc.createAnswer();
    await pc.setLocalDescription({ type: 'answer', sdp: stereoSdp(answer.sdp) });
    await iceReady(pc);
    await screenApi('answer', { viewer, sdp: pc.localDescription.sdp });
    await rtcConnected(pc);
    if (run !== watch.run) return;

    video.srcObject = stream;
    video.play().catch(() => {});
    setScreenStatus('');
    const sound = document.getElementById('screen-sound');
    if (sound) sound.classList.toggle('hidden', !(screen.audio && video.muted));

    pc.addEventListener('connectionstatechange', () => {
        if (run !== watch.run || watch.pc !== pc || pc.connectionState !== 'failed') return;
        setScreenStatus('Reconectando…');
        watchScreen(screen);
    });
}
