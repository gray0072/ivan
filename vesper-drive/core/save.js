'use strict';

// Vesper Drive — what the browser remembers, one object under `vesperDrive.v1` (spec/contracts.md, "Save"). Broken or old data
// never stops the game: every field is checked on its own and a bad one gets its default; the settings survive a new game.
// Used by game.js, core/i18n.js, core/audio.js, every screen, and by World.create.

const SAVE_KEY = 'vesperDrive.v1';

const Save = (() => {
  const PARTS9 = ['engine', 'turbo', 'gearbox', 'suspension', 'tyres', 'brakes', 'weight', 'nitro', 'lamps'];
  const KINDS = { turbo: ['small', 'big'], gearbox: ['short', 'long'], suspension: ['soft', 'stiff'], tyres: ['road', 'slick', 'slide', 'dirt'] };
  const LOOKS = ['front', 'rear', 'bonnet', 'wing', 'skirts', 'wheels', 'exhaust'];
  const SETTINGS = ['lang', 'difficulty', 'sound', 'music', 'quality', 'autoGas', 'manual', 'hints'];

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
    out.look.paint = { kind: pick(c.kind, ['gloss', 'metal', 'matt'], 'gloss'), a: hex(c.a, '#3fd0b4'), b: hex(c.b, null) };
    out.look.pattern = text(l.pattern); out.look.patternColor = hex(l.patternColor, '#ffffff');
    out.look.glow = hex(l.glow, null); out.look.lamp = hex(l.lamp, '#fff1d6'); out.look.tint = int(l.tint, 0, 0, 2);
    return out;
  }

  const fresh = () => ({
    v: 1, lang: null, difficulty: 'easy', sound: 'on', music: 'on', quality: 'auto', autoGas: true, manual: false, hints: true,
    credits: START_CREDITS, cars: [cleanBuild({ car: 'pip' })], now: 0, owned: {}, hour: 18.5, day: 1, pos: null, board: null, done: {},
    story: { step: 0, leaders: [], tapes: [], finds: [] }, routes: [], jobs: 0, seen: {}, cheated: false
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
    if (isObj(raw.jobs) || typeof raw.jobs === 'number') s.jobs = raw.jobs;
    if (isObj(raw.seen)) for (const k in raw.seen) if (raw.seen[k]) s.seen[k] = true;
    s.cheated = raw.cheated === true;
    return s;
  }

  let data = fresh();
  const api = {
    get data() { return data; },
    clean, cleanBuild,
    load() {
      let raw = null;
      try { raw = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) { /* broken or no storage: a fresh start */ }
      return (data = clean(raw));
    },
    write() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(data)); return true; } catch (e) { return false; } },
    // a game that can be continued: the player has been in the city
    hasGame: () => !!data.pos,
    // a new game keeps the settings, not the progress
    reset() {
      const old = data;
      data = fresh();
      for (const k of SETTINGS) data[k] = old[k];
      api.write();
    }
  };
  api.load();
  return api;
})();
