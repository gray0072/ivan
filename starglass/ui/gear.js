'use strict';

// Starglass — found things are seen: the pictures of artifacts in every window (UiGear), the hero with the twelve places round him, the window of a
// find with one movement of light, what a beaten captain leaves behind. Used by ui/parts.js (paint), ui/hero.js, ui/dialogs.js, ui/fights.js,
// ui/campaign.js, ui/shelf.js; the drawings: art/artifacts.js.
//   UiGear.pic(id, size, 'dark')   a canvas; dark = only its shape · UiGear.tab(h, a) the gear of a hero · UiGear.found(a) · UiGear.all(h) → ids
//   canvas[data-gear] = 'a:<artifact>' | 'l:<mission>' a great lamp | 'p:<id>' somebody of the shelf | 'd:<who>' the hero inside the ring of places

const UiGear = (() => {
  // clockwise from the top, about where one wears them
  const RING = ['head', 'eyes', 'cloak', 'off', 'ring2', 'belt', 'boots', 'satchel', 'ring1', 'main', 'body', 'neck'];
  // the faint shapes of empty places, 24 × 24, lines
  const HAND = 'M8 20.500h8.500V16c2-1.500 2.300-4 2.300-7 0-3.800-2.300-5.500-5-5.500S8.800 5.200 8.800 9v2.600L6.700 9.800c-1.500-1.200-3.200.4-2.200 2L8 16.500z';
  const GHOST = {
    head: 'M5.500 15c0-7.500 3-10.500 6.500-10.500s6.500 3 6.500 10.500M2 15.500c5 3.400 15 3.400 20 0', eyes: 'M6.500 9a4 4 0 1 0 .01 0zM17.500 9a4 4 0 1 0 .01 0zM10.500 12.500c1-1 2-1 3 0', neck: 'M4.500 4c0 7.500 3.500 10.500 7.500 10.500S19.500 11.500 19.500 4M12 15a2.600 2.600 0 1 0 .01 0z',
    cloak: 'M9 4c-4 2-4.500 8-6 15.500 6-1.500 12-1.500 18 0C19.500 12 19 6 15 4c-2 1.800-4 1.800-6 0zM12 6v12', body: 'M8.500 3.500 4 6l2 5v9.500h12V11l2-5-4.500-2.500c-1 4-6 4-7 0z', main: HAND, off: HAND,
    belt: 'M2.500 9h19v6h-19zM9 7h6v10H9z', ring1: 'M12 8.500a6 6 0 1 0 .01 0zM9.500 3.500h5l1.500 2.500-4 3-4-3z', ring2: 'M12 8.500a6 6 0 1 0 .01 0zM9.500 3.500h5l1.500 2.500-4 3-4-3z', boots: 'M8 3.500h6V13c4 .5 6 2 6 5.500H8z', satchel: 'M4 9.500h16V20H4zM8 9.500V7a4 4 0 0 1 8 0v2.500M4 13.500h16'
  };
  const ghost = (slot) => '<svg class="ghost' + (slot === 'off' ? ' turned' : '') + '" viewBox="0 0 24 24" aria-hidden="true"><path d="' + GHOST[slot] + '"/></svg>';
  const canvas = (key, w, h = w, dark) => '<canvas class="pic" data-gear="' + key + '"' + (dark ? ' data-dark="1"' : '') + ' style="' + (w ? 'width:' + w + 'px;height:' + h + 'px' : 'width:100%;height:100%') + '"></canvas>';
  const pic = (id, size, dark) => canvas('a:' + id, size, size, dark);
  const all = (h) => [...Object.values(h.gear).filter(Boolean), ...h.bag];

  // ── painting: a finished picture is kept, a window drawn again at every tap costs nothing ──
  const kept = new Map();
  function make(key, w, h, dark) {
    const name = key + ':' + w + ':' + h + (dark ? ':d' : ''); let c = kept.get(name); if (c) return c;
    if (kept.size > 240) kept.clear();
    c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), s = Math.min(w, h), id = key.slice(2); g.translate(w / 2, h / 2);
    if (key[0] === 'a') Art.artifact(g, id, { size: s * 0.96, bare: dark });
    else if (key[0] === 'l') Art.greatLamp(g, CAMPAIGN.indexOf(id), { size: s * 0.96, lit: !dark });
    else if (key[0] === 'p') person(g, SHELF_PEOPLE.find((p) => p.id === id), s);
    else doll(g, id, s);
    if (dark && key[0] !== 'l') { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#4b5a8c'; g.fillRect(0, 0, w, h); }
    kept.set(name, c); return c;
  }
  function paint(cv) {
    const k = Math.min(2, window.devicePixelRatio || 1), w = Math.round(cv.clientWidth * k), h = Math.round(cv.clientHeight * k); if (!w || !h) return;
    cv.width = w; cv.height = h; cv.getContext('2d').drawImage(make(cv.dataset.gear, w, h, !!cv.dataset.dark), 0, 0);
  }
  // somebody of the shelf: a creature, a hero, a thing of the map; the middle of the box is (0, 0)
  function person(g, p, s) {
    g.translate(0, s * 0.43);
    if (p.unit) { const A = UNIT_ART[p.unit], fly = A.fly || 0, k = Math.min(s * 0.84 / A.h, s * 0.7 / A.w); g.translate(0, fly * k); Art.unit(g, p.unit, { pose: 'idle', t: 0, size: k * 100, facing: 1, side: 'you', bare: true }); return; }
    if (p.hero) { const k = s * 0.8 / 63; g.translate(-10 * k, 0); g.scale(k, k); Art.hero(g, p.hero, { side: 'you' }); return; }
    if (p.thing === 'freed') { g.translate(0, -s * 0.43); Art.freed(g, { size: s * 0.96 }); return; }
    const S = OBJECTS[p.thing].size, k = Math.min(s * 0.94 / (S[0] * TILE), s * 0.84 / (S[1] * TILE)) * (p.look === 'oldoak' ? 0.8 : 1); g.scale(k, k); Art.object(g, p.thing, { t: p.thing, look: p.look });
  }
  // the hero in lamp light, a ring of brass for the places, a thread of light dots from him to each
  function doll(g, who, s) {
    const R = s * 0.413, w = g.createRadialGradient(0, 0, 0, 0, 0, R); w.addColorStop(0, 'rgba(255,196,112,.34)'); w.addColorStop(0.55, 'rgba(120,120,200,.16)'); w.addColorStop(1, 'rgba(120,120,200,0)'); g.fillStyle = w; g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill();
    g.strokeStyle = 'rgba(185,141,79,.5)'; g.lineWidth = Math.max(1, s * 0.004); g.beginPath(); g.arc(0, 0, R, 0, 7); g.stroke();
    g.fillStyle = 'rgba(255,216,150,.5)'; for (let i = 0; i < 12; i++) for (let j = 0; j < 3; j++) { const a = -Math.PI / 2 + i * Math.PI / 6, r = R * (0.52 + j * 0.085); g.beginPath(); g.arc(Math.cos(a) * r, Math.sin(a) * r * 1.02, s * (0.0045 - j * 0.0008), 0, 7); g.fill(); }
    g.save(); const k = s * 0.0073; g.translate(-3 * k, s * 0.212); g.scale(k, k); Art.hero(g, who, { side: 'you' }); g.restore();
  }

  // ── the gear of a hero ──
  // what the card shows: the piece picked, else the newest in the bag, else the first one worn
  function chosen(h, a) {
    const p = a.piece;
    if (p && p.slot && h.gear[p.slot]) return { id: h.gear[p.slot], slot: p.slot };
    if (p && p.slot) { const fits = h.bag.filter((id) => ARTIFACTS[id].slot === GEAR_SLOTS[p.slot]); return fits.length ? { id: fits[fits.length - 1] } : { free: p.slot }; }
    if (p && h.bag.includes(p.id)) return { id: p.id };
    if (h.bag.length) return { id: h.bag[h.bag.length - 1] };
    const slot = RING.find((s) => h.gear[s]); return slot ? { id: h.gear[slot], slot } : {};
  }
  const place = (slot) => tr(HeroText.SLOT[slot]);
  const slotOf = (id) => Object.keys(GEAR_SLOTS).find((s) => GEAR_SLOTS[s] === ARTIFACTS[id].slot);
  // the piece worn now where this one of the bag would go
  const instead = (h, id) => { const own = Object.keys(GEAR_SLOTS).filter((s) => GEAR_SLOTS[s] === ARTIFACTS[id].slot); return own.every((s) => h.gear[s]) ? h.gear[own[0]] : null; };
  function card(h, p, more) {
    if (!p.id) return '<div class="piece"><span class="shape">' + ghost(p.free || 'satchel') + '</span><div><p><b>' + esc(p.free ? place(p.free) : tr('Nothing yet')) + '</b></p><p class="muted">' + esc(tr('This place is free. Look for gear on the map: guarded pieces are the best.')) + '</p></div></div>' + (more ? '<div class="acts">' + more + '</div>' : '');
    const A = ARTIFACTS[p.id], old = !p.slot && instead(h, p.id);
    return '<div class="piece">' + pic(p.id, 112) + '<div><p><b>' + esc(tr(A.name)) + '</b></p><p><small class="rank ' + A.rank + '">' + esc(tr(RANKS[A.rank].name)) + '</small> <small>' + esc(place(p.slot || slotOf(p.id))) + '</small></p><p class="gives">' + esc(HeroText.bonus(p.id)) + '</p><p class="muted">' + esc(tr(A.text)) + '</p>' +
      (old ? '<p class="old">' + pic(old, 30) + '<small>' + esc(tr('It takes the place of: {name}.', { name: tr(ARTIFACTS[old].name) })) + ' ' + esc(HeroText.bonus(old)) + '</small></p>' : '') + '</div></div>' +
      '<div class="acts">' + (p.slot ? UiParts.btn(esc(tr('Take off')), 'off', { data: { slot: p.slot } }) : UiParts.btn(esc(tr('Put on')), 'wear', { id: p.id, cls: 'main' })) + more + '</div>';
  }
  function tab(h, a) {
    const p = chosen(h, a), n = RING.length;
    const places = RING.map((slot, i) => {
      const id = h.gear[slot], w = -Math.PI / 2 + i * 2 * Math.PI / n, on = p.slot === slot || p.free === slot;
      return '<button type="button" class="place' + (id ? '' : ' empty') + '" data-do="place" data-slot="' + slot + '" aria-pressed="' + on + '" aria-label="' + esc(id ? place(slot) + ': ' + tr(ARTIFACTS[id].name) : place(slot)) + '" style="left:' + (50 + Math.cos(w) * 41.3).toFixed(2) + '%;top:' + (50 + Math.sin(w) * 41.3).toFixed(2) + '%">' + (id ? canvas('a:' + id) : ghost(slot)) + '</button>';
    }).join('');
    const bag = h.bag.length ? '<h3>' + esc(tr('In the bag')) + '</h3><div class="bag">' + h.bag.map((id) => '<button type="button" class="place in" data-do="piece" data-id="' + id + '" aria-pressed="' + (!p.slot && p.id === id) + '" aria-label="' + esc(tr(ARTIFACTS[id].name)) + '">' + canvas('a:' + id) + '</button>').join('') + '</div>' : '';
    return { doll: '<div class="doll">' + canvas('d:' + h.who) + places + '</div>', side: card(h, p, h.side === 'you' && Shelf.started() ? Shelf.button() : '') + bag };
  }
  const on = {
    place(d, a) { a.piece = { slot: d.slot }; }, piece(d, a) { a.piece = { id: d.id }; }, shelf() { UI.open('shelf', { now: G && G.mission }); return false; },
    wear(d, a) { const h = World.hero(a.hero), r = Heroes.wear(h, d.id); if (!r.ok) { UI.toast(UiParts.say(r), 'no'); return; } a.piece = { slot: Object.keys(GEAR_SLOTS).find((s) => GEAR_SLOTS[s] === ARTIFACTS[d.id].slot && h.gear[s] === d.id) }; },
    off(d, a) { const h = World.hero(a.hero), id = h.gear[d.slot], r = Heroes.takeOff(h, d.slot); if (!r.ok) UI.toast(UiParts.say(r), 'no'); else a.piece = { id }; }
  };

  // ── a find: large, and once the light goes over it ──
  function found(a) {
    const id = a.visit.got.artifact, A = ARTIFACTS[id], h = Play.hero(), bag = h && !Object.values(h.gear).includes(id) && h.bag.includes(id), worn = h && Object.values(h.gear).includes(id), plain = a.visit.say === 'Found: {name}.', unit = Object.keys(a.visit.got).find((k) => UNITS[k]);
    return '<div class="unitcard treasure"><canvas class="pic shine" data-shine="' + id + '"></canvas><div>' + (plain ? '' : '<p>' + esc(UiParts.say(a.visit)) + '</p>') + '<p class="tale">' + esc(tr(A.text)) + '</p><p><small class="rank ' + A.rank + '">' + esc(tr(RANKS[A.rank].name)) + '</small> <small>' + esc(place(slotOf(id))) + '</small></p><p class="gives">' + esc(HeroText.bonus(id)) + '</p>' +
      (worn ? '<p class="muted">' + esc(tr('{name} wears it from now on.', { name: UiParts.name(h) })) + '</p>' : bag ? '<p class="muted">' + esc(tr('It lies in the bag: another piece is worn there.')) + '</p>' : '') + (unit ? '<p class="along2">' + UiParts.unit(unit, 44, 44) + '<small>' + esc(tr(UNITS[unit].name)) + ' ×' + a.visit.got[unit] + '</small></p>' : '') + '</div></div>' +
      '<div class="foot">' + (bag ? UiParts.btn(esc(tr('Compare')), 'gear', { id }) : '') + Shelf.button() + UiParts.btn(esc(tr('Continue')), 'close', { safe: true, cls: 'main' }) + '</div>';
  }
  const foundOn = { shelf: on.shelf, gear(d) { UI.open('hero', { hero: Play.hero().id, tab: 'gear', piece: { id: d.id } }); return false; } };
  // the light comes up behind the piece, a bright band crosses it once, then all is still
  const SHINE_MS = 1900;
  function shine(win) {
    const cv = win.querySelector('.shine'); if (!cv) return;
    const k = Math.min(2, window.devicePixelRatio || 1), s = Math.round(cv.clientWidth * k), id = cv.dataset.shine, rank = ARTIFACTS[id].rank; if (!s) return;
    cv.width = cv.height = s; const g = cv.getContext('2d'), still = document.createElement('canvas'), lit = document.createElement('canvas'); still.width = still.height = lit.width = lit.height = s;
    { const q = still.getContext('2d'); q.translate(s / 2, s / 2); Art.artifact(q, id, { size: s * 0.96, bare: true }); }
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, t0 = performance.now(), q = lit.getContext('2d');
    const step = () => {
      if (!cv.isConnected) return;
      const t = calm ? 1 : Math.min(1, (performance.now() - t0) / SHINE_MS), up = 1 - Math.pow(1 - Math.min(1, t * 1.7), 3), x = s * (-0.5 + 2 * Math.max(0, (t - 0.18) / 0.82));
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, s, s); g.save(); g.translate(s / 2, s / 2); g.globalAlpha = up; Art.artifactLight(g, rank, { size: s * 0.96, t: t < 1 ? t * SHINE_MS / 1000 : SHINE_MS / 1000 }); g.restore(); g.drawImage(still, 0, 0);
      if (t < 1) {
        q.globalCompositeOperation = 'copy'; q.drawImage(still, 0, 0); q.globalCompositeOperation = 'source-in'; const b = q.createLinearGradient(x - s * 0.24, 0, x + s * 0.24, s * 0.16); b.addColorStop(0, 'rgba(255,240,206,0)'); b.addColorStop(0.5, 'rgba(255,248,226,.78)'); b.addColorStop(1, 'rgba(255,240,206,0)'); q.fillStyle = b; q.fillRect(0, 0, s, s); g.drawImage(lit, 0, 0);
        requestAnimationFrame(step);
      }
    };
    step();
  }

  return { pic, canvas, all, tab, on, found, foundOn, shine, paint, instead };
})();

// ---- what a beaten captain had with him: his gear goes to the winner (Heroes.leave) ----
UI.def('spoils', {
  title: () => tr('He leaves something behind'), cls: 'small',
  html: (a) => '<ul class="list spoils">' + a.list.map((id) => '<li>' + UiGear.pic(id, 64) + '<p><b>' + esc(tr(ARTIFACTS[id].name)) + '</b><small>' + esc(HeroText.bonus(id)) + '</small><small class="muted">' + esc(tr(ARTIFACTS[id].text)) + '</small></p></li>').join('') + '</ul><div class="foot">' + UiParts.btn(esc(tr('To the gear')), 'gear') + UiParts.btn(esc(tr('Continue')), 'close', { safe: true, cls: 'main' }) + '</div>',
  on: { gear(d, a) { UI.open('hero', { hero: a.hero, tab: 'gear' }); return false; } }
});
