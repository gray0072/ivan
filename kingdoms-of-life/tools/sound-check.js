'use strict';

// Kingdoms of Life — tools/sound-check.js: checks the sound (core/audio.js, ui/sounds.js, spec/tech.md › Sound) in
// headless Chrome, where nothing can be heard: it reads AudioEngine.played (the effects asked for, live or silent)
// and the live context's connections. On the phone (873 × 393): no AudioContext before a gesture; a real tap on New
// game makes it run and plays a tap; only the master gain goes into the speakers; every effect rendered offline makes
// a sound, soft and unclipped; a scripted session plays the expected effects — steps and a blueprint found on a walk,
// a source captured, a wrong piece, a right one and the chord of a molecule assembled, a building, a hire, the end of a
// day and of a week, a warning toast, a level, a battle (drums, moves, hits, a victory or a defeat) and the
// catastrophe; Sound Off by a real tap in the menu (the master 0, the context suspended, the effects silent) and On
// again; a hidden page suspends the context; a reload with Sound Off stored is silent from the first frame. Then the
// switch's screens: the start screen and the menu at 873 × 393 and 740 × 360, English and Russian
// (sound-start-*, sound-menu-*). It fails (exit 1) on a missing effect or a page error. A steps file for tools/cdp.js:
//
//   node --experimental-websocket tools/cdp.js kingdoms-of-life/tools/sound-check.js <out-dir> --limit 150

const RECORDER = `(() => {
  window.__errors = [];
  window.addEventListener('error', (e) => window.__errors.push('error: ' + e.message));
  window.addEventListener('unhandledrejection', (e) => window.__errors.push('rejection: ' + (e.reason && e.reason.message || e.reason)));
  const ce = console.error.bind(console);
  console.error = (...a) => { window.__errors.push('console.error: ' + a.map(String).join(' ')); ce(...a); };
  window.__intoDest = [];
  const orig = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (dst, ...rest) {
    if (dst && this.context && dst === this.context.destination && typeof AudioContext !== 'undefined' && this.context instanceof AudioContext) window.__intoDest.push(this);
    return orig.call(this, dst, ...rest);
  };
})();`;

module.exports = async ({ page, phone, ev: ev0, shot, tap, sleep, log, send }) => {
  let fails = 0;
  const ev = async (js) => { const r = await ev0(js); if (typeof r === 'string' && r.startsWith('EXC')) { fails++; log('FAIL ' + r + ' in: ' + js.slice(0, 90)); } return r; };
  const check = (ok, what) => { if (!ok) { fails++; log('FAIL ' + what); } else log('ok   ' + what); };
  const center = async (sel) => ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; const r = e.getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2), h: Math.round(r.height), w: Math.round(r.width) }; })()`);
  const tapOn = async (sel) => { const p = await center(sel); if (!p) { fails++; log('FAIL no ' + sel); return; } await tap(p.x, p.y); await sleep(150); };
  // the effects played since the last call (live or silent)
  const since = async () => ev(`(() => { const p = AudioEngine.played.slice(window.__seen || 0); window.__seen = AudioEngine.played.length; return p; })()`);
  const expect = async (what, ids, live = true) => {
    const p = await since();
    const got = p.map((x) => x.id);
    const miss = ids.filter((id) => !got.includes(id));
    const wrongLive = p.filter((x) => x.live !== live).map((x) => x.id);
    check(!miss.length && !wrongLive.length, what + ': ' + [...new Set(got)].join(' ') + (miss.length ? ' — MISSING ' + miss.join(' ') : '') + (wrongLive.length ? ' — ' + (live ? 'silent' : 'LIVE') + ': ' + wrongLive.join(' ') : ''));
  };
  const clean = `Object.keys(localStorage).filter((k) => k.startsWith('kingdomsOfLife.')).forEach((k) => localStorage.removeItem(k)); localStorage.setItem('kingdomsOfLife.lang', 'en');
    localStorage.setItem('kingdomsOfLife.settings.v1', JSON.stringify({ hints: false, mentor: 'ada' })); true`;

  await send('Page.addScriptToEvaluateOnNewDocument', { source: RECORDER });
  await phone(873, 393);
  await page('kingdoms-of-life', 1200);
  await ev(clean);
  await page('kingdoms-of-life', 1500);

  // ── before a gesture: no context, nothing live ──
  check(await ev(`AudioEngine.state()`) === 'none', 'no AudioContext before the first gesture');
  check(await ev(`AudioEngine.sound()`) === true, 'Sound is on by default');
  const sw = await center('#soundPick [data-s="on"]');
  check(sw && sw.h >= 40 && sw.w >= 40, 'the start screen switch is a 40 px target (' + (sw && sw.w + '×' + sw.h) + ')');

  // ── a real tap on New game: the context runs, a tap is played ──
  await since();
  await tapOn('#newBtn');
  const running = async () => { for (let i = 0; i < 20; i++) { if (await ev0(`AudioEngine.state()`) === 'running') return true; await sleep(100); } return false; };
  check(await running(), 'the context runs after the tap: ' + await ev(`AudioEngine.state()`));
  await expect('a tap on New game', ['tap']);
  const dest = await ev(`(() => { const N = AudioEngine.nodes(); return { n: new Set(__intoDest).size, master: __intoDest.every((x) => x === N.master), gain: N.master.gain.value }; })()`);
  check(dest.n === 1 && dest.master, 'only the master gain goes into the speakers (' + JSON.stringify(dest) + ')');

  // ── every effect rendered offline: a sound, soft, unclipped ──
  const ids = await ev(`AudioEngine.ids()`);
  for (const id of ids) {
    const r = await ev(`AudioEngine.render('${id}')`);
    check(r && r.peak > 0.01 && r.peak < 0.9 && r.rms > 0.0003, 'render ' + id.padEnd(11) + ' peak ' + (r && r.peak) + ' rms ' + (r && r.rms) + ' ' + (r && r.seconds) + ' s');
  }

  // ── a scripted session: the expected effects fire ──
  await ev(`UI.closeAll(); true`); await since();
  // (session 13h: the blueprint is where this game's map put it — since 10e each game reshuffles the map — and the
  // Leader starts two steps from it)
  await ev(`(() => { const o = objectById('bpGlycine'), l = selLeader();
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      const x = o.x + dx, y = o.y + dy;
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== 2 || !inMap(x, y) || !passable(x, y) || objectAt(x, y) || colonyAt(x, y) || zoneAt(x, y)) continue;
      l.x = x; l.y = y; l.mp = leaderMaxMp(l); reveal(l.x, l.y, 3);
      const p = findPath(l, o.x, o.y);
      if (p && p.steps.length >= 2 && !p.steps[0].day) break;
    }
    Render.reset(); window.__bp = [o.x, o.y]; return [o.x, o.y, l.x, l.y]; })()`);
  await since();
  await ev(`Play.goTo(__bp[0], __bp[1]); Play.goTo(__bp[0], __bp[1]); true`); await sleep(1800);
  await expect('a walk to the glycine blueprint', ['step', 'blueprint']);
  await ev(`UI.closeAll(); (() => { const o = G.objects.find((x) => x.t === 'source' && !x.owner && !guardOf(x)) || objectById('srcUp'); const l = selLeader();
    const f = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [o.x + dx, o.y + dy]).find(([x, y]) => passable(x, y) && !objectAt(x, y) && !colonyAt(x, y));
    l.x = f[0]; l.y = f[1]; l.mp = leaderMaxMp(l); reveal(l.x, l.y, 3); Render.reset(); window.__src = [o.x, o.y]; return o.id; })()`);
  await since();
  await ev(`Play.goTo(__src[0], __src[1]); Play.goTo(__src[0], __src[1]); true`); await sleep(900);
  await expect('a source captured', ['capture']);
  // the assembly: a wrong piece, the right one, the chord
  await ev(`UI.closeAll(); Cheats.resources(); HUD.update(); UI.open('blueprint', { mol: 'glycine' }); true`); await sleep(300); await since();
  await ev(`(() => { const sol = asmSolve('glycine'); Assembly.set('glycine', sol.map((p, i) => (i === 0 ? null : p))); UI.refresh();
    const wrong = ['C', 'H', 'O', 'N'].find((a) => a !== sol[0] && !placeCheck('glycine', 0, a, 'basic').ok); Assembly.put(0, wrong); return wrong; })()`);
  await sleep(300);
  await expect('a wrong piece', ['wrong']);
  await ev(`Assembly.put(0, asmSolve('glycine')[0]); true`); await sleep(300);
  await expect('the right piece and the molecule assembled', ['place', 'assemble']);
  // the colony: a building, a hire
  await ev(`UI.closeAll(); G.bp.known.push('glucose', 'nucleotide'); Cheats.assembleKnown(); true`); await sleep(200); await since();
  await ev(`(() => { const r = build(capital(), 'garden'); return r.ok || r.why; })()`); await sleep(200);
  await expect('a building built', ['build']);
  await ev(`(() => { Cheats.buildAll(); Cheats.resources(); const c = capital(); c.avail[1] = 20; const r = hire(c, 1, 5); return r.ok || r.why; })()`); await sleep(200);
  await expect('creatures hired', ['hire']);
  // the end of a day and of a week, a warning, a level
  await ev(`UI.closeAll(); true`); await sleep(200); await since();
  await ev(`Play.endDay(); true`); await sleep(400);
  await expect('the end of a day', ['day']);
  await ev(`UI.closeAll(); G.day = Math.ceil(G.day / DAYS_PER_WEEK) * DAYS_PER_WEEK; Play.endDay(); true`); await sleep(400);
  await expect('a new week', ['week']);
  await ev(`UI.closeAll(); UI.toast('Test warning', 'warn'); true`); await sleep(200);
  await expect('a warning toast', ['warn']);
  await ev(`Cheats.levelUp(); true`); await sleep(200);
  await expect('a level up', ['levelUp']);
  // a battle: next to the Limestone guard, the auto battle
  await ev(`UI.closeAll(); (() => { const n = G.neutrals.find((x) => x.id === 'gLime') || G.neutrals.find((x) => !x.hunter); const l = selLeader();
    l.army.push(makeStack(l.army[0].u, 40, l.army[0].v)); l.x = n.x - 1; l.y = n.y; reveal(l.x, l.y, 3); Render.reset(); BattleUI.begin(n); return n.id; })()`);
  await sleep(800);
  await expect('a battle starts', ['battle']);
  // an instinct, when the player's stack acts first and one can be used
  const ins = await ev(`(() => { const B = G.battle; G.stock.sugar += 20;
    for (let i = 0; i < 12 && !B.over && stackById(B, B.active).side !== 'p'; i++) bAuto(B);
    const id = instinctsOf(B).map((x) => x.id).find((i) => canInstinct(B, i).ok); if (!id) return instinctsOf(B).map((x) => x.id + ': ' + canInstinct(B, x.id).why).join('; ');
    const t = instinctTargets(B, id)[0]; const r = act({ t: 'instinct', id, target: t }); BattleUI.refresh(); return r.ok ? id : r.why; })()`);
  await sleep(900);
  if (ins && !/ /.test(ins)) await expect('an instinct (' + ins + ')', ['instinct']); else log('skip an instinct: ' + ins);
  await ev(`document.querySelector('#battle [data-act=auto]').click(); true`);
  for (let i = 0; i < 40 && await ev(`UI.name`) !== 'battleResult'; i++) await sleep(500);
  await sleep(300);
  const res = await ev(`(() => { const r = G.lastBattle; return r && (r.won ? 'victory' : r.retreat ? 'flee' : 'defeat'); })()`);
  await expect('the auto battle and its result (' + res + ')', ['bMove', 'bHit', res]);
  await ev(`UI.closeAll(); true`); await sleep(300); await since();
  // the catastrophe and the result
  await ev(`Cheats.catastrophe(); Play.showEnd(); ResultsUI.skipCat(); true`); await sleep(500);
  await expect('the catastrophe', ['catastrophe']);
  await ev(`UI.open('result'); true`); await sleep(300);
  const passed = await ev(`G.result && G.result.passed`);
  await expect('the chapter result', [passed ? 'victory' : 'defeat']);

  // ── Sound Off by a real tap in the menu ──
  await ev(`Play.newGame('sea', 'medium'); UI.open('menu'); true`); await sleep(400); await since();
  await tapOn('#win [data-act="sound"][data-v="off"]');
  await sleep(300);
  const off = await ev(`({ stored: localStorage.getItem('kingdomsOfLife.sound'), gain: AudioEngine.nodes().master.gain.value, state: AudioEngine.state(), pressed: document.querySelector('#win [data-act="sound"][data-v="off"]').getAttribute('aria-pressed') })`);
  check(off.stored === 'off' && off.gain === 0 && off.state === 'suspended' && off.pressed === 'true', 'Sound Off: ' + JSON.stringify(off));
  await since();
  await ev(`UI.closeAll(); Play.endDay(); UI.toast('Test warning 2', 'warn'); Cheats.levelUp(); true`); await sleep(400);
  await expect('with Sound Off the effects are silent', ['day', 'warn', 'levelUp'], false);
  await ev(`UI.open('menu'); true`); await sleep(300);
  await tapOn('#win [data-act="sound"][data-v="on"]');
  await sleep(400);
  const on2 = await ev(`({ stored: localStorage.getItem('kingdomsOfLife.sound'), gain: AudioEngine.nodes().master.gain.value, state: AudioEngine.state() })`);
  check(on2.stored === 'on' && on2.gain === 1 && on2.state === 'running', 'Sound On again: ' + JSON.stringify(on2));
  await expect('the tap on On is heard', ['tap']);

  // ── a hidden page: the context suspended, then back ──
  await ev(`Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); true`); await sleep(300);
  check(await ev(`AudioEngine.state()`) === 'suspended', 'a hidden page suspends the context');
  await ev(`Object.defineProperty(document, 'hidden', { value: false, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); true`);
  check(await running(), 'a shown page resumes it: ' + await ev(`AudioEngine.state()`));

  // ── a reload with Sound Off stored: silent from the first frame ──
  await ev(`localStorage.setItem('kingdomsOfLife.sound', 'off'); true`);
  await page('kingdoms-of-life', 1500);
  check(await ev(`AudioEngine.sound()`) === false, 'Sound Off stored: off before any gesture');
  check(await ev(`document.querySelector('#soundPick [data-s="off"]').getAttribute('aria-pressed')`) === 'true', 'the start screen shows Off');
  await tapOn('#contBtn');
  await sleep(400);
  const st = await ev(`({ state: AudioEngine.state(), gain: AudioEngine.nodes().master ? AudioEngine.nodes().master.gain.value : null, live: AudioEngine.played.filter((p) => p.live).length })`);
  check(st.live === 0 && st.state === 'none', 'after a tap with Sound Off: no context, nothing live (' + JSON.stringify(st) + ')');
  await ev(`localStorage.setItem('kingdomsOfLife.sound', 'on'); true`);

  // ── the switch's screens ──
  for (const [w, h] of [[873, 393], [740, 360]]) {
    await phone(w, h);
    for (const lang of ['en', 'ru']) {
      await ev(`I18N.set('${lang}'); Play.toStart(); true`); await sleep(400);
      await shot(`sound-start-${lang}-${w}`);
      await ev(`Play.continueGame(); UI.open('menu'); true`); await sleep(400);
      await shot(`sound-menu-${lang}-${w}`);
      log('shot sound-start/menu-' + lang + '-' + w);
    }
  }
  await ev(`UI.closeAll(); I18N.set('en'); true`);

  const errs = await ev(`window.__errors`);
  check(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 5).join(' | ') : ''));
  log(fails ? 'sound-check: ' + fails + ' FAILED' : 'sound-check: all ok');
  if (fails) throw new Error(fails + ' failed');
};
