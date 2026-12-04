'use strict';

// Sky Hub — the Finance screen (SPEC.md › Экраны: "Финансы", key F or the money in the HUD; it stops the game while
// open): the money and the loan; income and costs by line (FINANCE_IN / FINANCE_OUT) for this month so far (the played
// day: the other days are counted at the night) and for the last month; what the airport costs a month now (upkeep
// and wages); a small chart of the money at the end of each month (CHART_MONTHS); the charges Low / Normal / High for
// each kind of terminal (Actions.setCharges); the loan (Loans.info(): Take / Repay by LOAN_STEP, the limit, the
// interest). game.js opens it through openScreen('finance').

const FinanceScreen = (() => {
  const panel = document.getElementById('financePanel');
  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const LEVELS = [['low', 'Low'], ['normal', 'Normal'], ['high', 'High']];

  function lines(order, cur, prev, sign) {
    let h = '', sc = 0, sp = 0;
    for (const k of order) {
      const a = cur[k] || 0, b = prev ? prev[k] || 0 : 0;
      sc += a; sp += b;
      if (!a && !b) continue;
      h += '<tr><td>' + esc(tr(FINANCE_NAMES[k] || k)) + '</td><td>' + (a ? fmtMoney(a) : '—') + '</td><td>' + (b ? fmtMoney(b) : '—') + '</td></tr>';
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
    const W = 320, H = 90, lo = Math.min(0, ...pts), hi = Math.max(1, ...pts), k = (H - 14) / (hi - lo || 1);
    const x = (i) => 4 + i * (W - 8) / (pts.length - 1), y = (v) => H - 7 - (v - lo) * k;
    const path = pts.map((v, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1)).join(' ');
    const area = path + ' L' + x(pts.length - 1).toFixed(1) + ' ' + y(lo).toFixed(1) + ' L' + x(0).toFixed(1) + ' ' + y(lo).toFixed(1) + ' Z';
    return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none">' +
      '<path d="' + area + '" fill="rgba(255,179,0,0.16)"/>' +
      (lo < 0 ? '<line x1="0" x2="' + W + '" y1="' + y(0).toFixed(1) + '" y2="' + y(0).toFixed(1) + '" stroke="rgba(255,120,100,0.7)" stroke-dasharray="4 3"/>' : '') +
      '<path d="' + path + '" fill="none" stroke="#ffb300" stroke-width="2" vector-effect="non-scaling-stroke"/>' +
      '<circle cx="' + x(pts.length - 1).toFixed(1) + '" cy="' + y(game.money).toFixed(1) + '" r="3.5" fill="#fff"/></svg>' +
      '<div class="chartAxis"><span>' + esc(Calendar.label(hist[0].month)) + '</span><span>' + esc(tr('now')) + ' · 🪙 ' + fmtMoney(game.money) + '</span></div>';
  }

  function render() {
    const prev = game.finance.history[game.finance.history.length - 1];
    const cur = game.finance.cur, L = Loans.info(), m = Finance.monthly();
    let h = '<div class="scrHead"><h1>🪙 ' + esc(tr('Finance')) + '</h1><button class="x" data-act="close" aria-label="Close">✖</button></div>';
    h += '<div class="facts big"><div><span>' + esc(tr('Money')) + '</span><b class="' + (game.money < 0 ? 'bad' : '') + '">' + fmtMoney(game.money) + '</b></div>' +
      '<div><span>' + esc(tr('Loan')) + '</span><b>' + fmtMoney(L.loan) + '</b></div>' +
      '<div><span>' + esc(tr('Upkeep and wages a month')) + '</span><b>' + fmtMoney(m.total) + '</b></div>' +
      '<div><span>' + esc(tr('Passengers a year')) + '</span><b>' + fmtNum(game.paxYear || 0) + '</b></div></div>';
    h += '<div class="finGrid"><div>';
    const head = '<tr><th></th><th>' + esc(tr('This month')) + '</th><th>' + esc(prev ? Calendar.label(prev.month) : tr('Last month')) + '</th></tr>';
    h += '<h3>' + esc(tr('Income')) + '</h3><table class="lines">' + head + lines(FINANCE_IN, cur.in, prev && prev.in, '+') + '</table>';
    h += '<h3>' + esc(tr('Costs')) + '</h3><table class="lines">' + head + lines(FINANCE_OUT, cur.out, prev && prev.out, '−') + '</table>';
    h += '<p class="fine">' + esc(tr('This month: the played day so far. At the night the other days of the month are counted like it, and the upkeep and wages are paid.')) + '</p>';
    h += '</div><div>';
    h += '<h3>' + esc(tr('Money by month')) + '</h3>' + chart();
    // the charges
    h += '<h3>' + esc(tr('Charges')) + '</h3><div class="charges">';
    for (const kind of TERMINAL_KIND_ORDER) {
      const lv = game.charges[kind];
      h += '<div class="chRow"><span>' + esc(tr(TERMINAL_KINDS[kind].name)) + '</span><div class="seg">' +
        LEVELS.map(([k, n]) => '<button class="btn toggle' + (k === lv ? ' on' : '') + '" data-charge="' + kind + ':' + k + '">' + esc(tr(n)) + '</button>').join('') + '</div></div>';
    }
    h += '<p class="fine">' + esc(tr('Low: draws airlines and growth, earns less · High: more money now, airlines grumble')) + '</p></div>';
    // the loan
    const step = LOAN_STEP;
    h += '<h3>' + esc(tr('Loan')) + '</h3><div class="facts">' +
      '<div><span>' + esc(tr('Borrowed')) + '</span><b>' + fmtMoney(L.loan) + '</b></div>' +
      '<div><span>' + esc(tr('Limit')) + '</span><b>' + fmtMoney(L.limit) + '</b></div>' +
      '<div><span>' + esc(tr('Interest')) + '</span><b>' + tr('{p} % a year', { p: (L.rate * 100).toFixed(1).replace(/\.0$/, '') }) + ' · ' + fmtMoney(L.interest) + ' ' + esc(tr('a month')) + '</b></div></div>' +
      '<div class="btnRow">' +
      '<button class="btn default" data-loan="take"' + (L.room > 0 ? '' : ' disabled') + '>' + esc(tr('Take {money}', { money: fmtMoney(Math.min(step, L.room) || step) })) + '</button>' +
      '<button class="btn" data-loan="repay"' + (L.loan > 0 && game.money > 0 ? '' : ' disabled') + '>' + esc(tr('Repay {money}', { money: fmtMoney(Math.min(step, L.loan || step)) })) + '</button></div>';
    h += '</div></div>';
    panel.innerHTML = h;
  }

  panel.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    if (b.dataset.act === 'close') { closeScreen(); return; }
    let r = null;
    if (b.dataset.charge) { const [kind, lv] = b.dataset.charge.split(':'); r = Actions.setCharges(kind, lv); }
    if (b.dataset.loan === 'take') { r = Actions.takeLoan(); if (r.ok) Hud.banner(tr('Loan taken: +{money}', { money: fmtMoney(r.amount) })); }
    if (b.dataset.loan === 'repay') { r = Actions.repayLoan(); if (r.ok) Hud.banner(tr('Loan repaid: {money}', { money: fmtMoney(r.amount) })); }
    if (r && !r.ok) { Hud.banner(r.reason); Sfx.error(); } else if (r) Sfx.click();
    render();
  });

  return { open: render, render };
})();
