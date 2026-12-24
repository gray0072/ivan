'use strict';

// Kingdoms of Life — the numbers of a battle (spec/battle.md › Damage, › Acids, bases and limestone, › Food chain): the
// battle stack built from an army's stack (its unit, its combat variant, the Leader's Attack and Defence with its
// molecules and skills, the biome it may not tolerate), the battle's own seeded randomness, and the damage of a strike
//   damage = creatures × random(min…max) × (1 + 0.05 × (Attack − Defence), within × 0.3 … × 3) × pH × food chain × …
// with the list of the multipliers that applied and why (the forecast shows them: the learning moment). Whole
// creatures die; the rest of the damage wounds the top one (`hurt`). No DOM, no G: everything is in the battle object
// B (sim/battle.js), so the same code runs a real battle, a quick one and the estimates. Used by sim/battle.js,
// sim/battleai.js, sim/instincts.js, ui/battle.js and tools/battle-check.js.

// ── the battle's randomness: mulberry32 on B.rng (one integer, saved with the battle) ──
function bRand(B) {
  const a = (B.rng >>> 0) + 0x6D2B79F5 >>> 0;
  B.rng = a;
  let t = a;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function bInt(B, a, b) { return a + Math.floor(bRand(B) * (b - a + 1)); }

// the level of a Leader's skill → its number (SKILLS[k].levels), 0 when not taken
function skillValue(l, k) { const n = (l && l.skills && l.skills[k]) || 0; return n ? SKILLS[k].levels[n - 1] : 0; }

// what a Leader brings into a battle, frozen at its start (B.lead): stats with molecules and skills, the flags
function leaderBattle(l) {
  if (!l) return null;
  return {
    id: l.id, name: l.name, level: l.level, kingdom: G ? G.kingdom : null,
    att: leaderStat(l, 'att') + skillValue(l, 'anatomy'), def: leaderStat(l, 'def') + skillValue(l, 'immunity'),
    ins: leaderStat(l, 'ins') + skillValue(l, 'instinct'),
    body: leaderBonus(l, 'body'), acid1: !!leaderBonus(l, 'firstRoundAcid'), speed1: leaderBonus(l, 'firstRoundSpeed'),
    revive: leaderBonus(l, 'revive'), insSugar: leaderBonus(l, 'instinctSugar'),
    // session 11c: the conditions its molecules forgive (haem ◌, urea ☀) and ozone's Defence on land
    tol: leaderTolerates(l), landDef: leaderBonus(l, 'landDef'),
    // session 14c: melanin's Defence in water ("dark on top, hard to see from above")
    waterDef: leaderBonus(l, 'waterDef'),
    // session 16d: fat's blubber (+Health for each warm creature of the army)
    warmHp: leaderBonus(l, 'warmHp')
  };
}

// a battle stack from an army's stack: side 'p' (the player) or 'n' (the neutrals); cond — the battle biome's conditions
function battleStack(st, side, id, lead, cond, src) {
  const u = UNITS[st.u];
  const ad = st.v === 'combat' && u.variants ? ADAPTATIONS[u.variants.combat] : null;
  let att = u.att, def = u.def, speed = u.speed, body = u.body;
  const traits = u.traits.slice();
  if (ad) {
    def += ad.def || 0; speed += ad.speed || 0;
    if (ad.body) body = ad.body;
    if (ad.reflect && !traits.includes('spines')) traits.push('spines');
    if (ad.attDown && !traits.includes('venom')) traits.push('venom');
    if (ad.hidden && !traits.includes('camouflage')) traits.push('camouflage');
  }
  if (lead) { att += lead.att; def += lead.def; if (lead.body) body = lead.body; }
  const forgive = (lead && lead.tol) || [];
  const notol = !canLive(st, cond && cond.filter((c) => (!CONDITIONS[c] || !CONDITIONS[c].realm) && !forgive.includes(c)));
  if (notol) { speed += NOTOL_SPEED; def += NOTOL_DEF; }
  if (lead && lead.landDef && cond && cond.includes('land')) def += lead.landDef;
  if (lead && lead.waterDef && cond && cond.includes('water')) def += lead.waterDef;
  if (u.speed > 0) speed = Math.max(1, speed); else speed = 0;
  // session 16c: a warm stack of the player that found no Sugar last night is hungry (sim/climate.js feedWarm)
  const hungry = side === 'p' && !!st.hungry;
  if (hungry) att = Math.max(0, att - HUNGRY_ATT);
  const out = {
    id, side, u: st.u, v: st.v || null, n: st.n, n0: st.n, hurt: st.hurt || 0, c: 0, r: 0, src,
    hp: u.hp + (u.warm && lead && lead.warmHp ? lead.warmHp : 0), att, def: Math.max(0, def), dmg: u.dmg.slice(), speed, shots: u.shots || 0, body, link: u.link, tier: u.tier,
    kingdom: stackKingdom(u, side, lead), traits, notol, price: u.cost.protein + u.cost.sugar,
    retal: 1, acted: false, waited: false, defend: 0, shield: 0, attDown: 0, cyst: false
    // (session 13b, the Reptiles' instincts, set only when used: bask, tail — the round of a Tail Drop —, boomTo — the
    // last round of a Boom's −Attack)
  };
  if (hungry) out.hungry = true;
  return out;
}

// the kingdom a stack fights as: a wild one with `kin` (session 10f: foraminifera, radiolarians) is the player's own
// when the player's kingdom is its kin (a Leader's or, in a garrison, the game's) — Division and the virus work on it
function stackKingdom(u, side, lead) {
  if (!u.kin || side !== 'p') return u.kingdom;
  const k = lead && lead.kingdom ? lead.kingdom : (typeof G !== 'undefined' && G ? G.kingdom : null);
  return k === u.kin ? u.kin : u.kingdom;
}

// ── session 16d: the Mammals' Together (spec/chapter6.md › 9.4) ──
// a stack of a kingdom whose battle rule is Together (KINGDOMS[k].battleRule; a kin stack in the army fights as the
// kingdom's own, stackKingdom) gets TOGETHER_STEP Attack and Defence for each own stack on a hex next to it, at most
// TOGETHER_MAX (`pack`, the wolves: PACK_EXTRA more) → { n: friends beside it, bonus, max }
function hasTogether(s) { const k = KINGDOMS[s.kingdom]; return !!(k && k.battleRule === 'together'); }
function friendsBeside(B, s) {
  if (s.c === undefined) return 0;
  return hexAround(s.c, s.r).filter((h) => { const o = stackAt(B, h.c, h.r); return o && o !== s && o.side === s.side; }).length;
}
function togetherOf(B, s) {
  if (!B || !B.stacks || !s.traits || s.n <= 0 || !hasTogether(s)) return { n: 0, bonus: 0, max: 0 };
  const n = friendsBeside(B, s), max = TOGETHER_MAX + (hasTrait(s, 'pack') ? PACK_EXTRA : 0);
  return { n, bonus: Math.min(max, n * TOGETHER_STEP), max };
}
// `crowd` (the emperor penguin): + CROWD_DEF Defence with an own stack next to it
function crowdOf(B, t) { return B && B.stacks && t.traits && hasTrait(t, 'crowd') && friendsBeside(B, t) > 0 ? CROWD_DEF : 0; }

const alive = (s) => s.n > 0;
// the stack's Health now and at the start of the battle
function stackHealth(s) { return Math.max(0, s.n * s.hp - s.hurt); }
function stackHealth0(s) { return s.n0 * s.hp; }
function hasTrait(s, t) { return s.traits.includes(t); }
// the stack's Speed now (Adrenaline: + in the first round)
function speedOf(B, s) {
  let sp = s.speed > 0 && B.round === 1 && s.side === 'p' && B.lead ? s.speed + (B.lead.speed1 || 0) : s.speed;
  // session 12d, `sail` (Dimetrodon, Edaphosaurus; either side): warmed by the morning sun, faster in the first round
  if (sp > 0 && B.round === 1 && hasTrait(s, 'sail')) sp += SAIL_SPEED;
  // session 13b, Bask: warmed by the sun until the end of its next turn
  if (sp > 0 && s.bask) sp += INSTINCTS.bask.speed;
  // session 16d: `swift` on open land (the Steppe, the Savanna, the Prairie); Alarm Call this round
  if (sp > 0 && hasTrait(s, 'swift') && SWIFT_BIOMES.includes(B.biome)) sp += SWIFT_SPEED;
  if (sp > 0 && s.alarmTo) sp += INSTINCTS.alarmCall.speed;
  return sp > 0 && B.web && webbed(B, s) ? Math.max(1, sp - WEB_SLOW) : sp;
}
// session 11d, `web` (the root fungus): is an enemy of s with threads next to it (B.web: a battle that has one)
function webbed(B, s) {
  return hexAround(s.c, s.r).some((h) => { const o = stackAt(B, h.c, h.r); return o && o.side !== s.side && hasTrait(o, 'web'); });
}

// is the attacker's strike acidic: its body, Formic acid in the first round, an acid instinct
function acidStrike(B, a, opts) {
  return !!(opts && opts.acid) || (a && a.body === 'acidic') || (a && a.side === 'p' && B.round === 1 && B.lead && B.lead.acid1);
}

// the multipliers of a strike → [{ k, why, x }] (k: 'ph' | 'food' | 'chitin' | 'near' | 'silt' | 'virus' | 'eat' | 'crush' (session 11d, with params);
// damage() adds 'cyst' × 0 for a target in a cyst)
function hitMults(B, a, t, opts = {}) {
  const out = [];
  const acid = acidStrike(B, a, opts), aBody = opts.acid ? 'acidic' : a.body;
  if (acid && t.body === 'limestone') out.push({ k: 'ph', why: 'acid dissolves limestone', x: PH_MULT });
  else if (acid && t.body === 'alkaline') out.push({ k: 'ph', why: 'a base neutralises the acid', x: PH_NEUTRAL_MULT });
  else if (aBody === 'alkaline' && t.body === 'acidic') out.push({ k: 'ph', why: 'a base neutralises the acid', x: PH_MULT });
  if (a && B.food && typeof a.link === 'number' && typeof t.link === 'number' && a.link === t.link + 1) out.push({ k: 'food', why: 'a predator and its prey', x: FOOD_CHAIN_MULT });
  if (opts.shot) {
    const tk = KINGDOMS[t.kingdom];
    if (tk && tk.trait && tk.trait.shotDamage) out.push({ k: 'chitin', why: 'chitin armour stops shots', x: tk.trait.shotDamage });
    // (session 16d: `echo`, the bats: it hears its prey, so an enemy next to it does not spoil its dives)
    if (a && enemyNear(B, a) && !hasTrait(a, 'echo')) out.push({ k: 'near', why: 'an enemy is next to the shooter', x: SHOOT_NEAR_MULT });
    if (a && a.side === 'n' && B.silt >= B.round) out.push({ k: 'silt', why: 'the silt cloud hides the target', x: INSTINCTS.siltCloud.shotMult });
  }
  if (a && hasTrait(a, 'antiMicro') && t.kingdom === 'micro') out.push({ k: 'virus', why: 'a virus attacks cells', x: ANTI_MICRO_MULT });
  if (a && hasTrait(a, 'eatWhole') && stackHealth(t) < stackHealth0(t) / 2) out.push({ k: 'eat', why: 'it swallows weak prey whole', x: EAT_WHOLE_MULT });
  // session 11d, `crush` (Dunkleosteus): jaws of bone blades go through CRUSH_DEF of the target's Defence — counted as
  // the factor it adds, so the forecast names it like any other reason
  // session 16d, `ambush` (the Great Smilodon): its first strike of a battle goes through all Defence (then no crush)
  const ambush = a && !opts.flat && hasTrait(a, 'ambush') && !a.ambushed && defenceOf(t, B) > 0;
  if (ambush) {
    const x = attDefFactor(a, t, defenceOf(t, B), B) / attDefFactor(a, t, 0, B);
    if (x > 1.0001) out.push({ k: 'ambush', why: 'an ambush: its first strike goes through all Defence', x: Math.round(x * 1000) / 1000 });
  }
  if (a && !ambush && !opts.flat && hasTrait(a, 'crush') && t.def > 0) {
    const x = attDefFactor(a, t, CRUSH_DEF, B) / attDefFactor(a, t, 0, B);
    if (x > 1.0001) out.push({ k: 'crush', why: 'a crushing bite goes through {n} Defence', params: { n: CRUSH_DEF }, x: Math.round(x * 1000) / 1000 });
  }
  // session 16d, `raid` (army ants): + RAID_ATT Attack on a stack that has not moved in this battle (counted as its factor)
  if (a && !opts.flat && hasTrait(a, 'raid') && !t.moved) {
    const x = attDefFactor(a, t, 0, B, RAID_ATT) / attDefFactor(a, t, 0, B);
    if (x > 1.0001) out.push({ k: 'raid', why: 'a raid on a stack that has not moved: +{n} Attack', params: { n: RAID_ATT }, x: Math.round(x * 1000) / 1000 });
  }
  // session 16d, `thickHide` (the mammoth, Paraceratherium): the first strike on it in a battle does half damage
  if (hasTrait(t, 'thickHide') && !t.hideUsed) out.push({ k: 'hide', why: 'thick hide: the first strike on it does half damage', x: HIDE_MULT });
  return out;
}

// the Attack − Defence factor of a strike (ign: Defence points the strike goes through, `crush`); session 13b: Bask
// adds to the Attack, Boom takes from it
// adds to the Attack, Boom takes from it; session 16d: Alarm Call adds, and with the battle B (the neighbours) Together
function attackOf(a, B) {
  return a.att + (a.bask ? INSTINCTS.bask.att : 0) - (a.boomTo ? INSTINCTS.boom.attDown : 0) + (a.alarmTo ? INSTINCTS.alarmCall.att : 0) +
    (B ? togetherOf(B, a).bonus : 0);
}
// session 16d: the Defence of a stack now — Huddle adds, Pack Hunt takes, `nest` adds while it has not moved, and with
// the battle B (the neighbours) Together and `crowd`
function defenceOf(t, B) {
  return Math.max(0, t.def + (t.huddle || 0) - (t.packTo ? INSTINCTS.packHunt.defDown : 0) + (t.traits && hasTrait(t, 'nest') && !t.moved ? NEST_DEF : 0) +
    (B ? togetherOf(B, t).bonus + crowdOf(B, t) : 0));
}
// (addA: Attack points added for this strike — `raid`; B: the battle, for the bonuses of the neighbours)
function attDefFactor(a, t, ign = 0, B = null, addA = 0) {
  const A = Math.max(0, attackOf(a, B) + addA - a.attDown), D = Math.max(0, defenceOf(t, B) - ign) * (1 + (t.defend + t.shield) / 100);
  return clamp(1 + ATT_DEF_STEP * (A - D), ATT_DEF_MIN, ATT_DEF_MAX);
}

// how many of the target die from this much damage
function killsBy(t, dmg) {
  const left = Math.max(0, stackHealth(t) - dmg);
  return t.n - Math.ceil(left / t.hp - 1e-9);
}

// the forecast of a strike → { min, max, kills: [a, b], mult }. opts: { shot, acid, n (the attacker's count), flat
// (an instinct's damage instead of the creatures') }
function damage(B, a, t, opts = {}) {
  // a stack in a cyst takes no harm until its next turn (the Cyst instinct): the forecast says so
  if (t.cyst) return { min: 0, max: 0, kills: [0, 0], mult: [{ k: 'cyst', why: 'a cyst cannot be harmed', x: 0 }] };
  // session 13b, Tail Drop: the next strike on it this round misses
  if (t.tail && t.tail === B.round) return { min: 0, max: 0, kills: [0, 0], mult: [{ k: 'tail', why: 'it drops its tail: this strike misses', x: 0 }] };
  const mult = hitMults(B, a, t, opts);
  const m = mult.reduce((p, e) => p * e.x, 1);
  let min, max;
  if (opts.flat) { min = max = opts.flat * m; } else {
    const n = opts.n !== undefined ? opts.n : a.n, f = attDefFactor(a, t, 0, B) * m;
    min = n * a.dmg[0] * f; max = n * a.dmg[1] * f;
  }
  min = atLeast1(min); max = atLeast1(max);
  return { min, max, kills: [killsBy(t, min), killsBy(t, max)], mult };
}
// a damage never below 1 while there is anyone to strike
function atLeast1(v) { return Math.max(1, Math.round(v)); }

// the damage of a real strike: a roll for each creature (at most ROLL_SAMPLE rolls, scaled)
function rollDamage(B, a, t, opts = {}) {
  const mult = hitMults(B, a, t, opts);
  const m = mult.reduce((p, e) => p * e.x, 1);
  if (opts.flat) return { dmg: atLeast1(opts.flat * m), mult };
  const n = a.n, k = Math.min(n, ROLL_SAMPLE);
  let sum = 0;
  for (let i = 0; i < k; i++) sum += bInt(B, a.dmg[0], a.dmg[1]);
  return { dmg: atLeast1(sum * (n / k) * attDefFactor(a, t, 0, B) * m), mult };
}

// the damage lands: whole creatures die, the rest wounds the top one → the number killed
function applyDamage(t, dmg) {
  const left = Math.max(0, stackHealth(t) - dmg);
  const n = Math.ceil(left / t.hp - 1e-9);
  const killed = t.n - n;
  t.n = n;
  t.hurt = n ? n * t.hp - left : 0;
  return killed;
}

// heals a stack by this much Health; the dead come back up to its starting count → the number brought back
function healStack(t, hp, cap = t.n0) {
  const before = t.n;
  const total = Math.min(cap * t.hp, stackHealth(t) + hp);
  t.n = Math.ceil(total / t.hp - 1e-9);
  t.hurt = t.n * t.hp - total;
  return t.n - before;
}

// is an enemy of the stack next to it
function enemyNear(B, s) {
  return hexAround(s.c, s.r).some((h) => { const o = stackAt(B, h.c, h.r); return o && o.side !== s.side; });
}
function stackAt(B, c, r) { return B.stacks.find((s) => s.n > 0 && s.c === c && s.r === r) || null; }
function stackById(B, id) { return B.stacks.find((s) => s.id === id) || null; }

// can the target strike back at a melee strike of a
function canRetaliate(a, t, opts = {}) {
  return !opts.shot && !opts.lunge && t.n > 0 && t.retal > 0 && !t.cyst && !hasTrait(a, 'noRetaliation') && t.dmg[1] > 0;
}

// the whole forecast of a melee strike or a shot: the damage, and the retaliation for the survivors
//   → { dmg: { min, max, kills, mult }, ret: { min, max, kills } | null }
function strikeForecast(B, a, t, opts = {}) {
  const dmg = damage(B, a, t, opts);
  let ret = null;
  if (canRetaliate(a, t, opts) && dmg.kills[0] < t.n) {
    // the retaliation is weakest after the strongest strike, strongest after the weakest
    const lo = damage(B, t, a, { n: t.n - dmg.kills[1] }), hi = damage(B, t, a, { n: t.n - dmg.kills[0] });
    if (t.n - dmg.kills[1] <= 0) lo.min = 0;
    ret = { min: t.n - dmg.kills[1] > 0 ? lo.min : 0, max: hi.max, kills: [t.n - dmg.kills[1] > 0 ? killsBy(a, lo.min) : 0, killsBy(a, hi.max)] };
  }
  return { dmg, ret };
}
