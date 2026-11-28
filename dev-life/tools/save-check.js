#!/usr/bin/env node
'use strict';

// Dev Life — tools/save-check.js: checks the save (spec/saves.md › Testing the saves) in Node, with an in-memory
// localStorage:
//   1. the same life — a life runs uninterrupted; the same seed runs again, saved at random moments (and at half of
//      the cards, while the card is open) and reloaded each time into a FRESH context (every module's caches gone,
//      only the storage kept, as a page reload); both must end with the same state (its hash);
//   2. the slots — writes rotate a / b with a rising seq; a slot cut in half (or with a wrong sum, or another game's)
//      is skipped and the other one loads; both broken → the birthday slot (lastLoad.fallback); all broken → null;
//   3. export → import gives the same state; a full device: write() returns false and emits saveFailed, no throw;
//   4. the size of the state against the budget (spec/saves.md › Size: ≤ 150 KB).
// The engine's test cards below exist only in this checker's contexts (data/events.js has no cards yet): a card that
// pauses with params, odds and a queued follow-up, one that does not pause (answered by its timeout), a scripted one
// that takes free hours and starts a special day, a monthly one with a feed line and a flag. Exits 1 on a failure.
// Owner: session 1 · track A (core sim); hardened by session 5 · track B (the birthday slot's moments, migrations of
// old saves from tools/saves/, the two-tab lock, the quota's handling).
// Usage: node dev-life/tools/save-check.js [--seed 3] [--years 4] [--saves 40]

const os = require('os');
const { load } = require('./sim-files');

const BUDGET_STATE = 150 * 1024;

const TEST_CARDS = `EVENT_CARDS.push(
  { id: 'test-invite', kind: 'invite', pause: 'important', title: 'Test invite', text: 'A test.',
    when: { on: 'day', dow: [4, 5], hours: [18, 21], chance: 0.05, cooldownDays: 20 }, params: { gift: ['int', 100, 300] },
    choices: [
      { id: 'go', label: 'Go', fx: { friends: 5, mood: 2, money: '-{gift}' }, odds: [{ p: 0.5, fx: { queue: [{ card: 'test-later', days: 3 }] }, text: 'Maybe.' }] },
      { id: 'skip', label: 'Skip', fx: { friends: -2 } }] },
  { id: 'test-small', kind: 'mishap', pause: 'never', wait: 2, ignore: 'no', title: 'Test small', text: 'A small test.',
    when: { on: 'day', chance: 0.04, cooldownDays: 10 },
    choices: [{ id: 'yes', label: 'Yes', fx: { mood: 2, moneyNow: -50 } }, { id: 'no', label: 'No', fx: {} }] },
  { id: 'test-later', kind: 'chance', pause: 'always', title: 'Test later', text: 'Later.', when: { on: 'never' },
    choices: [{ id: 'ok', label: 'OK', fx: { spark: 3, xp: { fund: 20 } } }] },
  { id: 'test-script', kind: 'story', pause: 'always', title: 'Test script', text: 'On a day.', when: { at: '2011-01-15', hours: [10, 10] },
    choices: [{ id: 'ok', label: 'OK', fx: { hours: 3, calm: 2, special: { kind: 'vacation', days: 3 } } }] },
  { id: 'test-month', kind: 'chance', pause: 'important', title: 'Test month', text: 'Monthly.', when: { on: 'month', chance: 0.3, cooldownDays: 0 },
    choices: [{ id: 'a', label: 'A', fx: { feed: ['Test line', {}], flag: { tested: true } } }, { id: 'b', label: 'B', fx: { calm: -1 } }] }
);`;

// the checker's answer to the open card: a choice by the hash of the instance (the same in every run)
const ANSWER = `(function () {
  const inst = S.events.open, c = Events.card(inst.id);
  const ok = (c.choices || []).filter((ch) => !ch.needs || Events.test(ch.needs));
  return Events.choose(inst.iid, ok[Rng.hash(inst.iid) % ok.length].id);
})()`;

function args() {
  const a = process.argv.slice(2);
  const get = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 && a[i + 1] !== undefined ? a[i + 1] : d; };
  return { seed: +get('seed', 3), years: +get('years', 4), saves: +get('saves', 40) };
}

function context(storageFrom) {
  const ctx = load({ storage: true });
  ctx.run(TEST_CARDS);
  if (storageFrom) for (const [k, v] of storageFrom) ctx.run('Store.set(' + JSON.stringify(k) + ', ' + JSON.stringify(v) + ')');
  return ctx;
}
const dump = (ctx) => ctx.run('Store.keys().map((k) => [k, Store.get(k)])');
const hash = (ctx) => ctx.run('Rng.hash(JSON.stringify(S)).toString(16)');

function main() {
  const o = args();
  try { os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL); } catch (e) { /* not allowed here */ }
  let failures = 0;
  const check = (ok, msg) => { console.log((ok ? '  ok   ' : '  FAIL ') + msg); if (!ok) failures++; };
  const t0 = Date.now();

  // ── 1. the same life ──
  // both lives are driven the same way — stop at each save moment, at each card, at least once a week — so their
  // states can be compared at every stop: life a only records its hashes, life b saves and reloads
  const start = (ctx) => ctx.run('Bus.clear(); S = State.newLife({ seed: ' + o.seed + ' }); S.autopilot.on = false; Clock.ensure(); Cal.hourOf(' + (2010 + o.years) + ', 9, 1, 8)');
  // the save moments: a mulberry32 of the checker's own (the life's stream is never touched)
  const r = { st: (o.seed * 2654435761) >>> 0 };
  const rand = () => { r.st = (r.st + 0x6D2B79F5) >>> 0; let t = r.st; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const a = context();
  const startHour = a.run('Cal.hourOf(2010, 9, 1, 8)');
  const end = start(a);
  const points = [];
  for (let i = 0; i < o.saves; i++) points.push(startHour + 1 + Math.floor(rand() * (end - startHour - 2)));
  points.sort((x, y) => x - y);
  const drive = (get, atStop) => {
    while (get().run('S.hour') < end) {
      const h = get().run('S.hour');
      const next = points.find((p) => p > h);
      get().run('Clock.advance(' + (Math.min(next === undefined ? end : next, end, h + 24 * 7) - h) + ')');
      const card = !!get().run('S.events.open');
      atStop(card, next !== undefined && get().run('S.hour') === next);
      if (card) get().run(ANSWER);
    }
  };
  const stopsA = [];
  let cardsA = 0;
  drive(() => a, (card) => { stopsA.push(hash(a)); if (card) cardsA++; });
  const ha = hash(a);
  console.log('a life of ' + o.years + ' years, seed ' + o.seed + ': ' + cardsA + ' cards answered, ' + a.run('S.events.feed.length') + ' feed lines, ' + stopsA.length + ' stops, hash ' + ha);

  let b = context();
  start(b);
  let reloads = 0, midCard = 0, stop = 0, differ = 0, changed = 0;
  drive(() => b, (card, atPoint) => {
    const h = hash(b);
    if (h !== stopsA[stop++]) differ++;
    if ((card && rand() < 0.5) || (!card && atPoint)) {
      if (!b.run('Save.write()')) throw new Error('a write failed');
      b = context(dump(b));
      b.run('Bus.clear(); S = Save.load(); Clock.ensure();');
      if (hash(b) !== h) changed++;
      reloads++;
      if (card) midCard++;
    }
  });
  const hb = hash(b);
  check(ha === hb && !differ, 'saved and reloaded ' + reloads + ' times (' + midCard + ' with a card open) into fresh contexts: ' +
    (ha === hb && !differ ? 'the same life at all ' + stop + ' stops' : 'a DIFFERENT life at ' + differ + ' stops, ' + hb + ' vs ' + ha));
  check(!changed, 'a reload itself changes nothing in the state' + (changed ? ' — it did ' + changed + ' times' : ''));

  // ── 2. the slots ──
  const c = context();
  c.run('Bus.clear(); S = State.newLife({ seed: ' + o.seed + ' }); Clock.ensure(); globalThis.SAVES = []; Bus.on("save", (d) => SAVES.push(d.slot));');
  c.run('Clock.advance(100); Save.birthday();');
  const h0 = hash(c);
  c.run('Clock.advance(50); Save.write();');
  c.run('Clock.advance(50); Save.write();');
  const h2 = hash(c);
  c.run('Clock.advance(50); Save.write();');
  const h3 = hash(c);
  const env = (k) => c.run('JSON.parse(Store.get(KEYS.' + k + '))');
  check(JSON.stringify(c.run('SAVES')) === '["bday","a","b","a"]' && env('lifeA').seq === 2 && env('lifeB').seq === 1,
    'writes rotate the slots: ' + c.run('SAVES').join(' ') + ', seq a ' + env('lifeA').seq + ' b ' + env('lifeB').seq);
  const loadHash = () => c.run('(function () { const s = Save.load(); return s ? Rng.hash(JSON.stringify(s)).toString(16) : null; })()');
  check(loadHash() === h3 && c.run('Save.lastLoad.slot') === 'a', 'load takes the newest slot');
  const textA = c.run('Store.get(KEYS.lifeA)');
  c.run('Store.set(KEYS.lifeA, ' + JSON.stringify(textA.slice(0, textA.length >> 1)) + ')');
  check(loadHash() === h2 && c.run('Save.lastLoad.slot') === 'b', 'a slot cut in half: the other one loads');
  c.run('Store.set(KEYS.lifeA, ' + JSON.stringify(textA.replace(/"sum":"[0-9a-f]{8}"/, '"sum":"00000000"')) + ')');
  check(loadHash() === h2, 'a slot with a wrong sum is skipped');
  c.run('Store.set(KEYS.lifeA, ' + JSON.stringify(textA.replace('"game":"dev-life"', '"game":"other"')) + ')');
  check(loadHash() === h2, "another game's envelope is skipped");
  c.run('Save.write()');
  check(c.run('JSON.parse(Store.get(KEYS.lifeA)).seq') === 2 && loadHash() === h3, 'the next write goes into the broken slot (seq ' + c.run('JSON.parse(Store.get(KEYS.lifeA)).seq') + ')');
  c.run('Store.set(KEYS.lifeA, "{"); Store.set(KEYS.lifeB, "not json")');
  check(loadHash() === h0 && c.run('Save.lastLoad.fallback') === true, 'both slots broken: the birthday slot loads (fallback)');
  c.run('Store.set(KEYS.bday, "")');
  check(loadHash() === null, 'everything broken: load gives null');

  // ── 3. export, import, a full device ──
  const ex = c.run('Save.export()');
  check(c.run('Rng.hash(JSON.stringify(Save.import(' + JSON.stringify(ex) + '))).toString(16)') === h3, 'export → import gives the same state');
  check(c.run('Save.import("{}")') === null && c.run('Save.import("nonsense")') === null, 'import refuses what is not a life');
  c.run('globalThis.FAILS = []; Bus.on("saveFailed", (d) => FAILS.push(d.why)); Store.use(Store.memory(5000));');
  const ok = c.run('Save.write()');
  check(ok === false && c.run('FAILS[0]') === 'quota', 'a full device: write() is false, saveFailed ' + c.run('FAILS[0]'));

  // ── 4. size ──
  const size = b.run('JSON.stringify(S).length');
  check(size <= BUDGET_STATE, 'the state after ' + o.years + ' years: ' + size + ' characters (budget ' + BUDGET_STATE + ')');
  const years = b.run('YearLog.past().length');
  check(years >= o.years - 1, 'the year log keeps ' + years + ' past years, ' + b.run('(Store.get(KEYS.log) || "").length') + ' characters');

  console.log((failures ? failures + ' failures' : 'all checks passed') + ' · ' + (Date.now() - t0) + ' ms');
  process.exit(failures ? 1 : 0);
}

main();
