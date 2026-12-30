'use strict';

// Starglass — how the spells of a battle look. SpellFx.draw(c, id, k, p) paints one moment of a cast over the field: k = 0…1 the time,
// p = { x, y: the foot of the target, px; w: the width of a hex, px; sx, sy: where the caster's side stands; side: 1 = from the left,
// -1 = from the right }. Nothing is kept between two calls. SpellFx.TIME[id] = its length against a usual effect. Used by battleview.js.

const SpellFx = (() => {
  const TAU = Math.PI * 2, css = (c, a) => 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + Math.max(0, Math.min(1, a)) + ')';
  const LAMP = [255, 199, 107], PALE = [255, 244, 214], FROST = [169, 220, 242], WHITE = [246, 252, 255], BRASS = [217, 154, 91], IRON = [96, 84, 98], ECHO = [180, 155, 230], DEEP = [92, 74, 160];
  const ease = (k) => 1 - (1 - k) * (1 - k), part = (k, a, b) => Math.max(0, Math.min(1, (k - a) / (b - a))), r = (i, s = 0) => hash2(i, s, 733);
  const fade = (k) => (k < 0.7 ? 1 : (1 - k) / 0.3);

  function glow(c, x, y, rad, col, a) { if (rad <= 0 || a <= 0) return; const g = c.createRadialGradient(x, y, 0, x, y, rad); g.addColorStop(0, css(col, a)); g.addColorStop(0.5, css(col, a * 0.35)); g.addColorStop(1, css(col, 0)); c.fillStyle = g; c.fillRect(x - rad, y - rad, rad * 2, rad * 2); }
  function stroke(c, pts, col, w, a) { c.strokeStyle = css(col, a); c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke(); }
  function ring(c, x, y, rx, ry, col, w, a, from = 0, to = TAU) { if (rx <= 0) return; c.strokeStyle = css(col, a); c.lineWidth = w; c.beginPath(); c.ellipse(x, y, rx, ry, 0, from, to); c.stroke(); }
  function shard(c, x, y, l, turn, col, a) { c.save(); c.translate(x, y); c.rotate(turn); c.fillStyle = css(col, a); c.beginPath(); c.moveTo(0, -l * 0.6); c.lineTo(l * 0.16, 0); c.lineTo(0, l * 0.4); c.lineTo(-l * 0.16, 0); c.fill(); c.restore(); }
  function cog(c, x, y, rad, turn, col, a) { c.save(); c.translate(x, y); c.rotate(turn); c.strokeStyle = css(col, a); c.lineWidth = rad * 0.26; c.beginPath(); c.arc(0, 0, rad * 0.72, 0, TAU); c.stroke(); for (let i = 0; i < 8; i++) { c.rotate(TAU / 8); c.fillStyle = css(col, a); c.fillRect(-rad * 0.12, -rad, rad * 0.24, rad * 0.26); } c.restore(); }
  function spark(c, x, y, s, col, a) { stroke(c, [[x - s, y], [x + s, y]], col, s * 0.3, a); stroke(c, [[x, y - s], [x, y + s]], col, s * 0.3, a); }

  const FX = {
    // a small lamp flies in, hangs for a blink over the stack and bursts
    kindle(c, k, p) {
      const a = part(k, 0, 0.42), b = part(k, 0.42, 1), y = p.y - p.w * 0.9, x0 = p.sx + (p.x - p.sx) * ease(a), y0 = p.sy + (y - p.sy) * ease(a) - Math.sin(a * Math.PI) * p.w * 0.8;
      if (a < 1) { glow(c, x0, y0, p.w * 0.45, LAMP, 0.95); glow(c, x0, y0, p.w * 0.14, PALE, 1); return; }
      glow(c, p.x, y, p.w * (0.5 + ease(b) * 1.3), LAMP, 1 - b); ring(c, p.x, y, p.w * ease(b), p.w * 0.8 * ease(b), PALE, p.w * 0.05 * (1 - b), 1 - b);
      for (let i = 0; i < 14; i++) { const t = r(i) * TAU, d = p.w * (0.3 + r(i, 1)) * ease(b); spark(c, p.x + Math.cos(t) * d, y + Math.sin(t) * d * 0.8 + b * b * p.w * 0.6, p.w * 0.05 * (1 - b), PALE, 1 - b); }
    },
    // a thread of light sews round the stack from the ground up
    mend(c, k, p) {
      const pts = []; for (let i = 0; i <= 40 * ease(Math.min(1, k * 1.4)); i++) { const t = i / 40; pts.push([p.x + Math.cos(t * TAU * 2.5) * p.w * 0.42, p.y - t * p.w * 1.25 + Math.sin(t * TAU * 2.5) * p.w * 0.13]); }
      glow(c, p.x, p.y - p.w * 0.5, p.w * 0.9, LAMP, 0.4 * fade(k)); if (pts.length > 1) stroke(c, pts, PALE, p.w * 0.035, fade(k)); const e = pts[pts.length - 1]; if (e) glow(c, e[0], e[1], p.w * 0.16, PALE, fade(k));
    },
    lensWard(c, k, p) {
      const o = ease(Math.min(1, k * 2)), y = p.y - p.w * 0.5; glow(c, p.x, y, p.w * 0.95, PALE, 0.35 * fade(k)); ring(c, p.x, y, p.w * 0.62 * o, p.w * 0.8 * o, PALE, p.w * 0.04, fade(k)); ring(c, p.x, y, p.w * 0.5 * o, p.w * 0.66 * o, WHITE, p.w * 0.05, fade(k) * 0.8, 3.5 + k * 1.5, 4.4 + k * 1.5);
    },
    rime(c, k, p) {
      for (let i = 0; i < 16; i++) { const t = r(i) * TAU, d = p.w * (0.75 - 0.35 * ease(k)), x = p.x + Math.cos(t + k) * d, y = p.y - r(i, 1) * p.w * 1.1; for (let j = 0; j < 3; j++) { const q = j * TAU / 6 + i, l = p.w * 0.07; stroke(c, [[x - Math.cos(q) * l, y - Math.sin(q) * l], [x + Math.cos(q) * l, y + Math.sin(q) * l]], WHITE, 1.2, fade(k)); } }
      ring(c, p.x, p.y, p.w * 0.6 * ease(k), p.w * 0.24 * ease(k), FROST, p.w * 0.06, fade(k));
    },
    // three long needles, one after the other, and a crown of splinters
    icicle(c, k, p) {
      for (let i = 0; i < 3; i++) { const a = part(k, i * 0.12, 0.34 + i * 0.12), x = p.x + (i - 1) * p.w * 0.2, y = p.y - p.w * (0.35 + 2.6 * (1 - a * a)); if (a > 0 && a < 1) { stroke(c, [[x - p.side * p.w * 0.1, y - p.w * 0.7], [x, y]], FROST, p.w * 0.03, 0.35); shard(c, x, y, p.w * 0.62, Math.PI + p.side * 0.14, WHITE, 0.95); } }
      const b = part(k, 0.36, 1); if (b > 0) { glow(c, p.x, p.y - p.w * 0.35, p.w * 0.9, FROST, 0.7 * (1 - b)); for (let i = 0; i < 13; i++) { const t = -Math.PI * (0.08 + 0.84 * i / 12), d = p.w * (0.25 + 0.65 * r(i, 2)) * ease(b); shard(c, p.x + Math.cos(t) * d, p.y - p.w * 0.2 + Math.sin(t) * d + b * b * p.w * 0.3, p.w * 0.2, t + Math.PI / 2, i & 1 ? FROST : WHITE, 1 - b); } }
    },
    // plates of ice close round the stack like a bud
    glacierShield(c, k, p) {
      const o = ease(Math.min(1, k * 1.8)); glow(c, p.x, p.y - p.w * 0.4, p.w * 0.9, FROST, 0.35 * fade(k));
      for (let i = 0; i < 6; i++) { const t = (i - 2.5) / 2.5, x = p.x + t * p.w * 0.56, h = p.w * (0.95 - Math.abs(t) * 0.35) * o; c.fillStyle = css(i & 1 ? FROST : WHITE, 0.5 * fade(k)); c.beginPath(); c.moveTo(x - p.w * 0.12, p.y + p.w * 0.08); c.lineTo(x - p.w * 0.09, p.y - h * 0.7); c.lineTo(x + t * p.w * 0.06, p.y - h); c.lineTo(x + p.w * 0.1, p.y - h * 0.66); c.lineTo(x + p.w * 0.12, p.y + p.w * 0.08); c.fill(); }
    },
    blackIce(c, k, p) {
      const l = p.w * 3.2 * ease(k), x0 = p.x - p.side * p.w * 0.6, x1 = x0 + p.side * l; c.save(); c.globalAlpha = 0.75 * fade(k); const g = c.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, css(FROST, 0.1)); g.addColorStop(0.4, css([62, 84, 142], 0.85)); g.addColorStop(1, css(FROST, 0.05)); c.fillStyle = g; c.beginPath(); c.ellipse((x0 + x1) / 2, p.y, l / 2, p.w * 0.24, 0, 0, TAU); c.fill(); c.restore();
      for (let i = 0; i < 4; i++) stroke(c, [[x0 + (x1 - x0) * (0.1 + i * 0.2), p.y - p.w * 0.1 + i * p.w * 0.06], [x0 + (x1 - x0) * (0.28 + i * 0.2), p.y - p.w * 0.12 + i * p.w * 0.06]], WHITE, 1.4, 0.8 * fade(k));
    },
    windUp(c, k, p) { cog(c, p.x, p.y - p.w * 1.05, p.w * 0.24, k * 7, BRASS, fade(k)); cog(c, p.x + p.w * 0.36, p.y - p.w * 0.9, p.w * 0.15, -k * 11, LAMP, fade(k)); for (let i = 0; i < 4; i++) stroke(c, [[p.x - p.side * p.w * (0.5 + 0.3 * k), p.y - p.w * (0.15 + i * 0.2)], [p.x - p.side * p.w * (0.85 + 0.6 * k), p.y - p.w * (0.15 + i * 0.2)]], BRASS, 2, 0.7 * fade(k)); },
    // bolts jump out and roll away
    loosenBolts(c, k, p) {
      for (let i = 0; i < 9; i++) { const d = part(k, i * 0.04, 0.75 + i * 0.02), x = p.x + (r(i) - 0.5) * p.w * (0.5 + d * 1.7), y = p.y - p.w * (0.5 + 0.4 * r(i, 1)) - Math.sin(d * Math.PI) * p.w * 0.45 + d * d * p.w * 0.75; c.save(); c.translate(x, y); c.rotate(d * 9 + i); c.fillStyle = css(i & 1 ? BRASS : IRON, fade(k)); c.beginPath(); for (let j = 0; j < 6; j++) c.lineTo(Math.cos(j * TAU / 6) * p.w * 0.07, Math.sin(j * TAU / 6) * p.w * 0.07); c.fill(); c.fillStyle = css(PALE, 0.7 * fade(k)); c.fillRect(-p.w * 0.025, -p.w * 0.008, p.w * 0.05, p.w * 0.016); c.restore(); }
    },
    overwind(c, k, p) { const n = 3 + 3 * k; for (let i = 0; i < 3; i++) cog(c, p.x + (i - 1) * p.w * 0.34, p.y - p.w * (1.05 + (i & 1) * 0.16), p.w * (0.24 - (i & 1) * 0.05), (i & 1 ? -1 : 1) * k * k * 22, i & 1 ? LAMP : BRASS, fade(k)); const pts = []; for (let i = 0; i <= 50; i++) { const t = i / 50; pts.push([p.x + Math.cos(t * TAU * n) * p.w * 0.45 * (1 - t * 0.75), p.y - p.w * 0.35 + Math.sin(t * TAU * n) * p.w * 0.36 * (1 - t * 0.75)]); } stroke(c, pts, [240, 120, 70], p.w * 0.035, 0.85 * fade(k)); glow(c, p.x, p.y - p.w * 0.35, p.w * 0.7 * (0.6 + k * 0.4), [240, 120, 70], 0.45 * fade(k)); },
    // a chain with a hook flies out and grows tight
    grapple(c, k, p) {
      const a = ease(part(k, 0, 0.55)), y1 = p.y - p.w * 0.4, x = p.sx + (p.x - p.sx) * a, y = p.sy + (y1 - p.sy) * a, sag = p.w * 0.9 * (1 - part(k, 0.5, 0.75)), n = Math.max(2, Math.round(Math.hypot(x - p.sx, y - p.sy) / (p.w * 0.16)));
      for (let i = 0; i < n; i++) { const t = i / n, lx = p.sx + (x - p.sx) * t, ly = p.sy + (y - p.sy) * t + Math.sin(t * Math.PI) * sag; ring(c, lx, ly, p.w * 0.085, i & 1 ? p.w * 0.03 : p.w * 0.055, i & 1 ? IRON : BRASS, p.w * 0.03, fade(k)); }
      ring(c, x, y, p.w * 0.17, p.w * 0.17, BRASS, p.w * 0.06, fade(k), p.side > 0 ? -1.4 : 1.8, p.side > 0 ? 1.8 : 4.6);
    },
    whisper(c, k, p) { for (let i = 0; i < 4; i++) { const a = part(k, i * 0.13, 0.55 + i * 0.13); if (a > 0) ring(c, p.x - p.side * p.w * 0.2, p.y - p.w * 0.6, p.w * 0.85 * a, p.w * 0.5 * a, ECHO, p.w * 0.03, 0.85 * (1 - a)); } },
    // a dark glass turns beside the stack, a crack of light runs over it
    mirrorWound(c, k, p) {
      const o = ease(Math.min(1, k * 2)), w = p.w * 0.36 * Math.abs(Math.cos((1 - o) * 2.4)), x = p.x + p.side * p.w * 0.42, y = p.y - p.w * 0.62; glow(c, x, y, p.w * 0.8, ECHO, 0.4 * fade(k)); c.fillStyle = css(DEEP, 0.62 * fade(k)); c.beginPath(); c.ellipse(x, y, w, p.w * 0.56, 0, 0, TAU); c.fill(); ring(c, x, y, w, p.w * 0.56, ECHO, p.w * 0.05, fade(k));
      const m = part(k, 0.35, 0.65), z = [[-0.5, -0.36], [0.06, -0.14], [-0.2, 0.08], [0.44, 0.38]].map((q) => [x + q[0] * w, y + q[1] * p.w]); if (m > 0) stroke(c, z.slice(0, 1 + Math.ceil(m * 3)), WHITE, p.w * 0.03, fade(k));
    },
    // the rings run inwards and stop: silence
    hush(c, k, p) { for (let i = 0; i < 4; i++) { const a = part(k, i * 0.1, 0.6 + i * 0.1); if (a < 1) ring(c, p.x, p.y - p.w * 0.6, p.w * 1.5 * (1 - a), p.w * 0.95 * (1 - a), ECHO, p.w * 0.035, 0.8 * a); } const b = part(k, 0.55, 0.8); if (b > 0) { stroke(c, [[p.x - p.w * 0.3 * b, p.y - p.w * 0.6], [p.x + p.w * 0.3 * b, p.y - p.w * 0.6]], WHITE, p.w * 0.05, fade(k)); glow(c, p.x, p.y - p.w * 0.6, p.w * 0.6, DEEP, 0.7 * fade(k)); } },
    // a night with three stars sinks over the stack
    sleep(c, k, p) {
      const o = ease(Math.min(1, k * 1.6)), y = p.y - p.w * (1.5 - 0.7 * o); glow(c, p.x, y, p.w * 1.05, DEEP, 0.75 * fade(k)); for (let i = 0; i < 3; i++) spark(c, p.x + (i - 1) * p.w * 0.36, y - (i & 1) * p.w * 0.22 + Math.sin(k * 6 + i) * p.w * 0.04, p.w * (0.09 + 0.02 * Math.sin(k * 12 + i * 2)), PALE, fade(k));
      ring(c, p.x, y + p.w * 0.12, p.w * 0.2, p.w * 0.2, PALE, p.w * 0.05, 0.9 * fade(k), 0.5, 2.9);
    }
  };
  const TIME = { kindle: 1.5, icicle: 1.5, grapple: 1.4, sleep: 1.6, hush: 1.4, mirrorWound: 1.4, glacierShield: 1.3, loosenBolts: 1.4, overwind: 1.4 };
  return { draw(c, id, k, p) { c.save(); (FX[id] || FX.whisper)(c, k, p); c.restore(); }, has: (id) => !!FX[id], TIME };
})();
