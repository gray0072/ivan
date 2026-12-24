'use strict';

// Kingdoms of Life — procedural glyphs of the map objects and the colonies (spec/tech.md › Prototype graphics:
// schematic). Every drawing is centred at (cx, cy) and fits a tile of size s (CSS px), drawn with simple shapes and
// strong outlines so it reads at phone size. No font glyphs on the canvas (docs/icons.md): an atom is a ball with its
// letter. Real art replaces these later behind the same API: Art.object(obj, ctx, cx, cy, s), Art.colony(...),
// Art.atomBall(...). Used by render/adventure.js and ui/cards.js (the picture of a card). Session 13d: chapter 4's
// volcanic fissure (a glowing crack with steam), the Lookout conifer of the Petrified Forest, and the dwellings of the
// other kingdoms drawn as a home of three of their creatures (DWELLING_KINDS[u].look: heap, litter, shoal, grove, herd).
// Session 14d, chapter 5: the drift raft (floating trunks with a green crown), the asteroid's crater, the Lookout's
// monkey puzzle, and the homes shells, amber, mareld, nests and blossom. Session 16h, chapter 6: the Lookout's dawn
// redwood and the homes snowHerd, bigEggs, antTree, heath, tussocks and sealRocks (home6).

var Art = typeof Art !== 'undefined' ? Art : {};

(function () {
  const OUT = 'rgba(10,20,30,0.85)';

  function circle(ctx, x, y, r, fill, stroke, lw) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1; ctx.stroke(); }
  }

  // an atom: a ball in its school colour with its letter
  Art.atomBall = function (atom, ctx, x, y, r) {
    const a = ATOMS[atom] || { color: '#999', text: '#000' };
    // a small soft highlight up-left, so the letter stays readable
    const g = ctx.createRadialGradient(x - r * 0.5, y - r * 0.55, r * 0.05, x - r * 0.3, y - r * 0.3, r * 1.1);
    g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(0.18, a.color); g.addColorStop(1, a.color);
    circle(ctx, x, y, r, g, OUT, Math.max(1, r * 0.14));
    ctx.fillStyle = a.text;
    ctx.font = '700 ' + Math.round(r * 1.15) + 'px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(atom, x, y + r * 0.06);
  };

  // a small pennant in a colour (a captured source, a colony); session 15d (the owner's note 9): in the player's own
  // colour it is the kingdom's flag with its emblem (art/leaders.js Art.flag), the flag the Leaders carry
  function pennant(ctx, x, y, h, color) {
    const k = typeof G !== 'undefined' && G && G.kingdom;
    if (k && KINGDOMS[k] && color === KINGDOMS[k].color && Art.flag) { Art.flag(k, ctx, x, y, h * 1.1); return; }
    ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1.2, h * 0.08);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - h); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, y - h); ctx.lineTo(x + h * 0.7, y - h * 0.78); ctx.lineTo(x, y - h * 0.56); ctx.closePath();
    ctx.fillStyle = color; ctx.fill(); ctx.lineWidth = Math.max(1, h * 0.06); ctx.stroke();
  }

  const DRAW = {
    source(o, ctx, x, y, s) {
      // a rock with the atom it gives on top
      ctx.beginPath();
      ctx.moveTo(x - s * 0.4, y + s * 0.3); ctx.lineTo(x - s * 0.3, y - s * 0.02); ctx.lineTo(x - s * 0.08, y - s * 0.12);
      ctx.lineTo(x + s * 0.18, y - s * 0.06); ctx.lineTo(x + s * 0.4, y + s * 0.3); ctx.closePath();
      ctx.fillStyle = o.kind === 'limestone' ? '#efe6cf' : o.kind === 'phosphorite' ? '#b08a5a' : o.kind === 'co2vent' ? '#6b5f58' : '#8fa3a8';
      ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1, s * 0.04); ctx.stroke();
      if (o.kind === 'upwelling' || o.kind === 'co2vent') {
        // rising bubbles
        circle(ctx, x - s * 0.24, y - s * 0.28, s * 0.05, 'rgba(255,255,255,0.8)');
        circle(ctx, x - s * 0.3, y - s * 0.4, s * 0.035, 'rgba(255,255,255,0.7)');
      }
      Art.atomBall(o.atom, ctx, x + s * 0.02, y - s * 0.16, s * 0.2);
      if (o.owner === 'player') pennant(ctx, x + s * 0.28, y + s * 0.22, s * 0.42, KINGDOMS[G.kingdom].color);
    },
    blueprint(o, ctx, x, y, s) {
      // a scroll with a little ball model on it
      ctx.fillStyle = '#f6edd2'; ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1, s * 0.04);
      ctx.beginPath(); ctx.rect(x - s * 0.3, y - s * 0.22, s * 0.6, s * 0.44); ctx.fill(); ctx.stroke();
      circle(ctx, x - s * 0.3, y, s * 0.07, '#e4d6ad', OUT, Math.max(1, s * 0.03));
      circle(ctx, x + s * 0.3, y, s * 0.07, '#e4d6ad', OUT, Math.max(1, s * 0.03));
      const m = MOLECULES[o.mol];
      const atoms = m && m.model ? [...new Set(m.model.atoms.map((a) => a[0]))] : ['C', 'N', 'P'];
      ctx.strokeStyle = '#555'; ctx.lineWidth = Math.max(1, s * 0.025);
      ctx.beginPath(); ctx.moveTo(x - s * 0.14, y + s * 0.04); ctx.lineTo(x + s * 0.14, y - s * 0.04); ctx.stroke();
      const pts = [[-0.14, 0.04], [0, 0], [0.14, -0.04]];
      pts.forEach(([dx, dy], i) => circle(ctx, x + dx * s, y + dy * s, s * 0.065, ATOMS[atoms[i % atoms.length]].color, OUT, Math.max(0.8, s * 0.02)));
    },
    snow(o, ctx, x, y, s) {
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4, r = s * (0.08 + 0.04 * (i % 3)) + i * s * 0.012;
        circle(ctx, x + Math.cos(a) * r, y + Math.sin(a) * r * 0.8, s * (0.045 + 0.015 * (i % 2)), 'rgba(255,255,255,0.95)', 'rgba(60,80,100,0.6)', 1);
      }
    },
    // session 11c: Humus, the Marine Snow of the land — a mound of dark soil with a fallen leaf and a few crumbs
    humus(o, ctx, x, y, s) {
      ctx.fillStyle = '#5b4030'; ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1, s * 0.035);
      ctx.beginPath(); ctx.ellipse(x, y + s * 0.06, s * 0.3, s * 0.17, 0, Math.PI, 0); ctx.lineTo(x + s * 0.3, y + s * 0.1); ctx.lineTo(x - s * 0.3, y + s * 0.1); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#8bc34a';
      ctx.beginPath(); ctx.ellipse(x + s * 0.04, y - s * 0.08, s * 0.13, s * 0.05, -0.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      for (const [dx, dy] of [[-0.17, 0.02], [-0.05, 0.05], [0.16, 0.03]]) circle(ctx, x + dx * s, y + dy * s, s * 0.03, '#c8a47e');
    },
    // session 12c: Charcoal after a fire week — black lumps with a last glow
    charcoal(o, ctx, x, y, s) {
      ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1, s * 0.03);
      for (const [dx, dy, r] of [[-0.12, 0.06, 0.13], [0.1, 0.08, 0.11], [0, -0.06, 0.12]]) {
        ctx.fillStyle = '#26221f'; ctx.beginPath();
        for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + dx * 7, rr = r * s * (k % 2 ? 0.8 : 1); ctx.lineTo(x + dx * s + Math.cos(a) * rr, y + dy * s + Math.sin(a) * rr); }
        ctx.closePath(); ctx.fill(); ctx.stroke();
      }
      ctx.fillStyle = '#ff7043'; ctx.beginPath(); ctx.arc(x + s * 0.02, y - s * 0.05, s * 0.035, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffb74d'; ctx.beginPath(); ctx.arc(x - s * 0.13, y + s * 0.07, s * 0.025, 0, Math.PI * 2); ctx.fill();
    },
    fossil(o, ctx, x, y, s) {
      // a stone disc with a trilobite imprint
      circle(ctx, x, y, s * 0.3, '#c9bfa8', OUT, Math.max(1, s * 0.04));
      ctx.strokeStyle = '#7d705a'; ctx.lineWidth = Math.max(1, s * 0.035);
      ctx.beginPath(); ctx.ellipse(x, y, s * 0.12, s * 0.19, 0, 0, Math.PI * 2); ctx.stroke();
      for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(x - s * 0.11, y + i * s * 0.05); ctx.lineTo(x + s * 0.11, y + i * s * 0.05); ctx.stroke(); }
      if (o.used && o.used.length) { ctx.fillStyle = 'rgba(0,0,0,0.25)'; circle(ctx, x, y, s * 0.3, 'rgba(0,0,0,0.25)'); }
    },
    spring(o, ctx, x, y, s) {
      // a glowing spring with a double helix
      const g = ctx.createRadialGradient(x, y, 1, x, y, s * 0.38);
      g.addColorStop(0, 'rgba(180,255,230,0.95)'); g.addColorStop(1, 'rgba(80,220,200,0)');
      circle(ctx, x, y, s * 0.38, g);
      ctx.lineWidth = Math.max(1.2, s * 0.045);
      for (const [c, ph] of [['#7e57c2', 0], ['#26a69a', Math.PI]]) {
        ctx.strokeStyle = c; ctx.beginPath();
        for (let t = 0; t <= 1.001; t += 0.05) { const px = x + Math.sin(t * Math.PI * 3 + ph) * s * 0.12, py = y - s * 0.26 + t * s * 0.52; t ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
        ctx.stroke();
      }
      if (o.used && o.used.length) circle(ctx, x, y, s * 0.3, 'rgba(0,0,0,0.25)');
    },
    current(o, ctx, x, y, s) {
      const a = Math.atan2(o.to.y - o.y, o.to.x - o.x);
      ctx.save(); ctx.translate(x, y); ctx.rotate(a);
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(2, s * 0.09); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      for (const dx of [-0.22, 0, 0.22]) {
        ctx.beginPath(); ctx.moveTo((dx - 0.1) * s, -0.18 * s); ctx.lineTo((dx + 0.08) * s, 0); ctx.lineTo((dx - 0.1) * s, 0.18 * s); ctx.stroke();
      }
      ctx.restore();
    },
    whirlpool(o, ctx, x, y, s) {
      ctx.strokeStyle = '#e8fbff'; ctx.lineWidth = Math.max(1.5, s * 0.06); ctx.lineCap = 'round';
      ctx.beginPath();
      for (let t = 0; t <= 1.001; t += 0.02) { const r = s * 0.36 * t, an = t * Math.PI * 5; const px = x + Math.cos(an) * r, py = y + Math.sin(an) * r * 0.8; t ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
      ctx.stroke();
      circle(ctx, x, y, s * 0.06, '#0d2a3a');
    },
    site(o, ctx, x, y, s) {
      // a ring of stones: a place for a settlement
      ctx.setLineDash([s * 0.08, s * 0.06]);
      circle(ctx, x, y, s * 0.3, 'rgba(255,255,255,0.15)', '#fff8d6', Math.max(1.5, s * 0.05));
      ctx.setLineDash([]);
      ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1.2, s * 0.04);
      ctx.beginPath(); ctx.moveTo(x, y + s * 0.12); ctx.lineTo(x, y - s * 0.22); ctx.stroke();
      ctx.fillStyle = '#fff8d6';
      ctx.beginPath(); ctx.moveTo(x, y - s * 0.22); ctx.lineTo(x + s * 0.2, y - s * 0.15); ctx.lineTo(x, y - s * 0.08); ctx.closePath(); ctx.fill(); ctx.stroke();
    },
    lair(o, ctx, x, y, s) {
      // a dark cave mouth with red eyes; session 15d (the owner's note 17): once the player beat its Master, no eyes but
      // the kingdom's flag planted before it (sim/chapter.js bossState)
      const st = typeof bossState === 'function' && typeof G !== 'undefined' && G ? bossState() : 'alive';
      ctx.fillStyle = '#4a3b34'; ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1, s * 0.04);
      ctx.beginPath(); ctx.moveTo(x - s * 0.44, y + s * 0.34); ctx.quadraticCurveTo(x - s * 0.36, y - s * 0.42, x, y - s * 0.42);
      ctx.quadraticCurveTo(x + s * 0.36, y - s * 0.42, x + s * 0.44, y + s * 0.34); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#120c0a';
      ctx.beginPath(); ctx.ellipse(x, y + s * 0.08, s * 0.24, s * 0.26, 0, Math.PI, 0); ctx.lineTo(x + s * 0.24, y + s * 0.34); ctx.lineTo(x - s * 0.24, y + s * 0.34); ctx.closePath(); ctx.fill();
      if (st === 'alive' || !st) {
        circle(ctx, x - s * 0.08, y + s * 0.02, s * 0.045, '#ff3b30');
        circle(ctx, x + s * 0.08, y + s * 0.02, s * 0.045, '#ff3b30');
      } else if (st === 'beaten') pennant(ctx, x - s * 0.34, y + s * 0.36, s * 0.5, KINGDOMS[G.kingdom].color);
    }
  };

  // ── session 8a ──
  // a Sunken Carcass: a big pale body lying on the sand, its ribs showing, white bacteria on it
  DRAW.carcass = function (o, ctx, x, y, s) {
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath(); ctx.ellipse(x, y + s * 0.2, s * 0.4, s * 0.1, 0, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.translate(x, y); ctx.rotate(-0.25);
    ctx.fillStyle = '#e8c4b8'; ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1, s * 0.04);
    ctx.beginPath(); ctx.ellipse(0, 0, s * 0.36, s * 0.17, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // the tail fin
    ctx.beginPath(); ctx.moveTo(s * 0.32, 0); ctx.lineTo(s * 0.46, -s * 0.13); ctx.lineTo(s * 0.46, s * 0.13); ctx.closePath(); ctx.fillStyle = '#d9a99a'; ctx.fill(); ctx.stroke();
    // ribs
    ctx.strokeStyle = '#8d5b4c'; ctx.lineWidth = Math.max(1, s * 0.03); ctx.lineCap = 'round';
    for (let i = -1; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * s * 0.08, -s * 0.12); ctx.quadraticCurveTo(i * s * 0.08 + s * 0.03, 0, i * s * 0.08, s * 0.12); ctx.stroke(); }
    // a closed eye: a cross
    ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1, s * 0.03);
    ctx.beginPath(); ctx.moveTo(-s * 0.27, -s * 0.06); ctx.lineTo(-s * 0.21, 0); ctx.moveTo(-s * 0.21, -s * 0.06); ctx.lineTo(-s * 0.27, 0); ctx.stroke();
    ctx.restore();
    for (const [dx, dy] of [[-0.12, -0.2], [0.05, -0.22], [0.2, -0.17], [-0.3, 0.12], [0.1, 0.14]]) circle(ctx, x + dx * s, y + dy * s, s * 0.035, '#ffffff', 'rgba(60,80,100,0.6)', 1);
  };
  // a creature dwelling (Jellyfish Polyps): a rock with polyps, each a stalk with a stack of little plates (young
  // jellyfish budding off), one young jellyfish swimming away; a pennant once it is the player's
  DRAW.dwelling = function (o, ctx, x, y, s) {
    if (o.unit === 'radiolarian') { swarm(o, ctx, x, y, s); return; }
    const K = typeof DWELLING_KINDS !== 'undefined' && DWELLING_KINDS[o.unit];
    if (K && (K.look || K.divide)) { home(o, K.look || 'cells', ctx, x, y, s); return; }
    ctx.fillStyle = '#8a8f99'; ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1, s * 0.04);
    ctx.beginPath(); ctx.moveTo(x - s * 0.4, y + s * 0.32); ctx.quadraticCurveTo(x - s * 0.36, y + s * 0.05, x - s * 0.1, y + s * 0.08);
    ctx.quadraticCurveTo(x + s * 0.2, y + s * 0.02, x + s * 0.38, y + s * 0.32); ctx.closePath(); ctx.fill(); ctx.stroke();
    for (const [dx, h] of [[-0.24, 0.3], [-0.06, 0.4], [0.14, 0.32]]) {
      const bx = x + dx * s, by = y + s * 0.1;
      ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1, s * 0.03);
      ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx, by - h * s * 0.5); ctx.stroke();
      for (let k = 0; k < 3; k++) {
        ctx.fillStyle = k % 2 ? '#f8bbd0' : '#f48fb1';
        ctx.beginPath(); ctx.ellipse(bx, by - h * s * 0.5 - k * s * 0.06, s * 0.07, s * 0.03, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
    }
    // a young jellyfish (an ephyra) swimming off
    const jx = x + s * 0.26, jy = y - s * 0.28;
    ctx.fillStyle = 'rgba(248,187,208,0.95)'; ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1, s * 0.03);
    ctx.beginPath(); ctx.arc(jx, jy, s * 0.1, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    for (const dx of [-0.06, 0, 0.06]) { ctx.beginPath(); ctx.moveTo(jx + dx * s, jy); ctx.quadraticCurveTo(jx + dx * s + s * 0.03, jy + s * 0.08, jx + dx * s, jy + s * 0.14); ctx.stroke(); }
    if (o.owner === 'player') pennant(ctx, x - s * 0.34, y + s * 0.3, s * 0.42, KINGDOMS[G.kingdom].color);
  };
  // session 10f: a Radiolarian Swarm — a pale cloud of plankton with radiolarians of three sizes, one of them dividing
  // in two; a pennant once it is the player's
  function swarm(o, ctx, x, y, s) {
    const g = ctx.createRadialGradient(x, y, 1, x, y, s * 0.46);
    g.addColorStop(0, 'rgba(210,240,255,0.55)'); g.addColorStop(1, 'rgba(210,240,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, s * 0.46, s * 0.4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(235,250,255,0.8)';
    for (const [dx, dy] of [[-0.3, -0.2], [0.05, 0.3], [0.32, 0.05], [-0.1, -0.36], [0.22, -0.3], [-0.34, 0.18]]) { ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, Math.max(0.8, s * 0.018), 0, Math.PI * 2); ctx.fill(); }
    Art.unit('radiolarian', ctx, x - s * 0.12, y + s * 0.02, s * 0.5);
    Art.unit('radiolarian', ctx, x + s * 0.2, y - s * 0.18, s * 0.3);
    // dividing: two halves side by side
    Art.unit('radiolarian', ctx, x + s * 0.17, y + s * 0.24, s * 0.22);
    Art.unit('radiolarian', ctx, x + s * 0.3, y + s * 0.24, s * 0.22);
    if (o.owner === 'player') pennant(ctx, x - s * 0.34, y + s * 0.3, s * 0.42, KINGDOMS[G.kingdom].color);
  }
  // session 13d: the home of other creatures than the polyps (DWELLING_KINDS[].look): the ground of its kind and a few
  // of its creatures (art/units.js silhouettes, three sizes: the young ones); a pennant once it is the player's
  function home(o, look, ctx, x, y, s) {
    const u = o.unit;
    ctx.save(); ctx.lineWidth = Math.max(1, s * 0.035); ctx.strokeStyle = OUT;
    if (look === 'shoal' || look === 'cells') {
      // a soft cloud in the water, specks of plankton
      const g = ctx.createRadialGradient(x, y, 1, x, y, s * 0.46);
      g.addColorStop(0, look === 'cells' ? 'rgba(235,245,250,0.6)' : 'rgba(170,220,255,0.5)'); g.addColorStop(1, 'rgba(170,220,255,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, s * 0.46, s * 0.4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(235,250,255,0.8)';
      for (const [dx, dy] of [[-0.3, -0.2], [0.05, 0.32], [0.34, 0.05], [-0.1, -0.36], [0.24, -0.3], [-0.36, 0.2]]) { ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, Math.max(0.8, s * 0.018), 0, Math.PI * 2); ctx.fill(); }
    } else if (look === 'mareld' || look === 'shells') {
      // session 14d: Mareld Bay — dark night water glowing blue where it moves; the Ammonite Shoal — a sandy sea floor
      // with old empty shells (pale spirals) where the ammonites come to lay their eggs
      const g = ctx.createRadialGradient(x, y, 1, x, y, s * 0.46);
      g.addColorStop(0, look === 'mareld' ? 'rgba(20,40,80,0.85)' : 'rgba(225,205,160,0.75)'); g.addColorStop(1, look === 'mareld' ? 'rgba(20,40,80,0)' : 'rgba(225,205,160,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, s * 0.46, s * 0.4, 0, 0, Math.PI * 2); ctx.fill();
      if (look === 'mareld') {
        ctx.strokeStyle = 'rgba(110,220,255,0.9)'; ctx.lineWidth = Math.max(1, s * 0.025); ctx.lineCap = 'round';
        for (const [dx, dy, w] of [[-0.3, 0.18, 0.2], [0.04, 0.3, 0.24], [0.2, -0.32, 0.16], [-0.34, -0.22, 0.14]]) { ctx.beginPath(); ctx.moveTo(x + dx * s, y + dy * s); ctx.quadraticCurveTo(x + (dx + w / 2) * s, y + (dy - 0.05) * s, x + (dx + w) * s, y + dy * s); ctx.stroke(); }
        ctx.fillStyle = 'rgba(160,240,255,0.95)';
        for (const [dx, dy] of [[-0.2, 0.26], [0.12, 0.36], [0.36, 0.1], [-0.38, -0.1], [0.3, -0.24], [0.0, -0.38]]) { ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, Math.max(1, s * 0.022), 0, Math.PI * 2); ctx.fill(); }
      } else {
        ctx.strokeStyle = 'rgba(120,95,60,0.8)'; ctx.lineWidth = Math.max(1, s * 0.02);
        for (const [dx, dy, r] of [[-0.3, 0.26, 0.07], [0.32, 0.28, 0.06], [0.02, 0.34, 0.05]]) {
          ctx.fillStyle = '#efe6d2'; ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, r * s, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.beginPath(); for (let t = 0; t <= 1.001; t += 0.1) { const a = t * Math.PI * 3, rr = r * s * (1 - t * 0.8); (t ? ctx.lineTo : ctx.moveTo).call(ctx, x + dx * s + Math.cos(a) * rr, y + dy * s + Math.sin(a) * rr); } ctx.stroke();
        }
        // a cluster of eggs
        ctx.fillStyle = 'rgba(255,250,235,0.9)';
        for (const [dx, dy] of [[-0.1, 0.22], [-0.05, 0.2], [-0.07, 0.25], [-0.02, 0.24]]) { ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, Math.max(1, s * 0.02), 0, Math.PI * 2); ctx.fill(); }
      }
    } else if (look === 'amber') {
      // session 14d: the Amber Tree — an old conifer trunk with golden drops of resin, one with an insect inside
      ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(x, y + s * 0.38, s * 0.3, s * 0.08, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#7a5532';
      ctx.beginPath(); ctx.moveTo(x - s * 0.16, y + s * 0.4); ctx.lineTo(x - s * 0.09, y - s * 0.42); ctx.lineTo(x + s * 0.09, y - s * 0.42); ctx.lineTo(x + s * 0.16, y + s * 0.4); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(40,25,10,0.55)'; ctx.lineWidth = Math.max(1, s * 0.015);
      for (const dx of [-0.05, 0.03]) { ctx.beginPath(); ctx.moveTo(x + dx * s, y - s * 0.36); ctx.lineTo(x + (dx * 1.4) * s, y + s * 0.36); ctx.stroke(); }
      ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1, s * 0.025);
      for (const [dx, dy, r] of [[-0.06, -0.16, 0.055], [0.06, 0.06, 0.07], [-0.04, 0.24, 0.045]]) {
        ctx.fillStyle = '#f0a830'; ctx.beginPath(); ctx.ellipse(x + dx * s, y + dy * s, r * s * 0.8, r * s, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(255,240,180,0.8)'; ctx.beginPath(); ctx.arc(x + (dx - 0.02) * s, y + (dy - 0.025) * s, r * s * 0.25, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = 'rgba(60,30,10,0.85)'; ctx.beginPath(); ctx.ellipse(x + s * 0.06, y + s * 0.065, s * 0.03, s * 0.012, 0.4, 0, Math.PI * 2); ctx.fill();
    } else if (look === 'snowHerd' || look === 'bigEggs' || look === 'antTree' || look === 'heath' || look === 'tussocks' || look === 'sealRocks') {
      home6(look, ctx, x, y, s);
    } else {
      // the ground: a patch of earth (dead leaves on it in a litter, the grove's soil), a heap of old dung
      ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(x, y + s * 0.3, s * 0.44, s * 0.12, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = look === 'herd' ? '#c9a27a' : look === 'grove' || look === 'blossom' ? '#6d5236' : look === 'nests' ? '#b08a5e' : '#7a5c3c';
      ctx.beginPath(); ctx.ellipse(x, y + s * 0.26, s * 0.42, s * 0.13, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      if (look === 'litter') {
        for (const [dx, dy, a, c] of [[-0.26, 0.24, 0.4, '#b5893a'], [0.2, 0.28, -0.5, '#8a6a2a'], [-0.02, 0.3, 1.2, '#c79a4a'], [0.3, 0.22, 0.9, '#a5772f']]) {
          ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x + dx * s, y + dy * s, s * 0.09, s * 0.035, a, 0, Math.PI * 2); ctx.fill(); }
      }
      // session 14d: Maiasaura Nests — round mud nests with a ring of eggs; the Magnolia Grove — petals on the soil
      if (look === 'nests') {
        for (const [dx, dy] of [[-0.26, 0.24], [0.26, 0.26]]) {
          ctx.fillStyle = '#8a6440'; ctx.beginPath(); ctx.ellipse(x + dx * s, y + dy * s, s * 0.14, s * 0.07, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#f2ead8'; ctx.lineWidth = Math.max(0.8, s * 0.015);
          for (const e of [-0.06, 0, 0.06]) { ctx.beginPath(); ctx.ellipse(x + (dx + e) * s, y + (dy - 0.015) * s, s * 0.03, s * 0.022, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
          ctx.lineWidth = Math.max(1, s * 0.035);
        }
      }
      if (look === 'blossom') {
        for (const [dx, dy, a] of [[-0.3, 0.24, 0.3], [0.28, 0.28, -0.6], [0.06, 0.32, 1.1], [-0.12, 0.3, -0.2]]) {
          ctx.fillStyle = '#f7d2dc'; ctx.beginPath(); ctx.ellipse(x + dx * s, y + dy * s, s * 0.04, s * 0.022, a, 0, Math.PI * 2); ctx.fill(); }
      }
      if (look === 'heap') {
        ctx.fillStyle = '#6b4f33';
        ctx.beginPath(); ctx.moveTo(x - s * 0.34, y + s * 0.28); ctx.quadraticCurveTo(x - s * 0.3, y - s * 0.12, x - s * 0.02, y - s * 0.16); ctx.quadraticCurveTo(x + s * 0.28, y - s * 0.12, x + s * 0.34, y + s * 0.28); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = 'rgba(40,25,10,0.6)'; ctx.lineWidth = Math.max(1, s * 0.02);
        for (const yy of [0.02, 0.14]) { ctx.beginPath(); ctx.moveTo(x - s * 0.24, y + yy * s); ctx.quadraticCurveTo(x, y + (yy - 0.05) * s, x + s * 0.24, y + yy * s); ctx.stroke(); }
      }
    }
    ctx.restore();
    // the creatures: one big, two small (young ones, or cells dividing)
    const plant = look === 'grove' || look === 'blossom' || look === 'heath' || look === 'tussocks';
    const big = plant ? 0.62 : 0.5, at = look === 'heath' ? [[0.02, -0.1, 0.5], [0.3, 0.02, 0.3], [-0.3, -0.02, 0.28]]
      : look === 'tussocks' ? [[0.0, -0.12, 0.56], [0.3, -0.02, 0.32], [-0.3, -0.02, 0.3]]
      : plant ? [[-0.12, -0.04, big], [0.24, 0.06, 0.36], [-0.32, 0.1, 0.28]]
      : look === 'antTree' ? [[0.28, -0.24, 0.3], [-0.29, -0.04, 0.28], [0.29, 0.14, 0.26]]
      : look === 'bigEggs' ? [[0.0, -0.16, 0.5], [-0.3, 0.06, 0.24], [0.31, 0.08, 0.22]]
      : look === 'sealRocks' ? [[-0.06, -0.12, 0.48], [0.26, -0.3, 0.28], [0.27, 0.06, 0.26]]
      : look === 'snowHerd' ? [[-0.06, -0.08, 0.52], [0.27, -0.26, 0.28], [0.28, 0.1, 0.26]]
      : look === 'amber' ? [[0.27, -0.22, 0.34], [-0.28, -0.02, 0.3], [0.28, 0.16, 0.26]]
      : look === 'nests' ? [[0.0, -0.1, 0.52], [-0.26, 0.14, 0.24], [0.27, 0.16, 0.22]]
      : look === 'heap' ? [[0.0, -0.22, 0.34], [-0.22, 0.12, 0.28], [0.22, 0.08, 0.3]]
      : [[-0.08, -0.04, big], [0.24, -0.24, 0.3], [0.22, 0.24, 0.26]];
    for (const [dx, dy, k] of at) Art.unit(u, ctx, x + dx * s, y + dy * s, s * k);
    if (o.owner === 'player') pennant(ctx, x - s * 0.34, y + s * 0.3, s * 0.42, KINGDOMS[G.kingdom].color);
  }
  // session 16h: the ground of chapter 6's homes (home() draws the creatures on it): the Reindeer Herd's snow with
  // holes dug down to the lichen and hoof prints; the Gastornis Nests — a nest of twigs on the forest floor with two
  // huge eggs and a fern; the Amber Ant Nest — a resin-dripping pine with a trail of ants up its bark and a mound of
  // needles at its foot; the Lichen Heath — grey stones with pale cushions of branched lichen; the Grass Tussocks —
  // soil with round tussocks of grass; the Seal Rocks — dark rocks at the edge of cold grey-blue water
  function home6(look, ctx, x, y, s) {
    const lw = Math.max(1, s * 0.035);
    ctx.lineWidth = lw; ctx.strokeStyle = OUT;
    const shadow = () => { ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(x, y + s * 0.3, s * 0.44, s * 0.12, 0, 0, Math.PI * 2); ctx.fill(); };
    const ground = (c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x, y + s * 0.26, s * 0.42, s * 0.13, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); };
    if (look === 'snowHerd') {
      shadow(); ground('#eef5fa');
      ctx.fillStyle = '#9aa68a'; ctx.lineWidth = Math.max(1, s * 0.02);
      for (const [dx, dy, w] of [[-0.24, 0.27, 0.09], [0.2, 0.3, 0.07]]) {
        ctx.beginPath(); ctx.ellipse(x + dx * s, y + dy * s, w * s, w * 0.45 * s, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#c9d0b8'; for (const e of [-0.4, 0, 0.4]) { ctx.beginPath(); ctx.arc(x + (dx + e * w) * s, y + (dy - 0.01) * s, Math.max(0.8, s * 0.014), 0, Math.PI * 2); ctx.fill(); } ctx.fillStyle = '#9aa68a';
      }
      ctx.fillStyle = 'rgba(90,120,150,0.6)';
      for (const [dx, dy] of [[-0.02, 0.33], [0.05, 0.31], [0.32, 0.22], [-0.36, 0.2]]) { for (const e of [-0.012, 0.012]) { ctx.beginPath(); ctx.ellipse(x + (dx + e) * s, y + dy * s, s * 0.009, s * 0.016, 0, 0, Math.PI * 2); ctx.fill(); } }
    } else if (look === 'bigEggs') {
      shadow(); ground('#5a4630');
      // a fern beside the nest
      ctx.strokeStyle = '#3f7a35'; ctx.lineWidth = Math.max(1, s * 0.022); ctx.lineCap = 'round';
      for (const a of [-2.3, -1.9, -1.5]) { ctx.beginPath(); ctx.moveTo(x - s * 0.32, y + s * 0.3); ctx.quadraticCurveTo(x - s * 0.32 + Math.cos(a) * s * 0.12, y + s * 0.3 + Math.sin(a) * s * 0.2, x - s * 0.32 + Math.cos(a) * s * 0.22, y + s * 0.3 + Math.sin(a) * s * 0.14); ctx.stroke(); }
      ctx.strokeStyle = OUT; ctx.lineWidth = lw;
      // the nest: a ring of twigs
      ctx.fillStyle = '#8a6a44'; ctx.beginPath(); ctx.ellipse(x + s * 0.06, y + s * 0.26, s * 0.24, s * 0.09, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(50,30,10,0.7)'; ctx.lineWidth = Math.max(0.8, s * 0.014);
      for (let k = 0; k < 7; k++) { const a = k * 0.9; ctx.beginPath(); ctx.moveTo(x + s * (0.06 + Math.cos(a) * 0.2), y + s * (0.26 + Math.sin(a) * 0.07)); ctx.lineTo(x + s * (0.06 + Math.cos(a + 0.5) * 0.23), y + s * (0.26 + Math.sin(a + 0.5) * 0.08)); ctx.stroke(); }
      ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1, s * 0.025);
      for (const dx of [-0.02, 0.14]) {
        ctx.fillStyle = '#f2ecdc'; ctx.beginPath(); ctx.ellipse(x + dx * s, y + s * 0.22, s * 0.065, s * 0.085, dx > 0 ? 0.25 : -0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.arc(x + (dx - 0.02) * s, y + s * 0.19, s * 0.018, 0, Math.PI * 2); ctx.fill();
      }
    } else if (look === 'antTree') {
      shadow();
      // a mound of pine needles at the foot, the trunk, drops of resin, a trail of ants up the bark
      ctx.fillStyle = '#9a7040'; ctx.beginPath(); ctx.moveTo(x - s * 0.36, y + s * 0.34); ctx.quadraticCurveTo(x, y + s * 0.02, x + s * 0.36, y + s * 0.34); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(60,40,15,0.6)'; ctx.lineWidth = Math.max(0.8, s * 0.012);
      for (const [dx, dy, a] of [[-0.2, 0.28, 0.5], [0.18, 0.27, -0.6], [-0.06, 0.24, 1.3], [0.26, 0.31, 0.2], [-0.28, 0.32, -0.3]]) { ctx.beginPath(); ctx.moveTo(x + dx * s, y + dy * s); ctx.lineTo(x + (dx + Math.cos(a) * 0.06) * s, y + (dy + Math.sin(a) * 0.03) * s); ctx.stroke(); }
      ctx.strokeStyle = OUT; ctx.lineWidth = lw;
      ctx.fillStyle = '#6b4a2e';
      ctx.beginPath(); ctx.moveTo(x - s * 0.12, y + s * 0.22); ctx.lineTo(x - s * 0.07, y - s * 0.44); ctx.lineTo(x + s * 0.07, y - s * 0.44); ctx.lineTo(x + s * 0.12, y + s * 0.22); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(30,18,6,0.6)'; ctx.lineWidth = Math.max(0.8, s * 0.014);
      for (const [y0, y1] of [[-0.36, -0.2], [-0.1, 0.06], [0.0, 0.18]]) { ctx.beginPath(); ctx.moveTo(x - s * 0.035, y + y0 * s); ctx.lineTo(x - s * 0.045, y + y1 * s); ctx.stroke(); }
      ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1, s * 0.022);
      for (const [dx, dy, r] of [[0.05, -0.28, 0.045], [-0.04, 0.0, 0.055]]) {
        ctx.fillStyle = '#f0a830'; ctx.beginPath(); ctx.ellipse(x + dx * s, y + dy * s, r * s * 0.75, r * s, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(255,240,180,0.85)'; ctx.beginPath(); ctx.arc(x + (dx - 0.012) * s, y + (dy - 0.02) * s, r * s * 0.25, 0, Math.PI * 2); ctx.fill();
      }
      // the ant trail: small dark dots in pairs climbing the trunk in a wave
      ctx.fillStyle = '#1e140c';
      for (let k = 0; k < 7; k++) { const t = k / 6, ax = x + (0.04 + Math.sin(t * 6) * 0.02) * s, ay = y + (0.2 - t * 0.58) * s; ctx.beginPath(); ctx.arc(ax, ay, Math.max(0.8, s * 0.014), 0, Math.PI * 2); ctx.arc(ax, ay - s * 0.022, Math.max(0.7, s * 0.01), 0, Math.PI * 2); ctx.fill(); }
    } else if (look === 'heath') {
      shadow(); ground('#7d7a62');
      ctx.lineWidth = Math.max(1, s * 0.025);
      for (const [dx, dy, w, h] of [[-0.24, 0.24, 0.12, 0.08], [0.22, 0.26, 0.1, 0.07]]) {
        ctx.fillStyle = '#8f9096'; ctx.beginPath(); ctx.ellipse(x + dx * s, y + dy * s, w * s, h * s, 0, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
      // cushions of pale branched lichen
      for (const [dx, dy] of [[-0.06, 0.3], [0.34, 0.22], [-0.36, 0.28], [0.1, 0.32]]) {
        ctx.fillStyle = '#d4dcc4'; ctx.lineWidth = Math.max(0.8, s * 0.015);
        for (const e of [-0.03, 0, 0.03]) { ctx.beginPath(); ctx.arc(x + (dx + e) * s, y + (dy - Math.abs(e) * 0.3 - 0.01) * s, s * 0.028, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
      }
    } else if (look === 'tussocks') {
      shadow(); ground('#6d5236');
      ctx.lineCap = 'round';
      for (const [dx, dy, k] of [[-0.24, 0.28, 1], [0.24, 0.29, 0.9], [0.0, 0.33, 0.8]]) {
        const bx = x + dx * s, by = y + dy * s;
        for (let j = 0; j < 7; j++) {
          const a = -Math.PI / 2 + (j - 3) * 0.32, L = s * 0.13 * k * (1 - Math.abs(j - 3) * 0.08);
          ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(2, s * 0.03);
          ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + Math.cos(a) * L, by + Math.sin(a) * L); ctx.stroke();
          ctx.strokeStyle = j % 2 ? '#a9c46a' : '#86a850'; ctx.lineWidth = Math.max(1, s * 0.016);
          ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + Math.cos(a) * L, by + Math.sin(a) * L); ctx.stroke();
        }
      }
    } else if (look === 'sealRocks') {
      // the cold sea below, a shelf of dark rocks above it with a white line of surf
      ctx.fillStyle = 'rgba(70,110,150,0.85)'; ctx.beginPath(); ctx.ellipse(x, y + s * 0.3, s * 0.46, s * 0.14, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#5d6168';
      ctx.beginPath(); ctx.moveTo(x - s * 0.42, y + s * 0.26); ctx.lineTo(x - s * 0.34, y + s * 0.08); ctx.lineTo(x - s * 0.12, y + s * 0.02); ctx.lineTo(x + s * 0.1, y + s * 0.06);
      ctx.lineTo(x + s * 0.3, y + s * 0.02); ctx.lineTo(x + s * 0.42, y + s * 0.2); ctx.lineTo(x + s * 0.3, y + s * 0.28); ctx.lineTo(x - s * 0.3, y + s * 0.3); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(20,25,30,0.6)'; ctx.lineWidth = Math.max(0.8, s * 0.015);
      ctx.beginPath(); ctx.moveTo(x - s * 0.12, y + s * 0.03); ctx.lineTo(x - s * 0.06, y + s * 0.18); ctx.moveTo(x + s * 0.18, y + s * 0.05); ctx.lineTo(x + s * 0.22, y + s * 0.2); ctx.stroke();
      ctx.strokeStyle = 'rgba(240,250,255,0.9)'; ctx.lineWidth = Math.max(1, s * 0.022); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x - s * 0.3, y + s * 0.34); ctx.quadraticCurveTo(x - s * 0.1, y + s * 0.38, x + s * 0.08, y + s * 0.34); ctx.quadraticCurveTo(x + s * 0.22, y + s * 0.31, x + s * 0.34, y + s * 0.33); ctx.stroke();
    }
  }
  // session 13d: the volcanic fissure of the rift (chapter 4): a long jagged crack in dark ground, a red glow deep in
  // it, puffs of steam over it
  DRAW.fissure = function (o, ctx, x, y, s) {
    ctx.save();
    ctx.fillStyle = 'rgba(40,30,25,0.55)'; ctx.beginPath(); ctx.ellipse(x, y + s * 0.08, s * 0.44, s * 0.22, -0.3, 0, Math.PI * 2); ctx.fill();
    const pts = [[-0.4, 0.26], [-0.24, 0.16], [-0.16, 0.2], [-0.02, 0.04], [0.08, 0.08], [0.2, -0.06], [0.3, -0.04], [0.42, -0.16]];
    const crack = (w) => { ctx.beginPath(); pts.forEach(([dx, dy], i) => (i ? ctx.lineTo : ctx.moveTo).call(ctx, x + dx * s, y + dy * s)); ctx.lineWidth = w; ctx.stroke(); };
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.strokeStyle = OUT; crack(Math.max(4, s * 0.14));
    ctx.strokeStyle = '#ff7043'; crack(Math.max(2, s * 0.07));
    ctx.strokeStyle = '#ffd54f'; crack(Math.max(1, s * 0.025));
    for (const [dx, dy, r] of [[-0.1, -0.12, 0.1], [0.0, -0.26, 0.12], [0.14, -0.36, 0.09], [0.26, -0.2, 0.08]]) {
      ctx.fillStyle = 'rgba(240,240,240,0.82)'; ctx.strokeStyle = 'rgba(80,80,90,0.6)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, r * s, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  };
  // a Tide Pool: a ring of rocks round bright shallow water with a glint of the sun and a trapped little fish shape
  DRAW.tidepool = function (o, ctx, x, y, s) {
    ctx.fillStyle = '#7b6a58'; ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1, s * 0.04);
    ctx.beginPath(); ctx.ellipse(x, y + s * 0.04, s * 0.42, s * 0.3, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    const g = ctx.createRadialGradient(x - s * 0.08, y - s * 0.04, 1, x, y + s * 0.04, s * 0.3);
    g.addColorStop(0, '#d9fbff'); g.addColorStop(1, '#4fc3f7');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y + s * 0.04, s * 0.3, s * 0.19, 0, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = Math.max(1, s * 0.025); ctx.stroke();
    for (const [dx, dy, r] of [[-0.36, -0.12, 0.09], [0.34, -0.14, 0.08], [0.38, 0.16, 0.08], [-0.32, 0.2, 0.08], [0, -0.26, 0.08]]) circle(ctx, x + dx * s, y + dy * s, r * s, '#9c8a74', OUT, Math.max(1, s * 0.025));
    // the trapped prey: a little shrimp-like body
    ctx.fillStyle = '#ff8a65'; ctx.beginPath(); ctx.ellipse(x + s * 0.05, y + s * 0.07, s * 0.08, s * 0.035, 0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    circle(ctx, x - s * 0.12, y - s * 0.02, s * 0.03, '#ffffff');
    if (o.used && o.used.includes((selLeaderSafe() || {}).id)) circle(ctx, x, y + s * 0.04, s * 0.42, 'rgba(0,0,0,0.25)');
  };
  // session 10d: the fossil bed. Before the dig: the spot the fossil map marks, a gold ring with a red cross (X marks
  // the spot); dug: a slab of grey shale in layers with an imprint of a soft-bodied animal
  DRAW.bed = (o, ctx, x, y, s) => {
    if (!o.dug) {
      ctx.save();
      ctx.lineWidth = Math.max(3, s * 0.1); ctx.strokeStyle = OUT;
      ctx.beginPath(); ctx.arc(x, y, s * 0.38, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = Math.max(2, s * 0.06); ctx.strokeStyle = '#ffd54f'; ctx.setLineDash([s * 0.12, s * 0.07]);
      ctx.beginPath(); ctx.arc(x, y, s * 0.38, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]); ctx.lineCap = 'round';
      const d = s * 0.15;
      for (const [w, c] of [[Math.max(4, s * 0.13), OUT], [Math.max(2.5, s * 0.08), '#e53935']]) {
        ctx.lineWidth = w; ctx.strokeStyle = c;
        ctx.beginPath(); ctx.moveTo(x - d, y - d); ctx.lineTo(x + d, y + d); ctx.moveTo(x + d, y - d); ctx.lineTo(x - d, y + d); ctx.stroke();
      }
      ctx.restore();
      return;
    }
    ctx.save();
    ctx.lineWidth = Math.max(1, s * 0.035); ctx.strokeStyle = OUT;
    const w = s * 0.7, h = s * 0.46, x0 = x - w / 2, y0 = y - h / 2;
    ['#cfc6b6', '#a99f8f', '#bdb3a2', '#8f8676'].forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(x0, y0 + i * h / 4, w, h / 4 + 0.5); });
    ctx.strokeRect(x0, y0, w, h);
    // the imprint: a body with segments and two front claws
    ctx.strokeStyle = '#4e463d'; ctx.lineWidth = Math.max(1, s * 0.03);
    ctx.beginPath(); ctx.ellipse(x + s * 0.03, y, s * 0.17, s * 0.08, 0, 0, Math.PI * 2); ctx.stroke();
    for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(x + s * 0.03 + i * s * 0.05, y - s * 0.07); ctx.lineTo(x + s * 0.03 + i * s * 0.05, y + s * 0.07); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(x - s * 0.13, y - s * 0.03); ctx.quadraticCurveTo(x - s * 0.24, y - s * 0.02, x - s * 0.22, y + s * 0.07); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - s * 0.13, y + s * 0.03); ctx.quadraticCurveTo(x - s * 0.2, y + s * 0.1, x - s * 0.16, y + s * 0.15); ctx.stroke();
    ctx.restore();
  };
  // the selected Leader without failing outside a game (the atlas, a card's picture)
  function selLeaderSafe() { return typeof G !== 'undefined' && G && G.leaders ? selLeader() : null; }

  // session 11b: the Lookout tree, a tall Archaeopteris: a straight trunk, fern-like tiers of leaves narrowing up, and a
  // little lookout platform with a yellow flag at the top (HMM3's Redwood Observatory)
  DRAW.lookout = function (o, ctx, x, y, s) {
    const lw = Math.max(1, s * 0.035);
    if (typeof G !== 'undefined' && G && G.chapter === 4) { tallConifer(ctx, x, y, s, lw); return; }
    if (typeof G !== 'undefined' && G && G.chapter === 6) { dawnRedwood(ctx, x, y, s, lw); return; }
    if (typeof G !== 'undefined' && G && G.chapter === 5) { monkeyPuzzle(ctx, x, y, s, lw); return; }
    ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(x, y + s * 0.42, s * 0.24, s * 0.06, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7a5532'; ctx.strokeStyle = OUT; ctx.lineWidth = lw;
    ctx.beginPath(); ctx.moveTo(x - s * 0.06, y + s * 0.42); ctx.lineTo(x - s * 0.035, y - s * 0.3); ctx.lineTo(x + s * 0.035, y - s * 0.3); ctx.lineTo(x + s * 0.06, y + s * 0.42); ctx.closePath(); ctx.fill(); ctx.stroke();
    for (const [dy, w, c] of [[0.22, 0.4, '#2e7d32'], [0.02, 0.32, '#388e3c'], [-0.16, 0.24, '#43a047']]) {
      ctx.fillStyle = c; ctx.beginPath();
      ctx.moveTo(x - w * s, y + (dy + 0.06) * s); ctx.quadraticCurveTo(x, y + (dy - 0.2) * s, x + w * s, y + (dy + 0.06) * s);
      ctx.quadraticCurveTo(x, y + (dy - 0.02) * s, x - w * s, y + (dy + 0.06) * s); ctx.fill(); ctx.stroke();
    }
    ctx.fillStyle = '#a1887f'; ctx.fillRect(x - s * 0.13, y - s * 0.33, s * 0.26, s * 0.05); ctx.strokeRect(x - s * 0.13, y - s * 0.33, s * 0.26, s * 0.05);
    ctx.beginPath(); ctx.moveTo(x + s * 0.1, y - s * 0.33); ctx.lineTo(x + s * 0.1, y - s * 0.48); ctx.stroke();
    ctx.fillStyle = '#ffd54f'; ctx.beginPath(); ctx.moveTo(x + s * 0.1, y - s * 0.48); ctx.lineTo(x + s * 0.24, y - s * 0.44); ctx.lineTo(x + s * 0.1, y - s * 0.4); ctx.closePath(); ctx.fill(); ctx.stroke();
  };
  // session 13c: a waterhole (HMM3's Oasis): a small blue pool with a ring of green plants round it
  DRAW.waterhole = function (o, ctx, x, y, s) {
    const lw = Math.max(1, s * 0.035);
    ctx.fillStyle = '#5f8f3a'; ctx.strokeStyle = OUT; ctx.lineWidth = lw;
    ctx.beginPath(); ctx.ellipse(x, y + s * 0.08, s * 0.4, s * 0.25, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#3d9bd6';
    ctx.beginPath(); ctx.ellipse(x, y + s * 0.08, s * 0.28, s * 0.15, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = lw;
    ctx.beginPath(); ctx.moveTo(x - s * 0.14, y + s * 0.05); ctx.quadraticCurveTo(x - s * 0.05, y, x + s * 0.04, y + s * 0.05); ctx.stroke();
    // two tufts of reeds
    ctx.strokeStyle = '#2e6b2a'; ctx.lineWidth = lw * 1.4; ctx.lineCap = 'round';
    for (const dx of [-0.32, 0.3]) {
      ctx.beginPath();
      ctx.moveTo(x + dx * s, y + s * 0.1); ctx.lineTo(x + (dx - 0.05) * s, y - s * 0.2);
      ctx.moveTo(x + dx * s, y + s * 0.1); ctx.lineTo(x + dx * s, y - s * 0.26);
      ctx.moveTo(x + dx * s, y + s * 0.1); ctx.lineTo(x + (dx + 0.05) * s, y - s * 0.2); ctx.stroke();
    }
  };
  // session 13d: chapter 4's Lookout tree, a conifer of the Petrified Forest (Agathoxylon, about 60 m): a very tall
  // straight trunk, short branches only near its top in a round crown, the lookout platform and its flag above it
  function tallConifer(ctx, x, y, s, lw) {
    ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(x, y + s * 0.42, s * 0.2, s * 0.05, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8a5a3c'; ctx.strokeStyle = OUT; ctx.lineWidth = lw;
    ctx.beginPath(); ctx.moveTo(x - s * 0.055, y + s * 0.42); ctx.lineTo(x - s * 0.03, y - s * 0.26); ctx.lineTo(x + s * 0.03, y - s * 0.26); ctx.lineTo(x + s * 0.055, y + s * 0.42); ctx.closePath(); ctx.fill(); ctx.stroke();
    for (const [dy, w, c] of [[-0.06, 0.22, '#2e6b3a'], [-0.16, 0.26, '#357a42'], [-0.26, 0.18, '#3f8a4a']]) {
      ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x, y + dy * s, w * s, s * 0.06, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    ctx.fillStyle = '#a1887f'; ctx.fillRect(x - s * 0.13, y - s * 0.35, s * 0.26, s * 0.05); ctx.strokeRect(x - s * 0.13, y - s * 0.35, s * 0.26, s * 0.05);
    ctx.beginPath(); ctx.moveTo(x + s * 0.1, y - s * 0.35); ctx.lineTo(x + s * 0.1, y - s * 0.49); ctx.stroke();
    ctx.fillStyle = '#ffd54f'; ctx.beginPath(); ctx.moveTo(x + s * 0.1, y - s * 0.49); ctx.lineTo(x + s * 0.24, y - s * 0.45); ctx.lineTo(x + s * 0.1, y - s * 0.41); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  // session 16h: chapter 6's Lookout tree, a dawn redwood (Metasequoia, about 40 m): a fluted reddish trunk that is wide
  // at its foot, a tall narrow cone of soft feathery branches in light green tiers; the lookout platform and its flag
  function dawnRedwood(ctx, x, y, s, lw) {
    ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(x, y + s * 0.42, s * 0.22, s * 0.05, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#a0523a'; ctx.strokeStyle = OUT; ctx.lineWidth = lw;
    ctx.beginPath(); ctx.moveTo(x - s * 0.12, y + s * 0.42); ctx.quadraticCurveTo(x - s * 0.06, y + s * 0.36, x - s * 0.05, y + s * 0.2); ctx.lineTo(x - s * 0.025, y - s * 0.3);
    ctx.lineTo(x + s * 0.025, y - s * 0.3); ctx.lineTo(x + s * 0.05, y + s * 0.2); ctx.quadraticCurveTo(x + s * 0.06, y + s * 0.36, x + s * 0.12, y + s * 0.42); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(70,30,15,0.7)'; ctx.lineWidth = Math.max(0.8, s * 0.012);
    for (const dx of [-0.025, 0, 0.025]) { ctx.beginPath(); ctx.moveTo(x + dx * 2.4 * s, y + s * 0.41); ctx.lineTo(x + dx * s, y + s * 0.16); ctx.stroke(); }
    // the cone of soft branches: tiers that droop at their tips, narrower up to the top
    ctx.strokeStyle = OUT; ctx.lineWidth = lw;
    const greens = ['#6aa84f', '#7cb85a', '#5c9a46', '#86c264', '#6aa84f'];
    [[0.16, 0.26], [0.06, 0.22], [-0.04, 0.18], [-0.13, 0.14], [-0.21, 0.1]].forEach(([dy, w], k) => {
      const yy = y + dy * s;
      ctx.fillStyle = greens[k];
      ctx.beginPath(); ctx.moveTo(x, yy - s * 0.1); ctx.quadraticCurveTo(x + w * 0.6 * s, yy - s * 0.04, x + w * s, yy + s * 0.05);
      ctx.quadraticCurveTo(x + w * 0.5 * s, yy + s * 0.03, x, yy + s * 0.04); ctx.quadraticCurveTo(x - w * 0.5 * s, yy + s * 0.03, x - w * s, yy + s * 0.05);
      ctx.quadraticCurveTo(x - w * 0.6 * s, yy - s * 0.04, x, yy - s * 0.1); ctx.closePath(); ctx.fill(); ctx.stroke();
      // soft needles: short strokes hanging from the tier
      ctx.strokeStyle = 'rgba(30,70,25,0.7)'; ctx.lineWidth = Math.max(0.8, s * 0.012);
      for (const d of [-0.6, -0.25, 0.25, 0.6]) { ctx.beginPath(); ctx.moveTo(x + d * w * s, yy + s * 0.0); ctx.lineTo(x + d * w * 1.08 * s, yy + s * 0.035); ctx.stroke(); }
      ctx.strokeStyle = OUT; ctx.lineWidth = lw;
    });
    ctx.fillStyle = '#a1887f'; ctx.fillRect(x - s * 0.13, y - s * 0.37, s * 0.26, s * 0.05); ctx.strokeRect(x - s * 0.13, y - s * 0.37, s * 0.26, s * 0.05);
    ctx.beginPath(); ctx.moveTo(x + s * 0.1, y - s * 0.37); ctx.lineTo(x + s * 0.1, y - s * 0.49); ctx.stroke();
    ctx.fillStyle = '#ffd54f'; ctx.beginPath(); ctx.moveTo(x + s * 0.1, y - s * 0.49); ctx.lineTo(x + s * 0.24, y - s * 0.45); ctx.lineTo(x + s * 0.1, y - s * 0.41); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  // session 14d: chapter 5's Lookout tree, a monkey puzzle (Araucaria): a tall straight trunk, branches in whorls that
  // curve up at their tips, a flat round crown on top; the lookout platform and its flag
  function monkeyPuzzle(ctx, x, y, s, lw) {
    ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(x, y + s * 0.42, s * 0.22, s * 0.05, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7d5a40'; ctx.strokeStyle = OUT; ctx.lineWidth = lw;
    ctx.beginPath(); ctx.moveTo(x - s * 0.05, y + s * 0.42); ctx.lineTo(x - s * 0.03, y - s * 0.26); ctx.lineTo(x + s * 0.03, y - s * 0.26); ctx.lineTo(x + s * 0.05, y + s * 0.42); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.lineCap = 'round';
    for (const [dy, w] of [[0.06, 0.3], [-0.06, 0.26], [-0.17, 0.21]]) {
      for (const d of [-1, 1]) {
        const bx = x, by = y + dy * s, ex = x + d * w * s, ey = by - s * 0.07;
        ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(3, s * 0.07);
        ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo(x + d * w * 0.7 * s, by + s * 0.02, ex, ey); ctx.stroke();
        ctx.strokeStyle = '#2f6b3a'; ctx.lineWidth = Math.max(1.8, s * 0.045);
        ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo(x + d * w * 0.7 * s, by + s * 0.02, ex, ey); ctx.stroke();
      }
    }
    ctx.fillStyle = '#357a42'; ctx.strokeStyle = OUT; ctx.lineWidth = lw;
    ctx.beginPath(); ctx.ellipse(x, y - s * 0.27, s * 0.17, s * 0.06, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#a1887f'; ctx.fillRect(x - s * 0.13, y - s * 0.37, s * 0.26, s * 0.05); ctx.strokeRect(x - s * 0.13, y - s * 0.37, s * 0.26, s * 0.05);
    ctx.beginPath(); ctx.moveTo(x + s * 0.1, y - s * 0.37); ctx.lineTo(x + s * 0.1, y - s * 0.49); ctx.stroke();
    ctx.fillStyle = '#ffd54f'; ctx.beginPath(); ctx.moveTo(x + s * 0.1, y - s * 0.49); ctx.lineTo(x + s * 0.24, y - s * 0.45); ctx.lineTo(x + s * 0.1, y - s * 0.41); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  // session 14d: a drift raft (chapter 5) — a tangle of floating trunks on blue water, their torn roots at one end and a
  // green crown of leaves still on one of them; grey once the selected Leader drifted this week
  DRAW.raft = function (o, ctx, x, y, s) {
    const lw = Math.max(1, s * 0.035);
    ctx.save();
    ctx.fillStyle = 'rgba(70,150,200,0.75)'; ctx.strokeStyle = 'rgba(220,245,255,0.8)'; ctx.lineWidth = lw;
    ctx.beginPath(); ctx.ellipse(x, y + s * 0.12, s * 0.46, s * 0.26, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    for (const [dy, a, len] of [[0.16, -0.12, 0.74], [0.04, 0.16, 0.66], [0.22, 0.32, 0.5]]) {
      ctx.save(); ctx.translate(x, y + dy * s); ctx.rotate(a);
      ctx.fillStyle = '#8a6a4a'; ctx.strokeStyle = OUT; ctx.lineWidth = lw;
      ctx.beginPath(); ctx.rect(-len / 2 * s, -s * 0.05, len * s, s * 0.1); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#c9a27a'; ctx.beginPath(); ctx.ellipse(len / 2 * s, 0, s * 0.025, s * 0.05, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#5d4630'; ctx.lineWidth = Math.max(1, s * 0.02); ctx.lineCap = 'round';
      for (const r of [-0.6, 0, 0.6]) { ctx.beginPath(); ctx.moveTo(-len / 2 * s, 0); ctx.lineTo(-len / 2 * s - Math.cos(r) * s * 0.08, Math.sin(r) * s * 0.08); ctx.stroke(); }
      ctx.restore();
    }
    // the green crown still on the top trunk
    for (const [dx, dy, r, c] of [[0.2, -0.12, 0.12, '#3f8a4a'], [0.3, -0.04, 0.09, '#2e6b3a'], [0.1, -0.06, 0.08, '#5aa34a']]) {
      ctx.fillStyle = c; ctx.strokeStyle = OUT; ctx.lineWidth = lw;
      ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, r * s, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    const l = selLeaderSafe();
    if (l && l.raftWeek === weekOf(G.day)) { ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.beginPath(); ctx.ellipse(x, y + s * 0.08, s * 0.46, s * 0.3, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  };
  // session 14d: the asteroid's crater (chapter 5; the impact places it, session 14e): a wide round hollow in grey ash
  // with a raised rim, a peak in its middle, glowing cracks and a column of smoke
  DRAW.crater = function (o, ctx, x, y, s) {
    const lw = Math.max(1, s * 0.035);
    ctx.save();
    ctx.fillStyle = '#7d7a76'; ctx.strokeStyle = OUT; ctx.lineWidth = lw;
    ctx.beginPath(); ctx.ellipse(x, y + s * 0.08, s * 0.46, s * 0.32, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#3d3a38';
    ctx.beginPath(); ctx.ellipse(x, y + s * 0.1, s * 0.34, s * 0.22, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5a5652'; ctx.beginPath(); ctx.ellipse(x, y + s * 0.1, s * 0.09, s * 0.06, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ff7043'; ctx.lineWidth = Math.max(1, s * 0.025); ctx.lineCap = 'round';
    for (const [a, r] of [[0.4, 0.2], [2.2, 0.24], [3.8, 0.18], [5.2, 0.22]]) { ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * s * 0.1, y + s * 0.1 + Math.sin(a) * s * 0.07); ctx.lineTo(x + Math.cos(a) * s * r * 1.2, y + s * 0.1 + Math.sin(a) * s * r * 0.8); ctx.stroke(); }
    for (const [dx, dy, r] of [[0.04, -0.12, 0.08], [-0.02, -0.26, 0.1], [0.06, -0.4, 0.08]]) {
      ctx.fillStyle = 'rgba(90,90,95,0.8)'; ctx.strokeStyle = 'rgba(40,40,45,0.6)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, r * s, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  };
  Art.object = function (o, ctx, x, y, s) { const f = DRAW[o.t]; if (f) f(o, ctx, x, y, s); };

  // a colony: a reef dome in the kingdom's colour with the kingdom's flag. Session 15d (the owner's note 9: "settlements
  // can differ in size"): it grows in three steps (Art.colonySize) — small domes join the main one, the capital's
  // with its Colony Centre level, a settlement's with what is built in it (a building; then the Town Hall of a town)
  Art.colony = function (col, ctx, x, y, s, color) {
    const n = Art.colonySize(col), r = s * (col.capital ? [0.36, 0.39, 0.42][n - 1] : [0.27, 0.29, 0.31][n - 1]);
    // the small domes behind the main one: one at step 2, two at step 3
    if (n >= 2) dome(ctx, x - r * 0.95, y + r * 0.3, r * 0.55, s, color);
    if (n >= 3) dome(ctx, x + r * 0.95, y + r * 0.3, r * 0.55, s, color);
    mainDome(col, ctx, x, y, s, color, r);
    // a town's hall tower (step 3 of a settlement), the capital's spire (step 3)
    if (n >= 3) {
      ctx.fillStyle = '#c9a877'; ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1, s * 0.03);
      ctx.beginPath(); ctx.rect(x + r * 0.55, y - r * 0.55, r * 0.3, r * 0.75); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#8a6a4a'; ctx.beginPath(); ctx.moveTo(x + r * 0.5, y - r * 0.55); ctx.lineTo(x + r * 0.7, y - r * 0.85); ctx.lineTo(x + r * 0.9, y - r * 0.55); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    // the flag on every colony of the player (a dead one keeps its pole and a grey cloth)
    pennant(ctx, x - r * 0.05, y - r * 0.85, s * (col.capital ? 0.42 : 0.36), color);
  };
  // how big a colony is drawn: 1–3. The capital: its Colony Centre level; a settlement: 1, 2 once it has a building,
  // 3 once it is a town (its Town Hall)
  Art.colonySize = function (col) {
    if (!col) return 1;
    if (col.capital) return Math.max(1, Math.min(3, (col.b && col.b.centre) || 1));
    if (col.b && col.b.townHall) return 3;
    return col.b && Object.keys(col.b).some((k) => col.b[k] > 0) ? 2 : 1;
  };
  function dome(ctx, x, y, r, s, color) {
    const g = ctx.createLinearGradient(x, y - r, x, y + r);
    g.addColorStop(0, '#fff3e0'); g.addColorStop(1, color);
    ctx.fillStyle = g; ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1, s * 0.035);
    ctx.beginPath(); ctx.moveTo(x - r, y + r * 0.7); ctx.quadraticCurveTo(x - r, y - r * 0.9, x, y - r * 0.9);
    ctx.quadraticCurveTo(x + r, y - r * 0.9, x + r, y + r * 0.7); ctx.closePath(); ctx.fill(); ctx.stroke();
    circle(ctx, x, y + r * 0.25, r * 0.18, 'rgba(40,30,20,0.55)');
  }
  function mainDome(col, ctx, x, y, s, color, r) {
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath(); ctx.ellipse(x, y + r * 0.75, r * 1.05, r * 0.32, 0, 0, Math.PI * 2); ctx.fill();
    const g = ctx.createLinearGradient(x, y - r, x, y + r);
    g.addColorStop(0, '#fff3e0'); g.addColorStop(1, color);
    ctx.fillStyle = g; ctx.strokeStyle = OUT; ctx.lineWidth = Math.max(1.2, s * 0.045);
    ctx.beginPath(); ctx.moveTo(x - r, y + r * 0.7); ctx.quadraticCurveTo(x - r, y - r * 0.9, x, y - r * 0.9);
    ctx.quadraticCurveTo(x + r, y - r * 0.9, x + r, y + r * 0.7); ctx.closePath(); ctx.fill(); ctx.stroke();
    // little round openings
    for (const [dx, dy] of [[-0.45, 0.25], [0.05, 0.05], [0.45, 0.3], [-0.1, 0.45]]) circle(ctx, x + dx * r, y + dy * r, r * 0.12, 'rgba(40,30,20,0.55)');
  }
})();
