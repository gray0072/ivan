'use strict';
// The signs of the dares (sim/dares.js) at the road: a pole on each side with a plate, a dial for speed, a ramp for a jump, a bend for a slide; three lamps over it
// show the marks the player has, a chequered line is painted where the speed counts. When every dare of a district has a mark, pennants in the colour
// of his car hang on all its signs. A pole is of rubber: it lies down when a car comes near, so nobody drives into it.
//   Signs.frame(world, save, dt) before every Scene.frame (game.js). Only what is within SHOW metres exists.

const Signs = (() => {
  const SHOW = 260, PLATE = { speed: '#1f8f8a', jump: '#e07a2c', drift: '#7b4fb0' }, ON = '#ffc14a';
  let list = [], version = -1, key = '', wait = 0;
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), disc = (r, k = 18) => new THREE.CylinderGeometry(r, r, 0.07, k).rotateX(Math.PI / 2);
  const matter = () => Materials.shared('story', () => Materials.make({ vertex: true, rough: 0.85 })), bright = () => Materials.shared('sign.on', () => new THREE.MeshBasicMaterial({ color: ON }));

  // the plate, seen from both sides; 1 m across, its middle at 2.5 m
  function plate(kind, mark, color) {
    const L = [[new THREE.CylinderGeometry(0.05, 0.06, 2.1, 6), '#e9e4d6', false, 0, 1.05], [new THREE.CylinderGeometry(0.062, 0.062, 0.3, 6), '#c8553d', false, 0, 1.2]], y = 2.55, w = '#fbf6e8';
    L.push([disc(0.56), '#20262e', false, 0, y], [disc(0.51).scale(1, 1, 1.25), PLATE[kind], false, 0, y]);
    for (const s of [1, -1]) {
      const z = s * 0.055;
      if (kind === 'speed') { for (let i = 0; i < 7; i++) { const a = -2 + i * 4 / 6; L.push([box(0.05, 0.12, 0.02).rotateZ(-a), w, false, Math.sin(a) * 0.38, y + Math.cos(a) * 0.38 - 0.04, z]); } L.push([box(0.07, 0.4, 0.03).rotateZ(-0.85 * s), '#ffd23f', false, 0.12 * s, y + 0.07, z], [disc(0.08, 10), w, false, 0, y - 0.04, z * 0.8]); }
      else if (kind === 'jump') { L.push([box(0.62, 0.07, 0.02).rotateZ(0.4 * s), w, false, -0.06 * s, y - 0.18, z], [box(0.62, 0.05, 0.02), w, false, 0, y - 0.33, z]); for (let i = 0; i < 3; i++) L.push([box(0.09, 0.09, 0.02).rotateZ(0.78), '#ffd23f', false, (0.02 + i * 0.15) * s, y + 0.16 + [0, 0.1, 0.05][i], z]); }
      else for (let i = 0; i < 8; i++) { const a = -0.3 + i * 0.27; L.push([box(0.1, 0.11, 0.02).rotateZ(-a * s), i === 7 ? '#ffd23f' : w, false, (-0.32 + Math.sin(a) * 0.02 + i * 0.085) * s, y - 0.28 + Math.sin(i * 0.22) * 0.5, z]); }
    }
    for (let i = 0; i < 3; i++) L.push([box(0.2, 0.2, 0.1), i < mark ? '#7a5a1a' : '#3a424c', false, -0.3 + i * 0.3, y + 0.74]);
    if (color) for (const e of [-1, 1]) for (let i = 0; i < 2; i++) L.push([new THREE.ConeGeometry(0.13, 0.42, 3).scale(1, 1, 0.2).rotateX(Math.PI), color, false, e * (0.2 + i * 0.24), 1.78 - i * 0.02, 0]);
    return L;
  }
  function pole(d, mark, color, x, y, z, a) {
    const g = new THREE.Group(), m = new THREE.Mesh(People.solid(plate(d.kind, mark, color)), matter()); g.add(m); m.castShadow = true;
    if (mark) { const L = []; for (let i = 0; i < mark; i++) L.push([new THREE.SphereGeometry(0.085, 8, 6).scale(1, 1, 1.1), '#ffffff', false, -0.3 + i * 0.3, 3.29]); g.add(new THREE.Mesh(People.solid(L), bright())); }
    g.position.set(x, y, z); g.rotation.order = 'YXZ'; g.rotation.y = a; g.userData.lie = 0; return g;
  }
  function make(d, save, city) {
    const s = Dares.state(save, d), color = Dares.set(save, city, d.district).done ? Career.car(save).look.paint.a : null, G = new THREE.Group(), poles = [], sn = Math.sin(d.a), cs = Math.cos(d.a), near = (x, z, y) => City.ground(city, x, z, y + 1).y;
    const add = (side, along, turn) => { const x = d.x - cs * side + sn * along, z = d.z + sn * side + cs * along, p = pole(d, s.mark, color, x, near(x, z, d.y), z, d.a + turn); poles.push(p); G.add(p); };
    if (d.kind === 'jump') { for (const e of [1, -1]) add(e * (d.w / 2 + 1.2), -2, Math.PI); }
    else if (d.kind === 'speed') {
      for (const e of [1, -1]) add(e * (d.w / 2 + 1.1), 0, Math.PI);
      const L = [], n = Math.round(d.w / 0.8), q = d.w / n; for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) if ((i + k) % 2 === 0) { const side = -d.w / 2 + (i + 0.5) * q, x = -cs * side + sn * (k - 0.5) * 0.7, z = sn * side + cs * (k - 0.5) * 0.7; L.push([box(q, 0.012, 0.7).rotateY(d.a), '#f2ecdc', false, x, near(d.x + x, d.z + z, d.y) - d.y + 0.022, z]); }
      const m = new THREE.Mesh(People.solid(L), matter()); m.position.set(d.x, d.y, d.z); m.receiveShadow = true; G.add(m);
    } else {      // at the outer side of a bend, where there is room
      for (let k = 0; k < 40 && !poles.length; k++) { const a = d.a + k * 2.4, r = d.w / 2 + 3 + k * 0.35, x = d.x + Math.sin(a) * r, z = d.z + Math.cos(a) * r, y = Folk.free(city, x, z, d.y, 0.7); if (y !== null) { const p = pole(d, s.mark, color, x, y, z, Math.atan2(d.x - x, d.z - z)); poles.push(p); G.add(p); } }
      if (!poles.length) add(d.w / 2 - 0.35, 0, Math.PI);      // a pier: at the railing
    }
    Scene.three.add(G); return { d, G, poles };
  }
  function drop(q) { if (q.G.parent) q.G.parent.remove(q.G); q.G.traverse((m) => { if (m.geometry) m.geometry.dispose(); }); }

  function frame(world, save, dt) {
    if (typeof Scene === 'undefined' || !Scene.three || Scene.lost || !world || !save || !save.cars) return; const e = Camera.eye.position;
    if ((wait -= dt) <= 0 || version !== Materials.version) {
      wait = 0.4; const f = Flair.ready(save), k = JSON.stringify(f.best) + Career.car(save).look.paint.a; if (version !== Materials.version || k !== key) { list.forEach(drop); list = []; version = Materials.version; key = k; }
      for (let i = list.length - 1; i >= 0; i--) if (Math.hypot(list[i].d.x - e.x, list[i].d.z - e.z) > SHOW + 50) { drop(list[i]); list.splice(i, 1); }
      if (Flair.open(save)) for (const d of Dares.ready(world.city)) if (Math.hypot(d.x - e.x, d.z - e.z) < SHOW && !list.some((q) => q.d === d)) { list.push(make(d, save, world.city)); break; }      // one at a time
    }
    const c = world.player.car; for (const q of list) { q.G.visible = !world.race; for (const p of q.poles) { const dx = p.position.x - c.x, dz = p.position.z - c.z, u = p.userData, near = dx * dx + dz * dz < 16 + c.speed * c.speed * 0.02; if (near || u.lie > 0) { u.lie = Utils.toward(u.lie, near ? 1 : 0, dt * (near ? 9 : 1.6)); p.rotation.x = -1.45 * u.lie; } } }
  }
  return { frame, get list() { return list; } };
})();
