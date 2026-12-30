'use strict';

// School Defence — plays the game with real taps, a steps file for tools/cdp.js (about three minutes):
//   node --experimental-websocket tools/cdp.js school-defence/tools/play-check.js <out-dir> --limit 500
// On a phone (873 × 393, fingers) and a desktop (1366 × 768, the mouse and the keys): from an empty browser through the
// hero, the intro (Skip), the calendar and the briefing into day 1, builds, throws, repairs, wins; then day 4 on Hard without a post, which is lost.
// The clock of the game runs FAST times quicker; everything else is as a player does it. It also checks what a finger can
// get wrong: a card dragged onto the yard, a second finger, a zombie tapped while the hero reloads, a double tap on Sell,
// a stone at a zombie beside a post, the page hidden and shown again. Then the big days of the last weeks (LATE), each played
// to a win on Easy by the bot of tools/page-bot.js in the game's own loop, LATE_FAST times quicker, with pictures on the
// way: the night, the lanterns, the bosses, the cure, the ending. The numbers come from the data of the game.
// The first part is the hand of the player on a yard set up by the tool, at three sizes: a tap on a zombie at a door is a
// stone, whatever the barricade is; the repair button is clear of the zombies and the hero; a card stays picked; no tap
// without an answer. All the time (COVER) nothing that is said may hide an open lane with a zombie on it, or a button.
// Then the bosses (boss): 27 taps over the drawn body of each, in an empty yard and in one full of posts, are 27 stones; the
// Mayor's balloons; the cells beside a boss while a card is picked. Then what is said (more): when a boss comes to the door and when it got in, the hint about
// desks, how close a lost boss was and what else to try, the banner that comes again and again, the slow clock of the masteries, the shot of the Circus, the day of the slingshot, the things that lie unused. Then (cure) the last morning
// to the end, the boxes of day 28 and the two halves of a broken barricade.
// PART=hand, boss, more, cure, early (the taps of a first day) or late (the last weeks) runs one part, SIZE=873 or 1366 only one size of boss, more or cure. Prints FAIL lines and ends with "N problems".

const FAST = 5;
const COVER_MS = 350;
const LOST_DAY = 4;        // the day that is lost, on Hard
const LATE = (process.env.DAYS || '16,21,25,30').split(',').map(Number), LATE_FAST = 16;
const Watch = require('./page-bot.js');
const PART = process.env.PART || '', SIZE = +process.env.SIZE || 0;      // SIZE=873 or 1366: only that size of boss, more and cure

// runs in the page: ten looks a second; what is wrong for longer than COVER_MS (a big banner jumps away in 0.1 s) is kept
const COVER = `var Cover = { bad: {}, since: {}, looks: 0, said: 0, look() {
  if (typeof S === 'undefined' || !S || S.result || Flow.screen !== 'battle') { Cover.since = {}; return; }
  Cover.looks++;
  const now = {}, hit = (r, l, t, rr, b) => r.left < rr - 2 && r.right > l + 2 && r.top < b - 2 && r.bottom > t + 2, f = Hud.field();
  for (const id of ['banner', 'hint', 'refusal']) {
    const n = document.getElementById(id);
    if (id === 'hint' ? n.hidden || n.classList.contains('under') : !n.classList.contains('on')) continue;
    Cover.said++;
    const r = n.getBoundingClientRect(), what = id + ' "' + n.textContent.slice(0, 40) + '"';
    for (const z of S.zombies) {
      if (zombieOut(z) || z.x > COLS || !S.lanes.includes(z.lane)) continue;
      const c = View.cellRect(z.lane, 0), b = View.headPx(z);
      if (hit(r, f.x, c.y, f.x + f.w, c.y + c.h) || hit(r, b.x - b.half, Math.max(f.y, b.y - b.tall), b.x + b.half, b.y)) now[what + ' hides lane ' + z.lane] = 1;
    }
    for (const b of document.querySelectorAll('#bar button, #hud button, #overYard > .repair')) { const q = b.getBoundingClientRect(); if (!b.hidden && q.width && hit(r, q.left, q.top, q.right, q.bottom)) now[what + ' hides ' + (b.id || b.className)] = 1; }
  }
  const t = performance.now();
  for (const k of Object.keys(Cover.since)) if (!now[k]) delete Cover.since[k];
  for (const k of Object.keys(now)) { Cover.since[k] = Cover.since[k] || t; if (t - Cover.since[k] > ${COVER_MS}) Cover.bad[k] = 1; }
} }; setInterval(Cover.look, 100); 1`;
// … and a yard as the check wants it
const YARD = `var Yard = {
  set(day, posts, parts) {
    const p = Progress.empty(); Object.assign(p, { name: 'Captain Sock', named: true, look: 'boy' }); p.seen.intro = true;
    for (let d = 1; d < day; d++) p.stars.easy[d] = 3;
    for (const h of Hints.ids) p.hints[h] = true;
    Prefs.progress = p; Prefs.locked = true; Prefs.difficulty = 'easy'; Prefs.speed = 1;
    Flow.play(day); S.parts = parts; startWaves(); S.queue = []; Notify.clear(); Bubbles.hide();
    for (const [k, l, c] of posts) placePost(k, l, c, 1, 0);
  },
  // a zombie at every door, the barricades whole, damaged or broken; the clock of the game stands still after it
  doors(state) {
    Prefs.speed = 1; S.zombies.length = 0; S.parts = 900;
    for (const b of S.barricades) { b.broken = state === 'broken'; b.hp = state === 'whole' ? b.hpMax : state === 'broken' ? 0 : b.hpMax * 0.4; }
    for (const l of S.lanes) { const z = spawnZombie(['bucket', 'walker', 'big', 'runner', 'walker'][l], l, state === 'broken' ? 0.05 : 0.22, 1); z.hp = z.hpMax = 9999; }
    for (let i = 0; i < 3; i++) Flow.step(1 / 30);
    Prefs.speed = 0; Hud.update(0.1);
  },
  // a boss in the middle of the yard, alone or with a post in every cell it does not stand on; the clock stands
  boss(kind, full, more, day = 28) {
    Yard.set(day, [], 0); S.weather.night = false; Prefs.speed = 1;
    const lane = 2, z = spawnZombie(kind, lane, 4.6, 1); z.x = 4.6; S.boss = z; if (kind === 'circus' || kind === 'bus') z.phase = 2; Object.assign(z, more);
    const kinds = ['books', 'chalk', 'static', 'desk', 'drone'];
    if (full) for (let l = 0; l < 5; l++) for (let c = 0; c < 8; c++) if (!S.blocked[l + ',' + c] && !(inLane(z, l) && c >= 3 && c <= 5)) placePost(kinds[(l + c) % 5], l, c, 1 + (c % 3), 0);
    for (let i = 0; i < 3; i++) { z.x = 4.6; Flow.step(1 / 30); }
    if (more && more.act) { z.act = more.act; z.actAt = S.time; z.actT = 2; z.castDone = false; }
    S.shots.length = 0; Notify.clear(); Bubbles.hide(); PostCard.hide(); Prefs.speed = 0; Hud.update(0.1); View.draw(0.01);
    Yard.z = z; return 1;
  },
  // the pixels of the figure at these moments of what it does (a drawing of its own, not the outline the taps are measured with)
  pixels(ks = [0.5]) {
    const z = Yard.z, c = document.createElement('canvas'), g = c.getContext('2d'), b = View.headPx(z), s = View.geo.s * Crowd.fit(z).k, f = Hud.field();
    c.width = innerWidth; c.height = innerHeight; g.setTransform(s, 0, 0, s, b.x, b.y);
    for (const k of ks) Art.zombie(g, z.kind, { t: 0.3, act: z.act, k, walk: 0.2, seed: z.seed, armour: 1, flags: Object.assign({}, z.flags), boss: true, phase: z.phase, noShadow: true, solid: true });
    const d = g.getImageData(0, 0, c.width, c.height).data;
    return { w: c.width, y0: Math.ceil(f.y), y1: Math.floor(f.y + f.h) - 1, on: (x, y) => x >= 0 && x < c.width && d[(Math.round(y) * c.width + Math.round(x)) * 4 + 3] > 200 };
  },
  // nine heights of it, three places on each
  spots() {
    const p = Yard.pixels(), rows = [], out = [];
    for (let y = p.y0; y <= p.y1; y++) { const xs = []; for (let x = 1; x < p.w - 1; x++) if (p.on(x, y)) xs.push(x); if (xs.length > 5) rows.push([y, xs]); }
    for (let i = 0; i < 9; i++) { const [y, xs] = rows[Math.floor(((i + 0.5) / 9) * rows.length)]; for (const k of [1 / 6, 1 / 2, 5 / 6]) out.push([xs[Math.floor(k * xs.length)], y]); }
    return out;
  },
  // a post the boss covers a part of: a point of its cell that is clear of him by 16 px, whatever step he takes
  beside() {
    const p = Yard.pixels([0.1, 0.3, 0.5, 0.7, 0.9]), near = (x, y, r) => { for (let i = -r; i <= r; i += 2) for (let j = -r; j <= r; j += 2) if (p.on(x + i, y + j)) return true; return false; };
    for (const q of S.posts) { const c = View.cellRect(q.lane, q.col); if (inLane(Yard.z, q.lane)) continue; let hid = 0, free = null; for (let y = c.y + 4; y < c.y + c.h * 0.8; y += 3) for (let x = c.x + 4; x < c.x + c.w - 4; x += 3) { if (p.on(x, y)) hid++; else if (!near(x, y, 16)) free = [x, y, q.id]; } if (hid > 20 && free) return free; }
    return null;
  },
  ready() { S.hero.reload = 0; Yard.stones = S.stats.stones; PostCard.hide(); return 1; },
  tap(lane, share) { S.hero.reload = 0; Yard.stones = S.stats.stones; Yard.parts = S.parts; Yard.hp = S.barricades[lane].hp; const b = View.headPx(S.zombies.find((z) => z.lane === lane)); return [b.x, b.y - b.tall * share]; },
  stone: (lane) => S.stats.stones === Yard.stones + 1 && S.parts === Yard.parts && S.barricades[lane].hp === Yard.hp || [S.stats.stones - Yard.stones, S.parts - Yard.parts, S.barricades[lane].hp - Yard.hp].join(' '),
  // the repair buttons: big enough, in the window, on nobody
  buttons(n) {
    const list = [...document.querySelectorAll('.repair')], out = [], h = View.geo.hero, hs = { l: h.x - 24 * h.s, t: h.y - 90 * h.s, r: h.x + 26 * h.s, b: h.y };
    if (list.length !== n) out.push(list.length + ' buttons');
    const on = (r, l, t, rr, b) => r.left < rr && r.right > l && r.top < b && r.bottom > t;
    list.forEach((e, i) => {
      const r = e.getBoundingClientRect(), f = Hud.field();
      if (r.width < 39.5 || r.height < 39.5) out.push(i + ' is small ' + r.width + ' ' + r.height);
      if (r.left < 0 || r.top < f.y || r.bottom > f.y + f.h + 1) out.push(i + ' leaves the yard');
      if (on(r, hs.l, hs.t, hs.r, hs.b)) out.push(i + ' on the hero');
      if (S.zombies.some((z) => { const b = View.headPx(z); return on(r, b.x - b.half, b.y - b.tall, b.x + b.half, b.y); })) out.push(i + ' on a zombie');
      for (const q of list.slice(i + 1)) { const s = q.getBoundingClientRect(); if (on(r, s.left + 1, s.top + 1, s.right - 1, s.bottom - 1)) out.push('two buttons overlap'); }
      const b = e.querySelector('b'); if (b.scrollWidth > e.clientWidth || parseFloat(getComputedStyle(b).fontSize) < 15) out.push('the price of ' + i);
    });
    return out.join() || true;
  }
}; 1`;

module.exports = async ({ send, page: open, phone, desktop, ev, shot, tap, click, key, sleep, log }) => {
  // a busy machine loads the page slower
  const page = async (...a) => { await open(...a); for (let i = 0; i < 100 && (await ev('document.readyState === "complete" && typeof Flow !== "undefined" && typeof View !== "undefined"')) !== true; i++) await sleep(100); };
  let bad = 0, checks = 0;
  const is = async (what, js) => { checks++; const v = await ev(js); if (v !== true) { bad++; log('FAIL ' + what + ' (' + JSON.stringify(v) + ')'); } return v === true; };
  const middle = (sel) => ev(`(() => { const n = document.querySelector(${JSON.stringify(sel)}); if (!n || !n.offsetParent && getComputedStyle(n).position !== 'fixed') return null; const r = n.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);
  const cell = (lane, col) => ev(`(() => { const c = View.cellRect(${lane}, ${col}); return [c.x + c.w / 2, c.y + c.h * 0.6]; })()`);
  const zombie = () => ev(`(() => { const l = S && !S.result ? S.zombies.filter((z) => !zombieOut(z) && z.x < 9.3) : []; l.sort((a, b) => a.x - b.x); if (!l.length) return null; const b = View.headPx(l[0]); return [b.x, b.y - b.tall * 0.5, l[0].id]; })()`);
  const nextZombie = async () => { for (let w = 0; w < 100; w++) { const z = await zombie(); if (z) return z; await sleep(100); } return [400, 200]; };
  const press2 = async (sel) => { const p = await middle(sel); await (await ev('isCoarsePointer') ? tap : click)(p[0], p[1]); await sleep(120); };
  const touch = (type, points) => send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y, id]) => ({ x, y, id: id || 0 })) });

  const covered = async (who) => { const r = await ev('JSON.stringify([Object.keys(Cover.bad), Cover.looks, Cover.said])'); checks++; const [l, looks, said] = JSON.parse(r); if (l.length || !looks) { bad++; log('FAIL ' + who + ': ' + (l.join('; ') || 'nobody looked')); } else log(who + ': nothing hid a lane (' + looks + ' looks, ' + said + ' boxes)'); };

  // ---------- the hand ----------
  // no error of the page, counted by the text and the first lines of where it was
  const quiet = async (who) => is(who + ': no error in the page', 'Object.keys(PAGE_ERRORS).length === 0 || JSON.stringify(PAGE_ERRORS)');
  await send('Page.addScriptToEvaluateOnNewDocument', { source: "window.PAGE_ERRORS = {}; addEventListener('error', (e) => { const k = String(e.error && e.error.stack || e.message).split('\\n').slice(0, 5).join(' | '); PAGE_ERRORS[k] = (PAGE_ERRORS[k] || 0) + 1; })" });

  if (!PART || PART === 'hand') for (const [w, h, finger] of [[873, 393, 1], [740, 360, 1], [1366, 768, 0]]) {
    const who = 'hand ' + w, hit = finger ? tap : click;
    await (finger ? phone(w, h) : desktop(w, h));
    if (!finger) await send('Emulation.setEmitTouchEventsForMouse', { enabled: false });
    await page('school-defence', 900);
    await ev(`I18N.set('en', false); ${COVER.replace(/; 1$/, '')}; ${YARD}`);
    // a post stands beside two of the doors
    await ev(`Yard.set(6, [['chalk', 1, 1], ['chalk', 3, 0]], 900)`);
    for (const state of ['whole', 'damaged', 'broken']) {
      await ev(`Yard.doors('${state}')`);
      for (let lane = 0; lane < 5; lane++) for (const share of [0.8, 0.45, 0.12]) {
        const p = await ev(`Yard.tap(${lane}, ${share})`);
        await hit(p[0], p[1]); await sleep(25);
        await is(`${who}: a tap on the zombie at a ${state} barricade, lane ${lane}, at ${share}`, `Yard.stone(${lane})`);
      }
      await is(who + ': the repair buttons, ' + state, `Yard.buttons(${state === 'whole' ? 0 : 5})`);
      await shot(['play-door', state, w].join('-'));
      if (state === 'whole') continue;
      const n = await ev('S.stats.stones');
      for (const lane of [0, 4]) { const r = await ev(`(() => { const r = View.mendRect(${lane}); return [r.x + r.w / 2, r.y + r.h / 2]; })()`); await hit(r[0], r[1]); await sleep(60); }
      await is(who + ': the button repairs and throws nothing, ' + state, `S.barricades[0].hp === S.barricades[0].hpMax * ${state === 'broken' ? 'REBUILD_SHARE' : 1} && !S.barricades[4].broken && S.parts < 900 && S.stats.stones === ${n}`);
    }
    // every kind in the top lane from the feet to the hat (a boss walks in the lanes below; the ones on stilts are of the Circus)
    await is(who + ': the top lane is seen whole', `(() => { const f = Hud.field().y, out = []; Yard.set(22, [], 40);
      for (const k of Object.keys(ZOMBIES).concat('stilts')) { if (k !== 'stilts' && ZOMBIES[k].boss) continue; S.zombies.length = 0; for (let i = 0; i < 3; i++) spawnZombie(k === 'stilts' ? 'walker' : k, 0, 3 + i, 1, k === 'stilts' ? { look: k } : undefined); for (let i = 0; i < 3; i++) Flow.step(1 / 30);
        for (const z of S.zombies) { const b = View.headPx(z), over = f - (b.y - b.tall); if (over > 1.5) { out.push(k + ' ' + over.toFixed(1)); break; } } }
      for (const k of ['strongman', 'rockstar', 'digger']) { S.zombies.length = 0; const b = View.headPx(spawnZombie(k, 1, 5, 1)); if (f - (b.y - b.tall) > 1.5) out.push(k + ' in the second lane'); }
      return out.join() || true; })()`);
    await ev(`Yard.set(6, [['chalk', 1, 1], ['chalk', 3, 0]], 900)`);
    // a card picked: the zombie is still a zombie, the yard still a place to build
    await ev(`Yard.doors('whole')`);
    await press2('.pcard');
    let p = await ev('Yard.tap(2, 0.5)'); await hit(p[0], p[1]); await sleep(40);
    await is(who + ': with a card picked a tap on a zombie is a stone', '!!Bar.picked && Yard.stone(2)');
    const had = await ev('S.posts.length');
    for (const c of [3, 4]) { p = await cell(2, c); await hit(p[0], p[1]); await sleep(60); }
    await is(who + ': the card stays picked for the next post', `S.posts.length === ${had + 2} && !!Bar.picked`);
    p = await ev('Yard.tap(2, 0.5)'); await hit(p[0], p[1]); await sleep(40);
    await is(who + ': the first stone puts it back', '!Bar.picked && Yard.stone(2)');
    p = await cell(2, 6); await hit(p[0], p[1]); await sleep(60);
    await is(who + ': a tap on a free cell makes the cards hop', '!!document.querySelector(".pcard.hop")');
    await press2('.pcard'); await press2('.pcard'); await is(who + ': a second tap on a card puts it back on day 6', '!Bar.picked');
    await ev(`Yard.set(2, [], 200)`); await press2('.pcard'); await press2('.pcard'); await is(who + ': … and keeps it on day 2', '!!Bar.picked');
    await ev('Bar.cancel()');
    // everything that can be said, while somebody walks in every lane
    await ev(`Yard.set(22, [], 40); for (let l = 0; l < 5; l++) spawnZombie('walker', l, 6 - l, 1); Notify.banner('The last wave!', { kind: 'last' }); Notify.hint({ id: 'x', text: tr('The drone flies by itself over three lanes and sees in the dark'), art: 'drone', stay: true })`);
    await sleep(1500); await ev(`Notify.refuse(tr('Win day {day} first', { day: 12 }))`); await sleep(700); await shot('play-said-' + w); await sleep(1500);
    await ev(`Yard.set(4, [], 40); for (let l = 0; l < 5; l++) spawnZombie('walker', l, 6 - l, 1); GameEvents.emit('waveClear', { wave: 1, bonus: 25 }); Notify.hint({ id: 'y', text: tr('Tap the wrench: the barricade is repaired'), art: 'desk', stay: true })`);
    await sleep(500); await is(who + ': "wave cleared" is a small + at the counter while others walk', '!!document.querySelector("#hParts .plus") && !document.querySelector("#banner.on") || document.querySelector("#banner").textContent + document.querySelector("#hParts").innerHTML'); await sleep(600); await ev(`Notify.refuse(tr('Win day {day} first', { day: 12 }))`); await sleep(700);
    await covered(who);
  }

  // ---------- the bosses ----------
  if (!PART || PART === 'boss') for (const [w, h, finger] of [[873, 393, 1], [1366, 768, 0]].filter((q) => !SIZE || q[0] === SIZE)) {
    const who = 'boss ' + w, hit = finger ? tap : click;
    await (finger ? phone(w, h) : desktop(w, h));
    if (!finger) await send('Emulation.setEmitTouchEventsForMouse', { enabled: false });
    await page('school-defence', 900);
    await ev(`I18N.set('en', false); ${YARD}`);
    const stone = async (x, y) => { await ev('Yard.ready()'); await hit(x, y); await sleep(12); return ev('S.stats.stones === Yard.stones + 1 && PostCard.openId === null'); };
    for (const [kind, more, name] of [['strongman'], ['strongman', { act: 'cast' }, 'strongman lifting'], ['bus'], ['rockstar'], ['digger'], ['circus'], ['mayor'], ['mayor', { phase: 2 }, 'mayor on foot'], ['big']]) for (const full of [0, 1]) {
      await ev(`Yard.boss('${kind}', ${full}, ${JSON.stringify(more || {})})`);
      const list = await ev('Yard.spots()'), miss = [];
      for (const [x, y] of list) if ((await stone(x, y)) !== true) miss.push(x + ',' + y);
      checks++;
      if (miss.length || list.length !== 27) { bad++; log('FAIL ' + who + ': ' + (name || kind) + (full ? ' among posts' : ' alone') + ': ' + (list.length - miss.length) + ' of ' + list.length + ' taps are stones; not at ' + miss.join(' ')); }
      else log(who + ': ' + (name || kind) + (full ? ' among posts' : ' alone') + ': 27 of 27');
      if (!full) continue;
      if (!more) await shot('play-boss-' + kind + '-' + w);
      const p = await ev('Yard.beside()');
      if (Array.isArray(p)) { await ev('Yard.ready()'); await hit(p[0], p[1]); await sleep(40); await is(who + ': ' + kind + ': a post opens where he does not cover it, ' + p.map(Math.round), `PostCard.openId === ${p[2]} && S.stats.stones === Yard.stones`); }
      if (kind === 'mayor' && !more) {
        // the eight balloons, where art/boss-mayor.js hangs them
        let hits = 0;
        for (const [cx, cy] of [[0, 0], [1, 0], [0, 1], [1, 1], [0, 2], [1, 2], [0.5, 3], [1.3, 2.9]]) { const q = await ev(`(() => { const b = View.headPx(Yard.z), s = View.geo.s; return [b.x - (84 + ${cx} * 32) * s, b.y + (-30 - ${cy} * 36) * s]; })()`); if ((await stone(q[0], q[1])) === true) hits++; }
        await is(who + ': the balloons of the Mayor', hits + ' === 8 || ' + hits);
        // with a card picked he is a zombie like any other
        await ev('S.parts = 900; Hud.update(0.1)'); await press2('.pcard'); const m = list[13]; await ev('S.hero.reload = 0; Yard.stones = S.stats.stones'); await hit(m[0], m[1]); await sleep(40);
        await is(who + ': a picked card builds nothing on the Mayor', '!!Bar.picked && S.stats.stones === Yard.stones + 1'); await ev('Bar.cancel()');
      }
    }
    // a card is picked: a tap in the middle of a cell that is marked as free builds, one in the middle of a cell a boss covers is a stone
    for (const kind of ['strongman', 'bus', 'mayor']) {
      await ev(`Yard.boss('${kind}', 0, {})`);
      const cells = await ev("(() => { const out = []; for (let l = 0; l < 5; l++) for (let c = 0; c < 8; c++) if (canBuild('chalk', l, c).ok || S.parts < 50 && !postAt(l, c) && !S.blocked[l + ',' + c]) out.push([l, c, View.bossOver(l, c)]); return out; })()"), wrong = [];
      const near = cells.filter(([l, c, over]) => over || cells.some(([a, b, o]) => o && Math.abs(a - l) + Math.abs(b - c) === 1));
      for (const [l, c, over] of near) {
        // of a cell he covers only a part of, the ground still builds: one of the three places a finger lands on is a stone
        let got = '';
        for (const q of over ? [0.45, 0.58, 0.7] : [0.6]) {
          await ev("S.posts.length = 0; S.parts = 900; Hud.update(0.1); Yard.ready(); Bar.cancel()"); await press2('.pcard'); await ev('S.hero.reload = 0; Yard.stones = S.stats.stones');
          const p = await ev(`(() => { const r = View.cellRect(${l}, ${c}); return [r.x + r.w / 2, r.y + r.h * ${q}]; })()`); await hit(p[0], p[1]); await sleep(30);
          got = await ev(`postAt(${l}, ${c}) ? 'post' : S.stats.stones > Yard.stones ? 'stone' : 'nothing'`);
          if (got === 'stone') break;
        }
        if (got !== (over ? 'stone' : 'post')) wrong.push(l + ',' + c + ' ' + (over ? 'covered' : 'free') + ': ' + got);
      }
      checks++;
      if (wrong.length || !near.some((q) => q[2]) || near.every((q) => q[2])) { bad++; log('FAIL ' + who + ': cells beside ' + kind + ': ' + (wrong.join('; ') || 'nothing to look at')); }
      else log(who + ': cells round ' + kind + ': ' + near.filter((q) => q[2]).length + ' covered, ' + near.filter((q) => !q[2]).length + ' free: a tap does what is shown');
      if (kind === 'mayor') { await ev("S.posts.length = 0; S.parts = 900; Hud.update(0.1); Bar.cancel()"); await press2('.pcard'); await sleep(80); await shot('play-marked-' + w); }
      await ev('Bar.cancel()');
    }
    await quiet(who);
  }

  if (!PART || PART === 'more') for (const [w, h, finger] of [[873, 393, 1], [1366, 768, 0]].filter((q) => !SIZE || q[0] === SIZE)) {
    const who = 'more ' + w, hit = finger ? tap : click;
    await (finger ? phone(w, h) : desktop(w, h));
    if (!finger) await send('Emulation.setEmitTouchEventsForMouse', { enabled: false });
    await page('school-defence', 900);
    await ev(`I18N.set('en', false); ${YARD}`);
    // a card that calls jumps; for who wants no motion it stands in a yellow ring
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: finger ? 'no-preference' : 'reduce' }] });
    // a boss at the door, and in it
    for (const [day, kind, lane] of [[5, 'strongman', 3], [10, 'bus', 1], [30, 'mayor', 2]]) {
      await ev(`Yard.set(${day}, [], 0); S.weather.night = false; for (const l of [0, 0, 4]) { S.barricades[l].broken = true; const q = spawnZombie('walker', l, 0.2, 1); } for (let i = 0; i < 90; i++) Flow.step(1 / 30); for (const b of S.barricades) { b.broken = true; b.hp = 0; }
        Yard.z = spawnZombie('${kind}', ${lane}, 2.4, 1); Yard.z.x = 2.4; if ('${kind}' === 'bus') { Yard.z.phase = 4; Yard.z.speed = Yard.z.def.lastSpeed; } Yard.z.castT = 99; S.stats.through[4] = Math.max(1, S.stats.through[4]); Prefs.speed = 6; Notify.clear()`);
      for (let i = 0; i < 60 && (await ev('Shows.near().length')) !== 1; i++) await sleep(60);
      await ev('Prefs.speed = 0.4'); for (let i = 0; i < 20 && (await ev('document.querySelector("#banner").className.includes("alarm")')) !== true; i++) await sleep(100);
      await sleep(350); await is(who + ': ' + kind + ' at the door is said in the strip', 'document.querySelector("#banner").classList.contains("alarm") && document.querySelector("#banner").classList.contains("home")'); await shot('play-bossdoor-' + kind + '-' + w);
      await ev('Prefs.speed = 6'); for (let i = 0; i < 80 && (await ev('Flow.screen')) !== 'results'; i++) await sleep(100);
      await sleep(400);
      await is(who + ': the lost screen speaks of ' + kind, `!!document.querySelector('#results .bossIn') && document.querySelector('#results .bossIn').textContent.includes(tr(ZOMBIES['${kind}'].name)) && [...document.querySelectorAll('#results .miniYard > div')].findIndex((n) => n.className === 'worst') === ${lane} && document.querySelector('#results .lostWhy .big').textContent === Advice.of('${kind}', ${day})`);
      await is(who + ': … and says how close it was', `!!document.querySelector('#results .closeBy .fill') && document.querySelector('#results .closeBy').textContent.length > 12`);
      await shot('play-lost-' + kind + '-' + w);
    }
    // most of its moves were stopped and it is nearly down: not "a stone for every move" again
    await ev(`Yard.set(15, [['chalk', 2, 0]], 0); S.lives = 9; for (const b of S.barricades) { b.broken = true; b.hp = 0; } Yard.z = spawnZombie('rockstar', 2, 0.4, 1); Yard.z.x = 0.4; Yard.z.hp = Yard.z.hpMax * 0.1; Yard.z.castT = 99; for (let i = 0; i < 5; i++) { GameEvents.emit('bossCast', { z: Yard.z }); if (i) GameEvents.emit('bossCancel', { z: Yard.z }); } S.posts.length = 0; Prefs.speed = 6`);
    for (let i = 0; i < 80 && (await ev('Flow.screen')) !== 'results'; i++) await sleep(100);
    await sleep(400); await is(who + ': a boss that was stopped again and again: something new to try', "(() => { const t = document.querySelector('#results .lostWhy').textContent; return t.includes(tr('You stopped most of its moves, well done!')) && t.includes(tr('Next time: more posts that shoot into its lane.')) && t.includes(tr('So close! This boss could hardly stand any more.')) || t; })()"); await shot('play-lost-close-' + w);
    // zombies get in again and again: the words do not cover the strip of the waves for long
    await ev(`Yard.set(12, [], 0); S.lives = 9; Notify.clear(); window.ON = [0, 0]; Prefs.speed = 0; Yard.z = spawnZombie('walker', 2, 8, 1)`);
    await is(who + ': the banner of a zombie that got in is on for less than a third of the time', "(() => { for (let i = 0; i < 600; i++) { if (i % 40 === 0) GameEvents.emit('through', { z: Yard.z, lane: 2, lives: 8 }); Notify.tick(1 / 30); View.draw(1 / 30); ON[1]++; if (document.querySelector('#banner').classList.contains('on')) ON[0]++; } return ON[0] > 20 && ON[0] / ON[1] < 1 / 3 || ON.join(); })()");
    // … and without a boss: of two lanes that let in as many, the one of the last life
    await ev(`Yard.set(4, [], 0); S.lives = 2; for (const b of S.barricades) { b.broken = true; b.hp = 0; } spawnZombie('walker', 1, 0.2, 1); for (let i = 0; i < 90; i++) Flow.step(1 / 30); for (const b of S.barricades) { b.broken = true; b.hp = 0; } spawnZombie('runner', 3, 0.3, 1); Prefs.speed = 6`);
    for (let i = 0; i < 60 && (await ev('Flow.screen')) !== 'results'; i++) await sleep(100);
    await is(who + ': equal lanes: the one of the last life', "[...document.querySelectorAll('#results .miniYard > div')].findIndex((n) => n.className === 'worst') === 3 && ResultsScreen.args.result.why.kinds[0][0] === 'runner'");
    // the desk that holds a boss: said once, when nothing stands before it
    await ev(`Yard.set(15, [], 200); delete Prefs.progress.hints.bossdesk; S.lives = 7; Yard.z = spawnZombie('rockstar', 2, 5, 1); Yard.z.x = 4.4; Yard.z.castT = 99`);
    for (let i = 0; i < 70 && (await ev('Notify.hintId')) !== 'bossdesk'; i++) await sleep(100);
    await sleep(300); await is(who + ': a boss with a free way: the hint about desks', 'Notify.hintId === "bossdesk" && !!document.querySelector("#bar .look")'); await shot('play-bossdesk-' + w);
    await press2('.pcard.look'); { const c = await cell(2, 2); await hit(c[0], c[1]); } await sleep(300); await is(who + ': … done with a desk', 'S.posts.length === 1 && Notify.hintId === null && !!Prefs.progress.hints.bossdesk');
    // the wide card of the masteries slows the clock
    await ev(`Yard.set(17, [['chalk', 2, 2]], 40); S.posts[0].level = 3; PostCard.show(S.posts[0]); Yard.t = S.time; Yard.at = performance.now()`); await sleep(1500);
    await is(who + ': the clock is slow while the masteries are read', '(S.time - Yard.t) / ((performance.now() - Yard.at) / 1000) < 0.4 && document.querySelector("#hSpeed").textContent.includes("¼")'); await shot('play-masteries-' + w);
    await ev('PostCard.hide()');
    // the Circus: the target over the posts, the one in the air with its sign
    await ev(`Yard.boss('circus', 1, {}); S.lives = 7; Prefs.speed = 1; Yard.z.x = 7.5; Yard.z.patience = 99; Yard.z.castT = 0; Yard.z.act2 = 0; for (let i = 0; i < 20; i++) Flow.step(1 / 30)`); await sleep(500); await shot('play-circus-aim-' + w);
    for (let i = 0; i < 40 && (await ev('S.zombies.forEach((z) => { if (z.flight) z.hp = 9999; }); S.zombies.some((z) => z.flight && S.time - z.flight.at > 1.3)')) !== true; i++) await sleep(80);
    await ev('Prefs.speed = 0'); await sleep(80); await shot('play-circus-fly-' + w);
    { const q = await ev('(() => { const z = S.zombies.find((q) => q.flight), b = z && View.headPx(z); return b && [b.x, b.y - b.tall * 0.5]; })()'); await ev('Yard.ready()'); if (Array.isArray(q)) await hit(q[0], q[1]); /* the clock stands until the tap: it must not fly away from the point */ await ev('Prefs.speed = 1'); await sleep(500); await is(who + ': a stone brings the flying one down', 'S.stats.stones > Yard.stones && !S.zombies.some((z) => z.flight)'); }
    // the day of the slingshot: no card to pick, its slingshot in their place, the hint at the first zombie
    await ev(`Yard.set(14, [], 80); delete Prefs.progress.hints.sling; S.lives = 7; Yard.z = spawnZombie('walker', 2, 8, 1)`);
    for (let i = 0; i < 50 && (await ev('Notify.hintId')) !== 'sling'; i++) await sleep(100);
    await sleep(300); await is(who + ': the slingshot day has no cards and says how to throw', 'document.querySelectorAll(".pcard").length === 0 && !!document.querySelector("#bar .sling") && Notify.hintId === "sling"'); await shot('play-sling-' + w);
    // a teacher nobody uses while a zombie bangs on a weak door; parts for many posts that lie there
    // the jump stopped at its top, for the picture
    const jump = "(() => { const n = document.querySelector('#bar .call'), a = n ? n.getAnimations() : []; a.forEach((x) => { x.pause(); x.currentTime = 150; }); return a.length > 0 && a[0].animationName === '" + (finger ? 'hop' : 'lit') + "'; })()";
    const calls = "window.CALLS = []; Yard.call = Yard.call || Bar.call; Bar.call = (n) => { CALLS.push([n.dataset.id || Bar.kindOf(+n.dataset.i), Math.round(performance.now() / 100) / 10]); Yard.call(n); }";
    await ev(`Yard.set(12, [['chalk', 0, 1]], 0); S.lives = 7; S.barricades[2].hp = S.barricades[2].hpMax * 0.2; Yard.z = spawnZombie('walker', 2, 0.2, 1); Yard.z.def = Object.assign({}, Yard.z.def, { bang: 0 }); ${calls}`);
    for (let i = 0; i < 60 && (await ev('S.barricades[2].hp = S.barricades[2].hpMax * 0.2; CALLS.length')) < 1; i++) await sleep(100);
    await is(who + ': the teacher jumps', jump); await shot('play-call-teacher-' + w); await sleep(1500);
    await is(who + ': a teacher at rest calls when a lane is in danger, once', 'CALLS.length === 1 && !!TEACHERS[CALLS[0][0]] || JSON.stringify(CALLS)');
    await ev(`Yard.set(12, [['chalk', 0, 1]], 900); S.lives = 7; ${calls}; Yard.at = Math.round(performance.now() / 100) / 10`);
    for (let i = 0; i < 260 && (await ev('CALLS.length')) < 1; i++) { await ev('S.breakLeft = Math.max(S.breakLeft, 5)'); await sleep(100); }
    await is(who + ': the card jumps', jump); await shot('play-call-card-' + w);
    await is(who + ': a card calls after 20 s with parts for three posts', 'CALLS.length === 1 && !!POSTS[CALLS[0][0]] && CALLS[0][1] - Yard.at > 18 && CALLS[0][1] - Yard.at < 25 || JSON.stringify([CALLS, Yard.at])');
    // the lane whose posts were broken is not called empty
    await ev(`Yard.set(12, [], 500); S.lives = 1; for (const b of S.barricades) { b.broken = true; b.hp = 0; } build('chalk', 1, 1); S.posts[0].hp = 1; Yard.z = spawnZombie('big', 1, 1.9, 1); Prefs.speed = 6`);
    for (let i = 0; i < 200 && (await ev('Flow.screen')) !== 'results'; i++) await sleep(100);
    await sleep(400); await is(who + ': the posts of this lane were broken, and that is what is said', `/broke your posts/.test(document.querySelector('#results .lostWhy .big').textContent) || document.querySelector('#results .lostWhy .big').textContent`); await shot('play-lost-broken-' + w);
    await send('Emulation.setEmulatedMedia', { features: [] });
    await quiet(who);
  }

  if (!PART || PART === 'cure') for (const [w, h, finger] of [[873, 393, 1], [1366, 768, 0]].filter((q) => !SIZE || q[0] === SIZE)) {
    const who = 'cure ' + w, hit = finger ? tap : click;
    await (finger ? phone(w, h) : desktop(w, h));
    if (!finger) await send('Emulation.setEmitTouchEventsForMouse', { enabled: false });
    await page('school-defence', 900);
    await ev(`I18N.set('en', false); ${YARD}`);
    // the last morning, twice: the finger stays on the middle of the Mayor; it goes from one of the crowd to the next
    for (const target of ['the Mayor', 'the crowd']) {
      await ev(`Yard.boss('mayor', 1, { phase: 2 }, 30); delete Prefs.progress.hints.cure; Prefs.speed = 1; S.wave = S.waves; S.cleared = S.waves - 1; S.phase = 'wave'; for (let i = 0; i < 6; i++) spawnZombie(['walker', 'bucket', 'big', 'sign'][i % 4], i % 5, 3.2 + (i * 0.37) % 4.5, S.waves); PostCard.show(S.posts[3]); dawnBreaks(Yard.z); Yard.from = S.time`);
      await sleep(300); await is(who + ': the dawn closes the card of a post', 'S.curing && PostCard.openId === null');
      const far = await ev('(() => { const q = S.posts.find((p) => p.lane === 0 && p.col === 0) || S.posts[0], r = View.cellRect(q.lane, q.col); return [r.x + r.w / 2, r.y + r.h * 0.4]; })()');
      await ev('Yard.ready()'); await hit(far[0], far[1]); await sleep(60); await is(who + ': … and a tap on a post is a dose for somebody', 'PostCard.openId === null && S.stats.stones === Yard.stones + 1');
      if (target === 'the Mayor') await shot('play-cure-' + w);
      let doses = 1, shown = false;
      for (; doses < 90 && (await ev('!!S && !S.result')) === true; doses++) {
        const m = await ev(`(() => { const o = '${target}' === 'the Mayor' ? Yard.z : S.zombies.filter((z) => !z.boss && !zombieOut(z) && z.x < 9).sort((a, b) => a.x - b.x)[0] || Yard.z, b = View.headPx(o); return [b.x, b.y - b.tall * 0.5]; })()`);
        await hit(m[0], m[1]); await sleep(280);
        // most of them have come as far as they go by now: they stand with a hand up
        if (!shown && (await ev('S.time - Yard.from > 9')) === true) { shown = true; await shot('play-queue-' + target.split(' ')[1].toLowerCase() + '-' + w); }
      }
      await is(who + ': the cure, tapped at ' + target + ', wins the day', '!!S && !!S.result && S.result.won === true');
      // the town is well: it is seen for some seconds; the last taps do not end that, a calm one does
      { const from = Date.now(), at = await ev("[innerWidth * 0.6, innerHeight * 0.5]"), open = async () => (await ev('Flow.screen')) === 'results'; let left = 0;
        await hit(at[0], at[1]); await sleep(1500); await shot('play-cured-' + target.split(' ')[1].toLowerCase() + '-' + w);
        await is(who + ': the cured town is seen', "Flow.screen === 'battle' && S.zombies.some((z) => z.act === 'cured')");
        if (target === 'the crowd') await hit(at[0], at[1]);
        while (!left && Date.now() - from < 9000) { if (await open()) left = (Date.now() - from) / 1000; else await sleep(60); }
        await is(who + ': … ' + (target === 'the crowd' ? 'until a calm tap' : 'for 4 to 6 seconds'), left + (target === 'the crowd' ? ' > 1.4 && ' + left + ' < 2.8' : ' >= 4 && ' + left + ' < 6.5') + ' || ' + left); } log(who + ': ' + doses + ' taps at ' + target + ', ' + (await ev('(S.time - Yard.from).toFixed(0)')) + ' s of the day');
    }
    // the supplies: the boxes to come at the counter and on the plan, one flies over the fence
    await ev(`Yard.set(28, [], 0); Prefs.progress.hints.supplies = false; Flow.play(28); Hud.update(0.1)`); await sleep(900);
    await is(who + ': the plan and the counter show the boxes', 'document.querySelectorAll(".dayPlan .boxAt").length === S.supplies.length && S.supplies.length === 2 && /2/.test(document.getElementById("hBoxes").textContent) && Notify.hintId === "supplies"'); await shot('play-supplies-plan-' + w);
    await ev('startWaves(); S.queue = []; S.parts = 60; Yard.parts = S.parts; Yard.more = S.supplies[0].parts; Notify.clear(); openBoxes(S.supplies[0].after)'); await sleep(500); await shot('play-supplies-box-' + w); await sleep(700); await shot('play-supplies-lands-' + w);
    await is(who + ': a box pays, and the bar is full and not more', 'S.parts === Yard.parts + Yard.more && document.getElementById("hBox").style.transform === "scaleX(1)" && /1/.test(document.getElementById("hBoxes").textContent)');
    // a broken barricade: half of it for the first tap on the button, the other half for the second
    await ev(`Yard.set(12, [], 400); S.lives = 7; S.barricades[2].broken = true; S.barricades[2].hp = 0; spawnZombie('big', 0, 8.5, 1).speed = 0`); await sleep(300);
    const price = await ev('repairPrice(2)'), press = async () => { const q = await middle('.repair'); await hit(q[0], q[1]); await sleep(300); };
    await is(who + ': the price of the first half', `document.querySelector('.repair b').textContent === String(${price}) && ${price} * REPAIR_HP === S.barricades[2].hpMax * REBUILD_SHARE`);
    await press(); await is(who + ': the first tap puts up a half, the button asks for the other', `!S.barricades[2].broken && S.barricades[2].hp === S.barricades[2].hpMax * REBUILD_SHARE && S.parts === 400 - ${price} && document.querySelector('.repair b').textContent === String(repairPrice(2)) && repairPrice(2) === ${price} || [S.barricades[2].hp, S.parts, repairPrice(2)].join()`); await shot('play-half-' + w);
    await press(); await is(who + ': the second makes it whole', `S.barricades[2].hp === S.barricades[2].hpMax && S.parts === 400 - 2 * ${price} && !document.querySelector('.repair')`);
    await quiet(who);
  }
  if (!PART || PART === 'early') for (const finger of [true, false]) {
    const who = finger ? 'finger' : 'mouse', hit = finger ? tap : click;
    await (finger ? phone(873, 393) : desktop(1366, 768));
    if (!finger) await send('Emulation.setEmitTouchEventsForMouse', { enabled: false });      // else a click never ends
    await page('school-defence', 900);
    await ev('localStorage.clear()');
    await page('school-defence', 1000);
    await ev(`I18N.set('en', false)`);
    await ev(COVER);
    const press = async (sel, wait = 350) => { const p = await middle(sel); if (!Array.isArray(p)) { bad++; log('FAIL ' + who + ': no ' + sel); return false; } await hit(p[0], p[1]); await sleep(wait); return true; };

    // ---------- the first minute ----------
    await press('#start [data-act="play"]');
    await press('#hero [data-act="done"]', 500);
    await is(who + ': the intro plays', 'Flow.screen === "cartoon"');
    await sleep(500); await press('.ctSkip', 900);
    await is(who + ': Skip leads to the calendar', 'Flow.screen === "calendar"');
    await press('#calendar [data-act="play"]');
    await is(who + ': then the briefing of day 1', 'Flow.screen === "briefing" && BriefingScreen.args.day === 1');
    await press('#briefing [data-act="start"]', 700);
    await is(who + ': the first hint', 'Notify.hintId === "build" && !!document.querySelector("#bar .look")');
    await shot('play-' + who + '-1');

    // ---------- building ----------
    const c1 = await cell(2, 1), c0 = await cell(2, 0);
    if (finger) {
      const card = await middle('.pcard');
      await touch('touchStart', [card]);
      for (let i = 1; i <= 6; i++) { await touch('touchMove', [[card[0] + ((c1[0] - card[0]) * i) / 6, card[1] + ((c1[1] - card[1]) * i) / 6]]); await sleep(20); }
      await shot('play-drag');
      await touch('touchEnd', []); await sleep(250);
      await is('a card dragged onto a cell builds', 'S.posts.length === 1 && S.posts[0].col === 1 && Bar.picked === null');
    } else { await key('1', 'Digit1'); await hit(c1[0], c1[1]); await sleep(250); await is('key 1 and a click build', 'S.posts.length === 1'); await click(30, 300); await ev('Bar.cancel()'); }
    await press('.pcard'); await hit(c0[0], c0[1]); await sleep(250);
    await is(who + ': tap a card, tap a cell', 'S.posts.length === 2');
    // Sell needs two taps that are not a double tap
    await ev('Bar.cancel()'); await hit(c0[0], c0[1]); await sleep(250);
    await is(who + ': a tap on a post opens its card', 'PostCard.openId !== null');
    const sell = await middle('#postCard .sell');
    await hit(sell[0], sell[1]); await hit(sell[0], sell[1]); await sleep(100);
    await is(who + ': a double tap on Sell sells nothing', 'S.posts.length === 2');
    await press('#postCard [data-do="close"]');

    // ---------- the waves ----------
    await press('#goBtn', 200);
    await is(who + ': the day begins', 'S.wave === 1 && !Bar.picked');
    await ev(`Prefs.speed = ${FAST}`);
    let first = null, stones = 0;
    const t0 = Date.now();
    for (let i = 0; i < 400; i++) {
      const s = await ev('S ? [S.result ? 1 : 0, S.parts, S.phase, S.zombies.length] : null');
      if (!Array.isArray(s) || s[0]) break;
      const z = await zombie();
      if (z) {
        if (!first) {
          first = true;
          await ev('Prefs.speed = 1'); for (let w = 0; w < 25 && (await ev('Notify.hintId')) !== 'stone'; w++) await sleep(200);
          await is(who + ': the second hint', 'Notify.hintId === "stone"'); await shot('play-' + who + '-2');
          // two taps at once: the second one waits for the next stone
          const q1 = await nextZombie(); await ev(`S.zombies.forEach((z) => { z.hp = z.hpMax; })`); await hit(q1[0], q1[1]); await hit(q1[0], q1[1]);
          await is(who + ': a stone flies at once', 'S.stats.stones >= 1 && S.hero.reload > 0');
          await sleep(750); await is(who + ': a tap while the hero reloads is kept', 'S.stats.stones === 2 || [S.stats.stones, S.hero.reload, S.zombies.map((z) => z.act + z.x.toFixed(1)).join()].join(" ")');
          if (finger) {
            const q = await nextZombie();
            {
              const had = await ev('S.stats.stones');
              await touch('touchStart', [[q[0], q[1], 1]]); await sleep(1300);
              const parts = await ev('S.parts');
              const card = await middle('.pcard'), c2 = await cell(2, 2);
              await touch('touchStart', [[q[0], q[1], 1], [card[0], card[1], 2]]); await touch('touchEnd', [[q[0], q[1], 1]]); await sleep(150);
              if (parts >= 50) await is('a second finger picks a card while the first one throws', '!!Bar.picked');
              await ev('Bar.cancel()');
              await touch('touchEnd', []);
              await is('a finger held down keeps throwing', `S.stats.stones >= ${had + 2} || S.zombies.every(zombieOut)`);
            }
          }
          await ev(`Prefs.speed = ${FAST}`);
          continue;
        }
        await hit(z[0], z[1]); stones++;
      }
      if (s[1] >= 50 && i % 6 === 0) {
        const at = await ev('(() => { for (let c = 2; c < 8; c++) if (canBuild("chalk", 2, c).ok) { const r = View.cellRect(2, c); return [r.x + r.w / 2, r.y + r.h * 0.6]; } return null; })()');
        if (Array.isArray(at)) { if (finger) await press('.pcard', 60); else await key('1', 'Digit1'); await hit(at[0], at[1]); await sleep(60); await ev('Bar.cancel()'); }
      }
      if (s[2] === 'break' && s[3] < 2) { if (finger) { const g = await middle('#goBtn'); if (Array.isArray(g)) await hit(g[0], g[1]); } else await key('n', 'KeyN'); }
      if (i === 25) {
        // the page goes away and comes back
        await ev('Flow.hide()'); await is(who + ': a hidden page is paused', 'Flow.screen === "pause"');
        await ev('Flow.shown()'); await sleep(200); await key(' ', 'Space'); await sleep(150); await is(who + ': and goes on', 'Flow.screen === "battle" && View.ctx.canvas.width > 100');
      }
      await sleep(finger ? 90 : 60);
    }
    await is(who + ': day 1 is won', '!!S && !!S.result && S.result.won === true');
    log(who + ': day 1 took ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s at × ' + FAST + ', ' + (await ev('S ? S.time.toFixed(0) : 0')) + ' s of the game, ' + stones + ' taps on zombies');
    await sleep(300); await shot('play-' + who + '-won');
    await sleep(3200);
    await is(who + ': the results open', 'Flow.screen === "results" && !!document.querySelector("#results .won")');
    await shot('play-' + who + '-results');
    await is(who + ': the stars are kept', 'JSON.parse(localStorage.getItem("schoolDefence.progress.v1")).stars.easy[1] > 0');
    await press('#results [data-default]', 400);
    await is(who + ': Next day opens day 2', 'Flow.screen === "briefing" && BriefingScreen.args.day === 2');

    await covered(who + ', day 1');

    // ---------- a day lost ----------
    // without a post nobody holds LOST_DAY on Hard, whatever the balance of day 1 is; the days before it are won in the save
    await ev(`(() => { const p = JSON.parse(localStorage.getItem('schoolDefence.progress.v1')); for (let d = 1; d < ${LOST_DAY}; d++) p.stars.easy[d] = p.stars.easy[d] || 1;
      localStorage.setItem('schoolDefence.progress.v1', JSON.stringify(p)); localStorage.setItem('schoolDefence.difficulty', 'hard'); localStorage.setItem('schoolDefence.speed', '1'); })()`);
    await page('school-defence', 1000);
    await ev(`I18N.set('en', false)`);
    await ev(COVER);
    await press('#start [data-act="play"]');
    await is(who + ': Continue leads to the calendar', 'Flow.screen === "calendar" && Progress.nextDay(Prefs.progress) === ' + LOST_DAY);
    await press('#calendar .day[data-arg="' + LOST_DAY + '"]');
    await is(who + ': a tap on a day opens its briefing', 'Flow.screen === "briefing" && BriefingScreen.args.day === ' + LOST_DAY);
    await press('#briefing [data-act="start"]', 500); await press('#goBtn', 200);
    await is(who + ': the day begins on Hard', `S.day === ${LOST_DAY} && S.difficulty === "hard" && S.wave === 1`);
    await ev('Prefs.speed = 25');
    let shotDone = false;
    for (let i = 0; i < 160 && (await ev('Flow.screen')) === 'battle'; i++) {
      if (!shotDone && (await ev('S && S.lives < S.livesMax')) === true) { shotDone = true; await shot('play-' + who + '-through'); }
      if (await ev('S && S.phase === "break"')) await ev('callNextWave()');
      await sleep(120);
    }
    await sleep(400);
    await is(who + ': a day without posts is lost', 'Flow.screen === "results" && !!document.querySelector("#results .lost")');
    await is(who + ': the loss says a kind line', '!!document.querySelector("#results .joke") && document.querySelector("#results .joke").textContent.trim().length > 5');
    await is(who + ': … and shows the lane and who got in, with an advice', 'document.querySelectorAll("#results .miniYard .worst").length === 1 && !!document.querySelector("#results .gotIn span") && document.querySelector("#results .lostWhy .big").textContent.length > 10');
    await covered(who + ', the lost day');
    await is(who + ': the difficulty is the one just played', '[...document.querySelectorAll("#results .tog")].map((b) => b.dataset.arg + b.getAttribute("aria-pressed")).join() === "easyfalse,mediumfalse,hardtrue"');
    await shot('play-' + who + '-lost');
    await is(who + ': a lost day wins no stars', `!JSON.parse(localStorage.getItem("schoolDefence.progress.v1")).stars.hard[${LOST_DAY}]`);
    await press('#results .tog[data-arg="medium"]');
    await ev('Prefs.speed = 1; Prefs.save()');
    await press('#results [data-default]', 400);
    await is(who + ': Try again starts the day on the picked level', `Flow.screen === "battle" && S.phase === "ready" && S.day === ${LOST_DAY} && S.difficulty === "medium"`);
  }

  // ---------- the last weeks ----------
  if (!PART || PART === 'late') {
    await phone(873, 393); await page('school-defence', 900);
    await ev(`I18N.set('en', false); var pageErrors = []; addEventListener('error', (e) => pageErrors.push(e.message)); 1`);
    await is('late: the bot is in the page', Watch.code.replace(/; 1$/, '; !!Watch.go'));
    await ev(COVER);
    for (const d of LATE) {
      const who = 'day ' + d, t0 = Date.now();
      log(who + ': ' + await ev(`Watch.go(${d}, { difficulty: 'easy' })`));
      if (d === 16) await is(who + ' is a night, and the far end of the yard is dark', 'S.weather.night === true && !Light.shown({ lane: 2, x: 9 })');
      if (d === 21) await is(who + ': the lanterns are in the bar and the bot put them', 'S.def.lanterns > 0 && document.querySelectorAll(".pcard").length > S.loadout.posts.length && S.posts.filter((p) => p.kind === "lantern").length > 0');
      await ev(`Prefs.speed = ${LATE_FAST}`);
      const seen = {}, once = async (name, when, then) => { if (!seen[name] && (await ev(when)) === true) { seen[name] = true; await ev('Prefs.speed = 1'); await sleep(500); await shot('play-late-' + d + '-' + name); if (then) await then(); await ev(`Prefs.speed = ${LATE_FAST}`); } };
      for (let i = 0; i < 900 && (await ev('!!S && !S.result')) === true; i++) {
        await once('wave', 'S.wave >= Math.ceil(S.waves / 2) && S.zombies.filter((z) => z.x < 8.5 && !zombieOut(z)).length > 5');
        await once('last', 'S.wave === S.waves && (S.boss ? S.boss.x < 8 : S.zombies.length > 8)', async () => { if (await ev('!!S.def.boss')) await is(who + ': the bar is the boss', '!document.querySelector("#hBoss").hidden'); });
        if (d === 30) await once('dawn', '!!S.curing && S.time > S.dawnAt + 1', () => is(who + ': the bar counts the doses', '/\\d+ more dose/.test(document.querySelector("#hud").textContent)'));
        await sleep(120);
      }
      for (const name of ['wave', 'last'].concat(d === 30 ? 'dawn' : [])) await is(who + ': the picture ' + name, String(!!seen[name]));
      await is(who + ' is won', '!!S && !!S.result && S.result.won === true');
      log(who + ' took ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s, ' + await ev('Watch.line()'));
      await sleep(400); await shot('play-late-' + d + '-won');
      for (let i = 0; i < 40 && (await ev('Flow.screen')) !== 'results'; i++) await sleep(200);
      await is(who + ': the results open', 'Flow.screen === "results" && !!document.querySelector("#results .won")');
    }
    await covered('the last weeks');
    if (LATE.includes(30)) {
      await is('day 30 ends the story: the ending is next', '!!document.querySelector("#results [data-default]")');
      await ev('document.querySelector("#results [data-default]").click()'); await sleep(1500);
      await is('the ending plays', 'Flow.screen === "cartoon"'); await shot('play-late-ending');
      await tap(800, 30); await sleep(600);
    }
    await is('no errors in the page', 'pageErrors.length === 0 || pageErrors.join()');
  }
  log(checks + ' checks, ' + bad + ' problems');
  if (bad) process.exitCode = 1;
};
