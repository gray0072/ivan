'use strict';

// Dev Life — render/desk.js: the desk close-up (spec/screens.md › The main screen, spec/computer.md › The desk and
// the workplace): the wall in the light of the hour, the desk, the monitor(s) or the laptop with lines of code on
// the screen, the keyboard, the mouse, the lamp and its warm light at night, the headphones, the webcam, the chair
// in front, the main computer's tower beside the desk (its glow), and the extras — a plant, books on a shelf, a
// poster or a family photo on the wall, a whiteboard, a rug, the cat's bed. Every item is the one in S.desk, drawn
// by art/pc-parts.js in its desk view, so the room changes as the player buys. Used by the 🖥️ tab (ui/tabs/pc.js);
// the scene may use it for its zoom. Owner: session 4 · track C (PC building). Contract: spec/contracts.md › Drawing.
//
//   DeskView.draw(ctx, rect, S, t)   rect in CSS px; t a time in seconds (the code scrolls with it; 0 = still)
//   DeskView.items(S) → [{ id, slot, r }]   the items and where they were drawn (fractions of the rect)

const DeskView = (() => {
  const ASPECT = 1.9;        // the stage's width / height; a wider or taller rect gets margins of wall and floor
  const CODE = ['#7fb6ff', '#f2b15a', '#8fd4a8', '#e98aa8', '#c8ccd6'];

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function fit(aspect, box) {
    let w = box.w, h = box.w / aspect;
    if (h > box.h) { h = box.h; w = box.h * aspect; }
    return { x: box.x + (box.w - w) / 2, y: box.y + box.h - h, w, h };       // standing on the box's bottom
  }
  function art(ctx, id, r, lit) {
    if (!id || !r) return null;
    try {
      const a = PartsArt.aspect(id, 'desk') || 1;
      const q = fit(a, r);
      PartsArt.draw(ctx, id, q.x, q.y, q.w, q.h, { view: 'desk', lit: !!lit });
      return q;
    } catch (e) { return null; }
  }
  const has = (list, re) => list.find((id) => re.test(id)) || null;

  // where each thing goes, as fractions of the stage
  function plan(s) {
    const it = (s.desk && s.desk.items) || {};
    const extras = (s.desk && s.desk.extras) || [];
    const c = s.computer || { machines: [] };
    const main = c.machines.find((m) => m.id === c.main) || c.machines[0] || null;
    const laptop = !main || main.kind === 'laptop' || main.kind === 'mac';
    const out = [];
    const put = (id, slot, x, y, w, h, o) => { if (id) out.push(Object.assign({ id, slot, r: { x, y, w, h } }, o || {})); };
    const top = 0.6;                                      // the desk's top, from the stage's top
    put(has(extras, /poster|figure/), 'decor', 0.06, 0.1, 0.16, 0.26);
    put(has(extras, /shelf/), 'shelf', 0.74, 0.06, 0.22, 0.16);
    put(has(extras, /whiteboard/), 'whiteboard', 0.74, 0.08, 0.2, 0.26);
    put(has(extras, /panel/), 'panels', 0.02, 0.06, 0.1, 0.4);
    put(has(extras, /rug/), 'rug', 0.25, 0.9, 0.5, 0.1);
    // the desk keeps its drawing's proportions, centred in its slot: a small desk is narrower than the slot, so
    // what stands on it is placed along the desk actually drawn (x0..x1), never in the air beside it
    const deskId = it.desk || 'small-desk';
    let dw = 0.76;
    try { dw = Math.min(0.76, (0.4 * (PartsArt.aspect(deskId, 'desk') || 1.9)) / ASPECT); } catch (e) { /* the slot's width */ }
    const x0 = 0.5 - dw / 2 + 0.01, x1 = 0.5 + dw / 2 - 0.01;
    put(deskId, 'desk', 0.12, top, 0.76, 0.4);
    // the big plant stands on the floor left of the desk
    const big = has(extras, /plant-big/);
    if (big) put(big, 'plant', Math.max(0.01, x0 - 0.13), 0.66, 0.12, 0.34);
    const mon = it.monitor;
    const mw = Math.min(/dual|two/.test(mon || '') ? 0.56 : 0.4, dw * 0.8);
    if (mon) put(mon, 'monitor', 0.5 - mw / 2, 0.12, mw, top - 0.1, { lit: true, code: true });
    const lw = mon ? 0.16 : Math.min(0.28, dw * 0.7);
    if (laptop && main) put(main.model || 'old-laptop-2006', 'laptop', mon ? Math.min(x1 - lw, 0.66) : 0.5 - lw / 2, mon ? top - 0.17 : 0.34, lw, mon ? 0.17 : top - 0.32, { lit: true, code: !mon });
    put(it.webcam, 'webcam', 0.46, 0.06, 0.08, 0.07);
    const kw = Math.min(0.26, dw * 0.5);
    if (it.keyboard) put(it.keyboard, 'keyboard', 0.5 - kw / 2 - 0.02, top - 0.06, kw, 0.07);
    if (it.mouse) put(it.mouse, 'mouse', 0.5 + kw / 2, top - 0.06, 0.04, 0.06);
    // the ends of the desk: the lamp and the photo on the left, the small plant, the headphones and the mic on the right
    put(it.lamp && it.lamp !== 'ceiling-light' && it.lamp !== 'window-place' ? it.lamp : null, 'lamp', x0, top - 0.3, 0.12, 0.3, { lit: true });
    put(has(extras, /photo/), 'decor', x0 + (it.lamp && it.lamp !== 'ceiling-light' && it.lamp !== 'window-place' ? 0.11 : 0.01), top - 0.1, 0.06, 0.1);
    const small = has(extras, /plant-small/);
    let rx = x1;
    if (small) { put(small, 'plant', rx - 0.07, top - 0.2, 0.07, 0.2); rx -= 0.075; }
    if (it.headphones) { put(it.headphones, 'headphones', rx - 0.08, top - 0.11, 0.08, 0.1); rx -= 0.08; }
    put(has(extras, /mic/), 'mic', rx - 0.05, top - 0.18, 0.05, 0.17);
    if (!laptop && main) put(main.parts.case || main.model, 'pc', 0.88, 0.42, 0.12, 0.58, { lit: true });
    put(it.chair, 'chair', 0.5, 0.52, 0.22, 0.48);
    put(has(extras, /cat/), 'decor', 0.0, 0.84, 0.14, 0.16);
    return out;
  }

  function draw(ctx, rect, s, t) {
    if (!s) return;
    const hourF = (s.hour % 24) + (s.frac || 0);
    const d = Cal.date(Cal.dayOfHour(s.hour));
    const pal = Palette.at(hourF, Cal.season(d.m));
    // the wall and the floor
    ctx.save();
    ctx.beginPath(); ctx.rect(rect.x, rect.y, rect.w, rect.h); ctx.clip();
    const g = ctx.createLinearGradient(0, rect.y, 0, rect.y + rect.h);
    g.addColorStop(0, pal.wall); g.addColorStop(0.78, pal.wallShade); g.addColorStop(0.78, pal.floor); g.addColorStop(1, pal.floor);
    ctx.fillStyle = g; ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
    // the stage: a fixed shape inside the rect
    const st = fit(ASPECT, { x: rect.x, y: rect.y, w: rect.w, h: rect.h });
    const S2 = (r) => ({ x: st.x + r.x * st.w, y: st.y + r.y * st.h, w: r.w * st.w, h: r.h * st.h });
    const night = pal.night || 0;
    const lamp = (s.desk && s.desk.items && s.desk.items.lamp) || 'ceiling-light';
    for (const p of plan(s)) {
      const r = S2(p.r);
      if (p.slot === 'monitor' || p.slot === 'laptop') {
        if (night > 0.2) glow(ctx, r, 'rgba(140, 180, 255, ' + (0.22 * night) + ')');
        const q = art(ctx, p.id, r, true);
        if (q && p.code) code(ctx, q, p.slot === 'laptop', t, s);
      } else if (p.slot === 'lamp') {
        if (night > 0.2) glow(ctx, { x: r.x, y: r.y + r.h * 0.4, w: r.w * 2, h: r.h }, 'rgba(255, 200, 120, ' + (0.4 * night) + ')');
        art(ctx, p.id, r, night > 0.2);
      } else if (p.slot === 'pc') {
        const q = art(ctx, p.id, r, true);
        if (q) { ctx.fillStyle = 'rgba(126, 224, 168, 0.9)'; ctx.beginPath(); ctx.arc(q.x + q.w * 0.82, q.y + q.h * 0.06, Math.max(1.5, q.w * 0.03), 0, Math.PI * 2); ctx.fill(); }
      } else art(ctx, p.id, r, false);
    }
    // the evening: the room darker, the warm light of a lamp
    if (night > 0.05) {
      ctx.fillStyle = 'rgba(14, 18, 34, ' + (0.38 * night * (lamp === 'ceiling-light' ? 0.6 : 1)) + ')';
      ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
    }
    ctx.restore();
  }
  function glow(ctx, r, col) {
    const cx = r.x + r.w / 2, cy = r.y + r.h / 2, rad = Math.max(r.w, r.h) * 0.9;
    const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, rad);
    g.addColorStop(0, col); g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g; ctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
  }
  // lines of code on the screen: coloured bars like an editor, scrolling with t
  function code(ctx, q, laptop, t, s) {
    const sx = q.x + q.w * (laptop ? 0.16 : 0.06), sw = q.w * (laptop ? 0.68 : 0.88);
    const sy = q.y + q.h * (laptop ? 0.08 : 0.06), sh = q.h * (laptop ? 0.4 : 0.56);
    ctx.save();
    ctx.beginPath(); ctx.rect(sx, sy, sw, sh); ctx.clip();
    ctx.fillStyle = 'rgba(22, 27, 40, 0.86)'; ctx.fillRect(sx, sy, sw, sh);
    const lh = clamp(sh / 12, 2.5, 7);
    const r = Rng.stream(Rng.hash('desk-code', Math.floor(s.hour / 24)));
    const lines = [];
    for (let i = 0; i < 40; i++) lines.push({ indent: r.int(0, 3), parts: [r.range(0.1, 0.3), r.range(0.05, 0.25), r.range(0, 0.2)], c: r.int(0, CODE.length - 1) });
    const off = ((t || 0) * 0.6) % lines.length;
    for (let i = 0; i * lh < sh + lh; i++) {
      const L = lines[(i + Math.floor(off)) % lines.length];
      let x = sx + sw * 0.04 + L.indent * sw * 0.05;
      const y = sy + i * lh + lh * 0.3 - (off % 1) * lh;
      L.parts.forEach((w, j) => {
        if (w <= 0.02) return;
        ctx.fillStyle = CODE[(L.c + j) % CODE.length];
        ctx.globalAlpha = 0.75;
        ctx.fillRect(x, y, sw * w, lh * 0.45);
        x += sw * (w + 0.03);
      });
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  return { draw, items: (s) => plan(s) };
})();
