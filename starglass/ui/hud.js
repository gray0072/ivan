'use strict';

// Starglass — the panels over the map: the stores in one line, the sky as a string of seven lamps, the round lens with the small map,
// the dock with heroes (a ring = today's oil) and castles (a lit dot = something can be built), the card of a chosen way, the end
// of the day, the news, the sign of the Regent's turn. In a land with a lower layer: the button over the lens that turns the map over (`flip`)
// and the links one knows of (ui/links.js). Layout: spec/look.md › Screens. Used by ui/play.js.

const HUD = (() => {
  let box = null, miniAt = 0, listening = false;
  const q = (s) => box.querySelector(s);
  const I = (k) => UiParts.icon(k);

  function open() {
    box = document.getElementById('hud');
    box.hidden = false;
    box.innerHTML = '<div class="top"><button type="button" class="round" data-hud="menu">' + I('menu') + '</button><button type="button" class="stores" data-hud="income"></button><button type="button" class="sky" data-hud="sky"></button></div>' +
      '<div class="turn" hidden></div><div class="tip" hidden></div><div class="hint" hidden></div><div class="treaty" hidden></div>' +
      '<button type="button" class="flip" data-hud="flip" hidden></button><div class="lens"><canvas></canvas></div><div class="dock"></div><div class="way" hidden></div><button type="button" class="dusk" data-hud="end"></button>';
    if (!listening) {
      listening = true;
      box.addEventListener('click', click);
      // the lens: a tap or a drag shows that part of the map
      const look = (e) => { const c = q('.lens canvas'), r = c.getBoundingClientRect(), t = MapView.fromMinimap(e.clientX - r.left, e.clientY - r.top, r.width, r.height); MapView.centre(t.x, t.y); };
      box.addEventListener('pointerdown', (e) => { if (e.target.closest('.lens')) { e.target.setPointerCapture(e.pointerId); look(e); } });
      box.addEventListener('pointermove', (e) => { if (e.buttons && e.target.closest('.lens')) look(e); });
      GameEvents.on('planNews', (n) => { if (box && !box.hidden && !Play.hear(n)) UI.news(UiParts.news(n)); });
      GameEvents.on('line', () => { if (box && !box.hidden) Guide.show(); });
      GameEvents.on('window', () => { if (box && !box.hidden) Guide.show(); });
    }
    refresh();
  }
  function close() { if (box) { box.hidden = true; box.innerHTML = ''; } }

  function click(e) {
    const b = e.target.closest('[data-hud]');
    if (!b || UI.busy) return;
    const k = b.dataset.hud, id = b.dataset.id;
    if (k === 'skip') { Play.skipDay(); return; }
    if (k === 'hintOff') { Guide.close(); return; }
    if (k === 'hintsOff') { Guide.off(); return; }
    if (k === 'hintShow') { Guide.point(); return; }
    if (k === 'menu') { UI.open('pause'); return; }
    if (Play.busy || Layers.busy) return;
    if (k === 'flip') flip();
    else if (k === 'links') UI.open('links');
    else if (k === 'income') UI.open('income');
    else if (k === 'sky') UI.open('sky');
    else if (k === 'plans') UI.open('plans');
    else if (k === 'tasks') UI.open('tasks');
    else if (k === 'treaty') UI.open('treaty');
    else if (k === 'tide') UI.open('tide');
    else if (k === 'treatyFold') { panel().fold(); treaty(); }
    else if (k === 'city') UI.open('city');
    else if (k === 'gate') UI.open('gate', { gate: id });
    else if (k === 'place') Play.show(G.objects[id]);
    else if (k === 'end') Play.endDay();
    else if (k === 'go') Play.go();
    else if (k === 'drop') Play.drop();
    else if (k === 'choose') Play.select(id, true);
    else if (k === 'enter' || k === 'castle') Play.openCastle(id);
    else if (k === 'tavern') Play.openCastle(id, { tab: 'tavern' });
    else if (k === 'about') UI.open('what', { id });
    else if (k === 'hero') { if (Play.sel === id) UI.open('hero', { hero: id }).then(Play.sync); else Play.select(id, true); }
  }

  function refresh() {
    if (!box || box.hidden || !G) return;
    const S = Economy.stock('you');
    q('.stores').innerHTML = RESOURCES.map((r) => '<span>' + UiParts.res(r) + '<b>' + fmtNum(S[r]) + '</b></span>').join('');
    q('.stores').setAttribute('aria-label', tr('Stores and income'));
    q('[data-hud="menu"]').setAttribute('aria-label', tr('Menu'));
    const strip = Sky.strip(WEEK);
    q('.sky').innerHTML = '<span class="day"><b>' + esc(tr('Day {n}', { n: G.day })) + '</b><small>' + esc(tr('week {n}', { n: Math.ceil(G.day / WEEK) })) + '</small></span><span class="string">' +
      strip.map((d, i) => '<i class="' + d.phase + (i ? '' : ' now') + ((d.day - 1) % WEEK === 0 && i ? ' monday' : '') + '">' + I(d.phase) + '</i>').join('') + '</span>';
    q('.sky').setAttribute('aria-label', tr('The sky today: {name}', { name: tr(PHASES[strip[0].phase].name) }));
    turned();
    dock();
    treaty();
    card();
    const end = q('.dusk');
    end.innerHTML = I('eclipse') + '<span>' + esc(tr('End day')) + '</span>';
    end.disabled = !!Play.busy || Layers.busy; fit();
    turn(Play.busy === 'regent');
    lens();
  }

  // ---- above and below: the button stands over the small map as soon as something under the ice is known ----
  function turned() {
    const b = q('.flip'), l = MapView.l || 0, known = Layers.two && UiLinks.known();
    box.classList.toggle('below', !!l); b.hidden = !known;
    if (!known) return;
    b.innerHTML = I(l ? 'above' : 'below') + '<span>' + esc(tr(l ? 'Look up' : 'Look down')) + '</span>';
    b.setAttribute('aria-label', tr(l ? 'Show the land above' : 'Show the land under the ice'));
    b.disabled = !!Play.busy || Layers.busy;
  }
  function flip() { if (q('.flip').hidden || Play.busy || Layers.busy) return; Layers.swap(); GameEvents.emit('flipped', { l: MapView.l }); }

  addEventListener('resize', () => { if (box && !box.hidden) fit(); });
  // the dock never runs under the end of the day: first the words of plans and tasks go (sign and number stay), then those of the
  // castles, at last a second row
  function fit() {
    const d = q('.dock'), end = q('.dusk'); if (!d.offsetWidth || !end) return;
    const room = end.getBoundingClientRect().left - d.getBoundingClientRect().left - 9;
    d.style.maxWidth = ''; d.classList.remove('tight', 'tiny');
    for (const c of ['tight', 'tiny']) if (d.offsetWidth > room) d.classList.add(c);
    d.style.maxWidth = Math.max(120, Math.floor(room)) + 'px';
  }
  function dock() {
    const plans = Regent.plans().length, tasks = UiTasks.open(), ready = tasks.some((t) => t.state === 'ready'), links = UiLinks.open().length, bare = Play.home().find((c) => CastleAdvice.lead(c));
    q('.dock').innerHTML = Play.mine().map((h) => {
      const part = clamp(h.oil / Math.max(1, h.oilMax), 0, 1);
      return '<button type="button" class="face' + (h.id === Play.sel ? ' on' : '') + (h.offers.length ? ' news' : '') + '" data-hud="hero" data-id="' + h.id + '" style="--oil:' + Math.round(part * 100) + '%" aria-label="' + esc(tr('{name}, oil {n} of {all}', { name: UiParts.name(h), n: Math.floor(h.oil), all: h.oilMax }) + (h.ship ? ', ' + tr('has a ship') : '')) + '">' + UiParts.hero(h.who, 44, 44) + (h.ship ? '<i class="ship">' + I('ship') + '</i>' : '') + '<small>' + Math.floor(h.oil) + '</small></button>';
    }).join('') + (bare ? '<button type="button" class="keep lead" data-hud="tavern" data-id="' + bare.id + '">' + I('heroes') + '<span>' + esc(tr('Hire a hero')) + '</span></button>' : '') + Play.home().map((c) => {
      const b = !c.builtToday && (CastleAdvice.build(c) || CastleAdvice.buy(c)), more = b ? tr('can build') : CastleAdvice.hireAll(c).list.length ? tr('can hire') : '';
      return '<button type="button" class="keep' + (more ? ' can' : '') + '" data-hud="castle" data-id="' + c.id + '" aria-label="' + esc(tr(c.name) + (more ? ': ' + more : '')) + '">' + I('build') + '<span>' + esc(tr(c.name)) + (more ? '<small>' + esc(more) + '</small>' : '') + '</span></button>';
    }).join('') + (plans ? '<button type="button" class="keep plans" data-hud="plans">' + I('plan') + '<span>' + esc(tr('Plans of the Regent')) + '<small>' + plans + '</small></span></button>' : '') +
      (links ? '<button type="button" class="keep links" data-hud="links" aria-label="' + esc(tr('Links between above and below: {n}', { n: links })) + '">' + I('link') + '<span>' + esc(tr('Links')) + '<small>' + links + '</small></span></button>' : '') +
      (tasks.length ? '<button type="button" class="keep tasks' + (ready ? ' can' : '') + '" data-hud="tasks">' + I('task') + '<span>' + esc(tr('Tasks')) + '<small>' + (ready ? esc(trIn('task', 'ready')) : tasks.length) + '</small></span></button>' : '');
    UiParts.paint(q('.dock'));
  }

  // the treaty of a mission with groves, or the city while it is under siege: always in sight, open or as a chip; at sea in the same place the days until the sea falls (ui/sea.js)
  const panel = () => (SiegePanel.on() ? SiegePanel : TreatyPanel);
  function treaty() {
    const el = q('.treaty'), P = panel(), sea = UiSea.chip(), h = P.html() || sea;
    el.hidden = !h; el.classList.toggle('folded', P.folded || !!sea); el.classList.toggle('city', P === SiegePanel);
    el.innerHTML = h; UiParts.paint(el);
  }

  // the chosen way: where to, how long, who stands there
  function card() {
    const w = Play.way, el = q('.way'), h = Play.hero();
    if (Play.aim && !Play.busy) {
      el.hidden = false;
      el.innerHTML = '<div><b>' + esc(tr(SPELLS[Play.aim].name)) + '</b><p>' + esc(tr('Choose the place on the map, up to {n} tiles away.', { n: Math.floor(MapSpells.reach(h)) })) + '</p></div><button type="button" class="round" data-hud="drop" aria-label="' + esc(tr('Not now')) + '">' + I('close') + '</button>';
      apart(false); return;
    }
    el.hidden = !w || !!Play.busy;
    if (el.hidden) { apart(false); return; }
    const c = G.castles.find((k) => k.x === w.x && k.y === w.y && k.l === w.l), o = World.objectAt(w.x, w.y, w.l), foe = w.ends === 'fight' ? UiThing.foe(h, w) : null;
    const other = Play.mine().find((k) => k !== h && k.x === w.x && k.y === w.y && k.l === w.l), thing = foe || c || o;
    const name = foe ? UiThing.name(foe) : other ? UiParts.name(other) : thing ? UiThing.name(thing) : tr('Walk there');
    // not enough oil for one step: nothing to press today, the way waits for the morning
    const spent = w.steps[0].cost > h.oil + 1e-9;
    const days = w.days + (w.steps[0].day ? 0 : 1), time = w.days ? tr('{n} oil, {days} day|{n} oil, {days} days', { count: days, n: Math.ceil(w.cost), days }) : tr('{n} of {all} oil', { n: Math.ceil(w.cost), all: Math.floor(h.oil) });
    el.innerHTML = '<div><b>' + esc(name) + '</b><small>' + I('oil') + esc(time) + '</small>' + (foe ? '<p>' + UiThing.odds(h, foe) + '</p>' : thing ? '<p>' + esc(UiThing.what(thing, h)) + '</p>' : '') + (w.waits !== undefined ? '<p class="ice">' + esc(tr('Waits for the ice, then goes on: day {day}.', { day: G.day + w.waits })) + '</p>' : '') + (w.gate ? '<p class="ice">' + I(w.gate.l ? 'below' : 'above') + esc(UiLinks.through(w.gate)) + '</p>' : '') + UiSea.way(w) + '</div>' +
      (other ? '<button type="button" class="btn" data-hud="choose" data-id="' + other.id + '">' + esc(tr('Choose')) + '</button>' : c && c.side === 'you' ? '<button type="button" class="btn" data-hud="enter" data-id="' + c.id + '">' + esc(tr('Look in')) + '</button>' : '') +
      (spent ? '<span class="rest">' + esc(tr('Goes on tomorrow')) + '</span>' : '<button type="button" class="btn main" data-hud="go">' + esc(tr(foe ? 'Go up to them' : 'Go')) + '</button>') + '<button type="button" class="round" data-hud="drop" aria-label="' + esc(tr('Forget this way')) + '">' + I('close') + '</button>';
    apart(true, w);
  }
  // neither the card nor the hint may lie over the chosen place: a second tap there means "go". The card steps up, the hint away
  function apart(on, w) {
    const el = q('.way'), n = q('.hint'), P = q('.treaty');
    el.classList.remove('high'); n.classList.remove('away'); P.classList.remove('away');
    if (!on || w.l !== MapView.l) return;
    const [x, y] = MapView.toScreen(w.x, w.y), k = TILE * MapView.zoom, at = [[x - k * 0.7, y - k * 1.6, x + k * 0.7, y + k * 0.6]], t = Play.touched;
    if (t) at.push([t[0] - 6, t[1] - 6, t[0] + 6, t[1] + 6]);
    const over = (e) => { const r = e.getBoundingClientRect(); return at.some((p) => p[0] < r.right && p[2] > r.left && p[1] < r.bottom && p[3] > r.top); };
    if (over(el)) el.classList.add('high');
    const c = el.getBoundingClientRect(), i = n.getBoundingClientRect(), cross = c.right > i.left && c.left < i.right && c.bottom > i.top && c.top < i.bottom;
    if (el.classList.contains('high') || (!n.hidden && (cross || over(n)))) n.classList.add('away');
    // the open panel steps aside; the chip stays, but never under the card
    const a = el.getBoundingClientRect(), b = P.getBoundingClientRect();
    if (!P.hidden && (over(P) || (a.right > b.left - 4 && a.bottom > b.top && a.top < b.bottom))) P.classList.add('away');
  }

  // what is under the mouse: one line, the full card opens with the right button
  function hover(hit) {
    const t = box && q('.tip'), o = hit && (World.castle(hit.id) || World.hero(hit.id) || G.objects[hit.id]);
    if (!t) return;
    t.hidden = !o;
    if (o) t.textContent = UiThing.name(o) + ': ' + (o.who ? tr('level {n}', { n: o.level }) : UiThing.what(o, Play.hero()));
  }
  function turn(yes) {
    const t = q('.turn');
    t.hidden = !yes;
    if (yes) t.innerHTML = '<span>' + esc(tr('The Regent moves')) + '</span><button type="button" class="btn" data-hud="skip">' + esc(tr('Skip')) + '</button>';
  }
  function lens() {
    // in the corner of the land the camera cannot go on: the lens steps up, so that nothing lies under it for good
    const m = MapView.cam, z = MapView.zoom, corner = m.x - innerWidth / 2 / z < 40 && m.y + innerHeight / 2 / z > World.h * TILE - 40;
    q('.lens').classList.toggle('up', corner); q('.flip').classList.toggle('up', corner);
    const c = q('.lens canvas'), w = c.clientWidth, k = Math.min(2, window.devicePixelRatio || 1);
    if (!w) return;
    if (c.width !== Math.round(w * k)) c.width = c.height = Math.round(w * k);
    const g = c.getContext('2d');
    g.setTransform(k, 0, 0, k, 0, 0); g.fillStyle = '#20244a'; g.fillRect(0, 0, w, w);
    MapView.minimap(g, w, w);
  }
  // called every frame by game.js: the lens follows the camera, a few times a second
  function frame(now) { if (box && !box.hidden && Play.on && now - miniAt > 160) { miniAt = now; lens(); } }

  return { open, close, refresh, hover, frame, flip, fold() { if (box) q('.tip').hidden = true; }, get box() { return box; } };
})();
