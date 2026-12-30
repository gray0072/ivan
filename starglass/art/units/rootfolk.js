'use strict';

// Starglass — the Rootfolk of mission 3 (session 3a), drawn with the brush of art/units.js: moss, bark, twigs, a red cap here and
// there, and small lamps, because they are friends of the light. The Moss Hedgehog itself is in art/units/hired.js.
//   Briar Hedgehog   the hummock grown over with long bent briars and red hips: a wheel of hooks instead of a fan of twigs
//   Antler Runner    a long-legged walker of bent willow with two saplings for antlers, a scarf and a mailbag
//   Antler Herald    the same people, taller: the antlers have grown together into a hoop with bells, a cloak of last leaves
//   Old Oakback      a hollow trunk that got up one day: it lies on four root legs, a face in the sawn end, a lit door in its side
//   Council Oakback  the council itself rides on its back: two elders on a bench under a canopy of leaves on four poles, with lamps

(() => {
  const sin = Math.sin, PI = Math.PI, BARK = '#7a5a4a', DARK = '#54404a', MOSS = '#6d9a5e', PALE = '#d8b48a', AMBER = '#d98a44', RED = '#c9553f', LAMP = '#ffc76b', WILLOW = '#a5764e';
  const eye = (b, x, y, r = 3.2) => { b.ball(x, y, r, '#2b2438', { line: 0 }); b.ball(x + r * 0.3, y - r * 0.4, r * 0.34, '#fff3d8', { line: 0 }); };
  function moss(b, list) { for (const [x, y, r] of list) b.part(new Path2D('M' + (x - r) + ',' + y + ' C' + (x - r) + ',' + (y - r * 0.9) + ' ' + (x + r) + ',' + (y - r * 0.9) + ' ' + (x + r) + ',' + y + ' C' + (x + r * 0.5) + ',' + (y + r * 0.5) + ' ' + (x - r * 0.5) + ',' + (y + r * 0.5) + ' ' + (x - r) + ',' + y + ' Z'), MOSS, { edge: 2.4, line: 1.2, top: 0.2 }); }
  function hung(b, x, y, r, k = 1) { b.at(x, y, r, () => { b.line('M0,0 L0,7', '#3a3040', 1.8); b.glow(0, 14, 26, LAMP, 0.5); b.part('M-5,8 L5,8 L6,20 L-6,20 Z', LAMP, { edge: 1.6, top: 0.5, line: 1.6 }); b.part('M-7,8 L0,2 L7,8 Z', BARK, { edge: 1.4, line: 1.3 }); }, k); }

  UNIT_ART.briarHedgehog = { h: 128, w: 138, fall: 'sleep', draw(b, a) {
    const open = 1 + a.s * 0.14 + a.b * 0.015;
    [-34, -8, 22, 40].forEach((x, i) => { const p = a.ph + (i % 2 ? PI : 0); b.limb(x, -14, x + a.m * sin(p) * 8, -4 - a.m * Math.max(0, sin(p + 1.5)) * 5, 12, '#6f5442'); });
    // long briars that bend over backwards, with hooks and hips
    for (let i = 0; i < 9; i++) b.at(-10, -30, -1.75 + i * 0.33, () => {
      const l = (70 + (i % 2) * 16) * open, d = 'M0,-14 C-6,' + -l * 0.6 + ' -4,' + -l + ' 14,' + -(l + 3);
      b.line(new Path2D(d), '#3d2c34', 7); b.line(new Path2D(d), i % 2 ? '#7c5650' : '#91665a', 4);
      for (const [q, s] of [[0.42, 1], [0.6, -1], [0.78, 1]]) { const y = -l * q - 6; b.part(new Path2D('M-3,' + (y + 4) + ' L' + s * 11 + ',' + (y - 7) + ' L-3,' + (y - 5) + ' Z'), '#e6cfa8', { edge: 1, line: 1.1 }); }
      if (i % 2) b.ball(16, -(l + 3), 5.4, RED, { edge: 2, line: 1.4 });
    });
    b.part('M-58,-12 C-62,-50 -36,-72 -6,-70 C24,-68 42,-50 46,-32 C48,-16 40,-8 22,-8 L-42,-8 C-52,-8 -57,-8 -58,-12 Z', '#5f8a58', { edge: 8, top: 0.16 });
    moss(b, [[-34, -36, 9], [-12, -52, 10], [12, -42, 8], [-20, -22, 7]]);
    b.part('M24,-42 C40,-52 60,-38 78,-22 C80,-15 74,-10 64,-10 C46,-6 30,-8 24,-18 Z', '#c79d76', { edge: 5 });
    b.part('M26,-40 C40,-58 58,-46 62,-34 C50,-38 38,-38 26,-30 Z', '#8a5f4e', { edge: 3 });     // a brow of bark: it means it
    b.ball(77, -21, 5.4, '#3a2f38', { line: 1.2 }); eye(b, 52, -29, 3.6);
  } };

  // the walker: every limb is a bent rod; k is the size, `herald` the second look
  function runner(b, a, herald) {
    const run = a.m, up = 118 + a.b * 1.5, lean = a.s * 0.26 - 0.03 + run * 0.08, WOOD = herald ? '#b98a5a' : WILLOW;
    const leg = (x, phase, far) => { const p = a.ph + phase, X = x + run * sin(p) * 26 + a.s * (x > 0 ? 16 : -10), Y = -3 - run * Math.max(0, sin(p + 1.4)) * 16; b.joint(x, -66, X, Y, x > 0 ? 0.16 : -0.18, far ? 8 : 9.5, far ? DARK : WOOD); b.limb(X - 1, Y, X + 7, Y, 6, '#3f3340', 5); };
    leg(-30, 0.4, true); leg(26, PI + 0.4, true);
    b.at(0, 0, lean, () => {
      b.part('M-44,-66 C-50,-84 -34,-94 -8,-90 C14,-92 34,-88 38,-72 C36,-58 14,-54 -8,-56 C-26,-54 -40,-54 -44,-66 Z', WOOD, { edge: 6, top: 0.16 });
      for (const x of [-28, -12, 4, 20]) b.line(new Path2D('M' + (x - 4) + ',-90 C' + (x + 6) + ',-80 ' + (x + 6) + ',-68 ' + (x - 2) + ',-56'), b.tone(WOOD, -0.42), 2.2);
      b.part('M-44,-76 C-58,-82 -62,-74 -58,-62 C-52,-60 -46,-64 -42,-70 Z', '#efe0c0', { edge: 3 });    // a tuft of wool
      if (herald) {                           // a cloak of the last leaves
        b.part('M22,-94 C-6,-104 -44,-98 -56,-84 C-60,-66 -54,-46 -44,-38 C-38,-46 -34,-44 -30,-36 C-24,-46 -18,-44 -12,-36 C-6,-46 2,-46 8,-40 C12,-58 20,-74 22,-94 Z', AMBER, { edge: 7, top: 0.18 });
        for (const [x, y] of [[-42, -66], [-28, -76], [-24, -54], [-8, -84], [-8, -60], [6, -72]]) b.part(new Path2D('M' + (x - 8) + ',' + y + ' C' + (x - 3) + ',' + (y - 8) + ' ' + (x + 6) + ',' + (y - 6) + ' ' + (x + 8) + ',' + (y + 2) + ' C' + (x + 1) + ',' + (y + 5) + ' ' + (x - 5) + ',' + (y + 5) + ' ' + (x - 8) + ',' + y + ' Z'), (x + y) % 4 ? '#e8a95c' : '#b9633c', { edge: 1.6, line: 1.2 });
      } else {                                // the mailbag
        b.line('M20,-90 C4,-84 -14,-72 -20,-60', '#5a3c3a', 3.4); b.part('M-36,-66 L-8,-62 L-10,-38 L-36,-42 Z', '#96603f', { edge: 3 }); b.part('M-37,-67 L-7,-63 L-14,-50 L-30,-52 Z', '#b57a50', { edge: 2 }); b.ball(-21, -51, 3, LAMP, { line: 1 });
      }
      b.joint(26, -76, 42, -up + 6, -0.1, 17, WOOD);
      b.at(42, -up, a.b * 0.02 - lean * 0.7 + a.s * 0.3, () => {
        // the antlers: two saplings, the farther one darker
        const tree = (k, col, w) => b.at(-2, -12, k, () => {
          const S = ['M0,0 C-6,-20 -16,-30 -14,-52 C-13,-64 -6,-72 -8,-84', 'M-9,-28 C-22,-34 -30,-42 -32,-56', 'M-14,-48 C-4,-54 4,-60 6,-72', 'M-31,-50 C-38,-54 -42,-60 -42,-68', 'M-9,-74 C-16,-78 -20,-84 -20,-92'];
          for (const d of S) b.line(d, '#3a2a34', w + 3); for (const d of S) b.line(d, col, w);
          for (const [x, y] of [[-8, -86], [-42, -69], [6, -74], [-20, -93], [-32, -58]]) b.part(new Path2D('M' + (x - 5) + ',' + (y + 3) + ' C' + (x - 6) + ',' + (y - 5) + ' ' + x + ',' + (y - 9) + ' ' + (x + 4) + ',' + (y - 8) + ' C' + (x + 6) + ',' + (y - 1) + ' ' + (x + 2) + ',' + (y + 4) + ' ' + (x - 5) + ',' + (y + 3) + ' Z'), (x & 1) ? '#8fb46a' : AMBER, { edge: 1.6, line: 1.2 });
        });
        if (herald) {                         // grown together into a hoop
          b.line('M-10,-10 C-56,-30 -52,-98 -4,-100 C44,-98 46,-34 8,-10', '#3a2a34', 9.5); b.line('M-10,-10 C-56,-30 -52,-98 -4,-100 C44,-98 46,-34 8,-10', '#8b6248', 6);
          for (const [x, y, r] of [[-42, -48, -1.2], [-32, -84, -0.7], [-4, -101, 0], [25, -86, 0.7], [35, -50, 1.2]]) b.at(x, y, r, () => { b.line('M0,0 L0,-14 M0,-7 L7,-13', '#3a2a34', 5); b.line('M0,0 L0,-14 M0,-7 L7,-13', '#8b6248', 2.8); });
          for (const [x, y, k] of [[-22, -86, 0.6], [-4, -92, 0.9], [15, -86, 0.6]]) { b.line(new Path2D('M' + x + ',' + (y - 6) + ' L' + x + ',' + (y + 4)), '#3a2a34', 1.6); b.at(x, y + 4, a.b * 0.12 + a.s * 0.5, () => { b.part('M-8,14 C-8,2 -5,-2 0,-2 C5,-2 8,2 8,14 Z', '#d29a4c', { edge: 2, top: 0.4 }); b.ball(0, 16, 3, '#6b4630', { line: 1 }); }, k); }
        } else { tree(-0.34, '#6f5144', 4); tree(0.36, '#93694c', 4.6); }
        b.part('M-16,-6 C-18,-20 -4,-24 8,-18 C22,-14 38,-2 40,6 C36,14 22,14 10,10 C-4,12 -14,6 -16,-6 Z', herald ? '#e2c092' : PALE, { edge: 4, top: 0.14 });      // the mask: a piece of birch bark
        b.part('M-14,-10 C-26,-18 -34,-14 -36,-6 C-28,-2 -20,-2 -13,-3 Z', WOOD, { edge: 2 }); b.ball(39, 5, 4.4, '#3a2f38', { line: 1.2 }); eye(b, 13, -4, 3.8); b.line('M22,3 L30,5', '#8a5f4e', 1.8);
      });
      if (!herald) { b.part('M30,-104 C38,-98 48,-98 54,-104 C54,-94 46,-88 36,-90 C30,-92 28,-98 30,-104 Z', RED, { edge: 3 }); b.part('M32,-98 C18,-96 8,-104 -4,-98 C4,-90 18,-86 32,-90 Z', RED, { edge: 3 }); }
    });
    leg(-24, PI, false); leg(32, 0, false);
  }
  UNIT_ART.antlerRunner = { h: 214, w: 134, fall: 'sleep', draw(b, a) { runner(b, a, false); } };
  UNIT_ART.antlerHerald = { h: 236, w: 140, fall: 'sleep', draw(b, a) { runner(b, a, true); } };

  function trunk(b, a, council) {
    const bob = a.b * 1.4 + a.m * Math.abs(sin(a.ph * 0.5)) * 3;
    const root = (x, phase, far) => { const p = a.ph * 0.55 + phase, X = x + a.m * sin(p) * 13, Y = -4 - a.m * Math.max(0, sin(p + 1.5)) * 8, c = far ? DARK : BARK; b.joint(x, -44, X, Y, x > 0 ? 0.22 : -0.22, far ? 20 : 24, c); for (const k of [-12, 1, 13]) b.limb(X, Y - 2, X + k, -1, 9, c, 5); };
    root(-52, 0.6, true); root(46, PI + 0.6, true);
    b.at(a.s * 10, -bob, a.s * 0.09, () => {
      // twigs that still grow on the back, the last leaves on them; or the seat of the council
      if (council) seat(b, a);
      else for (const [x, h, r] of [[-62, 34, -0.5], [-30, 52, -0.16], [8, 40, 0.12]]) b.at(x, -106, r + a.b * 0.012, () => {
        const d = 'M0,10 C-2,' + -h * 0.4 + ' 4,' + -h * 0.7 + ' 0,' + -h, e = 'M1,' + -h * 0.45 + ' C10,' + -h * 0.6 + ' 14,' + -h * 0.7 + ' 16,' + -h * 0.92;
        b.line(new Path2D(d), '#3a2a34', 9); b.line(new Path2D(e), '#3a2a34', 6.4); b.line(new Path2D(d), BARK, 6); b.line(new Path2D(e), BARK, 3.8);
        for (const [X, Y] of [[-6, -h], [7, -h + 3], [17, -h * 0.94], [-3, -h * 0.72]]) b.ball(X, Y, 7, (X + h) % 2 ? AMBER : '#b9743c', { edge: 2.4, line: 1.4, ry: 5.6 });
      });
      b.part('M-88,-40 C-98,-66 -94,-98 -76,-108 C-40,-118 30,-116 62,-110 C72,-90 72,-54 62,-34 C24,-26 -52,-26 -88,-40 Z', BARK, { edge: 10, top: 0.12 });
      for (const d of ['M-82,-88 C-50,-96 0,-94 40,-98', 'M-88,-62 C-58,-70 -40,-66 -30,-70', 'M18,-64 C32,-60 44,-66 54,-64', 'M-78,-44 C-40,-36 6,-40 46,-42']) b.line(d, '#4c3840', 2.8);
      moss(b, [[-70, -106, 15], [-44, -112, 17], [-14, -113, 15], [22, -112, 16], [48, -109, 11]]);
      // the door in its side, somebody is at home
      b.glow(-8, -54, 40, LAMP, 0.45); b.part('M-22,-34 L-22,-62 C-20,-76 4,-76 6,-62 L6,-34 Z', LAMP, { edge: 3, top: 0.4, line: 3 }); b.line('M-8,-72 L-8,-34 M-22,-54 L6,-54', '#7c4c34', 2);
      for (const [x, y, k] of [[-58, -66, 1], [-64, -54, 0.8]]) b.part(new Path2D('M' + (x - 15 * k) + ',' + y + ' C' + (x - 11 * k) + ',' + (y - 11 * k) + ' ' + (x + 11 * k) + ',' + (y - 11 * k) + ' ' + (x + 15 * k) + ',' + y + ' Z'), '#e2c092', { edge: 2, line: 1.5 });       // shelves of fungus
      // the sawn end: its rings are the face
      b.at(68, -72, 0, () => {
        const o = new Path2D(); o.ellipse(0, 0, 25, 41, 0, 0, 7); b.part(o, PALE, { edge: 5, top: 0.12, line: 3 });
        for (const k of [0.78, 0.5]) { const q = new Path2D(); q.ellipse(1, 3, 25 * k, 41 * k, 0, 0, 7); b.line(q, '#a5764e', 1.8); }
        eye(b, -4, -12, 4.2); eye(b, 12, -12, 3.8); b.part('M-14,-20 C-8,-30 2,-26 3,-19 C-3,-22 -8,-20 -14,-20 Z', MOSS, { edge: 1.6, line: 1.2 }); b.part('M7,-20 C10,-28 18,-27 20,-19 C15,-22 12,-22 7,-20 Z', MOSS, { edge: 1.6, line: 1.2 });
        b.part('M-4,3 C0,-5 10,-5 13,3 C10,9 0,9 -4,3 Z', '#b98a5a', { edge: 2, line: 1.4 }); b.part('M-13,14 C-6,8 12,8 18,13 C17,32 8,44 1,46 C-7,40 -13,28 -13,14 Z', MOSS, { edge: 3, top: 0.2 });       // a beard of moss
      });
    });
    root(-66, 0, false); root(40, PI, false);
  }
  // two elders on a bench under a roof of leaves: they are carried, and they vote
  function seat(b, a) {
    const sway = a.b * 0.012 - a.s * 0.05;
    b.at(-10, -106, sway, () => {
      for (const x of [-52, 50]) b.limb(x, 8, x * 0.96, -74, 6, DARK, 5);
      b.part('M-46,2 L46,2 L46,-14 L-46,-14 Z', '#96603f', { edge: 3 }); b.line('M-46,-6 L46,-6', '#5a3c3a', 2);
      for (const [x, cap, coat, k] of [[-20, RED, '#6d7f9e', 1], [20, AMBER, '#7a9a5e', 0.92]]) b.at(x, -12, a.b * 0.02 * (x > 0 ? -1 : 1), () => {
        b.part('M-17,2 C-19,-18 -12,-30 0,-30 C12,-30 19,-18 17,2 Z', coat, { edge: 4, top: 0.14 });
        b.part('M-11,-26 C-14,-40 -4,-46 4,-44 C12,-43 20,-34 23,-29 C18,-22 4,-20 -11,-26 Z', PALE, { edge: 3 }); b.ball(23, -30, 3, '#3a2f38', { line: 1 }); eye(b, 8, -34, 2.6);
        b.part('M-16,-36 C-16,-54 12,-56 15,-40 C6,-44 -6,-42 -16,-36 Z', cap, { edge: 3, line: 1.6 });
      }, k);
      for (const x of [-46, 46]) b.limb(x, 8, x, -72, 7, BARK, 6);
      // the roof: big leaves laid like shingles, ragged below
      b.part('M-74,-66 C-62,-98 -26,-112 0,-112 C28,-112 62,-98 74,-66 C64,-60 58,-70 48,-60 C40,-70 32,-70 24,-60 C16,-70 8,-70 0,-60 C-8,-70 -16,-70 -24,-60 C-32,-70 -40,-70 -48,-60 C-58,-70 -64,-60 -74,-66 Z', '#c0713a', { edge: 7, top: 0.18 });
      for (const [x, y] of [[-46, -78], [-22, -80], [2, -80], [26, -80], [48, -78], [-34, -94], [-8, -97], [18, -96]]) b.part(new Path2D('M' + (x - 13) + ',' + y + ' C' + (x - 6) + ',' + (y - 12) + ' ' + (x + 7) + ',' + (y - 12) + ' ' + (x + 13) + ',' + y + ' C' + (x + 6) + ',' + (y + 9) + ' ' + (x - 6) + ',' + (y + 9) + ' ' + (x - 13) + ',' + y + ' Z'), (x + y) % 4 ? '#dc944e' : '#a95c36', { edge: 2.4, line: 1.4 });
      b.limb(0, -110, 0, -122, 4, BARK); b.ball(0, -126, 6, LAMP, { edge: 2 }); b.glow(0, -126, 26, LAMP, 0.5);
      hung(b, -64, -64, a.b * 0.1 - sway + a.s * 0.3, 1); hung(b, 64, -64, a.b * 0.1 - sway + a.s * 0.3, 1);
    });
  }
  UNIT_ART.oakback = { h: 176, w: 206, fall: 'stop', draw(b, a) { trunk(b, a, false); } };
  UNIT_ART.councilOakback = { h: 236, w: 206, fall: 'stop', draw(b, a) { trunk(b, a, true); } };
})();
