'use strict';

// School Defence — what the player is about to do, drawn over the yard: the free cells for a picked card (without those a boss
// covers: a tap there is a stone) with a ghost of the post and the cells it reaches, the area of a teacher under the finger with the zombies it will catch, the ring of the post
// whose card is open, the aim under the mouse, the arrow of a hint, the red light and the sign of a lane whose barricade does
// not hold, the sign of the lane that breaks first, the one a stone is meant for, and a ring where a tap did nothing else. Reads View.mark (spec/contracts.md › Render).

const Marks = (() => {
  const YES = '#fff6b0', NO = '#ff6a5e', EDGE = '#35263f';
  const wave = (n = 3) => 0.5 + 0.5 * Math.sin(View.clock * Math.PI * n);

  function cellBox(r, fill, line, w = 2, pad = 3) {
    const ctx = View.ctx;
    ctx.beginPath(); ctx.roundRect(r.x + pad, r.y + pad, r.w - pad * 2, r.h - pad * 2, r.w * 0.12);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (line) { ctx.strokeStyle = line; ctx.lineWidth = w; ctx.stroke(); }
  }
  // the cells a post reaches from (lane, col)
  function reach(kind, level, mastery, lane, col) {
    const st = postStats(kind, level, mastery);
    if (!st.range) return;
    const ctx = View.ctx, a = View.cellRect(lane, col), x1 = View.toPx(lane, Math.min(TARGET_X, col + 0.5 + st.range)).x, x0 = a.x + a.w;
    if (x1 <= x0) return;
    const g = ctx.createLinearGradient(x0, 0, x1, 0);
    g.addColorStop(0, 'rgba(255,240,130,0.5)'); g.addColorStop(1, st.range > 6 ? 'rgba(255,240,130,0.12)' : 'rgba(255,240,130,0.45)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.roundRect(x0, a.y + 5, x1 - x0, a.h - 10, 8); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2; ctx.setLineDash([9, 7]); ctx.lineDashOffset = -View.clock * 30; ctx.stroke(); ctx.setLineDash([]);
  }

  // A lane whose barricade broke or let somebody in flashes red as a whole, then its first cells glow while it is open:
  // the player looks at the place itself, no text has to name it.
  const FLASH = 1.6, GLOW = 2.6;                              // s; cells from the door
  const alarms = [-9, -9, -9, -9, -9];
  const alarm = (d) => { alarms[d.lane] = View.clock; };
  GameEvents.on('dayStart', () => alarms.fill(-9));
  GameEvents.on('barricadeBreak', alarm);
  GameEvents.on('through', alarm);
  function alarmed() {
    const ctx = View.ctx, g = View.geo;
    for (const lane of S.lanes) {
      const open = S.barricades[lane].broken && !S.result, k = (View.clock - alarms[lane]) / FLASH;
      if (k >= 1 && !open) continue;
      const a = View.cellRect(lane, 0), beat = 0.5 + 0.5 * Math.sin(View.clock * 9), far = k < 1 ? COLS : GLOW;
      const alpha = k < 1 ? Math.max(open ? 0.3 : 0, 0.62 * (1 - k * 0.6) * (0.55 + 0.45 * beat)) : 0.2 + 0.16 * beat;
      const x0 = a.x - g.cw * 0.1, x1 = a.x + g.cw * far, fill = ctx.createLinearGradient(x0, 0, x1, 0);
      fill.addColorStop(0, 'rgba(255,58,48,' + alpha.toFixed(3) + ')'); fill.addColorStop(1, 'rgba(255,58,48,' + (k < 1 ? alpha * 0.45 : 0).toFixed(3) + ')');
      ctx.fillStyle = fill; ctx.fillRect(x0, a.y + 1, x1 - x0, a.h - 2);
    }
  }

  // The lane that breaks first: its ground from the door to its first zombie is orange, arrows on it run to the door.
  function worstLane() {
    const lane = Danger.worst();
    if (lane === null || S.barricades[lane].broken || Shows.near().some((z) => lanesOf(z).includes(lane))) return;
    const ctx = View.ctx, g = View.geo, a = View.cellRect(lane, 0), first = Math.min(COLS, ...S.zombies.filter((z) => !zombieOut(z) && inLane(z, lane)).map((z) => z.x)), x0 = a.x - g.cw * 0.1, x1 = Math.max(a.x + g.cw * 0.6, View.toPx(lane, first).x);
    const now = Danger.urgent(), rgb = now ? '255,58,48' : '255,140,30', k = (now ? 0.34 : 0.26) + 0.12 * wave(now ? 3 : 1.5), fill = ctx.createLinearGradient(x0, 0, x1, 0);
    fill.addColorStop(0, 'rgba(' + rgb + ',' + k.toFixed(3) + ')'); fill.addColorStop(1, 'rgba(' + rgb + ',' + (k * 0.5).toFixed(3) + ')');
    ctx.fillStyle = fill; ctx.fillRect(x0, a.y + 1, x1 - x0, a.h - 2);
  }

  // A boss is two cells from the door: from its feet to the door its lane (the bus: both) is red, arrows run to the door, and
  // on the door hangs its face: this is the one that ends the day.
  const lanesOf = (z) => (z.flags.wide ? [z.lane, z.lane + 1] : [z.lane]);
  function bossPath() {
    const ctx = View.ctx, g = View.geo;
    for (const z of Shows.near()) for (const lane of lanesOf(z)) {
      const a = View.cellRect(lane, 0), x0 = a.x - g.cw * 0.1, x1 = Math.max(a.x + g.cw * 0.9, View.toPx(lane, z.x).x + g.cw * 0.35), beat = 0.5 + 0.5 * Math.sin(View.clock * 9), step = g.cw * 0.42, h = a.h * 0.3, y = a.y + a.h / 2;
      ctx.fillStyle = 'rgba(255,58,48,' + (0.42 + 0.3 * beat).toFixed(3) + ')'; ctx.fillRect(x0, a.y + 1, x1 - x0, a.h - 2);
      ctx.save(); ctx.beginPath(); ctx.rect(x0, a.y, x1 - x0, a.h); ctx.clip();
      ctx.strokeStyle = '#fff3b0'; ctx.lineWidth = Math.max(4, 7 * g.s); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath();
      for (let x = x1 - (View.clock * g.cw * 0.9) % step; x > x0 - step; x -= step) { ctx.moveTo(x + h * 0.45, y - h); ctx.lineTo(x - h * 0.45, y); ctx.lineTo(x + h * 0.45, y + h); }
      ctx.stroke(); ctx.restore();
    }
  }
  const faces = {};
  function bossAtDoor() {
    const ctx = View.ctx, g = View.geo, r = Math.min(g.cw * 0.27, g.ch * 0.44), size = Math.round(r * 1.5), key = size + '|' + View.size.k;
    if (faces.key !== key) { for (const k of Object.keys(faces)) delete faces[k]; faces.key = key; }
    for (const z of Shows.near()) for (const lane of lanesOf(z)) {
      const pic = faces[z.kind] || (faces[z.kind] = Art.iconEl(z.kind, size)), q = 1 + 0.12 * wave(4), x = View.toPx(lane, 0).x - g.cw * 0.26, y = View.cellRect(lane, 0).y + g.ch * 0.46;
      ctx.save(); ctx.translate(x, y); ctx.scale(q, q);
      ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.strokeStyle = EDGE; ctx.lineWidth = r * 0.36; ctx.stroke(); ctx.strokeStyle = '#ff3b30'; ctx.lineWidth = r * 0.24; ctx.stroke();
      ctx.drawImage(pic, -size / 2, -size / 2, size, size);
      ctx.restore();
    }
  }

  // under the figures
  function under() {
    const m = View.mark, ctx = View.ctx;
    alarmed();
    worstLane();
    bossPath();
    if (m.build) {
      const lantern = !POSTS[m.build], glow = 0.3 + 0.2 * wave(2), at = m.hover ? { lane: m.hover.lane, col: Math.floor(m.hover.x) } : null;
      let ok = false;
      for (const lane of S.lanes) for (let col = 0; col < BUILD_COLS; col++) {
        const free = lantern ? !S.blocked[lane + ',' + col] && !postAt(lane, col) : canBuild(m.build, lane, col).ok;
        if (!free) continue;
        const here = at && at.lane === lane && at.col === col;
        if (here) ok = true; else if (View.bossOver(lane, col)) continue;
        cellBox(View.cellRect(lane, col), here ? 'rgba(255,240,130,0.85)' : 'rgba(255,255,255,' + glow + ')', here ? EDGE : 'rgba(255,255,255,0.95)', here ? 3 : 2);
      }
      if (at && !ok) cellBox(View.cellRect(at.lane, at.col), 'rgba(255,90,80,0.4)', NO, 3);
      if (at && ok && !lantern) reach(m.build, 1, null, at.lane, at.col);
      m.ok = ok;
    }
    if (m.post !== null) {
      const p = S.posts.find((q) => q.id === m.post);
      if (p) { reach(p.kind, p.level, p.mastery, p.lane, p.col); cellBox(View.cellRect(p.lane, p.col), 'rgba(255,240,130,0.5)', '#ffd24a', 3.5, 1); }
    }
    if (m.teacher) area(m);
  }
  function area(m) {
    const ctx = View.ctx, st = teacherStats(m.teacher), g = View.geo;
    if (st.lane) {
      for (const lane of S.lanes) {
        const a = View.cellRect(lane, 0), here = m.hover && m.hover.lane === lane;
        cellBox({ x: a.x - g.cw * 0.3, y: a.y, w: g.cw * 9.2, h: a.h }, here ? 'rgba(150,240,160,0.5)' : 'rgba(255,255,255,' + (0.14 + 0.12 * wave(2)) + ')', here ? EDGE : 'rgba(255,255,255,0.8)', here ? 3 : 2);
      }
      return;
    }
    if (!m.hover) {
      // no finger on the yard yet: the whole yard waits
      const first = Math.min(...S.lanes), last = Math.max(...S.lanes), a = View.cellRect(first, 0);
      cellBox({ x: a.x, y: a.y, w: g.cw * 9, h: g.ch * (last - first + 1) }, 'rgba(255,255,255,' + (0.1 + 0.12 * wave(2)) + ')', '#ffffff', 3);
      return;
    }
    const p = View.toPx(m.hover.lane, m.hover.x), r = st.r;
    ctx.beginPath(); ctx.ellipse(p.x, p.y - g.ch * 0.16, r * g.cw, Math.min((r / AREA_LANE) * g.ch, g.ch * 5) * 0.88, 0, 0, Art.kit.TAU);
    ctx.fillStyle = 'rgba(255,240,130,0.4)'; ctx.fill();
    ctx.strokeStyle = EDGE; ctx.lineWidth = 4.5; ctx.stroke(); ctx.strokeStyle = YES; ctx.lineWidth = 2.5; ctx.stroke();
    // who will be caught
    for (const z of S.zombies) if (!zombieOut(z) && (st.sides === undefined ? inArea(z, m.hover.lane, m.hover.x, r) : laneGap(z, m.hover.lane) <= st.sides && Math.abs(z.x - m.hover.x) <= r)) ring(z, '#ffffff');
  }
  function ring(z, colour) {
    const b = View.headPx(z), g = View.geo, ctx = View.ctx;
    ctx.beginPath(); ctx.ellipse(b.x, b.y, b.half * 1.9, 9 * g.s, 0, 0, Art.kit.TAU);
    ctx.strokeStyle = EDGE; ctx.lineWidth = 5; ctx.stroke(); ctx.strokeStyle = colour; ctx.lineWidth = 2.5; ctx.stroke();
  }

  // over everything
  function over() {
    const m = View.mark, ctx = View.ctx, g = View.geo;
    if (m.build && m.hover && m.ok && POSTS[m.build]) {
      const p = View.toPx(m.hover.lane, Math.floor(m.hover.x) + 0.5);
      ctx.globalAlpha = 0.72;
      View.at(p.x, p.y - (2 + 2 * wave(2)) * g.s);
      Art.fast.post(ctx, m.build, { t: View.clock, level: 1, shoot: 1, hp: 1, seed: S.nextId });
      ctx.globalAlpha = 1;
      View.flat();
    }
    danger();
    bossAtDoor();
    if (S.weather.night) blind();
    taps();
    const z = m.aim && !m.teacher ? S.zombies.find((q) => q.id === m.aim) : null, k = (View.clock - meantAt) / MEANT, hit = k < 1 ? S.zombies.find((q) => q.id === meant) : null;
    if (z && !zombieOut(z)) { Crowd.outlined(z, YES, 1); aimAt(z); }
    if (hit && hit !== z) Crowd.outlined(hit, YES, Math.min(1, (1 - k) * 4));
    if (m.tip) arrow(m.tip);
  }
  // a finger has no pointer: the zombie a tap or a held finger throws at stands out for a moment, until the stone is there
  const MEANT = 0.55;                   // s
  let meant = 0, meantAt = -9;
  function meantFor(z) { meant = z.id; meantAt = View.clock; }
  GameEvents.on('dayStart', () => { meantAt = -9; });
  function aimAt(z) {
    const ctx = View.ctx, b = View.headPx(z), y = b.y - b.tall * 0.55, r = 17 + 2 * wave(2), ready = S.hero.reload <= 0;
    for (const [c, w] of [[EDGE, 5.5], [ready ? '#ffffff' : '#ffd24a', 2.8]]) {
      ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath();
      for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.4; ctx.moveTo(b.x + Math.cos(a) * r, y + Math.sin(a) * r); ctx.arc(b.x, y, r, a, a + 0.8); }
      ctx.stroke();
    }
  }
  // a tap that did nothing else: a ring runs out from the finger
  let rings = [];
  const RING = 0.35;
  function tapped(x, y) { rings.push({ x, y, at: View.clock }); }
  function taps() {
    if (!rings.length) return;
    const ctx = View.ctx;
    rings = rings.filter((q) => View.clock - q.at < RING);
    for (const q of rings) {
      const k = (View.clock - q.at) / RING;
      ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(q.x, q.y, 6 + 18 * k, 0, 7); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  // A barricade that will not hold much longer, or does not hold any more: a small sign at the top of it, beside the repair
  // button and off the zombies at the door. The lane that breaks first (render/danger.js) has the one big sign that beats: orange
  // while there is time, then red.
  function danger() {
    const ctx = View.ctx, g = View.geo;
    const taken = Shows.near().flatMap(lanesOf);          // a boss at the door has a sign of its own
    for (const lane of S.lanes) {
      const b = S.barricades[lane];
      const worst = lane === Danger.worst();
      if (S.result || taken.includes(lane) || (!worst && !b.broken && b.hp / b.hpMax > BARRICADE_DANGER)) continue;
      const p = View.toPx(lane, 0), q = worst ? wave(4) : 0, x = p.x - 32 * g.s, y = p.y - 78 * g.s, r = (worst ? 13 + q * 3 : 8) * Math.max(1, g.s), soon = worst && !Danger.urgent() && !b.broken;
      if (worst) { const k = (View.clock * 1.4) % 1; ctx.globalAlpha = 1 - k; ctx.strokeStyle = soon ? '#ff9a2e' : '#ff4b41'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y, r * (1 + k), 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
      ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = soon ? '#f58a1f' : q > 0.5 ? '#ff4b41' : '#e02f2a'; ctx.fill(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = r * 0.28; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x, y - r * 0.5); ctx.lineTo(x, y + r * 0.05); ctx.moveTo(x, y + r * 0.5); ctx.lineTo(x, y + r * 0.51); ctx.stroke();
    }
  }
  // At night: a post that would shoot, but the zombie in front of it walks in the dark. Now and then, a few times a day, it
  // wonders aloud: "?".
  const WONDER = 1.4, WONDER_EVERY = 5, WONDER_MOST = 6;       // s, s, times a day
  let wonder = null, wonderAt = -9, wondered = 0;
  GameEvents.on('dayStart', () => { wonder = null; wonderAt = -9; wondered = 0; });
  function blind() {
    if (!wonder && wondered < WONDER_MOST && View.clock - wonderAt > WONDER_EVERY) {
      wonderAt = View.clock - WONDER_EVERY + 0.5;               // the next look in half a second
      for (const p of S.posts) {
        const def = POSTS[p.kind], x = p.col + 0.5, st = def.rate && def.act !== 'drone' && postStats(p.kind, p.level, p.mastery);
        if (!st || p.off > S.time || S.time - p.shotAt < 1.5) continue;
        const near = S.zombies.filter((z) => !zombieOut(z) && inLane(z, p.lane) && z.x > x && z.x <= Math.min(x + st.range, TARGET_X));
        if (!near.length || near.some(canAim)) continue;
        wonder = { p, at: View.clock }; wondered++;
        break;
      }
    }
    if (!wonder) return;
    const k = (View.clock - wonder.at) / WONDER;
    if (k >= 1 || !S.posts.includes(wonder.p)) { wonder = null; wonderAt = View.clock; return; }
    const ctx = View.ctx, s = Math.max(1, View.geo.s * 1.15), at = View.toPx(wonder.p.lane, wonder.p.col + 0.5), q = Art.kit.back(Math.min(1, k * 5)) * Math.min(1, (1 - k) * 6);
    ctx.save(); ctx.translate(at.x + 13 * s, at.y - View.geo.ch * 0.98 - 3 * s * Math.sin(k * 9)); ctx.scale(s * q, s * q); ctx.rotate(0.12 * Math.sin(k * 14));
    ctx.beginPath(); ctx.arc(0, 0, 13, 0, 7); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.strokeStyle = EDGE; ctx.lineWidth = 2.6; ctx.stroke();
    ctx.lineCap = 'round'; ctx.lineWidth = 3.6; ctx.beginPath(); ctx.arc(0, -3, 4.4, Math.PI * 1.05, Math.PI * 2.35); ctx.quadraticCurveTo(0, 1.4, 0, 3.2); ctx.moveTo(0, 8); ctx.lineTo(0, 8.1); ctx.stroke();
    ctx.restore();
  }
  // the arrow of a hint: over a zombie ('zombie': the one nearest to the school; { z }: this one), or over a cell
  function arrow(tip) {
    let x, y;
    if (tip === 'zombie' || tip.z) {
      let z = tip.z || null;
      if (!z) for (const q of S.zombies) if (!zombieOut(q) && q.x < 9.5 && (!z || q.x < z.x)) z = q;
      if (!z || zombieOut(z)) return;
      const b = View.headPx(z); x = b.x; y = b.y - b.tall - 6;
    } else if (tip === 'barricade') {
      const b = S.lanes.map((l) => S.barricades[l]).sort((a, c) => a.hp / a.hpMax - c.hp / c.hpMax)[0], m = View.mendRect(b.lane);
      x = m.x + m.w / 2; y = m.y - 3;
    } else { const r = View.cellRect(tip.lane, tip.col); x = r.x + r.w / 2; y = r.y + (tip.post ? -6 : r.h * 0.45); }
    const ctx = View.ctx, s = Math.max(1, View.geo.s * 1.2), up = 5 + 6 * Math.abs(Math.sin(View.clock * 5));
    ctx.save(); ctx.translate(x, y - up * s); ctx.scale(s, s); ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-13, -15); ctx.lineTo(-5.5, -15); ctx.lineTo(-5.5, -32); ctx.lineTo(5.5, -32); ctx.lineTo(5.5, -15); ctx.lineTo(13, -15); ctx.closePath();
    ctx.fillStyle = '#ffd24a'; ctx.fill(); ctx.strokeStyle = EDGE; ctx.lineWidth = 3; ctx.stroke(); ctx.restore();
  }
  return { under, over, tapped, meantFor };
})();
