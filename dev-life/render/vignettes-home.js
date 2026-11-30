'use strict';

// Dev Life — render/vignettes-home.js: the card pictures of the family at home, in the shape of the places of
// render/vignettes.js (its header) and drawn with its kit (Vignettes.kit), the furniture of art/furniture.js and the
// people of art/people.js; loaded after render/vignettes-work.js, it hands its places to Vignettes.register.
//   'family'  the living room of an evening: the hero and the partner on the sofa, talking, and the kids there are
//             on the rug in front at their real ages (a baby on the play mat, a toddler at play, a schoolkid
//             cheering, a teen with the phone) — no child is drawn when there is none ("Are we ready?" and its
//             twins for a second and a third child, data/events.js).
// The places read the partner ({ look, name, stage } | null) and the kids ([{ born, look, bond, name }]) of the view
// (render/scene.js › view), never S. Owner: the integrator. Contract: spec/contracts.md › Drawing.
//
//   VignettesHome.PLACES { id: place }   (the ids: family)

const VignettesHome = (() => {
  const { clamp, box, line, circle, room, frame, glowAt, hero, heroOf } = Vignettes.kit;
  const PLACES = {};
  const yearOf = (view) => (view && (view.year || (view.date && view.date.y))) || 2016;
  // a child's age in years (fractional) on the view's date
  function ageOf(k, view) {
    const d = view && view.date, b = k && k.born;
    if (!d || !b || !b.y) return 4;
    return Math.max(0, d.y - b.y + ((d.m - (b.m || 1)) + (d.d - (b.d || 1)) / 31) / 12);
  }

  (() => {
    // a card's frame is wide and low and shows the place's whole width: the room is wide (8.4 m), so the bottom 2 m
    // or so fit in it — the people on the sofa with their heads
    const FL = 2.72, SOFA = [2.85, 2.3], LAMP = 5.4, WIN = { x: 6.1, y: 0.55, w: 1.15, h: 1.2 };
    // where the kids play on the rug: one on the right; two on the left and the right; three: two on the right
    const SPOTS = [[5.85], [2.45, 5.85], [2.45, 5.75, 6.4]];
    const PARTNER = { who: 'partner', age: 30, look: null, pose: 'sit', t: 0, facing: -1, clothes: 'hoodie', colors: null, mood: 0.5, seed: 7, glasses: false };
    const KID = { who: 'kid', age: 4, look: null, pose: 'stand', t: 0, facing: 1, clothes: 'hoodie', colors: null, mood: 0.6, seed: 13, glasses: false };

    PLACES.family = {
      w: 8.4, h: 3.0, fl: FL, minW: 4.6, prefW: 8.4, focus: 4.2, top: '#e7ddcd',
      windows: [WIN],
      bg(g) {
        room(g, this, '#eadfcd', '#cdb998', '#b58a5e', 0.85);
        frame(g, WIN);
        // the curtains either side of the window
        g.fillStyle = Palette.FABRIC.curtain;
        g.fillRect(WIN.x - 0.24, WIN.y - 0.12, 0.18, WIN.h + 0.45); g.fillRect(WIN.x + WIN.w + 0.06, WIN.y - 0.12, 0.18, WIN.h + 0.45);
        line(g, WIN.x - 0.32, WIN.y - 0.13, WIN.x + WIN.w + 0.32, WIN.y - 0.13, '#6b5040', 0.025);
        // two framed pictures over the sofa
        const px = SOFA[0] + 0.55;
        box(g, px, 0.72, 0.52, 0.4, '#6b5040', 0.01); box(g, px + 0.04, 0.76, 0.44, 0.32, '#d9e4e8', 0.004);
        g.fillStyle = '#7fa66a'; g.beginPath(); g.moveTo(px + 0.04, 1.08); g.lineTo(px + 0.2, 0.9); g.lineTo(px + 0.32, 1.0); g.lineTo(px + 0.48, 0.86); g.lineTo(px + 0.48, 1.08); g.fill();
        circle(g, px + 0.38, 0.84, 0.03, '#e3b04a');
        box(g, px + 0.75, 0.8, 0.34, 0.28, '#6b5040', 0.01); box(g, px + 0.78, 0.83, 0.28, 0.22, '#f1e6d4', 0.004);
        circle(g, px + 0.92, 0.92, 0.05, '#c8784a');
        // the furniture: an armchair and a bookcase, the sofa, a floor lamp, a plant by the window, the rug
        FurnitureArt.draw(g, 'armchair', 0.15, FL, 1, {});
        FurnitureArt.draw(g, 'bookshelf', 1.3, FL, 1, { w: 0.9, h: 1.8, seed: 5 });
        FurnitureArt.draw(g, 'sofa', SOFA[0], FL, 1, { w: SOFA[1], color: '#7d93a8' });
        FurnitureArt.draw(g, 'floor-lamp', LAMP - 0.2, FL, 1, {});
        FurnitureArt.draw(g, 'plant-floor', WIN.x + WIN.w + 0.45, FL, 1, { w: 0.45, seed: 3 });
        FurnitureArt.draw(g, 'rug', 2.4, FL, 1, { w: 4.5 });
      },
      live(g, view, t) {
        const yr = yearOf(view), season = view.season || 'autumn';
        const kids = ((view && view.kids) || []).map((k, i) => ({ k, i, a: ageOf(k, view) })).filter((x) => x.a >= 0);
        // the hero and the partner on the sofa, turned to each other
        const head = hero(g, heroOf(view, 0.3), SOFA[0] + 0.6, FL, 'sit', 1, t);
        const pt = view.partner;
        if (pt) {
          const d = PeopleArt.dress('partner', 0, yr, season);
          PARTNER.age = (view.hero && view.hero.age) || 30; PARTNER.look = pt.look || PeopleArt.lookOf('partner', null, 0);
          PARTNER.clothes = d.clothes; PARTNER.colors = d.colors; PARTNER.t = t;
          PeopleArt.draw(g, SOFA[0] + SOFA[1] - 0.6, FL, 1, PARTNER);
        }
        // the kids on the rug, at their real ages (the oldest first, so the youngest is drawn last, in front)
        const spots = SPOTS[clamp(kids.length, 1, 3) - 1];
        if (kids.length && kids.some((x) => x.a < 1)) FurnitureArt.draw(g, 'play-mat', spots[spots.length - 1] - 0.55, FL + 0.02, 1, { w: 1.1, seed: 2 });
        kids.forEach((x, n) => {
          const st = PeopleArt.stage(x.a), d = PeopleArt.dress('kid', x.i, yr, season, x.a), sx = spots[Math.min(n, spots.length - 1)];
          KID.age = x.a; KID.look = x.k.look || { body: 'b', skin: 2, hair: 'short', hairColor: 3 }; KID.clothes = d.clothes; KID.colors = d.colors;
          KID.mood = clamp(((x.k.bond === undefined ? 70 : x.k.bond) - 45) / 40, -1, 1); KID.seed = 13 + x.i; KID.t = t;
          KID.pose = st === 'baby' ? 'sit' : st === 'toddler' ? 'play' : st === 'school' ? 'cheer' : st === 'teen' ? 'phone' : 'stand';
          KID.facing = sx < SOFA[0] + SOFA[1] / 2 ? 1 : -1;
          PeopleArt.draw(g, sx, st === 'baby' || st === 'toddler' ? FL + 0.12 : FL + 0.08, 1, KID);
        });
        return head;
      },
      lights(g, pal) {
        // the floor lamp's warm light of an evening
        glowAt(g, LAMP, FL - 1.5, 1.3, '#ffd28a', 0.2 + 0.4 * pal.night);
      },
      tint: (pal) => Palette.mix(Palette.mix('#ffffff', pal.light, 0.5), '#f2d9b8', pal.night * 0.4)
    };
  })();

  Vignettes.register(PLACES);
  return { PLACES };
})();
