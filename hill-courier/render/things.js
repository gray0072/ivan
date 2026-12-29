// The live things of a run: coins, cans, mailboxes, cows, boulders, the first and the last house with their people, bridges with ropes, the winch.
// Reads run.things and run.bridges, draws with art/things.js. World metres, y up. Used by render/render.js.

const Things = (() => {
  const { LINE, W } = Ink;
  const lerp = (b, al) => (b.px !== undefined && Math.abs(b.x - b.px) < 1 && Math.abs(b.y - b.py) < 1 && !b.frozen && !b.fixed ? [b.px + (b.x - b.px) * al, b.py + (b.y - b.py) * al, b.pa + (b.a - b.pa) * al] : [b.x, b.y, b.a]);

  // behind the machine
  function back(ctx, run, v, o) {
    const t = o.t, T = run.track;
    for (const q of run.things) {
      if (q.x < v.x0 - 4) continue; if (q.x > v.x1 + 4) { if (q.type !== 'house') break; continue; }
      if (q.gone && q.type !== 'cow') continue;
      switch (q.type) {
        case 'house': house(ctx, run, q, t, o.art); break;
        case 'coin': if (!q.taken) ThingsArt.coin(ctx, q.x, q.y, t); break;
        case 'can': case 'parcel': if (!q.taken) { glow(ctx, q.x, q.y, q.type === 'can' ? '#c9ffb0' : '#ecc9ff', t); ThingsArt.floating(ctx, q.type, q.x, q.y, t); } break;
        case 'mailbox': ThingsArt.mailbox(ctx, q.x, q.y, q.taken, t); break;
        case 'sign': ctx.save(); ctx.translate(q.x, q.y); ThingsArt.pic(ctx, 'sign', q.key || 'mark'); ctx.restore(); break;
        case 'puddle': ctx.save(); ctx.translate(q.x, q.y + 0.01); ctx.rotate(Track.slopeAt(T, q.x)); ThingsArt.pic(ctx, 'puddle', q.w || 2); ctx.restore(); break;
        case 'cow': cow(ctx, run, q, t); break;
      }
    }
    for (const br of run.bridges) if (br.def.x1 > v.x0 - 2 && br.def.x0 < v.x1 + 2) bridge(ctx, br, o);
  }
  // in front of the road, with the machine: what rolls
  function solid(ctx, run, v, o) {
    for (const q of run.things) {
      if (q.x < v.x0 - 3) continue; if (q.x > v.x1 + 3) break; if (q.gone || (q.type !== 'boulder' && q.type !== 'log')) continue;
      const p = q.body ? lerp(q.body, o.alpha) : [q.x, q.y, q.a || 0]; ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(p[2]); ThingsArt.pic(ctx, q.type, q.r || 0.4); ctx.restore();
    }
  }
  function glow(ctx, x, y, c, t) { ctx.globalAlpha = 0.28 + Math.sin(t * 3) * 0.08; Ink.circle(ctx, x, y, 0.52 + Math.sin(t * 3) * 0.04); ctx.fillStyle = c; ctx.fill(); ctx.globalAlpha = 1; }
  function cow(ctx, run, q, t) {
    const d = q.x - run.car.body.x, y = Track.heightAt(run.track, q.x);
    if (q.angry) { const k = q.t; if (k > 2.4) return; ctx.save(); ctx.globalAlpha = k > 1.9 ? Math.max(0, (2.4 - k) * 2) : 1; const x = q.x + (k > 0.35 ? (k - 0.35) * 3.4 : 0); ThingsArt.cow(ctx, x, Track.heightAt(run.track, x) + Math.max(0, k - 0.35) * 0.35, t, { mood: k < 0.35 ? 'moo' : 'run', dir: 1 }); ctx.restore(); return; }
    ThingsArt.cow(ctx, q.x, y, t, { mood: q.push ? 'moo' : Math.abs(d) < 8 ? 'look' : 'graze', dir: d > 0 && Math.abs(d) < 8 ? -1 : 1 });
  }

  // ---------- the villages at both ends ----------
  function house(ctx, run, q, t, art) {
    const start = q.kind === 'start', n = art.n + (start ? 0 : (run.track.n || 1)), y = q.y, joy = run.over === 'delivered';
    ctx.save(); ctx.translate(q.x + (start ? -1.2 : 4.6), y + 0.05); ThingsArt.pic(ctx, 'house', start ? 0 : 1 + n % 3);
    // smoke from the chimney
    for (let i = 0; i < 3; i++) { const k = (t * 0.28 + i / 3) % 1; ctx.globalAlpha = 0.55 * Math.sin(k * Math.PI); Ink.circle(ctx, 0.72 + Math.sin(k * 5 + i) * 0.12 + k * 0.5, 3.25 + k * 1.3, 0.1 + k * 0.17); ctx.fillStyle = '#ffffff'; ctx.fill(); } ctx.globalAlpha = 1;
    if (start) { ctx.translate(0, 1.5); ThingsArt.pic(ctx, 'post'); }
    ctx.restore();
    if (start) {
      People.folk(ctx, 'otto', q.x + 1.55, y + 0.05, t, run.t < 6);
      // the landslide that closed the old road
      for (const b of [[-8.3, 1.05, 0.95, 1], [-9.3, 0.8, 0.8, 2], [-9.1, 2.0, 0.7, 4], [-7.2, 0.5, 0.5, 5]]) { ctx.save(); ctx.translate(q.x + b[0] - 0.2, y + b[1] - 0.1); ctx.rotate(b[3]); ThingsArt.pic(ctx, 'boulder', b[2]); ctx.restore(); }
      return;
    }
    // the arch over the finish: two poles, flags between them, the village waiting behind
    const x0 = q.x - 1.4, x1 = q.x + 2.2, h = 3.1;
    for (const x of [x0, x1]) { const g = Track.heightAt(run.track, x); Ink.tube(ctx, [[x, g], [x, g + h]], 0.11, '#fff3dc'); for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(x, g + 0.35 + i * 0.75); ctx.lineTo(x, g + 0.7 + i * 0.75); Ink.stroke(ctx, '#e8463a', 0.11); } Ink.circle(ctx, x, g + h + 0.08, 0.13); Ink.ink(ctx, '#ffd23f', W * 0.8); }
    const y0 = Track.heightAt(run.track, x0) + h, y1 = Track.heightAt(run.track, x1) + h, p = (k) => [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k - Math.sin(k * Math.PI) * 0.45];
    ctx.beginPath(); for (let i = 0; i <= 10; i++) { const a = p(i / 10); ctx[i ? 'lineTo' : 'moveTo'](a[0], a[1]); } Ink.stroke(ctx, LINE, 0.045);
    const cols = ['#e8463a', '#ffd23f', '#4fb3f0', '#8df26a', '#ff8fb0', '#ffffff', '#c78bea'];
    for (let i = 0; i < 7; i++) { const a = p((i + 0.5) / 7), s = Math.sin(t * 3 + i) * 0.05; Ink.poly(ctx, [[a[0] - 0.17, a[1]], [a[0] + 0.17, a[1]], [a[0] + s, a[1] - 0.42]]); Ink.ink(ctx, cols[i], 0.035); }
    const near = Math.abs(run.car.body.x - q.x) < 26; ['granny', 'boy', 'farmer', 'girl'].forEach((f, i) => People.folk(ctx, f, q.x + [2.75, 3.55, 6.55, 7.4][i], y + 0.05, t * (joy ? 1.4 : 1) + i, joy || (near && i !== 2)));
  }

  // ---------- bridges: posts, a hand rope that follows the planks, the planks ----------
  function bridge(ctx, br, o) {
    const d = br.def, P = br.planks.map((p) => lerp(p, o.alpha)), rope = '#e6c48c', h = 0.85, weak = d.type === 'weak';
    const post = (x, y) => { ctx.beginPath(); ctx.moveTo(x, y - 0.4); ctx.lineTo(x, y + h + 0.2); Ink.stroke(ctx, LINE, 0.24); ctx.beginPath(); ctx.moveTo(x, y - 0.4); ctx.lineTo(x, y + h + 0.2); Ink.stroke(ctx, '#a86a3c', 0.14); Ink.circle(ctx, x, y + h + 0.22, 0.1); Ink.ink(ctx, '#c98a52', W * 0.8); };
    if (!weak) {
      const top = [[d.x0 - 0.15, d.y0 + h + 0.1]]; let n = 0;
      br.planks.forEach((p, i) => { if (!p.fixed && d.type === 'falling') return; if (i % 2 === 0) top.push([P[i][0], P[i][1] + h * (0.72 + 0.28 * Math.abs(2 * i / br.planks.length - 1)), i]); n++; }); top.push([d.x1 + 0.15, d.y1 + h + 0.1]);
      const split = br.broken && d.type === 'rope';
      ctx.beginPath(); top.forEach((p, i) => { const q = top[i - 1]; ctx[!i || Math.hypot(p[0] - q[0], p[1] - q[1]) > (split ? 1.6 : 3) ? 'moveTo' : 'lineTo'](p[0], p[1]); }); Ink.stroke(ctx, LINE, 0.1); Ink.stroke(ctx, rope, 0.05);
      ctx.beginPath(); for (const p of top) if (p[2] !== undefined) { ctx.moveTo(p[0], p[1]); ctx.lineTo(P[p[2]][0], P[p[2]][1]); } Ink.stroke(ctx, LINE, 0.055); Ink.stroke(ctx, rope, 0.025);
      post(d.x0 - 0.15, d.y0); post(d.x1 + 0.15, d.y1);
    } else for (const s of [0, 1]) { const x = s ? d.x1 : d.x0, y = s ? d.y1 : d.y0, k = s ? -1 : 1; Ink.tube(ctx, [[x, y - 1.3], [x + k * 0.9, y - 0.18]], 0.13, '#8a5a3c'); }
    // planks in one path: cheap even for a long bridge
    const box = (i, e) => { const p = P[i], l = br.planks[i].len / 2 - 0.02 + e, q = br.thick / 2 + 0.03 + e, c = Math.cos(p[2]), s = Math.sin(p[2]); ctx.moveTo(p[0] - c * l + s * q, p[1] - s * l - c * q); ctx.lineTo(p[0] + c * l + s * q, p[1] + s * l - c * q); ctx.lineTo(p[0] + c * l - s * q, p[1] + s * l + c * q); ctx.lineTo(p[0] - c * l - s * q, p[1] - s * l + c * q); ctx.closePath(); };
    ctx.beginPath(); P.forEach((p, i) => box(i, 0)); Ink.stroke(ctx, LINE, 0.075); ctx.fillStyle = weak ? '#b98a64' : '#d39a5a'; ctx.fill();
    ctx.beginPath(); P.forEach((p, i) => { if (i % 3 !== 1) return; box(i, 0); }); ctx.fillStyle = weak ? '#a4744f' : '#c08347'; ctx.fill();
    ctx.beginPath(); P.forEach((p, i) => { const l = br.planks[i].len / 2 - 0.06, q = br.thick / 2, c = Math.cos(p[2]), s = Math.sin(p[2]); ctx.moveTo(p[0] - c * l - s * q, p[1] - s * l + c * q); ctx.lineTo(p[0] + c * l - s * q, p[1] + s * l + c * q); }); Ink.stroke(ctx, weak ? '#d6ab84' : '#f0c283', 0.045);
    if (weak || d.type === 'falling') { ctx.beginPath(); P.forEach((p, i) => { if (Ink.hash(i * 7) > 0.45) return; ctx.moveTo(p[0] - 0.08, p[1] + 0.05); ctx.lineTo(p[0], p[1] - 0.01); ctx.lineTo(p[0] - 0.03, p[1] - 0.06); }); Ink.stroke(ctx, '#6b4028', 0.03); }
  }

  // the rope of the winch
  function winch(ctx, run, c) {
    const r = run.gadget && run.gadget.rope; if (!r) return; const a = c.toWorld(c.g.x1 + 0.3, c.g.belly + 0.1), x = r.x, y = r.y;
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(x, y); Ink.stroke(ctx, LINE, 0.085); Ink.stroke(ctx, '#e8dcc0', 0.035); Ink.circle(ctx, x, y, 0.09); Ink.ink(ctx, '#d8dfe8', 0.04);
  }
  return { back, solid, winch, lerp };
})();
