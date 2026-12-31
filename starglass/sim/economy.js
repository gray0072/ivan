'use strict';

// Starglass — the stocks of the two sides: income, prices, the market. Every refusal is { ok:false, why, params, go }.

const Economy = {
  // × the Regent's income, growth, start stock and piles: the difficulty's, or the mission's own for a level (regent.share in its map)
  // a heroine who comes without a satchel (G.fresh) may meet a weaker one: regent.fresh of the map, a part of that
  share(mission = G.mission, difficulty = G.difficulty, fresh = G.fresh) { const { share: own, fresh: part } = MISSIONS[mission].regent || {}; return ((own && own[difficulty]) || DIFFICULTY[difficulty].regent) * ((fresh && part && part[difficulty]) || 1); },
  stock(side) { return G.sides[side].stock; },
  give(side, what, times = 1) { const s = this.stock(side); for (const r in what) s[r] = Math.max(0, Math.round((s[r] || 0) + what[r] * times)); },
  // what is missing for a price: { gold: 300 } or null
  short(side, cost, times = 1) {
    const s = this.stock(side), out = {};
    for (const r in cost) if (cost[r] * times > (s[r] || 0)) out[r] = Math.ceil(cost[r] * times - (s[r] || 0));
    return Object.keys(out).length ? out : null;
  },
  pay(side, cost, times = 1) {
    if (this.short(side, cost, times)) return false;
    this.give(side, cost, -times);
    return true;
  },
  // the refusal for a price: names the first thing missing; `all` has every one; go = where it can be had
  refuse(side, short) {
    const res = Object.keys(short)[0], market = G.castles.find((c) => c.side === side && c.built.market);
    return { ok: false, why: 'You need {n} more {res}.', params: { n: short[res], res: RES[res].name, all: short },
      go: market && res !== 'gold' ? { screen: 'market', castle: market.id, res } : { screen: 'map', find: 'mine', res } };
  },

  mineGives(o) {
    const r = RES[o.res], weeks = Math.min(STREAK_MAX, Math.floor((G.day - (o.lit || 1)) / WEEK));
    return r.mine + r.streak * Math.max(0, weeks);
  },
  // a day's income with its sources (the HUD's card shows them): { total: {res:n}, from: [{ kind, id, res, n }] }
  income(side) {
    const from = [], total = {};
    const put = (kind, id, res, n) => { if (n) { from.push({ kind, id, res, n }); total[res] = (total[res] || 0) + n; } };
    for (const c of G.castles) if (c.side === side) put('castle', c.id, 'gold', Castles.gold(c));
    for (const id in G.objects) { const o = G.objects[id]; if (o.t === 'mine' && o.owner === side) put('mine', id, o.res, this.mineGives(o)); }
    for (const h of G.heroes) if (h.side === side) put('hero', h.id, 'gold', Heroes.gold(h));
    // a map may also cut his income alone (regent.incomePart: two castles would give him too much)
    if (side === 'regent') { const k = this.share() * (((MISSIONS[G.mission].regent || {}).incomePart || {})[G.difficulty] || 1); for (const r in total) total[r] = Math.round(total[r] * k * 100) / 100; }
    return { total, from };
  },
  // the Regent's part of a rare thing below one is kept for the next day (stock.rest)
  daily(side) {
    const { total } = this.income(side), S = G.sides[side];
    S.rest = S.rest || {};
    for (const r in total) {
      const n = total[r] + (S.rest[r] || 0), whole = Math.floor(n + 1e-9);
      S.rest[r] = Math.round((n - whole) * 100) / 100;
      S.stock[r] = (S.stock[r] || 0) + whole;
    }
    return total;
  },

  markets(side) { return G.castles.filter((c) => c.side === side && c.built.market).length ? G.castles.filter((c) => c.side === side).length : 0; },
  // how much of `to` one gets for n of `from`
  quote(side, from, to, n) {
    const rate = MARKET_RATE[Math.min(this.markets(side), MARKET_RATE.length - 1)];
    return Math.floor(n * RES[from].worth * rate / RES[to].worth);
  },
  trade(side, from, to, n) {
    if (!this.markets(side)) return { ok: false, why: 'You have no {name} yet.', params: { name: BUILDINGS.market.name }, go: { screen: 'castle', build: 'market' } };
    if (from === to || !RES[from] || !RES[to] || !(n > 0)) return { ok: false, why: 'Choose two different resources.', params: {}, go: { screen: 'market' } };
    const got = this.quote(side, from, to, n);
    if (got < 1) {
      const least = Math.ceil(RES[to].worth / RES[from].worth / MARKET_RATE[Math.min(this.markets(side), MARKET_RATE.length - 1)]);
      return { ok: false, why: 'For one {to} the market wants {n} {from}.', params: { to: RES[to].name, from: RES[from].name, n: least }, go: { screen: 'market', res: from } };
    }
    const cost = { [from]: n };
    const short = this.short(side, cost);
    if (short) return this.refuse(side, short);
    this.pay(side, cost);
    this.give(side, { [to]: got });
    return { ok: true, got };
  }
};
