'use strict';

// Starglass — the windows (docs/game-ui.md): one at a time. A window opened from another one takes its place and gives it back
// when it closes; what the game wants to say waits in a queue until the screen is free. Used by every file of ui/.
//   UI.def(name, { title(a), html(a), on: { act(data, a, el) }, cls, must, drawn(root, a) })   a window; must = no Esc, no tap outside
//   UI.open(name, args) → Promise(result)   now · UI.queue(name, args) → Promise   when the screen is free
//   UI.close(result) · UI.refresh() · UI.clear() · UI.busy → is a window open · UI.toast(text) · UI.hold = true: the queue waits
// In a window: data-do = the act of `on` (after it the window is drawn again), data-safe = what Space, Enter and Esc press,
// data-spend = never pressed by a key.

const UI = (() => {
  const defs = {}, queue = [], under = [];
  let cur = null, hold = false;
  const root = () => document.getElementById('screens');

  function def(name, d) { defs[name] = d; }
  function show(w) { cur = w; draw(true); }
  function open(name, args = {}) {
    if (!defs[name]) throw new Error('no window ' + name);
    // the same window again: only its arguments change
    if (cur && cur.name === name) { Object.assign(cur.args, args); draw(); return cur.promise; }
    if (cur) { keep(); under.push(cur); }
    const w = { name, args, scroll: {} };
    w.promise = new Promise((r) => { w.done = r; });
    show(w);
    return w.promise;
  }
  function later(name, args = {}) {
    if (!cur && !hold && !queue.length) return open(name, args);
    return new Promise((r) => { queue.push({ name, args, r }); });
  }
  function next() {
    if (cur || hold || !queue.length) return;
    const q = queue.shift();
    open(q.name, q.args).then(q.r);
  }
  function close(result) {
    if (!cur) return;
    const w = cur;
    cur = null;
    if (under.length) show(under.pop()); else root().innerHTML = '';
    if (defs[w.name].closed) defs[w.name].closed(w.args);
    w.done(result);
    // whoever waits for this window goes first, then the queue
    setTimeout(next, 0);
    GameEvents.emit('window', { name: cur ? cur.name : null });
  }
  // everything away (a new game, back to the start); the waiting ones get no answer
  function clear() { queue.length = 0; under.length = 0; cur = null; root().innerHTML = ''; }
  function keep() { root().querySelectorAll('[data-scroll]').forEach((n) => { cur.scroll[n.dataset.scroll] = n.scrollTop; }); }

  function draw(first) {
    if (!cur) return;
    if (!first) keep();
    const d = defs[cur.name], a = cur.args, name = cur.name, title = d.title ? d.title(a) : '';
    root().innerHTML = '<div class="veil"><section class="win ' + (d.cls || '') + (first ? ' fresh' : '') + '" data-name="' + name + '" role="dialog" aria-modal="true" aria-label="' + esc(title || tr('Starglass')) + '" tabindex="-1">' +
      (title ? '<header><h2>' + esc(title) + '</h2>' + (d.head ? d.head(a) : '') + (d.must ? '' : '<button type="button" class="x" data-do="close" aria-label="' + esc(tr('Close')) + '">' + UiParts.icon('close') + '</button>') + '</header>' : '') +
      '<div class="body">' + d.html(a) + '</div></section></div>';
    const win = root().querySelector('.win');
    root().querySelectorAll('[data-scroll]').forEach((n) => { n.scrollTop = cur.scroll[n.dataset.scroll] || 0; });
    UiParts.paint(win);
    if (d.drawn) d.drawn(win, a, first);
    if (first) win.focus({ preventScroll: true });
    const flash = win.querySelector('.flash');
    if (flash) flash.scrollIntoView({ block: 'nearest' });
    if (first) GameEvents.emit('window', { name });
  }

  function act(el) {
    const w = cur, d = defs[w.name], what = el.dataset.do;
    if (what === 'close') { close(el.dataset.result); return; }
    if (what === 'go') { UiGo.run(JSON.parse(el.dataset.go)); return; }
    const f = d.on && d.on[what];
    if (!f) return;
    if (f(el.dataset, w.args, el) !== false && cur === w) draw();
  }

  function listen() {
    let downOn = null;
    root().addEventListener('pointerdown', (e) => { downOn = e.target; });
    root().addEventListener('click', (e) => {
      if (!cur) return;
      const el = e.target.closest('[data-do]');
      if (el) { if (el.getAttribute('aria-disabled') !== 'true') act(el); else if (el.title) toast(el.title, 'no'); return; }
      if (e.target.classList.contains('veil') && downOn === e.target && !defs[cur.name].must) close();
    });
    root().addEventListener('input', (e) => { const el = e.target.closest('[data-input]'); if (cur && el) defs[cur.name].on[el.dataset.input](el.dataset, cur.args, el); });
    // before the map and the battle see the key
    addEventListener('keydown', (e) => {
      if (!cur || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (!defs[cur.name].must) close(); else safe(); return; }
      if (e.key !== ' ' && e.key !== 'Enter') return;
      const f = document.activeElement;
      // a button reached with Tab may be pressed, unless it spends something
      if (f && f.matches && f.matches('.win button:focus-visible') && f.dataset.spend === undefined) return;
      e.preventDefault(); e.stopPropagation();
      if (!e.repeat) safe();
    }, true);
  }
  function safe() { const s = root().querySelector('[data-safe]'); if (s) s.click(); }

  // ---- short lines that need no answer: at most three, the same one is counted ----
  function toast(text, cls = '') {
    const box = document.getElementById('toasts');
    if (!box || !text) return;
    GameEvents.emit('toast', { kind: cls });
    const same = [...box.children].find((n) => n.dataset.text === text);
    if (same) { same.dataset.n = +same.dataset.n + 1; same.textContent = text + ' ×' + same.dataset.n; return; }
    while (box.children.length >= 3) box.firstChild.remove();
    const n = document.createElement('div');
    n.className = 'toast ' + cls; n.dataset.text = text; n.dataset.n = 1; n.textContent = text;
    box.append(n);
    setTimeout(() => n.classList.add('gone'), TOAST_MS);
    setTimeout(() => n.remove(), TOAST_MS + 400);
  }

  return { def, open, queue: later, close, refresh: () => draw(), clear, toast, listen, defs,
    get busy() { return !!cur; }, get name() { return cur ? cur.name : null; }, get args() { return cur ? cur.args : null; }, get waiting() { return queue.length; },
    get hold() { return hold; }, set hold(v) { hold = v; if (!v) setTimeout(next, 0); } };
})();
