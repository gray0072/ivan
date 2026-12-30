'use strict';

// Starglass — the people who walk on the map: Ilva Tarn (a long blue coat, a copper scarf, a lens on her forehead, a lamp on a crook
// before her), other heroes of the Observatory in other colours, a captain of the Regency (a stiff grey coat, a tall collar, a flat
// hat, a staff that ends in a clock hand) and the standing guard. The foot is at (0, 0), ground pixels; they look to the right.
const FigureArt = (() => {
  const { css, mix, start, rnd, poly, oval, line, shadow, glow, lamp, NIGHT } = Brush;
  const COATS = { ilva: [[66, 104, 140], [224, 124, 72], [148, 82, 58]], bram: [[128, 92, 74], [112, 160, 156], [82, 62, 62]], sefa: [[112, 142, 116], [238, 194, 110], [214, 178, 122]], odo: [[146, 86, 92], [232, 210, 160], [92, 84, 92]], yrsa: [[112, 140, 184], [226, 232, 246], [226, 222, 232]], tobias: [[104, 98, 126], [208, 150, 82], [66, 54, 60]], maren: [[94, 104, 118], [196, 92, 74], [158, 112, 74]], junia: [[98, 82, 120], [122, 176, 150], [54, 46, 60]] };

  // w: the phase of a step (0…1), t: a slow breath
  function hero(c, who, o) {
    const [coat, scarf, hair] = COATS[who] || COATS.ilva, st = Math.sin((o.walk || 0) * 6.2832), up = -Math.abs(st) * 1.8 + (o.walk ? 0 : Math.sin((o.t || 0) * 6.2832) * 0.5);
    start(hashString(who) % 997);
    shadow(c, 2, 0, 20, 7, 0.52); glow(c, 21, -34, 46, 0.55); c.save(); c.translate(0, up);
    for (const s of [1, -1]) { line(c, [[s * 2.4, -13], [s * 2.6 + st * s * 5.5, -1.5 - up]], [62, 48, 62], 4.6); line(c, [[s * 2.6 + st * s * 5.5, -1.2 - up], [s * 2.6 + st * s * 5.5 + 3, -1 - up]], [48, 36, 52], 4); }
    line(c, [[-7, -40], [-15 - st * 2, -35], [-23 - st * 3, -37 + st * 2], [-29 - st * 3, -32]], mix(scarf, NIGHT, 0.12), 5.4); line(c, [[-9, -40], [-17 - st * 2, -37], [-26 - st * 3, -39 + st * 2]], mix(scarf, [255, 230, 190], 0.35), 1.6, 0.8);
    poly(c, [[-9, -38], [-13 - st, -20], [-15 - st * 2, -7], [-5, -5.5], [2, -8], [9 + st * 2, -6], [13 + st, -9], [10, -24], [8, -38]], coat, { wob: 0.6, dir: 1.5, marks: 34 });
    line(c, [[1, -37], [2, -22], [3, -8]], mix(coat, NIGHT, 0.5), 1.3); for (const y of [-31, -25, -19]) { c.beginPath(); c.arc(4, y, 1.1, 0, 7); c.fillStyle = css([232, 184, 100]); c.fill(); }
    line(c, [[-11, -23], [10, -23.5]], [94, 66, 66], 2.6); poly(c, [[-13, -22], [-12, -14], [-5, -14], [-5, -22]], [126, 88, 74], { marks: 5, wob: 0.4 });
    oval(c, 0.6, -48, 7.6, 8, [240, 200, 176], { marks: 4, shade: 0.6 });                      // the head
    c.beginPath(); c.moveTo(-8.4, -44); c.bezierCurveTo(-12, -60, 8, -61, 8.4, -50); c.bezierCurveTo(3, -54, -2, -53, -3, -46); c.bezierCurveTo(-5, -40, -8, -40, -8.4, -44); c.fillStyle = css(hair); c.fill(); line(c, [[-6, -54], [0, -57], [5, -55]], mix(hair, [255, 220, 170], 0.45), 1.6, 0.8);
    c.fillStyle = css([50, 38, 56]); c.beginPath(); c.ellipse(4.4, -47.4, 0.9, 1.4, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(7, -47.6, 0.7, 1.3, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(232,130,110,.45)'; c.beginPath(); c.arc(4, -44, 1.6, 0, 7); c.fill();
    if (who === 'ilva' || !COATS[who]) { line(c, [[-8, -51], [8, -53.6]], [92, 62, 60], 1.7); oval(c, 4, -53.6, 3.5, 3.4, [156, 216, 226], { marks: 1, shade: 0.4 }); c.strokeStyle = css([226, 172, 92]); c.lineWidth = 1.4; c.stroke(); c.fillStyle = '#fff'; c.fillRect(2.4, -55.4, 1.3, 1.3); }
    line(c, [[-8, -40], [0, -37.6], [8, -40]], scarf, 6); line(c, [[-7, -41.6], [0, -39.4]], mix(scarf, [255, 230, 190], 0.45), 1.6, 0.8);
    line(c, [[16, -7 - up], [14, -30], [14, -56], [18, -61], [22, -57], [21.4, -52]], [122, 86, 72], 2.6);     // the crook and its lamp
    line(c, [[5, -34], [10, -29], [14.4, -31]], mix(coat, [160, 190, 210], 0.22), 5); c.beginPath(); c.arc(14.4, -31, 2.5, 0, 7); c.fillStyle = css([240, 200, 176]); c.fill();
    const sw = Math.sin((o.t || 0) * 6.2832 + 1) * 1 + st * 1.4; line(c, [[21.4, -52], [21.4 + sw, -47]], [92, 66, 66], 1); poly(c, [[17 + sw, -36], [18 + sw, -45], [25 + sw, -45], [26 + sw, -36]], [255, 216, 134], { marks: 0, wob: 0.2, shade: 0.15 }); line(c, [[17 + sw, -45.4], [21.5 + sw, -48.6], [26 + sw, -45.4]], [104, 74, 66], 2); line(c, [[16.6 + sw, -35.6], [26.4 + sw, -35.6]], [104, 74, 66], 2); line(c, [[21.5 + sw, -45], [21.5 + sw, -36]], [150, 100, 66], 0.9, 0.7); glow(c, 21.5 + sw, -40, 22, 0.75);
    c.restore();
  }

  function captain(c, o) {
    const st = Math.sin((o.walk || 0) * 6.2832), up = -Math.abs(st) * 1.4; start(5);
    shadow(c, 2, 0, 20, 7, 0.52); c.save(); c.translate(0, up);
    for (const s of [1, -1]) line(c, [[s * 3, -14], [s * 3.2 + st * s * 5, -1.5 - up]], [44, 42, 62], 5);
    poly(c, [[-11, -44], [-13, -24], [-14 - st, -6], [0, -4.6], [14 + st, -6], [12, -24], [10, -44]], [104, 102, 128], { wob: 0.4, dir: 1.57, marks: 30 }); line(c, [[2, -42], [3, -6]], [56, 52, 76], 1.6); for (const y of [-38, -33, -28, -23]) for (const x of [-2, 6]) { c.beginPath(); c.arc(x, y, 1, 0, 7); c.fillStyle = css([196, 194, 214]); c.fill(); }
    poly(c, [[-14, -45], [-13, -40], [13, -40], [13, -45]], [82, 78, 104], { marks: 4, wob: 0.3 }); oval(c, 1, -53, 7, 8, [206, 188, 196], { marks: 3, shade: 0.7 });
    poly(c, [[-10, -44], [-10, -55], [-4, -49], [4, -46], [10, -55], [10, -44]], [84, 74, 108], { marks: 5, wob: 0.3 }); c.fillStyle = css([42, 38, 60]); c.fillRect(2.4, -54.4, 3, 1.2); c.fillRect(6.4, -54.4, 2, 1.2);
    poly(c, [[-12, -58], [-10, -61], [13, -61], [14, -58]], [58, 54, 80], { marks: 2, wob: 0.2 }); poly(c, [[-8, -61], [-8, -69], [10, -69], [10, -61]], [74, 70, 98], { marks: 5, wob: 0.2 }); c.beginPath(); c.arc(4, -65, 2, 0, 7); c.strokeStyle = css([206, 202, 222]); c.lineWidth = 1.1; c.stroke();
    poly(c, [[-15, -32], [-14, -18], [-4, -18], [-5, -32]], [146, 62, 74], { marks: 5, wob: 0.3 }); line(c, [[-13, -20], [-5, -20]], [226, 220, 220], 1.4);     // the ledger
    line(c, [[17, -4 - up], [17, -62]], [70, 64, 88], 2.4); poly(c, [[17, -84], [21.4, -70], [18.4, -60], [15.6, -60], [12.6, -70]], [186, 188, 212], { marks: 5, wob: 0.3 }); line(c, [[8, -38], [13, -33], [17, -36]], [92, 90, 116], 5);
    c.restore();
  }

  // whoever stands in the way, when the creature's own picture (Art.unit, session 1b) is not there: three hooded watchmen round a cold lamp
  function guard(c) {
    shadow(c, 0, 0, 27, 9, 0.5);
    for (const [x, y, s, col] of [[-12, -5, 0.84, [92, 86, 122]], [13, -4, 0.86, [84, 88, 118]], [1, 2, 1.04, [104, 92, 122]]]) {
      c.save(); c.translate(x, y); c.scale(s, s); poly(c, [[-9, 0], [-7.4, -17], [-5.6, -29], [0, -35], [5.6, -29], [7.4, -17], [9.4, 0], [0, 2]], col, { round: true, marks: 20, dir: 1.5, wob: 0.6 }); c.beginPath(); c.ellipse(1.6, -25.4, 3.9, 5, 0, 0, 7); c.fillStyle = css([34, 30, 56]); c.fill(); c.fillStyle = css([184, 214, 240]); c.fillRect(0.2, -26.6, 1.5, 1.5); c.fillRect(3.4, -26.6, 1.5, 1.5);
      line(c, [[9, 0], [10, -38]], [84, 70, 84], 1.8); poly(c, [[10, -47], [13, -39], [10, -36], [7.4, -39]], [184, 186, 208], { marks: 1, wob: 0.2 }); c.restore();
    }
  }
  return { hero, captain, guard };
})();
Art.hero = (ctx, who, o = {}) => {
  ctx.save(); const k = (o.size || 32) / 32; ctx.scale(o.facing < 0 ? -k : k, k);
  if (o.side === 'regent') FigureArt.captain(ctx, o); else FigureArt.hero(ctx, who, o);
  ctx.restore();
};
