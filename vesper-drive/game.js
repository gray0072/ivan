'use strict';

// Vesper Drive — the main loop and the flow between the screens. Flow holds the state ('title' | 'drive' | 'pause' | 'settings' | 'map' |
// 'garage' | 'card' | 'result') and the world of the game in progress; the loop reads the controls, steps the world in fixed steps, draws
// it, and tells the HUD and the sounds. The rules are in sim/, the screens in ui/. Last script of the page.

const Flow = (() => {
  const DT = typeof PHYS !== 'undefined' && PHYS.dt ? PHYS.dt : STEP_FALLBACK;
  let state = 'title', world = null, city = null, acc = 0, cam = 0, savedAt = 0, back = 'title';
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
  // from the title: fresh = a new game
  function play(fresh) {
    if (!has.world()) { UI.toast('World is missing: open tools/stub.html', 'warn'); return; }
    if (fresh) { Save.reset(); world = null; }
    // the city takes a moment: the curtain is painted first
    document.getElementById('curtain').hidden = false;
    setTimeout(() => {
      try {
        if (!world) {
          world = World.create({ city: theCity(), save: Save.data, seed: Save.data.day * 7919 + 17 });
          if (has.scene() && typeof CityView !== 'undefined' && CityView.build && !CityView.ready) CityView.build(world.city);
        }
        drive();
      } finally { document.getElementById('curtain').hidden = true; }
    }, 40);
  }
  function drive() { UI.close(); HUD.start(world); enter('drive'); }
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
    keep(); HUD.stop(); enter(name); UI.open(name, data);
    return true;
  }
  const map = () => { if (state === 'drive') open('map'); };
  function act() {
    const p = HUD.place;
    if (state !== 'drive' || !p) return;
    if (typeof World.act === 'function' && World.act(world, p)) return;               // done on the spot (fuel, a view, a job)
    open(p.type === 'race' ? 'card' : 'garage', p);
  }
  function camera() { cam = (cam + 1) % CAMERAS.length; Audio.play('tick'); }
  function rewind() { if (typeof World.rewind === 'function' && World.rewind(world)) HUD.message(tr('Rewind'), '', 1); }
  const canRestart = () => !!(world && world.race && typeof World.restartRace === 'function');
  function restartRace() { World.restartRace(world); drive(); }
  function leaveRace() { World.leaveRace(world); drive(); }

  // the place of the car and the hour go into the save at every stop, and once a minute
  function keep() {
    if (!world) return;
    const c = world.player.car, d = Save.data;
    if (!world.race) d.pos = { x: +c.x.toFixed(2), y: +c.y.toFixed(2), z: +c.z.toFixed(2), a: +c.a.toFixed(3) };
    if (world.clock) { d.hour = world.clock.hour; d.day = world.clock.day; }
    if (typeof World.keep === 'function') World.keep(world, d);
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
    Sounds.frame(world, input, dt);
    HUD.frame(world, dt);
    if ((savedAt += dt) > 60) keep();
  }
  function draw(dt) {
    if (!world || !has.scene() || state === 'title') return;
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
    else if (typeof Career !== 'undefined' && Career.cheat) what = Career.cheat(n, world, d);       // gives the text of the banner, or null
    if (!what) { UI.toast(tr('This cheat does not work here'), 'warn'); return false; }
    d.cheated = true; Save.write();
    UI.toast(tr('Cheat: {what}', { what }), 'cheat');
    return true;
  }

  return {
    play, drive, pause, resume, toTitle, settings, settingsDone, open, map, act, camera, rewind, canRestart, restartRace, leaveRace, step, draw, key, cheat, mood, keep,
    player: () => (world ? world.player.car : null),
    qualityChanged() { if (has.scene() && Scene.setQuality) Scene.setQuality(Save.data.quality); },
    difficultyChanged() { if (world && typeof World.setDifficulty === 'function') World.setDifficulty(world, Save.data.difficulty); },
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
  document.getElementById('goalPin').innerHTML = Glyph.svg('flag', 20);
  document.getElementById('turnPic').innerHTML = Glyph.svg('turn', 72);

  I18N.load();
  Touch.labels();
  if (typeof Scene !== 'undefined') { Scene.init(canvas, Save.data.quality); resize(); }
  I18N.onChange(() => { UI.refresh(true); Touch.labels(); HUD.refresh(); });
  Input.onDevice(() => { HUD.refresh(); if (UI.name === 'pause') UI.refresh(true); });
  Events.on('hour', () => Flow.mood());
  Events.on('go', () => Flow.mood());
  Events.on('raceEnd', (e) => { Flow.mood(); if (UI.has('result')) Flow.open('result', e.result); });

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
