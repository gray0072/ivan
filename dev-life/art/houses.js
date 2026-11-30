'use strict';

// Dev Life — art/houses.js: the smaller and the bigger house of session 8 in the side cut-away, in the look of the
// house with a garden (art/homes.js): 'town-house' (a terraced house: upstairs the bedroom, the landing, the kids'
// room with two beds and a small study with a door; downstairs the kitchen at the front, the hall with the stairs, a
// long living room with the dining table; a small garden with a patio and a balcony over it) and 'villa' (the big
// house: upstairs the bedroom, the landing, the older child's room with a desk, the younger ones' room with two beds
// and the office with a door; downstairs the garage — the car of the 🚗 Garage in it — the hall, a living room with a
// fireplace, the kitchen with a big dining table; a big garden with the swing, the grill, the raised bed, a terrace
// over it). Both are made by one builder from a list of rooms per floor (each room's `fill` says how it is
// furnished and gives the family's spots), so a third house is a few lines. Loaded after art/homes.js (its kit:
// HomesArt.kit) and handed to RoomsArt.register like it. Owner: session 8 (group 4: homes and the garage). Contract:
// spec/contracts.md › Drawing (RoomsArt.layout's fields: floors, windows[0] the garden and [1] the terrace,
// anchors.stairs, others).
//
//   HousesArt.LAYOUTS { artId: () => layout }   HousesArt.DRAW { artId: (ctx, L, light, opts) => void }

const HousesArt = (() => {
  const { PI, FLOOR, WALL, box, line, shadow, poster, rug } = RoomsArt.kit;
  const { UPPER, GROUND, SLAB_H, SEAT_H, KIDBED_H, BED_H, SOFA_H, MAT_Y, fa, sp, seated, deskAt, bedAt, segsOf, floorTiles, lamps, partitionAt, office, win } = HomesArt.kit;
  const U = UPPER, G = GROUND, gy = G - FLOOR, OUTER = 0.2, STAIR_W = 1.9;

  // the houses: the rooms of each floor left to right (the landing above the hall: same x), the garden's width
  const PLANS = {
    'town-house': { up: [['bedroom', 'bed', 3.0, 'bed'], ['landing', 'hall', 2.68, 'landing'], ['kids', 'kids', 3.7, 'kids2'], ['study', 'study', 2.6, 'study']],
      down: [['kitchen', 'kitchen', 3.0, 'kitchen'], ['hall', 'hall', 2.68, 'hall'], ['living', 'living', 6.42, 'living-dining']], garden: 2.6,
      walls: [['#e9ded2', '#a39cb4'], ['#ece4d8', '#b9a68e'], ['#e4ece4', '#8fb0a0'], ['#e2e6e0', '#6f8a8c']],
      wallsDown: [['#f0e8d6', '#b5a07c'], ['#ece4d8', '#b9a68e'], ['#efe6d6', '#a0b09a']], small: true },
    villa: { up: [['bedroom', 'bed', 3.4, 'bed'], ['landing', 'hall', 2.68, 'landing'], ['kid', 'kids', 2.9, 'kids1'], ['kids', 'kids', 3.7, 'kids2'], ['office', 'study', 3.2, 'study']],
      down: [['garage', 'garage', 3.4, 'garage'], ['hall', 'hall', 2.68, 'hall'], ['living', 'living', 5.0, 'living-fire'], ['kitchen', 'kitchen', 4.82, 'kitchen-dining']], garden: 4.4,
      walls: [['#ece2d6', '#9a8aa8'], ['#efe8dc', '#b9a68e'], ['#f0e6d2', '#c9a46a'], ['#e2ebe4', '#8fb0a0'], ['#e6e2d6', '#5f6f62']],
      wallsDown: [['#d9d4ca', '#a8a398'], ['#efe8dc', '#b9a68e'], ['#efe7d6', '#8a9a7a'], ['#f2ead8', '#c4b08c']], small: false }
  };

  // the layout of a plan: rooms placed with a wall between, the spots of every fill, the family's places
  function build(id) {
    const P = PLANS[id];
    const place = (list, y) => { let x = 0; return list.map(([rid, kind, w, fill]) => { const r = { id: rid, kind, x, y, w, h: FLOOR, fill }; x += w + WALL; return r; }); };
    const up = place(P.up, 0), down = place(P.down, gy);
    const IN = Math.max(up[up.length - 1].x + up[up.length - 1].w, down[down.length - 1].x + down[down.length - 1].w);
    up[up.length - 1].w = IN - up[up.length - 1].x; down[down.length - 1].w = IN - down[down.length - 1].x;
    const W = IN + OUTER + P.garden;
    const garden = { room: 'garden', x: IN + OUTER, y: gy, w: P.garden, h: FLOOR }, terrace = { room: 'terrace', x: IN + OUTER, y: 0, w: P.garden, h: U };
    const windows = [garden, terrace], lights = [], spots = {}, beds = [], cat = {};
    const partner = {}, house = { up, down };
    const hall = down.find((r) => r.fill === 'hall'), landing = up.find((r) => r.fill === 'landing');
    const V = [hall.x, hall.x + STAIR_W + 0.13];
    let desk = null, bed = null, sofa = null, eat = null, cook = null, kidDesk = null;
    for (const r of up) {
      lights.push({ id: r.id, kind: 'ceiling', x: r.x + r.w / 2, y: 0.42, owner: r.fill === 'bed' ? 'hero' : 'room', room: r.id });
      if (r.fill === 'bed') { bed = bedAt(r.id, r.x + 0.12, 2.05, U, BED_H, true); windows.push({ room: r.id, x: r.x + 1.0, y: 0.45, w: 0.9, h: 1.0 }); r.bed = bed; }
      else if (r.fill === 'landing') windows.push({ room: r.id, x: r.x + 0.78, y: 0.4, w: 0.6, h: 0.9 });
      else if (r.fill === 'kids2') {
        const a = bedAt(r.id, r.x + 0.1, 1.65, U, KIDBED_H, true), b = bedAt(r.id, r.x + r.w - 1.75, 1.65, U, KIDBED_H, false);
        beds.push({ b: a }, { b }); windows.push({ room: r.id, x: r.x + r.w / 2 - 0.375, y: 0.5, w: 0.75, h: 1.0 });
      } else if (r.fill === 'kids1') {
        const a = bedAt(r.id, r.x + 0.1, 1.8, U, BED_H, true);
        kidDesk = sp(r.id, r.x + 2.18, U, 'desk', 1, { seat: 0.4 });
        beds.unshift({ b: a, desk: kidDesk }); windows.push({ room: r.id, x: r.x + 0.63, y: 0.5, w: 0.85, h: 1.0 });
      } else if (r.fill === 'study') {
        desk = deskAt(r.id, r.x + 0.88, 1.2, U); windows.push({ room: r.id, x: r.x + 0.1, y: 0.45, w: 0.7, h: 1.1 });
        cat.catbed = sp(r.id, r.x + 1.75, U - 0.07, 'sleep', -1); cat.desk = sp(r.id, desk.pc.x + 0.02, desk.pc.y, 'keyboard', -1);
        r.door = true;
      }
    }
    let seats = null, mat = null, sill = null;
    for (const r of down) {
      lights.push({ id: r.id, kind: 'ceiling', x: r.x + r.w / 2, y: gy + 0.42, ceil: gy, owner: 'room', room: r.id });
      const at = (dx) => r.x + dx;
      if (r.fill === 'garage') windows.push({ room: r.id, x: at(0.6), y: gy + 0.45, w: 1.0, h: 0.45 });
      else if (r.fill === 'kitchen') { cook = sp(r.id, at(0.15 + 0.79), G, 'cook', 1); windows.push({ room: r.id, x: at(1.9), y: gy + 0.5, w: 0.9, h: 1.0 }); }
      else if (r.fill.indexOf('living') === 0) {
        seats = [0.68, 1.18, 1.68].map((dx) => sp(r.id, at(dx), G, 'sit', 1, { seat: SOFA_H }));
        mat = sp(r.id, at(3.1), G + MAT_Y, 'play', 1);
        windows.push({ room: r.id, x: at(0.53), y: gy + 0.5, w: 1.25, h: 1.15 });
        sill = sp(r.id, at(0.68), gy + 1.65, 'sit', 1);
        if (r.fill === 'living-dining') {
          const tx = at(r.w - 1.75);
          eat = [sp(r.id, tx - 0.12, G, 'eat', 1, { seat: SEAT_H }), sp(r.id, tx + 1.32, G, 'eat', -1, { seat: SEAT_H })];
          windows.push({ room: r.id, x: tx + 0.15, y: gy + 0.5, w: 0.9, h: 1.0 });
        }
      } else if (r.fill === 'kitchen-dining') {
        const tx = at(0.45);
        eat = [sp(r.id, tx - 0.12, G, 'eat', 1, { seat: SEAT_H }), sp(r.id, tx + 1.72, G, 'eat', -1, { seat: SEAT_H })];
        cook = sp(r.id, at(2.25 + 0.79), G, 'cook', 1);
        windows.push({ room: r.id, x: at(0.75), y: gy + 0.5, w: 0.9, h: 1.0 });
      }
    }
    const s = seats, cl = eat[0], cr = eat[1];
    const gX = garden.x;
    const swing = sp('garden', gX + 0.15 + 0.85, G, 'sit', 1, { seat: 0.45 });
    const kid = (i) => {
      const k = beds[i];
      if (!k) return i === 2 ? { play: mat, sofa: s[0] } : null;
      return { sleep: k.b.sleep, read: k.b.read, phone: k.b.read, desk: k.desk || seated(i ? cl : cr, 'write'), sofa: s[1], play: seated(s[1], 'play'),
        eat: i ? cl : cr, swing, walk: sp('garden', gX + P.garden - 0.5, G + MAT_Y, 'walk', -1) };
    };
    Object.assign(partner, { sleep: sp(bed.sleep.room, bed.sleep.x - 0.05, bed.sleep.y - 0.05, 'sleep', -1), read: bed.read, sofa: s[2], sofa2: s[0], play: s[1],
      mug: seated(cr, 'sit', { hold: 'mug' }), cook, eat: cr, phone: sp('living', s[2].x + 1.7, G, 'phone', -1), garden: sp('garden', gX + P.garden - 0.9, G, 'stand', -1),
      carry: sp('living', s[2].x + 1.3, G, 'stand', -1) });
    Object.assign(cat, { sofa: sp('living', s[1].x, G - SOFA_H, 'sleep', -1), sill, walk: sp('living', s[2].x + 1.0, G + 0.08, 'walk', 1),
      bed: sp(bed.sleep.room, bed.sleep.x + 0.4, U - BED_H, 'sleep', -1), garden: sp('garden', gX + P.garden - 0.6, G + MAT_Y, 'walk', -1) });
    const others = { partner, cat };
    for (let i = 0; i < 3; i++) { const k = kid(i); if (k) others['kid' + (i + 1)] = k; }
    const rooms = up.concat(down).map((r) => ({ id: r.id, kind: r.kind, x: r.x, y: r.y, w: r.w, h: FLOOR }))
      .concat([{ id: 'terrace', kind: 'garden', x: gX, y: 0, w: P.garden, h: U }, { id: 'garden', kind: 'garden', x: gX, y: gy, w: P.garden, h: FLOOR }]);
    return {
      id, w: W, h: G, floors: [U, G], rooms, house, plan: P,
      walls: up.slice(1).map((r) => r.x - WALL), wallsDown: down.slice(1).map((r) => r.x - WALL), doors: Object.fromEntries(up.filter((r) => r.door).map((r) => [r.id, r.x - WALL])),
      inside: IN, outer: OUTER, void: V, window: garden, windows,
      spots: { sleep: bed.sleep, study: desk.spot, side: desk.spot, work: desk.spot, hobby: s[2], family: s[0], chores: cook, eat: cl, stand: sp('hall', hall.x + 2.38, G, 'stand', 1) },
      others, lights,
      anchors: { pc: desk.pc, desk: desk.box, bed: bed.box, door: { x: hall.x + 2.33, front: true }, stairs: { x0: V[0] + 0.13, y0: G, x1: V[0] + 0.13 + STAIR_W, y1: U } },
      shared: false
    };
  }

  // ---------- drawing ----------
  function drawHouse(ctx, L, light, o) {
    const P = L.plan, IN = L.inside, V = L.void, up = L.house.up, down = L.house.down;
    const r0 = Rng.stream(Rng.hash(L.id, o.seed || 0));
    const big = !P.small;
    // the walls of both floors, the glass and the garden left out; the stairwell's wall full height
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, L.w, L.h); for (const g of L.windows) ctx.rect(g.x, g.y, g.w, g.h);
    ctx.clip('evenodd');
    const paint = (rooms, cols, y0, fy) => segsOf(rooms, cols, IN).forEach((sg) => {
      ctx.fillStyle = sg.wall; ctx.fillRect(sg.x, y0, sg.w, fy - y0);
      ctx.fillStyle = sg.dado; ctx.fillRect(sg.x, fy - 1.05, sg.w, 1.05);
      ctx.fillStyle = Palette.shade(sg.dado, -0.12); ctx.fillRect(sg.x, fy - 1.07, sg.w, 0.035);
    });
    paint(up, P.walls, 0, U);
    paint(down, P.wallsDown, gy, G);
    ctx.fillStyle = P.walls[1][0]; ctx.fillRect(V[0] - WALL / 2, U - 1.1, V[1] - V[0] + WALL / 2, gy - U + 1.12);
    for (const [y0, y1] of [[0, U], [gy, G]]) {
      const gr = ctx.createLinearGradient(0, y0, 0, y1);
      gr.addColorStop(0, 'rgba(70, 50, 40, 0.16)'); gr.addColorStop(0.35, 'rgba(70, 50, 40, 0)'); gr.addColorStop(1, 'rgba(70, 50, 40, 0.08)');
      ctx.fillStyle = gr; ctx.fillRect(0, y0, IN, y1 - y0);
    }
    ctx.restore();
    for (const [rooms, cols, fy] of [[up, P.walls, U], [down, P.wallsDown, G]]) {
      rooms.forEach((rm, i) => { ctx.fillStyle = Palette.shade(cols[i][1], -0.25); ctx.fillRect(i ? rm.x - WALL / 2 : 0, fy - 0.09, rm.w + WALL, 0.09); });
    }
    ctx.fillStyle = Palette.shade('#e9dcc6', 0.25); ctx.fillRect(0, 0, IN, 0.05);
    // the floor band: planks, the garage's concrete, the kitchen's tiles, the lawn
    RoomsArt.kit.floor(ctx, L, light);
    const lawn = '#86b064';
    for (const r of down) {
      if (r.fill === 'garage') { ctx.fillStyle = '#b8b3aa'; ctx.fillRect(r.x, G, r.w + 0.06, 0.34); }
      if (r.fill === 'kitchen') floorTiles(ctx, r.x, r.w, '#e6e0d4', '#c4bcae', G);
      if (r.fill === 'kitchen-dining') floorTiles(ctx, r.x + 2.1, r.w - 2.1, '#e6e0d4', '#c4bcae', G);
    }
    ctx.fillStyle = lawn; ctx.fillRect(IN, G, L.w - IN, 0.34);
    ctx.strokeStyle = Palette.shade(lawn, -0.18); ctx.lineWidth = 0.012;
    for (let x = IN + 0.05; x < L.w; x += 0.09) { ctx.beginPath(); ctx.moveTo(x, G + 0.06 + (x * 7 % 0.2)); ctx.lineTo(x + 0.02, G + (x * 7 % 0.2)); ctx.stroke(); }
    const winOf = (room, i) => L.windows.filter((g) => g.room === room)[i || 0];
    const KID = ['#8a72a8', '#5f9ac8', '#e3a35a'];
    // ---- upstairs ----
    for (const r of up) {
      const g = winOf(r.id), at = (dx) => r.x + dx;
      if (r.fill === 'bed') {
        win(ctx, L, g, big ? '#9a8aa8' : '#a89ab8', true);
        fa(ctx, 'double-bed', at(0.12), U, { facing: -1, color: big ? '#d9c8b8' : '#c9b8a6', board: big ? '#6e5a4a' : '#7a8a8c' });
        fa(ctx, 'nightstand', at(2.24), U);
        if (r.w > 3.1) fa(ctx, 'plant-floor', at(2.75), U, { w: 0.4, h: 1.0, seed: 3 });
      } else if (r.fill === 'landing') {
        win(ctx, L, g, '#e9dcc6', true);
        poster(ctx, at(2.2), 0.75, 0.42, 0.55, 'photos', r0);
      } else if (r.fill === 'kids2') {
        win(ctx, L, g, '#6b9a7a', true);
        poster(ctx, at(0.35), 0.7, 0.5, 0.6, 'game', r0); poster(ctx, at(r.w - 0.9), 0.75, 0.55, 0.4, 'map', r0);
        fa(ctx, 'kids-bed', at(0.1), U, { w: 1.65, facing: -1, color: KID[1], toy: '#c9a46a' });
        fa(ctx, 'kids-bed', at(r.w - 1.75), U, { w: 1.65, facing: 1, color: KID[2], toy: '#a9cbe0' });
      } else if (r.fill === 'kids1') {
        win(ctx, L, g, '#b8a0c0', true);
        poster(ctx, at(1.95), 0.75, 0.42, 0.6, 'band', r0);
        fa(ctx, 'bed', at(0.1), U, { w: 1.8, facing: -1, color: KID[0], wood: '#e8dccb' });
        fa(ctx, 'kids-desk', at(1.96), U, { w: 0.85, color: '#f2efe8', chairColor: '#b8a0c0' });
      } else if (r.fill === 'study') {
        win(ctx, L, g, '#5f7088', true);
        office(ctx, at(0.88), Math.min(1.2, r.w - 1.0), U, o, r.x, r.x + r.w, true);
      }
    }
    // ---- downstairs ----
    for (const r of down) {
      const g = winOf(r.id), at = (dx) => r.x + dx;
      if (r.fill === 'garage') {
        win(ctx, L, g, '#a8a398', true);
        fa(ctx, 'workbench', at(0.15), G, { w: 1.6 });
        const car = (o.cars || [])[0];
        if (car && typeof CarsArt !== 'undefined') CarsArt.draw(ctx, car, at(0.1), G + 0.05, r.w - 0.2, {});
        else fa(ctx, 'bike', at(1.9), G, { w: 1.05, color: '#4f8a96' });
      } else if (r.fill === 'kitchen') {
        fa(ctx, 'kitchen', at(0.15), G, { w: 1.7, style: 'modern', drawing: true, coffee: true });
        win(ctx, L, g, '#e9dcc6', true);
      } else if (r.fill === 'hall') {
        fa(ctx, 'stairs', at(0.13), G, { w: STAIR_W, h: G - U, facing: 1 });
        fa(ctx, 'coat-rack', at(2.08), G, { w: 0.5, coats: [['#7a5a46', 0.3], ['#c25b4b', 0.22]] });
      } else if (r.fill.indexOf('living') === 0) {
        rug(ctx, at(0.1), 2.3);
        win(ctx, L, g, big ? '#8a9a7a' : '#c9a46a', true);
        fa(ctx, big ? 'big-sofa' : 'sofa', at(0.18), G, { w: big ? 2.3 : 2.0, color: big ? '#6f7f8f' : '#9a8a7a', cushion: '#e8b7b0', cushion2: '#e3b04a' });
        if (r.fill === 'living-fire') { fireplace(ctx, at(2.75), G); fa(ctx, 'tv', at(3.75), G, { w: 1.1, year: 2034 }); }
        else fa(ctx, 'tv', at(2.38), G, { w: 1.3, year: 2030 });
        fa(ctx, 'plant-floor', at(r.fill === 'living-fire' ? 4.6 : 3.85), G, { w: 0.4, h: 1.1 });
        if (r.fill === 'living-dining') {
          const tx = at(r.w - 1.75);
          win(ctx, L, winOf(r.id, 1), '#e9dcc6', true);
          fa(ctx, 'dining-table', tx, G, { w: 1.2 });
        }
      } else if (r.fill === 'kitchen-dining') {
        win(ctx, L, g, '#e9dcc6', true);
        fa(ctx, 'dining-table', at(0.45), G, { w: 1.6 });
        fa(ctx, 'kitchen', at(2.25), G, { w: Math.min(2.45, r.w - 2.35), style: 'future', drawing: true, coffee: true });
      }
    }
    // the slab between the floors, open over the stairs; the railing at the landing
    for (const [a, w] of [[0, V[0]], [V[1], IN - V[1]]]) {
      ctx.fillStyle = Palette.shade(light.floor, 0.06); ctx.fillRect(a, U, w, 0.08);
      ctx.fillStyle = '#5a4c48'; ctx.fillRect(a, U + 0.08, w, SLAB_H - 0.08);
      ctx.fillStyle = Palette.shade('#e9dcc6', 0.2); ctx.fillRect(a, gy, w, 0.04);
    }
    line(ctx, V[0], U - 0.9, V[1], U - 0.9, '#3e4450', 0.03);
    for (let x = V[0] + 0.05; x <= V[1]; x += 0.12) line(ctx, x, U, x, U - 0.9, '#3e4450', 0.012);
    lamps(ctx, L);
    for (const r of up.slice(1)) partitionAt(ctx, r.x - WALL, U, r.door ? '#e8e2d6' : null);
    for (const r of down.slice(1)) partitionAt(ctx, r.x - WALL, G);
    // the outer wall with its doors to the terrace and the garden
    for (const fy of [U, G]) {
      ctx.fillStyle = '#5a4c48'; ctx.fillRect(IN, fy - FLOOR, L.outer, FLOOR - 2.1);
      ctx.fillStyle = '#6d5d57'; ctx.fillRect(IN, fy - 2.13, L.outer, 0.03);
      ctx.fillStyle = '#f3efe8'; ctx.fillRect(IN - 0.05, fy - 2.1, 0.05, 2.1); ctx.fillRect(IN + L.outer, fy - 2.1, 0.05, 2.1);
    }
    ctx.fillStyle = '#5a4c48'; ctx.fillRect(IN, U, L.outer, SLAB_H);
    // the terrace (a balcony for the terraced house): its deck on posts, the railing, a bench and pots, the lights
    const X0 = IN + L.outer, X1 = L.w;
    for (const x of [X0 + 0.12, X1 - 0.16]) box(ctx, x - 0.05, U + SLAB_H, 0.1, G - U - SLAB_H, '#8a6040', 0.01);
    box(ctx, X0, U, X1 - X0, 0.06, '#c9a46a', 0.006);
    box(ctx, X0, U + 0.06, X1 - X0, SLAB_H - 0.06, '#8a6040', 0.006);
    line(ctx, X0, U - 0.95, X1 - 0.04, U - 0.95, '#3e4450', 0.03);
    for (let x = X0 + 0.04; x < X1; x += 0.14) line(ctx, x, U, x, U - 0.95, '#3e4450', 0.012);
    fa(ctx, 'bench', X0 + 0.45, U, { w: 1.1, color: '#c9a46a' });
    fa(ctx, 'plant-floor', X1 - 0.6, U, { w: 0.45, h: 1.0, pot: '#c97c5d', seed: 4 });
    ctx.strokeStyle = '#3e4450'; ctx.lineWidth = 0.008; ctx.beginPath(); ctx.moveTo(X0, 0.35);
    const n = Math.max(3, Math.round((X1 - X0) / 0.5));
    for (let i = 1; i <= n; i++) ctx.quadraticCurveTo(X0 + (i - 0.5) * (X1 - X0) / n, 0.5, X0 + i * (X1 - X0) / n, 0.35);
    ctx.stroke();
    for (let i = 0; i < 2 * n; i++) { ctx.fillStyle = ['#f2c84a', '#e8b7b0', '#a9cbe0'][i % 3]; ctx.beginPath(); ctx.arc(X0 + (i + 0.5) * (X1 - X0) / (2 * n), 0.42 + 0.03 * Math.sin(i * 1.7), 0.025, 0, 2 * PI); ctx.fill(); }
    // the garden: the fence, the swing, the raised bed, a bush; the big one also the grill and the robot mower
    fa(ctx, 'fence', X0 + 0.05, G, { w: X1 - X0 - 0.1 });
    fa(ctx, 'swing', X0 + 0.15, G, { w: 1.7 });
    if (big) {
      fa(ctx, 'grill', X0 + 2.0, G, { w: 0.6 });
      fa(ctx, 'bush', X1 - 1.6, G, { w: 1.0, h: 0.8, flowers: '#f2c84a' });
      fa(ctx, 'garden-bed', X1 - 1.15, G, { w: 1.0 });
      fa(ctx, 'mower', X0 + 2.8, G + 0.24, { w: 0.5 });
    } else fa(ctx, 'garden-bed', X1 - 0.75, G, { w: 0.65 });
  }
  // a fireplace with a log fire (the big house's living room)
  function fireplace(ctx, x, fy) {
    shadow(ctx, x + 0.04, fy - 1.2, 0.9, 1.2);
    box(ctx, x, fy - 1.15, 0.9, 1.15, '#d9cdb8', 0.02);
    box(ctx, x - 0.06, fy - 1.22, 1.02, 0.08, '#b8a684', 0.01);
    box(ctx, x + 0.18, fy - 0.62, 0.54, 0.56, '#2b2e35', 0.03);
    ctx.fillStyle = '#e3833a'; ctx.beginPath(); ctx.moveTo(x + 0.3, fy - 0.1); ctx.quadraticCurveTo(x + 0.45, fy - 0.5, x + 0.6, fy - 0.1); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f2c84a'; ctx.beginPath(); ctx.moveTo(x + 0.38, fy - 0.1); ctx.quadraticCurveTo(x + 0.45, fy - 0.32, x + 0.52, fy - 0.1); ctx.closePath(); ctx.fill();
    box(ctx, x + 0.25, fy - 0.12, 0.4, 0.05, '#6e4a31', 0.02);
  }

  const LAYOUTS = { 'town-house': () => build('town-house'), villa: () => build('villa') };
  const DRAW = { 'town-house': drawHouse, villa: drawHouse };
  RoomsArt.register(LAYOUTS, DRAW);
  return { LAYOUTS, DRAW };
})();
