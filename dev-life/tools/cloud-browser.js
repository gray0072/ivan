'use strict';

// Dev Life — tools/cloud-browser.js: the cloud save's browser check (spec/cloud-save.md › Testing), a steps file for
// tools/cdp.js with the repo's tools/cloud-mock.js (a static server over http, a fake session, Supabase's REST mocked
// by localStorage.__mock): signed out — the account row offers Sign in with Google → another device's life in the
// cloud and none here: Welcome back shows it, "Saved on another device" → offline: Couldn't load your cloud progress
// with the choice, Play with the progress on this device → back online, synced → a hanging request: the start screen
// works meanwhile and the status ends by the timeout → in a life, a change goes up with only the parts that changed →
// another device writes meanwhile: the upload waits (never sent unmerged) → the page back in view, paused and
// untouched: the further copy is merged and the game comes back on Welcome back with it → sign out. Screenshots
// (1280×800) into the out-dir; exit 1 on a failed check or a page error.
//
//   node --experimental-websocket tools/cdp.js dev-life/tools/cloud-browser.js <out-dir> --limit 150

const { serve, session, MOCK } = require('../../tools/cloud-mock.js');

module.exports = async ({ page, desktop, ev, shot, sleep, log, send }) => {
  let failures = 0;
  const check = (ok, msg) => { log((ok ? '  ok   ' : '  FAIL ') + msg); if (!ok) failures++; };
  const ERR_HOOK = `window.__errs = []; window.addEventListener('error', (e) => __errs.push(String(e.message || e)));
    window.addEventListener('unhandledrejection', (e) => __errs.push('rejection: ' + (e.reason && e.reason.stack || e.reason)));`;
  const URL = 'http://localhost:8766/ivan/dev-life/';
  const srv = await serve(8766);
  try {
    const s = session('11111111-2222-3333-4444-555555555555');
    await send('Page.addScriptToEvaluateOnNewDocument', { source: MOCK + '\n' + ERR_HOOK });
    await desktop(1280, 800);
    await page(URL, 2500);
    await ev(`(function () { for (const k of Object.keys(localStorage)) if (k.indexOf('devLife.') === 0 || k.indexOf('__') === 0) localStorage.removeItem(k); localStorage.setItem('devLife.lang', 'en'); return 1; })()`);
    await page(URL, 2500);
    const status = () => ev('Cloud.status');
    const row = () => ev(`(document.getElementById('accountRow') || {}).textContent || ''`);

    // ── signed out ──
    check(await status() === 'off' && /Sign in with Google/.test(await row()), 'signed out: the row offers Sign in with Google');
    check(await ev('__reqs.length') === 0, 'signed out: no network call');
    await shot('1-signed-out');

    // ── another device's life in the cloud, none here ──
    await ev(`(function () {
      Game.newLife({ name: 'Robin' }); Game.pause();
      for (let i = 0; i < 40; i++) { Clock.advance(24); if (S.events.open) { const c = Events.card(S.events.open.id); Events.choose(S.events.open.iid, c.choices[0].id, true); S.events.open = null; } }
      Game.save();
      const snap = CloudSave.snapshot();
      localStorage.setItem('__cloud', JSON.stringify([Object.assign({ user_id: '${s.user}', updated_at: '2026-11-01T10:00:00Z' }, snap)]));
      window.__hour = S.hour;
      localStorage.setItem('__hour', String(S.hour));
      Game.screen = 'start'; S = null;
      Save.clear(); YearLog.clear();
      localStorage.setItem('devLife.cloud', JSON.stringify({ user: '${s.user}', email: 'test@example.com' }));
      localStorage.setItem('devLife.auth', ${JSON.stringify(s.json)});
      localStorage.setItem('__mock', 'ok');
      return 1; })()`);
    await page(URL, 3500);
    check(await status() === 'synced', 'signed in: synced (' + await status() + ')');
    const welcome = await ev(`document.getElementById('start').textContent`);
    check(/Welcome back, Robin/.test(welcome) && /Saved on another device/.test(welcome), 'Welcome back shows the cloud\'s life and says where it came from');
    check(await ev('Save.load().hour') === +(await ev(`localStorage.getItem('__hour')`)), 'the same hour as on the other device');
    await shot('2-from-cloud');

    // ── offline ──
    await ev(`localStorage.setItem('__mock', 'offline'); 1`);
    await page(URL, 3000);
    check(await status() === 'loadFailed' && /Couldn't load your cloud progress/.test(await row()), 'offline: Couldn\'t load your cloud progress, with the choice');
    await shot('3-load-failed');
    await ev(`document.querySelector('[data-cloud="local"]').click(); 1`);
    check(await status() === 'local', 'Play with the progress on this device: status local');
    await ev(`localStorage.setItem('__mock', 'ok'); window.dispatchEvent(new Event('online')); 1`);
    await sleep(1500);
    check(await status() === 'synced', 'back online: synced by itself');

    // ── a hanging request ──
    await ev(`localStorage.setItem('__mock', 'hang'); 1`);
    await page(URL, 1500);
    check(await status() === 'syncing', 'a hanging request: syncing…');
    await ev(`document.querySelector('[data-go="continue"]').click(); 1`);
    check(await ev('Game.screen') === 'play', 'Continue works while the cloud hangs');
    await sleep(11000);
    check(await status() === 'loadFailed', 'the status ends by the timeout (' + await status() + ')');

    // ── in a life: the changed parts go up ──
    await ev(`localStorage.setItem('__mock', 'ok'); 1`);
    await page(URL, 3000);
    await ev(`document.querySelector('[data-go="continue"]').click(); 1`);
    await sleep(500);
    await ev(`__reqs.length = 0; Game.untouched = false; Game.setSpeed(1); Clock.advance(30); Game.save(); Cloud.syncNow(); 1`);
    await sleep(1500);
    const posts = await ev(`__reqs.filter((r) => r.method === 'POST').map((r) => Object.keys(JSON.parse(r.body)).sort().join(','))`);
    check(posts.length === 1 && /life/.test(posts[0]) && !/gallery/.test(posts[0]), 'a change in a life: one upload, only the parts that changed (' + posts.join(' | ') + ')');

    // ── another device writes meanwhile: the upload waits ──
    await ev(`(function () {
      const keep = JSON.stringify(S);
      Clock.advance(24 * 20); Game.save();
      const snap = CloudSave.snapshot();
      const rows = JSON.parse(localStorage.getItem('__cloud'));
      Object.assign(rows[0], snap, { updated_at: '2026-11-20T10:00:00Z' });
      localStorage.setItem('__cloud', JSON.stringify(rows));
      window.__further = snap.life.state.hour;
      S = JSON.parse(keep); Game.save();
      __reqs.length = 0;
      Cloud.syncNow(); return 1; })()`);
    await sleep(1500);
    check(await ev('Cloud.waiting') === true && await ev(`__reqs.filter((r) => r.method === 'POST').length`) === 0, 'the cloud changed during a life: the upload waits, nothing sent unmerged');
    check(await ev('Game.screen') === 'play', 'the life runs on: never a merge under the player');

    // ── the page back in view, paused and untouched: merged ──
    await ev(`Game.pause(); Game.untouched = true; Cloud.syncNow(); 1`);
    await sleep(2000);
    check(await ev('Game.screen') === 'start' && await ev('StartScreen.saved && StartScreen.saved.hour') === await ev('__further'), 'back in view: the further copy merged, Welcome back with it');
    check(await ev('Cloud.waiting') === false, 'nothing waits any more');
    await shot('4-merged');

    // ── sign out ──
    await ev(`document.querySelector('[data-cloud="out"]').click(); 1`);
    await sleep(800);
    check(await status() === 'off' && !(await ev(`localStorage.getItem('devLife.cloud')`)), 'signed out: the account forgotten, the row offers Sign in again');
    check(!!(await ev('Save.load()')), 'the life stays on this device');
    await shot('5-signed-out-again');

    const errs = await ev('__errs');
    check(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  } finally {
    srv.close();
  }
  log(failures ? failures + ' FAILED' : 'all ok');
  if (failures) process.exitCode = 1;
};
