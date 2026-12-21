'use strict';

// Kingdoms of Life — what the browser remembers (spec/tech.md › Saving). Copied from sky-hub and simplified. Every key
// starts with "kingdomsOfLife." — the origin is shared with every other game, so nothing here ever clears a key that
// is not ours. The game is saved as JSON with a version number (SAVE_VERSION); a missing, broken or newer-version save
// loads as none. Works in Node with a stub localStorage (`localStorage = Store.memory()`, tools/sim-load.js).
// Used by sim/save.js, core/settings.js, core/i18n.js (its own key) and the tools.

const STORE_KEYS = {
  game: 'kingdomsOfLife.game.v1',
  checkpoints: 'kingdomsOfLife.checkpoints.v1',
  progress: 'kingdomsOfLife.progress.v1',
  settings: 'kingdomsOfLife.settings.v1',
  difficulty: 'kingdomsOfLife.difficulty',
  kingdom: 'kingdomsOfLife.kingdom',
  sound: 'kingdomsOfLife.sound',
  lang: 'kingdomsOfLife.lang'
};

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

  // the saved game object, or null when there is none, it is broken or of a newer version
  readGame() {
    const g = this.getJSON(STORE_KEYS.game, null);
    if (!g || typeof g !== 'object' || !(g.v <= SAVE_VERSION) || !g.map || !Array.isArray(g.leaders)) return null;
    return g;
  },
  writeGame(g) { return g ? this.setJSON(STORE_KEYS.game, g) : false; },
  hasGame() { return !!this.readGame(); },
  clearGame() { this.remove(STORE_KEYS.game); },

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
