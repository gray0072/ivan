'use strict';

// Dev Life — render/photo.js: the year's photo drawn as a polaroid from a photo description (sim/goals.js's album
// entry, sim/gallery.js's Gallery.photo): a cream frame with a handwritten caption under a picture composed from the
// scene's own art — the place (a home's cut-away from art/rooms.js with the window's sky and city, or a place of
// render/vignettes.js), the people in `who` (the partner, the kids at their age, the pet, Max, the parents) standing
// with the hero as a group, the hero at that age, weight and glasses in the clothes of the event and the season, the
// season's light. Everything is deterministic: the same photo draws the same picture (no Math.random; looks the
// state does not hold come from Rng.stream seeded by ids). Each picture is cached by its photo, size and options.
// Used by ui/birthday.js, ui/tabs/goals.js (the album), ui/memoir.js and ui/gallery.js (the shareable picture).
// Owner: session 5 · track C (reports UI). Contract: spec/contracts.md › Drawing.
//
//   Photo.draw(ctx, rect, photo, opts?)   rect = { x, y, w, h } in the ctx's units (the whole polaroid, frame
//       included); photo = { kind: 'year' | 'dream' | 'chapter', year, age, event, place, who: ['partner',
//       'kid:<id>', 'pet', 'max', 'parents'], home, season, title, kg, glasses, id? }; opts = { look, heightCm,
//       people: { partner: { look }, kids: [{ id, born: { y }, look }], pet: { kind } }, kidBorn: { id: year },
//       caption: the text under the picture (default: the year), frame: false (the picture alone), scale (the
//       ctx's px per unit, for the cache's sharpness; default: the ctx's transform) } — without opts the hero and
//       the people come from S when a life is loaded.
//   Photo.castOf(album) → { kidBorn: { id: year } }   the kids' birth years guessed from the first photo they are in
//       (a Gallery entry keeps no kids' birthdays: the Memoir and the Gallery pass it as opts)
//
// CONTRACT: § 13 gives Photo.draw(ctx, rect, photo); the optional fourth argument (the look and the people a Gallery
// entry does not keep in its photos) and Photo.castOf are additions.

const Photo = (() => {
  const PI = Math.PI;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const cache = new Map();
  const CACHE_MAX = 48;
  const FRAME = '#f6f1e6', FRAME_EDGE = '#e2d8c4', INK = '#4a3f35';
  // the events the hero cheers at, the ones taken at the desk, and the hour each kind of photo is taken at
  const CHEER = { dream: 1, chapter: 1, married: 1, fifty: 1, move: 1, graduation: 1, firstJob: 1, promotion: 1, marathon: 1, talk: 1, kidLeft: 1 };
  const DESK_EVENTS = { pc: 1, app: 1, skill: 1, study: 1, side: 1 };
  const HOUR = { party: 20, fifty: 19.5, friends: 19, cafe: 18, married: 16, park: 10.5, train: 9, office: 11, meeting: 11, lecture: 10,
    conference: 14 };

  function hash(...a) { return Rng.hash(...a.map((x) => (x === undefined || x === null ? '' : String(x)))); }
  const isHome = (id) => !!id && ((typeof HOMES !== 'undefined' && HOMES.some((h) => h.id === id)) || id === 'parents-home' || id === 'room');
  const ageOf = (born, year) => (born && born.y ? year - born.y + 0.4 : null);

  // ---------- who is in the picture, and how they look ----------

  function heroLook(o) {
    if (o.look) return o.look;
    if (typeof S !== 'undefined' && S && S.hero) return S.hero.look;
    return { body: 'a', skin: 2, hair: 'short', hairColor: 1, eyes: 0, beard: false };
  }
  function people(o) {
    if (o.people) return o.people;
    if (o.look) return {};
    return typeof S !== 'undefined' && S && S.people ? S.people : {};
  }
  // a look the state does not keep, the same every time for the same id (a kid takes after the hero a little)
  function lookFor(id, base) {
    const r = Rng.stream(hash('photo-look', id));
    const kid = String(id).indexOf('kid') === 0;
    const b = base || {};
    return { body: r.float() < 0.5 ? 'a' : 'b', skin: kid && b.skin !== undefined ? clamp(b.skin + r.int(-1, 1), 0, 4) : r.int(0, 4),
      hair: r.pick(kid ? ['short', 'curly', 'ponytail', 'long', 'buzz'] : ['long', 'bun', 'ponytail', 'short', 'curly']),
      hairColor: kid && b.hairColor !== undefined && r.float() < 0.6 ? b.hairColor : r.int(0, 5), eyes: r.int(0, 1), beard: false };
  }
  function clothesOf(ph, place, adult) {
    const ev = ph.event, y = ph.year || 2016, season = ph.season;
    if (ev === 'married') return 'suit';
    if (ev === 'marathon' || (place === 'park' && ev !== 'fifty')) return 'sport';
    if (ev === 'fifty' || ev === 'graduation') return adult ? 'shirt' : 'hoodie';
    if (place === 'office' || place === 'meeting' || place === 'conference') return y < 2018 || ph.title === 'lead' || ph.title === 'cto' ? 'shirt' : y >= 2026 ? 'knit' : 'hoodie';
    if (season === 'summer' && y >= 2018) return 'tee';
    if (season === 'winter' || y >= 2030) return 'knit';
    return 'hoodie';
  }

  // the group: the hero and the others on his left and right (PeopleArt's params; the hero's are HeroArt's)
  function cast(ph, o, place, pose) {
    const P = people(o), look = heroLook(o);
    const year = ph.year || 2016, age = ph.age || 18;
    const hero = { pose, t: 0, facing: 1, age, heightCm: o.heightCm || (typeof S !== 'undefined' && S && S.hero ? S.hero.heightCm : 178),
      weightKg: ph.kg || 70, look, glasses: !!ph.glasses, clothes: clothesOf(ph, place, true), year, mood: 0.85, seed: hash('hero', look.hair) % 97 };
    const left = [], right = [];
    const who = ph.who || [];
    const kids = [];
    for (const w of who) {
      if (w.indexOf('kid:') !== 0) continue;
      const id = w.slice(4);
      const k = (P.kids || []).find((x) => x.id === id);
      let a = k ? ageOf(k.born, year) : null;
      if (a === null && o.kidBorn && o.kidBorn[id] !== undefined) a = year - o.kidBorn[id] + 0.4;
      if (a === null) a = 3 + kids.length * 2;
      kids.push({ id, age: Math.max(0.3, a), look: (k && k.look) || lookFor('kid-' + id, look) });
    }
    kids.sort((a, b) => b.age - a.age);
    const baby = ph.event === 'kid' ? kids.find((k) => k.age < 1.2) : null;
    let held = false;
    if (who.indexOf('partner') >= 0) {
      const pl = (P.partner && P.partner.look) || lookFor('partner-' + hash(look.hair, look.skin, look.hairColor), null);
      const p = { who: 'partner', pose: 'stand', t: 0, facing: -1, age, look: pl, clothes: clothesOf(ph, place, true), year, mood: 0.8, seed: 7 };
      if (baby) { p.hold = 'baby'; p.baby = { age: Math.min(0.9, baby.age), look: baby.look, colors: { top: '#e5704f' }, seed: 3 }; held = true; }
      right.push(p);
    }
    kids.forEach((k, i) => {
      if (k === baby && held) return;
      const p = { who: 'kid', pose: k.age < 1 ? 'sit' : 'stand', t: 0, facing: i % 2 ? 1 : -1, age: k.age, look: k.look,
        clothes: k.age >= 4 ? clothesOf(ph, place, false) : undefined, year, mood: 0.9, seed: 13 + i };
      (i % 2 ? left : right).push(p);
    });
    if (who.indexOf('max') >= 0) left.push({ who: 'max', pose: 'stand', t: 0, facing: 1, age, look: PeopleArt.lookOf('max'), clothes: clothesOf(ph, place, true), year, mood: 0.8, seed: 41 });
    if (who.indexOf('parents') >= 0) {
      const fake = { hero: { look } };
      left.push({ who: 'parent', pose: 'stand', t: 0, facing: 1, age: age + 27, look: PeopleArt.lookOf('mum', fake, 0), clothes: 'knit', year, mood: 0.9, seed: 51 });
      left.push({ who: 'parent', pose: 'stand', t: 0, facing: 1, age: age + 29, look: PeopleArt.lookOf('dad', fake, 1), clothes: 'shirt', year, mood: 0.9, seed: 52 });
    }
    if (who.indexOf('pet') >= 0) {
      const dog = ((P.pet && P.pet.kind) || o.pet) === 'dog';
      right.push({ who: dog ? 'dog' : 'cat', pose: 'sit', t: 0, facing: -1, look: { kind: dog ? 'dog' : 'cat', fur: dog ? 'brown' : 'tabby' }, age: 4, seed: 9 });
    }
    hero.facing = right.length >= left.length ? 1 : -1;     // the hero turns to the bigger side of the group
    return { hero, left, right };
  }
  const gap = (p) => (p.who === 'cat' || p.who === 'dog' ? 0.45 : p.who === 'kid' ? (p.age < 4 ? 0.42 : 0.48) : 0.56);
  // the group's x offsets from the hero, in metres, and its extent
  function rowOf(g) {
    const out = [{ p: g.hero, dx: 0, hero: true }];
    let x = 0, xl = 0;
    for (const p of g.right) { x += gap(p); out.push({ p, dx: x }); }
    for (const p of g.left) { xl -= gap(p); out.push({ p, dx: xl }); }
    return { list: out, minX: xl, maxX: x };
  }
  function drawPerson(ctx, x, y, s, it) {
    if (it.hero) HeroArt.draw(ctx, x, y, s, it.p);
    else PeopleArt.draw(ctx, x, y, s, it.p);
  }

  // ---------- the picture: a home ----------

  function sky(ctx, r, pal, season) {
    const g = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
    g.addColorStop(0, pal.sky); g.addColorStop(1, pal.skyLow);
    ctx.fillStyle = g; ctx.fillRect(r.x, r.y, r.w, r.h);
    if (season === 'winter') { ctx.fillStyle = 'rgba(255, 255, 255, 0.18)'; ctx.fillRect(r.x, r.y, r.w, r.h); }
  }

  function monitor(ctx, x, y, s, year) {
    const w = (year >= 2020 ? 0.62 : 0.5) * s, h = w * 0.6, top = y - 0.05 * s - h;
    ctx.fillStyle = '#2b2f38';
    ctx.fillRect(x - w * 0.06, y - 0.05 * s, w * 0.12, 0.05 * s);
    ctx.fillRect(x - w / 2, top, w, h);
    const g = ctx.createLinearGradient(0, top, 0, y);
    g.addColorStop(0, '#7fb6ff'); g.addColorStop(1, '#3c6fc0');
    ctx.fillStyle = g;
    ctx.fillRect(x - w / 2 + 0.02 * s, top + 0.02 * s, w - 0.04 * s, h - 0.04 * s);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';     // a few lines of code
    for (let i = 0; i < 5; i++) ctx.fillRect(x - w / 2 + 0.05 * s + (i % 3) * 0.03 * s, top + 0.06 * s + i * 0.045 * s, w * (0.3 + ((i * 37) % 40) / 100), 0.015 * s);
  }

  function home(ctx, R, ph, o) {
    const homeId = isHome(ph.place) ? ph.place : ph.home || 'dorm';
    const L = RoomsArt.layout(homeId);
    const atDesk = ph.place === 'desk' || !!DESK_EVENTS[ph.event];
    const spot = (atDesk ? L.spots.study : L.spots.family || L.spots.stand) || L.spots.stand || { x: L.w / 2, y: L.h, room: null };
    const room = L.rooms.find((r) => r.id === spot.room) || L.rooms[0];
    const season = ph.season || 'summer';
    const hourF = atDesk ? 20.5 : HOUR[ph.event] || 16.5;
    const pal = Palette.at(hourF, season);
    const g = cast(ph, o, homeId, atDesk ? 'desk' : CHEER[ph.event] ? 'cheer' : 'stand');
    if (atDesk) g.hero.facing = spot.facing || 1;
    const row = rowOf(g);
    // the frame: the room's height and a little of the floor in front; the group stands where the room has space
    const s = R.h / 3.05;
    const floorY = spot.y;
    const gx = atDesk ? spot.x : clamp(spot.x, room.x + 0.35 - row.minX, room.x + room.w - 0.35 - row.maxX);
    let cx = atDesk ? spot.x - 0.25 * (g.hero.facing || 1) : gx + (row.minX + row.maxX) / 2;
    const vw = R.w / s;
    cx = clamp(cx, vw / 2 - 0.3, L.w - vw / 2 + 0.3);
    const cam = { x: R.x + R.w / 2 - cx * s, y: R.y + R.h * 0.9 - floorY * s, scale: s };
    // behind the home a soft wall; in the windows the sky and the city
    ctx.fillStyle = '#4a4252';
    ctx.fillRect(R.x, R.y, R.w, R.h);
    (L.windows || [L.window]).forEach((w, i) => {
      if (!w) return;
      const wr = { x: cam.x + w.x * s, y: cam.y + w.y * s, w: w.w * s, h: w.h * s };
      if (wr.x > R.x + R.w || wr.x + wr.w < R.x) return;
      ctx.save(); ctx.beginPath(); ctx.rect(wr.x, wr.y, wr.w, wr.h); ctx.clip();
      sky(ctx, wr, pal, season);
      if (typeof CityArt !== 'undefined') CityArt.draw(ctx, wr, { year: ph.year, hourF, season, weather: 'clear', seed: hash('city', homeId, i) });
      ctx.restore();
    });
    RoomsArt.draw(ctx, L, cam, Palette.at(12, season), { desk: o.desk || {}, seed: 1 });
    const pc = L.anchors.pc;
    if (atDesk) {
      if (pc) monitor(ctx, cam.x + pc.x * s, cam.y + pc.y * s, s, ph.year);
      // the others look over the hero's shoulder
      let k = 0;
      for (const it of row.list) {
        if (it.hero) continue;
        k++;
        PeopleArt.draw(ctx, cam.x + (spot.x - (g.hero.facing || 1) * (0.5 + 0.42 * k)) * s, cam.y + spot.y * s, s, Object.assign({}, it.p, { facing: g.hero.facing || 1 }));
      }
      drawPerson(ctx, cam.x + spot.x * s, cam.y + spot.y * s, s, row.list[0]);
    } else {
      for (const it of row.list) drawPerson(ctx, cam.x + (gx + it.dx) * s, cam.y + floorY * s, s, it);
    }
    // the hour's light over everything (softened: it is a photo, with a flash), a lamp's or a screen's glow
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = Palette.mix(pal.light, '#ffffff', 0.4);
    ctx.fillRect(R.x, R.y, R.w, R.h);
    if (atDesk || hourF > 19) {
      ctx.globalCompositeOperation = 'screen';
      const x = atDesk && pc ? cam.x + pc.x * s : R.x + R.w / 2, y = atDesk && pc ? cam.y + pc.y * s - 0.2 * s : R.y + R.h * 0.3;
      const glow = ctx.createRadialGradient(x, y, 0, x, y, R.w * 0.55);
      glow.addColorStop(0, atDesk ? 'rgba(140, 190, 255, 0.35)' : 'rgba(255, 200, 120, 0.35)'); glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = glow; ctx.fillRect(R.x, R.y, R.w, R.h);
    }
    ctx.restore();
  }

  // ---------- the picture: a place ----------

  function place(ctx, R, ph, o) {
    const id = ph.place;
    const hourF = HOUR[id] || HOUR[ph.event] || 13;
    const g = cast(ph, o, id, 'stand');
    const detail = ph.event === 'talk' || (ph.kind === 'dream' && id === 'conference') ? 'talk' : null;
    const view = { hourF, date: { y: ph.year, m: 6, d: 15, dow: 2 }, day: 0, season: ph.season || 'summer', weather: 'clear', snow: false, year: ph.year,
      now: { act: { park: 'sport', office: 'work', meeting: 'work', lecture: 'classes' }[id] || 'friends', detail, place: 'out', vignette: id },
      hero: g.hero, cast: { max: { look: PeopleArt.lookOf('max'), heightCm: 176, weightKg: 74 } },
      job: ph.title ? { title: ph.title, kind: 'product', where: 'office' } : null, kids: [], talk: detail === 'talk', others: [] };
    const head = Vignettes.draw(ctx, R, id, view, 0);
    // the people of the photo stand in front, beside the hero
    const others = g.left.concat(g.right);
    if (!others.length) return;
    const s = head ? head.scale * 1.15 : R.h / 2.6;
    const hx = head ? head.x : R.x + R.w / 2;
    const floor = R.y + R.h - 0.04 * s;
    let l = 0, r = 0;
    others.forEach((p, i) => {
      const toRight = (i % 2 === 0) === (hx < R.x + R.w / 2);
      const dx = toRight ? (r += gap(p)) : -(l += gap(p));
      PeopleArt.draw(ctx, hx + dx * s, floor, s, Object.assign({}, p, { facing: toRight ? -1 : 1 }));
    });
  }

  // ---------- the polaroid ----------

  function caption(ctx, text, x, y, w, size) {
    ctx.fillStyle = INK;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // a long caption is written smaller (down to 60 %), then shortened
    const font = (px) => { ctx.font = 'italic 600 ' + px + 'px "Segoe Print", "Bradley Hand", "Comic Sans MS", cursive'; };
    let px = size;
    font(px);
    while (px > size * 0.6 && ctx.measureText(String(text)).width > w) font(--px);
    let t = String(text);
    while (t.length > 3 && ctx.measureText(t).width > w) t = t.slice(0, -2) + '…';
    ctx.fillText(t, x, y);
  }
  function star(ctx, x, y, r, col) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -PI / 2 + i * PI / 5, rr = i % 2 ? r * 0.45 : r;
      ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.closePath(); ctx.fillStyle = col; ctx.fill();
  }

  function paint(ctx, R, ph, o) {
    const framed = o.frame !== false;
    const m = framed ? Math.round(Math.min(R.w, R.h) * 0.055) : 0;
    const bottom = framed ? Math.round(R.h * 0.17) : 0;
    const P = { x: R.x + m, y: R.y + m, w: R.w - 2 * m, h: R.h - m - (framed ? bottom : m) };
    if (framed) {
      ctx.fillStyle = FRAME;
      ctx.fillRect(R.x, R.y, R.w, R.h);
      ctx.strokeStyle = FRAME_EDGE; ctx.lineWidth = Math.max(1, R.w * 0.004);
      ctx.strokeRect(R.x + 0.5, R.y + 0.5, R.w - 1, R.h - 1);
    }
    ctx.save();
    ctx.beginPath(); ctx.rect(P.x, P.y, P.w, P.h); ctx.clip();
    try {
      const pl = ph.place;
      if (pl && !isHome(pl) && pl !== 'desk' && pl !== 'home' && typeof Vignettes !== 'undefined' && Vignettes.has(pl)) place(ctx, P, ph, o);
      else home(ctx, P, ph, o);
    } catch (e) {
      console.warn('Photo: could not draw', ph, e);
      ctx.fillStyle = '#8b97a8'; ctx.fillRect(P.x, P.y, P.w, P.h);
    }
    // a photo's look: warm or cool by the season, the edges a little darker, a soft fade
    const tone = { summer: 'rgba(255, 196, 120, 0.10)', autumn: 'rgba(230, 150, 80, 0.10)', winter: 'rgba(150, 190, 255, 0.10)',
      spring: 'rgba(200, 240, 170, 0.08)' }[ph.season] || 'rgba(255, 210, 150, 0.08)';
    ctx.fillStyle = tone; ctx.fillRect(P.x, P.y, P.w, P.h);
    const cx = P.x + P.w / 2, cy = P.y + P.h / 2;
    const vg = ctx.createRadialGradient(cx, cy, Math.min(P.w, P.h) * 0.35, cx, cy, Math.max(P.w, P.h) * 0.75);
    vg.addColorStop(0, 'rgba(40, 25, 10, 0)'); vg.addColorStop(1, 'rgba(40, 25, 10, 0.32)');
    ctx.fillStyle = vg; ctx.fillRect(P.x, P.y, P.w, P.h);
    ctx.fillStyle = 'rgba(255, 248, 235, 0.07)'; ctx.fillRect(P.x, P.y, P.w, P.h);
    ctx.restore();
    if (framed) {
      const text = o.caption !== undefined ? o.caption : String(ph.year || '');
      const y = R.y + R.h - bottom / 2 - m * 0.2;
      caption(ctx, text, R.x + R.w / 2, y, R.w - 2 * m - bottom * 0.9, Math.max(9, Math.round(bottom * 0.42)));
      if (ph.kind === 'dream' || ph.kind === 'chapter') star(ctx, R.x + R.w - m - bottom * 0.3, y, bottom * 0.22, '#e3a73a');
    }
  }

  // the picture is painted once per photo, size and options, then copied
  function draw(ctx, rect, photo, opts) {
    if (!ctx || !rect || !photo || !(rect.w > 4) || !(rect.h > 4)) return;
    const o = opts || {};
    const tf = ctx.getTransform();
    const k = clamp(o.scale || Math.hypot(tf.a, tf.b) || 1, 1, 4);
    const W = Math.round(rect.w * k), H = Math.round(rect.h * k);
    const life = !o.look && !o.people && typeof S !== 'undefined' && S && S.hero ? [S.hero.look, S.hero.heightCm, S.people && S.people.partner ? S.people.partner.look : 0] : 0;
    const key = JSON.stringify([photo, W, H, o.caption, o.frame, o.look, o.heightCm, o.kidBorn, o.people || 0, o.desk || 0, life]);
    let cv = cache.get(key);
    if (!cv) {
      cv = document.createElement('canvas');
      cv.width = W; cv.height = H;
      const g = cv.getContext('2d');
      g.scale(k, k);
      paint(g, { x: 0, y: 0, w: rect.w, h: rect.h }, photo, o);
      cache.set(key, cv);
      if (cache.size > CACHE_MAX) cache.delete(cache.keys().next().value);
    }
    ctx.drawImage(cv, rect.x, rect.y, rect.w, rect.h);
  }

  function castOf(album) {
    const kidBorn = {};
    for (const p of album || []) {
      for (const w of (p && p.who) || []) {
        if (w.indexOf('kid:') !== 0) continue;
        const id = w.slice(4);
        if (kidBorn[id] === undefined || p.year < kidBorn[id]) kidBorn[id] = p.year;
      }
    }
    return { kidBorn };
  }

  return { draw, castOf };
})();
