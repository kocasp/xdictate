// The tour: while the text scrolls, a copy of the program works through the same scene. The texts are what the program
// really writes for such words. Every scene starts from a complete state, so it can be entered from either side.
(() => {
  const $ = (s) => document.querySelector(s), all = (s) => [...document.querySelectorAll(s)];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, mac = /Mac|iPhone|iPad/.test(navigator.platform);
  const stage = $('.stage'), bar = $('.bar'), panel = $('.panel'), draft = $('#draft'), status = $('#status'), landed = $('#landed'), written = $('#written'), spoken = $('#spoken'), inner = $('.prefs-in');
  if (mac) for (const k of all('kbd[data-mac]')) k.textContent = k.dataset.mac;
  for (const k of all('[data-key]')) k.textContent = mac ? k.dataset.mac : k.dataset.key;

  const REPORT = ['Płuca bez zmian ogniskowych.', 'W płacie dolnym płuca prawego guzek wielkości 7 x 9 mm.', 'Jamy opłucnowe bez płynu.', 'Serce niepowiększone.'], ADDED = ' Wskazana kontrola TK.';
  const text = REPORT.join('\n'), edited = [REPORT[0], REPORT[1] + ADDED, ...REPORT.slice(2)].join('\n');
  const TEMPLATE = 'Wątroba niepowiększona, jednorodna.\nPęcherzyk żółciowy bez złogów.\nTrzustka i śledziona bez zmian.\n\nNerki:\n- prawa bez zastoju,\n- lewa bez zastoju.';
  const WORDS = 'Primovist\nLI-RADS\nsekwencja TWIST';

  let run = 0; // the scene that may still change things
  const span = (t, cls) => Object.assign(document.createElement('span'), { textContent: t, className: cls });
  const caret = () => Object.assign(document.createElement('i'), { className: 'caret' });
  const app = (state, say) => { bar.dataset.state = state; status.textContent = say; };
  const lit = (name) => { inner.parentElement.classList.toggle('dim', !!name); for (const f of all('.prefs .f')) f.classList.toggle('lit', !!f.closest(`[data-for="${name}"]`));
    const t = name && $(`.prefs [data-for="${name}"]`), room = Math.max(0, inner.scrollHeight - inner.parentElement.clientHeight + (name === 'templates' ? 200 : 0)); const y = t ? (t.getBoundingClientRect().top - inner.getBoundingClientRect().top) / (inner.getBoundingClientRect().width / inner.offsetWidth) : 0; inner.style.transform = `translateY(${-Math.min(room, Math.max(0, y - 74))}px)`; };
  const view = (v, speech = false) => { stage.dataset.view = v; stage.classList.toggle('speech', speech); };
  const hint = mac ? 'Dyktuj: ⌘ ⇧ Spacja' : 'Dyktuj: Ctrl Shift Spacja';

  const SCENES = {
    async speak(wait, alive) {
      view('work'); landed.textContent = ''; panel.className = 'panel shut draft'; draft.replaceChildren(); app('idle', hint);
      if (still) { panel.className = 'panel draft'; draft.textContent = text; app('recording', 'Nagrywam 0:12'); return; }
      for (;;) {
        await wait(700); const keys = all('[data-scene="speak"] kbd'); keys.forEach((k) => k.classList.add('down')); await wait(260); keys.forEach((k) => k.classList.remove('down'));
        const t0 = performance.now(); let voice = 0; app('recording', 'Nagrywam 0:00');
        const meter = setInterval(() => { if (!alive() || bar.dataset.state !== 'recording') return clearInterval(meter); const s = (performance.now() - t0) / 1000 | 0; status.textContent = `Nagrywam 0:${String(s).padStart(2, '0')}`; bar.style.setProperty('--lv', voice * (.45 + Math.random() * .55)); }, 90);
        await wait(500); panel.className = 'panel draft';
        for (const [i, line] of REPORT.entries()) {
          voice = 1; const g = span('', 'ghost'); if (i) draft.append('\n'); draft.append(g);
          for (const w of line.split(' ')) { g.textContent += (g.textContent ? ' ' : '') + w.replace(/./g, () => 'aeouwzrnkm'[Math.random() * 10 | 0]); await wait(95 + w.length * 16); }
          voice = .06; await wait(320); g.replaceWith(span(line, 'w')); await wait(260);
        }
        await wait(4200); panel.className = 'panel shut draft'; await wait(500); draft.replaceChildren(); app('idle', hint); bar.style.setProperty('--lv', 0);
      }
    },
    async review(wait) {
      view('work'); landed.textContent = ''; panel.className = 'panel draft'; draft.textContent = text; app('finishing', 'Rozpoznaję mowę…'); if (still) { panel.className = 'panel'; draft.textContent = edited; app('idle', 'Sprawdź i popraw tekst'); return; }
      await wait(1500); panel.className = 'panel'; draft.replaceChildren(...REPORT.flatMap((l, i) => [...(i ? ['\n'] : []), span(l, 'w')])); app('idle', 'Sprawdź i popraw tekst'); await wait(1300);
      const typed = span('', ''), before = REPORT.slice(0, 2).join('\n'), after = '\n' + REPORT.slice(2).join('\n'); draft.replaceChildren(before, typed, caret(), after); await wait(700);
      for (const c of ADDED) { typed.textContent += c; await wait(48 + Math.random() * 50); }
    },
    async insert(wait) {
      view('work'); landed.textContent = ''; panel.className = 'panel'; draft.textContent = edited; app('idle', 'Sprawdź i popraw tekst');
      if (!still) { await wait(1000); const press = [...all('[data-scene="insert"] kbd'), $('#paste')]; press.forEach((k) => k.classList.add('down')); await wait(280); press.forEach((k) => k.classList.remove('down')); app('idle', 'Wklejam…'); await wait(180); }
      panel.className = 'panel shut'; view('done'); await wait(420); landed.textContent = edited; await wait(700); app('idle', hint);
    },
    async templates(wait) {
      const box = $('#templates'); view('prefs', true); lit('templates'); box.textContent = TEMPLATE; written.textContent = '';
      const say = 'wątroba niepowiększona jednorodna, pęcherzyk żółciowy bez złogów, trzustka i śledziona bez zmian, nerki prawa bez zastoju, lewa bez zastoju'; spoken.textContent = '';
      if (!still) { await wait(700); for (const w of say.split(' ')) { spoken.textContent += (spoken.textContent ? ' ' : '') + w; await wait(75); } await wait(500); } else spoken.textContent = say;
      written.replaceChildren(span(TEMPLATE, 'w'));
    },
    async words(wait) {
      const box = $('#words'); view('prefs'); lit('words'); box.textContent = ''; if (still) { box.textContent = WORDS; return; }
      box.classList.add('edit'); const t = span('', ''); box.append(t, caret()); await wait(800); for (const c of WORDS) { t.textContent += c; await wait(c === '\n' ? 380 : 62 + Math.random() * 45); }
    },
    async signs(wait) {
      const a = $('#sw1'), b = $('#sw2'), off = 'Wnioski dwukropek nowa linia bez cech rozsiewu', on = 'Wnioski:\nBez cech rozsiewu.'; view('prefs', true); lit('signs'); b.classList.add('yes'); spoken.textContent = 'wnioski dwukropek nowa linia bez cech rozsiewu kropka';
      if (still) { a.classList.add('yes'); written.textContent = on; return; }
      for (;;) { a.classList.remove('yes'); written.textContent = off + ' kropka'; await wait(2300); a.classList.add('yes'); await wait(220); written.replaceChildren(span(on, 'w')); await wait(4200); }
    },
    async shortcuts() { view('prefs'); lit('shortcuts'); },
  };

  function play(name) {
    const id = ++run, alive = () => id === run, over = Symbol(); for (const e of all('kbd.down, #paste.down')) e.classList.remove('down'); $('#words').classList.remove('edit'); if (name !== 'words') $('#words').textContent = WORDS; $('#templates').textContent = TEMPLATE; $('#sw1').classList.add('yes'); $('#sw2').classList.add('yes');
    const wait = (ms) => new Promise((ok, no) => setTimeout(() => (alive() ? ok() : no(over)), still ? 0 : ms));
    SCENES[name](wait, alive).catch((e) => { if (e !== over) throw e; });
  }
  let now = null; const steps = all('article');
  const seen = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting && e.target !== now) { now = e.target; for (const s of steps) s.classList.toggle('on', s === now); play(now.dataset.scene); } }, { rootMargin: innerWidth <= 760 ? '-72% 0px -27% 0px' : '-50% 0px -49% 0px' });
  steps.forEach((s) => seen.observe(s)); steps[0].classList.add('on'); view('work'); panel.className = 'panel shut draft'; app('idle', hint);
  new IntersectionObserver(([e]) => { if (!e.isIntersecting) { run++; now = null; } }).observe($('#tour')); // off the screen: rest
})();
