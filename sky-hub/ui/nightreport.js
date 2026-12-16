'use strict';

// Sky Hub — the night report (SPEC.md › Screens: "The night report", a card in the corner that does not stop the game):
// the month that ended, how the played day went (flights, on time, the day's stars), the passengers of the month, the
// money (income, costs by their biggest lines, the change, the money now, the loan), the meters and how they moved,
// who came (airlines joined this month), grew, cut or left, the brands that opened a shop, what was finished and what
// is still being built, and a button to Finance. Session 3: the Staff meter, a strike ended or called, union talks
// due, a chief gone, the systems' minutes down. Session 4: a new rank, the owner fired the director, the asks done, the
// month's event and peak, the neighbours' letter and the night curfew, Safety's worst risk with its fix, the Neighbours,
// Safety and Green meters, next month's weather, and the owner's letter while the money is below zero — the months
// left before the owner acts and what could be sold (Debt's list: a building's refund and what it costs a month, a
// system taken back to a team); with a letter the card stays NIGHT_LETTER_MS. game.js shows it on the `night` event.

const NightReport = (() => {
  const card = document.getElementById('nightCard');
  let timer = 0;
  let joined = [];          // airlines that joined since the last night

  GameEvents.on('airlineJoined', (e) => { joined.push(e.id); });
  GameEvents.on('newGame', () => { joined = []; });
  GameEvents.on('loaded', () => { joined = []; });

  const name = (id) => (AIRLINES[id] ? Airlines.label(id) : id);
  const row = (k, v, cls) => '<div class="row' + (cls ? ' ' + cls : '') + '"><span>' + k + '</span><b>' + v + '</b></div>';
  const signed = (n) => (n > 0 ? '+' : n < 0 ? '−' : '') + fmtMoney(Math.abs(n));
  const WX_ICON = { snow: '❄️', fog: '🌫️', gale: '💨', storm: '⛈️', heat: '🌡️' };
  const lineName = (k) => tr(FINANCE_NAMES[k] || k);     // sim/finance.js: the lines' English names
  // session 4 · A2: why a flight was lost (Flights.divert / cancel: f.why) → the words of the night report
  const LOST_WHY = { runway: 'no free runway time', stand: 'no free stand', fog: 'fog', snow: 'snow', plough: 'snow', wind: 'crosswind', dark: 'darkness',
    ash: 'volcanic ash', animal: 'animals on the runway', safety: 'a safety closure' };
  function lostText(lost) {
    const by = {};
    for (const k of Object.keys(lost || {})) { const w = tr(LOST_WHY[k] || 'other causes'); by[w] = (by[w] || 0) + lost[k]; }
    return Object.keys(by).sort((a, b) => by[b] - by[a]).map((w) => by[w] + ' ' + w).join(', ');
  }

  // round 4 · B25/B17/B45: the owner's letter by what the night counted (sim/debt.js: kind small / season / grace / count)
  function letterText(L) {
    if (L.kind === 'small') return tr('The money is a little below zero: {money} short. I do not count this as a month in the red; put it right before the next night.', { money: fmtMoney(L.short) });
    if (L.kind === 'season') return tr('We closed the month in the red, {money} short. I do not count it: by the season the next month brings about {next}.', { money: fmtMoney(L.short), next: fmtMoney(Math.max(0, L.next)) });
    if (L.grace) return tr('We closed the month in the red. This one I do not count: the bank will lend you money, use it. After it {n} more months at most.', { n: Debt.limit() });
    if (L.left <= 0) return tr('This is the last month I can carry the debt.');
    return L.months === 1 ? tr('We closed the month in the red. {left} more like this and I will have to let you go.', { left: L.left })
      : tr('{n} months in the red in a row. {left} more and I will have to let you go.', { n: L.months, left: L.left });
  }
  // round 4 · B27/B28/B31: the warnings before it happens (sim/debt.js notices): the money runs out, the loan's rate rises at rank 4, the state grant ends at rank 3.
  // A block of its own, under the owner's letter: [{ html, act? }]
  function noticeBlock(list, esc) {
    if (!list || !list.length) return '';
    const pct = (x) => fmtDec(x * 100);
    return '<div class="warns">' + list.map((n) => {
      if (n.kind === 'runout') {
        return '<p>⚠️ ' + esc(n.seasonal ? tr("At last year's pace the money runs out in {month}.", { month: Calendar.label(n.month, 'loc') }) : tr('At this pace the money runs out in {month}.', { month: Calendar.label(n.month, 'loc') })) + ' ' +
          (n.room > 0 ? '<button class="btn small" data-act="loan">' + esc(tr('Take a loan')) + ' ▸</button>' : esc(Debt.noLoanText(n.canSell !== false))) + '</p>';
      }
      if (n.kind === 'rate') return '<p>⚠️ ' + esc(tr('Rank {n} is close: the loan interest will rise from {a} % to {b} % a year, {money} more a month.', { n: n.rank, a: pct(n.from), b: pct(n.to), money: fmtMoney(n.monthly) })) + '</p>';
      if (n.kind === 'grant') return '<p>⚠️ ' + esc(tr('Rank {n} is close: the state grant of {money} a month ends with it.', { n: n.rank, money: fmtMoney(n.money) })) + '</p>';
      return '';
    }).join('') + '</div>';
  }

  function top(lines, n, skip) {
    return Object.keys(lines || {}).filter((k) => lines[k] > 0 && !(skip && skip[k])).sort((a, b) => lines[b] - lines[a]).slice(0, n);
  }
  // (round 7 · A8) the lines that are not income or costs of running the airport: the loan's moves, grants, refunds, what was built (Finance.opsParts is the one definition)
  const NOT_IN = { loan: 1, refund: 1, cheat: 1, grant: 1, pso: 1 }, NOT_OUT = { repay: 1, build: 1, land: 1, systems: 1, programmes: 1 };
  function show(r) {
    const esc = (s) => String(s).replace(/[&<>]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[ch]));
    // (round 7 · К) "How to raise it ▸": the meter's row of the meters' pop-up (what it is made of, an action for each part)
    const meterLink = (k) => '<button class="link" data-act="meter" data-meter="' + k + '">' + esc(tr('How to raise it')) + ' ▸</button>';
    let h = '<h3>🌙 ' + esc(tr('{label} is over', { label: r.label })) + '<button class="x" data-act="close" aria-label="' + esc(tr('Close')) + '">✖</button></h3>';
    // (round 7 · A8) the month's result is what running the airport earned, income less costs, the loan's moves and what was built apart (Finance.opsParts, the same number as the
    // Finance screen's "Result of running the airport"); before, the loan repaid was a cost, and the lines did not add up
    const OP = r.income !== undefined ? Finance.opsParts(r) : null;
    // what a folded card (a phone in portrait with the tray full) shows: the month's result and the money
    h += '<div class="nSum"><span>' + esc(tr('Earned this month')) + ' <b class="' + (OP && OP.ops < 0 ? 'down' : 'up') + '">' + (OP ? signed(OP.ops) : '') + '</b></span><span>' +
      esc(tr('Money')) + ' <b>🪙 ' + fmtMoney(r.money) + '</b></span></div><div class="nBody">';
    // (round 7 · Д+Е, rule 1) the money first: what the month earned and the money now, then where it came from and went (on a phone in landscape it is in sight
    // without scrolling)
    if (OP) {
      h += row(tr('Earned this month'), signed(OP.ops), OP.ops >= 0 ? 'good' : 'bad');
      h += row(tr('Money'), '🪙 ' + fmtMoney(r.money));
      if (r.loan) h += row(tr('Loan'), fmtMoney(r.loan));
      h += row('· ' + tr('Income'), '+' + fmtMoney(OP.income), 'sub');
      // (round 9 · 34) the two biggest lines and the rest as "Other", so the lines add up to the sum above them
      const parts = (lines, keys, sum) => {
        let o = '', got = 0;
        for (const k of keys) { o += row('&nbsp;&nbsp;· ' + lineName(k), fmtMoney(lines[k]), 'sub'); got += lines[k]; }
        if (keys.length && sum - got > Math.max(1, sum * 0.01)) o += row('&nbsp;&nbsp;· ' + tr('Other'), fmtMoney(sum - got), 'sub');
        return o;
      };
      h += parts(r.in, top(r.in, 2, NOT_IN), OP.income);
      h += row('· ' + tr('Costs'), '−' + fmtMoney(OP.costs), 'sub');
      h += parts(r.out, top(r.out, 2, NOT_OUT), OP.costs);
      // what moved the money besides it, line by line, so that earned + these = the change of the money (round 9 · 34: under one heading)
      if (OP.gifts || OP.built > 0 || OP.loanIn > 0 || OP.loanOut > 0) h += row(tr('Not in this month\'s result:'), '', 'sub');
      if (OP.gifts) h += row('· ' + tr('Grants and refunds'), signed(OP.gifts), 'sub');
      if (OP.built > 0) h += row('· ' + tr('Building, systems and programmes'), '−' + fmtMoney(OP.built), 'sub');
      if (OP.loanIn > 0) h += row('· ' + tr('Loan taken'), '+' + fmtMoney(OP.loanIn), 'sub');
      if (OP.loanOut > 0) h += row('· ' + tr('Loan repaid'), '−' + fmtMoney(OP.loanOut), 'sub');
      h += '<div class="sep"></div>';
    } else {
      h += row(tr('Money'), '🪙 ' + fmtMoney(r.money));
      if (r.loan) h += row(tr('Loan'), fmtMoney(r.loan));
    }
    // the played day
    if (r.day && r.day.flights) {
      const d = r.day, moves = d.offBlock + d.diverted + d.cancelled;
      const onTime = moves ? Math.round(d.onTime / moves * 100) : 100;
      h += row(tr('Flights'), tr('{n} · {p} % on time', { n: d.flights, p: onTime }));
      h += row(tr('The day'), '★ ' + Meters.stars(d.score.score * 100));
      if (d.diverted || d.cancelled) {
        h += row(tr('Lost flights'), String(d.diverted + d.cancelled), 'bad');
        const lt = lostText(d.lost);
        if (lt) h += row('· ' + lt, '', 'sub');
        // round 3 · U16: when most of what was lost is the airport's own limit, say what takes it
        const lostN = d.diverted + d.cancelled, byRunway = (d.lost && d.lost.runway) || 0, byStand = (d.lost && d.lost.stand) || 0, byWind = (d.lost && d.lost.wind) || 0;
        if (byRunway * 2 >= lostN && byRunway > 0) { if (Runways.list().length < RUNWAYS_MAX) h += row('💡 ' + tr('Another runway would take these flights'), '', 'sub cta'); }
        else if (byStand * 2 >= lostN && byStand > 0) h += row('💡 ' + tr('More stands would take these flights'), '', 'sub cta');
        // (round 7 · Д+Е) the crosswind tip only when the loss is real: WIND_TIP_SHARE of the day's flights or WIND_TIP_MIN of them ("67 % of the losses" were 2 of 223)
        else if (!(byWind >= WIND_TIP_MIN || byWind >= d.flights * WIND_TIP_SHARE)) { /* a few flights: no tip */ }
        else if (byWind * 5 >= lostN * 2 && curSite().runwayAxis) {
          // round 4b · I2: the valley has one axis only: no second axis to promise
          h += row('💡 ' + tr('{p} % of the losses are crosswind: in the valley a runway runs only along it, so no other runway helps; this comes with the site', { p: Math.round(byWind / lostN * 100) }), '', 'sub cta');
        } else if (byWind * 5 >= lostN * 2 && Runways.list().length < RUNWAYS_MAX) {
          // playtest A35 / A41: a crosswind loses the flights of runways all on one axis; a runway on the other axis takes them
          const rws = Runways.list();
          if (rws.length && rws.every((b) => b.axis === rws[0].axis)) {
            h += row('💡 ' + (rws.length > 1 ? tr('{p} % of the losses are crosswind: your runways are parallel; a runway on the other axis would help', { p: Math.round(byWind / lostN * 100) })
              : tr('A second runway on the other axis would take these flights')), '', 'sub cta');
          }
        }
      }
    }
    if (r.pax) h += row(tr('Passengers this month'), fmtCount(r.pax));   // (round 7 · Д+Е, rule 8) "1.5 M", not "1 528 500"
    // track C: an airport that cannot work (no tower, a terminal with no road …) says why, above the news
    if (r.notOpen) h += '<p class="notOpen">⚠️ ' + esc(r.notOpen) + '</p>';
    // the meters
    if (r.meters && game.stats && game.stats.firstFlight) {      // (round 9 · 37: no stars before the first flight)
      const m = (k, label) => {
        const x = r.meters[k];
        if (!x || x.value === null || x.value === undefined) return '';
        const ch = Math.round(x.change || 0);
        if (!ch) return '';     // (round 7 · Д+Е) only the meters that moved: the HUD shows them all
        // (round 7 · К) a meter is a link to its row of the meters' pop-up: what it is made of and what raises it
        return '<button class="meter" data-act="meter" data-meter="' + k + '">' + label + ' ★' + x.stars + (ch ? ' <i class="' + (ch > 0 ? 'up' : 'down') + '">' + (ch > 0 ? '▲' : '▼') + '</i>' : '') + '</button>';
      };
      const ms = m('airlines', '✈️') + m('passengers', '👥') + (game.people && People.list().length ? m('staff', '👷') : '') + m('neighbours', '🏘️') + m('safety', '🦺') + m('green', '🌿');
      if (ms) h += '<div class="meters">' + ms + '</div>';
    }
    // session 4: the rank, the end, the asks, the event, the town and Safety (first: they matter most)
    const items = [];
    if (r.over) items.push('<b class="bad">📰 ' + esc(tr('The owner fired the director')) + '</b>');
    if (r.rank && r.rank.rank > r.rank.from) items.push('<b class="gold">🏆 ' + esc(tr('Rank {n} · {name}', { n: r.rank.rank, name: tr(r.rank.name) })) + '</b>');
    for (const a of r.asks || []) { const d = Asks.def(a.id); if (d) items.push('🎉 ' + esc(tr(a.later ? 'The owner is pleased, this is done already: {text} · +{money}' : 'Done: {text} · +{money}', { text: Asks.text(d), money: fmtMoney(a.grant) }))); }
    for (const ev of r.event || []) items.push((ev.icon || '📣') + ' ' + esc(tr(ev.name)) + (ev.kind === 'peak' ? ' · ' + esc(tr('more passengers this month')) : ''));
    if ((r.letters || []).indexOf('complaints') >= 0) {
      items.push('✉️ ' + esc(tr('The neighbours complain about the noise and the traffic')));
      // (playtest round 4 · D24) what the complaint is made of and what to do; below the court's limit, why no new runway can be built
      if (r.neighbours) {
        // (round 7 · Д+Е) "Neighbours 35/100: 🔊 noise −40 · 🚗 cars −15 · 💼 jobs +15 → helps: …"
        const parts = Meters.neighboursParts(r.neighbours), raise = Meters.neighboursRaise(r.neighbours).slice(0, 2);
        const v = game.meters.neighbours !== null && game.meters.neighbours !== undefined ? Math.round(game.meters.neighbours) : null;
        if (parts || raise.length) items.push('· ' + esc((v !== null ? tr('Neighbours {v}/100', { v }) + (parts ? ': ' : '') : '') + parts + (raise.length ? ' → ' + tr('helps: {list}', { list: raise.join(', ') }) : '')) + ' ' + meterLink('neighbours'));
      }
      if (Meters.court()) items.push('⚖️ ' + esc(tr('Below {n} the court forbids a new runway', { n: NEIGH_COURT })));
    }
    // (playtest round 4 · D17) the airlines hold back because of the hands: the cause in the report
    const hold = Airlines.holdBack();
    if (hold && Object.keys(game.airlines).length) items.push('🚧 ' + esc(hold.text));
    // (round 5 · group 2) fuel: no penalty for a shortage of trucks, only the fee the supplier's truck took (money not earned)
    const fx = r.day && r.day.fuel;
    if (fx && (fx.noFarm > 0 || fx.lost > 0)) {
      const fi = Turnaround.fuelInfo(), pay = fi.months ? ' ' + tr('It pays back in {t}.', { t: fmtMonths(fi.months, true) }) : '';
      // (round 9 · 7: the month the farm was finished said "busy 0 times … about 0 not earned": the played day had no farm yet, and now one stands — nothing to say)
      if (fx.lost > 0) items.push('⛽ ' + esc(tr('All your fuel trucks were busy {n} times in the played day: the supplier\'s truck fuelled those flights. No fine, but about {money} a month of fuel fees was not earned. Another truck costs {price}.', { n: fx.lost, money: fmtMoney(Math.round(fx.missed * DAYS_PER_MONTH)), price: fmtMoney(fi.price) }) + pay));
      else if (!fi.farm) items.push('⛽ ' + esc(tr('No fuel farm: the supplier\'s truck fuelled {n} flights in the played day and the fuel fee, about {money} a month, was not yours. A fuel farm costs {price}.', { n: fx.noFarm, money: fmtMoney(Math.round(fx.missedNoFarm * DAYS_PER_MONTH)), price: fmtMoney(fi.price) }) + pay));
    }
    const idleRw = Runways.idle();       // round 4b · I6: a runway that carries no flights
    if (idleRw.length) items.push('🚧 ' + esc(tr('{name} has no taxiway to a stand: no flights use it', { name: Runways.label(idleRw[0]) })));
    if ((r.letters || []).indexOf('passengersFall') >= 0) items.push('📉 ' + esc(tr('The passengers choose other airports: queues, delays and lost flights; fix the bottlenecks')));
    if ((r.letters || []).indexOf('airlinesFall') >= 0) items.push('📉 ' + esc(tr('The airlines are unhappy and may leave: look at their moods in Airlines')));
    if (game.meters.neighbours !== null && Meters.curfew()) { const c = Meters.curfew(); items.push('🌙 ' + esc(tr('Night curfew: flights only {from}–{to}', { from: Calendar.clock(c[0]), to: Calendar.clock(c[1]) }))); }
    if (r.risks && game.meters.safety < SAFETY_WARN) {
      const worst = Object.keys(r.risks).sort((a, b) => r.risks[b] - r.risks[a])[0];
      if (worst && r.risks[worst] > 0) items.push('🦺 ' + esc(tr('Safety is low: {fix}', { fix: Meters.fixText(worst) })) + ' ' + meterLink('safety'));
    }
    // the airlines and the brands
    for (const id of joined) items.push('🤝 ' + esc(tr('{name} came', { name: name(id) })));
    // (playtest round 4 · D24) an airline leaving is news; the airlines that grew or cut a flight are one line at the end (below), so they
    // do not push the strikes, the systems down and the buildings out of the nine lines
    if (r.airlines) for (const id of r.airlines.left) items.push('👋 ' + esc(tr('{name} left', { name: name(id) })));
    // session 3: the people and the systems
    const P = r.people || {}, dn = (id) => tr(People.name(id));
    if (P.strikeEnded) items.push('🤝 ' + esc(tr('The strike of {dept} ended', { dept: dn(P.strikeEnded.dept) })));
    for (const t of P.talks || []) items.push('✊ ' + esc(tr('{dept}: the union asks for talks', { dept: dn(t.dept) })));
    for (const x of P.left || []) items.push('👋 ' + esc(tr('{dept} lost its chief', { dept: dn(x.dept) })));
    if (P.strikeNext) items.push('✊ ' + esc(tr('{dept} strikes tomorrow', { dept: dn(P.strikeNext.dept) })));
    const down = r.systems && r.systems.down ? Object.keys(r.systems.down) : [];
    if (down.length) items.push('🔧 ' + esc(tr('Systems down today: {list}', { list: down.map((k) => tr(DOMAINS[k].name) + ' ' + tr('{n} min', { n: Math.round(r.systems.down[k]) })).join(', ') })));
    // (playtest round 4 · D24: after the strikes and the systems down, so a long list of finished buildings does not push them out)
    // (round 7 · Д+Е) a terminal with its number when two of a kind stand (bTitle)
    const nm = (c) => { const b = run.byId.get(c.id); return b ? bTitle(b) : tr(c.name); };
    for (const c of r.completed) items.push('✅ ' + esc(tr('{name} is ready', { name: nm(c) })));
    for (const c of r.building.slice(0, 3)) items.push('🏗️ ' + esc(tr('{name}: {n} night left|{name}: {n} nights left', { name: nm(c), n: c.left })));
    if (r.offer) items.push('✉️ ' + esc(tr('{name} wants to fly here', { name: name(r.offer.airline) })));
    // the rest: airlines that grew or cut a flight (one line: "+5 grew, −8 cut a flight"; one or two airlines by name), the brands' new shops
    if (r.airlines) {
      const grew = r.airlines.grew, cut = r.airlines.cut;
      if (grew.length + cut.length <= 2) {
        for (const id of grew) items.push('📈 ' + esc(tr('{name}: one more flight a day', { name: name(id) })));
        for (const id of cut) items.push('📉 ' + esc(tr('{name} cut a flight', { name: name(id) })));
      } else {
        const parts = [];
        if (grew.length) parts.push(tr('+{n} grew', { n: grew.length }));
        if (cut.length) parts.push(tr('−{n} cut a flight', { n: cut.length }));
        items.push((cut.length > grew.length ? '📉 ' : '📈 ') + esc(tr('Airlines: {list}', { list: parts.join(', ') })));
      }
    }
    const shops = (r.brands || []).filter((x) => BRANDS[x.brand]);
    if (shops.length === 1) items.push('🛍️ ' + esc(tr('{brand} opened a shop', { brand: Terminal.brandName(shops[0].brand) })));
    else if (shops.length > 1) items.push('🛍️ ' + esc(tr('{n} new shops opened', { n: shops.length })));
    const outlook = [];       // round 3 · U4: the season and the weather are never cut off by the 9-line limit below
    // the season: the coming month's demand, and the change two months ahead (a seasonal country only)
    if (!r.over && Calendar.seasonal()) {
      const n = Calendar.note(), mn = (mo, form) => Calendar.monthIn(mo, form);
      if (n.ahead && n.ahead.kind === 'peak') outlook.push('☀️ ' + esc(tr('{month} brings the rush: demand ×{k}', { month: mn(n.ahead.month, 'loc'), k: fmtNum(n.ahead.k, 1) })));
      else if (n.ahead && n.ahead.kind === 'quiet') outlook.push('🍂 ' + esc(tr('Quiet months from {month}: demand ×{k}', { month: mn(n.ahead.month, 'loc'), k: fmtNum(n.ahead.k, 1) })));
      else if (n.now.kind !== 'normal') outlook.push((n.now.kind === 'peak' ? '☀️ ' : '🍂 ') + esc(tr('{label}: demand ×{k}', { label: r.next, k: fmtNum(n.now.k, 1) })));
    }
    // next month's weather
    if (!r.over) {
      const o = Weather.outlook(game.month)[0];
      if (o) outlook.push((WX_ICON[o.kind] || '🌤️') + ' ' + esc(tr('{label}: {text}', { label: r.next, text: o.text })));
    }
    if (items.length) h += '<ul>' + items.slice(0, 9).map((s) => '<li>' + s + '</li>').join('') + '</ul>';
    // the owner's letter: the money below zero
    const L = r.debt;
    if (L && !r.over) {
      h += '<div class="letter"><b>✉️ ' + esc(tr('A letter from the owner')) + '</b><p>' + esc(letterText(L)) + '</p>';
      // round 4 · B25: what is missing and when the plus comes
      if (L.kind === 'count' || L.kind === 'grace') {
        h += '<p class="muted">' + esc(tr('Short: {money}.', { money: fmtMoney(L.short) }) + ' ' + (L.plusLabel ? tr('By the season the plus comes in {month}.', { month: Calendar.label(L.plus, 'loc') }) : tr('No month with a plus is in sight at this pace.'))) + '</p>';
      }
      // session 4 · A2: the bank is the first way out; round 4 · B17: with the bank at its limit the letter says it is not
      if (L.room > 0) h += '<p class="bank">🏦 ' + esc(tr('The bank would lend you {money}.', { money: fmtMoney(L.room) })) + ' <button class="btn small" data-act="loan">' + esc(tr('Take a loan')) + ' ▸</button></p>';
      else if (L.kind === 'count' || L.kind === 'grace') h += '<p class="bank">🏦 ' + esc(Debt.noLoanText(!!(L.sell && L.sell.length))) + '</p>';
      if (L.sell && L.sell.length && (L.kind === 'count' || L.kind === 'grace')) {
        // the same thing several times in one row: "Stand C ×4" with the sums, "all 4 together" (Debt.sellGroups; final playtest · 3)
        const groups = Debt.sellGroups(L.sell);
        // (round 4 · second pass, G4: a terminal the airlines fly from says what the sale costs in flights)
        h += '<p class="muted">' + esc(tr('You could sell:')) + '</p><ul class="sell">' + groups.slice(0, 4).map((x) => {
          const bits = [];
          if (x.n > 1) bits.push(esc(tr('all {n} together', { n: x.n })));
          if (x.saving > 0) bits.push(esc(tr('saves {money} a month', { money: fmtMoney(x.saving) })));
          if (x.loses > 0) bits.push('<span class="bad">' + esc(tr('loses {n} flight a day|loses {n} flights a day', { n: x.loses })) + '</span>');
          return '<li><span>' + esc(tr(x.name)) + (x.n > 1 ? ' ×' + x.n : '') + '</span><b>+' + fmtMoney(x.refund) + '</b>' + (bits.length ? '<small>' + bits.join(' · ') + '</small>' : '') + '</li>';
        }).join('') + '</ul>';
      }
      h += '</div>';
    }
    h += noticeBlock(r.notices, esc);         // round 4 · B27/B28/B31
    // the body scrolls, the header and the buttons stay (styles.css): the Continue button is always in view
    h += '</div>' + (outlook.length ? '<ul class="nOutlook">' + outlook.map((s) => '<li>' + s + '</li>').join('') + '</ul>' : '') + '<div class="nFoot"><button class="btn small" data-act="finance">🪙 ' + esc(tr('Money')) + ' ▸</button><button class="btn small default" data-act="close">' + esc(tr('Continue')) + '</button></div>';
    setHtml(card, h);
    card.hidden = false;
    card.classList.toggle('withLetter', !!(L && !r.over));
    // a phone in portrait with tasks in the tray: only the header, the month's money and the buttons, a tap on the
    // header opens it (the letter of a debt never folds)
    card.classList.toggle('folded', !(L && !r.over) && window.matchMedia('(max-width: 520px)').matches && !!document.querySelector('#trayList .task'));
    joined = [];
    clearTimeout(timer);
    timer = setTimeout(() => { card.hidden = true; }, L || (r.notices && r.notices.length) ? NIGHT_LETTER_MS : NIGHT_CARD_MS);
    Hud.closePop();           // round 3 · U2: the meters / pace popup does not hang over the card
  }
  card.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (!b) { if (e.target.closest('h3, .nSum')) card.classList.toggle('folded'); return; }
    card.hidden = true;
    clearTimeout(timer);
    if (b.dataset.act === 'finance' && typeof openScreen === 'function') openScreen('finance');
    else if (b.dataset.act === 'loan' && typeof openScreen === 'function') openScreen('finance', { focus: 'loan' });
    else if (b.dataset.act === 'meter') Hud.showMeter(b.dataset.meter);     // (round 7 · К) the card goes first: one window at a time
  });
  // keep it while the pointer is on it
  // (a mouse only: a finger "leaves" the card the moment it lifts, and the card would close after every tap)
  card.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') clearTimeout(timer); });
  card.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'mouse') return; clearTimeout(timer); timer = setTimeout(() => { card.hidden = true; }, 2500); });
  // a touch on it keeps it too: a finger on the scroll must not lose the card under it
  card.addEventListener('pointerdown', () => clearTimeout(timer));
  function hide() { card.hidden = true; clearTimeout(timer); }
  // round 3 · U3: Enter and Space press the card's Continue (game.js onKey); Space never stops the time behind the card
  function dismiss() { if (card.hidden) return false; hide(); Sfx.click(); return true; }
  // (final pass, rule 12: the offer plate peeped out from under the night report) while the report is up the offer and the people notices wait out of sight (body.nightOpen)
  new MutationObserver(() => document.body.classList.toggle('nightOpen', !card.hidden)).observe(card, { attributes: true, attributeFilter: ['hidden'] });

  return { show, hide, dismiss, get visible() { return !card.hidden; } };
})();
