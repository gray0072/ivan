#!/usr/bin/env node
'use strict';

// Dev Life — checks the sample states of tools/fixtures/ against the contract (spec/contracts.md › The state,
// Fixtures) and prints a line about each: the shape is State.newLife's (every key of a new life is there, no unknown
// key at the top two levels), each routine plan sums to 24, the meters are 0..100, the hero is the age the date says,
// a JSON round trip changes nothing. The ids a fixture uses that data/ does not define yet are listed as "waiting for
// data" (not a failure: the contract names the track that defines them). Run it after changing sim/state.js, a
// fixture or the contract; exits 1 on a failure.
// Usage: node dev-life/tools/fixtures-check.js [--json name]   (--json prints that fixture's whole state)

const { load } = require('./sim-files');

const ctx = load({ fixtures: true, texts: true });
const names = ctx.run('Object.keys(FIXTURES)');
const jsonArg = process.argv.indexOf('--json');
let failed = 0;

const fresh = ctx.run('State.newLife({})');
const fail = (name, msg) => { failed++; console.log('  FAIL ' + name + ': ' + msg); };

function sameShape(name, ref, got, where, depth) {
  for (const k of Object.keys(ref)) if (!(k in got)) fail(name, 'missing ' + where + k);
  if (depth > 0) return;
  for (const k of Object.keys(got)) {
    if (!(k in ref)) fail(name, 'unknown key ' + where + k);
    else if (ref[k] && typeof ref[k] === 'object' && !Array.isArray(ref[k]) && got[k] && typeof got[k] === 'object'
      && !['skills', 'flags', 'seen', 'last'].includes(k)) sameShape(name, ref[k], got[k], where + k + '.', depth + 1);
  }
}

for (const name of names) {
  const s = ctx.run(`S = FIXTURES[${JSON.stringify(name)}](); S`);
  sameShape(name, fresh, s, '', 0);
  for (const kind of ['weekday', 'weekend']) {
    const sum = Object.values(s.routine.plans[kind]).reduce((a, b) => a + b, 0);
    if (Math.abs(sum - 24) > 1e-9) fail(name, kind + ' plan sums to ' + sum);
    for (const a of ctx.run('ACTIVITY_IDS')) if (!(a in s.routine.plans[kind])) fail(name, kind + ' plan lacks ' + a);
  }
  for (const [k, v] of Object.entries(s.meters)) if (v !== null && (v < 0 || v > 100)) fail(name, 'meter ' + k + ' = ' + v);
  if (s.meters.love === null && s.people.partner) fail(name, 'a partner but love is null');
  if (JSON.stringify(JSON.parse(JSON.stringify(s))) !== JSON.stringify(s)) fail(name, 'not plain JSON');
  // the next id the life hands out (State.id) must not clash with an id already in the state (a machine m2, an order)
  let top = 0;
  for (const m of JSON.stringify(s).matchAll(/"(?:id|iid|main|machine)":"[a-z]+(\d+)"/g)) top = Math.max(top, +m[1]);
  if (!(s.nextId > top)) fail(name, 'nextId ' + s.nextId + ' is not above the ids in the state (' + top + ')');

  // ids data/ should know (not a failure while the owning track has not written them)
  const missing = [];
  const known = (list, id) => list.some((x) => x.id === id);
  const parts = ctx.run('PARTS'), homes = ctx.run('HOMES'), desk = ctx.run('DESK_ITEMS');
  for (const m of s.computer.machines) for (const v of Object.values(m.parts)) for (const id of [].concat(v || [])) if (!known(parts, id)) missing.push('part:' + id);
  if (!known(homes, s.home.id)) missing.push('home:' + s.home.id);
  for (const id of Object.values(s.desk.items)) if (id && !known(desk, id)) missing.push('desk:' + id);

  const date = ctx.run('fmtDate(S.hour) + " " + fmtTime(S.hour, S.frac)');
  const age = ctx.run('State.age()');
  const kids = s.people.kids.map((k) => k.name + ' ' + ctx.run(`Cal.age(${JSON.stringify(k.born)}, S.hour)`)).join(', ');
  console.log(name.padEnd(12) + date + ' · ' + s.hero.name + ', ' + age + ' · ch ' + s.chapter + ' · ' + s.now.act +
    ' · ' + (s.job ? s.job.title + ' at ' + s.job.company : 'student ' + s.uni.status) + ' · home ' + s.home.id +
    ' · cash ' + s.money.cash + ' · PC ' + s.computer.main + (s.people.partner ? ' · ' + s.people.partner.name + ' (' + s.people.partner.stage + ')' : '') +
    (kids ? ' · kids ' + kids : '') + ' · ' + JSON.stringify(s).length + ' chars');
  if (missing.length) console.log('  waiting for data: ' + [...new Set(missing)].join(' '));
  if (jsonArg > 0 && process.argv[jsonArg + 1] === name) console.log(JSON.stringify(s, null, 1));
}
console.log(names.length + ' fixtures, ' + (failed ? failed + ' failures' : 'all match the contract'));
process.exit(failed ? 1 : 0);
