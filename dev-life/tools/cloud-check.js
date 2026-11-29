#!/usr/bin/env node
'use strict';

// Dev Life — tools/cloud-check.js: checks the cloud save's merge (sim/cloudsave.js, spec/cloud-save.md) in Node, with
// two "devices" (two contexts, each with its own in-memory storage) and the cloud's row passed between them as JSON,
// the way core/cloud.js reads and writes it. No network: the sync itself (core/cloud.js) is checked in the browser
// with tools/cloud-mock.js (spec/cloud-save.md › Testing).
//   1. a device with no life takes the cloud's (Welcome back says from the cloud), with its past years; merging the
//      same row again changes nothing; the parts' hashes match, so nothing would be sent back;
//   2. the same life on two devices: the copy further on in the life wins both ways, an older one never comes back;
//      at the same hour the copy saved last;
//   3. two different lives: the one started later wins even when the other is further on; the old life's birthday
//      slot is dropped and its log replaced;
//   4. the Life Gallery: the lives of both; a life deleted on one device stays deleted after either merge;
//   5. the Codex and the Dictionary joined; a part of `kept`, a field of the Gallery box and a state's field that this
//      version does not know are kept and sent back; a broken remote life (a wrong sum) is ignored;
//   6. a merge writes quietly (Store.onWrite not called), an ordinary save calls it.
// Exits 1 on a failure. Usage: node dev-life/tools/cloud-check.js

const { load } = require('./sim-files');

let failures = 0;
const check = (ok, msg) => { console.log((ok ? '  ok   ' : '  FAIL ') + msg); if (!ok) failures++; };

// a device: the game's files and an empty storage; d.row() its cloud copy (as the cloud would hold it, JSON round
// trip), d.merge(row) the cloud's copy merged in → the parts that changed
function device() {
  const d = load({ storage: true });
  d.row = () => JSON.parse(JSON.stringify(d.run('CloudSave.snapshot()')));
  d.merge = (row) => { d.__row = JSON.parse(JSON.stringify(row)); return JSON.parse(JSON.stringify(d.run('CloudSave.merge(__row)'))); };
  d.life = () => d.run('(function () { const s = Save.load(); return s ? { hour: s.hour, name: s.hero.name, startedAt: s.startedAt || 0, sum: Save.sum(JSON.stringify(s)) } : null; })()');
  return d;
}
const changed = (p) => p.life || p.log || p.gallery || p.kept;

// a new life on a device (startedAt given), lived `days` on, answering every card with its first possible choice
function newLife(d, seed, name, startedAt) {
  d.run('Bus.clear(); Save.clear(); YearLog.clear(); S = State.newLife({ seed: ' + seed + ', name: ' + JSON.stringify(name) + ', startedAt: ' + startedAt + ' }); S.autopilot.on = false; Clock.ensure(); Save.write();');
}
function live(d, days) {
  d.run(`(function () {
    const end = S.hour + ${days} * 24;
    let guard = 0;
    while (S.hour < end && guard++ < 100000) {
      Clock.advance(end - S.hour);
      const inst = S.events.open;
      if (inst) {
        const c = Events.card(inst.id);
        const ok = ((c && c.choices) || []).filter((ch) => !ch.needs || Events.test(ch.needs));
        if (!ok.length || !Events.choose(inst.iid, ok[0].id)) S.events.open = null;
      }
    }
    Save.write();
  })()`);
}
// the device picks the life up from its slots (as a page reload does)
const reload = (d) => d.run('Bus.clear(); S = Save.load(); Clock.ensure(); Save.write();');

function main() {
  // ── 1. an empty device takes the cloud's life ──
  console.log('1. an empty device');
  const a = device(), b = device();
  newLife(a, 11, 'Alex', 1000);
  live(a, 400);                                            // past a birthday: the log has a year
  const rowA = a.row();
  check(!!rowA.life && rowA.log && rowA.log.years.length >= 1, 'the snapshot holds the life and its past years (' + (rowA.log ? rowA.log.years.length : 0) + ')');
  let p = b.merge(rowA);
  check(p.life && p.log, 'the empty device takes the life and its log');
  check(b.life().sum === a.life().sum, 'the same life loads there');
  check(b.run('Save.lastLoad.cloud') === true && b.run('Save.lastLoad.savedAt') === rowA.life.savedAt, 'Welcome back knows it came from the cloud, with its savedAt');
  check(b.run('YearLog.past().length') === rowA.log.years.length, 'its past years are there');
  p = b.merge(rowA);
  check(!changed(p), 'merging the same copy again changes nothing');
  const hb = b.run('CloudSave.hashes(CloudSave.snapshot())'), hr = b.run('CloudSave.hashes(' + JSON.stringify(rowA) + ')');
  check(['life', 'log', 'gallery'].every((k) => hb[k] === hr[k]), 'the parts match the cloud\'s: nothing to send back');

  // ── 2. the same life on two devices ──
  console.log('2. the same life');
  reload(b);
  live(b, 30);                                             // the phone lives a month on
  const rowB = b.row();
  p = a.merge(rowB);
  check(p.life && a.life().sum === b.life().sum, 'the copy further on wins on the other device');
  p = b.merge(rowA);
  check(!p.life && b.life().hour === rowB.life.state.hour, 'an older copy never comes back over it');
  // the same hour, a later save: a decision while paused (savedAt later)
  reload(a);
  a.run('S.routine.preset = "crunch"; Save.write();');
  const rowA2 = a.row();
  check(rowA2.life.state.hour === rowB.life.state.hour && rowA2.life.savedAt >= rowB.life.savedAt, 'the same hour, saved later on the computer');
  p = b.merge(rowA2);
  check(p.life && b.run('Save.load().routine.preset') === 'crunch', 'at the same hour the copy saved last wins');

  // ── 3. two different lives ──
  console.log('3. a new life');
  const c = device();
  c.merge(a.row());
  reload(c);
  c.run('Save.birthday()');
  check(!!c.run('Store.get(KEYS.bday)'), 'the old life has a birthday slot on the computer');
  live(c, 200);                                            // the old life lived further on this device…
  newLife(b, 22, 'Kim', 5000);                             // …while the phone started a new one
  live(b, 20);
  p = c.merge(b.row());
  check(p.life && c.life().name === 'Kim', 'the life started later wins, though the old one is further on');
  check(!c.run('Store.get(KEYS.bday)'), 'the old life\'s birthday slot is dropped');
  check(c.run('YearLog.past().length') === b.run('YearLog.past().length'), 'the old life\'s log is replaced by the new one\'s');
  p = b.merge(rowA);
  check(!p.life && b.life().name === 'Kim', 'the old life never comes back over the new one');
  // two lives of before the cloud (startedAt 0): the copy saved last
  const e = device(), f = device();
  newLife(e, 1, 'Old', 0); newLife(f, 2, 'Older', 0);
  live(f, 2);
  p = e.merge(f.row());
  check(p.life && e.life().name === 'Older', 'two lives without startedAt: the copy saved last wins');

  // ── 4. the Life Gallery ──
  console.log('4. the Life Gallery');
  const add = (d, id, age) => d.run('Gallery.add(' + JSON.stringify({ id, name: id, age, to: 2010 + age }) + ')');
  const ids = (d) => d.run('Gallery.list().map((x) => x.id).sort().join(",")');
  add(a, 'L1', 50); add(a, 'L2', 35);
  add(b, 'L2', 42); add(b, 'L3', 50);
  p = a.merge(b.row());
  check(p.gallery && ids(a) === 'L1,L2,L3', 'the lives of both (' + ids(a) + ')');
  check(a.run('Gallery.get("L2").age') === 42, 'a life on both: the one lived further (Keep living)');
  b.merge(a.row());
  check(ids(b) === 'L1,L2,L3', 'and back on the other device');
  b.run('Gallery.remove("L1")');
  a.merge(b.row());
  check(ids(a) === 'L2,L3', 'a life deleted on the phone is deleted on the computer');
  b.merge(a.row());
  check(ids(b) === 'L2,L3', 'and the computer\'s copy does not bring it back');
  add(b, 'L1', 50);
  a.merge(b.row());
  check(ids(a) === 'L1,L2,L3', 'saved to the Gallery again, it is back on both');
  p = a.merge(b.row());
  check(!changed(p), 'merging the same Gallery again changes nothing');

  // ── 5. what only grows, and what this version does not know ──
  console.log('5. kept and unknown');
  a.run('Store.setJson(KEYS.codex, { opened: ["cpu", "ram"] }); Store.setJson(KEYS.dictionary, { met: { api: 10 }, opened: ["api"] });');
  b.run('Store.setJson(KEYS.codex, { opened: ["gpu"] }); Store.setJson(KEYS.dictionary, { met: { git: 20 }, opened: [] });');
  const rowK = b.row();
  rowK.kept.future = { kept: 1 };
  rowK.gallery.future = 'box';
  rowK.gallery.sum = rowK.gallery.sum;                     // (the sum covers the lives only)
  p = a.merge(rowK);
  check(p.kept && a.run('Store.json(KEYS.codex).opened.sort().join(",")') === 'cpu,gpu,ram', 'the Codex joined');
  check(a.run('Object.keys(Store.json(KEYS.dictionary).met).sort().join(",")') === 'api,git', 'the Dictionary joined');
  const back = a.row();
  check(back.kept.future && back.kept.future.kept === 1, 'a part of kept this version does not know is sent back');
  check(back.gallery.future === 'box', 'a field of the Gallery box this version does not know is kept');
  // a newer version's state field, taken with the life
  newLife(e, 7, 'Neo', 9000);
  e.run('S.future = { x: 1 }; S.hero.future = 2; Save.write();');
  const g = device();
  g.merge(e.row());
  check(g.row().life.state.future.x === 1 && g.row().life.state.hero.future === 2, 'a state\'s fields this version does not know are kept');
  // a broken life
  const bad = e.row();
  bad.life.state.hour += 1;
  newLife(g, 8, 'Here', 9500);
  p = g.merge(bad);
  check(!p.life && g.life().name === 'Here', 'a remote life with a wrong sum is ignored');

  // ── 6. quiet merges ──
  console.log('6. quiet');
  const h = device();
  h.run('globalThis.__w = 0; Store.onWrite = () => { __w++; };');
  h.merge(a.row());
  check(h.run('__w') === 0, 'a merge does not schedule an upload by itself');
  reload(h);
  check(h.run('__w') > 0, 'a save does');

  console.log(failures ? failures + ' FAILED' : 'all ok');
  process.exit(failures ? 1 : 0);
}

main();
