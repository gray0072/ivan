'use strict';

// Sky Hub — the card of a building tapped on the map with no tool in hand (SPEC.md › Building: free-form construction › Building card):
// what it does, its numbers (a terminal: kind, size, gates and jet bridges, counters, security lanes, passport booths,
// shop places, passengers an hour; a runway: length, designators, lights, crosswind; a stand: its code, contact or
// remote), upkeep and staff a month, the warnings of sim/placement.js ("Not connected to a runway", "No road"…), under
// construction "Ready in N nights" with a bar, and the buttons: Expand (a terminal to its next size; a size the rank does
// not open yet is a grey line at the bottom), Lengthen (a runway), each upgrade (lights, ILS, a jet bridge) with its price or
// why not, the vehicles (fire trucks, ploughs, fuel trucks) as one buy button each (TerminalCard.buyStep, round 7 · Д+Е), Move,
// and Demolish with the refund set off below (a second tap confirms; round 10: no ⋯ More in front of it). Its zone shows on the map while it is open (render/map.js).
// Session 2: a terminal's inside (counters, lanes, booths open and bought, queues, the busiest hour, shops and their
// brands, charges) and a stand's aircraft come from ui/terminalcard.js, and an aircraft tapped on the map opens a
// flight's card (openFlight). Session 3: the services a building belongs to (stands, baggage, check-in…) with their
// level, each a link to its row in the Services screen. Session 4: a runway's pavement wear (Safety's worn pavements: the
// months since it was built or resurfaced against SAFETY_WEAR_MONTHS), why it is closed now, and Resurface
// (Actions.resurface) once it is worn past WORN_SHOW. game.js opens it on a tap (or a long press) and refreshes it while it is open.

const Cards = (() => {
  const card = document.getElementById('card');
  let b = null, lastHtml = '', sure = false, flight = null;
  let sureAct = null, askMap = {};     // round 4b · I4: the Lengthen button that asked "Build for X?" and waits for its second tap; the questions of the buttons now
  let previewLen = 0, previews = {};   // round 6 · group 7: the length whose plan the map shows (the one under the pointer, else the first open one) and every length's plan, as the buttons computed them

  const ICON = {
    runway: '🛬', terminal: '🏢', standC: '🛩️', standE: '🛩️', standF: '🛩️', towerS: '🗼', towerL: '🗼', fire: '🚒',
    fuel: '⛽', snowDepot: '❄️', deice: '❄️', bagHall: '🧳', bagSystem: '🧳', power: '⚡', solar: '☀️', parking: '🚗',
    parkingL: '🚗', busStop: '🚌', rail: '🚆', cargo: '📦', hotel: '🏨', offices: '🏢', tunnel: '🛣️'
  };
  // a runway's pavement: 0 new … 1 worn out (sim/meters.js risks: from the month it was built or resurfaced)
  const wear = (r) => clamp((game.month - (r.since || 0)) / SAFETY_WEAR_MONTHS, 0, 1);
  const CLOSED_TEXT = {
    snow: 'Closed: too much snow on it, send the ploughs', plough: 'Closed while the ploughs clear it', fog: 'Closed: fog, and no ILS',
    ash: 'Closed: volcanic ash', animal: 'Closed: an animal on the runway', safety: 'Closed by Safety until the risk is fixed', wind: 'Closed: crosswind',
    dark: 'Closed: dark, and no runway lights'
  };
  const row = (k, v) => '<div class="row"><span>' + k + '</span><b>' + v + '</b></div>';
  const act = (id, label, cost, ok, reason, cls) =>
    '<button class="act' + (cls ? ' ' + cls : '') + '" data-act="' + id + '"' + (ok ? '' : ' disabled') + '><span>' + label + '</span><small>' +
    (ok ? fmtMoney(cost) : reason || '') + '</small></button>';

  // (round 5 · group 2) the fuel farm: its trucks, the fee, and what the supplier's truck took when all of them were busy — money not earned, never a fine
  function fuelRows() {
    const i = Turnaround.fuelInfo(), M = DAYS_PER_MONTH, a = AIRCRAFT.a320, fee = Math.round(a.mtow * FUEL_FEE_PER_T * countryDef().price);
    let h = row(tr('Fuel trucks'), tr('{n} · one comes with the farm', { n: i.trucks }));
    h += row(tr('Fuel fee'), tr('{money} per {type} refuelled', { money: fmtMoney(fee), type: a.name }));
    const s = i.last;
    if (s) {
      h += row(tr('Last month: by your trucks'), tr('{n} a day', { n: fmtNum(Math.round(s.own / M)) }));
      const lost = Math.round(s.lost / M);
      h += row(tr('… by the supplier\'s truck'), '<span class="' + (lost ? 'mid' : 'ok') + '">' + tr('{n} a day', { n: fmtNum(lost) }) + '</span>');
      if (s.missed > 0) h += row(tr('Fuel fee not earned'), '<span class="bad">' + tr('{money} a month', { money: fmtMoney(Math.round(s.missed)) }) + '</span>');
    }
    h += '<p class="fine">' + tr('When all your trucks are busy the supplier\'s truck fuels the plane at once: nothing is fined, you only miss the fee.') + '</p>';
    if (i.canBuy && i.earn > 0 && i.bought < BUILDINGS.fuel.upgrades.trucks.max) {
      h += '<p class="fine">' + tr('Another truck: {price}, and {cost} a month in wages and upkeep; it earns up to {earn} a month.', { price: fmtMoney(i.price), cost: fmtMoney(i.costMonth), earn: fmtMoney(i.earn) }) + (i.months ? ' ' + tr('It pays back in {t}.', { t: fmtMonths(i.months, true) }) : '') + '</p>';
    }
    return h;
  }

  // (round 7 · Д+Е, rule 13) the need beside a vehicle's buy button: the fuel trucks against what the supplier's truck had to fuel
  function vehicleNeed(b, k) {
    if (b.type !== 'fuel' || k !== 'trucks') return {};
    const s = Turnaround.fuelInfo().last;
    if (!s) return {};
    const lost = Math.round(s.lost / DAYS_PER_MONTH);
    return lost > 0 ? { need: tr('Short: the supplier\'s truck fuelled {n} a day', { n: fmtNum(lost) }), cls: 'mid' } : { need: tr('Enough: your trucks fuelled every flight'), cls: 'ok' };
  }

  // a terminal's Expand with the price of the step, what the bigger size adds to the wages and the upkeep and what it pays back. Round 7 · Д+Е (rules 1, 2):
  // the best action of the card's top block when the hall is full (TerminalCard.best), otherwise among the card's buttons; a size the rank does not open yet is
  // only a grey line at the bottom: "Large — from rank 5 (1 740 M)" (expandLocked)
  function expandLocked(b) {
    const next = TERMINALS[b.kind][b.size + 1];
    if (!next || game.rank >= next.unlock) return '';
    const c = expandCheck(b);
    return '<p class="fine locked">🔒 ' + trIn('size', TERMINAL_SIZE_NAMES[b.size + 1]) + ' — ' + Lacks.rankShort(next.unlock) + ' (' + fmtMoney(Math.round(c.cost)) + ')' + '</p>';
  }
  function expandHtml(b) {
    let html = '';
    const c = expandCheck(b), next = trIn('size', TERMINAL_SIZE_NAMES[b.size + 1]);
    html += act('expand', tr('Expand to {size}', { size: next.toLowerCase() }) + ' · ' + tr('{n} nights', { n: c.nights }), c.cost, c.ok, Lacks.text(c));
    // round 4 · B34: what the bigger size adds to the wages and the upkeep, and what it pays back (the price difference, not a new terminal's price)
    const iv = b.build ? null : Invest.expand(b);
    if (iv) {
      const pb = !(game.stats && game.stats.firstFlight) ? '' : iv.now.pays ? (iv.now.cond ? tr('Pays back in {t}, if an airline comes', { t: fmtMonths(iv.now.months, true) }) : tr('Pays back in {t}', { t: fmtMonths(iv.now.months, true) })) : iv.why;
      html += '<p class="fine">' + tr('+{money} a month in wages and upkeep', { money: fmtMoney(iv.more) }) + (pb ? ' · ' + pb : '') + '</p>';
    }
    // (round 8) the bigger size opens more of the apron's edge to contact stands
    const E = Terminal.edgeInfo(b);
    if (E.next > E.open && !b.build) html += '<p class="fine">' + tr('Makes room for {n} more contact stand at the terminal|Makes room for {n} more contact stands at the terminal', { n: E.next - E.open }) + '</p>';
    return html;
  }

  function render() {
    if (flight) { renderFlight(); return; }
    if (!b) return;
    const d = BUILDINGS[b.type];
    let html = '<h2>' + (ICON[b.type] || '') + ' ' + bTitle(b) + '<button class="x" data-act="close" aria-label="' + tr('Close') + '">✖</button></h2>';
    html += '<p class="sub">' + BuildInfo.gives(b.type, d.gives) + '</p>';
    // under construction
    if (b.build) {
      const left = Construction.nightsLeft(b), f = Construction.stage(b, Month.dayFraction()) || 0;
      let what;
      if (b.build.from !== undefined) what = tr('Growing to {size}: ready in {n} nights. It works at half its old capacity meanwhile.', { size: trIn('size', TERMINAL_SIZE_NAMES[b.size]).toLowerCase(), n: left });
      else if (b.build.fromLen) what = tr('Being lengthened to {len} m: ready in {n} night|Being lengthened to {len} m: ready in {n} nights', { len: fmtNum(b.len), n: left });
      else what = left === 1 ? tr('Under construction: ready tomorrow night') : tr('Under construction: ready in {n} nights', { n: left });
      html += '<div class="building">🏗️ ' + what + '<div class="bar"><div style="width:' + Math.round(f * 100) + '%"></div></div></div>';
    }
    // the numbers
    if (b.type === 'terminal') {
      html += TerminalCard.terminal(b);
    } else if (b.type === 'runway') {
      const [lo, hi] = Airport.designators(b.axis);
      html += row(tr('Length'), tr('{len} m', { len: fmtNum(b.len) }));
      html += row(tr('Runway'), lo + ' / ' + hi);
      html += row(tr('Take-offs and landings an hour'), String(Math.round(Runways.movesHour(b))));
      html += row(tr('Closed by crosswind'), tr('{n} % of the time', { n: Math.round(crosswindClosed(b.axis) * 100) }));
      // playtest A35: which winds close it — the rose's directions across it, and the ones a gale adds
      const dirs = crosswindDirs(b.axis), more = crosswindDirs(b.axis, CROSSWIND_SIN_GALE).filter((k) => dirs.indexOf(k) < 0);
      html += row(tr('Closed only in a strong wind from'), dirs.map(compassName).join(' '));
      if (more.length) html += row(tr('In a gale also from'), more.map(compassName).join(' '));
      html += row(tr('Lights'), b.up && b.up.lights ? (b.up.ils ? tr('Lights and ILS') : tr('Lights')) : tr('None'));
      if (!b.build) {
        const w = wear(b);
        html += row(tr('Pavement'), '<span class="' + (w >= 0.75 ? 'bad' : w >= 0.4 ? 'mid' : 'ok') + '">' + tr('{p} % worn', { p: Math.round(w * 100) }) + '</span>');
        const why = game.day && game.phase === 'day' ? Runways.closedWhy(b, game.clock) : null;
        if (why && CLOSED_TEXT[why]) html += '<p class="warn">🚫 ' + tr(CLOSED_TEXT[why]) + '</p>';
      }
    } else if (/^stand/.test(b.type)) {
      html += row(tr('Code'), b.type.slice(-1));
      // (round 8) a stand on a part of a terminal's edge its size has not opened, or at a terminal still built, says why it takes no aircraft
      const edge = Stands.edge(b);
      html += row(tr('Stand'), edge && !edge.open ? '<span class="bad">' + tr('Closed') + '</span>' : isContactStand(b) ? tr('Contact (next to a terminal)') : tr('Remote'));
      if (edge && !edge.open) html += '<p class="warn">🚧 ' + edge.why + '</p>';
      if (b.up && b.up.bridge) html += row(tr('Jet bridge'), tr('Yes'));
      html += TerminalCard.stand(b);
    } else if (b.type === 'fire') {
      const cat = String(FIRE_CATEGORY_BASE + ((b.up && b.up.trucks) || 0));
      html += row(tr('Fire category'), Construction.working(b) ? cat : tr('{n} when it is built', { n: cat }));    // (round 9 · 26)
    } else if (b.type === 'fuel' && !b.build) {
      html += fuelRows();
    } else if (b.type === 'tunnel') {
      html += row(tr('Under the ground'), tr('{n} tile|{n} tiles', { n: b.len }));
      html += row(tr('Roads at its ends'), tr('{n} of 2', { n: tunnelRoadEnds(b) }));
    }
    // (round 6 · group 3) what it gives now and whether one more is needed (a car park: its income and costs)
    html += BuildInfoUI.cardHtml(b);
    const staff = Finance.staff(b), wage = WAGE_MONTH * countryDef().wage;
    // (round 9 · 26) a building not working yet: the upkeep and the staff it will have (the tool said them), not 0
    if (!Construction.working(b)) {
      const st = b.type === 'terminal' ? TERMINALS[b.kind][b.size].staff : (BUILDINGS[b.type].staff || 0);
      html += row(tr('Upkeep a month once built'), fmtMoney(b.value * (BUILDINGS[b.type].upkeep || 0) / MONTHS_PER_YEAR));
      if (st) html += row(tr('Staff once built'), tr('{n} · wages {money} a month', { n: st, money: fmtMoney(st * wage) }));
    } else {
      html += row(tr('Upkeep a month'), fmtMoney(Finance.upkeep(b)));
      if (staff) html += row(tr('Staff'), tr('{n} · wages {money} a month', { n: staff, money: fmtMoney(staff * wage) }));
    }
    // the warnings
    for (const w of buildingWarnings(b)) html += '<p class="warn">⚠️ ' + w + '</p>';
    if (b.type === 'runway') for (const w of runwayNoiseLines(b)) html += '<p class="warn">⚠️ ' + w + '</p>';    // round 4b · I4
    if (b.type === 'runway') { const w = runwayWaterLine(b); if (w) html += '<p class="warn">⚠️ ' + w + '</p>'; }   // round 6 · group 7: a runway from before the rule is grandfathered
    // session 3: the services it belongs to, a link to each in the Ops centre
    const svcs = OpsCenter.servicesOf(b);
    if (svcs.length) {
      html += '<div class="svcLinks">';
      for (const k of svcs) {
        const lv = Systems.level(k), down = Systems.down(k), strike = lv === 1 && People.striking(k);
        html += '<button class="svcLink" data-act="ops:' + k + '"><span>' + DOMAINS[k].icon + ' ' + tr(DOMAINS[k].name) + '</span><small' + (down || strike ? ' class="bad"' : '') + '>' +
          (strike ? '✊ ' + tr('On strike') : down ? '🔧 ' + tr('Down') : OpsCenter.levelName(k, lv)) + ' ▸</small></button>';
      }
      html += '</div>';
    }
    // (round 6 · group 3) a stand without a jet bridge says what the bridge would do, before its button
    if (/^stand/.test(b.type) && !b.build && !(b.up && b.up.bridge) && !bridgeBarred(b)) html += '<div class="biCard">' + BuildInfoUI.bridgeHtml() + '</div>';
    // the buttons
    html += '<div class="acts">';
    if (b.type === 'runway' && !b.build && wear(b) >= WORN_SHOW) {
      const cost = Actions.resurfaceCost(b.id);
      html += act('resurface', '🔧 ' + tr('Resurface'), cost, game.money >= cost, Lacks.text({ ok: false, reason: tr('Not enough money'), cost }), wear(b) >= 0.75 ? 'main' : '');
    }
    askMap = {};
    previews = {};
    if (b.type === 'runway') {
      for (const len of RUNWAY_LENGTHS) {
        if (len <= b.len) continue;
        const c = extendCheck(b, len);
        // playtest A40: only the land is missing → one button that buys it and lengthens (the price is both)
        // (round 6 · group 7: the water beside the longer runway is filled in the same click, and the tiles are shown on the map)
        const cb = !c.ok ? extendCheck(b, len, { buyLand: true, reclaim: true, ignoreMoney: true }) : null;
        const fix = !!(cb && cb.ok && ((cb.buy && cb.buy.length) || cb.reclaim > 0));
        previews[len] = fix ? cb : c;
        // (round 4b · I4) a purchase that costs a lot asks first (a second tap), and the button says what the noise would do
        const ask = (id, total) => {
          const q = spendQuestion(total);
          if (q) askMap[id] = q;
          return q && sureAct === id ? q : '';
        };
        const noise = (r) => { const t = r && r.start ? extendNoiseText(b, len, r.start) : ''; return t ? '<p class="warn">⚠️ ' + t + '</p>' : ''; };
        if (fix) {
          const total = cb.cost + cb.land + cb.reclaim, ok = game.money >= total, id = 'extendbuy:' + len, q = ask(id, total);
          html += act(id, q || tr('{what} and lengthen to {len} m', { what: runwayBuyWords(cb), len: fmtNum(len) }), total, ok, Lacks.text({ ok: false, reason: tr('Not enough money'), cost: total }), ok ? (q ? 'main sure' : 'main') : '') +
            '<p class="fine buyTotal">' + runwayTotalLine(cb, tr('lengthening')) + '</p>' + noise(cb);
          continue;
        }
        // (round 4b · I1) not even with land bought: say what is left — a second runway or a move — instead of a bare refusal
        // (round 6 · group 7) never a bare "Not your land": the tiles and the water, and what stops the one-click (the rank of reclaiming)
        let why = (cb && cb.soft ? cb.detail : null) || c.detail || c.reason || (!c.ok ? tr('No room') : '');
        if (!c.ok && cb && !cb.ok && !cb.soft && game.rank >= BUILDINGS.runway.unlock[len]) {
          const how = Runways.reach(len);
          why = how === 'new' ? tr('Cannot be lengthened here: build a second runway') : how === 'move' ? tr('Cannot be lengthened here: move this runway first') : tr('No room for {len} m on this map', { len: fmtNum(len) });
        }
        const id = 'extend:' + len, q = ask(id, c.cost);
        html += act(id, q || tr('Lengthen to {len} m', { len: fmtNum(len) }), c.cost, c.ok, Lacks.text({ ok: false, reason: why, cost: c.cost, needs: c.needs }, { price: !!c.needs }), c.ok ? (q ? 'main sure' : 'main') : '') + (c.ok ? noise(c) : '');
      }
    }
    const ups = d.upgrades || {}, best = b.type === 'terminal' ? TerminalCard.best : null;
    for (const k in ups) {
      const u = ups[k], c = upgradeCheck(b, k);
      if (u.size !== undefined && b.size < u.size) continue;   // (the refit waits for a bigger size)
      if (k === 'bridge' && !c.level && bridgeBarred(b)) continue;   // (2026-12-21) no jet bridge at a low-cost terminal
      if (k === 'refit' && best && best.kind === 'refit') continue;   // (it is the card's best action, at the top)
      const lvl = u.max > 1 ? ' (' + c.level + ' / ' + u.max + ')' : '';
      if (c.level >= u.max) { html += '<p class="fine">✔ ' + tr(u.name) + lvl + '</p>'; continue; }
      // (round 7 · Д+Е, rule 13) the vehicles (fire trucks, fuel trucks, ploughs) are one button, the biggest step the money allows, the need beside it
      if (u.max > 1 && k !== 'refit') { html += TerminalCard.buyStep((n) => upgradePlan(b, k, n), (n) => 'upn:' + k + ':' + (n === Infinity ? 'all' : n), Object.assign({ head: tr(u.name) + lvl }, vehicleNeed(b, k))); continue; }
      // (playtest round 4 · D22) the refit says what a level gives: "Refit: +20 % capacity (0 / 2)"
      html += act('up:' + k, (k === 'refit' ? tr('Refit: +{p} % capacity', { p: Math.round(REFIT_K * 100) }) : tr(u.name)) + lvl, c.cost, c.ok, Lacks.text(c));
    }
    // a terminal's next size: a button when the rank opens it (unless it is the best action, at the top)
    if (b.type === 'terminal' && b.size < 2 && game.rank >= TERMINALS[b.kind][b.size + 1].unlock && !(best && best.kind === 'expand')) html += expandHtml(b);
    // a road tunnel: one tile more under the ground (the new tile paid) or one less (nothing back); Move below takes any length by a drag
    if (b.type === 'tunnel') {
      const up = tunnelResizeCheck(b, 1), down = tunnelResizeCheck(b, -1);
      html += act('tunLonger', tr('Longer: +1 tile'), up.cost, up.ok, Lacks.text(up));
      html += '<button class="act" data-act="tunShorter"' + (down.ok ? '' : ' disabled') + '><span>' + tr('Shorter: −1 tile') + '</span><small>' + (down.ok ? tr('no money back') : Lacks.text(down)) + '</small></button>';
    }
    {
      // (round 5 · H6) the Move row is there while a new building is being built (it keeps its nights); a terminal growing or a
      // runway being lengthened says "Wait until it is built"
      const why = moveBlock(b), fee = moveFee(b);
      html += '<button class="act" data-act="move"' + (why ? ' disabled' : '') + '><span>' + tr('Move') + '</span><small>' + (why || (fee ? fmtMoney(fee) : tr('free'))) + '</small></button>';
      // a runway or a terminal with aircraft about: "Move tonight" waits for the night and stops the clock there
      if (why && moveWaitsForNight(b)) {
        const on = run.moveTonight === b.id;
        html += '<button class="act' + (on ? ' sure' : '') + '" data-act="moveNight"><span>' + (on ? tr('Moving tonight: tap to cancel') : tr('Move tonight')) + '</span><small>' +
          tr('the game stops at night') + '</small></button>';
      }
    }
    html += '</div>';
    // (round 7 · Д+Е, rule 2) the size the rank does not open yet: a grey line at the bottom
    if (b.type === 'terminal' && b.size < 2) html += expandLocked(b);
    // (round 7 · Д+Е) Demolish apart from Move, set off below it: a thumb going for Move never lands on it. Round 10: no ⋯ More in front of it — it
    // held only Demolish; the second tap ("Sure? Demolish") still confirms
    const refund = Math.round(b.value * DEMOLISH_REFUND);
    html += '<div class="acts moreActs"><button class="act ' + (sure ? 'sure' : 'danger') + '" data-act="demolish"><span>' + (sure ? tr('Sure? Demolish') : tr('Demolish')) + '</span><small>' +
      tr('+{money} back', { money: fmtMoney(refund) }) + '</small></button></div>';
    // (round 6 · group 7) what the map shows for the plan, in words: green = the new runway, amber = land to buy, blue = water to fill
    const pv = b.type === 'runway' ? plan() : null;
    if (pv && ((pv.check.buy && pv.check.buy.length) || (pv.check.water && pv.check.water.length))) {
      html += '<p class="fine planKey">' + tr('On the map for {len} m:', { len: fmtNum(pv.len) }) + ' <span class="kNew">' + tr('new runway') + '</span> <span class="kBuy">' + tr('land to buy') + '</span> <span class="kWater">' + tr('water to fill') + '</span></p>';
    }
    if (html !== lastHtml) { setHtml(card, html); lastHtml = html; }
  }
  // the plan the map draws for the card's runway: the length under the pointer, else the first longer one that its rank opens (else the first): { len, check } or null
  function plan() {
    if (!b || b.type !== 'runway' || !previews) return null;
    const lens = Object.keys(previews).map(Number).sort((x, y) => x - y);
    if (!lens.length) return null;
    const len = previews[previewLen] ? previewLen : lens.find((l) => game.rank >= BUILDINGS.runway.unlock[l]) || lens[0];
    const check = previews[len];
    return check && check.zones ? { len, check } : null;
  }
  // an aircraft's card: its flight
  function renderFlight() {
    const html = '<h2>✈️ ' + flight.no + '<button class="x" data-act="close" aria-label="' + tr('Close') + '">✖</button></h2>' + TerminalCard.flight(flight);
    if (html !== lastHtml) { setHtml(card, html); lastHtml = html; }
  }

  // the pointer over a Lengthen button shows that length's plan on the map (no redraw of the card: it would take the button from under the pointer)
  const lenOf = (a) => { const m = /^extend(?:buy)?:(\d+)$/.exec(a || ''); return m ? +m[1] : 0; };
  card.addEventListener('mouseover', (e) => { const btn = e.target.closest('button[data-act]'), l = btn ? lenOf(btn.dataset.act) : 0; if (l) previewLen = l; });
  card.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-act]');
    if (!btn || (!b && !flight) || btn.disabled) return;
    const a = btn.dataset.act;
    if (a === 'close') { close(); return; }
    if (a.startsWith('ops:')) { openScreen('services', { dom: a.slice(4) }); return; }
    if (TerminalCard.click(a, b, flight)) { if (a === 'chooseStand') close(); else render(); return; }
    if (!b) return;
    // (round 7 · Д+Е) the card's best action can be a tool: a baggage hall, another terminal of its kind
    if (a.startsWith('tool:')) { close(); if (!BuildBar.isOpen) BuildBar.toggle(); BuildBar.pick(a.slice(5), true); return; }
    // (final pass) … or a screen: Airlines, when a terminal of its kind has room or it stands empty
    if (a.startsWith('screen:')) { close(); openScreen(a.slice(7)); return; }
    if (a.startsWith('card:')) { close(); Development.go({ type: 'card', id: +a.slice(5) }); return; }
    if (a === 'demolish') {
      if (!sure) { sure = true; render(); return; }
      const name = bTitle(b);
      const r = Actions.demolish(b.id);
      if (r.ok) Hud.banner(tr('{name} demolished: +{money} back', { name, money: fmtMoney(r.refund) }));
      close();
      return;
    }
    if (a === 'move') { const mb = b; close(); Placing.startMove(mb); Sfx.click(); return; }
    if (a === 'tunLonger' || a === 'tunShorter') {
      // (a refusal: its banner comes from the cantBuild event, game.js)
      const r = Actions.resizeTunnel(b.id, a === 'tunLonger' ? 1 : -1);
      if (r.ok) { Hud.banner(tr('Road tunnel: {n} tile under the ground|Road tunnel: {n} tiles under the ground', { n: b.len }) + (r.cost > 0 ? ' · ' + fmtMoney(r.cost) : '')); Sfx.click(); }
      sure = false; render();
      return;
    }
    if (a === 'moveNight') {
      run.moveTonight = run.moveTonight === b.id ? null : b.id;
      if (run.moveTonight) Hud.banner(tr('Tonight the game stops and you pick a new place for it'));
      Sfx.click(); render();
      return;
    }
    sure = false;
    if (lenOf(a)) previewLen = lenOf(a);
    if (askMap[a] && sureAct !== a) { sureAct = a; render(); Sfx.click(); return; }
    sureAct = null;
    let r = null;
    if (a === 'expand') r = Actions.expand(b.id);
    else if (a.startsWith('extend:')) r = Actions.extendRunway(b.id, +a.slice(7));
    else if (a.startsWith('extendbuy:')) r = Actions.extendRunway(b.id, +a.slice(10), true);
    else if (a === 'resurface') { r = Actions.resurface(b.id); if (r.ok) { Hud.banner('🔧 ' + tr('The runway is resurfaced: {money}', { money: fmtMoney(r.cost) })); render(); return; } }
    else if (a.startsWith('up:')) r = Actions.upgrade(b.id, a.slice(3));
    else if (a.startsWith('upn:')) {
      const [, key, c] = a.split(':');
      r = Actions.upgradeMany(b.id, key, c === 'all' ? Infinity : +c);
      if (r.ok) { Hud.banner(Lacks.bought(r, tr(BUILDINGS[b.type].upgrades[key].name))); render(); return; }
    }
    if (r && r.ok) Hud.banner(a === 'expand' ? tr('The terminal grows: ready in {n} night|The terminal grows: ready in {n} nights', { n: Construction.nightsLeft(b) })
      : a.startsWith('extend') ? tr('The runway is being lengthened: ready in {n} night|The runway is being lengthened: ready in {n} nights', { n: Construction.nightsLeft(b) })
        : tr('{name} bought', { name: tr(BUILDINGS[b.type].upgrades[a.slice(3)].name) }));
    render();
  });

  // (round 10) a phone folds the build bar under a card (game.js, BuildBar.auto): folded here, before the card is first drawn, so the card does not show
  // above the bar for a frame and then drop to the bottom of the screen; and a card opened starts at its top, not at the scroll of the card before
  function fold() { if (typeof BuildBar !== 'undefined') BuildBar.auto(true); }
  function open(building) { b = building; flight = null; sure = false; sureAct = null; lastHtml = ''; previewLen = 0; previews = {}; TerminalCard.reset(); fold(); card.hidden = false; card.scrollTop = 0; render(); }
  function openFlight(f) { flight = f; b = null; sure = false; lastHtml = ''; fold(); card.hidden = false; card.scrollTop = 0; render(); }
  function close() { b = null; flight = null; sure = false; sureAct = null; card.hidden = true; }
  function refresh() {
    if (flight) { if (!game.day || Flights.get(flight.id) !== flight || Flights.over(flight)) close(); else render(); return; }
    if (!b) return;
    if (!run.byId.has(b.id)) { close(); return; }
    render();
  }

  return { open, openFlight, close, refresh, ICON, get building() { return b; }, get flight() { return flight; }, get preview() { const p = plan(); return p ? p.check : null; } };
})();
