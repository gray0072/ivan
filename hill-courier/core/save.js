'use strict';

// Hill Courier — what the browser remembers, one object under `hillCourier.v1` (spec/contracts.md "Save"): coins, the
// difficulty, the sound, the language, the last machine, the machine of every delivery, stars and times, the parts, the
// upgrades, the paints, the album. Broken or old data never stops the game: every field is checked on its own and a bad one
// gets its default. The ghosts have keys of their own. Used by game.js, core/i18n.js, core/audio.js and every screen.

const SAVE_KEY = 'hillCourier.v1';
const GHOST_KEY = 'hillCourier.ghost.';
const MAX_SAVED = 12;                 // machines kept by the player
const DIFFICULTIES = ['easy', 'medium', 'hard'];

const Save = (() => {
  const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
  const num = (v, def, lo = 0, hi = 1e9) => (typeof v === 'number' && isFinite(v) ? Math.min(hi, Math.max(lo, v)) : def);
  const strings = (v) => (Array.isArray(v) ? [...new Set(v.filter((s) => typeof s === 'string' && s.length < 60))] : []);
  const read = (key) => { try { return localStorage.getItem(key); } catch (e) { return null; } };
  const write = (key, v) => { try { localStorage.setItem(key, v); return true; } catch (e) { return false; } };

  const fresh = () => ({
    v: 1, coins: 0, difficulty: 'easy', sound: true, music: true, lang: null, build: null, builds: {}, saved: [], done: {}, fails: {},
    parts: START_PARTS.slice(), upgrades: Object.fromEntries(Object.keys(UPGRADES).map((k) => [k, 0])), tenLevels: true, shop: {}, paints: ['red'], album: [], parcels: [],
    endless: {}, seen: {}, cheated: false, openTo: 0
  });

  // a level of the time when there were three: the new level that gives about as much (OLD_UPGRADES in constants.js)
  function fromOldLevel(k, old) {
    const gave = (OLD_UPGRADES.each[k] || 0) * old; let n = 0;
    while (n < UPGRADE_LEVELS && upgradeValue(k, n) < gave * OLD_UPGRADES.keep) n++;
    return n;
  }

  // any value from the storage -> a whole, legal save
  function clean(raw) {
    const s = fresh();
    if (!isObj(raw)) return s;
    s.coins = Math.floor(num(raw.coins, 0));
    if (DIFFICULTIES.includes(raw.difficulty)) s.difficulty = raw.difficulty;
    s.sound = raw.sound !== false;
    s.music = raw.music !== false;
    if (typeof raw.lang === 'string') s.lang = raw.lang;
    if (isObj(raw.build)) s.build = raw.build;            // Garage.legal() repairs a machine before it is used
    if (isObj(raw.builds)) for (const k in raw.builds) if (isObj(raw.builds[k])) s.builds[k] = raw.builds[k];
    if (Array.isArray(raw.saved)) s.saved = raw.saved.filter((b) => isObj(b) && isObj(b.build)).slice(0, MAX_SAVED).map((b) => ({ name: String(b.name || '').slice(0, 24), build: b.build }));
    if (isObj(raw.done)) {
      for (const id in raw.done) {
        if (!isObj(raw.done[id])) continue;
        const out = {};
        for (const d of DIFFICULTIES) {
          const r = raw.done[id][d];
          if (isObj(r) && Array.isArray(r.stars)) out[d] = { stars: [0, 1, 2].map((i) => !!r.stars[i]), time: num(r.time, 0) };
        }
        if (Object.keys(out).length) s.done[id] = out;
      }
    }
    if (isObj(raw.fails)) for (const k in raw.fails) s.fails[k] = Math.floor(num(raw.fails[k], 0));
    s.parts = [...new Set(START_PARTS.concat(strings(raw.parts)))];
    // tenLevels: the levels of this save are already those of the ten; a save without it is older and is changed once
    if (isObj(raw.upgrades)) for (const k in s.upgrades) s.upgrades[k] = raw.tenLevels ? Math.floor(num(raw.upgrades[k], 0, 0, UPGRADE_LEVELS)) : fromOldLevel(k, Math.floor(num(raw.upgrades[k], 0, 0, OLD_UPGRADES.levels)));
    if (isObj(raw.shop)) for (const k in s.upgrades) if (num(raw.shop[k], 0) > 0) s.shop[k] = Math.floor(num(raw.shop[k], 0, 0, UPGRADE_LEVELS));
    s.paints = [...new Set(['red'].concat(strings(raw.paints)))];
    s.album = strings(raw.album);
    s.parcels = strings(raw.parcels);
    if (isObj(raw.endless)) for (const r in raw.endless) if (isObj(raw.endless[r])) { s.endless[r] = {}; for (const d of DIFFICULTIES) s.endless[r][d] = num(raw.endless[r][d], 0); }
    if (isObj(raw.seen)) for (const k in raw.seen) if (raw.seen[k]) s.seen[k] = true;
    s.cheated = !!raw.cheated;
    s.openTo = Math.floor(num(raw.openTo, 0, 0, 7));       // the cheat Alt+1…7: regions open without playing
    return s;
  }

  let data = fresh();
  const api = {
    get data() { return data; },
    load() {
      let raw = null;
      try { raw = JSON.parse(read(SAVE_KEY)); } catch (e) { /* broken: a fresh start */ }
      data = clean(raw);
      return data;
    },
    write() { return write(SAVE_KEY, JSON.stringify(data)); },
    clean,
    // a new game keeps the settings, not the progress
    reset() {
      const old = data;
      data = fresh();
      for (const k of ['difficulty', 'sound', 'music', 'lang']) data[k] = old[k];
      try {
        Object.keys(localStorage).filter((k) => k.startsWith(GHOST_KEY)).forEach((k) => localStorage.removeItem(k));
      } catch (e) { /* no storage */ }
      api.write();
    },

    // ---------- the deliveries ----------
    // delivered on any difficulty
    isDone(id) { return !!data.done[id]; },
    stars(id, d = data.difficulty) { const r = data.done[id] && data.done[id][d]; return r ? r.stars : [false, false, false]; },
    // the most stars of a delivery on any difficulty, for the map
    bestStars(id) {
      let best = [false, false, false];
      for (const d of DIFFICULTIES) { const s = api.stars(id, d); if (s.filter(Boolean).length > best.filter(Boolean).length) best = s; }
      return best;
    },
    totalStars() { return Object.keys(data.done).reduce((n, id) => n + api.bestStars(id).filter(Boolean).length, 0); },
    // a finished run: the stars add up over the tries, the best time stays; returns { newStars:[b,b,b], record }
    record(id, d, stars, time) {
      const was = (data.done[id] && data.done[id][d]) || { stars: [false, false, false], time: 0 };
      const out = { newStars: stars.map((s, i) => s && !was.stars[i]), record: !was.time || time < was.time };
      data.done[id] = data.done[id] || {};
      data.done[id][d] = { stars: stars.map((s, i) => s || was.stars[i]), time: out.record ? Math.round(time * 10) / 10 : was.time };
      return out;
    },

    // ---------- the ghosts: [[x, y, a], …] at 10 Hz ----------
    ghost(id, d) {
      try { const g = JSON.parse(read(GHOST_KEY + id + '.' + d)); return Array.isArray(g) && g.length > 5 && Array.isArray(g[0]) ? g : null; } catch (e) { return null; }
    },
    setGhost(id, d, points) { write(GHOST_KEY + id + '.' + d, JSON.stringify(points)); },
    // the best run on an endless road. road: a number made from the road itself; a ghost of another road (an update changed it) is void
    roadGhost(region, d, road) {
      try { const g = JSON.parse(read(GHOST_KEY + 'endless-' + region + '.' + d)); return g && g.road === road && Array.isArray(g.points) && g.points.length > 5 ? g : null; } catch (e) { return null; }
    },
    setRoadGhost(region, d, road, build, points) { write(GHOST_KEY + 'endless-' + region + '.' + d, JSON.stringify({ road, build, points })); }
  };
  api.load();
  return api;
})();
