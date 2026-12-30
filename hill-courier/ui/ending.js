'use strict';

// Hill Courier — the end of the story: the lamp burns in the lighthouse, and the light runs down the mountain. Four small pictures, one
// for every line of STORY.ending, made of what the game already draws (the far hills, the houses, the villagers, the machine,
// SkyDrop); only the lighthouse, the bench and the Moon are drawn here. Shown by Flow.onward after the delivery with the lamp and
// again from the letter of No. 30. The hills are on the game canvas, everything else on #endCv over it; the words lie below.

UI.define('ending', (() => {
  const TELLS = ['selma', 'berta', 'otto', 'stella'];                       // whose portrait stands beside each line
  const DOWN = ['summit', 'volcano', 'snow', 'canyon', 'forest', 'valley'];  // the way of the light
  let at = 0, t = 0, W = 0, H = 0, c = null;

  // the hills at night without the rain, and without the Moon of the game, which would stand beside the one that blinks
  function night(x) {
    if (!REGION_ART.ending) REGION_ART.ending = { ...nightArt(regionArt('summit')), air: 'glow', sun: { x: -2, y: 0.2, r: 0.01, c: '#fdf6dc', glow: '#93a9ea', moon: true } };
    Render.backdrop('ending', t, x, {});
  }
  const clamp = (v) => Math.max(0, Math.min(1, v));
  // draw in metres, y up, the foot at x, y (px), k px per metre
  function stand(x, y, k, fn) {
    const was = Sprites.ppm, m = c.getTransform();
    Sprites.stamp++; Sprites.ppm = Math.max(20, Math.ceil(k * m.a / 12) * 12);
    c.save(); c.translate(x, y); c.scale(k, -k); fn(); c.restore();
    Sprites.ppm = was;
  }
  function veil(top, bottom) { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, top); g.addColorStop(1, bottom); c.fillStyle = g; c.fillRect(0, 0, W, H + 400); }
  function ground(line, color, edge) {
    c.beginPath(); c.moveTo(-10, H + 400);
    for (let i = 0; i <= 40; i++) { const x = -10 + (W + 20) * i / 40; c.lineTo(x, line(x / W) * H); }
    c.lineTo(W + 10, H + 400); c.closePath(); c.fillStyle = color; c.fill(); c.strokeStyle = edge || '#2b2740'; c.lineWidth = 4; c.stroke();
  }
  function stars(n) { for (let i = 1; i <= n; i++) { const x = (i * 0.618034 % 1) * W, y = (i * 0.381966 * 1.7 % 1) * H * 0.7; c.globalAlpha = 0.45 + 0.45 * Math.sin(t * 1.6 + i * 2.1); c.fillStyle = '#fff6dc'; c.beginPath(); c.arc(x, y, i % 5 ? 1.2 : 2.1, 0, 7); c.fill(); } c.globalAlpha = 1; }

  // the lighthouse, 9.6 m high; on: 0 dark … 1
  const LAMP_Y = 7.75;
  function lighthouse(on) {
    const wide = (y) => 1.35 - y * 0.075;
    Ink.shape(c, () => Ink.poly(c, [[-wide(0), 0], [wide(0), 0], [wide(6.9), 6.9], [-wide(6.9), 6.9]], 0.05), '#fbf4e6', () => {
      c.fillStyle = '#e2503f'; for (const y of [1.5, 4.1]) c.fillRect(-2, y, 4, 1.3);
      c.fillStyle = 'rgba(50,30,110,.2)'; c.fillRect(-2, 0, 1.35, 7);
    });
    Ink.box(c, -0.36, 0, 0.36, 1.15, [0.01, 0.01, 0.3, 0.3]); Ink.ink(c, '#8a5a3c', 0.07);
    for (const y of [3.3, 5.9]) { Ink.circle(c, 0.1, y, 0.24); Ink.ink(c, on > 0.5 ? '#ffdf78' : '#443f66', 0.07); }
    Ink.box(c, -1.15, 6.85, 1.15, 7.1, 0.05); Ink.ink(c, '#4a4560', 0.07);
    Ink.box(c, -0.62, 7.1, 0.62, 8.4, 0.05); Ink.ink(c, on > 0.02 ? '#fff0a8' : '#6d7596', 0.07);
    if (on > 0) { c.globalAlpha = on; Ink.circle(c, 0, LAMP_Y, 0.36); c.fillStyle = '#fffbe2'; c.fill(); c.globalAlpha = 1; }
    c.beginPath(); c.moveTo(-0.2, 7.1); c.lineTo(-0.2, 8.4); c.moveTo(0.2, 7.1); c.lineTo(0.2, 8.4); Ink.stroke(c, '#4a4560', 0.05);
    Ink.poly(c, [[-0.85, 8.4], [0.85, 8.4], [0, 9.3]], 0.05); Ink.ink(c, '#e2503f', 0.07);
    Ink.circle(c, 0, 9.4, 0.13); Ink.ink(c, '#ffcf3d', 0.06);
  }
  // the light of the lamp from x, y (px): a glow and a beam to each side of the angle a
  function shine(x, y, r, on, a) {
    if (on <= 0) return;
    c.save(); c.globalCompositeOperation = 'lighter'; c.translate(x, y);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, 'rgba(255,236,160,' + 0.75 * on + ')'); g.addColorStop(1, 'rgba(255,200,90,0)');
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill();
    c.rotate(a);
    const far = W * 1.1, b = c.createLinearGradient(0, 0, far, 0); b.addColorStop(0, 'rgba(255,240,180,' + 0.5 * on + ')'); b.addColorStop(1, 'rgba(255,240,180,0)');
    c.fillStyle = b; c.beginPath(); c.moveTo(0, -3); c.lineTo(far, -far * 0.09); c.lineTo(far, far * 0.09); c.lineTo(0, 3); c.closePath(); c.fill();
    c.restore();
  }
  function moon(x, y, r, on) {
    if (on > 0) { const g = c.createRadialGradient(x, y, r * 0.8, x, y, r * 2.3); g.addColorStop(0, 'rgba(255,240,170,' + 0.7 * on + ')'); g.addColorStop(1, 'rgba(255,240,170,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 2.3, 0, 7); c.fill(); }
    c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = '#e9e4f4'; c.fill(); c.strokeStyle = '#2b2740'; c.lineWidth = 3; c.stroke();
    c.fillStyle = '#c9c3dc'; for (const [u, v, q] of [[-0.4, -0.3, 0.22], [0.42, 0.34, 0.26], [0.1, -0.58, 0.12], [-0.45, 0.42, 0.14]]) { c.beginPath(); c.arc(x + u * r, y + v * r, q * r, 0, 7); c.fill(); }
    // the window of the lost and found office
    c.beginPath(); c.arc(x + r * 0.12, y - r * 0.04, r * 0.2, 0, 7); c.fillStyle = on > 0.3 ? '#ffd94a' : '#5b557c'; c.fill(); c.lineWidth = 2.5; c.stroke();
  }
  const wave = (kind, x, y, k, hop) => stand(x, y, k, () => People.folk(c, kind, 0, 0, t + x, hop !== false));

  // ---------- the four pictures ----------
  const SCENES = [
    // the light runs from village to village
    () => {
      night(40); veil('rgba(16,14,58,.35)', 'rgba(48,32,92,.3)');
      const line = (u) => 0.96 - 0.5 * Math.pow(clamp((u - 0.02) / 0.84), 1.15) + Math.sin(u * 17) * 0.012, on = clamp((t - 0.7) * 2), x = 0.86 * W, k = H * 0.045;
      const run = 1.2, gap = 0.55, y0 = line(0.86) * H;
      shine(x, y0 - LAMP_Y * k, H * 0.42, on, Math.PI - 0.22 + Math.sin(t * 0.6) * 0.16);
      ground(line, '#3b3560');
      stand(x, y0 + 3, k, () => lighthouse(on));
      DOWN.forEach((id, i) => {
        const u = 0.71 - i * 0.125, lit = clamp((t - run - i * gap) * 2.5), s = H * (0.036 + i * 0.0028), y = line(u) * H + 4;
        if (lit) { const g = c.createRadialGradient(u * W, y - s * 1.5, 0, u * W, y - s * 1.5, s * 6); g.addColorStop(0, 'rgba(255,214,110,' + 0.55 * lit + ')'); g.addColorStop(1, 'rgba(255,214,110,0)'); c.fillStyle = g; c.fillRect(u * W - s * 6, y - s * 7.5, s * 12, s * 12); }
        stand(u * W - s * 1.7, line(u - s * 1.7 / W) * H + 4, s, () => VillageArt.house(c, regionArt(id), i, lit, t));
        stand(u * W + s * 2.1, line(u + s * 2.1 / W) * H + 4, s * 0.86, () => VillageArt.mark(c, regionArt(id), lit, t * lit));
      });
    },
    // buns in the valley
    () => {
      Render.backdrop('valley', t, 25, {}); veil('rgba(30,22,84,.6)', 'rgba(255,150,80,.18)');
      const y = H * 0.9, k = H / 6.6;
      ground((u) => 0.88 + Math.sin(u * 5) * 0.012, '#4c8a45');
      [[0.1, 0], [0.33, 1], [0.93, 2]].forEach(([u, v]) => stand(u * W, y, k, () => VillageArt.house(c, regionArt('valley'), v, 1, t)));
      stand(0.72 * W, y, k * 0.95, () => VillageArt.mark(c, regionArt('valley'), 1, t));
      const y2 = H * 0.985, f = k * 1.02;
      Render.car(c, Save.data.build || Build.default(), { x: 0.52 * W, y: y2, scale: f, t, mood: 'joy', cheer: true });
      wave('girl', 0.2 * W, y2, f); wave('farmer', 0.27 * W, y2, f); wave('granny', 0.68 * W, y2, f); wave('boy', 0.77 * W, y2, f);
      for (let i = 0; i < 6; i++) {                       // the buns fly from hand to hand
        const q = (t * 0.45 + i / 6) % 1, a = i % 2 ? 0.27 : 0.68, b = i % 2 ? 0.68 : 0.2, x = (a + (b - a) * q) * W, up = y2 - f * (1.2 + Math.sin(q * Math.PI) * 2.6);
        c.save(); c.translate(x, up); c.rotate(q * 7); c.beginPath(); c.ellipse(0, 0, f * 0.21, f * 0.15, 0, 0, 7); c.fillStyle = '#e3a04f'; c.fill(); c.strokeStyle = '#2b2740'; c.lineWidth = 2.2; c.stroke(); c.beginPath(); c.arc(0, 0, f * 0.07, 0, 5); c.strokeStyle = '#fff3d6'; c.lineWidth = 2; c.stroke(); c.restore();
      }
    },
    // tea on the bench
    () => {
      night(90); veil('rgba(18,15,62,.25)', 'rgba(110,54,96,.35)');
      const k = H / 5.4, y = H * 0.93, lx = 0.17 * W, lk = H * 0.088;
      shine(lx, H * 0.86 - LAMP_Y * lk, H * 0.5, 1, -0.12 + Math.sin(t * 0.5) * 0.12);
      ground((u) => 0.86 + Math.sin(u * 4 + 1) * 0.02, '#544a78');
      stand(lx, H * 0.88, lk, () => lighthouse(1));
      ground((u) => 0.95 + Math.sin(u * 6) * 0.01, '#6a5f8e');
      const x = 0.5 * W;
      stand(x, y, k, () => {
        for (const s of [-1.2, 1.2]) Ink.tube(c, [[s, 0], [s, 1.05]], 0.12, '#8a5a3c');
        Ink.box(c, -1.4, 0.72, 1.4, 0.86, 0.04); Ink.ink(c, '#b98550', 0.05); Ink.box(c, -1.4, 0.98, 1.4, 1.12, 0.04); Ink.ink(c, '#b98550', 0.05);
      });
      wave('otto', x - k * 0.55, y - k * 0.12, k, false); wave('granny', x + k * 0.5, y - k * 0.14, k, false);
      stand(x, y, k, () => {
        Ink.box(c, -1.4, 0.4, 1.4, 0.56, 0.04); Ink.ink(c, '#c9955c', 0.05); for (const s of [-1.25, 1.25]) { Ink.box(c, s - 0.07, 0, s + 0.07, 0.42); Ink.ink(c, '#8a5a3c', 0.05); }
        for (const s of [-0.12, 0.98]) { Ink.box(c, s, 0.56, s + 0.2, 0.76, 0.05); Ink.ink(c, '#fff', 0.04); for (let i = 0; i < 2; i++) { const q = (t * 0.5 + i * 0.5 + s) % 1; c.globalAlpha = 0.6 * Math.sin(q * Math.PI); Ink.circle(c, s + 0.1 + Math.sin(q * 6) * 0.05, 0.84 + q * 0.5, 0.05 + q * 0.05); c.fillStyle = '#fff'; c.fill(); c.globalAlpha = 1; } }
      });
      Render.car(c, Save.data.build || Build.default(), { x: 0.83 * W, y: y + 4, scale: k * 0.95, t, mood: 'happy' });
      stand(0.68 * W, H * 0.36, k * 0.95, () => SkyDropArt.draw(c, 0, Math.sin(t * 2) * 0.09, t, { mood: 'joy', say: 'heart' }));
    },
    // three short, one long
    () => {
      night(140); veil('rgba(10,9,42,.5)', 'rgba(38,26,82,.45)');
      stars(40);
      const q = t % 4.4, on = q < 1.5 ? (q % 0.5 < 0.24 ? 1 : 0) : q < 2.7 ? 1 : 0, mx = 0.3 * W, my = 0.36 * H, lx = 0.84 * W, lk = H * 0.07, ly = H * 0.93 - LAMP_Y * lk;
      shine(lx, ly, H * 0.4, 1, Math.PI + Math.atan2(ly - my, lx - mx) - 0.02 + Math.sin(t * 0.7) * 0.03);
      moon(mx, my, H * 0.2, on);
      ground((u) => 0.93 + Math.sin(u * 5) * 0.018, '#3b3560');
      stand(lx, H * 0.945, lk, () => lighthouse(1));
      const k = H / 5.8;
      Render.car(c, Save.data.build || Build.default(), { x: 0.58 * W, y: H * 0.96, scale: k, t, mood: 'joy', cheer: true });
      wave('otto', 0.44 * W, H * 0.96, k); wave('granny', 0.395 * W, H * 0.96, k);
    }
  ];

  function words() {
    const n = STORY.ending.length, last = at === n - 1;
    return Faces.svg(TELLS[at], 68) + '<p>' + esc(tr(STORY.ending[at])) + '</p>' + UI.btn('next', last ? tr('To the map') : tr('Next'), { cls: 'go big', def: true, glyph: last ? 'map' : 'go' });
  }
  function next() {
    if (at === STORY.ending.length - 1) { Flow.map(); return; }
    at++; t = 0;
    document.getElementById('endWords').innerHTML = words();
    Sound.play(at === 1 ? 'gift' : 'star', at - 1);
  }
  return {
    html() { at = 0; t = 0; return '<canvas id="endCv"></canvas><div class="endWords" id="endWords">' + words() + '</div>'; },
    after() { Sound.play('win'); },
    frame(dt) {
      const cv = document.getElementById('endCv'); if (!cv) return;
      t += dt;
      ({ ctx: c, w: W } = fitCanvas(cv));
      H = cv.offsetHeight - document.getElementById('endWords').offsetHeight;
      c.clearRect(0, 0, W, cv.offsetHeight);
      SCENES[at]();
    },
    acts: { next },
    key(e) { if (e.code === 'Escape') { Flow.map(); return true; } if (e.code === 'ArrowRight') { next(); return true; } return false; }
  };
})());
