'use strict';

// Lift Logic — draws the building of the run as a cut-away doll's house: the floors with their interiors and
// numbers, each landing's call buttons and its queue (moods and, small, where each person is going), the
// shafts with the cabins, their displays and say bubbles, the plan as numbered flags next to the shaft, the
// people walking away (walking in and the errands: render/walkers.js), the floating words, the variables shown
// with `show variable`, and the Lift's eyes (what the lift can't sense goes grey), a lift out of order, the
// floors a lift of a zone passes by (dark in its shaft), the wind, and the minimap of a tall building
// (render/minimap.js). Reads `run`, never changes it. Used by game.js every frame.

const BuildingView = (() => {
  const { ctx, st } = View;
  const FONT = '"Segoe UI", Arial, sans-serif';

  // what the view shows when nothing runs yet: the mission's building, empty
  function draw(dt) {
    if (!run) return;
    const g = View.layout();
    const s = st.scale;
    ctx.setTransform(s, 0, 0, s, 0, 0);
    const b = run.building;
    // sky and ground
    const sky = ctx.createLinearGradient(0, 0, 0, st.h);
    sky.addColorStop(0, b.sky || '#cfe6f5');
    sky.addColorStop(1, shade(b.sky || '#cfe6f5', 0.4));
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, st.w, st.h);
    // wind: white streaks blowing across the sky
    if (run.weather === 'windy') {
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
      for (let k = 0; k < 9; k++) {
        const y = (k * 97) % Math.max(60, st.h * 0.8) + 10, x = ((run.t * 160 + k * 211) % (st.w + 120)) - 60;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 25, y - 6, x + 50, y); ctx.stroke();
      }
    }
    ctx.fillStyle = '#7cb342';
    ctx.fillRect(0, g.baseY, st.w, st.h - g.baseY + 2);
    ctx.fillStyle = '#9e9e9e';
    ctx.fillRect(0, g.baseY + 4, st.w, Math.max(4, g.ground * 0.35));

    // the floors (a room's name ends before the minimap)
    const labelW = st.w - g.roomsX - (g.totalH > g.view + g.fh * 0.5 ? 24 : 0);
    for (let i = 0; i < g.n; i++) {
      const y = g.floorY(i);
      if (y > st.h || y + g.fh < 0) continue;
      const label = run.floors[i];
      Art.interior(ctx, b, label, run.floors[g.n - 1], g.roomsX, y, st.w - g.roomsX, g.fh, labelW);
      ctx.fillStyle = i % 2 ? shade(b.wall, -0.06) : shade(b.wall, -0.1);
      ctx.fillRect(g.numW, y, g.landW, g.fh);
      ctx.fillStyle = shade(b.trim, 0.2);
      ctx.fillRect(g.numW, y + g.fh - 3, g.landW, 3);
      // the number
      ctx.fillStyle = shade(b.trim, -0.3);
      ctx.fillRect(0, y, g.numW, g.fh);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold ' + Math.round(clamp(g.fh * 0.36, 11, 18)) + 'px ' + FONT;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(floorText(label), g.numW / 2, y + g.fh / 2);
    }
    // the roof
    const roofY = g.floorY(g.n - 1);
    ctx.fillStyle = shade(b.trim, -0.15);
    ctx.fillRect(0, roofY - 6, st.w, 6);

    // the shafts, each with the gutter of its plan's flags on the right
    for (const L of run.lifts) {
      const x = g.shaftLeft(L.n - 1);
      if (g.fw) { ctx.fillStyle = '#3b4655'; ctx.fillRect(x + g.sw, roofY, g.fw, g.baseY - roofY); }
      ctx.fillStyle = '#2c3440';
      ctx.fillRect(x, roofY, g.sw, g.baseY - roofY);
      ctx.fillStyle = '#3a4452';
      ctx.fillRect(x + g.sw / 2 - 1, roofY, 2, g.baseY - roofY);
      // the floors a lift of a zone passes without doors
      if (L.zone) {
        ctx.fillStyle = 'rgba(0,0,0,0.4)';
        for (let i = 0; i < g.n; i++) {
          const y = g.floorY(i);
          if (y > st.h || y + g.fh < 0 || Lift.canStopAt(L, run.floors[i])) continue;
          ctx.fillRect(x, y, g.sw, g.fh);
        }
      }
    }

    Walkers.drawBack(g);
    drawQueues(g, dt);
    // the call buttons, by the first shaft: over the queue, so a lit button is never hidden
    for (let i = 0; i < g.n; i++) {
      const y = g.floorY(i);
      if (y > st.h || y + g.fh < 0) continue;
      const h = run.hall[i];
      Art.callButtons(ctx, g.shaftX - 9, y + g.fh * 0.45, clamp(g.fh * 0.09, 3, 6), h.up, h.down, i < g.n - 1, i > 0, h.emergency);
    }

    // the cabins (without the riders still walking in)
    const walkingIn = Walkers.inside();
    for (const L of run.lifts) {
      const x = g.shaftLeft(L.n - 1), y = g.baseY - (L.pos + 1) * g.fh;
      ctx.strokeStyle = '#7d8a99'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x + g.sw / 2, roofY); ctx.lineTo(x + g.sw / 2, y + 2); ctx.stroke();
      Art.cabin(ctx, x + 3, y + 4, g.sw - 6, g.fh - 6, L, { grey: st.eyes || !L.working, hide: walkingIn });
      if (!L.working || L.failing) outOfOrder(x, y, g, L.working);
      if (run.lifts.length > 1 && st.follow === L.n) { ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 2; ctx.strokeRect(x + 1, y + 2, g.sw - 2, g.fh - 2); }
      // the display with the lift's letter over it; at the top floor it slides down onto the cabin, so the letter stays on screen
      const ds = clamp(g.fh * 0.22, 12, 15), letter = run.lifts.length > 1 ? L.letter : '';
      const dTop = ds * 1.15 + (letter ? Math.max(11, Math.round(ds * 0.8)) + 2 : 0) + 1;
      Art.display(ctx, x + g.sw / 2, Math.max(y + 3, dTop), Lift.floor(L), L.moving ? Lift.direction(L) : arrowShown(L), ds, letter, Minimap.color(L));
      drawPlan(g, L, x);
      if (L.say) bubble(x + g.sw / 2, y - clamp(g.fh * 0.3, 12, 20), L.say.text);
    }

    Walkers.drawFront(g, dt);
    drawLeaving(g, dt);
    drawWords(g, dt);
    // a tall building scrolled up: its lower floors go under a band at the bottom, where the HUD chips sit
    if (g.baseY > st.h - g.ground + 1) {
      ctx.fillStyle = 'rgba(19,32,45,0.92)';
      ctx.fillRect(0, st.h - g.ground, st.w, g.ground);
    }
    drawMonitors(g);
    Minimap.draw(g);
  }

  // a lift out of order: yellow and black stripes over the cabin and a sign; a lift about to break: a ⚠
  function outOfOrder(x, y, g, still) {
    const cx = x + g.sw / 2, cy = y + g.fh / 2;
    if (still) {
      Icons.draw(ctx, '⚠', cx, y + g.fh * 0.22, Math.round(clamp(g.fh * 0.36, 11, 18)), '#ffd23f');
      return;
    }
    ctx.save();
    ctx.beginPath(); ctx.rect(x + 3, y + g.fh * 0.38, g.sw - 6, g.fh * 0.24); ctx.clip();
    for (let k = -2; k < 8; k++) {
      ctx.fillStyle = k % 2 ? '#1b1b1b' : '#ffd23f';
      ctx.beginPath();
      const sx = x + k * g.sw / 6;
      ctx.moveTo(sx, y + g.fh * 0.62); ctx.lineTo(sx + g.sw / 6, y + g.fh * 0.62); ctx.lineTo(sx + g.sw / 3, y + g.fh * 0.38); ctx.lineTo(sx + g.sw / 6, y + g.fh * 0.38); ctx.fill();
    }
    ctx.restore();
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    const fs = Math.round(clamp(g.fh * 0.17, 10, 12));
    ctx.font = 'bold ' + fs + 'px ' + FONT;
    const text = tr('Out of order');
    const tw = ctx.measureText(text).width + 8;
    roundRect(ctx, cx - tw / 2, cy - fs * 2.2, tw, fs + 4, 3); ctx.fill();
    ctx.fillStyle = '#ffd23f'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, cx, cy - fs * 1.7 + 1);
  }

  // a floor number as written: −1 with a real minus sign
  function floorText(f) { return String(f).replace('-', '−'); }

  function arrowShown(L) { return L.doorPhase !== 'closed' ? Lift.arrow(L) : (L.plan.length ? Lift.arrow(L) : 'none'); }

  // the waiting people, each eased toward its place in the queue
  function drawQueues(g, dt) {
    const seen = {};
    for (let i = 0; i < g.n; i++) {
      const q = run.queues[i];
      const y = g.floorY(i) + g.fh - 3;
      const gap = Math.min(g.fh * 0.34, (g.queueX - g.numW - 8) / Math.max(1, q.length));
      let tagLeft = Infinity; // the left edge of the last tag drawn: a tag that would overlap it is left out
      q.forEach((p, k) => {
        const tx = g.queueX - k * gap;
        const pos = st.pos[p.id] || (st.pos[p.id] = { x: g.numW + 6, y, person: p });
        pos.x += (tx - pos.x) * Math.min(1, dt * 8);
        pos.y = y;
        pos.person = p;
        seen[p.id] = true;
        if (y < -g.fh || y > st.h + g.fh) return;
        Art.person(ctx, pos.x, y, g.fh * 0.78, p, { grey: st.eyes, mood: p.mood, walk: Math.abs(tx - pos.x) > 1 ? run.t * 12 : 0 });
        if (!st.eyes) {
          ctx.fillStyle = 'rgba(255,255,255,0.85)';
          const fs = Math.round(clamp(g.fh * 0.2, 10, 12));
          ctx.font = 'bold ' + fs + 'px ' + FONT;
          ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
          const tag = floorText(p.to);
          const tw = Math.max(fs * 1.6, ctx.measureText(tag).width + 6);
          if (pos.x + tw / 2 > tagLeft - 1) return;
          tagLeft = pos.x - tw / 2;
          // inside its own floor, never over the feet of the queue above
          const top = Math.max(y - g.fh * 0.86 - fs, g.floorY(i) + 1);
          roundRect(ctx, pos.x - tw / 2, top, tw, fs + 2, 3); ctx.fill();
          ctx.fillStyle = p.dir === 'up' ? '#2e7d32' : '#c62828';
          ctx.fillText(tag, pos.x, top + fs + 1);
        }
      });
    }
    for (const id of Object.keys(st.pos)) if (!seen[id]) delete st.pos[id];
  }

  // the plan: a numbered flag at each floor of it, in the lift's own gutter and its colour (the minimap's);
  // the next stop in the full colour, the later ones lighter
  function drawPlan(g, L, x) {
    if (!g.fw) return;
    const fx = x + g.sw + 2, c = Minimap.color(L);
    L.plan.forEach((f, k) => {
      const i = floorIndex(f);
      if (i < 0) return;
      const y = g.floorY(i) + g.fh * 0.5 - 8;
      ctx.fillStyle = '#5d4037'; ctx.fillRect(fx, y, 2, 18);
      ctx.fillStyle = k === 0 ? c : shade(c, 0.45);
      ctx.beginPath(); ctx.moveTo(fx + 2, y); ctx.lineTo(fx + 15, y); ctx.lineTo(fx + 12, y + 7); ctx.lineTo(fx + 15, y + 14); ctx.lineTo(fx + 2, y + 14); ctx.fill();
      ctx.fillStyle = '#13202d'; ctx.font = 'bold ' + (k < 9 ? 11 : 9) + 'px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(k + 1), fx + 8, y + 7.5);
    });
  }

  function bubble(x, y, text) {
    text = String(text).slice(0, 40);
    ctx.font = 'bold 13px ' + FONT;
    const w = Math.max(30, ctx.measureText(text).width + 16), h = 24;
    const bx = clamp(x - w / 2, 4, st.w - w - 4);
    ctx.fillStyle = '#ffffff';
    roundRect(ctx, bx, y - h, w, h, 10); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x - 5, y - 1); ctx.lineTo(x + 5, y - 1); ctx.lineTo(x, y + 7); ctx.fill();
    ctx.strokeStyle = '#3d7be0'; ctx.lineWidth = 1.5; roundRect(ctx, bx, y - h, w, h, 10); ctx.stroke();
    ctx.fillStyle = '#1b2733'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    Icons.drawText(ctx, text, bx + 8, y - h / 2 + 1, '#1b2733', (part, px) => ctx.fillText(part, px, y - h / 2 + 1));
  }

  // people who got off walk into the rooms; people who gave up walk to the stairs
  function drawLeaving(g, dt) {
    st.leaving = st.leaving.filter((l) => (l.t += dt) < 1.6);
    for (const l of st.leaving) {
      const i = floorIndex(l.floor);
      const y = g.floorY(i) + g.fh - 3;
      const x0 = l.x0 !== undefined ? l.x0 : l.toStairs ? g.queueX : g.shaftLeft(l.lift - 1) + g.sw / 2;
      const x = x0 + l.dir * l.t * g.fh * 1.6;
      Art.person(ctx, x, y, g.fh * 0.78, l.person, { grey: st.eyes, mood: l.toStairs ? 3 : 0, alpha: clamp(1.6 - l.t, 0, 1), walk: l.t * 14, item: l.item });
    }
  }

  function drawWords(g, dt) {
    st.words = st.words.filter((w) => (w.t += dt) < 1.8);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const w of st.words) {
      const i = floorIndex(w.floor);
      const y = (w.floor !== undefined ? g.floorY(i) + g.fh * 0.3 : w.y) - w.t * 24;
      const x = w.lift ? g.shaftLeft(w.lift - 1) + g.sw / 2 : w.x;
      ctx.globalAlpha = clamp(1.8 - w.t, 0, 1);
      ctx.font = 'bold 14px ' + FONT;
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.55)';
      ctx.strokeText(w.text, x, y);
      ctx.fillStyle = w.color || '#ffffff';
      ctx.fillText(w.text, x, y);
      ctx.globalAlpha = 1;
    }
  }

  // in the ground strip on the left (the HUD chips sit on the right), more of them stacked upwards
  function drawMonitors(g) {
    const names = Object.keys(run.monitors || {});
    if (!names.length) return;
    const L = run.lifts[st.follow - 1] || run.lifts[0];
    let y = st.h - g.ground / 2 - 11;
    ctx.font = 'bold 12px ' + FONT;
    for (const n of names) {
      const v = VM.toStr(VM.peek(n, L));
      const text = n + ': ' + v;
      const w = ctx.measureText(text).width + 18;
      ctx.fillStyle = '#e8573a'; roundRect(ctx, 36, y, w, 22, 11); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(text, 45, y + 11);
      y -= 26;
    }
  }

  // floating words and walking people from the run's events
  GameEvents.on('delivered', (e) => {
    // someone on an errand walks to the mailbox / the pile instead (render/walkers.js)
    if (!Walkers.takes(e.person)) st.leaving.push({ person: e.person, floor: e.person.to, lift: e.lift.n, dir: 1, t: 0 });
    View.word('+1', 0, 0, '#7CFC9A');
    st.words[st.words.length - 1].floor = e.person.to;
    st.words[st.words.length - 1].lift = e.lift.n;
  });
  GameEvents.on('gaveUp', (e) => {
    st.leaving.push({ person: e.person, floor: e.person.from, dir: -1, toStairs: true, t: 0 });
    View.word(tr('I\'ll take the stairs!'), 0, 0, '#ff8a80');
    const w = st.words[st.words.length - 1];
    w.floor = e.person.from;
    w.x = View.layout().numW + View.layout().landW * 0.5;
  });
  GameEvents.on('tooHeavy', (e) => {
    View.word(tr('Too heavy!'), 0, 0, '#ffcc80');
    const w = st.words[st.words.length - 1];
    w.floor = e.person.from; w.lift = e.lift.n;
  });
  GameEvents.on('broken', (e) => {
    View.word(tr('Out of order!'), 0, 0, '#ffd23f');
    const w = st.words[st.words.length - 1];
    w.floor = Lift.floor(e.lift); w.lift = e.lift.n;
  });
  GameEvents.on('leftBehind', (e) => {
    View.word(tr('Wait for me!'), 0, 0, '#ffcc80');
    const w = st.words[st.words.length - 1];
    w.floor = e.person.from;
    w.x = View.layout().queueX - 6;
  });
  GameEvents.on('transfer', (e) => {
    View.word(tr('Change lifts!'), 0, 0, '#b3e5fc');
    const w = st.words[st.words.length - 1];
    w.floor = e.person.from; w.lift = e.lift.n;
  });
  GameEvents.on('furious', (e) => {
    View.word(tr('Grr!'), 0, 0, '#ff5252');
    const w = st.words[st.words.length - 1];
    w.floor = e.person.from;
    w.x = View.layout().queueX - 6;
  });

  return { draw };
})();
