'use strict';

// Dev Life — fixture: a family in 2025 (spec/plan.md › Rules 5). A hand-written sample state built from the contract
// (spec/contracts.md › Fixtures): Wednesday 18 June 2025, 19:00, chapter 5 — Alex, 32, a team lead at a product
// company (hybrid, a company laptop), married to Sam, their daughter Mia is one, Byte the cat; an own flat with a
// mortgage and a study with a door; the 2020 build of spec/computer.md, off a waiting list in 2021; AI tools level 4. A function, so every call gives a fresh copy
// (usage: tools/fixtures/dorm-2010.js). Ids data/ does not define yet: spec/contracts.md › Fixtures.

(globalThis.FIXTURES = globalThis.FIXTURES || {})['family-2025'] = function () {
  const s = State.newLife({ seed: 2025, name: 'Alex', background: 'modest', dreams: ['family', 'home', 'lead35'] });
  const at = (y, m, d, h) => Cal.hourOf(y, m, d, h || 0);
  s.hour = at(2025, 6, 18, 19);
  s.frac = 0.2;
  s.chapter = 5;
  s.rng = Rng.seed('family-2025-now');
  s.now = { act: 'family', until: at(2025, 6, 18, 21), place: 'home', vignette: null, detail: 'play' };

  Object.assign(s.meters, { energy: 44, rest: 47, fitness: 55, health: 74, back: 71, mood: 74, calm: 58, spark: 62, friends: 41, love: 78 });
  s.body.sleepDebt = 7;
  s.body.burnout = 31;
  s.body.sports = { running: { since: at(2015, 5, 2), hoursYear: 40 }, yoga: { since: at(2021, 2, 1), hoursYear: 26 } };
  s.body.checkup = at(2024, 11, 5);
  s.calc = { focus: 0.92, weightBand: 'ok', burnoutHot: false, weekly: { energy: -1, rest: -3, fitness: 1, back: 1, mood: 2, love: 1, kids: 3, friends: -1 } };
  s.hero.weightKg = 77.8;
  s.hero.glasses = true;
  s.routine.plans.weekday = { sleep: 7, classes: 0, work: 8, commute: 0.5, study: 0.5, side: 0, sport: 0.5, family: 3, friends: 0.5, hobby: 1, chores: 3 };
  s.routine.plans.weekend = { sleep: 8.5, classes: 0, work: 0, commute: 0, study: 1, side: 0.5, sport: 1.5, family: 7, friends: 1.5, hobby: 1, chores: 3 };
  s.routine.choices = { learn: 'ai', method: 'free', uniShare: 0, sport: 'yoga', hobby: 'reading', side: 'blog' };

  s.money.priceIndex = 1.34;
  s.money.cash = 48200;
  s.money.savings = 150000;
  s.money.fund = 420000;
  s.money.mortgage = { principal: 2300000, rate: 0.035, monthly: 13500, left: 300, home: 'own-flat-3' };   // bought 2021, ≈ 2 870 000, 15 % down
  s.money.fixed = [
    { id: 'mortgage', kind: 'home', amount: 13500, ref: 'own-flat-3' },
    { id: 'utilities', kind: 'home', amount: 3000, ref: null },
    { id: 'food', kind: 'food', amount: 6800, ref: 'cooking' },
    { id: 'kindergarten', kind: 'kids', amount: 1600, ref: 'mia' },
    { id: 'transport', kind: 'transport', amount: 1000, ref: 'transit-pass' },
    { id: 'internet', kind: 'sub', amount: 450, ref: 'fiber-1000' },
    { id: 'gym', kind: 'sub', amount: 0, ref: 'perk' },
    { id: 'vet', kind: 'pet', amount: 300, ref: 'byte' },
    { id: 'insurance', kind: 'insurance', amount: 700, ref: null }
  ];
  s.money.month = { ym: '2025-06', in: {}, out: { mortgage: 13500, utilities: 3000, food: 3900, kindergarten: 1600, transport: 1000, internet: 450, vet: 300, insurance: 700, fun: 2400 } };   // the salaries come on the 25th
  s.money.history = [
    { ym: '2025-04', in: { salary: 50200, partner: 31900 }, out: { mortgage: 13500, utilities: 3200, food: 6900, kindergarten: 1600, transport: 1000, internet: 450, vet: 300, insurance: 700, fun: 5200 }, cash: 70000, worth: 625000 },
    { ym: '2025-05', in: { salary: 50200, partner: 31900 }, out: { mortgage: 13500, utilities: 2900, food: 6700, kindergarten: 1600, transport: 1000, internet: 450, vet: 1900, insurance: 700, fun: 6100 }, cash: 75050, worth: 645050 }
  ];
  s.money.shared = 'shared';

  const lv = (lvl, xp, best, used) => ({ lvl, xp, best: best || lvl, used: used === undefined ? at(2025, 6, 18, 16) : used });
  Object.assign(s.skills, {
    fund: lv(6, 200), web: lv(7, 300, 7), backend: lv(7, 450), mobile: lv(2, 0, 3, at(2017, 1, 10)), db: lv(6, 120),
    devops: lv(5, 380), data: lv(3, 260), gamedev: lv(1, 0, 1, at(2012, 6, 1)), security: lv(4, 90), hardware: lv(4, 100, 4, at(2021, 3, 6)),
    ai: lv(4, 520), english: lv(7, 150), comm: lv(6, 200), lead: lv(5, 410), product: lv(3, 220)
  });
  s.learn.queue = [{ skill: 'ai', target: 6, method: 'free' }];

  s.uni = Object.assign(s.uni, {
    status: 'graduated', year: 4, term: 'spring', phase: 'summer', subjects: [], avg: 4.4,
    stipend: { level: 'none', until: null }, parentsHelp: 0, diploma: { year: 2014, avg: 4.4, honours: false }
  });

  s.job = {
    id: 'o77', tpl: 'product-lead', kind: 'product', company: 'Northwave', title: 'lead',
    salary: 73000, hours: 8,             // before tax; ≈ 50 200 reaches the account overtime: 'sometimes', overtimePaid: false, where: 'hybrid', officeDays: 2, dist: 'inner',
    stack: [{ skill: 'backend', min: 6 }, { skill: 'lead', min: 4 }, { skill: 'ai', min: 3 }], nice: ['devops'],
    equipment: { kind: 'laptop', tier: 'top', model: 'macbook-pro-14-m3' }, stress: 0.55, growth: 0.6, novelty: 0.6, stability: 0.8,
    perks: ['gym', 'insurance', 'parental', 'learning'], team: 'friendly', needs: { diploma: true, master: false, english: 5 }, expires: null,
    performance: 71, since: at(2022, 2, 1, 9), nextReview: at(2025, 9, 1, 10)
  };
  s.career.history = [
    { title: 'intern', kind: 'product', company: 'Lumen Apps', from: at(2013, 7, 1), to: at(2014, 8, 31), why: 'hired' },
    { title: 'junior', kind: 'product', company: 'Lumen Apps', from: at(2014, 9, 1), to: at(2016, 8, 31), why: 'promoted' },
    { title: 'middle', kind: 'product', company: 'Lumen Apps', from: at(2016, 9, 1), to: at(2018, 4, 30), why: 'left' },
    { title: 'senior', kind: 'bigtech', company: 'Polar Cloud', from: at(2018, 5, 1), to: at(2022, 1, 31), why: 'left' }
  ];
  s.career.reputation = 58;
  s.career.talks = [{ id: 'meetup-2019', hour: at(2019, 11, 14) }];
  s.career.portfolio = [
    { kind: 'thesis', id: 'thesis-web', hour: at(2014, 6, 12) },
    { kind: 'opensource', id: 'oss-lib', hour: at(2017, 3, 1) },
    { kind: 'talk', id: 'meetup-2019', hour: at(2019, 11, 14) }
  ];
  s.market.demand = { web: 0.95, backend: 1.05, mobile: 0.95, devops: 1.2, data: 1.7, security: 1.3, ai: 1.8 };
  s.market.juniors = 0.6;

  s.home = Object.assign(s.home, {
    id: 'own-flat-3', since: at(2021, 5, 1), comfort: 72, furniture: ['double-bed', 'sofa', 'kids-cot', 'dining-table'],
    food: { fast: 0.1, cook: 0.7, canteen: 0.2, delivery: 0 }, coffee: 'machine', helpers: ['dishwasher', 'robot-vacuum'],
    commute: { dist: 'inner', means: 'bike' }
  });

  s.computer.machines = [{
    id: 'm4', model: null, kind: 'desktop', origin: 'built', since: at(2021, 3, 6), built: true,
    parts: { cpu: 'ryzen7-3700x', board: 'msi-b550-tomahawk', ram: ['gskill-ddr4-16g', 'gskill-ddr4-16g'], storage: ['samsung-980-pro-1t'],
      gpu: 'rtx-3070', psu: 'corsair-rm750x', case: 'fractal-meshify-c', cooler: 'noctua-nh-u12s', fans: ['noctua-a12x25'] },
    wear: {},
    perf: { build: 0.9, multi: 0.85, load: 1.0, gfx: 0.75, quiet: 0.9 }
  }];
  s.computer.main = 'm4';
  s.computer.backup = 'cloud';
  s.computer.ups = true;
  s.desk = {
    items: { desk: 'standing-desk', chair: 'ergonomic-chair', monitor: 'dual-27-qhd', arm: 'dual-arm', keyboard: 'mechanical-keyboard', mouse: 'vertical-mouse',
      lamp: 'desk-lamp', headphones: 'nc-headphones', webcam: 'webcam-1080' },
    extras: ['plant-big', 'plant-small', 'family-photo', 'cat-bed', 'shelf-books']
  };

  s.people.partner = { name: 'Sam', look: { body: 'b', skin: 3, hair: 'long', hairColor: 3, eyes: 1, beard: false }, stage: 'married', since: at(2015, 10, 3), met: 'party', job: { field: 'design', salary: 42000, hours: 7 } };
  s.people.kids = [{ id: 'mia', name: 'Mia', born: { y: 2024, m: 2, d: 10 }, look: { body: 'b', skin: 3, hair: 'short', hairColor: 3, eyes: 1, beard: false }, bond: 82 }];
  s.people.friends = [{ id: 'max', name: 'Max', bond: 52, since: at(2010, 9, 1) }, { id: 'dana', name: 'Dana', bond: 38, since: at(2013, 7, 1) }];
  s.people.pet = { kind: 'cat', name: 'Byte', since: at(2021, 9, 12) };
  s.flags = { firstPc: true, firstSalary: true, chatgpt: true, wedding: 'small' };

  s.events.feed = [
    { h: at(2025, 6, 2, 9), k: 'money', t: 'Salary +{n}', p: { n: 50200 } },
    { h: at(2025, 6, 10, 18), k: 'family', t: 'Mia said her first word', p: {} },
    { h: at(2025, 6, 16, 20), k: 'skill', t: '{skill} {from} → {to}', p: { skill: 'ai', from: 3, to: 4 } }
  ];
  s.goals.dreamsDone = ['family'];
  s.goals.chapter = { n: 5, career: null, health: 'done', life: 'done' };
  s.goals.stars = 11;
  s.goals.achievements = ['first-salary', 'first-pc', 'backup-saved', 'first-talk'];
  s.goals.wheel = { career: 7, money: 6, health: 6, mind: 6, love: 9, friends: 4, growth: 6, home: 7 };
  s.log = { from: at(2024, 8, 30), hours: { sleep: 2460, work: 1810, commute: 120, study: 210, sport: 140, family: 1610, friends: 220, hobby: 330, chores: 1090, side: 60 }, money: { in: 985000, out: 410000 }, sick: 6, cards: [], months: [] };
  return s;
};
