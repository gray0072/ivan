'use strict';

// Hill Courier — the end of the story. Four pictures, one for every line of STORY.ending: the first is the view the last drive ends
// with (Render.vista: the lighthouse over all the villages), three are small ones made of what the game already draws (the far
// hills, the houses, the villagers, the machine, SkyDrop); only the bench and the Moon are drawn here. Shown by
// Flow.onward after the delivery with the lamp, when the player has just seen the villages light up, and again from the letter of
// No. 30: UI.show('ending', 'again'), where they light up once more. The hills are on the game canvas, everything else on #endCv over it; the words lie below.

UI.define('ending', (() => {
  const TELLS = ['selma', 'berta', 'otto', 'stella'];                       // whose portrait stands beside each line
  let at = 0, t = 0, W = 0, H = 0, U = 0, c = null, again = false;      // U: the measure of the figures, the height of the picture; on an upright phone the width decides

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

  // the lighthouse of the last road; k px per metre of its 9.6 m here
  const TALL = 0.82, LAMP_Y = VillageArt.LAMP[1] * TALL, lighthouse = () => { c.scale(TALL, TALL); VillageArt.lighthouse(c, 1, t); };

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
    // the light has run from village to village
    () => { Render.vista(again ? t : t + 9, { bottom: Math.max(0, innerHeight - H) }); },
    // buns in the valley
    () => {
      Render.backdrop('valley', t, 25, {}); veil('rgba(30,22,84,.6)', 'rgba(255,150,80,.18)');
      const y = H * 0.9, k = U / 6.6, tall = W < H;
      ground((u) => 0.88 + Math.sin(u * 5) * 0.012, '#4c8a45');
      [[0.1, 0], [0.33, 1], [0.93, 2]].forEach(([u, v]) => stand(u * W, y, k, () => VillageArt.house(c, regionArt('valley'), v, 1, t)));
      stand(0.72 * W, y, k * 0.95, () => VillageArt.mark(c, regionArt('valley'), 1, t));
      const y2 = H * 0.985, f = k * 1.02;
      Render.car(c, Save.data.build || Build.default(), { x: 0.52 * W, y: y2, scale: f, t, mood: 'joy', cheer: true });
      const P = tall ? [0.08, 0.2, 0.84, 0.95] : [0.2, 0.27, 0.68, 0.77]; ['girl', 'farmer', 'granny', 'boy'].forEach((q, i) => wave(q, P[i] * W, y2, f));
      for (let i = 0; i < 6; i++) {                       // the buns fly from hand to hand
        const q = (t * 0.45 + i / 6) % 1, a = i % 2 ? P[1] : P[2], b = i % 2 ? P[2] : P[0], x = (a + (b - a) * q) * W, up = y2 - f * (1.2 + Math.sin(q * Math.PI) * 2.6);
        c.save(); c.translate(x, up); c.rotate(q * 7); c.beginPath(); c.ellipse(0, 0, f * 0.21, f * 0.15, 0, 0, 7); c.fillStyle = '#e3a04f'; c.fill(); c.strokeStyle = '#2b2740'; c.lineWidth = 2.2; c.stroke(); c.beginPath(); c.arc(0, 0, f * 0.07, 0, 5); c.strokeStyle = '#fff3d6'; c.lineWidth = 2; c.stroke(); c.restore();
      }
    },
    // tea on the bench
    () => {
      night(90); veil('rgba(18,15,62,.25)', 'rgba(110,54,96,.35)');
      const tall = W < H, k = U / (tall ? 6.4 : 5.4), y = H * 0.93, lx = 0.17 * W, lk = U * 0.088;
      shine(lx, H * 0.88 - LAMP_Y * lk, U * 0.5, 1, -0.12 + Math.sin(t * 0.5) * 0.12);
      ground((u) => 0.86 + Math.sin(u * 4 + 1) * 0.02, '#544a78');
      stand(lx, H * 0.88, lk, () => lighthouse());
      ground((u) => 0.95 + Math.sin(u * 6) * 0.01, '#6a5f8e');
      const x = (tall ? 0.3 : 0.5) * W;
      stand(x, y, k, () => {
        for (const s of [-1.2, 1.2]) Ink.tube(c, [[s, 0], [s, 1.05]], 0.12, '#8a5a3c');
        Ink.box(c, -1.4, 0.72, 1.4, 0.86, 0.04); Ink.ink(c, '#b98550', 0.05); Ink.box(c, -1.4, 0.98, 1.4, 1.12, 0.04); Ink.ink(c, '#b98550', 0.05);
      });
      wave('otto', x - k * 0.55, y - k * 0.12, k, false); wave('selma', x + k * 0.5, y - k * 0.14, k, false);
      stand(x, y, k, () => {
        Ink.box(c, -1.4, 0.4, 1.4, 0.56, 0.04); Ink.ink(c, '#c9955c', 0.05); for (const s of [-1.25, 1.25]) { Ink.box(c, s - 0.07, 0, s + 0.07, 0.42); Ink.ink(c, '#8a5a3c', 0.05); }
        for (const s of [-0.12, 0.98]) { Ink.box(c, s, 0.56, s + 0.2, 0.76, 0.05); Ink.ink(c, '#fff', 0.04); for (let i = 0; i < 2; i++) { const q = (t * 0.5 + i * 0.5 + s) % 1; c.globalAlpha = 0.6 * Math.sin(q * Math.PI); Ink.circle(c, s + 0.1 + Math.sin(q * 6) * 0.05, 0.84 + q * 0.5, 0.05 + q * 0.05); c.fillStyle = '#fff'; c.fill(); c.globalAlpha = 1; } }
      });
      Render.car(c, Save.data.build || Build.default(), { x: (tall ? 0.74 : 0.83) * W, y: y + 4, scale: k * (tall ? 0.8 : 0.95), t, mood: 'happy' });
      stand((tall ? 0.62 : 0.68) * W, y - U * 0.57, k * 0.95, () => SkyDropArt.draw(c, 0, Math.sin(t * 2) * 0.09, t, { mood: 'joy', say: 'heart' }));
    },
    // three short, one long
    () => {
      night(140); veil('rgba(10,9,42,.5)', 'rgba(38,26,82,.45)');
      stars(40);
      const q = t % 4.4, on = q < 1.5 ? (q % 0.5 < 0.24 ? 1 : 0) : q < 2.7 ? 1 : 0, tall = W < H, mx = 0.3 * W, my = 0.36 * H, lx = 0.84 * W, lk = U * 0.07, ly = H * 0.93 - LAMP_Y * lk;
      shine(lx, ly, U * 0.4, 1, Math.PI + Math.atan2(ly - my, lx - mx) - 0.02 + Math.sin(t * 0.7) * 0.03);
      moon(mx, my, U * 0.2, on);
      ground((u) => 0.93 + Math.sin(u * 5) * 0.018, '#3b3560');
      stand(lx, H * 0.945, lk, () => lighthouse());
      const k = U / (tall ? 6.6 : 5.8), P = tall ? [0.5, 0.18, 0.07] : [0.58, 0.44, 0.395];
      Render.car(c, Save.data.build || Build.default(), { x: P[0] * W, y: H * 0.96, scale: k, t, mood: 'joy', cheer: true });
      wave('otto', P[1] * W, H * 0.96, k); wave('selma', P[2] * W, H * 0.96, k);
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
    after(root, arg) { again = arg === 'again'; Sound.play('win'); },
    frame(dt) {
      const cv = document.getElementById('endCv'); if (!cv) return;
      t += dt;
      ({ ctx: c, w: W } = fitCanvas(cv));
      H = cv.offsetHeight - document.getElementById('endWords').offsetHeight; U = Math.min(H, W * 0.82);
      c.clearRect(0, 0, W, cv.offsetHeight);
      SCENES[at]();
    },
    acts: { next },
    key(e) { if (e.code === 'Escape') { Flow.map(); return true; } if (e.code === 'ArrowRight') { next(); return true; } return false; }
  };
})());
