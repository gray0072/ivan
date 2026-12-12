'use strict';

// Sky Hub — the Development screen (SPEC.md › Screens: "Development", key D or the rank in the HUD; it stops the game
// while open): the progress to the next rank (the year's passengers against its threshold, what it opens), the
// demand's bottlenecks (Market.summary(): the line and what is short), and every building, terminal size, service
// level, runway and meter rank by rank (Ranks.opens(n)) — what is open with its price, nights and payback at today's
// traffic and at double (Invest.of: red when it never pays back, "needed" for what earns nothing by itself), and what
// is still locked and why (the rank and its passengers; the court blocking a new runway). A tap on an open building
// closes the screen and picks it in the build bar; a service level opens the Ops centre. Also the payback block of the
// Finance screen (`paybackHtml`: the quickest investments open now). game.js opens it through openScreen('development').

const Development = (() => {
  const panel = document.getElementById('devPanel');
  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const UP_ICON = { lights: '💡', ils: '📡', bridge: '🌉' };
  const KIND_ICON = { level: '⚙️', runways: '🛬', meter: '🌿', final: '🏆', terminal: '🏢', programmes: '🏆' };

  // ---------- an item's numbers ----------
  // what rank n opens, each with what the screen shows: { kind, id, name, icon, tool, type, o, price, nights, perTile, inv }
  function items(n) {
    const out = [];
    for (const it of Ranks.opens(n)) {
      const e = { kind: it.kind, id: it.id, name: tr(it.name), icon: KIND_ICON[it.kind] || '', tool: null, type: null, o: null, price: 0, nights: 0, perTile: false, inv: null };
      if (it.kind === 'tool') {
        const t = TOOL_BY_ID[it.id];
        if (t) {
          e.tool = t.id; e.type = t.type; e.icon = (Cards.ICON[t.type]) || (t.type === 'runway' ? '🛬' : t.drag ? '🛣️' : '🏗️');
          e.name = BuildBar.toolName(t);
          e.price = BuildBar.toolPrice(t);
          e.perTile = !!t.drag;
          if (t.type === 'runway') { e.o = { len: t.len }; e.nights = BUILDINGS.runway.nights[t.len]; }
          else if (BUILDINGS[t.type]) e.nights = BUILDINGS[t.type].nights || 0;
          if (BUILDINGS[t.type] && BUILDINGS[t.type].snowOnly && !countryDef().snow) continue;
        } else {
          // an upgrade bought from a card: runway lights, ILS, a jet bridge
          const up = (BUILDINGS.runway.upgrades[it.id] || BUILDINGS.standC.upgrades[it.id]);
          e.icon = UP_ICON[it.id] || '🔧';
          e.price = up ? up.price * priceMul() : 0;
          e.upgrade = true;
        }
      } else if (it.kind === 'terminal') {
        const kind = it.id.slice(0, -1), size = +it.id.slice(-1), T = TERMINALS[kind][size];
        e.type = 'terminal'; e.o = { kind, size }; e.price = T.price * priceMul(); e.nights = T.nights || 0;
        e.tool = size === 0 ? 'terminal' + kind[0].toUpperCase() + kind.slice(1) : null;
        e.expand = size > 0;
      }
      out.push(e);
    }
    return out;
  }
  function invest(e) {
    if (e.inv !== null || !e.type || e.perTile) return e.inv;
    try {
      // round 4 · B34: a bigger size of a kind that stands is a growth of that terminal (the price difference, the wages it adds), not a new one
      const from = e.expand ? game.buildings.find((b) => b.type === 'terminal' && b.kind === e.o.kind && b.size === e.o.size - 1 && !b.build) : null;
      if (from) { e.inv = Invest.expand(from); e.price = e.inv.price; e.grow = true; } else e.inv = Invest.of(e.type, e.o || undefined);
    } catch (err) { e.inv = null; }
    // CONTRACT: Invest.price('runway') reads BUILDINGS.runway.price as a number, but it is keyed by length
    // ({ 1800, 2500, 3300 }), so a runway's price, cost and profit come out NaN; until the sim fixes it, no payback line
    if (e.inv && !Number.isFinite(e.inv.profit)) e.inv = null;
    return e.inv;
  }
  // "Pays back in 2 y 3 mo · at double 1 y" (red when never), or "Needed, not paid back"
  function paybackText(inv) {
    if (!inv) return '';
    // before the first flight there is no traffic to count on: the figures would be about a demand of 0
    if (!(game.stats && game.stats.firstFlight)) return '';
    if (inv.need) return '<small class="muted">' + esc(tr('Needed, not paid back')) + '</small>';
    const now = inv.now, dbl = inv.double;
    const profit = (inv.profit >= 0 ? '+' : '−') + fmtMoney(Math.abs(inv.profit));
    // (round 4 · B2: a payback that rests on an airline coming — or is quicker than INVEST_MIN_MONTHS — says so)
    let h = now.pays ? esc(now.cond ? tr('Pays back in {t}, if an airline comes', { t: Invest.monthsText(now.months) }) : tr('Pays back in {t}', { t: Invest.monthsText(now.months) }))
      : '<b class="' + (now.gated && !(dbl && dbl.pays) ? 'mid' : 'bad') + '">' + esc(inv.why || tr('Never pays back')) + '</b>';
    // the second figure only when it says something new (the same months twice is noise)
    if (dbl && (now.pays || dbl.pays) && !(now.pays && dbl.pays && Invest.monthsText(dbl.months) === Invest.monthsText(now.months))) h += ' · ' + esc(tr('at double traffic {t}', { t: Invest.monthsText(dbl.months) }));
    // round 4 · B3: the figures are of a year on average, not of the month the screen is opened in; a growth also says what it adds to the wages and the upkeep
    // round 4 · second pass, G1: a building that earns through flights starts slowly (the airlines come by degrees, the staff is paid from the first day): the first year's figure
    const first = now.first !== null && now.first !== undefined && now.flights > 0 ? ' · ' + esc(tr('first year {money} a month', { money: (now.first >= 0 ? '+' : '−') + fmtMoney(Math.abs(now.first)) })) : '';
    return '<small class="pb">' + h + '</small><small class="muted">' + esc(tr('{money} a month, a year on average', { money: profit })) + first +
      (inv.more ? ' · ' + esc(tr('+{money} a month in wages and upkeep', { money: fmtMoney(inv.more) })) : '') + '</small>';
  }

  // ---------- the screen ----------
  function progressHtml() {
    const p = Ranks.progress(), cur = RANKS[p.rank - 1];
    let h = '<div class="devRank"><span class="rankN big">' + p.rank + '</span><div class="devRankMain">';
    h += '<b>' + esc(tr(cur.name)) + '</b>';
    if (p.next) {
      h += '<div class="bar big"><div style="width:' + (p.share * 100).toFixed(1) + '%"></div></div>';
      h += '<small>' + esc(tr('{pax} of {need} passengers a year to become {n} · {name}', { pax: fmtNum(p.pax), need: fmtNum(p.need), n: p.next, name: tr(p.nextName) })) + '</small>';
    } else h += '<small>' + esc(tr('The top rank: the Airport of the year. The game goes on as long as you like.')) + '</small>';
    // (session 5 · A1: the estimate at today's pace and what holds the growth back)
    // round 3 · U13: the hold-up and the next runway also at the top rank (the game goes on)
    const eta = Ranks.etaText(), hold = Ranks.holdup();
    if (eta) h += '<small class="muted">' + esc(eta) + '</small>';
    if (hold) h += '<small class="bad">🚧 ' + esc(hold) + '</small>';
    if (!p.next) {
      const rw = game.buildings.filter((b) => b.type === 'runway').length;
      if (rw >= 1 && rw < RUNWAYS_MAX && runwayCountRank(rw) <= game.rank && !hold) h += '<small class="muted">🛬 ' + esc(tr('{name} is open: build it beside the others for more flights', { name: tr(rw === 1 ? 'A second runway' : rw === 2 ? 'A third runway' : 'A fourth runway') })) + '</small>';
    }
    h += '</div></div>';
    if (p.next) {
      const chips = items(p.next).map((e) => '<span class="badge">' + e.icon + ' ' + esc(e.name) + '</span>').join('');
      h += '<p class="devNext"><span class="muted">' + esc(tr('Rank {n} opens:', { n: p.next })) + '</span> ' + chips + '</p>';
    }
    return h;
  }
  function demandHtml() {
    let s = null;
    try { s = Market.summary(); } catch (e) { s = null; }
    if (!s) return '';
    let h = '<h3>' + esc(tr('Demand and bottlenecks')) + '</h3><p class="marketLine">🚧 ' + esc(s.line) + '</p>';
    // (playtest round 4 · D20) the passengers nobody flies, by kind: which terminal to build next
    const seg = Market.unservedLine();
    if (seg) h += '<p class="marketLine segLine">👥 ' + esc(seg) + '</p>';
    // (playtest round 4 · D17) why the airlines are not coming or growing
    const hold = Airlines.holdBack();
    if (hold) h += '<p class="marketLine holdBack">🚧 ' + esc(hold.text) + '</p>';
    if (s.short && s.short.length) h += '<div class="devShort">' + s.short.map((x) => '<span class="badge bad">' + esc(Market.shortLabel(x)) + '</span>').join('') + '</div>';
    return h;
  }
  function itemHtml(e, n, locked) {
    const inv = locked ? null : invest(e);
    const pick = !locked && (e.tool || e.kind === 'level' || e.kind === 'programmes');
    let sub = '';
    if (e.price) sub += '🪙 ' + esc(e.perTile ? tr('{money} a tile', { money: fmtMoney(e.price) }) : fmtMoney(e.price));
    if (e.nights) sub += ' · ' + esc(e.nights === 1 ? tr('1 night') : tr('{n} nights', { n: e.nights }));
    if (e.expand) sub += (sub ? ' · ' : '') + esc(tr('Expand a terminal'));
    if (e.upgrade) sub += (sub ? ' · ' : '') + esc(tr('from a card'));
    if (e.kind === 'level') sub = esc(tr('Finance › Ops centre'));
    if (e.kind === 'programmes') sub = esc(tr('Finance › Money · noise, green, staff, sponsorship, gala'));
    let why = '';
    if (locked) why = '<small class="lock">🔒 ' + esc(tr('Opens at rank {n} · {name}', { n, name: tr(RANKS[n - 1].name) })) + '</small>';
    else if (e.type === 'runway' && Meters.court()) why = '<small class="bad">⚖️ ' + esc(tr('The court blocks a new runway: the neighbours first')) + '</small>';
    // playtest A39: a length the map has no room for (the valley, the island) says so, open or locked
    // round 4b · I1: not even a second runway or a move fits → none; fits only with a move → say so
    if (e.type === 'runway' && e.o) {
      const how = Runways.reach(e.o.len);
      if (how === null) why += '<small class="bad">' + esc(tr('No room for {len} m on this map: it cannot be done here', { len: fmtNum(e.o.len) })) + '</small>';
      else if (how === 'move') why += '<small class="muted">' + esc(tr('Fits only where a runway stands now: move it first')) + '</small>';
    }
    const tag = pick ? 'button' : 'div';
    return '<' + tag + ' class="devItem' + (locked ? ' locked' : '') + (pick ? ' go' : '') + '"' +
      (pick ? (e.kind === 'level' ? ' data-ops="1"' : e.kind === 'programmes' ? ' data-programmes="1"' : ' data-tool="' + e.tool + '"') : '') + '>' +
      '<span class="devIcon">' + e.icon + '</span><span class="devMain"><b>' + esc(e.name) + '</b>' +
      (sub ? '<small>' + sub + '</small>' : '') + why + paybackText(inv) + '</span></' + tag + '>';
  }
  function render() {
    let h = '<div class="scrHead"><h1>📈 ' + esc(tr('Development')) + '</h1><button class="x" data-act="close" aria-label="' + esc(tr('Close')) + '">✖</button></div>';
    h += progressHtml();
    h += demandHtml();
    if (!(game.stats && game.stats.firstFlight)) h += '<p class="fine">' + esc(tr('The payback is shown after the first flight')) + '</p>';
    for (let n = 1; n <= RANKS.length; n++) {
      const list = items(n), locked = n > game.rank, R = RANKS[n - 1];
      if (!list.length) continue;
      h += '<h3 class="devHead' + (locked ? ' locked' : '') + '"><span class="rankN">' + n + '</span> ' + esc(tr(R.name)) +
        '<small>' + (locked ? '🔒 ' + esc(tr('{pax} passengers a year', { pax: fmtNum(Ranks.need(n)) })) : '✔ ' + esc(tr('open'))) + '</small></h3>';
      h += '<div class="devGrid">' + list.map((e) => itemHtml(e, n, locked)).join('') + '</div>';
    }
    panel.innerHTML = h;
  }
  panel.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.act === 'close') { closeScreen(); return; }
    if (b.dataset.ops) { openScreen('finance', { tab: 'ops' }); return; }
    if (b.dataset.programmes) { openScreen('finance', { tab: 'money', focus: 'prog' }); return; }
    if (b.dataset.tool) {
      const id = b.dataset.tool;
      closeScreen();
      if (!BuildBar.isOpen) BuildBar.toggle();
      BuildBar.pick(id, true);
    }
  });
  function open() { render(); }

  // ---------- the Finance screen's payback block ----------
  // the investments open now (buildings, the terminals to build or to grow), the quickest to pay back first
  function paybackRows(max) {
    const out = [], seen = new Set();
    for (let n = 1; n <= game.rank; n++) {
      for (const e of items(n)) {
        if (!e.type || e.perTile || e.upgrade) continue;
        const key = e.type + ':' + JSON.stringify(e.o || {});
        if (seen.has(key)) continue;
        seen.add(key);
        const inv = invest(e);
        if (!inv || inv.need) continue;
        out.push({ e, inv });
      }
    }
    // (round 4 · B2: what rests on an airline coming goes after what the airport already has the flights for)
    out.sort((a, b) => !!a.inv.now.cond - !!b.inv.now.cond || a.inv.now.months - b.inv.now.months || b.inv.profit - a.inv.profit);
    return out.slice(0, max || PAYBACK_ROWS);
  }
  function paybackHtml() {
    if (!(game.stats && game.stats.firstFlight)) return '<p class="muted">' + esc(tr('The payback is shown after the first flight')) + '</p>';
    const rows = paybackRows();
    if (!rows.length) return '<p class="muted">' + esc(tr('Nothing to pay back yet.')) + '</p>';
    let h = '<table class="lines payTable"><tr><th></th><th>' + esc(tr('Price')) + '</th><th>' + esc(tr('A month')) + '</th><th>' + esc(tr('Pays back')) + '</th><th>' + esc(tr('At double')) + '</th></tr>';
    for (const { e, inv } of rows) {
      const m = (x) => (x && x.pays ? esc(Invest.monthsText(x.months)) + (x.cond ? '<small class="muted"> ' + esc(tr('if an airline comes')) + '</small>' : '')
        : x && x.gated ? '<span class="muted">' + esc(tr('not short now')) + '</span>' : '<b class="bad">' + esc(tr('never')) + '</b>');
      h += '<tr><td>' + e.icon + ' ' + esc(e.name) + '</td><td>' + fmtMoney(e.price) + '</td><td class="' + (inv.profit >= 0 ? 'ok' : 'bad') + '">' +
        (inv.profit >= 0 ? '+' : '−') + fmtMoney(Math.abs(inv.profit)) + '</td><td>' + m(inv.now) + '</td><td>' + m(inv.double) + '</td></tr>';
    }
    return h + '</table>';
  }

  return { open, render, paybackHtml, paybackRows };
})();
