'use strict';

// Dev Life — render/scene.js: the main scene (spec/screens.md › The main screen): the home in a cut-away, like a
// doll's house on a calm backdrop, with the hero at the spot of the current activity (walking between the spots, up
// and down the house's stairs, out through the door and back), the flatmates living their own simple days (Max in
// the dorm and the shared flat, a third flatmate in the flat), the family by the hour (PeopleArt.household: the
// partner, the kids, the pet, the parents at theirs), the windows' sky, city, tree and weather by the hour and the season (snow lying
// in winter, blossom in spring, birds in summer, falling leaves in autumn), and the light of the hour over
// everything — the warm lamps and the cool glow of the screens at night, the sun's patch in the morning and the
// evening. When the hero is out (classes, an exam, a job, the café, a club, sport) the room stays without him and
// a framed picture of the place (render/vignettes.js) is laid over it, the hero in it. The effects' pop-ups (an
// icon with a drawn ▲ or ▼) float over the hero wherever he is. Drawn from a view built from S (Scene.view is
// render/'s only reader of S), so a fixture is all a frame needs. Layers, back to front: the backdrop, the outside
// through the glass, the room's sprite (art/rooms.js, cached per size), the devices and the people, the light map
// (cached by the game minute and the lights, multiplied), the glows, the lit screens and bulbs, the vignette's
// panel, the pop-ups. Redraws at a capped rate (constants.js › scene timing): fast while something moves, slow
// when only the breathing does. On a portrait phone the home is shown larger than the screen and follows the hero;
// a sideways swipe pans it. Owner: session 1 · track B (look frame) (first version); session 2 · track C (scene).
// Contract: spec/contracts.md › Drawing.
//
//   Scene.attach(canvas)          sizes it to its box × devicePixelRatio and keeps it sized; listens to the Bus
//                                 (pop, activity, speed) and to swipes (the portrait pan)
//   Scene.view(S) → { hourF, date: { y, m, d, dow }, season, weather, year, homeId, now, out, vignette, hero,
//                     others, cast, desk, extras, job: { kind, where, title } | null, kids, partner: { look, name, stage }
//                     | null, pc, lights: { lamp, monitor,
//                     item, on }, pops }   (hero = HeroArt.params
//                     + { spot }; others = PeopleArt params + { x, y, facing, heightCm, weightKg, clothes, colors,
//                     room, hold }; pops = [{ icon, sign, t }])
//   Scene.frame(S, dtReal, calm)  one frame; dtReal 0 draws at once and settles every walk and fade (a steps file);
//                                 calm (paused, the start screen): the idle animation at SCENE_FPS_CALM
//   Scene.busy() → bool           a walk, a fade, a pop-up or a swipe going on (needs every frame)
//   Scene.pick(x, y) → 'desk' | 'window' | 'hero' | null    CSS px of the canvas (the vignette's panel is 'hero')
//   Scene.setInsets(fn)           fn(w, h) → { top, right, bottom, left } in CSS px: the parts of the screen the HUD
//                                 covers, so the home is fitted into the rest (defaults below, by the screen's shape)
//   Scene.layout() → { x, y, w, h, scale, area: { x, y, w, h }, pans }   the home's box in the last frame (CSS px)
//   Scene.debug                   { weather, season } overrides for the tools' screenshots (null = from the state)
//
// game.js gives Scene.setInsets the HUD's measured sizes (Game.insets). The weather is not in the state: it comes
// from Rng.stream(Rng.hash('weather', day)) by the season (weatherOf below). What the hero does and where is S.now exactly as the sim set it for the hour on the clock (sim/clock.js ›
// now: the activity, its detail, the place and an 'out' activity's vignette) — the scene never guesses a place, so
// it always agrees with the HUD's "now" line; an 'out' activity without a vignette (an old fixture) gets the neutral
// stand-in. The flatmates' days (Max's, the third flatmate's) are cosmetic: no sim behind them.

const Scene = (() => {
  const PI = Math.PI;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // constants.js › scene timing (a top-level const is not a property of globalThis: read each by name)
  const K = {
    SCENE_DOOR_FADE_S: typeof SCENE_DOOR_FADE_S !== 'undefined' ? SCENE_DOOR_FADE_S : undefined,
    SCENE_FPS_ACTIVE: typeof SCENE_FPS_ACTIVE !== 'undefined' ? SCENE_FPS_ACTIVE : undefined,
    SCENE_FPS_IDLE: typeof SCENE_FPS_IDLE !== 'undefined' ? SCENE_FPS_IDLE : undefined,
    SCENE_FPS_CALM: typeof SCENE_FPS_CALM !== 'undefined' ? SCENE_FPS_CALM : undefined,
    SCENE_LIGHT_STEP_H: typeof SCENE_LIGHT_STEP_H !== 'undefined' ? SCENE_LIGHT_STEP_H : undefined,
    SCENE_FIT_MIN_SCALE: typeof SCENE_FIT_MIN_SCALE !== 'undefined' ? SCENE_FIT_MIN_SCALE : undefined,
    SCENE_MIN_SCALE_PORTRAIT: typeof SCENE_MIN_SCALE_PORTRAIT !== 'undefined' ? SCENE_MIN_SCALE_PORTRAIT : undefined,
    SCENE_PAN_RETURN_S: typeof SCENE_PAN_RETURN_S !== 'undefined' ? SCENE_PAN_RETURN_S : undefined,
    SCENE_POPS_MAX: typeof SCENE_POPS_MAX !== 'undefined' ? SCENE_POPS_MAX : undefined,
    SCENE_POP_S: typeof SCENE_POP_S !== 'undefined' ? SCENE_POP_S : undefined,
    SCENE_POSE_TWEEN_S: typeof SCENE_POSE_TWEEN_S !== 'undefined' ? SCENE_POSE_TWEEN_S : undefined,
    SCENE_VIGNETTE_FADE_S: typeof SCENE_VIGNETTE_FADE_S !== 'undefined' ? SCENE_VIGNETTE_FADE_S : undefined,
    SCENE_WALK_MPS: typeof SCENE_WALK_MPS !== 'undefined' ? SCENE_WALK_MPS : undefined,
    SCENE_WALK_SPEEDUP: typeof SCENE_WALK_SPEEDUP !== 'undefined' ? SCENE_WALK_SPEEDUP : undefined
  };
  const C = (name, dflt) => (K[name] !== undefined ? K[name] : dflt);
  const SLAB = 0.24, SIDE = 0.2, FLOOR_D = 0.34, BASE = 0.2;   // the cut-away's section, metres
  // a cheap hash to 0..1 for the hot loops (no generator object per frame): two integers in, a float out
  function h01(a, b) {
    let x = (Math.imul(a | 0, 0x9e3779b1) ^ Math.imul((b | 0) + 0x632be5ab, 0x85ebca6b)) >>> 0;
    x ^= x >>> 15; x = Math.imul(x, 0x2c1b3c6d) >>> 0; x ^= x >>> 12; x = Math.imul(x, 0x297a2d39) >>> 0; x ^= x >>> 15;
    return (x >>> 0) / 4294967296;
  }

  let canvas = null, ctx = null, dpr = 1, cssW = 0, cssH = 0;
  let insetsFn = null;
  const st = {
    t: 0, acc: 0, dirty: true, sizeKey: '', speed: 1,
    sprite: null, spriteKey: '', lightKey: '',
    hero: null,               // { x, y, pose, facing, from, tween, mode: 'at'|'walk'|'leave'|'out'|'enter', target, tpose, alpha }
    vig: { id: null, act: null, a: 0, rect: null, inner: null, head: null },
    pops: [], rects: {}, cam: null, moving: false, screens: [],
    pan: 0, panAt: -1e9, drag: null
  };
  const debug = { weather: null, season: null };

  // ---------- the canvas ----------
  function resize() {
    if (!canvas) return;
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    const r = Math.min(window.devicePixelRatio || 1, 3);
    const key = w + 'x' + h + '@' + r;
    if (key === st.sizeKey) return;
    st.sizeKey = key;
    cssW = w; cssH = h; dpr = r;
    canvas.width = Math.max(1, Math.round(w * r));
    canvas.height = Math.max(1, Math.round(h * r));
    st.dirty = true;
  }
  function attach(cv) {
    canvas = cv;
    ctx = cv.getContext('2d');
    resize();
    window.addEventListener('resize', resize);
    if (window.visualViewport) window.visualViewport.addEventListener('resize', resize);
    if (typeof Bus !== 'undefined') {
      Bus.on('pop', (d) => {
        // the same icon still rising is not doubled; a fast clock's flood is capped
        for (const p of st.pops) if (p.kind === d.kind && p.id === d.id && p.sign === d.sign && p.t < C('SCENE_POP_S', 1.8) * 0.6) return;
        st.pops.push({ kind: d.kind, id: d.id, sign: d.sign, t: 0, icon: popIcon(d) });
        if (st.pops.length > C('SCENE_POPS_MAX', 4)) st.pops.shift();
        st.dirty = true;
      });
      Bus.on('activity', () => { st.pan = 0; st.dirty = true; });
      Bus.on('speed', (d) => { st.speed = d && typeof d.speed === 'number' ? d.speed : 1; });
    }
    // a sideways swipe pans a home that is wider than the screen (portrait)
    cv.addEventListener('pointerdown', (e) => { st.drag = { x: e.clientX, pan: st.pan, moved: false }; });
    cv.addEventListener('pointermove', (e) => {
      if (!st.drag) return;
      const dx = e.clientX - st.drag.x;
      if (Math.abs(dx) > 8) st.drag.moved = true;
      if (st.drag.moved) { st.pan = st.drag.pan + dx; st.panAt = st.t; st.dirty = true; }
    });
    const up = () => { st.drag = null; };
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', up);
  }

  // where the HUD sits (CSS px), by the screen's shape (spec/screens.md › Phone and tablet)
  function insets(w, h) {
    if (insetsFn) return insetsFn(w, h);
    if (h > w) return { top: 56, right: 0, bottom: Math.round(h * 0.4), left: 0 };       // portrait: the scene on top
    if (h < 520) return { top: 44, right: 8, bottom: 54, left: 60 };                     // a phone in landscape
    return { top: 64, right: 28, bottom: 132, left: 210 };                              // desktop, tablet
  }

  // ---------- the view: everything the frame needs, read from S ----------
  const MAX_LOOK = { body: 'a', skin: 1, hair: 'curly', hairColor: 0, eyes: 0, beard: false };
  const MAX_COLORS = { top: Palette.TOPS[1], top2: Palette.shade(Palette.TOPS[1], -0.12), bottom: '#46506a', shoes: '#3a3f4a', blanket: Palette.FABRIC.blanket2 };
  const MATE_LOOK = { body: 'b', skin: 3, hair: 'long', hairColor: 1, eyes: 0, beard: false };
  const MATE_COLORS = { top: Palette.TOPS[3], top2: Palette.shade(Palette.TOPS[3], -0.15), bottom: '#3d4a63', shoes: '#e9e4da' };
  const CAST = {
    max: { look: MAX_LOOK, colors: MAX_COLORS, heightCm: 176, weightKg: 74 },
    mate: { look: MATE_LOOK, colors: MATE_COLORS, heightCm: 166, weightKg: 58 }
  };
  const ACT = {};
  if (typeof ACTIVITIES !== 'undefined') for (const a of ACTIVITIES) ACT[a.id] = a;

  function weatherOf(day, season) {
    const r = Rng.stream(Rng.hash('weather', day));
    const x = r.float();
    const odds = { winter: [['snow', 0.35], ['cloudy', 0.35]], spring: [['rain', 0.22], ['cloudy', 0.28]], summer: [['rain', 0.14], ['cloudy', 0.2]], autumn: [['rain', 0.32], ['cloudy', 0.33]] }[season] || [];
    let acc = 0;
    for (const o of odds) { acc += o[1]; if (x < acc) return o[0]; }
    return 'clear';
  }
  // snow lies on the roofs and the ground most winter days (and every day it snows)
  function snowLying(day, season, weather) { return season === 'winter' && (weather === 'snow' || h01(day, 77) < 0.7); }

  // what the hero does now: S.now as the sim set it for this hour (asleep at home when there is none)
  function nowOf(S) {
    const n = S.now;
    return n && n.act ? n : { act: 'sleep', until: S.hour + 1, place: 'home', vignette: null, detail: null };
  }

  // Max's day (cosmetic, by the hour and the weekday, a little different every day): a key of the layout's
  // others.max, or null when he is out. In the flat he cooks and eats in the kitchen; in the dorm at his desk.
  const dayPick = { day: -1, a: 0, b: 0, c: 0, d: 0 };
  function picks(day) {
    if (dayPick.day !== day) { dayPick.day = day; dayPick.a = h01(day, 1); dayPick.b = h01(day, 2); dayPick.c = h01(day, 3); dayPick.d = h01(day, 4); }
    return dayPick;
  }
  const EVENING_FLAT = ['guitar', 'desk', 'mug', 'read', 'phone'], EVENING_DORM = ['guitar', 'desk', 'read', 'phone', 'desk'];
  function maxPlan(h, dow, day, spots) {
    const p = picks(day);
    const weekend = dow >= 5, party = dow === 4 || dow === 5;        // Friday and Saturday nights out
    const wake = weekend ? 10.2 : 7.6;
    if (party && p.a < 0.6 && h >= 20.5) return null;
    if (dow === 5 && p.a < 0.6 && h < 2) return null;                // Saturday: back late from Friday's
    if (h < wake || h >= 23.7) return 'sleep';
    if (h < wake + 0.6) return 'phone';
    if (h < wake + 1.0) return spots.eat ? 'eat' : 'desk';
    if (!weekend && h < 16.4 && !(dow === 2 && h >= 13)) return null;   // classes (Wednesday afternoons free)
    if (weekend && h >= 12.5 && h < 15.5 && p.b < 0.6) return null;
    if (h < 17.2) return 'read';
    if (h < 19) return 'desk';
    if (h < 19.75) return spots.cook && p.c < 0.4 ? 'cook' : 'eat';
    if (h < 22.3) {
      const opts = spots.mug ? EVENING_FLAT : EVENING_DORM;
      return opts[Math.floor(p.d * opts.length + (h - 19.75) / 1.3) % opts.length];
    }
    return 'desk';
  }
  // the third flatmate (the shared flat): breakfast, the evening in the kitchen some days, else in her room
  function matePlan(h, dow, day) {
    const p = picks(day);
    const weekend = dow >= 5;
    if (!weekend && h >= 7.1 && h < 7.7) return 'mug';
    if (weekend && h >= 9.6 && h < 10.4) return 'mug';
    if (h >= 18.3 && h < 19.1) return p.c < 0.4 ? 'eat' : 'cook';
    if (h >= 19.1 && h < 19.8) return 'eat';
    if (h >= 19.8 && h < 21.4 && p.b < 0.55) return 'mug';
    if (h >= 21.4 && h < 21.7 && p.a < 0.35) return 'phone';
    return null;
  }
  const POSE_OF = { eat: 'eat', guitar: 'sit', mug: 'sit', cook: 'cook' };
  const HOLD_OF = { guitar: 'guitar', mug: 'mug' };
  const STEP_IN = { eat: 'desk', mug: 'sit', guitar: 'sit', cook: 'eat' };
  function otherAt(who, key, spots, heroSpot, hero) {
    let k = key;
    if (!spots[k]) k = STEP_IN[k] && spots[STEP_IN[k]] ? STEP_IN[k] : spots.sit ? 'sit' : null;
    if (!k) return null;
    let sp = spots[k];
    let pose = POSE_OF[key] || sp.pose, hold = sp.hold || HOLD_OF[key] || null;
    // the hero stands at the stove (or sits in that chair): the flatmate takes a seat at the table instead
    if (heroSpot && heroSpot.room === sp.room && Math.abs(heroSpot.x - sp.x) < 0.4) {
      const alt = spots.mug || spots.sit;
      if (!alt || Math.abs(heroSpot.x - alt.x) < 0.4) return null;
      sp = alt; pose = alt.pose; hold = alt.hold || null;
    }
    const c = CAST[who];
    return { who, age: who === 'max' ? hero.age : hero.age + 1, look: c.look, pose, t: 0, x: sp.x, y: sp.y, facing: sp.facing || 1,
      heightCm: c.heightCm, weightKg: c.weightKg, clothes: pose === 'sleep' ? 'pyjamas' : 'hoodie', colors: c.colors, mood: 0.3,
      seed: who === 'max' ? 41 : 23, room: sp.room || null, hold };
  }

  // time with the family: whoever is at home and awake (the partner, the kids, a baby carried) comes to the hero's
  // room — the free family spots there (the sofa, the play mat), the nearest first; the sleeping stay in bed
  const ASLEEP = { sleep: 1, crib: 1, bed: 1 };
  function gather(others, L, spot) {
    const room = spot.room || null;
    const sets = ['partner', 'kid1', 'kid2', 'kid3', 'baby'].filter((k) => L.others[k]);
    const pool = [];
    for (const k of sets) {
      for (const key of Object.keys(L.others[k])) {
        const sp = L.others[k][key];
        if (!sp || (sp.room || null) !== room || ASLEEP[key] || sp.pose === 'sleep' || sp.pose === 'cook' || sp.pose === 'desk' || sp.pose === 'write') continue;
        if (!pool.some((q) => Math.abs(q.sp.x - sp.x) < 0.05 && Math.abs(q.sp.y - sp.y) < 0.05)) pool.push({ key, sp });
      }
    }
    const taken = [spot];
    for (const o of others) if ((o.room || null) === room && o.who !== 'cat' && o.who !== 'dog') taken.push(o);
    const clash = (sp) => taken.some((q) => Math.abs(q.x - sp.x) < 0.38 && Math.abs((q.y || 0) - (sp.y || 0)) < 0.6);
    for (const o of others) {
      if ((o.who !== 'partner' && o.who !== 'kid') || ASLEEP[o.spot] || o.pose === 'sleep' || (o.room || null) === room) continue;
      const free = pool.filter((q) => !clash(q.sp)).sort((a, b) => Math.abs(a.sp.x - spot.x) - Math.abs(b.sp.x - spot.x));
      // an adult takes a seat, a small child the mat first
      const small = o.who === 'kid' && (o.kind === 'baby' || o.kind === 'toddler');
      const pick = free.find((q) => (small ? q.sp.pose === 'play' || !q.sp.seat : !!q.sp.seat || o.who === 'kid')) || free[0];
      if (!pick) continue;
      const sp = pick.sp;
      let pose = sp.pose;
      if (o.who === 'kid') pose = o.kind === 'baby' ? 'sit' : o.kind === 'toddler' ? 'play' : sp.seat && o.kind === 'school' ? 'play' : pose === 'stand' ? 'play' : pose;
      if (o.hold === 'baby') pose = 'stand';
      o.x = sp.x; o.facing = sp.facing || 1; o.room = sp.room || null; o.spot = pick.key; o.pose = pose;
      o.y = sp.y;
      if (sp.seat && (o.age || 0) >= 4 && pose !== 'stand' && typeof HeroArt.measures === 'function') o.y = sp.y - (sp.seat - HeroArt.measures(o).L * 0.53);
      taken.push(sp);
    }
  }

  function view(S) {
    const at = Cal.at(S.hour);
    const hourF = at.h + (S.frac || 0);
    const season = debug.season || Cal.season(at.m);
    const weather = debug.weather || weatherOf(at.day, season);
    const homeId = S.home && S.home.id;
    const L = RoomsArt.layout(homeId);
    const now = nowOf(S);
    const out = now.place === 'out';
    let spot = out ? null : (L.spots[now.act] || L.spots.stand);
    let pose = spot ? spot.pose : null;
    // a hobby at the desk: games on the computer
    const hobby = now.detail || (S.routine && S.routine.choices && S.routine.choices.hobby);
    if (spot && now.act === 'hobby' && hobby === 'games') { spot = L.spots.study; pose = 'desk'; }
    const hero = HeroArt.params(S, pose || 'stand');
    hero.spot = spot;
    if (now.act === 'chores' && pose === 'stand') hero.hold = 'mug';
    const pal = Palette.at(hourF, season);
    // the others at home: the flatmates by their days; a partner and kids (session 4 draws their own days)
    const others = [];
    const friends = (S.people && S.people.friends) || [];
    if (L.others.max && friends.some((f) => f.id === 'max')) {
      const k = maxPlan(hourF, at.dow, at.day, L.others.max);
      const o = k && otherAt('max', k, L.others.max, spot, hero);
      if (o) others.push(o);
    }
    if (L.others.mate) {
      const k = matePlan(hourF, at.dow, at.day);
      const o = k && otherAt('mate', k, L.others.mate, spot, hero);
      if (o && !others.some((x) => x.room === o.room && Math.abs(x.x - o.x) < 0.4)) others.push(o);
    }
    // the family at home by the hour (art/people.js: the partner, the kids, the pet, the parents at theirs)
    if (typeof PeopleArt !== 'undefined' && typeof PeopleArt.household === 'function') {
      for (const o of PeopleArt.household(S, L, { spot, hourF, dow: at.dow, day: at.day })) others.push(o);
      if (now.act === 'family' && spot) gather(others, L, spot);
    }
    // the machine at home and the lights
    const c = S.computer || {};
    const mach = (c.machines || []).find((m) => m.id === c.main) || (c.machines || [])[0];
    const atPc = !out && pose === 'desk';
    const lampItem = (S.desk && S.desk.items && S.desk.items.lamp) || 'ceiling-light';
    const v = {
      hourF, date: { y: at.y, m: at.m, d: at.d, dow: at.dow }, day: at.day, season, weather, year: at.y,
      snow: snowLying(at.day, season, weather),
      homeId, now, out, vignette: out ? now.vignette || null : null, hero, others, cast: CAST,
      desk: (S.desk && S.desk.items) || {}, extras: (S.desk && S.desk.extras) || [], cars: ((S.home && S.home.cars) || []).map((c) => c.id),
      // the places (render/vignettes-work.js) read the job and the kids from here, never from S
      job: S.job ? { kind: S.job.kind, where: S.job.where, title: S.job.title } : null,
      kids: ((S.people && S.people.kids) || []).map((k) => ({ born: k.born, look: k.look, bond: k.bond, name: k.name })),
      // (none while the partner stays with their parents for a time apart: partner.away, sim/neglect.js)
      partner: S.people && S.people.partner && !(S.people.partner.away && S.hour < S.people.partner.away.until)
        ? { look: S.people.partner.look, name: S.people.partner.name, stage: S.people.partner.stage } : null,
      pc: { kind: (mach && mach.kind) || 'laptop', glow: atPc ? 1 : 0, model: mach && mach.model },
      lights: { lamp: 0, monitor: atPc ? 1 : 0, item: lampItem, on: [] },
      pops: st.pops.map((p) => ({ icon: p.icon, sign: p.sign, t: p.t }))
    };
    lightsOf(v, L, pal, spot, pose);
    return v;
  }
  // which lamps are on: at night, in a room where someone is awake (the dorm, one room: the hero's ceiling light,
  // off while the roommate sleeps, and Max's desk lamp while he sits at it)
  function lightsOf(v, L, pal, spot, pose) {
    const night = pal.night > 0.25;
    const heroAwake = !!spot && pose !== 'sleep';
    const sleeper = v.others.some((o) => o.pose === 'sleep');
    for (let i = 0; i < L.lights.length; i++) {
      const li = L.lights[i];
      let on = false;
      if (night) {
        if (li.owner === 'max') on = v.others.some((o) => o.who === 'max' && o.pose === 'desk');
        else if (L.id === 'dorm' || !li.room) on = heroAwake && !sleeper;
        else on = (heroAwake && spot.room === li.room) || v.others.some((o) => o.room === li.room && o.pose !== 'sleep');
      }
      v.lights.on.push(on);
      if (on && li.owner === 'hero') v.lights.lamp = 1;
    }
  }
  function popIcon(p) {
    if (p.kind === 'money') return '🪙';
    if (p.kind === 'meter') { const m = typeof METERS !== 'undefined' && METERS.find((x) => x.id === p.id); return m ? m.icon : '✨'; }
    if (p.kind === 'skill') { const s = typeof SKILLS !== 'undefined' && SKILLS.find && SKILLS.find((x) => x.id === p.id); return (s && s.icon) || '📚'; }
    return '✨';
  }

  // ---------- drawn icons: Icons.draw when the engine has the drawing, a plain shape otherwise ----------
  const glyphOk = {};
  function hasGlyph(ch) {
    let ok = glyphOk[ch];
    if (ok === undefined) {
      const b = ch.replace(/️/g, '');
      ok = glyphOk[ch] = typeof Icons !== 'undefined' && typeof Icons.draw === 'function' && typeof ICONS !== 'undefined' && !!((ICONS.mono && ICONS.mono[b]) || (ICONS.color && ICONS.color[b]));
    }
    return ok;
  }
  function glyph(g, ch, x, y, size, color) {
    if (hasGlyph(ch)) { Icons.draw(g, ch, x, y, size, color); return; }
    // until tools/icons-build.js adds the drawing: a plain shape in its place
    if (ch === '▲' || ch === '▼') {
      const k = ch === '▲' ? -1 : 1, r = size * 0.42;
      g.fillStyle = color || '#ffffff';
      g.beginPath(); g.moveTo(x, y + k * r); g.lineTo(x + r * 1.1, y - k * r * 0.8); g.lineTo(x - r * 1.1, y - k * r * 0.8); g.closePath(); g.fill();
    } else if (ch === '🪙') {
      g.fillStyle = '#e0a83a'; g.beginPath(); g.arc(x, y, size * 0.4, 0, 2 * PI); g.fill();
      g.fillStyle = '#f6cf6a'; g.beginPath(); g.arc(x, y, size * 0.3, 0, 2 * PI); g.fill();
    } else {
      g.fillStyle = color || '#8fb2dc'; g.beginPath(); g.arc(x, y, size * 0.3, 0, 2 * PI); g.fill();
    }
  }

  // ---------- the hero's place: walks between spots, leaves by the door, comes back ----------
  function placeHero(v, L, dt) {
    const spot = v.hero.spot, pose = v.hero.pose;
    const door = L.anchors.door || { x: L.w / 2 };
    let h = st.hero;
    if (!h || dt === 0 || dt > 2 || st.speed >= 3) {
      if (!h) h = st.hero = { x: 0, y: 0, pose: 'stand', facing: 1, from: null, tween: 1, mode: 'out', target: null, tpose: null, alpha: 0 };
      h.target = spot; h.tpose = pose; h.from = null; h.tween = 1; h.path = null;
      if (spot) { h.mode = 'at'; h.x = spot.x; h.y = spot.y; h.pose = pose; h.facing = spot.facing || 1; h.alpha = 1; }
      else { h.mode = 'out'; h.alpha = 0; h.x = door.x; h.y = L.h; }
      return h;
    }
    if (h.target !== spot || h.tpose !== pose) {
      h.target = spot; h.tpose = pose; h.path = null;
      if (!spot) {
        if (h.mode !== 'out') { h.mode = 'leave'; standUp(h, L); }
      } else if (h.mode === 'out' || (h.mode === 'leave' && h.alpha < 1)) {
        // back through the door (fading in from where a half-done exit left him)
        if (h.mode === 'out') h.alpha = 0;
        h.mode = 'enter'; h.x = door.x; h.y = L.h; h.pose = 'stand'; h.from = null; h.tween = 1;
      } else { h.mode = 'walk'; standUp(h, L); }
    }
    const fade = dt / C('SCENE_DOOR_FADE_S', 0.35);
    h.tween = Math.min(1, h.tween + dt / C('SCENE_POSE_TWEEN_S', 0.45));
    if (h.mode === 'enter' && h.alpha < 1) { h.alpha = Math.min(1, h.alpha + fade); if (h.alpha >= 1) h.mode = 'walk'; return h; }
    if (h.mode === 'enter') h.mode = 'walk';
    if (h.mode === 'walk' || h.mode === 'leave') {
      if (h.tween < 1 && h.pose === 'stand' && h.from) return h;       // still getting up
      // the way: along the floor, up or down the stairs in a house of two floors, along the other floor
      if (!h.path) h.path = h.mode === 'leave' ? route(L, h.y, door.x, L.h) : route(L, h.y, h.target.x, floorOf(L, h.target.y));
      const wp = h.path[0];
      const dx = wp.x - h.x, dy = wp.y - h.y, dist = Math.hypot(dx, dy);
      const step = C('SCENE_WALK_MPS', 1.2) * (C('SCENE_WALK_SPEEDUP', [1, 1, 2, 4])[st.speed] || 1) * dt;
      if (dist > 0.02) {
        if (h.pose !== 'walk') { h.from = h.pose; h.pose = 'walk'; h.tween = 0.6; }
        if (Math.abs(dx) > 0.005) h.facing = dx > 0 ? 1 : -1;
        const k = Math.min(1, step / dist);
        h.x += dx * k; h.y += dy * k;
      } else if (h.path.length > 1) {
        h.x = wp.x; h.y = wp.y; h.path.shift();
      } else if (h.mode === 'leave') {
        // at the door: out of the picture
        h.path = null;
        if (h.pose === 'walk') { h.from = 'walk'; h.pose = 'stand'; h.tween = 0.5; }
        h.alpha = Math.max(0, h.alpha - fade);
        if (h.alpha <= 0) h.mode = 'out';
      } else {
        const sp = h.target;
        h.path = null;
        h.x = sp.x; h.y = sp.y; h.from = h.pose; h.pose = h.tpose; h.facing = sp.facing || 1; h.tween = 0; h.mode = 'at';
      }
    }
    return h;
  }
  // the floor line under a point (a house has two: layout.floors = [upper, ground]; else the home's floor, L.h)
  function floorOf(L, y) {
    if (L.floors) for (const fl of L.floors) if (y <= fl + 0.05) return fl;
    return L.h;
  }
  // the waypoints from the height y0 (a floor line, or a step of the stairs mid-way) to (x1, y1) on a floor line:
  // straight along one floor, or by anchors.stairs to the other
  function route(L, y0, x1, y1) {
    const sr = L.anchors && L.anchors.stairs;
    const end = { x: x1, y: y1 };
    if (!sr) return [end];
    const low = sr.y0 > sr.y1 ? { x: sr.x0, y: sr.y0 } : { x: sr.x1, y: sr.y1 };
    const high = sr.y0 > sr.y1 ? { x: sr.x1, y: sr.y1 } : { x: sr.x0, y: sr.y0 };
    const up = y1 < low.y - 0.05, onStairs = y0 < low.y - 0.05 && y0 > high.y + 0.05;
    if (onStairs) return [up ? high : low, end];
    if (Math.abs(y0 - y1) < 0.05) return [end];
    return up ? [low, high, end] : [high, low, end];
  }
  function standUp(h, L) {
    if (h.pose !== 'stand' && h.pose !== 'walk') { h.from = h.pose; h.pose = 'stand'; h.tween = 0; }
    if (h.pose !== 'walk') h.y = floorOf(L, h.y);     // mid-way up the stairs he walks on from where he is
  }

  // ---------- the camera ----------
  const area = { ins: null, aw: 0, ah: 0 };
  function areaOf() {
    const ins = insets(cssW, cssH);
    area.ins = ins; area.aw = Math.max(80, cssW - ins.left - ins.right); area.ah = Math.max(80, cssH - ins.top - ins.bottom);
    return area;
  }
  function camera(L) {
    const { ins, aw, ah } = areaOf();
    const bw = L.w + 2 * SIDE, bh = L.h + SLAB + FLOOR_D + BASE;
    // a phone held upright shows the home larger than the screen and follows the hero (a swipe pans it); anything
    // wider (a phone sideways, a tablet, a desktop) fits the whole home into the free area beside the HUD, unless
    // that makes it smaller than SCENE_FIT_MIN_SCALE px a metre — then it pans at that size
    const phoneUpright = cssH > cssW && cssW < 600;
    let scale = Math.min(aw / bw, ah / bh);
    if (phoneUpright) scale = Math.min(ah / bh, Math.max((aw / bw) * 1.9, C('SCENE_MIN_SCALE_PORTRAIT', 100)));
    else scale = Math.max(scale, Math.min(ah / bh, C('SCENE_FIT_MIN_SCALE', 28)));
    scale = clamp(scale, 20, 260);
    const roomW = L.w * scale;
    let x = ins.left + (aw - roomW) / 2;
    const y = ins.top + (ah - bh * scale) / 2 + SLAB * scale;
    const pans = roomW + 2 * SIDE * scale > aw + 0.5;     // (a home fitted exactly does not pan by a rounding)
    if (pans) {
      // wider than the screen: follow the hero (or the home's middle), the swipe adds to it, clamped to the box
      const hx = st.hero && st.hero.mode !== 'out' ? st.hero.x : L.w / 2;
      if (st.t - st.panAt > C('SCENE_PAN_RETURN_S', 8) && !st.drag) st.pan *= 0.9;
      x = ins.left + aw / 2 - hx * scale + st.pan;
      const minX = ins.left + aw - (L.w + SIDE) * scale, maxX = ins.left + SIDE * scale;
      const cx = clamp(x, minX, maxX);
      if (cx !== x) st.pan += cx - x;
      x = cx;
    }
    const cam = st.cam || (st.cam = { x: 0, y: 0, scale: 1 });
    cam.x = x; cam.y = y; cam.scale = scale;
    st.lay = { x: x - SIDE * scale, y: y - SLAB * scale, w: bw * scale, h: bh * scale, scale,
      area: { x: ins.left, y: ins.top, w: aw, h: ah }, pans };
    return cam;
  }

  // ---------- the backdrop and the cut-away's section ----------
  function backdrop(pal, L, cam) {
    const bg = ctx.createLinearGradient(0, 0, 0, cssH);
    bg.addColorStop(0, Palette.mix(pal.sky, '#1d2233', 0.62));
    bg.addColorStop(1, Palette.mix(pal.skyLow, '#1d2233', 0.72));
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, cssW, cssH);
    const s = cam.scale;
    const x0 = cam.x - SIDE * s, y0 = cam.y - SLAB * s, w = (L.w + 2 * SIDE) * s, h = (L.h + SLAB + FLOOR_D + BASE) * s;
    // a soft shadow under the box
    ctx.fillStyle = 'rgba(8, 10, 20, 0.28)';
    ctx.beginPath(); ctx.ellipse(x0 + w / 2, y0 + h + 0.06 * s, w * 0.52, 0.12 * s, 0, 0, 2 * PI); ctx.fill();
    // the section: walls, the ceiling slab, the floor's slab, in a warm dark
    const sec = Palette.mix('#5a4c48', pal.light, 0.12);
    ctx.fillStyle = sec;
    ctx.beginPath();
    roundRect(ctx, x0, y0, w, h, 0.06 * s);
    ctx.fill();
    ctx.fillStyle = Palette.shade(sec, 0.12);
    ctx.fillRect(x0 + 0.04 * s, y0 + 0.04 * s, w - 0.08 * s, 0.04 * s);
    // the floor below: a hint of the room under it
    ctx.fillStyle = Palette.shade(sec, -0.2);
    ctx.fillRect(x0 + SIDE * s, cam.y + (L.h + FLOOR_D) * s, L.w * s, 0.05 * s);
  }
  function roundRect(g, x, y, w, h, r) {
    g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r);
    g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r);
    g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath();
  }

  // ---------- the outside, seen through each window's glass ----------
  function outside(v, pal, L, cam, t, g, wi) {
    const s = cam.scale;
    const gx = cam.x + g.x * s, gy = cam.y + g.y * s, gw = g.w * s, gh = g.h * s;
    if (gx > cssW || gx + gw < 0) return;
    ctx.save();
    ctx.beginPath(); ctx.rect(gx, gy, gw, gh); ctx.clip();
    const grey = v.weather === 'rain' || v.weather === 'snow' ? 0.45 : v.weather === 'cloudy' ? 0.28 : 0;
    const top = Palette.mix(pal.sky, Palette.mix('#8e96a3', pal.sky, pal.night * 0.8), grey);
    const low = Palette.mix(pal.skyLow, Palette.mix('#b3b8bf', pal.skyLow, pal.night * 0.8), grey);
    const sky = ctx.createLinearGradient(0, gy, 0, gy + gh);
    sky.addColorStop(0, top); sky.addColorStop(1, low);
    ctx.fillStyle = sky; ctx.fillRect(gx, gy, gw, gh);
    const seed = v.day * 7 + wi;
    // stars and the moon at night
    if (pal.night > 0.4 && grey < 0.4) {
      const a = (pal.night - 0.4) / 0.6;
      const px = Math.max(1, s * 0.012);
      for (let i = 0; i < 26; i++) {
        const sx = gx + h01(seed, i) * gw, sy = gy + h01(seed, i + 50) * gh * 0.6, tw = 0.6 + 0.4 * Math.sin(t * 1.3 + i * 2.1);
        ctx.fillStyle = 'rgba(255, 250, 230, ' + (a * tw * 0.8).toFixed(3) + ')';
        ctx.fillRect(sx, sy, px, px);
      }
      if (wi === 0) {
        const mx = gx + gw * 0.72, my = gy + gh * 0.2, mr = Math.max(4, s * 0.075);
        ctx.fillStyle = 'rgba(255, 246, 220, ' + (0.15 * a) + ')'; ctx.beginPath(); ctx.arc(mx, my, mr * 2.4, 0, 2 * PI); ctx.fill();
        ctx.fillStyle = 'rgba(255, 246, 220, ' + (0.95 * a) + ')'; ctx.beginPath(); ctx.arc(mx, my, mr, 0, 2 * PI); ctx.fill();
        ctx.fillStyle = Palette.rgba(top, a); ctx.beginPath(); ctx.arc(mx + mr * 0.45, my - mr * 0.25, mr * 0.85, 0, 2 * PI); ctx.fill();
      }
    }
    // the sun, low over the roofs in the morning and the evening
    if (pal.sun > 0.05 && grey < 0.4 && wi === 0) {
      const sx = gx + gw * (pal.morning ? 0.22 : 0.78);
      const sy = gy + gh * (0.68 - 0.75 * Math.sin(PI * pal.sunUp));
      const sr = Math.max(5, s * 0.1);
      const halo = ctx.createRadialGradient(sx, sy, sr * 0.5, sx, sy, sr * 4);
      halo.addColorStop(0, 'rgba(255, 236, 190, ' + (0.55 * pal.sun) + ')'); halo.addColorStop(1, 'rgba(255, 236, 190, 0)');
      ctx.fillStyle = halo; ctx.fillRect(gx, gy, gw, gh);
      ctx.fillStyle = Palette.rgba(Palette.mix('#fff4d6', '#ffb070', pal.golden), pal.sun);
      ctx.beginPath(); ctx.arc(sx, sy, sr, 0, 2 * PI); ctx.fill();
    }
    // clouds
    if (v.weather !== 'clear' || h01(seed, 99) < 0.5) {
      const n = v.weather === 'clear' ? 2 : 4;
      const cc = Palette.mix(Palette.mix('#ffffff', low, 0.35), '#1a2038', pal.night * 0.75);
      const col = Palette.rgba(cc, v.weather === 'clear' ? 0.7 : 0.9);
      for (let i = 0; i < n; i++) {
        const cx = gx + ((h01(seed, 200 + i) * gw + t * s * 0.02 * (i + 1)) % (gw + s * 0.6)) - s * 0.3;
        const cy = gy + gh * (0.12 + h01(seed, 210 + i) * 0.3);
        cloud(cx, cy, s * (0.16 + h01(seed, 220 + i) * 0.1), col);
      }
    }
    // summer: birds crossing the sky by day
    if (v.season === 'summer' && pal.sun > 0.5 && v.weather !== 'rain') {
      ctx.strokeStyle = 'rgba(58, 63, 74, 0.7)'; ctx.lineWidth = Math.max(1, s * 0.01); ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = 0; i < 3; i++) {
        const k = (t * 0.05 + h01(wi, i)) % 1;
        const bx = gx - s * 0.2 + k * (gw + s * 0.4), by = gy + gh * (0.18 + 0.1 * i) + Math.sin(t * 0.7 + i) * s * 0.03;
        const flap = Math.sin(t * 7 + i * 2) * s * 0.015, wsp = s * 0.035;
        ctx.moveTo(bx - wsp, by - flap); ctx.quadraticCurveTo(bx - wsp * 0.4, by - s * 0.02, bx, by); ctx.quadraticCurveTo(bx + wsp * 0.4, by - s * 0.02, bx + wsp, by - flap);
      }
      ctx.stroke();
    }
    // the city
    if (typeof CityArt !== 'undefined' && typeof CityArt.draw === 'function') {
      CityArt.draw(ctx, { x: gx, y: gy, w: gw, h: gh }, { year: v.year, hourF: v.hourF, season: v.season, weather: v.weather, seed: Rng.hash('city', v.homeId || '', wi), t });
    } else skyline(gx, gy, gw, gh, s, pal, v, wi);
    // a tree just outside, by the season (the first window's on the right, the kitchen's on the left)
    if (wi < 2) tree(gx, gy, gw, gh, s, pal, v, t, wi === 0 ? 0.86 : 0.14, wi);
    // rain and snow
    if (v.weather === 'rain') {
      ctx.strokeStyle = Palette.rgba(Palette.mix('#dfe8f2', '#8aa0c0', pal.night), 0.55);
      ctx.lineWidth = Math.max(1, s * 0.006);
      ctx.beginPath();
      for (let i = 0; i < 40; i++) {
        const rx = gx + ((i * 0.618 * gw * 1.7 + t * s * 0.4) % (gw + 20)) - 10;
        const ry = gy + ((i * 37.3 + t * s * 3.2) % (gh + s * 0.2)) - s * 0.1;
        ctx.moveTo(rx, ry); ctx.lineTo(rx - s * 0.02, ry + s * 0.09);
      }
      ctx.stroke();
    } else if (v.weather === 'snow') {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      for (let i = 0; i < 46; i++) {
        const fx = gx + (((i * 0.618 * gw * 1.3 + Math.sin(t * 0.8 + i) * s * 0.04) % gw) + gw) % gw;
        const fy = gy + ((i * 29.7 + t * s * 0.35) % (gh + 10)) - 5;
        ctx.beginPath(); ctx.arc(fx, fy, Math.max(1, s * (0.008 + (i % 3) * 0.004)), 0, 2 * PI); ctx.fill();
      }
    }
    // spring: blossom petals drifting past
    if (v.season === 'spring' && v.weather !== 'rain') {
      ctx.fillStyle = Palette.mix('#f6cdd6', '#2a2f52', pal.night * 0.7);
      for (let i = 0; i < 9; i++) {
        const k = (t * 0.06 + h01(wi, 300 + i)) % 1;
        const px = gx + gw * (1.05 - k * 1.2) + Math.sin(t * 1.3 + i) * s * 0.06, py = gy + gh * (0.1 + k * 0.9);
        ctx.beginPath(); ctx.ellipse(px, py, s * 0.014, s * 0.008, t * 2 + i, 0, 2 * PI); ctx.fill();
      }
    }
    // winter: frost in the glass' corners on cold mornings and nights
    if (v.season === 'winter' && (pal.night > 0.3 || pal.morning)) {
      const a = 0.32 * (v.snow ? 1 : 0.6);
      for (let c = 0; c < 4; c++) {
        const fx = c % 2 ? gx + gw : gx, fy = c < 2 ? gy : gy + gh;
        const fr = ctx.createRadialGradient(fx, fy, 0, fx, fy, Math.min(gw, gh) * 0.45);
        fr.addColorStop(0, 'rgba(236, 244, 255, ' + a + ')'); fr.addColorStop(1, 'rgba(236, 244, 255, 0)');
        ctx.fillStyle = fr; ctx.fillRect(gx, gy, gw, gh);
      }
    }
    // the glass: a faint sheen
    const sheen = ctx.createLinearGradient(gx, gy, gx + gw, gy + gh);
    sheen.addColorStop(0, 'rgba(255, 255, 255, 0.10)'); sheen.addColorStop(0.5, 'rgba(255, 255, 255, 0)'); sheen.addColorStop(1, 'rgba(255, 255, 255, 0.05)');
    ctx.fillStyle = sheen; ctx.fillRect(gx, gy, gw, gh);
    ctx.restore();
  }
  function cloud(x, y, r, col) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.6, 0, 2 * PI); ctx.arc(x + r * 0.6, y - r * 0.25, r * 0.7, 0, 2 * PI); ctx.arc(x + r * 1.3, y, r * 0.55, 0, 2 * PI);
    ctx.rect(x - r * 0.1, y - r * 0.05, r * 1.5, r * 0.6);
    ctx.fill();
  }
  // the city in the window until art/city.js draws it (session 3 · track D): roofs, a few cranes in 2010, lit
  // windows; snow on the roofs and the ground when it lies
  function skyline(gx, gy, gw, gh, s, pal, v, wi) {
    const far = Palette.mix(Palette.mix(pal.skyLow, '#5a6a80', 0.45), '#121830', pal.night * 0.85);
    const near = Palette.mix(Palette.mix(pal.skyLow, '#4a5568', 0.65), '#0d1226', pal.night * 0.9);
    const snowCol = Palette.mix('#f2f5fa', '#5a6688', pal.night * 0.75);
    const base = gy + gh;
    const seed = Rng.hash('skyline', v.homeId || '', wi);
    let n = 0;
    for (let layer = 0; layer < 2; layer++) {
      const col = layer ? near : far, hmin = layer ? 0.1 : 0.18, hmax = layer ? 0.26 : 0.38, wmin = layer ? 0.35 : 0.25, wmax = layer ? 0.7 : 0.5, lit = layer ? 0.45 : 0.25;
      let x = gx - h01(seed, layer) * 0.3 * s;
      while (x < gx + gw) {
        const bw = (wmin + h01(seed, ++n) * (wmax - wmin)) * s, bh = (hmin + h01(seed, ++n) * (hmax - hmin)) * gh * 1.25;
        ctx.fillStyle = col;
        ctx.fillRect(x, base - bh, bw - s * 0.03, bh);
        if (v.snow) { ctx.fillStyle = snowCol; ctx.fillRect(x - s * 0.005, base - bh - s * 0.02, bw - s * 0.02, s * 0.03); }
        // lit windows at night
        if (pal.night > 0.3) {
          const a = (pal.night - 0.3) / 0.7;
          let k = 0;
          for (let wy = base - bh + s * 0.05; wy < base - s * 0.03; wy += s * 0.08) {
            for (let wx = x + s * 0.04; wx < x + bw - s * 0.07; wx += s * 0.07) {
              k++;
              if (h01(seed + n, k) < lit) { ctx.fillStyle = 'rgba(255, 210, 140, ' + (a * (0.4 + 0.5 * h01(n, k))).toFixed(2) + ')'; ctx.fillRect(wx, wy, s * 0.03, s * 0.035); }
            }
          }
        }
        x += bw;
      }
    }
    // a crane (the 2010s building boom)
    if (v.year < 2016 && wi === 0) {
      ctx.strokeStyle = Palette.mix(far, '#c98a3a', 0.35 * (1 - pal.night));
      ctx.lineWidth = Math.max(1, s * 0.012);
      const cx = gx + gw * 0.3, cb = base - gh * 0.2;
      ctx.beginPath(); ctx.moveTo(cx, cb); ctx.lineTo(cx, gy + gh * 0.38); ctx.lineTo(cx + gw * 0.38, gy + gh * 0.38); ctx.moveTo(cx - gw * 0.1, gy + gh * 0.38); ctx.lineTo(cx, gy + gh * 0.38);
      ctx.moveTo(cx + gw * 0.3, gy + gh * 0.38); ctx.lineTo(cx + gw * 0.3, gy + gh * 0.5); ctx.stroke();
      if (pal.night > 0.4) { ctx.fillStyle = '#ff5a4a'; ctx.beginPath(); ctx.arc(cx, gy + gh * 0.37, Math.max(1.5, s * 0.012), 0, 2 * PI); ctx.fill(); }
    }
    // the snow on the ground in front
    if (v.snow) { ctx.fillStyle = snowCol; ctx.fillRect(gx, base - s * 0.05, gw, s * 0.05); }
  }
  // the tree outside: green in summer, blossom in spring, orange and falling leaves in autumn, bare with snow in
  // winter; `at` its place across the glass (0..1), the crown leaning into the glass
  const BRANCHES = [[-0.5, 0.42, -0.35, 0.18], [0.2, 0.5, 0.25, 0.25], [-0.25, 0.6, -0.55, 0.45], [0.0, 0.45, 0.05, 0.1]];
  const CLUMPS = [[-0.42, 0.16], [0.02, 0.1], [-0.2, 0.3], [0.12, 0.36], [-0.55, 0.4]];
  const LEAVES = { spring: ['#9cc77a', '#b5d68c'], summer: ['#5f9a58', '#4e8a4c'], autumn: ['#d98c3f', '#c8643a'], winter: null };
  function tree(gx, gy, gw, gh, s, pal, v, t, at, wi) {
    const seed = Rng.hash('tree', v.homeId || '', wi);
    const night = pal.night * 0.82;
    const m = at < 0.5 ? -1 : 1;
    const tx = gx + gw * at, base = gy + gh;
    ctx.strokeStyle = Palette.mix('#6b5040', '#0e1428', night);
    ctx.lineCap = 'round';
    ctx.lineWidth = s * 0.07;
    ctx.beginPath(); ctx.moveTo(tx, base); ctx.lineTo(tx - m * s * 0.04, gy + gh * 0.45); ctx.stroke();
    ctx.lineWidth = s * 0.03;
    ctx.beginPath();
    for (const b of BRANCHES) { ctx.moveTo(tx - m * s * 0.04, gy + gh * b[1]); ctx.lineTo(tx + m * gw * b[2], gy + gh * b[3]); }
    ctx.stroke();
    const leaves = LEAVES[v.season];
    if (leaves) {
      // the crown: a few clumps of small leaves, the shaded ones first; autumn's crown is thinner
      const thin = v.season === 'autumn' ? 0.62 : 1;
      const shade = Palette.mix(Palette.shade(leaves[1], -0.22), '#0e1428', night);
      const lc0 = Palette.mix(leaves[0], '#0e1428', night), lc1 = Palette.mix(leaves[1], '#0e1428', night);
      const n = Math.round(11 * thin);
      let k = 0;
      for (let pass = 0; pass < 2; pass++) {
        for (let ci = 0; ci < CLUMPS.length; ci++) {
          const sway = Math.sin(t * 0.7 + ci) * s * 0.008;
          for (let i = 0; i < n; i++) {
            k++;
            const a = h01(seed, k) * 2 * PI, d = Math.sqrt(h01(seed, k + 1000)) * s * 0.2;
            const lx = tx + m * gw * CLUMPS[ci][0] + Math.cos(a) * d * 1.3 + sway, ly = gy + gh * CLUMPS[ci][1] + Math.sin(a) * d * 0.9 + (pass ? -s * 0.02 : s * 0.02);
            ctx.fillStyle = pass ? ((i + ci) % 2 ? lc1 : lc0) : shade;
            ctx.beginPath(); ctx.arc(lx, ly, s * (0.045 + 0.03 * h01(seed, k + 2000)), 0, 2 * PI); ctx.fill();
          }
        }
      }
      if (v.season === 'spring') {
        ctx.fillStyle = Palette.mix('#f3c6d0', '#0e1428', night);
        for (let i = 0; i < 18; i++) { ctx.beginPath(); ctx.arc(tx + m * (h01(seed, 3000 + i) - 0.62) * gw * 0.7, gy + gh * (0.1 + h01(seed, 3100 + i) * 0.4), s * 0.02, 0, 2 * PI); ctx.fill(); }
      }
      if (v.season === 'autumn') {
        ctx.fillStyle = Palette.mix('#e39a4a', '#0e1428', night);
        for (let i = 0; i < 8; i++) {
          const fy = gy + ((i * 41 + t * s * 0.18) % gh);
          const fx = tx - m * gw * 0.4 + m * ((i * 53) % (gw * 0.5)) + Math.sin(t * 1.5 + i) * s * 0.05;
          ctx.beginPath(); ctx.ellipse(fx, fy, s * 0.022, s * 0.012, t + i, 0, 2 * PI); ctx.fill();
        }
      }
    } else {
      // snow on the branches and the sill
      const snow = Palette.mix('#f4f6fa', '#0e1428', night);
      ctx.strokeStyle = snow;
      ctx.lineWidth = s * 0.014;
      ctx.beginPath();
      for (const b of BRANCHES) { ctx.moveTo(tx - m * s * 0.04, gy + gh * b[1] - s * 0.015); ctx.lineTo(tx + m * gw * b[2], gy + gh * b[3] - s * 0.015); }
      ctx.stroke();
      ctx.fillStyle = snow;
      ctx.fillRect(gx, base - s * 0.04, gw, s * 0.04);
    }
  }

  // ---------- the devices: the hero's machine, Max's laptop ----------
  // a laptop on the desk; user: the side its user sits on (-1 left: the base runs right from x, the lid at its
  // right end; 1 right: the mirror). Its screen is turned a little to us. lit: the screen is on
  function laptop(x, y, s, user, open, lit, model) {
    const facing = -user;
    const old = !model || /2006|old/.test(model);
    const body = old ? '#3b3f48' : '#b9bec6';
    const w = 0.34 * s, th = (old ? 0.03 : 0.018) * s;
    const bx = facing > 0 ? x : x - w;
    ctx.fillStyle = body;
    ctx.beginPath(); roundRect(ctx, bx, y - th, w, th, th * 0.4); ctx.fill();
    if (!open) return null;
    // the lid, leaning back from the far edge of the base
    const hx = facing > 0 ? bx + w * 0.92 : bx + w * 0.08;
    const lh = 0.24 * s, lw = 0.3 * s;
    const pts = facing > 0
      ? [[hx - lw * 0.86, y - th], [hx, y - th], [hx + lw * 0.12, y - th - lh], [hx - lw * 0.78, y - th - lh]]
      : [[hx, y - th], [hx + lw * 0.86, y - th], [hx + lw * 0.78, y - th - lh], [hx - lw * 0.12, y - th - lh]];
    ctx.fillStyle = Palette.shade(body, -0.1);
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < 4; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.closePath(); ctx.fill();
    // the screen inside the bezel
    const cx = (pts[0][0] + pts[1][0] + pts[2][0] + pts[3][0]) / 4, cy = (pts[0][1] + pts[1][1] + pts[2][1] + pts[3][1]) / 4;
    for (const p of pts) { p[0] += (cx - p[0]) * 0.14; p[1] += (cy - p[1]) * 0.14; }
    return { scr: pts, lit };
  }
  // the screen's face, drawn after the light (it shines): code lines in the colours of an editor
  const CODE_COLS = ['#7fc8ff', '#f2c28a', '#a5d68c', '#e39ab8', '#c3cbe0'];
  function screenFace(sc, s, t, glowCol) {
    if (!sc) return;
    const p = sc.scr;
    ctx.save();
    ctx.beginPath(); ctx.moveTo(p[0][0], p[0][1]); for (let i = 1; i < 4; i++) ctx.lineTo(p[i][0], p[i][1]); ctx.closePath();
    ctx.fillStyle = sc.lit ? '#1d2640' : '#202228';
    ctx.fill();
    if (sc.lit) {
      ctx.clip();
      const minX = Math.min(p[0][0], p[3][0]), maxX = Math.max(p[1][0], p[2][0]);
      const top = Math.min(p[2][1], p[3][1]), bot = Math.max(p[0][1], p[1][1]);
      const lines = 9, lh = (bot - top) / lines;
      const scroll = Math.floor(t * 0.9);
      for (let i = 0; i < lines; i++) {
        const row = i + scroll;
        const k = (i + 0.5) / lines;
        const xL = p[3][0] + (p[0][0] - p[3][0]) * k, xR = p[2][0] + (p[1][0] - p[2][0]) * k;
        const y = top + i * lh + lh * 0.3;
        let x = xL + (xR - xL) * 0.08 + Math.floor(h01(row, 1) * 3) * (xR - xL) * 0.06;
        const n = 1 + Math.floor(h01(row, 2) * 3);
        for (let j = 0; j < n; j++) {
          const w = (xR - xL) * (0.1 + 0.18 * h01(row, 10 + j));
          if (x + w > xR - (xR - xL) * 0.05) break;
          ctx.fillStyle = CODE_COLS[Math.floor(h01(row, 20 + j) * CODE_COLS.length)];
          ctx.fillRect(x, y, w, Math.max(1, lh * 0.42));
          x += w + (xR - xL) * 0.04;
        }
      }
      ctx.fillStyle = Palette.rgba(glowCol, 0.12);
      ctx.fillRect(minX, top, maxX - minX, bot - top);
    }
    ctx.restore();
  }
  // a desktop machine: a monitor on the desk and the case beside the desk (until art/pc-parts.js and render/desk.js)
  function desktop(x, y, s, lit) {
    const mw = 0.5 * s, mh = 0.3 * s;
    ctx.fillStyle = '#2b2e35';
    ctx.fillRect(x + 0.2 * s - 0.03 * s, y - 0.12 * s, 0.06 * s, 0.12 * s);
    ctx.fillRect(x + 0.08 * s, y - 0.012 * s, 0.24 * s, 0.012 * s);
    ctx.beginPath(); roundRect(ctx, x - 0.05 * s, y - 0.12 * s - mh, mw, mh, 0.015 * s); ctx.fill();
    const scr = [[x - 0.03 * s, y - 0.14 * s], [x + mw - 0.07 * s, y - 0.14 * s], [x + mw - 0.07 * s, y - 0.1 * s - mh], [x - 0.03 * s, y - 0.1 * s - mh]];
    return { scr, lit };
  }

  // ---------- the light of the hour ----------
  // The light map: the hour's ambient light with the windows', the lamps' and the screens' glows added, one pixel
  // per CSS pixel over the home's inside. Built only when the game minute (in SCENE_LIGHT_STEP_H steps), a lamp, a
  // screen or the size changes; each frame copies it and cuts the copy to the inside's shape.
  function lightMap(v, pal, L, cam, scr) {
    const s = cam.scale;
    const bw = Math.ceil(L.w * s), bh = Math.ceil((L.h + FLOOR_D) * s);
    const stepH = C('SCENE_LIGHT_STEP_H', 1 / 30);
    let key = L.id + '|' + bw + 'x' + bh + '|' + Math.round(v.hourF / stepH) + v.season + v.weather;
    for (let i = 0; i < v.lights.on.length; i++) key += v.lights.on[i] ? '1' : '0';
    for (const sc of scr) key += sc && sc.lit ? 'L' : '-';
    const base = layer('light', bw, bh);
    if (key !== st.lightKey) {
      st.lightKey = key;
      const g = base.getContext('2d');
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalCompositeOperation = 'source-over';
      g.fillStyle = pal.light;
      g.fillRect(0, 0, bw, bh);
      g.setTransform(s, 0, 0, s, 0, 0);       // metres from here
      g.globalCompositeOperation = 'lighter';
      const night = pal.night;
      const glow = (x, y, r, col, a) => {
        if (a <= 0.004) return;
        const gr = g.createRadialGradient(x, y, 0, x, y, r);
        gr.addColorStop(0, Palette.rgba(col, a)); gr.addColorStop(0.45, Palette.rgba(col, a * 0.45)); gr.addColorStop(1, Palette.rgba(col, 0));
        g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
      };
      for (const W of L.windows || [L.window]) {
        // the sun's patch through the window, and the cool night light from it
        if (pal.sun > 0.05 && v.weather !== 'rain' && v.weather !== 'snow') glow(W.x + W.w / 2, W.y + W.h / 2, 1.8, '#fff2dc', 0.16 * pal.sun);
        glow(W.x + W.w / 2, W.y + W.h * 0.6, 1.6, '#7f95c8', 0.16 * night);
      }
      // the lamps
      for (let i = 0; i < L.lights.length; i++) {
        if (!v.lights.on[i]) continue;
        const li = L.lights[i];
        if (li.kind === 'ceiling') { glow(li.x, li.y + 0.1, 3.4, pal.lamp, 0.62 * night + 0.12); glow(li.x, li.y + 0.1, 1.2, pal.lamp, 0.3 * night); }
        else glow(li.x, li.y + 0.25, 1.7, pal.lamp, 0.72 * night + 0.08);
      }
      // the screens' cool glow
      for (const sc of scr) {
        if (!sc || !sc.lit) continue;
        const p = sc.scr;
        const cx = (p[0][0] + p[2][0]) / 2, cy = (p[0][1] + p[2][1]) / 2;
        glow((cx - cam.x) / s, (cy - cam.y) / s, 1.5, pal.glow, 0.7 * night + 0.08);
      }
    }
    // this frame's copy, to be cut to the inside's shape (the outside seen through the glass keeps its own light)
    const lm = layer('lightCut', bw, bh);
    const lg = lm.getContext('2d');
    lg.setTransform(1, 0, 0, 1, 0, 0);
    lg.globalCompositeOperation = 'copy';
    lg.drawImage(base, 0, 0);
    lg.globalCompositeOperation = 'source-over';
    return lm;
  }
  // the sun's patch through the windows, laid over the lit room in a warm soft light: low and long in the morning
  // and the evening, falling away from the sun's side
  function sunPatch(v, pal, L, cam) {
    if (pal.sun < 0.05 || v.weather === 'rain' || v.weather === 'snow') return;
    const s = cam.scale;
    const low = 1 - Math.sin(PI * pal.sunUp);
    const dir = pal.morning ? 1 : -1;
    const sh = (0.3 + low * 1.1) * dir;
    const a = (v.weather === 'cloudy' ? 0.2 : 0.55) * pal.sun * (0.45 + 0.8 * pal.golden);
    const X = (x) => cam.x + x * s, Y = (y) => cam.y + y * s;
    const c = Palette.mix('#ffe2a8', '#ff9a50', pal.golden);
    ctx.save();
    ctx.beginPath(); ctx.rect(cam.x, cam.y, L.w * s, (L.h + FLOOR_D) * s); ctx.clip();
    ctx.globalCompositeOperation = 'soft-light';
    const f0 = L.h + 0.03, f1 = L.h + FLOOR_D - 0.02, k = 0.55;
    for (const W of L.windows || [L.window]) {
      // the window's shape thrown onto the floor, its frame's cross in it
      ctx.fillStyle = Palette.rgba(c, a);
      for (let half = 0; half < 2; half++) {
        const x0 = half ? W.x + W.w / 2 + 0.03 : W.x, x1 = half ? W.x + W.w : W.x + W.w / 2 - 0.03;
        ctx.beginPath();
        ctx.moveTo(X(x0 + sh * 0.6), Y(f0)); ctx.lineTo(X(x1 + sh * 0.6), Y(f0));
        ctx.lineTo(X(x1 + sh * 0.6 + sh * k), Y(f1)); ctx.lineTo(X(x0 + sh * 0.6 + sh * k), Y(f1));
        ctx.closePath(); ctx.fill();
      }
      // a warm wash on the wall on the side the light goes
      const wx = W.x + W.w / 2 + dir * W.w * 0.9;
      const gr = ctx.createRadialGradient(X(wx), Y(W.y + W.h * 0.7), 0, X(wx), Y(W.y + W.h * 0.7), 1.3 * s);
      gr.addColorStop(0, Palette.rgba(c, a * 0.7)); gr.addColorStop(1, Palette.rgba(c, 0));
      ctx.fillStyle = gr;
      ctx.fillRect(X(wx - 1.3), Y(W.y - 0.6), 2.6 * s, (L.h - W.y + 0.6) * s);
    }
    ctx.restore();
  }
  // offscreen canvases by name, kept between frames
  const layers = {};
  function layer(name, w, h) {
    const c = layers[name] || (layers[name] = document.createElement('canvas'));
    w = Math.max(1, w); h = Math.max(1, h);
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    return c;
  }
  function halo(x, y, r, col, a) {
    if (a <= 0.01) return;
    const gr = ctx.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, Palette.rgba(col, a)); gr.addColorStop(1, Palette.rgba(col, 0));
    ctx.fillStyle = gr; ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
  }

  // ---------- the people: one params object reused for every flatmate drawn ----------
  const P = { pose: 'stand', t: 0, facing: 1, age: 18, heightCm: 178, weightKg: 70, look: null, glasses: false, clothes: 'hoodie', mood: 0, colors: null, seed: 0, from: null, blend: 1, hold: null, tired: false, who: null, baby: null, kind: null, year: 2016 };
  function person(o, t, year) {
    P.pose = o.pose; P.t = t + (o.seed || 0); P.facing = o.facing || 1; P.age = o.age; P.heightCm = o.heightCm; P.weightKg = o.weightKg;
    P.look = o.look; P.glasses = !!o.glasses; P.clothes = o.clothes; P.mood = o.mood || 0; P.colors = o.colors || null; P.seed = o.seed || 0;
    P.from = null; P.blend = 1; P.hold = o.hold || null; P.tired = !!o.tired;
    P.who = o.who || null; P.baby = o.baby || null; P.kind = o.kind || null; P.year = year || 2016;
    return P;
  }

  // ---------- the effects' pop-ups: the icon in a soft bubble, a drawn ▲ or ▼ beside it, floating up ----------
  function agePops(dt) {
    const life = C('SCENE_POP_S', 1.8);
    let n = 0;
    for (let i = 0; i < st.pops.length; i++) { const p = st.pops[i]; p.t += dt; if (p.t < life) st.pops[n++] = p; }
    st.pops.length = n;
  }
  function drawPops(hx, hy, s) {
    const life = C('SCENE_POP_S', 1.8);
    const n = st.pops.length;
    const sz = clamp(0.2 * s, 18, 34);
    for (let i = 0; i < n; i++) {
      const p = st.pops[i];
      const k = p.t / life;
      const a = k < 0.15 ? k / 0.15 : 1 - Math.max(0, (k - 0.6) / 0.4);
      const x = hx + (i - (n - 1) / 2) * sz * 1.9, y = hy - sz * 0.9 - k * sz * 1.6;
      ctx.globalAlpha = clamp(a, 0, 1);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.beginPath(); ctx.arc(x, y, sz * 0.66, 0, 2 * PI); ctx.fill();
      glyph(ctx, p.icon, x - sz * 0.12, y, sz * 0.78);
      glyph(ctx, p.sign > 0 ? '▲' : '▼', x + sz * 0.42, y + sz * 0.02, sz * 0.5, p.sign > 0 ? '#3faf72' : '#e0705a');
    }
    ctx.globalAlpha = 1;
  }

  // ---------- the vignette's panel: a framed picture of the place over the home ----------
  function panelRect() {
    const { ins, aw, ah } = areaOf();
    let pw, ph;
    if (cssH > cssW) { pw = aw - 20; ph = Math.min(ah - 16, pw * 0.8); }
    else { pw = Math.min(aw * 0.92, 1180); ph = Math.min(ah * 0.9, pw / 2.0); pw = Math.min(pw, ph * 2.3); }
    const r = st.vig.rect || (st.vig.rect = { x: 0, y: 0, w: 0, h: 0 });
    r.w = pw; r.h = ph; r.x = ins.left + (aw - pw) / 2; r.y = ins.top + (ah - ph) / 2;
    return r;
  }
  function drawPanel(v) {
    const vg = st.vig;
    const a = vg.a;
    vg.head = null;
    if (a <= 0.001 || !vg.id) return;
    const R = panelRect();
    const ease = a * a * (3 - 2 * a);
    // a veil over the home, then the framed picture, rising a little as it appears
    ctx.fillStyle = 'rgba(14, 16, 28, ' + (0.38 * ease).toFixed(3) + ')';
    ctx.fillRect(0, 0, cssW, cssH);
    const k = 0.95 + 0.05 * ease;
    const w = R.w * k, h = R.h * k, x = R.x + (R.w - w) / 2, y = R.y + (R.h - h) / 2 + (1 - ease) * 14;
    const b = clamp(Math.min(w, h) * 0.022, 5, 11);
    ctx.globalAlpha = ease;
    ctx.fillStyle = 'rgba(6, 8, 16, 0.35)';
    ctx.beginPath(); roundRect(ctx, x + 3, y + 8, w, h, b * 1.6); ctx.fill();
    ctx.fillStyle = '#f6f1e7';
    ctx.beginPath(); roundRect(ctx, x, y, w, h, b * 1.6); ctx.fill();
    const inner = vg.inner || (vg.inner = { x: 0, y: 0, w: 0, h: 0 });
    inner.x = x + b; inner.y = y + b; inner.w = w - 2 * b; inner.h = h - 2 * b;
    ctx.save();
    ctx.beginPath(); roundRect(ctx, inner.x, inner.y, inner.w, inner.h, b * 0.8); ctx.clip();
    let head = null;
    if (typeof Vignettes !== 'undefined' && typeof Vignettes.draw === 'function') {
      try { head = Vignettes.draw(ctx, inner, vg.id, v, st.t); } catch (e) { head = null; if (!st.vigWarned) { st.vigWarned = true; console.warn('Vignettes.draw', vg.id, e); } }
    }
    ctx.restore();
    // the activity's badge in the corner
    const act = ACT[vg.act];
    if (act) {
      const br = clamp(w * 0.03, 15, 22), bx = x + b + br * 0.9, by = y + b + br * 0.9;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
      ctx.beginPath(); ctx.arc(bx, by, br, 0, 2 * PI); ctx.fill();
      ctx.strokeStyle = act.color; ctx.lineWidth = Math.max(2, br * 0.14); ctx.stroke();
      glyph(ctx, act.icon, bx, by, br * 1.15, act.color);
    }
    ctx.globalAlpha = 1;
    if (head && a > 0.6) vg.head = head;
    const pr = st.rects.panel || (st.rects.panel = { x: 0, y: 0, w: 0, h: 0 });
    pr.x = x; pr.y = y; pr.w = w; pr.h = h;
    st.panelOn = true;
  }

  // the desk's items and extras as a key of the room's sprite (a new chair, a plant: drawn again)
  function deskKey(v) {
    let k = '';
    for (const slot of Object.keys(v.desk).sort()) k += slot + ':' + (v.desk[slot] || '') + ',';
    return k + (v.extras || []).join(',') + '|' + (v.cars || []).join(',');
  }

  // ---------- one frame ----------
  function draw(S, dt) {
    const v = view(S);
    const L = RoomsArt.layout(v.homeId);
    const pal = Palette.at(v.hourF, v.season);
    const h = placeHero(v, L, dt);
    // the panel follows the hero out of the door, and goes before he is back
    const vg = st.vig;
    if (v.out) { vg.id = v.vignette; vg.act = v.now.act; }
    const want = h.mode === 'out' && v.out ? 1 : 0;
    if (dt === 0 || st.speed >= 3) vg.a = want;
    else vg.a = clamp(vg.a + (want ? 1 : -1.6) * dt / C('SCENE_VIGNETTE_FADE_S', 0.35), 0, 1);
    const cam = camera(L);
    const s = cam.scale, t = st.t;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    backdrop(pal, L, cam);
    const wins = L.windows || (L.window ? [L.window] : []);
    for (let i = 0; i < wins.length; i++) outside(v, pal, L, cam, t, wins[i], i);

    // The inside of the home is drawn on its own layer (the room's sprite, the devices, the people), so the light of
    // the hour can be multiplied over exactly what is inside — the window's frame, the curtains, a head in front of
    // the glass — and never over the outside seen through the glass, which keeps its own light.
    const main = ctx;
    const A = layer('inside', canvas.width, canvas.height);
    ctx = A.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, A.width, A.height);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // the room's sprite: drawn once per size, season and furniture
    const key = L.id + '|' + s.toFixed(2) + '|' + dpr + '|' + v.season + '|' + deskKey(v);
    if (st.spriteKey !== key) {
      const sp = st.sprite || document.createElement('canvas');
      sp.width = Math.ceil(L.w * s * dpr); sp.height = Math.ceil((L.h + FLOOR_D) * s * dpr);
      const sc = sp.getContext('2d');
      sc.clearRect(0, 0, sp.width, sp.height);
      RoomsArt.draw(sc, L, { x: 0, y: 0, scale: s * dpr }, Palette.at(12, v.season), { desk: v.desk, extras: v.extras, cars: v.cars, seed: 1 });
      st.sprite = sp; st.spriteKey = key;
    }
    ctx.drawImage(st.sprite, cam.x, cam.y, L.w * s, (L.h + FLOOR_D) * s);

    // the devices
    const screens = st.screens;
    screens.length = 0;
    const pc = L.anchors.pc;
    const heroHome = h.mode !== 'out';
    if (pc) {
      if (v.pc.kind === 'desktop') screens.push(desktop(cam.x + pc.x * s, cam.y + pc.y * s, s, v.pc.glow > 0));
      else screens.push(laptop(cam.x + pc.x * s, cam.y + pc.y * s, s, -1, v.pc.glow > 0 || (heroHome && h.pose !== 'sleep'), v.pc.glow > 0, v.pc.model));
    }
    let maxAt = null;
    for (const o of v.others) if (o.who === 'max') maxAt = o;
    const mp = L.anchors.maxPc;
    if (mp) {
      const on = !!maxAt && maxAt.pose === 'desk';
      screens.push(laptop(cam.x + mp.x * s, cam.y + mp.y * s, s, mp.user || 1, on, on, 'max'));
    }

    // the people: the others, then the hero; a standing one (walking past the desk, not sitting at it) is in front
    // of the screens, so the screens' faces drawn over the light later leave them out (cover)
    const PA = typeof PeopleArt !== 'undefined' && typeof PeopleArt.draw === 'function';
    const cover = [];
    const covers = (x, y, p) => {
      if (['sit', 'desk', 'play', 'eat', 'read', 'sleep', 'write'].indexOf(p.pose) >= 0) return;
      const b = HeroArt.bounds(x, y, s, p);
      cover.push({ x: b.x + b.w * 0.2, y: b.y, w: b.w * 0.6, h: b.h });
    };
    for (const o of v.others) {
      const p = person(o, t, v.year);
      if (PA && o.who !== 'max' && o.who !== 'mate') PeopleArt.draw(ctx, cam.x + o.x * s, cam.y + o.y * s, s, p);
      else HeroArt.draw(ctx, cam.x + o.x * s, cam.y + o.y * s, s, p);
      covers(cam.x + o.x * s, cam.y + o.y * s, p);
    }
    st.rects.hero = null;
    if (heroHome && h.alpha > 0) {
      const p = v.hero;
      p.pose = h.pose; p.facing = h.facing; p.t = t; p.from = h.from; p.blend = h.tween;
      if (h.mode !== 'at') p.hold = null;
      const hx = cam.x + h.x * s, hy = cam.y + h.y * s;
      ctx.globalAlpha = h.alpha;
      HeroArt.draw(ctx, hx, hy, s, p);
      ctx.globalAlpha = 1;
      st.rects.hero = HeroArt.bounds(hx, hy, s, p);
      if (h.alpha > 0.5) covers(hx, hy, p);
    }
    ctx = main;

    // the light: the map, cut to the inside's shape, multiplied over it
    const lm = lightMap(v, pal, L, cam, screens);
    const lg = lm.getContext('2d');
    lg.globalCompositeOperation = 'destination-in';
    lg.drawImage(A, cam.x * dpr, cam.y * dpr, L.w * s * dpr, (L.h + FLOOR_D) * s * dpr, 0, 0, lm.width, lm.height);
    lg.globalCompositeOperation = 'source-over';
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(A, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'multiply';
    ctx.drawImage(lm, cam.x, cam.y, L.w * s, (L.h + FLOOR_D) * s);
    ctx.globalCompositeOperation = 'source-over';
    sunPatch(v, pal, L, cam);

    // the lamps and the screens shine on top of the light
    ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < L.lights.length; i++) {
      if (!v.lights.on[i]) continue;
      const li = L.lights[i];
      halo(cam.x + li.x * s, cam.y + (li.y + 0.03) * s, 0.45 * s, pal.lamp, 0.55 * pal.night + 0.1);
    }
    ctx.globalCompositeOperation = 'source-over';
    for (let i = 0; i < L.lights.length; i++) {
      if (!v.lights.on[i]) continue;
      const li = L.lights[i];
      // the bulb seen under the shade
      ctx.fillStyle = '#fff3d6';
      ctx.beginPath(); ctx.ellipse(cam.x + li.x * s, cam.y + (li.y + 0.03) * s, 0.08 * s, 0.025 * s, 0, 0, 2 * PI); ctx.fill();
    }
    ctx.save();
    if (cover.length) {
      ctx.beginPath(); ctx.rect(0, 0, A.width, A.height);
      for (const c of cover) ctx.rect(c.x, c.y, c.w, c.h);
      ctx.clip('evenodd');
    }
    for (const sc of screens) screenFace(sc, s, t, pal.glow);
    ctx.globalCompositeOperation = 'screen';
    for (const sc of screens) {
      if (!sc || !sc.lit) continue;
      const p = sc.scr;
      halo((p[0][0] + p[2][0]) / 2, (p[0][1] + p[2][1]) / 2, 0.3 * s, pal.glow, 0.35 * pal.night);
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.restore();

    // the place the hero is at, over the home
    st.panelOn = false;
    drawPanel(v);

    // the pop-ups: over the hero at home, over him in the picture when out
    agePops(dt);
    if (heroHome && st.rects.hero && h.alpha > 0.5) drawPops(cam.x + h.x * s, st.rects.hero.y, s);
    else if (vg.head) drawPops(vg.head.x, vg.head.y, vg.head.scale);

    // what a tap can hit
    const d = L.anchors.desk;
    const G = L.window;
    st.rects.desk = d && !st.panelOn ? { x: cam.x + d.x * s, y: cam.y + d.y * s, w: d.w * s, h: d.h * s } : null;
    st.rects.window = G && !st.panelOn ? { x: cam.x + G.x * s, y: cam.y + G.y * s, w: G.w * s, h: G.h * s } : null;
    st.moving = (h.mode !== 'at' && h.mode !== 'out') || h.tween < 1 || (vg.a > 0 && vg.a < 1) || st.pops.length > 0 || !!st.drag;
    st.weather = v.weather === 'rain' || v.weather === 'snow';
  }

  // calm: the game paused or on the start screen (game.js) — the rain and the breathing slow down to SCENE_FPS_CALM
  // (the phone's battery, spec/screens.md › Performance); a walk, a fade, a pop-up or a swipe still runs smoothly
  function frame(S, dtReal, calm) {
    if (!canvas || !S) return;
    resize();
    const dt = Math.max(0, dtReal || 0);
    st.t += dt;
    st.acc += dt;
    if (typeof document !== 'undefined' && document.hidden && dt > 0) return;
    const fps = st.moving ? C('SCENE_FPS_ACTIVE', 30) : calm ? C('SCENE_FPS_CALM', 4) : st.weather ? C('SCENE_FPS_ACTIVE', 30) : C('SCENE_FPS_IDLE', 10);
    if (dt > 0 && !st.dirty && st.acc < 1 / fps) return;
    const step = dt === 0 ? 0 : st.acc;
    st.acc = 0;
    st.dirty = false;
    draw(S, step);
  }

  function pick(x, y) {
    const inR = (r) => r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
    if (st.panelOn && inR(st.rects.panel)) return 'hero';
    if (inR(st.rects.hero)) return 'hero';
    if (inR(st.rects.desk)) return 'desk';
    if (inR(st.rects.window)) return 'window';
    return null;
  }

  // something moves that a calm frame rate would make jerky (game.js keeps the full frame rate for it)
  function busy() { return st.moving || st.dirty; }

  function setInsets(fn) { insetsFn = typeof fn === 'function' ? fn : null; st.dirty = true; }
  // where the last frame put the home (CSS px): its box with the section, the free area, whether it pans (the tools)
  function layout() { return st.lay ? JSON.parse(JSON.stringify(st.lay)) : null; }

  return { attach, view, frame, busy, pick, setInsets, layout, debug };
})();
