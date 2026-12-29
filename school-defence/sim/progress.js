'use strict';

// School Defence — the campaign: stars, upgrades, what is open (spec/contracts.md › Progress). Works on a plain object
// that core/storage.js saves; every function takes it as its first argument.
// Two optional fields are for the cheats Shift+9 and Shift+0 and are never saved: p.allOpen, p.extraStars.

const Progress = {
  empty() {
    return {
      v: 1, name: 'Alex', look: 'boy', stars: { easy: {}, medium: {}, hard: {} }, upgrades: {},
      loadout: { posts: [], teachers: [] }, hints: {}, seen: { zombies: {}, intro: false, ending: false }, hintsOff: false
    };
  },

  // the best stars of a day on any difficulty, 0 when it was never won
  best(p, day) { return Math.max(p.stars.easy[day] || 0, p.stars.medium[day] || 0, p.stars.hard[day] || 0); },
  nextDay(p) {
    for (let day = 1; day <= DAY_COUNT; day++) if (!this.best(p, day)) return day;
    return DAY_COUNT + 1;
  },
  isOpen(p, day) { return !!p.allOpen || day <= this.nextDay(p); },
  // how much of the vaccine is ready
  vaccine(p) { return (this.nextDay(p) - 1) / DAY_COUNT; },

  starsTotal(p) {
    let n = p.extraStars || 0;
    for (let day = 1; day <= DAY_COUNT; day++) n += this.best(p, day);
    return n;
  },
  starsFree(p) {
    let n = this.starsTotal(p);
    for (const id of UPGRADE_IDS) if (p.upgrades[id]) n -= UPGRADES[id].stars;
    return n;
  },

  openPosts(p, day) { return POST_IDS.filter((id) => (p && p.allOpen) || POSTS[id].opens <= day); },
  openTeachers(p, day) { return TEACHER_IDS.filter((id) => (p && p.allOpen) || TEACHERS[id].opens <= day); },
  maxLevel(day) { return LEVEL_DAYS.filter((d) => d <= day).length; },
  masteriesOpen(day) { return day >= MASTERY_DAY; },
  // the kinds of zombies that come on a day, in the order they come (for the briefing)
  dayZombies(day) {
    const kinds = [];
    for (const wave of DAYS[day].waves) for (const g of wave) if (!kinds.includes(g.kind)) kinds.push(g.kind);
    if (DAYS[day].boss && !kinds.includes(DAYS[day].boss)) kinds.push(DAYS[day].boss);
    return kinds;
  },

  // the posts and teachers that go into a day: the pick (or the last one) as far as it is open, filled up with the newest
  loadout(p, day, pick) {
    const choose = (open, wanted, max) => {
      if (open.length <= max) return open.slice();
      const ids = (wanted || []).filter((id, i, all) => open.includes(id) && all.indexOf(id) === i).slice(0, max);
      for (let i = open.length - 1; i >= 0 && ids.length < max; i--) if (!ids.includes(open[i])) ids.push(open[i]);
      return open.filter((id) => ids.includes(id));
    };
    const from = pick || p.loadout || {};
    return {
      posts: choose(this.openPosts(p, day), from.posts, day >= LOADOUT_POSTS_DAY || p.allOpen ? LOADOUT_POSTS : POST_IDS.length),
      teachers: choose(this.openTeachers(p, day), from.teachers, day >= LOADOUT_TEACHERS_DAY || p.allOpen ? LOADOUT_TEACHERS : TEACHER_IDS.length)
    };
  },

  has(p, id) { return !!p.upgrades[id]; },
  canBuy(p, id) {
    const u = UPGRADES[id], day = this.nextDay(p);
    if (!u) return refuse('There is no such upgrade');
    if (p.upgrades[id]) return refuse('Already bought');
    if (!p.allOpen && day < UPGRADES_DAY) return refuse('Opens on day {day}', { day: UPGRADES_DAY });
    if (u.teacher && !p.allOpen && TEACHERS[u.teacher].opens > day) return refuse('Opens on day {day}', { day: TEACHERS[u.teacher].opens });
    if (u.needs && !p.upgrades[u.needs]) return refuse('Buy the one before it first');
    const short = u.stars - this.starsFree(p);
    if (short > 0) return refuse('{n} stars short', { n: short });
    return { ok: true };
  },
  buy(p, id) {
    const can = this.canBuy(p, id);
    if (can.ok) p.upgrades[id] = true;
    return can;
  },
  reset(p) { p.upgrades = {}; },

  // after a won day: keeps the best stars. Returns { newBest, reward }: the reward only for the first win of the day
  finish(p, day) {
    const r = day && day.result;
    if (!r || !r.won || day.cheated) return { newBest: false, reward: null };
    const before = this.best(p, day.day), stars = p.stars[day.difficulty];
    stars[day.day] = Math.max(stars[day.day] || 0, r.stars);
    return { newBest: r.stars > before, reward: before ? null : day.def.reward };
  }
};
