'use strict';

// School Defence — looks for broken layout on every screen of tools/fixtures.js, at four sizes, in English, Russian and
// Swedish; a steps file for tools/cdp.js:
//   node --experimental-websocket tools/cdp.js school-defence/tools/overlap-check.js <out-dir> --limit 1500
// What counts as a problem:
//   - a text cut in its box, or a text or a control outside the window (what lies in a .scroll box may scroll);
//   - two controls, or two texts, on top of each other; a control covered by something else;
//   - a control smaller than 40 px;
//   - a banner, a hint or a refusal on a button, on the counters or on an open lane that a zombie walks in;
//   - the card of a post that covers its post, or anything of it outside the free part of the yard.
// It prints each problem once, takes a picture of the screen it is on, and ends with "N problems". It also taps the
// main way through the game with a real finger: start → hero → calendar → briefing → build → pause → calendar.
// The whole takes about four minutes; SHOTS=name,name looks at these screens only, the way through the game is the name taps.

const fs = require('fs'), path = require('path');
const SIZES = [[873, 393, 1], [740, 360, 1], [1024, 600, 1], [1366, 768, 0]];

// runs in the page: the list of problems of what is on the screen now
function look() {
  const W = innerWidth, H = innerHeight, out = [];
  const vis = (e) => { for (let n = e; n && n !== document.body; n = n.parentElement) { const c = getComputedStyle(n); if (c.display === 'none' || c.visibility === 'hidden' || +c.opacity === 0) return false; } return true; };
  const name = (e) => (e.id ? '#' + e.id : e.className && e.className.baseVal === undefined ? '.' + String(e.className).trim().split(/\s+/).slice(0, 2).join('.') : e.tagName) + ' "' + (e.textContent || e.title || '').trim().replace(/\s+/g, ' ').slice(0, 34) + '"';
  // the visible part of an element inside the scroll boxes around it
  const clip = (e, r) => {
    let b = { l: r.left, t: r.top, r: r.right, b: r.bottom };
    for (let n = e.parentElement; n; n = n.parentElement) if (n.classList.contains('scroll')) { const s = n.getBoundingClientRect(); b = { l: Math.max(b.l, s.left), t: Math.max(b.t, s.top), r: Math.min(b.r, s.right), b: Math.min(b.b, s.bottom) }; }
    return b.r - b.l > 1 && b.b - b.t > 1 ? b : null;
  };
  const over = [...document.querySelectorAll('.screen.over')].find((s) => !s.hidden);
  const root = over || [...document.querySelectorAll('.screen')].find((s) => !s.hidden) || document.body;
  const inside = (e) => root.contains(e) || (!over && !!e.closest('#banner, #refusal, #hint'));
  const said = (e) => e.closest('#banner, #refusal, #hint');
  const all = [...document.querySelectorAll('body *')].filter((e) => inside(e) && !['SCRIPT', 'G-RUN', 'G-TOK', 'G-ICO'].includes(e.tagName) && !e.closest('svg, #turn') && vis(e) && e.getBoundingClientRect().width > 0);
  // 1. cut texts
  for (const e of all) {
    if (e.closest('.hrts, .tube') || e.tagName === 'CANVAS') continue;
    const own = [...e.childNodes].some((n) => (n.nodeType === 3 && n.nodeValue.trim()) || n.nodeName === 'G-RUN');
    if (!own && !e.matches('button, .note, .radio, .dialog, .topBar, .foot, .whoRow, .chips, .bigCard, .cardText, #hud, #bar')) continue;
    const c = getComputedStyle(e);
    if (e.scrollWidth > e.clientWidth + 2 && c.display !== 'inline' && c.overflowX !== 'auto' && !e.matches('.dice, .day.next, .chip, .heroCard')) out.push('cut across (' + e.scrollWidth + ' > ' + e.clientWidth + '): ' + name(e));
    if (e.scrollHeight > e.clientHeight + 3 && c.display !== 'inline' && c.overflowY !== 'auto' && e.matches('button, .dialog, .note, #hud, #bar, .hudDay, .day')) out.push('cut down (' + e.scrollHeight + ' > ' + e.clientHeight + '): ' + name(e));
  }
  // 2. controls: size, window, cover, overlap
  const ctl = all.filter((e) => e.matches('button, input')).map((e) => ({ e, r: e.getBoundingClientRect() })).map((x) => ({ ...x, c: clip(x.e, x.r) })).filter((x) => x.c);
  for (const { e, r, c } of ctl) {
    if (r.width < 39.5 || r.height < 39.5) out.push('small (' + r.width.toFixed(0) + ' × ' + r.height.toFixed(0) + '): ' + name(e));
    if (r.left < -1 || r.right > W + 1 || c.t < -1 || c.b > H + 1) out.push('outside the window: ' + name(e));
    const top = document.elementFromPoint((c.l + c.r) / 2, (c.t + c.b) / 2);
    if (top && !e.contains(top) && !top.contains(e) && !said(top)) out.push('covered by ' + name(top) + ': ' + name(e));
  }
  for (let i = 0; i < ctl.length; i++) for (let j = i + 1; j < ctl.length; j++) {
    const a = ctl[i], b = ctl[j];
    if (a.e.contains(b.e) || b.e.contains(a.e) || said(a.e) || said(b.e)) continue;
    const w = Math.min(a.c.r, b.c.r) - Math.max(a.c.l, b.c.l), h = Math.min(a.c.b, b.c.b) - Math.max(a.c.t, b.c.t);
    if (w > 5 && h > 5) out.push('controls overlap (' + w.toFixed(0) + ' × ' + h.toFixed(0) + '): ' + name(a.e) + ' and ' + name(b.e));
  }
  // the card that says how to stop a zombie is read without scrolling
  for (const e of all) if (e.matches('#briefing .infoCard')) { const r = e.getBoundingClientRect(), s = e.closest('.scroll').getBoundingClientRect(); if (r.bottom > s.bottom + 1 || r.top < s.top - 1) out.push('the card of the briefing is cut (' + Math.round(r.bottom - s.bottom) + ' px)'); }
  // 3. lines of text on top of each other or outside
  const lines = [], walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const n = walk.currentNode, p = n.parentElement;
    if (!n.nodeValue.trim() || p.closest('.hrts, svg, script, #turn, kbd, .new, .tick, g-ico, .logo') || !vis(p) || (root === document.body && p.closest('.screen'))) continue;
    if (said(p)) continue;
    const rg = document.createRange(); rg.selectNodeContents(n);
    for (const r of rg.getClientRects()) { const c = clip(p, r), pad = r.height * 0.17; if (c && c.r - c.l > 3) lines.push({ p, c: { ...c, t: c.t + pad, b: c.b - pad }, r }); }      // the letters are lower than their line
  }
  for (const { p, r, c } of lines) if (r.left < -1 || r.right > W + 1 || c.t < -1 || c.b > H + 1) out.push('text outside the window: ' + name(p));
  for (let i = 0; i < lines.length; i++) for (let j = i + 1; j < lines.length; j++) {
    const a = lines[i], b = lines[j];
    if (a.p === b.p || (root === document.body && !!a.p.closest('#overYard') !== !!b.p.closest('#overYard'))) continue;
    const w = Math.min(a.c.r, b.c.r) - Math.max(a.c.l, b.c.l), h = Math.min(a.c.b, b.c.b) - Math.max(a.c.t, b.c.t);
    if (w > 4 && h > 5) out.push('texts overlap (' + w.toFixed(0) + ' × ' + h.toFixed(0) + '): ' + name(a.p) + ' and ' + name(b.p));
  }
  // 4. the banners stay in the window
  for (const id of ['banner', 'hint', 'refusal']) { const n = document.getElementById(id), r = n.getBoundingClientRect(); if ((n.classList.contains('on') || (id === 'hint' && !n.hidden)) && (r.left < 0 || r.right > W || r.bottom > H)) out.push(id + ' outside the window'); }
  // … and nothing that is said in a day hides a button, the counters, or an open lane with a zombie on it
  if (!over && typeof S !== 'undefined' && S && !document.getElementById('hud').hidden) for (const e of document.querySelectorAll('#banner.on, #refusal.on, #hint:not([hidden])')) {
    const r = e.getBoundingClientRect(), on = (b) => r.left < b.right - 2 && r.right > b.left + 2 && r.top < b.bottom - 2 && r.bottom > b.top + 2, f = Hud.field();
    for (const x of ctl) if (!said(x.e) && on(x.r)) out.push(name(e) + ' covers ' + name(x.e));
    for (const x of document.querySelectorAll('#hParts, .hudDay, .hrts')) if (on(x.getBoundingClientRect())) out.push(name(e) + ' covers ' + name(x));
    for (const z of S.zombies) { const c = View.cellRect(z.lane, 0); if (S.lanes.includes(z.lane) && !zombieOut(z) && z.x < COLS && on({ left: f.x, right: f.x + f.w, top: c.y, bottom: c.y + c.h })) { out.push(name(e) + ' hides an open lane'); break; } }
  }
  // 5. the card of a post
  if (PostCard.openId !== null && !document.getElementById('postCard').hidden) {
    const p = S.posts.find((x) => x.id === PostCard.openId), c = View.cellRect(p.lane, p.col), r = document.getElementById('postCard').getBoundingClientRect(), f = Hud.field();
    if (Math.min(r.right, c.x + c.w) - Math.max(r.left, c.x) > 2 && Math.min(r.bottom, c.y + c.h) - Math.max(r.top, c.y) > 2) out.push('the card covers its post');
    if (r.left < f.x || r.right > f.x + f.w || r.top < f.y - 1 || r.bottom > f.y + f.h + 1) out.push('the card leaves the yard: ' + [r.left, r.top, r.right, r.bottom].map(Math.round));
  }
  return [...new Set(out)];
}

module.exports = async ({ send, page, phone, desktop, ev, shot, tap, key, sleep, log }) => {
  await send('Page.addScriptToEvaluateOnNewDocument', { source: fs.readFileSync(path.join(__dirname, 'fixtures.js'), 'utf8') });
  const only = process.env.SHOTS ? process.env.SHOTS.split(',') : null;
  let bad = 0, seen = 0;
  // a busy machine loads the page slower
  const open = async () => { await page('school-defence', 900); for (let i = 0; i < 100 && (await ev('document.readyState === "complete" && typeof Flow !== "undefined"')) !== true; i++) await sleep(100); };
  const problem = (s) => { bad++; log('PROBLEM ' + s); };
  for (const [w, h, isPhone] of SIZES) {
    await (isPhone ? phone(w, h) : desktop(w, h));
    await open();
    const names = await ev('typeof Fixtures === "undefined" ? "none" : Fixtures.names()');
    if (!Array.isArray(names)) { problem('the page did not start: ' + names); break; }
    for (const lang of ['en', 'ru', 'sv']) {
      await ev(`I18N.set('${lang}', false)`);
      for (const name of names) {
        if (only && !only.includes(name)) continue;
        const r = await ev(`Fixtures.open('${name}')`);
        if (typeof r === 'string' && r.startsWith('EXC')) { problem([name, lang, w].join(' ') + ': ' + r); continue; }
        await sleep(320);
        // animations at their end, so that a half-open dialog is not measured
        const list = await ev(`document.getAnimations().forEach((a) => { try { a.finish(); } catch (e) { a.cancel(); } }); (${look})()`);
        seen++;
        if (!Array.isArray(list)) { problem([name, lang, w].join(' ') + ': ' + list); continue; }
        for (const p of list) problem([name, lang, w].join(' ') + ': ' + p);
        if (list.length) await shot(['bad', name, lang, w].join('-'));
      }
    }
  }
  if (!only || only.includes('taps')) {
    // the way through the game by real taps, from an empty browser
    await phone(873, 393);
    await open();
    await ev('localStorage.removeItem("schoolDefence.progress.v1")');
    await open();
    await ev(`I18N.set('en', false)`);
    const press = async (sel) => { const p = await ev(`(() => { const n = document.querySelector(${JSON.stringify(sel)}); if (!n) return null; const r = n.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`); if (!p || typeof p === 'string') { problem('taps: no ' + sel); return; } await tap(p[0], p[1]); await sleep(350); };
    const is = async (what, js) => { const v = await ev(js); if (v !== true) problem('taps: ' + what + ' (' + v + ')'); };
    await press('#start [data-act="play"]'); await is('Play opens the hero', 'Flow.screen === "hero"');
    const first = await ev('Dom.$("heroName").value');
    await press('#hero .dice'); await sleep(500);
    await is('the dice rolls another name', `Dom.$("heroName").value !== ${JSON.stringify(first)} && [...Dom.$("heroName").value].length <= 16`);
    await press('#hero .heroCard:nth-child(2)'); await press('#hero [data-act="done"]');
    await is('the hero is kept', 'Prefs.progress.named && Prefs.progress.look === "girl" && JSON.parse(localStorage.getItem("schoolDefence.progress.v1")).name === Prefs.progress.name');
    if ((await ev('Flow.screen')) === 'cartoon') await ev('Flow.toCalendar()');
    await is('then the calendar', 'Flow.screen === "calendar"');
    await press('#calendar .day:nth-child(12)'); await is('a closed day stays closed', 'Flow.screen === "calendar"');
    await press('#calendar [data-act="play"]'); await is('the briefing', 'Flow.screen === "briefing"');
    await press('#briefing [data-act="start"]'); await is('the battle', 'Flow.screen === "battle" && S.phase === "ready"');
    const at = await ev('(() => { const c = View.cellRect(S.lanes[0], 2); return [c.x + c.w / 2, c.y + c.h / 2]; })()'), parts = await ev('S.parts');
    await press('.pcard'); await tap(at[0], at[1]); await sleep(300);
    await is('a post is built', `S.posts.length === 1 && S.parts < ${parts}`);
    await ev('Bar.cancel()'); await tap(at[0], at[1]); await sleep(300); await is('its card opens', 'PostCard.openId !== null');
    await key(' ', 'Space'); await key('Enter', 'Enter'); await is('Space and Enter spend nothing', 'S.posts[0].level === 1 && S.posts.length === 1');
    await press('#postCard [data-do="close"]'); await is('its card closes', 'PostCard.openId === null');
    await press('#goBtn'); await is('the first wave', 'S.wave === 1');
    await press('#hPause'); await is('the pause', 'Flow.screen === "pause"');
    await key(' ', 'Space'); await sleep(200); await is('Space goes on', 'Flow.screen === "battle"');
    await key('Escape', 'Escape'); await sleep(200); await is('Esc pauses', 'Flow.screen === "pause"');
    await press('#pause [data-act="leave"]'); await is('back to the calendar', 'Flow.screen === "calendar" && S === null');
  }
  log(seen + ' screens looked at, ' + bad + ' problems');
  if (bad) process.exitCode = 1;
};
