'use strict';

// ============================================================
// Aeropilot — the missions as a route on a map of the Wind Islands
// (the coasts are taken from the terrain) and the briefing card of
// the chosen one: who speaks, what happens, the two star goals,
// Start. Flown before, it shows the pilot's log instead of the
// story: the stars of the three levels (a tap chooses the level),
// the best points and time, the goals met and not met. MAP_STOPS: where the stops stand on the map, in the
// world's metres; the map is stretched sideways to fill the screen.
// ============================================================

const MAP_STOPS = [[-3250, 750], [-150, 500], [-2450, -450], [480, -2900], [750, 2650], [-1450, 1900],
  [-1000, 3300], [2350, 2900], [2750, 350], [1350, -850], [2550, -2650], [3850, -1050]];
const MAP_BOX = { x0: -3950, x1: 4560, z0: -4350, z1: 4100 };
const MAP_ISLE_K = 0.72;          // the islands are drawn smaller than the stretched map would make them

Screens.missions = (() => {
  let coasts = null;

  // each island's outline: from outside to the middle until the ground rises out of the sea, all round
  function outlines() {
    if (coasts) return coasts;
    coasts = ISLANDS.map((s) => {
      const pts = [];
      for (let i = 0; i < 40; i++) {
        const a = i / 40 * TAU;
        let r = s.r * 1.25;
        while (r > 40 && Terrain.height(s.x + Math.cos(a) * r, s.z + Math.sin(a) * r) < 1) r -= 30;
        pts.push([Math.cos(a) * r, Math.sin(a) * r]);
      }
      return pts;
    });
    return coasts;
  }
  // a closed smooth line through the points
  function blob(pts) {
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], f = (p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1);
    let d = 'M' + f(mid(pts[pts.length - 1], pts[0]));
    pts.forEach((p, i) => { d += 'Q' + f(p) + ' ' + f(mid(p, pts[(i + 1) % pts.length])); });
    return d + 'z';
  }
  const LAND = { farm: '#a9d36e', town: '#bcd982', palm: '#c9dd7a', rock: '#c2ab8f', snow: '#eef5f8' };
  // little drawings on the islands, around 0 0
  const SIGN = {
    farm: '<path d="M-5 9h10L3-6h-6z" fill="#fff6e3" stroke="#8a5a3a"/><path d="M0-6l9-7M0-6l7 8M0-6l-9 5M0-6l-6-9" stroke="#8a5a3a" stroke-width="2.600"/>',
    town: '<path d="M-3 9h6L2-10h-4z" fill="#fff" stroke="#8a5a3a"/><path d="M-2.600 2h5.200M-2.300-4h4.600" stroke="#e5483a" stroke-width="2.600"/><path d="M-3-10h6v-4h-6z" fill="#ffc629" stroke="#8a5a3a"/><path d="M7 9V1l5-4 5 4v8zM19 9V3l4-3 4 3v6z" fill="#f4b183" stroke="#8a5a3a"/>',
    palm: '<path d="M0 10c1-7 0-11 3-17" stroke="#8a5a3a" stroke-width="2.600" fill="none"/><path d="M3-7c-7-5-11-1-12 3 4-2 8-3 12-3zM3-7c6-6 11-3 13 1-5-1-9-2-13-1zM3-7c-2-6-7-7-10-5 4 0 7 2 10 5zM3-7c1 5 5 7 8 8-1-4-4-7-8-8z" fill="#3f9a5a"/>',
    rock: '<path d="M-17 11-6-9h12l11 20z" fill="#8d7560" stroke="#6b5646"/><path d="M-6-9h12l3 5-4 3-3-2-3 5-4-6-4 1z" fill="#ef6a35"/><path d="M-1-12c-5-4 1-7-2-11 6 2 4 6 8 5-1 4-3 3-3 6z" fill="#fff" opacity=".85"/>',
    snow: '<path d="M-18 11-5-11 3 2l5-8 11 17z" fill="#9fb4c6" stroke="#6f879b"/><path d="M-5-11-9.500-3l3 2 3-2 3 3 2.500-2z" fill="#fff"/>'
  };

  function map(w, H) {
    const kx = w / (MAP_BOX.x1 - MAP_BOX.x0), kz = H / (MAP_BOX.z1 - MAP_BOX.z0), k = Math.min(kx, kz * 1.5) * MAP_ISLE_K;
    const at = (x, z) => [(x - MAP_BOX.x0) * kx, (z - MAP_BOX.z0) * kz];
    let s = `<rect width="${w}" height="${H}" fill="#8fd0ea"/>`;
    // the sea's little waves
    for (let i = 0; i < 46; i++) { const x = (i * 197) % w, y = (i * 83 + (i % 5) * 17) % H; s += `<path d="M${x} ${y}q4-4 8 0t8 0" fill="none" stroke="#fff" stroke-width="1.500" opacity=".45"/>`; }
    outlines().forEach((pts, i) => {
      const isle = ISLANDS[i], [cx, cy] = at(isle.x, isle.z), d = blob(pts.map(([x, y]) => [x * k, y * k])), big = isle.r > 500;
      s += `<g transform="translate(${cx.toFixed(1)} ${cy.toFixed(1)})"><path d="${d}" fill="#d9f1f7" stroke="#d9f1f7" stroke-width="${big ? 14 : 8}" opacity=".75"/><path d="${d}" fill="${LAND[isle.style]}" stroke="#f3e2b0" stroke-width="4" stroke-linejoin="round"/>` +
        (isle.lagoon ? `<circle cx="${(isle.lagoon.x - isle.x) * k}" cy="${(isle.lagoon.z - isle.z) * k}" r="${isle.lagoon.r * k}" fill="#6fc3e2"/>` : '') +
        (big ? `<g transform="translate(${isle.style === 'palm' ? -20 : 0} ${isle.style === 'snow' ? 16 : isle.style === 'farm' ? 12 : -12})">${SIGN[isle.style]}</g>` : '') + '</g>';
    });
    // the route: flown up to the first closed mission, dotted after it
    const p = MAP_STOPS.slice(0, MISSIONS.length).map(([x, z]) => at(x, z));
    for (let i = 1; i < p.length; i++) {
      const a = p[i - 1], b = p[i], dx = b[0] - a[0], dy = b[1] - a[1], bend = 0.16 * (i % 2 ? 1 : -1);
      const c = [(a[0] + b[0]) / 2 - dy * bend, (a[1] + b[1]) / 2 + dx * bend];
      s += `<path d="M${a[0].toFixed(1)} ${a[1].toFixed(1)}Q${c[0].toFixed(1)} ${c[1].toFixed(1)} ${b[0].toFixed(1)} ${b[1].toFixed(1)}" fill="none" stroke="${Progress.open(i) ? '#e5483a' : '#5f8ea6'}" stroke-width="3" stroke-dasharray="${Progress.open(i) ? '9 6' : '2 7'}" stroke-linecap="round"/>`;
    }
    return { svg: `<svg viewBox="0 0 ${w} ${H}" width="${w}" height="${H}" aria-hidden="true">${s}</svg>`, p };
  }

  function card(i) {
    const m = MISSIONS[i], ch = CHAPTERS.find((c) => c.n === m.chapter), log = Progress.logOf(m.id, G.difficulty);
    const head = h('div.head', pic(Art.who(m.who || 'marta'), 'face'), h('div', h('small', tr('Chapter {n}: {title}', { n: ch.n, title: tr(ch.title) })), h('h2', tr(m.title))));
    if (!Progress.open(i)) return h('div.paper.card', h('small', tr('Chapter {n}: {title}', { n: ch.n, title: tr(ch.title) })),
      h('h2.later', tr(m.title)),
      h('p.locked', pic(Art.lock()), h('span', tr('First finish: {mission}', { mission: tr(MISSIONS[i - 1].title) }))),
      UI.button(tr('Show the next mission'), () => pick(MISSIONS.indexOf(Progress.nextMission())), { def: true, id: 'next' }));
    const li = (met, text) => h('li' + (met ? '.met' : '.open'), pic(met ? Art.star() : Art.starOpen()), h('span', text));
    const goals = h('ul.goals', m.goals.map((g, n) => li(!!log && log.met[n], Words.goal(g))));
    // (the story is told on the way then, by the telegram)
    const flown = !!Progress.data.stars[m.id], start = UI.button(tr('Start'), () => Flow.mission(m.id, { read: !flown }), { main: true, def: true, id: 'start' });
    if (!flown) return h('div.paper.card', head, h('p.brief', tr(m.brief)), goals, start);
    return h('div.paper.card.log', head,
      h('div.levels', { role: 'group' }, DIFFICULTIES.map((d) => { const n = Progress.starsOn(m.id, d);
        return h('button.' + d + (n === 3 ? '.full' : ''), { 'data-id': 'level-' + d, 'aria-pressed': String(d === G.difficulty), onclick: () => { Sounds.ui.tap(); Flow.setDifficulty(d); UI.redraw(); } }, h('b', Words.difficulty(d)), UI.starsOf(n)); })),
      log ? h('dl.best', h('div', h('dt', tr('Best points')), h('dd', String(log.score))), log.time ? h('div', h('dt', tr('Best time')), h('dd', Words.clock(log.time))) : null)
        : h('p.best', DIFFICULTIES.some((d) => Progress.logOf(m.id, d)) ? tr('Not flown on this level yet.') : tr('Your old stars still count. Now you can collect them on every level!')),
      goals, start);
  }
  // the hardest level with all three stars: a medal on the map
  const medal = (id) => { const d = DIFFICULTIES.filter((x) => Progress.starsOn(id, x) === 3).pop(); return d ? h('i.medal.' + d) : null; };
  function pick(i) {
    UI.arg.at = i;
    const s = document.querySelector('.s-missions');
    s.querySelector('.card').replaceWith(card(i));
    s.querySelectorAll('.stop').forEach((b, n) => b.setAttribute('aria-pressed', String(n === i)));
  }

  return {
    back() { UI.open('title'); },
    draw(arg) {
      if (arg.at === undefined) arg.at = MISSIONS.indexOf(Progress.nextMission());
      return h('div', h('div.map'), h('div.bar', UI.button(tr('Back'), () => UI.open('title'), { id: 'back', cls: 'back' }),
        h('span.count', pic(Art.star(), 'on'), h('b', Progress.stars() + ' / ' + MISSIONS.length * 3))), card(arg.at));
    },
    // the map needs its size on the screen
    after(el) {
      const box = el.querySelector('.map'), r = box.getBoundingClientRect(), next = MISSIONS.indexOf(Progress.nextMission());
      const { svg, p } = map(Math.round(r.width), Math.round(r.height));
      box.innerHTML = svg;
      MISSIONS.forEach((m, i) => {
        const open = Progress.open(i), n = Progress.data.stars[m.id] || 0;
        const b = h('button.stop' + (open ? '' : '.shut') + (i === next && !n ? '.next' : ''), { 'data-id': 'stop' + i, 'aria-pressed': String(i === UI.arg.at), 'aria-label': tr(m.title),
          onclick: (e) => { Sounds.ui.tap(); pick(i); if (!e.detail) document.querySelector('.s-missions .card [data-default]').focus(); }, onfocus: () => { if (UI.arg.at !== i) pick(i); } }, open ? h('b', String(i + 1)) : pic(Art.lock()), n ? UI.starsOf(n) : null, medal(m.id));
        b.style.left = p[i][0] + 'px'; b.style.top = p[i][1] + 'px';
        box.appendChild(b);
      });
    }
  };
})();
