'use strict';

// Sky Hub — the market (SPEC.md › Market, airlines, flights): how many people want to fly from here a day (by the site, the country's mix
// of domestic, international, low-cost and charter, the season and the years), raised or lowered by the airport's
// attractiveness (the Passengers and Airlines meters, the charges, a car park); the seats the airlines fly, the load
// factor their flights get from it and the demand left unserved (what makes airlines come and grow); whether the
// airport works at all; and the bottleneck line — what the peak hours lack ("Demand 2 400 a day · you serve 1 900 ·
// short of: C stands at 07–09, security at 06:30"), the main answer to "what do I build next". Used by
// sim/airlines.js, sim/schedule.js (the load factors), sim/month.js and the screens (the HUD's line, the Airlines and
// Development screens). Session 4: the hub (more passengers bring more destinations: × hubK()), the peaks (Christmas,
// a concert, a final: Events.peakK), a bus stop and the train (× TRANSIT_ATTRACT; transitShare() of the passengers come
// without a car), and room() takes the night's bottlenecks once for every airline (sim/airlines.js month).

const LOAD_AIM = 0.8;           // the load factor an airline is content with: the demand above it is unserved
const SHORT_SHARE = 0.92;       // a resource used above this share of what it has in an hour is short

const Market = {
  // × the demand from the meters, the charges and the roads
  // (round 5 · group 2: `charges` asks what it would be at other charge levels, { dom, intl, lcc }: the terminal card's "if raised / lowered")
  attract(charges) {
    const m = game.meters, ch = charges || game.charges;
    let k = (0.85 + 0.3 * m.passengers / 100) * (0.92 + 0.16 * m.airlines / 100);
    const kinds = Terminal.list().map((b) => b.kind);
    if (kinds.length) k *= kinds.reduce((s, kd) => s + CHARGE_ATTRACT[ch[kd]], 0) / kinds.length;
    if (!this.places()) k *= 0.92;
    for (const t of Object.keys(TRANSIT_ATTRACT)) if (game.buildings.some((b) => b.type === t && !b.build)) k *= TRANSIT_ATTRACT[t];
    return clamp(k, ATTRACT_RANGE[0], ATTRACT_RANGE[1]);
  },
  // departing passengers a day who want to fly: { total, seg: { dom, intl, lcc, charter } }
  demand(month) {
    if (month === undefined) month = game.month;
    const c = countryDef(), y = Calendar.of(month).year;
    const total = DEMAND_BASE * curSite().demand * Calendar.seasonDemand(month) * Math.pow(1 + DEMAND_GROWTH, y - 1) * this.attract() * diff().demand
      * this.hubK() * (typeof Events !== 'undefined' ? Events.peakK(month) : 1);
    // (session 4 · A2: × the site's mix — data/sites.js `mix` — scaled back to the same total)
    const mix = curSite().mix, K = ['dom', 'intl', 'lcc', 'charter'];
    const w = (k) => c.demand[k] * (mix && mix[k] !== undefined ? mix[k] : 1), sum = K.reduce((s, k) => s + c.demand[k], 0), wsum = K.reduce((s, k) => s + w(k), 0);
    const seg = {};
    for (const k of K) seg[k] = wsum > 0 ? total * w(k) * sum / wsum : 0;
    return { total, seg };
  },
  // × the demand from the passengers of the last 12 months (the network: destinations, transfers)
  hubK() { return 1 + HUB_K * Math.pow(Math.max(0, game.paxYear || 0) / MIO, HUB_EXP); },
  // the share of the departing passengers who come by bus or train (no car, no parking)
  transitShare() {
    let s = 0;
    for (const k of Object.keys(TRANSIT_SHARE)) if (game.buildings.some((b) => b.type === k && !b.build)) s += TRANSIT_SHARE[k];
    return Math.min(0.45, s);
  },
  // (round 8) the share of the departing passengers who drive and park: DRIVER_SHARE of their terminal's kind, weighted by the seats of the
  // flights the analysis looks at, less the bus and the train — the one figure of the car park's card, its payback and the Load mode (the
  // played day counts each passenger at its own terminal: sim/passengers.js)
  driverShare() {
    let w = 0, s = 0;
    for (const f of this.flights()) {
      const b = f.term && run.byId.get(f.term), n = (AIRCRAFT[f.type] && AIRCRAFT[f.type].seats) || 0;
      if (!b || DRIVER_SHARE[b.kind] === undefined || !n) continue;
      w += n; s += n * DRIVER_SHARE[b.kind];
    }
    return (w ? s / w : DRIVER_SHARE.dom) * (1 - this.transitShare());
  },
  // seats a day the airlines fly in a segment (this month, or `month`: round 4 · B3, the payback looks a year ahead)
  seats(seg, month) {
    let s = 0;
    for (const id of Airlines.flying()) if (Airlines.seg(id) === seg && AIRCRAFT[game.airlines[id].type]) s += Airlines.flightsToday(id, month) * AIRCRAFT[game.airlines[id].type].seats;
    return s;
  },
  load(seg) {
    const s = this.seats(seg);
    return s ? clamp(this.demand().seg[seg] / s, LOAD_MIN, LOAD_MAX) : LOAD_MAX;
  },
  // passengers a day of a segment no seat is flown for (at LOAD_AIM)
  unserved(seg) { return Math.max(0, this.demand().seg[seg] - this.seats(seg) * LOAD_AIM); },
  // car park places
  places() { return game.buildings.reduce((s, b) => s + (!b.build && PARKING_PLACES[b.type] ? PARKING_PLACES[b.type] : 0), 0); },

  // does the airport work? { ok, missing: ['terminal', 'stand', 'runway', 'tower', 'fire'] } — in the order the game asks for the parts
  // (round 5 · group 3: the terminal first, the apron with its stands beside it, then the runway and its taxiway, the tower, the fire station)
  works() {
    const missing = [];
    if (!Terminal.list().some((b) => !needsWarnings('terminal', b, b.dir, b).length)) missing.push('terminal');
    // (round 8) a stand closed only because its terminal is still built is there: the terminal is what is missing (it opens the stand)
    if (!Stands.list().length && !Stands.waiting().length) missing.push('stand');
    if (!Runways.list().length) missing.push('runway');
    if (!game.buildings.some((b) => (b.type === 'towerS' || b.type === 'towerL') && !b.build)) missing.push('tower');
    if (!fireCategory()) missing.push('fire');
    return { ok: !missing.length, missing };
  },

  // ── the bottlenecks of the peak hours ──
  // the flights the analysis looks at: today's, or the schedule this month would have
  flights() { return game.day && game.day.flights.length ? game.day.flights : Schedule.make(true); },
  // what is short: [{ res, term, hours: [h…], need, have, text }] — res runway, lights, standC/E/F, counters, lanes,
  // booths, terminal (its passengers an hour), bags
  bottlenecks() {
    const fl = this.flights().filter((f) => f.st !== 'diverted' && f.st !== 'cancelled');
    const H0 = Math.floor(DAY_START / 60), H1 = Math.ceil(DAY_END / 60), out = [];
    // the runway: movements an hour (moveHours)
    this.short(out, 'runway', null, this.moveHours(), () => Runways.capacity(), H0, H1);
    out.push(...this.queue());
    // (round 4b · I6) a runway no taxiway joins to a stand carries no flights and adds no capacity: named, not counted as a full runway
    for (const b of Runways.idle()) out.push({ res: 'noTaxi', term: null, hours: [], need: 0, have: 0, text: tr('{name} has no taxiway to a stand', { name: Runways.label(b) }) });
    if (Runways.list().length && !Runways.list().some((b) => Runways.lit(b))) {
      const [a, z] = Runways.daylight();
      if (a + DARK_MARGIN > DAY_START + 30 || z - DARK_MARGIN < DAY_END - 30) {
        const dark = [];
        for (let h = H0; h < H1; h++) if (h * 60 + 30 < a + DARK_MARGIN || h * 60 + 30 > z - DARK_MARGIN) dark.push(h);
        out.push({ res: 'lights', term: null, hours: dark, need: 0, have: 0 });
      }
    }
    // the stands by code: an aircraft needs a stand of its code or bigger (standHours, standCap)
    const on = this.standHours(fl);
    for (const c of STAND_CODES) this.short(out, 'stand' + c, null, on[c], () => this.standCap(c), H0, H1);
    // each terminal: check-in, security, passport control, its passengers an hour, the bags
    for (const b of Terminal.list()) {
      const { ci, sec, pp, all, bags } = this.termHours(b, fl);
      this.short(out, 'counters', b.id, ci, () => Terminal.usable(b, 'counters') * DESK_RATE * 60, H0, H1);
      this.short(out, 'lanes', b.id, sec, () => Terminal.usable(b, 'lanes') * LANE_RATE * 60, H0, H1);
      if (Terminal.hasPassport(b)) this.short(out, 'booths', b.id, pp, () => Terminal.usable(b, 'booths') * BOOTH_RATE * 60, H0, H1);
      this.short(out, 'terminal', b.id, all, () => terminalCapacity(b), H0, H1);
      this.short(out, 'bags', b.id, bags, () => Passengers.bagRate(b) * 60, H0, H1);
    }
    for (const s of out) s.text = this.shortText(s);
    return out;
  },
  // (round 7 · М: pulled out of bottlenecks() unchanged, so that the Load map mode (sim/load.js) shows the same numbers) the runway's movements by hour
  // of the day — of every flight planned (session 4: one cancelled or diverted for want of a slot still wanted the runway, so a full runway shows short
  // and the airlines stop growing onto it)
  moveHours() {
    const moves = new Array(24).fill(0);
    for (const f of this.flights()) { if (f.eta !== null) moves[Math.floor(f.eta / 60)]++; moves[Math.floor(f.std / 60)]++; }
    return moves;
  },
  // … the aircraft on the stands by hour, for each stand code: { C, E, F } (an aircraft needs a stand of its code or bigger, so a code E aircraft counts in C
  // and E); `fl` the flights neither diverted nor cancelled
  standHours(fl) {
    const hours = () => new Array(24).fill(0);
    const add = (arr, a, z, n) => { for (let t = a; t < z; t += 15) { const h = Math.floor(t / 60); if (h >= 0 && h < 24) arr[h] += n * 15 / 60; } };
    const on = { C: hours(), E: hours(), F: hours() };
    for (const f of fl) {
      if (f.eta === null || f.eta === undefined) continue;
      const code = AIRCRAFT[f.type].code;
      for (const c of STAND_CODES) if (STAND_CODES.indexOf(c) <= STAND_CODES.indexOf(code)) add(on[c], f.eta + TAXI_STD, f.std, 1);
    }
    return on;
  },
  // … the stands an aircraft of code `c` can use (its code or bigger)
  standCap(c) {
    const sc = Stands.counts();
    return STAND_CODES.slice(STAND_CODES.indexOf(c)).reduce((s, k) => s + sc[k], 0);
  },
  // (round 6 · group 3: pulled out of bottlenecks() unchanged, so that a terminal's card can show the same load) the passengers an hour at each of
  // a terminal's resources, by hour of the day, for the flights `fl`: { ci check-in, sec security, pp passport, all the hall, bags }
  termHours(b, fl) {
    const kind = b.kind, hours = () => new Array(24).fill(0);
    const add = (arr, a, z, n) => { for (let t = a; t < z; t += 15) { const h = Math.floor(t / 60); if (h >= 0 && h < 24) arr[h] += n * 15 / 60; } };
    const ci = hours(), sec = hours(), pp = hours(), all = hours(), bags = hours();
    for (const f of fl) {
      if (f.term !== b.id) continue;
      const [first, last] = PAX_ARRIVE[kind], span = first - last;
      add(ci, f.std - first, f.std - last, f.booked * CHECKIN_SHARE[kind] * 60 / span);
      add(sec, f.std - first + 10, f.std - last + 10, f.booked * 60 / span);
      add(all, f.std - first, f.std - last, f.booked * 60 / span);
      add(bags, f.std - first, f.std - last, f.booked * BAGS_PER_PAX[kind] * 60 / span);
      if (f.intl) add(pp, f.std - first + 15, f.std - last + 15, f.booked * 60 / span);
      if (f.eta !== null && f.eta !== undefined) {
        add(all, f.eta + 10, f.eta + 40, f.paxArr * 2);
        if (f.intl) add(pp, f.eta + 10, f.eta + 40, f.paxArr * 2);
      }
    }
    return { ci, sec, pp, all, bags };
  },
  // (round 6 · group 3: "I want to see how loaded the terminal is, to know what to build next") how full a terminal is at its busiest hour, resource by
  // resource, from the same flights and capacities as the bottleneck line: [{ res, label, need (passengers or bags an hour at the peak), cap, ratio,
  // hour (the peak), state 'ok' | 'mid' | 'bad' (LOAD_MID / SHORT_SHARE) }] in the order check-in, security, passport, hall, baggage, plus
  // { worst, ratio } the most loaded one; the load of the terminal is the worst of them
  terminalLoad(b) {
    const fl = this.flights().filter((f) => f.st !== 'diverted' && f.st !== 'cancelled'), H0 = Math.floor(DAY_START / 60), H1 = Math.ceil(DAY_END / 60);
    const hs = this.termHours(b, fl), rows = [];
    const row = (res, arr, cap, label) => {
      let peak = 0, hour = -1;
      for (let h = H0; h < H1; h++) if (arr[h] > peak) { peak = arr[h]; hour = h; }
      const ratio = cap > 0 ? peak / cap : (peak > 0.5 ? 9 : 0);
      rows.push({ res, label, need: Math.round(peak), cap: Math.round(cap), ratio, hour, state: ratio > SHORT_SHARE && peak > 0.5 ? 'bad' : ratio > LOAD_MID ? 'mid' : 'ok' });
    };
    row('counters', hs.ci, Terminal.usable(b, 'counters') * DESK_RATE * 60, tr('Check-in'));
    row('lanes', hs.sec, Terminal.usable(b, 'lanes') * LANE_RATE * 60, tr('Security'));
    if (Terminal.hasPassport(b)) row('booths', hs.pp, Terminal.usable(b, 'booths') * BOOTH_RATE * 60, tr('Passport control'));
    row('terminal', hs.all, terminalCapacity(b), tr('Hall'));
    row('bags', hs.bags, Passengers.bagRate(b) * 60, tr('Baggage'));
    let worst = rows[0];
    for (const r of rows) if (r.ratio > worst.ratio) worst = r;
    return { rows, worst, ratio: worst.ratio, state: worst.state };
  },
  // (final pass: "build another terminal of this kind" while one of the kind stood empty) how many airlines fly from a terminal (its own or the second half of a split one)
  airlinesAt(b) { return Object.keys(game.airlines).filter((id) => game.airlines[id].term === b.id || game.airlines[id].term2 === b.id).length; },
  // another working terminal of `kind` (not `except`) that has room — below LOAD_MID at its busiest hour —, the emptiest first: { b, pct, airlines } or null.
  // New airlines of the kind go to the one with the fewest airlines (Terminal.forAirline) and a growing one moves there (Airlines.move), so while it
  // stands no advice says "build another of this kind": the card, Development, the tool panel and the advice read it here
  terminalRoom(kind, except) {
    let best = null;
    for (const t of Terminal.list()) {
      if (t === except || t.kind !== kind || !Construction.working(t)) continue;
      let r = 0;
      try { r = this.terminalLoad(t).ratio; } catch (e) { continue; }
      if (r >= LOAD_MID) continue;
      // (a low-cost terminal without passport booths takes no foreign low-cost airline: it is "room" for a full one with booths only once it has some)
      const noPassport = !!except && Terminal.hasPassport(except) && !Terminal.hasPassport(t);
      if (!best || (best.noPassport && !noPassport) || (best.noPassport === noPassport && r < best.ratio)) best = { b: t, ratio: r, pct: Math.round(r * 100), airlines: this.airlinesAt(t), noPassport };
    }
    return best;
  },
  // the room of `kind` said in one line: "Small domestic terminal #2 stands empty: no airline flies from it, new ones of this kind go there first"
  roomText(room) {
    if (room.noPassport) return tr('{name} has no passport booths, so the foreign airlines cannot fly from it: buy booths on its card', { name: bTitle(room.b) });
    return room.airlines ? tr('{name} has room ({p} % at the busy hour): new airlines of this kind go there first', { name: bTitle(room.b), p: room.pct })
      : tr('{name} stands empty: no airline flies from it, new ones of this kind go there first', { name: bTitle(room.b) });
  },
  // what to build or upgrade for a terminal's load (the worst row of terminalLoad): one plain line — what is the tightest, and the way out that is open
  // now: more desks (their price), else the terminal's next size (its price, or why not yet), else its refit, else another terminal of its kind
  terminalAdvice(b, load) {
    const L = load || this.terminalLoad(b), w = L.worst;
    // (round 9 · 10: an empty low-cost terminal without booths read "Not full: 0 % … Nothing to add yet" while its card asked for booths) the card's reason first
    if (!L.rows.some((r) => r.need > 0)) { const B = this.terminalBest(b, L); if (B.why) return B.why; }
    if (!w || L.state === 'ok') return tr('Not full: {p} % at the busiest hour. Nothing to add yet.', { p: Math.round(L.ratio * 100) });
    const head = L.state === 'bad';
    const buy = (what) => { const c = Terminal.buyCheck(b, what); return c.ok || (c.reason === tr('Not enough money') && Terminal.installed(b, what) < Terminal.max(b)[what]) ? c : null; };
    let lead, way = null, own = false;
    if (w.res === 'counters' || w.res === 'lanes' || w.res === 'booths') {
      const c = buy(w.res), price = fmtMoney(Math.round(DESK_PRICE[w.res] * priceMul()));
      if (w.res === 'counters') lead = c ? (head ? tr('Check-in is too small at the busy hour: buy more counters, {price} each', { price }) : tr('Check-in is getting full: buy more counters, {price} each', { price })) : tr('Check-in is the tightest and every counter is bought');
      else if (w.res === 'lanes') lead = c ? (head ? tr('Security is too small at the busy hour: buy more lanes, {price} each', { price }) : tr('Security is getting full: buy more lanes, {price} each', { price })) : tr('Security is the tightest and every lane is bought');
      else lead = c ? (head ? tr('Passport control is too small at the busy hour: buy more booths, {price} each', { price }) : tr('Passport control is getting full: buy more booths, {price} each', { price })) : tr('Passport control is the tightest and every booth is bought');
      if (c) return lead;
    } else if (w.res === 'bags') {
      const hall = fmtMoney(Math.round(BUILDINGS.bagHall.price * priceMul())), sys = fmtMoney(Math.round(BUILDINGS.bagSystem.price * priceMul()));
      return (head ? tr('Baggage is too slow at the busy hour', {}) : tr('Baggage is getting full', {})) + ': ' + tr('build a baggage hall ({hall}) or a sorting system ({sys})', { hall, sys });
    } else lead = head ? tr('The hall is too small at the busy hour') : tr('The hall is getting full');
    // the way out when the desks are all bought (or it is the hall): the next size, a refit, another terminal of its kind — the ones open now (round 7 · Д+Е:
    // a size the rank does not open yet is not the way out; the card says it at its bottom)
    const open = (c) => c.ok || (c.needs || [c.reason]).every((r) => Lacks.isMoney(r));
    const ex = b.size < 2 && !b.build ? expandCheck(b) : null, rf = b.size >= 1 && !b.build ? upgradeCheck(b, 'refit') : null;
    if (ex && open(ex)) way = tr('expand it to {size} ({price})', { size: trIn('size', TERMINAL_SIZE_NAMES[b.size + 1]).toLowerCase(), price: fmtMoney(Math.round(ex.cost)) });
    else if (rf && rf.level < REFIT_MAX && open(rf)) way = tr('refit it for +{p} % capacity ({price})', { p: Math.round(REFIT_K * 100), price: fmtMoney(Math.round(rf.cost)) });
    else {
      // (final pass) a terminal of its kind with room comes before "build another": accept the offers, the new airlines go there
      const room = this.terminalRoom(b.kind, b);
      way = room ? this.roomText(room) + (room.noPassport ? '' : ' — ' + tr('accept their offers in Airlines')) : tr('build another terminal of its kind');
      own = !!room;   // the room line names the other terminal: a sentence of its own ("…every booth is bought. Small low-cost terminal has no…")
    }
    return lead + (own ? '. ' : ': ') + way;
  },
  // (round 7 · Д+Е, rule 1: "the decision first") the one best thing to do for a terminal now, from its load at the busiest hour — the action its card shows
  // under the title, the same way out as terminalAdvice (whose line is `why`) and the advice's count of desks: → { kind: 'none' (no flights) | 'ok' (not full) |
  // 'desks' (res, n: as many as bring the busiest hour down to ADVICE_LOAD_TARGET, or what the money covers) | 'bags' (a baggage hall) | 'expand' | 'refit' |
  // 'another' (a second terminal of its kind) | (final pass) 'room' (term: another of its kind with room — the offers go there) | 'empty' (no airline flies from it),
  // cost, ok (it can be done now), lack (the check to say what is short), why }
  terminalBest(b, load) {
    let L;
    try { L = load || this.terminalLoad(b); } catch (e) { return { kind: 'none', why: '' }; }
    if (!L.rows.some((r) => r.need > 0)) {
      // (final pass) a working airport's terminal no airline flies from: say so, and where the airlines come from
      if (game.stats && game.stats.firstFlight && !this.airlinesAt(b) && Construction.working(b)) {
        // a low-cost terminal with no passport booths: the foreign low-cost airlines cannot come — its best action is the booths
        if (b.kind === 'lcc' && !Terminal.hasPassport(b)) {
          const p = Terminal.buyPlan(b, 'booths', LCC_FIRST_BOOTHS);
          if (p.room > 0 && p.stop !== 'build') {
            const n = p.n >= 1 ? p.n : Math.min(LCC_FIRST_BOOTHS, p.room);
            return { kind: 'desks', res: 'booths', n, cost: n * p.unit, ok: p.n >= 1, lack: { ok: false, reason: tr('Not enough money'), cost: n * p.unit }, why: tr('No airline flies from here: the foreign low-cost airlines need passport booths') };
          }
        }
        return { kind: 'empty', why: tr('No airline flies from here yet: new airlines of this kind come here first — accept their offers in Airlines') };
      }
      return { kind: 'none', why: '' };
    }
    const w = L.worst, why = this.terminalAdvice(b, L);
    if (L.state === 'ok') return { kind: 'ok', why };
    const moneyOnly = (c) => c.ok || (c.needs || [c.reason]).every((r) => Lacks.isMoney(r));
    const RATE = { counters: DESK_RATE, lanes: LANE_RATE, booths: BOOTH_RATE };
    if (RATE[w.res]) {
      const want = Math.max(1, Math.ceil(w.need / (RATE[w.res] * 60 * ADVICE_LOAD_TARGET)) - Terminal.usable(b, w.res)), p = Terminal.buyPlan(b, w.res, want);
      if (p.room > 0 && p.stop !== 'build') {
        const n = p.n >= 1 ? p.n : Math.min(want, p.room);
        return { kind: 'desks', res: w.res, n, cost: n * p.unit, ok: p.n >= 1, lack: { ok: false, reason: tr('Not enough money'), cost: n * p.unit }, why };
      }
    }
    if (w.res === 'bags') return { kind: 'bags', cost: Math.round(BUILDINGS.bagHall.price * priceMul()), ok: game.money >= BUILDINGS.bagHall.price * priceMul(), why };
    if (b.size < 2 && !b.build) {
      const c = expandCheck(b);
      if (moneyOnly(c)) return { kind: 'expand', cost: Math.round(c.cost), ok: c.ok, lack: c, why };
    }
    if (b.size >= 1 && !b.build) {
      const c = upgradeCheck(b, 'refit');
      if (c.level < REFIT_MAX && moneyOnly(c)) return { kind: 'refit', cost: Math.round(c.cost), ok: c.ok, lack: c, why };
    }
    const room = this.terminalRoom(b.kind, b);
    return room ? { kind: 'room', term: room.b.id, noPassport: room.noPassport, why } : { kind: 'another', why };
  },
  // (playtest A4) what the played day itself shows and the closed-form capacity above cannot: aircraft queued at a runway's holding point,
  // aircraft that have landed and wait on the taxiway (no free stand, or no way to it), and the average delay of the day's departures
  // (a runway across hills, a slow turn-off, a taxiway that joins nothing). Counted only once the departures average more than
  // DELAY_SHORT_MIN late or QUEUE_SHORT_N aircraft wait for one thing; it only says so — nothing else reads these lines.
  // → [{ res: 'queue' | 'delay' | 'taxiHold', term: null, hours: [], need, have, text }]
  queue() {
    const d = game.day, out = [];
    if (!d || !d.st || !d.flights) return out;
    const delay = d.st.offBlock >= DELAY_INFO_FLIGHTS ? Math.round(d.st.delaySum / d.st.offBlock) : 0;
    const wait = {};
    let held = 0, heldMin = 0;
    for (const f of d.flights) {
      if (f.st === 'holdShort' && f.rw) wait[f.rw] = (wait[f.rw] || 0) + 1;
      else if (f.st === 'hold' && game.clock - f.holdFrom > HOLD_SHORT_MIN) { held++; heldMin += game.clock - f.holdFrom; }
    }
    let rw = null, waiting = 0;
    for (const id of Object.keys(wait)) if (wait[id] > waiting) { waiting = wait[id]; rw = run.byId.get(+id) || null; }
    if (rw && waiting >= 2 && (delay > DELAY_SHORT_MIN || waiting >= QUEUE_SHORT_N)) {
      out.push({ res: 'queue', term: null, hours: [], need: delay, have: DELAY_SHORT_MIN, text: tr('{name}: {n} waiting, average delay {m} min', { name: bName(rw) + ' ' + (rw.axis === 'x' ? '14/32' : '05/23'), n: waiting, m: delay }) });
    } else if (delay > DELAY_SHORT_MIN) {
      out.push({ res: 'delay', term: null, hours: [], need: delay, have: DELAY_SHORT_MIN, text: tr('delays: average {m} min', { m: delay }) });
    }
    if (held >= QUEUE_SHORT_N) {
      out.push({ res: 'taxiHold', term: null, hours: [], need: held, have: 0, text: tr('{n} aircraft wait on the taxiway, {m} min on average', { n: held, m: Math.round(heldMin / held) }) });
    }
    return out;
  },
  short(out, res, term, need, have, H0, H1) {
    const cap = have(), hrs = [];
    let peak = 0;
    for (let h = H0; h < H1; h++) if (need[h] > cap * SHORT_SHARE && need[h] > 0.5) { hrs.push(h); peak = Math.max(peak, need[h]); }
    if (hrs.length) out.push({ res, term, hours: hrs, need: Math.round(peak), have: Math.round(cap) });
  },
  // "07–09" for a run of hours, "06:30" for one, runs joined by commas: "05–07, 19–00"
  hoursText(h) {
    const pad = (n) => String(n % 24).padStart(2, '0'), runs = [];
    for (const x of h) { const r = runs[runs.length - 1]; if (r && x === r[1] + 1) r[1] = x; else runs.push([x, x]); }
    return runs.map(([a, z]) => (a === z ? pad(a) + ':30' : pad(a) + '–' + pad(z + 1))).join(', ');
  },
  shortText(s) {
    if (s.text) return s.text;
    const at = this.hoursText(s.hours);
    const name = { runway: tr('the runway'), lights: tr('runway lights'), standC: tr('C stands'), standE: tr('E stands'), standF: tr('F stands'),
      counters: tr('check-in'), lanes: tr('security'), booths: tr('passport control'), terminal: tr('terminal space'), bags: tr('baggage') }[s.res];
    return s.res === 'lights' ? tr('runway lights (dark at {at})', { at }) : tr('{what} at {at}', { what: name, at });
  },
  // the whole picture: { demand, served, seg: { dom: { demand, seats } … }, short, line }
  summary() {
    const d = this.demand(), fl = this.flights();
    const served = fl.filter((f) => f.st !== 'diverted' && f.st !== 'cancelled').reduce((s, f) => s + (f.booked || 0), 0);
    const seg = {};
    for (const k of Object.keys(d.seg)) seg[k] = { demand: Math.round(d.seg[k]), seats: this.seats(k) };
    const short = this.bottlenecks();
    return { demand: Math.round(d.total), served, seg, short, attract: this.attract(), line: this.line(d.total, served, short) };
  },
  // (round 7 · Д+Е, rules 6 and 9: the bottlenecks have one home, Development's block) the bottlenecks as rows, each with its way out: → { head ("Served 23 100 of
  // 50 800 a day"), rows: [{ label (a terminal, or '' for the runway and the stands), text ("passport 10:30–19:30"), way ("more booths"), pct, state (its load,
  // Load.of — none for the lights, a taxiway or the day's queues) }], wait: [a line for
  // each kind of passengers no seat is flown for: "domestic: 16 500 passengers a day wait for flights, not for room" when its halls are not full, or "… no terminal of
  // their kind"], none: the line when nothing is short, count }
  blocks() {
    const s = this.summary(), short = s.short;
    const head = tr('Served {s} of {d} a day', { s: fmtCount(s.served), d: fmtCount(s.demand) });
    const PLAIN = { runway: tr('another runway'), standC: tr('more stands'), standE: tr('more E or F stands'), standF: tr('more F stands'), lights: tr('the lights, on the runway card'), noTaxi: tr('a taxiway to the apron') };
    const DESK = { counters: tr('more counters'), lanes: tr('more lanes'), booths: tr('more booths'), bags: tr('a baggage hall') };
    const HALL = { expand: tr('expand it'), refit: tr('a refit'), another: tr('a second terminal of its kind'), room: tr('airlines to the emptier one of its kind') };
    const rows = [];
    // (round 7 · М) each row with its load at the busiest hour from sim/load.js — the Load map mode's figure and the terminal card's, one home
    const pct = (L) => (L ? { pct: L.pct, state: L.state } : {});
    const fl = this.flights().filter((f) => f.st !== 'diverted' && f.st !== 'cancelled');
    const plainLoad = (res) => { try { return res === 'runway' ? Load.runway() : /^stand[CEF]$/.test(res) ? Load.stands(res.slice(5), fl) : null; } catch (e) { return null; } };
    // (final pass) a runway's queue with no delay ("4 waiting, average delay 0 min") has nothing to do: not a row
    for (const x of short.filter((x) => !x.term && !(x.res === 'queue' && !(x.need > 0)))) rows.push(Object.assign({ label: '', text: x.text, way: PLAIN[x.res] || '' }, pct(plainLoad(x.res))));
    const ids = [];
    for (const x of short) if (x.term && ids.indexOf(x.term) < 0) ids.push(x.term);
    for (const id of ids) {
      const b = run.byId.get(id), mine = short.filter((x) => x.term === id), ways = [];
      // (final pass: "→ more booths" with every booth bought) a desk kind with none left to buy, and the hall, take the terminal's way out (terminalBest)
      let best = null;
      const hallWay = () => { if (!best) best = this.terminalBest(b); return best.kind === 'room' && best.noPassport ? tr('passport booths at the emptier one of its kind') : HALL[best.kind] || HALL.another; };
      for (const x of mine) {
        let w = DESK[x.res];
        if (b && (x.res === 'terminal' || (x.res !== 'bags' && DESK[x.res] && Terminal.installed(b, x.res) >= Terminal.max(b)[x.res]))) w = hallWay();
        if (w && ways.indexOf(w) < 0) ways.push(w);
      }
      rows.push(Object.assign({ label: b ? this.termLabel(b) : tr('Terminal'), text: mine.map((x) => this.resWord(x.res) + ' ' + this.hoursText(x.hours)).join(', '), way: ways.join(' / '), term: id }, pct(b ? Load.of(b) : null)));
    }
    // the passengers no seat is flown for: for want of flights (their halls are not full) or of a terminal of their kind
    const KIND = { dom: 'dom', intl: 'intl', charter: 'intl', lcc: 'lcc' }, wait = [];
    for (const u of this.unservedList()) {
      const k = KIND[u.seg], have = Terminal.list().filter((b) => b.kind === k);
      const full = short.some((x) => x.term && have.some((b) => b.id === x.term));   // (a short terminal of the kind: the airlines wait for room there)
      if (full) continue;
      const n = fmtCount(u.n >= 1000 ? Math.round(u.n / 100) * 100 : u.n);
      wait.push(have.length ? tr('{kind}: {n} passengers a day wait for flights, not for room', { n, kind: u.name }) : tr('{kind}: {n} passengers a day, no terminal of their kind', { n, kind: u.name }));
    }
    let none = '';
    if (!short.length) none = s.demand > 0 && s.served < s.demand * FEW_FLIGHTS_SHARE ? tr('not enough airlines or flights: accept offers or build stands') : tr('nothing is short');
    return { head, rows, wait, none, count: rows.length };
  },
  line(demand, served, short) {
    const head = tr('Demand {d} a day · you serve {s}', { d: fmtNum(Math.round(demand / 100) * 100), s: fmtNum(Math.round(served / 100) * 100) });
    if (!short.length) {
      // nothing physical is short but the flights carry far less than the demand: the airlines are the limit
      if (demand > 0 && served < demand * FEW_FLIGHTS_SHARE) return head + ' · ' + tr('not enough airlines or flights: accept offers or build stands');
      return head + ' · ' + tr('nothing is short');
    }
    // (round 6 · group 1) a hall that is too small says what to do about it
    const hall = short.some((s) => s.term && s.res === 'terminal') ? ' · ' + tr('a hall is too small at its busy hours: expand that terminal or build another of its kind') : '';
    return head + ' · ' + tr('short of: {list}', { list: this.shortList(short) }) + hall;
  },
  // (playtest round 4 · D21) the short resources by terminal, the same resource once with its hours joined: "Small international terminal:
  // passport 06–09; Large domestic terminal: hall capacity 05–21" — the runway and the stands (no terminal) first; at most SHORT_LINE_MAX
  // groups, then "+N more". (Round 6 · group 1: the terminal is named in full, as on its card — "Dom S" and "space" were not understood.)
  // (round 7 · Д+Е) with its number when two of a kind and size stand: bTitle (sim/state.js), the one helper of every mention
  termLabel(b) {
    return TERMINALS[b.kind] && TERMINALS[b.kind][b.size] ? bTitle(b) : tr('Terminal');
  },
  // the resource of a terminal in a word ("hall capacity", "passport")
  resWord(res) {
    return { counters: tr('check-in'), lanes: tr('security'), booths: tr('passport'), terminal: tr('hall capacity'), bags: tr('baggage') }[res] || '';
  },
  // → [{ label, text }]: a group is the runway and the stands together, or one terminal with its resources
  shortGroups(short) {
    const groups = [], plain = short.filter((s) => !s.term);
    if (plain.length) groups.push({ label: '', text: plain.map((s) => s.text).join(', ') });
    const byTerm = {}, ids = [];
    for (const s of short) if (s.term) { if (!byTerm[s.term]) { byTerm[s.term] = []; ids.push(s.term); } byTerm[s.term].push(s); }
    ids.forEach((id) => {
      const b = run.byId.get(id), label = b ? this.termLabel(b) : tr('Terminal');
      groups.push({ label, text: byTerm[id].map((s) => this.resWord(s.res) + ' ' + this.hoursText(s.hours)).join(', ') });
    });
    return groups;
  },
  shortList(short) {
    const g = this.shortGroups(short), shown = g.slice(0, SHORT_LINE_MAX);
    let s = shown.map((x) => (x.label ? x.label + ': ' : '') + x.text).join('; ');
    if (g.length > shown.length) s += '; ' + tr('+{n} more', { n: g.length - shown.length });
    return s;
  },
  // one short item as a chip: "Intl M: passport 06–09"
  shortLabel(s) {
    if (!s.term) return s.text;
    const b = run.byId.get(s.term);
    return (b ? this.termLabel(b) : tr('Terminal')) + ': ' + this.resWord(s.res) + ' ' + this.hoursText(s.hours);
  },
  // (playtest round 4 · D20) the passengers a day no seat is flown for, by market segment: [{ seg, n, name }] the biggest first, those of
  // at least SEG_UNSERVED_MIN only
  unservedList() {
    const names = { dom: tr('domestic'), intl: tr('international'), lcc: tr('low-cost'), charter: tr('charter') };
    return ['dom', 'intl', 'lcc', 'charter'].map((seg) => ({ seg, n: this.unserved(seg), name: names[seg] })).filter((x) => x.n >= SEG_UNSERVED_MIN).sort((a, b) => b.n - a.n);
  },
  // "Not served a day: domestic 7 900 · international 3 000 · low-cost 2 000" ('' when every segment is served)
  unservedLine() {
    const l = this.unservedList();
    return l.length ? tr('Not served a day: {list}', { list: l.map((x) => x.name + ' ' + fmtNum(Math.round(x.n / 100) * 100)).join(' · ') }) : '';
  },
  // by terminal kind (charters fly from the international terminals too): { dom, intl, lcc } passengers a day not served
  unservedByKind() {
    return { dom: this.unserved('dom'), intl: this.unserved('intl') + this.unserved('charter'), lcc: this.unserved('lcc') };
  },
  // is there room for one more flight a day of an airline: nothing short for its stands, its terminal or the runway
  // (`short`: the bottlenecks already counted)
  room(id, short) {
    const al = game.airlines[id];
    if (!al || !AIRCRAFT[al.type]) return false;
    const code = AIRCRAFT[al.type].code;
    return !(short || this.bottlenecks()).some((s) => s.res === 'runway' || s.res === 'stand' + code || (s.term && (s.term === al.term || s.term === al.term2)));
  }
};
