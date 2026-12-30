'use strict';

// ============================================================
// Aeropilot — the manager of the screens (one at a time over the
// scene) and the pieces they share. A screen registers itself:
// Screens.<name> = { draw(arg) → element, back() }. UI.open(name,
// arg) shows it, UI.close() goes to the flight. Arrows move between
// the buttons, Enter and Space press the chosen one, else the one
// marked `default` (never one that spends), Esc goes back.
// ============================================================

const Screens = {};

// ---------- making elements ----------
// h('button.btn.main', { onclick }, 'text', element, …)
function h(spec, ...kids) {
  const [tag, ...cls] = spec.split('.');
  const el = document.createElement(tag);
  if (tag === 'button') el.type = 'button';
  if (cls.length) el.className = cls.join(' ');
  for (const k of kids) {
    if (k === null || k === undefined || k === false) continue;
    if (k instanceof Node) el.appendChild(k);
    else if (Array.isArray(k)) el.append(...k.filter(Boolean));
    else if (typeof k === 'object') {
      for (const [n, v] of Object.entries(k)) {
        if (n.startsWith('on')) el.addEventListener(n.slice(2), v);
        else if (v === true) el.setAttribute(n, '');
        else if (v !== false && v !== null && v !== undefined) el.setAttribute(n, v);
      }
    } else el.appendChild(document.createTextNode(String(k)));
  }
  return el;
}
// a drawing of ui/art.js
function pic(markup, cls) {
  const el = document.createElement('i');
  el.className = 'pic' + (cls ? ' ' + cls : '');
  el.innerHTML = markup;
  return el;
}

// ---------- texts used on several screens ----------
const Words = {
  // Intl knows which form a number takes in each language; the forms are written "a|b|c" in the tables
  plural(n, one, many) {
    const kind = new Intl.PluralRules(lang).select(n), forms = tr(n === 1 ? one : many, { n }).split('|');
    if (forms.length === 1) return forms[0];
    return forms[kind === 'one' ? 0 : kind === 'few' ? 1 : 2];
  },
  coins(n) { return Words.plural(n, '{n} coin', '{n} coins'); },
  clock(s) { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); },
  difficulty(d) { return d === 'easy' ? tr('Easy') : d === 'medium' ? tr('Medium') : tr('Hard'); },
  // what a level means, from its row of the table
  level(d) {
    const row = DIFFICULTY[d], hearts = Words.plural(row.hp, '{n} heart', '{n} hearts');
    const lives = row.lives === Infinity ? tr('crash as often as you like') : row.lives ? Words.plural(row.lives, 'you may crash once', 'you may crash {n} times') : tr('one crash and you start again');
    return hearts + ', ' + lives;
  },
  who(id) { return id === 'bolt' ? tr('Bolt') : id === 'baron' ? tr('Baron Puff') : id === 'kid' ? tr('Nils') : tr('Marta'); },
  goal(g) {
    if (g.text) return Mission.goalText(g, G.difficulty);
    if (g.type === 'time') return tr('Finish in {time}', { time: Words.clock(g.s * G.D.time) });
    if (g.type === 'damage') return g.n ? Words.plural(g.n, 'At most {n} hit', 'At most {n} hits') : tr('Not a scratch on the plane');
    if (g.type === 'pops') return Words.plural(g.n, 'Pop {n} balloon', 'Pop {n} balloons');
    if (g.type === 'landing') return g.grade === 'good' ? tr('Land softly') : tr('Make a perfect landing');
    return '';
  }
};

const UI = (() => {
  const root = document.getElementById('screens'), langPill = document.getElementById('langSwitch'), pillHome = langPill.parentNode;
  let name = null, arg = null, openedAt = 0, guard = 0, byKeys = false;

  function draw() {
    const el = Screens[name].draw(arg);
    el.classList.add('screen', 's-' + name);
    root.replaceChildren(el);
    // the switcher sits in the screen's own place for it, else in the corner
    (el.querySelector('.langSlot') || pillHome).appendChild(langPill);
    langPill.hidden = !Screens[name].lang;
    if (Screens[name].after) Screens[name].after(el, arg);
  }
  // `sudden`: it opens by itself, so a key or a quick tap still meant for the flight must not press its button
  function open(n, a, sudden) {
    if (name && name !== n && Screens[name].leave) Screens[name].leave();
    name = n; arg = a || {}; openedAt = performance.now(); guard = sudden ? MENU_KEY_GUARD_S * 1000 : 0; byKeys = false;
    document.body.dataset.screen = n;
    draw();
  }
  function close() {
    if (name && Screens[name].leave) Screens[name].leave();
    name = null;
    pillHome.appendChild(langPill);
    document.body.dataset.screen = '';
    root.replaceChildren();
    langPill.hidden = true;
  }
  // draws the screen again (a purchase, another language, a turned phone) and keeps the chosen button
  function redraw() {
    if (!name) return;
    const id = byKeys && document.activeElement && document.activeElement.dataset.id;
    draw();
    const el = id && document.querySelector(`#screens [data-id="${id}"], #langSwitch [data-id="${id}"]`);
    if (el) el.focus();
  }

  // ---------- the pieces ----------
  // main: the big yellow one; def: pressed by Space and Enter
  function button(text, onclick, o) {
    o = o || {};
    return h('button.btn' + (o.main ? '.main' : '') + (o.cls ? '.' + o.cls : ''), { 'data-id': o.id || null, 'data-default': !!o.def, disabled: !!o.disabled,
      onclick: () => { if (!o.quiet) Sounds.ui.tap(); onclick(); } }, o.pic ? pic(o.pic) : null, h('span', text), o.sub ? h('small', o.sub) : null);
  }
  // one of a few: a row of buttons, one pressed. list: [[value, text], …]
  function choice(id, list, value, pick) {
    return h('div.choice', { role: 'group' }, list.map(([v, text]) => h('button', { 'aria-pressed': String(v === value), 'data-id': id + '-' + v,
      onclick: () => { Sounds.ui.tap(); pick(v); } }, text)));
  }
  function difficulty(note) {
    return h('div.level', choice('level', DIFFICULTIES.map((d) => [d, Words.difficulty(d)]), Settings.get('difficulty'), (d) => { Flow.setDifficulty(d); redraw(); }),
      h('small', note || Words.level(Settings.get('difficulty'))));
  }
  function sound() {
    const yes = Settings.is('sound');
    return h('button.chip.soundBtn', { 'aria-pressed': String(yes), 'data-id': 'sound', onclick: () => { Snd.unlock(); Settings.toggle('sound'); Sounds.ui.tap(); redraw(); } },
      yes ? '🔊 ' : '🔇 ', yes ? tr('Sound: On') : tr('Sound: Off'));
  }
  function purse() { return h('span.purse', pic(Art.coin()), h('b#purse', String(Progress.data.coins))); }
  function starsOf(n, cls) { return h('span.stars' + (cls ? '.' + cls : ''), [0, 1, 2].map((i) => pic(Art.star(), i < n ? 'on' : ''))); }
  // the next thing to earn in the workshop: what it is and how far away; a tap leads to its card
  function nextBuy() {
    const u = Progress.nextUpgrade();
    if (!u) return null;
    const short = Progress.price(u) - Progress.data.coins;
    return h('button.chip.nextBuy' + (short <= 0 ? '.can' : ''), { 'data-id': 'nextbuy', onclick: () => { Sounds.ui.tap(); open('workshop', { from: name, arg, at: u.id }); } },
      pic(Screens.workshop.icon(u)), h('span', short <= 0 ? tr('You can buy: {what}', { what: Screens.workshop.name(u) }) : tr('{what}: {coins} to go', { what: Screens.workshop.name(u), coins: Words.coins(short) })));
  }
  // someone speaks: the portrait and the text beside it
  function speech(who, text) { return h('div.speech', pic(Art.who(who), 'face'), h('p', h('b', Words.who(who)), text)); }

  // ---------- the keyboard ----------
  const DIRS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  const buttons = () => [...document.querySelectorAll('#screens button, #langSwitch button')].filter((b) => !b.disabled && b.offsetParent !== null);
  // the nearest button that way; the ones in the same row or column first
  function towards(list, from, [dx, dy]) {
    const f = from.getBoundingClientRect(), fx = f.left + f.width / 2, fy = f.top + f.height / 2;
    let best = null, least = Infinity;
    for (const el of list) {
      if (el === from) continue;
      const b = el.getBoundingClientRect(), bx = b.left + b.width / 2 - fx, by = b.top + b.height / 2 - fy, along = bx * dx + by * dy;
      if (along <= 1) continue;
      const line = dx ? b.top < f.bottom && b.bottom > f.top : b.left < f.right && b.right > f.left;
      const score = along + 2 * Math.abs(bx * dy - by * dx) + (line ? 0 : 1e6);
      if (score < least) { least = score; best = el; }
    }
    return best;
  }
  addEventListener('keydown', (e) => {
    if (!name || e.altKey || e.ctrlKey || e.metaKey) return;
    const list = buttons(), chosen = byKeys && list.includes(document.activeElement) ? document.activeElement : null;
    const def = list.find((b) => 'default' in b.dataset);
    if (DIRS[e.code]) {
      e.preventDefault();
      const from = chosen || def || list[0], to = chosen ? towards(list, from, DIRS[e.code]) : towards(list, from, DIRS[e.code]) || from;
      byKeys = true;
      if (to) { to.focus(); to.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
    } else if (e.code === 'Space' || e.code === 'Enter' || e.code === 'NumpadEnter') {
      e.preventDefault();
      if (e.repeat || performance.now() - openedAt < guard) return;
      const b = chosen || def;
      if (b) b.click();
    } else if (e.code === 'Escape' || (e.code === 'KeyP' && name === 'pause')) {
      e.preventDefault();
      if (!e.repeat && Screens[name].back) Screens[name].back(arg);
    }
  });
  root.addEventListener('click', (e) => { if (performance.now() - openedAt < guard) { e.stopPropagation(); e.preventDefault(); } }, true);
  addEventListener('pointerdown', () => { byKeys = false; Snd.unlock(); }, true);
  addEventListener('keydown', () => Snd.unlock(), true);
  GameEvents.on('lang', redraw);
  let sizeT = 0;
  addEventListener('resize', () => { clearTimeout(sizeT); sizeT = setTimeout(redraw, 120); });

  return { open, close, redraw, button, choice, difficulty, sound, purse, starsOf, nextBuy, speech, get name() { return name; }, get arg() { return arg; } };
})();
