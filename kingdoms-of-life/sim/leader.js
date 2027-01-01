'use strict';

// Kingdoms of Life — a Leader on the map (spec/adventure.md › Leader, › Map objects): the planned path, moving step by
// step, the stops, visiting objects, experience and levels. A Leader's plan is its target tile (leader.plan); each step
// re-finds the path, so a change on the way (a revealed neutral) is taken into account. A move stops when the plan is
// reached, the day's points run out, a step ends in a neutral's zone, something new comes into view near the way (revealStops: a hunter, a
// neutral whose zone touches the rest of the path, an object on it), or an object did something (a source captured, a blueprint picked up, Marine Snow gathered, a fossil
// studied, a spring drunk, a current or whirlpool carried it, session 11b: the Lookout tree climbed; session 8a: a Sunken Carcass or a Tide Pool waits for the
// choice on its card, a creature dwelling is captured; session 14d: a drift raft carried it, or refused). No DOM: emits `moved`, `visited`, `captured`,
// `blueprint`, `levelUp`, `dwellingTaken`. Used by game.js (the step animation), ui/ and the tools.

// sets the Leader's target (null clears it); returns the path to it or null. meet (session 15a): the player's map path
// (sim/path.js findPath's `meet`: to another Leader's side, none from beside the target), kept on the plan
function planPath(leader, tx, ty, meet) {
  const p = findPath(leader, tx, ty, false, meet);
  leader.plan = p ? (meet ? { x: tx, y: ty, meet: true } : { x: tx, y: ty }) : null;
  return p;
}
function currentPath(leader) { return leader.plan ? findPath(leader, leader.plan.x, leader.plan.y, false, leader.plan.meet) : null; }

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
  // notes 2 · map: a pick-up object in another wild group's zone is taken in peace (sim/map.js pickupObject, fightZone);
  // marked before the visit, which takes Marine Snow off the tile
  leader.calm = pickupObject(obj) ? { x: s.x, y: s.y } : null;
  if (obj) { res = visit(leader, obj); if (res.stop) stop = true; }
  // session 13c: salt's `seaDrink` — a step next to the water is a drink (sim/water.js)
  if (!res && typeof trySeaDrink === 'function') { const d = trySeaDrink(leader); if (d) res = { stop: false, kind: 'seaDrink', days: d.days }; }
  if (zoneAt(leader.x, leader.y)) stop = true;
  // something new came into view that matters for this walk (session 9a: not every far object — a child walking 4
  // tiles stopped 3 times): an active hunter anywhere in sight, a neutral whose zone touches the rest of the path (or
  // the target), an object on the rest of the path
  // (session 14h: `seen` is what came into view, so the map can say why the walk stopped)
  let seen = null;
  if (!stop && fresh.length && (seen = revealStops(leader, fresh))) stop = true;
  if (stop && leader.plan && leader.x === leader.plan.x && leader.y === leader.plan.y) leader.plan = null;
  if (leader.plan && !currentPath(leader)) leader.plan = null;
  return { ok: true, stop, res, seen: seen || null };
}

// ── the door of a site or a dwelling (the owner's note of 2026-12-26) ──
// A Leader the player sends to a free settlement site or a creature dwelling stops beside it and the card opens there: it
// steps onto the tile only once the settlement is founded or creatures are hired (settle and hireAt with `door`), so a
// card closed because Sugar was short never leaves it standing on the tile. Only the map's walk (game.js) and the cards ask;
// moveStep itself still walks in (the bot, the tools).
// The step in → { x, y, cost } when `obj` is such a place next to the Leader and the step can be made today, else null: not
// when a guard stands or another wild group's zone covers the tile (stepping in is a battle), nor with too few move points
function doorStep(leader, obj) {
  if (!obj || (obj.t !== 'site' && obj.t !== 'dwelling') || (obj.t === 'site' && colonyAt(obj.x, obj.y))) return null;
  if (Math.max(Math.abs(leader.x - obj.x), Math.abs(leader.y - obj.y)) !== 1 || zoneAt(obj.x, obj.y)) return null;
  const p = findPath(leader, obj.x, obj.y), s = p && p.steps.length === 1 ? p.steps[0] : null;
  return s && s.today && s.x === obj.x && s.y === obj.y && leader.mp + 1e-9 >= s.cost ? s : null;
}
// the Leader is on the place or at its door
function atPlace(leader, obj) { return (leader.x === obj.x && leader.y === obj.y) || !!doorStep(leader, obj); }
// steps in from the door (nothing when it stands there already)
function stepIn(leader, obj) {
  const s = doorStep(leader, obj);
  if (!s) return;
  const from = { x: leader.x, y: leader.y };
  leader.x = s.x; leader.y = s.y;
  leader.mp = Math.max(0, leader.mp - s.cost);
  leader.plan = null;
  G.stats.steps = (G.stats.steps || 0) + 1;
  reveal(s.x, s.y, leaderSight(leader));
  GameEvents.emit('moved', { leader, from });
}
// a dwelling not yet the player's is taken from its door: that costs nothing and its creatures start to grow
function visitDoor(leader, obj) { return obj.t === 'dwelling' && obj.owner !== 'player' ? visit(leader, obj) : null; }

// does a newly seen tile matter for the rest of the walk → what came into view ({ n } a wild group or a hunter, { obj }
// an object on the rest of the path) when the Leader should stop and look, else null
function revealStops(leader, fresh) {
  const rest = currentPath(leader), steps = rest ? rest.steps : [];
  const near = (x, y, d) => steps.some((st) => Math.abs(st.x - x) <= d && Math.abs(st.y - y) <= d) || (leader.plan && Math.abs(leader.plan.x - x) <= d && Math.abs(leader.plan.y - y) <= d);
  for (const i of fresh) {
    const x = i % G.map.w, y = (i - x) / G.map.w, n = neutralAt(x, y);
    if (n) { if ((n.hunter && n.active && !n.guards) || near(x, y, 2)) return { n }; continue; }
    if (objectAt(x, y) && near(x, y, 0)) return { obj: objectAt(x, y) };
  }
  return null;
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
  } else if (obj.t === 'snow' || obj.t === 'humus' || obj.t === 'charcoal') {
    // session 11c: Humus, the Marine Snow of the land, is gathered the same way (`humus` says which);
    // session 11d: on land a pile near a Prototaxites in a land colony's garrison gives more (`humusDouble`, sim/traits.js)
    // (session 12c: Charcoal after a fire week is gathered the same way; the white-rot fungus doubles Humus and Charcoal)
    const k = (typeof humusMult === 'function' ? humusMult(obj.x, obj.y) : 1) * (typeof rotMult === 'function' ? rotMult(obj) : 1);
    const gain = { C: (obj.C || 0) * k, N: (obj.N || 0) * k };
    for (const k in gain) G.stock[k] += gain[k];
    G.objects.splice(G.objects.indexOf(obj), 1);
    G.stats.snow = (G.stats.snow || 0) + 1;
    res = { stop: true, kind: 'snow', gain, mult: k };
    if (obj.t === 'humus') res.humus = true;
    if (obj.t === 'charcoal') res.charcoal = true;
    if (typeof rotMult === 'function' && rotMult(obj) > 1) res.rot = true;
  } else if (obj.t === 'fossil') {
    if (!obj.used.includes(leader.id)) {
      obj.used.push(leader.id);
      res = { stop: true, kind: 'fossil', exp: obj.exp || 0, card: obj.card };   // (notes 2 · map: never undefined)
      gainExp(leader, res.exp);
      // session 10d: a fossil new to the kingdom uncovers its piece of the fossil map (sim/fossils.js)
      const piece = fossilStudied(obj);
      if (piece) res.piece = piece;
    }
  } else if (obj.t === 'spring') {
    if (!obj.used.includes(leader.id)) {
      obj.used.push(leader.id);
      leader[obj.stat] += SPRING_BONUS;
      res = { stop: true, kind: 'spring', stat: obj.stat, n: SPRING_BONUS };
    }
  } else if (obj.t === 'carcass') {
    // session 8a: the choice (atoms or experience) is made on its card (sim/objects.js takeCarcass)
    res = { stop: true, kind: 'carcass', choice: true };
  } else if (obj.t === 'tidepool') {
    // session 8a: the choice (+Attack or +Defence) is made on its card (sim/objects.js train), once per Leader
    if (!obj.used.includes(leader.id)) res = { stop: true, kind: 'tidepool', choice: true };
  } else if (obj.t === 'dwelling') {
    // session 8a: standing on it captures it (its guard is beaten first: sim/path.js); hiring is on its card
    if (obj.owner !== 'player') {
      obj.owner = 'player';
      G.stats.captured = (G.stats.captured || 0) + 1;
      res = { stop: true, kind: 'dwelling', captured: true };
      GameEvents.emit('dwellingTaken', { obj, leader });
    } else res = { stop: true, kind: 'dwelling' };
  } else if (obj.t === 'bed') {
    // session 10d: the fossil bed marked by the fossil map: digging is on its card (sim/fossils.js dig)
    res = { stop: true, kind: 'bed', choice: !obj.dug };
  } else if (obj.t === 'lookout') {
    // session 11b: the Lookout tree — the Leader climbs it and sees LOOKOUT_SIGHT tiles around (every visit)
    const fresh = reveal(obj.x, obj.y, LOOKOUT_SIGHT);
    res = { stop: true, kind: 'lookout', n: fresh.length };
  } else if (obj.t === 'waterhole') {
    // session 13c: a drink (sim/water.js) — no ☀ penalty for WATERHOLE_DAYS days, once per Leader per week
    const d = drink(leader, 'waterhole');
    res = d ? { stop: true, kind: 'waterhole', days: d.days } : { stop: true, kind: 'waterhole', again: true, left: drinkLeft(leader) };
  } else if (obj.t === 'site') {
    // a free settlement site: the walk ends here when it was the target; the screen offers to found a settlement
    if (!colonyAt(obj.x, obj.y)) res = { stop: false, kind: 'site' };
  } else if (obj.t === 'raft') {
    // session 14d: a drift raft (spec/chapter5.md › 9.3) — chapter 1's whirlpool pair on land, once a week
    const r = raftDrift(leader);
    res = r.ok ? { stop: true, kind: 'raft', from: r.from, to: r.to } : { stop: true, kind: 'raft', refused: r };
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

// session 14d: a drift raft (spec/chapter5.md › 9.3, HMM3's boat and whirlpool). The Leader on a raft drifts with its
// army to the paired raft on the far coast; the drift takes the rest of the day (no move points left) and is open once
// per Leader per week (l.raftWeek, the waterhole's pattern). → { ok: true, to } or a refusal with one way out
function canRaft(l) {
  const obj = objectAt(l.x, l.y), to = obj && obj.t === 'raft' ? objectById(obj.pair) : null;
  if (!to) return refuse('Stand on a drift raft first.');
  if (l.raftWeek === weekOf(G.day)) return refuse('{name} drifted on a raft this week already: the next drift in week {n}.', { name: l.name, n: weekOf(G.day) + 1 }, { go: { kind: 'endDay' }, again: true });
  if (!l.army.some((s) => s.n > 0)) return refuse('Your Leader has no army: hire creatures in the capital.', {}, { go: { kind: 'colony', id: 'capital' } });
  const bad = notBreathing(l.army, to.x, to.y);
  if (bad.length) return refuse('{units} cannot live on the far coast: the raft carries only land animals.', { units: bad.map((s) => s.u) }, { go: { kind: 'leader', id: l.id } });
  const other = leaderAt(to.x, to.y);
  if (other && other !== l) return refuse('{name} stands on the far raft: move that Leader off it first.', { name: other.name }, { go: { kind: 'pick', l: other.id, name: other.name } });
  if (neutralAt(to.x, to.y)) return refuse('Wild animals stand on the far raft.');
  return { ok: true, to };
}
function raftDrift(l) {
  const r = canRaft(l);
  if (!r.ok) return r;
  const from = { x: l.x, y: l.y };
  l.x = r.to.x; l.y = r.to.y;
  l.plan = null; l.mp = 0;
  l.raftWeek = weekOf(G.day);
  G.stats.rafts = (G.stats.rafts || 0) + 1;
  reveal(l.x, l.y, leaderSight(l));
  GameEvents.emit('moved', { leader: l, from, jump: true });
  return { ok: true, from, to: { x: l.x, y: l.y } };
}

// experience; each new level gives +1 to a stat and a choice of two skills (leader.picks, chosen with pickSkill)
function gainExp(leader, n) {
  leader.exp += n;
  while (leader.level < LEADER_EXP.length && leader.exp >= LEADER_EXP[leader.level]) levelUp(leader);
}
function levelUp(leader) {
  leader.level++;
  const stat = Rng.pick(['att', 'def', 'ins']);
  leader[stat]++;
  const pick = skillChoices(leader);
  if (pick.length) (leader.picks = leader.picks || []).push(pick);
  GameEvents.emit('levelUp', { leader, stat, pick });
  return stat;
}

// two skills to choose from at a new level (spec/adventure.md › Skills): the next level of one already taken and a
// new one (two new ones at first; what is left when most are at their top level)
function skillChoices(l) {
  const queued = (l.picks || []).flat();
  const lvl = (k) => (l.skills[k] || 0) + queued.filter((q) => q === k).length;
  const up = Object.keys(SKILLS).filter((k) => l.skills[k] && lvl(k) < SKILLS[k].levels.length);
  const fresh = Object.keys(SKILLS).filter((k) => !l.skills[k] && lvl(k) < SKILLS[k].levels.length);
  const out = [];
  if (up.length) out.push(Rng.pick(up));
  while (out.length < 2) {
    const left = fresh.filter((k) => !out.includes(k));
    const more = left.length ? left : up.filter((k) => !out.includes(k));
    if (!more.length) break;
    out.push(Rng.pick(more));
  }
  return out;
}
// takes one of the skills offered at the oldest level not yet chosen → { ok } or a refusal
function pickSkill(l, k) {
  const pick = (l.picks || [])[0];
  if (!pick || !pick.includes(k)) return { ok: false, why: 'This skill is not offered now.' };
  l.picks.shift();
  l.skills[k] = (l.skills[k] || 0) + 1;
  GameEvents.emit('skill', { leader: l, skill: k, level: l.skills[k] });
  return { ok: true, level: l.skills[k] };
}

// the next Leader (the tool button H): selects it and returns it
function nextLeader() {
  G.sel = (G.sel + 1) % G.leaders.length;
  return selLeader();
}
