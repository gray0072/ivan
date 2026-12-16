'use strict';

// Sky Hub — the terminals at work (SPEC.md › Terminals): which terminal a flight uses (its airline's kind, else the
// fallback of SPEC.md › Kinds: a low-cost flight from a domestic or international terminal, a domestic one from an
// international terminal, with a lower mood; never an international flight without passport control — a low-cost
// terminal takes a low-cost airline's international flights once it has passport booths), the counters, lanes and
// booths each terminal has (b.desks: bought up to its size's most, half of them installed with it) and how many are
// open today (game.day.terms[id].open; a growing terminal opens at most half), the shop places and the real brands in
// them (b.shops: a brand id or null by place; a free place is filled at night by a brand that asks for it), the
// brands' rent and what they earn from a passenger, and the crowds the renderer draws. Used by sim/passengers.js,
// sim/airlines.js, sim/schedule.js, sim/market.js, sim/month.js (the night), Actions and the terminal's card.

const DESK_KINDS = ['counters', 'lanes', 'booths'];

const Terminal = {
  // every terminal that works now (built, or growing at half capacity)
  list() { return game.buildings.filter((b) => b.type === 'terminal' && Construction.working(b)); },
  // its size's numbers (a growing terminal: its old size's)
  def(b) { return TERMINALS[b.kind][b.build && b.build.from !== undefined ? b.build.from : b.size]; },
  growing(b) { return !!(b.build && b.build.from !== undefined); },

  // ── (round 8) the apron at the airside edge: the contact stands a size opens ──
  // The owner: "a small terminal has every stand of its side at once, and when it grows the jet bridges look fine but there is not one stand more".
  // The tiles just outside the plot's airside edge carry the contact stands; a size opens the middle TERMINALS[kind][size].edge of them (a small
  // terminal half, a medium two more, a large all). Pure geometry on the terminal's own fields (no `game`: an old save's migration uses it too).
  // the size whose part of the edge is open now: null while a new terminal is built (no aircraft comes to it), the old size while it grows
  edgeSize(t) { return t.build ? (t.build.from !== undefined ? t.build.from : null) : t.size; },
  edgeLen(t) { return t.dir === 0 || t.dir === 2 ? t.w : t.h; },
  // the place of tile (x, y) along the airside edge of terminal t (0 … edgeLen − 1), −1 when it is not on that edge
  edgePos(t, x, y) {
    const d = t.dir;
    if (d === 0 || d === 2) return y === (d === 0 ? t.y - 1 : t.y + t.h) && x >= t.x && x < t.x + t.w ? x - t.x : -1;
    return x === (d === 3 ? t.x - 1 : t.x + t.w) && y >= t.y && y < t.y + t.h ? y - t.y : -1;
  },
  // the tiles of the edge open at a size: [from, to) along it, the middle ones
  edgeSpan(t, size) {
    if (size === null || size === undefined) return [0, 0];
    const L = this.edgeLen(t), n = Math.min(L, TERMINALS[t.kind][size].edge || L), a = Math.floor((L - n) / 2);
    return [a, a + n];
  },
  edgeOpenAt(t, pos, size) { const [a, z] = this.edgeSpan(t, size); return pos >= a && pos < z; },
  // the smallest size whose edge takes the place `pos` (0 small … 2 large)
  edgeSizeFor(t, pos) { for (let s = 0; s < 2; s++) if (this.edgeOpenAt(t, pos, s)) return s; return 2; },
  // the terminal card's line: { open (places open now), all, size (the size open now, null while built), next (places at the next size), nextSize }
  edgeInfo(t) {
    const L = this.edgeLen(t), now = this.edgeSize(t), span = (s) => { const [a, z] = this.edgeSpan(t, s); return z - a; };
    const nextSize = t.size < 2 ? t.size + 1 : null;
    return { open: now === null ? 0 : span(now), all: L, size: now, next: nextSize === null ? null : span(nextSize), nextSize };
  },
  // the most of each it can have now: { counters, lanes, booths }
  max(b) {
    const d = TERMINALS[b.kind][b.size], k = refitK(b);
    return { counters: Math.round(d.counters * k), lanes: Math.round(d.security * k), booths: Math.round(d.passportMax * k) };
  },
  // the terminal's desks and shop places, made or grown to its size (half installed; low-cost booths none at first)
  ensure(b) {
    const m = this.max(b), d = TERMINALS[b.kind][b.size];
    if (!b.desks) b.desks = { counters: 0, lanes: 0, booths: 0, size: -1 };
    if (b.desks.size !== b.size) {
      b.desks.counters = Math.max(b.desks.counters, Math.ceil(m.counters / 2));
      b.desks.lanes = Math.max(b.desks.lanes, Math.ceil(m.lanes / 2));
      b.desks.booths = Math.max(b.desks.booths, Math.ceil(d.passport / 2));
      b.desks.size = b.size;
    }
    if (!Array.isArray(b.shops)) b.shops = [];
    while (b.shops.length < d.shops) b.shops.push(null);
    return b;
  },
  // installed and usable now: a growing terminal runs at half capacity
  installed(b, what) { this.ensure(b); return b.desks[what] || 0; },
  usable(b, what) {
    // session 4: Safety closed this terminal's security (sim/meters.js) — one lane stays, slow
    if (what === 'lanes' && game.safety && game.safety.closed && Meters.closedTerm(b.id)) return Math.min(1, this.installed(b, what));
    const n = this.installed(b, what);
    return this.growing(b) ? Math.ceil(n / 2) : n;
  },
  // what is open today
  state(b) {
    const d = game.day;
    if (!d.terms[b.id]) {
      d.terms[b.id] = { open: { counters: 0, lanes: 0, booths: 0 }, q: { checkin: [], security: [], passport: [], claim: [] }, bags: [], airside: 0 };
      for (const k of DESK_KINDS) d.terms[b.id].open[k] = Math.min(OPEN_AT_DAWN[k], this.usable(b, k));
    }
    return d.terms[b.id];
  },
  open(b, what) { return game.day ? Math.min(this.state(b).open[what], this.usable(b, what)) : 0; },
  setOpen(b, what, n) {
    const s = this.state(b), was = s.open[what];
    s.open[what] = clamp(Math.round(n), 0, this.usable(b, what));
    if (s.open[what] !== was) GameEvents.emit('counterOpened', { b, what, open: s.open[what], was });
    return s.open[what] !== was;
  },
  // passport control: an international terminal always has it; a low-cost one once booths are installed
  hasPassport(b) { return b.kind === 'intl' || (b.kind === 'lcc' && this.installed(b, 'booths') > 0); },

  // ── which terminal a flight uses ──
  // the kinds an airline may use, its own first (SPEC.md › Kinds)
  kindsFor(alId) {
    const k = Airlines.termKind(alId);
    if (!k) return [];
    if (k === 'dom') return ['dom', 'intl'];
    if (k === 'lcc') return ['lcc', 'dom', 'intl'];
    return ['intl'];
  },
  // the terminal building for an airline here → { b, fallback } or null (none fits: an international flight with no
  // passport control anywhere)
  forAirline(alId) {
    const intl = Airlines.intl(alId), own = Airlines.termKind(alId), kinds = this.kindsFor(alId);
    // (round 9 · 1) an airline keeps the terminal it flies from while that one still fits it (working, one of its kinds, passport control when it needs it):
    // one moved to another kind because its own was short used to be pulled back the next month and pushed out again, every month (137 moves in 100 months);
    // it goes back to its own kind only through Airlines.moveHome, once a terminal of that kind has room
    const al = game.airlines[alId], cur = al && al.term && run.byId.get(al.term);
    if (cur && cur.type === 'terminal' && Construction.working(cur) && kinds.indexOf(cur.kind) >= 0 && (!intl || this.hasPassport(cur))) return { b: cur, fallback: cur.kind !== own };
    for (const kind of kinds) {
      const list = this.list().filter((b) => b.kind === kind && (!intl || this.hasPassport(b)));
      if (list.length) {
        // several of one kind: the one with the fewest airlines in it
        const load = (b) => Object.keys(game.airlines).filter((id) => game.airlines[id].term === b.id).length;
        list.sort((a, b) => load(a) - load(b) || a.id - b.id);
        const keep = game.airlines[alId] && list.find((b) => b.id === game.airlines[alId].term);
        return { b: keep || list[0], fallback: kind !== own };
      }
    }
    return null;
  },

  // ── buying desks ──
  buyCheck(b, what) {
    if (!b || b.type !== 'terminal' || DESK_KINDS.indexOf(what) < 0) return { ok: false, reason: tr('No such thing'), cost: 0 };
    this.ensure(b);
    const cost = Math.round(DESK_PRICE[what] * priceMul());
    if (b.desks[what] >= this.max(b)[what]) return { ok: false, reason: tr('Already at the most'), cost };
    if (b.build && b.build.from === undefined) return { ok: false, reason: tr('Wait until it is built'), cost };
    if (game.money < cost) return { ok: false, reason: tr('Not enough money'), cost };
    return { ok: true, reason: null, cost };
  },

  // (round 6 · group 5: "Buy 10" / "Buy all" instead of 40 clicks) what buying `count` more of a desk kind comes to, without buying: count is a number or
  // Infinity (all). → { ok (at least one can be bought), n (how many the money and the terminal's limit allow), wanted (the count asked, or what is left
  // for "all"), room (still to buy up to the limit), unit, cost (of the n), rest (what the wanted ones that are not bought cost), stop: null | 'money' | 'max' |
  // 'build' | 'no', reason, left (how many the money did not reach) }. The price of a desk is the same for each (DESK_PRICE × the country's prices), so the sums are exact.
  buyPlan(b, what, count) {
    if (!b || b.type !== 'terminal' || DESK_KINDS.indexOf(what) < 0) return { ok: false, n: 0, wanted: 0, room: 0, unit: 0, cost: 0, rest: 0, stop: 'no', reason: tr('No such thing') };
    this.ensure(b);
    const unit = Math.round(DESK_PRICE[what] * priceMul()), room = Math.max(0, this.max(b)[what] - b.desks[what]);
    const ask = count === undefined || count === Infinity ? room : Math.max(0, Math.floor(count));
    const out = { ok: false, n: 0, wanted: ask, room, unit, cost: 0, rest: 0, left: 0, stop: null, reason: null };
    if (b.build && b.build.from === undefined) return Object.assign(out, { stop: 'build', rest: ask * unit, reason: tr('Wait until it is built') });
    if (room <= 0) return Object.assign(out, { stop: 'max', reason: tr('Already at the most') });
    const can = unit > 0 ? Math.max(0, Math.floor(Math.max(0, game.money) / unit)) : room;
    out.n = Math.min(ask, room, can);
    out.cost = out.n * unit;
    out.left = Math.min(ask, room) - out.n;                  // the ones the terminal could still take but the money did not reach …
    out.rest = out.left * unit;                              // … and what they cost
    // what stopped it: the money (the terminal would have taken more), or the terminal's limit (the count asked was more than what is left)
    out.stop = out.n >= ask ? null : can < Math.min(ask, room) ? 'money' : 'max';
    out.ok = out.n > 0;
    if (!out.ok) out.reason = out.stop === 'money' ? tr('Not enough money') : tr('Already at the most');
    return out;
  },

  // ── shop places and brands ──
  // the size of place i of a terminal: every third a kiosk, in a large terminal every fifth a big one (duty free)
  placeSize(b, i) {
    if (b.kind === 'intl' && i === 0) return 'big';
    if (b.size === 2 && i % 5 === 4) return 'big';
    return i % 3 === 2 ? 'kiosk' : 'unit';
  },
  fits(b, i, brandId) {
    const br = BRANDS[brandId];
    if (!br) return false;
    return BRAND_PLACE_SIZES.indexOf(br.size) <= BRAND_PLACE_SIZES.indexOf(this.placeSize(b, i));
  },
  // the brand's name as the player reads it: a chain's own spelling, never translated; a generic local business (BRANDS `generic`) is named by tr()
  brandName(id) { const br = BRANDS[id]; return !br ? '' : br.generic ? tr(br.name) : br.name; },
  // (round 6 · group 6) a brand may be here at all: in this country, the size fits, duty free only where passengers fly abroad (the places already let are not looked at)
  brandAllowed(b, i, brandId) {
    const br = BRANDS[brandId];
    if (!br) return false;
    if (br.countries !== 'all' && br.countries.indexOf(game.country) < 0) return false;
    if (br.fit === 'intl' && !this.hasPassport(b)) return false;
    return this.fits(b, i, brandId);
  },
  // a brand may open here: allowed, and not already in this terminal (a generic local business may be in it any number of times)
  brandOk(b, i, brandId) {
    if (!this.brandAllowed(b, i, brandId)) return false;
    if (BRANDS[brandId].generic) return true;
    this.ensure(b);
    return !b.shops.some((x, k) => x === brandId && k !== i);
  },
  // the brands that may open in place i, the best earners first (by what each would bring a month here: its rent and the spending of the passengers the terminal has, or would
  // have by its kind: brandValue); the generic local businesses only when `generic` asks for them
  brandsFor(b, i, generic) {
    const v = {};
    const list = Object.keys(BRANDS).filter((id) => (generic || !BRANDS[id].generic) && this.brandOk(b, i, id));
    for (const id of list) v[id] = this.brandValue(b, i, id);
    return list.sort((x, y) => v[y] - v[x] || (x < y ? -1 : 1));
  },
  // (round 6 · group 6) the automatic fill only: taking place i with this brand must leave every other free place a different brand of its own (a unit place must not take
  // the last kiosk brands: a kiosk place takes nothing else) — a matching of the free places to the brands that are left
  leavesRoom(b, i, brandId) {
    const used = {};
    for (const x of b.shops) if (x) used[x] = 1;
    used[brandId] = 1;
    const free = [];
    b.shops.forEach((x, k) => { if (!x && k !== i) free.push(k); });
    const cand = free.map((k) => Object.keys(BRANDS).filter((id) => !BRANDS[id].generic && !used[id] && this.brandAllowed(b, k, id)));
    const taken = {};
    const tryPlace = (p, seen) => {
      for (const id of cand[p]) {
        if (seen[id]) continue;
        seen[id] = 1;
        if (!(id in taken) || tryPlace(taken[id], seen)) { taken[id] = p; return true; }
      }
      return false;
    };
    for (let p = 0; p < free.length; p++) if (!tryPlace(p, {})) return false;
    return true;
  },
  // the generic local business for place i (no chain fits it: the country has none left)
  genericFor(b, i) {
    return this.placeSize(b, i) === 'kiosk' ? 'localkiosk' : ['localcafe', 'localfood', 'localshop'][i % 3];
  },
  // the night: a brand asks for each terminal's first free place (one a night) → [{ b, i, brand }]
  fillPlaces(rnd) {
    const out = [];
    for (const b of this.list()) {
      this.ensure(b);
      const i = b.shops.indexOf(null);
      if (i < 0) continue;
      // a chain that leaves the other free places a chain of their own, else any chain that fits, else a local business (round 6 · group 6: a large terminal always fills)
      const all = this.brandsFor(b, i), room = all.filter((id) => this.leavesRoom(b, i, id)), list = room.length ? room : all;
      // the first few best earners, by chance
      const pick = list.length ? list[Math.floor(rnd() * Math.min(3, list.length))] : this.genericFor(b, i);
      b.shops[i] = pick;
      out.push({ b, i, brand: pick });
      GameEvents.emit('brandOpened', { b, place: i, brand: pick });
    }
    return out;
  },
  // ── (round 6 · group 6) who spends what: no brand is the best one everywhere ──
  // the segment of a flight: dom (domestic), lcc (domestic leisure), intl (abroad), charter (abroad, leisure)
  segOf(intl, leisure) { return intl ? (leisure ? 'charter' : 'intl') : (leisure ? 'lcc' : 'dom'); },
  tierOf(id) { return BRAND_TIERS.budget.indexOf(id) >= 0 ? 'budget' : BRAND_TIERS.premium.indexOf(id) >= 0 ? 'premium' : 'mid'; },
  // the country a chain comes from (a brand of one country is its own), or null
  homeOf(id) { const br = BRANDS[id]; return BRAND_HOME[id] || (Array.isArray(br.countries) && br.countries.length === 1 ? br.countries[0] : null); },
  popOf(id) { return (BRAND_POP[id] && BRAND_POP[id][game.country]) || 1; },
  // × a brand's spend in place i of terminal b for the passengers of a segment: its tier and the crowd (the segment, the terminal's size), a chain of this country or a foreign one,
  // the kind of shop, how popular the chain is in this country, a place bigger than the brand's own size (a kiosk brand in a shop place wastes it)
  brandK(b, i, id, seg) {
    const br = BRANDS[id];
    if (br.kind === 'dutyfree') return BRAND_NORM * this.popOf(id) * Math.pow(BRAND_WASTE_K, Math.max(0, BRAND_PLACE_SIZES.indexOf(this.placeSize(b, i)) - BRAND_PLACE_SIZES.indexOf(br.size)));
    const tier = this.tierOf(id), home = this.homeOf(id) === game.country;
    const waste = Math.max(0, BRAND_PLACE_SIZES.indexOf(this.placeSize(b, i)) - BRAND_PLACE_SIZES.indexOf(br.size));
    return BRAND_NORM * BRAND_TIER_K[tier][seg] * (home ? BRAND_HOME_K[seg] : BRAND_FOREIGN_K[seg]) * BRAND_KIND_K[br.kind][seg] * BRAND_SIZE_K[tier][b.size] * this.popOf(id) * Math.pow(BRAND_WASTE_K, waste);
  },
  // × SHOP_SPEND that brand `id` in place i draws from one departing passenger of a flight (intl, leisure) at full free time; `season` false: the family months' extra is averaged over the year
  brandSpend(b, i, id, intl, leisure, season) {
    const br = BRANDS[id];
    if (br.fit === 'intl' && !intl) return 0;
    let s = br.spend;
    if (br.fit === 'business' && !leisure) s *= 1.3;
    if (br.fit === 'leisure' && leisure) s *= 1.4;
    if (br.fit === 'family') s *= season === false ? 1 + 0.5 * FAMILY_MONTHS.length / MONTHS_PER_YEAR : FAMILY_MONTHS.indexOf(Calendar.of().m) >= 0 ? 1.5 : 1;
    return s * this.brandK(b, i, id, this.segOf(intl, leisure));
  },
  // × SHOP_SPEND for a departing passenger of a terminal at full free time: 1 for the terminal's own cafés, plus every
  // brand's spend for the passengers it draws (a second brand of a kind shares them)
  // (round 5 · group 2: `shops` asks it for another set of brands, the card's "what this one would add"; round 6 · group 6: `f.leisure` may stand for the airline's, the place
  // and the crowd count: brandSpend)
  spendK(b, f, shops) {
    this.ensure(b);
    const leisure = f ? (f.leisure !== undefined ? !!f.leisure : Airlines.leisure(f.al)) : false, intl = !!(f && f.intl);
    let k = 1;
    const seen = {};
    (shops || b.shops).forEach((id, i) => {
      if (!id) return;
      const br = BRANDS[id], s = this.brandSpend(b, i, id, intl, leisure);
      if (br.fit === 'intl' && !intl) return;
      seen[br.kind] = (seen[br.kind] || 0) + 1;
      k += s * Math.pow(BRAND_SAME_KIND, seen[br.kind] - 1);
    });
    return k * TERMINAL_KINDS[b.kind].shops;
  },
  // the passengers a day of terminal b by kind of flight, for ranking the brands: the played day's or this month's schedule (flowOf), or, with no flights yet, what its kind would have
  // → [{ intl, leisure, pax }]
  valueFlow(b) {
    const out = [];
    for (const { f, pax } of this.flowOf(b)) out.push({ intl: !!f.intl, leisure: Airlines.leisure(f.al), pax });
    if (out.length) return out;
    const n = TERMINALS[b.kind][b.size].paxHour * BRAND_PAX_PER_HOUR;
    const mix = b.kind === 'dom' ? [[false, false, 1]] : b.kind === 'intl' ? [[true, false, 0.65], [true, true, 0.35]] : [[false, true, 0.65], [true, true, 0.35]];
    return mix.map(([intl, leisure, share]) => ({ intl, leisure, pax: n * share }));
  },
  // what brand `id` in place i is worth a month (money, against an empty place): its rent and what its customers add to the takings — the same sums as brandMoney, over valueFlow and with the
  // family months averaged, so the list's order does not change with the season
  brandValue(b, i, id) {
    this.ensure(b);
    const w = SHOP_SPEND * this.freeAvg() * countryDef().price * DAYS_PER_MONTH * TERMINAL_KINDS[b.kind].shops;
    let s = 0;
    for (const x of this.valueFlow(b)) s += x.pax * this.brandSpend(b, i, id, x.intl, x.leisure, false);
    return BRANDS[id].rent * countryDef().price + s * w;
  },
  // (round 6 · group 6) why this brand does well (or badly) here, in a few words for the brand list: the strongest of what sets it apart for the terminal's main crowd, or ''
  brandNote(b, i, id) {
    const br = BRANDS[id], flow = this.valueFlow(b), by = {};
    for (const x of flow) { const sg = this.segOf(x.intl, x.leisure); by[sg] = (by[sg] || 0) + x.pax; }
    const seg = Object.keys(by).sort((a, c) => by[c] - by[a])[0], tier = this.tierOf(id), home = this.homeOf(id) === game.country, pop = this.popOf(id);
    if (br.kind === 'dutyfree') return tr('Duty free: only international passengers buy here');
    if (home && (seg === 'dom' || seg === 'lcc')) return tr('A chain of this country: the passengers know it');
    if (pop >= 1.15) return tr('A favourite in this country');
    if (tier === 'premium' && (seg === 'intl' || seg === 'charter')) return tr('Premium: international passengers spend more');
    if (tier === 'budget' && (seg === 'lcc' || seg === 'charter')) return tr('Cheap and quick: low-cost passengers like it');
    if (tier === 'premium' && (seg === 'lcc' || seg === 'charter')) return tr('Premium: low-cost passengers spend less here');
    if (tier === 'budget' && seg === 'intl') return tr('Cheap and quick: international passengers spend less here');
    if (!home && pop <= 0.85) return tr('Not a favourite in this country');
    if (br.kind === 'shop' && (seg === 'intl' || seg === 'charter')) return tr('Gifts and souvenirs: travellers buy them');
    return '';
  },
  // the brands' rent a month, every terminal (× the country's price level)
  rent() {
    let r = 0;
    for (const b of this.list()) { this.ensure(b); for (const id of b.shops) if (id) r += BRANDS[id].rent; }
    return r * countryDef().price;
  },
  // ── what the shops and the charges are worth (round 5 · group 2: the terminal card tells it in money a month) ──
  // the share of the shopping time (SHOP_MINUTES_FULL) a departing passenger has had, measured in the last played day
  freeAvg() { return game.stats && game.stats.shopFree > 0 ? game.stats.shopFree : SHOP_FREE_DEFAULT; },
  // the card asks every 0.3 s: what it works out is kept until the day moves on half an hour, a building, a charge level or a brand changes
  memo(tag, fn) {
    const key = game.month + ':' + game.phase + ':' + Math.floor(game.clock / 30) + ':' + game.buildings.length + ':' + JSON.stringify(game.charges) + ':' +
      game.buildings.map((b) => (b.shops ? b.shops.join(',') : '')).join('|');
    const c = run.moneyMemo || (run.moneyMemo = {});
    if (c.key !== key) { c.key = key; c.v = {}; }
    return tag in c.v ? c.v[tag] : (c.v[tag] = fn());
  },
  // the passengers of a terminal's flights a day (the played day's, or the schedule this month would have): [{ f, pax }]
  flowOf(b) {
    return this.memo('flow:' + b.id, () => this.flowNow(b));
  },
  flowNow(b) {
    return Market.flights().filter((f) => f.term === b.id && f.booked > 0 && f.st !== 'diverted' && f.st !== 'cancelled').map((f) => ({ f, pax: f.booked }));
  },
  // the airport's takings a month from the passengers' spending in terminal b with the brands `shops` (default: the ones in it): what its own cafés and the brands
  // earn together (× spendK for every flight), at the free time the last day measured
  spendMonth(b, shops) {
    const w = SHOP_SPEND * this.freeAvg() * countryDef().price * DAYS_PER_MONTH;
    let s = 0;
    for (const { f, pax } of this.flowOf(b)) s += pax * w * this.spendK(b, f, shops);
    return s;
  },
  // what the brand `brandId` (null: none) in place i brings a month against an empty place: { rent (paid by the tenant to the airport), spend (what its passengers
  // add to the airport's takings), total }. The airport pays nothing for a brand: no fit-out, no staff, no upkeep (the place is part of the terminal).
  brandMoney(b, i, brandId) {
    return this.memo('brand:' + b.id + ':' + i + ':' + brandId, () => this.brandMoneyNow(b, i, brandId));
  },
  brandMoneyNow(b, i, brandId) {
    this.ensure(b);
    if (!brandId || !BRANDS[brandId]) return { rent: 0, spend: 0, total: 0 };
    const empty = b.shops.slice(), full = b.shops.slice();
    empty[i] = null; full[i] = brandId;
    const rent = BRANDS[brandId].rent * countryDef().price, spend = this.spendMonth(b, full) - this.spendMonth(b, empty);
    return { rent: Math.round(rent), spend: Math.round(spend), total: Math.round(rent + spend) };
  },
  // all the brands of a terminal: { rent, spend (their part of the takings), cafes (the takings the terminal's own cafés would make without any brand), places, filled }
  shopsMoney(b) {
    this.ensure(b);
    let rent = 0, filled = 0;
    for (const id of b.shops) if (id) { rent += BRANDS[id].rent; filled++; }
    rent *= countryDef().price;
    const all = this.spendMonth(b), none = this.spendMonth(b, []);
    return { rent: Math.round(rent), spend: Math.round(all - none), cafes: Math.round(none), places: b.shops.length, filled, pax: Math.round(this.flowOf(b).reduce((s, x) => s + x.pax, 0)) };
  },
  // the charges of a terminal kind at each level, for its card: what a month's fees come to (the landing, passenger and security fees of the flights of that kind's terminals — not the
  // shops, the parking, the stand fees or the fuel, which no level touches), the demand (Market.attract: the average of the kinds' levels), the airlines' mood and the mood a new
  // airline starts with → { kind, level, flights, pax, fees: { level: a month }, perPax, per: { type, fee }, steps: [{ level, fees, feesPct, demandPct, demandPax, mood, start }], moodNow }
  chargeInfo(kind) { return this.memo('charge:' + kind, () => this.chargeInfoNow(kind)); },
  chargeInfoNow(kind) {
    const level = game.charges[kind], M = DAYS_PER_MONTH, price = countryDef().price, K = TERMINAL_KINDS[kind].fees;
    const flights = Market.flights().filter((f) => { const b = f.term && run.byId.get(f.term); return b && b.kind === kind && f.st !== 'diverted' && f.st !== 'cancelled'; });
    // (round 9 · 2: each flight pays its own airline kind's base fee, Flights.feeKind)
    const base = (f) => { const A = AIRCRAFT[f.type]; return (A.mtow * LANDING_FEE_PER_T + f.booked * (PAX_FEE + SECURITY_FEE) + (f.freight || 0) * CARGO_FEE_PER_T) * TERMINAL_KINDS[Flights.feeKind(f)].fees * Airlines.feeK(f.al) * price * M; };
    let sum = 0, pax = 0;
    for (const f of flights) { sum += base(f); pax += f.booked; }
    const fees = {};
    for (const lv of CHARGE_ORDER) fees[lv] = Math.round(sum * CHARGE_LEVELS[lv]);
    const a320 = AIRCRAFT.a320;
    // the airlines that fly from this kind of terminal, by their flights
    const own = Airlines.flying().filter((id) => { const t = Terminal.forAirline(id); return t && t.b.kind === kind && game.airlines[id].flights > 0; });
    const wgt = (id) => game.airlines[id].flights;
    const wsum = own.reduce((s, id) => s + wgt(id), 0) || 1;
    const avg = (fn) => own.reduce((s, id) => s + fn(id) * wgt(id), 0) / wsum;
    const moodNow = own.length ? Math.round(avg((id) => game.airlines[id].mood)) : null;
    const dem = Market.demand().total, att = Market.attract();
    const step = (lv) => {
      const over = Object.assign({}, game.charges); over[kind] = lv;
      const ratio = att > 0 ? Market.attract(over) / att : 1;
      return { level: lv, fees: fees[lv] - fees[level], feesPct: Math.round((CHARGE_LEVELS[lv] / CHARGE_LEVELS[level] - 1) * 100),
        demandPct: Math.round((ratio - 1) * 100), demandPax: Math.round(dem * (ratio - 1)),
        mood: own.length ? Math.round(avg((id) => Airlines.chargeMood(id, lv) - Airlines.chargeMood(id, level))) : Math.round((CHARGE_MOOD[lv] - CHARGE_MOOD[level]) * 3),
        start: Math.round(MOOD_START.accept + (CHARGE_MOOD[lv] || 0) * (own.length ? avg((id) => Airlines.temper(id).charges) : 1) * 2) };
    };
    const i = CHARGE_ORDER.indexOf(level), steps = [];
    if (i > 0) steps.push(step(CHARGE_ORDER[i - 1]));
    if (i < CHARGE_ORDER.length - 1) steps.push(step(CHARGE_ORDER[i + 1]));
    // (round 7 · Д+Е, rule 9) every level side by side for the card's and Money's table: the current one with zeros
    const all = CHARGE_ORDER.map(step);
    return { kind, level, flights: flights.length, pax: Math.round(pax), fees, all, perPax: Math.round((PAX_FEE + SECURITY_FEE) * K * CHARGE_LEVELS[level] * price),
      per: { type: a320.name, fee: Math.round(a320.mtow * LANDING_FEE_PER_T * K * CHARGE_LEVELS[level] * price) }, steps, moodNow, airlines: own.length };
  },
  // the kids' favourites in a terminal: Passengers points
  kidsBonus(b) {
    this.ensure(b);
    return b.shops.filter((id) => id && (BRANDS[id].kind === 'kids' || BRANDS[id].fit === 'family')).length;
  },

  // ── the crowds the renderer draws ── { checkin, security, passport, claim, airside } people now, and the waits
  crowd(b) {
    if (!game.day || !game.day.terms[b.id]) return { checkin: 0, security: 0, passport: 0, claim: 0, airside: 0, waits: { checkin: 0, security: 0, passport: 0 } };
    const s = game.day.terms[b.id], sum = (q) => q.reduce((a, c) => a + c[1], 0);
    const cap = (n) => Math.min(CROWD_MAX, Math.round(n));
    return {
      checkin: cap(sum(s.q.checkin)), security: cap(sum(s.q.security)), passport: cap(sum(s.q.passport)), claim: cap(sum(s.q.claim)),
      airside: cap(s.airside),
      waits: { checkin: Passengers.wait(b, 'checkin'), security: Passengers.wait(b, 'security'), passport: Passengers.wait(b, 'passport') }
    };
  }
};
