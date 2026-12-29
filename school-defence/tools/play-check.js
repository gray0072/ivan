'use strict';

// School Defence — plays the game with real taps, a steps file for tools/cdp.js (about a minute and a half):
//   node --experimental-websocket tools/cdp.js school-defence/tools/play-check.js <out-dir> --limit 300
// On a phone (873 × 393, fingers) and a desktop (1366 × 768, the mouse and the keys): from an empty browser through the
// hero, the intro (Skip), the calendar and the briefing into day 1, builds, throws, repairs, wins; then day 1 again without doing anything, which is lost.
// The clock of the game runs FAST times quicker; everything else is as a player does it. It also checks what a finger can
// get wrong: a card dragged onto the yard, a second finger, a zombie tapped while the hero reloads, a double tap on Sell,
// a stone at a zombie beside a post, the page hidden and shown again. Prints FAIL lines and ends with "N problems".

const FAST = 5;

module.exports = async ({ send, page, phone, desktop, ev, shot, tap, click, key, sleep, log }) => {
  let bad = 0, checks = 0;
  const is = async (what, js) => { checks++; const v = await ev(js); if (v !== true) { bad++; log('FAIL ' + what + ' (' + JSON.stringify(v) + ')'); } return v === true; };
  const middle = (sel) => ev(`(() => { const n = document.querySelector(${JSON.stringify(sel)}); if (!n || !n.offsetParent && getComputedStyle(n).position !== 'fixed') return null; const r = n.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);
  const cell = (lane, col) => ev(`(() => { const c = View.cellRect(${lane}, ${col}); return [c.x + c.w / 2, c.y + c.h * 0.6]; })()`);
  const zombie = () => ev(`(() => { const l = S && !S.result ? S.zombies.filter((z) => !zombieOut(z) && z.x < 9.3) : []; l.sort((a, b) => a.x - b.x); if (!l.length) return null; const b = View.headPx(l[0]); return [b.x, b.y - b.tall * 0.5, l[0].id]; })()`);
  const nextZombie = async () => { for (let w = 0; w < 100; w++) { const z = await zombie(); if (z) return z; await sleep(100); } return [400, 200]; };
  const touch = (type, points) => send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y, id]) => ({ x, y, id: id || 0 })) });

  for (const finger of [true, false]) {
    const who = finger ? 'finger' : 'mouse', hit = finger ? tap : click;
    await (finger ? phone(873, 393) : desktop(1366, 768));
    if (!finger) await send('Emulation.setEmitTouchEventsForMouse', { enabled: false });      // else a click never ends
    await page('school-defence', 900);
    await ev('localStorage.clear()');
    await page('school-defence', 1000);
    await ev(`I18N.set('en', false)`);
    const press = async (sel, wait = 350) => { const p = await middle(sel); if (!Array.isArray(p)) { bad++; log('FAIL ' + who + ': no ' + sel); return false; } await hit(p[0], p[1]); await sleep(wait); return true; };

    // ---------- the first minute ----------
    await press('#start [data-act="play"]');
    await press('#hero [data-act="done"]', 500);
    await is(who + ': the intro plays', 'Flow.screen === "cartoon"');
    await sleep(500); await press('.ctSkip', 900);
    await is(who + ': Skip leads to the calendar', 'Flow.screen === "calendar"');
    await press('#calendar [data-act="play"]');
    await is(who + ': then the briefing of day 1', 'Flow.screen === "briefing" && BriefingScreen.args.day === 1');
    await press('#briefing [data-act="start"]', 700);
    await is(who + ': the first hint', 'Notify.hintId === "build" && !!document.querySelector("#bar .look")');
    await shot('play-' + who + '-1');

    // ---------- building ----------
    const c1 = await cell(2, 1), c0 = await cell(2, 0);
    if (finger) {
      const card = await middle('.pcard');
      await touch('touchStart', [card]);
      for (let i = 1; i <= 6; i++) { await touch('touchMove', [[card[0] + ((c1[0] - card[0]) * i) / 6, card[1] + ((c1[1] - card[1]) * i) / 6]]); await sleep(20); }
      await shot('play-drag');
      await touch('touchEnd', []); await sleep(250);
      await is('a card dragged onto a cell builds', 'S.posts.length === 1 && S.posts[0].col === 1 && Bar.picked === null');
    } else { await key('1', 'Digit1'); await hit(c1[0], c1[1]); await sleep(250); await is('key 1 and a click build', 'S.posts.length === 1'); await click(30, 300); await ev('Bar.cancel()'); }
    await press('.pcard'); await hit(c0[0], c0[1]); await sleep(250);
    await is(who + ': tap a card, tap a cell', 'S.posts.length === 2');
    // Sell needs two taps that are not a double tap
    await ev('Bar.cancel()'); await hit(c0[0], c0[1]); await sleep(250);
    await is(who + ': a tap on a post opens its card', 'PostCard.openId !== null');
    const sell = await middle('#postCard .sell');
    await hit(sell[0], sell[1]); await hit(sell[0], sell[1]); await sleep(100);
    await is(who + ': a double tap on Sell sells nothing', 'S.posts.length === 2');
    await press('#postCard [data-do="close"]');

    // ---------- the waves ----------
    await press('#goBtn', 200);
    await is(who + ': the day begins', 'S.wave === 1 && !Bar.picked');
    await ev(`Prefs.speed = ${FAST}`);
    let first = null, stones = 0;
    const t0 = Date.now();
    for (let i = 0; i < 400; i++) {
      const s = await ev('S ? [S.result ? 1 : 0, S.parts, S.phase, S.zombies.length] : null');
      if (!Array.isArray(s) || s[0]) break;
      const z = await zombie();
      if (z) {
        if (!first) {
          first = true;
          await ev('Prefs.speed = 1'); for (let w = 0; w < 25 && (await ev('Notify.hintId')) !== 'stone'; w++) await sleep(200);
          await is(who + ': the second hint', 'Notify.hintId === "stone"'); await shot('play-' + who + '-2');
          // two taps at once: the second one waits for the next stone
          const q1 = await nextZombie(); await ev(`S.zombies.forEach((z) => { z.hp = z.hpMax; })`); await hit(q1[0], q1[1]); await hit(q1[0], q1[1]);
          await is(who + ': a stone flies at once', 'S.stats.stones >= 1 && S.hero.reload > 0');
          await sleep(750); await is(who + ': a tap while the hero reloads is kept', 'S.stats.stones === 2 || [S.stats.stones, S.hero.reload, S.zombies.map((z) => z.act + z.x.toFixed(1)).join()].join(" ")');
          if (finger) {
            const q = await nextZombie();
            {
              const had = await ev('S.stats.stones');
              await touch('touchStart', [[q[0], q[1], 1]]); await sleep(1300);
              const parts = await ev('S.parts');
              const card = await middle('.pcard'), c2 = await cell(2, 2);
              await touch('touchStart', [[q[0], q[1], 1], [card[0], card[1], 2]]); await touch('touchEnd', [[q[0], q[1], 1]]); await sleep(150);
              if (parts >= 50) await is('a second finger picks a card while the first one throws', '!!Bar.picked');
              await ev('Bar.cancel()');
              await touch('touchEnd', []);
              await is('a finger held down keeps throwing', `S.stats.stones >= ${had + 2} || S.zombies.every(zombieOut)`);
            }
          }
          await ev(`Prefs.speed = ${FAST}`);
          continue;
        }
        await hit(z[0], z[1]); stones++;
      }
      if (s[1] >= 50 && i % 6 === 0) {
        const at = await ev('(() => { for (let c = 2; c < 8; c++) if (canBuild("chalk", 2, c).ok) { const r = View.cellRect(2, c); return [r.x + r.w / 2, r.y + r.h * 0.6]; } return null; })()');
        if (Array.isArray(at)) { if (finger) await press('.pcard', 60); else await key('1', 'Digit1'); await hit(at[0], at[1]); await sleep(60); await ev('Bar.cancel()'); }
      }
      if (s[2] === 'break' && s[3] < 2) { if (finger) await press('#goBtn', 80); else await key('n', 'KeyN'); }
      if (i === 25) {
        // the page goes away and comes back
        await ev('Flow.hide()'); await is(who + ': a hidden page is paused', 'Flow.screen === "pause"');
        await ev('Flow.shown()'); await sleep(200); await key(' ', 'Space'); await sleep(150); await is(who + ': and goes on', 'Flow.screen === "battle" && View.ctx.canvas.width > 100');
      }
      await sleep(finger ? 90 : 60);
    }
    await is(who + ': day 1 is won', '!!S && !!S.result && S.result.won === true');
    log(who + ': day 1 took ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s at × ' + FAST + ', ' + (await ev('S ? S.time.toFixed(0) : 0')) + ' s of the game, ' + stones + ' taps on zombies');
    await sleep(300); await shot('play-' + who + '-won');
    await sleep(3200);
    await is(who + ': the results open', 'Flow.screen === "results" && !!document.querySelector("#results .won")');
    await shot('play-' + who + '-results');
    await is(who + ': the stars are kept', 'JSON.parse(localStorage.getItem("schoolDefence.progress.v1")).stars.easy[1] > 0');
    await press('#results [data-default]', 400);
    await is(who + ': Next day opens day 2', 'Flow.screen === "briefing" && BriefingScreen.args.day === 2');

    // ---------- a day lost ----------
    await press('#briefing [data-act="back"]'); await press('#calendar .day:nth-child(8)');
    await press('#briefing [data-act="start"]', 500); await press('#goBtn', 200);
    await ev('Prefs.speed = 25');
    let shotDone = false;
    for (let i = 0; i < 160 && (await ev('Flow.screen')) === 'battle'; i++) {
      if (!shotDone && (await ev('S && S.lives < S.livesMax')) === true) { shotDone = true; await shot('play-' + who + '-through'); }
      if (await ev('S && S.phase === "break"')) await ev('callNextWave()');
      await sleep(120);
    }
    await sleep(400);
    await is(who + ': a day without posts is lost', 'Flow.screen === "results" && !!document.querySelector("#results .lost")');
    await shot('play-' + who + '-lost');
    await ev('Prefs.speed = 1; Prefs.save()');
    await press('#results [data-default]', 400);
    await is(who + ': Try again starts the day', 'Flow.screen === "battle" && S.phase === "ready" && S.day === 1');
  }
  log(checks + ' checks, ' + bad + ' problems');
  if (bad) process.exitCode = 1;
};
