'use strict';

// School Defence — the speech bubbles over the yard (SPEC › Humour): now and then a zombie mumbles something, and a teacher
// says a word when used. One at a time, at most one in EVERY seconds, each SHOW long, out of data/jokes.js. A bubble lies
// under every control (#overYard, the strip, the bar), takes no tap, and is gone at once when a control or a dialog comes
// where it stands. It follows its zombie by View.toPx (spec/contracts.md); without a render there are no bubbles.
// Runs by itself from the event 'dayStart' until the day is left; the time stands still on the pause.

const Bubbles = (() => {
  const SHOW = 2.5, EVERY = 15;                 // s: how long one stays, from one to the next at least
  const FIRST = [5, 12], NEXT = [20, 38];       // s: the first of a day, the next one of a zombie (a teacher needs only EVERY)
  const LOOK = 0.4, CHECK = 0.15;               // s: how often a zombie is looked for, how often the place is checked
  const HEAD = 1.3, BOSS_HEAD = 2.35;           // how high a head is above the feet, in cells
  const LIT = 0.6, X_MIN = 0.8, X_MAX = 8.7;    // where a zombie may speak: the light, cells
  const GAP = 9;                                // px between the head and the bubble: its tail
  let node = null, now = null, since = EVERY, wait = 0, before = 0, raf = 0, timer = 0;

  const between = ([a, b]) => a + Math.random() * (b - a);
  const alive = () => typeof S !== 'undefined' && S && typeof View !== 'undefined' && (Flow.screen === 'battle' || Flow.screen === 'pause');
  const inPlay = () => alive() && Flow.screen === 'battle' && S.phase !== 'won' && S.phase !== 'lost';
  function box() {
    if (!node) {
      node = document.createElement('div');
      node.id = 'bubble'; node.hidden = true;
      node.setAttribute('aria-hidden', 'true');
      node.appendChild(document.createElement('span'));      // the box moves, the span in it pops up
      document.body.appendChild(node);
    }
    return node;
  }
  function hide() { now = null; if (node) node.hidden = true; }

  // ---------- where it can stand ----------
  const hits = (a, b) => a.x < b.right && a.x + a.w > b.left && a.y < b.bottom && a.y + a.h > b.top;
  // everything that can be tapped or has to be read over the yard
  function covered(r) {
    for (const n of document.querySelectorAll('#overYard > *, #hint, #banner.on, #refusal.on')) if (!n.hidden && hits(r, n.getBoundingClientRect())) return true;
    return false;
  }
  // over the head, or beside it where the strip is too near; null: no room
  function placeOf(z, w, h) {
    const f = now.field, feet = View.toPx(z.lane, z.x), cell = View.cellRect(z.lane, 0).h;
    const top = feet.y - (z.boss ? BOSS_HEAD : HEAD) * cell - (z.y || 0) * cell, x0 = f.x + 6, x1 = f.x + f.w - 6;
    if (feet.x < x0 || feet.x > x1) return null;
    if (top - GAP - h >= f.y + 2) {
      const x = Util.clamp(feet.x - w / 2, x0, x1 - w);
      return { x, y: top - GAP - h, side: 'd', tail: Util.clamp(feet.x - x, 16, w - 16) };
    }
    const half = cell * (z.boss ? 1 : 0.42), y = Util.clamp(top + cell * 0.3 - h / 2, f.y + 3, f.y + f.h - h - 3);
    if (feet.x + half + GAP + w <= x1) return { x: feet.x + half + GAP, y, side: 'l' };
    if (feet.x - half - GAP - w >= x0) return { x: feet.x - half - GAP - w, y, side: 'r' };
    return null;
  }
  function placeOfTeacher(id, w, h) {
    const b = document.querySelector('#bar .teach[data-id="' + id + '"]');
    if (!b) return null;
    const r = b.getBoundingClientRect(), bar = Dom.$('bar').getBoundingClientRect(), mid = r.left + r.width / 2;
    const x = Util.clamp(mid - w / 2, 6, window.innerWidth - w - 6);
    return { x, y: Math.min(bar.top, r.top) - GAP - h - 3, side: 'd', tail: Util.clamp(mid - x, 16, w - 16) };
  }
  const place = () => (now.z ? placeOf(now.z, now.w, now.h) : placeOfTeacher(now.teacher, now.w, now.h));
  function put(p) {
    node.style.transform = 'translate(' + p.x.toFixed(1) + 'px,' + p.y.toFixed(1) + 'px)';
    if (node.dataset.side !== p.side) node.dataset.side = p.side;
    if (p.tail !== undefined) node.style.setProperty('--tail', Math.round(p.tail) + 'px');
  }

  // ---------- who speaks ----------
  const speaks = (z) => S.zombies.includes(z) && !zombieOut(z) && (typeof zombieVisible !== 'function' || zombieVisible(z));
  const canSpeak = (z) => speaks(z) && ['walk', 'bang', 'eat', 'stumble'].includes(z.act) && z.x > X_MIN && z.x < X_MAX && isLit(z.lane, z.x) >= LIT;
  // shows the text over the zombie or the teacher's button; false when there is no room for it
  function show(who, text) {
    if (!text) return false;
    const n = box(), was = now;
    n.firstChild.textContent = text;
    n.className = who.teacher ? 'teacher' : '';
    n.hidden = false;
    now = Object.assign({ left: SHOW, check: CHECK, field: Hud.field(), w: n.offsetWidth, h: n.offsetHeight }, who);
    const p = place();
    if (!p || covered({ x: p.x, y: p.y, w: now.w, h: now.h })) { hide(); return false; }
    now.p = p;
    put(p);
    n.firstChild.style.animation = 'none'; void n.offsetWidth; n.firstChild.style.animation = '';
    since = 0; wait = between(NEXT);
    if (!was) follow();
    return true;
  }
  const say = (z, text) => show({ z }, text || Jokes.pick('bubbles', z.kind));
  function teacher(id, text) { return !!document.querySelector('#bar .teach[data-id="' + id + '"]') && show({ teacher: id }, text || Jokes.pick('teachers', id)); }
  function lookFor() {
    const list = S.zombies.filter(canSpeak);
    // a line that found no room is not lost for the day: another zombie is tried at the next look
    if (list.length) say(list[Math.floor(Math.random() * list.length)]);
  }

  // ---------- the clock: slow while nobody speaks, every frame while a bubble follows its zombie ----------
  function step() {
    const t = performance.now(), dt = Math.min(0.5, (t - before) / 1000);
    before = t;
    if (!alive()) { stop(); return false; }
    if (!inPlay()) { if (S.phase === 'won' || S.phase === 'lost') hide(); return true; }
    since += dt;
    if (S.phase !== 'ready') wait -= dt;
    if (!now) return true;
    now.left -= dt; now.check -= dt;
    if (now.left <= 0 || (now.z && !speaks(now.z))) { hide(); return true; }
    // the button of a teacher does not move, a zombie does
    const p = now.z ? place() : now.p;
    if (!p) { hide(); return true; }
    if (now.check <= 0) { now.check = CHECK; now.field = Hud.field(); if (covered({ x: p.x, y: p.y, w: now.w, h: now.h })) { hide(); return true; } }
    put(p);
    return true;
  }
  function follow() { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { if (now && step() && now) follow(); }); }
  function look() { if (!now && !step()) return; if (!now && inPlay() && wait <= 0 && since >= EVERY) lookFor(); }
  function stop() { hide(); clearInterval(timer); timer = 0; cancelAnimationFrame(raf); }
  function start() { stop(); since = EVERY; wait = between(FIRST); before = performance.now(); timer = setInterval(look, LOOK * 1000); }

  GameEvents.on('dayStart', start);
  GameEvents.on('teacher', (d) => { if (inPlay() && since >= EVERY) teacher(d.id); });
  return { say, teacher, hide, get now() { return now; }, get since() { return since; } };
})();
