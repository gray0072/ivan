'use strict';

// Vesper Drive — the photo mode, a door of the pause: the city stands still, the eye goes round the car, and the picture is saved as a file on this
// device. Nothing of the world or the save is written: the hour of the picture goes to the light only (view.hour in render/scene.js).
//   Flow.photo() opens it · Photo.look(view) before the picture: puts the camera, true while it is open · Photo.after(canvas) right behind the picture,
//   in the same task: collects the blur, and takes the picture when it was asked for
// The blur of the background costs nothing while the eye moves: when it rests, each frame is drawn from another point of a small lens and laid over the
// ones before it. The way of the eye: a line from the car outwards that ends before a wall, the ground, a roof (Photo.reach, tools/races-check.js tries it).

const Photo = (() => {
  let on = false, city = null, car = null, want = null, now = null, cap = 1e9, hour = 12, blur = false, layers = 0, still = 0, shoot = false, bare = false, last = '';
  const H = [], $ = (s) => document.querySelector('#screen ' + s), fingers = new Map();
  const fresh = () => ({ a: car.a + 0.65, p: 0.16, d: PHOTO.start, fov: PHOTO.fov[1], roll: 0 });

  // how far the eye may go from the car in this direction: metres to the first wall, slope or ceiling
  function reach(c, x, y, z, a, p, far, top) {
    const sx = Math.sin(a) * Math.cos(p), sy = Math.sin(p), sz = Math.cos(a) * Math.cos(p); let s = 0;
    for (;;) { const n = Math.min(far, s + PHOTO.step), X = x + sx * n, Y = y + sy * n, Z = z + sz * n; if (Y > top || City.hits(c, X, Z, Y, PHOTO.room, H) || City.ground(c, X, Z, Y).y > Y - PHOTO.over) return Math.max(0, s - PHOTO.step); s = n; if (n >= far) return far; }
  }
  // the roof over the car: a tunnel or a hall
  function ceiling(c, k) {
    const r = City.ground(c, k.x, k.z, k.y).road; let t = r >= 0 && c.roads[r].level === 'tunnel' ? k.y + PHOTO.tunnel : 1e9;
    for (const h of c.halls) { const dx = k.x - h.x, dz = k.z - h.z, s = Math.sin(h.a), q = Math.cos(h.a); if (Math.abs(dx * q - dz * s) < h.w / 2 + 3 && Math.abs(dx * s + dz * q) < h.d / 2 + 4) t = Math.min(t, h.y + h.h - 1); }
    return t;
  }
  // the nearest place to the wished one: in a narrow lane the eye goes higher until it is clear of the car
  function place(q) {
    const y = car.y + PHOTO.aim; let p = q.p, d = reach(city, car.x, y, car.z, q.a, p, q.d, cap); while (d < Math.min(q.d, PHOTO.dist[0]) && p < PHOTO.pitch[1]) { p = Math.min(PHOTO.pitch[1], p + 0.12); d = reach(city, car.x, y, car.z, q.a, p, q.d, cap); }
    return { d, p, x: car.x + Math.sin(q.a) * Math.cos(p) * d, y: y + Math.sin(p) * d, z: car.z + Math.cos(q.a) * Math.cos(p) * d };
  }
  const clamp = () => { want.p = Utils.clamp(want.p, ...PHOTO.pitch); want.d = Utils.clamp(want.d, ...PHOTO.dist); want.fov = Utils.clamp(want.fov, PHOTO.fov[0], PHOTO.fov[2]); want.roll = Utils.clamp(want.roll, -PHOTO.roll, PHOTO.roll); };

  function look(view) {
    view.hour = null; if (!on) return false; view.hour = hour; view.mode = view.cam = 'near';
    let moved = 0; for (const k in want) { const d = want[k] - now[k]; if (Math.abs(d) > 1e-4) { now[k] += d * 0.22; moved = 1; } }
    const e = place(now), key = [e.x, e.y, e.z, now.fov, now.roll, hour].map((v) => v.toFixed(3)).join(); if (key !== last) { last = key; moved = 1; } if (moved) { still = 0; clear(); } else still++;
    let x = e.x, y = e.y, z = e.z; const lens = blur && still > PHOTO.rest && layers < PHOTO.layers;
    if (lens) { const r = PHOTO.lens * Math.sqrt((layers + 0.5) / PHOTO.layers), t = layers * 2.39996, u = Math.cos(t) * r, v = Math.sin(t) * r; x += Math.cos(now.a) * u - Math.sin(now.a) * Math.sin(e.p) * v; y += Math.cos(e.p) * v; z += -Math.sin(now.a) * u - Math.cos(now.a) * Math.sin(e.p) * v; }
    Camera.look(x, y, z, car.x, car.y + PHOTO.aim, car.z, now.fov); if (Math.abs(now.roll) > 1e-3) Camera.eye.rotateZ(now.roll); return true;
  }
  function clear() { layers = 0; const c = $('.photoSum'); if (c) c.hidden = true; }
  function after(canvas) {
    if (!on) return;
    if (blur && still > PHOTO.rest && layers < PHOTO.layers) {
      const c = $('.photoSum'); if (c) { if (c.width !== canvas.width || c.height !== canvas.height) { c.width = canvas.width; c.height = canvas.height; } const g = c.getContext('2d'); g.globalAlpha = 1 / (layers + 1); g.drawImage(canvas, 0, 0); if (++layers > 3) c.hidden = false; }
    }
    if (shoot && (!blur || layers >= PHOTO.layers)) { shoot = false; take(blur ? $('.photoSum') : canvas); }
  }
  // a plain download; the picture never leaves the device
  function take(from) {
    const c = document.createElement('canvas'); c.width = from.width; c.height = from.height; c.getContext('2d').drawImage(from, 0, 0);
    c.toBlob((b) => { if (!b) { UI.toast(tr('The picture could not be saved'), 'warn'); return; } const a = document.createElement('a'), d = new Date(), n = (v) => String(v).padStart(2, '0'); a.download = 'vesper-drive-' + d.getFullYear() + n(d.getMonth() + 1) + n(d.getDate()) + '-' + n(d.getHours()) + n(d.getMinutes()) + n(d.getSeconds()) + '.png'; a.href = URL.createObjectURL(b); Photo.taken = { name: a.download, size: b.size, w: c.width, h: c.height }; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); UI.toast(tr('The picture is saved with your downloads')); }, 'image/png');
  }
  function start() { const w = Flow.world; city = w.city; car = w.player.car; on = true; want = fresh(); now = fresh(); cap = ceiling(city, car); hour = w.clock.hour; blur = bare = shoot = false; layers = still = 0; last = ''; fingers.clear(); }
  function stop() { on = false; city = car = null; fingers.clear(); Flow.eye(); }
  function hide(v) { bare = v; const p = $('.photoPage'); if (p) p.classList.toggle('bare', v); }

  // the hands: one finger or the mouse goes round, two fingers or the wheel nearer and farther
  function hands(m) {
    let moved = 0; const gap = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
    m.addEventListener('pointerdown', (e) => { fingers.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; try { m.setPointerCapture(e.pointerId); } catch (x) { /* the finger is gone already */ } });
    m.addEventListener('pointermove', (e) => {
      const f = fingers.get(e.pointerId); if (!f) return; const g = fingers.size === 2 ? gap() : 0, dx = e.clientX - f[0], dy = e.clientY - f[1]; f[0] = e.clientX; f[1] = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
      if (g) want.d *= g / Math.max(20, gap()); else { want.a -= dx * PHOTO.drag; want.p += dy * PHOTO.drag; } clamp();
    });
    for (const n of ['pointerup', 'pointercancel']) m.addEventListener(n, (e) => { if (fingers.delete(e.pointerId) && n === 'pointerup' && bare && moved < 8) hide(false); });
    m.addEventListener('wheel', (e) => { e.preventDefault(); want.d *= Math.exp(Math.sign(e.deltaY) * 0.09); clamp(); }, { passive: false });
  }
  const slider = (id, name, lo, hi, step, v, more = '') => '<label><span>' + name + more + '</span><input type="range" min="' + lo + '" max="' + hi + '" step="' + step + '" value="' + v + '" data-photo="' + id + '" aria-label="' + name + '"></label>';
  const hourText = () => UI.clock(hour), show = () => { const t = $('.photoHour'); if (t) t.textContent = hourText(); const S = { fov: PHOTO.fov[0] + PHOTO.fov[2] - want.fov, roll: want.roll, hour }; for (const i of document.querySelectorAll('#screen [data-photo]')) i.value = S[i.dataset.photo]; };
  UI.define('photo', {
    html: () => { if (!on) start(); return '<div class="photoPage' + (bare ? ' bare' : '') + '"><canvas class="photoSum" hidden></canvas><div class="photoArea"></div><div class="photoBar"><div class="photoSet">' + slider('fov', tr('Zoom'), PHOTO.fov[0], PHOTO.fov[2], 0.5, PHOTO.fov[0] + PHOTO.fov[2] - want.fov) + slider('roll', tr('Tilt'), -PHOTO.roll, PHOTO.roll, 0.01, want.roll) + slider('hour', tr('Hour'), 0, 23.95, 0.05, hour, ' <b class="photoHour">' + hourText() + '</b>') + '</div>' +
      '<div class="photoKeys">' + UI.btn('close', '', { glyph: 'back', title: tr('Back') }) + UI.toggle('blur', blur, 'eye', tr('Blur')) + UI.btn('bare', tr('Hide'), { glyph: 'close', title: tr('Hide the buttons, a tap brings them back') }) + UI.btn('take', tr('Save picture'), { cls: 'go', def: true, glyph: 'camera' }) + '</div></div>' + (Input.device === 'touch' ? '' : '<p class="photoHelp"><kbd>← ↑ ↓ →</kbd> ' + tr('round the car') + ' <kbd>W S</kbd> ' + tr('nearer, farther') + ' <kbd>+ −</kbd> ' + tr('Zoom') + ' <kbd>Q E</kbd> ' + tr('Tilt') + ' <kbd>H</kbd> ' + tr('Hide') + '</p>') + '</div>'; },
    after(root) { hands(root.querySelector('.photoArea')); root.querySelectorAll('[data-photo]').forEach((i) => i.addEventListener('input', () => { const k = i.dataset.photo; if (k === 'hour') { hour = +i.value; $('.photoHour').textContent = hourText(); } else want[k] = k === 'fov' ? PHOTO.fov[0] + PHOTO.fov[2] - i.value : +i.value; clamp(); })); },
    acts: { blur() { blur = !blur; clear(); still = 0; UI.refresh(true); }, bare: () => hide(true), take() { shoot = true; } },
    key(e) {
      const c = e.code, K = { ArrowLeft: ['a', -0.09], ArrowRight: ['a', 0.09], ArrowUp: ['p', 0.06], ArrowDown: ['p', -0.06], KeyA: ['a', -0.09], KeyD: ['a', 0.09], KeyQ: ['roll', 0.035], KeyE: ['roll', -0.035], Equal: ['fov', -2], NumpadAdd: ['fov', -2], Minus: ['fov', 2], NumpadSubtract: ['fov', 2] }[c];
      if (c === 'KeyH') { if (!e.repeat) hide(!bare); return true; }
      if (c === 'KeyW' || c === 'KeyS') { want.d *= c === 'KeyW' ? 0.93 : 1.075; clamp(); return true; }
      if (!K || (e.target && e.target.type === 'range' && /^Arrow(L|R)/.test(c))) { if (bare && c !== 'Enter' && c !== 'Space') { hide(false); return true; } return false; }
      want[K[0]] += K[1]; clamp(); show(); return true;
    },
    leave: stop, back: () => Flow.photoDone()
  });
  return { look, after, reach, ceiling, taken: null, get on() { return on; }, get now() { return now; }, get want() { return want; }, get layers() { return layers; }, get hour() { return hour; }, set hour(h) { hour = h; } };
})();
