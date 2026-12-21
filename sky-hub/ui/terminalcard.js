'use strict';

// Sky Hub — the inside of the cards (SPEC.md › Screens: "The terminal's card (inside: counters, lanes, booths, shops,
// capacity and the load at the peak)"): a terminal's best action now (Market.terminalBest, round 7 · Д+Е), its load at the
// busiest hour, its check-in counters, security lanes and passport booths — installed and open, − / + to close or open one
// (Actions.setOpen) and their buy buttons, Buy 1 first and the biggest step the money allows beside it (buyStep: Buy 1 + Buy all / Buy 10, Actions.buyDesks;
// also the jet bridges of its contact stands, Actions.bridges, and a card's vehicles, Actions.upgradeMany) with the need beside it — the
// queues now in minutes, its shop places with their brands' signs (BrandArt) and a picker of the brands that fit
// (Actions.setShop) and its kind's charges as a table (Actions.setCharges, feesTable; Money uses it too), both folded; a stand's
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

  // (round 7 · Д+Е, rule 1) the terminal's card from the top: the one best action now (Market.terminalBest), the load bars, the desks with one buy button
  // each (rule 13) and the need beside it, the jet bridges of its contact stands, then the shops and the charges folded; the bigger size, Move and
  // Demolish are ui/cards.js's (at the bottom: the locked size a grey line, Demolish behind ⋯)
  let lastBest = null;
  const folds = new Set();   // the folds of the card the player opened (the shops, the charges): kept while the game runs
  function fold(id, head, body) {
    const on = folds.has(id);
    return '<button class="cardFold' + (on ? ' on' : '') + '" data-act="fold:' + id + '" aria-expanded="' + on + '"><span>' + head + '</span><b>' + (on ? '▾' : '▸') + '</b></button>' + (on ? '<div class="cardFoldBody">' + body + '</div>' : '');
  }
  function terminal(b) {
    const T = terminalDef(b), working = Construction.working(b), day = !!game.day && game.phase === 'day';
    let h = '';
    lastBest = null;
    let L = null;
    // (round 7 · М) the load from its one home, sim/load.js: the Load map mode and Development's rows show the same figure
    if (working) { try { L = Load.terminal(b); } catch (e) { L = null; } }
    if (working && L) { lastBest = Market.terminalBest(b, L); h += bestHtml(b, lastBest, L); }
    if (!working) {
      return h + row(tr('Passengers an hour'), fmtNum(terminalCapacity(b)) + (b.build ? ' / ' + fmtNum(T.paxHour) : ''));
    }
    if (L) h += loadHtml(b, L);
    // the desks: installed and open, − / +, the queue now, and one buy button with the need beside it
    const max = Terminal.max(b), crowd = day ? Terminal.crowd(b) : null;
    h += '<div class="desks">';
    for (const [what, label, q] of DESKS) {
      if (!max[what] && what === 'booths') continue;
      if (what === 'booths' && !Terminal.hasPassport(b) && !Terminal.installed(b, 'booths') && !max.booths) continue;
      const inst = Terminal.installed(b, what), use = Terminal.usable(b, what), open = day ? Terminal.open(b, what) : 0;
      const wait = crowd ? Math.round(crowd.waits[q] || 0) : 0, people = crowd ? crowd[q] : 0;
      h += '<div class="desk"><div class="deskHead"><span>' + esc(tr(label)) + '</span><small>' +
        esc(tr('{i} of {m} installed', { i: inst, m: max[what] })) + '</small></div>';
      h += '<div class="deskRow"><button class="mini" data-act="open:' + what + ':-1"' + (day && open > 0 ? '' : ' disabled') + ' aria-label="' + esc(tr('Close one')) + '">−</button>' +
        '<b class="openN">' + esc(tr('{n} open', { n: open })) + (use < inst ? ' <small>(' + esc(tr('{n} usable', { n: use })) + ')</small>' : '') + '</b>' +
        '<button class="mini" data-act="open:' + what + ':1"' + (day && open < use ? '' : ' disabled') + ' aria-label="' + esc(tr('Open one')) + '">+</button>' +
        '<span class="q ' + (wait <= QUEUE_BADGE_OK ? 'ok' : wait <= QUEUE_BADGE_BAD ? 'mid' : 'bad') + '">' + (day ? esc(tr('queue {m} min · {n} people', { m: wait, n: people })) : '') + '</span></div>';
      if (inst < max[what]) h += buyStep((n) => Terminal.buyPlan(b, what, n), (n) => 'buyn:' + what + ':' + (n === Infinity ? 'all' : n), deskNeed(b, what, L));
      h += '</div>';
    }
    h += '</div>';
    if (!day) h += '<p class="fine">' + esc(tr('Desks open and close during the played day.')) + '</p>';
    // (playtest round 4 · D44) installed against open, and why an open desk is paid for
    h += '<p class="fine">' + esc(tr('Installed desks are built; only the open ones work, and each open hour is paid (the "Desks open" cost line in 🪙 Money). Open one before a queue forms.')) + '</p>';
    // (round 7 · Д+Е) the jet bridges: below the desks; (2026-12-20) for every contact stand, the E and F stands first (they open the long-haul flights)
    const next = Stands.list().filter((s) => s.term === b.id);
    if (next.length) h += row(tr('Contact stands'), tr('{n} · {m} with a jet bridge', { n: next.length, m: next.filter((s) => s.bridge).length }));
    // (round 8) how much of the edge its size opens to contact stands, and what the next size adds
    const E = Terminal.edgeInfo(b);
    h += row(tr('Apron at the terminal'), tr('{n} of {m} places open', { n: E.open, m: E.all }));
    if (E.next > E.open) h += '<p class="fine">' + esc(E.nextSize === 1 ? tr('At medium size: {n} of {m} open', { n: E.next, m: E.all }) : tr('At large size: all {m} open', { m: E.all })) + '</p>';
    // (2026-12-20) the bus gates: flights at remote stands that board by bus from a gate room, with no penalty for the remote stand
    const bg = Stands.busGates(b), bgNext = b.size < 2 ? TERMINALS[b.kind][b.size + 1].busGates || 0 : 0;
    if (bg || bgNext) h += row(tr('Bus gates'), bg ? tr('{n} at once: flights at remote stands board by bus with no penalty', { n: bg }) : tr('None yet: {n} at the next size', { n: bgNext }));
    if (next.length && b.kind !== 'lcc' && BUILDINGS.standC.upgrades.bridge.unlock <= game.rank) {     // (2026-12-21: a low-cost terminal has none)
      const lack = Stands.bridgePlan(b.id, Infinity).room, lackEF = next.filter((s) => !s.bridge && s.code !== 'C').length;
      // (2026-12-20, the owner: "buy all the jet bridges at once if the money is there, or show when it is not") "Buy all (N)" is always beside Buy 1 here
      if (lack) h += buyStep((n) => Stands.bridgePlan(b.id, n), (n) => 'bridges:' + (n === Infinity ? 'all' : n),
        { head: tr('Jet bridges'), all: true, need: lackEF ? tr('{n} E or F stand without a jet bridge: the long-haul airlines need one|{n} E or F stands without a jet bridge: the long-haul airlines need one', { n: lackEF })
          : tr('{n} contact stand without a jet bridge|{n} contact stands without a jet bridge', { n: lack }), cls: lackEF ? 'mid' : '' });
    }
    // the shops, folded: the head says what they bring
    Terminal.ensure(b);
    if (b.shops.length) {
      const sm = Terminal.shopsMoney(b);
      const head = esc(tr('Shops and cafés')) + ' · <small>' + esc(sm.filled ? '+' + tr('{money} a month', { money: fmtMoney(sm.rent + sm.spend) }) : tr('{n} of {m} places rented', { n: sm.filled, m: sm.places })) + '</small>';
      h += fold('shops', head, shopsHtml(b));
    }
    // the charges of its kind, folded: a table of the three levels (rule 9)
    const lv = game.charges[b.kind], lvName = { low: 'Low', normal: 'Normal', high: 'High' };
    h += fold('fees', esc(tr('Charges ({kind})', { kind: trIn('terminal', TERMINAL_KINDS[b.kind].name).toLowerCase() })) + ' · <small>' + esc(tr(lvName[lv])) + '</small>',
      feesTable(b.kind, (k) => 'data-act="charge:' + k + '"'));
    return h;
  }
  // the best action of terminalBest as the card's first block: the load line and one button (or a green line when nothing is short)
  function bestHtml(b, B, L) {
    if (!B || B.kind === 'none') return '';
    if (B.kind === 'ok') return '<p class="bestNow ok">✔ ' + esc(B.why) + '</p>';
    // (final pass) no airline flies from it, or another of its kind has room: the way is the airlines' offers, not another building
    if (B.kind === 'empty' || B.kind === 'room') {
      const other = B.noPassport && run.byId.get(B.term);
      return '<div class="bestNow ' + (B.kind === 'empty' ? 'mid' : L.state) + '"><p>' + esc(B.why) + '</p><button class="act main" data-act="' + (other ? 'card:' + other.id : 'screen:airlines') + '"><span>' +
        esc(other ? tr('Open: {name}', { name: bTitle(other) }) : tr('Airlines')) + ' ▸</span></button></div>';
    }
    const LBL = { counters: 'Check-in counters', lanes: 'Security lanes', booths: 'Passport booths' };
    let label = '', act = '', small = '', poor = false;
    if (B.kind === 'desks') { label = tr('{what}: buy {n} more', { what: tr(LBL[B.res]), n: B.n }); act = 'buyn:' + B.res + ':' + B.n; }
    else if (B.kind === 'bags') { label = tr('Build: {name}', { name: tr(BUILDINGS.bagHall.name) }); act = 'tool:bagHall'; }
    else if (B.kind === 'expand') { label = tr('Expand to {size}', { size: trIn('size', TERMINAL_SIZE_NAMES[b.size + 1]).toLowerCase() }) + ' · ' + tr('{n} nights', { n: TERMINALS[b.kind][b.size + 1].nights }); act = 'expand'; }
    else if (B.kind === 'refit') { label = tr('Refit: +{p} % capacity', { p: Math.round(REFIT_K * 100) }); act = 'up:refit'; }
    else {
      // (the tool opens even without the money — its panel says what is short — but the button is not the yellow one then, and says the price against the money)
      const t = toolOfBuilding(b), price = t ? BuildBar.toolPrice(t) : 0;
      label = tr('Build another: {name}', { name: t ? BuildBar.toolName(t) : tr('Terminal') }); act = t ? 'tool:' + t.id : '';
      poor = !!t && game.money < price;
      small = !t ? '' : poor ? esc(Lacks.text({ ok: false, reason: tr('Not enough money'), cost: price })) : fmtMoney(price);
    }
    if (B.kind !== 'another') small = B.ok ? fmtMoney(B.cost) : esc(Lacks.text(B.lack || { ok: false, reason: tr('Not enough money'), cost: B.cost }));
    const ok = B.kind === 'another' ? !!act : B.ok;
    return '<div class="bestNow ' + L.state + '"><p>' + esc(B.why) + '</p>' + (act ? '<button class="act' + (poor ? '' : ' main') + '" data-act="' + act + '"' + (ok ? '' : ' disabled') + '><span>' + esc(label) + '</span><small>' + small + '</small></button>' : '') + '</div>';
  }
  // the need beside a desk's buy button: "Enough: 72 % at the busy hour" / "Short by 4: 104 % at the busy hour" (the load row of its kind)
  function deskNeed(b, what, L) {
    const r = L && L.rows.find((x) => x.res === what);
    if (!r || !(r.need > 0)) return null;
    const p = Math.round(r.ratio * 100), RATE = { counters: DESK_RATE, lanes: LANE_RATE, booths: BOOTH_RATE };
    // (final pass: "Enough" beside a queue of 6 min with 3 of 5 lanes open) a queue now with closed desks: open one, not "enough"
    const W = { counters: 'checkin', lanes: 'security', booths: 'passport' }[what], wait = game.day && game.phase === 'day' ? Terminal.crowd(b).waits[W] || 0 : 0;
    if (r.state === 'ok' && wait >= DESK_OPEN_HINT_MIN && Terminal.open(b, what) < Terminal.usable(b, what)) return { need: tr('A queue now: open one more (+)'), cls: 'mid' };
    if (r.state === 'ok') return { need: tr('Enough: {p} % at the busy hour', { p }), cls: 'ok' };
    const n = Math.max(1, Math.ceil(r.need / (RATE[what] * 60 * ADVICE_LOAD_TARGET)) - Terminal.usable(b, what));
    return r.state === 'bad' ? { need: tr('Short by {n}: {p} % at the busy hour', { n, p }), cls: 'bad' } : { need: tr('Getting full: {p} % at the busy hour', { p }), cls: 'mid' };
  }

  // (round 7 · Д+Е, rule 13: "a repeated act is one button") wherever several of a thing can be bought — desks, jet bridges, a card's vehicles — one row of buy
  // buttons. Round 10: "Buy 1" is always there and always first (dim with what is short when not even one); beside it the biggest step the money allows, "Buy all (N)"
  // when it covers all that is left, else "Buy 10" when it covers ten. The need or the load beside them (o.need, o.cls) and an optional head (o.head: the thing's name,
  // on Buy 1). o.all (the jet bridges): "Buy all (N)" is shown whenever more than one is left, dim with what the whole costs against the money when it does not
  // reach (a "Buy 10" the money covers stays between them). `plan(n)` is the sim's plan for n more (n a number or Infinity: Terminal.buyPlan, Stands.bridgePlan, upgradePlan), `act(n)` the data-act of a button.
  // Used by this card and ui/cards.js (the vehicles). The advice recommends only what is short (sim/advice.js); Buy 1 is always there.
  function buyStep(plan, act, o) {
    o = o || {};
    const all = plan(Infinity);
    if (!all || !(all.room > 0) || (all.stop === 'no' && !all.reason)) return '';
    const hard = all.stop === 'build' || all.stop === 'no';
    const one = plan(1), ok = !hard && one.n >= 1;
    let big = 0, bp = null;
    if (ok && all.room > 1 && all.n >= all.room) { big = Infinity; bp = all; }
    else if (ok && all.room > BULK_STEP && plan(BULK_STEP).n >= BULK_STEP) { big = BULK_STEP; bp = plan(BULK_STEP); }
    // o.all: "Buy all" stays when the money does not reach it, dim, with the whole price against the money
    const allOff = o.all && !hard && all.room > 1 && big !== Infinity ? Lacks.money(all.cost + all.rest) : null;
    const why = hard ? Lacks.text({ ok: false, reason: all.reason, needs: all.needs }) : Lacks.text({ ok: false, reason: tr('Not enough money'), cost: one.unit || all.unit });
    const btn = (n, p, on, small) => '<button class="act bulk" data-act="' + act(n) + '"' + (on ? '' : ' disabled') + '><span>' + (n === 1 && o.head ? '<b>' + esc(o.head) + '</b> · ' : '') +
      esc(n === Infinity ? tr('Buy all ({n})', { n: all.room }) : tr('Buy {n}', { n })) + '</span><small>' + small + '</small></button>';
    return '<div class="buyStep">' + btn(1, one, ok, ok ? fmtMoney(one.cost) : esc(why)) + (big ? btn(big, bp, true, fmtMoney(bp.cost)) : '') +
      (allOff ? btn(Infinity, all, false, esc(allOff.text)) : '') +
      (o.need ? '<small class="need ' + (o.cls || '') + '">' + esc(o.need).replace(/ %/g, '&nbsp;%') + '</small>' : '') + '</div>';
  }

  // (round 6 · group 3: "I want to see how loaded the terminal is, to know what to build next") the load at the busiest hour: one bar for the terminal (its
  // tightest resource) and one for each — check-in, security, passport control, the hall, the baggage — with the passengers an hour against what each can
  // take, the tightest one marked (Market.terminalLoad). Round 7 · Д+Е: the one line of what to do is the card's first block (bestHtml), not repeated here
  function loadHtml(b, L) {
    const anyFlights = L.rows.some((r) => r.need > 0);
    const pc = (r) => Math.min(LOAD_PCT_MAX, Math.round(r.ratio * 100));   // (round 7 · М: the cap of the Load map mode, so the two figures agree)
    const bar = (r) => '<div class="loadBar"><i class="' + r.state + '" style="width:' + Math.min(100, pc(r)) + '%"></i></div>';
    // (the explanation of the bars is the heading's tooltip: the card's text is short)
    let h = '<h3 title="' + esc(tr('Passengers an hour at the busy hour against what the terminal can take, by today\'s flights (or this month\'s schedule). Amber from {a} %, red above {b} %: a queue forms there.', { a: Math.round(LOAD_MID * 100), b: Math.round(SHORT_SHARE * 100) })) + '">' + esc(tr('Load at the busy hour')) + '</h3>';
    if (!anyFlights) return h + '<p class="fine">' + esc(tr('No flights use this terminal yet: nothing to load it.')) + '</p>';
    h += '<div class="loadMain"><b class="' + L.state + '">' + esc(tr('{p} % full', { p: pc(L.worst) })) + '</b>' + bar(L.worst) + '<small>' + esc(tr('tightest: {what}', { what: L.worst.label.toLowerCase() })) + '</small></div>';
    h += '<div class="loadRows">' + L.rows.map((r) => '<div class="loadRow' + (r === L.worst && r.state !== 'ok' ? ' worst' : '') + '"><span>' + esc(r.label) + '</span>' + bar(r) +
      '<b class="' + r.state + '" title="' + esc(tr('{n} an hour at {h}:00, it takes {m}', { n: fmtNum(r.need), h: String(r.hour).padStart(2, '0'), m: fmtNum(r.cap) })) + '">' + pc(r) + ' %</b></div>').join('') + '</div>';
    return h;
  }

  // the shop places with their brands' signs and the picker of the brands that fit
  function shopsHtml(b) {
    let h = shopsSummary(b) + '<div class="shops">';
    b.shops.forEach((id, i) => {
      const br = id && BRANDS[id];
      const img = br && typeof BrandArt !== 'undefined' ? '<img alt="" src="' + BrandArt.url(br, 150, 34) + '" width="110" height="25">' : '<span class="toLet">' + esc(tr('To let')) + '</span>';
      h += '<button class="shop' + (picker === i ? ' on' : '') + '" data-act="shop:' + i + '">' + img + '<small>' + esc(tr(SIZE_NAMES[Terminal.placeSize(b, i)])) + '</small></button>';
      if (picker === i) h += brandPick(b, i, id);
    });
    return h + '</div>';
  }
  // (round 5 · J5) every brand with what it pays and earns (the best earners first), a chip for each kind in the list
  function brandPick(b, i, id) {
    const all = Terminal.brandsFor(b, i, true).filter((x) => x !== id), kinds = Object.keys(BRAND_KIND_NAMES).filter((k) => all.some((x) => BRANDS[x].kind === k));
    if (pickKind !== 'all' && kinds.indexOf(pickKind) < 0) pickKind = 'all';
    const list = all.filter((x) => pickKind === 'all' || BRANDS[x].kind === pickKind);
    let h = '<div class="brandPick">';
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
    if (id) h += '<button class="brand close" data-act="brand:' + i + ':-">' + esc(tr('Close the shop')) + '</button>';
    if (!list.length) h += '<p class="fine">' + esc(tr('No other brand fits this place')) + '</p>';
    return h + '</div>';
  }

  // (round 5 · group 2) what the shops of a terminal bring you a month: the tenants' rent and what their customers add to the takings
  function shopsSummary(b) {
    const s = Terminal.shopsMoney(b);
    if (!s.filled) return '<p class="fine">' + esc(tr('No tenant yet: a brand asks for a free place every night. A tenant pays you rent; you pay nothing for it.')) + '</p>';
    let h = row(tr('Shops and cafés bring you'), '<span class="ok">+' + esc(tr('{money} a month', { money: fmtMoney(s.rent + s.spend) })) + '</span>');
    h += row('· ' + tr('Rent paid by the tenants'), esc(fmtMoney(s.rent)));
    h += row('· ' + tr('Their customers add'), s.pax > 0 ? esc(fmtMoney(s.spend)) : '—');
    // (round 7 · A7: "Сдано 2 мест из 2") the count is a plural of its own, the rest of the sentence a text of its own
    h += '<p class="fine">' + esc(tr('{n} of {m} places rented', { n: s.filled, m: s.places }) + '. ' + (s.pax > 0 ? tr('The rent comes however many passengers there are; the rest needs passengers ({p} a day pass here). It costs you nothing: no fit-out, no wages, no upkeep.', { p: fmtNum(s.pax) })
      : tr('The rent comes however many passengers there are; the rest needs passengers. It costs you nothing: no fit-out, no wages, no upkeep.'))) + '</p>';
    return h;
  }
  // (round 7 · Д+Е, rule 9: "compare in a table, not in a sentence") what the charges of a kind do (sim/terminal.js chargeInfo): the three levels side by side — the
  // fees a month (the current level's sum, the others' difference), the demand and the airlines' mood against now, and the mood a new airline would start at —
  // the current level marked. `btn(level)` gives the attributes of a level's button (the card's data-act, Money's data-charge), or null for plain names
  function feesTable(kind, btn) {
    const c = Terminal.chargeInfo(kind), sg = (n) => (n > 0 ? '+' : n < 0 ? '−' : '±');
    const lvName = { low: 'Low', normal: 'Normal', high: 'High' };
    const cls = (n) => (n > 0 ? 'ok' : n < 0 ? 'bad' : '');
    let h = '<table class="feesTbl"><tr><th></th><th>' + esc(tr('money a month')) + '</th><th>' + esc(tr('demand')) + '</th><th>' + esc(tr('airlines\' mood')) + '</th><th>' + esc(tr('a new airline')) + '</th></tr>';
    for (const s of c.all) {
      const on = s.level === c.level, name = esc(tr(lvName[s.level]));
      const money = !c.flights ? '—' : on ? fmtMoney(c.fees[s.level]) : '<span class="' + cls(s.fees) + '">' + sg(s.fees) + fmtMoney(Math.abs(s.fees)) + '</span>';
      const dem = on ? '—' : '<span class="' + cls(s.demandPct) + '">' + sg(s.demandPct) + Math.abs(s.demandPct) + ' %</span>';
      const mood = on ? '—' : '<span class="' + cls(s.mood) + '">' + sg(s.mood) + Math.abs(s.mood) + '</span>', start = '<span class="' + (s.start < GROW_MOOD ? 'bad' : '') + '">' + s.start + '</span>';
      h += '<tr' + (on ? ' class="on"' : '') + '><td>' + (btn ? '<button class="btn toggle' + (on ? ' on' : '') + '" ' + btn(s.level) + '>' + name + '</button>' : '<b>' + name + '</b>') + '</td><td>' + money + '</td><td>' + dem + '</td><td>' + mood + '</td><td>' + start + '</td></tr>';
    }
    h += '</table>';
    h += '<p class="fine">' + esc(c.flights ? tr('Mood: under {g} the airlines stop growing (red), under {l} they cut flights. Shops, parking, rent and fuel do not follow the charges.', { g: GROW_MOOD, l: LEAVE_MOOD })
      : tr('No flights use these terminals yet: the fees are counted once airlines fly here. Under {g} in mood the airlines stop growing, under {l} they cut flights.', { g: GROW_MOOD, l: LEAVE_MOOD })) + '</p>';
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
    } else if (a.startsWith('fold:')) {
      const k = a.slice(5);
      if (folds.has(k)) folds.delete(k); else folds.add(k);
      Sfx.click();
      return true;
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

  return { terminal, stand, flight, click, reset, buyStep, feesTable, get best() { return lastBest; } };
})();
