'use strict';

// School Defence — plays the game with real taps, a steps file for tools/cdp.js (about three minutes):
//   node --experimental-websocket tools/cdp.js school-defence/tools/play-check.js <out-dir> --limit 500
// On a phone (873 × 393, fingers) and a desktop (1366 × 768, the mouse and the keys): from an empty browser through the
// hero, the intro (Skip), the calendar and the briefing into day 1, builds, throws, repairs, wins; then day 4 on Hard without a post, which is lost.
// The clock of the game runs FAST times quicker; everything else is as a player does it. It also checks what a finger can
// get wrong: a card dragged onto the yard, a second finger, a zombie tapped while the hero reloads, a double tap on Sell,
// a stone at a zombie beside a post, the page hidden and shown again. Then the big days of the last weeks (LATE), each played
// to a win on Easy by the bot of tools/page-bot.js in the game's own loop, LATE_FAST times quicker, with pictures on the
// way: the night, the lanterns, the bosses, the cure, the ending. The numbers come from the data of the game.
// PART=early (taps) or PART=late (the last weeks) runs one half. Prints FAIL lines and ends with "N problems".

const FAST = 5;
const LOST_DAY = 4;        // the day that is lost, on Hard
const LATE = (process.env.DAYS || '16,21,25,30').split(',').map(Number), LATE_FAST = 16;
const Watch = require('./page-bot.js');

module.exports = async ({ send, page, phone, desktop, ev, shot, tap, click, key, sleep, log }) => {
  let bad = 0, checks = 0;
  const is = async (what, js) => { checks++; const v = await ev(js); if (v !== true) { bad++; log('FAIL ' + what + ' (' + JSON.stringify(v) + ')'); } return v === true; };
  const middle = (sel) => ev(`(() => { const n = document.querySelector(${JSON.stringify(sel)}); if (!n || !n.offsetParent && getComputedStyle(n).position !== 'fixed') return null; const r = n.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);
  const cell = (lane, col) => ev(`(() => { const c = View.cellRect(${lane}, ${col}); return [c.x + c.w / 2, c.y + c.h * 0.6]; })()`);
  const zombie = () => ev(`(() => { const l = S && !S.result ? S.zombies.filter((z) => !zombieOut(z) && z.x < 9.3) : []; l.sort((a, b) => a.x - b.x); if (!l.length) return null; const b = View.headPx(l[0]); return [b.x, b.y - b.tall * 0.5, l[0].id]; })()`);
  const nextZombie = async () => { for (let w = 0; w < 100; w++) { const z = await zombie(); if (z) return z; await sleep(100); } return [400, 200]; };
  const touch = (type, points) => send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y, id]) => ({ x, y, id: id || 0 })) });

  if (process.env.PART !== 'late') for (const finger of [true, false]) {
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
      if (s[2] === 'break' && s[3] < 2) { if (finger) { const g = await middle('#goBtn'); if (Array.isArray(g)) await hit(g[0], g[1]); } else await key('n', 'KeyN'); }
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
    // without a post nobody holds LOST_DAY on Hard, whatever the balance of day 1 is; the days before it are won in the save
    await ev(`(() => { const p = JSON.parse(localStorage.getItem('schoolDefence.progress.v1')); for (let d = 1; d < ${LOST_DAY}; d++) p.stars.easy[d] = p.stars.easy[d] || 1;
      localStorage.setItem('schoolDefence.progress.v1', JSON.stringify(p)); localStorage.setItem('schoolDefence.difficulty', 'hard'); localStorage.setItem('schoolDefence.speed', '1'); })()`);
    await page('school-defence', 1000);
    await ev(`I18N.set('en', false)`);
    await press('#start [data-act="play"]');
    await is(who + ': Continue leads to the calendar', 'Flow.screen === "calendar" && Progress.nextDay(Prefs.progress) === ' + LOST_DAY);
    await press('#calendar .day[data-arg="' + LOST_DAY + '"]');
    await is(who + ': a tap on a day opens its briefing', 'Flow.screen === "briefing" && BriefingScreen.args.day === ' + LOST_DAY);
    await press('#briefing [data-act="start"]', 500); await press('#goBtn', 200);
    await is(who + ': the day begins on Hard', `S.day === ${LOST_DAY} && S.difficulty === "hard" && S.wave === 1`);
    await ev('Prefs.speed = 25');
    let shotDone = false;
    for (let i = 0; i < 160 && (await ev('Flow.screen')) === 'battle'; i++) {
      if (!shotDone && (await ev('S && S.lives < S.livesMax')) === true) { shotDone = true; await shot('play-' + who + '-through'); }
      if (await ev('S && S.phase === "break"')) await ev('callNextWave()');
      await sleep(120);
    }
    await sleep(400);
    await is(who + ': a day without posts is lost', 'Flow.screen === "results" && !!document.querySelector("#results .lost")');
    await is(who + ': the loss says a kind line', '!!document.querySelector("#results .joke") && document.querySelector("#results .joke").textContent.trim().length > 5');
    await is(who + ': the difficulty is the one just played', '[...document.querySelectorAll("#results .tog")].map((b) => b.dataset.arg + b.getAttribute("aria-pressed")).join() === "easyfalse,mediumfalse,hardtrue"');
    await shot('play-' + who + '-lost');
    await is(who + ': a lost day wins no stars', `!JSON.parse(localStorage.getItem("schoolDefence.progress.v1")).stars.hard[${LOST_DAY}]`);
    await press('#results .tog[data-arg="medium"]');
    await ev('Prefs.speed = 1; Prefs.save()');
    await press('#results [data-default]', 400);
    await is(who + ': Try again starts the day on the picked level', `Flow.screen === "battle" && S.phase === "ready" && S.day === ${LOST_DAY} && S.difficulty === "medium"`);
  }

  // ---------- the last weeks ----------
  if (process.env.PART !== 'early') {
    await phone(873, 393); await page('school-defence', 900);
    await ev(`I18N.set('en', false); var pageErrors = []; addEventListener('error', (e) => pageErrors.push(e.message)); 1`);
    await is('late: the bot is in the page', Watch.code.replace(/; 1$/, '; !!Watch.go'));
    for (const d of LATE) {
      const who = 'day ' + d, t0 = Date.now();
      log(who + ': ' + await ev(`Watch.go(${d}, { difficulty: 'easy' })`));
      if (d === 16) await is(who + ' is a night, and the far end of the yard is dark', 'S.weather.night === true && !Light.shown({ lane: 2, x: 9 })');
      if (d === 21) await is(who + ': the lanterns are in the bar and the bot put them', 'S.def.lanterns > 0 && document.querySelectorAll(".pcard").length > S.loadout.posts.length && S.posts.filter((p) => p.kind === "lantern").length > 0');
      await ev(`Prefs.speed = ${LATE_FAST}`);
      const seen = {}, once = async (name, when, then) => { if (!seen[name] && (await ev(when)) === true) { seen[name] = true; await ev('Prefs.speed = 1'); await sleep(500); await shot('play-late-' + d + '-' + name); if (then) await then(); await ev(`Prefs.speed = ${LATE_FAST}`); } };
      for (let i = 0; i < 900 && (await ev('!!S && !S.result')) === true; i++) {
        await once('wave', 'S.wave >= Math.ceil(S.waves / 2) && S.zombies.filter((z) => z.x < 8.5 && !zombieOut(z)).length > 5');
        await once('last', 'S.wave === S.waves && (S.boss ? S.boss.x < 8 : S.zombies.length > 8)', async () => { if (await ev('!!S.def.boss')) await is(who + ': the bar is the boss', '!document.querySelector("#hBoss").hidden'); });
        if (d === 30) await once('dawn', '!!S.curing && S.time > S.dawnAt + 1', () => is(who + ': the bar counts the doses', '/\\d+ more dose/.test(document.querySelector("#hud").textContent)'));
        await sleep(120);
      }
      for (const name of ['wave', 'last'].concat(d === 30 ? 'dawn' : [])) await is(who + ': the picture ' + name, String(!!seen[name]));
      await is(who + ' is won', '!!S && !!S.result && S.result.won === true');
      log(who + ' took ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s, ' + await ev('Watch.line()'));
      await sleep(400); await shot('play-late-' + d + '-won');
      for (let i = 0; i < 40 && (await ev('Flow.screen')) !== 'results'; i++) await sleep(200);
      await is(who + ': the results open', 'Flow.screen === "results" && !!document.querySelector("#results .won")');
    }
    await is('day 30 ends the story: the ending is next', '!!document.querySelector("#results [data-default]")');
    await ev('document.querySelector("#results [data-default]").click()'); await sleep(1500);
    await is('the ending plays', 'Flow.screen === "cartoon"'); await shot('play-late-ending');
    await tap(800, 30); await sleep(600);
    await is('no errors in the page', 'pageErrors.length === 0 || pageErrors.join()');
  }
  log(checks + ' checks, ' + bad + ' problems');
  if (bad) process.exitCode = 1;
};
