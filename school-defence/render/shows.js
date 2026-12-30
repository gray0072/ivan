'use strict';

// School Defence — the big moments: every boss comes in with a show of its own (about two seconds over the yard; the game
// goes on under it and takes every tap, so nothing has to be skipped), a boss that falls asleep gets a breath of slow motion
// and confetti, and on the last morning the helicopter hangs over the yard. Pictures only. View calls draw() over the dark;
// Flow.step asks pace(): how fast the clock of the day runs now. It also watches the door: a boss within BOSS_NEAR cells of
// it is in near() (render/marks.js draws the alarm), and the event 'bossNear' { z } goes out once for each (the line of the
// strip in game.js, the siren in ui/sounds.js).

const Shows = (() => {
  const { C, INK, TAU, clamp, out, ease, rnd } = Art.kit;
  const LONG = 2.4, GUEST = 1.1;        // s of an entrance; a boss that comes back as a guest (day 29) is brief
  const SLOW = 0.3, SLOW_TIME = 0.75;   // the pace at the end of a boss, real seconds
  const HELI = [0.3, 1.7];              // s after dawn: the helicopter comes, … and how long it flies in
  let now = null, slow = 0, told = new Set();

  function clear() { now = null; slow = 0; told.clear(); }
  const atDoor = (z) => z.boss && !S.curing && !zombieOut(z) && z.x <= BOSS_NEAR;
  const near = () => (S.result ? [] : S.zombies.filter(atDoor));
  function watch() { for (const z of near()) if (!told.has(z.id)) { told.add(z.id); GameEvents.emit('bossNear', { z }); } }
  const pace = () => (slow > 0 ? SLOW : 1);
  const u = () => View.geo.s;

  GameEvents.on('bossCome', (d) => {
    if (!View.geo || !ENTER[d.z.kind]) return;
    now = { z: d.z, kind: d.z.kind, t: 0, T: d.z.guest ? GUEST : LONG, beat: 0 };
    if (S.weather.night) Light.flash(d.z, now.T);
  });
  // a boss sleeps: the clock holds its breath. The Mayor's end is the cure
  function end(d) { if (!d.z.boss || d.z.guest) return; now = null; slow = SLOW_TIME; confetti(d.z); }
  GameEvents.on('ko', end);
  GameEvents.on('cured', end);
  GameEvents.on('dawn', () => { slow = SLOW_TIME; now = null; });
  function confetti(z) {
    const p = Crowd.place(z);
    for (let i = 0; i < 4; i++) Effects.add({ type: 'zone', kind: 'confetti', wait: i * 0.16, x: p.x + (i - 1.5) * 90 * u(), y: p.y - (i % 2) * 60 * u(), T: 1.3, r: 1.2, top: true });
  }

  // ---------- the pieces of a show, in px ----------
  // a cone of light from (x, y) to a spot
  function beam(x, y, tx, ty, r, colour, a) {
    const ctx = View.ctx, l = Math.hypot(tx - x, ty - y) || 1, nx = -(ty - y) / l, ny = (tx - x) / l, g = ctx.createLinearGradient(x, y, tx, ty);
    g.addColorStop(0, colour + '0)'); g.addColorStop(0.25, colour + a * 0.7 + ')'); g.addColorStop(1, colour + a + ')');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x + nx * 5, y + ny * 5); ctx.lineTo(tx + nx * r, ty + ny * r * 0.6); ctx.lineTo(tx - nx * r, ty - ny * r * 0.6); ctx.lineTo(x - nx * 5, y - ny * 5); ctx.fill();
    ctx.fillStyle = colour + a * 0.8 + ')'; ctx.beginPath(); ctx.ellipse(tx, ty, r, r * 0.42, 0, 0, TAU); ctx.fill();
  }
  // runs fn once at each of these moments of the show
  function at(s, times, fn) { while (s.beat < times.length && s.t >= times[s.beat]) fn(s.beat++); }

  // draw(s, k, p): s.t seconds of the show, k 0–1 of it, p where the boss stands (px of its feet)
  const ENTER = {
    // steps that shake the yard, and the ground cracks under them
    strongman(s, k, p) {
      at(s, [0.1, 0.6, 1.1, 1.6], (i) => { Effects.shake(5 + i); Effects.dust(p.x, p.y, 7, 13); Effects.add({ type: 'glow', x: p.x, y: p.y, T: 0.45 }); });
    },
    // two headlights through the gate
    bus(s, k, p) {
      const g = View.geo, a = Math.sin(clamp(k * 1.15) * Math.PI) * (0.5 + 0.12 * Math.sin(s.t * 30) * (s.t < 0.5 ? 1 : 0)), x = Math.min(p.x - 90 * u(), g.x0 + g.cw * 10.6);
      View.ctx.globalCompositeOperation = 'lighter';
      for (const y of [-46, -8]) beam(x, p.y + y * u(), x - g.cw * 5.2, p.y + (y + 26) * u(), g.ch * 0.62, 'rgba(255,236,150,', a);
      View.ctx.globalCompositeOperation = 'source-over';
      at(s, [0.15, 0.9], () => { Effects.shake(4); Effects.dust(p.x - 60 * u(), p.y, 8, 15); });
    },
    // spotlights look for the star and find it; notes
    rockstar(s, k, p) {
      const { w } = View.size, top = View.geo.field.y, find = ease(clamp(s.t / 0.9)), a = (S.weather.night ? 0.42 : 0.26) * Math.min(1, (1 - k) * 4), ctx = View.ctx;
      ctx.globalCompositeOperation = S.weather.night ? 'lighter' : 'source-over';
      [['rgba(255,120,200,', 0.35, 0.15], ['rgba(120,210,255,', 0.72, 0.5], ['rgba(255,225,110,', 0.97, 0.92]].forEach(([c, x0, far], i) => {
        const x = Util.lerp(w * far + Math.sin(s.t * 3 + i * 2) * 60, p.x, find), y = Util.lerp(View.geo.y0 + View.geo.ch * (1 + i * 1.6), p.y, find);
        beam(w * x0, top, x, y, 74 * u(), c, a);
      });
      ctx.globalCompositeOperation = 'source-over';
      at(s, [0.9, 1.05, 1.2, 1.35, 1.5, 1.65, 1.8], (i) => Effects.add({ type: 'note', x: p.x + (rnd(i, 4) - 0.5) * 120 * u(), y: p.y - 130 * u(), vx: (rnd(i, 5) - 0.5) * 160 * u(), vy: -120 * u(), g: 0, T: 0.9, n: i, top: true }));
    },
    // an orange lamp that turns, and clods of earth
    digger(s, k, p) {
      const ctx = View.ctx, y = p.y - 170 * u(), a = 0.5 * Math.min(1, (1 - k) * 4);
      ctx.save(); ctx.translate(p.x + 20 * u(), y);
      for (let i = 0; i < 2; i++) {
        const b = s.t * 5 + i * Math.PI, g = ctx.createRadialGradient(0, 0, 4, 0, 0, 300 * u());
        g.addColorStop(0, 'rgba(255,160,40,' + a + ')'); g.addColorStop(1, 'rgba(255,160,40,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 300 * u(), b - 0.32, b + 0.32); ctx.fill();
      }
      ctx.restore();
      at(s, [0.2, 0.55, 0.9, 1.25, 1.6], () => { Effects.shake(4); Effects.burst('clod', 7, p.x - 70 * u(), p.y, 330, { fill: '#8a5a3a', T: 0.8, r: 7 }); });
    },
    // bunting drops over the yard, confetti, a drum roll
    circus(s, k, p) {
      const ctx = View.ctx, { w } = View.size, top = View.geo.field.y, m = Math.max(1, u() * 1.3), in_ = out(clamp(s.t / 0.45)) - ease(clamp((k - 0.82) / 0.18)), cs = [C.red, C.yellow, C.teal, C.pink, C.blue];
      ctx.lineJoin = 'round';
      const dip = (x) => Math.sin((x / (w / 3)) * Math.PI % Math.PI) * 20 * m;
      const y = (x) => top - 60 * m + 62 * m * in_ + Math.abs(dip(x)) + Math.sin(s.t * 5 + x * 0.02) * 2;
      ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.beginPath(); for (let x = 0; x <= w; x += 12) ctx.lineTo(x, y(x)); ctx.stroke();
      const step = 30 * m;
      for (let i = 0, x = step / 2; x < w; x += step, i++) { const q = y(x); ctx.fillStyle = cs[i % 5]; ctx.beginPath(); ctx.moveTo(x - 10 * m, q); ctx.lineTo(x + 10 * m, q); ctx.lineTo(x, q + 22 * m); ctx.closePath(); ctx.fill(); ctx.stroke(); }
      at(s, [0.35, 0.8, 1.3], (i) => Effects.add({ type: 'zone', kind: 'confetti', x: p.x - (60 + i * 150) * u(), y: p.y - (i % 2) * 120 * u(), T: 1.3, r: 1.2, top: true }));
    },
    // fireworks light up the night; the red carpet is under(), below the feet
    mayor(s, k, p) {
      const g = View.geo;
      const cs = [C.yellow, C.pink, C.teal, C.red, '#ffffff'];
      at(s, [0.25, 0.6, 0.95, 1.3, 1.65, 2], (i) => {
        const x = View.size.w * (0.42 + ((i * 0.37) % 0.5)), fy = g.field.y + (38 + (i % 3) * 26) * g.s;
        for (let j = 0; j < 14; j++) { const a = (j / 14) * TAU; Effects.add({ type: 'star', x, y: fy, vx: Math.cos(a) * 210 * g.s, vy: Math.sin(a) * 170 * g.s, g: 120 * g.s, T: 0.9, r: 8, rot: j, spin: 4, fill: cs[i % 5], top: true }); }
        Effects.add({ type: 'bonk', x, y: fy, T: 0.2, big: 1.4, top: true });
        UiSounds.play('pop', { vol: 0.7, pitch: 0.6 + (i % 3) * 0.15 });
      });
    }
  };

  // the helicopter with the vaccine: in from the street, then it hangs over the gate, right of the
  // banner, and drifts a little
  function helicopter() {
    if (!S.dawnAt) return;
    const t = Crowd.time() - S.dawnAt - HELI[0];
    if (t < 0) return;
    const { w } = View.size, k = out(clamp(t / HELI[1])), x = Util.lerp(w + 170 * u(), w * (0.82 + 0.07 * Math.sin(t * 0.3)), k);
    View.at(x, View.geo.field.y + 74 * u(), 1.05);
    Art.helicopter(View.ctx, { t: View.clock, k: clamp((t - HELI[1] * 0.7) / 0.8) });
    View.flat();
  }

  // what lies on the ground: the Mayor's red carpet rolls to the school
  function under() {
    if (!now || now.kind !== 'mayor') return;
    const s = now, k = s.t / s.T, p = Crowd.place(s.z);
    View.flat();
    const ctx = View.ctx, g = View.geo, roll = ease(clamp(s.t / 1.3)), x1 = g.x0 + g.cw * 9.6, x0 = Util.lerp(x1, g.x0 + g.cw * 5.6, roll), y = p.y - 6 * g.s;
    ctx.globalAlpha = 0.85 * Math.min(1, (1 - k) * 3);
    ctx.fillStyle = '#c2303f'; ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.rect(x0, y - 11 * g.s, x1 - x0, 24 * g.s); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#ffd24a'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x0, y - 7 * g.s); ctx.lineTo(x1, y - 7 * g.s); ctx.moveTo(x0, y + 9 * g.s); ctx.lineTo(x1, y + 9 * g.s); ctx.stroke();
    ctx.fillStyle = '#a02334'; ctx.strokeStyle = INK; ctx.beginPath(); ctx.ellipse(x0, y - 2 * g.s, 11 * g.s, 15 * g.s, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.globalAlpha = 1;
  }
  function draw(dt) {
    slow = Math.max(0, slow - dt);
    watch();
    helicopter();
    if (!now) return;
    now.t += dt;
    if (now.t >= now.T || zombieOut(now.z)) { now = null; return; }
    View.flat();
    const kind = now.kind;
    ENTER[kind](now, now.t / now.T, Crowd.place(now.z));
    View.ctx.globalAlpha = 1; View.ctx.globalCompositeOperation = 'source-over';
  }
  return { under, draw, clear, pace, near, get busy() { return !!now; } };
})();
