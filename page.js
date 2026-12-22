(() => {
  // Set this to the installer page when the first version is out; the button and the text change by themselves.
  const DOWNLOAD = '';
  const $ = (s) => document.querySelector(s), root = document.documentElement, X = window.XRay || { view: {}, window: [], mouse: [0, 0], still: true, level: 0 };
  if (DOWNLOAD) { $('#download').href = DOWNLOAD; $('#download').textContent = 'Pobierz xdictate'; $('#release').textContent = 'Na macOS i Windows.'; }

  // ---------- each screen has its own projection and window ----------
  const views = [...document.querySelectorAll('section')].map((el) => ({ el, yaw: +el.dataset.yaw, dist: +el.dataset.dist, x: +el.dataset.x, y: +el.dataset.y, wl: el.dataset.wl.split(',').map(Number) }));
  const user = [0, 0]; // window/level the visitor dragged
  const ease = (t) => t * t * (3 - 2 * t);
  function place() {
    const mid = scrollY + innerHeight / 2, c = views.map((v) => v.el.offsetTop + v.el.offsetHeight / 2);
    let i = 0; while (i < c.length - 2 && mid > c[i + 1]) i++;
    const t = ease(Math.max(0, Math.min(1, (mid - c[i]) / (c[i + 1] - c[i])))), a = views[i], b = views[i + 1], mix = (p, q) => p + (q - p) * t;
    const phone = innerWidth <= 760, tall = Math.max(1, .92 / (innerWidth / innerHeight));
    Object.assign(X.view, { yaw: mix(a.yaw, b.yaw), dist: mix(a.dist, b.dist) * Math.min(1.75, tall), x: phone ? 0 : mix(a.x, b.x), y: mix(a.y, b.y) - (phone ? .42 : 0) });
    X.window[0] = Math.max(.05, Math.min(1.2, mix(a.wl[0], b.wl[0]) + user[1])); X.window[1] = Math.max(.12, Math.min(2.2, mix(a.wl[1], b.wl[1]) + user[0]));
    const end = views[views.length - 1].el.getBoundingClientRect(); root.style.setProperty('--wide', Math.max(0, Math.min(1, 1 - end.top / innerHeight)).toFixed(3));
  }
  addEventListener('scroll', place, { passive: true }); addEventListener('resize', place); place();

  // ---------- window/level by dragging, negative with I, as in a DICOM viewer ----------
  let drag = null, hide;
  addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse' && e.button === 0 && !e.target.closest('a,button')) { drag = [e.clientX, e.clientY, ...user]; } });
  addEventListener('pointermove', (e) => {
    X.mouse = [e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1];
    if (!drag) return;
    user[0] = Math.max(-1, Math.min(1.2, drag[2] + (e.clientX - drag[0]) / innerWidth * 1.8)); user[1] = Math.max(-.7, Math.min(.7, drag[3] + (e.clientY - drag[1]) / innerHeight * 1.2)); place();
    getSelection().removeAllRanges(); const o = $('#wl'); o.textContent = `W ${Math.round(X.window[1] * 2000)}  L ${Math.round(X.window[0] * 1000 - 500)}`; o.classList.add('on'); clearTimeout(hide); hide = setTimeout(() => o.classList.remove('on'), 1100);
  });
  addEventListener('pointerup', () => { drag = null; }); addEventListener('blur', () => { drag = null; });
  const negative = () => { const on = root.classList.toggle('neg'); X.inv = on ? 1 : 0; $('#invert').setAttribute('aria-pressed', on); };
  $('#invert').addEventListener('click', negative);
  addEventListener('keydown', (e) => { if (e.key.toLowerCase() === 'i' && !e.metaKey && !e.ctrlKey && !e.altKey) negative(); });

  // ---------- dictation: the current word widens, its sound runs down the ribs ----------
  // Every pair is what the program really writes for these words.
  const LINES = [
    ['guzek wielkości', 'siedem na dziewięć milimetrów', '7 x 9 mm'],
    ['zmiana ogniskowa', 'trzy na cztery centymetry', '3 x 4 cm'],
    ['torbiel o średnicy', 'dwanaście milimetrów', '12 mm'],
  ];
  const said = $('#said'), wait = (ms) => new Promise((r) => setTimeout(r, ms));
  let visible = false, voice = 0, mic = null;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: .3 }).observe($('#mowa'));
  const word = (text, cls = '') => { const s = document.createElement('span'); s.textContent = text; s.className = cls; said.append(s, ' '); return s; };
  const cap = (t) => t[0].toUpperCase() + t.slice(1);
  async function speak(text, num) {
    const all = text.split(' ').map((w) => word(w, num ? 'num' : ''));
    for (const s of all) { s.classList.add('now'); voice = .55 + Math.random() * .45; await wait(150 + s.textContent.length * 38); s.classList.replace('now', 'past'); voice = .1; await wait(60); }
    return all;
  }
  (async () => {
    if (X.still) { word(cap(LINES[0][0]), 'past'); word(LINES[0][2], 'num got'); return; }
    for (let i = 0; ; i = (i + 1) % LINES.length) {
      while (!visible) await wait(200);
      const [start, spoken, written] = LINES[i]; said.textContent = ''; await wait(300);
      await speak(cap(start)); const n = await speak(spoken, true); voice = 0; await wait(420);
      n.forEach((s) => { s.classList.remove('past'); s.classList.add('fold'); }); await wait(330); n.forEach((s) => s.remove());
      const g = word(written, 'num got');
      g.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 300 100" preserveAspectRatio="none"><path pathLength="1" d="M212 7C120-3 14 11 7 50C1 91 118 99 190 95C262 90 301 66 292 41C283 14 190 3 92 13"/></svg>');
      await wait(2600);
    }
  })();

  // ---------- the visitor's own voice; nothing is recorded or sent ----------
  const btn = $('#mic'), note = $('#micnote');
  const stop = () => { mic.stream.getTracks().forEach((t) => t.stop()); mic.ctx.close(); mic = null; btn.textContent = 'Włącz mikrofon'; btn.setAttribute('aria-pressed', 'false'); };
  btn.addEventListener('click', async () => {
    if (mic) return stop();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true }), ctx = new AudioContext(), an = ctx.createAnalyser(); an.fftSize = 1024;
      ctx.createMediaStreamSource(stream).connect(an); mic = { stream, ctx, an, buf: new Float32Array(an.fftSize) }; note.textContent = ''; btn.textContent = 'Wyłącz mikrofon'; btn.setAttribute('aria-pressed', 'true');
    } catch { note.textContent = 'Przeglądarka nie dała dostępu do mikrofonu. Możesz go włączyć przy adresie strony.'; }
  });

  let level = 0;
  (function tick() {
    let goal;
    if (mic) { mic.an.getFloatTimeDomainData(mic.buf); let s = 0; for (const v of mic.buf) s += v * v; goal = Math.min(1.25, Math.sqrt(s / mic.buf.length) * 9); }
    else if (visible) goal = voice * (.7 + Math.random() * .3);
    else goal = X.still ? 0 : Math.max(0, Math.sin(performance.now() / 390) * Math.sin(performance.now() / 1270)) * .30; // quiet pulse
    level += (goal - level) * (goal > level ? .5 : .16); X.level = level; requestAnimationFrame(tick);
  })();
})();
