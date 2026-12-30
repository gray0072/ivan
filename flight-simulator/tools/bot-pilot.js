'use strict';

// The bot's flying (botFly: one frame's controls from Mission.nav) and one mission's run (botRun), as code that runs inside
// the simulation's context (tools/sim-load.js). Used by tools/bot.js and the other checks.
const LIMIT = 600, STALL = 200;   // game seconds allowed for a mission; without a step's end or an event

exports.BOT = `
// flies to the point g for this frame; o: { low: over the goal near the ground, runway, floor: metres kept over the hills }
function botTo(g, o) {
  o = o || {};
  const d = Math.hypot(g.x - P.x, g.z - P.z);
  const bear = angDiff(headingTo(P.x, P.z, g.x, g.z), P.heading);
  CTRL.turn = clamp(bear * 2.5, -1, 1);
  // inside the turning circle of the goal: fly straight on, then turn again
  if (Math.abs(bear) > 1 && d < 230 && !o.runway) CTRL.turn = 0;
  let want = Math.atan2(g.y - P.y, Math.max(30, d));
  // hills ahead
  if (!o.runway) {
    let need = -9;
    const floor = o.floor === undefined ? (o.low ? 22 : 35) : o.floor;
    for (let a = 60; a <= (o.low ? 420 : 700); a += 60) {
      const h = Terrain.ground(P.x + Math.sin(P.heading) * a, P.z - Math.cos(P.heading) * a);
      if (h <= 0 && o.low) continue;
      if (o.near && a > d) break;
      need = Math.max(need, Math.atan2(h + floor - P.y, a));
    }
    want = Math.max(want, need);
  }
  CTRL.climb = clamp((clamp(want, -0.45, 0.5) - P.pitch) * 5 + want / PITCH_MAX, -1, 1);
  return { d, bear };
}
// what a step type needs besides flying to its marker: BOT_STEP.<type> = (n) => { … } runs after the flight to Mission.nav() and may change CTRL
var BOT_STEP = {};
function botWish() {
  const n = Mission.nav();
  CTRL.turn = CTRL.climb = 0; CTRL.boost = CTRL.fire = CTRL.action = false;
  if (P.state !== 'fly' || !n) return;
  botTo(n.aim || n, { runway: n.kind === 'runway', low: n.low });
  if (n.kind === 'runway' && P.y - n.y < 16) CTRL.climb = clamp((-0.09 - P.pitch) * 6, -1, 1);
  CTRL.fire = !!P.lock;
  if (G.step && BOT_STEP[G.step.type]) BOT_STEP[G.step.type](n);
}
// the careless pilot: late by CARELESS_S, a wandering hand, does not come round for the bull's-eye
var botCareless = false, botLate = [], botPress = 0;
function botFly() {
  botWish();
  if (!botCareless || P.state !== 'fly') { botLate.length = 0; return; }
  botLate.push([G.time, CTRL.turn, CTRL.climb, CTRL.boost, CTRL.fire, CTRL.action]);
  while (botLate.length > 1 && botLate[1][0] <= G.time - 0.4) botLate.shift();
  const w = botLate[0], sway = Math.sin(G.time * 0.9) * 0.16 + Math.sin(G.time * 2.3) * 0.1;
  CTRL.turn = clamp(w[1] + sway, -1, 1); CTRL.climb = clamp(w[2] + sway * 0.8, -1, 1); CTRL.boost = w[3] && Math.sin(G.time * 0.7) > 0; CTRL.fire = w[4] && Math.sin(G.time * 1.7) > -0.5;
  // he lets go a little early or late
  if (CTRL.action && !botPress) botPress = G.time + rand(0, 0.35);
  CTRL.action = botPress > 0 && G.time >= botPress;
  if (CTRL.action) botPress = 0;
}
var botOut = null, botLog = [], botPos = [];
GameEvents.on('missionDone', (e) => { botOut = { ok: true, stars: e.stars }; });
GameEvents.on('missionFailed', (e) => { botOut = { ok: false, why: e.why }; });
for (const n of ['stepStart', 'crash', 'damage', 'landed', 'touchdown', 'ring', 'ringMiss', 'pop', 'group', 'drop', 'dropHit', 'dropMiss', 'scoopFull', 'fireOut', 'fireNew', 'raceEnd', 'bagFall', 'bagCatch', 'bagLost', 'respawn']) GameEvents.on(n, (e) => botLog.push([G.time.toFixed(1), n, Math.round(P.x), Math.round(P.y), Math.round(P.z), e.by || e.grade || (e.chain === true ? 'chain' : '') || (e.step && e.step.type) || ''].join(' ')));
function botRun(id, diff, limit, dt, careless) {
  botCareless = !!careless; botLate = [];
  botOut = null; botLog = []; botPos = [];
  Mission.start(id, diff);
  let seen = 0, at = 0;
  while (!botOut && G.time < limit && G.time - at < ${STALL}) { botFly(); Sim.update(dt); if (botLog.length !== seen) { seen = botLog.length; at = G.time; }
    if (botLog.verbose !== false && Math.floor(G.time / 5) !== Math.floor((G.time - dt) / 5)) { const n = Mission.nav() || {}, g = n.aim || n; botPos.push([G.time.toFixed(0), 'at', Math.round(P.x), Math.round(P.y), Math.round(P.z), 'to', n.kind, Math.round(g.x), Math.round(g.y), Math.round(g.z), P.state].join(' ')); } }
  return JSON.stringify({ id, diff, out: botOut, step: G.stepIndex, time: Math.round(G.time), damage: G.stats.damage, crashes: G.stats.crashes, landing: G.stats.landing, score: G.score, stats: G.stats, goals: G.mission.goals.map(Mission.goalMet), log: botLog, pos: botPos });
}
// ---------- chapters 1 and 2 ----------
BOT_STEP.pop = (n) => { if (n.target && n.target.flee) CTRL.boost = P.boost > 0.3 && dist3(n, P) > 350; };
BOT_STEP.race = (n) => {
  // through the canyon: at the ring, no look at the walls beside it
  const g = G.s.rings[G.s.i + 1] || n, k = clamp(1 - Math.hypot(n.x - P.x, n.z - P.z) / 200, 0, 1) * 9 / Math.max(9, dist3(g, n));
  botTo({ x: lerp(n.x, g.x, k), y: lerp(n.y, g.y, k), z: lerp(n.z, g.z, k) }, { low: true, floor: 12, near: true });
  CTRL.boost = G.s.phase === 'race' && Math.abs(angDiff(headingTo(P.x, P.z, n.x, n.z), P.heading)) < 0.25 && Math.abs(angDiff(headingTo(n.x, n.z, g.x, g.z), P.heading)) < 0.75 && (P.boost > 0.4 || P.boosting);
};
var botHold = 0;
// a drop when the aim point is on the mark, or has just passed its middle
function botDrop(o, part) {
  const a = Drops.aim();
  if (!a) return false;
  const off = Math.hypot(a.x - o.x, a.z - o.z), ahead = (o.x - a.x) * Math.sin(P.heading) - (o.z - a.z) * Math.cos(P.heading);
  return off < o.r * part && ahead < (o.lead || 4);
}
BOT_STEP.drop = (n) => {
  const m = G.s.marks.find((x) => x.state === 'next');
  if (!m) return;
  const t = Drops.aim(), k = m.track ? m.v * t.t : 0, o = { x: m.x + Math.sin(m.heading) * k, z: m.z - Math.cos(m.heading) * k, r: m.r };
  if (m.track) botTo({ x: o.x, y: n.aim.y, z: o.z }, { low: true });
  CTRL.action = !drops.some((d) => !d.landed) && botDrop(o, botCareless ? 0.95 : 0.6);
};
BOT_STEP.fires = (n) => {
  if (n.kind === 'scoop') {
    // reach the water before the buoys, then stay down
    const d = Math.hypot(n.x - P.x, n.z - P.z), over = Terrain.isWater(P.x, P.z);
    botTo({ x: n.x, y: d > 700 ? 90 : SKIM_Y + 1, z: n.z }, { low: true, floor: 14 });
    if (over && P.y < 40 && Math.abs(angDiff(headingTo(P.x, P.z, n.x, n.z), P.heading)) > 0.5) CTRL.turn = 0;
    if (P.y < 22 && over) CTRL.climb = clamp((SKIM_Y + 1 - P.y) * 0.05 - P.pitch * 2, -1, 1);
    let top = 0;
    for (const a of [60, 120, 200, 280]) top = Math.max(top, Terrain.ground(P.x + Math.sin(P.heading) * a, P.z - Math.cos(P.heading) * a));
    if (top > P.y - 14) CTRL.climb = 1;
    return;
  }
  CTRL.action = G.s.pour <= 0 && !drops.some((d) => !d.landed) && botDrop({ x: n.x, z: n.z, r: n.r, lead: 22 }, 0.9);
};
BOT_STEP.thieves = (n) => {
  const d = dist3(n, P);
  if (n.kind === 'bag') botTo({ x: n.x, y: n.y - (n.prop.state === 'fall' ? BAG_FALL * d / P.speed : 0), z: n.z }, {});
  else if (n.target) { const t = d / 160; botTo({ x: n.x + n.target.vx * t, y: n.y, z: n.z + n.target.vz * t }, {}); }
  CTRL.boost = d > 420 && P.boost > 0.3 && Math.abs(angDiff(headingTo(P.x, P.z, n.x, n.z), P.heading)) < 0.5;
};
`;
exports.BOT += require('./bot-pilot-2.js').BOT;
