'use strict';

// School Defence — the zombies of the last weeks: the Balloon zombie, the Rubber suit, the Shouter, the Football player,
// the Cart pusher, the artists of the circus (Art.CIRCUS), and what the player has done to a zombie: painted and quiet
// (Art.zombieMarked changes its look), wet, slowed and netted (Art.zombieStates draws over it). Flags: balloon, megaphone,
// helmet, cart are on unless false (helmet and cart also go with the armour); quiet, painted, wet, slowed, netted are on
// when true. After art/zombies.js; the moves are in art/zombie-moves.js.

(function () {
  const { TAU, INK, C, dk, lt, ink, cel, inside, line, oval, box, celBox, limb, star, at, rnd, pick, clamp, num, BEAT } = Art.kit;
  const base = Art.zombieBase,
    TORSO = Art.zombieTorso;
  const on = (o, flag) => !(o.flags && o.flags[flag] === false) && o.act !== 'cured';
  const down = (p) => p.act === 'ko' || p.act === 'cured';

  // ---- the Balloon zombie: still on the way home from a birthday ----
  ZOMBIE_LOOKS.floater = (o) => {
    const has = on(o, 'balloon') && o.act !== 'ko' && o.act !== 'fall',
      c = pick([C.red, '#4fa8f0', '#ff8fc0'], o.seed, 7);
    return base(o, {
      tall: has ? 150 : 104,
      crown: 16,
      cloth: '#79b7a8',
      pants: '#b0705f',
      shoe: '#5b4a56',
      s: 0.96,
      body: (ctx) => {
        inside(ctx, TORSO, () => {
          for (let i = 0; i < 9; i++)
            oval(ctx, -9 + (i % 3) * 9 + (i > 2 && i < 6 ? 4 : 0), -23 + Math.floor(i / 3) * 9, 2.2, undefined, '#f7e9b0', 0);
        });
        // a bow tie
        ink(ctx, 'M4-26L-4-31L-4-21ZM4-26L12-31L12-21Z', C.red, 2);
        oval(ctx, 4, -26, 2.2, undefined, C.red, 1.6);
      },
      // the balloon on the belt behind the back
      back: (ctx, p) => {
        if (!has) return;
        const w = Math.sin(p.t * 3) * 4,
          x = -6 + w,
          y = -103 + Math.sin(p.t * 3 + 1) * 1.5;
        ctx.save();
        ctx.rotate(-p.lean);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(-8, -12);
        ctx.quadraticCurveTo(-22 + w, -48, x, y + 26);
        ctx.stroke();
        at(ctx, x, y, w * 0.02, 1, (g) => {
          ink(g, 'M-5 32L0 25L5 32Z', c, 2.4);
          cel(g, 'M0 27C-22 21-29 3-24-12C-17-30 17-30 24-12C29 3 22 21 0 27Z', c, 7, 3);
          ink(g, 'M9-18C15-15 18-9 17-3C12-6 8-11 9-18Z', '#fffdf4', 0);
          // it smiles; it is the only one who is awake
          oval(g, -7, -4, 2.2, 3.2, INK, 0);
          oval(g, 5, -4, 2.2, 3.2, INK, 0);
          line(g, 'M-8 6C-4 11 3 11 7 6', 2.4);
        });
        ctx.restore();
      },
      hair: (ctx) => {
        ink(ctx, 'M-20-6C-22 0-17 2-13-1L-13-12Z', '#c98a4a', 2.2);
        line(ctx, 'M-15-17C-8-22 6-23 15-18', 2.6, '#c98a4a');
      },
      browC: '#8f5f30',
      hat: (ctx) => {
        ctx.translate(-3, -18);
        ctx.rotate(-0.2);
        const H = 'M-13 2L1-29L15 2C6 6-4 6-13 2Z';
        cel(ctx, H, C.yellow, 4, 2.8);
        inside(ctx, H, () => line(ctx, 'M-16-4L18-12M-10-14L16-22', 4.5, '#e9657c'));
        ink(ctx, H, null, 2.8);
        oval(ctx, 1, -30, 5, undefined, '#ffffff', 2.2);
      },
      // the blower rolls out with every breath
      face: (ctx, p) => {
        if (has || down(p) || p.act === 'stumble' || p.act === 'fall' || p.act === 'eat') return;
        const q = Math.max(0, Math.sin(p.t * 6));
        limb(ctx, [15, 11, 19 + q * 19, 11 - q * 2], 6, '#ff8fc0', 2.2, 'butt');
        oval(ctx, 21 + q * 20, 11 - q * 2, 5 - q * 1.6, undefined, '#8a68c9', 2);
      },
      pose: (p) => {
        if (!has || down(p)) return;
        // hangs on the belt, the legs swing
        const w = Math.sin(p.t * 3);
        if (p.act === 'fly' || p.act === 'walk') {
          p.legs = [
            [7 + w * 4, 2, 0.35 + w * 0.2],
            [-7 + w * 5, 4, 0.55 + w * 0.2],
          ];
          p.lean = 0.16 + w * 0.05;
          p.dy = -3;
          p.near = [21, -13 + w * 3];
          p.far = [28, -19 - w * 3];
          p.eyes = 'sleepy';
          p.head = [0, 0, -0.1];
        }
      },
    });
  };

  // ---- the Rubber suit: ready for any weather ----
  const DUCK = '#ffd24a';
  ZOMBIE_LOOKS.rubber = (o) => {
    const c = pick(['#f4b52f', '#e8794f', '#54a36a'], o.seed, 8),
      COAT = 'M-15 10C-17-6-15-20-10-27C-4-31 8-31 12-26C17-19 16-6 16 10C7 14-7 14-15 10Z';
    return base(o, {
      tall: 100,
      crown: 6,
      cloth: c,
      pants: '#4d6f86',
      shoe: '#3f8f86',
      sole: '#d8efe9',
      shoeS: 1.2,
      torso: COAT,
      shoeTop: (ctx) => {
        celBox(ctx, -7, -17, 12, 12, 2, '#3f8f86', 2.5, 2.2);
        line(ctx, 'M-7-15L5-15', 2.2, '#8fd8cc');
      },
      body: (ctx) => {
        inside(ctx, COAT, () => {
          line(ctx, 'M9-26C12-14 12-4 11 10', 3.6, lt(c, 0.6));
          line(ctx, 'M3-28L3 12', 2);
        });
        for (const y of [-19, -10]) limb(ctx, [-1, y, 7, y], 3.6, C.white, 1.6);
        // the duck round the waist, blown up tight
        oval(ctx, 0, 1, 21, 9.5, '#5cc4f2', 2.8);
        inside(ctx, 'M-21 1C-21-11 21-11 21 1C21 13-21 13-21 1Z', () => line(ctx, 'M-14-8L-12 11M-3-10L-2 12M9-10L8 12', 4.5, '#ffffff'));
        oval(ctx, 0, 1, 21, 9.5, null, 2.8);
        at(ctx, 21, -5, 0, 1, (g) => {
          cel(g, 'M-8 6C-9-3-7-13 2-13C12-13 12-1 6 4C3 8-5 9-8 6Z', DUCK, 3, 2.6);
          ink(g, 'M8-8L16-6L9-2Z', C.orange, 2);
          oval(g, 4, -7, 1.7, undefined, INK, 0);
        });
      },
      hair: (ctx) => ink(ctx, 'M-20-6C-22 0-17 2-13-1L-13-12Z', '#5b4a63', 2.2),
      hat: (ctx) => {
        ctx.translate(-1, -12);
        ctx.rotate(-0.1);
        cel(ctx, 'M-19 0C-20-22 18-24 21-1Z', c, 5, 2.8);
        line(ctx, 'M8-17C12-13 13-9 13-5', 3.4, lt(c, 0.6));
        cel(ctx, 'M-35 9C-30-6-14-6 2-6C16-6 24-4 29 3C16 3 2 1-12 3C-22 4-28 8-35 9Z', c, 3, 2.8);
      },
      face: (ctx) => line(ctx, 'M-12 13C-4 21 8 21 15 15', 2.2, '#3f8f86'),
    });
  };

  // ---- the Shouter: a film director whom nobody hears any more ----
  function megaphone(ctx, c, stuck) {
    cel(ctx, 'M-12-6L2-7L24-19C30-12 30 12 24 19L2 7L-12 6Z', C.white, 4, 2.8);
    ink(ctx, 'M10-11.4L24-19C30-12 30 12 24 19L10 11.4Z', c, 2.6);
    oval(ctx, 25, 0, 5, 19, dk(c, 0.45), 2.6);
    limb(ctx, [-1, 6, 1, 14, 6, 9], 4, '#5d6782', 1.9);
    if (stuck) cel(ctx, 'M17-3C16-12 25-15 31-11C38-8 38 4 32 8C25 11 17 6 17-3Z', '#b7b3c4', 3, 2.6);
    celBox(ctx, -16, -7, 6, 14, 2, '#5d6782', 2, 2.2);
  }
  ZOMBIE_LOOKS.shouter = (o) => {
    const has = on(o, 'megaphone'),
      quiet = !!(o.flags && (o.flags.quiet || o.flags.painted)),
      scarf = '#e59a5c';
    return base(o, {
      tall: 104,
      crown: 6,
      cloth: '#5f5a7c',
      pants: '#8f7a5c',
      shoe: '#4b3f4d',
      arm: [14, 15],
      loud: has && !quiet,
      body: (ctx, p) => {
        line(ctx, 'M-11-17C-4-14 6-14 13-17M-12-9C-4-6 6-6 13-9M-12-1C-4 2 6 2 12-1', 2, '#8b86ac');
        const w = Math.sin(p.t * 3) * 0.08;
        at(ctx, -3, -24, w, 1, (g) => {
          cel(g, 'M-5 0L5 0L6 22L-5 23Z', scarf, 2.5, 2.4);
          line(g, 'M-4 17L5 16', 2, '#fff0d2');
        });
        cel(ctx, 'M-13-26C-6-20 8-20 15-26C18-20 14-15 9-14C2-12-6-13-11-16C-15-19-15-23-13-26Z', scarf, 3, 2.4);
      },
      hair: (ctx) => {
        cel(ctx, 'M-19-9C-26-4-24 9-18 12C-15 8-13 3-13-2Z', '#5b4a44', 2.5, 2.4);
      },
      // small round dark glasses pushed up, a goatee
      face: (ctx) => ink(ctx, 'M3 17C6 16 12 16 15 16.5C14 23 11 26 8.5 26C6 25 4 22 3 17Z', '#5b4a44', 2),
      browC: '#5b4a44',
      hat: (ctx) => {
        ctx.translate(-2, -14);
        ctx.rotate(-0.16);
        cel(ctx, 'M-22 3C-31-10-10-20 6-17C24-16 29-3 22 3C8-2-8-2-22 3Z', '#8d4f7c', 4, 2.8);
        limb(ctx, [1, -17, 2, -23], 4, '#8d4f7c', 2);
      },
      nearHand: (ctx, p) => {
        if (!has || down(p) || p.act === 'eat') return;
        if (p.horn) at(ctx, 7, -5, p.horn, 1, (g) => megaphone(g, C.red));
        else at(ctx, 3, p.act === 'stun' ? -9 : 4, 1.25, 0.88, (g) => megaphone(g, C.red, quiet));
      },
      last: (ctx, p) => {
        if (!p.horn || p.act === 'stumble') return;
        // the shout: three arcs that grow
        for (let i = 0; i < 3; i++) {
          const q = ((((p.t / BEAT) * 3 + i / 3) % 1) + 1) % 1;
          ctx.save();
          ctx.translate(48, -46);
          ctx.rotate(-0.12);
          ctx.globalAlpha *= Math.sin(q * Math.PI);
          ctx.strokeStyle = INK;
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.ellipse(q * 16, 0, 6 + q * 6, 13 + q * 12, 0, -1.1, 1.1);
          ctx.stroke();
          ctx.strokeStyle = '#ffd24a';
          ctx.lineWidth = 3.2;
          ctx.stroke();
          ctx.restore();
        }
      },
      pose: (p) => {
        if (!has || down(p) || p.act === 'bang' || p.act === 'eat') return;
        if (!quiet && p.act === 'walk') {
          p.horn = -0.12;
          p.near = [16, -36 + Math.sin(p.t * 9)];
          p.far = [21, -12];
          p.mouth = 'yawn';
          p.head[2] -= 0.06;
        } else if (p.act === 'walk') {
          p.near = [2, -1 + Math.sin(p.w * TAU)];
          p.nearBend = -1;
        } else if (p.act === 'stumble') p.horn = 0.5;
      },
    });
  };

  // ---- the Football player: pads, a helmet with a grille, an egg of a ball; bows to the stands ----
  const PADS = 'M-14 3C-17-6-18-12-24-17C-30-27-18-34-4-32C2-30 8-31 14-32C27-32 33-24 26-16C19-11 16-6 14 3C6 6-6 6-14 3Z';
  function helmet(ctx, a, c) {
    ctx.translate(0, -3);
    cel(ctx, 'M-23 6C-28-20-13-30 3-30C19-30 27-18 25-9C16-13 8-12 4-9C0-5 1 1-1 7C-3 14-20 15-23 6Z', c, 6, 3);
    line(ctx, 'M-15-20C-9-26-1-27 6-26', 4.5, lt(c, 0.6));
    ink(ctx, 'M-5-30C1-31 7-31 12-29L14-11C10-12 6-11 4-9C1-16-3-24-5-30Z', C.white, 2.2);
    oval(ctx, -12, 3, 3.6, undefined, C.white, 2);
    // the grille
    line(ctx, 'M-1 5C8 8 20 9 29 7M-2 14C8 18 20 18 28 15M25-9C30-2 31 8 28 15M16 8L15 18', 5.4);
    line(ctx, 'M-1 5C8 8 20 9 29 7M-2 14C8 18 20 18 28 15M25-9C30-2 31 8 28 15M16 8L15 18', 2.4, '#dfe6f0');
    if (a < 0.7) ink(ctx, 'M-19-9C-15-14-9-12-10-6C-13-2-19-3-19-9Z', dk(c, 0.3), 1.8);
    if (a < 0.4) {
      line(ctx, 'M4-24L-2-17L4-13L0-8', 2.4);
      at(ctx, -13, -19, 0.7, 1, (g) => box(g, -7, -2.6, 14, 5.2, 2.2, '#ffe0b8', 1.7));
    }
  }
  ZOMBIE_LOOKS.football = (o) => {
    const a = num(o.armour, 1),
      has = a > 0 && on(o, 'helmet'),
      c = pick([C.red, '#3f7fd0', '#7a5ac0'], o.seed, 9);
    const L = base(o, {
      tall: 108,
      crown: has ? 6 : 0,
      leg: 23,
      legW: 12,
      hip: 8,
      torso: PADS,
      cloth: c,
      shade: 5,
      pants: '#efe9dc',
      shoe: '#4b3f4d',
      armW: 12,
      arm: [15, 15],
      sleeveLen: 1,
      near: [-15, -23],
      far: [18, -24],
      neck: [5, -48],
      stride: 13,
      lift: 9,
      drag: 0.8,
      pump: true,
      body: (ctx) => {
        inside(ctx, PADS, () => {
          line(ctx, 'M-32-22C-24-18-20-14-17-8M34-22C26-18 21-14 18-8', 4.5, C.white);
          ctx.fillStyle = C.white;
          ctx.fillRect(-20, -1, 40, 4);
        });
        // seven, his lucky number
        // (a zombie is shown mirrored: the figure is drawn the other way round)
        line(ctx, 'M8-24L-4-24L3-8', 7);
        line(ctx, 'M8-24L-4-24L3-8', 3.6, C.white);
        ink(ctx, PADS, null, 3);
      },
      hair: (ctx) => ink(ctx, 'M-20-6C-22 0-17 2-13-1L-13-12Z', '#5b4a44', 2.2),
      browC: '#5b4a44',
      face: (ctx) => {
        line(ctx, 'M-8 6L-1 8M16 7L21 6', 4, '#3f3550');
      },
      hat: has ? (ctx) => helmet(ctx, a, c) : Art.zombiePlaster,
      farHand: (ctx, p) => {
        if (down(p) || p.act === 'bang') return;
        at(ctx, 4, -2, -0.5, 1, (g) => {
          cel(g, 'M-15 0C-8-11 8-11 15 0C8 11-8 11-15 0Z', '#b06a42', 4, 2.6);
          line(g, 'M-5 0L6 0M-3-3L-3 3M1-3L1 3M5-3L5 3', 1.9, C.white);
        });
      },
      pose: (p) => {
        if (p.act === 'charge') {
          p.lean = 0.52;
          p.far = [17, -14];
          p.near = [26, -30 + Math.sin(p.w * TAU) * 3];
          p.head = [3, 2, -0.3];
          p.dust = 1;
        } else if (p.act === 'walk') {
          p.far = [18, -12];
          p.lean = 0.12;
        }
      },
      // the wind of the charge
      over: (ctx, p) => {
        if (!p.dust) return;
        for (let i = 0; i < 3; i++) {
          const x = -36 - ((p.w * 3 + i * 0.4) % 1) * 18,
            y = -34 + i * 25;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x - 22, y + 10);
          ctx.stroke();
        }
      },
    });
    return L;
  };

  // ---- the Cart pusher: went for milk in the dressing gown and could not stop ----
  function cart(ctx, a, t, w) {
    // the shopping
    at(ctx, 22, -52, -0.16, 1, (g) => {
      celBox(g, -8, -24, 16, 28, 2, '#8fd0e8', 3, 2.4);
      ink(g, 'M-8-24L-4-32L4-32L8-24Z', '#ffffff', 2.2);
      ink(g, 'M-4-12C-2-17 4-17 4-12C4-7-4-7-4-12Z', C.white, 0);
    });
    at(ctx, 46, -48, 0.25 + Math.sin(t * 6) * 0.03, 1, (g) => cel(g, 'M-7 4L-6-24C-5-32 5-32 6-24L7 4Z', '#e0a45e', 3, 2.4));
    at(ctx, 34, -52, 0, 1, (g) => {
      for (const r of [-0.5, 0, 0.5]) at(g, 0, 0, r, 1, (b) => cel(b, 'M-3 2C-8-6-7-14 1-19C-1-11 1-5 5 0Z', C.yellow, 2, 2.2));
    });
    oval(ctx, 56, -46, 7, 7, C.red, 2.4);
    line(ctx, 'M57-53L59-57', 2.6, '#5a8f3a');
    const B = 'M8-46L68-50L62-20L16-18Z';
    ink(ctx, B, 'rgba(226,236,246,0.62)', 0);
    inside(ctx, B, () => {
      line(ctx, 'M18-50L22-14M28-50L30-14M38-52L39-14M48-52L47-14M58-52L55-14M6-39L70-42M8-31L70-33M10-24L70-26', 4.6);
      line(ctx, 'M18-50L22-14M28-50L30-14M38-52L39-14M48-52L47-14M58-52L55-14M6-39L70-42M8-31L70-33M10-24L70-26', 2.2, '#c3cfdc');
    });
    line(ctx, B, 6.5);
    line(ctx, B, 3, '#dfe6f0');
    limb(ctx, [16, -18, 20, -9, 62, -9], 4.5, '#c3cfdc', 2.2);
    limb(ctx, [0, -48, 10, -46], 5, C.red, 2.2);
    limb(ctx, [0, -51, 0, -44], 6, C.red, 2.2);
    for (const x of [22, 60]) {
      oval(ctx, x, -4.5, 5, 5, '#5d5470', 2.4);
      at(ctx, x, -4.5, w * TAU * 2, 1, (g) => line(g, 'M-2.6 0L2.6 0', 1.8, '#cfd6e2'));
    }
    if (a < 0.66) at(ctx, 52, -30, 0.3, 1, (g) => box(g, -10, -3.4, 20, 6.8, 2.5, '#ffe0b8', 1.8));
    if (a < 0.34) {
      line(ctx, 'M66-42L74-36L68-32M30-20L34-28L42-24', 3);
      line(ctx, 'M66-42L74-36L68-32', 1.4, '#dfe6f0');
    }
  }
  Art.shoppingCart = cart;
  const GOWN = 'M-16 13C-17-5-15-20-10-27C-4-31 8-31 12-26C17-19 16-4 17 13C7 17-7 17-16 13Z';
  ZOMBIE_LOOKS.cart = (o) => {
    const a = num(o.armour, 1),
      has = a > 0 && on(o, 'cart'),
      c = pick(['#e08fb0', '#8fb4e0', '#b59ad8'], o.seed, 10);
    return base(o, {
      tall: 106,
      crown: 4,
      cloth: c,
      pants: C.zskin,
      bare: true,
      shoe: '#ffb9c9',
      sole: C.white,
      shoeS: 1.15,
      leg: 19,
      legW: 9,
      torso: GOWN,
      body: (ctx) => {
        ink(ctx, 'M-3-30L4-14L11-28L8-31L0-32Z', C.white, 2.2);
        line(ctx, 'M4-14L6 14', 2);
        ink(ctx, 'M-15-9C-5-5 7-5 16-9L16-4C7 0-5 0-15-4Z', dk(c, 0.2), 2.2);
        limb(ctx, [6, -5, 9, 5], 4.5, dk(c, 0.2), 1.9);
        box(ctx, -11, 1, 9, 8, 2, lt(c, 0.35), 1.9);
      },
      hairBack: (ctx) => cel(ctx, 'M-17-2C-26 0-26 10-20 12L-10 6Z', '#d9824a', 2.5, 2.4),
      // the curlers never came out
      hair: (ctx) => {
        cel(ctx, 'M-20-1C-25-14-15-26 1-26C15-26 23-18 22-9C17-11 13-13 11-17C6-13-5-11-13-10C-14-6-16-3-20-1Z', '#d9824a', 3, 2.6);
        for (const [x, y, r] of [
          [-15, -17, -0.7],
          [-3, -25, -0.1],
          [11, -22, 0.5],
          [-19, -5, -1.2],
        ])
          at(ctx, x, y, r, 1, (g) => {
            celBox(g, -7, -5.5, 14, 11, 4.5, '#8fdcc8', 2.5, 2.3);
            line(g, 'M-2.5-5L-2.5 5M2.5-5L2.5 5', 1.7, '#4fa08c');
          });
      },
      browC: '#a85c30',
      farHand: (ctx, p) => {
        if (has || down(p) || p.act === 'eat') return;
        // a receipt that does not end
        const w = Math.sin(p.t * 3) * 3,
          q = new Path2D();
        q.moveTo(-1, -5);
        q.lineTo(10, -5);
        q.quadraticCurveTo(12 + w, 8, 9 + w, 24);
        q.lineTo(-1 + w, 24);
        q.quadraticCurveTo(1 + w, 8, -1, -5);
        ink(ctx, q, C.white, 2.2);
        line(ctx, 'M2 1L8 1M3 6L9 6M3 11L9 11', 1.7, '#9a8fb0');
      },
      last: (ctx, p) => {
        if (!has || down(p) || p.act === 'eat') return;
        const back = p.act === 'bang' ? -4 + Math.abs(Math.sin(p.t * Math.PI)) * 9 : 0;
        ctx.save();
        // the cart stands on the ground however the pusher leans
        ctx.rotate(-p.lean);
        ctx.translate(12 + back, 19 - p.dy - Math.abs(Math.sin(p.w * TAU * 2)) * 1.2);
        if (p.act === 'stumble') ctx.rotate(-0.09 * Math.sin(p.k * Math.PI));
        cart(ctx, a, p.t, p.w);
        ctx.restore();
      },
      pose: (p) => {
        if (!has || down(p) || p.act === 'eat') return;
        p.near = [13, -24];
        p.far = [16, -28];
        p.nearBend = p.farBend = 1;
        if (p.act === 'walk' || p.act === 'bang' || p.act === 'charge') p.lean = 0.14;
        if (p.act === 'charge') p.lean = 0.3;
      },
    });
  };

  // ---- the artists of the circus ----
  const STARS = (ctx, d, c, list) => inside(ctx, d, () => list.forEach(([x, y, r]) => star(ctx, x, y, r, c, 0)));
  // the acrobat jumps with a balancing pole
  Art.CIRCUS.acrobat = (o) => {
    const L = Art.jumperLook(o);
    return Object.assign(L, {
      cloth: '#7c5cc4',
      pants: '#7c5cc4',
      bare: false,
      shoe: C.gold,
      sole: C.white,
      body: (ctx) => {
        STARS(ctx, L.torso, C.gold, [
          [2, -13, 5.5],
          [-7, -3, 3.5],
          [9, -2, 3.5],
          [-7, -20, 3],
        ]);
        ink(ctx, 'M-12-1L-5 6L1 0L7 6L13-1L12.5 3C5 6-5 6-12 3Z', C.gold, 1.9);
      },
      hair: (ctx) => {
        cel(ctx, 'M-20-4C-24-20-12-27 2-27C16-27 23-19 21-10C14-19 0-19-8-17C-12-14-13-9-14-4Z', '#2f2a40', 3, 2.6);
        line(ctx, 'M-19-9C-10-18 10-19 22-12', 4.6, C.gold);
        star(ctx, 5, -18, 6, C.gold, 1.9);
      },
      face: (ctx) =>
        ink(
          ctx,
          'M9 6C5 2 0 3-4 7C-7 4-5 0-3 1C-9-1-11 7-6 9C0 12 6 9 9 8C12 9 18 12 23 8C26 5 24 0 20 2C23 1 24 5 21 6C17 3 13 2 9 6Z',
          '#2f2a40',
          1.7,
        ),
    });
  };
  // the stilt-walker: legs as long as two pupils
  Art.CIRCUS.stilts = (o) => {
    const L = base(o, {
      tall: 152,
      crown: 14,
      leg: 68,
      legW: 9,
      hip: 7,
      stride: 19,
      lift: 13,
      drag: 1,
      straight: 0.503,
      cloth: '#e9657c',
      pants: '#4aa3a0',
      shoe: C.wood2,
      sole: '#6f4a34',
      shoeS: 0.95,
      sleeveLen: 2,
      body: (ctx) => {
        inside(ctx, TORSO, () => line(ctx, 'M-9-32L-10 8M-2-32L-2 8M5-32L5 8M12-32L13 8', 3, '#ffd9c0'));
        for (const y of [-15, -6]) oval(ctx, 5, y, 2.4, undefined, C.gold, 1.6);
        ink(ctx, 'M4-25C-6-34-12-26-8-20C-4-20 0-22 4-25C8-34 17-30 15-21C11-20 8-22 4-25Z', C.gold, 2.2);
      },
      hair: (ctx) => {
        for (const [x, y] of [
          [-20, -3],
          [-21, -11],
        ])
          oval(ctx, x, y, 7, undefined, C.orange, 2.4);
        oval(ctx, 21, -11, 5, undefined, C.orange, 2.4);
      },
      browC: C.orange,
      // a clown's red nose
      face: (ctx) => {
        oval(ctx, 11, 2, 5.6, 5.4, '#f0525a', 2.4);
        oval(ctx, 13, 0, 1.6, undefined, '#ffd0d0', 0);
      },
      hat: (ctx) => {
        ctx.translate(3, -20);
        ctx.rotate(0.14);
        celBox(ctx, -11, -20, 22, 21, 3, '#4aa3a0', 4, 2.8);
        celBox(ctx, -11, -6, 22, 6, 1, C.gold, 2, 2.2);
        celBox(ctx, -18, -1, 36, 5.5, 2.5, '#4aa3a0', 2, 2.6);
        limb(ctx, [7, -20, 9, -30], 2.4, '#5a8f3a', 1.4);
        oval(ctx, 9, -32, 4.4, undefined, '#ff9ac0', 2);
      },
    });
    return L;
  };
  // the one the cannon fires: a helmet, a cape, no plan
  Art.CIRCUS.cannon = (o) => {
    const FLAME = '#ff9440';
    return base(o, {
      tall: 96,
      cloth: '#f0f0f5',
      pants: '#f0f0f5',
      shoe: C.red,
      sole: C.white,
      back: (ctx, p) => {
        const w = Math.sin(p.t * 9) * 4,
          q = new Path2D();
        q.moveTo(-6, -27);
        if (p.act === 'fly') {
          q.quadraticCurveTo(-22 + w, 0, -14 + w, 26);
          q.lineTo(-30 - w, 20);
        } else {
          q.quadraticCurveTo(-26 + w * 0.3, -14, -25 + w * 0.4, 12);
          q.lineTo(-8, 10);
        }
        q.quadraticCurveTo(-30, -8, -10, -27);
        q.closePath();
        cel(ctx, q, C.red, 3, 2.6);
      },
      body: (ctx) => {
        inside(ctx, TORSO, () => ink(ctx, 'M-18 8L-18-10L-11-3L-5-14L1-4L6-15L11-5L18-11L18 8Z', FLAME, 2));
        star(ctx, 3, -20, 5, C.red, 1.8);
      },
      hat: (ctx) => {
        cel(ctx, 'M-22 1C-26-18-15-29 1-29C16-29 25-19 23-9C16-13 8-13 4-11C-3-9-10-8-12-4C-13 0-13 5-15 8C-19 8-21 5-22 1Z', C.red, 5, 3);
        star(ctx, -7, -18, 6, C.white, 0);
        line(ctx, 'M-14 6C-10 16 2 21 12 18', 3, '#5d4a56');
        // the goggles
        line(ctx, 'M-12-9L-6-8', 4);
        oval(ctx, 1, -4, 10, 9.5, null, 4.4, 0, '#5d6782');
        oval(ctx, 15.5, -4, 7.6, 8.6, null, 4.4, 0, '#5d6782');
      },
      brow: false,
      pose: (p) => {
        if (p.act !== 'fly') return;
        // head first, the fists in front
        const w = Math.sin(p.t * 9) * 2;
        p.lean = 1.28;
        p.dy = -12;
        p.near = [2 + w * 0.4, -52];
        p.far = [10, -54];
        p.nearBend = p.farBend = 1;
        p.legs = [
          [-36, -24 + w, 1.35],
          [-39, -34 - w, 1.35],
        ];
        p.head = [2, -2, -1.05];
        p.eyes = 'wide';
        p.mouth = 'o';
      },
    });
  };
  for (const id of ['acrobat', 'stilts', 'cannon']) ZOMBIE_LOOKS[id] = (o) => Art.CIRCUS[id](o);

  // ---- what was done to a zombie ----
  const PAINT = [C.red, C.yellow, '#5fd06a', C.violet];
  // paint and a plaster change the look itself: they move with the head and the body
  Art.zombieMarked = function (L, f) {
    if (f.painted) {
      const head = L.head,
        body = L.body,
        c = (i) => PAINT[i % 4];
      L.head = (g, p) => {
        head(g, p);
        Art.splat(g, 3, -5, 15, c(0), 5);
        Art.splat(g, 17, 3, 7, c(1), 6);
        Art.splat(g, -10, 9, 6, c(2), 7);
        // two blinking eyes in the paint
        const shut = Math.sin(p.t * 6) > 0.4;
        if (shut) line(g, 'M-3-5L4-5M10-5L16-5', 2.6);
        else
          for (const x of [1, 13]) {
            oval(g, x, -5, 4.2, 4.4, C.zeye, 1.9);
            oval(g, x + 1, -4, 1.7, undefined, INK, 0);
          }
      };
      L.body = (g, p) => {
        if (body) body(g, p);
        inside(g, L.torso, () => {
          Art.splat(g, -4, -13, 9, c(3), 8);
          Art.splat(g, 9, -4, 7, c(1), 9);
          Art.splat(g, 6, -24, 6, c(2), 10);
        });
        ink(g, L.torso, null, 3);
      };
    }
    if (f.quiet) {
      const head = L.head;
      L.head = (g, p) => {
        head(g, p);
        for (const r of [0.6, -0.6])
          at(g, 9, 11, r, 1, (h) => {
            box(h, -10, -3.6, 20, 7.2, 3, '#ffe0b8', 2);
            line(h, 'M-3-1L-3 1M0-1L0 1M3-1L3 1', 1.2, '#c99a7a');
          });
      };
    }
  };

  // drops and drips, slime under the soles, a net: drawn over any figure of this height and half width
  const drop = (ctx, x, y, s, a) =>
    at(ctx, x, y, a || 0, s, (g) => ink(g, 'M0-9C4-3 6 0 5 4C3 8-3 8-5 4C-6 0-4-3 0-9Z', '#8fdcff', 2.4, '#2f7fb8'));
  const STATES = {
    slowed: (ctx, q) => {
      const w = q.wide * 1.05,
        b = Math.sin(q.t * 3) * 1.5;
      ctx.save();
      ctx.globalAlpha *= 0.55;
      oval(ctx, 0, 3, w + 9, 9, '#93e868', 0);
      ctx.restore();
      // it has crept over the shoes and drips from them
      const d =
        `M${-w - 5} 5C${-w - 7}-6 ${-w * 0.95}-15 ${-w * 0.62}-14C${-w * 0.4}-13 ${-w * 0.4}-6 ${-w * 0.16}-7` +
        `C${w * 0.08}-8 ${w * 0.05}-19 ${w * 0.36}-19C${w * 0.72}-19 ${w * 0.62}-7 ${w * 0.86}-7C${w + 6}-7 ${w + 9} 1 ${w + 4} 6` +
        `C${w * 0.5} 12 ${-w * 0.6} 12 ${-w - 5} 5Z`;
      ctx.save();
      ctx.translate(0, -b * 0.4);
      ink(ctx, d, '#7fd65a', 2.6, '#3f8a3a');
      line(ctx, `M${w * 0.28}-13C${w * 0.44}-15 ${w * 0.55}-12 ${w * 0.55}-8`, 2.6, '#d2fbb0');
      oval(ctx, -w * 0.5, -5, 3.2, 2.4, '#d2fbb0', 0);
      oval(ctx, w * 0.1, 3, 3.6, 2.6, '#a8ee7c', 1.6, 0, '#3f8a3a');
      oval(ctx, -w * 0.72, 3, 2.6, 2, '#a8ee7c', 1.6, 0, '#3f8a3a');
      ctx.restore();
    },
    wet: (ctx, q) => {
      const n = q.tall > 130 ? 5 : 4; // they fall at the sides: the face stays free
      ctx.save();
      ctx.globalAlpha *= 0.75;
      oval(ctx, 0, 3, q.wide * 0.95, q.wide * 0.24, '#8fd3f2', 1.8, 0, '#4f94bd');
      ctx.restore();
      for (let i = 0; i < n; i++) {
        const z = ((((q.t / BEAT) * 2 + rnd(i, 71)) % 1) + 1) % 1,
          x = (i % 2 ? 1 : -1) * (q.wide * (0.72 + rnd(i, 73) * 0.3) + 3),
          y0 = -q.tall * (0.26 + rnd(i, 72) * 0.3);
        ctx.save();
        ctx.globalAlpha *= z < 0.15 ? z / 0.15 : 1 - clamp((z - 0.8) / 0.2);
        drop(ctx, x, lerp2(y0, 0, z * z), 0.75);
        ctx.restore();
      }
      // it shines on the head
      drop(ctx, q.wide * 0.8, -q.tall * 0.86, 0.8, 0.5);
      drop(ctx, -q.wide * 0.95, -q.tall * 0.8, 0.7, -0.6);
    },
    netted: (ctx, q) => {
      const w = q.wide + 12,
        h = q.tall * 0.98,
        s = Math.sin(q.t * 6) * 1.5,
        p = new Path2D();
      p.moveTo(-w, 0);
      p.bezierCurveTo(-w - 2, -h * 0.5, -w * 0.85 + s, -h * 1.02, s, -h * 1.04);
      p.bezierCurveTo(w * 0.85 + s, -h * 1.02, w + 2, -h * 0.5, w, 0);
      for (let i = 0; i < 4; i++) p.quadraticCurveTo(w - (i + 0.5) * (w / 2), 9, w - (i + 1) * (w / 2), 0);
      p.closePath();
      ctx.save();
      ctx.clip(p);
      const grid = new Path2D();
      for (let i = -6; i < 7; i++) {
        grid.moveTo(i * 25 - h / 2, 12);
        grid.lineTo(i * 25 + h / 2, -h - 8);
        grid.moveTo(i * 25 + h / 2, 12);
        grid.lineTo(i * 25 - h / 2, -h - 8);
      }
      ink(ctx, grid, null, 4, 'rgba(53,38,63,0.8)');
      ink(ctx, grid, null, 1.9, '#fff3d6');
      ctx.restore();
      ink(ctx, p, null, 5);
      ink(ctx, p, null, 2.4, '#fff3d6');
      for (let i = 0; i <= 4; i++) oval(ctx, -w + (i * w) / 2, 1, 4.6, undefined, '#8a85a8', 2.2);
    },
  };
  const lerp2 = (a, b, k) => a + (b - a) * k;
  Art.ZOMBIE_STATES = ['slowed', 'wet', 'netted'];
  Art.zombieStates = function (ctx, f, q) {
    for (const s of Art.ZOMBIE_STATES) if (f[s]) STATES[s](ctx, q);
  };
})();
