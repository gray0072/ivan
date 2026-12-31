'use strict';

// Vesper Drive — the frame of the screens: one screen at a time in #screen, one dialog at a time over it in #dialog (a second one
// waits in a queue), short messages in #toast. UI.define(name, def) with def = { html(data), after(root, data), acts, key(e),
// frame(dt), leave(), back } ; a press on [data-act="name"] calls acts.name(data-arg, element). `back` is what Esc and the pad's B do.
// The button marked data-default is pressed by Space and Enter. Arrows, Tab and the pad move the focus; a button with data-spend
// (it costs money or cannot be undone) needs a click, a tap, or two presses of the pad. Used by every file in ui/ and by game.js.

const UI = (() => {
  const screens = {};
  const $ = (id) => document.getElementById(id);
  let name = null, arg = null, dlg = null, dlgAt = 0;
  const queue = [];

  const esc = (s) => String(s === undefined || s === null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const layer = () => (dlg ? dlg.def : screens[name]);
  const rootNow = () => (dlg ? $('dialog') : $('screen'));

  function define(id, def) { screens[id] = def; }

  // ---------- the screen ----------
  function open(id, data) {
    if (!screens[id]) return false;
    dropDialogs();
    const old = screens[name];
    if (old && old.leave && name !== id) old.leave();
    name = id; arg = data;
    render();
    return true;
  }
  function render() {
    const root = $('screen'), def = screens[name];
    root.className = 'screen ' + (def ? 's-' + name : 's-none');
    root.hidden = !def;
    root.innerHTML = def ? def.html(arg) : '';
    root.scrollTop = 0;
    if (def && def.after) def.after(root, arg);
    document.documentElement.classList.toggle('screened', !!def);
  }
  // no screen: the city is free
  function close() {
    dropDialogs();
    const old = screens[name];
    if (old && old.leave) old.leave();
    name = null; arg = null;
    render();
  }

  // ---------- dialogs ----------
  // def: the same object as a screen, plus cls; wait = true puts it behind the open one instead of replacing it
  function dialog(def, data, wait) {
    if (dlg && wait) { queue.push([def, data]); return; }
    if (dlg && dlg.def.leave) dlg.def.leave();
    if (!dlg) dlgAt = performance.now();
    dlg = { def, arg: data };
    renderDialog();
  }
  function renderDialog() {
    const root = $('dialog');
    root.hidden = !dlg;
    if (!dlg) { root.innerHTML = ''; return; }
    root.className = 'dialog ' + (dlg.def.cls || '');
    root.innerHTML = '<div class="box" role="dialog" aria-modal="true">' + dlg.def.html(dlg.arg) + '</div>';
    if (dlg.def.after) dlg.def.after(root.firstChild, dlg.arg);
  }
  function closeDialog() {
    if (!dlg) return;
    const def = dlg.def;
    dlg = null;
    if (def.leave) def.leave();
    if (!dlg && queue.length) { const [d, a] = queue.shift(); dlg = { def: d, arg: a }; dlgAt = performance.now(); }
    renderDialog();
  }
  function dropDialogs() {
    queue.length = 0;
    if (dlg && dlg.def.leave) dlg.def.leave();
    dlg = null;
    renderDialog();
  }
  // a question before something that cannot be undone; the safe answer is the default
  function confirm(text, yes, then) {
    dialog({
      cls: 'small',
      html: () => '<p class="lead">' + esc(text) + '</p><div class="row end">' + btn('no', tr('Cancel'), { def: true }) + btn('yes', esc(yes), { cls: 'warn', spend: true }) + '</div>',
      acts: { no: closeDialog, yes: () => { closeDialog(); then(); } }, back: closeDialog
    });
  }

  // ---------- pieces of HTML used on many screens ----------
  // o: { cls, arg, def (the default button), glyph, title, off, spend, pressed }
  function btn(act, label, o = {}) {
    return '<button type="button" class="btn ' + (o.cls || '') + (label ? '' : ' icon') + '" data-act="' + act + '"' + (o.arg !== undefined ? ' data-arg="' + esc(o.arg) + '"' : '') +
      (o.def ? ' data-default' : '') + (o.spend ? ' data-spend' : '') + (o.off ? ' disabled' : '') + (o.pressed !== undefined ? ' aria-pressed="' + !!o.pressed + '"' : '') +
      (o.title ? ' title="' + esc(o.title) + '" aria-label="' + esc(o.title) + '"' : '') + '>' + (o.glyph ? Glyph.svg(o.glyph, o.size || 22) : '') + (label ? '<span>' + label + '</span>' : '') + '</button>';
  }
  // a row of choices, one of them on: seg('quality', [['low', 'Low'], …], now)
  function seg(act, list, now, label) {
    return '<div class="seg" role="group" aria-label="' + esc(label || '') + '">' + list.map(([v, t]) =>
      '<button type="button" data-act="' + act + '" data-arg="' + esc(v) + '" aria-pressed="' + (String(v) === String(now)) + '"><span>' + esc(t) + '</span></button>').join('') + '</div>';
  }
  const DIFF_NAMES = () => ({ easy: tr('Easy'), medium: tr('Medium'), hard: tr('Hard') });
  const DIFF_NOTES = () => ({
    easy: tr('Help with steering and braking, calmer rivals, 5 rewinds'), medium: tr('Light help, 2 rewinds'), hard: tr('No help, faster rivals, no rewind')
  });
  const difficulty = () => { const n = DIFF_NAMES(); return seg('difficulty', DIFFICULTIES.map((k) => [k, n[k]]), Save.data.difficulty, tr('Difficulty')); };
  const toggle = (act, on, glyph, label) => btn(act, esc(label) + ' <b class="state">' + (on ? tr('On') : tr('Off')) + '</b>', { cls: 'toggle', glyph, pressed: on });
  const sounds = () => toggle('sound', Save.data.sound === 'on', Save.data.sound === 'on' ? 'horn' : 'mute', tr('Sound')) + toggle('music', Save.data.music === 'on', 'note', tr('Music'));
  const credits = (n) => '<span class="credits"><b>' + count(n) + '</b> ' + tr('cr') + '</span>';
  // 14 735 → "14 735", 1 250 000 → "1.25 M"
  function count(n) {
    if (n >= 1e6) return I18N.num(n / 1e6, n >= 1e7 ? 1 : 2) + ' ' + tr('M');
    return String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '\u202f');
  }
  // 83.46 → "1:23.4"
  function time(s, digits = 1) {
    const k = Math.pow(10, digits), t = Math.floor(Math.max(0, s) * k + 1e-6), m = Math.floor(t / k / 60), r = t / k - m * 60;
    return m + ':' + I18N.num(r, digits).padStart(digits ? 3 + digits : 2, '0');
  }
  const clock = (h) => { const m = Math.floor((((h % 24) + 24) % 24) * 60 + 1e-6); return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };

  // ---------- messages ----------
  let toastTimer = 0;
  function toast(text, cls = '', seconds = 2.8) {
    const t = $('toast');
    t.textContent = text;
    t.className = 'toast ' + cls;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, seconds * 1000);
  }

  // ---------- presses ----------
  const COMMON = {
    sound() { Audio.set(Save.data.sound !== 'on'); refresh(true); },
    music() { Audio.setMusic(Save.data.music !== 'on'); refresh(true); },
    difficulty(d) { Save.data.difficulty = d; Save.write(); refresh(true); Flow.difficultyChanged(); },
    pause() { Flow.pause(); },
    close() { if (dlg) closeDialog(); else goBack(); }
  };
  function goBack() {
    const l = layer();
    if (!l || !l.back) return false;
    Audio.play('back');
    l.back();
    return true;
  }
  const target = (el) => (el && el.closest ? el.closest('[data-act]') : null);
  function press(b) {
    if (b.disabled) return;
    const inHud = !$('screen').contains(b) && !$('dialog').contains(b), l = inHud ? null : layer();
    if (dlg && !$('dialog').contains(b)) return;                    // what lies under a dialog waits
    const act = b.dataset.act, fn = (l && l.acts && l.acts[act]) || (inHud && HUD.acts[act]) || COMMON[act];
    if (!fn) return;
    Audio.play(b.dataset.snd || 'press');
    fn(b.dataset.arg, b);
  }
  // A finger presses when it goes up over the button where it came down: the browser gives no click for a finger that rested, slid a
  // little, or lies beside another one that steers. A dialog that has just come up takes no finger for a moment.
  const downs = new Map();
  let echo = null;                                                  // the last press of a finger: its own click is not a second one
  const same = (a, b) => a === b || (a.dataset.act === b.dataset.act && a.dataset.arg === b.dataset.arg);
  document.addEventListener('pointerdown', (e) => {
    focusShown(false);
    if (e.pointerType === 'mouse') return;
    const b = target(e.target);
    if (b) downs.set(e.pointerId, dlg && performance.now() - dlgAt < 250 ? null : b); else downs.delete(e.pointerId);
  }, true);
  document.addEventListener('pointercancel', (e) => { downs.delete(e.pointerId); }, true);
  document.addEventListener('pointerup', (e) => {
    if (!downs.has(e.pointerId)) return;
    const from = downs.get(e.pointerId);
    downs.delete(e.pointerId);
    echo = { t: e.timeStamp, x: e.clientX, y: e.clientY };
    const b = target(document.elementFromPoint(e.clientX, e.clientY));
    if (b && from && same(from, b)) press(b);
  });
  document.addEventListener('click', (e) => {
    if (e.detail && e.pointerType !== 'mouse' && echo) {
      const own = e.timeStamp - echo.t < 800 && Math.hypot(e.clientX - echo.x, e.clientY - echo.y) < 40;
      echo = null;
      if (own) { if (!e.target.closest('.langPick')) { e.preventDefault(); e.stopPropagation(); } return; }
    }
    const b = target(e.target);
    if (b) press(b);
  }, true);

  // ---------- the focus: arrows, Tab, the pad ----------
  let shown = false;                                                // the focus was moved on purpose: Enter presses it
  function focusShown(v) { shown = v; document.documentElement.classList.toggle('focusing', v); }
  const list = () => [...rootNow().querySelectorAll('button:not(:disabled), input')].filter((b) => b.offsetParent !== null);
  function focused() { const f = document.activeElement; return f && f !== document.body && rootNow().contains(f) ? f : null; }
  function start() { return rootNow().querySelector('[data-default]:not(:disabled)') || list()[0]; }
  function moveFocus(dx, dy) {
    const all = list();
    if (!all.length) return;
    const f = focused();
    if (!f || !shown) { const s = f || start(); if (s) { s.focus(); focusShown(true); s.scrollIntoView({ block: 'nearest' }); } if (!f) return; }
    const a = (f || start()).getBoundingClientRect(), ax = (a.left + a.right) / 2, ay = (a.top + a.bottom) / 2;
    let best = null, bd = 1e9;
    for (const b of all) {
      if (b === f) continue;
      const r = b.getBoundingClientRect(), x = (r.left + r.right) / 2 - ax, y = (r.top + r.bottom) / 2 - ay, along = x * dx + y * dy;
      // sideways it must be the same line, up and down the nearest one
      const gap = dx ? Math.max(0, Math.max(r.top, a.top) - Math.min(r.bottom, a.bottom)) : Math.max(0, Math.max(r.left, a.left) - Math.min(r.right, a.right));
      if (along < 4 || (dx && gap > 0)) continue;
      const d = along + gap * 2.5 + (dx ? Math.abs(y) : Math.abs(x) * 0.2);
      if (d < bd) { bd = d; best = b; }
    }
    if (best) { best.focus(); focusShown(true); best.scrollIntoView({ block: 'nearest' }); Audio.play('tick'); }
  }
  let armed = null, armedT = 0;
  function ok(byPad) {
    const f = shown ? focused() : null, b = f && f.nodeName === 'BUTTON' ? f : rootNow().querySelector('[data-default]');
    if (!b || b.disabled) return;
    if (b.dataset.spend !== undefined) {
      if (!byPad) { toast(tr('Click this button with the mouse'), 'warn'); return; }
      if (armed !== b) { disarm(); armed = b; armedT = SPEND_ARM; b.classList.add('armed'); Audio.play('tick'); toast(tr('Press again to confirm')); return; }
      disarm();
    }
    b.click();
  }
  function disarm() { if (armed) armed.classList.remove('armed'); armed = null; }

  function onKey(e) {
    const l = layer();
    if (!l) return false;
    if (e.target && /INPUT|TEXTAREA/.test(e.target.nodeName) && e.target.type !== 'range') {
      if (e.code !== 'Enter' && e.code !== 'Escape') return false;
      e.target.blur();
      return true;
    }
    if (l.key && l.key(e)) return true;
    if (e.code === 'Tab') { focusShown(true); return false; }
    const arrow = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.code];
    if (arrow) { if (e.target && e.target.type === 'range' && arrow[0]) return false; moveFocus(...arrow); return true; }
    if (e.code === 'Space' || e.code === 'Enter' || e.code === 'NumpadEnter') { if (!e.repeat) ok(false); return true; }
    if (e.code === 'Escape' || e.code === 'Backspace') { if (!e.repeat) goBack(); return true; }
    return false;
  }
  function frame(dt) {
    if (layer()) {
      const m = Input.menu(dt);
      if (m) { if (m.dx || m.dy) moveFocus(m.dx, m.dy); if (m.ok) ok(true); else if (m.back) goBack(); }
    }
    if (armed && ((armedT -= dt) <= 0 || !armed.isConnected || focused() !== armed)) disarm();
    if (screens[name] && screens[name].frame) screens[name].frame(dt);
    if (dlg && dlg.def.frame) dlg.def.frame(dt);
  }
  // draws again what is open (the language, a setting); the focus stays on the same button
  function refresh(keep) {
    const f = keep && focused(), key = f && f.dataset ? [f.dataset.act, f.dataset.arg] : null, root = rootNow(), top = root.scrollTop;
    const box = root.querySelector('.scroll'), at = box ? box.scrollTop : 0;
    if (name) render();
    if (dlg) renderDialog();
    rootNow().scrollTop = top;
    const nbox = rootNow().querySelector('.scroll');
    if (nbox) nbox.scrollTop = at;
    if (key) { const b = list().find((x) => x.dataset.act === key[0] && x.dataset.arg === key[1]); if (b) b.focus(); }
  }

  return {
    $, esc, define, open, close, dialog, closeDialog, confirm, btn, seg, toggle, difficulty, DIFF_NAMES, DIFF_NOTES, sounds, credits, count, time, clock, toast, onKey, frame, refresh,
    has: (id) => !!screens[id],
    def: (id) => screens[id],                                         // for the checks: a screen's own helpers
    press(act, a) { const l = layer(); ((l.acts && l.acts[act]) || COMMON[act])(a); },          // for the checks: an act without a finger
    get name() { return name; }, get data() { return arg; }, get hasDialog() { return !!dlg; }
  };
})();
const esc = UI.esc;

// a canvas that fills its box, sharp on a phone (at most 2 pixels per CSS pixel); returns { ctx, w, h } in CSS pixels
function fitCanvas(cv) {
  const dpr = Math.min(2, window.devicePixelRatio || 1), w = Math.max(1, cv.clientWidth), h = Math.max(1, cv.clientHeight);
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  const ctx = cv.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w, h };
}
