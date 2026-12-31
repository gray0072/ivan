'use strict';

// Vesper Drive — the main loop and the flow between the screens. Flow holds the state ('title' | 'start' | 'drive' | 'talk' | 'pause' | 'settings' |
// 'map' | 'garage' | 'card' | 'job' | 'board' | 'result' | 'photo') and the world of the game in progress; the loop reads the controls, steps the world in fixed steps, draws
// it, and tells the HUD and the sounds. The rules are in sim/, the screens in ui/. Last script of the page.

const Flow = (() => {
  const DT = typeof PHYS !== 'undefined' && PHYS.dt ? PHYS.dt : STEP_FALLBACK;
  let state = 'title', world = null, city = null, acc = 0, cam = 0, savedAt = 0, back = 'title', ending = 0, trail = [], loading = false;
  const upright = matchMedia('(orientation: portrait) and (pointer: coarse)');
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
  // the city is built behind the title (core/city-load.js), its houses after it (render/city-view.js, in slices)
  const view3d = () => has.scene() && Scene.renderer && typeof CityView !== 'undefined' && typeof CityView.build === 'function';
  const where = () => { const d = Save.data, c = world && world.player.car, home = city.places.find((p) => p.id === city.garage); return c || d.pos || home; };
  function prepare() {
    return CityLoad.start().then((c) => { city = c; if (view3d()) { try { CityView.build(city, where()); } catch (e) { console.error('the houses: ' + e.message); } } return c; });
  }
  // the houses round the place where the car stands
  const houses = () => (view3d() ? Promise.resolve(CityView.build(city, where())).catch((e) => console.error('the houses: ' + e.message)) : Promise.resolve());
  // 0…1, how much of the city is there: only what has really been done
  function share() {
    if (!view3d()) return CityLoad.share;
    const s = CityView.stats || {}, v = CityView.ready ? 1 : typeof CityView.share === 'number' ? CityView.share : s.marks ? 0.6 : s.far ? 0.5 : s.sorted ? 0.35 : s.paint ? 0.3 : 0;
    return CityLoad.share * 0.4 + v * 0.6;
  }
  function curtain(on) { loading = on; document.getElementById('curtain').hidden = !on; if (on) progress(); }
  function progress() { const n = Math.round(share() * 100); document.getElementById('curtainBar').style.setProperty('--p', n + '%'); document.getElementById('curtainN').textContent = n + ' %'; }
  // from the title: fresh = a new game, which begins with the choice of a car
  function play(fresh) {
    if (!has.world()) { UI.toast('World is missing: open tools/stub.html', 'warn'); return; }
    if (fresh) { enter('start'); UI.open('start'); return; }
    load();
  }
  // the car is chosen: only now the old game goes
  function begin(carId, colour) {
    const seed = (Date.now() ^ (performance.now() * 1000)) >>> 0;
    if (world) Trips.tryOff(); Save.reset(); world = null;
    Career.start(Save.data, carId, seed); if (colour) Career.car(Save.data).look.paint.a = colour; Story.ready(Save.data); Story.on(Save.data, 'start'); Story.on(Save.data, 'drive');
    load();
  }
  function load() {
    if (loading) return;
    curtain(true);
    // the curtain is painted first; then the city, the world, the houses, and only then the wheel
    setTimeout(() => prepare().then(() => {
      if (!world) {
        const d = Save.data;
        Career.ready(d, 1); Story.ready(d);
        counted = d.day;
        world = World.create({ city, save: d, seed: d.board.seed || 1 });       // the same weather after every load
        if (!d.pos) atStart();
        Guide.reset(); eye();
      }
      return houses();
    }).then(() => { curtain(false); drive(); }, (e) => { curtain(false); console.error(e); UI.toast(tr('The city could not be loaded. Reload the page.'), 'warn'); toTitle(); }), 40);
  }
  // a new game stands in the street, clear of the garage door, and looks along the way to the first race
  function atStart() {
    const home = city.places.find((p) => p.id === city.garage), to = city.places.find((p) => p.id === START_TO), way = home && to ? City.route(city, home, to).pts : [];
    let i = 0, s = 0; while (i < way.length - 2 && s < START_M) { i++; s += Math.hypot(way[i].x - way[i - 1].x, way[i].z - way[i - 1].z); }
    if (s >= START_M) Car.place(world.player.car, { x: way[i].x, y: way[i].y, z: way[i].z, a: Math.atan2(way[i + 1].x - way[i].x, way[i + 1].z - way[i].z) });
  }
  // after a jump to another place the camera does not fly there
  function eye() { if (typeof Camera !== 'undefined') Camera.reset(); }
  // the wheel is the player's again; a scene of the story that waits comes first, over the still city
  function drive() {
    UI.close(); trail = []; if (!world.race) StoryView.parked(world, Save.data);
    if (!world.race && Story.next(Save.data, false)) { HUD.stop(); enter('talk'); Guide.scenes(drive); return; }
    HUD.start(world); enter('drive'); Guide.goal();
  }
  function pause() {
    if (state !== 'drive') return;
    keep(); HUD.stop(); enter('pause'); UI.open('pause');
  }
  function resume() { if (world) drive(); }
  function toTitle() { keep(); HUD.stop(); enter('title'); UI.open('title'); }
  // the still city as a picture (ui/photo.js): from the pause and back to it, nothing is written
  function photo() { if (state === 'pause' && has.scene() && Scene.renderer) { enter('photo'); UI.open('photo'); } }
  function photoDone() { enter('pause'); UI.open('pause'); }
  function settings() { back = state; state = 'settings'; UI.open('settings'); }
  function settingsDone() { state = back; UI.open(back === 'title' ? 'title' : 'pause'); }
  // a screen over the stopped city: map, garage, card, result
  function open(name, data) {
    if (!UI.has(name)) { UI.toast(tr('This door opens later'), 'warn'); return false; }
    if (['garage', 'map', 'board', 'card'].includes(state) && state !== name) trail.push([state, UI.data]);        // the way back
    keep(); HUD.stop(); Trips.tryOff(); enter(name); UI.open(name, data);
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
    Story.hint(Save.data, 'place', {});                                // who has pressed the button needs no words about it
    if (p.type === 'rival') { const h = Cruise.hail(world); if (!h.ok) HUD.atPlace(null); return; }
    if (p.type === 'fuel') { world.player.car.nitro = 1; Audio.play('buy'); HUD.message(tr('The nitro is full'), 'good'); return; }
    if (p.type === 'find') { if (Trips.find(p.id)) { HUD.atPlace(null); HUD.stop(); enter('talk'); Film.found(Trips.found, drive); } return; }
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
  // the first time the camera shows the grid (ui/intro.js)
  function race(t) { Story.on(Save.data, t.type === 'leader' ? 'leader' : t.type === 'lap' ? 'lap' : 'raceStart', { id: t.leader }); const run = () => { Trips.start(t); if (t.type === 'lap') Story.on(Save.data, 'lapDistrict', { id: Trips.LAP_WAY[0] }); eye(); drive(); Intro.start(world, t, CAMERAS[cam]); }; if (!Story.next(Save.data, false)) { run(); return; } UI.close(); enter('talk'); Guide.scenes(run); }
  // the garage lets the hours pass
  function wait(hour) { World.skip(world, hour); clock(); Save.write(); }
  // the clock of the world into the save (Career.now writes the hour and the day there too, so the day that was counted is kept here); a new day moves the Board and brings new jobs
  let counted = 0;
  function clock() {
    const d = Save.data, c = world.clock;
    d.hour = c.hour; d.day = c.day;
    if (c.day !== counted) { counted = c.day; Career.day(d); Story.on(d, 'day'); }
  }
  function camera() { cam = (cam + 1) % CAMERAS.length; Audio.play('tick'); }
  function rewind() {
    if (world.stuck > WORLD.reset.tell * 0.5) { World.reset(world); acc = 0; eye(); return; }      // at a wall the key helps at once, on every level
    if (World.rewind(world, REWIND_S)) { acc = 0; eye(); HUD.message(tr('Rewind'), '', 1); return; }
    const r = world.race;
    HUD.message(world.difficulty === 'hard' ? tr('No rewind on Hard') : r && r.state !== 'run' ? tr('Rewind works after the start') : r && !r.rewinds ? tr('No rewinds left in this race') : tr('Nothing to rewind yet'), 'bad', 1.6);
  }
  const canRestart = () => !!(world && world.race && Trips.now);
  function restartRace() { ending = 0; Intro.stop(); Trips.again(); eye(); drive(); }
  function leaveRace() { ending = 0; Intro.stop(); Trips.end(); eye(); mood(); drive(); }
  // from the result straight to what comes next: the scenes that wait, then the garage (the car is brought there), a card, or the way on the map
  function onward(g) {
    ending = 0; Intro.stop(); Trips.end(); eye(); mood(); UI.close();
    const then = () => {
      if (g.to !== 'garage') { go(g); return; }
      const p = Guide.spotOf(g), type = p && p.type; if (p) { Car.place(world.player.car, p); eye(); }
      open('garage', { id: p && p.id, type: type || 'garage', focus: g });
    };
    if (Story.next(Save.data, false)) { enter('talk'); Guide.scenes(then); } else then();
  }
  // a part that is only tried on: the same street with the own parts and then with the new one, then the garage again
  function tryOut(build, what, focus) { drive(); Trips.tryOn(build, what, focus); }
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
  let lostSaid = false;
  function step(dt) {
    if (Save.lost && !lostSaid) { lostSaid = true; UI.toast(tr('This browser does not keep your game: its memory is full or switched off. Play on, but it is gone when you close the page.'), 'warn', 9); }
    if (state !== 'drive') return;
    if (upright.matches) { Input.halt(); pause(); return; }              // a phone held upright: the words cover the road, so the drive waits, without gas
    if (world.race) Input.go();
    const input = Input.read(dt), p = input.pressed;
    if (p.pause) { pause(); return; }
    Guide.arrive(input);
    if (Intro.step(dt, input)) { Sounds.frame(world, input, dt); HUD.frame(world, dt); return; }
    if (p.camera) camera();
    if (p.rewind) rewind();
    if (p.station) RadioUI.turn();
    if (p.song) RadioUI.next();
    if (p.map) { map(); if (state !== 'drive') return; }
    if (p.act) { act(); if (state !== 'drive') return; }
    acc = Math.min(acc + dt, FRAME_MAX);
    const t0 = performance.now();
    while (acc >= DT) { acc -= DT; World.step(world, input, DT); input.shift = 0; }
    spent('step', t0);
    const h = world.race && world.race.heat ? world.race.heat.n : 0; if (h !== heat) { if (h > 1) eye(); heat = h; }      // the next heat of a drag begins at the line again
    Trips.step(dt); Guide.frame(dt); Ghosts.step(world, dt); Replay.note(world, dt);
    if (state !== 'drive') return;
    Sounds.frame(world, input, dt);
    HUD.frame(world, dt);
    if (ending > 0 && (ending -= dt) <= 0) { const t = Trips.now; if (t && t.out) open('result', t); return; }
    if ((savedAt += dt) > 60) keep();
  }
  let heat = 0;
  // ms a frame, smoothed and the worst since Flow.costs(true): the step of the world and the picture apart
  const cost = { step: 0, draw: 0, stepMax: 0, drawMax: 0, frames: 0 };
  function spent(k, t0) { const ms = performance.now() - t0; cost[k] += (ms - cost[k]) * 0.05; if (ms > cost[k + 'Max']) cost[k + 'Max'] = ms; if (k === 'draw') cost.frames++; }
  const view = { mode: 'near', cam: 'near', state: '', free: false, hour: null, ground: (x, z, y) => City.ground(city, x, z, y).y };
  let told = false;
  function draw(dt) {
    if (loading) progress();
    if (loading || !world || !has.scene() || state === 'title' || state === 'start' || (state === 'garage' && Stage.room())) return;
    const over = state !== 'drive';
    view.mode = view.cam = CAMERAS[cam]; view.state = state;
    const t0 = performance.now();
    try { StoryView.frame(world, Save.data, dt); } catch (e) { if (!told) console.error('the story in the city: ' + e.message); told = true; }
    try { People.frame(world, dt, !over); Signs.frame(world, Save.data, dt); } catch (e) { if (!told) console.error('the people in the streets: ' + e.message); told = true; }
    const still = Photo.look(view); view.free = Film.look(dt) || Intro.look() || still || Replay.look(world, dt, view); Ghosts.look(world, over ? 0 : dt, view.free);
    try { Scene.frame(world, view, over && !Film.on ? 0 : dt, over ? 1 : acc / DT); } finally { Replay.back(world); }
    if (still) Photo.after(Scene.renderer.domElement);
    spent('draw', t0);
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
    prepare, eye, play, begin, drive, pause, resume, toTitle, settings, settingsDone, photo, photoDone, open, back: goBack, go, map, act, race, wait, clock, tryOut, leaveJob, camera, rewind, canRestart, restartRace, leaveRace, onward, step, draw, key, cheat, mood, keep,
    player: () => (world ? world.player.car : null),
    // another quality needs other houses: they are built while the settings are still open
    qualityChanged() { if (has.scene() && Scene.setQuality) { Scene.setQuality(Save.data.quality); if (world) houses(); } },
    costs(fresh) { const c = { ...cost }; if (fresh) { cost.stepMax = cost.drawMax = cost.frames = 0; } return c; },
    difficultyChanged() { if (!world) return; const d = Save.data.difficulty; if (typeof World.setDifficulty === 'function') World.setDifficulty(world, d); else { world.difficulty = d; world.player.car.help = RACE.level[d].help; } },
    // the race is over: it is counted at once, the result comes when the car has rolled out
    ended(result) { const t = Trips.finish(result); if (!t) return; HUD.big(t.type === 'lap' && result.won ? tr('The Last Lap is yours!') : result.out ? tr('Out of time') : t.type === 'duel' || t.type === 'leader' || result.kind === 'chase' ? (result.won ? tr('Won!') : tr('Beaten')) : Words.place(result.place), result.won ? 'go' : '', RESULT_WAIT); ending = RESULT_WAIT; },
    get state() { return state; }, get world() { return world; }, get cam() { return CAMERAS[cam]; }, get loading() { return loading; },
    // only here the page may reload for an update
    idle: () => state === 'title' && !UI.hasDialog && !loading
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
    Flow.step(dt); Flow.draw(dt); if (!Flow.loading) UI.frame(dt);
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
  // without WebGL there is no picture of the city: say so instead of an empty page
  let blind = false;
  if (typeof Scene !== 'undefined') { try { Scene.init(canvas, Save.data.quality); Ghost3D.warm(); resize(); } catch (e) { blind = true; console.error(e); } }
  I18N.onChange(() => { UI.refresh(true); Touch.labels(); HUD.refresh(); });
  Input.onDevice(() => { HUD.refresh(); if (UI.name === 'pause') UI.refresh(true); });
  Events.on('hour', () => { if (Flow.world && Flow.state === 'drive') Flow.clock(); Flow.mood(); });
  Events.on('go', () => Flow.mood());
  // the camera feels what the car feels
  const mine = (e) => e.car && e.car === Flow.player() && typeof Camera !== 'undefined';
  Events.on('hit', (e) => { if (mine(e)) Camera.hit(Math.min(1, (e.force || 0) / 14)); });
  Events.on('land', (e) => { if (mine(e)) Camera.hit(Math.min(0.7, (e.force || 0) / 14)); });
  Events.on('putBack', (e) => { if (mine(e)) Camera.reset(); });
  Events.on('raceEnd', (e) => { Flow.ended(e.result); Flow.mood(); });

  addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && !e.altKey) return;
    if (Flow.loading) { e.preventDefault(); return; }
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
  // the storage has come back empty or older than its copy: the game of the copy, as long as nobody has begun another
  Save.rescue(() => !Flow.world && !Flow.loading && UI.name === 'title').then((found) => { if (found) { I18N.load(); Flow.qualityChanged(); UI.refresh(true); } });
  if (blind) UI.toast(tr('This browser cannot draw the city: WebGL is switched off.'), 'warn');
  // the title is painted, then the work behind it begins
  requestAnimationFrame(() => setTimeout(() => Flow.prepare().catch((e) => console.error(e)), 0));
  AppUpdate.watch(() => Flow.idle());
})();
