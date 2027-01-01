// The whole machine from Build.geometry: frame, hood, open cab, bed, the parts at their places, wheels, driver, gadgets, dirt.
// Two layers with the cargo between them: back (far wheels, far wall, driver, body, parts, near wheels) and front (the near wall of the bed,
// gadgets). The load is the heart of the game: a wheel or a track that would hide it goes behind the bed (see covers).
// Metres, y up, chassis coordinates (see spec/contracts.md). Used by render/render.js, the garage, the album.

const CarArt = (() => {
  const { LINE, W } = Ink;
  const STEEL = '#6c6382', WOOD = '#d9984f', WOOD_D = '#a86a38';

  const paintOf = (b) => PAINTS[b.paint] || (/^#/.test(b.paint || '') ? b.paint : PAINTS.red);
  const shapeKey = (b, g) => [b.length, b.clearance, b.wheelF, b.wheelR, b.bed, b.engineAt[0], +b.engineHigh, b.energyAt[0], +b.energyHigh, b.engine, b.energy, b.gadget, b.paint].join('');
  const low = (box) => ({ x: box.x - box.w / 2, y: box.y - box.h / 2, w: box.w, h: box.h });     // the sim's boxes have x, y in the middle
  // The low places at the front and the rear would hide behind the wheel: such a part is drawn lifted, so that it looks out of the hood or
  // over the wheel (it is also seen whole in the garage with pose.xray). Its weight stays where the sim has it.
  function seat(b, g, box, gear) {
    const o = low(box); if (box.high || box.at === 'mid' || gear === 'tracks') return o;
    const w = box.at === 'front' ? g.axleF : g.axleR, r = box.at === 'front' ? g.rF : g.rR, over = w.y + r + (r < 0.45 ? 0.1 : 0.03), need = over + o.h * 0.5 - (o.y + o.h);
    if (need > 0) o.y += Math.min(need, 0.34);
    if (box.at === 'front') o.y = Math.max(o.y, g.top + 0.42 - o.h);
    return o;
  }
  const bounds = (g) => [g.x0 - 0.14, g.belly - 0.06, g.x1 + 0.14, g.top + Math.max(0.9, g.bed.wall + 0.1)];

  // ---------- the still pictures ----------
  // the far wall of the bed
  function tray(c, g) {
    const { bed, top } = g, h = bed.wall + 0.05;
    Ink.box(c, bed.x0 - 0.04, top - 0.05, bed.x1, top + h, 0.03); Ink.ink(c, '#a5683f', W * 0.8);
    c.strokeStyle = '#7d4a2e'; c.lineWidth = 0.022; for (let y = top + 0.1; y < top + h - 0.04; y += 0.12) { c.beginPath(); c.moveTo(bed.x0, y); c.lineTo(bed.x1, y); c.stroke(); }
  }
  function backPicture(c, b, g, inFront) {
    const P = paintOf(b), { cab, top } = g;
    if (!inFront) tray(c, g);
    // cab inside, seat, roll bar
    Ink.poly(c, [[cab.x + 0.02, top], [cab.x + cab.w, top], [cab.x + cab.w - 0.04, top + cab.h + 0.02], [cab.x + 0.02, top + cab.h + 0.02]], 0.06); Ink.ink(c, Ink.dark(P, 0.6), W * 0.8);
    Ink.box(c, cab.x + 0.05, top + 0.1, cab.x + 0.2, top + cab.h + 0.2, 0.06); Ink.ink(c, '#a8643e', W * 0.9); Ink.box(c, cab.x + 0.08, top + cab.h - 0.02, cab.x + 0.15, top + cab.h + 0.15, 0.03); Ink.ink(c, '#cf8a55', 0);
  }

  function hoodPath(c, g) {
    const x0 = g.hood ? g.hood.x : g.cab.x + g.cab.w, x1 = g.x1, t = g.top, h = (g.hood ? g.hood.h : 0.3);
    Ink.poly(c, [[x0 - 0.03, t - 0.05], [x1 + 0.03, t - 0.05], [x1 + 0.04, t + h * 0.55], [x1 - 0.06, t + h * 0.9], [x0 - 0.03, t + h * 1.04]], [0.02, 0.06, 0.09, 0.12, 0.02]);
  }
  function tubPath(c, g) {
    const { x, w, h } = g.cab, t = g.top, x1 = x + w;
    c.beginPath(); c.moveTo(x - 0.01, t - 0.05); c.lineTo(x1, t - 0.05); c.lineTo(x1, t + h * 0.72); c.quadraticCurveTo(x1 - 0.02, t + h * 1.02, x1 - 0.13, t + h * 1.02);
    c.quadraticCurveTo(x1 - 0.2, t + h * 1.02, x1 - 0.24, t + h * 0.86); c.quadraticCurveTo(x1 - 0.3, t + h * 0.68, x + w * 0.44, t + h * 0.68); c.quadraticCurveTo(x + 0.2, t + h * 0.68, x + 0.17, t + h * 0.9);
    c.quadraticCurveTo(x + 0.15, t + h * 1.05, x + 0.06, t + h * 1.05); c.quadraticCurveTo(x - 0.01, t + h * 1.05, x - 0.01, t + h * 0.92); c.closePath();
  }

  function bodyPicture(c, b, g, wear, mud) {
    const P = paintOf(b), PL = Ink.light(P, 0.38), PD = Ink.dark(P, 0.26), { cab, top, belly, x0, x1 } = g;
    // the frame: a riveted steel boat
    const fr = g.chassis[0];
    Ink.shape(c, () => Ink.poly(c, fr, 0.05), STEEL, () => {
      c.fillStyle = '#8f86a5'; c.fillRect(x0, top - 0.075, x1 - x0, 0.1); c.fillStyle = '#4b4263'; c.fillRect(x0, belly - 0.02, x1 - x0, 0.09);
    });
    for (let x = x0 + 0.14, i = 0; x < x1 - 0.1; x += 0.24, i++) { Ink.circle(c, x, (top + belly) / 2 + 0.015, 0.02); c.fillStyle = '#c5bdd6'; c.fill(); }
    // hood
    Ink.shape(c, () => hoodPath(c, g), P, () => { hoodPath(c, g); c.fillStyle = PD; c.fillRect(x0, top - 0.1, x1 - x0 + 1, 0.12); c.save(); c.translate(-0.02, 0.055); hoodPath(c, g); Ink.stroke(c, PL, 0.05); c.restore(); });
    // the tub with a door and the post's sign
    Ink.shape(c, () => tubPath(c, g), P, () => { c.fillStyle = PD; c.fillRect(cab.x - 1, top - 0.1, 3, 0.13); c.save(); c.translate(0.02, -0.045); tubPath(c, g); Ink.stroke(c, PL, 0.04); c.restore(); });
    const dx = cab.x + cab.w * 0.46, dy = top + cab.h * 0.32;
    Ink.box(c, dx - 0.13, dy - 0.085, dx + 0.13, dy + 0.085, 0.02); Ink.ink(c, '#fff8e8', W * 0.55); c.beginPath(); c.moveTo(dx - 0.12, dy + 0.075); c.lineTo(dx, dy - 0.015); c.lineTo(dx + 0.12, dy + 0.075); Ink.stroke(c, P === PAINTS.white ? '#e8463a' : P, 0.028);
    // bumpers, tail lamp, windscreen
    c.beginPath(); c.moveTo(x1 + 0.03, belly + 0.13); c.lineTo(x1 + 0.03, top - 0.02); Ink.stroke(c, LINE, 0.12); c.beginPath(); c.moveTo(x1 + 0.03, belly + 0.13); c.lineTo(x1 + 0.03, top - 0.02); Ink.stroke(c, '#e6e2ee', 0.055);
    Ink.box(c, x0 - 0.035, top - 0.17, x0 + 0.035, top - 0.04, 0.02); Ink.ink(c, '#ff5a4e', W * 0.7);
    const wx = cab.x + cab.w - 0.09, wy = top + cab.h;
    Ink.poly(c, [[wx, wy], [wx - 0.15, wy + 0.36], [wx - 0.09, wy + 0.36], [wx + 0.05, wy]], 0.01); c.fillStyle = 'rgba(190,240,255,.6)'; c.fill();
    c.beginPath(); c.moveTo(wx + 0.03, wy); c.lineTo(wx - 0.12, wy + 0.37); Ink.stroke(c, LINE, 0.085); c.beginPath(); c.moveTo(wx + 0.03, wy); c.lineTo(wx - 0.12, wy + 0.37); Ink.stroke(c, '#eef2f8', 0.035);
    if (b.gadget === 'floats') { c.save(); c.translate(0, belly + 0.02); c.restore(); }
    dirty(c, b, g, wear, mud);
  }

  // the near wall of the bed, with the load behind it
  function wallPicture(c, b, g, wear, mud) {
    const { bed, top } = g;
    // one plank below and steel rails above it, so that the cargo is seen through the wall
    const posts = [bed.x0 + 0.03, bed.x1 - 0.05], len = bed.x1 - bed.x0, wall = bed.wall + 0.02; for (let i = 1, m = Math.round(len / 0.62); i < m; i++) posts.splice(i, 0, posts[0] + (bed.x1 - 0.05 - posts[0]) * i / m);
    const rail = (y) => { c.beginPath(); c.moveTo(bed.x0 - 0.02, y); c.lineTo(bed.x1 - 0.02, y); Ink.stroke(c, LINE, 0.085); c.beginPath(); c.moveTo(bed.x0 - 0.02, y); c.lineTo(bed.x1 - 0.02, y); Ink.stroke(c, '#d9d2e2', 0.035); };
    if (b.bed) for (const x of posts) { c.beginPath(); c.moveTo(x, top); c.lineTo(x, top + wall); Ink.stroke(c, LINE, 0.085); c.beginPath(); c.moveTo(x, top); c.lineTo(x, top + wall); Ink.stroke(c, '#a79dba', 0.035); }
    if (b.bed) rail(top + wall); if (b.bed > 1) rail(top + wall * 0.62);
    const h = Math.min(0.13, wall * 0.8);
    Ink.shape(c, () => Ink.box(c, bed.x0 - 0.07, top - 0.005, bed.x1 - 0.005, top + h, 0.02), WOOD, () => { c.fillStyle = '#f2bd78'; c.fillRect(bed.x0 - 0.1, top + h * 0.7, 9, h); c.fillStyle = WOOD_D; c.fillRect(bed.x0 - 0.1, top - 0.02, 9, h * 0.3); }, W * 0.8);
    for (const x of posts) { Ink.circle(c, x, top + h * 0.5, 0.018); c.fillStyle = '#5b3a2c'; c.fill(); }
    Ink.box(c, bed.x0 - 0.1, top - 0.04, bed.x0 - 0.01, top + wall + 0.03, 0.02); Ink.ink(c, WOOD, W * 0.8);
    dirty(c, b, g, wear, mud);
  }

  // dirt and scratches, only on what is painted already
  function dirty(c, b, g, wear, mud) {
    const P = paintOf(b), { top, belly, x0, x1 } = g;
    c.save(); c.globalCompositeOperation = 'source-atop';
    if (wear) {
      const r = Ink.rng(77);
      for (let i = 0; i < wear * 4; i++) { const x = x0 + r() * (x1 - x0), y = belly + r() * (top - belly + 0.36), a = r() * 3; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * 0.13, y + Math.sin(a) * 0.09); c.lineTo(x + Math.cos(a) * 0.2, y + Math.sin(a) * 0.05); Ink.stroke(c, i % 2 ? '#f0e8f4' : Ink.dark(P, 0.55), 0.02); }
      if (wear > 1) { c.save(); c.translate(x1 - 0.2, top + 0.16); c.rotate(0.5); Ink.box(c, -0.1, -0.034, 0.1, 0.034, 0.02); Ink.ink(c, '#ffdcae', W * 0.45); c.restore(); }
    }
    if (mud) {
      const r = Ink.rng(31); c.fillStyle = '#8a5f3e';
      for (let i = 0; i < 26 * mud; i++) { const x = x0 + r() * (x1 - x0), y = belly + r() * r() * (0.22 + mud * 0.2), s = 0.02 + r() * 0.05 * mud; Ink.oval(c, x, y, s * 1.4, s); c.fill(); }
      c.beginPath(); c.moveTo(x0 - 1, belly - 1); for (let i = 0; i <= 24; i++) c.lineTo(x0 + (x1 - x0) * i / 24, belly + mud * 0.035 + Ink.hash(i * 7) * 0.05 * mud); c.lineTo(x1 + 1, belly - 1); c.fill();
    }
    c.restore();
  }

  // ---------- the machine alive ----------
  // p: { wheels: [{x, y, a, w, clog}] in chassis coordinates (default: at rest), t, a (tilt, for the driver), gear,
  //      bowl (no air here: a glass bowl over the head, and for an engine that burns its bottle of air), xray (parts shown over the wheels), energy 0..1, heat 0..1, gas 0..1, speed m/s, mood, lean, up, cheer, mud 0..1, wear 0..1, night 0..1, dirt, ghost, driver:false, cap:false }
  // Does the rear wheel, or the belt of the tracks, stand so high before the bed that the load is not seen? (a mudguard at the low edge may stay)
  const covers = (g, gear) => { const up = g.axleR.y + g.rR - g.top; return gear === 'tracks' ? up > 0.09 : up > 0.17 || (g.rR > 0.45 && up > 0.1); };
  function wheelsOf(g, p) { return g.wheels.map((w, i) => { const q = p.wheels && p.wheels[i]; return q ? { x: q.x, y: q.y, r: q.r || w.r, a: q.a || 0, w: q.w || 0, clog: q.clog || 0 } : { x: w.x, y: w.y, r: w.r, a: (p.roll || 0) / w.r * -1, w: 0, clog: 0 }; }); }

  function back(ctx, b, g, p) {
    const gear = p.gear || b.gear, P = paintOf(b), ws = wheelsOf(g, p), over = covers(g, gear);
    const far = ws.map((w) => ({ ...w, x: w.x + 0.1, y: w.y + 0.05, r: w.r * 0.97, far: true }));
    if (gear === 'tracks') GearArt.tracks(ctx, far, { far: true, paint: P });
    else for (const w of far.slice(0, 2)) GearArt.wheel(ctx, gear, w, P);
    Sprites.put(ctx, Sprites.get('back|' + over + shapeKey(b, g), bounds(g), (c) => backPicture(c, b, g, over), 1, true));
    const air = p.bowl && PARTS.engine[b.engine].fuel; if (air) bottle(ctx, b, g, p);
    if (p.driver !== false) People.courier(ctx, { x: g.head.x, y: g.head.y - 0.02, r: g.head.r * 1.08 }, { mood: p.mood, t: p.t, wind: p.gale ? (p.speed || 0) - p.gale * 17 : Math.abs(p.speed || 0), lean: p.lean, up: p.up, cheer: p.cheer, wheel: [g.cab.x + g.cab.w - 0.2, g.top + g.cab.h * 0.98] });
    if (p.bowl) { const r = g.head.r * 1.95, x = g.head.x + 0.02, y = g.head.y + 0.03 + (p.up || 0) * 0.05; Ink.circle(ctx, x, y, r); ctx.fillStyle = 'rgba(205,235,255,.2)'; ctx.fill(); Ink.stroke(ctx, LINE, 0.06); Ink.circle(ctx, x, y, r); Ink.stroke(ctx, '#e4f4ff', 0.03); ctx.beginPath(); ctx.arc(x, y, r * 0.76, 2.0, 2.9); Ink.stroke(ctx, 'rgba(255,255,255,.9)', 0.045); }      // no air: a glass bowl over the head
    const sx = g.cab.x + g.cab.w - 0.17, sy = g.top + g.cab.h * 0.96; ctx.beginPath(); ctx.moveTo(sx - 0.07, sy + 0.11); ctx.lineTo(sx + 0.03, sy - 0.1); Ink.stroke(ctx, LINE, 0.075); Ink.stroke(ctx, '#7c6f8c', 0.028);
    body(ctx, b, g, p, ws, over);
  }

  // how scratched and how dirty, in steps: [wear, mud] 0..3
  const dirtOf = (p) => [p.wear, p.mud].map((v) => Math.max(0, Math.min(3, Math.ceil((v || 0) * 3 - 0.15))));

  function body(ctx, b, g, p, ws, over) {
    const [wear, mud] = dirtOf(p), gear = p.gear || b.gear, P = paintOf(b), t = p.t || 0, gas = p.gas || 0;
    // the legs of a high machine go behind the body
    for (let i = 0; i < 2; i++) {
      const w = ws[i], s = i ? 1 : -1, mx = (i ? g.axleR.x : g.axleF.x) + s * 0.05, my = g.belly + 0.16;
      if (w.y < g.belly + 0.12) {
        ctx.beginPath(); ctx.moveTo(mx + s * 0.42, g.belly + 0.1); ctx.lineTo(w.x, w.y); Ink.stroke(ctx, LINE, 0.115); ctx.beginPath(); ctx.moveTo(mx + s * 0.42, g.belly + 0.1); ctx.lineTo(w.x, w.y); Ink.stroke(ctx, '#a79dba', 0.055);
        GearArt.spring(ctx, mx, my, w.x, w.y);
      }
    }
    if (b.gadget === 'spring') PartsArt.gadget(ctx, 'spring', 0, g.belly + 0.02 - (p.springOut || 0) * 0.25);
    exhaust(ctx, b, g, p, false);
    Sprites.put(ctx, Sprites.get('body|' + shapeKey(b, g) + '|' + wear + mud, bounds(g), (c) => bodyPicture(c, b, g, wear, mud), 1, true));
    // the headlight is an eye: it looks where the driver looks
    const lx = g.x1 - 0.045, ly = g.top + 0.1; Ink.circle(ctx, lx, ly, 0.105); Ink.ink(ctx, '#fff3bd', W * 0.9); Ink.circle(ctx, lx + 0.03, ly + (p.up ? -0.03 : 0), 0.045); ctx.fillStyle = LINE; ctx.fill(); Ink.circle(ctx, lx + 0.045, ly + 0.018, 0.016); ctx.fillStyle = '#fff'; ctx.fill();
    ctx.beginPath(); const lid = p.mood === 'scared' ? 0.02 : (t % 4.3) < 0.12 ? 1.5 : p.mood === 'focus' ? 0.55 : 0.32; ctx.arc(lx, ly, 0.108, Math.PI / 2 - lid + 0.2, Math.PI / 2 + lid + 0.2); ctx.closePath(); Ink.ink(ctx, Ink.dark(P, 0.12), W * 0.6);
    // the energy, then the engine: it shakes
    const e = seat(b, g, g.engineBox, gear), n = seat(b, g, g.energyBox, gear), rush = b.engine === 'electric' ? 0.15 : b.engine === 'diesel' ? 1.3 : 1, amp = (0.004 + gas * 0.007) * rush * (p.still ? 0 : 1);
    if (b.energy === 'batHeavy' || b.energy === 'tankL') { ctx.beginPath(); ctx.moveTo(n.x + n.w * 0.15, n.y - 0.02); ctx.lineTo(n.x + n.w * 0.85, n.y - 0.02); Ink.stroke(ctx, LINE, 0.06); }
    cable(ctx, b, g, e, n);
    const parts = () => {
      PartsArt.energy(ctx, b.energy, n, p.energy === undefined ? 1 : p.energy);
      PartsArt.engine(ctx, b.engine, { ...e, x: e.x + Math.sin(t * 61) * amp, y: e.y + Math.sin(t * 47 + 1) * amp * 1.4 });
    };
    parts(); if (p.bowl && PARTS.engine[b.engine].fuel) hose(ctx, g, p, e);
    if (p.heat > 0.35) { ctx.globalAlpha = Math.min(0.75, (p.heat - 0.35) * 1.2) * (0.8 + Math.sin(t * 14) * 0.2); Ink.oval(ctx, e.x + e.w / 2, e.y + e.h / 2, e.w * 0.62, e.h * 0.7); ctx.fillStyle = '#ff5a22'; ctx.globalCompositeOperation = 'lighter'; ctx.fill(); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; }
    exhaust(ctx, b, g, p, true);
    near(ctx, gear, ws, p, P, over ? [0, 1] : [0]);
    if (over) Sprites.put(ctx, Sprites.get('tray|' + [b.length, b.clearance, b.wheelF, b.wheelR, b.bed, Math.round(g.bed.x0 * 100), Math.round(g.bed.x1 * 100)], bounds(g), (c) => tray(c, g), 1, true));      // the bed stands before the wheel
    if (p.xray) parts();
  }

  // the near wheels with their mudguards: 0 in front, 1 at the rear; tracks come with the rear one
  function near(ctx, gear, ws, p, P, which) {
    const o = { paint: P, mud: p.mud, dirt: p.dirt };
    if (gear === 'tracks') { if (which[which.length - 1]) GearArt.tracks(ctx, ws, o); }
    else for (const i of which) {
      const w = ws[i]; GearArt.wheel(ctx, gear, { ...w, mud: p.mud, dirt: p.dirt }, P);
      if (w.r > 0.45) continue;                      // a big wheel goes bare, it would hide the machine
      const r = w.r + 0.045, a0 = i ? 0.75 : 0.35, a1 = i ? 2.8 : 2.4; ctx.translate(w.x, w.y);
      Sprites.put(ctx, Sprites.get('guard|' + i + Math.round(r * 100) + P, [-r - 0.08, -0.1, r + 0.08, r + 0.08], (c) => { c.beginPath(); c.arc(0, 0, r, a0, a1); Ink.stroke(c, LINE, 0.115); c.beginPath(); c.arc(0, 0, r, a0, a1); Ink.stroke(c, Ink.dark(P, 0.1), 0.06); c.beginPath(); c.arc(0, 0, r + 0.01, 1.5, a1 - 0.12); Ink.stroke(c, Ink.light(P, 0.42), 0.02); }));
      ctx.translate(-w.x, -w.y);
    }
  }

  function front(ctx, b, g, p) {
    const [wear, mud] = dirtOf(p), gear = p.gear || b.gear;
    Sprites.put(ctx, Sprites.get('wall|' + shapeKey(b, g) + '|' + wear + mud, bounds(g), (c) => wallPicture(c, b, g, wear, mud), 1, true));
    if (!covers(g, gear)) near(ctx, gear, wheelsOf(g, p), p, paintOf(b), [1]);
    gadgets(ctx, b, g, p);
  }

  // On the Moon an engine that burns breathes from a bottle: it stands behind the cab, over the bed and behind the load, so that no wheel, belt or piece of cargo is hidden by it and it is seen on every machine.
  // Its hose goes over the tub to the engine, and every breath runs along it as a bulge. breathOf: how far the breaths have come, faster with the gas; render/effects.js lets the puffs out at the same beat.
  const breathOf = (p) => (p.still ? 0.35 : Ink.phase('breath', 0.8 + (p.gas || 0) * 1.1, p.t || 0));
  const LEAN = 0.13, standOf = (g) => [g.cab.x - 0.17, g.top + Math.max(0.36, Math.min(0.46, g.bed.wall + 0.02))];
  function bottle(ctx, b, g, p) {
    const [x, y] = standOf(g), q = breathOf(p) % 1; Ink.tube(ctx, [[g.cab.x + 0.08, y - 0.06], [x - 0.13, y + 0.01]], 0.05, '#a79dba', LINE, 0.03); Ink.tube(ctx, [[g.cab.x + 0.08, y + 0.36], [x - 0.02, y + 0.4]], 0.035, '#a79dba', LINE, 0.03);
    PartsArt.bottle(ctx, x, y, LEAN, p.energy === undefined ? 1 : p.energy, p.still ? 0 : Math.sin(q * 6.283));
  }
  function hose(ctx, g, p, e) {
    const [x, y] = standOf(g), cx = g.cab.x, ex = e.x + e.w / 2, top = e.y + e.h * 0.9, s = [x + 0.06, y + 0.05], low = g.top - 0.03;
    const way = e.y > g.top && ex < cx ? [s, [cx - 0.02, y - 0.06], [ex + 0.05, top + 0.1], [ex, top]]                                                // high in the middle or at the back: straight down to it
      : ex > cx + 0.3 ? [s, [cx + 0.02, g.top + 0.3], [cx + 0.03, low], [cx + 0.34, low - 0.02], [Math.max(cx + 0.5, e.x - 0.08), low + 0.03], [e.x + 0.02, e.y + e.h * 0.45]]      // in front: under the door
        : [s, [cx + 0.02, g.top + 0.3], [cx + 0.03, low], [(cx + ex) / 2, low - 0.03], [ex + e.w * 0.2, Math.max(low - 0.03, e.y + e.h * 0.6)], [ex + e.w * 0.12, e.y + e.h * 0.6]];
    Ink.curve(ctx, way); Ink.stroke(ctx, LINE, 0.115); Ink.curve(ctx, way); Ink.stroke(ctx, '#d8f1ff', 0.062); ctx.setLineDash([0.02, 0.05]); ctx.lineCap = 'butt'; ctx.strokeStyle = '#6fb6e0'; ctx.lineWidth = 0.062; ctx.stroke(); ctx.setLineDash([]);
    const q = breathOf(p) % 1 * (way.length - 1), i = Math.min(way.length - 2, Math.floor(q)), f = q - i, m = (j) => way[i][j] + (way[i + 1][j] - way[i][j]) * f; if (p.still) return;
    Ink.circle(ctx, m(0), m(1), 0.062); Ink.ink(ctx, '#ffffff', 0.03);
  }

  // a hose or a wire along the frame joins the energy to the engine
  function cable(ctx, b, g, e, n) {
    const a = n.x + n.w / 2, z = e.x + e.w / 2, y = g.belly + 0.1; if (Math.abs(a - z) < (n.w + e.w) / 2 + 0.05) return; const el = !/^tank/.test(b.energy);
    ctx.beginPath(); ctx.moveTo(a, n.y + 0.05); ctx.lineTo(a, y); ctx.lineTo(z, y); ctx.lineTo(z, e.y + 0.05); Ink.stroke(ctx, LINE, 0.06); Ink.stroke(ctx, el ? '#ffd23f' : '#e07a52', 0.026);
  }
  // where the smoke comes out, chassis coordinates (render/effects.js puffs there); null for the electric one
  function pipeEnd(b, g, gear) {
    const q = seat(b, g, g.engineBox, gear || b.gear), e = { x: q.x + q.w / 2, y: q.y + q.h / 2, w: q.w, h: q.h };
    if (b.engine === 'diesel') return { x: e.x - e.w * 0.3, y: Math.max(e.y + e.h / 2, g.top + 0.3) + 0.42, up: true };
    if (b.engine === 'petrol') return { x: g.x0 - 0.16, y: g.belly + 0.07 };
    if (b.engine === 'turbo') return { x: e.x - e.w * 0.55 - 0.26, y: e.y + 0.02 };
    return null;
  }
  function exhaust(ctx, b, g, p, over) {
    const q = pipeEnd(b, g, p.gear), z = seat(b, g, g.engineBox, p.gear || b.gear), e = { x: z.x + z.w / 2, y: z.y + z.h / 2, w: z.w, h: z.h }, t = p.t || 0; if (!q) return;
    if (b.engine === 'diesel') {
      if (over) return;
      Ink.tube(ctx, [[q.x, e.y], [q.x, q.y - 0.02]], 0.085, '#8f86a5'); Ink.tube(ctx, [[q.x, q.y - 0.32], [q.x, q.y - 0.12]], 0.12, '#6c6382');
      ctx.save(); ctx.translate(q.x - 0.06, q.y + 0.03); ctx.rotate((p.still ? 0.15 : 0.25 + (p.gas || 0) * 0.5 + Math.sin(t * 40) * 0.12)); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0.14, 0); Ink.stroke(ctx, LINE, 0.055); ctx.restore();
    } else if (b.engine === 'petrol') { if (!over) Ink.tube(ctx, [[g.x0 + 0.25, g.belly + 0.05], [g.x0, g.belly + 0.03], [q.x, q.y]], 0.06, '#c9c2d4'); }
    else if (over) {
      for (const k of [0, 1]) Ink.tube(ctx, [[e.x - e.w * 0.32, e.y + 0.04 - k * 0.09], [e.x - e.w * 0.5, e.y - 0.03 - k * 0.07], [q.x, q.y - k * 0.09]], 0.05, k ? '#d8dfe8' : '#f3f6fa');
      if ((p.gas || 0) > 0.6 && (p.speed || 0) > 5) { const l = 0.16 + Math.abs(Math.sin(t * 37)) * 0.16; Ink.poly(ctx, [[q.x, q.y + 0.05], [q.x, q.y - 0.12], [q.x - l, q.y - 0.04]], 0.03); Ink.ink(ctx, '#7ad7ff', W * 0.5, '#3f6fe0'); }
    }
  }
  function gadgets(ctx, b, g, p) {
    const t = p.t || 0;
    switch (b.gadget) {
      case 'winch': PartsArt.gadget(ctx, 'winch', g.x1 + 0.1, g.belly + 0.13); break;
      case 'wing': PartsArt.gadget(ctx, 'wing', g.x0 + 0.42, g.top + g.bed.wall + 0.08, 0); break;
      case 'booster': {
        const x = g.x0 + 0.02, y = g.top - 0.1;
        if (p.boost) { const l = 0.5 + Math.abs(Math.sin(t * 43)) * 0.35; Ink.poly(ctx, [[x - 0.34, y + 0.13], [x - 0.34, y - 0.13], [x - 0.34 - l, y]], 0.08); Ink.ink(ctx, '#ff8a2a', W * 0.8, '#d3331f'); Ink.poly(ctx, [[x - 0.34, y + 0.07], [x - 0.34, y - 0.07], [x - 0.34 - l * 0.55, y]], 0.04); Ink.ink(ctx, '#fff0a0', 0); }
        PartsArt.gadget(ctx, 'booster', x, y); break;
      }
      case 'floats': PartsArt.gadget(ctx, 'floats', (g.x0 + g.x1) / 2, g.belly + 0.0, 0, Math.min(2.6, (g.x1 - g.x0) * 0.62)); break;
      case 'magnet': PartsArt.gadget(ctx, 'magnet', (g.bed.x0 + g.bed.x1) / 2, g.top - 0.16); break;
    }
  }

  // the light of the headlamp at night, drawn over the road: seven cones, one in the other, so that its edge is soft (it is painted on a small canvas)
  function beam(ctx, g, k) {
    const x = g.x1 + 0.02, y = g.top + 0.1, gr = ctx.createLinearGradient(x, 0, x + 8, 0); gr.addColorStop(0, 'rgba(255,240,176,' + 0.065 * k + ')'); gr.addColorStop(1, 'rgba(255,232,160,0)');
    ctx.save(); ctx.fillStyle = gr; for (let i = 0; i < 7; i++) { const f = 1.05 - i * 0.14; ctx.beginPath(); ctx.moveTo(x, y + 0.06); ctx.lineTo(x + 8, y - 0.35 + 1.5 * f); ctx.lineTo(x + 8, y - 0.35 - 1.6 * f); ctx.lineTo(x, y - 0.06); ctx.closePath(); ctx.fill(); } ctx.restore();
  }

  // cargo kinds laid into the bed for a picture (garage, scouting): items for CargoArt.draw in chassis coordinates
  function load(g, kinds) {
    const out = [], tall = []; let x = g.bed.x1 - 0.03, y = g.top, row = 0;
    for (const kind of kinds) {
      const d = (typeof CARGO !== 'undefined' && CARGO[kind]) || { shape: ['box', 0.36, 0.36] }, [w, h] = CargoArt.size(d.shape);
      if (x - 2 * w < g.bed.x0 && tall.length) { row = Math.max(...tall); x = g.bed.x1 - 0.03; y += row; tall.length = 0; }
      out.push({ kind, x: x - w, y: y + h, a: 0, shape: d.shape, hp: 1 }); tall.push(2 * h); x -= 2 * w + 0.015;
    }
    return out;
  }

  // everything at once, chassis coordinates
  function draw(ctx, b, g, p) {
    back(ctx, b, g, p);
    if (p.cargo) for (const it of load(g, p.cargo)) CargoArt.draw(ctx, it, { t: p.t });
    front(ctx, b, g, p);
  }
  return { draw, back, front, beam, load, pipeEnd, paintOf, bounds };
})();
