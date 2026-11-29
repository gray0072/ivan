'use strict';

// Dev Life — tools/device-check.js: the phone and tablet pass (spec/screens.md › Phone and tablet, docs/mobile.md):
// every screen of the game on a matrix of devices — a small phone 360×640, phones 390×844 and 430×932 upright, the
// same sideways 844×390 and 667×375, a tablet 768×1024 and 1024×768, desktops 1280×720 and 1920×1080 — the touch
// ones at devicePixelRatio 2–3 with a notch's safe-area insets. On each: the title, New life, the play screen in the
// dorm (the dorm-2010 fixture) and in the house (house-2038), every tab of each, a card, a Why? sheet, the pause
// menu, the 📖 Dictionary, the shop, the assembly (a part dragged to its place by touch or the mouse), the Codex and
// the offer comparison. On every screen it checks: no horizontal overflow of the page or of a sheet; nothing cut off
// by the screen's edge or a box that clips it; no text spilling out of its button; the HUD's boxes not on each other;
// touch targets ≥ 44 px on touch; no text under 11 px; nothing tappable in the notch's strips; the home drawn inside
// the free area (not under the meters or the top bar: it may pan only on a phone held upright); the tab bar whole;
// a long sheet scrolling inside. Also Start asking for fullscreen on touch, the cursor hidden in fullscreen after
// CURSOR_HIDE_MS still, and the frame rate idle vs playing (rAF callbacks, scene redraws and the main thread's
// busy time a second; DEVICE_FPS=1 only that). It exits 1 on any failure or page error.
//
//   node --experimental-websocket tools/cdp.js dev-life/tools/device-check.js <out-dir> --limit 900
//   DEVICE_ONLY=phone-s,land     … only these sizes (names below)    DEVICE_FPS=1   … only the frame rates
//   DEVICE_SHOTS=0               … no screenshots (the checks only)  DEVICE_DOCS=1  … also a few small PNGs into
//                                                                                       dev-life/docs/ui/ (device-*.png)
// One Chrome at a time: tools/cdp.js holds a lock, so a run started while another one goes waits for it (the waiting
// does not count against --limit). The screenshots land in <out-dir> as <size>-<screen>.png at 1 px per CSS px.

const fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');

// [name, touch, width, height, devicePixelRatio, safe-area insets { top, right, bottom, left } (CSS px)]
const SIZES = [
  ['phone-s', true, 360, 640, 3, { top: 24, right: 0, bottom: 0, left: 0 }],
  ['phone', true, 390, 844, 3, { top: 47, right: 0, bottom: 34, left: 0 }],
  ['phone-l', true, 430, 932, 3, { top: 59, right: 0, bottom: 34, left: 0 }],
  ['land', true, 844, 390, 3, { top: 0, right: 47, bottom: 21, left: 47 }],
  ['land-s', true, 667, 375, 2, { top: 0, right: 0, bottom: 0, left: 0 }],
  ['tab', true, 768, 1024, 2, { top: 24, right: 0, bottom: 20, left: 0 }],
  ['tab-l', true, 1024, 768, 2, { top: 24, right: 0, bottom: 20, left: 0 }],
  ['desk', false, 1280, 720, 1, null],
  ['desk-l', false, 1920, 1080, 1, null]
];
const DOCS = ['phone-s-house', 'land-card', 'land-house', 'tab-house', 'desk-house'];
const DOCS_DIR = path.join(root, 'docs', 'ui');
const MIN_TAP = 44, MIN_FONT = 11;
// the out-dir as tools/cdp.js took it (its first argument after the steps that is not a flag or a flag's value)
const OUT = (() => { const a = process.argv.slice(3); for (let i = 0; i < a.length; i++) { if (/^--/.test(a[i])) { i++; continue; } return path.resolve(a[i]); }
  return path.join(require('os').tmpdir(), 'cdp-out'); })();

// ---------- the checks, in the page: one audit of what is on screen now ----------
const AUDIT = `window.__audit = (o) => {
  const W = innerWidth, H = innerHeight, safe = o.safe || { top: 0, right: 0, bottom: 0, left: 0 };
  const out = [];
  const add = (kind, el, what) => out.push(kind + ' ' + (el ? nm(el) : '') + (what ? ' ' + what : ''));
  const nm = (el) => { let s = el.tagName.toLowerCase(); if (el.id) s += '#' + el.id;
    if (typeof el.className === 'string' && el.className.trim()) s += '.' + el.className.trim().split(/\\s+/).slice(0, 2).join('.');
    const ds = Object.keys(el.dataset || {}); if (ds.length) s += '[' + ds[0] + (el.dataset[ds[0]] ? '=' + el.dataset[ds[0]] : '') + ']';
    const t = (el.textContent || '').trim().replace(/\\s+/g, ' ').slice(0, 18); return s + (t ? ' "' + t + '"' : ''); };
  const shown = (el) => { if (!el.getClientRects().length) return false; const cs = getComputedStyle(el);
    return cs.visibility !== 'hidden' && cs.display !== 'none'; };
  const R = (el) => el.getBoundingClientRect();
  const HSCROLL = '.shCats, .dGroups, .ocWrap, .tabs, .speeds, .ckViews, .lfViews, .mcLegend';
  if (document.documentElement.scrollWidth > W + 1) add('overflow', null, 'the page is ' + document.documentElement.scrollWidth + ' px wide');
  if (document.scrollingElement.scrollTop > 0 || document.scrollingElement.scrollLeft > 0) add('overflow', null, 'the page scrolled');
  const roots = ['#hud', '#tabbar', '#sheet', '#screen', '#cards', '#pop', '#overlay'].map((s) => document.querySelector(s)).filter((e) => e && shown(e));
  // the top layer decides what is "on screen": a card or a popup over the HUD hides it from the checks
  const all = [];
  for (const r of roots) all.push(...r.querySelectorAll('*'));
  const covered = (el) => { const b = R(el); const x = Math.min(W - 1, Math.max(0, b.left + b.width / 2)), y = Math.min(H - 1, Math.max(0, b.top + b.height / 2));
    const top = document.elementFromPoint(x, y); return top && top !== el && !el.contains(top) && !top.contains(el); };
  const seen = {};
  const once = (key) => { if (seen[key]) return false; seen[key] = 1; return true; };
  for (const el of all) {
    if (!shown(el)) continue;
    if (el.closest('canvas') || el.tagName === 'CANVAS' || el.tagName === 'OPTION' || el.closest('svg') && el.tagName !== 'svg') continue;
    const b = R(el);
    if (b.width < 1 || b.height < 1) continue;
    const cs = getComputedStyle(el);
    // the boxes it sits in: the first scroller decides; a box with overflow hidden clips
    let scroller = null, clip = null;
    for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      const ps = getComputedStyle(p);
      if (ps.overflowX === 'visible' && ps.overflowY === 'visible') continue;
      if (/auto|scroll/.test(ps.overflowY) && p.scrollHeight > p.clientHeight + 1 || /auto|scroll/.test(ps.overflowX) && p.matches(HSCROLL)) { scroller = scroller || p; break; }
      if (ps.textOverflow === 'ellipsis') { clip = 'ellipsis'; break; }
      if (!clip) clip = p;
    }
    const leaf = !el.children.length || el.matches('button, select, input, label, .tabBtn');
    // 1. horizontal overflow inside a sheet: its body scrolls only up and down
    if (/auto|scroll/.test(cs.overflowX) && el.scrollWidth > el.clientWidth + 2 && !el.matches(HSCROLL) && once('hx' + nm(el)))
      add('overflow', el, 'scrolls sideways (' + el.scrollWidth + ' > ' + el.clientWidth + ')');
    // 2. cut off: off the screen (not in a scroller), or out of the box that clips it
    if (leaf && cs.textOverflow !== 'ellipsis' && clip !== 'ellipsis') {
      if (!scroller) {
        if ((b.left < -1 || b.right > W + 1 || b.top < -1 || b.bottom > H + 1) && once('cut' + nm(el)))
          add('cut', el, 'off the screen [' + [b.left, b.top, b.right, b.bottom].map(Math.round) + ']');
      } else {
        const sb = R(scroller);
        if ((b.left < sb.left - 1 || b.right > sb.right + 1) && !scroller.matches(HSCROLL) && once('cut' + nm(el)))
          add('cut', el, 'wider than its scroller ' + nm(scroller));
      }
      if (clip && clip !== 'ellipsis' && !scroller) {
        const cb = R(clip);
        if ((b.left < cb.left - 1 || b.right > cb.right + 1 || b.top < cb.top - 1 || b.bottom > cb.bottom + 1) && once('clip' + nm(el)))
          add('cut', el, 'clipped by ' + nm(clip));
      }
    }
    // 3. text spilling out of a button (a label too long for its box)
    if (el.matches('button, .tabBtn, .chip, .pill') && cs.textOverflow !== 'ellipsis' && cs.overflowX === 'visible' && el.scrollWidth > el.clientWidth + 2 && once('spill' + nm(el)))
      add('spill', el, el.scrollWidth + ' > ' + el.clientWidth);
    const interactive = el.matches('button, select, input:not([type=hidden]):not([type=file]), [role=button], a[href]') && !el.disabled;
    if (interactive && !covered(el)) {
      // 4. touch targets (a checkbox counts with its label)
      if (o.touch) {
        const t = el.matches('input[type=checkbox], input[type=radio]') && el.closest('label') ? R(el.closest('label')) : b;
        const vb = scroller ? R(scroller) : null;
        const visibleNow = !vb || (t.bottom > vb.top && t.top < vb.bottom);
        if (visibleNow && Math.min(t.width, t.height) < ${MIN_TAP} - 0.5 && once('tap' + nm(el)))
          add('tap', el, Math.round(t.width) + '×' + Math.round(t.height));
      }
      // 5. nothing tappable in the notch's strips
      if ((b.top < safe.top - 1 || b.bottom > H - safe.bottom + 1 || b.left < safe.left - 1 || b.right > W - safe.right + 1) && !scroller && once('safe' + nm(el)))
        add('safe', el, 'in the safe-area strip [' + [b.left, b.top, b.right, b.bottom].map(Math.round) + ']');
    }
    // 6. readable text: words and numbers (an arrow or an icon drawn small is a sign, not text)
    if (!o.skipFont && !el.closest('g-ico, .g-ico')) {
      let own = false;
      for (const n of el.childNodes) if (n.nodeType === 3 && /[\\p{L}\\p{N}]/u.test(n.textContent)) { own = true; break; }
      if (own && parseFloat(cs.fontSize) < ${MIN_FONT} - 0.01 && once('font' + nm(el))) add('font', el, cs.fontSize);
    }
  }
  // 7. the HUD's boxes do not lie on each other (an open sheet may cover the meters and the now line, never the bars)
  const box = (s) => { const e = document.querySelector(s); return e && shown(e) && !e.closest('[hidden]') ? e : null; };
  const pairs = [['#hud .topbar', '#hud .meters'], ['#hud .topbar', '#hud .nowLine'], ['#hud .meters', '#hud .nowLine'], ['#hud .meters', '#tabbar .tabs'],
    ['#hud .nowLine', '#tabbar .tabs'], ['#hud .topbar', '#tabbar .tabs'], ['#sheet', '#hud .topbar'], ['#sheet', '#tabbar .tabs'], ['#hud .feed', '#tabbar .tabs'],
    ['#hud .meters', '#hud .feed']];
  if (!o.layered) for (const [a, c] of pairs) {
    const A = box(a), B = box(c);
    if (!A || !B) continue;
    const p = R(A), q = R(B);
    const ix = Math.min(p.right, q.right) - Math.max(p.left, q.left), iy = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top);
    if (ix > 1 && iy > 1) add('overlap', null, a + ' × ' + c + ' (' + Math.round(ix) + '×' + Math.round(iy) + ')');
  }
  // 8. the tab bar whole, every tab in it
  const bar = box('#tabbar .tabs');
  if (bar && !o.layered) { const bb = R(bar); if (bb.left < -1 || bb.right > W + 1) add('cut', bar, 'the tab bar is wider than the screen');
    for (const t of bar.querySelectorAll('.tabBtn')) { const tb = R(t); if (tb.left < bb.left - 1 || tb.right > bb.right + 1) add('cut', t, 'a tab outside the bar'); } }
  // 9. the home inside the free area (it pans only on a phone held upright)
  if (o.scene && typeof Scene.layout === 'function') {
    const L = Scene.layout();
    if (L) {
      const hud = ['#hud .topbar', '#hud .meters', '#hud .nowLine', '#tabbar .tabs'].map(box).filter(Boolean).map(R);
      const portrait = H > W && W < 600;
      if (L.pans && !portrait) add('scene', null, 'the home pans on a ' + W + '×' + H + ' screen (scale ' + L.scale.toFixed(0) + ', area ' + Math.round(L.area.w) + '×' + Math.round(L.area.h) + ')');
      const hx0 = Math.max(0, L.x), hx1 = Math.min(W, L.x + L.w), hy0 = L.y, hy1 = L.y + L.h;
      for (const r of hud) {
        // the section's slab and side walls may run under a bar; the rooms (inside SIDE / SLAB of the box) may not
        const m = 0.2 * L.scale;
        const ix = Math.min(hx1 - m, r.right) - Math.max(hx0 + m, r.left), iy = Math.min(hy1 - m, r.bottom) - Math.max(hy0 + m, r.top);
        if (ix > 4 && iy > 4) add('scene', null, 'the home under a HUD box at [' + [r.left, r.top, r.right, r.bottom].map(Math.round) + '] (' + Math.round(ix) + '×' + Math.round(iy) + ')');
      }
      if (L.h < 0.25 * H && !portrait) add('scene', null, 'the home is small: ' + Math.round(L.w) + '×' + Math.round(L.h));
    }
  }
  return out;
};`;

module.exports = async ({ page, ev, shot, sleep, log, send }) => {
  const want = (process.env.DEVICE_ONLY || '').split(',').filter(Boolean);
  const shots = process.env.DEVICE_SHOTS !== '0';
  const onlyFps = !!process.env.DEVICE_FPS;
  const fixtures = ['dorm-2010', 'house-2038'].map((f) => fs.readFileSync(path.join(root, 'tools/fixtures', f + '.js'), 'utf8'));
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `
    window.__pc = { errors: [] };
    window.addEventListener('error', (e) => window.__pc.errors.push('error: ' + (e.message || e)));
    window.addEventListener('unhandledrejection', (e) => window.__pc.errors.push('rejection: ' + (e.reason && e.reason.stack || e.reason)));
    { const orig = console.error.bind(console); console.error = (...a) => { window.__pc.errors.push(a.map(String).join(' ').slice(0, 300)); orig(...a); }; }
    // the fullscreen asked for (Start on a touch device)
    window.__fs = 0;
    { const rf = Element.prototype.requestFullscreen; Element.prototype.requestFullscreen = function (o) { window.__fs++; return rf ? rf.call(this, o).catch(() => {}) : Promise.resolve(); }; }
    // the frame rate: the game's rAF callbacks, and those that drew the scene's canvas
    window.__fr = { raf: 0, draws: 0, drew: false };
    { const raf = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = (cb) => raf((t) => { window.__fr.raf++; window.__fr.drew = false; cb(t); if (window.__fr.drew) window.__fr.draws++; });
      const P = CanvasRenderingContext2D.prototype;
      for (const k of ['drawImage', 'fillRect']) { const f = P[k]; P[k] = function (...a) { if (this.canvas && this.canvas.id === 'scene') window.__fr.drew = true; return f.apply(this, a); }; } }` });

  const fails = [];
  let cur = '';
  const check = (ok, what) => { if (!ok) { fails.push(cur + ': ' + what); log('  FAIL ' + what); } return ok; };
  const errors = async (where) => {
    const e = await ev('JSON.stringify(window.__pc ? window.__pc.errors : ["no error hook"])');
    const list = JSON.parse(e || '[]');
    check(!list.length, 'page errors ' + where + ': ' + list.join(' | '));
    await ev('window.__pc && (window.__pc.errors = [])');
  };
  const waitFor = async (js, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await ev(js) === true) return true; await sleep(120); } return false; };

  // ---------- the frame rate: idle (paused, the start screen) vs playing ----------
  const metrics = async () => { const r = await send('Performance.getMetrics'); const m = {}; for (const x of r.result.metrics) m[x.name] = x.value; return m; };
  const rate = async (what, ms) => {
    await ev('window.__fr.raf = 0, window.__fr.draws = 0');
    const m0 = await metrics(), t0 = Date.now();
    await sleep(ms);
    const m1 = await metrics(), s = (Date.now() - t0) / 1000;
    const fr = JSON.parse(await ev('JSON.stringify(window.__fr)'));
    const r = { raf: +(fr.raf / s).toFixed(1), draws: +(fr.draws / s).toFixed(1), busy: Math.round((m1.TaskDuration - m0.TaskDuration) / s * 1000),
      layouts: +((m1.LayoutCount - m0.LayoutCount) / s).toFixed(1), styles: +((m1.RecalcStyleCount - m0.RecalcStyleCount) / s).toFixed(1) };
    log('  fps ' + what.padEnd(22) + ' rAF ' + r.raf + '/s, scene draws ' + r.draws + '/s, main thread ' + r.busy + ' ms/s, layouts ' + r.layouts + '/s, style ' + r.styles + '/s');
    return r;
  };
  if (!want.length || onlyFps) {
    cur = 'fps';
    log('fps (desktop 1280×720)');
    await send('Performance.enable');
    await send('Emulation.setTouchEmulationEnabled', { enabled: false });
    await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
    await page('dev-life', 1200);
    await ev(`Object.keys(localStorage).filter((k) => k.indexOf('devLife.') === 0).forEach((k) => localStorage.removeItem(k)); localStorage.setItem('devLife.lang', 'en')`);
    await send('Page.reload');
    await sleep(1800);
    const start = await rate('the title screen', 3000);
    await ev(fixtures[0]);
    await ev(`Game.continueLife(FIXTURES['dorm-2010']()); PauseMenu.set('autoPause', 'none'); 'ok'`);
    await sleep(800);
    const paused = await rate('paused in the dorm', 3000);
    await ev(`Game.setSpeed(1); 'ok'`);
    const play = await rate('playing at ▶', 3000);
    await ev(`Game.setSpeed(3); 'ok'`);
    await rate('playing at ▶▶▶', 3000);
    await ev(`Game.setSpeed(0); Tabs.open('day'); 'ok'`);
    await sleep(2000);
    const tab = await rate('paused, 🗓️ open', 3000);
    await ev(`Tabs.close(); 'ok'`);
    check(paused.draws <= 6, 'the paused scene redraws at most 6 times a second (' + paused.draws + ')');
    check(paused.raf <= 15, 'the paused game wakes at most 15 times a second (' + paused.raf + ')');
    check(start.draws <= 6, 'the title screen redraws at most 6 times a second (' + start.draws + ')');
    check(tab.raf <= 15, 'paused with a tab open: at most 15 wakes a second (' + tab.raf + ')');
    check(play.draws >= 4, 'playing, the scene still moves (' + play.draws + ' draws a second)');
    await errors('(fps)');
    await send('Performance.disable');
    if (onlyFps) { log(fails.length ? fails.length + ' failure(s)' : 'all passed'); if (fails.length) throw new Error(fails.join('\n')); return; }
  }

  // ---------- the matrix ----------
  for (const [name, touch, w, h, dpr, safe] of SIZES) {
    if (want.length && want.indexOf(name) < 0) continue;
    cur = name;
    log(name + ' (' + w + '×' + h + ' @' + dpr + (touch ? ', touch' : '') + ')');
    await send('Emulation.setTouchEmulationEnabled', { enabled: touch, maxTouchPoints: touch ? 5 : 1 });
    await send('Emulation.setEmitTouchEventsForMouse', { enabled: touch, configuration: 'mobile' });
    await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: dpr, mobile: touch, screenWidth: w, screenHeight: h,
      screenOrientation: { type: h > w ? 'portraitPrimary' : 'landscapePrimary', angle: h > w ? 0 : 90 } });
    await page('dev-life', 1000);
    await ev(`Object.keys(localStorage).filter((k) => k.indexOf('devLife.') === 0).forEach((k) => localStorage.removeItem(k)); localStorage.setItem('devLife.lang', 'en')`);
    await send('Page.reload');
    await sleep(1500);
    // the notch: the browser's own override where it has one, else the game's CSS variables
    let safeHow = 'none';
    if (safe) {
      const r = await send('Emulation.setSafeAreaInsetsOverride', { insets: { top: safe.top, topMax: safe.top, left: safe.left, leftMax: safe.left, bottom: safe.bottom, bottomMax: safe.bottom, right: safe.right, rightMax: safe.right } });
      const got = r.error ? null : await ev(`getComputedStyle(document.documentElement).getPropertyValue('--safe-top')`);
      if (!r.error && (safe.top === 0 || /[1-9]/.test(String(await ev(`(() => { const d = document.createElement('div'); d.style.paddingTop = 'env(safe-area-inset-top)'; document.body.appendChild(d); const v = getComputedStyle(d).paddingTop; d.remove(); return v; })()`))))) safeHow = 'cdp';
      else {
        await ev(`(() => { const s = document.createElement('style'); s.id = '__safe'; s.textContent = ':root { --safe-top: ${safe.top}px !important; --safe-right: ${safe.right}px !important; --safe-bottom: ${safe.bottom}px !important; --safe-left: ${safe.left}px !important; }'; document.head.appendChild(s); return 1; })()`);
        safeHow = 'css';
      }
      void got;
    }
    await ev(AUDIT);
    await ev(fixtures[0]);
    await ev(fixtures[1]);
    const ptr = async (sel) => ev(`(() => { const el = Array.from(document.querySelectorAll(${JSON.stringify(sel)})).find((x) => x.offsetParent !== null && !x.disabled);
      if (!el) return null; el.scrollIntoView({ block: 'nearest' }); const b = el.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; })()`);
    const tapAt = async (x, y) => {
      if (touch) {
        await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
        await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      } else {
        for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
      }
      await sleep(250);
    };
    const press = async (sel) => { const p = await ptr(sel); if (!check(p && typeof p !== 'string', 'found ' + sel)) return false; await tapAt(p[0], p[1]); return true; };
    const audit = async (screen, opt) => {
      await sleep((opt && opt.wait) || 350);
      const list = await ev(`window.__audit(${JSON.stringify(Object.assign({ touch, safe: safe || null }, opt || {}))})`);
      if (typeof list === 'string') { check(false, screen + ': audit ' + list); return; }
      for (const x of list) check(false, screen + ': ' + x);
      if (!list.length) log('  ok   ' + screen);
      if (shots) {
        const r = await send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: w, height: h, scale: 1 / dpr } });
        fs.writeFileSync(path.join(OUT, name + '-' + screen + '.png'), Buffer.from(r.result.data, 'base64'));
        if (process.env.DEVICE_DOCS && DOCS.indexOf(name + '-' + screen) >= 0) {
          fs.mkdirSync(DOCS_DIR, { recursive: true });
          const k = w > 1000 ? 0.5 : 0.75;
          const r2 = await send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: w, height: h, scale: k / dpr } });
          fs.writeFileSync(path.join(DOCS_DIR, 'device-' + name + '-' + screen + '.png'), Buffer.from(r2.result.data, 'base64'));
        }
      }
    };

    // the title, New life, Start (fullscreen on touch)
    await audit('title', { wait: 500 });
    await press('#start [data-go="newlife"]');
    await audit('new');
    await ev(`(() => { const i = document.querySelector('#start .nameIn'); i.value = 'Robin'; i.dispatchEvent(new Event('input', { bubbles: true })); })()`);
    await press('#start [data-go="start"]');
    check(await ev(`Game.screen === 'play'`), 'Start the life: playing');
    if (touch) check(await ev('window.__fs') >= 1, 'Start asks for fullscreen on a touch device');
    else check(await ev('window.__fs') === 0, 'no fullscreen asked for with a mouse');
    await ev(`(async () => { if (document.fullscreenElement) await document.exitFullscreen(); return 1; })()`);
    await sleep(300);

    // a home: its play screen, every tab, a card, a Why? sheet, the menus
    const home = async (fx) => {
      await ev(`Cards.clear(); Tabs.close(); Game.continueLife(FIXTURES['${fx}']()); S.nextId = Math.max(S.nextId, 100); PauseMenu.set('bubbles', false);
        PauseMenu.set('autoPause', 'all'); Game.setSpeed(0); 'ok'`);
      // a weekday evening at 20:00, the hero at home (the fixture's own moment may be out)
      await ev(`(() => { const a = Cal.at(S.hour); let h = Cal.hourOf(a.y, a.m, a.d, 20); while (Cal.isWeekend(Cal.dayOfHour(h)) || h <= S.hour) h += 24;
        Cheats.fastForward(h - S.hour); Cards.clear(); S.events.open = null; S.events.queue = []; Game.cardIid = null; S.frac = 0.5; Clock.now(); Scene.frame(S, 0); return 1; })()`);
      await sleep(600);
      await ev(`Game.insetsAt = -1e9; 'ok'`);
      await sleep(400);
      const where = fx === 'dorm-2010' ? 'dorm' : 'house';
      await audit(where, { scene: true, wait: 300 });
      const tabs = await ev(`Tabs.list().map((d) => d.id)`);
      for (const id of tabs) {
        await press('#tabbar [data-tab="' + id + '"]');
        check(await ev(`Tabs.current === '${id}' && !document.getElementById('sheet').hidden`), where + ': the ' + id + ' tab opens from a tap');
        await audit(where + '-tab-' + id, { wait: 450 });
        // a long sheet scrolls inside, the page never
        const sc = await ev(`(() => { const b = document.querySelector('#sheet .sheetBody'); const o = b.scrollHeight > b.clientHeight + 4; if (o) b.scrollTop = b.scrollHeight;
          return { long: o, moved: b.scrollTop > 0, page: document.scrollingElement.scrollTop }; })()`);
        if (sc.long) check(sc.moved && !sc.page, where + ' ' + id + ': the sheet scrolls inside');
      }
      await ev(`Tabs.close(); 'ok'`);
      return where;
    };
    await home('dorm-2010');
    // a card
    await ev(`S.autopilot.on = false; Events.offer('max-snoring'); 'ok'`);
    check(await waitFor('Cards.isOpen()', 2500), 'a card opens: ' + await ev('JSON.stringify({ open: S.events.open && S.events.open.id, q: S.events.queue.length })'));
    await audit('card', { layered: true, wait: 500 });
    await sleep(await ev('CARD_ARM_MS'));
    await press('#cards .cardWrap:last-child button.choice:not([disabled])');
    check(await ev('!Cards.isOpen()'), 'the card answered by a tap');
    // a Why? sheet from a meter
    await press('#hud .meter');
    check(await ev('Why.isOpen()'), 'a meter opens its Why? sheet');
    await audit('why', { layered: true });
    await ev(`Why.close(); 'ok'`);
    // the pause menu, the Dictionary
    await press('#hud [data-menu]');
    check(await ev('PauseMenu.isOpen()'), '☰ opens the pause menu');
    await audit('pause', { layered: true });
    await ev(`PauseMenu.close(); 'ok'`);
    await press('#hud [data-dict]');
    check(await ev('Glossary.isOpen()'), '📖 opens the Dictionary');
    await audit('dict', { layered: true });
    await ev(`Glossary.close(); 'ok'`);
    // the shop, the assembly (a part dragged), the Codex
    await ev(`S.money.cash += 200000; Shop.open('gpu'); 'ok'`);
    await audit('shop', { layered: true, wait: 600 });
    await ev(`Shop.open('build'); 'ok'`);
    await audit('shop-build', { layered: true, wait: 500 });
    const box = await ev(`Shop.takeBuild('mid', true); S.computer.orders.forEach((o) => { o.arrives = S.hour; }); Computer.deliver(); Shop.close();
      S.computer.boxes.length ? S.computer.boxes[0].id : 'none'`);
    if (check(box !== 'none', 'a box delivered for the assembly')) {
      await ev(`AssemblyUI.open(${JSON.stringify(box)}); 'ok'`);
      await sleep(600);
      await audit('asm', { layered: true });
      const items = await ev(`AssemblyUI.items()`);
      const id = items && items[0];
      // the CPU goes in turned the right way: a tap turns it (ui/assembly.js)
      if (id && /^part:/.test(id) && (await ev(`(AssemblyUI.state().parts.find((e) => 'part:' + e.k === ${JSON.stringify(id)}) || {}).kind`)) === 'cpu') {
        for (let i = 0; i < 4 && (await ev(`AssemblyUI.state().rot`)) !== 0; i++) { const p = await ev(`AssemblyUI.where(${JSON.stringify(id)})`); await tapAt(p.x, p.y); }
      }
      const acc = id ? await ev(`AssemblyUI.accepts(${JSON.stringify(id)})`) : [];
      const from = id ? await ev(`AssemblyUI.where(${JSON.stringify(id)})`) : null, to = acc && acc[0] ? await ev(`AssemblyUI.where(${JSON.stringify(acc[0])})`) : null;
      if (check(from && to, 'the assembly: a tray item and its place (' + id + ' → ' + (acc && acc[0]) + ')')) {
        const input = async (type, x, y) => {
          if (touch) await send('Input.dispatchTouchEvent', { type: { down: 'touchStart', move: 'touchMove', up: 'touchEnd' }[type], touchPoints: type === 'up' ? [] : [{ x, y }] });
          else await send('Input.dispatchMouseEvent', { type: { down: 'mousePressed', move: 'mouseMoved', up: 'mouseReleased' }[type], x, y, button: 'left', buttons: type === 'up' ? 0 : 1, clickCount: 1 });
        };
        if (!touch) await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: from.x, y: from.y });
        await input('down', from.x, from.y);
        for (let i = 1; i <= 8; i++) { await input('move', Math.round(from.x + (to.x - from.x) * i / 8), Math.round(from.y + (to.y - from.y) * i / 8)); await sleep(16); }
        await input('up', to.x, to.y);
        await sleep(300);
        const after = await ev(`AssemblyUI.items()`);
        check(after.indexOf(id) < 0, 'the assembly: ' + id + ' dragged into its place by ' + (touch ? 'touch' : 'the mouse'));
        await audit('asm-placed', { layered: true });
      }
      await ev(`AssemblyUI.close(); 'ok'`);
    }
    await ev(`CodexUI.open(); 'ok'`);
    await audit('codex', { layered: true, wait: 500 });
    await ev(`CodexUI.close(); 'ok'`);
    await errors('(the dorm)');

    // the house: the play screen, the tabs, the offer comparison
    await home('house-2038');
    await ev(`Cheats.run('offer'); 'ok'`);
    const offered = await waitFor('OfferCompare.isOpen() || Cards.isOpen()', 2500);
    if (!(await ev('OfferCompare.isOpen()')) && (await ev('S.career.offers.length'))) await ev(`Cards.clear(); OfferCompare.open(S.career.offers[S.career.offers.length - 1]); 'ok'`);
    if (check(offered && await ev('OfferCompare.isOpen()'), 'the offer comparison opens')) {
      await audit('offer', { layered: true, wait: 600 });
      await ev(`Cards.clear(); 'ok'`);
    }
    // the cursor hides in fullscreen with a mouse (the window fills the screen here: an F11 fullscreen)
    if (!touch) {
      await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 200, y: 300 });
      await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 210, y: 310 });
      await sleep((await ev('CURSOR_HIDE_MS')) + 400);
      check(await ev(`document.documentElement.classList.contains('cursor-hidden')`), 'the cursor hides in fullscreen when still');
      await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 260, y: 330 });
      await sleep(100);
      check(await ev(`!document.documentElement.classList.contains('cursor-hidden')`), 'the cursor shows again when the mouse moves');
    }
    await errors('(the house)');
    log('  safe-area insets by ' + safeHow);
  }

  log(fails.length ? '\n' + fails.length + ' failure(s):\n' + fails.join('\n') : '\nall passed');
  if (fails.length) throw new Error(fails.length + ' failure(s)');
};
