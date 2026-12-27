'use strict';

// City Builder — what the browser remembers: the saved city, the records, the difficulty and
// the kind of map last picked. Every key starts with "cityBuilder." (the origin is shared with the other games).
// Used by game.js (save, continue), sim/city.js (records on a milestone) and ui/screens.js.

const SAVE_KEY = 'cityBuilder.save.v1';
const RECORDS_KEY = 'cityBuilder.records.v9';    // v1 … v6: months under older rules (no newcomers; no crowds; five titles; no harbour, hotels, offices, towers, wishes; one kind of map, no word about nature; no festivals, a Capital of 12 000), v7: not told apart by the kind of map, v8: a Capital of 14 500 with three landmarks and no World Fair; all left in the browser
const DIFFICULTY_KEY = 'cityBuilder.difficulty';
const MAP_KEY = 'cityBuilder.map';

const Storage = {
  get(key) { try { return localStorage.getItem(key); } catch (e) { return null; } },
  set(key, v) { try { localStorage.setItem(key, v); return true; } catch (e) { return false; } },
  remove(key) { try { localStorage.removeItem(key); } catch (e) { /* storage blocked */ } },

  // ---------- the city ----------
  saveCity(c) {
    if (!c) return;
    const data = Object.assign({}, c, {
      terrain: Array.from(c.terrain).join(''),
      road: Array.from(c.road).join(''),
      flood: c.flood ? Object.assign({}, c.flood, { dist: Array.from(c.flood.dist).join(',') }) : null
    });
    this.set(SAVE_KEY, JSON.stringify(data));
  },
  loadCity() {
    const raw = this.get(SAVE_KEY);
    if (!raw) return null;
    try {
      const d = JSON.parse(raw);
      const n = MAP_SIZE * MAP_SIZE;
      if (!d.terrain || d.terrain.length !== n) return null;
      d.terrain = Uint8Array.from(d.terrain, (ch) => +ch);
      d.road = Uint8Array.from(d.road, (ch) => +ch);
      d.stats = Object.assign({ population: 0, draw: 0, turnedAway: 0 }, d.stats);   // a city saved before the newcomers
      for (const b of d.buildings) b.up = Number(b.up) || 0;                 // … or while a building had one upgrade: true is 1
      // a city of the five titles: the last of them, Metropolis, has kept its name and is the sixth of seven now
      if (!d.titledAt) { d.titledAt = []; if (d.milestone === 4) d.milestone = MILESTONES.findIndex((m) => m.id === 'metropolis'); }
      if (!MAP_KINDS.includes(d.mapKind)) d.mapKind = 'river';                // the only kind there was
      if (d.safeFrom === undefined) d.safeFrom = d.month;                     // before the stars nobody counted: from now on
      if (d.flood) d.flood.dist = Int8Array.from(d.flood.dist.split(','), (v) => +v);
      return d;
    } catch (e) {
      return null;
    }
  },
  hasCity() { return !!this.get(SAVE_KEY); },
  clearCity() { this.remove(SAVE_KEY); },

  // ---------- difficulty ----------
  difficulty() {
    const d = this.get(DIFFICULTY_KEY);
    return DIFFICULTY[d] ? d : 'medium';
  },
  setDifficulty(d) { this.set(DIFFICULTY_KEY, d); },

  // ---------- the kind of map last picked: one of MAP_KINDS or 'random' ----------
  mapKind() {
    const k = this.get(MAP_KEY);
    return MAP_KINDS.includes(k) ? k : 'random';
  },
  setMapKind(k) { this.set(MAP_KEY, k); },

  // ---------- records: per kind of map and difficulty, the fewest months to each milestone, the biggest population and the most stars held at once ----------
  // { [mapKind]: { [difficulty]: { [milestone id]: months, maxPop, stars, helped: { [one of these]: how often the region helped } } } }
  records() {
    try { return JSON.parse(this.get(RECORDS_KEY)) || {}; } catch (e) { return {}; }
  },
  // may this city set records? not a cheated one, nor one started under older rules
  counts(c) { return !c.cheated && c.rules === RULES_VERSION; },
  recordsOf(all, kind, difficulty) { const k = all[kind] = all[kind] || {}; return k[difficulty] = k[difficulty] || {}; },
  // `helped`: how often the region had to help the city; kept beside the figures (r.helped).
  // Returns { best, isNew } for the milestone just reached
  recordMilestone(kind, difficulty, id, months, helped) {
    const all = this.records(), r = this.recordsOf(all, kind, difficulty), best = r[id];
    const isNew = best === undefined || months < best;
    if (isNew) this.putRecord(all, r, id, months, helped);
    return { best: isNew ? months : best, isNew };
  },
  recordPopulation(kind, difficulty, pop, helped) { this.recordMost(kind, difficulty, 'maxPop', pop, helped); },
  recordStars(kind, difficulty, n, helped) { if (n) this.recordMost(kind, difficulty, 'stars', n, helped); },
  recordMost(kind, difficulty, id, n, helped) {
    const all = this.records(), r = this.recordsOf(all, kind, difficulty);
    if (!(r[id] >= n)) this.putRecord(all, r, id, n, helped);
  },
  putRecord(all, r, id, value, helped) {
    r[id] = value;
    if (helped) (r.helped = r.helped || {})[id] = helped;
    else if (r.helped) delete r.helped[id];
    this.set(RECORDS_KEY, JSON.stringify(all));
  },
  clearRecords() { this.remove(RECORDS_KEY); }
};
