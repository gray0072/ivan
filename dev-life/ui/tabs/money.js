'use strict';

// Dev Life — ui/tabs/money.js: the 💰 Money tab (spec/life.md › Money, spec/university.md › Money): the accounts
// (the account, savings, the index fund, net worth with the own home's value), the month's line — what came in and what went out, line by line,
// and what was saved — a chart of the last months, the fixed costs and Move money. Amounts are plain numbers with the
// coin 🪙, no currency (SPEC.md › Settings › Money). Owner: session 2 · track D (UI kit). Contract: spec/contracts.md
// › UI › Tabs, Money (the line ids of S.money.month; an unknown line shows as "Other").
//   registers the tab "money" (order 60) · MoneyTab.lineName(id) · lineKey(id) · net() · sorted(lines) · stipendKey(level)

const MoneyTab = {
  // the line ids of S.money.month.in / .out → their English keys (spec/contracts.md › Money)
  LINE_KEYS: {
    salary: 'Salary', stipend: 'Stipend', parents: "Parents' help", job: 'Student job', freelance: 'Freelance', side: 'Side project income',
    partner: "Partner's share", interest: 'Interest', bonus: 'Bonus', gift: 'Gift', benefit: 'Benefit', severance: 'Severance pay', sale: 'Sold things',
    rent: 'Rent', home: 'Home', utilities: 'Bills for the home', food: 'Food', transport: 'Transport', phone: 'Phone', internet: 'Internet',
    sub: 'Subscriptions', course: 'Courses', kids: 'Kids', pet: 'Pet', insurance: 'Insurance', mortgage: 'Mortgage', installment: 'Installments',
    purchase: 'Purchases', fun: 'Going out', books: 'Textbooks', vacation: 'Trips', doctor: 'Doctor', leave: 'Less pay on parental leave', living: 'Everyday costs'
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
  key() { return JSON.stringify([S.money, I18N.lang]); },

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
        (m.fixed.length ? m.fixed.map((f) => '<div class="tRow"><span>' + esc(this.lineName(f.kind)) + '</span><b>🪙 ' + esc(fmtMoney(f.amount)) + '</b></div>').join('')
          : '<p class="hint">' + trh('No fixed costs.') + '</p>') + '</div>' +
      '<h3>' + trh('Move money') + '</h3>' +
      '<p class="hint">' + trh('Savings are safe and grow a little; the account is what you spend from.') + '</p>' +
      '<div class="btnRow moveRow">' + this.steps(m.cash).map((n) =>
        this.moveBtn('cash', 'savings', n, trh('{n} into savings', { n: fmtMoney(n) }), m.cash >= n)).join('') + '</div>' +
      '<div class="btnRow moveRow">' + this.steps(m.savings).map((n) =>
        this.moveBtn('savings', 'cash', n, trh('{n} back to the account', { n: fmtMoney(n) }), m.savings >= n)).join('') + '</div>';
    el.querySelector('[data-why]').addEventListener('click', () => Why.open('money'));
    el.querySelectorAll('[data-from]').forEach((b) => b.addEventListener('click', () => {
      Money.move(b.dataset.from, b.dataset.to, +b.dataset.kr);
      this.render(el);
    }));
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
