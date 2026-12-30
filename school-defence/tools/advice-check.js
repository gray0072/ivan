'use strict';

// School Defence — reads every line of ui/advice.js on every day it can be said (node school-defence/tools/advice-check.js):
// the briefing's word about each kind that comes, and the lost screen of each day after each kind, in a lane that nobody
// guarded, in one whose posts were broken and in one that is still guarded. The player has bought nothing. FAIL: a line speaks
// of a post or a teacher that cannot be had on that day, a kind has no line, or a lane that had a post is called empty.
// The lost screen after a boss: how close it was is said in every state, and who stopped most of its moves hears something new.
// The bag of the briefing (ui/briefing.js): on the day of a boss it has the Desk Wall when that is open.

const fs = require('fs'), path = require('path'), vm = require('vm');
const ctx = require('./sim-load')();
globalThis.tr = (s, p = {}) => s.split('|').pop().replace(/\{(\w+)\}/g, (m, k) => (p[k] === undefined ? m : p[k]));
globalThis.Prefs = { progress: ctx.run('Progress.empty()') };
vm.runInThisContext(fs.readFileSync(path.join(__dirname, '..', 'ui', 'advice.js'), 'utf8'), { filename: 'ui/advice.js' });

globalThis.makeScreen = () => ({}); globalThis.Dom = globalThis.DayInfo = {};
vm.runInThisContext(fs.readFileSync(path.join(__dirname, '..', 'ui', 'briefing.js'), 'utf8'), { filename: 'ui/briefing.js' });

// the words of a line that mean: have this
const WORDS = [[/chalk/i, 'chalk'], [/\bdesks?\b|\bwall\b/i, 'desk'], [/water balloon|\bballoons fly|\bsplash\b/i, 'balloon'], [/soapy/i, 'soap'], [/\bbooks?\b/i, 'books'],
  [/chalk and balls/i, 'tennis'], [/sticky/i, 'chemistry'], [/band\b/i, 'band'], [/drone/i, 'drone'], [/foam/i, 'foam'], [/cheap post|put a post|posts in every|keep a post/i, 'any']];
let said = 0, bad = 0;
const fail = (s) => { bad++; console.log('FAIL ' + s); };
ctx.run('var adviceDay = (d) => { startDay(d, { difficulty: "medium", progress: Prefs.progress, seed: 1 }); S.zombies.length = 0; return S; }');

for (let day = 1; day <= 30; day++) {
  const def = ctx.run(`DAYS[${day}]`), P = ctx.run('Progress'), p = Prefs.progress, posts = P.openPosts(p, day), teachers = P.openTeachers(p, day);
  const can = (id) => (teachers.includes(id) ? true : def.special === 'slingshot' ? false : id === 'any' ? true : def.special === 'delivery' ? def.boxes.includes(id) : posts.includes(id));
  const read = (where, text, may) => {
    said++;
    if (!text) { if (!may) fail(`day ${day}, ${where}: no line`); return; }
    for (const [re, id] of WORDS) if (re.test(text) && !can(id)) fail(`day ${day}, ${where}: speaks of ${id}: ${text}`);
  };
  const kinds = [...new Set(def.waves.flat().map((g) => g.kind).concat(def.boss || []).flatMap((k) => (k === 'piggy' ? [k, 'rider'] : k === 'circus' ? [k, 'jumper'] : k === 'mayor' ? [k, 'sign'] : [k])))];
  for (const kind of kinds) {
    read('the briefing on ' + kind, ctx.run('Advice').of(kind, day));
    for (const state of ['bare', 'broken', 'guarded']) {
      const S = ctx.run(`adviceDay(${day})`), lane = S.lanes[0], guest = def.waves.flat().some((g) => g.kind === kind && g.guest);
      const boss = ctx.run(`ZOMBIES.${kind}.boss`) && !guest;
      if (def.special === 'slingshot' && state !== 'bare') continue;
      if (state !== 'bare') {
        const q = ctx.run(`placePost('chalk', ${lane}, 3, 1, 50)`);
        ctx.run('GameEvents').emit('build', { post: q });
        if (state === 'broken') { S.posts.length = 0; ctx.run('GameEvents').emit('postFall', { post: q, parts: 0 }); }
      }
      S.stats.through[lane] = 1; S.lives = 0;
      ctx.run('GameEvents').emit('through', { z: { kind, boss, flags: {} }, lane, lives: 0 });
      const w = ctx.run('Advice').lost(), where = `the lost day after ${kind}, ${state} lane`;
      read(where, w.text);
      if (w.hold) read(where + ' (hold)', w.hold);
      if (!boss && def.special !== 'slingshot') {
        const nobody = /^Nobody was/.test(w.text), broke = /broke your posts/.test(w.text);
        if (nobody !== (state === 'bare') && !(guest && state === 'bare') || broke !== (state === 'broken') && !(guest && state === 'broken')) fail(`day ${day}, ${where}: ${w.text}`);
      }
      if (!!w.boss !== !!boss) fail(`day ${day}, ${where}: the boss`);
    }
  }
}
// how close it was, and what is new to try
const Advice = ctx.run('Advice');
for (const day of [5, 10, 15, 20, 25, 30]) {
  const kind = ctx.run(`DAYS[${day}].boss`), old = Advice.of(kind, day);
  for (const [name, casts, stops, posts, level, want] of [['few moves', 2, 2, 0, 1, null], ['no stones', 6, 1, 0, 1, null], ['stopped, few posts', 6, 5, 1, 1, /more posts/], ['stopped, low posts', 6, 5, 5, 1, /stronger/], ['stopped, the best posts', 6, 5, 5, 9, /keep the teachers/]]) for (const left of [1, 0.6, 0.4, 0.1, 0.01]) {
    const S = ctx.run(`adviceDay(${day})`), emit = (n, d) => ctx.run('GameEvents').emit(n, d);
    S.posts.length = 0;
    for (let i = 0; i < posts; i++) emit('build', { post: ctx.run(`placePost('chalk', 2, ${i}, ${Math.min(level, ctx.run('Progress').maxLevel(day))}, 50)`) });
    const z = ctx.run(`spawnZombie('${kind}', 2, 5, 1)`);
    z.hp = z.hpMax * left;
    for (let i = 0; i < casts; i++) emit('bossCast', { z });
    for (let i = 0; i < stops; i++) emit('bossCancel', { z });
    S.stats.through[2] = 1; S.lives = 0; emit('through', { z, lane: 2, lives: 0 });
    const w = Advice.lost(), where = `the lost day ${day}, ${name}, ${left} left`;
    said += 2;
    if (!w.close || /NaN|undefined/.test(w.close) || !(w.left > 0 && w.left <= 1)) fail(where + ': how close: ' + w.close);
    if (left === 0.01 && w.left < 0.05 && !/spoonful/.test(w.close)) fail(where + ': ' + w.close);
    if (want ? !(want.test(w.text) || want.source === 'stronger' && ctx.run('Progress').maxLevel(day) < 2) || w.text === old : w.text !== old) fail(where + ': ' + w.text);
  }
}
// the bag of a boss's day
const Bag = vm.runInThisContext('Briefing');
for (let day = 1; day <= 30; day++) for (const was of ['nothing picked before', 'a pick without a desk', 'a desk left at home']) {
  const p = (globalThis.Prefs.progress = ctx.run('Progress.empty()'));
  for (let d = 1; d < day; d++) p.stars.easy[d] = 1;
  const open = ctx.run('Progress').openPosts(p, day), max = ctx.run('LOADOUT_POSTS'), boss = !!ctx.run(`DAYS[${day}].boss`);
  Bag.leftDesk = was === 'a desk left at home' ? { [day]: true } : {};
  if (was !== 'nothing picked before') p.loadout.posts = open.filter((id) => id !== 'desk').slice(-max);
  const bag = Bag.offer(day).loadout.posts, where = `day ${day}, ${was}: the bag ${bag.join(' ')}`, room = open.length <= max;
  said++;
  if (bag.length !== Math.min(max, open.length) || new Set(bag).size !== bag.length) fail(where + ': not full');
  if (boss && open.includes('desk') && !bag.includes('desk') && was !== 'a desk left at home') fail(where + ': no desk');
  if (was === 'a desk left at home' && !room && bag.includes('desk')) fail(where + ': the desk is back');
  if (!boss && !room && was === 'a pick without a desk' && bag.includes('desk')) fail(where + ': a desk nobody asked for');
}
console.log(bad ? bad + ' problems' : 'advice-check: ' + said + ' lines read, every one can be followed on its day');
if (bad) process.exitCode = 1;
