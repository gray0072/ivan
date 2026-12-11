'use strict';

// Sky Hub — the terminals at work (SPEC.md › Терминалы): which terminal a flight uses (its airline's kind, else the
// fallback of SPEC.md › Виды: a low-cost flight from a domestic or international terminal, a domestic one from an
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
  // the kinds an airline may use, its own first (SPEC.md › Виды)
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
    const intl = Airlines.intl(alId), own = Airlines.termKind(alId);
    for (const kind of this.kindsFor(alId)) {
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
  // a brand may open here: in this country, the size fits, not already in this terminal, duty free only where
  // passengers fly abroad
  brandOk(b, i, brandId) {
    const br = BRANDS[brandId];
    if (!br) return false;
    if (br.countries !== 'all' && br.countries.indexOf(game.country) < 0) return false;
    if (br.fit === 'intl' && !this.hasPassport(b)) return false;
    if (!this.fits(b, i, brandId)) return false;
    this.ensure(b);
    return !b.shops.some((x, k) => x === brandId && k !== i);
  },
  // the brands that may open in place i, the best earners first
  brandsFor(b, i) {
    return Object.keys(BRANDS).filter((id) => this.brandOk(b, i, id)).sort((x, y) => BRANDS[y].spend - BRANDS[x].spend || (x < y ? -1 : 1));
  },
  // the night: a brand asks for each terminal's first free place (one a night) → [{ b, i, brand }]
  fillPlaces(rnd) {
    const out = [];
    for (const b of this.list()) {
      this.ensure(b);
      const i = b.shops.indexOf(null);
      if (i < 0) continue;
      const list = this.brandsFor(b, i);
      if (!list.length) continue;
      // a local chain or an international one: the first few best earners, by chance
      const pick = list[Math.floor(rnd() * Math.min(3, list.length))];
      b.shops[i] = pick;
      out.push({ b, i, brand: pick });
      GameEvents.emit('brandOpened', { b, place: i, brand: pick });
    }
    return out;
  },
  // × SHOP_SPEND for a departing passenger of a terminal at full free time: 1 for the terminal's own cafés, plus every
  // brand's spend for the passengers it draws (a second brand of a kind shares them)
  spendK(b, f) {
    this.ensure(b);
    const leisure = f && Airlines.leisure(f.al), intl = f && f.intl, m = Calendar.of().m;
    let k = 1;
    const seen = {};
    for (const id of b.shops) {
      if (!id) continue;
      const br = BRANDS[id];
      if (br.fit === 'intl' && !intl) continue;
      let s = br.spend;
      if (br.fit === 'business' && !leisure) s *= 1.3;
      if (br.fit === 'leisure' && leisure) s *= 1.4;
      if (br.fit === 'family' && FAMILY_MONTHS.indexOf(m) >= 0) s *= 1.5;
      seen[br.kind] = (seen[br.kind] || 0) + 1;
      k += s * Math.pow(BRAND_SAME_KIND, seen[br.kind] - 1);
    }
    return k * TERMINAL_KINDS[b.kind].shops;
  },
  // the brands' rent a month, every terminal (× the country's price level)
  rent() {
    let r = 0;
    for (const b of this.list()) { this.ensure(b); for (const id of b.shops) if (id) r += BRANDS[id].rent; }
    return r * countryDef().price;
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
