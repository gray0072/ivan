'use strict';

// Dev Life — sim/save.js: the save: the two rotating slots (devLife.life.v1.a / .b) with a sequence number and a
// checksum, the birthday slot (.bday), the state's version and its migrations, export and import (spec/saves.md).
// The sim saves nothing by itself: game.js calls Save.write() (every AUTOSAVE_SECONDS, after every decision, on the
// page being hidden) and Save.birthday() on the birthday; the bot and tools/save-check.js call them directly. Owner:
// session 1 · track A (core sim); hardened by session 5 · track B (saves hardened). Contract: spec/contracts.md ›
// Saves and storage.
//
//   Save.write() → bool           the slot with the lower seq (or an empty / broken one) gets seq + 1; emits save
//                                 { slot: 'a' | 'b' } or saveFailed { why: 'quota' | 'blocked' } (a full device: the
//                                 birthday slot is dropped and the write tried again)
//   Save.load() → state | null    the newest slot whose JSON parses and whose sum matches, else the birthday slot
//                                 (Save.lastLoad = { slot: 'a' | 'b' | 'bday', seq, fallback }), migrated
//   Save.birthday() → bool        the birthday slot
//   Save.export() → text · Save.import(text) → state | null   the export file (spec/contracts.md › Saves)
//   Save.migrate(state) → state   Save.migrations[v](state) lifts v to v + 1, step by step; unknown fields are kept
//   Save.sum(text) → 8 hex digits · Save.read(key) → envelope | null (checked) · Save.clear() (a new life)
//
// The envelope: { game: 'dev-life', v, seq, savedAt, sum, state }, sum = Rng.hash(JSON.stringify(state)) in hex.

const Save = (() => {
  const migrations = {};               // v → (state) → the state of version v + 1
  const SLOTS = [['a', KEYS.lifeA], ['b', KEYS.lifeB]];

  function sum(text) { return Rng.hash(text).toString(16).padStart(8, '0'); }

  function envelope(seq, text) {
    return '{"game":' + JSON.stringify(SAVE_GAME) + ',"v":' + S.v + ',"seq":' + seq + ',"savedAt":' + Date.now() +
      ',"sum":"' + sum(text) + '","state":' + text + '}';
  }

  // a slot's envelope when it is whole (parses, is this game's, the sum matches), else null
  function read(key) {
    const text = Store.get(key);
    if (!text) return null;
    let env;
    try { env = JSON.parse(text); } catch (e) { return null; }
    if (!env || env.game !== SAVE_GAME || !env.state || typeof env.state !== 'object') return null;
    if (env.sum !== sum(JSON.stringify(env.state))) return null;
    return env;
  }

  function put(key, value) {
    if (Store.set(key, value)) return true;
    if (Store.lastError === 'quota' && key !== KEYS.bday) {
      Store.remove(KEYS.bday);
      if (Store.set(key, value)) return true;
    }
    return false;
  }

  function write() {
    const envs = SLOTS.map((s) => read(s[1]));
    const seqs = envs.map((e) => (e && typeof e.seq === 'number' ? e.seq : -1));
    const i = seqs[0] <= seqs[1] ? 0 : 1;
    const seq = Math.max(seqs[0], seqs[1]) + 1;
    const ok = put(SLOTS[i][1], envelope(seq, JSON.stringify(S)));
    if (ok) Bus.emit('save', { slot: SLOTS[i][0] });
    else Bus.emit('saveFailed', { why: Store.lastError || 'blocked' });
    return ok;
  }

  function birthday() {
    const ok = put(KEYS.bday, envelope(0, JSON.stringify(S)));
    if (ok) Bus.emit('save', { slot: 'bday' });
    return ok;
  }

  function migrate(state) {
    let s = state;
    while (s && typeof s.v === 'number' && s.v < State.VERSION) {
      const fn = migrations[s.v];
      if (!fn) break;
      s = fn(s);
    }
    return s;
  }

  const api = {
    migrations,
    lastLoad: null,
    sum,
    read,
    write,
    birthday,
    migrate,
    load() {
      const found = [];
      for (const s of SLOTS) { const e = read(s[1]); if (e) found.push([s[0], e]); }
      found.sort((x, y) => y[1].seq - x[1].seq);
      if (found.length) {
        api.lastLoad = { slot: found[0][0], seq: found[0][1].seq, fallback: false };
        return migrate(found[0][1].state);
      }
      const b = read(KEYS.bday);
      if (b) {
        api.lastLoad = { slot: 'bday', seq: b.seq, fallback: true };
        return migrate(b.state);
      }
      api.lastLoad = null;
      return null;
    },
    export() {
      return JSON.stringify({ game: SAVE_GAME, v: S.v, exportedAt: Date.now(), state: S, log: YearLog.past() });
    },
    import(text) {
      let o;
      try { o = JSON.parse(text); } catch (e) { return null; }
      if (!o || o.game !== SAVE_GAME || !o.state || typeof o.state !== 'object') return null;
      const s = migrate(o.state);
      if (typeof s.hour !== 'number' || !s.meters || !s.routine || !s.money) return null;
      return s;
    },
    clear() { for (const s of SLOTS) Store.remove(s[1]); Store.remove(KEYS.bday); }
  };
  return api;
})();
