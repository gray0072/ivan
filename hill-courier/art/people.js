// The young courier at the wheel (cap, scarf, a face for every mood), the villagers and Grandpa Otto at the post office.
// Metres, y up. Used by art/car.js, art/things.js.

const People = (() => {
  const { LINE, W } = Ink;
  const SKIN = '#ffd2a6', SKIN_D = '#f2a97c', HAIR = '#a4512c', CAP = '#2f6fc9', SCARF = '#ffc42e';
  const MOODS = ['calm', 'happy', 'joy', 'scared', 'focus', 'ouch', 'sad'];

  // the head, centre 0,0, looks to the right; the face only, by mood
  function face(c, r, mood) {
    const eye = (x, y, k = 1, look = 0.35) => {
      Ink.oval(c, x, y, r * 0.17 * k, r * 0.23 * k); Ink.ink(c, '#ffffff', r * 0.07);
      Ink.oval(c, x + r * 0.07 * look / 0.35, y - r * 0.01, r * 0.09 * Math.min(1, k), r * 0.13 * Math.min(1, k)); c.fillStyle = LINE; c.fill();
      Ink.circle(c, x + r * 0.1 * look / 0.35, y + r * 0.05, r * 0.035); c.fillStyle = '#fff'; c.fill();
    };
    const line = (pts, w = 0.08) => { Ink.curve(c, pts.map((p) => [p[0] * r, p[1] * r])); Ink.stroke(c, LINE, r * w); };
    const mouth = (pts, fill = '#8e2f3f') => { Ink.blob(c, pts.map((p) => [p[0] * r, p[1] * r])); Ink.ink(c, fill, r * 0.07); };
    const ex = [0.2, 0.68], ey = 0.02;
    // cheeks and freckles
    Ink.oval(c, r * 0.12, -r * 0.34, r * 0.17, r * 0.1); c.fillStyle = 'rgba(244,110,90,.42)'; c.fill();
    for (const p of [[0.02, -0.2], [0.12, -0.24], [0.22, -0.2]]) { Ink.circle(c, p[0] * r, p[1] * r, r * 0.026); c.fillStyle = '#c9744a'; c.fill(); }
    // nose
    Ink.oval(c, r * 0.52, -r * 0.18, r * 0.12, r * 0.09); Ink.ink(c, SKIN_D, r * 0.05);
    if (mood === 'joy' || mood === 'happy') {
      if (mood === 'joy') for (const x of ex) line([[x - 0.15, ey - 0.02], [x, ey + 0.18], [x + 0.15, ey - 0.02]], 0.09); else for (const x of ex) eye(x * r, ey * r);
      mouth(mood === 'joy' ? [[0.16, -0.34], [0.78, -0.34], [0.66, -0.72], [0.3, -0.72]] : [[0.24, -0.38], [0.74, -0.38], [0.62, -0.58], [0.36, -0.58]]);
      Ink.oval(c, r * 0.48, -r * (mood === 'joy' ? 0.62 : 0.53), r * 0.12, r * 0.05); c.fillStyle = '#ff8f8a'; c.fill();
    } else if (mood === 'scared') {
      for (const x of ex) eye(x * r, (ey + 0.04) * r, 1.28, 0.2);
      mouth([[0.34, -0.36], [0.64, -0.36], [0.66, -0.74], [0.32, -0.74]]);
      line([[0.02, 0.4], [0.2, 0.46]], 0.07); line([[0.62, 0.46], [0.82, 0.4]], 0.07);
      Ink.poly(c, [[-0.24 * r, 0.12 * r], [-0.15 * r, -0.06 * r], [-0.33 * r, -0.06 * r]], r * 0.08); Ink.ink(c, '#8fd8f5', r * 0.04);
    } else if (mood === 'ouch') {
      line([[0.06, 0.14], [0.3, 0.02], [0.06, -0.1]], 0.09); line([[0.84, 0.14], [0.6, 0.02], [0.84, -0.1]], 0.09);
      mouth([[0.24, -0.4], [0.74, -0.4], [0.74, -0.6], [0.24, -0.6]], '#ffffff'); line([[0.3, -0.5], [0.7, -0.5]], 0.05);
    } else if (mood === 'sad') {
      for (const x of ex) eye(x * r, ey * r, 0.95, 0.1); line([[0.0, 0.26], [0.26, 0.36]]); line([[0.6, 0.36], [0.86, 0.26]]);
      line([[0.3, -0.6], [0.48, -0.46], [0.68, -0.6]], 0.09);
    } else if (mood === 'focus') {
      for (const x of ex) eye(x * r, ey * r, 0.92, 0.5); line([[0.04, 0.34], [0.34, 0.2]], 0.1); line([[0.58, 0.2], [0.86, 0.32]], 0.1);
      line([[0.36, -0.5], [0.64, -0.46]], 0.09); Ink.oval(c, r * 0.68, -r * 0.52, r * 0.07, r * 0.05); Ink.ink(c, '#ff8f8a', r * 0.04);
    } else {
      for (const x of ex) eye(x * r, ey * r); line([[0.28, -0.42], [0.46, -0.54], [0.7, -0.4]], 0.09);
    }
  }
  function head(c, r, mood) {
    // hair behind, ear
    for (const p of [[-0.95, 0.1, 0.3], [-0.9, -0.22, 0.27], [-0.7, -0.5, 0.25]]) { Ink.circle(c, p[0] * r, p[1] * r, p[2] * r); Ink.ink(c, HAIR, r * 0.12); }
    Ink.shape(c, () => Ink.oval(c, 0, -r * 0.06, r, r * 0.94), SKIN, () => { Ink.oval(c, -r * 0.35, -r * 0.45, r * 1.1, r * 0.8); c.fillStyle = 'rgba(240,150,105,.28)'; c.fill(); }, r * 0.12);
    Ink.oval(c, -r * 0.62, r * 0.1, r * 0.3, r * 0.34); Ink.ink(c, HAIR, 0);
    Ink.oval(c, -r * 0.52, -r * 0.16, r * 0.17, r * 0.22); Ink.ink(c, SKIN, r * 0.08);
    face(c, r, mood);
  }
  function cap(c, r) {
    Ink.shape(c, () => { c.beginPath(); c.moveTo(-r * 1.04, r * 0.26); c.bezierCurveTo(-r * 1.2, r * 1.35, r * 0.95, r * 1.45, r * 0.92, r * 0.32); c.quadraticCurveTo(0, r * 0.5, -r * 1.04, r * 0.26); c.closePath(); }, CAP, () => {
      Ink.oval(c, -r * 0.2, r * 1.02, r * 0.55, r * 0.16, 0.05); c.fillStyle = '#6ba6f0'; c.fill(); c.fillStyle = 'rgba(30,20,90,.28)'; Ink.oval(c, -r * 0.9, r * 0.4, r * 0.55, r * 0.7); c.fill();
    }, r * 0.12);
    Ink.poly(c, [[r * 0.36, r * 0.28], [r * 1.42, r * 0.2], [r * 1.5, r * 0.36], [r * 0.9, r * 0.56], [r * 0.36, r * 0.5]], r * 0.09); Ink.ink(c, '#214f9c', r * 0.11);
    Ink.box(c, r * 0.1, r * 0.55, r * 0.66, r * 0.93, r * 0.05); Ink.ink(c, '#ffd85a', r * 0.08); c.beginPath(); c.moveTo(r * 0.12, r * 0.9); c.lineTo(r * 0.38, r * 0.7); c.lineTo(r * 0.64, r * 0.9); Ink.stroke(c, LINE, r * 0.06);
  }

  // The courier. at: { x, y, r } the middle of the head. o: { mood, t, wind (m/s against the face, minus: from behind), lean -1..1, up 0..1 (body lifted in the air), wheel: [x, y], cheer }
  function courier(ctx, at, o = {}) {
    const r = at.r, t = o.t || 0, up = (o.up || 0) * r * 0.45, lean = o.lean || 0, mood = MOODS.includes(o.mood) ? o.mood : 'calm';
    const hx = at.x + lean * r * 0.28, hy = at.y + up, nx = at.x - r * 0.12 + lean * r * 0.14, ny = at.y - r * 0.92 + up * 0.7, by = at.y - r * 2.6;
    // body: a blue post jacket
    Ink.poly(ctx, [[at.x - r * 0.85, by], [at.x + r * 0.65, by], [nx + r * 0.62, ny - r * 0.05], [nx - r * 0.7, ny - r * 0.05]], r * 0.3); Ink.ink(ctx, '#3a78cf', r * 0.13);
    // scarf tails in the wind
    const wind = Math.max(0.12, Math.min(1, Math.abs(o.wind || 0) / 11)), from = o.wind < 0 ? -1 : 1, l = r * (1.1 + wind * 1.1);
    const flap = Ink.phase('scarf', 6 + wind * 9, t);
    for (let k = 0; k < 2; k++) {
      const p = [[nx - r * 0.4, ny + r * 0.12]];
      for (let i = 1; i < 5; i++) { const s = i / 4, f = Math.sin(flap - i * 1.25 + k * 0.9) * r * 0.24 * s * (0.5 + wind); p.push([p[0][0] - from * l * s * (0.32 + wind * 0.68) - k * r * 0.1, p[0][1] - l * s * (1 - wind) * 0.85 + f - k * r * 0.26 * s]); }
      Ink.tube(ctx, p, r * 0.34, k ? '#ffd968' : SCARF, LINE, r * 0.13);
    }
    // arms: to the steering wheel, or up
    const hand = o.wheel || [at.x + r * 1.7, at.y - r * 1.35], s0 = [nx + r * 0.05, ny - r * 0.5];
    const h1 = o.cheer ? [at.x + r * 1.15, at.y + r * (1.5 + Math.sin(t * 14) * 0.2) + up] : hand;
    Ink.tube(ctx, [s0, [(s0[0] + h1[0]) / 2 + (o.cheer ? r * 0.5 : 0), (s0[1] + h1[1]) / 2 - (o.cheer ? 0 : r * 0.42)], h1], r * 0.42, '#5b95e6', LINE, r * 0.13);
    Ink.circle(ctx, h1[0], h1[1], r * 0.28); Ink.ink(ctx, SKIN, r * 0.1);
    // scarf round the neck
    Ink.box(ctx, nx - r * 0.62, ny - r * 0.12, nx + r * 0.66, ny + r * 0.32, r * 0.2); Ink.ink(ctx, SCARF, r * 0.12);
    // head, then the cap (it lifts off when frightened)
    const key = Math.round(r * 100), turn = lean * -0.12 + (mood === 'joy' ? 0.1 : 0);
    ctx.save(); ctx.translate(hx, hy); if (turn) ctx.rotate(turn);
    Sprites.put(ctx, Sprites.get('head|' + mood + key, [-r * 1.4, -r * 1.15, r * 1.25, r * 1.15], (c) => head(c, r, mood), 1.25));
    if (mood === 'scared') { ctx.translate(-r * 0.05, r * 0.22 + Math.sin(t * 20) * r * 0.03); ctx.rotate(0.1); }
    Sprites.put(ctx, Sprites.get('cap|' + key, [-r * 1.3, 0, r * 1.7, r * 1.4], (c) => cap(c, r), 1.25));
    ctx.restore();
  }

  // ---------- people beside the road, feet at 0,0, about h high ----------
  // look: { h, coat, skin, hair, hat, beard, dress }
  function person(c, k) {
    const h = k.h || 1.5, r = h * 0.17, y = h - r * 1.25, skin = k.skin || SKIN;
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * h * 0.06, h * 0.3); c.lineTo(s * h * 0.07, 0.04); Ink.stroke(c, LINE, h * 0.11); c.beginPath(); c.moveTo(s * h * 0.06, h * 0.3); c.lineTo(s * h * 0.07, 0.05); Ink.stroke(c, k.legs || '#5a4a6a', h * 0.055); Ink.oval(c, s * h * 0.07 + h * 0.02, 0.035, h * 0.06, h * 0.03); Ink.ink(c, '#3a2c40', W * 0.5); }
    Ink.shape(c, () => Ink.poly(c, [[-h * (k.dress ? 0.2 : 0.14), h * 0.2], [h * (k.dress ? 0.2 : 0.14), h * 0.2], [h * 0.12, h * 0.66], [-h * 0.12, h * 0.66]], h * 0.05), k.coat, () => { c.fillStyle = 'rgba(50,10,80,.16)'; c.fillRect(-h, 0, h * 0.95, h); if (k.apron) { Ink.box(c, -h * 0.05, h * 0.2, h * 0.16, h * 0.5, 0.03); c.fillStyle = k.apron === true ? '#fff4e0' : k.apron; c.fill(); } }, W * 0.9);
    if (k.long) { Ink.blob(c, [[-r * 1.3, y - r * 1.55], [-r * 1.2, y + r * 0.3], [0, y + r * 0.9], [r * 0.6, y + r * 0.3], [-r * 0.1, y - r * 0.9], [-r * 0.45, y - r * 1.6]]); Ink.ink(c, k.long, W * 0.8); }
    Ink.shape(c, () => Ink.circle(c, 0, y, r), skin, () => { Ink.circle(c, -r * 0.4, y - r * 0.4, r); c.fillStyle = 'rgba(240,150,105,.25)'; c.fill(); }, W * 0.9);
    for (const x of [0.12, 0.6]) { Ink.circle(c, x * r, y + r * 0.08, r * 0.12); c.fillStyle = LINE; c.fill(); }
    Ink.oval(c, r * 0.1, y - r * 0.32, r * 0.18, r * 0.1); c.fillStyle = 'rgba(244,110,90,.4)'; c.fill();
    if (k.beard) { Ink.blob(c, [[-r * 0.7, y - r * 0.1], [r * 0.2, y - r * 0.18], [r * 0.95, y - r * 0.15], [r * 0.7, y - r * 1.1], [r * 0.1, y - r * 1.35], [-r * 0.5, y - r * 0.9]]); Ink.ink(c, k.beard, W * 0.7); Ink.oval(c, r * 0.45, y - r * 0.18, r * 0.4, r * 0.12); Ink.ink(c, Ink.light(k.beard, 0.5), 0); }
    else { Ink.curve(c, [[r * 0.08, y - r * 0.38], [r * 0.4, y - r * 0.62], [r * 0.72, y - r * 0.36]]); Ink.stroke(c, LINE, r * 0.1); }
    if (k.hat === 'cap') { c.save(); c.translate(0, y + r * 0.02); cap(c, r); c.restore(); }
    else if (k.hat === 'straw') { Ink.oval(c, 0, y + r * 0.5, r * 1.7, r * 0.26); Ink.ink(c, '#f3cf72', W * 0.8); Ink.box(c, -r * 0.8, y + r * 0.5, r * 0.8, y + r * 1.25, r * 0.3); Ink.ink(c, '#f7dc8c', W * 0.8); c.fillStyle = '#e8463a'; c.fillRect(-r * 0.78, y + r * 0.55, r * 1.56, r * 0.2); }
    else if (k.hat === 'rain') { Ink.blob(c, [[-r * 1.7, y + r * 0.2], [-r * 0.9, y + r * 0.62], [r * 0.9, y + r * 0.62], [r * 1.35, y + r * 0.34], [r * 0.8, y + r * 0.4], [-r * 0.9, y + r * 0.3]]); Ink.ink(c, '#e0a81c', W * 0.8); Ink.blob(c, [[-r * 0.95, y + r * 0.45], [-r * 0.8, y + r * 1.35], [r * 0.7, y + r * 1.35], [r * 0.95, y + r * 0.45]]); Ink.ink(c, '#f7cd48', W * 0.8); }
    else { Ink.blob(c, [[-r * 1.15, y - r * (k.dress ? 0.7 : 0)], [-r * 0.9, y + r * 1.0], [r * 0.2, y + r * 1.3], [r * 1.05, y + r * 0.6], [r * 0.3, y + r * 0.55], [-r * 0.5, y + r * 0.2]]); Ink.ink(c, k.hair || HAIR, W * 0.8); if (k.bun) { Ink.circle(c, -r * 0.7, y + r * 1.25, r * 0.42); Ink.ink(c, k.hair, W * 0.8); } }
    if (k.glass) {      // the glass bowl of those who live on the Moon
      const R = r * 1.5, v = y + r * 0.08; Ink.circle(c, 0, v, R); c.fillStyle = 'rgba(205,235,255,.22)'; c.fill(); Ink.stroke(c, LINE, W * 1.3); Ink.circle(c, 0, v, R); Ink.stroke(c, '#e4f4ff', W * 0.6);
      c.beginPath(); c.arc(0, v, R * 0.76, 1.9, 2.8); Ink.stroke(c, 'rgba(255,255,255,.85)', W); Ink.box(c, -r * 0.8, y - r * 1.5, r * 0.8, y - r * 1.15, r * 0.12); Ink.ink(c, '#c9c6da', W * 0.7);
    }
  }
  const FOLK = {
    otto: { h: 1.62, coat: '#35579c', hat: 'cap', beard: '#eeeaf2', legs: '#3c3c5c' },
    granny: { h: 1.35, coat: '#b45fae', dress: true, hair: '#e6e0ea', bun: true, apron: true },
    farmer: { h: 1.6, coat: '#4f9a58', hat: 'straw', legs: '#3f6fae' },
    girl: { h: 1.15, coat: '#f2a23a', dress: true, hair: '#7c3f2a' },
    baker: { h: 1.55, coat: '#f4eee2', hair: '#3f3046', apron: true, beard: '#4c3a50' },
    boy: { h: 1.1, coat: '#e8523f', hair: '#e0a040', legs: '#3f6fae' },
    smith: { h: 1.6, coat: '#8f4a3c', hair: '#3a2a3c', apron: '#5c4a52', beard: '#5a3a34', legs: '#4c4058' },
    selma: { h: 1.45, coat: '#f2c02e', hat: 'rain', long: '#e6e3f0', legs: '#3f6fae' },      // the keeper of the lighthouse
    astro: { h: 1.5, coat: '#f1f0fa', hair: '#7c3f2a', legs: '#e4e2f2', glass: true }, astroS: { h: 1.1, coat: '#ffd9a0', hair: '#e0a040', legs: '#ffe6c0', glass: true }
  };
  // a villager; arms wave when `wave`
  function folk(ctx, kind, x, y, t = 0, wave = true, k = 1) {
    const f = FOLK[kind] || FOLK.farmer, h = f.h, s = Sprites.get('folk|' + kind, [-h * 0.36, -0.06, h * 0.36, h * 1.12], (c) => person(c, f));
    const hop = wave ? Math.abs(Math.sin(t * 5 + x)) * 0.1 : 0;
    ctx.save(); ctx.translate(x, y + hop); ctx.scale(k, k);
    for (const d of [-1, 1]) {
      const q = wave ? 1.0 + Math.sin(t * 9 + d + x) * 0.35 : -1.1, ex = d * (h * 0.12 + Math.cos(q) * h * 0.2), ey = h * 0.58 + Math.sin(q) * h * 0.24;
      ctx.beginPath(); ctx.moveTo(d * h * 0.09, h * 0.58); ctx.lineTo(ex, ey); Ink.stroke(ctx, LINE, h * 0.1); ctx.beginPath(); ctx.moveTo(d * h * 0.09, h * 0.58); ctx.lineTo(ex, ey); Ink.stroke(ctx, f.coat, h * 0.055);
      Ink.circle(ctx, ex, ey, h * 0.042); Ink.ink(ctx, SKIN, W * 0.6);
    }
    Sprites.put(ctx, s); ctx.restore();
  }

  return { courier, folk, MOODS, FOLK };
})();
