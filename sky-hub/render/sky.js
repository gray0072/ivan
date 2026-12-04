'use strict';

// Sky Hub — render/sky.js: the light and the weather over the map (spec/contracts.md § 8), drawn in screen px every
// frame after the map and its lamps' tint: falling snow in three depths drifting with the wind and the camera, rain
// streaks with splashes on the ground, fog banks, the storm (a dark tint, gusts that shake the snow and the rain,
// lightning now and then from t: a flash and a bolt), the heat haze of the south (bands of shimmering air rising),
// volcanic ash (a grey-brown haze, ash clouds, falling specks) and the aurora's ribbons at the top of a northern night
// sky, faded towards the map. Stateless: every particle's place is a function of t, the wind and the camera, so the
// same o draws the same picture. Cheap: a few hundred particles at most (scaled by the screen's area), batched into a
// handful of paths; the soft layers (fog banks, ash clouds, storm shadows, the aurora) are a few filled paths drawn
// straight on the map — no offscreen canvas, no read-back, no drawImage (the costly call where the page is rendered in
// software) — and the washes of every effect are merged into one fill.
// `Sky.light` gives the tint of the hour by the real sun: dawn and dusk, the night, the light summer nights of the
// north (no real dark in June at 67–68° N, a blue twilight at 59° N) and its dark winter days. No dependency on other
// files. Owner: sessions 3–4 · art track.
//
//   Sky.draw(c, w, h, o)   o = { t (s), hour (0–24), snow, rain, fog, wind (0..1 each), windDir (rad, screen: where the
//       wind blows to, 0 = right, π/2 = down), storm, heat, ash (0..1), aurora (0..1), zoom, camX, camY }.
//       camX/camY: the camera's place in screen px at the present zoom (the map's scroll), so what falls moves with
//       the map when it is panned. Beyond the contract: o.night (0..1, Sky.light(...).night — the aurora shows and the
//       snow and rain darken by it; from `hour` alone when absent). Draws only over what is there, so it may as well
//       go on an overlay canvas of its own (cleared each frame).
//   Sky.light(hour, month, lat)  → { tint: css colour, alpha, night: 0..1, sun: the sun's elevation (°), warm: 0..1 }
//       month 0..11 (0 = January, Calendar.of(...).m; fractions allowed), lat in degrees north. Lay it over the map
//       with Sky.shade (or fillStyle = tint, globalAlpha = alpha, fillRect); night is for the lamps and windows.
//   Sky.shade(c, w, h, L)   fills the screen with L's tint (L = Sky.light(...))
//   Sky.flash(t, storm)     → 0..1 the lightning's brightness at t (for a thunderclap or the lamps)

const Sky = (() => {
  const TAU = Math.PI * 2, RAD = Math.PI / 180;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const mod = (a, n) => ((a % n) + n) % n;
  // a table of random numbers: particle i's k-th (k < 6)
  const RND = new Float32Array(8192);
  { let s = 0x2468ace1; for (let i = 0; i < RND.length; i++) { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; RND[i] = ((t ^ (t >>> 14)) >>> 0) / 4294967296; } }
  const R = (i, k) => RND[(i * 6 + k) & 8191];
  function hashN(n) { let h = Math.imul((n | 0) ^ 0x5bd1e995, 0x9e3779b1); h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; return (h >>> 0) / 4294967296; }

  function rgbOf(c) { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  const mixRGB = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const css = (p, a) => (a == null ? 'rgb(' : 'rgba(') + Math.round(p[0]) + ',' + Math.round(p[1]) + ',' + Math.round(p[2]) + (a == null ? ')' : ',' + Math.round(a * 1000) / 1000 + ')');

  // ---------- the light of the hour ----------
  function sunElevation(hour, month, lat) {
    const doy = 15.2 + month * 30.44;
    const decl = -23.44 * Math.cos(TAU * (doy + 10) / 365) * RAD, L = lat * RAD, H = (hour - 12) * 15 * RAD;
    return Math.asin(clamp(Math.sin(L) * Math.sin(decl) + Math.cos(L) * Math.cos(decl) * Math.cos(H), -1, 1)) / RAD;
  }
  const DEEP = rgbOf('#0a1230'), BLUE = rgbOf('#34488a'), ORANGE = rgbOf('#ff9650'), PINK = rgbOf('#d8607a');
  function light(hour, month, lat) {
    const el = sunElevation(+hour || 0, +month || 0, lat == null ? 59 : +lat);
    // the gloom: 0 with the sun 8° up, 1 at 14° under the horizon — the blue twilight of a northern summer night
    // and of a Lapland winter noon stays between
    const gl = clamp((8 - el) / 22, 0, 1), aN = 0.66 * Math.pow(gl, 1.6);
    const N = mixRGB(BLUE, DEEP, clamp((-el - 2) / 10, 0, 1));
    // dawn and dusk: orange with the sun just up, pink just under
    const warm = clamp(1 - Math.abs(el - 1.5) / 7.5, 0, 1), aW = 0.2 * warm;
    const Wc = mixRGB(ORANGE, PINK, clamp((1.5 - el) / 7, 0, 1));
    const alpha = aW + aN * (1 - aW);
    const tint = alpha > 0 ? [0, 1, 2].map((k) => (Wc[k] * aW + N[k] * aN * (1 - aW)) / alpha) : [255, 250, 240];
    const t = clamp((2 - el) / 12, 0, 1);
    return { tint: css(tint), alpha: Math.round(alpha * 1000) / 1000, night: Math.round(t * t * (3 - 2 * t) * 1000) / 1000, sun: Math.round(el * 10) / 10, warm: Math.round(warm * 100) / 100 };
  }
  function shade(c, w, h, L) {
    if (!L || !(L.alpha > 0)) return;
    c.save(); c.globalAlpha = L.alpha; c.fillStyle = L.tint; c.fillRect(0, 0, w, h); c.restore();
  }
  // a rough night from the hour alone (when o.night is not given)
  const nightOfHour = (hour) => { const x = Math.cos(((+hour || 12) - 0.5) / 24 * TAU); return clamp((x - 0.15) / 0.55, 0, 1); };

  // ---------- lightning ----------
  // the time is cut into slots; a slot may hold one flash (more often in a stronger storm)
  function strike(t, storm) {
    if (!(storm > 0.05)) return null;
    const P = 9 - 5 * storm, k = Math.floor(t / P);
    if (hashN(k * 3 + 1) > 0.3 + 0.6 * storm) return null;
    const d = t - k * P - (0.4 + hashN(k * 3 + 2) * (P - 1.8));
    if (d < 0 || d > 1.3) return null;
    const a = d < 0.06 ? 1 : d < 0.12 ? 0.22 : d < 0.2 ? 0.85 : 0.85 * Math.exp(-(d - 0.2) * 5);
    return { a, d, k };
  }
  const flash = (t, storm) => { const s = strike(t, storm); return s ? Math.round(s.a * 1000) / 1000 : 0; };


  // ---------- banks: fog, ash clouds, the storm's cloud shadows ----------
  // soft shapes drawn straight on the map (no canvases to stretch: a drawImage of a canvas is what costs most in a
  // software-rendered page): every bank is a pair of ellipses, the banks of a layer are one path filled in `rings`
  // nested steps of a fraction of the alpha each, so their edges fade and overlapping banks do not add up
  function banks(c, w, h, n, colr, alpha, speed, size, seed, par, flat, rings, mv) {
    const M = w * size * 0.6, W2 = w + 2 * M, H2 = h + 2 * M * flat;
    c.fillStyle = css(colr, alpha / rings);
    for (let k = 0; k < rings; k++) {
      const q = 1 - k * (0.62 / rings);
      c.beginPath();
      for (let i = 0; i < n; i++) {
        const j = seed + i, rx = w * size * (0.3 + 0.3 * R(j, 2)) * q, ry = rx * flat * (0.8 + 0.4 * R(j, 3));
        const x = mod(R(j, 0) * W2 + speed * (0.6 + 0.8 * R(j, 4)) * mv.x - mv.camX * par, W2) - M;
        const y = mod(R(j, 1) * H2 + speed * 0.4 * mv.y - mv.camY * par, H2) - M * flat;
        c.moveTo(x + rx, y); c.ellipse(x, y, rx, ry, 0, 0, TAU);
        const x2 = x + rx * (R(j, 5) - 0.5) * 0.9, y2 = y - ry * 0.45, r2 = rx * 0.6;
        c.moveTo(x2 + r2, y2); c.ellipse(x2, y2, r2, ry * 0.8, 0, 0, TAU);
      }
      c.fill();
    }
  }

  function draw(c, w, h, o) {
    o = o || {};
    const t = +o.t || 0, wind = clamp(+o.wind || 0, 0, 1), dir = o.windDir == null ? 0 : +o.windDir;
    const snow = clamp(+o.snow || 0, 0, 1), rain = clamp(+o.rain || 0, 0, 1), fog = clamp(+o.fog || 0, 0, 1);
    const storm = clamp(+o.storm || 0, 0, 1), heat = clamp(+o.heat || 0, 0, 1), ash = clamp(+o.ash || 0, 0, 1), aurora = clamp(+o.aurora || 0, 0, 1);
    const night = o.night != null ? clamp(+o.night, 0, 1) : nightOfHour(o.hour);
    const zoom = o.zoom > 0 ? +o.zoom : 1, zs = Math.sqrt(clamp(zoom, 0.4, 3)), camX = +o.camX || 0, camY = +o.camY || 0;
    const area = clamp(w * h / (1280 * 720), 0.12, 1.6);
    const wx = Math.cos(dir), wy = Math.sin(dir);
    // the gusts: the wind's speed × (1 + k·(0.6 sin 0.41t + 0.4 sin(1.27t + 2))), integrated so nothing jumps
    const gk = 0.15 + 0.55 * storm, gustT = t + gk * (-(0.6 / 0.41) * Math.cos(0.41 * t) - (0.4 / 1.27) * Math.cos(1.27 * t + 2));
    c.save();

    // 1. every wash merged into one fill (falling snow comes with an overcast sky: the flakes show over snow)
    const washes = [
      [rgbOf('#ffcf8a'), 0.07 * heat], [rgbOf('#7a88a0'), 0.16 * snow], [rgbOf('#5a6878'), 0.12 * rain], [rgbOf('#141a2a'), 0.36 * storm],
      [rgbOf('#8e877e'), 0.5 * ash], [night > 0.5 ? mixRGB(rgbOf('#dfe5ea'), rgbOf('#5a6478'), night) : rgbOf('#dfe5ea'), 0.52 * fog]
    ];
    let A = 0, col = [0, 0, 0];
    for (const [p, a] of washes) { if (a <= 0) continue; col = [0, 1, 2].map((k) => p[k] * a + col[k] * (1 - a)); A = a + A * (1 - a); }
    if (A > 0.004) { c.globalAlpha = 1; c.fillStyle = css(col.map((v) => v / A), A); c.fillRect(0, 0, w, h); }

    // 2. the heat haze: the air shimmering in bands that rise slowly
    if (heat > 0.03) heatHaze(c, w, h, t, heat, zs, camY);

    // 3. banks: fog, ash clouds, the storm's cloud shadows racing with the wind
    const mv = { x: wx * gustT, y: wy * t, camX, camY };
    // the storm's cloud shadows over rain; in snow, white gusts of blowing snow instead
    const shadow = storm * (1 - snow), drift = Math.max(storm, wind) * snow;
    if (shadow > 0.02) banks(c, w, h, 5, rgbOf('#0e121c'), 0.16 * shadow, 60 + 80 * wind, 0.45, 300, 1, 0.45, 2, mv);
    if (drift > 0.05) banks(c, w, h, 6, mixRGB([240, 244, 250], rgbOf('#8a96b0'), night * 0.7), 0.3 * drift, 90 + 160 * wind, 0.42, 400, 1.1, 0.22, 3, mv);
    if (ash > 0.02) banks(c, w, h, 6, rgbOf('#6a6058'), 0.4 * ash, 14 + 30 * wind, 0.42, 200, 0.95, 0.32, 2, mv);
    if (fog > 0.02) banks(c, w, h, 8, night > 0.5 ? mixRGB(rgbOf('#e8edf0'), rgbOf('#6a7488'), night) : rgbOf('#eef2f4'), 0.42 * fog, 10 + 30 * wind, 0.6, 100, 0.95, 0.2, 4, mv);

    // 4. the aurora: ribbons at the top of a night sky, faded towards the map
    const aA = aurora * night;
    if (aA > 0.02) auroraLayer(c, w, h, t, aA);

    // 5. what falls: ash specks, snow, rain
    if (ash > 0.02) {
      const n = Math.round(ash * 220 * area), M = 20, W2 = w + 2 * M, H2 = h + 2 * M;
      c.fillStyle = css(mixRGB(rgbOf('#3e3833'), rgbOf('#24201c'), night), 0.8);
      c.beginPath();
      for (let i = 0; i < n; i++) {
        const j = 2000 + i, vy = 18 + 22 * R(j, 2), vx = (10 + 90 * wind) * wx * (0.7 + 0.6 * R(j, 3));
        const x = mod(R(j, 0) * W2 + vx * gustT + Math.sin(t * (0.5 + R(j, 4)) + i) * 5 - camX, W2) - M;
        const y = mod(R(j, 1) * H2 + vy * t - camY, H2) - M;
        const s = (1.2 + 1.4 * R(j, 5)) * zs;
        c.rect(x, y, s, s);
      }
      c.fill();
    }
    if (snow > 0.02) {
      const sc = mixRGB([255, 255, 255], rgbOf('#9aa8c4'), 0.65 * night);
      const DEPTH = [[320, 0.9, 26, 0.62, 0.85], [220, 1.4, 42, 0.85, 1], [120, 2.2, 66, 0.95, 1.15]];
      for (let L = 0; L < 3; L++) {
        const [cnt, r0, v0, al, par] = DEPTH[L], n = Math.round(snow * cnt * area), M = 30, W2 = w + 2 * M, H2 = h + 2 * M;
        const vx = (12 + 170 * wind) * wx * (0.6 + 0.25 * L), vyw = 60 * wind * wy;
        c.fillStyle = css(sc, al);
        c.beginPath();
        for (let i = 0; i < n; i++) {
          const j = 3000 + L * 300 + i, f = 0.8 + 0.4 * R(j, 2);
          const sway = Math.sin(t * (0.7 + R(j, 3)) + i * 1.7) * (7 - 4 * wind);
          const x = mod(R(j, 0) * W2 + vx * f * gustT + sway - camX * par, W2) - M;
          const y = mod(R(j, 1) * H2 + (v0 * f + vyw) * t - camY * par, H2) - M;
          const r = r0 * zs * (0.75 + 0.5 * R(j, 4));
          // the far and middle flakes as squares, the near ones as hexagons (round enough at 4 px, cheaper than arcs)
          if (L < 2) c.rect(x - r * 0.9, y - r * 0.9, 1.8 * r, 1.8 * r);
          else { const q = r * 0.5, e = r * 0.866; c.moveTo(x + r, y); c.lineTo(x + q, y + e); c.lineTo(x - q, y + e); c.lineTo(x - r, y); c.lineTo(x - q, y - e); c.lineTo(x + q, y - e); c.closePath(); }
        }
        c.fill();
      }
    }
    if (rain > 0.02) {
      const rc = mixRGB(rgbOf('#c4cede'), rgbOf('#6a7890'), 0.6 * night), M = 40, W2 = w + 2 * M, H2 = h + 2 * M;
      const gust = 1 + gk * (0.6 * Math.sin(0.41 * t) + 0.4 * Math.sin(1.27 * t + 2));
      for (let L = 0; L < 2; L++) {
        const n = Math.round(rain * (L ? 140 : 230) * area * (1 + 0.3 * storm));
        const vy0 = L ? 980 : 760, vx0 = (40 + 380 * wind) * wx, len = (L ? 0.026 : 0.02) * zs;
        c.beginPath();
        for (let i = 0; i < n; i++) {
          const j = 4000 + L * 400 + i, f = 0.85 + 0.3 * R(j, 2), vy = vy0 * f + 120 * wind * wy, vx = vx0 * f;
          const x = mod(R(j, 0) * W2 + vx * gustT - camX, W2) - M, y = mod(R(j, 1) * H2 + vy * t - camY, H2) - M;
          c.moveTo(x, y); c.lineTo(x - vx * gust * len, y - vy * len);
        }
        c.lineWidth = L ? 1.4 : 1; c.lineCap = 'butt'; c.strokeStyle = css(rc, L ? 0.62 : 0.45); c.stroke();
      }
      // splashes on the ground, each a ring for a moment
      const n = Math.round(rain * 60 * area);
      c.beginPath();
      for (let i = 0; i < n; i++) {
        const j = 5000 + i, per = 0.5 + 0.3 * R(j, 2), ph = (t / per + R(j, 3)) % 1;
        if (ph > 0.35) continue;
        const cyc = Math.floor(t / per + R(j, 3)), rr = (1.2 + ph * 9) * zs;
        const x = mod(R(j, 0) * w + cyc * w * 0.618 - camX, w), y = mod(R(j, 1) * h + cyc * h * 0.382 - camY, h);
        c.moveTo(x + rr, y); c.ellipse(x, y, rr, rr * 0.45, 0, 0, TAU);
      }
      c.lineWidth = 0.8; c.strokeStyle = css(rc, 0.4); c.stroke();
    }

    // 6. lightning: the bolt for a moment, the flash over everything
    const S = strike(t, storm);
    if (S) {
      if (S.d < 0.24) {
        const x0 = (0.15 + 0.7 * hashN(S.k * 7 + 3)) * w, yEnd = h * (0.28 + 0.3 * hashN(S.k * 7 + 4));
        const pts = [[x0, -4]];
        for (let i = 1; i <= 12; i++) pts.push([pts[i - 1][0] + (hashN(S.k * 31 + i) - 0.5) * 34, yEnd * i / 12]);
        const path = (from, to) => { c.beginPath(); c.moveTo(pts[from][0], pts[from][1]); for (let i = from + 1; i <= to; i++) c.lineTo(pts[i][0], pts[i][1]); };
        const bi = 4 + Math.floor(hashN(S.k * 7 + 5) * 4), bx = pts[bi];
        const branch = () => { c.moveTo(bx[0], bx[1]); let x = bx[0], y = bx[1]; for (let i = 1; i <= 5; i++) { x += (hashN(S.k * 53 + i) - 0.2) * 22; y += yEnd * 0.05; c.lineTo(x, y); } };
        c.lineJoin = 'round'; c.lineCap = 'round';
        path(0, 12); branch(); c.strokeStyle = 'rgba(170,190,255,' + 0.35 * S.a + ')'; c.lineWidth = 7; c.stroke();
        path(0, 12); branch(); c.strokeStyle = 'rgba(255,255,255,' + Math.min(1, 0.4 + S.a) + ')'; c.lineWidth = 2.2; c.stroke();
      }
      c.globalAlpha = 1; c.fillStyle = 'rgba(225,232,255,' + (0.5 * S.a * (0.4 + 0.6 * storm)) + ')'; c.fillRect(0, 0, w, h);
    }
    c.restore();
  }

  // the heat haze: in each of three bands rising slowly over the lower two thirds of the screen, thin wavy lines of
  // brighter and darker air, wobbling — drawn as short dashes (rects: the cheapest shape) stepping along a sine (no
  // read-back of the map: it works on an overlay canvas too)
  function heatHaze(c, w, h, t, heat, zs, camY) {
    const bh = 40 * zs, n = 6, seg = 40, step = w / seg, th = 1.5 * zs, amp = (0.8 + 1.4 * heat) * zs;
    for (let pass = 0; pass < 2; pass++) {
      c.beginPath();
      for (let b = 0; b < 3; b++) {
        const y = h * 0.28 + mod((b / 3 + 0.1 * R(6000 + b, 0)) * (h * 0.72 + bh) - t * 11 - camY * 0.2, h * 0.72 + bh) - bh;
        for (let i = pass; i < n; i += 2) {
          const yy = y + (i + 0.5) * bh / n, ph = t * 5.5 + i * 1.9 + b * 2.3, sh = (i * 13 + b * 7) % 3 * step / 3;
          for (let s = 0; s < seg; s++) {
            const x = s * step - sh;
            c.rect(x, yy + amp * Math.sin(x * 0.045 + ph) + amp * 0.5 * Math.sin(x * 0.11 - ph * 1.3), step + 0.5, th);
          }
        }
      }
      c.fillStyle = pass ? 'rgba(110,80,40,' + (0.045 * heat) + ')' : 'rgba(255,246,222,' + (0.09 * heat) + ')';
      c.fill();
    }
  }

  // the aurora: three curtains, each a wavy lower hem with a ragged top of rays, built of three stacked polygons
  // (solid colours: a gradient costs far more to fill), bright green at the hem, violet or pink at the tops; a faint
  // glow over the top of the sky; the lower a curtain hangs, the fainter (faded towards the map)
  const AUR = [[0.5, '#46e890', '#8a5ae0', 0.8, 0], [0.74, '#3cd890', '#4ab0e8', 0.5, 2.2], [0.3, '#62f0a8', '#e060b0', 0.45, 4.1]];
  const AUR_STEPS = [[1, 0.2], [0.6, 0.55], [0.22, 1]];   // [height share, the hem's colour share]
  function auroraLayer(c, w, h, t, aA) {
    const top = h * 0.44, step = 20, n = Math.ceil(w / step) + 1;
    c.fillStyle = 'rgba(40,190,130,' + 0.05 * aA + ')';
    for (const k of [1, 0.66, 0.33]) c.fillRect(0, 0, w, top * k);
    const base = new Float32Array(n + 1), tip = new Float32Array(n + 1);
    for (let k = 0; k < AUR.length; k++) {
      const [y0f, cg, ct, str, ph] = AUR[k], Hr = top * (0.5 - 0.08 * k), y0 = top * y0f, amp = top * 0.1;
      const a = aA * str * (1 - 0.5 * y0f), G = rgbOf(cg), T = rgbOf(ct);
      const x0 = -w * 0.05 + w * 0.08 * k, x1 = w * (1.02 - 0.06 * k);
      for (let i = 0; i <= n; i++) {
        const x = i * step;
        base[i] = y0 + amp * Math.sin(x * 0.008 + t * 0.12 + ph) + amp * 0.5 * Math.sin(x * 0.023 - t * 0.21 + ph * 1.7);
        const env = Math.pow(Math.max(0, Math.sin(Math.PI * clamp((x - x0) / (x1 - x0), 0, 1))), 0.6);
        // the rays: the top edge rises and falls fast along the curtain
        const ray = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(x * 0.11 + t * 0.7 + ph * 3)) * (0.6 + 0.4 * Math.sin(x * 0.037 - t * 0.27 + ph * 5));
        tip[i] = Hr * ray * env;
      }
      for (const [hs, gs] of AUR_STEPS) {
        c.beginPath();
        for (let i = 0; i <= n; i++) { if (i) c.lineTo(i * step, base[i]); else c.moveTo(0, base[0]); }
        for (let i = n; i >= 0; i--) c.lineTo(i * step, base[i] - tip[i] * hs - (hs < 0.3 ? 3 : 0));
        c.fillStyle = css(mixRGB(T, G, gs), a * (0.12 + 0.22 * gs));
        c.fill();
      }
    }
  }

  return { draw, light, shade, flash, sunElevation };
})();
