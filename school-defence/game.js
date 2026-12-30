'use strict';

// School Defence — the main loop and the flow: start → (the hero's pick → the intro) → calendar → briefing → battle →
// results, with the pause, the upgrades, the cards and the cheats. The rules are in sim/, the drawing in render/, the
// screens in ui/. Only this file calls simStep.

const Flow = (() => {
  const MUSIC = { menu: 1, battle: 0.55, off: 0 };
  let screen = '', day = 1, loadout = null, over = 0, acc = 0, seed = 0;

  // one screen at a time; the pause and the results lie over the yard
  function open(name, args) {
    const over = name === 'pause' || name === 'results';
    Screens.hideAll();
    if (typeof Cartoon !== 'undefined') Cartoon.hide();
    if (!over) { leaveBattle(); Notify.clear(); }
    if (name === 'briefing') View.prepare(args.day);
    screen = name;
    document.body.dataset.screen = name;
    if (name !== 'battle') { UiSounds.play('page', { vol: 0.6 }); Screens.all[name].show(args); }
    Sfx.music(name === 'battle' ? MUSIC.battle : name === 'results' || name === 'cartoon' ? MUSIC.off : MUSIC.menu);
  }
  function leaveBattle() {
    if (typeof S === 'undefined' || !S || Dom.$('hud').hidden) return;
    Bar.cancel(); PostCard.hide(); Field.release(); Notify.clear();
    Hud.show(false);
    S = null;
  }
  const toStart = () => open('start');
  const toCalendar = () => open('calendar');
  const toBriefing = (d) => open('briefing', { day: Util.clamp(d, 1, 30) });

  // the first start: the intro, once, then the calendar opens at day 1
  function firstStart() {
    cartoon('intro', () => { Prefs.progress.seen.intro = true; Prefs.save(); toCalendar(); });
  }
  function ending() {
    cartoon('ending', () => { Prefs.progress.seen.ending = true; Prefs.save(); toCalendar(); });
  }
  // ui/cartoon.js: Cartoon.show({ id: 'intro' | 'ending', done }), tick(dt) and hide(); without it the story is skipped
  function cartoon(id, done) {
    if (typeof Cartoon === 'undefined') { done(); return; }
    Screens.hideAll(); leaveBattle();
    screen = 'cartoon';
    document.body.dataset.screen = 'cartoon';
    Sfx.music(MUSIC.off);
    Cartoon.show({ id, done: () => { Cartoon.hide(); done(); } });
  }

  function play(d, lo) {
    day = d;
    loadout = lo || Briefing.offer(d).loadout;
    seed = Math.floor(Math.random() * 1e9) + 1;
    Screens.hideAll(); leaveBattle();
    startDay(day, { difficulty: Prefs.difficulty, progress: Prefs.progress, loadout, seed });
    over = 0; acc = 0;
    open('battle');
    Hud.show(true);
    View.resize();
    View.prepare(day);
    Hud.update(0);
  }
  // the last morning ends with the town that is well and waves
  const endWait = () => (!S.result.won ? DAY_LOST_WAIT : S.curing && !S.cheated ? DAY_CURED_WAIT : DAY_END_WAIT);
  function skipEnd() {
    if (screen !== 'battle' || !S || !S.result || !S.curing || over < CURED_READ) return false;
    finish();
    return true;
  }
  const restart = () => play(day, loadout);
  function pause() {
    if (screen !== 'battle' || !S || S.result || over) return;
    Field.release();
    open('pause');
  }
  function resume() {
    if (screen !== 'pause') return;
    Screens.hideAll();
    screen = 'battle';
    document.body.dataset.screen = 'battle';
    Sfx.music(MUSIC.battle);
  }
  // the day is over: the stars are kept, the results open
  function finish() {
    const r = Object.assign({}, S.result), cheated = !!S.cheated, stats = Object.assign({}, S.stats, { through: undefined });
    if (!r.won) r.why = Advice.lost();
    if (r.won && !cheated) { const f = Progress.finish(Prefs.progress, S); if (f && f.reward !== undefined) r.reward = f.reward; Prefs.save(); }
    Notify.clear();
    open('results', { result: r, day, cheated, stats });
  }

  function setSound(on) {
    Prefs.sound = on; Prefs.save();
    Sfx.set(on);
    if (on) { Sfx.wake(); UiSounds.play('pick'); }
  }
  function toggleSpeed() { Prefs.speed = Prefs.speed === 2 ? 1 : 2; Prefs.save(); UiSounds.play('tap'); }

  // ---------- the loop ----------
  const limit = Util.frameLimiter(60);
  let raf = 0, before = 0;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (!limit(now)) return;
    const dt = Math.min(0.1, Math.max(0, (now - before) / 1000));
    before = now;
    step(dt);
  }
  function step(dt) {
    if (screen === 'cartoon') { Cartoon.tick(dt); return; }
    if (screen === 'battle' && S) {
      Field.tick(dt);
      for (acc += dt * Prefs.speed * Shows.pace() * PostCard.pace(); acc >= SIM_DT; acc -= SIM_DT) { simStep(SIM_DT); View.stepped(); }
      View.blend = acc / SIM_DT;                       // drawn between the last two steps
      Hints.tick(dt);
      Hud.update(dt);
      if (S.result) { over += dt; if (over > endWait()) finish(); }
    }
    // nothing walks: time to draw the frames of the figures ahead
    if (screen === 'briefing' || (screen === 'battle' && S && (S.phase === 'ready' || S.phase === 'break'))) View.warm(WARM_MS);
    View.draw(screen === 'pause' ? 0 : dt);
    Notify.tick(dt, screen !== 'battle' && screen !== 'calendar' && screen !== 'briefing');
    Figures.tick(dt);
  }
  function run() { cancelAnimationFrame(raf); before = performance.now(); raf = requestAnimationFrame(frame); }
  function hide() { cancelAnimationFrame(raf); raf = 0; pause(); Sfx.pause(); View.release(); }
  function shown() { Sfx.resume(); View.restore(); run(); }

  return {
    open, toStart, toCalendar, toBriefing, play, restart, pause, resume, finish, skipEnd, firstStart, ending, cartoon, setSound, toggleSpeed, run, hide, shown, step,
    get screen() { return screen; }, set screen(v) { screen = v; document.body.dataset.screen = v; }
  };
})();

// ---------- what the rules report: the banners ----------
GameEvents.on('waveStart', (d) => {
  if (d.last && S.def && S.def.boss) return;                    // the boss has a banner of its own
  Notify.banner(d.last ? tr('The last wave!') : tr('Wave {n}', { n: d.wave }), { kind: d.last ? 'last' : 'wave', key: 'wave' });
});
GameEvents.on('bossCome', (d) => Notify.banner(tr(ZOMBIES[d.z.kind].name), { kind: 'boss', art: d.z.kind, sub: tr('The boss is here!'), key: 'boss' + d.z.id }));
// a boss asleep, the Mayor's three parts (a guest of day 29 goes without a word)
GameEvents.on('ko', (d) => { if (d.z.boss && !d.z.guest) Notify.banner(tr('{boss}: sweet dreams!', { boss: tr(ZOMBIES[d.z.kind].name) }), { kind: 'good', art: d.z.kind, key: 'bossEnd' }); });
GameEvents.on('bossPart', (d) => { if (d.part === 2) Notify.banner(tr('The float is broken!'), { kind: 'boss', art: 'mayor', sub: tr('Now the Mayor walks, and has a speech'), key: 'part' }); });
GameEvents.on('dawn', () => { Notify.clear(); Notify.banner(tr('Dawn! The vaccine is here!'), { kind: 'cure', art: 'vaccine', sub: tr('Every stone is a dose now'), key: 'dawn' }); });
// with others in the yard "cleared" would sound like "safe": then only the parts at the counter
GameEvents.on('waveClear', (d) => {
  if (!d.bonus || S.curing || S.result) return;
  Hud.plus(d.bonus);
  if (!S.zombies.some((z) => !zombieOut(z)) && !S.queue.length) Notify.banner(tr('Wave cleared: +{n} parts', { n: d.bonus }), { kind: 'good', key: 'clear' });
});
GameEvents.on('through', (d) => Notify.banner(d.z.boss ? tr('{boss} got into the school!', { boss: tr(ZOMBIES[d.z.kind].name) }) : tr('A zombie got into the school!'), { kind: 'bad', key: 'through', rare: !d.z.boss }));
GameEvents.on('mop', () => Notify.banner(tr('The caretaker swept it out!'), { kind: 'good', key: 'mop' }));
GameEvents.on('supplies', (d) => Notify.banner(d.left ? tr('A box of parts over the fence: +{n}', { n: d.n }) : tr('The last box of parts: +{n}', { n: d.n }), { kind: 'good', art: 'parts', key: 'supplies' }));
// a boss is two cells from the door (render/shows.js): what happens when it gets in is said while there is time to act
GameEvents.on('bossNear', (d) => Notify.banner(d.z.guest ? tr('Do not let the boss in: it takes {n} life!|Do not let the boss in: it takes {n} lives!', { n: GUEST_LIVES }) : tr('Do not let the boss in, or the day is lost!'), { kind: 'alarm', art: d.z.kind, key: 'bossNear' }));
// a barricade that breaks is seen in its lane (render/marks.js): no text names a lane
GameEvents.on('dayEnd', () => { Bar.cancel(); Field.release(); Notify.clear(); });         // the end is said first
GameEvents.on('dayEnd', (d) => { if (d.won) Notify.banner(tr('{name}, the school is safe!', { name: Dom.name() }), { kind: 'end', key: 'end', small: S.curing }); });         // the town that waves is not hidden

// ---------- keys (SPEC › Controls) ----------
const Cheats = {
  // the names for the banner: 1–8 are done by the rules, 9 and 0 here
  names: () => ['', tr('the day is won'), tr('the day is lost'), tr('500 parts'), tr('the next wave'), tr('every zombie is knocked out'), tr('barricades and lives are full'), tr('every teacher is ready'), tr('the last wave')],
  use(n) {
    const say = (what) => Notify.banner(tr('Cheat: {what}', { what }), { kind: 'cheat', key: 'cheat' + n });
    if (n >= 1 && n <= 8) { if (Flow.screen === 'battle' && S) { cheat(n); say(Cheats.names()[n]); } return; }
    if (!['start', 'calendar', 'briefing', 'upgrades', 'cards'].includes(Flow.screen)) return;
    // from here on the campaign is not saved any more until the page is reloaded
    const p = Prefs.progress, e = p.stars.easy;
    Prefs.locked = true;
    p.stars.easy = {};
    for (const k of Object.keys(e)) p.stars.easy[k] = e[k];
    if (n === 9) { for (let d = 1; d <= 30; d++) if (!DayInfo.best(d).stars) p.stars.easy[d] = 1; for (const z of Object.keys(ZOMBIES)) p.seen.zombies[z] = true; } else {
      let more = 10;
      for (let d = 1; d <= 30 && more > 0; d++) { const b = DayInfo.best(d).stars, add = Math.min(more, 3 - b); if (add > 0) { p.stars.easy[d] = b + add; more -= add; } }
    }
    say(n === 9 ? tr('everything is open, nothing is saved') : tr('10 more stars, nothing is saved'));
    Screens.refresh();
  }
};
Input.key = (e) => {
  const code = e.code, scr = Screens.top(), digit = /^(?:Digit|Numpad)(\d)$/.exec(code);
  if (e.ctrlKey || e.altKey || e.metaKey) return;
  if (digit && e.shiftKey && code.startsWith('Digit')) { e.preventDefault(); if (!e.repeat) Cheats.use(+digit[1]); return; }
  if (Flow.screen === 'cartoon') { if (Cartoon.key(code, e.repeat)) e.preventDefault(); return; }
  if (code === 'Space' || code === 'Enter' || code === 'NumpadEnter') {
    // the button that the Tab key has marked, when it spends nothing; else the default one of the screen
    const f = document.activeElement, marked = f && f.tagName === 'BUTTON' && f.matches(':focus-visible') && !f.hasAttribute('data-spend');
    e.preventDefault();
    if (e.repeat) return;
    if (marked) { f.click(); return; }
    if (Flow.skipEnd()) return;
    const b = scr && scr.root.querySelector('[data-default]');
    if (b) b.click();
    return;
  }
  if (code === 'Escape') {
    e.preventDefault();
    if (e.repeat) return;
    if (scr) { const f = scr.spec.back && scr.spec.acts[scr.spec.back]; if (f) { UiSounds.play('tap'); f.call(scr, null); } return; }
    if (Flow.screen === 'battle') { if (Bar.picked) Bar.cancel(); else if (PostCard.openId !== null) PostCard.hide(); else Flow.pause(); }
    return;
  }
  if (e.repeat) return;
  if (code === 'KeyP' && Flow.screen === 'pause') { Flow.resume(); return; }
  if (Flow.screen !== 'battle' || !S) return;
  if (digit && +digit[1] >= 1) Bar.choose(+digit[1] - 1);
  else if (code === 'KeyQ' || code === 'KeyW' || code === 'KeyE') { const id = Bar.teacherAt('QWE'.indexOf(code[3])); if (id) Bar.chooseTeacher(id); }
  else if (code === 'KeyU') PostCard.up();
  else if (code === 'KeyN') Bar.go();
  else if (code === 'KeyF') Flow.toggleSpeed();
  else if (code === 'KeyP') Flow.pause();
};

// ---------- the start ----------
(function boot() {
  Prefs.load();
  Sfx.set(Prefs.sound);
  I18N.load();
  Field.attach(Dom.$('game'));
  let sized = 0;
  const resized = () => {
    clearTimeout(sized);
    // the pictures are drawn for one size of the letters: after a turn of the phone the screens are written again
    sized = setTimeout(() => {
      View.resize();
      if (document.activeElement && document.activeElement.tagName === 'INPUT') return;      // a phone's keyboard, not a turn
      Screens.refresh(); Hud.relabel(); PostCard.place();
    }, 120);
  };
  window.addEventListener('resize', resized);
  // a hidden page pauses the day and gives the processor back; one pending frame after it returns
  document.addEventListener('visibilitychange', () => { if (document.hidden) Flow.hide(); else Flow.shown(); });
  window.addEventListener('pagehide', () => Flow.hide());
  window.addEventListener('pageshow', (e) => { if (e.persisted) Flow.shown(); });
  View.resize();
  Flow.toStart();
  Flow.run();
  AppUpdate.watch(() => Flow.screen === 'start' || Flow.screen === 'calendar');
})();
