'use strict';

// Vesper Drive — what makes a car the player's own: a number, a name plate, stickers. Rules and places only, no picture and no DOM.
// It lives in the look of a build: look.num = {n: 0…99, c: colour} | null · look.plate = up to 8 letters | '' · look.stickers = [{id, at, c, s}], at most 6
// (at: door | bonnet | roof | rear, c: colour or null for its own, s: 0…2). Stickers that were paid for stand in save.stickers, for all cars.
//   Livery.can(save, id) → {ok, price?} or a refusal like those of the career · Livery.buy(save, id) · Livery.has(look) · Livery.plate(text) only letters
//   Livery.areas(car, shape) → { door, bonnet, roof, rear }, each { w, h, hole } in metres and how it lies on the car (render/stickers.js)
//   Livery.layout(car, look) → [{ area, items: [{num | id, c, x, y, h, w}] }], x to the right and y up from the middle of the area as one reads it

const Livery = {
  has(look) { return !!look && (!!look.num || !!look.plate || !!(look.stickers && look.stickers.length)); },
  // the letters of the three languages, as capitals
  plate(text) { return String(text || '').toUpperCase().replace(/[^A-ZÅÄÖÉА-ЯЁ]/g, '').slice(0, LIVERY.letters); },

  // ---------- who may have a sticker ----------
  can(save, id) {
    const S = STICKERS[id], H = S.how; if (!H) return (save.stickers || []).includes(id) ? { ok: true, price: 0 } : S.price > save.credits ? Career.no('money', S.price, save.credits, Career.earn(save)) : { ok: true, price: S.price };
    if (H.leader) return save.story.leaders.includes(H.leader) ? { ok: true, price: 0 } : Career.no('stickerLeader', 1, 0, { to: 'leader', id: H.leader }, { name: RIVAL_BY_ID[H.leader].name });
    if (H.gold) { const T = Career.races().filter((r) => r.kind === 'trial'), open = Career.open(save); return T.some((r) => save.done[r.id] && save.done[r.id].place === 1) ? { ok: true, price: 0 } : Career.no('stickerGold', 1, 0, { to: 'race', id: (T.find((r) => open.includes(r.district)) || T[0]).id }); }
    if (H.goal) { const G = CAR_IDS.map((c) => Career.carGoal(save, c)), near = Career.carGoal(save, Career.car(save).car); return G.some((g) => g.done) ? { ok: true, price: 0 } : Career.no('stickerGoal', near.n, near.have, { to: 'garage', id: 'cars' }, { car: near.car }); }
    return save.career.lap === 'won' ? { ok: true, price: 0 } : Career.no('stickerLap', 1, 0, Career.canLap(save).ok ? { to: 'lap' } : { to: 'board' });
  },
  buy(save, id) {
    const c = this.can(save, id); if (!c.ok || !c.price) return c;
    save.credits -= c.price; (save.stickers || (save.stickers = [])).push(id); return c;
  },
  // a new car takes the number and the name of the last one along
  carry(from, to) { if (from.num && !to.num) to.num = { ...from.num }; if (from.plate && !to.plate) to.plate = from.plate; },

  // ---------- where it lies ----------
  areas(car) {
    const A = CAR_AREAS[car] || CAR_AREAS.pip, d = A.door, b = A.bonnet, r = A.roof, q = A.rear;
    return { door: { w: d[1] - d[0], h: d[3] - d[2], hole: 0 }, bonnet: { w: b[0] * 2, h: b[2] - b[1], hole: 0 }, roof: { w: r[0] * 2, h: r[2] - r[1], hole: 0 }, rear: { w: q[0] * 2, h: q[2] - q[1], hole: q[3] } };
  },
  layout(car, look) {
    const R = this.areas(car), out = [], num = look.num, all = (look.stickers || []).filter((s) => STICKERS[s.id]), at = (p) => all.filter((s) => s.at === p).map((s) => ({ id: s.id, c: s.c || STICKERS[s.id].colour, h: LIVERY.sizes[s.s] || LIVERY.sizes[1], w: LIVERY.sizes[s.s] || LIVERY.sizes[1] }));
    const digits = (h) => ({ num: String(num.n), c: num.c, h, w: h * (0.60 * String(num.n).length + 0.22) }), put = (area, rows) => { const items = this.stack(R[area], rows.filter((r) => r.length)); if (items.length) out.push({ area, items }); };
    // on the doors the number stands in the middle, the stickers before and behind it
    const D = at('door'), k = Math.ceil(D.length / 2); put('door', [num ? [...D.slice(0, k), digits(LIVERY.number.door), ...D.slice(k)] : D]);
    const B = at('bonnet'); put('bonnet', B.length > 3 ? [B.slice(0, Math.floor(B.length / 2)), B.slice(Math.floor(B.length / 2))] : [B]);
    const T = at('roof'); put('roof', [num ? [digits(LIVERY.number.roof)] : [], ...(T.length > 3 ? [T.slice(0, 3), T.slice(3)] : [T])]);
    // at the rear left and right of the plate, where there is one in the way
    const Q = at('rear'), H = R.rear.hole; if (!H) put('rear', [Q]); else { const side = { w: R.rear.w / 2 - H, h: R.rear.h, hole: 0 }, off = H + side.w / 2, items = []; for (const [list, s] of [[Q.filter((x, i) => i % 2 === 0), 1], [Q.filter((x, i) => i % 2 === 1), -1]]) for (const i of this.stack(side, list.length ? [list] : [])) { i.x += s * off; items.push(i); } if (items.length) out.push({ area: 'rear', items }); }
    return out;
  },
  // rows from top to bottom, everything made smaller together until it fits
  stack(area, rows) {
    if (!rows.length) return []; const g = LIVERY.gap, wide = Math.max(...rows.map((r) => r.reduce((a, i) => a + i.w + g, -g))), tall = rows.map((r) => Math.max(...r.map((i) => i.h))), high = tall.reduce((a, h) => a + h + g, -g), s = Math.min(1, area.w / wide, area.h / high), out = []; let y = high * s / 2;
    rows.forEach((r, k) => { let x = -r.reduce((a, i) => a + i.w + g, -g) * s / 2; for (const i of r) { out.push({ ...i, x: x + i.w * s / 2, y: y - tall[k] * s / 2, w: i.w * s, h: i.h * s }); x += (i.w + g) * s; } y -= (tall[k] + g) * s; });
    return out;
  }
};
