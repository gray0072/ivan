'use strict';

// Kingdoms of Life — schematic creature silhouettes by shape (spec/tech.md › Prototype graphics): a trilobite, a crab,
// a sea scorpion, an Anomalocaris-like shrimp, an eel, an urchin, a starfish, a fish, a straight shell (cone), a
// jellyfish, a worm, a slug, a sponge, a virus, cells and mats; chapter 2's (session 11d): a millipede, a centipede, a
// trigonotarbid, a springtail, Tiktaalik, Ichthyostega, a placoderm, a shark, a goniatite, a sea lily, a lichen crust,
// fungus threads, the Prototaxites trunk, a chytrid spore; chapter 3's animals (session 12d, CH3_ANIMALS): a horseshoe
// crab, a roach, the winged insects (Stenodictya, the griffinfly), Arthropleura, a nautilus, a lizard, synapsids with
// Dimetrodon's sail, Helicoprion, an eel shark, Diplocaulus' boomerang head, the Tully monster, a dicynodont, a
// gorgonopsian, a bracket fungus. UNITS[id].shape picks the drawing, the body type its
// colour (limestone white, acidic red-tinted, neutral by kingdom). Centred at (cx, cy), fitting size s; facing right.
// Real art replaces these later behind the same API: Art.unit(id, ctx, cx, cy, s, opts). Used by render/adventure.js
// (neutrals) and ui/cards.js (the army lists).

var Art = typeof Art !== 'undefined' ? Art : {};

(function () {
  const OUT = 'rgba(15,20,30,0.9)';
  const FILL = { arthropods: '#e9a86a', sea: '#9fc9e8', micro: '#b7e39a', wild: '#d4a5d8', flora: '#8ccf7e', reptiles: '#d9cf7a' };

  function body(ctx, s) { ctx.lineWidth = Math.max(1.2, s * 0.05); ctx.strokeStyle = OUT; ctx.fill(); ctx.stroke(); }
  function legs(ctx, s, n, x0, x1, y, len) {
    ctx.lineWidth = Math.max(1, s * 0.035); ctx.strokeStyle = OUT;
    for (let i = 0; i < n; i++) {
      const x = x0 + (x1 - x0) * (n === 1 ? 0.5 : i / (n - 1));
      ctx.beginPath(); ctx.moveTo(x * s, -y * s); ctx.lineTo((x - 0.05) * s, (-y - len) * s); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x * s, y * s); ctx.lineTo((x - 0.05) * s, (y + len) * s); ctx.stroke();
    }
  }
  function eye(ctx, s, x, y) { ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(x * s, y * s, s * 0.035, 0, Math.PI * 2); ctx.fill(); }

  // session 11a mapped the shapes of chapter 2 to the nearest one of chapter 1; session 11d draws them all (CH2_SHAPES
  // below), so SHAPE_LIKE is only the fallback for a shape a later chapter names before it is drawn. Session 12a let
  // chapter 3's creatures borrow the nearest drawn shape; sessions 12b (CH3_PLANTS) and 12d (CH3_ANIMALS) draw them all,
  // so it was empty. Session 13a: chapter 4's creatures borrow the nearest drawn shape again until sessions 13b (the
  // Reptiles) and 13d (the others) draw them (tools/data-check.js: a shape is drawn or borrows a drawn one here)
  // (session 13b draws the Reptiles' shapes, CH4_REPTILES: glider, pterosaur, archosaur, theropod, phytosaur, prosauropod)
  const SHAPE_LIKE = {
    lungfish: 'fish', flatAmphibian: 'tetrapod', nothosaur: 'tetrapod', longNeck: 'tetrapod', ichthyosaur: 'shark', pikeFish: 'eel',
    clamShrimp: 'shrimp', triops: 'horseshoe', beetle: 'roach', lobster: 'crab', titanopteran: 'griffinfly',
    coccolith: 'foram', fungus: 'threads',
    pleuromeia: 'scaletree', quillwort: 'horsetail', fern: 'treefern', seedFern: 'seedfern', ginkgo: 'cordaites', cycad: 'treefern',
    cynodont: 'synapsid', turtle: 'horseshoe', placodont: 'tetrapod', rhynchosaur: 'dicynodont', aetosaur: 'dicynodont', rauisuchian: 'gorgonopsian'
  };
  const SHAPES = {
    trilobite(ctx, s) {
      ctx.beginPath(); ctx.ellipse(0, 0, s * 0.36, s * 0.24, 0, 0, Math.PI * 2); body(ctx, s);
      ctx.lineWidth = Math.max(1, s * 0.03);
      for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * s * 0.1, -s * 0.22); ctx.lineTo(i * s * 0.1, s * 0.22); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(-s * 0.36, 0); ctx.lineTo(s * 0.36, 0); ctx.stroke();
      eye(ctx, s, 0.24, -0.08); eye(ctx, s, 0.24, 0.08);
    },
    crab(ctx, s) {
      ctx.beginPath(); ctx.moveTo(-s * 0.3, s * 0.22); ctx.quadraticCurveTo(-s * 0.3, -s * 0.3, s * 0.12, -s * 0.28);
      ctx.quadraticCurveTo(s * 0.36, -s * 0.1, s * 0.3, s * 0.22); ctx.closePath(); body(ctx, s);
      ctx.beginPath(); ctx.moveTo(-s * 0.3, 0); ctx.lineTo(-s * 0.46, s * 0.02); ctx.stroke();
      eye(ctx, s, 0.08, -0.12); eye(ctx, s, 0.2, -0.04);
    },
    scorpion(ctx, s) {
      legs(ctx, s, 3, -0.1, 0.15, 0.1, 0.12);
      ctx.beginPath(); ctx.ellipse(s * 0.05, 0, s * 0.24, s * 0.13, 0, 0, Math.PI * 2); body(ctx, s);
      ctx.beginPath(); ctx.moveTo(-s * 0.18, 0); ctx.lineTo(-s * 0.42, -s * 0.04); ctx.lineTo(-s * 0.46, -s * 0.16); ctx.lineWidth = Math.max(2, s * 0.08); ctx.stroke();
      ctx.lineWidth = Math.max(1.5, s * 0.05);
      ctx.beginPath(); ctx.moveTo(s * 0.26, -s * 0.06); ctx.lineTo(s * 0.44, -s * 0.18); ctx.lineTo(s * 0.48, -s * 0.08); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(s * 0.26, s * 0.06); ctx.lineTo(s * 0.44, s * 0.18); ctx.lineTo(s * 0.48, s * 0.08); ctx.stroke();
      eye(ctx, s, 0.2, -0.04); eye(ctx, s, 0.2, 0.04);
    },
    shrimp(ctx, s) {
      ctx.beginPath(); ctx.ellipse(0, 0, s * 0.34, s * 0.14, 0, 0, Math.PI * 2); body(ctx, s);
      ctx.lineWidth = Math.max(1, s * 0.03);
      for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * s * 0.1, -s * 0.13); ctx.lineTo(i * s * 0.1 + s * 0.03, -s * 0.24); ctx.stroke(); ctx.beginPath(); ctx.moveTo(i * s * 0.1, s * 0.13); ctx.lineTo(i * s * 0.1 + s * 0.03, s * 0.24); ctx.stroke(); }
      ctx.lineWidth = Math.max(1.5, s * 0.05);
      ctx.beginPath(); ctx.moveTo(s * 0.32, -s * 0.05); ctx.quadraticCurveTo(s * 0.5, -s * 0.1, s * 0.46, s * 0.06); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(s * 0.32, s * 0.05); ctx.quadraticCurveTo(s * 0.5, s * 0.12, s * 0.42, s * 0.16); ctx.stroke();
      eye(ctx, s, 0.26, -0.11); eye(ctx, s, 0.26, 0.11);
    },
    eel(ctx, s) {
      ctx.beginPath(); ctx.moveTo(s * 0.4, 0);
      ctx.bezierCurveTo(s * 0.2, -s * 0.16, -s * 0.1, s * 0.12, -s * 0.42, -s * 0.04);
      ctx.bezierCurveTo(-s * 0.1, s * 0.2, s * 0.2, -s * 0.02, s * 0.4, 0); ctx.closePath(); body(ctx, s);
      eye(ctx, s, 0.3, -0.03);
    },
    urchin(ctx, s) {
      ctx.lineWidth = Math.max(1, s * 0.03); ctx.strokeStyle = OUT;
      for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; ctx.beginPath(); ctx.moveTo(Math.cos(a) * s * 0.2, Math.sin(a) * s * 0.2); ctx.lineTo(Math.cos(a) * s * 0.42, Math.sin(a) * s * 0.42); ctx.stroke(); }
      ctx.beginPath(); ctx.arc(0, 0, s * 0.24, 0, Math.PI * 2); body(ctx, s);
    },
    star(ctx, s) {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = (i % 2 ? 0.16 : 0.42) * s; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      ctx.closePath(); body(ctx, s);
    },
    fish(ctx, s) {
      ctx.beginPath(); ctx.moveTo(s * 0.4, 0); ctx.quadraticCurveTo(s * 0.1, -s * 0.24, -s * 0.22, 0); ctx.quadraticCurveTo(s * 0.1, s * 0.24, s * 0.4, 0); body(ctx, s);
      ctx.beginPath(); ctx.moveTo(-s * 0.2, 0); ctx.lineTo(-s * 0.42, -s * 0.16); ctx.lineTo(-s * 0.42, s * 0.16); ctx.closePath(); body(ctx, s);
      ctx.lineWidth = Math.max(1, s * 0.03); ctx.beginPath(); ctx.moveTo(s * 0.18, -s * 0.12); ctx.lineTo(s * 0.18, s * 0.12); ctx.stroke();
      eye(ctx, s, 0.28, -0.04);
    },
    cone(ctx, s) {
      ctx.beginPath(); ctx.moveTo(-s * 0.46, 0); ctx.lineTo(s * 0.16, -s * 0.15); ctx.lineTo(s * 0.16, s * 0.15); ctx.closePath(); body(ctx, s);
      ctx.lineWidth = Math.max(1, s * 0.03);
      for (let i = 1; i < 5; i++) { const x = -s * 0.46 + i * s * 0.12, h = s * 0.15 * (i * 0.12 / 0.62 + 0.0) * 1.0; ctx.beginPath(); ctx.moveTo(x, -h); ctx.lineTo(x, h); ctx.stroke(); }
      ctx.lineWidth = Math.max(1.2, s * 0.04);
      for (const dy of [-0.1, -0.03, 0.04, 0.11]) { ctx.beginPath(); ctx.moveTo(s * 0.16, dy * s); ctx.quadraticCurveTo(s * 0.34, dy * s * 1.6, s * 0.44, dy * s * 0.6 + s * 0.02); ctx.stroke(); }
      eye(ctx, s, 0.2, -0.06);
    },
    jelly(ctx, s) {
      ctx.lineWidth = Math.max(1, s * 0.03); ctx.strokeStyle = OUT;
      for (let i = 0; i < 5; i++) { const x = (-0.2 + i * 0.1) * s; ctx.beginPath(); ctx.moveTo(x, s * 0.02); ctx.quadraticCurveTo(x + s * 0.06, s * 0.22, x - s * 0.02, s * 0.42); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(-s * 0.32, s * 0.04); ctx.quadraticCurveTo(-s * 0.32, -s * 0.36, 0, -s * 0.36); ctx.quadraticCurveTo(s * 0.32, -s * 0.36, s * 0.32, s * 0.04); ctx.closePath(); body(ctx, s);
    },
    worm(ctx, s) {
      legs(ctx, s, 5, -0.3, 0.25, 0.05, 0.14);
      ctx.beginPath(); ctx.ellipse(0, 0, s * 0.38, s * 0.07, 0, 0, Math.PI * 2); body(ctx, s);
      ctx.lineWidth = Math.max(1, s * 0.035);
      for (let i = 0; i < 6; i++) { const x = (-0.28 + i * 0.11) * s; ctx.beginPath(); ctx.moveTo(x, -s * 0.06); ctx.lineTo(x + s * 0.04, -s * 0.26); ctx.stroke(); }
    },
    slug(ctx, s) {
      ctx.beginPath(); ctx.ellipse(0, 0, s * 0.36, s * 0.2, 0, 0, Math.PI * 2); body(ctx, s);
      ctx.lineWidth = Math.max(1, s * 0.03);
      for (let i = 0; i < 7; i++) { const x = (-0.27 + i * 0.09) * s; ctx.beginPath(); ctx.moveTo(x, -s * 0.12); ctx.lineTo(x + s * 0.06, -s * 0.34); ctx.stroke(); }
    },
    // a sea cucumber (session 9b): a soft sausage with warts and a ring of feeding tentacles at the front
    cucumber(ctx, s) {
      ctx.beginPath(); ctx.ellipse(-s * 0.02, 0, s * 0.36, s * 0.15, 0, 0, Math.PI * 2); body(ctx, s);
      ctx.fillStyle = OUT;
      for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc((-0.24 + i * 0.11) * s, -s * 0.07 + (i % 2) * s * 0.1, s * 0.025, 0, Math.PI * 2); ctx.fill(); }
      ctx.lineWidth = Math.max(1, s * 0.035); ctx.strokeStyle = OUT;
      for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(s * 0.33, k * s * 0.03); ctx.quadraticCurveTo(s * 0.42, k * s * 0.09, s * 0.47, k * s * 0.07 - s * 0.04); ctx.stroke(); }
    },
    sponge(ctx, s) {
      ctx.beginPath(); ctx.moveTo(-s * 0.28, s * 0.34); ctx.lineTo(-s * 0.22, -s * 0.3); ctx.quadraticCurveTo(0, -s * 0.4, s * 0.22, -s * 0.3); ctx.lineTo(s * 0.28, s * 0.34); ctx.closePath(); body(ctx, s);
      ctx.fillStyle = 'rgba(40,30,20,0.5)';
      for (const [dx, dy] of [[-0.1, -0.1], [0.08, 0], [-0.05, 0.15], [0.12, 0.2], [0, -0.22]]) { ctx.beginPath(); ctx.arc(dx * s, dy * s, s * 0.035, 0, Math.PI * 2); ctx.fill(); }
    },
    virus(ctx, s) {
      ctx.lineWidth = Math.max(1.2, s * 0.04); ctx.strokeStyle = OUT;
      ctx.beginPath(); ctx.moveTo(0, -s * 0.02); ctx.lineTo(0, s * 0.22); ctx.stroke();
      for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0, s * 0.22); ctx.lineTo(d * s * 0.2, s * 0.4); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, s * 0.22); ctx.lineTo(d * s * 0.1, s * 0.42); ctx.stroke(); }
      ctx.beginPath();
      for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; ctx.lineTo(Math.cos(a) * s * 0.2, -s * 0.18 + Math.sin(a) * s * 0.2); }
      ctx.closePath(); body(ctx, s);
    },
    rod(ctx, s) { ctx.beginPath(); ctx.ellipse(0, 0, s * 0.34, s * 0.13, -0.3, 0, Math.PI * 2); body(ctx, s); },
    cell(ctx, s) {
      ctx.beginPath(); ctx.ellipse(0, 0, s * 0.26, s * 0.2, 0, 0, Math.PI * 2); body(ctx, s);
      ctx.lineWidth = Math.max(1, s * 0.03);
      ctx.beginPath(); ctx.moveTo(s * 0.25, -s * 0.04); ctx.quadraticCurveTo(s * 0.4, -s * 0.2, s * 0.46, -s * 0.06); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(s * 0.25, s * 0.04); ctx.quadraticCurveTo(s * 0.4, s * 0.2, s * 0.46, s * 0.06); ctx.stroke();
      ctx.fillStyle = '#4caf50'; ctx.beginPath(); ctx.arc(-s * 0.05, 0, s * 0.08, 0, Math.PI * 2); ctx.fill();
    },
    colony(ctx, s) {
      ctx.beginPath(); ctx.arc(0, 0, s * 0.38, 0, Math.PI * 2); body(ctx, s);
      ctx.fillStyle = '#2e7d32';
      for (let i = 0; i < 9; i++) { const a = i * 2.4, r = s * 0.25 * Math.sqrt((i + 0.5) / 9); ctx.beginPath(); ctx.arc(Math.cos(a) * r, Math.sin(a) * r, s * 0.04, 0, Math.PI * 2); ctx.fill(); }
    },
    amoeba(ctx, s) {
      ctx.beginPath();
      for (let i = 0; i <= 24; i++) { const a = i * Math.PI / 12, r = s * (0.28 + 0.08 * Math.sin(a * 3) + 0.04 * Math.cos(a * 5)); ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      ctx.closePath(); body(ctx, s);
      ctx.fillStyle = 'rgba(60,40,80,0.6)'; ctx.beginPath(); ctx.arc(s * 0.04, -s * 0.02, s * 0.07, 0, Math.PI * 2); ctx.fill();
    },
    slipper(ctx, s) {
      ctx.beginPath(); ctx.moveTo(s * 0.38, 0); ctx.bezierCurveTo(s * 0.3, -s * 0.22, -s * 0.3, -s * 0.2, -s * 0.38, 0);
      ctx.bezierCurveTo(-s * 0.3, s * 0.2, s * 0.05, s * 0.05, s * 0.38, 0); body(ctx, s);
    },
    trumpet(ctx, s) {
      ctx.beginPath(); ctx.moveTo(-s * 0.4, s * 0.04); ctx.quadraticCurveTo(0, s * 0.02, s * 0.38, s * 0.26); ctx.lineTo(s * 0.38, -s * 0.26); ctx.quadraticCurveTo(0, -s * 0.02, -s * 0.4, -s * 0.04); ctx.closePath(); body(ctx, s);
    },
    // session 10f: a foraminifer — a flat shell of chalk coiled like a tiny snail: the last whorl (an outline on a
    // logarithmic spiral), the whorl inside it, the walls between its chambers and their pores; thin threads of the
    // cell (pseudopods) reach out all round, drawn first so the shell sits on top
    foram(ctx, s) {
      const shell = ctx.fillStyle, b = 0.2, r0 = s * 0.029, T = 4 * Math.PI, rot = 0.6;
      const pt = (th) => { const r = r0 * Math.exp(b * th), a = th + rot; return [Math.cos(a) * r, Math.sin(a) * r]; };
      ctx.strokeStyle = 'rgba(230,240,250,0.8)'; ctx.lineWidth = Math.max(0.8, s * 0.012);
      for (let i = 0; i < 14; i++) {
        const a = i * Math.PI / 7 + 0.2, r1 = s * (0.4 + 0.06 * ((i * 5) % 3));
        ctx.beginPath(); ctx.moveTo(Math.cos(a) * s * 0.2, Math.sin(a) * s * 0.2);
        ctx.quadraticCurveTo(Math.cos(a + 0.15) * s * 0.3, Math.sin(a + 0.15) * s * 0.3, Math.cos(a) * r1, Math.sin(a) * r1); ctx.stroke();
      }
      // the last whorl: its outer edge, closed along the whorl before it
      ctx.fillStyle = shell; ctx.beginPath();
      for (let th = T - 2 * Math.PI; th <= T + 1e-6; th += 0.1) ctx.lineTo(...pt(th));
      body(ctx, s);
      // the whorl inside, and the walls between the chambers of the last whorl
      ctx.lineWidth = Math.max(1, s * 0.03); ctx.beginPath();
      for (let th = 1.2; th <= T - 2 * Math.PI + 1e-6; th += 0.1) ctx.lineTo(...pt(th));
      ctx.stroke();
      ctx.lineWidth = Math.max(0.8, s * 0.022);
      const walls = [];
      for (let th = T - 2 * Math.PI + 0.55; th < T - 0.2; th += 0.62) walls.push(th);
      for (const th of walls) { ctx.beginPath(); ctx.moveTo(...pt(th - 2 * Math.PI)); ctx.lineTo(...pt(th)); ctx.stroke(); }
      // pores: a dot in the middle of each chamber of the last whorl
      ctx.fillStyle = 'rgba(120,105,85,0.6)';
      for (let i = 0; i + 1 < walls.length; i++) {
        const th = (walls[i] + walls[i + 1]) / 2, [x1, y1] = pt(th - 2 * Math.PI), [x2, y2] = pt(th);
        ctx.beginPath(); ctx.arc((x1 + x2) / 2, (y1 + y2) / 2, Math.max(0.8, s * 0.016), 0, Math.PI * 2); ctx.fill();
      }
    },
    // session 10f: a radiolarian — long straight glass spines round a ball of glass lace (a lattice of round holes)
    radiolarian(ctx, s) {
      ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1, s * 0.028);
      for (let i = 0; i < 12; i++) {
        const a = i * Math.PI / 6 + 0.13, r1 = s * (i % 2 ? 0.4 : 0.47);
        ctx.beginPath(); ctx.moveTo(Math.cos(a) * s * 0.2, Math.sin(a) * s * 0.2); ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(225,245,255,0.9)'; ctx.lineWidth = Math.max(0.6, s * 0.01);
      for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 + 0.13, r1 = s * (i % 2 ? 0.38 : 0.45); ctx.beginPath(); ctx.moveTo(Math.cos(a) * s * 0.22, Math.sin(a) * s * 0.22); ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); ctx.stroke(); }
      ctx.fillStyle = 'rgba(196,232,250,0.95)';
      ctx.beginPath(); ctx.arc(0, 0, s * 0.23, 0, Math.PI * 2); body(ctx, s);
      // the lattice: rings of round holes
      ctx.strokeStyle = 'rgba(40,80,110,0.8)'; ctx.lineWidth = Math.max(0.7, s * 0.015);
      const hole = (x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke(); };
      hole(0, 0, s * 0.045);
      for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; hole(Math.cos(a) * s * 0.1, Math.sin(a) * s * 0.1, s * 0.04); }
      for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + 0.3; hole(Math.cos(a) * s * 0.18, Math.sin(a) * s * 0.18, s * 0.03); }
    },
    mat(ctx, s) {
      ctx.beginPath(); ctx.rect(-s * 0.4, -s * 0.12, s * 0.8, s * 0.26); body(ctx, s);
      ctx.lineWidth = Math.max(1, s * 0.025);
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-s * 0.4, (-0.05 + i * 0.07) * s); ctx.lineTo(s * 0.4, (-0.05 + i * 0.07) * s); ctx.stroke(); }
    },
    mound(ctx, s) {
      ctx.beginPath(); ctx.moveTo(-s * 0.4, s * 0.3); ctx.quadraticCurveTo(-s * 0.36, -s * 0.36, 0, -s * 0.36); ctx.quadraticCurveTo(s * 0.36, -s * 0.36, s * 0.4, s * 0.3); ctx.closePath(); body(ctx, s);
      ctx.lineWidth = Math.max(1, s * 0.025);
      for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-s * 0.36, (0.3 - i * 0.14) * s); ctx.quadraticCurveTo(0, (0.2 - i * 0.14) * s, s * 0.36, (0.3 - i * 0.14) * s); ctx.stroke(); }
    }
  };

  // ── session 11d: the creatures of chapter 2 (spec/chapter2.md › 6), each recognisable at a glance for a child: what
  // it is known for drawn big (the millipede's many legs, the trigonotarbid's eight legs and two body parts, the
  // springtail's jumping fork, Tiktaalik's flat head and arm-like fins, Ichthyostega's four legs with toes, the
  // placoderm's bone armour and blade jaws, Stethacanthus's "ironing board" fin, the goniatite's coil, the sea lily's
  // stalk and feathery arms, a lichen's leafy crust on stone, the root fungus's threads round a root, Prototaxites'
  // tall trunk among tiny plants, the chytrid's swimming tail) ──
  const CH2_SHAPES = {
    // a millipede from above: a chain of round rings, two short legs on each, short antennae
    millipede(ctx, s) {
      const n = 8, seg = (i) => ({ x: (0.3 - i * 0.09) * s, y: Math.sin(i * 0.9) * s * 0.03 });
      ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1.2, s * 0.035);
      for (let i = 0; i < n; i++) {
        const p = seg(i);
        for (const d of [-1, 1]) for (const o of [-0.025, 0.025]) { ctx.beginPath(); ctx.moveTo(p.x + o * s, p.y + d * s * 0.08); ctx.lineTo(p.x + o * s - s * 0.025, p.y + d * s * 0.19); ctx.stroke(); }
      }
      for (let i = n - 1; i >= 0; i--) { const p = seg(i); ctx.beginPath(); ctx.ellipse(p.x, p.y, s * 0.075, s * 0.11, 0, 0, Math.PI * 2); body(ctx, s); }
      // the head with short antennae
      ctx.beginPath(); ctx.ellipse(s * 0.38, 0, s * 0.06, s * 0.08, 0, 0, Math.PI * 2); body(ctx, s);
      ctx.lineWidth = Math.max(1, s * 0.03);
      for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 0.42, d * s * 0.04); ctx.quadraticCurveTo(s * 0.48, d * s * 0.08, s * 0.49, d * s * 0.15); ctx.stroke(); }
      eye(ctx, s, 0.4, -0.03); eye(ctx, s, 0.4, 0.03);
    },
    // a centipede from above: a flat body of plates, long legs bent back, poison claws at the head, long antennae
    centipede(ctx, s) {
      const n = 8;
      ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1.1, s * 0.03);
      for (let i = 0; i < n; i++) {
        const x = (0.26 - i * 0.085) * s;
        for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x, d * s * 0.05); ctx.lineTo(x - s * 0.05, d * s * 0.16); ctx.lineTo(x - s * 0.09, d * s * (i === n - 1 ? 0.2 : 0.18)); ctx.stroke(); }
      }
      // the last pair: long, trailing behind
      for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(-s * 0.36, d * s * 0.03); ctx.lineTo(-s * 0.48, d * s * 0.1); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(s * 0.32, 0);
      for (let i = 0; i <= n; i++) ctx.lineTo((0.3 - i * 0.085) * s, -s * (0.07 - 0.008 * (i % 2)));
      ctx.lineTo(-s * 0.4, 0);
      for (let i = n; i >= 0; i--) ctx.lineTo((0.3 - i * 0.085) * s, s * (0.07 - 0.008 * (i % 2)));
      ctx.closePath(); body(ctx, s);
      ctx.lineWidth = Math.max(1, s * 0.022);
      for (let i = 1; i < n; i++) { const x = (0.3 - i * 0.085) * s; ctx.beginPath(); ctx.moveTo(x, -s * 0.06); ctx.lineTo(x, s * 0.06); ctx.stroke(); }
      // the poison claws (red tips) and the antennae
      ctx.lineWidth = Math.max(1.5, s * 0.04);
      for (const d of [-1, 1]) {
        ctx.strokeStyle = OUT; ctx.beginPath(); ctx.moveTo(s * 0.3, d * s * 0.04); ctx.quadraticCurveTo(s * 0.42, d * s * 0.08, s * 0.4, d * s * 0.01); ctx.stroke();
        ctx.lineWidth = Math.max(1, s * 0.022); ctx.beginPath(); ctx.moveTo(s * 0.33, d * s * 0.03); ctx.quadraticCurveTo(s * 0.44, d * s * 0.16, s * 0.49, d * s * 0.22); ctx.stroke(); ctx.lineWidth = Math.max(1.5, s * 0.04);
      }
      ctx.fillStyle = '#d32f2f'; for (const d of [-1, 1]) { ctx.beginPath(); ctx.arc(s * 0.41, d * s * 0.02, s * 0.022, 0, Math.PI * 2); ctx.fill(); }
    },
    // a trigonotarbid from above: like a spider — a small front body, a big round back with plates across it, eight legs
    spider(ctx, s) {
      ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1.5, s * 0.045); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      const L = [[0.3, 0.2, 0.44, 0.33], [0.2, 0.27, 0.26, 0.44], [0.04, 0.27, 0.0, 0.44], [-0.08, 0.22, -0.2, 0.38]];
      for (const [kx, ky, fx, fy] of L) for (const d of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(s * 0.15, d * s * 0.04); ctx.lineTo(kx * s, d * ky * s); ctx.lineTo(fx * s, d * fy * s); ctx.stroke();
      }
      ctx.lineCap = 'butt';
      ctx.beginPath(); ctx.ellipse(-s * 0.14, 0, s * 0.22, s * 0.19, 0, 0, Math.PI * 2); body(ctx, s);
      ctx.lineWidth = Math.max(1, s * 0.025);
      for (const x of [-0.29, -0.21, -0.13, -0.05]) { const k = Math.sqrt(Math.max(0, 1 - ((x + 0.14) / 0.22) ** 2)); ctx.beginPath(); ctx.moveTo(x * s, -s * 0.17 * k); ctx.lineTo(x * s, s * 0.17 * k); ctx.stroke(); }
      ctx.beginPath(); ctx.ellipse(s * 0.16, 0, s * 0.12, s * 0.1, 0, 0, Math.PI * 2); body(ctx, s);
      ctx.lineWidth = Math.max(1.2, s * 0.035);
      for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 0.26, d * s * 0.03); ctx.lineTo(s * 0.33, d * s * 0.06); ctx.stroke(); }
      eye(ctx, s, 0.22, -0.025); eye(ctx, s, 0.22, 0.025);
    },
    // a springtail from the side, in mid-jump: a small body, six legs, antennae, the jumping fork flicked down, arcs
    springtail(ctx, s) {
      ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = Math.max(1, s * 0.025); ctx.setLineDash([s * 0.05, s * 0.04]);
      ctx.beginPath(); ctx.arc(-s * 0.05, s * 0.32, s * 0.36, Math.PI * 1.1, Math.PI * 1.45); ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1, s * 0.03);
      for (let k = 0; k < 3; k++) { const x = s * (0.12 - k * 0.1); ctx.beginPath(); ctx.moveTo(x, s * 0.06); ctx.lineTo(x - s * 0.03, s * 0.16); ctx.lineTo(x + s * 0.01, s * 0.22); ctx.stroke(); }
      // the fork (furca) under the tail
      ctx.lineWidth = Math.max(1.4, s * 0.045);
      ctx.beginPath(); ctx.moveTo(-s * 0.26, s * 0.05); ctx.lineTo(-s * 0.36, s * 0.2); ctx.lineTo(-s * 0.44, s * 0.24); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-s * 0.3, 0); ctx.quadraticCurveTo(-s * 0.28, -s * 0.12, -s * 0.05, -s * 0.11); ctx.quadraticCurveTo(s * 0.18, -s * 0.12, s * 0.26, -s * 0.04);
      ctx.quadraticCurveTo(s * 0.28, s * 0.07, s * 0.15, s * 0.08); ctx.lineTo(-s * 0.24, s * 0.08); ctx.quadraticCurveTo(-s * 0.32, s * 0.07, -s * 0.3, 0); ctx.closePath(); body(ctx, s);
      ctx.lineWidth = Math.max(1, s * 0.03);
      ctx.beginPath(); ctx.moveTo(s * 0.24, -s * 0.06); ctx.lineTo(s * 0.36, -s * 0.2); ctx.lineTo(s * 0.44, -s * 0.24); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(s * 0.25, -s * 0.04); ctx.lineTo(s * 0.4, -s * 0.12); ctx.lineTo(s * 0.47, -s * 0.12); ctx.stroke();
      eye(ctx, s, 0.2, -0.04);
    },
    // Tiktaalik from the side: a flat head like a crocodile's with eyes on top, a neck, a fish body, a strong front fin
    // bent like an arm and propped on the ground, a tail fin
    tiktaalik(ctx, s) {
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = Math.max(1, s * 0.02);
      ctx.beginPath(); ctx.moveTo(-s * 0.48, s * 0.28); ctx.lineTo(s * 0.48, s * 0.28); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(s * 0.46, -s * 0.02); ctx.lineTo(s * 0.22, -s * 0.12); ctx.quadraticCurveTo(-s * 0.1, -s * 0.2, -s * 0.34, -s * 0.04);
      ctx.lineTo(-s * 0.48, -s * 0.14); ctx.lineTo(-s * 0.46, s * 0.12); ctx.lineTo(-s * 0.34, s * 0.05);
      ctx.quadraticCurveTo(-s * 0.05, s * 0.16, s * 0.22, s * 0.07); ctx.lineTo(s * 0.46, s * 0.02); ctx.closePath(); body(ctx, s);
      ctx.lineWidth = Math.max(1, s * 0.022);
      ctx.beginPath(); ctx.moveTo(s * 0.46, 0); ctx.lineTo(s * 0.24, 0); ctx.stroke();      // the mouth
      ctx.beginPath(); ctx.moveTo(s * 0.13, -s * 0.14); ctx.lineTo(s * 0.13, s * 0.09); ctx.stroke();   // the neck
      // the arm-like fin: shoulder, elbow, wrist on the ground
      ctx.lineWidth = Math.max(2, s * 0.06); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(s * 0.06, s * 0.1); ctx.lineTo(s * 0.0, s * 0.19); ctx.lineTo(s * 0.08, s * 0.27); ctx.stroke();
      ctx.lineWidth = Math.max(1, s * 0.03);
      ctx.beginPath(); ctx.moveTo(-s * 0.2, s * 0.07); ctx.lineTo(-s * 0.24, s * 0.17); ctx.stroke();
      ctx.lineCap = 'butt';
      eye(ctx, s, 0.3, -0.09);
    },
    // Ichthyostega from the side: a broad head, a heavy body on four legs with toes, a tail with a fin along it
    tetrapod(ctx, s) {
      ctx.strokeStyle = OUT; ctx.lineCap = 'round';
      for (const [x, b] of [[0.16, 1], [-0.16, -1]]) {
        ctx.lineWidth = Math.max(2, s * 0.06);
        ctx.beginPath(); ctx.moveTo(x * s, s * 0.04); ctx.lineTo((x + 0.04 * b) * s, s * 0.17); ctx.lineTo(x * s, s * 0.26); ctx.stroke();
        ctx.lineWidth = Math.max(1, s * 0.022);
        for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(x * s, s * 0.26); ctx.lineTo((x + k * 0.025 + 0.02) * s, s * 0.3); ctx.stroke(); }
      }
      ctx.lineCap = 'butt';
      ctx.beginPath(); ctx.moveTo(s * 0.46, s * 0.01); ctx.quadraticCurveTo(s * 0.42, -s * 0.1, s * 0.26, -s * 0.1);
      ctx.quadraticCurveTo(0, -s * 0.15, -s * 0.24, -s * 0.06); ctx.quadraticCurveTo(-s * 0.4, -s * 0.06, -s * 0.49, -s * 0.12);
      ctx.quadraticCurveTo(-s * 0.42, s * 0.02, -s * 0.24, s * 0.05); ctx.quadraticCurveTo(0, s * 0.1, s * 0.26, s * 0.07); ctx.quadraticCurveTo(s * 0.42, s * 0.07, s * 0.46, s * 0.01); ctx.closePath(); body(ctx, s);
      ctx.lineWidth = Math.max(1, s * 0.02);
      ctx.beginPath(); ctx.moveTo(s * 0.46, s * 0.01); ctx.lineTo(s * 0.3, s * 0.02); ctx.stroke();
      // the tail fin fringe
      ctx.beginPath(); ctx.moveTo(-s * 0.26, -s * 0.07); ctx.quadraticCurveTo(-s * 0.38, -s * 0.15, -s * 0.48, -s * 0.13); ctx.stroke();
      eye(ctx, s, 0.33, -0.05);
    },
    // a placoderm from the side (Coccosteus, Dunkleosteus, Bothriolepis): the front in plates of bone armour (darker,
    // with their seams and a hinge), a jaw of bone blades, a shark-like tail
    placoderm(ctx, s) {
      const fill = ctx.fillStyle;
      ctx.beginPath(); ctx.moveTo(-s * 0.08, -s * 0.18); ctx.quadraticCurveTo(-s * 0.3, -s * 0.12, -s * 0.36, -s * 0.02); ctx.lineTo(-s * 0.48, -s * 0.2);
      ctx.lineTo(-s * 0.44, 0); ctx.lineTo(-s * 0.48, s * 0.12); ctx.lineTo(-s * 0.36, s * 0.02); ctx.quadraticCurveTo(-s * 0.3, s * 0.12, -s * 0.08, s * 0.16); ctx.closePath(); body(ctx, s);
      // the armoured head and chest
      ctx.beginPath(); ctx.moveTo(-s * 0.1, -s * 0.2); ctx.quadraticCurveTo(s * 0.25, -s * 0.26, s * 0.44, -s * 0.04); ctx.lineTo(s * 0.44, s * 0.04);
      ctx.lineTo(s * 0.3, s * 0.08); ctx.quadraticCurveTo(s * 0.18, s * 0.2, -s * 0.1, s * 0.18); ctx.closePath();
      ctx.fillStyle = fill; ctx.fill(); ctx.fillStyle = 'rgba(40,50,70,0.38)'; body(ctx, s);
      ctx.fillStyle = fill;
      ctx.lineWidth = Math.max(1, s * 0.025);
      ctx.beginPath(); ctx.moveTo(s * 0.12, -s * 0.2); ctx.lineTo(s * 0.1, s * 0.16); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-s * 0.1, -s * 0.02); ctx.lineTo(s * 0.11, -s * 0.02); ctx.stroke();
      // the jaw of bone blades: white, open
      ctx.fillStyle = '#f5f1e6';
      ctx.beginPath(); ctx.moveTo(s * 0.44, s * 0.02); ctx.lineTo(s * 0.26, s * 0.05); ctx.lineTo(s * 0.38, s * 0.12); ctx.closePath(); body(ctx, s);
      ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(s * 0.3, -s * 0.08, s * 0.045, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(s * 0.29, -s * 0.09, s * 0.013, 0, Math.PI * 2); ctx.fill();
    },
    // Stethacanthus from the side: a shark with a flat-topped "ironing board" fin with a brush of spikes on top
    shark(ctx, s) {
      ctx.beginPath(); ctx.moveTo(s * 0.46, s * 0.02); ctx.quadraticCurveTo(s * 0.3, -s * 0.13, 0, -s * 0.12); ctx.quadraticCurveTo(-s * 0.25, -s * 0.1, -s * 0.34, -s * 0.01);
      ctx.lineTo(-s * 0.48, -s * 0.2); ctx.lineTo(-s * 0.42, s * 0.02); ctx.lineTo(-s * 0.46, s * 0.1); ctx.lineTo(-s * 0.32, s * 0.04);
      ctx.quadraticCurveTo(0, s * 0.12, s * 0.3, s * 0.08); ctx.quadraticCurveTo(s * 0.42, s * 0.06, s * 0.46, s * 0.02); ctx.closePath(); body(ctx, s);
      // the fin: a stem and a flat top with spikes
      ctx.beginPath(); ctx.moveTo(-s * 0.02, -s * 0.11); ctx.lineTo(-s * 0.04, -s * 0.28); ctx.lineTo(s * 0.14, -s * 0.3); ctx.lineTo(s * 0.08, -s * 0.12); ctx.closePath(); body(ctx, s);
      ctx.lineWidth = Math.max(1, s * 0.025);
      for (let k = 0; k < 6; k++) { const x = (-0.03 + k * 0.032) * s; ctx.beginPath(); ctx.moveTo(x, -s * 0.29); ctx.lineTo(x + s * 0.005, -s * 0.34); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(s * 0.06, s * 0.08); ctx.lineTo(-s * 0.04, s * 0.2); ctx.lineTo(-s * 0.06, s * 0.08); ctx.stroke();
      for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo((0.22 - k * 0.04) * s, -s * 0.04); ctx.lineTo((0.2 - k * 0.04) * s, s * 0.05); ctx.stroke(); }
      eye(ctx, s, 0.34, -0.03);
    },
    // a goniatite: a coiled shell with ribs and a zigzag seam, tentacles out of its opening
    ammonite(ctx, s) {
      ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1, s * 0.03);
      for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(s * 0.26, s * 0.12 + k * s * 0.03); ctx.quadraticCurveTo(s * 0.38, s * 0.14 + k * s * 0.05, s * 0.47, s * 0.08 + k * s * 0.06); ctx.stroke(); }
      ctx.beginPath(); ctx.arc(-s * 0.04, 0, s * 0.33, 0, Math.PI * 2); body(ctx, s);
      ctx.lineWidth = Math.max(1, s * 0.03); ctx.beginPath();
      for (let th = 0; th < 5.2 * Math.PI; th += 0.15) { const r = s * 0.3 * Math.exp(-0.14 * th); ctx.lineTo(-s * 0.04 + Math.cos(th) * r, Math.sin(th) * r); }
      ctx.stroke();
      ctx.lineWidth = Math.max(0.8, s * 0.018);
      for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; ctx.beginPath(); ctx.moveTo(-s * 0.04 + Math.cos(a) * s * 0.19, Math.sin(a) * s * 0.19); ctx.lineTo(-s * 0.04 + Math.cos(a + 0.12) * s * 0.26, Math.sin(a + 0.12) * s * 0.26); ctx.lineTo(-s * 0.04 + Math.cos(a) * s * 0.32, Math.sin(a) * s * 0.32); ctx.stroke(); }
      eye(ctx, s, 0.24, 0.05);
    },
    // a sea lily: a jointed stalk from the sea floor, a cup on top, feathery arms opening upwards like a flower
    lily(ctx, s) {
      const fill = ctx.fillStyle;
      // the stalk and the arms: a dark outline, then the creature's colour inside, so they read on a dark sea
      const stalk = () => { ctx.beginPath(); ctx.moveTo(-s * 0.02, s * 0.46); ctx.quadraticCurveTo(s * 0.08, s * 0.2, 0, -s * 0.02); ctx.stroke(); };
      ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(3, s * 0.09); stalk();
      ctx.strokeStyle = fill; ctx.lineWidth = Math.max(1.6, s * 0.05); stalk();
      ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = Math.max(1, s * 0.016);
      for (let k = 1; k < 8; k++) { const t = k / 8, x = -s * 0.02 + s * 0.06 * Math.sin(t * Math.PI), y = s * 0.46 - t * s * 0.48; ctx.beginPath(); ctx.moveTo(x - s * 0.025, y); ctx.lineTo(x + s * 0.025, y); ctx.stroke(); }
      const arm = (k, w, side) => {
        const a = -Math.PI / 2 + (k - 2) * 0.38, ex = Math.cos(a) * s * 0.38, ey = -s * 0.08 + Math.sin(a) * s * 0.38;
        ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(0, -s * 0.08); ctx.quadraticCurveTo(ex * 0.3, ey * 0.6, ex, ey); ctx.stroke();
        ctx.lineWidth = side;
        for (let j = 1; j < 5; j++) { const t = j / 5, px = ex * t, py = -s * 0.08 + (ey + s * 0.08) * t; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + s * 0.05, py - s * 0.02); ctx.moveTo(px, py); ctx.lineTo(px - s * 0.05, py - s * 0.02); ctx.stroke(); }
      };
      ctx.strokeStyle = OUT; for (let k = 0; k < 5; k++) arm(k, Math.max(2.6, s * 0.07), Math.max(1.6, s * 0.04));
      ctx.strokeStyle = fill; for (let k = 0; k < 5; k++) arm(k, Math.max(1.2, s * 0.035), Math.max(0.8, s * 0.018));
      ctx.fillStyle = fill;
      ctx.beginPath(); ctx.moveTo(-s * 0.1, -s * 0.12); ctx.quadraticCurveTo(0, s * 0.06, s * 0.1, -s * 0.12); ctx.closePath(); body(ctx, s);
    },
    // a lichen (and the Nematothallus crust): a grey stone with a crust of leafy lobes and little cups on it
    crust(ctx, s) {
      const fill = ctx.fillStyle;
      ctx.fillStyle = '#8d8a84';
      ctx.beginPath(); ctx.moveTo(-s * 0.46, s * 0.36); ctx.quadraticCurveTo(-s * 0.42, -s * 0.16, -s * 0.06, -s * 0.2); ctx.quadraticCurveTo(s * 0.36, -s * 0.22, s * 0.46, s * 0.36); ctx.closePath(); body(ctx, s);
      // a rosette of wavy leafy lobes
      ctx.fillStyle = fill;
      ctx.beginPath();
      for (let i = 0; i <= 60; i++) { const a = i * Math.PI / 30, rr = s * (0.24 + 0.07 * Math.sin(a * 6)); ctx.lineTo(Math.cos(a) * rr * 1.25, s * 0.06 + Math.sin(a) * rr * 0.8); }
      ctx.closePath(); body(ctx, s);
      ctx.lineWidth = Math.max(1, s * 0.022);
      for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + Math.PI / 12; ctx.beginPath(); ctx.moveTo(Math.cos(a) * s * 0.06, s * 0.06 + Math.sin(a) * s * 0.04); ctx.lineTo(Math.cos(a) * s * 0.24, s * 0.06 + Math.sin(a) * s * 0.17); ctx.stroke(); }
      // the little cups that make spores
      ctx.fillStyle = '#c0703a';
      for (const [x, y] of [[-0.12, 0.0], [0.13, 0.02], [0.0, 0.14], [0.02, -0.05]]) { ctx.beginPath(); ctx.arc(x * s, y * s, s * 0.045, 0, Math.PI * 2); body(ctx, s); }
    },
    // the root fungus: a brown root, and round it a net of fine threads (the fungus) with knots where they meet
    threads(ctx, s) {
      ctx.strokeStyle = '#7a5532'; ctx.lineWidth = Math.max(3, s * 0.1); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-s * 0.04, -s * 0.46); ctx.quadraticCurveTo(s * 0.06, -s * 0.05, -s * 0.06, s * 0.44); ctx.stroke();
      ctx.lineWidth = Math.max(2, s * 0.05);
      ctx.beginPath(); ctx.moveTo(0, -s * 0.12); ctx.quadraticCurveTo(s * 0.2, 0, s * 0.3, s * 0.3); ctx.stroke();
      const col = ctx.fillStyle;
      ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(2.4, s * 0.055);
      const net = [[-0.4, -0.2, -0.05, -0.28], [-0.42, 0.1, 0.0, 0.05], [0.0, 0.05, 0.4, -0.12], [-0.3, 0.38, 0.05, 0.2], [0.05, 0.2, 0.44, 0.36], [0.1, -0.35, 0.42, -0.3], [-0.38, -0.36, -0.02, -0.08]];
      for (const [a, b, c, d] of net) { ctx.beginPath(); ctx.moveTo(a * s, b * s); ctx.quadraticCurveTo(((a + c) / 2) * s, ((b + d) / 2 - 0.08) * s, c * s, d * s); ctx.stroke(); }
      ctx.strokeStyle = col; ctx.lineWidth = Math.max(1.2, s * 0.03);
      for (const [a, b, c, d] of net) { ctx.beginPath(); ctx.moveTo(a * s, b * s); ctx.quadraticCurveTo(((a + c) / 2) * s, ((b + d) / 2 - 0.08) * s, c * s, d * s); ctx.stroke(); }
      ctx.lineCap = 'butt'; ctx.fillStyle = col;
      for (const [x, y] of [[-0.05, -0.28], [0.0, 0.05], [0.05, 0.2], [-0.02, -0.08]]) { ctx.beginPath(); ctx.arc(x * s, y * s, s * 0.045, 0, Math.PI * 2); body(ctx, s); }
    },
    // Prototaxites: a tall trunk with a round top, its rings of bark, and knee-high plants at its foot for the size
    trunk(ctx, s) {
      ctx.beginPath(); ctx.moveTo(-s * 0.16, s * 0.42); ctx.lineTo(-s * 0.12, -s * 0.36); ctx.quadraticCurveTo(0, -s * 0.5, s * 0.12, -s * 0.36); ctx.lineTo(s * 0.16, s * 0.42); ctx.closePath(); body(ctx, s);
      ctx.lineWidth = Math.max(1, s * 0.022);
      for (let k = 0; k < 5; k++) { const y = -s * 0.25 + k * s * 0.14; ctx.beginPath(); ctx.moveTo(-s * 0.13, y); ctx.quadraticCurveTo(0, y + s * 0.03, s * 0.13, y); ctx.stroke(); }
      // tiny plants at the foot (Cooksonia: forked stems with spore cups)
      ctx.strokeStyle = '#2e7d32'; ctx.lineWidth = Math.max(1.2, s * 0.03);
      for (const x of [-0.36, -0.26, 0.26, 0.36]) {
        ctx.beginPath(); ctx.moveTo(x * s, s * 0.42); ctx.lineTo(x * s, s * 0.3); ctx.lineTo((x - 0.04) * s, s * 0.24); ctx.moveTo(x * s, s * 0.3); ctx.lineTo((x + 0.04) * s, s * 0.24); ctx.stroke();
        ctx.fillStyle = '#c9a227'; for (const d of [-0.04, 0.04]) { ctx.beginPath(); ctx.arc((x + d) * s, s * 0.235, s * 0.018, 0, Math.PI * 2); ctx.fill(); }
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = Math.max(1, s * 0.02);
      ctx.beginPath(); ctx.moveTo(-s * 0.48, s * 0.43); ctx.lineTo(s * 0.48, s * 0.43); ctx.stroke();
    },
    // a chytrid: a round cell (a spore) with one long whip of a tail behind it, and thin root threads at the front
    spore(ctx, s) {
      ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1.3, s * 0.035);
      ctx.beginPath(); ctx.moveTo(-s * 0.18, 0); ctx.bezierCurveTo(-s * 0.3, -s * 0.14, -s * 0.36, s * 0.14, -s * 0.48, -s * 0.02); ctx.stroke();
      ctx.lineWidth = Math.max(1, s * 0.022);
      for (const d of [-1, 0, 1]) { ctx.beginPath(); ctx.moveTo(s * 0.2, d * s * 0.05); ctx.quadraticCurveTo(s * 0.32, d * s * 0.14, s * 0.42, d * s * 0.1 + s * 0.04); ctx.stroke(); }
      ctx.beginPath(); ctx.arc(0, 0, s * 0.22, 0, Math.PI * 2); body(ctx, s);
      ctx.fillStyle = 'rgba(60,40,80,0.55)'; ctx.beginPath(); ctx.arc(-s * 0.04, -s * 0.02, s * 0.07, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.arc(s * 0.08, -s * 0.09, s * 0.035, 0, Math.PI * 2); ctx.fill();
    }
  };
  Object.assign(SHAPES, CH2_SHAPES);

  // ── session 12b: the plants of chapter 3 (Flora's line and Glossopteris), standing upright on the hex's floor:
  // a brown trunk and a crown in the body's fill (Flora green, a wild one lilac), so the kingdom still shows ──
  const BARK = '#8a6a4a', BARK_D = '#5d4630', LEAF_D = 'rgba(25,60,25,0.9)';
  function trunk(ctx, s, yTop, yBot, wTop, wBot) {
    const f = ctx.fillStyle;
    ctx.fillStyle = BARK;
    ctx.beginPath(); ctx.moveTo(-wBot * s, yBot * s); ctx.lineTo(-wTop * s, yTop * s); ctx.lineTo(wTop * s, yTop * s); ctx.lineTo(wBot * s, yBot * s); ctx.closePath(); body(ctx, s);
    ctx.fillStyle = f;
  }
  // roots spreading on the floor (the rooted trees: they never move)
  function roots(ctx, s, y, w) {
    ctx.strokeStyle = BARK_D; ctx.lineWidth = Math.max(1.2, s * 0.03);
    for (const d of [-1, 1]) for (const k of [0.6, 1]) {
      ctx.beginPath(); ctx.moveTo(d * w * 0.3 * s, (y - 0.04) * s); ctx.quadraticCurveTo(d * w * 0.8 * k * s, (y + 0.02) * s, d * w * 1.3 * k * s, (y + 0.06) * s); ctx.stroke();
    }
  }
  function frond(ctx, s, x0, y0, x1, y1, bend, n) {
    // a fern leaf: a curved midrib with short leaflets on both sides
    ctx.strokeStyle = LEAF_D; ctx.lineWidth = Math.max(1.1, s * 0.03);
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2 - bend;
    ctx.beginPath(); ctx.moveTo(x0 * s, y0 * s); ctx.quadraticCurveTo(cx * s, cy * s, x1 * s, y1 * s); ctx.stroke();
    ctx.lineWidth = Math.max(1, s * 0.02);
    for (let i = 1; i <= n; i++) {
      const t = i / (n + 1), u = 1 - t;
      const px = u * u * x0 + 2 * u * t * cx + t * t * x1, py = u * u * y0 + 2 * u * t * cy + t * t * y1;
      const tx = 2 * u * (cx - x0) + 2 * t * (x1 - cx), ty = 2 * u * (cy - y0) + 2 * t * (y1 - cy), L = Math.hypot(tx, ty) || 1, len = 0.07 * (1 - t * 0.6);
      for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(px * s, py * s); ctx.lineTo((px - ty / L * len * d + tx / L * 0.02) * s, (py + tx / L * len * d + ty / L * 0.02) * s); ctx.stroke(); }
    }
  }
  const CH3_PLANTS = {
    // Chara, a stonewort: a thin stem in the water with whorls of short branches at its joints
    stonewort(ctx, s) {
      ctx.strokeStyle = LEAF_D; ctx.lineWidth = Math.max(1.4, s * 0.04);
      ctx.beginPath(); ctx.moveTo(0, s * 0.44); ctx.quadraticCurveTo(s * 0.05, 0, -s * 0.02, -s * 0.44); ctx.stroke();
      ctx.lineWidth = Math.max(1, s * 0.028);
      for (const [y, w] of [[-0.34, 0.14], [-0.12, 0.2], [0.1, 0.24], [0.3, 0.2]]) {
        for (const d of [-1, 1]) for (const k of [0.55, 1]) {
          ctx.beginPath(); ctx.moveTo(0, y * s); ctx.quadraticCurveTo(d * w * k * 0.6 * s, (y - 0.06) * s, d * w * k * s, (y + 0.05 * k) * s); ctx.stroke();
        }
        ctx.beginPath(); ctx.arc(0, y * s, s * 0.035, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      ctx.fillStyle = 'rgba(200,235,255,0.55)';
      for (const [x, y] of [[0.3, -0.3], [-0.32, -0.05], [0.34, 0.2]]) { ctx.beginPath(); ctx.arc(x * s, y * s, s * 0.03, 0, Math.PI * 2); ctx.fill(); }
    },
    // peat moss: a soft cushion of many little stems, each with a round head
    moss(ctx, s) {
      ctx.beginPath(); ctx.moveTo(-s * 0.44, s * 0.4); ctx.quadraticCurveTo(-s * 0.4, s * 0.02, 0, s * 0.02); ctx.quadraticCurveTo(s * 0.4, s * 0.02, s * 0.44, s * 0.4); ctx.closePath(); body(ctx, s);
      ctx.lineWidth = Math.max(1, s * 0.025);
      for (const [x, h] of [[-0.3, 0.12], [-0.16, 0.24], [0, 0.3], [0.15, 0.22], [0.3, 0.14], [-0.06, 0.16], [0.24, 0.06]]) {
        ctx.beginPath(); ctx.moveTo(x * s, s * 0.06); ctx.lineTo(x * s, (0.02 - h) * s); ctx.stroke();
        ctx.beginPath(); ctx.arc(x * s, (0.02 - h) * s, s * 0.055, 0, Math.PI * 2); body(ctx, s);
      }
    },
    // a small horsetail (Sphenophyllum): jointed stems with rings of wedge-shaped leaves
    horsetail(ctx, s) {
      for (const [x, top] of [[-0.12, -0.32], [0.14, -0.42]]) {
        ctx.strokeStyle = LEAF_D; ctx.lineWidth = Math.max(1.4, s * 0.045);
        ctx.beginPath(); ctx.moveTo(x * s, s * 0.44); ctx.lineTo(x * s, top * s); ctx.stroke();
        for (let y = top + 0.08; y < 0.4; y += 0.16) {
          for (const d of [-1, 1]) {
            ctx.beginPath(); ctx.moveTo(x * s, y * s); ctx.lineTo((x + d * 0.13) * s, (y - 0.06) * s); ctx.lineTo((x + d * 0.15) * s, (y + 0.01) * s); ctx.closePath(); body(ctx, s);
          }
        }
      }
    },
    // Calamites: a tall jointed trunk (a giant horsetail) with whorls of needle branches at the joints
    calamites(ctx, s) {
      trunk(ctx, s, -0.46, 0.44, 0.05, 0.08);
      ctx.strokeStyle = BARK_D; ctx.lineWidth = Math.max(1, s * 0.025);
      for (let y = -0.32; y < 0.4; y += 0.15) { ctx.beginPath(); ctx.moveTo(-s * 0.07, y * s); ctx.lineTo(s * 0.07, y * s); ctx.stroke(); }
      ctx.strokeStyle = LEAF_D; ctx.lineWidth = Math.max(1, s * 0.022);
      for (const [y, w] of [[-0.4, 0.12], [-0.25, 0.2], [-0.1, 0.26], [0.05, 0.22]]) {
        for (const d of [-1, 1]) for (const k of [0.5, 0.8, 1]) { ctx.beginPath(); ctx.moveTo(d * 0.05 * s, y * s); ctx.lineTo(d * w * k * s, (y - 0.02 + 0.06 * k) * s); ctx.stroke(); }
      }
    },
    // the tree fern (Psaronius): a trunk wrapped in roots at its foot and a crown of big arching fronds
    treefern(ctx, s) {
      trunk(ctx, s, -0.2, 0.44, 0.05, 0.13);
      ctx.strokeStyle = BARK_D; ctx.lineWidth = Math.max(1, s * 0.02);
      for (let x = -0.1; x <= 0.1; x += 0.05) { ctx.beginPath(); ctx.moveTo(x * 0.5 * s, s * 0.1); ctx.lineTo(x * s, s * 0.44); ctx.stroke(); }
      for (const [x1, y1, b] of [[-0.46, -0.02, 0.2], [0.46, -0.02, 0.2], [-0.3, -0.42, 0.06], [0.3, -0.42, 0.06], [0.02, -0.48, 0]]) frond(ctx, s, 0, -0.2, x1, y1, b, 6);
      ctx.beginPath(); ctx.arc(0, -s * 0.21, s * 0.06, 0, Math.PI * 2); body(ctx, s);
    },
    // Medullosa, a seed fern: fern leaves, but big seeds like plums hang under them
    seedfern(ctx, s) {
      trunk(ctx, s, -0.16, 0.44, 0.06, 0.1);
      for (const [x1, y1, b] of [[-0.46, 0.04, 0.22], [0.46, 0.04, 0.22], [-0.24, -0.44, 0.05], [0.24, -0.44, 0.05]]) frond(ctx, s, 0, -0.16, x1, y1, b, 5);
      ctx.fillStyle = '#c98a3c';
      for (const [x, y] of [[-0.3, 0.1], [0.3, 0.1], [-0.18, 0.04], [0.19, 0.05]]) { ctx.beginPath(); ctx.ellipse(x * s, y * s, s * 0.045, s * 0.06, 0, 0, Math.PI * 2); body(ctx, s); }
    },
    // a scale tree (Sigillaria, Lepidodendron): a thick trunk patterned with leaf scars, a forked crown with tufts,
    // and roots spread wide on the floor
    scaletree(ctx, s) {
      roots(ctx, s, 0.44, 0.3);
      trunk(ctx, s, -0.24, 0.44, 0.1, 0.14);
      ctx.strokeStyle = BARK_D; ctx.lineWidth = Math.max(1, s * 0.018);
      for (let y = -0.18; y < 0.42; y += 0.09) for (const x of [-0.06, 0.04]) {
        ctx.beginPath(); ctx.moveTo((x - 0.025) * s, y * s); ctx.lineTo(x * s, (y - 0.035) * s); ctx.lineTo((x + 0.025) * s, y * s); ctx.lineTo(x * s, (y + 0.035) * s); ctx.closePath(); ctx.stroke();
      }
      ctx.strokeStyle = BARK; ctx.lineWidth = Math.max(2, s * 0.06);
      for (const [x, y] of [[-0.24, -0.4], [0.24, -0.4], [-0.08, -0.46], [0.08, -0.46]]) { ctx.beginPath(); ctx.moveTo(0, -0.22 * s); ctx.quadraticCurveTo(x * 0.4 * s, -0.36 * s, x * s, y * s); ctx.stroke(); }
      for (const [x, y] of [[-0.24, -0.4], [0.24, -0.4], [-0.08, -0.46], [0.08, -0.46]]) { ctx.beginPath(); ctx.ellipse(x * s, y * s, s * 0.08, s * 0.06, 0, 0, Math.PI * 2); body(ctx, s); }
    },
    // Cordaites: a tall straight trunk with long strap-shaped leaves at its top
    cordaites(ctx, s) {
      trunk(ctx, s, -0.2, 0.44, 0.05, 0.09);
      for (const a of [-2.5, -2.1, -1.75, -1.4, -1.05, -0.65]) {
        const x = Math.cos(a) * 0.42, y = -0.22 + Math.sin(a) * 0.3;
        ctx.beginPath(); ctx.moveTo(0, -0.2 * s); ctx.quadraticCurveTo(x * 0.5 * s, (y - 0.06) * s, x * s, y * s); ctx.quadraticCurveTo(x * 0.55 * s, (y + 0.02) * s, 0, -0.16 * s); ctx.closePath(); body(ctx, s);
      }
      ctx.fillStyle = '#c98a3c'; ctx.beginPath(); ctx.ellipse(s * 0.1, -s * 0.12, s * 0.03, s * 0.05, 0.3, 0, Math.PI * 2); body(ctx, s);
    },
    // Walchia, one of the first conifers: tiers of level branches, like a small araucaria
    conifer(ctx, s) {
      trunk(ctx, s, -0.44, 0.44, 0.03, 0.07);
      for (const [y, w] of [[-0.38, 0.1], [-0.24, 0.18], [-0.08, 0.26], [0.08, 0.34], [0.22, 0.4]]) {
        ctx.beginPath(); ctx.moveTo(-w * s, (y + 0.06) * s); ctx.quadraticCurveTo(0, (y - 0.1) * s, w * s, (y + 0.06) * s); ctx.quadraticCurveTo(0, (y + 0.02) * s, -w * s, (y + 0.06) * s); ctx.closePath(); body(ctx, s);
      }
    },
    // Glossopteris: a tree with tongue-shaped leaves
    glossopteris(ctx, s) {
      roots(ctx, s, 0.44, 0.22);
      trunk(ctx, s, -0.1, 0.44, 0.06, 0.1);
      for (const [x, y, a] of [[-0.24, -0.16, -0.9], [0.24, -0.16, 0.9], [-0.14, -0.34, -0.4], [0.14, -0.34, 0.4], [0, -0.4, 0], [-0.32, 0.0, -1.3], [0.32, 0.0, 1.3]]) {
        ctx.beginPath(); ctx.ellipse(x * s, y * s, s * 0.06, s * 0.13, a, 0, Math.PI * 2); body(ctx, s);
        ctx.lineWidth = Math.max(1, s * 0.015); ctx.beginPath(); ctx.moveTo((x - Math.sin(a) * 0.1) * s, (y + Math.cos(a) * 0.1) * s); ctx.lineTo((x + Math.sin(a) * 0.1) * s, (y - Math.cos(a) * 0.1) * s); ctx.stroke();
      }
    }
  };
  Object.assign(SHAPES, CH3_PLANTS);

  // ── session 12d: the animals of chapter 3 (spec/chapter3.md › 6.6 "New shapes") and the white-rot fungus; facing right
  // like the rest, the fill by kingdom (a wild one lilac). The flyers seen from above with their wings spread ──
  const WING = 'rgba(232,242,255,0.6)', WING_LINE = 'rgba(40,55,75,0.75)';
  // one wing seen from above: an ellipse from the body's side, angle a (0 = straight out), with veins along it
  function wing(ctx, s, x, d, len, w, a, spots) {
    ctx.save();
    ctx.translate(x * s, d * s * 0.04); ctx.rotate(d * (Math.PI / 2 - a));
    ctx.fillStyle = WING; ctx.strokeStyle = WING_LINE; ctx.lineWidth = Math.max(1, s * 0.02);
    ctx.beginPath(); ctx.ellipse(len * s / 2, 0, len * s / 2, w * s, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.lineWidth = Math.max(0.8, s * 0.012);
    for (const k of [-0.45, 0, 0.45]) { ctx.beginPath(); ctx.moveTo(len * s * 0.05, k * w * s * 0.5); ctx.lineTo(len * s * 0.92, k * w * s * 0.7); ctx.stroke(); }
    if (spots) { ctx.fillStyle = 'rgba(60,40,30,0.7)'; for (const k of [0.4, 0.72]) { ctx.beginPath(); ctx.arc(len * s * k, 0, w * s * 0.45, 0, Math.PI * 2); ctx.fill(); } }
    ctx.restore();
  }
  // four sprawling legs of a four-legged animal seen from the side: [shoulder x, hip x], how high the body sits
  function limbs(ctx, s, xs, top, foot, w) {
    ctx.strokeStyle = OUT; ctx.lineCap = 'round';
    for (const [x, b] of xs) {
      ctx.lineWidth = Math.max(2, s * w);
      ctx.beginPath(); ctx.moveTo(x * s, top * s); ctx.lineTo((x + 0.04 * b) * s, ((top + foot) / 2) * s); ctx.lineTo(x * s, foot * s); ctx.stroke();
      ctx.lineWidth = Math.max(1, s * 0.02);
      for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.moveTo(x * s, foot * s); ctx.lineTo((x + 0.03 + k * 0.025) * s, (foot + 0.03) * s); ctx.stroke(); }
    }
    ctx.lineCap = 'butt';
  }
  const CH3_ANIMALS = {
    // a horseshoe crab from above (Euproops, Paleolimulus): a horseshoe-shaped shield in front, a spiny plate behind
    // it, a long tail spine
    horseshoe(ctx, s) {
      ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(2, s * 0.045); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-s * 0.2, 0); ctx.lineTo(-s * 0.49, -s * 0.02); ctx.stroke(); ctx.lineCap = 'butt';
      ctx.beginPath(); ctx.moveTo(0, -s * 0.18); ctx.lineTo(-s * 0.2, -s * 0.13); ctx.lineTo(-s * 0.27, 0); ctx.lineTo(-s * 0.2, s * 0.13); ctx.lineTo(0, s * 0.18); ctx.closePath(); body(ctx, s);
      ctx.lineWidth = Math.max(1, s * 0.025);
      for (const d of [-1, 1]) for (let k = 0; k < 3; k++) { const x = -s * (0.04 + k * 0.06), y = d * s * (0.17 - k * 0.013); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - s * 0.035, y + d * s * 0.05); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(0, -s * 0.32); ctx.quadraticCurveTo(s * 0.46, -s * 0.34, s * 0.43, 0); ctx.quadraticCurveTo(s * 0.46, s * 0.34, 0, s * 0.32);
      ctx.quadraticCurveTo(s * 0.07, 0, 0, -s * 0.32); ctx.closePath(); body(ctx, s);
      ctx.lineWidth = Math.max(1, s * 0.022);
      ctx.beginPath(); ctx.moveTo(s * 0.07, 0); ctx.lineTo(s * 0.36, 0); ctx.stroke();
      for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 0.06, d * s * 0.2); ctx.quadraticCurveTo(s * 0.26, d * s * 0.17, s * 0.34, d * s * 0.05); ctx.stroke(); }
      eye(ctx, s, 0.22, -0.14); eye(ctx, s, 0.22, 0.14);
    },
    // a roachoid from above (Archimylacris): a flat oval body under folded wings, a shield over the head, long antennae
    roach(ctx, s) {
      legs(ctx, s, 3, -0.14, 0.12, 0.12, 0.14);
      ctx.lineWidth = Math.max(1, s * 0.02);
      for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 0.32, d * s * 0.04); ctx.quadraticCurveTo(s * 0.46, d * s * 0.05, s * 0.5, d * s * 0.26); ctx.stroke(); }
      ctx.beginPath(); ctx.ellipse(-s * 0.06, 0, s * 0.36, s * 0.17, 0, 0, Math.PI * 2); body(ctx, s);
      ctx.lineWidth = Math.max(1, s * 0.02);
      ctx.beginPath(); ctx.moveTo(s * 0.14, 0); ctx.lineTo(-s * 0.4, 0); ctx.stroke();
      for (const d of [-1, 1]) for (const k of [0.06, 0.11]) { ctx.beginPath(); ctx.moveTo(s * 0.12, d * s * 0.03); ctx.quadraticCurveTo(-s * 0.1, d * s * (k + 0.04), -s * 0.36, d * s * k * 0.6); ctx.stroke(); }
      ctx.beginPath(); ctx.ellipse(s * 0.23, 0, s * 0.11, s * 0.15, 0, 0, Math.PI * 2); body(ctx, s);
      eye(ctx, s, 0.31, -0.06); eye(ctx, s, 0.31, 0.06);
    },
    // Stenodictya from above: two pairs of broad spotted wings straight out, little winglets behind the head, a beak
    dictyo(ctx, s) {
      for (const d of [-1, 1]) { wing(ctx, s, 0.08, d, 0.44, 0.12, 0.15, true); wing(ctx, s, -0.06, d, 0.42, 0.13, -0.22, true); }
      ctx.beginPath(); ctx.ellipse(-s * 0.16, 0, s * 0.26, s * 0.05, 0, 0, Math.PI * 2); body(ctx, s);
      ctx.lineWidth = Math.max(1, s * 0.018);
      for (let k = 1; k < 6; k++) { const x = -s * (0.04 + k * 0.065); ctx.beginPath(); ctx.moveTo(x, -s * 0.045); ctx.lineTo(x, s * 0.045); ctx.stroke(); }
      ctx.beginPath(); ctx.ellipse(s * 0.06, 0, s * 0.1, s * 0.07, 0, 0, Math.PI * 2); body(ctx, s);
      for (const d of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * 0.13, d * s * 0.08, s * 0.04, s * 0.025, d * 0.6, 0, Math.PI * 2); body(ctx, s); }
      ctx.beginPath(); ctx.ellipse(s * 0.2, 0, s * 0.05, s * 0.05, 0, 0, Math.PI * 2); body(ctx, s);
      ctx.lineWidth = Math.max(1.4, s * 0.035); ctx.beginPath(); ctx.moveTo(s * 0.24, 0); ctx.lineTo(s * 0.36, s * 0.02); ctx.stroke();
      eye(ctx, s, 0.22, -0.04); eye(ctx, s, 0.22, 0.04);
    },
    // a griffinfly from above (Meganeura, Meganeuropsis): four long narrow wings, a long thin tail, big eyes
    griffinfly(ctx, s) {
      for (const d of [-1, 1]) { wing(ctx, s, 0.12, d, 0.47, 0.06, 0.12); wing(ctx, s, 0.0, d, 0.46, 0.07, -0.12); }
      ctx.beginPath(); ctx.moveTo(-s * 0.02, -s * 0.035); ctx.lineTo(-s * 0.48, -s * 0.02); ctx.lineTo(-s * 0.5, 0); ctx.lineTo(-s * 0.48, s * 0.02); ctx.lineTo(-s * 0.02, s * 0.035); ctx.closePath(); body(ctx, s);
      ctx.lineWidth = Math.max(1, s * 0.015);
      for (let k = 1; k < 8; k++) { const x = -s * (0.03 + k * 0.055); ctx.beginPath(); ctx.moveTo(x, -s * 0.03); ctx.lineTo(x, s * 0.03); ctx.stroke(); }
      ctx.beginPath(); ctx.ellipse(s * 0.08, 0, s * 0.13, s * 0.065, 0, 0, Math.PI * 2); body(ctx, s);
      ctx.fillStyle = '#3d5a7a';
      for (const d of [-1, 1]) { ctx.beginPath(); ctx.arc(s * 0.23, d * s * 0.05, s * 0.055, 0, Math.PI * 2); body(ctx, s); }
    },
    // Arthropleura from above: a long flat body of wide plates with lobes at their sides, many short legs, a small head
    arthropleura(ctx, s) {
      const n = 9, seg = (i) => (0.28 - i * 0.085) * s;
      ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1, s * 0.025);
      for (let i = 0; i < n; i++) for (const d of [-1, 1]) for (const o of [-0.02, 0.02]) { ctx.beginPath(); ctx.moveTo(seg(i) + o * s, d * s * 0.14); ctx.lineTo(seg(i) + (o - 0.03) * s, d * s * 0.22); ctx.stroke(); }
      for (let i = n - 1; i >= 0; i--) {
        const x = seg(i), w = i === n - 1 ? 0.12 : 0.17;
        ctx.beginPath(); ctx.moveTo(x + s * 0.045, -w * s * 0.5); ctx.lineTo(x + s * 0.05, -w * s); ctx.lineTo(x - s * 0.045, -w * s * 1.05); ctx.lineTo(x - s * 0.05, w * s * 1.05);
        ctx.lineTo(x + s * 0.05, w * s); ctx.lineTo(x + s * 0.045, w * s * 0.5); ctx.closePath(); body(ctx, s);
        ctx.lineWidth = Math.max(1, s * 0.018); ctx.beginPath(); ctx.moveTo(x - s * 0.04, -s * 0.05); ctx.lineTo(x + s * 0.04, -s * 0.05); ctx.moveTo(x - s * 0.04, s * 0.05); ctx.lineTo(x + s * 0.04, s * 0.05); ctx.stroke();
      }
      ctx.beginPath(); ctx.ellipse(s * 0.37, 0, s * 0.07, s * 0.1, 0, 0, Math.PI * 2); body(ctx, s);
      ctx.lineWidth = Math.max(1, s * 0.025);
      for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 0.42, d * s * 0.04); ctx.lineTo(s * 0.49, d * s * 0.1); ctx.stroke(); }
      eye(ctx, s, 0.4, -0.04); eye(ctx, s, 0.4, 0.04);
    },
    // a nautiloid from the side (Metacoceras): a coiled shell with brown stripes, tentacles out of its opening, a hood
    nautilus(ctx, s) {
      ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1.2, s * 0.03); ctx.lineCap = 'round';
      for (let k = 0; k < 5; k++) { const y = s * (-0.04 + k * 0.035); ctx.beginPath(); ctx.moveTo(s * 0.2, y); ctx.quadraticCurveTo(s * 0.38, y + s * 0.02, s * 0.47, y + s * (k - 2) * 0.035); ctx.stroke(); }
      ctx.lineCap = 'butt';
      ctx.beginPath(); ctx.arc(-s * 0.08, -s * 0.02, s * 0.32, 0, Math.PI * 2); body(ctx, s);
      ctx.save(); ctx.clip();
      ctx.strokeStyle = 'rgba(150,80,40,0.6)'; ctx.lineWidth = Math.max(2, s * 0.05);
      for (let k = 0; k < 6; k++) { const a = Math.PI * (0.55 + k * 0.19); ctx.beginPath(); ctx.moveTo(-s * 0.08 + Math.cos(a) * s * 0.12, -s * 0.02 + Math.sin(a) * s * 0.12); ctx.quadraticCurveTo(-s * 0.08 + Math.cos(a + 0.25) * s * 0.26, -s * 0.02 + Math.sin(a + 0.25) * s * 0.26, -s * 0.08 + Math.cos(a + 0.1) * s * 0.4, -s * 0.02 + Math.sin(a + 0.1) * s * 0.4); ctx.stroke(); }
      ctx.restore();
      ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1, s * 0.025);
      ctx.beginPath();
      for (let k = 0; k <= 40; k++) { const t = k / 40, a = t * Math.PI * 3, r = s * (0.03 + 0.22 * t); ctx.lineTo(-s * 0.08 + Math.cos(a) * r, -s * 0.02 + Math.sin(a) * r); }
      ctx.stroke();
      ctx.beginPath(); ctx.ellipse(s * 0.2, -s * 0.02, s * 0.07, s * 0.12, 0, 0, Math.PI * 2); body(ctx, s);
      eye(ctx, s, 0.22, -0.06);
    },
    // Hylonomus from the side: a small slim lizard-like animal with a long tail, its legs out to the sides
    lizard(ctx, s) {
      limbs(ctx, s, [[0.17, 1], [-0.1, -1]], 0.03, 0.16, 0.04);
      ctx.beginPath(); ctx.moveTo(s * 0.46, s * 0.02); ctx.quadraticCurveTo(s * 0.42, -s * 0.06, s * 0.3, -s * 0.06); ctx.quadraticCurveTo(s * 0.22, -s * 0.04, s * 0.14, -s * 0.06);
      ctx.quadraticCurveTo(-s * 0.02, -s * 0.09, -s * 0.14, -s * 0.05); ctx.quadraticCurveTo(-s * 0.3, -s * 0.02, -s * 0.5, s * 0.03);
      ctx.quadraticCurveTo(-s * 0.3, s * 0.04, -s * 0.14, s * 0.05); ctx.quadraticCurveTo(0, s * 0.07, s * 0.14, s * 0.04); ctx.quadraticCurveTo(s * 0.3, s * 0.05, s * 0.46, s * 0.02); ctx.closePath(); body(ctx, s);
      ctx.lineWidth = Math.max(1, s * 0.018); ctx.beginPath(); ctx.moveTo(s * 0.46, s * 0.02); ctx.lineTo(s * 0.33, s * 0.02); ctx.stroke();
      eye(ctx, s, 0.36, -0.025);
    },
    // a synapsid from the side (Ophiacodon, Varanops): a long deep head with a row of teeth, a heavy body on
    // half-upright legs, a long tail
    synapsid(ctx, s) {
      limbs(ctx, s, [[0.14, 1], [-0.16, -1]], 0.04, 0.22, 0.055);
      ctx.beginPath(); ctx.moveTo(s * 0.48, s * 0.03); ctx.quadraticCurveTo(s * 0.46, -s * 0.08, s * 0.3, -s * 0.1); ctx.quadraticCurveTo(s * 0.2, -s * 0.1, s * 0.16, -s * 0.07);
      ctx.quadraticCurveTo(-s * 0.02, -s * 0.12, -s * 0.18, -s * 0.07); ctx.quadraticCurveTo(-s * 0.34, -s * 0.03, -s * 0.5, s * 0.05);
      ctx.quadraticCurveTo(-s * 0.32, s * 0.06, -s * 0.18, s * 0.07); ctx.quadraticCurveTo(0, s * 0.1, s * 0.16, s * 0.06); ctx.quadraticCurveTo(s * 0.3, s * 0.08, s * 0.48, s * 0.03); ctx.closePath(); body(ctx, s);
      ctx.lineWidth = Math.max(1, s * 0.02); ctx.beginPath(); ctx.moveTo(s * 0.48, s * 0.03); ctx.lineTo(s * 0.28, s * 0.03); ctx.stroke();
      ctx.fillStyle = '#f5f1e6';
      for (let k = 0; k < 4; k++) { const x = s * (0.45 - k * 0.045); ctx.beginPath(); ctx.moveTo(x, s * 0.03); ctx.lineTo(x - s * 0.012, s * 0.065); ctx.lineTo(x - s * 0.024, s * 0.03); ctx.closePath(); ctx.fill(); }
      eye(ctx, s, 0.33, -0.05);
    },
    // Dimetrodon (and Edaphosaurus) from the side: a synapsid with a tall sail of long spines on its back
    dimetrodon(ctx, s) {
      const f = ctx.fillStyle;
      ctx.fillStyle = 'rgba(190,90,70,0.85)';
      ctx.beginPath(); ctx.moveTo(s * 0.16, -s * 0.08); ctx.quadraticCurveTo(s * 0.1, -s * 0.44, -s * 0.03, -s * 0.46); ctx.quadraticCurveTo(-s * 0.16, -s * 0.42, -s * 0.2, -s * 0.07); ctx.closePath(); body(ctx, s);
      ctx.lineWidth = Math.max(1, s * 0.018);
      for (let k = 0; k < 7; k++) { const x = s * (0.13 - k * 0.05), top = -s * (0.44 - Math.abs(k - 2.8) * 0.06); ctx.beginPath(); ctx.moveTo(x, -s * 0.09); ctx.lineTo(x - s * 0.01, top); ctx.stroke(); }
      ctx.fillStyle = f;
      CH3_ANIMALS.synapsid(ctx, s);
    },
    // Helicoprion from the side: a shark-like fish with a spiral of teeth like a saw blade in its lower jaw
    helicoprion(ctx, s) {
      ctx.beginPath(); ctx.moveTo(s * 0.46, s * 0.0); ctx.quadraticCurveTo(s * 0.3, -s * 0.14, 0, -s * 0.13); ctx.quadraticCurveTo(-s * 0.25, -s * 0.1, -s * 0.34, -s * 0.01);
      ctx.lineTo(-s * 0.48, -s * 0.2); ctx.lineTo(-s * 0.42, s * 0.02); ctx.lineTo(-s * 0.46, s * 0.12); ctx.lineTo(-s * 0.32, s * 0.04);
      ctx.quadraticCurveTo(0, s * 0.13, s * 0.3, s * 0.08); ctx.quadraticCurveTo(s * 0.42, s * 0.05, s * 0.46, s * 0.0); ctx.closePath(); body(ctx, s);
      ctx.beginPath(); ctx.moveTo(s * 0.02, -s * 0.12); ctx.lineTo(-s * 0.08, -s * 0.27); ctx.lineTo(-s * 0.12, -s * 0.11); ctx.closePath(); body(ctx, s);
      ctx.lineWidth = Math.max(1, s * 0.022);
      for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo((0.2 - k * 0.04) * s, -s * 0.05); ctx.lineTo((0.18 - k * 0.04) * s, s * 0.05); ctx.stroke(); }
      // the tooth whorl
      const cx = s * 0.33, cy = s * 0.1;
      ctx.fillStyle = '#f5f1e6';
      ctx.beginPath(); ctx.arc(cx, cy, s * 0.085, 0, Math.PI * 2); body(ctx, s);
      ctx.lineWidth = Math.max(1, s * 0.016); ctx.beginPath();
      for (let k = 0; k <= 30; k++) { const t = k / 30, a = t * Math.PI * 4, r = s * (0.01 + 0.07 * t); ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); }
      ctx.stroke();
      for (let k = 0; k < 9; k++) { const a = k * Math.PI * 2 / 9; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a - 0.2) * s * 0.08, cy + Math.sin(a - 0.2) * s * 0.08); ctx.lineTo(cx + Math.cos(a) * s * 0.115, cy + Math.sin(a) * s * 0.115); ctx.lineTo(cx + Math.cos(a + 0.2) * s * 0.08, cy + Math.sin(a + 0.2) * s * 0.08); ctx.closePath(); body(ctx, s); }
      eye(ctx, s, 0.34, -0.05);
    },
    // Orthacanthus from the side: an eel-shaped shark with a long low fin along its back and a spine from its head
    eelshark(ctx, s) {
      ctx.beginPath(); ctx.moveTo(s * 0.47, s * 0.01); ctx.quadraticCurveTo(s * 0.36, -s * 0.09, s * 0.2, -s * 0.08);
      ctx.bezierCurveTo(-s * 0.05, -s * 0.07, -s * 0.25, -s * 0.02, -s * 0.5, -s * 0.0); ctx.bezierCurveTo(-s * 0.25, s * 0.06, 0, s * 0.08, s * 0.2, s * 0.07);
      ctx.quadraticCurveTo(s * 0.38, s * 0.07, s * 0.47, s * 0.01); ctx.closePath(); body(ctx, s);
      ctx.beginPath(); ctx.moveTo(s * 0.1, -s * 0.075); ctx.quadraticCurveTo(-s * 0.15, -s * 0.16, -s * 0.46, -s * 0.03); ctx.quadraticCurveTo(-s * 0.15, -s * 0.06, s * 0.1, -s * 0.075); ctx.closePath(); body(ctx, s);
      ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1.6, s * 0.04); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(s * 0.22, -s * 0.08); ctx.lineTo(s * 0.08, -s * 0.2); ctx.stroke(); ctx.lineCap = 'butt';
      ctx.lineWidth = Math.max(1, s * 0.02);
      for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo((0.3 - k * 0.035) * s, -s * 0.05); ctx.lineTo((0.28 - k * 0.035) * s, s * 0.05); ctx.stroke(); }
      eye(ctx, s, 0.38, -0.03);
    },
    // Diplocaulus from above: a head shaped like a boomerang, a small body, four short legs and a flat tail
    boomerang(ctx, s) {
      legs(ctx, s, 2, -0.22, -0.02, 0.08, 0.1);
      ctx.beginPath(); ctx.moveTo(-s * 0.16, -s * 0.06); ctx.quadraticCurveTo(-s * 0.36, -s * 0.05, -s * 0.5, 0); ctx.quadraticCurveTo(-s * 0.36, s * 0.05, -s * 0.16, s * 0.06); ctx.closePath(); body(ctx, s);
      ctx.beginPath(); ctx.ellipse(-s * 0.1, 0, s * 0.18, s * 0.1, 0, 0, Math.PI * 2); body(ctx, s);
      ctx.beginPath(); ctx.moveTo(s * 0.34, 0); ctx.quadraticCurveTo(s * 0.26, -s * 0.3, -s * 0.02, -s * 0.44); ctx.quadraticCurveTo(s * 0.08, -s * 0.22, s * 0.08, -s * 0.07);
      ctx.lineTo(s * 0.08, s * 0.07); ctx.quadraticCurveTo(s * 0.08, s * 0.22, -s * 0.02, s * 0.44); ctx.quadraticCurveTo(s * 0.26, s * 0.3, s * 0.34, 0); ctx.closePath(); body(ctx, s);
      eye(ctx, s, 0.24, -0.06); eye(ctx, s, 0.24, 0.06);
    },
    // the Tully monster from above: a soft body of rings with a tail fin, eyes at the ends of a bar across it, a long
    // thin nose with a small claw at its tip
    tully(ctx, s) {
      ctx.beginPath(); ctx.moveTo(-s * 0.34, 0); ctx.lineTo(-s * 0.48, -s * 0.12); ctx.lineTo(-s * 0.5, 0); ctx.lineTo(-s * 0.48, s * 0.12); ctx.closePath(); body(ctx, s);
      ctx.beginPath(); ctx.ellipse(-s * 0.08, 0, s * 0.3, s * 0.09, 0, 0, Math.PI * 2); body(ctx, s);
      ctx.lineWidth = Math.max(1, s * 0.018);
      for (let k = 0; k < 7; k++) { const x = s * (0.12 - k * 0.055), h = s * 0.085 * Math.sqrt(Math.max(0, 1 - ((x / s + 0.08) / 0.3) ** 2)); ctx.beginPath(); ctx.moveTo(x, -h); ctx.lineTo(x, h); ctx.stroke(); }
      ctx.lineWidth = Math.max(1.4, s * 0.03);
      ctx.beginPath(); ctx.moveTo(s * 0.12, -s * 0.22); ctx.lineTo(s * 0.12, s * 0.22); ctx.stroke();
      for (const d of [-1, 1]) { ctx.beginPath(); ctx.arc(s * 0.12, d * s * 0.23, s * 0.045, 0, Math.PI * 2); body(ctx, s); eye(ctx, s, 0.12, d * 0.23); }
      ctx.lineWidth = Math.max(1.4, s * 0.03);
      ctx.beginPath(); ctx.moveTo(s * 0.22, 0); ctx.lineTo(s * 0.42, 0); ctx.stroke();
      for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 0.42, 0); ctx.quadraticCurveTo(s * 0.48, d * s * 0.02, s * 0.49, d * s * 0.06); ctx.stroke(); }
    },
    // Lystrosaurus from the side: a barrel body on short legs, a short head with a beak and two tusks
    dicynodont(ctx, s) {
      limbs(ctx, s, [[0.14, 1], [-0.16, -1]], 0.08, 0.24, 0.07);
      ctx.beginPath(); ctx.moveTo(-s * 0.3, -s * 0.02); ctx.lineTo(-s * 0.42, s * 0.04); ctx.lineTo(-s * 0.3, s * 0.07); ctx.closePath(); body(ctx, s);
      ctx.beginPath(); ctx.ellipse(-s * 0.04, s * 0.02, s * 0.3, s * 0.15, 0, 0, Math.PI * 2); body(ctx, s);
      ctx.beginPath(); ctx.moveTo(s * 0.2, -s * 0.1); ctx.quadraticCurveTo(s * 0.34, -s * 0.16, s * 0.4, -s * 0.04); ctx.lineTo(s * 0.42, s * 0.08); ctx.lineTo(s * 0.34, s * 0.06);
      ctx.quadraticCurveTo(s * 0.26, s * 0.1, s * 0.2, s * 0.06); ctx.closePath(); body(ctx, s);
      ctx.fillStyle = '#f5f1e6'; ctx.beginPath(); ctx.moveTo(s * 0.33, s * 0.04); ctx.lineTo(s * 0.35, s * 0.15); ctx.lineTo(s * 0.37, s * 0.04); ctx.closePath(); body(ctx, s);
      eye(ctx, s, 0.31, -0.06);
    },
    // Inostrancevia, a gorgonopsian, from the side: a long head with sabre teeth, a strong body on upright legs, a tail
    gorgonopsian(ctx, s) {
      limbs(ctx, s, [[0.12, 1], [-0.17, -1]], 0.04, 0.27, 0.065);
      ctx.beginPath(); ctx.moveTo(s * 0.16, -s * 0.09); ctx.quadraticCurveTo(-s * 0.04, -s * 0.15, -s * 0.22, -s * 0.09); ctx.quadraticCurveTo(-s * 0.36, -s * 0.05, -s * 0.5, -s * 0.0);
      ctx.quadraticCurveTo(-s * 0.36, s * 0.04, -s * 0.22, s * 0.06); ctx.quadraticCurveTo(0, s * 0.11, s * 0.17, s * 0.05); ctx.closePath(); body(ctx, s);
      ctx.beginPath(); ctx.moveTo(s * 0.12, -s * 0.1); ctx.quadraticCurveTo(s * 0.28, -s * 0.18, s * 0.44, -s * 0.07); ctx.lineTo(s * 0.49, -s * 0.0); ctx.lineTo(s * 0.4, s * 0.03);
      ctx.lineTo(s * 0.42, s * 0.07); ctx.quadraticCurveTo(s * 0.3, s * 0.1, s * 0.16, s * 0.06); ctx.closePath(); body(ctx, s);
      ctx.lineWidth = Math.max(1, s * 0.02); ctx.beginPath(); ctx.moveTo(s * 0.4, s * 0.03); ctx.lineTo(s * 0.24, s * 0.03); ctx.stroke();
      ctx.fillStyle = '#f5f1e6';
      ctx.beginPath(); ctx.moveTo(s * 0.4, s * 0.0); ctx.lineTo(s * 0.385, s * 0.15); ctx.lineTo(s * 0.355, s * 0.01); ctx.closePath(); body(ctx, s);
      ctx.beginPath(); ctx.moveTo(s * 0.33, s * 0.02); ctx.lineTo(s * 0.325, s * 0.07); ctx.lineTo(s * 0.31, s * 0.02); ctx.closePath(); body(ctx, s);
      ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(s * 0.3, -s * 0.07, s * 0.04, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffd54a'; ctx.beginPath(); ctx.arc(s * 0.305, -s * 0.075, s * 0.015, 0, Math.PI * 2); ctx.fill();
    },
    // the white-rot fungus: brackets of fungus on a rotting stump, with ring zones, and white threads in the wood
    bracket(ctx, s) {
      const f = ctx.fillStyle;
      ctx.fillStyle = BARK;
      ctx.beginPath(); ctx.moveTo(-s * 0.16, s * 0.44); ctx.lineTo(-s * 0.12, -s * 0.36); ctx.lineTo(-s * 0.04, -s * 0.42); ctx.lineTo(s * 0.04, -s * 0.34); ctx.lineTo(s * 0.12, -s * 0.38);
      ctx.lineTo(s * 0.16, s * 0.44); ctx.closePath(); body(ctx, s);
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = Math.max(1, s * 0.015);
      for (const [x0, y0, x1, y1] of [[-0.1, 0.3, 0.02, 0.1], [0.06, 0.38, -0.04, 0.22], [0.0, -0.2, 0.08, -0.05], [-0.08, 0.0, -0.02, -0.12]]) { ctx.beginPath(); ctx.moveTo(x0 * s, y0 * s); ctx.quadraticCurveTo((x0 + 0.06) * s, ((y0 + y1) / 2) * s, x1 * s, y1 * s); ctx.stroke(); }
      ctx.fillStyle = f;
      for (const [x, y, d, w] of [[0.12, -0.16, 1, 0.3], [0.13, 0.14, 1, 0.24], [-0.13, -0.02, -1, 0.26], [-0.14, 0.28, -1, 0.2]]) {
        ctx.beginPath(); ctx.ellipse(x * s, y * s, w * s, w * 0.42 * s, 0, d > 0 ? -Math.PI / 2 : Math.PI / 2, d > 0 ? Math.PI / 2 : Math.PI * 1.5); ctx.closePath(); body(ctx, s);
        ctx.lineWidth = Math.max(1, s * 0.015); ctx.strokeStyle = 'rgba(60,70,40,0.6)';
        for (const k of [0.4, 0.7]) { ctx.beginPath(); ctx.ellipse(x * s, y * s, w * k * s, w * 0.42 * k * s, 0, d > 0 ? -Math.PI / 2 : Math.PI / 2, d > 0 ? Math.PI / 2 : Math.PI * 1.5); ctx.stroke(); }
      }
    }
  };
  Object.assign(SHAPES, CH3_ANIMALS);

  // ── session 13b: the Reptiles of chapter 4 (spec/chapter4.md › 6.2 "Silhouettes"); the lizard is chapter 3's
  // Hylonomus (Megachirella, Clevosaurus). Facing right, the fill by kingdom (a wild one lilac: Coelophysis) ──
  // a row of small back plates (osteoderms) along a curve of points
  function plates(ctx, s, pts, r) {
    for (const [x, y] of pts) { ctx.beginPath(); ctx.moveTo((x - r) * s, y * s); ctx.lineTo(x * s, (y - r * 1.2) * s); ctx.lineTo((x + r) * s, y * s); ctx.closePath(); body(ctx, s); }
  }
  // a leg of a two-legged animal from the side: hip → knee (forward) → ankle (back) → toes; w its width; drawn in the
  // body's colour with an outline
  function hindLeg(ctx, s, hx, hy, k, w) {
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const path = () => { ctx.beginPath(); ctx.moveTo(hx * s, hy * s); ctx.lineTo((hx + 0.07 * k) * s, (hy + 0.17 * k) * s); ctx.lineTo((hx - 0.03 * k) * s, (hy + 0.33 * k) * s);
      ctx.lineTo((hx + 0.07 * k) * s, (hy + 0.35 * k) * s); };
    ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(3, s * w); path(); ctx.stroke();
    ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = Math.max(1, s * w - Math.max(2, s * 0.05)); path(); ctx.stroke();
    ctx.lineCap = 'butt'; ctx.lineJoin = 'miter';
  }
  const CH4_REPTILES = {
    // Icarosaurus from above: a slim lizard with two half-discs of skin on long ribs at its sides (it glided)
    glider(ctx, s) {
      legs(ctx, s, 2, -0.12, 0.14, 0.06, 0.12);
      for (const d of [-1, 1]) {
        ctx.save(); ctx.fillStyle = WING;
        ctx.beginPath(); ctx.moveTo(s * 0.12, d * s * 0.05); ctx.quadraticCurveTo(s * 0.14, d * s * 0.42, -s * 0.06, d * s * 0.42); ctx.quadraticCurveTo(-s * 0.16, d * s * 0.3, -s * 0.12, d * s * 0.05); ctx.closePath(); body(ctx, s);
        ctx.strokeStyle = WING_LINE; ctx.lineWidth = Math.max(0.8, s * 0.014);
        for (let k = 0; k < 5; k++) { const x = s * (0.09 - k * 0.05); ctx.beginPath(); ctx.moveTo(x, d * s * 0.06); ctx.lineTo(x + s * (0.03 - k * 0.012), d * s * (0.34 + (k === 0 || k === 4 ? -0.08 : 0.04))); ctx.stroke(); }
        ctx.restore();
      }
      ctx.beginPath(); ctx.moveTo(s * 0.44, 0); ctx.quadraticCurveTo(s * 0.4, -s * 0.06, s * 0.28, -s * 0.05); ctx.quadraticCurveTo(s * 0.1, -s * 0.08, -s * 0.14, -s * 0.05);
      ctx.quadraticCurveTo(-s * 0.32, -s * 0.02, -s * 0.5, 0); ctx.quadraticCurveTo(-s * 0.32, s * 0.02, -s * 0.14, s * 0.05); ctx.quadraticCurveTo(s * 0.1, s * 0.08, s * 0.28, s * 0.05);
      ctx.quadraticCurveTo(s * 0.4, s * 0.06, s * 0.44, 0); ctx.closePath(); body(ctx, s);
      eye(ctx, s, 0.36, -0.035); eye(ctx, s, 0.36, 0.035);
    },
    // Eudimorphodon from above: wings of skin held by one long finger, a short body, a long tail with a little vane at
    // its tip, a long head with teeth
    pterosaur(ctx, s) {
      for (const d of [-1, 1]) {
        ctx.save(); ctx.fillStyle = WING;
        ctx.beginPath(); ctx.moveTo(s * 0.1, d * s * 0.04); ctx.lineTo(s * 0.16, d * s * 0.2); ctx.quadraticCurveTo(s * 0.1, d * s * 0.36, -s * 0.06, d * s * 0.48);
        ctx.quadraticCurveTo(-s * 0.08, d * s * 0.26, -s * 0.12, d * s * 0.06); ctx.closePath(); body(ctx, s);
        ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1.4, s * 0.03); ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(s * 0.1, d * s * 0.04); ctx.lineTo(s * 0.16, d * s * 0.2); ctx.quadraticCurveTo(s * 0.1, d * s * 0.36, -s * 0.06, d * s * 0.48); ctx.stroke();
        ctx.lineWidth = Math.max(1, s * 0.016);
        ctx.beginPath(); ctx.moveTo(s * 0.16, d * s * 0.2); ctx.lineTo(s * 0.22, d * s * 0.19); ctx.stroke();
        ctx.lineCap = 'butt'; ctx.restore();
      }
      ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1, s * 0.018);
      ctx.beginPath(); ctx.moveTo(-s * 0.12, 0); ctx.lineTo(-s * 0.44, 0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-s * 0.4, 0); ctx.lineTo(-s * 0.45, -s * 0.04); ctx.lineTo(-s * 0.5, 0); ctx.lineTo(-s * 0.45, s * 0.04); ctx.closePath(); body(ctx, s);
      ctx.beginPath(); ctx.ellipse(-s * 0.01, 0, s * 0.13, s * 0.055, 0, 0, Math.PI * 2); body(ctx, s);
      ctx.beginPath(); ctx.moveTo(s * 0.1, -s * 0.035); ctx.lineTo(s * 0.17, -s * 0.03); ctx.lineTo(s * 0.4, -s * 0.008); ctx.lineTo(s * 0.4, s * 0.008); ctx.lineTo(s * 0.17, s * 0.03); ctx.lineTo(s * 0.1, s * 0.035); ctx.closePath(); body(ctx, s);
      ctx.beginPath(); ctx.moveTo(s * 0.14, -s * 0.03); ctx.lineTo(s * 0.06, -s * 0.07); ctx.lineTo(s * 0.12, -s * 0.01); ctx.closePath(); body(ctx, s);
      eye(ctx, s, 0.2, 0);
    },
    // Euparkeria from the side: a small slim hunter on half-upright legs, its hind legs longer, a row of small plates
    // along its back, a long tail and a pointed head
    archosaur(ctx, s) {
      limbs(ctx, s, [[0.14, 1], [-0.12, -1]], 0.02, 0.24, 0.042);
      ctx.beginPath(); ctx.moveTo(s * 0.47, -s * 0.06); ctx.quadraticCurveTo(s * 0.36, -s * 0.14, s * 0.24, -s * 0.11); ctx.quadraticCurveTo(s * 0.06, -s * 0.12, -s * 0.12, -s * 0.08);
      ctx.quadraticCurveTo(-s * 0.3, -s * 0.03, -s * 0.5, s * 0.06); ctx.quadraticCurveTo(-s * 0.3, s * 0.03, -s * 0.12, s * 0.05); ctx.quadraticCurveTo(s * 0.06, s * 0.07, s * 0.2, s * 0.03);
      ctx.quadraticCurveTo(s * 0.34, -s * 0.0, s * 0.47, -s * 0.06); ctx.closePath(); body(ctx, s);
      plates(ctx, s, [[0.16, -0.115], [0.08, -0.115], [0.0, -0.11], [-0.08, -0.095], [-0.16, -0.075]], 0.022);
      ctx.lineWidth = Math.max(1, s * 0.018); ctx.beginPath(); ctx.moveTo(s * 0.47, -s * 0.06); ctx.lineTo(s * 0.32, -s * 0.055); ctx.stroke();
      eye(ctx, s, 0.35, -0.095);
    },
    // a two-legged dinosaur from the side (Eoraptor, Herrerasaurus, Coelophysis): long hind legs, a body held level
    // over the hips by a long tail, small arms with claws, an S-shaped neck and a head with teeth
    theropod(ctx, s) {
      const f = ctx.fillStyle;
      hindLeg(ctx, s, 0.0, 0.0, 1, 0.055);
      ctx.beginPath(); ctx.moveTo(s * 0.2, -s * 0.14); ctx.quadraticCurveTo(s * 0.02, -s * 0.17, -s * 0.14, -s * 0.1); ctx.quadraticCurveTo(-s * 0.32, -s * 0.06, -s * 0.5, -s * 0.07);
      ctx.quadraticCurveTo(-s * 0.32, -s * 0.0, -s * 0.12, s * 0.06); ctx.quadraticCurveTo(s * 0.06, s * 0.08, s * 0.2, -s * 0.03); ctx.closePath(); body(ctx, s);
      ctx.beginPath(); ctx.moveTo(s * 0.13, -s * 0.15); ctx.quadraticCurveTo(s * 0.2, -s * 0.3, s * 0.27, -s * 0.33); ctx.lineTo(s * 0.48, -s * 0.31); ctx.lineTo(s * 0.47, -s * 0.24);
      ctx.lineTo(s * 0.32, -s * 0.22); ctx.quadraticCurveTo(s * 0.26, -s * 0.12, s * 0.22, -s * 0.02); ctx.closePath(); body(ctx, s);
      ctx.lineWidth = Math.max(1, s * 0.018); ctx.beginPath(); ctx.moveTo(s * 0.47, -s * 0.27); ctx.lineTo(s * 0.33, -s * 0.265); ctx.stroke();
      ctx.fillStyle = '#f5f1e6';
      for (let k = 0; k < 4; k++) { const x = s * (0.45 - k * 0.032); ctx.beginPath(); ctx.moveTo(x, -s * 0.265); ctx.lineTo(x - s * 0.01, -s * 0.24); ctx.lineTo(x - s * 0.02, -s * 0.265); ctx.closePath(); ctx.fill(); }
      ctx.fillStyle = f; hindLeg(ctx, s, -0.04, 0.0, 1, 0.065);
      ctx.strokeStyle = OUT; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(1.4, s * 0.028);
      ctx.beginPath(); ctx.moveTo(s * 0.18, -s * 0.04); ctx.lineTo(s * 0.25, s * 0.03); ctx.lineTo(s * 0.29, s * 0.02); ctx.stroke(); ctx.lineCap = 'butt';
      eye(ctx, s, 0.33, -0.29);
    },
    // a phytosaur from the side (Rutiodon, Mystriosuchus): a crocodile shape low on sprawling legs, armour along the
    // back, a very long thin snout, and its nose holes in a bump high up near the eyes, not at the tip
    phytosaur(ctx, s) {
      limbs(ctx, s, [[0.12, 1], [-0.14, -1]], 0.06, 0.18, 0.05);
      ctx.beginPath(); ctx.moveTo(s * 0.5, s * 0.03); ctx.lineTo(s * 0.24, -s * 0.0); ctx.quadraticCurveTo(s * 0.2, -s * 0.07, s * 0.12, -s * 0.07);
      ctx.quadraticCurveTo(-s * 0.04, -s * 0.11, -s * 0.2, -s * 0.06); ctx.quadraticCurveTo(-s * 0.36, -s * 0.02, -s * 0.5, s * 0.03);
      ctx.quadraticCurveTo(-s * 0.34, s * 0.06, -s * 0.18, s * 0.09); ctx.quadraticCurveTo(0, s * 0.12, s * 0.14, s * 0.07); ctx.lineTo(s * 0.24, s * 0.05); ctx.lineTo(s * 0.5, s * 0.045); ctx.closePath(); body(ctx, s);
      plates(ctx, s, [[0.08, -0.08], [0.0, -0.09], [-0.08, -0.085], [-0.16, -0.07], [-0.24, -0.05], [-0.32, -0.025]], 0.025);
      ctx.beginPath(); ctx.ellipse(s * 0.2, -s * 0.06, s * 0.035, s * 0.025, 0, 0, Math.PI * 2); body(ctx, s);
      ctx.lineWidth = Math.max(1, s * 0.016); ctx.beginPath(); ctx.moveTo(s * 0.5, s * 0.038); ctx.lineTo(s * 0.18, s * 0.03); ctx.stroke();
      eye(ctx, s, 0.15, -0.045);
    },
    // Plateosaurus from the side: a big body on strong hind legs, shorter arms with a big thumb claw, a long neck to a
    // small head, a long heavy tail
    prosauropod(ctx, s) {
      hindLeg(ctx, s, -0.06, 0.04, 1.0, 0.07);
      ctx.beginPath(); ctx.moveTo(s * 0.12, -s * 0.12); ctx.quadraticCurveTo(-s * 0.06, -s * 0.2, -s * 0.22, -s * 0.1); ctx.quadraticCurveTo(-s * 0.38, -s * 0.02, -s * 0.5, s * 0.1);
      ctx.quadraticCurveTo(-s * 0.34, s * 0.08, -s * 0.2, s * 0.1); ctx.quadraticCurveTo(0, s * 0.16, s * 0.14, s * 0.04); ctx.closePath(); body(ctx, s);
      ctx.beginPath(); ctx.moveTo(s * 0.06, -s * 0.13); ctx.quadraticCurveTo(s * 0.26, -s * 0.22, s * 0.32, -s * 0.38); ctx.quadraticCurveTo(s * 0.36, -s * 0.44, s * 0.44, -s * 0.42);
      ctx.lineTo(s * 0.48, -s * 0.38); ctx.lineTo(s * 0.37, -s * 0.34); ctx.quadraticCurveTo(s * 0.3, -s * 0.12, s * 0.16, s * 0.02); ctx.closePath(); body(ctx, s);
      hindLeg(ctx, s, -0.1, 0.04, 1.0, 0.085);
      ctx.strokeStyle = OUT; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(1.8, s * 0.04);
      ctx.beginPath(); ctx.moveTo(s * 0.12, s * 0.0); ctx.lineTo(s * 0.2, s * 0.14); ctx.lineTo(s * 0.17, s * 0.25); ctx.stroke();
      ctx.lineWidth = Math.max(1.2, s * 0.025); ctx.beginPath(); ctx.moveTo(s * 0.17, s * 0.24); ctx.quadraticCurveTo(s * 0.23, s * 0.22, s * 0.24, s * 0.17); ctx.stroke(); ctx.lineCap = 'butt';
      eye(ctx, s, 0.42, -0.4);
    }
  };
  Object.assign(SHAPES, CH4_REPTILES);

  // opts: { flip: true } faces left; { color } overrides the fill
  Art.unit = function (id, ctx, x, y, s, opts) {
    const u = UNITS[id];
    if (!u) return;
    const o = opts || {};
    ctx.save();
    ctx.translate(x, y);
    if (o.flip) ctx.scale(-1, 1);
    ctx.fillStyle = o.color || (u.body === 'limestone' ? '#f1ede4' : u.body === 'acidic' ? '#f19a8f' : FILL[u.kingdom] || '#ddd');
    if (u.boss) ctx.scale(1.25, 1.25);
    (SHAPES[u.shape] || SHAPES[SHAPE_LIKE[u.shape]] || SHAPES.cell)(ctx, s);
    ctx.restore();
  };

  // the badges of how a creature fights (spec/battle.md › Field), drawn with paths, never a font's glyph; centred at
  // (x, y) with radius r. A shooter: a target of red and white rings in a dark frame ({ off: true } greys it: no shots
  // left). A melee fighter: three claw scratches. Used by render/battle.js (the field), ui/text.js (Txt.role: the
  // panel, the confirm card, the atlas) and ui/battle.js (the order bar).
  function frame(ctx, x, y, r, fill, line) {
    ctx.fillStyle = fill; ctx.strokeStyle = line; ctx.lineWidth = Math.max(1, r * 0.14);
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  Art.shooterMark = function (ctx, x, y, r, opts) {
    const off = opts && opts.off;
    ctx.save();
    frame(ctx, x, y, r, 'rgba(12,18,28,0.95)', off ? '#8796a5' : '#ffffff');
    const red = off ? '#7d8790' : '#e53935', white = off ? '#c3cad1' : '#ffffff';
    for (const [k, c] of [[0.76, red], [0.54, white], [0.32, red]]) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r * k, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  };
  // comfort (session 9b): a green heart in a dark frame — the stack is of a one-kingdom army and can live here
  Art.comfortMark = function (ctx, x, y, r) {
    ctx.save();
    frame(ctx, x, y, r, 'rgba(12,28,18,0.95)', '#a5f3a0');
    ctx.fillStyle = '#5fd068';
    const k = r * 0.5;
    ctx.beginPath(); ctx.moveTo(x, y + k * 0.95);
    ctx.bezierCurveTo(x - k * 1.5, y - k * 0.1, x - k * 0.75, y - k * 1.25, x, y - k * 0.45);
    ctx.bezierCurveTo(x + k * 0.75, y - k * 1.25, x + k * 1.5, y - k * 0.1, x, y + k * 0.95);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  };
  Art.meleeMark = function (ctx, x, y, r) {
    ctx.save();
    frame(ctx, x, y, r, '#c62828', '#ffffff');
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(1.2, r * 0.17); ctx.lineCap = 'round';
    for (let k = -1; k <= 1; k++) {
      const dx = k * r * 0.34;
      ctx.beginPath(); ctx.moveTo(x + dx + r * 0.36, y - r * 0.5); ctx.quadraticCurveTo(x + dx + r * 0.08, y - r * 0.02, x + dx - r * 0.34, y + r * 0.5); ctx.stroke();
    }
    ctx.restore();
  };
})();
