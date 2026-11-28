'use strict';

// Dev Life — fixture: the dorm in 2010 (spec/plan.md › Rules 5). A hand-written sample state built from the contract
// (spec/contracts.md › Fixtures): Wednesday 13 October 2010, 21:00, the first autumn semester — Alex, 18, studies at the
// small dorm desk on the old 2006 laptop, Max is the roommate, no stipend yet: the parents' help (Modest) and the savings.
// The render and UI tracks draw it before the sim exists. A function, so every call gives a fresh copy:
//   Node:    const ctx = require('../sim-files').load({ fixtures: true }); ctx.run("S = FIXTURES['dorm-2010']()")
//   browser: a tools/cdp.js steps file: await ev(fs.readFileSync('dev-life/tools/fixtures/dorm-2010.js', 'utf8'));
//            await ev("S = FIXTURES['dorm-2010'](); Scene.frame(S, 0)")
// Ids it uses that data/ does not define yet are listed in spec/contracts.md › Fixtures.

(globalThis.FIXTURES = globalThis.FIXTURES || {})['dorm-2010'] = function () {
  const s = State.newLife({ seed: 2010, name: 'Alex', background: 'modest', dreams: ['dream-pc', 'family', 'talk'] });
  const at = (y, m, d, h) => Cal.hourOf(y, m, d, h || 0);
  s.hour = at(2010, 10, 13, 21);
  s.frac = 0.5;
  s.rng = Rng.seed('dorm-2010-now');
  s.now = { act: 'study', until: at(2010, 10, 13, 23), place: 'home', vignette: null, detail: 'prog-basics' };

  Object.assign(s.meters, { energy: 48, rest: 66, fitness: 58, health: 84, back: 68, mood: 72, calm: 60, spark: 81, friends: 52 });
  s.body.sleepDebt = 3;
  s.calc = { focus: 0.86, weightBand: 'ok', burnoutHot: false, weekly: { energy: -1, rest: -2, fitness: -1, back: -2, mood: 1, friends: 3, spark: 1 } };
  s.hero.weightKg = 71.2;

  s.money.cash = 3550;
  s.money.fixed = [
    { id: 'rent', kind: 'rent', amount: 3000, ref: 'dorm' },
    { id: 'food', kind: 'food', amount: 1800, ref: 'canteen' },
    { id: 'phone', kind: 'phone', amount: 150, ref: null },
    { id: 'transport', kind: 'transport', amount: 300, ref: 'student-pass' }
  ];
  s.money.month = { ym: '2010-10', in: { parents: 4500 }, out: { rent: 3000, food: 800, phone: 150, transport: 300, fun: 300 } };
  s.money.history = [{ ym: '2010-09', in: { parents: 4500 }, out: { rent: 3000, food: 1800, phone: 150, transport: 300, books: 1200, fun: 450 }, cash: 3600, worth: 3600 }];

  s.skills.fund = { lvl: 1, xp: 140, best: 1, used: at(2010, 10, 13, 20) };
  s.skills.hardware = { lvl: 0, xp: 60, best: 0, used: at(2010, 10, 12, 16) };
  s.skills.english.used = at(2010, 10, 11, 10);

  s.uni.subjects = [
    { id: 'prog-basics', progress: 34, attendance: 96, grade: null, tries: 0 },
    { id: 'calculus', progress: 22, attendance: 88, grade: null, tries: 0 },
    { id: 'discrete', progress: 25, attendance: 92, grade: null, tries: 0 },
    { id: 'architecture', progress: 28, attendance: 100, grade: null, tries: 0 },
    { id: 'english', progress: 30, attendance: 80, grade: null, tries: 0 }
  ];
  s.uni.clubs = ['it-club'];
  s.people.friends[0].bond = 58;

  s.events.seen = { 'welcome-week': 1, 'club-fair': 1 };
  s.events.last = { 'welcome-week': at(2010, 9, 1, 9), 'club-fair': at(2010, 9, 3, 12) };
  s.events.feed = [
    { h: at(2010, 9, 1, 9), k: 'card', t: 'The first day at the university', p: {} },
    { h: at(2010, 9, 3, 12), k: 'card', t: 'You joined the IT club', p: {} },
    { h: at(2010, 10, 1, 9), k: 'money', t: "Parents' help +{n}", p: { n: 4500 } },
    { h: at(2010, 10, 9, 22), k: 'skill', t: '{skill} XP +{n}', p: { skill: 'fund', n: 40 } }
  ];
  s.goals.wheel = { career: 2, money: 2, health: 7, mind: 7, love: 2, friends: 5, growth: 5, home: 3 };
  s.log.hours = { sleep: 300, classes: 186, study: 110, friends: 95, hobby: 120, sport: 14, chores: 64, commute: 20, family: 6 };
  s.log.money = { in: 9000, out: 11450 };
  return s;
};
