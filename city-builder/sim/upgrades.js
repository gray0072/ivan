'use strict';

// City Builder — "What can be upgraded now" (session G3, spec/plan-3-last-stretch.md § 6): the levels the city could buy, each with what
// the month would bring for it, the best bargain first. No DOM: ui/upgrades.js draws the card. The figures are those of whatIf()
// (sim/wayout.js), the month's own formulas asked about a level that is given and taken back at once; that counts the whole city once for
// every row, so the list is made when the card opens and when a month ends, never in a frame.

// how much a building needs its next level, to pick one of many alike: how full a service is, the homes in a factory's smoke, an office
// whose desks a university fills
function needOf(b) {
  const s = serviceOf.get(b), d = def(b);
  return s ? s.visitors / s.serves : d.wantsUni ? uniMap[idx(b.x, b.y)] : d.effect && d.effect.happy < 0 ? homesInReach(b).length : 0;
}
// The candidates: one for each kind and level, the building of it that needs it the most: [{ b, up: its next level, n: how many there are }]
function upgradable() {
  updateEffects();
  const by = new Map();
  for (const b of city.buildings) {
    const up = b.type === 'worldFair' ? null : nextLevelOf(b);         // (the fair has a card of its own)
    if (!levelOpen(up) || b.ruin || b.damaged || b.fire || b.closed) continue;
    const key = b.type + b.up, need = needOf(b), had = by.get(key);
    if (!had) by.set(key, { b, up, n: 1, need });
    else { had.n++; if (need > had.need) { had.b = b; had.need = need; } }
  }
  return [...by.values()];
}
// What a candidate brings: { b, up, n, price, draw (newcomers a month), month ($ a month), work (jobs), glad (homes happier), towers
// (apartment blocks that may become towers), pay (months until it has paid for itself) }
function upgradeRow({ b, up, n }) {
  const w = whatIf(setLevel(b, (b.up || 0) + 1)), towers = up.towers ? towersAt(b.x, b.y, b).homes : 0;
  const worth = w.draw * WORTH_NEWCOMER + w.month + towers * WORTH_TOWER;
  return { b, up, n, price: up.price, draw: w.draw, month: w.month, work: w.work, glad: w.glad, towers, pay: worth > 0 ? up.price / worth : Infinity };
}
// the best bargain first; what brings nothing is left out
function sortUpgrades(rows) { return rows.filter((r) => r.pay < Infinity).sort((p, q) => p.pay - q.pay || p.price - q.price || p.b.id - q.b.id); }
function upgradeList() { return sortUpgrades(upgradable().map(upgradeRow)); }
// is there any level the city may buy? (the Next title card has the button of the list then)
function anyUpgrade() { return city.buildings.some((b) => b.type !== 'worldFair' && !b.ruin && !b.damaged && !b.fire && !b.closed && levelOpen(nextLevelOf(b))); }
// the months until the city has saved for a row at today's balance (0: it can be paid, null: never)
function upgradeWait(r) {
  const short = r.price - boxShare(r.b.type, r.b, r.price) - Math.max(0, city.money), balance = short > 0 ? monthBalance() : 0;
  return short <= 0 ? 0 : balance > 0 ? Math.ceil(short / balance) : null;
}
