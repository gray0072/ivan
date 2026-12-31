'use strict';

// Vesper Drive — a plain side view of a car, drawn by code from its size (data/cars.js) and its build: body, paint, two tones, pattern, wing,
// skirts, wheels, glow. CarArt.draw(ctx, build, x, ground, width) on a canvas, nose to the right; CarArt.html(build, w, h) a picture for a
// screen, painted by CarArt.fill(root) after the HTML is in the page. The garage uses it too while render/studio.js is not there.

const CarArt = (() => {
  // the roof line as shares of the length and the height, from the tail to the nose; hips: the height of the shoulder
  const BODY = {
    pip: { top: [[0, 0.5], [0.03, 0.74], [0.14, 0.97], [0.45, 1], [0.66, 0.92], [0.8, 0.6], [0.97, 0.5], [1, 0.36]], glass: [0.13, 0.75], hip: 0.58 },
    zest: { top: [[0, 0.52], [0.02, 0.72], [0.12, 0.99], [0.4, 1], [0.6, 0.9], [0.77, 0.6], [0.96, 0.47], [1, 0.32]], glass: [0.11, 0.73], hip: 0.6 },
    civet: { top: [[0, 0.56], [0.03, 0.66], [0.17, 0.7], [0.32, 0.98], [0.5, 1], [0.66, 0.66], [0.95, 0.52], [1, 0.34]], glass: [0.21, 0.65], hip: 0.62 },
    regent: { top: [[0, 0.56], [0.02, 0.68], [0.17, 0.7], [0.29, 0.98], [0.54, 1], [0.69, 0.67], [0.97, 0.56], [1, 0.36]], glass: [0.19, 0.68], hip: 0.61 },
    ox: { top: [[0, 0.6], [0.03, 0.72], [0.15, 0.74], [0.33, 0.99], [0.46, 1], [0.58, 0.72], [0.96, 0.62], [1, 0.4]], glass: [0.21, 0.57], hip: 0.66 },
    dray: { top: [[0, 0.5], [0.01, 0.95], [0.05, 1], [0.55, 1], [0.66, 0.66], [0.96, 0.6], [1, 0.4]], glass: [0.05, 0.65], hip: 0.62 },
    aria: { top: [[0, 0.52], [0.03, 0.68], [0.2, 0.86], [0.44, 1], [0.62, 0.9], [0.82, 0.58], [0.98, 0.42], [1, 0.3]], glass: [0.16, 0.79], hip: 0.6 },
    k2: { top: [[0, 0.56], [0.03, 0.72], [0.16, 0.78], [0.38, 1], [0.52, 0.99], [0.7, 0.62], [0.96, 0.46], [1, 0.3]], glass: [0.18, 0.69], hip: 0.62 },
    gt: { top: [[0, 0.52], [0.03, 0.68], [0.16, 0.8], [0.33, 1], [0.44, 0.99], [0.58, 0.68], [0.94, 0.52], [1, 0.32]], glass: [0.15, 0.57], hip: 0.63 },
    halcyon: { top: [[0, 0.5], [0.02, 0.66], [0.2, 0.86], [0.38, 1], [0.48, 0.98], [0.61, 0.68], [0.95, 0.58], [1, 0.38]], glass: [0.16, 0.6], hip: 0.63 },
  };
  const mix = (hex, to, k) => { const n = parseInt(hex.slice(1), 16), m = parseInt(to.slice(1), 16), f = (s) => Math.round(((n >> s) & 255) * (1 - k) + ((m >> s) & 255) * k); return 'rgb(' + f(16) + ',' + f(8) + ',' + f(0) + ')'; };

  function draw(c, build, x, ground, width) {
    const S = CARS[build.car].size, B = BODY[build.car] || BODY.civet, L = build.look || {}, k = width / S.l, H = S.h * k, r = S.r * k * 1.04, low = ground - r * 0.62, X = (t) => x - width / 2 + t * width, Y = (t) => low - (H - r * 0.62) * t;
    const paint = L.paint || { kind: 'gloss', a: '#e9e6dc' }, a = paint.a, matt = paint.kind === 'matt', wheels = [0.5 - S.wb / S.l * 0.52, 0.5 + S.wb / S.l * 0.48];
    c.save();
    if (L.glow) { const g = c.createRadialGradient(x, ground, 0, x, ground, width * 0.62); g.addColorStop(0, L.glow); g.addColorStop(1, 'rgba(0,0,0,0)'); c.save(); c.translate(0, ground * 0.84); c.scale(1, 0.16); c.globalAlpha = 0.85; c.fillStyle = g; c.fillRect(x - width, ground - width, width * 2, width * 2); c.restore(); }
    c.fillStyle = 'rgba(4,8,20,.55)'; c.beginPath(); c.ellipse(x, ground, width * 0.52, r * 0.24, 0, 0, 7); c.fill();
    // the body
    const body = new Path2D(), T = B.top; body.moveTo(X(0.01), Y(0)); body.lineTo(X(T[0][0]), Y(T[0][1]));
    for (let i = 1; i < T.length - 1; i++) { const p = T[i], q = T[i + 1]; body.quadraticCurveTo(X(p[0]), Y(p[1]), X((p[0] + q[0]) / 2), Y((p[1] + q[1]) / 2)); }
    body.lineTo(X(1), Y(T[T.length - 1][1])); body.lineTo(X(0.99), Y(0)); body.closePath();
    const g = c.createLinearGradient(0, Y(1), 0, Y(0)); g.addColorStop(0, mix(a, '#ffffff', matt ? 0.1 : 0.38)); g.addColorStop(0.42, a); g.addColorStop(1, mix(a, '#0a1024', 0.45));
    c.fillStyle = g; c.fill(body);
    c.save(); c.clip(body);
    if (paint.b) { c.fillStyle = paint.b; c.fillRect(X(0), Y(0.3), width, H); }
    const pc = L.patternColor || '#ffffff'; c.fillStyle = c.strokeStyle = pc; c.lineWidth = Math.max(1, width * 0.012); c.globalAlpha = 0.9;
    if (L.pattern === 'keel') c.fillRect(X(0), Y(0.52), width, H * 0.09);
    if (L.pattern === 'signal') for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(X(0.16 + i * 0.11), Y(0.5)); c.lineTo(X(0.22 + i * 0.11), Y(0.5)); c.lineTo(X(0.19 + i * 0.11), Y(0.16)); c.lineTo(X(0.13 + i * 0.11), Y(0.16)); c.fill(); }
    if (L.pattern === 'wave') { c.beginPath(); c.moveTo(X(0), Y(0)); for (let i = 0; i <= 24; i++) c.lineTo(X(i / 24), Y(0.32 + Math.sin(i * 0.9) * 0.07)); c.lineTo(X(1), Y(0)); c.fill(); }
    if (L.pattern === 'rain') for (let i = 0; i < 22; i++) { c.beginPath(); c.moveTo(X(i * i * 0.0021), Y(1)); c.lineTo(X(i * i * 0.0021 - 0.09), Y(0)); c.stroke(); }
    if (L.pattern === 'map') { c.lineWidth *= 0.7; for (let i = 0; i < 7; i++) { c.beginPath(); c.moveTo(X(i * 0.16), Y(0)); c.lineTo(X(i * 0.16 + 0.06), Y(0.3)); c.lineTo(X(i * 0.16 - 0.02), Y(0.6)); c.stroke(); } c.beginPath(); c.moveTo(X(0), Y(0.22)); c.lineTo(X(1), Y(0.4)); c.stroke(); }
    if (L.pattern === 'gulls') for (let i = 0; i < 6; i++) { const u = X(0.1 + i * 0.13), v = Y(0.2 + i * 0.07); c.beginPath(); c.moveTo(u - H * 0.09, v); c.quadraticCurveTo(u - H * 0.04, v - H * 0.09, u, v); c.quadraticCurveTo(u + H * 0.04, v - H * 0.09, u + H * 0.09, v); c.stroke(); }
    if (L.pattern === 'split') c.fillRect(X(0), Y(1), width * 0.47, H);
    c.globalAlpha = 1;
    // glass, the line of the doors
    const [g0, g1] = B.glass, top = 0.94; c.fillStyle = ['#8fb4cf', '#3f5a78', '#16203a'][L.tint | 0]; c.beginPath(); c.moveTo(X(g0 + 0.02), Y(B.hip + 0.03));
    for (const p of T) if (p[0] > g0 && p[0] < g1 && p[1] > B.hip) c.lineTo(X(p[0] + (p[0] < 0.4 ? 0.025 : -0.012)), Y(p[1] * top)); c.lineTo(X(g1 - 0.03), Y(B.hip + 0.03)); c.fill();
    c.strokeStyle = a; c.lineWidth = width * 0.016; c.beginPath(); c.moveTo(X((g0 + g1) / 2 - 0.02), Y(1)); c.lineTo(X((g0 + g1) / 2 - 0.02), Y(B.hip)); c.stroke();
    c.strokeStyle = 'rgba(8,12,28,.4)'; c.lineWidth = Math.max(1, width * 0.004); c.beginPath(); c.moveTo(X(0.03), Y(B.hip - 0.08)); c.lineTo(X(0.96), Y(B.hip * 0.72)); c.moveTo(X((g0 + g1) / 2 + 0.17), Y(B.hip)); c.lineTo(X((g0 + g1) / 2 + 0.15), Y(0.1)); c.stroke();
    if (!matt) { c.fillStyle = 'rgba(255,255,255,.17)'; c.fillRect(X(0), Y(B.hip - 0.02), width, H * 0.045); }
    c.fillStyle = 'rgba(6,10,24,.8)'; for (const t of wheels) { c.beginPath(); c.arc(X(t), ground - r, r * 1.16, 0, 7); c.fill(); }
    c.restore();
    // the number and the stickers of the door, as on the car in 3D
    if (Livery.has(L)) for (const { area, items } of Livery.layout(build.car, L)) {
      if (area !== 'door') continue; const A = CAR_AREAS[build.car].door, m = width / CAR_SHAPES[build.car].L, cx = X(0.5) + (A[0] + A[1]) / 2 * m, cy = Y(0.36);
      for (const i of items) if (i.num !== undefined) Stickers.number(c, i.num, i.c, cx + i.x * m, cy - i.y * m, i.h * m, i.w * m); else Stickers.draw(c, i.id, i.c, cx + i.x * m, cy - i.y * m, i.h * m);
    }
    // what is bolted on
    c.fillStyle = mix(a, '#0a1024', 0.62);
    if (L.front) c.fillRect(X(0.93), Y(0.1 + L.front * 0.02), width * (0.075 + L.front * 0.008), H * 0.05 * L.front + 2);
    if (L.rear) c.fillRect(X(-0.012), Y(0.1), width * 0.07, H * 0.05 * L.rear + 2);
    if (L.skirts) c.fillRect(X(wheels[0] + 0.11), Y(0.03), width * (wheels[1] - wheels[0] - 0.22), H * (0.05 + L.skirts * 0.02));
    if (L.bonnet) { c.beginPath(); c.moveTo(X(0.72), Y(0.58)); c.lineTo(X(0.75), Y(0.62 + L.bonnet * 0.045)); c.lineTo(X(0.86), Y(0.56)); c.fill(); }
    if (L.wing) { const y = Y(T[1][1] + 0.02), up = H * (0.03 + L.wing * 0.065); c.fillRect(X(0.0), y - up, width * 0.13, H * 0.035 + 1); if (L.wing > 1) c.fillRect(X(0.05), y - up, width * 0.015, up); }
    if (L.exhaust) { c.fillStyle = '#aeb8cc'; for (let i = 0; i < Math.min(3, L.exhaust); i++) c.fillRect(X(-0.015), Y(0.05 + i * 0.07), width * 0.04, H * 0.045); }
    // lamps
    c.fillStyle = L.lamp || '#fff3d6'; c.beginPath(); c.ellipse(X(0.965), Y(T[T.length - 2][1] * 0.82), width * 0.02, H * 0.06, 0, 0, 7); c.fill();
    c.fillStyle = '#ff6b5e'; c.fillRect(X(0.008), Y(T[0][1] * 0.95), width * 0.022, H * 0.1);
    // the wheels: five spokes, a dish, thin wire, eight points
    for (const t of wheels) {
      const cx = X(t), cy = ground - r, w = L.wheels | 0, n = [5, 5, 0, 14, 8][w] || 0; c.fillStyle = '#11151f'; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fill();
      c.fillStyle = w === 2 ? '#c4ccdc' : '#2a3246'; c.beginPath(); c.arc(cx, cy, r * 0.68, 0, 7); c.fill(); c.strokeStyle = w ? '#dfe6f4' : '#97a3ba'; c.lineWidth = Math.max(1, r * (w === 3 ? 0.05 : 0.14));
      for (let i = 0; i < n; i++) { const q = i / n * Math.PI * 2; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(q) * r * 0.66, cy + Math.sin(q) * r * 0.66); c.stroke(); }
      c.beginPath(); c.arc(cx, cy, r * 0.68, 0, 7); c.stroke();
    }
    c.restore();
  }
  let list = [];
  const html = (build, cls = '') => '<canvas class="carArt ' + cls + '" data-car="' + (list.push(build) - 1) + '"></canvas>';
  function fill(root) {
    for (const cv of root.querySelectorAll('canvas.carArt')) { const b = list[+cv.dataset.car]; if (!b) continue; const { ctx, w, h } = fitCanvas(cv), S = CARS[b.car].size, W = Math.min(w * 0.94, h * 0.84 * S.l / S.h); ctx.clearRect(0, 0, w, h); draw(ctx, b, w / 2, h * 0.93, W); }
    list = [];
  }
  return { draw, html, fill };
})();
