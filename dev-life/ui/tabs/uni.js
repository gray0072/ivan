'use strict';

// Dev Life — ui/tabs/uni.js: the 🎓 University tab (spec/university.md › The 🎓 tab), in place of 💼 while the hero
// studies: the year, the semester and its phase; the subjects with their progress, attendance and the exam's chance
// (a word, the Why? sheet on a tap); the average grade; the stipend now and after the session; the parents' help;
// *Work while you study* (the student job taken, the internship's offers and the part-time junior job, every student
// job with its hours, pay, what it gives, the study hours it would take and Take it / For the summer — or, studying in
// the evenings, the way to 💼); the clubs, the thesis; *If you leave now* (the job search's outlook from the offers'
// own numbers, Offers.outlook, and what is lost) and *Drop out* at the bottom, with a confirmation. It also builds the
// *Study* card the 💼 and 📚 tabs show to a hero who dropped out (back to the university) or has the bachelor's (a
// master's): UniTab.studyHtml() · UniTab.wireStudy(el, redraw). Owner: session 2 · track D (UI kit). Contract:
// spec/contracts.md › UI › Tabs, The state › uni; the numbers come from sim/university.js (University.examChance,
// University.stipendNext, jobs, jobPreview, internship, studyInfo) and sim/offers.js (Offers.outlook).
//   registers the tab "uni" (order 20, while studying)

const UniTab = {
  STUDYING: ['studying', 'leave', 'evening', 'master'],

  phaseName(p) { return ({ term: tr('Classes'), session: tr('Exam session'), holiday: tr('Holidays'), summer: tr('Summer') })[p] || ''; },
  termName(t) { return ({ autumn: tr('Autumn semester'), spring: tr('Spring semester') })[t] || ''; },
  gradeName(g) { return ({ 5: tr('Excellent'), 4: tr('Good'), 3: tr('Pass'), 0: tr('Not passed') })[g] || ''; },
  stipendName(level) {
    return ({ none: tr('No stipend'), social: tr('Social stipend'), base: tr('Base stipend'), increased: tr('Increased stipend'), named: tr('Named stipend') })[level] || '';
  },
  whenName(w) {
    return ({ evenings: tr('evenings and weekends'), any: tr('any time'), between: tr('between classes'), side: tr('small orders, any time'), weekends: tr('weekends') })[w] || '';
  },
  // a stipend level's money a month, this year's money (UNI.stipend in 2010 money)
  stipendKr(level) { const kr = UNI.stipend && UNI.stipend[level]; return kr ? Cards.money(kr) : 0; },
  coin(kr) { return '🪙 ' + Glossary.esc(fmtMoney(Math.round(kr || 0))); },
  // the exam's chance from the sim, else nothing to say yet
  chance(id) {
    if (typeof University.examChance !== 'function') return null;
    try { const c = University.examChance(id); return c && typeof c.p === 'number' ? c : null; } catch (e) { return null; }
  },
  // a chance as a coloured word, the number in the tooltip where the settings show it
  chanceHtml(p) {
    return '<b class="chanceTxt ' + Why.chanceClass(p) + '"' + (Why.showExact() ? ' title="' + Math.round(p * 100) + ' %"' : '') + '>' + Glossary.esc(Why.chanceWord(p)) + '</b>';
  },
  // the signature of what the tab shows: it is drawn again only when it changes
  key() { return JSON.stringify([S.uni, S.money.priceIndex, I18N.lang, !!S.job, S.career.reputation]); },

  render(el) {
    const u = S.uni;
    const esc = Glossary.esc;
    this.drawn = this.key();
    const subjects = u.subjects.map((s, i) => {
      const sub = UNI.subjects[s.id];
      if (!sub) return '';
      const c = s.grade === null || s.grade === undefined ? this.chance(s.id) : null;
      const right = s.grade !== null && s.grade !== undefined
        ? '<span class="grade g' + s.grade + '">' + esc(this.gradeName(s.grade)) + '</span>'
        : c ? '<button type="button" class="chance ' + Why.chanceClass(c.p) + '" data-chance="' + i + '">' + esc(Why.chanceWord(c.p)) + '</button>' : '';
      return '<div class="subj"><div class="subjTop"><b>' + esc(tr(sub.name)) + '</b>' + right + '</div>' +
        '<div class="bar"><i style="width:' + Math.round(Math.max(0, Math.min(100, s.progress))) + '%"></i></div>' +
        '<div class="subjSub">' + trh('Ready: {p} %', { p: Math.round(s.progress) }) + ' · ' + trh('Attendance: {a} %', { a: Math.round(s.attendance) }) +
        (s.tries > 0 && s.grade === null ? ' · ' + trh('[[retake|retake]] {n}', { n: s.tries }) : '') + '</div></div>';
    }).join('');
    // University.stipendNext() → the stipend level the session would give at this pace
    const next = typeof University.stipendNext === 'function' ? University.stipendNext() : null;
    const clubs = (u.clubs || []).map((id) => UNI.clubs.find((c) => c.id === id)).filter(Boolean);
    const thesis = u.thesis && u.thesis.topic && UNI.thesisTopics.find((t) => t.id === u.thesis.topic);
    el.innerHTML =
      '<div class="tCard"><div class="tRow"><b>' + trh('Year {n}', { n: u.year }) + ' · ' + esc(this.termName(u.term)) + '</b>' +
        '<span class="pill">' + esc(this.phaseName(u.phase)) + '</span></div>' +
        '<div class="tRow"><span>' + trh('[[Average grade|average-grade]]') + '</span><b>' + (u.avg ? esc(fmtNum(u.avg, 2)) : trh('no grades yet')) + '</b></div>' +
        (u.status === 'evening' || u.status === 'master' ? '<p class="hint">' + trh('You study in the evenings, beside a job: no classes in the day.') + '</p>' : '') + '</div>' +
      '<h3>' + trh('Subjects this semester') + '</h3><div class="subjects">' + (subjects || '<p class="hint">' + trh('No classes now.') + '</p>') + '</div>' +
      (u.debts && u.debts.length ? '<p class="hint">' + trh('Subjects still to pass from before: {n}', { n: u.debts.length }) + '</p>' : '') +
      '<h3>' + trh('Money from studying') + '</h3><div class="tCard">' +
        '<div class="tRow"><span>' + trh('[[Stipend|stipend]] now') + '</span><b>' + esc(this.stipendName(u.stipend.level)) +
          (this.stipendKr(u.stipend.level) ? ' · ' + this.coin(this.stipendKr(u.stipend.level)) : '') + '</b></div>' +
        (next ? '<div class="tRow"><span>' + trh('After the session, at this pace') + '</span><b>' + esc(this.stipendName(next.level || next)) + '</b></div>' : '') +
        '<div class="tRow"><span>' + trh("Parents' help") + '</span><b>' + this.coin(u.status === 'studying' ? Cards.money(u.parentsHelp || 0) : 0) + ' ' + trh('a month') + '</b></div></div>' +
      this.workHtml() +
      '<h3>' + trh('Student life') + '</h3><div class="tCard">' +
        '<div class="tRow"><span>' + trh('Clubs') + '</span><b>' + (clubs.length ? clubs.map((c) => (c.icon || '') + ' ' + esc(tr(c.name))).join(', ') : trh('none')) + '</b></div>' +
        (thesis ? '<div class="tRow"><span>' + trh('[[Thesis|thesis]]') + '</span><b>' + esc(tr(thesis.name)) + '</b></div>' : '') +
      '</div>' +
      this.leaveHtml() +
      '<div class="tFoot"><button type="button" class="ghost danger" data-drop>' + trh('Drop out') + '</button></div>';
    el.querySelectorAll('[data-chance]').forEach((b) => b.addEventListener('click', () => {
      const s = u.subjects[+b.dataset.chance];
      const c = this.chance(s.id);
      if (c) Why.open('chance', { p: c.p, title: 'The exam in {subject}', params: { subject: s.id }, rows: c.rows });
    }));
    const on = (sel, fn) => el.querySelectorAll(sel).forEach((b) => b.addEventListener('click', () => fn(b)));
    on('[data-drop]', () => this.dropOut());
    on('[data-job]', (b) => {
      if (University.takeJob(b.dataset.job, b.dataset.mode)) HUD.banner(b.dataset.mode === 'summer' ? 'You took a summer job' : 'You started a student job');
      this.render(el);
    });
    on('[data-quitjob]', () => { University.quitJob(); this.render(el); });
    on('[data-intern]', (b) => { if (University.takeInternship(b.dataset.intern)) HUD.banner('You took the internship: it starts in July'); this.render(el); });
    on('[data-parttime]', () => { if (University.takePartTime()) HUD.banner('You started a part-time junior job'); this.render(el); });
    on('[data-tocareer]', () => CareerTab.open('job'));
    on('[data-day]', () => Tabs.open('day'));
  },
  refresh(el) { if (this.key() !== this.drawn) this.render(el); },

  // ---------- work while you study ----------

  // a job's effects an hour as icons: the skills it teaches, the meters it moves
  givesHtml(g) {
    const esc = Glossary.esc;
    const out = [];
    for (const id of Object.keys((g && g.xp) || {})) { const s = SKILLS.find((x) => x.id === id); if (s) out.push(s.icon + ' ' + esc(tr(s.name))); }
    for (const id of Object.keys(g || {})) {
      if (id === 'xp') continue;
      const m = METERS.find((x) => x.id === id);
      if (m) out.push(m.icon + ' ' + (g[id] > 0 ? '▲' : '▼'));
    }
    return out.join(' · ');
  },
  // why a student job is not open now (University.jobs' why)
  whyJob(j, why) {
    if (why === 'year') return trh('From year {n}', { n: j.fromYear });
    if (why === 'avg') return trh('[[Average grade|average-grade]] {n} or more', { n: fmtNum(j.minAvg, 1) });
    if (why === 'busy') return trh('Not beside the internship or the part-time job');
    if (why === 'needs') {
      const n = (j.needs || []).find((c) => String(c[0]).indexOf('$skill.') === 0);
      const s = n && SKILLS.find((x) => x.id === n[0].slice(7));
      return s ? trh('{skill} {n} or more', { skill: tr(s.name), n: n[2] }) : trh('Not possible now');
    }
    return trh('Not possible now');
  },
  jobPay(j) {
    return Array.isArray(j.pay) ? this.coin(Cards.money(j.pay[0])) + '–' + Glossary.esc(fmtMoney(Cards.money(j.pay[1]))) : this.coin(Cards.money(j.pay));
  },

  workHtml() {
    const u = S.uni;
    const esc = Glossary.esc;
    if (u.status === 'evening' || u.status === 'master') {
      return '<h3>' + trh('Work while you study') + '</h3><div class="tCard"><p class="hint">' +
        trh('You study in the evenings: your job, job offers and the job search are in 💼 Career.') + '</p>' +
        '<div class="btnRow"><button type="button" class="ghost small" data-tocareer>' + trh('Open 💼 Career') + ' →</button></div></div>';
    }
    if (u.status !== 'studying') return '';
    const J = u.job;
    const row = (label, value) => '<div class="tRow"><span>' + label + '</span><b>' + value + '</b></div>';
    let h = '<h3>' + trh('Work while you study') + '</h3>';
    // the job taken now
    if (J) {
      const j = UNI.jobs.find((x) => x.id === J.id);
      const it = typeof University.internship === 'function' ? University.internship() : null;
      const io = it && it.taken && it.offers.find((o) => o.id === it.taken);
      let name, hours, pay;
      if (J.mode === 'intern') {
        name = '🏢 ' + trh('[[Internship|internship]]') + (io && io.company ? ' · ' + esc(io.company) : '');
        hours = trh('July–August, {n} h a weekday', { n: UNI_SUMMER_HOURS });
        pay = io && io.pay ? this.coin(io.pay) + ' ' + trh('a month before tax') : trh('unpaid');
      } else if (J.mode === 'parttime') {
        name = '💻 ' + trh('Part-time junior job');
        hours = trh('{n} h a weekday', { n: fmtNum(UNI_PARTTIME_JOB.hours.weekday, 1) });
        pay = this.coin(Cards.money(UNI_PARTTIME_JOB.salary)) + ' ' + trh('a month before tax');
      } else {
        name = (j ? j.icon + ' ' + esc(tr(j.name)) : '');
        hours = J.mode === 'summer' ? trh('July–August, {n} h a weekday', { n: UNI_SUMMER_HOURS }) : trh('{n} h a week', { n: j ? j.hoursWeek : 0 });
        pay = j ? this.jobPay(j) + ' ' + trh('a month') : '';
      }
      h += '<div class="tCard">' + row(trh('[[Student job|student-job]]'), name) + row(trh('Hours'), hours) + row(trh('Pay'), pay) +
        (J.mode === 'term' || J.mode === 'summer' ? '<div class="btnRow"><button type="button" class="ghost small" data-quitjob>' + trh('Leave the job') + '</button></div>' : '') + '</div>';
    }
    h += this.internHtml();
    // every student job, with what it would take from the day plan
    if (!J || J.mode === 'term' || J.mode === 'summer') {
      const list = typeof University.jobs === 'function' ? University.jobs() : [];
      h += '<p class="hint">' + (J ? trh('Another student job instead:') : trh('A [[student job|student-job]] brings money and experience. Pick one:')) + '</p><div class="ujJobs">' +
        list.filter((x) => !x.taken).map((x) => {
          const j = UNI.jobs.find((y) => y.id === x.id);
          if (!j) return '';
          const pv = x.ok && typeof University.jobPreview === 'function' ? University.jobPreview(j.id) : null;
          const cost = pv ? (pv.study > 0 ? trh('It takes {n} h of study a week: lower exam chances.', { n: fmtNum(pv.study, pv.study % 1 ? 1 : 0) })
            : trh('Your study hours stay: it takes free time.')) : '';
          const btns = x.ok || x.summerOk
            ? (x.ok ? '<button type="button" class="ghost small" data-job="' + j.id + '" data-mode="term">' + trh('Take it') + '</button>' : '') +
              (x.summerOk ? '<button type="button" class="ghost small" data-job="' + j.id + '" data-mode="summer">' + trh('For the summer') + '</button>' : '')
            : '<span class="lnWhy">' + this.whyJob(j, x.why) + '</span>';
          return '<div class="tCard ujJob"><div class="tRow"><b>' + j.icon + ' ' + esc(tr(j.name)) + '</b><b>' + this.jobPay(j) + '</b></div>' +
            '<p class="hint small">' + trh('{n} h a week', { n: j.hoursWeek }) + ' · ' + esc(this.whenName(j.when)) + (this.givesHtml(j.gives) ? ' · ' + this.givesHtml(j.gives) : '') + '</p>' +
            (cost ? '<p class="hint small">' + cost + '</p>' : '') + '<div class="btnRow">' + btns + '</div></div>';
        }).join('') + '</div>';
    }
    h += '<p class="hint">' + trh('A job takes its hours from your free time in the 🗓️ day plan: hobby first, then friends, then study. Fewer study hours mean lower exam chances.') + '</p>' +
      '<p class="hint">' + trh("A full programmer's job comes after the diploma, or beside evening study. From year 3 there is a summer [[internship|internship]]; a good one brings a part-time junior job for year 4.") + '</p>';
    return h;
  },

  // the internship: its offers (March–June of the 3rd year), the one taken, the part-time junior job a good one brings
  internHtml() {
    const it = typeof University.internship === 'function' ? University.internship() : null;
    if (!it) return '';
    const esc = Glossary.esc;
    const name = (id) => { const d = UNI.internships.find((x) => x.id === id); return d ? tr(d.name) : id; };
    const m = Cal.at(S.hour).m;
    let h = '';
    if (!it.taken && !it.result && m >= UNI_INTERN.month && m <= 6) {
      h += '<div class="tCard"><b>🏢 ' + trh('[[Internship|internship]] offers for the summer') + '</b><p class="hint">' +
        trh('Real work at a company in July and August, full time. Pick one by the end of June.') + '</p><div class="ckChoices">' +
        it.offers.map((o) => '<button type="button" class="ghost ckPick" data-intern="' + o.id + '"><b>' + esc(name(o.id)) + '</b><small>' +
          (o.company ? esc(o.company) + ' · ' : '') + (o.pay ? this.coin(o.pay) + ' ' + esc(tr('a month before tax')) : esc(tr('unpaid, a chance of a published paper'))) +
          '</small></button>').join('') + '</div></div>';
    } else if (it.taken && !it.result && !(S.uni.job && S.uni.job.mode === 'intern')) {
      const o = it.offers.find((x) => x.id === it.taken);
      h += '<div class="tCard"><div class="tRow"><span>' + trh('[[Internship|internship]]') + '</span><b>' + esc(name(it.taken)) + (o && o.company ? ' · ' + esc(o.company) : '') + '</b></div>' +
        '<p class="hint">' + trh('It starts in July.') + '</p></div>';
    }
    if (it.partTime === 'offered' && !(S.uni.job && S.uni.job.mode === 'parttime')) {
      h += '<div class="tCard ckAlert"><b>💻 ' + trh('A part-time junior job for year 4') + '</b><p class="hint">' +
        trh('Your internship went well. {h} h a weekday, about {pay} a month before tax, and a company laptop.', { h: fmtNum(UNI_PARTTIME_JOB.hours.weekday, 1), pay: fmtMoney(Cards.money(UNI_PARTTIME_JOB.salary)) }) +
        '</p><div class="btnRow"><button type="button" class="ghost small" data-parttime>' + trh('Take the part-time job') + '</button></div></div>';
    }
    return h;
  },

  // ---------- if you leave now ----------

  // (a full-time student or one on leave: studying in the evenings, the job goes on and so do the offers)
  leaveHtml() {
    const u = S.uni;
    if (u.status !== 'studying' && u.status !== 'leave') return '';
    const o = typeof Offers.outlook === 'function' ? Offers.outlook() : null;
    if (!o) return '';
    const esc = Glossary.esc;
    const row = (label, value) => '<div class="tRow"><span>' + label + '</span><b>' + value + '</b></div>';
    const diploma = !!u.diploma;
    const lose = [];
    const st = u.status === 'studying' ? this.stipendKr(u.stipend.level) : 0;
    if (st) lose.push(trh('the [[stipend|stipend]] {n}', { n: fmtMoney(st) }));
    const ph = u.status === 'studying' ? Cards.money(u.parentsHelp || 0) : 0;
    if (ph) lose.push(trh("parents' help {n}", { n: fmtMoney(ph) }));
    if (u.job) lose.push(trh('the student job'));
    const title = typeof CareerTab !== 'undefined' ? CareerTab.titleName(o.title) : o.title;
    return '<h3>' + trh('If you leave now') + '</h3><div class="tCard ujLeave">' +
      row(trh('Job offers'), trh('one every ≈ {n} days', { n: o.every })) +
      row(trh('An interview: the chance'), this.chanceHtml(o.p)) +
      (diploma ? '' : row(trh('With a [[diploma|diploma]]'), this.chanceHtml(o.pDiploma)) +
        row(trh('Offers that want a diploma'), trh('about {n} in 10', { n: Math.round(o.diploma * 10) }))) +
      row(trh('Pay as {title}', { title }), this.coin(o.salary[0]) + '–' + esc(fmtMoney(o.salary[1])) + ' <small>' + trh('before tax') + '</small>') +
      row(trh('A job in about'), trh('{n} weeks', { n: o.weeks })) +
      (lose.length ? row(trh('You lose a month'), lose.join(', ')) : '') +
      '<p class="hint">' + trh('These come from your skills, your name and the job market now, as the offers will.') + ' ' +
        (diploma ? '' : trh('The pay is the same without a diploma; only the interviews that ask for one are harder.')) + '</p>' +
      '<p class="hint">' + trh('You can come back at the start of any semester: full time, or in the evenings beside a job. The subjects you passed stay passed.') + '</p></div>';
  },

  dropOut() {
    const u = S.uni;
    const o = typeof Offers.outlook === 'function' ? Offers.outlook() : null;
    const working = u.status === 'evening' || u.status === 'master';
    Cards.open({
      title: 'Leave the university?', icon: '🎓',
      text: working ? 'You stop studying, and your job goes on. You can come back at the start of any semester.'
        : o ? 'You would look for a full-time job now: a job in about {weeks} weeks. You lose the stipend and the parents\' help. You can come back at the start of any semester.'
          : 'You would start working full time now. Some jobs want a diploma. You can come back at the start of any semester.',
      params: { weeks: o ? o.weeks : 0 },
      choices: [
        { label: 'Stay and study', primary: true },
        { label: 'Drop out', disabled: typeof University.dropOut === 'function' ? null : 'Not possible yet',
          onPick: () => { University.dropOut(); Tabs.update(); } }
      ]
    });
  },

  // ---------- the Study card of 💼 and 📚: back to the university, or a master's ----------

  studyHtml() {
    const I = typeof University.studyInfo === 'function' ? University.studyInfo() : null;
    if (!I) return '';
    const when = (at) => (at <= S.hour ? tr('now') : fmtDate(at));
    let h = '<h3>' + trh('Study') + '</h3><div class="tCard uniStudy"><b>🎓 ' + (I.kind === 'back' ? trh('Back to the university') : trh("A [[master's degree|master]]")) + '</b>';
    if (I.pending) {
      const full = I.pending.mode === 'full';
      const key = I.kind === 'back' ? (full ? 'You go back full time on {date}: year {n}.' : 'You go back to study in the evenings on {date}: year {n}.')
        : (full ? "Your master's degree starts on {date}, full time." : "Your master's degree starts on {date}, in the evenings.");
      return h + '<p class="hint">' + trh(key, { date: when(I.pending.at), n: I.year }) + '</p>' +
        '<div class="btnRow"><button type="button" class="ghost small" data-studycancel>' + trh('Change your mind') + '</button></div></div>';
    }
    h += '<p class="hint">' + (I.kind === 'back'
      ? trh('You go on with year {n} of {of}.', { n: I.year, of: I.master ? 6 : 4 }) + (I.passed ? ' ' + trh('The {k} subjects you passed stay passed.', { k: I.passed }) : '')
      : trh('Two more years at the university. It opens research, AI labs and teaching, and gives Fundamentals and your skills a big push.')) +
      ' ' + trh('Start: {date}.', { date: when(I.at) }) + '</p>' +
      '<div class="ckChoices"><button type="button" class="ghost ckPick" data-study="full"' + (I.job ? ' disabled' : '') + '><b>' + trh('Full time') + '</b><small>' +
        (I.job ? trh('Only without a job: leave it first, or study in the evenings') : trh('Classes on weekdays; money for good grades after a session')) + '</small></button>' +
      '<button type="button" class="ghost ckPick" data-study="evening"><b>' + trh('In the evenings') + '</b><small>' + trh('Beside a job: no classes in the day, no stipend') + '</small></button></div></div>';
    return h;
  },

  // what a way of studying means, line by line (the confirmation card)
  studyLines(I, full) {
    const out = [];
    if (I.kind === 'back') out.push(trh('You go on with year {n}. The subjects you passed stay passed.', { n: I.year }));
    else out.push(trh('Two years, year 5 and year 6, with a [[thesis|thesis]] at the end.'));
    if (full) {
      out.push(trh('Weekdays: about {h} h of classes, plus study for the exams.', { h: fmtNum(I.classesH, I.classesH % 1 ? 1 : 0) }));
      out.push(I.social && !I.master ? trh('The [[social stipend|social-stipend]] from the start: {n} a month.', { n: fmtMoney(Cards.money(UNI.stipend.social)) })
        : trh('The [[stipend|stipend]] comes after your first exam session, by the grades.'));
      if (!I.master) out.push(I.parents > 0 ? trh("Parents' help: {n} a month.", { n: fmtMoney(Cards.money(I.parents)) }) : trh("No parents' help now."));
      out.push(I.master ? trh('No job offers while you study full time.') : trh('No job offers while you study full time. A student job is possible.'));
    } else {
      out.push(trh('No classes in the day: the lectures are in the evenings.'));
      out.push(trh('So your learning hours for the university count {x} times as much.', { x: fmtNum(UNI_PARTTIME_X, 1) }));
      out.push(trh('Split your 📚 hours in the 🗓️ day plan: a share for the university, the rest for your own skill.'));
      out.push(trh('Exams in the sessions. No stipend.'));
      out.push(trh('Your job and job offers go on.'));
    }
    if (I.master) out.push(trh("It opens jobs that want a [[master's degree|master]]: research, AI labs, teaching."));
    return out;
  },

  wireStudy(el, redraw) {
    const again = () => { if (typeof Tabs.update === 'function') Tabs.update(); if (redraw) redraw(); };
    el.querySelectorAll('[data-studycancel]').forEach((b) => b.addEventListener('click', () => { University.cancelStart(); again(); }));
    el.querySelectorAll('[data-study]').forEach((b) => b.addEventListener('click', () => {
      const I = University.studyInfo();
      if (!I) return;
      const full = b.dataset.study === 'full';
      const title = I.kind === 'back' ? (full ? 'Back to the university, full time?' : 'Back to the university in the evenings?')
        : (full ? "A master's degree, full time?" : "A master's degree in the evenings?");
      Cards.open({
        title, icon: '🎓',
        text: I.at <= S.hour ? 'It starts now.' : 'It starts on {date}.', params: { date: fmtDate(I.at) },
        html: '<ul class="ckNeeds uniLines">' + this.studyLines(I, full).map((l) => '<li>' + l + '</li>').join('') + '</ul>',
        choices: [
          { label: I.kind === 'back' ? 'Go back to study' : "Start the master's", disabled: full && I.job ? 'Only without a job' : null, onPick: () => {
            const done = I.kind === 'back' ? University.comeBack(full ? 'full' : 'evening') : University.startMaster(full ? 'full' : 'part');
            if (done) HUD.banner(I.at <= S.hour ? 'Your studies start now' : 'It starts on {date}', { date: fmtDate(I.at) });
            again();
          } },
          { label: 'Not now', primary: true }
        ]
      });
    }));
  }
};

Tabs.register({
  id: 'uni', icon: '🎓', title: 'University', order: 20,
  visible: () => !!S && !!S.uni && UniTab.STUDYING.indexOf(S.uni.status) >= 0,
  render: (el) => UniTab.render(el),
  refresh: (el) => UniTab.refresh(el)
});
