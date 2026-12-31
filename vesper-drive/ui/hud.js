'use strict';

// Vesper Drive — what lies over the city while driving: speed, gear, rpm and nitro (a canvas of slanted bars), the minimap painted from
// the city data, the hour and the tide, one goal chip, the race block, big messages, the button of a place. It reads the world and
// changes nothing. HUD.start(world), HUD.frame(world, dt), HUD.stop(); HUD.goal({ text, x, z } | null), HUD.message(text, cls, s);
// HUD.acts are the presses of its buttons (ui/ui.js). Missing parts of the world are simply not shown.

const HUD = (() => {
  const $ = (id) => document.getElementById(id);
  const C = { ink: '#0d1730', dim: 'rgba(157,176,211,.30)', text: '#eaf0fb', soft: '#9db0d3', amber: '#ffb648', sea: '#3fd0b4', red: '#ff6b5e' };
  const FONT = '"Segoe UI", system-ui, Roboto, "Helvetica Neue", Arial, sans-serif';
  const PLACE = { rival: 'swords', garage: 'home', shop: 'wrench', paint: 'paint', fuel: 'fuel', race: 'flag', view: 'eye', oval: 'loop', tide: 'tide', job: 'box', find: 'star' };
  let openT = 0, jobs = [], quit = 0, slow = 0, wheelTurn = 0, goal = null, folded = false, at = null, msgT = 0, bigT = 0, nameT = 0, place = 0, near = '', later = null, pinTurn = 0;
  const last = {};

  // a text is written only when it has changed
  function put(id, text) { if (last[id] !== text) { last[id] = text; $(id).textContent = text; } }
  function html(id, h) { if (last[id] !== h) { last[id] = h; $(id).innerHTML = h; } }
  function show(id, on) { const k = '?' + id; if (last[k] !== on) { last[k] = on; $(id).hidden = !on; } }

  // ---------- the instrument: 18 bars that grow with the rpm, the speed, the gear, the nitro line ----------
  function gauge(car, race) {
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
    // a drag race: where the needle belongs at the start and at a change of gear
    if (race && race.kind === 'drag' && (race.state !== 'done')) {
      const D = RACE.drag, [z0, z1] = race.state === 'run' ? D.shift : D.launch, X = (t) => (t * N - 1) * step + 2, y1 = h * 0.045; ctx.fillStyle = C.sea; ctx.fillRect(X(z0) + h * 0.06, base + h * 0.02, X(z1) - X(z0) + bw, y1); if (rpm >= z0 && rpm <= z1) ctx.fillRect(2, 0, w - 6, y1);
    }
    ctx.textBaseline = 'alphabetic';
    ctx.shadowColor = 'rgba(8,14,32,.75)'; ctx.shadowBlur = 6;
    ctx.fillStyle = C.text; ctx.textAlign = 'right'; ctx.font = '800 ' + h * 0.44 + 'px ' + FONT;
    ctx.fillText(kmh, w * 0.66, h * 0.88);
    ctx.fillStyle = C.soft; ctx.textAlign = 'left'; ctx.font = '700 ' + Math.max(10, h * 0.115) + 'px ' + FONT;
    ctx.fillText(tr('km/h'), w * 0.685, h * 0.88);
    const g = car.gear, gear = car.build && carVoice(car) === 'electric' && g > 0 ? 'D' : g < 0 ? 'R' : g === 0 ? 'N' : String(g);
    ctx.fillStyle = (Save.data.manual || (race && race.kind === 'drag')) && rpm > 0.93 ? C.red : C.sea; ctx.font = '800 ' + h * 0.25 + 'px ' + FONT;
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
    const half = M / 2; Plan.paint(c, city, { box: { x0: x - half, x1: x + half, z0: z - half, z1: z + half } });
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
    if (!world.race) for (const p of jobs) { const q = spot(p.x, p.z, false); if (q) { ctx.fillStyle = C.ink; ctx.beginPath(); ctx.arc(q[0], q[1], 8, 0, 7); ctx.fill(); Glyph.draw(ctx, 'box', q[0], q[1], 11, C.sea); } }
    for (const p of Streets.spots(world)) { const q = spot(p.x, p.z, p.keep); if (q) { ctx.fillStyle = C.ink; ctx.beginPath(); ctx.arc(q[0], q[1], 8, 0, 7); ctx.fill(); Glyph.draw(ctx, p.glyph, q[0], q[1], 11, p.color); } }
    const others = world.race ? world.race.cars.filter((x) => x.car !== car).map((x) => x.car) : (world.cruisers || []).filter((q) => q.near && !q.raced).map((q) => q.c);
    for (const o of others) { const q = o && spot(o.x, o.z, !!world.race); if (q) { ctx.fillStyle = C.red; ctx.strokeStyle = C.ink; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(q[0], q[1], 4, 0, 7); ctx.fill(); ctx.stroke(); } }
    if (goal && goal.x !== undefined && !world.race && !(goal.job && goal.job())) { const q = spot(goal.x, goal.z, true); ctx.fillStyle = C.amber; ctx.strokeStyle = C.ink; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(q[0], q[1] - 7); ctx.lineTo(q[0] + 7, q[1]); ctx.lineTo(q[0], q[1] + 7); ctx.lineTo(q[0] - 7, q[1]); ctx.closePath(); ctx.fill(); ctx.stroke(); }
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
    jobs = world.race || Trips.job ? [] : Trips.jobsNow().map(Trips.jobFrom);
    if (goal) {
      const way = goal.x !== undefined ? Guide.ahead(28 + Math.abs(car.speed || 0) * 1.5) : null, far = way ? way.far : goal.x !== undefined ? Math.hypot(goal.x - car.x, goal.z - car.z) : 0, job = goal.job && goal.job();
      put('goalText', job ? job.text : goalWords());
      put('goalFar', job ? job.note : far ? Words.dist(far) : '');
      // the pin is an arrow while there is a way: it points to where the street goes next
      html('goalPin', Glyph.svg(way ? 'way' : 'flag', way ? 30 : 20)); if (way) { const d = way.turn * 57.3; pinTurn += ((d - pinTurn) % 360 + 540) % 360 - 180; $('goalPin').style.transform = 'rotate(' + Math.round(pinTurn) + 'deg)'; } else $('goalPin').style.transform = '';
    }
    show('hudGoal', !!goal && !world.race); show('goalFold', !!goal && !world.race && !folded);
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
    put('raceTime', UI.time(r.state === 'run' || r.state === 'done' || r.state === 'heat' ? (me.done && me.time ? me.time : r.t) : 0));
    show('raceScoreBox', drift);
    if (drift) put('raceScore', UI.count((me.score || 0) + Math.round(me.chain || 0)) + (me.mult > 1 ? ' ×' + me.mult : ''));
    // the mark still in reach, alone against the clock or the points
    const par = r.def && r.def.par, kth = !par ? -1 : drift ? par.map((p, i) => i).reverse().find((i) => me.score < par[i]) : par.findIndex((p) => r.t < p);
    show('raceParBox', !!par && kth !== undefined && kth >= 0); if (par && kth >= 0) html('racePar', '<i class="medal m' + (kth + 1) + '"></i>' + (drift ? UI.count(par[kth]) : UI.time(par[kth], 0)));
    // the way to the other car: seconds in a chase, metres in a duel; the seconds before the race is lost
    const gap = r.gap !== undefined && r.state === 'run'; show('raceGapBox', gap);
    if (gap) { const chase = r.kind === 'chase', max = r.def.lag || RACE.chase.lag; put('raceGap', chase ? Words.secs(r.lag || 0) + ' / ' + I18N.num(max, 1) : (r.gap > 0 ? '+' : '−') + Math.abs(Math.round(r.gap)) + ' ' + tr('m')); $('raceGapBox').classList.toggle('bad', chase ? r.lag > max * RACE.chase.near : r.gap < 0); }
    const left = r.state === 'run' && r.left !== undefined && (r.kind === 'chase' ? me.lostT > 0.3 : r.over > 0); if (left && Math.ceil(r.left) !== quit) { quit = Math.ceil(r.left); if (quit > 0 && (quit <= 5 || quit % 10 === 0)) message(r.kind === 'chase' ? tr('Closer! {n}', { n: quit }) : tr('{n} s until the race ends', { n: quit }), 'bad', 1.1); }
    show('raceBackBox', r.rewinds > 0 && r.state === 'run' && !drift && !gap); put('raceBack', String(r.rewinds));
  }

  // ---------- messages ----------
  // a big word is alone in the middle: a message waits until it is gone
  function message(text, cls = '', s = HUD_NUM.message) { if (bigT > 0) { later = [text, cls, s]; return; } nameT = 0; show('hudDistrict', false); put('hudMsg', text); $('hudMsg').className = 'hudMsg ' + cls; last['?hudMsg'] = null; show('hudMsg', true); msgT = s; }
  function big(text, cls = '', s = 0.9) { const b = $('hudBig'); b.textContent = text; b.className = 'hudBig'; void b.offsetWidth; b.className = 'hudBig pop ' + cls; b.hidden = false; bigT = s; msgT = nameT = 0; show('hudMsg', false); show('hudDistrict', false); }
  // one text at a time in the middle: the name of a district gives way to the rest
  function district(name) { if (!name || msgT > 0 || bigT > 0 || Flow.world.race) return; put('hudDistrict', tr(name)); show('hudDistrict', true); nameT = HUD_NUM.district; }

  // the button of a place: what a press does is said on it
  const ACT = { garage: () => tr('Into the garage'), shop: () => tr('Into the shop'), paint: () => tr('Into the paint shop'), race: () => (Object.keys(Save.data.career.runs).length ? tr('Races of this district') : tr('To your first race')), oval: () => tr('To the oval race'), view: () => tr('Look around'), tide: () => tr('When is the road dry?'), fuel: () => tr('Fill up nitro'), job: () => tr('Look at the job'), find: () => tr('Something is hidden here'), rival: (p) => tr('Race {name}?', { name: tr(p.name) }) };
  function atPlace(p) {
    at = p;
    show('actBtn', !!p);
    if (!p) return;
    const key = Input.device === 'touch' ? '' : '<kbd>' + (Input.device === 'pad' ? 'X' : 'Enter') + '</kbd>';
    html('actBtn', Glyph.svg(PLACE[p.type] || 'door', 24) + '<span>' + esc((ACT[p.type] || (() => tr('Go in')))(p)) + '</span>' + key);
  }
  const goalWords = () => (goal.said ? goal.text : tr(goal.text, goal.params));
  function drawGoal() {
    if (!goal) return;
    const b = $('hudGoal');
    b.classList.toggle('folded', folded);
    b.setAttribute('aria-expanded', String(!folded));
    last.goalText = undefined; put('goalText', (goal.job && goal.job() || { text: goalWords() }).text);
  }
  function setGoal(g) { const new_ = !goal || !g || goal.text !== g.text; goal = g || null; if (goal) { if (new_) { folded = false; openT = HUD_NUM.goalOpen; } drawGoal(); } else show('hudGoal', false); }

  function frame(world, dt) {
    const car = world.player.car;
    gauge(car, world.race);
    if ((wheelTurn ^= 1) || !isCoarsePointer) minimap(world);            // a phone paints the map every other frame
    raceBlock(world);
    if (isCoarsePointer && !folded && !world.race && goal && !(goal.job && goal.job()) && (openT -= dt) <= 0) { folded = true; drawGoal(); }      // on a phone the words go after a while, the arrow and the metres stay
    if ((slow -= dt) <= 0) { slow = HUD_NUM.slowTick; chips(world); }
    if (msgT > 0 && (msgT -= dt) <= 0) show('hudMsg', false);
    if (bigT > 0 && (bigT -= dt) <= 0) { $('hudBig').hidden = true; if (later) { message(...later); later = null; } }
    if (nameT > 0 && (nameT -= dt) <= 0) show('hudDistrict', false);
    Streets.frame(world, dt);
    Dialog.frame(dt, bigT > 0 || (!!world.race && (world.race.state === 'grid' || world.race.state === 'count' || (world.race.state === 'run' && world.race.t < HUD_NUM.radioRace))));      // nobody talks over the count, "Go!" and the first bend
    Touch.frame(car);
  }
  function start() {
    $('hud').hidden = false; slow = 0; near = ''; place = 0;
    for (const k in last) delete last[k];
    msgT = bigT = nameT = 0; later = null;
    for (const id of ['hudMsg', 'hudBig', 'hudDistrict']) $(id).hidden = true;
    drawGoal(); atPlace(at);
  }
  function stop() { $('hud').hidden = true; Dialog.clear(); Streets.clear(); }
  // a hidden page on a phone gives the memory of the painted map back
  function sleep() { if (tile.cv) { tile.cv.width = tile.cv.height = 0; tile.city = null; } }

  // ---------- the events of the world ----------
  let live = false;
  const on = (name, fn) => Events.on(name, (e) => { if (live) fn(e); });
  on('count', (e) => big(String(e.n), 'n'));
  on('go', () => big(tr('Go!'), 'go', 1.1));
  on('lap', (e) => message(tr('Lap {n}: {time}', { n: e.n, time: UI.time(e.time) }), 'good'));
  on('driftEnd', (e) => { if (!Streets.on && !(Flow.world.race && Flow.world.race.kind === 'drift') && e.score >= 100 && e.car && e.car === Flow.player()) message('+' + UI.count(e.score) + ' ' + tr('drift'), 'good', 1.6); });
  on('launch', (e) => { if (e.car === Flow.player()) message([tr('The start was late'), tr('Good start'), tr('Perfect start!')][e.grade], e.grade ? 'good' : 'bad', 1.4); });
  on('shiftGrade', (e) => { if (e.car === Flow.player() && e.grade) message(e.grade > 1 ? tr('Perfect shift!') : tr('Good shift'), 'good', 0.9); });
  on('chain', (e) => { if (e.score >= 60) message(e.lost ? tr('The wall took {n} points', { n: UI.count(e.score) }) : '+' + UI.count(e.score) + (e.mult > 1 ? ' ×' + e.mult : ''), e.lost ? 'bad' : 'good', 1.4); });
  on('wrongWay', (e) => { if (e.on) message(tr('The other way!'), 'bad', 2.4); });
  on('putBack', (e) => { if (e.car === Flow.player()) message(tr('Back on the road'), '', 1.4); });
  on('tide', (e) => { if (near !== 'harbour' && near !== 'coast') return; if (e.state === 'warn') message(tr('The water comes back to the Low Road soon'), 'bad', 3); else if (e.state === 'open') message(tr('The Low Road is dry now'), 'good', 3); });
  // the light of a district: every hour is said as a time of the clock
  on('dark', (e) => {
    const p = { district: tr(DISTRICTS[e.district].name), time: Words.at(Flow.world, e.hours) };
    if (e.state === 'warn') message(tr('Power cut at {time}: {district}', p), 'bad', 4); else if (e.state === 'on') message(tr('No light until {time}: {district}', p), 'bad', 4); else message(tr('The light is back: {district}', p), 'good', 3);
  });
  on('heat', (e) => message((e.win ? tr('Heat {n}: you won', { n: e.n }) : tr('Heat {n}: you lost', { n: e.n })) + ' · ' + e.won + ' : ' + e.lost, e.win ? 'good' : 'bad', 3));
  // a rival of the street: his answer, and when he is gone before the start
  on('hail', (e) => { atPlace(null); message(tr('{name} takes the race. Stay close!', { name: tr(e.name) }), 'good', e.seconds); if (!Dialog.radioOn) Dialog.radio(e.id, e.say.key, e.say.params, { name: e.name }); });
  on('hailOff', (e) => message(tr('{name} is gone', { name: tr(RIVAL_BY_ID[e.id].name) }), '', 2));
  on('at', (e) => atPlace(e));
  on('leave', () => atPlace(null));

  return {
    start, stop, frame, sleep, message, big, goal: setGoal, atPlace,
    refresh() { for (const k in last) delete last[k]; near = ''; Streets.clear(); drawGoal(); atPlace(at); },
    get place() { return at; }, get goalNow() { return goal; },
    get live() { return live; }, set live(v) { live = v; },
    acts: { skipIntro() { Intro.stop(); }, goal() { if (folded) { folded = false; openT = HUD_NUM.goalOpen; drawGoal(); } else if (Trips.job) Flow.map(Trips.job.to ? { x: Trips.job.to.x, z: Trips.job.to.z } : null); else if (Guide.aim) Flow.map({ x: Guide.aim.x, z: Guide.aim.z }); else if (Guide.now) Flow.go(Guide.now.go); }, fold() { folded = true; drawGoal(); }, act() { Flow.act(); }, map() { Flow.map(); }, camera() { Flow.camera(); } }
  };
})();
