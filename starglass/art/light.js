'use strict';

// Starglass — the drawings of mission 8 (session 8a): the three great lamps (look: small, round, tall) and the four looking-glasses (oval, round, hand,
// window). A lamp is dark, burns, or burns with nobody to thank for it; a glass is dusty, wiped, or has the coat of a captain hung over it (o.state). The
// same hand as art/brush.js. The origin is the foot, y up is negative, ground px (32 a tile). The light they throw on the ground: render/lightview.js.
(() => {
  const { css, mix, start, rnd, poly, oval, line, shadow, snow, glow, win, lamp, flag, hut, NIGHT } = Brush, KIND = ObjectArt.KIND;
  const STONE = [150, 146, 178], WARMSTONE = [184, 156, 150], SLATE = [84, 82, 118], WOOD = [138, 100, 88], DARK = [62, 50, 72], IRON = [66, 64, 92], BRASS = [206, 158, 88], COPPER = [176, 116, 86], DAY = [255, 236, 176], GLASS = [74, 86, 134], COAT = [96, 88, 116];
  const tilt = (c, x, y, a, fn) => { c.save(); c.translate(x, y); c.rotate(a); fn(); c.restore(); };
  // the lens: rings of glass round a flame; dark it is an eye that is shut
  function lens(c, x, y, rx, ry, lit) {
    oval(c, x, y, rx + 4, ry + 4, BRASS, { marks: 18 });
    c.save(); c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.clip();
    const g = c.createRadialGradient(x - rx * 0.15, y - ry * 0.1, 0, x, y, Math.max(rx, ry));
    if (lit) { g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, '#fff6cf'); g.addColorStop(0.75, '#ffdc86'); g.addColorStop(1, '#f2a94e'); } else { g.addColorStop(0, css([70, 80, 128])); g.addColorStop(1, css([34, 34, 78])); }
    c.fillStyle = g; c.fillRect(x - rx, y - ry, 2 * rx, 2 * ry); c.restore();
    for (const k of [0.78, 0.54, 0.3]) { c.beginPath(); c.ellipse(x, y, rx * k, ry * k, 0, 0, 7); c.strokeStyle = lit ? 'rgba(214,142,60,.55)' : css([120, 134, 190], 0.5); c.lineWidth = 1.2; c.stroke(); }
    if (!lit) { line(c, [[x - rx * 0.9, y + 1], [x, y + ry * 0.32], [x + rx * 0.9, y + 1]], [150, 162, 214], 1.6, 0.8); for (const k of [-0.55, 0, 0.55]) line(c, [[x + rx * k, y + ry * (0.3 - Math.abs(k) * 0.3)], [x + rx * k * 1.12, y + ry * (0.56 - Math.abs(k) * 0.3)]], [150, 162, 214], 1.2, 0.7); }
    else { glow(c, x, y, rx * 4.2, 0.85, DAY); glow(c, x, y, rx * 1.8, 0.9, [255, 252, 236]); }
  }
  function stairs(c, x0, y0, x1, y1, n) { for (let i = 0; i < n; i++) { const t = i / (n - 1), x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t; line(c, [[x - 5, y], [x + 5, y - 0.6]], mix(STONE, NIGHT, 0.36), 1.8, 0.8); } line(c, [[x0 + 5, y0 - 8], [x1 + 5, y1 - 8]], IRON, 1.1, 0.8); }

  // Early Bird: short, round and wide awake, with a bird of tin on the roof that looks the wrong way
  function small(c, lit, o) {
    shadow(c, 0, -8, 62, 18, 0.5); if (lit) glow(c, 0, 0, 62, 0.5, DAY);
    hut(c, 14, 50, 0, 20, 16, WARMSTONE, COPPER, { lean: 2 }); win(c, 36, -3, 8, 11, lit);
    poly(c, [[-30, 2], [-27, -44], [-22, -66], [22, -66], [27, -44], [30, 2]], WARMSTONE, { round: true, marks: 80, dir: 0 });
    for (let y = 10; y < 64; y += 9) line(c, [[-28 + y * 0.09, -y], [0, -y + 3], [28 - y * 0.09, -y]], NIGHT, 0.8, 0.2);
    poly(c, [[-8, 2], [-8, -17], [0, -23], [8, -17], [8, 2]], DARK, { marks: 6, shade: 0.5 }); if (lit) { poly(c, [[-5, 2], [-5, -15], [0, -19], [5, -15], [5, 2]], [255, 196, 104], { marks: 0, shade: 0.2 }); }
    poly(c, [[-29, -64], [-27, -70], [27, -70], [29, -64]], SLATE, { marks: 6, dir: 0 }); for (const x of [-24, -12, 0, 12, 24]) line(c, [[x, -70], [x, -76]], IRON, 1.2); line(c, [[-27, -76], [27, -77]], IRON, 1.4);
    lens(c, 0, -93, 20, 18, lit);
    poly(c, [[-27, -108], [-14, -124], [0, -131], [14, -124], [27, -108], [0, -112]], COPPER, { marks: 26, dir: 0.8 }); snow(c, [[-25, -110], [-12, -125], [1, -132], [13, -124]], 3.4);
    line(c, [[1, -130], [1, -147]], IRON, 1.6); poly(c, [[-12, -148], [-4, -152], [4, -151], [9, -156], [13, -152], [18, -151], [12, -148], [4, -144], [-5, -145]], BRASS, { marks: 4, wob: 0.4 }); line(c, [[-9, -141], [11, -142]], IRON, 1.2);
    flag(c, -40, 0, 40, o.owner); snow(c, [[-29, 1], [-12, 3]], 3);
  }
  // Broad Day: a house of glass on eight arches, as wide as it is high; one can see right through it, and it through one
  function round(c, lit, o) {
    shadow(c, 0, -8, 74, 20, 0.55); if (lit) glow(c, 0, 4, 74, 0.6, DAY);
    poly(c, [[-62, 3], [-60, -8], [60, -8], [62, 3]], STONE, { marks: 20, dir: 0 }); snow(c, [[-61, -8], [-30, -8]], 2.6);
    for (const x of [-48, -24, 0, 24, 48]) { poly(c, [[x - 5, -6], [x - 4, -40], [x + 4, -40], [x + 5, -6]], STONE, { round: true, marks: 12 }); }
    for (const x of [-36, -12, 12, 36]) { c.beginPath(); c.moveTo(x - 8, -6); c.lineTo(x - 8, -28); c.arc(x, -28, 8, Math.PI, 0); c.lineTo(x + 8, -6); c.closePath(); c.fillStyle = lit ? '#ffd890' : css([44, 42, 88]); c.fill(); if (lit) glow(c, x, -18, 20, 0.4, DAY); }
    poly(c, [[-58, -38], [-55, -47], [55, -47], [58, -38]], mix(STONE, [255, 230, 210], 0.2), { marks: 14, dir: 0 });
    poly(c, [[-48, -46], [-52, -80], [-40, -108], [-16, -122], [16, -122], [40, -108], [52, -80], [48, -46]], lit ? [255, 232, 164] : GLASS, { round: true, marks: 40, dir: 1.4, shade: lit ? 0.2 : 0.8 });
    if (!lit) for (const [x, y, w] of [[-30, -92, 9], [-8, -108, 7], [16, -74, 6]]) poly(c, [[x, y], [x + w, y - 5], [x + w - 4, y + 26], [x - 5, y + 28]], [150, 170, 220], { marks: 2, shade: 0.3 });
    lens(c, 0, -80, 25, 25, lit);
    for (const x of [-46, -31, 31, 46]) line(c, [[x, -46], [x * 1.06, -82], [x * 0.7, -110], [x * 0.24, -122]], lit ? [190, 128, 64] : IRON, 2, 0.9); line(c, [[-52, -80], [-29, -84]], lit ? [190, 128, 64] : IRON, 1.6); line(c, [[29, -84], [52, -80]], lit ? [190, 128, 64] : IRON, 1.6);
    poly(c, [[-20, -120], [-12, -131], [12, -131], [20, -120]], BRASS, { marks: 10 }); snow(c, [[-15, -130], [0, -133], [14, -130]], 3); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 + 0.13; line(c, [[Math.cos(a) * 9, -145 + Math.sin(a) * 9], [Math.cos(a) * 15, -145 + Math.sin(a) * 15]], BRASS, 2); } oval(c, 0, -145, 8, 8, BRASS, { marks: 5 }); line(c, [[-3, -145], [-1, -143]], DARK, 1.2); line(c, [[2, -143], [4, -145]], DARK, 1.2);
    flag(c, -66, 0, 44, o.owner);
  }
  // Late Riser: eleven floors of a tower that leans on its own elbow, with a night-cap on
  function tall(c, lit, o) {
    shadow(c, 2, -8, 60, 18, 0.55); if (lit) glow(c, 0, 0, 60, 0.45, DAY);
    poly(c, [[-26, 2], [-20, -50], [-19, -100], [-10, -150], [14, -150], [18, -100], [21, -50], [27, 2]], STONE, { round: true, marks: 130, dir: 0 }); for (let y = 10; y < 148; y += 10) line(c, [[-25 + y * 0.09, -y], [0, -y + 3], [26 - y * 0.08, -y]], NIGHT, 0.8, 0.2);
    for (const [x, y] of [[-8, -34], [6, -58], [-6, -82], [6, -106], [0, -130]]) { win(c, x, y, 8, 11, lit); if (!lit) poly(c, [[x - 5, y], [x - 5, y - 11], [x + 5, y - 11], [x + 5, y]], mix(WOOD, NIGHT, 0.2), { marks: 3, wob: 0.3 }); }
    poly(c, [[-7, 2], [-7, -15], [0, -20], [7, -15], [7, 2]], DARK, { marks: 5 }); poly(c, [[9, -9], [9, -16], [20, -17], [20, -10]], [236, 226, 204], { marks: 1, wob: 0.3 }); line(c, [[11, -13], [18, -13.6]], DARK, 0.8, 0.8);
    stairs(c, -26, -4, -20, -46, 9);
    poly(c, [[-20, -146], [-18, -153], [22, -153], [24, -146]], SLATE, { marks: 6, dir: 0 });
    lens(c, 2, -171, 17, 16, lit);
    // the cap: striped, its point hangs down on one side and ends in a ball of wool
    poly(c, [[-18, -182], [-10, -198], [6, -206], [24, -200], [34, -184], [37, -170], [30, -178], [20, -186], [4, -186]], [150, 104, 128], { marks: 24, dir: 0.9 }); for (const [a, b] of [[[-12, -186], [-4, -201]], [[2, -186], [9, -205]], [[16, -186], [24, -199]], [[26, -180], [33, -185]]]) line(c, [a, b], [226, 206, 214], 3, 0.8);
    poly(c, [[-20, -178], [-19, -184], [21, -188], [22, -181]], [234, 226, 236], { marks: 6 }); oval(c, 37, -166, 5, 5, [234, 226, 236], { marks: 6 }); snow(c, [[-8, -199], [6, -207], [20, -202]], 2.4);
    flag(c, -38, 0, 44, o.owner);
  }

  // what stands in a frame: the sky it has seen, dust, or a coat
  function pane(c, x, y, rx, ry, o, square) {
    const clean = o.owner === 'you', path = () => { c.beginPath(); if (square) c.rect(x - rx, y - ry, 2 * rx, 2 * ry); else c.ellipse(x, y, rx, ry, 0, 0, 7); };
    c.save(); path(); c.clip(); const g = c.createLinearGradient(x - rx, y - ry, x + rx, y + ry);
    if (clean) { g.addColorStop(0, '#f6fbff'); g.addColorStop(0.3, '#a9cdf0'); g.addColorStop(0.55, '#ffe9b4'); g.addColorStop(1, '#5d7fc0'); } else { g.addColorStop(0, css([134, 138, 170])); g.addColorStop(1, css([82, 84, 124])); }
    c.fillStyle = g; c.fillRect(x - rx, y - ry, 2 * rx, 2 * ry);
    if (clean) { for (const k of [-0.35, 0.1]) poly(c, [[x + rx * k, y - ry], [x + rx * (k + 0.24), y - ry], [x + rx * (k - 0.35), y + ry], [x + rx * (k - 0.6), y + ry]], [255, 255, 255], { marks: 0, wob: 0.2, shade: 0 }); }
    else for (let i = 0; i < 16; i++) { c.fillStyle = css([196, 194, 210], rnd(0.1, 0.3)); c.beginPath(); c.ellipse(x + rnd(-rx, rx), y + rnd(-ry, ry), rnd(2, 8), rnd(1, 4), 0.3, 0, 7); c.fill(); }
    c.restore(); if (clean) glow(c, x, y, rx * 2.2, 0.4, [255, 244, 214]);
  }
  function coat(c, x, y, w, h) { poly(c, [[x - w * 0.5, y], [x - w * 0.2, y - 7], [x + w * 0.2, y - 7], [x + w * 0.5, y], [x + w * 0.62, y + h], [x + w * 0.12, y + h + 3], [x, y + h * 0.94], [x - w * 0.12, y + h + 3], [x - w * 0.62, y + h]], COAT, { marks: 40, dir: 1.5, shade: 0.9 }); line(c, [[x, y - 4], [x, y + h * 0.94]], mix(COAT, NIGHT, 0.6), 1.4); for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(x + 4, y + 8 + i * h * 0.2, 1.5, 0, 7); c.fillStyle = css([206, 198, 222]); c.fill(); } line(c, [[x - w * 0.44, y + 2], [x - w * 0.86, y + h * 0.62]], COAT, 9); line(c, [[x + w * 0.44, y + 2], [x + w * 0.82, y + h * 0.66]], mix(COAT, NIGHT, 0.25), 9); }
  const GLASSES = {
    // a shaving glass as tall as a house, and the mug with the brush in it
    oval(c, o) {
      for (const x of [-30, 30]) { poly(c, [[x - 4, 2], [x - 3, -78], [x + 3, -78], [x + 4, 2]], WOOD, { marks: 18 }); oval(c, x, -81, 4.4, 4.4, BRASS, { marks: 3 }); } poly(c, [[-38, 4], [-36, -4], [36, -4], [38, 4]], WOOD, { marks: 10, dir: 0 });
      oval(c, 0, -50, 27, 37, WOOD, { marks: 40 }); pane(c, 0, -50, 21, 31, o); if (o.state === 'covered') coat(c, 0, -84, 44, 66);
      poly(c, [[30, 6], [31, -9], [46, -9], [47, 6]], [214, 210, 230], { marks: 5, round: true }); line(c, [[40, -8], [44, -27]], WOOD, 3.4); poly(c, [[33, -9], [34, -15], [44, -16], [45, -9]], [246, 246, 252], { marks: 2 }); snow(c, [[-20, -82], [0, -89], [20, -82]], 3);
    },
    // a monocle on a stand; the chain goes into the snow and nobody has followed it
    round(c, o) {
      poly(c, [[-18, 4], [-7, -14], [7, -14], [18, 4]], IRON, { marks: 10 }); line(c, [[0, -10], [0, -26]], IRON, 6); oval(c, 0, -56, 34, 34, BRASS, { marks: 40 }); pane(c, 0, -56, 28, 28, o); if (o.state === 'covered') coat(c, 0, -90, 50, 62);
      for (let i = 0; i < 9; i++) { const t = i / 8, x = 32 + 15 * Math.sin(t * 3) - t * 4, y = -52 + t * 56; c.beginPath(); c.ellipse(x, y, 2.4, 3.6, i % 2 ? 1 : -0.6, 0, 7); c.strokeStyle = css(BRASS); c.lineWidth = 1.7; c.stroke(); } snow(c, [[-20, -84], [0, -91], [18, -85]], 3); snow(c, [[24, 5], [46, 6]], 4);
    },
    // a hand mirror, stuck into the ground by its handle
    hand(c, o) {
      tilt(c, 0, 0, 0.12, () => { poly(c, [[-5, 4], [-7, -14], [-4, -34], [4, -34], [7, -14], [5, 4]], COPPER, { round: true, marks: 14 }); oval(c, 0, -62, 30, 33, COPPER, { marks: 50 }); for (let i = 0; i < 11; i++) { const a = i * 0.571; oval(c, Math.cos(a) * 28, -62 + Math.sin(a) * 31, 4, 4, mix(COPPER, [255, 226, 190], 0.25), { marks: 2 }); } pane(c, 0, -62, 22, 25, o); if (o.state === 'covered') coat(c, 0, -94, 46, 60); snow(c, [[-18, -90], [0, -96], [16, -91]], 3); }); snow(c, [[-16, 3], [0, 6], [16, 4]], 4);
    },
    // a shop window without a shop: the awning, the bell, a card with the hours
    window(c, o) {
      poly(c, [[-40, 3], [-40, -62], [40, -62], [40, 3]], mix(WOOD, [96, 120, 120], 0.45), { marks: 40 }); pane(c, 0, -34, 33, 22, o, true); line(c, [[0, -56], [0, -12]], WOOD, 2.2); line(c, [[-33, -34], [33, -34]], WOOD, 1.6); if (o.state === 'covered') { coat(c, 0, -58, 48, 46); }
      for (let i = 0; i < 8; i++) { const x = -44 + i * 11; poly(c, [[x + 3, -76], [x + 13, -76], [x + 11, -54], [x + 5.5, -50], [x, -54]], i % 2 ? [222, 212, 224] : [176, 96, 96], { marks: 4, wob: 0.4, shade: 0.4 }); } snow(c, [[-42, -76], [0, -79], [42, -76]], 3.4);
      poly(c, [[14, -14], [14, -24], [28, -24.6], [28, -14.6]], [240, 232, 212], { marks: 1, wob: 0.3 }); line(c, [[16, -21], [26, -21.4]], DARK, 0.8, 0.8); line(c, [[16, -18], [24, -18]], DARK, 0.8, 0.8);
    }
  };

  Object.assign(KIND, {
    greatlamp(c, o) { start(o.look === 'tall' ? 31 : o.look === 'round' ? 32 : 33); const lit = o.owner === 'you' && o.state !== 'hood'; (o.look === 'tall' ? tall : o.look === 'round' ? round : small)(c, lit, o); },
    lookingglass(c, o) { start(41 + String(o.look).length); shadow(c, 0, -4, 42, 13, 0.45); (GLASSES[o.look] || GLASSES.oval)(c, o); }
  });
})();
