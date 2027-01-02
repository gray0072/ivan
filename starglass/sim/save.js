'use strict';

// Starglass — saved games in places ('day' and 'week' are written by themselves, others by the player). A place holds
// { meta, game }; the index (STORE_KEYS.games) holds the metas, so the list opens without reading the games. The ground is
// not saved: World.load builds it again. A broken save or one of a newer version is refused with a reason.

const Save = {
  auto: true,
  write(slot) {
    const go = { screen: 'saves' };
    if (!G) return { ok: false, why: 'No game is running.', params: {}, go: { screen: 'start' } };
    Fog.pack();
    const meta = { slot, v: SAVE_VERSION, mission: G.mission, difficulty: G.difficulty, day: G.day, at: Date.now(), cheated: G.cheated, seed: G.seed };
    if (!Store.set(STORE_KEYS.gameAt + slot, JSON.stringify({ meta, game: G }))) return { ok: false, why: 'The browser has no room for this save. Delete an old one.', params: {}, go };
    const index = Store.getJSON(STORE_KEYS.games, {});
    index[slot] = meta;
    Store.setJSON(STORE_KEYS.games, index);
    return { ok: true, meta };
  },
  read(slot) {
    const go = { screen: 'saves' }, s = Store.getJSON(STORE_KEYS.gameAt + slot, null);
    if (!s || !s.game || !s.game.sides) return { ok: false, why: 'There is no game in this place.', params: {}, go };
    if (s.game.v > SAVE_VERSION) return { ok: false, why: 'This game was saved by a newer version. Reload the page to update.', params: {}, go: { screen: 'update' } };
    if (!MISSIONS[s.game.mission]) return { ok: false, why: 'The mission of this game is missing.', params: {}, go };
    this.use(s.game);
    return { ok: true, meta: s.meta };
  },
  // makes a loaded object the running game
  use(game) { G = game; World.load(G.mission); Fog.load(); },
  list() { return Object.values(Store.getJSON(STORE_KEYS.games, {})).sort((a, b) => b.at - a.at); },
  // the running game is won: its saves can still be loaded, but the title no longer offers to go on with them
  finish() {
    const index = Store.getJSON(STORE_KEYS.games, {});
    for (const m of Object.values(index)) if (m.mission === G.mission && m.seed === G.seed && m.difficulty === G.difficulty) m.won = true;
    Store.setJSON(STORE_KEYS.games, index);
  },
  remove(slot) {
    const index = Store.getJSON(STORE_KEYS.games, {});
    delete index[slot];
    Store.remove(STORE_KEYS.gameAt + slot);
    Store.setJSON(STORE_KEYS.games, index);
  }
};
