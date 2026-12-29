'use strict';

// School Defence — the slides of docs/showcase.gif and the picture of the gallery card, from the first yawn to the photo
// at the end. After a change of the look or of the layout everything is remade by these two:
//   node --experimental-websocket tools/showcase.js school-defence                                       docs/showcase.gif
//   node --experimental-websocket tools/cdp.js school-defence/tools/showcase-slides.js school-defence    screenshot.png
// The second one is this file as a steps file of tools/cdp.js: it takes only screenshot.png. For a quick look
// SLIDES=all (or SLIDES=03-strongman,06-night) before it, and another folder, takes those slides in one Chrome.
//
// A day is not played but set: the posts, the zombies and the boss are put where the picture wants them, then the rules
// and the drawing run for a second or two, so that everything moves, flies and splashes as in a game. So a change of the
// balance does not move the pictures. No cheat is used (no banner), nothing is saved, the page's own loop is stopped and
// its chance has a seed: the same code gives the same picture. Look at every PNG all the same.

const Watch = require('./page-bot.js');

// the game in English, its loop in our hands
async function open(h, seed = 3) {
  await h.page('school-defence', 900);
  await h.ev(`I18N.set('en', false); Prefs.locked = true; Flow.hide(); View.restore(); Flow.run = Flow.shown = () => {};
    { let s = ${seed}; Math.random = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; } 1`);
}
// every entrance of the page at its end, so that nothing is caught half open
const settle = (h) => h.ev(`document.getAnimations().forEach((a) => { try { a.finish(); } catch (e) { a.cancel(); } }); 1`);

// ---------- a day that is set ----------
// posts: five lanes, a cell is a letter of POST, its level and its mastery ('k3a'), '.' is empty
// zombies: [kind, lane, x, look or seed]   pick: the six cards of the bar   staff: the teachers
// wave: the number in the strip   parts: on the counter   run: s before the picture
// first, then: code after the posts are set, code after the run
const POST = { c: 'chalk', d: 'desk', b: 'balloon', o: 'soap', t: 'tennis', k: 'books', e: 'static', m: 'band', r: 'drone', f: 'foam' };
const set = (day, o) => async (h) => {
  await open(h, o.seed);
  const ok = await h.ev(Watch.code);
  if (ok !== 1) throw new Error('page-bot: ' + ok);
  const posts = [];
  (o.posts || []).forEach((row, lane) => row.trim().split(/\s+/).forEach((c, col) => { if (c !== '.') posts.push([POST[c[0]], lane, col, +(c[1] || 1), c[2] || null]); }));
  const r = await h.ev(`(() => {
    Watch.go(${day}, { player: 'good', difficulty: 'medium', name: 'Captain Sock', start: false, pick: ${JSON.stringify(o.pick ? { posts: o.pick, teachers: o.staff } : null)} });
    Watch.on = false;
    const boss = (kind, lane, x) => { const z = spawnZombie(kind, lane, x, S.wave); z.x = x; return z; };
    S.posts = []; S.blocked = ${JSON.stringify(o.blocked || {})}; S.puddles = [];
    startWaves(); Notify.clear();
    S.wave = ${o.wave || 'S.waves'}; S.cleared = S.wave - 1; S.parts = ${o.parts || 260};
    S.queue = [{ kind: 'walker', lane: 2, wave: S.wave, t: 1e6 }];             // somebody is still to come: the day goes on
    for (const [kind, lane, col, level, mastery] of ${JSON.stringify(posts)}) {
      const p = placePost(kind, lane, col, level, POSTS[kind].price); p.mastery = mastery;
      p.hp = p.hpMax = postStats(kind, level, mastery).hp; p.cd = Math.random();
    }
    ${o.first || ''}
    for (const [kind, lane, x, more] of ${JSON.stringify(o.zombies || [])}) {
      const z = spawnZombie(kind, lane, x, S.wave, typeof more === 'string' ? { look: more } : null);
      if (typeof more === 'number') z.seed = more;
      z.hp *= 4; z.hpMax *= 4; z.armour *= 4; z.armourMax *= 4;                 // nobody sits down before the picture
    }
    Watch.run(${o.run === undefined ? 1.2 : o.run});
    ${o.then || ''}
    Notify.clear();
    return Watch.line();
  })()`);
  h.log(day + ': ' + r);
  if (o.wait) await h.sleep(o.wait);
  await settle(h);
};
const film = (id, scene, t) => async (h) => {
  await open(h);
  await h.ev(`Prefs.progress.name = 'Captain Sock'; Prefs.progress.look = 'girl';
    Cartoon.frame('${id}', CARTOONS['${id}'].findIndex((s) => s.id === '${scene}'), ${t}); 1`);
  await settle(h);
};
// the hero throws at the nearest zombie to a place; a zombie says a line of its own out of data/jokes.js
const stone = (lane, x) => `S.hero.reload = 0; throwStone(zombieAt(${lane}, ${x}, 3).id);`;
const says = (lane, x, line) => `Bubbles.hide(); Bubbles.say(zombieAt(${lane}, ${x}, 2), ${JSON.stringify(line)});`;

const slides = [
  { name: '01-intro', take: film('intro', 'fair', 5.1) },
  { name: '02-first-day', take: set(1, {
    wave: 2, parts: 65, posts: ['.', '.', 'c1 c1 c1', '.', '.'],
    zombies: [['walker', 2, 4.9, 2], ['walker', 2, 6.2, 4], ['walker', 2, 7.6, 1], ['walker', 2, 8.8, 3]],
    then: stone(2, 5) + 'Watch.run(0.2);' + says(2, 7.5, 'Slow is my top speed')
  }) },
  { name: '03-strongman', take: set(5, {
    parts: 85, posts: ['. c2 c1 . d1', 'c1 c2 . . d2', 'c2 c2 c2 c1 d2', 'c1 c2 . . d1', '. c1 c2 . d2'],
    first: `{ const b = boss('strongman', 2, 7.2); b.castT = 9; Watch.run(3.4); b.hp = b.hpMax * 0.7; b.castT = 0.3; }`,
    zombies: [['walker', 0, 6.1, 4], ['runner', 0, 7.6], ['runner', 0, 8.4], ['walker', 1, 8.3, 3], ['walker', 3, 8.4, 1], ['walker', 4, 5.9, 0], ['runner', 4, 7.4], ['walker', 4, 8.6, 5]], run: 1.1,
    then: says(4, 5.6, 'My library book is overdue')
  }) },
  { name: '04-rain', take: set(11, {
    wave: 4, parts: 145, posts: ['. b2 c2 t1 d2', 'c2 . t2 . d1', 'b2 c3 . t2 d2', 'c2 t2 . c2 d1', '. b1 c2 t2 d2'],
    blocked: { '1,3': 'puddle', '2,6': 'puddle', '4,0': 'puddle' },
    first: `for (const [l, c] of [[1, 5], [3, 5], [0, 6]]) placePost('soap', l, c, 1, 30);`,
    zombies: [['piggy', 0, 7.6], ['walker', 0, 6.2, 5], ['bucket', 1, 8.6], ['piggy', 2, 6.4], ['walker', 2, 8.0, 3], ['jumper', 3, 6.1], ['sign', 3, 7.4], ['walker', 3, 8.8, 1], ['piggy', 4, 8.0], ['runner', 4, 6.0]],
    then: says(2, 6.4, 'Left! No, the other left!')
  }) },
  { name: '05-calendar', take: async (h) => {
    await open(h);
    await h.ev(`{ const p = Prefs.progress; p.named = true; p.name = 'Captain Sock'; p.seen.intro = true;
      for (let d = 1; d < 16; d++) p.stars[d % 4 === 2 ? 'hard' : d % 3 ? 'medium' : 'easy'][d] = d % 5 === 0 || d % 7 === 3 ? 2 : 3;
      for (const u of ['slingshot', 'hands', 'marbles', 'ricochet', 'planks', 'lockers', 'pocket', 'fund', 'room1', 'chemistry1', 'pe1']) Progress.buy(p, u); } Flow.toCalendar(); 1`);
    await h.sleep(500); await settle(h);
  } },
  { name: '06-night', take: set(16, {
    wave: 4, parts: 210, pick: ['chalk', 'desk', 'balloon', 'tennis', 'books', 'static'], staff: ['chemistry', 'pe', 'cook'],
    posts: ['b2 . t2 . d2', '. e2 . k2 d2', 't3 b2 . e1 d2', '. e2 t2 . d2', 'b2 . t2 k2 d2'],
    zombies: [['walker', 0, 5.8, 4], ['sign', 0, 7.5], ['walker', 0, 8.5], ['walker', 0, 9.3], ['jumper', 1, 9.2], ['bucket', 2, 7], ['piggy', 2, 8.4], ['walker', 2, 9.2],
      ['walker', 3, 5.8, 2], ['big', 3, 7.6], ['walker', 3, 8.7], ['walker', 3, 9.4], ['walker', 4, 6.2, 1], ['runner', 4, 8.4], ['walker', 4, 9.1]],
    then: says(2, 6.8, 'Who turned off the lights?')
  }) },
  { name: '07-masteries', take: set(22, {
    wave: 3, parts: 420, pick: ['desk', 'balloon', 'soap', 'books', 'static', 'band'], staff: ['chemistry', 'pe', 'cook'],
    posts: ['. b3b . k3b d3b', 'e3a . m3a . d2', '. b3 . k3a d3a', 'm3b . e3b . d2', '. b3a . k2 d3a'],
    zombies: [['football', 0, 6.4], ['shouter', 0, 7.9], ['big', 1, 7.9], ['football', 3, 8.7], ['bucket', 4, 6.2], ['walker', 4, 7.6, 0], ['walker', 4, 8.8, 1]],
    run: 0.9, then: `PostCard.show(S.posts.find((p) => p.lane === 2 && p.col === 1)); Watch.run(0.1);`
  }) },
  { name: '08-circus', take: set(25, {
    parts: 240, pick: ['desk', 'balloon', 'books', 'static', 'band', 'drone'], staff: ['chemistry', 'pe', 'cook'],
    posts: ['r2 . b2 . d3a', '. m2 . k3a d2', 'e3a . . . d3b', '. m3a . k3b d2', 'r2b . b3a . d3a'],
    first: `{ const b = boss('circus', 2, 7.5); b.castT = 3.2; for (let i = 0; i < 400 && !S.zombies.some((z) => z.flight); i++) Watch.run(1 / 30); Watch.run(0.3); }`,
    zombies: [['walker', 0, 8.6, 5], ['floater', 1, 8.8], ['jumper', 3, 6.2], ['cart', 3, 8.6], ['big', 4, 6.4], ['walker', 4, 7.7, 0], ['runner', 4, 8.8]], run: 0.9
  }) },
  { name: '09-dawn', take: set(30, {
    parts: 240, pick: ['desk', 'balloon', 'books', 'static', 'drone', 'foam'], staff: ['chemistry', 'pe', 'head'],
    posts: ['r2 b3a . k3b d3a', '. e3a . f3a d3b', 'r3a . b3a k3a .', '. e3b . f2b d3b', 'r2 b2 . k3b d3a'],
    first: `boss('mayor', 2, 7.2); S.boss.phase = 2; S.boss.flags.balloons = 0; Watch.run(3.2); Notify.clear();`,
    zombies: [['football', 0, 6.4], ['walker', 0, 7.9, 0], ['bucket', 1, 6.3], ['sign', 1, 8.3], ['walker', 2, 5.4, 4], ['cart', 2, 8.7], ['walker', 3, 5.6, 3], ['shouter', 3, 8.4], ['big', 4, 6.3], ['walker', 4, 7.5, 1], ['runner', 4, 8.5]], run: 0.1,
    then: `dawnBreaks(S.boss); Watch.run(1.3); for (const [l, x] of [[3, 5.6], [1, 6.3], [4, 7.5], [0, 7.9]]) cureZombie(zombieAt(l, x, 1)); Watch.run(0.5);`
  }) },
  { name: '10-ending', take: film('ending', 'cheese', 3.3) }
];

const screenshot = set(26, {
  wave: 5, parts: 385, pick: ['desk', 'balloon', 'tennis', 'books', 'band', 'drone'], staff: ['chemistry', 'pe', 'cook'],
  posts: ['b2 . t3 . d2', '. r2 . k3a .', 'm3a . t3a . d3a', '. t2 . k3 .', 'b3a . m3b . d2'],
  zombies: [['walker', 0, 5.7, 2], ['big', 1, 7.1], ['floater', 1, 8.7], ['football', 2, 5.9], ['piggy', 2, 7.3], ['bucket', 2, 8.7],
    ['walker', 3, 5.3, 4], ['jumper', 3, 6.6], ['shouter', 3, 7.9], ['walker', 4, 5.8, 3], ['cart', 4, 7.2], ['walker', 4, 8.6, 1]],
  run: 1, then: stone(2, 8.6) + 'Watch.run(0.2);' + says(1, 7, 'Would you like a hug?')
});

module.exports = async (h) => {
  await h.desktop(1280, 720);
  const list = process.env.SLIDES;
  if (!list) { await screenshot(h); h.log('shot', await h.shot('screenshot')); return; }
  for (const s of slides) if (list === 'all' || list.split(',').includes(s.name)) { await s.take(h); h.log('shot', await h.shot(s.name)); }
};
Object.assign(module.exports, { viewport: [1280, 720], limit: 150, gif: ['--no-dither', '--fade', '2'], slides });
