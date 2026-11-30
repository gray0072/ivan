#!/usr/bin/env node
'use strict';

// Dev Life — tools/life-bot.js: runs lives headless in Node with a seed and a policy, prints a line a year (the
// date, the age, the money, the weight, the meters, the skills, the cards) and checks the design's promises that the
// core sim can already keep (SPEC.md › Testing): money whole and never below 0, every meter a number in 0..100, none
// stuck at 0 for more than LIMIT_ZERO_DAYS days in a row; with --twice the same seed runs twice in fresh contexts and
// must give the same life (the lines and the hash of the final state). Exits 1 on a failure. Owner: session 1 · track
// A (core sim); more policies and checks: session 2 · track A (Party student, the student's checks), session 4 ·
// track A (the rest).
//
// Usage: node dev-life/tools/life-bot.js [--policy nothing|balanced|party|jobonly|workaholic|learner|homebody|all] [--seed 1]
//                                        [--years 16] [--twice] [--difficulty medium] [--limit 120] [--quiet]
//   --policy     a policy below (default: all of them, one after the other)
//   --years      game years from the start (1 September 2010); a line at each 1 September
//   --twice      run each life twice and compare (determinism)
//   --limit      wall-clock seconds for the whole run (default 30 a game year, at least 120; past it the run stops with a failure)
//   --quiet      only the summary lines
//
// A line: date · age · cash, savings, net worth · the year's money in and out · days "tight" that year · weight and
// band · the meters (E energy, R rest, F fitness, H health, B back & eyes, M mood, C calm, S spark, Fr friends, L love)
// as the year's averages of the daily values · skill levels above 0 · cards answered so far. Then the lowest value
// of each meter over the life.
//
// Policies so far: nothing — "Do nothing": the default routine, the autopilot on, a card gets its `auto` choice (else
// its first allowed one); balanced — the Balanced preset, 60 % of the study hours to the university (all of them in an
// exam session), the rest to web, backend and databases in focus (they grow in turns), cards as Do nothing; as a student it takes a
// summer job each May and the best internship offered. tools/card-stats.js reuses the policies and life() (exported).
//
// The student years (session 2 · track A): party — "Party student": skips most classes (2 h of the timetable), no
// study, friends every evening, a café job; jobonly — "Student job, no study": attends the classes, no study, a café
// job. A `student` line per policy (the average grade, the exams and retakes, the sessions without a stipend, the
// months by stipend level, graduation, the first month 9 000 was put aside) and the checks of SPEC.md › Testing for
// the student years, once the run reaches September 2014: Do nothing graduates (retakes allowed); Balanced keeps
// at least the base stipend after the first session and can afford the first PC (9 000) before the 3rd year;
// Student job, no study loses the stipend at least once and still graduates; Party student ends with retakes, not
// expelled (on Medium); no policy ever leaves the university (on every level).
//
// The career (session 3 · track A): workaholic — "Workaholic": a balanced student; at work the Crunch preset (3 h of
// overtime a weekday), always open to offers and takes one that pays 5 % more (paid overtime counted) at the same title or higher, asks for a
// raise each year; learner — "Learner": the Study sprint preset, web, backend and databases in focus as a student,
// then a long list of skills in focus by an online course (the lowest first: Skills.target), a conference a year, open to offers only while the job
// grows little and takes the one that grows more; homebody — "Homebody": the Family first preset, never open to
// offers after the first job, says no to the lead and manager promotions. Do nothing and Balanced find a job through
// the autopilot. Each line gets the career column (title @ company kind, salary before tax, performance, reputation;
// `student` / `no job`), a `career` line per policy (the title and salary at 1 September 2016, 2020 and 2026, the
// share of days with a job since the job search began, the reviews, the salary earned after tax, the skill levels'
// sum, the worst salary against its band) and the checks: each month with a job, the salary within CAREER_BAND × its
// title's base of the year (spec/career.md › Salaries, × the difficulty's factor; not a freelancer's or a founder's);
// from 8 years on, a job at
// least 70 % of the days since graduation; Workaholic earns the most and Learner has the highest skills of the
// policies run (Medium).

const os = require('os');
const { load } = require('./sim-files');

const LIMIT_ZERO_DAYS = 30;
const NET_WORTH_CAP = 100e6;             // a sane net worth (nominal) never passed by any policy — an own app once compounded to 1e16
// the whole life's trade-offs (32 years on Medium; session 6, docs/balance/README.md): Workaholic burns out a few times
const WORK_BURNOUTS = [1, 5];
const MONEY_SPREAD_MIN = 2;              // the Money sector at 50: the policies' range at least this
const CAREER_BAND = [0.75, 1.25];        // a salary before tax within this × its title's base of the year (× the difficulty)
const CAREER_YEARS = [2016, 2020, 2026];  // the career line's moments (1 September)

// a policy's student moves, run after every step of the bot (at most a week): a summer job each May, the best internship
const STUDENT_SUMMER = "if (S.uni.status === 'studying') { const it = University.internship();" +
  " if (it && !it.taken && !it.result && it.offers.length) University.takeInternship(it.offers[0].id);" +
  " if (Cal.at(S.hour).m === 5 && !S.uni.job && !(it && it.taken && !it.result)) University.takeJob('cafe', 'summer'); }";

// the Balanced student in an exam session (or with an exam still to sit): every study hour to the university, as the
// University tab's chances suggest; back to 60 % for the skills in focus when the exams are over
const BALANCED_SESSION = " Bus.on('day', () => { if (S.uni.status !== 'studying') return;" +
  " const u = S.uni.phase === 'session' || S.uni.exams.length ? 1 : 0.6; if (S.routine.choices.uniShare !== u) Routine.choose('uniShare', u); });";

const POLICIES = {
  nothing: {
    name: 'Do nothing',
    setup: 'S.autopilot.on = true;'
  },
  balanced: {
    name: 'Balanced',
    setup: "S.autopilot.on = true; Routine.preset('balanced'); S.routine.choices.uniShare = 0.6; Skills.setFocus(['web', 'backend', 'db']);" +
      BALANCED_SESSION,
    student: STUDENT_SUMMER
  },
  party: {
    name: 'Party student',
    setup: "S.autopilot.on = true; Routine.set('weekday', 'classes', 2); Routine.set('weekday', 'study', 0); Routine.set('weekend', 'study', 0);" +
      " Routine.set('weekday', 'friends', 5); Routine.set('weekend', 'friends', 8); University.takeJob('cafe');"
  },
  jobonly: {
    name: 'Student job, no study',
    setup: "S.autopilot.on = true; Routine.set('weekday', 'study', 0); Routine.set('weekend', 'study', 0); University.takeJob('cafe');"
  },
  workaholic: {
    name: 'Workaholic',
    setup: "S.autopilot.on = true; Routine.preset('balanced'); S.routine.choices.uniShare = 0.7; Skills.setFocus(['backend', 'web']);" +
      " Routine.choose('side', 'freelance');" +
      // (session 8) a warning is put off (*Not now*): no time for the optician, the doctor, the friends, the partner;
      // a consequence gets the quickest way back (the laser, two days off instead of a week), the rest the autopilot's
      " { const ans = Autopilot.answer, FAST = { 'neglect-eyes-cons': 'laser', 'neglect-rest-cons': 'plan' };" +
      " Autopilot.answer = (inst) => { const c = Events.card(inst.id), has = (id) => !!c && (c.choices || []).some((x) => x.id === id);" +
      " if (/^neglect-/.test(inst.id) && has('later')) return 'later'; if (FAST[inst.id] && has(FAST[inst.id])) return FAST[inst.id]; return ans(inst); }; }",
    student: STUDENT_SUMMER,
    // (session 8) the skills in focus: when backend and web are at the top, what a promotion asks (Communication,
    // Leadership), then DevOps and AI; no days off planned (only the autopilot's cabin when a holiday card comes)
    career: "if (S.flags.careerStarted) BOTLIFE.refocus(['comm', 'lead', 'devops', 'ai', 'fund'], 2);" +
      " if (S.job) { if (S.routine.preset !== 'crunch') Routine.preset('crunch'); if (!S.career.openToOffers) Career.setOpen(true);" +
      " if (Career.canAskRaise() && Cal.at(S.hour).m === 3) Career.askRaise();" +
      " const rank = (t) => (TITLES.find((x) => x.id === t) || { rank: 0 }).rank;" +
      " const v = (o) => o.salary * (o.overtimePaid ? 1.4 : 1);" +
      " const best = S.career.offers.filter((o) => !S.career.interview && o.title !== 'founder' && rank(o.title) >= rank(S.job.title) && v(o) > v(S.job) * 1.05)" +
      ".sort((a, b) => v(b) - v(a))[0]; if (best) Offers.autoInterview(best.id); }"
  },
  learner: {
    name: 'Learner',
    setup: "S.autopilot.on = true; Autopilot.setRule('love-yes', true); Routine.preset('sprint'); S.routine.choices.uniShare = 0.5; Skills.setFocus(['web', 'backend', 'db']);",
    student: STUDENT_SUMMER,
    career: "if (S.flags.careerStarted) { const f = ['backend', 'web', 'db', 'devops', 'data', 'ai', 'security', 'fund', 'comm', 'lead', 'english'].filter((k) => Skills.isOpen(k));" +
      " if (Skills.focus().join() !== f.join()) Skills.setFocus(f);" +
      " if (S.routine.choices.method !== 'course') Career.setMethod('course');" +
      " if (S.job) { if (S.routine.preset !== 'sprint') Routine.preset('sprint'); const y = Cal.at(S.hour).y;" +
      " if (Cal.at(S.hour).m === 4 && S.flags.learnerConf !== y && S.money.cash > 20000) { S.flags.learnerConf = y; Career.conference(Skills.target().skill); }" +
      " const rank = (t) => (TITLES.find((x) => x.id === t) || { rank: 0 }).rank; Career.setOpen(S.job.growth < 0.6 || Offers.heroTitle().rank > rank(S.job.title));" +
      " const o = S.career.offers.filter((x) => !S.career.interview && x.title !== 'founder' && (x.growth > S.job.growth + 0.05 || rank(x.title) > rank(S.job.title))" +
      " && rank(x.title) >= rank(S.job.title) && x.salary >= S.job.salary * 0.95)[0];" +
      " if (o) Offers.autoInterview(o.id); } }"
  },
  homebody: {
    name: 'Homebody',
    setup: "S.autopilot.on = true; Routine.preset('balanced'); S.routine.choices.uniShare = 0.8;",
    student: STUDENT_SUMMER,
    career: "if (S.job) { if (S.routine.preset !== 'family') Routine.preset('family'); if (S.career.openToOffers) Career.setOpen(false);" +
      " const p = S.career.promotion; if (p && ['lead', 'manager', 'architect', 'head', 'cto', 'staff'].indexOf(p.options[0]) >= 0) Career.declinePromotion(); }"
  }
};

// ── life: people, home, illness · session 4 · track A ────────────────────────────────────────────────────────────
// The life's policies and columns (SPEC.md › Testing). Policies: homebody — "Homebody": little time with friends, no
// learning after the university, hobby, sport and family, the dating app, a cat, one child, a cosy home (furniture, a
// dishwasher, an ergonomic chair; session 8: a cleaner with a child, as Balanced), rests when ill; saver — "Saver": the cheapest answers, home cooking, the money
// above two months of costs into the savings and the fund, buys a flat as soon as the down payment is there, one
// child, keeps the old stool, moves its learning on from a skill at its top; spender — "Spender": treats itself, friends every evening, delivery food, a big wedding,
// every helper that buys time, furniture, the top chair, a 2-room flat as soon as there is a salary, no savings, no
// children. Balanced gets its life moves here too: the shared flat in the 3rd year, the Balanced preset again after
// graduation (then an hour of friends a day at least, from the hobby), furniture and an ergonomic chair, a
// dishwasher, a robot vacuum and a cleaner with kids (money buys time), three months of costs on the account and the
// rest into the fund, a home bought when living together, two children, a cat. Do nothing has no rules.
// The kids (session 8, the 🧸 Kids view): Balanced keeps the public kindergarten and school and pays a maths tutor
// from ten; Spender (with a child) the private kindergarten and school and music lessons; Saver and Homebody code
// with their child (free), Saver with no paid club; the cards at one, at school age and leaving home are answered
// by the autopilot (its `auto`, or the cheapest / the treat). The life line adds each child's Learning/Wellbeing and
// choices, or where they went at 19, what they study and the help.
// A "life" line per policy: the partner's stage and how they met, the kids, the home (and the homes lived in), the
// pet, the friends, the helpers, illnesses, aches (back, eyes), sick days and burnouts, the meters' averages after
// the university and their balance (mean − spread). With every policy run for 32 years on Medium: Balanced has the
// most balanced meters, Homebody the best Mood + Calm and the lowest skills.
// LIFE_TRACE=1 in the environment prints the moves, the home cards, "Money is tight" and each January's weekday plan.
// Session 8 · group 7 (the new things, each policy true to its name): the skills in focus — Learner its long list,
// Balanced web, backend and databases and Workaholic backend and web, each a few more of its direction once those are
// at the top (BOTLIFE.refocus), the others none (all, up to SKILL_ALL_MAX); days off (BOTLIFE.holidays: the 💼 *Plan
// time off* card or days straight from the day plan) — Balanced and Homebody take their paid days (a week by the sea
// and two at a cabin in July, a long weekend at a cabin in February, Christmas at home; a freelancer only the sea
// week), Spender a week by the sea in July and February, Saver a cabin in July, Workaholic none of its own (only the
// autopilot's cabin when a holiday card comes); Saver rents its old flat out; cars — Spender the premium one, Balanced
// and Homebody a family car with a child, Saver a used one; the kids' choices above and the help when a child leaves
// (the card, answered by the autopilot: monthly, Saver's *cheapest* none, Spender's *treat* the car); the warnings of
// sim/neglect.js answered by the autopilot (the cheap fix; Homebody's and Balanced's rules the doctor's way),
// Workaholic *Not now* to every warning and the quickest way back. The life line adds the consequences by area.

const LIFE_WATCH = `Object.assign(BOT, { life: { ills: 0, aches: 0, burnouts: 0, moves: [], sum: {}, days: 0, sick: 0, end: null } });
globalThis.BOTLIFE = { ym: null,
  costs() { let kr = Money.foodMonth(); for (const f of S.money.fixed) if (f.kind !== 'food') kr += f.amount; return kr; },
  // the money above \`months\` of costs moves to the savings and the fund (share to the fund)
  invest(months, fund) {
    const extra = S.money.cash - Math.round(months * this.costs());
    if (extra < 1000) return;
    const f = Math.round(extra * fund);
    if (f > 0) Money.move('cash', 'fund', f);
    if (extra - f > 0) Money.move('cash', 'savings', extra - f);
  },
  living() { const p = S.people.partner; return !!p && ['living', 'engaged', 'married'].indexOf(p.stage) >= 0; },
  monthly() { const ym = Cal.ym(S.hour); if (ym === this.ym) return false; this.ym = ym; return true; },
  grad() { return S.uni.status !== 'studying' && S.uni.status !== 'leave'; },
  // (session 8) days off: the 💼 job view's *Plan time off* card answered with a trip (sea | cabin), or days away
  // straight from the day plan (Routine.special, the trip's cost billed) — never while a special day runs or a card is open
  free() { return !!S.job && !S.routine.special && !S.events.open && !S.body.illness; },
  trip(choice) { if (!this.free()) return false; const i = Events.offer('time-off'); return !!i && Events.choose(i.iid, choice, false); },
  away(days, place, kr) { if (!this.free()) return false; if (kr) Money.bill('fun', Money.price(kr)); return Routine.special('vacation', days, place); },
  employee() { return !!S.job && S.job.title !== 'freelancer' && S.job.title !== 'founder'; },
  // (session 8) the skills in focus: when every one of them is at the top, n more from the list (the policy's direction)
  refocus(next, n) { const f = Skills.focus(); if (f.some((k) => Skills.learnable(k))) return;
    const more = next.filter((k) => Skills.learnable(k) && f.indexOf(k) < 0).slice(0, n); if (more.length) Skills.setFocus(f.concat(more)); },
  // (session 8) Balanced's year off work: three summer weeks (a week by the sea, then two at a cabin), a long weekend
  // at a cabin in February, the week between Christmas and New Year at home — about its 25 paid days; a freelancer
  // (no paid days) only the week by the sea
  holidays() {
    const a = Cal.at(S.hour), y = a.y;
    if (this.summer2 === y && this.free()) { this.summer2 = null; this.away(14, 'cabin', 3000); }
    if (!this.employee() && !(S.job && S.job.title === 'freelancer')) return;
    const left = this.employee() ? Career.vacationInfo().left : 0;
    if (a.m === 7 && this.sea !== y && this.trip('sea')) { this.sea = y; if (this.employee()) this.summer2 = y; }
    if (!this.employee()) return;
    if (a.m === 2 && this.feb !== y && left >= 2 && this.trip('cabin')) this.feb = y;
    if (a.m === 12 && a.d >= 20 && this.xmas !== y && left >= 3 && this.away(9, 'home', 0)) this.xmas = y;
  }
};
Bus.on('illness', (d) => { if (d.id === 'back-pain' || d.id === 'eye-strain') BOT.life.aches++; else BOT.life.ills++; });
Bus.on('burnout', () => { BOT.life.burnouts++; });
Bus.on('move', (d) => { BOT.life.moves.push(d.home); });
Bus.on('day', () => {
  if (S.body.illness || (S.routine.special && S.routine.special.kind === 'sick')) BOT.life.sick++;
  if (S.uni.status === 'studying') return;
  for (const id of METER_IDS) { const v = S.meters[id]; if (typeof v === 'number') BOT.life.sum[id] = (BOT.life.sum[id] || 0) + v; }
  BOT.life.love = (BOT.life.love || 0) + (S.meters.love === null ? 0 : 1);
  BOT.life.days++;
});
Bus.on('birthday', () => {
  const p = S.people.partner;
  let skills = 0;
  for (const k of Object.keys(S.skills)) skills += S.skills[k].lvl;
  BOT.life.end = { partner: p ? p.stage + ' (' + p.name + ', ' + p.met + ' ' + Cal.at(p.since).y + ')' : 'none', kids: S.people.kids.length,
    home: S.home.id, pet: S.people.pet ? S.people.pet.kind : 'none', friends: S.people.friends.length, skills, worth: Money.worth(),
    helpers: S.home.helpers.slice(), cars: (S.home.cars || []).map((c) => c.id), rented: Home.tenants().map((r) => r.id), neglect: Object.assign({}, (S.neglect && S.neglect.times) || {}), job: S.job ? S.job.title + ' ' + S.job.salary : 'no job',
    kidsGrow: S.people.kids.map((k) => k.name + ' ' + (k.left ? k.left.path + '/' + k.left.field + '/' + k.left.help : Math.round(k.grow.learn) + '/' + Math.round(k.grow.well) + ' ' + Object.values(k.pick).filter(Boolean).join('+'))) };
});`;

const LIFE_TRACE = process.env.LIFE_TRACE ? "Bus.on('move', (d) => console.log('    ' + Cal.ym(S.hour) + ' move ' + d.home + ' · cash ' + S.money.cash + ' · tight days ' + S.home.tightDays));" +
  " Bus.on('cardDone', (d) => { if (['leave-dorm', 'cheaper-home', 'bigger-home', 'own-place', 'landlord-sells', 'flat-with-friends', 'rates-rise'].indexOf(d.id) >= 0) console.log('    ' + Cal.ym(S.hour) + ' card ' + d.id + ': ' + d.choice); });" +
  " Bus.on('tight', (d) => console.log('    ' + Cal.ym(S.hour) + ' tight ' + d.on + ' · cash ' + S.money.cash));" +
  " Bus.on('month', () => { if (Cal.at(S.hour).m === 1) console.log('    ' + Cal.ym(S.hour) + ' weekday ' + JSON.stringify(S.routine.plans.weekday) + ' · back ' + Math.round(S.meters.back)); });" : '';

const LIFE_POLICIES = {
  homebody: {
    name: 'Homebody',
    setup: "S.autopilot.on = true; ['rest-first', 'doctor', 'pet-yes', 'love-yes', 'kids-yes', 'no-abroad'].forEach((r) => Autopilot.setRule(r, true));" +
      " People.setLooking(true); Routine.set('weekday', 'study', 1); Routine.set('weekend', 'study', 1); Routine.set('weekday', 'friends', 0.5);" +
      " Routine.set('weekend', 'friends', 1); Routine.set('weekday', 'sport', 1.5); Routine.set('weekend', 'sport', 2); Routine.set('weekend', 'family', 2);",
    // the career moves of the career block's Homebody (session 6: lost when this policy replaced it): never open to
    // offers, says no to a promotion to a lead title or above; and (session 6) looks for a calmer place while the job
    // is stressful: open to offers then, takes one of the same title that is calmer (or remote) and pays ≥ 90 %; and
    // (session 8) without a job it says no to the offers of a lead title or above, as to such a promotion — the
    // autopilot would take the best one after a layoff
    career: "if (!BOTLIFE.homeOffers) { BOTLIFE.homeOffers = true; const rk = (t) => (TITLES.find((x) => x.id === t) || { rank: 0 }).rank;" +
      " Bus.on('offer', (d) => { if (!S.job && S.flags.careerStarted && rk(d.offer.title) >= rk('lead')) Offers.decline(d.offer.id); }); }" +
      " if (S.job) { const J = S.job; Career.setOpen(J.stress > 0.3 || J.where === 'office');" +
      " const o = S.career.offers.filter((x) => !S.career.interview && x.title === J.title && x.salary >= J.salary * 0.9 &&" +
      " (x.stress <= J.stress - 0.08 || (x.where === 'remote' && J.where !== 'remote' && x.stress <= J.stress)))[0]; if (o) Offers.autoInterview(o.id);" +
      " const p = S.career.promotion; if (p && ['lead', 'manager', 'architect', 'head', 'cto', 'staff'].indexOf(p.options[0]) >= 0) Career.declinePromotion(); }",
    life: "if (BOTLIFE.monthly()) { if (S.people.kids.length >= 1) Autopilot.setRule('kids-yes', false);" +
      // after the university the Family first preset (the career block's Homebody; session 6), no study, the sport kept
      " if (BOTLIFE.grad() && !BOTLIFE.homeDays) { BOTLIFE.homeDays = true; Routine.preset('family'); Routine.set('weekday', 'study', 0); Routine.set('weekend', 'study', 0);" +
      " Routine.set('weekday', 'sport', 1); Routine.set('weekend', 'sport', 2); }" +
      " if (BOTLIFE.grad() && S.job) { BOTLIFE.invest(4, 0); ['good-mattress', 'sofa', 'big-sofa', 'dining-table'].forEach((x) => Home.buyFurniture(x));" +
      " ['dishwasher', 'robot-vacuum'].forEach((x) => Home.buyHelper(x)); if (S.people.kids.length) Home.buyHelper('cleaner'); if (S.desk.items.chair !== 'ergonomic-chair') Computer.buyDesk('ergonomic-chair'); }" +
      // (session 8) the kids: coding together, free (the 🧸 Kids view); a family car once there is a child and the money
      " Kids.home().forEach((k) => Kids.set(k.id, 'tutor', 'coding'));" +
      " if (BOTLIFE.grad() && S.job && S.people.kids.length && !Garage.has() && S.money.cash + S.money.savings > 3 * Garage.price('family')) Garage.buy('family'); }" +
      // (session 8) family first: every paid day off taken, as Balanced
      " if (BOTLIFE.grad()) BOTLIFE.holidays();"
  },
  saver: {
    name: 'Saver',
    setup: "S.autopilot.on = true; ['cheapest', 'doctor', 'love-yes', 'kids-yes'].forEach((r) => Autopilot.setRule(r, true));" +
      " Home.setFood({ cook: 0.6, canteen: 0.4 });",
    life: "if (BOTLIFE.monthly()) { if (S.people.kids.length >= 1) Autopilot.setRule('kids-yes', false);" +
      " if (BOTLIFE.grad()) { if (S.home.food.cook < 1) Home.setFood({ cook: 1 }); if (S.job) BOTLIFE.invest(2, 0.6);" +
      " const want = S.people.kids.length ? 'own-flat-3' : 'own-flat-2'; const h = Home.def();" +
      // (session 8) the old own flat is kept when the bank allows it and rented out: a tenant pays its loan and more
      " if (S.job && !(h && h.buy && h.fits >= Math.max(Home.size(), Home.def(want).fits))) { const q = Home.quote(want); const qk = h && h.buy ? Home.quote(want, true) : null;" +
      " if (q && q.comfy && Home.available().indexOf(want) >= 0) Home.move(want, false, !!(qk && qk.comfy)); }" +
      " Home.kept().forEach((r) => { if (!r.let) Home.letOut(r.id); }); }" +
      // (session 8) the kids: the free choices — coding with the hero, no paid club; with a child a used car, never a new one
      " Kids.home().forEach((k) => { Kids.set(k.id, 'tutor', 'coding'); Kids.set(k.id, 'club', 'none'); });" +
      " if (BOTLIFE.grad() && S.job && S.people.kids.length && !Garage.has()) Garage.buy('used-small'); }" +
      // (session 8) a cheap cabin each summer, the rest of the paid days at home
      " if (BOTLIFE.grad() && BOTLIFE.employee() && Cal.at(S.hour).m === 7 && BOTLIFE.scab !== Cal.at(S.hour).y && BOTLIFE.trip('cabin')) BOTLIFE.scab = Cal.at(S.hour).y;"
  },
  spender: {
    name: 'Spender',
    setup: "S.autopilot.on = true; ['treat', 'big-wedding', 'love-yes', 'no-kids'].forEach((r) => Autopilot.setRule(r, true));" +
      " Routine.set('weekday', 'friends', 3); Routine.set('weekend', 'friends', 6);",
    // (session 8) a week by the sea each summer and each February
    life: "{ const a = Cal.at(S.hour); if (BOTLIFE.grad() && (a.m === 7 || a.m === 2) && BOTLIFE.ssea !== a.y + '-' + a.m && BOTLIFE.trip('sea')) BOTLIFE.ssea = a.y + '-' + a.m; }" +
      " if (BOTLIFE.monthly() && BOTLIFE.grad() && S.job) {" +
      " if (S.home.food.delivery < 0.5) Home.setFood({ delivery: 0.5, fast: 0.3, cook: 0.2 });" +
      " ['dishwasher', 'cleaner', 'robot-vacuum', 'home-robot'].forEach((x) => Home.buyHelper(x));" +
      // (session 8) the garage: the nicest car the money allows, swapped up later (lifestyle creep)
      " if (!Garage.has()) ['premium', 'new-small', 'used-small'].some((c) => Garage.buy(c)); else if (Garage.cars()[0].id !== 'premium' && S.money.cash > 2 * Garage.price('premium')) Garage.swap(0, 'premium');" +
      // (session 8) the kids, if any: the private kindergarten and school, music lessons
      " Kids.home().forEach((k) => { Kids.set(k.id, 'care', 'private'); Kids.set(k.id, 'school', 'private'); Kids.set(k.id, 'club', 'music'); });" +
      " ['sofa', 'big-sofa', 'good-mattress', 'dining-table'].forEach((x) => Home.buyFurniture(x)); if (S.desk.items.chair !== 'top-ergonomic-chair') Computer.buyDesk('top-ergonomic-chair');" +
      " if (S.home.id !== 'rented-flat-2' && !S.money.tight && S.hour - S.home.since > 24 * 365 && Home.available().indexOf('rented-flat-2') >= 0 && Home.quote('rented-flat-2').monthly <= Home.income() * 0.4) Home.move('rented-flat-2'); }"
  }
};
Object.assign(POLICIES, LIFE_POLICIES);
POLICIES.balanced.setup += " ['doctor', 'birthdays', 'love-yes', 'kids-yes', 'parents', 'pet-yes'].forEach((r) => Autopilot.setRule(r, true));";
// (session 8) Balanced uses its paid vacation (BOTLIFE.holidays) and, when web, backend and databases are at the top,
// puts a few more in focus: DevOps, Communication, Leadership, then the rest of its direction
POLICIES.balanced.life = "if (BOTLIFE.grad()) { BOTLIFE.holidays(); BOTLIFE.refocus(['devops', 'comm', 'lead', 'ai', 'data', 'english', 'fund'], 3); }" +
  " if (BOTLIFE.monthly()) { if (S.people.kids.length >= 2) Autopilot.setRule('kids-yes', false);" +
  " if (S.home.id === 'dorm' && S.uni.year >= 3 && S.uni.status === 'studying') Home.move('shared-flat');" +
  // (session 8) a family buys a family car once the money is there (a small one is swapped for it)
  " if (BOTLIFE.grad() && S.job && S.people.kids.length) { const liq = S.money.cash + S.money.savings + S.money.fund, c = Garage.cars()[0];" +
  " if (!c && liq > 3 * Garage.price('family')) Garage.buy('family'); else if (c && c.id !== 'family' && liq > 3 * Garage.price('family')) Garage.swap(0, 'family'); }" +
  // (session 8) the kids: the public kindergarten and school, a maths tutor once at ten (or while Learning is low)
  " Kids.home().forEach((k) => { const a = People.kidAge(k); if (k.pick.tutor === 'none' && a >= KID_SCHOOL_AGE && (a >= 10 || k.grow.learn < 45)) Kids.set(k.id, 'tutor', 'maths'); });" +
  " if (BOTLIFE.grad()) { if (!BOTLIFE.preset) { BOTLIFE.preset = true; Routine.preset('balanced'); } for (const k of ['weekday', 'weekend']) if (S.routine.plans[k].friends < 1 && S.routine.plans[k].hobby >= 1) Routine.set(k, 'friends', 1); if (S.job) { ['good-mattress', 'sofa', 'dining-table'].forEach((x) => Home.buyFurniture(x)); if (S.desk.items.chair !== 'ergonomic-chair') Computer.buyDesk('ergonomic-chair'); } if (S.job) { BOTLIFE.invest(3, 1); Home.buyHelper('dishwasher'); Home.buyHelper('robot-vacuum'); if (S.people.kids.length) Home.buyHelper('cleaner'); }" +
  " const h = Home.def(); if (S.job && BOTLIFE.living() && (!h.buy || h.fits < Home.size() + (S.people.kids.length ? 1 : 0))) {" +
  " const id = Home.pick('buy'); if (id && (!h.buy || Home.def(id).fits > h.fits)) Home.move(id); } } }";

function lifeLine(id, a, o) {
  const L = a.bot.life;
  if (!L || !L.end) return null;
  const e = L.end;
  const avg = {};
  for (const k of ['energy', 'rest', 'fitness', 'health', 'back', 'mood', 'calm', 'spark', 'friends']) avg[k] = L.days ? L.sum[k] / L.days : 0;
  const vals = Object.values(avg);
  const mean = vals.reduce((x, y) => x + y, 0) / vals.length;
  const sd = Math.sqrt(vals.reduce((x, y) => x + (y - mean) * (y - mean), 0) / vals.length);
  const r = { balance: mean - sd, moodCalm: avg.mood + avg.calm, skills: e.skills, avg };
  console.log('  life: partner ' + e.partner + ' · kids ' + e.kids + ' · home ' + e.home + ' (homes ' + (L.moves.join(' → ') || '-') + ')' +
    ' · pet ' + e.pet + ' · friends ' + e.friends + ' · helpers ' + (e.helpers.join(', ') || '-') + ' · cars ' + ((e.cars || []).join(', ') || '-') +
    ' · rented out ' + ((e.rented || []).join(', ') || '-') + ' · ills ' + L.ills + ', aches ' + L.aches + ', sick days ' + L.sick +
    ' · burnouts ' + L.burnouts + ' · neglect ' + (Object.keys(e.neglect || {}).map((k) => k + ' ' + e.neglect[k]).join(', ') || '-') + ' · job ' + e.job + ' · kids grow ' + ((e.kidsGrow || []).join(', ') || '-'));
  console.log('  after the university: ' + Object.keys(avg).map((k) => k[0].toUpperCase() + k.slice(1, 3) + ' ' + Math.round(avg[k])).join(' ') +
    (L.love ? ' · Love ' + Math.round(L.sum.love / L.love) : '') + ' · balance ' + r.balance.toFixed(1) + ' · mood+calm ' + Math.round(r.moodCalm) +
    ' · skills ' + e.skills + ' · worth ' + n(e.worth));
  return r;
}

// the trade-offs between the policies (SPEC.md › Testing), on a whole life on Medium
function lifeCompare(res, o, fail) {
  const ids = ['nothing', 'balanced', 'homebody', 'saver', 'spender'];
  if (o.years < 32 || o.difficulty !== 'medium' || ids.some((i) => !res[i])) return;
  const best = (key, sign) => ids.reduce((b, i) => (sign * res[i][key] > sign * res[b][key] ? i : b), ids[0]);
  const bal = best('balance', 1), mc = best('moodCalm', 1), low = best('skills', -1);
  console.log('Life trade-offs: the most balanced ' + POLICIES[bal].name + ' · the best Mood + Calm ' + POLICIES[mc].name +
    ' · the lowest skills ' + POLICIES[low].name);
  if (bal !== 'balanced') fail('Balanced is not the most balanced life (' + POLICIES[bal].name + ' is)');
  if (mc !== 'homebody') fail('Homebody has not the best Mood + Calm (' + POLICIES[mc].name + ' has)');
  if (low !== 'homebody') fail('Homebody has not the lowest skills (' + POLICIES[low].name + ' has)');
}
const LIFE_RESULTS = {};
// ── end of the life block ──

function args() {
  const a = process.argv.slice(2);
  const get = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 && a[i + 1] !== undefined ? a[i + 1] : d; };
  return {
    policy: get('policy', 'all'), seed: get('seed', '1'), years: +get('years', 16), twice: a.includes('--twice'),
    // the default limit grows with the run: 30 s a game year (a 32-year run of every policy twice takes ≈ 3–6 min)
    difficulty: get('difficulty', 'medium'), limit: +get('limit', Math.max(120, 30 * +get('years', 16))), quiet: a.includes('--quiet')
  };
}

// the open card's answer by the policy: the `auto` choice, else the first allowed one
const ANSWER = `(function () {
  const inst = S.events.open, c = Events.card(inst.id);
  const ok = (ch) => !ch.needs || Events.test(ch.needs);
  const ch = (c.choices || []).find((x) => x.auto && ok(x)) || (c.choices || []).find(ok);
  return ch ? Events.choose(inst.iid, ch.id, false) : false;
})()`;

// the bot's watch inside the life's context: each day the meters' range, the days at 0, the money's sanity
const WATCH = `globalThis.BOT = { zero: {}, maxZero: {}, min: {}, bad: [], tightDays: 0, cards: 0, yin: 0, yout: 0, sum: {}, days: 0 };
Bus.on('cardDone', () => { BOT.cards++; });
Bus.on('money', (d) => { if (d.line === 'move') return; if (d.kr > 0) BOT.yin += d.kr; else BOT.yout -= d.kr; });
Bus.on('day', () => {
  for (const id of METER_IDS) {
    const v = S.meters[id];
    if (v === null || v === undefined) continue;   // love without a partner; kids are the children's bonds
    BOT.sum[id] = (BOT.sum[id] || 0) + v;
    if (typeof v !== 'number' || !isFinite(v) || v < 0 || v > 100) BOT.bad.push(id + '=' + v + ' on ' + Cal.ym(S.hour));
    if (BOT.min[id] === undefined || v < BOT.min[id]) BOT.min[id] = v;
    BOT.zero[id] = v < 1 ? (BOT.zero[id] || 0) + 1 : 0;
    BOT.maxZero[id] = Math.max(BOT.maxZero[id] || 0, BOT.zero[id]);
  }
  for (const k of ['cash', 'savings', 'fund']) {
    const v = S.money[k];
    if (!(v >= 0) || v !== Math.round(v)) BOT.bad.push(k + '=' + v + ' on ' + Cal.ym(S.hour));
  }
  if (S.money.tight) BOT.tightDays++;
  BOT.days++;
});
Bus.on('month', () => { const w = Money.worth(); if (!(w <= ${NET_WORTH_CAP})) BOT.tooRich = BOT.tooRich || (Math.round(w) + ' on ' + Cal.ym(S.hour)); });`;

// the student years' watch: exams and retakes, the stipend by month, graduation, the first month 9 000 was put aside
const STUDENT_WATCH = `Object.assign(BOT, { exams: 0, retakes: 0, notPassed: 0, levels: {}, statuses: {}, grad: null, honours: false, rich: null });
Bus.on('exam', (d) => { BOT.exams++; if (d.try > 1) BOT.retakes++; if (!d.grade) BOT.notPassed++; });
Bus.on('graduation', (d) => { if (!BOT.grad) { BOT.grad = Cal.ym(S.hour); BOT.honours = !!d.honours; } });
Bus.on('month', () => {
  BOT.statuses[S.uni.status] = (BOT.statuses[S.uni.status] || 0) + 1;
  if (S.uni.status === 'studying' && S.money.month.ym >= '2011-02') { const l = Money.stipendLevel(); BOT.levels[l] = (BOT.levels[l] || 0) + 1; }
});
Bus.on('day', () => { if (BOT.rich === null && S.money.cash + S.money.savings >= 9000) BOT.rich = Cal.ym(S.hour); });`;

// the career's watch: the days with a job since the job search began, the salary earned (after tax), the reviews
const CAREER_WATCH = `Object.assign(BOT, { gradDays: 0, jobDays: 0, earned: 0, career: [], reviews: {}, jobs: 0, lost: 0 });
Bus.on('day', () => { if (S.flags.careerStarted) { BOT.gradDays++; if (S.job) BOT.jobDays++; } });
Bus.on('money', (d) => { if (['salary', 'bonus', 'overtime', 'freelance'].indexOf(d.line) >= 0 && d.kr > 0) BOT.earned += d.kr; });
Bus.on('review', (d) => { BOT.reviews[d.result] = (BOT.reviews[d.result] || 0) + 1; });
Bus.on('jobStart', () => { BOT.jobs++; });
Bus.on('jobLost', () => { BOT.lost++; });
Object.assign(BOT, { worst: null, outside: 0, samples: 0 });
Bus.on('month', () => {
  const J = S.job;
  if (!J || !J.salary || ['freelancer', 'founder'].indexOf(J.title) >= 0) return;
  const band = Offers.base(J.title) * (DIFFICULTY[S.difficulty] || DIFFICULTY.medium).salary;
  const r = J.salary / band;
  BOT.samples++;
  if (r < ${CAREER_BAND[0]} || r > ${CAREER_BAND[1]}) BOT.outside++;
  if (!BOT.worst || Math.abs(r - 1) > Math.abs(BOT.worst.r - 1)) BOT.worst = { r: Math.round(r * 100) / 100, title: J.title, ym: Cal.ym(S.hour), salary: J.salary, band: Math.round(band) };
});`;

const SHORT = { energy: 'E', rest: 'R', fitness: 'F', health: 'H', back: 'B', mood: 'M', calm: 'C', spark: 'S', friends: 'Fr', love: 'L' };
const n = (x) => String(Math.round(x)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

function yearLine(ctx, yearIn, yearOut, tight) {
  const s = ctx.run('S');
  const a = ctx.run('Cal.at(S.hour)');
  const bot = ctx.run('BOT');
  const meters = Object.keys(SHORT).filter((k) => bot.sum[k] !== undefined).map((k) => SHORT[k] + Math.round(bot.sum[k] / Math.max(1, bot.days))).join(' ');
  const skills = Object.entries(s.skills).filter(([, v]) => v.lvl > 0).sort((x, y) => y[1].lvl - x[1].lvl)
    .map(([k, v]) => k + ' ' + v.lvl).join(', ');
  const j = s.job;
  const base = j ? ctx.run('Offers.salaryFor(S.job.title, S.job.kind, S.job.stack, { abroad: S.job.abroad, where: S.job.where })') : 0;
  const title = j ? j.title : (s.uni.status === 'studying' ? 'student' : 'no job');
  ctx.run('BOT.career.push(' + JSON.stringify({ y: a.y, title, salary: j ? j.salary : 0, base: Math.round(base) }) + ')');
  const job = j ? j.title + '@' + j.kind + ' ' + n(j.salary) + ' p' + Math.round(j.performance) + ' r' + Math.round(s.career.reputation) : title;
  return a.y + '-' + String(a.m).padStart(2, '0') + '-' + String(a.d).padStart(2, '0') + ' · ' + ctx.run('State.age()') + ' · ' + job +
    ' · cash ' + n(s.money.cash) + ' sav ' + n(s.money.savings) + ' worth ' + n(ctx.run('Money.worth()')) +
    ' · year in ' + n(yearIn) + ' out ' + n(yearOut) + ' · tight ' + tight + 'd · ' + s.hero.weightKg.toFixed(1) + ' kg ' + s.calc.weightBand +
    ' · ' + meters + ' · ' + skills + ' · cards ' + ctx.run('BOT.cards');
}

// watch: extra code run in the life's context after the bot's own watch (tools/card-stats.js adds its counters)
function life(pid, o, deadline, watch) {
  const pol = POLICIES[pid];
  const ctx = load({ storage: true });
  ctx.run('Bus.clear(); S = State.newLife(' + JSON.stringify({ seed: isNaN(+o.seed) ? o.seed : +o.seed, difficulty: o.difficulty }) + ');');
  ctx.run(WATCH);
  ctx.run(STUDENT_WATCH);
  ctx.run(CAREER_WATCH);
  ctx.run(GOALS_WATCH);
  if (watch) ctx.run(watch);
  ctx.run(LIFE_WATCH + LIFE_TRACE);
  ctx.run("Bus.emit('lifeStart', { hour: S.hour }); Clock.ensure();");
  ctx.run(pol.setup);
  ctx.run(goalsSetup(pid));
  const lines = [];
  const t0 = Date.now();
  let failed = null;
  for (let k = 1; k <= o.years && !failed; k++) {
    const target = ctx.run('Cal.hourOf(' + (2010 + k) + ', 9, 1, 8)');
    const tight0 = ctx.run('BOT.tightDays');
    while (ctx.run('S.hour') < target) {
      if (Date.now() > deadline) { failed = 'the wall-clock limit ran out'; break; }
      const done = ctx.run('Clock.advance(' + Math.min(24 * 7, target - ctx.run('S.hour')) + ')');
      if (ctx.run('S.events.open')) {
        if (!ctx.run(ANSWER)) { failed = 'a card the policy cannot answer: ' + ctx.run('S.events.open.id'); break; }
      } else if (!done) { failed = 'the clock does not move'; break; }
      if (pol.student) ctx.run(pol.student);
      if (pol.career) ctx.run(pol.career);
      if (pol.life) ctx.run(pol.life);
      if (GOAL_PURSUIT[pid]) ctx.run(GOAL_PURSUIT[pid]);
    }
    lines.push(yearLine(ctx, ctx.run('BOT.yin'), ctx.run('BOT.yout'), ctx.run('BOT.tightDays') - tight0));
    ctx.run('BOT.yin = 0; BOT.yout = 0; BOT.sum = {}; BOT.days = 0;');
  }
  const skillSum = ctx.run('SKILL_IDS.reduce((t, k) => t + S.skills[k].lvl, 0)');
  return { lines, skillSum, bot: ctx.run('BOT'), uni: ctx.run('S.uni'), avg: ctx.run('University.average()'), hash: ctx.run('Rng.hash(JSON.stringify(S)).toString(16)'), ms: Date.now() - t0, failed,
    size: ctx.run('JSON.stringify(S).length'), ctx };
}

// the student years (SPEC.md › Testing): a line, and the promises once the run reaches September 2014
function studentChecks(id, a, o, fail) {
  const b = a.bot, u = a.uni;
  const lost = u.sessions.filter((x) => x.lost).length;
  const lv = Object.keys(b.levels).map((k) => k + ' ' + b.levels[k]).join(', ') || '-';
  const debts = u.debts.length + u.subjects.filter((s) => s.grade === null && s.tries > 0 && s.run !== 'debt').length;
  console.log('  student: ' + u.status + (b.grad ? ' ' + b.grad + (b.honours ? ' with honours' : '') + (u.diploma && u.diploma.offer ? ', offer ' + u.diploma.offer : '') : ', year ' + u.year) +
    ' · avg ' + (a.avg === null ? '-' : a.avg.toFixed(2)) + ' · exams ' + b.exams + ' (retakes ' + b.retakes + ', not passed ' + b.notPassed + ')' +
    (debts ? ' · open debts ' + debts : '') + ' · sessions without a stipend ' + lost + '/' + u.sessions.length + ' · stipend months: ' + lv +
    ' · 9 000 put aside ' + (b.rich || 'never'));
  if (o.years < 4) return;
  const left = Object.keys(b.statuses).filter((s) => ['studying', 'graduated'].indexOf(s) < 0);
  if (left.length) fail('the student left the university: ' + left.join(', '));
  if (o.difficulty !== 'medium') return;            // the promises are the default level's; Easy and Hard only must not lose the student
  if (id === 'nothing' && !b.grad) fail('Do nothing did not graduate');
  if (id === 'balanced') {
    const none = (b.levels.none || 0) + (b.levels.social || 0);
    if (none) fail('Balanced lost the stipend for ' + none + ' months');
    if (!b.rich || b.rich >= '2012-09') fail('Balanced could not afford the first PC (9 000) before the 3rd year');
  }
  if (id === 'jobonly') {
    if (!lost) fail('a student job without study kept the stipend');
    if (!b.grad) fail('a student job without study did not graduate');
  }
  if (id === 'party' && !b.retakes) fail('Party student had no retakes');
}

// the career (SPEC.md › Testing): a line, a job most of the time, salaries in the bands
function careerChecks(id, a, o, fail) {
  const b = a.bot;
  const at = (y) => { const c = b.career.find((x) => x.y === y); return c ? c.title + (c.salary ? ' ' + n(c.salary) : '') : '-'; };
  const share = b.gradDays ? b.jobDays / b.gradDays : 0;
  const rv = Object.keys(b.reviews).map((k) => k + ' ' + b.reviews[k]).join(', ') || '-';
  console.log('  career: ' + CAREER_YEARS.map((y) => y + ' ' + at(y)).join(' · ') + ' · a job ' + Math.round(share * 100) + ' % of ' + b.gradDays +
    ' days · jobs ' + b.jobs + ', lost ' + b.lost + ' · reviews ' + rv + ' · earned ' + n(b.earned) + ' · skills ' + a.skillSum);
  const w = b.worst;
  console.log('  band: ' + b.samples + ' months with a job, ' + b.outside + ' outside ' + CAREER_BAND.join('–') + ' × the band' +
    (w ? '; the worst ' + w.title + ' ' + n(w.salary) + ' in ' + w.ym + ' (band ' + n(w.band) + ', × ' + w.r + ')' : ''));
  if (b.outside) fail(POLICIES[id].name + ': ' + b.outside + ' months with a salary outside its band');
  if (o.years >= 8 && b.gradDays > 365 && share < 0.7) fail(POLICIES[id].name + ' had a job only ' + Math.round(share * 100) + ' % of the days since graduation');
}

// the trade-offs across the policies run (SPEC.md › Testing): Workaholic earns the most, Learner has the highest skills
function tradeOffs(results, o, fail) {
  if (o.years < 8 || o.difficulty !== 'medium') return;
  const ids = Object.keys(results).filter((id) => ['nothing', 'balanced', 'workaholic', 'learner', 'homebody'].indexOf(id) >= 0);
  if (ids.length < 2) return;
  const top = (f) => ids.reduce((m, id) => (f(results[id]) > f(results[m]) ? id : m), ids[0]);
  if (results.workaholic) {
    const e = top((r) => r.bot.earned);
    if (e !== 'workaholic') fail('Workaholic did not earn the most (' + POLICIES[e].name + ' did)');
  }
  if (results.learner) {
    const k = top((r) => r.skillSum);
    if (k !== 'learner') fail('Learner does not have the highest skills (' + POLICIES[k].name + ' has)');
  }
}

// the whole life's trade-offs (session 6 · track A, SPEC.md › Testing, docs/balance/README.md), with every policy run
// for 32 years on Medium: Workaholic has the highest net worth at 50 and the lowest Friends + Love & Family (the
// wheel's adult mean); Homebody the best Mood + Calm after the university and the lowest career at 50 of Do nothing,
// Balanced, Workaholic, Learner and Homebody (the title's rank, then the salary); Workaholic burns out WORK_BURNOUTS
// times, the others (Party student aside) at most once; the Money sector at 50 spreads the policies by
// MONEY_SPREAD_MIN at least. tools/balance-report.js checks the same over several seeds and the difficulties.
function wholeLife(results, o, fail) {
  const ids = Object.keys(results);
  if (o.years < GOALS_END_YEARS || o.difficulty !== 'medium' || ids.length < Object.keys(POLICIES).length) return;
  const top = (list, f, sign) => list.reduce((m, id) => (sign * f(results[id]) > sign * f(results[m]) ? id : m), list[0]);
  const name = (id) => POLICIES[id].name;
  const worth = (r) => r.ctx.run('Money.worth()');
  const ff = (r) => r.goals.wheelAdult[WHEEL_ORDER.indexOf('friends')] + r.goals.wheelAdult[WHEEL_ORDER.indexOf('love')];
  const mc = (r) => (LIFE_RESULTS_BY[r.pid] ? LIFE_RESULTS_BY[r.pid].moodCalm : 0);
  const rank = (r) => { const j = r.ctx.run('S.job'); return j ? r.ctx.run('TITLE_RANK')[j.title] * 1e6 + j.salary : 0; };
  const main5 = ['nothing', 'balanced', 'workaholic', 'learner', 'homebody'];
  const w = top(ids, worth, 1), f = top(ids, ff, -1), m = top(ids, mc, 1), c = top(main5, rank, -1);
  const burn = (id) => (results[id].bot.life ? results[id].bot.life.burnouts : 0);
  const money = ids.map((id) => results[id].goals.money);
  console.log('Whole-life trade-offs: the richest ' + name(w) + ' · the loneliest ' + name(f) + ' · the best Mood + Calm ' + name(m) +
    ' · the lowest career ' + name(c) + ' · Workaholic burnouts ' + burn('workaholic') + ' · the Money sector ' + Math.min(...money) + '–' + Math.max(...money));
  if (w !== 'workaholic') fail('Workaholic has not the highest net worth (' + name(w) + ' has)');
  if (f !== 'workaholic') fail('Workaholic has not the lowest Friends + Love & Family (' + name(f) + ' has)');
  if (m !== 'homebody') fail('Homebody has not the best Mood + Calm (' + name(m) + ' has)');
  if (c !== 'homebody') fail('Homebody has not the lowest career (' + name(c) + ' has)');
  if (burn('workaholic') < WORK_BURNOUTS[0] || burn('workaholic') > WORK_BURNOUTS[1]) fail('Workaholic burned out ' + burn('workaholic') + ' times (' + WORK_BURNOUTS.join('–') + ')');
  for (const id of ids) if (id !== 'workaholic' && id !== 'party' && burn(id) > 1) fail(name(id) + ' burned out ' + burn(id) + ' times');
  if (Math.max(...money) - Math.min(...money) < MONEY_SPREAD_MIN) fail('the Money sector at 50 does not spread the policies (' + Math.min(...money) + '–' + Math.max(...money) + ')');
}
const WHEEL_ORDER = ['career', 'money', 'health', 'mind', 'love', 'friends', 'growth', 'home'];
const LIFE_RESULTS_BY = LIFE_RESULTS;

// ── goals and the Gallery · session 5 · track A ──────────────────────────────────────────────────────────────────
// Each policy picks three Life Dreams at the start (GOAL_DREAMS) and works towards them as a player who picked them
// would (GOAL_PURSUIT: run after the policy's own moves). All twelve dreams are measured every month and birthday
// (Goals.dreamState), chosen or not, so the matrix shows which policy can reach which dream. A `goals` line per
// policy: the chosen dreams, the dreams reached, the chapter stars, the achievements, the wheel at the end, the Life
// Balance (at the end and the mean of the years' scores), the life's title, the Gallery entry's and the year log's
// sizes. Once a run reaches the 50th birthday (--years 32): every policy reaches at least one Life Dream, the
// Gallery entry fits GALLERY_ENTRY_MAX, the year log stays under GOALS_LOG_BUDGET; on Medium with several policies
// Balanced has the highest mean Life Balance; with all of them, no dream is out of reach for every policy (the
// dreams × policies matrix, the year each was reached).

const GOALS_LOG_BUDGET = 200 * 1024;      // spec/saves.md › Size: the year log
const GOALS_END_YEARS = 32;               // the 50th birthday is inside a run of this many years
const GOAL_DREAMS = {
  nothing: ['cushion', 'no-burnout', 'family'],
  balanced: ['family', 'home', 'app'],
  party: ['talk', 'marathon', 'no-burnout'],
  jobonly: ['cushion', 'marathon', 'home'],
  workaholic: ['lead35', 'freedom', 'dream-pc'],
  learner: ['teach', 'abroad', 'dream-pc'],
  homebody: ['family', 'no-burnout', 'cushion'],
  saver: ['home', 'cushion', 'freedom'],
  spender: ['talk', 'marathon', 'no-burnout']
};
// what a player does for a dream once the university is over; a home and a family come from the policies' own life
// moves (the life block above: Balanced and Saver buy a home, the dating app, the kids' rule)
const PURSUE = {
  // the money above three months of costs into the index fund, once a month (session 6)
  freedom: "if (S.job && BOT.freeYm !== Cal.ym(S.hour)) { BOT.freeYm = Cal.ym(S.hour); BOTLIFE.invest(3, 1); }",
  // the side project becomes an own app
  app: "if (S.routine.choices.side !== 'app') Routine.choose('side', 'app');",
  // a high build in a year it is twice the need, with 1.5 × its price in the account; the parts go together at once
  'dream-pc': "{ const c = S.computer; for (const b of c.boxes.slice()) if (!b.machine) Computer.install(b.id, 'new');" +
    " if (!BOT.pcOrdered && !c.orders.length && Cal.at(S.hour).d <= 7) { const r = Computer.recommend(Cal.yearF(S.hour), 'high');" +
    " const lo = Math.min(r.perf.build, r.perf.multi, r.perf.load, r.perf.gfx); const ids = [].concat(...Object.values(r.parts).map((v) => [].concat(v || [])));" +
    " if (r.ok !== 'no' && lo >= 2 && S.money.cash >= r.price * 1.5 && Computer.order(ids).ok) BOT.pcOrdered = true; } }",
  // a relocation: an office job abroad when one is offered
  abroad: "if (S.skills.english.lvl < 7 && Skills.focus().length && Skills.focus().indexOf('english') < 0) Skills.toggle('english');" +
    " if (S.job && !(S.job.abroad && (S.job.where !== 'remote' || S.job.lockdown))) { if (!S.career.openToOffers) Career.setOpen(true);" +
    " const o = S.career.offers.find((x) => x.abroad && x.where !== 'remote' && !S.career.interview); if (o) Offers.autoInterview(o.id); }",
};
const GOAL_PURSUIT = {};
for (const pid of Object.keys(GOAL_DREAMS)) {
  const code = GOAL_DREAMS[pid].filter((d) => PURSUE[d]).map((d) => PURSUE[d]).join(' ');
  if (code) GOAL_PURSUIT[pid] = "if (S.flags.careerStarted) { " + code + " }";
}
// the dreams a sim of the life (session 4 · track A) makes reachable: out of reach without it is no failure here
const DREAM_NEEDS = { home: 'Home.move', family: 'People.day' };

const GOALS_WATCH = `Object.assign(BOT, { dreamsMet: {} });
BOT.dreamsCheck = () => { for (const d of DREAMS) { if (BOT.dreamsMet[d.id]) continue; const s = Goals.dreamState(d.id); if (s && s.done) BOT.dreamsMet[d.id] = Cal.ym(S.hour); } };
Bus.on('month', () => BOT.dreamsCheck()); Bus.on('birthday', () => BOT.dreamsCheck());`;

function goalsSetup(pid) { return 'Goals.setDreams(' + JSON.stringify(GOAL_DREAMS[pid] || ['cushion', 'no-burnout', 'family']) + ');'; }

function goalsLine(id, a, o, fail) {
  const c = a.ctx;
  const G = c.run('S.goals');
  const past = c.run('YearLog.past()');
  const bals = past.filter((y) => typeof y.bal === 'number').map((y) => y.bal);
  const meanF = bals.length ? bals.reduce((x, y) => x + y, 0) / bals.length : G.balance;
  const mean = Math.round(meanF * 10) / 10;
  const title = c.run('Goals.title()');
  const entry = JSON.stringify(c.run('Gallery.entry()')).length;
  const log = (c.run('Store.get(KEYS.log)') || '').length;
  const met = a.bot.dreamsMet;
  const stars = G.history.reduce((t, h) => t + ['career', 'health', 'life'].filter((k) => h.res[k] === 'done').length, 0);
  const chosen = G.dreams.map((d) => d + (G.dreamsDone.includes(d) ? ' done' : G.dreamsMissed.includes(d) ? ' missed' : ' ' + Math.round(c.run('Goals.dreamState(' + JSON.stringify(d) + ').p') * 100) + '%')).join(', ');
  const W = { career: 'C', money: 'Mo', health: 'H', mind: 'Mi', love: 'L', friends: 'Fr', growth: 'G', home: 'Ho' };
  a.goals = { met, mean, end: G.balance, title: title.t, wheelAdult: title.wheel, money: G.wheel.money };
  console.log('  goals: dreams ' + chosen + ' · reached any ' + (Object.keys(met).join(', ') || '-') + ' · stars ' + stars + '/' + G.history.length * 3 +
    ' · achievements ' + G.achievements.length + ' · wheel ' + Object.keys(W).map((k) => W[k] + G.wheel[k]).join(' ') + ' (adult mean ' + Object.keys(W).map((k, i) => W[k] + title.wheel[i]).join(' ') + ')' +
    ' · Life Balance ' + G.balance + ' (mean ' + mean + ') · "' + title.t + '" (work ' + n(title.workH) + ' h a year) · entry ' + n(entry) + ' · log ' + n(log));
  if (o.years < GOALS_END_YEARS) return;
  if (!Object.keys(met).length) fail(POLICIES[id].name + ' reached no Life Dream');
  if (entry > c.run('GALLERY_ENTRY_MAX')) fail('the Gallery entry is ' + entry + ' characters (budget ' + c.run('GALLERY_ENTRY_MAX') + ')');
  if (log > GOALS_LOG_BUDGET) fail('the year log is ' + log + ' characters (budget ' + GOALS_LOG_BUDGET + ')');
}

function goalsChecks(results, o, fail) {
  const ids = Object.keys(results);
  if (o.years < GOALS_END_YEARS || !ids.length) return;
  const dreams = results[ids[0]].ctx.run('DREAMS.map((d) => d.id)');
  const w = Math.max(...ids.map((id) => id.length), 8);
  console.log('dreams × policies (the year reached):');
  console.log('  ' + ''.padEnd(11) + ids.map((id) => id.padEnd(w)).join(' '));
  const ctx = results[ids[0]].ctx;
  for (const d of dreams) {
    const need = DREAM_NEEDS[d] && ctx.run('typeof ' + DREAM_NEEDS[d] + " !== 'function'") ? DREAM_NEEDS[d] : null;
    console.log('  ' + d.padEnd(11) + ids.map((id) => (results[id].goals.met[d] ? results[id].goals.met[d].slice(0, 4) : '-').padEnd(w)).join(' ') +
      (need ? ' (waits for ' + need + ')' : ''));
    if (!need && ids.length === Object.keys(POLICIES).length && !ids.some((id) => results[id].goals.met[d])) fail('the dream ' + d + ' is out of reach for every policy');
  }
  console.log('Life Balance (mean) · title at 50: ' + ids.map((id) => POLICIES[id].name + ' ' + results[id].goals.mean + ' "' + results[id].goals.title + '"').join(' · '));
  if (o.difficulty !== 'medium' || !results.balanced || ids.length < 2) return;
  const top = ids.reduce((m, id) => (results[id].goals.mean > results[m].goals.mean ? id : m), ids[0]);
  if (top !== 'balanced' && results[top].goals.mean > results.balanced.goals.mean) fail('Balanced does not have the highest Life Balance (' + POLICIES[top].name + ' has)');
}

function main() {
  const o = args();
  try { os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL); } catch (e) { /* not allowed here */ }
  const ids = o.policy === 'all' ? Object.keys(POLICIES) : [o.policy];
  for (const id of ids) if (!POLICIES[id]) { console.error('no policy ' + id + ' (' + Object.keys(POLICIES).join(', ') + ')'); process.exit(2); }
  const deadline = Date.now() + o.limit * 1000;
  let failures = 0;
  const fail = (msg) => { failures++; console.log('  FAIL ' + msg); };
  const results = {};
  for (const id of ids) {
    const runs = [];
    for (let r = 0; r < (o.twice ? 2 : 1); r++) runs.push(life(id, o, deadline));
    const a = runs[0];
    console.log(POLICIES[id].name + ' · seed ' + o.seed + ' · ' + o.difficulty + ' · ' + o.years + ' years · ' + a.ms + ' ms · state ' +
      n(a.size) + ' chars · hash ' + a.hash);
    if (!o.quiet) for (const l of a.lines) console.log('  ' + l);
    if (a.failed) fail(a.failed);
    for (const b of a.bot.bad.slice(0, 5)) fail('out of range: ' + b);
    if (a.bot.tooRich) fail('net worth above ' + n(NET_WORTH_CAP) + ': ' + a.bot.tooRich);
    for (const k of Object.keys(a.bot.maxZero)) if (a.bot.maxZero[k] > LIMIT_ZERO_DAYS) fail(k + ' stuck at 0 for ' + a.bot.maxZero[k] + ' days');
    studentChecks(id, a, o, fail);
    careerChecks(id, a, o, fail);
    goalsLine(id, a, o, fail);
    a.pid = id;
    results[id] = a;
    LIFE_RESULTS[id] = lifeLine(id, a, o);
    console.log('  lowest: ' + Object.keys(SHORT).filter((k) => a.bot.min[k] !== undefined).map((k) => SHORT[k] + Math.round(a.bot.min[k])).join(' ') +
      ' · days tight ' + a.bot.tightDays + ' · cards ' + a.bot.cards);
    if (o.twice) {
      const b = runs[1];
      const same = a.hash === b.hash && a.lines.join('\n') === b.lines.join('\n');
      console.log('  twice: ' + (same ? 'the same life (hash ' + a.hash + ')' : 'DIFFERENT (' + a.hash + ' / ' + b.hash + ')'));
      if (!same) fail('not deterministic');
    }
  }
  tradeOffs(results, o, fail);
  lifeCompare(LIFE_RESULTS, o, fail);
  goalsChecks(results, o, fail);
  wholeLife(results, o, fail);
  console.log(failures ? failures + ' failures' : 'all checks passed');
  process.exit(failures ? 1 : 0);
}

if (require.main === module) main();
module.exports = { POLICIES, life };
