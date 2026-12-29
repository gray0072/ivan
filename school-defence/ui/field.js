'use strict';

// School Defence — the fingers and the mouse on the yard (SPEC › Controls). With a card or a teacher picked, the finger
// shows the place and letting go does it; a post card can also be dragged from the bar. With nothing picked: a zombie
// takes the tap (a stone, held: stones at the zombie nearest to the finger), then a post (its card), then a barricade
// (repair). A long press on a post opens its card even when a zombie stands in front of it.

const Field = (() => {
  const LONG = 0.6, DRAG = 12;          // s, px
  let down = null, drag = null, dragged = false;
  const battle = () => Flow.screen === 'battle' && typeof S !== 'undefined' && S && typeof View !== 'undefined' && S.phase !== 'won' && S.phase !== 'lost';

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
    // the card stays picked while the next one can be paid: a row of posts is one tap each
    if (S.belt || !Bar.can(pk.i)) Bar.cancel(); else View.mark.hover = null;
  }
  function stone(x, y) { const z = View.zombieAtPx(x, y); if (z) throwStone(z.id); return z; }

  function start(e) {
    if (!battle() || (e.pointerType === 'mouse' && e.button !== 0) || down) return;
    e.preventDefault();
    const x = e.clientX, y = e.clientY;
    down = { id: e.pointerId, x, y, t: 0, z: null, post: null, long: false };
    if (Bar.picked) { down.placing = true; hover(x, y); return; }
    const c = View.cellAtPx(x, y);
    down.post = c ? postAt(c.lane, c.col) || postAt(c.lane, c.col, true) : null;
    down.z = stone(x, y);
  }
  function move(e) {
    if (drag && e.pointerId === drag.id) { dragMove(e); return; }
    if (!battle()) return;
    if (down && e.pointerId === down.id) { down.x = e.clientX; down.y = e.clientY; if (down.placing) hover(down.x, down.y); return; }
    if (e.pointerType === 'mouse' && Bar.picked) hover(e.clientX, e.clientY);
  }
  function end(e) {
    if (drag && e.pointerId === drag.id) { dragEnd(e); return; }
    if (!down || e.pointerId !== down.id) return;
    const d = down;
    down = null;
    if (!battle() || e.type === 'pointercancel') return;
    if (d.placing) { if (Bar.picked) place(d.x, d.y); return; }
    if (d.z || d.long) return;
    if (d.post) { PostCard.show(d.post); return; }
    const lane = View.barricadeAtPx(d.x, d.y);
    if (lane !== null && lane !== undefined) { const b = barricadeAt(lane); if (b && (b.broken || b.hp < b.hpMax)) Repairs.mend(lane); return; }
    PostCard.hide();
  }
  // every frame of a day: the finger that stays down
  function tick(dt) {
    if (!down || down.placing || !battle()) return;
    down.t += dt;
    if (down.post && down.t > LONG && !down.long && S.posts.includes(down.post)) { down.long = true; PostCard.show(down.post); }
    if (!down.long && down.z) stone(down.x, down.y);
  }

  // ---------- a card dragged onto the yard ----------
  function cardDown(e, i) {
    dragged = false;
    if ((e.pointerType === 'mouse' && e.button !== 0) || !Bar.can(i)) return;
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
    if (!d.on || !Bar.picked) return;
    if (e.type !== 'pointercancel' && battle() && View.cellAtPx(e.clientX, e.clientY)) place(e.clientX, e.clientY);
    Bar.cancel();
    // the click that follows the drag of a mouse is not a tap on the card
    setTimeout(() => { dragged = false; }, 50);
  }

  function attach(node) {
    node.addEventListener('pointerdown', start);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
    node.addEventListener('touchstart', (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
    window.addEventListener('contextmenu', (e) => { if (Input.inText(e)) return; e.preventDefault(); if (Flow.screen === 'battle') { Bar.cancel(); PostCard.hide(); } });
  }
  return { attach, tick, cardDown, wasDrag: () => dragged, release() { down = null; drag = null; } };
})();
