'use strict';

// Kingdoms of Life — saving and loading the game, the checkpoints and the progress (spec/tech.md › Saving). The game G
// is written whole as JSON into its own place (sim/games.js: several games side by side) after every day, on hiding the
// page and on closing. The start of each week is a checkpoint (beside the game: `weeks`, the newest first, at most
// CHECKPOINT_WEEKS) for "Try again from a checkpoint" on the chapter's result; the week the catastrophe comes on is not
// one (it would start on the catastrophe's day). The progress (kingdomsOfLife.progress.v1, Progress) keeps what
// carries over between games and chapters: the best stars of each chapter by difficulty and the atlas cards opened
// (spec/world.md › The goal of the game); a cheated game adds nothing to it. Works in Node with the in-memory
// localStorage. Used by game.js, the start screen (Continue), ui/results.js, ui/atlas.js and the tools.

const Save = {
  save() {
    if (!G) return false;
    if (!G.cheated) Progress.addAtlas(G.atlas);
    return Games.write(G);
  },
  // the saved game `id` (else the one played last) as G → true, or false when there is none or it cannot be read
  load(id = Games.curId()) {
    const g = Games.read(id);
    if (!g) return false;
    loadGame(g);
    G.gid = id;
    Games.setCur(id);
    return true;
  },
  has() { return !!Games.curId(); },
  // every saved game off this device (the tools' clean start; the player deletes one at a time, Games.remove)
  clear() { Store.quietly(() => { for (const m of Games.index().list) Games.drop(m.id); }); },
  // a copy of G at the start of the week (`kind` 'week'); the newest first, CHECKPOINT_WEEKS of them
  checkpoint(kind = 'week') {
    if (G.day >= G.catDay || G.result) return false;
    if (!G.gid) G.gid = Games.newId();
    const all = Games.weeks(G.gid);
    const list = (all.weeks || []).filter((c) => c.day < G.day);
    list.unshift({ week: weekOf(G.day), day: G.day, game: snapshot() });
    all.weeks = list.slice(0, CHECKPOINT_WEEKS);
    delete all[kind];
    Games.putWeeks(G.gid, all);
    return true;
  },
  // the checkpoints of the open game → [{ week, day }] (the newest first)
  checkpoints() { return (Games.weeks(G && G.gid).weeks || []).map((c) => ({ week: c.week, day: c.day })); },
  // the game goes back to the start of week `week` (G replaced, saved) → true; the newer checkpoints stay
  restore(week) {
    const c = (Games.weeks(G.gid).weeks || []).find((x) => x.week === week);
    if (!c) return false;
    const { gid, played } = G;
    loadGame(deepCopy(c.game));
    G.gid = gid; G.played = (played || 0) + 1;   // (further on than the copy of before, sim/games.js)
    Games.write(G);
    return true;
  },
  checkpointOf() { const w = Games.weeks(G && G.gid).weeks; return w && w[0] ? { day: w[0].day, game: w[0].game } : null; }
};

// what carries over between games: { v, chapters: { n: { best: { easy, medium, hard }, passed, kingdoms: [], last, at } },
// atlas, gone: { a deleted game's id: when } }; two devices' copies are joined by sim/cloudsave.js joinProgress
// (session 16i: `finale` — the finale "Life on the whole Earth" was shown after the last chapter was passed)
const Progress = {
  get() {
    const p = Store.getJSON(STORE_KEYS.progress, {});
    // (what this version does not know stays: a newer version on another device may have added it)
    const obj = (x) => x && typeof x === 'object' ? x : {};
    return Object.assign({}, p, { v: 1, chapters: obj(p.chapters), atlas: obj(p.atlas), gone: obj(p.gone) });
  },
  put(p) { Store.setJSON(STORE_KEYS.progress, p); Store.changed(); },
  // a game deleted by the player: remembered with the time, so no other device's copy brings it back
  forget(id) { const p = this.get(); p.gone[id] = Date.now(); this.put(p); },
  // the chapter's result (not of a cheated game): the best stars on its difficulty, passed, the kingdom
  record(res) {
    if (!res || res.cheated) return false;
    const p = this.get(), c = p.chapters[res.chapter] || { best: {}, passed: false, kingdoms: [] };
    c.best[res.difficulty] = Math.max(c.best[res.difficulty] || 0, res.stars);
    if (res.passed) { c.passed = true; if (!c.kingdoms.includes(res.kingdom)) c.kingdoms.push(res.kingdom); }
    // session 10d: the fossil bed found in a passed chapter (the Earth screen shows it)
    if (res.passed && res.bed) c.bed = true;
    // session 11a, the legacy of the next chapter (sim/state.js chapterLegacy): the kingdom that passed it last (the next
    // chapter's start card picks it first) and every molecule assembled in a game of this chapter
    if (res.passed) { c.last = res.kingdom; c.at = Date.now(); }
    if (G && G.chapter === res.chapter) c.mols = [...new Set((c.mols || []).concat(G.bp.assembled))];
    // session 11f: the biggest stack that lived through the catastrophe in a settlement (the next chapter's intro names it)
    if (res.passed) {
      let best = null;
      for (const e of res.list || []) if (!e.capital && e.survives) for (const st of e.live || []) if (!best || st.n > best.n) best = { u: st.u, n: st.n, biome: e.biome };
      if (best) c.survivor = { u: best.u, biome: best.biome };
    }
    p.chapters[res.chapter] = c;
    this.put(p);
    return true;
  },
  // the best stars of a chapter over the difficulties → { stars, difficulty } (0 when never passed)
  stars(ch) {
    const c = this.get().chapters[ch];
    if (!c) return { stars: 0, difficulty: null };
    let stars = 0, difficulty = null;
    for (const d of DIFFICULTIES) if ((c.best[d] || 0) >= stars && c.best[d]) { stars = c.best[d]; difficulty = d; }
    return { stars, difficulty };
  },
  // adds the atlas cards of a game (only those not there yet: a cheap compare)
  addAtlas(atlas) {
    const p = this.get();
    let added = false;
    for (const id in atlas || {}) if (!p.atlas[id]) { p.atlas[id] = 1; added = true; }
    if (added) this.put(p);
    return added;
  },
  // every card opened in any game, with the current one's (shown even in a cheated game; only saved from a fair one)
  atlas() { const a = Object.assign({}, this.get().atlas); if (G) for (const id in G.atlas) a[id] = 1; return a; },
  // session 16i, the finale "Life on the whole Earth" (spec/chapter6.md › 15.1, decision 13): every chapter of the
  // campaign (ERAS) has a star → the campaign is complete (the Earth screen says so and offers the finale)
  campaignDone() { return ERAS.every((e) => !!CHAPTERS[e.n] && this.stars(e.n).stars > 0); },
  // the result of a game opens the finale: the last chapter passed (★ or more) and the finale not shown yet; a cheated
  // game shows it every time (its pass is not kept, so it does not mark the finale as seen either: markFinale)
  finaleDue(res) { return !!res && !!res.passed && res.chapter === ERAS[ERAS.length - 1].n && (!!res.cheated || !this.get().finale); },
  markFinale(res) {
    if (res && res.cheated) return false;
    const p = this.get();
    if (p.finale) return false;
    p.finale = true; this.put(p);
    return true;
  }
};

// the days lived in the game: the cloud's merge asks which copy went further (sim/games.js)
GameEvents.on('dayEnd', () => { if (G) G.played = (G.played || 0) + 1; });
// a new week is a checkpoint; the chapter's end goes into the progress
GameEvents.on('weekStart', () => Save.checkpoint('week'));
GameEvents.on('chapterEnd', ({ result }) => Progress.record(result));
