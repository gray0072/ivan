'use strict';

// Dev Life — fixture: a flat in 2016 (spec/plan.md › Rules 5). A hand-written sample state built from the contract
// (spec/contracts.md › Fixtures): Monday 14 March 2016, 21:00 (the main screen of spec/screens.md) — Alex, 23, a junior
// web developer at a product company for a year and a half, lives alone in a rented studio, has built the first PC in
// 2012 from the 2011 sensible build of spec/computer.md (16 GB since 2014), is dating Sam, learns Backend with an online course in the evening. A function, so every call
// gives a fresh copy (usage: tools/fixtures/dorm-2010.js). Ids data/ does not define yet: spec/contracts.md › Fixtures.

(globalThis.FIXTURES = globalThis.FIXTURES || {})['flat-2016'] = function () {
  const s = State.newLife({ seed: 2016, name: 'Alex', background: 'modest', dreams: ['dream-pc', 'family', 'talk'] });
  const at = (y, m, d, h) => Cal.hourOf(y, m, d, h || 0);
  s.hour = at(2016, 3, 14, 21);
  s.frac = 0.67;
  s.chapter = 2;
  s.rng = Rng.seed('flat-2016-now');
  s.now = { act: 'study', until: at(2016, 3, 14, 22) + 0, place: 'home', vignette: null, detail: 'backend' };

  Object.assign(s.meters, { energy: 41, rest: 58, fitness: 52, health: 78, back: 49, mood: 66, calm: 55, spark: 70, friends: 47, love: 64 });
  s.body.sleepDebt = 5;
  s.body.burnout = 18;
  s.body.sports = { running: { since: at(2015, 5, 2), hoursYear: 22 } };
  s.calc = { focus: 0.8, weightBand: 'ok', burnoutHot: false, weekly: { energy: -2, rest: -3, fitness: 1, back: -4, calm: -1, spark: 2, love: 2 } };
  s.hero.weightKg = 74.5;
  s.routine.plans.weekday = { sleep: 7, classes: 0, work: 8, commute: 1, study: 1.5, side: 0, sport: 0.5, family: 0, friends: 1, hobby: 3, chores: 2 };
  s.routine.plans.weekend = { sleep: 9, classes: 0, work: 0, commute: 0, study: 2, side: 1, sport: 1.5, family: 0, friends: 4.5, hobby: 4, chores: 2 };
  s.routine.choices = { learn: 'backend', method: 'course', uniShare: 0, sport: 'running', hobby: 'games', side: 'opensource' };

  s.money.priceIndex = 1.12;
  s.money.cash = 48200;            // the top bar of spec/screens.md's main screen
  s.money.savings = 60000;
  s.money.fund = 39500;
  s.money.fixed = [
    { id: 'rent', kind: 'rent', amount: 6700, ref: 'rented-studio' },
    { id: 'food', kind: 'food', amount: 2300, ref: 'cooking' },
    { id: 'transport', kind: 'transport', amount: 790, ref: 'transit-pass' },
    { id: 'phone', kind: 'phone', amount: 250, ref: null },
    { id: 'internet', kind: 'sub', amount: 350, ref: 'internet-100' },
    { id: 'course', kind: 'sub', amount: 400, ref: 'course-backend' },
    { id: 'streaming', kind: 'sub', amount: 100, ref: null }
  ];
  s.money.month = { ym: '2016-03', in: {}, out: { rent: 6700, food: 1100, transport: 790, phone: 250, internet: 350, course: 400, streaming: 100, fun: 600 } };   // the salary comes on the 25th
  s.money.history = [
    { ym: '2016-01', in: { salary: 26400 }, out: { rent: 6700, food: 2400, transport: 790, phone: 250, internet: 350, fun: 2100, purchase: 2490 }, cash: 44780, worth: 142780 },
    { ym: '2016-02', in: { salary: 26400 }, out: { rent: 6700, food: 2300, transport: 790, phone: 250, internet: 350, course: 400, streaming: 100, fun: 1800 }, cash: 58490, worth: 157990 }
  ];

  const lv = (lvl, xp, best, used) => ({ lvl, xp, best: best || lvl, used: used === undefined ? at(2016, 3, 14, 17) : used });
  Object.assign(s.skills, {
    fund: lv(4, 300), web: lv(4, 520), backend: lv(3, 410), mobile: lv(1, 80, 2, at(2013, 5, 30)), db: lv(3, 150),
    devops: lv(1, 200), data: lv(1, 60, 1, at(2014, 1, 20)), gamedev: lv(1, 0, 1, at(2012, 6, 1)), security: lv(1, 90),
    hardware: lv(3, 40, 3, at(2015, 11, 20)), english: lv(5, 200), comm: lv(3, 300), lead: lv(0, 50, 0, null), product: lv(1, 30)
  });
  s.learn.queue = [{ skill: 'backend', target: 5, method: 'course' }, { skill: 'devops', target: 3, method: 'free' }];

  s.uni = Object.assign(s.uni, {
    status: 'graduated', year: 4, term: 'spring', phase: 'summer', subjects: [], avg: 4.4,
    stipend: { level: 'none', until: null }, parentsHelp: 0,
    diploma: { year: 2014, avg: 4.4, honours: false }, thesis: { topic: 'web', supervisor: 'strict', progress: 100, grade: 4 }
  });

  s.job = {
    id: 'o31', tpl: 'product-junior-web', kind: 'product', company: 'Lumen Apps', title: 'junior',
    salary: 34700, hours: 8,             // before tax; ≈ 26 400 reaches the account overtime: 'sometimes', overtimePaid: false, where: 'office', officeDays: 5, dist: 'inner',
    stack: [{ skill: 'web', min: 3 }, { skill: 'backend', min: 2 }], nice: ['devops'],
    equipment: { kind: 'byod', tier: null, minRamGB: 8 }, stress: 0.4, growth: 0.6, novelty: 0.5, stability: 0.85,
    perks: ['canteen', 'learning'], team: 'friendly', needs: { diploma: false, master: false, english: 3 }, expires: null,
    performance: 64, since: at(2014, 9, 1, 9), nextReview: at(2016, 3, 1, 10) + 24 * 30
  };
  s.career.history = [{ title: 'intern', kind: 'product', company: 'Lumen Apps', from: at(2013, 7, 1), to: at(2014, 8, 31), why: 'hired' }];
  s.career.reputation = 22;
  s.career.portfolio = [
    { kind: 'project', id: 'course-game', hour: at(2012, 5, 20) },
    { kind: 'thesis', id: 'thesis-web', hour: at(2014, 6, 12) }
  ];
  s.market.demand = { web: 1.3, backend: 1.15, mobile: 1.2, devops: 1.15, data: 1.1, security: 1.1 };

  s.home = Object.assign(s.home, {
    id: 'rented-studio', since: at(2014, 9, 15), comfort: 55, furniture: ['ikea-bed', 'small-sofa'],
    food: { fast: 0.3, cook: 0.4, canteen: 0.3, delivery: 0 }, coffee: 'instant', helpers: [], commute: { dist: 'inner', means: 'transit' }
  });

  s.computer.machines[0].perf = { build: 0.12, multi: 0.1, load: 0.1, gfx: 0.05, quiet: 0.4 };
  s.computer.machines.push({
    id: 'm2', model: null, kind: 'desktop', origin: 'built', since: at(2012, 8, 18), built: true,
    parts: { cpu: 'i5-2500k', board: 'asus-p8z68-v', ram: ['vengeance-ddr3-4g', 'vengeance-ddr3-4g', 'vengeance-ddr3-4g', 'vengeance-ddr3-4g'],
      storage: ['crucial-m4-128', 'wd-blue-1t'], gpu: 'radeon-hd-6870', psu: 'corsair-cx500', case: 'fractal-define-r3', cooler: 'cm-hyper-212-evo', fans: [] },
    wear: { 'wd-blue-1t': 0.3 },
    perf: { build: 0.85, multi: 1.05, load: 1.1, gfx: 0.7, quiet: 0.7 }
  });
  s.computer.main = 'm2';
  s.computer.backup = 'external';
  s.desk = {
    items: { desk: 'small-desk', chair: 'office-chair-basic', monitor: 'dell-u2414h', arm: null, keyboard: 'membrane-keyboard', mouse: 'basic-mouse',
      lamp: 'desk-lamp', headphones: 'closed-headphones', webcam: null },
    extras: ['plant-small', 'poster-space']
  };

  s.people.partner = { name: 'Sam', look: { body: 'b', skin: 3, hair: 'long', hairColor: 3, eyes: 1, beard: false }, stage: 'dating', since: at(2015, 10, 3), met: 'party', job: { field: 'design', salary: 30000, hours: 8 } };
  s.people.friends = [{ id: 'max', name: 'Max', bond: 61, since: at(2010, 9, 1) }, { id: 'dana', name: 'Dana', bond: 44, since: at(2013, 7, 1) }];
  s.people.mentor = 'dana';
  s.flags = { firstPc: true, firstSalary: true };

  s.events.feed = [
    { h: at(2016, 2, 25, 9), k: 'money', t: 'Salary +{n}', p: { n: 26400 } },
    { h: at(2016, 3, 5, 19), k: 'card', t: "Max's birthday: you went", p: {} },
    { h: at(2016, 3, 11, 22), k: 'skill', t: '{skill} {from} → {to}', p: { skill: 'web', from: 3, to: 4 } }
  ];
  s.goals.chapter = { n: 2, career: null, health: null, life: null };
  s.goals.stars = 2;
  s.goals.achievements = ['first-salary', 'first-pc'];
  s.goals.album = [{ year: 2011, event: 'first-session', place: 'uni', who: [] }, { year: 2012, event: 'first-pc', place: 'dorm', who: ['max'] },
    { year: 2013, event: 'internship', place: 'office', who: ['dana'] }, { year: 2014, event: 'graduation', place: 'uni', who: ['max'] },
    { year: 2015, event: 'first-job', place: 'office', who: [] }];
  s.goals.wheel = { career: 4, money: 4, health: 6, mind: 5, love: 5, friends: 5, growth: 6, home: 4 };
  s.log = { from: at(2015, 8, 30), hours: { sleep: 2310, work: 1520, commute: 190, study: 380, sport: 95, friends: 610, hobby: 1050, chores: 610, side: 40 }, money: { in: 290400, out: 172000 }, sick: 4, cards: [], months: [] };
  return s;
};
