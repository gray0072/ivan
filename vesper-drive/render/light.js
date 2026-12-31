'use strict';
// The light of the world: the sun or the moon with its shadow, the light of the sky, one real headlight beam, and
// everything that is only painted: the glow of lamps, their long reflections on a wet road, pools of light, shadows under cars.
// Light.now is the state of the hour, set by Sky.set.

const Light = (() => {
  let sun, hemi, spot, scene = null;
  const v = () => new THREE.Vector3(), rgb = (c, a) => { c.r = a[0]; c.g = a[1]; c.b = a[2]; };

  function init(s, cfg) {
    if (scene) { scene.remove(sun, sun.target, hemi, spot, spot.target); if (sun.shadow.map) sun.shadow.map.dispose(); } scene = s;
    sun = new THREE.DirectionalLight('#ffffff', 1); hemi = new THREE.HemisphereLight('#ffffff', '#444444', 1); spot = new THREE.SpotLight('#ffffff', 0, 75, 0.52, 0.75, 1.25);
    if (cfg.shadow) { const r = VIEW.shadowReach, c = sun.shadow.camera; sun.castShadow = true; sun.shadow.mapSize.set(cfg.shadow, cfg.shadow); c.left = -r; c.right = r; c.top = r; c.bottom = -r; c.near = 1; c.far = 320; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.035; sun.shadow.radius = 2.2; }
    spot.visible = !!cfg.spot; scene.add(sun, sun.target, hemi, spot, spot.target);
  }
  // focus: the place round which there are real shadows; it moves in whole steps so that the edges stand still
  function apply(now, focus, renderer) {
    const f = VIEW.shadowReach / 40, x = Math.round(focus.x / f) * f, z = Math.round(focus.z / f) * f; sun.target.position.set(x, focus.y, z); sun.position.set(x + now.from[0] * 160, focus.y + Math.max(0.12, now.from[1]) * 160, z + now.from[2] * 160);
    rgb(sun.color, now.light); sun.intensity = now.power; rgb(hemi.color, now.ambTop); rgb(hemi.groundColor, now.ambLow); hemi.intensity = now.amb; renderer.toneMappingExposure = now.exposure;
    if (scene.fog) { rgb(scene.fog.color, now.fogColor); scene.fog.density = now.fog; } Materials.U.wet.value = now.wet; Materials.U.lamps.value = now.lamps;
  }
  // the beam of the player's car: pos and dir in the world; power 0…1; reach: metres of the part Headlights (stats.lamps, 45…110). Better lamps light
  // farther, wider and stronger: [weakest, best]. The town reads lamp (render/city-mat.js), also where there is no real light (quality low)
  const BEAM = { from: 45, to: 110, power: [1, 1.9], far: [78, 175], edge: [0.8, 0.7], angle: [0.46, 0.66] }, lamp = { on: 0, far: 78, edge: 0.8 };
  function beam(pos, dir, color, power, reach = BEAM.from) {
    const k = Math.max(0, Math.min(1, (reach - BEAM.from) / (BEAM.to - BEAM.from))), at = (a) => a[0] + (a[1] - a[0]) * k;
    spot.position.copy(pos); spot.target.position.copy(pos).addScaledVector(dir, 20); spot.target.position.y = pos.y - 1.6; spot.color.set(color); spot.intensity = power * at(BEAM.power) * 3.2; spot.distance = at(BEAM.far) * 1.1; spot.angle = at(BEAM.angle);
    lamp.on = spot.intensity; lamp.far = at(BEAM.far); lamp.edge = at(BEAM.edge);
  }

  // ---------- glows and their reflections: one call each for any number of lamps ----------
  const QUAD = () => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };
  const FADE = 'uniform float uFog, uLamps, uAlways; float onNow(float t) { return max(uAlways, smoothstep(t * 0.96, t * 0.96 + 0.04, uLamps)); }\n';
  const GLOW_V = 'attribute vec4 aPos; attribute vec4 aCol; attribute vec4 aDir; varying vec2 vUv; varying vec3 vC; varying float vS;\n' + FADE + `void main() { vUv = position.xy; vec4 m = viewMatrix * vec4(aPos.xyz, 1.0); float d = length(m.xyz); vec3 to = normalize(cameraPosition - aPos.xyz); float l = length(aDir.xyz), face = l > 0.01 ? pow(max(0.0, dot(aDir.xyz / l, to)), 1.6) : 1.0;
    float s = aPos.w * (1.0 + 0.007 * d) * (0.35 + 0.65 * face); vS = min(1.0, 6.0 / d) * face; vC = aCol.rgb * onNow(aCol.a) * exp(-uFog * d * uFog * d) * (0.25 + 0.75 * face) * step(0.02, face) / (1.0 + 0.0045 * d); float near = 1.0 - min(0.6, (1.3 + 0.5 * max(0.0, aPos.w - 1.0)) / max(d, 0.7)); m.xyz *= near; m.xy += position.xy * s * near;   // drawn in front of the body it sits on, the same size to the eye
    gl_Position = projectionMatrix * m; }`;
  const GLOW_F = `varying vec2 vUv; varying vec3 vC; varying float vS; void main() { float d = length(vUv); if (d > 1.0) discard; float e = 1.0 - d, core = exp(-d * d * 70.0), halo = e * e * e * 0.30, ray = exp(-abs(vUv.y) * 34.0) * e * e * 0.22 * vS; gl_FragColor = vec4(vC * (core * 1.5 + halo + ray), 1.0);
    #include <encodings_fragment>
    }`;
  // the mirror image of a lamp on a wet road lies where the ray from the lamp to the eye touches the ground, drawn out towards the eye.
  // It lies on the ground there: near a low lamp on the ground of the lamp, near the eye on the ground under the eye (uFloor). With the ground of the lamp
  // alone, hundreds of lamps on slightly higher ground put their image right before the camera, and after rain, under a clear sky, the street went white.
  // Only of lamps that are not far, not on a hill above the eye, not high up on a tower, and seen at a flat angle: a wet road is no mirror from above
  const STREAK_V = 'attribute vec4 aPos; attribute vec4 aCol; attribute vec4 aDir; uniform float uWet, uFloor; varying vec2 vUv; varying vec3 vC; varying vec2 vW;\n' + FADE + `void main() { vUv = position.xy; vec2 c = cameraPosition.xz - aPos.xz; float dist = length(c), up = max(0.05, aPos.y - aDir.w), f = mix(aDir.w, uFloor, up / (up + max(0.3, cameraPosition.y - uFloor))), h = max(0.05, aPos.y - f), hc = max(0.3, cameraPosition.y - f), seen = smoothstep(0.0, 0.5, aPos.y - f) * (1.0 - smoothstep(9.0, 26.0, h)) * smoothstep(0.8, 3.0, dist / (h + hc)) * (1.0 - smoothstep(0.6, 2.0, aDir.w - uFloor)) * (1.0 - smoothstep(150.0, 320.0, dist)); if (seen <= 0.0) { vC = vec3(0.0); vW = vec2(0.0); gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; } float t = h / (h + hc); vec2 dir = c / max(dist, 0.01), g = aPos.xz + c * t; float l = length(aDir.xz), face = l > 0.01 ? 0.25 + 0.75 * max(0.0, dot(aDir.xz / l, dir)) : 1.0;
    float len = min(dist * 0.30, 1.2 + h * 1.7 + dist * 0.10), w = aPos.w * 0.22 + 0.006 * dist; vec2 p = g + dir * position.y * len + vec2(-dir.y, dir.x) * position.x * w; vW = p; vC = aCol.rgb * onNow(aCol.a) * uWet * seen * face * exp(-uFog * dist * uFog * dist) * smoothstep(0.5, 3.0, dist) / (1.0 + h * 0.10 + dist * 0.012); vec4 m = viewMatrix * vec4(p.x, f + 0.03, p.y, 1.0); m.z += 0.02; gl_Position = projectionMatrix * m; }`;
  const STREAK_F = `varying vec2 vUv; varying vec3 vC; varying vec2 vW; uniform sampler2D uNoise; uniform float uGain; void main() { float n = texture2D(uNoise, vW * 0.22).r, m = texture2D(uNoise, vW * 0.9).r, x = vUv.x + (n - 0.5) * 0.5, a = exp(-x * x * 7.0) * pow(1.0 - abs(vUv.y), 1.5); gl_FragColor = vec4(vC * a * (0.55 + 0.45 * smoothstep(0.25, 0.75, m)) * uGain, 1.0);
    #include <encodings_fragment>
    }`;
  // a colour by its text: parsed once, not for every lamp of every frame
  const inks = new Map(), ink = (c) => { let q = inks.get(c); if (!q) inks.set(c, q = new THREE.Color(c)); return q; };
  const G = new Float64Array(11);      // the numbers of a lamp or a pool on their way into a field
  // a matrix into e at o: place, size, turned by the angles x, y, z in the order YXZ, as cars are
  function turned(e, o, x, y, z, sx, sy, sz, ax, ay, az) {
    const a = Math.cos(ax), b = Math.sin(ax), c = Math.cos(ay), d = Math.sin(ay), m = Math.cos(az), n = Math.sin(az); e[o] = (c * m + d * n * b) * sx; e[o + 1] = a * n * sx; e[o + 2] = (c * n * b - d * m) * sx; e[o + 3] = 0; e[o + 4] = (d * m * b - c * n) * sy; e[o + 5] = a * m * sy; e[o + 6] = (d * n + c * m * b) * sy; e[o + 7] = 0; e[o + 8] = a * d * sz; e[o + 9] = -b * sz; e[o + 10] = a * c * sz; e[o + 11] = 0; e[o + 12] = x; e[o + 13] = y; e[o + 14] = z; e[o + 15] = 1;
  }
  // LampField(max, {always, streaks}): add(x, y, z, colour, size, {when: 0…1 the moment it comes on, dir, ground, power}); begin() empties a moving one; end() sends it
  class LampField {
    constructor(max, { always = false, streaks = true, gain = 0.11 } = {}) {
      this.max = max; this.n = 0; const g = this.g = QUAD(), a = (k) => { const b = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); g.setAttribute(k, b); return b; }; this.pos = a('aPos'); this.col = a('aCol'); this.dir = a('aDir'); g.instanceCount = 0;
      const u = { uFog: { value: 0 }, uLamps: Materials.U.lamps, uAlways: { value: always ? 1 : 0 }, uWet: Materials.U.wet, uFloor: FLOOR, uNoise: { value: Materials.map('noise') }, uGain: { value: gain } }; this.u = u;
      const mat = (vs, fs) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader: fs, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
      this.group = new THREE.Group(); this.glow = new THREE.Mesh(g, mat(GLOW_V, GLOW_F)); this.glow.renderOrder = 6; this.group.add(this.glow); if (streaks) { this.streak = new THREE.Mesh(g, mat(STREAK_V, STREAK_F)); this.streak.renderOrder = 3; this.group.add(this.streak); } this.group.children.forEach((m) => { m.frustumCulled = false; }); this.c = new THREE.Color(); fields.add(this);
    }
    begin() { this.n = 0; }
    add(x, y, z, color, size, { when = 0, dir = null, ground = 0, power = 1 } = {}) { G[0] = x; G[1] = y; G[2] = z; G[3] = size; G[4] = when; G[5] = power; G[6] = dir ? dir[0] : 0; G[7] = dir ? dir[1] : 0; G[8] = dir ? dir[2] : 0; G[9] = ground; return this.put(color); }
    // the same without a new object: Light.G = x, y, z, size, when, power, dir x y z, ground
    put(color) { const i = this.n; if (i >= this.max) return -1; this.n++; const c = ink(color), k = i * 4, p = this.pos.array, q = this.col.array, d = this.dir.array, w = G[5]; p[k] = G[0]; p[k + 1] = G[1]; p[k + 2] = G[2]; p[k + 3] = G[3]; q[k] = c.r * w; q[k + 1] = c.g * w; q[k + 2] = c.b * w; q[k + 3] = G[4]; d[k] = G[6]; d[k + 1] = G[7]; d[k + 2] = G[8]; d[k + 3] = G[9]; return i; }
    end() { this.g.instanceCount = this.n; for (let i = 0; i < 3; i++) { const b = i ? i > 1 ? this.dir : this.col : this.pos; b.updateRange.offset = 0; b.updateRange.count = this.n * 4; b.needsUpdate = true; } this.group.visible = this.n > 0; }
    dispose() { this.g.dispose(); this.group.children.forEach((m) => m.material.dispose()); fields.delete(this); }
  }
  const fields = new Set(), FLOOR = { value: 0 };
  // floor: the height of the ground under the eye
  function frame(now, floor = 0) { FLOOR.value = floor; fields.forEach((f) => { f.u.uFog.value = now.fog; if (f.streak) f.streak.visible = now.wet > 0.02; }); }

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
      this.mesh = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ uniforms: u, vertexShader: POOL_V, fragmentShader: POOL_F(dark), transparent: true, depthWrite: false, blending: dark ? THREE.NormalBlending : THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, toneMapped: false }), max); this.mesh.count = 0; this.mesh.frustumCulled = false; this.mesh.renderOrder = dark ? 1 : 2; fields.add(this);
    }
    begin() { this.n = 0; }
    // sx, sz: half the width and length; a: heading; pitch, roll as of a car; col: colour (light) or darkness 0…1 (shadow)
    add(x, y, z, sx, sz, a, color, { shape = 0, power = 1, pitch = 0, roll = 0, when = 0 } = {}) { G[0] = x; G[1] = y; G[2] = z; G[3] = sx; G[4] = sz; G[5] = a; G[6] = shape; G[7] = power; G[8] = pitch; G[9] = roll; G[10] = when; if (typeof color !== 'number') return this.put(color); G[7] = color; return this.put(null); }
    // the same without a new object: Light.G = x, y, z, sx, sz, a, shape, power, pitch, roll, when; no colour: a shadow, power = its darkness
    put(color) { const i = this.n; if (i >= this.max) return -1; this.n++; turned(this.mesh.instanceMatrix.array, i * 16, G[0], G[1], G[2], G[3], 1, G[4], -G[8], G[5], G[9]); const q = this.col.array, k = i * 4, w = G[7]; if (color === null) { q[k] = w; q[k + 1] = q[k + 2] = q[k + 3] = 0; } else { const c = ink(color); q[k] = c.r * w; q[k + 1] = c.g * w; q[k + 2] = c.b * w; q[k + 3] = G[10]; } this.shape.array[i] = G[6]; return i; }
    end() { this.mesh.count = this.n; this.mesh.visible = this.n > 0; this.mesh.instanceMatrix.needsUpdate = true; this.col.needsUpdate = true; this.shape.needsUpdate = true; }
    dispose() { this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.mesh.dispose(); fields.delete(this); }
  }
  return { now: null, lamp, G, turned, ink, init, apply, beam, frame, LampField, PoolField, get sun() { return sun; }, get spot() { return spot; }, get hemi() { return hemi; } };
})();
