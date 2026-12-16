#!/usr/bin/env node
'use strict';

// Sky Hub — how loud the game is (round 6 · group 2): the notification throttle (core/notify.js, data/notify.js), the
// cooldowns of the messages and the sound of a system failure. Two parts:
//
//   node sky-hub/tools/notify-check.js                     the unit checks (a second) — the throttle's rules, every event
//                                                          of sim/ classified in data/notify.js, the failure's sound
//   node sky-hub/tools/notify-check.js --measure           + the investigation: the bot plays to rank 5 and every event,
//                                                          sound and line of the screen is counted per real minute by
//                                                          rank (about 40 s); --speed 4 plays the days at 4× (a player who
//                                                          puts the speed up again when the tray is empty); --until N,
//                                                          --seed N, --country xx, --site xx, --legacy (the throttle off:
//                                                          what the game did before the group), --json
//
// The measurement runs the game's own files in Node: ui/news.js (the banner and news lines) and ui/sounds.js (the
// sounds) with a recorder in place of Hud and Sfx, so what is counted is what a player would see and hear. The tray's
// lines (a missed task, the duty officer's job) are counted from their events through the same Notify rules.
// Run the unit part after changes to core/notify.js, data/notify.js, ui/sounds.js, ui/news.js, NOTIFY_* in constants.js
// and a new GameEvents.emit in sim/.
// Round 7 · З (rule 11 of docs/game-ui.md): З1 a run of diversions is one summary line (critical from DIVERT_MASS), one alone keeps its
// own line; З2 a failure line waiting in the HUD's queue asks still() — the same, the past tense, or dropped; З3 no ⏸ in PACE_ICON; З4 the
// curfew's own chip and its tap to the noise map; З5 the phone's asks fold under an open card.

const fs = require('fs'), path = require('path');
const { load, root } = require('./sim-files');
const { play } = require('./bot');

const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 && args[i + 1] !== undefined ? args[i + 1] : d; };
const MEASURE = args.includes('--measure'), LEGACY = args.includes('--legacy'), JSON_OUT = args.includes('--json');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');

// ── a document that swallows everything (ui/news.js and ui/sounds.js do not touch it, the files they use might) ──
const STUBS = `
var performance = { now: () => (globalThis.Bot ? Bot.real : 0) * 1000 + (globalThis.NOW_ADD || 0) };
var state = 'playing', preview = false;
globalThis.REC = { sounds: [], lines: [], events: [], ranks: [], cur: [] };
var Sfx = new Proxy({}, { get: (t, name) => (...a) => { { const ev = REC.cur[REC.cur.length - 1] || ''; REC.sounds.push({ t: performance.now() / 1000, name: String(name), ev, cls: typeof Notify !== 'undefined' && ev ? Notify.classOf(ev, 'sound') : '', rank: game ? game.rank : 0 }); } } });
var lineCls = () => { const ev = REC.cur[REC.cur.length - 1] || ''; return typeof Notify !== 'undefined' && ev ? Notify.classOf(ev, 'text') : ''; };
var Hud = { banner: (text) => REC.lines.push({ t: performance.now() / 1000, kind: 'banner', ev: REC.cur[REC.cur.length - 1] || '', cls: lineCls(), text, rank: game.rank }),
  news: (text) => REC.lines.push({ t: performance.now() / 1000, kind: 'news', ev: REC.cur[REC.cur.length - 1] || '', cls: lineCls(), text, rank: game.rank }) };
`;
// the files of the game that this tool loads next to sim/ (core/notify.js and data/notify.js exist from this group on)
function extra() {
  const out = [];
  for (const f of ['data/notify.js', 'core/notify.js']) if (fs.existsSync(path.join(root, f))) out.push(f);
  return out;
}

function context(opts) {
  const o = opts || {};
  const ctx = load({ minimal: !!o.minimal });
  ctx.run(STUBS);
  for (const f of extra()) require('vm').runInContext(read(f), ctx, { filename: f });
  if (o.legacy) ctx.run('if (typeof Notify !== "undefined") Notify.enabled = false;');
  for (const f of ['ui/news.js', 'ui/sounds.js']) require('vm').runInContext(read(f), ctx, { filename: f });
  ctx.run('if (typeof Notify !== "undefined") Notify.sink = Hud;');
  return ctx;
}

// ═════════════════════════════ the measurement ═════════════════════════════
// code run in the game's context before the game starts (tools/bot.js `init`)
function measureInit(speed) {
  return STUBS + `
${extra().map((f) => read(f)).join('\n')}
${LEGACY ? 'if (typeof Notify !== "undefined") Notify.enabled = false;' : ''}
${read('ui/news.js')}
${read('ui/sounds.js')}
if (typeof Notify !== "undefined") Notify.sink = Hud;
(() => {
  const emit = GameEvents.emit;
  let last = null;
  GameEvents.emit = (type, data) => {
    const now = performance.now() / 1000;
    if (game) {
      if (last !== null && now > last) { const r = REC.ranks[game.rank] || (REC.ranks[game.rank] = { sec: 0, days: 0 }); r.sec += now - last; }
      last = now;
      REC.events.push({ t: now, type, rank: game.rank });
      if (type === 'dawn') { const r = REC.ranks[game.rank] || (REC.ranks[game.rank] = { sec: 0, days: 0 }); r.days++; }
    }
    // the tray's line (ui/tray.js): the duty officer's late job (a missed task fades out of its own card: no new line)
    if (game && type === 'taskDone' && data && data.by === 'duty') {
      const show = typeof Notify === 'undefined' || Notify.trayLine();
      if (show) REC.lines.push({ t: now, kind: 'tray', ev: type, cls: 'routine', text: 'trayDuty', rank: game.rank });
    }
    REC.cur.push(type);
    try { return emit(type, data); } finally { REC.cur.pop(); }
  };
  ${speed > 1 ? `
  // a player at ${speed}×: the clock goes back up when the tray is empty (a task slows it down to 1×)
  const hands = Bot.hands;
  Bot.hands = function () { hands.call(this); if (game.day && game.phase === 'day' && !game.day.tasks.length && run.speed < ${speed === 4 ? 4 : 3}) Month.setSpeed(${speed === 4 ? 4 : 3}); };
  ` : ''}
})();
`;
}

function measure(o) {
  const res = play({ country: o.country, site: o.site, difficulty: 'medium', profile: 'sensible', seed: o.seed, months: 240, limit: 300, until: o.until, json: true,
    init: measureInit(o.speed),
    onEnd: (ctx, r) => { r.rec = JSON.parse(ctx.run('JSON.stringify(REC)')); } });
  const rec = res.rec, ranks = {};
  for (const r of Object.keys(rec.ranks)) if (rec.ranks[r]) ranks[r] = { min: rec.ranks[r].sec / 60, days: rec.ranks[r].days };
  const per = (list, rank, keyOf) => {
    const out = {};
    for (const x of list) if (x.rank === rank) { const k = keyOf(x); out[k] = (out[k] || 0) + 1; }
    return out;
  };
  const table = {};
  for (const r of Object.keys(ranks)) {
    const min = Math.max(1e-9, ranks[r].min);
    const sounds = per(rec.sounds, +r, (x) => x.name), lines = per(rec.lines, +r, (x) => x.kind + ':' + x.ev), events = per(rec.events, +r, (x) => x.type);
    const world = (x) => x.rank === +r && x.cls !== 'quiet';
    const gaps = soundGaps(rec.sounds.filter(world));
    const total = (m) => Object.values(m).reduce((s, n) => s + n, 0);
    table[r] = { minutes: +min.toFixed(1), days: ranks[r].days, sounds, lines, events, perMin: { sounds: total(sounds) / min, lines: total(lines) / min, events: total(events) / min,
        worldSounds: rec.sounds.filter(world).length / min, worldLines: rec.lines.filter(world).length / min },
      identicalGap: gaps.identical, identicalAll: soundGaps(rec.sounds.filter((x) => x.rank === +r)).identical, anyGap: gaps.any, busiest60: busiest(rec.sounds.filter(world).concat(rec.lines.filter(world)), 60),
      busiest60All: busiest(rec.sounds.filter((x) => x.rank === +r).concat(rec.lines.filter((x) => x.rank === +r)), 60) };
  }
  return { end: res.end, ranks: res.ranks, table, real: res.real };
}
function soundGaps(list) {
  const last = {}, identical = [], any = [];
  let prev = null;
  for (const s of list) {
    if (last[s.name] !== undefined) identical.push(s.t - last[s.name]);
    last[s.name] = s.t;
    if (prev !== null) any.push(s.t - prev);
    prev = s.t;
  }
  const q = (a, p) => (a.length ? a.slice().sort((x, y) => x - y)[Math.floor(p * (a.length - 1))] : null);
  return { identical: { n: identical.length, min: q(identical, 0), median: q(identical, 0.5), under10: identical.filter((g) => g < 10).length },
    any: { n: any.length, min: q(any, 0), median: q(any, 0.5) } };
}
// the most things in any window of `w` seconds
function busiest(list, w) {
  const t = list.map((x) => x.t).sort((a, b) => a - b);
  let best = 0;
  for (let i = 0, j = 0; i < t.length; i++) { while (t[i] - t[j] > w) j++; best = Math.max(best, i - j + 1); }
  return best;
}
function printMeasure(r, label) {
  console.log('=== ' + label + ' · ' + r.end + ', ' + (r.real / 60).toFixed(0) + ' real min');
  const top = (m, n) => Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => k + ' ' + v).join(', ');
  for (const rk of Object.keys(r.table)) {
    const t = r.table[rk], f = (x) => x.toFixed(2);
    console.log('rank ' + rk + ': ' + t.minutes + ' real min, ' + t.days + ' days · events/min ' + f(t.perMin.events) + ' · sounds/min ' + f(t.perMin.sounds) + ' (world ' + f(t.perMin.worldSounds) + ') · lines/min ' + f(t.perMin.lines) + ' (world ' + f(t.perMin.worldLines) + ')' +
      ' · most sounds+lines in 60 s: ' + t.busiest60All + ' (world ' + t.busiest60 + ')');
    console.log('   sounds: ' + (top(t.sounds, 12) || '-'));
    console.log('   lines:  ' + (top(t.lines, 12) || '-'));
    const g = t.identicalGap.identical || t.identicalGap, a = t.anyGap;
    console.log('   gap between identical world sounds: min ' + (g.min === null ? '-' : g.min.toFixed(1)) + ' s, median ' + (g.median === null ? '-' : g.median.toFixed(1)) + ' s, ' + g.under10 + ' of ' + g.n + ' under 10 s (all sounds incl. the player\'s own: ' + t.identicalAll.under10 + ' of ' + t.identicalAll.n + '); between any two sounds: median ' + (a.median === null ? '-' : a.median.toFixed(1)) + ' s');
  }
}

// ═════════════════════════════ the unit checks ═════════════════════════════
let fails = 0, passes = 0;
function check(name, ok, info) {
  if (ok) passes++; else { fails++; console.log('FAIL ' + name + (info !== undefined ? '  ' + JSON.stringify(info) : '')); }
}

function unit() {
  if (!fs.existsSync(path.join(root, 'core/notify.js'))) { console.log('no core/notify.js yet'); fails++; return; }
  const ctx = context({});
  const R = (code) => ctx.run(code);
  // ── the throttle ──
  R('var T = 0; Notify.clock = () => T;');
  const win = R('NOTIFY_ROUTINE_GAP_S');
  check('the routine window is 10–15 s', win >= 10 && win <= 15, win);
  const snd = (ev, key) => R("Notify.sound('" + ev + "', '" + key + "')");
  const txt = (ev, key) => R("Notify.text('" + ev + "'" + (key ? ", '" + key + "'" : '') + ')');
  // a routine sound (a missed task's note) twice inside the window: once
  R('T = 100;');
  check('first routine sound plays', snd('taskExpired', 'missed') === true);
  R('T = 100 + NOTIFY_ROUTINE_GAP_S - 0.5;');
  check('the identical routine sound inside the window is held back', snd('taskExpired', 'missed') === false);
  R('T = 100 + NOTIFY_ROUTINE_GAP_S + 0.5;');
  check('… and plays after the window', snd('taskExpired', 'missed') === true);
  // two different routine sounds close together: not at once
  R('T = 500;');
  const a = snd('airlineJoined', 'done'), b = snd('taskExpired', 'missed');
  check('a routine sound right after another routine sound is held back', a === true && b === false, [a, b]);
  R('T = 500 + NOTIFY_ANY_GAP_S + 0.1;');
  check('… but plays once the gap between any two has passed', snd('taskExpired', 'missed') === true);
  // a decision (a task, an offer): its own, shorter window, not held by the routine ones
  R('T = 700;');
  snd('airlineJoined', 'done');
  R('T = 700.5;');
  check('a decision sound is not held by a routine one just before it', snd('taskNew', 'task') === true);
  R('T = 700.5 + NOTIFY_ROUTINE_GAP_S - 0.5;');
  check('the identical decision sound inside its window is held back', snd('taskNew', 'task') === false);
  R('T = 700.5 + NOTIFY_ROUTINE_GAP_S + 0.1;');
  check('… and plays after it', snd('taskNew', 'task') === true);
  // critical ones pass, the identical critical one has a short guard only
  R('T = 800;');
  check('a critical sound plays', snd('bankrupt', 'down') === true);
  R('T = 800.2;');
  check('a critical sound is not held by the routine window', snd('airprox', 'siren') === true);
  R('T = 800.2 + NOTIFY_CRITICAL_GAP_S - 0.1;');
  check('the identical critical sound again within its guard is held back', snd('airprox', 'siren') === false);
  R('T = 800.2 + NOTIFY_CRITICAL_GAP_S + 0.1;');
  check('… and plays after it', snd('airprox', 'siren') === true);
  R('T = 900;');
  snd('taskExpired', 'missed');
  R('T = 900.3;');
  check('a critical sound right after a routine one plays', snd('birdStrike', 'siren') === true);
  R('T = 950;');
  snd('systemDown', 'down');
  R('T = 951;');
  check('a routine sound right after a critical one waits (no talking over the alarm)', snd('taskExpired', 'missed') === false);
  check('a class given by the caller wins (a medical landing\'s siren is critical)', R("Notify.sound('event', 'siren2', 'critical')") === true);
  // the player's own actions are never held back
  check('a player-action sound is never held back', snd('placed', 'build') === true && snd('placed', 'build') === true);
  check('a bulk action (a drill) sounds every time, its line is merged', snd('drill', 'upgrade') === true && snd('drill', 'upgrade') === true);
  // ── the lines ──
  R('T = 1000;');
  check('a first routine line shows, count 1', txt('weather') === 1);
  R('T = 1001;');
  check('the same routine line inside the window is merged (0 = not shown)', txt('weather') === 0);
  R('T = 1003;');
  txt('weather');
  R('T = 1000 + NOTIFY_ROUTINE_GAP_S + 1;');
  check('after the window the line shows and counts the merged ones', txt('weather') === 3);
  R('T = 2000;');
  txt('weather', 'weather:fog');
  R('T = 2000 + NOTIFY_TEXT_ANY_GAP_S + 0.1;');
  check('another kind of routine line shows once the gap between any two has passed', txt('dawn') === 1);
  R('T = 2000 + NOTIFY_TEXT_ANY_GAP_S + 1;');
  check('… and two routine lines at once do not', txt('airlineLeft') === 0);
  R('T = 2100;');
  check('critical lines always show', txt('airprox') === 1 && txt('airprox') === 1);
  check('a decision line is not held by the routine ones', (txt('weather', 'w2'), txt('offer')) === 1);
  R('T = 2200;');
  check('the player\'s own bulk actions are merged on the line (levelSet)', txt('levelSet') === 1 && txt('levelSet') === 0);
  // the lines reach the sink with the count
  R("var SEEN = []; Notify.sink = { banner: (s) => SEEN.push(s), news: (s) => SEEN.push(s) }; T = 3000;");
  R("Notify.news('A', 'flightCancelled'); T = 3002; Notify.news('B', 'flightCancelled'); T = 3004; Notify.news('C', 'flightCancelled'); T = 3000 + NOTIFY_ROUTINE_GAP_S + 1; Notify.news('D', 'flightCancelled');");
  const seen = JSON.parse(R('JSON.stringify(SEEN)'));
  check('merged repeats come as "+N more" on the next line (A, then D +2 more)', seen.length === 2 && seen[0] === 'A' && /D/.test(seen[1]) && /2/.test(seen[1]), seen);
  R('Notify.enabled = false; T = 4000;');
  check('with the throttle off (legacy) everything passes', snd('taskExpired', 'missed') === true && snd('taskExpired', 'missed') === true && txt('weather') === 1 && txt('weather') === 1);
  R('Notify.enabled = true; Notify.reset();');
  // ── the table ──
  const classes = JSON.parse(R('JSON.stringify(NOTIFY_CLASS)'));
  check('classes are critical, decision, routine or quiet (or a pair)', Object.values(classes).every((c) => [].concat(c).every((x) => ['critical', 'decision', 'routine', 'quiet'].includes(x))));
  // every event emitted in sim/ is classified
  const emitted = new Set();
  for (const f of fs.readdirSync(path.join(root, 'sim'))) {
    const src = read('sim/' + f);
    for (const m of src.matchAll(/GameEvents\.emit\('([A-Za-z]+)'/g)) emitted.add(m[1]);
  }
  const missing = [...emitted].filter((e) => !classes[e]);
  check('every GameEvents.emit of sim/ is classified in data/notify.js', missing.length === 0, missing);
  // the sounds the screen files play: every sound of ui/sounds.js is declared with an event's class
  const soundsSrc = read('ui/sounds.js');
  const bad = [];
  for (const m of soundsSrc.matchAll(/GameEvents\.on\('([A-Za-z]+)'/g)) if (!classes[m[1]]) bad.push(m[1]);
  check('every event ui/sounds.js listens to is classified', bad.length === 0, bad);
  // (round 7 · A2) every call of once(ev, name, fn[, gap[, cls]]) in ui/sounds.js has this form: a string event with a class,
  // a string sound name, then the function (the old once(name, fn, gap) threw "fn is not a function" at every boarding chime)
  const onceKeys = new Set(), badOnce = [];
  for (const m of soundsSrc.matchAll(/\bonce\(\s*([^\n]*)/g)) {
    const line = m[1];
    if (/^ev,\s*name,/.test(line)) continue;   // the definition: const once = (ev, name, fn, …) =>
    const f = line.match(/^'([A-Za-z]+)',\s*'([A-Za-z]+)',\s*(\(|[A-Za-z][\w.]*\s*[,)]|e\.)/);
    if (!f) { badOnce.push(m[0].slice(0, 60)); continue; }
    onceKeys.add(f[1]);
    if (!classes[f[1]]) badOnce.push(f[1] + ' has no class');
  }
  check('every once( call of ui/sounds.js is once(\'event\', \'sound\', fn, …) with a classified event', badOnce.length === 0 && onceKeys.size > 20, badOnce);
  // (round 7 · A2) a class for an event nothing emits and nothing plays is stale (a sound-only key of once( is not, nor a line of ui/news.js
  // that no single sim event stands behind: round 7 · З's divertMass)
  const newsSrc = read('ui/news.js'), lineKeys = new Set([...newsSrc.matchAll(/'([A-Za-z]+)'/g)].map((m) => m[1]));
  const stale = Object.keys(classes).filter((e) => !emitted.has(e) && !onceKeys.has(e) && !lineKeys.has(e));
  check('no class for an event that is never emitted', stale.length === 0, stale);
  // ── round 7 · З (docs/game-ui.md rule 11): a mass event is one summary line; a line about a state already over is past or dropped ──
  R("newGame({ country: 'se', site: 'capital', seed: 1, difficulty: 'medium' }); game.phase = 'day';" +
    "Notify.reset(); Notify.sink = Hud; REC.lines.length = 0; T = 5000;");
  R("for (let i = 0; i < 36; i++) { game.clock = 18 * 60 + 5 + i; GameEvents.emit('flightDiverted', { f: { no: 'XQ ' + (600 + i) }, why: 'wind' }); }");
  let lines = JSON.parse(R('JSON.stringify(REC.lines.map((l) => l.text))'));
  check('З1 36 diversions in a row: one line about the first flight while it lasts, the rest counted', lines.length === 1 && /XQ 600 diverted: crosswind/.test(lines[0]) && R('News.burst.n') === 36, lines);
  R("game.clock = 18 * 60 + 41 + DIVERT_BURST_MIN + 1; GameEvents.emit('flightLanded', { f: {} });");
  lines = JSON.parse(R('JSON.stringify(REC.lines.map((l) => l.text))'));
  check('З1 … a quiet spell ends the run: one summary "💨 Crosswind 18:00–19:00: 36 flights diverted (≈ … lost)"', lines.length === 2 && /^💨 Crosswind 18:00–19:00: 36 flights diverted/.test(lines[1]) && !R('News.burst'), lines);
  check('З1 … a critical line (DIVERT_MASS or more): never held back by the throttle', R("Notify.classOf('divertMass', 'text')") === 'critical' && R('DIVERT_MASS') <= 36);
  R("REC.lines.length = 0; T = 6000; game.clock = 20 * 60; GameEvents.emit('flightDiverted', { f: { no: 'AB 1' }, why: 'stand' }); GameEvents.emit('night', {});");
  lines = JSON.parse(R('JSON.stringify(REC.lines.map((l) => l.text))'));
  check('З1 one diversion alone: its own line and no summary (the night ends the run)', lines.length === 1 && /AB 1 diverted/.test(lines[0]), lines);
  // a failure line that waits in the HUD's queue: when it shows and the system is up again it is in the past tense, and dropped after its day
  R("var Q = []; Notify.sink = { banner: (s) => Q.push({ s }), news: (s, still) => Q.push({ s, still }) }; Notify.reset(); game.phase = 'day'; game.clock = 5 * 60 + 34;" +
    "if (!game.day.down) game.day.down = {}; game.day.down.checkin = { until: 7 * 60 + 4, why: 'breakdown' }; Systems.level = ((lv) => (d) => (d === 'checkin' ? 2 : lv(d)))(Systems.level);" +
    "Systems.failure = ((f) => (d) => (d === 'checkin' ? { why: 'breakdown', tray: 0.24, tasks: 3, remedies: [], left: 90, until: 7 * 60 + 4, linked: [] } : f(d)))(Systems.failure);" +
    "GameEvents.emit('systemDown', { dom: 'checkin', why: 'breakdown', until: 7 * 60 + 4, linked: [], short: 0 });");
  const q0 = R('Q.length') === 1 && R('typeof Q[0].still') === 'function';
  check('З2 a system down: its line carries still() for the HUD\'s queue', q0, R('JSON.stringify(Q.map((x) => x.s))'));
  if (q0) {
    check('З2 … asked while it is down: the same line', R('Q[0].still()') === R('Q[0].s'));
    R('game.clock = 9 * 60;');
    const past = R('Q[0].still()');
    check('З2 … asked when it is up again: "… was down 05:34–07:04"', /was down 05:34–07:04/.test(past), past);
    R('game.month += 1;');
    check('З2 … asked on another day: dropped', R('Q[0].still()') === '');
  }
  // the pace chip has no ⏸ (the speed's ⏸ beside it is the pause)
  check('З3 the pace chip never shows ⏸ (PACE_ICON)', !Object.values(JSON.parse(R('JSON.stringify(PACE_ICON)'))).includes('⏸'));
  // the curfew is not in the alert badge: a chip of its own (ui/hud.js), neutral, red only in the closed hours, a tap shows the noise map (game.js)
  const hud = read('ui/hud.js'), gameJs = read('game.js');
  const alertsFn = (hud.match(/function alerts\(\) \{[\s\S]*?\n  \}\n/) || [''])[0];
  check('З4 the curfew is not among the alerts, it has its own chip that turns red only in the closed hours', !/curfew/i.test(alertsFn) && /function curfew\(\)/.test(hud) && /classList\.toggle\('closed', closed\)/.test(hud));
  check('З4 … and its tap opens the noise map, not Services', /curfewChip'\)\.addEventListener\('click', \(\) => \{ if \(MapModes\.mode !== 'noise'\) MapModes\.set\('noise'\)/.test(gameJs));
  // the phone's asks under an open card: folded to their chip at the bottom left, the chip closes the card (the pictures and the overlap measure: tools/shots-overlap.js)
  const asksJs = read('ui/asks.js'), css = read('styles.css');
  // (final pass) a map mode with its labels folds them too, and the chip's tap ends the mode
  check('З5 a phone with a card open (or a map mode, or an offer on a low screen: round 9 · 48): the ask plates fold to their chip (AskLine cover, body.asksCover), its tap closes the card (or ends the mode)',
    /const c = small\(\) && !!\(Cards\.building \|\| Cards\.flight \|\| MapModes\.mode \|\| \(window\.innerHeight <= 520 && game\.offer && !offerPeek\)\)/.test(asksJs) && /else offerPeek = true/.test(asksJs) && /shown = folded \|\| cover \? \[\]/.test(asksJs) && /if \(cover\) \{ if \(Cards\.building \|\| Cards\.flight\) \{ Cards\.close\(\)/.test(asksJs) && /MapModes\.set\(MapModes\.mode\)/.test(asksJs) &&
    /body\.asksCover #notices \{[^}]*left:/.test(css) && /body\.asksCover #offerNotice, body\.asksCover #peopleNotice/.test(css));
  check('З5 … and beside the build bar\'s folded chip, never over it (body.barFolded)', /classList\.toggle\('barFolded', shown && !open\)/.test(read('ui/buildbar.js')) && /body\.barFolded #notices \{ max-width: calc\(50vw - 78px/.test(css));
  // ── the failure's sound (owner's remark: "too intrusive") ──
  const audio = read('core/audio.js');
  const tb = audio.match(/Sfx\.sysDown = .*\n/);
  check('a gentle failure sound (Sfx.sysDown) exists', !!tb);
  if (tb) {
    // the sound's length and loudest tone volume (the recipe is read as text: tone(f0, f1, dur, type, vol, delay))
    let longest = 0, loud = 0;
    for (const m of tb[0].matchAll(/tone\(([^,]+),\s*([^,]+),\s*([0-9.]+),\s*'(\w+)',\s*([0-9.]+)(?:,\s*([^)]+))?\)/g)) {
      const delay = m[6] ? eval(m[6].replace(/\bi\b/g, '0')) : 0;
      longest = Math.max(longest, +m[3] + (isFinite(delay) ? delay : 0)); loud = Math.max(loud, +m[5]);
    }
    check('the failure sound is short (at most ' + R('SYSDOWN_MAX_S') + ' s)', longest <= R('SYSDOWN_MAX_S'), longest);
    check('the failure sound is soft (tone volume at most 0.04)', loud <= 0.04, loud);
  }
  check('ui/sounds.js no longer plays the trombone for a system failure', !/systemDown[^\n]*trombone/.test(read('ui/sounds.js')));
}

if (require.main === module) {
  unit();
  if (MEASURE) {
    const o = { country: opt('--country', 'se'), site: opt('--site', 'capital'), seed: +opt('--seed', 1), until: +opt('--until', 5), speed: +opt('--speed', 1) };
    const r = measure(o);
    if (JSON_OUT) console.log(JSON.stringify(r)); else printMeasure(r, (LEGACY ? 'legacy' : 'throttled') + ' · ' + o.country + '.' + o.site + ' seed ' + o.seed + ' · ' + o.speed + '×');
  }
  console.log(passes + ' passed, ' + fails + ' failed');
  process.exit(fails ? 1 : 0);
}
