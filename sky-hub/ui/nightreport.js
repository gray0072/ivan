'use strict';

// Sky Hub — the night report (SPEC.md › Экраны: "Ночной отчёт", a card in the corner that does not stop the game):
// the month that ended, how the played day went (flights, on time, the day's stars), the passengers of the month, the
// money (income, costs by their biggest lines, the change, the money now, the loan), the meters and how they moved,
// who came (airlines joined this month), grew, cut or left, the brands that opened a shop, what was finished and what
// is still being built, and a button to Finance. Session 3: the Staff meter, a strike ended or called, union talks
// due, a chief gone, the systems' minutes down. game.js shows it on the `night` event.

const NightReport = (() => {
  const card = document.getElementById('nightCard');
  let timer = 0;
  let joined = [];          // airlines that joined since the last night

  GameEvents.on('airlineJoined', (e) => { joined.push(e.id); });
  GameEvents.on('newGame', () => { joined = []; });
  GameEvents.on('loaded', () => { joined = []; });

  const name = (id) => (AIRLINES[id] ? AIRLINES[id].name : id);
  const row = (k, v, cls) => '<div class="row' + (cls ? ' ' + cls : '') + '"><span>' + k + '</span><b>' + v + '</b></div>';
  const signed = (n) => (n > 0 ? '+' : n < 0 ? '−' : '') + fmtMoney(Math.abs(n));
  const lineName = (k) => tr(FINANCE_NAMES[k] || k);     // sim/finance.js: the lines' English names

  function top(lines, n) {
    return Object.keys(lines || {}).filter((k) => lines[k] > 0).sort((a, b) => lines[b] - lines[a]).slice(0, n);
  }
  function show(r) {
    const esc = (s) => String(s).replace(/[&<>]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[ch]));
    let h = '<h3>🌙 ' + esc(tr('{label} is over', { label: r.label })) + '<button class="x" data-act="close" aria-label="Close">✖</button></h3>';
    // the played day
    if (r.day && r.day.flights) {
      const d = r.day, moves = d.offBlock + d.diverted + d.cancelled;
      const onTime = moves ? Math.round(d.onTime / moves * 100) : 100;
      h += row(tr('Flights'), tr('{n} · {p} % on time', { n: d.flights, p: onTime }));
      h += row(tr('The day'), '★ ' + Meters.stars(d.score.score * 100));
      if (d.diverted || d.cancelled) h += row(tr('Lost flights'), String(d.diverted + d.cancelled), 'bad');
    }
    if (r.pax) h += row(tr('Passengers this month'), fmtNum(r.pax));
    // the money
    if (r.income !== undefined) {
      h += '<div class="sep"></div>';
      h += row(tr('Income'), '+' + fmtMoney(r.income), 'good');
      for (const k of top(r.in, 2)) h += row('· ' + lineName(k), fmtMoney(r.in[k]), 'sub');
      h += row(tr('Costs'), '−' + fmtMoney(r.spent), 'bad');
      for (const k of top(r.out, 2)) h += row('· ' + lineName(k), fmtMoney(r.out[k]), 'sub');
      h += row(tr('The month'), signed(r.change), r.change >= 0 ? 'good' : 'bad');
    }
    h += row(tr('Money'), '🪙 ' + fmtMoney(r.money));
    if (r.loan) h += row(tr('Loan'), fmtMoney(r.loan));
    // the meters
    if (r.meters) {
      const m = (k, label) => {
        const x = r.meters[k];
        if (!x || x.value === null || x.value === undefined) return '';
        const ch = Math.round(x.change || 0);
        return '<span class="meter">' + label + ' ★' + x.stars + (ch ? ' <i class="' + (ch > 0 ? 'up' : 'down') + '">' + (ch > 0 ? '▲' : '▼') + '</i>' : '') + '</span>';
      };
      h += '<div class="meters">' + m('airlines', '✈️') + m('passengers', '👥') + (game.people && People.list().length ? m('staff', '👷') : '') + '</div>';
    }
    // the airlines and the brands
    const items = [];
    for (const id of joined) items.push('🤝 ' + esc(tr('{name} came', { name: name(id) })));
    if (r.airlines) {
      for (const id of r.airlines.grew) items.push('📈 ' + esc(tr('{name}: one more flight a day', { name: name(id) })));
      for (const id of r.airlines.cut) items.push('📉 ' + esc(tr('{name} cut a flight', { name: name(id) })));
      for (const id of r.airlines.left) items.push('👋 ' + esc(tr('{name} left', { name: name(id) })));
    }
    for (const x of r.brands || []) if (BRANDS[x.brand]) items.push('🛍️ ' + esc(tr('{brand} opened a shop', { brand: BRANDS[x.brand].name })));
    for (const c of r.completed) items.push('✅ ' + esc(tr('{name} is ready', { name: tr(c.name) })));
    for (const c of r.building.slice(0, 3)) items.push('🏗️ ' + esc(tr('{name}: {n} nights left', { name: tr(c.name), n: c.left })));
    // session 3: the people and the systems
    const P = r.people || {}, dn = (id) => tr(People.name(id));
    if (P.strikeEnded) items.push('🤝 ' + esc(tr('The strike of {dept} ended', { dept: dn(P.strikeEnded.dept) })));
    for (const t of P.talks || []) items.push('✊ ' + esc(tr('{dept}: the union asks for talks', { dept: dn(t.dept) })));
    for (const x of P.left || []) items.push('👋 ' + esc(tr('{dept} lost its chief', { dept: dn(x.dept) })));
    if (P.strikeNext) items.push('✊ ' + esc(tr('{dept} strikes tomorrow', { dept: dn(P.strikeNext.dept) })));
    const down = r.systems && r.systems.down ? Object.keys(r.systems.down) : [];
    if (down.length) items.push('🔧 ' + esc(tr('Systems down today: {list}', { list: down.map((k) => tr(DOMAINS[k].name) + ' ' + tr('{n} min', { n: Math.round(r.systems.down[k]) })).join(', ') })));
    if (r.offer) items.push('✉️ ' + esc(tr('{name} wants to fly here', { name: name(r.offer.airline) })));
    if (items.length) h += '<ul>' + items.slice(0, 7).map((s) => '<li>' + s + '</li>').join('') + '</ul>';
    h += '<button class="btn small" data-act="finance">' + esc(tr('Finance')) + ' ▸</button>';
    card.innerHTML = h;
    card.hidden = false;
    joined = [];
    clearTimeout(timer);
    timer = setTimeout(() => { card.hidden = true; }, NIGHT_CARD_MS);
  }
  card.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    card.hidden = true;
    clearTimeout(timer);
    if (b.dataset.act === 'finance' && typeof openScreen === 'function') openScreen('finance');
  });
  // keep it while the pointer is on it
  card.addEventListener('pointerenter', () => clearTimeout(timer));
  card.addEventListener('pointerleave', () => { clearTimeout(timer); timer = setTimeout(() => { card.hidden = true; }, 2500); });
  function hide() { card.hidden = true; clearTimeout(timer); }

  return { show, hide };
})();
