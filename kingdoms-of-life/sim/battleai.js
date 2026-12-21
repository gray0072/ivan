'use strict';

// Kingdoms of Life — how the neutrals fight, and the player's side in the auto battle and the quick battle
// (spec/battle.md › Neutral behaviour). A short list of rules in order, the first that fits is done; simple,
// predictable, and it sees only what the player sees (the forecast's average, never the coming dice):
//   0. The Master of the Era lunges across the field when it is ready (every LUNGE_EVERY rounds).
//   1. A shooter with no enemy next to it shoots the stack where it does the most damage measured in creatures' price.
//   2. If it can reach an enemy, it attacks the one where "damage in price − retaliation in price" is largest (from the
//      hex next to it with the fewest other enemies around; neutrals choose a camouflaged stack last).
//   3. Otherwise it swims towards the nearest enemy; a stack that reaches nobody this round waits once while enemies are
//      still to act (they may come closer); a creature that cannot move defends.
// No instincts. Ties go to the first in a fixed order, so the same battle is played the same way. No DOM, no G.
// Used by sim/battle.js (bAuto: neutrals, auto battle, quick battle, estimates) and tools/battle-check.js.

// the worth of a strike in creatures' price: what it kills (the average of the forecast, a wound counts as its share)
// minus what the retaliation kills of the attacker
function strikeWorth(B, s, t, opts = {}) {
  const f = strikeForecast(B, s, t, opts);
  const hit = Math.min(t.n, ((f.dmg.min + f.dmg.max) / 2) / t.hp) * t.price * (hasTrait(s, 'doubleStrike') ? 2 : 1);
  const back = f.ret ? Math.min(s.n, ((f.ret.min + f.ret.max) / 2) / s.hp) * s.price : 0;
  return hit - back;
}

function chooseAction(B, s) {
  const enemies = B.stacks.filter((e) => e.n > 0 && e.side !== s.side);
  if (!enemies.length) return { t: 'defend' };
  const last = (e) => (s.side === 'n' && hasTrait(e, 'camouflage') ? -1e6 : 0);
  const bestOf = (list, score) => { let best = null, bv = -Infinity; for (const x of list) { const v = score(x); if (v > bv + 1e-9) { bv = v; best = x; } } return best; };

  // 0. the lunge of the Master of the Era
  if (canLunge(B, s)) {
    const t = bestOf(enemies, (e) => strikeWorth(B, s, e, { lunge: true }) + last(e));
    return { t: 'lunge', target: t.id };
  }
  // 1. a shooter with no enemy next to it
  if (s.shots > 0 && !enemyNear(B, s)) {
    const targets = enemies.filter((e) => canShoot(B, s, e));
    if (targets.length) return { t: 'shoot', target: bestOf(targets, (e) => strikeWorth(B, s, e, { shot: true }) + last(e)).id };
  }
  // 2. attack an enemy it can reach
  const reach = reachOf(B, s);
  let best = null, bv = -Infinity;
  for (const e of enemies) {
    const hexes = attackHexes(B, s, e, reach);
    if (!hexes.length) continue;
    const v = strikeWorth(B, s, e) + last(e);
    if (v <= bv + 1e-9) continue;
    // the hex to strike from: the fewest other enemies around it, then the shortest swim
    const from = bestOf(hexes, (i) => {
      const h = hexOf(i);
      const around = hexAround(h.c, h.r).filter((n) => { const o = stackAt(B, n.c, n.r); return o && o.side !== s.side && o !== e; }).length;
      return -around * 100 - (i === hexIdx(s.c, s.r) ? 0 : reach.dist[i]);
    });
    bv = v; best = { t: 'attack', target: e.id, from };
  }
  if (best) return best;
  // 3. swim towards the nearest enemy, or wait for it, or defend
  if (speedOf(B, s) === 0) return { t: 'defend' };
  const enemyToAct = B.queue.some((id) => { const o = stackById(B, id); return o && o.side !== s.side && o.n > 0 && !o.acted; });
  if (!s.waited && enemyToAct) return { t: 'wait' };
  const D = distToEnemies(B, s);
  const here = hexIdx(s.c, s.r);
  let to = -1, tv = D[here] >= 0 ? D[here] : Infinity, tn = nearestDist(s, enemies, s);
  for (let i = 0; i < reach.dist.length; i++) {
    if (!(reach.dist[i] > 0)) continue;
    const d = D[i] >= 0 ? D[i] : Infinity, h = hexOf(i), n = nearestDist(h, enemies, s);
    if (d < tv || (d === tv && n < tn)) { to = i; tv = d; tn = n; }
  }
  return to >= 0 ? { t: 'move', to } : { t: 'defend' };
}

// the steps from every hex to the nearest hex next to an enemy of s, around obstacles and other stacks (−1: no way)
function distToEnemies(B, s) {
  const N = BATTLE_W * BATTLE_H, D = new Array(N).fill(-1), q = [];
  const passable = (c, r) => hexIn(c, r) && !isObstacle(B, c, r) && (!stackAt(B, c, r) || stackAt(B, c, r) === s);
  for (const e of B.stacks) {
    if (e.n <= 0 || e.side === s.side) continue;
    for (const h of hexAround(e.c, e.r)) {
      const i = hexIdx(h.c, h.r);
      if (D[i] < 0 && (passable(h.c, h.r) || hasTrait(s, 'jet'))) { D[i] = 0; q.push(i); }
    }
  }
  while (q.length) {
    const i = q.shift(), { c, r } = hexOf(i);
    for (const h of hexAround(c, r)) {
      const j = hexIdx(h.c, h.r);
      if (D[j] >= 0 || !(passable(h.c, h.r) || hasTrait(s, 'jet'))) continue;
      D[j] = D[i] + 1; q.push(j);
    }
  }
  return D;
}
function nearestDist(h, enemies) { return Math.min(...enemies.map((e) => hexDist(h, e))); }
