'use strict';

// Sky Hub — the money: every payment and income goes through here by kind (the lines of the books), the monthly
// upkeep of what is built (data/buildings.js `upkeep`, a share of its value a year; paved tiles LAYER_UPKEEP) and the
// staff's wages (WAGE_MONTH × the country's wage level), charged at the night, and the history of months. Session 1
// has no income but refunds. Used by sim/actions.js, sim/month.js, sim/cheats.js, ui/ (the HUD, Finance) and the tools.
//
// Kinds — out: build (buildings, paving, embankment, clearing, bulldozer), land (land, houses), upkeep, wages;
//         in:  refund (demolishing), cheat.

const Finance = {
  spend(kind, amount) {
    amount = Math.round(amount);
    if (!amount) return;
    game.money -= amount;
    const o = game.finance.cur.out;
    o[kind] = (o[kind] || 0) + amount;
    GameEvents.emit('money', { money: game.money, delta: -amount, kind });
  },
  earn(kind, amount) {
    amount = Math.round(amount);
    if (!amount) return;
    game.money += amount;
    const o = game.finance.cur.in;
    o[kind] = (o[kind] || 0) + amount;
    GameEvents.emit('money', { money: game.money, delta: amount, kind });
  },

  // staff of one building now (none while it is first being built; a growing terminal keeps its old size's)
  staff(b) {
    if (!Construction.working(b)) return 0;
    let n = b.type === 'terminal' ? TERMINALS[b.kind][b.build && b.build.from !== undefined ? b.build.from : b.size].staff : (BUILDINGS[b.type].staff || 0);
    const ups = BUILDINGS[b.type].upgrades || {};
    for (const k in b.up || {}) if (ups[k]) n += (ups[k].staff || 0) * b.up[k];
    return n;
  },
  // upkeep of one building a month (none before it first opens)
  upkeep(b) {
    if (!Construction.working(b)) return 0;
    return b.value * (BUILDINGS[b.type].upkeep || 0) / MONTHS_PER_YEAR;
  },
  // what the airport costs a month now: { upkeep, wages, staff, total, lines: { type: { count, upkeep, wages } } }
  monthly() {
    const lines = {}, wage = WAGE_MONTH * countryDef().wage;
    let upkeep = 0, wages = 0, staff = 0;
    const line = (k) => (lines[k] = lines[k] || { count: 0, upkeep: 0, wages: 0 });
    for (const b of game.buildings) {
      const u = this.upkeep(b), s = this.staff(b), l = line(b.type);
      l.count++; l.upkeep += u; l.wages += s * wage;
      upkeep += u; wages += s * wage; staff += s;
    }
    const tiles = {};
    for (let i = 0; i < game.layer.length; i++) { const v = game.layer[i]; if (v !== L_NONE && v !== L_HIGHWAY) tiles[v] = (tiles[v] || 0) + 1; }
    for (const v in tiles) {
      const type = LAYER_NAMES[v], u = tiles[v] * BUILDINGS[type].price * priceMul() * LAYER_UPKEEP / MONTHS_PER_YEAR, l = line(type);
      l.count += tiles[v]; l.upkeep += u; upkeep += u;
    }
    for (const k in lines) { lines[k].upkeep = Math.round(lines[k].upkeep); lines[k].wages = Math.round(lines[k].wages); }
    return { upkeep: Math.round(upkeep), wages: Math.round(wages), staff, total: Math.round(upkeep + wages), lines };
  },
  // the night: the month's upkeep and wages are paid, its books go into the history → the closed month
  closeMonth() {
    const m = this.monthly();
    this.spend('upkeep', m.upkeep);
    this.spend('wages', m.wages);
    const cur = game.finance.cur;
    const sum = (o) => Object.values(o).reduce((s, v) => s + v, 0);
    const entry = { month: game.month, in: cur.in, out: cur.out, income: sum(cur.in), spent: sum(cur.out), money: game.money };
    game.finance.history.push(entry);
    if (game.finance.history.length > FINANCE_HISTORY) game.finance.history.splice(0, game.finance.history.length - FINANCE_HISTORY);
    game.finance.cur = { in: {}, out: {} };
    return entry;
  }
};
