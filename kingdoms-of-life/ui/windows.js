'use strict';

// Kingdoms of Life — one window at a time, a queue of small pop-ups, and toasts (docs/game-ui.md rules 11–12,
// spec/code.md › Screen and windows). UI.open(name, data) closes the open window first and shows the view
// UI.views[name](data) → { html, actions, cls } in #win (its body scrolls inside the panel, the close button stays in
// the corner; UI.refresh() keeps the scroll); a [data-act] button calls actions[act](button). UI.queue(p)
// shows a small card { html, btns, actions } in #pop when no window is open, else waits (btns: buttons beside OK). UI.toast(text, kind, onTap) shows
// a short line at the bottom (TOAST_MS), at most three at once; the same text again only renews it; with onTap the
// line is a button that leads to the place it talks about (docs/game-ui.md rule 5). UI.hold(true) keeps the
// toasts and the queued pop-ups back while a battle is on screen (a new level reached in it, the week's window);
// UI.hold(false) shows them. UI.closeAll(true) closes what is open but keeps the queue. Space / Enter press the
// window's [data-default] button — always a safe one (rule 10) — else go back. A window opened with
// data.back = { name, data } returns there when it is closed (the close button, Esc, UI.back()): the assembly screen
// back to the colony or the Blueprint Book. A view's onClose runs when its window is closed (not when another window
// replaces it): the battle result leaves the battle field that way. A button of a pop-up closes the pop-up before its
// action runs.
// Used by every ui/ file and game.js.

const UI = (() => {
  const views = {};
  let current = null, currentPop = null;
  const waiting = [];
  const $ = (id) => document.getElementById(id);

  function wire(box, actions) {
    box.onclick = (e) => {
      const b = e.target.closest('[data-act]');
      if (!b || b.disabled || !box.contains(b)) return;
      const f = actions && actions[b.dataset.act];
      if (f) f(b); else if (b.dataset.act === 'close') close();
    };
  }

  function open(name, data, keepScroll) {
    const v = views[name] && views[name](data || {});
    if (!v) return;
    if (currentPop) hidePop(true);
    const win = $('win');
    win.className = 'win ' + (v.cls || '');
    // the close button stays in the panel's corner; the body scrolls inside the panel (a phone's short screen)
    const keep = keepScroll && current && current.name === name ? win.querySelector('.body') : null, top = keep ? keep.scrollTop : 0;
    win.innerHTML = '<div class="panel" role="dialog">' +
      '<button class="x" data-act="close" aria-label="' + tr('Close') + '">✕</button><div class="body">' + v.html + '</div></div>';
    if (top) win.querySelector('.body').scrollTop = top;
    wire(win, Object.assign({}, v.actions || {}, { close: back }));
    win.hidden = false;
    current = { name, data, back: data && data.back, onClose: v.onClose, refresh: () => open(name, data, true) };
    if (v.onOpen) v.onOpen(win);
    GameEvents.emit('uiOpen', { name });
  }

  function close() {
    const win = $('win');
    if (!current) return;
    win.hidden = true; win.innerHTML = '';
    const was = current;
    current = null;
    GameEvents.emit('uiClose', {});
    if (was.onClose) was.onClose();
    setTimeout(flush, 0);
  }

  // closes the window and opens the one it was opened from (data.back), if any
  function back() {
    if (!current) { if (currentPop) hidePop(); return; }
    const b = current.back;
    if (b && views[b.name]) open(b.name, b.data); else close();
  }

  // a small card that waits until the screen is free
  function queue(p) { waiting.push(p); flush(); }
  function flush() {
    if (current || currentPop || held || !waiting.length) return;
    const p = waiting.shift(), pop = $('pop');
    pop.innerHTML = '<div class="popCard">' + p.html + '<div class="popBtns">' + (p.btns || '') + '<button class="btn primary" data-act="ok" data-default>' + tr('OK') + '</button></div></div>';
    const acts = { ok: () => hidePop() };
    for (const k in p.actions || {}) acts[k] = (b) => { hidePop(); p.actions[k](b); };
    wire(pop, acts);
    pop.hidden = false;
    currentPop = p;
  }
  function hidePop(keep) {
    const pop = $('pop');
    pop.hidden = true; pop.innerHTML = '';
    if (keep && currentPop) waiting.unshift(currentPop);
    currentPop = null;
    if (!keep) setTimeout(flush, 0);
  }

  let held = null;
  function hold(on) {
    if (on) { if (!held) held = []; return; }
    const list = held || [];
    held = null;
    for (const t of list) toast(t[0], t[1], t[2]);
    setTimeout(flush, 0);
  }
  function toast(text, kind, onTap) {
    if (held) { held.push([text, kind, onTap]); return; }
    const box = $('toast');
    for (const el of box.children) if (el.dataset.text === text) { el.remove(); break; }
    const el = document.createElement('div');
    el.className = 'toast ' + (kind || '') + (onTap ? ' tap' : '');
    el.dataset.text = text;
    el.innerHTML = text + (onTap ? ' <span class="toGo">→</span>' : '');
    if (onTap) el.addEventListener('click', () => { el.remove(); onTap(); });
    box.appendChild(el);
    while (box.children.length > 3) box.firstChild.remove();
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 400); }, TOAST_MS);
  }

  // Space / Enter: the safe default button of what is on top
  function pressDefault() {
    const top = current ? $('win') : currentPop ? $('pop') : null;
    const b = top && top.querySelector('[data-default]:not([disabled])');
    if (b) { b.click(); return true; }
    if (current) { back(); return true; }
    return false;
  }

  function refresh() { if (current) current.refresh(); }

  return {
    views, open, close, back, queue, toast, hold, pressDefault, refresh,
    isOpen: () => !!current || !!currentPop, get name() { return current ? current.name : null; },
    closeAll(keepQueue) { close(); if (currentPop) hidePop(!!keepQueue); if (!keepQueue) waiting.length = 0; }
  };
})();
