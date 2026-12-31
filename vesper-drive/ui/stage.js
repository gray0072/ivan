'use strict';

// Vesper Drive — a car to look at, in the box .mid of a screen: Viggo's garage in 3D (render/studio.js), or, when the device cannot draw it, the car
// from the side (ui/car-art.js). The room is drawn on the canvas of the city, exactly behind the box, so the car stands in the middle of what is free.
//   Stage.html() · Stage.show(root, build, part, hour) after every render · Stage.frame(dt) · Stage.leave() gives the memory back
// Used by ui/garage.js and ui/start.js.

const Stage = (() => {
  let box = null, shown = '', spin = null, broken = false;
  const room = () => !broken && typeof Studio !== 'undefined' && typeof Scene !== 'undefined' && !!Scene.renderer && !Scene.lost;
  const html = () => '<div class="mid">' + (room() ? '' : '<canvas class="stage"></canvas>') + '</div>';

  function flat(root, b) {
    const cv = root.querySelector('.stage');
    if (!cv || !cv.clientWidth) return;
    const { ctx, w, h } = fitCanvas(cv), g = ctx.createRadialGradient(w / 2, h * 0.35, 10, w / 2, h * 0.5, Math.max(w, h) * 0.7), S = CARS[b.car].size;
    g.addColorStop(0, '#3a4672'); g.addColorStop(1, '#0d1730'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1b2647'; ctx.fillRect(0, h * 0.72, w, h); ctx.fillStyle = 'rgba(255,182,72,.7)'; ctx.fillRect(0, h * 0.72, w, 2);
    CarArt.draw(ctx, b, w / 2, h * 0.82, Math.min(w * 0.9, h * 0.62 * S.l / S.h));
  }
  function hands(m) {
    m.addEventListener('pointerdown', (e) => { spin = [e.clientX, e.clientY]; try { m.setPointerCapture(e.pointerId); } catch (x) { /* the finger is gone already */ } });
    m.addEventListener('pointermove', (e) => { if (!spin) return; Studio.drag(e.clientX - spin[0], e.clientY - spin[1]); spin = [e.clientX, e.clientY]; });
    for (const n of ['pointerup', 'pointercancel']) m.addEventListener(n, () => { spin = null; });
  }
  function show(root, b, part = 'all', hour = 21) {
    box = root.querySelector('.mid');
    if (!box) return;
    if (!room()) { flat(root, b); return; }
    hands(box);
    // the car is made again only when it has changed; another part only sends the camera there
    const look = JSON.stringify([b.car, b.look, Math.round(hour)]), key = look + part;
    try { if (look !== shown.slice(0, look.length) || !Studio.car) Studio.show(null, b, { part, hour }); else if (key !== shown) Studio.part(part); } catch (e) { broken = true; shown = ''; console.warn('the garage in 3D: ' + e.message); UI.refresh(true); return; }
    shown = key;
  }
  function frame(dt) {
    if (!box || !box.isConnected || !room() || !Studio.car) return;
    const r = box.getBoundingClientRect(), R = Scene.renderer;
    if (r.width < 2 || r.height < 2) return;
    R.setViewport(r.left, innerHeight - r.bottom, r.width, r.height);
    Studio.frame(dt, { w: r.width, h: r.height });
  }
  function leave() {
    spin = null; box = null; shown = '';
    if (typeof Studio === 'undefined' || !Studio.car) return;
    Studio.hide();
    if (Car3D.tidy) Car3D.tidy();                                    // the shapes of parts that were only tried on
    Scene.resize(innerWidth, innerHeight);                           // the whole window belongs to the city again
  }
  return { html, show, frame, leave, room };
})();
