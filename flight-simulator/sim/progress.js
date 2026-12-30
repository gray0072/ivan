'use strict';

// ============================================================
// Aeropilot — the pilot's progress: stars, coins, upgrades, paints,
// feathers and records, kept in localStorage (flightSimulator.save).
// Unknown fields of a newer version are kept. A cheated run saves
// nothing; after the coins cheat nothing is saved until the page
// is opened again (`frozen`).
// ============================================================

const Progress = {
  KEY: 'flightSimulator.save',
  data: { stars: {}, coins: 0, upgrades: {}, paint: 'yellow', paints: ['yellow'], feathers: [], records: {} },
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
  hasPaint(id) { return id === 'yellow' || this.data.paints.includes(id); },
  // buys the paint when it is not owned yet, and puts it on
  usePaint(p) {
    if (!this.hasPaint(p.id)) {
      if (!this.spend(p.price)) return false;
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
  // paid by the easiest level the mission was flown on (G.paid): the last landing on Hard does not make it a hard one
  // the coins found on the way (G.stats.coins) are added by Mission
  coinsFor(m, stars) {
    const had = this.data.stars[m.id] || 0, s = G.stats || {};
    return Math.round((Math.max(0, stars - had) * STAR_COINS + REPLAY_COINS) * DIFFICULTY[G.paid || G.difficulty].coins) + Math.min(POP_COINS_MAX, s.pops || 0);
  },
  missionDone(m, stars) {
    if (G.cheated) return 0;
    const coins = this.coinsFor(m, stars);
    this.data.stars[m.id] = Math.max(this.data.stars[m.id] || 0, stars);
    this.data.coins += coins;
    this.save();
    return coins;
  },
  open(i) { return i === 0 || (i < MISSIONS.length && !!this.data.stars[MISSIONS[i - 1].id]); },
  stars() { return MISSIONS.reduce((n, m) => n + (this.data.stars[m.id] || 0), 0); },
  // the mission to fly now: the first one not finished, else the first without three stars, else the last
  nextMission() {
    return MISSIONS.find((m) => !this.data.stars[m.id]) || MISSIONS.find((m) => this.data.stars[m.id] < 3) || MISSIONS[MISSIONS.length - 1];
  },
  storyDone() { return MISSIONS.every((m) => this.data.stars[m.id]); }
};
