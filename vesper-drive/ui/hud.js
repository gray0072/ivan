'use strict';

// Vesper Drive — what lies over the city while driving: speed, gear, rpm and nitro (a canvas of slanted bars), the minimap painted from
// the city data, the hour and the tide, one goal chip, the race block, big messages, the button of a place. It reads the world and
// changes nothing. HUD.start(world), HUD.frame(world, dt), HUD.stop(); HUD.goal({ text, x, z } | null), HUD.message(text, cls, s);
// HUD.acts are the presses of its buttons (ui/ui.js). Missing parts of the world are simply not shown.

const HUD = (() => {
  const $ = (id) => document.getElementById(id);
  const C = { ink: '#0d1730', dim: 'rgba(157,176,211,.30)', text: '#eaf0fb', soft: '#9db0d3', amber: '#ffb648', sea: '#3fd0b4', red: '#ff6b5e' };
  const FONT = '"Segoe UI", system-ui, Roboto, "Helvetica Neue", Arial, sans-serif';
  const PLACE = { garage: 'home', shop: 'wrench', paint: 'paint', fuel: 'fuel', race: 'flag', view: 'eye', oval: 'flag' };
  let slow = 0, wheelTurn = 0, goal = null, folded = false, at = null, msgT = 0, bigT = 0, nameT = 0, place = 0, near = '';
  const last = {};

  // a text is written only when it has changed
  function put(id, text) { if (last[id] !== text) { last[id] = text; $(id).textContent = text; } }
  function html(id, h) { if (last[id] !== h) { last[id] = h; $(id).innerHTML = h; } }
  function show(id, on) { const k = '?' + id; if (last[k] !== on) { last[k] = on; $(id).hidden = !on; } }

  // ---------- the instrument: 18 bars that grow with the rpm, the speed, the gear, the nitro line ----------
  function gauge(car) {
    const cv = $('hudSpeed');
    if (!cv.clientWidth) return;
    const { ctx, w, h } = fitCanvas(cv), kmh = Math.round(Math.abs(car.speed || 0) * 3.6), N = 18, lean = 0.22, rpm = Utils.clamp(car.rpm || 0, 0, 1);
    ctx.clearRect(0, 0, w, h);
    const base = h * 0.5, step = (w - h * 0.12) / N, bw = step * 0.62;
    for (let i = 0; i < N; i++) {
      const t = (i + 1) / N, bh = h * (0.12 + 0.32 * t * t), x = i * step + 2, on = rpm >= t - 0.5 / N, hot = t > 0.86;
      ctx.fillStyle = on ? (hot ? C.red : C.amber) : hot ? 'rgba(255,107,94,.28)' : C.dim;
      ctx.beginPath(); ctx.moveTo(x, base); ctx.lineTo(x + bw, base); ctx.lineTo(x + bw + bh * lean, base - bh); ctx.lineTo(x + bh * lean, base - bh); ctx.fill();
    }
    ctx.textBaseline = 'alphabetic';
    ctx.shadowColor = 'rgba(8,14,32,.75)'; ctx.shadowBlur = 6;
    ctx.fillStyle = C.text; ctx.textAlign = 'right'; ctx.font = '800 ' + h * 0.44 + 'px ' + FONT;
    ctx.fillText(kmh, w * 0.66, h * 0.88);
    ctx.fillStyle = C.soft; ctx.textAlign = 'left'; ctx.font = '700 ' + Math.max(10, h * 0.115) + 'px ' + FONT;
    ctx.fillText(tr('km/h'), w * 0.685, h * 0.88);
    const g = car.gear, gear = car.build && carVoice(car) === 'electric' && g > 0 ? 'D' : g < 0 ? 'R' : g === 0 ? 'N' : String(g);
    ctx.fillStyle = car.wheels && Save.data.manual && rpm > 0.93 ? C.red : C.sea; ctx.font = '800 ' + h * 0.25 + 'px ' + FONT;
    ctx.fillText(gear, w * 0.69, h * 0.74);
    ctx.shadowBlur = 0;
    // nitro
    const y = h * 0.94, nh = h * 0.05, n = Utils.clamp(car.nitro || 0, 0, 1);
    ctx.fillStyle = C.dim; ctx.fillRect(2, y, w - 6, nh);
    ctx.fillStyle = C.sea; ctx.fillRect(2, y, (w - 6) * n, nh);
  }

  // ---------- the minimap: a painted square of the city around the player, turned under the car ----------
  const tile = { cv: null, x: 0, z: 0, city: null, scale: 0 };
  function paintTile(city, x, z) {
    const M = HUD_NUM.tileM, px = isCoarsePointer ? 900 : 1100, k = px / M, cv = tile.cv || (tile.cv = document.createElement('canvas'));
    if (cv.width !== px) cv.width = cv.height = px;
    const c = cv.getContext('2d');
    Object.assign(tile, { x, z, city, scale: k });
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = '#16244a'; c.fillRect(0, 0, px, px);
    c.setTransform(k, 0, 0, k, px / 2 - x * k, px / 2 - z * k);
    const half = M / 2, out = (p, w) => p.x < x - half - w || p.x > x + half + w || p.z < z - half - w || p.z > z + half + w;
    c.fillStyle = '#1f5a74';
    for (const w of city.water || []) if (w.poly) { c.beginPath(); w.poly.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.fill(); }
    c.fillStyle = '#26365f';
    for (const l of city.lots || []) if (l.poly) { c.beginPath(); l.poly.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.fill(); }
    c.lineCap = c.lineJoin = 'round';
    const roads = (city.roads || []).filter((r) => r.pts && r.pts.some((p) => !out(p, 60)));
    const order = { ground: 0, tunnel: -1, bridge: 1 };
    roads.sort((a, b) => (order[a.level] || 0) - (order[b.level] || 0));
    for (const edge of [true, false]) for (const r of roads) {
      const wide = Math.max(r.width || 8, 9);
      c.lineWidth = wide + (edge ? 7 : 0);
      c.strokeStyle = edge ? '#0d1730' : r.kind === 'motorway' || r.kind === 'ramp' ? '#c9a46a' : r.kind === 'seabed' ? '#5fc7bb' : r.kind === 'dirt' ? '#8f7f6a' : r.level === 'tunnel' ? '#5a6890' : r.kind === 'avenue' ? '#b9c6e6' : '#8ea0c8';
      c.beginPath(); r.pts.forEach((p, i) => (i ? c.lineTo(p.x, p.z) : c.moveTo(p.x, p.z))); c.stroke();
    }
  }
  function minimap(world) {
    const cv = $('hudMap'), car = world.player.car, city = world.city;
    if (!cv.clientWidth || !city || !city.roads) return;
    const { ctx, w, h } = fitCanvas(cv), R = Math.min(w, h) / 2 - 1.5, cx = w / 2, cy = h / 2;
    if (tile.city !== city || !tile.cv || Math.abs(car.x - tile.x) > HUD_NUM.tileM * 0.2 || Math.abs(car.z - tile.z) > HUD_NUM.tileM * 0.2) paintTile(city, car.x, car.z);
    const see = Utils.lerp(HUD_NUM.minimapM, HUD_NUM.minimapFast, Utils.clamp(Math.abs(car.speed || 0) / HUD_NUM.fastAt, 0, 1)), k = R / see, turn = car.a - Math.PI, c = Math.cos(turn), s = Math.sin(turn);
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.clip();
    ctx.fillStyle = '#16244a'; ctx.fillRect(0, 0, w, h);
    ctx.translate(cx, cy); ctx.rotate(turn); ctx.scale(k / tile.scale, k / tile.scale);
    ctx.drawImage(tile.cv, (tile.x - car.x) * tile.scale - tile.cv.width / 2, (tile.z - car.z) * tile.scale - tile.cv.height / 2);
    ctx.restore();
    // a point of the city on the glass; keep = it stays at the edge when it is further away
    const spot = (x, z, keep) => {
      const dx = (x - car.x) * k, dz = (z - car.z) * k; let px = dx * c - dz * s, py = dx * s + dz * c;
      const d = Math.hypot(px, py), lim = R - 8;
      if (d > lim) { if (!keep) return null; px *= lim / d; py *= lim / d; }
      return [cx + px, cy + py];
    };
    const path = world.race ? world.race.path : world.route;
    const pts = path && (path.pts || path);
    if (Array.isArray(pts) && pts.length > 1) {
      ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.clip();
      ctx.strokeStyle = C.amber; ctx.lineWidth = 3.5; ctx.lineJoin = 'round'; ctx.beginPath();
      let pen = false;
      for (const p of pts) { const dx = p.x - car.x, dz = p.z - car.z; if (Math.abs(dx) > see * 1.6 || Math.abs(dz) > see * 1.6) { pen = false; continue; } const X = cx + (dx * c - dz * s) * k, Y = cy + (dx * s + dz * c) * k; if (pen) ctx.lineTo(X, Y); else ctx.moveTo(X, Y); pen = true; }
      ctx.stroke(); ctx.restore();
    }
    if (!world.race) for (const p of city.places || []) {
      const q = spot(p.x, p.z, p.type === 'garage');
      if (!q) continue;
      ctx.fillStyle = C.ink; ctx.beginPath(); ctx.arc(q[0], q[1], 8, 0, 7); ctx.fill();
      Glyph.draw(ctx, PLACE[p.type] || 'star', q[0], q[1], 11, p.type === 'garage' ? C.amber : C.text);
    }
    const others = world.race ? world.race.cars.filter((x) => x.car !== car).map((x) => x.car) : (world.rivals || []).map((r) => r.car || r);
    for (const o of others) { const q = o && spot(o.x, o.z, !!world.race); if (q) { ctx.fillStyle = C.red; ctx.strokeStyle = C.ink; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(q[0], q[1], 4, 0, 7); ctx.fill(); ctx.stroke(); } }
    if (goal && goal.x !== undefined) { const q = spot(goal.x, goal.z, true); ctx.fillStyle = C.amber; ctx.strokeStyle = C.ink; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(q[0], q[1] - 7); ctx.lineTo(q[0] + 7, q[1]); ctx.lineTo(q[0], q[1] + 7); ctx.lineTo(q[0] - 7, q[1]); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    // the player, always looking up; north on the rim
    ctx.fillStyle = C.sea; ctx.strokeStyle = C.ink; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(cx, cy - 9); ctx.lineTo(cx + 6.5, cy + 7); ctx.lineTo(cx, cy + 3.5); ctx.lineTo(cx - 6.5, cy + 7); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(157,176,211,.55)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.stroke();
    const nx = cx + s * (R - 7), ny = cy - c * (R - 7);
    ctx.fillStyle = C.text; ctx.font = '800 10px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.strokeStyle = C.ink; ctx.lineWidth = 3; ctx.strokeText(tr('N'), nx, ny); ctx.fillText(tr('N'), nx, ny);
  }

  // ---------- the slow things: five times a second ----------
  function chips(world) {
    const ck = world.clock || {}, h = ck.hour === undefined ? 12 : ck.hour, tide = world.tide;
    html('hudClock', Glyph.svg(h >= 7 && h < 18 ? 'sun' : (h >= 18 && h < 21) || (h >= 5 && h < 7) ? 'dusk' : 'moon', 18) + '<b>' + UI.clock(h) + '</b>');
    const car = world.player.car, d = typeof City !== 'undefined' && City.districtAt && world.city ? City.districtAt(world.city, car.x, car.z) : null, id = d && d.id ? d.id : d;
    if (id && id !== near) { near = id; district(d.name || (world.city.districts || []).reduce((n, x) => (x.id === id ? x.name : n), '')); }
    show('hudTide', !!tide && !world.race && TIDE_DISTRICTS.includes(near));
    if (tide) {
      const left = tide.next === undefined ? '' : ' · ' + I18N.num(Math.max(0, tide.next), 1) + ' ' + tr('h');
      html('hudTide', Glyph.svg('tide', 18) + '<b>' + esc(tide.open ? tr('Low Road open') : tr('Low Road under water')) + '</b><span>' + left + '</span>');
      $('hudTide').classList.toggle('good', !!tide.open);
    }
    if (goal) {
      const far = goal.x !== undefined ? Math.hypot(goal.x - car.x, goal.z - car.z) : 0;
      put('goalFar', far ? (far >= 1000 ? I18N.num(far / 1000, 1) + ' ' + tr('km') : Math.round(far / 10) * 10 + ' ' + tr('m')) : '');
    }
    show('hudGoal', !!goal && !world.race);
  }

  // ---------- the race ----------
  function raceBlock(world) {
    const r = world.race;
    show('hudRace', !!r);
    if (!r) { place = 0; return; }
    const me = r.cars.find((x) => x.car === world.player.car) || r.cars[0], n = r.cars.length, drift = r.kind === 'drift';
    const alone = n < 2 || r.kind === 'trial';
    show('racePlaceBox', !alone);
    if (!alone) {
      put('racePlace', String(me.place || '–')); put('raceOf', '/' + n);
      if (place && me.place && me.place !== place && r.state === 'run') { const b = $('racePlaceBox'); b.classList.remove('up', 'down'); void b.offsetWidth; b.classList.add(me.place < place ? 'up' : 'down'); }
      place = me.place;
    }
    show('raceLapBox', (r.laps || 1) > 1);
    if ((r.laps || 1) > 1) put('raceLap', Math.min((me.lap || 0) + (r.state === 'done' ? 0 : 1), r.laps) + '/' + r.laps);
    put('raceTime', UI.time(r.state === 'run' || r.state === 'done' ? (me.done && me.time ? me.time : r.t) : 0));
    show('raceScoreBox', drift);
    if (drift) put('raceScore', UI.count(me.score || 0));
  }

  // ---------- messages ----------
  function message(text, cls = '', s = HUD_NUM.message) { nameT = 0; show('hudDistrict', false); put('hudMsg', text); $('hudMsg').className = 'hudMsg ' + cls; last['?hudMsg'] = null; show('hudMsg', true); msgT = s; }
  function big(text, cls = '', s = 0.9) { const b = $('hudBig'); b.textContent = text; b.className = 'hudBig'; void b.offsetWidth; b.className = 'hudBig pop ' + cls; b.hidden = false; bigT = s; msgT = nameT = 0; show('hudMsg', false); show('hudDistrict', false); }
  // one text at a time in the middle: the name of a district gives way to the rest
  function district(name) { if (!name || msgT > 0 || bigT > 0 || Flow.world.race) return; put('hudDistrict', tr(name)); show('hudDistrict', true); nameT = HUD_NUM.district; }

  // the button of a place: what a press does is said on it
  const ACT = { garage: () => tr('Into the garage'), shop: () => tr('Into the shop'), paint: () => tr('Into the paint shop'), race: () => tr('Take part in the race'), view: () => tr('Look around'), fuel: () => tr('Fill up nitro') };
  function atPlace(p) {
    at = p;
    show('actBtn', !!p);
    if (!p) return;
    const key = Input.device === 'touch' ? '' : '<kbd>' + (Input.device === 'pad' ? 'X' : 'Enter') + '</kbd>';
    html('actBtn', Glyph.svg(PLACE[p.type] || 'door', 24) + '<span>' + esc((ACT[p.type] || (() => tr('Go in')))()) + '</span>' + key);
  }
  function drawGoal() {
    if (!goal) return;
    const b = $('hudGoal');
    b.classList.toggle('folded', folded);
    b.setAttribute('aria-expanded', String(!folded));
    $('goalText').textContent = tr(goal.text, goal.params);
  }
  function setGoal(g) { goal = g || null; if (goal) { folded = false; drawGoal(); } else show('hudGoal', false); }

  function frame(world, dt) {
    const car = world.player.car;
    gauge(car);
    if ((wheelTurn ^= 1) || !isCoarsePointer) minimap(world);            // a phone paints the map every other frame
    raceBlock(world);
    if ((slow -= dt) <= 0) { slow = HUD_NUM.slowTick; chips(world); }
    if (msgT > 0 && (msgT -= dt) <= 0) show('hudMsg', false);
    if (bigT > 0 && (bigT -= dt) <= 0) $('hudBig').hidden = true;
    if (nameT > 0 && (nameT -= dt) <= 0) show('hudDistrict', false);
    Dialog.frame(dt, !!world.race && (world.race.state === 'grid' || world.race.state === 'count'));
    Touch.frame(car);
  }
  function start() {
    $('hud').hidden = false; slow = 0; near = ''; place = 0;
    for (const k in last) delete last[k];
    msgT = bigT = nameT = 0;
    for (const id of ['hudMsg', 'hudBig', 'hudDistrict']) $(id).hidden = true;
    drawGoal(); atPlace(at);
  }
  function stop() { $('hud').hidden = true; Dialog.clear(); }
  // a hidden page on a phone gives the memory of the painted map back
  function sleep() { if (tile.cv) { tile.cv.width = tile.cv.height = 0; tile.city = null; } }

  // ---------- the events of the world ----------
  let live = false;
  const on = (name, fn) => Events.on(name, (e) => { if (live) fn(e); });
  on('count', (e) => big(String(e.n), 'n'));
  on('go', () => big(tr('Go!'), 'go', 1.1));
  on('lap', (e) => message(tr('Lap {n}: {time}', { n: e.n, time: UI.time(e.time) }), 'good'));
  on('driftEnd', (e) => { if (e.score >= 100 && e.car && e.car === Flow.player()) message('+' + UI.count(e.score) + ' ' + tr('drift'), 'good', 1.6); });
  on('found', () => message(tr('You found something!'), 'good'));
  on('at', (e) => atPlace(e));
  on('leave', () => atPlace(null));

  return {
    start, stop, frame, sleep, message, big, goal: setGoal, atPlace,
    refresh() { for (const k in last) delete last[k]; near = ''; drawGoal(); atPlace(at); },
    get place() { return at; }, get goalNow() { return goal; },
    get live() { return live; }, set live(v) { live = v; },
    acts: { goal() { folded = !folded; drawGoal(); }, act() { Flow.act(); }, map() { Flow.map(); }, camera() { Flow.camera(); } }
  };
})();
