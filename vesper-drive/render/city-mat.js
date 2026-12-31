'use strict';
// The materials of the city: one for everything that stands (CityMat.solid), one for every ground (CityMat.ground), leaves, water, and the
// light map: a picture from above of all the light of street lamps, shop windows and neon (CityMat.lights), read by houses, roads and cars.
// All of them share CityMat.U, set once a frame by CityMat.frame(now). Colours are linear; the sun is not reckoned twice: no three lights here.
//
// solid: data = [layer, kind + 16 * district, seed, half metres above the foot], color.a = strength of its own light. Kinds:
//   0 plain · 1 windows (each lit on its own) · 2 sign, bill (its picture shines at night) · 3 lamp (its colour, with the lamps) · 4 always shining
//   5 shop window · 6 plain, under a roof (no sun) · 7 blinking beacon · 8 plain, a race or a mark that always shines a little
// ground: road = [metres right of the middle, metres from the start, length, half width], data = [layer, style, lanes, flags]; style 100+: land, two layers

const CityMat = (() => {
  const SIDE = 2048, TEXELS = 1024, STEP = SIDE / TEXELS;      // the light map repeats every 2048 m: 8 x 8 chunks round the eye
  const v3 = (x = 0, y = 0, z = 0) => ({ value: new THREE.Vector3(x, y, z) }), num = (v = 0) => ({ value: v });
  const U = { uTex: { value: null }, uLight: { value: null }, uSun: v3(0, 1, 0), uSunC: v3(), uTop: v3(), uLow: v3(), uFogC: v3(), uFog: num(), uLamps: Materials.U.lamps, uWet: Materials.U.wet, uTime: Materials.U.time, uZen: v3(), uHor: v3(), uGlowC: v3(), uHour: num(12), uDark: num(-1), uTide: num(0), uDay: num(1), uNoise: { value: null }, uStar: { value: new THREE.Vector2(1e6, 1e6) },
    uShadow: { value: null }, uShadowM: { value: new THREE.Matrix4() }, uShadowOn: num(0), uShadowT: num(1 / 1024), uBeamP: v3(), uBeamD: v3(0, 0, 1), uBeamC: v3(), uBeamK: { value: new THREE.Vector2(80, 0.8) }, uEye: v3(), uLand: { value: null }, uLandBox: { value: new THREE.Vector4() }, uWind: num(0) };
  let map = null, tiles = null, cache = {}, version = -1;

  const COMMON = `precision highp float; precision highp int; precision highp sampler2DArray;
    uniform sampler2DArray uTex; uniform sampler2D uLight, uNoise; uniform vec3 uSun, uSunC, uTop, uLow, uFogC, uZen, uHor, uGlowC, uBeamP, uBeamD, uBeamC; uniform vec2 uStar, uBeamK; uniform float uFog, uLamps, uWet, uTime, uHour, uDark, uTide, uDay;
    float h11(float p) { p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }
    float h21(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    vec3 sky(vec3 d) { float up = max(d.y, 0.0); vec3 c = mix(uHor, uZen, pow(clamp(up * 1.15, 0.0, 1.0), 0.42)); float side = 0.5 + 0.5 * dot(normalize(d.xz + 1e-4), normalize(uSun.xz + 1e-4)); return mix(c, uGlowC, exp(-up * 7.0) * side * side * 0.6); }
    // light of the lamps at a point: colour, and in a the moment they come on
    vec3 lampAt(vec2 p, float h) { vec4 t = texture(uLight, p / ${SIDE.toFixed(1)}); float r = h / 8.0; vec2 far = abs(p - cameraPosition.xz); return t.rgb * t.rgb * 2.2 * smoothstep(t.a * 0.9, t.a * 0.9 + 0.08, uLamps) * (1.0 - smoothstep(760.0, 890.0, max(far.x, far.y))) / (1.0 + r * r * r); }
    vec3 beamAt(vec3 p, vec3 n) { vec3 to = p - uBeamP; float d = length(to); to /= max(d, 0.01); vec3 dir = normalize(uBeamD); float flat2 = dot(normalize(to.xz), normalize(dir.xz)), cone = pow(smoothstep(uBeamK.y, 1.0, flat2), 1.6) * smoothstep(0.30, -0.02, to.y - dir.y), f = clamp(1.0 - d / uBeamK.x, 0.0, 1.0); return uBeamC * cone * f * f * (0.22 + 0.78 * max(0.0, dot(n, -to))) * smoothstep(1.0, 5.0, d); }
    vec3 foggy(vec3 c, float d) { float f = 1.0 - exp(-uFog * uFog * d * d); return mix(c, uFogC, f); }
  `;
  const SHADOW_V = 'uniform mat4 uShadowM; varying vec4 vSh;';
  const SHADOW_F = `uniform sampler2D uShadow; uniform float uShadowOn, uShadowT; varying vec4 vSh;
    float unp(vec4 v) { return dot(v, vec4(255.0 / 256.0 / 16777216.0, 255.0 / 256.0 / 65536.0, 255.0 / 256.0 / 256.0, 255.0 / 256.0)); }
    float shade() { if (uShadowOn < 0.5) return 1.0; vec3 s = vSh.xyz; if (s.x < 0.0 || s.y < 0.0 || s.x > 1.0 || s.y > 1.0 || s.z > 1.0) return 1.0; float z = s.z - 0.0013, r = 0.0; vec2 q = s.xy / uShadowT - 0.5, f = fract(q), b = (floor(q) + 0.5) * uShadowT;      // 3 x 3 cells with soft borders: no grain
      for (int j = 0; j < 3; j++) for (int i = 0; i < 3; i++) { vec2 k = vec2(float(i), float(j)); vec2 g = vec2(i == 0 ? 1.0 - f.x : i == 1 ? 1.0 : f.x, j == 0 ? 1.0 - f.y : j == 1 ? 1.0 : f.y); r += g.x * g.y * step(z, unp(textureLod(uShadow, b + (k - 0.5) * uShadowT, 0.0))); }
      vec2 e = abs(s.xy - 0.5) * 2.0; return mix(r / 4.0, 1.0, smoothstep(0.86, 1.0, max(e.x, e.y))); }`;
  const OUT = '\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n';

  // ---------- what stands ----------
  const SOLID_V = (inst) => `attribute vec4 color; attribute vec4 data; ${inst ? 'attribute vec4 iTint;' : ''} ${SHADOW_V} varying vec3 vP, vN; varying vec2 vUv; varying vec4 vC; varying float vD; flat varying vec4 vK;
    void main() { vec4 w = modelMatrix * ${inst ? 'instanceMatrix * ' : ''}vec4(position, 1.0); vP = w.xyz; vN = mat3(modelMatrix) * ${inst ? 'mat3(instanceMatrix) * ' : ''}normal; vUv = uv; vC = color; vK = data; ${inst ? 'vC.rgb *= iTint.rgb; vC.a *= iTint.a;' : ''} vSh = uShadowM * vec4(w.xyz + vN * 0.05, 1.0); vec4 m = viewMatrix * w; vD = length(m.xyz); gl_Position = projectionMatrix * m; }`;
  const SOLID_F = (low) => COMMON + SHADOW_F + `varying vec3 vP, vN; varying vec2 vUv; varying vec4 vC; varying float vD; flat varying vec4 vK;
    void main() {
      float kind = mod(vK.y + 0.5, 16.0) - 0.5, district = floor((vK.y + 0.5) / 16.0), seed = vK.z, high = vK.w * 0.5; vec3 n = normalize(vN), view = (cameraPosition - vP) / max(vD, 0.01);
      vec4 t = texture(uTex, vec3(vUv, vK.x)); if (!gl_FrontFacing) n = -n; float glass = kind > 0.5 && kind < 1.5 || kind > 4.5 && kind < 5.5 ? smoothstep(0.92, 0.6, t.a) : 0.0, power = abs(district - uDark) < 0.5 ? 0.0 : 1.0;
      vec3 base = mix(t.rgb * vC.rgb, vec3(0.030, 0.042, 0.054) + t.rgb * vC.rgb * 0.07, glass); if (kind > 1.5 && kind < 2.5) base = t.rgb * vC.rgb * 0.8;
      float in2 = kind > 5.5 && kind < 6.5 ? 1.0 : 0.0, wet = uWet * (1.0 - in2); if (n.y > 0.5) base *= 1.0 - 0.45 * wet;
      float sun = max(0.0, dot(n, uSun)); if (sun > 0.0 && in2 < 0.5) sun *= shade(); else sun *= 1.0 - in2;
      float foot = 0.62 + 0.38 * smoothstep(0.0, 5.0, high + max(0.0, n.y) * 9.0);                    // darker where a wall meets the street
      vec3 amb = mix(uLow, uTop, 0.5 + 0.5 * n.y) * mix(foot, 0.22, in2), lamps = lampAt(vP.xz + n.xz * 1.5, max(0.0, high - 1.0)) * 1.7 * (0.55 + 0.45 * max(0.0, 1.0 - abs(n.y)));
      vec3 c = base * (uSunC * sun + amb + lamps * (1.0 - in2) + in2 * vC.a * vec3(1.0, 0.78, 0.50) * 0.75 + beamAt(vP, n));
      if (glass > 0.01) {       // the sky in the panes
        vec3 r = reflect(-view, n); float fr = 0.24 + 0.76 * pow(1.0 - max(0.0, dot(n, view)), 4.0); vec3 s = r.y > 0.0 ? sky(r) : mix(uHor * 0.35, uLow * 0.25, 0.6); float town = smoothstep(0.02, 0.16 + 0.12 * h11(floor(atan(r.x, r.z) * 9.0)), r.y); s *= mix(0.42, 1.0, town);
        s += uSunC * pow(max(0.0, dot(r, uSun)), 340.0) * 5.0 * step(0.5, uDay); c += s * glass * fr * (0.55 + 0.45 * uDay) * (kind > 4.5 ? 0.5 : 1.0);
      }
      if (kind > 0.5 && kind < 1.5 && uLamps > 0.0) {      // every window has its own evening
        vec2 cell = floor(vUv * 4.0), f = fract(vUv * 4.0); float a = h21(cell + seed * 3.7), b = h21(cell.yx + seed * 5.1 + 9.0), k = h21(cell + seed + 31.0), late = uHour > 12.0 ? smoothstep(22.0, 26.0, uHour) : uHour < 5.0 ? 0.55 + 0.35 * smoothstep(0.0, 4.0, uHour) : 0.75 * smoothstep(6.8, 5.0, uHour);
        float on = step(b, vC.a * (1.0 - 0.72 * late)) * smoothstep(a * 0.9, a * 0.9 + 0.03, uLamps) * power; vec3 warm = mix(vec3(1.0, 0.42, 0.11), vec3(1.0, 0.60, 0.26), k), cold = mix(vec3(0.42, 0.66, 1.0), vec3(0.80, 0.90, 1.0), k);
        float isCold = district < 0.5 ? step(0.45, h11(seed + floor(cell.y * 0.5))) : step(0.93, k); vec3 lc = mix(warm, cold, isCold); if (k > 0.965) lc = vec3(0.35, 0.5, 1.0) * (0.7 + 0.3 * sin(uTime * 3.0 + a * 40.0));
        c += lc * t.rgb * glass * on * (0.25 + 0.75 * a) * (0.40 + 0.60 * f.y) * 1.25;
      } else if (kind > 4.5 && kind < 5.5) { float open = uHour > 23.2 || uHour < 5.6 ? step(0.72, h11(seed)) : 1.0; vec3 lc = district < 0.5 ? mix(vec3(0.50, 0.72, 1.0), vec3(1.0, 0.62, 0.30), h11(seed + 3.0)) * 0.62 : vec3(1.0, 0.58, 0.25); lc *= (0.55 + 0.45 * h11(seed + 11.0)) * (0.35 + 0.65 * smoothstep(0.0, 0.9, fract(vUv.y * 2.0))); c += lc * t.rgb * t.rgb * glass * mix(0.10, 1.0, open) * smoothstep(h11(seed + 7.0) * 0.5, h11(seed + 7.0) * 0.5 + 0.1, uLamps) * power * 1.7; }
      else if (kind > 1.5 && kind < 2.5) { float on = smoothstep(h11(seed) * 0.5, h11(seed) * 0.5 + 0.05, uLamps) * power, buzz = seed > 246.5 ? 0.6 + 0.4 * step(0.12, fract(sin(floor(uTime * 9.0) + seed) * 437.0)) : 1.0; c += t.rgb * vC.rgb * on * vC.a * 2.6 * buzz; }
      else if (kind > 2.5 && kind < 3.5) { float on = smoothstep(h11(seed) * 0.86, h11(seed) * 0.86 + 0.04, uLamps) * power; c = mix(c, mix(vC.rgb, vC.rgb * vC.rgb, 0.6) * vC.a * 2.1, on); }
      else if (kind > 3.5 && kind < 4.5) c = vC.rgb * t.rgb * vC.a * 3.2;
      else if (kind > 6.5 && kind < 7.5) c += vC.rgb * vC.a * 4.0 * smoothstep(0.55, 1.0, sin(uTime * 2.2 + seed)) * (1.0 - 0.7 * uDay);
      else if (kind > 7.5) c += t.rgb * vC.rgb * vC.a * (1.6 - 0.9 * uDay);
      gl_FragColor = vec4(foggy(c, vD), 1.0); ${OUT} }`;

  // ---------- every ground ----------
  const GROUND_V = `attribute vec4 color; attribute vec4 data; attribute vec4 road; ${SHADOW_V} varying vec3 vP, vN; varying vec4 vC, vR; varying float vD; flat varying vec4 vK;
    void main() { vP = position; vN = normal; vC = color; vR = road; vK = data; vSh = uShadowM * vec4(position + normal * 0.03, 1.0); vec4 m = viewMatrix * vec4(position, 1.0); vD = length(m.xyz); gl_Position = projectionMatrix * m; if (data.y > 99.0) { vec4 q = projectionMatrix * vec4(m.xyz * 1.0022, 1.0); gl_Position.z = q.z / q.w * gl_Position.w; } }`;   // the land gives way to a road on it
  const GROUND_F = (low) => COMMON + SHADOW_F + `varying vec3 vP, vN; varying vec4 vC, vR; varying float vD; flat varying vec4 vK;
    float ln(float d, float w) { float f = max(fwidth(d), 1e-4); return (1.0 - smoothstep(w - f * 0.5, w + f * 0.5, abs(d))) * min(1.0, w * 2.6 / f); }
    float bitOn(float v, float b) { return mod(floor(v / b), 2.0); }
    float scaleOf(float l) { return l < ${L('cobble')} ? 0.16 : l < ${L('slabs')} ? 0.30 : l < ${L('grass')} ? 0.235 : l < ${L('deck')} ? 0.17 : l < ${L('yard')} ? 0.25 : l < ${L('seabed')} ? 0.115 : l < ${L('rock')} ? 0.12 : 0.085; }
    vec3 lay(float l) { float s = scaleOf(l); vec3 a = texture(uTex, vec3(vP.xz * s, l)).rgb; ${low ? '' : 'float far = smoothstep(25.0, 120.0, vD); if (far > 0.01) a = mix(a, texture(uTex, vec3(vP.zx * s * 0.23 + 0.37, l)).rgb, far * 0.65);'} return a; }
    void main() {
      vec3 n = normalize(vN); float style = vK.y, hw = vR.w, lat = vR.x, s = vR.y, len = vR.z, flags = vK.w; bool land = style > 99.0; vec4 N1 = texture(uNoise, vP.xz * 0.017), N2 = texture(uNoise, vP.xz * 0.11); float big = N1.r, fine = N2.r;
      vec3 a = lay(vK.x) * vC.rgb; float wear = 0.0, mark = 0.0; vec3 markC = vec3(0.78, 0.78, 0.74); float hard = 1.0;
      if (land) { float k = smoothstep(0.35, 0.65, vR.x + (fine - 0.5) * 0.5 + (big - 0.5) * 0.3); if (k > 0.004 && vK.z != vK.x) a = mix(a, lay(vK.z) * vC.rgb, k); hard = flags; a *= 0.82 + 0.36 * big;
        vec2 q = vP.xz - uStar; float d = length(q);
        if (d < 47.0 && abs(vK.x - ${CityTex.L.cobble}.0) < 0.5) {      // the star of light stone before the cathedral
          float w = atan(q.x, q.y), e = max(fwidth(d), 0.02), w4 = (fract(w * 0.63662 + 0.5) - 0.5) * 1.5708, w8 = (fract(w * 0.63662) - 0.5) * 1.5708, st = 0.0;
          for (int i = 0; i < 3; i++) { float r = i == 0 ? 46.0 : i == 1 ? 31.0 : 12.0; st = max(st, 1.0 - smoothstep(0.55 - e, 0.55 + e, abs(d - r))); }
          vec2 A = d * vec2(cos(w4), abs(sin(w4))), B = d * vec2(cos(w8), abs(sin(w8)));      // straight pointed rays: four long, four short between them
          float ray = max(smoothstep(-e, e, min(A.x * 0.40, (30.0 - A.x) * 0.17) - A.y), 0.6 * smoothstep(-e, e, min(B.x * 0.40, (21.0 - B.x) * 0.22) - B.y)); st = max(st, ray); st = max(st, step(d, 2.6));
          a = mix(a, a * 0.62, step(d, 45.4) * step(31.5, d) * 0.55); a = mix(a, vec3(0.62, 0.55, 0.44) * (0.72 + 0.5 * dot(a, vec3(0.9))), st * 0.85);
        }
        if (abs(vK.x - ${CityTex.L.grass}.0) < 0.5 && k < 0.5) {      // dry stripes and flowers in the grass
          float m = texture(uNoise, vP.xz * 0.0061 + 0.3).r, near = 1.0 - smoothstep(${low ? "15.0, 45.0" : "22.0, 70.0"}, vD); a = mix(a, a * vec3(1.35, 1.12, 0.62), smoothstep(0.50, 0.68, m) * 0.6); vec2 c2 = floor(vP.xz * 3.2), f2 = fract(vP.xz * 3.2) - 0.5; float h = h21(c2), bed = smoothstep(0.52, 0.60, texture(uNoise, vP.zx * 0.013 + 0.7).r);
          a = mix(a, h > 0.985 ? vec3(0.80, 0.30, 0.34) : h > 0.972 ? vec3(0.86, 0.72, 0.22) : vec3(0.82, 0.84, 0.88), step(0.955, h) * bed * near * smoothstep(0.34, 0.22, length(f2)));
        } }
      else {
        a *= 0.88 + 0.24 * big; float lanes = max(1.0, vK.z), one = bitOn(flags, 32.0), e = len - s;
        if (style > 0.5 && style < 4.5) {
          float inner = hw - 0.7, lw = 2.0 * inner / lanes, u = (lat + inner) / lw, tr = abs(fract(u) - 0.5) * lw; a *= 1.0 - 0.13 * smoothstep(0.55, 0.0, abs(tr - 0.78)) * (0.6 + 0.6 * big); a = mix(a, a * 0.62, smoothstep(0.60, 0.64, fine) * smoothstep(0.55, 0.6, big) * 0.55);   // tracks of the wheels, old patches
          float seam = ln(tr - lw * 0.5 + 0.02, 0.02) * 0.35; a *= 1.0 - seam; float room = smoothstep(1.5, 2.0, min(s, e));
          float nearest = floor(u + 0.5), dl = (u - nearest) * lw, inside = step(0.5, nearest) * step(nearest, lanes - 0.5), mid = one > 0.5 ? 0.0 : step(abs(nearest - lanes * 0.5), 0.25);
          float endKeep = step(7.0, min(s, e)); if (style > 3.5) endKeep = 1.0;
          float dash = smoothstep(0.0, 0.1, 3.0 - mod(s, 9.0)) , longDash = smoothstep(0.0, 0.1, 6.0 - mod(s, 18.0));
          if (style < 1.5) { mark = inside * ln(dl, 0.075) * longDash; mark = max(mark, ln(abs(lat) - hw + 0.55, 0.10)); }
          else if (style < 2.5) { mark = inside * (1.0 - mid) * ln(dl, 0.06) * dash * endKeep; mark = max(mark, mid * ln(abs(dl) - 0.16, 0.055) * room); mark = max(mark, ln(abs(lat) - hw + 0.35, 0.05) * room * 0.8); }
          else if (style < 3.5) { mark = inside * ln(dl, 0.06) * (mid > 0.5 ? max(dash, 1.0 - endKeep) : dash * endKeep) * room; mark = max(mark, ln(abs(lat) - hw + 0.3, 0.045) * room * 0.55); }
          else { mark = inside * ln(dl, 0.07) * longDash; mark = max(mark, ln(abs(lat) - hw + 0.9, 0.10)); float k = step(hw - 0.7, abs(lat)); a = mix(a, mix(vec3(0.62, 0.05, 0.04), vec3(0.75), step(1.5, mod(s, 3.0))), k * 0.9); }
          float za = bitOn(flags, 1.0) * step(1.6, s) * step(s, 4.6), zb = bitOn(flags, 2.0) * step(1.6, e) * step(e, 4.6); if (za + zb > 0.0 && abs(lat) < hw - 0.35) mark = max(mark, 1.0 - smoothstep(0.24, 0.26 + fwidth(lat), abs(mod(lat + 0.5, 1.0) - 0.5)));
          float left = one > 0.5 ? 1.0 : 0.0, sa = bitOn(flags, 4.0) * step(5.6, s) * step(s, 6.05) * max(left, step(lat, 0.0)), sb = bitOn(flags, 8.0) * step(5.6, e) * step(e, 6.05) * max(left, step(0.0, lat)); if (abs(lat) < hw - 0.35) mark = max(mark, max(sa, sb));
          if (bitOn(flags, 16.0) > 0.5) { float d = lat > 0.0 ? e : s, x = lat > 0.0 ? 1.0 : -1.0; if ((one < 0.5 || lat > 0.0) && d > 10.0 && d < 15.0) { float c = floor(u), which = lat > 0.0 ? (c >= lanes - 0.5 - 0.6 ? 3.0 : c < lanes * 0.5 + 0.5 && lanes > 3.5 ? 1.0 : 0.0) : (c < 0.5 ? 3.0 : c > lanes * 0.5 - 1.5 && lanes > 3.5 ? 1.0 : 0.0); vec2 q = vec2((fract(u) - 0.5) * lw * x / 2.2 + 0.5, 1.0 - (d - 10.0) / 5.0); q.y = 1.0 - q.y; q.y = (15.0 - d) / 5.0; if (q.x > 0.0 && q.x < 1.0) mark = max(mark, textureLod(uTex, vec3((vec2(mod(which, 2.0), 1.0 - floor(which / 2.0)) + vec2(q.x, q.y)) * 0.5, ${L('arrows')}), log2(max(1.0, vD * 0.11))).a); } }
          mark *= 0.66 + 0.34 * smoothstep(0.34, 0.5, fine); if (style > 1.5) { float g = smoothstep(hw - 0.55, hw - 0.1, abs(lat)); a *= 1.0 - 0.34 * g; }
        } else if (style > 4.5 && style < 5.5) { float r = abs(abs(lat) - 1.0); a *= 1.0 - 0.22 * smoothstep(0.5, 0.1, r) * (0.5 + big); a *= 0.9 + 0.1 * smoothstep(hw, hw - 1.2, abs(lat)); hard = 0.35; }
        else if (style > 5.5 && style < 6.5) { hard = 1.0; a += vec3(0.30, 0.19, 0.09) * uLamps * 0.5; }
        a = mix(a, markC, mark * vC.a);
      }
      float damp = smoothstep(0.5, 0.1, vP.y - uTide) * step(900.0, vP.z) * step(vP.y, 3.0), in2 = bitOn(flags, 64.0) * (land ? 0.0 : 1.0), wet = max(uWet, damp * 0.8) * (1.0 - in2), pud = smoothstep(0.50, 0.68, big * 0.55 + fine * 0.45) * hard * wet * smoothstep(0.85, 0.99, n.y);
      float shine = wet * hard; a *= 1.0 - wet * (0.42 + 0.16 * pud);
      float sun = max(0.0, dot(n, uSun)); if (sun > 0.0 && in2 < 0.5) sun *= shade(); else sun *= 1.0 - in2;
      vec3 lamps = lampAt(vP.xz, 0.0) * 3.4 + (land ? vec3(0.085, 0.07, 0.06) : vec3(0.20, 0.17, 0.15)) * uLamps; if (land || style < 0.5) { float l = dot(lamps, vec3(0.30, 0.55, 0.15)); lamps = mix(vec3(l), lamps, 0.55) / (1.0 + 0.42 * l); }      // light stone takes the light of the town calmly: no violet pavements
      vec3 c = a * (uSunC * sun + mix(uLow, uTop, 0.5 + 0.5 * n.y) * (in2 > 0.5 ? 0.25 : 0.92) + (in2 > 0.5 ? vec3(1.0, 0.80, 0.55) * 0.85 : lamps) + beamAt(vP, n));
      if (shine > 0.01) {      // the sky on wet stone: strong only at a flat look, broken by the grain; never more than the sky gives
        vec3 view = (cameraPosition - vP) / max(vD, 0.01), nn = normalize(n + vec3(fine - 0.5, 0.0, N2.g - 0.5) * 0.10 * (1.0 - pud)), r = reflect(-view, nn); float fr = 0.02 + 0.98 * pow(1.0 - max(0.0, dot(nn, view)), 5.0); vec3 sk = sky(r); sk = mix(min(sk, uHor * 1.1), sk, 0.5) * smoothstep(-0.02, 0.22, r.y);
        c += sk * fr * shine * mix(0.30, 0.85, pud) + lamps * shine * (land ? mix(0.01, 0.04, pud) : mix(0.022, 0.10, pud)) + uSunC * pow(max(0.0, dot(r, uSun)), 90.0) * shine * 0.5 * uDay * step(0.5, sun);
      }
      gl_FragColor = vec4(foggy(c, vD), 1.0); ${OUT} }`;
  function L(name) { return (CityTex.L[name] - 0.5).toFixed(1) === 'NaN' ? '0.0' : name === 'arrows' ? CityTex.L[name].toFixed(1) : (CityTex.L[name] - 0.5).toFixed(1); }

  // ---------- leaves: instanced cards; normals point out of the crown ----------
  const LEAF_V = `attribute vec4 color; attribute vec4 data; attribute vec4 iTint; attribute vec4 mid; uniform float uTime, uWind; ${SHADOW_V} varying vec3 vP, vN; varying vec2 vUv; varying vec4 vC; varying float vD; flat varying float vL;
    void main() { vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0); vN = mat3(instanceMatrix) * normal;
      if (mid.w > 0.0) {      // a bunch of leaves always turns its face to the eye: seen from the edge it would be a ragged line
        float a = mid.x * 7.0 + mid.z * 5.0 + mid.y * 3.0; vec2 q = mat2(cos(a), sin(a), -sin(a), cos(a)) * (uv * 2.0 - 1.0); vec3 o = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]) * q.x + vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]) * q.y;
        w = modelMatrix * instanceMatrix * vec4(mid.xyz, 1.0); w.xyz += o * mid.w * length(instanceMatrix[1].xyz); vN = normalize(vN) + o * 0.55; }
      float k = position.y * 0.02 * (1.0 + uWind); w.x += sin(uTime * 1.3 + w.x * 0.2 + position.y) * k; w.z += cos(uTime * 1.1 + w.z * 0.2) * k * 0.7; vP = w.xyz; vUv = uv; vC = vec4(color.rgb * iTint.rgb, color.a); vL = data.x; vSh = uShadowM * vec4(w.xyz, 1.0); vec4 m = viewMatrix * w; vD = length(m.xyz); gl_Position = projectionMatrix * m; }`;
  const LEAF_F = () => COMMON + SHADOW_F + `varying vec3 vP, vN; varying vec2 vUv; varying vec4 vC; varying float vD; flat varying float vL;
    void main() { vec4 t = texture(uTex, vec3(vUv, vL)); if (vC.a < 0.5) t.a = 1.0;
      else { vec2 e = fwidth(vUv) * 512.0; t.rgb *= 0.62 / max(t.a, 0.42); t.rgb = mix(vec3(dot(t.rgb, vec3(0.3, 0.6, 0.1))), t.rgb, 0.86); t.a *= 1.0 + 0.22 * max(0.0, log2(max(e.x, e.y))); }      // no dark rim from the empty points beside a leaf; a far crown stays full
      if (t.a < 0.42) discard; vec3 n = normalize(vN); float sun = clamp(dot(n, uSun) * 0.72 + 0.22, 0.0, 1.0) * mix(0.35, 1.0, shade()); vec3 a = t.rgb * vC.rgb * (1.0 - 0.25 * uWet), c = a * (uSunC * sun + mix(uLow, uTop, 0.5 + 0.5 * n.y) + lampAt(vP.xz, 2.0) * 0.9 + beamAt(vP, n) * 0.8); gl_FragColor = vec4(foggy(c, vD), 1.0); ${OUT} }`;

  // ---------- water ----------
  const WATER_V = 'attribute float still; varying vec3 vP; varying float vD, vS; uniform float uTide; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vS = still; vec4 m = viewMatrix * w; vD = length(m.xyz); gl_Position = projectionMatrix * m; }';
  const WATER_F = COMMON + `uniform sampler2D uLand; uniform vec4 uLandBox; varying vec3 vP; varying float vD, vS;
    void main() { vec3 view = (cameraPosition - vP) / max(vD, 0.01); vec2 p = vP.xz; float t = uTime, amp = mix(0.22, 0.07, vS) * smoothstep(900.0, 60.0, vD) + 0.02; vec4 a = texture(uNoise, p * 0.021 + vec2(t * 0.006, t * 0.004)), b = texture(uNoise, p * 0.067 - vec2(t * 0.011, -t * 0.009)), e = texture(uNoise, p * 0.23 + vec2(-t * 0.03, t * 0.02));
      vec2 g = vec2(a.r + b.r * 0.7 + e.r * 0.35 - 1.02, texture(uNoise, p.yx * 0.023 + t * 0.005).r + texture(uNoise, p.yx * 0.071 - t * 0.010).r * 0.7 + e.r * 0.35 - 1.02) * amp * 2.4; vec3 n = normalize(vec3(g.x, 1.0, g.y));
      vec2 q = (p - uLandBox.xy) / uLandBox.zw; float landY = all(greaterThan(q, vec2(0.0))) && all(lessThan(q, vec2(1.0))) ? texture(uLand, q).r * 24.0 - 12.0 : -9.0, deep = max(0.0, vP.y - landY);
      vec3 r = reflect(-view, n); r.y = abs(r.y); float fr = 0.02 + 0.98 * pow(1.0 - max(0.0, dot(n, view)), 5.0); vec3 body = mix(vec3(0.10, 0.30, 0.30), vec3(0.012, 0.075, 0.11), smoothstep(0.3, 5.0, deep)), light = uSunC * max(0.0, uSun.y) * 0.5 + uTop; vec3 c = body * light * 0.75;
      c = mix(c, sky(r) * vec3(0.86, 0.95, 1.0), fr * 0.78); c += uSunC * pow(max(0.0, dot(r, uSun)), 420.0) * 3.0 + uSunC * pow(max(0.0, dot(r, uSun)), 40.0) * 0.10; c += lampAt(p, 3.0) * 0.10 * (0.4 + 1.2 * e.r);
      float edge = 1.0 - smoothstep(0.0, 0.55, deep), lap = smoothstep(0.45, 0.62, a.r * 0.4 + e.r * 0.6 + 0.22 * sin(deep * 9.0 - t * 1.1)); float foam = edge * lap * (1.0 - vS * 0.6); c = mix(c, (light + lampAt(p, 0.0) * 0.6) * 0.72, foam * 0.75);
      float alpha = clamp(smoothstep(0.0, 1.7, deep) + fr + foam * 0.5, 0.12, 1.0) * smoothstep(-0.02, 0.05, vP.y - landY); gl_FragColor = vec4(foggy(c, vD), alpha); ${OUT} }`;

  function get(name) {
    if (version !== Materials.version) { for (const k in cache) cache[k].dispose(); cache = {}; version = Materials.version; } if (cache[name]) return cache[name];
    const low = Materials.level === 'low', make = (vertexShader, fragmentShader, o = {}) => new THREE.ShaderMaterial({ uniforms: U, vertexShader, fragmentShader, fog: false, ...o });
    if (name === 'solid') return (cache.solid = make(SOLID_V(false), SOLID_F(low))); if (name === 'solidInst') return (cache.solidInst = make(SOLID_V(true), SOLID_F(low))); if (name === 'ground') return (cache.ground = make(GROUND_V, GROUND_F(low), { extensions: { derivatives: true } }));
    if (name === 'leaf') return (cache.leaf = make(LEAF_V, LEAF_F(), { side: THREE.DoubleSide, alphaToCoverage: false })); if (name === 'water') return (cache.water = make(WATER_V, WATER_F, { transparent: true, depthWrite: false }));
    return null;
  }

  // ---------- the light map ----------
  function initLights() {
    if (map) map.dispose(); tiles = new Map(); map = new THREE.DataTexture(new Uint8Array(TEXELS * TEXELS * 4), TEXELS, TEXELS, THREE.RGBAFormat); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.magFilter = map.minFilter = THREE.LinearFilter; map.generateMipmaps = false; map.needsUpdate = true; U.uLight.value = map; U.uNoise.value = Materials.map('noise');
  }
  // lamps of one chunk → its tile: [{x, z, r, c: [r, g, b] linear, p, when, long?, a?}], light beyond the edge of the tile is given by the neighbours' lists
  let work = null, bytes = null;      // the memory of the last tile: the answer holds until the next one
  function tile(cx, cz, size, lamps) {
    const n = size / STEP, d = work && work.length === n * n * 4 ? work.fill(0) : (work = new Float32Array(n * n * 4)), x0 = cx * size, z0 = cz * size;
    for (const l of lamps) {
      const i0 = Math.max(0, Math.floor((l.x - l.r - x0) / STEP)), i1 = Math.min(n - 1, Math.ceil((l.x + l.r - x0) / STEP)), j0 = Math.max(0, Math.floor((l.z - l.r - z0) / STEP)), j1 = Math.min(n - 1, Math.ceil((l.z + l.r - z0) / STEP));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const dx = x0 + (i + 0.5) * STEP - l.x, dz = z0 + (j + 0.5) * STEP - l.z, q = 1 - Math.sqrt(dx * dx + dz * dz) / l.r; if (q <= 0) continue; const f = l.p * q * q * (1.6 - 0.6 * q), k = (j * n + i) * 4; d[k] += l.c[0] * f; d[k + 1] += l.c[1] * f; d[k + 2] += l.c[2] * f; if (f > 0.02) d[k + 3] = d[k + 3] ? Math.min(d[k + 3], l.when + 0.001) : l.when + 0.001; }
    }
    const out = bytes && bytes.length === d.length ? bytes : (bytes = new Uint8Array(d.length)); for (let k = 0; k < d.length; k += 4) { const m = Math.max(d[k], d[k + 1], d[k + 2]), s = m > 0 ? (m / (1 + m * 0.42)) / m : 0; for (let e = 0; e < 3; e++) out[k + e] = Math.min(255, 255 * Math.sqrt(d[k + e] * s / 2.2)); out[k + 3] = 255 * d[k + 3]; } return out;     // many lamps in one place never add up to white
  }
  function putTile(renderer, cx, cz, size, data) {
    const n = size / STEP, k = SIDE / size, i = ((cx % k) + k) % k, j = ((cz % k) + k) % k, gl = renderer.getContext(); renderer.initTexture(map); const id = renderer.properties.get(map).__webglTexture; renderer.state.activeTexture(gl.TEXTURE0); renderer.state.bindTexture(gl.TEXTURE_2D, id); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.texSubImage2D(gl.TEXTURE_2D, 0, i * n, j * n, n, n, gl.RGBA, gl.UNSIGNED_BYTE, data);
  }
  // heights of the land for the shore: 1 texel = one point of the terrain
  function land(T) { const d = new Uint8Array(T.nx * T.nz * 4); for (let i = 0; i < T.nx * T.nz; i++) { d[i * 4] = Math.max(0, Math.min(255, (T.h[i] + 12) / 24 * 255)); d[i * 4 + 3] = 255; } const t = new THREE.DataTexture(d, T.nx, T.nz, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; if (U.uLand.value) U.uLand.value.dispose(); U.uLand.value = t; U.uLandBox.value.set(T.x0 - T.step / 2, T.z0 - T.step / 2, T.nx * T.step, T.nz * T.step); }

  const set = (u, c, k = 1) => { const v = u.value; v.x = c[0] * k; v.y = c[1] * k; v.z = c[2] * k; };
  function frame(now, world) {
    set(U.uSun, now.from); set(U.uSunC, now.light, now.power); const dusk = now.amb * (1 - 0.18 * now.lamps * (1 - now.day)); set(U.uTop, now.ambTop, dusk); set(U.uLow, now.ambLow, dusk); set(U.uFogC, now.fogColor); set(U.uZen, now.zenith); set(U.uHor, now.horizon); set(U.uGlowC, now.glow); U.uFog.value = now.fog; U.uHour.value = now.hour; U.uDay.value = now.day; U.uTex.value = CityTex.texture.value; Materials.U.townLight.value = map; U.uTide.value = world && world.city ? world.city.tide.y : 0; U.uWind.value = now.cover;
    const s = Light.sun, on = s && s.castShadow && s.shadow.map; U.uShadowOn.value = on ? 1 : 0; if (on) { U.uShadow.value = s.shadow.map.texture; U.uShadowM.value = s.shadow.matrix; U.uShadowT.value = 1 / s.shadow.mapSize.x; }
    const b = Light.spot, k = Light.lamp; if (b && k.on > 0) { U.uBeamK.value.set(k.far, k.edge); U.uBeamP.value.copy(b.position); U.uBeamD.value.copy(b.target.position).sub(b.position).normalize(); U.uBeamC.value.set(b.color.r, b.color.g, b.color.b).multiplyScalar(k.on * 1.5); } else U.uBeamC.value.set(0, 0, 0);
  }
  return { U, get, frame, initLights, tile, putTile, land, SIDE, STEP, get map() { return map; }, lost() { version = -1; } };
})();
