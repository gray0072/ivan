'use strict';

// School Defence — the building blocks of every screen: HTML helpers, the pictures (still ones by Art.iconEl, moving
// figures by Art.hero / Art.zombie), and makeScreen(), which turns { html, acts, after } into a screen with show(args) and
// hide(). A button says what it does by data-act="name"; the screen's acts.name(button) runs. A button that spends
// something carries data-spend: Space and Enter never press it (docs/game-ui.md rule 10). The default button of a screen
// carries data-default.

const Dom = {
  $: (id) => document.getElementById(id),
  esc: (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
  // the px of one rem: the whole page is scaled by the root font (styles.css)
  rem: () => parseFloat(getComputedStyle(document.documentElement).fontSize) || 16,
  name: () => Dom.esc(Prefs.progress.name),
  // a text of the data with the hero's name in it, safe to put into HTML
  text: (s, params) => Dom.esc(tr(s, Object.assign({ name: Prefs.progress.name }, params))),

  // a still picture of any id of Art.icon, `size` in rem
  art: (id, size, cls = '') => '<span class="art ' + cls + '" data-art="' + id + '" data-size="' + size + '" style="width:' + size + 'rem;height:' + size + 'rem"></span>',
  // a moving figure: kind 'hero' (id: boy | girl), 'zombie' (id: its kind) or 'post', w × h in rem
  fig: (kind, id, w, h, cls = '') => '<canvas class="fig ' + cls + '" data-fig="' + kind + '" data-id="' + id + '" data-w="' + w + '" data-h="' + h + '" style="width:' + w + 'rem;height:' + h + 'rem"></canvas>',
  stars: (n, of = 3) => { let s = ''; for (let i = 0; i < of; i++) s += '<span class="' + (i < n ? 'st on' : 'st') + '">★</span>'; return '<span class="stars">' + s + '</span>'; },
  btn(act, label, o = {}) {
    return '<button type="button" class="btn ' + (o.cls || '') + '" data-act="' + act + '"' + (o.def ? ' data-default' : '') + (o.spend ? ' data-spend' : '') +
      (o.arg !== undefined ? ' data-arg="' + Dom.esc(o.arg) + '"' : '') + (o.title ? ' title="' + Dom.esc(o.title) + '" aria-label="' + Dom.esc(o.title) + '"' : '') +
      (o.pressed !== undefined ? ' aria-pressed="' + !!o.pressed + '"' : '') + '>' + label + '</button>';
  },
  // a row of switches, one of them pressed: list = [[value, label], …]
  toggles: (act, list, now, cls = '') => '<div class="toggles ' + cls + '" role="group">' + list.map(([v, label]) => Dom.btn(act, label, { arg: v, pressed: v === now, cls: 'tog' })).join('') + '</div>',
  difficulty: () => Dom.toggles('difficulty', [['easy', tr('Easy')], ['medium', tr('Medium')], ['hard', tr('Hard')]], Prefs.difficulty, 'diff'),
  difficultyLine: () => ({
    easy: tr('Fewer and weaker zombies, more lives, stones stop them for longer.'),
    medium: tr('The town as it is: no gifts, no mercy.'),
    hard: tr('More and tougher zombies, fewer lives, and the first wave does not wait.')
  }[Prefs.difficulty]),
  sound: () => Dom.btn('sound', (Prefs.sound ? '🔊 ' : '🔇 ') + '<span>' + tr('Sound') + ': <b>' + (Prefs.sound ? tr('On') : tr('Off')) + '</b></span>', { cls: 'soft sndBtn', pressed: Prefs.sound }),

  // fills the pictures of a piece of the page that was just written
  paint(root) {
    const rem = Dom.rem();
    root.querySelectorAll('.art[data-art]').forEach((n) => {
      if (typeof Art === 'undefined' || n.dataset.done === n.dataset.art) return;
      n.dataset.done = n.dataset.art;
      n.textContent = '';
      const c = Art.iconEl(n.dataset.art, Math.round(+n.dataset.size * rem));
      if (c) { c.style.width = '100%'; c.style.height = '100%'; n.appendChild(c); }
    });
    Figures.collect(root);
  },
  // the acts every screen has
  common: {
    difficulty(b) { Prefs.difficulty = b.dataset.arg; Prefs.save(); Screens.refresh(); },
    sound() { Flow.setSound(!Prefs.sound); Screens.refresh(); }
  }
};

// The moving figures of the menus: canvases drawn 30 times a second while they are on the screen.
const Figures = (() => {
  let list = [], t = 0, wait = 0;
  // the gear of a zombie in its picture: the flags of the contract with everything still on
  const GEAR = {
    bucket: { bucket: true }, jumper: { pole: true }, sign: { sign: true }, floater: { balloon: true }, shouter: { megaphone: true },
    football: { helmet: true }, cart: { cart: true }, piggy: { rider: true }
  };
  // how far a zombie reaches to the left and to the right of its feet, art units: it stands in the middle of its picture,
  // and one wider than the picture is drawn smaller
  const SIDES = {
    walker: [-45, 24], runner: [-41, 23], bucket: [-45, 33], jumper: [-65, 29], sign: [-56, 26], piggy: [-39, 40], big: [-71, 39],
    floater: [-41, 36], rubber: [-45, 36], shouter: [-78, 30], football: [-44, 29], cart: [-84, 20], books: [-29, 52],
    strongman: [-76, 51], bus: [-127, 154], rockstar: [-100, 42], digger: [-123, 90], circus: [-119, 93], mayor: [-156, 122]
  };
  function collect(root) {
    list = list.filter((c) => c.isConnected);
    root.querySelectorAll('canvas.fig').forEach((c) => {
      if (list.includes(c)) return;
      const rem = Dom.rem(), k = Util.canvasScale(200, 200);
      c.width = Math.round(+c.dataset.w * rem * k); c.height = Math.round(+c.dataset.h * rem * k);
      list.push(c);
      draw(c);
    });
  }
  function draw(c) {
    if (typeof Art === 'undefined') return;
    const ctx = c.getContext('2d'), id = c.dataset.id, kind = c.dataset.fig;
    const boss = kind === 'zombie' && typeof ZOMBIES !== 'undefined' && ZOMBIES[id] && ZOMBIES[id].boss;
    // the height of the picture in art units: a hero is about 80, a zombie 95–120, a boss 150–220
    const tall = kind === 'hero' ? 104 : kind === 'post' ? 112 : boss ? 226 : id === 'floater' ? 170 : id === 'piggy' ? 150 : 132;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, c.width, c.height);
    const [l, r] = SIDES[id] || [0, 0], z = Math.min(c.height / tall, c.width / (tall * 0.72), c.width / (r - l + 4));
    ctx.setTransform(z, 0, 0, z, c.width / 2 - (l + r) / 2 * z, c.height - 6 * z);
    const s = t + (list.indexOf(c) % 5) * 0.37;
    if (kind === 'hero') Art.hero(ctx, { t: s, look: id, throw: 1, weapon: 'stone', aim: 0, mood: c.dataset.mood || 'calm' });
    else if (kind === 'post') Art.post(ctx, id, { t: s, level: +c.dataset.level || 1, mastery: null, shoot: 1, hp: 1, seed: 3, off: false, boost: false });
    else Art.zombie(ctx, id, { t: s, act: 'walk', k: 0, walk: (s * 0.7) % 1, seed: 7, hurt: 0, armour: 1, flags: GEAR[id] || {}, y: 0, boss: !!boss, phase: 1 });
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }
  // called every frame by the main loop
  function tick(dt) {
    t += dt; wait += dt;
    if (wait < 1 / 31 || !list.length) return;
    wait = 0;
    list = list.filter((c) => c.isConnected);
    for (const c of list) if (c.offsetParent !== null) draw(c);
  }
  return { collect, tick };
})();

// All screens by name. A screen lies in its <section id="…" class="screen"> of index.html.
const Screens = {
  all: {},
  // the one on top: the last opened that is still open
  stack: [],
  top() { return this.stack.length ? this.all[this.stack[this.stack.length - 1]] : null; },
  hideAll() { for (const n of this.stack.slice()) this.all[n].hide(); },
  refresh() { for (const n of this.stack) this.all[n].refresh(); }
};

// spec: { html(args) → string, acts: { name(button) }, after(root, args), back: 'act of Esc' }
function makeScreen(name, spec) {
  const scr = {
    name, spec, args: {},
    get root() { return Dom.$(name); },
    get open() { return !this.root.hidden; },
    show(args) {
      this.args = args || {};
      if (!Screens.stack.includes(name)) Screens.stack.push(name);
      this.root.hidden = false;
      this.root.classList.remove('in'); void this.root.offsetWidth; this.root.classList.add('in');
      this.refresh(true);
    },
    hide() {
      if (this.root.hidden) return;
      this.root.hidden = true;
      this.root.innerHTML = '';
      Screens.stack = Screens.stack.filter((n) => n !== name);
      if (spec.hidden) spec.hidden.call(this);
    },
    // writes the screen again with the state of now; what was scrolled stays scrolled
    refresh(first) {
      const root = this.root, was = first ? [] : [...root.querySelectorAll('.scroll')].map((n) => n.scrollTop);
      const focus = !first && document.activeElement && root.contains(document.activeElement) ? document.activeElement.dataset : null;
      root.innerHTML = spec.html.call(this, this.args);
      root.querySelectorAll('.scroll').forEach((n, i) => { if (was[i]) n.scrollTop = was[i]; });
      Dom.paint(root);
      if (spec.after) spec.after.call(this, root, this.args, !!first);
      if (focus && focus.act) {
        const b = [...root.querySelectorAll('[data-act="' + focus.act + '"]')].find((x) => x.dataset.arg === focus.arg);
        if (b) b.focus({ preventScroll: true });
      }
    },
    act(b) {
      const f = (spec.acts && spec.acts[b.dataset.act]) || Dom.common[b.dataset.act];
      if (!f) return;
      if (b.dataset.quiet === undefined) UiSounds.tap(b);
      f.call(this, b);
    }
  };
  Screens.all[name] = scr;
  return scr;
}

// one listener for every button of every screen, and for the languages
document.addEventListener('click', (e) => {
  const lang = e.target.closest && e.target.closest('button[data-lang]');
  if (lang) { UiSounds.tap(lang); I18N.set(lang.dataset.lang); return; }
  const b = e.target.closest && e.target.closest('[data-act]');
  if (!b || b.disabled) return;
  const sec = b.closest('.screen');
  if (sec && Screens.all[sec.id]) Screens.all[sec.id].act(b);
  // the mouse leaves no focus behind, so that Space cannot press the same button again
  if (e.detail > 0 && document.activeElement && document.activeElement.tagName === 'BUTTON') document.activeElement.blur();
});
I18N.onChange(() => { if (Prefs.progress) { Screens.refresh(); if (typeof Hud !== 'undefined') Hud.relabel(); } });
