'use strict';

// Hill Courier — the main loop and the flow: title → map → scouting → garage → drive → result. Flow holds the way between the
// screens and the run in progress; the loop reads the controls, steps the sim in fixed steps, draws, and tells the HUD and the
// sounds. The rules are in sim/, the screens in ui/, the progress in core/progress.js. Last script of the page.

const Flow = (() => {
  const tracks = {};
  const fails = {};            // id -> { x, cause, far }: the last failure of this visit and the farthest place so far
  let run = null;              // the run on the screen: the player's or the demo's
  let ctx = null;              // { id, kind, region, track, star, build, best, ghost, trace, cheated, started, mailbox }
  let mode = 'menu';           // 'menu' | 'drive' | 'over' | 'paused'
  let acc = 0, overT = 0, slow = 0, seedN = 1;
  let painted = null;          // the road whose pictures are painted: once per road, so that the next try starts at once

  const isEndless = (id) => typeof id === 'string' && id.startsWith('endless:');
  function track(id) {
    const d = Progress.get(id);
    if (!d) return null;
    return tracks[id] || (tracks[id] = Track.compile(d, Utils.hashText(id)));
  }
  const starTime = (d) => d.par * DIFF[Save.data.difficulty].time;

  // ---------- the ways ----------
  function play() {
    if (!Save.data.seen.intro) {
      showLetter(STORY.intro, tr('To the pickup!'), () => {
        Save.data.seen.intro = true; Save.write();
        const first = Progress.list()[0];
        if (Save.isDone(first.id)) map(); else start(first.id);       // the first delivery begins at once: the pedals explain themselves
      });
      return;
    }
    map();
  }
  function leaveRun() { mode = 'menu'; HUD.stop(); Sounds.on = false; Input.clear(); }
  function map() { leaveRun(); UI.show('map'); }
  function scout(id) { leaveRun(); UI.show('scout', id); }
  function garage(id) { leaveRun(); Garage.start(id); UI.show('garage'); }
  function toGarage() { const id = ctx.kind === 'test' ? ctx.from : ctx.id; garage(id); }

  // a delivery, or 'endless:<region>'
  function start(id) {
    if (isEndless(id)) return begin(endlessCtx(id.slice(8)));
    const d = Progress.get(id);
    if (!d) return map();
    begin({ id, kind: 'delivery', d, region: d.region, track: track(id), cargo: d.cargo });
  }
  function endlessCtx(region) {
    return { id: 'endless:' + region, kind: 'endless', region, track: Track.endless(region, (Date.now() >>> 4) >>> 0), cargo: ['crate', 'crate'], best: (Save.data.endless[region] || {})[Save.data.difficulty] || 0 };
  }
  // the test hill: no delivery, no end, back to the garage with one press
  function test() {
    const from = Garage.id;
    begin({ id: 'test', kind: 'test', from, region: 'valley', track: tracks.test || (tracks.test = testTrack()), cargo: (Progress.get(from) || {}).cargo || ['crate', 'crate'] });
  }
  function testTrack() { return Track.compile(TEST_HILL, 1); }
  function tryPart(part) {
    const b = Object.assign({}, Garage.build), slot = ['engine', 'energy', 'gear', 'gadget'].find((s) => part in PARTS[s]);
    const next = Progress.next();
    b[slot] = part;
    if (slot === 'energy' && PARTS.energy[part].fuel !== PARTS.engine[b.engine].fuel) { const e = Object.keys(PARTS.engine).find((k) => Progress.has(k) && PARTS.engine[k].fuel === PARTS.energy[part].fuel); if (e) b.engine = e; }
    if (slot === 'engine' && PARTS.engine[part].fuel !== PARTS.energy[b.energy].fuel) { const e = Object.keys(PARTS.energy).find((k) => Progress.has(k) && PARTS.energy[k].fuel === PARTS.engine[part].fuel); if (e) b.energy = e; }
    Save.data.build = Build.fix(b, Save.data.parts);
    Garage.start(next ? next.id : ctx.id);
    test();
  }

  function begin(c) {
    const build = Build.fix(Save.data.build || Build.default(), Save.data.parts), diff = Save.data.difficulty;
    ctx = Object.assign({ build, difficulty: diff, trace: [], cheated: false, started: false, flew: false, rolled: null, coinValue: Progress.coinValue(c.kind, c.id) }, c);
    if (ctx.kind === 'delivery') { ctx.star = starTime(ctx.d); ctx.ghost = Save.ghost(ctx.id, diff); ctx.ghostBuild = Build.fix(Save.data.builds[ctx.id] || build); }
    ctx.failX = ctx.kind === 'delivery' && fails[ctx.id] ? fails[ctx.id].x : null;
    run = Sim.create({ track: ctx.track, build, cargo: ctx.cargo, difficulty: diff, upgrades: Save.data.upgrades, seed: ctx.kind === 'endless' ? seedN++ : Utils.hashText(ctx.id) });
    if (typeof Render !== 'undefined' && painted !== ctx.track) { Render.prepare(run); painted = ctx.track; }     // while the screen still covers the road
    UI.show(null);
    go();
    HUD.start(run, ctx);
    if (ctx.kind === 'delivery' && ctx.d.n === 1) HUD.tip('pedals', Input.touch ? esc(tr('Hold the green pedal on the right. The red one brakes.')) : esc(tr('Hold → to drive. ← brakes.')), 12);
  }
  function go() {
    mode = 'drive'; acc = 0; overT = 0; slow = 0;
    Input.clear();
    Sounds.on = true;
    Sound.tune(ctx.region);
    document.activeElement && document.activeElement.blur && document.activeElement.blur();
  }
  function restart() {
    if (ctx.kind === 'endless') begin(endlessCtx(ctx.region));
    else if (ctx.kind === 'test') begin({ id: 'test', kind: 'test', from: ctx.from, region: ctx.region, track: ctx.track, cargo: ctx.cargo });
    else start(ctx.id);
  }
  // from the last mailbox when there is one and the level allows it, else from the start
  const fromMailbox = () => ctx.kind === 'delivery' && run.over === 'failed' && ctx.canRespawn && Save.data.difficulty === ctx.difficulty;
  function retry() {
    if (!fromMailbox()) return restart();
    Sim.respawn(run);
    ctx.canRespawn = false;
    UI.closeAll();
    go();
  }
  function pause() {
    if (mode !== 'drive') return;
    mode = 'paused'; Sound.quiet(); Input.clear();
    UI.dialog(PauseDialog, ctx);
  }
  function resume() { UI.closeAll(); if (mode === 'paused') { mode = 'drive'; acc = 0; Input.clear(); } }

  // ---------- the ends ----------
  function failed() {
    const x = run.causeX, id = ctx.id;
    ctx.canRespawn = !DIFF[ctx.difficulty].noMailbox && run.mailbox >= 0;
    const a = { id, kind: ctx.kind, track: ctx.track, cause: run.cause, x, distance: run.distance, mailbox: ctx.canRespawn, best: ctx.best, hint: null };
    if (ctx.kind === 'test') { restart(); return; }                     // on the test hill a failure is only a new start
    const load = Sim.result(run);
    if (run.cause === 'cargo' && load.cargoLeft === load.cargoTotal) a.cause = 'cargoBroken';              // nothing fell out, it is broken
    if (ctx.kind === 'delivery' && x < ctx.track.startX - 3) { a.cause = 'wrongWay'; a.hint = hintFor('wrongWay', ctx.build); }        // no lesson about the machine
    else if (ctx.kind === 'delivery') {
      const was = fails[id] ? fails[id].far : 0, left = ctx.track.finishX - run.distance;
      if (left < 45) a.left = Math.max(1, Math.round(left)); else if (was && run.distance > was + 4) a.farther = Math.round(run.distance - was);
      fails[id] = { x, cause: a.cause, far: Math.max(was, run.distance) };
      ctx.failX = x;
      if (!ctx.cheated) { Save.data.fails[id] = (Save.data.fails[id] || 0) + 1; Save.write(); }
      const after = DIFF[ctx.difficulty].hintAfter, tries = Save.data.fails[id] || 0;
      // turned over in a flight (or the cargo fell out of that somersault): how the pedals work in the air is told at once, at every
      // level and with pictures, the first time; later it takes turns with the hint about the shape
      const roll = ctx.rolled && run.t - ctx.rolled.t < 3 && /^(tip|cargo)/.test(run.cause) ? (ctx.rolled.back ? 'air' : 'airFront') : null;
      if (after && tries >= after) a.hint = hintFor(roll && tries % 2 ? roll : a.cause, ctx.build);
      if (roll && !Save.data.seen['tip.air']) { Save.data.seen['tip.air'] = true; Save.write(); a.hint = hintFor(roll, ctx.build); a.air = true; }
    } else {
      const coins = run.coins * ctx.coinValue;
      if (!ctx.cheated) {
        const e = Save.data.endless[ctx.region] = Save.data.endless[ctx.region] || {};
        if (run.distance > (e[ctx.difficulty] || 0)) { a.record = true; e[ctx.difficulty] = Math.round(run.distance); }
        Save.data.coins += coins; Save.write();
      }
    }
    UI.dialog(FailDialog, a);
  }
  function delivered() {
    const result = Sim.result(run), id = ctx.id;
    const had = Save.data.done[id] && Save.data.done[id][ctx.difficulty], oldTime = had ? had.time : 0;
    const gain = Progress.finish(ctx.d, ctx.difficulty, result, ctx.cheated), coins = Progress.pay(run, ctx.coinValue, gain);
    if (!ctx.cheated) {
      Save.data.coins += coins;
      Save.data.builds[id] = Object.assign({}, ctx.build);
      for (const p of result.parcels || []) if (!Save.data.parcels.includes(p)) Save.data.parcels.push(p);
      gain.parts.forEach((p) => { Save.data.seen['new.' + p] = true; });
      if (!oldTime || result.time < oldTime) Save.setGhost(id, ctx.difficulty, ctx.trace);
      delete fails[id];
      Save.write();
    }
    HUD.stop();
    const next = Progress.after(id);
    UI.show('result', { d: ctx.d, result, gain, coins, again: ctx.coinValue < RULES.coinValue, star: ctx.star, cargoStar: RULES.cargoStar, next: next && Progress.isOpen(next) ? next : null, cheated: ctx.cheated });
  }

  // ---------- the drive behind the title screen ----------
  function demo(on) {
    if (!on) { if (ctx && ctx.demo) { run = null; ctx = null; } return; }
    const d = Progress.list()[0], build = Build.fix(Save.data.build || Build.default(), Save.data.parts);
    ctx = { demo: true, id: d.id, kind: 'demo', region: d.region, track: track(d.id), build };
    run = Sim.create({ track: ctx.track, build, cargo: d.cargo, difficulty: 'easy', upgrades: {}, seed: 7 });
    mode = 'menu'; acc = 0;
  }

  // did it turn over because of a flight? A flight: a moment in the air with the wheels under the machine (one that falls over from a
  // climb has none). It lasts until it stands on its wheels again, so lying on the roof belongs to it. ctx.rolled = { back, t }: the last time
  function flight(car) {
    const lean = Utils.angle(car.body.a - Track.slopeAt(run.track, car.body.x, 1, car.body.y));
    if (Math.abs(lean) < 0.6) ctx.flew = car.air > 0.25 || (car.air > 0 && ctx.flew);
    if (ctx.flew && Math.abs(lean) > 1.6) ctx.rolled = { back: car.body.a - car.turned > 0, t: run.t };
  }

  // ---------- every frame ----------
  function step(dt) {
    const demoOn = mode === 'menu' && ctx && ctx.demo && run;
    if (!demoOn && mode !== 'drive' && mode !== 'over') return;
    if (slow > 0) { slow -= dt; dt *= 0.35; }
    acc = Math.min(acc + dt, 0.1);
    const input = demoOn ? Bot.drive(run) : Input.read();
    if (mode === 'over') { input.gas = 0; input.brake = 0; input.horn = false; input.gadget = false; }
    while (acc >= Sim.DT) {
      acc -= Sim.DT;
      Sim.step(run, input);
      if (mode === 'drive' && ctx.kind === 'delivery' && run.t * 10 >= ctx.trace.length) { const b = run.car.body; ctx.trace.push([+b.x.toFixed(2), +b.y.toFixed(2), +b.a.toFixed(2)]); }
      if (mode === 'drive') flight(run.car);
      if (run.over && mode === 'drive') { mode = 'over'; overT = run.over === 'failed' ? 0.75 : 1.3; if (run.over === 'failed') slow = 0.35; }
    }
    if (demoOn) { if (run.over || run.t > 60) demo(true); return; }
    if (input.gas) HUD.tipDone('pedals');
    if (mode === 'over' && overT > 0 && (overT -= dt) <= 0) { if (run.over === 'failed') failed(); else if (ctx.kind === 'test') restart(); else delivered(); }
    Sounds.frame(run, input, dt);
    HUD.frame(run, dt);
  }
  function view() {
    const g = ctx && ctx.ghost && mode !== 'menu' ? ctx.ghost[Math.floor(run.t * 10)] : null;
    return { top: ctx && ctx.demo ? 0 : 50, bottom: 0, alive: !!ctx && Save.isDone(ctx.id), ghost: g ? { x: g[0], y: g[1], a: g[2], build: ctx.ghostBuild } : null };
  }
  function draw() { if (run && ctx && (ctx.demo || mode !== 'menu' || UI.name === 'result')) { Draw.frame(run, acc / Sim.DT, view()); return true; } return false; }

  // ---------- keys while driving; the cheats ----------
  function key(e) {
    if (e.altKey && cheat(e)) return true;
    if (mode === 'over' && run.over === 'failed' && !UI.hasDialog && (e.code === 'KeyR' || e.code === 'Enter')) { overT = 0; failed(); if (UI.hasDialog) retry(); return true; }
    if (mode !== 'drive') return false;
    if (e.code === 'Escape' || e.code === 'KeyP') { pause(); return true; }
    if (e.code === 'KeyR') { restart(); return true; }
    if (e.code === 'KeyG' && ctx.kind === 'test') { toGarage(); return true; }
    return Input.press(e);
  }
  // Alt+1…7 a region with its parts, Alt+E energy, Alt+F the next mailbox, Alt+C coins (SPEC.md, "Cheats")
  function cheat(e) {
    const n = /^Digit([1-7])$/.exec(e.code), driving = mode === 'drive' && ctx && !ctx.demo;
    if (n) {
      const r = REGIONS[+n[1] - 1];
      Save.data.cheated = true; Save.data.openTo = Math.max(Save.data.openTo, +n[1]); Save.data.seen.intro = true;
      Progress.list().filter((d) => REGIONS.findIndex((x) => x.id === d.region) < +n[1] - 1).forEach((d) => (d.opens || []).forEach(Progress.givePart));
      Progress.sync(); Save.write(); map();
      UI.toast(tr('Cheat: {what}', { what: tr(r.name) }), 'cheat');
    } else if (e.code === 'KeyC') { Save.data.coins += 1000; Save.data.cheated = true; Save.write(); UI.refresh(); UI.toast(tr('Cheat: {what}', { what: '+1000' }), 'cheat'); }
    else if (e.code === 'KeyE' && driving) { run.energy = 1; ctx.cheated = true; UI.toast(tr('Cheat: {what}', { what: tr('full energy') }), 'cheat'); }
    else if (e.code === 'KeyF' && driving) { jump(); ctx.cheated = true; UI.toast(tr('Cheat: {what}', { what: tr('to the next mailbox') }), 'cheat'); }
    else return false;
    return true;
  }

  // the machine stands at the next mailbox, or close to the finish
  function jump() {
    const x = run.car.body.x, box = (run.things || []).find((q) => q.type === 'mailbox' && q.x > x + 2);
    if (box) Sim.checkpoint(run, box); else run.saved = { x: ctx.track.finishX - 12, energy: run.energy, cargo: run.cargo.map((b) => ({ hp: b.hp, lost: b.lost })) };
    Sim.respawn(run);
  }

  function changed(name) {                                 // a screen was shown
    document.documentElement.classList.toggle('titled', name === 'title');
    if (name) Sound.tune(name === 'garage' ? 'garage' : name === 'title' || name === 'map' ? 'valley' : ctx && ctx.region || 'valley');
  }
  function difficultyChanged() {
    const t = document.getElementById('diffText'), n = document.getElementById('diffNote');
    if (t) t.textContent = DIFF_TEXT();
    if (n && ctx) n.hidden = Save.data.difficulty === ctx.difficulty;
    const again = document.querySelector('.fail [data-act="again"] span');
    if (again && ctx && run) again.textContent = fromMailbox() ? tr('Try again from the mailbox') : tr('Try again');
  }

  return {
    play, map, scout, garage, toGarage, start, test, tryPart, restart, retry, pause, resume, demo, step, draw, key, changed, difficultyChanged, track, starTime,
    endless(r) { garage('endless:' + r); },
    lastFail: (id) => fails[id] || null,
    get run() { return run; }, get ctx() { return ctx; }, get mode() { return mode; },
    // a fresh attempt loses little: the game may reload for an update only here
    idle: () => (UI.name === 'title' || UI.name === 'map') && !UI.hasDialog
  };
})();

// ---------- the page ----------
(() => {
  const canvas = document.getElementById('game');
  let raf = 0, last = 0;

  function loop(now) {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    Flow.step(dt);
    Flow.draw();
    UI.frame(dt);
  }
  function wake() { cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(loop); }

  Draw.init(canvas);
  Input.bind(document.getElementById('pads'));
  I18N.load();
  Progress.sync();
  I18N.onChange(() => UI.refresh());

  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && !e.altKey) return;
    if (Flow.key(e) || UI.onKey(e)) e.preventDefault();
  });
  let resizeT = 0;
  window.addEventListener('resize', () => {
    clearTimeout(resizeT);
    resizeT = setTimeout(() => { UI.resized(); HUD.resize(); }, 60);
  });
  // a hidden page: the drive waits, the loop stops (Render gives its caches back by itself)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { Flow.pause(); cancelAnimationFrame(raf); } else wake();
  });
  window.addEventListener('pageshow', wake);
  // the bridge between the events of the run and the line of messages
  Events.on('mailbox', () => { if (Sounds.on) HUD.message(tr('Mailbox!'), 'good'); });
  Events.on('energyLow', () => { if (Sounds.on) HUD.message(tr('Little energy is left'), 'bad'); });
  Events.on('overheat', () => { if (Sounds.on) HUD.message(tr('Too hot! Off the gas for a moment'), 'bad'); });
  Events.on('cargoLost', (e) => { if (Sounds.on) HUD.message(tr('{what} is lost!', { what: tr(CARGO_TEXT[e.kind] || e.kind) }), 'bad'); });
  Events.on('flip', (e) => { if (Sounds.on) HUD.message(e.turns > 1 ? tr('A double somersault!') : tr('A somersault!'), 'good'); });
  Events.on('parcel', () => { if (Sounds.on) HUD.message(tr('A hidden parcel!'), 'good'); });
  Events.on('wall', () => { if (Sounds.on) HUD.message(tr('It does not go up here. There is another way!'), 'bad', 3.2); });
  Events.on('clog', () => { if (Sounds.on) HUD.message(tr('Sand on the sticky wheels'), 'bad'); });

  UI.show('title');
  wake();
  AppUpdate.watch(() => Flow.idle());
})();
