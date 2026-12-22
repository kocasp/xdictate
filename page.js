(() => {
  // Set this to the installer page when the first version is out; the button and the text change by themselves.
  const DOWNLOAD = '';
  const $ = (s) => document.querySelector(s), root = document.documentElement, X = window.XRay || { mouse: [0, 0], still: true, level: 0 };
  if (DOWNLOAD) { $('#download').href = DOWNLOAD; $('#download').textContent = 'Pobierz xdictate'; $('#release').textContent = 'macOS i Windows'; }

  // ---------- the preloader: the wave settles, the name appears, then the page ----------
  const pause = (ms) => new Promise((r) => setTimeout(r, X.still ? 0 : ms));
  const shown = (X.ready || Promise.resolve()).then(async () => {
    const bars = [...document.querySelectorAll('#load i')], now = bars.map((b) => getComputedStyle(b).height);
    bars.forEach((b, i) => { b.style.animation = 'none'; b.style.height = now[i]; }); bars[0].offsetHeight; bars.forEach((b) => { b.style.height = ''; });
    root.classList.add('whole'); await pause(1500);
    X.open?.(); root.classList.replace('loading', 'leaving'); pause(750).then(() => root.classList.remove('leaving', 'whole'));
  });

  // ---------- the pointer stirs the picture ----------
  addEventListener('pointermove', (e) => { X.mouse = [e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1]; X.touched = true; }, { passive: true });

  // ---------- dictation: the vessels glow with the voice ----------
  // Every pair is what the program really writes for these words.
  const LINES = [
    ['guzek wielkości', 'siedem na dziewięć milimetrów', '7 x 9 mm'],
    ['zmiana ogniskowa', 'trzy na cztery centymetry', '3 x 4 cm'],
    ['torbiel o średnicy', 'dwanaście milimetrów', '12 mm'],
  ];
  const said = $('#said'), wait = (ms) => new Promise((r) => setTimeout(r, ms));
  let voice = 0;
  const word = (text, cls = '') => { const s = document.createElement('span'); s.textContent = text; s.className = cls; said.append(s, ' '); return s; };
  const cap = (t) => t[0].toUpperCase() + t.slice(1);
  async function speak(text, num) {
    const all = text.split(' ').map((w) => word(w, num ? 'num' : ''));
    for (const s of all) { s.classList.add('on'); voice = .55 + Math.random() * .45; await wait(130 + s.textContent.length * 34); voice = .1; await wait(50); }
    return all;
  }
  (async () => {
    if (X.still) { word(cap(LINES[0][0]), 'on'); word(LINES[0][2], 'got'); return; }
    await shown; await wait(1400);
    for (let i = 0; ; i = (i + 1) % LINES.length) {
      const [start, spoken, written] = LINES[i]; said.textContent = ''; await wait(300);
      await speak(cap(start)); const n = await speak(spoken, true); voice = 0; await wait(500);
      n.forEach((s) => s.classList.remove('on')); await wait(190); n.forEach((s) => { s.nextSibling?.remove(); s.remove(); });
      word(written, 'got'); await wait(2600);
    }
  })();

  let level = 0;
  (function tick() {
    const goal = X.still ? 0 : voice * (.7 + Math.random() * .3) * .7;
    level += (goal - level) * (goal > level ? .5 : .16); X.level = level; root.style.setProperty('--level', level.toFixed(3)); requestAnimationFrame(tick);
  })();
})();
