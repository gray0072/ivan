'use strict';

// ============================================================
// Aeropilot — the pilot's progress: stars, coins, upgrades, paints,
// feathers and records, kept in localStorage (flightSimulator.save).
// stars[id]: the best of all levels, it opens the next mission;
// log[id][level]: { stars, met, score, time }, the pilot's log.
// Unknown fields of a newer version are kept. A cheated run saves
// nothing; after the coins cheat nothing is saved until the page
// is opened again (`frozen`).
// ============================================================

const Progress = {
  KEY: 'flightSimulator.save',
  data: { stars: {}, log: {}, coins: 0, upgrades: {}, paint: 'yellow', paints: ['yellow'], feathers: [], records: {} },
  frozen: false,

  load() {
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(this.KEY)); } catch (e) { /* no storage or broken: a new pilot */ }
    if (!saved || typeof saved !== 'object') return;
    for (const k of Object.keys(saved)) {
      const d = this.data[k], v = saved[k];
      // a broken field must not break the game: it keeps its empty value
      if (d === undefined || (typeof v === typeof d && v !== null && Array.isArray(v) === Array.isArray(d))) this.data[k] = v;
    }
    this.mend();
  },
  // a save of an older version or a damaged one: whatever is not what it should be is empty, the rest stays
  mend() {
    const d = this.data, plain = (o) => !!o && typeof o === 'object' && !Array.isArray(o), num = (v) => (typeof v === 'number' && isFinite(v) && v > 0 ? v : 0);
    d.coins = Math.floor(num(d.coins));
    for (const id of Object.keys(d.stars)) if (!(d.stars[id] = Math.min(3, Math.floor(num(d.stars[id]))))) delete d.stars[id];
    for (const id of Object.keys(d.log)) {
      if (!plain(d.log[id])) { delete d.log[id]; continue; }
      for (const level of DIFFICULTIES) {
        const e = d.log[id][level];
        if (!plain(e)) { delete d.log[id][level]; continue; }
        e.met = [0, 1].map((i) => Array.isArray(e.met) && e.met[i] === true);
        e.stars = 1 + e.met.filter(Boolean).length;
        e.score = num(e.score); e.time = num(e.time);
        d.stars[id] = Math.max(d.stars[id] || 0, e.stars);
      }
    }
    for (const k of Object.keys(d.records)) if (!plain(d.records[k])) delete d.records[k];
    d.feathers = d.feathers.filter((n) => typeof n === 'number');
  },
  save() {
    if (this.frozen || (G.cheated && G.mode !== 'menu')) return;
    try { localStorage.setItem(this.KEY, JSON.stringify(this.data)); } catch (e) { /* private mode */ }
  },

  // ---------- the workshop ----------
  level(id) { return clamp(Math.floor(+this.data.upgrades[id]) || 0, 0, 3); },
  price(u) { return u.prices[this.level(u.id)]; },        // undefined: all bought
  spend(n) {
    if (this.data.coins < n) return false;
    this.data.coins -= n;
    return true;
  },
  buyUpgrade(u) {
    const n = this.price(u);
    if (n === undefined || !this.spend(n)) return false;
    this.data.upgrades[u.id] = this.level(u.id) + 1;
    this.save();
    return true;
  },
  hasPaint(id) { return id === 'yellow' || this.data.paints.includes(id) || this.earned(PAINTS.find((p) => p.id === id)); },
  // the conditions of the paints that are earned (need: { kind, n } in data/upgrades.js): how much of it is there
  NEEDS: {
    medium: () => Progress.finished('medium'),
    hard: () => Progress.finished('hard'),
    stars: () => Progress.stars(),
    stamps: () => (typeof Daily === 'undefined' ? 0 : Daily.stamps().length),
    feathers: () => Progress.data.feathers.length,
    hardStars: () => MISSIONS.reduce((n, m) => n + Progress.starsOn(m.id, 'hard'), 0)
  },
  need(p) { const f = this.NEEDS[p.need.kind]; return [f ? Math.min(p.need.n, f()) : 0, p.need.n]; },     // [have, of]
  earned(p) { if (!p || !p.need) return false; const [have, of] = this.need(p); return have >= of; },
  // the paints earned just now: call it after anything that can earn one
  winPaints() {
    const won = PAINTS.filter((p) => this.earned(p) && !this.data.paints.includes(p.id));
    for (const p of won) this.data.paints.push(p.id);
    return won;
  },
  // the paint to earn next: the one with the largest part done
  nextPaint() {
    const part = (p) => { const [have, of] = this.need(p); return have / of; };
    return PAINTS.filter((p) => p.need && !this.hasPaint(p.id)).reduce((a, p) => (!a || part(p) > part(a) ? p : a), null);
  },
  // buys the paint when it is not owned yet, and puts it on
  usePaint(p) {
    if (!this.hasPaint(p.id)) {
      if (p.need || !this.spend(p.price)) return false;
      this.data.paints.push(p.id);
    }
    this.data.paint = p.id;
    this.save();
    return true;
  },
  // the upgrade to save for now: the cheapest one left
  nextUpgrade() {
    let best = null;
    for (const u of UPGRADES) if (this.price(u) !== undefined && (!best || this.price(u) < this.price(best))) best = u;
    return best;
  },
  // the upgrades bought, put on the plane before a flight
  fitPlane() {
    P.engine = P.boostTank = P.gunRate = P.gunDmg = P.aim = 1;
    let hearts = 0;
    for (const u of UPGRADES) {
      const v = u.values[this.level(u.id)];
      if (u.key === 'hp') hearts = v; else P[u.key] = v;
    }
    P.hpMax = G.D.hp + hearts;
  },

  // ---------- the missions ----------
  logOf(id, level) { const l = this.data.log[id]; return (l && l[level]) || null; },
  starsOn(id, level) { const e = this.logOf(id, level); return e ? e.stars : 0; },
  // the missions finished on this level or a harder one
  finished(level) { return MISSIONS.filter((m) => DIFFICULTIES.slice(DIFFICULTIES.indexOf(level)).some((d) => this.logOf(m.id, d))).length; },

  // a mission counts for the easiest level it was flown on (G.paid): the last landing on Hard does not make it a hard one.
  // run: { met: [goal 1, goal 2], score, time }. Goals add up from flight to flight, points and time are the best of each.
  // Returns { stars: collected on this level now, coins, was: the log before (null: the first time), newScore, newTime: beaten records,
  // paints: earned with it }. The coins found on the way (G.stats.coins) are added by Mission
  missionDone(m, run) {
    const level = G.paid || G.difficulty, was = this.logOf(m.id, level), met = run.met.map((x, i) => !!x || (!!was && was.met[i]));
    if (G.cheated) return { stars: 1 + run.met.filter(Boolean).length, coins: 0, was: null, newScore: false, newTime: false, paints: [] };
    const stars = 1 + met.filter(Boolean).length, best = this.data.stars[m.id] || 0;
    const fresh = Math.max(0, stars - best), again = Math.max(0, stars - (was ? was.stars : 0) - fresh);
    const coins = Math.round(((fresh + again * STAR_AGAIN) * STAR_COINS + REPLAY_COINS) * DIFFICULTY[level].coins) + Math.min(POP_COINS_MAX, (G.stats && G.stats.pops) || 0);
    const newScore = !!was && run.score > was.score, newTime = !!was && was.time > 0 && run.time < was.time;
    const log = this.data.log[m.id] = this.data.log[m.id] || {};
    log[level] = Object.assign({}, was, { stars, met, score: Math.max(run.score, was ? was.score : 0), time: was && was.time ? Math.min(run.time, was.time) : run.time });
    this.data.stars[m.id] = Math.max(best, stars);
    this.data.coins += coins;
    const paints = this.winPaints();
    this.save();
    return { stars, coins, was, newScore, newTime, paints };
  },
  open(i) { return i === 0 || (i < MISSIONS.length && !!this.data.stars[MISSIONS[i - 1].id]); },
  stars() { return MISSIONS.reduce((n, m) => n + (this.data.stars[m.id] || 0), 0); },
  // the mission to fly now: the first one not finished, else the first without three stars on the chosen level, else the last
  nextMission() {
    return MISSIONS.find((m) => !this.data.stars[m.id]) || MISSIONS.find((m) => this.starsOn(m.id, G.difficulty) < 3) || MISSIONS[MISSIONS.length - 1];
  },
  storyDone() { return MISSIONS.every((m) => this.data.stars[m.id]); }
};
