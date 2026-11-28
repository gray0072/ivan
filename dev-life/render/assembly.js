'use strict';

// Dev Life — render/assembly.js: the assembly's picture (spec/computer.md › The assembly): the workbench with the
// motherboard lying on it (a new build's first steps), the open case seen from the side with the board in it, or a
// laptop's open bottom; the parts in their places (the CPU in its socket, the paste, the cooler, the memory sticks
// standing in their slots, the drives, the graphics card, the power supply, the fans), the cables drawn from the
// power supply as they are plugged in, the front panel's pin header as a large inset diagram, the side panel; the
// tray of what the current step needs (each part in its shop look, the plugs, the paste's tube); the snap zones —
// glowing for a hint, outlined while a part is dragged — and the dragged part following the finger in its real
// footprint. It draws from a view the UI builds (ui/assembly.js), never from S. Parts are drawn by art/pc-parts.js
// (assembly view, its anchors give the socket, slots and bays). Owner: session 4 · track C (PC building). Contract:
// spec/contracts.md › Drawing.
//
//   AssemblyView.draw(ctx, rect, v, t)   v = { view: 'bench'|'case'|'laptop', board, kase, placed: [{ k, id, kind, zone }],
//       rot (the CPU's quarter turns in the tray), paste: 0..1, plugs: { fan, atx24, cpu8, sata, sataData, pcie, pwr, led },
//       closed, tray: [{ id, part, kind, label, rot }], drag: null | { id, part, kind, x, y }, glow: [zone ids],
//       targets: [zone ids], zoom: 'front' | null, power: 0..1, labels: { slot names … } }   (CSS px; t in seconds)
//   AssemblyView.hit(x, y) → a tray item's id ('part:p3', 'tube', 'plug:atx24', 'panel') or a placed part that may be
//       moved ('part:p5' in a memory slot), else a zone id ('socket', 'ram1', …) or null
//   AssemblyView.zoneAt(x, y, ids) → the zone of ids under the point or the nearest within the magnet's reach
//   AssemblyView.where(id) → { x, y } the centre of a tray item or a zone (the hints, the scripted test)
//   AssemblyView.layout(rect, v) → the layout (zones, tray cells) — draw() keeps the last one for hit()
// CONTRACT: § 13 names draw and hit; zoneAt, where and layout are additions for the touch magnet and the tests.

const AssemblyView = (() => {
  const TAU = Math.PI * 2;
  // purely visual constants
  const COL = { bench: '#5a4636', bench2: '#4a392c', mat: '#2c3140', tray: 'rgba(20, 24, 36, 0.92)', cell: 'rgba(255, 255, 255, 0.06)',
    cellLine: 'rgba(255, 255, 255, 0.10)', ink: '#eef1f7', dim: '#a7b0c4', glow: '#f2b15a', target: 'rgba(242, 177, 90, 0.55)', cable: '#2b2b30',
    sleeve: '#3d4250', yellow: '#e8c547', red: '#d9534f', paste: '#b9bec7', pin: '#d8b25c', led: '#7ee0a8', panel: 'rgba(160, 190, 220, 0.18)' };
  let L = null;

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const centre = (r) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
  const inside = (r, x, y, m) => r && x >= r.x - (m || 0) && x <= r.x + r.w + (m || 0) && y >= r.y - (m || 0) && y <= r.y + r.h + (m || 0);
  function fit(aspect, box, pad) {
    const p = pad || 0;
    const bw = box.w - 2 * p, bh = box.h - 2 * p;
    let w = bw, h = bw / aspect;
    if (h > bh) { h = bh; w = bh * aspect; }
    return { x: box.x + (box.w - w) / 2, y: box.y + (box.h - h) / 2, w, h };
  }
  function rr(ctx, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  const part = (id) => (typeof Computer !== 'undefined' ? Computer.part(id) : null);
  const aspect = (id, view) => { try { return PartsArt.aspect(id, view) || 1; } catch (e) { return 1; } };
  function art(ctx, id, r, view, rot) {
    if (!id || !r || r.w < 1 || r.h < 1) return;
    try {
      if (rot) {
        const c = centre(r);
        const q = rot % 2 ? { w: r.h, h: r.w } : { w: r.w, h: r.h };
        ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(rot * Math.PI / 2);
        PartsArt.draw(ctx, id, -q.w / 2, -q.h / 2, q.w, q.h, { view });
        ctx.restore();
      } else PartsArt.draw(ctx, id, r.x, r.y, r.w, r.h, { view });
    } catch (e) { /* an unknown part draws nothing here */ }
  }

  // ---------- the layout: the work area, the tray, the zones ----------

  function layout(rect, v) {
    const out = { rect, zones: {}, cells: [], ppm: 1, boardR: null, caseR: null };
    const side = rect.w >= rect.h * 1.15;
    if (side) {
      const tw = clamp(rect.w * 0.26, 170, 320);
      out.tray = { x: rect.x + rect.w - tw, y: rect.y, w: tw, h: rect.h };
      out.work = { x: rect.x, y: rect.y, w: rect.w - tw, h: rect.h };
    } else {
      const th = clamp(rect.h * 0.25, 104, 200);
      out.tray = { x: rect.x, y: rect.y + rect.h - th, w: rect.w, h: th };
      out.work = { x: rect.x, y: rect.y, w: rect.w, h: rect.h - th };
    }
    const work = out.work, Z = out.zones;
    const pad = Math.min(work.w, work.h) * 0.04 + 6;
    let BA = null;
    if (v.view === 'case' && v.kase) {
      out.caseR = fit(aspect(v.kase, 'assembly'), work, pad);
      const CA = PartsArt.anchors(v.kase, out.caseR.x, out.caseR.y, out.caseR.w, out.caseR.h) || {};
      out.ppm = out.caseR.w / 470;
      if (CA.board) Z.board = CA.board;
      if (CA.psu) Z.psu = CA.psu;
      (CA.bays || []).forEach((b, i) => { Z['bay' + i] = b; });
      (CA.fans || []).forEach((f, i) => { Z['cfan' + i] = f; });
      Z.panel = out.caseR;
      if (v.board && v.boardIn && CA.board) {
        out.boardR = CA.board;
        BA = PartsArt.anchors(v.board, CA.board.x, CA.board.y, CA.board.w, CA.board.h);
      }
    } else if (v.board) {
      const box = v.view === 'laptop' ? { x: work.x, y: work.y, w: work.w * 0.74, h: work.h } : work;
      out.boardR = fit(aspect(v.board, 'assembly'), box, pad);
      BA = PartsArt.anchors(v.board, out.boardR.x, out.boardR.y, out.boardR.w, out.boardR.h);
      out.ppm = out.boardR.w / 244;
      if (v.view === 'laptop') {
        const bw = Math.min(work.w * 0.2, out.boardR.h * 0.5);
        Z.bay0 = { x: out.boardR.x + out.boardR.w + pad * 0.6, y: out.boardR.y + out.boardR.h * 0.2, w: bw, h: bw * 0.7 };
        Z.panel = { x: out.boardR.x, y: out.boardR.y, w: Z.bay0.x + Z.bay0.w - out.boardR.x, h: out.boardR.h };
      }
    }
    if (BA) {
      if (out.boardR && v.view === 'case') out.ppm = out.boardR.w / 244;
      if (BA.socket) Z.socket = BA.socket;
      (BA.ram || []).forEach((q, i) => { Z['ram' + i] = q; });
      (BA.m2 || []).forEach((q, i) => { Z['m2_' + i] = q; });
      if (BA.pcie && BA.pcie[0]) Z.pcie0 = BA.pcie[0];
      if (BA.atx24) Z.atx24 = BA.atx24;
      if (BA.cpu8) Z.cpu8 = BA.cpu8;
      if (BA.sata) Z.sata = BA.sata;
      if (BA.socket && v.view !== 'laptop') {
        const s = BA.socket;
        Z.fan = { x: s.x + s.w * 0.95, y: s.y - s.h * 0.42, w: s.w * 0.34, h: s.h * 0.16 };
      }
      const b = out.boardR;
      if (b && v.view !== 'laptop') Z.front = { x: b.x + b.w * 0.72, y: b.y + b.h * 0.955, w: b.w * 0.16, h: b.h * 0.03 };
    }
    // the graphics card's power socket, once it is in
    const gpu = (v.placed || []).find((p) => p.kind === 'gpu' && p.zone === 'pcie0');
    if (gpu && Z.pcie0) {
      const g = gpuRect(out, gpu.id);
      Z.gpup = { x: g.x + g.w * 0.72, y: g.y - g.h * 0.2, w: g.w * 0.16, h: g.h * 1.4 };
    }
    // the front panel's pins, as a large inset during that step
    if (v.zoom === 'front') {
      const w = Math.min(work.w * 0.8, 420), h = Math.min(work.h * 0.36, 170);
      const z = { x: work.x + (work.w - w) / 2, y: work.y + work.h - h - pad, w, h };
      out.zoom = z;
      const names = ['fp_pled', 'fp_pwr', 'fp_hdd', 'fp_rst'];
      names.forEach((n, i) => {
        const col = i % 2, row = Math.floor(i / 2);
        Z[n] = { x: z.x + z.w * (0.14 + col * 0.42), y: z.y + z.h * (0.3 + row * 0.34), w: z.w * 0.3, h: z.h * 0.24 };
      });
    }
    // the tray's cells
    const items = v.tray || [];
    if (items.length) {
      const t = out.tray, gap = 8;
      const head = side ? 26 : 22;
      const inner = { x: t.x + gap, y: t.y + head, w: t.w - gap * 2, h: t.h - head - gap };
      let cols, rows;
      if (side) { cols = items.length > 3 && inner.w > 220 ? 2 : 1; rows = Math.ceil(items.length / cols); }
      else { rows = items.length > 4 && inner.h > 150 ? 2 : 1; cols = Math.ceil(items.length / rows); }
      const cw = (inner.w - gap * (cols - 1)) / cols;
      const ch = Math.min((inner.h - gap * (rows - 1)) / rows, side ? 150 : 999);
      items.forEach((it, i) => {
        const c = i % cols, r = Math.floor(i / cols);
        out.cells.push({ id: it.id, item: it, r: { x: inner.x + c * (cw + gap), y: inner.y + r * (ch + gap), w: cw, h: ch } });
      });
    }
    out.magnet = Math.max(34, Math.min(work.w, work.h) * 0.11);
    return out;
  }
  // where a graphics card lies: along its slot, as long as the card
  function gpuRect(lay, id) {
    const s = lay.zones.pcie0;
    const p = part(id) || {};
    const len = (p.lengthMm || 240) * lay.ppm;
    const h = Math.max(6, len / Math.max(4, aspect(id, 'assembly')));
    return { x: s.x - len * 0.06, y: s.y + s.h / 2 - h / 2, w: len, h };
  }
  // a cooler over the socket: a stock cooler small, a tower or a pump bigger
  function coolerRect(lay, id) {
    const s = lay.zones.socket;
    const p = part(id) || {};
    const c = centre(s);
    const big = p.liquid ? 1.5 : p.heightMm ? clamp(p.heightMm / 95, 1.3, 1.75) : 1.45;
    const w = s.w * big, a = aspect(id, 'assembly');
    const h = clamp(w / a, s.h * 1.2, s.h * 2.6);
    return { x: c.x - w / 2, y: c.y - h / 2, w, h };
  }

  // ---------- drawing ----------

  function draw(ctx, rect, v, t) {
    L = layout(rect, v);
    const work = L.work, Z = L.zones;
    // the bench: a wooden table under a soft mat
    const g = ctx.createLinearGradient(work.x, work.y, work.x, work.y + work.h);
    g.addColorStop(0, COL.bench); g.addColorStop(1, COL.bench2);
    ctx.fillStyle = g; ctx.fillRect(work.x, work.y, work.w, work.h);
    const m = 6;
    rr(ctx, work.x + m, work.y + m, work.w - 2 * m, work.h - 2 * m, 12);
    ctx.fillStyle = COL.mat; ctx.fill();

    if (v.view === 'case' && L.caseR) {
      art(ctx, v.kase, L.caseR, 'assembly');
      if (L.boardR) art(ctx, v.board, L.boardR, 'assembly');
    } else if (L.boardR) {
      art(ctx, v.board, L.boardR, 'assembly');
      if (Z.bay0 && v.view === 'laptop') { box(ctx, Z.bay0, '#1f232c', 6); text(ctx, v.labels && v.labels.bay, centre(Z.bay0).x, Z.bay0.y + Z.bay0.h + 14, 11, COL.dim); }
    } else {
      text(ctx, v.labels && v.labels.empty, work.x + work.w / 2, work.y + work.h / 2, 14, COL.dim);
    }
    if (Z.socket) socketMark(ctx, Z.socket);
    // the parts in their places, in the order they lie on each other
    const placed = v.placed || [];
    const at = (kind) => placed.filter((p) => p.kind === kind && p.zone && p.zone !== 'bench' && p.zone !== 'board');
    for (const p of at('storage')) if (Z[p.zone]) art(ctx, p.id, Z[p.zone], p.zone.indexOf('m2') === 0 ? 'assembly' : 'shop');
    for (const p of at('cpu')) if (Z.socket) art(ctx, p.id, Z.socket, 'assembly');
    if (v.paste > 0 && Z.socket && !at('cooler').length) {
      const c = centre(Z.socket);
      ctx.fillStyle = COL.paste;
      ctx.beginPath(); ctx.arc(c.x, c.y, Z.socket.w * (0.05 + 0.16 * Math.sqrt(v.paste)), 0, TAU); ctx.fill();
    }
    for (const p of at('ram')) if (Z[p.zone]) {
      const q = Z[p.zone];
      art(ctx, p.id, q, 'assembly', q.h > q.w ? 1 : 0);
      rr(ctx, q.x - 1, q.y, q.w + 2, q.h, 2); ctx.fillStyle = 'rgba(176, 186, 204, 0.55)'; ctx.fill();   // a stick stands out of its slot
    }
    for (const p of at('psu')) if (Z.psu) art(ctx, p.id, Z.psu, 'assembly');
    for (const p of at('fans')) if (Z[p.zone]) fanBox(ctx, Z[p.zone]);
    for (const p of at('gpu')) if (Z.pcie0) art(ctx, p.id, gpuRect(L, p.id), 'assembly');
    for (const p of at('cooler')) if (Z.socket) art(ctx, p.id, coolerRect(L, p.id), 'assembly');
    cables(ctx, v, placed);
    // the front panel's pins
    if (L.zoom) zoomFront(ctx, v);
    // the side panel
    if (v.closed && Z.panel) {
      rr(ctx, Z.panel.x, Z.panel.y, Z.panel.w, Z.panel.h, 8);
      ctx.fillStyle = v.view === 'laptop' ? 'rgba(160, 165, 175, 0.92)' : COL.panel; ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)'; ctx.lineWidth = 2; ctx.stroke();
    }
    // the first boot's glow
    if (v.power > 0 && (L.caseR || L.boardR)) {
      const r = L.caseR || L.boardR, c = centre(r);
      const gr = ctx.createRadialGradient(c.x, c.y, 4, c.x, c.y, Math.max(r.w, r.h) * 0.7);
      gr.addColorStop(0, 'rgba(126, 224, 168, ' + (0.35 * v.power) + ')'); gr.addColorStop(1, 'rgba(126, 224, 168, 0)');
      ctx.fillStyle = gr; ctx.fillRect(r.x - 40, r.y - 40, r.w + 80, r.h + 80);
    }
    // the zones: a hint glows, a drag shows where it may go
    const pulse = 0.55 + 0.45 * Math.sin(t * 5);
    for (const id of v.targets || []) if (Z[id]) outline(ctx, Z[id], COL.target, 2, true);
    for (const id of v.glow || []) if (Z[id]) { ctx.globalAlpha = pulse; outline(ctx, Z[id], COL.glow, 3, false); ctx.globalAlpha = 1; }
    // the slots' names while the memory goes in
    if (v.labels && v.labels.ram && (v.step === 'ram')) {
      for (let i = 0; i < 4; i++) if (Z['ram' + i]) text(ctx, v.labels.ram[i], centre(Z['ram' + i]).x, Z['ram' + i].y - 5, 10, COL.ink);
    }
    tray(ctx, v, t);
    if (v.drag) dragged(ctx, v);
  }

  function box(ctx, r, col, rad) { rr(ctx, r.x, r.y, r.w, r.h, rad || 4); ctx.fillStyle = col; ctx.fill(); }
  function outline(ctx, r, col, lw, dash) {
    ctx.save();
    if (dash) ctx.setLineDash([5, 4]);
    ctx.strokeStyle = col; ctx.lineWidth = lw;
    const m = 3;
    rr(ctx, r.x - m, r.y - m, r.w + 2 * m, r.h + 2 * m, 5); ctx.stroke();
    ctx.restore();
  }
  function text(ctx, s, x, y, size, col, align) {
    if (!s) return;
    ctx.font = '600 ' + size + 'px ' + "'Segoe UI', system-ui, sans-serif";
    ctx.fillStyle = col; ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(s, x, y);
  }
  // the socket's own golden triangle (the CPU's corner mark goes on it)
  function socketMark(ctx, s) {
    const k = Math.max(5, s.w * 0.14);
    ctx.fillStyle = COL.pin;
    ctx.beginPath(); ctx.moveTo(s.x - 2, s.y + s.h + 2); ctx.lineTo(s.x - 2 + k, s.y + s.h + 2); ctx.lineTo(s.x - 2, s.y + s.h + 2 - k); ctx.closePath(); ctx.fill();
  }
  function fanBox(ctx, r) {
    box(ctx, r, '#1b1e25', 4);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)'; ctx.lineWidth = 1.5;
    const c = centre(r), rad = Math.min(r.w, r.h) * 0.42;
    for (let i = 0; i < 5; i++) {
      const a = i * TAU / 5;
      ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.quadraticCurveTo(c.x + Math.cos(a + 0.6) * rad, c.y + Math.sin(a + 0.6) * rad, c.x + Math.cos(a) * rad, c.y + Math.sin(a) * rad); ctx.stroke();
    }
  }
  // a cable: a soft curve from a to b
  function cable(ctx, a, b, w, col) {
    ctx.save();
    ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(a.x, a.y);
    const mx = (a.x + b.x) / 2;
    ctx.bezierCurveTo(mx, a.y, a.x + (b.x - a.x) * 0.3, b.y, b.x, b.y);
    ctx.stroke();
    ctx.restore();
  }
  function cables(ctx, v, placed) {
    const Z = L.zones, P = v.plugs || {};
    const psu = Z.psu && placed.some((p) => p.kind === 'psu' && p.zone === 'psu');
    const from = psu ? { x: Z.psu.x + Z.psu.w * 0.8, y: Z.psu.y + 4 } : null;
    const w = Math.max(3, L.ppm * 9);
    if (from && P.atx24 && Z.atx24) { const c = centre(Z.atx24); cable(ctx, from, c, w * 1.3, COL.sleeve); box(ctx, Z.atx24, COL.sleeve, 2); }
    if (from && P.cpu8 && Z.cpu8) { const c = centre(Z.cpu8); cable(ctx, { x: Z.psu.x + 8, y: Z.psu.y + 4 }, c, w * 0.8, COL.sleeve); box(ctx, Z.cpu8, COL.sleeve, 2); }
    if (from && P.pcie && Z.gpup) { const c = centre(Z.gpup); cable(ctx, from, { x: c.x, y: Z.gpup.y }, w * 0.9, COL.sleeve); }
    const bays = placed.filter((p) => p.kind === 'storage' && /^bay/.test(p.zone || ''));
    for (const d of bays) {
      const r = Z[d.zone];
      if (!r) continue;
      if (from && P.sata) cable(ctx, from, { x: r.x + 4, y: r.y + r.h * 0.3 }, w * 0.5, COL.cable);
      if (P.sataData && Z.sata) cable(ctx, centre(Z.sata), { x: r.x + 4, y: r.y + r.h * 0.7 }, w * 0.45, COL.red);
    }
    if (P.fan && Z.fan) { const c = centre(Z.fan); cable(ctx, { x: c.x - Z.socket.w * 0.6, y: c.y + Z.socket.h * 0.4 }, c, Math.max(1.5, w * 0.25), COL.cable); box(ctx, Z.fan, '#f2f2f2', 1); }
    if ((P.pwr || P.led) && Z.front && L.caseR) {
      const c = centre(Z.front);
      cable(ctx, { x: L.caseR.x + L.caseR.w - 10, y: L.caseR.y + 20 }, c, Math.max(1.5, w * 0.3), '#c9c9cf');
    }
  }
  // the front panel's pin header, large: 4 pairs of pins and their names, the plugs on them
  function zoomFront(ctx, v) {
    const z = L.zoom, Z = L.zones;
    rr(ctx, z.x, z.y, z.w, z.h, 12); ctx.fillStyle = 'rgba(18, 21, 30, 0.95)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)'; ctx.lineWidth = 1; ctx.stroke();
    text(ctx, v.labels && v.labels.front, z.x + z.w / 2, z.y + 16, 12, COL.dim);
    const names = { fp_pled: 'PLED', fp_pwr: 'PWR', fp_hdd: 'HDD', fp_rst: 'RST' };
    for (const n of Object.keys(names)) {
      const r = Z[n];
      box(ctx, r, '#232836', 6);
      for (let i = 0; i < 2; i++) { ctx.fillStyle = COL.pin; ctx.beginPath(); ctx.arc(r.x + r.w * (0.35 + i * 0.3), r.y + r.h * 0.5, Math.max(2.5, r.h * 0.13), 0, TAU); ctx.fill(); }
      text(ctx, names[n], r.x + r.w / 2, r.y - 9, 11, COL.ink);
    }
    const P = v.plugs || {};
    if (P.pwr) plugAt(ctx, Z.fp_pwr, 'POWER SW');
    if (P.led) plugAt(ctx, Z.fp_pled, 'POWER LED');
  }
  function plugAt(ctx, r, label) {
    rr(ctx, r.x + r.w * 0.2, r.y + r.h * 0.2, r.w * 0.6, r.h * 0.6, 3); ctx.fillStyle = '#111318'; ctx.fill();
    text(ctx, label, r.x + r.w / 2, r.y + r.h + 9, 9, COL.dim);
  }

  // the tray: what the step needs
  function tray(ctx, v, t) {
    const T = L.tray;
    ctx.fillStyle = COL.tray; ctx.fillRect(T.x, T.y, T.w, T.h);
    text(ctx, v.labels && v.labels.tray, T.x + 12, T.y + (T.w > T.h ? 12 : 14), 11, COL.dim, 'left');
    if (!L.cells.length) { text(ctx, v.labels && v.labels.trayEmpty, T.x + T.w / 2, T.y + T.h / 2, 12, COL.dim); return; }
    for (const c of L.cells) {
      const it = c.item, r = c.r;
      const dragging = v.drag && v.drag.id === it.id;
      rr(ctx, r.x, r.y, r.w, r.h, 10); ctx.fillStyle = COL.cell; ctx.fill(); ctx.strokeStyle = COL.cellLine; ctx.lineWidth = 1; ctx.stroke();
      if (dragging) continue;
      const lab = Math.min(16, r.h * 0.2);
      const pic = { x: r.x + 6, y: r.y + 4, w: r.w - 12, h: r.h - lab - 8 };
      itemArt(ctx, it, pic, t, false);
      text(ctx, it.label, r.x + r.w / 2, r.y + r.h - lab / 2 - 2, Math.min(11, Math.max(9, r.w / 12)), COL.ink);
    }
  }
  // an item's picture: a part (the CPU from above, turned; the rest in its shop look), a plug, the tube, the panel
  function itemArt(ctx, it, r, t, real) {
    if (it.part) {
      if (it.kind === 'cpu') { const q = fit(1, r, 2); art(ctx, it.part, q, 'assembly', it.rot || 0); return; }
      art(ctx, it.part, r, 'shop');
      return;
    }
    const c = centre(r);
    if (it.id === 'tube') {
      ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(-0.5);
      const w = Math.min(r.w, r.h * 1.6) * 0.7;
      rr(ctx, -w / 2, -w * 0.09, w * 0.75, w * 0.18, w * 0.05); ctx.fillStyle = '#d7dbe2'; ctx.fill();
      ctx.fillStyle = '#7f8a99'; ctx.fillRect(w * 0.25, -w * 0.05, w * 0.2, w * 0.1);
      ctx.beginPath(); ctx.moveTo(w * 0.45, -w * 0.03); ctx.lineTo(w * 0.52, 0); ctx.lineTo(w * 0.45, w * 0.03); ctx.fill();
      ctx.restore();
      return;
    }
    if (it.id === 'panel') {
      const q = fit(0.85, r, 4);
      rr(ctx, q.x, q.y, q.w, q.h, 6); ctx.fillStyle = COL.panel; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.beginPath(); ctx.moveTo(q.x + q.w * 0.2, q.y + 6); ctx.lineTo(q.x + 6, q.y + q.h * 0.4); ctx.stroke();
      return;
    }
    // a plug: a connector's block with its pins and its wires
    const big = it.id === 'plug:atx24' ? 1 : it.id === 'plug:cpu8' || it.id === 'plug:pcie' ? 0.7 : 0.45;
    const w = Math.min(r.w * 0.7, r.h * 1.3) * big, h = Math.max(8, w * (it.id === 'plug:atx24' ? 0.26 : 0.4));
    const x = c.x - w / 2, y = c.y - h / 2;
    const wire = it.id === 'plug:sataData' ? COL.red : it.id === 'plug:pwr' || it.id === 'plug:led' ? '#c9c9cf' : COL.sleeve;
    ctx.strokeStyle = wire; ctx.lineWidth = Math.max(2, h * 0.5); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(c.x, y + h); ctx.quadraticCurveTo(c.x + w * 0.3, y + h + r.h * 0.25, c.x + w * 0.1, r.y + r.h); ctx.stroke();
    rr(ctx, x, y, w, h, 2); ctx.fillStyle = it.id === 'plug:fan' ? '#f2f2f2' : '#15171c'; ctx.fill();
    const n = it.id === 'plug:atx24' ? 12 : it.id === 'plug:cpu8' || it.id === 'plug:pcie' ? 4 : 3;
    ctx.fillStyle = COL.pin;
    for (let i = 0; i < n; i++) ctx.fillRect(x + w * (i + 0.3) / n, y + h * 0.35, w / n * 0.4, h * 0.3);
  }
  // the dragged item at the finger, in its real footprint when it is a part
  function dragged(ctx, v) {
    const d = v.drag;
    const it = (v.tray || []).find((x) => x.id === d.id) || d;
    let r;
    const Z = L.zones;
    if (it.part && it.kind === 'ram' && Z.ram0) { const q = Z.ram0; r = { x: d.x - q.w / 2, y: d.y - q.h / 2, w: q.w, h: q.h }; ctx.globalAlpha = 0.92; art(ctx, it.part, r, 'assembly', q.h > q.w ? 1 : 0); ctx.globalAlpha = 1; return; }
    if (it.part && it.kind === 'cpu' && Z.socket) { const q = Z.socket; r = { x: d.x - q.w / 2, y: d.y - q.h / 2, w: q.w, h: q.h }; art(ctx, it.part, r, 'assembly', it.rot || 0); return; }
    if (it.part && it.kind === 'gpu' && Z.pcie0) { const g = gpuRect(L, it.part); r = { x: d.x - g.w * 0.4, y: d.y - g.h / 2, w: g.w, h: g.h }; art(ctx, it.part, r, 'assembly'); return; }
    if (it.part && it.kind === 'board' && Z.board) { const q = Z.board; r = { x: d.x - q.w / 2, y: d.y - q.h / 2, w: q.w, h: q.h }; ctx.globalAlpha = 0.9; art(ctx, it.part, r, 'assembly'); ctx.globalAlpha = 1; return; }
    if (it.part && it.kind === 'psu' && Z.psu) { const q = Z.psu; r = { x: d.x - q.w / 2, y: d.y - q.h / 2, w: q.w, h: q.h }; art(ctx, it.part, r, 'assembly'); return; }
    const s = Math.max(56, Math.min(L.work.w, L.work.h) * 0.18);
    r = { x: d.x - s / 2, y: d.y - s / 2, w: s, h: s };
    ctx.globalAlpha = 0.95;
    itemArt(ctx, it, r, 0, true);
    ctx.globalAlpha = 1;
  }

  // ---------- picking ----------

  function hit(x, y) {
    if (!L) return null;
    for (const c of L.cells) if (inside(c.r, x, y)) return c.id;
    for (const id of Object.keys(L.zones)) if (inside(L.zones[id], x, y, 4)) return id;
    return null;
  }
  // the zone of ids under the point, else the nearest one whose centre is within the magnet's reach
  function zoneAt(x, y, ids) {
    if (!L || !ids || !ids.length) return null;
    let best = null, bd = Infinity;
    for (const id of ids) {
      const r = L.zones[id];
      if (!r) continue;
      if (inside(r, x, y, 6)) { const c = centre(r); const d = Math.hypot(c.x - x, c.y - y) * 0.2; if (d < bd) { bd = d; best = id; } continue; }
      const dx = Math.max(r.x - x, 0, x - (r.x + r.w)), dy = Math.max(r.y - y, 0, y - (r.y + r.h));
      const d = Math.hypot(dx, dy);
      if (d <= L.magnet && d < bd) { bd = d; best = id; }
    }
    return best;
  }
  function where(id) {
    if (!L) return null;
    const c = L.cells.find((x) => x.id === id);
    if (c) return centre(c.r);
    if (L.zones[id]) return centre(L.zones[id]);
    return null;
  }

  return { draw, hit, zoneAt, where, layout, get last() { return L; } };
})();
