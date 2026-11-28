'use strict';

// Dev Life — render/scene.js: the main scene (spec/screens.md › The main screen): the home in a cut-away, like a
// doll's house on a calm backdrop, with the hero at the spot of the current activity, Max (in the dorm) living his
// own simple day, the window's sky, city, tree and weather by the hour and the season, and the light of the hour
// over everything — the warm lamp and the cool glow of the screen at night, the sun's patch in the morning and the
// evening. Drawn from a view built from S (Scene.view is render/'s only reader of S), so a fixture is all a frame
// needs. Layers, back to front: the backdrop, the outside through the glass, the room's sprite (art/rooms.js,
// cached per size), the devices and the people, the light map (multiplied), the glows, the lit screens and bulbs,
// the effects' pop-ups. Redraws at a capped rate (constants.js › scene timing): fast while something moves, slow
// when only the breathing does. On a portrait phone the room is shown larger than the screen and follows the hero;
// a sideways swipe pans it. When the hero is out the room stays (Max, the light) without the hero — session 2 ·
// track C puts the vignettes there. Owner: session 1 · track B (look frame) (first version); session 2 · track C
// (scene). Contract: spec/contracts.md › Drawing.
//
//   Scene.attach(canvas)          sizes it to its box × devicePixelRatio and keeps it sized; listens to the Bus
//                                 (pop, activity) and to swipes (the portrait pan)
//   Scene.view(S) → { hourF, date: { y, m, d, dow }, season, weather, year, homeId, now, hero, others, desk, pc,
//                     lights: { lamp, monitor }, pops }    (hero = HeroArt.params + { spot }; others = PeopleArt
//                     params + { x, y, facing, heightCm, weightKg, clothes, colors })
//   Scene.frame(S, dtReal)        one frame; dtReal 0 draws at once (a steps file), else at the capped rate
//   Scene.pick(x, y) → 'desk' | 'window' | 'hero' | null    CSS px of the canvas
//   Scene.setInsets(fn)           fn(w, h) → { top, right, bottom, left } in CSS px: the parts of the screen the HUD
//                                 covers, so the room is fitted into the rest (defaults below, by the screen's shape)
//   Scene.debug                   { weather, season } overrides for the tools' screenshots (null = from the state)
//
// CONTRACT: Scene.setInsets and Scene.debug are additions to § 13 (the HUD of session 2 · track D should call
// setInsets with its real sizes); the view also carries hero.spot, hero.hold, pc.model and lights.item. The weather
// is not in the state: it comes from Rng.stream(Rng.hash('weather', day)) by the season (weatherOf below).

const Scene = (() => {
  const PI = Math.PI;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const C = (name, dflt) => (typeof globalThis[name] === 'number' ? globalThis[name] : dflt);
  const SLAB = 0.24, SIDE = 0.2, FLOOR_D = 0.34, BASE = 0.2;   // the cut-away's section, metres

  let canvas = null, ctx = null, dpr = 1, cssW = 0, cssH = 0;
  let insetsFn = null;
  const st = {
    t: 0, acc: 0, dirty: true, sizeKey: '',
    sprite: null, spriteKey: '', lm: null,
    hero: null,               // { x, y, pose, facing, key, from, tween, walk: { from, to } }
    pops: [], rects: {}, cam: null,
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
        st.pops.push({ kind: d.kind, id: d.id, sign: d.sign, t: 0 });
        if (st.pops.length > C('SCENE_POPS_MAX', 4)) st.pops.shift();
      });
      Bus.on('activity', () => { st.pan = 0; });
    }
    // a sideways swipe pans a room that is wider than the screen (portrait)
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

  function weatherOf(day, season) {
    const r = Rng.stream(Rng.hash('weather', day));
    const x = r.float();
    const odds = { winter: [['snow', 0.35], ['cloudy', 0.35]], spring: [['rain', 0.22], ['cloudy', 0.28]], summer: [['rain', 0.14], ['cloudy', 0.2]], autumn: [['rain', 0.32], ['cloudy', 0.33]] }[season] || [];
    let acc = 0;
    for (const o of odds) { acc += o[1]; if (x < acc) return o[0]; }
    return 'clear';
  }
  // Max's simple day in the dorm (cosmetic: no sim behind it): the pose, or null when he is out
  function maxPose(h, dow) {
    const weekend = dow >= 5;
    const wake = weekend ? 10 : 8;
    if (h < wake || h >= 23.6) return 'sleep';
    if (h < wake + 0.75) return 'phone';
    if (!weekend && h < 16.5) return null;
    if (weekend && h >= 13 && h < 17) return null;
    if (h < 18) return 'read';
    return 'desk';
  }
  function kidHeight(age) { return age < 1 ? 68 : age < 3 ? 75 + age * 10 : Math.min(176, 88 + age * 6); }

  function view(S) {
    const at = Cal.at(S.hour);
    const hourF = at.h + (S.frac || 0);
    const season = debug.season || Cal.season(at.m);
    const weather = debug.weather || weatherOf(at.day, season);
    const homeId = S.home && S.home.id;
    const L = RoomsArt.layout(homeId);
    const now = S.now || { act: 'sleep', place: 'home' };
    const home = now.place !== 'out';
    let spot = home ? (L.spots[now.act] || L.spots.stand) : null;
    let pose = spot ? spot.pose : null;
    // a hobby at the desk: games on the computer
    const hobby = now.detail || (S.routine && S.routine.choices && S.routine.choices.hobby);
    if (spot && now.act === 'hobby' && hobby === 'games') { spot = L.spots.study; pose = 'desk'; }
    const hero = HeroArt.params(S, pose || 'stand');
    hero.spot = spot;
    if (now.act === 'chores' && pose === 'stand') hero.hold = 'mug';
    const pal = Palette.at(hourF, season);
    // the others at home
    const others = [];
    if (L.others.max && S.people && (S.people.friends || []).some((f) => f.id === 'max')) {
      const mp = maxPose(hourF, at.dow);
      const ms = mp && (L.others.max[mp] || L.others.max.sit);
      if (ms) {
        others.push({ who: 'max', age: hero.age, look: MAX_LOOK, pose: ms.pose, t: 0, x: ms.x, y: ms.y, facing: ms.facing,
          heightCm: 176, weightKg: 74, clothes: ms.pose === 'sleep' ? 'pyjamas' : 'hoodie', colors: MAX_COLORS, mood: 0.3, seed: 41 });
      }
    }
    if (!L.others.max && S.people && home) {
      const base = L.spots.stand || { x: L.w / 2, y: L.h };
      const p = S.people.partner;
      if (p && ['living', 'engaged', 'married'].indexOf(p.stage) >= 0) {
        others.push({ who: 'partner', age: hero.age, look: p.look, pose: 'stand', t: 0, x: base.x + 0.75, y: base.y, facing: -1,
          heightCm: 168, weightKg: 62, clothes: 'sweats', colors: { top: Palette.TOPS[3], top2: Palette.TOPS[3] }, mood: 0.4, seed: 7 });
      }
      (S.people.kids || []).forEach((k, i) => {
        const age = Cal.age(k.born, S.hour);
        others.push({ who: 'kid', age, look: k.look, pose: 'stand', t: 0, x: base.x + 1.25 + i * 0.45, y: base.y, facing: -1,
          heightCm: kidHeight(age), weightKg: age < 2 ? 10 : 14 + age * 3, clothes: 'hoodie', colors: { top: Palette.TOPS[(i + 4) % Palette.TOPS.length] }, mood: 0.6, seed: 13 + i });
      });
    }
    // the machine at home and the lights
    const c = S.computer || {};
    const mach = (c.machines || []).find((m) => m.id === c.main) || (c.machines || [])[0];
    const atPc = home && pose === 'desk';
    // the room's lamp: on at night while the hero is awake at home, off while the roommate sleeps (the screen only)
    const awake = home && pose !== 'sleep' && !others.some((o) => o.who === 'max' && o.pose === 'sleep');
    const lampItem = (S.desk && S.desk.items && S.desk.items.lamp) || 'ceiling-light';
    return {
      hourF, date: { y: at.y, m: at.m, d: at.d, dow: at.dow }, season, weather, year: at.y,
      homeId, now, hero, others, desk: (S.desk && S.desk.items) || {},
      pc: { kind: (mach && mach.kind) || 'laptop', glow: atPc ? 1 : 0, model: mach && mach.model },
      lights: { lamp: awake && pal.night > 0.25 ? 1 : 0, monitor: atPc ? 1 : 0, item: lampItem },
      pops: st.pops.map((p) => Object.assign({}, p, { icon: popIcon(p) }))
    };
  }
  function popIcon(p) {
    if (p.kind === 'money') return '🪙';
    if (p.kind === 'meter') { const m = typeof METERS !== 'undefined' && METERS.find((x) => x.id === p.id); return m ? m.icon : '✨'; }
    if (p.kind === 'skill') { const s = typeof SKILLS !== 'undefined' && SKILLS.find && SKILLS.find((x) => x.id === p.id); return (s && s.icon) || '📚'; }
    return '✨';
  }

  // ---------- the hero's place: snaps, walks, tweens ----------
  function placeHero(v, L, dt) {
    const p = v.hero;
    const spot = p.spot;
    const key = spot ? spot.x + ':' + spot.y + ':' + p.pose : 'out';
    let h = st.hero;
    if (!h || dt === 0 || dt > 2 || (h.key !== key && (!spot || h.key === 'out'))) {
      st.hero = h = spot ? { x: spot.x, y: spot.y, pose: p.pose, facing: spot.facing || 1, key, from: null, tween: 1, walk: null } : { key: 'out' };
      return h;
    }
    if (h.key !== key) {
      // get up, walk along the floor to the new spot, settle into its pose
      const floorY = L.h;
      h.walk = { to: spot.x, toY: spot.y, pose: p.pose, facing: spot.facing || 1 };
      h.from = h.pose; h.pose = 'stand'; h.tween = 0; h.y = floorY; h.key = key;
    }
    h.tween = Math.min(1, h.tween + dt / C('SCENE_POSE_TWEEN_S', 0.45));
    if (h.walk && h.tween >= 1) {
      const dx = h.walk.to - h.x;
      const step = C('SCENE_WALK_MPS', 1.2) * dt;
      if (Math.abs(dx) > 0.02) {
        if (h.pose !== 'walk') { h.from = h.pose; h.pose = 'walk'; h.tween = 0.6; }
        h.facing = dx > 0 ? 1 : -1;
        h.x += clamp(dx, -step, step);
      } else {
        h.x = h.walk.to; h.y = h.walk.toY; h.from = h.pose; h.pose = h.walk.pose; h.facing = h.walk.facing; h.tween = 0; h.walk = null;
      }
    }
    return h;
  }

  // ---------- the camera ----------
  function camera(L, v) {
    const ins = insets(cssW, cssH);
    const aw = Math.max(80, cssW - ins.left - ins.right), ah = Math.max(80, cssH - ins.top - ins.bottom);
    const bw = L.w + 2 * SIDE, bh = L.h + SLAB + FLOOR_D + BASE;
    const portrait = cssH > cssW;
    let scale = portrait ? Math.min(ah / bh, (aw / bw) * 1.9) : Math.min(aw / bw, ah / bh);
    scale = clamp(scale, 20, 260);
    const roomW = L.w * scale;
    let x = ins.left + (aw - roomW) / 2;
    const y = ins.top + (ah - bh * scale) / 2 + SLAB * scale;
    if (roomW + 2 * SIDE * scale > aw) {
      // wider than the screen: follow the hero (or the room's middle), the swipe adds to it, clamped to the box
      const hx = st.hero && st.hero.x !== undefined ? st.hero.x : L.w / 2;
      if (st.t - st.panAt > C('SCENE_PAN_RETURN_S', 8) && !st.drag) st.pan *= 0.9;
      x = ins.left + aw / 2 - hx * scale + st.pan;
      const minX = ins.left + aw - (L.w + SIDE) * scale, maxX = ins.left + SIDE * scale;
      const cx = clamp(x, minX, maxX);
      if (cx !== x) st.pan += cx - x;
      x = cx;
    }
    return { x, y, scale };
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
    roundRect(x0, y0, w, h, 0.06 * s);
    ctx.fill();
    ctx.fillStyle = Palette.shade(sec, 0.12);
    ctx.fillRect(x0 + 0.04 * s, y0 + 0.04 * s, w - 0.08 * s, 0.04 * s);
    // the floor below: a hint of the room under it
    ctx.fillStyle = Palette.shade(sec, -0.2);
    ctx.fillRect(x0 + SIDE * s, cam.y + (L.h + FLOOR_D) * s, L.w * s, 0.05 * s);
  }
  function roundRect(x, y, w, h, r) {
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  }

  // ---------- the outside, seen through the glass ----------
  function outside(v, pal, L, cam, t) {
    const g = L.window;
    const s = cam.scale;
    const gx = cam.x + g.x * s, gy = cam.y + g.y * s, gw = g.w * s, gh = g.h * s;
    ctx.save();
    ctx.beginPath(); ctx.rect(gx, gy, gw, gh); ctx.clip();
    const grey = v.weather === 'rain' || v.weather === 'snow' ? 0.45 : v.weather === 'cloudy' ? 0.28 : 0;
    const top = Palette.mix(pal.sky, Palette.mix('#8e96a3', pal.sky, pal.night * 0.8), grey);
    const low = Palette.mix(pal.skyLow, Palette.mix('#b3b8bf', pal.skyLow, pal.night * 0.8), grey);
    const sky = ctx.createLinearGradient(0, gy, 0, gy + gh);
    sky.addColorStop(0, top); sky.addColorStop(1, low);
    ctx.fillStyle = sky; ctx.fillRect(gx, gy, gw, gh);
    const r = Rng.stream(Rng.hash('sky', v.date.y, v.date.m, v.date.d));
    // stars and the moon at night
    if (pal.night > 0.4 && grey < 0.4) {
      const a = (pal.night - 0.4) / 0.6;
      for (let i = 0; i < 26; i++) {
        const sx = gx + r.float() * gw, sy = gy + r.float() * gh * 0.6, tw = 0.6 + 0.4 * Math.sin(t * 1.3 + i * 2.1);
        ctx.fillStyle = 'rgba(255, 250, 230, ' + (a * tw * 0.8).toFixed(3) + ')';
        ctx.fillRect(sx, sy, Math.max(1, s * 0.012), Math.max(1, s * 0.012));
      }
      const mx = gx + gw * 0.72, my = gy + gh * 0.2, mr = Math.max(4, s * 0.075);
      ctx.fillStyle = 'rgba(255, 246, 220, ' + (0.15 * a) + ')'; ctx.beginPath(); ctx.arc(mx, my, mr * 2.4, 0, 2 * PI); ctx.fill();
      ctx.fillStyle = 'rgba(255, 246, 220, ' + (0.95 * a) + ')'; ctx.beginPath(); ctx.arc(mx, my, mr, 0, 2 * PI); ctx.fill();
      ctx.fillStyle = Palette.rgba(top, a); ctx.beginPath(); ctx.arc(mx + mr * 0.45, my - mr * 0.25, mr * 0.85, 0, 2 * PI); ctx.fill();
    }
    // the sun, low over the roofs in the morning and the evening
    if (pal.sun > 0.05 && grey < 0.4) {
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
    if (v.weather !== 'clear' || r.chance(0.5)) {
      const n = v.weather === 'clear' ? 2 : 4;
      const cc = Palette.mix(Palette.mix('#ffffff', low, 0.35), '#1a2038', pal.night * 0.75);
      for (let i = 0; i < n; i++) {
        const cx = gx + ((r.float() * gw + t * s * 0.02 * (i + 1)) % (gw + s * 0.6)) - s * 0.3;
        const cy = gy + gh * (0.12 + r.float() * 0.3);
        cloud(cx, cy, s * (0.16 + r.float() * 0.1), Palette.rgba(cc, v.weather === 'clear' ? 0.7 : 0.9));
      }
    }
    // the city
    const city = { year: v.year, hourF: v.hourF, season: v.season, weather: v.weather, seed: Rng.hash('city', v.homeId) };
    if (typeof CityArt.draw === 'function') CityArt.draw(ctx, { x: gx, y: gy, w: gw, h: gh }, city);
    else skyline(gx, gy, gw, gh, s, pal, v, grey);
    // a tree just outside, by the season
    tree(gx, gy, gw, gh, s, pal, v, t);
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
        const fx = gx + ((i * 0.618 * gw * 1.3 + Math.sin(t * 0.8 + i) * s * 0.04) % gw);
        const fy = gy + ((i * 29.7 + t * s * 0.35) % (gh + 10)) - 5;
        ctx.beginPath(); ctx.arc(fx, fy, Math.max(1, s * (0.008 + (i % 3) * 0.004)), 0, 2 * PI); ctx.fill();
      }
    }
    // the glass: a faint sheen; at night the room's reflection darkens it a little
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
  // the city in the window until art/city.js draws it (session 3 · track D): roofs, a few cranes in 2010, lit windows
  function skyline(gx, gy, gw, gh, s, pal, v, grey) {
    const r = Rng.stream(Rng.hash('skyline', v.homeId));
    const far = Palette.mix(Palette.mix(pal.skyLow, '#5a6a80', 0.45), '#121830', pal.night * 0.85);
    const near = Palette.mix(Palette.mix(pal.skyLow, '#4a5568', 0.65), '#0d1226', pal.night * 0.9);
    const base = gy + gh;
    for (const [col, hmin, hmax, wmin, wmax, lit] of [[far, 0.18, 0.38, 0.25, 0.5, 0.25], [near, 0.1, 0.26, 0.35, 0.7, 0.45]]) {
      let x = gx - r.range(0, 0.3) * s;
      while (x < gx + gw) {
        const bw = r.range(wmin, wmax) * s, bh = r.range(hmin, hmax) * gh / 1.28 * 1.6;
        ctx.fillStyle = col;
        ctx.fillRect(x, base - bh, bw - s * 0.03, bh);
        // lit windows at night
        if (pal.night > 0.3) {
          const a = (pal.night - 0.3) / 0.7;
          for (let wy = base - bh + s * 0.05; wy < base - s * 0.03; wy += s * 0.08) {
            for (let wx = x + s * 0.04; wx < x + bw - s * 0.07; wx += s * 0.07) {
              if (r.chance(lit)) { ctx.fillStyle = 'rgba(255, 210, 140, ' + (a * r.range(0.4, 0.9)).toFixed(2) + ')'; ctx.fillRect(wx, wy, s * 0.03, s * 0.035); }
            }
          }
        }
        x += bw;
      }
    }
    // a crane or two (the 2010s building boom)
    if (v.year < 2016) {
      ctx.strokeStyle = Palette.mix(far, '#c98a3a', 0.35 * (1 - pal.night));
      ctx.lineWidth = Math.max(1, s * 0.012);
      const cx = gx + gw * 0.3, cb = base - gh * 0.2;
      ctx.beginPath(); ctx.moveTo(cx, cb); ctx.lineTo(cx, gy + gh * 0.38); ctx.lineTo(cx + gw * 0.38, gy + gh * 0.38); ctx.moveTo(cx - gw * 0.1, gy + gh * 0.38); ctx.lineTo(cx, gy + gh * 0.38);
      ctx.moveTo(cx + gw * 0.3, gy + gh * 0.38); ctx.lineTo(cx + gw * 0.3, gy + gh * 0.5); ctx.stroke();
      if (pal.night > 0.4) { ctx.fillStyle = '#ff5a4a'; ctx.beginPath(); ctx.arc(cx, gy + gh * 0.37, Math.max(1.5, s * 0.012), 0, 2 * PI); ctx.fill(); }
    }
    void grey;
  }
  // the tree outside: green in summer, blossom in spring, orange and falling leaves in autumn, bare with snow in winter
  function tree(gx, gy, gw, gh, s, pal, v, t) {
    const r = Rng.stream(Rng.hash('tree', v.homeId));
    const dark = (c) => Palette.mix(c, '#0e1428', pal.night * 0.82);
    const tx = gx + gw * 0.86, base = gy + gh;
    ctx.strokeStyle = dark('#6b5040');
    ctx.lineCap = 'round';
    ctx.lineWidth = s * 0.07;
    ctx.beginPath(); ctx.moveTo(tx, base); ctx.lineTo(tx - s * 0.04, gy + gh * 0.45); ctx.stroke();
    ctx.lineWidth = s * 0.03;
    const branches = [[-0.5, 0.42, -0.35, 0.18], [0.2, 0.5, 0.25, 0.25], [-0.25, 0.6, -0.55, 0.45], [0.0, 0.45, 0.05, 0.1]];
    ctx.beginPath();
    for (const b of branches) { ctx.moveTo(tx - s * 0.04, gy + gh * b[1]); ctx.lineTo(tx + gw * b[2], gy + gh * b[3]); }
    ctx.stroke();
    const leaves = { spring: ['#9cc77a', '#b5d68c'], summer: ['#5f9a58', '#4e8a4c'], autumn: ['#d98c3f', '#c8643a'], winter: null }[v.season];
    if (leaves) {
      // the crown: a few clumps of small leaves, the shaded ones first; autumn's crown is thinner
      const clumps = [[-0.42, 0.16], [0.02, 0.1], [-0.2, 0.3], [0.12, 0.36], [-0.55, 0.4]];
      const thin = v.season === 'autumn' ? 0.62 : 1;
      for (let pass = 0; pass < 2; pass++) {
        clumps.forEach(([cx0, cy0], ci) => {
          const sway = Math.sin(t * 0.7 + ci) * s * 0.008;
          const n = Math.round(11 * thin);
          for (let i = 0; i < n; i++) {
            const a = r.float() * 2 * PI, d = Math.sqrt(r.float()) * s * 0.2;
            const lx = tx + gw * cx0 + Math.cos(a) * d * 1.3 + sway, ly = gy + gh * cy0 + Math.sin(a) * d * 0.9 + (pass ? -s * 0.02 : s * 0.02);
            ctx.fillStyle = dark(pass ? leaves[(i + ci) % 2] : Palette.shade(leaves[1], -0.22));
            ctx.beginPath(); ctx.arc(lx, ly, s * r.range(0.045, 0.075), 0, 2 * PI); ctx.fill();
          }
        });
      }
      if (v.season === 'spring') {
        ctx.fillStyle = dark('#f3c6d0');
        for (let i = 0; i < 16; i++) { ctx.beginPath(); ctx.arc(tx + (r.float() - 0.62) * gw * 0.7, gy + gh * (0.1 + r.float() * 0.4), s * 0.018, 0, 2 * PI); ctx.fill(); }
      }
      if (v.season === 'autumn') {
        ctx.fillStyle = dark('#e39a4a');
        for (let i = 0; i < 6; i++) {
          const fy = gy + ((i * 41 + t * s * 0.18) % gh);
          const fx = tx - gw * 0.4 + ((i * 53) % (gw * 0.5)) + Math.sin(t * 1.5 + i) * s * 0.05;
          ctx.beginPath(); ctx.ellipse(fx, fy, s * 0.022, s * 0.012, t + i, 0, 2 * PI); ctx.fill();
        }
      }
    } else {
      // snow on the branches and the sill
      ctx.strokeStyle = dark('#f4f6fa');
      ctx.lineWidth = s * 0.014;
      ctx.beginPath();
      for (const b of branches) { ctx.moveTo(tx - s * 0.04, gy + gh * b[1] - s * 0.015); ctx.lineTo(tx + gw * b[2], gy + gh * b[3] - s * 0.015); }
      ctx.stroke();
      ctx.fillStyle = dark('#f4f6fa');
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
    ctx.beginPath(); roundRect(bx, y - th, w, th, th * 0.4); ctx.fill();
    if (!open) return null;
    // the lid, leaning back from the far edge of the base
    const hx = facing > 0 ? bx + w * 0.92 : bx + w * 0.08;
    const lh = 0.24 * s, lw = 0.3 * s;
    const pts = facing > 0
      ? [[hx - lw * 0.86, y - th], [hx, y - th], [hx + lw * 0.12, y - th - lh], [hx - lw * 0.78, y - th - lh]]
      : [[hx, y - th], [hx + lw * 0.86, y - th], [hx + lw * 0.78, y - th - lh], [hx - lw * 0.12, y - th - lh]];
    ctx.fillStyle = Palette.shade(body, -0.1);
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) ctx.lineTo(p[0], p[1]); ctx.closePath(); ctx.fill();
    // the screen inside the bezel
    const inset = (p, q, k) => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
    const cx = (pts[0][0] + pts[1][0] + pts[2][0] + pts[3][0]) / 4, cy = (pts[0][1] + pts[1][1] + pts[2][1] + pts[3][1]) / 4;
    const scr = pts.map((p) => inset(p, [cx, cy], 0.14));
    return { scr, lit };
  }
  // the screen's face, drawn after the light (it shines): code lines in the colours of an editor
  function screenFace(sc, s, t, glowCol) {
    if (!sc) return;
    const p = sc.scr;
    ctx.save();
    ctx.beginPath(); ctx.moveTo(p[0][0], p[0][1]); for (const q of p.slice(1)) ctx.lineTo(q[0], q[1]); ctx.closePath();
    ctx.fillStyle = sc.lit ? '#1d2640' : '#202228';
    ctx.fill();
    if (sc.lit) {
      ctx.clip();
      const minX = Math.min(p[0][0], p[3][0]), maxX = Math.max(p[1][0], p[2][0]);
      const top = Math.min(p[2][1], p[3][1]), bot = Math.max(p[0][1], p[1][1]);
      const lines = 9, lh = (bot - top) / lines;
      const scroll = Math.floor(t * 0.9);
      const cols = ['#7fc8ff', '#f2c28a', '#a5d68c', '#e39ab8', '#c3cbe0'];
      for (let i = 0; i < lines; i++) {
        const r = Rng.stream(Rng.hash('code', i + scroll));
        const k = (i + 0.5) / lines;
        const xL = p[3][0] + (p[0][0] - p[3][0]) * k, xR = p[2][0] + (p[1][0] - p[2][0]) * k;
        const y = top + i * lh + lh * 0.3;
        let x = xL + (xR - xL) * 0.08 + r.int(0, 2) * (xR - xL) * 0.06;
        const n = r.int(1, 3);
        for (let j = 0; j < n; j++) {
          const w = (xR - xL) * r.range(0.1, 0.28);
          if (x + w > xR - (xR - xL) * 0.05) break;
          ctx.fillStyle = cols[r.int(0, cols.length - 1)];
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
    ctx.beginPath(); roundRect(x - 0.05 * s, y - 0.12 * s - mh, mw, mh, 0.015 * s); ctx.fill();
    const scr = [[x - 0.03 * s, y - 0.14 * s], [x + mw - 0.07 * s, y - 0.14 * s], [x + mw - 0.07 * s, y - 0.1 * s - mh], [x - 0.03 * s, y - 0.1 * s - mh]];
    return { scr, lit };
  }

  // ---------- the light of the hour ----------
  function lightMap(v, pal, L, cam, scr) {
    const s = cam.scale;
    const k = 1;                                      // the light map: one pixel per CSS pixel
    const bw = Math.ceil(L.w * s * k), bh = Math.ceil((L.h + FLOOR_D) * s * k);
    if (!st.lm) st.lm = document.createElement('canvas');
    const lm = st.lm;
    if (lm.width !== bw || lm.height !== bh) { lm.width = bw; lm.height = bh; }
    const g = lm.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = pal.light;
    g.fillRect(0, 0, bw, bh);
    g.setTransform(s * k, 0, 0, s * k, 0, 0);       // metres from here
    g.globalCompositeOperation = 'lighter';
    const night = pal.night;
    const glow = (x, y, r, col, a) => {
      if (a <= 0.004) return;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, Palette.rgba(col, a)); gr.addColorStop(0.45, Palette.rgba(col, a * 0.45)); gr.addColorStop(1, Palette.rgba(col, 0));
      g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
    };
    // the sun's patch through the window: lower and longer in the morning and the evening
    const W = L.window;
    if (pal.sun > 0.05 && v.weather !== 'rain' && v.weather !== 'snow') glow(W.x + W.w / 2, W.y + W.h / 2, 1.8, '#fff2dc', 0.16 * pal.sun);
    // the cool night light from the window
    glow(W.x + W.w / 2, W.y + W.h * 0.6, 1.6, '#7f95c8', 0.16 * night);
    // the lamps
    for (const li of L.lights) {
      if (li.owner === 'hero' && v.lights.lamp) {
        if (li.kind === 'ceiling') { glow(li.x, li.y + 0.1, 3.4, pal.lamp, 0.62 * night + 0.12); glow(li.x, li.y + 0.1, 1.2, pal.lamp, 0.3 * night); }
        else glow(li.x, li.y + 0.15, 1.8, pal.lamp, 0.75 * night + 0.1);
      }
      if (li.owner === 'max' && maxLampOn(v, pal)) glow(li.x, li.y + 0.25, 1.7, pal.lamp, 0.7 * night + 0.08);
    }
    // the screens' cool glow
    for (const sc of scr) {
      if (!sc || !sc.lit) continue;
      const p = sc.scr;
      const cx = (p[0][0] + p[2][0]) / 2, cy = (p[0][1] + p[2][1]) / 2;
      glow((cx - cam.x) / s, (cy - cam.y) / s, 1.5, pal.glow, 0.7 * night + 0.08);
    }
    return lm;
  }
  // the sun's patch through the window, laid over the lit room in a warm soft light: low and long in the morning and
  // the evening, falling away from the sun's side
  function sunPatch(v, pal, L, cam) {
    const W = L.window;
    if (!W || pal.sun < 0.05 || v.weather === 'rain' || v.weather === 'snow') return;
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
    // the window's shape thrown onto the floor, its frame's cross in it
    const f0 = L.h + 0.03, f1 = L.h + FLOOR_D - 0.02, k = 0.55;
    ctx.fillStyle = Palette.rgba(c, a);
    for (const [x0, x1] of [[W.x, W.x + W.w / 2 - 0.03], [W.x + W.w / 2 + 0.03, W.x + W.w]]) {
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
    ctx.restore();
  }
  // offscreen canvases by name, kept between frames
  const layers = {};
  function layer(name, w, h) {
    const c = layers[name] || (layers[name] = document.createElement('canvas'));
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    return c;
  }
  function maxLampOn(v, pal) { return pal.night > 0.25 && v.others.some((o) => o.who === 'max' && o.pose === 'desk'); }

  // ---------- the effects' pop-ups over the hero ----------
  function drawPops(hx, hy, s, dt) {
    const life = C('SCENE_POP_S', 1.8);
    st.pops = st.pops.filter((p) => (p.t += dt) < life);
    st.pops.forEach((p, i) => {
      const k = p.t / life;
      const a = k < 0.15 ? k / 0.15 : 1 - Math.max(0, (k - 0.6) / 0.4);
      const x = hx + (i - (st.pops.length - 1) / 2) * 0.32 * s, y = hy - 0.25 * s - k * 0.35 * s;
      const sz = Math.max(16, 0.2 * s);
      ctx.globalAlpha = clamp(a, 0, 1);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.beginPath(); ctx.arc(x, y, sz * 0.72, 0, 2 * PI); ctx.fill();
      if (typeof Icons !== 'undefined' && Icons.draw) Icons.draw(ctx, popIcon(p), x, y, sz * 0.9);
      // the sign: a small + or − badge
      const bx = x + sz * 0.55, by = y - sz * 0.5, br = sz * 0.28;
      ctx.fillStyle = p.sign > 0 ? '#5fc48d' : '#e7876f';
      ctx.beginPath(); ctx.arc(bx, by, br, 0, 2 * PI); ctx.fill();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(1.5, br * 0.32); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(bx - br * 0.5, by); ctx.lineTo(bx + br * 0.5, by);
      if (p.sign > 0) { ctx.moveTo(bx, by - br * 0.5); ctx.lineTo(bx, by + br * 0.5); }
      ctx.stroke();
      ctx.globalAlpha = 1;
    });
  }

  // ---------- one frame ----------
  function draw(S, dt) {
    const v = view(S);
    const L = RoomsArt.layout(v.homeId);
    const pal = Palette.at(v.hourF, v.season);
    const h = placeHero(v, L, dt);
    const cam = camera(L, v);
    st.cam = cam;
    const s = cam.scale, t = st.t;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    backdrop(pal, L, cam);
    if (L.window) outside(v, pal, L, cam, t);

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
    const key = [L.id, s.toFixed(2), dpr, v.season, JSON.stringify(v.desk)].join('|');
    if (st.spriteKey !== key) {
      const sp = st.sprite || document.createElement('canvas');
      sp.width = Math.ceil(L.w * s * dpr); sp.height = Math.ceil((L.h + FLOOR_D) * s * dpr);
      const sc = sp.getContext('2d');
      sc.clearRect(0, 0, sp.width, sp.height);
      RoomsArt.draw(sc, L, { x: 0, y: 0, scale: s * dpr }, Palette.at(12, v.season), { desk: v.desk, seed: 1 });
      st.sprite = sp; st.spriteKey = key;
    }
    ctx.drawImage(st.sprite, cam.x, cam.y, L.w * s, (L.h + FLOOR_D) * s);

    // the devices
    const screens = [];
    const pc = L.anchors.pc;
    if (pc) {
      if (v.pc.kind === 'desktop') screens.push(desktop(cam.x + pc.x * s, cam.y + pc.y * s, s, v.pc.glow > 0));
      else screens.push(laptop(cam.x + pc.x * s, cam.y + pc.y * s, s, -1, v.pc.glow > 0 || (h && h.pose !== 'sleep' && h.key !== 'out'), v.pc.glow > 0, v.pc.model));
    }
    const maxAt = v.others.find((o) => o.who === 'max');
    if (L.anchors.maxPc) {
      const on = maxAt && maxAt.pose === 'desk';
      screens.push(laptop(cam.x + L.anchors.maxPc.x * s, cam.y + L.anchors.maxPc.y * s, s, 1, on, on, 'max'));
    }

    // the people: the others, then the hero
    for (const o of v.others) {
      const p = Object.assign({}, o, { t: t + (o.seed || 0) });
      if (typeof PeopleArt.draw === 'function' && o.who !== 'max') PeopleArt.draw(ctx, cam.x + o.x * s, cam.y + o.y * s, s, p);
      else HeroArt.draw(ctx, cam.x + o.x * s, cam.y + o.y * s, s, p);
    }
    st.rects.hero = null;
    if (h && h.key !== 'out') {
      const p = Object.assign({}, v.hero, { pose: h.pose, facing: h.facing, t, from: h.from, blend: h.tween });
      if (h.walk) p.hold = null;
      const hx = cam.x + h.x * s, hy = cam.y + h.y * s;
      HeroArt.draw(ctx, hx, hy, s, p);
      st.rects.hero = HeroArt.bounds(hx, hy, s, p);
    }
    ctx = main;

    // the light: the map, cut to the inside's shape, multiplied over it
    const lm = lightMap(v, pal, L, cam, screens);
    const lg = lm.getContext('2d');
    lg.setTransform(1, 0, 0, 1, 0, 0);
    lg.globalCompositeOperation = 'destination-in';
    lg.drawImage(A, cam.x * dpr, cam.y * dpr, L.w * s * dpr, (L.h + FLOOR_D) * s * dpr, 0, 0, lm.width, lm.height);
    lg.globalCompositeOperation = 'source-over';
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(A, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'multiply';
    ctx.drawImage(lm, cam.x, cam.y, L.w * s, (L.h + FLOOR_D) * s);
    ctx.globalCompositeOperation = 'source-over';
    const G = L.window;
    sunPatch(v, pal, L, cam);

    // the lamps and the screens shine on top of the light
    ctx.globalCompositeOperation = 'screen';
    const halo = (x, y, r, col, a) => {
      if (a <= 0.01) return;
      const gr = ctx.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, Palette.rgba(col, a)); gr.addColorStop(1, Palette.rgba(col, 0));
      ctx.fillStyle = gr; ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
    };
    for (const li of L.lights) {
      const on = (li.owner === 'hero' && v.lights.lamp) || (li.owner === 'max' && maxLampOn(v, pal));
      if (!on) continue;
      const lx = cam.x + li.x * s, ly = cam.y + (li.y + 0.03) * s;
      halo(lx, ly, 0.45 * s, pal.lamp, 0.55 * pal.night + 0.1);
    }
    ctx.globalCompositeOperation = 'source-over';
    for (const li of L.lights) {
      const on = (li.owner === 'hero' && v.lights.lamp) || (li.owner === 'max' && maxLampOn(v, pal));
      if (!on) continue;
      // the bulb seen under the shade
      const lx = cam.x + li.x * s, ly = cam.y + (li.y + 0.03) * s;
      ctx.fillStyle = '#fff3d6';
      ctx.beginPath(); ctx.ellipse(lx, ly, 0.08 * s, 0.025 * s, 0, 0, 2 * PI); ctx.fill();
    }
    for (const sc of screens) screenFace(sc, s, t, pal.glow);
    ctx.globalCompositeOperation = 'screen';
    for (const sc of screens) {
      if (!sc || !sc.lit) continue;
      const p = sc.scr;
      halo((p[0][0] + p[2][0]) / 2, (p[0][1] + p[2][1]) / 2, 0.3 * s, pal.glow, 0.35 * pal.night);
    }
    ctx.globalCompositeOperation = 'source-over';

    // the pop-ups
    if (h && h.key !== 'out' && st.rects.hero) drawPops(cam.x + h.x * s, st.rects.hero.y, s, dt);
    else st.pops.forEach((p) => { p.t += dt; });

    // what a tap can hit
    const d = L.anchors.desk;
    st.rects.desk = d ? { x: cam.x + d.x * s, y: cam.y + d.y * s, w: d.w * s, h: d.h * s } : null;
    st.rects.window = G ? { x: cam.x + G.x * s, y: cam.y + G.y * s, w: G.w * s, h: G.h * s } : null;
    st.moving = !!(h && (h.walk || h.tween < 1)) || st.pops.length > 0 || v.weather === 'rain' || v.weather === 'snow' || !!st.drag;
  }

  function frame(S, dtReal) {
    if (!canvas || !S) return;
    resize();
    const dt = Math.max(0, dtReal || 0);
    st.t += dt;
    st.acc += dt;
    if (typeof document !== 'undefined' && document.hidden && dt > 0) return;
    const fps = st.moving ? C('SCENE_FPS_ACTIVE', 30) : C('SCENE_FPS_IDLE', 10);
    if (dt > 0 && !st.dirty && st.acc < 1 / fps) return;
    const step = dt === 0 ? 0 : st.acc;
    st.acc = 0;
    st.dirty = false;
    draw(S, step);
  }

  function pick(x, y) {
    const inR = (r) => r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
    if (inR(st.rects.hero)) return 'hero';
    if (inR(st.rects.desk)) return 'desk';
    if (inR(st.rects.window)) return 'window';
    return null;
  }

  function setInsets(fn) { insetsFn = typeof fn === 'function' ? fn : null; st.dirty = true; }

  return { attach, view, frame, pick, setInsets, debug };
})();
