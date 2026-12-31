'use strict';
// Shared materials and textures, all drawn in code. Loaded first in render/: it also sets how colours are read.
// Materials.level is the quality in use; what was made before a change of quality must be made again (Materials.version grows).

THREE.ColorManagement.legacyMode = false;   // hex colours are what the eye sees, the light is reckoned in linear values

const Materials = (() => {
  let level = 'high', version = 0;
  const cfg = () => VIEW.quality[level], cache = {}, tex = {}, U = { wet: { value: 0 }, lamps: { value: 0 }, time: { value: 0 }, noise: { value: null }, town: { value: 0 }, townLight: { value: null } };
  const env = { soft: null, cube: null }, users = new Set();
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  // ---------- textures ----------
  function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h); return c; }
  function texture(name, w, h, draw, { data = false } = {}) {
    if (tex[name]) return tex[name]; const t = new THREE.CanvasTexture(canvas(w, h, draw)); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = data ? THREE.LinearEncoding : THREE.sRGBEncoding; t.anisotropy = 8; return (tex[name] = t);
  }
  // soft noise that repeats: a few octaves of random dots drawn large to small
  function noise(g, w, h, seed, octaves = 5) {
    const R = rng(seed), img = g.createImageData(w, h), v = new Float32Array(w * h);
    for (let o = 0; o < octaves; o++) {
      const n = 4 << o, grid = Array.from({ length: n * n }, R), amp = 1 / (1 << o);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const fx = x / w * n, fy = y / h * n, ix = fx | 0, iy = fy | 0; let tx = fx - ix, ty = fy - iy; tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty); const a = grid[iy * n + ix], b = grid[iy * n + (ix + 1) % n], c = grid[((iy + 1) % n) * n + ix], d = grid[((iy + 1) % n) * n + (ix + 1) % n]; v[y * w + x] += amp * (a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty); }
    }
    let lo = 1e9, hi = -1e9; for (const q of v) { if (q < lo) lo = q; if (q > hi) hi = q; }
    for (let i = 0; i < v.length; i++) { const q = 255 * (v[i] - lo) / (hi - lo); img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = q; img.data[i * 4 + 3] = 255; } g.putImageData(img, 0, 0);
  }
  const speck = (g, w, h, n, cols, size, seed) => { const R = rng(seed); for (let i = 0; i < n; i++) { g.fillStyle = cols[R() * cols.length | 0]; const s = size * (0.5 + R()); g.fillRect(R() * w, R() * h, s, s); } };
  const cloudy = (g, w, h, a, seed) => { const c = canvas(w, h, (q) => noise(q, w, h, seed)); g.globalAlpha = a; g.globalCompositeOperation = 'overlay'; g.drawImage(c, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; };
  const courses = (g, w, h, rows, cols, gap, base, seed, spread) => { const R = rng(seed), bh = h / rows, bw = w / cols; for (let y = 0; y < rows; y++) for (let x = -1; x < cols; x++) { g.fillStyle = 'hsl(' + (base[0] + (R() - 0.5) * 8) + ',' + base[1] + '%,' + (base[2] + (R() - 0.5) * spread) + '%)'; g.fillRect((x + (y % 2) / 2) * bw + gap / 2, y * bh + gap / 2, bw - gap, bh - gap); } };
  const DRAW = {
    noise: [256, 256, (g, w, h) => noise(g, w, h, 11, 6), true],
    asphalt: [512, 512, (g, w, h) => { g.fillStyle = '#4b4d51'; g.fillRect(0, 0, w, h); speck(g, w, h, 26000, ['#404246', '#56585c', '#484a4e', '#5e6064', '#434549'], 2.0, 3); cloudy(g, w, h, 0.16, 4); }],
    concrete: [512, 512, (g, w, h) => { g.fillStyle = '#a5a39d'; g.fillRect(0, 0, w, h); speck(g, w, h, 7000, ['#999790', '#b1afa8', '#8f8d87'], 2, 5); cloudy(g, w, h, 0.22, 6); g.strokeStyle = 'rgba(40,40,42,.55)'; g.lineWidth = 3; g.strokeRect(0, 0, w, h); }],
    cobble: [512, 512, (g, w, h) => { g.fillStyle = '#3e3b39'; g.fillRect(0, 0, w, h); const R = rng(7), n = 14, s = w / n; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const l = 42 + R() * 18, a = (x + (y % 2) / 2) * s, b = y * s; for (const dx of [0, -w]) { const q = g.createRadialGradient(a + dx + s * 0.45, b + s * 0.4, 2, a + dx + s / 2, b + s / 2, s * 0.62); q.addColorStop(0, 'hsl(28,7%,' + (l + 9) + '%)'); q.addColorStop(1, 'hsl(28,6%,' + (l - 16) + '%)'); g.fillStyle = q; g.beginPath(); g.ellipse(a + dx + s / 2, b + s / 2, s * 0.46, s * 0.44, 0, 0, 7); g.fill(); } } }],
    brick: [512, 512, (g, w, h) => { g.fillStyle = '#8b8177'; g.fillRect(0, 0, w, h); courses(g, w, h, 16, 6, 5, [14, 42, 36], 8, 13); speck(g, w, h, 5000, ['rgba(0,0,0,.18)', 'rgba(255,240,220,.12)'], 3, 9); cloudy(g, w, h, 0.4, 10); }],
    plaster: [256, 256, (g, w, h) => { g.fillStyle = '#e4ddcf'; g.fillRect(0, 0, w, h); speck(g, w, h, 2500, ['#dcd5c6', '#ece6da'], 2, 12); cloudy(g, w, h, 0.35, 13); }],
    tiles: [256, 256, (g, w, h) => { g.fillStyle = '#5a2c22'; g.fillRect(0, 0, w, h); courses(g, w, h, 10, 10, 2, [13, 48, 38], 14, 12); g.fillStyle = 'rgba(0,0,0,.28)'; for (let i = 0; i < 10; i++) g.fillRect(0, i * h / 10, w, 5); }],
    grass: [256, 256, (g, w, h) => { g.fillStyle = '#5c7a3c'; g.fillRect(0, 0, w, h); speck(g, w, h, 9000, ['#4e6c32', '#6d8a47', '#587538', '#7a9150'], 2.5, 15); cloudy(g, w, h, 0.4, 16); }],
    sand: [256, 256, (g, w, h) => { g.fillStyle = '#d9c598'; g.fillRect(0, 0, w, h); speck(g, w, h, 8000, ['#cfba8b', '#e4d2a8', '#c7b182'], 1.6, 17); cloudy(g, w, h, 0.4, 18); }],
    dirt: [256, 256, (g, w, h) => { g.fillStyle = '#7d6247'; g.fillRect(0, 0, w, h); speck(g, w, h, 7000, ['#6c543c', '#8d7155', '#937a60', '#5f4a35'], 3, 19); cloudy(g, w, h, 0.5, 20); }],
    gravel: [256, 256, (g, w, h) => { g.fillStyle = '#77736d'; g.fillRect(0, 0, w, h); speck(g, w, h, 6000, ['#5f5c57', '#918d86', '#6d6963', '#a29e96'], 5, 21); }],
    metal: [256, 256, (g, w, h) => { g.fillStyle = '#8e959b'; g.fillRect(0, 0, w, h); for (let i = 0; i < 16; i++) { const q = g.createLinearGradient(i * 16, 0, i * 16 + 16, 0); q.addColorStop(0, '#747b81'); q.addColorStop(0.5, '#a7adb2'); q.addColorStop(1, '#747b81'); g.fillStyle = q; g.fillRect(i * 16, 0, 16, h); } cloudy(g, w, h, 0.3, 22); }],
    wood: [256, 256, (g, w, h) => { const R = rng(23); for (let i = 0; i < 6; i++) { const y = i * h / 6; g.fillStyle = 'hsl(27,38%,' + (30 + R() * 10) + '%)'; g.fillRect(0, y, w, h / 6); g.strokeStyle = 'rgba(30,15,5,.25)'; for (let k = 0; k < 7; k++) { const q = y + R() * h / 6; g.beginPath(); g.moveTo(0, q); g.bezierCurveTo(w / 3, q + 4 * (R() - 0.5), w * 2 / 3, q + 4 * (R() - 0.5), w, q); g.stroke(); } g.fillStyle = 'rgba(15,8,3,.8)'; g.fillRect(0, y, w, 2); } }]
  };
  const map = (name) => { const d = DRAW[name]; return texture(name, d[0], d[1], d[2], { data: d[3] }); };

  // ---------- making materials ----------
  // one description for both kinds: rough and metal become a share of mirror on the cheap one
  function make(o) {
    const c = cfg(); let m;
    if (c.standard) m = new (o.coat && c.coat ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial)({ color: o.color || '#ffffff', map: o.map || null, roughness: o.rough === undefined ? 0.8 : o.rough, metalness: o.metal || 0, vertexColors: !!o.vertex, transparent: !!o.transparent, opacity: o.opacity === undefined ? 1 : o.opacity, side: o.side || THREE.FrontSide, envMapIntensity: o.env === undefined ? 1 : o.env });
    else m = new THREE.MeshLambertMaterial({ color: o.color || '#ffffff', map: o.map || null, vertexColors: !!o.vertex, transparent: !!o.transparent, opacity: o.opacity === undefined ? 1 : o.opacity, side: o.side || THREE.FrontSide, combine: THREE.MixOperation, reflectivity: o.mirror === undefined ? Math.max(0, 0.35 - (o.rough === undefined ? 0.8 : o.rough) * 0.45) + (o.metal || 0) * 0.35 : o.mirror });
    if (o.coat && c.coat && c.standard) { m.clearcoat = o.coat; m.clearcoatRoughness = 0.035; }
    m.userData.mirror = !c.standard && m.reflectivity > 0.02 || c.standard; users.add(m); m.addEventListener('dispose', () => users.delete(m)); give(m); return m;
  }
  const give = (m) => { const e = m.isMeshLambertMaterial ? (m.userData.mirror ? env.cube : null) : env.soft; if (m.envMap !== e) { const had = !!m.envMap; m.envMap = e; if (had !== !!e) m.needsUpdate = true; } };
  function setEnv(soft, cube) { env.soft = soft; env.cube = cube; users.forEach(give); }
  function shared(key, f) { const k = level + '.' + key; return cache[k] || (cache[k] = f()); }
  function setLevel(l) { if (l === level) return; level = l; version++; }

  // a ground that gets wet: darker, smoother, with puddles from the noise; uv in the material's own scale
  function ground(name, { color = '#ffffff', rough = 0.95, scale = 1, puddles = 1 } = {}) {
    return shared('ground.' + name + color + scale, () => {
      const m = make({ map: map(name), rough, color, mirror: 0.0001 }); m.userData.mirror = true; give(m); U.noise.value = map('noise'); const lambert = m.isMeshLambertMaterial; if (lambert) m.reflectivity = 1;
      m.onBeforeCompile = (s) => {
        s.uniforms.uWet = U.wet; s.uniforms.uNoise = U.noise; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vGround;').replace('#include <project_vertex>', '#include <project_vertex>\nvGround = (modelMatrix * vec4(transformed, 1.0)).xz;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vGround; uniform float uWet; uniform sampler2D uNoise;')
          .replace('#include <map_fragment>', '#include <map_fragment>\nfloat pud = smoothstep(0.52, 0.72, texture2D(uNoise, vGround * 0.045).r * 0.7 + texture2D(uNoise, vGround * 0.21).r * 0.3) * ' + puddles.toFixed(1) + '; float big = texture2D(uNoise, vGround * 0.013).r; diffuseColor.rgb *= (0.93 + 0.14 * big) * mix(1.0, 0.42 - 0.12 * pud, uWet);');
        if (lambert) s.fragmentShader = s.fragmentShader.replace('#include <specularmap_fragment>', 'float specularStrength = uWet * (0.05 + 0.13 * pud);');
        else s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(roughness, mix(0.62, 0.12, pud), uWet);');
      };
      m.customProgramCacheKey = () => 'ground' + puddles + lambert; return m;
    });
  }
  // plain surfaces: walls, roofs, wood, metal
  const wall = (name, { color = '#ffffff', rough = 0.88, metal = 0 } = {}) => shared('wall.' + name + color, () => make({ map: map(name), color, rough, metal }));

  // a front with windows: the lamps behind them come on one by one with U.lamps
  const FRONTS = { tower: ['#2c3a4a', 8, 16, 0.86, 0.80, 0.18, ['#cfe4ff', '#ffe2b0', '#9fd8ff', '#fff4dc']], old: ['#c9a981', 5, 5, 0.42, 0.56, 0.9, ['#ffc36b', '#ffd998', '#ffb155']], brick: ['#84492f', 5, 5, 0.5, 0.5, 0.9, ['#ffcf85', '#ffe3b5']], hotel: ['#ece6da', 6, 6, 0.6, 0.56, 0.85, ['#ffd796', '#ffe9c4', '#ffc77c']], office: ['#76808a', 8, 8, 0.84, 0.42, 0.5, ['#e6f0ff', '#fff1d2']] };
  function facade(style) {
    return shared('front.' + style, () => {
      const [base, nx, ny, w, h, rough, lights] = FRONTS[style], P = 512, sx = P / nx, sy = P / ny, R = rng(style.length * 71 + nx);
      const cells = []; for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) cells.push([x, y, R(), lights[R() * lights.length | 0], R()]);
      const col = texture('front.' + style, P, P, (g) => { g.fillStyle = base; g.fillRect(0, 0, P, P); if (style !== 'tower') { speck(g, P, P, 4000, ['rgba(0,0,0,.07)', 'rgba(255,255,255,.06)'], 3, 31); } for (const [x, y, a] of cells) { const px = (x + 0.5 - w / 2) * sx, py = (y + 0.5 - h / 2) * sy; if (style !== 'tower' && style !== 'office') { g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(px - 4, py - 4, w * sx + 8, h * sy + 8); } const q = g.createLinearGradient(0, py, 0, py + h * sy); q.addColorStop(0, '#4b6379'); q.addColorStop(1, '#1b2632'); g.fillStyle = q; g.fillRect(px, py, w * sx, h * sy); if (a > 0.6) { g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(px, py, w * sx, h * sy * 0.4); } } });
      // light: colour, and in alpha the moment when this window comes on
      const lit = texture('lit.' + style, P, P, (g) => { g.clearRect(0, 0, P, P); const img = g.createImageData(P, P); for (const [x, y, a] of cells) for (let q = Math.floor(y * sy); q < (y + 1) * sy; q++) for (let k = Math.floor(x * sx); k < (x + 1) * sx; k++) img.data[(q * P + k) * 4 + 3] = 40 + 210 * a; for (const [x, y, , c, b] of cells) { const rgb = new THREE.Color(c).toArray(), px = (x + 0.5 - w / 2) * sx | 0, py = (y + 0.5 - h / 2) * sy | 0, ww = w * sx | 0, hh = h * sy | 0; for (let q = 0; q < hh; q++) for (let k = 0; k < ww; k++) { const i = ((py + q) * P + px + k) * 4, s = (0.55 + 0.45 * q / hh) * (0.35 + 0.65 * b); for (let e = 0; e < 3; e++) img.data[i + e] = 255 * Math.sqrt(rgb[e]) * s; } } g.putImageData(img, 0, 0); }, { data: true });
      lit.premultiplyAlpha = false; lit.generateMipmaps = true;
      const m = make({ map: col, rough, metal: style === 'tower' ? 0.35 : 0, mirror: style === 'tower' ? 0.3 : 0 });
      m.onBeforeCompile = (s) => { s.uniforms.uLamps = U.lamps; s.uniforms.uLit = { value: lit }; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uLamps; uniform sampler2D uLit;').replace('#include <emissivemap_fragment>', 'vec4 win = texture2D(uLit, vUv); totalEmissiveRadiance += win.rgb * win.rgb * step(0.05, win.a) * smoothstep(win.a - 0.02, win.a + 0.02, uLamps * 0.52 + 0.04) * smoothstep(0.0, 0.1, uLamps) * 1.0;'); };
      m.customProgramCacheKey = () => 'front'; return m;
    });
  }

  // ---------- the car's materials ----------
  // everything that is not paint or glass: colour, roughness, metalness and lamps per vertex, so a car needs one call for all of it
  const LAMP_GLSL = 'uniform vec4 uGlow; uniform vec3 uHeadCol; uniform vec3 uSecond;';
  function part(instanced, livery) {
    const m = make({ vertex: true, rough: 0.5, mirror: 1 }); m.userData.mirror = true; give(m); const lambert = m.isMeshLambertMaterial;
    const u = m.userData.u = { uGlow: { value: new THREE.Vector4() }, uHeadCol: { value: new THREE.Color('#fff2d8') }, uSecond: { value: new THREE.Color('#ffffff') } };
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aux; varying vec3 vAux;' + (instanced ? ' attribute vec3 iPaint; attribute vec3 iGlow; varying vec3 vGlow;' : ''))
        .replace('#include <color_vertex>', '#include <color_vertex>\nvAux = aux;' + (instanced ? ' vGlow = iGlow; if (aux.z > 6.5 && aux.z < 8.5) vColor.rgb *= iPaint;' : ''));
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vAux; ' + (instanced ? 'varying vec3 vGlow; ' : '') + LAMP_GLSL)
        .replace('#include <color_fragment>', '#include <color_fragment>\nif (vAux.z > ' + (instanced ? '8.5' : '6.5') + ') diffuseColor.rgb = uSecond;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{ vec4 gl = ' + (instanced ? 'vec4(vGlow, 0.0)' : 'uGlow') + '; float ch = vAux.z; vec3 red = vec3(1.0, 0.012, 0.006); if (ch > 0.5 && ch < 1.5) totalEmissiveRadiance += uHeadCol * gl.x * 3.2; else if (ch > 1.5 && ch < 2.5) totalEmissiveRadiance += red * (gl.y * 0.42 + gl.z * 1.25); else if (ch > 2.5 && ch < 3.5) totalEmissiveRadiance += red * gl.z * 1.5; else if (ch > 3.5 && ch < 4.5) totalEmissiveRadiance += vec3(1.0, 0.95, 0.85) * gl.w * 2.5; else if (ch > 4.5 && ch < 5.5) totalEmissiveRadiance += vec3(1.0, 0.35, 0.03) * gl.y * 0.35; }');
      if (lambert) s.fragmentShader = s.fragmentShader.replace('#include <specularmap_fragment>', 'float specularStrength = clamp(0.42 - vAux.x * 0.6, 0.0, 0.42) + vAux.y * 0.35;');
      else s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vAux.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vAux.y;');
      town(s, instanced); if (livery) Stickers.inject(s, livery, lambert);
    };
    if (livery) m.extensions = { derivatives: true, shaderTextureLOD: true }; m.customProgramCacheKey = () => 'part' + !!instanced + lambert + !!livery; return m;
  }

  // the paint: gloss, metal or matt, a second colour below and a pattern, drawn in the car's own space so that no picture is needed
  // the seven patterns of the shop (data/parts.js › PATTERNS), p = metres in the car's space (z forward), d = half length, height, side line
  const PATTERN = {
    keel: 'k = max(band(p.x, 0.10, 0.44), band(p.x, 0.49, 0.525));',
    signal: 'float a = p.z * 1.35 - (p.y - d.y * 0.42) * 0.9, c = floor(a), f = fract(a), h = (p.y - d.y * 0.30) / (d.y * 0.24); float r = mod(c, 3.0); k = step(0.0, h) * step(h, 1.0) * band(f, 0.05, 0.95) * (r < 0.5 ? edge(0.5 - h) : r < 1.5 ? edge(f - h * 0.9 - 0.05) : max(band(f, 0.05, 0.35), band(f, 0.65, 0.95)));',
    wave: 'float y = p.y - d.y * 0.37 - 0.065 * sin(p.z * 2.9) - 0.022 * sin(p.z * 6.7 + 1.0); k = max(edge(-y), band(y, 0.045, 0.068)); k = max(k * (y < -0.1 ? 1.0 : 0.82), 0.0);',
    rain: 'float a = p.z * 6.0 + p.y * 4.4 + abs(p.x) * 2.0, c = floor(a), h = fract(sin(c * 12.99) * 43758.5), dash = fract(p.y * (2.2 + h) + h * 7.0); k = band(fract(a), 0.34, 0.56) * step(h, smoothstep(0.8, -0.9, p.z / d.x)) * step(dash, 0.72);',
    map: 'vec2 q = vec2(p.z + p.x * 0.35, p.y * 1.1 + abs(p.x) * 0.9); q += 0.10 * sin(q.yx * vec2(2.3, 1.9)); vec2 a = abs(fract(q * vec2(1.6, 2.7)) - 0.5), b = abs(fract(q * vec2(4.8, 8.1) + 0.2) - 0.5); vec2 c = floor(q * vec2(1.6, 2.7)); float on = step(0.45, fract(sin(dot(c, vec2(41.3, 17.9))) * 9173.1)); k = max(edge(0.045 - min(a.x, a.y)), on * edge(0.05 - min(b.x, b.y)) * 0.75);',
    gulls: 'vec2 q = vec2(p.z * 3.0 + p.y * 1.2, p.y * 4.2 + abs(p.x) * 1.6); vec2 c = floor(q); float h = fract(sin(dot(c, vec2(27.1, 61.7))) * 4375.5); vec2 f = fract(q) - 0.5 + (h - 0.5) * 0.24; float s = 0.30 + 0.16 * h, x = abs(f.x) / s, y = f.y - 0.17 * sin(min(x, 1.0) * 2.7) + 0.05; k = edge(0.052 * (1.15 - x) - abs(y)) * step(x, 1.0) * step(0.42, h) * smoothstep(d.x, d.x * 0.35, p.z);',
    split: 'k = edge(p.x - 0.02 * sin(p.z * 4.0));'
  };
  // the light of the town on a car: read from the light map of the city (render/city-mat.js); off in the garage and on the drawing board
  function town(s, instanced) {
    s.uniforms.uTown = U.town; s.uniforms.uTownLight = U.townLight; s.uniforms.uLampsNow = U.lamps; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec4 vTown;').replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 tw = modelMatrix * ' + (instanced ? 'instanceMatrix * ' : '') + 'vec4(transformed, 1.0); vTown = vec4(tw.xyz, normalize(mat3(modelMatrix) * ' + (instanced ? 'mat3(instanceMatrix) * ' : '') + 'normal).y); }');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vTown; uniform float uTown, uLampsNow; uniform sampler2D uTownLight;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif (uTown > 0.5) { vec4 tl = texture2D(uTownLight, vTown.xz / 2048.0); totalEmissiveRadiance += diffuseColor.rgb * tl.rgb * tl.rgb * 1.5 * smoothstep(tl.a * 0.9, tl.a * 0.9 + 0.08, uLampsNow) * (0.5 + 0.5 * max(0.0, vTown.w)); }');
  }
  function paint(p, pattern, patternColor, dims, best, livery) {
    const kind = p.kind || 'metal', q = { gloss: { rough: 0.26, metal: 0.0, mirror: 0.15, coat: 1 }, metal: { rough: 0.29, metal: 0.55, mirror: 0.19, coat: 1 }, matt: { rough: 0.62, metal: 0.25, mirror: 0.05, coat: 0 }, pearl: { rough: 0.24, metal: 0.5, mirror: 0.24, coat: 1 }, mirror: { rough: 0.10, metal: 0.9, mirror: 0.6, coat: 0 } }[kind], flake = kind === 'metal' || kind === 'pearl';
    const m = make({ color: p.a, rough: best && cfg().coat ? q.rough + 0.06 : q.rough * 0.75, metal: q.metal, mirror: q.mirror, coat: best ? q.coat : 0, env: kind === 'matt' ? 0.8 : 1.15 }), pat = PATTERN[pattern] ? pattern : null;
    m.defines = Object.assign(m.defines || {}, {}); const u = { uB: { value: new THREE.Color(p.b || p.a) }, uPat: { value: new THREE.Color(patternColor || '#ffffff') }, uDim: { value: new THREE.Vector3(...dims) }, uTwo: { value: p.b ? 1 : 0 } }; m.userData.u = u;
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCar; varying vec3 vCarN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCar = position; vCarN = normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCar; varying vec3 vCarN; uniform vec3 uB; uniform vec3 uPat; uniform vec3 uDim; uniform float uTwo;\nfloat edge(float v) { float w = fwidth(v) + 1e-4; return smoothstep(-w, w, v); }\nfloat band(float v, float a, float b) { return edge(v - a) * edge(b - v); }')
        .replace('#include <map_fragment>', '{ vec3 p = vCar; vec3 d = uDim; float k = 0.0; diffuseColor.rgb = mix(diffuseColor.rgb, uB, uTwo * edge(d.z - p.y)); ' + (pat ? PATTERN[pat] + ' diffuseColor.rgb = mix(diffuseColor.rgb, uPat, clamp(k, 0.0, 1.0));' : '')
          + (flake ? ' float near = clamp(1.0 - length(vViewPosition) * 0.11, 0.0, 1.0); vec3 g = floor(p * 520.0); float fl = fract(sin(dot(g, vec3(12.9898, 78.233, 37.719))) * 43758.5453); diffuseColor.rgb *= 1.0 + near * (fl - 0.5) * 0.16;' : '') + ' }');
      if (kind === 'pearl') s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{ float side = 1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.gbr * 0.75 + 0.22, smoothstep(0.25, 0.85, side) * 0.8); }');      // seen from the side it is another colour
      if (flake && !m.isMeshLambertMaterial) s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness; diffuseColor.rgb *= mix(0.70, 1.12, pow(clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0.0, 1.0), 1.4));');
      town(s, false); if (livery) Stickers.inject(s, livery, m.isMeshLambertMaterial);
    };
    m.extensions = { derivatives: true, shaderTextureLOD: !!livery }; m.customProgramCacheKey = () => 'paint' + kind + pat + m.type + !!livery; return m;
  }
  const glass = (tint, solid) => shared('glass' + tint + !!solid, () => make({ color: ['#1b2a30', '#0f171b', '#050708'][tint] || '#1b2a30', rough: 0.04, metal: 0, transparent: !solid, opacity: solid ? 1 : [0.62, 0.80, 0.95][tint], mirror: 0.45, env: 1.35 }));

  return { get level() { return level; }, get version() { return version; }, cfg, setLevel, U, map, texture, canvas, make, shared, setEnv, env, ground, wall, facade, part, paint, glass, rng, PATTERNS: Object.keys(PATTERN) };
})();
