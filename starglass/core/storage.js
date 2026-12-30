'use strict';

// Starglass — what the browser remembers (spec/tech.md › Saving). Copied from sky-hub and simplified. Every key
// starts with "starglass." — the origin is shared with every other game, so nothing here ever clears a key that
// is not ours. The games are saved as JSON, each in a place of its own (sim/save.js), with a version number
// (SAVE_VERSION); a missing, broken or newer-version save loads as none. Works in Node with a stub localStorage (`localStorage = Store.memory()`, tools/sim-load.js).
// Used by sim/save.js, core/settings.js, core/i18n.js (its own key) and the tools.

const STORE_KEYS = {
  games: 'starglass.games.v1',          // the index of the saved games
  gameAt: 'starglass.game.',            // + a slot's id
  campaign: 'starglass.campaign.v1',    // missions won, lamps, what Ilva carries
  settings: 'starglass.settings.v1',
  difficulty: 'starglass.difficulty',
  sound: 'starglass.sound',
  lang: 'starglass.lang'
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
