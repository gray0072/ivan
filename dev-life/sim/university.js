'use strict';

// Dev Life — sim/university.js: the university as state machines (spec/university.md): the calendar's phases, the
// timetable, attendance, subjects' progress and their skill XP, exam sessions with retakes and debts (never expelled;
// Hard: two debts = repeat the year), grades and the average, the stipend's levels by the session, parents' help,
// student jobs, clubs, the contest, the exchange semester, the internship, the thesis and graduation (with or without
// a job offer), the optional master's, academic leave, dropping out and coming back. Used by sim/clock.js (hour, day,
// month), sim/routine.js (classesH: the timetable), sim/money.js (S.uni.stipend.level, S.uni.parentsHelp),
// sim/events.js (fx subject → addProgress), the 🎓 tab (the getters and the actions below) and the bot. Owner:
// session 2 · track A (university sim). Contract: spec/contracts.md › The state › uni, Bus (exam, stipend, graduation).
//
// The clock's calls:
//   University.hour(act, frac)     per activity of the hour: classes attended, study hours (× uniShare), the student
//                                  job's hours and effects; once an hour: the exams and the defence that are due, the
//                                  exam's eve (examEve cards with { subject }, Bus examNext)
//   University.day()               midnight: the day that ended (progress, attendance, the thesis, the internship, a
//                                  club's evening, the exchange) then the new day (the phase, its changes: a new year,
//                                  a session, its end, the spring, the summer; the exam days' Routine.special session)
//   University.month()             the 1st, after Money opened the month: the student job's pay, the dorm discount,
//                                  the exchange stipend, used books, the lab's paper, internship offers and start, the
//                                  thesis picked for the player
//   University.classesH() → hours  of classes on a weekday now (the Routine's timetable; 0 outside the term)
//   University.addProgress(id, points)   fx subject (a card); '{subject}' (an unresolved card param) → the exam's eve
//                                  subject, else the open subject with the least progress
// The 🎓 tab (reads; texts are the data's names through tr()):
//   University.subjects() → [{ id, progress, attendance, grade, tries, run, session, exam: { at, try } | null }]
//   University.exams() → [{ subject, at, try, kind }] · University.examChance(id) → { p: { 5, 4, 3, 0 }, pass, grade,
//   word: 'likely' | 'maybe' | 'a long shot', mean } · University.stipendNext() → the level after the session at this pace
//   University.jobs() → [{ id, ok, why: null | 'year' | 'avg' | 'needs' | 'student' | 'busy' | 'summer', summer, summerOk, taken }]
//   University.jobPreview(id) → { study, hours } h a week: the 📚 study hours a term job would take from the day plan
//                                  (the plan's own take order), and its work hours a week
//   University.jobHourPay() → kr  the student job's pay an hour after tax now (a day off's money missed, Career.daysOffQuote)
//   University.studyInfo() → { kind: 'back' | 'master', pending: { mode: 'full' | 'evening', at } | null, at (the hour it
//                                  would start), year (the year it goes on with), master, passed (subjects passed), left
//                                  (years), job, classesH, parents (kr a month, full time, 2010 money), social } | null
//                                  the way back to the bachelor's after dropping out, or the master's after it (💼, 📚)
//   University.clubs() → [{ id, ok, joined }] · University.electives() → { open, need, picked, list }
//   University.internship() → { offers: [{ id, company, pay }], taken, perf, result, partTime } | null · University.average()
//   → avg | null · University.phaseAt(hour) → the calendar's phase · University.ensure() (the module's fields)
//   University.nowAt(hour) → { act: 'classes', vignette: 'exam', detail: subject | null } | null   an exam or the
//                                  thesis' defence in that hour (sim/clock.js puts it into S.now: the exam room)
// The actions (each returns true when done, false when not allowed now):
//   sit(id) · postpone(id) · takeJob(id, mode: 'term' | 'summer') · quitJob() · joinClub(id) · leaveClub(id) ·
//   chooseElectives([ids]) · chooseThesis(topic, supervisor) · joinContest() · goExchange() · takeInternship(id) ·
//   takePartTime() · leave() (academic leave) · dropOut() · comeBack('full' | 'evening') (at the next term's start, or
//   now within UNI_BACK_LATE_DAYS of one; full time only without a job) · startMaster('full' | 'part') (1 September;
//   full time only without a job) · cancelStart() (a return or a master's not begun yet)
//
// New fields under S.uni, added by ensure() (spec/contracts.md › The state): exams [{ subject, at, try, kind: 'exam' | 'retake' | 'debt',
// eve }], session (the running session: { id, exams, failed, postponed, restMin, lost }), sessions (past ones, ≤
// UNI_SESSIONS_KEPT), today (the day's accumulators { classes, study, work }), master ({ mode, pending, from }), leave
// ({ until }), paper (the hour of a published student paper), eve ({ subject, hour }), repeat ({ year, until }),
// dropped ({ year, hour }), back ({ mode: 'full' | 'evening', at }: a return to the bachelor's waiting for its term);
// each subject entry gets `run` and `session`; S.uni.job is { id, mode: 'term' | 'summer' |
// 'intern' | 'parttime', hours, since, worked }. New Bus event `examNext` { subject, at, try } (the eve of an exam, for
// the exam card's sit / postpone). New flags: contestFinal (the year the team went to the final), internshipOffer
// (the company that offers a job at graduation), helpdeskRef (worked at the help desk: the internship's reference),
// companyLaptop (the part-time junior job's laptop), abroadSemester.

const University = (() => {
  const ENROLLED = ['studying', 'evening', 'master'];
  const SUB = UNI.subjects;
  const JOB = {}, CLUB = {}, INTERN = {}, TOPIC = {};
  for (const j of UNI.jobs) JOB[j.id] = j;
  for (const c of UNI.clubs) CLUB[c.id] = c;
  for (const i of UNI.internships) INTERN[i.id] = i;
  for (const t of UNI.thesisTopics) TOPIC[t.id] = t;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const r2 = (x) => Math.round(x * 100) / 100;
  const pad = (n) => (n < 10 ? '0' : '') + n;
  let handled = -1, handledS = null;         // the hour (and the life) whose once-an-hour work ran (derived: never saved)

  const u = () => S.uni;
  const enrolled = () => ENROLLED.indexOf(S.uni.status) >= 0;
  const partTime = () => S.uni.status === 'evening' || S.uni.status === 'master';
  const isMaster = () => !!(S.uni.master && !S.uni.master.pending && S.uni.year >= 5);
  const lastYear = () => (isMaster() ? 6 : 4);
  const yearDef = () => UNI.years[S.uni.year] || UNI.years[1];
  const diff = () => DIFFICULTY[S.difficulty] || DIFFICULTY.medium;
  const dayOf = (hour) => Math.floor(hour / 24);

  function ensure() {
    const U = S.uni;
    if (!Array.isArray(U.exams)) U.exams = [];
    if (!U.today || typeof U.today !== 'object') U.today = { classes: 0, study: 0, work: 0 };
    if (!Array.isArray(U.sessions)) U.sessions = [];
    for (const k of ['session', 'master', 'leave', 'paper', 'eve', 'repeat', 'dropped', 'back']) if (U[k] === undefined) U[k] = null;
    for (const s of U.subjects) {
      if (s.run && s.session) continue;
      const d = SUB[s.id];
      s.run = d ? d.term : 'year';
      s.session = d ? d.session : 'jun';
    }
  }

  // ── the calendar ──

  function phaseAt(hour) {
    const a = Cal.at(hour);
    const md = pad(a.m) + '-' + pad(a.d);
    for (const c of UNI.calendar) {
      const inside = c.from <= c.to ? md >= c.from && md <= c.to : md >= c.from || md <= c.to;
      if (inside) return c;
    }
    return { phase: 'summer', term: S.uni.term, from: '06-26', to: '08-31' };
  }

  // the first hour after the phase that holds `hour` ends
  function phaseEnd(hour) {
    const c = phaseAt(hour);
    let d = dayOf(hour);
    for (let i = 0; i < 400 && phaseAt(d * 24) === c; i++) d++;
    return d * 24;
  }

  // does a subject run (have classes, lose preparation) in the current term?
  function runsNow(s) {
    const U = S.uni;
    if (s.grade !== null || s.run === 'debt') return false;
    if (U.term === 'autumn') return s.run === 'autumn' || s.run === 'year';
    return s.run === 'year' || s.run === 'spring';
  }

  function classesH() {
    ensure();
    const U = S.uni;
    if (U.status !== 'studying' || U.phase !== 'term') return 0;
    if (U.exchange && U.exchange.status === 'abroad') return yearDef().classesH;
    if (thesisOpen()) return yearDef().classesH;     // the thesis' seminars
    for (const s of U.subjects) if (runsNow(s)) return yearDef().classesH;
    return 0;
  }

  // the last year's thesis is being written (its seminars are the classes of the thesis semester)
  function thesisOpen() {
    const U = S.uni;
    return !!yearDef().thesis && U.year === lastYear() && !(U.thesis && U.thesis.grade) && Cal.at(S.hour).m !== 9;
  }

  // ── subjects ──

  function entry(id, run, session) {
    const d = SUB[id];
    return { id, progress: 0, attendance: 100, grade: null, tries: 0, run: run || (d ? d.term : 'year'), session: session || (d ? d.session : 'jun') };
  }
  const find = (id) => S.uni.subjects.find((s) => s.id === id) || null;
  const passed = (id) => S.uni.grades.some((g) => g.id === id && g.grade > 0);

  function xpFor(id, points) {
    if (!(points > 0)) return;
    const d = SUB[id];
    if (!d) return;
    for (const k of Object.keys(d.skills)) Skills.addXp(k, points * UNI_XP_PER_POINT * d.skills[k]);
  }

  function addProgress(id, points) {
    ensure();
    const U = S.uni;
    let s = find(id);
    if (!s && typeof id === 'string' && id.charAt(0) === '{') {
      // a '{subject}' left unresolved (a card offered without the param): the eve's subject, else the weakest
      if (U.eve && S.hour - U.eve.hour <= 24) s = find(U.eve.subject);
      if (!s) for (const x of U.subjects) if (x.grade === null && (!s || x.progress < s.progress)) s = x;
    }
    if (!s || s.grade !== null || typeof points !== 'number' || !isFinite(points)) return 0;
    const before = s.progress;
    s.progress = r2(clamp(s.progress + points, 0, 100));
    xpFor(s.id, s.progress - before);
    return s.progress - before;
  }

  function average() {
    const g = S.uni.grades.filter((x) => x.grade > 0);
    if (!g.length) return null;
    let n = 0;
    for (const x of g) n += x.grade;
    return Math.round(n / g.length * 100) / 100;
  }

  // the electives picked for the player: the ones whose skill the hero is best at, a skill in focus a little more (the
  // list's order on a tie)
  function autoElectives(n) {
    const U = S.uni;
    const left = UNI.electives.filter((id) => U.electives.indexOf(id) < 0);
    const score = (id) => { const d = SUB[id]; let v = 0; for (const k of Object.keys(d.skills)) v += (S.skills[k] ? S.skills[k].lvl : 0) * d.skills[k]; return v; };
    const focus = Skills.focus();
    const bonus = (id) => focus.some((k) => SUB[id].skills[k]) ? 0.5 : 0;   // an elective of a skill in focus
    left.sort((a, b) => (score(b) + bonus(b)) - (score(a) + bonus(a)) || UNI.electives.indexOf(a) - UNI.electives.indexOf(b));
    return left.slice(0, n);
  }

  function addElectives(ids) {
    const U = S.uni;
    const run = yearDef().electiveRun || 'year';
    const session = run === 'autumn' ? 'jan' : 'jun';
    for (const id of ids) {
      if (U.electives.indexOf(id) < 0) U.electives.push(id);
      if (!find(id)) U.subjects.push(entry(id, run, session));
    }
  }

  // ── the year, the terms ──

  function parentsHelp() {
    const base = PARENTS_HELP[S.uni.background] || 0;
    const years = Cal.at(S.hour).y - Cal.at(S.difficultyLog[0].from).y;
    return Math.max(0, base - PARENTS_HELP_DROP * years);
  }

  function setStipend(level, until) {
    const U = S.uni;
    if (level === 'none' && U.background === 'none' && U.status === 'studying') level = 'social';
    U.stipend.until = until || null;
    if (U.stipend.level === level) return;
    U.stipend.level = level;
    Bus.emit('stipend', { level });
    const t = { none: 'No stipend this semester', social: 'The social stipend this semester', base: 'The base stipend this semester',
      increased: 'The increased stipend this semester: all Excellent!', named: 'A named stipend for a year!' }[level];
    if (t) Events.feed('uni', t, {});
  }

  function newYear() {
    const U = S.uni;
    if (U.master && U.master.pending) { beginMaster(); return; }
    if (!enrolled()) return;
    endInternship();
    if (U.job && U.job.mode === 'summer') quitJob(true);
    if (U.repeat && S.hour >= U.repeat.until) U.repeat = null;
    // every subject not passed by now is carried on as a debt
    for (const s of U.subjects) if (s.grade === null && !s.thesis) { s.run = 'debt'; if (U.debts.indexOf(s.id) < 0) U.debts.push(s.id); }
    if (U.year < lastYear()) {
      if (S.difficulty === 'hard' && U.debts.length >= UNI_HARD_REPEAT_DEBTS) { repeatYear(); return; }
      U.year++;
      startYear();
      Events.feed('uni', 'A new study year: year {n}', { n: U.year });
    } else {
      // the last year is over and the diploma waits for its debts or the thesis: no classes, the retakes go on
      Events.feed('uni', 'The diploma waits: {n} subjects to pass', { n: U.debts.length + (U.thesis && !U.thesis.grade ? 1 : 0) });
    }
    if (U.status === 'studying') U.parentsHelp = isMaster() ? 0 : parentsHelp();
    Routine.fix();
  }

  function beginMaster() {
    const U = S.uni;
    U.master.pending = false;
    // full time is for a hero without a job: a job taken since makes it the evening master's
    if (U.master.mode !== 'part' && S.job) { U.master.mode = 'part'; Events.feed('uni', "You have a job: the master's degree is in the evenings", {}); }
    U.status = U.master.mode === 'part' ? 'master' : 'studying';
    U.year = 5;
    U.subjects = [];
    U.thesis = null;
    U.parentsHelp = 0;
    setStipend('none');
    startYear();
    Events.feed('uni', "The master's degree begins", {});
    Routine.fix();
  }

  function startYear() {
    const U = S.uni;
    const y = yearDef();
    for (const id of y.subjects) if (!passed(id) && !find(id)) U.subjects.push(entry(id));
    if (y.electives) {
      const mine = U.subjects.filter((s) => SUB[s.id] && SUB[s.id].elective && s.run !== 'debt').length;
      if (mine < y.electives) addElectives(autoElectives(y.electives - mine));
    }
    if (y.thesis && U.year === 6) U.thesis = null;
  }

  // Hard: two debts on 1 September — the year once more, its debts as regular subjects again, no stipend that year
  function repeatYear() {
    const U = S.uni;
    for (const s of U.subjects) {
      if (s.run !== 'debt') continue;
      const d = SUB[s.id];
      s.run = d && !d.elective ? d.term : (yearDef().electiveRun || 'year');
      s.session = s.run === 'autumn' ? 'jan' : 'jun';
      s.progress = 0;
      s.attendance = 100;
    }
    U.debts = [];
    U.repeat = { year: U.year, until: Cal.hourOf(Cal.at(S.hour).y + 1, 9, 1, 0) };
    setStipend('none');
    Events.feed('uni', 'You repeat year {n}: two academic debts', { n: U.year });
    if (U.status === 'studying') U.parentsHelp = parentsHelp();
    Routine.fix();
  }

  function springStart() {
    const U = S.uni;
    if (!enrolled()) return;
    if (!U.repeat) for (const id of yearDef().spring || []) if (!passed(id) && !find(id)) U.subjects.push(entry(id));
    if (U.exchange && U.exchange.status === 'planned') {
      U.exchange.status = 'abroad';
      S.flags.abroadSemester = true;
      Events.feed('uni', 'The exchange semester abroad begins', {});
    }
  }

  function summerStart() {
    const U = S.uni;
    if (U.exchange && U.exchange.status === 'abroad') { U.exchange.status = 'done'; Events.feed('uni', 'The exchange semester is over', {}); }
    refreshJob();
  }

  // ── exams ──

  function scheduled(id) { return S.uni.exams.some((e) => e.subject === id); }

  function addExam(id, at, tryN, kind) {
    S.uni.exams.push({ subject: id, at, try: tryN, kind, eve: false });
    S.uni.exams.sort((a, b) => a.at - b.at);
  }

  function sessionStart(term) {
    const U = S.uni;
    if (!enrolled()) return;
    const sid = Cal.ym(S.hour);
    U.session = { id: sid, exams: 0, failed: 0, postponed: 0, restMin: Math.round(S.meters.rest), lost: false };
    // every open subject whose run ends here: the first tries in the data's order, then retakes and debts
    const first = [], again = [];
    for (const s of U.subjects) {
      if (s.grade !== null || scheduled(s.id)) continue;
      if (term === 'autumn' && s.session === 'jun' && s.run !== 'debt') continue;
      (s.tries === 0 ? first : again).push(s);
    }
    const list = first.concat(again);
    const days = Math.max(1, Math.round((phaseEnd(S.hour) - S.hour) / 24));
    const gap = Math.max(1, Math.min(UNI_EXAM_GAP_DAYS, Math.floor((days - UNI_EXAM_FIRST_DAY - 1) / Math.max(1, list.length))));
    const d0 = dayOf(S.hour) + UNI_EXAM_FIRST_DAY;
    list.forEach((s, i) => addExam(s.id, (d0 + i * gap) * 24 + UNI_EXAM_HOUR, s.tries + 1, s.tries === 0 ? 'exam' : s.run === 'debt' ? 'debt' : 'retake'));
    U.session.exams = list.length;
    // the thesis year's June: the defence
    if (term === 'spring' && yearDef().thesis && U.year === lastYear()) {
      if (!U.thesis) autoThesis();
      if (U.thesis && !U.thesis.grade && !U.thesis.at) {
        const y = Cal.at(S.hour).y, md = UNI_THESIS.defence.split('-');
        U.thesis.at = Cal.hourOf(y, +md[0], +md[1], UNI_EXAM_HOUR);
      }
    }
    Events.feed('uni', 'The exam session begins: {n} exams', { n: list.length });
    Events.hook('session');
  }

  function sessionEnd() {
    const U = S.uni;
    const rec = U.session;
    if (!rec) return;
    U.session = null;
    U.sessions.push({ id: rec.id, exams: rec.exams, failed: rec.failed, postponed: rec.postponed, restMin: rec.restMin, lost: rec.lost });
    while (U.sessions.length > UNI_SESSIONS_KEPT) U.sessions.shift();
    if (enrolled()) decideStipend(rec);
    // the passed subjects leave the semester's list (their grades stay in S.uni.grades)
    U.subjects = U.subjects.filter((s) => s.grade === null);
  }

  // the stipend for the semester after a session (spec/university.md › Money)
  function decideStipend(rec) {
    const U = S.uni;
    if (U.status !== 'studying') { setStipend('none'); return; }
    if (U.stipend.level === 'named' && U.stipend.until && S.hour < U.stipend.until) return;
    if (U.repeat && S.hour < U.repeat.until) { setStipend('none'); return; }
    const avg = average();
    const open = U.subjects.some((s) => s.grade === null && (s.tries > 0 || s.run === 'debt'));
    if (rec.lost || U.debts.length || open) { setStipend('none'); return; }
    if (avg !== null && avg >= UNI_NAMED.avg && namedReason()) {
      const a = Cal.at(S.hour);
      setStipend('named', Cal.hourOf(a.y + Math.floor((a.m - 1 + UNI_NAMED.months) / 12), (a.m - 1 + UNI_NAMED.months) % 12 + 1, 1, 0));
      return;
    }
    const mine = U.grades.filter((g) => g.term === rec.id && g.try === 1);
    if (mine.length && mine.every((g) => g.grade === 5)) setStipend('increased');
    else setStipend('base');
  }

  function namedReason() {
    const U = S.uni, yearH = 24 * 366;
    if (U.contest && U.contest.result === 'win' && S.hour - U.contest.hour <= yearH) return true;
    if (U.paper !== null && S.hour - U.paper <= yearH) return true;
    return !!(U.internship && U.internship.taken === 'research' && U.internship.result === 'good');
  }

  function notAdmitted(s, tryN) {
    const d = SUB[s.id];
    return tryN === 1 && !!d && d.hardness >= UNI_ADMIT.hardness && s.attendance < UNI_ADMIT.attendance;
  }

  function examMean(s, tryN) {
    const d = SUB[s.id];
    const hard = d ? d.hardness : 0.5;
    const m = S.meters;
    return s.progress - hard * UNI_EXAM.hard + (m.rest - UNI_EXAM.base) * UNI_EXAM.rest + (m.calm - UNI_EXAM.base) * UNI_EXAM.calm -
      S.body.sleepDebt * UNI_EXAM.debt + (diff().examBonus || 0) + Math.min(UNI_EXAM.retakeMax, UNI_EXAM.retake * Math.max(0, tryN - 1));
  }

  function gradeOf(score, table) {
    for (const g of table) if (score >= g[0]) return g[1];
    return 0;
  }

  // the normal distribution's CDF (Abramowitz–Stegun 7.1.26): the exam card's chances, no randomness
  function cdf(z) {
    const t = 1 / (1 + 0.3275911 * Math.abs(z) / Math.SQRT2);
    const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-z * z / 2);
    return z >= 0 ? (1 + y) / 2 : (1 - y) / 2;
  }

  function chanceWord(p) { return p >= 0.7 ? 'likely' : p >= 0.35 ? 'maybe' : 'a long shot'; }

  function examChance(id) {
    ensure();
    const s = find(id);
    if (!s || s.grade !== null) return null;
    const e = S.uni.exams.find((x) => x.subject === id);
    const tryN = e ? e.try : s.tries + 1;
    const p = { 5: 0, 4: 0, 3: 0, 0: 0 };
    if (notAdmitted(s, tryN)) p[0] = 1;
    else {
      const mean = examMean(s, tryN);
      let above = 0;
      for (const g of UNI_EXAM.grades) {
        const q = 1 - cdf((g[0] - mean) / UNI_EXAM.sd);
        p[g[1]] = Math.max(0, q - above);
        above = q;
      }
      p[0] = Math.max(0, 1 - above);
    }
    let best = 0;
    for (const g of [5, 4, 3, 0]) if (p[g] > p[best]) best = g;
    for (const g of [5, 4, 3, 0]) p[g] = Math.round(p[g] * 1000) / 1000;
    return { p, pass: Math.round((1 - p[0]) * 1000) / 1000, grade: best, word: chanceWord(p[best]), mean: Math.round(examMean(s, tryN) * 10) / 10 };
  }

  function sitExam(e) {
    const U = S.uni;
    const i = U.exams.indexOf(e);
    if (i >= 0) U.exams.splice(i, 1);
    const s = find(e.subject);
    if (!s || s.grade !== null) return null;
    let grade;
    if (notAdmitted(s, e.try)) {
      grade = 0;
      Events.feed('uni', 'Not admitted to the exam: {subject} (too many classes missed)', { subject: s.id });
    } else {
      grade = gradeOf(examMean(s, e.try) + Rng.normal(0, UNI_EXAM.sd), UNI_EXAM.grades);
    }
    s.tries = e.try;
    U.grades.push({ id: s.id, grade, term: U.session ? U.session.id : Cal.ym(S.hour), try: e.try });
    Bus.emit('exam', { subject: s.id, grade, try: e.try });
    const rec = U.session;
    if (rec) rec.restMin = Math.min(rec.restMin, Math.round(S.meters.rest));
    if (grade > 0) {
      s.grade = grade;
      const di = U.debts.indexOf(s.id);
      if (di >= 0) U.debts.splice(di, 1);
      U.avg = average();
      if (SUB[s.id] && SUB[s.id].project) S.career.portfolio.push({ kind: 'project', id: s.id, hour: S.hour });
      Events.feed('uni', e.try === 1 ? 'Exam passed: {subject}, grade {grade}' : 'Retake passed: {subject}, grade {grade}', { subject: s.id, grade });
      checkGraduation();
      return grade;
    }
    if (rec && e.kind === 'exam') { rec.failed++; rec.lost = true; }
    if (e.try === 1) {
      addExam(s.id, dayOf(S.hour) * 24 + UNI_RETAKE_DAYS * 24 + UNI_EXAM_HOUR, 2, 'retake');
      Events.feed('uni', 'Exam not passed: {subject}. A retake in two weeks', { subject: s.id });
    } else if (e.try === 2) {
      Events.feed('uni', 'Retake not passed: {subject}. One more try in the next session', { subject: s.id });
    } else {
      if (U.debts.indexOf(s.id) < 0) U.debts.push(s.id);
      s.run = 'debt';
      Events.feed('uni', '{subject} is an academic debt now: it waits for the next session', { subject: s.id });
    }
    return 0;
  }

  // ── the thesis and graduation ──

  function autoThesis() {
    let best = UNI.thesisTopics[0];
    for (const t of UNI.thesisTopics) if ((S.skills[t.skill] ? S.skills[t.skill].lvl : 0) > (S.skills[best.skill] ? S.skills[best.skill].lvl : 0)) best = t;
    S.uni.thesis = { topic: best.id, supervisor: 'relaxed', progress: 0, grade: null, tries: 0, at: null };
    Events.feed('uni', 'The thesis topic is chosen for you: you can change it in the 🎓 tab', {});
  }

  function defend() {
    const U = S.uni, T = U.thesis;
    T.at = null;
    const sup = T.supervisor === 'strict' ? 2 : 0;
    const score = T.progress + (S.skills.comm ? S.skills.comm.lvl : 0) * UNI_THESIS.comm + sup + UNI_THESIS.retry * T.tries + Rng.normal(0, UNI_THESIS.sd);
    const grade = gradeOf(score, UNI_THESIS.grades);
    T.tries++;
    if (!grade) {
      T.at = (dayOf(S.hour) + UNI_THESIS.retryDays) * 24 + UNI_EXAM_HOUR;
      Events.feed('uni', 'The thesis is not ready yet: the defence moves to later', {});
      return 0;
    }
    T.grade = grade;
    S.career.portfolio.push({ kind: 'thesis', id: T.topic, hour: S.hour });
    Events.feed('uni', 'The thesis defence: grade {grade}', { grade });
    checkGraduation();
    return grade;
  }

  function checkGraduation() {
    const U = S.uni;
    if (!enrolled() || U.year !== lastYear()) return false;
    if (!U.thesis || !U.thesis.grade) return false;
    if (U.debts.length || U.subjects.some((s) => s.grade === null)) return false;
    graduate();
    return true;
  }

  function graduate() {
    const U = S.uni;
    const master = isMaster();
    const avg = average();
    const honours = avg !== null && avg >= UNI_HONOURS_AVG && U.thesis.grade === 5;
    const it = U.internship;
    const offer = !master && it && it.result === 'good' && it.taken && INTERN[it.taken] && INTERN[it.taken].company ? INTERN[it.taken].company : null;
    const y = Cal.at(S.hour).y;
    U.diploma = master ? Object.assign({}, U.diploma || {}, { year: y, avg, honours, degree: 'master', bachelor: U.diploma ? U.diploma.year : null })
      : { year: y, avg, honours, offer };
    if (offer) S.flags.internshipOffer = offer;
    if (U.job) quitJob(true);
    U.exams = [];
    U.subjects = [];
    U.parentsHelp = 0;
    U.stipend.level = 'none';
    U.stipend.until = null;
    Bus.emit('stipend', { level: 'none' });
    S.career.openToOffers = true;
    Events.feed('uni', honours ? 'Graduation: the diploma with honours!' : 'Graduation: the diploma!', {});
    Bus.emit('graduation', { honours });
    Events.hook('graduation');            // the cards see the degree they finished (uni.degree is still the old one)
    U.status = 'graduated';
    if (master) { U.degree = 'master'; U.master.done = true; }
    Routine.fix();
  }

  // ── the student job ──

  function jobHours(j, mode) {
    if (mode === 'summer' || mode === 'intern') return S.uni.phase === 'summer' || mode === 'intern' ? { weekday: UNI_SUMMER_HOURS, weekend: 0 } : { weekday: 0, weekend: 0 };
    if (mode === 'parttime') return Object.assign({}, UNI_PARTTIME_JOB.hours);
    return Object.assign({}, j.hours);
  }

  function refreshJob() {
    const J = S.uni.job;
    if (!J) return;
    J.hours = jobHours(JOB[J.id], J.mode);
    Routine.fix();
  }

  // the month's pay for the hours worked (also when a job ends)
  function payJob() {
    const J = S.uni.job;
    if (!J || !(J.worked > 0)) return;
    let kr = 0;
    if (J.mode === 'intern') {
      const it = INTERN[S.uni.internship && S.uni.internship.taken];
      if (it && it.pay > 0) kr = Money.net(Money.price(it.pay) * J.worked / UNI_FULLTIME_MONTH_H);
    } else if (J.mode === 'parttime') {
      const week = UNI_PARTTIME_JOB.hours.weekday * 5 + UNI_PARTTIME_JOB.hours.weekend * 2;
      kr = Money.net(Money.price(UNI_PARTTIME_JOB.salary) * J.worked / (week * UNI_JOB_WEEKS));
    } else {
      const j = JOB[J.id];
      if (j) {
        const monthH = j.hoursWeek * UNI_JOB_WEEKS;
        const pay = Array.isArray(j.pay) ? Rng.range(j.pay[0], j.pay[1]) : j.pay;
        kr = Money.price(pay * J.worked / monthH);
      }
    }
    J.worked = 0;
    if (kr > 0) { Money.add('job', kr); Events.feed('money', 'Student job pay +{n}', { n: Math.round(kr) }); }
  }

  // a student job's pay an hour after tax now (a range's middle): what a day off misses (Career.daysOffQuote), as
  // payJob pays the hours worked
  function jobHourPay() {
    const J = S.uni.job;
    if (!J) return 0;
    if (J.mode === 'intern') {
      const it = INTERN[S.uni.internship && S.uni.internship.taken];
      return it && it.pay > 0 ? Money.net(Money.price(it.pay)) / UNI_FULLTIME_MONTH_H : 0;
    }
    if (J.mode === 'parttime') {
      const week = UNI_PARTTIME_JOB.hours.weekday * 5 + UNI_PARTTIME_JOB.hours.weekend * 2;
      return Money.net(Money.price(UNI_PARTTIME_JOB.salary)) / (week * UNI_JOB_WEEKS);
    }
    const j = JOB[J.id];
    if (!j) return 0;
    const pay = Array.isArray(j.pay) ? (j.pay[0] + j.pay[1]) / 2 : j.pay;
    return Money.price(pay) / (j.hoursWeek * UNI_JOB_WEEKS);
  }

  function jobWhy(j, mode) {
    const U = S.uni;
    if (!enrolled()) return 'student';
    if (U.job && (U.job.mode === 'intern' || U.job.mode === 'parttime')) return 'busy';
    if (mode === 'summer' && !j.summer) return 'summer';
    if (U.year < j.fromYear) return 'year';
    if (j.minAvg && (average() || 0) < j.minAvg) return 'avg';
    if (j.needs && j.needs.length && !Events.test(j.needs)) return 'needs';
    return null;
  }

  function takeJob(id, mode) {
    ensure();
    const j = JOB[id];
    const m = mode === 'summer' ? 'summer' : 'term';
    if (!j || jobWhy(j, m)) return false;
    if (S.uni.job) quitJob(true);
    S.uni.job = { id, mode: m, hours: jobHours(j, m), since: S.hour, worked: 0 };
    Routine.fix();
    Events.feed('uni', m === 'summer' ? 'You took a summer job' : 'You started a student job', {});
    return true;
  }

  function quitJob(quiet) {
    ensure();
    if (!S.uni.job) return false;
    payJob();
    S.uni.job = null;
    Routine.fix();
    if (!quiet) Events.feed('uni', 'You left the student job', {});
    return true;
  }

  function workHour(frac) {
    const J = S.uni.job;
    J.worked = r2(J.worked + frac);
    S.uni.today.work += frac;
    let gives = null, xp = null;
    if (J.mode === 'intern') xp = UNI_INTERN.xpH;
    else if (J.mode === 'parttime') xp = UNI_PARTTIME_JOB.xpH;
    else if (JOB[J.id]) { gives = JOB[J.id].gives; xp = gives.xp; }
    if (gives) for (const k of Object.keys(gives)) if (k !== 'xp') Meters.add(k, gives[k] * frac);
    if (xp) for (const k of Object.keys(xp)) Skills.addXp(k, xp[k] * frac);
    const w = JOB[J.id] && JOB[J.id].winter;
    if (w && [11, 12, 1, 2, 3].indexOf(Cal.at(S.hour).m) >= 0) for (const k of Object.keys(w)) Meters.add(k, w[k] * frac);
  }

  // ── the internship ──

  function rollInternship() {
    const U = S.uni;
    let merit = average() || 0;
    if (S.flags.internshipLead) merit += UNI_INTERN.lead;
    if (U.contest && (U.contest.result === 'win' || U.contest.result === 'good')) merit += UNI_INTERN.contest;
    if (S.flags.helpdeskRef) merit += UNI_INTERN.reference;
    merit += UNI_INTERN.project * S.career.portfolio.filter((p) => p.kind === 'project').length;
    const offers = ['research'];
    if (merit >= UNI_INTERN.startup) offers.unshift('startup');
    if (merit >= UNI_INTERN.bigtech) offers.unshift('bigtech');
    U.internship = { offers, taken: null, perf: 0, result: null, partTime: null };
    Events.feed('uni', 'Internship offers: {n}. Compare them in the 🎓 tab', { n: offers.length });
  }

  function startInternship() {
    const U = S.uni;
    if (U.job) quitJob(true);
    U.job = { id: 'intern', mode: 'intern', hours: jobHours(null, 'intern'), since: S.hour, worked: 0 };
    Routine.fix();
    Events.feed('uni', 'The internship begins', {});
  }

  function endInternship() {
    const U = S.uni, it = U.internship;
    if (!it || !it.taken || it.result) return;
    if (U.job && U.job.mode === 'intern') quitJob(true);
    it.result = it.perf >= UNI_INTERN.good ? 'good' : 'ok';
    if (it.result === 'good' && it.taken !== 'research') {
      it.partTime = 'offered';
      Events.feed('uni', 'The internship went well: a part-time job is offered for the last year', {});
    } else if (it.result === 'good') {
      U.paper = S.hour;
      Events.feed('uni', 'The research project went well: a published student paper!', {});
    } else Events.feed('uni', 'The internship is over: a kind reference', {});
  }

  // ── the day ──

  function settleDay() {
    const U = S.uni, t = U.today;
    const day = dayOf(S.hour) - 1;
    const sp = S.routine.special;
    const awayDay = sp && sp.kind !== 'session' && sp.from < S.hour && sp.until > (day * 24);
    const tt = Cal.isWeekend(day) ? 0 : classesH();
    const classDay = tt > 0 && !awayDay;
    const share = classDay ? clamp(t.classes / tt, 0, 1) : 0;
    const focus = S.calc.focus;
    const focusAway = Meters.focus('away');   // the classes: a slow PC and the desk cost Focus at home only
    const spark = UNI_SPARK[0] + UNI_SPARK[1] * S.meters.spark / 100;
    const decayPhase = U.phase === 'term';
    const T = U.thesis && !U.thesis.grade && Cal.at(day * 24).m !== 9 ? U.thesis : null;   // from October
    const open = U.subjects.filter((s) => s.grade === null);
    const dil = Math.min(1, UNI_SUBJECTS_STD / Math.max(1, open.length + (T ? 1 : 0)));
    const studyX = t.study * focus * spark * dil * (partTime() ? UNI_PARTTIME_X : 1);
    // exam preparation: outside the term (and in the term for an exam close by) the next exam's subject takes the study hours
    const near = U.exams.find((e) => (U.phase !== 'term' || e.at - (S.hour - 24) <= UNI_PREP_DAYS * 24) && find(e.subject) && find(e.subject).grade === null);
    const prep = near ? find(near.subject) : null;
    for (const s of open) {
      const runs = runsNow(s) && U.status === 'studying';
      const study = prep ? (s === prep ? studyX / dil * UNI_PREP_FOCUS : 0) : studyX;
      const g = study * UNI_PROGRESS_STUDY_H + (classDay && runs ? UNI_PROGRESS_CLASS_DAY * share * focusAway : 0);
      const dec = decayPhase && runsNow(s) ? s.progress * UNI_PROGRESS_DECAY : 0;
      s.progress = r2(clamp(s.progress + g - dec, 0, 100));
      if (g > 0) xpFor(s.id, g);
      if (classDay && runs) s.attendance = r2(s.attendance + (share * 100 - s.attendance) * UNI_ATTENDANCE_RATE);
    }
    if (T) {
      const sup = UNI_THESIS.supervisor[T.supervisor] || UNI_THESIS.supervisor.relaxed;
      const g = (studyX * UNI_THESIS.studyH + (classDay ? UNI_THESIS.classDay * share * focusAway : 0)) * sup.x;
      T.progress = r2(clamp(T.progress + g, 0, 100));
      const topic = TOPIC[T.topic];
      if (topic && g > 0) Skills.addXp(topic.skill, g * UNI_THESIS.xpPerPoint);
      if (sup.calm) Meters.add('calm', sup.calm);
    }
    const it = U.internship;
    if (it && U.job && U.job.mode === 'intern' && t.work > 0) {
      const sk = (id) => (S.skills[id] ? S.skills[id].lvl : 0);
      it.perf = r2(clamp(it.perf + t.work * UNI_INTERN.perfH * focus * (0.6 + (sk('fund') + sk('web') + sk('backend') + sk('db')) / 20), 0, 100));
    }
    if (U.job && JOB[U.job.id] && JOB[U.job.id].reference && t.work > 0) S.flags.helpdeskRef = true;
    // a club's evening (the term's weeks)
    if (U.phase === 'term' && !awayDay) {
      const dow = Cal.dow(day);
      for (const id of U.clubs) { const c = CLUB[id]; if (c && c.evening === dow) Events.apply(c.gives, { text: c.name }); }
    }
    if (U.exchange && U.exchange.status === 'abroad') {
      for (const k of Object.keys(UNI_EXCHANGE.day)) Meters.add(k, UNI_EXCHANGE.day[k]);
      for (const k of Object.keys(UNI_EXCHANGE.xpDay)) Skills.addXp(k, UNI_EXCHANGE.xpDay[k]);
    }
    if (U.session) U.session.restMin = Math.min(U.session.restMin, Math.round(S.meters.rest));
  }

  function day() {
    ensure();
    const U = S.uni;
    if (enrolled()) settleDay();
    U.today = { classes: 0, study: 0, work: 0 };
    if (U.status === 'leave' && U.leave && S.hour >= U.leave.until) {
      U.status = 'studying';
      U.leave = null;
      U.parentsHelp = parentsHelp();
      Events.feed('uni', 'Back at the university after the leave', {});
    }
    const c = phaseAt(S.hour);
    if (c.phase !== U.phase || c.term !== U.term) {
      const was = U.phase;
      U.phase = c.phase;
      U.term = c.term;
      if (c.phase === 'term' && c.term === 'autumn') newYear();
      else if (c.phase === 'term' && c.term === 'spring') springStart();
      else if (c.phase === 'session') sessionStart(c.term);
      else if (was === 'session' || c.phase === 'summer') { if (was === 'session') sessionEnd(); if (c.phase === 'summer') summerStart(); }
      refreshJob();
    }
    if (U.back && U.status === 'dropped' && S.hour >= U.back.at) rejoin();
    if (!enrolled()) return;
    const a = Cal.at(S.hour);
    // the exam days and their eves: the session's routine (Easy: retakes in the holidays leave the holidays alone)
    const today = dayOf(S.hour);
    const soon = U.exams.some((e) => {
      const d = dayOf(e.at);
      if (d !== today && d !== today + 1) return false;
      return !(S.difficulty === 'easy' && U.phase !== 'session');
    }) || (U.thesis && U.thesis.at && (dayOf(U.thesis.at) === today || dayOf(U.thesis.at) === today + 1));
    if (soon && (!S.routine.special || S.routine.special.kind === 'session')) Routine.special('session', 1);
    // the contest's round
    if (a.m === UNI_CONTEST.month && a.dow === 5 && a.d > (UNI_CONTEST.sat - 1) * 7 && a.d <= UNI_CONTEST.sat * 7) contestRound();
    // after the last year's June: the open debts each month
    if (a.d === UNI_DEBT_MONTH_DAY && U.year === lastYear() && !U.session && afterLastJune()) {
      let k = 0;
      for (const s of U.subjects) if (s.grade === null && !scheduled(s.id)) addExam(s.id, (today + k++) * 24 + UNI_EXAM_HOUR, s.tries + 1, 'debt');
    }
  }

  // past the June of the last year (the defence's month)
  function afterLastJune() {
    const U = S.uni;
    return !!(U.thesis && (U.thesis.tries > 0 || U.thesis.grade));
  }

  // ── the contest ──

  function contestRound() {
    const U = S.uni;
    const team = S.flags.contestTeam || (U.contest && U.contest.team);
    if (!team) return;
    const fund = S.skills.fund ? S.skills.fund.lvl : 0;
    const score = fund * UNI_CONTEST.fundW + U.year * UNI_CONTEST.yearW + Rng.normal(0, UNI_CONTEST.sd);
    const result = score >= UNI_CONTEST.win ? 'win' : score >= UNI_CONTEST.good ? 'good' : 'weak';
    U.contest = { team: false, year: U.year, result, hour: S.hour };
    S.flags.contestTeam = false;
    Events.apply(UNI_CONTEST.fx[result], { text: 'The programming contest' });
    Events.feed('uni', { win: 'The programming contest: your team won!', good: 'The programming contest: a good result', weak: 'The programming contest: not this time' }[result], {});
    if (result === 'win' && U.year >= 3) {
      S.flags.contestFinal = U.year;
      Events.feed('uni', 'Your team goes to the final abroad!', {});
    }
  }

  // ── the hour and the month ──

  function tick() {
    const U = S.uni;
    if (!enrolled()) return;
    while (U.exams.length && U.exams[0].at <= S.hour) sitExam(U.exams[0]);
    for (const e of U.exams) {
      if (e.eve || e.at - S.hour > UNI_EXAM_EVE_H) continue;
      e.eve = true;
      examEve(e);
    }
    if (U.thesis && U.thesis.at && U.thesis.at <= S.hour && !U.thesis.grade) defend();
  }

  // the hero sits an exam (or defends the thesis) in this hour: what S.now shows (sim/clock.js)
  function nowAt(hour) {
    const U = S.uni;
    if (!U || !enrolled() || !Array.isArray(U.exams)) return null;
    const e = U.exams.find((x) => x.at === hour);
    if (e && find(e.subject) && find(e.subject).grade === null) return { act: 'classes', vignette: 'exam', detail: e.subject };
    if (U.thesis && U.thesis.at === hour && !U.thesis.grade) return { act: 'classes', vignette: 'exam', detail: null };
    return null;
  }

  function examEve(e) {
    Bus.emit('examNext', { subject: e.subject, at: e.at, try: e.try });
    const s = find(e.subject);
    if (!s || s.progress >= UNI_ALLNIGHTER_BELOW) return;
    for (const c of EVENT_CARDS) {
      const w = c.when;
      if (!w || w.on !== 'examEve') continue;
      if (w.from && S.hour < Cal.parse(w.from)) continue;
      if (w.to && S.hour >= Cal.parse(w.to) + 24 * 31) continue;
      if (w.once && S.events.seen[c.id]) continue;
      const last = S.events.last[c.id];
      const cd = w.cooldownDays === undefined ? EVENT_COOLDOWN_DAYS : w.cooldownDays;
      if (last !== undefined && S.hour - last < cd * 24) continue;
      if (Events.pending(c.id) || !Events.test(w.if)) continue;
      if (!Rng.chance(w.chance === undefined ? 1 : w.chance)) continue;
      S.uni.eve = { subject: e.subject, hour: S.hour };
      Events.offer(c.id, { subject: e.subject }, 'roll');
      return;
    }
  }

  function hour(act, frac) {
    ensure();
    if (handled !== S.hour || handledS !== S) { handled = S.hour; handledS = S; tick(); }
    const U = S.uni;
    if (act === 'classes') U.today.classes += frac;
    else if (act === 'study') { if (enrolled()) U.today.study += frac * clamp(S.routine.choices.uniShare, 0, 1); }
    else if (act === 'work' && U.job && !S.job) workHour(frac);
  }

  function month() {
    ensure();
    const U = S.uni;
    const a = Cal.at(S.hour);
    payJob();
    if (U.status !== 'studying') return;
    if (U.background === 'none' && S.home.id === 'dorm') Money.add('benefit', Money.price(UNI_DORM_DISCOUNT));
    if (U.exchange && U.exchange.status === 'abroad') Money.add('exchange', Money.price(UNI_EXCHANGE.stipend));
    if (a.m === 10 || a.m === 3) {
      const last = S.events.last.textbooks;
      if (last === undefined || S.hour - last > UNI_BOOKS_CARD_DAYS * 24) Money.bill('books', Money.price(UNI_BOOKS_FALLBACK));
    }
    if (U.job && JOB[U.job.id] && JOB[U.job.id].paper && Rng.chance(UNI_PAPER_CHANCE)) {
      U.paper = S.hour;
      Events.feed('uni', 'A published student paper!', {});
    }
    if (U.year === 3 && !isMaster() && a.m === UNI_INTERN.month && !U.internship) rollInternship();
    if (a.m === 7 && U.internship && U.internship.taken && !U.internship.result && !(U.job && U.job.mode === 'intern')) startInternship();
    if (a.m === UNI_THESIS.from && yearDef().thesis && U.year === lastYear() && !U.thesis) autoThesis();
  }

  // ── the 🎓 tab: reads ──

  function subjects() {
    ensure();
    return S.uni.subjects.map((s) => {
      const e = S.uni.exams.find((x) => x.subject === s.id);
      return { id: s.id, progress: s.progress, attendance: s.attendance, grade: s.grade, tries: s.tries, run: s.run, session: s.session,
        exam: e ? { at: e.at, try: e.try } : null };
    });
  }

  function exams() { ensure(); return S.uni.exams.map((e) => ({ subject: e.subject, at: e.at, try: e.try, kind: e.kind })); }

  // the stipend after the coming session at the current pace (each exam's most likely grade)
  function stipendNext() {
    ensure();
    const U = S.uni;
    if (U.status !== 'studying') return 'none';
    const floor = (lvl) => (lvl === 'none' && U.background === 'none' ? 'social' : lvl);
    if (U.repeat && S.hour < U.repeat.until) return floor('none');
    if (U.session && U.session.lost) return floor('none');
    if (U.debts.length) return floor('none');
    const term = U.phase === 'summer' || (U.phase === 'term' && U.term === 'autumn') || (U.phase === 'holiday' && U.term === 'autumn') ? 'autumn' : 'spring';
    let all5 = true, any = false;
    for (const s of U.subjects) {
      if (s.grade !== null) { if (s.grade !== 5) all5 = false; any = true; continue; }
      if (term === 'autumn' && s.session === 'jun' && s.run !== 'debt') continue;
      const c = examChance(s.id);
      if (!c) continue;
      any = true;
      if (c.grade === 0 || s.tries > 0) return floor('none');
      if (c.grade !== 5) all5 = false;
    }
    if (!any) return floor(U.stipend.level === 'named' ? 'named' : U.stipend.level);
    const avg = average();
    if (avg !== null && avg >= UNI_NAMED.avg && namedReason()) return 'named';
    return all5 ? 'increased' : 'base';
  }

  function jobs() {
    ensure();
    return UNI.jobs.map((j) => ({ id: j.id, ok: !jobWhy(j, 'term'), why: jobWhy(j, 'term'), summer: j.summer, summerOk: !jobWhy(j, 'summer'),
      taken: !!(S.uni.job && S.uni.job.id === j.id) }));
  }

  function clubs() {
    ensure();
    const U = S.uni;
    return UNI.clubs.map((c) => ({ id: c.id, joined: U.clubs.indexOf(c.id) >= 0, ok: enrolled() && (U.clubs.indexOf(c.id) >= 0 || U.clubs.length < 2) }));
  }

  function electiveOpen() {
    const U = S.uni;
    const y = yearDef();
    return U.status === 'studying' && !!y.electives && U.phase === 'term' && U.term === 'autumn' && Cal.at(S.hour).m === 9;
  }

  function electives() {
    ensure();
    const U = S.uni;
    const y = yearDef();
    const picked = U.subjects.filter((s) => SUB[s.id] && SUB[s.id].elective && s.run !== 'debt').map((s) => s.id);
    const taken = U.electives.filter((id) => picked.indexOf(id) < 0);
    return { open: electiveOpen(), need: y.electives || 0, picked, list: UNI.electives.filter((id) => taken.indexOf(id) < 0) };
  }

  function internship() {
    ensure();
    const it = S.uni.internship;
    if (!it) return null;
    return { offers: it.offers.map((id) => ({ id, company: INTERN[id].company, pay: Money.price(INTERN[id].pay) })), taken: it.taken, perf: it.perf,
      result: it.result, partTime: it.partTime };
  }

  // ── the 🎓 tab: actions ──

  function sit(id) {
    ensure();
    const e = S.uni.exams.find((x) => x.subject === id);
    if (!enrolled() || !e || e.at - S.hour > 3 * 24) return false;
    sitExam(e);
    return true;
  }

  function postpone(id) {
    ensure();
    const U = S.uni;
    const e = U.exams.find((x) => x.subject === id && x.try === 1 && !x.postponed);
    if (!enrolled() || !e) return false;
    e.at += UNI_POSTPONE_DAYS * 24;
    e.postponed = true;
    e.eve = false;
    U.exams.sort((a, b) => a.at - b.at);
    if (U.session) { U.session.postponed++; U.session.lost = true; }
    Events.feed('uni', 'Postponed to the retake: {subject}', { subject: id });
    return true;
  }

  function joinClub(id) {
    ensure();
    const U = S.uni;
    if (!CLUB[id] || !enrolled() || U.clubs.indexOf(id) >= 0 || U.clubs.length >= 2) return false;
    U.clubs.push(id);
    Events.feed('uni', 'You joined a club', {});
    return true;
  }

  function leaveClub(id) {
    ensure();
    const i = S.uni.clubs.indexOf(id);
    if (i < 0) return false;
    S.uni.clubs.splice(i, 1);
    Events.feed('uni', 'You left a club', {});
    return true;
  }

  function chooseElectives(ids) {
    ensure();
    const U = S.uni;
    const e = electives();
    if (!e.open || !Array.isArray(ids) || ids.length !== e.need) return false;
    for (const id of ids) if (e.list.indexOf(id) < 0 || ids.indexOf(id) !== ids.lastIndexOf(id)) return false;
    U.subjects = U.subjects.filter((s) => e.picked.indexOf(s.id) < 0);
    U.electives = U.electives.filter((id) => e.picked.indexOf(id) < 0);
    addElectives(ids);
    return true;
  }

  function chooseThesis(topic, supervisor) {
    ensure();
    const U = S.uni;
    if (!TOPIC[topic] || !UNI_THESIS.supervisor[supervisor] || !enrolled() || !yearDef().thesis) return false;
    if (U.thesis && (U.thesis.grade || U.thesis.progress > 10)) return false;
    U.thesis = { topic, supervisor, progress: U.thesis ? U.thesis.progress : 0, grade: null, tries: 0, at: U.thesis ? U.thesis.at : null };
    return true;
  }

  function joinContest() {
    ensure();
    const U = S.uni;
    const m = Cal.at(S.hour).m;
    if (!enrolled() || (m !== 9 && m !== 10) || S.flags.contestTeam) return false;
    S.flags.contestTeam = true;
    return true;
  }

  function goExchange() {
    ensure();
    const U = S.uni;
    if (U.status !== 'studying' || U.year !== 3 || U.term !== 'autumn' || U.exchange) return false;
    if ((S.skills.english ? S.skills.english.lvl : 0) < UNI_EXCHANGE.english || (average() || 0) < UNI_EXCHANGE.avg) return false;
    U.exchange = { status: 'planned', year: U.year };
    Events.feed('uni', 'The exchange semester is planned for the spring', {});
    return true;
  }

  function takeInternship(id) {
    ensure();
    const it = S.uni.internship;
    const m = Cal.at(S.hour).m;
    if (!it || it.result || it.offers.indexOf(id) < 0 || m < UNI_INTERN.month || m > 6 || S.uni.status !== 'studying') return false;
    it.taken = id;
    Events.feed('uni', 'You took the internship: it starts in July', {});
    return true;
  }

  function takePartTime() {
    ensure();
    const U = S.uni, it = U.internship;
    if (!it || it.partTime !== 'offered' || U.status !== 'studying') return false;
    if (U.job) quitJob(true);
    U.job = { id: 'parttime', mode: 'parttime', hours: jobHours(null, 'parttime'), since: S.hour, worked: 0 };
    it.partTime = 'taken';
    S.flags.companyLaptop = INTERN[it.taken] ? INTERN[it.taken].company : true;
    Routine.fix();
    Events.feed('uni', 'You started a part-time junior job', {});
    return true;
  }

  // the start of the term after next (one whole semester away)
  function nextTermStart() {
    const a = Cal.at(S.hour);
    const cands = [Cal.hourOf(a.y, 2, 15, 0), Cal.hourOf(a.y, 9, 1, 0), Cal.hourOf(a.y + 1, 2, 15, 0), Cal.hourOf(a.y + 1, 9, 1, 0)];
    for (const h of cands) if (h - S.hour >= 24 * 120) return h;
    return cands[3];
  }

  function leave() {
    ensure();
    const U = S.uni;
    if (U.status !== 'studying') return false;
    U.status = 'leave';
    U.leave = { until: nextTermStart() };
    U.exams = [];
    U.session = null;
    setStipend('none');
    Events.feed('uni', 'Academic leave for a semester: the subjects wait', {});
    Routine.fix();
    return true;
  }

  function dropOut() {
    ensure();
    const U = S.uni;
    if (!enrolled() && U.status !== 'leave') return false;
    U.dropped = { year: U.year, hour: S.hour, from: U.status };
    U.status = 'dropped';
    U.exams = [];
    U.session = null;
    setStipend('none');
    if (U.job) quitJob(true);
    S.career.openToOffers = true;
    Events.feed('uni', 'You left the university. You can come back any time', {});
    Routine.fix();
    return true;
  }

  // ── coming back, the master's ──

  // the hour a return starts: now within UNI_BACK_LATE_DAYS of a term's start, else the next term's start
  function backAt() {
    const a = Cal.at(S.hour);
    const starts = [];
    for (const c of UNI.calendar) {
      if (c.phase !== 'term') continue;
      const md = c.from.split('-');
      for (const y of [a.y - 1, a.y, a.y + 1]) starts.push(Cal.hourOf(y, +md[0], +md[1], 0));
    }
    starts.sort((x, y) => x - y);
    let last = null, next = null;
    for (const h of starts) { if (h <= S.hour) last = h; else if (next === null) next = h; }
    if (last !== null && phaseAt(S.hour).phase === 'term' && S.hour - last <= UNI_BACK_LATE_DAYS * 24) return S.hour;
    return next;
  }

  // the master's first day: now in September, else the next 1 September
  function masterAt() {
    const a = Cal.at(S.hour);
    return a.m === 9 ? S.hour : Cal.hourOf(a.m < 9 ? a.y : a.y + 1, 9, 1, 0);
  }

  // the year a return goes on with: the year left, or the next one when every subject of it is passed
  function backYear() {
    const U = S.uni;
    const y = yearDef();
    const all = (y.subjects || []).concat(y.spring || []);
    const open = U.subjects.some((s) => s.grade === null) || (y.thesis && !(U.thesis && U.thesis.grade));
    return U.year < lastYear() && !open && all.every(passed) ? U.year + 1 : U.year;
  }

  // back at the university (the term has begun): the year left goes on, the passed subjects stay passed, the year's
  // missing subjects come back; a job taken since makes full time the evening study
  function rejoin() {
    const U = S.uni;
    let mode = U.back.mode;
    if (mode === 'full' && S.job) { mode = 'evening'; Events.feed('uni', 'You have a job: you study in the evenings', {}); }
    U.year = backYear();
    U.back = null;
    U.dropped = null;
    U.repeat = null;
    U.exams = [];
    U.session = null;
    const master = !!(U.master && !U.master.pending && U.year >= 5);
    if (master) U.master.mode = mode === 'full' ? 'full' : 'part';
    U.status = mode === 'full' ? 'studying' : master ? 'master' : 'evening';
    for (const s of U.subjects) if (s.grade === null) s.attendance = 100;
    startYear();
    if (U.term === 'spring') for (const id of yearDef().spring || []) if (!passed(id) && !find(id)) U.subjects.push(entry(id));
    setStipend('none');
    U.parentsHelp = U.status === 'studying' && !isMaster() ? parentsHelp() : 0;
    Events.feed('uni', mode === 'full' ? 'You are back at the university: year {n}' : 'You are back at the university in the evenings: year {n}', { n: U.year });
    Routine.fix();
  }

  function comeBack(mode) {
    ensure();
    const U = S.uni;
    if (U.status !== 'dropped') return false;
    const m = mode === 'full' ? 'full' : 'evening';
    if (m === 'full' && S.job) return false;
    U.back = { mode: m, at: backAt() };
    if (U.back.at <= S.hour) rejoin();
    else Events.feed('uni', m === 'full' ? 'You go back to the university when the next semester starts' : 'You go back to the university in the evenings when the next semester starts', {});
    return true;
  }

  function startMaster(mode) {
    ensure();
    const U = S.uni;
    if (U.status !== 'graduated' || U.degree !== 'bachelor' || U.master) return false;
    if (mode !== 'part' && S.job) return false;
    U.master = { mode: mode === 'part' ? 'part' : 'full', pending: true, from: S.hour };
    if (Cal.at(S.hour).m === 9) beginMaster();      // September: it starts now, a few days late
    else Events.feed('uni', "The master's degree starts on 1 September", {});
    return true;
  }

  // a return or a master's that has not begun yet is called off
  function cancelStart() {
    ensure();
    const U = S.uni;
    if (U.back && U.status === 'dropped') { U.back = null; Events.feed('uni', 'You stay away from the university for now', {}); return true; }
    if (U.master && U.master.pending && U.status === 'graduated') { U.master = null; Events.feed('uni', "No master's degree for now", {}); return true; }
    return false;
  }

  // the way back to the bachelor's, or the master's after it: what the 💼 and 📚 tabs show
  function studyInfo() {
    ensure();
    const U = S.uni;
    let kind = null;
    if (U.status === 'dropped') kind = 'back';
    else if (U.status === 'graduated' && U.degree === 'bachelor' && !(U.master && U.master.done)) kind = 'master';
    if (!kind) return null;
    const pending = kind === 'back' ? (U.back ? { mode: U.back.mode, at: U.back.at } : null)
      : U.master && U.master.pending ? { mode: U.master.mode === 'part' ? 'evening' : 'full', at: masterAt() } : null;
    const year = kind === 'back' ? backYear() : 5;
    const def = UNI.years[year] || UNI.years[1];
    const master = kind === 'master' || !!(U.master && !U.master.pending && year >= 5);
    return { kind, pending, at: kind === 'back' ? backAt() : masterAt(), year, master,
      passed: U.grades.filter((g) => g.grade > 0).length, left: (master ? 6 : 4) - year + 1, job: !!S.job, classesH: def.classesH,
      parents: master ? 0 : parentsHelp(), social: U.background === 'none' };
  }

  // the 📚 study hours a term job would take from the day plan (the plan's own take order), and its hours a week
  function jobPreview(id) {
    ensure();
    const j = JOB[id];
    if (!j) return null;
    const week = (p) => (p.weekday.study || 0) * 5 + (p.weekend.study || 0) * 2;
    const routine = S.routine, job = S.uni.job;
    const before = week(routine.plans);
    S.routine = JSON.parse(JSON.stringify(routine));
    S.uni.job = { id, mode: 'term', hours: jobHours(j, 'term'), since: S.hour, worked: 0 };
    try {
      Routine.fix();
      return { study: Math.max(0, r2(before - week(S.routine.plans))), hours: j.hoursWeek };
    } finally {
      S.routine = routine;
      S.uni.job = job;
    }
  }

  return { ensure, hour, day, month, classesH, addProgress, subjects, exams, examChance, stipendNext, jobs, clubs, electives,
    internship, average, sit, postpone, takeJob, quitJob, joinClub, leaveClub, chooseElectives, chooseThesis, joinContest,
    goExchange, takeInternship, takePartTime, leave, dropOut, comeBack, startMaster, cancelStart, studyInfo, jobPreview, jobHourPay, phaseAt, nowAt };
})();
