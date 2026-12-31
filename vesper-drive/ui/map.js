'use strict';

// Vesper Drive — the big map: the whole city from its data, moved with a finger, the mouse or the arrows, zoomed with two fingers, the wheel or
// + and −; places by kind, open races, jobs, riddles, the tide, the player. A press on a sign opens its card with the way there. The same screen
// draws own routes: 3 to 12 gates on the roads, tried out at once by the rules of the races. data: { aim: { type?, id?, go? } | null, draw }.

(() => {
  const NUM = { min: 0.09, max: 1.6, sheet: 0.34, near: 24, gates: [3, 12], short: 1500, pen: 70 };        // px per m, px per m of the painted city, px, gates, m, m to a crossing
  const view = { x: 0, z: 0, k: 0.2 }, off = {};                                                             // off: groups of signs switched off
  let cv = null, W = 1, H = 1, sheet = null, sheetOf = null, marks = [], pick = null, draw = null, dirty = true, rest = 0, sharp = null, sharpAt = '';
  const world = () => Flow.world, city = () => world().city;
  const X = (x) => W / 2 + (x - view.x) * view.k, Y = (z) => H / 2 + (z - view.z) * view.k, wx = (px) => view.x + (px - W / 2) / view.k, wz = (py) => view.z + (py - H / 2) / view.k;

  // the city is painted once at a middle size; when the map rests, the part in view is painted again, sharp
  function paintSheet() {
    if (sheet && sheetOf === city()) return;
    const S = city().size, k = NUM.sheet; sheetOf = city(); sheet = document.createElement('canvas'); sheet.width = Math.round((S.x1 - S.x0) * k); sheet.height = Math.round((S.z1 - S.z0) * k);
    const c = sheet.getContext('2d'); c.scale(k, k); c.translate(-S.x0, -S.z0); Plan.paint(c, city(), { tint: true, min: 13 });
  }
  function paintSharp(dpr) {
    const key = [view.x.toFixed(1), view.z.toFixed(1), view.k.toFixed(4), W, H].join(); if (sharpAt === key) return true; if (rest < 0.18) return false;
    if (!sharp) sharp = document.createElement('canvas'); if (sharp.width !== cv.width || sharp.height !== cv.height) { sharp.width = cv.width; sharp.height = cv.height; }
    const c = sharp.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#0b1329'; c.fillRect(0, 0, sharp.width, sharp.height); c.setTransform(dpr * view.k, 0, 0, dpr * view.k, dpr * (W / 2 - view.x * view.k), dpr * (H / 2 - view.z * view.k));
    Plan.paint(c, city(), { tint: true, min: Math.max(7, 2.1 / view.k), box: { x0: Math.max(wx(0), city().size.x0), x1: Math.min(wx(W), city().size.x1), z0: Math.max(wz(0), city().size.z0), z1: Math.min(wz(H), city().size.z1) } }); sharpAt = key; return true;
  }
  const text = (c, s, x, y, size, color, w = 800) => { c.font = w + ' ' + size + 'px "Segoe UI", system-ui, Roboto, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 4; c.strokeStyle = 'rgba(13,23,48,.9)'; c.lineJoin = 'round'; c.strokeText(s, x, y); c.fillStyle = color; c.fillText(s, x, y); };
  const COLOR = { race: '#ffb648', work: '#eaf0fb', job: '#3fd0b4', find: '#ff9ac0', dare: '#c9a3ff', sight: '#9db0d3' };

  function paint() {
    const f = fitCanvas(cv), c = f.ctx, dpr = cv.width / f.w; if (f.w !== W || f.h !== H) { W = f.w; H = f.h; }
    const S = city().size; c.fillStyle = '#0b1329'; c.fillRect(0, 0, W, H);
    if (paintSharp(dpr)) { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(sharp, 0, 0); c.restore(); dirty = false; } else { c.drawImage(sheet, X(S.x0), Y(S.z0), (S.x1 - S.x0) * view.k, (S.z1 - S.z0) * view.k); dirty = true; }
    const small = view.k < 0.3, open = Career.open(Save.data);
    for (const d of city().districts) { let x = 0, z = 0; for (const p of d.poly) { x += p[0] / d.poly.length; z += p[1] / d.poly.length; } text(c, tr(d.name), X(x), Y(z), small ? 13 : 17, open.includes(d.id) ? '#d6def2' : '#8291b3'); }
    if (view.k > 0.45) streets(c);
    const way = !draw && world().route; if (way && way.pts.length > 1) { Plan.line(c, way.pts, (p) => X(p.x), (p) => Y(p.z), '#0d1730', 7); Plan.line(c, way.pts, (p) => X(p.x), (p) => Y(p.z), '#ffb648', 3.5); }
    if (draw) route(c); else {
      const L = pick && pick.type === 'route' && Trips.line(Trips.race(pick.id)); if (L) Plan.line(c, L.pts, (p) => X(p.x), (p) => Y(p.z), '#3fd0b4', 4);
      for (const m of marks) if (!off[m.group]) sign(c, m, small); if (pick) sign(c, pick, small, true);
    }
    const me = world().player.car, x = X(me.x), y = Y(me.z); c.save(); c.translate(x, y); c.rotate(Math.PI - me.a); c.fillStyle = '#3fd0b4'; c.strokeStyle = '#0d1730'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -13); c.lineTo(9, 10); c.lineTo(0, 5); c.lineTo(-9, 10); c.closePath(); c.fill(); c.stroke(); c.restore();
  }
  // only the streets the riddles speak of have names on the map
  let named = null;
  function streets(c) {
    if (!named) { const riddles = Object.values(HIDES).map((h) => h.riddle).join(' '); named = []; for (const r of city().roads) if (r.name && r.length > 90 && riddles.includes(r.name) && !named.some((n) => n.name === r.name && Math.hypot(n.x - r.pts[0].x, n.z - r.pts[0].z) < 700)) { const p = r.pts[r.pts.length >> 1]; named.push({ name: r.name, x: p.x, z: p.z }); } }
    for (const n of named) text(c, tr(n.name), X(n.x), Y(n.z), 13, '#ffe3b4', 600);
  }
  function sign(c, m, small, on) {
    const x = X(m.x), y = Y(m.z), r = (on ? 15 : small ? 10 : 13) + (m.big ? 4 : 0); if (x < -60 || y < -60 || x > W + 60 || y > H + 60) return;
    if (m.r) { c.globalAlpha = on ? 0.4 : 0.2; c.fillStyle = COLOR.find; c.beginPath(); c.arc(x, y, Math.max(r, m.r * view.k), 0, 7); c.fill(); c.globalAlpha = 1; }
    c.globalAlpha = m.dim ? 0.5 : 1; Plan.dot(c, x, y, r, COLOR[m.group] || '#eaf0fb', m.dim ? 'lock' : m.glyph); if (m.crown) Plan.dot(c, x + r * 0.95, y - r * 0.95, r * 0.62, '#ffe08a', 'crown'); if (on) { c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.beginPath(); c.arc(x, y, r + 4, 0, 7); c.stroke(); } c.globalAlpha = 1;
  }

  // ---------- the hand on the map ----------
  const fingers = new Map(); let moved = 0, pinch = 0;
  function clampView() { const S = city().size; view.k = Utils.clamp(view.k, Math.max(NUM.min, Math.min(W / (S.x1 - S.x0), H / (S.z1 - S.z0))), NUM.max); view.x = Utils.clamp(view.x, S.x0, S.x1); view.z = Utils.clamp(view.z, S.z0, S.z1); dirty = true; rest = 0; }
  function zoom(f, px = W / 2, py = H / 2) { const x = wx(px), z = wz(py); view.k *= f; clampView(); view.x = x - (px - W / 2) / view.k; view.z = z - (py - H / 2) / view.k; clampView(); }
  function hands() {
    const pos = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const gap = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
    cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); fingers.set(e.pointerId, pos(e)); if (fingers.size === 1) moved = 0; else { pinch = gap(); moved = 99; } });
    cv.addEventListener('pointermove', (e) => {
      const was = fingers.get(e.pointerId); if (!was) return; const p = pos(e); fingers.set(e.pointerId, p);
      if (fingers.size === 1) { moved += Math.hypot(p[0] - was[0], p[1] - was[1]); if (moved > 7) { view.x -= (p[0] - was[0]) / view.k; view.z -= (p[1] - was[1]) / view.k; clampView(); } }
      else if (fingers.size === 2) { const g = gap(), [a, b] = [...fingers.values()]; if (pinch > 5) zoom(g / pinch, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); pinch = g; }
    });
    const up = (e) => { const p = fingers.get(e.pointerId); fingers.delete(e.pointerId); if (p && e.type === 'pointerup' && !fingers.size && moved <= 7) tapAt(p[0], p[1]); };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', (e) => { e.preventDefault(); const p = pos(e); zoom(Math.exp(-e.deltaY * 0.0014), p[0], p[1]); }, { passive: false });
  }
  function tapAt(px, py) {
    Audio.play('tick');
    if (draw) { addGate(wx(px), wz(py)); return; }
    let best = null, bd = NUM.near; for (const m of marks) { if (off[m.group]) continue; const d = Math.hypot(X(m.x) - px, Y(m.z) - py); if (d < bd) { bd = d; best = m; } }
    pick = best || point(wx(px), wz(py)); UI.refresh(true);
  }
  // any place on a road can be a goal
  function point(x, z) { const n = City.nearestRoad(city(), x, z, null); if (n.road < 0 || n.dist > 80) return null; const p = City.at(city(), n.road, n.s, 0); return { type: 'point', id: 'point', x: p.x, z: p.z, glyph: 'star', group: 'sight', name: tr('A place on the road') }; }

  // ---------- own routes ----------
  function addGate(x, z) {
    if (draw.gates.length >= NUM.gates[1]) { UI.toast(tr('At most {n} gates', { n: NUM.gates[1] }), 'warn'); return; }
    let best = null, bd = NUM.pen; for (const n of city().nodes) { if (n.kind !== 'cross' || !n.roads.some((k) => ['avenue', 'street', 'lane', 'dirt'].includes(city().roads[k].kind))) continue; const d = Math.hypot(n.x - x, n.z - z); if (d < bd) { bd = d; best = n; } }
    if (!best) { UI.toast(tr('Put the gate on a crossing of two streets'), 'warn'); return; }
    if (draw.gates.includes(best.id)) { UI.toast(tr('There is a gate already'), 'warn'); return; }
    draw.gates.push(best.id); tryRoute(); UI.refresh(true);
  }
  function tryRoute() {
    draw.line = null; draw.error = null; if (draw.gates.length < NUM.gates[0]) return;
    const L = Trips.line({ id: 'draft', gates: draw.gates.slice(), laps: 1 }); if (!L) { draw.error = tr('No road between these gates. Remove the last one'); return; }
    draw.line = L; draw.laps = L.length < NUM.short ? 2 : 1;
  }
  function route(c) {
    const N = (id) => city().nodes.find((n) => n.id === id);
    if (draw.line) { Plan.line(c, draw.line.pts, (p) => X(p.x), (p) => Y(p.z), '#0d1730', 9); Plan.line(c, draw.line.pts, (p) => X(p.x), (p) => Y(p.z), '#ffb648', 4.5); Plan.arrows(c, draw.line.pts, (p) => X(p.x), (p) => Y(p.z), 80, '#fff'); }
    draw.gates.forEach((id, i) => { const n = N(id); c.fillStyle = '#3fd0b4'; c.strokeStyle = '#0d1730'; c.lineWidth = 2; c.beginPath(); c.arc(X(n.x), Y(n.z), 12, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#06231d'; c.font = '800 13px "Segoe UI", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(i + 1, X(n.x), Y(n.z) + 0.5); });
  }
  function saveRoute() {
    const s = Save.data, box = document.getElementById('routeName'), name = ((box && box.value) || '').trim().slice(0, 24) || tr('My street {n}', { n: s.routes.length + 1 }), first = city().nodes.find((n) => n.id === draw.gates[0]), open = Career.open(s), d = City.districtAt(city(), first.x, first.z);
    s.routes.push({ name, gates: draw.gates, wins: 0, laps: draw.laps, district: open.includes(d) ? d : open[0] }); Save.write(); draw = null; marks = Trips.marks(); pick = marks.find((m) => m.id === 'route-' + (s.routes.length - 1)) || null; UI.toast(tr('Your route is on the map')); UI.refresh(true);
  }

  // ---------- the card beside the map ----------
  const far = (m) => { const c = world().player.car; return Words.dist(Math.hypot(m.x - c.x, m.z - c.z)); };
  const wayBtn = (go) => UI.btn('way', Guide.aim && pick && Guide.aim.x === pick.x && Guide.aim.z === pick.z ? tr('The way is shown') : tr('Show the way'), { cls: go ? 'go' : '', def: go, glyph: 'next' });
  function card() {
    const s = Save.data, m = pick, head = (t, sub) => '<h3>' + t + '</h3>' + (sub ? '<p class="note">' + sub + '</p>' : '');
    if (!m) {
      const g = Guide.now || Guide.next(), p = Guide.spotOf(g.go), call = s.board.calls[0];
      return '<p class="cap">' + tr('Next') + '</p><p class="lead">' + esc(Words.say(g)) + '</p>' + (p ? '<p class="note">' + far(p) + '</p>' : '') + UI.btn('goto', tr('Take me there'), { cls: 'go', def: true, arg: JSON.stringify(g.go), glyph: 'next' }) + (call && g.kind !== 'call' ? UI.btn('goto', tr('Asks for a duel: {name}', { name: esc(tr(RIVAL_BY_ID[call.id].name)) }), { arg: JSON.stringify({ to: 'call', id: call.id }), glyph: 'swords' }) : '') + Words.aim();
    }
    if (m.type === 'lap') return Words.aim();
    const at = '<p class="note">' + far(m) + '</p>';
    if (m.type === 'race') {
      const d = m.id.slice(5), ok = Career.district(s, d), n = Trips.races(d).length;
      if (!ok.ok) return head(m.name, tr(DISTRICTS[d].name)) + Words.refusal(ok);
      return head(m.name, tr('{n} races in {district}', { n, district: tr(DISTRICTS[d].name) })) + at + (Trips.known(d) ? UI.btn('races', tr('To the races'), { cls: 'go', def: true, arg: d, glyph: 'flag' }) : '') + wayBtn(!Trips.known(d)) + (Trips.known(d) ? '' : '<p class="note">' + tr('Stop there once, then you can start its races from the map') + '</p>');
    }
    if (m.type === 'route') { const i = +m.id.slice(6), r = s.routes[i], w = r.wins || 0; return head(esc(r.name), w >= CAREER.route.wins ? tr('This street carries your name') : tr('Wins: {n} of {m} until the street gets its name', { n: w, m: CAREER.route.wins })) + UI.btn('ownRace', tr('Call the rivals'), { cls: 'go', def: true, arg: m.id, glyph: 'flag' }) + UI.btn('dropRoute', tr('Take the route away'), { cls: 'plain', arg: String(i), spend: true }); }
    if (m.type === 'job') { const j = Career.jobs(s)[m.id], I = Trips.jobInfo(j); return head(m.name, esc(Words.say(Career.jobText(j)))) + '<p>' + UI.credits(j.pay) + (I.time ? ' · ' + UI.time(I.time, 0) : '') + '</p>' + at + wayBtn(true); }
    if (m.type === 'find') { const f = Career.item(m.id); return head(m.name, tr('Somewhere in the circle, off the road')) + '<p class="riddle">' + esc(tr(HIDES[m.id].riddle)) + '</p><p class="note">' + tr('Can be found {when}', { when: tr(WHEN_NAMES[f.when]) }) + '</p>' + wayBtn(true); }
    if (m.type === 'dare') {
      const d = Dares.get(city(), m.id), q = Dares.state(s, d), S = Dares.set(s, city(), d.district);
      return head(m.name, esc(Streets.roadName(d)) + ' · ' + tr(DISTRICTS[d.district].name)) + '<table class="tab">' + d.marks.map((v, i) => '<tr class="' + (q.mark > i ? 'good' : '') + '"><td><i class="medal m' + (3 - i) + '"></i></td><td>' + Streets.value(d, v) + '</td><td>' + (q.mark > i ? Glyph.svg('check', 16) : '') + '</td></tr>').join('') + '</table><p>' + (q.best ? tr('Your best: {value}', { value: Streets.value(d, q.best) }) : tr('You have not tried it yet')) + '</p><p class="note">' + (S.done ? tr('The signs of this district wear your colour') : tr('Dares with a mark in this district: {n} of {m}', { n: S.n, m: S.of })) + '</p>' + at + wayBtn(true);
    }
    if (m.type === 'tide') return head(m.name) + tide() + at + wayBtn(true);
    const WHAT = { garage: tr('Parts, look, tuning, cars. Here you can wait for another hour'), shop: tr('Parts and cars'), paint: tr('Paint, patterns, lights'), fuel: tr('Fills the nitro'), view: tr('A view over the city'), oval: tr('A closed track beside the Ironworks') };
    return head(m.name, WHAT[m.type] || '') + at + wayBtn(true);
  }
  function tide() {
    const T = world().tide, a = world().clock, out = []; let last = T.open;
    for (let h = 0.1; h < 26 && out.length < 3; h += 0.1) { const t = a.hour + h, o = World.tideAt(a.day + Math.floor(t / 24), t % 24) < WORLD.tide.open; if (o !== last) { out.push([o, t]); last = o; } }
    return '<p class="tideNow ' + (T.open ? 'good' : 'bad') + '">' + Glyph.svg('tide', 18) + (T.open ? tr('Low Road open') : tr('Low Road under water')) + '</p><table class="tab">' + out.map(([o, t]) => '<tr><td>' + UI.clock(t) + '</td><td>' + (o ? tr('opens') : tr('the water comes')) + '</td></tr>').join('') + '</table>';
  }
  function editor() {
    const n = draw.gates.length, [lo, hi] = NUM.gates;
    return '<h3>' + tr('Your own route') + '</h3><p class="' + (draw.error ? 'bad' : 'note') + '">' + (draw.error || (n < lo ? tr('Press on crossings: {n} more gates', { n: lo - n }) : tr('Gates: {n} of {m}', { n, m: hi }))) + '</p>' + (draw.line ? '<p class="lead">' + (draw.laps > 1 ? draw.laps + ' × ' : '') + Words.dist(draw.line.length) + '</p><input id="routeName" type="text" maxlength="24" autocomplete="off" placeholder="' + esc(tr('Name of the street')) + '" value="' + esc(draw.name || '') + '">' : '') +
      '<div class="stack">' + (draw.line ? UI.btn('keepRoute', tr('Keep it'), { cls: 'go', glyph: 'check' }) : '') + UI.btn('undo', tr('Take one back'), { glyph: 'rewind', off: !n }) + UI.btn('noDraw', tr('Stop drawing'), { cls: 'plain' }) + '</div>';
  }
  const GROUPS = () => [['race', 'flag', tr('Races')], ['work', 'wrench', tr('Garage, shops')], ['job', 'box', tr('Jobs')], ['find', 'star', tr('Riddles')], ['dare', 'slide', tr('Dares')]];
  const mayDraw = () => Object.values(Save.data.career.wins).some((n) => n > 0) && Save.data.routes.length < 12;

  UI.define('map', {
    html(data) {
      if (data && !data.seen) {                                          // the first look: the player, or what is aimed at
        data.seen = true; marks = Trips.marks(); draw = null; pick = null; const c = world().player.car, a = data.aim; let p = null;
        if (a) { p = a.x !== undefined ? a : Guide.spotOf(a); if (p) pick = marks.find((m) => Math.hypot(m.x - p.x, m.z - p.z) < 1 || m.id === a.id) || null; if (pick) off[pick.group] = false; }
        view.x = p ? p.x : c.x; view.z = p ? p.z : c.z; view.k = p ? 0.34 : 0.28;
      }
      const have = new Set(marks.map((m) => m.group)), T = world().tide;
      return '<div class="mapPage"><canvas id="bigMap"></canvas><div class="mapTop">' + UI.btn('close', '', { glyph: 'back', title: tr('Drive on'), cls: 'solid' }) + (draw ? '' : GROUPS().filter(([g]) => have.has(g)).map(([g, i, t]) => '<button type="button" class="filter" data-act="filter" data-arg="' + g + '" aria-pressed="' + !off[g] + '" title="' + t + '" aria-label="' + t + '">' + Glyph.svg(i, 18) + '<span>' + t + '</span></button>').join('')) +
        '<span class="grow"></span><span class="chip">' + Glyph.svg('tide', 18) + '<b>' + (T.open ? tr('Low Road: dry until {time}', { time: Words.at(world(), T.next) }) : tr('Low Road: dry from {time}', { time: Words.at(world(), T.next) })) + '</b></span></div><aside class="mapCard scroll">' + (draw ? editor() : card()) + '</aside>' +
        '<div class="mapTools">' + UI.btn('in', '', { glyph: 'plus', title: tr('Closer'), cls: 'solid' }) + UI.btn('out', '', { glyph: 'minus', title: tr('Further away'), cls: 'solid' }) + UI.btn('me', '', { glyph: 'here', title: tr('To my car'), cls: 'solid' }) + (draw || !mayDraw() ? '' : UI.btn('draw', tr('Draw a route'), { glyph: 'pen', cls: 'solid' })) + UI.btn('board', tr('The Board'), { glyph: 'board', cls: 'solid' }) + '</div></div>';
    },
    after(root) { cv = root.querySelector('#bigMap'); W = cv.clientWidth; H = cv.clientHeight; paintSheet(); fingers.clear(); hands(); clampView(); rest = 1; paint(); const i = root.querySelector('#routeName'); if (i) i.addEventListener('input', () => { draw.name = i.value; }); },
    acts: {
      filter(g) { off[g] = !off[g]; if (pick && off[pick.group]) pick = null; UI.refresh(true); }, in() { zoom(1.5); }, out() { zoom(1 / 1.5); }, me() { const c = world().player.car; view.x = c.x; view.z = c.z; clampView(); },
      way() { Guide.go({ x: pick.x, z: pick.z, name: pick.name }); Flow.drive(); }, goto(a) { const g = JSON.parse(a), p = Guide.spotOf(g); if (p && !['race', 'leader', 'call', 'lap'].includes(g.to)) { Guide.go({ x: p.x, z: p.z, name: Words.say(Guide.next()) }); Flow.drive(); } else Flow.go(g); },
      races(d) { Flow.open('card', { district: d }); }, ownRace(id) { Flow.open('card', { race: id }); }, board() { Flow.open('board'); }, career() { Flow.open('career'); },
      dropRoute(i) { UI.confirm(tr('Take this route away? Its wins go with it.'), tr('Take it away'), () => { Save.data.routes.splice(+i, 1); Save.write(); marks = Trips.marks(); pick = null; UI.refresh(); }); },
      draw() { draw = { gates: [], line: null, error: null, laps: 1, name: '' }; pick = null; UI.refresh(true); }, undo() { draw.gates.pop(); tryRoute(); UI.refresh(true); }, noDraw() { draw = null; UI.refresh(true); }, keepRoute() { saveRoute(); }
    },
    key(e) {
      const step = 90 / view.k, m = { KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1] }[e.code];
      if (m) { view.x += m[0] * step; view.z += m[1] * step; clampView(); return true; }
      if (['Equal', 'NumpadAdd'].includes(e.code)) { zoom(1.3); return true; } if (['Minus', 'NumpadSubtract'].includes(e.code)) { zoom(1 / 1.3); return true; }
      if (e.code === 'KeyM') { Flow.back(); return true; } return false;
    },
    frame(dt) { rest += dt; if (dirty && cv && cv.isConnected) paint(); },
    leave() { draw = null; if (isCoarsePointer) { if (sheet) sheet.width = sheet.height = 0; if (sharp) sharp.width = sharp.height = 0; sheet = sharp = null; sharpAt = ''; } },
    back() { if (draw) { draw = null; UI.refresh(true); } else Flow.back(); },
    // for the checks: where a sign stands on the glass, in CSS pixels
    spot(id) { const m = marks.find((q) => q.id === id), r = cv.getBoundingClientRect(); return m ? [X(m.x) + r.left, Y(m.z) + r.top] : null; }, get view() { return view; }, get draft() { return draw; }
  });
})();
