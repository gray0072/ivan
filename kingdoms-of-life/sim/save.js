'use strict';

// Kingdoms of Life — saving and loading the game (spec/tech.md › Saving). The game G is written whole as JSON under
// kingdomsOfLife.game.v1 (core/storage.js) after every day, on hiding the page and on closing; a checkpoint at the
// start of each week goes to kingdomsOfLife.checkpoints.v1 (for "Restart the week", session 5). Works in Node with
// the in-memory localStorage. Used by game.js, the start screen (Continue) and the tools.

const Save = {
  save() { return G ? Store.writeGame(G) : false; },
  // the saved game as G → true, or false when there is none or it cannot be read
  load() {
    const g = Store.readGame();
    if (!g) return false;
    loadGame(g);
    return true;
  },
  has() { return Store.hasGame(); },
  clear() { Store.clearGame(); Store.remove(STORE_KEYS.checkpoints); },
  // a copy of G at the start of the week (and later of the chapter)
  checkpoint(kind = 'week') {
    const all = Store.getJSON(STORE_KEYS.checkpoints, {});
    all[kind] = { day: G.day, game: snapshot() };
    Store.setJSON(STORE_KEYS.checkpoints, all);
  },
  checkpointOf(kind = 'week') { const all = Store.getJSON(STORE_KEYS.checkpoints, {}); return all[kind] || null; }
};

// a new week is a checkpoint
GameEvents.on('weekStart', () => Save.checkpoint('week'));
