'use strict';

// Dev Life — ui/tabs/career.js: the 💼 Career tab (spec/career.md › The current job, Offers; spec/screens.md › The
// tabs), in place of 🎓 once the studies are over: four views on a switch — the job (its card: the title, the kind of
// company, the salary before tax and ≈ after tax, the hours and the overtime, where and the commute, the stack with
// the hero's levels, the equipment, stress, growth, novelty, stability, the perks, the team; the paid vacation days
// left and the sick pay, Career.vacationInfo — a freelancer's month after its own insurance and pension and its *none*;
// the performance and the
// next review, the latest review of this job, what moves the performance with where to change each part and the
// crunch's quick boost, the next title's conditions with ✓ / ✗; a promotion, a layoff or a notice to answer; Open to
// offers; Ask for a raise, Ask a colleague to mentor you, Quit, *Plan time off* (the card `time-off`: each trip says
// whether its days are paid), Go freelance; *If you quit: what next* beside them —
// the job search, freelance at its rate, the study, how long the money lasts (Career.quitOutlook), its numbers again in
// the quit card; *Study* — back to the university after dropping out, or a master's after the bachelor's
// (UniTab.studyHtml); the side project and the startup), the offers (Open to offers and the filter of the new ones;
// the offers waiting, each opening the comparison, ui/offer-compare.js; *Filtered out* with each one's reason; the
// vacancies board *Jobs to grow into* with what is missing and Apply, Offers.board / vacancy / boardApply; *Pay and
// skills by level* of the hero's directions, Offers.slices, linked with the chart; an interview in progress goes on in
// ui/interview.js), the profile (ui/profile.js) and the 📈 Market chart (ui/market-chart.js).
// It also holds the small helpers the other career screens share (the names of titles, kinds, overtime, where, the
// team, the equipment, a 0..1 number as a word, the stack's chips), so a job reads the same everywhere. Owner:
// session 3 · track C (career UI). Contract: spec/contracts.md › UI › Tabs; the numbers come from sim/career.js
// (Career.summary) and sim/offers.js.
//
//   registers the tab "career" (order 20, when the hero is not studying, or has a job or offers)
//   CareerTab.open(view?)        the tab at a view: 'job' | 'offers' | 'profile' | 'market'
//   CareerTab.redraw()           the open 💼 / 📚 tab drawn again (after an action on a card)
//   CareerTab.titleName(id) · titleHtml(id) · kindName(id) · kindIcon(id) · whereText(job) · whereHtml(job) ·
//   overtimeText(job) · teamName(t) · equipText(e) · equipHtml(e) · word01(v, kind) · stackHtml(stack) · perksHtml(perks) ·
//   money(n) · reviewWord(w) · whyName(why) · skillName(id)

const CareerTab = {
  VIEWS: ['job', 'offers', 'profile', 'market'],
  view: 'job',
  STUDYING: ['studying', 'leave'],

  // ---------- the shared words ----------

  title(id) { return typeof TITLES !== 'undefined' ? TITLES.find((t) => t.id === id) || null : null; },
  titleName(id) { const t = this.title(id); return t ? tr(t.name) : ''; },
  // the title as HTML with its term mark when the Dictionary has the word (junior, senior, CTO …)
  titleHtml(id) {
    const name = this.titleName(id);
    const g = typeof GLOSSARY !== 'undefined' ? GLOSSARY : {};
    return g[id] ? Glossary.html('[[' + name + '|' + id + ']]') : Glossary.esc(name);
  },
  kindName(id) { const k = COMPANY_KINDS[id]; return k ? tr(k.name) : ''; },
  kindIcon(id) { const k = COMPANY_KINDS[id]; return k ? k.icon : '💼'; },
  whereText(j) {
    if (!j) return '';
    let s = j.where === 'remote' ? tr('From home') : j.where === 'hybrid' ? tr('Hybrid: {n} days a week in the office', { n: j.officeDays || 3 })
      : tr('In the office, {n} days a week', { n: j.officeDays || 5 });
    if (j.abroad) s += ' · ' + tr('abroad');
    return s;
  },
  whereHtml(j) {
    if (!j) return '';
    const abroad = j.abroad ? ' · ' + trh('abroad') : '';
    if (j.where === 'remote') return trh('From home ([[remote]])') + abroad;
    if (j.where === 'hybrid') return trh('[[Hybrid|hybrid]]: {n} days a week in the office', { n: j.officeDays || 3 }) + abroad;
    return trh('In the office, {n} days a week', { n: j.officeDays || 5 }) + abroad;
  },
  overtimeText(j) {
    if (!j) return '';
    const o = { none: tr('no overtime'), sometimes: tr('overtime sometimes'), often: tr('overtime often'), crunch: tr('crunch before deadlines') }[j.overtime] || '';
    return j.overtime !== 'none' && j.overtimePaid ? o + ' · ' + tr('paid') : o;
  },
  teamName(t) { return ({ friendly: tr('a friendly team'), tense: tr('a tense team'), distributed: tr('a team spread over many places') })[t] || ''; },
  tierName(t) { return ({ weak: tr('weak'), good: tr('good'), top: tr('top') })[t] || ''; },
  equipText(e) {
    if (!e) return '';
    if (e.kind === 'byod') return e.minRamGB ? tr('Your own computer, at least {n} GB of memory', { n: e.minRamGB }) : tr('Your own computer');
    const s = e.kind === 'desktop' ? tr('An office computer: {tier}', { tier: this.tierName(e.tier) }) : tr('A company laptop: {tier}', { tier: this.tierName(e.tier) });
    return e.model ? s + ' (' + e.model + ')' : s;
  },
  equipHtml(e) {
    if (!e) return '';
    if (e.kind === 'byod') return e.minRamGB ? trh('Your own computer ([[BYOD|byod]]), at least {n} GB of memory', { n: e.minRamGB }) : trh('Your own computer ([[BYOD|byod]])');
    if (e.kind === 'laptop') return trh('A [[company laptop|company-laptop]]: {tier}', { tier: this.tierName(e.tier) }) + (e.model ? ' (' + Glossary.esc(e.model) + ')' : '');
    return Glossary.esc(this.equipText(e));
  },
  // a 0..1 number of a job (stress, growth, novelty, stability) as a plain word; stability runs high (a startup's 0.6
  // is a real risk), so it has its own steps
  word01(v, kind) {
    const [hi, mid] = kind === 'stability' ? [0.9, 0.78] : [0.62, 0.38];
    return v >= hi ? tr('high') : v >= mid ? tr('medium') : tr('low');
  },
  money(n) { return '🪙 ' + Glossary.esc(fmtMoney(Math.round(n || 0))); },
  skill(id) { return SKILLS.find((s) => s.id === id) || null; },
  skillName(id) { const s = this.skill(id); return s ? tr(s.name) : id; },
  lvl(id) { return S.skills[id] ? S.skills[id].lvl : 0; },
  // the stack's skills as chips: the level asked, ✓ / ✗ by the hero's own
  stackHtml(stack) {
    return '<span class="ckStack">' + (stack || []).map((s) => {
      const sk = this.skill(s.skill);
      const have = this.lvl(s.skill);
      const ok = have >= s.min;
      return '<span class="ckSkill ' + (ok ? 'ok' : 'no') + '" title="' + Glossary.esc(tr('{skill} {need} — you have {have}', { skill: this.skillName(s.skill), need: s.min, have })) + '">' +
        (sk ? sk.icon : '') + ' ' + Glossary.esc(this.skillName(s.skill)) + ' <b>' + s.min + '</b> ' + (ok ? '✓' : '✗') + '</span>';
    }).join('') + '</span>';
  },
  perksHtml(perks) {
    if (!perks || !perks.length) return Glossary.esc(tr('none'));
    return perks.map((p) => { const d = PERKS[p]; return d ? '<span class="ckPerk">' + d.icon + ' ' + Glossary.esc(tr(d.name)) + '</span>' : ''; }).join(' ');
  },
  weeks(n) { return n === 1 ? tr('1 week') : tr('{n} weeks', { n }); },
  reviewWord(w) { return ({ great: tr('great'), good: tr('good'), ok: tr('fine'), improve: tr("let's improve") })[w] || ''; },
  // why a job of the history ended
  whyName(why) {
    return ({ promoted: tr('promoted'), left: tr('left for a new job'), quit: tr('quit'), 'let go': tr('let go after reviews'), 'laid off': tr('laid off'),
      package: tr('took the layoff package'), freelance: tr('went freelance'), sold: tr('the startup was bought'), closed: tr('the startup closed') })[why] || '';
  },
  studying() { return !!S && this.STUDYING.indexOf(S.uni.status) >= 0; },

  // ---------- the tab ----------

  open(view) {
    const changed = view && this.VIEWS.indexOf(view) >= 0 && view !== this.view;
    if (view && this.VIEWS.indexOf(view) >= 0) this.view = view;
    if (Tabs.current === 'career') { Tabs.rerender(); if (changed) Tabs.body.scrollTop = 0; } else Tabs.open('career');
  },
  redraw() {
    if (typeof Tabs.update === 'function') Tabs.update();
    if (Tabs.current === 'career' || Tabs.current === 'learn') Tabs.rerender();
  },
  // the signature of what the open view shows: drawn again only when it changes
  key() {
    const J = S.job, C = S.career;
    const base = [I18N.lang, this.view, C.offers.map((o) => o.id + ':' + o.salary + o.where + o.kept + o.prep + o.countered).join(), !!C.interview, C.openToOffers,
      S.uni.status, S.uni.back, S.uni.master];
    if (this.view === 'job') {
      base.push(J ? [J.id, J.title, J.salary, J.hours, J.stress, Math.round(J.performance), J.nextReview, Math.round(J.billed || 0)] : null, C.notice, C.promotion,
        C.layoff, C.unemployed, C.raiseAsked, C.startup, C.side ? [C.side.kind, C.side.users, C.side.gig, C.side.launched, C.side.income] : null,
        S.routine.choices.side, S.routine.plans.weekday.side, S.routine.plans.weekend.side, C.portfolio.length,
        S.routine.plans.weekday.work, Math.round((S.calc.focus || 0) * 50), S.people.mentor, !!S.flags.mentorDana, C.mentorAsk, C.reviews.length,
        J ? Math.floor((S.hour - (J.titleSince || J.since)) / 730) : null, SKILL_IDS.map((id) => (S.skills[id] ? S.skills[id].lvl : 0)).join(''));
    } else if (this.view === 'profile') base.push(C.history.length, C.portfolio.length, Math.round(C.reputation), J && J.title, S.learn.certificates.length);
    else if (this.view === 'market') base.push(Cal.ym(S.hour));
    else base.push(Cal.dayOfHour(S.hour), C.filter, (C.filtered || []).map((o) => o.id).join(), C.board ? [C.board.ym, C.board.list.map((v) => v.applied).join()] : null,
      J ? [J.id, J.title, J.salary] : null, this.sliceSkill, SKILL_IDS.map((id) => (S.skills[id] ? S.skills[id].lvl : 0)).join(''));
    return JSON.stringify(base);
  },

  render(el) {
    this.drawn = this.key();
    const esc = Glossary.esc;
    const n = S.career.offers.length;
    const names = { job: tr('Job'), offers: n ? tr('Offers ({n})', { n }) : tr('Offers'), profile: tr('Profile'), market: tr('Market') };
    el.innerHTML = '<div class="seg wide ckViews">' + this.VIEWS.map((v) =>
      '<button type="button" data-view="' + v + '" aria-pressed="' + (this.view === v) + '">' + esc(names[v]) + '</button>').join('') + '</div><div class="ckBody"></div>';
    const body = el.querySelector('.ckBody');
    if (this.view === 'offers') this.renderOffers(body);
    else if (this.view === 'profile') Profile.render(body);
    else if (this.view === 'market') MarketChart.render(body);
    else this.renderJob(body);
    el.querySelectorAll('[data-view]').forEach((b) => b.addEventListener('click', () => {
      this.view = b.dataset.view;
      this.render(el);
      el.scrollTop = 0;
    }));
  },
  refresh(el) { if (this.key() !== this.drawn) this.render(el); },

  // ---------- the job ----------

  renderJob(el) {
    const sum = Career.summary();
    const J = sum.job, C = S.career;
    const esc = Glossary.esc;
    let h = this.interviewHtml();
    if (C.layoff && J) h += this.layoffHtml(C.layoff, J);
    if (C.promotion && J) h += this.promotionHtml(C.promotion, J);
    h += '<h3>' + trh('Your job') + '</h3>';
    if (J) h += this.jobCard(J, sum) + '<h3>' + trh('How it goes') + '</h3>' + this.perfHtml(J, sum) + this.promoHtml(J);
    else {
      h += '<div class="tCard"><p class="ckNone">' + trh('No job right now.') + '</p>';
      const U = C.unemployed;
      if (U) {
        h += '<div class="tRow"><span>' + trh('Between jobs since') + '</span><b>' + esc(fmtDate(U.since)) + '</b></div>';
        if (U.benefit && U.until && U.until > S.hour) h += '<div class="tRow"><span>' + trh('[[Unemployment money|unemployment-money]]') + '</span><b>' +
          this.money(U.benefit) + ' ' + trh('a month') + '</b></div><div class="tRow"><span>' + trh('Until') + '</span><b>' + esc(fmtDate(U.until)) + '</b></div>';
      }
      h += '<p class="hint">' + (C.openToOffers ? trh('Offers come every few weeks. A free time between jobs is good for learning or rest.')
        : trh('Open to offers is off: offers do not come now. A free time between jobs is good for learning or rest.')) + '</p></div>';
    }
    if (C.notice && J) h += '<div class="note warm ckNote">' + trh('You gave notice: your last day is {date}.', { date: fmtDate(C.notice) }) +
      ' <button type="button" class="ghost small" data-stay>' + trh('Stay after all') + '</button></div>';
    h += '<h3>' + trh('New offers') + '</h3><div class="tCard ckOpen"><div class="tRow"><span>' + trh('Open to offers') + '</span>' +
      '<span class="seg"><button type="button" data-open="1" aria-pressed="' + !!C.openToOffers + '">' + trh('On') + '</button>' +
      '<button type="button" data-open="0" aria-pressed="' + !C.openToOffers + '">' + trh('Off') + '</button></span></div>' +
      '<p class="hint">' + (C.openToOffers ? trh('An offer every few weeks. Each interview takes an evening.') : trh('Off: only a rare call from a [[recruiter]] when people know you.')) + '</p>' +
      (sum.offers.length ? '<button type="button" class="ghost small" data-goview="offers">' + trh('Offers waiting: {n}', { n: sum.offers.length }) + ' →</button>' : '') + '</div>';
    if (J) h += this.actionsHtml(J, sum) + this.afterHtml();
    // back to the university after dropping out, or a master's after the bachelor's (ui/tabs/uni.js builds it)
    h += UniTab.studyHtml();
    h += this.sideHtml(C);
    el.innerHTML = h;
    this.wireJob(el);
    UniTab.wireStudy(el, () => this.redraw());
  },

  interviewHtml() {
    const I = S.career.interview;
    const o = I && Offers.find(I.offer);
    return o ? '<button type="button" class="tCard ckAlert ckGo" data-interview>' + trh('Your interview at {company} is waiting', { company: o.company }) + ' →</button>' : '';
  },

  jobCard(J, sum) {
    const esc = Glossary.esc;
    const row = (label, value) => '<div class="tRow"><span>' + label + '</span><b>' + value + '</b></div>';
    const freelance = J.title === 'freelancer';
    const commute = Offers.commuteWeek(J);
    let h = '<div class="tCard ckJob"><div class="ckJobHead"><span class="ckKind">' + this.kindIcon(J.kind) + '</span><div>' +
      '<div class="ckJobTitle">' + this.titleHtml(J.title) + '</div>' +
      '<div class="ckJobCo">' + (freelance ? trh('Working for yourself') : esc(J.company) + ' · ' + esc(this.kindName(J.kind))) + '</div>' +
      '<div class="ckJobSince">' + trh('Since {date}', { date: fmtMonth(J.titleSince || J.since) }) + '</div></div></div>';
    if (freelance) {
      h += row(trh('Your rate'), this.money(J.rate || 0) + ' ' + trh('an hour'));
      h += row(trh('Paid hours this month'), esc(fmtNum(Math.round(J.billed || 0))));
      const fl = typeof Career.freelanceGross === 'function' ? Career.freelanceGross() : null;
      if (fl) {
        const cover = Career.coverMonth(fl.gross);
        h += row(trh('A month at this pace, before tax'), '≈ ' + this.money(fl.gross)) +
          '<p class="hint small">' + trh('About {p} % of your {h} work hours a month are paid by clients.', { p: Math.round(fl.paid * 100), h: fmtNum(fl.hours) }) + '</p>' +
          row(trh('Own insurance and [[pension|pension]]'), '−' + this.money(cover) + ' ' + trh('a month')) +
          row(trh('Left after tax and them'), '≈ ' + this.money(Money.net(fl.gross) - cover));
      }
    } else {
      h += row(trh('[[Salary|salary]] before tax'), this.money(J.salary) + ' ' + trh('a month'));
      h += row(trh('After tax ([[net salary|net-salary]])'), '≈ ' + this.money(sum.net));
    }
    h += this.daysOffRows(J);
    h += row(trh('Hours'), trh('{n} h a day', { n: J.hours }) + ' · ' + esc(this.overtimeText(J)));
    h += row(trh('Where'), this.whereHtml(J));
    if (J.where !== 'remote') h += row(trh('[[Commute|commute]]'), '🚌 ' + trh('{n} h a week', { n: fmtNum(commute, commute % 1 ? 1 : 0) }));
    h += '<div class="tRow ckStackRow"><span>' + trh('[[Stack|stack]]') + '</span>' + this.stackHtml(J.stack) + '</div>';
    h += row(trh('Equipment'), this.equipHtml(J.equipment));
    h += '<div class="ckGauges">' + this.gauge('🧘', tr('Stress'), J.stress, true) + this.gauge('📈', tr('Growth'), J.growth) +
      this.gauge('✨', tr('New things'), J.novelty) + this.gauge('🛡️', tr('Stability'), J.stability, false, 'stability') + '</div>';
    h += '<div class="tRow ckPerks"><span>' + trh('Perks') + '</span><b>' + this.perksHtml(J.perks) + '</b></div>';
    h += row(trh('Team'), esc(this.teamName(J.team)));
    return h + '</div>';
  },
  // paid vacation and sick pay (Career.vacationInfo): an employee's days left this year and the sick pay's rule; a
  // freelancer has neither (every day off is pay not earned)
  daysOffRows(J) {
    const V = typeof Career.vacationInfo === 'function' ? Career.vacationInfo() : null;
    if (!V) return '';
    const row = (label, value) => '<div class="tRow"><span>' + label + '</span><b>' + value + '</b></div>';
    if (V.who === 'freelancer') return row(trh('[[Paid vacation|paid-vacation]]'), trh('none')) + row(trh('[[Sick pay|sick-pay]]'), trh('none')) +
      '<p class="hint small">' + trh('A day off or a day in bed bills no hours: no pay for it.') + '</p>';
    if (V.who !== 'employee') return '';
    return row(trh('[[Paid vacation|paid-vacation]]'), trh('{left} of {n} days left this year', { left: V.left, n: V.allowance })) +
      row(trh('[[Sick pay|sick-pay]]'), trh('{p} % from the second day', { p: Math.round(SICK_PAY * 100) })) +
      '<p class="hint small">' + trh('Days off above them are unpaid: their pay comes off the next salary.') + '</p>';
  },
  // *Plan time off*: the trips' card (data/events.js › time-off), each choice saying whether its days are paid
  timeOffHtml() {
    const V = typeof Career.vacationInfo === 'function' ? Career.vacationInfo() : null;
    if (!V || (V.who !== 'employee' && V.who !== 'freelancer')) return '';
    const sp = S.routine.special, away = !!sp && S.hour < sp.until && ['vacation', 'sick', 'recovery'].indexOf(sp.kind) >= 0;
    const busy = away || Events.pending('time-off');
    const note = away ? trh('You are off work now.') : V.who === 'employee' ? trh('{left} of {n} paid days left this year', { left: V.left, n: V.allowance })
      : trh('No paid days off: a day away bills no hours');
    return '<button type="button" class="ghost ckPick" data-timeoff' + (busy ? ' disabled' : '') + '><b>🏖️ ' + trh('Plan time off') + '</b><small>' + note + '</small></button>';
  },
  // a small bar with its word; invert: high is bad (stress)
  gauge(icon, name, v, invert, kind) {
    const x = Math.max(0, Math.min(1, v || 0));
    const w = this.word01(x, kind);
    const cls = w === tr('medium') ? 'mid' : (w === tr('high')) !== !!invert ? 'hi' : 'lo';
    return '<div class="ckGauge ' + cls + '"><span>' + icon + ' ' + Glossary.esc(name) + '</span><span class="bar"><i style="width:' + Math.round(x * 100) + '%"></i></span>' +
      '<em>' + Glossary.esc(w) + '</em></div>';
  },

  perfHtml(J, sum) {
    const esc = Glossary.esc;
    if (J.title === 'freelancer' || J.title === 'founder') {
      const st = sum.startup;
      return '<div class="tCard">' + (st ? '<div class="tRow"><span>' + trh('Your startup: year {n}', { n: st.turn + 1 }) + '</span><b>' +
        (st.sale ? trh('A buyer waits for your answer') : trh('Next big news: {date}', { date: fmtMonth(st.next) })) + '</b></div>' : '') +
        '<p class="hint">' + (J.title === 'founder' ? trh('No reviews: the investors and the users decide.') + ' ' +
          trh('Once a year a card tells how it goes: investors, a new idea, a buyer (you decide whether to sell) or the end.')
          : trh('No reviews: your clients decide. More skill, a higher rate.')) + '</p></div>';
    }
    const p = Math.max(0, Math.min(100, sum.perf || 0));
    // only the latest review of this job: the older ones and the last job's say nothing about now
    const last = (sum.reviews || []).filter((r) => r.h >= J.since).slice(-1)[0];
    const lastHtml = last ? '<div class="ckRevs"><span class="hint small">' + trh('Last [[review]]') + ' · ' + esc(fmtMonth(last.h)) + '</span>' +
      '<span class="ckRev ' + last.result + '">' + esc(this.reviewWord(last.result)) + (last.raise ? ' <small>' + esc(fmtDelta(last.raise)) + '</small>' : '') + '</span></div>' : '';
    return '<div class="tCard ckPerf"><div class="tRow"><span>' + trh('[[Performance|performance]]') + '</span><b class="ckWord ' + sum.word + '">' + esc(this.reviewWord(sum.word)) + '</b></div>' +
      '<div class="bar ckPerfBar ' + sum.word + '"><i style="width:' + Math.round(p) + '%"></i></div>' +
      (sum.nextReview ? '<div class="tRow"><span>' + trh('Next [[review]]') + '</span><b>📅 ' + esc(fmtDate(sum.nextReview)) + '</b></div>' : '') +
      lastHtml + this.perfWhyHtml(J, p) + '</div>';
  },

  // what moves the performance (Career.perfInfo), each part with where to change it, and the crunch's quick boost
  perfWhyHtml(J, p) {
    const P = typeof Career.perfInfo === 'function' ? Career.perfInfo() : null;
    if (!P) return '<p class="hint">' + trh('A [[raise]] or a [[promotion]] comes at a good review.') + '</p>';
    const esc = Glossary.esc;
    const x = (v) => '×' + fmtNum(v, 2);
    const cls = (v, one) => (v > one + 0.005 ? 'up' : v < one - 0.005 ? 'down' : '');
    const part = (label, value, c, hint) => '<div class="ckFactor"><div class="tRow"><span>' + label + '</span><b class="' + c + '">' + esc(value) + '</b></div>' +
      '<p class="hint small">' + hint + '</p></div>';
    const t = Math.round(P.target);
    const arrow = t > p + 1 ? '▲' : t < p - 1 ? '▼' : '–';
    let h = '<div class="tRow ckGoal"><span>' + trh('Where it is going') + '</span><b class="ckWord ' + P.word + '">' + arrow + ' ' + t + ' · ' + esc(this.reviewWord(P.word)) + '</b></div>' +
      '<p class="hint">' + trh('Every work hour moves it a little toward this number. A good review needs 70, a great one 85. What makes the number:') + '</p>';
    const meter = (id) => { const m = METERS.find((z) => z.id === id); return m ? m.icon + ' ' + tr(m.name) : id; };
    let fh = trh('Made of Energy, Rest and Calm: sleep, rest and fewer worries in the 🗓️ Day plan. A good desk, computer and a quiet home add more (🛒 Purchases).');
    if (P.lowValue < 50) fh += ' ' + trh('Lowest now: {meter} {n}.', { meter: meter(P.low), n: P.lowValue });
    if (!P.own) fh += ' ' + trh("Your own computer does not count at work: you use the company's.");
    h += part('🎯 ' + trh('Focus at work'), x(P.focus), cls(P.focus, 1), fh);
    const short = P.stack.some((s) => s.have < s.min);
    h += part('🧩 ' + trh('Your skills for the job'), x(P.fit), cls(P.fit, 1), this.stackHtml(J.stack) + ' ' +
      (short ? trh('A skill below the level asked slows you down. Put it in focus in 📚 Learn.') : trh('Your skills fit the job. A level above what is asked adds a little more.')));
    if (P.ai !== null) h += part('🤖 ' + trh('AI tools'), x(P.ai), cls(P.ai, 1), trh('AI helpers do part of the work. Learn AI tools in 📚 Learn.'));
    if (Math.abs(P.equip - 1) > 0.005) h += part('💻 ' + trh('The computer you work on'), x(P.equip), cls(P.equip, 1),
      P.equip < 1 ? trh('It is weak and slows you a little. Another job may give a better one.') : trh('A top machine: it helps a little.'));
    const pts = Math.round(P.otPts);
    const otText = P.otExpected ? trh('The team expects {e} h of [[overtime|overtime]] a weekday; you do {o} h.', { e: fmtNum(P.otExpected, P.otExpected % 1 ? 1 : 0), o: fmtNum(P.ot, P.ot % 1 ? 1 : 0) })
      : trh('No [[overtime|overtime]] is expected here; you do {o} h a weekday.', { o: fmtNum(P.ot, P.ot % 1 ? 1 : 0) });
    // the advice follows the plan as it is now: nothing asks for hours the plan already has
    const otFull = pts >= PERF_OVERTIME_MAX || P.ot >= OVERTIME_MAX_H - 1e-9;
    h += part('⏰ ' + trh('Overtime'), (pts > 0 ? '+' : pts < 0 ? '−' : '') + Math.abs(pts), pts > 0 ? 'up' : pts < 0 ? 'down' : '',
      otText + ' ' + (otFull ? trh('Your overtime already gives all it can (+{max}). More hours would only cost sleep and Calm.', { max: PERF_OVERTIME_MAX })
        : trh('Move Work above {core} h in the 🗓️ Day plan: each extra hour adds points, up to +{max}.', { core: fmtNum(P.core, P.core % 1 ? 1 : 0), max: PERF_OVERTIME_MAX })));
    h += part('📅 ' + trh('Time in this title'), '+' + fmtNum(P.tenure, 1), P.tenure > 0.05 ? 'up' : '',
      trh('Knowing the job: it grows by itself, up to +{n} after a few years.', { n: P.tenureMax }));
    const crunchOt = (ROUTINE_PRESETS.crunch && ROUTINE_PRESETS.crunch.weekday.overtime) || 3;
    const crunching = S.routine.preset === 'crunch' || P.ot >= crunchOt - 1e-9;
    h += '<p class="note warm ckCrunch">' + (crunching
      ? trh('You are working {n} h of overtime a weekday now, like the ready plan Crunch. Performance climbs fast, but sleep, Rest, Calm, friends and family pay for it. Weeks of it lead to [[burnout|burnout]]: after the review go back to Balanced.', { n: fmtNum(P.ot, P.ot % 1 ? 1 : 0) })
      : trh('A quick boost: the ready plan Crunch in the 🗓️ Day tab gives 3 h of overtime a weekday. Performance climbs fast, but sleep, Rest, Calm, friends and family pay for it. Weeks of it lead to [[burnout|burnout]]: use it before a review, then go back to Balanced.')) + '</p>' +
      '<div class="btnRow"><button type="button" class="ghost small" data-day>' + trh('Open the day plan') + ' →</button></div>';
    return h;
  },

  // the next title: its conditions from the sim (Career.promoInfo), each with ✓ / ✗ and the hero's number
  promoHtml(J) {
    const I = typeof Career.promoInfo === 'function' ? Career.promoInfo() : null;
    if (!I || !I.options.length) return '';
    const esc = Glossary.esc;
    const line = (r) => {
      let t;
      if (r.id === 'months') t = trh('Time as {title}: {have} of {need} months', { title: this.titleName(I.title), have: r.have, need: r.need });
      else if (r.id === 'years') t = trh('Work experience: {have} of {need} years', { have: fmtNum(r.have, r.have % 1 ? 1 : 0), need: fmtNum(r.need, r.need % 1 ? 1 : 0) });
      else if (r.id === 'perf') t = trh('[[Performance|performance]] at a review: {need} or more (now {have})', { need: r.need, have: r.have });
      else if (r.skill === I.main) t = trh('{skill}, your main skill at work: level {have} of {need}', { skill: this.skillName(r.skill), have: r.have, need: r.need });
      else t = trh('{skill}: level {have} of {need}', { skill: this.skillName(r.skill), have: r.have, need: r.need });
      return '<li class="' + (r.ok ? 'ok' : 'no') + '">' + (r.ok ? '✓ ' : '✗ ') + t + '</li>';
    };
    return '<h3>' + trh('The next step') + '</h3>' + I.options.map((o) => '<div class="tCard ckNext"><b>⭐ ' + trh('How to become {title}', { title: this.titleName(o.id) }) + '</b>' +
      '<ul class="ckNeeds">' + o.rows.map(line).join('') + '</ul><p class="hint">' +
      (o.ready ? trh('Everything is ready: a review with this performance offers the [[promotion|promotion]].') + (I.nextReview ? ' ' + trh('Next [[review]]') + ': ' + esc(fmtDate(I.nextReview)) + '.' : '')
        : trh('When every line has ✓, a good review offers the [[promotion|promotion]]. Skills grow in 📚 Learn; each great review counts as half a year more work.')) +
      ' ' + trh('Another company may offer this title sooner, once your skills fit it.') + '</p></div>').join('');
  },

  promotionHtml(P, J) {
    const duty = {
      middle: () => tr('Harder tasks on your own.'), senior: () => tr('The hardest tasks, and helping the others.'),
      lead: () => tr('Fewer hours of code, more time with people: Spark ▼, Leadership ▲▲.'),
      architect: () => tr('Big designs and advice to many teams: Fundamentals and Leadership grow.'),
      staff: () => tr('The hardest problems of the whole company.'), manager: () => tr('Almost no code: people, plans and meetings.'),
      head: () => tr('Many teams and their managers.'), cto: () => tr('The whole technology of the company.')
    };
    const opts = (P.options || []).map((id) => '<button type="button" class="ghost ckPick" data-promote="' + id + '"><b>' + trh('Become {title}', { title: this.titleName(id) }) + '</b>' +
      (duty[id] ? '<small>' + Glossary.esc(duty[id]()) + '</small>' : '') + '</button>').join('');
    return '<div class="tCard ckAlert"><b>⭐ ' + trh('A [[promotion]] is offered!') + '</b><p class="hint">' +
      trh('A higher title and a bigger salary. New duties come with it.') + '</p><div class="ckChoices">' + opts +
      '<button type="button" class="ghost ckPick" data-nopromo><b>' + trh('Stay as {title}', { title: this.titleName(J.title) }) + '</b></button></div></div>';
  },
  layoffHtml(L, J) {
    return '<div class="tCard ckAlert"><b>⚠️ ' + trh('[[Layoffs|layoff]] at {company}', { company: J.company }) + '</b><p class="hint">' +
      trh('The company lets many people go to save money. It is not about you.') + '</p><div class="ckChoices">' +
      '<button type="button" class="ghost ckPick" data-layoff="stay"><b>' + trh('Stay with more work') + '</b><small>' + trh('The same pay, more stress') + '</small></button>' +
      '<button type="button" class="ghost ckPick" data-layoff="package"><b>' + trh('Take the package') + '</b><small>' +
      trh('About {n} after tax, then look for a new job', { n: fmtMoney(Money.net(J.salary) * (L.package / Math.max(1, J.salary))) }) + '</small></button></div></div>';
  },

  actionsHtml(J, sum) {
    const C = S.career;
    const out = J.title === 'freelancer' || J.title === 'founder';
    const canFree = J.title !== 'freelancer' && S.hour >= Cal.parse(FREELANCE_FROM);
    const M = typeof Career.mentor === 'function' ? Career.mentor() : null;
    const mentor = !M || out || M.who ? '' : '<button type="button" class="ghost ckPick" data-mentor' + (M.can ? '' : ' disabled') + '><b>🧑 ' + trh('Ask a colleague to mentor you') + '</b>' +
      '<small>' + (M.can ? trh('An experienced colleague helps you learn faster. Chance: {p}.', { p: Why.chanceWord(M.chance) }) : trh(M.why)) + '</small></button>';
    return '<h3>' + trh('Your moves') + '</h3><div class="ckActions">' + mentor +
      (out ? '' : '<button type="button" class="ghost ckPick" data-raise' + (sum.canAskRaise ? '' : ' disabled') + '><b>💬 ' + trh('Ask for a raise') + '</b>' +
        '<small>' + (sum.canAskRaise ? trh('Once a year. An offer in hand helps.') : trh('Already asked this year.')) + '</small></button>') +
      (C.notice ? '' : '<button type="button" class="ghost ckPick" data-quit><b>' + trh('Quit') + '</b><small>' + trh('A month of notice, then free time') + '</small></button>') +
      this.timeOffHtml() +
      (canFree ? '<button type="button" class="ghost ckPick" data-freelance><b>💻 ' + trh('Go freelance') + '</b><small>' + trh('Your own clients, your own hours') + '</small></button>' : '') +
      '</div>';
  },

  // what comes after quitting, beside Quit (Career.quitOutlook): the last day, the job search without a job, freelance
  // at the rate it would start at, the study, and how long the money lasts; folded, its key numbers in the summary
  afterHtml() {
    const Q = typeof Career.quitOutlook === 'function' ? Career.quitOutlook() : null;
    if (!Q) return '';
    const esc = Glossary.esc;
    const row = (label, value) => '<div class="tRow"><span>' + label + '</span><b>' + value + '</b></div>';
    const months = (n) => fmtNum(n, n < 10 && n % 1 ? 1 : 0);
    const sumUp = [];
    let h = row(trh('Your last day'), esc(fmtDate(Q.last)) + ' <small>' + (S.career.notice ? trh('you gave notice') : trh('after a month of notice')) + '</small>');
    const O = Q.job;
    if (O) {
      sumUp.push(trh('a job in ≈ {time}', { time: this.weeks(O.weeks) }));
      h += '<div class="ckAfterHead">🔎 ' + trh('Look for a new job') + '</div>' +
        row(trh('Job offers'), trh('one every ≈ {n} days', { n: O.every })) +
        row(trh('An interview: the chance'), UniTab.chanceHtml(O.p)) +
        (S.uni.diploma ? '' : row(trh('With a [[diploma|diploma]]'), UniTab.chanceHtml(O.pDiploma))) +
        row(trh('Pay as {title}', { title: this.titleName(O.title) }), this.money(O.salary[0]) + '–' + esc(fmtMoney(O.salary[1])) + ' <small>' + trh('before tax') + '</small>') +
        row(trh('A job in about'), Glossary.esc(this.weeks(O.weeks)));
    }
    const F = Q.freelance;
    if (F && F.from) h += '<div class="ckAfterHead">💻 ' + trh('Work for yourself ([[freelance]])') + '</div><p class="hint">' + trh('Possible from {date}.', { date: fmtMonth(F.from) }) + '</p>';
    else if (F) {
      sumUp.push(trh('freelance ≈ {n} a month', { n: fmtMoney(F.gross) }));
      h += '<div class="ckAfterHead">💻 ' + trh('Work for yourself ([[freelance]])') + '</div>' +
        row(trh('Your rate'), this.money(F.rate) + ' ' + trh('an hour')) +
        row(trh('A month at your day plan, before tax'), '≈ ' + this.money(F.gross) + ' <small>' + trh('≈ {n} after tax', { n: fmtMoney(F.net) }) + '</small>') +
        row(trh('Own insurance and [[pension|pension]]'), '−' + this.money(F.cover) + ' ' + trh('a month')) +
        row(trh('Left after tax and them'), '≈ ' + this.money(F.take)) +
        row(trh('[[Paid vacation|paid-vacation]] · [[Sick pay|sick-pay]]'), trh('none')) +
        '<p class="hint small">' + trh('About {p} % of your {h} work hours a month are paid by clients.', { p: Math.round(F.paid * 100), h: fmtNum(F.hours) }) + ' ' +
        trh('A month can be more or less: clients come and go. A day off or a day in bed bills no hours.') + '</p>';
    }
    if (Q.study) h += '<div class="ckAfterHead">🎓 ' + (Q.study.kind === 'back' ? trh('Back to the university') : trh("A [[master's degree|master]]")) + '</div>' +
      '<p class="hint">' + trh('Full time from {date}: the Study card below.', { date: fmtDate(Q.study.at) }) + '</p>';
    sumUp.push(trh('money for ≈ {n} months', { n: months(Q.months) }));
    h += '<div class="ckAfterHead">🌿 ' + trh('Rest and learn for a while') + '</div>' +
      row(trh('Your money'), this.money(Q.money) + ' <small>' + trh('account, savings and fund') + '</small>') +
      row(trh('A month costs you'), '≈ ' + this.money(Q.spend)) +
      row(trh('It lasts'), trh('≈ {n} months', { n: months(Q.months) }));
    h += '<p class="hint">' + trh('After quitting there is no [[unemployment money|unemployment-money]]. These numbers come from your skills, your name and the job market now.') + '</p>';
    return '<details class="tCard ckAfter"' + (this.afterOpen ? ' open' : '') + '><summary><b>' + trh('If you quit: what next') + '</b><small>' + sumUp.join(' · ') + '</small></summary>' + h + '</details>';
  },

  sideHtml(C) {
    const s = C.side;
    const kind = S.routine.choices.side;
    const names = { opensource: tr('Open source'), app: tr('Own app'), freelance: tr('Freelance gigs'), blog: tr('Blog and videos') };
    const esc = Glossary.esc;
    const hours = (S.routine.plans.weekday.side || 0) * 5 + (S.routine.plans.weekend.side || 0) * 2;
    let h = '<h3>' + trh('Side project') + '</h3><div class="tCard">' +
      '<div class="tRow"><span>🛠️ ' + esc(names[kind] || tr('none')) + '</span><b>' + trh('{n} h a week', { n: fmtNum(hours, hours % 1 ? 1 : 0) }) + '</b></div>';
    if (s && s.kind === 'app' && s.launched) h += '<div class="tRow"><span>' + trh('Users') + '</span><b>' + esc(fmtNum(s.users || 0)) + '</b></div>';
    if (s && s.income) h += '<div class="tRow"><span>' + trh('Income') + '</span><b>' + this.money(s.income) + ' ' + trh('a month') + '</b></div>';
    if (s && s.gig) h += '<div class="tRow"><span>' + trh('A [[freelance]] gig') + '</span><b>' + this.money(s.gig.fee) + ' · ' + trh('{n} h', { n: Math.round(s.gig.hours) }) + '</b></div>';
    h += '<div class="tRow"><span>' + trh('[[Portfolio|portfolio]]') + '</span><b>' + trh('{n} things done', { n: C.portfolio.length }) + '</b></div>' +
      '<p class="hint">' + (hours ? trh('Side hours grow your portfolio and your name.') : trh('No side hours in your day plan.')) + '</p>' +
      '<button type="button" class="ghost small" data-day>' + trh('Change it in the day plan') + ' →</button></div>';
    return h;
  },

  wireJob(el) {
    const on = (sel, fn) => el.querySelectorAll(sel).forEach((b) => b.addEventListener('click', () => fn(b)));
    on('[data-open]', (b) => { Career.setOpen(b.dataset.open === '1'); this.redraw(); });
    on('[data-goview]', (b) => this.open(b.dataset.goview));
    on('[data-interview]', () => InterviewUI.open());
    on('[data-stay]', () => { Career.stay(); this.redraw(); });
    on('[data-promote]', (b) => { Career.promote(b.dataset.promote); HUD.banner('Promoted to {title}', { title: this.titleName(b.dataset.promote) }); this.redraw(); });
    on('[data-nopromo]', () => { Career.declinePromotion(); this.redraw(); });
    on('[data-layoff]', (b) => { Career.layoffChoice(b.dataset.layoff); this.redraw(); });
    on('[data-raise]', () => this.askRaise());
    on('[data-quit]', () => this.quit());
    on('[data-freelance]', () => this.freelance());
    on('[data-timeoff]', () => { if (Events.offer('time-off')) this.redraw(); });
    on('[data-mentor]', () => this.askMentor());
    on('[data-day]', () => Tabs.open('day'));
    const d = el.querySelector('.ckAfter');
    if (d) d.addEventListener('toggle', () => { this.afterOpen = d.open; });
  },

  askRaise() {
    Cards.open({
      title: 'Ask for a raise?', icon: '💬',
      text: 'Good work, a wanted stack and an offer in hand make a yes more likely. You can ask once a year.',
      choices: [
        { label: 'Ask now', onPick: () => {
          const r = Career.askRaise();
          if (r) HUD.banner(r.ok ? 'Raise talk: +{n} a month' : 'Raise talk: not this time', { n: fmtMoney(r.raise) });
          this.redraw();
        } },
        { label: 'Not now', primary: true }
      ]
    });
  },
  // asking a colleague to be the hero's mentor (Career.askMentor): its answer in a banner (the 📚 tab has it too)
  askMentor() {
    const r = Career.askMentor();
    if (r) HUD.banner(r.ok ? 'A colleague at {company} will be your mentor' : 'Your colleagues are too busy to mentor you now', { company: S.job ? S.job.company : '' });
    this.redraw();
  },
  // the quit card repeats the key numbers of *If you quit* (Career.quitOutlook)
  quit() {
    const Q = typeof Career.quitOutlook === 'function' ? Career.quitOutlook() : null;
    const li = [];
    if (Q && Q.job) li.push('🔎 ' + trh('A new job in about {time}: {lo}–{hi} before tax', { time: this.weeks(Q.job.weeks), lo: fmtMoney(Q.job.salary[0]), hi: fmtMoney(Q.job.salary[1]) }));
    if (Q && Q.freelance && !Q.freelance.from) li.push('💻 ' + trh('Freelance: {rate} an hour, ≈ {n} a month before tax', { rate: fmtMoney(Q.freelance.rate), n: fmtMoney(Q.freelance.gross) }) +
      ' · ' + trh('≈ {n} left after tax and own insurance', { n: fmtMoney(Q.freelance.take) }));
    if (Q) li.push('🌿 ' + trh('Your money lasts about {n} months', { n: fmtNum(Q.months, Q.months < 10 && Q.months % 1 ? 1 : 0) }));
    Cards.open({
      title: 'Leave this job?', icon: '💼',
      text: 'You work one more month, then the job ends. After quitting there is no [[unemployment money|unemployment-money]].',
      html: li.length ? '<ul class="ckAfterList">' + li.map((x) => '<li>' + x + '</li>').join('') + '</ul>' : '',
      choices: [
        { label: 'Stay', primary: true },
        { label: 'Give notice', onPick: () => { Career.quit(); this.redraw(); } }
      ]
    });
  },
  freelance() {
    const F = typeof Career.freelanceQuote === 'function' ? Career.freelanceQuote() : null;
    Cards.open({
      title: 'Work for yourself?', icon: '💻',
      text: 'You find clients and set your own hours. You are paid for the hours you bill: no [[paid vacation|paid-vacation]], no [[sick pay|sick-pay]], and your own insurance and [[pension|pension]].',
      html: F && !F.from ? '<ul class="ckAfterList"><li>' + trh('Your rate: {rate} an hour', { rate: fmtMoney(F.rate) }) + '</li><li>' +
        trh('A month at your day plan: ≈ {n} before tax (≈ {net} after)', { n: fmtMoney(F.gross), net: fmtMoney(F.net) }) + '</li><li>' +
        trh('Own insurance and pension: −{n} a month, ≈ {take} left', { n: fmtMoney(F.cover), take: fmtMoney(F.take) }) + '</li><li>' +
        trh('A week off or a week in bed: no pay for it') + '</li></ul>' : '',
      choices: [
        { label: 'Stay where I am', primary: true },
        { label: 'Go freelance', onPick: () => { if (Career.goFreelance()) this.redraw(); } }
      ]
    });
  },

  // ---------- the offers waiting ----------

  // Open to offers and the filter, the offers waiting, the ones the filter held back, the vacancies board, the market by
  // level (spec/career.md › Offers)
  renderOffers(el) {
    const esc = Glossary.esc;
    const C = S.career, J = S.job;
    let h = this.interviewHtml() + this.openHtml();
    h += '<h3>' + trh('Offers waiting') + '</h3>';
    if (!C.offers.length) {
      h += '<div class="tCard"><p class="ckNone">' + trh('No offers waiting.') + '</p><p class="hint">' +
        (C.openToOffers ? trh('You are open to offers: one comes every few weeks.') : trh('Switch on Open to offers above to get more.')) + '</p></div>';
    }
    h += '<div class="ckOffers">' + C.offers.map((o) => this.offerButton(o)).join('') + '</div>';
    if (C.offers.length) h += '<p class="hint">' + trh('Salaries are before tax, as job ads show them. Tap an offer to compare it with your job.') + '</p>';
    const F = C.filtered || [];
    if (F.length) {
      h += '<details class="tCard ckFiltered"' + (this.filteredOpen ? ' open' : '') + '><summary>' + trh('Filtered out ({n})', { n: F.length }) + '</summary>' +
        '<p class="hint small">' + trh('They did not pass your filter, so no card opened. Tap one to look at it anyway.') + '</p>' +
        '<div class="ckOffers">' + F.slice().reverse().map((o) => this.offerButton(o, this.reasonHtml(o.filtered))).join('') + '</div></details>';
    }
    h += this.boardHtml() + this.slicesHtml();
    el.innerHTML = h;
    const on = (sel, fn) => el.querySelectorAll(sel).forEach((b) => b.addEventListener('click', () => fn(b)));
    on('[data-offer]', (b) => OfferCompare.open(b.dataset.offer));
    on('[data-unfilter]', (b) => { const o = Offers.unfilter(b.dataset.unfilter); if (o) OfferCompare.open(o.id); else this.redraw(); });
    on('[data-interview]', () => InterviewUI.open());
    on('[data-open]', (b) => { Career.setOpen(b.dataset.open === '1'); this.redraw(); });
    on('[data-filter]', (b) => { Offers.setFilter(b.dataset.filter); this.redraw(); });
    on('[data-apply]', (b) => this.apply(b.dataset.apply));
    on('[data-slice]', (b) => { this.sliceSkill = b.dataset.slice; this.redraw(); });
    on('[data-chart]', (b) => { if (typeof MarketChart.focus === 'function') MarketChart.focus(b.dataset.chart); this.open('market'); });
    const d = el.querySelector('.ckFiltered');
    if (d) d.addEventListener('toggle', () => { this.filteredOpen = d.open; });
  },

  // an offer as a row: the title, the company, where, the pay and its difference with the job's, the chance; under it
  // the reason a filtered one was held back (it opens through Offers.unfilter)
  offerButton(o, reason) {
    const esc = Glossary.esc;
    const J = S.job;
    const ch = Offers.chance(o);
    const d = J && J.salary ? o.salary - J.salary : 0;
    const arrow = !d ? '' : '<small class="' + (d > 0 ? 'up' : 'down') + '">' + (d > 0 ? '▲ ' : '▼ ') + esc(fmtDelta(d)) + '</small>';
    return '<button type="button" class="tCard ckOffer" ' + (reason ? 'data-unfilter' : 'data-offer') + '="' + o.id + '"><span class="ckKind">' + this.kindIcon(o.kind) + '</span>' +
      '<span class="ckOfMain"><b>' + esc(this.titleName(o.title)) + '</b> · ' + esc(o.company) +
      '<span class="ckOfSub">' + esc(this.kindName(o.kind)) + ' · ' + esc(this.whereText(o)) + '</span>' +
      (reason ? '<span class="ckOfSub ckWhy">✗ ' + reason + '</span>' :
        '<span class="ckOfSub">' + (o.expires ? trh('Waits until {date}', { date: fmtDate(o.expires) }) : '') + (o.kept ? ' · ' + trh('kept') : '') + '</span>') + '</span>' +
      '<span class="ckOfRight"><b>' + this.money(o.salary) + '</b>' + arrow +
      (ch ? '<span class="chance ' + Why.chanceClass(ch.p) + '">' + esc(o.direct ? tr('no interview') : Why.chanceWord(ch.p)) + '</span>' : '') + '</span></button>';
  },

  // why the filter held an offer back, in the numbers it compared (Offers.passes)
  reasonHtml(r) {
    if (!r) return '';
    const n = (v) => fmtNum(v, v % 1 ? 1 : 0);
    if (r.id === 'pay') return trh('Pay {a} — yours is {b}', { a: fmtMoney(r.offer), b: fmtMoney(r.job) });
    if (r.id === 'hours') return trh('About {a} h of work a week — yours is {b} h', { a: n(r.offer), b: n(r.job) });
    if (r.id === 'commute') return trh('[[Commute|commute]] {a} h a week — yours is {b} h', { a: n(r.offer), b: n(r.job) });
    if (r.id === 'remote') return trh('In the office, {n} days a week', { n: r.offer });
    if (r.id === 'growth') return trh('Not a higher title; growth {a} — yours is {b}', { a: this.word01(r.offer), b: this.word01(r.job) });
    return '';
  },

  // Open to offers (the same switch as the job view's) and the filter of the offers that come by themselves
  openHtml() {
    const C = S.career;
    const f = C.filter || 'all';
    const names = { all: tr('All'), pay: tr('Higher pay'), hours: tr('Fewer hours'), commute: tr('Shorter commute'), remote: tr('Remote or hybrid'), growth: tr('Better growth') };
    const esc = Glossary.esc;
    const vsJob = ['pay', 'hours', 'commute', 'growth'].indexOf(f) >= 0;
    return '<div class="tCard ckOpen"><div class="tRow"><span>' + trh('Open to offers') + '</span>' +
      '<span class="seg"><button type="button" data-open="1" aria-pressed="' + !!C.openToOffers + '">' + trh('On') + '</button>' +
      '<button type="button" data-open="0" aria-pressed="' + !C.openToOffers + '">' + trh('Off') + '</button></span></div>' +
      '<p class="hint">' + (C.openToOffers ? trh('An offer every few weeks. Each interview takes an evening.') : trh('Off: only a rare call from a [[recruiter]] when people know you.')) + '</p>' +
      '<div class="ckFilterHead">' + trh('Which new offers open a card') + '</div>' +
      '<div class="seg col3 ckFilter">' + OFFER_FILTERS.map((id) => '<button type="button" data-filter="' + id + '" aria-pressed="' + (f === id) + '">' + esc(names[id] || id) + '</button>').join('') + '</div>' +
      '<p class="hint small">' + (f === 'all' ? trh('Every new offer opens as a card.')
        : trh('An offer that does not pass waits below in Filtered out, with the reason: no card, the time does not stop.') +
          (vsJob && !S.job ? ' ' + trh('Without a job this filter has nothing to compare with: every offer passes.') : '')) + '</p></div>';
  },

  // the vacancies board: a few jobs a step or two up, new every month, each with what is missing and Apply
  boardHtml() {
    const B = typeof Offers.board === 'function' ? Offers.board() : null;
    if (!B || !B.list.length) return '';
    const esc = Glossary.esc;
    const base = Offers.heroTitle(true).id;
    const cards = B.list.map((v) => {
      const I = Offers.vacancy(v.id);
      if (!I) return '';
      const eng = v.needs && v.needs.english ? '<span class="ckSkill ' + (this.lvl('english') >= v.needs.english ? 'ok' : 'no') + '">🗣️ ' + esc(this.skillName('english')) + ' <b>' + v.needs.english + '</b> ' +
        (this.lvl('english') >= v.needs.english ? '✓' : '✗') + '</span>' : '';
      const miss = I.missing.length ? '<ul class="ckNeeds">' + I.missing.map((m) => '<li class="no">✗ ' + trh(m.text, Why.params(m.params)) + '</li>').join('') + '</ul>'
        : '<p class="ckReady">✓ ' + trh('You have everything they ask for.') + '</p>';
      let btn;
      if (I.can) btn = '<button type="button" class="ghost ckPick" data-apply="' + v.id + '"><b>' + trh('Apply for this job') + '</b><small>' +
        trh('An interview, as for any offer. Chance: {p}.', { p: Why.chanceWord(I.chance ? I.chance.p : 0) }) + '</small></button>';
      else btn = '<p class="hint small">' + (I.why === 'applied' ? trh('You applied: the offer waits above.')
        : I.why === 'far' ? trh('Too far yet: you can apply when each line is at most {n} short.', { n: BOARD_APPLY_GAP })
          : trh('An offer from them already waits, or you work there.')) + '</p>';
      return '<div class="tCard ckVac"><div class="ckJobHead"><span class="ckKind">' + this.kindIcon(v.kind) + '</span><div>' +
        '<div class="ckJobTitle">' + this.titleHtml(v.title) + '</div>' +
        '<div class="ckJobCo">' + esc(v.company) + ' · ' + esc(this.kindName(v.kind)) + '</div>' +
        '<div class="ckOfSub">' + esc(this.whereText(v)) + ' · ' + trh('{n} h a day', { n: v.hours }) + ' · ' + esc(this.overtimeText(v)) + '</div></div></div>' +
        '<div class="tRow"><span>' + trh('Pay before tax') + '</span><b>' + this.money(I.pay[0]) + '–' + esc(fmtMoney(I.pay[1])) + '</b></div>' +
        '<div class="tRow ckStackRow"><span>' + trh('They ask for') + '</span><span class="ckStack">' + this.stackHtml(v.stack).replace(/^<span class="ckStack">|<\/span>$/g, '') + eng + '</span></div>' +
        (v.needs && (v.needs.master || v.needs.diploma) ? '<div class="tRow"><span>' + trh('Education') + '</span><b>' + OfferCompare.needsHtml({ diploma: v.needs.diploma, master: v.needs.master }) + '</b></div>' : '') +
        miss + btn + '</div>';
    }).join('');
    return '<h3>' + trh('Jobs to grow into') + '</h3><p class="hint">' +
      trh('Job ads a step or two above {title}: what they ask for and what is missing. New ones on {date}.', { title: this.titleName(base), date: fmtDate(B.until) }) + '</p>' +
      '<div class="ckVacs">' + cards + '</div>';
  },

  apply(id) {
    const o = Offers.boardApply(id);
    if (!o) { this.redraw(); return; }
    this.redraw();
    OfferCompare.open(o.id);
  },

  // the market by level of a direction (Offers.slices): what each title asks and pays now, next to the demand chart
  slicesHtml() {
    if (typeof Offers.slices !== 'function') return '';
    const dirs = Offers.directions();
    if (!dirs.length) return '';
    if (dirs.indexOf(this.sliceSkill) < 0) this.sliceSkill = dirs[0];
    const L = Offers.slices(this.sliceSkill);
    if (!L || !L.rows.length) return '';
    const esc = Glossary.esc;
    const range = (a, b) => (a === b ? String(a) : a + '–' + b);
    const chip = (skill, lo, hi) => {
      const sk = this.skill(skill), have = this.lvl(skill), st = have >= hi ? 'ok' : have >= lo ? 'part' : 'no';
      return '<span class="ckSkill ' + st + '" title="' + esc(tr('{skill} {need} — you have {have}', { skill: this.skillName(skill), need: range(lo, hi), have })) + '">' +
        (sk ? sk.icon : '') + ' ' + esc(this.skillName(skill)) + ' <b>' + range(lo, hi) + '</b> ' + ({ ok: '✓', part: '~', no: '✗' })[st] + '</span>';
    };
    const seg = dirs.length > 1 ? '<div class="seg ckDirs">' + dirs.map((s) => { const sk = this.skill(s); return '<button type="button" data-slice="' + s + '" aria-pressed="' + (s === L.skill) + '">' +
      (sk ? sk.icon + ' ' : '') + esc(this.skillName(s)) + '</button>'; }).join('') + '</div>' : '';
    const d = L.demand;
    const dWord = d >= 1.15 ? tr('companies want it more than usual') : d <= 0.9 ? tr('companies want it less than usual') : tr('about as usual');
    const rows = L.rows.map((r) => {
      const yearsOk = L.experience >= r.years;
      return '<div class="ckSlice' + (r.mine ? ' mine' : '') + '"><div class="tRow"><span><b>' + this.titleHtml(r.title) + '</b>' + (r.mine ? ' <em class="ckHere">' + trh('you are here') + '</em>' : '') + '</span>' +
        '<b>' + this.money(r.pay[0]) + '–' + esc(fmtMoney(r.pay[1])) + '</b></div>' +
        '<div class="ckStack ckSliceSkills">' + chip(r.main.skill, r.main.lo, r.main.hi) + r.also.map((a) => chip(a.skill, a.lo, a.hi)).join('') + chip('english', r.english[0], r.english[1]) + '</div>' +
        '<p class="hint small">' + (r.years ? '<span class="' + (yearsOk ? 'ok' : 'no') + '">' + (yearsOk ? '✓ ' : '✗ ') +
          trh('Offers come after about {n} years of work (you: {have})', { n: fmtNum(r.years, r.years % 1 ? 1 : 0), have: fmtNum(L.experience, L.experience % 1 ? 1 : 0) }) + '</span> · ' : '') +
          trh('{n} in 10 want a [[diploma|diploma]]', { n: Math.round(r.diploma * 10) }) + '</p></div>';
    }).join('');
    return '<h3 class="ckSlicesHead">' + trh('Pay and skills by level') + '</h3>' + seg +
      '<div class="tCard ckSlices"><p class="hint">' + trh('{skill} now: demand {d}, {word}. It moves the pay by about ×{x}.', { skill: this.skillName(L.skill), d: fmtNum(d, 2), word: dWord, x: fmtNum(L.payX, 2) }) +
      ' <button type="button" class="link small" data-chart="' + L.skill + '">' + trh('See it on the market chart') + ' →</button></p>' + rows +
      '<p class="hint small">' + trh('From the job ads now, before tax. The levels are what the offers ask: ✓ you have it for all of them, ~ for some, ✗ not yet. The pay moves with the market.') + '</p></div>';
  }
};

Tabs.register({
  id: 'career', icon: '💼', title: 'Career', order: 20,
  visible: () => !!S && !!S.career && (!CareerTab.studying() || !!S.job || S.career.offers.length > 0),
  render: (el) => CareerTab.render(el),
  refresh: (el) => CareerTab.refresh(el)
});
