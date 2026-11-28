'use strict';

// Dev Life — ui/tabs/uni.js: the 🎓 University tab (spec/university.md › The 🎓 tab), in place of 💼 while the hero
// studies: the year, the semester and its phase; the subjects with their progress, attendance and the exam's chance
// (a word, the Why? sheet on a tap); the average grade; the stipend now and after the session; the parents' help; the
// student job, the clubs, the course project, the thesis and the internship when there are some; *Drop out* at the
// bottom, with a confirmation. Owner: session 2 · track D (UI kit). Contract: spec/contracts.md › UI › Tabs, The
// state › uni; the numbers come from sim/university.js (University.examChance, University.stipendNext) when it has them.
//   registers the tab "uni" (order 20, while studying)

const UniTab = {
  STUDYING: ['studying', 'leave', 'evening', 'master'],

  phaseName(p) { return ({ term: tr('Classes'), session: tr('Exam session'), holiday: tr('Holidays'), summer: tr('Summer') })[p] || ''; },
  termName(t) { return ({ autumn: tr('Autumn semester'), spring: tr('Spring semester') })[t] || ''; },
  gradeName(g) { return ({ 5: tr('Excellent'), 4: tr('Good'), 3: tr('Pass'), 0: tr('Not passed') })[g] || ''; },
  stipendName(level) {
    return ({ none: tr('No stipend'), social: tr('Social stipend'), base: tr('Base stipend'), increased: tr('Increased stipend'), named: tr('Named stipend') })[level] || '';
  },
  // a stipend level's money a month, this year's money (UNI.stipend in 2010 money)
  stipendKr(level) { const kr = UNI.stipend && UNI.stipend[level]; return kr ? Cards.money(kr) : 0; },
  // the exam's chance from the sim, else nothing to say yet
  chance(id) {
    if (typeof University.examChance !== 'function') return null;
    try { const c = University.examChance(id); return c && typeof c.p === 'number' ? c : null; } catch (e) { return null; }
  },
  // the signature of what the tab shows: it is drawn again only when it changes
  key() { return JSON.stringify([S.uni, S.money.priceIndex, I18N.lang]); },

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
    // CONTRACT: University.stipendNext() → a stipend level (what the session would give at this pace) is asked of S2·A
    const next = typeof University.stipendNext === 'function' ? University.stipendNext() : null;
    const job = u.job && UNI.jobs.find((j) => j.id === u.job.id);
    const clubs = (u.clubs || []).map((id) => UNI.clubs.find((c) => c.id === id)).filter(Boolean);
    const thesis = u.thesis && u.thesis.topic && UNI.thesisTopics.find((t) => t.id === u.thesis.topic);
    el.innerHTML =
      '<div class="tCard"><div class="tRow"><b>' + trh('Year {n}', { n: u.year }) + ' · ' + esc(this.termName(u.term)) + '</b>' +
        '<span class="pill">' + esc(this.phaseName(u.phase)) + '</span></div>' +
        '<div class="tRow"><span>' + trh('[[Average grade|average-grade]]') + '</span><b>' + (u.avg ? esc(fmtNum(u.avg, 2)) : trh('no grades yet')) + '</b></div></div>' +
      '<h3>' + trh('Subjects this semester') + '</h3><div class="subjects">' + (subjects || '<p class="hint">' + trh('No classes now.') + '</p>') + '</div>' +
      (u.debts && u.debts.length ? '<p class="hint">' + trh('Subjects still to pass from before: {n}', { n: u.debts.length }) + '</p>' : '') +
      '<h3>' + trh('Money from studying') + '</h3><div class="tCard">' +
        '<div class="tRow"><span>' + trh('[[Stipend|stipend]] now') + '</span><b>' + esc(this.stipendName(u.stipend.level)) +
          (this.stipendKr(u.stipend.level) ? ' · 🪙 ' + esc(fmtMoney(this.stipendKr(u.stipend.level))) : '') + '</b></div>' +
        (next ? '<div class="tRow"><span>' + trh('After the session, at this pace') + '</span><b>' + esc(this.stipendName(next.level || next)) + '</b></div>' : '') +
        '<div class="tRow"><span>' + trh("Parents' help") + '</span><b>🪙 ' + esc(fmtMoney(Cards.money(u.parentsHelp || 0))) + ' ' + trh('a month') + '</b></div></div>' +
      '<h3>' + trh('Student life') + '</h3><div class="tCard">' +
        '<div class="tRow"><span>' + trh('[[Student job|student-job]]') + '</span><b>' + (job ? (job.icon || '') + ' ' + esc(tr(job.name)) : trh('none')) + '</b></div>' +
        '<div class="tRow"><span>' + trh('Clubs') + '</span><b>' + (clubs.length ? clubs.map((c) => (c.icon || '') + ' ' + esc(tr(c.name))).join(', ') : trh('none')) + '</b></div>' +
        (thesis ? '<div class="tRow"><span>' + trh('[[Thesis|thesis]]') + '</span><b>' + esc(tr(thesis.name)) + '</b></div>' : '') +
        (u.internship ? '<div class="tRow"><span>' + trh('[[Internship|internship]]') + '</span><b>' + trh('yes') + '</b></div>' : '') +
      '</div>' +
      '<div class="tFoot"><button type="button" class="ghost danger" data-drop>' + trh('Drop out') + '</button></div>';
    el.querySelectorAll('[data-chance]').forEach((b) => b.addEventListener('click', () => {
      const s = u.subjects[+b.dataset.chance];
      const c = this.chance(s.id);
      if (c) Why.open('chance', { p: c.p, title: 'The exam in {subject}', params: { subject: s.id }, rows: c.rows });
    }));
    el.querySelector('[data-drop]').addEventListener('click', () => this.dropOut());
  },
  refresh(el) { if (this.key() !== this.drawn) this.render(el); },

  dropOut() {
    Cards.open({
      title: 'Leave the university?', icon: '🎓',
      text: 'You would start working full time now. Some jobs want a diploma. You can come back later and finish in the evenings.',
      choices: [
        { label: 'Stay and study', primary: true },
        { label: 'Drop out', disabled: typeof University.dropOut === 'function' ? null : 'Not possible yet',
          onPick: () => { University.dropOut(); Tabs.update(); } }
      ]
    });
  }
};

Tabs.register({
  id: 'uni', icon: '🎓', title: 'University', order: 20,
  visible: () => !!S && !!S.uni && UniTab.STUDYING.indexOf(S.uni.status) >= 0,
  render: (el) => UniTab.render(el),
  refresh: (el) => UniTab.refresh(el)
});
