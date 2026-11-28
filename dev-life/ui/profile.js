'use strict';

// Dev Life — ui/profile.js: the hero's profile, a page like a CV (spec/career.md › Reputation; the 💼 tab's Profile
// view): the name, the age, the title and the company, the reputation as stars, Open to offers; the jobs from the
// newest with their years and how each ended; the education; the skills with their levels as dots; the portfolio
// (open source, apps, projects, freelance gigs, the thesis), the talks, the certificates and the achievements. A
// sheet of paper inside the tab. Owner: session 3 · track C (career UI). Contract: spec/contracts.md › UI; the data
// is sim/career.js's Career.profile().
//
//   Profile.render(el)            the profile into el (the 💼 tab's Profile view)

const Profile = {
  render(el) {
    const P = Career.profile();
    const esc = Glossary.esc;
    const C = CareerTab;
    const year = (h) => Cal.at(h).y;
    let stars = '';
    for (let i = 0; i < 5; i++) stars += '<i' + (i < P.stars ? '' : ' class="off"') + '>⭐</i>';
    const head = '<div class="pfHead"><div class="pfName">' + esc(P.name) + '</div>' +
      '<div class="pfSub">' + trh('{n} years old', { n: P.age }) + ' · ' + C.titleHtml(P.title) +
      (P.employed && P.company ? ' · ' + esc(P.company) : P.employed ? '' : ' · ' + trh('looking for a job')) + '</div>' +
      '<div class="pfRep"><span class="stars">' + stars + '</span> ' + trh('[[Reputation|reputation]]: how well people in the trade know you') + '</div>' +
      '<div class="pfOpen"><span>' + trh('Open to offers') + '</span><span class="seg"><button type="button" data-pf-open="1" aria-pressed="' + !!S.career.openToOffers + '">' +
      trh('On') + '</button><button type="button" data-pf-open="0" aria-pressed="' + !S.career.openToOffers + '">' + trh('Off') + '</button></span></div></div>';

    // the jobs, the newest first: the one now, then the history (a promotion is a line of its own)
    const jobs = [];
    if (S.job) jobs.push({ title: S.job.title, kind: S.job.kind, company: S.job.title === 'freelancer' ? null : S.job.company, from: S.job.titleSince || S.job.since, to: null, why: null });
    for (const h of P.history.slice().reverse()) jobs.push(h);
    const work = jobs.length ? jobs.map((j) => '<li><span class="pfYears">' + year(j.from) + '–' + (j.to === null ? esc(tr('now')) : year(j.to)) + '</span>' +
      '<span class="pfWhat"><b>' + C.titleHtml(j.title) + '</b>' + (j.company ? ' · ' + esc(j.company) : '') +
      '<small>' + C.kindIcon(j.kind) + ' ' + esc(C.kindName(j.kind)) + (j.why ? ' · ' + esc(C.whyName(j.why)) : '') + '</small></span></li>').join('')
      : '<li class="hint">' + trh('No jobs yet.') + '</li>';

    const d = P.diploma;
    let edu;
    if (d && d.degree === 'master') edu = trh("Master's degree, {y}", { y: d.year }) + (d.bachelor ? ' · ' + trh("Bachelor's degree, {y}", { y: d.bachelor }) : '');
    else if (d) edu = trh("Bachelor's degree, {y}", { y: d.year });
    else if (S.uni.status === 'dropped') edu = trh('Left the university without a diploma');
    else edu = trh('Studying');
    if (d && d.avg) edu += ' · ' + trh('average grade {n}', { n: fmtNum(d.avg, 2) });
    if (d && d.honours) edu += ' · ' + trh('with honours');

    const skills = P.skills.slice(0, 10).map((s) => {
      const sk = SKILLS.find((x) => x.id === s.id);
      let dots = '';
      for (let i = 1; i <= SKILL_MAX; i++) dots += '<i' + (i <= s.lvl ? ' class="on"' : '') + '></i>';
      return '<li><span>' + (sk ? sk.icon : '') + ' ' + esc(sk ? tr(sk.name) : s.id) + '</span><span class="pfDots" title="' + esc(tr(SKILL_LEVEL_NAMES[s.lvl] || '')) + '">' + dots + '</span>' +
        '<small>' + esc(tr(SKILL_LEVEL_NAMES[s.lvl] || '')) + '</small></li>';
    }).join('');

    const count = {};
    for (const p of P.portfolio) count[p.kind] = (count[p.kind] || 0) + 1;
    const KIND = { opensource: ['🛠️', 'Open-source work: {n}'], app: ['📱', 'Own apps: {n}'], project: ['📦', 'Projects: {n}'], gig: ['💻', 'Freelance gigs: {n}'],
      thesis: ['🎓', 'Thesis: {n}'], talk: ['🎤', 'Talks: {n}'] };
    const pf = Object.keys(count).map((k) => '<span class="pfChip">' + (KIND[k] ? KIND[k][0] + ' ' + trh(KIND[k][1], { n: count[k] }) : esc(k + ': ' + count[k])) + '</span>').join('');

    const talks = P.talks.map((t) => '<li>🎤 ' + trh('A talk, {date}', { date: fmtMonth(t.hour) }) + '</li>').join('');
    const certs = P.certificates.map((c) => {
      const sk = SKILLS.find((x) => x.id === c.skill);
      return '<li>🏅 ' + esc(sk ? tr(sk.name) : c.skill) + ' · ' + trh('level {n}', { n: c.level }) + ' · ' + esc(fmtMonth(c.hour)) + '</li>';
    }).join('');
    const ach = (S.goals && S.goals.achievements || []).map((id) => {
      const a = typeof ACHIEVEMENTS !== 'undefined' && ACHIEVEMENTS.find((x) => x.id === id);
      return a ? '<span class="pfChip">' + (a.icon || '🏆') + ' ' + esc(tr(a.name)) + '</span>' : '';
    }).join('');

    el.innerHTML = '<div class="cv paper">' + head +
      '<h4>' + trh('Work') + '</h4><ul class="pfJobs">' + work + '</ul>' +
      '<h4>' + trh('Education') + '</h4><p class="pfEdu">🎓 ' + edu + '</p>' +
      '<h4>' + trh('Skills') + '</h4><ul class="pfSkills">' + (skills || '<li class="hint">' + trh('Nothing yet.') + '</li>') + '</ul>' +
      '<h4>' + trh('[[Portfolio|portfolio]]') + '</h4><div class="pfChips">' + (pf || '<span class="hint">' + trh('Nothing yet: side projects fill it.') + '</span>') + '</div>' +
      (talks ? '<h4>' + trh('Talks') + '</h4><ul class="pfList">' + talks + '</ul>' : '') +
      (certs ? '<h4>' + trh('Certificates') + '</h4><ul class="pfList">' + certs + '</ul>' : '') +
      (ach ? '<h4>' + trh('Achievements') + '</h4><div class="pfChips">' + ach + '</div>' : '') +
      '</div>';
    el.querySelectorAll('[data-pf-open]').forEach((b) => b.addEventListener('click', () => { Career.setOpen(b.dataset.pfOpen === '1'); CareerTab.redraw(); }));
  }
};
