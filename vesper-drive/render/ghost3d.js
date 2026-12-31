'use strict';

// Vesper Drive — the picture of the ghost: a see-through car that glows at its edges. One surface with everything on it, drawn twice (first only its
// depth, so that no inner side shines through, then the light): two calls. Used by ui/ghosts.js.
//   Ghost3D.warm() once, puts it hidden on the scene, so that its programs are ready before the first race
//   Ghost3D.wear(build, colour) · Ghost3D.pose(o, power) with o = {x, y, z, a, pitch} · Ghost3D.hide() · Ghost3D.drop() gives the surface back

const Ghost3D = (() => {
  let group = null, light = null, depth = null, key = '';
  const NONE = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(9, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(9, 3)); return g; };
  function warm() {
    if (group || !Scene.three) return;
    const vertexShader = '#include <common>\n#include <fog_pars_vertex>\nvarying vec3 vN; varying vec3 vV; varying float vUp;\nvoid main() { vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -mvPosition.xyz; vUp = position.y; gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}';
    depth = new THREE.ShaderMaterial({ vertexShader, fragmentShader: 'void main() { gl_FragColor = vec4(0.0); }', transparent: true, colorWrite: false });
    light = new THREE.ShaderMaterial({ vertexShader, transparent: true, depthWrite: false, depthFunc: THREE.LessEqualDepth, fog: true, uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uCol: { value: new THREE.Color('#9fe8ff') }, uPower: { value: 0 } }]),
      fragmentShader: '#include <common>\n#include <fog_pars_fragment>\nuniform vec3 uCol; uniform float uPower; varying vec3 vN; varying vec3 vV; varying float vUp;\nvoid main() { float rim = 1.0 - abs(dot(normalize(vN), normalize(vV))); float k = 0.44 + 0.56 * pow(rim, 1.2); gl_FragColor = vec4(uCol * (0.8 + 1.4 * rim), clamp(k * uPower * (0.85 + 0.15 * sin(vUp * 34.0)), 0.0, 1.0));\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n#include <fog_fragment>\n}' });
    const g = NONE(), a = new THREE.Mesh(g, depth), b = new THREE.Mesh(g, light); a.renderOrder = 6; b.renderOrder = 7; group = new THREE.Group(); group.add(a, b); group.rotation.order = 'YXZ'; group.visible = false; Scene.three.add(group);
  }
  // all bags of the car and its four wheels as one surface of places and normals
  function surface(build) {
    const S = Car3D.shapeOf(build.car), look = Car3D.lookOf(build), detail = Materials.level === 'low' ? 2 : 1, bags = Car3D.draw(S, look, detail, false).P.bags, p = [], n = [], ix = [];
    const put = (b, f) => { const o = p.length / 3; for (let i = 0; i < b.p.length; i += 3) f(b, i); for (const i of b.i) ix.push(i + o); };
    for (const k in bags) put(bags[k], (b, i) => { p.push(b.p[i], b.p[i + 1], b.p[i + 2]); n.push(b.n[i], b.n[i + 1], b.n[i + 2]); });
    if (detail < 2) { const w = CarParts.wheel(look.wheels, S.wheelR, S.wheelW, 2).bags.part; for (const q of [1, -1]) for (const s of [1, -1]) put(w, (b, i) => { p.push(s * (b.p[i] + S.track / 2), b.p[i + 1] + S.wheelR, b.p[i + 2] * s + q * S.wheelbase / 2); n.push(s * b.n[i], b.n[i + 1], b.n[i + 2] * s); }); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setIndex(ix); return g;
  }
  function put(g) { const was = group.children[0].geometry; for (const m of group.children) m.geometry = g; was.dispose(); }
  function wear(build, colour) {
    warm(); if (!group) return; const k = Materials.level + JSON.stringify([build.car, build.look]); if (k !== key) { put(surface(build)); key = k; } light.uniforms.uCol.value.set(colour);
  }
  function pose(o, power) { if (!group || !key) return; group.visible = power > 0.01; if (!group.visible) return; group.position.set(o.x, o.y, o.z); group.rotation.set(-o.pitch, o.a, 0); light.uniforms.uPower.value = power; }
  function hide() { if (group) group.visible = false; }
  function drop() { hide(); if (key) { put(NONE()); key = ''; } }
  return { warm, wear, pose, hide, drop, get on() { return !!group && group.visible; }, get worn() { return key; }, get triangles() { const g = group && group.children[0].geometry; return g && g.index ? g.index.count / 3 : 0; } };
})();
