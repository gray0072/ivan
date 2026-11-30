'use strict';

// Dev Life — ui/offer-compare.js: the wide comparison card of a job offer (spec/career.md › Offers): two columns, the
// job now and the offer, row by row with ▲▼ on the offer's side — the salary before and ≈ after tax and in a year,
// days off, illness and the pension (a job's paid vacation and sick pay against a freelancer's own insurance and
// pension; a freelancer's after-tax month less it), the title, the kind of company, the hours and the overtime, the
// commute, where, the stack with the hero's levels
// ✓ / ✗, the equipment, stress, growth, new things, stability, the perks, the team, the diploma and English asked;
// below, what the hero lacks, the interview's chance (a word, Why? on a tap) and the effect on the week (the
// routine's arrows for the new job, money a month). The choices: go to the interview (ui/interview.js) or take a job
// that needs none, prepare first, ask for more money or more days at home, keep it a week, decline, decide later.
// A card through ui/card.js (Cards.open, wide); a choice that keeps the offer opens the card again with the news.
// Owner: session 3 · track C (career UI). Contract: spec/contracts.md › UI › Cards; the rows come from
// sim/offers.js (Offers.compare, missing, chance, week, counter, keep, prepare, decline, accept).
//
//   OfferCompare.open(offerOrId, { onClose }?) → close()   onClose runs once when the offer's cards are done
//   OfferCompare.isOpen() → bool
// game.js may call it on the Bus event `offer` for an offer whose Offers.pause(offer) is 'important' (see the report).

const OfferCompare = {
  close: null,
  onClose: null,

  isOpen() { return !!this.close; },

  open(arg, opts) {
    const o = typeof arg === 'string' ? Offers.find(arg) : arg && Offers.find(arg.id) ? Offers.find(arg.id) : arg;
    if (!o) return () => {};
    if (opts && opts.onClose) this.onClose = opts.onClose;
    this.show(o, null);
    return () => this.done();
  },
  // the offer's cards are over: the hook once, the tab drawn again
  done() {
    if (this.close) { const c = this.close; this.close = null; c(); }
    const fn = this.onClose;
    this.onClose = null;
    CareerTab.redraw();
    if (fn) fn();
  },

  show(o, news) {
    if (this.close) { const c = this.close; this.close = null; c(); }
    const id = o.id;
    const ch = Offers.chance(o) || { p: 0 };
    const choices = [];
    const again = (msg, params) => { const x = Offers.find(id); if (x) this.show(x, { text: msg, params }); else this.done(); };
    if (o.direct) choices.push({ label: 'Take the job', onPick: () => { this.close = null; Offers.accept(id); HUD.banner('You start as {title} at {company}', { title: CareerTab.titleName(o.title), company: o.company }); this.done(); } });
    else {
      choices.push({ label: 'Go to the interview', fx: INTERVIEW_FX, odds: [{ p: ch.p, text: 'They say yes' }],
        disabled: S.career.interview && S.career.interview.offer !== id ? 'Another interview is going on' : null,
        onPick: () => { this.close = null; const fn = this.onClose; this.onClose = null; InterviewUI.open(id, { onClose: fn }); } });
      if (!o.prep) choices.push({ label: 'Get ready first', fx: INTERVIEW_PREP_FX, odds: [{ p: 1, text: 'The chance grows' }],
        onPick: () => { this.close = null; Offers.prepare(id); again('You spent an evening getting ready. The chance grew.'); } });
      if (!o.countered) {
        choices.push({ label: 'Ask for more money', odds: [{ p: OFFER_COUNTER.lose, text: 'They may take the offer back' }],
          onPick: () => { this.close = null; this.counter(id, 'salary', o); } });
        if (o.where !== 'remote') choices.push({ label: 'Ask for more days at home', odds: [{ p: OFFER_COUNTER.lose, text: 'They may take the offer back' }],
          onPick: () => { this.close = null; this.counter(id, 'remote', o); } });
      }
    }
    if (!o.kept) choices.push({ label: 'Keep it for a week', onPick: () => { this.close = null; Offers.keep(id); HUD.banner('The offer waits until {date}', { date: fmtDate(Offers.find(id).expires) }); this.done(); } });
    choices.push({ label: 'Decline', onPick: () => { this.close = null; Offers.decline(id); this.done(); } });
    choices.push({ label: 'Decide later', primary: true, onPick: () => { this.close = null; this.done(); } });
    this.close = Cards.open({
      title: '{title} at {company}', params: { title: CareerTab.titleName(o.title), company: o.company, date: o.expires ? fmtDate(o.expires) : '' },
      icon: CareerTab.kindIcon(o.kind), wide: true, dismiss: false,
      text: o.expires ? 'A [[job offer|job-offer]]. It waits until {date}.' : 'A [[job offer|job-offer]].',
      html: (news ? '<p class="note warm ocNews">' + trh(news.text, news.params) + '</p>' : '') + this.html(o, ch),
      choices
    });
    const wrap = Cards.top();
    if (wrap) {
      wrap.el.classList.add('offerCmp');
      const b = wrap.el.querySelector('[data-oc-chance]');
      if (b) b.addEventListener('click', () => Why.open('chance', { p: ch.p, title: 'The interview at {company}', params: { company: o.company }, rows: this.chanceRows(o) }));
    }
  },

  counter(id, what, o) {
    const r = Offers.counter(id, what);
    if (r === 'lost') { HUD.banner('{company} took the offer back', { company: o.company }); this.done(); return; }
    const x = Offers.find(id);
    if (!x) { this.done(); return; }
    if (r === 'ok') this.show(x, { text: what === 'remote' ? 'They agreed: more days at home.' : 'They agreed: {n} a month now.', params: { n: fmtMoney(x.salary) } });
    else this.show(x, { text: 'They said no, but the offer stays.' });
  },

  chanceRows(o) {
    const rows = [];
    const miss = Offers.missing(o);
    for (const m of miss) rows.push({ text: m.text, params: m.params, value: '✗' });
    if (o.prep) rows.push({ text: 'You got ready for it', value: '✓' });
    if (S.career.reputation >= 50) rows.push({ text: 'People know your work', value: '✓' });
    return rows;
  },

  // ---------- the comparison ----------

  html(o, ch) {
    const esc = Glossary.esc;
    const rows = Offers.compare(o);
    const C = CareerTab;
    const has = !!S.job;
    const LABEL = {
      salary: () => trh('[[Salary|salary]] before tax'), net: () => trh('After tax'), nextYear: () => trh('In a year, with raises'), title: () => trh('Title'),
      cover: () => trh('Days off, illness, [[pension|pension]]'),
      kind: () => trh('Company'), hours: () => trh('Hours a day'), overtime: () => trh('[[Overtime|overtime]]'), commute: () => trh('[[Commute|commute]] a week'),
      where: () => trh('Where'), stack: () => trh('[[Stack|stack]]'), equipment: () => trh('Equipment'), stress: () => '🧘 ' + trh('Stress'),
      growth: () => '📈 ' + trh('Growth'), novelty: () => '✨ ' + trh('New things'), stability: () => '🛡️ ' + trh('Stability'), perks: () => trh('Perks'),
      team: () => trh('Team'), needs: () => trh('Asks for')
    };
    const fmt = (id, v, job) => {
      if (v === null || v === undefined) return '<span class="flat">—</span>';
      switch (id) {
        case 'salary': case 'nextYear': return C.money(v);
        case 'net': return '≈ ' + C.money(v);
        case 'title': return C.titleHtml(v);
        case 'kind': return (job && job.company && job.title !== 'freelancer' ? esc(job.company) + '<br>' : '') + C.kindIcon(v) + ' ' + esc(C.kindName(v));
        case 'hours': return trh('{n} h', { n: v });
        case 'overtime': return esc(C.overtimeText(job));
        case 'commute': return v ? trh('{n} h', { n: fmtNum(v, v % 1 ? 1 : 0) }) : esc(tr('none'));
        case 'where': return C.whereHtml(job);
        case 'stack': return C.stackHtml(v);
        case 'equipment': return C.equipHtml(v);
        case 'stress': case 'growth': case 'novelty': case 'stability': return esc(C.word01(v, id));
        case 'perks': return C.perksHtml(v);
        case 'team': return esc(C.teamName(v));
        case 'needs': return this.needsHtml(v);
        case 'cover': return this.coverHtml(v);
        default: return esc(String(v));
      }
    };
    const offerJob = o, curJob = S.job;
    // a freelancer's month: about the paid hours at the rate (Career.freelanceGross), not a salary
    const cur = (r) => {
      if (r.id === 'net' && r.cover) return fmt(r.id, r.cur, curJob) + '<small class="ocNote">' + trh('less {n} of own insurance and pension', { n: fmtMoney(r.cover) }) + '</small>';
      if (r.id !== 'salary' || !r.freelance) return fmt(r.id, r.cur, curJob);
      const f = r.freelance;
      return '≈ ' + C.money(r.cur) + '<small class="ocNote">' + trh('{h} paid hours a month × {rate}', { h: fmtNum(Math.round(f.hours * f.paid)), rate: fmtMoney(curJob.rate || 0) }) + '</small>';
    };
    const body = rows.filter((r) => !(r.id === 'nextYear' && !has)).map((r) => {
      const mark = r.better > 0 ? '<i class="ocMark up">▲</i>' : r.better < 0 ? '<i class="ocMark down">▼</i>' : '';
      return '<tr class="oc-' + r.id + '"><th>' + LABEL[r.id]() + '</th><td class="ocCur">' + (has ? cur(r) : '') + '</td>' +
        '<td class="ocNew ' + (r.better > 0 ? 'better' : r.better < 0 ? 'worse' : '') + '">' + mark + fmt(r.id, r.new, offerJob) + '</td></tr>';
    }).join('');
    const miss = Offers.missing(o);
    const missHtml = miss.length ? '<div class="ocMiss"><b>' + trh('What you lack') + '</b><ul>' + miss.map((m) => '<li>✗ ' + trh(m.text, Why.params(m.params)) + '</li>').join('') + '</ul></div>' : '';
    return '<div class="ocWrap"><table class="ocTable"><thead><tr><th></th><th>' + (has ? trh('Your job') : trh('Now: no job')) + '</th><th>' + trh('The offer') + '</th></tr></thead>' +
      '<tbody>' + body + '</tbody></table></div>' + missHtml +
      '<div class="ocChance"><span>' + (o.direct ? trh('No interview needed: the job is yours if you want it.') : trh('Your chance at the interview')) + '</span>' +
      (o.direct ? '' : '<button type="button" class="chance ' + Why.chanceClass(ch.p) + '" data-oc-chance>' + esc(Why.chanceWord(ch.p)) + '</button>') + '</div>' +
      this.weekHtml(o);
  },
  // what a job pays for its people besides the salary (Offers.compare › cover): paid vacation, sick pay, the insurance
  // and the pension; a freelancer has none of them and pays the insurance and the pension itself
  coverHtml(v) {
    const esc = Glossary.esc;
    if (!v.vacation) return esc(tr('No paid vacation, no sick pay')) + (v.cover ? '<br>' + esc(tr('Own insurance and pension −{n} a month', { n: fmtMoney(v.cover) })) : '');
    return esc(tr('{n} paid vacation days a year', { n: v.vacation })) + '<br>' + esc(tr('Sick pay {p} %', { p: Math.round(v.sick * 100) })) + '<br>' +
      esc(tr('Insurance and pension paid by the company'));
  },
  needsHtml(n) {
    if (!n) return '';
    const out = [];
    const esc = Glossary.esc;
    if (n.master) out.push(esc(tr("A master's degree")) + ' ' + (S.uni.degree === 'master' || (S.uni.diploma && S.uni.diploma.degree === 'master') ? '✓' : '✗'));
    else if (n.diploma) out.push(esc(tr('A diploma')) + ' ' + (S.uni.diploma ? '✓' : '✗'));
    if (n.english) {
      const l = S.skills.english ? S.skills.english.lvl : 0;
      out.push('🗣️ ' + esc(tr('English')) + ' <b>' + n.english + '</b> ' + (l >= n.english ? '✓' : '✗'));
    }
    return out.join('<br>') || esc(tr('nothing special'));
  },
  // the routine's week with this job against the week now: the meters' arrows and money a month
  weekHtml(o) {
    let a, b;
    try { a = Routine.preview(); b = Offers.week(o); } catch (e) { return ''; }
    if (!a || !b) return '';
    const items = [];
    for (const m of METERS) {
      const d = (b.meters[m.id] || 0) - (a.meters[m.id] || 0);
      const arrow = Cards.weekArrow(d);
      if (arrow === '–') continue;
      items.push('<span class="fxi ' + (d > 0 ? 'up' : 'down') + '" title="' + Glossary.esc(tr(m.name) + ': ' + tr('{n} a week', { n: fmtDelta(d, 1) })) + '">' + m.icon + '<b>' + arrow + '</b></span>');
    }
    const dm = Math.round((b.money || 0) - (a.money || 0));
    if (dm) items.push('<span class="fxi money ' + (dm > 0 ? 'up' : 'down') + '">🪙 ' + Glossary.esc(tr('{n} a month', { n: fmtDelta(dm) })) + '</span>');
    return '<div class="ocWeek"><b>' + trh('Your week with this job') + '</b><div class="fx">' + (items.join('') || '<span class="hint">' + trh('About the same as now.') + '</span>') + '</div></div>';
  }
};
