'use strict';

// Sky Hub — the bot-director's decisions (session 4 · track A): what a sensible player builds, hires and answers, month by
// month, from the minimal airport (tools/minimal-airport.js) to rank 6. A plain script with one global, Policy, loaded
// into the game's context by tools/bot.js after tools/sim-files.js; it changes the game only through Actions (as a
// player would) and counts its build actions (each costs the player ≈ BUILD_SECONDS of real time: tools/bot.js).
//
// The layout grows in the start plot's frame (game.plot.frame, like tools/minimal-airport.js): a along the plot, b across
// it from the runway's side (the runway at b = 2, its strip b = 0..4) to the highway (b = ph):
//   b = 4        a parallel taxiway, with links to the runway at b = 3
//   b = 5..7     the terminals' apron reserves (RES_ROWS): their stands where each size lets them stand (Terminal.standFits) — the
//                row next to the building at small and medium, the gates at large; in front of the other buildings remote stands at b = 6
//   b = 7..      the other buildings of the row (b = 8.. the terminals), along a, their airside towards the runway, each with a road to the highway
//   b = 0, −1..−2  the far side: a parallel taxiway at b = 0 and the remote stands (C at b = −1, E / F at b = −2..−1)
//   b = −6       a second runway (rank 4), linked to the far side by taxiways at the link columns
// Land is bought where a plan needs it; a plan is tried dry first (Policy.dry: all land owned, money enough), so a spot
// that fails costs nothing. When nothing fits, the want is kept in Policy.stuck (the balance report shows it).
//
// Profiles: sensible; donothing (the minimal airport, then nothing: no offers, no tasks — tools/bot.js); nohire (never a
// team or a system); onlylcc / onlydom / onlyintl (new terminals of that kind only; offers only from airlines that use
// it, once it exists); greedy (round 8: sensible, but accepts every offer it can take, room or not — a child's game:
// the stands and the terminals fill past what they take).

const LCC_SHARE_MIN = 0.3;   // (round 3 · BAL) … and the low-cost demand left must be at least this share of the international + charter demand left
const LCC_WAIT_MONTHS = 2;   // (round 3 · BAL) months a terminal waits for money before the director takes the cheap low-cost one

const STALL_MONTHS = 6, STALL_GROWTH = 0.05, STALL_UNSERVED = 0.25;   // (round 3 · BAL) a stalled airport: under 5 % more passengers a year in 6 months

const Policy = {
  prof: 'sensible', acts: 0, minor: 0, taps: 0, log: [], stuck: {}, F: null, mid: 0, ph: 13, maxActs: 8,
  useExpress: true,   // (round 6 · group 8) the express repair during the day (express())
  init(profile) {
    this.prof = profile || 'sensible';
    const P = game.plot;
    this.F = P.frame; this.mid = Math.floor((P.pw - 42) / 2) + 21; this.ph = P.ph;
    this.face = SIDE_STEP.findIndex(([dx, dy]) => dx === -this.F.bx && dy === -this.F.by);
    this.links = [this.mid, this.mid - 14, this.mid + 14];
  },
  // ── the frame ──
  T(a, b) { const F = this.F; return [F.ox + a * F.ax + b * F.bx, F.oy + a * F.ay + b * F.by]; },
  pt(a, b) { const t = this.T(a, b); return { x: t[0], y: t[1] }; },
  span(a0, b0, a1, b1) { const p = this.T(a0, b0), q = this.T(a1, b1); return { x0: p[0], y0: p[1], x1: q[0], y1: q[1] }; },
  corner(a0, a1, b0, b1) { const p = this.T(a0, b0), q = this.T(a1, b1); return { x: Math.min(p[0], q[0]), y: Math.min(p[1], q[1]) }; },
  at(a, b) { const t = this.T(a, b); return inMap(t[0], t[1]) ? idx(t[0], t[1]) : -1; },
  free(a, b, layers) {
    const i = this.at(a, b);
    if (i < 0 || run.occ[i]) return false;
    const t = game.terrain[i], l = game.layer[i];
    if (t === T_TOWN || t === T_MOUNTAIN || t === T_HILL || l === L_HIGHWAY) return false;
    return l === L_NONE || (layers || []).indexOf(l) >= 0;
  },
  // ── acting ──
  // (minor: a drag that comes with a placement — the paving, the land under it: tools/bot.js BUILD_MINOR, and not
  // counted against maxActs; a tap — a button on a card or a screen, no place to choose: BUILD_TAP, counted)
  TAPS: /^(loan|desk|drills|houses|ploughs|lights|ils|bridge|refit|campaign|programme|service|backup|express|reclaim|fire trucks|fuel truck|team|system|expand|resurface|lengthen)/,
  note(what, r, minor) {
    if (minor) this.minor++; else { this.acts++; if (this.TAPS.test(what)) this.taps++; }
    this.log.push({ m: game.month, what, ok: !!(r && r.ok), why: r && !r.ok ? r.reason : undefined });
    if (this.log.length > 400) this.log.shift();
    return r;
  },
  // a want that waits for money makes the director save: no systems or extras until it is paid for
  want(what, why) { const o = this.stuck[what]; this.stuck[what] = { m: game.month, why: why || '', since: o && o.why === (why || '') && o.m >= game.month - 2 ? (o.since === undefined ? o.m : o.since) : game.month }; if (why === 'money' && /terminal|expand|runway/.test(what)) this.saving = true; return false; },
  got(what) { delete this.stuck[what]; return true; },
  reserve() { return Math.max(10 * MIO * countryDef().price, Finance.monthly().total * 1.2); },
  // can it pay `cost` now (with a loan for the growth when `loan`)
  afford(cost, loan) {
    if (game.money - cost >= this.reserve()) return true;
    if (!loan || this.prof === 'donothing') return false;
    const need = cost + this.reserve() - game.money;
    if (Loans.room() >= need) { this.note('loan', Loans.take(Math.ceil(need / MIO) * MIO)); return game.money - cost >= this.reserve() * 0.5; }
    return false;
  },
  // a check with every tile owned and money enough (nothing changes)
  dry(fn) {
    const own = game.owned, money = game.money;
    game.owned = new Uint8Array(own.length).fill(1); game.money = 1e15;
    try { return fn(); } finally { game.owned = own; game.money = money; }
  },
  // the tiles a check needs owned: its own, for a runway its strip, for a terminal its apron reserve
  need(c) { return (c.tiles || []).concat(c.zones ? (c.zones.tiles || []).concat(c.zones.strip || []) : []).concat(c.res || []); },
  landCost(tiles) { let c = 0; for (const [x, y] of tiles) if (inMap(x, y) && !game.owned[idx(x, y)]) c += landPrice(x, y); return c; },
  buy(tiles) {
    const rows = {};
    for (const [x, y] of tiles) if (inMap(x, y) && !game.owned[idx(x, y)]) (rows[y] = rows[y] || []).push(x);
    let any = false;
    for (const y of Object.keys(rows)) {
      const xs = rows[y].sort((a, b) => a - b);
      let s = xs[0];
      for (let k = 1; k <= xs.length; k++) {
        if (k === xs.length || xs[k] !== xs[k - 1] + 1) { Actions.tiles('buyLand', s, +y, xs[k - 1], +y); any = true; if (k < xs.length) s = xs[k]; }
      }
    }
    if (any) this.minor++;
  },
  // a line or a rectangle of a drag tool in the frame (its land bought first)
  lay(tool, a0, b0, a1, b1) {
    const r = this.span(a0, b0, a1, b1);
    const tiles = tool === 'apron' ? rectTiles(r.x0, r.y0, r.x1, r.y1) : lineTiles(r.x0, r.y0, r.x1, r.y1);
    const todo = tiles.filter(([x, y]) => inMap(x, y) && game.layer[idx(x, y)] !== { taxiway: L_TAXIWAY, apron: L_APRON, road: L_ROAD }[tool]);
    if (!todo.length) return { ok: true };
    this.buy(todo);
    return this.note(tool, Actions.tiles(tool, r.x0, r.y0, r.x1, r.y1), true);
  },
  // a building: dry check, land, place → the result
  put(tool, o, what) {
    const c = this.dry(() => placeCheck(tool, o));
    if (!c.ok) return c;
    const land = this.landCost(this.need(c));
    if (!this.afford(c.cost + land, true)) return { ok: false, reason: 'money' };
    this.buy(this.need(c));
    return this.note(what || tool, Actions.place(tool, o));
  },

  // ── the dawn: what to do this month ──
  dawn() {
    if (this.prof === 'donothing' || game.over) return;
    const acts0 = this.acts;
    this.saving = false;
    this.people();
    this.money();
    this.stall();
    // the bottlenecks first: a terminal or a runway that waits for money makes the director save (this.saving) and
    // skip what can wait — the needs of airlines not here yet, the winter's depot, systems, extras
    const steps = [() => this.lights(), () => this.services(), () => this.short(), () => this.earlyRunway(), () => this.longer(), () => this.parallel(), () => this.fuel(), () => this.needs(), () => this.winter(),
      () => this.extras(), () => this.meters(), () => this.grand()];
    for (const s of steps) { if (this.acts - acts0 >= this.maxActs) break; s(); }
  },
  people() {
    for (const t of game.people.talks.slice()) People.answer(t.dept, t.demand);
    for (const id of Object.keys(game.people.cands)) if (People.candidates(id).length) People.hireChief(id, 0);
    // a drill day for every system whose staff are forgetting the manual way (a broken system's tasks then stay off
    // the tray): one visit to the Ops centre
    if (this.prof === 'nohire') return;
    let drilled = 0;
    for (const dom of Systems.list()) if (Systems.drillOf(dom) < 70 && Systems.drillCheck(dom).ok && game.money > Systems.drillCheck(dom).cost + this.reserve()) { Systems.drill(dom); drilled++; }
    if (drilled) this.note('drills', { ok: true });
  },
  // (round 6 · group 8) during the day (tools/bot.js calls it with the hands): an express repair of a failure that sends many tasks to the tray and has long to run
  express() {
    if (!TechService.level() || this.prof === 'nohire') return;
    for (const dom of Systems.list()) {
      const x = Systems.down(dom);
      if (!x || x.express || x.why === 'power' || x.why === 'linked') continue;
      const f = Systems.failure(dom);
      if (!f.tasks || f.tray < 0.3) continue;
      const e = TechService.expressCheck(dom);
      if (e.ok && e.save >= 30 && e.cost * 20 < game.money) this.note('express', Actions.expressRepair(dom));
    }
  },
  money() {
    // losing money and short of the reserve: a loan to keep paying the wages while the traffic grows (never into debt
    // with room left)
    if (this.prof !== 'donothing' && (game.money < 0 || (game.money < this.reserve() * 0.5 && Loans.earnings() <= 0)) && Loans.room() > 0) {
      this.note('loan', Loans.take(Math.min(Loans.room(), Math.ceil((this.reserve() - game.money) / MIO) * MIO)));
      return;
    }
    if (Object.keys(this.stuck).some((k) => this.stuck[k].why === 'money' && this.stuck[k].m >= game.month - 2)) return;
    const spare = game.money - 4 * this.reserve();
    if (game.loan > 0 && spare > 0) Loans.repay(Math.min(game.loan, Math.floor(spare / MIO) * MIO));
  },
  // (round 3 · BAL) the year's passengers have not grown by STALL_GROWTH in STALL_MONTHS months and a rank is still to come: the marketing campaign now,
  // from the money at hand (demand × CAMPAIGN_DEMAND is the cheapest push a stuck airport has), without waiting for the money to pile up
  stall() {
    const log = this.paxLog = this.paxLog || {};
    log[game.month] = game.paxYear || 0;
    const was = log[game.month - STALL_MONTHS];
    if (was === undefined || game.rank < CAMPAIGN_RANK || game.rank >= RANKS.length || Calendar.campaignOn()) return;
    // (only where demand is what is short: with passengers unserved a campaign would raise the demand that has no seat — a capped airport's money goes to the terminal)
    const un = ['dom', 'intl', 'lcc', 'charter'].reduce((a, k) => a + Market.unserved(k), 0);
    if (un > STALL_UNSERVED * Market.demand().total) return;
    if ((game.paxYear || 0) < was * (1 + STALL_GROWTH) && game.money > Calendar.campaignCost() + this.reserve() && Calendar.campaignCheck().ok) this.note('campaign', Actions.startCampaign());
  },
  // (round 3 · BAL) money idle at rank 4+ and a runway shorter than 3 300 m beside the long one: the short one is lengthened, a step at a time (long-haul and cargo need 2 500–3 300 m:
  // Spain's capital sat at 28 M of 30 M with 3300 / 1800 / 1800 and 4 B in the bank)
  longer() {
    if (game.rank < 4 || this.saving || this.prof === 'donothing' || game.money < 6 * this.reserve() + 200 * MIO * priceMul()) return;
    if (game.buildings.some((b) => b.type === 'runway' && b.build)) return;
    for (const rw of Runways.list().slice().sort((a, b) => a.len - b.len)) {
      if (rw.len >= 3300) continue;
      const L = rw.len < 2500 ? 2500 : 3300;
      if (BUILDINGS.runway.unlock[L] > game.rank) continue;
      // (round 6 · group 7) the water beside the longer runway is filled in the same click (the Reclaim price, from its rank): the card's one-click button
      const c = this.dry(() => extendCheck(rw, L, { reclaim: true }));
      if (!c.ok || !this.afford(c.cost + (c.reclaim || 0) + this.landCost(this.need(c)))) continue;
      this.buy(this.need(c));
      const r = this.note('lengthen ' + L, Actions.extendRunway(rw.id, L, true));
      if (r.ok) return;
    }
  },
  runway() { return Runways.list().slice().sort((a, b) => b.len - a.len)[0] || null; },
  lights() {
    for (const b of Runways.list()) if (!Runways.lit(b) && upgradeCheck(b, 'lights').ok && this.afford(upgradeCheck(b, 'lights').cost, true)) this.note('lights', Actions.upgrade(b.id, 'lights'));
    // ILS (landings in fog) once there are flights enough to lose, and money beyond the saving
    if (Market.flights().length < 12 || this.saving) return;
    for (const b of Runways.list()) if (!(b.up && b.up.ils) && !b.build && upgradeCheck(b, 'ils').ok && this.afford(upgradeCheck(b, 'ils').cost)) this.note('ils', Actions.upgrade(b.id, 'ils'));
  },
  // (round 5 · group 2) the owner's ask "Get your first fuel truck" opens as soon as the airport works: the farm now, not after the first flight
  fuel() {
    if (!Market.works().ok) return;
    const farm = game.buildings.find((b) => b.type === 'fuel');
    if (!farm) return this.row('fuel', 'fuel', 3, 2, 'fuel farm');
    // a truck for every 18 flights a day
    const want = Math.min(BUILDINGS.fuel.upgrades.trucks.max, Math.ceil(Market.flights().length / 18) - 1);
    for (let k = 0; k < 2 && !farm.build && ((farm.up && farm.up.trucks) || 0) < want; k++) {
      const c = upgradeCheck(farm, 'trucks');
      if (!c.ok || !this.afford(c.cost, true)) break;
      this.note('fuel truck', Actions.upgrade(farm.id, 'trucks'));
    }
  },
  // a building in the landside row (b = 7..7+h−1; a terminal b = 8..8+h−1, its apron reserve b = 5..7 in front) with the taxiway at b = 4 to the
  // middle, and a road behind it to the highway: the first a0 from the middle out where it fits → the result
  // (outer: from the row's far ends inwards — the cargo terminal and the baggage buildings leave the middle, near the
  // first terminal, to the terminals)
  row(tool, type, w, h, what, extra, outer) {
    const m = this.mid, cands = [];
    for (let k = 0; k < 56; k++) { cands.push(m - 4 - w - k); cands.push(m + 7 + k); }
    if (outer) cands.reverse();
    const term = type === 'terminal', b0 = term ? 8 : 7;
    for (const a0 of cands) {
      const o = Object.assign(this.corner(a0, a0 + w - 1, b0, b0 + h - 1), { dir: this.face });
      let fine = true;
      for (let a = a0; a < a0 + w && fine; a++) for (let b = 4; b < b0; b++) if (!this.free(a, b, [L_APRON, L_TAXIWAY])) fine = false;
      if (!fine) continue;
      const hb = this.highwayB(a0 + 1);
      for (let b = b0 + h; b < hb && fine; b++) if (!this.free(a0 + 1, b, [L_ROAD])) fine = false;
      if (!fine) continue;
      let c = this.dry(() => placeCheck(tool, o));
      // (round 2 · T2) water in the way of the plot: reclaimed (rank RECLAIM_RANK) when the money is there, then checked again
      if (!c.ok && /water/i.test(c.reason || '') && this.reclaimFor(a0, w, h, b0, term ? 5 : b0)) c = this.dry(() => placeCheck(tool, o));
      if (!c.ok) continue;
      const near = a0 < m ? a0 + w - 1 : a0;
      // (only a terminal gets a taxiway in front, along its whole reserve and on to the middle: paved before a fuel farm or a hall is placed it
      // could stand in its way, and the land and the paving would be paid for nothing; the stands pave their own apron)
      const far = a0 < m ? a0 : a0 + w - 1;
      const cost = c.cost + this.landCost(this.need(c)) + (term ? (Math.abs(far - m) + 1) * BUILDINGS.taxiway.price * priceMul() : 0);
      if (!this.afford(cost + (extra || 0), true)) return this.want(what, 'money');
      this.buy(this.need(c));
      if (term) this.lay('taxiway', Math.min(far, m), 4, Math.max(far, m), 4);
      const r = this.note(what, Actions.place(tool, o));
      this.lay('road', a0 + 1, b0 + h, a0 + 1, hb - 1);
      if (!r.ok) return this.want(what, r.reason);
      this.got(what);
      return r;
    }
    return this.want(what, 'no room');
  },
  // the water tiles of a landside plot (columns a0 … a0 + w − 1, rows b0 … b0 + h − 1, b0 = 7 or a terminal's 8, from row top: a terminal's from 5, its apron reserve) turned into land with the Reclaim tool, as far as the
  // money goes (the reach of the tool is a few tiles from the land you own: a few passes, each pushes the shore out) → true when the plot is dry
  reclaimFor(a0, w, h, b0, top) {
    b0 = b0 || 7; top = top === undefined ? b0 : top;
    if (game.rank < RECLAIM_RANK || this.prof === 'donothing' || this.reclaimBad === game.month) return false;
    const wet = () => { let n = 0; for (let a = a0; a < a0 + w; a++) for (let b = top; b < b0 + h; b++) { const i = this.at(a, b); if (i >= 0 && game.terrain[i] === T_WATER) n++; } return n; };
    let n = wet();
    if (!n) return false;
    const per = RECLAIM_PRICE * priceMul() + curSite().landPrice * countryDef().price;
    if (!this.afford(n * per + 100 * MIO * priceMul(), true)) return false;
    const r = this.span(a0, top, a0 + w - 1, b0 + h - 1);
    for (let pass = 0; pass < 6 && n; pass++) {
      const res = Actions.tiles('reclaim', r.x0, r.y0, r.x1, r.y1);
      // (round 2 · T1: a refused pass — out of reach, too dear — is not an action of the player's, and not tried again this month:
      // the search over the row's places called it 63 times a month and each counted as a tap of the bot's real time)
      if (!res || !res.ok) { this.reclaimBad = game.month; break; }
      this.note('reclaim', res);
      const left = wet();
      if (left === n) break;
      n = left;
    }
    return n === 0;
  },
  // a landside building across the highway (it touches the highway: its road), so the terminal row stays free
  beyond(tool, what) {
    const type = TOOL_BY_ID[tool].type, W = BUILDINGS[type].w, H = BUILDINGS[type].h;
    for (let k = 0; k < 60; k++) for (const a of [this.mid + k, this.mid - 1 - k]) {
      const hb = this.highwayB(a);
      if (this.highwayB(a + W - 1) !== hb) continue;
      const o = Object.assign(this.corner(a, a + W - 1, hb + 1, hb + H), { dir: this.face });
      const c = this.dry(() => placeCheck(tool, o));
      if (!c.ok || c.warnings.some((w) => /road|highway/i.test(w))) continue;
      const r = this.put(tool, o, what || tool);
      if (r.ok) return r;
      if (r.reason === 'money') return r;
    }
    return { ok: false, reason: 'no room' };
  },
  highwayB(a) {
    for (let b = 7; b < this.ph + 6; b++) { const i = this.at(a, b); if (i >= 0 && game.layer[i] === L_HIGHWAY) return b; }
    return this.ph;
  },
  winter() {
    if (!countryDef().snow || this.saving) return;
    let d = game.buildings.find((b) => b.type === 'snowDepot');
    const soon = [0, 1, 2].some((k) => Calendar.climate(game.month + k).temp + Weather.site().temp <= 2);
    if (!d && (!soon || game.rank < 2 || game.money < 3 * this.reserve())) return;
    if (!d) {
      for (const a of this.links.map((x) => x + 3).concat([this.mid - 6, this.mid + 9])) {
        if (!this.free(a, -1) || !this.free(a + 1, -2)) continue;
        this.lay('taxiway', a, 0, a, 1);
        const r = this.put('snowDepot', this.corner(a, a + 1, -2, -1));
        if (r.ok) { d = r.b; break; }
      }
    }
    // the snow and de-icing teams before the winter (from rank 2)
    if (this.prof !== 'nohire' && game.rank >= 3) for (const k of ['snow', 'deice']) if (Systems.level(k) === 0 && Systems.check(k, 1).ok) this.note('team ' + k, Actions.hireTeam(k));
    if (d && !d.build && ((d.up && d.up.ploughs) || 0) < 2 + Math.min(4, Runways.list().length * game.rank / 3)) {
      const c = upgradeCheck(d, 'ploughs');
      if (c.ok && this.afford(c.cost)) this.note('ploughs', Actions.upgrade(d.id, 'ploughs'));
    }
    if (game.rank >= 3 && !game.buildings.some((b) => b.type === 'deice') && Airlines.flying().length > 6) {
      for (const a of this.links.map((x) => x - 4)) {
        if (!this.free(a, -1) || !this.free(a + 2, -3)) continue;
        this.lay('taxiway', a, 0, a, 1);
        if (this.put('deice', this.corner(a, a + 2, -3, -1)).ok) break;
      }
    }
  },

  // ── the bottlenecks of today's schedule ──
  short() {
    const list = Market.bottlenecks();
    for (const s of list) {
      if (this.acts > 40 + game.month * 20) break;
      switch (s.res) {
        case 'standC': this.stands('C', Math.max(1, Math.ceil((s.need - s.have) * 0.8))); break;
        case 'standE': this.stands('E', Math.max(1, Math.ceil((s.need - s.have) * 0.6))); break;
        case 'standF': this.stands('F', 1); break;
        case 'counters': case 'lanes': case 'booths': this.desks(run.byId.get(s.term), s.res); break;
        case 'terminal': this.grow(run.byId.get(s.term)); break;
        case 'bags': this.bags(); break;
        case 'runway': this.runways(); break;
      }
    }
    // the demand left: room for the airlines to grow (a terminal at ≥ 80 % at the peak grows before it is short)
    for (const b of Terminal.list()) {
      const sh = list.filter((s) => s.term === b.id).length;
      if (!sh && this.peakShare(b) > 0.85 && game.money > 3 * this.reserve() + 100 * MIO) this.grow(b);
    }
    if (!list.some((s) => /^stand/.test(s.res)) && this.standsFree() < 2 && this.unservedFlights() > 3) this.stands('C', 2);
    // rich: grow ahead of the demand — the most loaded terminal that can grow, or a new one of the best kind
    if (game.money > 6 * this.reserve() + 400 * MIO * priceMul() && this.unservedFlights() > 10) {
      const t = Terminal.list().filter((b) => !b.build && expandCheck(b).ok).sort((a, b) => this.termLoad(b) / terminalCapacity(b) - this.termLoad(a) / terminalCapacity(a))[0];
      if (t && this.canGrow(t.kind) && this.termLoad(t) > terminalCapacity(t) * 12 / 150 * 0.5) this.note('expand', Actions.expand(t.id));
      else if (Terminal.list().every((b) => this.full(b) || b.build)) {
        const k = ['lcc', 'intl', 'dom'].filter((x) => this.allowKind(x) && TERMINALS[x][0].unlock <= game.rank).sort((x, y) => Market.unserved(y === 'intl' ? 'intl' : y) - Market.unserved(x === 'intl' ? 'intl' : x))[0];
        if (k) this.terminal(k);
      }
    }
  },
  // one terminal growing at a time (two with five or more): a growing terminal works at half its size meanwhile, and
  // all of them growing at once would halve the airport for months
  // (two at once only with five terminals or more, and never two of one kind: the kind's airlines would have nowhere to go)
  canGrow(kind) {
    const n = Terminal.list().length, growing = game.buildings.filter((b) => b.type === 'terminal' && b.build && b.build.from !== undefined);
    return growing.length < (n >= 5 ? 2 : 1) && !(kind && growing.some((b) => b.kind === kind));
  },
  full(b) { return this.termLoad(b) >= terminalCapacity(b) * 12 / 150 * 0.8; },
  termLoad(b) { return Object.keys(game.airlines).filter((x) => game.airlines[x].term === b.id).reduce((s, x) => s + game.airlines[x].flights, 0); },
  peakShare(b) {
    const fl = Market.flights().filter((f) => f.term === b.id);
    const hours = new Array(24).fill(0);
    for (const f of fl) hours[Math.floor(f.std / 60)] += f.booked;
    return Math.max.apply(null, hours) / Math.max(1, terminalCapacity(b));
  },
  standsFree() {
    const n = Stands.list().length + Stands.waiting().length, fl = Market.flights().length;
    return n - fl / 6;
  },
  unservedFlights() { let p = 0; for (const k of ['dom', 'intl', 'lcc', 'charter']) p += Market.unserved(k); return p / 150; },
  desks(b, what) {
    if (!b) return;
    const c = Terminal.buyCheck(b, what);
    if (c.ok && this.afford(c.cost, true)) { this.note('desk ' + what, Actions.buyDesk(b.id, what)); if (Terminal.buyCheck(b, what).ok && this.afford(c.cost)) this.note('desk ' + what, Actions.buyDesk(b.id, what)); return; }
    if (/Already at the most/.test(c.reason || '')) this.grow(b);
  },
  // a terminal grows to its next size, or (largest already, or locked) a new one of its kind
  grow(b) {
    if (!b || b.build) return;
    const segs = b.kind === 'intl' ? ['intl', 'charter'] : b.kind === 'lcc' ? ['lcc'] : ['dom'];
    if (segs.reduce((s, k) => s + Market.unserved(k), 0) < 300) return;
    const c = expandCheck(b);
    if ((c.ok || (c.reason === tr('Not enough money'))) && !this.canGrow(b.kind)) return;
    if (c.ok || (c.reason === tr('Not enough money'))) {
      if (this.afford(c.cost, true)) { this.note('expand', Actions.expand(b.id)); return; }
      // not yet: meanwhile a much cheaper new terminal of a kind whose demand is left and an airline would fly from
      if (this.cheaper(c.cost)) return;
      return this.want('expand ' + b.kind, 'money');
    }
    // (round 2 · T2) the largest size, or the next one still locked: a refit adds capacity with no land (REFIT_*), before another terminal is looked for
    if (b.size >= 2 || (b.size >= 1 && TERMINALS[b.kind][b.size + 1].unlock > game.rank)) {
      const rc = upgradeCheck(b, 'refit');
      if (rc.ok && this.afford(rc.cost, true)) { this.note('refit', Actions.upgrade(b.id, 'refit')); return; }
    }
    if (b.size >= 2 || TERMINALS[b.kind][b.size + 1].unlock > game.rank) {
      // not before rank 2, and not while the terminals of the kind still have room for flights
      if (game.rank < 2) return;
      const kindLoad = Terminal.list().filter((o) => o.kind === b.kind).reduce((s, o) => s + this.termLoad(o) / Math.max(1, terminalCapacity(o) * 12 / 150), 0)
        / Math.max(1, Terminal.list().filter((o) => o.kind === b.kind).length);
      // a new terminal only for a kind whose demand is left: the most unserved kind the profile allows
      const list = Market.bottlenecks();
      const left = { dom: Market.unserved('dom'), intl: Market.unserved('intl') + Market.unserved('charter'), lcc: Market.unserved('lcc') };
      // … by the passengers it would serve for its price
      // (airlines already here and held back by a short terminal count three times: they grow at once)
      const here = (k) => Object.keys(game.airlines).some((id) => Airlines.termKind(id) === k && !Market.room(id, list));
      const value = (k) => Math.min(left[k], TERMINALS[k][0].paxHour * 10) / TERMINALS[k][0].price * (here(k) ? 3 : 1);
      // … and only for a kind some airline would fly from: one here whose terminal is short, or one that could come
      const users = (k) => Object.keys(AIRLINES).some((id) => Airlines.flies(id) && Airlines.termKind(id) === k && this.allowAirline(id)
        && (game.airlines[id] ? true : Airlines.needs(id).every((n) => n.what === 'terminal' || n.what === 'passport')));
      const best = ['intl', 'lcc', 'dom'].filter((k) => this.allowKind(k) && TERMINALS[k][0].unlock <= game.rank && left[k] > 600 && users(k))
        .sort((x, y) => value(y) - value(x))[0];
      if (best && best !== b.kind && !Terminal.list().some((o) => o.kind === best)) return this.terminal(best) || this.cheaper(TERMINALS[best][0].price * priceMul());
      if (best === b.kind && here(b.kind) && !Terminal.list().some((o) => o.kind === b.kind && o !== b && !this.full(o))) return this.terminal(b.kind);
      // (the flights a kind's terminals could take, unless this one is already full at its peak hour)
      if (kindLoad < 0.75 && this.peakShare(b) < 0.9) return;
      // (one of the kind still empty: the airlines move or split into it first — sim/airlines.js move)
      if (Terminal.list().some((o) => o.kind === b.kind && o !== b && !o.build && !this.termLoad(o))) return;
      // another one of the kind, unless one is still small
      if (Terminal.list().some((o) => o.kind === b.kind && o !== b && (o.build || o.size < 2) && expandCheck(o).ok)) return this.grow(Terminal.list().find((o) => o.kind === b.kind && o !== b && expandCheck(o).ok));
      if (Terminal.list().filter((o) => o.kind === b.kind).length < 4) this.terminal(b.kind);
    }
  },
  // a new small terminal of a kind with none yet, its demand left and an airline to fly from it, costing under half of
  // `than` and affordable now (no loan): the cheap growth while the big one is saved for
  cheaper(than) {
    if (game.rank < 2) return false;
    const left = { dom: Market.unserved('dom'), intl: Market.unserved('intl') + Market.unserved('charter'), lcc: Market.unserved('lcc') };
    for (const k of ['lcc', 'dom', 'intl']) {
      const T = TERMINALS[k][0], price = T.price * priceMul();
      if (!this.allowKind(k) || T.unlock > game.rank || left[k] < 600 || price > than * 0.5) continue;
      if (Terminal.list().some((o) => o.kind === k && (o.build || (!this.full(o) && this.peakShare(o) < 0.9)))) continue;
      // (an airline that would come with the terminal alone: one needing passport control too would wait for booths)
      if (!Object.keys(AIRLINES).some((id) => Airlines.flies(id) && Airlines.termKind(id) === k && this.allowAirline(id)
        && (game.airlines[id] ? true : Airlines.needs(id).every((n) => n.what === 'terminal') && (!Airlines.intl(id) || TERMINALS[k][0].passport > 0)))) continue;
      if (game.money - price - 30 * MIO * priceMul() < this.reserve()) continue;
      if (this.terminal(k)) return true;
    }
    return false;
  },
  allowKind(kind) {
    if (this.prof === 'onlylcc') return kind === 'lcc' || kind === 'dom' && !Terminal.list().some((b) => b.kind === 'lcc');
    if (this.prof === 'onlydom') return kind === 'dom';
    if (this.prof === 'onlyintl') return kind === 'intl' || kind === 'dom' && !Terminal.list().some((b) => b.kind === 'intl');
    return true;
  },
  // a new terminal of a kind in the row along a, with its apron, taxiway, stands and road
  terminal(kind) {
    if (!this.allowKind(kind)) return false;
    const T = TERMINALS[kind][0], tool = { dom: 'terminalDom', intl: 'terminalIntl', lcc: 'terminalLcc' }[kind];
    if (T.unlock > game.rank) return false;
    if (game.buildings.some((b) => b.type === 'terminal' && b.build && b.build.from === undefined)) return false;
    const r = this.row(tool, 'terminal', TERMINAL_KINDS[kind].plot.w, TERMINAL_KINDS[kind].plot.h, 'terminal ' + kind);
    if (r && r.ok) this.stands('C', 2);
    return !!(r && r.ok);
  },
  // n stands of a code: contact ones on the terminals' reserves first, then remote ones across the runway (round 8: `contactOnly` — the jet bridges'
  // stand — only at a terminal: a size opens only part of its reserve, and a remote E stand built for a bridge it can never have was money thrown away
  // every month). (2026-12-20) A contact stand goes where the terminal's size lets it (Terminal.standFits): the row next to the building at small and
  // medium (the middle of it), the gates at large (E / F at a gate's head); the apron under it and behind it to the taxiway at b = 4 (at a gate:
  // its lane) is paved with it
  stands(code, n, contactOnly) {
    const tool = 'stand' + code, big = code !== 'C', W = big ? 2 : 1;
    if (BUILDINGS[tool].unlock > game.rank) return this.want('stand ' + code, 'rank');
    let done = 0;
    const terms = Terminal.list().slice().sort((a, b) => (b.kind === 'intl') - (a.kind === 'intl'));
    const near = [];
    // a contact stand at terminal t with its top-left cell (a, b) in the frame → true, false (no), null (no money)
    const tryContact = (t, a, b) => {
      const size = Terminal.edgeSize(t);
      if (size === null) return false;
      const cells = [];
      for (let da = 0; da < W; da++) for (let db = 0; db < W; db++) {
        if (!this.free(a + da, b - db, [L_APRON, L_TAXIWAY])) return false;
        const p = this.T(a + da, b - db), r = Terminal.resAt(t, p[0], p[1]);
        if (!r) return false;
        cells.push(r);
      }
      if (!Terminal.standFits(t, cells, size, code)) return false;
      // its way in: at a large terminal's gate the lane beside it (a C stand turns to the pier, its tail to the lane), else the columns behind it
      let lane = null;
      if (size === 2 && !big) for (const da of [-1, 1]) { const p = this.T(a + da, b), r = Terminal.resAt(t, p[0], p[1]); if (r && Terminal.lane(t, r.pos)) lane = a + da; }
      const o = big ? this.corner(a, a + 1, b - 1, b) : this.pt(a, b);
      const c = this.dry(() => placeCheck(tool, o));
      if (!c.ok && c.reason !== tr('Stands go on the apron') && c.reason !== tr('Not your land')) return false;
      if (!this.afford(BUILDINGS[tool].price * priceMul() + (6 + 3 * W) * BUILDINGS.apron.price * priceMul(), true)) return null;
      this.lay('taxiway', a, 4, a + W - 1, 4);
      this.lay('apron', a, 5, a + W - 1, b);
      if (lane !== null) { this.lay('taxiway', lane, 4, lane, 4); this.lay('apron', lane, 5, lane, 7); }
      return this.put(tool, o, 'stand ' + code).ok;
    };
    for (const t of terms) {
      if (big && t.kind === 'dom') continue;
      // the terminal's a-range in the frame (its plot at b = 8), and its reserve's places nearest the building and the middle first
      const as = [];
      for (let a = -40; a < 100; a++) { const i = this.at(a, 8); if (i >= 0 && run.occ[i] === t.id) as.push(a); }
      if (!as.length) continue;
      for (const a of as) near.push(a);
      const mid = (as[0] + as[as.length - 1]) / 2, list = [];
      for (const a of as) for (const b of [7, 6, 5]) list.push([a, b]);
      list.sort((p, q) => q[1] - p[1] || Math.abs(p[0] + (W - 1) / 2 - mid) - Math.abs(q[0] + (W - 1) / 2 - mid));
      for (const [a, b] of list) {
        if (done >= n) break;
        const r = tryContact(t, a, b);
        if (r === null) return this.want('stand ' + code, 'money');
        if (r) done++;
      }
    }
    // a remote stand: across the runway (side −1), or in front of a building of the row that is no terminal (side 1, b = 5..6, off every reserve)
    const tryAt = (a, side) => {
      if (side > 0) {
        const cells = big ? [[a, 5], [a + 1, 5], [a, 6], [a + 1, 6]] : [[a, 6]];
        if (!cells.every(([x, y]) => this.free(x, y, [L_APRON]))) return false;
        if (!big && !this.free(a, 5, [L_APRON])) return false;
        if ([a, a + W - 1].some((x) => { const p = this.T(x, 6), q = this.T(x, 5); return Terminal.reserveAt(p[0], p[1]) || Terminal.reserveAt(q[0], q[1]); })) return false;
        if (!this.free(a, 4, [L_TAXIWAY]) || (big && !this.free(a + 1, 4, [L_TAXIWAY]))) return false;
        const o = big ? this.corner(a, a + 1, 5, 6) : this.pt(a, 6);
        const c = this.dry(() => placeCheck(tool, o));
        if (!c.ok && c.reason !== tr('Stands go on the apron') && c.reason !== tr('Not your land')) return false;
        if (!this.afford(BUILDINGS[tool].price * priceMul() + 12 * MIO * priceMul(), true)) return null;
        this.lay('taxiway', a, 4, a + (big ? 1 : 0), 4);
        this.lay('apron', a, 5, a + (big ? 1 : 0), 6);
      } else {
        if (this.links.indexOf(a) >= 0 || (big && this.links.indexOf(a + 1) >= 0)) return false;
        const cells = big ? [[a, -1], [a + 1, -1], [a, -2], [a + 1, -2]] : [[a, -1]];
        if (!cells.every(([x, y]) => this.free(x, y, [L_APRON]))) return false;
        if (!this.free(a, 0, [L_TAXIWAY])) return false;
        const o = big ? this.corner(a, a + 1, -2, -1) : this.pt(a, -1);
        if (!this.afford(BUILDINGS[tool].price * priceMul() + 12 * MIO * priceMul(), true)) return null;
        this.farTaxi(a);
        this.lay('apron', a, -1, a + (big ? 1 : 0), big ? -2 : -1);
      }
      const o = side > 0 ? (big ? this.corner(a, a + 1, 5, 6) : this.pt(a, 6)) : (big ? this.corner(a, a + 1, -2, -1) : this.pt(a, -1));
      const r = this.put(tool, o, 'stand ' + code);
      return r.ok;
    };
    if (contactOnly) { if (done) this.got('stand ' + code); else this.want('stand ' + code, 'no room'); return; }
    // remote: across the runway, near the middle first
    const rw = this.runway();
    if (done < n && rw) {
      const as = [];
      for (let k = 0; k < 60; k++) { as.push(this.mid + k); as.push(this.mid - 1 - k); }
      for (const a of as) {
        if (done >= n) break;
        const r = tryAt(a, -1);
        if (r === null) return this.want('stand ' + code, 'money');
        if (r) done++;
      }
    }
    // landside, away from the terminals
    if (done < n) {
      for (let k = 0; k < 60 && done < n; k++) for (const a of [this.mid + k, this.mid - 1 - k]) {
        if (done >= n) break;
        if (near.indexOf(a) >= 0) continue;
        if (tryAt(a, 1)) done++;
      }
    }
    if (done) this.got('stand ' + code); else this.want('stand ' + code, 'no room');
    return done;
  },
  // the far side's taxiway at b = 0 from the link column to a, and a link to the runway
  // a full-length parallel taxiway with a link at each end for every runway, once it is busy: departures then reach the
  // threshold without backtracking along the runway (which holds it for minutes)
  parallel() {
    if (Market.flights().length < 40 || this.saving) return;
    for (const rw of Runways.list()) {
      if (rw.build) continue;
      let bR = null;
      for (let b = -30; b <= 30 && bR === null; b++) { const i = this.at(this.mid, b); if (i >= 0 && run.occ[i] === rw.id) bR = b; }
      if (bR === null) continue;
      let a0 = null, a1 = null;
      for (let a = -60; a < 200; a++) { const i = this.at(a, bR); if (i >= 0 && run.occ[i] === rw.id) { if (a0 === null) a0 = a; a1 = a; } }
      if (a0 === null) continue;
      const s = bR > 2 ? -1 : 1, bt = bR + 2 * s, bl = bR + s;
      const cost = (a1 - a0 + 3) * BUILDINGS.taxiway.price * priceMul();
      if (!this.afford(cost * 2)) return;
      this.lay('taxiway', a0, bt, a1, bt);
      this.lay('taxiway', a0, bl, a0, bl);
      this.lay('taxiway', a1, bl, a1, bl);
    }
  },
  farTaxi(a) {
    const l = this.links.slice().sort((x, y) => Math.abs(x - a) - Math.abs(y - a))[0];
    this.lay('taxiway', Math.min(a, l), 0, Math.max(a, l), 0);
    this.lay('taxiway', l, 1, l, 1);
    this.lay('taxiway', a, 1, a, 1);
  },
  bags() {
    const type = game.rank >= 3 && game.buildings.some((b) => b.type === 'bagHall') ? 'bagSystem' : 'bagHall';
    if (game.buildings.filter((b) => b.type === type).length >= Terminal.list().length) return;
    this.row(type, type, type === 'bagSystem' ? 4 : 2, type === 'bagSystem' ? 3 : 2, type, 0, true);
  },
  // can the taxiway from the far side to a runway at b = bb be laid whole at column a (no town, hill or building in the way)?
  linkClear(a, bb) {
    const s = bb < 0 ? -1 : 1;
    const c = this.dry(() => placeCheck('taxiway', this.span(a, s < 0 ? bb + 1 : 5, a, s < 0 ? 1 : bb - 1)));
    return !(c.skipped && c.skipped.length);
  },
  // (round 3 · LATE · L5) the next runway as soon as its rank is there and the busiest hour of the day is at EARLY_RUNWAY_SHARE of what the
  // runways carry (not only once the hours are over SHORT_SHARE and flights are being lost); Policy.earlyRunway = false for the old timing
  EARLY_RUNWAY_SHARE: 0.6,
  earlyRunway() {
    if (this.earlyOff || this.saving) return;
    const n = Runways.list().length;
    if (!n || n >= RUNWAYS_MAX || runwayCountRank(n) > game.rank) return;
    const moves = new Array(24).fill(0);
    for (const f of Market.flights()) { if (f.eta !== null && f.eta !== undefined) moves[Math.floor(f.eta / 60)]++; moves[Math.floor(f.std / 60)]++; }
    if (Math.max.apply(null, moves) > Runways.capacity() * this.EARLY_RUNWAY_SHARE) this.runways();
  },
  // the runway's capacity: a large tower, a second runway (rank 4; rank 3 on a tight site: runwayCountRank), a third (rank 5),
  // a fourth (rank 6). Round 2 · T2: the search for room goes along the runway too (an offset runway, as a valley floor
  // allows: the strips of two runways may overlap, only the runways' own tiles may not), 1 800 m and 2 500 m when the long one does not fit
  // (session 4 · A1: and a link column must be clear all the way — see linkClear)
  runways() {
    if (game.rank >= 4 && !game.buildings.some((b) => b.type === 'towerL')) {
      if (this.beyond('towerL').ok) return this.got('towerL');
    }
    const n = Runways.list().length + game.buildings.filter((b) => b.type === 'runway' && b.build && !b.build.fromLen).length;
    if (n >= RUNWAYS_MAX || runwayCountRank(n) > game.rank) return;
    if (game.buildings.some((b) => b.type === 'runway' && b.build)) return;
    const rw = this.runway(), len = game.rank >= 4 ? 3300 : 2500;
    const F = this.F, aOf = (x, y) => (x - F.ox) * F.ax + (y - F.oy) * F.ay;
    const span = (x, y, w, h) => { const p = aOf(x, y), q = aOf(x + w - 1, y + h - 1); return [Math.min(p, q), Math.max(p, q)]; };
    const nr = RUNWAY_TILES[rw.len], base = span(rw.x, rw.y, rw.axis === 'x' ? nr : 1, rw.axis === 'x' ? 1 : nr);
    // (session 4 · A2: further out and shifted along too — Greece's capital has hills everywhere but 1.2 km out)
    const bbs = n === 1 ? [-6, -7, -8, -10, -12, 14, 15, 16, -14, -16, -18, -20, -22, -24, -26, -28, -3, -4, -5, -2, -1, 5, 6]
      : [-14, -16, -18, 20, 22, -20, -22, -24, -26, -28, -30, -32, -34, -36, -3, -4, -5, -6, -8, -10, -12];
    const das = [0, -5, 5, -10, 10, -15, 15, -20, 20, -25, 25, -30, 30, -40, 40, -50, 50];
    for (const [bb, da] of bbs.flatMap((x) => das.map((d) => [x, d]))) {
      const o = Object.assign(this.pt(this.mid + da, bb), { axis: rw.axis });
      for (const L of [len, 2500, 1800].filter((v, i, arr) => arr.indexOf(v) === i && v <= len)) {
        const c = this.dry(() => placeCheck('runway' + L, o));
        if (!c.ok) continue;
        // its links: taxiways from the far side (b = 0) to it at columns both runways cover
        const mine = span(c.fp.x, c.fp.y, c.fp.w, c.fp.h), lo = Math.max(base[0], mine[0]) + 1, hi = Math.min(base[1], mine[1]) - 1;
        if (hi - lo < 2) continue;
        let cols = this.links.filter((a) => a >= lo && a <= hi);
        if (!cols.length) cols = [lo + 1, hi - 1];
        // (session 4 · A1: a runway across a town or a hill from the apron gets no taxiway and no flight — it needs a
        // clear link column, as a person would look before laying it)
        if (!cols.some((a) => this.linkClear(a, bb))) continue;
        if (!this.afford(c.cost + this.landCost(this.need(c)) + 40 * MIO * priceMul(), true)) return this.want('runway ' + (n + 1), 'money');
        const r = this.put('runway' + L, o, 'runway ' + (n + 1));
        if (!r.ok) continue;
        const s = bb < 0 ? -1 : 1;
        for (const a of cols) { this.lay('taxiway', a, s < 0 ? bb + 1 : 5, a, s < 0 ? 1 : bb - 1); if (s < 0) this.lay('taxiway', a, 0, a, 0); }
        return this.got('runway ' + (n + 1));
      }
    }
    return this.runwayRouted(n, rw, len) || this.want('runway ' + (n + 1), 'no room');
  },
  // (round 5 · group 4) a runway the fixed layout has no straight taxiway column to — Norway's north, seed 2: the first runway on the map's edge, the terminals
  // and the highway between it and the only free land — gets its link from a search over the free tiles, as a person would lay it round what is in
  // the way: the cheapest of the places that fit, its taxiway from the tiles beside the runway to the nearest taxiway or apron, round buildings, the
  // highway, towns and hills (only when the columns of the usual search all failed, so the other games are unchanged)
  runwayRouted(n, rw, len) {
    if (this.routedAt !== undefined && game.month - this.routedAt < 6) return false;     // (nothing found lately: not every month)
    this.routedAt = game.month;
    // every place on the plot that fits (wider than the usual search: the far side of the terminals too), the long runways first
    const spare = [];
    for (let bb = -50; bb <= 50; bb++) for (let da = -50; da <= 50; da += 5) {
      const o = Object.assign(this.pt(this.mid + da, bb), { axis: rw.axis });
      for (const L of [len, 2500, 1800].filter((v, i, arr) => arr.indexOf(v) === i && v <= len)) {
        const c = this.dry(() => placeCheck('runway' + L, o));
        if (c.ok) spare.push({ o, L, c, bb, da });
      }
    }
    spare.sort((p, q) => q.L - p.L || Math.abs(p.bb) - Math.abs(q.bb) || Math.abs(p.da) - Math.abs(q.da));
    const W = game.W, H = game.H, okTile = (x, y) => {
      if (!inMap(x, y)) return false;
      const i = idx(x, y), t = game.terrain[i], l = game.layer[i];
      if (run.occ[i] || run.strip[i] || t === T_TOWN || t === T_MOUNTAIN || t === T_HILL || t === T_WATER) return false;
      return l === L_NONE || l === L_TAXIWAY || l === L_APRON;
    };
    let best = null;
    const step = Math.max(1, Math.floor(spare.length / 24));
    for (const cand of spare.filter((_, i) => i % step === 0).slice(0, 24)) {
      const fp = cand.c.fp, inside = (x, y) => x >= fp.x && x < fp.x + fp.w && y >= fp.y && y < fp.y + fp.h;
      const near = (x, y) => !inside(x, y) && ((x >= fp.x && x < fp.x + fp.w && y >= fp.y - 1 && y <= fp.y + fp.h) || (y >= fp.y && y < fp.y + fp.h && x >= fp.x - 1 && x <= fp.x + fp.w));   // beside it, not at a corner
      // Dijkstra from the tiles beside the runway: a new tile costs 1, a laid one 0.1; the goal is a laid taxiway or apron tile away from the runway
      const dist = new Map(), prev = new Map(), heap = [];
      const push = (k, d) => { heap.push([d, k]); heap.sort((p, q) => p[0] - q[0]); };
      for (let y = fp.y - 1; y <= fp.y + fp.h; y++) for (let x = fp.x - 1; x <= fp.x + fp.w; x++) if (near(x, y) && okTile(x, y)) { const k = y * W + x; dist.set(k, 1); push(k, 1); }
      let goal = -1;
      while (heap.length && goal < 0) {
        const [d, k] = heap.shift();
        if (d > dist.get(k)) continue;
        const x = k % W, y = (k / W) | 0, l = game.layer[k];
        if ((l === L_TAXIWAY || l === L_APRON) && !near(x, y)) { goal = k; break; }
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const X = x + dx, Y = y + dy;
          if (!okTile(X, Y) || inside(X, Y)) continue;
          const K = Y * W + X, nd = d + (game.layer[K] === L_NONE ? 1 : 0.1);
          if (nd < (dist.has(K) ? dist.get(K) : 1e9)) { dist.set(K, nd); prev.set(K, k); push(K, nd); }
        }
        if (dist.size > 6000) break;
      }
      if (goal < 0) continue;
      const path = [];
      for (let k = goal; k !== undefined; k = prev.get(k)) path.push([k % W, (k / W) | 0]);
      const cost = dist.get(goal) + (cand.L === len ? 0 : cand.L === 2500 ? 15 : 30);
      if (!best || cost < best.cost) best = { cand, path, cost };
    }
    if (!best) return false;
    const { cand, path } = best, c = cand.c;
    if (!this.afford(c.cost + this.landCost(this.need(c)) + 40 * MIO * priceMul(), true)) return this.want('runway ' + (n + 1), 'money');
    const r = this.put('runway' + cand.L, cand.o, 'runway ' + (n + 1));
    if (!r.ok) return false;
    // the taxiway along the path, in straight runs
    let a = 0;
    for (;;) {
      let b = Math.min(a + 1, path.length - 1);
      if (b > a) {
        const dx = path[b][0] - path[a][0], dy = path[b][1] - path[a][1];
        while (b + 1 < path.length && path[b + 1][0] - path[b][0] === dx && path[b + 1][1] - path[b][1] === dy) b++;
      }
      const p = path[a], q = path[b];
      const tiles = lineTiles(p[0], p[1], q[0], q[1]).filter(([x, y]) => game.layer[idx(x, y)] !== L_TAXIWAY && game.layer[idx(x, y)] !== L_APRON);
      if (tiles.length) { this.buy(tiles); this.note('taxiway', Actions.tiles('taxiway', p[0], p[1], q[0], q[1]), true); }
      if (b >= path.length - 1) break;
      a = b;
    }
    return this.got('runway ' + (n + 1));
  },
  // what the airlines that could come lack, for the segments with demand left
  needs() {
    // passport booths in the low-cost terminal are cheap: bought even while saving, for an airline that waits for them alone
    const lcc = Terminal.list().find((b) => b.kind === 'lcc' && !b.build);
    if (lcc && Airlines.whoComes().some((w) => Airlines.flies(w.id) && this.allowAirline(w.id) && w.needs.length && w.needs.every((n) => n.what === 'passport'))) this.desks(lcc, 'booths');
    // (round 3 · BAL: no low-cost terminal yet, the low-cost airlines wait for booths alone and a terminal has waited for money for half a year → the small
    // low-cost one, 35 M, the cheapest way to a second kind of airline: Hard's se.capital sat 70 months at rank 3 with two domestic terminals saving for the
    // international one, is.capital's Hard 80. Not before: where the international terminal is within reach it is the better first choice)
    const waited = Object.keys(this.stuck).some((k) => /^terminal/.test(k) && this.stuck[k].why === 'money' && game.month - (this.stuck[k].since === undefined ? this.stuck[k].m : this.stuck[k].since) >= LCC_WAIT_MONTHS && this.stuck[k].m >= game.month - 2);
    // (and only where the low-cost passengers are a real share of what waits: Iceland's are 1 in 5 next to the international ones and the dearer terminal is the better first choice there)
    const lccShare = Market.unserved('lcc') >= LCC_SHARE_MIN * (Market.unserved('intl') + Market.unserved('charter'));
    if (!lcc && waited && lccShare && this.allowKind('lcc') && TERMINALS.lcc[0].unlock <= game.rank &&
      Airlines.whoComes().some((w) => AIRLINES[w.id].kind === 'lcc' && Airlines.flies(w.id) && this.allowAirline(w.id) && w.needs.every((n) => n.what === 'passport'))) this.terminal('lcc');
    if (this.saving) return;
    const segLeft = (id) => { const s = Airlines.seg(id); return s ? Market.unserved(s) : 300; };
    const list = Airlines.whoComes().filter((w) => Airlines.flies(w.id) && w.needs.length && segLeft(w.id) > 150 && this.allowAirline(w.id));
    list.sort((a, b) => a.needs.length - b.needs.length || segLeft(b.id) - segLeft(a.id));
    for (const w of list.slice(0, 3)) {
      for (const n of w.needs) {
        if (n.what === 'terminal') this.terminal(n.need);
        else if (n.what === 'passport') { const t = Terminal.list().find((b) => b.kind === 'lcc'); if (t) this.desks(t, 'booths'); }
        else if (n.what === 'runway') this.lengthen(n.need);
        else if (n.what === 'fire') this.fire(n.need);
        else if (n.what === 'stand') this.stands(n.need, 2);
        else if (n.what === 'bridges') this.bridges();
        else if (n.what === 'cargo') this.cargo();
      }
    }
  },
  allowAirline(id) {
    const k = Airlines.termKind(id);
    if (!k) return this.prof === 'sensible' || this.prof === 'nohire' || this.prof === 'greedy';
    return this.allowKind(k);
  },
  lengthen(len) {
    const rw = this.runway();
    if (!rw || rw.build || rw.len >= len) return;
    const L = rw.len < 2500 ? 2500 : 3300;
    if (BUILDINGS.runway.unlock[L] > game.rank) return this.want('runway ' + L, 'rank');
    const c = this.dry(() => extendCheck(rw, L, { reclaim: true }));      // (round 6 · group 7: with the water beside it filled, as the card's one-click button does)
    if (!c.ok) return this.want('runway ' + L, c.reason);
    const land = this.landCost(this.need(c));
    if (!this.afford(c.cost + (c.reclaim || 0) + land, true)) return this.want('runway ' + L, 'money');
    this.buy(this.need(c));
    const r = this.note('lengthen ' + L, Actions.extendRunway(rw.id, L, true));
    return r.ok ? this.got('runway ' + L) : this.want('runway ' + L, r.reason);
  },
  fire(cat) {
    const f = game.buildings.find((b) => b.type === 'fire' && !b.build);
    while (f && fireCategory() < cat) {
      const c = upgradeCheck(f, 'trucks');
      if (!c.ok || !this.afford(c.cost, true)) return this.want('fire ' + cat, c.reason || 'money');
      this.note('fire trucks', Actions.upgrade(f.id, 'trucks'));
    }
  },
  bridges() {
    if (BUILDINGS.standC.upgrades.bridge.unlock > game.rank) return;
    let st = Stands.list().filter((s) => s.contact && !s.bridge && s.code !== 'C');
    if (!st.length) { this.stands('E', 1, true); st = Stands.list().filter((s) => s.contact && !s.bridge && s.code !== 'C'); }
    for (const s of st.slice(0, 2)) { const c = upgradeCheck(s.b, 'bridge'); if (c.ok && this.afford(c.cost, true)) this.note('bridge', Actions.upgrade(s.b.id, 'bridge')); }
  },
  cargo() {
    if (BUILDINGS.cargo.unlock > game.rank || game.buildings.some((b) => b.type === 'cargo')) return;
    const r = this.row('cargo', 'cargo', 6, 4, 'cargo', 0, true);
    if (r && r.ok) this.stands('C', 1);
  },

  // ── the people and the systems ──
  // teams where the hands have the most tasks (from rank 2), systems that pay back (from rank 3)
  services() {
    if (this.prof === 'nohire') return;
    if (game.rank < 2) return;
    const by = (this.taskLoad = this.taskLoad || {});
    const doms = Systems.ids().filter((k) => DOMAINS[k].tasks.length && Systems.level(k) === 0)
      .sort((a, b) => (by[b] || 0) - (by[a] || 0));
    let hired = 0;
    for (const k of doms) {
      if (hired >= 3) break;
      const busy = (by[k] || 0) >= 3;
      if (!busy) continue;
      const c = Systems.check(k, 1), wages = People.jobsAt(k, 1) * People.wage();
      // a team only while the airport earns its wages (a small airport losing money keeps doing it by hand) — unless the airlines
      // hold back for the duty officer's share (Airlines.holdBack: the game says "hire a team"): since round 4 · G2 the earnings leave out
      // the owner's grants, a young airport's are ~0, and without the team no airline asks again (is.capital went bankrupt at rank 2)
      if (Loans.earnings() < wages * 1.5 && game.rank < 3 && !((Airlines.holdBack() || {}).kind === 'duty')) continue;
      if (c.ok && this.afford((c.cost || 0) + wages * 2, true)) { this.note('team ' + k, Actions.hireTeam(k)); hired++; }
    }
    if (game.rank >= 3 && !this.saving) {
      for (const k of Systems.ids()) {
        const lv = Systems.level(k);
        if (lv < 1 || lv >= 3) continue;
        const p = Systems.payback(k);
        if (!p || !p.now.pays || p.now.months > 36) continue;
        const c = Systems.check(k, p.to, 'retrain');
        if (c.ok && this.afford(c.cost, true)) { this.note('system ' + k, Actions.buySystem(k, 'retrain')); break; }
      }
      // (round 6 · group 8) the technical service, by the advice's rule: the systems are expected to fail often (SERVICE_ADVICE_FAILS a year at the level it has) and have failed (SERVICE_ADVICE_SEEN)
      if (TechService.open() && TechService.level() < SERVICE_LEVELS.length - 1 && Systems.list().length >= 2) {
        const lv = TechService.level(), c = TechService.check(lv + 1), h = TechService.history();
        if (TechService.forecast(lv).fails >= SERVICE_ADVICE_FAILS && h.n >= SERVICE_ADVICE_SEEN && c.ok && this.afford(c.cost + 6 * c.monthly.to, true)) this.note('service', Actions.setService(lv + 1));
      }
      // (round 7 · Л) the backup servers, by the advice's rule: they would cut the services stopped a year by REDUND_ADVICE_STOPS (an integrated failure stops every integrated one) and failures were seen
      if (Redundancy.offered()) {
        const c = Redundancy.check(true), e = Redundancy.effect(), h = TechService.history();
        if (e.a.stops - e.b.stops >= REDUND_ADVICE_STOPS && h.n >= SERVICE_ADVICE_SEEN && c.ok && this.afford(c.cost + 6 * c.monthly.to, true)) this.note('backup', Actions.setBackup(true));
      }
      // (session 4 · A2: with two systems a power cut takes both down: the backup power station keeps them running)
      if (Systems.list().length >= 2 && BUILDINGS.power.unlock <= game.rank && !game.buildings.some((b) => b.type === 'power') &&
        this.afford(Invest.price('power') * 2)) this.beyond('power');
    }
  },
  // the parking, the hotel, the offices, a bus stop, the train, the solar fields when they pay back
  extras() {
    if (game.rank < 2 || this.saving) return;
    const tryType = (type, maxN) => {
      if (BUILDINGS[type].unlock > game.rank || game.buildings.filter((b) => b.type === type).length >= maxN) return;
      const inv = Invest.of(type);
      if (!inv.now || !inv.now.pays || inv.now.months > 48) return;
      if (game.money < 3 * this.reserve()) return;
      this.beyond(type);
    };
    // (round 2 · T2) money and the demand to raise: a marketing campaign while nothing is short of money (Calendar.startCampaign)
    if (game.rank >= CAMPAIGN_RANK && !Calendar.campaignOn() && game.money > 6 * this.reserve() + 4 * Calendar.campaignCost() && Calendar.campaignCheck().ok) this.note('campaign', Actions.startCampaign());
    tryType('parking', 6); tryType('parkingL', 4); tryType('busStop', 1); tryType('hotel', 2); tryType('offices', 2); tryType('solar', 3); tryType('rail', 1);
  },
  // (round 3 · LATE) the grand programmes (sim/programmes.js) once the money is beyond every want: one level a month at most, the
  // green first (Green falls as the airport grows), then the sponsorship and the gala (passengers, goodwill), the noise insulation, the academy
  grand() {
    if (this.saving || !Programmes.open()) return;
    for (const id of ['green', 'sponsor', 'gala', 'noise', 'academy']) {
      const c = Programmes.check(id);
      if (!c.ok || game.money < Programmes.cost(id) + 4 * this.reserve()) continue;
      this.note('programme ' + id, Actions.buyProgramme(id));
      return;
    }
  },
  // a meter too low: Neighbours (a bus stop, the houses under the noise), Safety (its worst risk)
  meters() {
    const s = game.safety && game.safety.risks;
    if (s) {
      if (s.fire > 0) this.fire(Meters.fireNeed());
      if (this.prof !== 'nohire' && game.rank >= 2) {
        for (const [k, dom] of [['birds', 'birds'], ['snow', 'snow'], ['pavement', 'maintenance'], ['security', 'security']]) {
          if ((s[k] || 0) > 6 && Systems.level(dom) === 0 && Systems.ids().indexOf(dom) >= 0) { const c = Systems.check(dom, 1); if (c.ok && this.afford(c.cost || 0)) this.note('team ' + dom, Actions.hireTeam(dom)); }
        }
      }
      if ((s.pavement || 0) > 8 && (this.prof === 'nohire' || game.rank < 2)) for (const b of Runways.list()) if (this.afford(Actions.resurfaceCost(b.id))) this.note('resurface', Actions.resurface(b.id));
    }
    if (game.meters.neighbours < 50 && game.money > 3 * this.reserve()) this.houses();
    if (game.meters.neighbours < 55 && BUILDINGS.busStop.unlock <= game.rank && !game.buildings.some((b) => b.type === 'busStop')) this.beyond('busStop');
  },
  // the houses under the noise, the densest first, as far as a tenth of the money goes
  houses() {
    updateZones();
    const list = [];
    for (let i = 0; i < run.noise.length; i++) if (run.noise[i] > 0 && game.terrain[i] === T_TOWN) list.push(i);
    if (!list.length) return;
    list.sort((a, b) => run.noise[b] * game.dens[b] - run.noise[a] * game.dens[a]);
    let budget = (game.money - 2 * this.reserve()) * 0.1, n = 0;
    for (const i of list) {
      const x = i % game.W, y = (i - x) / game.W;
      const c = Math.round(landPrice(x, y) * HOUSE_BUY_MUL * (0.5 + game.dens[i] / 100));
      if (c > budget) break;
      const r = Actions.tiles('buyHouses', x, y, x, y);
      if (!r.ok) continue;
      budget -= c; n++;
      if (n >= 40) break;
    }
    if (n) this.note('houses', { ok: true });
  },

  // ── an airline's offer → 'accept' | 'no' ──
  offer(o) {
    if (this.prof === 'donothing') return null;
    if (AIRLINES[o.airline].kind === 'business' && (game.rank < 3 || this.standsFree() < 4)) return 'no';
    // no room for it (its terminal, its stands or the runway short): not now — unless it is the first airline
    if (Object.keys(game.airlines).length && this.prof !== 'greedy') {
      const t = Terminal.forAirline(o.airline), code = AIRCRAFT[o.type].code;
      const short = Market.bottlenecks();
      if (short.some((s) => s.res === 'runway' || s.res === 'stand' + code || (t && s.term === t.b.id && (s.res === 'terminal' || s.hours.length > 4)))) return 'no';
    }
    return this.allowAirline(o.airline) ? 'accept' : 'no';
  }
};
