'use strict';

// Kingdoms of Life — the debug cheats (spec/tech.md › Cheats). game.js calls them on Shift + a key only in a page
// opened with ?cheats; from the console Cheats.* always work. Each marks the game as cheated (its stars and records do
// not count) and returns its banner: an English text, or { text, params } (shown through tr()). Cheats of later sessions (catastrophe,
// win the battle, the atlas, start chapter N) answer that they are not in this version yet. Shift+Y (assemble every
// known blueprint) is the only way to open a process building until the assembly screen comes in session 3.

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
    for (const id in MOLECULES) if (MOLECULES[id].where !== 'boss' && !G.bp.known.includes(id)) G.bp.known.push(id);
    G.objects = G.objects.filter((o) => o.t !== 'blueprint');
    return 'Cheat: all blueprints of the chapter';
  },
  // Shift+O: +2 % planet O₂
  oxygen() {
    this.mark();
    G.o2 += 2;
    return 'Cheat: +2 % planet O₂';
  },
  // Shift+Y: assemble every known blueprint at no cost (the dev path until the assembly screen, session 3)
  assembleKnown() {
    this.mark();
    for (const id of G.bp.known) if (!G.bp.assembled.includes(id)) G.bp.assembled.push(id);
    return 'Cheat: every known blueprint assembled';
  },
  // Shift+B: build everything in the capital, each building at its top level (Nests get their week's growth)
  buildAll() {
    this.mark();
    const col = G.colonies.find((c) => c.capital) || G.colonies[0];
    for (const k in BUILDINGS) {
      const B = BUILDINGS[k];
      if (B.onlySettlement) continue;
      const had = col.b[k] || 0;
      col.b[k] = B.levels.length;
      if (B.opens.mol && !G.bp.assembled.includes(B.opens.mol)) G.bp.assembled.push(B.opens.mol);
      if (B.opens.mol && !G.bp.known.includes(B.opens.mol)) G.bp.known.push(B.opens.mol);
      if (B.tier && !had) col.avail[B.tier] = (col.avail[B.tier] || 0) + nestGrowth(col, B.tier);
    }
    return 'Cheat: everything built in the capital';
  },
  // Shift+C, V, A, 1–6: later sessions
  later() { return 'This cheat comes in a later version'; }
};
