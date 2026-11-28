'use strict';

// Dev Life — fixture: a house in 2038 (spec/plan.md › Rules 5). A hand-written sample state built from the contract
// (spec/contracts.md › Fixtures): Saturday 2 October 2038, 10:00, chapter 7 (the *forecast* years) — Alex, 46, a
// remote architect, grey at the temples, a house with a garden and a home office with a door, Sam, Mia (14) and Leo
// (11), Byte the cat grown old; a compact AI workstation of 2036 and AR glasses on the desk; Mia's first-PC card
// is near. A function, so every call gives a fresh copy (usage: tools/fixtures/dorm-2010.js). Ids data/ does not
// define yet: spec/contracts.md › Fixtures.

(globalThis.FIXTURES = globalThis.FIXTURES || {})['house-2038'] = function () {
  const s = State.newLife({ seed: 2038, name: 'Alex', background: 'modest', dreams: ['family', 'home', 'teach'], look: { beard: true } });
  const at = (y, m, d, h) => Cal.hourOf(y, m, d, h || 0);
  s.hour = at(2038, 10, 2, 10);
  s.frac = 0.4;
  s.chapter = 7;
  s.rng = Rng.seed('house-2038-now');
  s.now = { act: 'sport', until: at(2038, 10, 2, 11), place: 'out', vignette: 'park', detail: 'running' };

  Object.assign(s.meters, { energy: 70, rest: 72, fitness: 63, health: 71, back: 66, mood: 76, calm: 70, spark: 58, friends: 55, love: 81 });
  s.body.sleepDebt = 1;
  s.body.burnout = 12;
  s.body.lessonUntil = null;
  s.body.sports = { running: { since: at(2015, 5, 2), hoursYear: 70 }, yoga: { since: at(2021, 2, 1), hoursYear: 30 } };
  s.body.checkup = at(2038, 3, 1);
  s.calc = { focus: 1.05, weightBand: 'ok', burnoutHot: false, weekly: { fitness: 1, mood: 1, kids: 1, spark: -1 } };
  s.hero.weightKg = 79.5;
  s.hero.glasses = true;
  s.routine.plans.weekday = { sleep: 7.5, classes: 0, work: 7, commute: 0, study: 1, side: 0.5, sport: 1, family: 3.5, friends: 0.5, hobby: 1, chores: 2 };
  s.routine.plans.weekend = { sleep: 8.5, classes: 0, work: 0, commute: 0, study: 1, side: 1, sport: 2, family: 6, friends: 2, hobby: 1.5, chores: 2 };
  s.routine.choices = { learn: 'lead', method: 'mentor', uniShare: 0, sport: 'running', hobby: 'reading', side: 'teach' };

  s.money.priceIndex = 1.74;
  s.money.cash = 162000;
  s.money.savings = 400000;
  s.money.fund = 2900000;
  s.money.mortgage = { principal: 3600000, rate: 0.03, monthly: 21000, left: 250, home: 'house-garden' };   // bought 2029, ≈ 5 200 000, 15 % down
  s.money.fixed = [
    { id: 'mortgage', kind: 'home', amount: 21000, ref: 'house-garden' },
    { id: 'utilities', kind: 'home', amount: 7000, ref: null },
    { id: 'food', kind: 'food', amount: 11000, ref: 'cooking' },
    { id: 'school', kind: 'kids', amount: 2600, ref: 'mia,leo' },
    { id: 'hobbies', kind: 'kids', amount: 1900, ref: 'mia,leo' },
    { id: 'robot', kind: 'sub', amount: 900, ref: 'home-robot' },
    { id: 'internet', kind: 'sub', amount: 600, ref: 'fiber-10g' },
    { id: 'insurance', kind: 'insurance', amount: 1300, ref: null }
  ];
  s.money.month = { ym: '2038-10', in: {}, out: { mortgage: 21000, utilities: 7000, food: 800, school: 2600, hobbies: 1900, robot: 900, internet: 600, insurance: 1300 } };   // the salaries come on the 25th
  s.money.history = [
    { ym: '2038-08', in: { salary: 75000, partner: 44000 }, out: { mortgage: 21000, utilities: 6200, food: 11800, hobbies: 1900, robot: 900, internet: 600, insurance: 1300, vacation: 38000 }, cash: 140000, worth: 3440000 },
    { ym: '2038-09', in: { salary: 75000, partner: 44000 }, out: { mortgage: 21000, utilities: 6800, food: 11000, school: 2600, hobbies: 1900, robot: 900, internet: 600, insurance: 1300, fun: 7800 }, cash: 198100, worth: 3498100 }
  ];

  const lv = (lvl, xp, best, used) => ({ lvl, xp, best: best || lvl, used: used === undefined ? at(2038, 10, 1, 15) : used });
  Object.assign(s.skills, {
    fund: lv(8, 100), web: lv(5, 0, 7, at(2031, 4, 1)), backend: lv(8, 200), mobile: lv(2, 0, 3, at(2017, 1, 10)), db: lv(7, 50),
    devops: lv(7, 300), data: lv(5, 150), gamedev: lv(1, 0, 1, at(2012, 6, 1)), security: lv(6, 220), hardware: lv(5, 80, 5, at(2036, 4, 12)),
    ai: lv(8, 400), english: lv(8, 0), comm: lv(8, 120), lead: lv(7, 330), product: lv(5, 60)
  });

  s.uni = Object.assign(s.uni, {
    status: 'graduated', year: 4, term: 'spring', phase: 'summer', subjects: [], avg: 4.4,
    stipend: { level: 'none', until: null }, parentsHelp: 0, diploma: { year: 2014, avg: 4.4, honours: false }
  });

  s.job = {
    id: 'o142', tpl: 'bigtech-architect', kind: 'bigtech', company: 'Polar Cloud', title: 'architect',
    salary: 124000, hours: 7,            // before tax; ≈ 75 000 reaches the account overtime: 'none', overtimePaid: false, where: 'remote', officeDays: 0, dist: 'out',
    stack: [{ skill: 'backend', min: 7 }, { skill: 'ai', min: 6 }, { skill: 'lead', min: 6 }], nice: ['security'],
    equipment: { kind: 'laptop', tier: 'top', model: null }, stress: 0.35, growth: 0.5, novelty: 0.55, stability: 0.85,
    perks: ['insurance', 'fourday', 'learning', 'conference'], team: 'distributed', needs: { diploma: true, master: false, english: 6 }, expires: null,
    performance: 78, since: at(2031, 3, 1, 9), nextReview: at(2039, 3, 1, 10)
  };
  s.career.history = [
    { title: 'intern', kind: 'product', company: 'Lumen Apps', from: at(2013, 7, 1), to: at(2014, 8, 31), why: 'hired' },
    { title: 'junior', kind: 'product', company: 'Lumen Apps', from: at(2014, 9, 1), to: at(2016, 8, 31), why: 'promoted' },
    { title: 'middle', kind: 'product', company: 'Lumen Apps', from: at(2016, 9, 1), to: at(2018, 4, 30), why: 'left' },
    { title: 'senior', kind: 'bigtech', company: 'Polar Cloud', from: at(2018, 5, 1), to: at(2022, 1, 31), why: 'left' },
    { title: 'lead', kind: 'product', company: 'Northwave', from: at(2022, 2, 1), to: at(2031, 2, 28), why: 'left' }
  ];
  s.career.reputation = 81;
  s.career.talks = [{ id: 'meetup-2019', hour: at(2019, 11, 14) }, { id: 'conf-2029', hour: at(2029, 5, 20) }, { id: 'uni-course-2036', hour: at(2036, 9, 1) }];
  s.market.demand = { web: 0.85, backend: 1.05, devops: 1.15, data: 1.6, security: 1.6, ai: 1.7, fund: 1.3, lead: 1.3 };
  s.market.juniors = 0.8;

  s.home = Object.assign(s.home, {
    id: 'house-garden', since: at(2029, 6, 1), comfort: 85, furniture: ['double-bed', 'big-sofa', 'kids-beds', 'dining-table', 'garden-swing'],
    food: { fast: 0.05, cook: 0.8, canteen: 0, delivery: 0.15 }, coffee: 'machine', helpers: ['dishwasher', 'home-robot'],
    commute: { dist: 'out', means: 'none' }
  });

  s.computer.machines = [{
    id: 'm7', model: null, kind: 'desktop', origin: 'built', since: at(2036, 4, 12), built: true,
    parts: { cpu: 'ryzen9-13950x', board: 'asus-proart-x1070', ram: ['kingston-ddr6-64g', 'kingston-ddr6-64g'], storage: ['samsung-1290-pro-8t'],
      gpu: 'rtx-8080', psu: 'seasonic-prime-1000', case: 'fractal-north-xl', cooler: 'noctua-nh-d17', fans: [] },   // invented models (forecast)
    wear: {},
    perf: { build: 1.1, multi: 1.2, load: 1.1, gfx: 1.0, quiet: 1.0 }
  }];
  s.computer.main = 'm7';
  s.computer.backup = 'nas';
  s.computer.ups = true;
  s.desk = {
    items: { desk: 'standing-desk', chair: 'top-ergonomic-chair', monitor: 'ar-glasses', arm: null, keyboard: 'split-keyboard', mouse: 'vertical-mouse',
      lamp: 'window-place', headphones: 'nc-headphones', webcam: 'webcam-4k' },
    extras: ['plant-big', 'plant-big', 'family-photo', 'cat-bed', 'shelf-books', 'whiteboard', 'acoustic-panels']
  };

  s.people.partner = { name: 'Sam', look: { body: 'b', skin: 3, hair: 'long', hairColor: 3, eyes: 1, beard: false }, stage: 'married', since: at(2015, 10, 3), met: 'party', job: { field: 'design', salary: 60000, hours: 7 } };
  s.people.kids = [
    { id: 'mia', name: 'Mia', born: { y: 2024, m: 2, d: 10 }, look: { body: 'b', skin: 3, hair: 'long', hairColor: 3, eyes: 1, beard: false }, bond: 74 },
    { id: 'leo', name: 'Leo', born: { y: 2027, m: 4, d: 3 }, look: { body: 'a', skin: 3, hair: 'short', hairColor: 1, eyes: 0, beard: false }, bond: 80 }
  ];
  s.people.friends = [{ id: 'max', name: 'Max', bond: 60, since: at(2010, 9, 1) }, { id: 'dana', name: 'Dana', bond: 45, since: at(2013, 7, 1) }];
  s.people.parents = { helped: { 6: true }, needs: null };
  s.people.pet = { kind: 'cat', name: 'Byte', since: at(2021, 9, 12) };
  s.flags = { firstPc: true, firstSalary: true, chatgpt: true, wedding: 'small', house: true, taughtCourse: true };

  s.events.feed = [
    { h: at(2038, 9, 25, 9), k: 'money', t: 'Salary +{n}', p: { n: 75000 } },
    { h: at(2038, 9, 28, 19), k: 'family', t: "Leo's school play", p: {} },
    { h: at(2038, 10, 1, 20), k: 'card', t: 'Mia asks to build her first PC', p: {} }
  ];
  s.goals.dreamsDone = ['family', 'home'];
  s.goals.chapter = { n: 7, career: null, health: null, life: null };
  s.goals.stars = 24;
  s.goals.achievements = ['first-salary', 'first-pc', 'backup-saved', 'first-talk', 'ten-years-sport'];
  s.goals.wheel = { career: 8, money: 8, health: 6, mind: 7, love: 9, friends: 6, growth: 7, home: 9 };
  s.log = { from: at(2038, 8, 30), hours: { sleep: 270, work: 160, study: 30, sport: 45, family: 150, friends: 30, hobby: 40, chores: 66, side: 20 }, money: { in: 119000, out: 90000 }, sick: 0, cards: [], months: [] };
  return s;
};
