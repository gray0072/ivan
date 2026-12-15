'use strict';

// Sky Hub — the Grand programmes screen (round 3 · LATE; SPEC.md › Airport growth: grand programmes; the rules in sim/programmes.js, the table in
// data/programmes.js). Round 7 · group В (the owner: "big bulky menus can be moved out too, e.g. programmes"; docs/game-ui.md rules 1, 6, 9, 10): it was a
// block (then a fold) of the Finance screen's Money tab, five cards each repeating "Needs 2 427 M: you have 381 M, 2 046 M short"; now it is a screen of
// its own, from PROG_RANK, opened from Development's header ("Grand programmes ▸"), its item of the "Other" fold, the rank card and the asks' "Show me"
// (openScreen('programmes')). On top one line "Each: <price> · you have <money>" (or "From …" when the prices differ), then a compact table — the
// programme and its level, what a level does, the figure now → after (Programmes.info: what, from, to) and Buy (never the keyboard default: `primary`,
// tools/default-check.js) —, a line under the sponsorship's row when it pays back or not, the prestige of the galas and how the price grows.

const ProgrammesUI = (() => {
  const panel = document.getElementById('progPanel');
  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const isTop = (id) => id !== 'sponsor' && Programmes.level(id) >= Programmes.max(id);
  let msg = null;                   // the last purchase: { text, bad }

  function row(p) {
    const id = p.id, lv = Programmes.level(id), max = Programmes.max(id), c = Programmes.check(id), cost = Programmes.cost(id), top = isTop(id);
    let sub = tr('Level {n} / {max}', { n: lv, max });
    if (id === 'sponsor' && lv) sub += ' · ' + tr('until {month}', { month: Calendar.label(Programmes.state().sponsor.until, 'gen') });
    if (id === 'gala') sub = tr('Galas held: {n} / {max}', { n: lv, max });
    const label = id === 'gala' ? tr('Hold the gala: {money}', { money: fmtMoney(cost) })
      : id === 'sponsor' && lv >= max ? tr('Renew: {money}', { money: fmtMoney(cost) })
        : tr('Level {n}: {money}', { n: Programmes.next(id), money: fmtMoney(cost) });
    // (playtest round 4 · D23) what the next level does for this airport in numbers, and whether it pays back
    let info = { effect: '', money: { kind: 'score' }, what: '', from: null, to: '' };
    if (!top) { try { info = Programmes.info(id); } catch (e) { /* the row still shows its text */ } }
    const mo = info.money;
    // (round 7 · group В) a programme that earns nothing said "its price would take Infinity y": the clause goes when the months are not finite
    const pay = top || mo.kind === 'score' ? '' : mo.kind === 'pays' ? '<small class="ok">' + esc(tr('Pays back in {t} at best: more passengers, if the airport can serve them', { t: Ranks.monthsText(mo.months) })) + '</small>'
      : mo.kind === 'none' ? ''
        // (round 7 · Д+Е: "+4 333 a month · its price would come back in 384 y 7 mo") the gain with its unit, and no centuries
        : '<small class="bad">' + esc(mo.gain > 0 ? tr('Does not pay back: at best +{money} a month', { money: fmtMoney(mo.gain) }) : tr('Does not pay back: it earns nothing back yet')) + '</small>';
    const now = top ? '' : info.from === null || info.from === undefined ? esc(info.to) : esc(info.from) + ' → <b>' + esc(info.to) + '</b>';
    const why = !c.ok && !top ? (Lacks.isMoney(c.reason) ? tr('Not enough money: {money} short', { money: fmtMoney(Math.max(0, cost - game.money)) }) : Lacks.text(c, { price: false })) : '';
    return '<tr><td class="progName"><span class="progIcon">' + p.icon + '</span><span><b>' + esc(tr(p.name)) + '</b><small>' + esc(sub) + '</small></span></td>' +
      '<td class="progGives"><span>' + esc(tr(p.text, { x: Programmes.step(id) })) + '</span>' + pay + '</td>' +
      '<td class="progNow">' + (info.what ? '<small>' + esc(info.what) + '</small>' : '') + now + '</td>' +
      '<td class="progBuy">' + (top ? '<b class="progDone">' + esc(tr('Top level')) + '</b>'
        : '<button class="btn' + (c.ok && mo.kind !== 'none' ? ' primary' : '') + '" data-prog="' + id + '"' + (c.ok ? '' : ' disabled') + '>' + esc(label) + '</button>' + (why ? '<small class="bad">' + esc(why) + '</small>' : '')) + '</td></tr>';
  }

  function render() {
    if (!game) return;
    let h = '<div class="scrHead"><h1>🏆 ' + esc(tr('Grand programmes')) + '</h1><button class="x" data-act="close" aria-label="' + esc(tr('Close')) + '">✖</button></div>';
    if (!Programmes.open()) {
      setHtml(panel, h + '<p class="muted">' + esc(tr('The grand programmes open at rank {n}.', { n: PROG_RANK })) + '</p>');
      return;
    }
    const list = Programmes.list(), costs = list.filter((p) => !isTop(p.id)).map((p) => Programmes.cost(p.id));
    if (costs.length) {
      const lo = Math.min(...costs), hi = Math.max(...costs), have = fmtMoney(Math.max(0, game.money));
      h += '<p class="progHead"><b>' + esc(lo === hi ? tr('Each: {money}', { money: fmtMoney(lo) }) : tr('From {money}', { money: fmtMoney(lo) })) + '</b> · ' + esc(tr('you have {money}', { money: have })) + '</p>';
    }
    if (msg) h += '<p class="opsMsg ' + (msg.bad ? 'bad' : 'ok') + '">' + esc(msg.text) + '</p>';
    h += '<table class="progTable"><tr><th></th><th>' + esc(tr('What a level does')) + '</th><th>' + esc(tr('Now → after')) + '</th><th></th></tr>' + list.map(row).join('') + '</table>';
    const pr = Programmes.prestige();
    h += '<p class="fine">' + esc(pr.title ? tr('Prestige: the title "Airport of the decade" since {month}.', { month: Calendar.label(pr.title.month, 'gen') })
      : tr('Prestige: {n} of {max} galas towards the title "Airport of the decade".', { n: pr.galas, max: pr.need })) + ' ' +
      esc(tr('A level costs {n} months of what the airport earns, and more with every level.', { n: PROG_COST_MONTHS })) + '</p>';
    h += '<p class="fine">' + esc(tr('Every programme but the sponsorship buys a score, not money.')) + '</p>';
    setHtml(panel, h);
  }

  panel.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    if (b.dataset.act === 'close') { closeScreen(); return; }
    if (!b.dataset.prog) return;
    const p = Programmes.def(b.dataset.prog), r = Actions.buyProgramme(b.dataset.prog);
    if (r.ok) {
      msg = { text: '✅ ' + (p.id === 'gala' ? tr('The gala is held: the airlines and the passengers are delighted') : tr('{name}: level {n}', { name: tr(p.name), n: r.level })) + ' · ' + fmtMoney(r.cost) };
      Sfx.click();
    } else { msg = { text: Lacks.text(r) || r.reason, bad: true }; Sfx.error(); }
    render();
  });
  function open() { msg = null; render(); }

  // the title "Airport of the decade" (the galas): a banner, queued behind the gala's own line
  GameEvents.on('title', () => {
    setTimeout(() => { if (!preview && (state === 'playing' || state === 'screen')) Hud.news('🏆 ' + tr('Airport of the decade: the title is yours!')); }, 0);
  });

  return { open, render };
})();
