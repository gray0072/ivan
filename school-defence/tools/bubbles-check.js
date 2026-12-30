'use strict';

// School Defence — the speech bubbles (ui/bubbles.js) on the states of tools/fixtures.js, a steps file for tools/cdp.js:
//   node --experimental-websocket tools/cdp.js school-defence/tools/bubbles-check.js <out-dir> --limit 280
// The longest line of each language over every zombie and every teacher's button at three sizes: inside the window, on no
// control, not under the strip; a teacher's beside its button, over it, or in the strip. Then the clock (one in 10 s at most, 2.5 s each), a tap that goes through, the pause and
// leaving the day. Takes pictures of the bubbles and of the other places of the jokes. Ends with "N problems".

const fs = require('fs'), path = require('path');
// runs in the page: the bubble as it is seen once it has popped up
function look() {
  const n = document.getElementById('bubble');
  if (!n || n.hidden) return null;
  const s = n.firstChild; s.getAnimations().forEach((a) => a.finish());
  const r = s.getBoundingClientRect(), t = document.createRange();
  t.selectNodeContents(s);
  const over = [...document.querySelectorAll('#overYard > *, #bar .cards, #bar button, ' + (n.dataset.side === 's' ? '#hud button, .hudDay, .hrts, #hParts' : '#hud'))].filter((e) => !e.hidden).filter((e) => { const b = e.getBoundingClientRect(); return r.left < b.right && r.right > b.left && r.top < b.bottom && r.bottom > b.top; }).map((e) => e.id || e.className);
  const q = t.getBoundingClientRect(), cut = q.left < r.left || q.right > r.right || q.top < r.top - 4 || q.bottom > r.bottom + 4;      // the box of a line is higher than its letters
  return { text: s.textContent, side: n.dataset.side, at: [r.left, r.top, r.right, r.bottom].map(Math.round), over, cut, out: r.left < 0 || r.right > innerWidth, lines: Math.round(q.height / 18) };
}

module.exports = async ({ send, page: open, phone, desktop, ev, shot, sleep, log }) => {
  // a busy machine loads the page slower
  const page = async (...a) => { await open(...a); for (let i = 0; i < 100 && (await ev('document.readyState === "complete" && typeof Flow !== "undefined" && typeof Fixtures !== "undefined"')) !== true; i++) await sleep(100); };
  await send('Page.addScriptToEvaluateOnNewDocument', { source: fs.readFileSync(path.join(__dirname, 'fixtures.js'), 'utf8') });
  let bad = 0;
  const problem = (s) => { bad++; log('PROBLEM ' + s); };
  const longest = (lang, pool) => `Object.values(JOKES.${lang}.${pool}).flat().sort((a, b) => b.length - a.length)[0]`;
  const judge = async (what) => { const r = await ev(`(${look})()`); if (!r || typeof r === 'string' || r.over.length || r.cut || r.out) problem(what + ': ' + JSON.stringify(r)); };
  for (const [w, h, isPhone] of [[873, 393, 1], [740, 360, 1], [1366, 768, 0]]) {
    await (isPhone ? phone(w, h) : desktop(w, h));
    await page('school-defence', 900);
    for (const lang of ['en', 'ru', 'sv']) {
      await ev(`I18N.set('${lang}', false); Fixtures.open('battle-wave')`);
      const n = await ev('S.zombies.length');
      for (let i = 0; i < n; i++) {
        if (!(await ev(`Bubbles.hide(), Bubbles.say(S.zombies[${i}], ${longest(lang, 'bubbles')})`))) { log(`no room: ${lang} ${w} zombie ${i}`); continue; }
        await judge(`${lang} ${w} zombie ${i}`);
        if (i < 2) await shot(['zombie' + i, lang, w].join('-'));
      }
      for (const id of await ev('S.loadout.teachers')) {
        await ev(`Bubbles.hide(), Bubbles.teacher('${id}', ${longest(lang, 'teachers')})`);
        await judge(`${lang} ${w} ${id}`);
      }
      await shot(['teacher', lang, w].join('-'));
      // a day with room in the bar: beside the button; nobody walks at the right, no room in the bar: over the button
      await ev(`Fixtures.open('battle-hint-bar'); Prefs.progress.hintsOff = true; Notify.clear(); Bubbles.hide(); Bubbles.teacher(S.loadout.teachers[0], ${longest(lang, 'teachers')})`);
      await judge(`${lang} ${w} beside`); if (w === 873) await shot('beside-' + lang);
      await ev(`Fixtures.open('battle-wave'); S.zombies.length = 0; Bubbles.hide(); Bubbles.teacher(S.loadout.teachers[0], ${longest(lang, 'teachers')})`);
      await judge(`${lang} ${w} over`);
      if (w !== 873) continue;
      await ev(`Fixtures.open('battle-boss'); Notify.clear(); Bubbles.hide(); Bubbles.say(S.boss)`); await sleep(300); await shot('boss-' + lang);
      for (const s of ['pause', 'cards-boss', 'cards-posts', 'lost']) { await ev(`Fixtures.open('${s}')`); await sleep(400); await shot(s + '-' + lang); }
      await ev(`Fixtures.open('won'); ResultsScreen.args.joke = Jokes.award({ stones: 87, knocked: 44, soaked: 62 }); ResultsScreen.refresh()`); await sleep(1100); await shot('won-' + lang);
    }
  }
  // the clock of a day that runs by itself
  await phone(873, 393); await page('school-defence', 900);
  await ev(`I18N.set('en', false); Fixtures.open('battle-wave'); window.LOG = []; { let on = false; const t0 = performance.now(); setInterval(() => { const b = document.getElementById('bubble'), v = !!b && !b.hidden; if (v !== on) { on = v; LOG.push([v, (performance.now() - t0) / 1000]); } }, 50); }`);
  await sleep(56000);
  const times = await ev('LOG'), on = times.filter((x) => x[0]).map((x) => x[1]);
  log('shown at ' + on.map((t) => t.toFixed(1)).join(', ') + ' s');
  if (on.length < 1 || on.length > 5 || on.some((t, i) => i && t - on[i - 1] < 10)) problem('the clock');
  for (let i = 1; i < times.length; i++) if (!times[i][0] && times[i][1] - times[i - 1][1] > 2.8) problem('one stayed too long');
  const teacher = `GameEvents.emit('teacher', { id: S.loadout.teachers[0], lane: 1, x: 3, r: 1 }), !!Bubbles.now`;
  await ev(`Bubbles.hide(); Bubbles.say(S.zombies[3], 'Hello there')`);
  if ((await ev(`(() => { const r = document.getElementById('bubble').getBoundingClientRect(); return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2).id; })()`)) !== 'game') problem('the bubble takes a tap');
  if (await ev(`Bubbles.hide(), ${teacher}`)) problem('a teacher speaks right after a zombie');
  await ev(`Bubbles.say(S.zombies[3], 'Hello there'); Flow.pause()`); await sleep(3200);
  if (!(await ev('!!Bubbles.now'))) problem('the time runs on the pause');
  await ev('Flow.toCalendar()'); await sleep(900);
  if (!(await ev('!Bubbles.now && document.getElementById("bubble").hidden'))) problem('a bubble stays after the day');
  log(bad + ' problems');
  if (bad) process.exitCode = 1;
};
