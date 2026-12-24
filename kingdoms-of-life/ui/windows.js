'use strict';

// Kingdoms of Life — one window at a time, a queue of small pop-ups, and toasts (docs/game-ui.md rules 11–12,
// spec/code.md › Screen and windows). UI.open(name, data) closes the open window first and shows the view
// UI.views[name](data) → { html, actions, cls } in #win (its body scrolls inside the panel, the close button stays in
// the corner; UI.refresh() keeps the scroll); a [data-act] button calls actions[act](button). UI.queue(p)
// shows a small card { html, btns, actions, id, onShow, onHide, ok } in #pop when no window is open, else waits (btns:
// buttons beside OK; onShow(box) / onHide(keep) tell a mentor's hint how long it was on screen; one id waits once). UI.toast(text, kind, onTap, key)
// shows a short line (TOAST_MS), at most TOAST_MAX at once (a routine one goes first when a new one comes); the same text,
// or the same key (the atlas' one line), only replaces it; with onTap the line is a button that leads to the place it
// talks about (docs/game-ui.md rule 5). Where: on the map at the bottom left beside the tool buttons, or under the HUD
// when the queued pop-up is there or the line would cover what UI.avoid() names (the selected Leader, game.js); while a
// window is open only a warning shows (over the window's head), the rest waits until it closes (rule 12). The start
// screen shows none (UI.clearToasts() drops them: the start screen, a new game). UI.hold(true) keeps the
// toasts and the queued pop-ups back while a battle is on screen (a new level reached in it, the week's window);
// UI.hold(false) shows them. UI.closeAll(true) closes what is open but keeps the queue. Space / Enter press the
// window's [data-default] button — always a safe one (rule 10) — else go back. A window opened with
// data.back = { name, data } returns there when it is closed (the close button, Esc, UI.back()): the assembly screen
// back to the colony or the Blueprint Book. A view's onClose runs when its window is closed (not when another window
// replaces it): the battle result leaves the battle field that way. A button of a pop-up closes the pop-up before its
// action runs.
// It emits uiOpen { name, data, refresh }, uiClose and toastShown { kind, key } (ui/sounds.js listens).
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
    // the map's toasts (all but warnings) wait under the window and show again when it closes
    if (!current) for (const el of [...$('toast').children]) {
      if (el.classList.contains('warn') || el.classList.contains('out')) continue;
      if (el.dataset.text) later.push([el.dataset.text, el._kind, el._onTap, el.dataset.key]);
      el.remove();
    }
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
    if (typeof Mentor !== 'undefined') Mentor.faces(win);
    GameEvents.emit('uiOpen', { name, data: data || {}, refresh: !!keepScroll });
  }

  function close() {
    const win = $('win');
    if (!current) return;
    win.hidden = true; win.innerHTML = '';
    setTimeout(placeToasts, 0);
    const was = current;
    current = null;
    GameEvents.emit('uiClose', {});
    if (was.onClose) was.onClose();
    setTimeout(flush, 0);
    // the toasts that waited for the window
    if (later.length) setTimeout(() => { if (current) return; for (const t of later.splice(0)) toast(t[0], t[1], t[2], t[3], t[4]); }, 0);
  }

  // closes the window and opens the one it was opened from (data.back), if any
  function back() {
    if (!current) { if (currentPop) hidePop(); return; }
    const b = current.back;
    if (b && views[b.name]) open(b.name, b.data); else close();
  }

  // a small card that waits until the screen is free
  // (a pop-up with an id waits only once: a second one with the same id is dropped while the first waits or shows)
  function queue(p) {
    if (p.id && (waiting.some((w) => w.id === p.id) || (currentPop && currentPop.id === p.id))) return;
    waiting.push(p); flush();
  }
  function flush() {
    if (current || currentPop || held || !waiting.length) return;
    const p = waiting.shift(), pop = $('pop');
    // (session 15d: `ok: { text, cls }` names the closing button and its look — the new blueprint's grey "Later" beside
    // its green "Assemble"; Space / Enter still press only this closing button)
    const ok = p.ok || {};
    pop.innerHTML = '<div class="popCard"><div class="popBody">' + p.html + '</div><div class="popBtns">' + (p.btns || '') + '<button class="' + (ok.cls || 'btn primary') + '" data-act="ok" data-default>' + (ok.text || tr('OK')) + '</button></div></div>';
    const acts = { ok: () => hidePop() };
    for (const k in p.actions || {}) acts[k] = (b) => { hidePop(); p.actions[k](b); };
    wire(pop, acts);
    pop.hidden = false;
    currentPop = p;
    placePop(); setTimeout(placePop, 0);   // again once a new game's HUD and tools are shown
    placeToasts();
    if (typeof Mentor !== 'undefined') Mentor.faces(pop);
    if (p.onShow) p.onShow(pop);
  }
  function hidePop(keep) {
    const pop = $('pop');
    if (currentPop && currentPop.onHide) currentPop.onHide(!!keep);
    pop.hidden = true; pop.innerHTML = '';
    if (keep && currentPop) waiting.unshift(currentPop);
    currentPop = null;
    if (!keep) setTimeout(flush, 0);
    setTimeout(placeToasts, 0);
  }

  let held = null;
  function hold(on) {
    if (on) {
      if (!held) held = [];
      // the toasts on screen wait too: none lies over the battle field's stacks (session 7c)
      for (const el of [...$('toast').children]) {
        if (el.classList.contains('out')) continue;
        if (el.dataset.text) held.push([el.dataset.text, el._kind, el._onTap, el.dataset.key]);
        el.remove();
      }
      return;
    }
    const list = held || [];
    held = null;
    for (const t of list) toast(t[0], t[1], t[2], t[3], t[4]);
    setTimeout(flush, 0);
  }
  // the toasts that wait for the open window to close (all but warnings), the newest TOAST_WAIT_MAX
  const later = [];
  const startShown = () => { const s = $('start'); return !!s && !s.hidden; };
  function toast(text, kind, onTap, key, btn) {
    if (startShown()) return;
    if (held) { held.push([text, kind, onTap, key, btn]); return; }
    if (current && kind !== 'warn') {
      for (let i = later.length - 1; i >= 0; i--) if (later[i][0] === text || (key && later[i][3] === key)) later.splice(i, 1);
      later.push([text, kind, onTap, key, btn]);
      while (later.length > TOAST_WAIT_MAX) later.shift();
      return;
    }
    const box = $('toast');
    for (const el of [...box.children]) if (el.dataset.text === text || (key && el.dataset.key === key)) el.remove();
    const el = document.createElement('div');
    el.className = 'toast ' + (kind || '') + (onTap ? ' tap' : '');
    el.dataset.text = text;
    el._kind = kind; el._onTap = onTap;
    if (key) el.dataset.key = key;
    // session 11b: a refusal's toast carries its one way out as a labelled button (`btn`), and stays longer
    el.innerHTML = btn && onTap ? '<span class="tText">' + text + '</span><span class="btn small primary toBtn">' + btn + ' →</span>' : text + (onTap ? ' <span class="toGo">→</span>' : '');
    if (btn) el.classList.add('way');
    if (onTap) el.addEventListener('click', () => { el.remove(); onTap(); });
    box.appendChild(el);
    GameEvents.emit('toastShown', { kind: kind || '', key: key || null });
    // too many: a routine line (no way to go, not a warning) goes first, else the oldest
    while (box.children.length > TOAST_MAX) {
      const kids = [...box.children];
      (kids.find((k) => k !== el && !k.classList.contains('tap') && !k.classList.contains('warn')) || kids[0]).remove();
    }
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 400); }, btn ? TOAST_WAY_MS : TOAST_MS);
    placeToasts();
  }
  // the pop-up stands at the bottom left; on a narrow screen (740 × 360) it would cover the Leader button of the tools:
  // then it rises above the tools when it fits under the HUD (and the tutorial line), else it gets narrower when that
  // leaves it room, else it rises with its text scrolling when POP_MIN_ROOM is left, else it stays
  function placePop() {
    const pop = $('pop'), tools = $('tools');
    if (!pop || pop.hidden) return;
    pop.style.bottom = pop.style.maxWidth = '';
    const card = pop.querySelector('.popCard');
    if (card) card.style.maxHeight = '';
    const bar = $('tutBar'), hud = $('hud');
    const under = bar && !bar.hidden ? bar.getBoundingClientRect().bottom : hud && !hud.hidden ? hud.getBoundingClientRect().bottom : 0;
    place(pop, tools, under);
    // still taller than the room under the HUD (the week's pop-up on a small phone): its text scrolls, the buttons stay
    const r = pop.getBoundingClientRect();
    if (card && r.top < under + 4) card.style.maxHeight = Math.max(120, Math.round(r.bottom - under - 6)) + 'px';
  }
  function place(pop, tools, under) {
    if (!tools || tools.hidden) return;
    const tb = tools.getBoundingClientRect(), r = pop.getBoundingClientRect();
    if (r.right <= tb.left - 4 || r.bottom <= tb.top - 4) return;
    const bottom = window.innerHeight - tb.top + 6;
    if (window.innerHeight - bottom - r.height >= under + 4) { pop.style.bottom = Math.round(bottom) + 'px'; return; }
    if (tb.left - 20 >= 280) { pop.style.maxWidth = Math.round(tb.left - 20) + 'px'; return; }
    // the tools grew (the layer button, session 10c): rise above them anyway when at least POP_MIN_ROOM px are left under
    // the HUD; placePop then makes the text scroll and the buttons stay
    if (window.innerHeight - bottom - under - 4 >= POP_MIN_ROOM) pop.style.bottom = Math.round(bottom) + 'px';
  }
  const POP_MIN_ROOM = 150;

  // where the toasts stand: over a window (its bottom), else bottom left beside the tools, else under the HUD
  let avoid = null;
  function placeToasts() {
    const box = $('toast');
    if (!box || !box.children.length) return;
    const W = window.innerWidth, H = window.innerHeight;
    box.classList.remove('top', 'over', 'wait', 'thru');
    box.style.top = box.style.maxWidth = '';
    box.style.left = '';
    if (current) {
      // over the window's head (its title), clear of the close button: its buttons below stay seen
      const pr = $('win').querySelector('.panel').getBoundingClientRect();
      box.classList.add('over');
      box.style.top = Math.round(pr.top + 8) + 'px';
      box.style.left = Math.round(pr.left + 10) + 'px';
      // (the town, session 7a: its top buttons — the advice line's, Colonies — stay seen: the toast ends left of them)
      const clear = [...$('win').querySelectorAll('.toastClear .btn')].map((b) => b.getBoundingClientRect()).filter((b) => b.width && b.top < pr.top + 100);
      const room = clear.length ? Math.min(...clear.map((b) => b.left)) - pr.left - 22 : Infinity;
      box.style.maxWidth = Math.max(200, Math.round(Math.min(pr.width - 80, room))) + 'px';
      // (session 11i: the window's body scrolled — a result read down to its chain — puts a button under the head: the
      // toast goes to the window's foot instead, where it covers no button)
      const under = (y) => [...$('win').querySelectorAll('.panel button')].some((b) => { const r = b.getBoundingClientRect(), t = box.getBoundingClientRect(); return r.width && !b.closest('.cardHead, .x') && r.left < t.right && r.right > t.left && r.top < t.bottom + y && r.bottom > t.top + y; });
      if (under(0)) { const dy = Math.round(pr.bottom - 8 - box.getBoundingClientRect().bottom); if (!under(dy)) box.style.top = Math.round(pr.top + 8 + dy) + 'px'; }
      return;
    }
    const tools = $('tools'), tb = tools && !tools.hidden ? tools.getBoundingClientRect() : null;
    box.style.maxWidth = Math.max(220, Math.min(460, (tb ? tb.left : W) - 22)) + 'px';
    const r = box.getBoundingClientRect(), hit = (a) => a && a.left < r.right && a.right > r.left && a.top < r.bottom && a.bottom > r.top;
    const pop = $('pop'), tooLow = tb && (tb.left - 22 < 220);
    const keep = avoid ? avoid() || [] : [];
    if ((pop && !pop.hidden) || tooLow || keep.some(hit)) {
      const bar = $('tutBar'), hud = $('hud');
      const under = bar && !bar.hidden ? bar.getBoundingClientRect().bottom : hud && !hud.hidden ? hud.getBoundingClientRect().bottom : 0;
      box.classList.add('top');
      box.style.top = Math.round(under + 6) + 'px';
      box.style.maxWidth = Math.min(560, W - 20) + 'px';
      // the pop-up stands at the bottom left: the toasts go to its right, or wait hidden while it is there
      if (pop && !pop.hidden) {
        const pr = pop.getBoundingClientRect();
        if (W - pr.right - 20 >= 200) {
          box.style.left = Math.round(pr.right + 10) + 'px';
          box.style.maxWidth = Math.min(460, W - pr.right - 20) + 'px';
        } else {
          const r2 = box.getBoundingClientRect();
          if (r2.bottom > pr.top) box.classList.add('wait');
        }
      }
      // session 14h: under the HUD it still lies over what the map must keep (the thing tapped first, its chip): the
      // taps go through the toasts to the map, but for a toast's own button (the second tap never opens the toast)
      const r3 = box.getBoundingClientRect();
      if (keep.some((a) => a.left < r3.right && a.right > r3.left && a.top < r3.bottom && a.bottom > r3.top)) box.classList.add('thru');
    }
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
    views, open, close, back, queue, toast, hold, pressDefault, refresh, placeToasts, placePop,
    // a toast with this key is on screen or waits (held in a battle, or for a window)
    hasToast: (key) => !!document.querySelector('#toast [data-key="' + key + '"]:not(.out)') || later.some((t) => t[3] === key) || !!(held && held.some((t) => t[3] === key)),
    // a function → the screen rects the toasts on the map should not cover (game.js: the selected Leader)
    set avoid(f) { avoid = f; },
    isOpen: () => !!current || !!currentPop, get name() { return current ? current.name : null; },
    closeAll(keepQueue) { close(); if (currentPop) hidePop(!!keepQueue); if (!keepQueue) waiting.length = 0; },
    // the toasts of a game go with it (to the start screen, a new game)
    clearToasts() { $('toast').innerHTML = ''; if (held) held = []; later.length = 0; }
  };
})();
