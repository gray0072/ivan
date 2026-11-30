'use strict';

// Dev Life — ui/tabs/career.js: the 💼 Career tab (spec/career.md › The current job, Offers; spec/screens.md › The
// tabs), in place of 🎓 once the studies are over: four views on a switch — the job (its card: the title, the kind of
// company, the salary before tax and ≈ after tax, the hours and the overtime, where and the commute, the stack with
// the hero's levels, the equipment, stress, growth, novelty, stability, the perks, the team; the performance and the
// next review; a promotion, a layoff or a notice to answer; Open to offers; Ask for a raise, Quit, Go freelance; the
// side project and the startup), the offers waiting (each opens the comparison, ui/offer-compare.js; an interview in
// progress goes on in ui/interview.js), the profile (ui/profile.js) and the 📈 Market chart (ui/market-chart.js).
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
    const base = [I18N.lang, this.view, C.offers.map((o) => o.id + ':' + o.salary + o.where + o.kept + o.prep + o.countered).join(), !!C.interview, C.openToOffers];
    if (this.view === 'job') {
      base.push(J ? [J.id, J.title, J.salary, J.hours, J.stress, Math.round(J.performance), J.nextReview, Math.round(J.billed || 0)] : null, C.notice, C.promotion,
        C.layoff, C.unemployed, C.raiseAsked, C.startup, C.side ? [C.side.kind, C.side.users, C.side.gig, C.side.launched, C.side.income] : null,
        S.routine.choices.side, S.routine.plans.weekday.side, S.routine.plans.weekend.side, C.portfolio.length);
    } else if (this.view === 'profile') base.push(C.history.length, C.portfolio.length, Math.round(C.reputation), J && J.title, S.learn.certificates.length);
    else if (this.view === 'market') base.push(Cal.ym(S.hour));
    else base.push(Cal.dayOfHour(S.hour));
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
    if (J) h += this.jobCard(J, sum) + '<h3>' + trh('How it goes') + '</h3>' + this.perfHtml(J, sum);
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
    if (J) h += this.actionsHtml(J, sum);
    h += this.sideHtml(C);
    el.innerHTML = h;
    this.wireJob(el);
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
    } else {
      h += row(trh('[[Salary|salary]] before tax'), this.money(J.salary) + ' ' + trh('a month'));
      h += row(trh('After tax ([[net salary|net-salary]])'), '≈ ' + this.money(sum.net));
    }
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
        trh('Next big news: {date}', { date: fmtMonth(st.next) }) + '</b></div>' : '') +
        '<p class="hint">' + (J.title === 'founder' ? trh('No reviews: the investors and the users decide.') : trh('No reviews: your clients decide. More skill, a higher rate.')) + '</p></div>';
    }
    const p = Math.max(0, Math.min(100, sum.perf || 0));
    const reviews = (sum.reviews || []).slice(-4).map((r) => '<span class="ckRev ' + r.result + '" title="' + esc(fmtMonth(r.h)) + '">' + esc(this.reviewWord(r.result)) +
      (r.raise ? ' <small>' + esc(fmtDelta(r.raise)) + '</small>' : '') + '</span>').join('');
    return '<div class="tCard ckPerf"><div class="tRow"><span>' + trh('[[Performance|performance]]') + '</span><b class="ckWord ' + sum.word + '">' + esc(this.reviewWord(sum.word)) + '</b></div>' +
      '<div class="bar ckPerfBar ' + sum.word + '"><i style="width:' + Math.round(p) + '%"></i></div>' +
      (sum.nextReview ? '<div class="tRow"><span>' + trh('Next [[review]]') + '</span><b>📅 ' + esc(fmtDate(sum.nextReview)) + '</b></div>' : '') +
      (reviews ? '<div class="ckRevs"><span class="hint small">' + trh('Last reviews') + '</span>' + reviews + '</div>' : '') +
      '<p class="hint">' + trh('Work hours, a stack you know and Focus raise it. A [[raise]] or a [[promotion]] comes at a good review.') + '</p></div>';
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
    return '<h3>' + trh('Your moves') + '</h3><div class="ckActions">' +
      (out ? '' : '<button type="button" class="ghost ckPick" data-raise' + (sum.canAskRaise ? '' : ' disabled') + '><b>💬 ' + trh('Ask for a raise') + '</b>' +
        '<small>' + (sum.canAskRaise ? trh('Once a year. An offer in hand helps.') : trh('Already asked this year.')) + '</small></button>') +
      (C.notice ? '' : '<button type="button" class="ghost ckPick" data-quit><b>' + trh('Quit') + '</b><small>' + trh('A month of notice, then free time') + '</small></button>') +
      (canFree ? '<button type="button" class="ghost ckPick" data-freelance><b>💻 ' + trh('Go freelance') + '</b><small>' + trh('Your own clients, your own hours') + '</small></button>' : '') +
      '</div>';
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
    on('[data-day]', () => Tabs.open('day'));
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
  quit() {
    Cards.open({
      title: 'Leave this job?', icon: '💼',
      text: 'You work one more month, then the job ends. After quitting there is no [[unemployment money|unemployment-money]].',
      choices: [
        { label: 'Stay', primary: true },
        { label: 'Give notice', onPick: () => { Career.quit(); this.redraw(); } }
      ]
    });
  },
  freelance() {
    Cards.open({
      title: 'Work for yourself?', icon: '💻',
      text: 'You find clients and set your own hours. You are paid for the hours you bill, with no paid holidays.',
      choices: [
        { label: 'Stay where I am', primary: true },
        { label: 'Go freelance', onPick: () => { if (Career.goFreelance()) this.redraw(); } }
      ]
    });
  },

  // ---------- the offers waiting ----------

  renderOffers(el) {
    const esc = Glossary.esc;
    const C = S.career, J = S.job;
    let h = this.interviewHtml();
    if (!C.offers.length) {
      h += '<div class="tCard"><p class="ckNone">' + trh('No offers waiting.') + '</p><p class="hint">' +
        (C.openToOffers ? trh('You are open to offers: one comes every few weeks.') : trh('Switch on Open to offers in the job view to get more.')) + '</p></div>';
    }
    h += '<div class="ckOffers">' + C.offers.map((o) => {
      const ch = Offers.chance(o);
      const d = J ? o.salary - J.salary : 0;
      const arrow = !J || !d ? '' : '<small class="' + (d > 0 ? 'up' : 'down') + '">' + (d > 0 ? '▲ ' : '▼ ') + esc(fmtDelta(d)) + '</small>';
      return '<button type="button" class="tCard ckOffer" data-offer="' + o.id + '"><span class="ckKind">' + this.kindIcon(o.kind) + '</span>' +
        '<span class="ckOfMain"><b>' + esc(this.titleName(o.title)) + '</b> · ' + esc(o.company) +
        '<span class="ckOfSub">' + esc(this.kindName(o.kind)) + ' · ' + esc(this.whereText(o)) + '</span>' +
        '<span class="ckOfSub">' + (o.expires ? trh('Waits until {date}', { date: fmtDate(o.expires) }) : '') + (o.kept ? ' · ' + trh('kept') : '') + '</span></span>' +
        '<span class="ckOfRight"><b>' + this.money(o.salary) + '</b>' + arrow +
        (ch ? '<span class="chance ' + Why.chanceClass(ch.p) + '">' + esc(o.direct ? tr('no interview') : Why.chanceWord(ch.p)) + '</span>' : '') + '</span></button>';
    }).join('') + '</div>';
    if (C.offers.length) h += '<p class="hint">' + trh('Salaries are before tax, as job ads show them. Tap an offer to compare it with your job.') + '</p>';
    el.innerHTML = h;
    el.querySelectorAll('[data-offer]').forEach((b) => b.addEventListener('click', () => OfferCompare.open(b.dataset.offer)));
    el.querySelectorAll('[data-interview]').forEach((b) => b.addEventListener('click', () => InterviewUI.open()));
  }
};

Tabs.register({
  id: 'career', icon: '💼', title: 'Career', order: 20,
  visible: () => !!S && !!S.career && (!CareerTab.studying() || !!S.job || S.career.offers.length > 0),
  render: (el) => CareerTab.render(el),
  refresh: (el) => CareerTab.refresh(el)
});
