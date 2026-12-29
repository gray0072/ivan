'use strict';

// School Defence — the art sheet: every figure of art/ in every act and level, with labels, and a battle frame on top.
// Open tools/art-sheet.html from file:// (no server). #frame, #zombies, #late, #bosses, #posts, #masteries, #people,
// #world, #weather, #icons shows one part (&s=1.4 bigger), &live animates it, &fast draws the crowd from the kept frames
// of art/sprites.js. tools/art-shots.js takes the PNGs. A new figure: a line in the lists below and in SheetCheck.

(function () {
  const q = {};
  for (const p of location.hash.slice(1).split('&')) {
    const [k, v] = p.split('=');
    if (k) q[k] = v === undefined ? true : v;
  }
  const root = document.getElementById('sheet'),
    DPR = window.devicePixelRatio || 1,
    live = !!q.live,
    S = +q.s || 1;
  const PARTS = ['frame', 'zombies', 'late', 'bosses', 'posts', 'masteries', 'people', 'world', 'weather', 'icons'],
    only = PARTS.filter((p) => q[p]);
  const show = (p) => !only.length || only.includes(p);
  const loops = [];

  function canvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w * DPR;
    c.height = h * DPR;
    c.style.width = w + 'px';
    c.style.height = h + 'px';
    root.appendChild(c);
    const g = c.getContext('2d');
    return (draw) => {
      const f = (t) => {
        g.setTransform(DPR, 0, 0, DPR, 0, 0);
        g.clearRect(0, 0, w, h);
        draw(g, t);
      };
      f(1.3);
      if (live) loops.push(f);
    };
  }
  function title(s) {
    const h = document.createElement('h2');
    h.textContent = s;
    root.appendChild(h);
  }
  // a table of figures: cells of cw × ch with a label, the origin at the feet; scale z
  function table(name, cells, o) {
    const cw = (o.cw || 100) * S,
      ch = (o.ch || 110) * S,
      W = 1360,
      n = Math.floor(W / cw),
      rows = Math.ceil(cells.length / n);
    title(name);
    canvas(
      W,
      rows * ch,
    )((g, t) =>
      cells.forEach((c, i) => {
        const x = (i % n) * cw,
          y = Math.floor(i / n) * ch;
        g.fillStyle = (i + Math.floor(i / n)) % 2 ? '#f2d6a4' : '#f8e2b8';
        g.fillRect(x, y, cw, ch);
        g.save();
        g.translate(x + cw / 2 + (o.dx || 0) * S, y + ch - (o.foot || 22) * S);
        g.scale((o.z || 0.8) * S, (o.z || 0.8) * S);
        c[1](g, t);
        g.restore();
        g.fillStyle = '#35263f';
        g.font = 11 * Math.max(1, S * 0.8) + 'px system-ui, sans-serif';
        g.textAlign = 'center';
        g.fillText(c[0], x + cw / 2, y + ch - 5);
      }),
    );
  }

  // ---- the battle frame, laid out as the game does it on the reference phone ----
  const F = (window.SheetFrame = { x0: 128, y0: 52, cell: { w: 70, h: 57 } });
  function frame(w, h, o = {}) {
    const yard = document.createElement('canvas');
    yard.width = w * DPR;
    yard.height = h * DPR;
    const y = yard.getContext('2d');
    y.scale(DPR, DPR);
    const lanes = o.lanes || [0, 1, 2, 3, 4],
      f = o.f || F;
    Art.yard(y, w, h, { cell: f.cell, x0: f.x0, y0: f.y0, lanes, blocked: o.blocked || {}, weather: o.weather || {}, day: 5 });
    Art.school(y, f.x0, h, {
      rows: 5,
      y0: f.y0,
      cell: f.cell,
      day: 5,
      night: o.weather && o.weather.night,
      rain: o.weather && o.weather.rain,
    });
    return (g, t) => {
      g.drawImage(yard, 0, 0, w, h);
      const s = f.cell.w / 100,
        at = (lane, x, fn, lift = 0) => {
          g.save();
          g.translate(f.x0 + x * f.cell.w, f.y0 + (lane + 0.86) * f.cell.h - lift);
          g.scale(s, s);
          fn();
          g.restore();
        };
      const spot = Art.schoolSpot(f.x0, h, { rows: 5, y0: f.y0, cell: f.cell });
      for (let l = 0; l < 5; l++)
        if (lanes.includes(l))
          at(l, 0.02, () => Art.barricade(g, { level: (o.levels || [0, 0, 0, 0, 0])[l], hp: [1, 0.5, 1, 0.25, 1][l], seed: l }));
      g.save();
      g.translate(spot.x, spot.y);
      g.scale(spot.s, spot.s);
      Art.hero(g, { t, look: o.look || 'boy', throw: 0.12, weapon: o.weapon || 'stone', aim: 0.3 });
      g.restore();
      const W = o.weather || {},
        lit = (b) => b[1] < 4 || (o.lit || []).some((c) => Math.hypot(c[1] - b[1], (c[0] - b[0]) * 0.8) < c[2] - 0.3),
        dark = (b) => W.night && b[2].kind && !lit(b);
      if (W.rain) Art.rainRings(g, { t, x0: f.x0, y0: f.y0, w: w - f.x0, h: f.cell.h * 5 });
      if (o.before) o.before(g, t, w, h);
      for (let l = 0; l < 5; l++) for (const b of o.battle || BATTLE) if (b[0] === l && !dark(b)) at(l, b[1], () => b[2](g, t));
      if (W.night) {
        // the school lights 4 columns, a post one cell around, a lantern and a static generator two
        const lights = [{ x: f.x0 - 20, y: h / 2, r: f.cell.w * 4.6, flat: 0.9 }];
        for (const c of o.lit || []) lights.push({ x: f.x0 + c[1] * f.cell.w, y: f.y0 + (c[0] + 0.45) * f.cell.h, r: f.cell.w * c[2] });
        Art.night(g, w, h, { lights });
        for (const b of o.battle || BATTLE)
          if (dark(b)) at(b[0], b[1], () => Art.eyes(g, b[2].kind, { t, seed: b[1] * 7, walk: t, y: b[2].y }));
      }
      if (W.rain) Art.rain(g, w, h, { t });
      if (o.after) o.after(g, t, w, h);
    };
  }
  // the moves of the bosses: [act, k, more]
  const BOSS_CASTS = {
    strongman: [
      ['cast', 0.2],
      ['cast', 0.6],
    ],
    bus: [
      ['cast', 0.5],
      ['walk', 0.2, { flags: { door: 1 } }],
    ],
    rockstar: [
      ['cast', 0.5],
      ['cast', 0.9],
      ['walk', 0.3, { flags: { playing: true } }],
    ],
    digger: [
      ['cast', 0.1],
      ['cast', 0.6],
      ['cast', 0.85],
    ],
    circus: [
      ['cast', 0.5],
      ['cast', 0.78],
    ],
    mayor: [['cast', 0.5]],
  };
  const zo = (kind, more) => {
    const draw = (g, t) =>
      (q.fast ? Art.fast.zombie : Art.zombie)(
        g,
        kind,
        Object.assign({ t, act: 'walk', walk: (t * 0.6 + (more.seed || 0) * 0.27) % 1, armour: 1, flags: {} }, more),
      );
    return Object.assign(draw, { kind, y: more.y }); // in the dark only the eyes of the kind are drawn
  };
  const po = (kind, more) => (g, t) => (q.fast ? Art.fast.post : Art.post)(g, kind, Object.assign({ t, level: 1, shoot: 1, hp: 1 }, more));
  const sh = (kind, y, more) => (g, t) => {
    g.translate(0, y);
    Art.shot(g, kind, Object.assign({ t, k: 0.4, seed: 1 }, more));
  };
  const SHOTS =
    'chalk stone marble chestnut balloon tennis football book bag dumbbell eraser paint dictionary net foam cannonball note'.split(' ');
  const ZONES = 'sticky burst soup splash bell surge zap net wave foam glue paint dust cola confetti cure'.split(' ');
  const POSTS = ['chalk', 'desk', 'balloon', 'soap', 'tennis', 'books', 'static', 'band', 'drone', 'foam'];
  // the last weeks: masteries, the late kinds, a boss
  const LATE_BATTLE = [
    [0, 0.5, po('static', { seed: 3, level: 3, mastery: 'a' })],
    [0, 1.5, po('chalk', { seed: 9, level: 3, mastery: 'a', shoot: 0.1 })],
    [0, 3.5, po('desk', { seed: 4, level: 3, mastery: 'a' })],
    [0, 4.6, zo('shouter', { seed: 2, flags: { wet: true } })],
    [0, 7.2, zo('floater', { seed: 1, y: 0.8, flags: { wet: true } })],
    [1, 0.5, po('band', { seed: 6, level: 3, mastery: 'b' })],
    [1, 1.5, po('foam', { seed: 5, level: 3 })],
    [1, 2.5, po('drone', { seed: 2, level: 2 })],
    [1, 5.9, zo('cart', { seed: 1, flags: { wet: true } })],
    [1, 8.3, zo('football', { seed: 1, act: 'charge', flags: { wet: true } })],
    [2, 0.5, po('balloon', { seed: 11, level: 3, mastery: 'b', shoot: 0.1 })],
    [2, 1.5, po('books', { seed: 3, level: 2 })],
    [2, 3.5, po('desk', { seed: 3, level: 3, mastery: 'b' })],
    [2, 4.7, zo('walker', { look: 'postman', seed: 9, act: 'bang', flags: { wet: true, painted: true } })],
    [2, 7.0, zo('rockstar', { seed: 1, act: 'cast', k: 0.5, boss: true })],
    [3, 0.5, po('books', { seed: 8, level: 3, mastery: 'b' })],
    [3, 1.5, po('tennis', { seed: 4, level: 3, mastery: 'b', shoot: 0.1 })],
    [3, 4.3, zo('walker', { look: 'chef', seed: 7, flags: { wet: true, slowed: true } })],
    [3, 5.6, po('lantern', {})],
    [3, 6.4, zo('rubber', { seed: 1 })],
    [4, 0.5, po('foam', { seed: 1, level: 3, mastery: 'b' })],
    [4, 1.5, po('static', { seed: 14, level: 2, shoot: 0.1 })],
    [4, 4.2, zo('cannon', { seed: 1, act: 'stumble', k: 0.4, flags: { wet: true } })],
    [4, 6.0, zo('stilts', { seed: 2, flags: { wet: true } })],
    [4, 8.3, zo('walker', { look: 'sleeper', seed: 12, flags: { wet: true } })],
  ];
  const LIT = [
    [0, 0.5, 2.6],
    [0, 3.5, 1.7],
    [1, 2.5, 1.7],
    [2, 3.5, 1.7],
    [3, 5.6, 2.7],
    [4, 1.5, 2.6],
  ];
  const BATTLE = [
    [0, 0.5, po('chalk', { seed: 3, shoot: 0.1 })],
    [0, 2.5, po('desk', { seed: 8, hp: 0.6 })],
    [0, 1.9, sh('chalk', -34, { seed: 2 })],
    [0, 5.2, zo('walker', { look: 'office', seed: 2 })],
    [0, 6.6, zo('walker', { look: 'granny', seed: 5 })],
    [0, 8.6, zo('runner', { seed: 6 })],
    [1, 0.5, po('chalk', { seed: 5, level: 2 })],
    [1, 1.5, po('balloon', { seed: 11, level: 2, shoot: 0.08 })],
    [1, 4.4, zo('walker', { look: 'chef', seed: 7, act: 'stumble', k: 0.35 })],
    [1, 7.4, zo('bucket', { seed: 4 })],
    [2, 0.5, po('balloon', { seed: 2, level: 1 })],
    [2, 1.5, po('chalk', { seed: 9, shoot: 0.8 })],
    [2, 3.5, po('desk', { seed: 4, level: 2 })],
    [2, 4.35, zo('walker', { look: 'postman', seed: 9, act: 'bang' })],
    [2, 6.2, zo('runner', { seed: 1 })],
    [2, 5.4, sh('balloon', -95)],
    [3, 0.5, po('chalk', { seed: 1, level: 3, shoot: 0.15 })],
    [3, 2.4, sh('chalk', -40, { seed: 5 })],
    [3, 5.0, zo('walker', { look: 'sleeper', seed: 12, act: 'ko', k: 0.5 })],
    [3, 7.0, zo('walker', { look: 'gardener', seed: 14 })],
    [4, 0.5, po('chalk', { seed: 14, shoot: 0.9 })],
    [4, 1.5, po('chalk', { seed: 21, level: 2, shoot: 0.4 })],
    [4, 3.6, sh('chalk', -34, { seed: 7 })],
    [4, 6.1, zo('bucket', { seed: 2, armour: 0.5 })],
    [4, 8.2, zo('walker', { look: 'office', seed: 16 })],
  ];
  if (show('frame')) canvas(873, 393)(frame(873, 393, { look: q.girl ? 'girl' : 'boy', weapon: q.sling ? 'slingshot' : 'stone' }));

  if (show('zombies')) {
    const kinds = ['runner', 'bucket', 'jumper', 'sign', 'piggy', 'rider', 'big'],
      acts = [
        ['walk', 0.1],
        ['walk', 0.45],
        ['bang', 0],
        ['stumble', 0.4],
        ['stun', 0.5],
        ['ko', 0.12],
        ['ko', 0.5],
        ['eat', 0.3],
        ['cured', 0.5],
      ];
    table(
      'Walkers',
      Object.keys(Art.TOWN)
        .map((l, i) => [l, zo('walker', { look: l, seed: i + 1 })])
        .concat(
          [1, 2, 3, 4].map((s) => [
            'stumble gag ' + s,
            zo('walker', { look: Object.keys(Art.TOWN)[s], seed: s * 3 + 2, act: 'stumble', k: 0.45 }),
          ]),
          [['cured', zo('walker', { seed: 2, act: 'cured', k: 0.5 })]],
        ),
      { cw: 113, ch: 118 },
    );
    for (const k of ['walker'].concat(kinds))
      table(
        k,
        acts
          .map(([a, p], i) => [a + ' ' + p, zo(k, { act: a, k: p, walk: a === 'walk' ? p : 0.2, seed: 3 + (k === 'walker' ? i : 0) })])
          .concat(
            k === 'bucket'
              ? [
                  ['armour 0.3', zo(k, { seed: 3, armour: 0.3 })],
                  ['armour 0', zo(k, { seed: 3, armour: 0 })],
                ]
              : k === 'jumper'
                ? [
                    ['jump', zo(k, { act: 'jump', k: 0.5, y: 0.5 })],
                    ['no pole', zo(k, { flags: { pole: false } })],
                  ]
                : k === 'sign'
                  ? [
                      ['sign down', zo(k, { flags: { signDown: true } })],
                      ['armour 0.2', zo(k, { armour: 0.2 })],
                      ['no sign', zo(k, { armour: 0 })],
                    ]
                  : k === 'piggy'
                    ? [['no rider', zo(k, { flags: { rider: false } })]]
                    : k === 'big'
                      ? [['charge', zo(k, { act: 'charge', walk: 0.1 })]]
                      : [
                          ['hurt', zo(k, { hurt: 0.8 })],
                          ['fall', zo(k, { act: 'fall', y: 0.4 })],
                        ],
          ),
        { cw: 113, ch: k === 'big' || k === 'piggy' ? 146 : 122 },
      );
  }
  if (show('late')) {
    const LATE = {
      floater: [
        ['walk', 0.1, { y: 0.9 }],
        ['fly', 0.3, { y: 0.9 }],
        ['fall', 0.3, { y: 0.5, flags: { balloon: false } }],
        ['walk', 0.45, { flags: { balloon: false } }],
      ],
      rubber: [],
      shouter: [['walk', 0.3, { flags: { quiet: true } }]],
      football: [
        ['charge', 0.1],
        ['walk', 0.2, { armour: 0.3 }],
        ['walk', 0.2, { armour: 0 }],
      ],
      cart: [
        ['charge', 0.1],
        ['walk', 0.2, { armour: 0.3 }],
        ['walk', 0.2, { armour: 0, flags: { cart: false } }],
      ],
      acrobat: [['jump', 0.5, { y: 0.4 }]],
      stilts: [['jump', 0.5, { y: 0.4 }]],
      cannon: [['fly', 0.5, { y: 0.8 }]],
    };
    for (const k in LATE)
      table(
        k,
        [
          ['walk', 0.1],
          ['walk', 0.45],
          ['bang', 0],
          ['stumble', 0.4],
          ['stun', 0.5],
          ['ko', 0.5],
          ['cured', 0.5],
        ]
          .concat(LATE[k])
          .map(([a, p, more]) => [a + ' ' + p, zo(k, Object.assign({ act: a, k: p, walk: p, seed: 2 }, more))]),
        { cw: 136, ch: 190, dx: 6 },
      );
    table(
      'States: painted, quiet, wet, slowed, netted',
      ['painted', 'quiet', 'wet', 'slowed', 'netted'].flatMap((f) =>
        ['walker', 'runner', 'big', 'shouter'].map((k, i) => [f + ' ' + k, zo(k, { seed: i + 1, flags: { [f]: true } })]),
      ),
      { cw: 136, ch: 150 },
    );
  }
  if (show('bosses')) {
    const bo = (k, o, size) =>
      table(
        k + (o && o.phase ? ', part ' + o.phase : ''),
        [
          ['walk', 0.1],
          ['walk', 0.45],
        ]
          .concat(BOSS_CASTS[k] || [], [
            ['bang', 0],
            ['stumble', 0.4],
            ['stun', 0.4],
            ['ko', 0.5],
            ['cured', 0.5],
          ])
          .map(([a, p, more]) => [a + ' ' + p, zo(k, Object.assign({ act: a, k: p, walk: p, seed: 1, boss: true }, o, more))]),
        size,
      );
    const tall = { cw: 226, ch: 236, z: 0.9 };
    bo('strongman', null, tall);
    bo('bus', null, { cw: 270, ch: 210, z: 0.8 });
    bo('rockstar', null, tall);
    bo('digger', null, { cw: 270, ch: 256, z: 0.9 });
    bo('circus', null, { cw: 270, ch: 236, z: 0.9, dx: 30 });
    bo('mayor', { phase: 1 }, { cw: 338, ch: 286, z: 0.9 });
    bo('mayor', { phase: 2 }, tall);
    bo('mayor', { phase: 3, flags: { cure: 0.4 } }, tall);
    table(
      'The armour and the loads',
      [
        ['digger, dents', zo('digger', { armour: 0.2 })],
        ['digger, a chalk post', zo('digger', { act: 'cast', k: 0.6, flags: { load: 'chalk' } })],
        ['cannon empty', zo('circus', { flags: { empty: true } })],
        ['mayor, 4 balloons', zo('mayor', { phase: 1, flags: { balloons: 4 } })],
        ['mayor, 0', zo('mayor', { phase: 1, flags: { balloons: 0 } })],
        ['cure 0', zo('mayor', { phase: 3, flags: { cure: 0 } })],
        ['cure 0.7', zo('mayor', { phase: 3, flags: { cure: 0.7 } })],
        ['cure 1', zo('mayor', { phase: 3, flags: { cure: 1 } })],
      ],
      { cw: 338, ch: 290, z: 0.9 },
    );
  }
  if (show('posts'))
    for (const k of POSTS)
      table(
        k,
        [1, 2, 3]
          .flatMap((l) => [
            ['level ' + l, po(k, { level: l, seed: l + 1 })],
            ['shot', po(k, { level: l, seed: l + 1, shoot: 0.06 })],
            ['damaged', po(k, { level: l, seed: l + 1, hp: 0.25, shoot: 0.7 })],
          ])
          .concat([
            ['off', po(k, { off: true, seed: 5 })],
            ['boost', po(k, { boost: true, seed: 6 })],
          ]),
        { cw: 122, ch: 146, z: 0.95 },
      );
  if (show('masteries')) {
    table(
      'The masteries: a, b — at rest, a shot, damaged',
      POSTS.flatMap((k) =>
        ['a', 'b'].flatMap((m, i) =>
          [[1], [0.06], [0.7, 0.25]].map(([shoot, hp]) => [
            k + ' ' + m + ' ' + shoot,
            po(k, { level: 3, mastery: m, seed: i + 3, shoot, hp: hp || 1 }),
          ]),
        ),
      ),
      { cw: 151, ch: 160, z: 0.95, dx: -4 },
    );
    const dr = (o) => (g, t) => Art.drone(g, Object.assign({ t, k: 1 }, o));
    table(
      'The drone, the lantern',
      [
        ['ready', dr()],
        ['the bag falls', dr({ k: 0.05 })],
        ['the next bag', dr({ k: 0.55 })],
        ['the second', dr({ second: true })],
        ['with a net', dr({ net: true })],
        ['lantern', po('lantern', {})],
        ['lantern off', po('lantern', { off: true })],
      ],
      { cw: 151, ch: 190, z: 0.95 },
    );
  }
  if (show('people')) {
    const he = (o) => (g, t) => Art.hero(g, Object.assign({ t, throw: 1, weapon: 'stone', aim: 0.2 }, o));
    for (const l of ['boy', 'girl'])
      table(
        'The hero: ' + l,
        [
          ['calm', {}],
          ['throw 0', { throw: 0 }],
          ['throw 0.15', { throw: 0.15 }],
          ['throw 0.4', { throw: 0.4 }],
          ['throw 0.8', { throw: 0.8 }],
          ['slingshot', { weapon: 'slingshot' }],
          ['shot 0', { weapon: 'slingshot', throw: 0.05 }],
          ['aim up', { weapon: 'slingshot', aim: -0.5 }],
          ['aim down', { weapon: 'slingshot', aim: 0.7 }],
          ['happy', { mood: 'happy' }],
          ['sad', { mood: 'sad' }],
        ].map(([n, o]) => [n, he(Object.assign({ look: l }, o))]),
        { cw: 122, ch: 138, z: 1.1, dx: 4 },
      );
    const pu = (act, s) => (g, t) => Art.pupil(g, { t: t + s * 0.13, seed: s, act });
    table(
      'Pupils',
      ['stand', 'run', 'cheer', 'carry'].flatMap((a) => Array.from({ length: 13 }, (_, i) => [a + ' ' + (i + 1), pu(a, i + 1)])),
      { cw: 104, ch: 122, z: 0.95 },
    );
    table(
      'Teachers',
      ['chemistry', 'craft', 'pe', 'cook', 'physics', 'head'].flatMap((id) => [
        [id, (g, t) => Art.teacher(g, id, { t })],
        [id + ' acts', (g, t) => Art.teacher(g, id, { t, act: 'act', k: 0.4 })],
      ]),
      { cw: 113, ch: 142, z: 0.95 },
    );
  }
  if (show('world')) {
    title('The yard: 1 lane, 3 lanes, 5 lanes with things on the cells; rain; night');
    const none = [];
    for (const o of [
      { lanes: [2] },
      { lanes: [1, 2, 3], look: 'girl' },
      { blocked: { '0,3': 'puddle', '1,5': 'sandpit', '3,2': 'bench' }, levels: [1, 1, 2, 2, 3] },
      { weather: { rain: true } },
      { weather: { night: true }, look: 'girl' },
    ])
      canvas(873, 393)(frame(873, 393, Object.assign({ battle: none }, o)));
    table(
      'Barricades',
      [0, 1, 2, 3].flatMap((l) =>
        [1, 0.5, 0.2, 0].map((hp) => ['level ' + l + ', ' + hp, (g) => Art.barricade(g, { level: l, hp, seed: l })]),
      ),
      { cw: 84, ch: 158, z: 0.9, dx: 14, foot: 34 },
    );
    table(
      'Shots',
      SHOTS.concat('nothing').map((k, i) => [k, (g, t) => Art.shot(g, k, { t: t + i, k: 0.4, seed: i })]),
      { cw: 100, ch: 76, foot: 42, z: 1.1 },
    );
    table(
      'Zones',
      ZONES.concat('nothing').flatMap((k) => [0.15, 0.5].map((p) => [k + ' ' + p, (g, t) => Art.zone(g, k, { t, k: p, r: 1.2 })])),
      { cw: 190, ch: 150, foot: 64, z: 0.7 },
    );
  }
  if (show('weather')) {
    title('Rain and night with the figures of the last weeks; clear; rain; the blackout; the vaccine; dawn');
    for (const o of [
      { battle: LATE_BATTLE, weather: { rain: true, night: true }, lit: LIT },
      { battle: LATE_BATTLE },
      { weather: { rain: true }, blocked: { '0,4': 'puddle', '3,3': 'puddle' } },
      {
        weather: { night: true },
        lit: [
          [2, 1.5, 1.7],
          [4, 1.5, 1.7],
        ],
        look: 'girl',
      },
      {
        battle: LATE_BATTLE,
        weather: {},
        before: (g, t, w, h) => Art.dawn(g, w, h, { t, k: 0.6 }),
        after: (g, t, w, h) => {
          Art.rain(g, w, h, { t, vaccine: true });
          g.save();
          g.translate(560, 74);
          Art.helicopter(g, { t, k: 1 });
          g.restore();
        },
      },
    ])
      canvas(873, 393)(frame(873, 393, o));
    table(
      'The helicopter, the medals, the eyes',
      [
        ['helicopter', (g, t) => (g.translate(0, -80), Art.helicopter(g, { t, k: 1 }))],
        ['to the right', (g, t) => (g.translate(0, -80), Art.helicopter(g, { t, right: true }))],
        ...['easy', 'medium', 'hard'].map((l) => ['medal ' + l, (g, t) => (g.translate(0, -100), Art.medal(g, { t, level: l }))]),
        ...['walker', 'bus'].map((k) => [
          'eyes ' + k,
          (g, t) => {
            g.fillStyle = '#2c2c55';
            g.fillRect(-120, -190, 240, 205);
            Art.eyes(g, k, { t, seed: 2 });
          },
        ]),
      ],
      { cw: 270, ch: 210, z: 0.95 },
    );
  }
  if (show('icons'))
    for (const z of [44, 28]) {
      const all = Art.ICON_IDS;
      title('Icons at ' + z + ' px');
      const cw = 84,
        n = Math.floor(1360 / cw);
      canvas(
        1360,
        Math.ceil(all.length / n) * (z + 26),
      )((g) =>
        all.forEach((id, i) => {
          const x = (i % n) * cw,
            y = Math.floor(i / n) * (z + 26);
          g.fillStyle = '#fffaf0';
          g.beginPath();
          g.roundRect(x + (cw - z) / 2 - 3, y + 1, z + 6, z + 6, 8);
          g.fill();
          g.save();
          g.translate(x + (cw - z) / 2, y + 4);
          Art.icon(g, id, z);
          g.restore();
          g.fillStyle = '#35263f';
          g.font = '10px system-ui';
          g.textAlign = 'center';
          g.fillText(id, x + cw / 2, y + z + 19);
        }),
      );
    }

  if (live) {
    const go = (ms) => {
      for (const f of loops) f(ms / 1000);
      requestAnimationFrame(go);
    };
    requestAnimationFrame(go);
  }

  // every figure, act, level and an unknown id, with and without options: → the list of what threw or left the context changed
  window.SheetCheck = function () {
    const c = document.createElement('canvas');
    c.width = c.height = 300;
    const g = c.getContext('2d', { willReadFrequently: true }),
      bad = [];
    let n = 0;
    const KEYS = ['fillStyle', 'strokeStyle', 'lineWidth', 'lineCap', 'lineJoin', 'globalAlpha', 'globalCompositeOperation'],
      state = () => KEYS.map((k) => g[k]).join() + g.getTransform().toString() + g.getLineDash();
    const go = (name, fn, blank) => {
      n++;
      g.setTransform(1, 0, 0, 1, 150, 250);
      g.clearRect(-150, -250, 300, 300);
      const a = state();
      try {
        fn();
        if (state() !== a) bad.push(name + ': the context is changed');
        g.setTransform(1, 0, 0, 1, 0, 0);
        if (!blank && !g.getImageData(0, 0, 300, 300).data.some((v) => v)) bad.push(name + ': nothing drawn');
      } catch (e) {
        bad.push(name + ': ' + e.message);
        g.reset();
      }
    };
    const zk = (
        'walker runner bucket jumper sign piggy rider big floater rubber shouter football cart acrobat stilts cannon ' +
        'strongman bus rockstar digger circus mayor nobody'
      ).split(' '),
      acts = 'walk bang stumble stun jump fly fall eat charge cast ko cured nothing'.split(' ');
    for (const k of zk) {
      go('zombie ' + k, () => Art.zombie(g, k));
      go('fast ' + k, () => Art.fast.zombie(g, k));
      go('icon ' + k, () => Art.icon(g, k, 40));
      for (const act of acts) {
        for (const p of [0, 0.5, 1])
          go(
            ['zombie', k, act, p].join(' '),
            () => Art.zombie(g, k, { t: p * 7, act, k: p, walk: p, seed: 4, hurt: 0.5, armour: p, flags: {}, y: p }),
            p === 1 && (act === 'ko' || act === 'cured'),
          );
        go(['fast', k, act].join(' '), () =>
          Art.fast.zombie(g, k, { t: 2, act, k: 0.4, walk: 0.3, seed: 4, hurt: 0.5, armour: 0.5, flags: { signDown: true }, y: 0.4 }),
        );
      }
    }
    // the flags and the parts: directly and from the kept frames
    const FLAGS = [
      ...['painted', 'quiet', 'wet', 'slowed', 'netted', 'playing', 'empty', 'signDown'].map((f) => ({ [f]: true })),
      ...['pole', 'rider', 'balloon', 'megaphone', 'helmet', 'cart'].map((f) => ({ [f]: false })),
      ...[0, 3, 8].map((n) => ({ balloons: n })),
      ...[0, 0.5, 1].map((n) => ({ cure: n, door: n })),
      { load: 'chalk' },
      { load: 'nobody' },
    ];
    for (const k of zk)
      for (const flags of FLAGS)
        for (const phase of k === 'mayor' ? [1, 2, 3] : [undefined])
          for (const act of ['walk', 'cast', 'cured']) {
            const name = [k, act, phase, JSON.stringify(flags)].join(' ');
            go('zombie ' + name, () => Art.zombie(g, k, { t: 1, act, k: 0.6, walk: 0.3, flags, phase }));
            if (act !== 'cured') go('fast ' + name, () => Art.fast.zombie(g, k, { t: 1, act, k: 0.6, walk: 0.3, flags, phase }));
          }
    for (const id of Art.ICON_IDS) go('icon ' + id, () => Art.icon(g, id, 40));
    for (const k of POSTS.concat('lantern'))
      for (const mastery of ['a', 'b', 'x', null])
        for (const shoot of [0, 0.3, 0.8, 1])
          for (const more of [{}, { off: true }, { hp: 0.2 }, { boost: true }]) {
            const o = Object.assign({ t: 2, level: 3, mastery, shoot, seed: 5 }, more);
            go(['post', k, mastery, shoot, JSON.stringify(more)].join(' '), () => Art.post(g, k, o));
            go(['fast post', k, mastery, shoot, JSON.stringify(more)].join(' '), () => Art.fast.post(g, k, o));
          }
    for (const o of [undefined, { t: 1, k: 0 }, { k: 0.5, net: true }, { k: 1, second: true, y: 0.5 }]) {
      go('drone', () => (g.translate(0, 0), Art.drone(g, o)));
      go('fast drone', () => Art.fast.drone(g, o));
      go('helicopter', () => Art.helicopter(g, o));
      go('medal', () => Art.medal(g, o));
      go('eyes', () => Art.eyes(g, 'walker', o));
      go('eyes of a boss', () => Art.eyes(g, 'mayor', Object.assign({ act: 'stun', y: 0.5 }, o)));
      go('rain', () => (g.translate(-150, -250), Art.rain(g, 300, 300, { t: o && o.t }), g.translate(150, 250)));
      go('vaccine', () => Art.rain(g, 300, 300, { vaccine: true, k: 0.5 }));
      go('rings', () => Art.rainRings(g, Object.assign({ x0: -100, y0: -200, w: 200, h: 200 }, o)));
      go('night', () => Art.night(g, 300, 300, o));
      go('night with lights', () => Art.night(g, 300, 300, { lights: [{ x: 50, y: 50, r: 40 }], dark: 0.9 }));
      go('dawn', () => Art.dawn(g, 300, 300, { k: 0.5 }));
    }
    go('no night', () => Art.night(g, 300, 300, { dark: 0 }), true);
    go('the zap over points', () =>
      Art.zap(
        g,
        [
          [-50, -40],
          [20, -60],
          [80, -30],
        ],
        { k: 0.2, t: 1 },
      ),
    );
    for (const k of 'chalk desk balloon soap tennis books static band drone foam nobody'.split(' ')) {
      go('post ' + k, () => Art.post(g, k));
      go('icon ' + k, () => Art.icon(g, k, 40));
      for (const level of [1, 2, 3])
        for (const shoot of [0, 0.3, 1])
          for (const hp of [0, 0.4, 1])
            go(['post', k, level, shoot, hp].join(' '), () =>
              Art.post(g, k, { t: 3, level, shoot, hp, mastery: level === 3 ? 'a' : null, seed: 7, off: hp === 0, boost: shoot === 0 }),
            );
    }
    for (const k of 'chemistry craft pe cook physics head nobody'.split(' ')) {
      go('teacher ' + k, () => Art.teacher(g, k));
      go('teacher acts ' + k, () => Art.teacher(g, k, { act: 'act', k: 1, t: 1 }));
      for (const m of ['', 1, 2]) go('icon ' + k + m, () => Art.icon(g, k + m, 40));
    }
    for (const k of SHOTS.concat('nobody')) {
      go('shot ' + k, () => Art.shot(g, k));
      go('fast shot ' + k, () => Art.fast.shot(g, k, { t: 1, seed: 4 }));
    }
    for (const k of ZONES.concat('nobody')) for (const o of [undefined, { t: 1, k: 0.3, r: 1.5 }]) go('zone ' + k, () => Art.zone(g, k, o));
    go('hero', () => Art.hero(g));
    go('pupil', () => Art.pupil(g));
    go('barricade', () => Art.barricade(g));
    go('school', () => {
      g.setTransform(1, 0, 0, 1, 0, 0);
      Art.school(g, 128, 300, {});
      g.setTransform(1, 0, 0, 1, 150, 250);
    });
    go(
      'iconEl',
      () => {
        if (Art.iconEl('heart', 30).width < 30) throw new Error('small');
      },
      true,
    );
    return { checked: n, bad };
  };

  // How long a full battle takes to draw: 40 zombies and 25 posts at 2 pixels a CSS pixel; ms a frame.
  // o: { n: frames, fast: from the kept frames, nothing, read: read the pixels back each frame (a canvas in the main
  // memory, or the browser would measure its own copying), late: the figures of the last weeks in the rain at night }
  const EARLY_DAY = {
    zombies: ['walker', 'runner', 'bucket', 'jumper', 'sign', 'piggy', 'big'],
    posts: ['chalk', 'desk', 'balloon', 'tennis', 'books'],
  };
  const LATE_DAY = {
    zombies: ['walker', 'runner', 'rubber', 'shouter', 'football', 'cart', 'floater'],
    posts: ['static', 'desk', 'band', 'foam', 'drone', 'books'],
    wet: true,
  };
  window.SheetMeasure = function (o = {}) {
    const { n = 40, fast, nothing, read = true, late } = o,
      c = document.createElement('canvas');
    c.width = 1746;
    c.height = 786;
    const g = c.getContext('2d', { willReadFrequently: read }),
      day = late ? LATE_DAY : EARLY_DAY,
      times = [];
    const Z = fast ? Art.fast.zombie : Art.zombie,
      Q = fast ? Art.fast.post : Art.post,
      lights = [];
    for (let i = 0; i < 25; i++) lights.push({ x: 163 + (i % 5) * 70, y: 80 + Math.floor(i / 5) * 57, r: 110 });
    if (o.ready) {
      const list = Art.fast.day(Object.assign({ levels: [1, 2, 3] }, day));
      while (Art.fast.warm(list, 50, 1.4)) {}
    }
    for (let f = 0; f < n; f++) {
      const t = f / 60 + 3,
        a = performance.now();
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, 1746, 786);
      if (nothing) g.fillRect(0, 0, 1, 1);
      else {
        if (late) {
          g.setTransform(2, 0, 0, 2, 0, 0);
          Art.rainRings(g, { t, x0: 128, y0: 52, w: 700, h: 285 });
        }
        for (let i = 0; i < 25; i++) {
          g.setTransform(1.4, 0, 0, 1.4, 256 + (i % 5) * 140 + 70, 104 + Math.floor(i / 5) * 114 + 98);
          const kind = day.posts[i % day.posts.length];
          Q(g, kind, { t, level: 1 + (i % 3), mastery: null, shoot: Math.min(1, ((t * 0.8 + i * 0.13) % 1) * 1.6), hp: 1, seed: i });
        }
        for (let i = 0; i < 40; i++) {
          const x = 900 + ((i * 97) % 800) - (t % 9) * 14,
            y = 104 + (i % 5) * 114 + 98;
          g.setTransform(1.4, 0, 0, 1.4, x, y);
          Z(g, day.zombies[(i * 3) % day.zombies.length], {
            t,
            act: i % 9 === 0 ? 'bang' : i % 9 === 4 ? 'stumble' : 'walk',
            k: (t * 0.5 + i * 0.1) % 1,
            walk: (t * 0.6 + i * 0.17) % 1,
            seed: i,
            armour: 1,
            flags: { wet: !!late },
            hurt: i % 10 === 0 ? 0.5 : 0,
          });
        }
        if (late) {
          g.setTransform(2, 0, 0, 2, 0, 0);
          Art.night(g, 873, 393, { lights });
          for (let i = 0; i < 25; i++) {
            g.setTransform(1.4, 0, 0, 1.4, 1100 + ((i * 97) % 600) - (t % 9) * 14, 104 + (i % 5) * 114 + 98);
            Art.eyes(g, 'walker', { t, seed: i, walk: t });
          }
          g.setTransform(2, 0, 0, 2, 0, 0);
          Art.rain(g, 873, 393, { t });
        }
      }
      if (read) g.getImageData(0, 0, 1, 1);
      times.push(performance.now() - a);
    }
    g.getImageData(0, 0, 1, 1);
    const s = times.slice(Math.floor(n / 3)).sort((x, y) => x - y),
      mean = s.reduce((x, y) => x + y, 0) / s.length;
    return {
      mean: +mean.toFixed(2),
      median: +s[Math.floor(s.length / 2)].toFixed(2),
      p90: +s[Math.floor(s.length * 0.9)].toFixed(2),
      first: +times[0].toFixed(1),
    };
  };
})();
