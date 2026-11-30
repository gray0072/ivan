'use strict';

// Dev Life — ui/tabs/money.js: the 💰 Money tab (spec/life.md › Money, spec/university.md › Money): the accounts
// (the account, savings, the index fund, net worth with the own home's value), the month's line — what came in and what went out, line by line,
// and what was saved — a chart of the last months, the fixed costs, the mortgage (what is left, the interest, the
// month, when it ends, the bank's letters; paying it back early from the account, one way, with what each step does:
// Home.repayQuote / Home.repay), the savings (Move money) and the index fund (what it is, its worth, what was put in,
// the gain or loss, the market this year and month by month — Money.fundInfo; in and out with the same steps).
// Amounts are plain numbers with the coin 🪙, no currency (SPEC.md › Settings › Money). Owner: session 2 · track D
// (UI kit). Contract: spec/contracts.md › UI › Tabs, Money (the line ids of S.money.month; an unknown line shows as "Other").
//   registers the tab "money" (order 60) · MoneyTab.lineName(id) · lineKey(id) · net() · sorted(lines) · stipendKey(level)
//   · paidOff(months) → 'in N years (YYYY)' · bankNote() → the bank's letter as a note (the 🏠 tab shows it too)

const MoneyTab = {
  // the line ids of S.money.month.in / .out → their English keys (spec/contracts.md › Money)
  LINE_KEYS: {
    salary: 'Salary', stipend: 'Stipend', parents: "Parents' help", job: 'Student job', freelance: 'Freelance', side: 'Side project income',
    partner: "Partner's share", interest: 'Interest', bonus: 'Bonus', gift: 'Gift', benefit: 'Benefit', severance: 'Severance pay', sale: 'Sold things',
    rent: 'Rent', home: 'Home', utilities: 'Bills for the home', food: 'Food', transport: 'Transport', phone: 'Phone', internet: 'Internet',
    sub: 'Subscriptions', course: 'Courses', kids: 'Kids: clothes and things', pet: 'Pet', insurance: 'Insurance', mortgage: 'Mortgage', installment: 'Installments',
    purchase: 'Purchases', repay: 'Mortgage paid early', fun: 'Going out', books: 'Textbooks', vacation: 'Trips', doctor: 'Doctor', leave: 'Less pay on parental leave', living: 'Everyday costs',
    unpaid: 'Less pay: unpaid days off and sick days', cover: 'Own insurance and pension',
    rental: 'Rent from your tenant', car: 'Car: upkeep',
    // the kids' lines (sim/people.js, sim/kids.js): each shown by its own name in the fixed costs too
    kindergarten: 'Kindergarten', nanny: 'A nanny', school: 'Private school', tutor: 'Tutors', hobbies: "Kids' clubs", 'kid-help': 'Help for a child at university'
  },
  lineKey(id) { return this.LINE_KEYS[id] || 'Other'; },
  lineName(id) { return tr(this.lineKey(id)); },
  // the stipend's banner (the Bus event stipend)
  stipendKey(level) {
    return ({ none: 'No stipend next semester.', social: 'The social stipend continues.', base: 'You get the base stipend next semester.',
      increased: 'You get the increased stipend next semester!', named: 'You get a named stipend!' })[level] || 'The stipend changed.';
  },
  sum(o) { let n = 0; for (const k of Object.keys(o || {})) n += o[k] || 0; return n; },
  // this month so far: in − out
  net() { return S ? this.sum(S.money.month.in) - this.sum(S.money.month.out) : 0; },
  sorted(o) { return Object.entries(o || {}).filter(([, v]) => v).sort((a, b) => b[1] - a[1]); },
  worth() {
    if (typeof Money.worth === 'function') return Money.worth();
    return S.money.cash + S.money.savings + S.money.fund;
  },
  // an own home: net worth counts its market value and takes the loan off
  homeNote() {
    const home = typeof Home !== 'undefined' && typeof Home.homesValue === 'function' ? Home.homesValue() : typeof Home !== 'undefined' && typeof Home.value === 'function' ? Home.value() : 0;
    if (!(home > 0)) return '';
    const loan = S.money.mortgage ? S.money.mortgage.principal || 0 : 0;
    return '<p class="hint">' + trh('Net worth counts the home, {home}, minus the loan, {loan}.', { home: fmtMoney(home), loan: fmtMoney(loan) }) + '</p>';
  },
  // the cars' upkeep in its parts (the fixed line `car`, sim/garage.js)
  carNote() {
    if (typeof Garage === 'undefined' || !Garage.has()) return '';
    const u = { insurance: 0, fuel: 0, service: 0, parking: 0 };
    for (const r of Garage.cars()) { const x = Garage.upkeep(r.id); for (const k of Object.keys(u)) u[k] += x[k]; }
    return '<p class="hint small">' + trh('Car: [[insurance|car-insurance]] {i}, fuel or charging {f}, service {s}, parking and tax {p}.',
      { i: fmtMoney(u.insurance), f: fmtMoney(u.fuel), s: fmtMoney(u.service), p: fmtMoney(u.parking) }) + '</p>';
  },
  // what the kids' lines give, one line under the fixed costs (the 🧸 Kids view holds the choices)
  kidsNote() {
    const ids = S.money.fixed.filter((f) => f.kind === 'kids' && f.id !== 'kids').map((f) => f.id);
    if (!ids.length) return '';
    const GIVES = { kindergarten: 'kindergarten: the days while you work', nanny: 'a nanny: hours back on weekdays', school: 'a private school: more Learning',
      tutor: 'tutors: more Learning', hobbies: 'clubs: more Wellbeing', 'kid-help': 'the help: a calmer start at university' };
    const list = ids.filter((id) => GIVES[id]).map((id) => tr(GIVES[id]));
    return '<p class="hint small">' + trh("What the kids' lines give: {list}. Choose them in 🏠 Life › Kids.", { list: list.join('; ') }) + '</p>';
  },
  key() { return JSON.stringify([S.money, S.home.bank, S.home.cars, I18N.lang]); },
  // when a loan with `months` of paying back left ends: in years and the year
  paidOff(months) {
    if (!(months > 0)) return tr('now');
    const y = Cal.yearF(S.hour) + months / 12;
    return tr('in {n} years ({y})', { n: fmtNum(months / 12, months < 120 && months % 12 ? 1 : 0), y: Math.floor(y) });
  },
  // the bank's letter: the payments missed and the months left before it sells the home
  bankNote() {
    const B = S.home && S.home.bank;
    if (!B || !S.money.mortgage) return '';
    const left = Math.max(1, BANK_GRACE_MONTHS - (Cal.monthIndex(S.hour) - Cal.monthIndex(B.since)));
    return '<p class="note warm">' + trh('{owed} of [[mortgage|mortgage]] payments is missing. Pay it within {n} months (the account pays it as soon as the money is there), or the bank sells the home with a fine.',
      { owed: fmtMoney(B.owed), n: left }) + '</p>';
  },

  render(el) {
    const m = S.money, esc = Glossary.esc;
    this.drawn = this.key();
    const net = this.net();
    const lines = (o, sign) => this.sorted(o).map(([k, v]) =>
      '<div class="tRow"><span>' + esc(this.lineName(k)) + '</span><b class="' + (sign > 0 ? 'up' : 'down') + '">' + esc(fmtDelta(sign * v)) + '</b></div>').join('');
    el.innerHTML =
      '<div class="accounts">' +
        this.acct('🪙', tr('Account'), m.cash) + this.acct('🏦', tr('Savings'), m.savings) + this.acct('📈', tr('Index fund'), m.fund) +
        this.acct('💰', tr('Net worth'), this.worth(), 'worth') +
      '</div>' + this.homeNote() +
      (m.tight ? '<p class="note warm">' + trh('Money is tight: the cheapest choices are on until the account grows again.') + '</p>' : '') +
      '<h3>' + esc(fmtMonth(S.hour)) + '</h3>' +
      '<button type="button" class="tCard monthCard" data-why>' +
        '<div class="mcCol"><h4>' + trh('Came in') + '</h4>' + (lines(m.month.in, 1) || '<p class="hint">' + trh('Nothing yet') + '</p>') + '</div>' +
        '<div class="mcCol"><h4>' + trh('Went out') + '</h4>' + (lines(m.month.out, -1) || '<p class="hint">' + trh('Nothing yet') + '</p>') + '</div>' +
        '<div class="tRow total"><span>' + (net >= 0 ? trh('Saved so far') : trh('Spent more than earned')) + '</span>' +
          '<b class="' + (net >= 0 ? 'up' : 'down') + '">' + (net >= 0 ? '▲ ' : '▼ ') + esc(fmtDelta(net)) + '</b></div>' +
      '</button>' +
      '<h3>' + trh('The last months') + '</h3>' + this.chart() +
      '<h3>' + trh('Every month') + '</h3><div class="tCard">' +
        (m.fixed.length ? m.fixed.map((f) => '<div class="tRow"><span>' + esc(this.lineName(f.kind === 'kids' ? f.id : f.kind)) + '</span><b>🪙 ' + esc(fmtMoney(f.amount)) + '</b></div>').join('')
          : '<p class="hint">' + trh('No fixed costs.') + '</p>') +
        (m.fixed.some((f) => f.kind === 'cover') ? '<p class="hint small">' + trh('Own insurance and [[pension|pension]]: a freelancer pays them; a company pays them for the people who work there.') + '</p>' : '') +
        this.carNote() + this.kidsNote() + '</div>' +
      this.mortgageHtml() +
      '<h3>' + trh('Move money') + '</h3>' +
      '<p class="hint">' + trh('Savings are safe and grow a little; the account is what you spend from.') + '</p>' +
      '<div class="btnRow moveRow">' + this.steps(m.cash).map((n) =>
        this.moveBtn('cash', 'savings', n, trh('{n} into savings', { n: fmtMoney(n) }), m.cash >= n)).join('') + '</div>' +
      '<div class="btnRow moveRow">' + this.steps(m.savings).map((n) =>
        this.moveBtn('savings', 'cash', n, trh('{n} back to the account', { n: fmtMoney(n) }), m.savings >= n)).join('') + '</div>' +
      this.fundHtml();
    el.querySelector('[data-why]').addEventListener('click', () => Why.open('money'));
    el.querySelectorAll('[data-from]').forEach((b) => b.addEventListener('click', () => {
      Money.move(b.dataset.from, b.dataset.to, +b.dataset.kr);
      this.render(el);
    }));
    el.querySelectorAll('[data-repay]').forEach((b) => b.addEventListener('click', () => {
      Home.repay(+b.dataset.repay);
      this.render(el);
    }));
  },
  // the mortgage: what is left, the interest, the month, when it ends; paying it back early from the account (one way)
  mortgageHtml() {
    const M = S.money.mortgage, esc = Glossary.esc;
    if (!M || typeof Home === 'undefined' || typeof Home.repayQuote !== 'function') return '';
    const row = (label, value) => '<div class="tRow"><span>' + label + '</span><b>' + value + '</b></div>';
    const B = S.home.bank, owed = B ? Math.round(B.owed || 0) : 0, all = M.principal + owed;
    const cash = S.money.cash;
    const steps = MORTGAGE_REPAY_STEPS.filter((n, i) => i === 0 || cash >= n).slice(-MOVE_MONEY_SHOWN);
    // a step at least what is left pays the last part (one button: the rest)
    const btns = [], fx = [];
    for (const n of steps) {
      const last = n >= all, kr = last ? all : n, q = Home.repayQuote(kr), ok = cash >= kr && q && q.pay > 0;
      btns.push('<button type="button" class="ghost" data-repay="' + kr + '"' + (ok ? '' : ' disabled') + '>' +
        (last ? trh('Pay off the last {n}', { n: fmtMoney(kr) }) : trh('Pay {n} early', { n: fmtMoney(kr) })) + '</button>');
      if (q && !last) fx.push('<li>' + trh('{n} early: {left} left, {monthly} a month, paid off {when}', { n: fmtMoney(kr), left: fmtMoney(q.principal),
        monthly: fmtMoney(q.monthly), when: this.paidOff(q.left) }) + '</li>');
      if (last) break;
    }
    return '<h3>' + trh('The mortgage') + '</h3><div class="tCard">' +
      row(trh('Still to pay back'), '🪙 ' + esc(fmtMoney(M.principal))) +
      row(trh('[[Interest|interest]]'), esc(tr('{n} % a year', { n: fmtNum(M.rate * 100, 1) }))) +
      row(trh('A month to the bank'), '🪙 ' + esc(fmtMoney(M.monthly))) +
      row(trh('Paid off'), esc(this.paidOff(M.left))) +
      '</div>' + this.bankNote() +
      '<p class="hint">' + trh('Pay back early from the account: the loan gets smaller, each month still pays back as much as before, so there is less [[interest|interest]] and it ends sooner. Money paid in does not come back.') + '</p>' +
      '<div class="btnRow moveRow">' + btns.join('') + '</div>' +
      (fx.length ? '<ul class="mnFx hint small">' + fx.join('') + '</ul>' : '');
  },
  // the index fund: what it is, its worth, what was put in, the gain, the market; in and out with the steps
  fundHtml() {
    const m = S.money, esc = Glossary.esc;
    if (typeof Money.fundInfo !== 'function') return '';
    const f = Money.fundInfo();
    const row = (label, value, cls) => '<div class="tRow"><span>' + label + '</span><b' + (cls ? ' class="' + cls + '"' : '') + '>' + value + '</b></div>';
    const pct = (x) => (x > 0 ? '+' : x < 0 ? '−' : '') + fmtNum(Math.abs(x) * 100, 1) + ' %';
    const sign = (n) => n > 0 ? 'up' : n < 0 ? 'down' : '';
    let html = '<h3>' + trh('Index fund') + '</h3>' +
      '<p class="hint">' + trh('An [[index fund|index-fund]] owns small pieces of many big companies. Over many years it has grown about {n} % a year on average, but some years it falls. It is for money you will not need for years.',
        { n: Math.round(FUND_RETURN * 100) }) + '</p>' +
      '<div class="tCard mnFund">' +
        row(trh('Worth now'), '🪙 ' + esc(fmtMoney(f.value))) +
        row(trh('You put in'), '🪙 ' + esc(fmtMoney(f.put))) +
        (f.put > 0 || f.value > 0 ? row(f.gain >= 0 ? trh('Grown by') : trh('Fallen by'), esc(fmtDelta(f.gain)) + (f.put > 0 ? ' <small>' + esc(pct(f.pct)) + '</small>' : ''), sign(f.gain)) : '') +
        (f.year !== null ? row(trh('The market this year'), esc(pct(f.year)), sign(f.year)) : '') +
      '</div>';
    if (f.months.length) {
      const max = Math.max(1e-9, ...f.months.map((x) => Math.abs(x.pct)));
      html += '<div class="fundChart" role="img" aria-label="' + esc(tr('The market month by month')) + '">' + f.months.map((x) => {
        const mo = +x.ym.slice(5, 7), h = Math.max(4, Math.round(Math.abs(x.pct) / max * 100));
        return '<div class="fMonth" title="' + esc(fmtMonth(Cal.parse(x.ym)) + ': ' + pct(x.pct) + (x.kr ? ' (' + fmtDelta(x.kr) + ')' : '')) + '">' +
          '<div class="fUp">' + (x.pct >= 0 ? '<i style="height:' + h + '%"></i>' : '') + '</div>' +
          '<div class="fDown">' + (x.pct < 0 ? '<i style="height:' + h + '%"></i>' : '') + '</div>' +
          '<span>' + esc(monthShort(mo)) + '</span></div>';
      }).join('') + '</div><p class="hint small">' + trh('The market month by month, up or down: the same for everyone. Funds have always climbed back after a fall, sometimes only after years.') + '</p>';
    }
    html += '<div class="btnRow moveRow">' + this.steps(m.cash).map((n) =>
        this.moveBtn('cash', 'fund', n, trh('{n} into the fund', { n: fmtMoney(n) }), m.cash >= n)).join('') + '</div>' +
      '<div class="btnRow moveRow">' + this.steps(m.fund).map((n) =>
        this.moveBtn('fund', 'cash', n, trh('{n} back to the account', { n: fmtMoney(n) }), m.fund >= n)).join('') + '</div>' +
      '<p class="hint small">' + trh('Bills take money from the savings first, then from the fund. Taking it out after a fall makes the loss real.') + '</p>';
    return html;
  },
  acct(icon, label, kr, cls) {
    return '<div class="acct ' + (cls || '') + '"><span class="aIcon">' + icon + '</span><span class="aName">' + Glossary.esc(label) + '</span>' +
      '<b>' + Glossary.esc(fmtMoney(kr)) + '</b></div>';
  },
  // the steps Move money offers from an account holding `have`: the smallest always (greyed when it is not there),
  // a bigger one once the account has it, only the biggest MOVE_MONEY_SHOWN of them
  steps(have) {
    return MOVE_MONEY_STEPS.filter((n, i) => i === 0 || have >= n).slice(-MOVE_MONEY_SHOWN);
  },
  moveBtn(from, to, kr, label, ok) {
    const can = ok && typeof Money.move === 'function';
    return '<button type="button" class="ghost" data-from="' + from + '" data-to="' + to + '" data-kr="' + kr + '"' + (can ? '' : ' disabled') + '>' + label + '</button>';
  },
  // in and out of the closed months and this one, as pairs of bars
  chart() {
    const months = S.money.history.slice(-(MONEY_CHART_MONTHS - 1)).map((h) => ({ ym: h.ym, in: this.sum(h.in), out: this.sum(h.out) }))
      .concat([{ ym: S.money.month.ym, in: this.sum(S.money.month.in), out: this.sum(S.money.month.out), now: true }]);
    const max = Math.max(1, ...months.map((x) => Math.max(x.in, x.out)));
    const h = (v) => Math.round(v / max * 100);
    return '<div class="chart" role="img" aria-label="' + Glossary.esc(tr('Money in and out by month')) + '">' + months.map((x) => {
      const mo = +x.ym.slice(5, 7);
      return '<div class="cMonth' + (x.now ? ' now' : '') + '" title="' + Glossary.esc(fmtMonth(Cal.parse(x.ym)) + ': +' + fmtMoney(x.in) + ' / −' + fmtMoney(x.out)) + '">' +
        '<div class="cBars"><i class="cIn" style="height:' + h(x.in) + '%"></i><i class="cOut" style="height:' + h(x.out) + '%"></i></div>' +
        '<span>' + Glossary.esc(monthShort(mo)) + '</span></div>';
    }).join('') + '</div>' +
      '<div class="legend"><span class="lIn">' + trh('in') + '</span><span class="lOut">' + trh('out') + '</span></div>';
  },
  refresh(el) { if (this.key() !== this.drawn) this.render(el); }
};

Tabs.register({
  id: 'money', icon: '💰', title: 'Money', order: 60,
  visible: () => !!S,
  render: (el) => MoneyTab.render(el),
  refresh: (el) => MoneyTab.refresh(el)
});
