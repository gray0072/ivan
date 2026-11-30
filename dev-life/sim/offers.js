'use strict';

// Dev Life — sim/offers.js: job offers rolled from data/jobs.js by the market, the hero's skills and reputation and the
// year; their timing while the hero is open to them (or a recruiter's rare call); the comparison data the offer card
// shows; Ask for more, Keep for a week, Decline; interviews (a chat, questions from data/questions.js, the result).
// Used by sim/career.js (day: the offers' timing; take), sim/cheats.js (Shift+O: roll), sim/university.js may call
// roll() for its own offers, ui/offer-compare.js and ui/interview.js (S3·C), the bot. Owner: session 3 · track A
// (career sim). Contract: spec/contracts.md › Offers.
//
// Offers and salaries:
//   Offers.roll(opts?) → offer    a new offer object (spec/contracts.md › Offers), not yet in the list; its company is
//                                 never the hero's own nor one already waiting (unless opts.company names it). opts (all
//                                 optional): { title, kind, tpl, company, source } — source: 'roll' | 'recruiter' |
//                                 'cheat' | 'internship' | 'max'
//   Offers.receive(offer) → offer into S.career.offers (the oldest goes past OFFERS_MAX), a feed line, Bus `offer`
//   Offers.find(id) · Offers.list() → S.career.offers
//   Offers.salaryFor(titleId, kindId, stack, opts?) → kr before tax this year (the market's number, no jitter);
//                                 opts { abroad, where, year }
//   Offers.base(titleId, year?) → the title's base salary (TITLES[].base, before tax, that year's money)
//   Offers.bandTop(titleId) → the most the title pays now (a raise or a promotion stops there)
//   Offers.heroTitle() → the title the hero's skills and years fit now · Offers.experience() → years of work
//   Offers.pause(offer) → 'important' | 'never'   whether its card pauses on Important only (spec/career.md › Offers)
//   Offers.score(offer) → a number to rank offers by (money first, the title, growth): the autopilot and the bot
//   Offers.outlook() → { title, p, pDiploma, diploma, salary: [lo, hi], every, first: [a, b], weeks } | null   the job
//                                 search of a student who would leave now (the 🎓 tab's *If you leave now*): the title the
//                                 skills fit (no student's cap), the templates of that title as the roll weighs them (no
//                                 step up, no random AI line), the interview's chance on average without a diploma (p)
//                                 and with one, the share of offers that want a diploma, the pay before tax, the days
//                                 between offers while looking without a job (the mean of the roll), the first offer's
//                                 days (Career.startSearch) and the weeks to a job if every interview is taken. No Rng.
//                                 opts { first: [a, b] } — the first offer's days (a worker who quits: OFFER_AFTER_JOB_DAYS)
// The market by level (the 💼 Offers view's *Pay and skills by level*):
//   Offers.directions() → [skill ids]   the job's main skill, then the hero's best main tech skills (≤ 3)
//   Offers.slices(skill?) → { skill, demand, payX, experience, title, rows: [{ title, years, main: { skill, lo, hi },
//                                 also: [{ skill, lo, hi, share }], english: [lo, hi], diploma, pay: [lo, hi], templates,
//                                 mine }] }   junior, middle, senior, lead of a direction: the levels the offers of that
//                                 title ask (the templates whose main skill it is), the years their offers come after,
//                                 the pay an offer brings now (the same numbers as roll, the jitter's ends). No Rng.
// The vacancies board (CONTRACT: S.career.board = { ym, at, until, list: [vacancy] }, a vacancy is an offer object with
// id 'b<yyyymm>-<n>', source 'board', applied; sim/career.js adds the field):
//   Offers.board() → the month's board (rolled when missing or old; null while studying full time)
//   Offers.boardRoll()            the month's BOARD_SIZE vacancies a step or two above the hero's title (or the job's),
//                                 the n-th in the hero's n-th direction (Offers.directions) where it has a job of that
//                                 title, from a stream seeded by S.seed and the month: S.rng and S.nextId stay as they were
//   Offers.vacancy(id) → { v, missing, gap, ready, can, chance, pay: [lo, hi], why: null | 'applied' | 'far' | 'waiting' }
//   Offers.boardApply(id) → offer | null   the vacancy as a real offer in S.career.offers (its comparison, its interview)
// The filter (CONTRACT: S.career.filter — one of OFFER_FILTERS, 'all' by default; S.career.filtered — the offers that did
// not pass, each with `filtered`: { id: 'pay' | 'hours' | 'commute' | 'remote' | 'growth', offer, job, title? }):
//   Offers.passes(offer, filter?) → null | the reason · Offers.setFilter(id) · Offers.deliver(offer) (day(): an offer that
//   came by itself goes to the list or to S.career.filtered — no card, no Bus `offer`) · Offers.unfilter(id) → offer
// The comparison card (ui/offer-compare.js):
//   Offers.compare(offer) → rows [{ id, cur, new, better: -1 | 0 | 1, missing: null | { text, params } }] (a freelancer's
//                                 salary row: cur = Career.freelanceGross().gross, `freelance` = that month; its net row
//                                 after tax and the own insurance and pension, `cover`); ids: salary, net, nextYear,
//                                 cover (what the job pays for its people: { vacation: paid days a year, sick: sick pay's
//                                 share, cover: own insurance and pension a month }), title, kind, hours, overtime, commute
//                                 (h a week), where, stack ([{ skill, min, have }]), equipment, stress, growth, novelty,
//                                 stability, perks, team, needs
//   Offers.missing(offer) → [{ text, params }]   what the hero lacks ("{skill} {need} — you have {have}" …)
//   Offers.chance(offer) → { p, word: 'likely' | 'maybe' | 'a long shot' }   the interview's chance before it starts
//   Offers.week(offer) → { meters: { id: per week }, money: per month, xp }   the routine's week with this job
// The actions (each returns false when not possible now):
//   Offers.decline(id) · Offers.keep(id) (once: a week more) · Offers.counter(id, 'salary' | 'remote') → 'ok' | 'no' |
//   'lost' (once an offer) · Offers.prepare(id) (an evening's study: + INTERVIEW_PREP to the chance, once)
//   Offers.accept(id) → bool      an offer that needs no interview (the internship's): taken at once
// Interviews (S.career.interview = { offer: id, round, rounds, impression, answers: [{ q, pick, right }], questions:
// [ids], at }):
//   Offers.interviewStart(id) → the interview (Offers.apply is the same) · Offers.chat() → the impression 0..1
//   Offers.question() → { id, skill, q, a, hint: index | null } | null   the question now (hint: the hero "knows")
//   Offers.answer(i) → { right, rightIndex, why } · Offers.result() → { hired, p, want: skill | null }
//   Offers.autoInterview(id) → the result of an interview the hero goes through alone (the autopilot, the bot)
//   Offers.day()                  sim/career.js at midnight: the offers that expire, the next one when it is due
//
// CONTRACT: an offer gets `source`, `kept`, `countered`, `prep` (new fields, copied into S.job when taken); the
// founder's and the internship's offers have `direct: true` (taken without an interview). S.career.nextOffer (the
// hour the next offer comes) is a new field (Career.ensure). New Bus event `interview` { offer, hired }.

const Offers = (() => {
  const TITLE = {};
  for (const t of TITLES) TITLE[t.id] = t;
  const has = (mod, fn) => !!mod && typeof mod[fn] === 'function';
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const r2 = (x) => Math.round(x * 100) / 100;
  const lvl = (id) => (S.skills[id] ? S.skills[id].lvl : 0);
  const yearNow = () => Cal.yearF(S.hour);
  const yearInt = () => Cal.at(S.hour).y;
  const MONTH_H = 730;

  // ── salaries ──

  function inflation() {
    const r = (DIFFICULTY[S.difficulty] || DIFFICULTY.medium).inflation;
    return r === null || r === undefined ? Money.inflation() : r;
  }

  function base(titleId, year) {
    const t = TITLE[titleId];
    if (!t) return 0;
    const y = year === undefined ? yearNow() : year;
    const k = t.base;
    if (y < k[0][0]) return Math.max(0, k[0][1] - (k[1][1] - k[0][1]) * (k[0][0] - y) / (k[1][0] - k[0][0]));
    const last = k[k.length - 1];
    if (y > last[0]) return last[1] * Math.pow(1 + inflation() + SALARY_FORECAST_REAL, y - last[0]);
    return Market.lerp(k, y);
  }

  function salaryFor(titleId, kindId, stack, opts) {
    const o = opts || {};
    const kind = COMPANY_KINDS[kindId] || COMPANY_KINDS.product;
    const d = Market.stackDemand(stack);
    let m = kind.salary * (1 + SALARY_DEMAND_X * (d - 1));
    if (o.abroad) m *= o.where === 'remote' ? SALARY_ABROAD.remote : SALARY_ABROAD.office;
    m = Math.max(SALARY_RANGE[0], Math.min(SALARY_RANGE[1], 1 + SALARY_SPREAD * (m - 1)));
    return base(titleId, o.year) * m * (DIFFICULTY[S.difficulty] || DIFFICULTY.medium).salary;
  }

  // the most a title pays this year (a raise and a promotion stop here)
  function bandTop(titleId) {
    return base(titleId) * SALARY_BAND_TOP * (DIFFICULTY[S.difficulty] || DIFFICULTY.medium).salary;
  }

  const roundKr = (kr) => Math.round(kr / SALARY_ROUND) * SALARY_ROUND;

  // ── the hero's level ──

  function bestTech() {
    let best = 0, id = null;
    for (const s of SKILL_IDS) if (SKILL_FIELDS[s] && SKILL_FIELDS[s].main && lvl(s) > best) { best = lvl(s); id = s; }
    return { lvl: best, skill: id };
  }

  function needsMet(t) {
    for (const k of Object.keys(t.needs || {})) if (lvl(k) < t.needs[k]) return false;
    return true;
  }

  // years of work since the first job (an intern's months do not count); great reviews count a little more
  function experience() {
    let h = 0;
    for (const x of S.career.history) if (x.title !== 'intern' && x.to > x.from) h += x.to - x.from;
    if (S.job && S.job.title !== 'intern') h += S.hour - (S.job.titleSince || S.job.since);
    const great = (S.career.reviews || []).slice(-4).filter((r) => r.result === 'great').length;
    return Math.round((h / 8766 + great * PROMO_GREAT_YEARS) * 10) / 10;
  }

  // free: without the student's cap (a student who would leave)
  function heroTitle(free) {
    const b = bestTech().lvl;
    const exp = experience();
    let best = TITLE.junior;
    for (const t of TITLES) {
      if (t.ladder === 'out') continue;
      if (t.level <= b && (t.years || 0) <= exp && needsMet(t) && t.rank > best.rank) best = t;
    }
    if (!free && S.uni.status === 'studying' && best.rank > 1) return TITLE.junior;
    return best;
  }

  // the title of the next offer: the hero's (or the job's, if higher), sometimes a step up
  function pickTitle() {
    let t = heroTitle();
    if (S.job && TITLE[S.job.title] && TITLE[S.job.title].ladder !== 'out' && TITLE[S.job.title].rank > t.rank) t = TITLE[S.job.title];
    if (t.next.length && Rng.chance(OFFER_STEP_UP)) {
      // a step up only for a hero almost there: the main skill at most a level short, the soft needs met
      const b = bestTech().lvl;
      const exp = experience();
      const near = (x) => b >= x.level - 1 && (x.years || 0) <= exp + 1 && Object.keys(x.needs || {}).every((k) => lvl(k) >= x.needs[k]);
      const up = t.next.map((id) => TITLE[id]).filter((x) => x && near(x));
      if (up.length) t = Rng.pick(up);
    }
    return t.id;
  }

  // ── rolling ──

  const kindOpen = (k) => COMPANY_KINDS[k] && Cal.parse(COMPANY_KINDS[k].from) <= S.hour;
  const tplOpen = (t) => Cal.parse(t.from) <= S.hour && (!t.to || Cal.at(S.hour).y <= +t.to) && kindOpen(t.kind) && Skills.isOpen(t.stack[0].skill);

  function tplWeight(t, title) {
    const main = t.stack[0];
    const need = Math.max(1, title.level + main.min);
    const fit = Math.max(0.15, Math.min(2, 1 + 0.35 * (lvl(main.skill) - need)));
    return t.weight * fit * Market.stackDemand(t.stack.map((s) => s.skill));
  }

  function pickTemplate(titleId) {
    let tid = titleId;
    for (let guard = 0; guard < 6; guard++) {
      const title = TITLE[tid];
      const list = OFFER_TEMPLATES.filter((t) => !t.special && t.titles.indexOf(tid) >= 0 && tplOpen(t));
      if (list.length) return { tpl: Rng.weighted(list, (t) => tplWeight(t, title)), title };
      // no template for this title now: a step down the ladder
      const down = TITLES.find((x) => x.next.indexOf(tid) >= 0);
      if (!down) break;
      tid = down.id;
    }
    return { tpl: OFFER_TEMPLATES.find((t) => t.id === 'product-backend'), title: TITLE.junior };
  }

  function lerpShare(keys) { return Market.lerp(keys, yearNow()); }

  function rollWhere(t) {
    if (t.where !== 'any') return t.where;
    const r = Rng.float();
    const hs = Market.remoteShare();     // the history's share of remote offers, else the curve
    const remote = hs === null ? lerpShare(OFFER_REMOTE) : hs, hybrid = Math.min(1 - remote, lerpShare(OFFER_HYBRID));
    return r < remote ? 'remote' : r < remote + hybrid ? 'hybrid' : 'office';
  }

  function rollEquipment(t, kind) {
    let e = t.equipment;
    if (!e) e = Rng.weighted(kind.equipment, (x) => x.weight);
    const out = { kind: e.kind, tier: e.kind === 'byod' ? null : e.tier, minRamGB: null, model: null };
    if (e.kind === 'byod') out.minRamGB = Math.round(Market.lerp(OFFER_BYOD_RAM_GB, yearNow()));
    return out;
  }

  // plain: without the random AI line (Offers.outlook: no Rng)
  function buildStack(t, title, plain) {
    const stack = t.stack.map((s) => ({ skill: s.skill, min: Math.max(1, title.level + s.min) }));
    const needs = Object.keys(title.needs || {}).map((k) => ({ skill: k, min: title.needs[k] }));
    let out = stack.slice(0, Math.max(1, 3 - needs.length)).concat(needs);
    if (!plain && out.length < 3 && yearInt() >= 2025 && Skills.isOpen('ai') && !out.some((s) => s.skill === 'ai') && Rng.chance(0.4)) {
      out.push({ skill: 'ai', min: Math.max(1, Math.min(4, title.level - 2)) });
    }
    const seen = {};
    out = out.filter((s) => (seen[s.skill] ? false : (seen[s.skill] = true)));
    return out.slice(0, 3);
  }

  const vary = (x) => r2(clamp01(x + Rng.range(-0.05, 0.05)));

  function roll(opts) {
    const o = opts || {};
    let tpl, title;
    if (o.tpl) {
      tpl = OFFER_TEMPLATES.find((t) => t.id === o.tpl);
      title = TITLE[o.title || (tpl && tpl.titles[0])];
    }
    if (!tpl || !title) {
      const p = pickTemplate(o.title && TITLE[o.title] ? o.title : pickTitle());
      tpl = p.tpl;
      title = p.title;
      if (o.kind && o.title) {
        const k = OFFER_TEMPLATES.filter((t) => !t.special && t.kind === o.kind && t.titles.indexOf(o.title) >= 0 && tplOpen(t));
        if (k.length) tpl = Rng.pick(k);
      }
    }
    const kindId = o.kind && COMPANY_KINDS[o.kind] ? o.kind : tpl.kind;
    const kind = COMPANY_KINDS[kindId];
    const stack = buildStack(tpl, title);
    const where = rollWhere(tpl);
    const perks = tpl.perks.slice();
    for (const p of kind.perks) if (perks.indexOf(p) < 0 && Rng.chance(kind.perkChance) && Cal.parse(PERKS[p].from) <= S.hour) perks.push(p);
    let hours = tpl.hours;
    const fourday = HISTORY.some((e) => (e.opens || []).indexOf('fourday') >= 0) ? Market.opened('fourday') : yearInt() >= OFFER_FOURDAY_FROM;
    if (fourday && Rng.chance(0.3) && perks.indexOf('fourday') < 0) { perks.push('fourday'); hours = OFFER_FOURDAY_HOURS; }
    // never the company the hero works at now, nor one whose offer already waits (spec/career.md › Offers)
    const busy = (S.job ? [S.job.company] : []).concat(S.career.offers.map((x) => x.company));
    let names = kind.names.filter((n) => busy.indexOf(n) < 0);
    if (!names.length) names = kind.names.filter((n) => !S.job || n !== S.job.company);
    const company = o.company || (names.length ? Rng.pick(names) : S.hero.name);
    let salary = salaryFor(title.id, kindId, stack, { abroad: tpl.abroad, where });
    if (title.id === 'founder') salary = o.source === 'max' ? 0 : salary * STARTUP.pay;
    salary = roundKr(salary * Rng.range(SALARY_JITTER[0], SALARY_JITTER[1]));
    const nice = tpl.nice.filter((s) => Skills.isOpen(s) && !stack.some((x) => x.skill === s));
    if (yearInt() >= 2023 && Skills.isOpen('ai') && nice.indexOf('ai') < 0 && !stack.some((x) => x.skill === 'ai')) nice.push('ai');
    const team = Rng.chance(0.75) ? tpl.team : Rng.pick(['friendly', 'tense', 'distributed']);
    const adj = tpl.adj || {};
    const offer = {
      id: State.id('o'), tpl: tpl.id, kind: kindId, company, title: title.id, salary,
      hours, overtime: tpl.overtime, overtimePaid: tpl.overtimePaid,
      where, officeDays: where === 'remote' ? 0 : where === 'hybrid' ? Rng.int(2, 3) : 5,
      dist: tpl.abroad && where !== 'remote' ? 'centre' : Rng.pick(['centre', 'inner', 'inner', 'suburb']), abroad: tpl.abroad,
      stack, nice,
      equipment: rollEquipment(tpl, kind),
      stress: vary(kind.stress + (adj.stress || 0) + (tpl.overtime === 'crunch' ? 0.1 : 0)),
      growth: vary(kind.growth + (adj.growth || 0)),
      novelty: vary(kind.novelty + (adj.novelty || 0)),
      stability: vary(kind.stability + (adj.stability || 0)),
      perks, team,
      needs: { diploma: tpl.needs.diploma === null ? Rng.chance(kind.diploma) : !!tpl.needs.diploma, master: !!tpl.needs.master, english: tpl.needs.english },
      expires: S.hour + OFFER_KEEP_DAYS * 24,
      source: o.source || 'roll', kept: false, countered: false, prep: false
    };
    if (o.source === 'internship' || title.id === 'founder') offer.direct = true;
    return offer;
  }

  function list() { return S.career.offers; }
  function find(id) { return S.career.offers.find((o) => o.id === id) || null; }

  // the oldest offers go past OFFERS_MAX (never the one an interview is about)
  function trim() {
    const L = S.career.offers;
    const busy = S.career.interview ? S.career.interview.offer : null;
    while (L.length > OFFERS_MAX) {
      const i = L.findIndex((o) => o.id !== busy);
      if (i < 0) break;
      L.splice(i, 1);
    }
  }

  function receive(offer) {
    S.career.offers.push(offer);
    trim();
    Events.feed('job', 'A job offer: {title} at {company}', { title: offer.title, company: offer.company });
    Bus.emit('offer', { offer });
    return offer;
  }

  function remove(id) {
    const L = S.career.offers;
    const i = L.findIndex((o) => o.id === id);
    if (i >= 0) L.splice(i, 1);
    return i >= 0;
  }

  // ── what the offer means for the hero ──

  function ramGB() {
    const m = S.computer.machines.find((x) => x.id === S.computer.main);
    if (!m) return null;
    if (has(Computer, 'ramGB')) return Computer.ramGB(m);
    let gb = 0;
    for (const id of [].concat(m.parts.ram || [])) { const p = PARTS.find((x) => x.id === id); if (p && p.gb) gb += p.gb; }
    return gb || null;
  }

  function missing(arg) {
    const offer = typeof arg === 'string' ? find(arg) : arg;
    if (!offer) return [];
    const out = [];
    for (const s of offer.stack) if (lvl(s.skill) < s.min) out.push({ text: '{skill} {need} — you have {have}', params: { skill: s.skill, need: s.min, have: lvl(s.skill) } });
    const n = offer.needs || {};
    if (n.diploma && !S.uni.diploma) out.push({ text: 'A diploma', params: {} });
    if (n.master && !(S.uni.diploma && S.uni.diploma.degree === 'master') && S.uni.degree !== 'master') out.push({ text: "A master's degree", params: {} });
    if (n.english && lvl('english') < n.english) out.push({ text: '{skill} {need} — you have {have}', params: { skill: 'english', need: n.english, have: lvl('english') } });
    const e = offer.equipment || {};
    if (e.kind === 'byod' && e.minRamGB) {
      const gb = ramGB();
      if (gb !== null && gb < e.minRamGB) out.push({ text: 'Own PC with {need} GB of memory — you have {have}', params: { need: e.minRamGB, have: gb } });
    }
    return out;
  }

  function fit(offer) {
    let t = 0;
    for (const s of offer.stack) { const h = lvl(s.skill); t += h >= s.min ? 1 : Math.max(0, 1 - INTERVIEW_FIT.below * (s.min - h)); }
    return offer.stack.length ? t / offer.stack.length : 1;
  }

  function impressionBase() {
    const I = INTERVIEW_IMPRESSION;
    return clamp01(I.base + I.comm * lvl('comm') + I.calm * S.meters.calm + I.rep * S.career.reputation);
  }

  const questionsOn = () => !!(DIFFICULTY[S.difficulty] || DIFFICULTY.medium).questions;

  function penalty(offer) {
    let p = 0;
    const n = offer.needs || {};
    if (n.diploma && !S.uni.diploma) p += INTERVIEW_MISSING.diploma;
    if (n.master && S.uni.degree !== 'master') p += INTERVIEW_MISSING.master;
    if (n.english && lvl('english') < n.english) p += INTERVIEW_MISSING.english * (n.english - lvl('english'));
    return p;
  }

  function pOf(offer, impression, answers) {
    const P = INTERVIEW_P;
    const f = fit(offer);
    const a = answers === null ? f : answers;
    let p = P.base + P.fit * f + P.impression * impression + P.answers * a + P.rep * S.career.reputation - penalty(offer) + (offer.prep ? INTERVIEW_PREP : 0);
    if (S.career.history.some((h) => h.title === 'founder') && (offer.kind === 'startup' || offer.title === 'cto')) p += 0.05;
    p *= 1 - INTERVIEW_FIT.weight + INTERVIEW_FIT.weight * f;
    return Math.max(P.min, Math.min(P.max, p));
  }

  function word(p) { return p >= CHANCE_LIKELY ? 'likely' : p >= CHANCE_MAYBE ? 'maybe' : 'a long shot'; }

  function chance(offer) {
    const o = typeof offer === 'string' ? find(offer) : offer;
    if (!o) return null;
    if (o.direct) return { p: 1, word: 'likely' };
    const p = r2(pOf(o, impressionBase(), questionsOn() ? Math.min(1, fit(o) * 0.8 + 0.1) : null));
    return { p, word: word(p) };
  }

  // the job's commute a week (hours), as sim/routine.js counts it: from the home now by the means now (the car's
  // shorter way too: Home.commuteWeek), by the job's district alone when there is no home sim
  function commuteWeek(job) {
    if (!job || job.where === 'remote') return 0;
    if (typeof Home !== 'undefined' && typeof Home.commuteWeek === 'function') return Home.commuteWeek(job);
    const days = job.where === 'hybrid' ? (job.officeDays || 3) : 5;
    return r2((COMMUTE_H[job.dist] || COMMUTE_H.inner) * days);
  }

  function week(arg) {
    const offer = typeof arg === 'string' ? find(arg) : arg;
    if (!offer) return null;
    const job = S.job, routine = S.routine;
    S.routine = JSON.parse(JSON.stringify(routine));
    S.job = Object.assign({}, offer, { performance: PERF_START, since: S.hour, nextReview: S.hour });
    try {
      Routine.fix();
      return Routine.preview();
    } finally {
      S.job = job;
      S.routine = routine;
    }
  }

  function expectRaise(job) {
    if (!job || !TITLE[job.title]) return 0;
    const perf = typeof job.performance === 'number' ? job.performance : PERF_START;
    let band = 'improve';
    for (const b of REVIEW_BANDS) if (perf >= b[0]) { band = b[1]; break; }
    const r = REVIEW_RAISE[band];
    return (r[0] + r[1]) / 2 * 2;            // two reviews a year
  }

  function compare(offer) {
    const o = typeof offer === 'string' ? find(offer) : offer;
    if (!o) return [];
    const c = S.job;
    const sign = (a, b, up) => (a === null || a === undefined || b === null || b === undefined || a === b ? 0 : (b > a) === up ? 1 : -1);
    const rows = [];
    const row = (id, cur, nw, better, miss) => rows.push({ id, cur: cur === undefined ? null : cur, new: nw, better: better || 0, missing: miss || null });
    const OT = ['none', 'sometimes', 'often', 'crunch'];
    // a freelancer has no salary: a month at the plan's work hours × the share clients pay for × the rate (no raises)
    const fl = c && c.title === 'freelancer' && has(Career, 'freelanceGross') ? Career.freelanceGross() : null;
    const curPay = c ? (fl ? fl.gross : c.salary) : 0;
    const curNext = c ? (fl ? fl.gross : Math.round(c.salary * (1 + expectRaise(c)))) : null;
    const newNext = Math.round(o.salary * (1 + expectRaise(Object.assign({}, o, { performance: PERF_START + 10 }))));
    row('salary', c ? curPay : null, o.salary, sign(curPay, o.salary, true));
    if (fl) rows[rows.length - 1].freelance = fl;
    // a freelancer's month after tax pays the own insurance and pension too (Career.coverMonth): the honest net
    const curCover = fl && has(Career, 'coverMonth') ? Career.coverMonth(fl.gross) : 0;
    const curNet = c ? Money.net(curPay) - curCover : null;
    row('net', curNet, Money.net(o.salary), sign(curNet || 0, Money.net(o.salary), true));
    if (fl) rows[rows.length - 1].cover = curCover;
    row('nextYear', curNext, newNext, sign(curNext || 0, newNext, true));
    // what a job pays for its people besides the salary: paid vacation, sick pay, the insurance and the pension
    const perksOf = (j) => (j.title === 'freelancer' ? { vacation: 0, sick: 0, cover: curCover } : { vacation: VACATION_DAYS, sick: SICK_PAY, cover: 0 });
    const cv = c ? perksOf(c) : null, nv = perksOf(o);
    row('cover', cv, nv, cv ? sign(cv.vacation, nv.vacation, true) : 0);
    row('title', c ? c.title : null, o.title, c && TITLE[c.title] && TITLE[o.title] ? sign(TITLE[c.title].rank, TITLE[o.title].rank, true) : 0);
    row('kind', c ? c.kind : null, o.kind, 0);
    row('hours', c ? c.hours : null, o.hours, c ? sign(c.hours, o.hours, false) : 0);
    row('overtime', c ? c.overtime : null, o.overtime, c ? sign(OT.indexOf(c.overtime), OT.indexOf(o.overtime), false) : 0);
    row('commute', c ? commuteWeek(c) : null, commuteWeek(o), c ? sign(commuteWeek(c), commuteWeek(o), false) : 0);
    row('where', c ? c.where : null, o.where, 0);
    const stack = o.stack.map((s) => ({ skill: s.skill, min: s.min, have: lvl(s.skill) }));
    const short = stack.find((s) => s.have < s.min);
    row('stack', c ? c.stack.map((s) => ({ skill: s.skill, min: s.min, have: lvl(s.skill) })) : null, stack, short ? -1 : 0,
      short ? { text: '{skill} {need} — you have {have}', params: { skill: short.skill, need: short.min, have: short.have } } : null);
    const ram = ramGB();
    const eq = Object.assign({}, o.equipment, { haveRamGB: ram });
    const eqShort = o.equipment.kind === 'byod' && o.equipment.minRamGB && ram !== null && ram < o.equipment.minRamGB;
    const TIER = { weak: 1, good: 2, top: 3 };
    const tierOf = (e) => (e && e.kind !== 'byod' ? TIER[e.tier] || 1 : 0);
    row('equipment', c ? c.equipment : null, eq, eqShort ? -1 : c ? sign(tierOf(c.equipment), tierOf(o.equipment), true) : 0,
      eqShort ? { text: 'Own PC with {need} GB of memory — you have {have}', params: { need: o.equipment.minRamGB, have: ram } } : null);
    row('stress', c ? c.stress : null, o.stress, c ? sign(c.stress, o.stress, false) : 0);
    row('growth', c ? c.growth : null, o.growth, c ? sign(c.growth, o.growth, true) : 0);
    row('novelty', c ? c.novelty : null, o.novelty, c ? sign(c.novelty, o.novelty, true) : 0);
    row('stability', c ? c.stability : null, o.stability, c ? sign(c.stability, o.stability, true) : 0);
    row('perks', c ? c.perks : null, o.perks, c ? sign(c.perks.length, o.perks.length, true) : 0);
    row('team', c ? c.team : null, o.team, 0);
    const miss = missing(o).filter((m) => m.text === 'A diploma' || m.text === "A master's degree" || (m.params.skill === 'english'));
    row('needs', c ? c.needs : null, o.needs, miss.length ? -1 : 0, miss[0] || null);
    return rows;
  }

  function pause(offer) {
    const o = typeof offer === 'string' ? find(offer) : offer;
    if (!o) return 'never';
    if (o.source === 'internship' || o.source === 'max') return 'important';
    // without a job every offer pauses, unless Open to offers is off: a recruiter's call then waits in 💼 Offers
    if (!S.job) return S.career.openToOffers ? 'important' : 'never';
    if (o.salary > S.job.salary * (1 + OFFER_PAUSE_BETTER)) return 'important';
    const dreams = S.goals.dreams || [];
    if (dreams.indexOf('abroad') >= 0 && o.abroad) return 'important';
    if (dreams.indexOf('lead35') >= 0 && TITLE[o.title] && TITLE[o.title].rank >= TITLE.lead.rank && State.age() < 35) return 'important';
    return 'never';
  }

  function score(offer) {
    const t = TITLE[offer.title];
    return offer.salary * (1 + 0.1 * (offer.growth - 0.5)) * (1 - 0.05 * (offer.stress - 0.5)) + (t ? t.rank * 500 : 0);
  }

  // ── the actions ──

  function decline(id) { return remove(id); }

  function keep(id) {
    const o = find(id);
    if (!o || o.kept) return false;
    o.kept = true;
    o.expires = (o.expires || S.hour) + OFFER_KEEP_DAYS * 24;
    return true;
  }

  function counter(id, what) {
    const o = find(id);
    if (!o || o.countered || o.direct) return false;
    o.countered = true;
    if (Rng.chance(OFFER_COUNTER.lose)) {
      remove(id);
      Events.feed('job', '{company} took the offer back', { company: o.company });
      return 'lost';
    }
    if (!Rng.chance(OFFER_COUNTER.ok + OFFER_COUNTER.repX * S.career.reputation)) return 'no';
    if (what === 'remote' && o.where !== 'remote') {
      if (o.where === 'office') { o.where = 'hybrid'; o.officeDays = 2; } else { o.where = 'remote'; o.officeDays = 0; }
    } else o.salary = roundKr(o.salary * (1 + Rng.range(OFFER_COUNTER.salary[0], OFFER_COUNTER.salary[1])));
    return 'ok';
  }

  function prepare(id) {
    const o = find(id);
    if (!o || o.prep || o.direct) return false;
    o.prep = true;
    Events.apply(INTERVIEW_PREP_FX, { text: 'Getting ready for an interview' });
    return true;
  }

  function accept(id) {
    const o = find(id);
    if (!o || !o.direct) return false;
    remove(id);
    Career.take(o);
    return true;
  }

  // ── interviews ──

  function pickQuestions(offer, n) {
    if (!n) return [];
    const skills = offer.stack.map((s) => s.skill).concat('fund');
    const needOf = (sk) => { const s = offer.stack.find((x) => x.skill === sk); return s ? s.min : (TITLE[offer.title] ? TITLE[offer.title].level : 2); };
    const y = yearInt();
    const inYear = (q) => +q.from <= y && (!q.to || +q.to >= y);
    let pool = QUESTIONS.filter((q) => inYear(q) && skills.indexOf(q.skill) >= 0 && q.levels[0] <= needOf(q.skill) && needOf(q.skill) <= q.levels[1]);
    if (pool.length < n) pool = pool.concat(QUESTIONS.filter((q) => inYear(q) && skills.indexOf(q.skill) >= 0 && pool.indexOf(q) < 0));
    if (pool.length < n) pool = pool.concat(QUESTIONS.filter((q) => inYear(q) && pool.indexOf(q) < 0));
    return Rng.shuffle(pool.slice()).slice(0, n).map((q) => q.id);
  }

  function interviewStart(id) {
    const o = find(id);
    if (!o || o.direct || S.career.interview) return null;
    const D = DIFFICULTY[S.difficulty] || DIFFICULTY.medium;
    const rounds = Math.max(1, D.interviewRounds || 1);
    const per = D.questions ? (INTERVIEW_QUESTIONS[S.difficulty] || INTERVIEW_QUESTIONS.medium) : 0;
    Events.apply(INTERVIEW_FX, { text: 'A job interview' });
    S.career.interview = { offer: id, round: 0, rounds, impression: null, answers: [], questions: pickQuestions(o, per * (rounds - 1)), at: S.hour };
    return S.career.interview;
  }

  function chat() {
    const I = S.career.interview;
    if (!I || I.impression !== null) return I ? I.impression : null;
    I.impression = r2(clamp01(impressionBase() + Rng.normal(0, INTERVIEW_IMPRESSION.sd)));
    I.round = 1;
    return I.impression;
  }

  const QBY = {};
  for (const q of QUESTIONS) QBY[q.id] = q;

  function hint(q) {
    const l = lvl(q.skill);
    return l >= Math.min(q.levels[1], q.levels[0] + INTERVIEW_HINT) ? q.right : null;
  }

  function question() {
    const I = S.career.interview;
    if (!I || I.impression === null) return null;
    const qid = I.questions[I.answers.length];
    const q = qid && QBY[qid];
    if (!q) return null;
    return { id: q.id, skill: q.skill, q: q.q, a: q.a.slice(), hint: hint(q), n: I.answers.length + 1, of: I.questions.length };
  }

  function answer(i) {
    const I = S.career.interview;
    const cur = question();
    if (!I || !cur) return null;
    const q = QBY[cur.id];
    const right = i === q.right;
    I.answers.push({ q: q.id, pick: i, right });
    const per = I.questions.length / Math.max(1, I.rounds - 1);
    I.round = 1 + Math.floor(I.answers.length / Math.max(1, per));
    return { right, rightIndex: q.right, why: q.why };
  }

  function result() {
    const I = S.career.interview;
    if (!I) return null;
    if (I.impression === null) chat();
    const o = find(I.offer);
    S.career.interview = null;
    if (!o) return { hired: false, p: 0, want: null };
    const ans = I.questions.length ? I.answers.filter((a) => a.right).length / I.questions.length : null;
    const p = r2(pOf(o, I.impression, ans));
    const hired = Rng.chance(p);
    remove(o.id);
    let want = null;
    if (hired) {
      Events.feed('job', 'Interview at {company}: you got the job!', { company: o.company });
      Bus.emit('interview', { offer: o.id, hired: true });
      Career.take(o);
    } else {
      let gap = 0;
      for (const s of o.stack) if (s.min - lvl(s.skill) > gap) { gap = s.min - lvl(s.skill); want = s.skill; }
      if (want) Events.feed('job', 'Interview at {company}: not this time. They wanted more {skill}', { company: o.company, skill: want });
      else Events.feed('job', 'Interview at {company}: not this time', { company: o.company });
      Bus.emit('interview', { offer: o.id, hired: false });
    }
    return { hired, p, want };
  }

  // the hero answers alone: the hint when there is one, else by the skill's level
  function autoInterview(id) {
    const o = find(id);
    if (!o) return null;
    if (o.direct) { accept(id); return { hired: true, p: 1, want: null }; }
    if (!interviewStart(id)) return null;
    chat();
    for (let q = question(); q; q = question()) {
      const d = QBY[q.id];
      const R = INTERVIEW_RIGHT;
      const pr = Math.max(R.min, Math.min(R.max, R.base + R.perLevel * (lvl(d.skill) - d.levels[0])));
      let pick = q.hint;
      if (pick === null) pick = Rng.chance(pr) ? d.right : (d.right + 1 + Rng.int(0, d.a.length - 2)) % d.a.length;
      answer(pick);
    }
    return result();
  }

  // ── the timing ──

  const studying = () => ['studying', 'leave'].indexOf(S.uni.status) >= 0;

  // mean: the middle of the range, open to offers, without a job, the title without the student's cap (Offers.outlook)
  function gapDays(mean) {
    const C = S.career;
    const open = mean || C.openToOffers;  // Off is Off, with a job or without (spec/career.md › Offers)
    const r = open ? OFFER_EVERY_DAYS : OFFER_RECRUITER_DAYS;
    let d = (mean ? (r[0] + r[1]) / 2 : Rng.range(r[0], r[1])) / (1 + C.reputation / 100 * OFFER_REP_X);
    if (mean || !S.job) d *= OFFER_UNEMPLOYED_X;
    if (C.contacts && C.contacts > S.hour) d *= CONTACTS_X;
    const b = bestTech();
    if (b.skill) d /= Math.max(0.6, Market.demand(b.skill));
    if (heroTitle(mean).rank <= 1) d /= Math.max(0.3, Market.juniors());
    return d;
  }

  // the pay a template's offer of a title brings now, before the jitter: [lo, hi] over the random AI line (roll may add
  // AI tools to the stack from 2025, which moves the stack's demand) — the market's number roll() starts from
  function tplPay(t, title) {
    const where = t.where === 'any' ? 'office' : t.where;
    const stack = buildStack(t, title, true);
    const kr = [salaryFor(title.id, t.kind, stack, { abroad: t.abroad, where })];
    if (stack.length < 3 && yearInt() >= 2025 && Skills.isOpen('ai') && !stack.some((s) => s.skill === 'ai')) {
      kr.push(salaryFor(title.id, t.kind, stack.concat({ skill: 'ai', min: 1 }), { abroad: t.abroad, where }));
    }
    return [Math.min.apply(null, kr), Math.max.apply(null, kr)];
  }

  // the job search of someone who would look without a job now (a student who leaves, a worker who quits): the same
  // numbers the offers and the interviews will use. opts.first: the first offer's days ([a, b], OFFER_FIRST_DAYS)
  function outlook(opts) {
    const O = opts || {};
    let title = heroTitle(true), list = [];
    for (let guard = 0; guard < 6 && title; guard++) {
      const id = title.id;
      list = OFFER_TEMPLATES.filter((t) => !t.special && t.titles.indexOf(id) >= 0 && tplOpen(t));
      if (list.length) break;
      title = TITLES.find((x) => x.next.indexOf(id) >= 0) || null;     // as pickTemplate: a step down the ladder
    }
    if (!title || !list.length) return null;
    const imp = impressionBase();
    let W = 0, pNo = 0, pDip = 0, dip = 0, lo = Infinity, hi = 0;
    for (const t of list) {
      const w = tplWeight(t, title);
      if (!(w > 0)) continue;
      const kind = COMPANY_KINDS[t.kind] || COMPANY_KINDS.product;
      const stack = buildStack(t, title, true);
      const d = t.needs.diploma === null ? kind.diploma : t.needs.diploma ? 1 : 0;
      const of = (asks) => ({ stack, kind: t.kind, title: title.id, prep: false, needs: { diploma: asks, master: !!t.needs.master, english: t.needs.english } });
      const p = (o) => pOf(o, imp, questionsOn() ? Math.min(1, fit(o) * 0.8 + 0.1) : null);
      const free = p(of(false)), asks = p(of(true));
      const kr = tplPay(t, title);
      W += w;
      pNo += w * (d * asks + (1 - d) * free);
      pDip += w * free;
      dip += w * d;
      lo = Math.min(lo, kr[0]);
      hi = Math.max(hi, kr[1]);
    }
    if (!(W > 0)) return null;
    const every = gapDays(true);
    const first = O.first || OFFER_FIRST_DAYS;
    const pAvg = pNo / W;
    const weeks = Math.max(1, Math.round(((first[0] + first[1]) / 2 + (1 / Math.max(0.05, pAvg) - 1) * every) / 7));
    return { title: title.id, p: r2(pAvg), pDiploma: r2(pDip / W), diploma: r2(dip / W),
      salary: [roundKr(lo * SALARY_JITTER[0]), roundKr(hi * SALARY_JITTER[1])], every: Math.round(every), first, weeks };
  }

  // ── the market by level: what each title asks for in a direction and what it pays now ──

  // the hero's directions: the job's main skill, then the best main tech skills (at most three)
  function directions() {
    const out = [];
    const add = (s) => { if (s && SKILL_FIELDS[s] && SKILL_FIELDS[s].main && Skills.isOpen(s) && out.indexOf(s) < 0) out.push(s); };
    if (S.job && S.job.stack && S.job.stack[0]) add(S.job.stack[0].skill);
    SKILL_IDS.filter((s) => SKILL_FIELDS[s] && SKILL_FIELDS[s].main && lvl(s) > 0).sort((a, b) => lvl(b) - lvl(a)).forEach(add);
    if (!out.length) add('backend');
    return out.slice(0, 3);
  }

  // the rows of a direction: for each title of the ladder's first steps the templates whose main skill it is (as the
  // roll weighs them, without the hero's fit), their skills with the levels asked (the main one, the others asked by
  // at least SLICE_SHARE of them, the title's own soft skills), English, the share that wants a diploma, the years of
  // work the offers of that title come after (heroTitle) and the pay range an offer brings now (tplPay × the jitter)
  function slices(skill) {
    const sk = skill || directions()[0];
    const mine = heroTitle(true);
    const rows = [];
    for (const id of ['junior', 'middle', 'senior', 'lead']) {
      const title = TITLE[id];
      const list = OFFER_TEMPLATES.filter((t) => !t.special && t.stack[0].skill === sk && t.titles.indexOf(id) >= 0 && tplOpen(t));
      if (!list.length) continue;
      let W = 0, lo = Infinity, hi = 0, dip = 0;
      const skills = {}, eng = [Infinity, 0];
      for (const t of list) {
        const w = t.weight * Market.stackDemand(t.stack.map((s) => s.skill));
        W += w;
        const pay = tplPay(t, title);
        lo = Math.min(lo, pay[0]);
        hi = Math.max(hi, pay[1]);
        dip += w * (t.needs.diploma === null ? (COMPANY_KINDS[t.kind] || COMPANY_KINDS.product).diploma : t.needs.diploma ? 1 : 0);
        eng[0] = Math.min(eng[0], t.needs.english || 0);
        eng[1] = Math.max(eng[1], t.needs.english || 0);
        for (const s of buildStack(t, title, true)) {
          const x = skills[s.skill] || (skills[s.skill] = { skill: s.skill, lo: s.min, hi: s.min, w: 0 });
          x.lo = Math.min(x.lo, s.min);
          x.hi = Math.max(x.hi, s.min);
          x.w += w;
        }
      }
      if (!(W > 0)) continue;
      const main = skills[sk] || { skill: sk, lo: title.level, hi: title.level, w: W };
      const also = Object.keys(skills).filter((s) => s !== sk && skills[s].w / W >= SLICE_SHARE).map((s) => skills[s])
        .sort((a, b) => b.w - a.w).slice(0, 3).map((x) => ({ skill: x.skill, lo: x.lo, hi: x.hi, share: r2(x.w / W) }));
      rows.push({ title: id, years: title.years || 0, main: { skill: sk, lo: main.lo, hi: main.hi }, also,
        english: [eng[0], eng[1]], diploma: r2(dip / W), pay: [roundKr(lo * SALARY_JITTER[0]), roundKr(hi * SALARY_JITTER[1])],
        templates: list.map((t) => t.id), mine: id === mine.id });
    }
    return { skill: sk, demand: r2(Market.demand(sk)), payX: r2(1 + SALARY_SPREAD * SALARY_DEMAND_X * (Market.demand(sk) - 1)),
      experience: experience(), title: mine.id, rows };
  }

  // ── the vacancies board: a few jobs to grow into, new every month ──

  // the titles of the board: the next steps up from the hero's title (or the job's, if higher) and one more beyond
  function boardTitles() {
    let base = heroTitle(true);
    if (S.job && TITLE[S.job.title] && TITLE[S.job.title].ladder !== 'out' && TITLE[S.job.title].rank > base.rank) base = TITLE[S.job.title];
    const up = (t) => t.next.map((id) => TITLE[id]).filter((x) => x && x.ladder !== 'out');
    const n1 = up(base);
    if (!n1.length) return [base.id, base.id, base.id];
    const a = n1[0], b = n1[1] || n1[0];
    const n2 = up(a);
    return [a.id, b.id, (n2[0] || b).id];
  }

  // the month's board, rolled from a stream seeded by the life and the month: S.rng and the ids are left as they were,
  // so the board never changes the life. Sim/career.js calls it at midnight; board() fills a missing one
  function boardRoll() {
    const C = S.career;
    const ym = Cal.ym(S.hour);
    const a = Cal.at(S.hour);
    const until = a.m === 12 ? Cal.hourOf(a.y + 1, 1, 1, 0) : Cal.hourOf(a.y, a.m + 1, 1, 0);
    const rng = S.rng, nid = S.nextId;
    const list = [];
    S.rng = Rng.hash('board', S.seed, ym);
    try {
      const titles = boardTitles();
      const dirs = directions();
      for (let i = 0; i < BOARD_SIZE; i++) {
        // the hero's directions first (the job's main skill, the best skills), then any job of the title as the roll picks
        const title = titles[i % titles.length];
        const dir = dirs[i];
        const own = dir ? OFFER_TEMPLATES.filter((t) => !t.special && t.stack[0].skill === dir && t.titles.indexOf(title) >= 0 && tplOpen(t)) : [];
        let v = null;
        for (let k = 0; k < 4; k++) {
          const tpl = own.length ? Rng.weighted(own, (t) => t.weight * Market.stackDemand(t.stack.map((s) => s.skill))) : null;
          v = roll(tpl ? { tpl: tpl.id, title, source: 'board' } : { title, source: 'board' });
          if (!list.some((x) => x.company === v.company || x.tpl === v.tpl && x.title === v.title)) break;
        }
        v.id = 'b' + ym.replace('-', '') + '-' + (i + 1);
        v.expires = until;
        v.applied = false;
        list.push(v);
      }
    } finally {
      S.rng = rng;
      S.nextId = nid;
    }
    C.board = { ym, at: S.hour, until, list };
    return C.board;
  }

  // the board now (null while studying full time: no offers then)
  function board() {
    if (studying()) return null;
    const B = S.career.board;
    if (!B || B.ym !== Cal.ym(S.hour)) return boardRoll();
    return B;
  }

  // a vacancy against the hero: what is missing (Offers.missing and the years of work its title's offers come after),
  // whether Apply is open (every skill and the years at most BOARD_APPLY_GAP short, no diploma or master's missing that
  // it insists on is fine — the interview's chance falls), the interview's chance and the pay range it shows
  function vacancy(arg) {
    const B = S.career.board;
    const v = typeof arg === 'string' ? (B ? B.list.find((x) => x.id === arg) : null) : arg;
    if (!v) return null;
    const miss = missing(v);
    const t = TITLE[v.title];
    const years = t ? t.years || 0 : 0, have = experience();
    if (have < years) miss.push({ text: 'Work experience {need} years — you have {have}', params: { need: years, have } });
    let gap = Math.max(0, years - have);
    for (const s of v.stack) gap = Math.max(gap, s.min - lvl(s.skill));
    if (v.needs && v.needs.english) gap = Math.max(gap, v.needs.english - lvl('english'));
    const ch = chance(v);
    const can = !v.applied && gap <= BOARD_APPLY_GAP && !S.career.offers.some((o) => o.company === v.company) && !(S.job && S.job.company === v.company);
    return { v, missing: miss, gap: Math.round(gap * 10) / 10, ready: !miss.length, can, chance: ch,
      pay: [roundKr(v.salary * (1 - BOARD_PAY_SPREAD)), roundKr(v.salary * (1 + BOARD_PAY_SPREAD))],
      why: v.applied ? 'applied' : gap > BOARD_APPLY_GAP ? 'far' : can ? null : 'waiting' };
  }

  // Apply: the vacancy becomes a real offer in 💼 Offers (its comparison and its interview as any offer's) → the offer
  function boardApply(id) {
    const I = vacancy(id);
    if (!I || !I.can) return null;
    I.v.applied = true;
    const offer = JSON.parse(JSON.stringify(I.v));
    delete offer.applied;
    offer.id = State.id('o');
    offer.source = 'board';
    offer.expires = S.hour + OFFER_KEEP_DAYS * 24;
    offer.kept = false;
    S.career.offers.push(offer);
    trim();
    Events.feed('job', 'You applied: {title} at {company}', { title: offer.title, company: offer.company });
    return offer;
  }

  // ── the filter of the offers that come by themselves ──

  const workWeek = (j) => r2(((j.hours || 8) + (OVERTIME_EXPECTED[j.overtime] || 0)) * 5);
  const payOf = (j) => (j.title === 'freelancer' && has(Career, 'freelanceGross') ? (Career.freelanceGross() || {}).gross || 0 : j.salary || 0);

  // null when the offer passes the filter (S.career.filter), else why not: { id, offer, job } (the numbers compared).
  // Without a job, the filters that compare with it let every offer through
  function passes(offer, filter) {
    const f = filter || S.career.filter || 'all';
    const J = S.job;
    if (f === 'all') return null;
    if (f === 'remote') return offer.where === 'office' ? { id: 'remote', offer: offer.officeDays || 5, job: null } : null;
    if (!J) return null;
    if (f === 'pay') { const a = offer.salary, b = payOf(J); return a > b ? null : { id: 'pay', offer: a, job: b }; }
    if (f === 'hours') { const a = workWeek(offer), b = workWeek(J); return a < b ? null : { id: 'hours', offer: a, job: b }; }
    if (f === 'commute') { const a = commuteWeek(offer), b = commuteWeek(J); return a < b || a === 0 ? null : { id: 'commute', offer: a, job: b }; }
    if (f === 'growth') {
      const ra = TITLE[offer.title] ? TITLE[offer.title].rank : 0, rb = TITLE[J.title] ? TITLE[J.title].rank : 0;
      return ra > rb || (ra === rb && offer.growth > (J.growth || 0)) ? null : { id: 'growth', offer: offer.growth, job: J.growth || 0, title: offer.title };
    }
    return null;
  }

  function setFilter(f) {
    if (OFFER_FILTERS.indexOf(f) < 0) return false;
    S.career.filter = f;
    return true;
  }

  // an offer that came by itself: into the list (its card, Bus `offer`), or, when it does not pass the filter, into
  // S.career.filtered with the reason (no card, no pause; the oldest goes past OFFERS_MAX)
  function deliver(offer) {
    const why = passes(offer);
    if (!why) return receive(offer);
    offer.filtered = why;
    const L = S.career.filtered;
    L.push(offer);
    while (L.length > OFFERS_MAX) L.shift();
    Events.feed('job', 'An offer from {company} did not pass your filter', { company: offer.company });
    return offer;
  }

  // a filtered offer opened after all: into the offers waiting (its comparison opens as any offer's)
  function unfilter(id) {
    const L = S.career.filtered;
    const i = L.findIndex((o) => o.id === id);
    if (i < 0) return null;
    const o = L.splice(i, 1)[0];
    delete o.filtered;
    S.career.offers.push(o);
    trim();
    return o;
  }

  function schedule() { S.career.nextOffer = S.hour + Math.round(gapDays() * 24); }

  function day() {
    const C = S.career;
    const busy = C.interview ? C.interview.offer : null;
    for (const o of C.offers.slice()) {
      if (o.id === busy || o.expires === null || o.expires === undefined || o.expires > S.hour) continue;
      remove(o.id);
      Events.feed('job', 'The offer from {company} has expired', { company: o.company });
    }
    C.filtered = C.filtered.filter((o) => o.expires === null || o.expires === undefined || o.expires > S.hour);
    if (studying()) return;
    if (C.nextOffer === null || C.nextOffer === undefined) { schedule(); return; }
    if (S.hour < C.nextOffer) return;
    const open = C.openToOffers;
    if (open || C.reputation >= OFFER_RECRUITER_REP) deliver(roll({ source: open ? 'roll' : 'recruiter' }));
    schedule();
  }

  return { roll, receive, find, list, salaryFor, base, bandTop, heroTitle, bestTech, experience, pause, score, outlook, compare, missing, chance, week,
    decline, keep, counter, prepare, accept, interviewStart, apply: interviewStart, chat, question, answer, result,
    autoInterview, day, schedule, commuteWeek, ramGB, fit, directions, slices, board, boardRoll, vacancy, boardApply, passes, setFilter, deliver,
    unfilter };
})();
