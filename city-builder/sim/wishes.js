'use strict';

// City Builder — the residents' wishes: between two big purchases a family asks for one small thing ("My children have
// nowhere to play!"). One wish at a time, no penalty: after WISH_MONTHS it goes away by itself. One that is met in time brings
// good news of the city (WISH_DRAW newcomers more for WISH_NEWS months, a part of cityDraw) and a fifth of the price of
// what was asked for. No DOM: sim/city.js calls wishMonth() at every month's end, ui/wishes.js shows the chip, tools/bot.js
// answers. Events: 'wish' (a new one), 'wishDone' { wish, pay, homes }.
//
// city.wishes = {
//   now     the wish that is open, or null: { kind (WISHES' id), type, up (the level asked for), b (id of the building it is about, or 0),
//           from (ids of the houses, or buildings, that ask), at (the month), pay ($), x, y (where to look, tiles), shut (folded by the player) },
//   next    the month from which another may come;  last: the kind asked last;  news: the months until which each good news travels,
//   sign, quiet   what stood at the last month's end, and for how many months nothing was built;  gone: the big things wished for and got }
// A building keeps `had`: a number of bits, for the kinds it never asks for again (WISHES' bit).
//
// Not to be farmed: a house asks only for what it NEVER had. What served it once (counted at every month's end) and was
// sold, moved or closed is not missed in a wish, and a wish granted is not made again by the same houses, the same service or
// for the same big thing. And a wish is looked at when the month ends, so what is undone in its month grants nothing.
// tools/wishes-check.js plays the loops.

// ---------- the kinds ----------
// The next wish is the first kind that has something to ask, starting after the kind asked last. One entry:
//   id     its name in the save;  bit: its bit in `had`, a power of two of its own that must never change (saves keep it)
//   find   () → null, or the wish: { type, from, and what of up, b, pay, x, y it has }. It must be something the player can do NOW: the
//          tool open, a place for it, the money at hand or soon (canPay), and nothing the ⚠ card, a crowd sign or the
//          People card says already. gapWish() is all of it for "houses with no X in reach"
//   met    (w, from) → is it granted? from: those who asked and still stand. left (where they are counted): those of them who still wait
//   face, say, thanks: who says it, and the words (English, through tr()); an object where it depends on what is asked for: by
//          type + level ('park1')
//   fact   the figure under the words: {n} those who ask, {name} what it is about
// To add one ("trees" with S3): one more entry with the next free bit. For a service that houses need in reach it is 'clinic' below,
// with its bit in rememberServed()
// and its words in data/lang-ru.js and data/lang-sv.js (tools/wishes-check.js finds a missing one).
const WISHES = [
  { id: 'park', bit: 1, find: () => gapWish('park', WISH_HOMES), met: gapMet, left: gapLeft, face: '👩',
    say: 'My children have nowhere to play!', fact: 'Houses with no park nearby: {n}', thanks: 'Hooray, a park of our own! Thank you!' },
  { id: 'shop', bit: 2, find: () => gapWish('shop', WISH_HOMES), met: gapMet, left: gapLeft, face: '👵',
    say: 'I walk for half an hour to buy bread!', fact: 'Houses with no shop nearby: {n}', thanks: 'Fresh bread just round the corner! Thank you!' },
  { id: 'nicer', bit: 0, find: nicerWish, met: levelMet, face: { park1: '👧', park2: '👵', shop1: '👨', shop2: '👩' },
    say: { park1: 'Just one swing for all of us? I wish for a playground!', park2: 'A garden with flowers and a big fountain, what a dream!',
      shop1: 'One small shop for all of us? We need a real mall!', shop2: 'I wish we had a store with everything under one roof!' },
    fact: 'They wish for: {name}', thanks: { park1: 'I will play here every day!', park2: 'Smell the roses! Thank you!', shop1: 'So many shops! See you there on Saturday!', shop2: 'I went in for a hat and stayed all day!' } },
  { id: 'school', bit: 4, find: () => gapWish('school', WISH_HOMES, 2), met: gapMet, left: gapLeft, face: '👦',
    say: 'I ride the bus to school for an hour!', fact: 'Houses with no school nearby: {n}', thanks: 'Now I walk to school with my friends!' },
  { id: 'clinic', bit: 64, find: () => gapWish('clinic', WISH_HOMES), met: gapMet, left: gapLeft, face: '👴',
    say: 'My knees hurt, and the doctor is so far away!', fact: 'Houses with no clinic nearby: {n}', thanks: 'The doctor cured my knees. I can dance again!' },
  { id: 'full', bit: 0, find: fullWish, met: fullMet, face: { park: '👦', shop: '👵', school: '👧', clinic: '👩', stadium: '👨' },
    say: { park: 'There is a queue for every swing!', shop: 'I stood in line for milk for an hour!', school: 'Three of us sit at one desk!', clinic: 'The waiting room is full of people who sneeze!', stadium: 'We never get tickets for the match!' },
    fact: 'Too full: {name}', thanks: { park: 'Now there is a swing for everyone!', shop: 'No more queues! Thank you!', school: 'I have a desk of my own!', clinic: 'The doctor saw us at once! Thank you!', stadium: 'We have tickets! See you at the match!' } },
  { id: 'fire', bit: 8, find: fireWish, met: fireMet, left: fireLeft, face: '👨',
    say: 'If our kitchen catches fire, who will come?', fact: 'Buildings with no fire station nearby: {n}', thanks: 'Now we sleep well. Thank you!' },
  { id: 'big', bit: 0, find: bigWish, met: bigMet, face: { hall0: '👩', hall1: '👴', school1: '👧', stadium0: '👦', stadium1: '👨', amusement0: '👧', zoo0: '👦', tvTower0: '👴', airport0: '👵' },
    say: { hall0: 'We want to get married. But where?', hall1: 'I never know what time it is. We need a clock tower!', school1: 'I want to be a doctor. Must I leave the city to study?',
      stadium0: 'We play football in the street!', stadium1: 'A concert in the rain? We need a roof!', amusement0: 'I want to ride a big wheel!', zoo0: 'I want to see a real giraffe!',
      tvTower0: 'My TV shows nothing but snow!', airport0: 'My grandson lives far away. If only he could fly here!' },
    fact: 'They wish for: {name}', thanks: 'The whole city came to see it. Thank you!' },
  { id: 'festival', bit: 32, find: festivalWish, met: (w) => !!city.festival && city.festival.from >= w.at, face: '👧',
    say: 'When did we last dance in the street?', fact: '{name}: the place for a festival', thanks: 'We danced all night! Thank you!' },
  { id: 'smoke', bit: 16, find: smokeWish, met: smokeMet, left: smokeLeft, face: '👵',
    say: 'I hang out white sheets and take in grey ones!', fact: 'Houses in factory smoke: {n}', thanks: 'The air is clean! I open all the windows!' }
];

function wishState() { return city.wishes || (city.wishes = { now: null, next: city.month + WISH_FIRST, last: '', news: [], sign: 0, quiet: 0, gone: [] }); }
function wishKind(w) { return WISHES.find((k) => k.id === w.kind) || null; }
// a kind's words or face for a wish: one text, or by the building asked for ('park1', else 'park')
function wishText(w, what) { const t = wishKind(w)[what]; return typeof t === 'string' ? t : t[w.type + w.up] || t[w.type] || ''; }
// the newcomers the good news of granted wishes bring a month (cityDraw)
function wishDraw() { return city.wishes ? Math.min(WISH_NEWS_MAX, city.wishes.news.filter((m) => m > city.month).length) * WISH_DRAW : 0; }

// ---------- what can be asked for ----------
// can the city pay this now, or within `months` of its balance, and keep it? upkeep: what it costs a month more, before the
// difficulty; most: the months of the balance it may cost, so that it is a small thing
function canPay(cost, upkeep = 0, months = WISH_SAVE, most = WISH_SMALL) {
  const month = monthBalance();
  return cost <= city.money + Math.max(0, month) * months && cost <= Math.max(0, month) * most && upkeep * DIFFICULTY[city.difficulty].upkeepMul <= Math.max(0, month) * WISH_CARRY;
}
const wishPay = (price) => Math.min(WISH_PAY_MAX, Math.round(price * WISH_PAY / 10) * 10);
const isHome = (b) => b.type === 'house' && b.connected && !b.damaged && !b.ruin && !b.fire && b.residents > 0;
const hadIt = (b, bit) => ((b.had || 0) & bit) !== 0;

// How many of a list a building w × h with a reach would touch from every lot (by its corner), into lotCount: where each row
// of the reach begins and ends round every one of the list, then one sum over the map (a big city takes no longer)
const lotCount = new Int16Array(MAP_SIZE * MAP_SIZE);
function countLots(list, w, h, reach) {
  const shape = reachShape(w, h, reach), rows = new Map(), M = MAP_SIZE;
  for (let j = 0; j < shape.length; j += 2) { const r = rows.get(shape[j + 1]); if (r) r[1] = shape[j]; else rows.set(shape[j + 1], [shape[j], shape[j]]); }
  lotCount.fill(0);
  for (const b of list) for (const [dy, [from, to]] of rows) {
    const y = b.y - dy, x0 = Math.max(0, b.x - to), x1 = b.x - from + 1;
    if (y < 0 || y >= M || x0 >= M || x1 <= 0) continue;
    lotCount[y * M + x0]++;
    if (x1 < M) lotCount[y * M + x1]--;
  }
  for (let i = 0; i < lotCount.length; i++) if (i % M) lotCount[i] += lotCount[i - 1];
}
// The free lot by a road from which a new building of a type reaches the most of a list: { x, y, n }, or null
function wishSpot(type, list) {
  if (!list.length || !unlocked(type) || taken(type)) return null;
  const d = BUILDINGS[type];
  countLots(list, d.w, d.h, d.cover || d.effect.radius);
  const cx = list.reduce((s, b) => s + b.x, 0) / list.length, cy = list.reduce((s, b) => s + b.y, 0) / list.length;
  let best = null, bestV = 0;
  for (let i = 0; i < lotCount.length; i++) {
    if (!lotCount[i] || lotCount[i] <= bestV - 1 || run.occ[i] || city.road[i]) continue;
    const x = i % MAP_SIZE, y = (i / MAP_SIZE) | 0, v = lotCount[i] - Math.hypot(x + d.w / 2 - cx, y + d.h / 2 - cy) / 100;
    if (v <= bestV || !lotFree(x, y, d.w, d.h) || (needsRoad({ type, up: 0 }) && !roadsAround({ type, x, y }).some((r) => run.linked[r]))) continue;
    bestV = v;
    best = { x, y, n: lotCount[i] };
  }
  return best;
}
// those of a list that a building of a type at (x, y) reaches
function reachedFrom(type, at, list) {
  const d = BUILDINGS[type], r = d.cover || d.effect.radius;
  return list.filter((b) => distToRect(b.x + 0.5, b.y + 0.5, at.x, at.y, d.w, d.h) <= r);
}

// ----- houses of `level` or more that never had a building of a type in reach: as many as ONE more of it helps -----
function gapWish(type, min, level = 1) {
  const bit = WISHES.find((k) => k.id === type).bit, map = effectMaps[type];
  if (!unlocked(type) || !canPay(BUILDINGS[type].price, BUILDINGS[type].upkeep)) return null;
  const list = city.buildings.filter((b) => isHome(b) && b.level >= level && !map[idx(b.x, b.y)] && !hadIt(b, bit));
  const at = list.length >= min ? wishSpot(type, list) : null;
  return at && at.n >= min ? { type, from: reachedFrom(type, at, list), pay: wishPay(BUILDINGS[type].price), x: at.x, y: at.y } : null;
}
function gapLeft(w, from) { return from.filter((b) => !effectMaps[w.type][idx(b.x, b.y)]); }
function gapMet(w, from) { return gapLeft(w, from).length <= WISH_LEFT; }

function fireWish() {
  // from the Town on: before that a station costs more than a small town can carry
  if (city.milestone < 2 || !unlocked('fireStation') || !canPay(BUILDINGS.fireStation.price, BUILDINGS.fireStation.upkeep)) return null;
  const list = city.buildings.filter((b) => BUILDINGS[b.type].burns && !b.ruin && !coverMap[idx(b.x, b.y)] && !hadIt(b, 8));
  const at = list.length >= WISH_FIRE ? wishSpot('fireStation', list) : null;
  return at && at.n >= WISH_FIRE ? { type: 'fireStation', from: reachedFrom('fireStation', at, list), pay: wishPay(BUILDINGS.fireStation.price), x: at.x, y: at.y } : null;
}
function fireLeft(w, from) { return from.filter((b) => !coverMap[idx(b.x, b.y)]); }
function fireMet(w, from) { return fireLeft(w, from).length <= 2 * WISH_LEFT; }

// ----- the next level of a small park or shop with many houses round it -----
function servedHomes(s) {
  const out = [], from = fromMaps[s.b.type], k = services.indexOf(s) + 1;
  for (const i of s.homes) { const h = from[i] === k ? run.byId.get(run.occ[i]) : null; if (h && isHome(h)) out.push(h); }
  return out;
}
// a new level asked for by the houses that live by the service (told once for each level: b.asked)
const levelWish = (s, from, cost) => ({ type: s.b.type, up: (s.b.up || 0) + 1, b: s.b.id, from, pay: wishPay(cost), x: s.b.x, y: s.b.y });
function askable(s) { const up = nextLevelOf(s.b); return !s.b.fire && (s.b.asked || 0) <= (s.b.up || 0) && levelOpen(up) && canPay(up.price, up.upkeep - def(s.b).upkeep); }
function nicerWish() {
  let best = null, most = 0;
  for (const s of services) {
    if ((s.b.type !== 'park' && s.b.type !== 'shop') || s.gives < s.happy || s.visitors <= most || !askable(s)) continue;
    const from = servedHomes(s);
    if (from.length >= WISH_HOMES) { most = s.visitors; best = levelWish(s, from, nextLevelOf(s.b).price); }
  }
  return best;
}
function levelMet(w) { const b = run.byId.get(w.b); return !!b && (b.up || 0) >= w.up && isWorking(b); }

// ----- a service that is too full, but not yet so that the map or the People card says so -----
function fullWish() {
  if (!services.some((s) => s.gives < s.happy)) return null;
  // … and not because the player has closed one of them
  const shut = new Set(city.buildings.filter((b) => b.closed).map((b) => b.type));
  const told = new Set(crowdSigns()), loss = crowdLoss();
  if (loss.points >= 1) told.add(loss.worst);
  for (const s of services.filter((q) => q.gives < q.happy && !told.has(q.b) && !shut.has(q.b.type)).sort((p, q) => q.visitors / q.serves - p.visitors / p.serves)) {
    // its next level must be room enough
    const next = LEVELS[s.b.type][(s.b.up || 0) + 1];
    if (!askable(s) || s.visitors > next.serves) continue;
    const from = servedHomes(s);
    // paid as one more of its kind, the cheaper way: else a neighbour sold and built again would bring money
    if (from.length >= WISH_FULL) return levelWish(s, from, BUILDINGS[s.b.type].price);
  }
  return null;
}
// a level, or enough neighbours of its kind: both make room
function fullMet(w) { const b = run.byId.get(w.b), c = b && crowdOf(b); return levelMet(w) || (!!c && !c.crowded); }

// ----- something big for the whole city: the hall, or the next title's project while the player has not picked one -----
function bigWish() {
  const list = [], hall = standing('hall'), up = hall ? (hall.up || 0) + 1 : 0;
  // the City Hall is a project of the Capital, not a wish
  if (up < 2 && !(hall && !isWorking(hall)) && (hall ? levelOpen(nextLevelOf(hall)) : unlocked('hall'))) list.push({ type: 'hall', up });
  const next = nextTitle();
  if (next && !projectDone(next) && !city.goal && next.any && next.any.length > 1) {
    const open = next.any.filter((n) => LEVELS[n.type][n.up].unlock <= city.milestone || city.cheatUnlockAll);
    for (let k = 0; k < open.length; k++) list.push(open[(k + city.month) % open.length]);      // another one first every time: no advice
  }
  for (const n of list) {
    if (wishState().gone.includes(n.type + n.up)) continue;
    const p = projectState(n);
    if (p.done || p.stop || !canPay(p.cost, p.d.upkeep - (p.b ? def(p.b).upkeep : 0), WISH_MONTHS, n.type === 'hall' ? WISH_HALL : Infinity) || (!p.b && !hasLot(n.type))) continue;
    const homes = city.buildings.filter(isHome).sort((a, b) => b.residents - a.residents || a.id - b.id).slice(0, WISH_CROWD);
    return homes.length < WISH_HOMES ? null : { type: n.type, up: n.up, b: p.b ? p.b.id : 0, from: homes, pay: wishPay(p.cost), x: homes[0].x, y: homes[0].y };
  }
  return null;
}
// another project of the same title does as well: the title is what the city looks forward to
function bigMet(w) { return needMet(w) || MILESTONES.some((t) => t.any && t.any.some((n) => n.type === w.type && n.up === w.up) && projectDone(t)); }

// ----- the first festival of the city (F1): one wish, while the hall has never held any, and one that begins after it -----
function festivalWish() {
  const k = FESTIVALS[0], hall = standing('hall');
  if (city.festival || festivalStop(k) || !canPay(festivalPrice(k))) return null;
  const from = city.buildings.filter((b) => isHome(b) && !hadIt(b, 32)).sort((a, b) => b.residents - a.residents || a.id - b.id).slice(0, WISH_CROWD);
  return from.length < WISH_HOMES ? null : { type: 'hall', up: hall.up || 0, b: hall.id, from, pay: wishPay(festivalPrice(k)), x: hall.x, y: hall.y };
}

// ----- houses in factory smoke: the factory that spoils the most of them, to another place -----
const smokesOn = (f, b) => { const d = def(f), e = d.effect; return !!e && e.happy < 0 && distToRect(b.x + 0.5, b.y + 0.5, f.x, f.y, d.w, d.h) <= e.radius; };
function smokeWish() {
  const homes = city.buildings.filter((b) => isHome(b) && smokeMap[idx(b.x, b.y)] && !hadIt(b, 16));
  if (homes.length < WISH_SMOKE) return null;
  let best = null, most = [];
  for (const f of city.buildings) {
    if (f.type !== 'factory' || !isWorking(f) || moveBlocked(f) || !canPay(moveCost(f))) continue;
    // those who are rid of the smoke when this one goes
    const from = homes.filter((b) => smokeMap[idx(b.x, b.y)] === 1 && smokesOn(f, b));
    if (from.length > most.length) { most = from; best = f; }
  }
  return most.length >= WISH_SMOKE && cleanLot(best) ? { type: 'factory', up: best.up || 0, b: best.id, from: most, pay: wishPay(def(best).price), x: best.x, y: best.y } : null;
}
// is there a lot by a road where a factory's smoke would reach nobody?
function cleanLot(f) {
  const d = def(f);
  countLots(city.buildings.filter((b) => b.type === 'house'), d.w, d.h, d.effect.radius);
  return lotCount.some((v, i) => !v && lotFree(i % MAP_SIZE, (i / MAP_SIZE) | 0, d.w, d.h) && roadsAround({ type: 'factory', x: i % MAP_SIZE, y: (i / MAP_SIZE) | 0 }).some((r) => run.linked[r]));
}
// moved, sold, or a level with less smoke; a factory that only stands still (burnt, damaged, closed) smokes again
function smokeLeft(w, from) {
  const all = city.buildings.filter((f) => f.type === 'factory');
  return from.filter((b) => all.some((f) => smokesOn(f, b)));
}
function smokeMet(w, from) { return smokeLeft(w, from).length <= WISH_LEFT; }

// ---------- the month ----------
// those who asked and still stand: [buildings]
function wishFrom(w) { return w.from.map((id) => run.byId.get(id)).filter((b) => b && !b.ruin); }
// those of them who still wait (all, where it is one thing for all of them)
function wishLeft(w) { const k = wishKind(w), from = wishFrom(w); return k.left ? k.left(w, from) : from; }
// has the open wish been granted, as the city stands now? (the thanks come at the month's end)
function wishMet(w = city.wishes && city.wishes.now) {
  if (!w) return false;
  refreshStats();
  const from = wishFrom(w);
  // houses taken away are not a wish granted
  return from.length * 2 >= w.from.length && wishKind(w).met(w, from);
}
// what makes a wish pointless: nobody is left to ask, or the building it is about is gone
function wishOver(w) {
  return !wishKind(w) || city.month >= w.at + WISH_MONTHS || wishFrom(w).length * 2 < w.from.length || (w.b && w.kind !== 'smoke' && !run.byId.has(w.b));
}

// what every building has had by now, so that it is never missed in a wish
function rememberServed() {
  for (const b of city.buildings) {
    const i = idx(b.x, b.y);
    let had = b.had || 0;
    if (b.type === 'house') had |= (effectMaps.park[i] ? 1 : 0) | (effectMaps.shop[i] ? 2 : 0) | (effectMaps.school[i] ? 4 : 0) | (effectMaps.clinic[i] ? 64 : 0);
    if (coverMap[i]) had |= 8;
    if (had !== (b.had || 0)) b.had = had;
  }
}

function wishMonth() {
  const s = wishState();
  if (city.milestone < 1) s.next = city.month + WISH_FIRST;
  rememberServed();
  // was anything built, bought or given a level this month?
  const sign = city.nextId * 1000 + city.buildings.reduce((n, b) => n + (b.up || 0), 0);
  s.quiet = sign === s.sign ? s.quiet + 1 : 0;
  s.sign = sign;
  const before = s.news.length;
  s.news = s.news.filter((m) => m > city.month);
  if (s.news.length !== before) run.statsDirty = true;       // fewer newcomers again
  if (city.titledAt[city.milestone] === city.month) return;  // the month of a title has its own day
  if (s.now) {
    if (wishMet(s.now)) grant(s);
    else if (wishOver(s.now)) endWish(s);
  } else if (city.month >= s.next - (s.quiet >= WISH_QUIET ? WISH_SOON : 0)) askWish();
}
function endWish(s) { s.now = null; s.next = city.month + WISH_EVERY; }
function grant(s) {
  const w = s.now, kind = wishKind(w), homes = wishFrom(w), b = run.byId.get(w.b);
  s.news.push(city.month + WISH_NEWS);
  city.money += w.pay;
  // the same people do not ask for the same thing twice
  if (kind.bit) for (const h of homes) h.had = (h.had || 0) | kind.bit;
  if (b && (w.kind === 'nicer' || w.kind === 'full')) b.asked = w.up;
  if (w.kind === 'big') s.gone.push(w.type + w.up);
  endWish(s);
  run.statsDirty = true;
  GameEvents.emit('wishDone', { wish: w, pay: w.pay, homes });
}
// The next wish, or none: not in a city before its first title, nor in one with a trouble of its own
function askWish() {
  const s = wishState();
  if (city.milestone < 1 || city.flood || city.buildings.some((b) => b.fire) || troubles().length) return null;
  refreshStats();
  updateEffects();
  const start = WISHES.findIndex((k) => k.id === s.last) + 1;
  for (let k = 0; k < WISHES.length; k++) {
    const kind = WISHES[(start + k) % WISHES.length], w = kind.find();
    if (!w) continue;
    s.last = kind.id;
    s.now = { kind: kind.id, type: w.type, up: w.up || 0, b: w.b || 0, from: w.from.map((b) => b.id), at: city.month, pay: w.pay, x: w.x, y: w.y };
    GameEvents.emit('wish', { wish: s.now });
    return s.now;
  }
  return null;
}
