'use strict';

// Dev Life — core/storage.js: what the browser remembers, through one small helper that never throws on the
// storage's own errors (a private window or blocked storage just forgets; a key without the prefix is a bug and
// throws). Every key starts with "devLife." — the origin is shared with every other app of gray0072.github.io, so the
// game never reads, writes or clears anything else (never localStorage.clear(); Store.clearOwn() removes only its
// own keys). A failed write says why in Store.lastError ('quota' when the device is full, 'blocked' otherwise) and
// leaves the old value in place, so sim/save.js can make room in its own keys and try again (Save.squeeze: the
// birthday slot, the year log's older years, the oldest Gallery photos — spec/saves.md › Slots and safety). In Node
// there is no localStorage: Store.use(Store.memory(quota)) gives an in-memory one that throws QuotaExceededError
// past `quota` characters, as a full device does (tools/save-check.js). A write or a removal of a key that travels
// to the cloud (SYNCED_KEYS) calls Store.onWrite (core/cloud.js schedules an upload), except inside Store.quietly
// (the cloud's own merge, which must not schedule another upload by itself).
// Owner: the integrator in session 1, session 5 track B after (spec/contracts.md › Storage keys).

const KEYS = {
  lifeA: 'devLife.life.v1.a',        // the running life, rotating slot A (sim/save.js envelope)
  lifeB: 'devLife.life.v1.b',        // … slot B
  bday: 'devLife.life.v1.bday',      // the state at the last birthday
  log: 'devLife.life.v1.log',        // the past years, compact (sim/yearlog.js)
  lock: 'devLife.lock',              // the open tab's heartbeat { tab, at }
  gallery: 'devLife.gallery',        // the Life Gallery (sim/gallery.js)
  codex: 'devLife.codex',            // Hardware Codex cards opened, kept across lives
  dictionary: 'devLife.dictionary',  // Dictionary terms met / opened, kept across lives
  settings: 'devLife.settings',      // the settings object (spec/contracts.md › Settings)
  difficulty: 'devLife.difficulty',  // 'easy' | 'medium' | 'hard' of the next new life
  sound: 'devLife.sound',            // 'on' | 'off'
  lang: 'devLife.lang',              // 'en' | 'ru' | 'sv'
  cloud: 'devLife.cloud',            // the Google account the life syncs with { user, email } (core/cloud.js)
  auth: 'devLife.auth'               // its Supabase session, kept by supabase-js (never the library's default key)
};
// the keys that travel to the cloud: a write of one schedules an upload (Store.onWrite, core/cloud.js)
const SYNCED_KEYS = [KEYS.lifeA, KEYS.lifeB, KEYS.log, KEYS.gallery, KEYS.codex, KEYS.dictionary];
const KEY_PREFIX = 'devLife.';

const Store = {
  lastError: null,
  onWrite: null,     // core/cloud.js: a key that travels changed (not while Store.quietly runs: a merge)
  quiet: false,
  quietly(fn) { this.quiet = true; try { return fn(); } finally { this.quiet = false; } },
  wrote(key) { if (!this.quiet && this.onWrite && SYNCED_KEYS.indexOf(key) >= 0) this.onWrite(key); },
  _backend: undefined,
  // the storage in use: localStorage, or one given by Store.use (Node), or null when blocked
  backend() {
    if (this._backend !== undefined) return this._backend;
    try { return typeof localStorage !== 'undefined' ? localStorage : null; } catch (e) { return null; }
  },
  use(b) { this._backend = b; },
  get(key) { try { const b = this.backend(); return b ? b.getItem(key) : null; } catch (e) { return null; } },
  // true when written; false with lastError 'quota' | 'blocked'
  set(key, v) {
    this.lastError = null;
    if (key.indexOf(KEY_PREFIX) !== 0) throw new Error('Store: not a devLife key: ' + key);
    try {
      const b = this.backend();
      if (!b) { this.lastError = 'blocked'; return false; }
      b.setItem(key, String(v));
      this.wrote(key);
      return true;
    } catch (e) {
      const quota = e && (e.name === 'QuotaExceededError' || e.name === 'NS_ERROR_DOM_QUOTA_REACHED' || e.code === 22 || e.code === 1014);
      this.lastError = quota ? 'quota' : 'blocked';
      return false;
    }
  },
  remove(key) {
    if (key.indexOf(KEY_PREFIX) !== 0) return;
    try { const b = this.backend(); if (b) { b.removeItem(key); this.wrote(key); } } catch (e) { /* blocked */ }
  },
  json(key, fallback) {
    try { const v = JSON.parse(this.get(key)); return v === null || v === undefined ? fallback : v; } catch (e) { return fallback; }
  },
  setJson(key, v) { return this.set(key, JSON.stringify(v)); },
  // this game's keys that exist now
  keys() {
    const out = [];
    try {
      const b = this.backend();
      if (!b) return out;
      for (let i = 0; i < b.length; i++) { const k = b.key(i); if (k && k.indexOf(KEY_PREFIX) === 0) out.push(k); }
    } catch (e) { /* blocked */ }
    return out;
  },
  // the characters this game keeps (≈ bytes ×2 in UTF-16): the size budget of spec/saves.md › Size
  size() { let n = 0; for (const k of this.keys()) n += k.length + (this.get(k) || '').length; return n; },
  // forget only this game's keys
  clearOwn() { for (const k of this.keys()) this.remove(k); },
  // an in-memory Storage for Node (quota: the most characters it holds, to test a full device)
  memory(quota) {
    const m = new Map();
    const used = () => { let n = 0; for (const [k, v] of m) n += k.length + v.length; return n; };
    return {
      get length() { return m.size; },
      key(i) { return Array.from(m.keys())[i] || null; },
      getItem(k) { return m.has(k) ? m.get(k) : null; },
      setItem(k, v) {
        const was = m.has(k) ? k.length + m.get(k).length : 0;
        if (quota && used() - was + k.length + String(v).length > quota) { const e = new Error('quota'); e.name = 'QuotaExceededError'; throw e; }
        m.set(k, String(v));
      },
      removeItem(k) { m.delete(k); },
      clear() { m.clear(); }
    };
  }
};
