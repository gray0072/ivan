'use strict';

// Vesper Drive — what the browser remembers, one object under `vesperDrive.v1` (spec/contracts.md, "Save"). Broken or old data
// never stops the game: every field is checked on its own and a bad one gets its default; the settings survive a new game.
// A second copy lies in the browser's database (IndexedDB): Chrome has been seen to come back from a reload with an empty storage. The later of
// the two counts, `at` says which; a new game takes the copy away.
// Used by game.js, core/i18n.js, core/audio.js, every screen, and by World.create.

const SAVE_KEY = 'vesperDrive.v1';

const Save = (() => {
  const PARTS9 = ['engine', 'turbo', 'gearbox', 'suspension', 'tyres', 'brakes', 'weight', 'nitro', 'lamps'];
  const KINDS = { turbo: ['small', 'big'], gearbox: ['short', 'long'], suspension: ['soft', 'stiff'], tyres: ['road', 'slick', 'slide', 'dirt'] };
  const LOOKS = ['front', 'rear', 'bonnet', 'wing', 'skirts', 'wheels', 'exhaust'];
  const SETTINGS = ['lang', 'difficulty', 'sound', 'music', 'quality', 'autoGas', 'manual', 'hints', 'score', 'ghost', 'radio'];

  const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
  const num = (v, def, lo = 0, hi = 1e9) => (typeof v === 'number' && isFinite(v) ? Math.min(hi, Math.max(lo, v)) : def);
  const int = (v, def, lo, hi) => Math.round(num(v, def, lo, hi));
  const pick = (v, list, def) => (list.includes(v) ? v : def);
  const text = (v, def = null, max = 40) => (typeof v === 'string' && v.length <= max ? v : def);
  const hex = (v, def) => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : def);
  const ids = (v) => (Array.isArray(v) ? [...new Set(v.filter((s) => (typeof s === 'string' && s.length < 60) || Number.isInteger(s)))] : []);

  function cleanBuild(b) {
    if (!isObj(b) || !text(b.car)) return null;
    const p = isObj(b.parts) ? b.parts : {}, k = isObj(b.kind) ? b.kind : {}, t = isObj(b.tune) ? b.tune : {}, l = isObj(b.look) ? b.look : {}, c = isObj(l.paint) ? l.paint : {};
    const out = { car: b.car, parts: {}, kind: {}, tune: {}, look: {} };
    for (const id of PARTS9) out.parts[id] = int(p[id], 0, 0, 3);
    for (const id in KINDS) out.kind[id] = pick(k[id], KINDS[id], KINDS[id][0]);
    for (const id of ['gear', 'height', 'brake', 'steer', 'nitro']) out.tune[id] = num(t[id], 0, -1, 1);
    for (const id of LOOKS) out.look[id] = int(l[id], 0, 0, 9);
    out.look.paint = { kind: pick(c.kind, ['gloss', 'metal', 'matt', 'pearl', 'mirror'], 'gloss'), a: hex(c.a, '#3fd0b4'), b: hex(c.b, null) };
    out.look.pattern = text(l.pattern); out.look.patternColor = hex(l.patternColor, '#ffffff');
    out.look.glow = hex(l.glow, null); out.look.lamp = hex(l.lamp, '#fff1d6'); out.look.tint = int(l.tint, 0, 0, 2);
    // number, name plate and stickers (sim/livery.js), only where the car has them: a car comes back from the save as it went in
    const n = isObj(l.num) ? l.num : {}; if (l.num !== undefined) out.look.num = Number.isInteger(n.n) && n.n >= 0 && n.n <= 99 ? { n: n.n, c: hex(n.c, '#ffffff') } : null;
    if (l.plate !== undefined) out.look.plate = typeof l.plate === 'string' ? l.plate.toUpperCase().replace(/[^A-ZÅÄÖÉА-ЯЁ]/g, '').slice(0, LIVERY.letters) : '';
    if (l.stickers !== undefined) out.look.stickers = (Array.isArray(l.stickers) ? l.stickers : []).filter((q) => isObj(q) && STICKER_IDS.includes(q.id)).slice(0, LIVERY.most).map((q) => ({ id: q.id, at: pick(q.at, LIVERY.places, 'door'), c: hex(q.c, null), s: int(q.s, 1, 0, 2) }));
    return out;
  }

  const fresh = () => ({
    v: 1, lang: null, difficulty: 'easy', sound: 'on', music: 'on', quality: 'auto', autoGas: true, manual: false, hints: true, score: true, ghost: true, radio: 'own',
    credits: START_CREDITS, cars: [cleanBuild({ car: 'pip' })], now: 0, owned: {}, hour: 18.5, day: 1, pos: null, board: null, done: {},
    story: { step: 0, leaders: [], tapes: [], finds: [] }, routes: [], stickers: [], ghosts: {}, jobs: 0, seen: {}, cheated: false, at: 0        // at: when the game was last written, ms; 0 = no game yet
  });

  // any value from the storage -> a whole, legal save
  function clean(raw) {
    const s = fresh();
    if (!isObj(raw)) return s;
    s.lang = text(raw.lang, null, 5);
    s.difficulty = pick(raw.difficulty, DIFFICULTIES, s.difficulty);
    s.sound = pick(raw.sound, ['on', 'off'], 'on');
    s.music = pick(raw.music, ['on', 'off'], 'on');
    s.quality = pick(raw.quality, QUALITIES, 'auto');
    s.autoGas = raw.autoGas !== false;
    s.manual = raw.manual === true;
    s.hints = raw.hints !== false;
    s.score = raw.score !== false;                                       // the line of the city score (ui/flair.js)
    s.ghost = raw.ghost !== false;
    s.radio = pick(raw.radio, ['own', 'night', 'race'], 'own');         // the station (data/radio.js)
    s.credits = Math.floor(num(raw.credits, s.credits));
    if (Array.isArray(raw.cars)) {
      const cars = raw.cars.map(cleanBuild);
      // the numbers in owned{} are places in this list: a broken car is replaced, not taken out
      if (cars.some(Boolean)) s.cars = cars.slice(0, MAX_CARS).map((c) => c || cleanBuild({ car: 'pip' }));
    }
    s.now = int(raw.now, 0, 0, s.cars.length - 1);
    if (isObj(raw.owned)) for (const i in raw.owned) if (/^\d+$/.test(i)) s.owned[i] = ids(raw.owned[i]);
    s.hour = num(raw.hour, s.hour, 0, 23.999);
    s.day = int(raw.day, 1, 1, 1e6);
    if (isObj(raw.pos) && ['x', 'y', 'z', 'a'].every((k) => typeof raw.pos[k] === 'number' && isFinite(raw.pos[k]))) s.pos = { x: raw.pos.x, y: raw.pos.y, z: raw.pos.z, a: raw.pos.a };
    if (isObj(raw.board) && Array.isArray(raw.board.rows) && raw.board.rows.length <= 200 && raw.board.rows.every(isObj)) s.board = raw.board;
    if (isObj(raw.done)) for (const id in raw.done) { const r = raw.done[id]; if (isObj(r)) s.done[id] = { place: int(r.place, 0, 0, 99), time: num(r.time, 0) }; }
    // the rules own the rest of these two: Career.ready and Story.ready check and mend them after a load
    if (isObj(raw.career)) s.career = raw.career;
    if (isObj(raw.story)) s.story = { ...raw.story, step: int(raw.story.step, 0, 0, 999), leaders: ids(raw.story.leaders), tapes: ids(raw.story.tapes), finds: ids(raw.story.finds) };
    if (Array.isArray(raw.routes)) s.routes = raw.routes.filter((r) => isObj(r) && Array.isArray(r.gates)).slice(0, 20).map((r) => ({ name: text(r.name, '', 24) || '', gates: r.gates.slice(0, 40), wins: int(r.wins, 0, 0, 999), laps: int(r.laps, 1, 1, 3), district: text(r.district, 'old', 20) }));
    s.stickers = ids(raw.stickers).filter((id) => STICKER_IDS.includes(id));
    // best runs as text (sim/ghost.js, which looks closer when one is needed)
    if (isObj(raw.ghosts)) for (const id of Object.keys(raw.ghosts).slice(0, GHOST.most)) { const e = raw.ghosts[id]; if (id.length < 60 && isObj(e) && text(e.k, null, 12) && text(e.c, null, 20) && text(e.d, null, GHOST.text) && text(e.g, null, 400) && num(e.t, 0) > 0) s.ghosts[id] = { k: e.k, t: e.t, n: int(e.n, 0, 0, GHOST.samples), c: e.c, d: e.d, g: e.g, u: int(e.u, 1, 1, 9999), w: int(e.w, 0, 0, 1e6) }; }
    if (isObj(raw.jobs) || typeof raw.jobs === 'number') s.jobs = raw.jobs;
    if (isObj(raw.seen)) for (const k in raw.seen) if (raw.seen[k]) s.seen[k] = true;
    if (isObj(raw.flair)) {                                              // free driving: the purse, the best of each dare, what was seen (sim/flair.js, sim/dares.js)
      const nums = (o, hi) => { const out = {}; if (isObj(o)) for (const k in o) if (k.length < 60 && num(o[k], 0, 0, hi) > 0) out[k] = num(o[k], 0, 0, hi); return out; };
      s.flair = { purse: num(raw.flair.purse, 0, 0, 1), best: nums(raw.flair.best, 1e6), seen: nums(raw.flair.seen, 1), got: nums(raw.flair.got, 1e6) };
    }
    s.cheated = raw.cheated === true;
    s.at = s.pos ? num(raw.at, 0, 0, 1e14) : 0;
    return s;
  }

  // the copy: one text under one key. Every call waits for the one before it; without a database all of them answer null
  const copy = (() => {
    let db = null, last = Promise.resolve();
    const base = () => db || (db = new Promise((ok) => {
      try {
        const r = indexedDB.open('vesperDrive', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('save');
        r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); db = null; }; ok(r.result); }; r.onerror = r.onblocked = () => ok(null);
      } catch (e) { ok(null); }
    }));
    const ask = (mode, what) => (last = last.then(base).then((b) => b && new Promise((ok) => {
      const t = b.transaction('save', mode), q = what(t.objectStore('save'));
      t.oncomplete = () => ok(mode === 'readonly' ? q.result : true); t.onerror = t.onabort = () => ok(null);
    })).catch(() => null));
    return { read: () => ask('readonly', (o) => o.get(SAVE_KEY)), write: (text) => ask('readwrite', (o) => o.put(text, SAVE_KEY)), drop: () => ask('readwrite', (o) => o.delete(SAVE_KEY)) };
  })();

  let data = fresh();
  const api = {
    get data() { return data; },
    clean, cleanBuild,
    load() {
      let raw = null;
      try { raw = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) { /* broken or no storage: a fresh start */ }
      return (data = clean(raw));
    },
    write() {
      if (data.pos) data.at = Math.max(Date.now(), data.at + 1);
      const text = JSON.stringify(data); let ok = true;
      try { localStorage.setItem(SAVE_KEY, text); } catch (e) { ok = false; }
      // settings without a game never go over the copy of a game
      if (data.pos) copy.write(text).then((there) => { if (!ok && !there) api.lost = true; }); else if (!ok) api.lost = true;
      return ok;
    },
    // after load(): is there a later game in the copy? Then it takes the place of what was read, if may() still says so. Promise of true when it did
    rescue(may) {
      return copy.read().then((text) => {
        let raw = null; try { raw = JSON.parse(text); } catch (e) { /* broken: no copy */ }
        const old = raw && clean(raw);
        if (!old || !old.pos || old.at <= data.at || !may()) return false;
        data = old; api.write(); return true;
      });
    },
    // nothing is left, in both places (the checks use it)
    forget() { try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* no storage */ } data = fresh(); return copy.drop(); },
    lost: false,                       // the browser has refused to keep the game (storage full or blocked, and no copy): game.js says it once
    // a game that can be continued: the player has been in the city
    hasGame: () => !!data.pos,
    // a new game keeps the settings, not the progress
    reset() {
      const old = data;
      data = fresh();
      for (const k of SETTINGS) data[k] = old[k];
      copy.drop(); api.write();
    }
  };
  api.load();
  return api;
})();
