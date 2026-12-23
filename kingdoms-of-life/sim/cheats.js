'use strict';

// Kingdoms of Life — the debug cheats (spec/tech.md › Cheats). game.js calls them on Shift + a key only in a page
// opened with ?cheats; from the console Cheats.* always work. Each marks the game as cheated (its stars and records do
// not count) and returns its banner: an English text, or { text, params } (shown through tr()). Shift+C brings the
// catastrophe now, Shift+A opens the whole atlas; the later chapters (Shift+2–6) answer that they are not in this
// version yet. Shift+V wins the battle going on. Shift+Y assembles every
// known blueprint for free (sim/blueprints.js grantMolecule: an artifact goes to the store).

const Cheats = {
  mark() { if (G) G.cheated = true; },
  // Shift+R: +100 C, +30 N, +10 P, +50 Sugar, +50 Protein, +20 DNA
  resources() {
    this.mark();
    const add = { C: 100, N: 30, P: 10, sugar: 50, protein: 50, dna: 20 };
    for (const k in add) G.stock[k] += add[k];
    return 'Cheat: +100 C, +30 N, +10 P, +50 Sugar, +50 Protein, +20 DNA';
  },
  // Shift+W: next week (the days to its start pass)
  nextWeek() {
    if (G.result) return 'The chapter is over';
    this.mark();
    const w = weekOf(G.day);
    while (weekOf(G.day) === w) endDay();
    return { text: 'Cheat: week {n}', params: { n: weekOf(G.day) } };
  },
  // Shift+M: reveal the whole map
  revealMap() {
    this.mark();
    G.map.seen.fill(1);
    GameEvents.emit('revealed', { tiles: [] });
    return 'Cheat: the whole map revealed';
  },
  // Shift+L: +1 Leader level
  levelUp() {
    this.mark();
    const l = selLeader();
    l.exp = Math.max(l.exp, LEADER_EXP[l.level] || l.exp);
    levelUp(l);
    return { text: 'Cheat: Leader level {n}', params: { n: l.level } };
  },
  // Shift+K: all blueprints of the chapter
  allBlueprints() {
    this.mark();
    for (const id of bookMolecules()) if (MOLECULES[id].where !== 'boss' && !G.bp.known.includes(id)) G.bp.known.push(id);
    G.objects = G.objects.filter((o) => o.t !== 'blueprint');
    return 'Cheat: all blueprints of the chapter';
  },
  // Shift+O: +2 % planet O₂
  oxygen() {
    this.mark();
    G.o2 += 2;
    return 'Cheat: +2 % planet O₂';
  },
  // Shift+Y: assemble every known blueprint at no cost (an artifact molecule goes to the store)
  assembleKnown() {
    this.mark();
    for (const id of G.bp.known) if (!G.bp.assembled.includes(id)) grantMolecule(id);
    return 'Cheat: every known blueprint assembled';
  },
  // Shift+B: build everything in the capital, each building at its top level (Nests get their week's growth)
  buildAll() {
    this.mark();
    const col = G.colonies.find((c) => c.capital) || G.colonies[0];
    for (const k in BUILDINGS) {
      const B = BUILDINGS[k];
      if (B.onlySettlement) continue;
      if (B.biome && biomeAt(col.x, col.y) !== B.biome) continue;   // (session 12c: the Peat Bog only in the Coal Swamp)
      const had = col.b[k] || 0;
      col.b[k] = typeof topLevel === 'function' ? topLevel(k) : B.levels.length;
      if (B.opens.mol && !G.bp.assembled.includes(B.opens.mol)) G.bp.assembled.push(B.opens.mol);
      if (B.opens.mol && !G.bp.known.includes(B.opens.mol)) G.bp.known.push(B.opens.mol);
      if (B.tier && !had) col.avail[B.tier] = (col.avail[B.tier] || 0) + nestGrowth(col, B.tier);
    }
    return 'Cheat: everything built in the capital';
  },
  // Shift+V: win the current battle (every neutral stack falls; the result is applied as a real victory)
  winBattle() {
    if (!G.battle) return 'No battle is going on';
    this.mark();
    for (const s of G.battle.stacks) if (s.side === 'n') { s.n = 0; s.hurt = 0; }
    G.battle.over = { won: true };
    G.battle.active = null;
    const res = endBattle();
    GameEvents.emit('battleCheat', { result: res });
    return 'Cheat: the battle is won';
  },
  // Shift+C: the catastrophe now (sim/chapter.js): the result follows. Session 11e: while a pulse before the end is
  // still to come (chapter 2), that pulse now
  catastrophe() {
    if (G.result) return 'The chapter is over';
    if (G.battle) return 'Finish the battle first';
    this.mark();
    const np = nextPulse();
    if (np && !np.last) { pulse(np.i + 1); return 'Cheat: the next pulse now'; }
    G.catDay = G.day;
    catastrophe();
    return 'Cheat: the catastrophe now';
  },
  // Shift+A: the whole atlas of the chapter
  atlas() {
    this.mark();
    for (const id of atlasOfChapter(G.chapter)) atlasOpen(id);
    return 'Cheat: the whole atlas';
  },
  // Shift+2–6: later chapters (Shift+1 restarts chapter 1: game.js)
  later() { return 'This cheat comes in a later version'; }
};
