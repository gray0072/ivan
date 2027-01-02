// The live things of a run: coins, cans, mailboxes, cows, boulders, the post office and the village at the end, asleep until the post comes, bridges with ropes, the winch.
// Reads run.things and run.bridges, draws with art/things.js and art/villages.js. World metres, y up. Used by render/render.js.

const Things = (() => {
  const { LINE, W } = Ink;
  const lerp = (b, al) => (b.px !== undefined && Math.abs(b.x - b.px) < 1 && Math.abs(b.y - b.py) < 1 && !b.frozen && !b.fixed ? [b.px + (b.x - b.px) * al, b.py + (b.y - b.py) * al, b.pa + (b.a - b.pa) * al] : [b.x, b.y, b.a]);

  const FOLK = ['granny', 'boy', 'farmer', 'girl'];
  // behind the machine
  function back(ctx, run, v, o) {
    const t = o.t, T = run.track;
    for (const q of run.things) {
      if (q.x < v.x0 - 4) continue; if (q.x > v.x1 + 4) { if (q.type !== 'house') break; continue; }
      if (q.gone && q.type !== 'cow') continue;
      switch (q.type) {
        case 'house': house(ctx, run, q, t, o); break;
        case 'coin': if (!q.taken) ThingsArt.coin(ctx, q.x, q.y, t); break;
        case 'can': case 'parcel': if (!q.taken) { glow(ctx, q.x, q.y, q.type === 'can' ? '#c9ffb0' : '#ecc9ff', t); ThingsArt.floating(ctx, q.type, q.x, q.y, t); } break;
        case 'mailbox': ThingsArt.mailbox(ctx, q.x, q.y, q.taken, t); break;
        case 'sign': ctx.save(); ctx.translate(q.x, q.y); ThingsArt.pic(ctx, 'sign', q.key || 'mark'); ctx.restore(); break;
        case 'puddle': ctx.save(); ctx.translate(q.x, q.y + 0.01); ctx.rotate(Track.slopeAt(T, q.x)); ThingsArt.pic(ctx, 'puddle', q.w || 2); ctx.restore(); break;
        case 'cow': cow(ctx, run, q, t); break;
        case 'skydrop': fallen(ctx, q.x, q.y, t); break;
        default: if (PlantsArt.PLANTS.includes(q.type)) Sprites.at(ctx, PlantsArt.plant(q.type, o.art, q.v || 0), q.x, q.y + 0.05, 0, q.k || 1);      // ['thing', 'den', dx, dy]: any plant as scenery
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
  // SkyDrop has crashed: a furrow in the ground, thin smoke, a sad face (['thing', 'skydrop', dx, 0]: only a picture)
  function fallen(ctx, x, y, t) {
    Ink.blob(ctx, [[x - 1.9, y - 0.1], [x - 1.5, y + 0.2], [x + 0.5, y + 0.16], [x + 0.9, y + 0.42], [x + 1.4, y - 0.1]]); Ink.ink(ctx, '#7c6a72', 0.045, '#4a3c50'); for (let i = 0; i < 4; i++) { const k = (t * 0.35 + i / 4) % 1; ctx.globalAlpha = 0.6 * Math.sin(k * Math.PI); Ink.circle(ctx, x + 0.45 + k * 0.9, y + 0.75 + k * 1.7, 0.09 + k * 0.24); ctx.fillStyle = '#6e6478'; ctx.fill(); } ctx.globalAlpha = 1;
    SkyDropArt.draw(ctx, x, y + 0.42, t, { mood: 'sulk', ground: true, tilt: -0.42 });
  }
  function glow(ctx, x, y, c, t) { ctx.globalAlpha = 0.28 + Math.sin(t * 3) * 0.08; Ink.circle(ctx, x, y, 0.52 + Math.sin(t * 3) * 0.04); ctx.fillStyle = c; ctx.fill(); ctx.globalAlpha = 1; }
  function cow(ctx, run, q, t) {
    const d = q.x - run.car.body.x, y = Track.heightAt(run.track, q.x);
    if (q.angry) { const k = q.t; if (k > 2.4) return; ctx.save(); ctx.globalAlpha = k > 1.9 ? Math.max(0, (2.4 - k) * 2) : 1; const x = q.x + (k > 0.35 ? (k - 0.35) * 3.4 : 0); ThingsArt.cow(ctx, x, Track.heightAt(run.track, x) + Math.max(0, k - 0.35) * 0.35, t, { mood: k < 0.35 ? 'moo' : 'run', dir: 1 }); ctx.restore(); return; }
    ThingsArt.cow(ctx, q.x, y, t, { mood: q.push ? 'moo' : Math.abs(d) < 8 ? 'look' : 'graze', dir: d > 0 && Math.abs(d) < 8 ? -1 : 1 });
  }

  // ---------- the villages at both ends ----------
  // asleep until the post comes; then one light after another. view.alive (the delivery was done before) leaves it awake
  const V = { run: null, since: 0, shots: 0 };
  function wake(run, o) {
    if (V.run !== run) { V.run = run; V.since = 0; V.shots = 0; }
    if (run.over !== 'delivered') { V.since = 0; V.shots = 0; return o.alive ? 9 : 0; }
    V.since += o.dt || 0; return o.alive ? 9 : V.since;
  }
  const up = (since, at) => Utils.smooth((since - at) / 0.45);
  function house(ctx, run, q, t, o) {
    const art = o.art, start = q.kind === 'start', y = q.y, joy = run.over === 'delivered';
    if (start) {
      ctx.save(); ctx.translate(q.x - 1.2, y + 0.05); VillageArt.house(ctx, VillageArt.office(art), 2, 1, t); ctx.translate(0, VillageArt.signAt(art)); ThingsArt.pic(ctx, 'post'); ctx.restore();
      People.folk(ctx, 'otto', q.x + 1.55, y + 0.05, t, run.t < 6);
      // the landslide that closed the old road
      for (const b of [[-8.3, 1.05, 0.95, 1], [-9.3, 0.8, 0.8, 2], [-9.1, 2.0, 0.7, 4], [-7.2, 0.5, 0.5, 5]]) { ctx.save(); ctx.translate(q.x + b[0] - 0.2, y + b[1] - 0.1); ctx.rotate(b[3]); ThingsArt.pic(ctx, 'boulder', b[2]); ctx.restore(); }
      return;
    }
    const since = wake(run, o), n = run.track.n || 1, put = (dx, fn) => { ctx.save(); ctx.translate(q.x + dx, y + 0.05); fn(); ctx.restore(); };
    if (!(globalThis.Finale && Finale.on(run))) { put(8.9, () => VillageArt.mark(ctx, art, up(since, 0.55), t)); put(12.8, () => { ctx.scale(0.92, 0.92); VillageArt.house(ctx, art, n + 1, up(since, 0.95), t); }); }      // the last road ends at the lighthouse (render/finale.js)
    put(4.9, () => VillageArt.house(ctx, art, n, up(since, 0.2), t));
    if (joy && !o.alive && since > 1 + V.shots * 0.55 && V.shots < 7) { V.shots++; Effects.burst('rocket', { x: q.x + 3 + (V.shots * 37 % 11), y: y + 5 + (V.shots * 53 % 7) * 0.3 }); }
    // the arch over the finish: two poles, flags between them that hang down until the post is here
    const x0 = q.x - 1.4, x1 = q.x + 2.2, h = 3.1, fly = up(since, 0);
    for (const x of [x0, x1]) { const g = Track.heightAt(run.track, x); Ink.tube(ctx, [[x, g], [x, g + h]], 0.11, '#fff3dc'); ctx.beginPath(); for (let i = 0; i < 4; i++) { ctx.moveTo(x, g + 0.35 + i * 0.75); ctx.lineTo(x, g + 0.7 + i * 0.75); } Ink.stroke(ctx, '#e8463a', 0.11); Ink.circle(ctx, x, g + h + 0.08, 0.13); Ink.ink(ctx, '#ffd23f', W * 0.8); }
    const y0 = Track.heightAt(run.track, x0) + h, y1 = Track.heightAt(run.track, x1) + h, p = (k) => [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k - Math.sin(k * Math.PI) * 0.45];
    ctx.beginPath(); for (let i = 0; i <= 10; i++) { const a = p(i / 10); ctx[i ? 'lineTo' : 'moveTo'](a[0], a[1]); } Ink.stroke(ctx, LINE, 0.045);
    const cols = ['#e8463a', '#ffd23f', '#4fb3f0', '#8df26a', '#ff8fb0', '#ffffff', '#c78bea'];
    for (let i = 0; i < 7; i++) { const a = p((i + 0.5) / 7), s = Math.sin(Ink.phase('arch', 3 + fly * 3, t) + i) * 0.05 * (1 + fly), w = 0.07 + 0.1 * fly; Ink.poly(ctx, [[a[0] - w, a[1]], [a[0] + w, a[1]], [a[0] + s, a[1] - 0.42]]); Ink.ink(ctx, Ink.mix('#8d88b0', cols[i], Math.round(fly * 10) / 10), 0.035); }
    // the people: they wait; whoever hears the machine waves, and all jump when the post is here
    const near = Math.abs(run.car.body.x - q.x) < 26; (art.folk || FOLK).forEach((f, i) => People.folk(ctx, f, q.x + [2.95, 3.7, 6.85, 7.6][i], y + 0.05, t * (joy ? 1.4 : 1) + i, joy || !!o.alive || (near && i === 1)));
  }

  // ---------- bridges: posts, a hand rope that follows the planks, the planks ----------
  function bridge(ctx, br, o) {
    const d = br.def, P = br.planks.map((p) => lerp(p, o.alpha)); if (d.type === 'weak' && (d.ice || o.art.n === 4)) { ice(ctx, br, P, o); return; } const rope = '#e6c48c', h = 0.85, weak = d.type === 'weak';
    const post = o.art.block === 'roots' ? (x, y) => { Ink.tube(ctx, [[x - 0.05, y - 0.7], [x, y + 1.2], [x + 0.04, y + 2.7]], 0.42, o.art.trunk, Ink.dark(o.art.trunk, 0.55), 0.06); ctx.save(); ctx.translate(x, y + 2.35); ctx.scale(0.72, 0.72); Sprites.put(ctx, Sprites.get('postcap' + Math.round(x) % 2, [-1.6, -0.2, 1.6, 1.9], (c) => PlantsArt.cap(c, 0, 0, 1.45, 1.5, Math.round(x) % 2 ? '#e4543f' : '#e8973a', Ink.rng(4), 6))); ctx.restore(); Ink.box(ctx, x - 0.25, y + h - 0.02, x + 0.25, y + h + 0.22, 0.05); Ink.ink(ctx, '#e6c48c', W * 0.8); } : (x, y) => { ctx.beginPath(); ctx.moveTo(x, y - 0.4); ctx.lineTo(x, y + h + 0.2); Ink.stroke(ctx, LINE, 0.24); ctx.beginPath(); ctx.moveTo(x, y - 0.4); ctx.lineTo(x, y + h + 0.2); Ink.stroke(ctx, '#a86a3c', 0.14); Ink.circle(ctx, x, y + h + 0.22, 0.1); Ink.ink(ctx, '#c98a52', W * 0.8); };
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

  // thin ice over a lake: sheets that sink a little, cracks that grow with the weight, dark water below
  function ice(ctx, br, P, o) {
    const d = br.def, n = P.length, k = Math.max(0, Math.min(1.2, (br.load || 0) / (br.limitKg || 1e9))), y = Math.min(d.y0, d.y1);
    const g = ctx.createLinearGradient(0, y, 0, y - 6); g.addColorStop(0, '#3f8cc4'); g.addColorStop(1, '#1d3f7c'); ctx.fillStyle = g; ctx.fillRect(d.x0 + 0.02, y - 7, d.x1 - d.x0 - 0.04, 6.85);
    const edge = (i, s) => { const p = P[i], l = br.planks[i].len / 2, c = Math.cos(p[2]), q = Math.sin(p[2]); return [p[0] + s * c * l, p[1] + s * q * l + br.thick / 2]; };
    for (let i = 0; i < n;) {                                             // whole pieces between two breaks
      let e = i; while (e < n - 1 && Math.hypot(edge(e, 1)[0] - edge(e + 1, -1)[0], edge(e, 1)[1] - edge(e + 1, -1)[1]) < 0.22) e++;
      const top = [edge(i, -1)]; for (let j = i; j <= e; j++) top.push(edge(j, 1));
      ctx.beginPath(); top.forEach((p, j) => ctx[j ? 'lineTo' : 'moveTo'](p[0], p[1])); for (let j = top.length - 1; j >= 0; j--) ctx.lineTo(top[j][0], top[j][1] - 0.2 - 0.09 * Ink.hash(i * 7 + j)); ctx.closePath(); Ink.ink(ctx, '#a9e3f7', 0.045, '#4f86bb');
      ctx.beginPath(); top.forEach((p, j) => ctx[j ? 'lineTo' : 'moveTo'](p[0], p[1] - 0.045)); Ink.stroke(ctx, '#f4feff', 0.055); i = e + 1;
    }
    ctx.beginPath(); for (let i = 1; i < n; i += 3) { const p = P[i], s = 0.25 + Ink.hash(i) * 0.25; ctx.moveTo(p[0] - s, p[1] + 0.02); ctx.lineTo(p[0] - s * 0.2, p[1] - 0.1); } Ink.stroke(ctx, '#e6faff', 0.03);
    // thin ice shows what it is before anybody stands on it: dark cracks go right through it
    ctx.beginPath(); for (let i = 2; i < n - 2; i += 4) { const p = P[i], u = Ink.hash(i * 17), s = u > 0.5 ? 1 : -1; ctx.moveTo(p[0] - s * 0.5, p[1] + 0.07); ctx.lineTo(p[0] - s * 0.16, p[1]); ctx.lineTo(p[0] - s * 0.04, p[1] + 0.05); ctx.lineTo(p[0] + s * 0.14, p[1] - 0.09); ctx.lineTo(p[0] + s * 0.24, p[1] - 0.18); ctx.moveTo(p[0] - s * 0.16, p[1]); ctx.lineTo(p[0] - s * 0.26, p[1] - 0.15); ctx.moveTo(p[0] + s * 0.14, p[1] - 0.09); ctx.lineTo(p[0] + s * 0.52, p[1] - 0.03); } Ink.stroke(ctx, '#2f659f', 0.035);
    // the cracks run out from the heaviest place
    if (k > 0.35 || br.broken) { let w = 0; br.planks.forEach((p, i) => { if ((p.load || 0) > (br.planks[w].load || 0)) w = i; }); ctx.beginPath(); const N = Math.ceil((k - 0.3) * 9); for (let i = Math.max(0, w - N); i <= Math.min(n - 1, w + N); i++) { const p = P[i], u = Ink.hash(i * 13); ctx.moveTo(p[0] - 0.2, p[1] + 0.07); ctx.lineTo(p[0] - 0.05 + u * 0.1, p[1] - 0.02); ctx.lineTo(p[0] - 0.12 + u * 0.2, p[1] - 0.12); ctx.moveTo(p[0] - 0.05 + u * 0.1, p[1] - 0.02); ctx.lineTo(p[0] + 0.2, p[1] + 0.05); } Ink.stroke(ctx, k > 0.8 ? '#1f3f78' : '#3f73ad', 0.03 + 0.02 * Math.min(1, k)); }
  }

  // the rope of the winch
  function winch(ctx, run, c) {
    const r = run.gadget && run.gadget.rope; if (!r) return; const a = c.toWorld(c.g.x1 + 0.3, c.g.belly + 0.1), x = r.x, y = r.y;
    // the rope lies over the edge of a hill, it does not go through it: the upper hull of its two ends and the road between them
    const way = [a]; const add = (p) => { while (way.length > 1) { const q = way[way.length - 1], o = way[way.length - 2]; if ((q[0] - o[0]) * (p[1] - o[1]) - (q[1] - o[1]) * (p[0] - o[0]) < 0) break; way.pop(); } way.push(p); };
    for (let q = Math.ceil(a[0] + 0.8); q < x - 0.4; q += 0.5) add([q, Track.heightAt(run.track, q, c.y) + 0.07]); add([x, y]);
    ctx.beginPath(); way.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](p[0], p[1])); Ink.stroke(ctx, LINE, 0.085); Ink.stroke(ctx, '#e8dcc0', 0.035); Ink.circle(ctx, x, y, 0.09); Ink.ink(ctx, '#d8dfe8', 0.04);
  }
  // the pictures this road will need, as single steps (render/render.js paints them ahead of time)
  function prepare(ctx, run, art) {
    const seen = new Set(), out = [], n = run.track.n || 1, once = (key, fn) => { if (!seen.has(key)) { seen.add(key); out.push(fn); } };
    for (const q of run.things) {
      if (q.type === 'mailbox') once('m', () => ThingsArt.mailbox(ctx, 0, 0, false, 0)); else if (q.type === 'skydrop') once('sd', () => fallen(ctx, 0, 0, 0)); else if (q.type === 'cow') once('c', () => ThingsArt.cow(ctx, 0, 0, 0)); else if (q.type === 'sign') once('s' + q.key, () => ThingsArt.pic(ctx, 'sign', q.key || 'mark'));
      else if (q.type === 'boulder' || q.type === 'log') once(q.type + q.r, () => ThingsArt.pic(ctx, q.type, q.r || 0.4)); else if (q.type === 'puddle') once('p' + q.w, () => ThingsArt.pic(ctx, 'puddle', q.w || 2)); else if (PlantsArt.PLANTS.includes(q.type)) once(q.type, () => PlantsArt.plant(q.type, art, q.v || 0));
      else if (q.type === 'house' && q.kind !== 'start') { for (const on of [0, 1]) { out.push(() => VillageArt.house(ctx, art, n, on, 0)); out.push(() => VillageArt.house(ctx, art, n + 1, on, 0)); out.push(() => VillageArt.mark(ctx, art, on, 0)); } for (const f of art.folk || FOLK) out.push(() => People.folk(ctx, f, 0, 0, 0)); }
    }
    for (const br of run.bridges) if (art.block === 'roots') out.push(() => bridge(ctx, br, { art, alpha: 1, t: 0 }));
    return out;
  }
  return { back, solid, winch, lerp, prepare };
})();
