'use strict';

// Dev Life — art/rooms.js: the homes in a side cut-away, like a doll's house with the front wall taken away: their
// layout in metres (the rooms, the window, the spots where each activity happens, the lights and the props' anchors)
// and the drawing of what does not move (walls, floor, furniture, posters, shelves) in plain daylight colours —
// render/scene.js caches that drawing as a sprite, then puts the window's view behind it, the people and the
// devices on it, and the light of the hour over it. The glass of the window is left unpainted (the scene draws the
// outside there first). Session 1 drew the dorm (shared with Max); session 2 adds the shared flat with friends (a
// 3-room flat: the hero's room, the hall, the shared kitchen, Max's room; a third flatmate behind the hall's door);
// any other home id gets a neutral one-room layout with a bed, a desk and a table, so every fixture draws. The homes
// after the student years live in art/homes.js (HomesArt), which hands its layouts and drawings to
// RoomsArt.register when it loads; this file keeps the API, the dorm, the shared flat, the neutral home and the kit
// of small drawings they share (RoomsArt.kit). Owner: session 1 · track B (look frame) (the dorm); session 2 · track
// C (dorm, shared flat); session 4 · track D (the other homes, art/homes.js). Contract: spec/contracts.md › Drawing.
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
//     opts = { desk: S.desk.items, extras: S.desk.extras, seed }
//   RoomsArt.register(layouts, draws)   art/homes.js: { artId: () => layout }, { artId: (ctx, L, light, opts) }
//   RoomsArt.kit                        the shared small drawings (shell, floor, windowFrame, poster, partition …)
//
// Also in a layout: `windows` (every window; `window` is the first), `walls` (the partitions, seen cut), a light's
// `room`, an others' spot's `room` and `hold`, anchors.door ({ x, front }: where the hero leaves and comes back;
// front = through the front wall, the one taken away) and anchors.maxPc.user. The other homes (art/homes.js) add
// `others` spots for the family (partner, kid1..kid3, baby, cat; the flatmate `mate` of the rented room; mum and dad
// at the parents'), read by PeopleArt.household (art/people.js); a spot may carry `seat` (the seat's height,
// metres). The house's layout has two floor lines (`floors: [upper, ground]`, h = the ground floor's), its garden and
// the terrace over it are windows[0] and [1], and anchors.stairs { x0, y0, x1, y1 } is the flight from the hall up
// (render/scene.js walks the hero up and down it). The desk's look comes from opts.desk and opts.extras.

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

    // the shared flat with friends (spec/life.md › Home, 3rd year+): a 3-room flat — the hero's room (a bookcase, the
    // bed, the workplace under the window), the hall with the front door and the third flatmate's door, the shared
    // kitchen with its table, Max's room
    'shared-flat': () => ({
      id: 'shared-flat', w: 13.02, h: FLOOR,
      rooms: [
        { id: 'room', kind: 'bed', x: 0, y: 0, w: 4.2, h: FLOOR },
        { id: 'hall', kind: 'hall', x: 4.32, y: 0, w: 2.0, h: FLOOR },
        { id: 'kitchen', kind: 'kitchen', x: 6.44, y: 0, w: 3.16, h: FLOOR },
        { id: 'max', kind: 'bed', x: 9.72, y: 0, w: 3.3, h: FLOOR }
      ],
      walls: [4.2, 6.32, 9.6],          // the partitions' left edges (WALL thick), seen cut, a doorway in each
      window: { room: 'room', x: 3.0, y: 0.5, w: 1.0, h: 1.28 },
      windows: [
        { room: 'room', x: 3.0, y: 0.5, w: 1.0, h: 1.28 },
        { room: 'kitchen', x: 8.32, y: 0.55, w: 1.0, h: 1.15 },
        { room: 'max', x: 10.3, y: 0.55, w: 0.9, h: 1.1 }
      ],
      spots: {
        sleep:  { room: 'room', x: 1.8, y: MATTRESS, pose: 'sleep', facing: -1 },
        study:  { room: 'room', x: 3.06, y: FLOOR, pose: 'desk', facing: 1 },
        side:   { room: 'room', x: 3.06, y: FLOOR, pose: 'desk', facing: 1 },
        work:   { room: 'room', x: 3.06, y: FLOOR, pose: 'desk', facing: 1 },
        hobby:  { room: 'room', x: 1.32, y: MATTRESS, pose: 'read', facing: 1 },
        family: { room: 'room', x: 2.65, y: FLOOR, pose: 'phone', facing: 1 },      // a call home
        chores: { room: 'kitchen', x: 7.2, y: FLOOR, pose: 'cook', facing: 1 },     // cooking for the flat
        stand:  { room: 'room', x: 3.7, y: FLOOR, pose: 'stand', facing: 1 },
        eat:    { room: 'kitchen', x: 8.2, y: FLOOR, pose: 'eat', facing: 1 }
      },
      others: {
        max: {
          sleep:  { room: 'max', x: 10.8, y: MATTRESS, pose: 'sleep', facing: -1 },
          desk:   { room: 'max', x: 12.21, y: FLOOR, pose: 'desk', facing: 1 },
          read:   { room: 'max', x: 10.32, y: MATTRESS, pose: 'read', facing: 1 },
          phone:  { room: 'max', x: 11.75, y: FLOOR, pose: 'phone', facing: -1 },
          guitar: { room: 'max', x: 11.25, y: FLOOR, pose: 'sit', facing: 1, hold: 'guitar' },
          eat:    { room: 'kitchen', x: 9.42, y: FLOOR, pose: 'eat', facing: -1 },
          mug:    { room: 'kitchen', x: 9.42, y: FLOOR, pose: 'sit', facing: -1, hold: 'mug' },
          cook:   { room: 'kitchen', x: 7.2, y: FLOOR, pose: 'cook', facing: 1 },
          sit:    { room: 'max', x: 11.25, y: FLOOR, pose: 'sit', facing: 1 }
        },
        mate: {
          eat:    { room: 'kitchen', x: 8.2, y: FLOOR, pose: 'eat', facing: 1 },
          mug:    { room: 'kitchen', x: 8.2, y: FLOOR, pose: 'sit', facing: 1, hold: 'mug' },
          cook:   { room: 'kitchen', x: 7.2, y: FLOOR, pose: 'cook', facing: 1 },
          phone:  { room: 'hall', x: 5.75, y: FLOOR, pose: 'phone', facing: -1 },
          sit:    { room: 'kitchen', x: 8.2, y: FLOOR, pose: 'sit', facing: 1 }
        }
      },
      lights: [
        { id: 'ceiling', kind: 'ceiling', x: 2.1, y: 0.42, owner: 'hero', room: 'room' },
        { id: 'kitchen', kind: 'ceiling', x: 8.82, y: 0.5, owner: 'room', room: 'kitchen' },
        { id: 'max-lamp', kind: 'desk', x: 12.72, y: DESK_TOP - 0.33, owner: 'max', room: 'max' }
      ],
      anchors: {
        pc: { x: 3.46, y: DESK_TOP }, maxPc: { x: 12.61, y: DESK_TOP, user: -1 },
        desk: { x: 2.88, y: DESK_TOP - 0.45, w: 1.19, h: 1.21 },
        bed: { x: 0.8, y: MATTRESS - 0.3, w: 1.95, h: 0.82 },
        door: { x: 4.92 }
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
    const fa = (id, x, o) => (typeof FurnitureArt !== 'undefined' ? FurnitureArt.draw(ctx, id, x, FLOOR, 1, o) : null);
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
    // the hero's room: a bookcase in the corner, the bed under the posters and a string of lights, the workplace
    // under the window (the desk, the chair, the lamp and the things S.desk holds), a backpack by the bed
    rug(ctx, 1.2, 1.6);
    const g0 = L.windows[0];
    radiator(ctx, g0.x + 0.08, FLOOR - 0.72, g0.w - 0.16, 0.42);
    windowFrame(ctx, L, g0);
    curtains(ctx, L, g0, '#6f8fba');
    fa('bookshelf', 0.08, { w: 0.62, h: 1.75, color: W.light, seed: 7 });
    poster(ctx, 1.0, 0.72, 0.6, 0.8, 'game', r);
    poster(ctx, 1.75, 0.95, 0.62, 0.42, 'timetable', r);
    poster(ctx, 1.77, 1.48, 0.6, 0.22, 'photos', r);
    fairyLights(ctx, 0.85, 2.75, 0.42);
    bed(ctx, 0.8, 1.95, 'left', F.blanket, true);
    if (typeof FurnitureArt !== 'undefined') {
      const items = opts.desk || {}, id = items.desk || 'small-desk';
      fa('workplace', 2.88, { w: Math.min(1.15, FurnitureArt.size(id).w), items, extras: opts.extras || [], seat: 0.18, room: { x0: 2.76 - 2.88, x1: 4.2 - 2.88 }, above: false, seed: 1 });
    } else {
      desk(ctx, 2.88, 1.15);
      stool(ctx, 3.06);
    }
    backpack(ctx, 2.62);
    pendant(ctx, L.lights[0].x, L.lights[0].y);
    // the hall: the front door, the third flatmate's door (a note on it), the coats, the shoes, a clock, a mirror
    door(ctx, 4.5, 0.85, '#8a6040', 'peephole');
    door(ctx, 5.5, 0.72, '#e8e2d6', 'star');
    box(ctx, 5.62, 1.32, 0.18, 0.13, '#fff3a8', 0.006);
    line(ctx, 5.65, 1.37, 5.77, 1.37, '#8a8478', 0.006); line(ctx, 5.65, 1.41, 5.74, 1.41, '#8a8478', 0.006);
    coatHooks(ctx, 4.55, 0.3);
    shoeRack(ctx, 5.62);
    clock(ctx, 6.0, 0.42);
    // the kitchen: the flat's rota on the fridge, the table, the pizza boxes, the bottles to take back under it
    kitchen(ctx, R[2].x, r);
    const g1 = L.windows[1];
    windowFrame(ctx, L, g1);
    curtains(ctx, L, g1, '#d9b25a');
    plant(ctx, g1.x + 0.2, g1.y + g1.h, 0.8, r);
    table(ctx, 8.3, 1.0);
    pizzaBoxes(ctx, 7.78);
    bottles(ctx, 8.66);
    pendant(ctx, L.lights[1].x, L.lights[1].y);
    // Max's room: the bed under his window, posters, a shelf of his things, his desk and lamp, the amp, the laundry
    const g2 = L.windows[2];
    windowFrame(ctx, L, g2);
    curtains(ctx, L, g2, '#7a9a6a');
    poster(ctx, 11.65, 0.7, 0.5, 0.7, 'band', r);
    poster(ctx, 12.25, 0.92, 0.6, 0.42, 'map', r);
    shelf(ctx, 11.3, 0.5, 1.3, r, ['books', 'box', 'plant', 'books']);
    bed(ctx, 9.82, 1.88, 'left', F.blanket2, true);
    desk(ctx, 12.05, 0.9);
    deskLamp(ctx, 12.88, DESK_TOP, -1);
    stool(ctx, 12.21);
    amp(ctx, 11.68);
    laundry(ctx, 11.0);
    // the partitions last: their sections stand in front of the walls
    for (const x of L.walls) partition(ctx, x);
  }
  // a string of little bulbs under the ceiling from x0 to x1, sagging to y
  function fairyLights(ctx, x0, x1, y) {
    const n = 5, seg = (x1 - x0) / n;
    ctx.strokeStyle = '#3e4450'; ctx.lineWidth = 0.008; ctx.beginPath(); ctx.moveTo(x0, y - 0.1);
    for (let i = 1; i <= n; i++) ctx.quadraticCurveTo(x0 + (i - 0.5) * seg, y + 0.08, x0 + i * seg, y - 0.1);
    ctx.stroke();
    for (let i = 0; i < 2 * n; i++) {
      const t = (i + 0.5) / 2, x = x0 + t * seg, s = t - Math.floor(t);
      ctx.fillStyle = ['#f2c84a', '#e8b7b0', '#a9cbe0'][i % 3];
      ctx.beginPath(); ctx.arc(x, y - 0.1 + 0.18 * s * (1 - s) * 2 + 0.02, 0.022, 0, 2 * PI); ctx.fill();
    }
  }
  // a stack of pizza boxes on the floor, waiting to go out
  function pizzaBoxes(ctx, x) {
    for (let i = 0; i < 3; i++) {
      const y = FLOOR - 0.05 * (i + 1), dx = (i % 2) * 0.03;
      box(ctx, x + dx, y, 0.42, 0.05, i === 1 ? '#d8b98a' : '#cfae7c', 0.006);
      ctx.fillStyle = '#c84f43'; ctx.fillRect(x + dx + 0.16, y + 0.018, 0.1, 0.014);
    }
  }
  // the bottles to take back, in a crate
  function bottles(ctx, x) {
    for (let i = 0; i < 3; i++) {
      const bx = x + 0.04 + i * 0.07;
      box(ctx, bx, FLOOR - 0.3, 0.05, 0.22, ['#5d8a5a', '#8a6a3a', '#5d7a8a'][i], 0.012);
      box(ctx, bx + 0.015, FLOOR - 0.36, 0.02, 0.07, ['#5d8a5a', '#8a6a3a', '#5d7a8a'][i], 0.006);
    }
    box(ctx, x, FLOOR - 0.16, 0.26, 0.16, '#c25b4b', 0.012);
    line(ctx, x + 0.03, FLOOR - 0.1, x + 0.23, FLOOR - 0.1, Palette.shade('#c25b4b', -0.2), 0.01);
  }
  // a pile of clothes on the floor
  function laundry(ctx, x) {
    for (const [dx, dy, w, c] of [[0, 0, 0.36, '#5f7fa8'], [0.05, -0.06, 0.26, '#e9e4da'], [0.12, -0.1, 0.2, '#c25b4b']]) {
      ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x + dx + w / 2, FLOOR + dy - 0.03, w / 2, 0.05, 0, 0, 2 * PI); ctx.fill();
    }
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

  function draw(ctx, L, cam, light, opts) {
    if (!L) return;
    const o = opts || {};
    const lt = light || Palette.at(12, 'spring');
    ctx.save();
    ctx.translate(cam.x, cam.y);
    ctx.scale(cam.scale, cam.scale);
    if (L.id === 'dorm') drawDorm(ctx, L, lt, o);
    else if (L.id === 'shared-flat') drawFlat(ctx, L, lt, o);
    else if (DRAW[L.id]) DRAW[L.id](ctx, L, lt, o);
    else drawNeutral(ctx, L, lt, o);
    ctx.restore();
  }

  // the other homes (art/homes.js) hand their layouts and drawings in here when their file loads
  const DRAW = {};
  function register(layouts, draws) {
    for (const id of Object.keys(layouts || {})) { LAYOUTS[id] = layouts[id]; delete made[id]; }
    Object.assign(DRAW, draws || {});
  }
  // the small drawings and the measures the other homes share (metres; ctx already scaled)
  const kit = { PI, FLOOR, WALL, rrect, box, line, shadow, shell, floor, windowFrame, curtains, radiator, bed, desk, chair, stool, shelf, books, plant, mug, poster, fridge, clock, rug, pendant, deskLamp, partition, door, kitchen, table };

  return { layout, draw, register, kit, FLOOR };
})();
