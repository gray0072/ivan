'use strict';

// Vesper Drive — the story without the game: the bot of tools/career-check.js plays whole careers, every step tells Story.on what happened, as game.js will.
// Checks that every scene is reached and none comes twice, that each fits its moment, the length of the opening, the radio, the hints, all
// texts in three languages, and that a car can get to every hidden thing. Exits 1 on a miss.
//   bash vesper-drive/tools/cpu4.sh node vesper-drive/tools/story-check.js            all (about 30 s)
//   … --saves <file> [child 2]   the saves of one career for tools/end-check.js: before each leader, before the Last Lap, after the end
//   … --log average 3 [--unlucky] [--collector]   the story of one player as it is told · --radio   what Dusk FM says in it · --seeds 4   careers of each kind (default 6)
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), args = process.argv.slice(2), has = (a) => args.includes(a), SEEDS = has('--seeds') ? +args[args.indexOf('--seeds') + 1] : 6;
let failed = 0;
const test = (name, ok, more) => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${more ? '  · ' + more : ''}`); };
const len = (s) => [...s].length, few = (l) => (l.length ? `${l.length}: ${l.slice(0, 4).join(' | ')}` : '');

// the bot: the first half of career-check.js with the story added to its files. Every place that is patched must still be there
function bot() {
  let src = fs.readFileSync(path.join(__dirname, 'career-check.js'), 'utf8');
  const cut = src.indexOf('// ----- the career -----'), swap = (a, b) => { if (src.split(a).length !== 2) throw new Error('story-check: career-check.js has changed, look for ' + a); src = src.replace(a, () => b); };
  if (cut < 0) throw new Error('story-check: career-check.js has changed: no "the career" part');
  src = src.slice(0, cut);
  swap("'data/career.js', ", "'data/career.js', 'data/story.js', 'data/hints.js', 'data/finds.js', 'data/texts-story.js', ");
  swap("['build', 'board', 'career', 'world', 'cruise'].map", "['build', 'board', 'career', 'world', 'cruise', 'story'].map");
  swap('const fresh = what => {', 'const fresh = play.fresh = what => {');
  swap('return { Cruise, World, WORLD, ', 'return { Cruise, World, WORLD, Story, STORY, STORY_IDS, STORY_RULES, STORY_TITLES, CAST, RADIO, PASSING, FATES, HINTS, HIDES, STORY_TEXT, RIVAL_BY_ID, YOU, ');
  return new Function('require', '__dirname', 'process', src + '\nreturn { G, play, PLAYERS };')(require, __dirname, { argv: [] });
}
const { G, play, PLAYERS } = bot(), { Story, STORY, STORY_IDS, STORY_RULES, RADIO, PASSING, FATES, HINTS, HIDES, STORY_TEXT, Career, Board, CAREER } = G;

// ----- the career tells the story: the same calls as the table in spec/contracts.md -----
const seenBy = {}, bad = [], log = has('--log'), airtime = has('--radio');
let run = null;
const told = (save, live) => {
  for (let s; (s = Story.next(save, live));) {
    const id = s.id, L = STORY[id];
    if (run.told.has(id)) bad.push(id + ' twice');
    run.told.add(id); seenBy[id] = (seenBy[id] || 0) + 1; if (run.playing && play.fresh) play.fresh('scene');
    // is it true at the moment it is shown?
    const c = save.story, not = (why) => bad.push(id + ': ' + why);
    if (id.startsWith('before-') && (c.leaders.includes(L.id) || (L.id === G.CHAMPION.id && save.board.crown))) not('already beaten');
    if (id.startsWith('won-') && L.id !== G.CHAMPION.id && !c.leaders.includes(L.id)) not('not beaten');
    if (id.startsWith('district-') && !Career.open(save).includes(L.id || 'old')) not('closed');
    if (L.place && Career.place(save) > L.place) not('place ' + Career.place(save));
    if (L.title === 'find' && !c.finds.concat(c.tapes).includes(L.id)) not('not found');
    if (id === 'ending' && save.career.lap !== 'won') not('not won');
    for (const l of s.lines) { const t = l.key.replace(/\{(\w+)\}/g, (m, k) => l.params[k] || m); if (/[{}]/.test(t)) not('an empty ' + t); if (log) console.log(`  ${save.day}/${save.hour.toFixed(0)}h ${id.padEnd(20)} ${(l.name || '').padEnd(14)} ${t}`); }
    Story.done(save, id);
  }
};
const say = (save, name, data) => { Story.on(save, name, data); told(save, true); told(save, false); };
const wrap = (name, after, before) => { const f = Career[name]; Career[name] = function (save, ...a) { if (run && before) before(save, a); const place = run && save.board ? Career.place(save) : 100, r = f.call(Career, save, ...a); if (run) after(save, r, a, place); return r; }; };
const board = (save, was) => { const place = Career.place(save); if (place < was) say(save, 'board', { place, was }); };
wrap('start', (save) => { Story.ready(save); say(save, 'start'); say(save, 'drive'); });
wrap('finish', (save, r, [race], was) => {
  if (!r.ok) return;
  if (!run.told.has('district-' + race.district)) say(save, 'district', { id: race.district });
  say(save, 'at', { type: 'race' }); say(save, 'raceEnd', { won: r.won }); board(save, was);
  if (r.named) say(save, 'street', { words: { street: 'x' } });
});
const keep = (name, save) => { if (run.saves && !run.saves[name]) run.saves[name] = JSON.parse(JSON.stringify(Object.assign({ v: 1 }, save))); };
wrap('leaderDriver', (save, r, [id, more]) => { if (more === undefined) say(save, 'leader', { id }); }, (save, [id, more]) => { if (more === undefined) keep(id, save); });
wrap('leaderDone', (save, r, [id, won], was) => { if (!r.ok) return; say(save, 'leaderEnd', { id, won: !!won }); if (r.opened) say(save, 'opened', { id: r.opened }); board(save, was); },
  (save, a) => { if (run.unlucky && !save.career.tries[a[0]]) a[1] = false; });       // this player loses the first try against everybody
wrap('fit', (save, r) => { if (r.ok) { say(save, 'fit'); say(save, 'garage'); } });
wrap('buyCar', (save, r, [id, trade]) => { if (r.ok) say(save, trade ? 'carTrade' : 'carBuy', { id, words: { car: G.CARS[id].name } }); });
wrap('sellCar', (save, r) => { if (r.ok) say(save, 'carSell'); });
wrap('find', (save, r, [id]) => { if (r.ok) say(save, 'found', { id, built: r.car !== null }); });
// the bot of career-check seldom comes at dawn or dusk; a collector takes everything as soon as it is open, the others take the rest after the end
const collect = (save) => { const hour = save.hour, H = { dawn: 6, dusk: 19, night: 23 }; for (const f of Career.findsOpen(save)) { save.hour = H[f.when] || 12; Career.find(save, f.id, { tide: true, dark: f.district }); } save.hour = hour; };
wrap('day', (save) => { if (save.story.seen) { say(save, 'garage'); say(save, 'day'); if (run.collector) collect(save); } });      // the bot lets the time pass in the garage
wrap('lapGrid', (save) => { say(save, 'lap'); for (const id of G.DISTRICT_IDS) say(save, 'lapDistrict', { id }); }, (save) => keep('lap', save));
wrap('lapDone', (save, r) => { if (r.ok) say(save, 'lapEnd', { won: r.won }); }, (save, a) => { if (run.unlucky && !save.career.tries.lap) a[0] = 2; });

// afterwards: a second car bought and sold, one more day
const career = (P, seed, unlucky, collector, saves) => {
  run = { told: new Set(), unlucky, collector, saves };
  run.playing = true; play.fresh = null; const r = play(P, seed), s = r.save, was = run; run.playing = false;
  if (r.stuck) bad.push('career stuck: ' + r.stuck);
  keep('end', s); if (saves) { run = null; return { save: s }; }
  collect(s); s.credits += 1e6; const other = G.CAR_IDS.find((c) => Career.canBuyCar(s, c).ok); Career.buyCar(s, other); Career.sellCar(s, s.now); s.day++; Career.day(s);
  run = null; return { save: s, told: was.told, gap1: r.gap1 };
};
if (log) { const i = args.indexOf('--log'); career(PLAYERS[args[i + 1]] || PLAYERS.average, +args[i + 2] || 1, has('--unlucky'), has('--collector')); process.exit(0); }

if (has('--saves')) {
  const i = args.indexOf('--saves'), saves = {}; career(PLAYERS[args[i + 2]] || PLAYERS.child, +args[i + 3] || 2, false, false, saves);
  fs.writeFileSync(args[i + 1], JSON.stringify(saves)); console.log('saves: ' + Object.keys(saves).join(' ')); process.exit(bad.length ? 1 : 0);
}

const all = [];
if (!airtime) {
  for (const P of Object.values(PLAYERS)) for (let k = 1; k <= SEEDS; k++) all.push(career(P, k, k === SEEDS, k === 1));
  // an own route won three times: the bot never draws one
  run = { told: all[0].told }; const s = all[0].save; s.routes = [{ name: 'x', gates: [], wins: CAREER.route.wins - 1, district: 'old' }];
  Career.finish(s, Career.route(s, 0), { place: 1, of: 6, order: ['you'] }); run = null;
  const waits = all.map((r) => r.gap1).filter((g) => g !== undefined).sort((a, b) => a - b), long = waits.reduce((a, g) => a + g, 0) / waits.length;
  test('in the first hour something new at least every 5 min, scenes counted', long <= 5.2 && waits[waits.length >> 1] <= 5.2, `longest wait of a career: mean ${long.toFixed(1)} min, half of them under ${waits[waits.length >> 1].toFixed(1)}, the worst ${waits[waits.length - 1].toFixed(1)}`);
  const never = STORY_IDS.filter((id) => !seenBy[id]);
  test('every scene is reached', !never.length, few(never) + (never.length > 4 ? ' … ' + never.slice(4).join(' ') : '') || `${STORY_IDS.length} scenes in ${all.length} careers, ${Math.round(all.reduce((a, r) => a + r.told.size, 0) / all.length)} in one`);
  test('none twice, each true at its moment', !bad.length, few([...new Set(bad)]));
  // what a whole career must have told, whatever the player did
  const must = STORY_IDS.filter((id) => /^(open-(home|garage|drive|race)|district-|before-|won-|noor-|lap-(open|before|won)|ending|after|part-|tape-|halcyon|tapes-all)/.test(id)), miss = [];
  for (const r of all) for (const id of must) if (!r.told.has(id)) miss.push(id);
  test('the main line is whole in every career', !miss.length && all.every((r) => r.told.has('open-won') !== r.told.has('open-lost')), few([...new Set(miss)]) || must.length + ' scenes');
  const copy = JSON.parse(JSON.stringify(s)); Story.ready(copy);
  test('a save goes round unchanged, a broken one is mended', JSON.stringify(copy) === JSON.stringify(s) && !!Story.ready(Object.assign({}, s, { story: { leaders: [], tapes: [], finds: [], seen: 4, queue: ['x', 'ending', 'ending'], words: [], hints: 7, radio: 'x' } })).story.queue.length, `${(JSON.stringify(s.story).length / 1024).toFixed(1)} kB`);
  test('everything can be read again', Story.list(s).length === s.story.seen.length && Story.list(s).every((x) => x.title.key && !/undefined/.test(JSON.stringify(x))));
}
{ // skipped, waiting, in order
  const s = { difficulty: 'easy', routes: [], cars: [], owned: {} }; Career.start(s, 'pip', 4); Story.ready(s);
  const a = Story.on(s, 'start').map((x) => x.id), one = Story.next(s).id; Story.on(s, 'start'); Story.done(s, one);
  const two = Story.next(s).id; Story.on(s, 'drive'); const strip = Story.next(s, true).id; Story.on(s, 'raceEnd', { won: false });
  test('one at a time, in order, a strip ends with its race', a.join() === 'open-home,open-garage' && one === a[0] && two === a[1] && strip === 'open-drive' && !Story.next(s, true) && s.story.seen.includes('open-drive') && s.story.queue.join() === 'open-garage,open-lost');
  Career.leaderDone(s, 'tomas-quill', true); Board.row(s.board, G.YOU).rating = Board.points(22); Board.cap(s.board);
  test('a jump over several places tells only the highest', Story.on(s, 'board').map((x) => x.id).join() === 'board-25' && s.story.seen.includes('board-75'));
  test('a hint comes once, two never together', !!Story.hint(s, 'corner', { t: 5 }) && !Story.hint(s, 'corner', { t: 50 }) && !Story.hint(s, 'wall', { t: 9 }) && !!Story.hint(s, 'wall', { t: 20 }) && /handbrake/.test(Story.hint(s, 'slide', { input: 'touch', t: 40 }).key));
}

// ----- the radio: twenty days of one player whose career moves on -----
{
  const s = { difficulty: 'medium', routes: [], cars: [], owned: {} }, rng = G.Utils.rng(5), used = {}, at = [], wrong = [];
  Career.start(s, 'pip', 11); Story.ready(s);
  let calls = 0, silent = 0, news = 0, n = 0, near = 1e9, weather = 'clear', dark = null, district = 'old';
  const step = ['won-tomas-quill', 'noor-1', 'won-juno-kask', 'won-iris-vane', 'tape-7', 'won-berta-flint', 'won-elio-marsh', 'halcyon', 'won-sunny-rask', 'tapes-all', 'ending'];
  for (let d = 0; d < 60; d++) {
    if (d % 3 === 2 && step.length) { const id = step.shift(); s.story.seen.push(id); if (id.startsWith('won-')) s.story.leaders.push(id.slice(4)); Board.gain(s.board, 260); }
    if (d === 40) s.routes = [{ name: 'Mine', gates: [], wins: 3 }];
    if (d === 45) { Board.gain(s.board, 9999); }                                   // place 2
    if (d === 50) { s.board.crown = true; Board.row(s.board, G.YOU).rating = 9999; Board.cap(s.board); }
    for (let h = (d % 3) / 2; h < 24; h += STORY_RULES.radioGap) {
      s.hour = h; if (rng() < 0.2) weather = ['clear', 'overcast', 'rain', 'fog'][Math.floor(rng() * 4)]; if (rng() < 0.3) district = G.DISTRICT_IDS[Math.floor(rng() * 6)];
      dark = rng() < 0.12 ? G.DISTRICT_IDS[Math.floor(rng() * 6)] : null;
      const now = { weather, tide: Math.cos(h / 12.4 * 6.283 + d) > 0.5, dark, cut: Career.cut(s, s.day), district }, soon = Story.cutSoon(s, now), first = soon && s.story.radio.cut !== s.day, l = Story.radio(s, now); calls++;
      if (first && (!l || l.id === 'news' || !RADIO[l.id][0].cut)) wrong.push('no warning of the cut'); if (l && l.id !== 'news' && RADIO[l.id][0].cut && !first) wrong.push('a warning out of time');
      if (Story.radio(s, now)) wrong.push('two at once');
      if (!l) { silent++; continue; }
      n++; if (l.id === 'news') { news++; continue; }
      if (at[l.id] !== undefined && !RADIO[l.id][0].cut) near = Math.min(near, n - at[l.id]); at[l.id] = n; used[l.id] = (used[l.id] || 0) + 1;
      const w = RADIO[l.id][0], text = l.key.replace(/\{(\w+)\}/g, (m, k) => (l.params[k] === undefined ? m : l.params[k]));
      if (/[{}]/.test(text) || (w.weather && w.weather !== weather) || (w.dark && !dark) || (w.district && w.district !== district) || (w.crown && !s.board.crown) || (w.before && s.story.seen.includes(w.before))) wrong.push(text);
      if (airtime) console.log(`day ${d + 1} ${String(h).padStart(4)}  ${text}`);
    }
    s.day++; Career.day(s);
  }
  const never = RADIO.map((r, i) => i).filter((i) => !used[i]).map((i) => RADIO[i][1].slice(0, 40));
  test('every line of the radio is heard', RADIO.length >= 60 && !never.length, few(never) || `${RADIO.length} lines, ${news} times the news of the Board`);
  test('each at its moment, none again too soon', !wrong.length && near > STORY_RULES.radioMemory * 0.9 && silent < calls * 0.05, few(wrong) || `${near} lines between the same two, silent ${silent} times of ${calls}`);
}
if (airtime) process.exit(0);

// ----- the words -----
{
  const keys = new Map(), add = (k, max = 140) => keys.set(k, max), shape = [];
  for (const id of STORY_IDS) {
    const s = STORY[id], strip = !!s.live;
    if (s.lines.length < (strip ? 1 : 2) || s.lines.length > 5) shape.push(`${id} ${s.lines.length} lines`);
    if (!G.STORY_TITLES[s.title] && s.title !== 'find' && !G.DISTRICT_IDS.some((d) => G.DISTRICTS[d].name === s.title)) add(s.title, 40);
    for (const [who, t] of s.lines) { add(t); if (who && !G.CAST[who] && !G.RIVAL_BY_ID[who]) shape.push(id + ' who is ' + who); }
    for (const k of [].concat(s.need || [], s.not || [])) if (!STORY[k]) shape.push(id + ' needs ' + k);
    if (id.startsWith('tape-')) for (const [lang, lo, hi] of [['en', 60, 110], ['ru', 55, 115], ['sv', 55, 115]]) { const n = s.lines.filter((l) => l[0] === 'viggo').map((l) => (lang === 'en' ? l[1] : STORY_TEXT[lang][l[1]] || '')).join(' ').split(/\s+/).length; if (n < lo || n > hi) shape.push(`${id} ${lang} ${n} words`); }
  }
  for (const f of G.FINDS.concat(G.TAPES)) if (!STORY[f.id] || !HIDES[f.id]) shape.push(f.id + ' has no scene or place');
  const names = new Set(JSON.stringify(require('./lib.js').load().CITY).match(/"(?:[^"\\]|\\.)*"/g).map((t) => JSON.parse(t)));      // names of the city, for the map
  for (const k in STORY_TEXT.ru) if (names.has(k)) add(k, 40);
  Object.values(G.STORY_TITLES).forEach((t) => add(t, 60)); Object.values(G.CAST).forEach((p) => add(p.role, 40));
  Object.values(PASSING).forEach((l) => l.forEach((k) => add(k, 70))); FATES.forEach((f) => add(f[1])); if ([...G.LEADER_IDS, G.CHAMPION.id].some((id) => !PASSING[id] || PASSING[id].length !== 2)) shape.push('a leader without a word on the way');
  RADIO.forEach((r) => { add(r[1]); if (r[0].shown && !STORY[r[0].shown]) shape.push('radio ' + r[0].shown); });
  Object.values(HINTS).forEach((h) => (typeof h === 'string' ? add(h) : ['keys', 'pad', 'touch'].forEach((d) => add(h[d])))); Object.values(HIDES).forEach((h) => add(h.riddle));
  test('scenes of 2–5 lines, tapes of 60–110 words, known people', !shape.length, few(shape));
  const long = [...keys].filter(([k, max]) => len(k) > max).map(([k]) => k), holes = (t) => (t.match(/\{\w+\}/g) || []).sort().join();
  test('no English text is too long', !long.length, few(long) || keys.size + ' texts');
  for (const lang of ['ru', 'sv']) {
    const T = STORY_TEXT[lang], out = [];
    for (const [k, max] of keys) { if (!T[k]) out.push('missing ' + k); else if (holes(T[k]) !== holes(k)) out.push('holes ' + k); else if (len(T[k]) > max) out.push(len(T[k]) + ' letters ' + T[k]); else if (lang === 'ru' && /[a-z]/i.test(T[k].replace(/\{\w+\}|Halcyon|FM|View|Shift|Enter|RB/g, '').replace(/\b[WADSRMEBX]\b/g, ''))) out.push('English in ' + T[k]); }
    for (const k in T) if (!keys.has(k)) out.push('not used ' + k);
    for (const k in T) if (G.CAREER_TEXT[lang][k] && G.CAREER_TEXT[lang][k] !== T[k]) out.push('two translations of ' + k);
    // "you" + a past form shows a gender: ты был, ты сказал, ты сама
    if (lang === 'ru') for (const k in T) if (/(^|[^а-яё])ты\s+(?:[а-яё]+\s+){0,2}?[а-яё]+(?:ал|ял|ил|ел|ла|лся|лась)(?![а-яё])/i.test(T[k]) || /(^|[^а-яё])ты\s+(сам|сама|один|одна|должен|должна|готов|готова|рад|рада)(?![а-яё])/i.test(T[k])) out.push('gender? ' + T[k]);
    test(`every text in ${lang}`, !out.length, few(out));
  }
}

// ----- the city: the opening and the hiding places -----
{
  const { City, CITY } = require('./lib.js').load(), city = City.compile(CITY), hit = [], at = (x, z, y) => Object.assign({}, City.ground(city, x, z, y));
  const words = ['open-home', 'open-garage'].flatMap((id) => STORY[id].lines).map((l) => l[1]).join(' ').split(/\s+/).length;
  const g = city.places.find((p) => p.id === 'garage'), r = city.places.find((p) => p.id === 'race-old'), way = City.route(city, g, r).length, sec = words / 3 + way / 11 + 10;
  test('racing within two minutes', sec < 120 && way > 100, `${words} words, ${Math.round(way)} m to Wallgate: ${Math.round(sec)} s`);
  // a car of 1.3 m radius looks for a way from the thing to a road, over ground it can climb and water it can stand in
  const reach = (x, z, tide) => {
    City.setTide(city, tide ? 0 : 1);
    const g0 = at(x, z, null), q = [[x, z, g0.y, 0]], seen = new Set();
    if (g0.water > 0.3) return null;
    for (let i = 0; i < q.length && i < 9000; i++) {
      const [a, b, h, d] = q[i], e = at(a, b, h);
      if (e.road >= 0 && !['motorway', 'ramp'].includes(city.roads[e.road].kind) && (tide || city.roads[e.road].kind !== 'seabed')) return { d, road: city.roads[e.road] };
      for (const [u, v] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) {
        const X = a + u, Z = b + v, k = Math.round(X) + ',' + Math.round(Z); if (seen.has(k) || Math.hypot(X - x, Z - z) > 140) continue;
        seen.add(k); const n = at(X, Z, h);
        if (Math.abs(n.y - h) <= 1 && n.water <= 0.3 && n.ny > 0.8 && !City.hits(city, X, Z, n.y + 0.5, 1.3, hit)) q.push([X, Z, n.y, d + 2]);
      }
    }
    return null;
  };
  const wrong = [], count = {}, far = [];
  for (const f of G.FINDS.concat(G.TAPES)) {
    const h = HIDES[f.id]; if (!h) continue;
    City.setTide(city, 1);
    const tide = f.when === 'tide', p = at(h.x, h.z, null), near = City.nearestRoad(city, h.x, h.z, p.y), way = reach(h.x, h.z, tide), edge = near.dist - city.roads[near.road].width / 2;
    if (p.district !== f.district) wrong.push(`${f.id} lies in ${p.district}, not ${f.district}`);
    if (City.hits(city, h.x, h.z, p.y + 0.5, 0.4, hit)) wrong.push(f.id + ' is inside something');
    if (!way) wrong.push(f.id + ' cannot be reached');
    if (tide && !(p.water > 1 || city.roads[near.road].kind === 'seabed')) wrong.push(f.id + ' is not on the Low Road');
    if (p.road >= 0 && ['avenue', 'street', 'motorway'].includes(city.roads[p.road].kind)) wrong.push(f.id + ' lies on ' + city.roads[p.road].name);
    count[f.district] = (count[f.district] || 0) + 1; far.push(Math.round(edge));
  }
  test('eighteen hiding places: on the ground, in their district, a car gets there', !wrong.length, few(wrong) || Object.entries(count).map(([d, n]) => d + ' ' + n).join(' · ') + `; ${Math.min(...far)}–${Math.max(...far)} m from the kerb`);
  const w = (k) => G.FINDS.concat(G.TAPES).filter((f) => f.when === k).length;
  test('two on the Low Road, two in a power cut', w('tide') === 2 && w('dark') === 2 && Object.keys(count).length === 6);
}
console.log(failed ? `story-check: ${failed} FAILED` : 'story-check: all goals met');
process.exit(failed ? 1 : 0);
