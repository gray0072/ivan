// SkyDrop, the rival drone: white, proud, a screen for a face. Flies, boasts in pictures, loses its parcel, sulks under its own little cloud.
// Metres, y up, the middle of the body at 0,0; about 1.2 m wide. The broken SkyDrop one carries home is a cargo kind (art/cargo.js). Used by render/dangers.js and the screens.

const SkyDropArt = (() => {
  const { LINE } = Ink, TAU = Math.PI * 2, ICE = '#7be8ff', RED = '#ff6a3c';
  const MOODS = ['proud', 'boast', 'panic', 'sulk', 'joy'];

  function body(c) {
    for (const s of [-1, 1]) { Ink.tube(c, [[s * 0.26, 0.02], [s * 0.42, 0.14], [s * 0.58, 0.2]], 0.07, '#aeb9d2', LINE, 0.04); Ink.box(c, s * 0.58 - 0.05, 0.16, s * 0.58 + 0.05, 0.31, 0.02); Ink.ink(c, RED, 0.04); }
    Ink.shape(c, () => Ink.box(c, -0.36, -0.22, 0.36, 0.26, 0.15), '#f8faff', () => { c.fillStyle = RED; c.fillRect(-1, 0.14, 2, 0.055); c.fillStyle = 'rgba(70,50,140,.2)'; c.fillRect(-1, -0.3, 2, 0.16); c.fillStyle = '#ffffff'; c.fillRect(-0.24, 0.205, 0.3, 0.022); }, 0.05);
    Ink.box(c, -0.27, -0.14, 0.31, 0.11, 0.07); Ink.ink(c, '#22304f', 0.035);
    // a small golden cup painted on the side: it gave it to itself
    Ink.star(c, -0.31, 0.02, 0.035); c.fillStyle = '#ffd23f'; c.fill();
  }
  function face(c, mood) {
    const line = (p, w = 0.035, col = ICE) => { c.beginPath(); p.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](q[0], q[1])); Ink.stroke(c, col, w); };
    const ex = [-0.1, 0.16];
    if (mood === 'panic') { for (const x of ex) { Ink.circle(c, x, 0.02, 0.055); Ink.stroke(c, ICE, 0.028); Ink.circle(c, x, 0.02, 0.016); c.fillStyle = ICE; c.fill(); } line([[-0.04, -0.09], [0, -0.06], [0.04, -0.09], [0.08, -0.06], [0.12, -0.09]], 0.024); return; }
    if (mood === 'sulk') { for (const x of ex) line([[x - 0.045, 0.0], [x + 0.045, 0.0]], 0.035, '#8fb0d8'); c.beginPath(); c.arc(0.03, -0.12, 0.055, 0.5, Math.PI - 0.5); Ink.stroke(c, '#8fb0d8', 0.026); return; }
    if (mood === 'joy') { for (const x of ex) line([[x - 0.05, 0.0], [x, 0.055], [x + 0.05, 0.0]]); c.beginPath(); c.arc(0.03, -0.03, 0.075, Math.PI + 0.1, TAU - 0.1); c.closePath(); c.fillStyle = ICE; c.fill(); return; }
    for (const x of ex) { Ink.box(c, x - 0.045, -0.035, x + 0.045, 0.05, 0.02); c.fillStyle = ICE; c.fill(); }                        // half shut from above: it looks down on you
    c.fillStyle = '#22304f'; Ink.poly(c, [[ex[0] - 0.08, 0.09], [ex[0] + 0.07, 0.09], [ex[0] + 0.07, 0.03], [ex[0] - 0.08, 0.005]]); c.fill(); Ink.poly(c, [[ex[1] - 0.07, 0.09], [ex[1] + 0.08, 0.09], [ex[1] + 0.08, 0.005], [ex[1] - 0.07, 0.03]]); c.fill();
    line(mood === 'boast' ? [[-0.05, -0.075], [0.02, -0.1], [0.13, -0.055]] : [[-0.02, -0.085], [0.06, -0.09], [0.12, -0.065]], 0.028);
  }
  // what it says is a picture: 'cup' (I win), 'snail' (that is you), 'clock' (hurry), 'heart', 'rain'
  const SAY = {
    cup(c) { Ink.poly(c, [[-0.13, 0.17], [0.13, 0.17], [0.09, -0.02], [-0.09, -0.02]], 0.04); Ink.ink(c, '#ffd23f', 0.03); for (const s of [-1, 1]) { c.beginPath(); c.arc(s * 0.13, 0.09, 0.05, 0, TAU); Ink.stroke(c, LINE, 0.025); } Ink.box(c, -0.025, -0.1, 0.025, -0.01, 0); Ink.ink(c, '#ffd23f', 0.025); Ink.box(c, -0.09, -0.16, 0.09, -0.09, 0.01); Ink.ink(c, '#e8463a', 0.025); },
    snail(c) { Ink.blob(c, [[-0.24, -0.13], [-0.24, 0.05], [-0.14, 0.05], [-0.08, -0.08], [0.2, -0.13]]); Ink.ink(c, '#e6c48a', 0.025); Ink.circle(c, 0.04, 0.02, 0.12); Ink.ink(c, '#e8463a', 0.03); Ink.circle(c, 0.04, 0.02, 0.055); Ink.stroke(c, LINE, 0.022); c.beginPath(); c.moveTo(-0.2, 0.05); c.lineTo(-0.22, 0.15); Ink.stroke(c, LINE, 0.022); },
    clock(c) { Ink.circle(c, 0, 0, 0.16); Ink.ink(c, '#ffffff', 0.035); c.beginPath(); c.moveTo(0, 0.1); c.lineTo(0, 0); c.lineTo(0.07, -0.04); Ink.stroke(c, '#e8463a', 0.035); },
    heart(c) { Ink.blob(c, [[0, -0.17], [-0.24, 0.05], [-0.12, 0.2], [0, 0.08], [0.12, 0.2], [0.24, 0.05]]); Ink.ink(c, '#ff5a78', 0.03); }
  };
  function say(ctx, what, x, y, k) {
    ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
    Sprites.put(ctx, Sprites.get('say|' + what, [-0.42, -0.45, 0.42, 0.35], (c) => { Ink.poly(c, [[-0.18, -0.2], [0.04, -0.2], [-0.24, -0.41]], 0.02); Ink.ink(c, '#ffffff', 0.045); Ink.box(c, -0.36, -0.26, 0.36, 0.3, 0.13); Ink.ink(c, '#ffffff', 0.045); Ink.poly(c, [[-0.15, -0.19], [0.0, -0.19], [-0.19, -0.33]], 0); c.fillStyle = '#ffffff'; c.fill(); c.translate(0, 0.02); SAY[what](c); }, 1.2));
    ctx.restore();
  }
  function parcel(c) { Ink.shape(c, () => Ink.box(c, -0.19, -0.17, 0.19, 0.17, 0.025), '#e2a45c', () => { c.fillStyle = '#efc083'; c.fillRect(-0.3, 0.09, 0.6, 0.05); c.fillStyle = RED; c.fillRect(-0.035, -0.3, 0.07, 0.6); }, 0.045); }
  const box = (ctx, x, y, a = 0) => { ctx.save(); ctx.translate(x, y); ctx.rotate(a); Sprites.put(ctx, Sprites.get('dropbox', [-0.23, -0.21, 0.23, 0.21], parcel)); ctx.restore(); };

  // st: { mood, tilt (rad, minus: nose down to the right), parcel, say: a picture, k: 0..1 size of the balloon, ground: it lies on the road }
  function draw(ctx, x, y, t, st = {}) {
    const mood = st.mood || 'proud', down = !!st.ground, shake = mood === 'panic' ? Math.sin(t * 37) * 0.02 : 0;
    ctx.save(); ctx.translate(x + shake, y); ctx.rotate(st.tilt || (down ? 0.2 : 0)); ctx.scale(1.15, 1.15);
    if (st.parcel) { for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 0.13, -0.2); ctx.lineTo(s * 0.16, -0.33); Ink.stroke(ctx, LINE, 0.045); } box(ctx, 0, -0.45); }
    else if (!down) for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 0.13, -0.2); ctx.lineTo(s * 0.2, -0.33); ctx.lineTo(s * 0.12, -0.38); Ink.stroke(ctx, LINE, 0.04); }
    Sprites.put(ctx, Sprites.get('skydrop', [-0.68, -0.28, 0.68, 0.36], body, 1.15));
    Sprites.put(ctx, Sprites.get('skyface|' + mood, [-0.27, -0.16, 0.31, 0.12], (c) => face(c, mood), 1.4));
    for (const s of [-1, 1]) {                                          // the propellers: a pale disc and a blade that flickers
      const w = down ? 0.3 * Math.abs(Math.cos(t * 1.3 + s)) + 0.04 : 0.33, bend = down && s > 0 ? -0.5 : 0; ctx.save(); ctx.translate(s * 0.58, 0.34); ctx.rotate(bend);
      if (!down) { Ink.oval(ctx, 0, 0, w, 0.045); ctx.fillStyle = 'rgba(214,228,250,.75)'; ctx.fill(); } Ink.oval(ctx, 0, 0, down ? w : w * Math.abs(Math.sin(t * 41 + s)), 0.03); Ink.ink(ctx, '#e3ebf8', 0.028); ctx.restore();
    }
    const on = Math.sin(t * 7) > 0; Ink.circle(ctx, 0.3, -0.18, 0.03); ctx.fillStyle = on ? '#8df26a' : '#4b7a48'; ctx.fill();
    ctx.restore();
    if (mood === 'sulk') {                                              // its own rain cloud
      ctx.save(); ctx.translate(x + Math.sin(t * 0.9) * 0.08, y + 0.95); for (let i = 0; i < 4; i++) { const q = (t * 1.1 + i * 0.27) % 1; ctx.beginPath(); ctx.moveTo(-0.24 + i * 0.16, -0.12 - q * 0.42); ctx.lineTo(-0.25 + i * 0.16, -0.2 - q * 0.42); Ink.stroke(ctx, '#7fc4f2', 0.03); }
      Sprites.put(ctx, Sprites.get('raincloud', [-0.5, -0.2, 0.5, 0.36], (c) => { const b = [[-0.26, 0, 0.16], [0.24, 0, 0.17], [0, 0.1, 0.21], [0, -0.03, 0.15]]; for (const p of b) { Ink.circle(c, ...p); Ink.stroke(c, LINE, 0.07); } for (const p of b) { Ink.circle(c, ...p); c.fillStyle = '#8d93b5'; c.fill(); } for (const p of b) { Ink.circle(c, p[0], p[1] + 0.03, p[2] * 0.8); c.fillStyle = '#b0b5d0'; c.fill(); } })); ctx.restore();
    }
    if (st.say) say(ctx, st.say, x + 0.75, y + 0.85, st.k === undefined ? 1 : st.k);
  }
  return { draw, box, say, MOODS, SAYS: Object.keys(SAY) };
})();
