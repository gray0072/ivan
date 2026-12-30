'use strict';

// ============================================================
// Aeropilot — the sky and the light: a dome with a gradient, the
// sun or the moon, stars, banks of clouds at the horizon, low-poly
// clouds that drift, rain, falling ash, the flash of lightning.
// ENVS: the looks of a flight (a mission's `env`); Sky3D.set(name)
// changes from one to another softly.
// ============================================================

// sun: heading and height (radians); light, hemi: colour and strength; fog: from, to (metres); clouds: how many, 0–1
const ENVS = {
  morning: { top: 0x3f97e0, mid: 0x9bd8f2, hor: 0xffdcb0, haze: 0xffc27a, sun: [1.35, 0.42], disc: 0xfff3cf, light: 0xffdca6, li: 0.72, hs: 0xdcebff, hg: 0xd9b3a6, hi: 0.76, fog: [1700, 6600], deep: 0x1c86bd, shallow: 0x62e0d2, glit: 0xffe2a8, cloud: 0xfff4e6, clouds: 0.8, night: 0, stars: 0, rain: 0, ash: 0, wave: 1 },
  day: { top: 0x1f7fe0, mid: 0x66c0f8, hor: 0xd3f0ff, haze: 0xfff6dc, sun: [0.7, 0.95], disc: 0xffffff, light: 0xfff2d2, li: 0.62, hs: 0xe4f3ff, hg: 0xb4b3c6, hi: 0.78, fog: [2100, 7000], deep: 0x1577c0, shallow: 0x55e3da, glit: 0xffffff, cloud: 0xffffff, clouds: 1, night: 0, stars: 0, rain: 0, ash: 0, wave: 1 },
  evening: { top: 0x4a4fa8, mid: 0xe58a9a, hor: 0xffb877, haze: 0xff8a3c, sun: [4.55, 0.17], disc: 0xffe39a, light: 0xffa860, li: 0.78, hs: 0xd9b4dc, hg: 0xb98492, hi: 0.76, fog: [1500, 6200], deep: 0x3d5f9e, shallow: 0xe59a8c, glit: 0xffc36a, cloud: 0xffc3a0, clouds: 0.9, night: 0.45, stars: 0.12, rain: 0, ash: 0, wave: 0.9 },
  night: { top: 0x050a24, mid: 0x0e1c48, hor: 0x24407c, haze: 0x5f7fc4, sun: [5.6, 0.6], disc: 0xf4f6ff, light: 0x86a4f4, li: 0.36, hs: 0x3c50a4, hg: 0x1e2156, hi: 0.56, fog: [1300, 5600], deep: 0x081c44, shallow: 0x1c5482, glit: 0xbcd2ff, cloud: 0x41558f, clouds: 0.6, night: 1, stars: 1, rain: 0, ash: 0, wave: 0.8 },
  fog: { top: 0xa9bfca, mid: 0xc6d6da, hor: 0xd9e2e0, haze: 0xf6ead0, sun: [1.2, 0.5], disc: 0xfff8e6, light: 0xfff2dc, li: 0.36, hs: 0xe4eef2, hg: 0x9fa8a4, hi: 0.78, fog: [20, 640], deep: 0x5d8c9c, shallow: 0x8fc0bd, glit: 0xfff4e0, cloud: 0xe8eeee, clouds: 0.3, night: 0.7, stars: 0, rain: 0, ash: 0, wave: 0.6 },
  ash: { top: 0x3d2f3c, mid: 0x8a5a50, hor: 0xd68a58, haze: 0xff7a34, sun: [1.9, 0.3], disc: 0xffb06a, light: 0xffac72, li: 0.7, hs: 0xb08a86, hg: 0x6a4038, hi: 0.62, fog: [350, 3900], deep: 0x4b4f63, shallow: 0x9a8272, glit: 0xff9a50, cloud: 0x7a626a, clouds: 0.8, night: 0.6, stars: 0, rain: 0, ash: 1, wave: 1.1 },
  storm: { top: 0x0c1322, mid: 0x212d40, hor: 0x4a5a6c, haze: 0x74858f, sun: [4.9, 0.6], disc: 0x74858f, light: 0xa4b8d4, li: 0.34, hs: 0x6d84a6, hg: 0x2f3746, hi: 0.56, fog: [300, 3600], deep: 0x10293e, shallow: 0x397480, glit: 0x7f98ac, cloud: 0x2f3a4c, clouds: 1, night: 0.85, stars: 0, rain: 1, ash: 0, wave: 2 }
};
const ENV_CHANGE_S = 3;                          // from one look to another

const Sky3D = (() => {
  const COLORS = ['top', 'mid', 'hor', 'haze', 'disc', 'light', 'hs', 'hg', 'deep', 'shallow', 'glit', 'cloud'], NUMBERS = ['li', 'hi', 'clouds', 'night', 'stars', 'rain', 'ash', 'wave'];
  const cur = { sun: new THREE.Vector3(), fogN: 0, fogF: 0 }, tmp = new THREE.Color(), dir = new THREE.Vector3();
  for (const k of COLORS) cur[k] = new THREE.Color();
  let want = null, name = '', first = true, dome, stars, hemi, sun, fog, scene, clouds, rain, flash = 0, gust = 0, zoom = 1;
  const uDome = { uTop: { value: cur.top }, uMid: { value: cur.mid }, uHor: { value: cur.hor }, uHaze: { value: cur.haze }, uDisc: { value: cur.disc }, uCloud: { value: cur.cloud }, uSun: { value: cur.sun }, uNight: Kit.U.uNight, uStorm: { value: 0 }, uTime: Kit.U.uTime, uFlash: { value: 0 } };

  function init(sc) {
    scene = sc;
    fog = scene.fog = new THREE.Fog(0xffffff, 1000, 6000);
    hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 0.6);
    sun = new THREE.DirectionalLight(0xffffff, 0.9);
    scene.add(hemi, sun);
    dome = new THREE.Mesh(new THREE.SphereGeometry(8000, 24, 16), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, uniforms: uDome,
      vertexShader: 'varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position = p.xyww; }',
      fragmentShader: `
        precision highp float;
        varying vec3 vD; uniform vec3 uTop, uMid, uHor, uHaze, uDisc, uCloud, uSun; uniform float uNight, uStorm, uTime, uFlash;
        // heaps of cloud at the horizon: rounds of several sizes on a circle
        float bank(float a, float n, float seed) { float u = a * n + seed, i = floor(u), f = fract(u) - 0.5; float h = fract(sin(i * 91.7 + seed) * 43758.5); return sqrt(max(0.0, 0.3 - f * f)) * (0.35 + h); }
        void main() {
          vec3 d = normalize(vD); float t = max(0.0, d.y);
          vec3 c = mix(uHor, uMid, smoothstep(0.0, 0.26, t)); c = mix(c, uTop, smoothstep(0.16, 0.85, t));
          float s = max(0.0, dot(d, uSun));
          float az = atan(d.x, d.z);
          if (d.y < 0.2) {
            float far = max(bank(az, 9.0, 3.0), bank(az, 17.0, 11.0) * 0.8) * 0.15 - 0.012;
            float mid = max(bank(az, 6.0, 7.0) * 0.8, bank(az, 23.0, 5.0) * 0.55) * 0.12 - 0.018;
            vec3 cc = mix(uHor, uCloud, 0.55);
            c = mix(c, mix(uHor, mix(cc, uCloud, 0.3), smoothstep(-0.02, 0.09, d.y)), step(d.y, far) * 0.75);
            c = mix(c, mix(uHor, mix(cc, uCloud, 0.75), smoothstep(-0.02, 0.07, d.y)), step(d.y, mid) * 0.85);
          }
          c = mix(c, uHaze, s * s * s * 0.5 * (1.0 - smoothstep(0.0, 0.5, t)) + pow(s, 24.0) * 0.45);
          c += uHaze * pow(s, 200.0) * 0.35;
          float r = mix(0.99925, 0.99955, uNight);
          c = mix(c, uDisc, smoothstep(r, r + 0.0002, s) * (1.0 - uStorm));
          c += uFlash * vec3(0.55, 0.6, 0.8);
          gl_FragColor = vec4(c, 1.0);
        }` }));
    dome.frustumCulled = false; dome.renderOrder = 5;
    scene.add(dome);
    // the stars
    const n = 700, sp = new Float32Array(n * 3), sz = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const a = hash2(i, 1) * TAU, y = Math.pow(hash2(i, 2), 1.3) * 0.98 + 0.03, r = Math.sqrt(1 - Math.min(1, y * y));
      sp[i * 3] = Math.cos(a) * r; sp[i * 3 + 1] = y; sp[i * 3 + 2] = Math.sin(a) * r;
      sz[i] = 1.2 + Math.pow(hash2(i, 3), 5) * 4;
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); sg.setAttribute('size', new THREE.BufferAttribute(sz, 1));
    stars = new THREE.Points(sg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uA: { value: 0 }, uPx: { value: 1 }, uTime: Kit.U.uTime },
      vertexShader: 'attribute float size; uniform float uPx, uTime, uA; varying float vA; void main() { vA = uA * (0.65 + 0.35 * sin(uTime * 2.0 + position.x * 90.0)); vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position = p.xyww; gl_PointSize = size * uPx; }',
      fragmentShader: 'varying float vA; void main() { vec2 p = abs(gl_PointCoord - 0.5); float s = 1.0 - smoothstep(0.05, 0.5, p.x + p.y); gl_FragColor = vec4(vec3(0.9, 0.95, 1.0) * s * vA, 1.0); }' }));
    stars.frustumCulled = false; stars.renderOrder = 6;
    scene.add(stars);
    initClouds();
    initRain();
  }

  // ---------- the clouds: three shapes, instanced, they drift and come round again ----------
  const FIELD = 11000, drift = [];
  function initClouds() {
    clouds = { mat: Kit.patch(new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x222222 })), pools: [] };
    for (let v = 0; v < 3; v++) {
      const b = new Kit.Builder(3000); b.jit = 0.015;
      const k = [7, 9, 5][v];
      for (let i = 0; i < k; i++) {
        const a = i / (k - 1) * 2 - 1, r = (0.62 - Math.abs(a) * 0.3) * (0.8 + hash2(i, v + 20) * 0.45);
        b.add('ball7', (q, x, y) => y < -0.25 ? 0xdfe8f4 : 0xffffff, a * 1.25, r * 0.42, (hash2(i, v + 30) - 0.5) * 0.75, r, r * 0.72, r * 0.9, 0, hash2(i, v) * 6);
      }
      clouds.pools.push(Kit.pool(b.build(), clouds.mat, 34));
    }
    for (let i = 0; i < 78; i++) {
      const r = hash2(i, 50) * FIELD * 0.5 + 300, a = hash2(i, 51) * TAU, low = hash2(i, 53);
      drift.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, y: 470 + low * 430, s: 70 + hash2(i, 54) * 150, h: hash2(i, 55) * TAU, v: i % 3, k: hash2(i, 56) });
    }
  }
  function drawClouds(dt, cam) {
    for (const p of clouds.pools) p.begin();
    for (const c of drift) {
      c.x += dt * (7 + c.k * 5) * (1 + gust);
      if (c.x > FIELD / 2) c.x -= FIELD;
      // a cloud swells in and out as the sky changes; one near the plane shrinks away so that it never covers the view
      const near = clamp((Math.hypot(c.x - cam.x, c.y - cam.y, c.z - cam.z) - c.s * 1.1) / (c.s * 1.2), 0, 1);
      const s = c.s * clamp((cur.clouds - c.k) * 6 + 0.4, 0, 1) * smooth(near);
      if (s > 4) clouds.pools[c.v].put(c.x, c.y - (cur.rain > 0.3 ? 60 * cur.rain : 0), c.z, c.h, 0, 0, s * (1 + cur.rain * 0.8), s * 0.8, s * (1 + cur.rain * 0.5));
    }
    for (const p of clouds.pools) p.end();
  }

  // ---------- rain and ash: a box of streaks or flakes round the camera, moved by the shader ----------
  const uRain = { uTime: Kit.U.uTime, uA: { value: 0 }, uCam: { value: new THREE.Vector3() }, uVel: { value: new THREE.Vector3(0, -70, 0) }, uLen: { value: 0.03 } };
  const uAsh = { uTime: Kit.U.uTime, uA: { value: 0 }, uCam: uRain.uCam, uPx: { value: 1 } };
  let ash;
  function initRain() {
    const n = 1500, p = new Float32Array(n * 6), e = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) { for (let q = 0; q < 3; q++) p[i * 6 + k * 3 + q] = hash2(i, 60 + q); e[i * 2 + k] = k; }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('end', new THREE.BufferAttribute(e, 1));
    rain = new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: uRain,
      vertexShader: 'attribute float end; uniform float uTime, uLen; uniform vec3 uCam, uVel; varying float vA; void main() { vec3 B = vec3(110.0, 80.0, 110.0); vec3 p = mod(position * B + uVel * uTime - uCam, B) - B * 0.5; vA = (1.0 - length(p) / 60.0) * (1.0 - end * 0.8); p += uCam - uVel * uLen * end; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }',
      fragmentShader: 'uniform float uA; varying float vA; void main() { gl_FragColor = vec4(0.78, 0.87, 1.0, max(0.0, vA) * uA * 0.95); }' }));
    rain.frustumCulled = false; rain.renderOrder = 8; rain.visible = false;
    const m = 420, q = new Float32Array(m * 3);
    for (let i = 0; i < m * 3; i++) q[i] = hash2(i, 70);
    const h = new THREE.BufferGeometry();
    h.setAttribute('position', new THREE.BufferAttribute(q, 3));
    ash = new THREE.Points(h, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: uAsh,
      vertexShader: 'uniform float uTime, uPx; uniform vec3 uCam; varying float vA, vK; void main() { vec3 B = vec3(150.0, 90.0, 150.0); vec3 v = vec3(sin(position.y * 30.0) * 5.0 + 6.0, -7.0 - position.x * 5.0, 3.0); vec3 p = mod(position * B + v * uTime - uCam, B) - B * 0.5; float d = length(p); vK = position.z; vA = 1.0 - d / 80.0; gl_Position = projectionMatrix * viewMatrix * vec4(p + uCam, 1.0); gl_PointSize = clamp(uPx * 150.0 * (0.5 + position.x) / max(3.0, d), 1.0, 14.0 * uPx); }',
      fragmentShader: 'uniform float uA; varying float vA, vK; void main() { vec2 p = abs(gl_PointCoord - 0.5); if (p.x + p.y > 0.5) discard; gl_FragColor = vec4(vK > 0.86 ? vec3(1.0, 0.55, 0.2) : vec3(0.27, 0.22, 0.25), max(0.0, vA) * uA); }' }));
    ash.frustumCulled = false; ash.renderOrder = 8; ash.visible = false;
    scene.add(rain, ash);
  }

  // now: a cut, not a soft change
  function set(n, now) {
    if (!ENVS[n]) n = 'day';
    if (now) first = true;
    if (n === name) return;
    name = n; want = ENVS[n];
  }

  function sunDir(e, out) { const c = Math.cos(e.sun[1]); return out.set(Math.sin(e.sun[0]) * c, Math.sin(e.sun[1]), -Math.cos(e.sun[0]) * c); }

  function update(dt, cam, wind) {
    if (!want) set('day');
    const k = first ? 1 : ease(3 / ENV_CHANGE_S, dt);
    first = false;
    for (const c of COLORS) cur[c].lerp(tmp.setHex(want[c]), k);
    for (const c of NUMBERS) cur[c] = lerp(cur[c] || 0, want[c], k);
    cur.fogN = lerp(cur.fogN, want.fog[0], k); cur.fogF = lerp(cur.fogF, want.fog[1], k);
    cur.sun.lerp(sunDir(want, dir), k).normalize();
    flash = Math.max(0, flash - dt * 3.2);
    const fl = flash > 0 ? flash * (0.6 + 0.4 * Math.sin(flash * 40)) : 0;
    gust = wind ? 1 + (wind.gust || 0) * 2 : 0;
    // to the materials
    const U = Kit.U, S = Terrain3D.seaU;
    U.uNight.value = clamp(cur.night * 1.25, 0, 1);
    U.uSunFog.value.copy(cur.hor).lerp(cur.haze, 0.6);
    U.uSunV.value.copy(cur.sun).transformDirection(cam.matrixWorldInverse);
    fog.color.copy(cur.hor); fog.near = cur.fogN; fog.far = cur.fogF;
    hemi.color.copy(cur.hs); hemi.groundColor.copy(cur.hg); hemi.intensity = cur.hi + fl * 0.9;
    sun.color.copy(cur.light); sun.intensity = cur.li + fl * 0.6; sun.position.copy(cur.sun);
    clouds.mat.emissive.copy(cur.cloud).multiplyScalar(0.62); clouds.mat.color.copy(cur.cloud).multiplyScalar(0.5);
    uDome.uStorm.value = Math.max(cur.rain, clamp((900 - cur.fogN) / 900, 0, 1) * 0.6); uDome.uFlash.value = fl * 0.5;
    stars.material.uniforms.uA.value = cur.stars; stars.visible = cur.stars > 0.02;
    S.uDeep.value.copy(cur.deep); S.uShallow.value.copy(cur.shallow); S.uGlit.value.copy(cur.glit); S.uSky.value.copy(cur.mid).lerp(cur.hor, 0.35);
    S.uFog.value.copy(cur.hor); S.uFogNF.value.set(cur.fogN, cur.fogF); S.uSun.value.copy(cur.sun); S.uWave.value = cur.wave;
    S.uFoam.value.setScalar(1).lerp(cur.hs, 0.25 + cur.night * 0.6);
    uRain.uCam.value.copy(cam.position);
    uRain.uA.value = cur.rain; rain.visible = cur.rain > 0.03;
    uRain.uVel.value.set(wind ? wind.x * 1.5 : 12, -75, wind ? wind.z * 1.5 : 6);
    uAsh.uA.value = cur.ash; ash.visible = cur.ash > 0.03;
    drawClouds(dt, cam.position);
  }

  function pixels(px) { stars.material.uniforms.uPx.value = px; uAsh.uPx.value = px; }
  function lightning(k) { flash = Math.max(flash, k === undefined ? 1 : k); }

  return { init, set, update, pixels, lightning, cur, get fogFar() { return cur.fogF; }, get name() { return name; }, get lights() { return { hemi, sun }; } };
})();
