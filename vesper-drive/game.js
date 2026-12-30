'use strict';

// Vesper Drive — the main loop and the flow between the screens. Flow holds the state ('title' | 'start' | 'drive' | 'talk' | 'pause' | 'settings' |
// 'map' | 'garage' | 'card' | 'job' | 'board' | 'result') and the world of the game in progress; the loop reads the controls, steps the world in fixed steps, draws
// it, and tells the HUD and the sounds. The rules are in sim/, the screens in ui/. Last script of the page.

const Flow = (() => {
  const DT = typeof PHYS !== 'undefined' && PHYS.dt ? PHYS.dt : STEP_FALLBACK;
  let state = 'title', world = null, city = null, acc = 0, cam = 0, savedAt = 0, back = 'title', ending = 0, trail = [];
  const idle = { steer: 0, gas: 0, brake: 1, hand: true, nitro: false, shift: 0, manual: false, horn: false, pressed: {} };

  const has = { world: () => typeof World !== 'undefined' && typeof City !== 'undefined', scene: () => typeof Scene !== 'undefined' };
  // the world runs only in a drive; every screen over it stops the clock
  function enter(next) {
    state = next;
    const drive = next === 'drive';
    Input.driving = drive; Sounds.on = drive; HUD.live = drive;
    if (!drive) acc = 0;
    mood();
  }
  // the piece that belongs to the moment
  function mood() {
    const h = world && world.clock ? world.clock.hour : Save.data.hour, dark = h >= 19.5 || h < 6;
    Audio.music(state === 'garage' ? 'garage' : state === 'title' ? 'night' : world && world.race ? 'race' : dark ? 'night' : 'day');
  }

  // ---------- the ways ----------
  function theCity() {
    if (city) return city;
    return (city = typeof CITY !== 'undefined' && City.compile ? City.compile(CITY) : City.compile());
  }
  // from the title: fresh = a new game, which begins with the choice of a car
  function play(fresh) {
    if (!has.world()) { UI.toast('World is missing: open tools/stub.html', 'warn'); return; }
    if (fresh) { enter('start'); UI.open('start'); return; }
    load();
  }
  // the car is chosen: only now the old game goes
  function begin(carId) {
    const seed = (Date.now() ^ (performance.now() * 1000)) >>> 0;
    Save.reset(); world = null;
    Career.start(Save.data, carId, seed); Story.ready(Save.data); Story.on(Save.data, 'start'); Story.on(Save.data, 'drive');
    load();
  }
  function load() {
    // the city takes a moment: the curtain is painted first
    document.getElementById('curtain').hidden = false;
    setTimeout(() => {
      try {
        if (!world) {
          const d = Save.data;
          Career.ready(d, 1); Story.ready(d);
          world = World.create({ city: theCity(), save: d, seed: d.board.seed || 1 });       // the same weather after every load
          Guide.reset();
          if (has.scene() && typeof CityView !== 'undefined' && CityView.build && !CityView.ready) CityView.build(world.city);
        }
        drive();
      } finally { document.getElementById('curtain').hidden = true; }
    }, 40);
  }
  // the wheel is the player's again; a scene of the story that waits comes first, over the still city
  function drive() {
    UI.close(); trail = [];
    if (!world.race && Story.next(Save.data, false)) { HUD.stop(); enter('talk'); Guide.scenes(drive); return; }
    HUD.start(world); enter('drive'); Guide.goal();
  }
  function pause() {
    if (state !== 'drive') return;
    keep(); HUD.stop(); enter('pause'); UI.open('pause');
  }
  function resume() { if (world) drive(); }
  function toTitle() { keep(); HUD.stop(); enter('title'); UI.open('title'); }
  function settings() { back = state; state = 'settings'; UI.open('settings'); }
  function settingsDone() { state = back; UI.open(back === 'title' ? 'title' : 'pause'); }
  // a screen over the stopped city: map, garage, card, result
  function open(name, data) {
    if (!UI.has(name)) { UI.toast(tr('This door opens later'), 'warn'); return false; }
    if (['garage', 'map', 'board', 'card'].includes(state) && state !== name) trail.push([state, UI.data]);        // the way back
    keep(); HUD.stop(); enter(name); UI.open(name, data);
    if (name === 'garage') { Story.on(Save.data, 'garage'); Guide.hint('garage'); Guide.scenes(() => {}); }
    return true;
  }
  // from a screen to the one it was opened from, or back to the wheel
  function goBack() { const t = trail.pop(); if (!t) { drive(); return; } enter(t[0]); UI.open(t[0], t[1]); }
  const map = (aim) => { if (state === 'drive') open('map', { aim: aim || null }); };
  // the act of the place where the car stands: one button, one thing
  function act() {
    const p = HUD.place;
    if (state !== 'drive' || !p || world.race) return;
    if (p.type === 'fuel') { world.player.car.nitro = 1; Audio.play('buy'); HUD.message(tr('The nitro is full'), 'good'); return; }
    if (p.type === 'find') { if (Trips.find(p.id)) { HUD.atPlace(null); Guide.goal(); } return; }
    if (p.type === 'race') { Save.data.seen['gate-' + p.id.slice(5)] = true; open('card', { district: p.id.slice(5) }); return; }
    if (p.type === 'oval') { open('card', { race: 'iron-oval-hour' }); return; }
    if (p.type === 'job') { open('job', { id: p.id }); return; }
    if (p.type === 'view' || p.type === 'tide') { const q = world.city.places.find((x) => x.id === p.id); map({ to: 'map', id: q.id, x: q.x, z: q.z }); return; }
    open('garage', { id: p.id, type: p.type });
  }
  // to the place of a goal, a refusal or a call: the screen itself when it is at hand, else the place on the map
  function go(g) {
    const near = (types) => world.at && types.includes(world.at.type);
    if (g.to === 'call') { open('card', { duel: g.id }); return; }
    if (g.to === 'lap') { open('card', { lap: true }); return; }
    if (g.to === 'board') { open('board', { id: g.id }); return; }
    if (g.to === 'garage' && (state === 'garage' || near(['garage', 'shop', 'paint']))) { if (state === 'garage') UI.open('garage', { focus: g }); else open('garage', { focus: g }); return; }
    if (g.to === 'race' || g.to === 'leader') {
      const r = g.to === 'race' && g.id ? Trips.race(g.id) : null, d = g.to === 'leader' ? Trips.leaderDistrict(g.id) : r ? r.district : g.district || Career.open(Save.data)[0];
      if (Trips.known(d) || near(['race'])) { const data = g.to === 'leader' ? { leader: g.id } : r ? { race: g.id } : { district: d }; if (state === 'card') UI.open('card', data); else open('card', data); return; }
    }
    if (state === 'map') UI.open('map', { aim: g }); else open('map', { aim: g });
  }
  function race(t) { Story.on(Save.data, t.type === 'leader' ? 'leader' : t.type === 'lap' ? 'lap' : 'raceStart', { id: t.leader }); const run = () => { Trips.start(t); drive(); }; if (!Story.next(Save.data, false)) { run(); return; } UI.close(); enter('talk'); Guide.scenes(run); }
  // the garage lets the hours pass
  function wait(hour) { World.skip(world, hour); clock(); Save.write(); }
  // the clock of the world into the save; a new day moves the Board and brings new jobs
  function clock() {
    const d = Save.data, c = world.clock;
    d.hour = c.hour;
    if (c.day !== d.day) { d.day = c.day; Career.day(d); Story.on(d, 'day'); }
  }
  function camera() { cam = (cam + 1) % CAMERAS.length; Audio.play('tick'); }
  function rewind() {
    if (World.rewind(world, REWIND_S)) { acc = 0; HUD.message(tr('Rewind'), '', 1); return; }
    const r = world.race;
    HUD.message(world.difficulty === 'hard' ? tr('No rewind on Hard') : r && r.state !== 'run' ? tr('Rewind works after the start') : r && !r.rewinds ? tr('No rewinds left in this race') : tr('Nothing to rewind yet'), 'bad', 1.6);
  }
  const canRestart = () => !!(world && world.race && Trips.now);
  function restartRace() { ending = 0; Trips.again(); drive(); }
  function leaveRace() { ending = 0; Trips.end(); mood(); drive(); }
  function leaveJob() { Trips.drop(); drive(); }

  // the place of the car and the hour go into the save at every stop, and once a minute
  function keep() {
    if (!world) return;
    const c = world.player.car, d = Save.data;
    if (!world.race) d.pos = { x: +c.x.toFixed(2), y: +c.y.toFixed(2), z: +c.z.toFixed(2), a: +c.a.toFixed(3) };
    if (world.clock) clock();
    savedAt = 0;
    Save.write();
  }

  // ---------- every frame ----------
  function step(dt) {
    if (state !== 'drive') return;
    const input = Input.read(dt), p = input.pressed;
    if (p.pause) { pause(); return; }
    if (p.camera) camera();
    if (p.rewind) rewind();
    if (p.map) { map(); if (state !== 'drive') return; }
    if (p.act) { act(); if (state !== 'drive') return; }
    acc = Math.min(acc + dt, FRAME_MAX);
    while (acc >= DT) { acc -= DT; World.step(world, input, DT); input.shift = 0; }
    Trips.step(dt); Guide.frame(dt);
    if (state !== 'drive') return;
    Sounds.frame(world, input, dt);
    HUD.frame(world, dt);
    if (ending > 0 && (ending -= dt) <= 0) { const t = Trips.now; if (t && t.out) open('result', t); return; }
    if ((savedAt += dt) > 60) keep();
  }
  function draw(dt) {
    if (!world || !has.scene() || state === 'title' || state === 'start' || (state === 'garage' && typeof Studio !== 'undefined')) return;
    const over = state !== 'drive';
    Scene.frame(world, { cam: CAMERAS[cam], state }, over ? 0 : dt, over ? 1 : acc / DT);
  }

  // ---------- keys and cheats ----------
  function key(e) {
    if (e.altKey) { const n = /^Digit(\d)$/.exec(e.code); if (n && !e.repeat) { cheat(+n[1]); return true; } return false; }
    return state === 'drive' && Input.key(e);
  }
  // Alt+1…6 next to a leader, 7 money, 8 place 2 of the Board, 9 every part and car, 0 three hours later (SPEC.md, "Cheats")
  function cheat(n) {
    const d = Save.data;
    let what = null;
    if (n === 7) { d.credits += CHEAT_CREDITS; Events.emit('money', { sum: CHEAT_CREDITS }); what = '+' + UI.count(CHEAT_CREDITS) + ' ' + tr('cr'); }
    else if (n === 0 && world && world.clock) { const h = world.clock.hour + CHEAT_HOURS; world.clock.day += Math.floor(h / 24); world.clock.hour = h % 24; mood(); what = UI.clock(world.clock.hour); }
    else if (typeof Career !== 'undefined' && Career.cheat) { what = Career.cheat(n, world, d); if (what && world) { Car.rebuild(world.player.car, Career.car(d)); clock(); Guide.goal(); } }       // gives the text of the banner, or null
    if (!what) { UI.toast(tr('This cheat does not work here'), 'warn'); return false; }
    d.cheated = true; Save.write();
    UI.toast(tr('Cheat: {what}', { what }), 'cheat');
    return true;
  }

  return {
    play, begin, drive, pause, resume, toTitle, settings, settingsDone, open, back: goBack, go, map, act, race, wait, clock, leaveJob, camera, rewind, canRestart, restartRace, leaveRace, step, draw, key, cheat, mood, keep,
    player: () => (world ? world.player.car : null),
    qualityChanged() { if (has.scene() && Scene.setQuality) Scene.setQuality(Save.data.quality); },
    difficultyChanged() { if (!world) return; const d = Save.data.difficulty; if (typeof World.setDifficulty === 'function') World.setDifficulty(world, d); else { world.difficulty = d; world.player.car.help = RACE.level[d].help; } },
    // the race is over: it is counted at once, the result comes when the car has rolled out
    ended(result) { const t = Trips.finish(result); if (!t) return; HUD.big(result.out ? tr('Out of time') : t.type === 'duel' || t.type === 'leader' || result.kind === 'chase' ? (result.won ? tr('Won!') : tr('Beaten')) : Words.place(result.place), result.won ? 'go' : '', RESULT_WAIT); ending = RESULT_WAIT; },
    get state() { return state; }, get world() { return world; }, get cam() { return CAMERAS[cam]; },
    // only here the page may reload for an update
    idle: () => state === 'title' && !UI.hasDialog
  };
})();

// ---------- the page ----------
(() => {
  const canvas = document.getElementById('game');
  let raf = 0, last = 0;
  function loop(now) {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(FRAME_MAX, Math.max(0, (now - last) / 1000));
    last = now;
    Flow.step(dt); Flow.draw(dt); UI.frame(dt);
  }
  function wake() { cancelAnimationFrame(raf); if (document.hidden) return; last = performance.now(); raf = requestAnimationFrame(loop); }
  function resize() { if (typeof Scene !== 'undefined') Scene.resize(innerWidth, innerHeight); }

  // the buttons that are always in the page
  document.getElementById('pauseBtn').innerHTML = Glyph.svg('pause', 24);
  document.getElementById('camBtn').innerHTML = Glyph.svg('camera', 22);
  document.getElementById('goalFold').innerHTML = Glyph.svg('close', 18);
  document.getElementById('goalPin').innerHTML = Glyph.svg('flag', 20);
  document.getElementById('turnPic').innerHTML = Glyph.svg('turn', 72);

  I18N.load();
  Touch.labels();
  if (typeof Scene !== 'undefined') { Scene.init(canvas, Save.data.quality); resize(); }
  I18N.onChange(() => { UI.refresh(true); Touch.labels(); HUD.refresh(); });
  Input.onDevice(() => { HUD.refresh(); if (UI.name === 'pause') UI.refresh(true); });
  Events.on('hour', () => { if (Flow.world && Flow.state === 'drive') Flow.clock(); Flow.mood(); });
  Events.on('go', () => Flow.mood());
  Events.on('raceEnd', (e) => { Flow.ended(e.result); Flow.mood(); });

  addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && !e.altKey) return;
    if (Flow.key(e) || (!e.altKey && UI.onKey(e))) e.preventDefault();
  });
  let resizeT = 0;
  addEventListener('resize', () => { clearTimeout(resizeT); resizeT = setTimeout(resize, 60); });
  // a hidden page: the drive waits, the loop stops, a phone gets the memory of the painted map back
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) { wake(); return; }
    Flow.pause(); cancelAnimationFrame(raf);
    if (isCoarsePointer) HUD.sleep();
  });
  addEventListener('pageshow', wake);
  addEventListener('pagehide', () => Flow.keep());

  UI.open('title');
  Flow.mood();
  wake();
  AppUpdate.watch(() => Flow.idle());
})();
