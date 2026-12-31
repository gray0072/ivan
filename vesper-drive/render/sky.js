'use strict';
// The sky: dome, sun, moon, stars, clouds, and the colours of every hour and weather, without a jump anywhere.
// Sky.at(hour, weather, fog) is plain arithmetic (also run by tools/look-check.js in Node); Sky.set puts it on the dome.

const Sky = (() => {
  // hour, zenith, horizon, the glow on the sun's side, light colour, light power, ambient above, ambient below, ambient power, fog colour, exposure, stars
  const KEYS = [
    [0.0, '#071127', '#1b2c55', '#2a3a66', '#9db9ff', 0.34, '#3a5594', '#242639', 0.92, '#131f3f', 1.16, 1],
    [4.2, '#081430', '#223360', '#3b4470', '#9db9ff', 0.30, '#3b5592', '#252739', 0.92, '#18264a', 1.10, 1],
    [5.2, '#16294f', '#7b6a86', '#d98a6a', '#ffb58a', 0.0, '#5b6c9c', '#2b2a36', 0.90, '#4d5273', 1.05, 0.35],
    [6.1, '#35588c', '#e0a88a', '#ffb067', '#ffa865', 1.25, '#8ba0c8', '#4b4038', 0.80, '#b39a98', 1.0, 0],
    [7.4, '#3f77b8', '#c8d3dc', '#ffe0ae', '#ffd2a0', 2.35, '#a9c4e6', '#6a5f50', 0.90, '#bccbd8', 0.94, 0],
    [10.0, '#2f6fbe', '#b9d6ea', '#fff2d6', '#fff0da', 3.05, '#b6d2f2', '#7a7264', 1.0, '#bdd4e4', 0.88, 0],
    [14.0, '#2e6cba', '#bcd6e8', '#fff2d8', '#fff2de', 3.1, '#b4d0f0', '#7c7364', 1.0, '#c0d4e2', 0.88, 0],
    [17.0, '#386fae', '#d3d2c8', '#ffdca0', '#ffd9a4', 2.6, '#a8bfe0', '#74664f', 0.92, '#c9cbc8', 0.93, 0],
    [18.6, '#39507f', '#eca06e', '#ff9a48', '#ff9a55', 1.55, '#8c93bd', '#5a4636', 0.82, '#b88f84', 1.0, 0],
    [19.7, '#1f3364', '#b0647a', '#ff7548', '#ff8a60', 0.0, '#5d669c', '#332c3a', 0.90, '#6b5873', 1.06, 0.12],
    [20.8, '#0f1d42', '#3a3f70', '#6f4a68', '#9db9ff', 0.20, '#40578f', '#262738', 0.92, '#262f56', 1.10, 0.7],
    [22.2, '#071127', '#1b2c55', '#2a3a66', '#9db9ff', 0.34, '#3a5594', '#242639', 0.92, '#131f3f', 1.16, 1]
  ];
  const cache = {}, lin = (h) => { if (!cache[h]) { const c = new THREE.Color(h); cache[h] = [c.r, c.g, c.b]; } return cache[h]; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)], grey = (c, t, k = 1) => { const l = (c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11); return [mix(c[0], l * 0.97, t) * k, mix(c[1], l, t) * k, mix(c[2], l * 1.06, t) * k]; };
  // cover: how much of the sky is cloud; dim: how much of the sun is lost; wet
  const WEATHER = { clear: { cover: 0.32, dim: 0, wet: 0, fog: 0.00042 }, overcast: { cover: 0.92, dim: 0.72, wet: 0, fog: 0.0009 }, rain: { cover: 1, dim: 0.86, wet: 1, fog: 0.0019 }, fog: { cover: 0.7, dim: 0.72, wet: 0.25, fog: 0.0085 } };

  // where the sun (or the moon) stands: a unit vector towards it
  function bodies(hour) {
    const a = (hour - VIEW.sunrise) / (VIEW.sunset - VIEW.sunrise), el = Math.sin(a * Math.PI) * 0.98, az = a * Math.PI, sun = [Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * 0.75 * Math.cos(el) + 0.12];
    const n = 24 - VIEW.sunset + VIEW.sunrise, b = ((hour - VIEW.sunset + 24) % 24) / n, em = Math.sin(clamp(b, 0, 1) * Math.PI) * 0.75, am = b * Math.PI, moon = [Math.cos(am) * Math.cos(em) * 0.9 + 0.1, b > 1 ? -0.3 : Math.sin(em), Math.sin(am) * 0.8 * Math.cos(em) + 0.2];
    for (const v of [sun, moon]) { const l = Math.hypot(...v); v[0] /= l; v[1] /= l; v[2] /= l; } return { sun, moon };
  }
  // lamps and windows, 0…1
  function lamps(h) { if (h >= VIEW.lampsOn) return smooth(VIEW.lampsOn, VIEW.lampsAll, h); if (h >= VIEW.lampsNone) return 0; if (h > VIEW.lampsOff) return 1 - smooth(VIEW.lampsOff, VIEW.lampsNone, h); return 1; }
  function at(hour, weather = 'clear', fog = 0) {
    hour = ((hour % 24) + 24) % 24; let i = KEYS.length - 1; while (KEYS[i][0] > hour) i--;
    const a = KEYS[i], b = KEYS[(i + 1) % KEYS.length], span = ((b[0] - a[0]) + 24) % 24, t = smooth(0, 1, (hour - a[0]) / span), c = (k) => mix3(lin(a[k]), lin(b[k]), t), n = (k) => mix(a[k], b[k], t);
    // weather may be a name or {clear: share, rain: share…} while it changes
    let w; if (typeof weather === 'string') w = WEATHER[weather] || WEATHER.clear; else { w = { cover: 0, dim: 0, wet: 0, fog: 0 }; let s = 0; for (const k in weather) s += weather[k]; for (const k in weather) for (const q in w) w[q] += (WEATHER[k] || WEATHER.clear)[q] * weather[k] / (s || 1); }
    const { sun, moon } = bodies(hour), day = smooth(-0.04, 0.10, sun[1]), night = 1 - smooth(-0.12, 0.05, sun[1]), dull = w.dim, L = lamps(hour);
    const cityGlow = L * 0.05, dayK = 1 - 0.35 * dull;
    const zenith = grey(c(1), dull * 0.8, dayK), horizon = grey(c(2), dull * 0.7, dayK), glow = grey(c(3), dull * 0.85, dayK * (1 - 0.6 * dull));
    horizon[0] += cityGlow * 0.55; horizon[1] += cityGlow * 0.36; horizon[2] += cityGlow * 0.30;
    const fogC = grey(c(9), dull * 0.6, dayK); fogC[0] += cityGlow * 0.12; fogC[1] += cityGlow * 0.09; fogC[2] += cityGlow * 0.07;
    // the light passes through nothing at both twilights, when it changes from the sun to the moon
    const from = day > 0 && sun[1] > 0 ? sun : moon, key = n(5) * (sun[1] > 0 ? smooth(0, 0.10, sun[1]) : smooth(0, 0.10, moon[1]) * smooth(0, -0.10, sun[1]));
    return { hour, sun, moon, from, zenith, horizon, glow, light: grey(c(4), dull * 0.7), power: key * (1 - 0.88 * dull), ambTop: grey(c(6), dull * 0.6), ambLow: c(7), amb: n(8) * (1 + dull * 0.12), fogColor: fogC, fog: Math.max(w.fog * (1 + 0.5 * night), fog * 0.012), exposure: n(10) * (1 + dull * 0.08), stars: n(11) * (1 - w.cover * 0.9) * (1 - dull), cover: w.cover, wet: w.wet, lamps: Math.max(L, dull * 0.35 * (1 - day * 0.4)), day, night };
  }

  // ---------- the dome ----------
  const NOISE = 'float n2(vec2 p) { return texture2D(uNoise, p).r; }\n';
  const FRAG = (soft) => 'precision highp float; varying vec3 vDir; uniform vec3 uZen, uHor, uGlow, uSunC, uGround, uHaze, uSun, uMoon; uniform float uCover, uStars, uDay, uTime, uLamps, uPower; uniform sampler2D uNoise;\n' + NOISE + `
    float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    void main() {
      vec3 d = normalize(vDir); float y = d.y, up = max(y, 0.0);
      float toSun = max(dot(d, uSun), 0.0), side = 0.5 + 0.5 * dot(normalize(d.xz + 1e-5), normalize(uSun.xz + 1e-5));
      vec3 c = mix(uHor, uZen, pow(clamp(up * 1.15, 0.0, 1.0), 0.42));
      c = mix(c, uGlow, exp(-up * 7.0) * side * side * 0.75); c += uGlow * pow(toSun, 9.0) * 0.32 * uDay;
      float show = smoothstep(-0.02, 0.03, uSun.y);
` + (soft ? `
      c += uSunC * pow(toSun, 260.0) * 14.0 * show * (1.0 - uCover * 0.9);
      // for reflections: the ground, the outline of a town and its lamps
      float az = atan(d.x, d.z), cell = floor(az * 7.0), hh = 0.02 + 0.16 * h21(vec2(cell, 3.0)) * h21(vec2(cell, 8.0));
      vec3 town = mix(uHor * 0.22, uGround * 0.5, 0.5); if (y < hh && y > -0.02) { c = town; c += uLamps * smoothstep(-0.02, 0.03, y) * (0.3 + 0.7 * h21(vec2(cell, 5.0))) * mix(vec3(1.0, 0.62, 0.26), vec3(0.45, 0.72, 1.0), step(0.6, h21(vec2(cell, 1.0)))) * 0.16; }
      if (y < 0.0) c = mix(uHor * 0.32 + uGround * 0.1, uGround * 0.35, smoothstep(0.0, -0.45, y));
      // street lamps overhead at night: two rows of soft boxes give the paint its long highlights
      if (y > 0.05) { vec2 q = d.xz / y; float row = smoothstep(0.34, 0.0, abs(abs(q.x) - 1.25)), box = smoothstep(0.5, 0.1, abs(fract(q.y * 0.30) - 0.5) * 2.0 - 0.1); c += row * box * smoothstep(7.0, 1.0, length(q)) * uLamps * vec3(1.0, 0.76, 0.50) * 4.5; float row2 = smoothstep(0.10, 0.0, abs(q.x + 3.1)); c += row2 * uLamps * vec3(0.25, 0.6, 1.0) * 1.6 * smoothstep(9.0, 2.0, length(q)); }
      c *= 1.0 + 0.55 * uLamps;
` : `
      float disc = smoothstep(0.99985, 0.99993, toSun); c += uSunC * show * (disc * 9.0 + pow(toSun, 900.0) * 1.6) * (1.0 - uCover * 0.85);
      if (uStars > 0.01 && y > 0.0) { vec3 a = abs(d); vec2 q = d.xz / (1.0 + y) * 95.0; vec2 id = floor(q), f = fract(q) - 0.5; float r = h21(id); vec2 o = (vec2(h21(id + 3.1), h21(id + 9.7)) - 0.5) * 0.7; float s = smoothstep(0.075, 0.0, length(f - o)) * step(0.90, r) * (0.65 + 0.35 * sin(uTime * (1.0 + r * 3.0) + r * 90.0)); c += s * uStars * mix(vec3(1.0, 0.85, 0.7), vec3(0.75, 0.86, 1.0), h21(id + 5.0)) * smoothstep(0.02, 0.35, y) * 0.9; }
      float toMoon = dot(d, uMoon); if (toMoon > 0.9 && uMoon.y > -0.05) { vec3 r = normalize(cross(vec3(0.0, 1.0, 0.0), uMoon)), u = cross(uMoon, r); vec2 q = vec2(dot(d, r), dot(d, u)) / 0.027; float l = length(q), lit = smoothstep(1.0, 0.94, l); float sea = n2(q * 0.09 + 0.3); float shade = smoothstep(-0.75, 0.25, q.x * 0.8 + q.y * 0.3 + sqrt(max(0.0, 1.0 - l * l)) * 0.6); c = mix(c, vec3(0.92, 0.95, 1.0) * (0.55 + 0.6 * sea) * shade + uZen, lit * (1.0 - uDay) * (1.0 - uCover * 0.55)); c += vec3(0.35, 0.45, 0.7) * exp(-(l - 1.0) * 0.32) * 0.16 * (1.0 - uDay) * step(1.0, l); }
      if (y > 0.015) { vec2 q = d.xz / (y + 0.13) * 0.055 + uTime * 0.00035; float a = n2(q) * 0.62` + ' + n2(q * 2.7 + 0.31) * 0.26 + n2(q * 6.1 - uTime * 0.0002) * 0.12;' + `
        float k = smoothstep(mix(0.60, 0.18, uCover), mix(0.90, 0.52, uCover), a) * smoothstep(0.015, 0.16, y); float thick = smoothstep(0.5, 1.0, a);
        vec3 lightC = mix(uHor * 1.1 + uSunC * uPower * 0.16, uGlow * 1.25, side * exp(-up * 3.0) * 0.8), darkC = mix(uHor, uZen, 0.45) * 0.72; vec3 cl = mix(lightC, darkC, thick * 0.75 + uCover * 0.2); cl += uSunC * uPower * pow(toSun, 14.0) * 0.18 * (1.0 - thick); c = mix(c, cl, k * 0.88); }
      if (y < 0.0) c = mix(c, uHaze, smoothstep(0.0, -0.035, y));      // under the horizon: the colour in which the far sea ends
`) + '      gl_FragColor = vec4(c, 1.0);\n' + (soft ? '' : '#include <tonemapping_fragment>\n#include <encodings_fragment>\n') + '    }';
  const VERT = 'varying vec3 vDir; void main() { vDir = position; vec4 p = projectionMatrix * vec4(mat3(modelViewMatrix) * position, 1.0); gl_Position = p.xyww; }';
  let dome = null, envDome = null, envScene = null, uni = null, state = null, pmrem = null, target = null, cubeCam = null, cubeRT = null, envKey = '', time = 0;

  function init(scene) {
    const v3 = () => ({ value: new THREE.Vector3() }), num = (v = 0) => ({ value: v });
    uni = { uZen: v3(), uHor: v3(), uGlow: v3(), uSunC: v3(), uGround: v3(), uHaze: v3(), uSun: v3(), uMoon: v3(), uCover: num(), uStars: num(), uDay: num(), uTime: num(), uLamps: num(), uPower: num(), uNoise: { value: Materials.map('noise') } };
    const geo = new THREE.SphereGeometry(1, 48, 32), mat = (soft) => new THREE.ShaderMaterial({ uniforms: uni, vertexShader: VERT, fragmentShader: FRAG(soft), side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: !soft });
    dome = new THREE.Mesh(geo, mat(false)); dome.frustumCulled = false; dome.renderOrder = -10; dome.scale.setScalar(10); scene.add(dome);
    envDome = new THREE.Mesh(geo, mat(true)); envDome.frustumCulled = false; envDome.scale.setScalar(10); envScene = new THREE.Scene(); envScene.add(envDome);
  }
  // the light is reckoned again when the clock has moved by some seconds of its day, which is every few frames
  const last = { hour: -99, weather: null, fog: 0 }, put = (u, a) => { u.value.x = a[0]; u.value.y = a[1]; u.value.z = a[2]; };
  function set(o, dt = 0) {
    const weather = o.weather || 'clear', fog = o.fog || 0; if (!state || typeof weather !== 'string' || weather !== last.weather || fog !== last.fog || Math.abs(o.hour - last.hour) > VIEW.skyEvery) { state = at(o.hour, weather, fog); last.hour = o.hour; last.weather = weather; last.fog = fog; } if (o.wet !== undefined) state.wet = o.wet; time += dt; Light.now = state;
    if (uni) { const s = state; put(uni.uZen, s.zenith); put(uni.uHor, s.horizon); put(uni.uGlow, s.glow); put(uni.uSunC, s.light); uni.uGround.value.set(s.ambLow[0] * s.amb, s.ambLow[1] * s.amb, s.ambLow[2] * s.amb); put(uni.uHaze, s.fogColor); put(uni.uSun, s.sun); put(uni.uMoon, s.moon); uni.uCover.value = s.cover; uni.uStars.value = s.stars; uni.uDay.value = s.day; uni.uTime.value = time; uni.uLamps.value = s.lamps; uni.uPower.value = Math.min(1.5, s.power); }
    return state;
  }
  // a new picture of the surroundings for reflections, only when the light has changed enough
  function environment(renderer, force) {
    if (!state) return; const c = Materials.cfg(), key = Math.round(state.hour / VIEW.envEvery) + '|' + Math.round(state.cover * 6) + '|' + Materials.level; if (!force && key === envKey) return; envKey = key;
    if (c.standard) { if (!pmrem) pmrem = new THREE.PMREMGenerator(renderer); const old = target; target = pmrem.fromScene(envScene, 0, 0.1, 100); Materials.setEnv(target.texture, null); if (old) old.dispose(); }
    else { if (!cubeCam) { cubeRT = new THREE.WebGLCubeRenderTarget(c.env * 2, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, type: THREE.HalfFloatType }); cubeCam = new THREE.CubeCamera(0.1, 100, cubeRT); } const tm = renderer.toneMapping, oe = renderer.outputEncoding; renderer.toneMapping = THREE.NoToneMapping; renderer.outputEncoding = THREE.LinearEncoding; cubeCam.update(renderer, envScene); renderer.toneMapping = tm; renderer.outputEncoding = oe; Materials.setEnv(null, cubeRT.texture); }
  }
  // again: a new picture for the next frame, the same targets; drop: another quality; lost: the graphics context is gone, nothing to give back
  function again() { envKey = ''; }
  function lost() { pmrem = target = cubeCam = cubeRT = null; envKey = ''; }
  function drop() { for (const q of [pmrem, target, cubeRT]) if (q) q.dispose(); lost(); }
  return { at, set, init, environment, again, drop, lost, lamps, get state() { return state; }, get dome() { return dome; }, WEATHER };
})();
