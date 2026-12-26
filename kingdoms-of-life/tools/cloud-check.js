#!/usr/bin/env node
'use strict';

// Kingdoms of Life — tools/cloud-check.js: the saved games side by side (sim/games.js) and the cloud's merge
// (sim/cloudsave.js, spec/cloud-save.md) in Node, with two "devices" (two contexts, each with its own in-memory storage and
// the same clock) and the account's rows between them, read and written the way core/cloud.js does and stored as Postgres's
// jsonb does (its own order of the keys, its own form of the time). The sync itself is checked in the browser
// (tools/cloud-browser.js).
//   1. the places: the one game of before moves in; a new game keeps the others; the limit; a full storage;
//   2. the merge: a game played by turns, the same game played on two devices at once (the further one wins, the other
//      stays as a game of its own), the open game never changed, the stars and the atlas joined, a deletion, a game played on
//      after its deletion, what this version does not know, a broken row; a second sync changes and sends nothing.
// Exits 1 on a failure. Usage: node kingdoms-of-life/tools/cloud-check.js

const load = require('./sim-load');

let failures = 0, clock = Date.UTC(2026, 11, 26);
const check = (ok, msg) => { console.log((ok ? '  ok   ' : '  FAIL ') + msg); if (!ok) failures++; };
const json = (x) => JSON.parse(JSON.stringify(x));

function device() {
  const d = load();
  d.__clock = () => (clock += 1000);
  d.run('Date.now = __clock; __writes = 0; Store.onWrite = () => { __writes++; };');
  d.start = (kingdom, seed) => d.run(`newGame({ kingdom: '${kingdom}', difficulty: 'easy', seed: ${seed} }); Save.save(); G.gid`);
  d.live = (days) => d.run(`for (let i = 0; i < ${days}; i++) { G.battle = null; endDay(); } Save.save(); G.day`);
  d.open = (id) => d.run(`Save.load('${id}')`);
  d.list = () => json(d.run('Games.list()'));
  d.day = (id) => { const m = d.list().find((x) => x.id === id); return m ? m.day : null; };
  return d;
}

// Postgres's jsonb: the keys by length, then by letters
const jsonb = (v) => Array.isArray(v) ? v.map(jsonb) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort((a, b) => a.length - b.length || (a < b ? -1 : 1)).map((k) => [k, jsonb(v[k])])) : v;
const cloud = new Map();
// one sync as core/cloud.js round() and push() → { got, sent, waits }
function sync(d, open = null, reload = false) {
  const out = { got: [], sent: [], waits: null };
  d.run("CloudSave.user = 'u'");
  d.__open = open; d.__reload = reload;
  const rows = [...cloud.values()].filter((r) => { d.__r = r; return d.run('!CloudSave.knows(__r.item_id, __r.updated_at) || (__r.item_id !== PROGRESS_ID && !Games.raw(__r.item_id))'); })
    .sort((a, b) => (b.item_id === 'progress') - (a.item_id === 'progress'));
  for (const r of rows) {
    d.__row = json(r);
    const res = d.run('CloudSave.take(__row, __open, __reload)');
    if (res === 'merged') out.got.push(r.item_id);
    else if (res === 'wait') out.waits = r.item_id;
    else if (res === 'gone') cloud.delete(r.item_id);
  }
  d.run('CloudSave.dropGone(__open)');
  for (const x of d.run('CloudSave.dirty()')) {
    if (x.id === out.waits) continue;
    const old = cloud.get(x.id) || {}, at = new Date(clock += 1000).toISOString().replace('Z', '+00:00');
    cloud.set(x.id, { item_id: x.id, data: jsonb(json(x.data)), weeks: x.weeks !== undefined ? jsonb(json(x.weeks)) : old.weeks || null, updated_at: at });
    d.__x = x; d.__at = at; d.run('CloudSave.sent(__x, __at)');
    out.sent.push(x.id);
  }
  return out;
}
const still = (d, open) => { const n = d.run('__writes'), s = sync(d, open); return !s.got.length && !s.sent.length && !s.waits && d.run('__writes') === n; };

console.log('the places');
{
  const d = device();
  d.run("newGame({ kingdom: 'sea', difficulty: 'easy', seed: 1 }); delete G.gid; for (let i = 0; i < 9; i++) endDay(); localStorage = Store.memory(); Store.setJSON(STORE_KEYS.game, G); Store.setJSON(STORE_KEYS.checkpoints, { weeks: [{ week: 2, day: 8, game: G }] }); G = null;");
  const l = d.list();
  check(l.length === 1 && l[0].day === 10 && d.run('Save.load() && G.day === 10 && Save.checkpoints().length === 1 && Store.get(STORE_KEYS.game) === null'), 'the one game of before is in a place of its own, with its checkpoints');
  const a = l[0].id, b = d.start('arthropods', 2);
  d.live(3);
  check(d.list().length === 2 && d.list()[0].id === b && d.day(a) === 10 && d.day(b) === 4, 'a new game keeps the unfinished one; the one played last is first');
  d.open(a); d.live(1);
  check(d.run('Games.curId()') === a && d.day(a) === 11 && d.day(b) === 4 && d.run('G.kingdom') === 'sea', 'another game opened and played: each keeps its own day');
  const max = d.run('GAMES_MAX');
  for (let i = d.list().length; i < max; i++) d.start('sea', 10 + i);
  check(d.run('Games.full()') && d.list().length === max, max + ' games: no place left, the player chooses what to delete');
  d.run('G.result = { passed: false, stars: 0 }; Save.save(); __done = G.gid; Games.makeRoom()');
  check(!d.run('Games.full()') && d.list().length === max - 1 && !d.list().some((m) => m.id === d.run('__done')) && d.day(a) === 11, 'a finished game makes room by itself, the unfinished ones stay');
  d.run(`Games.remove('${b}')`);
  check(!d.list().some((m) => m.id === b) && d.run(`!Games.raw('${b}') && !!Progress.get().gone['${b}']`), 'a deleted game leaves the storage and is remembered');
}
{
  const d = device();
  d.run('localStorage = Store.memory(400000)');
  let ok = true;
  const ids = [];
  for (let i = 0; i < 6; i++) { ids.push(d.start('sea', 30 + i)); d.live(16); ok = ok && d.run('Save.save()'); }
  check(ok && ids.every((id) => d.run(`!!Games.read('${id}')`)), 'a storage nearly full: every game is saved, the oldest games\' checkpoints make room');
}

console.log('two devices');
const A = device(), B = device();
const g1 = A.start('sea', 5); A.live(8);
A.run("Progress.record({ chapter: 1, difficulty: 'easy', stars: 2, passed: true, kingdom: 'sea', list: [] })");
sync(A); check(cloud.size === 2 && still(A), 'the game and the progress go up; a second sync sends nothing');
sync(B); check(B.day(g1) === 9 && B.run("Progress.stars(1).stars") === 2 && still(B), 'the second device has the game and the stars, and sends nothing back');
B.open(g1); check(B.run('Save.checkpoints().length') > 0, 'the checkpoints came too');
B.live(3); sync(B, g1); sync(A);
check(A.day(g1) === 12 && still(A), 'played on there: the first device goes on from that day');
const g2 = B.start('arthropods', 6); B.live(2); sync(B, g2); sync(A);
check(A.list().length === 2 && A.day(g2) === 3, 'a second game appears on the first device');

// both play the same game without the network
A.open(g1); A.live(5); B.open(g1); B.live(2);
sync(A); const w = sync(B, g1);
check(w.waits === g1 && B.run('G.day') === 14 && B.day(g1) === 14, 'the same game further on elsewhere while it is open: it waits, the open one is not touched');
sync(B); sync(A); sync(B);
const la = A.list(), lb = B.list();
check(B.day(g1) === 17 && A.day(g1) === 17, 'closed: the copy that went further wins on both');
check(la.length === 3 && lb.length === 3 && la.some((m) => m.day === 14) && JSON.stringify(la.map((m) => m.id).sort()) === JSON.stringify(lb.map((m) => m.id).sort()), 'the other copy stays as a game of its own, the same on both');
check(still(A) && still(B), 'nothing goes to and fro after that');

// untouched and open: replaced at once
B.open(g1); A.open(g1); A.live(1); sync(A);
const u = sync(B, g1, true); check(u.got.includes(g1) && B.day(g1) === 18, 'open, untouched and nothing on over the map: it is replaced');

// stars and atlas from both
A.run("Progress.record({ chapter: 1, difficulty: 'hard', stars: 1, passed: true, kingdom: 'arthropods', list: [] }); Progress.addAtlas({ cardA: 1 })");
B.run("Progress.record({ chapter: 1, difficulty: 'easy', stars: 3, passed: true, kingdom: 'micro', list: [] }); Progress.addAtlas({ cardB: 1 }); (() => { const p = Progress.get(); p.newer = { x: 1 }; Progress.put(p); })()");
sync(A); sync(B); sync(A);
const pa = json(A.run('Progress.get()')), pb = json(B.run('Progress.get()'));
check(pa.chapters[1].best.easy === 3 && pa.chapters[1].best.hard === 1 && pa.chapters[1].kingdoms.length === 3 && pa.atlas.cardA && pa.atlas.cardB && JSON.stringify(jsonb(pa)) === JSON.stringify(jsonb(pb)), 'the stars and the atlas of both, the same on both');
check(pa.newer && pa.newer.x === 1 && pa.chapters[1].last === 'micro', 'what this version does not know is kept; the kingdom that passed last is the later one');
check(still(A) && still(B), 'nothing goes to and fro after that');

// deletions
A.run(`Games.remove('${g2}')`); sync(A);
check(!cloud.has(g2), 'a game deleted here leaves the cloud');
sync(B); check(B.day(g2) === null && still(B) && still(A) && !cloud.has(g2), '… and the other device, and does not come back');
B.open(g1); B.live(1); sync(B); sync(A);
A.run(`Games.remove('${g1}')`); B.live(1); sync(A); sync(B); sync(A);
check(B.day(g1) === 20 && A.day(g1) === 20, 'a game played on after it was deleted elsewhere is kept');

// broken and newer rows
cloud.set('bad', { item_id: 'bad', data: { savedAt: 1, g: 'x' }, weeks: null, updated_at: 'z' });
const n0 = B.list().length;
const nw = json(cloud.get(g1)); nw.item_id = 'newer'; nw.data.g.v = 99; nw.data.g.gid = 'newer'; cloud.set('newer', nw);
sync(B); check(B.list().length === n0 && cloud.has('bad') && cloud.has('newer') && B.run('Save.load()'), 'a broken row and a game of a newer version are not shown and stay in the cloud');

// another account on this device
A.run("CloudSave.user = 'other'"); check(A.run('CloudSave.dirty().length') === A.run('CloudSave.ids().length'), 'another account: everything here counts as not sent yet');

console.log(failures ? failures + ' FAILED' : 'all ok');
if (failures) process.exit(1);
