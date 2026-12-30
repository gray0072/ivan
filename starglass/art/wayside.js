'use strict';

// Starglass — drawings of the places of the villages and the river (session 2a): the ice post, the house of the river warden, the village,
// the toll house. The same brush, light and scale as art/objects.js: ground px, the entry's foot at (0, 0), light from the upper left.
// Used by art/objects.js › draw (WaysideArt[type](ctx, o)).

const WaysideArt = (() => {
  const { mix, poly, oval, line, shadow, snow, glow, win, lamp, hut, rnd, NIGHT } = Brush;
  const WOOD = [134, 98, 84], DARK = [92, 68, 74], ROOF = [120, 84, 92], STONE = [146, 140, 164], ICE = [170, 208, 236], RED = [186, 84, 84], BRASS = [214, 164, 86];
  const drift = (c, w) => { for (let i = 0; i < 10; i++) { const x = rnd(-w, w); if (Math.abs(x) > 9) oval(c, x, 2 + rnd(-2, 1.5), rnd(3, 8), rnd(1, 2.3), mix([142, 148, 188], [204, 208, 230], rnd()), { marks: 0, shade: 0.2 }); } };
  // smoke of a chimney, leaning with the wind of the map
  const smoke = (c, x, y, n = 4) => { for (let i = 0; i < n; i++) oval(c, x + i * 4.5, y - i * 6, 3 + i * 1.4, 2.4 + i, [226, 214, 226], { marks: 0, shade: 0.1 }); };

  return {
    // a tall striped rule set in a block of ice; a cork ring marks how thick the river was last winter
    post(c) {
      shadow(c, 0, 0, 20, 7, 0.42);
      poly(c, [[-15, 1], [-13, -9], [-4, -13], [9, -11], [15, -3], [12, 4], [-6, 5]], ICE, { marks: 10, wob: 0.8 }); line(c, [[-9, -8], [-2, -2], [6, -5]], [246, 252, 255], 1, 0.7);
      for (let i = 0; i < 8; i++) poly(c, [[-3.4, -8 - i * 7.4], [3.4, -8 - i * 7.4], [3.4, -15.4 - i * 7.4], [-3.4, -15.4 - i * 7.4]], i & 1 ? RED : [226, 220, 230], { marks: 3, wob: 0.25 });
      for (let i = 0; i < 12; i++) line(c, [[3.4, -12 - i * 4.6], [i % 3 ? 6.4 : 9, -12 - i * 4.6]], DARK, 1, 0.85);
      oval(c, 0, -34, 7.6, 3.2, [196, 152, 110], { marks: 5 });
      line(c, [[0, -66], [-13, -62]], DARK, 2.2); lamp(c, -13, -57, 3); snow(c, [[-4, -67], [0, -69.5], [4, -67]], 2.4);
    },
    // a narrow house on stilts with a gauge along its corner, a sledge and skates by the door
    lodge(c) {
      shadow(c, 0, -2, 54, 15, 0.5);
      for (const x of [-34, -16, 4, 20]) line(c, [[x, -1], [x + 1, -13]], DARK, 3.4);
      hut(c, -38, 24, -11, 30, 24, [112, 116, 150], [74, 84, 128]); smoke(c, 14, -80);
      win(c, -24, -22, 9, 14, true); win(c, 14, -22, 9, 13, true); glow(c, -24, -26, 26, 0.45);
      poly(c, [[-7, -11], [-7, -34], [5, -34], [5, -11]], DARK, { marks: 8 }); line(c, [[-10, -1], [-6, -11]], WOOD, 3); line(c, [[8, -1], [4, -11]], WOOD, 3); for (const y of [-3, -7]) line(c, [[-9, y], [7, y]], WOOD, 2);
      for (let i = 0; i < 7; i++) line(c, [[-38, -14 - i * 4.4], [i % 2 ? -34 : -31, -14 - i * 4.4]], [238, 232, 240], 1.3, 0.9);
      line(c, [[8, -30], [13, -24]], [214, 224, 240], 1.6); line(c, [[11, -31], [16, -25]], [214, 224, 240], 1.6);             // the skates
      line(c, [[28, 2], [50, 1], [54, -5]], WOOD, 2.6); line(c, [[31, -5], [51, -5]], WOOD, 2.6); for (const x of [33, 41, 48]) line(c, [[x, -5], [x, 1]], DARK, 1.6);
      poly(c, [[33, -5], [34, -14], [46, -14], [47, -5]], [150, 160, 196], { marks: 7 }); drift(c, 46);
    },
    // three roofs round a small square, a washing line of socks from one gable to the next
    village(c) {
      shadow(c, 0, -4, 70, 18, 0.5);
      hut(c, -66, -30, -8, 20, 18, WOOD, ROOF); hut(c, 28, 66, -8, 22, 19, [140, 112, 112], [104, 88, 124]); hut(c, -24, 20, -20, 26, 24, [150, 118, 104], [132, 86, 88]);
      smoke(c, -40, -56, 3); smoke(c, 8, -84, 4); smoke(c, 54, -60, 3);
      for (const [x, y, w, h] of [[-52, -13, 8, 11], [-39, -13, 6, 9], [-13, -28, 8, 12], [10, -28, 8, 12], [40, -13, 8, 11], [55, -13, 7, 11]]) win(c, x, y, w, h, true);
      win(c, -1, -20, 11, 19, false, true); glow(c, 0, -20, 62, 0.45);
      const at = (i) => [-32 + i * 6.2, -31 + Math.sin(i / 10 * Math.PI) * 7]; line(c, Array.from({ length: 11 }, (_, i) => at(i)), DARK, 1);
      for (let i = 1; i < 10; i++) { const [x, y] = at(i), col = [[206, 96, 88], [232, 212, 176], [104, 142, 172], [214, 164, 86]][i % 4]; poly(c, [[x - 1.6, y], [x + 1.6, y], [x + 1.6, y + 5], [x + 4.2, y + 7.4], [x + 3, y + 9], [x - 1.6, y + 7.4]], col, { marks: 1, wob: 0.2 }); }
      oval(c, 24, -1, 6, 3, STONE, { marks: 6 }); line(c, [[24, -2], [24, -20]], DARK, 2); lamp(c, 24, -22, 3); drift(c, 62);
    },
    // a stout house with a barrier across half the way and a strong box under the window
    toll(c) {
      shadow(c, 0, -3, 50, 14, 0.5);
      poly(c, [[-38, -4], [-38, -38], [4, -38], [5, -4]], STONE, { dir: 0, marks: 46 }); for (const y of [-14, -25]) line(c, [[-37, y], [4, y]], NIGHT, 0.8, 0.24);
      poly(c, [[-44, -36], [-30, -60], [-4, -60], [11, -36], [-16, -33]], [96, 104, 142], { dir: 1.2, marks: 40 }); snow(c, [[-42, -38], [-30, -61], [-4, -61], [9, -38]], 3.6);
      poly(c, [[-26, -58], [-26, -72], [-18, -72], [-18, -59]], STONE, { marks: 6 }); smoke(c, -20, -77, 3);
      win(c, -27, -13, 9, 14, true); win(c, -6, -4, 12, 22, false, true); glow(c, -26, -18, 28, 0.5);
      poly(c, [[-35, -2], [-35, -10], [-20, -10], [-20, -2]], [112, 82, 84], { marks: 6 }); line(c, [[-35, -7], [-20, -7]], BRASS, 1.6);
      line(c, [[17, 1], [17, -23]], DARK, 4); for (let i = 0; i < 6; i++) line(c, [[17 + i * 5.4, -19 - i * 3.6], [22.4 + i * 5.4, -22.6 - i * 3.6]], i & 1 ? [232, 226, 234] : RED, 4);
      oval(c, 11, -15, 4.6, 5.4, [104, 100, 126], { marks: 4 }); lamp(c, 17, -27, 3); drift(c, 40);
    }
  };
})();
