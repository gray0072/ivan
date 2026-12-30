'use strict';

// School Defence — everything of S that stands, walks and flies, drawn with the kept frames of Art.fast. What the picture
// needs and the rules do not know (the phase of the steps, a flight after a push, when a post was built) is kept here by id.
// Drawing order: ground() → school() → lane(0…4) → air() → [the night] → stones() → bars() → flyers(). A zombie that is gone is dropped
// from here by itself; one in the dark is left to Light.eyes().

const Crowd = (() => {
  const { ease, out, back, clamp, rnd } = Art.kit;
  const LOOKS = { stilts: 168, cannon: 104 };       // … of the Circus's artists
  const TALL = { bucket: 116, jumper: 102, sign: 104, piggy: 138, rider: 60, big: 124, floater: 165, shouter: 100, football: 106, cart: 100, strongman: 178, bus: 158, rockstar: 170, digger: 190, circus: 180, mayor: 200 };
  const STEP = 0.42;                    // cells of one pair of steps
  const HOP = 0.45;                     // s of the flight after a push or a slam
  const HURT = 0.16, POP = 0.36;        // s: the white blink of a hit, a new post springing up
  const BAR = 2.6;                      // s a zombie's health bar is seen after a hit
  const COMING = 0.3;                   // s a zombie takes to come out of its shadow at the gate
  const ROWS = 3, ROW = 0.1;            // zombies of a lane walk in rows, this many lanes from one to the next, …
  const APART = 0.2, BEHIND = 0.5;      // … and stand at least so many cells behind the one before them, in the same row
  const SPREAD = 1.3, SHUFFLE = 0.05;  // cells: the picture is moved back this much at most, in a step
  const BODY = 100, LOW = 0.06, SMALL = 0.64;      // in the top lane a flying one flies lower and the tall ones are drawn smaller: a body's height; cells; the least size
  const BAR_NEAR = 0.4, BAR_HOLD = 0.5; // cells: one health bar in so much room; s a bar keeps its place
  const LESS = { big: 0.86, piggy: 0.88 };           // the tall and wide ones are drawn a little smaller: they hide the lane behind them
  const FULL = [3, 7], CLOSE = 1, TIGHT = 0.84, EASE = 0.012;   // from 3 to 7 zombies of a lane within a cell, everybody in it is drawn smaller, down to this; a step of the change
  const SEEDS = 6;                      // of a walker (Art.fast): the phase of the blow of a kept figure hangs on it
  const DRONE_Y = 1.35;                 // cells over the ground
  const OVER = { burst: true, wave: true, bell: true, dust: true, aim: true };       // zones drawn over everybody
  const STANDS = { soup: true, cola: true };                               // … and those that stand in their lane
  let zs = new Map(), ps = new Map(), drums = [], throwAt = -9, throwLen = 0.5, aim = 0.2;
  let order = [], barList = [], laneBars = [], lined = [];
  const rows = new Array(LANES).fill(0), ends = new Float64Array(ROWS);

  // the time of the picture; the rules stop at the end of a day, the picture goes on (the last one lies down to sleep)
  let after = 0;
  const T = () => (S.result ? S.time + after : S.time - (1 - View.blend) * SIM_DT);
  function clear() { zs = new Map(); ps = new Map(); throwAt = -9; aim = 0.2; after = 0; rows.fill(0); laneBars.length = 0; }

  // ---------- after every step of the sim ----------
  function stepped() {
    if (S.result) after += SIM_DT;
    for (const z of S.zombies) {
      let v = zs.get(z.id);
      if (!v) { zs.set(z.id, (v = { x0: z.x, x1: z.x, walk: rnd(z.seed, 3), hop: null, dy: (rows[z.lane] - 1) * ROW + ((z.seed % 3) - 1) * 0.012, row: rows[z.lane], off0: 0, off1: 0, k: LESS[z.kind] || 1, bar: false, flags: {}, live: 0 })); if (!z.boss) rows[z.lane] = (rows[z.lane] + 1) % ROWS; }
      const d = z.x - v.x1;
      // a push, a slam, a pulled pole: the rules move it at once, the picture lets it fly there
      if (d > 0.3 || d < -0.6) { v.hop = { from: place(z).x, at: View.clock }; v.x0 = z.x; } else { v.x0 = v.x1; v.walk += S.phase === 'lost' ? 0.045 : Math.abs(d) / STEP; }
      v.still = d ? 0 : (v.still || 0) + 1;
      v.x1 = z.x;
      v.live = S.time;
    }
    for (const l of S.lanes) lineUp(l);
    if (zs.size > S.zombies.length + 20) for (const [id, v] of zs) if (v.live < S.time - 1) zs.delete(id);
  }
  // A crowd is seen as a crowd: those who stand on one spot (before a wall, at a door) are drawn one behind the other in
  // their rows, so that every head can be counted. The first one stands where the rules have it; the rules know nothing of it.
  const byX = (a, b) => a.x - b.x || a.id - b.id;
  function lineUp(lane) {
    lined.length = 0;
    for (const z of S.zombies) if (z.lane === lane && !z.boss && !zombieOut(z)) lined.push(z);
    lined.sort(byX);
    let last = -9;
    ends.fill(-9);
    for (const z of lined) {
      const v = zs.get(z.id), to = z.act === 'fly' || z.act === 'jump' ? 0 : clamp(Math.max(last + APART, ends[v.row] + BEHIND) - z.x, 0, SPREAD);
      v.off0 = v.off1;
      v.off1 += clamp(to - v.off1, -SHUFFLE, SHUFFLE);
      ends[v.row] = last = z.x + to;
      let near = 0;
      for (const q of lined) if (Math.abs(q.x - z.x) < CLOSE) near++;
      const size = (LESS[z.kind] || 1) * (1 - (1 - TIGHT) * clamp((near - FULL[0]) / (FULL[1] - FULL[0])));
      v.k += clamp(size - v.k, -EASE, EASE);
    }
  }
  // the height a zombie is drawn at, cells, and its size: in the top lane a balloon or a tall head would be hidden by the strip
  const whole = { y: 0, k: 1 }, small = { y: 0, k: SMALL };
  function fit(z) {
    const v = zs.get(z.id), k = z.boss || !v ? 1 : v.k;
    whole.y = z.y || 0; whole.k = k;
    if (z.lane > 0 || z.boss) return whole;
    const g = View.geo, room = (View.toPx(0, 0).y - (ROW + 0.04) * g.ch - g.field.y) / g.s;      // from the row at the back
    if (!whole.y) {
      if (room >= tall(z) * k) return whole;
      small.k = clamp(room / tall(z), SMALL, k); small.y = 0;
      return small;
    }
    if (z.kind !== 'floater' || room > tall(z) + z.y * ART_CELL_H) { whole.y = Math.min(z.y, Math.max(LOW, (room - BODY) / ART_CELL_H)); return whole; }
    small.k = clamp(room / (tall(z) + LOW * ART_CELL_H), SMALL, k);
    small.y = Math.min(z.y, Math.max(LOW, (room - tall(z) * small.k) / ART_CELL_H));
    return small;
  }
  // where a zombie is seen now, px; the feet
  function place(z) {
    const v = zs.get(z.id), g = View.geo;
    if (!v) return View.toPx(z.lane, z.x);
    const p = View.toPx((z.flyLane === undefined ? z.lane : z.flyLane) + (z.flags.wide ? 0.72 : v.dy), Util.lerp(v.x0 + v.off0, v.x1 + v.off1, View.blend));
    if (v.hop) {
      const h = (View.clock - v.hop.at) / HOP;
      if (h >= 1) { v.hop = null; Effects.land(p.x, p.y); } else { p.lift = Math.sin(h * Math.PI) * g.ch * 0.7; p.x = Util.lerp(v.hop.from, p.x, out(h)); }
    }
    return p;
  }
  const tall = (z) => LOOKS[z.look] || TALL[z.kind] || 97;

  // ---------- the ground ----------
  // what lies flat; a pot of soup stands and is drawn in its lane
  function ground() {
    const t = T();
    for (const z of S.zones) {
      if (STANDS[z.kind] || OVER[z.kind] || z.kind === 'net') continue;       // the net is drawn on the one it holds
      zone(z, t);
    }
    drums = S.posts.filter((p) => p.kind === 'band' && p.mastery === 'b' && p.off <= S.time);
    for (const p of S.posts) if (POSTS[p.kind].floor) post(p, t);
    shouts();
    coming();
  }
  function zone(z, t) {
    // the wave of the band runs from its post on; the picture runs from -r to r
    const half = z.kind === 'wave' ? z.r / 2 : 0, p = View.toPx(z.lane, z.x + half);
    View.at(p.x, p.y - View.geo.ch * 0.16);
    Art.zone(View.ctx, z.kind, { t, k: clamp((t - z.at) / Math.max(0.01, z.until - z.at)), r: half || z.r });
  }
  // how far a Shouter is heard: rings that run out from its feet
  function shouts() {
    const ctx = View.ctx, g = View.geo;
    for (const z of S.shouters) {
      if (zombieOut(z) || isQuiet(z) || !Light.shown(z)) continue;
      const p = place(z), R = z.def.shoutRange;
      for (let i = 0; i < 2; i++) {
        const q = (View.clock * 0.9 + z.seed * 0.13 + i / 2) % 1;
        ctx.globalAlpha = 0.75 * (1 - q);
        ctx.strokeStyle = '#ff7a3d'; ctx.lineWidth = 3.5 * Math.max(0.8, g.s);
        ctx.beginPath(); ctx.ellipse(p.x, p.y - g.ch * 0.1, R * g.cw * q, (R / AREA_LANE) * g.ch * q * 0.8, 0, 0, 7); ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }
  // the shadows at the gate: a dark figure in the street walks up to the lane it will take
  const shades = new Map();
  function shade(kind) {
    let c = shades.get(kind);
    if (!c) {
      const big = ZOMBIES[kind].boss, w = big ? 320 : 170, h = big ? 270 : 170;
      c = document.createElement('canvas'); c.width = w; c.height = h;
      const g = c.getContext('2d');
      g.translate(w / 2, h - 12);
      Art.zombie(g, kind, { t: 0.4, act: 'walk', walk: 0.12, seed: 1, armour: 1, flags: {}, boss: big, noShadow: true, solid: true });
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalCompositeOperation = 'source-in'; g.fillStyle = '#4a3a6e'; g.fillRect(0, 0, w, h);
      shades.set(kind, c);
    }
    return c;
  }
  function coming() {
    const g = View.geo, ctx = View.ctx;
    for (const q of S.incoming) {
      const def = ZOMBIES[q.kind], wait = q.in + (1 - View.blend) * SIM_DT, k = 1 - clamp(wait / INCOMING_TIME);
      const x = Math.min(SPAWN_X + wait * Math.min(def.speed, 0.45), 11), p = View.toPx(q.lane + (def.wide ? 0.72 : 0), x), c = shade(q.kind);
      ctx.globalAlpha = 0.16 + 0.44 * k;
      View.at(p.x, p.y - Math.abs(Math.sin(wait * 5)) * 3 * g.s);
      ctx.drawImage(c, -c.width / 2, 12 - c.height);
    }
    ctx.globalAlpha = 1;
  }

  // ---------- the school ----------
  const barricadeLevel = () => (S.up.shutters ? 3 : S.up.lockers ? 2 : S.up.planks ? 1 : 0);
  function school() {
    const ctx = View.ctx, level = barricadeLevel(), t = T(), g = View.geo;
    for (const b of S.barricades) {
      const p = View.toPx(b.lane, 0), hit = Effects.knockOf(b.lane);
      View.at(p.x - hit * 5 * g.s + Math.sin(hit * 40) * hit * 3 * g.s, p.y);
      Art.fast.barricade(ctx, { level, hp: b.broken ? 0 : Math.max(0.02, b.hp / b.hpMax), seed: b.lane });
    }
    // the hero: the arm moves in the frame of the tap
    const h = g.hero, k = clamp((View.clock - throwAt) / throwLen), sling = !!S.up.slingshot || S.def.special === 'slingshot';
    const mood = S.phase === 'won' ? 'happy' : S.phase === 'lost' ? 'sad' : 'calm';
    View.at(h.x, h.y, h.s / g.s);
    Art.hero(ctx, { t: View.clock, look: Prefs.progress.look, throw: k, weapon: sling ? 'slingshot' : 'stone', aim: k < 1 || sling ? aim : 0.2, mood });
  }
  // the hand of the hero, px: the stone starts there
  const hand = () => ({ x: View.geo.hero.x + 20 * View.geo.hero.s, y: View.geo.hero.y - 52 * View.geo.hero.s });
  GameEvents.on('stone', (d) => {
    throwAt = View.clock;
    if (!d.shot || !View.geo) return;
    throwLen = Math.min(0.5, S.hero.reload || 0.5);
    const a = hand(), b = View.toPx(d.shot.tlane, d.shot.tx);
    aim = Math.atan2(b.y - 45 * View.geo.s - a.y, b.x - a.x);
  });

  // ---------- a lane: its posts, then its zombies, then what flies along it ----------
  function lane(n) {
    const t = T();
    for (const l of S.lamps) if (l.lane === n) lamp(l);
    for (const p of S.posts) if (p.lane === n && !POSTS[p.kind].floor) post(p, t);
    order.length = 0;
    for (const z of S.zombies) if ((!z.flight || zombieOut(z)) && (z.flags.wide ? z.lane + 1 : z.lane) === n) order.push(z);
    if (order.length > 1) order.sort(byDepth);
    for (const z of S.zones) if (STANDS[z.kind] && z.lane === n) zone(z, t);
    for (const z of order) zombie(z, t);
    if (laneBars.length) pickBars();
    for (const s of S.shots) if (s.straight && s.lane === n) straight(s, t);
  }
  // the one shot from the cannon of the Circus is the target of the moment: over the foam, the bars and the numbers, with the
  // stone sign of a boss, whose ring closes until it lands
  function flyers() {
    const t = T();
    for (const z of S.zombies) {
      if (!z.flight || zombieOut(z)) continue;
      zombie(z, t);
      Effects.sign(Effects.signOf(z), clamp((t - z.flight.at) / z.flight.T), t);
    }
    laneBars.length = 0;
    View.flat();
  }
  // the health bars of a lane: in a crowd only that of the one hit last, not a pile of them
  const byHit = (a, b) => b.at - a.at;
  function pickBars() {
    if (laneBars.length > 1) laneBars.sort(byHit);
    const near = BAR_NEAR * View.geo.cw, first = barList.length;
    for (const b of laneBars) {
      b.v.bar = true;
      for (let i = first; i < barList.length; i += 6) if (Math.abs(barList[i] - b.x) < near) { b.v.bar = false; break; }
      if (b.v.bar) barList.push(b.x, b.y, b.hp, 0.4, b.alpha, b.armour);
    }
    laneBars.length = 0;
  }
  // a lamp of the yard, at the back of its cell; morning puts it out
  function lamp(l) {
    const ctx = View.ctx, { limb, oval, celBox, shadow } = Art.kit, on = S.weather.night, at = View.toPx(l.lane, l.col + 0.5);
    View.at(at.x, at.y - View.geo.ch * 0.7);
    shadow(ctx, 15, 5, -3, 0);
    limb(ctx, [0, 0, 0, -104], 6, '#5d6782', 2.6);
    celBox(ctx, -9, -8, 18, 9, 3, '#5d6782', 2, 2.4);
    limb(ctx, [0, -103, -9, -112, -19, -108], 4.5, '#5d6782', 2.2);
    celBox(ctx, -30, -110, 23, 7, 3, '#3e9a94', 2, 2.4);
    oval(ctx, -18.5, -99, 8, 7, on ? '#fff3b8' : '#cfd8e6', 2.6);
  }
  // those lying asleep behind the ones who still walk, then the lower ones in front
  const depth = (z) => { const v = zs.get(z.id); return (z.act === 'ko' ? -1 : 0) + (v ? v.dy : 0) - z.x * 1e-4; };
  const byDepth = (a, b) => depth(a) - depth(b);
  // who is drawn later lies in front: the finger means the one it sees (View.zombieAtPx)
  const front = (z) => (z.flight ? 9 : z.flags.wide ? z.lane + 1 : z.lane) * 10 + depth(z);

  function post(p, t) {
    let v = ps.get(p.id);
    if (!v) ps.set(p.id, (v = { born: S.time < 0.1 ? -9 : View.clock, up: -9 }));
    const def = POSTS[p.kind], g = View.geo, ctx = View.ctx, at = View.toPx(p.lane, p.col + 0.5);
    const rate = postStats(p.kind, p.level, p.mastery).rate || 1, len = Util.clamp(0.9 / rate, 0.24, 0.75);
    // the skill of a mastery moves the post like a shot does (the drone does its own flying)
    const fired = p.kind === 'drone' ? p.shotAt : Math.max(p.shotAt, p.skillAt);
    const born = (View.clock - v.born) / POP, up = (View.clock - v.up) / POP, hit = t - p.hitAt;
    let sx = 1, sy = 1, dx = 0;
    if (born < 1) { sy = Math.max(0.05, back(clamp(born))); sx = 2 - sy; at.y -= (1 - out(clamp(born * 1.6))) * g.ch * 0.5; }
    else if (up < 1) { const q = Math.sin(up * Math.PI); sy = 1 + q * 0.16; sx = 1 - q * 0.08; }
    // from dawn on nobody shoots: the pupils jump for joy
    else if (S.curing) { sy = 1 + 0.05 * Math.abs(Math.sin(View.clock * 5 + p.id * 1.7)); sx = 2 - sy; }
    if (hit >= 0 && hit < 0.25) dx = -Math.sin((hit / 0.25) * Math.PI) * 5 * g.s;
    View.at(at.x + dx, at.y);
    if (sx !== 1 || sy !== 1) ctx.scale(sx, sy);
    Art.fast.post(ctx, p.kind, { t: View.clock + p.id * 0.31, level: p.level, mastery: p.mastery, shoot: clamp((t - fired) / len), hp: def.floor ? 1 : p.hp / p.hpMax, seed: p.id, off: p.off > S.time, boost: p.boost > S.time || drummed(p) });
    if (!def.floor && p.hp < p.hpMax) barList.push(at.x, at.y + 5 * g.s, p.hp / p.hpMax, 0.62, 1, 0);
  }
  // the Drums play beside it
  function drummed(p) {
    for (const d of drums) { const s = postStats('band', d.level, 'b'); if (d !== p && Math.abs(d.lane - p.lane) <= s.hasteRange && Math.abs(d.col - p.col) <= s.hasteRange && POSTS[p.kind].rate) return true; }
    return false;
  }
  GameEvents.on('upgrade', (d) => { const v = ps.get(d.post.id); if (v) v.up = View.clock; });

  const PASSING = ['signDown', 'painted', 'quiet', 'cough', 'glued', 'playing', 'charge'];
  function zombie(z, t) {
    const v = zs.get(z.id), g = View.geo, ctx = View.ctx, p = place(z);
    if (!v) return;
    const a = t - z.actAt;
    if (!Light.shown(z)) { Light.eyes(z, p, v.walk); return; }
    const f = Object.assign(v.flags, z.flags);
    f.wet = z.wetUntil > S.time;
    for (const id of PASSING) if (!f[id]) f[id] = undefined;             // false would make frames of its own (Art.fast)
    f.slowed = S.zones.length > 0 && S.zones.some((q) => q.slow && inArea(z, q.lane, q.x, q.r));
    if (z.kind === 'bus') f.door = z.phase === 2 ? clamp(1 - Math.abs(z.unloadT - ZOMBIES.bus.unloadEvery + 0.8) / 1) : 0;
    let act = z.act, k = z.actT > 0 ? clamp(a / z.actT) : 0;
    if (act === 'ko') k = clamp(a / KO_TIME);
    // the town is well: it stands in the yard and waves until the results open
    if (act === 'cured' && S.result && S.curing && k > 0.3) k = 0.3 + 0.5 * Math.abs((((View.clock * 0.9 + z.seed * 0.13) % 1) + 1) % 1 * 2 - 1);
    // the last morning: who has come as far as it goes waits for the vaccine with a hand up, and does not walk on the spot
    if (S.curing && act === 'walk' && !z.boss && v.still > 3) act = 'wait';
    if (v.hop) { act = z.act === 'walk' || z.act === 'bang' ? 'fly' : act; }
    const fresh = t - z.bornAt, hurt = 0.6 * clamp(1 - (t - z.hitAt) / HURT);
    if (fresh < COMING && z.x > SPAWN_X - 1) ctx.globalAlpha = 0.5 + 0.5 * clamp(fresh / COMING);
    const fits = fit(z), high = fits.y, size = fits.k, top = tall(z) * size;
    View.at(p.x, p.y, size);
    const lift = (p.lift || 0) / (g.s * ART_CELL_H);
    const look = {
      // the fists of the picture land when the rules count the blow
      t: act === 'bang' ? a + 0.15 - rnd((z.seed % (z.kind === 'walker' ? SEEDS : 2)), 12) + 1 : t,
      act, k, walk: v.walk, seed: z.seed, look: z.look || undefined, hurt, armour: z.armourMax > 0 ? z.armour / z.armourMax : act === 'ko' ? 0 : 1,
      flags: f, y: high + lift, boss: z.boss, phase: z.boss && z.kind !== 'bus' && z.kind !== 'strongman' ? z.phase : 0
    };
    Art.fast.zombie(ctx, z.kind, look);
    v.look = look; v.at = p;
    ctx.globalAlpha = 1;
    if (act === 'ko' || act === 'cured') return;
    if (f.cough) coughs(z, t);
    if (z.foamUntil > S.time) suds(t + z.seed);
    if (act === 'walk' && z.speed > 0 && hurried(z)) rush(z, t);
    if (z.boss) return;
    const since = t - z.hitAt;
    if (since < BAR && (z.hp < z.hpMax || z.armour < z.armourMax)) {
      // under the strip whatever its height
      const y = Math.max(g.field.y + 12 * g.s + 3, p.y - (high + lift) * ART_CELL_H * g.s - (top + 6) * g.s);
      laneBars.push({ v, x: p.x, y, hp: z.hp / z.hpMax, alpha: clamp((BAR - since) * 3), armour: z.armourMax > 0 ? Math.max(0, z.armour / z.armourMax) : 0, at: z.hitAt + (v.bar ? BAR_HOLD : 0) });
    } else v.bar = false;
  }

  // the seed of the kept figure of a zombie (Art.fast keeps only a few of a kind)
  const like = (z) => Math.abs(Math.round(z.seed)) % (z.boss ? 1 : z.kind === 'walker' && !z.look ? SEEDS : 2);
  // is a point (px) on the picture of a zombie, as it is drawn now? Its figure is drawn once more, only this point of it
  let dot = null;
  function covers(z, px, py) {
    const v = zs.get(z.id);
    if (!v || !v.look) return false;
    if (!dot) { const c = document.createElement('canvas'); c.width = c.height = 3; dot = c.getContext('2d', { willReadFrequently: true }); }
    const s = View.geo.s * fit(z).k;
    dot.setTransform(1, 0, 0, 1, 0, 0); dot.clearRect(0, 0, 3, 3);
    dot.setTransform(s, 0, 0, s, v.at.x - px + 1.5, v.at.y - py + 1.5);
    dot.save(); Art.zombie(dot, z.kind, Object.assign({}, v.look, { seed: like(z), hurt: 0, noShadow: true, solid: true })); dot.restore();
    return dot.getImageData(1, 1, 1, 1).data[3] > 100;
  }
  // The one a stone is meant for, once more over the whole crowd, with a line round it: so everybody sees who it is.
  const EDGE = 3.4;                     // art units
  let cut = null, tint = null;
  function outlined(z, colour, alpha) {
    const v = zs.get(z.id);
    if (!v || !v.look || zombieOut(z) || !Light.shown(z)) return false;
    const ctx = View.ctx, k = View.size.k, size = fit(z).k, px = View.geo.s * k * size, w = Math.ceil((z.boss ? 400 : 270) * px), h = Math.ceil((z.boss ? 330 : 270) * px), x = Math.round(w * 0.55), y = Math.round(h * 0.9);
    if (!cut) { cut = document.createElement('canvas'); tint = document.createElement('canvas'); }
    for (const c of [cut, tint]) if (c.width < w || c.height < h) { c.width = Math.max(c.width, w); c.height = Math.max(c.height, h); }
    const g = cut.getContext('2d'), e = tint.getContext('2d');
    for (const q of [g, e]) { q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, w, h); }
    g.setTransform(px, 0, 0, px, x, y);
    g.save(); Art.zombie(g, z.kind, Object.assign({}, v.look, { seed: like(z), hurt: 0, noShadow: true, solid: true })); g.restore();
    e.drawImage(cut, 0, 0, w, h, 0, 0, w, h);
    e.globalCompositeOperation = 'source-in'; e.fillStyle = colour; e.fillRect(0, 0, w, h);
    ctx.setTransform(1, 0, 0, 1, k * v.at.x - x, k * v.at.y - y);
    ctx.globalAlpha = alpha;
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; ctx.drawImage(tint, 0, 0, w, h, Math.cos(a) * EDGE * px, Math.sin(a) * EDGE * px, w, h); }
    ctx.drawImage(cut, 0, 0, w, h, 0, 0, w, h);
    ctx.globalAlpha = 1;
    View.flat();
    return true;
  }

  // ---------- small signs of a state, over the figure (its own units) ----------
  function coughs(z, t) {
    for (let i = 0; i < 3; i++) { const q = (t * 1.3 + i / 3 + z.seed * 0.1) % 1; Art.kit.puff(View.ctx, -24 - q * 24, -tall(z) * 0.62 - q * 8, 5 + q * 7, 0.85 * (1 - q)); }
  }
  function suds(t) {
    const ctx = View.ctx, { oval } = Art.kit;
    for (let i = 0; i < 4; i++) oval(ctx, -22 + i * 14, -3 - (i % 2) * 5 + Math.sin(t * 5 + i * 2) * 1.5, 8 - (i % 2) * 2, undefined, '#ffffff', 2);
  }
  // somebody shouts or plays loudly: it hurries
  function hurried(z) {
    if (S.curing) return false;
    if (S.hasteUntil > S.time) return true;
    if (z.boss) return false;
    for (const s of S.shouters) if (s !== z && inArea(z, s.lane, s.x, s.def.shoutRange)) return true;
    return false;
  }
  function rush(z, t) {
    const ctx = View.ctx, q = (t * 2.6 + z.seed * 0.17) % 1, x = z.boss ? 62 : 28, h = tall(z);
    ctx.lineCap = 'round';
    for (const [c, w] of [['#35263f', 6], ['#ffd24a', 3]]) {
      ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath();
      for (let i = 0; i < 2; i++) { const y = -h * (0.3 + i * 0.26), l = 13 + (i % 2) * 8; ctx.moveTo(x + q * 9, y); ctx.lineTo(x + l + q * 9, y); }
      ctx.stroke();
    }
  }

  // ---------- what flies ----------
  const BIG = { stone: 1.15, marble: 1.2, chestnut: 1.2, chalk: 0.95, tennis: 0.95, balloon: 1.05, paint: 1.1, book: 1.15, dictionary: 1.25, football: 1.25, eraser: 1.15, dumbbell: 1.1, vaccine: 1.25 };
  function thing(s, x, y, t) {
    View.at(x, y, BIG[s.kind] || 1);
    Art.fast.shot(View.ctx, s.kind, { t: t + s.id * 0.13, seed: s.id });
  }
  function straight(s, t) {
    const g = View.geo, x = Math.max(s.x0 + 0.15, s.x - SHOT_SPEED * SIM_DT * (1 - View.blend)), p = View.toPx(s.lane, x);
    thing(s, p.x, p.y - 40 * g.s, t);
  }
  // thrown and dropped things, over everybody's head
  function air() {
    const t = T(), g = View.geo;
    for (const z of S.zones) if (OVER[z.kind]) zone(z, t);
    for (const s of S.shots) if (!s.straight && !(s.hero && S.weather.night)) flying(s, t, g);
    for (const p of S.posts) if (p.drones) drones(p, t);
  }
  // the hero's stones fly over the dark: they are seen all the way, and they shine
  function stones() {
    if (!S.weather.night) return;
    const t = T(), g = View.geo;
    for (const s of S.shots) if (s.hero && !s.straight) flying(s, t, g);
  }
  function flying(s, t, g) {
    const k = clamp((s.t - (1 - View.blend) * SIM_DT) / s.T), target = s.zombieId ? S.zombies.find((z) => z.id === s.zombieId) : null;
    let b;
    if (target) { const h = View.headPx(target); b = { x: h.x, y: h.y - h.tall * 0.62 }; } else { const p = View.toPx(s.tlane, s.tx); b = { x: p.x, y: p.y - 12 * g.s }; }
    if (s.hero && s.from === 'hero') {
      const a = hand(), arc = Math.min(40, Math.abs(b.x - a.x) * 0.1) * Math.sin(k * Math.PI);
      const x = Util.lerp(a.x, b.x, k), y = Util.lerp(a.y, b.y, k) - arc;
      if (S.weather.night) trail(x, y, Math.atan2(b.y - a.y, b.x - a.x));
      thing(s, x, y, t);
      return;
    }
    const falls = s.kind === 'bag' || s.kind === 'net', book = s.kind === 'book' || s.kind === 'dictionary';
    const from = View.toPx(s.lane, s.x0), low = s.hero ? 50 : falls ? DRONE_Y * ART_CELL_H - 18 : s.kind === 'dumbbell' ? 150 : 60, high = s.hero ? 20 : falls ? 0 : book ? 95 : 120;
    const x = Util.lerp(from.x, b.x, k), y = Util.lerp(from.y - low * g.s, b.y, book || falls ? k * k : k) - Math.sin(k * Math.PI) * high * g.s;
    // its shadow on the ground tells where it will fall
    if (!s.hero) { View.at(x, Util.lerp(from.y, b.y + (target ? 40 : 12) * g.s, k)); Art.kit.shadow(View.ctx, 13, 4, 0, 0, 0.2); }
    thing(s, x, y, t);
  }
  // a pale streak behind a stone in the dark
  function trail(x, y, a) {
    const ctx = View.ctx;
    View.at(x, y); ctx.rotate(a); ctx.lineCap = 'round';
    for (const [w, al] of [[20, 0.16], [11, 0.3], [5, 0.6]]) { ctx.strokeStyle = 'rgba(255,246,200,' + al + ')'; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(-74, 0); ctx.lineTo(0, 0); ctx.stroke(); }
  }
  // the drones of a pad: over its zombie, down a little to drop the bag; with nobody about they circle over the pad
  function drones(p, t) {
    const st = postStats(p.kind, p.level, p.mastery), net = p.mastery === 'b' && p.skillCd < 1.2;
    p.drones.forEach((d, i) => {
      const at = View.toPx(d.lane, d.x), home = Math.hypot(d.x - p.col - 0.5, d.lane - p.lane) < 0.05, a = View.clock * 1.6 + i * 3;
      View.at(at.x + (home ? Math.cos(a) * 12 * View.geo.s : 0), at.y + (home ? Math.sin(a) * 5 * View.geo.s : 0) - i * 2);
      Art.fast.drone(View.ctx, { t: View.clock + i * 0.4, k: 1 - clamp(d.cd * st.rate), y: DRONE_Y + i * 0.14, net, second: i === 1 });
    });
  }

  // ---------- the health bars: x, y, share, width in cells, alpha, armour ----------
  function bars() {
    const ctx = View.ctx, g = View.geo, h = Math.max(3, 5.5 * g.s);
    for (let i = 0; i < barList.length; i += 6) {
      const share = clamp(barList[i + 2]), w = barList[i + 3] * g.cw, x = barList[i] - w / 2, y = barList[i + 1], ar = barList[i + 5];
      ctx.globalAlpha = barList[i + 4];
      ctx.fillStyle = '#35263f'; ctx.fillRect(x - 1.5, y - 1.5, w + 3, h + 3);
      ctx.fillStyle = share > 0.6 ? '#7ed957' : share > 0.3 ? '#ffc83d' : '#ff5a4f'; ctx.fillRect(x, y, w * share, h);
      if (ar > 0) { ctx.fillStyle = '#35263f'; ctx.fillRect(x - 1.5, y - h - 1.5, w + 3, h); ctx.fillStyle = '#c9d6e6'; ctx.fillRect(x, y - h, w * ar, h - 1.5); }
    }
    ctx.globalAlpha = 1;
    barList.length = 0;
    for (const lane of S.lanes) {
      const b = S.barricades[lane];
      if (b.broken || b.hp >= b.hpMax) continue;
      const p = View.toPx(lane, 0), share = b.hp / b.hpMax, w = g.ch * 0.6, x = p.x + 12 * g.s, y = p.y - 6 * g.s;
      ctx.fillStyle = '#35263f'; ctx.fillRect(x - 1.5, y - w - 1.5, h + 3, w + 3);
      ctx.fillStyle = share > 0.6 ? '#7ed957' : share > 0.3 ? '#ffc83d' : '#ff5a4f'; ctx.fillRect(x, y - w * share, h, w * share);
    }
  }
  return { clear, stepped, place, fit, front, covers, outlined, tall, ground, school, lane, air, stones, bars, flyers, hand, time: T, ease };
})();
