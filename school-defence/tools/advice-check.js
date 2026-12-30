'use strict';

// School Defence — reads every line of ui/advice.js on every day it can be said (node school-defence/tools/advice-check.js):
// the briefing's word about each kind that comes, and the lost screen of each day after each kind, in a lane that nobody
// guarded, in one whose posts were broken and in one that is still guarded. The player has bought nothing. FAIL: a line speaks
// of a post or a teacher that cannot be had on that day, a kind has no line, or a lane that had a post is called empty.

const fs = require('fs'), path = require('path'), vm = require('vm');
const ctx = require('./sim-load')();
globalThis.tr = (s, p = {}) => s.split('|').pop().replace(/\{(\w+)\}/g, (m, k) => (p[k] === undefined ? m : p[k]));
globalThis.Prefs = { progress: ctx.run('Progress.empty()') };
vm.runInThisContext(fs.readFileSync(path.join(__dirname, '..', 'ui', 'advice.js'), 'utf8'), { filename: 'ui/advice.js' });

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
console.log(bad ? bad + ' problems' : 'advice-check: ' + said + ' lines read, every one can be followed on its day');
if (bad) process.exitCode = 1;
