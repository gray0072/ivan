'use strict';

// Sky Hub — the checkpoints on screen (SPEC.md › Loans and bankruptcy, › Screens: "Pause: Saves",
// "Bankruptcy"): the pause's Saves — this game's checkpoints (Checkpoints.list(): the dawns of the last months and the
// start of each rank) with their date, rank, money, loan and months in the red; pick one and Load it (a second tap
// confirms: today's progress is lost) — and the bankruptcy screen when the owner fires the director (Debt.screen()):
// what happened, the same list, the difficulty (the current one picked) → Continue from here (Actions.restoreCheckpoint
// with the difficulty) or Start over (New game). game.js opens them through Screens.show('saves') from the pause and
// openScreen('bankrupt') on the `bankrupt` event (or a saved game that is over), and does the rest of the flow
// through `onRestored` / `onStartOver`.

const CheckpointsUI = (() => {
  const saves = document.getElementById('savesPanel');
  const bank = document.getElementById('bankruptPanel');
  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  let picked = null, sure = false, diffPick = null;
  let chosen = false;       // a row of the Saves list was clicked: only then Space / Enter loads (before, they go Back)

  // ---------- the list ----------
  function title(c) {
    return c.kind === 'rank'
      ? '🏆 ' + tr('The start of rank {n} · {name}', { n: c.rank, name: tr(RANKS[c.rank - 1].name) })
      : '🌅 ' + tr('The dawn of {date}', { date: c.label });
  }
  function listHtml(list) {
    const healthy = list.find((c) => c.kind === 'dawn' && c.healthy), healthyId = healthy ? healthy.id : null;
    if (!list.length) return '<p class="muted">' + esc(tr('No checkpoints yet: the first one is kept at the next dawn.')) + '</p>';
    if (!list.some((c) => c.id === picked)) picked = list[0].id;
    return '<div class="cpList">' + list.map((c) => {
      const money = '<b class="' + (c.money < 0 ? 'bad' : '') + '">🪙 ' + esc(fmtMoney(c.money)) + '</b>';
      const bits = [esc(c.kind === 'rank' ? c.label : Lacks.rankShort(c.rank)), money];
      // (round 9 · 15) how far back it goes: the months lost
      const back = game ? game.month - c.month : 0;
      if (back > 0) bits.push(esc(tr('{n} month back|{n} months back', { n: back })));
      if (c.loan) bits.push(esc(tr('loan {money}', { money: fmtMoney(c.loan) })));
      if (c.id === healthyId && list.some((x) => x.money < 0 || x.debt)) bits.push('<span class="ok">' + esc(tr('before the first red month')) + '</span>');
      if (c.debt) bits.push('<span class="bad">' + esc(c.debt === 1 ? tr('1 month in the red') : tr('{n} months in the red', { n: c.debt })) + '</span>');
      // round 4 · B26: from a checkpoint with no money to carry on the next night can fire the director again: say so (sell a building first)
      if (!c.healthy && c.money < 0 && c.debt + 1 >= Debt.limit()) bits.push('<span class="bad">' + esc(tr('the next night in the red fires you again unless you sell a building')) + '</span>');
      else if (!c.healthy && c.money < c.cost) bits.push('<span class="mid">' + esc(tr('less than a month of upkeep and wages')) + '</span>');
      return '<button class="cp' + (c.id === picked ? ' on' : '') + '" data-cp="' + esc(c.id) + '"><span class="cpTitle">' + esc(title(c)) + '</span>' +
        '<small>' + bits.join(' · ') + '</small></button>';
    }).join('') + '</div>';
  }

  // ---------- the pause's Saves ----------
  function renderSaves() {
    const list = Checkpoints.list();
    let h = '<div class="scrHead"><h1>💾 ' + esc(tr('Saves')) + '</h1><button class="x" data-act="back" aria-label="' + esc(tr('Close')) + '">✖</button></div>';
    h += '<p class="fine">' + esc(tr('The airport saves itself all the time. These checkpoints take you back: the dawns of the last months and the start of every rank.')) + '</p>';
    h += listHtml(list);
    h += '<div class="btnRow">' + (list.length ? '<button class="btn ' + (sure ? 'danger' : chosen ? 'default' : 'secondary') + '" data-act="load">' +
      esc(sure ? tr('Sure? Today\'s progress is lost') : tr('Load this checkpoint')) + '</button>' : '') +
      '<button class="btn ' + (chosen ? 'secondary' : 'default') + '" data-act="back">' + esc(tr('Back')) + '</button></div>';
    setHtml(saves, h);
  }
  saves.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.cp) { picked = b.dataset.cp; sure = false; chosen = true; Sfx.click(); renderSaves(); return; }
    if (b.dataset.act === 'back') { sure = false; Sfx.click(); Screens.show('pause'); return; }
    if (b.dataset.act === 'load') {
      if (!sure) { sure = true; Sfx.click(); renderSaves(); return; }
      sure = false;
      restore(picked, null);
    }
  });
  function openSaves() { picked = null; sure = false; chosen = false; Screens.show('saves'); renderSaves(); }

  // ---------- the bankruptcy screen ----------
  function renderBank() {
    const s = Debt.screen();
    // round 3 · U15: the way back is preselected: the last dawn in the black, when there is one
    // (round 4 · B26: the last healthy dawn — no month in the red and a month of costs in hand — or, with none, the one with the most money)
    if (!picked) { const hl = Checkpoints.best(s.checkpoints); if (hl) picked = hl.id; }
    if (!diffPick) diffPick = s.difficulty || Settings.difficulty();
    let h = '<div class="bankTop"><span class="bankIcon">📰</span><h1>' + esc(tr('The owner fires the director')) + '</h1></div>';
    h += '<p class="lead">' + esc(tr('{n} months in the red in a row ({label}): the owner has had enough and lets you go.', { n: s.months || s.debtMonths, label: s.label })) + '</p>';
    // track C: an airport that never opened says why
    const never = game && game.over ? Asks.neverOpenedText() : '';
    if (never) h += '<p class="lead bad">' + esc(never) + '</p>';
    h += '<div class="facts"><div><span>' + esc(tr('Money')) + '</span><b class="' + (s.money < 0 ? 'bad' : '') + '">' + fmtMoney(s.money) + '</b></div>' +
      '<div><span>' + esc(tr('Loan')) + '</span><b>' + fmtMoney(s.loan) + '</b></div>' +
      '<div title="' + esc(tr('The first month in the red is not counted while the bank still lends')) + '"><span>' + esc(tr('In the red at most')) + '</span><b>' + esc(tr('{n} months', { n: s.debtMonths })) + ' + ' + esc(tr('1 forgiven')) + '</b></div></div>';
    h += '<h3>' + esc(tr('Continue from a checkpoint')) + '</h3>' + listHtml(s.checkpoints);
    h += '<h3>' + esc(tr('Difficulty')) + '</h3><div class="btnRow left">' + DIFFICULTY_ORDER.map((d) =>
      '<button class="btn toggle' + (d === diffPick ? ' on' : '') + '" data-bdiff="' + d + '">' + esc(tr(DIFFICULTY_NAMES[d])) + '</button>').join('') + '</div>';
    h += '<p class="fine">' + esc(tr(DIFFICULTY_TEXT[diffPick])) + '</p>';
    h += '<div class="btnRow bankGo">' + (s.checkpoints.length ? '<button class="btn default" data-act="restore">' + esc(tr('Continue from here')) + '</button>' : '') +
      '<button class="btn' + (s.checkpoints.length ? ' secondary' : ' default') + '" data-act="new">' + esc(tr('Start over')) + '</button></div>';
    setHtml(bank, h);
  }
  bank.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.cp) { picked = b.dataset.cp; Sfx.click(); renderBank(); return; }
    if (b.dataset.bdiff) { diffPick = b.dataset.bdiff; Sfx.click(); renderBank(); return; }
    if (b.dataset.act === 'restore') { Settings.setDifficulty(diffPick); restore(picked, diffPick); return; }
    if (b.dataset.act === 'new') { Settings.setDifficulty(diffPick); Sfx.click(); api.onStartOver(); }
  });
  function openBankrupt() { picked = null; diffPick = null; renderBank(); }

  // ---------- continue from a checkpoint ----------
  function restore(id, difficulty) {
    const c = Checkpoints.list().find((x) => x.id === id);
    const r = Actions.restoreCheckpoint(id, difficulty || undefined);
    if (!r.ok) { Hud.banner(r.reason); Sfx.error(); return; }
    Sfx.done();
    api.onRestored(c);
  }

  const api = { openSaves, openBankrupt, renderSaves, renderBank, title, onRestored: () => {}, onStartOver: () => {} };
  return api;
})();
