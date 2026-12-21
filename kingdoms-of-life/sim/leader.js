'use strict';

// Kingdoms of Life — a Leader on the map (spec/adventure.md › Leader, › Map objects): the planned path, moving step by
// step, the stops, visiting objects, experience and levels. A Leader's plan is its target tile (leader.plan); each step
// re-finds the path, so a change on the way (a revealed neutral) is taken into account. A move stops when the plan is
// reached, the day's points run out, a step ends in a neutral's zone, something new comes into view (an object or a
// neutral), or an object did something (a source captured, a blueprint picked up, Marine Snow gathered, a fossil
// studied, a spring drunk, a current or whirlpool carried it). No DOM: emits `moved`, `visited`, `captured`,
// `blueprint`, `levelUp`. Used by game.js (the step animation), ui/ and the tools.

// sets the Leader's target (null clears it); returns the path to it or null
function planPath(leader, tx, ty) {
  const p = findPath(leader, tx, ty);
  leader.plan = p ? { x: tx, y: ty } : null;
  return p;
}
function currentPath(leader) { return leader.plan ? findPath(leader, leader.plan.x, leader.plan.y) : null; }

// one step along the plan → { ok, stop, why, res } (res: what a visited object gave)
function moveStep(leader) {
  const path = currentPath(leader);
  if (!path) { leader.plan = null; return { ok: false, stop: true, why: 'No way there' }; }
  const s = path.steps[0];
  if (!s.today || leader.mp + 1e-9 < s.cost) return { ok: false, stop: true, why: 'No move points left today', tired: true };
  const fx = leader.x, fy = leader.y;
  leader.x = s.x; leader.y = s.y;
  leader.mp = Math.max(0, leader.mp - s.cost);
  G.stats.steps = (G.stats.steps || 0) + 1;
  const fresh = reveal(s.x, s.y, leaderSight(leader));
  GameEvents.emit('moved', { leader, from: { x: fx, y: fy } });
  let stop = path.steps.length === 1;
  let res = null;
  const obj = objectAt(s.x, s.y);
  if (obj) { res = visit(leader, obj); if (res.stop) stop = true; }
  if (zoneAt(leader.x, leader.y)) stop = true;
  // something new came into view: an object or a neutral
  if (fresh.some((i) => { const x = i % G.map.w, y = (i - x) / G.map.w; return objectAt(x, y) || neutralAt(x, y); })) stop = true;
  if (stop && leader.plan && leader.x === leader.plan.x && leader.y === leader.plan.y) leader.plan = null;
  if (leader.plan && !currentPath(leader)) leader.plan = null;
  return { ok: true, stop, res };
}

// the Leader stands on an object → { stop, kind, gain, params } and the object's effect
function visit(leader, obj) {
  let res = { stop: false, kind: obj.t };
  if (obj.t === 'source') {
    if (obj.owner !== 'player') {
      obj.owner = 'player';
      G.stats.captured = (G.stats.captured || 0) + 1;
      res = { stop: true, kind: 'captured', gain: Object.assign({ [obj.atom]: obj.amount }, obj.extra) };
      GameEvents.emit('captured', { obj, leader });
    }
  } else if (obj.t === 'blueprint') {
    if (!G.bp.known.includes(obj.mol)) G.bp.known.push(obj.mol);
    G.objects.splice(G.objects.indexOf(obj), 1);
    G.stats.blueprints = (G.stats.blueprints || 0) + 1;
    res = { stop: true, kind: 'blueprint', mol: obj.mol };
    GameEvents.emit('blueprint', { mol: obj.mol, leader });
  } else if (obj.t === 'snow') {
    const gain = { C: obj.C || 0, N: obj.N || 0 };
    for (const k in gain) G.stock[k] += gain[k];
    G.objects.splice(G.objects.indexOf(obj), 1);
    G.stats.snow = (G.stats.snow || 0) + 1;
    res = { stop: true, kind: 'snow', gain };
  } else if (obj.t === 'fossil') {
    if (!obj.used.includes(leader.id)) {
      obj.used.push(leader.id);
      res = { stop: true, kind: 'fossil', exp: obj.exp, card: obj.card };
      gainExp(leader, obj.exp);
    }
  } else if (obj.t === 'spring') {
    if (!obj.used.includes(leader.id)) {
      obj.used.push(leader.id);
      leader[obj.stat] += SPRING_BONUS;
      res = { stop: true, kind: 'spring', stat: obj.stat, n: SPRING_BONUS };
    }
  } else if (obj.t === 'current' || obj.t === 'whirlpool') {
    const to = obj.t === 'current' ? obj.to : objectById(obj.pair);
    if (to && passable(to.x, to.y) && !neutralAt(to.x, to.y) && !leaderAt(to.x, to.y)) {
      const from = { x: leader.x, y: leader.y };
      leader.x = to.x; leader.y = to.y;
      leader.plan = null;
      reveal(to.x, to.y, leaderSight(leader));
      res = { stop: true, kind: obj.t, from, to: { x: to.x, y: to.y } };
      GameEvents.emit('moved', { leader, from, jump: true });
    }
  }
  GameEvents.emit('visited', { leader, obj, res });
  return res;
}

// experience; each new level gives +1 to a stat (a skill choice comes with the battle session)
function gainExp(leader, n) {
  leader.exp += n;
  while (leader.level < LEADER_EXP.length && leader.exp >= LEADER_EXP[leader.level]) levelUp(leader);
}
function levelUp(leader) {
  leader.level++;
  const stat = Rng.pick(['att', 'def', 'ins']);
  leader[stat]++;
  GameEvents.emit('levelUp', { leader, stat });
  return stat;
}

// the next Leader (the tool button H): selects it and returns it
function nextLeader() {
  G.sel = (G.sel + 1) % G.leaders.length;
  return selLeader();
}
