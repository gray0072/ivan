'use strict';

// Sky Hub — the Finance screen (SPEC.md › Screens: "Finance", key F or the money in the HUD; it stops the game while
// open): the money and the loan; income and costs by line (FINANCE_IN / FINANCE_OUT) for this month so far (the played
// day: the other days are counted at the night) and for the last month; what the airport costs a month now (upkeep
// and wages); a small chart of the money at the end of each month (CHART_MONTHS); the charges Low / Normal / High for
// each kind of terminal (Actions.setCharges); the loan (Loans.info(): Take / Repay by LOAN_STEP, the limit, the
// interest). Session 3: the screen has tabs (SPEC.md › Screens: "Finance with the tabs Ops centre, Departments,
// Analytics") — Money (all of the above), the Ops centre (ui/opscenter.js), Departments (ui/people.js) and Analytics:
// income and costs by month, the passengers by month and who did today's tasks (by hand, the teams and systems, the
// duty officer). Session 4: the new lines (property, transit, VIP and medical flights, the owner's grants; energy, ploughs
// and de-icing, incidents) come with FINANCE_IN / FINANCE_OUT, and the Money tab ends with the payback of investments
// (ui/development.js: the quickest open now, at today's traffic and at double). game.js opens it through
// openScreen('finance', { tab, dom, step }); F and the money open the Money tab. Round 7 · group G (docs/game-ui.md rule 3): a tab with nothing in it
// yet is not shown — Departments until the first team (People.list()), Analytics until rank ANALYTICS_RANK or the ANALYTICS_FLIGHT_MONTH-th month of flights;
// a tab asked for while hidden opens its neighbour (Departments → the Ops centre, Analytics → Money).

const FinanceScreen = (() => {
  const panel = document.getElementById('financePanel');
  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const LEVELS = [['low', 'Low'], ['normal', 'Normal'], ['high', 'High']];

  function lines(order, cur, prev, sign, skip) {
    let h = '', sc = 0, sp = 0;
    for (const k of order) {
      if (k === skip) continue;       // round 3 · U5: the loan's own moves are not income or costs (loanMoves() shows them under the totals)
      const a = cur[k] || 0, b = prev ? prev[k] || 0 : 0;
      sc += a; sp += b;
      if (!a && !b) continue;
      h += '<tr><td>' + esc(tr(FINANCE_NAMES[k] || k)) + '</td><td>' + fmtMoney(a) + '</td><td>' + fmtMoney(b) + '</td></tr>';
    }
    if (!h) h = '<tr><td class="muted" colspan="3">' + esc(tr('Nothing yet')) + '</td></tr>';
    h += '<tr class="total"><td>' + esc(tr('Total')) + '</td><td>' + sign + fmtMoney(sc) + '</td><td>' + sign + fmtMoney(sp) + '</td></tr>';
    return h;
  }
  // the money at the end of each month, a line over a zero line
  function chart() {
    const hist = game.finance.history.slice(-CHART_MONTHS);
    const pts = hist.map((e) => e.money).concat([game.money]);
    if (pts.length < 2) return '<p class="muted">' + esc(tr('The chart grows month by month.')) + '</p>';
    const W = 320, H = 90, lo = Math.min(...pts), hi = Math.max(...pts), k = (H - 14) / (hi - lo || 1);   // session 4 · A2: from the lowest to the highest, not from 0
    const x = (i) => 4 + i * (W - 8) / (pts.length - 1), y = (v) => H - 7 - (v - lo) * k;
    const path = pts.map((v, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1)).join(' ');
    const area = path + ' L' + x(pts.length - 1).toFixed(1) + ' ' + y(lo).toFixed(1) + ' L' + x(0).toFixed(1) + ' ' + y(lo).toFixed(1) + ' Z';
    // round 4 · B34: the result of running the airport month by month (without building, land, systems bought and the loan's moves) — a second line on its own scale,
    // so a month of building does not look like a failure of the airport and a loan does not look like a success
    const ops = hist.map((e) => Finance.ops(e)), olo = Math.min(...ops, 0), ohi = Math.max(...ops, 0), ok = (H - 14) / (ohi - olo || 1);
    const oy = (v) => H - 7 - (v - olo) * ok;
    const opath = ops.map((v, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + oy(v).toFixed(1)).join(' ');
    return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none">' +
      '<path d="' + area + '" fill="rgba(255,179,0,0.16)"/>' +
      (lo < 0 && hi > 0 ? '<line x1="0" x2="' + W + '" y1="' + y(0).toFixed(1) + '" y2="' + y(0).toFixed(1) + '" stroke="rgba(255,120,100,0.7)" stroke-dasharray="4 3"/>' : '') +
      (ops.length > 1 ? '<path d="' + opath + '" fill="none" stroke="#4fa3e0" stroke-width="1.5" stroke-dasharray="3 2" vector-effect="non-scaling-stroke"/>' : '') +
      '<path d="' + path + '" fill="none" stroke="#ffb300" stroke-width="2" vector-effect="non-scaling-stroke"/>' +
      '<circle cx="' + x(pts.length - 1).toFixed(1) + '" cy="' + y(game.money).toFixed(1) + '" r="3.5" fill="#fff"/></svg>' +
      '<div class="legend"><span><i style="background:#ffb300"></i>' + esc(tr('Money')) + '</span><span><i style="background:#4fa3e0"></i>' + esc(tr('Result of running the airport, by month')) + '</span></div>' +
      '<div class="chartAxis"><span>' + esc(Calendar.label(hist[0].month)) + '</span><span>' + esc(tr('now')) + ' · 🪙 ' + fmtMoney(game.money) + '</span></div>' +
      '<div class="chartAxis"><span>' + esc(tr('Lowest {money}', { money: fmtMoney(lo) })) + '</span><span>' + esc(tr('Highest {money}', { money: fmtMoney(hi) })) + '</span></div>';
  }

  // the season: this month's demand, the next change, the twelve months ahead as bars, and the off-season promotion
  const SEASON_KIND_TEXT = { peak: 'a peak month: a rush of flights', quiet: 'a quiet month: fewer flights', normal: 'an ordinary month' };
  function season() {
    const o = Calendar.outlook(), n = Calendar.note(), mx = Math.max(...o.map((x) => x.k));
    const mname = (mo, form) => Calendar.monthIn(mo, form);
    let h = '<h3>' + esc(tr('Season')) + '</h3><p class="seasonLine"><b>' + esc(tr('{month}: demand ×{k}', { month: mname(game.month), k: fmtNum(n.now.k, 1) })) + '</b> · ' + esc(tr(SEASON_KIND_TEXT[n.now.kind])) + '</p>';
    // round 3 · U5: what the demand is made of — the season, a running campaign and a running promotion
    const base = Calendar.baseSeason(), pOn = Calendar.promoOn(), cOn0 = Calendar.campaignOn();
    if (pOn || cOn0) h += '<p class="seasonLine fine">' + esc('×' + [tr('{k} season', { k: fmtNum(base, 1) })].concat(cOn0 ? [tr('{k} campaign', { k: fmtDec(CAMPAIGN_DEMAND) })] : [], pOn ? [tr('{k} promotion', { k: fmtDec(PROMO_DEMAND) })] : []).join(' × ')) + '</p>';
    if (n.ahead) h += '<p class="seasonLine">' + esc(n.ahead.kind === 'peak' ? tr('{month} brings the rush: demand ×{k}', { month: mname(n.ahead.month, 'loc'), k: fmtNum(n.ahead.k, 1) })
      : n.ahead.kind === 'quiet' ? tr('Quiet months from {month}: demand ×{k}', { month: mname(n.ahead.month, 'loc'), k: fmtNum(n.ahead.k, 1) })
      : tr('From {month} the demand is back to ordinary', { month: mname(n.ahead.month, 'gen') })) + '</p>';
    h += '<svg class="chart bars season" viewBox="0 0 240 46">' + o.map((x, i) => {
      const hgt = Math.max(2, 26 * x.k / mx), kind = Calendar.kindOf(x.rel);
      return '<rect x="' + (2 + i * 20) + '" y="' + (30 - hgt).toFixed(1) + '" width="16" height="' + hgt.toFixed(1) + '" rx="2" fill="' + (kind === 'peak' ? '#d18f00' : kind === 'quiet' ? '#4fa3e0' : '#8796a5') + '"' + (i === 0 ? ' stroke="#fff"' : '') + '><title>' +
        esc(tr(MONTH_NAMES[x.m]) + ' ×' + fmtNum(x.k, 1)) + '</title></rect><text x="' + (10 + i * 20) + '" y="42" text-anchor="middle">' + esc(tr(MONTH_NAMES[x.m]).slice(0, 3)) + '</text>';
    }).join('') + '</svg>';
    const p = game.promo, on = Calendar.promoOn(), high = !on && Calendar.baseSeason() >= PROMO_SEASON_MAX;
    h += '<div class="btnRow"><button class="btn" data-promo="1"' + (on || high ? ' disabled' : '') + ' title="' + esc(tr('Stacks with the marketing campaign')) + '">' + esc(on ? tr('Promotion runs until {month}', { month: mname(p.until, 'gen') }) : tr('Off-season promotion: {money} a month for {n} months, demand ×{x}', { money: fmtMoney(Calendar.promoCost()), n: PROMO_MONTHS, x: PROMO_DEMAND })) + '</button>' + (high ? '<span class="fine">' + esc(tr('Not now: the demand is already high')) + '</span>' : '') + '</div>' + needLine(on || high ? null : Calendar.promoCost());
    // round 2 · T2: the marketing campaign — more demand for money, from rank CAMPAIGN_RANK
    if (game.rank >= CAMPAIGN_RANK) {
      const cOn = Calendar.campaignOn(), c = game.campaign;
      h += '<div class="btnRow"><button class="btn" data-campaign="1"' + (cOn ? ' disabled' : '') + '>' + esc(cOn ? tr('Campaign runs until {month}', { month: mname(c.until, 'gen') })
        : tr('Marketing campaign: {money} a month for {n} months, demand ×{x}', { money: fmtMoney(Calendar.campaignCost()), n: CAMPAIGN_MONTHS, x: CAMPAIGN_DEMAND })) + '</button></div>' + needLine(cOn ? null : Calendar.campaignCost());
    }
    return h;
  }

  // (round 6 · group 3) a price the money does not reach says so under its button: the price, what is there, what is short
  function needLine(cost) {
    const m = cost > 0 ? Lacks.money(cost) : null;
    return m ? '<p class="fine bad">' + esc(m.text) + '</p>' : '';
  }

  // ---------- the tabs ----------
  const TABS = [['money', '🪙', 'Money'], ['ops', '⚙️', 'Ops centre'], ['depts', '👔', 'Departments'], ['analytics', '📊', 'Analytics']];
  let tab = 'money';
  // (round 7 · group G) whether a tab has something to show yet
  function tabOpen(k) {
    if (k === 'depts') return People.list().length > 0;
    if (k === 'analytics') {
      const ff = game.stats && game.stats.firstFlight;
      return game.rank >= ANALYTICS_RANK || (!!ff && game.month - ff.month + 1 >= ANALYTICS_FLIGHT_MONTH);
    }
    return true;
  }
  const FALLBACK = { depts: 'ops', analytics: 'money' };
  function tabsHtml() {
    const alert = (k) => {
      if (k === 'depts') { const n = PeopleUI.pending(); return n ? '<i class="tabN">' + n + '</i>' : ''; }
      if (k === 'ops') {
        const s = game.people && game.people.strike, bad = (s && People.striking(s.dept)) || (game.day && game.phase === 'day' && Systems.list().some((d) => Systems.down(d)));
        return bad ? '<i class="tabN">!</i>' : '';
      }
      return '';
    };
    return '<div class="finTabs" role="tablist">' + TABS.filter(([k]) => tabOpen(k)).map(([k, ico, name]) => '<button class="' + (k === tab ? 'on' : '') + '" data-tab="' + k + '" role="tab" title="' + esc(tr(name)) + '" aria-label="' + esc(tr(name)) + '">' +
      '<span>' + ico + '</span><span class="tl"> ' + esc(tr(name)) + '</span>' + alert(k) + '</button>').join('') + '</div>';
  }
  function render() {
    if (!tabOpen(tab)) tab = FALLBACK[tab] || 'money';
    let h = '<div class="scrHead"><h1>🪙 ' + esc(tr('Finance')) + '</h1><button class="x" data-act="close" aria-label="' + esc(tr('Close')) + '">✖</button></div>' + tabsHtml();
    if (tab === 'ops') h += OpsCenter.html();
    else if (tab === 'depts') h += PeopleUI.html();
    else if (tab === 'analytics') h += analytics();
    else h += money();
    setHtml(panel, h);
    if (tab === 'depts') PeopleUI.paint(panel);
    // a tab row wider than the panel (Russian on a phone) fades at the edge it goes on past, as the build bar's tabs do
    const ft = panel.querySelector('.finTabs');
    if (ft) {
      const fade = () => { ft.classList.toggle('moreR', ft.scrollLeft + ft.clientWidth < ft.scrollWidth - 2); ft.classList.toggle('moreL', ft.scrollLeft > 2); };
      const on = ft.querySelector('.on');
      // (round 6 · group 1) only the strip scrolls, sideways: scrollIntoView also scrolled the whole panel up to the tabs
      if (on) {
        const a = on.getBoundingClientRect(), s = ft.getBoundingClientRect();
        if (a.left < s.left) ft.scrollLeft -= s.left - a.left; else if (a.right > s.right) ft.scrollLeft += a.right - s.right;
      }
      fade();
      ft.addEventListener('scroll', fade, { passive: true });
    }
  }

  // ---------- Analytics: a few small charts ----------
  const C_IN = '#d18f00', C_OUT = '#4fa3e0';   // income and costs (checked for colour blindness on the panel)
  const ANALYTICS_SKIP_IN = ['loan', 'refund', 'cheat'];
  const ANALYTICS_SKIP_OUT = ['build', 'land', 'systems', 'repay', 'programmes'];
  function bars(series, labels, opts) {
    const W = 420, H = 120, pad = 4, n = labels.length, k = series.length;
    const hi = Math.max(1, ...series.flatMap((s) => s.values));
    const slot = (W - pad - 4) / n, bw = Math.max(3, Math.min(16, (slot - 4) / k - 2));
    let g = '<line x1="' + pad + '" x2="' + W + '" y1="' + (H - 16) + '" y2="' + (H - 16) + '" stroke="rgba(255,255,255,0.25)"/>';
    g += '<line x1="' + pad + '" x2="' + W + '" y1="14" y2="14" stroke="rgba(255,255,255,0.08)" stroke-dasharray="3 3"/>';
    g += '<text x="' + (pad + 2) + '" y="10">' + esc(opts.fmt(hi)) + '</text>';
    for (let i = 0; i < n; i++) {
      const x0 = pad + 2 + i * slot + (slot - k * (bw + 2)) / 2;
      series.forEach((s, j) => {
        const v = s.values[i], hgt = (H - 16 - 14) * v / hi;
        if (v > 0) g += '<rect x="' + (x0 + j * (bw + 2)).toFixed(1) + '" y="' + (H - 16 - hgt).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + hgt.toFixed(1) + '" rx="2" fill="' + s.color + '"><title>' +
          esc(labels[i] + ' · ' + s.name + ': ' + opts.fmt(v)) + '</title></rect>';
      });
      if (n <= 12 || i % 2 === 0) g += '<text x="' + (pad + 2 + i * slot + slot / 2).toFixed(1) + '" y="' + (H - 3) + '" text-anchor="middle">' + esc(opts.short[i]) + '</text>';
    }
    const legend = series.length > 1 ? '<div class="legend">' + series.map((s) => '<span><i style="background:' + s.color + '"></i>' + esc(s.name) + '</span>').join('') + '</div>' : '';
    return legend + '<svg class="chart bars" viewBox="0 0 ' + W + ' ' + H + '">' + g + '</svg>';
  }
  function analytics() {
    const hist = game.finance.history.slice(-ANALYTICS_MONTHS);
    let h = '';
    if (!hist.length) h += '<p class="muted">' + esc(tr('The charts grow month by month: the first one closes at the night.')) + '</p>';
    else {
      const labels = hist.map((e) => Calendar.label(e.month)), short = hist.map((e) => tr(MONTH_NAMES[Calendar.of(e.month).m]).slice(0, 3));
      // the running money: without building, loans, refunds and cheats (a month of building would dwarf the rest)
      const sum = (o, skip) => Object.keys(o || {}).reduce((s, k) => s + (skip.indexOf(k) >= 0 ? 0 : o[k]), 0);
      const inc = hist.map((e) => sum(e.in, ANALYTICS_SKIP_IN)), out = hist.map((e) => sum(e.out, ANALYTICS_SKIP_OUT));
      h += '<div class="finGrid"><div><h3>' + esc(tr('Running income and costs')) + '</h3>' + bars([
        { name: tr('Income'), color: C_IN, values: inc },
        { name: tr('Costs'), color: C_OUT, values: out }], labels, { fmt: fmtMoney, short });
      let bi = 0;
      for (let i = 1; i < hist.length; i++) if (inc[i] - out[i] > inc[bi] - out[bi]) bi = i;
      const bn = inc[bi] - out[bi];
      h += '<p class="fine">' + esc(tr('Without building, systems bought and loans. Best month: {date}, {money}', { date: Calendar.label(hist[bi].month), money: (bn >= 0 ? '+' : '−') + fmtMoney(Math.abs(bn)) })) + '</p></div>';
      const pm = (game.stats && game.stats.paxMonths || []).slice(-hist.length);
      h += '<div><h3>' + esc(tr('Passengers by month')) + '</h3>';
      if (pm.length) {
        const off = hist.length - pm.length;
        h += bars([{ name: tr('Passengers'), color: C_OUT, values: pm }], labels.slice(off), { fmt: fmtNum, short: short.slice(off) });
        h += '<p class="fine">' + esc(tr('{n} passengers in the last 12 months', { n: fmtNum(game.paxYear || 0) })) + '</p>';
      } else h += '<p class="muted">' + esc(tr('No passengers yet.')) + '</p>';
      h += '</div></div>';
    }
    // who did today's tasks
    const st = game.day && game.day.st && game.day.st.tasks;
    h += '<h3>' + esc(tr('Today\'s tasks: who did them')) + '</h3>';
    if (!st || !(st.player + st.team + st.duty)) h += '<p class="muted">' + esc(tr('No tasks done yet today.')) + '</p>';
    else {
      const parts = [['player', '✋', tr('You'), '#d18f00'], ['team', '👷', tr('Teams and systems'), '#4fa3e0'], ['duty', '👮', tr('The duty officer (late)'), '#8796a5']];
      const tot = st.player + st.team + st.duty;
      h += '<div class="stack">' + parts.map(([k, , , c]) => (st[k] ? '<div style="flex:' + st[k] + ';background:' + c + '" title="' + st[k] + '"></div>' : '')).join('') + '</div>';
      h += '<div class="legend">' + parts.map(([k, ico, name, c]) => '<span><i style="background:' + c + '"></i>' + ico + ' ' + esc(name) + ' <b>' + (st[k] || 0) + '</b> (' + Math.round((st[k] || 0) / tot * 100) + ' %)</span>').join('') + '</div>';
      if (st.back) h += '<p class="fine">' + esc(tr('{n} tasks of services with a team or a system came back to your tray (people away, a strike, a breakdown).', { n: st.back })) + '</p>';
    }
    return h;
  }

  // ---------- Money ----------
  // round 3 · U5: the loan taken and repaid is not income or a cost: its own small table under the totals
  function loanMoves(cur, prev) {
    const a = cur.in.loan || 0, b = prev && prev.in ? prev.in.loan || 0 : 0, c = cur.out.repay || 0, d = prev && prev.out ? prev.out.repay || 0 : 0;
    if (!(a || b || c || d)) return '';
    return '<table class="lines loanMoves">' + (a || b ? '<tr><td>' + esc(tr('Loan taken')) + '</td><td>' + fmtMoney(a) + '</td><td>' + fmtMoney(b) + '</td></tr>' : '') +
      (c || d ? '<tr><td>' + esc(tr('Loan repaid')) + '</td><td>' + fmtMoney(c) + '</td><td>' + fmtMoney(d) + '</td></tr>' : '') + '</table>' +
      '<p class="fine">' + esc(tr('The loan is not counted in the totals above.')) + '</p>';
  }
  // the loan: Take / Repay by a step, by a big step or all; the debt service against what the airport earns (session 4 · A2).
  // Round 3 · U1: no button here is the "default" one — Space and Enter never move money
  function loanBlock(L) {
    const gross = Loans.earnings() + L.interest, share = gross > 0 ? L.interest / gross : (L.interest > 0 ? 1 : 0);
    const takeBtn = (a, label) => '<button class="btn" data-loan="take:' + a + '"' + (L.room > 0 ? '' : ' disabled') + '>' + esc(label) + '</button>';
    const repayBtn = (a, label) => '<button class="btn" data-loan="repay:' + a + '"' + (L.loan > 0 && game.money > 0 ? '' : ' disabled') + '>' + esc(label) + '</button>';
    const cls = share > LOAN_SERVICE_WARN ? 'bad' : share > LOAN_SERVICE_WARN / 2 ? 'mid' : 'ok';
    const can = Math.min(L.loan, Math.max(0, game.money));
    let h = '<div id="finLoan" class="loanBlock"><h3>' + esc(tr('Loan')) + '</h3><div class="facts loanFacts">' +
      '<div><span>' + esc(tr('Borrowed')) + '</span><b>' + fmtMoney(L.loan) + '</b></div>' +
      '<div><span>' + esc(tr('Limit')) + '</span><b>' + fmtMoney(L.limit) + '</b></div>' +
      '<div><span>' + esc(tr('Interest')) + '</span><b>' + tr('{p} % a year', { p: fmtDec(L.rate * 100) }) + ' · ' + fmtMoney(L.interest) + ' ' + esc(tr('a month')) + '</b></div>' +
      '<div title="' + esc(tr('Debt service: the loan interest as a share of what the airport earns before it')) + '"><span>' + esc(tr('Debt service of earnings')) + '</span><b class="' + cls + '">' + Math.round(share * 100) + ' %</b></div></div>' +
      '<p class="fine">' + esc(tr('Debt service: green under {a} %, amber up to {b} %, red above.', { a: Math.round(LOAN_SERVICE_WARN * 50), b: Math.round(LOAN_SERVICE_WARN * 100) })) + '</p>' +
      '<div class="btnRow">' + takeBtn(LOAN_STEP, tr('Take {money}', { money: fmtMoney(LOAN_STEP) })) + takeBtn(LOAN_BIG_STEP, tr('Take {money}', { money: fmtMoney(LOAN_BIG_STEP) })) +
      takeBtn('max', tr('Take the most: {money}', { money: fmtMoney(L.room) })) + '</div>' +
      (L.room > 0 ? '' : '<p class="fine bad">' + esc(tr('The bank lends nothing more now: the loan has reached its limit of {money}.', { money: fmtMoney(L.limit) })) + '</p>');
    // round 4 · B29: what "the most" would make of the loan, in years of what the airport earns a year
    if (L.room > 0) h += '<p class="fine">' + esc(L.yearsMax === Infinity ? tr('The airport earns nothing yet to pay a loan back from.')
      : tr('Taking the most makes the loan {x} years of what the airport earns a year (now {y}).', { x: fmtNum(L.yearsMax, 1), y: isFinite(L.years) ? fmtNum(L.years, 1) : '—' })) + '</p>';
    if (L.loan > 0) h += '<div class="btnRow">' + repayBtn(LOAN_STEP, tr('Repay {money}', { money: fmtMoney(LOAN_STEP) })) + repayBtn(LOAN_BIG_STEP, tr('Repay {money}', { money: fmtMoney(LOAN_BIG_STEP) })) +
      repayBtn('max', can > 0 ? tr('Repay all possible: {money}', { money: fmtMoney(can) }) : tr('Repay all (no cash)')) + '</div>';
    // round 4 · B28: why the rate moves (Loans.rate: from rank LOAN_LEVERAGE_RANK it rises with the loan in years of the airport's income)
    const lv = L.leverage, pct = (x) => fmtDec(x * 100);
    h += '<p class="fine">' + esc(lv.active ? tr("The rate rises when the loan is over {n} × a year's income: you are at {x} ×.", { n: lv.free, x: fmtNum(lv.years, 1) })
      : tr("From rank {r} the rate rises when the loan is over {n} × a year's income; with this loan it would be {p} % a year.", { r: lv.rank, n: lv.free, p: pct(lv.rateAtRank) })) + '</p>';
    // round 4 · second pass, G6: a loan near the limit pays more still
    if (lv.active) h += '<p class="fine">' + esc(tr("A loan above {p} % of the bank's limit costs more still: up to × {x} the rate at the limit.", { p: Math.round(LOAN_ZONE_FROM * 100), x: fmtNum(1 + LOAN_ZONE_K, 1) })) + '</p>';
    // round 4 · B30: the limit moves with what the airport earned over the year; a loan above it is not called in
    if (L.over > 0) h += '<p class="fine bad">' + esc(tr('The loan is {money} over the limit: the bank lends nothing more, and calls nothing in.', { money: fmtMoney(L.over) })) + '</p>';
    else if (L.fell > 0) h += '<p class="fine mid">' + esc(tr('The limit is {money} lower than its best this year (what the airport earns fell): that much less room.', { money: fmtMoney(L.fell) })) + '</p>';
    return h + '<p class="fine">' + esc(tr('The bank lends up to a share of what is built plus {n} months of what the airport earns, but never more than {y} years of a year\'s earnings.', { n: LOAN_PROFIT_MONTHS, y: fmtDec(diff().loanYears), count: diff().loanYears })) + '</p>' +
      // (round 4 · second pass, G2/G6: the grants are not earnings; the first loan is only the start)
      '<p class="fine">' + esc(tr("The owner's and the state's grants do not count as earnings. The first loan is only the start: the next terminals take more, and the limit grows as the airport earns.")) + '</p></div>';
  }
  // round 4 · B31: the state's grant to a small remote airport and when it ends
  function grantLine() {
    const c = countryDef();
    if (!c.pso || c.pso.indexOf(game.site) < 0 || game.rank > PSO_RANK_MAX) return '';
    return '<p class="fine">' + esc(tr('State grant while the airport is small: {money} a month, until rank {n}.', { money: fmtMoney(Math.round(PSO_GRANT * c.price)), n: PSO_RANK_MAX + 1 })) + '</p>';
  }
  // round 5 · group 2: under the income lines, the fuel fee the supplier's truck took last month (money not earned; nothing is fined for it)
  function fuelNote() {
    const fi = Turnaround.fuelInfo(), miss = fi.last ? Math.round(fi.farm ? fi.last.missed : fi.last.missedNoFarm) : 0;
    if (!(miss > 0)) return '';
    return '<p class="fine mid">' + esc(fi.farm ? tr('Fuel fee not earned last month: {money}. All your fuel trucks were busy, so the supplier\'s truck fuelled those flights (no fine). Another truck costs {price}.', { money: fmtMoney(miss), price: fmtMoney(fi.price) })
      : tr('Fuel fee not earned last month: {money}. Without a fuel farm the supplier\'s truck fuels every flight. A farm costs {price}.', { money: fmtMoney(miss), price: fmtMoney(fi.price) })) + '</p>';
  }
  function money() {
    const prev = game.finance.history[game.finance.history.length - 1];
    const cur = game.finance.cur, L = Loans.info(), m = Finance.monthly();
    let h = '<div class="facts big"><div><span>' + esc(tr('Money')) + '</span><b class="' + (game.money < 0 ? 'bad' : '') + '">' + fmtMoney(game.money) + '</b></div>' +
      '<div><span>' + esc(tr('Loan')) + '</span><b>' + fmtMoney(L.loan) + '</b></div>' +
      '<div><span>' + esc(tr('Upkeep and wages a month')) + '</span><b>' + fmtMoney(m.total) + '</b></div>' +
      '<div><span>' + esc(tr('Passengers a year')) + '</span><b>' + fmtNum(game.paxYear || 0) + '</b></div>' +
      (Debt.months() ? '<div><span>' + esc(tr('Months in the red')) + '</span><b class="bad">' + Debt.months() + ' / ' + Debt.limit() + '</b></div>' : '') + '</div>';
    h += '<div class="finGrid"><div>';
    // round 4 · B34: after the dawn the played day has not begun: the column shows last month as an estimate, not a row of zeros
    const early = !!prev && (game.phase === 'night' || Month.dayFraction() < FINANCE_ESTIMATE_DAY);
    const now = early ? prev : cur;
    const head = '<tr><th></th><th>' + esc(early ? tr('Estimate') : tr('This month')) + '</th><th>' + esc(prev ? Calendar.label(prev.month) : tr('Last month')) + '</th></tr>';
    h += '<h3>' + esc(tr('Income')) + '</h3><table class="lines' + (early ? ' est' : '') + '">' + head + lines(FINANCE_IN, now.in, prev && prev.in, '+', 'loan') + '</table>';
    h += fuelNote();
    h += '<h3>' + esc(tr('Costs')) + '</h3><table class="lines' + (early ? ' est' : '') + '">' + head + lines(FINANCE_OUT, now.out, prev && prev.out, '−', 'repay') + '</table>' + loanMoves(cur, prev);
    // round 4 · B34: the totals above include building (and the loan is left out): the result of running the airport is its own line
    // (this month's column has only the played day, with no upkeep or wages yet: its result is shown only as the estimate)
    const rs = (e) => (e ? Finance.ops(e) : 0), rc = early ? rs(prev) : null, rp = rs(prev);
    const cell = (v) => (v === null ? '<td class="muted">—</td>' : '<td class="' + (v >= 0 ? 'ok' : 'bad') + '">' + (v >= 0 ? '+' : '−') + fmtMoney(Math.abs(v)) + '</td>');
    h += '<table class="lines result"><tr class="total"><td>' + esc(tr('Result of running the airport')) + '</td>' + cell(rc) + (prev ? cell(rp) : '<td></td>') + '</tr></table>';
    h += '<p class="fine">' + esc(tr('The result is the income less the costs without building, land, systems and programmes bought, grants and the loan: what running the airport earned. The night report calls it \"Earned this month\".')) + '</p>';
    h += '<p class="fine">' + esc(early ? tr('The day has not been played yet: the column is last month as an estimate. At the night the month is counted from the played day, and the upkeep and wages are paid.')
      : tr('This month: the played day so far, 0 where nothing has happened yet. At the night the other days of the month are counted like it, and the upkeep and wages are paid.')) + '</p>';
    h += grantLine();
    h += '</div><div>';
    h += '<h3>' + esc(tr('Money by month')) + '</h3>' + chart();
    h += loanBlock(L);
    h += ProgrammesUI.html();   // (round 3 · LATE: the grand programmes, ui/programmes.js; playtest round 4 · D23: up here, after the loan and before the season and the charges)
    h += season();
    // the charges
    h += '<h3>' + esc(tr('Charges')) + '</h3><div class="charges">';
    // round 4 · B33: the mood of the airlines that use each kind of terminal, next to its charges (High pulls it down, under GROW_MOOD they stop growing)
    const moodOf = (kind) => {
      let s = 0, n = 0;
      for (const id of Object.keys(game.airlines)) {
        const al = game.airlines[id], t = al.term && run.byId.get(al.term);
        if (t && t.kind === kind) { s += al.mood; n++; }
      }
      return n ? Math.round(s / n) : null;
    };
    for (const kind of TERMINAL_KIND_ORDER) {
      const lv = game.charges[kind], mood = moodOf(kind);
      h += '<div class="chRow"><span>' + esc(trIn('terminal', TERMINAL_KINDS[kind].name)) +
        (mood === null ? '' : ' <small class="mood ' + (mood >= GROW_MOOD ? 'ok' : mood >= LEAVE_MOOD + 10 ? 'mid' : 'bad') + '" title="' + esc(tr('The airlines here: their mood. Below {g} they stop growing, below {l} they cut flights.', { g: GROW_MOOD, l: LEAVE_MOOD })) + '">' + esc(tr('mood {n}', { n: mood })) + '</small>') +
        '</span><div class="seg">' +
        LEVELS.map(([k, n]) => '<button class="btn toggle' + (k === lv ? ' on' : '') + '" data-charge="' + kind + ':' + k + '">' + esc(tr(n)) + '</button>').join('') + '</div></div>';
    }
    h += '<p class="fine">' + esc(tr('Low: draws airlines and growth, earns less · High: more money now, but the airlines grow unhappy: under {g} in mood they stop growing, under {l} they cut flights, and fewer passengers come. In a season of full flights it is a lever; while the airport is growing it holds the growth back.', { g: GROW_MOOD, l: LEAVE_MOOD })) + '</p></div>';
    h += '</div></div>';
    h += '<h3>' + esc(tr('Payback of investments')) + '</h3>' + Development.paybackHtml();
    h += '<p class="fine">' + esc(tr('What each would earn and cost a month on a year\'s average traffic, and how long its price takes to come back (at double the traffic too). A building that adds only what is not short now earns nothing yet. The full list by rank: Development (D).')) + '</p>';
    return h;
  }

  // (round 7 · group G) the grand programmes' fold: the player's own open / close is kept (a toggle event also comes from a fold drawn open)
  panel.addEventListener('click', (e) => {
    const sm = e.target.closest('#finProg > summary');
    if (sm) ProgrammesUI.toggled(!sm.parentElement.open);
  });
  panel.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    if (b.dataset.act === 'close') { closeScreen(); return; }
    if (b.dataset.tab) { tab = b.dataset.tab; OpsCenter.reset(); Sfx.click(); render(); panel.scrollTop = 0; return; }
    if (tab === 'ops') { if (OpsCenter.click(b)) { if (state === 'screen' && Screens.current === 'finance') { render(); scrollRow(); } } return; }
    if (tab === 'depts') { if (PeopleUI.click(b)) { if (state === 'screen' && Screens.current === 'finance') render(); } return; }
    let r = null;
    if (b.dataset.promo) { r = Actions.startPromo(); if (r.ok) Hud.banner(tr('Promotion started: demand ×{x} for {n} months', { x: PROMO_DEMAND, n: PROMO_MONTHS })); }
    if (b.dataset.campaign) { r = Actions.startCampaign(); if (r.ok) Hud.banner(tr('Campaign started: demand ×{x} for {n} months', { x: CAMPAIGN_DEMAND, n: CAMPAIGN_MONTHS })); }
    if (b.dataset.prog) { r = ProgrammesUI.click(b); if (r.ok) Hud.banner(r.banner); }   // (round 3 · LATE)
    if (b.dataset.charge) { const [kind, lv] = b.dataset.charge.split(':'); r = Actions.setCharges(kind, lv); }
    if (b.dataset.loan && b.dataset.loan.startsWith('take')) { const a = b.dataset.loan.split(':')[1]; r = Actions.takeLoan(a === 'max' ? Loans.room() : +a || undefined); if (r.ok) Hud.banner(tr('Loan taken: +{money}', { money: fmtMoney(r.amount) })); }
    if (b.dataset.loan && b.dataset.loan.startsWith('repay')) { const a = b.dataset.loan.split(':')[1]; r = Actions.repayLoan(a === 'max' ? game.loan : +a || undefined); if (r.ok) Hud.banner(tr('Loan repaid: {money}', { money: fmtMoney(r.amount) })); }
    if (r && !r.ok) { Hud.banner(Lacks.text(r) || r.reason); Sfx.error(); } else if (r) Sfx.click();
    render();
  });

  // the Ops centre's row it asked for (OpsCenter.focus): scrolled to the top of the panel with its detail under it (round 7 · group B: the calls to hire land on the row)
  function scrollRow() {
    const dom = OpsCenter.takeScroll(), row = dom && panel.querySelector('.svc[data-dom="' + dom + '"]');
    if (row) requestAnimationFrame(() => row.scrollIntoView({ block: 'start' }));
  }
  // opts: { tab, dom, step, focus } — the tab to show (Money by default), a service of the Ops centre to open (and the step of its ladder to pick: by
  // default step 1 of a service still by hand), and 'loan': scroll to the loan block and flash it (the debt letter's Take a loan, the rank 2 card's tip)
  function open(opts) {
    tab = (opts && opts.tab) || 'money';
    if (opts && opts.dom) OpsCenter.focus(opts.dom, opts.step); else OpsCenter.reset();
    if (opts && opts.focus === 'prog') ProgrammesUI.reveal();
    render();
    if (opts && opts.focus === 'loan' && tab === 'money') {
      const box = panel.querySelector('#finLoan');
      if (box) { box.classList.add('flash'); requestAnimationFrame(() => box.scrollIntoView({ block: 'center' })); }
    }
    if (opts && opts.focus === 'prog' && tab === 'money') {     // (playtest round 4 · D23: Development's "Grand programmes")
      const box = panel.querySelector('#finProg');
      if (box) requestAnimationFrame(() => box.scrollIntoView({ block: 'start' }));
    }
    if (opts && opts.dom) scrollRow();
  }

  return { open, render, get tab() { return tab; } };
})();
