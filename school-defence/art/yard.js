'use strict';

// School Defence — the schoolyard: Art.yard(ctx, w, h, o) of spec/contracts.md. The sky, the town and the fence along the
// top, the paved lanes with the pupils' chalk drawings, flowerbeds on the closed lanes, the gate and the street on the
// right, a hedge along the bottom. Drawn once into a cache by render/ (everything here stands still).
// o: { cell: { w, h }, x0, y0 the top left corner of lane 0 col 0, lanes: open ones, blocked: { 'lane,col': what } or
//      [[lane, col, what]], weather: { rain, night }, day }.  Art.lampSpots(o) → where the yard's lamps shine (CSS px).

(function () {
  const { TAU, INK, C, dk, lt, mix, ink, cel, line, oval, box, celBox, limb, star, rnd, num, inside } = Art.kit;
  const GROUND = ['#f8e2b8', '#f2d6a4'],
    GRASS = '#93c95f',
    GRASS2 = '#7db650',
    LANES_N = 5,
    COLS_N = 9;

  function tree(ctx, x, y, s, c, seed) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    limb(ctx, [0, 0, 0, -34], 9, '#a5714e', 3, 'butt');
    cel(ctx, 'M-26-30C-42-34-40-54-28-57C-30-74-10-82 0-74C12-84 32-74 28-58C42-54 40-34 26-30C14-22-14-22-26-30Z', c, 9);
    line(ctx, 'M-14-52C-10-58-4-58-1-54M8-62C12-66 17-65 19-61M4-40C8-44 13-43 15-40', 2.4, dk(c, 0.18));
    if (rnd(seed, 1) > 0.5) for (let i = 0; i < 4; i++) oval(ctx, -20 + i * 13, -45 - (i % 2) * 14, 3.4, undefined, C.red, 1.6);
    ctx.restore();
  }
  function house(ctx, x, y, w, h, wall, roof, seed, night) {
    const soft = (c) => mix(c, '#cfe6f2', 0.38);
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#9aa3c4';
    ctx.fillStyle = soft(wall);
    ctx.beginPath();
    ctx.rect(x, y - h, w, h);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = soft(roof);
    ctx.beginPath();
    ctx.moveTo(x - 6, y - h);
    ctx.lineTo(x + w * 0.5, y - h - w * 0.42);
    ctx.lineTo(x + w + 6, y - h);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    for (let i = 0; i < 2; i++) {
      ctx.fillStyle = night && rnd(seed, i) > 0.4 ? '#ffdf7a' : '#a9cfe6';
      ctx.beginPath();
      ctx.roundRect(x + w * (0.18 + i * 0.4), y - h * 0.82, w * 0.24, h * 0.36, 2);
      ctx.fill();
      ctx.stroke();
    }
  }
  const cloud = (ctx, x, y, s) => {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(x, y, 12 * s, 0, TAU);
    ctx.arc(x + 14 * s, y - 6 * s, 14 * s, 0, TAU);
    ctx.arc(x + 30 * s, y, 11 * s, 0, TAU);
    ctx.rect(x, y, 30 * s, 11 * s);
    ctx.fill();
  };

  function flower(ctx, x, y, c, s = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    line(ctx, 'M0 0L0-9', 2.4, '#4f9440');
    ctx.fillStyle = c;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU;
      ctx.moveTo(Math.cos(a) * 4 + 3.4, -12 + Math.sin(a) * 4);
      ctx.arc(Math.cos(a) * 4, -12 + Math.sin(a) * 4, 3.4, 0, TAU);
    }
    ctx.stroke();
    ctx.fill();
    oval(ctx, 0, -12, 2.8, undefined, '#fff0a8', 0);
    ctx.restore();
  }
  function bush(ctx, x, y, s, c) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    cel(ctx, 'M-26 0C-34-10-24-20-16-18C-12-30 8-30 12-19C22-23 32-10 26 0Z', c, 6, 2.8);
    line(ctx, 'M-10-12C-7-15-3-15-1-12M8-9C10-12 14-12 16-9', 2, dk(c, 0.2));
    ctx.restore();
  }

  // a closed lane: a flowerbed with a kerb, W × H in art units
  function flowerbed(ctx, W, H, seed) {
    celBox(ctx, 4, 5, W - 8, H - 10, 16, '#e9dcc6', 5, 3);
    box(ctx, 12, 12, W - 24, H - 25, 11, '#8a5f4a', 2.4);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(12, 12, W - 24, H - 25, 11);
    ctx.clip();
    ctx.fillStyle = '#6fae4b';
    ctx.fillRect(0, 18, W, H);
    ctx.fillStyle = '#5f9c40';
    for (let x = 14; x < W; x += 21) {
      ctx.beginPath();
      ctx.arc(x, H - 14, 12, Math.PI, 0);
      ctx.fill();
    }
    ctx.restore();
    const cs = ['#ff8fae', '#ffd24a', '#ffffff', '#ff7a5c', '#b394ef'];
    for (let i = 0, x = 44; x < W - 30; x += 33, i++) {
      if (i % 5 === 2) bush(ctx, x + 6, H - 20, 1.05, i % 2 ? '#6fbf57' : '#7cc85e');
      else {
        flower(ctx, x - 7, H - 33 + rnd(seed, i) * 5, cs[(i + seed) % 5], 1.3);
        flower(ctx, x + 9, H - 19 + rnd(seed, i + 40) * 4, cs[(i * 2 + seed + 1) % 5], 1.5);
      }
    }
  }

  // what blocks a cell, the origin in the middle of the cell's bottom edge; 100 × 82
  const BLOCK = {
    puddle: (ctx) => {
      ink(ctx, 'M-40-34C-46-54-14-62 4-58C28-66 50-50 42-36C50-20 22-10 0-14C-24-8-48-18-40-34Z', '#7fc6e6', 2.6, '#5c86a8');
      ink(ctx, 'M-28-42C-22-52 0-54 10-50C-2-48-18-46-28-38Z', '#d5f1fb', 0);
      oval(ctx, 16, -30, 10, 4, null, 1.8, 0, '#d5f1fb');
      oval(ctx, 16, -30, 4, 1.6, null, 1.6, 0, '#d5f1fb');
    },
    sandpit: (ctx) => {
      celBox(ctx, -45, -66, 90, 58, 7, C.wood, 6, 3);
      box(ctx, -36, -58, 72, 40, 4, '#ffe39c', 2.4);
      ink(ctx, 'M-28-24C-20-46-2-46 4-24Z', '#f6cf74', 2);
      ctx.fillStyle = '#e8bd62';
      for (let i = 0; i < 9; i++) {
        ctx.beginPath();
        ctx.arc(-30 + i * 7.5, -52 + rnd(i, 3) * 28, 1.4, 0, TAU);
        ctx.fill();
      }
      cel(ctx, 'M10-42L28-42L25-24L13-24Z', C.red, 3, 2.4);
      line(ctx, 'M10-42C11-54 27-54 28-42', 2.2);
      limb(ctx, [-20, -44, -10, -56], 4.5, C.blue, 2);
      ink(ctx, 'M-24-40L-16-46L-14-38C-18-32-25-34-24-40Z', C.blue, 2);
    },
    bench: (ctx) => {
      Art.kit.shadow(ctx, 42, 9, -3, -6);
      limb(ctx, [-30, -30, -32, -6], 6, '#6f7a99', 2.4);
      limb(ctx, [30, -30, 32, -6], 6, '#6f7a99', 2.4);
      celBox(ctx, -42, -56, 84, 9, 3, C.wood, 3);
      celBox(ctx, -42, -44, 84, 9, 3, C.wood, 3);
      celBox(ctx, -45, -31, 90, 11, 4, lt(C.wood, 0.2), 4);
      limb(ctx, [-34, -52, -34, -30], 5, '#6f7a99', 2);
      limb(ctx, [34, -52, 34, -30], 5, '#6f7a99', 2);
      box(ctx, 6, -38, 17, 6, 1, C.white, 1.8);
      ink(ctx, 'M-24-31C-26-42-10-42-12-31Z', C.red, 2.2);
      line(ctx, 'M-18-39L-17-43', 2);
    },
  };
  Art.block = function (ctx, what) {
    Art.kit.figure(ctx, false, () => (BLOCK[what] || BLOCK.bench)(ctx));
  };

  // the pupils' chalk drawings on the paving, in cells
  function chalkArt(ctx, cw, ch, open) {
    const col = ['rgba(255,255,255,0.8)', 'rgba(255,140,160,0.6)', 'rgba(90,170,220,0.6)', 'rgba(255,190,60,0.75)'];
    const at = (lane, x, fn) => {
      if (!open.has(lane)) return;
      ctx.save();
      ctx.translate(x * cw, (lane + 0.5) * ch);
      fn();
      ctx.restore();
    };
    at(2, 3.5, () => {
      for (let i = 0; i < 6; i++) {
        const two = i === 2 || i === 4;
        ctx.strokeStyle = col[0];
        ctx.lineWidth = 2.4;
        const x = -78 + i * 26;
        ctx.beginPath();
        if (two) {
          ctx.rect(x, -24, 25, 24);
          ctx.rect(x, 0, 25, 24);
        } else ctx.rect(x, -12, 25, 24);
        ctx.stroke();
      }
    });
    at(0, 5.6, () => {
      oval(ctx, 0, 0, 13, 11, null, 2.6, 0, col[3]);
      ctx.strokeStyle = col[3];
      ctx.lineWidth = 2.6;
      for (let a = 0; a < TAU; a += TAU / 9) {
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 18, Math.sin(a) * 15);
        ctx.lineTo(Math.cos(a) * 26, Math.sin(a) * 21);
        ctx.stroke();
      }
      line(ctx, 'M-5 2C-2 6 3 6 6 2M-5-3L-5-2M5-3L5-2', 2.2, col[3]);
    });
    at(4, 6.7, () => {
      line(ctx, 'M-26 14L-26-8L0-24L26-8L26 14ZM-7 14L-7-2L7-2L7 14', 2.6, col[1]);
      line(ctx, 'M38 14C36 0 40-6 46-8M46-8C40-18 54-22 54-12C62-14 60-2 52-4C50 2 42 0 46-8', 2.4, col[2]);
    });
    at(4, 1.6, () => {
      line(ctx, 'M-20-2C-20-14-4-14 0-4C4-14 20-14 20-2C20 8 6 14 0 20C-6 14-20 8-20-2Z', 2.8, col[1]);
    });
    at(1, 7.4, () => {
      line(ctx, 'M-24 8L0-14L24 8L6 8L0 14L-6 8Z', 2.6, col[2]);
    });
    at(3, 7.8, () => {
      star(ctx, 0, 0, 17, null, 0);
      ctx.strokeStyle = col[3];
      ctx.lineWidth = 2.6;
      Art.kit.starPath(ctx, 0, 0, 18);
      ctx.stroke();
    });
    at(0, 1.9, () => {
      line(ctx, 'M-18 0C-10-14 8-14 16 0C8 14-10 14-18 0ZM16 0L28-10L28 10ZM-8-3L-8-2', 2.6, col[2]);
    });
  }

  function pillar(ctx, x, y) {
    ctx.save();
    ctx.translate(x, y);
    Art.kit.shadow(ctx, 24, 8, -6, 0);
    celBox(ctx, -15, -70, 30, 70, 2, C.brick, 6);
    line(ctx, 'M-15-50L15-50M-15-32L15-32M-15-14L15-14M0-50L0-32M-7-70L-7-50M-7-32L-7-14', 1.8, dk(C.brick, 0.3));
    celBox(ctx, -20, -80, 40, 12, 3, C.cream, 4);
    celBox(ctx, -19, -8, 38, 9, 2, C.cream, 3);
    limb(ctx, [0, -80, 0, -86], 6, '#6f7a99', 2.4, 'butt');
    oval(ctx, 0, -95, 11, 11, '#fff3b8', 2.8);
    oval(ctx, 3, -98, 3.5, undefined, '#ffffff', 0);
    ctx.restore();
  }
  // a wing of the open gate, seen flat, from x to the right
  function wing(ctx, x, y, W) {
    ctx.save();
    ctx.translate(x, y);
    const g = '#3e9a94';
    for (let i = 0; i <= 6; i++) limb(ctx, [(i * W) / 6, -4, (i * W) / 6, -48 - Math.sin((i / 6) * Math.PI) * 12], 5, g, 2.4);
    limb(ctx, [0, -14, W, -14], 6, g, 2.6);
    limb(ctx, [0, -44, W, -44], 6, g, 2.6);
    star(ctx, W / 2, -29, 9, C.gold, 2.2);
    ctx.restore();
  }

  Art.lampSpots = (o) => {
    const x = o.x0 + o.cell.w * (COLS_N + 0.22),
      s = o.cell.w / 100;
    return [
      { x, y: o.y0 - 95 * s },
      { x, y: o.y0 + LANES_N * o.cell.h - 60 * s },
    ];
  };

  Art.yard = function (ctx, w, h, o) {
    const cw = o.cell.w,
      ch = o.cell.h,
      s = cw / 100,
      x0 = o.x0,
      y0 = o.y0,
      W = w / s,
      H = h / s,
      X = x0 / s,
      Y = y0 / s,
      LH = ch / s;
    const night = !!(o.weather && o.weather.night),
      rain = !!(o.weather && o.weather.rain),
      open = new Set(o.lanes || [0, 1, 2, 3, 4]);
    const bottom = Y + LANES_N * LH,
      right = X + COLS_N * 100;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.scale(s, s);
    // the sky and the town behind the fence
    const sky = ctx.createLinearGradient(0, 0, 0, Y);
    sky.addColorStop(0, rain ? '#8fa9c4' : '#79c8ef');
    sky.addColorStop(1, rain ? '#c9d6de' : '#dcf3f2');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, Y + 4);
    for (let i = 0; i * 260 < W; i++) cloud(ctx, 60 + i * 260 + rnd(i, 5) * 90, Math.max(12, Y * 0.3), rain ? 1.3 : 1);
    const walls = ['#ffd9a8', '#f7b8a6', '#c9e0b0', '#f4e3b8', '#c8c6ea'],
      roofs = ['#d9705a', '#8a78b8', '#c77f50', '#5f9fb0'];
    for (let i = 0, x = X - 60; x < W; i++) {
      const hw = 70 + rnd(i, 11) * 50;
      house(ctx, x, Y - 6, hw, 34 + rnd(i, 12) * 22, walls[i % 5], roofs[i % 4], i, night);
      x += hw + 24 + rnd(i, 13) * 60;
    }
    for (let i = 0, x = X + 10; x < right + 40; i++) {
      tree(ctx, x, Y - 4, 0.8 + rnd(i, 15) * 0.25, i % 3 ? '#7cc85e' : '#5fb06a', i);
      x += 118 + rnd(i, 14) * 110;
    }
    // the fence: a low wall with bars
    const fx = X - 90,
      fw = right + 15 - fx;
    ctx.fillStyle = '#3e9a94';
    for (let x = fx; x < fx + fw; x += 17) {
      ctx.beginPath();
      ctx.roundRect(x, Y - 45, 6, 36, 3);
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    box(ctx, fx, Y - 40, fw, 6, 2, '#4fb0a8', 2.4);
    celBox(ctx, fx, Y - 17, fw, 15, 2, C.cream, 4, 2.8);
    // the paving
    ctx.fillStyle = GROUND[0];
    ctx.fillRect(0, Y - 3, right + 12, bottom - Y + 3);
    for (let i = 0; i < LANES_N; i++)
      for (let c = -2; c < COLS_N; c++) {
        ctx.fillStyle = (i + c) % 2 ? GROUND[1] : GROUND[0];
        ctx.fillRect(X + c * 100, Y + i * LH, 100.5, LH + 0.5);
      }
    // the slabs' joints, a few cracks and tufts
    ctx.strokeStyle = 'rgba(196,146,96,0.28)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < LANES_N * 2; i++)
      for (let x = X - 200 + (i % 2) * 25; x < right; x += 50) {
        ctx.moveTo(x, Y + (i * LH) / 2 + 3);
        ctx.lineTo(x, Y + ((i + 1) * LH) / 2 - 3);
      }
    for (let i = 1; i < LANES_N * 2; i += 2) {
      ctx.moveTo(X - 200, Y + (i * LH) / 2);
      ctx.lineTo(right, Y + (i * LH) / 2);
    }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 1; i < LANES_N; i++) {
      ctx.moveTo(X + 4, Y + i * LH);
      ctx.lineTo(right, Y + i * LH);
    }
    ctx.setLineDash([26, 12]);
    ctx.stroke();
    ctx.setLineDash([]);
    for (let i = 0; i < 26; i++) {
      const x = X + 20 + rnd(i, 21) * (COLS_N * 100 - 40),
        y = Y + 14 + rnd(i, 22) * (LANES_N * LH - 20);
      if (i % 3) {
        ctx.save();
        ctx.translate(x, y);
        line(ctx, 'M-4 0C-5-4-6-6-8-7M0 0L0-8M4 0C5-4 6-6 8-7', 2.4, '#9bbd62');
        ctx.restore();
      } else {
        ctx.save();
        ctx.translate(x, y);
        line(ctx, 'M-12 2L-4-2L2 3L11-1', 1.8, 'rgba(170,118,78,0.5)');
        ctx.restore();
      }
    }
    ctx.save();
    ctx.translate(X, Y);
    chalkArt(ctx, 100, LH, open);
    ctx.restore();
    // the shadow of the fence and of the school
    ctx.fillStyle = 'rgba(120,70,110,0.13)';
    ctx.fillRect(X - 200, Y - 3, right - X + 200, 9);
    // the closed lanes
    for (let i = 0; i < LANES_N; i++)
      if (!open.has(i)) {
        ctx.save();
        ctx.translate(X + 14, Y + i * LH);
        flowerbed(ctx, COLS_N * 100 - 18, LH, i + 1);
        ctx.restore();
      }
    // the street: the pavement, the kerb, the road
    const px = right + 12;
    ctx.fillStyle = '#d9d3de';
    ctx.fillRect(px, Y - 6, W - px, H - Y + 6);
    ctx.strokeStyle = 'rgba(120,108,150,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let y = Y - 6; y < H; y += 41) {
      ctx.moveTo(px, y);
      ctx.lineTo(px + 58, y);
    }
    ctx.stroke();
    ctx.fillStyle = '#8f8aa6';
    ctx.fillRect(px + 66, Y - 6, W, H);
    ctx.fillStyle = '#efe9ee';
    ctx.fillRect(px + 58, Y - 6, 9, H);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(px + 58, Y - 6);
    ctx.lineTo(px + 58, H);
    ctx.moveTo(px + 67, Y - 6);
    ctx.lineTo(px + 67, H);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    const mid = Y + 2.5 * LH;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.roundRect(px + 78, mid + i * 26 - 8, 200, 15, 3);
      ctx.fill();
    }
    for (let y = Y + 8; y < H; y += 62)
      if (Math.abs(y - mid) > 88) {
        ctx.beginPath();
        ctx.roundRect(px + 152, y, 9, 34, 3);
        ctx.fill();
      }
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(px, Y - 4);
    ctx.lineTo(W, Y - 4);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(140,96,90,0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(px, Y);
    ctx.lineTo(px, bottom);
    ctx.stroke();
    // the gate's rail in the ground, the wings swung out, the hedge that closes the lanes not used yet
    wing(ctx, right + 32, Y - 2, 92);
    for (let i = 0; i < LANES_N; i++)
      if (!open.has(i)) {
        bush(ctx, right + 22, Y + (i + 1) * LH - 18, 1.15, '#5fb06a');
      }
    pillar(ctx, right + 22, Y + 4);
    // the bottom: a kerb, grass, bushes
    ctx.fillStyle = GRASS;
    ctx.fillRect(0, bottom + 6, right + 12, H - bottom);
    ctx.fillStyle = GRASS2;
    for (let x = 6; x < right; x += 34) {
      ctx.beginPath();
      ctx.ellipse(x, bottom + 34 + (x % 3) * 9, 15, 4, 0, 0, TAU);
      ctx.fill();
    }
    celBox(ctx, -10, bottom, right + 20, 10, 2, C.cream, 4, 2.6);
    for (let i = 0, x = X + 40; x < right - 30; i++) {
      if (i % 3 === 1) bush(ctx, x, bottom + 46, 1.1, '#6fbf57');
      else {
        flower(ctx, x, bottom + 40, ['#ff8fae', '#ffffff', '#ffd24a'][i % 3], 1.4);
        flower(ctx, x + 18, bottom + 47, ['#ffd24a', '#ff8fae', '#ffffff'][i % 3], 1.3);
      }
      x += 74 + rnd(i, 31) * 60;
    }
    pillar(ctx, right + 22, bottom + 10);
    wing(ctx, right + 34, bottom + 8, 92);
    // what lies on the cells
    const bl = Array.isArray(o.blocked)
      ? o.blocked.map((b) => [b[0], b[1], b[2]])
      : Object.keys(o.blocked || {}).map((k) => {
          const q = k.split(',');
          return [+q[0], +q[1], o.blocked[k]];
        });
    for (const b of bl) {
      ctx.save();
      ctx.translate(X + (b[1] + 0.5) * 100, Y + (b[0] + 1) * LH);
      Art.block(ctx, b[2]);
      ctx.restore();
    }
    if (rain) {
      ctx.fillStyle = 'rgba(84,112,160,0.2)';
      ctx.fillRect(0, Y - 60, W, H);
      ctx.strokeStyle = 'rgba(235,248,255,0.5)';
      ctx.lineWidth = 2.2;
      for (let i = 0; i < 34; i++) {
        const x = X + rnd(i, 51) * (right - X),
          y = Y + rnd(i, 52) * (bottom - Y),
          r = 7 + rnd(i, 53) * 12;
        ctx.beginPath();
        ctx.ellipse(x, y, r, r * 0.35, 0, 0.3, 2.6);
        ctx.stroke();
        ctx.fillStyle = 'rgba(180,215,240,0.3)';
        ctx.beginPath();
        ctx.ellipse(x, y, r * 1.8, r * 0.6, 0, 0, TAU);
        ctx.fill();
      }
    }
    if (night) {
      ctx.globalCompositeOperation = 'multiply';
      ctx.fillStyle = '#7c83cc';
      ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'source-over';
      for (let i = 0; i < 40; i++) {
        ctx.fillStyle = 'rgba(255,250,210,' + (0.4 + rnd(i, 63) * 0.5) + ')';
        ctx.beginPath();
        ctx.arc(rnd(i, 61) * W, rnd(i, 62) * Y * 0.45, 1.2 + rnd(i, 64), 0, TAU);
        ctx.fill();
      }
      for (const y of [Y - 91, bottom - 85]) {
        const g = ctx.createRadialGradient(right + 22, y, 4, right + 22, y, 90);
        g.addColorStop(0, 'rgba(255,238,160,0.75)');
        g.addColorStop(1, 'rgba(255,238,160,0)');
        ctx.fillStyle = g;
        ctx.fillRect(right - 80, y - 100, 200, 200);
        oval(ctx, right + 22, y, 11, 11, '#fff6c4', 2.8);
      }
    }
    ctx.restore();
  };
})();
