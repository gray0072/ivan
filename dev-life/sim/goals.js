'use strict';

// Dev Life — sim/goals.js: Life Dreams and chapter goals, the wheel of life and the Life Balance, achievements, the
// metrics they are measured by, the year's facts (what happened: the highlights, the photo, the Memoir), the photo of
// the year and the album, the life's title at 50. Used by sim/clock.js (hour, month, birthday), sim/events.js (fx
// achieve → Goals.achieve), sim/yearlog.js (closeYear asks yearClose for the year's summary), sim/gallery.js (the
// entry), the 🎯 tab, the birthday report and the Memoir (S5·C), tools/life-bot.js. Owner: session 5 · track A (goals
// and the Gallery). Contract: spec/contracts.md › The state › goals; data/goals.js's header (formats, metric ids).
//
// The clock's calls:
//   Goals.hour()          the chapter's turn, the lowest Rest in an exam session; at 00:00 the day's counters and the
//                         facts (a scan of the state against yesterday's: a new job, a move, a partner, a kid …)
//   Goals.month()         the month's counters, the wheel, then the chapter goals, the dreams and the achievements
//   Goals.birthday()      after YearLog.closeYear: the wheel, the alt goals, the dreams with an age (Lead by 35, at 50);
//                         at 50 Fitness at 50, the fact "fifty" and the end of chapter 7
// The screens and the tools (they read; only setDreams and achieve change the life):
//   Goals.wheel() → { id: 0..10 }           the wheel now (S.goals.wheel holds the month's; one decimal)
//   Goals.digest() → { … numbers }          what the wheel is made of · Goals.wheelOf(digest) → { id } (pure)
//   Goals.balance(wheel?) → 0..100          pure on a wheel ({ id } or an array in WHEEL order), area-based:
//                                           100 × √(Σ rᵢ·rᵢ₊₁ ÷ 800) × (1 − BALANCE_SPIKE_K × the sectors' spread),
//                                           so a round wheel scores more than a spiky one of the same total
//   Goals.metric(id) → number | null        a metric of data/goals.js's header (null: not measured yet)
//   Goals.dreamState(id) → { id, value, target, p: 0..1, done, missed }   any dream, chosen or not
//   Goals.dreams() → [dreamState of the chosen three]
//   Goals.chapterGoals() → [{ kind, id, state: null | 'done' | 'missed', value, target, p }]   the chapter now
//   Goals.canChangeDreams() → bool · Goals.setDreams([3 ids]) → bool   once per chapter (no dreams yet: any time)
//   Goals.achieve(id) → bool                fx achieve (Events emits `unlock` itself); aliases: pc-no-hint →
//                                           no-hint-build. False when already had, unknown or on a cheated life
//   Goals.lifeTitle({ wheel, title, kids, partner, workH }) → { style, noun, t }   pure; t the English key ("The Balanced
//                                           Architect"); styles and nouns below
//   Goals.title() → the same + { wheel, workH } for the life now (the adult years' logs and the wheel now)
//   Goals.factText(fact) → { t, p }         a fact (an object or the log's [hour, kind, params]) as an English key and
//                                           params for tr(); params named title, home, skill, act hold ids (Why.params
//                                           names them), dream / goal / achieve hold ids of DREAMS / CHAPTER_GOALS /
//                                           ACHIEVEMENTS (the UI names them: tr(entry.name)), name / company are names
//   Goals.report() → the birthday report's numbers (see the function)
//   Goals.yearClose() → the closed year's summary (sim/yearlog.js merges it into the year) · Goals.scan()
// Bus: `goal` { id, kind, result: 'done' | 'missed' }, `dream` { id, result }, `achievement` { id }, `unlock`
// { kind: 'achieve', id } (for an achievement this module gives itself; fx achieve's comes from Events). The feed
// lines name them by their params dream / goal / achieve (ui/why.js Why.params).
//
// CONTRACT: new fields, filled by ensure(): S.goals.chapter.ids ({ career, health, life }: the chapter's goal ids, an
// alt in place of its goal), S.goals.history ([{ n, ids, res: { career, health, life } }]: the past chapters),
// S.goals.dreamsMissed ([ids]: "not this time"), S.goals.balance (the Life Balance of S.goals.wheel), S.goals.records
// (the counters, short keys), S.log.facts ([{ h, k, p }]: this year's facts, see sim/yearlog.js). An album entry:
// { kind: 'year' | 'dream' | 'chapter', year, age, event, place, who: ['partner', 'kid:<id>', 'pet', 'max',
// 'parents'], home, season, title, kg, glasses, id? } — the contract's { year, event, place, who } plus the rest;
// place is a vignette id or a home id. Sets S.flags.youngPc when the hero builds a PC after a young one asked
// (flags.youngPcAsked): nothing else sets it, and the goal c7-young-pc tests it.

const Goals = (() => {
  const has = (mod, fn) => typeof mod !== 'undefined' && !!mod && typeof mod[fn] === 'function';
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const r1 = (x) => Math.round(x * 10) / 10;
  const DREAM = {}, GOAL = {}, ACH = {};
  for (const d of DREAMS) DREAM[d.id] = d;
  for (const g of CHAPTER_GOALS) GOAL[g.id] = g;
  for (const a of ACHIEVEMENTS) ACH[a.id] = a;
  // achievement ids other code uses for the same thing (ui/assembly.js gives 'pc-no-hint')
  const ALIAS = { 'pc-no-hint': 'no-hint-build', 'no-hint': 'no-hint-build', 'pc-young': 'young-pc', 'young-one-pc': 'young-pc' };
  // how a metric goal ends: min — missed below the target, done at the chapter's (or its window's) end; max — missed
  // above it, done at the end; at50 — on the 50th birthday; years — missed when a year of the chapter passes without one
  const KEEP = { 'rest-in-sessions': 'min', 'fitness-lockdown': 'min', 'burnouts-chapter': 'max', 'fitness-at-50': 'at50',
    'checkups-chapter': 'years' };
  const KINDS = ['career', 'health', 'life'];
  const YEAR_H = 24 * 365.25;

  let ready = null;
  function ensure() {
    if (ready === S) return;
    ready = S;
    const G = S.goals;
    if (!Array.isArray(G.dreams)) G.dreams = [];
    if (typeof G.dreamsSetChapter !== 'number') G.dreamsSetChapter = 1;
    if (!G.chapter || typeof G.chapter !== 'object') G.chapter = { n: S.chapter, career: null, health: null, life: null };
    for (const k of ['dreamsDone', 'achievements', 'album']) if (!Array.isArray(G[k])) G[k] = [];
    if (!Array.isArray(G.history)) G.history = [];                       // CONTRACT: new field
    if (!Array.isArray(G.dreamsMissed)) G.dreamsMissed = [];             // CONTRACT: new field
    if (typeof G.stars !== 'number') G.stars = 0;
    if (!G.wheel || typeof G.wheel !== 'object') G.wheel = {};
    if (!G.records || typeof G.records !== 'object') G.records = {};
    if (!Array.isArray(S.log.facts)) S.log.facts = [];                   // CONTRACT: new field (sim/yearlog.js)
    const R = G.records;
    if (!R.sp) R.sp = { mark: {}, carry: {}, run: {}, best: 0 };
    if (!G.chapter.ids) {                                                // CONTRACT: new field
      G.chapter.n = S.chapter;
      G.chapter.ids = pickIds(S.chapter);
      R.ch = chapterCounters(S.chapter);
    }
    if (!R.ch) R.ch = chapterCounters(G.chapter.n);
    if (typeof G.balance !== 'number') refreshWheel();                   // CONTRACT: new field
  }

  // ── small readers ──

  function homeDef(id) { return typeof HOMES !== 'undefined' ? HOMES.find((h) => h.id === (id || S.home.id)) || null : null; }
  // an own home: a HOMES entry with a price (sim/home.js: owned = h.buy)
  function owned() { const h = homeDef(); return !!(h && h.buy); }
  function burnouts() { return typeof S.body.burnouts === 'number' ? S.body.burnouts : 0; }
  function lvl(id) { return S.skills[id] ? S.skills[id].lvl : 0; }
  function age() { return State.age(); }
  function ym() { return Cal.ym(S.hour); }
  function startHour() { return S.difficultyLog && S.difficultyLog[0] ? S.difficultyLog[0].from : S.log.from; }
  function chapterFrom(n) { const c = CHAPTERS.find((x) => x.n === n); return c ? Cal.parse(c.from) : 0; }
  function kidsBond() {
    const k = S.people.kids || [];
    if (!k.length) return null;
    let t = 0;
    for (const x of k) t += x.bond || 0;
    return t / k.length;
  }
  function lowestKid() {
    let m = null;
    for (const x of S.people.kids || []) if (m === null || x.bond < m) m = x.bond;
    return m;
  }
  function spending(months) {
    const h = S.money.history;
    const n = Math.min(months, h.length);
    if (!n) return 0;
    let t = 0;
    for (let i = h.length - n; i < h.length; i++) for (const k of Object.keys(h[i].out)) t += h[i].out[k];
    return t / n;
  }
  // living abroad: a home abroad, or an office job abroad (a remote job for a foreign company is lived at home; a
  // relocation sent home by the pandemic is still lived there)
  function livesAbroad() { return !!(S.home.abroad || (S.job && S.job.abroad && (S.job.where !== 'remote' || S.job.lockdown))); }
  function saved() { return S.money.cash + S.money.savings + S.money.fund; }
  function bestRank() { return Math.max(S.goals.records.rank || 0, S.job ? TITLE_RANK[S.job.title] || 0 : 0); }

  // ── the metrics (data/goals.js's header) ──

  function appUsers() {
    const s = S.career.side;
    return Math.max(S.goals.records.app || 0, s && s.kind === 'app' && s.launched ? s.users || 0 : 0);
  }
  function pathStep() {
    const J = S.job, R = S.goals.records;
    if (!J) return R.path || 0;
    let s = PATH_STEP[J.title] || 0;
    const years = (S.hour - (J.titleSince || J.since || S.hour)) / YEAR_H;
    const rep = S.career.reputation || 0;
    if (J.title === 'teacher') s = 1 + (years >= PATH_TEACHER_YEARS[0] ? 1 : 0) + (years >= PATH_TEACHER_YEARS[1] ? 1 : 0);
    if (J.title === 'freelancer') s = 1 + (rep >= PATH_FREELANCE_REP[0] ? 1 : 0) + (rep >= PATH_FREELANCE_REP[1] ? 1 : 0);
    if (J.title === 'founder') { const u = appUsers(); s = 1 + (u >= PATH_FOUNDER_USERS[0] ? 1 : 0) + (u >= PATH_FOUNDER_USERS[1] ? 1 : 0); }
    return Math.max(s, R.path || 0);
  }
  function homeOwned() {
    if (owned()) return 1;
    if (typeof HOMES === 'undefined') return 0;
    const y = Cal.at(S.hour).y;
    const buy = HOMES.filter((h) => h.buy && (!h.from || +h.from <= y) && (!h.to || +h.to >= y));
    let need = null;
    if (buy.length && has(Home, 'quote')) {
      for (const h of buy) { const q = Home.quote(h.id); if (q && q.need > 0 && (need === null || q.need < need)) need = q.need; }
    } else if (buy.length) {
      need = Math.min(...buy.map((h) => Money.price(h.buy) * DREAM_DOWN_SHARE));
    }
    return need ? clamp(Math.round(saved() / need * 100) / 100, 0, 0.99) : 0;
  }
  function marathonKm() {
    const sp = S.body.sports.running;
    const best = S.goals.records.km || 0;
    if (!sp || !sp.hoursYear) return best;
    const from = Math.max(sp.since || S.log.from, S.log.from);
    const weeks = Math.max(4, (S.hour - from) / (24 * 7));
    const km = (sp.hoursYear / weeks) * MARATHON_KMH * (S.meters.fitness / MARATHON_FIT) * MARATHON_LONG_SHARE;
    return Math.max(best, Math.min(42, Math.round(km)));
  }
  function pcPerf() {
    let best = 0;
    for (const m of S.computer.machines) {
      if (!m.built || !m.perf) continue;
      const v = Math.min(m.perf.build, m.perf.multi, m.perf.load, m.perf.gfx);
      if (v > best) best = v;
    }
    return r1(best);
  }
  function builtCount() {
    const ids = S.goals.records.built || [];
    let n = ids.length;
    for (const m of S.computer.machines) if (m.built && ids.indexOf(m.id) < 0) n++;
    return n;
  }
  function cushion() { const sp = spending(CUSHION_AVG_MONTHS); return sp > 0 ? r1(saved() / sp) : 0; }
  function freedom() { const sp = spending(12) * 12; return sp > 0 ? Math.round(saved() * FREEDOM_RATE / sp * 100) / 100 : 0; }
  function talks() { return Math.max(S.career.talks.length, S.flags.talk ? 1 : 0); }
  function offerAtGraduation() {
    const d = S.uni.diploma;
    if (!d) return 0;
    return d.offer || S.job || S.career.offers.length || S.flags.internshipOffer ? 1 : 0;
  }
  function lifeDreams() { let n = 0; for (const id of S.goals.dreamsDone) if (DREAM[id] && DREAM[id].kind === 'life') n++; return n; }
  function sportMonths() {
    const sp = S.goals.records.sp;
    let m = sp.best;
    for (const k of Object.keys(sp.run)) if (sp.run[k] > m) m = sp.run[k];
    return m;
  }

  function metric(id) {
    ensure();
    const R = S.goals.records;
    switch (id) {
      case 'title-rank': return bestRank();
      case 'home-owned': return homeOwned();
      case 'abroad-months': return R.abroad || 0;
      case 'marathon-km': return marathonKm();
      case 'pc-perf': return pcPerf();
      case 'cushion-months': return cushion();
      case 'talks': return talks();
      case 'app-users': return appUsers();
      case 'mentees': return R.mentees || 0;
      case 'freedom': return freedom();
      case 'burnouts': return burnouts();
      case 'offer-at-graduation': return offerAtGraduation();
      case 'rest-in-sessions': return R.restMin === undefined ? null : R.restMin;
      case 'pc-built': return builtCount();
      case 'sport-months': return sportMonths();
      case 'burnouts-chapter': return burnouts() - (R.ch.b0 || 0);
      case 'good-reviews-remote': return R.ch.remote || 0;
      case 'fitness-lockdown': return R.lock === undefined ? null : R.lock;
      case 'home-door': { const h = homeDef(); return h && h.door ? 1 : 0; }
      case 'checkups-chapter': return (R.ch.checks || []).length;
      case 'life-dream': return lifeDreams();
      case 'path-step': return pathStep();
      case 'kids-70-months': return R.k70 || 0;
      case 'friends-70-months': return R.f70 || 0;
      case 'fitness-at-50': return R.fit50 === undefined ? null : R.fit50;
      case 'salaries': return R.salaries || 0;
      // the collections kept across lives (devLife.dictionary / devLife.codex): read, never copied into the life
      case 'words-opened': return has(Gallery, 'collected') ? Gallery.collected().words : 0;
      case 'codex-opened': return has(Gallery, 'collected') ? Gallery.collected().codex : 0;
      case 'chapter-full': return R.full || 0;
      case 'dreams-done': return S.goals.dreamsDone.length;
      case 'max-skill': { let m = 0; for (const k of SKILL_IDS) m = Math.max(m, lvl(k)); return m; }
      case 'green-weeks': return R.greenW || 0;
      case 'friend-birthdays': return R.fb || 0;
      case 'mortgage-paid': return R.mortgagePaid || 0;
      case 'nights-8h': return Math.max(R.nightsBest || 0, R.nights || 0);
      default: return null;
    }
  }

  // a dream's progress value: a metric, or a condition's left side ($kids, a dotted path into S)
  function progressValue(key) {
    if (key === '$kids') return (S.people.kids || []).length;
    if (key.indexOf('$') !== 0 && key.indexOf('.') < 0) return metric(key);
    let v = S;
    for (const k of key.split('.')) { if (v === null || v === undefined) return 0; v = v[k]; }
    return typeof v === 'number' ? v : 0;
  }

  // ── the wheel of life and the Life Balance ──

  // the numbers the wheel is made of (plain data: the wheel is a pure function of it)
  function digest() {
    const M = S.meters, J = S.job, L = S.log;
    const best = SKILL_IDS.map(lvl).sort((a, b) => b - a);
    const weeks = Math.max(1, (S.hour - L.from) / (24 * 7));
    const p = S.people.partner;
    let close = 0;
    for (const f of S.people.friends || []) if ((f.bond || 0) >= WHEEL_CLOSE_BOND) close++;
    const wp = has(Computer, 'workplace') ? Computer.workplace() : null;
    const h = homeDef();
    return {
      student: ['studying', 'leave'].indexOf(S.uni.status) >= 0 && !J, avg: S.uni.avg,
      intern: !!(S.uni.internship && S.uni.internship.taken) || !!S.uni.job,
      rank: J ? TITLE_RANK[J.title] || 0 : 0, perf: J ? J.performance || 0 : 0, rep: S.career.reputation || 0,
      cushion: cushion(), freedom: freedom(), tight: !!S.money.tight,
      fitness: M.fitness, health: M.health, back: M.back, energy: M.energy, calm: M.calm, mood: M.mood, rest: M.rest,
      burnout: S.body.burnout || 0, ill: !!S.body.illness,
      stage: p ? p.stage : null, love: M.love, kids: (S.people.kids || []).length, kidsBond: kidsBond(), pet: !!S.people.pet,
      friends: M.friends, close,
      best3: (best[0] + best[1] + best[2]) / 3, spark: M.spark, studyWeek: ((L.hours.study || 0) + (L.hours.side || 0)) / weeks,
      comfort: S.home.comfort || 0, owned: owned(), shared: !!(h && h.shared), desk: wp ? wp.comfort : 0
    };
  }

  function wheelOf(d) {
    const w = {};
    // Career: the title's step, the performance and the reputation; a student: the grades and the first work
    if (d.rank) w.career = 1 + d.rank * 0.9 + d.perf / 100 * 1.5 + d.rep / 100 * 1.2;
    else if (d.student) w.career = 2 + clamp(((d.avg || 3) - 3) / 2, 0, 1) * 3 + (d.intern ? 1 : 0);
    else w.career = 1 + d.rep / 100 * 2;
    // Money: months of spending saved (the cushion), then how near the savings come to paying for the life (the
    // financial freedom) — BALANCE (session 6 · A): the cushion alone gave every policy 10 from 25 on
    w.money = (WHEEL_MONEY_SAFE * (1 - Math.exp(-Math.max(0, d.cushion) / WHEEL_MONEY_MONTHS)) +
      (10 - WHEEL_MONEY_SAFE) * clamp((d.freedom || 0) / WHEEL_FREEDOM_FULL, 0, 1)) * (d.tight ? WHEEL_TIGHT : 1);
    w.health = (d.fitness * 0.35 + d.health * 0.35 + d.back * 0.15 + d.energy * 0.15) / 10 - d.burnout / 100 * 2 - (d.ill ? 1 : 0);
    w.mind = (d.calm * 0.4 + d.mood * 0.35 + d.rest * 0.25) / 10 - d.burnout / 100 * 1.5;
    // Love & Family: the partner by stage and the kids' bonds; alone, the parents and the old friends
    const partner = d.stage ? (d.love || 0) / 10 * (WHEEL_STAGE[d.stage] || 0.8) : null;
    const kids = d.kids && d.kidsBond !== null ? d.kidsBond / 10 : null;
    if (partner !== null && kids !== null) w.love = partner * (1 - WHEEL_KIDS_SHARE) + kids * WHEEL_KIDS_SHARE + 0.5;
    else if (partner !== null) w.love = partner;
    else if (kids !== null) w.love = kids * 0.8 + 1;
    else w.love = WHEEL_SINGLE;
    if (d.pet) w.love += WHEEL_PET;
    w.friends = d.friends / 10 * 0.8 + Math.min(WHEEL_CLOSE_MAX, d.close * WHEEL_CLOSE_EACH);
    w.growth = 0.55 * d.best3 + 0.25 * d.spark / 10 + 0.2 * Math.min(10, d.studyWeek / WHEEL_STUDY_WEEK * 10);
    w.home = d.comfort / 100 * 5 + (d.owned ? 2 : d.shared ? 0.5 : 1) + d.desk / 100 * 3;
    const out = {};
    for (const id of WHEEL_IDS) out[id] = r1(clamp(w[id] || 0, 0, 10));
    return out;
  }

  function wheel() { return wheelOf(digest()); }

  function spread(r) {
    const mean = r.reduce((a, b) => a + b, 0) / r.length;
    if (mean <= 0) return { mean: 0, cv: 1 };
    let v = 0;
    for (const x of r) v += (x - mean) * (x - mean);
    return { mean, cv: Math.sqrt(v / r.length) / mean };
  }

  function balance(wh) {
    const w = wh || S.goals.wheel;
    const r = Array.isArray(w) ? w.slice(0, WHEEL_IDS.length) : WHEEL_IDS.map((id) => w[id] || 0);
    const n = r.length;
    let area = 0;
    for (let i = 0; i < n; i++) area += r[i] * r[(i + 1) % n];
    const s = spread(r);
    if (s.mean <= 0) return 0;
    return Math.round(100 * Math.sqrt(area / (n * 100)) * Math.max(0, 1 - BALANCE_SPIKE_K * s.cv));
  }

  function refreshWheel() { S.goals.wheel = wheel(); S.goals.balance = balance(S.goals.wheel); }

  // ── the year's facts ──

  function fact(k, p) {
    if (has(YearLog, 'fact')) YearLog.fact(k, p);
    else S.log.facts.push({ h: S.hour, k, p: p || {} });
  }

  function mainModel() {
    const m = S.computer.machines.find((x) => x.id === S.computer.main) || S.computer.machines[0];
    return m ? m.model || m.kind : null;
  }

  // the state now in a few ids and counts: a fact is a change of it
  function snapNow() {
    const J = S.job, p = S.people.partner, side = S.career.side;
    return {
      t: J ? J.title : null, c: J ? J.company : null, ho: S.home.id, ps: p ? p.stage : null, pn: p ? p.name : null,
      kd: (S.people.kids || []).length, pt: S.people.pet ? S.people.pet.kind || 'cat' : null, pc: builtCount(),
      dp: S.uni.diploma ? S.uni.diploma.degree || 'bachelor' : null, bo: burnouts(), tk: talks(),
      cf: !!S.flags.conference, mr: !!S.flags.marathon, ab: livesAbroad(),
      ap: !!(side && side.kind === 'app' && side.launched), st: ['base', 'increased', 'named'].indexOf(S.uni.stipend.level) >= 0,
      mg: !!S.money.mortgage, un: !!S.career.unemployed
    };
  }

  function scan() {
    ensure();
    const R = S.goals.records;
    const now = snapNow();
    const was = R.snap;
    R.snap = now;
    if (!was) {
      if (!R.started && S.hour - startHour() < 24 * 31) fact('start', { home: S.home.id });
      R.started = 1;
      return;
    }
    if (now.t && (now.t !== was.t || now.c !== was.c)) {
      R.jobs = (R.jobs || 0) + 1;
      if (was.t && now.c === was.c) fact('promotion', { title: now.t });
      else fact(R.jobs === 1 ? 'firstJob' : 'job', { title: now.t, company: now.c });
    }
    if (now.un && !was.un && was.t) fact('jobLost', {});
    if (now.ho !== was.ho) fact('move', { home: now.ho, owned: owned() ? 1 : 0 });
    if (now.ps && now.ps !== was.ps) fact(now.ps === 'married' ? 'married' : 'partner', { stage: now.ps, name: now.pn });
    if (now.kd > was.kd) for (const k of S.people.kids.slice(was.kd)) fact('kid', { name: k.name, id: k.id });
    if (now.pt && !was.pt) fact('pet', { pet: now.pt });
    if (now.pc > was.pc) fact('pc', { first: was.pc === 0 ? 1 : 0, model: mainModel() });
    if (now.dp && now.dp !== was.dp) fact('graduation', { degree: now.dp, honours: S.uni.diploma.honours ? 1 : 0 });
    if (now.bo > was.bo) fact('burnout', {});
    if (now.tk > was.tk) fact('talk', was.tk ? {} : { first: 1 });
    if (now.cf && !was.cf) fact('conference', {});
    if (now.mr && !was.mr) fact('marathon', {});
    if (now.ab && !was.ab) fact('abroad', {});
    if (now.ap && !was.ap) fact('app', { n: appUsers() });
    if (now.st && !was.st && !R.stip) { R.stip = 1; fact('stipend', {}); }
    if (was.mg && !now.mg && owned()) { R.mortgagePaid = 1; fact('mortgage', {}); }
  }

  // ── chapters ──

  function pickIds(n) {
    const ch = CHAPTERS.find((c) => c.n === n);
    const ids = {};
    for (const k of KINDS) {
      const id = ch && ch.goals ? ch.goals[k] : null;
      const g = id ? GOAL[id] : null;
      ids[k] = g && g.alt && GOAL[g.alt] && Events.test(g.altIf) ? g.alt : id;
    }
    return ids;
  }

  function chapterCounters(n) { return { n, b0: burnouts(), remote: 0, rev: S.hour, checks: [], miss: 0 }; }

  // the alt goals again (each birthday until done): the life may have taken the other road
  function recheckAlts() {
    const C = S.goals.chapter;
    const ch = CHAPTERS.find((c) => c.n === C.n);
    if (!ch || !ch.goals) return;
    for (const k of KINDS) {
      if (C[k]) continue;
      const g = GOAL[ch.goals[k]];
      if (g && g.alt && GOAL[g.alt]) C.ids[k] = Events.test(g.altIf) ? g.alt : g.id;
    }
  }

  // a goal's state now: null (open), 'done' or 'missed'; final = the chapter ends
  function goalState(id, final) {
    const g = GOAL[id];
    if (!g) return final ? 'missed' : null;
    if (Array.isArray(g.test)) return Events.test(g.test) ? 'done' : final ? 'missed' : null;
    const v = metric(g.test);
    const mode = KEEP[g.test];
    if (mode === 'min') {
      if (v !== null && v < g.target) return 'missed';
      return final || (g.test === 'fitness-lockdown' && ym() > LOCKDOWN[1]) ? 'done' : null;
    }
    if (mode === 'max') {
      if (v !== null && v > g.target) return 'missed';
      return final ? 'done' : null;
    }
    if (mode === 'at50') {
      if (v === null) return final ? 'missed' : null;
      return v >= g.target ? 'done' : 'missed';
    }
    if (v !== null && v >= g.target) return 'done';
    if (mode === 'years' && S.goals.records.ch.miss) return 'missed';
    return final ? 'missed' : null;
  }

  function setGoal(kind, res) {
    const C = S.goals.chapter, R = S.goals.records;
    if (C[kind]) return;
    C[kind] = res;
    const id = C.ids[kind];
    if (res === 'done') { S.goals.stars++; fact('goal', { goal: id }); }
    Events.feed('life', res === 'done' ? 'A chapter goal reached: {goal}.' : 'A chapter goal, not this time: {goal}.', { goal: id });
    Bus.emit('goal', { id, kind, result: res });
    if (KINDS.every((k) => C[k] === 'done') && (R.fullN || []).indexOf(C.n) < 0) {
      R.full = (R.full || 0) + 1;
      (R.fullN = R.fullN || []).push(C.n);
      S.goals.album.push(photo('chapter', { id: C.n }));
      fact('chapter', { n: C.n });
    }
  }

  function checkGoals(final) {
    const C = S.goals.chapter;
    for (const k of KINDS) {
      if (C[k] || !C.ids[k]) continue;
      const st = goalState(C.ids[k], final);
      if (st) setGoal(k, st);
    }
  }

  function closeChapter() {
    const C = S.goals.chapter;
    checkGoals(true);
    if (!S.goals.history.some((h) => h.n === C.n)) {
      S.goals.history.push({ n: C.n, ids: Object.assign({}, C.ids), res: { career: C.career, health: C.health, life: C.life } });
    }
  }

  function chapterTurn() {
    const G = S.goals;
    if (G.chapter.n === S.chapter) return;
    closeChapter();
    G.chapter = { n: S.chapter, career: null, health: null, life: null, ids: pickIds(S.chapter) };
    G.records.ch = chapterCounters(S.chapter);
    checkGoals(false);
  }

  function chapterGoals() {
    ensure();
    const C = S.goals.chapter;
    return KINDS.map((k) => {
      const id = C.ids[k], g = GOAL[id];
      const value = g && !Array.isArray(g.test) ? metric(g.test) : null;
      const target = g && g.target !== undefined ? g.target : 1;
      let p = C[k] === 'done' ? 1 : 0;
      if (!C[k] && value !== null) p = KEEP[g.test] === 'max' ? (value > target ? 0 : 1) : clamp(value / Math.max(1e-9, target), 0, 0.99);
      return { kind: k, id, state: C[k], value, target, p: Math.round(p * 100) / 100 };
    });
  }

  // ── dreams ──

  function dreamState(id) {
    ensure();
    const d = DREAM[id];
    if (!d) return null;
    // A family with kids: half for a partner, half for a child (the data's progress, $kids, would show 0 until a child)
    const value = id === 'family' ? (S.people.partner ? 0.5 : 0) + ((S.people.kids || []).length ? 0.5 : 0) : progressValue(d.progress);
    const target = d.target;
    const dl = d.until ? Cal.birthday(S.hero.born, d.until) : null;
    const late = dl !== null && S.hour >= dl;
    const doneEver = S.goals.dreamsDone.indexOf(id) >= 0;
    let done, p, missed;
    if (target === 0) {                      // "never": zero all the way to the deadline (Never burn out)
      missed = (value || 0) > 0;
      done = doneEver || (!missed && late);
      const s = startHour();
      p = done ? 1 : missed ? 0 : clamp((S.hour - s) / Math.max(1, (dl || S.hour) - s), 0, 0.99);
    } else {
      const reached = d.done ? Events.test(d.done) : (value || 0) >= target;
      done = doneEver || (reached && (dl === null || S.hour <= dl));
      missed = S.goals.dreamsMissed.indexOf(id) >= 0 || late;
      p = done ? 1 : clamp((value || 0) / target, 0, 0.99);
    }
    return { id, value, target, p: Math.round(p * 100) / 100, done, missed: !done && missed };
  }

  function dreams() { ensure(); return S.goals.dreams.map(dreamState).filter(Boolean); }

  function checkDreams() {
    const G = S.goals;
    for (const id of G.dreams) {
      if (G.dreamsDone.indexOf(id) >= 0 || G.dreamsMissed.indexOf(id) >= 0) continue;
      const st = dreamState(id);
      if (!st) continue;
      if (st.done) {
        G.dreamsDone.push(id);
        G.album.push(photo('dream', { id }));
        fact('dream', { dream: id });
        Events.feed('life', 'A Life Dream came true: {dream}.', { dream: id });
        Bus.emit('dream', { id, result: 'done' });
      } else if (st.missed) {
        G.dreamsMissed.push(id);
        Events.feed('life', 'A Life Dream, not this time: {dream}.', { dream: id });
        Bus.emit('dream', { id, result: 'missed' });
      }
    }
  }

  function canChangeDreams() { ensure(); return !S.goals.dreams.length || S.goals.dreamsSetChapter < S.chapter; }

  function setDreams(ids) {
    ensure();
    const list = (ids || []).filter((id, i, a) => DREAM[id] && a.indexOf(id) === i).slice(0, 3);
    if (list.length !== 3 || !canChangeDreams()) return false;
    S.goals.dreams = list;
    S.goals.dreamsSetChapter = S.chapter;
    checkDreams();
    return true;
  }

  // ── achievements ──

  function had(id) { return S.goals.achievements.indexOf(id) >= 0; }

  function grant(id) {
    if (S.cheated || had(id) || !ACH[id]) return false;
    S.goals.achievements.push(id);
    fact('achieve', { achieve: id });
    Events.feed('life', 'An achievement: {achieve}.', { achieve: id });
    Bus.emit('achievement', { id });
    return true;
  }

  // fx achieve (sim/events.js emits `unlock` itself)
  function achieve(id) {
    ensure();
    const a = ALIAS[id] || id;
    if (a === 'young-pc') youngPcDone();
    return grant(a);
  }

  // given by this module: `unlock` too
  function give(id) { if (grant(id)) Bus.emit('unlock', { kind: 'achieve', id }); }

  function checkAchievements() {
    if (S.cheated) return;
    for (const a of ACHIEVEMENTS) {
      if (a.by || had(a.id)) continue;
      if (a.test ? Events.test(a.test) : a.metric ? (metric(a.metric) || 0) >= a.target : false) give(a.id);
    }
  }

  function youngPcDone() {
    if (S.flags.youngPc) return;
    S.flags.youngPc = true;
    const R = S.goals.records;
    R.mentees = (R.mentees || 0) + 1;
    fact('pc', { young: 1, model: mainModel() });
  }

  // ── the counters ──

  // the cards answered since the last read (S.log.cards; the log starts again each year)
  function readCards() {
    const R = S.goals.records, L = S.log;
    if (!R.read || R.read.from !== L.from) R.read = { from: L.from, n: 0 };
    for (let i = R.read.n; i < L.cards.length; i++) {
      const a = L.cards[i];
      const c = a.indexOf(':');
      if (MENTEE_CARDS[a]) R.mentees = (R.mentees || 0) + MENTEE_CARDS[a];
      const card = a.slice(0, c);
      if (card.indexOf('birthday') >= 0 && OWN_BDAY_CARDS.indexOf(card) < 0) {
        R.fb = FRIEND_BDAY_SKIP.indexOf(a.slice(c + 1)) >= 0 ? 0 : (R.fb || 0) + 1;
      }
    }
    R.read.n = L.cards.length;
  }

  function daily() {
    const R = S.goals.records;
    scan();
    readCards();
    // the night that ended
    const plan = Routine.planFor(S.hour / 24 - 1);
    R.nights = plan.sleep >= NIGHT_GOOD_H ? (R.nights || 0) + 1 : 0;
    if (R.nights > (R.nightsBest || 0)) R.nightsBest = R.nights;
    // a green week: every meter high
    let green = true;
    for (const id of METER_IDS) { const v = S.meters[id]; if (v !== null && v !== undefined && v < GREEN_MIN) { green = false; break; } }
    const kb = lowestKid();
    if (kb !== null && kb < GREEN_MIN) green = false;
    R.green = green ? (R.green || 0) + 1 : 0;
    if (R.green >= GREEN_DAYS) { R.greenW = (R.greenW || 0) + 1; R.green = 0; }
    // the lockdowns' lowest Fitness
    const m = ym();
    if (m >= LOCKDOWN[0] && m <= LOCKDOWN[1]) R.lock = Math.round(Math.min(R.lock === undefined ? 100 : R.lock, S.meters.fitness));
    // the young one's PC: a build after they asked
    if (S.flags.youngPcAsked && !S.flags.youngPc) {
      if (R.youngAt === undefined) R.youngAt = S.hour;
      if (S.computer.machines.some((x) => x.built && x.since >= R.youngAt)) { youngPcDone(); give('young-pc'); }
    }
  }

  // sport-months: a month with SPORT_MONTH_H of one sport continues its run (S.body.sports' hoursYear start again on
  // the birthday: yearlog's closeYear carries what the month had so far, see carrySport)
  function sportMonth() {
    const sp = S.goals.records.sp;
    for (const k of Object.keys(S.body.sports)) {
      const hy = S.body.sports[k].hoursYear || 0;
      const h = (sp.carry[k] || 0) + hy - (sp.mark[k] || 0);
      sp.mark[k] = hy;
      sp.carry[k] = 0;
      sp.run[k] = h >= SPORT_MONTH_H ? (sp.run[k] || 0) + 1 : 0;
      if (sp.run[k] > sp.best) sp.best = sp.run[k];
    }
    for (const k of Object.keys(sp.run)) if (!S.body.sports[k]) sp.run[k] = 0;
  }
  function carrySport() {
    const sp = S.goals.records.sp;
    for (const k of Object.keys(S.body.sports)) {
      sp.carry[k] = (sp.carry[k] || 0) + (S.body.sports[k].hoursYear || 0) - (sp.mark[k] || 0);
      sp.mark[k] = 0;
    }
  }

  function counters() {
    const R = S.goals.records, J = S.job;
    const last = S.money.history[S.money.history.length - 1];
    if (last && last.in.salary > 0) R.salaries = (R.salaries || 0) + 1;
    if (livesAbroad()) {
      R.abroad = (R.abroad || 0) + 1;
      const a = S.home.abroad;
      const c = typeof a === 'string' ? a : a && typeof a === 'object' ? String(a.country || a.id || 'abroad') : 'abroad';
      if ((R.lands = R.lands || []).indexOf(c) < 0) R.lands.push(c);
    }
    sportMonth();
    const kb = lowestKid();
    R.k70 = kb !== null && kb >= KEEP_70 ? (R.k70 || 0) + 1 : 0;
    R.f70 = S.meters.friends >= KEEP_70 ? (R.f70 || 0) + 1 : 0;
    if (J) {
      const rk = TITLE_RANK[J.title] || 0;
      if (rk >= (R.rank || 0)) { R.rank = rk; R.top = J.title; }
      if (S.hour >= Cal.parse('2028-01')) R.path = pathStep();
    }
    R.app = appUsers();
    R.km = marathonKm();
    for (const m of S.computer.machines) if (m.built && (R.built = R.built || []).indexOf(m.id) < 0) R.built.push(m.id);
    // the chapter's own: reviews while remote, check-ups by year
    const ch = R.ch;
    for (const rv of S.career.reviews || []) {
      if (rv.h <= ch.rev) continue;
      ch.rev = rv.h;
      if (J && (J.where === 'remote' || J.where === 'hybrid') && (rv.result === 'good' || rv.result === 'great')) ch.remote++;
    }
    const a = Cal.at(S.hour);
    const from = chapterFrom(ch.n);
    if (S.body.checkup && S.body.checkup >= from) {
      const cy = Cal.at(S.body.checkup).y;
      if (ch.checks.indexOf(cy) < 0) ch.checks.push(cy);
    }
    if (a.m === 1 && S.goals.chapter.n === ch.n && Cal.parse((a.y - 1) + '-01') >= from && ch.checks.indexOf(a.y - 1) < 0) ch.miss = 1;
  }

  // ── the photo of the year, the album ──

  const PLACE = { start: 'dorm', graduation: 'lecture', job: 'office', firstJob: 'office', promotion: 'office', talk: 'conference',
    conference: 'conference', marathon: 'park', partner: 'cafe', married: 'party', kid: 'home', kidLeft: 'home', pet: 'home', pc: 'desk',
    app: 'desk', abroad: 'train', fifty: 'party', burnout: 'park', stipend: 'lecture', skill: 'desk', saved: 'home' };
  const DREAM_PLACE = { lead35: 'meeting', marathon: 'park', 'dream-pc': 'desk', talk: 'conference', app: 'desk', abroad: 'train',
    teach: 'lecture', freedom: 'park', 'no-burnout': 'park' };
  const ACT_PLACE = { work: 'office', classes: 'lecture', study: 'desk', side: 'desk', sport: 'park', friends: 'cafe' };

  // who is in the picture: ids of the cast ('partner', 'kid:<id>', 'pet', 'max', 'parents')
  function cast(event) {
    const who = [];
    const home = ['home', 'kid', 'kidLeft', 'married', 'fifty', 'family', 'move', 'pet', 'mortgage', 'chapter', 'dream'].indexOf(event) >= 0;
    if (S.people.partner && (home || event === 'partner')) who.push('partner');
    if (home) for (const k of S.people.kids || []) who.push('kid:' + k.id);
    if (S.people.pet && home) who.push('pet');
    if (['start', 'graduation', 'fifty', 'friends'].indexOf(event) >= 0) who.push('max');
    if (event === 'graduation' || event === 'fifty') who.push('parents');
    return who;
  }

  function photo(kind, o) {
    const a = Cal.at(S.hour);
    let event = o.event || kind, place = o.place || null;
    if (kind === 'dream') place = DREAM_PLACE[o.id] || 'home';
    if (!place) place = PLACE[event] || 'home';
    if (place === 'home') place = S.home.id;
    const ph = { kind, year: a.y, age: age(), event, place, who: o.who || cast(event), home: S.home.id, season: Cal.season(a.m),
      title: S.job ? S.job.title : null, kg: Math.round(S.hero.weightKg), glasses: !!S.hero.glasses };
    if (o.id !== undefined) ph.id = o.id;
    return ph;
  }

  function topActivity() {
    const h = S.log.hours;
    let best = null;
    for (const k of ['family', 'friends', 'sport', 'side', 'study', 'hobby']) if (h[k] && (!best || h[k] > h[best])) best = k;
    return best;
  }

  // the year's photo: its biggest fact, else the free time's favourite activity
  function yearPhoto(facts) {
    let top = null;
    for (const f of facts) if (!top || weight(f) > weight(top)) top = f;
    if (top && weight(top) >= 4) {
      const o = { event: top.k };
      if (top.k === 'dream') o.place = DREAM_PLACE[top.p.dream] || 'home';
      if (top.k === 'achieve' || top.k === 'goal' || top.k === 'chapter') o.event = 'home';
      return photo('year', o);
    }
    const act = topActivity() || 'home';
    return photo('year', { event: act, place: ACT_PLACE[act] || 'home', who: cast(act === 'family' || act === 'hobby' ? 'home' : act) });
  }

  // ── the year's close (sim/yearlog.js) ──

  function weight(f) {
    if (f.k === 'partner' && f.p && f.p.stage === 'dating') return FACT_WEIGHT.partner - 1;
    if (f.k === 'talk' && !(f.p && f.p.first)) return FACT_WEIGHT.talk - 3;
    return FACT_WEIGHT[f.k] || 1;
  }

  // the facts kept: at most YEAR_FACTS_MAX, the lightest dropped first, in time order
  function keepFacts(list) {
    if (list.length <= YEAR_FACTS_MAX) return list.slice();
    const keep = list.map((f, i) => ({ f, i, w: weight(f) })).sort((a, b) => b.w - a.w || a.i - b.i).slice(0, YEAR_FACTS_MAX);
    return keep.sort((a, b) => a.i - b.i).map((x) => x.f);
  }

  // a fact as the log keeps it: [hour, kind, params?] (no params when empty)
  function compactFact(f) { const p = f.p || {}; return Object.keys(p).length ? [f.h, f.k, p] : [f.h, f.k]; }

  // the closed year's summary, merged into the year log's entry; the photo goes into the album
  function yearClose() {
    ensure();
    scan();
    readCards();
    carrySport();
    const R = S.goals.records;
    const facts = keepFacts(S.log.facts || []);
    // lines for a quiet year: a skill that grew, money put aside, the free time's favourite
    const extra = [];
    const prev = R.ys || {};
    let up = null;
    for (const k of SKILL_IDS) { const b = S.skills[k] ? S.skills[k].best || 0 : 0; const d = b - (prev[k] || 0); if (d > 0 && (!up || d > up.d)) up = { k, d }; }
    if (up) extra.push({ h: S.hour, k: 'skill', p: { skill: up.k, n: S.skills[up.k].best } });
    const w = Money.worth();
    if (R.yw !== undefined && w > R.yw) extra.push({ h: S.hour, k: 'saved', p: { n: w - R.yw } });
    const act = topActivity();
    if (act) extra.push({ h: S.hour, k: 'hours', p: { act } });
    const hl = facts.concat(extra).map((f, i) => ({ f, i })).sort((a, b) => weight(b.f) - weight(a.f) || a.i - b.i)
      .slice(0, YEAR_HIGHLIGHTS).map((x) => x.f);
    const skills = {};
    for (const k of SKILL_IDS) if (lvl(k) > 0) skills[k] = lvl(k);
    R.ys = {};
    for (const k of SKILL_IDS) if (S.skills[k] && S.skills[k].best > 0) R.ys[k] = S.skills[k].best;
    R.yw = w;
    refreshWheel();
    const ph = yearPhoto(facts);
    S.goals.album.push(ph);
    let best = null;
    for (const k of SKILL_IDS) if (skills[k] && (!best || skills[k] > skills[best])) best = k;
    const J = S.job, C = S.goals.chapter;
    return {
      facts: facts.map(compactFact), hl: hl.map(compactFact),
      n: { worth: w, worth10: Math.round(w / S.money.priceIndex), cash: S.money.cash, title: J ? J.title : null, company: J ? J.company : null,
        kind: J ? J.kind : null, salary: J ? J.salary || 0 : 0, uni: S.uni.status, home: S.home.id, kg: r1(S.hero.weightKg),
        fit: Math.round(S.meters.fitness), sick: S.body.sickDaysYear || 0, love: S.meters.love === null ? null : Math.round(S.meters.love),
        kids: (S.people.kids || []).map((k) => Math.round(k.bond || 0)), friends: Math.round(S.meters.friends), best,
        burnouts: burnouts(), pc: mainModel() },
      skills, wheel: WHEEL_IDS.map((id) => S.goals.wheel[id]), bal: S.goals.balance, photo: ph,
      dreams: S.goals.dreams.map((id) => { const st = dreamState(id); return [id, st.p, st.done ? 1 : st.missed ? -1 : 0]; }),
      goals: { n: C.n, ids: Object.assign({}, C.ids), res: { career: C.career, health: C.health, life: C.life } }
    };
  }

  // ── the texts of facts (English keys; ui/ translates them) ──

  function factText(f) {
    const F = Array.isArray(f) ? { h: f[0], k: f[1], p: f[2] || {} } : f;
    const p = F.p || {};
    switch (F.k) {
      case 'start': return { t: 'You started computer science at university and moved into the dorm with Max.', p: {} };
      case 'stipend': return { t: 'Good grades brought you the stipend.', p: {} };
      case 'graduation':
        if (p.degree === 'master') return { t: "You finished a master's degree.", p: {} };
        return { t: p.honours ? 'You graduated with honours.' : 'You graduated from the university.', p: {} };
      case 'firstJob': return { t: 'Your first real job: {title} at {company}.', p: { title: p.title, company: p.company } };
      case 'job': return { t: 'A new job: {title} at {company}.', p: { title: p.title, company: p.company } };
      case 'promotion': return { t: 'You became {title}.', p: { title: p.title } };
      case 'jobLost': return { t: 'You lost your job, and found your way back.', p: {} };
      case 'move': return { t: p.owned ? 'You moved into a home of your own: {home}.' : 'You moved to a new home: {home}.', p: { home: p.home } };
      case 'partner':
        if (p.stage === 'dating') return { t: 'You met {name}.', p: { name: p.name } };
        if (p.stage === 'engaged') return { t: 'You and {name} got engaged.', p: { name: p.name } };
        return { t: 'You and {name} moved in together.', p: { name: p.name } };
      case 'married': return { t: 'You and {name} got married.', p: { name: p.name } };
      case 'kid': return { t: '{name} was born.', p: { name: p.name } };
      case 'kidLeft': return { t: '{name} grew up and left home: {uni}, {field}.', p: { name: p.name, uni: p.uni, field: p.field } };
      case 'pet': return { t: p.pet === 'dog' ? 'A dog joined the family.' : 'A cat joined the family.', p: {} };
      case 'pc':
        if (p.young) return { t: 'You built a first PC together with a young one.', p: {} };
        return { t: p.first ? 'You built your first PC with your own hands.' : 'You built a new PC.', p: {} };
      case 'burnout': return { t: 'You burned out, rested and came back.', p: {} };
      case 'talk': return { t: p.first ? 'You gave your first talk on a stage.' : 'You spoke on a stage again.', p: {} };
      case 'conference': return { t: 'You went to your first conference.', p: {} };
      case 'marathon': return { t: 'You ran a marathon.', p: {} };
      case 'app': return { t: 'Your own app went live.', p: {} };
      case 'abroad': return { t: 'You moved abroad.', p: {} };
      case 'mortgage': return { t: 'The home loan was paid off.', p: {} };
      case 'dream': return { t: 'A Life Dream came true: {dream}.', p: { dream: p.dream } };
      case 'goal': return { t: 'A chapter goal reached: {goal}.', p: { goal: p.goal } };
      case 'chapter': return { t: 'All three goals of the chapter reached.', p: {} };
      case 'achieve': return { t: 'An achievement: {achieve}.', p: { achieve: p.achieve } };
      case 'fifty': return { t: 'You turned 50, with everyone you love around you.', p: {} };
      case 'skill': return { t: 'Your {skill} grew to {n}.', p: { skill: p.skill, n: p.n } };
      case 'saved': return { t: 'You put {n} aside.', p: { n: p.n } };
      case 'hours': return { t: 'Most of your free hours went to {act}.', p: { act: p.act } };
      default: return { t: 'A year like any other.', p: {} };
    }
  }

  // ── the life's title ──

  const STYLE_WORD = { balanced: 'Balanced', workaholic: 'Workaholic', family: 'Family', social: 'Sociable', sporty: 'Sporty',
    curious: 'Curious', thrifty: 'Thrifty', calm: 'Calm', cozy: 'Homely' };
  const NOUN_WORD = { architect: 'Architect', cto: 'CTO', lead: 'Team Lead', founder: 'Founder', teacher: 'Teacher',
    engineer: 'Engineer', hacker: 'Hacker' };
  const SECTOR_STYLE = { career: 'workaholic', money: 'thrifty', health: 'sporty', mind: 'calm', love: 'family',
    friends: 'social', growth: 'curious', home: 'cozy' };
  const TITLE_NOUN = { cto: 'cto', head: 'cto', architect: 'architect', staff: 'architect', lead: 'lead', manager: 'lead',
    founder: 'founder', teacher: 'teacher', senior: 'engineer', middle: 'engineer', freelancer: 'engineer' };

  // pure: { wheel: { id } | [8], title: a TITLES id | null, kids: n, partner: stage | null, workH: hours of work a year }
  // → { style, noun, t }: Balanced (round and full), Workaholic (the hours), else the sector most above a typical life's
  function lifeTitle(o) {
    const w = Array.isArray(o.wheel) ? o.wheel : WHEEL_IDS.map((id) => o.wheel[id] || 0);
    const at = (id) => w[WHEEL_IDS.indexOf(id)];
    const s = spread(w);
    let style;
    if (s.cv <= TITLE_BALANCED.cv && Math.min(...w) >= TITLE_BALANCED.min) style = 'balanced';
    else if ((o.workH || 0) >= TITLE_WORKAHOLIC_H || ((o.workH || 0) >= TITLE_WORKAHOLIC_H * 0.9 &&
      at('career') - (at('love') + at('friends') + at('mind')) / 3 >= TITLE_WORKAHOLIC_GAP)) style = 'workaholic';
    else {
      let top = null;
      for (const id of Object.keys(TITLE_REF)) if (!top || at(id) - TITLE_REF[id] > at(top) - TITLE_REF[top]) top = id;
      style = SECTOR_STYLE[top];
      if (style === 'cozy' && (o.kids || o.partner)) style = 'family';
    }
    const noun = TITLE_NOUN[o.title] || 'hacker';
    return { style, noun, t: 'The ' + STYLE_WORD[style] + ' ' + NOUN_WORD[noun] };
  }

  // the life now: the wheels of the adult years (the year log) and the wheel now, averaged; the noun from the top title
  function title() {
    ensure();
    const sum = WHEEL_IDS.map(() => 0);
    let n = 0, work = 0, wy = 0;
    for (const y of has(YearLog, 'past') ? YearLog.past() : []) {
      if (!Array.isArray(y.wheel) || (y.turned || 0) < TITLE_ADULT_AGE) continue;
      y.wheel.forEach((x, i) => { sum[i] += x || 0; });
      n++;
      if (y.hours && y.hours.work > 0) { work += y.hours.work; wy++; }
    }
    const now = wheel();
    WHEEL_IDS.forEach((id, i) => { sum[i] += now[id]; });
    n++;
    const avg = sum.map((x) => r1(x / n));
    const R = S.goals.records;
    const cur = S.job ? S.job.title : null;
    const top = R.top && (TITLE_RANK[R.top] || 0) > (TITLE_RANK[cur] || 0) ? R.top : cur || R.top || null;
    const p = S.people.partner;
    return Object.assign(lifeTitle({ wheel: avg, title: top, kids: (S.people.kids || []).length, partner: p ? p.stage : null, workH: wy ? Math.round(work / wy) : 0 }), { wheel: avg, workH: wy ? Math.round(work / wy) : 0 });
  }

  // ── the birthday report ──
  // { age, year: the closed year's log entry | null, prev: the year before | null, wheel: [8], wheelPrev: [8] | null,
  //   balance, balancePrev, dreams: [dreamState], goals: chapterGoals(), lines: { worth, worthD, title, company, salary,
  //   best: skill id, kgD, fitness, sick, love, kids: the lowest bond | null, friends }, hl: [{ t, p }] (factText) }
  function report() {
    ensure();
    const past = has(YearLog, 'past') ? YearLog.past() : [];
    const year = past[past.length - 1] || null, prev = past[past.length - 2] || null;
    const n = year && year.n ? year.n : {}, pn = prev && prev.n ? prev.n : null;
    return {
      age: age(), year, prev, wheel: year && year.wheel ? year.wheel : WHEEL_IDS.map((id) => S.goals.wheel[id]),
      wheelPrev: prev && prev.wheel ? prev.wheel : null,
      balance: year && typeof year.bal === 'number' ? year.bal : S.goals.balance, balancePrev: prev && typeof prev.bal === 'number' ? prev.bal : null,
      dreams: dreams(), goals: chapterGoals(),
      lines: { worth: n.worth, worthD: pn ? n.worth - pn.worth : null, title: n.title, company: n.company, salary: n.salary, best: n.best,
        kgD: pn ? r1(n.kg - pn.kg) : null, fitness: n.fit, sick: n.sick, love: n.love,
        kids: n.kids && n.kids.length ? Math.min(...n.kids) : null, friends: n.friends },
      hl: (year && year.hl ? year.hl : []).map(factText)
    };
  }

  // ── the clock's calls ──

  function hour() {
    ensure();
    if (S.goals.chapter.n !== S.chapter) chapterTurn();
    if (S.chapter === 1 && S.uni.phase === 'session') {
      const R = S.goals.records, r = Math.round(S.meters.rest);
      if (R.restMin === undefined || r < R.restMin) R.restMin = r;
    }
    if (S.hour % 24 === 0) daily();
  }

  function month() {
    ensure();
    chapterTurn();
    counters();
    refreshWheel();
    checkGoals(false);
    checkDreams();
    checkAchievements();
  }

  function birthday() {
    ensure();
    refreshWheel();
    recheckAlts();
    const end = age() >= STORY_END_AGE;
    if (end && S.goals.records.fit50 === undefined) {
      S.goals.records.fit50 = Math.round(S.meters.fitness);
      fact('fifty', {});
      S.goals.album.push(photo('year', { event: 'fifty' }));
    }
    checkGoals(false);
    checkDreams();
    checkAchievements();
    if (end && S.goals.chapter.n === CHAPTERS[CHAPTERS.length - 1].n) closeChapter();
  }

  return { hour, month, birthday, wheel, wheelOf, digest, balance, metric, dreamState, dreams, chapterGoals, canChangeDreams,
    setDreams, achieve, lifeTitle, title, factText, report, yearClose, scan, ensure, ALIAS };
})();
