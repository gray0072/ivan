'use strict';

// Kingdoms of Life — the saved games on this device (spec/tech.md › Saving; the owner's note of 2026-12-26: "several games
// in the menu, so I can play another kingdom and not lose the unfinished one"). Every game has a place of its own under its
// id (G.gid): the game kingdomsOfLife.game.<id>, its checkpoints kingdomsOfLife.weeks.<id>; the index
// kingdomsOfLife.games.v1 holds { cur, list } — the game played last and a line for each one (kingdom, chapter, difficulty,
// day, result, when it was saved), so the list is shown without reading the games. A new game takes a new place; at most
// GAMES_MAX are kept by the interface (a finished one makes room by itself, else the player deletes one; games that come
// from the cloud may go over it). A game deleted is remembered with its time in the progress (Progress `gone`), so another
// device's copy never brings it back. The one game of before (game.v1, checkpoints.v1) moves to a place on the first look.
//   `played` (G.played) counts the days lived in a game and never goes back, also when a checkpoint is restored: the cloud's
// merge asks it which of two copies went further (sim/cloudsave.js).
// Works in Node with the in-memory localStorage. Used by sim/save.js, sim/cloudsave.js, ui/games.js, ui/start.js.

const Games = {
  gameKey(id) { return STORE_KEYS.gameAt + id; },
  weeksKey(id) { return STORE_KEYS.weeksAt + id; },
  newId() { return Date.now().toString(36) + Math.floor(Math.random() * 0x7fffffff).toString(36); },

  index() {
    const x = Store.getJSON(STORE_KEYS.games, null);
    const out = x && Array.isArray(x.list) ? x : { v: 1, cur: null, list: [] };
    const old = Store.get(STORE_KEYS.game);
    if (old) this.moveOld(out);
    return out;
  },
  putIndex(x) { return Store.setJSON(STORE_KEYS.games, x); },
  // the one game of before the places: a place of its own, with its checkpoints
  moveOld(x) {
    const g = this.valid(Store.getJSON(STORE_KEYS.game, null)), weeks = Store.get(STORE_KEYS.checkpoints);
    Store.remove(STORE_KEYS.game); Store.remove(STORE_KEYS.checkpoints);   // (first: the storage may have no room for two)
    if (!g) return;
    g.gid = g.gid || this.newId();
    Store.set(this.gameKey(g.gid), JSON.stringify(g));
    if (weeks) Store.set(this.weeksKey(g.gid), weeks);
    x.list = x.list.filter((m) => m.id !== g.gid).concat([this.meta(g, Date.now())]);
    x.cur = g.gid;
    this.putIndex(x);
  },
  // a saved game object that this version can read, else null
  valid(g) { return g && typeof g === 'object' && g.v <= SAVE_VERSION && g.map && Array.isArray(g.leaders) ? g : null; },
  // the line of the index for a game
  meta(g, savedAt) {
    const R = g.result;
    return { id: g.gid, v: g.v, kingdom: g.kingdom, chapter: g.chapter || 1, difficulty: g.difficulty, day: g.day, days: g.catDay - 1,
      played: g.played || 0, savedAt, result: R ? { passed: !!R.passed, stars: R.stars || 0 } : null };
  },

  // the games that can be opened, the one played last first
  list() { return this.index().list.filter((m) => m.v <= SAVE_VERSION && KINGDOMS[m.kingdom] && CHAPTERS[m.chapter]).sort((a, b) => b.savedAt - a.savedAt); },
  lineOf(id) { return this.index().list.find((m) => m.id === id) || null; },
  // the game "Continue" opens: the one played last on this device
  curId() { const x = this.index(), l = this.list(); return l.some((m) => m.id === x.cur) ? x.cur : l[0] ? l[0].id : null; },
  setCur(id) { const x = this.index(); if (x.cur !== id) { x.cur = id; this.putIndex(x); } },
  full() { return this.list().length >= GAMES_MAX && !this.list().some((m) => m.result); },

  raw(id) { return id ? Store.get(this.gameKey(id)) : null; },
  read(id) { return id ? this.valid(Store.getJSON(this.gameKey(id), null)) : null; },
  weeks(id) { return id ? Store.getJSON(this.weeksKey(id), {}) : {}; },
  putWeeks(id, w) { this.store(this.weeksKey(id), JSON.stringify(w), id); },

  // writes a key; when the storage is full the checkpoints of the other games make room, the oldest game's first
  store(key, text, id) {
    if (Store.set(key, text)) return true;
    for (const m of this.index().list.slice().sort((a, b) => a.savedAt - b.savedAt)) {
      if (m.id === id || Store.get(this.weeksKey(m.id)) === null) continue;
      Store.remove(this.weeksKey(m.id));
      if (Store.set(key, text)) return true;
    }
    return false;
  },
  // the game into its place (a new one gets its id) → true; its time moves only when something in it changed
  write(g) {
    if (!g) return false;
    if (!g.gid) g.gid = this.newId();
    const text = JSON.stringify(g);
    if (text === this.raw(g.gid) && this.lineOf(g.gid)) { this.setCur(g.gid); return true; }
    if (!this.store(this.gameKey(g.gid), text, g.gid)) return false;
    this.putLine(this.meta(g, Date.now()), true);
    Store.changed();
    return true;
  },
  putLine(m, cur) {
    const x = this.index(), i = x.list.findIndex((e) => e.id === m.id);
    if (i >= 0) x.list[i] = m; else x.list.push(m);
    if (cur) x.cur = m.id;
    this.putIndex(x);
  },
  // a copy from the cloud into a place as it is (its own time); `weeks` its checkpoints, or null when it has none
  put(id, g, savedAt, weeks) {
    g.gid = id;
    if (!this.store(this.gameKey(id), JSON.stringify(g), id)) return false;
    if (weeks && Array.isArray(weeks.weeks)) this.putWeeks(id, weeks); else Store.remove(this.weeksKey(id));
    this.putLine(this.meta(g, savedAt), false);
    return true;
  },
  // takes a game off this device (`drop`), and off every device of the account (`remove`: the progress remembers it)
  drop(id) {
    Store.remove(this.gameKey(id)); Store.remove(this.weeksKey(id));
    const x = this.index();
    x.list = x.list.filter((m) => m.id !== id);
    if (x.cur === id) x.cur = null;
    this.putIndex(x);
  },
  remove(id) {
    if (!id || !this.lineOf(id)) return false;
    this.drop(id);
    Progress.forget(id);
    return true;
  },
  // a place for a new game: when all are taken the oldest finished game goes
  makeRoom() {
    const l = this.list();
    if (l.length < GAMES_MAX) return;
    const done = l.filter((m) => m.result);
    if (done.length) this.remove(done[done.length - 1].id);
  }
};
