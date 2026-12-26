'use strict';

// Kingdoms of Life — tools/cloud-browser.js: the saved games and the cloud save in the browser (spec/cloud-save.md ›
// Testing), a steps file for tools/cdp.js with the repo's tools/cloud-mock.js (a static server over http, a fake session,
// Supabase's REST mocked by localStorage.__mock): the start screen with no game, signed out → two games side by side, the
// list from the menu, another one opened, one deleted → another device's games in the cloud: they are in the list and
// Continue opens the last one → offline: "Couldn't load your cloud progress" with the choice, back online → a request that
// hangs: the game starts meanwhile → a change goes up → the open game went further elsewhere: with a window open it waits
// and one toast says so, on the free map it is replaced → deleted elsewhere → sign out. Screenshots of the start screen,
// the list and the account window at 873×393 and 740×360 in the three languages. Exit 1 on a failed check or a page error.
//
//   node --experimental-websocket tools/cdp.js kingdoms-of-life/tools/cloud-browser.js <out-dir> --limit 150

const { serve, session, MOCK } = require('../../tools/cloud-mock.js');

module.exports = async ({ page, phone, ev, shot, sleep, log, send }) => {
  let failures = 0;
  const check = (ok, msg) => { log((ok ? '  ok   ' : '  FAIL ') + msg); if (!ok) failures++; };
  const ERR_HOOK = `window.__errs = []; window.addEventListener('error', (e) => __errs.push(String(e.message || e)));
    window.addEventListener('unhandledrejection', (e) => __errs.push('rejection: ' + (e.reason && e.reason.stack || e.reason)));`;
  const URL = 'http://localhost:8767/ivan/kingdoms-of-life/';
  const srv = await serve(8767);
  const click = (sel) => ev(`(() => { const b = document.querySelector(${JSON.stringify(sel)}); if (!b) return false; b.click(); return true; })()`);
  const text = (id) => ev(`(() => { const e = document.getElementById('${id}'); return e && !e.hidden ? e.textContent : ''; })()`);
  const status = () => ev('Cloud.status');
  const posts = () => ev(`__reqs.filter((r) => r.method === 'POST').map((r) => JSON.parse(r.body).item_id)`);
  try {
    const s = session('11111111-2222-3333-4444-555555555555');
    await send('Page.addScriptToEvaluateOnNewDocument', { source: MOCK + '\n' + ERR_HOOK });
    await phone(873, 393);
    await page(URL, 1500);
    await ev(`(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('kingdomsOfLife.') || k.startsWith('__')) localStorage.removeItem(k); localStorage.setItem('kingdomsOfLife.lang', 'en'); localStorage.setItem('kingdomsOfLife.sound', '0'); G = null; })()`);
    await page(URL, 1500);

    // ── signed out, no game ──
    check(await status() === 'off' && /Sign in/.test(await text('cloudBtn')) && !(await text('gamesBtn')) && await ev('__reqs.length') === 0, 'no game, signed out: Sign in in the top bar, no network call');
    await shot('1-empty');

    // ── several games ──
    await ev(`Settings.set('hints', false); Play.newGame('sea', 'easy'); Play.endDay(); UI.closeAll(); 1`);
    const g1 = await ev('G.gid');
    await ev('Play.toStart(); 1');
    await click('#kingdomPick [data-k="arthropods"]');
    await click('#newBtn'); await sleep(300);
    check(await ev(`G.kingdom === 'arthropods' && !Start.visible && Games.list().length === 2`), 'New game starts at once, the other game stays');
    const g2 = await ev('G.gid');
    await ev(`UI.closeAll(); UI.open('menu'); 1`); await click('#win [data-act="games"]'); await sleep(200);
    check(await ev(`document.querySelectorAll('#win .gameRow').length === 2 && document.querySelectorAll('#win .gameRow.here').length === 1`), 'the menu › Saved games: both, the open one marked');
    await shot('2-list-menu');
    await click(`#win [data-act="open"][data-id="${g1}"]`); await sleep(400);
    check(await ev(`G.gid === '${g1}' && G.day === 2 && !UI.isOpen()`), 'Open: the other game on the map, on its own day');
    await ev(`Play.toStart(); UI.open('games'); 1`);
    await click(`#win [data-act="ask"][data-id="${g2}"]`);
    check(await ev(`!!document.querySelector('#win [data-act="del"]') && Games.list().length === 2`), 'Delete asks first');
    await shot('3-delete-asks');
    await click('#win [data-act="del"]');
    check(await ev(`Games.list().length === 1 && Games.list()[0].id === '${g1}'`) && /: 1/.test(await text('gamesBtn')), 'the game deleted, the count on the start screen follows');
    // full
    await ev(`UI.closeAll(); for (let i = Games.list().length; i < GAMES_MAX; i++) { newGame({ kingdom: PLAYABLE_KINGDOMS[i % 3], difficulty: DIFFICULTIES[i % 3], chapter: 1 + i % 6 > 2 ? 1 : 1 + i % 6 }); Save.save(); } G = null; Start.refresh(); 1`);
    await click('#newBtn'); await sleep(200);
    check(await ev(`UI.name === 'games' && Start.visible`) && /All 8 places are taken/.test(await text('win')), 'no place left: New game opens the list and says why');
    await shot('4-full');

    // ── another device's games in the cloud ──
    await ev(`(() => {
      for (const m of Games.list()) if (m.id !== '${g1}') Games.drop(m.id);
      Save.load('${g1}'); for (let i = 0; i < 8; i++) window.endDay(); Save.save();
      CloudSave.user = '${s.user}';
      const row = (x, i) => ({ user_id: '${s.user}', item_id: x.id, data: x.data, weeks: x.weeks || null, updated_at: '2026-12-01T10:00:0' + i + '+00:00' });
      localStorage.setItem('__cloud', JSON.stringify(CloudSave.dirty().map(row)));
      G = null; Save.clear(); localStorage.removeItem('kingdomsOfLife.progress.v1');
      newGame({ kingdom: 'microworld' in KINGDOMS ? 'microworld' : PLAYABLE_KINGDOMS[2], difficulty: 'easy' }); Save.save(); G = null;
      localStorage.setItem('kingdomsOfLife.cloud', JSON.stringify({ user: '${s.user}', email: 'test@example.com' }));
      localStorage.setItem('kingdomsOfLife.auth', ${JSON.stringify(s.json)});
      localStorage.setItem('__mock', 'ok'); })()`);
    await page(URL, 2500);
    check(await status() === 'synced' && /: 2/.test(await text('gamesBtn')), 'signed in: synced, the games of both devices (' + await status() + ')');
    check(await ev(`JSON.parse(localStorage.getItem('__cloud')).length`) === 3, 'this device\'s game went up beside it');
    await ev(`__reqs.length = 0; Cloud.syncNow(); 1`); await sleep(700);
    check((await posts()).length === 0 && await ev('__reqs.length') === 1, 'nothing changed: one small read, nothing sent');
    await click('#cloudBtn'); await sleep(200); await shot('5-account');
    check(/test@example.com/.test(await text('win')) && /Sign out/.test(await text('win')), 'the account window: the state, the e-mail, Sign out');
    await ev('UI.closeAll(); 1');

    // ── offline ──
    await ev(`localStorage.setItem('__mock', 'offline'); 1`);
    await page(URL, 2000);
    check(await status() === 'loadFailed' && /Couldn't load your cloud progress/.test(await text('cloudRow')), 'offline: Couldn\'t load your cloud progress, with the choice');
    await shot('6-load-failed');
    await click('#cloudRow [data-act="cloudLocal"]');
    check(await status() === 'local' && !(await text('cloudRow')), 'Play with the progress on this device');
    await ev(`localStorage.setItem('__mock', 'ok'); window.dispatchEvent(new Event('online')); 1`); await sleep(1200);
    check(await status() === 'synced', 'back online: synced by itself');

    // ── a request that hangs ──
    await ev(`localStorage.setItem('__mock', 'hang'); 1`);
    await page(URL, 1200);
    check(await status() === 'syncing', 'a request that hangs: Syncing…');
    await click('#contBtn'); await sleep(300);
    check(await ev('!!G && !Start.visible'), 'Continue works meanwhile');
    await sleep(10500);
    check(await status() === 'loadFailed', 'the wait ends by the timeout (' + await status() + ')');
    await ev(`localStorage.setItem('__mock', 'ok'); Cloud.syncNow(); 1`); await sleep(1000);

    // ── in a game ──
    await ev(`Play.openGame('${g1}'); UI.closeAll(); 1`); await sleep(300);
    await ev(`__reqs.length = 0; Play.endDay(); UI.closeAll(); Cloud.syncNow(); 1`); await sleep(1000);
    check((await posts()).includes(g1), 'a day played goes up');
    const further = `(() => {
      const rows = JSON.parse(localStorage.getItem('__cloud')), r = rows.find((x) => x.item_id === '${g1}');
      r.data.g.day += 1; r.data.g.played += 5; r.data.savedAt = Date.now() + 1000; r.updated_at = new Date().toISOString(); window.__day = r.data.g.day;
      localStorage.setItem('__cloud', JSON.stringify(rows)); })()`;
    await ev(further);
    await ev(`UI.open('stock'); __day0 = G.day; Cloud.syncNow(); 1`); await sleep(1000);
    check(await ev('Cloud.waiting && G.day === __day0'), 'the open game went further elsewhere, a window is open: it waits');
    check(await ev(`UI.closeAll(), new Promise((r) => setTimeout(() => r(/went further on another device/.test(document.getElementById('toast').textContent)), 200))`), 'one toast says so and leads to the start screen');
    await shot('7-waits');
    await ev('Cloud.syncNow(); 1'); await sleep(1000);
    check(await ev('!Cloud.waiting && G.day === __day && !Start.visible'), 'the map free and nothing touched: the further copy is on the map');
    await ev(further); await ev(`UI.open('stock'); Cloud.syncNow(); 1`); await sleep(900);
    await ev('Play.toStart(); 1'); await sleep(1000);
    check(await ev(`!Cloud.waiting && Games.lineOf('${g1}').day === __day`), 'or it comes in on the start screen');
    // deleted on another device
    await ev(`(() => { const rows = JSON.parse(localStorage.getItem('__cloud')).filter((x) => x.item_id !== '${g1}'), p = rows.find((x) => x.item_id === 'progress');
      p.data.gone = Object.assign({}, p.data.gone, { ['${g1}']: Date.now() + 5000 }); p.updated_at = new Date().toISOString(); localStorage.setItem('__cloud', JSON.stringify(rows)); Cloud.syncNow(); })()`); await sleep(1000);
    check(await ev(`Games.list().length === 1 && !Games.lineOf('${g1}')`) && /: 1/.test(await text('gamesBtn')), 'deleted on another device: gone here too');

    // ── the screens ──
    await ev(`(() => { for (let i = 1; i < 4; i++) { newGame({ kingdom: PLAYABLE_KINGDOMS[i % 3], difficulty: DIFFICULTIES[i % 3], chapter: i }); Save.save(); } G = null; Start.refresh(); })()`);
    const over = `(() => { const d = document.querySelector('.startTop'), k = [...d.children].map((e) => e.getBoundingClientRect()); const one = k.every((r) => Math.abs(r.top - k[0].top) < 6); const free = k.every((r, i) => !i || r.left >= k[i - 1].right - 0.5);
      return { one, free, in: k[k.length - 1].right <= innerWidth && k[0].left >= 0, scroll: document.getElementById('start').scrollHeight - innerHeight }; })()`;
    for (const [w, h] of [[873, 393], [740, 360]]) {
      await phone(w, h);
      for (const lang of ['en', 'ru', 'sv']) {
        await ev(`UI.closeAll(); I18N.set('${lang}'); 1`); await sleep(300);
        for (const st of ['synced', 'off']) {
          await ev(`Object.defineProperty(Cloud, 'status', { value: '${st}', configurable: true }); Start.refresh(); 1`);
          const o = await ev(over);
          check(o.one && o.free && o.in, `${w} ${lang} ${st}: the top bar in one row, nothing overlaps ${JSON.stringify(o)}`);
        }
        await shot(`8-start-${w}-${lang}`);
        await ev(`UI.open('games'); 1`); await sleep(150);
        check(await ev(`(() => { const p = document.querySelector('#win .body'); return p.scrollWidth <= p.clientWidth + 1 && [...document.querySelectorAll('#win .gameRow .btn')].every((b) => b.getBoundingClientRect().height >= 40); })()`), `${w} ${lang}: the list fits in width, the buttons are 40 px`);
        await shot(`9-list-${w}-${lang}`);
      }
    }
    await ev(`UI.closeAll(); delete Cloud.status; I18N.set('en'); 1`);

    // ── sign out ──
    await page(URL, 1800);
    await click('#cloudBtn'); await click('#win [data-act="cloudOut"]'); await sleep(1000);
    check(await status() === 'off' && !(await ev(`localStorage.getItem('kingdomsOfLife.cloud') || localStorage.getItem('kingdomsOfLife.auth')`)) && await ev('Games.list().length') === 4, 'signed out: the account forgotten, the games stay');
    // cancelled on Google's page: the server sends the player back with ?error=… (seen on the real project)
    await ev(`localStorage.setItem('kingdomsOfLife.auth-code-verifier', '"x"'); 1`);
    await page(URL + '?error=access_denied&error_description=test#error=access_denied&error_description=test&sb=', 1500);
    check(await status() === 'off' && /sign-in did not finish/.test(await text('cloudRow')) && await ev('location.search + location.hash') === '', 'a cancelled sign-in: one line says so, the address is clean');
    const errs = await ev('__errs');
    check(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  } finally {
    srv.close();
  }
  log(failures ? failures + ' FAILED' : 'all ok');
  if (failures) process.exitCode = 1;
};
