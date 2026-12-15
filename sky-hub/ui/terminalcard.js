'use strict';

// Sky Hub — the inside of the cards (SPEC.md › Screens: "The terminal's card (inside: counters, lanes, booths, shops,
// capacity and the load at the peak)"): a terminal's check-in counters, security lanes and passport booths —
// installed and open, − / + to close or open one (Actions.setOpen), Buy one more with its price (Actions.buyDesk) and, when more than
// BULK_SHOW_ROOM can still be bought (a big airport), Buy 10 and Buy all with the total on the button (Actions.buyDesks; also the jet
// bridges of the contact stands, Actions.bridges, and a card's vehicles, Actions.upgradeMany: bulkRow) — the
// queues now in minutes, today's busiest hour against its capacity, its shop places with their brands' signs
// (BrandArt) and a picker of the brands that fit (Actions.setShop), its kind's charges (Actions.setCharges); a stand's
// aircraft on it (or the flight it is kept for); a flight's card (an aircraft tapped on the map). ui/cards.js puts
// these into its card and passes the buttons' clicks here.

const TerminalCard = (() => {
  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const row = (k, v) => '<div class="row"><span>' + k + '</span><b>' + v + '</b></div>';
  const DESKS = [['counters', 'Check-in counters', 'checkin'], ['lanes', 'Security lanes', 'security'], ['booths', 'Passport booths', 'passport']];
  // (round 5 · J5) a place has a size only (kiosk, unit, big: sim/terminal.js placeSize), never a kind: a "unit" takes a café, a restaurant or a shop
  // alike, so it is not called "shop"; the picker groups the brands by their kind instead
  const SIZE_NAMES = { kiosk: 'kiosk', unit: 'unit', big: 'big place' };
  const BRAND_KIND_NAMES = { cafe: 'Cafés', food: 'Food', shop: 'Shops', kids: 'Kids', kiosk: 'Kiosks', dutyfree: 'Duty free' };
  const BRAND_FIT_NAMES = { business: 'for business', leisure: 'for leisure', family: 'for families', intl: 'for international flights' };
  let picker = -1;           // the shop place whose brand list is open
  let pickKind = 'all';      // … and the kind of brand it shows: 'all' or a brand kind

  // today's busiest hour of a terminal: its passengers (departing at their departure hour, arriving at their arrival)
  function peak(b) {
    const d = game.day;
    if (!d) return 0;
    const h = new Array(24).fill(0);
    for (const f of d.flights) {
      if (f.term !== b.id || f.st === 'diverted' || f.st === 'cancelled') continue;
      if (f.booked) h[Math.floor(f.std / 60) % 24] += f.booked;
      if (f.paxArr && f.eta !== null && f.eta !== undefined) h[Math.floor(f.eta / 60) % 24] += f.paxArr;
    }
    return Math.max(...h);
  }

  function terminal(b) {
    const T = terminalDef(b), working = Construction.working(b), day = !!game.day && game.phase === 'day';
    let h = row(tr('Kind'), trIn('terminal', TERMINAL_KINDS[b.kind].name) + ' · ' + trIn('size', TERMINAL_SIZE_NAMES[b.size]));
    h += row(tr('Gates'), String(T.gates));
    // (round 6 · group 3) the jet bridges as they really are: bought on the stands next to this terminal, not a number of the terminal
    const next = Stands.list().filter((s) => s.term === b.id);
    if (next.length) h += row(tr('Contact stands'), tr('{n} · {m} with a jet bridge', { n: next.length, m: next.filter((s) => s.bridge).length }));
    // (round 6 · group 5) a jet bridge for every contact stand at a big terminal: the E and F stands first (the long-haul airlines need those)
    if (next.length && Construction.working(b) && BUILDINGS.standC.upgrades.bridge.unlock <= game.rank) {
      const rowB = bulkRow((n) => Stands.bridgePlan(b.id, n), (n) => 'bridges:' + (n === Infinity ? 'all' : n));
      if (rowB) h += '<p class="fine bulkHead">' + esc(tr('{n} contact stands have no jet bridge. Buy them in a row, the E and F stands first:', { n: Stands.bridgePlan(b.id, Infinity).room })) + '</p>' + rowB;
    }
    const cap = terminalCapacity(b);
    h += row(tr('Passengers an hour'), fmtNum(cap) + (b.build ? ' / ' + fmtNum(T.paxHour) : ''));
    if (day && working) {
      const pk = peak(b);
      h += row(tr('Today\'s busiest hour'), '<span class="' + (pk > cap ? 'bad' : pk > cap * 0.8 ? 'mid' : 'ok') + '">' + fmtNum(pk) + '</span> / ' + fmtNum(cap));
    }
    if (!working) return h;
    h += loadHtml(b);
    // the desks
    const max = Terminal.max(b), crowd = day ? Terminal.crowd(b) : null;
    h += '<div class="desks">';
    for (const [what, label, q] of DESKS) {
      if (!max[what] && what === 'booths') continue;
      if (what === 'booths' && !Terminal.hasPassport(b) && !Terminal.installed(b, 'booths') && !max.booths) continue;
      const inst = Terminal.installed(b, what), use = Terminal.usable(b, what), open = day ? Terminal.open(b, what) : 0;
      const buy = Terminal.buyCheck(b, what);
      const wait = crowd ? Math.round(crowd.waits[q] || 0) : 0, people = crowd ? crowd[q] : 0;
      h += '<div class="desk"><div class="deskHead"><span>' + esc(tr(label)) + '</span><small>' +
        esc(tr('{i} of {m} installed', { i: inst, m: max[what] })) + '</small></div>';
      h += '<div class="deskRow"><button class="mini" data-act="open:' + what + ':-1"' + (day && open > 0 ? '' : ' disabled') + ' aria-label="' + esc(tr('Close one')) + '">−</button>' +
        '<b class="openN">' + esc(tr('{n} open', { n: open })) + (use < inst ? ' <small>(' + esc(tr('{n} usable', { n: use })) + ')</small>' : '') + '</b>' +
        '<button class="mini" data-act="open:' + what + ':1"' + (day && open < use ? '' : ' disabled') + ' aria-label="' + esc(tr('Open one')) + '">+</button>' +
        '<span class="q ' + (wait <= QUEUE_BADGE_OK ? 'ok' : wait <= QUEUE_BADGE_BAD ? 'mid' : 'bad') + '">' + (day ? esc(tr('queue {m} min · {n} people', { m: wait, n: people })) : '') + '</span></div>';
      if (inst < max[what]) {
        h += '<button class="act" data-act="buy:' + what + '"' + (buy.ok ? '' : ' disabled') + '><span>' + esc(tr('Buy one more')) + '</span><small>' +
          (buy.ok ? fmtMoney(buy.cost) : esc(Lacks.text(buy))) + '</small></button>';
        // (round 6 · group 5) a big airport has dozens to buy: ten at a time or all of them, the total on the button
        h += bulkRow((n) => Terminal.buyPlan(b, what, n), (n) => 'buyn:' + what + ':' + (n === Infinity ? 'all' : n));
      }
      h += '</div>';
    }
    h += '</div>';
    if (!day) h += '<p class="fine">' + esc(tr('Desks open and close during the played day.')) + '</p>';
    // (playtest round 4 · D44) installed against open, and why an open desk is paid for
    h += '<p class="fine">' + esc(tr('Installed desks are built; only the open ones work, and each open hour is paid (the "Desks open" cost line in 🪙 Money). Open one before a queue forms.')) + '</p>';
    // the shops
    Terminal.ensure(b);
    if (b.shops.length) {
      h += '<h3>' + esc(tr('Shops and cafés')) + '</h3>' + shopsSummary(b) + '<div class="shops">';
      b.shops.forEach((id, i) => {
        const br = id && BRANDS[id];
        const img = br && typeof BrandArt !== 'undefined' ? '<img alt="" src="' + BrandArt.url(br, 150, 34) + '" width="110" height="25">' : '<span class="toLet">' + esc(tr('To let')) + '</span>';
        h += '<button class="shop' + (picker === i ? ' on' : '') + '" data-act="shop:' + i + '">' + img + '<small>' + esc(tr(SIZE_NAMES[Terminal.placeSize(b, i)])) + '</small></button>';
        if (picker === i) {
          // (round 5 · J5) every brand with what it pays and earns (the best earners first), a chip for each kind in the list
          const all = Terminal.brandsFor(b, i, true).filter((x) => x !== id), kinds = Object.keys(BRAND_KIND_NAMES).filter((k) => all.some((x) => BRANDS[x].kind === k));
          if (pickKind !== 'all' && kinds.indexOf(pickKind) < 0) pickKind = 'all';
          const list = all.filter((x) => pickKind === 'all' || BRANDS[x].kind === pickKind);
          h += '<div class="brandPick">';
          h += '<p class="fine pickNote">' + esc(id ? tr('Another tenant: it pays its own rent, and its customers spend their own way. You pay nothing either way.') : tr('A tenant pays you rent every month, and its customers add to what passengers spend with you. You pay nothing: no fit-out, no wages, no upkeep.')) + '</p>';
          if (kinds.length > 1) h += '<div class="brandKinds">' + [['all', tr('All')]].concat(kinds.map((k) => [k, tr(BRAND_KIND_NAMES[k])]))
            .map(([k, n]) => '<button class="chipK' + (pickKind === k ? ' on' : '') + '" data-act="bkind:' + k + '">' + esc(n) + '</button>').join('') + '</div>';
          // (round 5 · group 2) what each one brings you a month, in money: its rent (the tenant pays you) + what its customers add to your takings; against the brand there now
          const now = id ? Terminal.brandMoney(b, i, id) : null;
          h += list.map((x) => {
            const br = BRANDS[x], m = Terminal.brandMoney(b, i, x), note = Terminal.brandNote(b, i, x);
            const flow = Terminal.flowOf(b).length > 0;
            let vs = '';
            if (now) { const d = m.total - now.total; vs = '<small class="' + (d >= 0 ? 'ok' : 'bad') + '">' + esc(d >= 0 ? tr('{money} a month more than {name}', { money: fmtMoney(d), name: Terminal.brandName(id) }) : tr('{money} a month less than {name}', { money: fmtMoney(-d), name: Terminal.brandName(id) })) + '</small>'; }
            return '<button class="brand" data-act="brand:' + i + ':' + x + '" title="' + esc(Terminal.brandName(x) + ' · ' + tr('spend ×{k}', { k: fmtNum(br.spend, 2) })) + '">' +
              (typeof BrandArt !== 'undefined' ? '<img alt="" src="' + BrandArt.url(br, 150, 34) + '" width="110" height="25">' : '') +
              '<span class="bInfo"><b>' + esc(Terminal.brandName(x)) + '</b><small class="ok"><b>+' + esc(tr('{money} a month to you', { money: fmtMoney(m.total) })) + '</b></small>' +
              '<small>' + esc(flow ? tr('{rent} rent paid by the tenant + about {spend} from its customers', { rent: fmtMoney(m.rent), spend: fmtMoney(m.spend) }) : tr('{rent} rent paid by the tenant; its customers add more once passengers come', { rent: fmtMoney(m.rent) })) + '</small>' + vs +
              (br.fit !== 'all' ? '<small class="bFit">' + esc(tr(BRAND_FIT_NAMES[br.fit])) + '</small>' : '') + (note ? '<small class="bNote">' + esc(note) + '</small>' : '') + '</span></button>';
          }).join('');
          if (id) h += '<button class="brand close" data-act="brand:' + i + ':-">' + esc(tr('Close the place')) + '</button>';
          if (!list.length) h += '<p class="fine">' + esc(tr('No other brand fits this place')) + '</p>';
          h += '</div>';
        }
      });
      h += '</div>';
    }
    // the charges of its kind
    const lv = game.charges[b.kind];
    h += '<div class="row"><span>' + esc(tr('Charges ({kind})', { kind: trIn('terminal', TERMINAL_KINDS[b.kind].name).toLowerCase() })) + '</span></div><div class="seg">' +
      [['low', 'Low'], ['normal', 'Normal'], ['high', 'High']].map(([k, n]) => '<button class="btn toggle' + (k === lv ? ' on' : '') + '" data-act="charge:' + k + '">' + esc(tr(n)) + '</button>').join('') + '</div>';
    h += chargeText(b.kind);
    return h;
  }

  // (round 6 · group 5: "Buy 10 / Buy all, so as not to click 40 times") the row of bulk buttons under a one-by-one button: shown when more than BULK_SHOW_ROOM can still be bought.
  // `plan(n)` is the sim's plan for n more (n a number or Infinity: Terminal.buyPlan, Stands.bridgePlan, upgradePlan), `act(n)` the data-act of its button. The label is "Buy 10" /
  // "Buy all (14)" and the line under it the total price; when the money covers fewer it says "Buy 7 of 10" and what the rest costs; when it covers fewer than two it is dim and says what
  // is short (Lacks), since one is the single button's. A terminal's limit under ten makes it one "Buy all" button.
  function bulkRow(plan, act) {
    const all = plan(Infinity);
    if (!all || all.room <= BULK_SHOW_ROOM || all.stop === 'build' || all.stop === 'no') return '';
    const btn = (n) => {
      const p = n === Infinity ? all : plan(n), ask = n === Infinity ? p.room : n, reach = Math.min(ask, p.room), ok = p.n >= 2;
      const label = p.n < reach && ok ? tr('Buy {n} of {m}', { n: p.n, m: reach }) : n === Infinity ? tr('Buy all ({n})', { n: ask }) : tr('Buy {n}', { n: ask });
      const small = ok ? fmtMoney(p.cost) + (p.n < reach ? ' · ' + esc(tr('{k} more cost {rest}', { k: p.left, rest: fmtMoney(p.rest) })) : '') : esc(Lacks.text({ ok: false, reason: tr('Not enough money'), cost: reach * p.unit }));
      return '<button class="act bulk" data-act="' + act(n) + '"' + (ok ? '' : ' disabled') + '><span>' + esc(label) + '</span><small>' + small + '</small></button>';
    };
    return '<div class="bulkRow">' + (all.room > BULK_STEP ? btn(BULK_STEP) : '') + btn(Infinity) + '</div>';
  }

  // (round 6 · group 3: "I want to see how loaded the terminal is, to know what to build next") the load at the busiest hour: one bar for the terminal (its
  // tightest resource) and one for each — check-in, security, passport control, the hall, the baggage — with the passengers an hour against what each can
  // take, the tightest one marked, and one plain line on what to build or upgrade (Market.terminalLoad / terminalAdvice, the same figures as the bottleneck line)
  function loadHtml(b) {
    let L;
    try { L = Market.terminalLoad(b); } catch (e) { return ''; }
    const anyFlights = L.rows.some((r) => r.need > 0);
    const pc = (r) => Math.round(r.ratio * 100);
    const bar = (r) => '<div class="loadBar"><i class="' + r.state + '" style="width:' + Math.min(100, pc(r)) + '%"></i></div>';
    let h = '<h3>' + esc(tr('Load at the busiest hour')) + '</h3>';
    if (!anyFlights) return h + '<p class="fine">' + esc(tr('No flights use this terminal yet: nothing to load it.')) + '</p>';
    h += '<div class="loadMain"><b class="' + L.state + '">' + esc(tr('{p} % full', { p: pc(L.worst) })) + '</b>' + bar(L.worst) + '<small>' + esc(tr('tightest: {what}', { what: L.worst.label.toLowerCase() })) + '</small></div>';
    h += '<div class="loadRows">' + L.rows.map((r) => '<div class="loadRow' + (r === L.worst && r.state !== 'ok' ? ' worst' : '') + '"><span>' + esc(r.label) + '</span>' + bar(r) +
      '<b class="' + r.state + '" title="' + esc(tr('{n} an hour at {h}:00, it takes {m}', { n: fmtNum(r.need), h: String(r.hour).padStart(2, '0'), m: fmtNum(r.cap) })) + '">' + pc(r) + ' %</b></div>').join('') + '</div>';
    h += '<p class="loadAdvice ' + L.state + '">' + esc(Market.terminalAdvice(b, L)) + '</p>';
    h += '<p class="fine">' + esc(tr('Passengers an hour at the busiest hour against what the terminal can take, by today\'s flights (or this month\'s schedule). Amber from {a} %, red above {b} %: a queue forms there.', { a: Math.round(LOAD_MID * 100), b: Math.round(SHORT_SHARE * 100) })) + '</p>';
    return h;
  }

  // (round 5 · group 2) what the shops of a terminal bring you a month: the tenants' rent and what their customers add to the takings
  function shopsSummary(b) {
    const s = Terminal.shopsMoney(b);
    if (!s.filled) return '<p class="fine">' + esc(tr('No tenant yet: a brand asks for a free place every night. A tenant pays you rent; you pay nothing for it.')) + '</p>';
    let h = row(tr('Shops and cafés bring you'), '<span class="ok">+' + esc(tr('{money} a month', { money: fmtMoney(s.rent + s.spend) })) + '</span>');
    h += row('· ' + tr('Rent paid by the tenants'), esc(fmtMoney(s.rent)));
    h += row('· ' + tr('Their customers add'), s.pax > 0 ? esc(fmtMoney(s.spend)) : '—');
    // (round 7 · A7: "Сдано 2 мест из 2") the count is a plural of its own, the rest of the sentence a text of its own
    h += '<p class="fine">' + esc(tr('{n} place of {m} let|{n} places of {m} let', { n: s.filled, m: s.places }) + '. ' + (s.pax > 0 ? tr('The rent comes whatever the crowd; the rest needs passengers ({p} a day pass here). It costs you nothing: no fit-out, no wages, no upkeep.', { p: fmtNum(s.pax) })
      : tr('The rent comes whatever the crowd; the rest needs passengers. It costs you nothing: no fit-out, no wages, no upkeep.'))) + '</p>';
    return h;
  }
  // … and what the charges of its kind do (sim/terminal.js chargeInfo): the fees, the demand and the airlines' mood now and one step lower and higher
  function chargeText(kind) {
    const c = Terminal.chargeInfo(kind), sg = (n) => (n > 0 ? '+' : n < 0 ? '−' : '±'), money = (n) => sg(n) + fmtMoney(Math.abs(n));
    const lvName = { low: 'Low', normal: 'Normal', high: 'High' };
    let h = '<p class="fine">' + esc(c.flights ? tr('{level} now: the fees of these flights come to about {money} a month ({pax} a departing passenger, {land} for an {type} landing). Shops, parking, rent and fuel do not follow the charges, and neither does how satisfied the passengers are.',
      { level: tr(lvName[c.level]), money: fmtMoney(c.fees[c.level]), pax: fmtMoney(c.perPax), land: fmtMoney(c.per.fee), type: c.per.type })
      : tr('{level} now. No flights use these terminals yet: the fees are counted once airlines fly here. Shops, parking, rent and fuel do not follow the charges.', { level: tr(lvName[c.level]) })) + '</p>';
    const cls = (n, good) => (n === 0 ? '' : (n > 0) === good ? 'ok' : 'bad');
    for (const s of c.steps) {
      const up = CHARGE_ORDER.indexOf(s.level) > CHARGE_ORDER.indexOf(c.level), parts = [];
      parts.push('<span class="' + cls(s.feesPct, true) + '">' + esc(c.flights ? tr('fees {pct} % ({money} a month)', { pct: sg(s.feesPct) + Math.abs(s.feesPct), money: money(s.fees) }) : tr('fees {pct} %', { pct: sg(s.feesPct) + Math.abs(s.feesPct) })) + '</span>');
      parts.push('<span class="' + cls(s.demandPct, true) + '">' + esc(tr('demand {pct} % ({n} passengers a day)', { pct: sg(s.demandPct) + Math.abs(s.demandPct), n: sg(s.demandPax) + fmtNum(Math.abs(s.demandPax)) })) + '</span>');
      if (s.mood) parts.push('<span class="' + cls(s.mood, true) + '">' + esc(tr('airlines\' mood settles {n} point|airlines\' mood settles {n} points', { n: sg(s.mood) + Math.abs(s.mood), count: Math.abs(s.mood) })) + '</span>');
      h += '<p class="fine"><b>' + esc(up ? tr('Raise to {level}', { level: tr(lvName[s.level]) }) : tr('Lower to {level}', { level: tr(lvName[s.level]) })) + ':</b> ' + parts.join(' · ') + '. ' +
        esc(up ? tr('A new airline would start at mood {n} (under {g} airlines stop growing, under {l} they cut flights).', { n: s.start, g: GROW_MOOD, l: LEAVE_MOOD })
          : tr('A new airline would start at mood {n}.', { n: s.start })) + '</p>';
    }
    return h;
  }

  // a stand: the aircraft on it, or the flight it is kept for
  function stand(b) {
    const s = game.day && game.day.stands[b.id];
    const f = s && (s.occ || s.res) ? Flights.get(s.occ || s.res) : null;
    if (!f) return game.day ? row(tr('Now'), tr('Free')) : '';
    return flightRows(f, s.occ ? tr('On the stand') : tr('Coming'));
  }
  const ST = {
    sched: 'Scheduled', inbound: 'Inbound', approach: 'Landing', hold: 'Waiting for a stand', taxiIn: 'Taxiing in', turn: 'At the stand',
    push: 'Pushing back', holdShort: 'Waiting for the runway', takeoff: 'Taking off', gone: 'Departed', diverted: 'Diverted', cancelled: 'Cancelled'
  };
  function flightRows(f, head) {
    const a = AIRLINES[f.al];
    const logo = a && typeof EmblemArt !== 'undefined' ? '<img class="logo" alt="" width="32" height="32" src="' + EmblemArt.url(a.livery, 64) + '">' : '';
    let h = '<div class="flight">' + logo + '<div><b>' + esc(f.no) + '</b> · ' + esc(a ? Airlines.label(f.al) : f.al) + '<br><small>' + esc((AIRCRAFT[f.type] || {}).name || f.type) +
      (head ? ' · ' + esc(head) : '') + '</small></div></div>';
    h += row(tr('Status'), esc(tr(ST[f.st] || f.st)));
    h += row(tr('Arrives · departs'), Calendar.clock(f.sta) + ' · ' + Calendar.clock(f.std));
    if (f.booked) h += row(tr('Passengers'), tr('{a} in · {d} out', { a: Math.round(f.paxArr || 0), d: Math.round(f.booked) }));
    if (f.stand) { const st = Stands.get(f.stand); if (st) h += row(tr('Stand'), st.code + (st.contact ? (st.bridge ? ' · ' + tr('jet bridge') : ' · ' + tr('contact')) : ' · ' + tr('remote'))); }
    return h;
  }
  function flight(f) {
    let h = flightRows(f, '');
    const k = game.day && game.day.tasks.find((x) => x.kind === 'stand' && x.target === f.id);
    if (k || Tray.draggable(f)) h += '<div class="acts"><button class="act main" data-act="chooseStand"><span>' + esc(tr('Choose a stand')) + '</span><small>' + esc(tr('or drag the plane onto one')) + '</small></button></div>';
    return h;
  }

  // a button of the card → true when it was one of these
  function click(a, b, f) {
    let r = null;
    if (a.startsWith('open:')) {
      const [, what, d] = a.split(':');
      r = Actions.setOpen(b.id, what, Terminal.open(b, what) + (+d));
    } else if (a.startsWith('buy:')) {
      r = Actions.buyDesk(b.id, a.slice(4));
      if (r.ok) Hud.banner(tr('Bought: {money}', { money: fmtMoney(r.cost) }));
    } else if (a.startsWith('buyn:')) {
      // Buy 10 / Buy all desks: one purchase, and the line says what was bought and why it stopped
      const [, what, c] = a.split(':');
      r = Actions.buyDesks(b.id, what, c === 'all' ? Infinity : +c);
      if (r.ok) Hud.banner(Lacks.bought(r, tr(DESKS.find((d) => d[0] === what)[1])));
    } else if (a.startsWith('bridges:')) {
      const c = a.slice(8);
      r = Actions.bridges(b.id, c === 'all' ? Infinity : +c);
      if (r.ok) Hud.banner(Lacks.bought(r, tr('Jet bridges')));
    } else if (a.startsWith('shop:')) {
      const i = +a.slice(5);
      picker = picker === i ? -1 : i;
      pickKind = 'all';
    } else if (a.startsWith('bkind:')) {
      pickKind = a.slice(6);
    } else if (a.startsWith('brand:')) {
      const [, i, id] = a.split(':');
      r = Actions.setShop(b.id, +i, id === '-' ? null : id);
      if (r.ok && id !== '-') Hud.banner(tr('{brand} opens here', { brand: Terminal.brandName(id) }));
      picker = -1;
    } else if (a.startsWith('charge:')) {
      r = Actions.setCharges(b.kind, a.slice(7));
    } else if (a === 'chooseStand' && f) {
      const k = game.day && game.day.tasks.find((x) => x.kind === 'stand' && x.target === f.id);
      if (k) Tray.tapTask(k.id); else Hud.banner(tr('Drag the plane onto a stand'));
    } else return false;
    if (r && !r.ok) { Hud.banner(Lacks.text(r) || r.reason); Sfx.error(); } else Sfx.click();
    return true;
  }
  function reset() { picker = -1; pickKind = 'all'; }

  return { terminal, stand, flight, click, reset, bulkRow };
})();
