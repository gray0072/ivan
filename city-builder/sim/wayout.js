'use strict';

// City Builder — the troubles of a city and the ways out of them (spec/plan-2.md § 7). troubles() says what is wrong now
// (the ⚠ chips of ui/hud.js); wayOut(trouble) works out up to three ways out with their figures, without changing the city;
// takeWay(way) does one of them: the function behind the card's button (ui/wayout.js), the repairs of
// tools/recover-check.js and of the bot. The figures come from the month's own formulas (moneyAt, cityDraw, recount) asked
// about a change that is made and taken back at once (whatIf), so a button cannot promise what the month does not bring.

// ---------- counted at the end of every month ----------
const isEmptyHome = (b) => b.type === 'house' && !b.residents && !b.away && !b.damaged && !b.ruin && !b.fire;
function countTroubles() {
  const st = city.stats;
  let homes = 0, open = 0, sad = 0, waiting = 0;
  for (const b of city.buildings) {
    if (b.type !== 'house') continue;
    homes++;
    if (b.connected) waiting += b.away || 0;     // no road: they left, and a road is what brings them back
    if (isEmptyHome(b)) { if (isOpenHome(b)) open++; else sad++; }
  }
  // homes the newcomers of the next months fill are built ahead, not empty
  const empty = sad + (open * HOUSE_CAPACITY[1] > st.draw * EMPTY_MONTHS ? open : 0);
  city.pops = (city.pops || []).concat(st.population + waiting).slice(-(LEAVING_MONTHS + 1));
  city.emptyMonths = manyEmpty(empty, homes) ? (city.emptyMonths || 0) + 1 : 0;
}
function manyEmpty(empty, homes) { return empty >= EMPTY_HOMES || (empty >= EMPTY_HOMES_SMALL && empty * 2 >= homes); }
// residents who are gone for a reason of their own (the player took their house away, they waited too long): the count of
// those who leave does not see them
function forget(n) { if (n && city.pops) city.pops = city.pops.map((p) => p - n); }

// ---------- what is wrong now ----------
// Order: people who wait for their home come first as soon as one home can be repaired: they pay the taxes that end every other
// trouble, and they do not wait long. Damage nobody waits for comes after what drives the people away.
// The troubles, the most pressing first: { kind, … its figures }. Kinds: debt, loss, rising (a flood is announced), burned, damaged, leaving, empty, helped
function troubles() {
  const out = [], later = [], m = moneyAt(city.tax), balance = m.income - m.expense;
  if (city.money < 0) {
    out.push(balance < 0 ? { kind: 'debt', money: city.money, balance, left: Math.max(1, debtAllowed() - city.debtMonths) }
      : { kind: 'debt', money: city.money, balance, back: balance > 0 ? Math.ceil(-city.money / balance) : 0, slow: savesFor(-city.money) > SLOW_MONTHS });
  } else if (balance < 0) {
    // the people on their way into free homes count: a new street costs money before it brings any
    const coming = Math.min(freeHomes().open, city.stats.draw * 3) * paidTax(city.tax) / 100 * TAX_PER_RESIDENT * DIFFICULTY[city.difficulty].taxMul;
    const months = Math.floor(city.money / -balance) + 1;
    if (balance + coming < 0 && months < LOSS_MONTHS) out.push({ kind: 'loss', money: city.money, balance, months });
  }
  // a flood is announced: what it would damage, the repairs and the people who would have to wait for them
  const wet = city.floodNext ? inDanger() : [];
  if (wet.length) out.push({ kind: 'rising', n: wet.length, homes: wet.filter((b) => b.type === 'house').length, cost: wet.reduce((s, b) => s + repairCost(b), 0), wall: !!wallWay(wet, city.floodNext.reach) });
  const harm = (list, costOf, t) => {
    if (!list.length) return;
    t.wait = longestWait(list);
    const now = t.wait && (list.some((b) => peopleOf(b) && costOf(b) <= city.money) || creditWay(list));
    if (now) out.unshift(t); else (t.wait ? out : later).push(t);
  };
  const burnt = ruins();
  harm(burnt, rebuildCost, { kind: 'burned', n: burnt.length });
  const hurt = damagedBuildings();
  harm(hurt, repairCost, { kind: 'damaged', n: hurt.length, wet: hurt.some((b) => b.wet) });
  // fewer people than three months ago, or homes without a road whose people still wait for one
  const pops = city.pops || [], cut = city.buildings.reduce((n, b) => n + (b.connected || b.ruin || b.damaged ? 0 : b.away || 0), 0);
  let now = city.stats.population, was = now + cut;
  if (pops.length > LEAVING_MONTHS && pops[0] - pops[LEAVING_MONTHS] > was - now) { was = pops[0]; now = pops[LEAVING_MONTHS]; }
  if (was - now >= Math.max(LEAVING_MIN, was * LEAVING_SHARE)) out.push({ kind: 'leaving', was, now });
  if (city.emptyMonths >= EMPTY_MONTHS) {
    const n = city.buildings.filter(isEmptyHome).length;
    if (n) out.push({ kind: 'empty', n });
  }
  out.push(...later);
  if (city.helped && city.helpUntil > city.month) {
    const closed = city.helped.closed.filter((id) => run.byId.has(id) && run.byId.get(id).closed).length;
    const { debt, grant, fewer, months } = city.helped, left = city.helpUntil - city.month;
    if (closed || left === months) out.push({ kind: 'helped', n: closed, left, debt, grant, fewer });
  }
  return out;
}
// people who wait for a repair, and the months the first of them still wait: { people, months } or null
function longestWait(list) {
  let people = 0, months = Infinity;
  for (const b of list) if (waitMonths(b)) { people += b.away; months = Math.min(months, waitMonths(b)); }
  // the homes hit this month: their residents leave at its end
  for (const b of list) if (b.type === 'house' && b.residents) { people += b.residents; months = Math.min(months, RETURN_MONTHS); }
  return people ? { people, months } : null;
}

// ---------- what a change would do ----------
// Makes a change (a function that returns how to take it back), counts the city as the month would, and takes it back.
// → what differs: { month ($ a month), draw (newcomers), happy (points of the average house), sad (houses less happy),
// glad (happier), jobs (work people lose, less than 0, or find), work (the jobs there are), balance (the month's balance then) }
function whatIf(change) {
  refreshStats();
  const st = city.stats, before = moneyAt(city.tax), kept = city.buildings.map((b) => [b.happy, b.workers]);
  const happy0 = averageHappiness();
  city.stats = Object.assign({}, st);
  const back = change();
  recount(true);
  const after = moneyAt(city.tax), happy1 = averageHappiness();
  let sad = 0, glad = 0;
  city.buildings.forEach((b, i) => { if (b.type === 'house' && !b.ruin) { if (b.happy < kept[i][0]) sad++; else if (b.happy > kept[i][0]) glad++; } });
  const out = { month: after.income - after.expense - before.income + before.expense, balance: after.income - after.expense, draw: city.stats.draw - st.draw,
    happy: Math.round(happy1 - happy0), sad, glad, jobs: city.stats.employed - st.employed, work: city.stats.jobs - st.jobs };
  back();
  city.stats = st;
  city.buildings.forEach((b, i) => { b.happy = kept[i][0]; b.workers = kept[i][1]; });
  updateEffects();
  return out;
}
const setClosed = (list, on) => () => { const was = list.map((b) => b.closed); for (const b of list) b.closed = on; return () => list.forEach((b, i) => { b.closed = was[i]; }); };
const setLevel = (b, up) => () => { const was = b.up; b.up = up; return () => { b.up = was; }; };
// a service's crowd (crowdOf) if it had `up` levels
function crowdAt(b, up) { const back = setLevel(b, up)(), c = crowdOf(b); back(); updateEffects(); return c; }
// damaged and burnt buildings whole again, and their people back in them
const setWhole = (list) => () => {
  const was = list.map((b) => [b.damaged, b.ruin, b.closed, b.level, b.residents]);
  for (const b of list) {
    if (b.ruin) { b.level = rebuildLevel(b); b.ruin = b.closed = false; }
    b.damaged = false;
    if (b.type === 'house') b.residents = Math.min(b.residents + (b.away || 0), HOUSE_CAPACITY[b.level]);
  }
  return () => list.forEach((b, i) => { [b.damaged, b.ruin, b.closed, b.level, b.residents] = was[i]; });
};
const setTax = (t) => () => { const was = city.tax; city.tax = t; return () => { city.tax = was; }; };
// sold: gone from the count as a closed building is; the roads leave the upkeep
const setSold = (list, roads) => () => {
  const open = setClosed(list, true)();
  for (const i of roads) city.road[i] = 0;
  return () => { for (const i of roads) city.road[i] = 1; open(); };
};

// ---------- roads nobody needs ----------
// The road tiles that lead to no building that needs one (without the buildings of `gone`): those beside a building and the
// shortest way from the highway to them are needed, the rest are not.
function unusedRoads(gone) {
  const N = MAP_SIZE * MAP_SIZE, from = new Int32Array(N).fill(-2), need = new Uint8Array(N), out = [];
  const start = idx(0, city.highwayY), queue = [start];
  from[start] = -1;
  for (let q = 0; q < queue.length; q++) for (const j of roadNeighbours(queue[q])) if (from[j] === -2) { from[j] = queue[q]; queue.push(j); }
  for (const b of city.buildings) {
    if (!needsRoad(b) || (gone && gone.has(b))) continue;
    for (let i of roadsAround(b)) for (need[i] = 1; from[i] >= 0 && !need[from[i]]; i = from[i]) need[from[i]] = 1;
  }
  for (let i = 0; i < N; i++) if (city.road[i] && !need[i] && !isHighway(i % MAP_SIZE, (i / MAP_SIZE) | 0)) out.push(i);
  return out;
}
const roadValue = (i) => Math.round((city.terrain[i] === T_WATER ? BRIDGE_PRICE : ROAD_PRICE) * ROAD_REFUND);

// ---------- which building the city can best do without ----------
// What closing b costs the city, in newcomers a month: the happiness only it brings to the houses round it, the people
// who come for it, the work. `n`: per type, the places (serves) of its working buildings that reach each tile; a station,
// which is never crowded, counts as one place that is enough for all.
const placesOf = (d) => d.serves || 1;
function reachCounts() {
  const n = {};
  for (const b of city.buildings) {
    const d = def(b), r = d.cover || (d.effect && d.effect.radius);
    if (!r || b.closed || b.ruin) continue;
    const map = n[b.type] || (n[b.type] = new Uint32Array(MAP_SIZE * MAP_SIZE));
    eachInReach(b, d, r, (i) => { map[i] += placesOf(d); });
  }
  return n;
}
// (the people who wait for their home count: they need the park and the work when they are back)
const peopleOf = (b) => (b.type === 'house' ? b.residents + (b.away || 0) : 0);
function waitingPeople() { return city.buildings.reduce((s, b) => s + (b.away || 0), 0); }
// jobs nobody of the city needs, also when all who wait are back
function spareJobs() { return Math.max(0, city.stats.jobs - city.stats.workforce - Math.round(waitingPeople() * WORKER_SHARE)); }
function lossOf(b, n) {
  const d = def(b), all = city.stats.population + waitingPeople(), r = d.cover || (d.effect && d.effect.radius), happy = d.cover ? HAPPY_FIRE_COVER : d.effect ? d.effect.happy : 0;
  let points = d.everyHouse ? d.everyHouse * all : 0;
  // the visitors for one place now; without b's places the others are that much fuller
  const places = placesMaps[b.type];
  let load = 0;
  if (d.serves && isWorking(b)) eachInReach(b, d, r, (i) => { const h = run.occ[i] && run.byId.get(run.occ[i]); if (h && places && places[i]) load += peopleOf(h) / places[i]; });
  const share = (left, need) => (left <= 0 ? 0 : need > left ? left / need : 1);
  if (r) eachInReach(b, d, r, (i) => {
    const h = run.occ[i] && run.byId.get(run.occ[i]);
    if (!h || !peopleOf(h)) return;
    const have = n[b.type][i], need = load * (places ? places[i] : 0);
    points += peopleOf(h) * happy * (happy < 0 ? 1 : share(have, need) - share(have - placesOf(d), need));
  });
  const only = d.draw && !city.buildings.some((o) => o !== b && o.type === b.type && isWorking(o) && def(o).draw >= d.draw);
  // the work it gives, and that of the offices only this university fills
  return points / Math.max(1, all) / DRAW_HAPPY_PER + (only ? d.draw : 0) + (b.type === 'worldFair' ? fairDraw(b) : b.type === 'oldTown' && isWorking(b) ? city.stats.square : b.type === 'station' && isWorking(b) ? trainDraw() : 0) + Math.max(0, jobsOf(b) + desksBy(b) - spareJobs()) / DRAW_JOBS_PER;
}
// The buildings to close so that the month no longer loses money, those the city misses least for their upkeep first; all
// that can be closed when even that is not enough. What earns more than it costs (savedBy, sim/economy.js) stays open
function closeList(deficit) {
  const list = [], earn = earners(), left = city.buildings.filter((b) => canClose(b) && savedBy(b, earn) > 0), saved = new Map();
  const n = reachCounts();
  let need = deficit;
  while (need > 0 && left.length) {
    let best = 0, bestV = Infinity;
    const wins = left.map((b) => savedBy(b, earn));
    left.forEach((b, i) => { if (wins[i] <= 0) return; const v = Math.max(0, lossOf(b, n)) / Math.min(wins[i], need); if (v < bestV || (v === bestV && wins[i] > wins[best])) { bestV = v; best = i; } });
    if (bestV === Infinity) break;
    const b = left.splice(best, 1)[0], d = def(b), r = d.cover || (d.effect && d.effect.radius);
    list.push(b);
    saved.set(b, wins[best]);
    need -= wins[best];
    if (isEarner(d) && isWorking(b)) countIn(earn, d, b.type, -1);
    if (r) eachInReach(b, d, r, (i) => { n[b.type][i] -= placesOf(d); });
  }
  // the ones that turned out not to be needed: the most missed first
  for (const b of list.slice().sort((p, q) => lossOf(q, n) - lossOf(p, n))) if (need + saved.get(b) <= 0) { list.splice(list.indexOf(b), 1); need += saved.get(b); }
  return list;
}

// ---------- the ways ----------
// A way: { act, … what it is done to, cost ($ now, less than 0: money that comes in), short ($ missing for it, or 0),
// gain (whatIf's figures) }. What only the player can do (a place to pick) has an act the card turns into a tool:
// 'tool' (type, at), 'place' (type, x, y: a ghost to confirm), 'move' (b).
const way = (act, more) => { const w = Object.assign({ act, cost: 0 }, more); w.short = Math.max(0, w.cost - Math.max(0, city.money)); if (w.cost <= 0) w.short = 0; return w; };

// (a dollar over: a town left with a balance of exactly 0 and nothing in hand has no trouble to show, and never moves again)
function closeWay(balance) {
  const list = closeList(1 - balance);
  if (!list.length) return null;
  let gain = whatIf(setClosed(list, true));
  // its workers' taxes go too: one more until the month is even, or there is nothing left to close
  for (let k = 0; gain.balance <= 0 && k < 6; k++) {
    const more = closeList(1 - balance - gain.balance + k).filter((b) => !list.includes(b));
    if (!more.length) break;
    list.push(...more);
    gain = whatIf(setClosed(list, true));
  }
  return way('close', { list, gain, reopen: list.reduce((s, b) => s + openCost(b), 0) });
}
// the lowest tax that turns the month, as long as it neither drives the people away nor keeps the newcomers out
function taxWay() {
  for (let t = city.tax + 1; t <= TAX_MAX; t++) {
    const m = moneyAt(t);
    if (m.income <= m.expense) continue;
    // (a home under MOVE_IN_HAPPINESS takes no newcomers: a town that cannot grow does not get out of its trouble)
    let all = 0, gone = 0;
    for (const h of city.buildings) if (h.type === 'house' && h.connected && !h.damaged && !h.ruin) { const n = HOUSE_CAPACITY[h.level]; all += n; if (h.happy >= MOVE_IN_HAPPINESS && happinessOf(h, null, t) < MOVE_IN_HAPPINESS) gone += n; }
    return gone * 10 > all ? null : way('tax', { tax: t, gain: whatIf(setTax(t)) });
  }
  return null;
}
function sellWay(list, roads, what) {
  if (!list.length && !roads.length) return null;
  const cost = list.reduce((s, b) => s + demolishCost(b), 0) - roads.reduce((s, i) => s + roadValue(i), 0);
  return way('sell', { what, list, roads, cost, gain: whatIf(setSold(list, roads)) });
}
// the empty homes the newcomers of a year will not fill (those who come once what keeps them away is put right), the least happy first, and the roads that led only to them
function sellHomes() {
  const empty = city.buildings.filter(isEmptyHome).sort((a, b) => (a.connected - b.connected) || a.happy - b.happy || b.id - a.id);
  const keep = Math.ceil(Math.max(city.stats.draw, highwayShare() + DRAW_FAME[city.milestone]) * MONTHS_PER_YEAR / HOUSE_CAPACITY[1]);
  const list = empty.slice(0, Math.max(0, empty.length - keep));
  if (!list.length) return null;
  const before = new Set(unusedRoads());
  return sellWay(list, unusedRoads(new Set(list)).filter((i) => !before.has(i)), 'homes');
}
// what can be sold: buildings nobody uses (a whole kind at once), roads that lead nowhere, empty homes; and the building
// that costs the most
function sellWays() {
  const out = [], idle = {}, n = reachCounts(), all = city.buildings.filter((b) => !b.ruin && !b.damaged && !b.fire && b.type !== 'house' && b.type !== 'embankment');
  const earn = earners();
  let free = spareJobs();
  for (const b of all) {
    if (def(b).upkeep === 0 || (!b.closed && (savedBy(b, earn) <= 0 || lossOf(b, n) > 0))) continue;
    // its work must not be needed, nor that of the others in the list
    if (jobsOf(b) > free) continue;
    free -= jobsOf(b);
    (idle[b.type + b.up] = idle[b.type + b.up] || []).push(b);
    const d = def(b), r = d.cover || (d.effect && d.effect.radius);
    if (isEarner(d) && isWorking(b)) countIn(earn, d, b.type, -1);
    if (r && !b.closed) eachInReach(b, d, r, (i) => { n[b.type][i] -= placesOf(d); });      // the next one is asked about without it
  }
  const roads = unusedRoads();
  if (roads.length >= 10) out.push(sellWay([], roads, 'roads'));
  for (const k in idle) out.push(sellWay(idle[k], [], 'unused'));
  out.push(sellHomes());
  const year = (w) => -w.cost + w.gain.month * 12;
  out.sort((a, b) => (b ? year(b) : -1) - (a ? year(a) : -1));
  const dear = all.filter((b) => def(b).upkeep > 0 && savedBy(b) > 0).sort((a, b) => def(b).upkeep - def(a).upkeep || a.id - b.id)[0];
  if (dear && !Object.values(idle).some((l) => l.includes(dear))) out.push(sellWay([dear], [], 'dear'));
  return out.filter(Boolean);
}
// Money at once, for a town that would save for years: the roads nobody needs, or the building it misses least that brings
// `least` $ or more (one that brings `all` $ first; what is closed is not missed at all); null: nothing brings that much
function cashWay(least, all) {
  const n = reachCounts(), st = city.stats, spare = spareJobs(), roads = unusedRoads(), paths = roads.reduce((s, i) => s + roadValue(i), 0);
  if (paths >= all) return sellWay([], roads, 'roads');
  const list = city.buildings.filter((b) => b.type !== 'house' && b.type !== 'embankment' && !b.ruin && !b.damaged && !b.fire && jobsOf(b) <= spare && !(def(b).trade && isWorking(b)))
    .map((b) => ({ b, v: -demolishCost(b), loss: b.closed ? 0 : Math.max(0, lossOf(b, n)) }));
  const one = list.filter((c) => c.v >= least).sort((p, q) => (p.loss > 1) - (q.loss > 1) || (q.v >= all) - (p.v >= all) || p.loss - q.loss || p.v - q.v || p.b.id - q.b.id)[0];
  if (one && one.loss <= 1) return sellWay([one.b], [], 'cash');
  // … or several small ones nobody misses, or one that is missed
  const some = [];
  let sum = paths;
  for (const c of list.filter((c) => !c.loss).sort((p, q) => q.v - p.v || p.b.id - q.b.id)) if (sum < least) { some.push(c.b); sum += c.v; }
  return sum >= least ? sellWay(some, roads, 'cash') : one && one.loss <= st.draw / 2 ? sellWay([one.b], [], 'cash') : null;
}
// the months a town would save for $ v at today's balance
function savesFor(v) { const m = moneyAt(city.tax), left = m.income - m.expense; return left > 0 ? Math.ceil(v / left) : Infinity; }
function moneyWays(balance) {
  const st = city.stats, ways = [], turns = (w) => w && w.gain.balance > 0;
  if (balance < 0) {
    const close = closeWay(balance), tax = taxWay(), sell = sellWays();
    // a harbour or a hotel that is closed and would earn more than it costs
    const earner = city.buildings.filter((b) => b.closed && !b.ruin && !b.damaged && (def(b).trade || def(b).perGuest) && earnsMore(def(b), b.type) > upkeepOf(b)).sort((a, b) => earnsMore(def(b), b.type) - upkeepOf(b) - earnsMore(def(a), a.type) + upkeepOf(a))[0];
    if (earner) { const w = way('open', { list: [earner], cost: openCost(earner), gain: whatIf(setClosed([earner], false)) }); if (w.gain.month > 0) ways.push(w); }
    if (turns(close)) ways.push(close);
    if (tax) ways.push(tax);
    ways.push(...sell.slice(0, turns(close) || tax ? 1 : 3));
    if (close && !turns(close)) ways.push(close);
  } else {
    const cash = savesFor(-city.money) > SLOW_MONTHS ? cashWay(-city.money, -city.money * 2) : null;
    ways.push(...[cash, ...sellWays().slice(0, 1)].filter(Boolean));
  }
  // a town nobody lives in earns nothing at any tax: what keeps the people away comes first, when that costs no money
  if (balance < 0 && st.population < freeHomes().sad) {
    const why = peopleWays().filter((w) => w.act === 'tax');
    return [...why, ...ways.filter((w) => w.act !== 'tax')];
  }
  return ways;
}

// ----- why people leave, or do not come: the causes with what helps, the largest first -----
function peopleWays() {
  refreshStats();
  updateEffects();
  const st = city.stats, out = [], homes = city.buildings.filter((b) => b.type === 'house' && !b.ruin && !b.damaged);
  const share = (list) => list.length / Math.max(1, homes.length);
  const add = (score, w) => { if (w) { w.score = score; out.push(w); } };
  const pickTool = (type, more) => way('tool', Object.assign({ type, cost: BUILDINGS[type] ? BUILDINGS[type].price : 0 }, more));

  const cut = homes.filter((b) => !b.connected);
  // … and work nobody gets to: the road brings both back before anything new is built
  const cutWork = city.buildings.some((b) => !b.connected && !b.ruin && !b.damaged && def(b).jobs);
  if (cut.length) add(share(cut) * 100 + (cutWork ? 60 : 0), pickTool('road', { why: 'road', n: cut.length, at: cut[0], cost: 0 }));
  if (city.tax > TAX_DEFAULT) add((city.tax - TAX_DEFAULT) * HAPPY_TAX, way('tax', { tax: TAX_DEFAULT, gain: whatIf(setTax(TAX_DEFAULT)) }));
  // work: what is closed opens again before anything new is built
  const idle = st.workforce - st.employed, poor = st.population < 10 && !st.jobs;
  if (idle > 0 || poor) {
    const jobs = city.buildings.filter((b) => b.closed && !b.ruin && def(b).jobs).sort((a, b) => openCost(a) / def(a).jobs - openCost(b) / def(b).jobs);
    const list = [];
    let more = 0, cost = 0;
    for (const b of jobs) if (more < Math.max(1, idle) && cost + openCost(b) <= Math.max(0, city.money)) { list.push(b); more += def(b).jobs; cost += openCost(b); }
    const score = Math.max(st.unemployment * HAPPY_UNEMPLOYMENT, 12) + DRAW_HAPPY_PER * Math.min(DRAW_JOBS_MAX, idle / DRAW_JOBS_PER);
    // offices with empty desks: the school that becomes their university, when that finds work for half of these people
    const uni = deskWay();
    if (list.length) add(score, way('open', { list, cost, gain: whatIf(setClosed(list, false)) }));
    else if (uni && uni.gain.jobs * 2 >= idle) add(score, uni);
    else add(score, pickTool(city.money >= BUILDINGS.factory.price && idle > BUILDINGS.shop.jobs ? 'factory' : 'shop', { why: 'work', n: idle }));
  }
  // smoke: the factory that spoils the most homes, to another place
  const smoked = homes.filter((h) => effectMaps.factory[idx(h.x, h.y)] < 0);
  if (smoked.length) {
    let worst = null, most = 0;
    for (const f of city.buildings) if (f.type === 'factory' && isWorking(f) && !moveBlocked(f)) { const n = homesInReach(f).length; if (n > most) { most = n; worst = f; } }
    const lost = smoked.reduce((s, h) => s - effectMaps.factory[idx(h.x, h.y)], 0) / homes.length;
    if (worst) add(lost, way('move', { b: worst, n: most, cost: moveCost(worst) }));
  }
  // houses with nothing nice near them
  const bare = homes.filter((h) => !effectMaps.park[idx(h.x, h.y)] && h.happy < UNHAPPY_CITY);
  if (bare.length) add(share(bare) * BUILDINGS.park.effect.happy, pickTool('park', { why: 'bare', n: bare.length, at: crowded(bare) }));
  const noShop = homes.filter((h) => !effectMaps.shop[idx(h.x, h.y)] && h.happy < UNHAPPY_CITY);
  if (noShop.length) add(share(noShop) * BUILDINGS.shop.effect.happy, pickTool('shop', { why: 'noShop', n: noShop.length, at: crowded(noShop) }));
  // services with more visitors than places: the next level of the one that costs the people the most, or one more near it
  const crowd = crowdLoss();
  if (crowd.points >= 1) {
    const b = crowd.worst, c = crowdOf(b), up = nextLevelOf(b), more = { n: c.visitors, all: c.serves, b, why: 'crowd' };
    // (a school that becomes a university for the offices' desks is in the list already)
    if (levelOpen(up) && upgradeCheck(b) && !out.some((w) => w.act === 'upgrade' && w.b === b)) add(crowd.points, way('upgrade', Object.assign({ cost: up.price, gain: whatIf(setLevel(b, b.up + 1)) }, more)));
    // homes with none of its kind near them ask for one already: the same button once
    if (!out.some((w) => w.act === 'tool' && w.type === b.type)) add(crowd.points * 0.9, pickTool(b.type, Object.assign({ at: b }, more)));
  }
  // services that were closed
  const shut = city.buildings.filter((b) => b.closed && !b.ruin && !def(b).jobs && openCost(b) <= city.money);
  if (shut.length) add(5, way('open', { list: shut.slice(0, 1), cost: openCost(shut[0]), gain: whatIf(setClosed(shut.slice(0, 1), false)) }));
  // without a road nothing else helps
  return (share(cut) > 0.3 ? out.slice(0, 1) : out).sort((a, b) => (a.short > 0) - (b.short > 0) || b.score - a.score);
}
// a school that becomes a university and so fills the desks of the most offices, or null
function deskWay() {
  const empty = new Map();
  for (const o of city.buildings) {
    if (!def(o).wantsUni || !isWorking(o) || uniMap[idx(o.x, o.y)]) continue;
    const s = schoolFor(o), up = s && nextLevelOf(s);
    if (up && up.teaches && isWorking(s) && levelOpen(up)) empty.set(s, (empty.get(s) || 0) + def(o).jobs - desksOf(o));
  }
  const best = [...empty].sort((a, b) => b[1] - a[1] || a[0].id - b[0].id)[0];
  return best ? way('upgrade', { b: best[0], why: 'desks', n: best[1], cost: nextLevelOf(best[0]).price, gain: whatIf(setLevel(best[0], best[0].up + 1)) }) : null;
}
// the house of a list with the most of the others round it: where a park helps the most
function crowded(list) {
  let best = list[0], most = -1;
  for (const h of list.slice(0, 80)) { const n = list.filter((o) => Math.hypot(o.x - h.x, o.y - h.y) <= BUILDINGS.park.effect.radius).length; if (n > most) { most = n; best = h; } }
  return best;
}
// the houses a building's effect reaches
function homesInReach(b) {
  const d = def(b), r = d.cover || (d.effect && d.effect.radius), out = [];
  if (r) eachInReach(b, d, r, (i) => { const h = run.occ[i] && run.byId.get(run.occ[i]); if (h && h.type === 'house' && !h.ruin) out.push(h); });
  return out;
}

// ----- after a fire, after a flood -----
// The region lends a town that cannot pay for one home its people wait for: these homes and the work these people had are put right now, and
// the city is in debt. Only as much as the taxes of those who come home pay back within CREDIT_MONTHS, so it is never a gift; null: there is no such work
function creditWay(all) {
  const homes = all.filter((b) => b.away);
  if (!homes.length || homes.some((b) => workCost(b) <= city.money)) return null;
  let list = workOrder(all, workCost);
  // up to the last home somebody waits for
  list = list.slice(0, list.reduce((n, b, i) => (b.away ? i + 1 : n), 0));
  for (; list.length; list = list.slice(0, Math.floor(list.length / 2))) {
    if (!list.some((b) => b.away)) return null;
    const cost = list.reduce((s, b) => s + workCost(b), 0), gain = whatIf(setWhole(list)), debt = cost - city.money, back = gain.balance > 0 ? Math.ceil(debt / gain.balance) : Infinity;
    if (back <= CREDIT_MONTHS) return Object.assign(way('credit', { list, n: list.length, all: all.length, back, gain, debt, people: list.reduce((s, b) => s + (b.away || 0), 0) }), { cost });
  }
  return null;
}
function burnedWays() {
  const all = ruins(), homes = all.filter((b) => b.type === 'house'), credit = creditWay(all), ways = credit ? [credit] : [];
  const some = (list, what) => {
    const p = affordable(list, rebuildCost), none = !p.list.length;
    ways.push(way('rebuild', { what, list, n: none ? 1 : p.list.length, all: list.length, cost: none ? rebuildCost(affordable(list, rebuildCost, 1e12).list[0]) : p.cost }));
  };
  some(all, 'all');
  if (homes.length && homes.length < all.length) some(homes, 'homes');
  const bare = all.filter((b) => !coveringStation(b.x, b.y));
  if (bare.length && unlocked('fireStation')) {
    const at = bestStation(bare);
    // guard: how many buildings that stand it would protect, the figure of its ghost
    if (at) ways.push(way('place', { type: 'fireStation', x: at.x, y: at.y, n: at.n, all: all.length, guard: unprotected().filter((b) => stationGap({ type: 'fireStation', x: at.x, y: at.y, up: 0 }, b) <= BUILDINGS.fireStation.cover).length, cost: placeCheck('fireStation', at.x, at.y).cost }));
  }
  return ways;
}
// the lot by a road from which a fire station covers the most of a list, the nearest to them of two alike
function bestStation(list) {
  const d = BUILDINGS.fireStation;
  const cx = list.reduce((s, b) => s + b.x, 0) / list.length, cy = list.reduce((s, b) => s + b.y, 0) / list.length;
  let best = null, bestV = 0;
  for (let y = Math.max(0, Math.floor(cy - d.cover)); y <= Math.min(MAP_SIZE - d.h, cy + d.cover); y++) for (let x = Math.max(0, Math.floor(cx - d.cover)); x <= Math.min(MAP_SIZE - d.w, cx + d.cover); x++) {
    const c = placeCheck('fireStation', x, y);
    if ((!c.ok && !c.short) || !roadsAround({ type: 'fireStation', x, y }).some((i) => run.linked[i])) continue;
    const n = list.filter((b) => distToRect(b.x + 0.5, b.y + 0.5, x, y, d.w, d.h) <= d.cover).length;
    const v = n - Math.hypot(x - cx, y - cy) / 100;
    if (n && v > bestV) { bestV = v; best = { x, y, n }; }
  }
  return best;
}
function damagedWays() {
  const hurt = damagedBuildings(), p = affordable(hurt, repairCost), none = !p.list.length;
  const ways = [way('repair', { n: none ? 1 : p.list.length, all: hurt.length, cost: none ? Math.min(...hurt.map(repairCost)) : p.cost })];
  const credit = creditWay(hurt);
  if (credit) ways.unshift(credit);
  const wall = wallWay(hurt.filter((b) => b.wet));
  if (wall) ways.push(wall);
  return ways;
}
// embankments on the free shore tiles the water came over to these buildings; n: how many of them a flood would still reach
function wallWay(wet, reach = FLOOD_REACH_MAX) {
  if (!wet.length || !unlocked('embankment') || city.flood) return null;
  const now = floodDist(reach), tiles = [];
  for (let i = 0; i < now.length; i++) {
    if (now[i] !== 0) continue;
    const x = i % MAP_SIZE, y = (i / MAP_SIZE) | 0;
    if (!wet.some((b) => { const d = def(b); return Math.max(b.x - x, 0, x - b.x - d.w + 1) + Math.max(b.y - y, 0, y - b.y - d.h + 1) < reach; })) continue;
    const c = placeCheck('embankment', x, y);
    if (c.ok || c.short) tiles.push(i);
  }
  if (!tiles.length) return null;
  const then = floodDist(reach, new Set(tiles)), n = wet.filter((b) => reachesBuilding(then, b)).length;
  if (n >= wet.length) return null;
  return way('wall', { tiles, n, all: wet.length, cost: tiles.reduce((s, i) => s + BUILDINGS.embankment.price + (city.terrain[i] === T_FOREST ? FOREST_CLEAR_PRICE : 0), 0) });
}
// before a flood: a wall on this shore, or the tool to build it by hand; what stands at the very water has no room for one before it
function risingWays() {
  const wet = inDanger(), wall = wallWay(wet, city.floodNext.reach), at = wet.find((b) => b.type === 'house') || wet[0];
  const hand = at && wall ? [way('tool', { type: 'embankment', why: 'wall', n: wet.length, at, cost: BUILDINGS.embankment.price })] : [];
  return wall ? [wall, ...hand] : hand;
}
// after a rescue: what was closed opens again, the most missed for its upkeep first, when the month can carry it
function helpedWays() {
  const n = reachCounts(), m = moneyAt(city.tax);
  const list = city.helped.closed.map((id) => run.byId.get(id)).filter((b) => b && b.closed && !b.ruin && !b.damaged);
  return list.map((b) => way('open', { list: [b], cost: openCost(b), gain: whatIf(setClosed([b], false)) }))
    .sort((a, b) => (a.short > 0) - (b.short > 0) || (b.gain.balance >= 0) - (a.gain.balance >= 0) || a.cost - b.cost)
    .filter((w) => w.gain.balance >= 0 || m.income < m.expense);
}

// what weighs the most on the residents now, whatever it costs to help: the strongest cause of peopleWays (the People card)
function worstCause() { return peopleWays().reduce((a, b) => (a && a.score >= b.score ? a : b), null); }
// The ways out of a trouble, the first the one to try first: at most three; what the money does not cover comes last
function wayOut(t) {
  refreshStats();
  const ways = t.kind === 'debt' || t.kind === 'loss' ? moneyWays(t.balance)
    : t.kind === 'burned' ? burnedWays()
    : t.kind === 'damaged' ? damagedWays()
    : t.kind === 'rising' ? risingWays()
    : t.kind === 'leaving' ? peopleWays()
    : t.kind === 'empty' ? [...peopleWays().filter((w) => !w.short).slice(0, 2), sellHomes()].filter(Boolean)
    : helpedWays();
  // nothing of it can be paid for a long time: what brings the money, before the people who wait are gone
  if (ways.length && ways.every((w) => w.short) && t.kind !== 'rising' && t.kind !== 'helped') {
    const least = Math.min(...ways.map((w) => w.short)), all = t.wait ? workOf(t).reduce((s, b) => s + workCost(b), 0) : least;
    const cash = savesFor(least) > (t.wait ? 1 : SLOW_MONTHS) ? cashWay(least, all) : null;
    if (cash) ways.push(cash);
  }
  const list = ways.slice().sort((a, b) => (a.short > 0) - (b.short > 0)), three = list.slice(0, 3);
  // the strongest cause of people leaving is always named, also when the money does not reach yet: small things must not hide it
  const main = t.kind === 'leaving' ? list.reduce((a, b) => (a && a.score >= b.score ? a : b), null) : null;
  if (main && !three.includes(main)) three[2] = main;
  return three;
}

// what a fire or a flood has left to do
function workOf(t) { return t.kind === 'burned' ? ruins() : damagedBuildings(); }

// does a way; false for those that need the player's hand on the map (the card starts them)
function takeWay(w) {
  if (w.act === 'close') w.list.forEach(closeBuilding);
  else if (w.act === 'open') w.list.forEach(openBuilding);
  else if (w.act === 'tax') { city.tax = w.tax; run.happyDirty = true; }
  else if (w.act === 'upgrade') upgrade(w.b);
  else if (w.act === 'rebuild') rebuild(w.list);
  else if (w.act === 'repair') repairAll();
  else if (w.act === 'credit') workOnCredit(w.list);
  else if (w.act === 'wall') { for (const i of w.tiles) if (!placeBuilding('embankment', i % MAP_SIZE, (i / MAP_SIZE) | 0)) break; }
  else if (w.act === 'sell') {
    city.money -= w.cost;
    w.list.forEach(takeAway);
    for (const i of w.roads) city.road[i] = 0;
    run.linksDirty = true;
    GameEvents.emit('bulldozed', { count: w.list.length + w.roads.length, cost: w.cost });
  } else return false;
  return true;
}
