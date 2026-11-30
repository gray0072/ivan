#!/usr/bin/env node
'use strict';

// Dev Life — tools/save-check.js: checks the save (spec/saves.md › Testing the saves) in Node, with an in-memory
// localStorage (Store.memory, quota in characters):
//   1. the same life — a whole life 2010 → 2042 runs uninterrupted; the same seed runs again, saved at random moments,
//      on every birthday (the birthday slot written), at half of the cards while the card is open and at a third of
//      the stops in an exam session, and reloaded each time into a FRESH context (every module's caches gone, only
//      the storage kept, as a page reload); both must agree at every stop and end with the same state and year log;
//   2. the slots — writes rotate a / b with a rising seq; a slot cut in half, with a wrong sum, another game's or
//      with a right sum but no life inside is skipped and the other one loads; both broken → the birthday slot
//      (lastLoad.fallback); all broken → null;
//   3. the versions — every save in tools/saves/ (v<N>-*.json: a slot's envelope or an export file, written by the
//      old code) loads through the migrations, runs a year on with the current sim, saves and reloads the same (an
//      old learning plan turned into the skills in focus); a save of a NEWER version keeps the fields this code does
//      not know;
//   4. export → import — the life exported in 2026 is imported into an empty device (its log and its Codex and
//      Dictionary merged into the ones there) and run on to 2042: the same life and log as the uninterrupted one;
//      what is not a life (another game's, a damaged sum, a wrong shape, not JSON) is refused;
//   5. a full device — other apps' keys fill it; writes make room step by step (the birthday slot, the log's older
//      years, the oldest Gallery photos: saveSqueezed), then fail calmly (saveFailed quota) — the life still loads,
//      the log and the Gallery still read, and no other app's key is touched;
//   6. two tabs — two contexts on one storage: the second sees the first's heartbeat and cannot write; "Use here"
//      takes over, the first's heartbeat then fails and its writes stop; a stale heartbeat is free;
//   7. While away — a month of a life runs with the autopilot answering, in chunks the same as at once, stopping
//      only at a real decision; the summary (days, meters, money, the feed's lines); the birthday slot on the way;
//   8. the sizes at 2014, 2026 and 2042: the state ≤ SAVE_BUDGET_STATE, the log ≤ SAVE_BUDGET_LOG, every devLife key
//      ≤ SAVE_BUDGET_ALL (characters).
// The engine's test cards below exist only in this checker's contexts: a card that pauses with params, odds and a
// queued follow-up, one that does not pause (answered by its timeout), a scripted one that takes free hours and
// starts a special day, a monthly one with a feed line and a flag. Exits 1 on a failure.
// Owner: session 1 · track A (core sim); hardened by session 5 · track B (saves hardened).
// Usage: node dev-life/tools/save-check.js [--seed 3] [--years 32] [--saves 40]
// The old saves in tools/saves/ were written by the commits they name (the chapter-1 code of 96e9899, the career code
// of 5a29c2b) and v0 by hand from a 2010 save (the skeleton's desk ids, no `v`, the fields added later removed); a new
// save version adds a file written by the code before it.

const fs = require('fs'), os = require('os'), path = require('path');
const { load, root } = require('./sim-files');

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
  const ok = ((c && c.choices) || []).filter((ch) => !ch.needs || Events.test(ch.needs));
  if (!ok.length) { S.events.open = null; return true; }
  return Events.choose(inst.iid, ok[Rng.hash(inst.iid) % ok.length].id);
})()`;

function args() {
  const a = process.argv.slice(2);
  const get = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 && a[i + 1] !== undefined ? a[i + 1] : d; };
  return { seed: +get('seed', 3), years: +get('years', 32), saves: +get('saves', 40) };
}

// a page: the game's files and an in-memory storage (quota in characters, 0 = none), filled with `from` ([[k, v]],
// every key, another app's too); ctx.put(name, value) hands a value in as a global (no source text to escape)
function context(from, quota) {
  const ctx = load({ storage: quota || true });
  ctx.run(TEST_CARDS);
  ctx.put = (k, v) => { ctx[k] = v; };
  if (from) { ctx.put('__from', from); ctx.run('for (const [k, v] of __from) Store.backend().setItem(k, v); delete globalThis.__from;'); }
  return ctx;
}
const dump = (ctx) => ctx.run('(function () { const b = Store.backend(), o = []; for (let i = 0; i < b.length; i++) { const k = b.key(i); o.push([k, b.getItem(k)]); } return o; })()');
const hash = (ctx) => ctx.run('Rng.hash(JSON.stringify(S)).toString(16)');
const logHash = (ctx) => ctx.run('Rng.hash(JSON.stringify(YearLog.past())).toString(16)');
// runs the life to `end`, answering every card as the checker does
function runTo(ctx, end) {
  let guard = 0;
  while (ctx.run('S.hour') < end && guard++ < 1e6) {
    ctx.run('Clock.advance(' + (end - ctx.run('S.hour')) + ')');
    if (ctx.run('!!S.events.open')) ctx.run(ANSWER);
  }
}
const kb = (n) => (n / 1024).toFixed(1) + ' K';

function main() {
  const o = args();
  try { os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL); } catch (e) { /* not allowed here */ }
  let failures = 0;
  const check = (ok, msg) => { console.log((ok ? '  ok   ' : '  FAIL ') + msg); if (!ok) failures++; };
  const t0 = Date.now();

  // ── 1. the same life ──
  // both lives are driven the same way — stop at each save moment, at each card, at least once a week — so their
  // states can be compared at every stop: life a only records its hashes, life b saves and reloads
  const endYear = 2010 + o.years;
  const start = (ctx) => ctx.run('Bus.clear(); S = State.newLife({ seed: ' + o.seed + ' }); S.autopilot.on = false; Clock.ensure(); Cal.hourOf(' + endYear + ', 9, 1, 8)');
  // the save moments: a mulberry32 of the checker's own (the life's stream is never touched)
  const r = { st: (o.seed * 2654435761) >>> 0 };
  const rand = () => { r.st = (r.st + 0x6D2B79F5) >>> 0; let t = r.st; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const a = context();
  const startHour = a.run('Cal.hourOf(2010, 9, 1, 8)');
  const end = start(a);
  const randomPoints = [];
  for (let i = 0; i < o.saves; i++) randomPoints.push(startHour + 1 + Math.floor(rand() * (end - startHour - 2)));
  // the hour after each birthday's step, and the sizes' moments (1 September 2014, 2026 and the end)
  const birthdays = [];
  for (let n = 19; n <= 18 + o.years; n++) { const h = a.run('Cal.birthday(S.hero.born, ' + n + ')') + 1; if (h < end) birthdays.push(h); }
  const sizeYears = [2014, 2026, endYear].filter((y, i, l) => y <= endYear && l.indexOf(y) === i);
  const sizePoints = sizeYears.map((y) => Math.min(end, a.run('Cal.hourOf(' + y + ', 9, 1, 8)')));
  const points = Array.from(new Set(randomPoints.concat(birthdays, sizePoints))).sort((x, y) => x - y);
  const drive = (get, atStop) => {
    while (get().run('S.hour') < end) {
      const h = get().run('S.hour');
      const next = points.find((p) => p > h);
      get().run('Clock.advance(' + (Math.min(next === undefined ? end : next, end, h + 24 * 7) - h) + ')');
      const card = !!get().run('S.events.open');
      atStop(card, next !== undefined && get().run('S.hour') === next ? next : null);
      if (card) get().run(ANSWER);
    }
  };
  const stopsA = [];
  let cardsA = 0;
  drive(() => a, (card) => { stopsA.push(hash(a)); if (card) cardsA++; });
  const ha = hash(a), la = logHash(a), endA = a.run('Cal.at(S.hour)');
  console.log('a whole life, ' + o.years + ' years to ' + endA.y + '-' + String(endA.m).padStart(2, '0') + ', seed ' + o.seed + ': ' + cardsA +
    ' cards answered, ' + stopsA.length + ' stops, hash ' + ha + ' · ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s');

  let b = context();
  start(b);
  let reloads = 0, midCard = 0, inSession = 0, onBirthday = 0, stop = 0, differ = 0, changed = 0, bdays = 0;
  let age = b.run('State.age(S.hour - 1)');
  const sizes = [];
  let exported = null;
  drive(() => b, (card, point) => {
    const h = hash(b);
    if (h !== stopsA[stop++]) differ++;
    const now = b.run('State.age(S.hour - 1)');
    const birthday = now !== age;
    if (birthday) { age = now; if (b.run('Save.birthday()')) bdays++; }
    const si = sizePoints.indexOf(point);
    if (si >= 0) {
      if (!b.run('Save.write()')) throw new Error('a write failed');
      if (sizeYears[si] === 2026 || (exported === null && si === sizePoints.length - 1)) {
        // the collections kept across lives, to see them travel with the export
        b.run('Store.setJson(KEYS.codex, { opened: ["gpu", "ssd"] }); Store.setJson(KEYS.dictionary, { met: { stipend: 5900, gpa: 6000 }, opened: ["stipend"] })');
        exported = { text: b.run('Save.export()'), hash: h, log: logHash(b), year: sizeYears[si] };
      }
      sizes.push({ year: sizeYears[si], s: b.run('Save.sizes()'), log: b.run('(Store.get(KEYS.log) || "").length') });
    }
    const session = !!b.run('!!(S.uni && S.uni.session)');
    if ((card && rand() < 0.5) || (session && rand() < 0.3) || point !== null) {
      if (!b.run('Save.write()')) throw new Error('a write failed');
      b = context(dump(b));
      b.run('Bus.clear(); S = Save.load(); Clock.ensure();');
      if (hash(b) !== h) changed++;
      reloads++;
      if (card) midCard++;
      if (session) inSession++;
      if (birthday) onBirthday++;
    }
  });
  const hb = hash(b);
  check(ha === hb && !differ, 'saved and reloaded ' + reloads + ' times into fresh contexts (' + midCard + ' with a card open, ' + inSession +
    ' in an exam session, ' + onBirthday + ' right after a birthday): ' +
    (ha === hb && !differ ? 'the same life at all ' + stop + ' stops' : 'a DIFFERENT life at ' + differ + ' stops, ' + hb + ' vs ' + ha));
  check(!changed, 'a reload itself changes nothing in the state' + (changed ? ' — it did ' + changed + ' times' : ''));
  check(la === logHash(b), 'the year log is the same (' + b.run('YearLog.past().length') + ' past years)');
  check(bdays >= o.years - 1 && !!b.run('Save.read(KEYS.bday)'), 'the birthday slot written on ' + bdays + ' birthdays');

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
  c.put('__t', textA.slice(0, textA.length >> 1));
  c.run('Store.set(KEYS.lifeA, __t)');
  check(loadHash() === h2 && c.run('Save.lastLoad.slot') === 'b', 'a slot cut in half: the other one loads');
  c.put('__t', textA.replace(/"sum":"[0-9a-f]{8}"/, '"sum":"00000000"'));
  c.run('Store.set(KEYS.lifeA, __t)');
  check(loadHash() === h2, 'a slot with a wrong sum is skipped');
  c.put('__t', textA.replace('"game":"dev-life"', '"game":"other"'));
  c.run('Store.set(KEYS.lifeA, __t)');
  check(loadHash() === h2, "another game's envelope is skipped");
  c.run('Store.set(KEYS.lifeA, \'{"game":"dev-life","v":1,"seq":99,"savedAt":0,"sum":"\' + Save.sum("{\\"hour\\":5}") + \'","state":{"hour":5}}\')');
  check(loadHash() === h2, 'a newer slot whose sum is right but holds no life is skipped');
  c.run('Save.write()');
  check(c.run('JSON.parse(Store.get(KEYS.lifeA)).seq') === 2 && loadHash() === h3, 'the next write goes into the broken slot (seq ' + c.run('JSON.parse(Store.get(KEYS.lifeA)).seq') + ')');
  c.run('Store.set(KEYS.lifeA, "{"); Store.set(KEYS.lifeB, "not json")');
  check(loadHash() === h0 && c.run('Save.lastLoad.fallback') === true && c.run('Save.lastLoad.slot') === 'bday',
    'both slots broken: the birthday slot loads (fallback, ' + c.run('(function () { const a = Cal.at(Save.load().hour); return a.y + "-" + a.m + "-" + a.d; })()') + ')');
  c.run('Store.set(KEYS.bday, "")');
  check(loadHash() === null, 'everything broken: load gives null');
  c.run('Store.use(null); globalThis.FAILS = []; Bus.on("saveFailed", (d) => FAILS.push(d.why));');
  check(c.run('Save.write()') === false && c.run('FAILS[0]') === 'blocked' && c.run('Save.load()') === null, 'blocked storage: write() is false (saveFailed blocked), load() null, nothing thrown');

  // ── 3. the versions ──
  const dir = path.join(root, 'tools/saves');
  const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => /^v\d+-.*\.json$/.test(f)).sort() : [];
  const VERSION = a.run('State.VERSION');
  check(files.some((f) => /^v0-/.test(f)) && files.some((f) => new RegExp('^v' + VERSION + '-').test(f)), 'tools/saves has a save of every version 0..' + VERSION + ': ' + files.join(', '));
  for (const f of files) {
    const text = fs.readFileSync(path.join(dir, f), 'utf8');
    const from = +/^v(\d+)-/.exec(f)[1];
    const x = context();
    x.put('__t', text);
    const isExport = JSON.parse(text).exportedAt !== undefined;
    let err = null, info = '';
    try {
      if (isExport) {
        if (!x.run('(function () { const s = Save.import(__t); if (!s) return false; Save.adopt(s); S = s; return true; })()')) throw new Error('import refused it');
      } else {
        x.run('Store.set(KEYS.lifeA, __t); S = Save.load();');
        if (!x.run('S')) throw new Error('load gave null');
        if (x.run('Save.lastLoad.v') !== from) throw new Error('lastLoad.v ' + x.run('Save.lastLoad.v') + ', the file says v' + from);
      }
      x.run('Bus.clear(); Clock.ensure()');
      const shape = x.run('S.v === State.VERSION && Save.valid(S) && !!S.ui && !!S.now && !!S.flags && !!S.calc && "abroad" in S.home');
      if (!shape) throw new Error('the migrated state lacks fields');
      if (from === 0 && (x.run('S.desk.items.desk') !== 'small-desk' || x.run('S.desk.items.chair') !== 'stool')) throw new Error("the skeleton's desk ids were not renamed");
      // the learning plan is gone: its skills (else the one learned then) are the skills in focus (Skills.ensure)
      if (!x.run('Array.isArray(S.learn.focus) && !("queue" in S.learn) && !("learn" in S.routine.choices)')) throw new Error('the learning plan was not turned into the skills in focus');
      const t1 = x.run('S.hour');
      const pastBefore = x.run('YearLog.past().length');
      runTo(x, t1 + 24 * 365);
      const bad = x.run('Object.keys(S.meters).filter((k) => S.meters[k] !== null && !(S.meters[k] >= 0 && S.meters[k] <= 100))');
      if (bad.length) throw new Error('meters out of range: ' + bad.join(' '));
      if (!x.run('isFinite(S.money.cash) && isFinite(Money.worth())')) throw new Error('money is not a number');
      if (!x.run('Save.write()')) throw new Error('the write failed');
      const hx = hash(x);
      const y = context(dump(x));
      y.run('Bus.clear(); S = Save.load(); Clock.ensure();');
      if (hash(y) !== hx) throw new Error('a reload after the year changed it');
      const at0 = x.run('JSON.stringify(Cal.at(' + t1 + '))'), at1 = x.run('Cal.at(S.hour)');
      const a0 = JSON.parse(at0);
      info = x.run('S.hero.name') + ' ' + a0.y + '-' + String(a0.m).padStart(2, '0') + ' → ' + at1.y + '-' + String(at1.m).padStart(2, '0') +
        (isExport ? ', ' + pastBefore + ' past years imported' : '');
    } catch (e) { err = e.message; }
    check(!err, f + ' (v' + from + (isExport ? ', export' : ', slot') + ' → v' + VERSION + '): ' + (err || 'migrated, a year run on, saved and reloaded the same — ' + info));
  }
  // a save from before the skills in focus: the learning plan's skills become the focus, the plan and the skill learned
  // then are dropped; with no plan, the skill learned then is the focus
  const lp = context();
  lp.run('Bus.clear(); S = State.newLife({ seed: 6 }); delete S.learn.focus; S.routine.choices.learn = "db";' +
    ' S.learn.queue = [{ skill: "web", target: 4, method: "free" }, { skill: "backend", target: 3, method: "course" }, { skill: "web", target: 6, method: "free" }]; Clock.ensure();');
  const lp2 = context();
  lp2.run('Bus.clear(); S = State.newLife({ seed: 6 }); delete S.learn.focus; S.routine.choices.learn = "db"; S.learn.queue = []; Clock.ensure();');
  check(lp.run('JSON.stringify(S.learn.focus)') === '["web","backend"]' && lp.run('!("queue" in S.learn) && !("learn" in S.routine.choices)') &&
    lp2.run('JSON.stringify(S.learn.focus)') === '["db"]',
    'an old learning plan becomes the skills in focus: ' + lp.run('JSON.stringify(S.learn.focus)') + ', with no plan the skill learned then: ' + lp2.run('JSON.stringify(S.learn.focus)'));
  const n = context();
  n.run('Bus.clear(); S = State.newLife({ seed: 5 }); Clock.ensure(); S.v = State.VERSION + 1; S.future = { kept: true }; S.hero.future = 7; Save.write(); S = Save.load(); Save.write();');
  check(n.run('Save.read(KEYS.lifeB).state.future.kept === true && Save.read(KEYS.lifeB).state.hero.future === 7 && Save.read(KEYS.lifeB).v === State.VERSION + 1'),
    'a save of a newer version keeps the fields this code does not know, written back as they were');

  // ── 4. export → import ──
  const d = context();
  d.run('Store.setJson(KEYS.codex, { opened: ["cpu"] }); Store.setJson(KEYS.dictionary, { met: { stipend: 7000, tax: 8000 }, opened: [] })');
  d.put('__t', exported.text);
  const imported = d.run('(function () { const s = Save.import(__t); if (!s) return false; Save.adopt(s); Bus.clear(); S = s; Clock.ensure(); return true; })()');
  check(imported && hash(d) === exported.hash && logHash(d) === exported.log, 'the life exported in ' + exported.year + ' (' + kb(exported.text.length) +
    ') imports into an empty device as the same state and year log');
  check(d.run('JSON.stringify(Store.json(KEYS.codex).opened.slice().sort())') === '["cpu","gpu","ssd"]' &&
    d.run('JSON.stringify(Store.json(KEYS.dictionary))') === '{"met":{"stipend":7000,"tax":8000,"gpa":6000},"opened":["stipend"]}',
  "the file's Codex and Dictionary are merged into the device's (what the device had stays)");
  runTo(d, end);
  check(hash(d) === ha && logHash(d) === la, 'the imported life runs on to ' + endYear + ' as the same life (' + hash(d) + ') and log');
  const refuse = (t) => d.run('(function () { const r = Save.import(' + JSON.stringify(t) + '); return r === null && Save.imported === null; })()');
  const exState = JSON.parse(exported.text);
  const otherGame = Object.assign({}, exState, { game: 'other' });
  const damaged = exported.text.replace(/"hour":(\d+)/, (m, h) => '"hour":' + (+h + 1));
  const noLife = JSON.stringify({ game: 'dev-life', v: 1, state: { hour: 'soon', hero: {} } });
  check(refuse('{}') && refuse('nonsense') && refuse(JSON.stringify(otherGame)) && refuse(damaged) && refuse(noLife),
    'import refuses what is not a life: not JSON, {}, another game, a damaged sum, a wrong shape');

  // ── 5. a full device ──
  const full = dump(b).filter(([k]) => k.indexOf('devLife.') === 0);
  // a Gallery of three lives with their albums (the sum as the log's), and another app's keys around it
  const lives = [1, 2, 3].map((i) => ({ id: 'l' + i, name: 'Life ' + i, album: Array.from({ length: 32 }, (_, y) => ({ year: 2010 + y, event: 'party', place: 'home', who: ['max', 'sam'] })) }));
  const others = [['fishFrenzy.gfx', 'high'], ['funTraining.v1', 'x'.repeat(200000)], ['worldaviation.career.v1', 'y'.repeat(150000)]];
  const used = full.concat(others).reduce((s, [k, v]) => s + k.length + v.length, 0);
  const q = context(full.concat(others), used + 60000);
  q.put('__lives', JSON.stringify(lives));
  q.run('Store.set(KEYS.gallery, JSON.stringify({ v: 1, sum: Save.sum(__lives), lives: JSON.parse(__lives) }));');
  q.run('Bus.clear(); S = Save.load(); Clock.ensure(); globalThis.SQ = []; globalThis.QF = []; Bus.on("saveSqueezed", (d) => SQ.push(d.what)); Bus.on("saveFailed", (d) => QF.push(d.why));');
  const qHash = hash(q), qYears = q.run('YearLog.past().length');
  // the life grows (a padding in its flags) until the device cannot take it
  let lastOk = -1, steps = 0;
  for (let pad = 5000; pad < 2000000 && !q.run('QF.length'); pad += 5000) {
    q.run('S.flags.pad = "p".repeat(' + pad + ')');
    if (q.run('Save.write()')) lastOk = pad;
    steps++;
  }
  const sq = q.run('SQ.join(" ")');
  check(/^bday( log)+( gallery)+$/.test(sq) && q.run('QF[0]') === 'quota', 'a full device: room made step by step (' + sq + '), then saveFailed ' + q.run('QF[0]') + ' after ' + steps + ' writes');
  q.run('S = Save.load()');
  check(q.run('S.flags.pad.length') === lastOk && q.run('(delete S.flags.pad, Rng.hash(JSON.stringify(S)).toString(16))') === qHash,
    'the life still loads as its last good write (nothing lost)');
  const box = q.run('JSON.parse(Store.get(KEYS.gallery))');
  const albums = box.lives.map((l) => l.album.length);
  check(q.run('YearLog.past().length') === qYears && box.lives.length === 3 && q.run('Save.sum(JSON.stringify(JSON.parse(Store.get(KEYS.gallery)).lives))') === box.sum &&
    albums[0] === 0 && albums.every((x, i) => !i || x >= albums[i - 1]),
  'the log still reads (' + qYears + ' years, older ones smaller), the Gallery too (3 lives; the oldest photos dropped first)');
  const after = q.run('(function () { const b = Store.backend(), o = {}; for (let i = 0; i < b.length; i++) { const k = b.key(i); o[k] = b.getItem(k); } return o; })()');
  check(others.every(([k, v]) => after[k] === v), "no other app's key is touched");
  q.run('Store.clearOwn()');
  check(q.run('Store.keys().length') === 0 && others.every(([k]) => q.run('Store.backend().getItem(' + JSON.stringify(k) + ') !== null')), 'Store.clearOwn() removes only devLife keys');
  let threw = false;
  try { q.run('Store.set("fishFrenzy.gfx", "low")'); } catch (e) { threw = true; }
  check(threw, 'Store refuses a key without the devLife. prefix');

  // ── 6. two tabs ──
  const t1 = context(), t2 = context();
  t2.put('__shared', t1.run('Store.backend()'));
  t2.run('Store.use(__shared)');
  for (const t of [t1, t2]) t.run('Bus.clear(); S = State.newLife({ seed: 9 }); Clock.ensure(); globalThis.LF = []; Bus.on("saveFailed", (d) => LF.push(d.why));');
  t1.run('Save.tab = "one"'); t2.run('Save.tab = "two"');
  const nowMs = Date.now();
  const beat1 = t1.run('Save.lockBeat(' + nowMs + ')') && t1.run('Save.write()');
  const other = t2.run('Save.lockOther(' + (nowMs + 500) + ')');
  const seqBefore = t1.run('Save.read(KEYS.lifeA).seq');
  const blocked = t2.run('Save.write()') === false && t2.run('LF[0]') === 'locked' && t1.run('Save.read(KEYS.lifeA).seq') === seqBefore && !t1.run('Save.read(KEYS.lifeB)');
  check(beat1 && other && other.tab === 'one' && blocked, 'a second tab sees the first one\'s heartbeat and cannot write (saveFailed locked)');
  t2.run('Save.lockTake(' + (nowMs + 1000) + ')');
  check(t1.run('Save.lockBeat(' + (nowMs + 1500) + ')') === false && t1.run('Save.write()') === false && t2.run('Save.write()') === true,
    '"Use here": the second tab takes over, the first one\'s heartbeat fails and its writes stop');
  check(t1.run('Save.lockOther(' + (nowMs + 1000) + ' + LOCK_STALE_MS + 1)') === null, 'a heartbeat older than LOCK_STALE_MS is a closed tab: the lock is free');
  t1.run('Save.lockRelease()');
  const still = t2.run('Store.json(KEYS.lock).tab');
  t2.run('Save.lockRelease()');
  check(still === 'two' && t2.run('Store.get(KEYS.lock)') === null, 'a tab lets go only of its own lock');

  // ── 7. While away ──
  const w = context();
  w.run('Bus.clear(); S = State.newLife({ seed: 4 }); Clock.ensure();');
  runTo(w, w.run('Cal.hourOf(2012, 8, 20, 18)'));
  const wDump = dump(w), wState = w.run('JSON.stringify(S)');
  check(w.run('Save.awayHours(80)') === 120 && w.run('Save.awayHours(10, 8)') === 120 && w.run('Save.awayHours(3600, 8)') === w.run('WHILE_AWAY_MAX_DAYS * 24'), 'the time away runs as at ▶ and the pace (80 s → 120 game hours at 1×, 10 s at 8×), at most ' + w.run('WHILE_AWAY_MAX_DAYS') + ' days');
  // the run stops only at a real decision (a card that always pauses with no standing answer): the checker answers it
  // as the player would on return, and the run goes on, so the whole month is covered
  const away = (ctx, chunk) => ctx.run('(function () { const job = Save.awayBegin(Save.awayHours(3600)), stops = []; let n = 0;' +
    ' while (n++ < 1e5) { if (!Save.awayStep(job, ' + chunk + ')) continue; if (!job.stopped) break;' +
    ' stops.push(Events.card(S.events.open.id).pause); ' + ANSWER + '; job.stopped = null; }' +
    ' const s = Save.awaySummary(job); s.stops = stops; return s; })()');
  const sumW = away(w, w.run('WHILE_AWAY_HOURS_A_CALL'));
  const w2 = context(wDump);
  w2.put('__s', wState);
  w2.run('Bus.clear(); S = JSON.parse(__s); Clock.ensure();');
  away(w2, 100000);
  check(hash(w) === hash(w2), 'While away in chunks of ' + w.run('WHILE_AWAY_HOURS_A_CALL') + ' hours gives the same life as all at once');
  const stoppedOk = sumW.stops.every((p) => p === 'always') && sumW.hours === w.run('WHILE_AWAY_MAX_DAYS * 24');
  check(stoppedOk && sumW.cards > 0, 'a month away: ' + sumW.days + ' days, ' + sumW.cards + ' cards answered by the autopilot, ' +
    sumW.stops.length + ' stops at a real decision, ' + sumW.feed.length + ' feed lines, money ' +
    (sumW.worth >= 0 ? '+' : '') + sumW.worth + ', meters ' + JSON.stringify(sumW.meters));
  check(!!w.run('Save.read(KEYS.bday)') && w.run('Save.read(KEYS.bday).state.hour') > w.run('Cal.birthday(S.hero.born, 20)'),
    'the birthday passed while away wrote the birthday slot');

  // ── 8. the sizes ──
  const budget = a.run('[SAVE_BUDGET_STATE, SAVE_BUDGET_LOG, SAVE_BUDGET_ALL]');
  for (const z of sizes) {
    const slots = (z.s.keys['devLife.life.v1.a'] || 0) + (z.s.keys['devLife.life.v1.b'] || 0) + (z.s.keys['devLife.life.v1.bday'] || 0);
    const ok = z.s.state <= budget[0] && z.log <= budget[1] && z.s.all <= budget[2];
    check(ok, 'the sizes in ' + z.year + ': the state ' + kb(z.s.state) + ' (budget ' + kb(budget[0]) + '), the slots a + b + bday ' + kb(slots) +
      ', the log ' + kb(z.log) + ' (' + kb(budget[1]) + '), every devLife key ' + kb(z.s.all) + ' (' + kb(budget[2]) + ')');
  }

  console.log((failures ? failures + ' failures' : 'all checks passed') + ' · ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s');
  process.exit(failures ? 1 : 0);
}

main();
