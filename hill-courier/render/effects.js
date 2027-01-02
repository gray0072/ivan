// Dust, mud, splashes, sparks, coins, smoke, feathers, confetti, speed lines: small flat cartoon shapes, few and short, never over the road ahead.
// Listens to the game's events; the steady ones (wheel spin, exhaust) come from the run's state. World metres, y up. Used by render/render.js.

const Effects = (() => {
  const MAX = [40, 90, 150], pool = []; let live = 0, quality = 2, bound = false, seed = 1, lines = 0;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, r = (a, b) => a + rnd() * (b - a);
  // kinds: puff (grows, fades) | blob (falls) | drop | spark (a line) | star | leaf (a feather, confetti) | ring | chip (wood, flies and turns)
  function add(kind, x, y, vx, vy, size, life, color, z = 0) {
    if (live >= MAX[quality]) return; const p = pool[live] || (pool[live] = {}); live++;
    p.kind = kind; p.x = x; p.y = y; p.vx = vx; p.vy = vy; p.s = size; p.life = p.max = life; p.c = color; p.a = r(0, 6); p.va = r(-6, 6); p.z = z;
  }
  const burst = (n, fn) => { for (let i = 0; i < (quality ? n : Math.ceil(n / 2)); i++) fn(i); };

  const S = { run: null, g: 1, airless: false, x: 0, y: 0, vx: 0, vy: 0, front: 0, mat: 'grass', ouch: 0, glee: 0, mud: 0, wear: 0, dirt: '#7a5136', boost: false, cold: false, breath: 0, snort: 0, goo: [] };
  const dustOf = (m) => S.airless && m !== 'metal' ? '#dedaea' : ({ grass: '#b9cf8a', dirt: '#dcb68a', sand: '#f3d999', dust: '#f1e8d6', rock: '#c9c2cc', snow: '#ffffff', mud: '#7a5136', ice: '#e2f8ff', wood: '#dcb68a', metal: '#c5cbd8' }[m] || '#d8cbb2');
  const ON = {
    land(d) { const v = d.speed || 0; if (v < 2.2) return; Camera.kick(v); const c = dustOf(S.mat); burst(Math.min(10, 2 + v), (i) => add('puff', S.x + r(-1.2, 1.2), S.y - S.low + 0.1, r(-1.6, 1.6) + S.vx * 0.15, r(0.2, 1.1), r(0.16, 0.3) * Math.min(1.5, v / 4), r(0.35, 0.6), c)); if (v > 6) { S.ouch = 0.7; S.wear += 0.05; } },
    knock(d) { S.ouch = Math.max(S.ouch, 0.5); const x = d.x === undefined ? S.x : d.x, y = (d.y === undefined ? S.y : d.y) + 0.2, k = CargoArt.kindOf(d.kind); if (k === 'sheep') feathers(x, y, 3, '#fffaf0'); else if (k === 'melon') burst(3, () => add('blob', x, y, r(-1.5, 1.5), r(1, 2.6), 0.05, 0.6, '#ff5d60')); else burst(3, () => add('spark', x, y, r(-2.4, 2.4) + S.vx, r(0.8, 2.8), 0.05, 0.28, '#fff1a8')); },
    cargoLost(d) { S.ouch = 1.3; const x = d.x || S.x; burst(6, () => add('puff', x + r(-0.4, 0.4), S.y - S.low + 0.2, r(-1, 1), r(0.4, 1.4), r(0.15, 0.3), 0.6, '#efe3cc')); if (CargoArt.kindOf(d.kind) === 'sheep') feathers(x, S.y, 8, '#fffaf0'); },
    crash() { S.ouch = 3; S.wear += 0.25; burst(9, () => add('puff', S.x + r(-0.8, 0.8), S.y + r(-0.3, 0.5), r(-1.6, 1.6), r(0.4, 2), r(0.25, 0.45), r(0.6, 1), '#e8dccb')); burst(5, (i) => add('star', S.x + (i - 2) * 0.35, S.y + 1.15, (i - 2) * 1.3, 3.1 - Math.abs(i - 2) * 0.75 + r(-0.2, 0.2), 0.13, 0.9, '#ffd23f')); },
    coin(d) { S.glee = 0.5; add('ring', d.x, d.y, 0, 0, 0.2, 0.3, '#fff2ad'); burst(4, (i) => add('star', d.x, d.y, Math.cos(i * 1.57 + 0.6) * 2.2, Math.sin(i * 1.57 + 0.6) * 2.2 + 0.8, 0.075, 0.4, '#ffe05a')); },
    can(d) { S.glee = 0.8; const x = d.x || S.x, y = d.y || S.y; add('ring', x, y, 0, 0, 0.3, 0.4, '#c9ffb0'); burst(7, () => add('star', x, y, r(-2.4, 2.4), r(0, 3), 0.085, 0.55, '#8df26a')); },
    parcel(d) { S.glee = 2; const x = d.x || S.x, y = d.y || S.y; add('ring', x, y, 0, 0, 0.5, 0.6, '#ecc9ff'); confetti(x, y, 18); },
    mailbox(d) { S.glee = 1.2; S.wear = 0; confetti(d.x || S.x, S.y + 0.9, 8); },
    flip() { S.glee = 1.6; confetti(S.x, S.y + 1, 10); }, airtime(d) { if (d.s > 1.1) S.glee = 1; },
    crack(d) { const y = roadY(d.x); burst(5, () => add('chip', d.x + r(-0.3, 0.3), y, r(-1.2, 1.2), r(0.6, 2.2), r(0.05, 0.1), 0.8, '#c68a4e')); add('puff', d.x, y - 0.1, 0, -0.4, 0.2, 0.5, '#e8d2b0'); },
    bridgeBreaks(d) { const x = d.x === undefined ? S.x : d.x, y = roadY(x); Camera.kick(8); burst(14, () => add('chip', x + r(-1, 1), y, r(-2.5, 2.5), r(0.5, 3.6), r(0.07, 0.16), 1.1, rnd() > 0.5 ? '#c68a4e' : '#a86a38')); },
    splash(d) { const v = Math.min(1.6, 0.6 + (d.speed || 3) / 9); burst(12, () => add('drop', S.x + r(-0.4, 1.2), S.y - S.low + 0.1, r(-2, 3.4) * v, r(1.4, 4) * v, r(0.05, 0.1), 0.8, (Ground.art && Ground.art.water || WATER_LOOK).drop[rnd() > 0.4 ? 0 : 1])); S.mud = Math.max(0, S.mud - 0.35); },
    clog() { burst(6, () => add('blob', S.x + r(-1, 1), S.y - S.low + 0.3, r(-1.4, 1.4), r(0.6, 2), 0.07, 0.6, dustOf(S.mat))); }, wash() { S.glee = 0.8; burst(8, () => add('star', S.x + r(-1, 1), S.y - 0.3, r(-0.6, 0.6), r(0.5, 1.6), 0.08, 0.7, '#e8fbff')); },
    gadget(d) { if (d.type === 'spring') { add('ring', S.x, S.y - S.low + 0.1, 0, 0, 0.7, 0.35, '#c9ffb0'); burst(6, () => add('puff', S.x + r(-0.7, 0.7), S.y - S.low, r(-1.4, 1.4), r(0, 0.5), 0.22, 0.45, '#f2ead8')); } },
    overheat() { S.ouch = 1; burst(8, () => add('puff', S.x + 0.8 + r(-0.2, 0.2), S.y + 0.5, r(-0.6, 0.3), r(0.8, 1.8), r(0.2, 0.34), 0.9, '#fdfdfd')); },
    horn() { for (let i = 0; i < 2; i++) add('ring', S.x + S.front, S.y + 0.25, 3, 0.3, 0.16 + i * 0.16, 0.35, '#fff6cf'); },
    // SkyDrop's parcel hits the road; a rocket over the village
    dropped(d) { burst(9, () => add('chip', d.x + r(-0.2, 0.2), d.y + 0.1, r(-2.4, 2.4), r(1, 3.4), r(0.05, 0.1), 0.9, rnd() > 0.4 ? '#e2a45c' : '#ff6a3c')); burst(5, () => add('puff', d.x + r(-0.4, 0.4), d.y, r(-1, 1), r(0.2, 1), 0.24, 0.6, '#efe3cc')); },
    rocket(d) { const c = CONF[Math.floor(rnd() * 5)]; add('ring', d.x, d.y, 0, 0, 0.35, 0.4, '#fff6cf'); burst(16, (i) => add('star', d.x, d.y, Math.cos(i * 0.3927) * r(2.6, 3.4), Math.sin(i * 0.3927) * r(2.6, 3.4) + 1.2, 0.11, r(0.7, 1), i % 4 ? c : '#fff2ad')); },
    delivered() { S.glee = 9; for (let i = 0; i < 3; i++) confetti(S.x + i * 1.6, S.y + 1.6, 16); }
  };
  const roadY = (x) => (S.run ? Track.heightAt(S.run.track, x) : S.y);
  const feathers = (x, y, n, c) => burst(n, () => add('leaf', x + r(-0.3, 0.3), y + r(0, 0.4), r(-1.4, 1.4), r(0.6, 2), 0.085, r(0.9, 1.5), c));
  const CONF = ['#ff6a8c', '#ffd23f', '#4fb3f0', '#8df26a', '#c78bea'];
  const confetti = (x, y, n) => burst(n, (i) => add('leaf', x + r(-0.4, 0.4), y, r(-2.6, 2.6), r(1.6, 4.4), 0.085, r(1, 1.9), CONF[i % 5]));
  // what other files let fly: Effects.spray(n, () => [kind, x, y, vx, vy, size, life, colour])
  const spray = (n, fn) => burst(n, (i) => add(...fn(i, r)));
  function bind() { if (bound || typeof Events === 'undefined') return; bound = true; for (const k in ON) Events.on(k, ON[k]); }

  let acc = 0, puffAt = 0;
  // the steady effects and the movement. c: the machine as render/render.js knows it
  function update(run, c, dt, q) {
    quality = q; if (S.run !== run) { S.run = run; S.cold = regionArt(run.track.region).air === 'snow'; S.g = run.track.gravity || 1; S.airless = !!run.track.airless || regionArt(run.track.region).air === 'stars'; S.goo.length = 0; S.mud = S.wear = 0; S.ouch = S.glee = 0; live = 0; lines = 0; }
    const car = run.car, g = c.g; S.x = c.x; S.y = c.y; S.vx = c.vx; S.vy = c.vy; S.low = -g.road; S.front = g.x1; S.ouch = Math.max(0, S.ouch - dt); S.glee = Math.max(0, S.glee - dt);
    acc += dt; const tick = acc > 0.04; if (tick) acc = 0;
    car.wheels.forEach((w, i) => {
      if (!w.contact || i > 1) return; S.mat = w.contact; const slip = Math.abs(w.slip || 0), sp = Math.abs(run.speed || 0), soft = w.contact === 'mud', col = dustOf(w.contact);
      if (soft || w.contact === 'sand' || w.contact === 'dust') { S.dirt = soft ? '#7a5136' : w.contact === 'dust' ? '#d8c8b0' : '#d9b264'; S.mud = Math.min(1, S.mud + dt * 0.28 * Math.min(1, sp / 4 + slip)); } else if (w.contact === 'dirt') { S.mud = Math.min(0.45, S.mud + dt * 0.012 * Math.min(1, sp / 6)); if (!S.mud) S.dirt = '#94613a'; }
      if (!tick || run.over) return; const back = -Math.sign(w.w || -1) * -1, x = w.x, y = w.y - w.r;
      // a sticky tread leaves its marks where the way is steep
      if (run.gear === 'sticky' && (w.contact === 'rock' || w.contact === 'metal') && Math.abs(w.nx || 0) > 0.6) { const l = S.goo[S.goo.length - 1], px = w.x - (w.nx || 0) * (w.r - 0.02), py = w.y - (w.ny || 0) * (w.r - 0.02); if (!l || Math.hypot(l[0] - px, l[1] - py) > 0.16) { S.goo.push([px, py]); if (S.goo.length > 110) S.goo.shift(); } }
      // sand and snow fly up behind the wheels in a fan
      if ((w.contact === 'sand' || w.contact === 'snow' || w.contact === 'dust') && (sp > 2.5 || slip > 0.2)) { const f = Math.min(1.4, 0.35 + sp / 11 + slip * 0.6), sand = w.contact === 'sand', dust = w.contact === 'dust', d = Math.sign(-w.w || 1); for (let k = 0; k < 2; k++) if (rnd() < f) add('blob', x - 0.2 * d, y + 0.12, S.vx * 0.25 - d * r(1.2, 3.6) * f, r(1.4, 3.8) * f, r(0.035, 0.075), 0.75, dust ? (rnd() > 0.5 ? '#fffaf0' : '#d8c8b0') : sand ? (rnd() > 0.5 ? '#f7dc98' : '#dba95a') : (rnd() > 0.5 ? '#ffffff' : '#c9dcf6')); if (rnd() < f * 0.8) add('puff', x - 0.35 * d, y + 0.15, S.vx * 0.2 - d * r(0.4, 1.3), r(0.5, 1.5) * f, r(0.16, 0.28) * f, r(0.5, 0.85), dust ? '#efe5d2' : sand ? '#f3d999' : '#e6effc'); return; }
      if (slip > 0.22 && Math.abs(w.w * w.r) > 1) { if (soft) for (let k = 0; k < 2; k++) add('blob', x - 0.15, y + 0.1, -r(1, 3.4) * Math.sign(-w.w || 1), r(1, 3.4), r(0.04, 0.09), 0.7, rnd() > 0.5 ? '#7a5136' : '#93663f'); else if (w.contact === 'ice') add('spark', x, y + 0.03, -r(1, 3), r(0.4, 1.4), 0.04, 0.25, '#f2fdff'); else { if (rnd() < 0.7) add('puff', x - 0.2, y + 0.08, -r(0.4, 1.4) * Math.sign(-w.w || 1), r(0.2, 0.8), r(0.12, 0.2), r(0.35, 0.55), col); if (w.contact === 'grass' && rnd() < 0.4) add('leaf', x - 0.1, y + 0.08, -r(0.6, 2), r(0.8, 2.2), 0.05, 0.6, '#79c843'); } }
      else if (sp > 6 && w.contact !== 'grass' && w.contact !== 'metal' && w.contact !== 'rock' && rnd() < sp / 34) add('puff', x - 0.25, y + 0.06, S.vx * 0.12, r(0.1, 0.5), r(0.1, 0.17), 0.45, col);
    });
    // the exhaust: petrol small and grey, diesel dark clouds, turbo none; the engine only when it pulls
    puffAt -= dt; const e = CarArt.pipeEnd(run.build, g, run.gear), gas = c.gas;
    if (e && puffAt <= 0 && !S.airless && !run.over && run.energy > 0 && run.build.engine !== 'turbo') { const d = run.build.engine === 'diesel', p = c.toWorld(e.x, e.y); puffAt = d ? 0.2 - gas * 0.1 : 0.32 - gas * 0.17; add('puff', p[0], p[1], S.vx * 0.35 - (e.up ? 0 : 0.7), e.up ? 1.4 : 0.35, d ? 0.09 + gas * 0.06 : 0.055 + gas * 0.03, 0.55, d ? (gas > 0.5 ? '#6e6478' : '#a399ab') : '#d9d2da'); }
    // without air an engine breathes from its bottle: what it lets out freezes at once and falls like a little snow, as fast forward as the machine goes
    if (e && S.airless && !run.over && run.energy > 0) { S.snort += dt * (0.8 + gas * 1.1); if (S.snort >= 1) { S.snort -= 1; const p = c.toWorld(e.x, e.y), up = e.up ? 1.5 : 0.7; add('puff', p[0], p[1], S.vx * 0.9 - 0.5, up * 0.8, 0.07, 0.5, '#ffffff'); for (let i = 0; i < 6; i++) add('blob', p[0] + r(-0.05, 0.05), p[1] + r(-0.04, 0.06), S.vx * 0.9 - r(0.1, 1.1), up * r(0.5, 1.3), r(0.022, 0.042), r(0.9, 1.5), i % 2 ? '#ffffff' : '#bfe6ff'); } }
    // breath in the cold
    if ((S.cold || run.cold) && !run.over) { S.breath -= dt; if (S.breath <= 0) { S.breath = 1.5 - Math.min(0.7, Math.abs(run.speed) / 14); const p = c.toWorld(g.head.x + 0.24, g.head.y - 0.06); for (let i = 0; i < 2; i++) add('puff', p[0] + i * 0.1, p[1], S.vx * 0.86 + 0.5, 0.35 + i * 0.12, 0.05 + i * 0.025, 0.8, '#ffffff'); } }
    if (run.heat > 0.7 && tick && rnd() < run.heat - 0.4) { const p = c.toWorld(g.engineBox.x, g.engineBox.y + 0.2); add('puff', p[0], p[1], S.vx * 0.5, 1.3, 0.12, 0.6, '#ffffff'); }
    S.boost = !!(run.gadget && run.gadget.type === 'booster' && run.gadget.active); if (S.boost && tick) { const p = c.toWorld(g.x0 - 0.7, g.top - 0.1); add('puff', p[0], p[1], S.vx * 0.3 - 2, r(-0.3, 0.3), 0.16, 0.4, rnd() > 0.5 ? '#ffb45a' : '#f2e6da'); }
    if (run.over === 'failed' && tick && rnd() < 0.25) { const p = c.toWorld(g.engineBox.x, g.engineBox.y + 0.1); add('puff', p[0], p[1], 0.2, 1, 0.14, 1, '#b9b0bf'); }

    for (let i = live - 1; i >= 0; i--) {
      const p = pool[i]; p.life -= dt; if (p.life <= 0) { live--; pool[i] = pool[live]; pool[live] = p; continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt;
      if (p.kind === 'puff') { if (S.airless) p.vy -= 9.8 * S.g * dt; else { p.vx *= 1 - 2.2 * dt; p.vy *= 1 - 1.6 * dt; } } else if (p.kind === 'leaf') { p.vx *= 1 - 1.8 * dt; p.vy = Math.max(-0.9, p.vy - 6 * dt); p.x += Math.sin(p.a * 2) * dt * 0.5; } else if (p.kind === 'ring') p.vx *= 1 - 3 * dt; else p.vy -= (p.kind === 'star' ? 5 : 9.8) * S.g * dt;
    }
  }

  const puffPic = (c) => Sprites.get('puff' + c, [-1.08, -1.08, 1.08, 1.08], (x) => { const b = [[-0.42, -0.2, 0.52], [0.4, -0.26, 0.48], [0.05, 0.3, 0.6], [-0.02, -0.3, 0.5]]; x.fillStyle = Ink.dark(c, 0.14); for (const p of b) { x.beginPath(); x.arc(p[0], p[1], p[2], 0, 7); x.fill(); } x.fillStyle = c; for (const p of b) { x.beginPath(); x.arc(p[0] - 0.05, p[1] + 0.13, p[2] * 0.82, 0, 7); x.fill(); } }, 0.7);
  function prepare() { for (const c of ['#7a5136', '#e8d2b0', '#e2f8ff', '#fdfdfd', '#b9cf8a', '#dcb68a', '#f3d999', '#c9c2cc', '#ffffff', '#e6effc', '#d9d2da', '#6e6478', '#a399ab', '#efe3cc', '#e8dccb', '#f2ead8', '#b9b0bf']) puffPic(c); }
  // smoke and dust go behind the machine, everything else before it. The many small drops are one path for each colour; they shrink instead of fading, so that they need no transparency of their own
  const heap = new Map();
  function draw(ctx, behind) {
    if (behind && S.goo.length) { ctx.beginPath(); for (const p of S.goo) { ctx.moveTo(p[0] + 0.075, p[1]); ctx.arc(p[0], p[1], 0.075, 0, 7); } ctx.fillStyle = 'rgba(214,96,236,.85)'; ctx.fill(); }
    if (!behind) {
      for (let i = 0; i < live; i++) { const p = pool[i]; if (p.kind !== 'blob' && p.kind !== 'drop') continue; let l = heap.get(p.c); if (!l) heap.set(p.c, l = []); l.push(p); }
      for (const [c, l] of heap) { if (!l.length) continue; ctx.beginPath(); for (const p of l) { const s = p.s * Math.min(1, p.life / p.max * 3), a = Math.atan2(p.vy, p.vx), w = s * (p.kind === 'drop' ? 1.5 : 1.15); ctx.moveTo(p.x + Math.cos(a) * w, p.y + Math.sin(a) * w); ctx.ellipse(p.x, p.y, w, s, a, 0, Math.PI * 2); } ctx.fillStyle = c; ctx.fill(); l.length = 0; }
    } else ctx.imageSmoothingEnabled = false;
    for (let i = 0; i < live; i++) {
      const p = pool[i], q = p.life / p.max; if ((p.kind === 'puff') !== behind || p.kind === 'blob' || p.kind === 'drop') continue;
      if (p.kind === 'puff') { const s = p.s * (1 + (1 - q) * 1.5), pic = puffPic(p.c); ctx.globalAlpha = Math.min(0.8, q * 1.6); const f = p.a > 3 ? -1 : 1; ctx.save(); ctx.translate(p.x, p.y); ctx.scale(f, p.va > 0 ? -1 : 1); ctx.drawImage(pic.c, -s, -s, s * 2, s * 2); ctx.restore(); }
      else if (p.kind === 'spark') { ctx.globalAlpha = q; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.06, p.y - p.vy * 0.06); ctx.strokeStyle = p.c; ctx.lineWidth = p.s; ctx.lineCap = 'round'; ctx.stroke(); }
      else if (p.kind === 'star') { ctx.globalAlpha = Math.min(1, q * 2); Ink.star(ctx, p.x, p.y, p.s * (0.6 + q * 0.6), 5, 0.45, p.a); ctx.fillStyle = p.c; ctx.fill(); }
      else if (p.kind === 'ring') { ctx.globalAlpha = q; ctx.beginPath(); ctx.arc(p.x, p.y, p.s * (1 + (1 - q) * 2.2), 0, 7); ctx.strokeStyle = p.c; ctx.lineWidth = 0.09 * q + 0.02; ctx.stroke(); }
      else { ctx.globalAlpha = Math.min(1, q * 3); ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.scale(1, p.kind === 'leaf' ? Math.abs(Math.cos(p.a * 1.7)) * 0.8 + 0.2 : 1); ctx.fillStyle = p.c; if (p.kind === 'chip') { ctx.fillRect(-p.s * 1.5, -p.s * 0.45, p.s * 3, p.s * 0.9); ctx.strokeStyle = Ink.LINE; ctx.lineWidth = 0.025; ctx.strokeRect(-p.s * 1.5, -p.s * 0.45, p.s * 3, p.s * 0.9); } else ctx.fillRect(-p.s, -p.s * 0.6, p.s * 2, p.s * 1.2); ctx.restore(); }
    }
    ctx.globalAlpha = 1; ctx.imageSmoothingEnabled = true;
  }
  // thin white strokes behind and over the machine at a high speed; screen pixels
  function speedLines(ctx, W, H, t, speed, dt) {
    lines += ((speed > 12.5 ? Math.min(1, (speed - 12.5) / 6) : 0) - lines) * Math.min(1, dt * 3); if (lines < 0.05 || !quality) return;
    ctx.strokeStyle = '#ffffff'; ctx.lineCap = 'round';
    for (let i = 0; i < 7; i++) { const q = (t * (1.7 + Ink.hash(i) * 0.9) + Ink.hash(i * 3)) % 1.3, y = H * (0.12 + 0.5 * Ink.hash(i * 7 + Math.floor(t * (1.7 + Ink.hash(i) * 0.9) + Ink.hash(i * 3)) * 13)), x = W * (1.15 - q * 1.1), l = W * (0.06 + 0.08 * Ink.hash(i + 40)); ctx.globalAlpha = 0.34 * lines * Math.sin(Math.min(1, q / 1.3) * Math.PI); ctx.lineWidth = 1.5 + Ink.hash(i * 5) * 1.5; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + l, y); ctx.stroke(); }
    ctx.globalAlpha = 1;
  }

  // ---------- the air of a region: a few specks that drift through the picture (screen pixels) ----------
  const AIR = { pollen: ['#fffbd0', 14, 0.6, 1.4, 5, -3], glow: ['#e9ff9a', 12, 0.9, 1.9, 7, -4], mist: ['#ffffff', 10, 0.35, 1.6, 7, -2], dust: ['#fff0cc', 18, 0.5, 1.2, 40, 4], snow: ['#ffffff', 60, 0.9, 2.1, 16, 34], ash: ['#ffb07a', 34, 0.8, 1.6, 10, -16], rain: ['#d6e6ff', 60, 0.45, 1, -60, 420], stars: null };
  function air(ctx, art, W, H, t, camX, px, gale = 0) {
    const A = AIR[art.air]; if (!A || !quality) return; const n = quality > 1 ? A[1] : A[1] >> 1; ctx.fillStyle = ctx.strokeStyle = A[0]; ctx.lineWidth = 1.2;
    const rain = art.air === 'rain', slant = rain ? (A[4] + gale * 330) * 13 / A[5] : 0, snow = art.air === 'snow', G = rain ? 1 : 3;
    const blown = Ink.phase('air', gale * 330, t);               // the way the wind has made so far
    for (let g = 0; g < G; g++) { ctx.beginPath(); ctx.globalAlpha = rain ? A[2] : snow ? 0.6 + g * 0.2 : A[2] * (0.55 + 0.45 * Math.sin(t * 1.3 + g * 2.1)); for (let i = g; i < n; i += G) {
      const d = (0.5 + Ink.hash(i * 3) * 0.8) * (snow && i % 9 === 0 ? 2 : 1), x = (((Ink.hash(i * 7) * W * 1.2 + (t * A[4] + blown) * d - camX * px * 0.5 * d) % (W * 1.2)) + W * 1.2) % (W * 1.2) - W * 0.1, y = (((Ink.hash(i * 11) * H + t * A[5] * d + Math.sin(t * 0.8 + i) * 9) % H) + H) % H;
      ctx.moveTo(rain ? x : x + A[3] * d, y); if (rain) ctx.lineTo(x - slant * d, y - 13 * d); else ctx.arc(x, y, A[3] * d, 0, 7);
    } if (rain) ctx.stroke(); else ctx.fill(); }
    ctx.globalAlpha = 1;
  }
  return { bind, update, draw, prepare, spray, speedLines, air, state: S, burst: (k, d) => ON[k] && ON[k](d || {}), clear() { live = 0; S.run = null; }, get live() { return live; } };
})();
