'use strict';

// Kingdoms of Life — the Leader's instincts in battle (spec/battle.md › The Leader's instincts, data/kingdoms.js
// INSTINCTS): behaviour, not magic. Each kingdom has three, opening at Leader levels 1, 3 and 6; one a round, on any
// turn of the player's side; each costs Sugar from the store (the energy of muscles comes from cellular respiration;
// ATP makes it cheaper: leaderBonus 'instinctSugar'); its strength grows with the Leader's Instinct. Using one does not
// end the stack's turn. canInstinct refuses with the figure and the way out (docs/game-ui.md rule 4). Targets: 'own'
// (a stack of the player's), 'hex' (a hex of the field), 'enemy' (an enemy stack: session 16d's Pack Hunt), none (Silt
// Cloud; 'all': Alarm Call). The auto battle never uses them.
// No DOM. Used by sim/battle.js (bAct), ui/battle.js and tools/battle-check.js.

// the instincts of the Leader's kingdom → [{ id, ins, open }]
function instinctsOf(B) {
  const k = B.lead && KINGDOMS[B.lead.kingdom];
  return k ? k.instincts.map((id) => ({ id, ins: INSTINCTS[id], open: B.lead.level >= INSTINCTS[id].level })) : [];
}
// its price in Sugar (ATP takes one off; never below 1)
function instinctCost(B, id) { return Math.max(1, INSTINCTS[id].sugar + ((B.lead && B.lead.insSugar) || 0)); }

// the stacks or hexes an instinct can be used on now (ids of stacks; hex indices for 'hex'; [] when it needs none)
function instinctTargets(B, id) {
  const I = INSTINCTS[id], mine = B.stacks.filter((s) => s.side === 'p' && s.n > 0);
  if (I.target === 'hex') {
    const out = [];
    for (let i = 0; i < BATTLE_W * BATTLE_H; i++) { const h = hexOf(i); if (!isObstacle(B, h.c, h.r)) out.push(i); }
    return out;
  }
  // session 16d, Pack Hunt: an enemy stack
  if (I.target === 'enemy') return B.stacks.filter((s) => s.side !== 'p' && s.n > 0).map((s) => s.id);
  if (I.target !== 'own') return [];
  if (I.tiers) return mine.filter((s) => I.tiers.includes(s.tier)).map((s) => s.id);
  if (I.actNow) return mine.filter((s) => !s.acted && s.id !== B.active).map((s) => s.id);
  if (I.heal) return mine.filter((s) => s.hurt > 0 || s.n < s.n0).map((s) => s.id);
  // session 12b, Seed Rain: a stack with a free hex next to it
  if (I.sprout) return mine.filter((s) => hexAround(s.c, s.r).some((h) => hexFree(B, h.c, h.r))).map((s) => s.id);
  // session 13b, Boom: a stack with an enemy within its range
  if (I.range) return mine.filter((s) => B.stacks.some((e) => e.side !== 'p' && e.n > 0 && hexDist(e, s) <= I.range)).map((s) => s.id);
  return mine.map((s) => s.id);
}

// can the Leader use this instinct now → { ok, cost } or a refusal { why, params, missing, go }
function canInstinct(B, id) {
  const I = INSTINCTS[id];
  if (!I || !B.lead || !KINGDOMS[B.lead.kingdom].instincts.includes(id)) return { ok: false, why: 'Your Leader does not know this instinct.' };
  const active = stackById(B, B.active);
  if (B.over || !active || active.side !== 'p') return { ok: false, why: 'Wait for the turn of your side.' };
  if (B.lead.level < I.level) return { ok: false, why: 'Opens at Leader level {n} (now {m}).', params: { n: I.level, m: B.lead.level } };
  if (B.insRound === B.round) return { ok: false, why: 'One instinct a round: the next one in round {n}.', params: { n: B.round + 1 } };
  const cost = instinctCost(B, id), have = G ? G.stock.sugar : 0;
  if (have < cost) return { ok: false, why: 'Needs {n} Sugar, you have {m}. The Algae Garden in the capital makes Sugar.', params: { n: cost, m: have },
    missing: { sugar: cost - have }, go: { kind: 'build', key: 'garden' } };
  // the Sugar the Algae Garden needs stays (sim/colony.js sugarFloor, session 8b)
  const f = G && typeof floorRefusal === 'function' ? floorRefusal(cost) : null;
  if (f) return { ok: false, why: f.why, params: f.params, missing: f.missing, go: f.go };
  if (I.target === 'enemyShooters' && !B.stacks.some((s) => s.side === 'n' && s.n > 0 && s.shots > 0)) return { ok: false, why: 'The enemy has no shooters: the silt cloud would change nothing.' };
  if ((I.target === 'own' || I.target === 'hex' || I.target === 'enemy') && !instinctTargets(B, id).length) {
    if (I.range) return { ok: false, why: 'No enemy within {n} hexes of your stacks.', params: { n: I.range } };
    return { ok: false, why: I.tiers ? 'No stack of level 1–2 in your army.' : I.heal ? 'Nobody is wounded.' : I.sprout ? 'No free hex next to your stacks.' : 'No stack can do it now.' };
  }
  return { ok: true, cost };
}

// uses an instinct: target — a stack id ('own') or a hex index ('hex'); to — the hex of Jet Dash → { ok } or a refusal
function useInstinct(B, id, target, to) {
  const can = canInstinct(B, id);
  if (!can.ok) return can;
  const I = INSTINCTS[id], ins = B.lead.ins || 0;
  let t = null;
  if (I.target === 'own') {
    if (!instinctTargets(B, id).includes(target)) return { ok: false, why: 'Pick one of your stacks for this instinct.' };
    t = stackById(B, target);
  }
  if (I.target === 'enemy') {
    if (!instinctTargets(B, id).includes(target)) return { ok: false, why: 'Pick an enemy stack for this instinct.' };
    t = stackById(B, target);
  }
  if (I.target === 'hex' && !instinctTargets(B, id).includes(target)) return { ok: false, why: 'Pick a hex of the field.' };
  if (I.teleport) {
    const h = to === undefined ? null : hexOf(to);
    if (!h || !hexFree(B, h.c, h.r)) return { ok: false, why: 'Pick a free hex for the stack.' };
  }
  // pay and mark the round
  if (G) G.stock.sugar -= can.cost;
  B.insRound = B.round;
  B.insUsed.push(id);
  const note = { id, by: B.lead.id, target, n: 0 };
  if (I.defPct) t.shield = I.defPct;
  else if (I.heal) note.n = healStack(t, I.heal + I.healPerIns * ins);
  else if (I.actNow) {
    // the stack acts right now; the one whose turn it was acts after it
    const cur = B.active;
    B.queue = B.queue.filter((q) => q !== t.id);
    B.waitQ = B.waitQ.filter((q) => q !== t.id);
    B.queue.unshift(cur);
    stackById(B, cur).acted = false;
    startTurn(B, t);
  } else if (I.shotMult) B.silt = B.round + I.rounds - 1;
  else if (I.extraTurn) {
    if (t.acted) { t.acted = false; B.queue.unshift(t.id); } else t.again = true;
  } else if (I.teleport) {
    const h = hexOf(to), from = hexIdx(t.c, t.r);
    t.c = h.c; t.r = h.r; t.moved = true;
    bEmit(B, 'battleMove', { id: t.id, from, path: [to], jump: true });
  } else if (I.growPct) {
    const add = Math.max(1, Math.round(t.n * I.growPct / 100));
    t.n += add; t.n0 += add; note.n = add;
  } else if (I.immune) t.cyst = true;
  else if (I.sprout) {
    // session 12b, Seed Rain: a new stack sprouts on the first free hex next to the target; it acts from the next round
    // and stays where it sprouted after the battle (`spawnOf`: not part of the army, not counted in its losses)
    const h = hexAround(t.c, t.r).find((x) => hexFree(B, x.c, x.r)), n = I.n + I.nPerIns * ins;
    const k = battleStack({ u: I.sprout, v: null, n }, 'p', 'ps' + B.stacks.length, B.lead, B.cond, null);
    k.c = h.c; k.r = h.r; k.spawnOf = t.id; k.acted = true;
    B.stacks.push(k);
    note.n = n; note.sprout = k.id;
    bEmit(B, 'battleNote', { id: k.id, what: 'sprout', n });
  }
  // session 13b, the Reptiles: Bask warms the stack until the end of its next turn (sim/battle.js bAct ends it); Tail
  // Drop makes the next strike on it this round miss (sim/battle.js strikeOnce); Boom: −attDown Attack for `rounds`
  // rounds on every enemy within `range` hexes (sim/combat.js attDefFactor; sim/battle.js beginRound ends it)
  else if (I.bask) t.bask = 1;
  else if (I.dodge) t.tail = B.round;
  else if (I.range) {
    for (const e of B.stacks) if (e.side !== 'p' && e.n > 0 && hexDist(e, t) <= I.range) {
      e.boomTo = B.round + I.rounds - 1; note.n++;
      bEmit(B, 'battleNote', { id: e.id, what: 'boom', n: I.attDown });
    }
  }
  // session 16d, the Mammals: Huddle (+Defence to the stack and every own stack next to it until each one's next turn,
  // sim/battle.js startTurn ends it), Pack Hunt (−Defence on an enemy stack to the end of the round), Alarm Call (+Attack
  // and +Speed to every own stack this round; sim/battle.js beginRound ends both; sim/combat.js attackOf, defenceOf, speedOf)
  else if (I.huddle) {
    const group = [t].concat(hexAround(t.c, t.r).map((h) => stackAt(B, h.c, h.r)).filter((o) => o && o.side === 'p'));
    for (const o of group) { o.huddle = I.huddle; bEmit(B, 'battleNote', { id: o.id, what: 'huddle', n: I.huddle }); }
    note.n = group.length;
  }
  else if (I.defDown) { t.packTo = B.round; bEmit(B, 'battleNote', { id: t.id, what: 'packHunt', n: I.defDown }); }
  else if (I.alarm) {
    for (const o of B.stacks) if (o.side === 'p' && o.n > 0) { o.alarmTo = B.round; note.n++; }
  }
  else if (I.radius) {
    const c = hexOf(target), hexes = [c].concat(hexAround(c.c, c.r));
    const flat = I.dmg + I.dmgPerIns * ins;
    for (const h of hexes) {
      const e = stackAt(B, h.c, h.r);
      if (e && e.side === 'n') strikeOnce(B, { id: 'leader', side: 'p', body: 'acidic', traits: [], link: null, att: 0, attDown: 0, n: 1 }, e, 'burst', { flat, acid: true });
    }
  }
  if (!B.silent) GameEvents.emit('battleInstinct', note);
  return { ok: true, cost: can.cost };
}
