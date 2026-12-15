'use strict';

// Sky Hub — the grand programmes block of the Finance screen's Money tab (round 3 · LATE; SPEC.md › Airport growth: grand
// programmes; the rules in sim/programmes.js, the table in data/programmes.js): one card per programme — its level, what a
// level does, the price of the next one and a button — and the prestige line of the galas. ui/finance.js puts `html()` into
// the Money tab and sends the clicks of its buttons (data-prog) to `click()`. Round 7 · group G (docs/game-ui.md rule 3): nothing before PROG_RANK (the
// rank card and Development's fold of that rank announce it), and from then a fold, closed while no programme is affordable (the player's own
// open / close is kept while the screen lives; `reveal()` opens it for Development's and the asks' "Grand programmes").

const ProgrammesUI = (() => {
  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

  function card(p) {
    const id = p.id, lv = Programmes.level(id), max = Programmes.max(id), c = Programmes.check(id), cost = Programmes.cost(id);
    const top = id !== 'sponsor' && lv >= max;
    let sub = tr('Level {n} / {max}', { n: lv, max });
    if (id === 'sponsor' && lv) sub += ' · ' + tr('until {month}', { month: Calendar.label(Programmes.state().sponsor.until, 'gen') });
    if (id === 'gala') sub = tr('Galas held: {n} / {max}', { n: lv, max });
    const label = id === 'gala' ? tr('Hold the gala: {money}', { money: fmtMoney(cost) })
      : id === 'sponsor' && lv >= max ? tr('Renew: {money}', { money: fmtMoney(cost) })
        : tr('Level {n}: {money}', { n: Programmes.next(id), money: fmtMoney(cost) });
    // (playtest round 4 · D23) what the next level does for this airport in numbers, and whether it pays back
    let info = { effect: '', money: { kind: 'score' } };
    if (!top) { try { info = Programmes.info(id); } catch (e) { /* the card still shows its text */ } }
    const mo = info.money;
    const pay = top ? '' : mo.kind === 'pays' ? '<div class="fine ok">' + esc(tr('Pays back in {t} at best: more passengers, if the airport can serve them', { t: Ranks.monthsText(mo.months) })) + '</div>'
      : mo.kind === 'never' ? '<div class="fine bad">' + esc(tr('Does not pay back: +{money} a month at best, its price would take {t}', { money: fmtMoney(mo.gain), t: Ranks.monthsText(mo.months) })) + '</div>'
        : '<div class="fine muted">' + esc(tr('Not an investment: it buys a score, not money')) + '</div>';
    return '<div class="progCard"><span class="progIcon">' + p.icon + '</span><div class="progMain"><b>' + esc(tr(p.name)) + '</b> <small>' + esc(sub) + '</small>' +
      '<div class="fine">' + esc(tr(p.text, { x: Programmes.step(id) })) + '</div>' +
      (info.effect ? '<div class="fine">' + esc(info.effect) + '</div>' : '') + pay +
      (!c.ok && !top ? '<div class="fine">' + esc(Lacks.text(c, { price: false })) + '</div>' : '') + '</div>' +
      (top ? '<b class="progDone">' + esc(tr('Top level')) + '</b>' : '<button class="btn' + (c.ok ? ' primary' : '') + '" data-prog="' + id + '"' + (c.ok ? '' : ' disabled') + '>' + esc(label) + '</button>') + '</div>';
  }

  let foldOpen = null;              // the player's own choice of the fold (null: open only while a programme is affordable)
  function html() {
    if (!Programmes.open()) return '';
    const can = Programmes.list().some((p) => Programmes.check(p.id).ok), on = foldOpen === null ? can : foldOpen;
    const least = Math.min(...Programmes.list().map((p) => Programmes.cost(p.id)));
    let h = '<details id="finProg" class="devFold progFold"' + (on ? ' open' : '') + '><summary><span>' + esc(tr('Grand programmes')) + '</span>' +
      (can ? '' : '<small>' + esc(tr('None affordable yet: from {money}, you have {have}', { money: fmtMoney(least), have: fmtMoney(Math.max(0, game.money)) })) + '</small>') + '</summary>';
    h += '<div class="progList">' + Programmes.list().map(card).join('') + '</div>';
    const pr = Programmes.prestige();
    h += '<p class="fine">' + esc(pr.title ? tr('Prestige: the title "Airport of the decade" since {month}.', { month: Calendar.label(pr.title.month, 'gen') })
      : tr('Prestige: {n} of {max} galas towards the title "Airport of the decade".', { n: pr.galas, max: pr.need })) + ' ' +
      esc(tr('A level costs {n} months of what the airport earns, and more with every level.', { n: PROG_COST_MONTHS })) + '</p>';
    return h + '</details>';
  }
  // the fold opened or closed by the player (ui/finance.js passes the toggle on); reveal(): opened for a call that leads here
  function toggled(open) { foldOpen = open; }
  function reveal() { foldOpen = true; }

  // a click on a programme's button → { ok, reason, banner } or null when it is not ours
  function click(b) {
    if (!b.dataset.prog) return null;
    const p = Programmes.def(b.dataset.prog), r = Actions.buyProgramme(b.dataset.prog);
    if (r.ok) r.banner = p.id === 'gala' ? tr('The gala is held: the airlines and the passengers are delighted') : tr('{name}: level {n}', { name: tr(p.name), n: r.level });
    return r;
  }

  // the title "Airport of the decade" (the galas): a banner, queued behind the gala's own line that the buy shows at once
  GameEvents.on('title', () => {
    setTimeout(() => { if (!preview && (state === 'playing' || state === 'screen')) Hud.news('🏆 ' + tr('Airport of the decade: the title is yours!')); }, 0);
  });

  return { html, click, toggled, reveal };
})();
