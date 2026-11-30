'use strict';

// Dev Life — render/vignettes-trips.js: the places of a vacation away (spec/screens.md › The main scene, spec/life.md
// › Special days), in the shape of the places of render/vignettes.js (its header) and drawn with its kit
// (Vignettes.kit); loaded after render/vignettes-home.js, it hands its places to Vignettes.register. While a trip
// lasts the sim sets S.now.place 'out' and S.now.vignette to the trip's place for every hour (Routine.vignette by
// TRIP_VIGNETTE), so the scene shows it from the first hour to the last, the night too; the pose follows S.now.act:
//   'beach'  a week by the sea: the sea to the horizon, the sun or the moon over it, the sand with two sun loungers
//            under an umbrella, a sandcastle, a little beach café, a cottage at the left end. Rest (hobby): reading on
//            a lounger; sport: swimming in the sea; family: building the sandcastle with the kids (or a walk along
//            the shore for two); friends and meals: the café's table; any hour awake at night: a bonfire on the sand;
//            sleep: the beach empty under the moon (everyone asleep in the cottage).
//   'cabin'  a cabin nearby: a red wooden cabin with white corners at the edge of a pine forest, a lake with a jetty,
//            the forest across the water. Rest: fishing from the jetty (through the ice in winter); sport: swimming in
//            the lake (a walk along the shore in winter); family and friends, meals: the picnic table; awake at night:
//            the campfire; sleep: the lake under the moon. By the season (snow, the ice) and the weather.
// The partner comes along once living together (view.partner's stage), and the kids under 18 at their real ages
// (view.kids); at night the younger kids are asleep. Nobody stands in the air: every seated person has a seat drawn
// (a lounger, a stool, a bench, a log, a crate). The places read the view only, never S. Owner: session 8.
//
//   VignettesTrips.PLACES { id: place }   (the ids: beach, cabin)

const VignettesTrips = (() => {
  const { PI, clamp, h01, box, line, circle, heroOf, hero, glowAt, precip } = Vignettes.kit;
  const PLACES = {};
  const yearOf = (view) => (view && (view.year || (view.date && view.date.y))) || 2016;
  const hourOf = (view) => (view && typeof view.hourF === 'number' ? view.hourF : 12);
  const actOf = (view) => (view && view.now && view.now.act) || 'hobby';
  const nightOf = (view) => Palette.at(hourOf(view), (view && view.season) || 'summer').night;
  const outdoorTint = (pal) => Palette.mix('#ffffff', pal.light, 0.9);
  const TOGETHER = ['living', 'engaged', 'married'];

  // a child's age in years (fractional) on the view's date
  function ageOf(k, view) {
    const d = view && view.date, b = k && k.born;
    if (!d || !b || !b.y) return 4;
    return Math.max(0, d.y - b.y + ((d.m - (b.m || 1)) + (d.d - (b.d || 1)) / 31) / 12);
  }
  // who came along: the partner living together, the kids under 18 (the youngest last)
  function family(view) {
    const pt = view && view.partner && TOGETHER.indexOf(view.partner.stage) >= 0 ? view.partner : null;
    const kids = ((view && view.kids) || []).map((k, i) => ({ k, i, a: ageOf(k, view) })).filter((x) => x.a >= 0 && x.a < 18)
      .sort((a, b) => b.a - a.a);
    return { pt, kids };
  }
  const PARTNER = { who: 'partner', age: 30, look: null, pose: 'stand', t: 0, facing: -1, clothes: 'tee', colors: null, mood: 0.6, seed: 7, glasses: false };
  const KID = { who: 'kid', age: 6, look: null, pose: 'stand', t: 0, facing: 1, clothes: 'tee', colors: null, mood: 0.7, seed: 13, glasses: false };
  function partner(g, view, pt, x, y, pose, facing, t, season, clothes) {
    const d = PeopleArt.dress('partner', 0, yearOf(view), season, 0);
    PARTNER.age = (view.hero && view.hero.age) || 30; PARTNER.look = pt.look || PeopleArt.lookOf('partner', null, 0);
    PARTNER.clothes = clothes || d.clothes; PARTNER.colors = d.colors; PARTNER.pose = pose; PARTNER.facing = facing; PARTNER.t = t;
    PeopleArt.draw(g, x, y, 1, PARTNER);
  }
  // a kid (x: { k, i, a } of family()) at its age, at (px, y): a baby sits, a toddler plays on the ground, the older
  // ones take `pose` (a standing one)
  function kidAt(g, view, x, px, y, pose, facing, t, season, clothes) {
    const st = PeopleArt.stage(x.a), d = PeopleArt.dress('kid', x.i, yearOf(view), season, x.a);
    KID.age = x.a; KID.look = x.k.look || { body: 'b', skin: 2, hair: 'short', hairColor: 3 }; KID.clothes = clothes || d.clothes; KID.colors = d.colors;
    KID.mood = clamp(((x.k.bond === undefined ? 70 : x.k.bond) - 45) / 40, -1, 1); KID.seed = 13 + x.i; KID.t = t; KID.facing = facing;
    KID.pose = st === 'baby' ? 'sit' : st === 'toddler' ? 'play' : pose;
    PeopleArt.draw(g, px, y, 1, KID);
  }

  // a swimmer seen from the shore: the head above the water, an arm swinging over in a crawl, a shoulder in the
  // colour of the swimwear, the ripples and the splashes round it — nothing of the body under the surface is drawn
  function swim(g, H, x, surf, facing, t, k) {
    const look = H.look || {}, skin = (Palette.SKIN[look.skin || 0] || Palette.SKIN[0]).base;
    const r = 0.1 * k, hx = x + facing * 0.12 * k, hy = surf - r * 0.55 + 0.012 * Math.sin(t * 3);
    const ph = (t * 1.6) % (2 * PI);
    // the arm over the water half of the stroke: from behind the head, up and over, into the water in front
    if (ph < PI) {
      const ax = hx - facing * Math.cos(ph) * 0.32 * k, ay = surf - Math.sin(ph) * 0.28 * k;
      line(g, hx - facing * 0.08 * k, surf - 0.02, ax, ay, skin, 0.05 * k);
    }
    box(g, hx - facing * 0.2 * k - 0.1 * k, surf - 0.05 * k, 0.2 * k, 0.06 * k, (H.colors && H.colors.top) || '#e5704f', 0.03 * k);
    circle(g, hx, hy, r, skin);
    if (look.hair !== 'bald') {
      g.fillStyle = Palette.HAIR[look.hairColor || 0] || '#3a2a20';
      g.beginPath(); g.arc(hx, hy - r * 0.1, r * 1.04, PI * 1.05, PI * 1.95); g.fill();
    }
    circle(g, hx + facing * r * 0.45, hy - r * 0.1, 0.012 * k, '#2b2e35');
    // the ripples and the splash of the stroke
    g.strokeStyle = 'rgba(255, 255, 255, 0.75)'; g.lineWidth = 0.012;
    g.beginPath(); g.ellipse(hx, surf + 0.01, 0.28 * k, 0.03 * k, 0, 0, 2 * PI); g.stroke();
    for (let i = 0; i < 3; i++) { const q = (t * 1.4 + i / 3) % 1; circle(g, hx + facing * (0.3 + 0.08 * i) * k, surf - 0.02 - q * 0.1 * k, 0.02 * (1 - q), 'rgba(255, 255, 255, 0.85)'); }
    return { x: hx, y: hy - r * 1.2, ok: true };
  }
  // the sun by the hour (east on the right in the morning, west on the left at evening) or the moon and the stars
  function sunMoon(g, view, pal, t, hor, x0, x1) {
    const h = hourOf(view);
    if (pal.sun > 0.05) {
      const k = clamp((h - 5.5) / 15.5, 0, 1);
      const sx = x1 - k * (x1 - x0), sy = hor - 0.25 - 1.9 * Math.sin(PI * k);
      glowAt(g, sx, sy, 0.9, Palette.mix('#fff6d0', '#ffb070', pal.golden), 0.55 * pal.sun);
      circle(g, sx, sy, 0.22, Palette.mix('#fff4c4', '#ff9a5a', pal.golden));
    }
    if (pal.night > 0.4) {
      const a = (pal.night - 0.4) / 0.6;
      g.fillStyle = 'rgba(255, 255, 255, ' + (0.85 * a).toFixed(3) + ')';
      for (let i = 0; i < 46; i++) {
        const sx = x0 + h01(i, 61) * (x1 - x0), sy = -2.2 + h01(i, 62) * (hor + 1.8);
        const r = 0.008 + 0.012 * h01(i, 63) * (0.7 + 0.3 * Math.sin(t * 1.3 + i));
        g.beginPath(); g.arc(sx, sy, r, 0, 2 * PI); g.fill();
      }
      const mx = x0 + (x1 - x0) * 0.72, my = -0.55;
      glowAt(g, mx, my, 0.7, '#dfe8ff', 0.35 * a);
      circle(g, mx, my, 0.15, Palette.rgba('#f4f1e2', a));
      circle(g, mx - 0.04, my + 0.03, 0.03, Palette.rgba('#d9d4c2', a)); circle(g, mx + 0.05, my - 0.04, 0.02, Palette.rgba('#d9d4c2', a));
    }
  }
  function cloudsOver(g, x0, w, y, t, pal, weather) {
    if (weather === 'clear') return;
    const n = weather === 'cloudy' ? 5 : 7;
    g.fillStyle = Palette.rgba(Palette.mix(Palette.mix('#ffffff', pal.skyLow, 0.3), '#1a2038', pal.night * 0.75), 0.85);
    for (let i = 0; i < n; i++) {
      const cx = x0 + ((h01(i, 71) * w + t * 0.05 * (1 + i % 3)) % (w + 1.5)) - 0.75, cy = y + h01(i, 72) * 0.6, s = 0.25 + h01(i, 73) * 0.25;
      g.beginPath(); g.ellipse(cx, cy, s * 1.6, s * 0.45, 0, 0, 2 * PI); g.ellipse(cx + s * 0.5, cy - s * 0.3, s * 0.8, s * 0.5, 0, 0, 2 * PI); g.fill();
    }
  }
  // a fire of logs with its flames (the glow is the place's lights)
  function fire(g, x, y, t) {
    line(g, x - 0.22, y, x + 0.18, y - 0.08, '#6b4a32', 0.07); line(g, x + 0.22, y, x - 0.16, y - 0.08, '#5a3c28', 0.07);
    for (let i = 0; i < 3; i++) {
      const fh = 0.32 + 0.08 * Math.sin(t * 7 + i * 2), fx = x - 0.1 + i * 0.1;
      g.fillStyle = i === 1 ? '#ffd36a' : '#ff8a3a';
      g.beginPath(); g.moveTo(fx - 0.07, y - 0.06); g.quadraticCurveTo(fx - 0.04 + 0.03 * Math.sin(t * 9 + i), y - fh * 0.6, fx + 0.01 * Math.sin(t * 5 + i), y - fh);
      g.quadraticCurveTo(fx + 0.06, y - fh * 0.5, fx + 0.07, y - 0.06); g.closePath(); g.fill();
    }
  }
  // a low seat: two stumps and a plank (its top at the sit pose's seat), drawn before the sitters
  function bench(g, x, w, fl, col) {
    box(g, x + 0.06, fl - 0.42, 0.12, 0.42, '#6b4a32', 0.02); box(g, x + w - 0.18, fl - 0.42, 0.12, 0.42, '#6b4a32', 0.02);
    box(g, x, fl - 0.47, w, 0.07, col || '#8a6242', 0.02);
  }

  // ---------- by the sea ----------
  (() => {
    const FL = 3.0, HOR = 1.4, SHORE = 2.1, SURF = 1.97;
    const LOUNGE = [[2.7, 2.86], [4.2, 2.86]], UMB = 4.05, CASTLE = [6.25, 2.98], CAFE = [7.45, 2.95], FIRE = [6.0, 2.95];
    function lounger(g, x, y) {
      // the frame (legs, the long seat, the raised back on the left) and its striped mat
      line(g, x + 0.05, y - 0.3, x + 0.05, y, '#9a9488', 0.03); line(g, x + 1.15, y - 0.3, x + 1.15, y, '#9a9488', 0.03);
      box(g, x - 0.05, y - 0.34, 1.3, 0.05, '#f4f1ea', 0.02);
      g.save(); g.translate(x + 0.05, y - 0.32); g.rotate(-1.05); box(g, 0, -0.04, 0.62, 0.06, '#f4f1ea', 0.02); g.restore();
      for (let i = 0; i < 5; i++) box(g, x + 0.1 + i * 0.22, y - 0.355, 0.11, 0.03, i % 2 ? '#4f8a96' : '#e9e4da', 0.01);
    }
    PLACES.beach = {
      w: 10.0, h: 3.28, fl: FL, minW: 5.2, prefW: 8.6, focus: 5.3, top: '#9ac4e4', open: true,
      windows: [{ x: -0.5, y: -6, w: 11, h: 6 + HOR + 0.02, gy: -1.2 }],
      outside(g, view, pal, t) {
        sunMoon(g, view, pal, t, HOR, -0.5, 10.5);
        cloudsOver(g, -0.5, 11, -0.6, t, pal, view.weather || 'clear');
      },
      bg(g) {
        // the sea to the horizon, lighter towards the shore, and the far headland
        const sea = g.createLinearGradient(0, HOR, 0, SHORE);
        sea.addColorStop(0, '#2f7fa8'); sea.addColorStop(0.6, '#3f9cbf'); sea.addColorStop(1, '#7fcfd8');
        g.fillStyle = sea; g.fillRect(-0.5, HOR, 11, SHORE - HOR + 0.1);
        g.fillStyle = '#6f8f7a'; g.beginPath(); g.moveTo(-0.5, HOR + 0.01); g.quadraticCurveTo(0.6, HOR - 0.28, 1.9, HOR + 0.01); g.fill();
        // the sand: the wet strip at the water, the dry sand in front, a few shells and footprints
        g.fillStyle = '#d9c08f'; g.beginPath(); g.moveTo(-0.5, SHORE + 0.05);
        for (let s = 0; s <= 22; s++) g.lineTo(-0.5 + s * 0.5, SHORE + 0.02 * Math.sin(s * 0.9));
        g.lineTo(10.5, 3.6); g.lineTo(-0.5, 3.6); g.fill();
        g.fillStyle = '#efdcb0'; g.beginPath(); g.moveTo(-0.5, SHORE + 0.3);
        for (let s = 0; s <= 22; s++) g.lineTo(-0.5 + s * 0.5, SHORE + 0.26 + 0.04 * Math.sin(s * 0.6 + 1));
        g.lineTo(10.5, 3.6); g.lineTo(-0.5, 3.6); g.fill();
        for (let i = 0; i < 26; i++) { const x = h01(i, 41) * 10, y = SHORE + 0.4 + h01(i, 42) * 0.8; circle(g, x, y, 0.012 + 0.01 * h01(i, 43), i % 3 ? '#d8c49a' : '#f6efe2'); }
        // the cottage at the left end: white walls, a terracotta roof, the blue door, a deck
        box(g, 0.25, 1.62, 1.9, 0.9, '#f3ede2', 0.01);
        g.fillStyle = '#c8784a'; g.beginPath(); g.moveTo(0.1, 1.66); g.lineTo(1.2, 1.18); g.lineTo(2.3, 1.66); g.closePath(); g.fill();
        box(g, 0.5, 1.82, 0.5, 0.38, '#5a6a7a', 0.01); box(g, 0.53, 1.85, 0.44, 0.32, '#cfe3ea', 0.005); line(g, 0.75, 1.85, 0.75, 2.17, '#f3ede2', 0.02);
        box(g, 1.4, 1.86, 0.4, 0.66, '#3f7fb0', 0.015); circle(g, 1.72, 2.2, 0.02, '#e3c070');
        box(g, 0.15, 2.5, 2.15, 0.08, '#a8805a', 0.01);
        // dune grass by the cottage
        g.strokeStyle = '#8ea65a'; g.lineWidth = 0.02;
        for (let i = 0; i < 14; i++) { const x = 2.3 + h01(i, 51) * 0.6, y = 2.55; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 0.06 + h01(i, 52) * 0.12, y - 0.2 - h01(i, 53) * 0.15); g.stroke(); }
        // the beach café: a hut with a striped awning, its counter, a table and two stools in front
        box(g, 7.75, 1.95, 1.8, 0.62, '#e9dcc4', 0.01);
        box(g, 7.95, 2.1, 1.4, 0.28, '#5a4a3a', 0.01);
        for (let i = 0; i < 6; i++) box(g, 7.65 + i * 0.33, 1.82, 0.33, 0.16, i % 2 ? '#f4f1ea' : '#d9604f', 0.005);
        box(g, 7.9, 2.32, 1.5, 0.06, '#8a6242', 0.01);
        for (let i = 0; i < 4; i++) box(g, 8.05 + i * 0.32, 2.19, 0.06, 0.13, ['#e3b04a', '#4f8a96', '#c25b4b', '#7fae5f'][i], 0.01);
        line(g, CAFE[0] + 0.55, CAFE[1] - 0.72, CAFE[0] + 0.55, CAFE[1], '#5a4a3a', 0.04);
        box(g, CAFE[0] + 0.2, CAFE[1] - 0.76, 0.7, 0.05, '#f4f1ea', 0.02);
        for (const sx of [CAFE[0] - 0.12, CAFE[0] + 1.22]) { line(g, sx - 0.1, CAFE[1] - 0.45, sx - 0.12, CAFE[1], '#5a4a3a', 0.025); line(g, sx + 0.1, CAFE[1] - 0.45, sx + 0.12, CAFE[1], '#5a4a3a', 0.025); box(g, sx - 0.17, CAFE[1] - 0.49, 0.34, 0.06, '#4f8a96', 0.02); }
        // the loungers under the umbrella, a towel and a bag between them
        for (const [x, y] of LOUNGE) lounger(g, x, y);
        line(g, UMB, LOUNGE[0][1] + 0.02, UMB + 0.08, 1.55, '#e9e4da', 0.035);
        g.fillStyle = '#d9604f'; g.beginPath(); g.moveTo(UMB + 0.08 - 1.0, 1.72); g.quadraticCurveTo(UMB + 0.08, 1.2, UMB + 1.08, 1.72); g.closePath(); g.fill();
        g.fillStyle = '#f4f1ea'; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(UMB + 0.08, 1.4); g.lineTo(UMB - 0.62 + i * 0.7, 1.72); g.lineTo(UMB - 0.35 + i * 0.7, 1.72); g.closePath(); g.fill(); }
        // the sandcastle, a bucket and a spade
        const [cx, cy] = CASTLE;
        box(g, cx - 0.3, cy - 0.16, 0.6, 0.16, '#d9b77a', 0.02);
        for (const [tx, th] of [[-0.28, 0.3], [-0.05, 0.42], [0.18, 0.3]]) { box(g, cx + tx, cy - th, 0.12, th, '#d2ae70', 0.01); g.fillStyle = '#c4a062'; g.fillRect(cx + tx, cy - th, 0.03, 0.03); g.fillRect(cx + tx + 0.06, cy - th, 0.03, 0.03); }
        line(g, cx - 0.02, cy - 0.42, cx - 0.02, cy - 0.6, '#6b5040', 0.01); g.fillStyle = '#d9604f'; g.beginPath(); g.moveTo(cx - 0.02, cy - 0.6); g.lineTo(cx + 0.1, cy - 0.56); g.lineTo(cx - 0.02, cy - 0.52); g.fill();
        g.fillStyle = '#e3b04a'; g.beginPath(); g.moveTo(cx + 0.42, cy - 0.2); g.lineTo(cx + 0.62, cy - 0.2); g.lineTo(cx + 0.58, cy); g.lineTo(cx + 0.46, cy); g.closePath(); g.fill();
        line(g, cx - 0.55, cy, cx - 0.4, cy - 0.3, '#4f8a96', 0.025);
        // the ring of stones of the bonfire (its fire and its bench are there at night)
        for (let i = 0; i < 7; i++) circle(g, FIRE[0] - 0.3 + i * 0.1, FIRE[1] + 0.01, 0.05, i % 2 ? '#8e949c' : '#a8aeb6');
      },
      live(g, view, t) {
        const pal = Palette.at(hourOf(view), 'summer'), night = pal.night > 0.55;
        const act = actOf(view), F = family(view), season = 'summer';
        // the waves rolling in, the glitter of the sun on the water
        g.strokeStyle = 'rgba(255, 255, 255, 0.7)'; g.lineWidth = 0.018;
        for (let k = 0; k < 3; k++) {
          const p = (t * 0.25 + k / 3) % 1, y = 1.9 + p * (SHORE - 1.92);
          g.globalAlpha = Math.sin(PI * p);
          g.beginPath(); for (let s = 0; s <= 44; s++) { const x = -0.5 + s * 0.25; g.lineTo(x, y + 0.012 * Math.sin(x * 2.3 + t * 1.5 + k)); } g.stroke();
        }
        g.globalAlpha = 1;
        g.fillStyle = 'rgba(255, 255, 255, 0.6)';
        for (let i = 0; i < 18; i++) { const x = h01(i, 31) * 10, y = HOR + 0.1 + h01(i, 32) * 0.5; if (Math.sin(t * 2 + i * 1.7) > 0.6) g.fillRect(x, y, 0.12, 0.01); }
        if (act === 'sleep') return null;                                   // everyone asleep in the cottage
        if (night) fire(g, FIRE[0], FIRE[1], t);
        const H = heroOf(view, 0.45, 'tee'); H.clothes = 'tee';
        const kids = night ? F.kids.filter((x) => x.a >= 12) : F.kids;     // the little ones asleep at night
        let head;
        if (night) {
          // the bonfire: the hero (and the partner, the older kids) on the driftwood bench by it
          bench(g, FIRE[0] - 1.2, 0.75, FIRE[1], '#9a7a5a');
          if (F.pt) partner(g, view, F.pt, FIRE[0] - 0.55, FIRE[1], 'sit', 1, t, season, 'tee');
          head = hero(g, H, FIRE[0] - 0.95, FIRE[1], 'sit', 1, t);
          kids.forEach((x, n) => kidAt(g, view, x, FIRE[0] + 0.55 + n * 0.35, FIRE[1] + 0.06, 'stand', -1, t, season, 'tee'));
          return head;
        }
        if (act === 'sport') {
          // swimming along the shore; the partner reads, the kids play by the castle
          if (F.pt) partner(g, view, F.pt, LOUNGE[1][0] + 0.45, LOUNGE[1][1] - 0.33, 'read', 1, t, season, 'tee');
          kids.forEach((x, n) => kidAt(g, view, x, CASTLE[0] - 0.55 + n * 1.1, CASTLE[1] + 0.06, n % 2 ? 'cheer' : 'stand', n % 2 ? -1 : 1, t, season, 'tee'));
          const L = 2.6, ph = (t * 0.3) % (2 * L), fwd = ph < L, x = 4.9 + (fwd ? ph : 2 * L - ph);
          H.clothes = 'sport';
          const sh = swim(g, H, x, SURF, fwd ? 1 : -1, t, 1);
          return { x: sh.x, y: sh.y, ok: true };
        }
        if (act === 'family' && kids.length) {
          // building the sandcastle: the hero bent over it, the kids around, the partner on a lounger
          if (F.pt) partner(g, view, F.pt, LOUNGE[1][0] + 0.45, LOUNGE[1][1] - 0.33, 'read', 1, t, season, 'tee');
          kids.forEach((x, n) => kidAt(g, view, x, CASTLE[0] - 0.5 - n * 0.42, CASTLE[1] + 0.06, n % 2 ? 'stand' : 'cheer', 1, t, season, 'tee'));
          head = hero(g, H, CASTLE[0] + 0.6, CASTLE[1] + 0.02, 'cook', -1, t);
          return head;
        }
        if (act === 'family') {
          // a walk along the wet sand, there and back
          const x = 5.2 + 1.6 * Math.sin(t * 0.22), f = Math.cos(t * 0.22) > 0 ? 1 : -1;
          if (F.pt) partner(g, view, F.pt, x + 0.45 * f, SHORE + 0.2, 'walk', f, t + 0.3, season, 'tee');
          return hero(g, H, x, SHORE + 0.24, 'walk', f, t);
        }
        if (act === 'friends' || act === 'chores') {
          // the café's table: a drink (a coffee by day, a glass of an evening)
          kids.forEach((x, n) => kidAt(g, view, x, CASTLE[0] - 0.55 - n * 0.5, CASTLE[1] + 0.06, n % 2 ? 'cheer' : 'stand', 1, t, season, 'tee'));
          if (F.pt) partner(g, view, F.pt, CAFE[0] + 1.22, CAFE[1], 'sit', -1, t, season, 'tee');
          head = hero(g, H, CAFE[0] - 0.12, CAFE[1], 'sit', 1, t, 'mug');
          return head;
        }
        // rest: reading on a lounger under the umbrella, the partner on the other, the kids by the castle
        if (F.pt) partner(g, view, F.pt, LOUNGE[1][0] + 0.45, LOUNGE[1][1] - 0.33, 'read', 1, t, season, 'tee');
        kids.forEach((x, n) => kidAt(g, view, x, CASTLE[0] - 0.55 + n * 1.1, CASTLE[1] + 0.06, n % 2 ? 'cheer' : 'stand', n % 2 ? -1 : 1, t, season, 'tee'));
        return hero(g, H, LOUNGE[0][0] + 0.45, LOUNGE[0][1] - 0.33, 'read', 1, t);
      },
      lights(g, pal, t, view) {
        // the sun's road on the water at sunset, the bonfire and the café's string of bulbs at night
        if (pal.golden > 0.1 && pal.sun > 0.1) glowAt(g, 5, HOR + 0.15, 2.4, '#ffb070', 0.22 * pal.golden);
        if (pal.night > 0.55) {
          if (actOf(view) !== 'sleep') glowAt(g, FIRE[0], FIRE[1] - 0.25, 1.4, '#ffb060', 0.55 + 0.05 * Math.sin(t * 6));
          for (let i = 0; i < 6; i++) glowAt(g, 7.7 + i * 0.36, 1.8, 0.22, '#ffd28a', 0.5 * pal.night);
          if (actOf(view) !== 'sleep') glowAt(g, 0.75, 2.0, 0.5, '#ffd28a', 0.35 * pal.night);
        }
      },
      tint: outdoorTint
    };
  })();

  // ---------- a cabin by a lake ----------
  (() => {
    const FL = 3.0, HOR = 1.55, SHORE = 2.32, JET = 2.22, JX = [6.1, 9.8];
    const TABLE = [3.55, 2.95], FIRE = [4.1, 2.92], CRATE = 8.6;
    const winterOf = (view) => (view && view.season) === 'winter';
    const snowyOf = (view) => winterOf(view) && (!!view.snow || view.weather === 'snow' || (view.date && [12, 1, 2].indexOf(view.date.m) >= 0));
    function pine(g, x, yb, s, col, snow) {
      box(g, x - 0.04 * s, yb - 0.35 * s, 0.08 * s, 0.35 * s, '#5a4030', 0.01);
      for (let i = 0; i < 4; i++) {
        const w = (0.55 - i * 0.11) * s, y = yb - 0.25 * s - i * 0.32 * s;
        g.fillStyle = i % 2 ? col : Palette.shade(col, -0.1);
        g.beginPath(); g.moveTo(x - w, y); g.lineTo(x, y - 0.5 * s); g.lineTo(x + w, y); g.closePath(); g.fill();
        if (snow) { g.fillStyle = '#f2f5f8'; g.beginPath(); g.moveTo(x - w * 0.55, y - 0.22 * s); g.lineTo(x, y - 0.5 * s); g.lineTo(x + w * 0.55, y - 0.22 * s); g.closePath(); g.fill(); }
      }
    }
    PLACES.cabin = {
      w: 10.0, h: 3.28, fl: FL, minW: 5.2, prefW: 8.6, focus: 5.6, top: '#9ab8d8', open: true,
      windows: [{ x: -0.5, y: -6, w: 11, h: 6 + HOR, gy: -1.2 }],
      outside(g, view, pal, t) {
        sunMoon(g, view, pal, t, HOR - 0.3, -0.5, 10.5);
        cloudsOver(g, -0.5, 11, -0.6, t, pal, view.weather || 'clear');
      },
      variant: (view) => (snowyOf(view) ? 's' : '') + (winterOf(view) ? 'w' : ''),
      bg(g, view) {
        const season = view.season || 'summer', snow = snowyOf(view), ice = winterOf(view);
        // the forest across the lake, a darker line of pines
        g.fillStyle = Palette.shade('#4f6f52', snow ? 0.25 : 0);
        g.beginPath(); g.moveTo(-0.5, HOR + 0.02); for (let s = 0; s <= 44; s++) g.lineTo(-0.5 + s * 0.25, HOR - 0.12 - 0.12 * h01(s, 21)); g.lineTo(10.5, HOR + 0.02); g.fill();
        for (let i = 0; i < 26; i++) pine(g, -0.4 + i * 0.42 + h01(i, 22) * 0.2, HOR + 0.02, 0.42 + h01(i, 23) * 0.2, '#3f5f48', snow);
        // the lake: water, or ice with snow on it
        const lake = g.createLinearGradient(0, HOR, 0, SHORE);
        if (ice) { lake.addColorStop(0, '#c9d8e4'); lake.addColorStop(1, '#e6eef4'); } else { lake.addColorStop(0, '#3e6f8a'); lake.addColorStop(1, '#6fa0b4'); }
        g.fillStyle = lake; g.fillRect(-0.5, HOR, 11, SHORE - HOR + 0.1);
        // the near shore: moss and grass by the season, or snow
        const ground = snow ? '#eef2f6' : { spring: '#8fb06a', summer: '#7a9f58', autumn: '#a3954f', winter: '#8e9a7c' }[season] || '#7a9f58';
        g.fillStyle = ground; g.beginPath(); g.moveTo(-0.5, SHORE + 0.06);
        for (let s = 0; s <= 22; s++) g.lineTo(-0.5 + s * 0.5, SHORE + 0.03 * Math.sin(s * 0.8));
        g.lineTo(10.5, 3.6); g.lineTo(-0.5, 3.6); g.fill();
        g.fillStyle = Palette.shade(ground, -0.06); g.fillRect(-0.5, 2.9, 11, 0.7);
        // pines behind the cabin on the left
        for (const [x, s] of [[0.1, 1.15], [2.7, 1.35], [3.2, 0.95]]) pine(g, x, 2.5, s, '#4a6b4c', snow);
        // the cabin: falu red boards, white corners and window frames, a dark roof (snow on it in winter), a step
        box(g, 0.35, 1.55, 2.0, 1.0, '#a8392f', 0.01);
        g.strokeStyle = 'rgba(0, 0, 0, 0.12)'; g.lineWidth = 0.008;
        for (let x = 0.45; x < 2.35; x += 0.1) { g.beginPath(); g.moveTo(x, 1.56); g.lineTo(x, 2.55); g.stroke(); }
        box(g, 0.33, 1.55, 0.06, 1.0, '#f4f1ea', 0.005); box(g, 2.31, 1.55, 0.06, 1.0, '#f4f1ea', 0.005);
        g.fillStyle = snow ? '#f2f5f8' : '#3a3f4a'; g.beginPath(); g.moveTo(0.18, 1.6); g.lineTo(1.35, 1.0); g.lineTo(2.52, 1.6); g.closePath(); g.fill();
        box(g, 0.6, 1.78, 0.46, 0.4, '#f4f1ea', 0.01); box(g, 0.64, 1.82, 0.38, 0.32, '#2c3a4a', 0.005); line(g, 0.83, 1.82, 0.83, 2.14, '#f4f1ea', 0.02);
        box(g, 1.55, 1.88, 0.42, 0.67, '#f4f1ea', 0.01); box(g, 1.59, 1.92, 0.34, 0.63, '#6b4a32', 0.01);
        box(g, 1.45, 2.53, 0.62, 0.06, '#8a6242', 0.01);
        box(g, 2.02, 0.98, 0.14, 0.42, '#7a6a5a', 0.01);
        // the jetty: planks on posts over the water, a rowing boat tied to it
        for (let x = JX[0] + 0.2; x < JX[1]; x += 0.9) box(g, x, JET, 0.07, SHORE + 0.15 - JET, '#5a4030', 0.01);
        box(g, JX[0], JET - 0.05, JX[1] - JX[0], 0.07, '#9a7a5a', 0.01);
        g.strokeStyle = 'rgba(0, 0, 0, 0.15)'; for (let x = JX[0] + 0.15; x < JX[1]; x += 0.15) { g.beginPath(); g.moveTo(x, JET - 0.05); g.lineTo(x, JET + 0.02); g.stroke(); }
        if (!ice) {
          g.fillStyle = '#e9e4da'; g.beginPath(); g.moveTo(6.6, JET - 0.02 - 0.18); g.lineTo(7.9, JET - 0.02 - 0.18); g.lineTo(7.7, JET - 0.02 + 0.02); g.lineTo(6.75, JET - 0.02 + 0.02); g.closePath(); g.fill();
          box(g, 6.6, JET - 0.22, 1.3, 0.04, '#4f8a96', 0.01);
        }
        // the picnic table with its two benches, the fire ring with its log seat
        bench(g, TABLE[0] - 0.65, 0.4, TABLE[1], '#8a6242'); bench(g, TABLE[0] + 0.95, 0.4, TABLE[1], '#8a6242');
        line(g, TABLE[0] + 0.15, TABLE[1] - 0.72, TABLE[0] + 0.05, TABLE[1], '#6b4a32', 0.04); line(g, TABLE[0] + 0.65, TABLE[1] - 0.72, TABLE[0] + 0.75, TABLE[1], '#6b4a32', 0.04);
        box(g, TABLE[0] - 0.2, TABLE[1] - 0.76, 1.2, 0.06, '#9a7a5a', 0.01);
        for (let i = 0; i < 7; i++) circle(g, FIRE[0] + 0.9 + i * 0.1, FIRE[1] + 0.01, 0.05, i % 2 ? '#8e949c' : '#a8aeb6');
      },
      live(g, view, t) {
        const season = view.season || 'summer', ice = winterOf(view), pal = Palette.at(hourOf(view), season), night = pal.night > 0.55;
        const act = actOf(view), F = family(view);
        const clothes = ice ? 'coat' : season === 'summer' ? 'tee' : 'hoodie';
        // ripples on the water
        if (!ice) {
          g.strokeStyle = 'rgba(255, 255, 255, 0.35)'; g.lineWidth = 0.01;
          for (let i = 0; i < 10; i++) { const x = (h01(i, 11) * 11 + t * 0.06) % 11 - 0.5, y = HOR + 0.15 + h01(i, 12) * 0.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 0.3, y); g.stroke(); }
        }
        const fx = FIRE[0] + 1.2;
        const w = view.weather;
        const rain = () => { if (w === 'rain' || w === 'snow') precip(g, -0.5, -1.5, 11, FL + 1.8, w, t, 7); };
        if (act === 'sleep') { rain(); return null; }
        if (night) fire(g, fx, FIRE[1], t);
        const H = heroOf(view, 0.4, clothes); H.clothes = clothes;
        const kids = night ? F.kids.filter((x) => x.a >= 12) : F.kids;
        let head;
        if (night) {
          // the campfire: the log bench by the fire ring
          bench(g, fx - 1.05, 0.7, FIRE[1], '#7a5a3a');
          if (F.pt) partner(g, view, F.pt, fx - 0.5, FIRE[1], 'sit', 1, t, season, clothes);
          head = hero(g, H, fx - 0.9, FIRE[1], 'sit', 1, t);
          kids.forEach((x, n) => kidAt(g, view, x, fx + 0.55 + n * 0.35, FIRE[1] + 0.06, 'stand', -1, t, season, clothes));
        } else if (act === 'hobby' || act === 'study' || act === 'side') {
          // fishing from the end of the jetty, sitting on a crate (through a hole in the ice in winter)
          box(g, CRATE - 0.2, JET - 0.47, 0.4, 0.42, '#8a6242', 0.02);
          head = hero(g, H, CRATE, JET - 0.04, 'sit', 1, t);
          const tipX = CRATE + 1.0, tipY = JET - 1.05 + 0.02 * Math.sin(t * 1.3);
          line(g, CRATE + 0.28, JET - 0.62, tipX, tipY, '#3a3f4a', 0.015);
          g.strokeStyle = 'rgba(240, 240, 240, 0.8)'; g.lineWidth = 0.005; g.beginPath(); g.moveTo(tipX, tipY); g.lineTo(tipX + 0.05, JET + 0.12); g.stroke();
          circle(g, tipX + 0.05, JET + 0.12 + 0.01 * Math.sin(t * 2), 0.025, '#d9604f');
          if (F.pt) partner(g, view, F.pt, TABLE[0] - 0.45, TABLE[1], 'sit', 1, t, season, clothes);
          kids.forEach((x, n) => kidAt(g, view, x, 5.0 + n * 0.5, 2.98, n % 2 ? 'cheer' : 'stand', n % 2 ? -1 : 1, t, season, clothes));
        } else if (act === 'sport' && !ice) {
          // swimming off the jetty; the others on the shore
          if (F.pt) partner(g, view, F.pt, TABLE[0] - 0.45, TABLE[1], 'sit', 1, t, season, clothes);
          kids.forEach((x, n) => kidAt(g, view, x, 5.2 + n * 0.5, 2.98, n % 2 ? 'cheer' : 'stand', -1, t, season, clothes));
          const L = 2.4, ph = (t * 0.28) % (2 * L), fwd = ph < L, x = 3.2 + (fwd ? ph : 2 * L - ph), surf = 2.0;
          H.clothes = 'sport';
          const sh = swim(g, H, x, surf, fwd ? 1 : -1, t, 1);
          head = { x: sh.x, y: sh.y, ok: true };
        } else if (act === 'sport' || (act === 'family' && !kids.length)) {
          // a walk along the shore, there and back (on the snow in winter)
          const x = 5.0 + 1.4 * Math.sin(t * 0.22), f = Math.cos(t * 0.22) > 0 ? 1 : -1;
          if (F.pt && act === 'family') partner(g, view, F.pt, x + 0.45 * f, 2.62, 'walk', f, t + 0.3, season, clothes);
          head = hero(g, H, x, 2.66, 'walk', f, t);
        } else if (act === 'family') {
          // with the kids by the water: skipping stones, playing on the shore
          if (F.pt) partner(g, view, F.pt, TABLE[0] - 0.45, TABLE[1], 'sit', 1, t, season, clothes);
          head = hero(g, H, 5.0, 2.95, Math.sin(t * 0.8) > 0.5 ? 'cheer' : 'stand', 1, t);
          kids.forEach((x, n) => kidAt(g, view, x, 5.55 + n * 0.45, 3.0, n % 2 ? 'stand' : 'cheer', -1, t, season, clothes));
        } else {
          // friends, a meal: the picnic table
          if (F.pt) partner(g, view, F.pt, TABLE[0] + 1.15, TABLE[1], 'sit', -1, t, season, clothes);
          head = hero(g, H, TABLE[0] - 0.45, TABLE[1], 'sit', 1, t, 'mug');
          kids.forEach((x, n) => kidAt(g, view, x, 5.3 + n * 0.5, 2.98, n % 2 ? 'cheer' : 'stand', -1, t, season, clothes));
        }
        rain();
        return head;
      },
      lights(g, pal, t, view) {
        if (pal.night > 0.55 && actOf(view) !== 'sleep') {
          glowAt(g, FIRE[0] + 1.2, FIRE[1] - 0.25, 1.4, '#ffb060', 0.55 + 0.05 * Math.sin(t * 6));
          glowAt(g, 0.83, 1.98, 0.5, '#ffd28a', 0.4 * pal.night);
        }
        if (pal.golden > 0.1 && pal.sun > 0.1) glowAt(g, 5, HOR + 0.2, 2.2, '#ffb070', 0.18 * pal.golden);
      },
      tint: outdoorTint
    };
  })();

  Vignettes.register(PLACES);
  return { PLACES };
})();
