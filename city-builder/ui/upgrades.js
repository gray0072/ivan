'use strict';

// City Builder — the card "What can be upgraded now" (the list: sim/upgrades.js; a button of the Next title card opens it): the levels the
// city could buy, each with its price and what the next month would bring for it, the best bargain on top; what the money does not
// cover yet is grey and says in how many months it will. A tap shows the building with its own card, where it is bought. The
// list is made when the card opens and when a month ends, one row at a time with a pause between, so that no frame is late.
// game.js gives it onShow.

const Upgrades = (() => {
  const card = document.getElementById('upgrades');
  const low = window.matchMedia('(max-height: 500px)');
  const most = () => (low.matches ? 6 : 8);      // rows: what a phone shows without a scroll
  let rows = [], madeFor = '', job = 0, html = '';

  // every row asks the whole city once: a few ms on a phone
  function make() {
    const key = city.seed + ',' + city.month;
    if (key === madeFor) return;
    madeFor = key;
    clearTimeout(job);
    const todo = upgradable(), found = [];
    const step = () => {
      if (card.hidden || madeFor !== key || city.seed + ',' + city.month !== key) return;
      const c = todo.pop();
      if (c && run.byId.has(c.b.id)) found.push(upgradeRow(c));
      if (todo.length) { job = setTimeout(step, 0); return; }
      rows = sortUpgrades(found);
      render(true);
    };
    if (todo.length) job = setTimeout(step, 0); else { rows = []; render(true); }
  }

  const signed = (v) => (v > 0 ? '+' : '−') + number(Math.abs(v));
  // what a level brings: at most four figures, the ones that differ (on a low screen their icons stand for the words: styles.css)
  const word = (text, figure) => '<s>' + text + '</s><s>' + figure + '</s>';
  function figures(r) {
    const out = [];
    if (r.draw) out.push(['👥', signed(r.draw), r.draw > 0]);
    if (r.month) out.push(['💰', (r.month > 0 ? '+' : '') + money(r.month), r.month > 0]);
    if (r.towers) out.push(['🏙️', word(tr('towers: {n}', { n: number(r.towers) }), number(r.towers)), true]);
    if (r.glad) out.push(['😊', word(tr('homes: {n}', { n: number(r.glad) }), number(r.glad)), true]);
    if (r.work > 0 && out.length < 3) out.push(['🏭', word(tr('jobs: {n}', { n: '+' + number(r.work) }), '+' + number(r.work)), true]);
    return out.slice(0, 4).map(([icon, text, good]) => '<u class="' + (good ? 'plus' : 'minus') + '">' + icon + '\u00a0' + text + '</u>').join(' ');
  }
  function rowButton(r, k) {
    const wait = upgradeWait(r);
    return '<button class="way up' + (wait ? ' later' : k === 0 ? ' first' : '') + '" data-k="' + k + '" tabindex="-1"><b><span>' + tr(r.up.name) + '</span><em>' + money(r.price) + '</em></b>' +
      '<span class="brings">' + figures(r) + (wait === 0 ? '' : '<small>' + (wait === null ? tr('at today\'s balance never') : tr('in {n} months', { n: number(wait) })) + '</small>') + '</span></button>';
  }
  function render(ready) {
    const list = rows.slice(0, most());
    const out = '<h2>⬆️ <span>' + tr('What can be upgraded now') + '</span><button class="x" data-act="close" tabindex="-1" aria-label="' + tr('Close') + '">✖</button></h2>' +
      (!ready ? '<p class="which">' + tr('Counting …') + '</p>' : !list.length ? '<p class="which">' + tr('Nothing now: every level the city may have is there. The next title opens more.') + '</p>'
        : '<p class="which">' + tr('The best bargain stands on top.') + ' ' + tr('What each brings every month:') + '</p><div class="ways">' + list.map(rowButton).join('') + '</div>');
    if (out !== html) card.innerHTML = html = out;
  }

  mouseOnly(card);
  card.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.act === 'close') { close(); return; }
    const r = rows[+b.dataset.k];
    if (r && run.byId.has(r.b.id)) { Sfx.click(); Upgrades.onShow(r.b); }
  });

  function open() { rows = []; html = madeFor = ''; card.hidden = false; card.scrollTop = 0; render(false); make(); }
  function close() { card.hidden = true; clearTimeout(job); }
  // (game.js, four times a second: a new list only when the month has ended)
  function refresh() { if (!card.hidden) make(); }
  function relabel() { if (!card.hidden) render(rows.length > 0); }        // another language

  return { open, close, refresh, relabel, onShow: () => {}, get isOpen() { return !card.hidden; } };
})();
