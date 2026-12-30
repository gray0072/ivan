// The running gears: plain, fast, sticky and studded wheels, the tracks with their moving belt, the springs of the suspension.
// Metres, y up. Used by art/car.js.

const GearArt = (() => {
  const { LINE } = Ink, TAU = Math.PI * 2, W = 0.042;
  const RUBBER = '#453b52', RUBBER_L = '#6a5d78', RUBBER_D = '#2f2639';

  // ---------- the turning part of each wheel, centre at 0,0 ----------
  const DRAW = {
    plain(c, r, paint) {
      const n = Math.max(9, Math.round(r * 26));
      for (let i = 0; i < n; i++) {                       // chunky blocks
        c.save(); c.rotate(i * TAU / n); Ink.box(c, r * 0.84, -TAU * r / n * 0.3, r * 0.985, TAU * r / n * 0.3, 0.02); Ink.ink(c, RUBBER, W * 0.8); c.restore();
      }
      Ink.circle(c, 0, 0, r * 0.9); Ink.ink(c, RUBBER, W);
      Ink.circle(c, 0, 0, r * 0.76); Ink.stroke(c, RUBBER_L, r * 0.05);
      Ink.circle(c, 0, 0, r * 0.57); Ink.ink(c, '#f4e6c6', W);
      Ink.circle(c, 0, 0, r * 0.43); Ink.stroke(c, '#d8bf95', r * 0.06);
      for (let i = 0; i < 5; i++) { const q = i * TAU / 5 + 0.3; Ink.circle(c, Math.cos(q) * r * 0.36, Math.sin(q) * r * 0.36, r * 0.075); c.fillStyle = '#8a6b52'; c.fill(); }
      Ink.circle(c, 0, 0, r * 0.2); Ink.ink(c, paint, W * 0.8);
      Ink.circle(c, -r * 0.05, r * 0.06, r * 0.06); c.fillStyle = Ink.light(paint, 0.6); c.fill();
    },
    fast(c, r, paint) {
      Ink.circle(c, 0, 0, r * 0.97); Ink.ink(c, RUBBER_D, W);
      Ink.circle(c, 0, 0, r * 0.86); Ink.stroke(c, '#ff5a4e', r * 0.045);
      Ink.circle(c, 0, 0, r * 0.74); Ink.ink(c, '#54485f', W * 0.8);
      for (let i = 0; i < 6; i++) {
        c.save(); c.rotate(i * TAU / 6);
        Ink.poly(c, [[r * 0.08, -r * 0.09], [r * 0.42, -r * 0.08], [r * 0.72, -r * 0.2], [r * 0.72, r * 0.2], [r * 0.42, r * 0.08], [r * 0.08, r * 0.09]], 0.01); Ink.ink(c, '#ffc93f', W * 0.5);
        c.restore();
      }
      Ink.circle(c, 0, 0, r * 0.73); Ink.stroke(c, '#ffe48c', r * 0.07);
      Ink.circle(c, 0, 0, r * 0.2); Ink.ink(c, '#fff1b8', W * 0.7);
      Ink.circle(c, 0, 0, r * 0.08); c.fillStyle = '#ff5a4e'; c.fill();
    },
    sticky(c, r, paint) {
      const n = Math.max(9, Math.round(r * 22)), jelly = '#c655dd';
      for (let i = 0; i < n; i++) {                        // suction cups
        c.save(); c.rotate(i * TAU / n);
        Ink.poly(c, [[r * 0.76, -r * 0.07], [r * 0.9, -r * 0.06], [r * 0.99, -TAU * r / n * 0.36], [r * 0.99, TAU * r / n * 0.36], [r * 0.9, r * 0.06], [r * 0.76, r * 0.07]], 0.015);
        Ink.ink(c, '#f59cf2', W * 0.7); c.restore();
      }
      Ink.circle(c, 0, 0, r * 0.82); Ink.ink(c, jelly, W);
      Ink.circle(c, 0, 0, r * 0.7); Ink.stroke(c, '#e08bf0', r * 0.09);
      const rnd = Ink.rng(5); for (let i = 0; i < 9; i++) { const q = rnd() * TAU, d = r * (0.52 + rnd() * 0.22); Ink.circle(c, Math.cos(q) * d, Math.sin(q) * d, r * (0.025 + rnd() * 0.035)); c.fillStyle = '#ffd9ff'; c.fill(); }
      Ink.circle(c, 0, 0, r * 0.45); Ink.ink(c, '#9fe04e', W);
      for (let i = 0; i < 3; i++) { const q = i * TAU / 3 + 0.5; Ink.circle(c, Math.cos(q) * r * 0.24, Math.sin(q) * r * 0.24, r * 0.09); Ink.ink(c, '#5da62c', W * 0.5); }
      Ink.circle(c, 0, 0, r * 0.09); c.fillStyle = '#f4ffd8'; c.fill();
    },
    studs(c, r, paint) {
      const n = Math.max(10, Math.round(r * 28));
      for (let i = 0; i < n; i++) {
        c.save(); c.rotate((i + 0.5) * TAU / n); const h = TAU * r / n * 0.3;
        Ink.poly(c, [[r * 0.82, -h], [r * 1.05, 0], [r * 0.82, h]]); Ink.ink(c, '#eaf4ff', W * 0.75); c.restore();
      }
      Ink.circle(c, 0, 0, r * 0.89); Ink.ink(c, '#40506e', W);
      Ink.circle(c, 0, 0, r * 0.75); Ink.stroke(c, '#6c84aa', r * 0.05);
      Ink.circle(c, 0, 0, r * 0.57); Ink.ink(c, '#bfe6fa', W);
      for (let i = 0; i < 6; i++) {                        // a snow flake
        c.save(); c.rotate(i * TAU / 6); c.beginPath(); c.moveTo(0, 0); c.lineTo(r * 0.44, 0); c.moveTo(r * 0.26, 0); c.lineTo(r * 0.37, r * 0.11); c.moveTo(r * 0.26, 0); c.lineTo(r * 0.37, -r * 0.11);
        Ink.stroke(c, '#4f8fc4', r * 0.055); c.restore();
      }
      Ink.circle(c, 0, 0, r * 0.12); Ink.ink(c, '#ffffff', W * 0.6);
    },
    road(c, r, paint) {                                     // a wheel inside the tracks
      Ink.circle(c, 0, 0, r * 0.95); Ink.ink(c, RUBBER, W);
      Ink.circle(c, 0, 0, r * 0.74); Ink.ink(c, '#f2b83c', W * 0.8);
      for (let i = 0; i < 6; i++) { const q = i * TAU / 6; Ink.circle(c, Math.cos(q) * r * 0.46, Math.sin(q) * r * 0.46, r * 0.115); Ink.ink(c, '#8c5b22', 0); }
      Ink.circle(c, 0, 0, r * 0.2); Ink.ink(c, '#fff0c0', W * 0.6);
    }
  };

  // the same wheel turning too fast for the eye: spokes become rings
  function blurred(c, gear, r, paint) {
    const s = document.createElement('canvas'), k = Sprites.ppm, d = Math.ceil(r * 2.3 * k); s.width = s.height = d;
    const q = s.getContext('2d'); q.setTransform(k, 0, 0, -k, d / 2, d / 2); DRAW[gear](q, r, paint);
    const n = 16, step = gear === 'fast' || gear === 'studs' ? TAU / 6 : TAU / 5;
    for (let i = 0; i < n; i++) { c.save(); c.rotate(i * step / n); c.globalAlpha = 1 / (i + 1); c.drawImage(s, -d / 2 / k, -d / 2 / k, d / k, d / k); c.restore(); }
    s.width = 0;
  }

  const B = (r) => { const b = r * 1.12 + W; return [-b, -b, b, b]; };
  const id = (r) => Math.round(r * 100);

  // one wheel in the present transform. o: { x, y, r, a, w (rad/s), clog 0..1, mud 0..1, far, dirt colour }
  function wheel(ctx, gear, o, paint) {
    const { x, y, r, a = 0 } = o, fast = Math.abs(o.w || 0) * r > 7 && gear !== 'road';
    const dirt = o.far ? 0 : Math.max(o.clog || 0, (o.mud || 0) * 0.55), q = dirt > 0.08 ? Math.min(3, Math.ceil(dirt * 3)) : 0, col = o.dirt || '#7a5136';
    const key = 'w|' + gear + id(r) + (gear === 'plain' ? paint : '') + (fast ? '|b' : '') + (o.far ? '|f' : q ? '|' + q + col : '');      // the dirt is a part of the picture: a second turned picture would cost as much as the wheel
    const s = Sprites.get(key, B(r), (c) => { if (fast) blurred(c, gear, r, paint); else DRAW[gear](c, r, paint); if (q) clogOn(c, r, q / 3, col); if (o.far) { c.globalCompositeOperation = 'source-atop'; c.fillStyle = Ink.alpha('#33204a', 0.42); c.fillRect(-2, -2, 4, 4); } });
    ctx.save(); ctx.translate(x, y); ctx.save(); ctx.rotate(a); Sprites.put(ctx, s); if (o.far) { ctx.restore(); ctx.restore(); return; }
    ctx.restore();
    Sprites.put(ctx, Sprites.get('gloss|' + id(r), B(r), (c) => {      // the light stands still while the wheel turns
      c.beginPath(); c.arc(0, 0, r * 0.8, 1.75, 2.9); Ink.stroke(c, 'rgba(255,250,235,0.4)', r * 0.1);
      c.beginPath(); c.arc(0, 0, r * 0.79, -1.7, 0.2); Ink.stroke(c, 'rgba(30,12,50,0.2)', r * 0.24);
    }));
    ctx.restore();
  }
  function clogOn(c, r, k, col) {
    const rnd = Ink.rng(11);
    for (let i = 0; i < 16; i++) {
      const q = i / 16 * TAU + rnd() * 0.3, d = r * (0.8 + rnd() * 0.16), s = r * (0.08 + 0.17 * k * rnd() + 0.06 * k);
      if (rnd() > k + 0.25) continue;
      Ink.oval(c, Math.cos(q) * d, Math.sin(q) * d, s * 1.3, s, q + Math.PI / 2); Ink.ink(c, rnd() > 0.5 ? col : Ink.light(col, 0.12), k > 0.6 ? W * 0.5 : 0, Ink.dark(col, 0.4));
    }
  }

  // ---------- tracks: one belt round all wheels, moved by the wheels' angle ----------
  // the outside of a set of circles, as evenly spaced points
  function belt(wheels, pad) {
    const p = [];
    for (const w of wheels) for (let i = 0; i < 20; i++) { const q = i / 20 * TAU; p.push([w.x + Math.cos(q) * (w.r + pad), w.y + Math.sin(q) * (w.r + pad)]); }
    p.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const half = (l) => { const h = []; for (const q of l) { while (h.length > 1) { const a = h[h.length - 2], b = h[h.length - 1]; if ((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]) > 0) break; h.pop(); } h.push(q); } h.pop(); return h; };
    return half(p).concat(half(p.reverse()));      // counter-clockwise
  }
  function tracks(ctx, wheels, o) {
    const pts = belt(wheels, -0.035), n = pts.length, far = o.far;
    Ink.poly(ctx, pts); ctx.fillStyle = far ? '#2c2238' : '#574b6b'; ctx.fill();
    if (!far && wheels.length > 1) { const a = wheels[1], b = wheels[0]; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); Ink.stroke(ctx, LINE, 0.2); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); Ink.stroke(ctx, o.paint || '#8f86a5', 0.13); }
    if (!far) for (const w of wheels) wheel(ctx, 'road', { ...w, r: Math.max(0.08, w.r - 0.075), mud: o.mud, dirt: o.dirt }, o.paint);
    Ink.poly(ctx, pts); Ink.stroke(ctx, LINE, 0.11);
    // the links
    let len = 0; for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; len += Math.hypot(b[0] - a[0], b[1] - a[1]); }
    const links = Math.max(8, Math.round(len / 0.17)), step = len / links, w0 = wheels[0];
    let next = (((-(w0.a || 0) * w0.r) % step) + step) % step; next = step - next;
    ctx.beginPath();
    for (let i = 0, at = 0; i < n; i++) {
      const a = pts[i], b = pts[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6, ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l;
      while (next <= at + l) {
        const k = next - at, x = a[0] + ux * k, y = a[1] + uy * k, h = step * 0.3, out = 0.075;      // outside is to the right of a counter-clockwise way
        ctx.moveTo(x - ux * h - uy * 0.03, y - uy * h + ux * 0.03); ctx.lineTo(x + ux * h - uy * 0.03, y + uy * h + ux * 0.03);
        ctx.lineTo(x + ux * h * 0.8 + uy * out, y + uy * h * 0.8 - ux * out); ctx.lineTo(x - ux * h * 0.8 + uy * out, y - uy * h * 0.8 - ux * out); ctx.closePath();
        next += step;
      }
      at += l;
    }
    ctx.fillStyle = far ? '#54475f' : (o.mud > 0.4 ? Ink.mix('#8d7f9c', o.dirt || '#7a5136', 0.55) : '#8d7f9c'); ctx.fill(); Ink.stroke(ctx, LINE, 0.022);
  }

  // ---------- the spring between the chassis (x0,y0) and the axle (x1,y1) ----------
  function spring(ctx, x0, y0, x1, y1, color = '#ffd35a', w = 0.13) {
    const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 0.01, ux = dx / l, uy = dy / l, n = l > 0.4 ? 4 : 3;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); Ink.stroke(ctx, LINE, 0.1); ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); Ink.stroke(ctx, '#b9aec4', 0.05);
    for (let pass = 0; pass < 2; pass++) {
      ctx.beginPath(); ctx.moveTo(x0 + ux * l * 0.12, y0 + uy * l * 0.12);
      for (let i = 0; i < n; i++) {
        const t0 = 0.12 + (i + 0.25) / n * 0.68, t1 = 0.12 + (i + 0.75) / n * 0.68;
        ctx.lineTo(x0 + ux * l * t0 - uy * w, y0 + uy * l * t0 + ux * w); ctx.lineTo(x0 + ux * l * t1 + uy * w, y0 + uy * l * t1 - ux * w);
      }
      ctx.lineTo(x0 + ux * l * 0.8, y0 + uy * l * 0.8);
      Ink.stroke(ctx, pass ? color : LINE, pass ? 0.036 : 0.078);
    }
  }

  return { wheel, tracks, spring, belt, RUBBER };
})();
