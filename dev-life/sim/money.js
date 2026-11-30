'use strict';

// Dev Life — sim/money.js: money: income and expense lines of the month, the fixed monthly lines (S.money.fixed), the
// salary after tax, the student's money (parents' help and the stipend by the levels sim/university.js sets), the food
// and going out by the day, the month closing (S.money.month → history), the price index (inflation), the savings
// account and the index fund, and "Money is tight". Whole kronor everywhere. Used by sim/clock.js (day, month), every
// sim module that earns or pays (add, spend, bill), sim/events.js (fx money), the 💰 tab and the routine's preview.
// Owner: session 1 · track A (core sim). Contract: spec/contracts.md › Money.
//
//   Money.price(kr2010) → kr now  × S.money.priceIndex (prices of living are written in 2010 money)
//   Money.net(gross) → kr         a month's salary before tax → what reaches the account (TAX_*)
//   Money.add(line, kr)           income into the account (a line id of S.money.month.in: salary, stipend, parents …)
//   Money.spend(line, kr) → bool  a purchase: refused (false) when the account is short, which sets "tight"
//   Money.bill(line, kr) → paid   a bill that must be paid: the account, then the savings, then the fund, then the
//                                 parents' help once a chapter; what is still short is let go ("tight") — never below 0
//   Money.canAfford(kr) · Money.move(from, to, kr) → bool ('cash' | 'savings' | 'fund') · Money.worth() → net worth
//                                 (cash + savings + fund + the owned homes' market value, Home.homesValue(), + the cars' value, Garage.worth() − the mortgage
//                                 left − the installments left)
//   Money.day(date) · Money.openMonth() · Money.closeMonth()   the clock's calls (see sim/clock.js)
//   Money.month()                 closeMonth + openMonth (the contract's name)
//   Money.monthLines() → [{ line, dir: 'in' | 'out', kr }]   this month so far, biggest first (the Why? sheet)
//   Money.previewMonth(plans) → kr   the month's balance a pair of plans would give (the routine's preview)
//   Money.spendMonth(plans) → kr  what a month costs at those plans: the fixed lines, the food, going out with friends
//                                 (the 💼 tab's *If you quit*: how long the money lasts)
//   Money.foodMonth() → kr        the food a month now (this year's money)
//   Money.fundInfo() → { value, put, gain, pct, year, months: [{ ym, kr, pct }] }   the index fund for the 💰 tab: what
//                                 it is worth, what was put in (less what was taken out), the gain or loss, the
//                                 market's effect this year and month by month
//
// The index fund (CONTRACT: new fields, added by Money.ensure()): S.money.fundIn — what was put in, less the share of it
// taken out (a withdrawal takes its part of the put-in: the fund's gain stays in proportion); S.money.fundLog
// [{ ym, kr, pct }] — the market's effect on the fund each month (FUND_LOG_MAX kept). An old save starts with fundIn
// = the fund now. A mortgage payment the money cannot cover is told to Home.missed (the bank's letters, sim/home.js).
//
// Who pays what: Money pays every line of S.money.fixed on the 1st (food by the day), the parents' help
// (S.uni.parentsHelp, 2010 money) and the stipend (S.uni.stipend.level → UNI.stipend or STIPEND_KR) on the 1st while
// studying, S.job's salary after tax on SALARY_DAY, less S.job.cut (the pay of unpaid days off and sick days,
// sim/career.js › daysOff) as an out line `unpaid`. It keeps four fixed lines up to date itself — rent (from
// Home.rent() or the home's HOMES rent), food, phone, transport — and inflates the others monthly (not a mortgage or
// an installment). The other modules add their own fixed lines or call add / spend / bill.

const Money = (() => {
  let pop = null;
  const has = (mod, fn) => !!mod && typeof mod[fn] === 'function';
  const studying = () => S.uni.status === 'studying';
  const NOMINAL = ['mortgage', 'installment'];

  function price(kr) { return Math.round(kr * S.money.priceIndex); }

  function net(gross) {
    const g = Math.max(0, gross || 0);
    if (g <= TAX_BREAK) return Math.round(g * TAX_KEEP_LOW);
    return Math.round(TAX_BREAK * TAX_KEEP_LOW + (g - TAX_BREAK) * TAX_KEEP_HIGH);
  }

  function note(line, kr) {
    pop = { id: line, sign: kr > 0 ? 1 : -1 };
    Bus.emit('money', { line, kr, cash: S.money.cash });
  }

  function add(line, kr) {
    kr = Math.round(kr);
    if (!(kr > 0)) return;
    S.money.cash += kr;
    const m = S.money.month.in;
    m[line] = (m[line] || 0) + kr;
    S.log.money.in += kr;
    note(line, kr);
  }

  function out(line, kr) {
    const m = S.money.month.out;
    m[line] = (m[line] || 0) + kr;
    S.log.money.out += kr;
    // what the kids cost this year (the birthday report's Details; CONTRACT: a new field S.log.money.kids)
    if (KID_LINES.indexOf(line) >= 0) S.log.money.kids = (S.log.money.kids || 0) + kr;
    note(line, -kr);
  }

  function setTight(on) {
    if (S.money.tight === on) return;
    S.money.tight = on;
    Bus.emit('tight', { on });
    Events.feed('money', on ? 'Money is tight: the cheapest food and no going out for now' : 'Money is fine again', {});
  }

  function spend(line, kr) {
    kr = Math.round(kr);
    if (!(kr > 0)) return true;
    if (S.money.cash < kr) { setTight(true); return false; }
    S.money.cash -= kr;
    out(line, kr);
    return true;
  }

  // the parents' help in a tight month, once a chapter
  function gift(short) {
    const g = S.money.gifts;
    if (g[S.chapter]) return 0;
    g[S.chapter] = true;
    const kr = Math.max(price(PARENTS_GIFT_KR), short);
    add('gift', kr);
    Events.feed('money', 'Your parents helped with {n}', { n: kr });
    return kr;
  }

  // money taken out of the index fund: its part of what was put in goes with it
  function fundTake(kr) {
    const M = S.money;
    if (typeof M.fundIn !== 'number') M.fundIn = M.fund;
    M.fundIn = M.fund > 0 ? Math.max(0, Math.round(M.fundIn * (1 - Math.min(1, kr / M.fund)))) : 0;
  }

  function bill(line, kr) {
    kr = Math.round(kr);
    if (!(kr > 0)) return 0;
    const M = S.money;
    let short = kr - M.cash;
    if (short > 0) {
      setTight(true);
      for (const acc of ['savings', 'fund']) {
        const t = Math.min(short, M[acc]);
        if (t > 0 && acc === 'fund') fundTake(t);
        if (t > 0) { M[acc] -= t; M.cash += t; short -= t; }
      }
      if (short > 0) gift(short);
    }
    const paid = Math.min(kr, M.cash);
    M.cash -= paid;
    if (paid > 0) out(line, paid);
    return paid;
  }

  function canAfford(kr) { return S.money.cash >= Math.round(kr); }

  function move(from, to, kr) {
    const A = ['cash', 'savings', 'fund'];
    kr = Math.round(kr);
    if (A.indexOf(from) < 0 || A.indexOf(to) < 0 || from === to || !(kr > 0) || S.money[from] < kr) return false;
    if (from === 'fund') fundTake(kr);
    if (to === 'fund') S.money.fundIn = (typeof S.money.fundIn === 'number' ? S.money.fundIn : S.money.fund) + kr;
    S.money[from] -= kr;
    S.money[to] += kr;
    Bus.emit('money', { line: 'move', kr: from === 'cash' ? -kr : to === 'cash' ? kr : 0, cash: S.money.cash });
    return true;
  }

  function worth() {
    const M = S.money;
    let w = M.cash + M.savings + M.fund;
    if (typeof Home !== 'undefined' && typeof Home.homesValue === 'function') w += Home.homesValue() || 0;   // every home owned
    else if (typeof Home !== 'undefined' && typeof Home.value === 'function') w += Home.value() || 0;
    if (typeof Garage !== 'undefined' && typeof Garage.worth === 'function') w += Garage.worth() || 0;   // the cars at their value now
    if (M.mortgage) w -= M.mortgage.principal || 0;
    if (S.home && S.home.bank) w -= S.home.bank.owed || 0;            // the mortgage payments missed (sim/home.js)
    for (const i of M.installments || []) w -= (i.monthly || 0) * (i.left || 0);
    return Math.round(w);
  }

  // the index fund for the 💰 tab: its value, what was put in, the gain, this year's and each month's market
  function fundInfo() {
    const M = S.money;
    const put = typeof M.fundIn === 'number' ? M.fundIn : M.fund;
    const log = Array.isArray(M.fundLog) ? M.fundLog : [];
    const y = String(Cal.at(S.hour).y);
    let x = 1, seen = false;
    for (const e of log) if (e.ym.slice(0, 4) === y) { x *= 1 + e.pct; seen = true; }
    return { value: M.fund, put, gain: M.fund - put, pct: put > 0 ? (M.fund - put) / put : 0, year: seen ? x - 1 : null,
      months: log.slice(-FUND_CHART_MONTHS) };
  }

  // ── the lines Money keeps ──

  function foodMonth() {
    const sh = Body.foodShares();
    let kr = 0;
    for (const k of Object.keys(FOOD)) kr += (sh[k] || 0) * FOOD[k].kr;
    let x = 1;
    if (has(People, 'household')) {
      // the people living at home (a child who moved out eats elsewhere)
      const h = People.household();
      if (h.partner) x += FOOD_HOUSEHOLD.partner;
      x += FOOD_HOUSEHOLD.kid * h.kids.length;
    } else {
      const p = S.people.partner;
      if (p && ['living', 'engaged', 'married'].indexOf(p.stage) >= 0) x += FOOD_HOUSEHOLD.partner;
      x += FOOD_HOUSEHOLD.kid * S.people.kids.length;
    }
    return price(kr * x);
  }

  function upsert(line) {
    const f = S.money.fixed;
    const i = f.findIndex((x) => x.id === line.id);
    if (i >= 0) f[i] = line; else f.push(line);
  }
  function drop(id) {
    const f = S.money.fixed;
    const i = f.findIndex((x) => x.id === id);
    if (i >= 0) f.splice(i, 1);
  }

  function mainFood() {
    const sh = Body.foodShares();
    let best = null;
    for (const k of Object.keys(FOOD)) if ((sh[k] || 0) > 0 && (!best || sh[k] > sh[best])) best = k;
    return best;
  }

  function updateFixed() {
    let rent;
    if (has(Home, 'rent')) rent = Home.rent();
    else {
      const h = HOMES.find((x) => x.id === S.home.id);
      if (h) rent = price(h.rent || 0);
    }
    if (rent !== undefined) { if (rent > 0) upsert({ id: 'rent', kind: 'rent', amount: rent, ref: S.home.id }); else drop('rent'); }
    upsert({ id: 'food', kind: 'food', amount: foodMonth(), ref: mainFood() });
    upsert({ id: 'phone', kind: 'phone', amount: price(PHONE_KR), ref: null });
    const means = studying() ? 'student' : S.home.commute.means;
    const tr = TRANSPORT_KR[means] || 0;
    if (tr > 0) upsert({ id: 'transport', kind: 'transport', amount: price(tr), ref: means === 'student' ? 'student-pass' : means });
    else drop('transport');
    const lv = living();
    if (lv > 0) upsert({ id: 'living', kind: 'living', amount: lv, ref: null }); else drop('living');
  }

  // BALANCE (session 6 · A): the everyday costs after the university (LIVING_KR): a base for the household and a share
  // of the salary after tax above LIVING_KR.free. CONTRACT: a new fixed line id `living` (the 💰 tab shows an unknown
  // line as "Other" until it gets its name, "Everyday costs")
  function living() {
    if (studying() || S.uni.status === 'leave') return 0;
    let partner = false;
    if (has(People, 'household')) partner = !!People.household().partner;
    else { const p = S.people.partner; partner = !!p && ['living', 'engaged', 'married'].indexOf(p.stage) >= 0; }
    const base = price(LIVING_KR.base * (1 + (partner ? LIVING_KR.partner : 0)));
    const pay = S.job && S.job.salary > 0 ? net(S.job.salary) : 0;
    return Math.round(base + LIVING_KR.share * Math.max(0, pay - price(LIVING_KR.free)));
  }

  // this year's inflation rate by the difficulty (Hard: the history's rates)
  function inflation() {
    const r = (DIFFICULTY[S.difficulty] || DIFFICULTY.medium).inflation;
    if (r !== null && r !== undefined) return r;
    const y = Cal.at(S.hour).y;
    let rate = null;
    for (const k of Object.keys(INFLATION)) if (+k <= y && (rate === null || +k > rate[0])) rate = [+k, INFLATION[k]];
    return rate ? rate[1] : INFLATION_FALLBACK;
  }

  function inflate() {
    const x = Math.pow(1 + inflation(), 1 / 12);
    S.money.priceIndex = Math.round(S.money.priceIndex * x * 1e6) / 1e6;
    for (const f of S.money.fixed) if (NOMINAL.indexOf(f.kind) < 0 && f.id !== 'mortgage') f.amount = Math.round(f.amount * x);
  }

  // the stipend's level now: the university's; without sim/university.js (until S2·A) the base one from the 5th
  // month of study, so a headless student lives a careful month as spec/university.md › Money says
  function stipendLevel() {
    const st = S.uni.stipend;
    if (st.until !== null && st.until !== undefined && S.hour >= st.until) return 'none';
    if (!has(University, 'month') && st.level === 'none' && studying()) {
      const months = Cal.monthIndex(S.hour) - Cal.monthIndex(S.difficultyLog[0].from);
      if (months >= STIPEND_FALLBACK_FROM_MONTH) return 'base';
    }
    return st.level;
  }
  function stipendKr() {
    const lvl = stipendLevel();
    const t = UNI.stipend && typeof UNI.stipend[lvl] === 'number' ? UNI.stipend[lvl] : STIPEND_KR[lvl];
    return price(t || 0);
  }

  function fundReturn() {
    const y = Cal.at(S.hour).y;
    const r = FUND_YEARS[y] !== undefined ? FUND_YEARS[y] : FUND_RETURN;
    // BALANCE (session 6 · A): the month's wobble is the world's, not the life's — one stream by the life's seed and
    // the month, so two lives of a seed see the same market (before, each life drew its own: the fund's luck
    // outweighed the policies' choices in a comparison of net worth)
    return Math.pow(1 + r, 1 / 12) - 1 + Rng.stream(Rng.hash('fund', S.seed, Cal.ym(S.hour))).normal(0, FUND_MONTH_SD);
  }

  // the month opens: prices, the fixed lines, the student's money, the bills, the interest
  function openMonth(first) {
    const M = S.money;
    if (!first) inflate();
    updateFixed();
    const lines = {};
    if (studying()) {
      const p = price(S.uni.parentsHelp || 0);
      if (p > 0) { add('parents', p); lines.parents = p; Events.feed('money', "Parents' help +{n}", { n: p }); }
      const s = stipendKr();
      if (s > 0) { add('stipend', s); lines.stipend = s; Events.feed('money', 'Stipend +{n}', { n: s }); }
      if (!has(University, 'month') && BOOKS_MONTHS.indexOf(Cal.at(S.hour).m) >= 0) bill('books', price(BOOKS_KR));
    }
    if (Object.keys(lines).length) Bus.emit('payday', { lines });
    for (const f of M.fixed.slice()) {
      if (f.kind === 'food' || !(f.amount > 0)) continue;
      const paid = bill(f.id, f.amount);
      // a mortgage payment the money could not cover: the bank's letters (sim/home.js)
      if (f.kind === 'mortgage' && paid < Math.round(f.amount) && has(Home, 'missed')) Home.missed(Math.round(f.amount) - paid);
    }
    if (!first) {
      const i = Math.round(M.savings * SAVINGS_RATE / 12);
      if (i > 0) { M.savings += i; M.month.in.interest = (M.month.in.interest || 0) + i; S.log.money.in += i; }   // to the savings, not the account
      // the market's month (its own stream: the same with or without money in the fund), logged for the 💰 chart
      const r = fundReturn();
      const before = M.fund;
      if (M.fund > 0) M.fund = Math.max(0, Math.round(M.fund * (1 + r)));
      if (!Array.isArray(M.fundLog)) M.fundLog = [];
      M.fundLog.push({ ym: Cal.ym(S.hour - 24), kr: M.fund - before, pct: Math.round(r * 10000) / 10000 });
      while (M.fundLog.length > FUND_LOG_MAX) M.fundLog.shift();
    }
  }

  function closeMonth() {
    const M = S.money;
    M.history.push({ ym: M.month.ym, in: M.month.in, out: M.month.out, cash: M.cash, worth: worth() });
    while (M.history.length > MONEY_HISTORY_MAX) M.history.shift();
    M.month = { ym: Cal.ym(S.hour), in: {}, out: {} };
  }

  function month() { closeMonth(); openMonth(); }

  // a new life (or an old state) with no month opened yet: the first month's lines and bills
  function ensure() {
    const M = S.money;
    if (typeof M.fundIn !== 'number') M.fundIn = M.fund || 0;               // CONTRACT: new field (the fund's put-in)
    if (!Array.isArray(M.fundLog)) M.fundLog = [];                          // CONTRACT: new field (the market by month)
    if (!M.fixed.length && !Object.keys(M.month.in).length && !Object.keys(M.month.out).length) openMonth(true);
  }

  // midnight: the food and the going out of the day that ended, the salary, the end of "tight"
  function day(d) {
    const M = S.money;
    const prev = Cal.date(S.hour / 24 - 1);
    const food = M.fixed.find((f) => f.id === 'food');
    if (food && food.amount > 0) bill('food', food.amount / Cal.daysInMonth(prev.y, prev.m));
    if (!M.tight) {
      const plan = Routine.planFor(S.hour / 24 - 1);
      const fun = price(plan.friends * FUN_KR_PER_FRIENDS_H);
      if (fun > 0) spend('fun', fun);
    }
    if (d.d === SALARY_DAY && S.job && S.job.salary > 0) {
      const kr = net(S.job.salary);
      // the pay of the unpaid days off and of the sick days (Career.daysOff) comes off this salary
      const cut = Math.min(kr, Math.round(S.job.cut || 0));
      S.job.cut = Math.round(S.job.cut || 0) - cut;
      add('salary', kr);
      if (cut > 0) spend('unpaid', cut);
      Bus.emit('payday', { lines: { salary: kr } });
      if (cut > 0) Events.feed('money', 'Salary +{n}, less {cut} for days off without full pay', { n: kr, cut });
      else Events.feed('money', 'Salary +{n}', { n: kr });
    }
    if (M.tight && M.cash >= price(TIGHT_OFF_KR)) setTight(false);
  }

  function hourStart() { pop = null; }
  function hourPop() { return pop; }

  function monthLines() {
    const rows = [];
    const m = S.money.month;
    for (const k of Object.keys(m.in)) rows.push({ line: k, dir: 'in', kr: m.in[k] });
    for (const k of Object.keys(m.out)) rows.push({ line: k, dir: 'out', kr: m.out[k] });
    rows.sort((a, b) => b.kr - a.kr);
    return rows;
  }

  // the month's balance a pair of plans would give at today's prices (fun by the friends' hours)
  function spendMonth(plans) {
    const p = plans || S.routine.plans;
    let kr = 0;
    // a freelancer's own insurance and pension goes with the job, not the plan (previewMonth adds it for one)
    for (const f of S.money.fixed) if (f.kind !== 'food' && f.kind !== 'cover') kr += f.amount;
    kr += foodMonth();
    if (!S.money.tight) kr += price((p.weekday.friends * 5 + p.weekend.friends * 2) * FUN_KR_PER_FRIENDS_H) * 365.25 / 12 / 7;
    return kr;
  }

  function previewMonth(plans) {
    const p = plans || S.routine.plans;
    let kr = 0;
    if (studying()) kr += price(S.uni.parentsHelp || 0) + stipendKr();
    if (S.job && S.job.salary > 0) kr += net(S.job.salary);
    // a freelancer: the month the plan's work hours bring on average (Career.freelanceGross)
    else if (S.job && S.job.title === 'freelancer' && has(Career, 'freelanceGross')) {
      const g = (Career.freelanceGross(p) || {}).gross || 0;
      kr += net(g) - (has(Career, 'coverMonth') ? Career.coverMonth(g) : 0);
    }
    kr -= spendMonth(p);
    return Math.round(kr);
  }

  return { price, net, add, spend, bill, canAfford, move, worth, foodMonth, ensure, day, openMonth, closeMonth, month,
    hourStart, hourPop, monthLines, previewMonth, spendMonth, stipendLevel, inflation, fundInfo };
})();
