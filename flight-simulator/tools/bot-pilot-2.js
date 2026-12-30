'use strict';

// The bot's flying in the steps of chapters 3 and 4 (BOT_STEP.<type>, see tools/bot-pilot.js, which adds this text to its own).
exports.BOT = `
// ---------- chapters 3 and 4 ----------
var BOT_STEP = BOT_STEP || {};
// the nearest thing to shoot; how to attack it: straight in, away before the crash, a wide turn back
var botRunT = {};
function botAttack(g, near, out) {
  const d = dist3(g, P);
  if (botRunT.away > G.time + 10) botRunT = {};       // from the run before
  if (botRunT.away > G.time) { botTo({ x: P.x + Math.sin(botRunT.h) * 500, y: botRunT.y, z: P.z - Math.cos(botRunT.h) * 500 }, {}); return; }
  const t = Math.min(2, d / 300);
  botTo({ x: g.x + (g.vx || 0) * t, y: g.y + (g.vy || 0) * t, z: g.z + (g.vz || 0) * t }, { floor: 30 });
  if (d < near) botRunT = { away: G.time + out, h: P.heading + 0.9, y: Math.max(P.y, 180) };
}
// what may hit the plane in the next seconds: it tries its own turn, then left, straight on, right, and takes the one that stays clear
function botShun(margin, hull) {
  if (botCareless) { hull = null; margin = 3; }        // he looks at what comes, not at how near the hull is
  const list = [], T = botCareless ? 1.5 : 2.4, dt = 0.12;
  for (const b of shots) if (!b.at) list.push({ o: b, r: b.r + 4 });
  for (const o of props) if (o.kind === 'rock') list.push({ o, r: o.r + 4, g: DODGE.g }); else if (o.kind === 'bolt' && o.state === 'warn') list.push({ o, r: o.r, at: o.t * o.warn });
  for (const o of targets) if (o.kind === 'drone') list.push({ o, r: o.r + 5 });
  const near = list.filter((t) => t.at || dist3(t.o, P) < 700);
  if (!near.length && !hull) return false;
  const clear = (turn) => {
    let x = P.x, y = P.y, z = P.z, h = P.heading, roll = P.roll / ROLL_MAX, min = 999;
    for (let t = dt; t < T; t += dt) {
      roll += (turn - roll) * ease(ROLL_EASE, dt); h += roll * TURN_RATE * dt;
      x += Math.sin(h) * P.speed * dt; z -= Math.cos(h) * P.speed * dt; y += Math.sin(P.pitch) * P.speed * dt;
      for (const { o, r, g, at } of near) {
        if (at !== undefined) { if (Math.abs(at - t) < dt) min = Math.min(min, Math.hypot(o.x - x, o.z - z) - r); continue; }
        min = Math.min(min, Math.hypot(o.x + (o.vx || 0) * t - x, o.y + (o.vy || 0) * t - (g || 0) * t * t / 2 - y, o.z + (o.vz || 0) * t - z) - r);
      }
      if (hull) {
        const a = Colossus.axes(hull).f, l = clamp((x - hull.x) * a[0] + (z - hull.z) * a[2], -hull.len / 2, hull.len / 2);
        min = Math.min(min, Math.hypot(hull.x + a[0] * l - x, hull.y + a[1] * l - y, hull.z + a[2] * l - z) - hull.r - 6);
      }
    }
    return min;
  };
  const m = margin || 14, own = clear(CTRL.turn);
  if (own > m) return false;
  let best = CTRL.turn, bd = own;
  for (const t of [-1, 0, 1]) { const c = clear(t); if (c > bd + 1) { bd = c; best = t; } }
  CTRL.turn = best;
  return true;
}
// the lights swing in time, so he sees where they will be: he tries some ways to the lantern (straight, a little aside, a turn
// away to wait; with the boost too) and takes the one with the least light, then the shortest
var botWay = { turn: 0, until: 0, boost: false };
function botLitIn(p, t) {
  for (const w of G.s.towers) if (!w.lamp.dead) {
    const b = w.beam, heading = G.s.hunt > t ? b.heading : w.o.face + (w.o.amp || STEALTH.sweep) * Math.sin((w.t + t) * TAU / (w.o.s || STEALTH.sweepS));
    if (Steps.stealth.lit({ x: b.x, y: b.y, z: b.z, pitch: b.pitch, length: b.length, angle: b.angle + 0.02, heading }, p)) return true;
  }
  return false;
}
function botWayCost(n, a, boost) {
  let x = P.x, z = P.z, h = P.heading, v = P.speed, roll = P.roll / ROLL_MAX, lit = 0, i = G.s.i, g = G.s.lanterns[i], t;
  const dt = 0.1;
  for (t = dt; t < 7; t += dt) {
    if (Math.hypot(g.x - x, g.z - z) < g.r) { if (G.s.lanterns[i + 1]) g = G.s.lanterns[++i]; else return lit * 40 + t; }
    const want = headingTo(x, z, g.x, g.z) + (t < 1.8 ? a : 0);
    roll += (clamp(angDiff(want, h) * 2.5, -1, 1) - roll) * ease(ROLL_EASE, dt); h += roll * TURN_RATE * dt;
    v += ((boost && t < P.boost / BOOST_DRAIN ? V_BOOST : V_CRUISE) * P.engine - v) * ease(V_EASE, dt);
    x += Math.sin(h) * v * dt; z -= Math.cos(h) * v * dt;
    if (botLitIn({ x, y: Math.max(P.y - t * 8, 24), z }, t)) lit += dt * (t < 4 ? 1 : 0.5);
  }
  let left = Math.hypot(g.x - x, g.z - z);
  for (let k = i; k + 1 < G.s.lanterns.length; k++) left += Math.hypot(G.s.lanterns[k + 1].x - G.s.lanterns[k].x, G.s.lanterns[k + 1].z - G.s.lanterns[k].z);
  return lit * 40 + t + left / V_CRUISE;      // in seconds
}
BOT_STEP.stealth = (n) => {
  CTRL.fire = !!P.lock && P.lock.kind === 'drone';      // the lamps stay: hiding is the game here
  const t = targets.find((x) => x.kind === 'drone' && dist3(x, P) < 420);
  if (G.s.hunt > 0 && t) { botTo(t, {}); botShun(); return; }
  if (botWay.until > G.time + 1) botWay.until = 0;       // from the run before
  if (G.time >= botWay.until) {
    let best = null;
    for (const boost of P.boost > 0.25 ? [false, true] : [false]) for (const a of [0, 0.35, -0.35, 0.8, -0.8, 1.5, -1.5, 2.6, -2.6]) {
      const c = botWayCost(n, a, boost) + Math.abs(a) * 0.3;
      if (!best || c < best.c) best = { c, a, boost };
    }
    botWay = { turn: best.a, boost: best.boost, until: G.time + (botCareless ? 0.8 : 0.3) };
  }
  const h = headingTo(P.x, P.z, n.x, n.z) + botWay.turn;
  if (botWay.turn) botTo({ x: P.x + Math.sin(h) * 300, y: n.y, z: P.z - Math.cos(h) * 300 }, { low: true, floor: 18 }); else botTo(n, { low: true, floor: 18 });
  CTRL.boost = botWay.boost;
  botShun();
};
var botSig = { v: 0, turn: 1 };
BOT_STEP.search = (n) => {
  const a = Drops.aim('raft'), b = G.s.cur, k = b && b.round && a ? b.round[1] * a.t : 0;
  if (a && b && Math.hypot(a.x - b.x - Math.sin(b.heading) * k, a.z - b.z + Math.cos(b.heading) * k) < G.s.near * 0.7 && !drops.some((d) => !d.landed)) CTRL.action = true;
};
// without a marker: by the needle, or by the ear: when the signal falls, turn
BOT_STEP.searchBlind = () => {
  const p = Mission.progress();
  if (p.bearing === null) {
    if (p.signal < botSig.v - 0.0002) botSig.t = G.time + 1.4;
    CTRL.turn = botSig.t > G.time ? 1 : 0;
    botSig.v = p.signal;
  } else CTRL.turn = clamp(p.bearing * 2, -1, 1);
  const top = Math.max(...[0, 100, 200, 300, 400, 500].map((k) => Terrain.ground(P.x + Math.sin(P.heading) * k, P.z - Math.cos(P.heading) * k)));
  CTRL.climb = clamp((Math.max(75, top + 50) - P.y) * 0.03 - P.pitch * 2, -1, 1);
};
BOT_STEP.dodge = (n) => {
  const s = G.s, step = G.step;
  if (step.crater && !G.stats.crater && s.limit - s.t > 75) botTo({ x: s.v.x, y: s.top + 70, z: s.v.z }, {});
  if (!s.land.gate || !s.land.gate.passed) botShun(20);
};
BOT_STEP.escort = (n) => {
  if (n.kind === 'enemy') { const t = targets.find((x) => x.x === n.x && x.z === n.z); botAttack(t || n, 60, 1.6); CTRL.boost = dist3(n, P) > 600; if (dist3(n, P) < 450 && Math.abs(angDiff(headingTo(P.x, P.z, n.x, n.z), P.heading)) < 0.25) CTRL.fire = true; }
  else if (n.kind === 'ring') { const k = dist3(n, P) / P.speed; botTo({ x: n.x + G.s.f.vx * k, y: n.y, z: n.z + G.s.f.vz * k }, {}); }
  else if (dist3(n, P) < 260) CTRL.turn = 0.5;
  botShun();
};
BOT_STEP.boss = (n) => {
  if (n.kind === 'ship') { CTRL.turn = 0.3; return; }
  const c = G.s.c, t = Steps.boss.best(G.s), out = t && Colossus.at(c, t.place.map((v, i) => v * (i < 2 ? 6 : 1)));
  const heart = P.hp <= Math.max(2, P.hpMax - 2) && P.hp < P.hpMax && targets.filter((x) => x.prize).sort((a, b) => dist3(a, P) - dist3(b, P))[0];
  if (heart) { botTo(heart, { floor: 50 }); if (P.lock && P.lock.kind === 'balloon') CTRL.fire = true; botShun(14, c); return; }
  if (dist3(n, P) < 600) CTRL.fire = true;            // nobody waits for the frame when the ship fills the sky
  // first to the side where the part can be seen
  if (t && t.noLock && dist3(t, P) > 60) { botTo({ x: out.x, y: Math.max(out.y, 170), z: out.z }, { floor: 50 }); botRunT = {}; }
  else {
    botAttack(n, 150, 2.4);
    if (botRunT.away > G.time) botRunT.h = headingTo(c.x, c.z, P.x, P.z);      // away from the hull
  }
  botShun(14, c);
};
BOT_STEP.rescue = (n) => {
  const s = G.s;
  if (G.step.part === 'hook') {
    // in line with the loop first, along the ship in the direction that is nearer, then down the line
    const h = Steps.rescue.best(s), dir = Math.abs(angDiff(h.heading, P.heading)) < Math.PI / 2 ? 1 : -1, fx = Math.sin(h.heading) * dir, fz = -Math.cos(h.heading) * dir;
    const dx = P.x - h.x, dz = P.z - h.z, along = -(dx * fx + dz * fz), off = dx * -fz + dz * fx, on = along > 0 && Math.abs(off) < 20 + along * 0.4;
    const k = on ? along - 70 : 260, out = Math.sign(h.place[0]) * dir * (on ? 0 : 45);
    botTo({ x: h.x - fx * k - fz * out, y: h.y, z: h.z - fz * k + fx * out }, {});
    botShun(8, on ? null : s.c);
    return;
  }
  if (G.step.part === 'tow') CTRL.boost = P.boost > 0.4 || P.boosting;
  if (G.step.part !== 'land') botShun(8);
  else if (n.kind === 'runway' && G.wind) {        // the nose a little into the wind
    const g = n.aim, side = (G.wind.x * Math.cos(P.heading) + G.wind.z * Math.sin(P.heading)) / P.speed;
    CTRL.turn = clamp((angDiff(headingTo(P.x, P.z, g.x, g.z), P.heading) - side) * 2.5, -1, 1);
  }
};
for (const n of ['alarm', 'boatFound', 'boatSaved', 'nearMiss', 'enemyWave', 'friendHit', 'bossPhase', 'bossPart', 'hook', 'bolt', 'cheer']) GameEvents.on(n, (e) => botLog.push([G.time.toFixed(1), n, Math.round(P.x), Math.round(P.y), Math.round(P.z), e.kind || '', e.n || '', e.hp === undefined ? '' : e.hp].join(' ')));
BOT_STEP.endless = () => { const n = Mission.nav(); if (n && n.kind !== 'runway') { CTRL.boost = P.boost > 0.6 || (P.boosting && P.boost > 0.1); botShun(10); } };
var botWish0 = botWish;
botWish = function () { botWish0(); if (P.state === 'fly' && G.step && G.step.type === 'search' && !Mission.nav()) BOT_STEP.searchBlind(); };
`;
