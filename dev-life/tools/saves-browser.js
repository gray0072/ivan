'use strict';

// Dev Life — tools/saves-browser.js: the saves' short browser check (spec/saves.md › Testing the saves), a steps file
// for tools/cdp.js: a clean start and a new life a few days in → a second page of the game opened in the same Chrome
// (another tab: the same file:// storage) shows "Dev Life is open in another tab" and cannot write → its Use here
// takes the life over (Welcome back, Continue on the same minute) → the first tab's heartbeat fails within
// LOCK_HEARTBEAT_MS, it stops, says so and writes nothing more → the second tab closed, the first one's Use here takes
// the life back → While away switched on, the page reloaded → Welcome back, the slots' savedAt moved ten minutes back
// (a faked time away) → Continue runs the time away (at most WHILE_AWAY_MAX_DAYS) → the "While you were away"
// card with the dates, the meters and the feed; the game paused. Screenshots (1280×800) into the out-dir. It fails
// (exit 1) on any page exception or console error.
//
//   node --experimental-websocket tools/cdp.js dev-life/tools/saves-browser.js <out-dir> --limit 120
//
// One Chrome at a time: tools/cdp.js holds a lock, so a run started while another one runs waits for it. The second
// tab is opened through Chrome's /json/new on the same debugging port (--port, 9333 by default) and driven over its
// own WebSocket. Owner: session 5 · track B (saves hardened).

const fs = require('fs'), path = require('path');

module.exports = async ({ page, desktop, ev, shot, sleep, log, send }) => {
  const ERR_HOOK = `
    window.__pc = { errors: [], warns: [] };
    window.addEventListener('error', (e) => window.__pc.errors.push('error: ' + (e.message || e)));
    window.addEventListener('unhandledrejection', (e) => window.__pc.errors.push('rejection: ' + (e.reason && e.reason.stack || e.reason)));
    for (const k of ['error', 'warn']) {
      const orig = console[k].bind(console);
      console[k] = (...a) => { (k === 'error' ? window.__pc.errors : window.__pc.warns).push(a.map(String).join(' ').slice(0, 300)); orig(...a); };
    }`;
  await send('Page.addScriptToEvaluateOnNewDocument', { source: ERR_HOOK });
  const fails = [];
  const check = (ok, what) => { log((ok ? '  ok   ' : '  FAIL ') + what); if (!ok) fails.push(what); };
  const errors = async (evIn, where) => {
    const pc = await evIn('JSON.stringify(window.__pc || null)');
    const p = pc && pc !== 'null' ? JSON.parse(pc) : { errors: ['no error hook'], warns: [] };
    for (const w of p.warns) log('  warn ' + w);
    check(!p.errors.length, 'no page errors ' + where + (p.errors.length ? ': ' + p.errors.join(' | ') : ''));
    await evIn('window.__pc && (window.__pc.errors = [], window.__pc.warns = [])');
  };
  const waitFor = async (evIn, js, ms) => {
    const t0 = Date.now();
    while (Date.now() - t0 < ms) { if (await evIn(js) === true) return true; await sleep(150); }
    return false;
  };
  const press = (sel) => `(() => { const b = Array.from(document.querySelectorAll(${JSON.stringify(sel)})).find((x) => x.offsetParent !== null); if (!b) return false; b.click(); return true; })()`;
  const slotSeq = `(() => { const s = ['a', 'b'].map((k) => { try { return JSON.parse(localStorage.getItem('devLife.life.v1.' + k)).seq; } catch (e) { return -1; } }); return Math.max(s[0], s[1]); })()`;

  // ---------- a clean start and a life a few days in ----------
  await desktop(1280, 800);
  await page('dev-life');
  await ev(`Object.keys(localStorage).filter((k) => k.indexOf('devLife.') === 0).forEach((k) => localStorage.removeItem(k)); localStorage.setItem('devLife.lang', 'en')`);
  await send('Page.reload');
  await sleep(2500);
  check(await ev(`StartScreen.view === 'title' && !Game.lockedOut && JSON.parse(localStorage.getItem('devLife.lock')).tab === Game.tab`), 'a clean start: the title, this tab holds the lock');
  await ev(press('#start [data-go="newlife"]'));
  await ev(press('#start [data-go="start"]'));
  await ev(`Cheats.fastForward(24 * 4); Game.pause(); Game.save()`);
  check(await ev(`Game.screen === 'play' && !!S && S.hour > Cal.hourOf(2010, 9, 4, 0)`), 'a new life, four days in, saved');
  const minute = await ev('JSON.stringify({ h: S.hour, f: Math.round(S.frac * 1000) })');

  // ---------- a second tab ----------
  const m = /--port\s+(\d+)/.exec(process.argv.join(' '));
  const port = m ? +m[1] : 9333;
  const url = 'file:///' + path.resolve(__dirname, '..', 'index.html').replace(/\\/g, '/');
  const target = await (await fetch('http://127.0.0.1:' + port + '/json/new?' + encodeURIComponent(url), { method: 'PUT' })).json();
  const ws2 = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r) => { ws2.onopen = r; });
  let id2 = 0;
  const pend2 = {};
  ws2.onmessage = (msg) => { const d = JSON.parse(msg.data); if (d.id && pend2[d.id]) { pend2[d.id](d); delete pend2[d.id]; } };
  const send2 = (method, params = {}) => new Promise((r) => { const i = ++id2; pend2[i] = r; ws2.send(JSON.stringify({ id: i, method, params })); });
  const ev2 = async (expr) => {
    const r = await send2('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
    if (r.result.exceptionDetails) return 'EXC: ' + ((r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description) || r.result.exceptionDetails.text).split('\n')[0];
    return r.result.result.value;
  };
  const shot2 = async (name, out) => {
    const r = await send2('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(out, name + '.png'), Buffer.from(r.result.data, 'base64'));
  };
  await send2('Page.enable');
  await send2('Runtime.enable');
  await send2('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await send2('Page.addScriptToEvaluateOnNewDocument', { source: ERR_HOOK });
  await send2('Page.reload');
  await sleep(2500);
  const out = path.dirname(await shot('saves-1-first-tab'));
  check(await ev2(`Game.lockedOut === true && StartScreen.view === 'elsewhere' && !StartScreen.lost && /open in another tab/.test(document.getElementById('start').textContent)`),
    'the second tab: "Dev Life is open in another tab" with Use here');
  await shot2('saves-2-second-tab', out);
  const seq0 = await ev(slotSeq);
  check(await ev2('(() => { S = Save.load(); const r = Save.write(); S = null; return r; })()') === false && await ev(slotSeq) === seq0, 'the second tab writes nothing (Save.write refused)');

  await ev2(press('#start [data-go="usehere"]'));
  check(await ev2(`!Game.lockedOut && StartScreen.view === 'welcome' && JSON.parse(localStorage.getItem('devLife.lock')).tab === Game.tab`), 'Use here: the second tab holds the lock, Welcome back');
  await ev2(press('#start [data-go="continue"]'));
  check(await ev2(`Game.screen === 'play' && Game.speed === 0 && JSON.stringify({ h: S.hour, f: Math.round(S.frac * 1000) }) === ${JSON.stringify(minute)}`), 'Continue in the second tab: the same minute, paused');
  check(await waitFor(ev, `Game.lockedOut === true && StartScreen.view === 'elsewhere' && StartScreen.lost === true && Game.screen === 'start'`, 6000),
    'the first tab lost the lock: stopped, "This tab stopped saving"');
  check(await ev(`/stopped saving/.test(document.getElementById('start').textContent)`), 'the first tab says so');
  await shot('saves-3-first-tab-lost');
  const seq1 = await ev(slotSeq);
  check(await ev('Game.save()') === false && await ev('Save.write()') === false && await ev(slotSeq) === seq1, 'the first tab writes nothing more');
  check(await ev2('Game.save()') === true && await ev(slotSeq) === seq1 + 1, 'the second tab saves');
  await errors(ev2, 'in the second tab');
  await fetch('http://127.0.0.1:' + port + '/json/close/' + target.id);
  ws2.close();
  await sleep(500);
  await ev(press('#start [data-go="usehere"]'));
  check(await ev(`!Game.lockedOut && StartScreen.view === 'welcome'`), "the first tab's Use here takes the life back");
  await ev(press('#start [data-go="continue"]'));
  check(await ev(`Game.screen === 'play' && !Game.lockedOut`), 'the first tab plays again');
  await errors(ev, 'after the two tabs');

  // ---------- While away: ten minutes faked away, a reload, Continue ----------
  await ev(`PauseMenu.set('whileAway', true); Game.save()`);
  const before = await ev('S.hour');
  await page('dev-life');
  check(await ev(`StartScreen.view === 'welcome' && !Game.lockedOut`), 'after a reload: Welcome back (the reloaded tab takes its own lock)');
  // the page saved as it was hidden (pagehide); the time away is faked on that save, while Welcome back is shown
  await ev(`for (const k of ['a', 'b']) { const key = 'devLife.life.v1.' + k, t = localStorage.getItem(key); if (!t) continue;
    const e = JSON.parse(t); e.savedAt -= 10 * 60 * 1000; localStorage.setItem(key, JSON.stringify(e)); }`);
  await ev(press('#start [data-go="continue"]'));
  check(await waitFor(ev, '!Game.away && Cards.isOpen()', 10000), 'Continue runs the time away');
  const after = await ev('S.hour');
  const card = await ev(`(() => { const c = Cards.stack.find((x) => x.spec && x.spec.title === 'While you were away'); return c ? c.el.textContent.replace(/\\s+/g, ' ').slice(0, 300) : null; })()`);
  log('  ' + Math.round((after - before) / 24) + ' game days away; the card: ' + card);
  check(!!card && after - before >= 24 && after - before <= (await ev('WHILE_AWAY_MAX_DAYS * 24')), 'the "While you were away" card, at most a game month later');
  check(await ev('Game.speed === 0'), 'the game is paused after the time away');
  await sleep(400);
  await shot('saves-4-while-away');
  await errors(ev, 'after While away');

  if (fails.length) throw new Error(fails.length + ' checks failed: ' + fails.join('; '));
  log('all checks passed');
};
