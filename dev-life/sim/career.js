'use strict';

// Dev Life — sim/career.js: the career after the university (spec/career.md): the hand-over from the university, the
// job's performance and its on-the-job learning, reviews every six months with raises, bonuses and promotions,
// asking for a raise, quitting with a notice, layoffs (never lost: severance, unemployment money, the offers keep
// coming), the learning methods and their costs (books, courses, a mentor, a bootcamp, conferences), side projects
// (open source, an own app, freelance gigs, a blog), full-time freelance and a startup with Max; what the work cards
// decided (data/events.js: Max's startup, the layoff package, the four-day trial, Dana as a mentor, the course taught,
// conferences, talks, the open-source star, quitting to rest after a burnout). Used by
// sim/clock.js (hour, day, month), sim/offers.js (take), sim/events.js (fx perf / rep land on S.job / S.career), the
// 💼 and 📚 tabs, the profile (S3·C), the bot. Owner: session 3 · track A (career sim). Contract: spec/contracts.md ›
// The state › job, career.
//
// The clock's calls: Career.hour(act, frac) (work: performance, the job's XP, billed hours; side: the side project),
// Career.day() (the hand-over, the job's daily effects, the notice, the review, the layoffs, the offers' timing,
// the autopilot without a job, the gig's deadline), Career.month() (unemployment money, paid overtime, freelance
// pay, the learning's costs and certificates, the app's and the blog's money, Max's offer, the startup's year).
//
// The hand-over from the university (sim/university.js sets S.career.openToOffers at graduation or when dropping
// out; it may call this itself, guarded by `typeof Career.startSearch === 'function'`):
//   Career.startSearch(opts?)     the job search begins: open to offers, the first offer in a few days, the
//                                 internship's full-time offer (S.flags.internshipOffer / S.uni.diploma.offer, or
//                                 opts.company) as a real offer that needs no interview. Runs by itself once
//                                 (S.flags.careerStarted) when S.uni.status becomes 'graduated' or 'dropped'.
//   Without sim/university.js (an old build) the bachelor's ends on CAREER_GRAD_FALLBACK here.
// The job (the 💼 tab):
//   Career.take(offer)            starts a job (Offers.result / accept call it); the old one goes to the history
//   Career.quit() / Career.stay() a month's notice, then the job ends (no unemployment money) · cancel the notice
//   Career.askRaise() → { ok, raise } | null (once a year)
//   Career.promote(titleId) · Career.declinePromotion()   the promotion a review offered (S.career.promotion)
//   Career.layoffChoice('stay' | 'package')   the layoff card's answer (S.career.layoff)
//   Career.setOpen(bool)          Open to offers
//   Career.atHome() → 0..1        the share of the work days at home (the home desk's weight: sim/meters.js)
// The pandemic (Career.day): from HISTORY's PANDEMIC_HOME.from an office or hybrid job goes remote (S.job.lockdown);
// after PANDEMIC_HOME.until the company calls it back as hybrid by its kind, or it stays remote.
//   Career.goFreelance() · Career.output() → the work's output now · Career.perfWord(perf?) → REVIEW_BANDS' word
//   Career.freelanceGross(plans?) → { hours, paid, gross }   a freelancer's month at the plan's work hours: the hours
//                                 worked, the share clients pay for on average, the pay before tax (an offer compares it)
//   Career.freelanceQuote() → { rate, hours, paid, gross, net, cover, take } | { from: hour } | null   going freelance
//                                 now: the rate goFreelance would set and freelanceGross of that job at the day plan it
//                                 would leave (Routine.fix on a copy; null for a freelancer or a student, { from } before
//                                 FREELANCE_FROM), the own insurance and pension a month (coverMonth) and what is left
//                                 after tax and it (take)
// Days off (spec/life.md › Money; the cards' effects line, the 💼 job view, the autopilot's cost of a choice):
//   Career.vacationInfo() → { who: 'employee' | 'freelancer' | 'student' | 'none', allowance, used, left }   the paid
//                                 vacation days of this calendar year (S.career.vacation { y, used }; VACATION_DAYS)
//   Career.daysOffQuote(kind, days, from?) → { kind: 'vacation' | 'sick', who, workdays, paid, unpaid, left, allowance,
//                                 missed } | null   what days off would cost in pay (kind 'recovery' is a sick leave)
//   Career.daysOff(special)       Routine.special's call when a vacation, a sick day or a recovery begins: the paid days
//                                 taken from the allowance, the pay missed into S.job.cut (off the next salary), a feed line
//   Career.coverMonth(gross) → kr  a freelancer's own insurance and pension a month (FREELANCE_COVER; the fixed line
//                                 `cover`, kept by the job's changes and every month)
//   Career.quitOutlook() → { last, job: Offers.outlook, freelance: freelanceQuote, study: University.studyInfo | null,
//                            money, spend, months }   what comes after quitting (the 💼 tab beside Quit): the last day
//                                 after the notice, the job search without a job, freelance, the study, and how many
//                                 months the money (account + savings + fund) lasts at the month's costs (Money.spendMonth)
//   Career.perfInfo() → { perf, target, word, focus, focusMeters, low, fit, stack, ai, equip, own, ot, otExpected,
//                         otPts, core, tenure, tenureMax } | null   what moves the performance (the 💼 job view)
//   Career.promoInfo() → { title, months, minMonths, perf, nextReview, main, options: [{ id, perfNeed, rows, ready }] }
//                         | null   the next title's conditions against the hero now (rows: { id, need, have, ok, skill? })
//   Career.mentor() → { who: 'dana' | 'colleague' | null, company, can, why, chance } · Career.askMentor() → { ok } | null
//   Career.startupAnswer('sell' | 'keep')   the startup-buyout card's answer (fx startup)
//   Career.summary() → { job, net, perf, word, nextReview, reviews, promotion, layoff, notice, unemployed, open,
//                        offers: [{ offer, chance, pause }], canAskRaise, side, startup }
//   Career.profile() → { name, age, title, company, kind, since, reputation, stars, skills, history, portfolio, talks,
//                        certificates, diploma }
// Learning (the 📚 tab; the speeds: Skills.rate):
//   Career.methods(skill?) → [{ id, name, rate, cost: { kind: 'free' | 'once' | 'month' | 'big', kr } | null, ok,
//                               why: null | English key }]
//   Career.setMethod(method) → bool   the way of learning, one for every skill (false: not open now; methods() says
//                               why); the skills in focus are Skills.toggle / Skills.setFocus
//   Career.startBootcamp(skill) · Career.conference(skill) · Career.learnInfo() → { target, rate, methods, focus,
//                               pool: { ids, all }, certificates, bootcamp }
//
// CONTRACT: new fields, added by ensure(): S.career.nextOffer (hour), contacts (hour until which conference contacts
// help), reviews ([{ h, perf, result, raise, bonus }], ≤ 8), notice (hour | null), promotion ({ options, at } | null),
// layoff ({ at, package } | null), warnings (Hard), confYear, startup ({ since, next, turn, company, sale: kr | null,
// last: true once a turn's sale was turned down } | null), mentorAsk ({ at, job, company, ok } | null: the last time
// the hero asked a colleague to mentor them; ok with S.people.mentor 'colleague' while job is S.job.id), read
// ({ flags: { flag: hour }, log: { from, n } }: the card flags and answers already read), board (the month's vacancies,
// sim/offers.js › Offers.board; rolled at midnight when the month is new), filter (OFFER_FILTERS, 'all' for an old save),
// filtered ([offer]: the offers the filter held back, Offers.deliver) and vacation ({ y, used }: the paid vacation days
// taken in the calendar year y);
// S.learn.bootcamp ({ skill, until } | null). S.job gets titleSince, otHours, billed (freelance hours this month),
// rate (a freelancer's kr an hour), trial ({ until, hours }: the four-day trial), lockdown (true: sent home by the
// pandemic, until the offices open again), cut (kr after tax: the pay of unpaid days off and sick days, taken off the
// next salary by sim/money.js). A freelancer's rate grows each January to the year's (freelanceJob). S.career.side = { kind, hours: { kind: h }, since, users, income, launched, gig,
// milestones }. S.flags.careerStarted. Money lines: benefit, severance, bonus, overtime,
// freelance, side, sale, course, books; out: unpaid (Money.day: S.job.cut off the salary), the fixed line cover.

const Career = (() => {
  const TITLE = {};
  for (const t of TITLES) TITLE[t.id] = t;
  const has = (mod, fn) => !!mod && typeof mod[fn] === 'function';
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const lvl = (id) => (S.skills[id] ? S.skills[id].lvl : 0);
  const MONTH_H = 730, DAY_H = 24;
  const studying = () => ['studying', 'leave'].indexOf(S.uni.status) >= 0;
  const roundKr = (kr) => Math.round(kr / SALARY_ROUND) * SALARY_ROUND;
  const net = (gross) => Money.net(gross);
  const extraNet = (gross) => Math.max(0, net((S.job ? S.job.salary : 0) + gross) - net(S.job ? S.job.salary : 0));

  let ready = null;
  function ensure() {
    if (ready === S) return;
    ready = S;
    const C = S.career;
    for (const k of ['nextOffer', 'contacts', 'notice', 'promotion', 'layoff', 'confYear', 'startup', 'mentorAsk', 'board']) if (C[k] === undefined) C[k] = null;   // CONTRACT: new fields
    if (OFFER_FILTERS.indexOf(C.filter) < 0) C.filter = 'all';     // the 💼 Offers filter: an old save shows every offer
    if (!Array.isArray(C.filtered)) C.filtered = [];
    if (!C.vacation || typeof C.vacation !== 'object') C.vacation = { y: Cal.at(S.hour).y, used: 0 };   // CONTRACT: new field (paid days off)
    if (!C.read || typeof C.read !== 'object') C.read = { flags: {}, log: { from: S.log.from, n: S.log.cards.length } };
    if (!Array.isArray(C.reviews)) C.reviews = [];
    if (typeof C.warnings !== 'number') C.warnings = 0;
    if (S.learn.bootcamp === undefined) S.learn.bootcamp = null;
    if (S.job) {
      if (S.job.titleSince === undefined) S.job.titleSince = S.job.since;
      if (typeof S.job.otHours !== 'number') S.job.otHours = 0;
      if (S.job.nextReview === undefined || S.job.nextReview === null) S.job.nextReview = S.hour + REVIEW_MONTHS * MONTH_H;
    }
    Market.ensure();
  }

  // ── the hand-over ──

  function startSearch(opts) {
    ensure();
    const o = opts || {};
    S.flags.careerStarted = true;
    const C = S.career;
    C.openToOffers = true;
    if (!S.job && !C.unemployed) C.unemployed = { since: S.hour, benefit: 0, until: null };
    C.nextOffer = S.hour + Rng.int(OFFER_FIRST_DAYS[0], OFFER_FIRST_DAYS[1]) * DAY_H;
    const company = o.company || S.flags.internshipOffer || (S.uni.diploma && S.uni.diploma.offer) || null;
    if (company && !S.job && typeof company === 'string') {
      const it = (UNI.internships || []).find((x) => x.company === company);
      const kind = it && COMPANY_KINDS[it.id] ? it.id : 'product';
      const offer = Offers.roll({ tpl: 'internship-junior', title: 'junior', kind, company, source: 'internship' });
      const b = Offers.bestTech();
      if (b.skill && !offer.stack.some((s) => s.skill === b.skill)) offer.stack[0] = { skill: b.skill, min: offer.stack[0].min };
      offer.expires = S.hour + 2 * OFFER_KEEP_DAYS * DAY_H;
      Offers.receive(offer);
    }
    Events.feed('job', 'The job search begins: offers will come', {});
  }

  // without sim/university.js the bachelor's ends on a fixed day; and the hand-over runs once after graduation
  function handOver() {
    const U = S.uni;
    if (!has(University, 'day') && U.status === 'studying' && S.hour >= Cal.parse(CAREER_GRAD_FALLBACK)) {
      U.status = 'graduated';
      U.phase = 'summer';
      U.subjects = [];
      U.parentsHelp = 0;
      U.diploma = { year: Cal.at(S.hour).y, avg: U.avg || 4, honours: false, offer: null };
      U.stipend.level = 'none';
    }
    if (!S.flags.careerStarted && ['graduated', 'dropped', 'evening', 'master'].indexOf(U.status) >= 0) startSearch();
  }

  // ── the job ──

  function titleOf() { return S.job ? TITLE[S.job.title] : null; }

  // the work machine's part of the output: BYOD is the hero's own PC (its Focus part is already in S.calc.focus when
  // sim/computer.js gives one: Computer.pcMods().focus); a company machine replaces it for the work hours
  function equipX() {
    const e = S.job.equipment || {};
    if (e.kind === 'byod') {
      if (has(Computer, 'pcMods')) return 1;
      const m = S.computer.machines.find((x) => x.id === S.computer.main);
      return m && m.perf && m.perf.build < 0.6 ? EQUIP_OUTPUT.byodWeak : 1;
    }
    return EQUIP_OUTPUT[e.tier] || 1;
  }

  // Focus at work: with a company machine the home PC's part of Focus does not count
  function workFocus() {
    const e = S.job.equipment || {};
    let f = S.calc.focus;
    if (e.kind !== 'byod' && has(Computer, 'pcMods')) {
      const pc = Computer.pcMods();
      if (pc && typeof pc.focus === 'number') f -= pc.focus;
    }
    return Math.max(FOCUS_MIN, Math.min(FOCUS_MAX, f));
  }

  function fit() {
    const st = S.job.stack || [];
    if (!st.length) return 1;
    let t = 0;
    for (const s of st) t += clamp((lvl(s.skill) + 1) / (s.min + 1), PERF_FIT[0], PERF_FIT[1]);
    return t / st.length;
  }

  function output() {
    if (!S.job) return 0;
    const ai = Skills.isOpen('ai') ? 1 + AI_OUTPUT_X * (Market.opened('agents') ? AGENTS_AI_X : 1) * lvl('ai') : 1;
    return workFocus() * fit() * ai * equipX();
  }

  // overtime hours a day in the plan of today, against what the job's culture expects
  function overtimeAdj(day) {
    const plan = Routine.planFor(day);
    const ot = Math.max(0, (plan.work || 0) - (S.job.hours || 8));
    const exp = OVERTIME_EXPECTED[S.job.overtime] || 0;
    return ot >= exp ? Math.min(PERF_OVERTIME_MAX, (ot - exp) * PERF_OVERTIME_PT) : -(exp - ot) * PERF_UNDER_PT;
  }

  function jobXp(frac) {
    const t = titleOf();
    const xp = JOB_XP_H * S.calc.focus * (JOB_XP_GROWTH[0] + JOB_XP_GROWTH[1] * (S.job.growth || 0.5)) * frac;
    const SOFT = ['comm', 'lead', 'product', 'english'];
    let tech = (S.job.stack || []).map((s) => s.skill).filter((id) => SOFT.indexOf(id) < 0);
    // a stack of Fundamentals only (a trainee): the work itself is in its first "nice" tech skill
    if (!tech.some((id) => SKILL_FIELDS[id] && SKILL_FIELDS[id].main)) {
      const n = (S.job.nice || []).find((id) => SKILL_FIELDS[id] && SKILL_FIELDS[id].main) || Offers.bestTech().skill || 'backend';
      tech = [n].concat(tech);
    }
    if (tech.length === 1) Skills.addXp(tech[0], xp * (JOB_XP_SPLIT.main + JOB_XP_SPLIT.other));
    else if (tech.length) {
      Skills.addXp(tech[0], xp * JOB_XP_SPLIT.main);
      for (const id of tech.slice(1)) Skills.addXp(id, xp * JOB_XP_SPLIT.other / (tech.length - 1));
    }
    Skills.addXp('comm', xp * JOB_XP_SPLIT.comm * (S.job.title === 'teacher' ? 3 : 1));
    Skills.addXp('english', xp * JOB_XP_SPLIT.english * (S.job.abroad ? 2 : 1));
    if (Skills.isOpen('ai') && tech.indexOf('ai') < 0) Skills.addXp('ai', xp * JOB_XP_SPLIT.ai);
    if (t && t.soft.lead) Skills.addXp('lead', xp * t.soft.lead);
    if (t && t.soft.product) Skills.addXp('product', xp * t.soft.product);
    if (S.job.title === 'teacher') Skills.addXp('fund', xp * 0.2);
  }

  function workHour(frac) {
    const J = S.job;
    const day = Math.floor(S.hour / DAY_H);
    const tenure = Math.min(PERF_TENURE[1], PERF_TENURE[0] * (S.hour - (J.titleSince || J.since)) / 8766);
    const score = PERF_SCORE[0] + PERF_SCORE[1] * output() + overtimeAdj(day) + tenure;
    J.performance = Math.round(clamp(J.performance + (score - J.performance) * PERF_EMA * frac, 0, 100) * 1000) / 1000;
    jobXp(frac);
    if (J.title === 'freelancer') J.billed = (J.billed || 0) + frac;
  }

  // what moves the performance now: it drifts each work hour toward `target` (workHour's score) — Focus at work (the
  // meters, the home, the desk and, with BYOD, the PC), the stack's fit, AI tools, the work machine, overtime against
  // the culture (by the weekday plan), the time in the title
  function perfInfo() {
    const J = S.job;
    if (!J) return null;
    const M = S.meters;
    const focusMeters = FOCUS_W.base + (FOCUS_W.energy * M.energy + FOCUS_W.rest * M.rest + FOCUS_W.calm * M.calm) / 100;
    const low = ['rest', 'calm', 'energy'].reduce((a, b) => (M[b] < M[a] ? b : a), 'rest');
    const stack = (J.stack || []).map((s) => ({ skill: s.skill, min: s.min, have: lvl(s.skill), x: clamp((lvl(s.skill) + 1) / (s.min + 1), PERF_FIT[0], PERF_FIT[1]) }));
    const ai = Skills.isOpen('ai') ? 1 + AI_OUTPUT_X * (Market.opened('agents') ? AGENTS_AI_X : 1) * lvl('ai') : null;
    const plan = S.routine.plans.weekday;
    const core = J.hours || 8;
    const ot = Math.max(0, (plan.work || 0) - core);
    const otExpected = OVERTIME_EXPECTED[J.overtime] || 0;
    const otPts = ot >= otExpected ? Math.min(PERF_OVERTIME_MAX, (ot - otExpected) * PERF_OVERTIME_PT) : -(otExpected - ot) * PERF_UNDER_PT;
    const tenure = Math.min(PERF_TENURE[1], PERF_TENURE[0] * (S.hour - (J.titleSince || J.since)) / 8766);
    const target = clamp(PERF_SCORE[0] + PERF_SCORE[1] * output() + otPts + tenure, 0, 100);
    const e = J.equipment || {};
    return { perf: J.performance, target, word: perfWord(target), focus: workFocus(), focusMeters, low, lowValue: Math.round(M[low]),
      fit: fit(), stack, ai, equip: equipX(), own: e.kind === 'byod', ot, otExpected, otPts, core, tenure, tenureMax: PERF_TENURE[1] };
  }

  // a freelancer's month at the plan's work hours (the plans given, else the routine's): the hours worked, the share
  // the clients pay for on average (FREELANCE_BILLED's middle × the stack's demand × the reputation, as month() pays),
  // the pay before tax at the rate. The comparison of an offer and the routine's money preview use it
  // the reputation's part of the share clients pay for (FREELANCE_REP_X from 0 to 100)
  const repX = () => FREELANCE_REP_X[0] + (FREELANCE_REP_X[1] - FREELANCE_REP_X[0]) * clamp(S.career.reputation, 0, 100) / 100;
  function freelanceGross(plans) {
    const J = S.job;
    if (!J || J.title !== 'freelancer') return null;
    const p = plans || S.routine.plans;
    const hours = ((p.weekday.work || 0) * 5 + (p.weekend.work || 0) * 2) * 365.25 / 12 / 7;
    const mid = (FREELANCE_BILLED[0] + FREELANCE_BILLED[1]) / 2;
    const paid = clamp(mid * Market.stackDemand(J.stack) * repX(), 0.2, 1);
    return { hours: Math.round(hours), paid: Math.round(paid * 100) / 100, gross: roundKr(hours * paid * (J.rate || Offers.base('freelancer'))) };
  }

  // ── days off: paid vacation, unpaid days, sick pay (spec/life.md › Money) ──

  // the paid vacation days this calendar year: the allowance, the days taken, the days left (an employee's; a
  // freelancer, a student or no job has none: who says which)
  function vacationInfo() {
    ensure();
    const J = S.job, V = S.career.vacation, y = Cal.at(S.hour).y;
    const used = V && V.y === y ? V.used : 0;
    const who = J && J.title === 'freelancer' ? 'freelancer' : J && J.salary > 0 ? 'employee' : !J && S.uni.job ? 'student' : 'none';
    return { who, allowance: who === 'employee' ? VACATION_DAYS : 0, used: who === 'employee' ? used : 0, left: who === 'employee' ? Math.max(0, VACATION_DAYS - used) : 0 };
  }

  // the days of a span (hours) whose noon falls in it, by the plan they would follow: weekdays and weekends
  function spanDays(from, until, fn) {
    for (let d = Math.floor(from / DAY_H); d * DAY_H + 12 < until; d++) if (d * DAY_H + 12 >= from) fn(d, Cal.isWeekend(d));
  }

  // what `days` off from `from` (default now) cost in pay, without taking them: kind 'vacation' | 'sick' | 'recovery'
  // (a sick leave). An employee: the work days (Monday to Friday) × a day's pay after tax (the month's / WORKDAYS_MONTH)
  // — a vacation's days paid while the year's allowance lasts, the rest unpaid; a sick day the first SICK_UNPAID_DAYS
  // unpaid, then SICK_PAY. A freelancer: the hours the plan would work those days × the share clients pay × the rate,
  // after the month's tax — never paid. A student job: its hours those days × its pay an hour. Without work nothing.
  // → { kind: 'vacation' | 'sick', who, workdays, paid, unpaid, left, allowance, missed (kr after tax) } | null
  function daysOffQuote(kind, days, from) {
    ensure();
    const sick = kind === 'sick' || kind === 'recovery';
    if (!sick && kind !== 'vacation') return null;
    const h0 = from === undefined ? S.hour : from, h1 = h0 + Math.max(1, Math.round((days || 1) * DAY_H));
    const V = vacationInfo(), J = S.job, P = S.routine.plans;
    const q = { kind: sick ? 'sick' : 'vacation', who: V.who, workdays: 0, paid: 0, unpaid: 0, left: V.left, allowance: V.allowance, missed: 0 };
    if (V.who === 'employee') {
      spanDays(h0, h1, (d, weekend) => { if (!weekend) q.workdays++; });
      const day = net(J.salary) / WORKDAYS_MONTH;
      if (sick) {
        q.unpaid = Math.min(q.workdays, SICK_UNPAID_DAYS);
        q.paid = q.workdays - q.unpaid;
        q.missed = day * (q.unpaid + q.paid * (1 - SICK_PAY));
      } else {
        q.paid = Math.min(V.left, q.workdays);
        q.unpaid = q.workdays - q.paid;
        q.missed = day * q.unpaid;
      }
    } else if (V.who === 'freelancer') {
      let hours = 0;
      spanDays(h0, h1, (d, weekend) => { const w = (weekend ? P.weekend : P.weekday).work || 0; if (w > 0) { q.workdays++; hours += w; } });
      const g = freelanceGross();
      const keep = g && g.gross > 0 ? net(g.gross) / g.gross : TAX_KEEP_LOW;
      q.unpaid = q.workdays;
      q.missed = hours * (g ? g.paid : 0) * (J.rate || Offers.base('freelancer')) * keep;
    } else if (V.who === 'student') {
      let hours = 0;
      const jh = S.uni.job.hours || {};
      spanDays(h0, h1, (d, weekend) => { const w = jh[weekend ? 'weekend' : 'weekday'] || 0; if (w > 0) { q.workdays++; hours += w; } });
      q.unpaid = q.workdays;
      q.missed = hours * (has(University, 'jobHourPay') ? University.jobHourPay() : 0);
    }
    q.missed = Math.round(q.missed / 10) * 10;
    return q;
  }

  // the days off begin (Routine.special): an employee's paid days are taken from the year's allowance and the pay
  // they miss (unpaid days, sick days' cut) waits in S.job.cut to come off the next salary (Money.day); a freelancer's
  // and a student's days bill no hours by themselves. A feed line says what it costs.
  function daysOff(sp) {
    const q = daysOffQuote(sp.kind, (sp.until - sp.from) / DAY_H, sp.from);
    if (!q || !q.workdays) return q;
    sp.paid = q.paid; sp.unpaid = q.unpaid; sp.missed = q.missed;
    if (q.who === 'employee') {
      const y = Cal.at(S.hour).y, C = S.career;
      if (q.kind === 'vacation') {
        if (!C.vacation || C.vacation.y !== y) C.vacation = { y, used: 0 };
        C.vacation.used += q.paid;
      }
      if (q.missed > 0) S.job.cut = Math.round((S.job.cut || 0) + q.missed);
      if (q.kind === 'vacation' && q.paid) Events.feed('money', 'Paid vacation: {n} days, {left} left this year', { n: q.paid, left: Math.max(0, q.left - q.paid) });
      if (q.kind === 'vacation' && q.unpaid) Events.feed('money', 'Days off without pay: ≈ {n} less', { n: q.missed });
      if (q.kind === 'sick' && q.missed > 0) Events.feed('money', 'Sick days: ≈ {n} less pay', { n: q.missed });
    } else if (q.missed > 0) Events.feed('money', q.kind === 'sick' ? 'Sick days without pay: ≈ {n} less' : 'Days off without pay: ≈ {n} less', { n: q.missed });
    return q;
  }

  // a freelancer's own insurance and pension: a fixed money line `cover` (FREELANCE_COVER of the month's pay before tax
  // at the day plan), none without freelance — kept up to date when the job changes and every month
  function coverMonth(gross) { return roundKr(FREELANCE_COVER * Math.max(0, gross || 0)); }
  function cover() {
    const F = S.money.fixed;
    const i = F.findIndex((f) => f.id === 'cover');
    const g = S.job && S.job.title === 'freelancer' ? freelanceGross() : null;
    const kr = g ? coverMonth(g.gross) : 0;
    if (kr > 0) {
      const line = { id: 'cover', kind: 'cover', amount: kr, ref: 'freelance' };
      if (i >= 0) F[i] = line; else F.push(line);
    } else if (i >= 0) F.splice(i, 1);
  }

  // ── side projects ──

  function sideState() {
    const kind = S.routine.choices.side || 'opensource';
    let s = S.career.side;
    if (!s || typeof s !== 'object' || !s.hours) s = S.career.side = { kind, hours: {}, since: S.hour, users: 0, income: 0, launched: false, gig: null, milestones: 0 };
    s.kind = kind;
    return s;
  }

  function appQuality() {
    const tech = Math.max(lvl('mobile'), lvl('web')) * 0.6 + lvl('backend') * 0.4;
    return clamp((tech + lvl('product')) / 12 + 0.3, 0.3, 1.6);
  }

  function newGig() {
    const best = ['web', 'backend', 'mobile'].reduce((a, b) => (lvl(b) > lvl(a) ? b : a), 'web');
    const hours = Rng.int(GIG.hours[0], GIG.hours[1]);
    const rate = Market.lerp(GIG.rate, Cal.yearF(S.hour)) * (0.8 + 0.1 * lvl(best));
    const names = COMPANY_KINDS.agency.names.concat(COMPANY_KINDS.startup.names);
    return { client: Rng.pick(names), fee: roundKr(rate * hours), hours, done: 0, skill: best, due: S.hour + Rng.int(GIG.days[0], GIG.days[1]) * DAY_H, late: false };
  }

  function sideHour(frac) {
    const s = sideState();
    const f = S.calc.focus;
    s.hours[s.kind] = (s.hours[s.kind] || 0) + frac;
    const C = S.career;
    if (s.kind === 'opensource') {
      C.reputation = clamp(C.reputation + SIDE_OSS.repH * frac * f, 0, 100);
      const m = Math.floor(s.hours.opensource / SIDE_OSS.milestoneH);
      if (m > s.milestones) {
        s.milestones = m;
        C.portfolio.push({ kind: 'opensource', id: 'oss-' + m, hour: S.hour });
      }
    } else if (s.kind === 'app') {
      if (!s.launched && s.hours.app >= SIDE_APP.launchH) {
        s.launched = true;
        s.users = Math.round(Rng.range(SIDE_APP.users[0], SIDE_APP.users[1]) * appQuality());
        C.portfolio.push({ kind: 'app', id: 'app-' + Cal.at(S.hour).y, hour: S.hour });
        C.reputation = clamp(C.reputation + 3, 0, 100);
        Events.feed('job', 'Your app is live: {n} users', { n: s.users });
      }
    } else if (s.kind === 'freelance') {
      if (!s.gig) { s.gig = newGig(); Events.feed('job', 'A new freelance gig: {n} for {h} hours', { n: s.gig.fee, h: s.gig.hours }); }
      const g = s.gig;
      g.done += frac * f;
      if (g.done >= g.hours) {
        const fee = Math.round(g.fee * (g.late ? GIG.late.pay : 1));
        Money.add('freelance', net(fee));
        C.portfolio.push({ kind: 'gig', id: 'gig-' + S.hour, hour: S.hour });
        if (!g.late) C.reputation = clamp(C.reputation + 1, 0, 100);
        Events.feed('job', g.late ? 'Freelance gig done late: the client paid {n}' : 'Freelance gig done: +{n}', { n: net(fee) });
        s.gig = null;
      }
    } else if (s.kind === 'blog') {
      C.reputation = clamp(C.reputation + SIDE_BLOG.repH * frac * f, 0, 100);
    }
    while (C.portfolio.length > 40) C.portfolio.splice(2, 1);
  }

  function hour(act, frac) {
    ensure();
    if (act === 'work' && S.job) workHour(frac);
    else if (act === 'side') sideHour(frac);
  }

  // ── reviews, promotions, raises ──

  function perfWord(p) {
    const v = p === undefined ? (S.job ? S.job.performance : 0) : p;
    for (const b of REVIEW_BANDS) if (v >= b[0]) return b[1];
    return 'improve';
  }

  function marketSalary(titleId) {
    const J = S.job;
    return Offers.salaryFor(titleId || J.title, J.kind, J.stack, { abroad: J.abroad, where: J.where });
  }

  function mainSkill() {
    const st = (S.job.stack || []).find((s) => SKILL_FIELDS[s.skill] && SKILL_FIELDS[s.skill].main);
    return st ? st.skill : Offers.bestTech().skill;
  }

  function promoOptions() {
    const t = titleOf();
    if (!t || !t.next.length) return [];
    const months = (S.hour - (S.job.titleSince || S.job.since)) / MONTH_H;
    if (months < (PROMO_MIN_MONTHS[t.id] || 24)) return [];
    const main = lvl(mainSkill());
    const exp = Offers.experience();
    return t.next.filter((id) => {
      const n = TITLE[id];
      if (!n || main < n.level || (n.years || 0) > exp) return false;
      for (const k of Object.keys(n.needs)) if (lvl(k) < n.needs[k]) return false;
      return true;
    });
  }

  // the next title's conditions, as promoOptions() and review() check them, against the hero now: the months in the
  // title, the main stack skill's level, the years of work (great reviews add PROMO_GREAT_YEARS each), the soft
  // skills, the performance a review needs
  function promoInfo() {
    const J = S.job, t = titleOf();
    if (!J || !t || !t.next.length || J.title === 'freelancer' || J.title === 'founder') return null;
    const months = (S.hour - (J.titleSince || J.since)) / MONTH_H;
    const minMonths = PROMO_MIN_MONTHS[t.id] || 24;
    const main = mainSkill();
    const exp = Offers.experience();
    const perf = J.performance;
    const options = t.next.filter((id) => TITLE[id]).map((id) => {
      const n = TITLE[id];
      const perfNeed = n.rank >= TITLE.lead.rank ? PROMO_PERF_LEAD : PROMO_PERF;
      const rows = [
        { id: 'months', need: minMonths, have: Math.floor(months), ok: months >= minMonths },
        { id: 'skill', skill: main, need: n.level, have: lvl(main), ok: lvl(main) >= n.level },
        { id: 'years', need: n.years || 0, have: exp, ok: (n.years || 0) <= exp }
      ];
      for (const k of Object.keys(n.needs || {})) rows.push({ id: 'skill', skill: k, need: n.needs[k], have: lvl(k), ok: lvl(k) >= n.needs[k] });
      rows.push({ id: 'perf', need: perfNeed, have: Math.round(perf), ok: perf >= perfNeed });
      return { id, perfNeed, rows, ready: rows.every((r) => r.ok) };
    });
    return { title: t.id, months, minMonths, perf, nextReview: J.nextReview, main, options };
  }

  function review() {
    const J = S.job;
    const t = titleOf();
    J.nextReview = (J.nextReview || S.hour) + REVIEW_MONTHS * MONTH_H;
    if (J.nextReview <= S.hour) J.nextReview = S.hour + REVIEW_MONTHS * MONTH_H;
    if (!t || J.title === 'freelancer' || J.title === 'founder') return null;
    const perf = J.performance;
    const band = perfWord(perf);
    const r = REVIEW_RAISE[band];
    const pct = Rng.range(r[0], r[1]) * (0.8 + 0.2 * Market.stackDemand(J.stack));
    const top = Math.max(J.salary, Offers.bandTop(J.title));
    // BALANCE (session 6 · A): never below the band's floor after a review (SALARY_BAND_FLOOR, the yearly pay round)
    const floor = roundKr(Offers.bandTop(J.title) / SALARY_BAND_TOP * SALARY_BAND_FLOOR);
    const salary = Math.max(roundKr(Math.min(J.salary * (1 + pct), top)), Math.min(floor, top));
    const raise = Math.max(0, salary - J.salary);
    J.salary += raise;
    let bonus = 0;
    if (REVIEW_BONUS[band]) {
      bonus = roundKr(J.salary * REVIEW_BONUS[band]);
      Money.add('bonus', extraNet(bonus));
      Events.feed('money', 'Bonus +{n}', { n: extraNet(bonus) });
    }
    const KEY = { great: 'Review: great work. Raise +{n} a month', good: 'Review: good work. Raise +{n} a month', ok: 'Review: fine. Raise +{n} a month', improve: "Review: let's improve. A plan for the next six months" };
    Events.feed('job', band === 'ok' && !raise ? 'Review: fine, no raise this time' : KEY[band], { n: raise });
    const C = S.career;
    if (REVIEW_REP[band]) C.reputation = clamp(C.reputation + REVIEW_REP[band], 0, 100);
    let options = null;
    if (perf >= PROMO_PERF) {
      const o = promoOptions().filter((id) => TITLE[id].rank < TITLE.lead.rank || perf >= PROMO_PERF_LEAD);
      if (o.length) {
        options = o;
        C.promotion = { options: o, at: S.hour };
        Events.feed('job', 'A promotion is offered: {title}', { title: o[0] });
      }
    }
    if (band === 'improve' && S.difficulty === 'hard') {
      C.warnings++;
      if (C.warnings > REVIEW_HARD_WARNINGS) { lose('review'); return { result: band, raise, bonus }; }
      if (C.warnings === REVIEW_HARD_WARNINGS) Events.feed('job', 'A warning after the review: one more like this and the job ends', {});
    } else if (band !== 'improve') C.warnings = 0;
    C.reviews.push({ h: S.hour, perf: Math.round(perf), result: band, raise, bonus });
    while (C.reviews.length > 8) C.reviews.shift();
    Bus.emit('review', { result: band, raise, bonus, perf: Math.round(perf), promotion: options });
    Events.hook('review');
    return { result: band, raise, bonus, promotion: options };
  }

  function retitle(id) {
    const J = S.job, from = TITLE[J.title], to = TITLE[id];
    const tech = J.stack.filter((s) => SKILL_FIELDS[s.skill] && SKILL_FIELDS[s.skill].main && !(s.skill in (to.needs || {})))
      .map((s) => ({ skill: s.skill, min: Math.max(1, s.min + to.level - from.level) }));
    const needs = Object.keys(to.needs || {}).map((k) => ({ skill: k, min: to.needs[k] }));
    J.stack = tech.slice(0, Math.max(1, 3 - needs.length)).concat(needs).slice(0, 3);
    J.title = id;
  }

  function promote(id) {
    const C = S.career, J = S.job;
    if (!J || !C.promotion || C.promotion.options.indexOf(id) < 0) return false;
    C.history.push({ title: J.title, kind: J.kind, company: J.company, from: J.titleSince || J.since, to: S.hour, why: 'promoted' });
    retitle(id);
    J.salary = roundKr(Math.min(Offers.bandTop(id), Math.max(J.salary * (1 + PROMO_RAISE), marketSalary(id))));
    J.titleSince = S.hour;
    J.performance = Math.min(J.performance, 75);
    C.promotion = null;
    Events.feed('job', 'Promoted to {title}', { title: id });
    Bus.emit('promotion', { title: id });
    Routine.fix();
    return true;
  }

  function declinePromotion() {
    if (!S.career.promotion) return false;
    S.career.promotion = null;
    Events.feed('job', 'You said no to the promotion', {});
    return true;
  }

  function canAskRaise() { return !!S.job && S.job.title !== 'freelancer' && S.job.title !== 'founder' && S.career.raiseAsked !== Cal.at(S.hour).y; }

  function askRaise() {
    if (!canAskRaise()) return null;
    const J = S.job, A = RAISE_ASK;
    S.career.raiseAsked = Cal.at(S.hour).y;
    const best = S.career.offers.reduce((m, o) => Math.max(m, o.salary), 0);
    const inHand = best > J.salary;
    const p = clamp(A.base + A.perf * (J.performance - 50) + A.demand * (Market.stackDemand(J.stack) - 1) + (inHand ? A.offer : 0), 0.05, 0.95);
    if (!Rng.chance(p)) { Events.feed('job', 'Raise talk: not this time', {}); return { ok: false, raise: 0 }; }
    let salary = J.salary * (1 + Rng.range(A.pct[0], A.pct[1]));
    if (inHand) salary = Math.max(salary, Math.min(best, J.salary * 1.2));
    salary = Math.min(salary, Math.max(J.salary, Offers.bandTop(J.title)));
    const raise = Math.max(0, roundKr(salary) - J.salary);
    J.salary += raise;
    Events.feed('job', 'Raise talk: +{n} a month', { n: raise });
    return { ok: true, raise };
  }

  // ── starting and ending a job ──

  function take(offer) {
    ensure();
    const C = S.career;
    if (S.job) C.history.push({ title: S.job.title, kind: S.job.kind, company: S.job.company, from: S.job.titleSince || S.job.since, to: S.hour, why: 'left' });
    mentorEnds();
    const i = C.offers.findIndex((o) => o.id === offer.id);
    if (i >= 0) C.offers.splice(i, 1);
    S.job = Object.assign({}, offer, { expires: null, performance: PERF_START, since: S.hour, nextReview: S.hour + REVIEW_MONTHS * MONTH_H,
      titleSince: S.hour, otHours: 0 });
    C.unemployed = null;
    C.notice = null;
    C.promotion = null;
    C.layoff = null;
    C.warnings = 0;
    // Open to offers stays as the player set it: a new job does not switch it off
    const gap = C.openToOffers ? OFFER_EVERY_DAYS : OFFER_RECRUITER_DAYS;
    C.nextOffer = S.hour + Math.round(Rng.range(gap[0], gap[1]) * DAY_H);
    if (offer.title === 'founder') C.startup = { since: S.hour, next: S.hour + 12 * MONTH_H, turn: 0, company: offer.company };
    if (S.learn.bootcamp) endBootcamp();
    Routine.fix();
    cover();
    Events.feed('job', 'You start as {title} at {company}', { title: offer.title, company: offer.company });
    Bus.emit('jobStart', { offer: S.job });
    Events.hook('jobStart');
    return true;
  }

  // the job ends: to the history, without a job; benefit: unemployment money a month (after tax)
  function leave(why, benefit) {
    const C = S.career, J = S.job;
    if (!J) return;
    C.history.push({ title: J.title, kind: J.kind, company: J.company, from: J.titleSince || J.since, to: S.hour, why });
    mentorEnds();
    S.job = null;
    C.unemployed = { since: S.hour, benefit: benefit || 0, until: benefit ? S.hour + BENEFIT_MONTHS * MONTH_H : null };
    C.notice = null;
    C.promotion = null;
    C.layoff = null;
    C.startup = null;
    C.openToOffers = true;
    C.nextOffer = S.hour + Rng.int(OFFER_AFTER_JOB_DAYS[0], OFFER_AFTER_JOB_DAYS[1]) * DAY_H;
    Routine.fix();
    cover();
  }

  function lose(why) {
    const J = S.job;
    if (!J) return;
    const sev = SEVERANCE_MONTHS * net(J.salary);
    Money.add('severance', sev);
    Events.feed('job', why === 'review' ? "Let's part ways: severance +{n}" : 'Laid off at {company}: severance +{n}', { company: J.company, n: sev });
    const benefit = Math.round(net(J.salary) * BENEFIT_SHARE);
    leave(why === 'review' ? 'let go' : 'laid off', benefit);
    Bus.emit('jobLost', { why });
  }

  function quit() {
    if (!S.job || S.career.notice) return false;
    S.career.notice = S.hour + NOTICE_DAYS * DAY_H;
    Events.feed('job', 'You gave notice: one more month at {company}', { company: S.job.company });
    return true;
  }

  function stay() {
    if (!S.career.notice) return false;
    S.career.notice = null;
    return true;
  }

  function setOpen(on) {
    ensure();
    const C = S.career;
    C.openToOffers = !!on;
    if (on && (C.nextOffer === null || C.nextOffer - S.hour > OFFER_EVERY_DAYS[1] * DAY_H)) Offers.schedule();
    return true;
  }

  function layoffRoll() {
    const J = S.job;
    if (!J || ['freelancer', 'founder'].indexOf(J.title) >= 0 || S.career.layoff) return;
    if ((S.hour - J.since) < 90 * DAY_H) return;
    const x = (DIFFICULTY[S.difficulty] || DIFFICULTY.medium).shocks;
    const pYear = LAYOFF_BASE * (1 - (J.stability || 0.85)) * x + Market.layoffs();
    if (!Rng.chance(pYear / 365)) return;
    if (J.performance >= LAYOFF_SAFE_PERF) { Events.feed('job', 'Layoffs at {company}: the company kept you', { company: J.company }); return; }
    if (Rng.chance(LAYOFF_CHOICE)) {
      S.career.layoff = { at: S.hour, package: roundKr(LAYOFF_PACKAGE_MONTHS * J.salary) };
      Events.feed('job', 'Layoffs at {company}: stay with more work, or take the package?', { company: J.company });
      return;
    }
    lose('layoff');
  }

  function layoffChoice(c) {
    const L = S.career.layoff, J = S.job;
    if (!L || !J) return false;
    S.career.layoff = null;
    if (c === 'package') {
      const kr = LAYOFF_PACKAGE_MONTHS * net(J.salary);
      Money.add('severance', kr);
      Events.feed('job', 'You took the package: +{n}', { n: kr });
      leave('package', Math.round(net(J.salary) * BENEFIT_SHARE));
      Bus.emit('jobLost', { why: 'package' });
    } else {
      J.stress = Math.round(Math.min(1, (J.stress || 0.4) + LAYOFF_STAY_STRESS) * 100) / 100;
      Events.feed('job', 'You stayed: more work for the same pay', {});
    }
    return true;
  }

  // ── the pandemic (spec/timeline.md › chapter 4) ──

  // the share of the work days spent at home (0..1): remote 1, hybrid by its office days, office 0, no job 0
  function atHome() {
    const J = S.job;
    if (!J) return 0;
    if (J.where === 'remote') return 1;
    if (J.where === 'hybrid') return clamp(1 - (J.officeDays || 3) / 5, 0, 1);
    return 0;
  }

  // the HISTORY day PANDEMIC_HOME.from closes the offices: an office or hybrid job goes remote (S.job.lockdown marks
  // it); after PANDEMIC_HOME.until the company calls its people back as hybrid by its kind, or stays remote for good
  function lockdown() {
    const J = S.job;
    if (!J) return;
    const H = S.market.history || [];
    const back = H.indexOf(PANDEMIC_HOME.until) >= 0;
    if (!back && J.where !== 'remote' && H.indexOf(PANDEMIC_HOME.from) >= 0) {
      J.lockdown = true;
      J.where = 'remote';
      J.officeDays = 0;
      Routine.fix();
      Events.feed('job', 'The office of {company} is closed: you work from home now', { company: J.company });
    } else if (back && J.lockdown) {
      J.lockdown = false;
      const p = J.abroad ? PANDEMIC_HOME.abroad : PANDEMIC_HOME.hybrid[J.kind];
      if (Rng.chance(typeof p === 'number' ? p : 0.5)) {
        J.where = 'hybrid';
        J.officeDays = Rng.int(PANDEMIC_HOME.days[0], PANDEMIC_HOME.days[1]);
        Events.feed('job', '{company} opens its office again: {n} days a week there, the rest at home', { company: J.company, n: J.officeDays });
      } else Events.feed('job', '{company} stays remote: you keep working from home', { company: J.company });
      Routine.fix();
    }
  }

  // a freelancer's job as goFreelance makes it (no id yet) and the rate it starts at: the year's base × the best skill
  function freelanceJob() {
    const b = Offers.bestTech();
    return { tpl: 'freelance', kind: 'own', company: S.hero.name, title: 'freelancer', salary: 0,
      hours: FREELANCE_HOURS, overtime: 'none', overtimePaid: false, where: 'remote', officeDays: 0, dist: 'inner', abroad: false,
      stack: [{ skill: b.skill || 'web', min: Math.max(1, b.lvl) }], nice: [], equipment: { kind: 'byod', tier: null, minRamGB: null, model: null },
      stress: 0.45, growth: 0.55, novelty: 0.65, stability: 0.7, perks: [], team: 'distributed',
      needs: { diploma: false, master: false, english: 2 }, expires: null, source: 'own', kept: false, countered: false, prep: false,
      rate: Math.round(Offers.base('freelancer') * (0.85 + 0.05 * Math.max(0, b.lvl - 3)) / 10) * 10 };
  }

  function goFreelance() {
    ensure();
    if (S.hour < Cal.parse(FREELANCE_FROM) || studying() || (S.job && S.job.title === 'freelancer')) return false;
    if (S.job) leave('freelance', 0);
    const offer = Object.assign({ id: State.id('o') }, freelanceJob());
    const rate = offer.rate;
    delete offer.rate;
    take(offer);
    S.job.rate = rate;
    S.job.billed = 0;
    S.job.nextReview = null;
    cover();
    return true;
  }

  // going freelance now, without doing it: the rate and the month at the day plan the freelance job would leave
  function freelanceQuote() {
    ensure();
    if (studying() || (S.job && S.job.title === 'freelancer')) return null;
    if (S.hour < Cal.parse(FREELANCE_FROM)) return { from: Cal.parse(FREELANCE_FROM) };
    const job = S.job, routine = S.routine;
    S.routine = JSON.parse(JSON.stringify(routine));
    S.job = Object.assign({ id: 'quote', performance: PERF_START, since: S.hour, titleSince: S.hour, nextReview: null, otHours: 0, billed: 0 }, freelanceJob());
    try {
      Routine.fix();
      const g = freelanceGross();
      const c = coverMonth(g.gross);
      return { rate: S.job.rate, hours: g.hours, paid: g.paid, gross: g.gross, net: roundKr(net(g.gross)), cover: c, take: roundKr(net(g.gross) - c) };
    } finally {
      S.job = job;
      S.routine = routine;
    }
  }

  // what comes after quitting: the options and how long the money lasts (the 💼 tab beside Quit, the quit card)
  function quitOutlook() {
    ensure();
    if (!S.job) return null;
    const M = S.money;
    const money = Math.max(0, Math.round((M.cash || 0) + (M.savings || 0) + (M.fund || 0)));
    const spend = Math.max(SALARY_ROUND, roundKr(Money.spendMonth()));
    const study = has(University, 'studyInfo') ? University.studyInfo() : null;
    return { last: S.career.notice || S.hour + NOTICE_DAYS * DAY_H, job: Offers.outlook({ first: OFFER_AFTER_JOB_DAYS }), freelance: freelanceQuote(),
      study: study && !study.pending ? study : null, money, spend, months: Math.floor(money / spend * 10) / 10 };
  }

  // ── startup ──

  // the startup's year (spec/career.md › Side projects … a startup): every turn comes as a card that says what
  // happened — investors (a salary from now), a new idea, a buyer's offer that waits for the hero's answer (Sell your
  // share / Keep building), or the end (the hero gets Product, Leadership and Reputation and goes back to the market)
  function startupTurn() {
    const C = S.career, st = C.startup, J = S.job;
    // a buyer's offer still waits for the answer (its card again if it got lost)
    if (st.sale) {
      if (!Events.pending('startup-buyout')) Events.offer('startup-buyout', { company: st.company || J.company, n: st.sale });
      st.next = S.hour + MONTH_H;
      return;
    }
    st.turn++;
    st.next = S.hour + 12 * MONTH_H;
    const s = (lvl('product') + lvl('lead')) / 2;
    const O = STARTUP.odds;
    const last = st.turn >= STARTUP.years || !!st.last;
    const w = last ? { sold: O.sold + O.grow / 2 + STARTUP.skillX * s, closed: O.closed + O.pivot } :
      { grow: O.grow + STARTUP.skillX * s, pivot: O.pivot, sold: O.sold + STARTUP.skillX * s / 2, closed: O.closed };
    const keys = Object.keys(w);
    const pick = Rng.weighted(keys, (k) => w[k]);
    const company = st.company || J.company;
    if (pick === 'grow') {
      J.salary = roundKr(Math.max(J.salary, Offers.base('founder') * (0.8 + Rng.range(0, 0.4))));
      Events.feed('job', 'The startup got investors: a salary of {n} a month', { n: J.salary });
      Events.offer('startup-funded', { company, n: J.salary });
    } else if (pick === 'pivot') {
      C.reputation = clamp(C.reputation + 1, 0, 100);
      Events.feed('job', 'The startup changes its idea and tries again', {});
      Events.offer('startup-pivot', { company });
    } else if (pick === 'sold') {
      st.sale = roundKr(Money.price(Rng.range(STARTUP.payout[0], STARTUP.payout[1])) * STARTUP.equity * (1 + s / 10));
      Events.feed('job', 'A bigger company wants to buy {company}: your share is {n}', { company, n: st.sale });
      Events.offer('startup-buyout', { company, n: st.sale });
    } else {
      Skills.addXp('product', Skills.need(lvl('product')) * 0.5);
      Skills.addXp('lead', Skills.need(lvl('lead')) * 0.5);
      C.reputation = clamp(C.reputation + 8, 0, 100);
      Events.feed('job', 'The startup closes. You learned a lot', {});
      leave('closed', 0);
      Events.offer('startup-closed', { company });
    }
  }

  // the startup-buyout card's answer (fx startup): sell — the share's money ('sale'), Reputation, the job ends;
  // keep — the startup goes on, its next yearly turn is a last one (bought or closed)
  function startupAnswer(v) {
    const C = S.career, st = C.startup, J = S.job;
    if (!st || !J || J.title !== 'founder' || !st.sale) return false;
    const kr = st.sale;
    st.sale = null;
    if (v === 'sell') {
      Money.add('sale', kr);
      C.reputation = clamp(C.reputation + 10, 0, 100);
      Events.feed('job', 'You sold your share of {company}: +{n}', { company: st.company || J.company, n: kr });
      leave('sold', 0);
      return true;
    }
    st.last = true;
    st.next = S.hour + 12 * MONTH_H;
    Events.feed('job', 'You said no to the buyer: {company} goes on', { company: st.company || J.company });
    return true;
  }

  // ── what the cards decided (data/events.js sets the flags; the cards' own fx already gave their meters, XP and
  // reputation): the once-only flags are read once (S.career.read.flags), the cards that come again are read from this
  // year's answers (S.log.cards, 'cardId:choiceId') ──

  const CARD_FLAGS = ['startupJoin', 'layoffPackage', 'fourDayTrial', 'mentorDana', 'taughtCourse'];

  function joinMax() {
    if (S.job && S.job.title === 'founder') return;
    const o = Offers.roll({ tpl: 'max-startup', title: 'founder', company: 'Byteforge', source: 'max' });
    Events.feed('job', 'You join Max\'s startup', {});
    take(o);
  }

  function cardFlag(f) {
    const C = S.career, J = S.job;
    if (f === 'startupJoin') joinMax();
    else if (f === 'layoffPackage' && J) {
      const kr = SEVERANCE_MONTHS * net(J.salary);
      Money.add('severance', kr);
      Events.feed('job', 'You took the package: +{n}', { n: kr });
      leave('package', Math.round(net(J.salary) * BENEFIT_SHARE));
      Bus.emit('jobLost', { why: 'package' });
    } else if (f === 'fourDayTrial' && J && !J.trial) {
      J.trial = { until: S.hour + 6 * MONTH_H, hours: J.hours };
      J.hours = Math.min(J.hours, OFFER_FOURDAY_HOURS);
      Routine.fix();
    } else if (f === 'taughtCourse') {
      const id = 'uni-course-' + Cal.at(S.hour).y;
      C.talks.push({ id, hour: S.hour });
      C.portfolio.push({ kind: 'talk', id, hour: S.hour });
    }
    // mentorDana: read where the mentor counts (hasMentor)
  }

  function cardAnswer(a) {
    const C = S.career;
    const y = Cal.at(S.hour).y;
    if (a === 'conference-trip:job' || a === 'conference-trip:own') C.contacts = S.hour + CONTACTS_DAYS * DAY_H;
    else if (a === 'open-source-noticed:grow' || a === 'open-source-noticed:helpers') C.contacts = S.hour + 365 * DAY_H;
    else if (a === 'talk-invite:speak' || a === 'meetup-talk:talk') {
      const id = (a === 'meetup-talk:talk' ? 'meetup-' : 'talk-') + y;
      if (!C.talks.some((t) => t.id === id)) { C.talks.push({ id, hour: S.hour }); C.portfolio.push({ kind: 'talk', id, hour: S.hour }); }
      C.contacts = S.hour + CONTACTS_DAYS * DAY_H;
    } else if (a === 'burnout:quit' && S.job) quit();
  }

  // parental leave (the kid-born card sets S.flags.parentalLeave, read once a child): PARENTAL_LEAVE_WEEKS of
  // PARENTAL_LEAVE_HOURS at work a weekday, the freed hours to the family, the review waits as long, the lost hours'
  // pay less the parental benefit as a fixed money line 'leave'. CONTRACT: S.job.parental { until, hours } (new).
  function parentalLeave() {
    const J = S.job;
    if (!J || J.parental || J.title === 'freelancer' || J.title === 'founder' || !(J.hours > PARENTAL_LEAVE_HOURS)) return;
    const h0 = J.hours, weeks = PARENTAL_LEAVE_WEEKS;
    J.parental = { until: S.hour + weeks * 7 * DAY_H, hours: h0 };
    J.hours = PARENTAL_LEAVE_HOURS;
    if (J.nextReview) J.nextReview += weeks * 7 * DAY_H;
    const cut = Math.round(net(J.salary) * (1 - PARENTAL_LEAVE_HOURS / h0) * (1 - PARENTAL_LEAVE_PAY));
    S.money.fixed = S.money.fixed.filter((f) => f.id !== 'leave');
    if (cut > 0) S.money.fixed.push({ id: 'leave', kind: 'leave', amount: cut, ref: 'parental' });
    Routine.fix();
    const fam = S.routine.plans.weekday.family || 0;
    Routine.set('weekday', 'family', fam + (h0 - PARENTAL_LEAVE_HOURS));
    Events.feed('family', 'Parental leave: {n} weeks of short workdays with the family', { n: weeks });
  }
  function parentalEnd() {
    const J = S.job;
    if (!J || !J.parental || S.hour < J.parental.until) return;
    J.hours = J.parental.hours;
    J.parental = null;
    S.money.fixed = S.money.fixed.filter((f) => f.id !== 'leave');
    Routine.fix();
    Events.feed('job', 'Back to full days after the parental leave', {});
  }

  function readCards() {
    const C = S.career;
    if (S.flags.parentalLeave === true) { S.flags.parentalLeave = false; parentalLeave(); }
    parentalEnd();
    const R = C.read;
    for (const f of CARD_FLAGS) if (S.flags[f] === true && !R.flags[f]) { R.flags[f] = S.hour; cardFlag(f); }
    // the second chance with Max: a new "join" after an earlier "no" (the flag false, then true again)
    if (S.flags.startupJoin === false && R.flags.startupJoin) R.flags.startupJoin = 0;
    const L = S.log;
    if (R.log.from !== L.from) R.log = { from: L.from, n: 0 };
    while (R.log.n < L.cards.length) cardAnswer(L.cards[R.log.n++]);
    const J = S.job;
    if (J && J.trial && S.hour >= J.trial.until) { J.hours = J.trial.hours; J.trial = null; Routine.fix(); }
  }

  const hasMentor = () => !!(S.people.mentor || S.flags.mentorDana);

  // ── a mentor (spec/career.md › Learning): Dana's card at the first job, or a colleague the hero asks ──

  function mentor() {
    ensure();
    const J = S.job, A = S.career.mentorAsk, P = MENTOR_ASK;
    const who = S.flags.mentorDana ? 'dana' : S.people.mentor === 'colleague' ? 'colleague' : S.people.mentor || null;
    const company = who === 'colleague' && A ? A.company : null;
    let why = null;
    if (who) why = 'You have a mentor';
    else if (!J) why = 'A mentor comes from work: with a job you can ask a colleague';
    else if (J.title === 'freelancer' || J.title === 'founder') why = 'Working on your own, there is no colleague to ask';
    else if (S.hour - J.since < P.minDays * DAY_H) why = 'Ask after your first month at this job';
    else if (A && !A.ok && A.job === J.id && S.hour - A.at < P.againDays * DAY_H) why = 'You asked lately. Try again in a few months';
    const chance = J ? clamp(P.base + P.comm * lvl('comm') + P.perf * ((J.performance || 0) - 50) + P.growth * ((J.growth || 0.5) - 0.5), P.min, P.max) : 0;
    return { who, company, can: !why, why, chance: Math.round(chance * 100) / 100 };
  }

  function askMentor() {
    const m = mentor();
    if (!m.can) return null;
    const J = S.job;
    const ok = Rng.chance(m.chance);
    S.career.mentorAsk = { at: S.hour, job: J.id, company: J.company, ok };
    if (ok) {
      S.people.mentor = 'colleague';
      Events.feed('skill', 'A colleague at {company} will be your mentor', { company: J.company });
    } else Events.feed('skill', 'Your colleagues are too busy to mentor you now', {});
    return { ok };
  }

  // a colleague mentors while the hero works with them: a new job or none ends it
  function mentorEnds() {
    const A = S.career.mentorAsk;
    if (S.people.mentor !== 'colleague') return;
    S.people.mentor = null;
    Events.feed('skill', 'Your mentor stays at {company}', { company: A && A.company ? A.company : (S.job ? S.job.company : '') });
  }

  // ── learning ──

  const METHOD_NAMES = { free: 'Free tutorials & docs', books: 'Books', course: 'Online course', mentor: 'Mentor', bootcamp: 'Bootcamp', master: "Master's degree" };
  const perk = (p) => !!(S.job && S.job.perks && S.job.perks.indexOf(p) >= 0);

  function methods(skill) {
    const sk = skill || Skills.target().skill;
    const out = [];
    for (const id of Object.keys(METHOD_NAMES)) {
      let cost = null, ok = true, why = null;
      if (id === 'free') cost = { kind: 'free', kr: 0 };
      if (id === 'books') cost = { kind: 'once', kr: perk('learning') ? 0 : Money.price(LEARN_COST.books) };
      if (id === 'course') cost = { kind: 'month', kr: perk('learning') ? 0 : Money.price(LEARN_COST.course) };
      if (id === 'mentor') { cost = { kind: 'free', kr: 0 }; if (!hasMentor()) { ok = false; why = 'No mentor yet'; } }
      if (id === 'bootcamp') {
        cost = { kind: 'big', kr: Money.price(LEARN_COST.bootcamp) };
        if (S.job || studying()) { ok = S.learn.bootcamp ? true : false; why = ok ? null : 'Only between jobs'; }
        else if (!S.learn.bootcamp && !Money.canAfford(cost.kr)) { ok = false; why = 'Not enough money'; }
      }
      if (id === 'master') { const U = S.uni; ok = ['studying', 'master'].indexOf(U.status) >= 0 && !!U.master && !U.master.pending && U.year >= 5; why = ok ? null : "Through the university: the master's degree"; }
      out.push({ id, name: METHOD_NAMES[id], rate: Math.round(Skills.rate(sk, id) * 10) / 10, cost, ok, why });
    }
    return out;
  }

  // the way of learning, one for every skill in focus → false for a way not open now (methods() says why)
  function setMethod(method) {
    const m = methods().find((x) => x.id === method);
    if (!m || !m.ok) return false;
    Routine.choose('method', method);
    courseLine();
    return true;
  }

  // the course's monthly line while the learning goes by a course (the learning perk pays it)
  function courseLine() {
    const t = Skills.target();
    const f = S.money.fixed;
    const i = f.findIndex((x) => x.id === 'course');
    if (t.method === 'course' && !perk('learning')) {
      const line = { id: 'course', kind: 'course', amount: Money.price(LEARN_COST.course), ref: t.skill };
      if (i >= 0) f[i].ref = t.skill; else f.push(line);
    } else if (i >= 0) f.splice(i, 1);
  }

  function startBootcamp(skill) {
    const sk = skill || Skills.target().skill;
    if (S.job || studying() || S.learn.bootcamp || SKILL_IDS.indexOf(sk) < 0) return false;
    if (!Money.spend('course', Money.price(LEARN_COST.bootcamp))) return false;
    S.learn.bootcamp = { skill: sk, until: S.hour + BOOTCAMP_DAYS * DAY_H, method: S.routine.choices.method || 'free', study: S.routine.plans.weekday.study };
    Routine.choose('method', 'bootcamp');
    Routine.set('weekday', 'study', BOOTCAMP_STUDY_H);
    Events.feed('job', 'Bootcamp: three months of {skill}', { skill: sk });
    return true;
  }

  function endBootcamp() {
    const b = S.learn.bootcamp;
    S.learn.bootcamp = null;
    if (S.routine.choices.method === 'bootcamp') Routine.choose('method', b && b.method !== 'bootcamp' ? b.method : 'free');
    if (b && typeof b.study === 'number') Routine.set('weekday', 'study', b.study);
    S.career.portfolio.push({ kind: 'project', id: 'bootcamp-' + (b ? b.skill : 'x'), hour: S.hour });
  }

  function conference(skill, paid) {
    const sk = skill || Skills.target().skill;
    const kr = Money.price(CONF_KR);
    // one at a time: not while the last one's contacts still help (the 📚 tab shows it as done until then)
    if (!paid && S.career.contacts && S.career.contacts > S.hour) return false;
    if (!paid && !perk('conference') && !Money.spend('course', kr)) return false;
    Skills.addXp(sk, Skills.need(lvl(sk)) * CONF_XP);
    const fx = Object.assign({}, CONF_FX);
    Events.apply(fx, { text: 'A conference' });
    S.career.contacts = S.hour + CONTACTS_DAYS * DAY_H;
    Events.feed('job', 'Conference: new ideas and new contacts', {});
    return true;
  }

  function learnInfo() {
    const t = Skills.target();
    return { target: t, rate: Math.round(Skills.rate(t.skill, t.method) * 10) / 10, methods: methods(t.skill), focus: Skills.focus(), pool: Skills.pool(),
      certificates: S.learn.certificates.slice(), bootcamp: S.learn.bootcamp };
  }

  function learnMonth() {
    const t = Skills.target();
    const m = S.routine.choices.method;
    if (m === 'mentor' && !hasMentor()) { Routine.choose('method', 'free'); Events.feed('skill', 'No mentor yet: learning by free tutorials', {}); }
    if (m === 'bootcamp' && !S.learn.bootcamp) Routine.choose('method', 'free');
    // the skills the hours go to (a bootcamp's one, else the focus or all, Skills.pool), the lowest first
    const learned = t.why === 'bootcamp' || t.why === 'top' ? [t.skill] : Skills.pool().ids.slice().sort((a, b) => lvl(a) - lvl(b));
    // books: one for each level of each skill learned
    for (const sk of t.method === 'books' ? learned : []) {
      const key = 'book:' + sk + ':' + lvl(sk);
      if (S.learn.owned[key]) continue;
      const kr = Money.price(LEARN_COST.books);
      if (perk('learning') || Money.spend('books', kr)) {
        S.learn.owned[key] = S.hour;
        Events.feed('skill', 'Books for {skill}: {n}', { skill: sk, n: perk('learning') ? 0 : kr });
      } else { Routine.choose('method', 'free'); break; }
    }
    // a course: a certificate for each level from CERT_MIN_LEVEL of each skill learned
    for (const sk of t.method === 'course' ? learned : []) {
      if (lvl(sk) < CERT_MIN_LEVEL) continue;
      const key = 'cert:' + sk + ':' + lvl(sk);
      if (S.learn.owned[key]) continue;
      S.learn.owned[key] = S.hour;
      S.learn.certificates.push({ skill: sk, level: lvl(sk), hour: S.hour });
      Events.feed('skill', 'Certificate: {skill} level {to}', { skill: sk, to: lvl(sk) });
    }
    courseLine();
    // the job's conference a year (the perk pays it), in October
    if (perk('conference') && Cal.at(S.hour).m === 10 && S.career.confYear !== Cal.at(S.hour).y) {
      S.career.confYear = Cal.at(S.hour).y;
      conference(mainSkill(), true);
    }
  }

  // ── the clock ──

  function dayJob() {
    const J = S.job;
    const yday = Math.floor(S.hour / DAY_H) - 1;
    const plan = Routine.planFor(yday);
    if (!(plan.work > 0)) return;
    const why = { text: 'Your job' };
    Meters.add('spark', ((J.novelty || 0.5) - 0.5) * JOB_DAY_FX.novelty, why);
    if (J.team === 'friendly') Meters.add('friends', JOB_DAY_FX.friendly, why);
    else if (J.team === 'tense') Meters.add('calm', JOB_DAY_FX.tense, why);
    else if (J.team === 'distributed') Meters.add('friends', JOB_DAY_FX.distributed, why);
    for (const p of J.perks || []) {
      const d = PERKS[p] && PERKS[p].mods && PERKS[p].mods.day;
      if (d) for (const id of Object.keys(d)) Meters.add(id, d[id], { text: 'Job perks' });
    }
    const ot = Math.max(0, plan.work - (J.hours || 8));
    if (ot > 0 && J.overtimePaid) J.otHours = (J.otHours || 0) + ot;
  }

  function autopilot() {
    const C = S.career;
    if (S.job || !S.autopilot.on || studying() || C.interview || S.learn.bootcamp) return;
    const ready = C.offers.filter((o) => S.hour - (o.expires - OFFER_KEEP_DAYS * DAY_H * (o.kept ? 2 : 1)) >= OFFER_AUTO_DAYS * DAY_H || o.direct);
    if (!ready.length) return;
    ready.sort((a, b) => Offers.score(b) - Offers.score(a));
    const o = ready[0];
    if (o.direct) Offers.accept(o.id); else Offers.autoInterview(o.id);
  }

  function day() {
    ensure();
    handOver();
    readCards();
    const C = S.career;
    if (S.job) {
      lockdown();
      dayJob();
      if (C.notice && S.hour >= C.notice) {
        Events.feed('job', 'Your last day at {company}', { company: S.job.company });
        leave('quit', 0);
      } else if (S.job.nextReview !== null && S.job.nextReview !== undefined && S.hour >= S.job.nextReview) review();
    }
    if (S.job && C.promotion && S.hour - C.promotion.at >= PROMO_WAIT_DAYS * DAY_H) promote(C.promotion.options[0]);
    if (S.job && C.layoff && S.hour - C.layoff.at >= LAYOFF_WAIT_DAYS * DAY_H) layoffChoice(S.meters.calm < LAYOFF_CALM ? 'package' : 'stay');
    if (S.job) layoffRoll();
    if (S.learn.bootcamp && S.hour >= S.learn.bootcamp.until) endBootcamp();
    const s = C.side;
    if (s && s.gig && !s.gig.late && S.hour > s.gig.due) {
      s.gig.late = true;
      Events.apply({ calm: GIG.late.calm, rep: GIG.late.rep }, { text: 'A late freelance gig' });
      Events.feed('job', 'The freelance gig is late: the client is unhappy', {});
    }
    if (S.flags.careerStarted || S.job) {
      Offers.day();
      autopilot();
      // the vacancies board is new on the 1st (its own seeded stream: the life's random numbers stay as they were)
      if (!studying() && (!C.board || C.board.ym !== Cal.ym(S.hour))) Offers.boardRoll();
    }
  }

  function week() { /* the career's weekly part is folded into day(); kept for the clock's call */ }

  function month() {
    ensure();
    const C = S.career, J = S.job;
    const U = C.unemployed;
    if (!J && U && U.benefit > 0 && U.until && S.hour < U.until) {
      Money.add('benefit', U.benefit);
      Events.feed('money', 'Unemployment money +{n}', { n: U.benefit });
    }
    if (J && J.otHours > 0 && J.salary > 0) {
      const kr = extraNet(J.otHours * J.salary / HOURLY_MONTH_H * OVERTIME_PAY_X);
      J.otHours = 0;
      if (kr > 0) Money.add('overtime', kr);
    }
    if (J && J.title === 'freelancer') {
      const share = clamp(Rng.range(FREELANCE_BILLED[0], FREELANCE_BILLED[1]) * Market.stackDemand(J.stack) * repX(), 0.2, 1);
      const hours = Math.round((J.billed || 0) * share);
      J.billed = 0;
      const kr = net(hours * (J.rate || Offers.base('freelancer')));
      if (kr > 0) { Money.add('freelance', kr); Events.feed('money', 'Freelance month: {h} paid hours, +{n}', { h: hours, n: kr }); }
      // new clients each year pay the year's rate for the skill now (never less than the old one)
      if (Cal.at(S.hour).m === 1) {
        const r = freelanceJob().rate;
        if (r > (J.rate || 0)) { J.rate = r; Events.feed('money', 'New clients pay more: your rate is {n} an hour', { n: r }); }
      }
    }
    cover();
    const s = C.side;
    if (s && s.launched) {
      const active = s.kind === 'app';
      // BALANCE (session 6 · A): the growth slows as the app nears what its quality can reach (SIDE_APP.cap ×
      // quality users) — it used to compound forever (an app paid millions a month by 2030)
      const room = 1 - s.users / (SIDE_APP.cap * appQuality());
      s.users = Math.max(0, Math.round(s.users * (1 + (active ? Rng.range(SIDE_APP.growth[0], SIDE_APP.growth[1]) * appQuality() * room : -0.05)
        * Market.demand('mobile'))));
      s.income = Money.price(s.users * SIDE_APP.krPerUser);
      if (s.income > 0) Money.add('side', s.income);
    }
    if (s && s.kind === 'blog' && Cal.at(S.hour).y >= SIDE_BLOG.from && (s.hours.blog || 0) > 0) {
      const kr = Money.price(Math.round(C.reputation * SIDE_BLOG.krPerRep));
      if (kr > 0) Money.add('side', kr);
    }
    learnMonth();
    if (J && J.title === 'founder' && C.startup && S.hour >= C.startup.next) startupTurn();
  }

  // ── for the screens ──

  function summary() {
    ensure();
    const J = S.job, C = S.career;
    return {
      job: J, net: J ? net(J.salary) : 0, perf: J ? Math.round(J.performance) : null, word: J ? perfWord() : null,
      nextReview: J ? J.nextReview : null, reviews: C.reviews.slice(), promotion: C.promotion, layoff: C.layoff, notice: C.notice,
      unemployed: C.unemployed, open: C.openToOffers,
      offers: C.offers.map((o) => ({ offer: o, chance: Offers.chance(o), pause: Offers.pause(o) })),
      canAskRaise: canAskRaise(), side: C.side, startup: C.startup, interview: C.interview
    };
  }

  function profile() {
    const J = S.job, C = S.career;
    const skills = SKILLS.map((s) => ({ id: s.id, lvl: lvl(s.id), best: S.skills[s.id] ? S.skills[s.id].best : 0, name: Skills.levelName(lvl(s.id)) }))
      .filter((s) => s.lvl > 0).sort((a, b) => b.lvl - a.lvl);
    return { name: S.hero.name, age: State.age(), title: J ? J.title : Offers.heroTitle().id, employed: !!J, company: J ? J.company : null,
      kind: J ? J.kind : null, since: J ? J.since : null, reputation: Math.round(C.reputation), stars: Math.round(C.reputation / 20),
      skills, history: C.history.slice(), portfolio: C.portfolio.slice(), talks: C.talks.slice(), certificates: S.learn.certificates.slice(),
      diploma: S.uni.diploma, degree: S.uni.degree };
  }

  return { ensure, startSearch, hour, day, week, month, review, take, quit, stay, askRaise, canAskRaise, promote, declinePromotion,
    layoffChoice, setOpen, goFreelance, output, perfWord, summary, profile, methods, setMethod,
    startBootcamp, conference, learnInfo, lose, leave, atHome, perfInfo, promoInfo, freelanceGross, freelanceQuote, quitOutlook, mentor, askMentor, vacationInfo, daysOffQuote, daysOff, coverMonth,
    startupAnswer };
})();
