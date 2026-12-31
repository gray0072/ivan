'use strict';
// The light of the world: the sun or the moon with its shadow, the light of the sky, one real headlight beam, and
// everything that is only painted: the glow of lamps, their long reflections on a wet road, pools of light, shadows under cars.
// Light.now is the state of the hour, set by Sky.set.

const Light = (() => {
  let sun, hemi, spot, scene = null;
  const v = () => new THREE.Vector3();

  function init(s, cfg) {
    if (scene) { scene.remove(sun, sun.target, hemi, spot, spot.target); if (sun.shadow.map) sun.shadow.map.dispose(); } scene = s;
    sun = new THREE.DirectionalLight('#ffffff', 1); hemi = new THREE.HemisphereLight('#ffffff', '#444444', 1); spot = new THREE.SpotLight('#ffffff', 0, 75, 0.52, 0.75, 1.25);
    if (cfg.shadow) { const r = VIEW.shadowReach, c = sun.shadow.camera; sun.castShadow = true; sun.shadow.mapSize.set(cfg.shadow, cfg.shadow); c.left = -r; c.right = r; c.top = r; c.bottom = -r; c.near = 1; c.far = 320; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.035; sun.shadow.radius = 2.2; }
    spot.visible = !!cfg.spot; scene.add(sun, sun.target, hemi, spot, spot.target);
  }
  // focus: the place round which there are real shadows; it moves in whole steps so that the edges stand still
  function apply(now, focus, renderer) {
    const f = VIEW.shadowReach / 40, x = Math.round(focus.x / f) * f, z = Math.round(focus.z / f) * f; sun.target.position.set(x, focus.y, z); sun.position.set(x + now.from[0] * 160, focus.y + Math.max(0.12, now.from[1]) * 160, z + now.from[2] * 160);
    sun.color.setRGB(...now.light); sun.intensity = now.power; hemi.color.setRGB(...now.ambTop); hemi.groundColor.setRGB(...now.ambLow); hemi.intensity = now.amb; renderer.toneMappingExposure = now.exposure;
    if (scene.fog) { scene.fog.color.setRGB(...now.fogColor); scene.fog.density = now.fog; } Materials.U.wet.value = now.wet; Materials.U.lamps.value = now.lamps;
  }
  // the beam of the player's car: pos and dir in the world; power 0…1
  function beam(pos, dir, color, power) { spot.position.copy(pos); spot.target.position.copy(pos).addScaledVector(dir, 20); spot.target.position.y = pos.y - 1.6; spot.color.set(color); spot.intensity = power * 3.2; }

  // ---------- glows and their reflections: one call each for any number of lamps ----------
  const QUAD = () => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };
  const FADE = 'uniform float uFog, uLamps, uAlways; float onNow(float t) { return max(uAlways, smoothstep(t * 0.96, t * 0.96 + 0.04, uLamps)); }\n';
  const GLOW_V = 'attribute vec4 aPos; attribute vec4 aCol; attribute vec4 aDir; varying vec2 vUv; varying vec3 vC; varying float vS;\n' + FADE + `void main() { vUv = position.xy; vec4 m = viewMatrix * vec4(aPos.xyz, 1.0); float d = length(m.xyz); vec3 to = normalize(cameraPosition - aPos.xyz); float l = length(aDir.xyz), face = l > 0.01 ? pow(max(0.0, dot(aDir.xyz / l, to)), 1.6) : 1.0;
    float s = aPos.w * (1.0 + 0.007 * d) * (0.35 + 0.65 * face); vS = min(1.0, 6.0 / d) * face; vC = aCol.rgb * onNow(aCol.a) * exp(-uFog * d * uFog * d) * (0.25 + 0.75 * face) * step(0.02, face) / (1.0 + 0.0045 * d); float near = 1.0 - min(0.6, (1.3 + 0.5 * max(0.0, aPos.w - 1.0)) / max(d, 0.7)); m.xyz *= near; m.xy += position.xy * s * near;   // drawn in front of the body it sits on, the same size to the eye
    gl_Position = projectionMatrix * m; }`;
  const GLOW_F = `varying vec2 vUv; varying vec3 vC; varying float vS; void main() { float d = length(vUv); if (d > 1.0) discard; float e = 1.0 - d, core = exp(-d * d * 70.0), halo = e * e * e * 0.30, ray = exp(-abs(vUv.y) * 34.0) * e * e * 0.22 * vS; gl_FragColor = vec4(vC * (core * 1.5 + halo + ray), 1.0);
    #include <encodings_fragment>
    }`;
  // the mirror image of a lamp on a wet road lies where the ray from the lamp to the eye touches the ground, drawn out towards the eye
  const STREAK_V = 'attribute vec4 aPos; attribute vec4 aCol; attribute vec4 aDir; uniform float uWet; varying vec2 vUv; varying vec3 vC; varying vec2 vW;\n' + FADE + `void main() { vUv = position.xy; vec2 c = cameraPosition.xz - aPos.xz; float dist = length(c), h = max(0.05, aPos.y - aDir.w), hc = max(0.3, cameraPosition.y - aDir.w), t = h / (h + hc); vec2 dir = c / max(dist, 0.01), g = aPos.xz + c * t; float l = length(aDir.xz), face = l > 0.01 ? 0.25 + 0.75 * max(0.0, dot(aDir.xz / l, dir)) : 1.0;
    float len = min(dist * 0.30, 1.2 + h * 1.7 + dist * 0.10), w = aPos.w * 0.22 + 0.006 * dist; vec2 p = g + dir * position.y * len + vec2(-dir.y, dir.x) * position.x * w; vW = p; vC = aCol.rgb * onNow(aCol.a) * uWet * face * exp(-uFog * dist * uFog * dist) * smoothstep(0.5, 3.0, dist) / (1.0 + h * 0.10 + dist * 0.012); vec4 m = viewMatrix * vec4(p.x, aDir.w + 0.03, p.y, 1.0); m.z += 0.02; gl_Position = projectionMatrix * m; }`;
  const STREAK_F = `varying vec2 vUv; varying vec3 vC; varying vec2 vW; uniform sampler2D uNoise; uniform float uGain; void main() { float n = texture2D(uNoise, vW * 0.22).r, m = texture2D(uNoise, vW * 0.9).r, x = vUv.x + (n - 0.5) * 0.5, a = exp(-x * x * 7.0) * pow(1.0 - abs(vUv.y), 1.5); gl_FragColor = vec4(vC * a * (0.55 + 0.45 * smoothstep(0.25, 0.75, m)) * uGain, 1.0);
    #include <encodings_fragment>
    }`;
  // a colour by its text: parsed once, not for every lamp of every frame
  const inks = new Map(), ink = (c) => { let q = inks.get(c); if (!q) inks.set(c, q = new THREE.Color(c)); return q; };
  // LampField(max, {always, streaks}): add(x, y, z, colour, size, {when: 0…1 the moment it comes on, dir, ground, power}); begin() empties a moving one; end() sends it
  class LampField {
    constructor(max, { always = false, streaks = true, gain = 0.11 } = {}) {
      this.max = max; this.n = 0; const g = this.g = QUAD(), a = (k) => { const b = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); g.setAttribute(k, b); return b; }; this.pos = a('aPos'); this.col = a('aCol'); this.dir = a('aDir'); g.instanceCount = 0;
      const u = { uFog: { value: 0 }, uLamps: Materials.U.lamps, uAlways: { value: always ? 1 : 0 }, uWet: Materials.U.wet, uNoise: { value: Materials.map('noise') }, uGain: { value: gain } }; this.u = u;
      const mat = (vs, fs) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader: fs, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false });
      this.group = new THREE.Group(); this.glow = new THREE.Mesh(g, mat(GLOW_V, GLOW_F)); this.glow.renderOrder = 6; this.group.add(this.glow); if (streaks) { this.streak = new THREE.Mesh(g, mat(STREAK_V, STREAK_F)); this.streak.renderOrder = 3; this.group.add(this.streak); } this.group.children.forEach((m) => { m.frustumCulled = false; }); this.c = new THREE.Color(); fields.add(this);
    }
    begin() { this.n = 0; }
    add(x, y, z, color, size, { when = 0, dir = null, ground = 0, power = 1 } = {}) { const i = this.n; if (i >= this.max) return -1; this.n++; const c = ink(color); this.pos.setXYZW(i, x, y, z, size); this.col.setXYZW(i, c.r * power, c.g * power, c.b * power, when); this.dir.setXYZW(i, dir ? dir[0] : 0, dir ? dir[1] : 0, dir ? dir[2] : 0, ground); return i; }
    end() { this.g.instanceCount = this.n; for (const b of [this.pos, this.col, this.dir]) { b.updateRange.offset = 0; b.updateRange.count = this.n * 4; b.needsUpdate = true; } this.group.visible = this.n > 0; }
    dispose() { this.g.dispose(); this.group.children.forEach((m) => m.material.dispose()); fields.delete(this); }
  }
  const fields = new Set();
  function frame(now) { fields.forEach((f) => { f.u.uFog.value = now.fog; if (f.streak) f.streak.visible = now.wet > 0.02; }); }

  // ---------- pools of light and soft shadows that lie on the ground ----------
  // shape 0 round, 1 a car's length (shadow, light under a car), 2 the beam of two headlights (from the near edge outwards), 3 narrow cone of a street lamp
  const POOL_V = 'attribute vec4 iCol; attribute float iShape; varying vec2 vUv; varying vec4 vC; varying float vK; varying float vD; void main() { vUv = position.xz; vC = iCol; vK = iShape; vec4 m = modelViewMatrix * instanceMatrix * vec4(position, 1.0); vD = -m.z; m.xyz *= 0.993; gl_Position = projectionMatrix * m; }';
  const POOL_F = (dark) => `varying vec2 vUv; varying vec4 vC; varying float vK; varying float vD; uniform float uFog, uLamps, uAlways; uniform sampler2D uNoise; void main() { float a = 0.0; vec2 q = vUv; if (vK < 0.5) { float d = length(q); a = pow(max(0.0, 1.0 - d), 1.7); }
      else if (vK < 1.5) { vec2 b = max(abs(q) - vec2(0.42, 0.60), 0.0) / vec2(0.58, 0.40); a = pow(max(0.0, 1.0 - length(b)), ${dark ? '1.6' : '2.2'}); }
      else if (vK < 2.5) { float z = q.y * 0.5 + 0.5, w = 0.20 + 0.62 * z, l = exp(-pow((q.x - 0.20 * (0.5 + z)) / w, 2.0) * 3.2) + exp(-pow((q.x + 0.20 * (0.5 + z)) / w, 2.0) * 3.2); a = l * smoothstep(0.0, 0.16, z) * pow(1.0 - z, 1.35) * 0.95; }
      else { float d = length(q); a = pow(max(0.0, 1.0 - d), 1.25) * (0.7 + 0.3 * exp(-d * d * 8.0)); }
      float on = max(uAlways, smoothstep(vC.a * 0.96, vC.a * 0.96 + 0.04, uLamps)), f = exp(-uFog * vD * uFog * vD);
      ` + (dark ? 'gl_FragColor = vec4(0.0, 0.0, 0.0, a * vC.r * f);' : 'float g = 0.72 + 0.5 * texture2D(uNoise, vUv * 1.7).r; gl_FragColor = vec4(vC.rgb * a * on * f * g, 1.0);\n#include <encodings_fragment>\n') + ' }';
  class PoolField {
    constructor(max, { dark = false, always = true } = {}) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, -1, -1, 0, 1, 1, 0, 1, 1, 0, -1]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.max = max; this.n = 0;
      this.col = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); this.shape = new THREE.InstancedBufferAttribute(new Float32Array(max), 1); g.setAttribute('iCol', this.col); g.setAttribute('iShape', this.shape);
      const u = this.u = { uFog: { value: 0 }, uLamps: Materials.U.lamps, uAlways: { value: always ? 1 : 0 }, uNoise: { value: Materials.map('noise') } };
      this.mesh = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ uniforms: u, vertexShader: POOL_V, fragmentShader: POOL_F(dark), transparent: true, depthWrite: false, blending: dark ? THREE.NormalBlending : THREE.AdditiveBlending, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, toneMapped: false }), max); this.mesh.count = 0; this.mesh.frustumCulled = false; this.mesh.renderOrder = dark ? 1 : 2; this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(0, 0, 0, 'YXZ'); this.p = v(); this.s = v(); this.c = new THREE.Color(); fields.add(this);
    }
    begin() { this.n = 0; }
    // sx, sz: half the width and length; a: heading; pitch, roll as of a car; col: colour (light) or darkness 0…1 (shadow)
    add(x, y, z, sx, sz, a, color, { shape = 0, power = 1, pitch = 0, roll = 0, when = 0 } = {}) { const i = this.n; if (i >= this.max) return -1; this.n++; this.e.set(-pitch, a, roll); this.m.compose(this.p.set(x, y, z), this.q.setFromEuler(this.e), this.s.set(sx, 1, sz)); this.mesh.setMatrixAt(i, this.m); if (typeof color === 'number') this.col.setXYZW(i, color, 0, 0, 0); else { const c = ink(color); this.col.setXYZW(i, c.r * power, c.g * power, c.b * power, when); } this.shape.setX(i, shape); return i; }
    end() { this.mesh.count = this.n; this.mesh.visible = this.n > 0; this.mesh.instanceMatrix.needsUpdate = true; this.col.needsUpdate = true; this.shape.needsUpdate = true; }
    dispose() { this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.mesh.dispose(); fields.delete(this); }
  }
  return { now: null, ink, init, apply, beam, frame, LampField, PoolField, get sun() { return sun; }, get spot() { return spot; }, get hemi() { return hemi; } };
})();
