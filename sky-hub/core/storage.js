'use strict';

// Sky Hub — what the browser remembers (spec/contracts.md § 5). Every key starts with "skyHub." — the origin is shared
// with every other game, so nothing here ever clears a key that is not ours. The game is saved as JSON with its map's
// byte arrays packed (run-length + base64, core/utils.js) and a version number; a missing, broken or newer-version
// save loads as none. Works in Node with a stub localStorage (`Store.memory()`, tools/sim-files.js).
// Used by game.js (save every few seconds, Continue), core/settings.js, core/i18n.js (its own key) and the tools.

const STORE_KEYS = {
  game: 'skyHub.game.v1',
  gameCopy: 'skyHub.game.copy',     // a copy of a save that could not be read, kept before a new game overwrites it
  checkpoints: 'skyHub.checkpoints.v1',
  records: 'skyHub.records.v1',
  settings: 'skyHub.settings.v1',
  difficulty: 'skyHub.difficulty',
  sound: 'skyHub.sound',
  lang: 'skyHub.lang'
};
// the game's typed arrays (W × H bytes each, sim/state.js), packed in the save
const GAME_ARRAYS = ['terrain', 'elev', 'dens', 'owned', 'layer'];

const Store = {
  get(key) { try { return localStorage.getItem(key); } catch (e) { return null; } },
  set(key, v) { try { localStorage.setItem(key, v); return true; } catch (e) { return false; } },
  remove(key) { try { localStorage.removeItem(key); } catch (e) { /* storage blocked */ } },
  getJSON(key, fallback) {
    const raw = this.get(key);
    if (!raw) return fallback;
    try { const v = JSON.parse(raw); return v === null || v === undefined ? fallback : v; } catch (e) { return fallback; }
  },
  setJSON(key, v) { return this.set(key, JSON.stringify(v)); },

  // ── the game ──
  // the game as a JSON string: a plain copy with its arrays packed
  packGame(g) {
    const data = {};
    for (const k of Object.keys(g)) data[k] = GAME_ARRAYS.includes(k) ? packBytes(g[k]) : g[k];
    return JSON.stringify({ v: SAVE_VERSION, game: data });
  },
  // the game back from packGame's string, or null when it is broken or of another version
  unpackGame(raw) {
    if (!raw) return null;
    try {
      const d = JSON.parse(raw);
      // an older save is migrated (migrateGame, sim/state.js, when setGame takes it); a newer one cannot be read
      if (!d || !d.game || !(d.v <= SAVE_VERSION) || (d.v < SAVE_VERSION && typeof migrateGame !== 'function')) return null;
      const g = d.game, n = g.W * g.H;
      if (!(n > 0) || !Array.isArray(g.buildings) || !COUNTRIES[g.country] || !SITES[g.site]) return null;
      for (const k of GAME_ARRAYS) {
        const arr = typeof g[k] === 'string' ? unpackBytes(g[k], n) : null;
        if (!arr) return null;
        g[k] = arr;
      }
      return g;
    } catch (e) {
      return null;
    }
  },
  saveGame(g) { return g ? this.set(STORE_KEYS.game, this.packGame(g)) : false; },
  loadGame() { return this.unpackGame(this.get(STORE_KEYS.game)); },
  hasGame() { return !!this.loadGame(); },
  // the raw save text when there is one that cannot be read (broken, a newer version, a failed unpack), else null
  unreadableGame() {
    const raw = this.get(STORE_KEYS.game);
    return raw && !this.unpackGame(raw) ? raw : null;
  },
  // keep a copy of the unreadable save under our own key (true when it was stored); the download is the UI's
  keepCopy() {
    const raw = this.unreadableGame();
    return raw ? this.set(STORE_KEYS.gameCopy, raw) : false;
  },
  hasCopy() { return !!this.get(STORE_KEYS.gameCopy); },
  clearGame() { this.remove(STORE_KEYS.game); },

  // ── checkpoints (session 4: the dawns of the last months, the start of each rank) and records ──
  checkpoints() { const v = this.getJSON(STORE_KEYS.checkpoints, []); return Array.isArray(v) ? v : []; },
  setCheckpoints(list) { return this.setJSON(STORE_KEYS.checkpoints, list || []); },
  records() { const v = this.getJSON(STORE_KEYS.records, {}); return v && typeof v === 'object' ? v : {}; },
  setRecords(r) { return this.setJSON(STORE_KEYS.records, r || {}); },

  // an in-memory localStorage for Node (quota in characters, 0 = none); install it with `localStorage = Store.memory()`
  memory(quota = 0) {
    const m = new Map();
    return {
      getItem(k) { return m.has(k) ? m.get(k) : null; },
      setItem(k, v) {
        v = String(v);
        let used = 0;
        for (const [kk, vv] of m) if (kk !== k) used += kk.length + vv.length;
        if (quota && used + k.length + v.length > quota) throw new Error('QuotaExceededError');
        m.set(k, v);
      },
      removeItem(k) { m.delete(k); },
      key(i) { return [...m.keys()][i] || null; },
      get length() { return m.size; },
      clear() { m.clear(); }
    };
  }
};
