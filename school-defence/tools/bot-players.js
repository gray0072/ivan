'use strict';

// School Defence — the players of tools/day-bot.js: how each of them looks at the yard and what it does. They use only the
// public functions of sim/, at human speed. The game's names (S, POSTS, build …) are the globals of tools/sim-load.js.
//
//   nothing   builds nothing, throws nothing
//   simple    the cheapest shooter lane by lane, a stone now and then
//   child     eight years old: like simple, but a stone only every 5 s, a wall of desks now and then, one teacher and that
//             one late, some days slower than others
//   good      looks at what comes: mixed posts, walls, levels, masteries, teachers on packs, repairs, stones that interrupt
//   human     a child of ten who likes the game: like good, but looks at the yard once in 1.2 s, reacts 0.6 s late, throws
//             at the wrong zombie one time in four, forgets repairs, picks masteries, teachers and one post at random
// A restriction can follow after a plus: good+only:chalk, good+no:teachers, good+no:stones, good+no:desk (is there one way
// to win everything?), good+with:band (likes the School Band most of all: is a post worth its parts?),
// human+saves:a (never spends the last third of what the day gave so far),
// good+a:band, good+b:band (likes it too and always takes the first or the second mastery).
//
//   Bot.playDay(day, difficulty, player, seed, progress, hpFactor, log)   Bot.usualProgress(day, player)   Bot.shop(p, player)

require('./sim-load')();

// where the zombies of the day were knocked out: the mean x says how much of the yard they cross
let koSum = 0, koCount = 0;
GameEvents.on('ko', ({ z }) => { koSum += z.x; koCount++; });
// what was built (how many of each kind) and which masteries were taken ('chalka', 'soapb')
let kinds = {}, masteries = {};
GameEvents.on('build', ({ post }) => { kinds[post.kind] = (kinds[post.kind] || 0) + 1; });
GameEvents.on('upgrade', ({ post }) => { if (post.mastery) masteries[post.kind + post.mastery] = (masteries[post.kind + post.mastery] || 0) + 1; });

const DAY_LIMIT = 1500;       // s: longer means a day that does not end
// act: s between two actions of the hand; look: s between two looks when there is nothing to do; late: s from seeing to
// throwing; hits: the share of taps that find their zombie; wrong: the share thrown at another one; tap: s between two
// stones at best; forgets: how often a repair is not thought of; spare: masteries, teachers, a post at random
const PLAYERS = {
  nothing: { act: 9, look: 9, late: 0, hits: 0, wrong: 0, tap: 9, forgets: 0 },
  simple: { act: 0.7, look: 0.2, late: 0, hits: 0.7, wrong: 0, tap: 1.6, forgets: 0 },
  child: { act: 1.5, look: 1, late: 0.6, hits: 0.8, wrong: 0, tap: 5, forgets: 0.5, moody: true },
  good: { act: 0.7, look: 0.2, late: 0, hits: 0.7, wrong: 0, tap: 0.3, forgets: 0 },
  human: { act: 1.4, look: 1.2, late: 0.6, hits: 0.85, wrong: 0.25, tap: 0.45, forgets: 0.5, random: true }
};
const FOND = 2.5;             // +with:<post>: how many times more it likes that post
const KEEN = 1.3, LEARNS = 5;    // +a:, +b:: it builds that post a little more often and takes it to its mastery first
const NEW_TOY = 1.25;          // … and a child the post that is new today
const MOOD = [0.7, 1.35];
const STARS = { nothing: [1], simple: [2, 1, 2], child: [2, 1, 2], good: [3, 2, 3], human: [2, 3, 2] }; // what each has earned by a day
const SHOPPING = {
  nothing: [],
  simple: ['slingshot', 'planks', 'pocket', 'room1', 'hands', 'lockers', 'fund', 'mop'],
  child: ['slingshot', 'planks', 'pocket', 'room1', 'hands', 'lockers', 'fund', 'mop'],
  good: ['slingshot', 'pocket', 'hands', 'planks', 'marbles', 'fund', 'ricochet', 'chemistry1', 'room1', 'pe1', 'lockers', 'bell', 'bigshot', 'chemistry2', 'mop', 'workshop', 'pe2',
    'room2', 'lamps', 'cook1', 'physics1', 'shutters', 'head1', 'receipts'],
  human: ['slingshot', 'planks', 'hands', 'pocket', 'room1', 'marbles', 'chemistry1', 'lockers', 'fund', 'mop', 'ricochet', 'pe1', 'bell', 'room2', 'bigshot', 'cook1', 'chemistry2',
    'lamps', 'workshop', 'shutters', 'physics1', 'receipts', 'pe2', 'head1']
};
const LATE_BUYS = ['craft1', 'cook2', 'physics2', 'head2', 'craft2'];
const base = (player) => player.split('+')[0];

function shop(p, player) {
  for (const id of player.startsWith('nothing') || ['simple', 'child'].includes(player) ? SHOPPING[base(player)] : [...SHOPPING[base(player)], ...LATE_BUYS]) {
    if (p.upgrades[id]) continue;
    const r = Progress.buy(p, id);
    if (!r.ok && r.why === '{n} stars short') break;
  }
}
// the progress a player of this kind would have on the morning of a day
function usualProgress(day, player) {
  const p = Progress.empty(), s = STARS[base(player)];
  for (let d = 1; d < day; d++) { p.stars.medium[d] = s[d % s.length]; shop(p, player); }
  return p;
}

// ── what a player sees ──

const alive = () => S.zombies.filter((z) => !zombieOut(z) && z.x <= 9.4);
const health = (z) => (z.def.doses && S.curing ? 200 : z.hp + z.armour * (z.def.shield ? 0.8 : 1.6));
const shooters = (lane) => S.posts.filter((p) => p.lane === lane && POSTS[p.kind].damage > 0);
const wetDay = () => S.weather.rain;
// How well a post works against what comes today (what a player learns from the briefing and the cards): the share of its
// damage that counts, over all zombies of the day by their health. fitOf[day] keeps it.
const fitOf = {};
function fit(kind) {
  const day = fitOf[S.day] || (fitOf[S.day] = {});
  if (day[kind]) return day[kind];
  const hit = POSTS[kind].kind, straight = POSTS[kind].act === 'straight';
  let sum = 0, all = 0;
  for (const wave of S.def.waves) for (const g of wave) {
    const z = ZOMBIES[g.kind], whole = z.hp + z.armour;
    let k = z.takes && z.takes[hit] !== undefined ? z.takes[hit] : 1;
    if (z.armour && z.shield) k *= straight ? 1 : Math.min(2, whole / z.hp);
    else if (z.armour && hit === 'light') k *= whole / (z.hp + z.armour / LIGHT_VS_ARMOUR);
    if (g.kind === 'floater' && !['static', 'drone', 'band'].includes(kind)) k *= 0.4;
    if (hit === 'zap' && !z.rubber && wetDay()) k *= POSTS.static.wetFactor;
    sum += whole * g.n * k;
    all += whole * g.n;
  }
  return day[kind] = sum / all;
}
// Damage a second against a usual crowd. MANY: how many zombies a hit finds, times how much of the time it has one, next
// to the Chalk Thrower (measured in played days); after the plus what a push or a slow is worth.
const MANY = { chalk: 1, tennis: 0.68, balloon: 3.3, books: 1, static: 2.6, band: 9, drone: 1.4, foam: 2.3 };
function firepower(kind, level, mastery) {
  const s = postStats(kind, level || 1, mastery);
  if (!s.damage) return 0;
  let one = s.damage * s.rate * MANY[kind] * fit(kind) * (kind === 'chalk' && wetDay() ? RAIN_CHALK : 1) * (kind === 'static' && S.weather.night ? 1.3 : 1);
  switch (kind + (mastery || '')) {
    case 'chalkb': one *= 1.5; break;
    case 'tennisa': one += 18; break;
    case 'tennisb': one *= 1.9; break;
    case 'balloona': one *= 1.5; break;
    case 'balloonb': one *= 1.4; break;
    case 'booksa': case 'booksb': one *= 1.7; break;
    case 'statica': one *= 1.5; break;
    case 'staticb': one *= 1 + 0.5 * armourShare(); break;
    case 'dronea': one *= 1.8; break;
    case 'droneb': one *= 1.5; break;
    case 'foama': one *= 1.6; break;
    case 'foamb': one *= 1.5; break;
  }
  return one + (kind === 'band' ? 20 * (mastery ? 2 : 1) : kind === 'foam' ? 5 : 0);
}
function armourShare() { let a = 0, all = 0; for (const w of S.def.waves) for (const g of w) { const z = ZOMBIES[g.kind]; all += g.n * (z.hp + z.armour); if (z.armourWhat !== 'cart') a += g.n * z.armour; } return a / all; }
const power = (p) => firepower(p.kind, p.level, p.mastery);
const free = (kind, lane, cols) => cols.find((col) => !S.blocked[lane + ',' + col] && !postAt(lane, col, POSTS[kind].floor));
const newPost = (day) => POST_IDS.find((id) => POSTS[id].opens === day);
const count = (kind, lane) => S.posts.filter((p) => p.kind === kind && p.lane === lane).length;
const dayKinds = () => Progress.dayZombies(S.day);

// ── the simple player ──

function simpleAct() {
  if (S.def.special === 'slingshot') return false;
  if (S.belt && !S.belt.some((k) => k !== 'desk')) {
    if (!S.belt.length) return false;
    const lane = S.lanes.slice().sort((a, b) => count('desk', a) - count('desk', b))[0], col = free('desk', lane, [5, 6, 4, 7]);
    return col !== undefined && build('desk', lane, col).ok;
  }
  const kind = S.belt ? S.belt.find((k) => k !== 'desk') : 'chalk';
  const lane = S.lanes.slice().sort((a, b) => shooters(a).length - shooters(b).length)[0];
  const col = free(kind, lane, [0, 1, 2, 3, 4, 5, 6, 7]);
  return col !== undefined && build(kind, lane, col).ok;
}
// a child that builds what it knows: a repair when it is thought of, the teacher when somebody is nearly in, every fifth a wall
function childAct(bot) {
  if (goodRepair(bot)) return true;
  const near = alive().filter((z) => z.x < 2.5).sort((a, b) => a.x - b.x)[0], teacher = Object.keys(S.teachers)[0];
  if (near && teacher && S.teachers[teacher].cd <= 0 && useTeacher(teacher, near.lane, Math.max(0.5, near.x)).ok) return true;
  if (S.day >= POSTS.desk.opens && !S.belt && S.posts.length % 5 === 4) {
    const lane = S.lanes.slice().sort((a, b) => count('desk', a) - count('desk', b))[0], col = free('desk', lane, [5, 6, 4, 7]);
    if (!count('desk', lane) && col !== undefined) return build('desk', lane, col).ok;
  }
  return simpleAct();
}
const simpleStone = () => alive().sort((a, b) => a.x - b.x)[0];

// ── the good player and the human one ──

// which posts and teachers to take (from day 15 and 16)
function pickLoadout(day, bot, p) {
  const kinds = Progress.dayZombies(day);
  const has = (...ids) => kinds.some((k) => ids.includes(k));
  // how much it does for its parts; a wall always; the floor when somebody slips. A child likes this and that
  const like = {};
  const was = S; // in the page (tools/page-bot.js) the day before is still open
  S = { day, def: DAYS[day], weather: DAYS[day].weather };
  for (const id of POST_IDS) like[id] = POSTS[id].damage ? firepower(id) / POSTS[id].price * (bot.random ? 0.8 + 0.5 * bot.chance() : 1) : id === 'desk' ? 9 : has('runner', 'football', 'jumper') ? 0.2 : 0.1;
  S = was;
  const posts = Progress.openPosts(p, day).sort((a, b) => like[b] - like[a]);
  const liked = { chemistry: 6, pe: 7, cook: 5, craft: 3, physics: 5.5, head: 6 };
  const teachers = Progress.openTeachers(p, day).sort((a, b) => liked[b] - liked[a]);
  for (const id of bot.random ? [newPost(day), bot.fond] : [bot.fond]) if (posts.includes(id)) posts.unshift(posts.splice(posts.indexOf(id), 1)[0]);
  if (bot.random) { // one post at random, any teachers
    if (posts.length > LOADOUT_POSTS) posts.splice(1 + Math.floor(bot.chance() * (LOADOUT_POSTS - 1)), 0, posts.splice(LOADOUT_POSTS + Math.floor(bot.chance() * (posts.length - LOADOUT_POSTS)), 1)[0]);
    teachers.sort(() => bot.chance() - 0.5);
  }
  return { posts: posts.slice(0, LOADOUT_POSTS), teachers: teachers.slice(0, LOADOUT_TEACHERS) };
}

function goodStone() {
  let best = null, top = -Infinity;
  for (const z of alive()) {
    const ahead = S.posts.some((p) => p.lane === z.lane && !POSTS[p.kind].floor && !POSTS[p.kind].tall && z.x - (p.col + 1) > -0.1 && z.x - (p.col + 1) < 1.3);
    let v = 20 - z.x * 1.5;
    if (S.curing) v += z.def.doses ? 12 : 0;
    else {
      if (z.act === 'cast' && !z.castDone && z.moves.stone) v += 100;
      else if (z.flags.pole && ahead) v += 60;
      else if (z.flags.balloon && z.x < 7.5) v += 45;
      else if (z.flight && z.x < 7) v += 50;
      else if (z.flags.charge && z.x < 8) v += 40;
      else if (z.flags.balloons > 0) v += 12;
      else if (z.flags.megaphone && !isQuiet(z)) v += 12;
      else if (z.flags.sign && !z.flags.signDown && z.x < 7) v += 14;
      if (S.time < z.immuneUntil && z.act !== 'cast' && !z.flags.balloon && !z.flags.charge && !z.flags.pole) v -= 9;
      if (z.def.dodges) v += 5;
      if (!shooters(z.lane).some((p) => p.col < z.x)) v += 8;
      if (z.boss) v -= 4;
    }
    if (v > top) { top = v; best = z; }
  }
  return best;
}

function goodTeacher() {
  const zs = alive();
  if (!zs.length) return false;
  const ready = (id) => S.teachers[id] && S.teachers[id].cd <= 0;
  const packAt = (r) => {
    let best = { v: 0 };
    for (const z of zs) {
      if (z.x < 1 || z.x > 8.5) continue;
      const v = zs.reduce((n, o) => n + (inArea(o, z.lane, z.x, r) ? Math.min(3, health(o) / 100) * (o.x < 4 ? 1.5 : 1) : 0), 0);
      if (v > best.v) best = { v, lane: z.lane, x: z.x };
    }
    return best;
  };
  if (ready('pe')) { const k = packAt(teacherStats('pe').r); if (k.v >= 4.5) return useTeacher('pe', k.lane, k.x).ok; }
  if (ready('head') && zs.filter((z) => z.x < 3.5).length >= 5) return useTeacher('head', 2, 4).ok;
  if (ready('chemistry')) { const k = packAt(teacherStats('chemistry').r); if (k.v >= 3.5) return useTeacher('chemistry', k.lane, Math.max(0.5, k.x - 0.7)).ok; }
  if (ready('cook')) { const k = packAt(2); if (k.v >= 5) return useTeacher('cook', k.lane, Math.min(8.5, k.x + 0.5)).ok; }
  if (ready('physics')) {
    const busy = zs.filter((z) => z.x < 7).length;
    if (busy >= 5) {
      const near = (lane) => S.posts.reduce((n, p) => n + (Math.abs(p.lane - lane) <= 1 && p.col <= 3 ? power(p) : 0), 0);
      const lane = S.lanes.slice().sort((a, b) => near(b) - near(a))[0];
      if (near(lane) > 60) return useTeacher('physics', lane, 2).ok;
    }
  }
  if (ready('craft')) {
    for (const lane of S.lanes) {
      const b = S.barricades[lane];
      const lost = b.hpMax - b.hp + S.posts.reduce((n, p) => n + (p.lane === lane ? (p.hpMax - p.hp) * (POSTS[p.kind].damage ? 2 : 1) : 0), 0);
      if (lost > 260) return useTeacher('craft', lane, 1).ok;
    }
  }
  return false;
}

function goodRepair(bot) {
  for (const lane of S.lanes) {
    const b = S.barricades[lane];
    const near = alive().some((z) => z.lane === lane && z.x < 4);
    if (!(b.broken && near) && !(b.hp < b.hpMax * 0.5 && (near || S.parts > 120))) continue;
    if (S.parts < 25 || (bot.forgets && bot.chance() < bot.forgets)) continue;
    return repair(lane).ok;
  }
  return false;
}

// Where each post goes, the best column first.
const PLACE = {
  chalk: [2, 1, 3, 0, 4], tennis: [2, 3, 1, 0, 4], balloon: [1, 2, 0, 3, 4], books: [3, 4, 2], static: [2, 3, 1, 0], band: [2, 3, 1, 4], drone: [1, 0, 2], foam: [4, 3, 2],
  desk: [4, 5, 3, 6], soap: [6, 5, 7, 4]
};
const GOOD_MASTERY = { chalk: 'a', desk: 'a', balloon: 'a', soap: 'b', tennis: 'b', books: 'a', static: 'a', band: 'a', drone: 'a', foam: 'a' };

// a wall is worth this share of the firepower behind it, soap this one; much more when a pack is running
const WALL_WORTH = 0.8, SOAP_WORTH = 0.15;
function goodBuild(bot) {
  const kept = bot.saves ? (S.def.parts * S.diff.parts + S.stats.partsEarned) / 3 : 0;
  const open = (kind) => (S.belt ? S.belt.includes(kind) : S.loadout.posts.includes(kind)) && !bot.no.has(kind) && (!bot.only || bot.only === kind);
  if (S.def.special === 'slingshot') {
    const p = S.posts.filter((q) => q.kind === 'desk' && canUpgrade(q).ok).sort((a, b) => a.hp - b.hp)[0];
    return !!p && S.parts >= upgradePrice(p) + 60 && upgradePost(p).ok;
  }
  // nobody pays for zombies today: a share of each box stays for the waves until the next one
  if (S.def.special === 'supplies') {
    const open = S.def.supplies.filter((b) => b.after <= S.wave).pop() || { after: 0, parts: S.def.parts };
    if (S.parts < open.parts * S.diff.parts * ([0.45, 0.25, 0.1][S.wave - open.after] || 0)) return false;
  }
  if (S.lanterns) {
    const lane = [2, 0, 4, 1, 3].find((l) => !count('lantern', l)), col = lane === undefined ? undefined : free('lantern', lane, [5, 4, 6]);
    if (col !== undefined && build('lantern', lane, col).ok) return true;
  }
  const zs = alive(), kinds = dayKinds(), newest = newPost(S.day);
  const lanes = S.lanes.map((lane) => {
    const mine = zs.filter((z) => inLane(z, lane));
    const has = shooters(lane).reduce((n, p) => n + power(p), 0) + S.posts.reduce((n, p) => n + (Math.abs(p.lane - lane) === 1 && ['drone', 'band', 'static'].includes(p.kind) ? power(p) * 0.4 : 0), 0);
    const threat = mine.reduce((n, z) => n + health(z) * (z.x < 4 ? 1.6 : 1), 0) + S.incoming.filter((q) => q.lane === lane).length * 100;
    return { lane, power: has, threat, need: (threat + 150) / (has + 4) };
  }).sort((a, b) => b.need - a.need);
  const slips = kinds.includes('jumper') || kinds.includes('runner') || kinds.includes('football');
  let best = null;
  const offer = (v, price, act) => { if (v > 0 && (!best || v > best.v)) best = { v, price, act }; };
  for (const l of lanes) {
    const shoots = shooters(l.lane);
    const gain = (kind, worth, extra) => {
      if (!open(kind)) return;
      const col = free(kind, l.lane, PLACE[kind]), price = S.belt ? 1 : POSTS[kind].price;
      if (col === undefined) return;
      offer(l.need * worth / (S.belt ? 60 : price) * (extra || 1) * (bot.fond === kind ? (bot.learns ? KEEN : FOND) : bot.random && kind === newest ? NEW_TOY : 1), S.belt ? 0 : price, () => build(kind, l.lane, col).ok);
    };
    const early = l.power < 14;
    gain('chalk', firepower('chalk'));
    gain('tennis', firepower('tennis'));
    // a splash is for packs and for what hides behind a sign; one for two lanes is enough at first
    gain('balloon', firepower('balloon'), early ? 0.6 : count('balloon', l.lane) ? 0.7 : 1.2);
    gain('books', firepower('books'), early ? 0.7 : count('books', l.lane) ? 0.8 : 1.2);
    gain('static', firepower('static'), early ? 0.6 : count('static', l.lane) ? 0.7 : 1.2);
    gain('band', firepower('band'), early ? 0.3 : S.posts.some((p) => p.kind === 'band' && Math.abs(p.lane - l.lane) <= 1) ? 0.4 : 1.2);
    gain('drone', firepower('drone'), early ? 0.6 : count('drone', l.lane) ? 0.6 : 1.2);
    gain('foam', firepower('foam'), early ? 0.6 : count('foam', l.lane) ? 0.5 : 1.2);
    // a pack of running ones is on its way: a wall stops them, on soap they fall
    const pack = [...S.incoming.filter((q) => q.lane === l.lane), ...zs.filter((z) => z.lane === l.lane && z.x > 5.5)].filter((q) => (q.def || ZOMBIES[q.kind]).runs).length;
    if ((l.power >= 14 || pack > 2 || bot.only) && count('desk', l.lane) < (bot.only ? 4 : 1)) gain('desk', bot.only ? 72 : (WALL_WORTH * l.power + 1) * (pack > 2 ? 2.5 : 1));
    if ((l.power >= 28 || pack > 2 || bot.only) && count('soap', l.lane) < (bot.only ? 6 : 2)) gain('soap', SOAP_WORTH * l.power + (pack > 2 ? 2 * pack : 0));
    const more = free('chalk', l.lane, PLACE.chalk) === undefined ? 1.4 : 1; // a full lane can only grow
    for (const p of S.posts) {
      if (p.lane !== l.lane || bot.no.has(p.kind) || p.mastery || p.kind === 'lantern') continue;
      const last = bot.learns && p.kind === bot.fond ? bot.learns : bot.random ? (p.id % 2 ? 'a' : 'b') : GOOD_MASTERY[p.kind];
      const learns = bot.fond === p.kind && bot.learns ? LEARNS : 1, next = p.level < 3 ? null : last, can = canUpgrade(p, next);
      if (!can.ok && can.why !== '{n} parts short') continue;
      if (!POSTS[p.kind].damage) {
        offer(l.need * (p.kind === 'desk' ? (p.hp < p.hpMax * 0.6 ? 0 : 7) : 2.5) / can.price * more * learns, can.price, () => upgradePost(p, next).ok);
        continue;
      }
      // the best of: one step, or saving up to the mastery
      let worth = 0, price = 0;
      for (let level = p.level + 1; level <= (Progress.masteriesOpen(S.day) ? 4 : Progress.maxLevel(S.day)); level++) {
        price += Math.round(POSTS[p.kind].price * (level > 3 ? MASTERY_PRICE : LEVEL_PRICE[level - 1]));
        worth = Math.max(worth, (firepower(p.kind, Math.min(3, level), level > 3 ? last : null) - power(p)) / price);
      }
      offer(l.need * worth * more * learns, can.price, () => upgradePost(p, next).ok);
    }
  }
  if (!best) return false;
  if (kept && best.price > S.parts - kept) return false;
  if (best.price > S.parts) {
    // saves for it while nothing presses, else takes the quick help
    const pressed = lanes[0].threat > lanes[0].power * 6 || (S.phase === 'ready' && !shooters(lanes[0].lane).length);
    if (!pressed) return false;
    const kind = ['chalk', 'tennis'].find(open), col = kind ? free(kind, lanes[0].lane, PLACE[kind]) : undefined;
    return col !== undefined && canBuild(kind, lanes[0].lane, col).ok && build(kind, lanes[0].lane, col).ok;
  }
  return best.act();
}

function goodCall() {
  if (S.phase !== 'break' || S.breakLeft < 4) return false;
  const zs = alive();
  const calm = S.lanes.every((lane) => {
    const has = shooters(lane).reduce((n, p) => n + power(p), 0);
    return zs.filter((z) => inLane(z, lane)).reduce((n, z) => n + health(z), 0) < has * 3 && S.barricades[lane].hp > S.barricades[lane].hpMax * 0.4;
  });
  return calm && zs.length < 4 && callNextWave() > 0;
}

// ── playing ──

// a player from its name: 'good+no:teachers', 'good+only:chalk'
function makePlayer(name, chance) {
  const bot = Object.assign({ chance, no: new Set(), only: null, fond: null }, PLAYERS[base(name)]);
  // a child has better and worse days: everything a third slower and wilder, or quicker and more careful
  if (bot.random || bot.moody) { const mood = MOOD[0] + chance() * (MOOD[1] - MOOD[0]); for (const k of ['act', 'look', 'late', 'wrong', 'tap']) bot[k] *= mood; }
  for (const part of name.split('+').slice(1)) { const [how, what] = part.split(':'); if (how === 'only') bot.only = what; else if (how === 'with') bot.fond = what; else if (how === 'saves') bot.saves = true; else if (how === 'a' || how === 'b') { bot.fond = what; bot.learns = how; } else bot.no.add(what); }
  const clever = () => goodRepair(bot) || (!bot.no.has('teachers') && goodTeacher()) || goodBuild(bot) || goodCall();
  bot.hand = base(name) === 'nothing' ? () => false : base(name) === 'simple' ? simpleAct : base(name) === 'child' ? () => childAct(bot) : clever;
  bot.aim = base(name) === 'nothing' || bot.no.has('stones') ? () => null : ['simple', 'child'].includes(base(name)) ? simpleStone : goodStone;
  bot.clever = base(name) === 'good' || base(name) === 'human';
  return bot;
}

// One day. Returns the figures of the table.
function playDay(day, difficulty, player, seed, progress, hpFactor, log, watch) {
  const bot = makePlayer(player, makeRng(seed * 31 + day * 7 + 5));
  let loadout = bot.clever && day >= LOADOUT_TEACHERS_DAY ? pickLoadout(day, bot, progress) : undefined;
  if (loadout && day < LOADOUT_POSTS_DAY) loadout.posts = undefined;
  if (bot.only && loadout) loadout.posts = [bot.only];
  if (base(player) === 'simple') loadout = { posts: ['chalk'] };
  if (base(player) === 'child') loadout = { posts: ['chalk', 'desk'] };
  startDay(day, { difficulty, seed, progress, hpFactor, loadout });
  let handAt = 0, stoneAt = 0, aimed = null, startedAt = null, emptyFor = 0, longestEmpty = 0, partsSum = 0, steps = 0, most = 0, busy = 0;
  koSum = koCount = 0;
  kinds = {}; masteries = {};
  // parts that lie about: more than 1.5 of the dearest post of the day; and danger in which there is nothing to do but throw stones
  const muchParts = 1.5 * Math.max(...S.loadout.posts.map((id) => POSTS[id].price));
  let richFor = 0, rich = 0, idleFor = 0, idle = 0;
  // danger: a zombie within 1.5 cells of the school or a barricade below half; the end: s from the last zombie to come to
  // the end of the day; overlap: how many waves came while one before was not over
  let danger = false, lastCame = 0, waveNow = 0, overlap = 0;
  while (!S.result && S.time < DAY_LIMIT) {
    simStep(SIM_DT);
    if (S.result) break;
    if (S.phase !== 'ready') {
      if (watch) watch(S);
      if (startedAt === null) startedAt = S.time;
      let n = 0, all = 0;
      for (const z of S.zombies) if (!zombieOut(z)) { all++; if (z.x <= COLS) n++; }
      most = Math.max(most, n);
      emptyFor = all ? 0 : emptyFor + SIM_DT;
      longestEmpty = Math.max(longestEmpty, emptyFor);
      partsSum += S.parts; steps++; if (n) busy++;
      richFor = S.parts > muchParts ? richFor + SIM_DT : 0;
      rich = Math.max(rich, richFor);
      danger = danger || S.zombies.some((z) => z.x < 1.5 && !zombieOut(z)) || S.barricades.some((b) => b.hp < b.hpMax / 2);
      if (S.wave < S.waves || S.queue.length) lastCame = S.time;
      if (S.wave > waveNow) { waveNow = S.wave; if (S.cleared < S.wave - 1) overlap++; }
      const helpless = S.parts < 30 && S.zombies.some((z) => z.x < 2 && !zombieOut(z)) && !Object.values(S.teachers).some((t) => t.cd <= 0);
      idleFor = helpless ? idleFor + SIM_DT : 0;
      idle = Math.max(idle, idleFor);
    }
    let acted = false;
    if (S.time >= handAt) {
      const before = S.parts;
      acted = bot.hand();
      if (acted) { handAt = S.time + bot.act; stoneAt = Math.max(stoneAt, S.time + bot.act / 2); if (log) log(before); }
      else if (S.phase === 'ready') startWaves();
      else handAt = S.time + bot.look;
    }
    // a stone: seen now, thrown `late` seconds later
    if (aimed && S.time >= aimed.at) {
      if (S.hero.reload <= 0) { if (bot.chance() < bot.hits) throwStone(aimed.id); aimed = null; }
    } else if (!aimed && !acted && S.time >= stoneAt && S.hero.reload <= 0) {
      let z = bot.aim();
      if (z) {
        if (bot.wrong && bot.chance() < bot.wrong) { const all = alive(); z = all[Math.floor(bot.chance() * all.length)]; }
        aimed = { id: z.id, at: S.time + (z.act === 'cast' ? bot.late : bot.late / 2) };
        stoneAt = S.time + Math.max(bot.tap / (bot.tap > 1 && S.def.special === 'slingshot' ? 5 : 1), heroStats().reload);
      }
    }
  }
  const r = S.result;
  return {
    stuck: !r, won: !!r && r.won, stars: r ? r.stars : 0, lost: r ? r.livesLost : 0, minutes: (S.time - (startedAt || 0)) / 60,
    parts: S.parts, meanParts: steps ? partsSum / steps : 0, empty: longestEmpty, most, koX: koCount ? koSum / koCount : 0, busy: steps ? busy / steps * 100 : 0, wave: S.wave, rich, idle, danger, end: S.time - lastCame, overlap: overlap / Math.max(1, S.waves - 1), kinds, masteries, stats: S.stats, posts: S.posts.length
  };
}

module.exports = { playDay, usualProgress, shop, pickLoadout, makePlayer };
