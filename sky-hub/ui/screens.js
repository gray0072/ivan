'use strict';

// Sky Hub — the screens over the map (SPEC.md › Screens): the start menu (the language switcher, Continue with the
// saved airport's name, country, rank and money, New game, the difficulty remembered, Sound On / Off, How to play,
// the records), the pause (Continue, Sound, Main menu) and the "start a new airport?" question; plus the keyboard in
// them: the arrows move the focus between the visible buttons, Space / Enter press the focused or the default one.
// game.js wires the buttons to the flow; ui/newgame.js is the New game panel shown through `show('newGame')`, and
// the big screens of the game (ui/airlines.js, ui/finance.js, ui/people.js's cards) are panels here too, shown through
// `show('airlines')`, `show('finance')` (🪙 Money), `show('services')`, `show('programmes')` (round 7 · group В), `show('people')`. Session 4: the records are objects (months and real time to
// each rank, Ranks.recordText), the pause has Saves (round 7 · group В: no Finance, the money chip is on the HUD), and the panels of ui/development.js, ui/ranks.js and
// ui/checkpoints.js (`development`, `rank`, `saves`, `bankrupt`). Session 5: How to play is its own panel (`help`, from
// the menu and the pause), the pause shows the Pace (its icon, PACE_ICON, and why, Month.paceInfo) with the speed to go on at, and
// the First-game hints switch (ui/hints.js) sits beside Sound on both.

const DIFFICULTY_NAMES = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };
const DIFFICULTY_TEXT = {
  easy: 'More money at the start and patient airlines; six months in the red before the owner steps in.',
  medium: 'The airport as it is meant to be: enough money for a small airport and its first months.',
  hard: 'Little money: the smallest airport needs every coin and a loan; three months in the red at most (the first is forgiven if the bank can still lend enough).'
};

// (round 5 · H9) said wherever the start loan is: the 20-odd M of the start is only the beginning
const LOAN_LATER = 'Later you will borrow more: the loan has a ceiling set by your years of earnings.';

// (round 7 · Ж, docs/game-ui.md rule 7) the numbers of How to play's static texts (index.html, data-i18n-params), from constants.js
I18N.params.helpTeams = () => ({ a: LEVEL_RANK[1], b: LEVEL_RANK[2] });
I18N.params.helpZones = () => ({ n: APPROACH_LEN, k: RUNWAY_STRIP });

const Screens = (() => {
  const overlay = document.getElementById('overlay');
  const panels = {
    menu: document.getElementById('menu'),
    newGame: document.getElementById('newGamePanel'),
    pause: document.getElementById('pausePanel'),
    confirm: document.getElementById('confirmPanel'),
    airlines: document.getElementById('airlinesPanel'),
    finance: document.getElementById('financePanel'),
    services: document.getElementById('servicesPanel'),
    programmes: document.getElementById('progPanel'),
    people: document.getElementById('peoplePanel'),
    development: document.getElementById('devPanel'),
    rank: document.getElementById('rankPanel'),
    changes: document.getElementById('changesPanel'),
    saves: document.getElementById('savesPanel'),
    bankrupt: document.getElementById('bankruptPanel'),
    help: document.getElementById('helpPanel')
  };
  let current = null;

  function show(name) {
    overlay.style.display = 'flex';
    for (const k in panels) panels[k].hidden = k !== name;
    current = name;
    if (name === 'menu') renderMenu();
    if (name === 'pause') renderPause();
    if (name === 'help') renderHelp();
    syncSound();
    if (typeof Hints !== 'undefined') Hints.sync();
    overlay.scrollTop = 0;
    panels[name].scrollTop = 0;
  }
  function hide() {
    overlay.style.display = 'none';
    current = null;
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  }

  // a row of Easy / Medium / Hard toggles; picking one remembers it
  function diffRow(el, textEl) {
    const d0 = Settings.difficulty();
    el.innerHTML = DIFFICULTY_ORDER.map((d) =>
      '<button class="btn toggle' + (d === d0 ? ' on' : '') + '" data-diff="' + d + '">' + tr(DIFFICULTY_NAMES[d]) + '</button>').join('');
    if (textEl) textEl.textContent = tr(DIFFICULTY_TEXT[d0]);
  }
  overlay.addEventListener('click', (e) => {
    const b = e.target.closest('[data-diff]');
    if (b && !b.closest('#newGamePanel')) { Settings.setDifficulty(b.dataset.diff); diffRow(document.getElementById('menuDiff'), document.getElementById('menuDiffText')); }
    const s = e.target.closest('[data-sound]');
    if (s) { ensureAudio(); setSound(s.dataset.sound === 'on'); syncSound(); Sfx.click(); }
  });
  // round 3 · U11: a button pressed by the mouse or a finger does not keep the focus: Space would press it again (the Sound and hint
  // toggles of the pause) instead of Continue / the stop-time key. A keyboard press (detail 0) keeps its focus for the arrows.
  document.addEventListener('click', (e) => {
    const b = e.detail > 0 && e.target.closest && e.target.closest('button');
    if (b) setTimeout(() => { if (document.activeElement === b) b.blur(); }, 0);
  });
  function syncSound() {
    document.querySelectorAll('[data-sound]').forEach((b) => b.classList.toggle('on', (b.dataset.sound === 'on') === soundOn));
  }

  // the saved airport in one line: name (code) · country · rank · money · month
  function saveLine(g) {
    const r = RANKS[(g.rank || 1) - 1];
    return tr('{name} ({code}) · {country} · rank {n} {rank} · 🪙 {money} · {date}', {
      name: g.name, code: g.code, country: tr(COUNTRIES[g.country].name), n: g.rank || 1, rank: tr(r.name),
      money: fmtMoney(g.money), date: Calendar.label(g.month)
    });
  }
  let savedCache = null;
  function renderMenu() {
    savedCache = Store.loadGame();
    const box = document.getElementById('continueBox');
    box.hidden = !savedCache;
    if (savedCache) document.getElementById('saveInfo').textContent = saveLine(savedCache);
    document.getElementById('newBtn').classList.toggle('default', !savedCache);
    renderBroken();
    diffRow(document.getElementById('menuDiff'), document.getElementById('menuDiffText'));
    const rec = Store.records();
    const rows = DIFFICULTY_ORDER.filter((d) => rec[d] && Object.keys(rec[d]).length);
    document.getElementById('recordsText').textContent = rows.length
      ? rows.map((d) => tr(DIFFICULTY_NAMES[d]) + ': ' + Object.keys(rec[d]).sort((a, b) => a - b).map((k) => tr('rank {n} in {time}', { n: k, time: Ranks.recordText(rec[d][k]) })).join(' · ')).join('\n')
      : tr('No records yet: the time to each rank will be kept here.');
  }
  function renderPause() {
    document.getElementById('pauseInfo').textContent = game ? saveLine(game) : '';
    // the pace now and why, and the speed the game goes on at
    const pi = game && Month.paceInfo();
    document.getElementById('pausePace').textContent = pi ? (PACE_ICON[pi.why] || '🐢') + ' ' + tr(pi.text) : '';
    const sp = String(run.speed);
    document.querySelectorAll('[data-pspeed]').forEach((b) => b.classList.toggle('on', b.dataset.pspeed === sp));
  }
  // a save the browser holds but the game cannot read: say so on the start screen, with a way to keep a copy
  function renderBroken() {
    const raw = Store.unreadableGame();
    document.getElementById('brokenBox').hidden = !raw;
    document.getElementById('brokenInfo').textContent = raw ? (Store.hasCopy() ? tr('A copy is kept on this device; "New game" replaces the unreadable save.')
      : tr('It is broken or from a newer version. "New game" would overwrite it: keep a copy first.')) : '';
  }
  // the unreadable save: stored under another key of ours and offered as a download (true when kept anywhere)
  function keepCopy() {
    const raw = Store.unreadableGame();
    if (!raw) return false;
    const stored = Store.keepCopy();
    let saved = false;
    try {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([raw], { type: 'application/json' }));
      a.download = 'sky-hub-save-copy.json';
      document.body.appendChild(a); a.click(); a.remove();
      saved = true;
    } catch (e) { /* no download here */ }
    renderBroken();
    const note = stored || saved ? tr('A copy of the save is kept') : tr('The copy could not be kept: the storage is full or blocked');
    document.getElementById('brokenInfo').textContent = note;
    if (current === 'confirm') document.getElementById('confirmText').textContent = note + '. ' + tr('The saved game that could not be read will be lost.');
    return stored || saved;
  }
  document.getElementById('keepCopyBtn').addEventListener('click', () => { keepCopy(); Sfx.click(); });
  document.getElementById('confirmKeep').addEventListener('click', () => { keepCopy(); Sfx.click(); });
  // How to play: the loan Hard needs before the first flight, worked out for the country of the airport shown (Sweden
  // before there is one) — the same numbers as the New game's Hard card
  function renderHelp() {
    const c = game && COUNTRIES[game.country] ? game.country : 'se', s = game && game.site ? game.site : 'capital';
    const need = startLoan(c, s, 'hard');
    document.getElementById('helpLoan').textContent = need.loan > 0
      ? tr('On Hard the start money is a little short of the smallest airport: you will need a loan of about {money} before the first flight (🪙 Money, Take a loan).', { money: fmtMoney(need.loan) }) + ' ' + tr(LOAN_LATER) : '';
  }
  // `saved` is the readable save to lose, or null for an unreadable one
  function confirmNew(saved) {
    document.getElementById('confirmText').textContent = saved ? tr('Your saved airport {name} will be lost.', { name: saved.name })
      : tr('The saved game that could not be read will be lost.');
    document.getElementById('confirmKeep').hidden = !!saved;
    show('confirm');
  }

  // ---------- the keyboard in the menus ----------
  function visibleButtons() {
    if (!current) return [];
    return [...panels[current].querySelectorAll('button')].filter((b) => b.offsetParent !== null && !b.disabled);
  }
  function moveFocus(dx, dy) {
    const list = visibleButtons();
    if (!list.length) return;
    const from = list.includes(document.activeElement) ? document.activeElement : list.find((b) => b.classList.contains('default')) || list[0];
    if (from !== document.activeElement) { from.focus(); return; }
    const r0 = from.getBoundingClientRect(), cx = r0.left + r0.width / 2, cy = r0.top + r0.height / 2;
    let best = null, bestD = Infinity;
    for (const b of list) {
      if (b === from) continue;
      const r = b.getBoundingClientRect(), bx = r.left + r.width / 2, by = r.top + r.height / 2;
      const ax = bx - cx, ay = by - cy;
      if ((dx && Math.sign(ax) !== dx) || (dy && Math.sign(ay) !== dy)) continue;
      if ((dx && Math.abs(ax) < 2) || (dy && Math.abs(ay) < 2)) continue;
      const d = dx ? Math.abs(ax) + Math.abs(ay) * 3 : Math.abs(ay) + Math.abs(ax) * 3;
      if (d < bestD) { bestD = d; best = b; }
    }
    if (best) { best.focus(); best.scrollIntoView({ block: 'nearest' }); }
  }
  function pressDefault() {
    const list = visibleButtons();
    const b = list.includes(document.activeElement) ? document.activeElement : list.find((x) => x.classList.contains('default'));
    if (b) b.click();
  }

  return { show, hide, confirmNew, renderMenu, renderPause, moveFocus, pressDefault, syncSound, saveLine,
    get current() { return current; }, get saved() { return savedCache; } };
})();
