// =====================================================================
//  BARRA DE RITMO (portada): minijuego de flechas + barra espaciadora.
//  No guarda nada en el servidor; el récord queda en este navegador.
// =====================================================================
(function () {
    const box = document.getElementById('rhythm');
    if (!box) return;

    const BPM = 100;
    const MEASURE = 4 * 60000 / BPM;   // la bola cruza la barra en 4 tiempos
    const HIT = 0.75;                  // zona de golpe: cuarto tiempo
    const LEVELS = [3, 4, 5, 6, 7];    // flechas de cada compás
    const DIRS = ['left', 'down', 'up', 'right'];
    const KEYS = { ArrowLeft: 'left', ArrowDown: 'down', ArrowUp: 'up', ArrowRight: 'right' };
    const JUDGES = [['Perfect', 55, 1000], ['Great', 110, 600], ['Cool', 180, 300], ['Bad', 270, 100]];

    const $ = (s) => box.querySelector(s);
    const notes = $('.rh-notes'), ball = $('.rh-ball'), judge = $('.rh-judge'), info = $('.rh-info');
    const play = $('.rh-play'), mute = $('.rh-mute');

    let run = null;      // partida en curso
    let sound = true;
    let audio = null;

    const readBest = () => { try { return parseInt(localStorage.getItem('uh_ritmo_record'), 10) || 0; } catch (e) { return 0; } };
    const saveBest = (n) => { try { localStorage.setItem('uh_ritmo_record', n); } catch (e) { /* sin almacenamiento */ } };
    const fmt = (n) => n.toLocaleString('es-PE');

    function tick(freq, ms) {
        if (!sound || !audio) return;
        const t = audio.currentTime;
        const osc = audio.createOscillator(), gain = audio.createGain();
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.12, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + ms / 1000);
        osc.connect(gain).connect(audio.destination);
        osc.start(t);
        osc.stop(t + ms / 1000);
    }

    function drawNotes(seq, done) {
        notes.innerHTML = seq.map((d, i) =>
            `<span class="rh-note ${i < done ? 'hit' : ''}"><i class="ph-bold ph-arrow-${d}"></i></span>`).join('');
    }

    function showJudge(name) {
        judge.textContent = name;
        judge.className = 'rh-judge ' + name.toLowerCase();
        void judge.offsetWidth;            // reinicia la animación
        judge.classList.add('pop');
    }

    function nextMeasure(now) {
        run.level++;
        if (run.level >= LEVELS.length) return finish();
        run.start = now;
        run.beat = -1;
        run.done = 0;
        run.judged = false;
        run.seq = Array.from({ length: LEVELS[run.level] }, () => DIRS[Math.floor(Math.random() * 4)]);
        drawNotes(run.seq, 0);
        info.textContent = `Compás ${run.level + 1} de ${LEVELS.length}`;
    }

    function score(name, points) {
        run.judged = true;
        run.points += points;
        run.perfects += name === 'Perfect' ? 1 : 0;
        showJudge(name);
    }

    function frame(now) {
        if (!run) return;
        if (!box.offsetParent) return stop();          // se cambió de sección
        const p = (now - run.start) / MEASURE;
        const beat = Math.floor(p * 4);
        if (beat !== run.beat && beat < 4) {
            run.beat = beat;
            tick(beat === 3 ? 880 : 440, 70);
        }
        ball.style.left = Math.min(p, 1) * 100 + '%';
        if (!run.judged && (p - HIT) * MEASURE > JUDGES[3][1]) score('Miss', 0);
        if (p >= 1) nextMeasure(now);
        if (run) run.raf = requestAnimationFrame(frame);
    }

    function press(dir) {
        if (!run || run.judged) return;
        if (dir !== 'space') {
            if (run.done >= run.seq.length) return;
            run.done = dir === run.seq[run.done] ? run.done + 1 : 0;   // un error reinicia la secuencia
            drawNotes(run.seq, run.done);
            return;
        }
        const off = Math.abs((performance.now() - run.start) - HIT * MEASURE);
        const j = run.done === run.seq.length && JUDGES.find(x => off <= x[1]);
        if (j) { score(j[0], j[2] * run.seq.length / 5); tick(1320, 120); }
        else score('Miss', 0);
    }

    function begin() {
        try {
            audio = audio || new (window.AudioContext || window.webkitAudioContext)();
            audio.resume();
        } catch (e) { audio = null; }
        play.blur();
        play.querySelector('span').textContent = 'Detener';
        box.classList.add('playing');
        judge.textContent = '';
        run = { level: -1, points: 0, perfects: 0 };
        nextMeasure(performance.now());
        run.raf = requestAnimationFrame(frame);
    }

    function stop() {
        if (run) cancelAnimationFrame(run.raf);
        run = null;
        box.classList.remove('playing');
        ball.style.left = '';
        play.querySelector('span').textContent = 'Jugar';
        info.textContent = idleText();
        judge.textContent = '';
        drawNotes(['left', 'up', 'right', 'down', 'left'], 0);
    }

    function finish() {
        const points = Math.round(run.points), perfects = run.perfects, best = readBest();
        stop();
        if (points > best) saveBest(points);
        judge.className = 'rh-judge perfect pop';
        judge.textContent = fmt(points);
        info.textContent = `${perfects} Perfect de ${LEVELS.length}. ` +
            (points > best ? '¡Nuevo récord!' : `Tu récord es ${fmt(best)}.`);
        play.querySelector('span').textContent = 'Jugar otra vez';
    }

    function idleText() {
        const best = readBest();
        return best ? `Tu récord es ${fmt(best)}.` : 'Son 5 compases, cada vez con más flechas.';
    }

    play.addEventListener('click', () => (run ? stop() : begin()));
    mute.addEventListener('click', () => {
        sound = !sound;
        mute.setAttribute('aria-pressed', String(!sound));
        mute.title = mute.ariaLabel = sound ? 'Quitar sonido' : 'Activar sonido';
        mute.querySelector('i').className = `ph-bold ${sound ? 'ph-speaker-high' : 'ph-speaker-slash'}`;
    });
    box.querySelectorAll('[data-dir]').forEach(b =>
        b.addEventListener('pointerdown', (e) => { e.preventDefault(); press(b.dataset.dir); }));
    document.addEventListener('keydown', (e) => {
        if (!run) return;
        if (e.key === 'Escape') return stop();
        const dir = KEYS[e.key] || (e.code === 'Space' ? 'space' : null);
        if (!dir) return;
        e.preventDefault();                // que las flechas no muevan la página
        if (!e.repeat) press(dir);
    });

    stop();
})();
