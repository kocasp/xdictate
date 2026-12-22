(() => {
  // Set this to the installer page when the first version is out; the button and the text change by themselves.
  const DOWNLOAD = '';
  const $ = (s) => document.querySelector(s), root = document.documentElement, X = window.XRay || { view: {}, window: [], mouse: [0, 0], still: true, level: 0 };
  if (DOWNLOAD) { $('#download').href = DOWNLOAD; $('#download').textContent = 'Pobierz xdictate'; $('#release').textContent = 'macOS i Windows'; }

  // ---------- the pointer and the wheel turn the patient ----------
  let turn = 0;
  function place() {
    const phone = innerWidth <= 760, narrow = Math.max(1, 1.45 / (innerWidth / innerHeight));
    Object.assign(X.view, { yaw: turn + X.mouse[0] * (X.still ? 0 : .75), pitch: X.mouse[1] * (X.still ? 0 : .16), dist: phone ? 7 : 3.7 * Math.min(1.35, narrow), x: phone ? 0 : .42, y: phone ? -.95 : .06 });
  }
  X.window[0] = .50; X.window[1] = 1.0;
  addEventListener('pointermove', (e) => { X.mouse = [e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1]; place(); }, { passive: true });
  addEventListener('wheel', (e) => { if (e.ctrlKey || document.documentElement.scrollHeight > innerHeight + 2) return; turn += e.deltaY * .0016; place(); }, { passive: true });
  addEventListener('resize', place); place();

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
  let voice = 0, mic = null;
  const word = (text, cls = '') => { const s = document.createElement('span'); s.textContent = text; s.className = cls; said.append(s, ' '); return s; };
  const cap = (t) => t[0].toUpperCase() + t.slice(1);
  async function speak(text, num) {
    const all = text.split(' ').map((w) => word(w, num ? 'num' : ''));
    for (const s of all) { s.classList.add('on'); voice = .55 + Math.random() * .45; await wait(130 + s.textContent.length * 34); voice = .1; await wait(50); }
    return all;
  }
  (async () => {
    if (X.still) { word(cap(LINES[0][0]), 'on'); word(LINES[0][2], 'got'); return; }
    await wait(1400);
    for (let i = 0; ; i = (i + 1) % LINES.length) {
      const [start, spoken, written] = LINES[i]; said.textContent = ''; await wait(300);
      await speak(cap(start)); const n = await speak(spoken, true); voice = 0; await wait(500);
      n.forEach((s) => s.classList.remove('on')); await wait(190); n.forEach((s) => { s.nextSibling?.remove(); s.remove(); });
      word(written, 'got'); await wait(2600);
    }
  })();

  // ---------- the visitor's own voice; nothing is recorded or sent ----------
  const btn = $('#mic'), note = $('#micnote');
  const stop = () => { mic.stream.getTracks().forEach((t) => t.stop()); mic.ctx.close(); mic = null; note.textContent = ''; btn.setAttribute('aria-pressed', 'false'); };
  btn.addEventListener('click', async () => {
    if (mic) return stop();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true }), ctx = new AudioContext(), an = ctx.createAnalyser(); an.fftSize = 1024;
      ctx.createMediaStreamSource(stream).connect(an); mic = { stream, ctx, an, buf: new Float32Array(an.fftSize) }; note.textContent = 'Mów, żebra poruszają się w rytm Twojego głosu. Dźwięk zostaje w przeglądarce.'; btn.setAttribute('aria-pressed', 'true');
    } catch { note.textContent = 'Przeglądarka nie dała dostępu do mikrofonu. Możesz go włączyć przy adresie strony.'; }
  });

  let level = 0;
  (function tick() {
    let goal;
    if (mic) { mic.an.getFloatTimeDomainData(mic.buf); let s = 0; for (const v of mic.buf) s += v * v; goal = Math.min(1.25, Math.sqrt(s / mic.buf.length) * 9); }
    else goal = X.still ? 0 : voice * (.7 + Math.random() * .3) * .7;
    level += (goal - level) * (goal > level ? .5 : .16); X.level = level; root.style.setProperty('--level', level.toFixed(3)); requestAnimationFrame(tick);
  })();
})();
