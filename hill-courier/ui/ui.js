'use strict';

// Hill Courier — the frame of the screens: one screen at a time in #screen, one dialog at a time over it in #dialog (a second
// one waits in a queue), short messages in #toast. A screen or a dialog is an object { html(arg), after(root, arg), acts, key(e),
// frame(dt), leave() }; a press on [data-act="name"] calls acts.name(data-arg, element). The button marked data-default is
// pressed by Space and Enter; a button with data-spend never is. Used by every file in ui/ and by game.js.

const UI = (() => {
  const screens = {};
  const $ = (id) => document.getElementById(id);
  let name = null, arg = null, dlg = null, dlgAt = 0;
  const queue = [];

  const esc = (s) => String(s === undefined || s === null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function define(id, def) { screens[id] = def; }

  function show(id, a) {
    closeAll();
    const old = screens[name];
    if (old && old.leave && name !== id) old.leave();
    name = id; arg = a;
    render();
  }
  function render() {
    const root = $('screen'), def = screens[name];
    root.className = 'screen ' + (def ? 's-' + name : 's-none');
    root.hidden = !def;
    root.innerHTML = def ? def.html(arg) : '';
    if (def && def.after) def.after(root, arg);
    Flow.changed(name);
  }

  // ---------- dialogs ----------
  // def: the same object as a screen, plus cls; wait = true puts it behind the open one instead of replacing it
  function dialog(def, a, wait) {
    if (dlg && wait) { queue.push([def, a]); return; }
    if (dlg && dlg.def.leave) dlg.def.leave();
    if (!dlg) dlgAt = performance.now();
    dlg = { def, arg: a };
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
  function close() {
    if (!dlg) return;
    const def = dlg.def;
    dlg = null;
    if (def.leave) def.leave();
    if (!dlg && queue.length) { const [d, a] = queue.shift(); dlg = { def: d, arg: a }; }
    renderDialog();
  }
  function closeAll() {
    queue.length = 0;
    if (dlg && dlg.def.leave) dlg.def.leave();
    dlg = null;
    renderDialog();
  }
  function confirm(text, yes, then) {
    const back = dlg;
    dialog({
      cls: 'small',
      html: () => '<p class="big">' + esc(text) + '</p><div class="row end">' + btn('no', tr('No, stay'), { def: true }) + btn('yes', esc(yes), { cls: 'red' }) + '</div>',
      acts: { no: () => { if (back) { dlg = back; renderDialog(); } else close(); }, yes: () => { close(); then(); } },
      key: (e) => { if (e.code === 'Escape') { dlg.def.acts.no(); return true; } return false; }
    });
  }

  // ---------- pieces of HTML used on many screens ----------
  // o: { cls, arg, def (the default button), glyph, title, off, spend }
  function btn(act, label, o = {}) {
    return '<button type="button" class="btn ' + (o.cls || '') + (label ? '' : ' icon') + '" data-act="' + act + '"' + (o.arg !== undefined ? ' data-arg="' + esc(o.arg) + '"' : '') +
      (o.def ? ' data-default' : '') + (o.spend ? ' data-spend' : '') + (o.off ? ' disabled' : '') + (o.title ? ' title="' + esc(o.title) + '" aria-label="' + esc(o.title) + '"' : '') + '>' +
      (o.glyph ? Glyph.svg(o.glyph, o.size || 24) : '') + (label ? '<span>' + label + '</span>' : '') + '</button>';
  }
  const DIFF_NAMES = () => ({ easy: tr('Easy'), medium: tr('Medium'), hard: tr('Hard') });
  // the three difficulties; a press is handled here and told to Flow
  function difficulty() {
    const n = DIFF_NAMES(), d = Save.data.difficulty;
    return '<div class="seg" role="group" aria-label="' + esc(tr('Difficulty')) + '">' + DIFFICULTIES.map((k) =>
      '<button type="button" data-diff="' + k + '" aria-pressed="' + (d === k) + '">' + n[k] + '</button>').join('') + '</div>';
  }
  function sounds() {
    return '<button type="button" class="btn toggle" data-act="sound" aria-pressed="' + Save.data.sound + '">' + Glyph.svg('horn', 22) + '<span>' + (Save.data.sound ? tr('Sound: on') : tr('Sound: off')) + '</span></button>' +
      '<button type="button" class="btn toggle" data-act="music" aria-pressed="' + Save.data.music + '">' + Glyph.svg('note', 22) + '<span>' + (Save.data.music ? tr('Music: on') : tr('Music: off')) + '</span></button>';
  }
  const coins = (n) => '<span class="coins">' + Glyph.svg('coin', 20) + '<b>' + n + '</b></span>';
  const stars = (list, size = 20) => '<span class="stars">' + list.map((s) => Glyph.svg(s ? 'star' : 'starOff', size)).join('') + '</span>';
  const cargoIcons = (kinds, size = 26) => kinds.map((k) => '<span class="cg" title="' + esc(tr(CARGO_TEXT[k] || k)) + '">' + Pic.cargo(k, size) + '</span>').join('');
  function time(s) {
    const t = Math.max(0, s);
    return Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
  }
  function say(who, text, cls = '') {
    const p = STORY.people[who];
    return '<div class="say ' + cls + '">' + Faces.svg(who, 52) + '<div><b>' + esc(tr(p.name)) + '</b><p>' + esc(text) + '</p></div></div>';
  }

  // ---------- messages ----------
  let toastTimer = 0;
  function toast(text, cls = '') {
    const t = $('toast');
    t.textContent = text;
    t.className = 'toast ' + cls;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, 2600);
  }

  // ---------- presses and keys ----------
  const COMMON = {
    sound() { Sound.set(!Save.data.sound); refreshToggles(); },
    music() { Sound.setMusic(!Save.data.music); refreshToggles(); },
    pause() { Flow.pause(); },
    leaveTest() { Flow.toGarage(); },
    swap() { Flow.swap(); },
    giveUp() { Flow.giveUp(); },
    close() { close(); }
  };
  function refreshToggles() {
    document.querySelectorAll('[data-act="sound"]').forEach((b) => { b.setAttribute('aria-pressed', Save.data.sound); b.querySelector('span').textContent = Save.data.sound ? tr('Sound: on') : tr('Sound: off'); });
    document.querySelectorAll('[data-act="music"]').forEach((b) => { b.setAttribute('aria-pressed', Save.data.music); b.querySelector('span').textContent = Save.data.music ? tr('Music: on') : tr('Music: off'); });
  }
  // what lies under a press: a level, or a button with an act
  const target = (el) => (el && el.closest ? el.closest('[data-diff], [data-act]') : null);
  function press(b) {
    if (b.disabled) return;
    if (b.dataset.diff) {
      Save.data.difficulty = b.dataset.diff;
      Save.write();
      b.parentNode.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      Sound.play('tick');
      Flow.difficultyChanged();
      return;
    }
    const act = b.dataset.act, layer = dlg && $('dialog').contains(b) ? dlg.def : screens[name];
    const fn = (layer && layer.acts && layer.acts[act]) || COMMON[act];
    if (!fn) return;
    Sound.play(b.dataset.snd || 'press');
    fn(b.dataset.arg, b);
  }
  // A finger presses when it goes up over the button where it came down. The browser's own "click" is not used for it: it gives none
  // when the finger stayed for half a second or slid a little, and none when the button was drawn anew meanwhile, so a press was
  // lost now and then. A scroll ends in pointercancel and presses nothing. The mouse and the keys still come as a click.
  // A dialog that has just come up takes no finger for a moment: it may have been meant for a pedal.
  const downs = new Map();                     // pointerId -> what the finger came down on
  let echo = null;                             // the last press of a finger: the click that follows it at the same place is not a second one
  const same = (a, b) => a === b || (a.dataset.act === b.dataset.act && a.dataset.arg === b.dataset.arg && a.dataset.diff === b.dataset.diff);
  document.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') return;
    const b = target(e.target);
    if (b) downs.set(e.pointerId, dlg && dlg.def.sudden && performance.now() - dlgAt < 280 ? null : b); else downs.delete(e.pointerId);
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
      if (own) { e.preventDefault(); e.stopPropagation(); return; }
    }
    const b = target(e.target);
    if (b) press(b);
  }, true);
  // a finger that rests on a button is not a wish for a menu
  document.addEventListener('contextmenu', (e) => { if (e.pointerType !== 'mouse' && isCoarsePointer) e.preventDefault(); });

  // Space and Enter press the default button; the focused one only when it was reached with Tab (a click leaves its focus behind)
  let tabbed = false;
  document.addEventListener('pointerdown', () => { tabbed = false; }, true);

  function onKey(e) {
    if (e.code === 'Tab') tabbed = true;
    const layer = dlg ? dlg.def : screens[name];
    if (!layer) return false;
    if (e.target && /INPUT|TEXTAREA/.test(e.target.nodeName)) {
      if (e.code !== 'Enter' && e.code !== 'Escape') return true;
      e.target.blur();
    }
    if (layer.key && layer.key(e)) return true;
    if (e.code === 'Space' || e.code === 'Enter' || e.code === 'NumpadEnter') {
      if (e.repeat) return true;
      const root = dlg ? $('dialog') : $('screen');
      const f = document.activeElement;
      const own = tabbed && f && f !== document.body && root.contains(f) && f.nodeName === 'BUTTON' && f.dataset.spend === undefined;
      const b = own ? f : root.querySelector('[data-default]');
      if (b && !b.disabled) b.click();
      return true;
    }
    if (e.code === 'Escape' && dlg && dlg.def.acts && dlg.def.acts.close !== false) { close(); return true; }
    return false;
  }
  function frame(dt) {
    if (screens[name] && screens[name].frame) screens[name].frame(dt);
    if (dlg && dlg.def.frame) dlg.def.frame(dt);
  }
  function resized() { if (screens[name] && screens[name].resize) screens[name].resize(); if (dlg) renderDialog(); }
  // after a change of the language
  function refresh() { if (name) render(); if (dlg) renderDialog(); }

  return {
    $, esc, define, show, dialog, close, closeAll, confirm, btn, difficulty, sounds, coins, stars, cargoIcons, time, say, toast, onKey, frame, refresh, resized,
    press(act, a) { const l = dlg ? dlg.def : screens[name]; l.acts[act](a); },       // for the checks: an act without a finger
    get name() { return name; }, get arg() { return arg; }, get hasDialog() { return !!dlg; }, get dialogDef() { return dlg && dlg.def; }
  };
})();

// a canvas that fills its box, sharp on a phone (at most 2 pixels per CSS pixel); returns { ctx, w, h } in CSS pixels
function fitCanvas(cv) {
  const r = cv.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  const ctx = cv.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w, h };
}
const esc = UI.esc;
