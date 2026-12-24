'use strict';

// Kingdoms of Life — schematic creature silhouettes by shape (spec/tech.md › Prototype graphics): a trilobite, a crab,
// a sea scorpion, an Anomalocaris-like shrimp, an eel, an urchin, a starfish, a fish, a straight shell (cone), a
// jellyfish, a worm, a slug, a sponge, a virus, cells and mats; chapter 2's (session 11d): a millipede, a centipede, a
// trigonotarbid, a springtail, Tiktaalik, Ichthyostega, a placoderm, a shark, a goniatite, a sea lily, a lichen crust,
// fungus threads, the Prototaxites trunk, a chytrid spore; chapter 3's animals (session 12d, CH3_ANIMALS): a horseshoe
// crab, a roach, the winged insects (Stenodictya, the griffinfly), Arthropleura, a nautilus, a lizard, synapsids with
// Dimetrodon's sail, Helicoprion, an eel shark, Diplocaulus' boomerang head, the Tully monster, a dicynodont, a
// gorgonopsian, a bracket fungus; chapter 4's (sessions 13b and 13d, CH4_REPTILES, CH4_ANIMALS, CH4_PLANTS): the Reptiles,
// a lungfish, flat amphibians, a nothosaur, Tanystropheus, ichthyosaurs, Saurichthys, a clam shrimp, Triops, a beetle,
// a lobster, a titan insect, a coccolithophore, the root-web fungus, a cynodont, the first turtle, a placodont, a
// rhynchosaur, an aetosaur, a rauisuchian, Pleuromeia, a quillwort, Dictyophyllum, Dicroidium, a ginkgo and a cycad;
// chapter 5's (session 14b, CH5_DINOS): a small ornithopod, Archaeopteryx, a ground bird, a stegosaur, an ankylosaur, a
// big theropod, a sauropod taller than its box (TALL, Art.tallOf), Kalligramma's lacewing and Williamsonia's bennettite;
// and the rest of chapter 5 (session 14d, CH5_ANIMALS, CH5_LINES, CH5_PLANTS): Compsognathus, Velociraptor, Spinosaurus,
// the Great Tyrannosaurus, a horned and a duck-billed dinosaur, Deinosuchus, Quetzalcoatlus, Hesperornis, Mesodma,
// Repenomamus, a sturgeon, a sea turtle, a plesiosaur, a mosasaur, a pliosaur, a stingless bee, Mesolimulus, a giant
// water bug, a termite mound, an ant colony, Nostoc, a diatom, a decomposer mould, a dinoflagellate, a coccolith bloom,
// Archaefructus, a monkey puzzle, a magnolia and a redwood; chapter 6's (session 16h, CH6_ANIMALS, CH6_LINES, CH6_PLANTS):
// Purgatorius, a lemming, a bat, a horse, a canid, the woolly rhino, Paraceratherium and the mammoth (TALL), Darwinius,
// a deer, a wild ox, the cave bear, Megatherium, Glyptodon, a sabre-tooth cat, a penguin, a tortoise, a terror bird,
// Titanoboa, Megalania, a seal, a whale, a butterfly, an ant, a hive, grass, a wild rose, the nipa palm and a baobab.
// UNITS[id].shape picks the drawing, the body type its
// colour (limestone white, acidic red-tinted, neutral by kingdom). Centred at (cx, cy), fitting size s; facing right.
// Real art replaces these later behind the same API: Art.unit(id, ctx, cx, cy, s, opts). Used by render/adventure.js
// (neutrals) and ui/cards.js (the army lists).

var Art = typeof Art !== 'undefined' ? Art : {};

(function () {
  const OUT = 'rgba(15,20,30,0.9)';
  const FILL = { arthropods: '#e9a86a', sea: '#9fc9e8', micro: '#b7e39a', wild: '#d4a5d8', flora: '#8ccf7e', reptiles: '#d9cf7a', warm: '#c9a27e' };   // (session 16b: the Mammals' fur)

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
  // (session 13b draws the Reptiles' shapes, CH4_REPTILES: glider, pterosaur, archosaur, theropod, phytosaur, prosauropod;
  // session 13d all the others, CH4_ANIMALS and CH4_PLANTS, so it is empty again). Session 14a: chapter 5's creatures
  // borrow the nearest drawn shape until sessions 14b (the dinosaurs) and 14d (the others) draw them (session 14b draws
  // the Reptiles' line and the start armies' lacewing and bennettite, CH5_DINOS; session 14d all the others, CH5_ANIMALS,
  // CH5_LINES and CH5_PLANTS, so it is empty again). Session 16a: chapter 6's creatures borrow the nearest drawn shape
  // until session 16h draws them (spec/chapter6.md › 10); session 16h draws them all (CH6_ANIMALS, CH6_LINES, CH6_PLANTS), so
  // it is empty again
  const SHAPE_LIKE = {};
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

  // ── session 13d: the other new creatures of chapter 4 (spec/chapter4.md › 6.3–6.7): the Sea Dwellers' fish,
  // amphibians and sea reptiles, the Arthropods' shrimps, beetle, lobster and titan insect, the Microworld's
  // coccolithophore and root-web fungus, and the wild ones; facing right, the fill by kingdom (a wild one lilac) ──
  // a paddle or a flipper: an ellipse from (x, y) at angle a, length len, width w
  function paddle(ctx, s, x, y, len, w, a) {
    ctx.save(); ctx.translate(x * s, y * s); ctx.rotate(a);
    ctx.beginPath(); ctx.ellipse(len * s / 2, 0, len * s / 2, w * s, 0, 0, Math.PI * 2); body(ctx, s);
    ctx.restore();
  }
  const CH4_ANIMALS = {
    // Ceratodus, a lungfish, from the side: a long heavy body, paddle fins like leaves, a fin fringe round a tail that
    // tapers to a point
    lungfish(ctx, s) {
      const f = ctx.fillStyle;
      ctx.fillStyle = 'rgba(200,225,240,0.7)';
      ctx.beginPath(); ctx.moveTo(s * 0.02, -s * 0.12); ctx.quadraticCurveTo(-s * 0.3, -s * 0.2, -s * 0.5, 0); ctx.quadraticCurveTo(-s * 0.3, s * 0.2, s * 0.0, s * 0.12); ctx.closePath(); body(ctx, s);
      ctx.fillStyle = f;
      paddle(ctx, s, 0.16, 0.08, 0.2, 0.045, 0.9); paddle(ctx, s, -0.12, 0.08, 0.18, 0.04, 0.9);
      ctx.beginPath(); ctx.moveTo(s * 0.45, s * 0.02); ctx.quadraticCurveTo(s * 0.42, -s * 0.11, s * 0.2, -s * 0.12); ctx.quadraticCurveTo(-s * 0.16, -s * 0.12, -s * 0.46, 0);
      ctx.quadraticCurveTo(-s * 0.16, s * 0.12, s * 0.2, s * 0.11); ctx.quadraticCurveTo(s * 0.42, s * 0.1, s * 0.45, s * 0.02); ctx.closePath(); body(ctx, s);
      ctx.lineWidth = Math.max(1, s * 0.02);
      ctx.beginPath(); ctx.moveTo(s * 0.45, s * 0.02); ctx.lineTo(s * 0.32, s * 0.03); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(s * 0.24, -s * 0.1); ctx.quadraticCurveTo(s * 0.21, 0, s * 0.24, s * 0.09); ctx.stroke();
      // big scales
      ctx.strokeStyle = 'rgba(30,40,60,0.35)';
      for (let k = 0; k < 4; k++) for (const y of [-0.04, 0.04]) { ctx.beginPath(); ctx.arc(s * (0.12 - k * 0.1), y * s, s * 0.04, -1.2, 1.2); ctx.stroke(); }
      eye(ctx, s, 0.36, -0.04);
    },
    // a flat amphibian from above (Gerrothorax, Mastodonsaurus, Metoposaurus): a huge flat round-fronted head with eyes
    // on top, a short broad body, four short sprawling legs and a short tail
    flatAmphibian(ctx, s) {
      ctx.strokeStyle = OUT; ctx.lineCap = 'round';
      for (const [x, d, k] of [[0.06, -1, 1], [0.06, 1, 1], [-0.2, -1, -1], [-0.2, 1, -1]]) {
        ctx.lineWidth = Math.max(2, s * 0.05);
        ctx.beginPath(); ctx.moveTo(x * s, d * s * 0.1); ctx.lineTo((x + 0.06 * k) * s, d * s * 0.2); ctx.lineTo((x + 0.02 * k) * s, d * s * 0.28); ctx.stroke();
        ctx.lineWidth = Math.max(1, s * 0.02);
        for (let t = -1; t <= 1; t++) { ctx.beginPath(); ctx.moveTo((x + 0.02 * k) * s, d * s * 0.28); ctx.lineTo((x + 0.02 * k + t * 0.03) * s, d * s * 0.33); ctx.stroke(); }
      }
      ctx.lineCap = 'butt';
      ctx.beginPath(); ctx.moveTo(-s * 0.2, -s * 0.05); ctx.quadraticCurveTo(-s * 0.38, -s * 0.03, -s * 0.48, 0); ctx.quadraticCurveTo(-s * 0.38, s * 0.03, -s * 0.2, s * 0.05); ctx.closePath(); body(ctx, s);
      ctx.beginPath(); ctx.ellipse(-s * 0.08, 0, s * 0.2, s * 0.13, 0, 0, Math.PI * 2); body(ctx, s);
      ctx.beginPath(); ctx.moveTo(s * 0.08, -s * 0.2); ctx.quadraticCurveTo(s * 0.5, -s * 0.22, s * 0.48, 0); ctx.quadraticCurveTo(s * 0.5, s * 0.22, s * 0.08, s * 0.2); ctx.quadraticCurveTo(s * 0.04, 0, s * 0.08, -s * 0.2); ctx.closePath(); body(ctx, s);
      // the sensory grooves of the skull, and the eyes on top
      ctx.lineWidth = Math.max(1, s * 0.016); ctx.strokeStyle = 'rgba(30,40,60,0.45)';
      for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 0.12, d * s * 0.13); ctx.quadraticCurveTo(s * 0.34, d * s * 0.14, s * 0.42, d * s * 0.04); ctx.stroke(); }
      eye(ctx, s, 0.24, -0.06); eye(ctx, s, 0.24, 0.06);
    },
    // Nothosaurus from above: a long neck, a narrow head with long jaws, a slim body, four webbed paddle feet, a long tail
    nothosaur(ctx, s) {
      for (const [x, d, a] of [[0.06, -1, -0.5], [0.06, 1, 0.5], [-0.16, -1, -0.9], [-0.16, 1, 0.9]]) paddle(ctx, s, x, d * 0.05, 0.17, 0.045, d < 0 ? -Math.PI / 2 - a * 0.6 : Math.PI / 2 - a * 0.6);
      ctx.beginPath(); ctx.moveTo(s * 0.1, -s * 0.07); ctx.quadraticCurveTo(-s * 0.1, -s * 0.1, -s * 0.24, -s * 0.05); ctx.quadraticCurveTo(-s * 0.4, -s * 0.02, -s * 0.5, s * 0.02);
      ctx.quadraticCurveTo(-s * 0.4, s * 0.02, -s * 0.24, s * 0.05); ctx.quadraticCurveTo(-s * 0.1, s * 0.1, s * 0.1, s * 0.07); ctx.closePath(); body(ctx, s);
      ctx.beginPath(); ctx.moveTo(s * 0.08, -s * 0.04); ctx.quadraticCurveTo(s * 0.2, -s * 0.03, s * 0.28, -s * 0.035); ctx.lineTo(s * 0.48, -s * 0.01); ctx.lineTo(s * 0.48, s * 0.01); ctx.lineTo(s * 0.28, s * 0.035);
      ctx.quadraticCurveTo(s * 0.2, s * 0.03, s * 0.08, s * 0.04); ctx.closePath(); body(ctx, s);
      ctx.fillStyle = '#f5f1e6';
      for (let k = 0; k < 4; k++) for (const d of [-1, 1]) { const x = s * (0.46 - k * 0.035); ctx.beginPath(); ctx.moveTo(x, d * s * 0.012); ctx.lineTo(x - s * 0.01, d * s * 0.04); ctx.lineTo(x - s * 0.02, d * s * 0.015); ctx.closePath(); ctx.fill(); }
      eye(ctx, s, 0.31, -0.025); eye(ctx, s, 0.31, 0.025);
    },
    // Tanystropheus from the side: a small body on four legs, a neck longer than the body and the tail together,
    // straight and stiff, a small head with teeth
    longNeck(ctx, s) {
      limbs(ctx, s, [[-0.18, 1], [-0.38, -1]], 0.1, 0.27, 0.04);
      ctx.beginPath(); ctx.moveTo(-s * 0.14, s * 0.04); ctx.quadraticCurveTo(-s * 0.28, -s * 0.02, -s * 0.42, s * 0.05); ctx.quadraticCurveTo(-s * 0.48, s * 0.1, -s * 0.5, s * 0.16);
      ctx.quadraticCurveTo(-s * 0.42, s * 0.14, -s * 0.36, s * 0.15); ctx.quadraticCurveTo(-s * 0.26, s * 0.19, -s * 0.14, s * 0.14); ctx.closePath(); body(ctx, s);
      ctx.beginPath(); ctx.moveTo(-s * 0.16, s * 0.05); ctx.lineTo(s * 0.32, -s * 0.33); ctx.lineTo(s * 0.34, -s * 0.3); ctx.lineTo(-s * 0.12, s * 0.12); ctx.closePath(); body(ctx, s);
      ctx.lineWidth = Math.max(1, s * 0.014); ctx.strokeStyle = 'rgba(30,40,60,0.45)';
      for (let k = 1; k < 9; k++) { const t = k / 9, x = -0.15 + t * 0.47, y = 0.08 - t * 0.4; ctx.beginPath(); ctx.moveTo((x - 0.01) * s, (y - 0.012) * s); ctx.lineTo((x + 0.012) * s, (y + 0.014) * s); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(s * 0.3, -s * 0.36); ctx.quadraticCurveTo(s * 0.38, -s * 0.4, s * 0.49, -s * 0.36); ctx.lineTo(s * 0.48, -s * 0.33); ctx.lineTo(s * 0.34, -s * 0.29); ctx.closePath(); body(ctx, s);
      eye(ctx, s, 0.36, -0.355);
    },
    // an ichthyosaur from the side (Cymbospondylus, Shonisaurus, Mixosaurus): a dolphin shape, a long thin snout, a big
    // eye, a fin on the back, a half-moon tail fin, front and back flippers
    ichthyosaur(ctx, s) {
      paddle(ctx, s, 0.14, 0.08, 0.16, 0.035, 0.9); paddle(ctx, s, -0.14, 0.07, 0.1, 0.03, 0.8);
      ctx.beginPath(); ctx.moveTo(-s * 0.32, 0); ctx.quadraticCurveTo(-s * 0.4, -s * 0.06, -s * 0.48, -s * 0.24); ctx.quadraticCurveTo(-s * 0.42, -s * 0.04, -s * 0.44, s * 0.0);
      ctx.quadraticCurveTo(-s * 0.42, s * 0.06, -s * 0.48, s * 0.2); ctx.quadraticCurveTo(-s * 0.38, s * 0.06, -s * 0.32, 0); ctx.closePath(); body(ctx, s);
      ctx.beginPath(); ctx.moveTo(-s * 0.04, -s * 0.12); ctx.lineTo(-s * 0.12, -s * 0.26); ctx.lineTo(-s * 0.16, -s * 0.1); ctx.closePath(); body(ctx, s);
      ctx.beginPath(); ctx.moveTo(s * 0.5, -s * 0.01); ctx.lineTo(s * 0.26, -s * 0.06); ctx.quadraticCurveTo(s * 0.1, -s * 0.15, -s * 0.12, -s * 0.11); ctx.quadraticCurveTo(-s * 0.28, -s * 0.06, -s * 0.36, 0);
      ctx.quadraticCurveTo(-s * 0.28, s * 0.05, -s * 0.12, s * 0.09); ctx.quadraticCurveTo(s * 0.1, s * 0.13, s * 0.26, s * 0.04); ctx.lineTo(s * 0.5, s * 0.005); ctx.closePath(); body(ctx, s);
      ctx.lineWidth = Math.max(1, s * 0.016); ctx.beginPath(); ctx.moveTo(s * 0.5, -s * 0.002); ctx.lineTo(s * 0.26, -s * 0.005); ctx.stroke();
      ctx.fillStyle = '#f5f1e6'; ctx.beginPath(); ctx.arc(s * 0.22, -s * 0.045, s * 0.045, 0, Math.PI * 2); body(ctx, s);
      ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(s * 0.225, -s * 0.045, s * 0.025, 0, Math.PI * 2); ctx.fill();
    },
    // Saurichthys from the side: a long thin fish like a pike, a needle snout full of teeth, its fins far back
    pikeFish(ctx, s) {
      ctx.beginPath(); ctx.moveTo(-s * 0.3, -s * 0.03); ctx.lineTo(-s * 0.48, -s * 0.13); ctx.lineTo(-s * 0.42, 0); ctx.lineTo(-s * 0.48, s * 0.13); ctx.lineTo(-s * 0.3, s * 0.03); ctx.closePath(); body(ctx, s);
      for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(-s * 0.16, d * s * 0.045); ctx.lineTo(-s * 0.26, d * s * 0.14); ctx.lineTo(-s * 0.28, d * s * 0.04); ctx.closePath(); body(ctx, s); }
      ctx.beginPath(); ctx.moveTo(s * 0.5, 0); ctx.lineTo(s * 0.2, -s * 0.035); ctx.quadraticCurveTo(0, -s * 0.07, -s * 0.34, -s * 0.03); ctx.lineTo(-s * 0.34, s * 0.03);
      ctx.quadraticCurveTo(0, s * 0.07, s * 0.2, s * 0.035); ctx.closePath(); body(ctx, s);
      ctx.lineWidth = Math.max(1, s * 0.014); ctx.beginPath(); ctx.moveTo(s * 0.5, 0); ctx.lineTo(s * 0.2, 0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(s * 0.14, -s * 0.045); ctx.lineTo(s * 0.13, s * 0.045); ctx.stroke();
      eye(ctx, s, 0.18, -0.018);
    },
    // Euestheria, a clam shrimp, from the side: a tiny crustacean inside an oval shell of two halves with growth rings,
    // its feathery legs and antennae out under the edge
    clamShrimp(ctx, s) {
      ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1, s * 0.025);
      for (let k = 0; k < 6; k++) { const x = s * (-0.2 + k * 0.07); ctx.beginPath(); ctx.moveTo(x, s * 0.14); ctx.quadraticCurveTo(x + s * 0.03, s * 0.24, x - s * 0.01, s * 0.3); ctx.stroke(); }
      ctx.lineWidth = Math.max(1.2, s * 0.03);
      for (const a of [-0.3, 0.1]) { ctx.beginPath(); ctx.moveTo(s * 0.3, s * 0.05); ctx.quadraticCurveTo(s * 0.42, s * (a + 0.02), s * 0.48, s * (a + 0.1)); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(-s * 0.36, s * 0.12); ctx.quadraticCurveTo(-s * 0.38, -s * 0.28, s * 0.04, -s * 0.3); ctx.quadraticCurveTo(s * 0.38, -s * 0.28, s * 0.36, s * 0.08);
      ctx.quadraticCurveTo(s * 0.2, s * 0.2, -s * 0.36, s * 0.12); ctx.closePath(); body(ctx, s);
      ctx.strokeStyle = 'rgba(60,40,20,0.55)'; ctx.lineWidth = Math.max(1, s * 0.018);
      for (const k of [0.25, 0.45, 0.65, 0.85]) { ctx.beginPath(); ctx.ellipse(-s * 0.04, s * 0.06, s * 0.36 * k, s * 0.3 * k, 0, Math.PI * 1.02, Math.PI * 1.98); ctx.stroke(); }
      ctx.beginPath(); ctx.arc(-s * 0.04, -s * 0.24, s * 0.035, 0, Math.PI * 2); ctx.stroke();
      eye(ctx, s, 0.27, 0.02);
    },
    // Triops from above: a round shield with two small eyes close together, a tail of rings out from under it, two
    // long tail threads, many little legs at the edges
    triops(ctx, s) {
      ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1, s * 0.025);
      for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(-s * 0.3, d * s * 0.02); ctx.quadraticCurveTo(-s * 0.42, d * s * 0.06, -s * 0.5, d * s * 0.16); ctx.stroke(); }
      const n = 6;
      for (let i = n - 1; i >= 0; i--) { ctx.beginPath(); ctx.ellipse(-s * (0.06 + i * 0.045), 0, s * 0.035, s * (0.075 - i * 0.008), 0, 0, Math.PI * 2); body(ctx, s); }
      ctx.lineWidth = Math.max(1, s * 0.02);
      for (let k = 0; k < 5; k++) for (const d of [-1, 1]) { const x = s * (0.2 - k * 0.08); ctx.beginPath(); ctx.moveTo(x, d * s * 0.2); ctx.lineTo(x - s * 0.03, d * s * 0.28); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(s * 0.4, 0); ctx.quadraticCurveTo(s * 0.38, -s * 0.3, s * 0.08, -s * 0.28); ctx.quadraticCurveTo(-s * 0.1, -s * 0.26, -s * 0.12, -s * 0.12);
      ctx.quadraticCurveTo(-s * 0.02, -s * 0.06, -s * 0.02, 0); ctx.quadraticCurveTo(-s * 0.02, s * 0.06, -s * 0.12, s * 0.12); ctx.quadraticCurveTo(-s * 0.1, s * 0.26, s * 0.08, s * 0.28);
      ctx.quadraticCurveTo(s * 0.38, s * 0.3, s * 0.4, 0); ctx.closePath(); body(ctx, s);
      ctx.lineWidth = Math.max(1, s * 0.018); ctx.beginPath(); ctx.moveTo(s * 0.32, 0); ctx.lineTo(s * 0.02, 0); ctx.stroke();
      eye(ctx, s, 0.27, -0.03); eye(ctx, s, 0.27, 0.03);
    },
    // Triamyxa, a tiny beetle, from above: two hard wing cases with a seam between them, a shield behind the head, six
    // legs and short antennae
    beetle(ctx, s) {
      legs(ctx, s, 3, -0.12, 0.14, 0.12, 0.14);
      ctx.lineWidth = Math.max(1, s * 0.022);
      for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 0.36, d * s * 0.04); ctx.lineTo(s * 0.44, d * s * 0.1); ctx.lineTo(s * 0.46, d * s * 0.16); ctx.stroke(); }
      ctx.beginPath(); ctx.ellipse(-s * 0.1, 0, s * 0.3, s * 0.2, 0, 0, Math.PI * 2); body(ctx, s);
      ctx.lineWidth = Math.max(1, s * 0.022); ctx.beginPath(); ctx.moveTo(s * 0.18, 0); ctx.lineTo(-s * 0.4, 0); ctx.stroke();
      ctx.strokeStyle = 'rgba(30,40,60,0.35)';
      for (const d of [-1, 1]) for (const k of [0.07, 0.13]) { ctx.beginPath(); ctx.moveTo(s * 0.14, d * s * k); ctx.quadraticCurveTo(-s * 0.1, d * s * (k + 0.03), -s * 0.34, d * s * k * 0.5); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(s * 0.18, -s * 0.14); ctx.quadraticCurveTo(s * 0.3, -s * 0.13, s * 0.3, 0); ctx.quadraticCurveTo(s * 0.3, s * 0.13, s * 0.18, s * 0.14); ctx.closePath(); body(ctx, s);
      ctx.beginPath(); ctx.ellipse(s * 0.34, 0, s * 0.05, s * 0.065, 0, 0, Math.PI * 2); body(ctx, s);
      eye(ctx, s, 0.35, -0.045); eye(ctx, s, 0.35, 0.045);
    },
    // a lobster relative from above (Pemphix, the crayfish): a shell over the front, a tail of rings ending in a fan, two
    // big claws forward, long antennae
    lobster(ctx, s) {
      legs(ctx, s, 4, -0.02, 0.14, 0.09, 0.1);
      ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1, s * 0.016);
      for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 0.3, d * s * 0.03); ctx.quadraticCurveTo(s * 0.44, d * s * 0.02, s * 0.5, d * s * 0.3); ctx.stroke(); }
      for (const d of [-1, 1]) {
        ctx.lineWidth = Math.max(2, s * 0.04); ctx.beginPath(); ctx.moveTo(s * 0.16, d * s * 0.06); ctx.lineTo(s * 0.24, d * s * 0.16); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(s * 0.34, d * s * 0.17, s * 0.11, s * 0.05, d * 0.15, 0, Math.PI * 2); body(ctx, s);
        ctx.lineWidth = Math.max(1, s * 0.02); ctx.beginPath(); ctx.moveTo(s * 0.45, d * s * 0.17); ctx.lineTo(s * 0.36, d * s * 0.17); ctx.stroke();
      }
      ctx.beginPath(); ctx.moveTo(-s * 0.36, 0); ctx.lineTo(-s * 0.48, -s * 0.1); ctx.lineTo(-s * 0.5, 0); ctx.lineTo(-s * 0.48, s * 0.1); ctx.closePath(); body(ctx, s);
      for (let i = 4; i >= 0; i--) { ctx.beginPath(); ctx.ellipse(-s * (0.06 + i * 0.065), 0, s * 0.04, s * (0.075 - i * 0.006), 0, 0, Math.PI * 2); body(ctx, s); }
      ctx.beginPath(); ctx.ellipse(s * 0.12, 0, s * 0.16, s * 0.085, 0, 0, Math.PI * 2); body(ctx, s);
      ctx.lineWidth = Math.max(1, s * 0.016); ctx.beginPath(); ctx.moveTo(s * 0.1, -s * 0.07); ctx.quadraticCurveTo(s * 0.06, 0, s * 0.1, s * 0.07); ctx.stroke();
      eye(ctx, s, 0.26, -0.04); eye(ctx, s, 0.26, 0.04);
    },
    // a titan insect from above (Mesotitan, Gigatitan): four big wings, the front pair with a dark patch where it may
    // have made its song, long spiny front legs held forward
    titanopteran(ctx, s) {
      const f = ctx.fillStyle;
      for (const d of [-1, 1]) { wing(ctx, s, 0.02, d, 0.46, 0.1, -0.2); wing(ctx, s, 0.1, d, 0.47, 0.085, 0.2); }
      ctx.fillStyle = 'rgba(60,40,30,0.6)';
      for (const d of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * 0.12, d * s * 0.2, s * 0.05, s * 0.035, d * 0.4, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = f;
      ctx.strokeStyle = OUT; ctx.lineCap = 'round';
      for (const d of [-1, 1]) {
        ctx.lineWidth = Math.max(1.6, s * 0.03);
        ctx.beginPath(); ctx.moveTo(s * 0.18, d * s * 0.03); ctx.lineTo(s * 0.32, d * s * 0.12); ctx.lineTo(s * 0.46, d * s * 0.08); ctx.stroke();
        ctx.lineWidth = Math.max(1, s * 0.014);
        for (const k of [0.25, 0.3, 0.38, 0.43]) { const y = k < 0.32 ? d * s * (0.03 + (k - 0.18) * 0.64) : d * s * (0.12 - (k - 0.32) * 0.29); ctx.beginPath(); ctx.moveTo(k * s, y); ctx.lineTo(k * s - s * 0.01, y + d * s * 0.035); ctx.stroke(); }
      }
      ctx.lineCap = 'butt';
      ctx.beginPath(); ctx.moveTo(s * 0.04, -s * 0.04); ctx.lineTo(-s * 0.42, -s * 0.025); ctx.lineTo(-s * 0.46, 0); ctx.lineTo(-s * 0.42, s * 0.025); ctx.lineTo(s * 0.04, s * 0.04); ctx.closePath(); body(ctx, s);
      ctx.beginPath(); ctx.ellipse(s * 0.12, 0, s * 0.1, s * 0.055, 0, 0, Math.PI * 2); body(ctx, s);
      ctx.beginPath(); ctx.ellipse(s * 0.24, 0, s * 0.05, s * 0.06, 0, 0, Math.PI * 2); body(ctx, s);
      eye(ctx, s, 0.26, -0.04); eye(ctx, s, 0.26, 0.04);
    },
    // a coccolithophore: a round cell in a coat of chalk plates (coccoliths), each a little ring
    coccolith(ctx, s) {
      ctx.beginPath(); ctx.arc(0, 0, s * 0.34, 0, Math.PI * 2); body(ctx, s);
      const ring = (x, y, r) => { ctx.beginPath(); ctx.ellipse(x * s, y * s, r * s, r * 0.8 * s, Math.atan2(y, x), 0, Math.PI * 2); body(ctx, s); ctx.lineWidth = Math.max(1, s * 0.016); ctx.beginPath(); ctx.ellipse(x * s, y * s, r * 0.5 * s, r * 0.4 * s, Math.atan2(y, x), 0, Math.PI * 2); ctx.stroke(); };
      for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5; ring(Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0.1); }
      for (let k = 0; k < 5; k++) { const a = k * Math.PI * 0.4 + 0.3; ring(Math.cos(a) * 0.15, Math.sin(a) * 0.15, 0.09); }
      ring(0, 0, 0.09);
    },
    // the root-web fungus: a cycad's thick root, its fine fungus threads round it and inside it with little bubbles,
    // and drops of water carried along them
    fungus(ctx, s) {
      const col = ctx.fillStyle;
      ctx.fillStyle = '#9a6b3e'; ctx.beginPath(); ctx.moveTo(-s * 0.1, -s * 0.48); ctx.quadraticCurveTo(-s * 0.02, 0, -s * 0.12, s * 0.46); ctx.lineTo(s * 0.06, s * 0.46);
      ctx.quadraticCurveTo(s * 0.12, 0, s * 0.08, -s * 0.48); ctx.closePath(); body(ctx, s);
      const net = [[-0.44, -0.3, -0.06, -0.2], [-0.46, 0.06, -0.05, 0.1], [0.06, -0.1, 0.46, -0.26], [0.06, 0.2, 0.44, 0.34], [-0.4, 0.36, -0.08, 0.3], [0.08, -0.38, 0.4, -0.44], [0.05, 0.04, 0.42, 0.06]];
      for (const [w, c] of [[Math.max(2.4, s * 0.05), OUT], [Math.max(1.2, s * 0.026), col]]) {
        ctx.strokeStyle = c; ctx.lineWidth = w;
        for (const [a, b, x, y] of net) { ctx.beginPath(); ctx.moveTo(a * s, b * s); ctx.quadraticCurveTo(((a + x) / 2) * s, ((b + y) / 2 + 0.07) * s, x * s, y * s); ctx.stroke(); }
      }
      ctx.fillStyle = col;
      for (const [x, y] of [[-0.02, -0.18], [0.0, 0.12], [-0.04, 0.3], [0.02, -0.34]]) { ctx.beginPath(); ctx.arc(x * s, y * s, s * 0.05, 0, Math.PI * 2); body(ctx, s); }
      ctx.fillStyle = '#6ec6ff';
      for (const [x, y] of [[-0.3, -0.18], [0.28, -0.12], [0.3, 0.26], [-0.28, 0.14]]) {
        ctx.beginPath(); ctx.moveTo(x * s, (y - 0.07) * s); ctx.quadraticCurveTo((x + 0.05) * s, y * s, x * s, (y + 0.03) * s); ctx.quadraticCurveTo((x - 0.05) * s, y * s, x * s, (y - 0.07) * s); body(ctx, s);
      }
    },
    // a cynodont from the side (Thrinaxodon, Cynognathus): almost like a dog, its legs under the body, a deep head with
    // a big canine tooth, a short tail; whisker pits on the snout
    cynodont(ctx, s) {
      ctx.strokeStyle = OUT; ctx.lineCap = 'round';
      for (const [x, b] of [[0.16, 1], [-0.18, -1]]) {
        ctx.lineWidth = Math.max(2, s * 0.055);
        ctx.beginPath(); ctx.moveTo(x * s, s * 0.06); ctx.lineTo((x - 0.03 * b) * s, s * 0.18); ctx.lineTo((x + 0.01) * s, s * 0.3); ctx.lineTo((x + 0.06) * s, s * 0.3); ctx.stroke();
      }
      ctx.lineCap = 'butt';
      ctx.beginPath(); ctx.moveTo(s * 0.2, -s * 0.1); ctx.quadraticCurveTo(0, -s * 0.15, -s * 0.24, -s * 0.09); ctx.quadraticCurveTo(-s * 0.36, -s * 0.06, -s * 0.48, 0.02 * s);
      ctx.quadraticCurveTo(-s * 0.36, 0, -s * 0.26, s * 0.08); ctx.quadraticCurveTo(0, s * 0.14, s * 0.22, s * 0.07); ctx.closePath(); body(ctx, s);
      ctx.beginPath(); ctx.moveTo(s * 0.16, -s * 0.11); ctx.quadraticCurveTo(s * 0.28, -s * 0.2, s * 0.4, -s * 0.12); ctx.lineTo(s * 0.48, -s * 0.06); ctx.lineTo(s * 0.47, s * 0.02);
      ctx.lineTo(s * 0.32, s * 0.06); ctx.quadraticCurveTo(s * 0.24, s * 0.08, s * 0.18, s * 0.05); ctx.closePath(); body(ctx, s);
      ctx.lineWidth = Math.max(1, s * 0.018); ctx.beginPath(); ctx.moveTo(s * 0.47, -s * 0.01); ctx.lineTo(s * 0.3, -s * 0.0); ctx.stroke();
      ctx.fillStyle = '#f5f1e6'; ctx.beginPath(); ctx.moveTo(s * 0.42, -s * 0.015); ctx.lineTo(s * 0.41, s * 0.07); ctx.lineTo(s * 0.39, -s * 0.01); ctx.closePath(); body(ctx, s);
      ctx.fillStyle = '#111'; for (const [x, y] of [[0.44, -0.06], [0.42, -0.045], [0.45, -0.035]]) { ctx.beginPath(); ctx.arc(x * s, y * s, s * 0.008, 0, Math.PI * 2); ctx.fill(); }
      eye(ctx, s, 0.33, -0.1);
    },
    // Proganochelys, one of the first turtles, from the side: a high shell of plates, a head that cannot pull in, with
    // little spikes on the neck, a tail with a club of spikes
    turtle(ctx, s) {
      limbs(ctx, s, [[0.2, 1], [-0.2, -1]], 0.08, 0.26, 0.07);
      ctx.beginPath(); ctx.moveTo(-s * 0.3, s * 0.06); ctx.lineTo(-s * 0.46, s * 0.12); ctx.lineTo(-s * 0.3, s * 0.12); ctx.closePath(); body(ctx, s);
      for (const x of [-0.42, -0.36]) { ctx.beginPath(); ctx.moveTo((x - 0.02) * s, s * 0.1); ctx.lineTo(x * s, s * 0.05); ctx.lineTo((x + 0.02) * s, s * 0.1); ctx.closePath(); body(ctx, s); }
      ctx.beginPath(); ctx.moveTo(s * 0.22, s * 0.0); ctx.quadraticCurveTo(s * 0.34, -s * 0.06, s * 0.42, -s * 0.04); ctx.quadraticCurveTo(s * 0.48, s * 0.0, s * 0.44, s * 0.06); ctx.lineTo(s * 0.24, s * 0.1); ctx.closePath(); body(ctx, s);
      for (const x of [0.28, 0.33]) { ctx.beginPath(); ctx.moveTo((x - 0.02) * s, -s * 0.03); ctx.lineTo(x * s, -s * 0.08); ctx.lineTo((x + 0.02) * s, -s * 0.03); ctx.closePath(); body(ctx, s); }
      ctx.beginPath(); ctx.moveTo(-s * 0.34, s * 0.12); ctx.quadraticCurveTo(-s * 0.34, -s * 0.3, 0, -s * 0.3); ctx.quadraticCurveTo(s * 0.32, -s * 0.3, s * 0.32, s * 0.1); ctx.closePath(); body(ctx, s);
      ctx.lineWidth = Math.max(1, s * 0.02); ctx.strokeStyle = 'rgba(30,40,60,0.55)';
      ctx.beginPath(); ctx.moveTo(-s * 0.3, -s * 0.02); ctx.quadraticCurveTo(0, -s * 0.1, s * 0.29, -s * 0.03); ctx.stroke();
      for (const x of [-0.18, -0.04, 0.1, 0.22]) { ctx.beginPath(); ctx.moveTo(x * s, -s * 0.06); ctx.lineTo((x * 0.8) * s, -s * 0.28); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x * s, -s * 0.06); ctx.lineTo(x * s, s * 0.11); ctx.stroke(); }
      ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1.2, s * 0.03); ctx.beginPath(); ctx.moveTo(-s * 0.36, s * 0.12); ctx.lineTo(s * 0.34, s * 0.11); ctx.stroke();
      eye(ctx, s, 0.39, -0.01);
    },
    // Placodus from the side: a heavy body with a row of bony bumps on its back, short paddles, a blunt head with flat
    // crushing teeth and front teeth that stick out (it pulled shellfish off the rocks)
    placodont(ctx, s) {
      paddle(ctx, s, 0.14, 0.1, 0.16, 0.04, 1.0); paddle(ctx, s, -0.18, 0.1, 0.14, 0.04, 1.0);
      ctx.beginPath(); ctx.moveTo(s * 0.26, -s * 0.06); ctx.quadraticCurveTo(0, -s * 0.2, -s * 0.24, -s * 0.1); ctx.quadraticCurveTo(-s * 0.38, -s * 0.05, -s * 0.5, s * 0.02);
      ctx.quadraticCurveTo(-s * 0.36, s * 0.04, -s * 0.24, s * 0.1); ctx.quadraticCurveTo(0, s * 0.16, s * 0.26, s * 0.07); ctx.closePath(); body(ctx, s);
      plates(ctx, s, [[0.12, -0.155], [0.02, -0.165], [-0.08, -0.15], [-0.18, -0.12]], 0.025);
      ctx.beginPath(); ctx.moveTo(s * 0.22, -s * 0.08); ctx.quadraticCurveTo(s * 0.36, -s * 0.13, s * 0.44, -s * 0.05); ctx.lineTo(s * 0.45, s * 0.03); ctx.quadraticCurveTo(s * 0.36, s * 0.08, s * 0.22, s * 0.07); ctx.closePath(); body(ctx, s);
      ctx.fillStyle = '#f5f1e6';
      for (const y of [-0.01, 0.025]) { ctx.beginPath(); ctx.moveTo(s * 0.44, y * s); ctx.lineTo(s * 0.5, (y + 0.01) * s); ctx.lineTo(s * 0.44, (y + 0.025) * s); ctx.closePath(); body(ctx, s); }
      ctx.lineWidth = Math.max(1, s * 0.018); ctx.beginPath(); ctx.moveTo(s * 0.44, s * 0.015); ctx.lineTo(s * 0.32, s * 0.02); ctx.stroke();
      eye(ctx, s, 0.36, -0.05);
    },
    // Hyperodapedon, a rhynchosaur, from the side: a barrel body on short legs, a wide head with a sharp hooked beak
    rhynchosaur(ctx, s) {
      limbs(ctx, s, [[0.14, 1], [-0.18, -1]], 0.06, 0.25, 0.065);
      ctx.beginPath(); ctx.moveTo(s * 0.2, -s * 0.08); ctx.quadraticCurveTo(-s * 0.02, -s * 0.2, -s * 0.24, -s * 0.1); ctx.quadraticCurveTo(-s * 0.38, -s * 0.04, -s * 0.5, s * 0.06);
      ctx.quadraticCurveTo(-s * 0.36, s * 0.06, -s * 0.24, s * 0.1); ctx.quadraticCurveTo(0, s * 0.17, s * 0.22, s * 0.08); ctx.closePath(); body(ctx, s);
      ctx.beginPath(); ctx.moveTo(s * 0.16, -s * 0.1); ctx.quadraticCurveTo(s * 0.3, -s * 0.2, s * 0.42, -s * 0.12); ctx.quadraticCurveTo(s * 0.5, -s * 0.06, s * 0.47, s * 0.06);
      ctx.lineTo(s * 0.43, s * 0.0); ctx.lineTo(s * 0.4, s * 0.05); ctx.quadraticCurveTo(s * 0.3, s * 0.1, s * 0.18, s * 0.07); ctx.closePath(); body(ctx, s);
      ctx.lineWidth = Math.max(1, s * 0.018); ctx.beginPath(); ctx.moveTo(s * 0.42, s * 0.0); ctx.lineTo(s * 0.28, s * 0.02); ctx.stroke();
      eye(ctx, s, 0.32, -0.09);
    },
    // Desmatosuchus, an aetosaur, from the side: a low body in rows of armour plates, long spikes out of its shoulders, a
    // small head with a snout like a pig's, a long armoured tail
    aetosaur(ctx, s) {
      const f = ctx.fillStyle;
      limbs(ctx, s, [[0.14, 1], [-0.18, -1]], 0.06, 0.24, 0.06);
      ctx.beginPath(); ctx.moveTo(s * 0.26, -s * 0.06); ctx.quadraticCurveTo(0, -s * 0.16, -s * 0.24, -s * 0.09); ctx.quadraticCurveTo(-s * 0.38, -s * 0.04, -s * 0.5, s * 0.04);
      ctx.quadraticCurveTo(-s * 0.36, s * 0.05, -s * 0.24, s * 0.1); ctx.quadraticCurveTo(0, s * 0.14, s * 0.26, s * 0.07); ctx.closePath(); body(ctx, s);
      ctx.lineWidth = Math.max(1, s * 0.016); ctx.strokeStyle = 'rgba(30,40,60,0.5)';
      for (let k = 0; k < 8; k++) { const x = s * (0.22 - k * 0.075); ctx.beginPath(); ctx.moveTo(x, -s * (0.13 - Math.abs(k - 3) * 0.012)); ctx.lineTo(x - s * 0.01, s * 0.1); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(s * 0.24, -s * 0.02); ctx.quadraticCurveTo(0, -s * 0.06, -s * 0.4, s * 0.03); ctx.stroke();
      // the shoulder spikes
      ctx.fillStyle = '#f5f1e6';
      for (const [x, y, a] of [[0.18, -0.1, -0.5], [0.1, -0.13, -0.3]]) { ctx.beginPath(); ctx.moveTo((x - 0.03) * s, y * s); ctx.lineTo((x + 0.06 + a * 0.1) * s, (y - 0.2) * s); ctx.lineTo((x + 0.03) * s, (y + 0.01) * s); ctx.closePath(); body(ctx, s); }
      ctx.fillStyle = f;
      ctx.beginPath(); ctx.moveTo(s * 0.24, -s * 0.06); ctx.quadraticCurveTo(s * 0.34, -s * 0.1, s * 0.42, -s * 0.04); ctx.lineTo(s * 0.47, s * 0.0); ctx.lineTo(s * 0.46, s * 0.05); ctx.quadraticCurveTo(s * 0.34, s * 0.08, s * 0.24, s * 0.06); ctx.closePath(); body(ctx, s);
      ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(s * 0.455, s * 0.015, s * 0.01, 0, Math.PI * 2); ctx.fill();
      eye(ctx, s, 0.35, -0.04);
    },
    // Postosuchus, a rauisuchian, from the side: a big deep head with long teeth, a strong body on straight legs under
    // it (not out to the sides, like a dinosaur's), a row of plates along the back, a long tail
    rauisuchian(ctx, s) {
      ctx.strokeStyle = OUT; ctx.lineCap = 'round';
      for (const [x, w] of [[0.1, 0.06], [-0.16, 0.075]]) {
        ctx.lineWidth = Math.max(2, s * w);
        ctx.beginPath(); ctx.moveTo(x * s, s * 0.02); ctx.lineTo((x + 0.02) * s, s * 0.16); ctx.lineTo(x * s, s * 0.3); ctx.lineTo((x + 0.06) * s, s * 0.31); ctx.stroke();
      }
      ctx.lineCap = 'butt';
      ctx.beginPath(); ctx.moveTo(s * 0.14, -s * 0.13); ctx.quadraticCurveTo(-s * 0.06, -s * 0.18, -s * 0.24, -s * 0.11); ctx.quadraticCurveTo(-s * 0.38, -s * 0.06, -s * 0.5, s * 0.0);
      ctx.quadraticCurveTo(-s * 0.36, s * 0.02, -s * 0.24, s * 0.07); ctx.quadraticCurveTo(0, s * 0.12, s * 0.18, s * 0.04); ctx.closePath(); body(ctx, s);
      plates(ctx, s, [[0.08, -0.16], [0.0, -0.165], [-0.08, -0.155], [-0.16, -0.135], [-0.24, -0.11], [-0.32, -0.08]], 0.022);
      ctx.beginPath(); ctx.moveTo(s * 0.1, -s * 0.14); ctx.quadraticCurveTo(s * 0.22, -s * 0.26, s * 0.36, -s * 0.22); ctx.lineTo(s * 0.5, -s * 0.12); ctx.lineTo(s * 0.49, -s * 0.03);
      ctx.lineTo(s * 0.36, s * 0.0); ctx.lineTo(s * 0.38, s * 0.04); ctx.quadraticCurveTo(s * 0.26, s * 0.08, s * 0.14, s * 0.04); ctx.closePath(); body(ctx, s);
      ctx.lineWidth = Math.max(1, s * 0.018); ctx.beginPath(); ctx.moveTo(s * 0.49, -s * 0.05); ctx.lineTo(s * 0.24, -s * 0.03); ctx.stroke();
      ctx.fillStyle = '#f5f1e6';
      for (let k = 0; k < 5; k++) { const x = s * (0.47 - k * 0.045); ctx.beginPath(); ctx.moveTo(x, -s * 0.045); ctx.lineTo(x - s * 0.012, s * (k % 2 ? 0.0 : 0.02)); ctx.lineTo(x - s * 0.024, -s * 0.04); ctx.closePath(); ctx.fill(); }
      ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(s * 0.32, -s * 0.15, s * 0.035, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffd54a'; ctx.beginPath(); ctx.arc(s * 0.325, -s * 0.155, s * 0.013, 0, Math.PI * 2); ctx.fill();
    }
  };
  Object.assign(SHAPES, CH4_ANIMALS);

  // ── session 13d: Flora's plants of chapter 4 (spec/chapter4.md › 6.6), upright on the hex's floor like chapter 3's ──
  // a leaf: the plant's fill with a thin dark green edge (a thick outline would swallow a small leaf)
  function leafy(ctx, s) { ctx.lineWidth = Math.max(0.8, s * 0.016); ctx.strokeStyle = LEAF_D; ctx.fill(); ctx.stroke(); }
  const CH4_PLANTS = {
    // Pleuromeia: one thick unbranched stem on a base of four lobes, a tuft of long grass-like leaves and a cone on top
    pleuromeia(ctx, s) {
      const f = ctx.fillStyle;
      ctx.fillStyle = BARK;
      ctx.beginPath(); ctx.moveTo(-s * 0.26, s * 0.44); ctx.quadraticCurveTo(-s * 0.12, s * 0.3, -s * 0.07, s * 0.3); ctx.lineTo(s * 0.07, s * 0.3); ctx.quadraticCurveTo(s * 0.12, s * 0.3, s * 0.26, s * 0.44); ctx.closePath(); body(ctx, s);
      trunk(ctx, s, -0.16, 0.34, 0.06, 0.075);
      ctx.strokeStyle = BARK_D; ctx.lineWidth = Math.max(1, s * 0.016);
      for (let y = -0.1; y < 0.3; y += 0.07) for (const x of [-0.03, 0.03]) { ctx.beginPath(); ctx.arc(x * s, y * s, s * 0.012, 0, Math.PI * 2); ctx.stroke(); }
      ctx.fillStyle = f;
      for (const a of [-2.7, -2.3, -1.9, -1.25, -0.85, -0.45]) { const x = Math.cos(a) * 0.34, y = -0.16 + Math.sin(a) * 0.22;
        ctx.beginPath(); ctx.moveTo(-s * 0.02, -s * 0.16); ctx.quadraticCurveTo(x * 0.5 * s, (y - 0.08) * s, x * s, y * s); ctx.quadraticCurveTo(x * 0.5 * s, (y + 0.03) * s, s * 0.02, -s * 0.14); ctx.closePath(); leafy(ctx, s); }
      ctx.fillStyle = '#c98a3c'; ctx.beginPath(); ctx.ellipse(0, -s * 0.3, s * 0.06, s * 0.12, 0, 0, Math.PI * 2); body(ctx, s);
      ctx.strokeStyle = 'rgba(60,40,20,0.6)'; ctx.lineWidth = Math.max(1, s * 0.014);
      for (let y = -0.38; y < -0.2; y += 0.05) { ctx.beginPath(); ctx.moveTo(-s * 0.05, y * s); ctx.lineTo(s * 0.05, (y + 0.03) * s); ctx.stroke(); }
    },
    // Isoetites, a quillwort: a rosette of stiff quill-like leaves out of a round corm, on the bottom of clear water
    quillwort(ctx, s) {
      ctx.strokeStyle = 'rgba(140,200,240,0.8)'; ctx.lineWidth = Math.max(1, s * 0.02);
      ctx.beginPath(); ctx.moveTo(-s * 0.48, -s * 0.36); ctx.quadraticCurveTo(-s * 0.24, -s * 0.4, 0, -s * 0.36); ctx.quadraticCurveTo(s * 0.24, -s * 0.32, s * 0.48, -s * 0.36); ctx.stroke();
      const f = ctx.fillStyle;
      for (let k = 0; k < 11; k++) {
        const a = -Math.PI / 2 + (k - 5) * 0.17, L = 0.62 - Math.abs(k - 5) * 0.04, x = Math.cos(a) * L, y = 0.3 + Math.sin(a) * L;
        ctx.beginPath(); ctx.moveTo(-s * 0.02, s * 0.3); ctx.quadraticCurveTo((x * 0.6) * s, (0.3 + Math.sin(a) * L * 0.6) * s, x * s, y * s); ctx.quadraticCurveTo((x * 0.6 + 0.02) * s, (0.3 + Math.sin(a) * L * 0.6) * s, s * 0.02, s * 0.3); ctx.closePath(); leafy(ctx, s);
      }
      ctx.fillStyle = '#b08a5a'; ctx.beginPath(); ctx.ellipse(0, s * 0.34, s * 0.1, s * 0.07, 0, 0, Math.PI * 2); body(ctx, s);
      ctx.strokeStyle = BARK_D; ctx.lineWidth = Math.max(1, s * 0.016);
      for (const d of [-1, 0, 1]) { ctx.beginPath(); ctx.moveTo(d * s * 0.05, s * 0.4); ctx.lineTo(d * s * 0.12, s * 0.47); ctx.stroke(); }
      ctx.fillStyle = f;
    },
    // Dictyophyllum: fern leaves on long stalks, each one spread like an open hand
    fern(ctx, s) {
      for (const [x1, y1, a] of [[-0.24, -0.18, -0.6], [0.22, -0.24, 0.5], [0.0, -0.34, 0.0]]) {
        ctx.strokeStyle = LEAF_D; ctx.lineWidth = Math.max(1.4, s * 0.035);
        ctx.beginPath(); ctx.moveTo(0, s * 0.44); ctx.quadraticCurveTo(x1 * 0.3 * s, s * 0.1, x1 * s, y1 * s); ctx.stroke();
        for (let k = 0; k < 5; k++) {
          const b = a - Math.PI / 2 + (k - 2) * 0.42, ex = x1 + Math.cos(b) * 0.2, ey = y1 + Math.sin(b) * 0.2;
          ctx.beginPath(); ctx.moveTo(x1 * s, y1 * s); ctx.quadraticCurveTo(((x1 + ex) / 2 + Math.cos(b + 1.4) * 0.07) * s, ((y1 + ey) / 2 + Math.sin(b + 1.4) * 0.07) * s, ex * s, ey * s);
          ctx.quadraticCurveTo(((x1 + ex) / 2 + Math.cos(b - 1.4) * 0.07) * s, ((y1 + ey) / 2 + Math.sin(b - 1.4) * 0.07) * s, x1 * s, y1 * s); ctx.closePath(); leafy(ctx, s);
        }
      }
      ctx.strokeStyle = BARK_D; ctx.lineWidth = Math.max(1.2, s * 0.03);
      ctx.beginPath(); ctx.moveTo(-s * 0.24, s * 0.46); ctx.quadraticCurveTo(0, s * 0.4, s * 0.24, s * 0.46); ctx.stroke();
    },
    // Dicroidium, a seed fern of the south: a small tree whose leaves fork in two like a Y
    seedFern(ctx, s) {
      roots(ctx, s, 0.44, 0.2);
      trunk(ctx, s, -0.1, 0.44, 0.05, 0.09);
      const fork = (x0, y0, a, L) => {
        const mx = x0 + Math.cos(a) * L * 0.45, my = y0 + Math.sin(a) * L * 0.45;
        ctx.strokeStyle = LEAF_D; ctx.lineWidth = Math.max(1.2, s * 0.028);
        ctx.beginPath(); ctx.moveTo(x0 * s, y0 * s); ctx.lineTo(mx * s, my * s); ctx.stroke();
        for (const d of [-0.45, 0.45]) {
          const ex = mx + Math.cos(a + d) * L * 0.55, ey = my + Math.sin(a + d) * L * 0.55;
          ctx.beginPath(); ctx.moveTo(mx * s, my * s); ctx.lineTo(ex * s, ey * s); ctx.stroke();
          for (let k = 1; k <= 3; k++) { const t = k / 4, px = mx + (ex - mx) * t, py = my + (ey - my) * t;
            for (const e of [-1, 1]) { ctx.beginPath(); ctx.ellipse((px + Math.cos(a + d + e * 1.3) * 0.045) * s, (py + Math.sin(a + d + e * 1.3) * 0.045) * s, s * 0.045, s * 0.024, a + d + e * 1.3, 0, Math.PI * 2); leafy(ctx, s); } }
        }
      };
      for (const a of [-2.6, -2.0, -1.57, -1.1, -0.5]) fork(0, -0.1, a, 0.38);
    },
    // Ginkgoites: a ginkgo relative, a trunk with short branches and fan-shaped leaves
    ginkgo(ctx, s) {
      trunk(ctx, s, -0.3, 0.44, 0.04, 0.09);
      ctx.strokeStyle = BARK; ctx.lineWidth = Math.max(2, s * 0.04);
      for (const [x, y] of [[-0.3, -0.2], [0.3, -0.24], [-0.22, -0.02], [0.24, 0.0]]) { ctx.beginPath(); ctx.moveTo(0, (y + 0.12) * s); ctx.lineTo(x * s, y * s); ctx.stroke(); }
      const fan = (x, y, a) => { ctx.beginPath(); ctx.moveTo(x * s, y * s); ctx.arc(x * s, y * s, s * 0.11, a - 0.7, a + 0.7); ctx.closePath(); leafy(ctx, s);
        ctx.lineWidth = Math.max(1, s * 0.012); ctx.beginPath(); ctx.moveTo(x * s, y * s); ctx.lineTo((x + Math.cos(a) * 0.11) * s, (y + Math.sin(a) * 0.11) * s); ctx.stroke(); };
      for (const [x, y, a] of [[-0.3, -0.2, -2.2], [-0.3, -0.2, -1.2], [0.3, -0.24, -0.9], [0.3, -0.24, -1.9], [-0.22, -0.02, -2.6], [0.24, 0.0, -0.5], [0, -0.3, -1.57], [0.02, -0.3, -0.7], [-0.02, -0.3, -2.4]]) fan(x, y, a);
    },
    // Bjuvia, a cycad: a thick trunk patterned like a pineapple, a crown of stiff feather-like leaves, and big poisonous
    // seeds in its middle
    cycad(ctx, s) {
      const f = ctx.fillStyle;
      ctx.fillStyle = BARK;
      ctx.beginPath(); ctx.moveTo(-s * 0.15, s * 0.44); ctx.quadraticCurveTo(-s * 0.18, s * 0.1, -s * 0.12, -s * 0.06); ctx.lineTo(s * 0.12, -s * 0.06); ctx.quadraticCurveTo(s * 0.18, s * 0.1, s * 0.15, s * 0.44); ctx.closePath(); body(ctx, s);
      ctx.save(); ctx.clip(); ctx.strokeStyle = BARK_D; ctx.lineWidth = Math.max(1, s * 0.016);
      for (let k = -6; k <= 6; k++) { ctx.beginPath(); ctx.moveTo((k * 0.06 - 0.3) * s, s * 0.44); ctx.lineTo((k * 0.06 + 0.3) * s, -s * 0.1); ctx.stroke(); ctx.beginPath(); ctx.moveTo((k * 0.06 + 0.3) * s, s * 0.44); ctx.lineTo((k * 0.06 - 0.3) * s, -s * 0.1); ctx.stroke(); }
      ctx.restore();
      ctx.fillStyle = f;
      for (const a of [-2.9, -2.45, -2.0, -1.57, -1.14, -0.7, -0.25]) {
        const x = Math.cos(a) * 0.46, y = -0.08 + Math.sin(a) * 0.36;
        ctx.strokeStyle = LEAF_D; ctx.lineWidth = Math.max(2.4, s * 0.045);
        ctx.beginPath(); ctx.moveTo(0, -s * 0.08); ctx.lineTo(x * s, y * s); ctx.stroke();
        ctx.strokeStyle = f; ctx.lineWidth = Math.max(1.2, s * 0.022);
        ctx.beginPath(); ctx.moveTo(0, -s * 0.08); ctx.lineTo(x * s, y * s); ctx.stroke();
        ctx.lineWidth = Math.max(1, s * 0.026);
        for (let k = 1; k <= 5; k++) { const t = k / 6, px = x * t, py = -0.08 + (y + 0.08) * t, n = 0.05 * (1 - t * 0.5);
          for (const e of [-1, 1]) { ctx.beginPath(); ctx.moveTo(px * s, py * s); ctx.lineTo((px + Math.cos(a + e * 1.1) * n) * s, (py + Math.sin(a + e * 1.1) * n) * s); ctx.stroke(); } }
      }
      ctx.fillStyle = '#e07b39';
      for (const [x, y] of [[-0.06, -0.1], [0.05, -0.11], [0, -0.16]]) { ctx.beginPath(); ctx.ellipse(x * s, y * s, s * 0.045, s * 0.055, 0, 0, Math.PI * 2); body(ctx, s); }
    }
  };
  Object.assign(SHAPES, CH4_PLANTS);

  // ── session 14b: the dinosaurs of chapter 5 (spec/chapter5.md › 6.2 "Silhouettes"): a small ornithopod, Archaeopteryx,
  // a ground bird, a stegosaur, an ankylosaur, a big theropod and a sauropod; and the two shapes of the other kingdoms'
  // start armies that 14a borrowed (Kalligramma's lacewing, Williamsonia's bennettite). Facing right ──
  // the pictures taller than their box (× its height, the extra above it): the sauropod's neck. Art.unit scales one into
  // the box unless opts.tall lets it overflow upwards (render/battle.js: a level 5 stack, its feet on the hex's floor,
  // never wider and never lower than the box, so the count badges stay clear; they are drawn after every picture)
  const TALL = { sauropod: 1.4, paraceratherium: 1.3, proboscid: 1.3 };   // (session 16h: Paraceratherium, the mammoth)
  // a straight pillar leg of a big four-legged dinosaur from the side: from the body (top) down to the foot, w wide
  function pillar(ctx, s, x, top, foot, w) {
    ctx.beginPath(); ctx.moveTo((x - w / 2) * s, top * s); ctx.lineTo((x - w / 2 + 0.01) * s, foot * s); ctx.lineTo((x + w / 2 + 0.02) * s, foot * s);
    ctx.lineTo((x + w / 2) * s, top * s); ctx.closePath(); body(ctx, s);
  }
  // a small part with a thin outline (a thick one would swallow it)
  function thin(ctx, s) { ctx.lineWidth = Math.max(0.8, s * 0.022); ctx.strokeStyle = OUT; ctx.fill(); ctx.stroke(); }
  // a row of white spikes: [x, y, dx, dy] base point and the tip's offset
  function spikes(ctx, s, list, w) {
    const f = ctx.fillStyle;
    ctx.fillStyle = '#f5f1e6';
    for (const [x, y, dx, dy] of list) { ctx.beginPath(); ctx.moveTo((x - w) * s, y * s); ctx.lineTo((x + dx) * s, (y + dy) * s); ctx.lineTo((x + w) * s, y * s); ctx.closePath(); thin(ctx, s); }
    ctx.fillStyle = f;
  }
  const CH5_DINOS = {
    // Heterodontosaurus, Oryctodromeus: a small plant eater on two long legs, a long tail, a short neck to a small head
    // with a horny beak (and a fang: Heterodontosaurus means "lizard with different teeth"), bristles along its back
    smallOrnithopod(ctx, s) {
      const f = ctx.fillStyle;
      hindLeg(ctx, s, -0.02, 0.02, 0.95, 0.05);
      ctx.beginPath(); ctx.moveTo(s * 0.2, -s * 0.1); ctx.quadraticCurveTo(s * 0.02, -s * 0.17, -s * 0.14, -s * 0.1); ctx.quadraticCurveTo(-s * 0.32, -s * 0.07, -s * 0.5, -s * 0.13);
      ctx.quadraticCurveTo(-s * 0.32, -s * 0.0, -s * 0.12, s * 0.07); ctx.quadraticCurveTo(s * 0.06, s * 0.09, s * 0.2, -s * 0.02); ctx.closePath(); body(ctx, s);
      ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1, s * 0.014);
      for (const [x, y] of [[0.08, -0.15], [0.02, -0.155], [-0.04, -0.145], [-0.1, -0.125], [-0.16, -0.105]]) { ctx.beginPath(); ctx.moveTo(x * s, y * s); ctx.lineTo((x - 0.025) * s, (y - 0.05) * s); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(s * 0.13, -s * 0.12); ctx.quadraticCurveTo(s * 0.19, -s * 0.24, s * 0.28, -s * 0.27); ctx.quadraticCurveTo(s * 0.36, -s * 0.3, s * 0.42, -s * 0.25);
      ctx.lineTo(s * 0.48, -s * 0.2); ctx.lineTo(s * 0.38, -s * 0.18); ctx.quadraticCurveTo(s * 0.28, -s * 0.15, s * 0.22, -s * 0.01); ctx.closePath(); body(ctx, s);
      ctx.fillStyle = '#e0b040'; ctx.beginPath(); ctx.moveTo(s * 0.43, -s * 0.245); ctx.lineTo(s * 0.48, -s * 0.2); ctx.lineTo(s * 0.42, -s * 0.19); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#f5f1e6'; ctx.beginPath(); ctx.moveTo(s * 0.37, -s * 0.185); ctx.lineTo(s * 0.38, -s * 0.15); ctx.lineTo(s * 0.39, -s * 0.185); ctx.closePath(); ctx.fill();
      ctx.fillStyle = f; hindLeg(ctx, s, -0.06, 0.02, 0.95, 0.06);
      ctx.strokeStyle = OUT; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(1.4, s * 0.026);
      ctx.beginPath(); ctx.moveTo(s * 0.16, -s * 0.03); ctx.lineTo(s * 0.22, s * 0.04); ctx.lineTo(s * 0.26, s * 0.03); ctx.stroke(); ctx.lineCap = 'butt';
      eye(ctx, s, 0.35, -0.24);
    },
    // Archaeopteryx from above: feathered wings with three clawed fingers at their front edge, a long bony tail with a
    // feather on each side of every bone, and a head with teeth
    archaeopteryx(ctx, s) {
      const f = ctx.fillStyle;
      ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1.2, s * 0.025);
      ctx.beginPath(); ctx.moveTo(-s * 0.1, 0); ctx.lineTo(-s * 0.46, 0); ctx.stroke();
      for (let k = 0; k < 5; k++) { const x = -0.13 - k * 0.065; for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x * s, d * s * 0.01); ctx.quadraticCurveTo((x - 0.03) * s, d * s * 0.1, (x - 0.09) * s, d * s * 0.09); ctx.lineTo((x - 0.065) * s, d * s * 0.01); ctx.closePath(); thin(ctx, s); } }
      for (const d of [-1, 1]) {
        const tip = [-0.08, d * 0.48], root = [-0.13, d * 0.05], n = 5;
        ctx.beginPath(); ctx.moveTo(s * 0.1, d * s * 0.05); ctx.quadraticCurveTo(s * 0.26, d * s * 0.3, tip[0] * s, tip[1] * s);
        for (let i = 1; i <= n; i++) {
          const ax = tip[0] + (root[0] - tip[0]) * (i - 1) / n, ay = tip[1] + (root[1] - tip[1]) * (i - 1) / n, bx = tip[0] + (root[0] - tip[0]) * i / n, by = tip[1] + (root[1] - tip[1]) * i / n;
          ctx.quadraticCurveTo(((ax + bx) / 2 - 0.07) * s, ((ay + by) / 2) * s, bx * s, by * s);
        }
        ctx.closePath(); body(ctx, s);
        ctx.lineWidth = Math.max(0.8, s * 0.012);
        for (let i = 1; i < n; i++) { const t = i / n; ctx.beginPath(); ctx.moveTo((0.13 + 0.02 * t) * s, d * (0.08 + 0.26 * t) * s); ctx.lineTo((tip[0] + (root[0] - tip[0]) * t - 0.02) * s, (tip[1] + (root[1] - tip[1]) * t) * s); ctx.stroke(); }
        ctx.lineWidth = Math.max(1, s * 0.02); ctx.lineCap = 'round';
        for (const [x, y] of [[0.18, 0.2], [0.19, 0.25], [0.17, 0.3]]) { ctx.beginPath(); ctx.moveTo(x * s, d * y * s); ctx.quadraticCurveTo((x + 0.06) * s, d * (y - 0.01) * s, (x + 0.06) * s, d * (y + 0.025) * s); ctx.stroke(); }
        ctx.lineCap = 'butt';
      }
      ctx.beginPath(); ctx.ellipse(0, 0, s * 0.14, s * 0.075, 0, 0, Math.PI * 2); body(ctx, s);
      ctx.beginPath(); ctx.moveTo(s * 0.12, -s * 0.04); ctx.quadraticCurveTo(s * 0.22, -s * 0.06, s * 0.3, -s * 0.02); ctx.lineTo(s * 0.36, 0); ctx.lineTo(s * 0.3, s * 0.02); ctx.quadraticCurveTo(s * 0.22, s * 0.06, s * 0.12, s * 0.04); ctx.closePath(); body(ctx, s);
      ctx.fillStyle = '#f5f1e6';
      for (const d of [-1, 1]) for (const x of [0.26, 0.3]) { ctx.beginPath(); ctx.moveTo(x * s, d * s * 0.018); ctx.lineTo((x + 0.012) * s, d * s * 0.04); ctx.lineTo((x + 0.024) * s, d * s * 0.012); ctx.closePath(); ctx.fill(); }
      ctx.fillStyle = f;
      eye(ctx, s, 0.22, -0.03); eye(ctx, s, 0.22, 0.03);
    },
    // Asteriornis (the "Wonderchicken"), Confuciusornis: a plump bird on the ground, its wing folded, a short tail, a
    // small head with a beak and no teeth, thin legs with toes
    groundBird(ctx, s) {
      ctx.strokeStyle = OUT; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(1.6, s * 0.03);
      for (const x of [-0.04, 0.05]) { ctx.beginPath(); ctx.moveTo(x * s, s * 0.12); ctx.lineTo((x + 0.03) * s, s * 0.26); ctx.lineTo(x * s, s * 0.38); ctx.stroke();
        ctx.lineWidth = Math.max(1.2, s * 0.022); ctx.beginPath(); ctx.moveTo((x - 0.05) * s, s * 0.39); ctx.lineTo(x * s, s * 0.38); ctx.lineTo((x + 0.08) * s, s * 0.4); ctx.stroke(); ctx.lineWidth = Math.max(1.6, s * 0.03); }
      ctx.lineCap = 'butt';
      ctx.beginPath(); ctx.moveTo(-s * 0.18, -s * 0.04); ctx.lineTo(-s * 0.42, -s * 0.2); ctx.quadraticCurveTo(-s * 0.48, -s * 0.08, -s * 0.4, s * 0.02); ctx.lineTo(-s * 0.18, s * 0.08); ctx.closePath(); body(ctx, s);
      ctx.beginPath(); ctx.ellipse(0, s * 0.0, s * 0.25, s * 0.16, -0.12, 0, Math.PI * 2); body(ctx, s);
      ctx.beginPath(); ctx.moveTo(s * 0.12, -s * 0.06); ctx.quadraticCurveTo(s * 0.16, -s * 0.2, s * 0.22, -s * 0.24); ctx.lineTo(s * 0.3, -s * 0.16); ctx.quadraticCurveTo(s * 0.26, -s * 0.06, s * 0.22, s * 0.02); ctx.closePath(); body(ctx, s);
      ctx.beginPath(); ctx.arc(s * 0.25, -s * 0.24, s * 0.08, 0, Math.PI * 2); body(ctx, s);
      ctx.fillStyle = '#e0b040'; ctx.beginPath(); ctx.moveTo(s * 0.31, -s * 0.27); ctx.lineTo(s * 0.41, -s * 0.23); ctx.lineTo(s * 0.31, -s * 0.2); ctx.closePath(); body(ctx, s);
      ctx.fillStyle = 'rgba(30,40,60,0.18)'; ctx.beginPath(); ctx.ellipse(-s * 0.05, -s * 0.01, s * 0.17, s * 0.085, -0.25, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(30,40,60,0.6)'; ctx.lineWidth = Math.max(1, s * 0.014);
      for (const y of [-0.04, 0.0, 0.04]) { ctx.beginPath(); ctx.moveTo(s * 0.06, (y - 0.03) * s); ctx.quadraticCurveTo(-s * 0.08, (y + 0.0) * s, -s * 0.2, (y + 0.05) * s); ctx.stroke(); }
      eye(ctx, s, 0.27, -0.26);
    },
    // Stegosaurus from the side: its back arched high over the hips with two rows of big plates, four spikes at the
    // end of its tail, a small head held low
    stegosaur(ctx, s) {
      const f = ctx.fillStyle;
      pillar(ctx, s, 0.13, 0.02, 0.34, 0.06); pillar(ctx, s, -0.17, 0.0, 0.34, 0.08);
      ctx.fillStyle = '#d9825a';
      for (const [x, y, h, w] of [[0.2, -0.07, 0.11, 0.045], [0.11, -0.12, 0.17, 0.055], [0.01, -0.15, 0.23, 0.065], [-0.09, -0.15, 0.25, 0.07], [-0.19, -0.13, 0.2, 0.065], [-0.28, -0.09, 0.14, 0.055], [-0.35, -0.05, 0.09, 0.04]]) {
        ctx.beginPath(); ctx.moveTo((x - w) * s, (y + 0.03) * s); ctx.lineTo((x - w * 0.3) * s, (y - h) * s); ctx.lineTo((x + w * 0.5) * s, (y - h * 0.85) * s); ctx.lineTo((x + w) * s, (y + 0.03) * s); ctx.closePath(); thin(ctx, s);
      }
      spikes(ctx, s, [[-0.42, -0.03, -0.06, -0.13], [-0.36, -0.05, -0.02, -0.14], [-0.46, -0.01, -0.04, -0.08]], 0.025);
      ctx.fillStyle = f;
      ctx.beginPath(); ctx.moveTo(s * 0.3, s * 0.02); ctx.quadraticCurveTo(s * 0.14, -s * 0.12, -s * 0.06, -s * 0.15); ctx.quadraticCurveTo(-s * 0.26, -s * 0.14, -s * 0.5, -s * 0.02);
      ctx.quadraticCurveTo(-s * 0.3, s * 0.03, -s * 0.16, s * 0.1); ctx.quadraticCurveTo(s * 0.06, s * 0.16, s * 0.26, s * 0.09); ctx.closePath(); body(ctx, s);
      ctx.beginPath(); ctx.moveTo(s * 0.26, s * 0.0); ctx.quadraticCurveTo(s * 0.36, -s * 0.02, s * 0.44, s * 0.05); ctx.lineTo(s * 0.46, s * 0.1); ctx.quadraticCurveTo(s * 0.36, s * 0.11, s * 0.27, s * 0.09); ctx.closePath(); body(ctx, s);
      pillar(ctx, s, 0.18, 0.05, 0.36, 0.065); pillar(ctx, s, -0.12, 0.04, 0.36, 0.09);
      eye(ctx, s, 0.38, 0.04);
    },
    // Ankylosaurus from the side: a low wide body under bony armour with knobs, spikes along its flank, horns at the
    // back of a wide head, and a heavy club at the end of its tail
    ankylosaur(ctx, s) {
      const f = ctx.fillStyle;
      pillar(ctx, s, 0.16, 0.06, 0.3, 0.06); pillar(ctx, s, -0.16, 0.06, 0.3, 0.07);
      ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(3, s * 0.06); ctx.beginPath(); ctx.moveTo(-s * 0.28, s * 0.03); ctx.lineTo(-s * 0.42, s * 0.01); ctx.stroke();
      ctx.strokeStyle = f; ctx.lineWidth = Math.max(1, s * 0.06 - Math.max(2, s * 0.05)); ctx.beginPath(); ctx.moveTo(-s * 0.28, s * 0.03); ctx.lineTo(-s * 0.42, s * 0.01); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(-s * 0.44, s * 0.01, s * 0.055, s * 0.045, 0, 0, Math.PI * 2); body(ctx, s);
      spikes(ctx, s, [[0.2, 0.05, 0.03, 0.08], [0.07, 0.07, 0.0, 0.09], [-0.06, 0.07, -0.02, 0.09], [-0.19, 0.05, -0.05, 0.08]], 0.032);
      ctx.beginPath(); ctx.moveTo(s * 0.3, s * 0.07); ctx.quadraticCurveTo(s * 0.24, -s * 0.15, -s * 0.02, -s * 0.16); ctx.quadraticCurveTo(-s * 0.26, -s * 0.15, -s * 0.32, s * 0.04);
      ctx.quadraticCurveTo(0, s * 0.11, s * 0.3, s * 0.07); ctx.closePath(); body(ctx, s);
      ctx.fillStyle = '#f5f1e6';
      for (const [x, y] of [[0.16, -0.08], [0.06, -0.12], [-0.05, -0.13], [-0.16, -0.11], [-0.24, -0.06], [0.2, -0.0], [0.1, -0.04], [-0.01, -0.06], [-0.12, -0.05], [-0.22, 0.0], [0.04, 0.02], [-0.08, 0.02]]) {
        ctx.beginPath(); ctx.arc(x * s, y * s, s * 0.026, 0, Math.PI * 2); thin(ctx, s);
      }
      ctx.fillStyle = f;
      ctx.beginPath(); ctx.moveTo(s * 0.27, -s * 0.03); ctx.lineTo(s * 0.4, -s * 0.04); ctx.lineTo(s * 0.47, s * 0.04); ctx.lineTo(s * 0.45, s * 0.1); ctx.lineTo(s * 0.29, s * 0.1); ctx.closePath(); body(ctx, s);
      spikes(ctx, s, [[0.31, -0.035, -0.06, -0.06], [0.38, -0.04, 0.0, -0.07]], 0.025);
      ctx.fillStyle = f; ctx.lineWidth = Math.max(1, s * 0.016); ctx.strokeStyle = OUT; ctx.beginPath(); ctx.moveTo(s * 0.46, s * 0.07); ctx.lineTo(s * 0.38, s * 0.075); ctx.stroke();
      pillar(ctx, s, 0.2, 0.07, 0.32, 0.065); pillar(ctx, s, -0.12, 0.07, 0.32, 0.075);
      eye(ctx, s, 0.37, 0.01);
    },
    // Allosaurus, Giganotosaurus: chapter 4's two-legged hunter grown big — thick legs, a deep head with a row of blade
    // teeth and a small horn over the eye, tiny arms
    bigTheropod(ctx, s) {
      const f = ctx.fillStyle;
      hindLeg(ctx, s, 0.0, 0.0, 1, 0.07);
      ctx.beginPath(); ctx.moveTo(s * 0.2, -s * 0.15); ctx.quadraticCurveTo(s * 0.02, -s * 0.2, -s * 0.14, -s * 0.12); ctx.quadraticCurveTo(-s * 0.32, -s * 0.07, -s * 0.5, -s * 0.08);
      ctx.quadraticCurveTo(-s * 0.32, s * 0.01, -s * 0.12, s * 0.08); ctx.quadraticCurveTo(s * 0.06, s * 0.1, s * 0.2, -s * 0.02); ctx.closePath(); body(ctx, s);
      ctx.beginPath(); ctx.moveTo(s * 0.1, -s * 0.16); ctx.quadraticCurveTo(s * 0.14, -s * 0.3, s * 0.22, -s * 0.38); ctx.lineTo(s * 0.42, -s * 0.37); ctx.lineTo(s * 0.5, -s * 0.3);
      ctx.lineTo(s * 0.49, -s * 0.21); ctx.lineTo(s * 0.38, -s * 0.18); ctx.lineTo(s * 0.33, -s * 0.13); ctx.quadraticCurveTo(s * 0.28, -s * 0.09, s * 0.24, -s * 0.0); ctx.closePath(); body(ctx, s);
      ctx.lineWidth = Math.max(1, s * 0.018); ctx.beginPath(); ctx.moveTo(s * 0.49, -s * 0.255); ctx.lineTo(s * 0.3, -s * 0.24); ctx.stroke();
      ctx.fillStyle = '#f5f1e6';
      for (let k = 0; k < 6; k++) { const x = s * (0.47 - k * 0.03); ctx.beginPath(); ctx.moveTo(x, -s * 0.255); ctx.lineTo(x - s * 0.01, -s * 0.225); ctx.lineTo(x - s * 0.02, -s * 0.253); ctx.closePath(); ctx.fill(); }
      ctx.fillStyle = f; ctx.beginPath(); ctx.moveTo(s * 0.27, -s * 0.375); ctx.lineTo(s * 0.3, -s * 0.43); ctx.lineTo(s * 0.34, -s * 0.372); ctx.closePath(); body(ctx, s);
      hindLeg(ctx, s, -0.04, 0.0, 1, 0.085);
      ctx.strokeStyle = OUT; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(1.4, s * 0.028);
      ctx.beginPath(); ctx.moveTo(s * 0.17, -s * 0.05); ctx.lineTo(s * 0.22, s * 0.0); ctx.lineTo(s * 0.25, -s * 0.01); ctx.stroke(); ctx.lineCap = 'butt';
      ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(s * 0.32, -s * 0.33, s * 0.03, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffd54a'; ctx.beginPath(); ctx.arc(s * 0.325, -s * 0.335, s * 0.011, 0, Math.PI * 2); ctx.fill();
    },
    // Brachiosaurus, Argentinosaurus: a huge body on four pillar legs, the front ones longer, a long tail, and a long
    // neck held high to a small head (TALL: the neck reaches above the box)
    sauropod(ctx, s) {
      pillar(ctx, s, 0.12, -0.02, 0.44, 0.08); pillar(ctx, s, -0.18, 0.0, 0.44, 0.09);
      ctx.beginPath(); ctx.moveTo(s * 0.26, -s * 0.08); ctx.quadraticCurveTo(s * 0.16, -s * 0.25, -s * 0.02, -s * 0.19); ctx.quadraticCurveTo(-s * 0.22, -s * 0.14, -s * 0.34, -s * 0.04);
      ctx.quadraticCurveTo(-s * 0.42, s * 0.02, -s * 0.5, s * 0.08); ctx.quadraticCurveTo(-s * 0.38, s * 0.07, -s * 0.24, s * 0.12); ctx.quadraticCurveTo(0, s * 0.2, s * 0.26, s * 0.1); ctx.closePath(); body(ctx, s);
      ctx.beginPath(); ctx.moveTo(s * 0.08, -s * 0.18); ctx.quadraticCurveTo(s * 0.2, -s * 0.46, s * 0.26, -s * 0.76); ctx.quadraticCurveTo(s * 0.28, -s * 0.85, s * 0.36, -s * 0.86);
      ctx.lineTo(s * 0.45, -s * 0.83); ctx.lineTo(s * 0.47, -s * 0.78); ctx.lineTo(s * 0.37, -s * 0.75); ctx.quadraticCurveTo(s * 0.33, -s * 0.5, s * 0.28, -s * 0.04); ctx.closePath(); body(ctx, s);
      ctx.strokeStyle = 'rgba(30,40,60,0.45)'; ctx.lineWidth = Math.max(1, s * 0.014);
      for (const [x0, y0, x1, y1] of [[0.16, -0.36, 0.31, -0.36], [0.2, -0.5, 0.33, -0.5], [0.23, -0.64, 0.35, -0.64]]) { ctx.beginPath(); ctx.moveTo(x0 * s, y0 * s); ctx.lineTo(x1 * s, y1 * s); ctx.stroke(); }
      pillar(ctx, s, 0.18, -0.02, 0.46, 0.09); pillar(ctx, s, -0.12, 0.02, 0.46, 0.1);
      eye(ctx, s, 0.37, -0.81);
    },
    // Kalligramma from above: a lacewing like a butterfly, four broad wings each with a dark eyespot, long feelers
    lacewing(ctx, s) {
      for (const d of [-1, 1]) { wing(ctx, s, 0.06, d, 0.44, 0.13, 0.35, true); wing(ctx, s, -0.04, d, 0.4, 0.12, -0.3, true); }
      ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1, s * 0.016);
      for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 0.2, d * s * 0.02); ctx.quadraticCurveTo(s * 0.34, d * s * 0.04, s * 0.44, d * s * 0.14); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(s * 0.04, -s * 0.03); ctx.lineTo(-s * 0.36, -s * 0.015); ctx.lineTo(-s * 0.38, 0); ctx.lineTo(-s * 0.36, s * 0.015); ctx.lineTo(s * 0.04, s * 0.03); ctx.closePath(); body(ctx, s);
      ctx.beginPath(); ctx.ellipse(s * 0.1, 0, s * 0.09, s * 0.045, 0, 0, Math.PI * 2); body(ctx, s);
      eye(ctx, s, 0.18, -0.025); eye(ctx, s, 0.18, 0.025);
    },
    // Williamsonia, a bennettite: a thin forked trunk, at each tip a tuft of stiff cycad-like leaves round a cone like
    // a flower (insects visited it before there were flowers)
    bennettite(ctx, s) {
      const f = ctx.fillStyle;
      trunk(ctx, s, -0.04, 0.44, 0.035, 0.06);
      ctx.strokeStyle = BARK; ctx.lineWidth = Math.max(3, s * 0.05); ctx.lineCap = 'round';
      for (const [x, y] of [[-0.24, -0.22], [0.24, -0.28]]) { ctx.beginPath(); ctx.moveTo(0, -s * 0.02); ctx.quadraticCurveTo(x * 0.3 * s, -s * 0.1, x * s, y * s); ctx.stroke(); }
      ctx.lineCap = 'butt';
      for (const [cx, cy] of [[-0.24, -0.22], [0.24, -0.28]]) {
        for (const a of [-2.8, -2.3, -1.85, -1.3, -0.85, -0.35]) {
          const x = cx + Math.cos(a) * 0.2, y = cy + Math.sin(a) * 0.17;
          ctx.strokeStyle = LEAF_D; ctx.lineWidth = Math.max(1.8, s * 0.03); ctx.beginPath(); ctx.moveTo(cx * s, cy * s); ctx.lineTo(x * s, y * s); ctx.stroke();
          ctx.strokeStyle = f; ctx.lineWidth = Math.max(1, s * 0.016); ctx.beginPath(); ctx.moveTo(cx * s, cy * s); ctx.lineTo(x * s, y * s); ctx.stroke();
          ctx.strokeStyle = LEAF_D; ctx.lineWidth = Math.max(0.8, s * 0.014);
          for (let k = 1; k <= 3; k++) { const t = k / 4, px = cx + (x - cx) * t, py = cy + (y - cy) * t; for (const e of [-1, 1]) { ctx.beginPath(); ctx.moveTo(px * s, py * s); ctx.lineTo((px + Math.cos(a + e * 1.1) * 0.035) * s, (py + Math.sin(a + e * 1.1) * 0.035) * s); ctx.stroke(); } }
        }
        ctx.fillStyle = '#f2d36b';
        for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; ctx.beginPath(); ctx.ellipse((cx + Math.cos(a) * 0.055) * s, (cy + Math.sin(a) * 0.055) * s, s * 0.05, s * 0.025, a, 0, Math.PI * 2); thin(ctx, s); }
        ctx.fillStyle = '#c98a3c'; ctx.beginPath(); ctx.arc(cx * s, cy * s, s * 0.04, 0, Math.PI * 2); thin(ctx, s);
        ctx.fillStyle = f;
      }
    }
  };
  Object.assign(SHAPES, CH5_DINOS);

  // ── session 14d: every other new creature of chapter 5 (spec/chapter5.md › 6.3–6.7): the wild dinosaurs and the
  // Master, the pterosaur on the ground, the diving bird, the small mammals, the crocodile, the Sea Dwellers' sturgeon,
  // sea turtle and sea reptiles, the Arthropods' bee, horseshoe crab, water bug and colonies, the Microworld's survivors
  // and the coccolith bloom; then Flora's first flowers and trees (CH5_PLANTS). Facing right, the fill by kingdom (a
  // wild one lilac), so SHAPE_LIKE is empty again ──
  // small white teeth along a jaw from x0 to x1 at y, pointing down (d = 1) or up (d = −1), h long
  function teeth(ctx, s, x0, x1, y, n, d, h) {
    const f = ctx.fillStyle; ctx.fillStyle = '#f5f1e6';
    for (let k = 0; k < n; k++) {
      const x = x0 + (x1 - x0) * (k + 0.5) / n, w = Math.abs(x1 - x0) / n * 0.42;
      ctx.beginPath(); ctx.moveTo((x - w) * s, y * s); ctx.lineTo(x * s, (y + d * (h || 0.03)) * s); ctx.lineTo((x + w) * s, y * s); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = f;
  }
  // the sea under a wavy surface at y (a swimmer half in it, a water plant rooted in it), from x0 to x1, down to y1
  function sea(ctx, s, x0, x1, y, y1) {
    const f = ctx.fillStyle;
    ctx.fillStyle = 'rgba(90,160,220,0.35)';
    ctx.beginPath(); ctx.moveTo(x0 * s, y * s);
    for (let x = x0; x < x1 - 1e-6; x += 0.1) ctx.quadraticCurveTo((x + 0.05) * s, (y - 0.03) * s, Math.min(x + 0.1, x1) * s, y * s);
    ctx.lineTo(x1 * s, y1 * s); ctx.lineTo(x0 * s, y1 * s); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(50,120,190,0.9)'; ctx.lineWidth = Math.max(1, s * 0.018);
    ctx.beginPath(); ctx.moveTo(x0 * s, y * s);
    for (let x = x0; x < x1 - 1e-6; x += 0.1) ctx.quadraticCurveTo((x + 0.05) * s, (y - 0.03) * s, Math.min(x + 0.1, x1) * s, y * s);
    ctx.stroke();
    ctx.fillStyle = f;
  }
  // a tiny ant from above at (x, y), its head towards angle a, r long
  function ant(ctx, s, x, y, a, r) {
    ctx.save(); ctx.translate(x * s, y * s); ctx.rotate(a);
    ctx.strokeStyle = '#2a1d14'; ctx.lineWidth = Math.max(0.8, s * 0.008);
    for (const k of [-0.25, 0.05, 0.3]) for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(k * r * s, 0); ctx.lineTo((k - 0.15) * r * s, d * r * 0.55 * s); ctx.stroke(); }
    ctx.fillStyle = '#2a1d14';
    for (const [k, rr] of [[-0.5, 0.28], [0.05, 0.18], [0.5, 0.2]]) { ctx.beginPath(); ctx.arc(k * r * s, 0, rr * r * s, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }
  // a bendy branch of a tree: a thick line in the fill colour with an outline, along a curve
  function bough(ctx, s, x0, y0, cx, cy, x1, y1, w) {
    const f = ctx.fillStyle;
    const path = () => { ctx.beginPath(); ctx.moveTo(x0 * s, y0 * s); ctx.quadraticCurveTo(cx * s, cy * s, x1 * s, y1 * s); };
    ctx.lineCap = 'round';
    ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(3, s * w); path(); ctx.stroke();
    ctx.strokeStyle = f; ctx.lineWidth = Math.max(1, s * w - Math.max(2, s * 0.035)); path(); ctx.stroke();
    ctx.lineCap = 'butt';
  }
  const CH5_ANIMALS = {
    // Compsognathus: a hunter as small as a chicken on two thin legs, a long thin tail, a long neck in an S to a small
    // low head with little teeth, short arms with two claws
    smallTheropod(ctx, s) {
      const f = ctx.fillStyle;
      hindLeg(ctx, s, -0.02, 0.04, 0.95, 0.04);
      ctx.beginPath(); ctx.moveTo(s * 0.14, -s * 0.05); ctx.quadraticCurveTo(-s * 0.02, -s * 0.11, -s * 0.16, -s * 0.05); ctx.quadraticCurveTo(-s * 0.34, s * 0.0, -s * 0.5, -s * 0.07);
      ctx.quadraticCurveTo(-s * 0.32, s * 0.05, -s * 0.12, s * 0.08); ctx.quadraticCurveTo(s * 0.06, s * 0.09, s * 0.15, s * 0.01); ctx.closePath(); body(ctx, s);
      ctx.beginPath(); ctx.moveTo(s * 0.09, -s * 0.06); ctx.quadraticCurveTo(s * 0.22, -s * 0.12, s * 0.22, -s * 0.24); ctx.quadraticCurveTo(s * 0.23, -s * 0.31, s * 0.3, -s * 0.32);
      ctx.lineTo(s * 0.47, -s * 0.27); ctx.lineTo(s * 0.46, -s * 0.24); ctx.lineTo(s * 0.31, -s * 0.22); ctx.quadraticCurveTo(s * 0.29, -s * 0.12, s * 0.16, s * 0.0); ctx.closePath(); body(ctx, s);
      ctx.lineWidth = Math.max(0.8, s * 0.014); ctx.beginPath(); ctx.moveTo(s * 0.46, -s * 0.255); ctx.lineTo(s * 0.33, -s * 0.245); ctx.stroke();
      teeth(ctx, s, 0.34, 0.45, -0.252, 4, 1, 0.018);
      ctx.fillStyle = f; hindLeg(ctx, s, -0.06, 0.04, 0.95, 0.05);
      ctx.strokeStyle = OUT; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(1.2, s * 0.022);
      ctx.beginPath(); ctx.moveTo(s * 0.14, -s * 0.02); ctx.lineTo(s * 0.2, s * 0.04); ctx.lineTo(s * 0.25, s * 0.03); ctx.moveTo(s * 0.2, s * 0.04); ctx.lineTo(s * 0.23, s * 0.08); ctx.stroke(); ctx.lineCap = 'butt';
      eye(ctx, s, 0.35, -0.28);
    },
    // Velociraptor: a slim hunter with feathers — its arms are small feathered wings, a fan of feathers at the end of its
    // stiff tail, a long low snout, and the big sickle claw held up on each foot
    raptor(ctx, s) {
      const f = ctx.fillStyle;
      hindLeg(ctx, s, -0.02, 0.02, 1, 0.05);
      ctx.fillStyle = 'rgba(30,40,60,0.28)';
      for (const a of [-0.55, -0.25, 0.05, 0.35]) { ctx.beginPath(); ctx.ellipse(-s * 0.44 + Math.cos(Math.PI + a) * s * 0.03, -s * 0.1 + Math.sin(Math.PI + a) * s * 0.06, s * 0.07, s * 0.022, a, 0, Math.PI * 2); thin(ctx, s); }
      ctx.fillStyle = f;
      ctx.beginPath(); ctx.moveTo(s * 0.18, -s * 0.1); ctx.quadraticCurveTo(s * 0.0, -s * 0.15, -s * 0.16, -s * 0.09); ctx.lineTo(-s * 0.46, -s * 0.11);
      ctx.lineTo(-s * 0.46, -s * 0.07); ctx.quadraticCurveTo(-s * 0.3, -s * 0.02, -s * 0.12, s * 0.07); ctx.quadraticCurveTo(s * 0.06, s * 0.08, s * 0.18, -s * 0.01); ctx.closePath(); body(ctx, s);
      ctx.beginPath(); ctx.moveTo(s * 0.12, -s * 0.11); ctx.quadraticCurveTo(s * 0.18, -s * 0.24, s * 0.26, -s * 0.27); ctx.quadraticCurveTo(s * 0.4, -s * 0.28, s * 0.49, -s * 0.22);
      ctx.lineTo(s * 0.48, -s * 0.19); ctx.lineTo(s * 0.32, -s * 0.18); ctx.quadraticCurveTo(s * 0.27, -s * 0.1, s * 0.2, -s * 0.01); ctx.closePath(); body(ctx, s);
      ctx.lineWidth = Math.max(0.8, s * 0.014); ctx.beginPath(); ctx.moveTo(s * 0.48, -s * 0.205); ctx.lineTo(s * 0.33, -s * 0.2); ctx.stroke();
      teeth(ctx, s, 0.35, 0.47, -0.207, 5, 1, 0.017);
      ctx.strokeStyle = 'rgba(30,40,60,0.5)'; ctx.lineWidth = Math.max(0.8, s * 0.012);
      for (const [x, y] of [[0.14, -0.13], [0.08, -0.14], [0.02, -0.14], [-0.04, -0.13], [-0.1, -0.11]]) { ctx.beginPath(); ctx.moveTo(x * s, y * s); ctx.lineTo((x - 0.03) * s, (y - 0.03) * s); ctx.stroke(); }
      ctx.fillStyle = f; hindLeg(ctx, s, -0.06, 0.02, 1, 0.06);
      ctx.fillStyle = '#f5f1e6';
      ctx.beginPath(); ctx.moveTo(-s * 0.05, s * 0.34); ctx.quadraticCurveTo(-s * 0.04, s * 0.25, s * 0.03, s * 0.27); ctx.quadraticCurveTo(-s * 0.02, s * 0.29, -s * 0.02, s * 0.35); ctx.closePath(); thin(ctx, s);
      // the arm: a small wing of feathers hanging back from it
      ctx.fillStyle = 'rgba(30,40,60,0.28)';
      ctx.beginPath(); ctx.moveTo(s * 0.12, -s * 0.05); ctx.lineTo(s * 0.24, s * 0.05); ctx.lineTo(s * 0.16, s * 0.11); ctx.lineTo(s * 0.1, s * 0.08); ctx.lineTo(s * 0.06, s * 0.1); ctx.lineTo(s * 0.04, s * 0.02); ctx.closePath(); thin(ctx, s);
      ctx.strokeStyle = OUT; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(1.2, s * 0.022);
      ctx.beginPath(); ctx.moveTo(s * 0.12, -s * 0.05); ctx.lineTo(s * 0.24, s * 0.05); ctx.lineTo(s * 0.28, s * 0.04); ctx.stroke(); ctx.lineCap = 'butt';
      eye(ctx, s, 0.31, -0.235);
    },
    // Spinosaurus: a tall sail on long spines along its back, a long low snout like a crocodile's, short legs, strong
    // arms with a big thumb claw, a tail that is deep like a fin (did it swim? scientists argue)
    spinosaur(ctx, s) {
      const f = ctx.fillStyle;
      hindLeg(ctx, s, -0.08, 0.06, 0.85, 0.06);
      ctx.fillStyle = '#d9825a';
      ctx.beginPath(); ctx.moveTo(s * 0.16, -s * 0.08); ctx.quadraticCurveTo(s * 0.1, -s * 0.42, -s * 0.06, -s * 0.44); ctx.quadraticCurveTo(-s * 0.24, -s * 0.42, -s * 0.3, -s * 0.04); ctx.closePath(); thin(ctx, s);
      ctx.strokeStyle = 'rgba(90,40,20,0.6)'; ctx.lineWidth = Math.max(0.8, s * 0.012);
      for (const [x, h] of [[0.1, 0.19], [0.03, 0.28], [-0.04, 0.33], [-0.11, 0.32], [-0.18, 0.26], [-0.24, 0.15]]) { ctx.beginPath(); ctx.moveTo(x * s, -s * 0.07); ctx.lineTo(x * s, (-0.07 - h) * s); ctx.stroke(); }
      ctx.fillStyle = f;
      ctx.beginPath(); ctx.moveTo(s * 0.2, -s * 0.08); ctx.quadraticCurveTo(s * 0.0, -s * 0.1, -s * 0.2, -s * 0.06); ctx.quadraticCurveTo(-s * 0.36, -s * 0.04, -s * 0.5, -s * 0.12);
      ctx.lineTo(-s * 0.48, s * 0.04); ctx.quadraticCurveTo(-s * 0.32, s * 0.06, -s * 0.16, s * 0.1); ctx.quadraticCurveTo(s * 0.06, s * 0.12, s * 0.2, s * 0.02); ctx.closePath(); body(ctx, s);
      ctx.beginPath(); ctx.moveTo(s * 0.14, -s * 0.08); ctx.quadraticCurveTo(s * 0.22, -s * 0.2, s * 0.3, -s * 0.2); ctx.lineTo(s * 0.5, -s * 0.13); ctx.lineTo(s * 0.5, -s * 0.1);
      ctx.lineTo(s * 0.32, -s * 0.1); ctx.quadraticCurveTo(s * 0.26, -s * 0.04, s * 0.22, s * 0.02); ctx.closePath(); body(ctx, s);
      ctx.lineWidth = Math.max(0.8, s * 0.014); ctx.beginPath(); ctx.moveTo(s * 0.5, -s * 0.115); ctx.lineTo(s * 0.32, -s * 0.13); ctx.stroke();
      teeth(ctx, s, 0.35, 0.49, -0.123, 6, 1, 0.016);
      ctx.fillStyle = f; hindLeg(ctx, s, -0.12, 0.06, 0.85, 0.07);
      ctx.strokeStyle = OUT; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(1.6, s * 0.034);
      ctx.beginPath(); ctx.moveTo(s * 0.16, -s * 0.0); ctx.lineTo(s * 0.24, s * 0.08); ctx.lineTo(s * 0.3, s * 0.07); ctx.stroke(); ctx.lineCap = 'butt';
      spikes(ctx, s, [[0.28, 0.08, 0.05, 0.02]], 0.012);
      eye(ctx, s, 0.31, -0.165);
    },
    // the Great Tyrannosaurus (the Master): a huge deep head with banana teeth, a thick neck, a short deep body on two
    // pillar legs, tiny arms with two fingers, dark stripes on its back (drawn × 1.25 as a boss: it keeps inside ± 0.4)
    tyrannosaur(ctx, s) {
      const f = ctx.fillStyle;
      hindLeg(ctx, s, -0.04, -0.02, 1, 0.1);
      ctx.beginPath(); ctx.moveTo(s * 0.14, -s * 0.18); ctx.quadraticCurveTo(-s * 0.04, -s * 0.22, -s * 0.18, -s * 0.13); ctx.quadraticCurveTo(-s * 0.3, -s * 0.08, -s * 0.4, -s * 0.06);
      ctx.quadraticCurveTo(-s * 0.3, s * 0.0, -s * 0.16, s * 0.06); ctx.quadraticCurveTo(s * 0.04, s * 0.1, s * 0.16, -s * 0.04); ctx.closePath(); body(ctx, s);
      ctx.fillStyle = 'rgba(30,40,60,0.25)';
      for (const x of [0.04, -0.06, -0.16, -0.25]) { ctx.beginPath(); ctx.moveTo((x + 0.03) * s, (-0.2 + Math.abs(x) * 0.25) * s); ctx.lineTo((x - 0.02) * s, (-0.2 + Math.abs(x) * 0.25) * s); ctx.lineTo((x - 0.03) * s, (-0.08 + Math.abs(x) * 0.15) * s); ctx.closePath(); ctx.fill(); }
      ctx.fillStyle = f;
      ctx.beginPath(); ctx.moveTo(s * 0.06, -s * 0.18); ctx.quadraticCurveTo(s * 0.1, -s * 0.33, s * 0.18, -s * 0.37); ctx.lineTo(s * 0.34, -s * 0.37); ctx.quadraticCurveTo(s * 0.4, -s * 0.36, s * 0.41, -s * 0.3);
      ctx.lineTo(s * 0.41, -s * 0.22); ctx.lineTo(s * 0.36, -s * 0.2); ctx.lineTo(s * 0.37, -s * 0.15); ctx.quadraticCurveTo(s * 0.3, -s * 0.11, s * 0.22, -s * 0.12); ctx.quadraticCurveTo(s * 0.18, -s * 0.05, s * 0.16, -s * 0.02); ctx.closePath(); body(ctx, s);
      ctx.lineWidth = Math.max(1, s * 0.016); ctx.beginPath(); ctx.moveTo(s * 0.41, -s * 0.225); ctx.lineTo(s * 0.22, -s * 0.2); ctx.stroke();
      teeth(ctx, s, 0.25, 0.4, -0.215, 5, 1, 0.03);
      teeth(ctx, s, 0.27, 0.36, -0.198, 3, -1, 0.022);
      ctx.fillStyle = f; ctx.beginPath(); ctx.moveTo(s * 0.22, -s * 0.36); ctx.quadraticCurveTo(s * 0.27, -s * 0.4, s * 0.31, -s * 0.365); ctx.closePath(); body(ctx, s);
      hindLeg(ctx, s, -0.08, -0.02, 1, 0.115);
      ctx.strokeStyle = OUT; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(1.4, s * 0.026);
      ctx.beginPath(); ctx.moveTo(s * 0.12, -s * 0.06); ctx.lineTo(s * 0.17, -s * 0.02); ctx.lineTo(s * 0.21, -s * 0.03); ctx.moveTo(s * 0.17, -s * 0.02); ctx.lineTo(s * 0.2, s * 0.0); ctx.stroke(); ctx.lineCap = 'butt';
      ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(s * 0.27, -s * 0.31, s * 0.028, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffb020'; ctx.beginPath(); ctx.arc(s * 0.275, -s * 0.315, s * 0.011, 0, Math.PI * 2); ctx.fill();
    },
    // a horned dinosaur (Leptoceratops, Triceratops): a heavy body on four legs, a bony frill behind the head with knobs
    // on its edge, two long horns over the eyes and a short one on the nose, a parrot's beak
    ceratopsian(ctx, s) {
      const f = ctx.fillStyle;
      pillar(ctx, s, 0.08, 0.04, 0.36, 0.07); pillar(ctx, s, -0.2, 0.02, 0.36, 0.08);
      ctx.beginPath(); ctx.moveTo(s * 0.16, s * 0.06); ctx.quadraticCurveTo(s * 0.12, -s * 0.16, -s * 0.1, -s * 0.17); ctx.quadraticCurveTo(-s * 0.3, -s * 0.16, -s * 0.36, -s * 0.02);
      ctx.quadraticCurveTo(-s * 0.44, s * 0.02, -s * 0.5, s * 0.07); ctx.quadraticCurveTo(-s * 0.36, s * 0.09, -s * 0.28, s * 0.12); ctx.quadraticCurveTo(-s * 0.05, s * 0.18, s * 0.16, s * 0.1); ctx.closePath(); body(ctx, s);
      ctx.beginPath(); ctx.ellipse(s * 0.15, -s * 0.12, s * 0.12, s * 0.2, -0.45, 0, Math.PI * 2); body(ctx, s);
      ctx.fillStyle = '#f5f1e6';
      for (let k = 0; k < 6; k++) { const a = -0.45 - 1.9 + k * 0.5, x = 0.15 + Math.cos(a) * 0.11 * Math.cos(-0.45) - Math.sin(a) * 0.19 * Math.sin(-0.45), y = -0.12 + Math.cos(a) * 0.11 * Math.sin(-0.45) + Math.sin(a) * 0.19 * Math.cos(-0.45); ctx.beginPath(); ctx.arc(x * s, y * s, s * 0.018, 0, Math.PI * 2); thin(ctx, s); }
      ctx.fillStyle = 'rgba(30,40,60,0.2)'; ctx.beginPath(); ctx.ellipse(s * 0.15, -s * 0.12, s * 0.07, s * 0.13, -0.45, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = f;
      ctx.beginPath(); ctx.moveTo(s * 0.18, -s * 0.1); ctx.lineTo(s * 0.32, -s * 0.12); ctx.quadraticCurveTo(s * 0.42, -s * 0.08, s * 0.45, -s * 0.02); ctx.lineTo(s * 0.48, s * 0.04);
      ctx.lineTo(s * 0.42, s * 0.08); ctx.lineTo(s * 0.26, s * 0.09); ctx.quadraticCurveTo(s * 0.18, s * 0.06, s * 0.16, -s * 0.02); ctx.closePath(); body(ctx, s);
      ctx.fillStyle = '#e0b040'; ctx.beginPath(); ctx.moveTo(s * 0.44, -s * 0.02); ctx.lineTo(s * 0.49, s * 0.04); ctx.lineTo(s * 0.43, s * 0.08); ctx.closePath(); thin(ctx, s);
      spikes(ctx, s, [[0.3, -0.11, 0.15, -0.15], [0.42, -0.06, 0.03, -0.07]], 0.022);
      ctx.fillStyle = f;
      pillar(ctx, s, 0.12, 0.06, 0.38, 0.075); pillar(ctx, s, -0.15, 0.06, 0.38, 0.09);
      eye(ctx, s, 0.3, -0.06);
    },
    // a duck-billed dinosaur (Edmontosaurus, Maiasaura): big back legs and thin front ones, a long deep tail, a long
    // head with a wide flat beak like a duck's (and rows of grinding teeth behind it)
    hadrosaur(ctx, s) {
      const f = ctx.fillStyle;
      pillar(ctx, s, 0.16, 0.02, 0.38, 0.04); hindLeg(ctx, s, -0.12, 0.02, 1.0, 0.08);
      ctx.beginPath(); ctx.moveTo(s * 0.22, -s * 0.04); ctx.quadraticCurveTo(s * 0.04, -s * 0.22, -s * 0.18, -s * 0.17); ctx.quadraticCurveTo(-s * 0.36, -s * 0.13, -s * 0.5, -s * 0.15);
      ctx.quadraticCurveTo(-s * 0.4, -s * 0.06, -s * 0.28, -s * 0.0); ctx.quadraticCurveTo(-s * 0.08, s * 0.13, s * 0.18, s * 0.06); ctx.closePath(); body(ctx, s);
      ctx.beginPath(); ctx.moveTo(s * 0.14, -s * 0.12); ctx.quadraticCurveTo(s * 0.22, -s * 0.24, s * 0.32, -s * 0.27); ctx.lineTo(s * 0.4, -s * 0.25); ctx.lineTo(s * 0.4, -s * 0.16);
      ctx.lineTo(s * 0.3, -s * 0.15); ctx.quadraticCurveTo(s * 0.24, -s * 0.06, s * 0.22, s * 0.0); ctx.closePath(); body(ctx, s);
      ctx.fillStyle = '#e0b040'; ctx.beginPath(); ctx.moveTo(s * 0.39, -s * 0.255); ctx.quadraticCurveTo(s * 0.47, -s * 0.26, s * 0.5, -s * 0.21); ctx.lineTo(s * 0.5, -s * 0.16); ctx.lineTo(s * 0.39, -s * 0.15); ctx.closePath(); thin(ctx, s);
      ctx.fillStyle = f;
      pillar(ctx, s, 0.2, 0.03, 0.39, 0.045); hindLeg(ctx, s, -0.16, 0.02, 1.0, 0.09);
      eye(ctx, s, 0.32, -0.22);
    },
    // Deinosuchus, a giant crocodile: low on sprawling legs, rows of bony plates on its back, a tall tail, a broad heavy
    // snout with a bulb at its nose, eyes on top of the head
    crocodile(ctx, s) {
      limbs(ctx, s, [[0.12, 1], [-0.18, -1]], 0.08, 0.26, 0.06);
      ctx.beginPath(); ctx.moveTo(-s * 0.16, -s * 0.09); ctx.quadraticCurveTo(-s * 0.34, -s * 0.09, -s * 0.5, -s * 0.03); ctx.quadraticCurveTo(-s * 0.34, s * 0.08, -s * 0.16, s * 0.11); ctx.closePath(); body(ctx, s);
      ctx.beginPath(); ctx.ellipse(-s * 0.03, s * 0.02, s * 0.22, s * 0.12, 0, 0, Math.PI * 2); body(ctx, s);
      ctx.beginPath(); ctx.moveTo(s * 0.12, -s * 0.08); ctx.lineTo(s * 0.25, -s * 0.1); ctx.quadraticCurveTo(s * 0.29, -s * 0.16, s * 0.33, -s * 0.09); ctx.lineTo(s * 0.43, -s * 0.07);
      ctx.quadraticCurveTo(s * 0.5, -s * 0.08, s * 0.5, -s * 0.02); ctx.quadraticCurveTo(s * 0.5, s * 0.03, s * 0.45, s * 0.03); ctx.lineTo(s * 0.44, s * 0.08); ctx.lineTo(s * 0.12, s * 0.1); ctx.closePath(); body(ctx, s);
      ctx.lineWidth = Math.max(0.8, s * 0.014); ctx.beginPath(); ctx.moveTo(s * 0.45, s * 0.02); ctx.lineTo(s * 0.18, s * 0.035); ctx.stroke();
      teeth(ctx, s, 0.2, 0.44, 0.025, 7, 1, 0.025); teeth(ctx, s, 0.22, 0.42, 0.04, 6, -1, 0.022);
      ctx.fillStyle = 'rgba(30,40,60,0.35)';
      for (let k = 0; k < 9; k++) { const x = 0.1 - k * 0.065, y = -0.095 + (k > 4 ? (k - 4) * 0.012 : 0); ctx.beginPath(); ctx.moveTo((x - 0.022) * s, y * s); ctx.lineTo(x * s, (y - 0.045) * s); ctx.lineTo((x + 0.022) * s, y * s); ctx.closePath(); ctx.fill(); }
      limbs(ctx, s, [[0.16, 1], [-0.14, -1]], 0.1, 0.3, 0.065);
      eye(ctx, s, 0.29, -0.12);
    },
    // Quetzalcoatlus standing on the ground: on all fours, its folded wings are its long front legs, a neck as long as a
    // giraffe's, a huge long beak and a small crest
    azhdarchid(ctx, s) {
      const f = ctx.fillStyle;
      ctx.strokeStyle = OUT; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(1.6, s * 0.03);
      ctx.beginPath(); ctx.moveTo(-s * 0.2, s * 0.02); ctx.lineTo(-s * 0.26, s * 0.2); ctx.lineTo(-s * 0.22, s * 0.42); ctx.lineTo(-s * 0.16, s * 0.42); ctx.stroke();
      ctx.lineCap = 'butt';
      ctx.fillStyle = 'rgba(30,40,60,0.22)';
      ctx.beginPath(); ctx.moveTo(-s * 0.12, -s * 0.06); ctx.lineTo(s * 0.0, s * 0.14); ctx.lineTo(s * 0.04, s * 0.42); ctx.lineTo(-s * 0.01, s * 0.42); ctx.lineTo(-s * 0.06, s * 0.17); ctx.lineTo(-s * 0.26, s * 0.02); ctx.closePath(); thin(ctx, s);
      ctx.fillStyle = f;
      ctx.beginPath(); ctx.ellipse(-s * 0.18, -s * 0.02, s * 0.13, s * 0.08, -0.2, 0, Math.PI * 2); body(ctx, s);
      ctx.beginPath(); ctx.moveTo(-s * 0.1, -s * 0.08); ctx.quadraticCurveTo(-s * 0.02, -s * 0.28, s * 0.04, -s * 0.38); ctx.lineTo(s * 0.12, -s * 0.36); ctx.quadraticCurveTo(s * 0.04, -s * 0.24, -s * 0.03, -s * 0.03); ctx.closePath(); body(ctx, s);
      ctx.beginPath(); ctx.moveTo(s * 0.02, -s * 0.37); ctx.lineTo(-s * 0.08, -s * 0.47); ctx.lineTo(s * 0.06, -s * 0.43); ctx.lineTo(s * 0.12, -s * 0.44); ctx.lineTo(s * 0.48, -s * 0.13); ctx.lineTo(s * 0.12, -s * 0.34); ctx.closePath(); body(ctx, s);
      ctx.lineWidth = Math.max(0.8, s * 0.012); ctx.beginPath(); ctx.moveTo(s * 0.47, -s * 0.14); ctx.lineTo(s * 0.13, -s * 0.385); ctx.stroke();
      ctx.fillStyle = f;
      ctx.beginPath(); ctx.moveTo(-s * 0.08, -s * 0.06); ctx.lineTo(s * 0.06, s * 0.14); ctx.lineTo(s * 0.12, s * 0.42); ctx.lineTo(s * 0.07, s * 0.42); ctx.lineTo(s * 0.0, s * 0.18); ctx.lineTo(-s * 0.2, s * 0.03); ctx.closePath(); thin(ctx, s);
      ctx.strokeStyle = OUT; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(1.6, s * 0.03);
      ctx.beginPath(); ctx.moveTo(-s * 0.14, s * 0.03); ctx.lineTo(-s * 0.18, s * 0.22); ctx.lineTo(-s * 0.12, s * 0.42); ctx.lineTo(-s * 0.06, s * 0.42); ctx.stroke(); ctx.lineCap = 'butt';
      eye(ctx, s, 0.09, -0.39);
    },
    // Hesperornis swimming: a long low body in the water, a long neck, a thin beak with teeth, wings too small to fly,
    // big feet with lobes behind it under the water
    divingBird(ctx, s) {
      ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1.4, s * 0.026); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-s * 0.26, s * 0.12); ctx.lineTo(-s * 0.38, s * 0.24); ctx.stroke(); ctx.lineCap = 'butt';
      for (const a of [-0.5, 0, 0.5]) { ctx.beginPath(); ctx.ellipse(-s * 0.42 + Math.cos(2.4 + a) * s * 0.04, s * 0.27 + Math.sin(2.4 + a) * s * 0.04, s * 0.05, s * 0.02, 2.4 + a, 0, Math.PI * 2); body(ctx, s); }
      ctx.beginPath(); ctx.moveTo(s * 0.18, s * 0.02); ctx.quadraticCurveTo(s * 0.1, -s * 0.06, -s * 0.12, -s * 0.04); ctx.quadraticCurveTo(-s * 0.34, -s * 0.0, -s * 0.44, s * 0.04);
      ctx.quadraticCurveTo(-s * 0.3, s * 0.16, -s * 0.04, s * 0.16); ctx.quadraticCurveTo(s * 0.16, s * 0.14, s * 0.18, s * 0.02); ctx.closePath(); body(ctx, s);
      ctx.beginPath(); ctx.moveTo(s * 0.1, -s * 0.02); ctx.quadraticCurveTo(s * 0.2, -s * 0.12, s * 0.2, -s * 0.22); ctx.lineTo(s * 0.28, -s * 0.24); ctx.quadraticCurveTo(s * 0.26, -s * 0.1, s * 0.18, s * 0.04); ctx.closePath(); body(ctx, s);
      ctx.beginPath(); ctx.arc(s * 0.24, -s * 0.25, s * 0.055, 0, Math.PI * 2); body(ctx, s);
      ctx.beginPath(); ctx.moveTo(s * 0.28, -s * 0.28); ctx.lineTo(s * 0.5, -s * 0.21); ctx.lineTo(s * 0.28, -s * 0.22); ctx.closePath(); body(ctx, s);
      teeth(ctx, s, 0.31, 0.45, -0.241, 4, 1, 0.014);
      ctx.fillStyle = 'rgba(30,40,60,0.25)'; ctx.beginPath(); ctx.ellipse(-s * 0.08, s * 0.03, s * 0.06, s * 0.025, 0.15, 0, Math.PI * 2); ctx.fill();
      sea(ctx, s, -0.48, 0.48, 0.08, 0.34);
      eye(ctx, s, 0.25, -0.26);
    },
    // Mesodma, a small mammal of the dinosaur age like a mouse: a round furry body, a long thin tail, round ears,
    // whiskers and big gnawing front teeth
    multituberculate(ctx, s) {
      ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1.2, s * 0.02); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-s * 0.22, s * 0.1); ctx.quadraticCurveTo(-s * 0.4, s * 0.2, -s * 0.48, s * 0.04); ctx.stroke();
      ctx.lineWidth = Math.max(1.6, s * 0.035);
      for (const [x, y] of [[-0.16, 0.18], [0.1, 0.18]]) { ctx.beginPath(); ctx.moveTo(x * s, (y - 0.06) * s); ctx.lineTo((x + 0.03) * s, (y + 0.06) * s); ctx.stroke(); }
      ctx.lineCap = 'butt';
      ctx.beginPath(); ctx.ellipse(-s * 0.04, s * 0.03, s * 0.24, s * 0.16, 0, 0, Math.PI * 2); body(ctx, s);
      ctx.beginPath(); ctx.ellipse(s * 0.22, -s * 0.0, s * 0.13, s * 0.1, 0.2, 0, Math.PI * 2); body(ctx, s);
      ctx.beginPath(); ctx.arc(s * 0.16, -s * 0.11, s * 0.06, 0, Math.PI * 2); body(ctx, s);
      ctx.fillStyle = '#f0b8c0'; ctx.beginPath(); ctx.arc(s * 0.16, -s * 0.11, s * 0.032, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f5f1e6'; ctx.fillRect(s * 0.31, s * 0.06, s * 0.025, s * 0.045);
      ctx.fillStyle = '#e07888'; ctx.beginPath(); ctx.arc(s * 0.345, s * 0.03, s * 0.02, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(30,40,60,0.6)'; ctx.lineWidth = Math.max(0.8, s * 0.01);
      for (const d of [-1, 0, 1]) { ctx.beginPath(); ctx.moveTo(s * 0.32, s * 0.04); ctx.lineTo(s * 0.46, (0.04 + d * 0.05) * s); ctx.stroke(); }
      ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1.6, s * 0.035); ctx.lineCap = 'round';
      for (const [x, y] of [[-0.12, 0.2], [0.14, 0.18]]) { ctx.beginPath(); ctx.moveTo(x * s, (y - 0.06) * s); ctx.lineTo((x + 0.03) * s, (y + 0.06) * s); ctx.stroke(); }
      ctx.lineCap = 'butt';
      eye(ctx, s, 0.25, -0.03);
    },
    // Repenomamus, a mammal as big as a badger that ate baby dinosaurs: a long low heavy body, short strong legs with
    // claws, a short tail, a broad head with a pale stripe and small ears
    mammal(ctx, s) {
      const f = ctx.fillStyle;
      ctx.strokeStyle = OUT; ctx.lineCap = 'round';
      const leg = (x) => { ctx.lineWidth = Math.max(2.4, s * 0.07); ctx.strokeStyle = OUT; ctx.beginPath(); ctx.moveTo(x * s, s * 0.08); ctx.lineTo((x + 0.02) * s, s * 0.27); ctx.stroke();
        ctx.lineWidth = Math.max(1, s * 0.07 - Math.max(2, s * 0.045)); ctx.strokeStyle = f; ctx.beginPath(); ctx.moveTo(x * s, s * 0.08); ctx.lineTo((x + 0.02) * s, s * 0.27); ctx.stroke();
        ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(0.8, s * 0.014); for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo((x + k * 0.015) * s, s * 0.29); ctx.lineTo((x + 0.04 + k * 0.015) * s, s * 0.31); ctx.stroke(); } };
      leg(0.14); leg(-0.22);
      ctx.lineCap = 'butt';
      ctx.beginPath(); ctx.moveTo(-s * 0.3, -s * 0.04); ctx.lineTo(-s * 0.46, s * 0.02); ctx.lineTo(-s * 0.3, s * 0.04); ctx.closePath(); body(ctx, s);
      ctx.beginPath(); ctx.ellipse(-s * 0.04, s * 0.0, s * 0.3, s * 0.14, 0, 0, Math.PI * 2); body(ctx, s);
      ctx.fillStyle = 'rgba(30,40,60,0.25)'; ctx.beginPath(); ctx.ellipse(-s * 0.04, -s * 0.06, s * 0.26, s * 0.07, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = f;
      ctx.beginPath(); ctx.moveTo(s * 0.18, -s * 0.1); ctx.quadraticCurveTo(s * 0.32, -s * 0.12, s * 0.48, s * 0.02); ctx.lineTo(s * 0.44, s * 0.06); ctx.quadraticCurveTo(s * 0.3, s * 0.1, s * 0.18, s * 0.08); ctx.closePath(); body(ctx, s);
      ctx.beginPath(); ctx.arc(s * 0.22, -s * 0.11, s * 0.04, 0, Math.PI * 2); body(ctx, s);
      ctx.fillStyle = '#f5f1e6'; ctx.beginPath(); ctx.moveTo(s * 0.2, -s * 0.07); ctx.quadraticCurveTo(s * 0.34, -s * 0.09, s * 0.46, s * 0.01); ctx.quadraticCurveTo(s * 0.34, -s * 0.05, s * 0.2, -s * 0.03); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(s * 0.48, s * 0.03, s * 0.018, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = f; leg(0.2); leg(-0.16);
      eye(ctx, s, 0.33, -0.03);
    }
  };
  Object.assign(SHAPES, CH5_ANIMALS);
  // the lines of the Sea Dwellers, the Arthropods and the Microworld
  const CH5_LINES = {
    // a sturgeon (and Leptolepis' line): a long fish with rows of white bony plates along its back and side, a pointed
    // snout with four whiskers (barbels) under it to feel for food in the mud, a shark-like tail with a longer top lobe
    sturgeon(ctx, s) {
      const f = ctx.fillStyle;
      ctx.beginPath(); ctx.moveTo(-s * 0.3, -s * 0.03); ctx.lineTo(-s * 0.5, -s * 0.2); ctx.quadraticCurveTo(-s * 0.44, -s * 0.04, -s * 0.44, s * 0.03); ctx.lineTo(-s * 0.46, s * 0.1); ctx.lineTo(-s * 0.3, s * 0.04); ctx.closePath(); body(ctx, s);
      paddle(ctx, s, 0.14, 0.08, 0.16, 0.035, 0.9); paddle(ctx, s, -0.18, 0.06, 0.1, 0.03, 0.7);
      ctx.beginPath(); ctx.moveTo(-s * 0.2, -s * 0.07); ctx.lineTo(-s * 0.26, -s * 0.15); ctx.lineTo(-s * 0.28, -s * 0.05); ctx.closePath(); body(ctx, s);
      ctx.beginPath(); ctx.moveTo(s * 0.5, s * 0.01); ctx.quadraticCurveTo(s * 0.36, -s * 0.1, s * 0.16, -s * 0.11); ctx.quadraticCurveTo(-s * 0.12, -s * 0.1, -s * 0.34, -s * 0.03);
      ctx.lineTo(-s * 0.34, s * 0.03); ctx.quadraticCurveTo(-s * 0.1, s * 0.1, s * 0.16, s * 0.1); ctx.quadraticCurveTo(s * 0.32, s * 0.09, s * 0.5, s * 0.01); ctx.closePath(); body(ctx, s);
      ctx.fillStyle = '#f5f1e6';
      const plate = (x, y, r) => { ctx.beginPath(); ctx.moveTo((x - r) * s, y * s); ctx.lineTo(x * s, (y - r * 0.8) * s); ctx.lineTo((x + r) * s, y * s); ctx.lineTo(x * s, (y + r * 0.8) * s); ctx.closePath(); thin(ctx, s); };
      for (let k = 0; k < 7; k++) plate(0.22 - k * 0.075, -0.1 + Math.abs(k - 2.5) * 0.004 + (k > 3 ? (k - 3) * 0.012 : 0), 0.024);
      for (let k = 0; k < 8; k++) plate(0.2 - k * 0.07, 0.0 + (k > 4 ? (k - 4) * 0.004 : 0), 0.02);
      ctx.fillStyle = f;
      ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(0.8, s * 0.012);
      for (const x of [0.36, 0.39, 0.42, 0.45]) { ctx.beginPath(); ctx.moveTo(x * s, s * 0.04); ctx.lineTo((x - 0.01) * s, s * 0.11); ctx.stroke(); }
      eye(ctx, s, 0.33, -0.04);
    },
    // a sea turtle from above (Santanachelys, Archelon): a wide shell with plates and ridges, long front flippers like
    // wings, small back flippers, a head that cannot pull in
    seaTurtle(ctx, s) {
      for (const d of [-1, 1]) { paddle(ctx, s, 0.1, d * 0.14, 0.36, 0.06, d * 2.05); paddle(ctx, s, -0.2, d * 0.12, 0.14, 0.045, d * 2.4); }
      ctx.beginPath(); ctx.moveTo(-s * 0.26, -s * 0.02); ctx.lineTo(-s * 0.36, 0); ctx.lineTo(-s * 0.26, s * 0.02); ctx.closePath(); body(ctx, s);
      ctx.beginPath(); ctx.ellipse(s * 0.31, 0, s * 0.08, s * 0.06, 0, 0, Math.PI * 2); body(ctx, s);
      ctx.beginPath(); ctx.moveTo(s * 0.24, 0); ctx.quadraticCurveTo(s * 0.22, -s * 0.22, -s * 0.06, -s * 0.22); ctx.quadraticCurveTo(-s * 0.3, -s * 0.2, -s * 0.3, 0);
      ctx.quadraticCurveTo(-s * 0.3, s * 0.2, -s * 0.06, s * 0.22); ctx.quadraticCurveTo(s * 0.22, s * 0.22, s * 0.24, 0); ctx.closePath(); body(ctx, s);
      ctx.strokeStyle = 'rgba(30,40,60,0.5)'; ctx.lineWidth = Math.max(1, s * 0.016);
      for (const y of [-0.08, 0, 0.08]) { ctx.beginPath(); ctx.moveTo(s * 0.2, y * s * 0.9); ctx.quadraticCurveTo(-s * 0.04, y * s * 1.1, -s * 0.27, y * s * 0.8); ctx.stroke(); }
      for (const x of [0.1, -0.04, -0.17]) { ctx.beginPath(); ctx.moveTo(x * s, -s * 0.19); ctx.lineTo(x * s, s * 0.19); ctx.stroke(); }
      eye(ctx, s, 0.35, -0.03); eye(ctx, s, 0.35, 0.03);
    },
    // a plesiosaur from the side (Plesiosaurus, Elasmosaurus): a small round body with four long flippers, a short tail,
    // and a very long neck to a small head with sharp teeth
    plesiosaur(ctx, s) {
      const f = ctx.fillStyle;
      ctx.fillStyle = 'rgba(30,40,60,0.2)';
      paddle(ctx, s, 0.02, 0.06, 0.24, 0.045, 2.5); paddle(ctx, s, -0.24, 0.06, 0.2, 0.04, 2.5);
      ctx.fillStyle = f;
      ctx.beginPath(); ctx.moveTo(-s * 0.3, s * 0.02); ctx.lineTo(-s * 0.48, s * 0.07); ctx.lineTo(-s * 0.3, s * 0.08); ctx.closePath(); body(ctx, s);
      ctx.beginPath(); ctx.ellipse(-s * 0.12, s * 0.05, s * 0.22, s * 0.1, 0, 0, Math.PI * 2); body(ctx, s);
      ctx.beginPath(); ctx.moveTo(s * 0.04, -s * 0.02); ctx.quadraticCurveTo(s * 0.24, -s * 0.08, s * 0.3, -s * 0.3); ctx.lineTo(s * 0.36, -s * 0.29); ctx.quadraticCurveTo(s * 0.3, -s * 0.02, s * 0.08, s * 0.07); ctx.closePath(); body(ctx, s);
      ctx.beginPath(); ctx.moveTo(s * 0.29, -s * 0.3); ctx.quadraticCurveTo(s * 0.33, -s * 0.37, s * 0.4, -s * 0.36); ctx.lineTo(s * 0.5, -s * 0.31); ctx.lineTo(s * 0.37, -s * 0.27); ctx.closePath(); body(ctx, s);
      teeth(ctx, s, 0.38, 0.48, -0.31, 3, 1, 0.018);
      paddle(ctx, s, 0.04, 0.1, 0.26, 0.05, 2.3); paddle(ctx, s, -0.22, 0.1, 0.22, 0.045, 2.3);
      eye(ctx, s, 0.37, -0.33);
    },
    // a mosasaur from the side (Tylosaurus, Mosasaurus): a sea lizard — a long body dark on top (melanin: Lund), a big
    // head with a lizard's jaws full of teeth, four flippers, and a tail fin like a shark's turned down
    mosasaur(ctx, s) {
      const f = ctx.fillStyle;
      ctx.fillStyle = 'rgba(30,40,60,0.2)'; paddle(ctx, s, 0.12, 0.07, 0.22, 0.05, 2.3); paddle(ctx, s, -0.16, 0.07, 0.18, 0.045, 2.4);
      ctx.fillStyle = f;
      ctx.beginPath(); ctx.moveTo(-s * 0.36, -s * 0.02); ctx.lineTo(-s * 0.47, -s * 0.15); ctx.quadraticCurveTo(-s * 0.45, -s * 0.04, -s * 0.43, s * 0.0); ctx.lineTo(-s * 0.5, s * 0.25); ctx.quadraticCurveTo(-s * 0.38, s * 0.1, -s * 0.34, s * 0.05); ctx.closePath(); body(ctx, s);
      ctx.beginPath(); ctx.moveTo(s * 0.5, s * 0.02); ctx.quadraticCurveTo(s * 0.46, -s * 0.1, s * 0.3, -s * 0.13); ctx.quadraticCurveTo(s * 0.2, -s * 0.12, s * 0.14, -s * 0.13); ctx.quadraticCurveTo(-s * 0.06, -s * 0.16, -s * 0.24, -s * 0.08); ctx.quadraticCurveTo(-s * 0.34, -s * 0.04, -s * 0.42, s * 0.0);
      ctx.quadraticCurveTo(-s * 0.3, s * 0.08, -s * 0.12, s * 0.13); ctx.quadraticCurveTo(s * 0.1, s * 0.15, s * 0.22, s * 0.1); ctx.quadraticCurveTo(s * 0.34, s * 0.08, s * 0.48, s * 0.05); ctx.closePath(); body(ctx, s);
      ctx.fillStyle = 'rgba(30,40,60,0.32)'; ctx.beginPath(); ctx.moveTo(s * 0.47, -s * 0.03); ctx.quadraticCurveTo(s * 0.44, -s * 0.095, s * 0.3, -s * 0.115); ctx.quadraticCurveTo(s * 0.2, -s * 0.105, s * 0.14, -s * 0.115); ctx.quadraticCurveTo(-s * 0.06, -s * 0.145, -s * 0.24, -s * 0.07);
      ctx.quadraticCurveTo(-s * 0.34, -s * 0.03, -s * 0.41, s * 0.0); ctx.quadraticCurveTo(-s * 0.1, -s * 0.03, s * 0.2, -s * 0.04); ctx.closePath(); ctx.fill();
      ctx.lineWidth = Math.max(0.8, s * 0.016); ctx.strokeStyle = OUT; ctx.beginPath(); ctx.moveTo(s * 0.49, s * 0.03); ctx.quadraticCurveTo(s * 0.36, s * 0.02, s * 0.22, s * 0.0); ctx.stroke();
      teeth(ctx, s, 0.27, 0.47, 0.03, 6, 1, 0.025);
      ctx.fillStyle = f; paddle(ctx, s, 0.16, 0.09, 0.24, 0.055, 2.0); paddle(ctx, s, -0.12, 0.1, 0.19, 0.05, 2.1);
      eye(ctx, s, 0.36, -0.06);
    },
    // Liopleurodon, a pliosaur: a huge long head with big teeth, almost no neck, a strong teardrop body with four big
    // flippers and a short tail
    pliosaur(ctx, s) {
      const f = ctx.fillStyle;
      ctx.fillStyle = 'rgba(30,40,60,0.2)'; paddle(ctx, s, 0.02, 0.06, 0.26, 0.055, 2.4); paddle(ctx, s, -0.24, 0.05, 0.22, 0.05, 2.5);
      ctx.fillStyle = f;
      ctx.beginPath(); ctx.moveTo(-s * 0.26, -s * 0.03); ctx.lineTo(-s * 0.46, s * 0.01); ctx.lineTo(-s * 0.26, s * 0.06); ctx.closePath(); body(ctx, s);
      ctx.beginPath(); ctx.ellipse(-s * 0.08, s * 0.01, s * 0.22, s * 0.12, 0, 0, Math.PI * 2); body(ctx, s);
      ctx.beginPath(); ctx.moveTo(s * 0.1, -s * 0.09); ctx.quadraticCurveTo(s * 0.24, -s * 0.13, s * 0.5, -s * 0.02); ctx.lineTo(s * 0.48, s * 0.02); ctx.quadraticCurveTo(s * 0.3, s * 0.06, s * 0.1, s * 0.08); ctx.closePath(); body(ctx, s);
      ctx.lineWidth = Math.max(0.8, s * 0.014); ctx.beginPath(); ctx.moveTo(s * 0.49, s * 0.0); ctx.lineTo(s * 0.18, -s * 0.01); ctx.stroke();
      teeth(ctx, s, 0.22, 0.47, -0.005, 6, 1, 0.032); teeth(ctx, s, 0.25, 0.45, 0.005, 5, -1, 0.026);
      paddle(ctx, s, 0.04, 0.1, 0.28, 0.06, 2.2); paddle(ctx, s, -0.22, 0.1, 0.24, 0.055, 2.3);
      eye(ctx, s, 0.28, -0.07);
    },
    // a stingless bee from above: a furry body, a striped back half, two pairs of clear wings, bent feelers, big dark
    // eyes and a basket of yellow pollen on each back leg
    bee(ctx, s) {
      const f = ctx.fillStyle;
      legs(ctx, s, 3, -0.06, 0.12, 0.07, 0.12);
      ctx.fillStyle = '#f2c43a'; for (const d of [-1, 1]) { ctx.beginPath(); ctx.ellipse(-s * 0.14, d * s * 0.2, s * 0.04, s * 0.03, 0, 0, Math.PI * 2); thin(ctx, s); }
      for (const d of [-1, 1]) { wing(ctx, s, 0.04, d, 0.36, 0.09, 0.2); wing(ctx, s, -0.0, d, 0.26, 0.07, -0.2); }
      ctx.fillStyle = f;
      ctx.beginPath(); ctx.ellipse(-s * 0.2, 0, s * 0.2, s * 0.13, 0, 0, Math.PI * 2); body(ctx, s);
      ctx.fillStyle = 'rgba(40,30,20,0.8)';
      for (const x of [-0.12, -0.22, -0.32]) { ctx.beginPath(); ctx.ellipse(x * s, 0, s * 0.03, s * 0.125 * Math.sqrt(1 - Math.pow((x + 0.2) / 0.2, 2)), 0, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = '#c89050'; ctx.beginPath(); ctx.arc(s * 0.06, 0, s * 0.1, 0, Math.PI * 2); body(ctx, s);
      ctx.strokeStyle = 'rgba(60,40,20,0.6)'; ctx.lineWidth = Math.max(0.8, s * 0.01);
      for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5; ctx.beginPath(); ctx.moveTo((0.06 + Math.cos(a) * 0.09) * s, Math.sin(a) * 0.09 * s); ctx.lineTo((0.06 + Math.cos(a) * 0.12) * s, Math.sin(a) * 0.12 * s); ctx.stroke(); }
      ctx.fillStyle = '#5a4030'; ctx.beginPath(); ctx.ellipse(s * 0.2, 0, s * 0.06, s * 0.08, 0, 0, Math.PI * 2); body(ctx, s);
      ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1, s * 0.016);
      for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 0.25, d * s * 0.03); ctx.lineTo(s * 0.34, d * s * 0.05); ctx.lineTo(s * 0.42, d * s * 0.14); ctx.stroke(); }
      ctx.fillStyle = '#111'; for (const d of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * 0.21, d * s * 0.055, s * 0.03, s * 0.02, 0, 0, Math.PI * 2); ctx.fill(); }
    },
    // Mesolimulus of Solnhofen from above: a wide round shield with kidney eyes, a back plate with long side spines, a
    // tail spine, and behind it the dotted track of its last walk (the "death march")
    horseshoeCrab(ctx, s) {
      const f = ctx.fillStyle;
      ctx.fillStyle = 'rgba(30,40,60,0.35)';
      for (let k = 0; k < 5; k++) for (const d of [-1, 1]) { ctx.beginPath(); ctx.arc((-0.24 - k * 0.055) * s, d * (0.13 + (k % 2) * 0.02) * s, s * 0.013, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = 'rgba(30,40,60,0.2)'; ctx.fillRect(-s * 0.5, -s * 0.006, s * 0.2, s * 0.012);
      ctx.fillStyle = f;
      ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(2, s * 0.04); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-s * 0.2, 0); ctx.lineTo(-s * 0.46, 0); ctx.stroke(); ctx.lineCap = 'butt';
      ctx.beginPath(); ctx.moveTo(s * 0.0, -s * 0.2); ctx.lineTo(-s * 0.2, -s * 0.14); ctx.lineTo(-s * 0.26, 0); ctx.lineTo(-s * 0.2, s * 0.14); ctx.lineTo(s * 0.0, s * 0.2); ctx.closePath(); body(ctx, s);
      spikes(ctx, s, [[-0.06, -0.19, -0.04, -0.08], [-0.13, -0.16, -0.05, -0.07], [-0.06, 0.19, -0.04, 0.08], [-0.13, 0.16, -0.05, 0.07]], 0.015);
      ctx.fillStyle = f;
      ctx.beginPath(); ctx.moveTo(-s * 0.02, -s * 0.38); ctx.quadraticCurveTo(s * 0.48, -s * 0.38, s * 0.46, 0); ctx.quadraticCurveTo(s * 0.48, s * 0.38, -s * 0.02, s * 0.38);
      ctx.quadraticCurveTo(s * 0.08, 0, -s * 0.02, -s * 0.38); ctx.closePath(); body(ctx, s);
      ctx.strokeStyle = 'rgba(30,40,60,0.45)'; ctx.lineWidth = Math.max(1, s * 0.016);
      ctx.beginPath(); ctx.moveTo(s * 0.06, -s * 0.24); ctx.quadraticCurveTo(s * 0.36, -s * 0.24, s * 0.38, 0); ctx.quadraticCurveTo(s * 0.36, s * 0.24, s * 0.06, s * 0.24); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(s * 0.06, 0); ctx.lineTo(s * 0.34, 0); ctx.stroke();
      ctx.fillStyle = '#5a4030'; for (const d of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * 0.2, d * s * 0.15, s * 0.035, s * 0.018, d * 0.5, 0, Math.PI * 2); ctx.fill(); }
    },
    // Lethocerus, a giant water bug, from above: a flat oval body under crossed wing covers, two strong grabbing front
    // legs folded forward like hooks, back legs flat like oars with a fringe of hairs, a short breathing tube
    waterBug(ctx, s) {
      const f = ctx.fillStyle;
      ctx.strokeStyle = OUT; ctx.lineCap = 'round';
      for (const d of [-1, 1]) {
        ctx.lineWidth = Math.max(1.4, s * 0.026);
        ctx.beginPath(); ctx.moveTo(-s * 0.02, d * s * 0.1); ctx.lineTo(-s * 0.1, d * s * 0.26); ctx.lineTo(-s * 0.2, d * s * 0.3); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-s * 0.14, d * s * 0.1); ctx.lineTo(-s * 0.3, d * s * 0.24); ctx.lineTo(-s * 0.46, d * s * 0.28); ctx.stroke();
        ctx.lineWidth = Math.max(0.8, s * 0.01); for (let k = 1; k <= 4; k++) { const x = -0.3 - k * 0.035, y = 0.24 + k * 0.01; ctx.beginPath(); ctx.moveTo(x * s, d * y * s); ctx.lineTo((x - 0.01) * s, d * (y + 0.04) * s); ctx.stroke(); }
      }
      ctx.lineCap = 'butt';
      ctx.lineWidth = Math.max(1, s * 0.02); ctx.beginPath(); ctx.moveTo(-s * 0.36, -s * 0.015); ctx.lineTo(-s * 0.46, -s * 0.015); ctx.moveTo(-s * 0.36, s * 0.015); ctx.lineTo(-s * 0.46, s * 0.015); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(s * 0.18, -s * 0.12); ctx.quadraticCurveTo(-s * 0.1, -s * 0.18, -s * 0.38, -s * 0.04); ctx.lineTo(-s * 0.38, s * 0.04); ctx.quadraticCurveTo(-s * 0.1, s * 0.18, s * 0.18, s * 0.12); ctx.closePath(); body(ctx, s);
      ctx.strokeStyle = 'rgba(30,40,60,0.5)'; ctx.lineWidth = Math.max(1, s * 0.016);
      ctx.beginPath(); ctx.moveTo(s * 0.1, -s * 0.12); ctx.lineTo(-s * 0.2, s * 0.06); ctx.lineTo(-s * 0.36, s * 0.0); ctx.moveTo(s * 0.1, s * 0.12); ctx.lineTo(-s * 0.2, -s * 0.06); ctx.lineTo(-s * 0.36, s * 0.0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(s * 0.2, -s * 0.11); ctx.lineTo(s * 0.24, -s * 0.06); ctx.lineTo(s * 0.24, s * 0.06); ctx.lineTo(s * 0.2, s * 0.11); ctx.closePath(); ctx.fillStyle = f; body(ctx, s);
      ctx.beginPath(); ctx.moveTo(s * 0.24, -s * 0.06); ctx.lineTo(s * 0.34, 0); ctx.lineTo(s * 0.24, s * 0.06); ctx.closePath(); body(ctx, s);
      for (const d of [-1, 1]) bough(ctx, s, 0.2, d * 0.08, 0.36, d * 0.14, 0.42, d * 0.24, 0.055);
      ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1.2, s * 0.022); ctx.lineCap = 'round';
      for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 0.42, d * s * 0.24); ctx.lineTo(s * 0.32, d * s * 0.3); ctx.lineTo(s * 0.3, d * s * 0.27); ctx.stroke(); }
      ctx.lineCap = 'butt';
      ctx.fillStyle = '#5a4030'; for (const d of [-1, 1]) { ctx.beginPath(); ctx.arc(s * 0.27, d * s * 0.055, s * 0.025, 0, Math.PI * 2); ctx.fill(); }
    },
    // a termite mound: a tall hill of chewed earth with spires and air holes, built and air-conditioned by termites that
    // eat dead wood; some of them at its foot
    termiteMound(ctx, s) {
      ctx.beginPath(); ctx.moveTo(-s * 0.42, s * 0.42); ctx.quadraticCurveTo(-s * 0.32, s * 0.1, -s * 0.26, -s * 0.08); ctx.lineTo(-s * 0.2, -s * 0.18); ctx.lineTo(-s * 0.14, -s * 0.1);
      ctx.quadraticCurveTo(-s * 0.1, -s * 0.34, -s * 0.03, -s * 0.46); ctx.quadraticCurveTo(s * 0.04, -s * 0.36, s * 0.07, -s * 0.24); ctx.lineTo(s * 0.13, -s * 0.34); ctx.quadraticCurveTo(s * 0.2, -s * 0.22, s * 0.24, -s * 0.04);
      ctx.lineTo(s * 0.3, -s * 0.1); ctx.quadraticCurveTo(s * 0.36, s * 0.14, s * 0.42, s * 0.42); ctx.closePath(); body(ctx, s);
      ctx.strokeStyle = 'rgba(90,50,20,0.55)'; ctx.lineWidth = Math.max(1, s * 0.018);
      for (const [x0, y0, x1] of [[-0.3, 0.4, -0.22], [-0.16, 0.4, -0.1], [0.0, 0.4, -0.02], [0.14, 0.4, 0.1], [0.28, 0.4, 0.22]]) { ctx.beginPath(); ctx.moveTo(x0 * s, y0 * s); ctx.quadraticCurveTo(((x0 + x1) / 2 + 0.03) * s, 0.1 * s, x1 * s, -0.06 * s); ctx.stroke(); }
      ctx.fillStyle = 'rgba(60,35,15,0.85)';
      for (const [x, y, r] of [[-0.04, -0.26, 0.025], [0.12, -0.14, 0.022], [-0.18, 0.04, 0.03], [0.06, 0.08, 0.03], [0.22, 0.2, 0.026], [-0.1, 0.24, 0.03]]) { ctx.beginPath(); ctx.ellipse(x * s, y * s, r * s, r * 1.4 * s, 0, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = '#f5f1e6';
      for (const [x, y, a] of [[-0.36, 0.44, 0.2], [0.34, 0.45, 2.9], [0.0, 0.46, -0.1]]) {
        ctx.save(); ctx.translate(x * s, y * s); ctx.rotate(a);
        ctx.beginPath(); ctx.ellipse(-s * 0.025, 0, s * 0.03, s * 0.016, 0, 0, Math.PI * 2); thin(ctx, s);
        ctx.fillStyle = '#c86a30'; ctx.beginPath(); ctx.arc(s * 0.012, 0, s * 0.014, 0, Math.PI * 2); thin(ctx, s); ctx.fillStyle = '#f5f1e6';
        ctx.restore();
      }
    },
    // an ant colony: a low hill of needles and earth with a door on top, ants walking on it, and under the ground (cut
    // open) the tunnels and the rooms with white eggs and young
    antColony(ctx, s) {
      const f = ctx.fillStyle;
      ctx.fillStyle = '#6b4a30';
      ctx.beginPath(); ctx.moveTo(-s * 0.46, s * 0.04); ctx.lineTo(s * 0.46, s * 0.04); ctx.lineTo(s * 0.44, s * 0.4); ctx.quadraticCurveTo(0, s * 0.46, -s * 0.44, s * 0.4); ctx.closePath(); body(ctx, s);
      ctx.strokeStyle = '#a07850'; ctx.lineWidth = Math.max(1.6, s * 0.03); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, s * 0.04); ctx.quadraticCurveTo(s * 0.04, s * 0.14, -s * 0.12, s * 0.2); ctx.quadraticCurveTo(-s * 0.26, s * 0.26, -s * 0.24, s * 0.34);
      ctx.moveTo(-s * 0.04, s * 0.17); ctx.quadraticCurveTo(s * 0.14, s * 0.22, s * 0.24, s * 0.3); ctx.moveTo(s * 0.06, s * 0.08); ctx.lineTo(s * 0.26, s * 0.12); ctx.stroke(); ctx.lineCap = 'butt';
      for (const [x, y, w] of [[-0.25, 0.32, 0.09], [0.26, 0.3, 0.08], [0.27, 0.13, 0.06], [-0.12, 0.2, 0.06]]) {
        ctx.fillStyle = '#a07850'; ctx.beginPath(); ctx.ellipse(x * s, y * s, w * s, w * 0.55 * s, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#f5f1e6'; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.ellipse((x - w * 0.5 + k * w * 0.5) * s, (y + 0.005) * s, w * 0.18 * s, w * 0.28 * s, 0.4, 0, Math.PI * 2); ctx.fill(); }
      }
      ctx.fillStyle = f;
      ctx.beginPath(); ctx.moveTo(-s * 0.44, s * 0.05); ctx.quadraticCurveTo(-s * 0.34, -s * 0.3, -s * 0.0, -s * 0.32); ctx.quadraticCurveTo(s * 0.34, -s * 0.3, s * 0.44, s * 0.05); ctx.closePath(); body(ctx, s);
      ctx.strokeStyle = 'rgba(90,50,20,0.55)'; ctx.lineWidth = Math.max(0.8, s * 0.012);
      for (let k = 0; k < 16; k++) { const x = -0.34 + (k * 0.37 % 0.68), y = -0.18 + ((k * 0.53) % 0.2); ctx.beginPath(); ctx.moveTo(x * s, y * s); ctx.lineTo((x + 0.04 * Math.cos(k)) * s, (y + 0.04 * Math.sin(k)) * s); ctx.stroke(); }
      ctx.fillStyle = 'rgba(40,25,15,0.9)'; ctx.beginPath(); ctx.ellipse(0, -s * 0.27, s * 0.05, s * 0.025, 0, 0, Math.PI * 2); ctx.fill();
      ant(ctx, s, -0.22, -0.12, -0.6, 0.09); ant(ctx, s, 0.18, -0.16, 0.7, 0.09); ant(ctx, s, 0.3, -0.02, 2.2, 0.09);
    },
    // Nostoc: a ball of jelly with chains of small round cells like beads inside it, and here and there a bigger pale
    // cell that takes nitrogen from the air
    nostoc(ctx, s) {
      const f = ctx.fillStyle;
      ctx.globalAlpha = 0.75; ctx.beginPath(); ctx.ellipse(0, s * 0.02, s * 0.42, s * 0.36, 0, 0, Math.PI * 2); body(ctx, s); ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.ellipse(-s * 0.18, -s * 0.18, s * 0.12, s * 0.05, -0.5, 0, Math.PI * 2); ctx.fill();
      const chains = [[[-0.34, 0.06], [-0.1, -0.24], [0.2, -0.12]], [[-0.24, 0.22], [0.0, -0.04], [0.32, 0.12]], [[-0.1, 0.3], [0.14, 0.24], [0.26, -0.14]]];
      ctx.lineWidth = Math.max(0.6, s * 0.008); ctx.strokeStyle = 'rgba(20,60,30,0.8)';
      for (const [a, c, b] of chains) {
        for (let k = 0; k <= 11; k++) {
          const t = k / 11, u = 1 - t, x = u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], y = u * u * a[1] + 2 * u * t * c[1] + t * t * b[1];
          const big = k === 4 || k === 9;
          ctx.fillStyle = big ? '#f2e6a6' : '#4f9a55';
          ctx.beginPath(); ctx.arc(x * s, y * s, (big ? 0.036 : 0.027) * s, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
      }
      ctx.fillStyle = f;
    },
    // a diatom: a cell in a round box of glass (silica) seen from above — a lid with lines like spokes and rows of tiny
    // holes — and a long boat-shaped one beside it
    diatom(ctx, s) {
      const f = ctx.fillStyle;
      ctx.beginPath(); ctx.arc(-s * 0.06, -s * 0.05, s * 0.32, 0, Math.PI * 2); body(ctx, s);
      ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.beginPath(); ctx.arc(-s * 0.06, -s * 0.05, s * 0.25, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(30,60,40,0.55)'; ctx.lineWidth = Math.max(0.8, s * 0.012);
      ctx.beginPath(); ctx.arc(-s * 0.06, -s * 0.05, s * 0.25, 0, Math.PI * 2); ctx.stroke();
      for (let k = 0; k < 18; k++) { const a = k * Math.PI / 9; ctx.beginPath(); ctx.moveTo((-0.06 + Math.cos(a) * 0.06) * s, (-0.05 + Math.sin(a) * 0.06) * s); ctx.lineTo((-0.06 + Math.cos(a) * 0.3) * s, (-0.05 + Math.sin(a) * 0.3) * s); ctx.stroke(); }
      ctx.fillStyle = 'rgba(30,60,40,0.5)';
      for (let k = 0; k < 18; k++) for (const r of [0.12, 0.19]) { const a = (k + 0.5) * Math.PI / 9; ctx.beginPath(); ctx.arc((-0.06 + Math.cos(a) * r) * s, (-0.05 + Math.sin(a) * r) * s, s * 0.012, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = '#c8a040'; ctx.beginPath(); ctx.arc(-s * 0.06, -s * 0.05, s * 0.05, 0, Math.PI * 2); thin(ctx, s);
      ctx.fillStyle = f;
      ctx.save(); ctx.translate(s * 0.27, s * 0.33); ctx.rotate(-0.35);
      ctx.beginPath(); ctx.ellipse(0, 0, s * 0.17, s * 0.055, 0, 0, Math.PI * 2); body(ctx, s);
      ctx.strokeStyle = 'rgba(30,60,40,0.55)'; ctx.lineWidth = Math.max(0.8, s * 0.01);
      ctx.beginPath(); ctx.moveTo(-s * 0.15, 0); ctx.lineTo(s * 0.15, 0); ctx.stroke();
      for (let k = -5; k <= 5; k++) { ctx.beginPath(); ctx.moveTo(k * 0.025 * s, -s * 0.045); ctx.lineTo(k * 0.025 * s, s * 0.045); ctx.stroke(); }
      ctx.restore();
    },
    // the decomposer mould: white fluffy threads over a dead brown leaf, and stalks standing up from it, each with a
    // round head full of spores
    mould(ctx, s) {
      const f = ctx.fillStyle;
      ctx.fillStyle = '#8a6a4a'; ctx.beginPath(); ctx.moveTo(-s * 0.46, s * 0.34); ctx.quadraticCurveTo(-s * 0.1, s * 0.16, s * 0.46, s * 0.3); ctx.quadraticCurveTo(s * 0.1, s * 0.48, -s * 0.46, s * 0.34); ctx.closePath(); body(ctx, s);
      ctx.strokeStyle = '#5d4630'; ctx.lineWidth = Math.max(0.8, s * 0.014); ctx.beginPath(); ctx.moveTo(-s * 0.44, s * 0.34); ctx.quadraticCurveTo(0, s * 0.32, s * 0.44, s * 0.3); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = Math.max(0.8, s * 0.012);
      for (let k = 0; k < 14; k++) { const x = -0.38 + k * 0.058, y = 0.3 - Math.sin(k * 1.7) * 0.03; ctx.beginPath(); ctx.moveTo(x * s, y * s); ctx.quadraticCurveTo((x + 0.04) * s, (y - 0.08) * s, (x + 0.07) * s, (y - 0.02) * s); ctx.stroke(); }
      for (const [x, top, r] of [[-0.3, -0.05, 0.07], [-0.12, -0.3, 0.085], [0.06, -0.12, 0.075], [0.24, -0.36, 0.08], [0.36, 0.02, 0.06]]) {
        ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1.2, s * 0.022); ctx.beginPath(); ctx.moveTo(x * s, s * 0.3); ctx.quadraticCurveTo((x + 0.03) * s, ((0.3 + top) / 2) * s, x * s, (top + r) * s); ctx.stroke();
        ctx.fillStyle = f; ctx.beginPath(); ctx.arc(x * s, top * s, r * s, 0, Math.PI * 2); body(ctx, s);
        ctx.fillStyle = 'rgba(30,70,40,0.55)';
        for (let k = 0; k < 7; k++) { const a = k * 0.9; ctx.beginPath(); ctx.arc((x + Math.cos(a) * r * 0.5) * s, (top + Math.sin(a) * r * 0.5) * s, r * 0.18 * s, 0, Math.PI * 2); ctx.fill(); }
      }
    },
    // a dinoflagellate (the Swedish mareld): a cell in armour of plates with a horn on top, a groove round its middle
    // with one whip lying in it and one trailing behind, glowing blue
    dinoflagellate(ctx, s) {
      const f = ctx.fillStyle;
      for (const [r, a] of [[0.46, 0.12], [0.38, 0.16], [0.31, 0.2]]) { ctx.fillStyle = `rgba(80,190,255,${a})`; ctx.beginPath(); ctx.arc(0, 0, r * s, 0, Math.PI * 2); ctx.fill(); }
      ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1, s * 0.016);
      ctx.beginPath(); ctx.moveTo(s * 0.04, s * 0.08); for (let k = 1; k <= 8; k++) ctx.lineTo((0.04 + k * 0.03 + (k % 2) * 0.02) * s, (0.08 + k * 0.045) * s); ctx.stroke();
      ctx.fillStyle = f;
      ctx.beginPath(); ctx.moveTo(-s * 0.07, -s * 0.2); ctx.lineTo(-s * 0.01, -s * 0.44); ctx.lineTo(s * 0.06, -s * 0.2); ctx.closePath(); body(ctx, s);
      for (const [x0, x1, y1] of [[-0.14, -0.2, 0.36], [0.1, 0.13, 0.3]]) { ctx.beginPath(); ctx.moveTo((x0 - 0.04) * s, s * 0.14); ctx.lineTo(x1 * s, y1 * s); ctx.lineTo((x0 + 0.04) * s, s * 0.16); ctx.closePath(); body(ctx, s); }
      ctx.beginPath(); ctx.ellipse(0, -s * 0.01, s * 0.24, s * 0.22, 0, 0, Math.PI * 2); body(ctx, s);
      ctx.strokeStyle = 'rgba(30,60,40,0.5)'; ctx.lineWidth = Math.max(0.8, s * 0.012);
      for (const [x0, y0, x1, y1] of [[-0.12, -0.2, -0.08, -0.04], [0.1, -0.2, 0.06, -0.04], [0.0, -0.22, 0.0, -0.04], [-0.1, 0.06, -0.08, 0.19], [0.08, 0.06, 0.1, 0.19]]) { ctx.beginPath(); ctx.moveTo(x0 * s, y0 * s); ctx.lineTo(x1 * s, y1 * s); ctx.stroke(); }
      ctx.fillStyle = 'rgba(30,60,40,0.3)'; ctx.beginPath(); ctx.moveTo(-s * 0.24, -s * 0.03); ctx.quadraticCurveTo(0, s * 0.03, s * 0.24, -s * 0.03); ctx.lineTo(s * 0.24, s * 0.03); ctx.quadraticCurveTo(0, s * 0.09, -s * 0.24, s * 0.03); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#2a6a9a'; ctx.lineWidth = Math.max(0.8, s * 0.012); ctx.beginPath(); ctx.moveTo(-s * 0.22, 0);
      for (let k = 1; k <= 12; k++) ctx.lineTo((-0.22 + k * 0.037) * s, (0.03 + Math.sin(k * 1.6) * 0.012 + 0.03 * (1 - Math.pow(k / 6 - 1, 2))) * s);
      ctx.stroke();
      ctx.fillStyle = '#d8f4ff'; for (const [x, y] of [[-0.36, -0.2], [0.34, -0.26], [0.38, 0.1], [-0.34, 0.24]]) { ctx.beginPath(); ctx.arc(x * s, y * s, s * 0.018, 0, Math.PI * 2); ctx.fill(); }
    },
    // a coccolith bloom: a white swirl in the blue sea, seen from space, made of billions of coccolithophores (three of
    // them drawn big: balls of chalk plates)
    bloom(ctx, s) {
      const f = ctx.fillStyle;
      ctx.fillStyle = '#4f8fc8'; ctx.beginPath(); ctx.ellipse(0, s * 0.02, s * 0.46, s * 0.36, 0, 0, Math.PI * 2); body(ctx, s);
      ctx.fillStyle = f; ctx.globalAlpha = 0.85;
      ctx.beginPath(); ctx.moveTo(-s * 0.36, s * 0.08); ctx.bezierCurveTo(-s * 0.36, -s * 0.24, s * 0.26, -s * 0.3, s * 0.32, -s * 0.02); ctx.bezierCurveTo(s * 0.36, s * 0.22, -s * 0.02, s * 0.26, -s * 0.06, s * 0.06);
      ctx.bezierCurveTo(-s * 0.08, -s * 0.06, s * 0.14, -s * 0.06, s * 0.14, s * 0.04); ctx.bezierCurveTo(s * 0.1, -s * 0.16, -s * 0.26, -s * 0.12, -s * 0.22, s * 0.12); ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      for (let k = 0; k < 22; k++) { const a = k * 2.4, r = 0.08 + (k % 7) * 0.04; ctx.beginPath(); ctx.arc(Math.cos(a) * r * s, (0.02 + Math.sin(a) * r * 0.8) * s, s * 0.012, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = f;
      for (const [x, y, r] of [[-0.2, -0.12, 0.085], [0.18, 0.18, 0.075], [0.26, -0.14, 0.06]]) {
        ctx.beginPath(); ctx.arc(x * s, y * s, r * s, 0, Math.PI * 2); body(ctx, s);
        ctx.lineWidth = Math.max(0.8, s * 0.01); ctx.strokeStyle = OUT;
        for (let k = 0; k < 7; k++) { const a = k * Math.PI * 2 / 7; ctx.beginPath(); ctx.ellipse((x + Math.cos(a) * r * 0.62) * s, (y + Math.sin(a) * r * 0.62) * s, r * 0.32 * s, r * 0.24 * s, a, 0, Math.PI * 2); ctx.stroke(); }
      }
    }
  };
  Object.assign(SHAPES, CH5_LINES);

  // ── session 14d: Flora's new plants of chapter 5: the first flower in the water, the monkey puzzle, the magnolia and
  // the redwood (the ferns, the tree fern and the bennettite are drawn already); upright on the hex's floor ──
  const CH5_PLANTS = {
    // Archaefructus, one of the first flowers: thin stems growing up out of the water, fine split leaves, and along the
    // tops of the stems small seed pods in pairs (it had no petals)
    waterFlower(ctx, s) {
      const f = ctx.fillStyle;
      const stems = [[-0.02, 0.44, -0.22, 0.0, -0.26, -0.4], [0.0, 0.44, 0.06, 0.0, 0.04, -0.46], [0.02, 0.44, 0.26, 0.04, 0.3, -0.34]];
      for (const [x0, y0, cx, cy, x1, y1] of stems) {
        ctx.strokeStyle = LEAF_D; ctx.lineWidth = Math.max(1.2, s * 0.022);
        ctx.beginPath(); ctx.moveTo(x0 * s, y0 * s); ctx.quadraticCurveTo(cx * s, cy * s, x1 * s, y1 * s); ctx.stroke();
        for (let k = 1; k <= 9; k++) {
          const t = 0.42 + k * 0.058, u = 1 - t, x = u * u * x0 + 2 * u * t * cx + t * t * x1, y = u * u * y0 + 2 * u * t * cy + t * t * y1;
          for (const d of [-1, 1]) { ctx.fillStyle = f; ctx.beginPath(); ctx.ellipse((x + d * 0.03) * s, y * s, s * 0.026, s * 0.014, d * 0.6, 0, Math.PI * 2); thin(ctx, s); }
          if (k % 3 === 0) { ctx.fillStyle = '#f2d36b'; ctx.beginPath(); ctx.arc(x * s, (y + 0.02) * s, s * 0.012, 0, Math.PI * 2); ctx.fill(); }
        }
        ctx.strokeStyle = LEAF_D; ctx.lineWidth = Math.max(0.8, s * 0.012);
        for (const t of [0.15, 0.3]) {
          const u = 1 - t, x = u * u * x0 + 2 * u * t * cx + t * t * x1, y = u * u * y0 + 2 * u * t * cy + t * t * y1;
          for (const d of [-1, 1]) for (const e of [-0.06, 0.0, 0.06]) { ctx.beginPath(); ctx.moveTo(x * s, y * s); ctx.lineTo((x + d * 0.12) * s, (y - 0.04 + e) * s); ctx.stroke(); }
        }
      }
      sea(ctx, s, -0.46, 0.46, 0.2, 0.44);
      ctx.fillStyle = f;
    },
    // the monkey puzzle (and the Wollemi pine): a tall straight trunk, bare below, and at the top whorls of rope-like
    // branches bending up, covered in sharp stiff leaves (against the sauropods' mouths)
    araucaria(ctx, s) {
      trunk(ctx, s, -0.4, 0.44, 0.025, 0.05);
      ctx.strokeStyle = BARK_D; ctx.lineWidth = Math.max(0.8, s * 0.012);
      for (const y of [0.1, 0.18, 0.26, 0.34]) { ctx.beginPath(); ctx.moveTo(-s * 0.04, y * s); ctx.lineTo(s * 0.04, y * s); ctx.stroke(); }
      for (const [y, w, up] of [[0.02, 0.4, 0.14], [-0.1, 0.36, 0.14], [-0.22, 0.28, 0.12], [-0.33, 0.18, 0.08]]) {
        for (const d of [-1, 1]) {
          const x1 = d * w, y1 = y - up;
          bough(ctx, s, 0, y, d * w * 0.6, y + 0.04, x1, y1, 0.05);
          ctx.strokeStyle = LEAF_D; ctx.lineWidth = Math.max(0.8, s * 0.012);
          for (let k = 1; k <= 6; k++) {
            const t = k / 6.5, u = 1 - t, x = 2 * u * t * d * w * 0.6 + t * t * x1, yy = u * u * y + 2 * u * t * (y + 0.04) + t * t * y1;
            ctx.beginPath(); ctx.moveTo(x * s, yy * s); ctx.lineTo((x - d * 0.012) * s, (yy - 0.04) * s); ctx.moveTo(x * s, yy * s); ctx.lineTo((x + d * 0.012) * s, (yy + 0.035) * s); ctx.stroke();
          }
        }
      }
      ctx.beginPath(); ctx.moveTo(-s * 0.04, -s * 0.36); ctx.lineTo(0, -s * 0.48); ctx.lineTo(s * 0.04, -s * 0.36); ctx.closePath(); body(ctx, s);
    },
    // a magnolia (and Archaeanthus): a small tree with a round crown of big leaves and large cup-shaped flowers, white
    // and pink, that beetles visited before there were bees
    magnolia(ctx, s) {
      trunk(ctx, s, -0.02, 0.44, 0.035, 0.07);
      ctx.strokeStyle = BARK; ctx.lineWidth = Math.max(2, s * 0.035); ctx.lineCap = 'round';
      for (const [x, y] of [[-0.2, -0.12], [0.2, -0.16], [0.0, -0.24]]) { ctx.beginPath(); ctx.moveTo(0, s * 0.04); ctx.quadraticCurveTo(x * 0.3 * s, -s * 0.04, x * s, y * s); ctx.stroke(); }
      ctx.lineCap = 'butt';
      for (const [x, y, r] of [[-0.24, -0.1, 0.16], [0.24, -0.12, 0.16], [0.0, -0.24, 0.19], [-0.1, 0.0, 0.14], [0.12, 0.0, 0.14]]) { ctx.beginPath(); ctx.arc(x * s, y * s, r * s, 0, Math.PI * 2); leafy(ctx, s); }
      ctx.strokeStyle = LEAF_D; ctx.lineWidth = Math.max(0.8, s * 0.012);
      for (const [x, y, a] of [[-0.3, -0.04, 0.6], [0.3, -0.06, -0.6], [-0.06, -0.34, 0.2], [0.14, -0.3, -0.4], [0.0, 0.06, 0.0]]) { ctx.beginPath(); ctx.ellipse(x * s, y * s, s * 0.06, s * 0.025, a, 0, Math.PI * 2); ctx.stroke(); }
      for (const [x, y, r] of [[-0.22, -0.18, 0.12], [0.2, -0.22, 0.12], [0.02, -0.04, 0.11], [-0.04, -0.34, 0.1], [0.32, 0.02, 0.09]]) {
        ctx.fillStyle = '#c86a9a'; ctx.beginPath(); ctx.ellipse(x * s, (y + r * 0.25) * s, r * 0.55 * s, r * 0.5 * s, 0, 0, Math.PI * 2); thin(ctx, s);
        ctx.fillStyle = '#fbeef4';
        for (const a of [-0.55, 0, 0.55]) { ctx.beginPath(); ctx.ellipse((x + Math.sin(a) * r * 0.45) * s, (y - Math.cos(a) * r * 0.2) * s, r * 0.32 * s, r * 0.62 * s, a, 0, Math.PI * 2); thin(ctx, s); }
        ctx.fillStyle = '#e0b040'; ctx.beginPath(); ctx.arc(x * s, (y + r * 0.05) * s, r * 0.14 * s, 0, Math.PI * 2); ctx.fill();
      }
    },
    // a redwood (the dawn redwood, the sequoia): a very tall narrow cone of soft drooping branches, a thick red trunk
    // with long fibres in its bark, wide at the foot
    redwood(ctx, s) {
      const f = ctx.fillStyle;
      ctx.fillStyle = '#a0523a';
      ctx.beginPath(); ctx.moveTo(-s * 0.12, s * 0.44); ctx.quadraticCurveTo(-s * 0.06, s * 0.36, -s * 0.055, s * 0.2); ctx.lineTo(-s * 0.02, -s * 0.44); ctx.lineTo(s * 0.02, -s * 0.44); ctx.lineTo(s * 0.055, s * 0.2); ctx.quadraticCurveTo(s * 0.06, s * 0.36, s * 0.12, s * 0.44); ctx.closePath(); body(ctx, s);
      ctx.strokeStyle = 'rgba(70,30,15,0.7)'; ctx.lineWidth = Math.max(0.8, s * 0.012);
      for (const x of [-0.03, 0, 0.03]) { ctx.beginPath(); ctx.moveTo(x * 1.6 * s, s * 0.42); ctx.lineTo(x * 0.9 * s, s * 0.14); ctx.stroke(); }
      ctx.fillStyle = f;
      for (const [y, w] of [[-0.44, 0.06], [-0.36, 0.1], [-0.26, 0.14], [-0.15, 0.18], [-0.04, 0.22], [0.07, 0.26]]) {
        ctx.beginPath(); ctx.moveTo(0, y * s); ctx.quadraticCurveTo(w * 0.7 * s, (y + 0.06) * s, w * s, (y + 0.13) * s); ctx.quadraticCurveTo(w * 0.5 * s, (y + 0.11) * s, 0, (y + 0.12) * s);
        ctx.quadraticCurveTo(-w * 0.5 * s, (y + 0.11) * s, -w * s, (y + 0.13) * s); ctx.quadraticCurveTo(-w * 0.7 * s, (y + 0.06) * s, 0, y * s); ctx.closePath(); leafy(ctx, s);
        ctx.strokeStyle = LEAF_D; ctx.lineWidth = Math.max(0.8, s * 0.01);
        for (let k = -2; k <= 2; k++) { if (!k) continue; ctx.beginPath(); ctx.moveTo(k * w * 0.4 * s, (y + 0.07) * s); ctx.lineTo(k * w * 0.48 * s, (y + 0.12) * s); ctx.stroke(); }
      }
    }
  };
  Object.assign(SHAPES, CH5_PLANTS);

  // ── session 16h: every new creature of chapter 6 (spec/chapter6.md › 6.2–6.7): the Mammals' line and the wild
  // mammals of the ice age (CH6_ANIMALS), the Reptiles' birds, tortoises and snakes, the Sea Dwellers' seals and
  // whales, the Arthropods' butterflies, ants and hive (CH6_LINES), and Flora's grass, flowers, palm and baobab
  // (CH6_PLANTS). Facing right, the fill by kingdom (a wild one lilac), so SHAPE_LIKE is empty again ──
  // a leg of a mammal from the side: a thick line in the fill colour with an outline through the points (hip, knee,
  // foot), a dark hoof or small claws at the foot; `far` shades it (the leg on the other side of the body)
  function limb(ctx, s, pts, w, foot, far) {
    const f = ctx.fillStyle;
    const path = () => { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo : ctx.moveTo).call(ctx, x * s, y * s)); };
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(3, s * w); path(); ctx.stroke();
    ctx.strokeStyle = f; ctx.lineWidth = Math.max(1, s * w - Math.max(2, s * 0.04)); path(); ctx.stroke();
    if (far) { ctx.strokeStyle = 'rgba(20,20,30,0.28)'; path(); ctx.stroke(); }
    const [x, y] = pts[pts.length - 1];
    if (foot === 'hoof') { ctx.fillStyle = '#3a2a20'; ctx.beginPath(); ctx.rect((x - w * 0.45) * s, (y - 0.015) * s, w * 0.9 * s, Math.max(2, 0.035 * s)); ctx.fill(); }
    if (foot === 'claw') { ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(0.8, s * 0.014); for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo((x + k * 0.015) * s, (y + 0.01) * s); ctx.lineTo((x + 0.04 + k * 0.015) * s, (y + 0.03) * s); ctx.stroke(); } }
    ctx.fillStyle = f; ctx.lineCap = 'butt'; ctx.lineJoin = 'miter';
  }
  // short strokes of shaggy hair along a list of points, hanging down by h
  function shag(ctx, s, pts, h) {
    ctx.strokeStyle = 'rgba(45,28,16,0.55)'; ctx.lineWidth = Math.max(0.8, s * 0.014); ctx.lineCap = 'round';
    for (const [x, y] of pts) { ctx.beginPath(); ctx.moveTo(x * s, y * s); ctx.lineTo((x - 0.015) * s, (y + h) * s); ctx.stroke(); }
    ctx.lineCap = 'butt';
  }
  // a pointed ear: a triangle from (x0, y0)–(x1, y1) at its base to the tip (tx, ty)
  function ear(ctx, s, x0, y0, tx, ty, x1, y1) {
    ctx.beginPath(); ctx.moveTo(x0 * s, y0 * s); ctx.lineTo(tx * s, ty * s); ctx.lineTo(x1 * s, y1 * s); ctx.closePath(); thin(ctx, s);
  }
  // a tail as a thick line in the fill colour with an outline along a curve
  function tailLine(ctx, s, x0, y0, cx, cy, x1, y1, w) { bough(ctx, s, x0, y0, cx, cy, x1, y1, w); }
  // whiskers from the snout at (x, y)
  function whiskers(ctx, s, x, y) {
    ctx.strokeStyle = 'rgba(30,40,60,0.6)'; ctx.lineWidth = Math.max(0.8, s * 0.01);
    for (const d of [-1, 0, 1]) { ctx.beginPath(); ctx.moveTo(x * s, y * s); ctx.lineTo((x + 0.12) * s, (y + d * 0.045) * s); ctx.stroke(); }
  }
  const CH6_ANIMALS = {
    // Purgatorius (and Leptictidium): one of the first primates, small as a rat — a long body low on short legs, a
    // pointed snout with whiskers, a round ear, and a very long thin tail for climbing
    shrew(ctx, s) {
      const f = ctx.fillStyle;
      tailLine(ctx, s, -0.2, 0.06, -0.42, 0.08, -0.48, -0.18, 0.045);
      limb(ctx, s, [[0.12, 0.06], [0.16, 0.18], [0.2, 0.22]], 0.055, 'claw', true);
      limb(ctx, s, [[-0.14, 0.04], [-0.2, 0.14], [-0.14, 0.22]], 0.06, 'claw', true);
      ctx.beginPath(); ctx.ellipse(-s * 0.02, s * 0.04, s * 0.24, s * 0.12, -0.05, 0, Math.PI * 2); body(ctx, s);
      ctx.beginPath(); ctx.moveTo(s * 0.12, -s * 0.06); ctx.quadraticCurveTo(s * 0.26, -s * 0.12, s * 0.34, -s * 0.04); ctx.lineTo(s * 0.47, s * 0.05);
      ctx.lineTo(s * 0.44, s * 0.09); ctx.quadraticCurveTo(s * 0.28, s * 0.12, s * 0.14, s * 0.12); ctx.closePath(); body(ctx, s);
      ctx.beginPath(); ctx.arc(s * 0.2, -s * 0.09, s * 0.055, 0, Math.PI * 2); body(ctx, s);
      ctx.fillStyle = '#f0b8c0'; ctx.beginPath(); ctx.arc(s * 0.2, -s * 0.09, s * 0.028, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#2a1d14'; ctx.beginPath(); ctx.arc(s * 0.465, s * 0.065, s * 0.02, 0, Math.PI * 2); ctx.fill();
      whiskers(ctx, s, 0.42, 0.06);
      ctx.fillStyle = f;
      limb(ctx, s, [[0.16, 0.08], [0.2, 0.18], [0.24, 0.22]], 0.055, 'claw');
      limb(ctx, s, [[-0.1, 0.06], [-0.16, 0.15], [-0.1, 0.22]], 0.06, 'claw');
      eye(ctx, s, 0.31, -0.01);
    },
    // the Norway lemming: a round ball of fur on tiny feet, its head and back black, its sides golden, small ears hidden
    // in the fur and a stub of a tail
    lemming(ctx, s) {
      const f = ctx.fillStyle;
      ctx.fillStyle = '#5a3d28';
      for (const x of [-0.16, 0.14]) { ctx.beginPath(); ctx.ellipse(x * s, s * 0.27, s * 0.07, s * 0.035, 0, 0, Math.PI * 2); thin(ctx, s); }
      ctx.fillStyle = f;
      ctx.beginPath(); ctx.ellipse(-s * 0.36, s * 0.12, s * 0.05, s * 0.03, 0.4, 0, Math.PI * 2); thin(ctx, s);
      const ball = () => { ctx.beginPath(); ctx.moveTo(s * 0.4, s * 0.08); ctx.quadraticCurveTo(s * 0.38, -s * 0.22, s * 0.02, -s * 0.24); ctx.quadraticCurveTo(-s * 0.34, -s * 0.24, -s * 0.38, s * 0.06);
        ctx.quadraticCurveTo(-s * 0.36, s * 0.28, s * 0.0, s * 0.28); ctx.quadraticCurveTo(s * 0.34, s * 0.28, s * 0.4, s * 0.08); ctx.closePath(); };
      ctx.fillStyle = '#e0a848'; ball(); ctx.fill();
      ctx.save(); ball(); ctx.clip();
      ctx.fillStyle = '#2b211c'; ctx.beginPath(); ctx.moveTo(-s * 0.4, -s * 0.02); ctx.quadraticCurveTo(-s * 0.1, -s * 0.1, s * 0.16, -s * 0.06); ctx.quadraticCurveTo(s * 0.32, -s * 0.04, s * 0.44, s * 0.02);
      ctx.lineTo(s * 0.44, -s * 0.3); ctx.lineTo(-s * 0.4, -s * 0.3); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#f3e2b8'; ctx.beginPath(); ctx.ellipse(s * 0.1, s * 0.26, s * 0.24, s * 0.08, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ball(); ctx.lineWidth = Math.max(1.2, s * 0.05); ctx.strokeStyle = OUT; ctx.stroke();
      ctx.fillStyle = '#e0a848'; ctx.beginPath(); ctx.arc(s * 0.16, -s * 0.15, s * 0.045, Math.PI, 0); ctx.closePath(); thin(ctx, s);
      ctx.fillStyle = '#e8a0a8'; ctx.beginPath(); ctx.arc(s * 0.395, s * 0.07, s * 0.025, 0, Math.PI * 2); ctx.fill();
      whiskers(ctx, s, 0.36, 0.08);
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(s * 0.27, -s * 0.06, s * 0.045, 0, Math.PI * 2); ctx.fill();
      eye(ctx, s, 0.28, -0.06);
    },
    // a bat (Icaronycteris, the northern bat) seen from the front: its wings are skin stretched between very long
    // fingers (the wing fingers drawn), a thumb claw at the wrist, a furry body, big ears
    bat(ctx, s) {
      const f = ctx.fillStyle;
      for (const d of [-1, 1]) {
        const W = [[d * 0.06, -0.08], [d * 0.22, -0.26], [d * 0.49, -0.12], [d * 0.45, 0.08], [d * 0.3, 0.22], [d * 0.06, 0.16]];
        ctx.beginPath(); ctx.moveTo(W[0][0] * s, W[0][1] * s); ctx.lineTo(W[1][0] * s, W[1][1] * s); ctx.lineTo(W[2][0] * s, W[2][1] * s);
        ctx.quadraticCurveTo(d * 0.4 * s, -0.01 * s, W[3][0] * s, W[3][1] * s); ctx.quadraticCurveTo(d * 0.32 * s, 0.1 * s, W[4][0] * s, W[4][1] * s);
        ctx.quadraticCurveTo(d * 0.16 * s, 0.12 * s, W[5][0] * s, W[5][1] * s); ctx.closePath();
        ctx.fillStyle = f; ctx.fill(); ctx.fillStyle = 'rgba(40,25,20,0.42)'; ctx.fill();
        ctx.lineWidth = Math.max(1.2, s * 0.04); ctx.strokeStyle = OUT; ctx.stroke();
        ctx.lineCap = 'round'; ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1.4, s * 0.03);
        ctx.beginPath(); ctx.moveTo(W[0][0] * s, W[0][1] * s); ctx.lineTo(W[1][0] * s, W[1][1] * s); ctx.stroke();
        ctx.lineWidth = Math.max(1, s * 0.018);
        for (const t of [W[2], W[3], W[4]]) { ctx.beginPath(); ctx.moveTo(W[1][0] * s, W[1][1] * s); ctx.lineTo(t[0] * s, t[1] * s); ctx.stroke(); }
        ctx.lineWidth = Math.max(1, s * 0.02); ctx.beginPath(); ctx.moveTo(W[1][0] * s, W[1][1] * s); ctx.lineTo((W[1][0] + d * 0.01) * s, (W[1][1] - 0.05) * s); ctx.lineTo((W[1][0] - d * 0.02) * s, (W[1][1] - 0.06) * s); ctx.stroke();
        ctx.lineCap = 'butt';
      }
      ctx.fillStyle = f;
      for (const d of [-1, 1]) ear(ctx, s, d * 0.02, -0.18, d * 0.1, -0.36, d * 0.09, -0.16);
      ctx.beginPath(); ctx.ellipse(0, s * 0.03, s * 0.085, s * 0.15, 0, 0, Math.PI * 2); body(ctx, s);
      ctx.beginPath(); ctx.arc(0, -s * 0.15, s * 0.075, 0, Math.PI * 2); body(ctx, s);
      ctx.fillStyle = '#fff'; for (const d of [-1, 1]) { ctx.beginPath(); ctx.arc(d * 0.03 * s, -s * 0.16, s * 0.022, 0, Math.PI * 2); ctx.fill(); }
      for (const d of [-1, 1]) eye(ctx, s, d * 0.03, -0.16);
      ctx.fillStyle = '#f5f1e6'; for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo((d * 0.025 - 0.008) * s, -s * 0.1); ctx.lineTo(d * 0.025 * s, -s * 0.08); ctx.lineTo((d * 0.025 + 0.008) * s, -s * 0.1); ctx.closePath(); ctx.fill(); }
    },
    // a horse (Eurohippus small as a fox, the steppe horse): a long head on a high neck with a dark mane, a long body
    // on thin legs ending in hooves, a flowing tail
    horse(ctx, s) {
      const f = ctx.fillStyle;
      limb(ctx, s, [[0.16, 0.04], [0.19, 0.2], [0.17, 0.38]], 0.06, 'hoof', true);
      limb(ctx, s, [[-0.2, 0.02], [-0.25, 0.2], [-0.21, 0.38]], 0.07, 'hoof', true);
      ctx.strokeStyle = '#4a3222'; ctx.lineCap = 'round';
      for (const [w, dx] of [[0.06, 0], [0.035, 0.03]]) { ctx.lineWidth = Math.max(2, s * w); ctx.beginPath(); ctx.moveTo(-s * 0.28, -s * 0.06); ctx.quadraticCurveTo(-s * (0.42 - dx), s * 0.0, -s * (0.4 - dx), s * 0.26); ctx.stroke(); }
      ctx.lineCap = 'butt'; ctx.fillStyle = f;
      ctx.beginPath(); ctx.ellipse(-s * 0.04, -s * 0.02, s * 0.27, s * 0.13, 0, 0, Math.PI * 2); body(ctx, s);
      ctx.beginPath(); ctx.moveTo(s * 0.1, -s * 0.12); ctx.quadraticCurveTo(s * 0.18, -s * 0.3, s * 0.27, -s * 0.36); ctx.quadraticCurveTo(s * 0.34, -s * 0.37, s * 0.38, -s * 0.31);
      ctx.lineTo(s * 0.49, -s * 0.18); ctx.quadraticCurveTo(s * 0.5, -s * 0.11, s * 0.43, -s * 0.11); ctx.lineTo(s * 0.34, -s * 0.15); ctx.quadraticCurveTo(s * 0.26, -s * 0.06, s * 0.2, s * 0.06); ctx.closePath(); body(ctx, s);
      ear(ctx, s, 0.27, -0.35, 0.27, -0.45, 0.31, -0.36);
      ctx.strokeStyle = '#4a3222'; ctx.lineWidth = Math.max(2, s * 0.05); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(s * 0.26, -s * 0.36); ctx.quadraticCurveTo(s * 0.16, -s * 0.28, s * 0.1, -s * 0.13); ctx.stroke(); ctx.lineCap = 'butt';
      ctx.fillStyle = '#2a1d14'; ctx.beginPath(); ctx.arc(s * 0.465, -s * 0.15, s * 0.015, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = f;
      limb(ctx, s, [[0.2, 0.05], [0.23, 0.21], [0.22, 0.4]], 0.06, 'hoof');
      limb(ctx, s, [[-0.16, 0.04], [-0.2, 0.21], [-0.16, 0.4]], 0.07, 'hoof');
      eye(ctx, s, 0.35, -0.27);
    },
    // a dog-like hunter (Hyaenodon, the wolf, the dire wolf): pointed ears, a long snout with teeth, a deep chest on
    // long legs, a bushy tail
    canid(ctx, s) {
      const f = ctx.fillStyle;
      limb(ctx, s, [[0.15, 0.02], [0.17, 0.2], [0.18, 0.36]], 0.06, 'claw', true);
      limb(ctx, s, [[-0.2, 0.0], [-0.27, 0.18], [-0.22, 0.36]], 0.07, 'claw', true);
      ctx.beginPath(); ctx.moveTo(-s * 0.26, -s * 0.06); ctx.quadraticCurveTo(-s * 0.44, -s * 0.02, -s * 0.47, s * 0.2); ctx.quadraticCurveTo(-s * 0.36, s * 0.12, -s * 0.26, s * 0.04); ctx.closePath(); body(ctx, s);
      ctx.beginPath(); ctx.moveTo(s * 0.18, -s * 0.1); ctx.quadraticCurveTo(-s * 0.04, -s * 0.16, -s * 0.28, -s * 0.06); ctx.quadraticCurveTo(-s * 0.32, s * 0.08, -s * 0.18, s * 0.08);
      ctx.quadraticCurveTo(0, s * 0.1, s * 0.16, s * 0.12); ctx.quadraticCurveTo(s * 0.24, s * 0.04, s * 0.18, -s * 0.1); ctx.closePath(); body(ctx, s);
      ctx.beginPath(); ctx.moveTo(s * 0.12, -s * 0.08); ctx.quadraticCurveTo(s * 0.2, -s * 0.22, s * 0.3, -s * 0.23); ctx.quadraticCurveTo(s * 0.36, -s * 0.22, s * 0.38, -s * 0.18); ctx.lineTo(s * 0.5, -s * 0.13);
      ctx.lineTo(s * 0.49, -s * 0.08); ctx.lineTo(s * 0.34, -s * 0.06); ctx.quadraticCurveTo(s * 0.26, s * 0.0, s * 0.2, s * 0.06); ctx.closePath(); body(ctx, s);
      ear(ctx, s, 0.25, -0.21, 0.26, -0.35, 0.32, -0.22);
      ctx.lineWidth = Math.max(0.8, s * 0.014); ctx.beginPath(); ctx.moveTo(s * 0.49, -s * 0.1); ctx.lineTo(s * 0.36, -s * 0.09); ctx.stroke();
      teeth(ctx, s, 0.39, 0.48, -0.1, 3, 1, 0.02);
      ctx.fillStyle = '#2a1d14'; ctx.beginPath(); ctx.arc(s * 0.495, -s * 0.13, s * 0.02, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = f;
      limb(ctx, s, [[0.18, 0.04], [0.21, 0.2], [0.22, 0.38]], 0.06, 'claw');
      limb(ctx, s, [[-0.15, 0.02], [-0.22, 0.2], [-0.17, 0.38]], 0.07, 'claw');
      eye(ctx, s, 0.33, -0.17);
    },
    // the woolly rhinoceros: a heavy low body with a hump over the shoulders, long shaggy hair, the head held low with a
    // long front horn and a shorter one behind it, short pillar legs
    rhino(ctx, s) {
      const f = ctx.fillStyle;
      pillar(ctx, s, 0.12, 0.04, 0.34, 0.1); pillar(ctx, s, -0.24, 0.04, 0.34, 0.11);
      ctx.fillStyle = 'rgba(20,20,30,0.25)'; ctx.fillRect(0.07 * s, 0.1 * s, 0.11 * s, 0.24 * s); ctx.fillRect(-0.29 * s, 0.1 * s, 0.12 * s, 0.24 * s); ctx.fillStyle = f;
      ctx.beginPath(); ctx.moveTo(s * 0.24, -s * 0.02); ctx.quadraticCurveTo(s * 0.16, -s * 0.24, -s * 0.02, -s * 0.2); ctx.quadraticCurveTo(-s * 0.3, -s * 0.18, -s * 0.38, -s * 0.04);
      ctx.quadraticCurveTo(-s * 0.42, s * 0.12, -s * 0.28, s * 0.18); ctx.lineTo(s * 0.14, s * 0.2); ctx.quadraticCurveTo(s * 0.26, s * 0.14, s * 0.24, -s * 0.02); ctx.closePath(); body(ctx, s);
      ctx.beginPath(); ctx.moveTo(s * 0.16, -s * 0.12); ctx.quadraticCurveTo(s * 0.3, -s * 0.1, s * 0.4, 0); ctx.lineTo(s * 0.48, s * 0.12); ctx.lineTo(s * 0.44, s * 0.18);
      ctx.quadraticCurveTo(s * 0.32, s * 0.18, s * 0.2, s * 0.14); ctx.closePath(); body(ctx, s);
      ctx.fillStyle = '#e8dcc0';
      ctx.beginPath(); ctx.moveTo(s * 0.4, s * 0.06); ctx.quadraticCurveTo(s * 0.44, -s * 0.06, s * 0.4, -s * 0.2); ctx.quadraticCurveTo(s * 0.5, -s * 0.06, s * 0.47, s * 0.09); ctx.closePath(); thin(ctx, s);
      ctx.beginPath(); ctx.moveTo(s * 0.32, s * 0.0); ctx.lineTo(s * 0.32, -s * 0.1); ctx.lineTo(s * 0.37, s * 0.02); ctx.closePath(); thin(ctx, s);
      ctx.fillStyle = f; ear(ctx, s, 0.18, -0.1, 0.17, -0.2, 0.22, -0.11);
      shag(ctx, s, [[-0.3, 0.16], [-0.2, 0.19], [-0.1, 0.2], [0.0, 0.2], [0.1, 0.2], [0.22, 0.14], [0.28, 0.17]], 0.06);
      shag(ctx, s, [[-0.2, -0.14], [-0.08, -0.16], [0.04, -0.18], [0.14, -0.16]], 0.05);
      ctx.fillStyle = f; pillar(ctx, s, 0.17, 0.08, 0.37, 0.1); pillar(ctx, s, -0.19, 0.08, 0.37, 0.11);
      eye(ctx, s, 0.3, 0.06);
    },
    // Paraceratherium, the biggest land mammal ever: a hornless rhino as tall as a giraffe's head, on long pillar legs,
    // with a long neck to reach the leaves of trees (TALL: its head reaches above the box)
    paraceratherium(ctx, s) {
      const f = ctx.fillStyle;
      pillar(ctx, s, 0.1, 0.0, 0.44, 0.12); pillar(ctx, s, -0.24, 0.0, 0.44, 0.13);
      ctx.fillStyle = 'rgba(20,20,30,0.25)'; ctx.fillRect(0.04 * s, 0.06 * s, 0.13 * s, 0.38 * s); ctx.fillRect(-0.31 * s, 0.06 * s, 0.14 * s, 0.38 * s); ctx.fillStyle = f;
      ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1.4, s * 0.025); ctx.beginPath(); ctx.moveTo(-s * 0.4, -s * 0.16); ctx.quadraticCurveTo(-s * 0.47, -s * 0.04, -s * 0.45, s * 0.08); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(s * 0.24, -s * 0.1); ctx.quadraticCurveTo(s * 0.18, -s * 0.38, -s * 0.06, -s * 0.34); ctx.quadraticCurveTo(-s * 0.36, -s * 0.3, -s * 0.42, -s * 0.12);
      ctx.quadraticCurveTo(-s * 0.44, s * 0.1, -s * 0.26, s * 0.12); ctx.lineTo(s * 0.12, s * 0.12); ctx.quadraticCurveTo(s * 0.28, s * 0.08, s * 0.24, -s * 0.1); ctx.closePath(); body(ctx, s);
      ctx.beginPath(); ctx.moveTo(s * 0.02, -s * 0.3); ctx.quadraticCurveTo(s * 0.12, -s * 0.5, s * 0.22, -s * 0.58); ctx.quadraticCurveTo(s * 0.28, -s * 0.66, s * 0.38, -s * 0.64);
      ctx.lineTo(s * 0.49, -s * 0.52); ctx.quadraticCurveTo(s * 0.51, -s * 0.44, s * 0.44, -s * 0.43); ctx.lineTo(s * 0.36, -s * 0.46); ctx.quadraticCurveTo(s * 0.3, -s * 0.3, s * 0.26, -s * 0.04); ctx.closePath(); body(ctx, s);
      ear(ctx, s, 0.27, -0.62, 0.25, -0.72, 0.31, -0.64);
      ctx.strokeStyle = 'rgba(30,40,60,0.4)'; ctx.lineWidth = Math.max(1, s * 0.014);
      for (const [x, y] of [[0.12, -0.36], [0.16, -0.46]]) { ctx.beginPath(); ctx.moveTo(x * s, y * s); ctx.lineTo((x + 0.1) * s, (y + 0.02) * s); ctx.stroke(); }
      for (const x of [-0.3, -0.18, -0.06]) { ctx.beginPath(); ctx.moveTo(x * s, -s * 0.2); ctx.quadraticCurveTo((x + 0.02) * s, -s * 0.06, x * s, s * 0.06); ctx.stroke(); }
      ctx.lineWidth = Math.max(1, s * 0.018); ctx.strokeStyle = OUT; ctx.beginPath(); ctx.moveTo(s * 0.49, -s * 0.5); ctx.quadraticCurveTo(s * 0.51, -s * 0.47, s * 0.46, -s * 0.45); ctx.stroke();
      ctx.fillStyle = f; pillar(ctx, s, 0.16, 0.04, 0.46, 0.12); pillar(ctx, s, -0.18, 0.04, 0.46, 0.13);
      eye(ctx, s, 0.36, -0.56);
    },
    // the woolly mammoth: a high domed head, small furry ears, long tusks curving up and in, a trunk, a hump over the
    // shoulders and a back sloping down, long brown hair (TALL: the dome rises above the box)
    proboscid(ctx, s) {
      const f = ctx.fillStyle;
      pillar(ctx, s, 0.12, 0.0, 0.44, 0.11); pillar(ctx, s, -0.22, 0.0, 0.44, 0.11);
      ctx.fillStyle = 'rgba(20,20,30,0.25)'; ctx.fillRect(0.07 * s, 0.06 * s, 0.12 * s, 0.38 * s); ctx.fillRect(-0.27 * s, 0.06 * s, 0.12 * s, 0.38 * s); ctx.fillStyle = f;
      ctx.beginPath(); ctx.moveTo(s * 0.22, -s * 0.2); ctx.quadraticCurveTo(s * 0.14, -s * 0.5, -s * 0.06, -s * 0.44); ctx.quadraticCurveTo(-s * 0.3, -s * 0.34, -s * 0.38, -s * 0.16);
      ctx.quadraticCurveTo(-s * 0.44, s * 0.08, -s * 0.3, s * 0.18); ctx.lineTo(s * 0.14, s * 0.2); ctx.quadraticCurveTo(s * 0.26, s * 0.1, s * 0.22, -s * 0.2); ctx.closePath(); body(ctx, s);
      ctx.beginPath(); ctx.moveTo(s * 0.06, -s * 0.38); ctx.quadraticCurveTo(s * 0.14, -s * 0.66, s * 0.3, -s * 0.6); ctx.quadraticCurveTo(s * 0.42, -s * 0.52, s * 0.42, -s * 0.34);
      ctx.quadraticCurveTo(s * 0.46, -s * 0.12, s * 0.42, s * 0.1); ctx.quadraticCurveTo(s * 0.42, s * 0.24, s * 0.48, s * 0.3); ctx.lineTo(s * 0.44, s * 0.34); ctx.quadraticCurveTo(s * 0.34, s * 0.26, s * 0.34, s * 0.06);
      ctx.quadraticCurveTo(s * 0.32, -s * 0.06, s * 0.22, -s * 0.06); ctx.quadraticCurveTo(s * 0.14, -s * 0.12, s * 0.06, -s * 0.38); ctx.closePath(); body(ctx, s);
      ctx.fillStyle = 'rgba(30,20,12,0.28)'; ctx.beginPath(); ctx.ellipse(s * 0.18, -s * 0.32, s * 0.06, s * 0.08, -0.3, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = f;
      ctx.beginPath(); ctx.ellipse(s * 0.18, -s * 0.32, s * 0.06, s * 0.08, -0.3, 0, Math.PI * 2); thin(ctx, s);
      ctx.fillStyle = '#f2ead8';
      ctx.beginPath(); ctx.moveTo(s * 0.34, -s * 0.12); ctx.quadraticCurveTo(s * 0.5, s * 0.18, s * 0.26, s * 0.16); ctx.quadraticCurveTo(s * 0.18, s * 0.12, s * 0.2, s * 0.06);
      ctx.quadraticCurveTo(s * 0.26, s * 0.1, s * 0.32, s * 0.08); ctx.quadraticCurveTo(s * 0.4, s * 0.04, s * 0.3, -s * 0.1); ctx.closePath(); thin(ctx, s);
      shag(ctx, s, [[-0.34, 0.12], [-0.24, 0.18], [-0.12, 0.2], [0.0, 0.2], [0.12, 0.2], [0.22, 0.04], [0.26, 0.12]], 0.08);
      shag(ctx, s, [[-0.28, -0.24], [-0.16, -0.34], [-0.02, -0.4], [0.1, -0.5], [0.24, -0.58]], 0.06);
      ctx.fillStyle = f; pillar(ctx, s, 0.17, 0.06, 0.46, 0.11); pillar(ctx, s, -0.17, 0.06, 0.46, 0.11);
      shag(ctx, s, [[0.14, 0.4], [0.2, 0.4], [-0.2, 0.4], [-0.14, 0.4]], 0.04);
      eye(ctx, s, 0.33, -0.3);
    },
    // Darwinius ("Ida"), an early primate like a lemur: it sits on a branch, holding on with grasping hands, big eyes
    // facing forward, a short face, a very long tail hanging down
    primate(ctx, s) {
      const f = ctx.fillStyle;
      bough(ctx, s, -0.48, 0.24, 0, 0.18, 0.48, 0.26, 0.07);
      ctx.fillStyle = f;
      tailLine(ctx, s, -0.14, 0.14, -0.36, 0.3, -0.3, 0.48, 0.05);
      ctx.beginPath(); ctx.ellipse(-s * 0.04, s * 0.02, s * 0.15, s * 0.2, 0.3, 0, Math.PI * 2); body(ctx, s);
      limb(ctx, s, [[0.04, -0.06], [0.16, 0.06], [0.2, 0.18]], 0.06);
      limb(ctx, s, [[-0.06, 0.14], [0.06, 0.18], [0.04, 0.22]], 0.07);
      ctx.beginPath(); ctx.arc(s * 0.12, -s * 0.2, s * 0.13, 0, Math.PI * 2); body(ctx, s);
      ear(ctx, s, 0.02, -0.28, 0.0, -0.38, 0.08, -0.31);
      ctx.beginPath(); ctx.ellipse(s * 0.24, -s * 0.15, s * 0.07, s * 0.05, 0.2, 0, Math.PI * 2); body(ctx, s);
      ctx.fillStyle = '#ffd36a';
      for (const x of [0.13, 0.22]) { ctx.beginPath(); ctx.arc(x * s, -s * 0.23, s * 0.045, 0, Math.PI * 2); thin(ctx, s); }
      for (const x of [0.14, 0.23]) eye(ctx, s, x, -0.23);
      ctx.fillStyle = '#2a1d14'; ctx.beginPath(); ctx.arc(s * 0.3, -s * 0.15, s * 0.015, 0, Math.PI * 2); ctx.fill();
    },
    // a deer (the reindeer, the giant deer Megaloceros): wide branching antlers, a long neck, a short tail, slim legs
    // with hooves, a pale ruff of hair on the throat
    deer(ctx, s) {
      const f = ctx.fillStyle;
      limb(ctx, s, [[0.14, 0.06], [0.17, 0.22], [0.15, 0.4]], 0.055, 'hoof', true);
      limb(ctx, s, [[-0.2, 0.04], [-0.26, 0.22], [-0.21, 0.4]], 0.065, 'hoof', true);
      ctx.beginPath(); ctx.ellipse(-s * 0.04, s * 0.0, s * 0.26, s * 0.12, 0, 0, Math.PI * 2); body(ctx, s);
      ctx.fillStyle = '#f2ead8'; ctx.beginPath(); ctx.ellipse(-s * 0.29, -s * 0.04, s * 0.04, s * 0.05, 0, 0, Math.PI * 2); thin(ctx, s); ctx.fillStyle = f;
      ctx.beginPath(); ctx.moveTo(s * 0.1, -s * 0.08); ctx.quadraticCurveTo(s * 0.16, -s * 0.22, s * 0.24, -s * 0.24); ctx.lineTo(s * 0.32, -s * 0.24); ctx.lineTo(s * 0.44, -s * 0.12);
      ctx.lineTo(s * 0.42, -s * 0.08); ctx.lineTo(s * 0.32, -s * 0.1); ctx.quadraticCurveTo(s * 0.24, -s * 0.02, s * 0.2, s * 0.08); ctx.closePath(); body(ctx, s);
      ctx.fillStyle = '#f2ead8'; ctx.beginPath(); ctx.moveTo(s * 0.2, -s * 0.1); ctx.quadraticCurveTo(s * 0.26, -s * 0.02, s * 0.2, s * 0.06); ctx.quadraticCurveTo(s * 0.16, -s * 0.02, s * 0.2, -s * 0.1); ctx.closePath(); ctx.fill();
      ctx.fillStyle = f; ear(ctx, s, 0.22, -0.22, 0.14, -0.28, 0.23, -0.18);
      ctx.strokeStyle = OUT; ctx.lineCap = 'round';
      const antler = (w, c) => {
        ctx.strokeStyle = c; ctx.lineWidth = w;
        ctx.beginPath(); ctx.moveTo(s * 0.26, -s * 0.24); ctx.quadraticCurveTo(s * 0.16, -s * 0.36, s * 0.04, -s * 0.44); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(s * 0.27, -s * 0.24); ctx.quadraticCurveTo(s * 0.32, -s * 0.38, s * 0.26, -s * 0.48); ctx.stroke();
        for (const [x0, y0, x1, y1] of [[0.18, -0.35, 0.2, -0.46], [0.1, -0.4, 0.1, -0.49], [0.04, -0.44, -0.04, -0.44], [0.3, -0.36, 0.38, -0.42], [0.28, -0.44, 0.34, -0.5], [0.27, -0.27, 0.36, -0.3]]) {
          ctx.beginPath(); ctx.moveTo(x0 * s, y0 * s); ctx.lineTo(x1 * s, y1 * s); ctx.stroke();
        }
      };
      antler(Math.max(3, s * 0.045), OUT); antler(Math.max(1.2, s * 0.045 - Math.max(2, s * 0.03)), '#e8dcc0');
      ctx.lineCap = 'butt';
      ctx.fillStyle = '#2a1d14'; ctx.beginPath(); ctx.arc(s * 0.435, -s * 0.11, s * 0.018, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = f;
      limb(ctx, s, [[0.18, 0.06], [0.21, 0.23], [0.2, 0.42]], 0.055, 'hoof');
      limb(ctx, s, [[-0.16, 0.06], [-0.2, 0.23], [-0.16, 0.42]], 0.065, 'hoof');
      eye(ctx, s, 0.32, -0.18);
    },
    // a wild ox (the musk ox, the steppe bison): a big hump over the shoulders, a low head with short curved horns and a
    // beard, a thick coat of long hair, short legs with hooves
    bovid(ctx, s) {
      const f = ctx.fillStyle;
      limb(ctx, s, [[0.12, 0.08], [0.14, 0.22], [0.13, 0.38]], 0.07, 'hoof', true);
      limb(ctx, s, [[-0.22, 0.06], [-0.26, 0.22], [-0.22, 0.38]], 0.075, 'hoof', true);
      ctx.beginPath(); ctx.moveTo(s * 0.22, s * 0.0); ctx.quadraticCurveTo(s * 0.18, -s * 0.34, -s * 0.04, -s * 0.24); ctx.quadraticCurveTo(-s * 0.26, -s * 0.14, -s * 0.34, -s * 0.08);
      ctx.quadraticCurveTo(-s * 0.42, s * 0.06, -s * 0.32, s * 0.16); ctx.lineTo(s * 0.12, s * 0.2); ctx.quadraticCurveTo(s * 0.24, s * 0.16, s * 0.22, s * 0.0); ctx.closePath(); body(ctx, s);
      ctx.fillStyle = 'rgba(40,25,15,0.3)'; ctx.beginPath(); ctx.moveTo(s * 0.22, s * 0.0); ctx.quadraticCurveTo(s * 0.18, -s * 0.34, -s * 0.04, -s * 0.24); ctx.quadraticCurveTo(s * 0.04, -s * 0.06, s * 0.1, s * 0.18); ctx.lineTo(s * 0.12, s * 0.2); ctx.quadraticCurveTo(s * 0.24, s * 0.16, s * 0.22, s * 0.0); ctx.closePath(); ctx.fill(); ctx.fillStyle = f;
      ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1.4, s * 0.025); ctx.beginPath(); ctx.moveTo(-s * 0.34, -s * 0.04); ctx.quadraticCurveTo(-s * 0.42, s * 0.02, -s * 0.4, s * 0.12); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(s * 0.18, -s * 0.14); ctx.quadraticCurveTo(s * 0.32, -s * 0.14, s * 0.38, -s * 0.04); ctx.lineTo(s * 0.44, s * 0.08); ctx.lineTo(s * 0.4, s * 0.14);
      ctx.quadraticCurveTo(s * 0.3, s * 0.16, s * 0.2, s * 0.1); ctx.closePath(); body(ctx, s);
      ctx.fillStyle = '#4a3222'; ctx.beginPath(); ctx.moveTo(s * 0.26, s * 0.12); ctx.quadraticCurveTo(s * 0.3, s * 0.28, s * 0.36, s * 0.14); ctx.closePath(); thin(ctx, s);
      ctx.fillStyle = '#e8dcc0'; ctx.beginPath(); ctx.moveTo(s * 0.24, -s * 0.14); ctx.quadraticCurveTo(s * 0.2, -s * 0.26, s * 0.3, -s * 0.24); ctx.quadraticCurveTo(s * 0.24, -s * 0.2, s * 0.29, -s * 0.12); ctx.closePath(); thin(ctx, s);
      shag(ctx, s, [[-0.3, 0.14], [-0.2, 0.18], [-0.1, 0.19], [0.0, 0.2], [0.08, 0.2], [0.16, 0.18]], 0.07);
      ctx.fillStyle = f;
      limb(ctx, s, [[0.16, 0.1], [0.18, 0.24], [0.17, 0.4]], 0.07, 'hoof');
      limb(ctx, s, [[-0.18, 0.08], [-0.22, 0.24], [-0.18, 0.4]], 0.075, 'hoof');
      eye(ctx, s, 0.31, -0.06);
    },
    // the cave bear: a huge heavy body on thick legs with long claws, a high domed forehead, small round ears, a short
    // snout, a stub of a tail
    bear(ctx, s) {
      const f = ctx.fillStyle;
      limb(ctx, s, [[0.14, 0.04], [0.16, 0.34]], 0.11, 'claw', true);
      limb(ctx, s, [[-0.22, 0.02], [-0.24, 0.34]], 0.12, 'claw', true);
      ctx.beginPath(); ctx.moveTo(s * 0.22, s * 0.0); ctx.quadraticCurveTo(s * 0.16, -s * 0.28, -s * 0.06, -s * 0.24); ctx.quadraticCurveTo(-s * 0.32, -s * 0.22, -s * 0.38, -s * 0.06);
      ctx.quadraticCurveTo(-s * 0.42, s * 0.12, -s * 0.28, s * 0.16); ctx.lineTo(s * 0.12, s * 0.18); ctx.quadraticCurveTo(s * 0.26, s * 0.14, s * 0.22, s * 0.0); ctx.closePath(); body(ctx, s);
      ctx.beginPath(); ctx.moveTo(s * 0.14, -s * 0.14); ctx.quadraticCurveTo(s * 0.22, -s * 0.28, s * 0.32, -s * 0.24); ctx.quadraticCurveTo(s * 0.38, -s * 0.18, s * 0.42, -s * 0.12);
      ctx.lineTo(s * 0.48, -s * 0.08); ctx.quadraticCurveTo(s * 0.48, -s * 0.0, s * 0.42, s * 0.0); ctx.quadraticCurveTo(s * 0.3, s * 0.04, s * 0.2, s * 0.06); ctx.closePath(); body(ctx, s);
      ctx.beginPath(); ctx.arc(s * 0.24, -s * 0.24, s * 0.04, 0, Math.PI * 2); body(ctx, s);
      ctx.fillStyle = '#2a1d14'; ctx.beginPath(); ctx.arc(s * 0.475, -s * 0.07, s * 0.022, 0, Math.PI * 2); ctx.fill();
      shag(ctx, s, [[-0.28, 0.14], [-0.16, 0.16], [-0.04, 0.17], [0.06, 0.17]], 0.05);
      ctx.fillStyle = f;
      limb(ctx, s, [[0.18, 0.06], [0.2, 0.36]], 0.11, 'claw');
      limb(ctx, s, [[-0.17, 0.04], [-0.18, 0.36]], 0.12, 'claw');
      eye(ctx, s, 0.36, -0.14);
    },
    // Megatherium, the giant ground sloth: big as an elephant, it stands up on its hind legs and a thick tail to pull
    // down branches with huge curved claws; a small head, shaggy fur
    sloth(ctx, s) {
      const f = ctx.fillStyle;
      ctx.beginPath(); ctx.moveTo(-s * 0.14, s * 0.14); ctx.quadraticCurveTo(-s * 0.34, s * 0.26, -s * 0.42, s * 0.42); ctx.lineTo(-s * 0.24, s * 0.42); ctx.quadraticCurveTo(-s * 0.12, s * 0.3, -s * 0.02, s * 0.22); ctx.closePath(); body(ctx, s);
      limb(ctx, s, [[-0.08, 0.2], [-0.02, 0.32], [-0.04, 0.42]], 0.11, 'claw', true);
      ctx.beginPath(); ctx.moveTo(s * 0.06, -s * 0.36); ctx.quadraticCurveTo(s * 0.22, -s * 0.26, s * 0.18, s * 0.0); ctx.quadraticCurveTo(s * 0.16, s * 0.3, -s * 0.04, s * 0.32);
      ctx.quadraticCurveTo(-s * 0.24, s * 0.3, -s * 0.22, s * 0.04); ctx.quadraticCurveTo(-s * 0.18, -s * 0.24, s * 0.06, -s * 0.36); ctx.closePath(); body(ctx, s);
      shag(ctx, s, [[-0.2, 0.06], [-0.2, 0.16], [-0.16, 0.24], [-0.08, 0.28], [0.14, 0.14], [0.16, 0.04]], 0.06);
      limb(ctx, s, [[0.04, 0.22], [0.1, 0.32], [0.08, 0.42]], 0.12, 'claw');
      ctx.beginPath(); ctx.moveTo(s * 0.06, -s * 0.34); ctx.quadraticCurveTo(s * 0.12, -s * 0.44, s * 0.22, -s * 0.44); ctx.lineTo(s * 0.3, -s * 0.38); ctx.lineTo(s * 0.28, -s * 0.33);
      ctx.quadraticCurveTo(s * 0.16, -s * 0.28, s * 0.12, -s * 0.26); ctx.closePath(); body(ctx, s);
      limb(ctx, s, [[0.1, -0.2], [0.24, -0.16], [0.34, -0.3]], 0.08);
      ctx.strokeStyle = '#f2ead8'; ctx.lineWidth = Math.max(1.4, s * 0.025); ctx.lineCap = 'round';
      for (const k of [0, 1, 2]) { ctx.beginPath(); ctx.moveTo((0.33 + k * 0.025) * s, (-0.31 + k * 0.01) * s); ctx.quadraticCurveTo((0.38 + k * 0.025) * s, (-0.4 + k * 0.01) * s, (0.36 + k * 0.025) * s, (-0.46 + k * 0.02) * s); ctx.stroke(); }
      ctx.lineCap = 'butt';
      eye(ctx, s, 0.2, -0.39);
    },
    // Glyptodon, an armadillo as big as a small car: a high domed shell of bony plates (hexagons), a small head with a
    // bony cap, short thick legs and a tail in bony rings
    glyptodont(ctx, s) {
      const f = ctx.fillStyle;
      ctx.beginPath(); ctx.moveTo(-s * 0.32, s * 0.12); ctx.lineTo(-s * 0.48, s * 0.16); ctx.lineTo(-s * 0.46, s * 0.24); ctx.lineTo(-s * 0.3, s * 0.22); ctx.closePath(); body(ctx, s);
      ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(0.8, s * 0.014); for (const x of [-0.36, -0.42]) { ctx.beginPath(); ctx.moveTo(x * s, s * 0.14); ctx.lineTo(x * s, s * 0.23); ctx.stroke(); }
      pillar(ctx, s, 0.2, 0.18, 0.36, 0.09); pillar(ctx, s, -0.22, 0.18, 0.36, 0.1);
      ctx.beginPath(); ctx.moveTo(s * 0.24, s * 0.06); ctx.lineTo(s * 0.38, s * 0.06); ctx.quadraticCurveTo(s * 0.47, s * 0.08, s * 0.46, s * 0.18); ctx.quadraticCurveTo(s * 0.4, s * 0.24, s * 0.26, s * 0.22); ctx.closePath(); body(ctx, s);
      ctx.fillStyle = 'rgba(30,20,12,0.3)'; ctx.beginPath(); ctx.ellipse(s * 0.34, s * 0.07, s * 0.07, s * 0.03, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = f;
      const dome = () => { ctx.beginPath(); ctx.moveTo(-s * 0.36, s * 0.24); ctx.quadraticCurveTo(-s * 0.38, -s * 0.34, s * 0.0, -s * 0.34); ctx.quadraticCurveTo(s * 0.36, -s * 0.34, s * 0.32, s * 0.24); ctx.closePath(); };
      dome(); body(ctx, s);
      ctx.save(); dome(); ctx.clip();
      ctx.strokeStyle = 'rgba(40,30,20,0.55)'; ctx.lineWidth = Math.max(0.8, s * 0.014);
      for (let r = 0; r < 6; r++) for (let c = -5; c <= 5; c++) {
        const cx = (c * 0.1 + (r % 2) * 0.05) * s, cy = (-0.3 + r * 0.09) * s, rr = 0.045 * s;
        ctx.beginPath(); for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3; ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.9); } ctx.closePath(); ctx.stroke();
      }
      ctx.restore();
      ctx.fillStyle = 'rgba(30,20,12,0.25)'; ctx.fillRect(-0.36 * s, 0.17 * s, 0.68 * s, 0.07 * s); ctx.fillStyle = f;
      dome(); ctx.lineWidth = Math.max(1.2, s * 0.05); ctx.strokeStyle = OUT; ctx.stroke();
      pillar(ctx, s, 0.24, 0.2, 0.38, 0.09); pillar(ctx, s, -0.18, 0.2, 0.38, 0.1);
      eye(ctx, s, 0.39, 0.13);
    },
    // a big cat with sabre teeth (Smilodon, Homotherium, the cave lion; the Great Smilodon as the Master): a strong
    // body with a short tail, thick front legs, a broad head with small round ears and long sabre canines (drawn × 1.25
    // as a boss: it keeps inside ± 0.4)
    cat(ctx, s) {
      const f = ctx.fillStyle;
      limb(ctx, s, [[0.14, 0.02], [0.17, 0.16], [0.16, 0.3]], 0.085, 'claw', true);
      limb(ctx, s, [[-0.24, 0.0], [-0.31, 0.14], [-0.26, 0.3]], 0.085, 'claw', true);
      tailLine(ctx, s, -0.32, -0.06, -0.46, -0.04, -0.47, 0.16, 0.045);
      ctx.fillStyle = f;
      ctx.beginPath(); ctx.moveTo(s * 0.22, -s * 0.04); ctx.quadraticCurveTo(s * 0.14, -s * 0.18, -s * 0.06, -s * 0.13); ctx.quadraticCurveTo(-s * 0.3, -s * 0.12, -s * 0.36, -s * 0.04);
      ctx.quadraticCurveTo(-s * 0.38, s * 0.08, -s * 0.24, s * 0.1); ctx.lineTo(s * 0.12, s * 0.12); ctx.quadraticCurveTo(s * 0.26, s * 0.1, s * 0.22, -s * 0.04); ctx.closePath(); body(ctx, s);
      ctx.fillStyle = 'rgba(30,20,12,0.22)'; for (const x of [-0.24, -0.14, -0.04]) { ctx.beginPath(); ctx.ellipse(x * s, -s * 0.05, s * 0.025, s * 0.012, 0, 0, Math.PI * 2); ctx.fill(); } ctx.fillStyle = f;
      ctx.beginPath(); ctx.arc(s * 0.29, -s * 0.12, s * 0.12, 0, Math.PI * 2); body(ctx, s);
      ctx.beginPath(); ctx.ellipse(s * 0.39, -s * 0.07, s * 0.07, s * 0.055, 0, 0, Math.PI * 2); body(ctx, s);
      for (const x of [0.22, 0.3]) { ctx.beginPath(); ctx.arc(x * s, -s * 0.23, s * 0.035, 0, Math.PI * 2); body(ctx, s); }
      ctx.fillStyle = '#f2ead8'; ctx.beginPath(); ctx.moveTo(s * 0.38, -s * 0.04); ctx.quadraticCurveTo(s * 0.4, s * 0.06, s * 0.36, s * 0.14); ctx.lineTo(s * 0.34, -s * 0.03); ctx.closePath(); thin(ctx, s);
      ctx.fillStyle = '#2a1d14'; ctx.beginPath(); ctx.arc(s * 0.45, -s * 0.09, s * 0.02, 0, Math.PI * 2); ctx.fill();
      whiskers(ctx, s, 0.42, -0.06);
      ctx.fillStyle = f;
      limb(ctx, s, [[0.17, 0.04], [0.2, 0.18], [0.19, 0.32]], 0.085, 'claw');
      limb(ctx, s, [[-0.2, 0.02], [-0.26, 0.16], [-0.22, 0.32]], 0.085, 'claw');
      ctx.fillStyle = '#ffd36a'; ctx.beginPath(); ctx.ellipse(s * 0.33, -s * 0.15, s * 0.028, s * 0.02, 0, 0, Math.PI * 2); thin(ctx, s);
      eye(ctx, s, 0.335, -0.15);
    }
  };
  Object.assign(SHAPES, CH6_ANIMALS);

  const CH6_LINES = {
    // a penguin (the giant penguin Kumimanu, the emperor penguin) standing up: a black back and head, a white belly, a
    // golden patch at the neck, short flippers, a sharp bill, pink feet
    penguin(ctx, s) {
      const f = ctx.fillStyle;
      ctx.fillStyle = '#e0907a'; for (const x of [-0.08, 0.08]) { ctx.beginPath(); ctx.ellipse(x * s, s * 0.43, s * 0.07, s * 0.03, 0, 0, Math.PI * 2); thin(ctx, s); }
      ctx.fillStyle = '#2b2d36';
      ctx.beginPath(); ctx.moveTo(s * 0.02, -s * 0.44); ctx.quadraticCurveTo(s * 0.16, -s * 0.44, s * 0.16, -s * 0.3); ctx.quadraticCurveTo(s * 0.26, -s * 0.06, s * 0.2, s * 0.24);
      ctx.quadraticCurveTo(s * 0.12, s * 0.44, -s * 0.04, s * 0.42); ctx.quadraticCurveTo(-s * 0.22, s * 0.38, -s * 0.22, s * 0.14); ctx.quadraticCurveTo(-s * 0.22, -s * 0.16, -s * 0.1, -s * 0.32);
      ctx.quadraticCurveTo(-s * 0.06, -s * 0.44, s * 0.02, -s * 0.44); ctx.closePath(); body(ctx, s);
      ctx.fillStyle = '#f5f3ee'; ctx.beginPath(); ctx.moveTo(s * 0.12, -s * 0.24); ctx.quadraticCurveTo(s * 0.24, -s * 0.02, s * 0.17, s * 0.24); ctx.quadraticCurveTo(s * 0.1, s * 0.38, -s * 0.02, s * 0.36);
      ctx.quadraticCurveTo(-s * 0.04, s * 0.0, s * 0.12, -s * 0.24); ctx.closePath(); ctx.fill();
      ctx.fillStyle = f; ctx.beginPath(); ctx.moveTo(s * 0.1, -s * 0.26); ctx.quadraticCurveTo(s * 0.18, -s * 0.18, s * 0.17, -s * 0.08); ctx.quadraticCurveTo(s * 0.1, -s * 0.14, s * 0.06, -s * 0.24); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#2b2d36'; ctx.beginPath(); ctx.moveTo(-s * 0.12, -s * 0.12); ctx.quadraticCurveTo(-s * 0.3, s * 0.06, -s * 0.24, s * 0.22); ctx.quadraticCurveTo(-s * 0.16, s * 0.06, -s * 0.06, -s * 0.06); ctx.closePath(); thin(ctx, s);
      ctx.fillStyle = f; ctx.beginPath(); ctx.moveTo(s * 0.14, -s * 0.36); ctx.lineTo(s * 0.34, -s * 0.3); ctx.lineTo(s * 0.14, -s * 0.31); ctx.closePath(); thin(ctx, s);
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(s * 0.07, -s * 0.36, s * 0.03, 0, Math.PI * 2); ctx.fill();
      eye(ctx, s, 0.075, -0.36);
    },
    // a tortoise (Stupendemys in the river, the Aldabra giant tortoise): a high domed shell of plates with rings, thick
    // legs like an elephant's, a wrinkled head on a long neck
    tortoise(ctx, s) {
      const f = ctx.fillStyle;
      ctx.fillStyle = '#9a9a86';
      pillar(ctx, s, 0.18, 0.08, 0.34, 0.1); pillar(ctx, s, -0.2, 0.08, 0.34, 0.11);
      ctx.beginPath(); ctx.moveTo(s * 0.2, s * 0.08); ctx.quadraticCurveTo(s * 0.3, -s * 0.16, s * 0.4, -s * 0.14); ctx.quadraticCurveTo(s * 0.5, -s * 0.12, s * 0.48, -s * 0.04);
      ctx.quadraticCurveTo(s * 0.44, s * 0.02, s * 0.36, s * 0.0); ctx.quadraticCurveTo(s * 0.3, s * 0.08, s * 0.28, s * 0.14); ctx.closePath(); body(ctx, s);
      eye(ctx, s, 0.41, -0.1);
      ctx.fillStyle = f;
      const dome = () => { ctx.beginPath(); ctx.moveTo(-s * 0.4, s * 0.16); ctx.quadraticCurveTo(-s * 0.4, -s * 0.32, s * 0.0, -s * 0.32); ctx.quadraticCurveTo(s * 0.36, -s * 0.32, s * 0.34, s * 0.16); ctx.closePath(); };
      dome(); body(ctx, s);
      ctx.strokeStyle = 'rgba(40,30,20,0.6)'; ctx.lineWidth = Math.max(1, s * 0.018);
      for (const [x, y, w, h] of [[-0.02, -0.17, 0.1, 0.09], [-0.24, -0.06, 0.08, 0.09], [0.2, -0.06, 0.08, 0.09], [-0.12, 0.06, 0.08, 0.07], [0.1, 0.06, 0.08, 0.07]]) {
        ctx.beginPath(); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; ctx.lineTo((x + Math.cos(a) * w) * s, (y + Math.sin(a) * h) * s); } ctx.closePath(); ctx.stroke();
        ctx.beginPath(); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; ctx.lineTo((x + Math.cos(a) * w * 0.5) * s, (y + Math.sin(a) * h * 0.5) * s); } ctx.closePath(); ctx.stroke();
      }
      ctx.fillStyle = 'rgba(30,20,12,0.3)'; ctx.beginPath(); ctx.moveTo(-s * 0.4, s * 0.16); ctx.lineTo(s * 0.34, s * 0.16); ctx.lineTo(s * 0.3, s * 0.2); ctx.lineTo(-s * 0.36, s * 0.2); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#9a9a86'; pillar(ctx, s, 0.24, 0.12, 0.38, 0.1); pillar(ctx, s, -0.14, 0.12, 0.38, 0.11);
      ctx.fillStyle = f;
    },
    // a terror bird (Phorusrhacos, Titanis; Gastornis the wild one): a flightless bird taller than a man, a huge
    // hooked beak on a big head, tiny wings, long strong legs with claws
    terrorBird(ctx, s) {
      const f = ctx.fillStyle;
      hindLeg(ctx, s, -0.06, 0.06, 1.05, 0.06);
      ctx.beginPath(); ctx.moveTo(s * 0.12, -s * 0.04); ctx.quadraticCurveTo(s * 0.0, -s * 0.14, -s * 0.2, -s * 0.06); ctx.lineTo(-s * 0.42, -s * 0.12); ctx.lineTo(-s * 0.36, s * 0.02);
      ctx.lineTo(-s * 0.44, s * 0.06); ctx.quadraticCurveTo(-s * 0.2, s * 0.2, s * 0.06, s * 0.12); ctx.quadraticCurveTo(s * 0.18, s * 0.06, s * 0.12, -s * 0.04); ctx.closePath(); body(ctx, s);
      ctx.fillStyle = 'rgba(30,20,12,0.3)'; ctx.beginPath(); ctx.ellipse(-s * 0.08, s * 0.02, s * 0.1, s * 0.04, 0.2, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = f;
      ctx.beginPath(); ctx.moveTo(s * 0.04, -s * 0.06); ctx.quadraticCurveTo(s * 0.14, -s * 0.2, s * 0.12, -s * 0.32); ctx.quadraticCurveTo(s * 0.14, -s * 0.44, s * 0.26, -s * 0.44);
      ctx.lineTo(s * 0.3, -s * 0.36); ctx.quadraticCurveTo(s * 0.24, -s * 0.24, s * 0.16, s * 0.04); ctx.closePath(); body(ctx, s);
      ctx.fillStyle = '#e8b040';
      ctx.beginPath(); ctx.moveTo(s * 0.22, -s * 0.44); ctx.quadraticCurveTo(s * 0.42, -s * 0.46, s * 0.48, -s * 0.36); ctx.quadraticCurveTo(s * 0.5, -s * 0.28, s * 0.45, -s * 0.26);
      ctx.lineTo(s * 0.44, -s * 0.31); ctx.quadraticCurveTo(s * 0.36, -s * 0.28, s * 0.24, -s * 0.3); ctx.closePath(); body(ctx, s);
      ctx.lineWidth = Math.max(0.8, s * 0.014); ctx.beginPath(); ctx.moveTo(s * 0.25, -s * 0.355); ctx.lineTo(s * 0.44, -s * 0.33); ctx.stroke();
      ctx.fillStyle = f; hindLeg(ctx, s, -0.1, 0.06, 1.05, 0.07);
      eye(ctx, s, 0.23, -0.39);
    },
    // Titanoboa, the biggest snake ever (13 m long): a thick body lying in coils, dark blotches on its back, the head
    // raised with a flicking forked tongue
    snake(ctx, s) {
      const f = ctx.fillStyle;
      const coil = (y, rx, ry) => { ctx.beginPath(); ctx.ellipse(-s * 0.06, y * s, rx * s, ry * s, 0, 0, Math.PI * 2); };
      for (const [y, rx, ry] of [[0.3, 0.42, 0.13], [0.18, 0.34, 0.11]]) {
        coil(y, rx, ry); ctx.lineWidth = Math.max(5, s * 0.14); ctx.strokeStyle = OUT; ctx.stroke();
        ctx.lineWidth = Math.max(3, s * 0.14 - Math.max(2, s * 0.05)); ctx.strokeStyle = f; ctx.stroke();
        ctx.save(); ctx.setLineDash([s * 0.05, s * 0.09]); ctx.lineWidth = Math.max(2, s * 0.06); ctx.strokeStyle = 'rgba(50,35,20,0.55)'; coil(y, rx, ry); ctx.stroke(); ctx.restore();
      }
      ctx.beginPath(); ctx.moveTo(s * 0.18, s * 0.12); ctx.quadraticCurveTo(s * 0.32, -s * 0.06, s * 0.2, -s * 0.2); ctx.quadraticCurveTo(s * 0.12, -s * 0.3, s * 0.22, -s * 0.36);
      ctx.lineCap = 'round'; ctx.lineWidth = Math.max(5, s * 0.12); ctx.strokeStyle = OUT; ctx.stroke(); ctx.lineWidth = Math.max(3, s * 0.12 - Math.max(2, s * 0.05)); ctx.strokeStyle = f; ctx.stroke(); ctx.lineCap = 'butt';
      ctx.beginPath(); ctx.moveTo(s * 0.18, -s * 0.4); ctx.quadraticCurveTo(s * 0.3, -s * 0.44, s * 0.4, -s * 0.38); ctx.quadraticCurveTo(s * 0.42, -s * 0.33, s * 0.38, -s * 0.31);
      ctx.quadraticCurveTo(s * 0.26, -s * 0.28, s * 0.18, -s * 0.31); ctx.closePath(); body(ctx, s);
      ctx.strokeStyle = '#d0384a'; ctx.lineWidth = Math.max(1, s * 0.016);
      ctx.beginPath(); ctx.moveTo(s * 0.41, -s * 0.34); ctx.lineTo(s * 0.47, -s * 0.34); ctx.lineTo(s * 0.5, -s * 0.37); ctx.moveTo(s * 0.47, -s * 0.34); ctx.lineTo(s * 0.5, -s * 0.31); ctx.stroke();
      eye(ctx, s, 0.3, -0.38);
    },
    // Megalania, a monitor lizard as long as a car: a heavy body low on sprawling legs with claws, a long neck and
    // head, a long thick tail, a forked tongue
    monitor(ctx, s) {
      const f = ctx.fillStyle;
      limb(ctx, s, [[0.16, 0.04], [0.24, 0.12], [0.24, 0.24]], 0.07, 'claw', true);
      limb(ctx, s, [[-0.16, 0.04], [-0.06, 0.12], [-0.08, 0.24]], 0.08, 'claw', true);
      ctx.beginPath(); ctx.moveTo(s * 0.22, -s * 0.04); ctx.quadraticCurveTo(s * 0.04, -s * 0.12, -s * 0.18, -s * 0.06); ctx.quadraticCurveTo(-s * 0.36, -s * 0.02, -s * 0.5, s * 0.14);
      ctx.quadraticCurveTo(-s * 0.34, s * 0.1, -s * 0.16, s * 0.12); ctx.quadraticCurveTo(s * 0.06, s * 0.14, s * 0.22, s * 0.08); ctx.closePath(); body(ctx, s);
      ctx.beginPath(); ctx.moveTo(s * 0.18, -s * 0.04); ctx.quadraticCurveTo(s * 0.28, -s * 0.12, s * 0.38, -s * 0.11); ctx.lineTo(s * 0.48, -s * 0.06); ctx.lineTo(s * 0.47, -s * 0.02);
      ctx.lineTo(s * 0.34, s * 0.02); ctx.quadraticCurveTo(s * 0.26, s * 0.06, s * 0.2, s * 0.08); ctx.closePath(); body(ctx, s);
      ctx.fillStyle = 'rgba(30,25,15,0.35)'; for (const [x, y] of [[-0.3, 0.06], [-0.18, 0.0], [-0.06, -0.02], [0.06, -0.02]]) { ctx.beginPath(); ctx.arc(x * s, y * s, s * 0.022, 0, Math.PI * 2); ctx.fill(); }
      ctx.strokeStyle = '#d0384a'; ctx.lineWidth = Math.max(1, s * 0.016);
      ctx.beginPath(); ctx.moveTo(s * 0.48, -s * 0.04); ctx.lineTo(s * 0.53, -s * 0.04); ctx.moveTo(s * 0.49, -s * 0.04); ctx.lineTo(s * 0.52, -s * 0.08); ctx.stroke();
      ctx.fillStyle = f;
      limb(ctx, s, [[0.12, 0.06], [0.2, 0.16], [0.2, 0.28]], 0.07, 'claw');
      limb(ctx, s, [[-0.2, 0.08], [-0.1, 0.16], [-0.12, 0.28]], 0.08, 'claw');
      eye(ctx, s, 0.36, -0.07);
    },
    // a seal (Puijila with legs, the ringed seal; the walrus): a fat smooth body lying on the ice, front flippers, the
    // hind flippers together like a tail, a round head with whiskers, the sea behind
    seal(ctx, s) {
      const f = ctx.fillStyle;
      ctx.fillStyle = '#eef6fb'; ctx.beginPath(); ctx.moveTo(-s * 0.5, s * 0.24); ctx.lineTo(s * 0.48, s * 0.22); ctx.lineTo(s * 0.44, s * 0.36); ctx.lineTo(-s * 0.46, s * 0.38); ctx.closePath(); thin(ctx, s);
      ctx.fillStyle = f;
      ctx.beginPath(); ctx.moveTo(-s * 0.32, s * 0.12); ctx.lineTo(-s * 0.48, s * 0.04); ctx.lineTo(-s * 0.46, s * 0.2); ctx.closePath(); body(ctx, s);
      ctx.beginPath(); ctx.moveTo(s * 0.24, s * 0.24); ctx.quadraticCurveTo(s * 0.3, -s * 0.04, s * 0.18, -s * 0.12); ctx.quadraticCurveTo(-s * 0.04, -s * 0.12, -s * 0.2, s * 0.04);
      ctx.quadraticCurveTo(-s * 0.3, s * 0.12, -s * 0.36, s * 0.14); ctx.quadraticCurveTo(-s * 0.24, s * 0.26, s * 0.24, s * 0.24); ctx.closePath(); body(ctx, s);
      ctx.fillStyle = 'rgba(30,40,60,0.22)'; for (const [x, y] of [[-0.12, 0.06], [0.0, 0.0], [0.04, 0.1], [-0.2, 0.14], [0.14, 0.04]]) { ctx.beginPath(); ctx.ellipse(x * s, y * s, s * 0.025, s * 0.018, 0, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = f;
      ctx.beginPath(); ctx.ellipse(s * 0.3, -s * 0.12, s * 0.13, s * 0.11, 0.1, 0, Math.PI * 2); body(ctx, s);
      ctx.beginPath(); ctx.ellipse(s * 0.42, -s * 0.08, s * 0.06, s * 0.05, 0, 0, Math.PI * 2); body(ctx, s);
      ctx.beginPath(); ctx.moveTo(s * 0.1, s * 0.12); ctx.quadraticCurveTo(s * 0.18, s * 0.24, s * 0.28, s * 0.26); ctx.lineTo(s * 0.12, s * 0.24); ctx.closePath(); thin(ctx, s);
      ctx.fillStyle = '#2a1d14'; ctx.beginPath(); ctx.arc(s * 0.465, -s * 0.1, s * 0.018, 0, Math.PI * 2); ctx.fill();
      whiskers(ctx, s, 0.42, -0.06);
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(s * 0.32, -s * 0.15, s * 0.035, 0, Math.PI * 2); ctx.fill();
      eye(ctx, s, 0.33, -0.15);
    },
    // a whale (Basilosaurus, Livyatan, the blue whale; the orca): a long smooth body in the sea, a small fin on the
    // back, broad tail flukes lifted, grooves on the throat, a spout of breath from its blowhole
    whale(ctx, s) {
      const f = ctx.fillStyle;
      ctx.beginPath(); ctx.moveTo(-s * 0.3, s * 0.04); ctx.quadraticCurveTo(-s * 0.4, -s * 0.06, -s * 0.38, -s * 0.16); ctx.lineTo(-s * 0.5, -s * 0.26); ctx.quadraticCurveTo(-s * 0.4, -s * 0.24, -s * 0.36, -s * 0.2);
      ctx.quadraticCurveTo(-s * 0.32, -s * 0.28, -s * 0.22, -s * 0.3); ctx.quadraticCurveTo(-s * 0.3, -s * 0.2, -s * 0.32, -s * 0.12); ctx.quadraticCurveTo(-s * 0.28, -s * 0.02, -s * 0.22, s * 0.02); ctx.closePath(); body(ctx, s);
      ctx.beginPath(); ctx.moveTo(s * 0.48, s * 0.06); ctx.quadraticCurveTo(s * 0.46, -s * 0.12, s * 0.2, -s * 0.12); ctx.quadraticCurveTo(-s * 0.1, -s * 0.12, -s * 0.3, s * 0.02);
      ctx.quadraticCurveTo(-s * 0.1, s * 0.18, s * 0.2, s * 0.18); ctx.quadraticCurveTo(s * 0.44, s * 0.18, s * 0.48, s * 0.06); ctx.closePath(); body(ctx, s);
      ctx.beginPath(); ctx.moveTo(-s * 0.02, -s * 0.1); ctx.lineTo(-s * 0.08, -s * 0.18); ctx.lineTo(-s * 0.1, -s * 0.09); ctx.closePath(); thin(ctx, s);
      ctx.fillStyle = 'rgba(245,240,230,0.85)'; ctx.beginPath(); ctx.moveTo(s * 0.46, s * 0.09); ctx.quadraticCurveTo(s * 0.4, s * 0.18, s * 0.18, s * 0.17); ctx.quadraticCurveTo(s * 0.3, s * 0.1, s * 0.46, s * 0.09); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(30,40,60,0.45)'; ctx.lineWidth = Math.max(0.8, s * 0.012);
      for (const y of [0.12, 0.145]) { ctx.beginPath(); ctx.moveTo(s * 0.4, y * s); ctx.lineTo(s * 0.2, (y + 0.02) * s); ctx.stroke(); }
      ctx.fillStyle = f; ctx.beginPath(); ctx.moveTo(s * 0.16, s * 0.12); ctx.quadraticCurveTo(s * 0.12, s * 0.24, s * 0.02, s * 0.26); ctx.quadraticCurveTo(s * 0.08, s * 0.18, s * 0.08, s * 0.12); ctx.closePath(); thin(ctx, s);
      ctx.strokeStyle = 'rgba(220,240,255,0.95)'; ctx.lineWidth = Math.max(1.2, s * 0.025); ctx.lineCap = 'round';
      for (const d of [-1, 0, 1]) { ctx.beginPath(); ctx.moveTo(s * 0.3, -s * 0.13); ctx.quadraticCurveTo((0.3 + d * 0.02) * s, -s * 0.26, (0.3 + d * 0.08) * s, -s * 0.32); ctx.stroke(); }
      ctx.lineCap = 'butt';
      sea(ctx, s, -0.5, 0.5, 0.06, 0.36);
      eye(ctx, s, 0.36, 0.06);
    },
    // a butterfly from above (Prodryas of the Eocene, the mourning cloak): four broad wings, dark with a pale edge and
    // a row of blue spots, a thin body, two feelers with clubs at their tips
    butterfly(ctx, s) {
      const f = ctx.fillStyle;
      for (const d of [-1, 1]) {
        for (const [a, rx, ry, cx, cy] of [[-0.5, 0.24, 0.17, 0.22, -0.13], [0.5, 0.18, 0.13, 0.17, 0.16]]) {
          ctx.save(); ctx.translate(d * cx * s, cy * s); ctx.rotate(d * a);
          ctx.fillStyle = f; ctx.beginPath(); ctx.ellipse(0, 0, rx * s, ry * s, 0, 0, Math.PI * 2); body(ctx, s);
          ctx.fillStyle = 'rgba(40,25,30,0.6)'; ctx.beginPath(); ctx.ellipse(-d * rx * 0.12 * s, 0, rx * 0.72 * s, ry * 0.66 * s, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#7ab8f0'; for (const t of [-0.5, 0, 0.5]) { ctx.beginPath(); ctx.arc(d * rx * 0.62 * s, t * ry * 0.7 * s, Math.max(1, s * 0.022), 0, Math.PI * 2); ctx.fill(); }
          ctx.restore();
        }
      }
      ctx.fillStyle = '#3a2a24'; ctx.beginPath(); ctx.ellipse(0, s * 0.04, s * 0.035, s * 0.24, 0, 0, Math.PI * 2); thin(ctx, s);
      ctx.beginPath(); ctx.arc(0, -s * 0.22, s * 0.04, 0, Math.PI * 2); thin(ctx, s);
      ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1, s * 0.016);
      for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(d * 0.01 * s, -s * 0.25); ctx.quadraticCurveTo(d * 0.05 * s, -s * 0.38, d * 0.12 * s, -s * 0.44); ctx.stroke(); ctx.beginPath(); ctx.arc(d * 0.12 * s, -s * 0.44, Math.max(1.2, s * 0.022), 0, Math.PI * 2); ctx.fillStyle = '#3a2a24'; ctx.fill(); }
    },
    // an ant from the side (the amber ant, the wood ant, army ants; Titanomyrma as big as a wren, with wings): a head
    // with jaws and elbowed feelers, a narrow waist, a round abdomen, six thin legs
    ant(ctx, s) {
      const f = ctx.fillStyle;
      ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1.2, s * 0.025); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      for (const [x, d] of [[0.06, 1], [-0.02, 0], [-0.1, -1]]) { ctx.beginPath(); ctx.moveTo(x * s, s * 0.02); ctx.lineTo((x + d * 0.08) * s, -s * 0.06); ctx.lineTo((x + d * 0.14) * s, s * 0.22); ctx.stroke(); }
      ctx.fillStyle = WING; ctx.strokeStyle = WING_LINE; ctx.lineWidth = Math.max(0.8, s * 0.012);
      ctx.beginPath(); ctx.ellipse(-s * 0.18, -s * 0.16, s * 0.22, s * 0.06, -0.25, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = f;
      ctx.beginPath(); ctx.ellipse(-s * 0.28, s * 0.04, s * 0.18, s * 0.13, -0.15, 0, Math.PI * 2); body(ctx, s);
      ctx.strokeStyle = 'rgba(30,20,10,0.4)'; ctx.lineWidth = Math.max(0.8, s * 0.012);
      for (const x of [-0.34, -0.26, -0.18]) { ctx.beginPath(); ctx.moveTo(x * s, -s * 0.08); ctx.quadraticCurveTo((x + 0.02) * s, s * 0.04, x * s, s * 0.16); ctx.stroke(); }
      ctx.fillStyle = f;
      ctx.beginPath(); ctx.ellipse(-s * 0.08, s * 0.02, s * 0.04, s * 0.05, 0, 0, Math.PI * 2); body(ctx, s);
      ctx.beginPath(); ctx.ellipse(s * 0.04, -s * 0.0, s * 0.1, s * 0.06, -0.1, 0, Math.PI * 2); body(ctx, s);
      ctx.beginPath(); ctx.ellipse(s * 0.25, -s * 0.04, s * 0.1, s * 0.09, 0, 0, Math.PI * 2); body(ctx, s);
      ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1.2, s * 0.022); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(s * 0.26, -s * 0.12); ctx.lineTo(s * 0.3, -s * 0.28); ctx.lineTo(s * 0.44, -s * 0.34); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(s * 0.33, s * 0.0); ctx.lineTo(s * 0.43, s * 0.04); ctx.lineTo(s * 0.4, s * 0.08); ctx.stroke();
      for (const [x, d] of [[0.06, 1], [-0.02, 0], [-0.1, -1]]) { ctx.beginPath(); ctx.moveTo(x * s, s * 0.04); ctx.lineTo((x + d * 0.06 + 0.02) * s, -s * 0.03); ctx.lineTo((x + d * 0.1 + 0.04) * s, s * 0.24); ctx.stroke(); }
      ctx.lineCap = 'butt'; ctx.lineJoin = 'miter';
      eye(ctx, s, 0.28, -0.06);
    },
    // a honeybee hive in a hollow tree: the bark round a dark hole, combs of six-sided wax cells, some golden with
    // honey, and bees flying in and out
    hive(ctx, s) {
      const f = ctx.fillStyle;
      ctx.fillStyle = BARK; ctx.beginPath(); ctx.moveTo(-s * 0.36, s * 0.46); ctx.lineTo(-s * 0.3, -s * 0.46); ctx.lineTo(s * 0.22, -s * 0.46); ctx.lineTo(s * 0.28, s * 0.46); ctx.closePath(); body(ctx, s);
      ctx.strokeStyle = BARK_D; ctx.lineWidth = Math.max(0.8, s * 0.014);
      for (const x of [-0.24, 0.16]) { ctx.beginPath(); ctx.moveTo(x * s, -s * 0.44); ctx.lineTo((x + 0.01) * s, s * 0.44); ctx.stroke(); }
      ctx.fillStyle = '#2a1d14'; ctx.beginPath(); ctx.ellipse(-s * 0.04, s * 0.0, s * 0.18, s * 0.3, 0, 0, Math.PI * 2); thin(ctx, s);
      ctx.save(); ctx.beginPath(); ctx.ellipse(-s * 0.04, s * 0.0, s * 0.17, s * 0.29, 0, 0, Math.PI * 2); ctx.clip();
      ctx.strokeStyle = 'rgba(120,80,20,0.9)'; ctx.lineWidth = Math.max(0.8, s * 0.012);
      for (let r = 0; r < 9; r++) for (let c = -2; c <= 2; c++) {
        const cx = (-0.04 + c * 0.07 + (r % 2) * 0.035) * s, cy = (-0.27 + r * 0.06) * s, rr = 0.036 * s;
        ctx.fillStyle = (r * 3 + c * 5) % 4 ? '#f0c04a' : '#f8e6a0';
        ctx.beginPath(); for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3; ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } ctx.closePath(); ctx.fill(); ctx.stroke();
      }
      ctx.restore();
      for (const [x, y, a] of [[0.34, -0.26, -0.3], [0.38, 0.06, 0.2], [0.2, 0.3, 0.5]]) {
        ctx.save(); ctx.translate(x * s, y * s); ctx.rotate(a);
        ctx.fillStyle = WING; ctx.strokeStyle = WING_LINE; ctx.lineWidth = Math.max(0.8, s * 0.01);
        ctx.beginPath(); ctx.ellipse(-s * 0.01, -s * 0.05, s * 0.04, s * 0.025, -0.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = f; ctx.beginPath(); ctx.ellipse(0, 0, s * 0.06, s * 0.035, 0, 0, Math.PI * 2); thin(ctx, s);
        ctx.strokeStyle = '#2a1d14'; ctx.lineWidth = Math.max(1, s * 0.015); for (const dx of [-0.02, 0.01]) { ctx.beginPath(); ctx.moveTo(dx * s, -s * 0.03); ctx.lineTo(dx * s, s * 0.03); ctx.stroke(); }
        ctx.restore();
      }
      ctx.fillStyle = f;
    }
  };
  Object.assign(SHAPES, CH6_LINES);

  const CH6_PLANTS = {
    // grass (the first grasses, C4 grass of the savanna): a tuft of long thin blades that grow from the bottom (so a
    // grazer does not kill it), with seed heads on tall stems
    grass(ctx, s) {
      const f = ctx.fillStyle;
      ctx.fillStyle = '#6d5236'; ctx.beginPath(); ctx.ellipse(0, s * 0.42, s * 0.3, s * 0.06, 0, 0, Math.PI * 2); thin(ctx, s);
      ctx.lineCap = 'round';
      const blades = [[-0.36, -0.08], [-0.26, -0.26], [-0.14, -0.34], [-0.04, -0.2], [0.06, -0.38], [0.16, -0.24], [0.28, -0.3], [0.38, -0.06], [-0.2, 0.0], [0.22, 0.0]];
      for (const [w, c] of [[Math.max(3, s * 0.06), LEAF_D], [Math.max(1.4, s * 0.06 - Math.max(1.6, s * 0.025)), f]]) {
        ctx.strokeStyle = c; ctx.lineWidth = w;
        for (const [x, y] of blades) { ctx.beginPath(); ctx.moveTo(x * 0.25 * s, s * 0.42); ctx.quadraticCurveTo(x * 0.5 * s, (y + 0.3) * s, x * s, y * s); ctx.stroke(); }
      }
      ctx.strokeStyle = '#b8954a'; ctx.lineWidth = Math.max(1, s * 0.016);
      for (const [x, y] of [[-0.1, -0.46], [0.12, -0.48]]) {
        ctx.beginPath(); ctx.moveTo(x * 0.3 * s, s * 0.4); ctx.quadraticCurveTo(x * 0.6 * s, 0, x * s, y * s); ctx.stroke();
        ctx.fillStyle = '#e0c070'; for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.ellipse((x + (k % 2 ? 0.025 : -0.025)) * s, (y + 0.03 + k * 0.035) * s, s * 0.022, s * 0.012, (k % 2 ? 0.6 : -0.6), 0, Math.PI * 2); thin(ctx, s); }
      }
      ctx.lineCap = 'butt'; ctx.fillStyle = f;
    },
    // a flowering plant of the cold (the wild rose, mountain avens Dryas): a low bush of small leaves with flowers of
    // five round petals and a golden middle
    flower(ctx, s) {
      const f = ctx.fillStyle;
      ctx.strokeStyle = LEAF_D; ctx.lineWidth = Math.max(1.4, s * 0.025);
      for (const [x, y] of [[-0.24, -0.16], [0.02, -0.3], [0.26, -0.12]]) { ctx.beginPath(); ctx.moveTo(x * 0.3 * s, s * 0.42); ctx.quadraticCurveTo(x * 0.8 * s, s * 0.1, x * s, y * s); ctx.stroke(); }
      for (const [x, y, a] of [[-0.3, 0.3, -0.4], [-0.16, 0.2, 0.5], [0.0, 0.28, -0.2], [0.16, 0.18, 0.4], [0.3, 0.3, -0.5], [-0.24, 0.06, 0.2], [0.22, 0.04, -0.3], [-0.06, 0.06, 0.8], [0.08, -0.06, -0.6]]) {
        ctx.fillStyle = f; ctx.beginPath(); ctx.ellipse(x * s, y * s, s * 0.09, s * 0.045, a, 0, Math.PI * 2); leafy(ctx, s);
      }
      for (const [x, y, r] of [[-0.24, -0.18, 0.13], [0.02, -0.32, 0.12], [0.26, -0.14, 0.12]]) {
        ctx.fillStyle = '#fbf3f6';
        for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + k * Math.PI * 2 / 5; ctx.beginPath(); ctx.arc((x + Math.cos(a) * r * 0.55) * s, (y + Math.sin(a) * r * 0.55) * s, r * 0.5 * s, 0, Math.PI * 2); thin(ctx, s); }
        ctx.fillStyle = 'rgba(230,120,150,0.55)'; ctx.beginPath(); ctx.arc(x * s, y * s, r * 0.6 * s, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#f0c040'; ctx.beginPath(); ctx.arc(x * s, y * s, r * 0.3 * s, 0, Math.PI * 2); thin(ctx, s);
      }
      ctx.fillStyle = f;
    },
    // the nipa palm (Nypa, in the warm swamps of the Eocene, even in London): long feather-like fronds rising straight
    // out of the water, no trunk, and a round head of fruit at the bottom
    palm(ctx, s) {
      const f = ctx.fillStyle;
      for (const [x1, y1, b] of [[-0.44, -0.12, -0.1], [-0.3, -0.38, -0.06], [-0.06, -0.48, 0.0], [0.18, -0.44, 0.06], [0.4, -0.24, 0.1], [0.46, 0.0, 0.1]]) {
        ctx.strokeStyle = LEAF_D; ctx.lineWidth = Math.max(1.6, s * 0.028);
        const cx = x1 * 0.4, cy = y1 * 0.6 + 0.2;
        ctx.beginPath(); ctx.moveTo(0, s * 0.22); ctx.quadraticCurveTo(cx * s, cy * s, x1 * s, y1 * s); ctx.stroke();
        for (let k = 2; k <= 9; k++) {
          const t = k / 10, u = 1 - t, x = 2 * u * t * cx + t * t * x1, y = u * u * 0.22 + 2 * u * t * cy + t * t * y1, L = 0.1 * (1 - t * 0.5);
          for (const d of [-1, 1]) { ctx.fillStyle = f; ctx.beginPath(); ctx.ellipse((x + d * L * 0.5 * (y1 < -0.2 ? 1 : 0.4)) * s, (y + L * 0.5 * (y1 < -0.2 ? 0.4 : 1) * d * (x1 < 0 ? -1 : 1)) * s, L * s * 0.55, s * 0.02, Math.atan2(y1 - 0.22, x1) + d * 1.1, 0, Math.PI * 2); leafy(ctx, s); }
        }
      }
      ctx.fillStyle = '#8a5a30';
      for (const [x, y] of [[-0.06, 0.2], [0.06, 0.2], [0.0, 0.12], [-0.03, 0.26], [0.04, 0.27]]) { ctx.beginPath(); ctx.arc(x * s, y * s, s * 0.05, 0, Math.PI * 2); thin(ctx, s); }
      sea(ctx, s, -0.48, 0.48, 0.24, 0.46);
      ctx.fillStyle = f;
    },
    // a baobab of the savanna: a huge fat trunk like a bottle that stores water for the dry season, and a small crown
    // of short bare branches with a few leaves on top
    baobab(ctx, s) {
      const f = ctx.fillStyle;
      ctx.fillStyle = '#a08a74';
      ctx.beginPath(); ctx.moveTo(-s * 0.26, s * 0.44); ctx.quadraticCurveTo(-s * 0.34, s * 0.06, -s * 0.16, -s * 0.18); ctx.lineTo(-s * 0.12, -s * 0.24); ctx.lineTo(s * 0.12, -s * 0.24);
      ctx.lineTo(s * 0.16, -s * 0.18); ctx.quadraticCurveTo(s * 0.34, s * 0.06, s * 0.26, s * 0.44); ctx.closePath(); body(ctx, s);
      ctx.strokeStyle = 'rgba(70,55,40,0.55)'; ctx.lineWidth = Math.max(0.8, s * 0.014);
      for (const x of [-0.14, -0.04, 0.06, 0.16]) { ctx.beginPath(); ctx.moveTo(x * 0.6 * s, -s * 0.2); ctx.quadraticCurveTo(x * 1.6 * s, s * 0.1, x * 1.2 * s, s * 0.42); ctx.stroke(); }
      ctx.fillStyle = '#a08a74';
      for (const [x1, y1] of [[-0.36, -0.34], [-0.16, -0.44], [0.08, -0.46], [0.34, -0.36], [0.42, -0.22], [-0.42, -0.2]]) bough(ctx, s, x1 * 0.2, -0.22, x1 * 0.6, -0.26, x1, y1, 0.045);
      ctx.fillStyle = f;
      for (const [x, y] of [[-0.36, -0.36], [-0.16, -0.46], [0.08, -0.47], [0.34, -0.38], [0.42, -0.24], [-0.42, -0.22]]) { ctx.beginPath(); ctx.arc(x * s, y * s, s * 0.06, 0, Math.PI * 2); leafy(ctx, s); }
    }
  };
  Object.assign(SHAPES, CH6_PLANTS);

  // opts: { flip: true } faces left; { color } overrides the fill; { tall: true or a number } lets a TALL picture rise
  // above its box (up to that many boxes high), its feet where they are; without it the picture is scaled into the box
  Art.unit = function (id, ctx, x, y, s, opts) {
    const u = UNITS[id];
    if (!u) return;
    const o = opts || {};
    ctx.save();
    ctx.translate(x, y);
    if (o.flip) ctx.scale(-1, 1);
    ctx.fillStyle = o.color || (u.body === 'limestone' ? '#f1ede4' : u.body === 'acidic' ? '#f19a8f' : FILL[u.kingdom] || '#ddd');
    if (u.boss) ctx.scale(1.25, 1.25);
    const k = TALL[u.shape] || 1;
    if (k > 1) { const f = Math.max(1, Math.min(k, o.tall === true ? k : +o.tall || 1)) / k; ctx.translate(0, 0.5 * (1 - f) * s); ctx.scale(f, f); }
    (SHAPES[u.shape] || SHAPES[SHAPE_LIKE[u.shape]] || SHAPES.cell)(ctx, s);
    ctx.restore();
  };
  // how many boxes high a creature's picture is (1, or more for a TALL one: the sauropods)
  Art.tallOf = function (id) { const u = UNITS[id]; return (u && TALL[u.shape]) || 1; };

  // the badges of how a creature fights (spec/battle.md › Field), drawn with paths, never a font's glyph; centred at
  // (x, y) with radius r. Session 15b (owner's note 19: "the target and the claws are not clear — a sword and an
  // arrow"): a shooter is a bow with its arrow flying right, on blue ({ off: true } greys it: no shots left); a
  // melee fighter a sword on red, its point up and to the right (never a line across the whole disc: it read as "no"). Used by render/battle.js (the field), ui/text.js (Txt.role: the
  // panel, the confirm card, the atlas, the creature card) and ui/battle.js (the order bar).
  function frame(ctx, x, y, r, fill, line) {
    ctx.fillStyle = fill; ctx.strokeStyle = line; ctx.lineWidth = Math.max(1, r * 0.14);
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  Art.shooterMark = function (ctx, x, y, r, opts) {
    const off = opts && opts.off;
    ctx.save();
    frame(ctx, x, y, r, off ? 'rgba(40,46,54,0.95)' : '#1e5aa8', off ? '#8796a5' : '#ffffff');
    ctx.translate(x, y); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const wood = off ? '#aab2ba' : '#ffcf6e', tip = off ? '#c3cad1' : '#ffffff';
    // the bow: a thick curve bulging back (left) with its string; the arrow flies to the right
    ctx.strokeStyle = off ? '#d6dbe0' : '#ffffff'; ctx.lineWidth = Math.max(0.8, r * 0.08);
    ctx.beginPath(); ctx.moveTo(-r * 0.05, -r * 0.66); ctx.lineTo(-r * 0.05, r * 0.66); ctx.stroke();
    ctx.strokeStyle = wood; ctx.lineWidth = Math.max(1.6, r * 0.2);
    ctx.beginPath(); ctx.moveTo(-r * 0.05, -r * 0.66); ctx.quadraticCurveTo(-r * 0.95, 0, -r * 0.05, r * 0.66); ctx.stroke();
    ctx.strokeStyle = tip; ctx.lineWidth = Math.max(1.2, r * 0.13);
    ctx.beginPath(); ctx.moveTo(-r * 0.3, 0); ctx.lineTo(r * 0.35, 0); ctx.stroke();
    ctx.fillStyle = tip;
    ctx.beginPath(); ctx.moveTo(r * 0.8, 0); ctx.lineTo(r * 0.3, -r * 0.3); ctx.lineTo(r * 0.3, r * 0.3); ctx.closePath(); ctx.fill();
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
    ctx.translate(x, y); ctx.rotate(Math.PI / 4); ctx.lineJoin = 'round';
    // a short broad sword, its point up (to the upper right once turned): the blade, the guard, the grip
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = 'rgba(60,10,10,0.75)'; ctx.lineWidth = Math.max(0.6, r * 0.06);
    ctx.beginPath(); ctx.moveTo(-r * 0.17, r * 0.18); ctx.lineTo(-r * 0.17, -r * 0.5); ctx.lineTo(0, -r * 0.8); ctx.lineTo(r * 0.17, -r * 0.5); ctx.lineTo(r * 0.17, r * 0.18); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffd54a'; ctx.beginPath(); ctx.rect(-r * 0.46, r * 0.14, r * 0.92, r * 0.2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.rect(-r * 0.1, r * 0.34, r * 0.2, r * 0.4); ctx.fill(); ctx.stroke();
    ctx.restore();
  };
})();
