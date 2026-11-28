'use strict';

// Dev Life — tools/sound-check.js: checks the sound (core/audio.js, ui/sounds.js) in headless Chrome. It records
// every connect() of the page's live AudioContext, opens the game, checks that no AudioContext exists before a
// gesture, clicks (a desktop) or taps (a phone) and checks that the context runs; renders every effect offline (each
// POST code too: its length is the code's beeps) and checks each makes a sound, soft and unclipped; plays every
// effect live; lets the lo-fi loop run and renders bars of it offline (the night slower and calmer than the day, a
// chapter in another key, the same seed the same notes, another seed other notes); checks that the only node into
// the speakers is the master gain and that every node reaches it; switches Sound off (the master 0 at once, the
// effects and the loop rendered silent, the loop's scheduler stopped) and on, Music off and on; floods the Bus at
// ▶▶▶ (the throttle lets almost nothing through); hides the page (the context suspended) and shows it; and reloads
// with Sound off stored (silent from the first frame, on a phone with a tap). It fails (exit 1) on any of these or on
// a page error. A steps file for the repo's tools/cdp.js (one Chrome at a time: a second run waits for the lock):
//
//   node --experimental-websocket tools/cdp.js dev-life/tools/sound-check.js <out-dir> --limit 120
//
// It prints a line per effect (peak, rms, length) and per music render; about 40 s. Owner: session 5 · track D.

// the recorder, injected before the page's scripts: the live context's edges, the page's errors
const RECORDER = `(() => {
  const ids = new WeakMap(); let n = 0;
  const id = (x) => { if (!ids.has(x)) ids.set(x, ++n); return ids.get(x); };
  window.__nodeId = id;
  window.__edges = [];
  window.__errors = [];
  window.addEventListener('error', (e) => window.__errors.push('error: ' + e.message));
  window.addEventListener('unhandledrejection', (e) => window.__errors.push('rejection: ' + (e.reason && e.reason.message || e.reason)));
  const ce = console.error.bind(console);
  console.error = (...a) => { window.__errors.push('console.error: ' + a.map(String).join(' ')); ce(...a); };
  // an AudioParam's node: every node met is scanned for its params (a modulator connects into a param)
  const owner = new WeakMap();
  const scan = (nd) => { for (const k in nd) { let v = null; try { v = nd[k]; } catch (e) { /* not readable */ } if (v instanceof AudioParam) owner.set(v, nd); } };
  window.__paramEdges = [];
  window.__ownerOf = (p) => (owner.has(p) ? id(owner.get(p)) : 0);
  const orig = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (dst, ...rest) {
    if (typeof AudioContext !== 'undefined' && this.context instanceof AudioContext) {
      const node = dst instanceof AudioNode;
      scan(this);
      if (node) scan(dst);
      window.__edges.push({ from: id(this), kind: this.constructor.name, to: node ? id(dst) : 0, dest: dst === this.context.destination, param: !node });
      if (!node) window.__paramEdges.push([id(this), dst]);
    }
    return orig.call(this, dst, ...rest);
  };
})();`;

// in the page: the only node into the destination is the master, and every node that connects reaches the master
const GRAPH = `(() => {
  const N = AudioEngine.nodes();
  if (!N.ctx) return { ok: false, why: 'no context' };
  const m = __nodeId(N.master);
  const intoDest = [...new Set(__edges.filter((e) => e.dest).map((e) => e.from))];
  const out = {};
  for (const e of __edges) if (!e.param) (out[e.from] = out[e.from] || []).push(e.to);
  // a node into a param goes on through the param's node
  for (const [f, p] of __paramEdges) { const o = __ownerOf(p); if (o) (out[f] = out[f] || []).push(o); }
  const reaches = (x) => { const seen = new Set([x]); const q = [x]; while (q.length) { const y = q.shift(); if (y === m) return true; for (const z of out[y] || []) if (!seen.has(z)) { seen.add(z); q.push(z); } } return false; };
  const from = [...new Set(__edges.filter((e) => !e.dest).map((e) => e.from))];
  const stray = from.filter((x) => x !== m && !reaches(x));
  const kinds = {}; for (const e of __edges) kinds[e.kind] = (kinds[e.kind] || 0) + 1;
  return { ok: intoDest.length === 1 && intoDest[0] === m && stray.length === 0, intoDest, master: m, edges: __edges.length, nodes: from.length, stray: stray.length, kinds };
})()`;

module.exports = async ({ page, desktop, phone, ev, click, tap, sleep, log, send }) => {
  let failed = false;
  const check = (ok, what, info) => { log((ok ? 'ok    ' : 'FAIL  ') + what + (info !== undefined ? '  ' + (typeof info === 'string' ? info : JSON.stringify(info)) : '')); if (!ok) failed = true; };

  await send('Page.addScriptToEvaluateOnNewDocument', { source: RECORDER });
  await desktop(1280, 720);
  await page('dev-life', 3000);
  await ev(`I18N.set('en'); Store.set(KEYS.sound, 'on'); true`);

  // ---------- before a gesture: no context; the wiring ----------
  check(await ev(`typeof AudioEngine.play === 'function' && typeof Sounds.play === 'function'`) === true, 'AudioEngine and Sounds are there');
  check(await ev(`AudioEngine.state()`) === 'none', 'no AudioContext before a gesture');
  const wired = await ev(`Sounds.inited`);
  log((wired ? 'info  ' : 'info  NOT ') + 'wired by game.js: Sounds.init() ' + (wired ? 'ran at boot' : 'is called by this check'));
  await ev(`Sounds.init(); true`);

  // ---------- the first gesture ----------
  await click(4, 4);
  await sleep(400);
  check(await ev(`AudioEngine.state()`) === 'running', 'a click starts the AudioContext', await ev(`AudioEngine.state()`));
  check(await ev(`AudioEngine.nodes().master.gain.value`) === 1, 'Sound on: the master is 1');

  // ---------- every effect rendered offline: a sound, soft, not clipped ----------
  const ids = await ev(`AudioEngine.ids()`);
  for (const id of ids) {
    const opts = { typing: { n: 8 }, coinsIn: { n: 5 }, levelUp: { big: true }, door: {}, boot: { ok: true } }[id] || {};
    const r = await ev(`AudioEngine.render(${JSON.stringify(id)}, ${JSON.stringify(Object.assign({ sound: true }, opts))})`);
    check(r && r.peak > 0.003 && r.peak < 0.95, 'effect ' + id.padEnd(9), r);
  }
  // the POST codes: exactly the beeps the assembly names (s 0.13 + gap, l 0.55 + gap)
  const B = await ev(`SOUND_POST_BEEP_S`), codes = await ev(`SOUND_POST_CODES`);
  for (const k of Object.keys(codes)) {
    const r = await ev(`AudioEngine.render('post', { sound: true, code: ${JSON.stringify(k)} })`);
    const want = codes[k].split('').reduce((a, ch) => a + (ch === 'l' ? B.l : B.s) + B.gap, 0);
    check(r && r.peak > 0.003 && Math.abs(r.length - want) < 0.02, 'POST ' + k.padEnd(5) + ' "' + codes[k] + '"', r);
  }
  const silent = await ev(`AudioEngine.render('post', { sound: true, code: 'none' })`);
  check(silent && silent.peak === 0, 'POST without a light is silence', silent);
  const failBoot = await ev(`AudioEngine.render('boot', { sound: true, ok: false, code: 'VGA' })`);
  const okBoot = await ev(`AudioEngine.render('boot', { sound: true, ok: true })`);
  const after = await ev(`SOUND_POST_AFTER_FAN_S`);
  check(failBoot && failBoot.length >= after + B.l + 3 * B.s + 4 * B.gap - 0.01 && failBoot.rms > okBoot.rms, 'a failed boot (VGA): the fans, then one long and three short', { fail: failBoot, ok: okBoot });

  // ---------- every effect live ----------
  const played = await ev(`AudioEngine.ids().filter((id) => !AudioEngine.play(id, {}))`);
  check(Array.isArray(played) && played.length === 0, 'every effect plays live', played);

  // ---------- the loop ----------
  await sleep(2500);
  const ms = await ev(`AudioEngine.musicStats()`);
  check(ms && ms.running && ms.steps >= 8, 'the lo-fi loop runs after the gesture (Music on by default)', ms);
  const day = await ev(`AudioEngine.renderMusic(4, { hour: 14, chapter: 1, seed: 11 }, { sound: true })`);
  const night = await ev(`AudioEngine.renderMusic(4, { hour: 3, chapter: 1, seed: 11 }, { sound: true })`);
  const ch4 = await ev(`AudioEngine.renderMusic(4, { hour: 14, chapter: 4, seed: 11 }, { sound: true })`);
  const again = await ev(`AudioEngine.renderMusic(4, { hour: 14, chapter: 1, seed: 11 }, { sound: true })`);
  const other = await ev(`AudioEngine.renderMusic(4, { hour: 14, chapter: 1, seed: 12 }, { sound: true })`);
  for (const [n, r] of [['day', day], ['night', night], ['chapter 4', ch4], ['seed 12', other]]) {
    log('      music ' + n.padEnd(9) + ' ' + JSON.stringify({ peak: r.peak, rms: r.rms, bpm: r.bpm, key: r.key, mood: r.mood, counts: r.counts }));
  }
  check(day.peak > 0.01 && day.peak < 0.95 && day.counts.chord === 4 && day.counts.kick > 0 && day.counts.snare > 0 && day.counts.hat > 0, 'four bars of the day: chords, kick, snare, hats, not clipped');
  check(night.mood === 'night' && night.bpm < day.bpm && night.rms < day.rms, 'the night is slower and calmer', { night: [night.bpm, night.rms], day: [day.bpm, day.rms] });
  check(ch4.key !== day.key, 'another chapter, another key', [day.key, ch4.key]);
  check(JSON.stringify(again.notes) === JSON.stringify(day.notes) && again.peak === day.peak, 'the same seed plays the same');
  check(JSON.stringify(other.notes) !== JSON.stringify(day.notes) || JSON.stringify(other.counts) !== JSON.stringify(day.counts), 'another seed plays otherwise');

  // ---------- the graph: one master gain, nothing around it ----------
  const g1 = await ev(GRAPH);
  check(g1.ok, 'only the master reaches the speakers; every node reaches the master', g1);

  // ---------- Sound off: the master 0 at once, silence offline, the loop stopped ----------
  check(await ev(`PauseMenu.setSound(false); AudioEngine.nodes().master.gain.value`) === 0, 'Sound off: the master is 0 at once');
  check(await ev(`Store.get(KEYS.sound)`) === 'off', 'Sound off is stored (devLife.sound)');
  await ev(`AudioEngine.ids().forEach((id) => AudioEngine.play(id, {})); true`);
  const offFx = await ev(`Promise.all(AudioEngine.ids().map((id) => AudioEngine.render(id, {}))).then((l) => Math.max(...l.map((r) => r.peak)))`);
  check(offFx === 0, 'Sound off: every effect renders silent through the master', offFx);
  const offMusic = await ev(`AudioEngine.renderMusic(2, { hour: 14, chapter: 1, seed: 3 }, {})`);
  check(offMusic.peak === 0, 'Sound off: the loop renders silent', offMusic.peak);
  await sleep(300);
  check((await ev(`AudioEngine.musicStats()`)).running === false, 'Sound off: the loop\'s scheduler stops');
  check(await ev(`AudioEngine.nodes().master.gain.value`) === 0, 'Sound off: the master stays 0 after effects played');
  const g2 = await ev(GRAPH);
  check(g2.ok, 'Sound off: still nothing around the master', { edges: g2.edges, stray: g2.stray, intoDest: g2.intoDest });

  check(await ev(`PauseMenu.setSound(true); AudioEngine.nodes().master.gain.value`) === 1, 'Sound on again: the master is 1');
  await sleep(500);
  check((await ev(`AudioEngine.musicStats()`)).running === true, 'Sound on again: the loop goes on');

  // ---------- Music off and on ----------
  await ev(`PauseMenu.setMusic(false); true`);
  await sleep(700);
  const mOff = await ev(`({ g: AudioEngine.nodes().music.gain.value, run: AudioEngine.musicStats().running, master: AudioEngine.nodes().master.gain.value })`);
  check(mOff.g < 0.001 && !mOff.run && mOff.master === 1, 'Music off: its bus fades to 0, the scheduler stops, the effects stay', mOff);
  await ev(`PauseMenu.setMusic(true); true`);
  await sleep(700);
  const mOn = await ev(`({ g: AudioEngine.nodes().music.gain.value, run: AudioEngine.musicStats().running })`);
  check(mOn.g > 0.2 && mOn.run, 'Music on: back', mOn);

  // ---------- the throttle at ▶▶▶ ----------
  const flood = await ev(`(() => {
    const n = {}; const real = AudioEngine.play;
    AudioEngine.play = (id, o) => { n[id] = (n[id] || 0) + 1; return real(id, o); };
    Sounds.last = {}; Sounds.recent = [];
    Bus.emit('speed', { speed: 3 });
    for (let i = 0; i < 50; i++) {
      Bus.emit('cardOpen', { iid: i, id: 'x', pause: 'always' });
      Bus.emit('activity', { act: i % 2 ? 'study' : 'sleep', prev: null, until: 0, place: i % 3 ? 'home' : 'out', vignette: null });
      Bus.emit('payday', { lines: { salary: 30000 } });
      Bus.emit('purchase', { kind: 'desk', id: 'x', kr: 100 });
    }
    const fast = Object.assign({}, n);
    for (const k of Object.keys(n)) delete n[k];
    Bus.emit('speed', { speed: 1 });
    Sounds.last = {}; Sounds.recent = [];
    Bus.emit('cardOpen', { iid: 99, id: 'x', pause: 'always' });
    Bus.emit('activity', { act: 'study', prev: 'sleep', until: 0, place: 'home', vignette: null });
    const slow = Object.assign({}, n);
    AudioEngine.play = real;
    Bus.emit('speed', { speed: 0 });
    return { fast, slow };
  })()`);
  const total = Object.values(flood.fast).reduce((a, b) => a + b, 0);
  check(total <= 4 && !flood.fast.typing && !flood.fast.steps && !flood.fast.door, 'at ▶▶▶ 200 events give at most a few sounds, no keys or steps', flood.fast);
  check(flood.slow.ping === 1 && (flood.slow.typing === 1 || flood.slow.coffee === 1), 'at ▶ a card pings and the desk types', flood.slow);

  // ---------- the page hidden: suspended ----------
  await ev(`Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); true`);
  await sleep(400);
  const hid = await ev(`({ state: AudioEngine.state(), run: AudioEngine.musicStats().running })`);
  check(hid.state === 'suspended' && !hid.run, 'the page hidden: the context suspended, the loop stopped', hid);
  await ev(`delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); true`);
  await sleep(500);
  const shown = await ev(`({ state: AudioEngine.state(), run: AudioEngine.musicStats().running })`);
  check(shown.state === 'running' && shown.run, 'the page shown again: running, the loop goes on', shown);

  const errs1 = await ev(`window.__errors`);
  check(Array.isArray(errs1) && errs1.length === 0, 'no page errors (desktop)', errs1);

  // ---------- Sound off stored: silent from the first frame (a phone, a tap) ----------
  await ev(`Store.set(KEYS.sound, 'off'); true`);
  await phone(390, 844);
  await page('dev-life', 3000);
  await ev(`Sounds.init(); true`);
  check(await ev(`AudioEngine.sound()`) === false, 'reloaded with Sound off: read before any sound');
  await tap(4, 4);
  await sleep(400);
  const first = await ev(`({ state: AudioEngine.state(), master: AudioEngine.nodes().master && AudioEngine.nodes().master.gain.value, run: AudioEngine.musicStats().running })`);
  check(first.state === 'running' && first.master === 0 && !first.run, 'a tap starts the context with the master already 0, no loop', first);
  await ev(`AudioEngine.ids().forEach((id) => AudioEngine.play(id, {})); Bus.emit('cardOpen', { iid: 1, id: 'x', pause: 'always' }); true`);
  const g3 = await ev(GRAPH);
  check(g3.ok, 'Sound off from the start: only the master reaches the speakers', { edges: g3.edges, stray: g3.stray, intoDest: g3.intoDest });
  check(await ev(`AudioEngine.nodes().master.gain.value`) === 0, 'and it stays 0');
  await ev(`PauseMenu.setSound(true); true`);
  check(await ev(`AudioEngine.nodes().master.gain.value`) === 1, 'Sound on from the pause menu: the master 1 at once');
  await ev(`Store.set(KEYS.sound, 'on'); true`);
  const errs2 = await ev(`window.__errors`);
  check(Array.isArray(errs2) && errs2.length === 0, 'no page errors (phone)', errs2);

  if (failed) throw new Error('sound-check: something failed (see above)');
  log('sound-check: all ok');
};
