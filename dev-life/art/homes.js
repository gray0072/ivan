'use strict';

// Dev Life — art/homes.js: the homes after the student years in the side cut-away (spec/life.md › Home), split out
// of art/rooms.js (docs/code-layout.md: a file past about 1 000 lines): 'room' (a rented room in a flat: the hero's
// room, the hall, the flatmates' kitchen; the third flatmate of the shared flat lives there too), 'rented-studio' (one
// room: the bed, the desk by the window, a small sofa, a kitchenette), 'rented-flat-2' (the bedroom with a real desk,
// the hall, the living room with the TV and the kitchen), 'own-flat-2' (the bedroom with the crib, the living room
// with the desk corner, the kitchen with the table), 'own-flat-3' (a study with a door, the bedroom with the crib, the
// living room and kitchen with the play mat and the high chair), 'own-flat-4' (the 3-room flat with a kids' room of
// two beds more), 'own-flat-5' (an old house in the centre: the study with a tiled stove, the bedroom, the older
// child's room with a desk, the younger ones' room of two beds, the living room and kitchen; both built by bigFlat and
// drawn by drawBig), 'house-garden' (two floors: the bedroom, Mia's and
// Leo's rooms, the office with a door upstairs; the workshop in the garage, the hall with the stairs, the living room,
// the kitchen downstairs; the garden with the swing, the raised bed and the fence) and 'parents-home' (the parents'
// flat: the hero's old room, their living room and their old kitchen, whose table is the workplace). Their furniture
// is drawn by art/furniture.js, the small things by the kit of art/rooms.js (RoomsArt.kit). Loaded after
// art/rooms.js: it hands its layouts and drawings to RoomsArt.register, so RoomsArt.layout / draw know them; the
// other modules only ever call RoomsArt. Owner: session 4 · track D (art: homes and family). Contract:
// spec/contracts.md › Drawing (RoomsArt.layout's fields; the layouts' `others`, `floors`, `anchors.stairs`).
//
//   HomesArt.LAYOUTS { artId: () => layout }   HomesArt.DRAW { artId: (ctx, L, light, opts) => void }

const HomesArt = (() => {
  const { PI, FLOOR, WALL, rrect, box, line, shadow, shell, floor, windowFrame, curtains, radiator, bed, desk, chair, stool, shelf, books, plant, mug, poster, fridge, clock, rug, pendant, deskLamp, partition, door, kitchen, table } = RoomsArt.kit;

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

  // the big own flats (own-flat-4, own-flat-5): the 3-room flat's study (a door) and bedroom (the crib), then the kids'
  // rooms — { id, two: true } two kids' beds, { two: false } a bed and a desk — then its living room and kitchen
  const KIDS_ONE_W = 2.9, KIDS_TWO_W = 3.7, LIVING_W = 6.58;
  function bigFlat(id, kidRooms) {
    const d = deskAt('study', 1.05, 1.2, FLOOR), b = bedAt('bedroom', 3.55, 2.05, FLOOR, BED_H, true);
    const crib = sp('bedroom', 6.67, FLOOR - CRIB_H, 'sleep', -1);
    const rooms = [{ id: 'study', kind: 'study', x: 0, y: 0, w: 3.3, h: FLOOR }, { id: 'bedroom', kind: 'bed', x: 3.42, y: 0, w: 3.88, h: FLOOR }];
    const walls = [3.3, 7.3];
    const windows = [{ room: 'study', x: 0.2, y: 0.45, w: 0.75, h: 1.1 }, { room: 'bedroom', x: 4.3, y: 0.5, w: 0.95, h: 1.0 }];
    const lights = [{ id: 'study', kind: 'ceiling', x: 1.65, y: 0.42, owner: 'hero', room: 'study' }, { id: 'bedroom', kind: 'ceiling', x: 5.3, y: 0.42, owner: 'room', room: 'bedroom' }];
    const beds = [];                       // the children's beds in order: { b: bedAt(…), desk }
    let x = 7.3 + WALL;
    for (const k of kidRooms) {
      const w = k.two ? KIDS_TWO_W : KIDS_ONE_W;
      rooms.push({ id: k.id, kind: 'kids', x, y: 0, w, h: FLOOR, two: !!k.two });
      if (k.two) {
        beds.push({ b: bedAt(k.id, x + 0.1, 1.65, FLOOR, KIDBED_H, true) }, { b: bedAt(k.id, x + w - 1.75, 1.65, FLOOR, KIDBED_H, false) });
        windows.push({ room: k.id, x: x + w / 2 - 0.375, y: 0.5, w: 0.75, h: 1.0 });
      } else {
        beds.push({ b: bedAt(k.id, x + 0.1, 1.8, FLOOR, BED_H, true), desk: sp(k.id, x + 2.18, FLOOR, 'desk', 1, { seat: 0.4 }) });
        windows.push({ room: k.id, x: x + 0.63, y: 0.5, w: 0.85, h: 1.0 });
      }
      lights.push({ id: k.id, kind: 'ceiling', x: x + w / 2, y: 0.42, owner: 'room', room: k.id });
      walls.push(x + w);
      x += w + WALL;
    }
    // the living room and its kitchen (the 3-room flat's, moved along)
    const LX = x, at = (dx) => LX + dx;
    rooms.push({ id: 'living', kind: 'living', x: LX, y: 0, w: LIVING_W, h: FLOOR });
    const s0 = sp('living', at(0.63), FLOOR, 'sit', 1, { seat: SOFA_H }), s1 = sp('living', at(1.13), FLOOR, 'sit', 1, { seat: SOFA_H }), s2 = sp('living', at(1.63), FLOOR, 'sit', -1, { seat: SOFA_H });
    const cook = sp('living', at(4.03 + 0.79), FLOOR, 'cook', 1);
    const cl = sp('living', at(2.51), FLOOR, 'eat', 1, { seat: SEAT_H }), high = sp('living', at(3.73), FLOOR - HIGH_H, 'sit', -1);
    const mat = sp('living', at(1.13), FLOOR + MAT_Y, 'sit', 1);
    const w0 = { room: 'living', x: at(0.63), y: 0.5, w: 1.1, h: 1.15 };
    windows.unshift(w0);
    windows.push({ room: 'living', x: at(2.58), y: 0.55, w: 0.9, h: 1.0 });
    lights.push({ id: 'living', kind: 'ceiling', x: at(1.13), y: 0.42, owner: 'room', room: 'living' }, { id: 'kitchen', kind: 'ceiling', x: at(5.18), y: 0.5, owner: 'room', room: 'living' });
    const k1 = beds[0], k2 = beds[1], k3 = beds[2];
    return {
      id, w: LX + LIVING_W, h: FLOOR, rooms, walls, doors: { study: 3.3 }, window: w0, windows,
      spots: { sleep: b.sleep, study: d.spot, side: d.spot, work: d.spot, hobby: s2, family: s0, chores: cook, eat: cl, stand: sp('living', at(2.33), FLOOR, 'stand', 1) },
      others: {
        partner: { sleep: sp('bedroom', b.sleep.x - 0.05, b.sleep.y - 0.05, 'sleep', -1), read: b.read, sofa: s2, sofa2: s0, play: s2, mug: seated(s2, 'sit', { hold: 'mug' }),
          cook, eat: seated(s1, 'eat'), phone: sp('living', at(2.23), FLOOR, 'phone', -1), carry: sp('bedroom', 6.95, FLOOR, 'stand', -1) },
        baby: { crib, mat, chair: high },
        kid1: Object.assign({ crib, mat: seated(mat, 'play'), walk: sp('living', at(2.18), FLOOR + MAT_Y, 'walk', -1), chair: high, sofa: s1, play: seated(s1, 'play') },
          k1 ? { sleep: k1.b.sleep, read: k1.b.read, phone: k1.b.read, desk: k1.desk || seated(cl, 'write') } : {}),
        kid2: Object.assign({ mat: sp('living', at(0.53), FLOOR + MAT_Y, 'play', 1), sofa: s1, play: seated(s1, 'play') },
          k2 ? { sleep: k2.b.sleep, read: k2.b.read, desk: k2.desk || seated(cl, 'write'), eat: cl } : {}),
        kid3: Object.assign({ mat: sp('living', at(1.6), FLOOR + MAT_Y, 'play', -1), sofa: s0 }, k3 ? { sleep: k3.b.sleep, read: k3.b.read } : {}),
        cat: { catbed: sp('study', 1.92, FLOOR - 0.07, 'sleep', -1), sofa: sp('living', at(1.88), FLOOR - SOFA_H, 'sleep', -1), sill: sp('living', at(1.18), 1.65, 'sit', 1),
          walk: sp('living', at(3.53), FLOOR + 0.06, 'walk', -1), bed: sp('bedroom', 5.3, FLOOR - BED_H, 'sleep', -1), desk: sp('study', d.pc.x + 0.02, d.pc.y, 'keyboard', -1) }
      },
      lights,
      anchors: { pc: d.pc, desk: d.box, bed: b.box, door: { x: at(2.33), front: true } },
      shared: false
    };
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

    // an own four-room flat (2016+): the study with a door, the bedroom with the crib, the kids' room (two beds),
    // the living room and its kitchen — the 3-room flat with a kids' room more
    'own-flat-4': () => bigFlat('own-flat-4', [{ id: 'kids', two: true }]),

    // an own five-room flat in an old house in the centre (2018+): the study with its tiled stove, the bedroom, the
    // older child's room (a bed and a desk), the younger ones' room (two beds), the living room and its kitchen
    'own-flat-5': () => bigFlat('own-flat-5', [{ id: 'kid', two: false }, { id: 'kids', two: true }]),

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

  // the big own flats: the 4-room one in a newer house, the 5-room one in an old house in the centre (darker wood, a
  // tiled stove in the study, a stucco rosette round the ceiling lights)
  function drawBig(ctx, L, light, o) {
    const old = L.id === 'own-flat-5';
    const r = Rng.stream(Rng.hash(L.id, o.seed || 0)), R = L.rooms;
    const KID_COLS = [['#efe0e6', '#b8a0c0'], ['#e2ebe4', '#8fb0a0'], ['#f0e6d2', '#c9a46a']];
    const cols = R.map((rm, i) => rm.kind === 'study' ? (old ? ['#e6e2d6', '#5f6f62'] : ['#e2e6e0', '#6f8a8c'])
      : rm.kind === 'bed' ? (old ? ['#ece2d6', '#9a7f8a'] : ['#ece0d8', '#a89aa8'])
        : rm.kind === 'kids' ? KID_COLS[(i - 2) % KID_COLS.length] : (old ? ['#f0e6d0', '#a8865c'] : ['#f0e8d6', '#b5a07c']));
    shell(ctx, L, light, { segments: segsOf(R, cols, L.w) });
    floor(ctx, L, light);
    const LV = R[R.length - 1], at = (dx) => LV.x + dx;
    floorTiles(ctx, at(3.88), L.w - at(3.88), '#e6e0d4', '#c4bcae', FLOOR);
    const winOf = (room, i) => L.windows.filter((g) => g.room === room)[i || 0];
    // the study: the window beside the desk, the home office; a bookcase (the 4-room) or the tiled stove (the 5-room)
    win(ctx, L, winOf('study'), old ? '#7a6a5a' : '#5f7088', true);
    office(ctx, 1.05, 1.2, FLOOR, o, 0.95, 2.4, true);
    if (old) tiledStove(ctx, 2.52);
    else fa(ctx, 'bookshelf', 2.48, FLOOR, { w: 0.72, h: 1.85, seed: 4 });
    // the bedroom: the double bed, the nightstand, the crib
    win(ctx, L, winOf('bedroom'), old ? '#b58a8a' : '#c9a0a8', true);
    fa(ctx, 'double-bed', 3.55, FLOOR, { facing: -1, color: old ? '#c9b8a6' : '#b9c7d8', board: old ? WD.dark : '#8a7a8c' });
    fa(ctx, 'nightstand', 5.66, FLOOR);
    fa(ctx, 'crib', 6.12, FLOOR, { w: 1.1 });
    poster(ctx, 6.2, 0.6, 0.9, 0.28, 'photos', r);
    // the kids' rooms
    let n = 0;
    for (const rm of R.filter((x) => x.kind === 'kids')) {
      const x = rm.x;
      win(ctx, L, winOf(rm.id), ['#6b9a7a', '#b8a0c0', '#e3a35a'][n % 3], true);
      if (rm.two) {
        poster(ctx, x + 0.35, 0.7, 0.5, 0.6, 'game', r);
        poster(ctx, x + rm.w - 0.9, 0.75, 0.55, 0.4, 'map', r);
        fa(ctx, 'kids-bed', x + 0.1, FLOOR, { w: 1.65, facing: -1, color: '#5f9ac8', toy: '#c9a46a' });
        fa(ctx, 'kids-bed', x + rm.w - 1.75, FLOOR, { w: 1.65, facing: 1, color: '#e3a35a', toy: '#a9cbe0' });
      } else {
        poster(ctx, x + 1.95, 0.75, 0.42, 0.6, 'band', r);
        fa(ctx, 'bed', x + 0.1, FLOOR, { w: 1.8, facing: -1, color: '#8a72a8', wood: '#e8dccb' });
        fa(ctx, 'kids-desk', x + 1.96, FLOOR, { w: 0.85, color: '#f2efe8', chairColor: '#b8a0c0' });
      }
      n++;
    }
    // the living room: the sofa and the play mat, the table with the high chair, the kitchen
    win(ctx, L, winOf('living'), old ? '#a8865c' : '#d9b25a', true);
    fa(ctx, 'sofa', at(0.13), FLOOR, { w: 2.0, color: old ? '#8a6a7a' : '#7f9a8a', cushion: '#e8b7b0' });
    fa(ctx, 'play-mat', at(0.33), FLOOR, { w: 1.3 });
    fa(ctx, 'toy-box', at(2.18), FLOOR, { w: 0.4, color: '#a9cbe0' });
    win(ctx, L, winOf('living', 1), '#e9dcc6', true);
    fa(ctx, 'table', at(2.63), FLOOR, { w: 0.9, highchair: 'right' });
    fa(ctx, 'kitchen', at(4.03), FLOOR, { w: 2.45, style: old ? 'basic' : 'modern', drawing: true, coffee: true });
    if (old) for (const li of L.lights) if (li.kind === 'ceiling') { ctx.strokeStyle = 'rgba(150, 130, 100, 0.35)'; ctx.lineWidth = 0.012; ctx.beginPath(); ctx.ellipse(li.x, 0.02, 0.32, 0.06, 0, 0, PI); ctx.stroke(); }
    lamps(ctx, L);
    partitionAt(ctx, L.walls[0], FLOOR, old ? '#d9cdb8' : '#e8e2d6');
    for (const x of L.walls.slice(1)) partitionAt(ctx, x, FLOOR);
  }
  // a Swedish tiled stove (kakelugn) in an old flat's corner: white tiles with a blue flower, brass doors, a crown
  function tiledStove(ctx, x) {
    const w = 0.62, h = 2.15, top = FLOOR - h, body = top + 0.2, base = FLOOR - 0.12;
    shadow(ctx, x + 0.04, top + 0.02, w, h);
    box(ctx, x - 0.04, base, w + 0.08, 0.12, '#d9d2c4', 0.01);
    box(ctx, x, body, w, base - body, '#f3eee4', 0.015);
    for (let y = body + 0.15; y < base - 0.02; y += 0.15) line(ctx, x + 0.01, y, x + w - 0.01, y, '#dcd3c2', 0.008);
    for (let i = 1; i < 4; i++) line(ctx, x + i * w / 4, body + 0.01, x + i * w / 4, base - 0.01, '#dcd3c2', 0.008);
    ctx.fillStyle = '#7a95b8';
    for (let y = body + 0.075; y < base - 0.05; y += 0.15) for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(x + (i + 0.5) * w / 4, y, 0.018, 0, 2 * PI); ctx.fill(); }
    box(ctx, x + 0.17, FLOOR - 0.72, 0.28, 0.2, '#c9a45a', 0.02);
    box(ctx, x + 0.19, FLOOR - 0.7, 0.24, 0.16, '#b38d48', 0.015);
    box(ctx, x + 0.19, FLOOR - 1.2, 0.24, 0.16, '#c9a45a', 0.02);
    box(ctx, x - 0.05, top + 0.1, w + 0.1, 0.1, '#ebe4d6', 0.02);
    box(ctx, x + 0.06, top, w - 0.12, 0.11, '#ebe4d6', 0.04);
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
    // the workshop, and the car when there is one (art/cars.js, the first car of the 🚗 Garage)
    win(ctx, L, L.windows[7], '#a8a398', true);
    fa(ctx, 'workbench', 0.15, G, { w: 1.6 });
    const car = (o.cars || [])[0];
    if (car && typeof CarsArt !== 'undefined') CarsArt.draw(ctx, car, 0.1, G + 0.05, 2.8, {});
    else fa(ctx, 'bike', 1.85, G, { w: 1.05, color: '#4f8a96' });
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
  const HOME_DRAW = { room: drawRoomHome, 'rented-studio': drawStudio, 'rented-flat-2': drawFlat2, 'own-flat-2': drawOwn2, 'own-flat-3': drawOwn3, 'own-flat-4': drawBig, 'own-flat-5': drawBig, 'house-garden': drawHouse, 'parents-home': drawParents };

  RoomsArt.register(HOME_LAYOUTS, HOME_DRAW);
  // the pieces art/houses.js builds the other houses with
  const kit = { UPPER, GROUND, SLAB_H, SEAT_H, DESK_H, BED_H, KIDBED_H, SOFA_H, MAT_Y, fa, sp, seated, deskAt, bedAt, segsOf, floorTiles, lamps,
    partitionAt, office, win, tiledStove };
  return { LAYOUTS: HOME_LAYOUTS, DRAW: HOME_DRAW, kit };
})();
