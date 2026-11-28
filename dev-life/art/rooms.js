'use strict';

// Dev Life — art/rooms.js: the homes in a side cut-away, like a doll's house with the front wall taken away: their
// layout in metres (the rooms, the window, the spots where each activity happens, the lights and the props' anchors)
// and the drawing of what does not move (walls, floor, furniture, posters, shelves) in plain daylight colours —
// render/scene.js caches that drawing as a sprite, then puts the window's view behind it, the people and the
// devices on it, and the light of the hour over it. The glass of the window is left unpainted (the scene draws the
// outside there first). Session 1 drew the dorm (shared with Max); session 2 adds the shared flat with friends (a
// 3-room flat: the hero's room, the hall, the shared kitchen, Max's room; a third flatmate behind the hall's door);
// any other home id gets a neutral one-room layout with a bed, a desk and a table, so every fixture draws. Owner: session 1 · track B (look frame) (the
// dorm); session 2 · track C (dorm, shared flat); session 4 · track D (the other homes). Contract:
// spec/contracts.md › Drawing.
//
//   RoomsArt.layout(homeId) → { id, w, h, rooms: [{ id, kind, x, y, w, h }], window: { room, x, y, w, h }, windows,
//       spots: { act: { room, x, y, pose, facing } }, others: { who: { pose: { x, y, pose, facing } } },
//       lights: [{ id, kind: 'ceiling' | 'desk', x, y, owner }], anchors: { pc, desk, bed, … } }
//     Units are metres; x to the right and y DOWN from the top-left corner of the home's inside; a room's floor is
//     at y + h. A spot's (x, y) is the support point of HeroArt.draw (the floor under the feet or the seat, the
//     mattress under the hips). In the dorm, which is one room, `rooms` lists its corners (Max's, the desks, the
//     kitchen nook, the hero's bed) with no walls between them. `others` holds the spots of the people who live
//     there (Max). anchors.pc is where the hero's machine stands (on the desk's top: the end of the keyboard
//     nearest the sitter), anchors.desk the desk's box (Scene.pick), lights[].x/y the lamp's bulb.
//   RoomsArt.draw(ctx, layout, cam, light, opts)  cam = { x, y, scale } (the layout's (0, 0) at canvas (x, y), px
//     per metre); light = Palette.at(…) (only its wall tints are used: the light itself is the scene's);
//     opts = { desk: S.desk.items, seed }
//
// Also in a layout: `windows` (every window; `window` is the first), `walls` (the partitions, seen cut), a light's
// `room`, an others' spot's `room` and `hold`, anchors.door ({ x, front }: where the hero leaves and comes back;
// front = through the front wall, the one taken away) and anchors.maxPc.user. The shared flat's id is
// 'shared-flat': data/homes.js does not define it yet (session 4 · track A, spec/life.md › Home: { id:
// 'shared-flat', name: 'Shared flat with friends', from: '2010', rent: 3800, rooms: ['bed', 'kitchen', 'bed'],
// space: 'small-desk', dist: 'inner', shared: true, art: 'shared-flat' }).
//
// Session 4 · track D adds the other homes (spec/life.md › Home), their furniture drawn by art/furniture.js:
// 'room' (a rented room in a flat: the hero's room, the hall, the flatmates' kitchen; the third flatmate of the
// shared flat lives there too), 'rented-studio' (one room: the bed, the desk by the window, a small sofa, a
// kitchenette), 'rented-flat-2' (the bedroom with a real desk, the hall, the living room with the TV and the
// kitchen), 'own-flat-2' (the bedroom with the crib, the living room with the desk corner, the kitchen with the
// table), 'own-flat-3' (a study with a door, the bedroom with the crib, the living room and kitchen with the play
// mat and the high chair), 'house-garden' (two floors: the bedroom, Mia's and Leo's rooms, the office with a door
// upstairs; the workshop in the garage, the hall with the stairs, the living room, the kitchen downstairs; the
// garden with the swing, the raised bed and the fence) and 'parents-home' (the parents' flat: the hero's old room,
// their living room and their old kitchen, whose table is the workplace). Their layouts add `others` spots for the
// family (partner, kid1..kid3, baby, cat; the flatmate `mate` of the rented room; mum and dad at the parents'),
// read by PeopleArt.household (art/people.js); a spot may carry `seat` (the seat's height, metres). The house's
// layout has two floor lines (`floors: [upper, ground]`, h = the ground floor's), its garden and the terrace over it
// are windows[0] and [1] (glass the scene paints the sky, the city and the tree into, a storey high each so the city
// keeps a window's scale; the fence, the swing and the terrace's railing stand in front of it) and anchors.stairs
// { x0, y0, x1, y1 } is the flight from the hall up. The desk's look comes from opts.desk (S.desk.items) and
// opts.extras (S.desk.extras).
// CONTRACT: render/scene.js passes opts.desk only (and keys its sprite by the chair): until it passes opts.extras,
// the new homes read S.desk.extras when opts.desk is that state's S.desk.items. The scene walks the hero on the
// ground floor line (L.h) and sets him at an upstairs spot when he gets there; anchors.stairs is for a walk up.

const RoomsArt = (() => {
  const PI = Math.PI;
  const W = Palette.WOOD, F = Palette.FABRIC, MT = Palette.METAL;

  // ---------- layouts ----------
  const FLOOR = 2.7;                       // the dorm's ceiling height; the floor line is y = FLOOR
  const MATTRESS = FLOOR - 0.52;           // the beds' top
  const DESK_TOP = FLOOR - 0.76;
  const LAYOUTS = {
    dorm: () => ({
      id: 'dorm', w: 7.0, h: FLOOR,
      rooms: [
        { id: 'max', kind: 'bed', x: 0, y: 0, w: 2.1, h: FLOOR },
        { id: 'desks', kind: 'desk', x: 2.1, y: 0, w: 2.35, h: FLOOR },
        { id: 'nook', kind: 'kitchen', x: 4.45, y: 0, w: 0.6, h: FLOOR },
        { id: 'bed', kind: 'bed', x: 5.05, y: 0, w: 1.95, h: FLOOR }
      ],
      window: { room: 'desks', x: 3.32, y: 0.5, w: 1.16, h: 1.28 },
      spots: {
        sleep:  { room: 'bed', x: 5.98, y: MATTRESS, pose: 'sleep', facing: 1 },
        study:  { room: 'desks', x: 3.46, y: FLOOR, pose: 'desk', facing: 1 },
        side:   { room: 'desks', x: 3.46, y: FLOOR, pose: 'desk', facing: 1 },
        work:   { room: 'desks', x: 3.46, y: FLOOR, pose: 'desk', facing: 1 },
        hobby:  { room: 'bed', x: 6.38, y: MATTRESS, pose: 'read', facing: -1 },
        family: { room: 'bed', x: 5.4, y: FLOOR, pose: 'phone', facing: 1 },      // a call home
        chores: { room: 'nook', x: 4.33, y: FLOOR, pose: 'stand', facing: 1 },
        stand:  { room: 'desks', x: 3.0, y: FLOOR, pose: 'stand', facing: 1 }
      },
      others: {
        max: {
          sleep: { x: 1.1, y: MATTRESS, pose: 'sleep', facing: -1 },
          desk:  { x: 2.96, y: FLOOR, pose: 'desk', facing: -1 },
          read:  { x: 0.62, y: MATTRESS, pose: 'read', facing: 1 },
          phone: { x: 1.4, y: FLOOR, pose: 'phone', facing: -1 },
          sit:   { x: 1.5, y: FLOOR, pose: 'sit', facing: 1 }
        }
      },
      lights: [
        { id: 'ceiling', kind: 'ceiling', x: 3.9, y: 0.42, owner: 'hero' },
        { id: 'max-lamp', kind: 'desk', x: 2.47, y: DESK_TOP - 0.33, owner: 'max' }
      ],
      anchors: {
        pc: { x: 3.86, y: DESK_TOP }, maxPc: { x: 2.6, y: DESK_TOP },
        desk: { x: 3.28, y: DESK_TOP - 0.45, w: 1.17, h: 0.45 + 0.76 },
        bed: { x: 5.05, y: MATTRESS - 0.3, w: 1.9, h: 0.82 },
        door: { x: 4.72, front: true }
      },
      shared: true
    }),

    // the shared flat with friends (spec/life.md › Home, 3rd year+): a 3-room flat — the hero's room, the hall with
    // the front door and the third flatmate's door, the shared kitchen with its table, Max's room
    'shared-flat': () => ({
      id: 'shared-flat', w: 12.32, h: FLOOR,
      rooms: [
        { id: 'room', kind: 'bed', x: 0, y: 0, w: 3.5, h: FLOOR },
        { id: 'hall', kind: 'hall', x: 3.62, y: 0, w: 2.0, h: FLOOR },
        { id: 'kitchen', kind: 'kitchen', x: 5.74, y: 0, w: 3.16, h: FLOOR },
        { id: 'max', kind: 'bed', x: 9.02, y: 0, w: 3.3, h: FLOOR }
      ],
      walls: [3.5, 5.62, 8.9],          // the partitions' left edges (WALL thick), seen cut, a doorway in each
      window: { room: 'room', x: 2.3, y: 0.5, w: 1.0, h: 1.28 },
      windows: [
        { room: 'room', x: 2.3, y: 0.5, w: 1.0, h: 1.28 },
        { room: 'kitchen', x: 7.62, y: 0.55, w: 1.0, h: 1.15 },
        { room: 'max', x: 9.6, y: 0.55, w: 0.9, h: 1.1 }
      ],
      spots: {
        sleep:  { room: 'room', x: 1.1, y: MATTRESS, pose: 'sleep', facing: -1 },
        study:  { room: 'room', x: 2.36, y: FLOOR, pose: 'desk', facing: 1 },
        side:   { room: 'room', x: 2.36, y: FLOOR, pose: 'desk', facing: 1 },
        work:   { room: 'room', x: 2.36, y: FLOOR, pose: 'desk', facing: 1 },
        hobby:  { room: 'room', x: 0.62, y: MATTRESS, pose: 'read', facing: 1 },
        family: { room: 'room', x: 1.95, y: FLOOR, pose: 'phone', facing: 1 },      // a call home
        chores: { room: 'kitchen', x: 6.5, y: FLOOR, pose: 'cook', facing: 1 },     // cooking for the flat
        stand:  { room: 'room', x: 3.0, y: FLOOR, pose: 'stand', facing: 1 },
        eat:    { room: 'kitchen', x: 7.5, y: FLOOR, pose: 'eat', facing: 1 }
      },
      others: {
        max: {
          sleep:  { room: 'max', x: 10.1, y: MATTRESS, pose: 'sleep', facing: -1 },
          desk:   { room: 'max', x: 11.51, y: FLOOR, pose: 'desk', facing: 1 },
          read:   { room: 'max', x: 9.62, y: MATTRESS, pose: 'read', facing: 1 },
          phone:  { room: 'max', x: 11.05, y: FLOOR, pose: 'phone', facing: -1 },
          guitar: { room: 'max', x: 10.55, y: FLOOR, pose: 'sit', facing: 1, hold: 'guitar' },
          eat:    { room: 'kitchen', x: 8.72, y: FLOOR, pose: 'eat', facing: -1 },
          mug:    { room: 'kitchen', x: 8.72, y: FLOOR, pose: 'sit', facing: -1, hold: 'mug' },
          cook:   { room: 'kitchen', x: 6.5, y: FLOOR, pose: 'cook', facing: 1 },
          sit:    { room: 'max', x: 10.55, y: FLOOR, pose: 'sit', facing: 1 }
        },
        mate: {
          eat:    { room: 'kitchen', x: 7.5, y: FLOOR, pose: 'eat', facing: 1 },
          mug:    { room: 'kitchen', x: 7.5, y: FLOOR, pose: 'sit', facing: 1, hold: 'mug' },
          cook:   { room: 'kitchen', x: 6.5, y: FLOOR, pose: 'cook', facing: 1 },
          phone:  { room: 'hall', x: 5.05, y: FLOOR, pose: 'phone', facing: -1 },
          sit:    { room: 'kitchen', x: 7.5, y: FLOOR, pose: 'sit', facing: 1 }
        }
      },
      lights: [
        { id: 'ceiling', kind: 'ceiling', x: 1.75, y: 0.42, owner: 'hero', room: 'room' },
        { id: 'kitchen', kind: 'ceiling', x: 8.12, y: 0.5, owner: 'room', room: 'kitchen' },
        { id: 'max-lamp', kind: 'desk', x: 12.02, y: DESK_TOP - 0.33, owner: 'max', room: 'max' }
      ],
      anchors: {
        pc: { x: 2.76, y: DESK_TOP }, maxPc: { x: 11.91, y: DESK_TOP, user: -1 },
        desk: { x: 2.18, y: DESK_TOP - 0.45, w: 1.19, h: 1.21 },
        bed: { x: 0.1, y: MATTRESS - 0.3, w: 1.95, h: 0.82 },
        door: { x: 4.22 }
      },
      shared: true
    })
  };

  // a home the session has not drawn yet: one plain room with a bed, a desk under the window and a table
  function neutral(id) {
    return {
      id: id || 'home', w: 6.0, h: FLOOR, neutral: true,
      rooms: [{ id: 'room', kind: 'bed', x: 0, y: 0, w: 6.0, h: FLOOR }],
      window: { room: 'room', x: 2.7, y: 0.5, w: 1.2, h: 1.28 },
      spots: {
        sleep:  { room: 'room', x: 1.05, y: MATTRESS, pose: 'sleep', facing: -1 },
        study:  { room: 'room', x: 2.85, y: FLOOR, pose: 'desk', facing: 1 },
        side:   { room: 'room', x: 2.85, y: FLOOR, pose: 'desk', facing: 1 },
        work:   { room: 'room', x: 2.85, y: FLOOR, pose: 'desk', facing: 1 },
        hobby:  { room: 'room', x: 4.9, y: FLOOR, pose: 'sit', facing: -1 },
        family: { room: 'room', x: 4.6, y: FLOOR, pose: 'stand', facing: 1 },
        chores: { room: 'room', x: 5.3, y: FLOOR, pose: 'stand', facing: 1 },
        stand:  { room: 'room', x: 4.2, y: FLOOR, pose: 'stand', facing: 1 }
      },
      others: {},
      lights: [{ id: 'ceiling', kind: 'ceiling', x: 3.3, y: 0.42, owner: 'hero' }],
      anchors: {
        pc: { x: 3.2, y: DESK_TOP },
        desk: { x: 2.65, y: DESK_TOP - 0.45, w: 1.3, h: 1.21 },
        bed: { x: 0.1, y: MATTRESS - 0.3, w: 1.95, h: 0.82 },
        door: { x: 5.7, front: true }
      },
      shared: false
    };
  }

  const made = {};
  function layout(homeId) {
    const home = typeof HOMES !== 'undefined' ? HOMES.find((h) => h.id === homeId) : null;
    const art = (home && home.art) || homeId;
    const key = String(art);
    if (!made[key]) made[key] = LAYOUTS[art] ? LAYOUTS[art]() : neutral(key);
    return made[key];
  }

  // ---------- small helpers (metres) ----------
  function rrect(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  }
  function box(ctx, x, y, w, h, col, r) { rrect(ctx, x, y, w, h, r || 0.015); ctx.fillStyle = col; ctx.fill(); }
  function line(ctx, x1, y1, x2, y2, col, w) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.stroke(); }
  // a soft contact shadow on the wall or the floor behind a thing
  function shadow(ctx, x, y, w, h) { ctx.fillStyle = 'rgba(60, 40, 30, 0.10)'; rrect(ctx, x, y, w, h, 0.04); ctx.fill(); }

  // ---------- the room's shell: walls, floor, ceiling ----------
  function shell(ctx, L, light, opts) {
    const wall = opts.wall || light.wall, low = opts.dado || '#8fa79a';
    // the wall painted in segments (a flat's rooms each have their own colours), the windows' glass left out
    const segs = opts.segments || [{ x: 0, w: L.w, wall, dado: low }];
    const wins = L.windows || (L.window ? [L.window] : []);
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, L.w, L.h); for (const g of wins) ctx.rect(g.x, g.y, g.w, g.h);
    ctx.clip('evenodd');
    for (const sg of segs) {
      ctx.fillStyle = sg.wall || wall;
      ctx.fillRect(sg.x, 0, sg.w, L.h);
      // the lower wall in a painted colour (an old dorm's two-tone wall), a rail between
      ctx.fillStyle = sg.dado || low;
      ctx.fillRect(sg.x, L.h - 1.05, sg.w, 1.05);
      ctx.fillStyle = Palette.shade(sg.dado || low, -0.12);
      ctx.fillRect(sg.x, L.h - 1.07, sg.w, 0.035);
    }
    // a faint vertical gradient: darker up under the ceiling, warmer down low
    const gr = ctx.createLinearGradient(0, 0, 0, L.h);
    gr.addColorStop(0, 'rgba(70, 50, 40, 0.16)');
    gr.addColorStop(0.35, 'rgba(70, 50, 40, 0)');
    gr.addColorStop(1, 'rgba(70, 50, 40, 0.08)');
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, L.w, L.h);
    // the corners of the cut-away: a shade at both ends
    const side = (x0, dir) => {
      const s = ctx.createLinearGradient(x0, 0, x0 + dir * 0.35, 0);
      s.addColorStop(0, 'rgba(60, 40, 30, 0.22)'); s.addColorStop(1, 'rgba(60, 40, 30, 0)');
      ctx.fillStyle = s; ctx.fillRect(Math.min(x0, x0 + dir * 0.35), 0, 0.35, L.h);
    };
    side(0, 1); side(L.w, -1);
    ctx.restore();
    // the skirting board
    for (const sg of segs) { ctx.fillStyle = Palette.shade(sg.dado || low, -0.25); ctx.fillRect(sg.x, L.h - 0.09, sg.w, 0.09); }
    // the ceiling's cornice
    ctx.fillStyle = Palette.shade(wall, 0.25);
    ctx.fillRect(0, 0, L.w, 0.05);
    ctx.fillStyle = 'rgba(60, 40, 30, 0.12)';
    ctx.fillRect(0, 0.05, L.w, 0.02);
  }

  // the floor band in front: planks seen a little from above (the doll's house's floor)
  function floor(ctx, L, light) {
    const d = 0.34;
    const y = L.h;
    ctx.fillStyle = light.floor;
    ctx.fillRect(0, y, L.w, d);
    ctx.strokeStyle = Palette.shade(light.floor, -0.12);
    ctx.lineWidth = 0.012;
    for (let i = 1; i < 3; i++) line(ctx, 0, y + i * d / 3, L.w, y + i * d / 3, Palette.shade(light.floor, -0.1), 0.01);
    const r = Rng.stream(Rng.hash('planks', L.id));
    for (let row = 0; row < 3; row++) {
      let x = r.range(0, 1.2);
      while (x < L.w) { line(ctx, x, y + row * d / 3 + 0.01, x, y + (row + 1) * d / 3 - 0.01, Palette.shade(light.floor, -0.14), 0.01); x += r.range(0.9, 1.6); }
    }
    // the light edge of the floor and the shade under the wall
    ctx.fillStyle = 'rgba(40, 25, 15, 0.18)';
    ctx.fillRect(0, y, L.w, 0.04);
  }

  // ---------- the window: the frame, the sill, the curtains, a radiator ----------
  function windowFrame(ctx, L, win) {
    const g = win || L.window;
    const fr = '#f3efe8', frS = '#d8d1c6';
    const t = 0.06;
    ctx.save();
    // the deep reveal around the glass
    ctx.fillStyle = 'rgba(80, 60, 50, 0.16)';
    ctx.fillRect(g.x - 0.08, g.y - 0.06, g.w + 0.16, 0.06);
    // the frame
    ctx.fillStyle = fr;
    ctx.fillRect(g.x - t, g.y - t, g.w + 2 * t, t);
    ctx.fillRect(g.x - t, g.y, t, g.h);
    ctx.fillRect(g.x + g.w, g.y, t, g.h);
    ctx.fillRect(g.x + g.w / 2 - 0.025, g.y, 0.05, g.h);         // the middle post
    ctx.fillRect(g.x, g.y + g.h * 0.32 - 0.02, g.w, 0.04);       // the transom
    ctx.fillStyle = frS;
    ctx.fillRect(g.x + g.w / 2 + 0.01, g.y, 0.015, g.h);
    // the sill
    box(ctx, g.x - 0.14, g.y + g.h, g.w + 0.28, 0.06, '#f6f2ea', 0.01);
    ctx.fillStyle = 'rgba(60, 40, 30, 0.15)';
    ctx.fillRect(g.x - 0.12, g.y + g.h + 0.06, g.w + 0.24, 0.025);
    ctx.restore();
  }
  function curtains(ctx, L, win, colour) {
    const g = win || L.window;
    const c = colour || F.curtain;
    // a rod and two gathered curtains tied to the sides
    line(ctx, g.x - 0.32, g.y - 0.16, g.x + g.w + 0.32, g.y - 0.16, MT.dark, 0.025);
    for (const side of [-1, 1]) {
      const x0 = side < 0 ? g.x - 0.3 : g.x + g.w + 0.3;
      const x1 = side < 0 ? g.x + 0.06 : g.x + g.w - 0.06;
      ctx.beginPath();
      ctx.moveTo(x0, g.y - 0.16);
      ctx.lineTo(x1, g.y - 0.16);
      ctx.quadraticCurveTo(x1 - side * 0.05, g.y + g.h * 0.45, x0 + side * 0.04 * -1 + (x1 - x0) * 0.25, g.y + g.h * 0.62);
      ctx.quadraticCurveTo(x0 + (x1 - x0) * 0.1, g.y + g.h * 0.85, x0 + (x1 - x0) * 0.2, g.y + g.h + 0.12);
      ctx.lineTo(x0, g.y + g.h + 0.12);
      ctx.closePath();
      ctx.fillStyle = c; ctx.fill();
      // folds
      ctx.strokeStyle = Palette.shade(c, -0.18); ctx.lineWidth = 0.014;
      for (let i = 1; i < 4; i++) {
        const fx = x0 + (x1 - x0) * i * 0.08;
        ctx.beginPath(); ctx.moveTo(fx, g.y - 0.12); ctx.lineTo(fx + (x1 - x0) * 0.05, g.y + g.h * 0.55); ctx.stroke();
      }
      // the tie
      box(ctx, x0 + (x1 - x0) * 0.12 - 0.03, g.y + g.h * 0.6, 0.12, 0.04, Palette.shade(c, -0.25), 0.02);
    }
  }
  function radiator(ctx, x, y, w, h) {
    shadow(ctx, x + 0.02, y + 0.03, w, h);
    box(ctx, x, y, w, h, '#ece8e1', 0.03);
    for (let i = 0; i < Math.floor(w / 0.07); i++) line(ctx, x + 0.05 + i * 0.07, y + 0.05, x + 0.05 + i * 0.07, y + h - 0.05, '#d3cec6', 0.02);
  }

  // ---------- furniture ----------
  // a student's metal bed: frame, mattress, sheet, pillow at the `head` end ('left' / 'right'), a folded blanket
  function bed(ctx, x, w, head, blanket, made) {
    const top = MATTRESS, leg = FLOOR;
    shadow(ctx, x + 0.04, top - 0.02, w, leg - top);
    // the frame: posts and rails
    const post = '#5d6a7a';
    const hx = head === 'left' ? x : x + w;
    line(ctx, hx, top - 0.55, hx, leg, post, 0.05);
    line(ctx, head === 'left' ? x + w : x, top - 0.25, head === 'left' ? x + w : x, leg, post, 0.05);
    line(ctx, hx, top - 0.5, hx + (head === 'left' ? 0.0 : 0), top - 0.5, post, 0.04);
    line(ctx, x, top + 0.12, x + w, top + 0.12, post, 0.05);
    // the mattress and the sheet
    box(ctx, x + 0.02, top, w - 0.04, 0.14, F.sheet, 0.04);
    ctx.fillStyle = 'rgba(80, 60, 50, 0.10)'; ctx.fillRect(x + 0.04, top + 0.1, w - 0.08, 0.04);
    // the pillow
    const px = head === 'left' ? x + 0.06 : x + w - 0.48;
    box(ctx, px, top - 0.11, 0.42, 0.15, F.pillow, 0.07);
    ctx.fillStyle = 'rgba(80, 60, 50, 0.08)'; rrect(ctx, px + 0.04, top - 0.02, 0.34, 0.04, 0.02); ctx.fill();
    // a blanket: thrown at the foot of a made bed
    if (made) {
      const bx = head === 'left' ? x + w - 0.75 : x + 0.06;
      box(ctx, bx, top - 0.07, 0.68, 0.16, blanket, 0.06);
      line(ctx, bx + 0.08, top - 0.02, bx + 0.6, top + 0.0, Palette.shade(blanket, -0.15), 0.014);
      line(ctx, bx + 0.06, top + 0.05, bx + 0.62, top + 0.06, Palette.shade(blanket, -0.15), 0.014);
    }
    // the blanket's hanging edge along the bed
    box(ctx, x + 0.02, top + 0.1, w - 0.04, 0.1, Palette.shade(blanket, -0.05), 0.03);
  }
  function desk(ctx, x, w) {
    const top = DESK_TOP;
    shadow(ctx, x + 0.04, top, w, FLOOR - top);
    // legs and a drawer block at one end
    box(ctx, x + 0.04, top + 0.04, 0.05, FLOOR - top - 0.04, W.dark, 0.01);
    box(ctx, x + w - 0.09, top + 0.04, 0.05, FLOOR - top - 0.04, W.dark, 0.01);
    box(ctx, x + w - 0.42, top + 0.04, 0.36, 0.42, W.mid, 0.015);
    for (let i = 0; i < 2; i++) {
      ctx.strokeStyle = W.dark; ctx.lineWidth = 0.01;
      rrect(ctx, x + w - 0.4, top + 0.07 + i * 0.19, 0.32, 0.16, 0.01); ctx.stroke();
      box(ctx, x + w - 0.27, top + 0.13 + i * 0.19, 0.07, 0.02, W.edge, 0.01);
    }
    // the top
    box(ctx, x - 0.02, top - 0.02, w + 0.04, 0.06, W.light, 0.012);
    ctx.fillStyle = W.edge; ctx.fillRect(x - 0.02, top + 0.03, w + 0.04, 0.012);
  }
  function chair(ctx, x, facing) {
    // a simple wooden chair seen from the side, the back away from the desk
    const seat = FLOOR - 0.46;
    const back = x - facing * 0.2;
    shadow(ctx, x - 0.22, seat, 0.44, 0.46);
    line(ctx, back, seat - 0.48, back, FLOOR, W.dark, 0.04);
    line(ctx, x + facing * 0.18, seat, x + facing * 0.18, FLOOR, W.dark, 0.04);
    line(ctx, back + facing * 0.02, FLOOR - 0.12, x + facing * 0.17, FLOOR - 0.12, W.dark, 0.02);
    box(ctx, Math.min(back, x + facing * 0.2) - 0.01, seat - 0.03, 0.42, 0.05, W.mid, 0.015);
    box(ctx, back - 0.03, seat - 0.46, 0.06, 0.3, W.mid, 0.02);
  }
  function stool(ctx, x) {
    const seat = FLOOR - 0.46;
    shadow(ctx, x - 0.17, seat, 0.34, 0.46);
    line(ctx, x - 0.13, seat, x - 0.16, FLOOR, '#3e4450', 0.03);
    line(ctx, x + 0.13, seat, x + 0.16, FLOOR, '#3e4450', 0.03);
    line(ctx, x - 0.14, FLOOR - 0.15, x + 0.14, FLOOR - 0.15, '#3e4450', 0.02);
    box(ctx, x - 0.18, seat - 0.04, 0.36, 0.06, '#c25b4b', 0.03);
  }
  function shelf(ctx, x, y, w, r, items) {
    shadow(ctx, x + 0.02, y + 0.03, w, 0.04);
    box(ctx, x, y, w, 0.035, W.light, 0.008);
    line(ctx, x + 0.08, y + 0.035, x + 0.12, y + 0.13, MT.mid, 0.015);
    line(ctx, x + w - 0.08, y + 0.035, x + w - 0.12, y + 0.13, MT.mid, 0.015);
    let cx = x + 0.04;
    for (const it of items) {
      if (it === 'books') cx = books(ctx, cx, y, r.int(4, 7), r);
      else if (it === 'plant') { plant(ctx, cx + 0.08, y, 0.8, r); cx += 0.2; }
      else if (it === 'mug') { mug(ctx, cx + 0.05, y, '#e9d9b8'); cx += 0.12; }
      else if (it === 'box') { box(ctx, cx, y - 0.1, 0.16, 0.1, '#c9a46a', 0.01); cx += 0.2; }
      else if (it === 'gap') cx += 0.12;
    }
  }
  const SPINES = ['#b5574a', '#4f7a9a', '#d9b25a', '#6b8f6a', '#8a6aa0', '#e4ddd0', '#3e5266', '#c8784a'];
  function books(ctx, x, y, n, r) {
    for (let i = 0; i < n; i++) {
      const h = r.range(0.16, 0.24), w = r.range(0.03, 0.05);
      const c = SPINES[r.int(0, SPINES.length - 1)];
      if (i === n - 1 && r.chance(0.5)) {
        // the last one leans
        ctx.save(); ctx.translate(x, y); ctx.rotate(0.28); box(ctx, 0, -h, w, h, c, 0.005); ctx.restore();
        x += w + 0.06;
      } else {
        box(ctx, x, y - h, w, h, c, 0.005);
        line(ctx, x + 0.005, y - h * 0.75, x + w - 0.005, y - h * 0.75, Palette.shade(c, 0.3), 0.006);
        x += w + 0.004;
      }
    }
    return x + 0.03;
  }
  function plant(ctx, x, y, k, r) {
    box(ctx, x - 0.06 * k, y - 0.1 * k, 0.12 * k, 0.1 * k, '#c97c5d', 0.012);
    ctx.fillStyle = '#6f9e64';
    for (let i = 0; i < 6; i++) {
      const a = -PI / 2 + (i - 2.5) * 0.38 + r.range(-0.1, 0.1);
      ctx.save(); ctx.translate(x, y - 0.1 * k); ctx.rotate(a + PI / 2);
      ctx.beginPath(); ctx.ellipse(0, -0.09 * k, 0.03 * k, 0.09 * k, 0, 0, 2 * PI);
      ctx.fillStyle = i % 2 ? '#6f9e64' : '#88b276'; ctx.fill();
      ctx.restore();
    }
  }
  function mug(ctx, x, y, c) {
    box(ctx, x - 0.035, y - 0.09, 0.07, 0.09, c, 0.012);
    ctx.beginPath(); ctx.arc(x + 0.04, y - 0.05, 0.022, -PI / 2, PI / 2); ctx.strokeStyle = c; ctx.lineWidth = 0.012; ctx.stroke();
  }
  function poster(ctx, x, y, w, h, kind, r) {
    shadow(ctx, x + 0.02, y + 0.025, w, h);
    ctx.save();
    ctx.translate(x, y);
    if (kind === 'band') {
      box(ctx, 0, 0, w, h, '#2f3a4f', 0.004);
      ctx.fillStyle = '#e7b45a'; ctx.beginPath(); ctx.arc(w / 2, h * 0.42, w * 0.28, 0, 2 * PI); ctx.fill();
      ctx.fillStyle = '#2f3a4f'; ctx.beginPath(); ctx.arc(w / 2, h * 0.42, w * 0.18, 0, 2 * PI); ctx.fill();
      ctx.fillStyle = '#e9dcc6'; for (let i = 0; i < 3; i++) ctx.fillRect(w * 0.18, h * (0.76 + i * 0.06), w * (0.64 - i * 0.15), h * 0.025);
    } else if (kind === 'map') {
      box(ctx, 0, 0, w, h, '#cfe0e6', 0.004);
      ctx.fillStyle = '#9cc08c';
      const blobs = [[0.18, 0.3, 0.12, 0.16], [0.28, 0.62, 0.07, 0.15], [0.52, 0.28, 0.1, 0.1], [0.55, 0.55, 0.08, 0.16], [0.78, 0.35, 0.14, 0.13], [0.85, 0.72, 0.06, 0.06]];
      for (const b of blobs) { ctx.beginPath(); ctx.ellipse(w * b[0], h * b[1], w * b[2], h * b[3], 0.3, 0, 2 * PI); ctx.fill(); }
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 0.008; ctx.strokeRect(0.02, 0.02, w - 0.04, h - 0.04);
      ctx.fillStyle = '#c84f43'; ctx.beginPath(); ctx.arc(w * 0.52, h * 0.22, 0.018, 0, 2 * PI); ctx.fill();
    } else if (kind === 'game') {
      box(ctx, 0, 0, w, h, '#f0e3c4', 0.004);
      ctx.fillStyle = '#d9694f'; ctx.fillRect(w * 0.1, h * 0.1, w * 0.8, h * 0.55);
      ctx.fillStyle = '#f0e3c4';
      for (let i = 0; i < 5; i++) ctx.fillRect(w * (0.18 + i * 0.13), h * (0.48 - (i % 3) * 0.08), w * 0.1, h * 0.17 + (i % 3) * h * 0.08);
      ctx.fillStyle = '#3e5266'; ctx.fillRect(w * 0.15, h * 0.74, w * 0.7, h * 0.06); ctx.fillRect(w * 0.25, h * 0.84, w * 0.5, h * 0.04);
    } else if (kind === 'photos') {
      for (let i = 0; i < 3; i++) {
        ctx.save(); ctx.translate(i * w / 3 + 0.02, (i % 2) * 0.03); ctx.rotate((i - 1) * 0.08);
        box(ctx, 0, 0, w / 3 - 0.01, h * 0.8, '#fbf8f2', 0.004);
        ctx.fillStyle = ['#9fc3d8', '#e6b98a', '#a5c79a'][i]; ctx.fillRect(0.012, 0.012, w / 3 - 0.034, h * 0.6);
        ctx.restore();
      }
      line(ctx, 0, 0.01, w, 0.01, '#8a6a4a', 0.006);
    } else if (kind === 'timetable') {
      box(ctx, 0, 0, w, h, '#fbf8f2', 0.004);
      ctx.fillStyle = '#4f7a9a'; ctx.fillRect(0, 0, w, h * 0.14);
      for (let rr = 0; rr < 5; rr++) for (let c = 0; c < 4; c++) {
        if (r.chance(0.7)) { ctx.fillStyle = ['#f2c28a', '#a9cbe0', '#c3dbb0', '#e8b7b0'][(rr + c) % 4]; ctx.fillRect(0.03 + c * (w - 0.06) / 4, h * 0.2 + rr * h * 0.15, (w - 0.06) / 4 - 0.01, h * 0.12); }
      }
    }
    ctx.restore();
    // a pin
    ctx.fillStyle = '#c84f43'; ctx.beginPath(); ctx.arc(x + w / 2, y + 0.03, 0.016, 0, 2 * PI); ctx.fill();
  }
  function fridge(ctx, x, w, h) {
    const y = FLOOR - h;
    shadow(ctx, x + 0.03, y + 0.02, w, h);
    box(ctx, x, y, w, h, '#eef0f0', 0.04);
    line(ctx, x + 0.02, y + h * 0.3, x + w - 0.02, y + h * 0.3, '#cfd4d6', 0.012);
    line(ctx, x + w - 0.07, y + h * 0.36, x + w - 0.07, y + h * 0.52, '#9aa2a8', 0.022);
    // magnets and a note
    box(ctx, x + 0.08, y + h * 0.42, 0.12, 0.14, '#fff3a8', 0.006);
    ctx.fillStyle = '#c84f43'; ctx.beginPath(); ctx.arc(x + 0.14, y + h * 0.43, 0.014, 0, 2 * PI); ctx.fill();
    ctx.fillStyle = '#4f7a9a'; ctx.beginPath(); ctx.arc(x + 0.3, y + h * 0.65, 0.02, 0, 2 * PI); ctx.fill();
    // the kettle and two mugs on top
    const k = x + 0.14;
    box(ctx, k - 0.08, y - 0.2, 0.16, 0.2, '#d5d9de', 0.05);
    box(ctx, k - 0.06, y - 0.23, 0.12, 0.03, '#4b5058', 0.01);
    ctx.beginPath(); ctx.moveTo(k + 0.08, y - 0.16); ctx.lineTo(k + 0.14, y - 0.2); ctx.lineWidth = 0.02; ctx.strokeStyle = '#d5d9de'; ctx.stroke();
    mug(ctx, x + 0.32, y, '#c25b4b');
    mug(ctx, x + 0.42, y, '#4f7a9a');
  }
  function clock(ctx, x, y) {
    ctx.fillStyle = 'rgba(60, 40, 30, 0.12)'; ctx.beginPath(); ctx.arc(x + 0.015, y + 0.02, 0.12, 0, 2 * PI); ctx.fill();
    ctx.fillStyle = '#fbf8f2'; ctx.beginPath(); ctx.arc(x, y, 0.12, 0, 2 * PI); ctx.fill();
    ctx.strokeStyle = '#3e4450'; ctx.lineWidth = 0.02; ctx.stroke();
    for (let i = 0; i < 12; i++) { const a = i * PI / 6; line(ctx, x + Math.cos(a) * 0.09, y + Math.sin(a) * 0.09, x + Math.cos(a) * 0.1, y + Math.sin(a) * 0.1, '#3e4450', 0.01); }
  }
  function backpack(ctx, x) {
    const y = FLOOR;
    shadow(ctx, x - 0.15, y - 0.4, 0.32, 0.4);
    box(ctx, x - 0.16, y - 0.4, 0.32, 0.4, '#d0874f', 0.08);
    box(ctx, x - 0.12, y - 0.22, 0.24, 0.16, Palette.shade('#d0874f', -0.12), 0.04);
    line(ctx, x - 0.1, y - 0.36, x + 0.1, y - 0.36, Palette.shade('#d0874f', -0.25), 0.012);
  }
  function rug(ctx, x, w) {
    ctx.fillStyle = F.rug;
    ctx.beginPath(); ctx.ellipse(x + w / 2, FLOOR + 0.17, w / 2, 0.11, 0, 0, 2 * PI); ctx.fill();
    ctx.strokeStyle = Palette.shade(F.rug, 0.25); ctx.lineWidth = 0.014;
    ctx.beginPath(); ctx.ellipse(x + w / 2, FLOOR + 0.17, w / 2 - 0.08, 0.07, 0, 0, 2 * PI); ctx.stroke();
  }
  // the hanging ceiling light (its shade; the bulb's light is the scene's)
  function pendant(ctx, x, y) {
    line(ctx, x, 0, x, y - 0.12, '#3e4450', 0.012);
    ctx.beginPath(); ctx.moveTo(x - 0.06, y - 0.13); ctx.lineTo(x + 0.06, y - 0.13); ctx.lineTo(x + 0.17, y + 0.02); ctx.lineTo(x - 0.17, y + 0.02); ctx.closePath();
    ctx.fillStyle = '#e8d3a8'; ctx.fill();
    ctx.fillStyle = 'rgba(120, 80, 40, 0.18)'; ctx.fillRect(x - 0.17, y, 0.34, 0.02);
  }
  // a clamp desk lamp on the desk's left end (Max's)
  function deskLamp(ctx, x, top, dir) {
    box(ctx, x - 0.07, top - 0.025, 0.14, 0.025, '#3e4450', 0.01);
    line(ctx, x, top - 0.02, x + dir * 0.08, top - 0.3, '#3e4450', 0.018);
    line(ctx, x + dir * 0.08, top - 0.3, x + dir * 0.2, top - 0.36, '#3e4450', 0.018);
    ctx.save(); ctx.translate(x + dir * 0.22, top - 0.36); ctx.rotate(dir * 0.5);
    ctx.beginPath(); ctx.moveTo(-0.05, -0.04); ctx.lineTo(0.05, -0.04); ctx.lineTo(0.08, 0.06); ctx.lineTo(-0.08, 0.06); ctx.closePath();
    ctx.fillStyle = '#4f7a9a'; ctx.fill();
    ctx.restore();
  }

  // ---------- the dorm ----------
  function drawDorm(ctx, L, light, opts) {
    const r = Rng.stream(Rng.hash('dorm', opts.seed || 0));
    shell(ctx, L, light, { dado: '#8fa79a' });
    floor(ctx, L, light);
    rug(ctx, 2.7, 2.4);
    // the window wall: radiator, frame, curtains, a small plant on the sill
    radiator(ctx, 3.45, FLOOR - 0.72, 0.9, 0.42);
    windowFrame(ctx, L);
    curtains(ctx, L);
    plant(ctx, L.window.x + L.window.w - 0.18, L.window.y + L.window.h, 0.9, r);
    // Max's corner: posters, the bed, his desk and shelf, his lamp, his backpack
    poster(ctx, 0.35, 0.72, 0.52, 0.72, 'band', r);
    poster(ctx, 1.05, 0.9, 0.7, 0.48, 'map', r);
    bed(ctx, 0.1, 1.95, 'left', F.blanket2, true);
    shelf(ctx, 2.15, 1.08, 0.88, r, ['books', 'mug', 'gap', 'box']);
    desk(ctx, 2.12, 0.92);
    deskLamp(ctx, 2.25, DESK_TOP, 1);
    books(ctx, 2.68, DESK_TOP - 0.02, 3, r);
    chair(ctx, 2.92, -1);
    backpack(ctx, 1.92);
    // the hero's desk under the window, the chair by it
    desk(ctx, 3.3, 1.12);
    mug(ctx, 4.31, DESK_TOP - 0.02, '#f2c28a');
    if (opts.desk && opts.desk.chair && opts.desk.chair !== 'stool') chair(ctx, 3.42, 1);
    else stool(ctx, 3.46);
    // the nook: the fridge with the kettle, a clock and a mirror above
    fridge(ctx, 4.5, 0.5, 0.84);
    clock(ctx, 4.75, 0.78);
    // the hero's bed: posters above, a timetable, photos
    poster(ctx, 5.3, 0.75, 0.62, 0.8, 'game', r);
    poster(ctx, 6.1, 0.95, 0.55, 0.42, 'timetable', r);
    poster(ctx, 6.08, 1.48, 0.6, 0.22, 'photos', r);
    bed(ctx, 5.05, 1.9, 'right', F.blanket, true);
    // the ceiling light
    pendant(ctx, L.lights[0].x, L.lights[0].y);
  }

  // ---------- the shared flat ----------
  const WALL = 0.12;
  // a partition seen cut: the lintel over a doorway in the section's colour, the door's white frame below it
  function partition(ctx, x) {
    const top = FLOOR - 2.08;
    ctx.fillStyle = '#5a4c48';
    ctx.fillRect(x, 0, WALL, top);
    ctx.fillStyle = '#6d5d57'; ctx.fillRect(x, top - 0.03, WALL, 0.03);
    // the frame's two jambs and the shade of the doorway's depth
    ctx.fillStyle = 'rgba(60, 40, 30, 0.12)'; ctx.fillRect(x - 0.05, top, WALL + 0.1, FLOOR - top);
    ctx.fillStyle = '#f3efe8';
    ctx.fillRect(x - 0.06, top, 0.05, FLOOR - top); ctx.fillRect(x + WALL + 0.01, top, 0.05, FLOOR - top);
    ctx.fillRect(x - 0.06, top - 0.04, WALL + 0.12, 0.05);
  }
  // a door in the back wall: panels, a handle; `col` its paint; `deco` a sticker (a star) or a peephole
  function door(ctx, x, w, col, deco) {
    const top = FLOOR - 2.05;
    shadow(ctx, x - 0.02, top - 0.02, w + 0.08, FLOOR - top + 0.02);
    box(ctx, x - 0.06, top - 0.06, w + 0.12, FLOOR - top + 0.06, '#f3efe8', 0.01);
    box(ctx, x, top, w, FLOOR - top, col, 0.01);
    ctx.strokeStyle = Palette.shade(col, -0.14); ctx.lineWidth = 0.014;
    rrect(ctx, x + 0.09, top + 0.12, w - 0.18, 0.72, 0.02); ctx.stroke();
    rrect(ctx, x + 0.09, top + 1.0, w - 0.18, 0.86, 0.02); ctx.stroke();
    box(ctx, x + w - 0.12, top + 1.02, 0.07, 0.025, '#c9b48a', 0.01);
    ctx.fillStyle = '#c9b48a'; ctx.beginPath(); ctx.arc(x + w - 0.1, top + 1.06, 0.02, 0, 2 * PI); ctx.fill();
    if (deco === 'star') {
      ctx.fillStyle = '#f2c84a';
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -PI / 2 + i * PI / 5, rr = i % 2 ? 0.035 : 0.08;
        ctx.lineTo(x + w / 2 + Math.cos(a) * rr, top + 0.45 + Math.sin(a) * rr);
      }
      ctx.closePath(); ctx.fill();
    } else if (deco === 'peephole') {
      ctx.fillStyle = '#8e949c'; ctx.beginPath(); ctx.arc(x + w / 2, top + 0.5, 0.018, 0, 2 * PI); ctx.fill();
      box(ctx, x + w / 2 - 0.12, top + 1.55, 0.24, 0.05, '#c9b48a', 0.01);   // the letter slot
    }
  }
  function coatHooks(ctx, x, y) {
    box(ctx, x, y, 0.7, 0.05, W.mid, 0.01);
    const coats = [['#7a5a46', 0.32], ['#5f7fa8', 0.26], ['#c25b4b', 0.22]];
    coats.forEach(([c, h], i) => {
      const cx = x + 0.12 + i * 0.23;
      box(ctx, cx - 0.01, y + 0.02, 0.02, 0.05, MT.dark, 0.005);
      ctx.fillStyle = c;
      ctx.beginPath(); ctx.moveTo(cx - 0.05, y + 0.06); ctx.lineTo(cx + 0.05, y + 0.06); ctx.lineTo(cx + 0.09, y + 0.06 + h * 2); ctx.lineTo(cx - 0.09, y + 0.06 + h * 2); ctx.closePath(); ctx.fill();
      ctx.fillStyle = Palette.shade(c, -0.15); ctx.fillRect(cx - 0.005, y + 0.08, 0.01, h * 2 - 0.04);
    });
    // a scarf over the last hook
    box(ctx, x + 0.58, y + 0.04, 0.05, 0.4, '#e3b04a', 0.02);
  }
  function shoeRack(ctx, x) {
    const y = FLOOR;
    box(ctx, x, y - 0.32, 0.62, 0.03, W.light, 0.006);
    box(ctx, x, y - 0.16, 0.62, 0.03, W.light, 0.006);
    line(ctx, x + 0.02, y - 0.32, x + 0.02, y, W.dark, 0.02); line(ctx, x + 0.6, y - 0.32, x + 0.6, y, W.dark, 0.02);
    const shoes = ['#e9e4da', '#3a2f2a', '#c25b4b', '#4b5058'];
    shoes.forEach((c, i) => { box(ctx, x + 0.04 + (i % 2) * 0.3, y - (i < 2 ? 0.4 : 0.24) + 0.02, 0.24, 0.06, c, 0.03); });
  }
  // the kitchen: a tall fridge, the counter with the stove and the sink, the wall cupboards, tiles between
  function kitchen(ctx, x0, r) {
    const ctop = FLOOR - 0.9;
    // the tiles behind the counter
    ctx.fillStyle = '#f6f3ec'; ctx.fillRect(x0 + 0.66, ctop - 0.55, 1.04, 0.55);
    for (let i = 0; i <= 4; i++) line(ctx, x0 + 0.66, ctop - 0.55 + i * 0.1375, x0 + 1.7, ctop - 0.55 + i * 0.1375, '#dcd6ca', 0.008);
    for (let i = 0; i <= 7; i++) line(ctx, x0 + 0.66 + i * 0.1486, ctop - 0.55, x0 + 0.66 + i * 0.1486, ctop, '#dcd6ca', 0.008);
    // the wall cupboards
    shadow(ctx, x0 + 0.7, ctop - 1.18, 1.0, 0.6);
    for (let i = 0; i < 2; i++) {
      box(ctx, x0 + 0.68 + i * 0.51, ctop - 1.2, 0.49, 0.6, '#eef0f0', 0.015);
      box(ctx, x0 + 0.68 + i * 0.51 + (i ? 0.05 : 0.38), ctop - 0.75, 0.06, 0.02, MT.mid, 0.008);
    }
    // a tall fridge
    const fx = x0 + 0.06, fh = 1.72;
    shadow(ctx, fx + 0.03, FLOOR - fh + 0.02, 0.6, fh);
    box(ctx, fx, FLOOR - fh, 0.6, fh, '#e9ecee', 0.04);
    line(ctx, fx + 0.02, FLOOR - fh + 0.6, fx + 0.58, FLOOR - fh + 0.6, '#cfd4d6', 0.012);
    line(ctx, fx + 0.52, FLOOR - fh + 0.25, fx + 0.52, FLOOR - fh + 0.45, '#9aa2a8', 0.02);
    line(ctx, fx + 0.52, FLOOR - fh + 0.7, fx + 0.52, FLOOR - fh + 0.95, '#9aa2a8', 0.02);
    // the flat's notes and magnets: a cleaning rota (coloured rows), a photo
    box(ctx, fx + 0.1, FLOOR - fh + 0.72, 0.22, 0.28, '#fbf8f2', 0.006);
    ['#f2c28a', '#a9cbe0', '#c3dbb0', '#e8b7b0'].forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(fx + 0.12, FLOOR - fh + 0.76 + i * 0.055, 0.18, 0.035); });
    box(ctx, fx + 0.3, FLOOR - fh + 1.05, 0.16, 0.12, '#9fc3d8', 0.006);
    ctx.fillStyle = '#c84f43'; ctx.beginPath(); ctx.arc(fx + 0.21, FLOOR - fh + 0.73, 0.014, 0, 2 * PI); ctx.fill();
    // the counter
    const cx = x0 + 0.71, cw = 1.0;
    shadow(ctx, cx + 0.03, ctop, cw, 0.9);
    box(ctx, cx, ctop + 0.04, cw, 0.86, '#d9cdb8', 0.01);
    for (let i = 0; i < 2; i++) {
      ctx.strokeStyle = Palette.shade('#d9cdb8', -0.15); ctx.lineWidth = 0.01;
      rrect(ctx, cx + 0.03 + i * 0.49, ctop + 0.1, 0.45, 0.7, 0.01); ctx.stroke();
      box(ctx, cx + 0.2 + i * 0.49, ctop + 0.16, 0.1, 0.02, MT.mid, 0.008);
    }
    box(ctx, cx - 0.02, ctop - 0.02, cw + 0.04, 0.06, '#7d756a', 0.01);
    // the stove's top and a pot, a pan's handle; the sink and the tap, a mug
    box(ctx, cx + 0.06, ctop - 0.035, 0.46, 0.02, '#2b2e35', 0.005);
    box(ctx, cx + 0.12, ctop - 0.2, 0.3, 0.17, '#9aa2a8', 0.02);
    box(ctx, cx + 0.1, ctop - 0.22, 0.34, 0.03, '#7d848c', 0.01);
    line(ctx, cx + 0.42, ctop - 0.16, cx + 0.55, ctop - 0.16, '#3e4450', 0.025);
    box(ctx, cx + 0.62, ctop - 0.02, 0.3, 0.02, '#b9bec6', 0.005);
    line(ctx, cx + 0.86, ctop - 0.02, cx + 0.86, ctop - 0.26, MT.mid, 0.02);
    line(ctx, cx + 0.86, ctop - 0.26, cx + 0.74, ctop - 0.22, MT.mid, 0.02);
    mug(ctx, cx + 0.95, ctop - 0.02, '#4f7a9a');
    // a shelf with jars beside the cupboards
    shelf(ctx, x0 + 1.76, ctop - 0.85, 0.42, r, ['box', 'mug']);
  }
  // the kitchen table with two chairs (seats facing the table) and a fruit bowl
  function table(ctx, x, w) {
    const top = FLOOR - 0.74;
    shadow(ctx, x, top, w, 0.74);
    chair(ctx, x - 0.1, 1);
    chair(ctx, x + w + 0.12, -1);
    box(ctx, x, top, w, 0.05, W.light, 0.01);
    ctx.fillStyle = W.edge; ctx.fillRect(x, top + 0.045, w, 0.012);
    line(ctx, x + 0.1, top + 0.05, x + 0.1, FLOOR, W.dark, 0.04);
    line(ctx, x + w - 0.1, top + 0.05, x + w - 0.1, FLOOR, W.dark, 0.04);
    // a bowl of fruit, a candle
    for (const [dx, c] of [[-0.07, '#e3a33a'], [0.02, '#c84f43'], [0.09, '#9cc77a']]) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x + w / 2 + dx, top - 0.06, 0.045, 0, 2 * PI); ctx.fill(); }
    ctx.fillStyle = '#e8dcc6'; ctx.beginPath(); ctx.ellipse(x + w / 2, top - 0.02, 0.16, 0.06, 0, 0, PI); ctx.fill();
    box(ctx, x + 0.18, top - 0.1, 0.04, 0.1, '#f4eee2', 0.01);
  }
  // Max's amp by the desk
  function amp(ctx, x) {
    box(ctx, x, FLOOR - 0.34, 0.36, 0.34, '#2b2e35', 0.03);
    box(ctx, x + 0.04, FLOOR - 0.3, 0.28, 0.2, '#4b5058', 0.02);
    for (let i = 0; i < 3; i++) { ctx.fillStyle = '#c8ccd2'; ctx.beginPath(); ctx.arc(x + 0.08 + i * 0.1, FLOOR - 0.06, 0.012, 0, 2 * PI); ctx.fill(); }
  }

  function drawFlat(ctx, L, light, opts) {
    const r = Rng.stream(Rng.hash('flat', opts.seed || 0));
    const R = L.rooms;
    shell(ctx, L, light, { segments: [
      { x: 0, w: R[0].w + WALL / 2, wall: '#ecdcc4', dado: '#7f9db5' },
      { x: R[1].x - WALL / 2, w: R[1].w + WALL, wall: '#e9e2d6', dado: '#b9a68e' },
      { x: R[2].x - WALL / 2, w: R[2].w + WALL, wall: '#f1e8d2', dado: '#c9b08a' },
      { x: R[3].x - WALL / 2, w: R[3].w + WALL / 2, wall: '#e2e8d4', dado: '#9ab38a' }
    ] });
    floor(ctx, L, light);
    // the hall's and the kitchen's floor: tiles
    for (const [x0, w, a, b] of [[R[1].x - 0.06, R[1].w + 0.12, '#c9bfae', '#b5ab9a'], [R[2].x - 0.06, R[2].w + 0.12, '#e6e0d4', '#c4bcae']]) {
      for (let i = 0; i * 0.17 < w; i++) for (let j = 0; j < 2; j++) {
        ctx.fillStyle = (i + j) % 2 ? a : b;
        ctx.fillRect(x0 + i * 0.17, FLOOR + 0.04 + j * 0.15, Math.min(0.17, w - i * 0.17), 0.15);
      }
    }
    // the hero's room: the bed under the posters, the desk under the window, a shelf, a rug
    rug(ctx, 0.5, 1.6);
    const g0 = L.windows[0];
    radiator(ctx, g0.x + 0.08, FLOOR - 0.72, g0.w - 0.16, 0.42);
    windowFrame(ctx, L, g0);
    curtains(ctx, L, g0, '#6f8fba');
    poster(ctx, 0.35, 0.72, 0.6, 0.8, 'game', r);
    poster(ctx, 1.1, 0.95, 0.62, 0.42, 'timetable', r);
    poster(ctx, 1.12, 1.48, 0.6, 0.22, 'photos', r);
    bed(ctx, 0.1, 1.95, 'left', F.blanket, true);
    desk(ctx, 2.2, 1.15);
    if (opts.desk && opts.desk.chair && opts.desk.chair !== 'stool') chair(ctx, 2.32, 1);
    else stool(ctx, 2.36);
    mug(ctx, 3.24, DESK_TOP - 0.02, '#f2c28a');
    books(ctx, 3.0, DESK_TOP - 0.02, 3, r);
    pendant(ctx, L.lights[0].x, L.lights[0].y);
    // the hall: the front door, the third flatmate's door, the coats, the shoes, a clock
    door(ctx, 3.8, 0.85, '#8a6040', 'peephole');
    door(ctx, 4.8, 0.72, '#e8e2d6', 'star');
    coatHooks(ctx, 3.85, 0.3);
    shoeRack(ctx, 4.92);
    clock(ctx, 5.3, 0.42);
    // the kitchen
    kitchen(ctx, R[2].x, r);
    const g1 = L.windows[1];
    windowFrame(ctx, L, g1);
    curtains(ctx, L, g1, '#d9b25a');
    plant(ctx, g1.x + 0.2, g1.y + g1.h, 0.8, r);
    table(ctx, 7.6, 1.0);
    pendant(ctx, L.lights[1].x, L.lights[1].y);
    // Max's room: the bed under his window, posters, his desk and lamp, the amp
    const g2 = L.windows[2];
    windowFrame(ctx, L, g2);
    curtains(ctx, L, g2, '#7a9a6a');
    poster(ctx, 10.95, 0.7, 0.5, 0.7, 'band', r);
    poster(ctx, 11.55, 0.92, 0.6, 0.42, 'map', r);
    bed(ctx, 9.12, 1.88, 'left', F.blanket2, true);
    desk(ctx, 11.35, 0.9);
    deskLamp(ctx, 12.18, DESK_TOP, -1);
    stool(ctx, 11.51);
    amp(ctx, 10.98);
    // the partitions last: their sections stand in front of the walls
    for (const x of L.walls) partition(ctx, x);
  }

  // ---------- a neutral home (until its owner draws it) ----------
  function drawNeutral(ctx, L, light, opts) {
    const r = Rng.stream(Rng.hash('home', L.id));
    shell(ctx, L, light, { dado: '#a9b6c0' });
    floor(ctx, L, light);
    windowFrame(ctx, L);
    curtains(ctx, L);
    radiator(ctx, L.window.x + 0.15, FLOOR - 0.72, L.window.w - 0.3, 0.42);
    bed(ctx, 0.1, 1.95, 'left', F.blanket, true);
    poster(ctx, 0.6, 0.85, 0.7, 0.5, 'map', r);
    desk(ctx, 2.65, 1.3);
    stool(ctx, 2.85);
    shelf(ctx, 4.3, 1.1, 1.2, r, ['books', 'plant', 'books']);
    // a table with two chairs
    const tx = 4.5;
    shadow(ctx, tx, FLOOR - 0.74, 1.0, 0.74);
    box(ctx, tx, FLOOR - 0.74, 1.0, 0.05, W.light, 0.01);
    line(ctx, tx + 0.08, FLOOR - 0.7, tx + 0.08, FLOOR, W.dark, 0.04);
    line(ctx, tx + 0.92, FLOOR - 0.7, tx + 0.92, FLOOR, W.dark, 0.04);
    plant(ctx, tx + 0.5, FLOOR - 0.74, 1, r);
    pendant(ctx, L.lights[0].x, L.lights[0].y);
  }

  // ======================= the other homes (session 4 · track D) =======================
  const SLAB_H = 0.24, UPPER = FLOOR, GROUND = FLOOR + SLAB_H + FLOOR;   // the house's two floor lines
  const SEAT_H = 0.46, DESK_H = 0.76, BED_H = 0.52, KIDBED_H = 0.4, CRIB_H = 0.42, SOFA_H = 0.44, HIGH_H = 0.8;
  const MAT_Y = 0.12;                      // a child at play on the floor sits a little in front (on the floor band)
  const fa = (ctx, id, x, y, opts) => (typeof FurnitureArt !== 'undefined' ? FurnitureArt.draw(ctx, id, x, y, 1, opts) : null);
  const sp = (room, x, y, pose, facing, more) => Object.assign({ room, x, y, pose, facing: facing || 1 }, more || {});
  const seated = (s, pose, more) => Object.assign({}, s, { pose }, more || {});
  // the hero's desk at x on the floor line fy: the sitter's spot, the machine's anchor, the desk's box
  function deskAt(room, x, w, fy) {
    const seat = x + 0.18;
    return { seat, spot: sp(room, seat, fy, 'desk', 1), pc: { x: seat + 0.4, y: fy - DESK_H }, box: { x: x - 0.02, y: fy - DESK_H - 0.45, w: w + 0.04, h: 1.21 } };
  }
  // a bed at x (w long) on fy: the sleeper (head on the left or the right), the reader against the head's board
  function bedAt(room, x, w, fy, h, headLeft) {
    const top = fy - h;
    return { sleep: sp(room, x + w / 2, top, 'sleep', headLeft ? -1 : 1), read: sp(room, headLeft ? x + 0.55 : x + w - 0.55, top, 'read', headLeft ? 1 : -1),
      box: { x, y: top - 0.3, w, h: 0.82 }, top };
  }
  // the wall's colour segments from a home's rooms (the partitions between them)
  function segsOf(rooms, cols, x1) {
    const n = rooms.length;
    return rooms.map((r, i) => {
      const a = i ? r.x - WALL / 2 : 0, b = i < n - 1 ? r.x + r.w + WALL / 2 : x1;
      return { x: a, w: b - a, wall: cols[i][0], dado: cols[i][1] };
    });
  }
  function floorTiles(ctx, x0, w, a, b, fy) {
    for (let i = 0; i * 0.17 < w; i++) for (let j = 0; j < 2; j++) {
      ctx.fillStyle = (i + j) % 2 ? a : b;
      ctx.fillRect(x0 + i * 0.17, fy + 0.04 + j * 0.15, Math.min(0.17, w - i * 0.17), 0.15);
    }
  }
  // a ceiling light hanging from the ceiling at `ceil` (the house's ground floor has its own ceiling)
  function pendantAt(ctx, x, y, ceil) {
    line(ctx, x, ceil, x, y - 0.12, '#3e4450', 0.012);
    ctx.beginPath(); ctx.moveTo(x - 0.06, y - 0.13); ctx.lineTo(x + 0.06, y - 0.13); ctx.lineTo(x + 0.17, y + 0.02); ctx.lineTo(x - 0.17, y + 0.02); ctx.closePath();
    ctx.fillStyle = '#e8d3a8'; ctx.fill();
    ctx.fillStyle = 'rgba(120, 80, 40, 0.18)'; ctx.fillRect(x - 0.17, y, 0.34, 0.02);
  }
  function lamps(ctx, L) { for (const li of L.lights) if (li.kind === 'ceiling') pendantAt(ctx, li.x, li.y, li.ceil || 0); }
  // a partition on the floor line fy; `door`: a closed door in its doorway (a study with a door)
  function partitionAt(ctx, x, fy, door) {
    ctx.save(); ctx.translate(0, fy - FLOOR); partition(ctx, x);
    if (door) {
      const top = FLOOR - 2.06;
      ctx.fillStyle = door; ctx.fillRect(x - 0.01, top, WALL + 0.02, FLOOR - top);
      ctx.fillStyle = Palette.shade(door, -0.2); ctx.fillRect(x + WALL / 2 - 0.01, top, 0.02, FLOOR - top);
      ctx.fillStyle = '#c9b48a'; ctx.beginPath(); ctx.arc(x + WALL / 2, top + 1.06, 0.025, 0, 2 * PI); ctx.fill();
    }
    ctx.restore();
  }
  // the home office at x (desk width w, capped by the room) on fy; [x0, x1] the wall it may use; above: no window over it
  function office(ctx, x, wMax, fy, o, x0, x1, above) {
    const items = o.desk || {};
    const extras = o.extras || (typeof S !== 'undefined' && S && S.desk && S.desk.items === items ? S.desk.extras : null) || [];
    const id = items.desk || 'small-desk';
    const w = Math.min(wMax, typeof FurnitureArt !== 'undefined' ? FurnitureArt.size(id).w : wMax);
    fa(ctx, 'workplace', x, fy, { w, items, extras, seat: 0.18, room: { x0: x0 - x, x1: x1 - x }, above: above !== false, seed: 1 });
  }
  // a window with its frame and curtains (and a radiator under it unless `bare`)
  function win(ctx, L, g, curtain, bare) {
    if (!bare) radiator(ctx, g.x + 0.08, g.y + g.h + 0.18, g.w - 0.16, 0.36);
    windowFrame(ctx, L, g);
    curtains(ctx, L, g, curtain);
  }

  const HOME_LAYOUTS = {
    // a rented room in a flat (2010+): the hero's room, the hall, the flatmates' kitchen
    room: () => {
      const d = deskAt('room', 2.2, 1.15, FLOOR), b = bedAt('room', 0.1, 1.95, FLOOR, BED_H, true);
      const cook = sp('kitchen', 5.44 + 0.79, FLOOR, 'cook', 1);   // the kitchen run 5.44–7.04
      const cl = sp('kitchen', 7.23, FLOOR, 'eat', 1, { seat: SEAT_H }), cr = sp('kitchen', 8.12, FLOOR, 'eat', -1, { seat: SEAT_H });
      const w0 = { room: 'room', x: 2.3, y: 0.5, w: 1.0, h: 1.28 };
      return {
        id: 'room', w: 8.4, h: FLOOR,
        rooms: [{ id: 'room', kind: 'bed', x: 0, y: 0, w: 3.5, h: FLOOR }, { id: 'hall', kind: 'hall', x: 3.62, y: 0, w: 1.6, h: FLOOR },
          { id: 'kitchen', kind: 'kitchen', x: 5.34, y: 0, w: 3.06, h: FLOOR }],
        walls: [3.5, 5.22],
        window: w0, windows: [w0, { room: 'kitchen', x: 7.42, y: 0.55, w: 0.72, h: 1.1 }],
        spots: { sleep: b.sleep, study: d.spot, side: d.spot, work: d.spot, hobby: b.read, family: sp('room', 1.95, FLOOR, 'phone', 1),
          chores: cook, eat: cl, stand: sp('room', 3.05, FLOOR, 'stand', 1) },
        others: {
          mate: { eat: cr, mug: seated(cr, 'sit', { hold: 'mug' }), cook, phone: sp('hall', 4.75, FLOOR, 'phone', -1), sit: seated(cr, 'sit') },
          cat: { bed: sp('room', 1.75, FLOOR - BED_H, 'sleep', -1), sill: sp('room', 2.55, 1.78, 'sit', 1), walk: sp('hall', 4.3, FLOOR, 'walk', 1), desk: sp('room', d.pc.x + 0.02, d.pc.y, 'keyboard', -1) }
        },
        lights: [{ id: 'ceiling', kind: 'ceiling', x: 1.6, y: 0.42, owner: 'hero', room: 'room' }, { id: 'hall', kind: 'ceiling', x: 4.42, y: 0.42, owner: 'room', room: 'hall' },
          { id: 'kitchen', kind: 'ceiling', x: 6.7, y: 0.5, owner: 'room', room: 'kitchen' }],
        anchors: { pc: d.pc, desk: d.box, bed: b.box, door: { x: 4.2 } },
        shared: true
      };
    },

    // a rented studio (2011+): one room — the bed, the desk by the window, a small sofa, the kitchenette
    'rented-studio': () => {
      const d = deskAt('desk', 2.55, 1.3, FLOOR), b = bedAt('bed', 0.1, 1.95, FLOOR, BED_H, true);
      const s1 = sp('living', 4.55, FLOOR, 'sit', 1, { seat: SOFA_H }), s2 = sp('living', 4.95, FLOOR, 'sit', -1, { seat: SOFA_H });
      const cook = sp('kitchen', 5.62 + 0.11, FLOOR, 'cook', 1);
      const w0 = { room: 'desk', x: 2.7, y: 0.5, w: 1.1, h: 1.28 };
      return {
        id: 'rented-studio', w: 7.6, h: FLOOR,
        rooms: [{ id: 'bed', kind: 'bed', x: 0, y: 0, w: 2.45, h: FLOOR }, { id: 'desk', kind: 'desk', x: 2.45, y: 0, w: 1.5, h: FLOOR },
          { id: 'living', kind: 'living', x: 3.95, y: 0, w: 1.6, h: FLOOR }, { id: 'kitchen', kind: 'kitchen', x: 5.55, y: 0, w: 2.05, h: FLOOR }],
        window: w0, windows: [w0],
        spots: { sleep: b.sleep, study: d.spot, side: d.spot, work: d.spot, hobby: s2, family: sp('living', 3.98, FLOOR, 'phone', -1),
          chores: cook, eat: seated(s1, 'eat'), stand: sp('desk', 3.75, FLOOR, 'stand', 1) },
        others: {
          partner: { sleep: sp('bed', b.sleep.x - 0.05, b.sleep.y - 0.05, 'sleep', -1), read: b.read, sofa: s2, sofa2: s1, play: s2, mug: seated(s2, 'sit', { hold: 'mug' }),
            cook, eat: seated(s2, 'eat'), phone: sp('kitchen', 7.25, FLOOR, 'phone', -1), carry: sp('living', 5.35, FLOOR, 'stand', -1) },
          cat: { bed: sp('bed', 1.8, FLOOR - BED_H, 'sleep', -1), sofa: sp('living', 4.8, FLOOR - SOFA_H, 'sleep', -1), sill: sp('desk', 2.95, 1.78, 'sit', 1),
            walk: sp('desk', 3.6, FLOOR, 'walk', -1), catbed: sp('desk', 3.52, FLOOR - 0.07, 'sleep', -1), desk: sp('desk', d.pc.x + 0.02, d.pc.y, 'keyboard', -1) }
        },
        lights: [{ id: 'ceiling', kind: 'ceiling', x: 1.4, y: 0.42, owner: 'hero' }, { id: 'living', kind: 'ceiling', x: 4.8, y: 0.42, owner: 'hero' }],
        anchors: { pc: d.pc, desk: d.box, bed: b.box, door: { x: 7.3, front: true } },
        shared: false
      };
    },

    // a rented two-room flat (2013+): the bedroom with a real desk, the hall, the living room and its kitchen
    'rented-flat-2': () => {
      const d = deskAt('bedroom', 2.72, 1.0, FLOOR), b = bedAt('bedroom', 0.12, 2.05, FLOOR, BED_H, true);
      const s = [7.7, 8.2, 8.7].map((x) => sp('living', x, FLOOR, 'sit', -1, { seat: SOFA_H }));
      const cook = sp('living', 9.4 + 0.79, FLOOR, 'cook', 1);
      const w0 = { room: 'bedroom', x: 2.78, y: 0.5, w: 0.85, h: 1.2 };
      return {
        id: 'rented-flat-2', w: 12.0, h: FLOOR,
        rooms: [{ id: 'bedroom', kind: 'bed', x: 0, y: 0, w: 3.8, h: FLOOR }, { id: 'hall', kind: 'hall', x: 3.92, y: 0, w: 1.68, h: FLOOR },
          { id: 'living', kind: 'living', x: 5.72, y: 0, w: 6.28, h: FLOOR }],
        walls: [3.8, 5.6],
        window: w0, windows: [w0, { room: 'living', x: 7.75, y: 0.5, w: 1.1, h: 1.15 }],
        spots: { sleep: b.sleep, study: d.spot, side: d.spot, work: d.spot, hobby: s[2], family: s[0], chores: cook, eat: seated(s[1], 'eat'),
          stand: sp('living', 9.1, FLOOR, 'stand', 1) },
        others: {
          partner: { sleep: sp('bedroom', b.sleep.x - 0.05, b.sleep.y - 0.05, 'sleep', -1), read: b.read, sofa: s[0], sofa2: s[2], play: s[0], mug: seated(s[1], 'sit', { hold: 'mug' }),
            cook, eat: seated(s[0], 'eat'), phone: sp('hall', 5.25, FLOOR, 'phone', -1), carry: sp('living', 9.05, FLOOR, 'stand', -1) },
          baby: { mat: sp('living', 7.4, FLOOR + MAT_Y, 'sit', -1) },
          kid1: { mat: sp('living', 7.4, FLOOR + MAT_Y, 'play', -1), sofa: s[1], walk: sp('living', 6.6, FLOOR + MAT_Y, 'walk', 1), play: seated(s[1], 'play') },
          cat: { bed: sp('bedroom', 1.95, FLOOR - BED_H, 'sleep', -1), sofa: sp('living', 8.95, FLOOR - SOFA_H, 'sleep', -1), sill: sp('living', 8.0, 1.65, 'sit', 1),
            walk: sp('living', 6.4, FLOOR, 'walk', 1), desk: sp('bedroom', d.pc.x + 0.02, d.pc.y, 'keyboard', -1) }
        },
        lights: [{ id: 'ceiling', kind: 'ceiling', x: 1.9, y: 0.42, owner: 'hero', room: 'bedroom' }, { id: 'hall', kind: 'ceiling', x: 4.76, y: 0.42, owner: 'room', room: 'hall' },
          { id: 'living', kind: 'ceiling', x: 8.3, y: 0.42, owner: 'room', room: 'living' }, { id: 'kitchen', kind: 'ceiling', x: 10.7, y: 0.5, owner: 'room', room: 'living' }],
        anchors: { pc: d.pc, desk: d.box, bed: b.box, door: { x: 4.45 } },
        shared: false
      };
    },

    // an own two-room flat (2016+): the bedroom with the crib, the living room with the desk corner, the kitchen
    'own-flat-2': () => {
      const d = deskAt('living', 3.85, 1.25, FLOOR), b = bedAt('bedroom', 0.12, 2.05, FLOOR, BED_H, true);
      const s = [5.9, 6.4, 6.9].map((x) => sp('living', x, FLOOR, 'sit', 1, { seat: SOFA_H }));
      const cook = sp('kitchen', 8.82 + 0.79, FLOOR, 'cook', 1);
      const cl = sp('kitchen', 11.18, FLOOR, 'eat', 1, { seat: SEAT_H }), cr = sp('kitchen', 12.17, FLOOR, 'eat', -1, { seat: SEAT_H });
      const crib = sp('bedroom', 2.92, FLOOR - CRIB_H, 'sleep', -1), mat = sp('living', 6.4, FLOOR + MAT_Y, 'sit', 1);
      const w0 = { room: 'living', x: 3.95, y: 0.5, w: 1.05, h: 1.15 };
      return {
        id: 'own-flat-2', w: 12.4, h: FLOOR,
        rooms: [{ id: 'bedroom', kind: 'bed', x: 0, y: 0, w: 3.6, h: FLOOR }, { id: 'living', kind: 'living', x: 3.72, y: 0, w: 4.88, h: FLOOR },
          { id: 'kitchen', kind: 'kitchen', x: 8.72, y: 0, w: 3.68, h: FLOOR }],
        walls: [3.6, 8.6],
        window: w0, windows: [w0, { room: 'bedroom', x: 2.45, y: 0.5, w: 0.95, h: 1.05 }, { room: 'kitchen', x: 11.25, y: 0.55, w: 0.9, h: 1.05 }],
        spots: { sleep: b.sleep, study: d.spot, side: d.spot, work: d.spot, hobby: s[2], family: s[0], chores: cook, eat: cl, stand: sp('living', 5.25, FLOOR, 'stand', 1) },
        others: {
          partner: { sleep: sp('bedroom', b.sleep.x - 0.05, b.sleep.y - 0.05, 'sleep', -1), read: b.read, sofa: s[2], sofa2: s[0], play: s[1], mug: seated(cr, 'sit', { hold: 'mug' }),
            cook, eat: cr, phone: sp('living', 7.95, FLOOR, 'phone', -1), carry: sp('bedroom', 3.05, FLOOR, 'stand', -1) },
          baby: { crib, mat },
          kid1: { crib, mat: seated(mat, 'play'), walk: sp('living', 7.1, FLOOR + MAT_Y, 'walk', -1), sofa: s[1], play: seated(s[1], 'play') },
          kid2: { mat: sp('living', 5.85, FLOOR + MAT_Y, 'play', 1), sofa: s[1] },
          cat: { bed: sp('bedroom', 1.95, FLOOR - BED_H, 'sleep', -1), sofa: sp('living', 5.65, FLOOR - SOFA_H, 'sleep', 1), sill: sp('living', 4.2, 1.65, 'sit', 1),
            walk: sp('living', 7.9, FLOOR, 'walk', -1), catbed: sp('living', 4.77, FLOOR - 0.07, 'sleep', -1), desk: sp('living', d.pc.x + 0.02, d.pc.y, 'keyboard', -1) }
        },
        lights: [{ id: 'ceiling', kind: 'ceiling', x: 1.8, y: 0.42, owner: 'hero', room: 'bedroom' }, { id: 'living', kind: 'ceiling', x: 6.4, y: 0.42, owner: 'room', room: 'living' },
          { id: 'kitchen', kind: 'ceiling', x: 10.3, y: 0.5, owner: 'room', room: 'kitchen' }],
        anchors: { pc: d.pc, desk: d.box, bed: b.box, door: { x: 8.0, front: true } },
        shared: false
      };
    },

    // an own three-room flat (2016+): a study with a door, the bedroom with the crib, the living room and kitchen
    'own-flat-3': () => {
      const d = deskAt('study', 1.05, 1.2, FLOOR), b = bedAt('bedroom', 3.55, 2.05, FLOOR, BED_H, true);
      const s0 = sp('living', 8.05, FLOOR, 'sit', 1, { seat: SOFA_H }), s1 = sp('living', 8.55, FLOOR, 'sit', 1, { seat: SOFA_H }), s2 = sp('living', 9.05, FLOOR, 'sit', -1, { seat: SOFA_H });
      const cook = sp('living', 11.45 + 0.79, FLOOR, 'cook', 1);
      const cl = sp('living', 9.93, FLOOR, 'eat', 1, { seat: SEAT_H }), high = sp('living', 11.15, FLOOR - HIGH_H, 'sit', -1);
      const crib = sp('bedroom', 6.67, FLOOR - CRIB_H, 'sleep', -1), mat = sp('living', 8.55, FLOOR + MAT_Y, 'sit', 1);
      const w0 = { room: 'living', x: 8.05, y: 0.5, w: 1.1, h: 1.15 };
      return {
        id: 'own-flat-3', w: 14.0, h: FLOOR,
        rooms: [{ id: 'study', kind: 'study', x: 0, y: 0, w: 3.3, h: FLOOR }, { id: 'bedroom', kind: 'bed', x: 3.42, y: 0, w: 3.88, h: FLOOR },
          { id: 'living', kind: 'living', x: 7.42, y: 0, w: 6.58, h: FLOOR }],
        walls: [3.3, 7.3], doors: { study: 3.3 },
        window: w0, windows: [w0, { room: 'study', x: 0.2, y: 0.45, w: 0.75, h: 1.1 }, { room: 'bedroom', x: 4.3, y: 0.5, w: 0.95, h: 1.0 }, { room: 'living', x: 10.0, y: 0.55, w: 0.9, h: 1.0 }],
        spots: { sleep: b.sleep, study: d.spot, side: d.spot, work: d.spot, hobby: s2, family: s0, chores: cook, eat: cl, stand: sp('living', 9.75, FLOOR, 'stand', 1) },
        others: {
          partner: { sleep: sp('bedroom', b.sleep.x - 0.05, b.sleep.y - 0.05, 'sleep', -1), read: b.read, sofa: s2, sofa2: s0, play: s2, mug: seated(s2, 'sit', { hold: 'mug' }),
            cook, eat: seated(s1, 'eat'), phone: sp('living', 9.65, FLOOR, 'phone', -1), carry: sp('bedroom', 6.95, FLOOR, 'stand', -1) },
          baby: { crib, mat, chair: high },
          kid1: { crib, mat: seated(mat, 'play'), walk: sp('living', 9.6, FLOOR + MAT_Y, 'walk', -1), chair: high, sofa: s1, play: seated(s1, 'play') },
          kid2: { mat: sp('living', 7.95, FLOOR + MAT_Y, 'play', 1), sofa: s1 },
          cat: { catbed: sp('study', 1.92, FLOOR - 0.07, 'sleep', -1), sofa: sp('living', 9.3, FLOOR - SOFA_H, 'sleep', -1), sill: sp('living', 8.6, 1.65, 'sit', 1),
            walk: sp('living', 10.95, FLOOR + 0.06, 'walk', -1), bed: sp('bedroom', 5.3, FLOOR - BED_H, 'sleep', -1), desk: sp('study', d.pc.x + 0.02, d.pc.y, 'keyboard', -1) }
        },
        lights: [{ id: 'study', kind: 'ceiling', x: 1.65, y: 0.42, owner: 'hero', room: 'study' }, { id: 'bedroom', kind: 'ceiling', x: 5.3, y: 0.42, owner: 'room', room: 'bedroom' },
          { id: 'living', kind: 'ceiling', x: 8.55, y: 0.42, owner: 'room', room: 'living' }, { id: 'kitchen', kind: 'ceiling', x: 12.6, y: 0.5, owner: 'room', room: 'living' }],
        anchors: { pc: d.pc, desk: d.box, bed: b.box, door: { x: 9.75, front: true } },
        shared: false
      };
    },

    // a house with a garden (2022+): upstairs the bedroom, Mia's and Leo's rooms, the office with a door; downstairs
    // the workshop in the garage, the hall with the stairs, the living room, the kitchen; the garden outside
    'house-garden': () => {
      const U = UPPER, G = GROUND, gy = G - FLOOR;     // gy: the ground floor's ceiling
      const d = deskAt('office', 12.2, 1.2, U), b = bedAt('bedroom', 0.12, 2.05, U, BED_H, true);
      const mia = bedAt('mia', 6.02, 1.8, U, BED_H, true), leo = bedAt('leo', 9.0, 1.5, U, KIDBED_H, true);
      const s = [6.6, 7.1, 7.6].map((x) => sp('living', x, G, 'sit', 1, { seat: SOFA_H }));
      const cook = sp('kitchen', 12.2 + 0.79, G, 'cook', 1);
      const cl = sp('kitchen', 10.53, G, 'eat', 1, { seat: SEAT_H }), cr = sp('kitchen', 11.97, G, 'eat', -1, { seat: SEAT_H });
      const swing = sp('garden', 15.7, G, 'sit', 1, { seat: 0.45 });
      const garden = { room: 'garden', x: 14.7, y: gy, w: 2.9, h: FLOOR }, terrace = { room: 'terrace', x: 14.7, y: 0, w: 2.9, h: U };
      return {
        id: 'house-garden', w: 17.6, h: G, floors: [U, G],
        rooms: [{ id: 'bedroom', kind: 'bed', x: 0, y: 0, w: 3.0, h: U }, { id: 'landing', kind: 'hall', x: 3.12, y: 0, w: 2.68, h: U },
          { id: 'mia', kind: 'kids', x: 5.92, y: 0, w: 2.88, h: U }, { id: 'leo', kind: 'kids', x: 8.92, y: 0, w: 2.28, h: U },
          { id: 'office', kind: 'study', x: 11.32, y: 0, w: 3.18, h: U },
          { id: 'garage', kind: 'garage', x: 0, y: gy, w: 3.0, h: FLOOR }, { id: 'hall', kind: 'hall', x: 3.12, y: gy, w: 2.68, h: FLOOR },
          { id: 'living', kind: 'living', x: 5.92, y: gy, w: 4.28, h: FLOOR }, { id: 'kitchen', kind: 'kitchen', x: 10.32, y: gy, w: 4.18, h: FLOOR },
          { id: 'terrace', kind: 'garden', x: 14.7, y: 0, w: 2.9, h: U }, { id: 'garden', kind: 'garden', x: 14.7, y: gy, w: 2.9, h: FLOOR }],
        walls: [3.0, 5.8, 8.8, 11.2], wallsDown: [3.0, 5.8, 10.2], doors: { office: 11.2 }, inside: 14.5, outer: 0.2, void: [3.12, 5.15],
        window: garden,
        windows: [garden, terrace, { room: 'bedroom', x: 1.0, y: 0.45, w: 0.9, h: 1.0 }, { room: 'mia', x: 6.55, y: 0.5, w: 0.85, h: 1.0 }, { room: 'leo', x: 9.45, y: 0.5, w: 0.75, h: 1.0 },
          { room: 'office', x: 11.42, y: 0.45, w: 0.7, h: 1.1 }, { room: 'landing', x: 3.9, y: 0.4, w: 0.6, h: 0.9 }, { room: 'garage', x: 0.6, y: gy + 0.45, w: 1.0, h: 0.45 },
          { room: 'living', x: 6.45, y: gy + 0.5, w: 1.25, h: 1.15 }, { room: 'kitchen', x: 10.8, y: gy + 0.5, w: 0.9, h: 1.0 }],
        spots: { sleep: b.sleep, study: d.spot, side: d.spot, work: d.spot, hobby: s[2], family: s[0], chores: cook, eat: cl, stand: sp('hall', 5.5, G, 'stand', 1) },
        others: {
          partner: { sleep: sp('bedroom', b.sleep.x - 0.05, b.sleep.y - 0.05, 'sleep', -1), read: b.read, sofa: s[2], sofa2: s[0], play: s[1], mug: seated(cr, 'sit', { hold: 'mug' }),
            cook, eat: cr, phone: sp('living', 9.35, G, 'phone', -1), garden: sp('garden', 16.4, G, 'stand', -1), carry: sp('living', 9.0, G, 'stand', -1) },
          kid1: { sleep: mia.sleep, read: mia.read, phone: mia.read, desk: sp('mia', 8.1, U, 'desk', 1, { seat: 0.4 }), sofa: s[1], play: seated(s[1], 'play'),
            eat: cr, swing },
          kid2: { sleep: leo.sleep, read: leo.read, play: seated(s[1], 'play'), sofa: s[1], desk: seated(cl, 'write'), eat: cl, swing, walk: sp('garden', 16.3, G + MAT_Y, 'walk', -1) },
          kid3: { play: sp('living', 8.4, G + MAT_Y, 'play', 1), sofa: s[0] },
          cat: { catbed: sp('office', 13.07, U - 0.07, 'sleep', -1), sofa: sp('living', 7.85, G - SOFA_H, 'sleep', -1), sill: sp('living', 6.75, gy + 1.65, 'sit', 1),
            walk: sp('living', 9.2, G + 0.08, 'walk', 1), bed: sp('bedroom', 1.95, U - BED_H, 'sleep', -1), desk: sp('office', d.pc.x + 0.02, d.pc.y, 'keyboard', -1),
            garden: sp('garden', 16.9, G + MAT_Y, 'walk', -1) }
        },
        lights: [{ id: 'bedroom', kind: 'ceiling', x: 1.5, y: 0.42, owner: 'hero', room: 'bedroom' }, { id: 'landing', kind: 'ceiling', x: 4.5, y: 0.42, owner: 'room', room: 'landing' },
          { id: 'mia', kind: 'ceiling', x: 7.36, y: 0.42, owner: 'room', room: 'mia' }, { id: 'leo', kind: 'ceiling', x: 10.06, y: 0.42, owner: 'room', room: 'leo' },
          { id: 'office', kind: 'ceiling', x: 12.9, y: 0.42, owner: 'room', room: 'office' }, { id: 'garage', kind: 'ceiling', x: 1.5, y: gy + 0.42, ceil: gy, owner: 'room', room: 'garage' },
          { id: 'hall', kind: 'ceiling', x: 4.46, y: gy + 0.42, ceil: gy, owner: 'room', room: 'hall' }, { id: 'living', kind: 'ceiling', x: 7.1, y: gy + 0.42, ceil: gy, owner: 'room', room: 'living' },
          { id: 'kitchen', kind: 'ceiling', x: 12.0, y: gy + 0.48, ceil: gy, owner: 'room', room: 'kitchen' }],
        anchors: { pc: d.pc, desk: d.box, bed: b.box, door: { x: 5.45, front: true }, stairs: { x0: 3.25, y0: G, x1: 5.15, y1: U } },
        shared: false
      };
    },

    // the parents' flat (a visit, or the fallback home): the hero's old room, their living room, their kitchen —
    // the kitchen table is the workplace
    'parents-home': () => {
      const b = bedAt('room', 0.1, 1.95, FLOOR, BED_H, true);
      const work = sp('kitchen', 10.18, FLOOR, 'desk', 1);
      const s = [3.95, 4.45, 4.95].map((x) => sp('living', x, FLOOR, 'sit', 1, { seat: SOFA_H }));
      const arm = sp('living', 7.37, FLOOR, 'sit', -1, { seat: SOFA_H });
      const cook = sp('kitchen', 8.12 + 0.79, FLOOR, 'cook', 1);
      const cl = sp('kitchen', 10.18, FLOOR, 'eat', 1, { seat: SEAT_H }), cr = sp('kitchen', 11.22, FLOOR, 'eat', -1, { seat: SEAT_H });
      const w0 = { room: 'living', x: 3.95, y: 0.5, w: 1.1, h: 1.1 };
      return {
        id: 'parents-home', w: 11.5, h: FLOOR,
        rooms: [{ id: 'room', kind: 'bed', x: 0, y: 0, w: 3.2, h: FLOOR }, { id: 'living', kind: 'living', x: 3.32, y: 0, w: 4.58, h: FLOOR },
          { id: 'kitchen', kind: 'kitchen', x: 8.02, y: 0, w: 3.48, h: FLOOR }],
        walls: [3.2, 7.9],
        window: w0, windows: [w0, { room: 'room', x: 0.95, y: 0.45, w: 0.85, h: 1.0 }, { room: 'kitchen', x: 10.3, y: 0.5, w: 0.8, h: 1.05 }],
        spots: { sleep: b.sleep, study: work, side: work, work, hobby: b.read, family: s[2], chores: cook, eat: cr, stand: sp('room', 2.6, FLOOR, 'stand', 1) },
        others: {
          mum: { cook, eat: cl, mug: seated(cl, 'sit', { hold: 'mug' }), sofa: s[0], phone: sp('living', 7.0, FLOOR, 'phone', -1) },
          dad: { chair: arm, eat: cr, mug: seated(cr, 'sit', { hold: 'mug' }), sofa: s[1] }
        },
        lights: [{ id: 'room', kind: 'ceiling', x: 1.6, y: 0.42, owner: 'hero', room: 'room' }, { id: 'living', kind: 'ceiling', x: 5.6, y: 0.42, owner: 'room', room: 'living' },
          { id: 'kitchen', kind: 'ceiling', x: 9.6, y: 0.5, owner: 'room', room: 'kitchen' }],
        anchors: { pc: { x: 10.58, y: FLOOR - 0.74 }, desk: { x: 10.28, y: FLOOR - 1.19, w: 0.84, h: 1.19 }, bed: b.box, door: { x: 7.7, front: true } },
        shared: false
      };
    }
  };
  Object.assign(LAYOUTS, HOME_LAYOUTS);

  // ---------- drawing the other homes ----------
  function drawRoomHome(ctx, L, light, o) {
    const r = Rng.stream(Rng.hash('room', o.seed || 0)), R = L.rooms;
    shell(ctx, L, light, { segments: segsOf(R, [['#e6dccb', '#a9b6c0'], ['#e9e2d6', '#b9a68e'], ['#f1e8d2', '#c9b08a']], L.w) });
    floor(ctx, L, light);
    floorTiles(ctx, R[1].x - 0.06, R[1].w + 0.12, '#c9bfae', '#b5ab9a', FLOOR);
    floorTiles(ctx, R[2].x - 0.06, R[2].w + 0.06, '#e6e0d4', '#c4bcae', FLOOR);
    rug(ctx, 0.5, 1.5);
    win(ctx, L, L.windows[0], '#7a9a6a');
    poster(ctx, 0.35, 0.8, 0.55, 0.7, 'band', r);
    poster(ctx, 1.1, 1.0, 0.6, 0.4, 'map', r);
    fa(ctx, 'bed', 0.1, FLOOR, { facing: -1, color: '#c8784a', wood: '#c9a46a' });
    office(ctx, 2.2, 1.15, FLOOR, o, 2.06, 3.5, false);
    // the hall: the front door, the coats
    door(ctx, 3.74, 0.85, '#8a6040', 'peephole');
    fa(ctx, 'coat-rack', 4.66, FLOOR, { w: 0.5, coats: [['#7a5a46', 0.3], ['#5f7fa8', 0.24]] });
    // the flatmates' kitchen
    fa(ctx, 'kitchen', 5.44, FLOOR, { w: 1.6, style: 'basic' });
    win(ctx, L, L.windows[1], '#d9b25a', true);
    fa(ctx, 'table', 7.35, FLOOR, { w: 0.65 });
    clock(ctx, 6.9, 0.42);
    lamps(ctx, L);
    for (const x of L.walls) partition(ctx, x);
  }

  function drawStudio(ctx, L, light, o) {
    const r = Rng.stream(Rng.hash('studio', o.seed || 0));
    shell(ctx, L, light, { segments: [{ x: 0, w: 5.5, wall: '#e9dfcf', dado: '#9fb0a2' }, { x: 5.5, w: L.w - 5.5, wall: '#efe7d6', dado: '#c9b89a' }] });
    floor(ctx, L, light);
    floorTiles(ctx, 5.5, L.w - 5.5, '#e6e0d4', '#c4bcae', FLOOR);
    rug(ctx, 3.95, 1.55);
    win(ctx, L, L.windows[0], '#c9785a');
    poster(ctx, 0.4, 0.75, 0.62, 0.8, 'game', r);
    poster(ctx, 1.2, 0.95, 0.62, 0.42, 'photos', r);
    fa(ctx, 'bed', 0.1, FLOOR, { facing: -1, color: '#6f8fba' });
    office(ctx, 2.55, 1.3, FLOOR, o, 2.45, 3.95, false);
    fa(ctx, 'small-sofa', 4.05, FLOOR, { w: 1.4, color: '#b5674f', cushion: '#e9dcc6', throw: false });
    shelf(ctx, 4.2, 1.05, 1.1, r, ['books', 'plant', 'mug']);
    fa(ctx, 'kitchen', 5.62, FLOOR, { w: 1.9, style: 'kitchenette' });
    clock(ctx, 7.25, 0.5);
    lamps(ctx, L);
  }

  function drawFlat2(ctx, L, light, o) {
    const r = Rng.stream(Rng.hash('flat2', o.seed || 0)), R = L.rooms;
    shell(ctx, L, light, { segments: segsOf(R, [['#e4dccf', '#8fa2b8'], ['#e9e2d6', '#b9a68e'], ['#efe6d4', '#b8a684']], L.w) });
    floor(ctx, L, light);
    floorTiles(ctx, R[1].x - 0.06, R[1].w + 0.12, '#c9bfae', '#b5ab9a', FLOOR);
    floorTiles(ctx, 9.3, L.w - 9.3, '#e6e0d4', '#c4bcae', FLOOR);
    // the bedroom: the double bed, a nightstand, the desk under the window
    win(ctx, L, L.windows[0], '#8a72a8');
    poster(ctx, 0.5, 0.7, 0.9, 0.5, 'map', r);
    fa(ctx, 'double-bed', 0.12, FLOOR, { facing: -1, color: '#9fb6da', board: '#7d8aa0' });
    fa(ctx, 'nightstand', 2.22, FLOOR);
    office(ctx, 2.72, 1.0, FLOOR, o, 2.64, 3.8, false);
    // the hall
    door(ctx, 4.02, 0.85, '#6e5a4a', 'peephole');
    fa(ctx, 'coat-rack', 4.95, FLOOR, { w: 0.6 });
    // the living room: the TV, the sofa, the kitchen along the wall
    rug(ctx, 7.1, 2.2);
    fa(ctx, 'tv', 5.85, FLOOR, { w: 1.2, year: 2016 });
    win(ctx, L, L.windows[1], '#d9b25a', true);
    fa(ctx, 'sofa', 7.2, FLOOR, { w: 2.0, color: '#7d93a8' });
    fa(ctx, 'kitchen', 9.4, FLOOR, { w: 2.5, style: 'basic' });
    lamps(ctx, L);
    for (const x of L.walls) partition(ctx, x);
  }

  function drawOwn2(ctx, L, light, o) {
    const r = Rng.stream(Rng.hash('own2', o.seed || 0)), R = L.rooms;
    shell(ctx, L, light, { segments: segsOf(R, [['#e8ddd6', '#a8a0b8'], ['#ece4d4', '#9bb09a'], ['#f2ead8', '#c4b08c']], L.w) });
    floor(ctx, L, light);
    floorTiles(ctx, R[2].x - 0.06, R[2].w + 0.06, '#e6e0d4', '#c4bcae', FLOOR);
    // the bedroom: the bed, the crib by the window
    fa(ctx, 'double-bed', 0.12, FLOOR, { facing: -1, color: '#d9b0a0', board: '#9a8a7c' });
    win(ctx, L, L.windows[1], '#e8b7b0', true);
    fa(ctx, 'crib', 2.35, FLOOR, { w: 1.15 });
    poster(ctx, 0.55, 0.75, 0.9, 0.35, 'photos', r);
    // the living room: the desk corner by the window, the sofa, the TV, the play mat in front
    win(ctx, L, L.windows[0], '#6f8fba');
    office(ctx, 3.85, 1.25, FLOOR, o, 3.72, 5.3, false);
    fa(ctx, 'sofa', 5.4, FLOOR, { w: 2.0, color: '#8a9a7a' });
    fa(ctx, 'tv', 7.5, FLOOR, { w: 1.0, year: 2019 });
    fa(ctx, 'play-mat', 5.8, FLOOR, { w: 1.2 });
    // the kitchen and the table
    fa(ctx, 'kitchen', 8.82, FLOOR, { w: 2.25, style: 'modern', drawing: true });
    win(ctx, L, L.windows[2], '#d9b25a', true);
    fa(ctx, 'table', 11.3, FLOOR, { w: 0.75 });
    lamps(ctx, L);
    for (const x of L.walls) partition(ctx, x);
  }

  function drawOwn3(ctx, L, light, o) {
    const r = Rng.stream(Rng.hash('own3', o.seed || 0)), R = L.rooms;
    shell(ctx, L, light, { segments: segsOf(R, [['#e2e6e0', '#6f8a8c'], ['#ece0d8', '#a89aa8'], ['#f0e8d6', '#b5a07c']], L.w) });
    floor(ctx, L, light);
    floorTiles(ctx, 11.3, L.w - 11.3, '#e6e0d4', '#c4bcae', FLOOR);
    // the study: the window beside the desk, the home office
    win(ctx, L, L.windows[1], '#5f7088', true);
    office(ctx, 1.05, 1.2, FLOOR, o, 0.95, 3.3, true);
    // the bedroom: the double bed, the nightstand, the crib
    win(ctx, L, L.windows[2], '#c9a0a8', true);
    fa(ctx, 'double-bed', 3.55, FLOOR, { facing: -1, color: '#b9c7d8', board: '#8a7a8c' });
    fa(ctx, 'nightstand', 5.66, FLOOR);
    fa(ctx, 'crib', 6.12, FLOOR, { w: 1.1 });
    poster(ctx, 6.2, 0.6, 0.9, 0.28, 'photos', r);
    // the living room: the sofa and the play mat, the table with the high chair, the kitchen
    win(ctx, L, L.windows[0], '#d9b25a', true);
    fa(ctx, 'sofa', 7.55, FLOOR, { w: 2.0, color: '#7f9a8a', cushion: '#e8b7b0' });
    fa(ctx, 'play-mat', 7.75, FLOOR, { w: 1.3 });
    fa(ctx, 'toy-box', 9.6, FLOOR, { w: 0.4, color: '#a9cbe0' });
    win(ctx, L, L.windows[3], '#e9dcc6', true);
    fa(ctx, 'table', 10.05, FLOOR, { w: 0.9, highchair: 'right' });
    fa(ctx, 'kitchen', 11.45, FLOOR, { w: 2.45, style: 'modern', drawing: true, coffee: true });
    lamps(ctx, L);
    partitionAt(ctx, L.walls[0], FLOOR, '#e8e2d6');
    partitionAt(ctx, L.walls[1], FLOOR);
  }

  function drawHouse(ctx, L, light, o) {
    const r = Rng.stream(Rng.hash('house', o.seed || 0));
    const U = UPPER, G = GROUND, gy = G - FLOOR, IN = L.inside, V = L.void;
    const up = L.rooms.filter((x) => x.y === 0 && x.kind !== 'garden'), down = L.rooms.filter((x) => x.y > 0 && x.kind !== 'garden');
    // the walls of both floors (the glass of the windows and the garden left out), the stairwell's wall full height
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, L.w, L.h); for (const g of L.windows) ctx.rect(g.x, g.y, g.w, g.h);
    ctx.clip('evenodd');
    const paint = (rooms, cols, y0, fy) => segsOf(rooms, cols, IN).forEach((sg) => {
      ctx.fillStyle = sg.wall; ctx.fillRect(sg.x, y0, sg.w, fy - y0);
      ctx.fillStyle = sg.dado; ctx.fillRect(sg.x, fy - 1.05, sg.w, 1.05);
      ctx.fillStyle = Palette.shade(sg.dado, -0.12); ctx.fillRect(sg.x, fy - 1.07, sg.w, 0.035);
    });
    paint(up, [['#e8ddd6', '#a8a0b8'], ['#ece4d8', '#b9a68e'], ['#efe0e6', '#b8a0c0'], ['#e2ebe4', '#8fb0a0'], ['#e2e6e0', '#6f8a8c']], 0, U);
    paint(down, [['#d9d4ca', '#a8a398'], ['#ece4d8', '#b9a68e'], ['#efe7d6', '#9bb09a'], ['#f2ead8', '#c4b08c']], gy, G);
    // the stairwell: the hall's wall runs up through the void
    ctx.fillStyle = '#ece4d8'; ctx.fillRect(V[0] - WALL / 2, U - 1.1, V[1] - V[0] + WALL / 2, gy - U + 1.12);
    for (const [y0, y1] of [[0, U], [gy, G]]) {
      const gr = ctx.createLinearGradient(0, y0, 0, y1);
      gr.addColorStop(0, 'rgba(70, 50, 40, 0.16)'); gr.addColorStop(0.35, 'rgba(70, 50, 40, 0)'); gr.addColorStop(1, 'rgba(70, 50, 40, 0.08)');
      ctx.fillStyle = gr; ctx.fillRect(0, y0, IN, y1 - y0);
    }
    const s0 = ctx.createLinearGradient(0, 0, 0.35, 0); s0.addColorStop(0, 'rgba(60, 40, 30, 0.22)'); s0.addColorStop(1, 'rgba(60, 40, 30, 0)');
    ctx.fillStyle = s0; ctx.fillRect(0, 0, 0.35, G);
    ctx.restore();
    for (const [rooms, cols, fy] of [[up, ['#a8a0b8', '#b9a68e', '#b8a0c0', '#8fb0a0', '#6f8a8c'], U], [down, ['#a8a398', '#b9a68e', '#9bb09a', '#c4b08c'], G]]) {
      rooms.forEach((rm, i) => { ctx.fillStyle = Palette.shade(cols[i], -0.25); ctx.fillRect(i ? rm.x - WALL / 2 : 0, fy - 0.09, rm.w + WALL, 0.09); });
    }
    ctx.fillStyle = Palette.shade('#e9dcc6', 0.25); ctx.fillRect(0, 0, IN, 0.05);
    ctx.fillStyle = 'rgba(60, 40, 30, 0.12)'; ctx.fillRect(0, 0.05, IN, 0.02);
    // the floor band in front: planks, the garage's concrete, the garden's lawn
    floor(ctx, L, light);
    ctx.fillStyle = '#b8b3aa'; ctx.fillRect(0, G, 3.06, 0.34);
    ctx.fillStyle = 'rgba(60, 50, 40, 0.12)'; for (let i = 0; i < 6; i++) ctx.fillRect(0.2 + i * 0.5, G + 0.08 + (i % 2) * 0.1, 0.18, 0.012);
    floorTiles(ctx, 11.9, IN - 11.9, '#e6e0d4', '#c4bcae', G);
    const lawn = '#86b064';
    ctx.fillStyle = lawn; ctx.fillRect(IN, G, L.w - IN, 0.34);
    ctx.strokeStyle = Palette.shade(lawn, -0.18); ctx.lineWidth = 0.012;
    for (let x = IN + 0.05; x < L.w; x += 0.09) { ctx.beginPath(); ctx.moveTo(x, G + 0.06 + (x * 7 % 0.2)); ctx.lineTo(x + 0.02, G + 0.0 + (x * 7 % 0.2)); ctx.stroke(); }
    // ---- upstairs ----
    // the bedroom
    win(ctx, L, L.windows[2], '#a89ab8', true);
    fa(ctx, 'double-bed', 0.12, U, { facing: -1, color: '#c9b8a6', board: '#7a8a8c' });
    fa(ctx, 'nightstand', 2.24, U);
    // the landing: a small window, a picture, the railing over the stairwell
    win(ctx, L, L.windows[6], '#e9dcc6', true);
    poster(ctx, 5.25, 0.75, 0.42, 0.55, 'map', r);
    // Mia's room: her bed, her desk, posters
    win(ctx, L, L.windows[3], '#b8a0c0', true);
    poster(ctx, 7.35, 0.75, 0.42, 0.6, 'band', r);
    fa(ctx, 'bed', 6.02, U, { w: 1.8, facing: -1, color: '#8a72a8', wood: '#e8dccb' });
    fa(ctx, 'kids-desk', 7.88, U, { w: 0.85, color: '#f2efe8', chairColor: '#b8a0c0' });
    // Leo's room: his bed, the toy box, a poster
    win(ctx, L, L.windows[4], '#6b9a7a', true);
    poster(ctx, 10.3, 0.7, 0.55, 0.62, 'game', r);
    fa(ctx, 'kids-bed', 9.0, U, { w: 1.5, facing: -1, color: '#5f9ac8', toy: '#c9a46a' });
    fa(ctx, 'toy-box', 10.55, U, { w: 0.4, color: '#e3b04a' });
    // the office: the window beside the desk, the home office
    win(ctx, L, L.windows[5], '#5f7088', true);
    office(ctx, 12.2, 1.2, U, o, 11.32, IN, true);
    // ---- downstairs ----
    // the workshop
    win(ctx, L, L.windows[7], '#a8a398', true);
    fa(ctx, 'workbench', 0.15, G, { w: 1.6 });
    fa(ctx, 'bike', 1.85, G, { w: 1.05, color: '#4f8a96' });
    // the hall: the stairs up, the coats
    fa(ctx, 'stairs', 3.25, G, { w: V[1] - 3.25, h: G - U, facing: 1 });
    fa(ctx, 'coat-rack', 5.2, G, { w: 0.5, coats: [['#7a5a46', 0.3], ['#c25b4b', 0.22]] });
    // the living room: the sofa, the TV, a plant
    rug(ctx, 6.0, 2.3);
    win(ctx, L, L.windows[8], '#c9a46a', true);
    fa(ctx, 'sofa', 6.1, G, { w: 2.0, color: '#9a8a7a', cushion: '#8fa58f', cushion2: '#e3b04a' });
    fa(ctx, 'tv', 8.3, G, { w: 1.5, year: 2034 });
    fa(ctx, 'plant-floor', 9.78, G, { w: 0.4, h: 1.1 });
    // the kitchen: the table, the 2030s kitchen
    win(ctx, L, L.windows[9], '#e9dcc6', true);
    fa(ctx, 'dining-table', 10.65, G, { w: 1.2 });
    fa(ctx, 'kitchen', 12.2, G, { w: 2.25, style: 'future', drawing: true });
    // the slab between the floors (cut), open over the stairs, and the railing at the landing
    for (const [a, w] of [[0, V[0]], [V[1], IN - V[1]]]) {
      ctx.fillStyle = Palette.shade(light.floor, 0.06); ctx.fillRect(a, U, w, 0.08);
      ctx.fillStyle = '#5a4c48'; ctx.fillRect(a, U + 0.08, w, SLAB_H - 0.08);
      ctx.fillStyle = Palette.shade('#e9dcc6', 0.2); ctx.fillRect(a, gy, w, 0.04);
    }
    line(ctx, V[0], U - 0.9, V[1], U - 0.9, '#3e4450', 0.03);
    for (let x = V[0] + 0.05; x <= V[1]; x += 0.12) line(ctx, x, U, x, U - 0.9, '#3e4450', 0.012);
    // the ceiling lights, the partitions (the office's with its door), the outer wall with the garden door
    lamps(ctx, L);
    for (const x of L.walls) partitionAt(ctx, x, U, x === L.doors.office ? '#e8e2d6' : null);
    for (const x of L.wallsDown) partitionAt(ctx, x, G);
    // (a door out to the terrace upstairs, the garden's door downstairs)
    for (const fy of [U, G]) {
      ctx.fillStyle = '#5a4c48'; ctx.fillRect(IN, fy - FLOOR, L.outer, FLOOR - 2.1);
      ctx.fillStyle = '#6d5d57'; ctx.fillRect(IN, fy - 2.13, L.outer, 0.03);
      ctx.fillStyle = '#f3efe8'; ctx.fillRect(IN - 0.05, fy - 2.1, 0.05, 2.1); ctx.fillRect(IN + L.outer, fy - 2.1, 0.05, 2.1);
    }
    ctx.fillStyle = '#5a4c48'; ctx.fillRect(IN, U, L.outer, SLAB_H);
    // ---- the terrace over the garden: its deck on two posts, the railing, a bench and pots, a string of lights ----
    const X0 = IN + L.outer, X1 = L.w;
    for (const x of [X0 + 0.12, X1 - 0.16]) box(ctx, x - 0.05, U + SLAB_H, 0.1, G - U - SLAB_H, '#8a6040', 0.01);
    box(ctx, X0, U, X1 - X0, 0.06, '#c9a46a', 0.006);
    box(ctx, X0, U + 0.06, X1 - X0, SLAB_H - 0.06, '#8a6040', 0.006);
    for (let x = X0 + 0.2; x < X1 - 0.1; x += 0.4) line(ctx, x, U + 0.07, x, U + SLAB_H - 0.02, '#6e4a31', 0.012);
    line(ctx, X0, U - 0.95, X1 - 0.04, U - 0.95, '#3e4450', 0.03);
    for (let x = X0 + 0.04; x < X1; x += 0.14) line(ctx, x, U, x, U - 0.95, '#3e4450', 0.012);
    fa(ctx, 'bench', X0 + 0.55, U, { w: 1.1, color: '#c9a46a' });
    fa(ctx, 'plant-floor', X1 - 0.75, U, { w: 0.45, h: 1.0, pot: '#c97c5d', seed: 4 });
    fa(ctx, 'plant-floor', X0 + 0.05, U, { w: 0.4, h: 0.8, pot: '#d9cdb8', seed: 6 });
    ctx.strokeStyle = '#3e4450'; ctx.lineWidth = 0.008; ctx.beginPath(); ctx.moveTo(X0, 0.35);
    for (let i = 1; i <= 6; i++) ctx.quadraticCurveTo(X0 + (i - 0.5) * (X1 - X0) / 6, 0.5, X0 + i * (X1 - X0) / 6, 0.35);
    ctx.stroke();
    for (let i = 0; i < 12; i++) { ctx.fillStyle = ['#f2c84a', '#e8b7b0', '#a9cbe0'][i % 3]; ctx.beginPath(); ctx.arc(X0 + (i + 0.5) * (X1 - X0) / 12, 0.42 + 0.03 * Math.sin(i * 1.7), 0.025, 0, 2 * PI); ctx.fill(); }
    // ---- the garden: the fence, a bush, the swing, the raised bed, the robot mower ----
    fa(ctx, 'fence', X0 + 0.05, G, { w: X1 - X0 - 0.1 });
    fa(ctx, 'bush', 16.55, G, { w: 1.0, h: 0.8, flowers: '#f2c84a' });
    fa(ctx, 'swing', 14.85, G, { w: 1.7 });
    fa(ctx, 'garden-bed', 16.6, G, { w: 0.9 });
    fa(ctx, 'mower', 15.95, G + 0.24, { w: 0.5 });
  }

  function drawParents(ctx, L, light, o) {
    const r = Rng.stream(Rng.hash('parents', o.seed || 0)), R = L.rooms;
    shell(ctx, L, light, { segments: segsOf(R, [['#e6dcc4', '#8fa79a'], ['#efe2c8', '#b58a6a'], ['#f2e8d0', '#c9a46a']], L.w) });
    floor(ctx, L, light);
    floorTiles(ctx, R[2].x - 0.06, R[2].w + 0.06, '#d9c9a8', '#b8a684', FLOOR);
    // the hero's old room: the bed under the old posters, the bookshelf with the school's books
    win(ctx, L, L.windows[1], '#c9785a', true);
    poster(ctx, 0.3, 0.6, 0.5, 0.65, 'band', r);
    fa(ctx, 'bed', 0.1, FLOOR, { facing: -1, color: '#9c4a4a', wood: WD.dark });
    fa(ctx, 'bookshelf', 2.2, FLOOR, { w: 0.9, h: 1.55, color: WD.mid });
    // the living room: the sofa, the old TV, the father's armchair, the photos, a clock
    rug(ctx, 3.6, 2.2);
    win(ctx, L, L.windows[0], '#b58a6a', true);
    fa(ctx, 'sofa', 3.45, FLOOR, { w: 2.0, color: '#8a6a5a', cushion: '#c9a46a', throwColor: '#c84f43' });
    fa(ctx, 'tv', 5.6, FLOOR, { w: 1.1, year: 2013, color: WD.dark });
    poster(ctx, 5.65, 0.62, 1.0, 0.34, 'photos', r);
    fa(ctx, 'armchair', 6.95, FLOOR, { w: 0.85, color: '#6b7f96' });
    clock(ctx, 7.4, 0.55);
    // the old kitchen and its table
    fa(ctx, 'kitchen', 8.12, FLOOR, { w: 2.0, style: 'old' });
    win(ctx, L, L.windows[2], '#e9dcc6', true);
    fa(ctx, 'table', 10.3, FLOOR, { w: 0.8, set: false });
    lamps(ctx, L);
    for (const x of L.walls) partition(ctx, x);
  }

  const WD = Palette.WOOD;
  const HOME_DRAW = { room: drawRoomHome, 'rented-studio': drawStudio, 'rented-flat-2': drawFlat2, 'own-flat-2': drawOwn2, 'own-flat-3': drawOwn3, 'house-garden': drawHouse, 'parents-home': drawParents };

  function draw(ctx, L, cam, light, opts) {
    if (!L) return;
    const o = opts || {};
    const lt = light || Palette.at(12, 'spring');
    ctx.save();
    ctx.translate(cam.x, cam.y);
    ctx.scale(cam.scale, cam.scale);
    if (L.id === 'dorm') drawDorm(ctx, L, lt, o);
    else if (L.id === 'shared-flat') drawFlat(ctx, L, lt, o);
    else if (HOME_DRAW[L.id]) HOME_DRAW[L.id](ctx, L, lt, o);
    else drawNeutral(ctx, L, lt, o);
    ctx.restore();
  }

  return { layout, draw, FLOOR };
})();
