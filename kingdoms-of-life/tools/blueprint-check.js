#!/usr/bin/env node
'use strict';

// Kingdoms of Life — checks the molecule blueprints and their assembly (spec/molecules.md, sim/blueprints.js) through
// the same functions the assembly screen (ui/assembly.js) calls:
//   - every blueprint, in the Basic and the Advanced mode: from an empty placement, by a second tap on each piece of the
//     tray (asmFill; in the Advanced mode each atom is put on the place whose bonds equal its valence, as the player
//     does), and again by tapping each place until it holds the right piece (asmCycle); the finished placement holds
//     exactly the atoms of the formula;
//   - every wrong piece on every place is refused with an explanation that has a Russian text, and is counted wrong;
//   - the ready part (session 10a, asmReady / asmStart) in both modes, for the first assembly of the game and a later
//     one: only big molecules (ASM_READY_MIN atom places) start with one, the ready places hold the right pieces and
//     never all of them, the Advanced mode never has more ready than the Basic one, "all" fills only the places left
//     and the rest is finished by the tray (in the Advanced mode by bonds: still one answer); day 1's glucose leaves
//     at most 2 kinds of pieces and at most 10 places — 1 + 2 taps with "all", 1 + 4 with the double tap;
//   - session 11c, chapter 2 (spec/chapter2.md › 7.5): a whole block marked `ready` comes placed in both modes, first
//     and later (and only such a block); a chapter 2 blueprint has at most ASM_MAX_SLOTS_CH2 places, and fewer than that
//     left to fill from its start;
//   - session 14c, chapter 5 (spec/chapter5.md › 7, 14c): sucrose, melanin, collagen and chlorophyll have at most
//     ASM_MAX_SLOTS_CH2 places in both modes, first and later, their atoms not crowded; sucrose (glucose C1–O–fructose
//     C2) is told apart from trehalose (glucose C1–O–glucose C1), the same formula C12H22O11 with another join;
//   - assemble() pays exactly the cost, refuses an unfinished placement, a blueprint not found (with where to find it)
//     and missing atoms (with the way to them), emits `assembled`;
//   - artifact molecules: on the Leader or in the store, equip / unequip, never two of the same on a Leader, at most
//     MOLECULE_SLOTS, leaderBonus / leaderStat, the extra sight of Vitamin A.
// Exit 1 on the first broken rule of each kind (all listed). Run: node kingdoms-of-life/tools/blueprint-check.js

const load = require('./sim-load');
const ctx = load();

const out = ctx.run(`(() => {
  const errors = [], MODES = ['basic', 'advanced'];
  const err = (s) => { if (errors.length < 40) errors.push(s); };
  const ru = (r) => { if (!r.why || !TEXT_RU[r.why]) err('no Russian text for the refusal: ' + JSON.stringify(r.why)); };
  const same = (a, b) => { const k = new Set([...Object.keys(a), ...Object.keys(b)]); for (const x of k) if ((a[x] || 0) !== (b[x] || 0)) return false; return true; };
  let tried = 0, joinsSeen = '';

  newGame({ kingdom: 'arthropods', difficulty: 'medium', seed: 1 });
  for (const id in MOLECULES) {
    const L = bpLayout(id), need = formulaAtoms(MOLECULES[id].formula);
    for (const mode of MODES) {
      // 1. the second tap on each piece of the tray
      let placed = asmEmpty(id);
      let st = asmState(id, placed, mode);
      if (st.done || st.correct || st.filled) err(id + ' ' + mode + ': an empty placement is not empty');
      for (const p of L.pieces) {
        const f = asmFill(id, placed, p.piece, mode);
        if (mode === 'advanced' && p.kind === 'atom') {
          if (f.ok) err(id + ' advanced: a second tap on ' + p.piece + ' fills its places');
          ru(f);
          // the player reads the bonds of each place and picks the atom with that valence (session 12c: and its size —
          // a big place for S and Ca of chapter 3, beside O)
          L.slots.forEach((s, i) => {
            if (s.kind !== 'atom' || s.bonds !== ATOMS[p.piece].valence || !!s.big !== asmBig(id, p.piece)) return;
            const fit = L.pieces.filter((q) => q.kind === 'atom' && ATOMS[q.piece].valence === s.bonds && asmBig(id, q.piece) === !!s.big);
            if (fit.length !== 1) err(id + ': ' + fit.length + ' atoms make ' + s.bonds + ' bonds');
            placed[i] = p.piece;
          });
          continue;
        }
        // session 13c: an ion (salt's Na⁺ and Cl⁻): in the Advanced mode the player reads each corner's charge
        if (mode === 'advanced' && p.kind === 'ion') {
          if (f.ok) err(id + ' advanced: a second tap on ' + p.piece + ' fills its places');
          ru(f);
          L.slots.forEach((s, i) => { if (s.kind === 'ion' && ATOMS[s.piece].ion === ATOMS[p.piece].ion) placed[i] = p.piece; });
          continue;
        }
        if (!f.ok) { err(id + ' ' + mode + ': a second tap on ' + p.piece + ' is refused: ' + f.why); continue; }
        if (f.slots.length !== p.n) err(id + ' ' + mode + ': ' + p.piece + ' fills ' + f.slots.length + ' places, the tray says ' + p.n);
        for (const i of f.slots) placed[i] = p.piece;
      }
      st = asmState(id, placed, mode);
      if (!st.done) err(id + ' ' + mode + ': not finished by the tray (' + st.correct + ' of ' + st.total + ')');
      if (!same(st.atoms, need)) err(id + ' ' + mode + ': the atoms placed ' + JSON.stringify(st.atoms) + ' are not ' + MOLECULES[id].formula);
      if (JSON.stringify(placed) !== JSON.stringify(asmSolve(id))) err(id + ' ' + mode + ': the tray placement differs from asmSolve');

      // 2. tapping each place until it holds the right piece
      placed = asmEmpty(id);
      L.slots.forEach((s, i) => {
        let p = null, n = 0;
        do { p = asmCycle(id, i, p); n++; } while (p !== null && !placeCheck(id, i, p, mode).ok && n < 20);
        if (p === null || n >= 20) { err(id + ' ' + mode + ': tapping place ' + i + ' never gives ' + s.piece); return; }
        placed[i] = p;
        // tapping on after the last piece of its kind empties the place again
        let q = p, k = 0;
        while (q !== null && k < 20) { q = asmCycle(id, i, q); k++; }
        if (q !== null) err(id + ': tapping place ' + i + ' never empties it');
      });
      if (!asmState(id, placed, mode).done) err(id + ' ' + mode + ': not finished by tapping the places');

      // 3. every wrong piece on every place
      L.slots.forEach((s, i) => {
        for (const p of L.pieces) {
          tried++;
          const r = placeCheck(id, i, p.piece, mode);
          if (p.piece === s.piece) { if (!r.ok) err(id + ' ' + mode + ': the right piece ' + p.piece + ' is refused on place ' + i); continue; }
          if (r.ok) { err(id + ' ' + mode + ': ' + p.piece + ' fits the place of ' + s.piece + ' (' + i + ')'); continue; }
          ru(r);
          if (p.kind !== s.kind && !r.kind) err(id + ': ' + p.piece + ' on a ' + s.kind + ' place is not marked as another kind');
          const wrong = asmSolve(id); wrong[i] = p.piece;
          const w = asmState(id, wrong, mode);
          if (w.done || !w.wrong.includes(i)) err(id + ' ' + mode + ': ' + p.piece + ' on place ' + i + ' is not counted wrong');
        }
        // a piece the molecule does not have at all
        for (const a of ['C', 'N', 'O', 'P', 'S']) {
          if (L.pieces.some((p) => p.piece === a) || s.kind !== 'atom') continue;
          const r = placeCheck(id, i, a, mode);
          if (r.ok && ATOMS[a].valence !== s.bonds) err(id + ' ' + mode + ': ' + a + ' fits place ' + i);
          if (!r.ok) ru(r);
        }
      });
      if (asmSlotCount(id) > asmMaxSlots(id)) err(id + ': ' + asmSlotCount(id) + ' places, more than ' + asmMaxSlots(id));

      // 4. the ready part, first and later
      const open = L.slots.filter((s) => s.kind !== 'block').length;
      for (const first of [true, false]) {
        const K = id + ' ' + mode + (first ? ' first' : ' later');
        const ready = asmReady(id, mode, first), start = asmStart(id, mode, first), lv = asmReadyLevel(id, mode, first);
        if ((lv === 'none') !== !ready.length) err(K + ': level ' + lv + ' with ' + ready.length + ' ready places');
        const given = L.slots.map((s, i) => (s.ready ? i : -1)).filter((i) => i >= 0);
        if (open < ASM_READY_MIN && ready.some((i) => !L.slots[i].ready)) err(K + ': a small molecule (' + open + ' places) comes with ' + ready.length + ' ready');
        if (ready.length >= L.slots.length) err(K + ': every place is ready');
        if (ready.some((i) => L.slots[i].kind === 'block' && !L.slots[i].ready)) err(K + ': a whole block comes ready');
        if (given.some((i) => !ready.includes(i))) err(K + ': a ready block does not come placed');
        if (MOLECULES[id].chapter >= 2) {
          const left = L.slots.filter((s, i) => s.kind !== 'h' && !ready.includes(i)).length;
          if (!left || left > ASM_MAX_SLOTS_CH2) err(K + ': ' + left + ' places to fill (1 to ' + ASM_MAX_SLOTS_CH2 + ')');
        }
        if (mode === 'advanced' && ready.length > asmReady(id, 'basic', first).length) err(K + ': more ready in Advanced than in Basic');
        st = asmState(id, start, mode);
        if (st.correct !== ready.length || st.filled !== ready.length || st.done) err(K + ': the start holds ' + st.correct + ' right of ' + ready.length + ' ready');
        placed = start.slice();
        for (const p of L.pieces) {
          const left = st.left[p.piece] || 0;
          if (mode === 'advanced' && p.kind === 'atom') {
            const fits = (q, s) => ATOMS[q].valence === s.bonds && asmBig(id, q) === !!s.big;
            L.slots.forEach((s, i) => { if (s.kind === 'atom' && placed[i] === null && L.pieces.filter((q) => q.kind === 'atom' && fits(q.piece, s)).length === 1 && fits(p.piece, s)) placed[i] = p.piece; });
            continue;
          }
          if (mode === 'advanced' && p.kind === 'ion') {
            L.slots.forEach((s, i) => { if (s.kind === 'ion' && placed[i] === null && ATOMS[s.piece].ion === ATOMS[p.piece].ion) placed[i] = p.piece; });
            continue;
          }
          const f = asmFill(id, placed, p.piece, mode);
          if (!f.ok) { err(K + ': "all" on ' + p.piece + ' is refused'); continue; }
          if (f.slots.length !== left) err(K + ': "all" on ' + p.piece + ' fills ' + f.slots.length + ', ' + left + ' are left');
          if (f.slots.some((i) => ready.includes(i))) err(K + ': "all" fills a ready place');
          for (const i of f.slots) placed[i] = p.piece;
        }
        if (!asmState(id, placed, mode).done) err(K + ': not finished from the ready part');
      }
    }
  }
  // session 13c: starch, cellulose and trehalose are all glucose + glucose; they are told apart by where the O joins
  // the rings (its bonds, not the formula): starch C1–O–C4, trehalose C1–O–C1. A ring's carbons are counted round from
  // the ring O (C1 is the carbon next to it that holds no CH₂OH)
  {
    const joins = (id) => {
      const m = MOLECULES[id], li = m.blocks.findIndex((b) => b.open && b.model.atoms.length === 1 && b.model.atoms[0][0] === 'O');
      return m.links.filter((k) => k[0] === li || k[2] === li).map((k) => {
        const [bi, ai] = k[0] === li ? [k[2], k[3]] : [k[0], k[1]], A = m.blocks[bi].model;
        const nb = (i) => A.bonds.filter((b) => b[0] === i || b[1] === i).map((b) => (b[0] === i ? b[1] : b[0]));
        const ringO = A.atoms.findIndex((a, i) => a[0] === 'O' && nb(i).filter((j) => A.atoms[j][0] === 'C').length === 2);
        // walk the ring from the O: C1 is the neighbour of the ring O whose other carbons are only ring carbons
        const cs = nb(ringO).filter((j) => A.atoms[j][0] === 'C');
        const c1 = cs.find((c) => nb(c).filter((j) => A.atoms[j][0] === 'C').length === 1);
        let prev = ringO, cur = c1, n = 1;
        while (cur !== ai && n < 7) { const nx = nb(cur).find((j) => j !== prev && A.atoms[j][0] === 'C' && nb(j).some((q) => q !== cur && A.atoms[q][0] !== 'H')); prev = cur; cur = nx; n++; }
        return 'C' + n;
      }).sort().join('-O-');
    };
    const s = joins('starch'), t = joins('trehalose');
    if (s !== 'C1-O-C4') err('starch: its rings join ' + s + ', not C1-O-C4');
    if (t !== 'C1-O-C1') err('trehalose: its rings join ' + t + ', not C1-O-C1');
    if (s === t) err('starch and trehalose join their rings the same way');
    joinsSeen = 'starch ' + s + ', trehalose ' + t;
  }
  // day 1: the first glucose in the Basic mode is short
  {
    const st = asmState('glucose', asmStart('glucose', 'basic', true), 'basic');
    const kinds = Object.keys(st.left).length, places = st.total - st.correct;
    if (kinds > 2 || places > 10) err('the first glucose leaves ' + places + ' places of ' + kinds + ' kinds (at most 10 of 2)');
  }

  // ── assembling and paying ──
  const events = [];
  GameEvents.on('assembled', (e) => events.push(e.mol));
  const lead = G.leaders[0];
  for (const id in MOLECULES) {
    const m = MOLECULES[id];
    G.bp.known = G.bp.known.filter((k) => k !== id);
    const r0 = canAssemble(id);
    if (r0.ok || r0.lock !== 'find' || !r0.way) err(id + ': assembled without its blueprint'); else { ru(r0); ru(r0.way); }
    G.bp.known.push(id);
    for (const a in G.stock) G.stock[a] = 0;
    const r1 = canAssemble(id);
    if (Object.keys(m.cost).length) {
      if (r1.ok) err(id + ': assembled with an empty stock');
      else { ru(r1); if (!r1.missing || !r1.way) err(id + ': the refusal for short atoms has no missing / way'); }
    } else if (!r1.ok) err(id + ': free, but refused: ' + r1.why);
    for (const a in G.stock) G.stock[a] = 500;
    const half = asmSolve(id); half[0] = null;
    const r2 = assemble(id, half, lead);
    if (r2.ok) err(id + ': assembled unfinished'); else ru(r2);
    const before = Object.assign({}, G.stock);
    const r3 = assemble(id, asmSolve(id), lead);
    if (!r3.ok) { err(id + ': not assembled: ' + r3.why); continue; }
    for (const a in G.stock) if (before[a] - G.stock[a] !== Math.ceil((m.cost[a] || 0) - 1e-9)) err(id + ': paid ' + (before[a] - G.stock[a]) + ' ' + a + ', costs ' + (m.cost[a] || 0));
    if (!G.bp.assembled.includes(id)) err(id + ': not in G.bp.assembled');
    if (m.kind === 'building') {
      const again = canAssemble(id);
      if (again.ok || !again.done) err(id + ': a building molecule assembled twice'); else ru(again);
    }
    if (m.kind === 'artifact' && (r3.to !== 'leader' && lead.mol.length < MOLECULE_SLOTS)) err(id + ': not put on the Leader with a free slot');
  }
  if (events.length !== Object.keys(MOLECULES).length) err('assembled events: ' + events.length);

  // ── artifacts on the Leaders ──
  const arts = Object.keys(MOLECULES).filter((id) => MOLECULES[id].kind === 'artifact');
  if (lead.mol.length !== MOLECULE_SLOTS) err('the Leader carries ' + lead.mol.length + ' molecules after all were assembled');
  const stored = arts.filter((id) => !lead.mol.includes(id));
  for (const id of stored) if (G.bp.store[id] !== 1) err(id + ': not in the store');
  // only one Leader: each artifact once, so no more
  const one = canAssemble(arts[0]);
  if (one.ok || !one.done) err('a second ' + arts[0] + ' with one Leader'); else ru(one);
  const full = canEquip(lead, stored[0]);
  if (full.ok || !full.full) err('a fifth molecule on the Leader'); else ru(full);
  const dup = canEquip(lead, lead.mol[0]);
  if (dup.ok) err('two of the same on a Leader'); else ru(dup);
  const notArt = canEquip(lead, 'glucose');
  if (notArt.ok) err('glucose on a Leader'); else ru(notArt);
  const taken = lead.mol[0];
  if (!unequip(lead, taken).ok || lead.mol.includes(taken) || G.bp.store[taken] !== 1) err('unequip ' + taken);
  const no = unequip(lead, taken); if (no.ok) err('unequip twice'); else ru(no);
  const none = canEquip(lead, 'peroxide');
  if (!lead.mol.includes('peroxide') && !G.bp.store.peroxide && none.ok) err('equip from an empty store');
  if (!equip(lead, stored[0]).ok || G.bp.store[stored[0]]) err('equip ' + stored[0]);

  // the bonuses: a second Leader gets chosen molecules
  G.leaders.push(newLeader(lead.x, lead.y, []));
  const l2 = G.leaders[1];
  const want = { chitin: 'def', creatine: 'att', vitaminA: 'sight', atp: 'ins' };
  for (const id in want) {
    if (!G.bp.store[id]) { const holder = G.leaders[0]; if (holder.mol.includes(id)) unequip(holder, id); }
    const r = equip(l2, id);
    if (!r.ok) err('equip ' + id + ' on the second Leader: ' + r.why);
  }
  if (leaderBonus(l2, 'def') !== 2) err('leaderBonus def ' + leaderBonus(l2, 'def'));
  if (leaderBonus(l2, 'att') !== 2) err('leaderBonus att ' + leaderBonus(l2, 'att'));
  if (leaderBonus(l2, 'ins') !== 1 || leaderBonus(l2, 'instinctSugar') !== -1) err('leaderBonus of ATP');
  if (leaderBonus(l2, 'speed') !== 0) err('leaderBonus of nothing is not 0');
  if (leaderBonus(l2, 'body') !== null || leaderBonus(l2, 'firstRoundAcid') !== null) err('a flag bonus with no molecule is not null');
  if (leaderSight(l2) !== LEADER_SIGHT + 2) err('Vitamin A does not add sight');
  if (leaderStat(l2, 'att') !== (l2.att || 0) + 2) err('leaderStat att');
  unequip(l2, 'creatine');
  for (const id of ['ammonia', 'formicAcid']) {
    if (l2.mol.includes(id)) continue;
    if (!G.bp.store[id]) for (const l of G.leaders) if (l !== l2 && l.mol.includes(id)) unequip(l, id);
    if (l2.mol.length >= MOLECULE_SLOTS) unequip(l2, l2.mol.find((k) => k !== 'vitaminA'));
    equip(l2, id);
  }
  if (leaderBonus(l2, 'body') !== 'alkaline') err('leaderBonus body ' + leaderBonus(l2, 'body'));
  if (leaderBonus(l2, 'firstRoundAcid') !== true) err('leaderBonus firstRoundAcid ' + leaderBonus(l2, 'firstRoundAcid'));
  // the molecules are kept: none lost, none made from nothing
  for (const id of arts) if (artifactCount(id) !== 1) err(id + ': ' + artifactCount(id) + ' in the kingdom, assembled once');

  // session 13c: every blueprint of chapter 4 has at most ASM_MAX_SLOTS_CH2 places, the salt's are ions
  const ch4 = Object.keys(MOLECULES).filter((id) => MOLECULES[id].chapter === 4).map((id) => id + ' ' + asmSlotCount(id));
  if (!bpLayout('salt').slots.every((s) => s.kind === 'ion')) err('salt: its places are not all ions');
  // session 13f: the atoms of a chapter 4 model do not crowd (vitamin D's C–D rings were hard to read): every two atoms
  // of all its parts at least CROWD apart (bond lengths; H–H, H and another, two heavy atoms)
  const CROWD = { HH: 0.5, H: 0.58, X: 0.75 };
  let crowd = 9;
  for (const id of Object.keys(MOLECULES).filter((k) => MOLECULES[k].chapter === 4)) {
    const m = MOLECULES[id], all = [];
    for (const b of m.blocks || [{ at: [0, 0], model: m.model }]) for (const [el, x, y] of b.model.atoms) all.push([el, x + b.at[0], y + b.at[1]]);
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
      const d = Math.hypot(all[i][1] - all[j][1], all[i][2] - all[j][2]), hs = (all[i][0] === 'H') + (all[j][0] === 'H');
      const lim = hs === 2 ? CROWD.HH : hs === 1 ? CROWD.H : CROWD.X;
      if (id === 'vitaminD') crowd = Math.min(crowd, d);
      if (d < lim) err(id + ': atoms ' + i + ' (' + all[i][0] + ') and ' + j + ' (' + all[j][0] + ') only ' + d.toFixed(2) + ' apart (at least ' + lim + ')');
    }
  }
  joinsSeen += '; vitamin D atoms at least ' + crowd.toFixed(2) + ' apart';
  // session 14c: chapter 5's blueprints (sucrose, melanin, collagen; chlorophyll comes back) — at most ASM_MAX_SLOTS_CH2
  // places in both modes, first and later, and their atoms apart like chapter 4's
  const ch5 = Object.keys(MOLECULES).filter((id) => MOLECULES[id].chapter === 5).concat(['chlorophyll']);
  const ch5Places = [];
  for (const id of ch5) {
    const L = bpLayout(id);
    for (const mode of MODES) for (const first of [true, false]) {
      const ready = asmReady(id, mode, first), left = L.slots.filter((s, i) => s.kind !== 'h' && !ready.includes(i)).length;
      if (!left || left > ASM_MAX_SLOTS_CH2) err('chapter 5: ' + id + ' ' + mode + ': ' + left + ' places (1 to ' + ASM_MAX_SLOTS_CH2 + ')');
      if (mode === 'basic' && first) ch5Places.push(id + ' ' + left);
    }
    if (id === 'chlorophyll') continue;
    const m = MOLECULES[id], all = [];
    for (const b of m.blocks || [{ at: [0, 0], model: m.model }]) for (const [el, x, y] of b.model.atoms) all.push([el, x + b.at[0], y + b.at[1]]);
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
      const d = Math.hypot(all[i][1] - all[j][1], all[i][2] - all[j][2]), hs = (all[i][0] === 'H') + (all[j][0] === 'H');
      const lim = hs === 2 ? CROWD.HH : hs === 1 ? CROWD.H : CROWD.X;
      if (d < lim) err(id + ': atoms ' + i + ' (' + all[i][0] + ') and ' + j + ' (' + all[j][0] + ') only ' + d.toFixed(2) + ' apart (at least ' + lim + ')');
    }
  }
  // sucrose and trehalose have the same formula, C12H22O11: they are told apart by their join — trehalose glucose C1–O–C1,
  // sucrose glucose C1–O–fructose C2 (the fructose's ring carbon next to its ring O that carries the CH₂OH and no H)
  {
    const m = MOLECULES.sucrose;
    if (m.formula !== MOLECULES.trehalose.formula) err('sucrose and trehalose: not the same formula');
    const atomAt = (bi, ai) => m.blocks[bi].model.atoms[ai];
    // every bond of the whole molecule as [blockAtomKey, blockAtomKey]
    const key = (bi, ai) => bi + ':' + ai, bonds = [];
    m.blocks.forEach((b, bi) => b.model.bonds.forEach(([p, q]) => bonds.push([key(bi, p), key(bi, q)])));
    for (const [a, ai, b, bj] of m.links) bonds.push([key(a, ai), key(b, bj)]);
    const el = (k) => { const [bi, ai] = k.split(':').map(Number); return atomAt(bi, ai)[0]; };
    const nb = (k) => bonds.filter((x) => x.includes(k)).map((x) => (x[0] === k ? x[1] : x[0]));
    const li = m.blocks.findIndex((b) => b.open);
    const linkO = m.blocks[li].model.atoms.map((a, i) => key(li, i)).find((k) => el(k) === 'O' && nb(k).filter((x) => el(x) === 'C').length === 2 && nb(k).every((x) => !x.startsWith(li + ':')) && nb(k).some((x) => x.startsWith('0:')));
    const sides = linkO ? nb(linkO) : [];
    const gl = sides.find((k) => k.startsWith('0:')), fr = sides.find((k) => !k.startsWith('0:'));
    // the glucose side: C1 is the ring carbon next to the ring O whose other carbons are ring carbons only (no CH₂OH)
    const glOK = gl && nb(gl).some((x) => el(x) === 'O' && x.startsWith('0:') && nb(x).filter((y) => el(y) === 'C').length === 2) && nb(gl).filter((x) => el(x) === 'H').length === 1;
    const ch2oh = (c) => el(c) === 'C' && nb(c).filter((x) => el(x) === 'H').length === 2 && nb(c).some((x) => el(x) === 'O');
    const frOK = fr && nb(fr).filter((x) => el(x) === 'H').length === 0 && nb(fr).some((x) => el(x) === 'O' && x !== linkO && nb(x).filter((y) => el(y) === 'C').length === 2) && nb(fr).some(ch2oh);
    const s = glOK && frOK ? 'glucose C1-O-fructose C2' : 'unknown';
    if (s !== 'glucose C1-O-fructose C2') err('sucrose: its rings join ' + s + ', not glucose C1-O-fructose C2');
    joinsSeen += ', sucrose ' + s + ' (the same formula as trehalose, another join)';
  }
  joinsSeen += '; chapter 5 places (Basic, first): ' + ch5Places.join(', ');
  // session 16d: chapter 6's blueprints (glycerol, fat, taurine) — at most ASM_MAX_SLOTS_CH2 places in both modes, first
  // and later; each comes with a ready part (the owner's rule), placed from the start; their atoms apart; the bonuses:
  // glycerol forgives 🧊 (and ❄, which 🧊 includes), fat sets warmFree and +1 Health of warm creatures, taurine is the
  // Master's reward of chapter 6
  const ch6 = Object.keys(MOLECULES).filter((id) => MOLECULES[id].chapter === 6);
  const ch6Places = [];
  if (ch6.join() !== 'glycerol,fat,taurine') err('chapter 6 blueprints: ' + ch6.join());
  for (const id of ch6) {
    const L = bpLayout(id);
    if (!L.slots.some((s) => s.ready)) err('chapter 6: ' + id + ' has no ready part');
    for (const mode of MODES) for (const first of [true, false]) {
      const ready = asmReady(id, mode, first), left = L.slots.filter((s, i) => s.kind !== 'h' && !ready.includes(i)).length;
      if (!left || left > ASM_MAX_SLOTS_CH2) err('chapter 6: ' + id + ' ' + mode + ': ' + left + ' places (1 to ' + ASM_MAX_SLOTS_CH2 + ')');
      if (!L.slots.every((s, i) => !s.ready || ready.includes(i))) err('chapter 6: ' + id + ' ' + mode + ': its ready part does not come placed');
      if (mode === 'basic' && first) ch6Places.push(id + ' ' + left + ' of ' + L.slots.filter((s) => s.kind !== 'h').length);
    }
    const m = MOLECULES[id], all = [];
    for (const b of m.blocks) for (const [el, x, y] of b.model.atoms) all.push([el, x + b.at[0], y + b.at[1]]);
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
      const d = Math.hypot(all[i][1] - all[j][1], all[i][2] - all[j][2]), hs = (all[i][0] === 'H') + (all[j][0] === 'H');
      const lim = hs === 2 ? CROWD.HH : hs === 1 ? CROWD.H : CROWD.X;
      if (d < lim) err(id + ': atoms ' + i + ' (' + all[i][0] + ') and ' + j + ' (' + all[j][0] + ') only ' + d.toFixed(2) + ' apart (at least ' + lim + ')');
    }
  }
  {
    const l = { mol: ['glycerol'] }, tol = leaderTolerates(l);
    if (!(tol.includes('severeCold') && tol.includes('cold'))) err('glycerol: the Leader tolerates ' + tol.join(', ') + ', not 🧊 and ❄');
    const f = { mol: ['fat'] };
    if (!leaderBonus(f, 'warmFree') || leaderBonus(f, 'warmHp') !== 1) err('fat: no warmFree or +1 Health');
    if (MOLECULES.fat.blocks.filter((b) => b.id === 'chain').length !== 3 || bpLayout('fat').pieces.find((p) => p.piece === 'chain').n !== 3) err('fat: not three chains in one piece of the tray');
    newGame({ kingdom: 'warm', difficulty: 'medium', chapter: 6, seed: 2 });
    if (bossMolecule() !== 'taurine') err('chapter 6: the Master gives ' + bossMolecule() + ', not taurine');
    newGame({ kingdom: 'arthropods', difficulty: 'medium', seed: 1 });
  }
  joinsSeen += '; chapter 6 places (Basic, first): ' + ch6Places.join(', ') + ' (each with its ready part)';
  return { errors, tried, mols: Object.keys(MOLECULES).length, joinsSeen, ch4 };
})()`);

if (out.errors.length) {
  console.log('blueprint-check: FAILED');
  for (const e of out.errors) console.log('  - ' + e);
  process.exit(1);
}
console.log('blueprint-check: ok — ' + out.mols + ' blueprints assembled in both modes (tray, tapping the places, from the ready part), ' + out.tried + ' pieces tried on places, paying, artifacts and bonuses; ' + out.joinsSeen);
