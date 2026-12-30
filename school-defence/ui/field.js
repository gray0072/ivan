'use strict';

// School Defence — the fingers and the mouse on the yard (SPEC › Controls). With a card or a teacher picked, the finger
// shows the place and letting go does it; a post card can also be dragged from the bar. With nothing picked: a zombie
// takes the tap (a stone; held: stones at the zombie nearest to the finger), then a post (its card), then a barricade
// (repair), then a free cell (the cards jump); no tap stays without an answer. A zombie is a zombie with a card picked, too:
// the stone flies, and a card that has built something goes back into the bar. A boss is a zombie wherever it is drawn, over
// the posts of other lanes too; on the last morning no tap opens a card: each one is a dose for somebody (View.zombieToCure). Every finger is followed on its own, so one can hold on to the zombies while another builds.

const Field = (() => {
  const DRAG = 12;                       // px a finger moves before a card is dragged
  const ON_POST = 1, ON_POST_LOW = 0.82; // px round a zombie, and the share of the cell where heads of the next lane count
  const LOOK = 0.1;                      // s between two looks at what is under the mouse
  let look = 0;
  const SKIP_CALM = 700;                 // ms without a tap before one that skips the last picture of day 30
  const fingers = new Map();             // pointerId → { x, y, act: 'place' | 'throw' | 'tap', post }
  let drag = null, dragged = false, waiting = null, mouse = null, node = null;
  const battle = () => Flow.screen === 'battle' && !!S && !S.result;

  // the point where a post or an ability would land
  function hover(x, y) {
    const pk = Bar.picked;
    if (!pk) { View.mark.hover = null; return; }
    if (pk.teacher) { View.mark.hover = View.laneXAtPx(x, y); return; }
    const c = View.cellAtPx(x, y);
    View.mark.hover = c ? { lane: c.lane, x: c.col + 0.5 } : null;
  }
  function place(x, y) {
    const pk = Bar.picked;
    if (pk.teacher) {
      const p = View.laneXAtPx(x, y);
      if (!p) { Bar.cancel(); return; }
      if (!Notify.why(useTeacher(pk.teacher, p.lane, p.x))) Bar.cancel();
      return;
    }
    const c = View.cellAtPx(x, y);
    if (!c) { Bar.cancel(); return; }
    const r = build(pk.post, c.lane, c.col);
    if (Notify.why(r)) { View.mark.hover = null; return; }
    // the card stays picked for a row of posts, as long as it can be paid; the first stone puts it back
    if (S.belt || !Bar.can(pk.i)) Bar.cancel(); else { pk.built = true; View.mark.hover = null; }
  }

  // ---------- stones ----------
  // what lies under a point: the zombie a tap would hit, and the post. In a crowd both are there. On a post that stands the
  // finger means the post, unless it is right on a zombie of the same lane or low in the cell, on a head of the lane below, or on the drawn body of a big one (render/bodies.js);
  // over a floor the zombie is meant, a little less easily than on the bare yard.
  function under(x, y) {
    const c = View.cellAtPx(x, y), solid = c ? postAt(c.lane, c.col) : null, post = solid || (c ? postAt(c.lane, c.col, true) : null);
    if (!solid) return { post, z: View.zombieAtPx(x, y, post ? TAP_BESIDE : TAP_RADIUS) };
    const r = View.cellRect(c.lane, c.col), low = (y - r.y) / r.h > ON_POST_LOW;
    return { post, z: View.zombieAtPx(x, y, ON_POST, low ? null : c.lane) };
  }
  // a tap made while the hero picks up the next stone is not lost
  function stone(z) { Marks.meantFor(z); waiting = throwStone(z.id).ok ? null : { id: z.id, left: STONE_WAIT }; }

  let tapAt = 0;
  function start(e) {
    // the town is well and waves: a tap goes on, but not the last ones of those that threw the doses
    const calm = performance.now() - tapAt > SKIP_CALM;
    tapAt = performance.now();
    if (S && S.result && calm && Flow.skipEnd()) { e.preventDefault(); return; }
    if (!battle() || (e.pointerType === 'mouse' && e.button !== 0)) return;
    e.preventDefault();
    const x = e.clientX, y = e.clientY, pk = Bar.picked, f = { x, y, act: 'tap', post: null };
    const u = S.curing && !pk ? { z: View.zombieToCure(x, y), post: null } : under(x, y);
    if (pk) {
      // the finger on a zombie means the zombie; beside one, where the card cannot be used anyway, too
      const c = View.cellAtPx(x, y), no = pk.post && u.z && (u.z === View.zombieAtPx(x, y, View.ON_ZOMBIE) || (!!POSTS[pk.post] && (!c || !canBuild(pk.post, c.lane, c.col).ok)));
      const busy = [...fingers.values()].some((g) => g.act === 'place');
      if (!no && !busy) { f.act = 'place'; hover(x, y); fingers.set(e.pointerId, f); return; }
      if (no && pk.built) Bar.cancel();
    }
    if (u.z) { f.act = 'throw'; stone(u.z); PostCard.hide(); } else f.post = u.post;
    fingers.set(e.pointerId, f);
  }
  function move(e) {
    if (drag && e.pointerId === drag.id) { dragMove(e); return; }
    if (e.pointerType === 'mouse') mouse = { x: e.clientX, y: e.clientY, on: e.target === node };
    if (!battle()) return;
    const f = fingers.get(e.pointerId);
    if (f) { f.x = e.clientX; f.y = e.clientY; if (f.act === 'place') hover(f.x, f.y); return; }
    if (e.pointerType === 'mouse' && Bar.picked) hover(e.clientX, e.clientY);
  }
  function end(e) {
    if (drag && e.pointerId === drag.id) { dragEnd(e); return; }
    const f = fingers.get(e.pointerId);
    if (!f) { if (e.type === 'pointerup') otherFinger(e); return; }
    fingers.delete(e.pointerId);
    if (!battle() || e.type === 'pointercancel') { if (f.act === 'place') View.mark.hover = null; return; }
    if (f.act === 'place') { if (Bar.picked) place(f.x, f.y); return; }
    if (f.act === 'throw') return;
    if (f.post) { if (S.posts.includes(f.post) && !S.curing) PostCard.show(f.post); return; }
    const lane = View.barricadeAtPx(f.x, f.y);
    if (lane !== null && S.lanes.includes(lane)) { Marks.tapped(f.x, f.y); Repairs.mend(lane); return; }
    if (PostCard.openId !== null) { PostCard.hide(); return; }
    Marks.tapped(f.x, f.y);
    const c = View.cellAtPx(f.x, f.y);
    if (c && c.col < BUILD_COLS && S.lanes.includes(c.lane) && !S.blocked[c.lane + ',' + c.col]) Bar.nudge(); else UiSounds.play('tap', { vol: 0.5 });
  }
  // the browser makes a click only of the first finger: the second one presses the buttons through here
  function otherFinger(e) {
    if (e.isPrimary || e.pointerType !== 'touch' || !e.target.closest) return;
    const b = e.target.closest('#bar button, #overYard button, #hud button');
    if (b && b.contains(document.elementFromPoint(e.clientX, e.clientY))) b.click();
  }

  // every frame of a day: the fingers that stay down, the tap that waits, what the mouse points at
  function tick(dt) {
    if (!battle()) { if (View.mark.aim) View.mark.aim = null; return; }
    if (waiting) {
      const z = S.zombies.find((q) => q.id === waiting.id);
      waiting.left -= dt;
      if (!z || zombieOut(z) || waiting.left < 0) waiting = null; else if (S.hero.reload <= 0) stone(z);
    }
    if (S.hero.reload <= 0) for (const f of fingers.values()) {
      if (f.act !== 'throw') continue;
      const z = S.curing ? View.zombieToCure(f.x, f.y) : View.zombieNear(f.x, f.y, HOLD_REACH);
      if (z) { throwStone(z.id); Marks.meantFor(z); Hints.did('hold'); break; }
    }
    // what the mouse points at is looked up ten times a second: a crowd takes a while
    if (!mouse || (look -= dt) > 0) return;
    look = LOOK;
    const pk = Bar.picked, u = !mouse.on || (pk && pk.teacher) ? null : pk ? { z: View.zombieAtPx(mouse.x, mouse.y, View.ON_ZOMBIE) } : under(mouse.x, mouse.y), cur = u && (u.z || u.post) ? 'pointer' : 'default';
    View.mark.aim = u && u.z ? u.z.id : null;
    if (pk && u && u.z && !fingers.size && !drag) View.mark.hover = null;
    if (node.style.cursor !== cur) node.style.cursor = cur;
  }

  // ---------- a card dragged onto the yard ----------
  function cardDown(e, i) {
    dragged = false;
    if ((e.pointerType === 'mouse' && e.button !== 0) || drag || !Bar.can(i)) return;
    drag = { id: e.pointerId, i, x: e.clientX, y: e.clientY, on: false };
    try { e.currentTarget.releasePointerCapture(e.pointerId); } catch (err) { /* it had none */ }
  }
  function dragMove(e) {
    if (!drag.on && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > DRAG && battle()) {
      drag.on = dragged = true;
      if (!Bar.picked || Bar.picked.i !== drag.i) Bar.choose(drag.i);
    }
    if (drag.on && Bar.picked) hover(e.clientX, e.clientY);
  }
  function dragEnd(e) {
    const d = drag;
    drag = null;
    if (!d.on) { if (e.type === 'pointerup') otherFinger(e); return; }
    if (Bar.picked && e.type !== 'pointercancel' && battle() && View.cellAtPx(e.clientX, e.clientY)) place(e.clientX, e.clientY);
    Bar.cancel();
    // the click that follows the drag of a mouse is not a tap on the card
    setTimeout(() => { dragged = false; }, 50);
  }

  // the listeners of the canvas: once more when render/ had to make a new one
  function attach(n) {
    const first = !node;
    node = n;
    node.addEventListener('pointerdown', start);
    node.addEventListener('touchstart', (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
    if (!first) return;
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
    window.addEventListener('contextmenu', (e) => { if (Input.inText(e)) return; e.preventDefault(); if (Flow.screen === 'battle') { Bar.cancel(); PostCard.hide(); } });
  }
  return { attach, tick, cardDown, wasDrag: () => dragged, release() { fingers.clear(); drag = null; waiting = null; if (View.mark) View.mark.aim = null; } };
})();
