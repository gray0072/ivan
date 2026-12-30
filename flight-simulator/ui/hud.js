'use strict';

// ============================================================
// Aeropilot — everything over the flight: hearts and boost, what to
// do now, the marker to the goal, the crosshair and the lock frame,
// hints, happy words, the landing helper, the search needle, the
// round buttons and the joystick of a touch screen. HUD.update(dt)
// once a frame writes only what has changed.
// ============================================================

const HUD = (() => {
  const root = document.getElementById('hud'), $ = {};
  const add = (key, spec, ...kids) => { $[key] = h(spec, ...kids); return $[key]; };

  // ---------- the elements ----------
  root.append(
    add('lock', 'div.lock', h('i'), h('i'), h('i'), h('i'), add('lockHp', 'span.lockHp', add('lockBar', 'b'))),
    add('cross', 'div.cross'),
    add('mark', 'div.mark', add('markPoint', 'i'), add('markText', 'span')),
    add('hurt', 'div.hurt'),
    h('div.left', add('pause', 'button.round.pause', { onclick: () => Flow.pause(), 'aria-label': 'Pause' }, pic(Art.pause())),
      h('div', add('hearts', 'div.hearts'), h('div.boostBar', pic(Art.boost()), h('div', add('boost', 'i'))))),
    h('div.mid', add('task', 'div.task', add('taskSign', 'span.taskSign'), add('taskText', 'span.taskText'), add('taskDots', 'span.dots'), add('course', 'span.course', add('rival', 'i.rival'), add('me', 'i.me')), add('gauge', 'span.gauge', add('gaugeFill', 'i')))), Radio.box,
    h('div.right', add('clock', 'div.clock'), add('score', 'div.score'), add('combo', 'div.combo')),
    h('div.words', add('big', 'div.bigWord')),
    h('div.foot', add('hint', 'div.hint'), add('signal', 'div.signal', h('div.dial', add('needle', 'i')), h('div.bars', [1, 2, 3, 4, 5].map(() => h('i')))),
      add('land', 'div.land', h('div.lineBar', add('landZone', 'u'), add('landDot', 'i')), h('div.sinkBar', add('sinkZone', 'u'), add('sinkDot', 'i')), add('landText', 'span')),
      add('meters', 'div.meters', add('alt', 'span'), add('speed', 'span'))),
    add('joy', 'div.joy', add('knob', 'i')), add('joyHome', 'div.joyHome', pic('<svg viewBox="0 0 48 48"><path d="M24 5l6 7H18zM24 43l6-7H18zM5 24l7-6v12zM43 24l-7-6v12z" fill="currentColor"/></svg>')),
    add('action', 'button.round.action', { 'aria-label': 'Action' }), add('boostBtn', 'button.round.boostBtn', { 'aria-label': 'Boost' }, pic(Art.boost())));
  const floats = Array.from({ length: 6 }, () => { const el = h('span.float'); root.appendChild(el); return el; });
  Input.holdButton($.boostBtn, 'boost');
  Input.actionButton($.action);

  // ---------- writing only what changed ----------
  const was = new Map();
  function text(el, s) { if (was.get(el) !== s) { was.set(el, s); el.textContent = s; } }
  function on(el, yes) { if (el.on !== yes) { el.on = yes; el.classList.toggle('on', yes); } }
  function put(el, x, y, more) { el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)${more || ''}`; }

  // ---------- the hint: a control explained now ----------
  // teach: its keys, what the thumb does, and when it has been done. The first time a touch screen gets the thumb's
  // words, after that the step's own
  const TEACH = {
    turn: { keys: ['←', '→'], thumb: 'side', touch: () => tr('Slide your left thumb sideways to turn'), done: () => Math.abs(CTRL.turn) > 0.3 },
    climb: { keys: ['↑', '↓'], thumb: 'up', touch: () => tr('Slide your left thumb up to climb, down to descend'), done: () => Math.abs(CTRL.climb) > 0.3 },
    boost: { keys: ['Shift'], at: 'boostBtn', touch: () => tr('Hold the arrow button to boost'), done: () => P.boosting },
    fire: { keys: ['Space'], thumb: 'fire', touch: () => tr('Hold the right side of the screen to fire'), done: () => CTRL.fire },
    drop: { keys: ['E'], at: 'action', touch: () => (G.dropKind === 'raft' ? tr('Tap the round button to drop') : tr('Is the ring green? Tap the round button!')), done: () => dropped },
    pour: { keys: ['E'], at: 'action', touch: () => tr('Is the ring green? Tap the round button!'), done: () => dropped }
  };
  const taught = new Set();
  let hint = null, hintT = 0, hintDone = 0, dropped = false, again = null;
  const hints = [];
  function showHint(it) {
    hint = it; hintT = 0; hintDone = 0;
    // the action is explained only while its button is there
    const known = TEACH[it.teach], T = it.T = known && known.at === 'action' && !$.action.on ? null : known, touch = Input.touch, first = !!T && !taught.has(it.teach);
    const sign = !T ? null : !touch ? h('span.keys', T.keys.map((k) => h('kbd', k === 'Space' ? tr('Space') : k))) : T.thumb ? h('i.thumb.' + T.thumb) : pic(T.at === 'boostBtn' ? Art.boost() : Art.drop());
    $.hint.replaceChildren(...[sign, h('span', touch && first ? T.touch() : it.text)].filter(Boolean));
    $.hint.className = 'hint on';
    if (T) taught.add(it.teach);
    for (const k of ['boostBtn', 'action']) $[k].classList.toggle('look', !!(T && T.at === k));
  }
  function hideHint() {
    if (hint) $.hint.className = 'hint';
    hint = null;
    for (const k of ['boostBtn', 'action']) $[k].classList.remove('look');
  }
  function updateHint(dt) {
    if (again && again.it.T.done()) again = null;
    if (!hint) {
      if (P.state !== 'fly') return;
      if (hints.length) showHint(hints.shift());
      else if (again && (again.s -= dt) <= 0) { const it = again.it; again = null; showHint(it); }
      return;
    }
    hintT += dt;
    const T = hint.T;
    if (T && T.done()) hintDone += dt;
    if (hintT < HINT_MIN_S || (hintDone < HINT_DONE_S && hintT < HINT_S)) return;
    if (T && !hintDone && !hint.twice) again = { s: HINT_AGAIN_S, it: Object.assign(hint, { twice: true }) };
    hideHint();
  }

  // ---------- happy words ----------
  // one line under the goal bar, over the sky the player flies into; two at once come one after the other
  let bigT = 0;
  const words = [];
  function showWord({ s, cls }) {
    $.big.className = 'bigWord';
    void $.big.offsetWidth;                         // the animation starts again
    $.big.textContent = s;
    $.big.style.fontSize = Math.min(cls === 'small' ? 1.5 : 2, 40 / s.length).toFixed(2) + 'em';
    $.big.className = 'bigWord on ' + (cls || '');
    bigT = BIG_WORD_S;
  }
  function big(s, cls) { if (words.length > 1) words.shift(); words.push({ s, cls }); }
  // what must not wait: the count of a race, a crash
  function bigNow(s, cls) { words.length = 0; showWord({ s, cls }); }
  function updateWords(dt) {
    if (bigT > 0 && (bigT -= dt) <= 0) $.big.className = 'bigWord';
    if (words.length && bigT < BIG_WORD_S - BIG_WORD_MIN_S) showWord(words.shift());
  }
  const ahead = () => { const f = Plane.forward(); return { x: P.x + f.x * 300, y: P.y + f.y * 300, z: P.z + f.z * 300 }; };
  let floatAt = 0;
  function float(s, p, cls) {
    const at = Scene3D.project ? Scene3D.project(p.x, p.y, p.z) : null;
    if (!at || !at.front) return;
    const el = floats[floatAt++ % floats.length];
    el.className = 'float';
    el.textContent = s;
    el.style.left = clamp(at.x, 30, innerWidth - 60) + 'px'; el.style.top = clamp(at.y - 30, 60, innerHeight - 40) + 'px';
    void el.offsetWidth;
    el.className = 'float on ' + (cls || '');
  }

  // ---------- the marker to the goal ----------
  const far = (d) => (d < 1000 ? tr('{n} m', { n: Math.round(d / 10) * 10 }) : tr('{n} km', { n: (d / 1000).toLocaleString(lang, { maximumFractionDigits: 1, minimumFractionDigits: 1 }) }));
  let markX = 0, markY = 0;
  function marker(n, dt) {
    const show = !!n && !!Scene3D.project && P.state !== 'crashed';
    on($.mark, show);
    if (!show) return;
    const W = innerWidth, H = innerHeight, at = Scene3D.project(n.x, n.y, n.z), mx = W * 0.1, my = H * 0.2;
    const seen = at.front && at.x > mx && at.x < W - mx && at.y > my && at.y < H - my * 1.1;
    $.mark.classList.toggle('edge', !seen);
    let x = at.x, y = at.y, turn = 0;
    if (!seen) {
      // off the screen: an arrow on an ellipse round the middle, towards where to turn
      const side = angDiff(headingTo(P.x, P.z, n.x, n.z), P.heading), up = Math.atan2(n.y - P.y, Math.max(1, Math.hypot(n.x - P.x, n.z - P.z))) - P.pitch;
      const a = Math.atan2(-up * 1.2, Math.abs(side) > 0.15 ? side : side * 0.4);
      x = W / 2 + Math.cos(a) * W * 0.34; y = H * 0.5 + Math.sin(a) * H * 0.24; turn = a;
    }
    // glides from one goal to the next
    const k = ease(seen ? 30 : 9, dt);
    markX += (x - markX) * k; markY += (y - markY) * k;
    put($.mark, markX, markY);
    $.markPoint.style.transform = seen ? '' : `rotate(${turn.toFixed(2)}rad)`;
    text($.markText, far(dist3(n, P)));
  }

  // ---------- the crosshair, the lock (the drop's ring is drawn by render/models3d.js) ----------
  function sights() {
    const flying = P.state === 'fly' && !!Scene3D.project, guns = flying && !G.noGuns;
    on($.cross, guns);
    if (guns) {
      const f = Plane.forward(), at = Scene3D.project(P.x + f.x * 700, P.y + f.y * 700, P.z + f.z * 700);
      put($.cross, at.x, at.y);
    }
    const t = guns ? P.lock : null, at = t && !t.dead ? Scene3D.project(t.x, t.y, t.z) : null, seen = !!at && at.front;
    on($.lock, seen);
    if (seen) {
      const size = clamp(t.r * 2.6 * innerHeight * 0.74 / Math.max(20, dist3(t, P)), 26, innerHeight * 0.5);
      put($.lock, at.x, at.y);
      $.lock.style.setProperty('--size', size.toFixed(0) + 'px');
      on($.lockHp, t.hpMax > 1);
      if (t.hpMax > 1) $.lockBar.style.width = Math.max(0, t.hp / t.hpMax * 100).toFixed(0) + '%';
    }
  }

  // ---------- the landing helper ----------
  let sinkT = 0;
  // over the runway or behind its beginning, in line with it: no marker any more, it would point back
  function overRunway(n) {
    const f = G.landField && AIRFIELDS[G.landField];
    if (!f || !n || n.kind !== 'runway') return false;
    const l = Plane.line(f);
    return P.state === 'ground' ? P.field === f : Math.abs(l.along) < RUNWAY_LEN / 2 && Math.abs(l.off) < RUNWAY_WID * 1.5 && Math.abs(l.turn) < 0.7;
  }
  function landing(n, dt) {
    const f = G.landField && AIRFIELDS[G.landField];
    const near = !!f && P.state === 'fly' && !!n && n.kind === 'runway' && Math.hypot(f.x - P.x, f.z - P.z) < LAND_HELP_DIST;
    on($.land, near);
    if (!near) return;
    const l = Plane.line(f), sink = -P.vy, above = P.y - f.elev, good = LAND_GRADES.good;
    $.landDot.style.left = (50 + clamp(l.off / LAND_HELP_OFF, -1, 1) * 50).toFixed(1) + '%';
    $.sinkDot.style.top = (clamp(sink / LAND_HELP_SINK, 0, 1) * 100).toFixed(1) + '%';
    // judged by where the plane is in a moment: who is on the way back to the line hears nothing
    const soon = l.off - Math.sin(l.turn) * P.speed * LAND_SOON_S, offLine = Math.abs(l.off) > good.off && Math.abs(soon) > good.off;
    sinkT = sink > good.sink && above < 90 ? sinkT + dt : 0;
    const fast = sinkT > 0 && (above < 30 || sinkT > LAND_SINK_S), over = overRunway(n) && Math.abs(l.off) < RUNWAY_WID / 2, short = l.along < -RUNWAY_LEN / 2;
    $.landDot.className = offLine ? 'bad' : ''; $.sinkDot.className = fast ? 'bad' : '';
    text($.landText, fast ? tr('Gently, pull up!') : offLine ? (soon > 0 ? '← ' + tr('to the left') : tr('to the right') + ' →') : above < 10 && short ? tr('A little higher') : above > 12 || !over ? tr('Good, come down') : tr('Touch down!'));
  }

  // ---------- the rest ----------
  // what to do now, one line: the whole sentence when it is new, on the ground and when there is nothing to count;
  // then its sign and the count
  let taskKey = '', taskT = 0;
  function task(p, dt) {
    on($.task, !!p);
    if (!p) { for (const k of ['clock', 'signal']) on($[k], false); return; }
    const names = {};
    for (const [k, v] of Object.entries(p.params || {})) names[k] = typeof v === 'string' ? tr(v) : v;
    const key = G.stepIndex + p.text;
    if (key !== taskKey) { taskKey = key; taskT = 0; } else if (P.state === 'fly') taskT += dt;
    if (was.get(task) !== p.n) { was.set(task, p.n); taskT = Math.min(taskT, TASK_S); }
    if (taskT > TASK_AGAIN_S) taskT = 0;
    const race = p.rival !== undefined, counted = !race && p.n !== undefined, dry = p.action === 'pour' && !p.fill;
    const whole = taskT < TASK_S || P.state !== 'fly' || dry || !(race || counted || names.field);
    const dots = !whole && counted && p.of > 1 && p.of <= 8 ? p.n + '/' + p.of : '';
    const s = whole ? tr(p.text, Object.assign({}, p, names)) : race ? '' : counted ? (p.of ? p.n + '/' + p.of : String(p.n)) : names.field;
    if (was.get($.taskText) !== s) $.taskText.style.fontSize = Math.min(1, 36 / Math.max(1, s.length)).toFixed(2) + 'em';
    text($.taskText, s);
    const sign = Art.task(dry ? 'water' : G.step ? G.step.type : '');
    if (was.get($.taskSign) !== sign) { was.set($.taskSign, sign); $.taskSign.replaceChildren(pic(sign)); }
    if (was.get($.taskDots) !== dots) {
      was.set($.taskDots, dots);
      $.taskDots.replaceChildren(...(dots ? Array.from({ length: p.of }, (_, i) => h('i' + (i < p.n ? '.on' : ''))) : []));
    }
    // the race: two dots on the way to the finish
    on($.course, race && !whole);
    if (race) { $.me.style.left = (p.me * 100).toFixed(1) + '%'; $.rival.style.left = (p.rival * 100).toFixed(1) + '%'; }
    // a bar: the friend's health (green) or the enemy's (red), how much the searchlights have noticed
    const gauge = p.bar ? p.bar.v : p.alert > 0 ? p.alert : null;
    on($.gauge, gauge !== null && !whole);
    if (gauge !== null) { $.gaugeFill.style.width = (clamp(gauge, 0, 1) * 100).toFixed(0) + '%'; $.gauge.classList.toggle('bad', !p.bar || !!G.step && G.step.type === 'boss'); }
    const timed = p.timeLeft !== undefined && p.timeLeft !== null;
    on($.clock, timed);
    if (timed) { text($.clock, Words.clock(p.timeLeft)); $.clock.classList.toggle('low', p.timeLeft < TIME_LOW_S); }
    // the search: the needle shows where, the bars how near
    const sig = p.signal !== undefined && p.signal !== null;
    on($.signal, sig);
    if (sig) {
      on($.needle, p.bearing !== null && p.bearing !== undefined);
      $.needle.style.transform = `rotate(${(p.bearing || 0).toFixed(2)}rad)`;
      $.signal.querySelectorAll('.bars i').forEach((b, i) => b.classList.toggle('on', p.signal > (i + 0.4) / 5));
    }
  }
  // the action button: what it lets go now; the water shows how full the tank is
  const ACTION = { water: () => [Art.water(), tr('Pour')], raft: () => [Art.raft(), tr('Raft')], parcel: () => [Art.drop(), tr('Drop')] };
  function actionKind(p) {
    if (!p || !p.action) return '';
    return p.action === 'pour' ? 'water' : p.signal !== undefined || G.dropKind === 'raft' ? 'raft' : 'parcel';
  }

  function update(dt) {
    updateWords(dt);
    // after the last landing the radio still ends its story (ui/flow.js waits for it)
    if (G.mode === 'play' || G.mode === 'over') Radio.update(dt);
    document.body.classList.toggle('watching', G.mode === 'over' || !!G.show);
    if (G.mode !== 'play') return;
    const p = Mission.progress(), n = Mission.nav();
    task(p, dt);
    marker(overRunway(n) ? null : n, dt);
    sights();
    landing(n, dt);
    const hearts = P.hp + '/' + P.hpMax;
    if (was.get($.hearts) !== hearts) {
      was.set($.hearts, hearts);
      $.hearts.replaceChildren(...Array.from({ length: P.hpMax }, (_, i) => pic(Art.heart(), i < P.hp ? 'on' : '')));
      $.hearts.classList.toggle('low', P.hp <= 1);
      $.hearts.classList.toggle('many', P.hpMax > 6);
    }
    // never quite 1: the browser prepares the drawing of a scaled bar once, for a third of a second, and that must not be at the first boost
    $.boost.style.transform = `scaleX(${Math.min(0.995, P.boost).toFixed(3)})`;
    $.boostBtn.style.setProperty('--fill', (P.boost * 100).toFixed(0) + '%');
    on($.meters, P.state !== 'ground');
    text($.alt, tr('{n} m', { n: Math.max(0, Math.round((P.y - PLANE_CLEAR - Math.max(0, Terrain.height(P.x, P.z))) / 5) * 5) }));
    text($.speed, tr('{n} km/h', { n: Math.round(P.speed * 3.6 / 5) * 5 }));
    on($.score, G.score > 0);
    text($.score, String(G.score));
    on($.combo, G.combo >= COMBO_SHOWN);
    text($.combo, '×' + G.combo);
    // the buttons and the joystick of a touch screen; the action's sign on a keyboard too
    const kind = actionKind(p);
    on($.action, !!kind);
    if (kind && was.get($.action) !== kind + lang) {
      was.set($.action, kind + lang);
      const [sign, word] = (ACTION[kind] || ACTION.parcel)();
      $.action.replaceChildren(pic(sign), h('span', Input.touch ? word : 'E'));
    }
    $.action.classList.toggle('now', !!kind && Models3D.aimed);
    if (kind) $.action.style.setProperty('--fill', (p.fill === undefined ? 100 : p.fill * 100).toFixed(0) + '%');
    const j = Input.joy, held = j.id !== null;
    on($.joy, held);
    if (held) {
      const dx = j.x - j.x0, dy = j.y - j.y0, d = Math.hypot(dx, dy), k = d > JOY_R ? JOY_R / d : 1;
      put($.joy, j.x0, j.y0);
      put($.knob, dx * k, dy * k);
    }
    on($.joyHome, Input.touch && !held && !Settings.is('tilt'));
    updateHint(dt);
  }

  function reset() {
    hints.length = words.length = 0;
    again = null; taskKey = '';
    hideHint();
    Radio.clear();
    bigT = 0;
    $.big.className = 'bigWord';
    markX = innerWidth / 2; markY = innerHeight / 2;
    for (const k of ['mark', 'lock', 'cross', 'land', 'signal', 'clock', 'action', 'joy', 'score', 'combo', 'task']) on($[k], false);
  }

  // ---------- the events ----------
  const ev = (name, fn) => GameEvents.on(name, fn);
  ev('hint', ({ text: s, teach }) => {
    const known = teach || (/^[^:]*: ← →$/.test(s) ? 'turn' : /^[^:]*: ↑ ↓$/.test(s) ? 'climb' : null);
    if (hint && hint.teach === known && hint.text === tr(s)) return;       // it is on the screen already
    hints.push({ text: tr(s), teach: known });
  });
  ev('stepStart', () => { dropped = false; again = null; hints.length = 0; if (hint && hint.T) hideHint(); });
  ev('drop', () => { dropped = true; });
  ev('touchdown', ({ grade }) => { if (grade === 'perfect') big(tr('Perfect landing!'), 'gold'); else if (grade === 'good') big(tr('Good landing!')); else big(tr('Bumpy, but down!')); });
  ev('pop', ({ target, points, combo }) => float('+' + points, target, target.kind === 'gold' ? 'gold' : combo >= 3 ? 'hot' : ''));
  ev('ring', ({ n, of, center }) => { if (n === of && of > 2) { if (G.step && (G.step.type === 'rings' || G.step.type === 'escort')) big(tr('All rings!')); } else if (center) big(tr('Right in the middle! {n}', { n: G.stats.centers || 1 }), 'small'); });
  ev('dropHit', (e) => { if (e.grade === 'bull') big(tr("Bull's-eye!"), 'gold'); else big(tr('Good drop!')); });
  ev('dropMiss', () => big(tr('Missed. Come round again!'), 'small'));
  ev('scoopFull', () => big(tr('The tank is full!')));
  ev('fireWet', () => big(tr('It is smaller! Once more!'), 'small'));
  ev('pourMiss', () => big(tr('Missed. Come round again!'), 'small'));
  ev('fireOut', ({ left }) => big(left ? tr('The fire is out!') : tr('All fires are out!'), left ? '' : 'gold'));
  ev('group', ({ chain, points }) => { if (chain) big(tr('In one go! +{n}', { n: points }), 'gold'); });
  ev('bagCatch', () => big(tr('Caught!')));
  ev('raceCount', ({ n }) => bigNow(String(n)));
  ev('raceGo', () => bigNow(tr('Go!'), 'gold'));
  ev('raceEnd', ({ won }) => { if (won) big(tr('You won!'), 'gold'); else big(tr('So close! Once more!')); });
  ev('feather', ({ paints }) => big(paints && paints[0] ? tr('New paint: {name}!', { name: tr(paints[0].title) }) : tr('A golden feather!'), 'gold'));
  ev('takeoff', () => { if (G.stepIndex > 0) big(tr('And up again!'), 'small'); });
  ev('crash', ({ water }) => { hideHint(); bigNow(water ? tr('Splash!') : tr('Ouch!')); });
  ev('damage', () => { $.hurt.className = 'hurt'; void $.hurt.offsetWidth; $.hurt.className = 'hurt on'; });
  ev('nearMiss', ({ points }) => float('+' + points, ahead(), 'hot'));
  ev('alarm', () => big(tr('They have seen you!')));
  ev('alarmOver', () => big(tr('You shook them off!'), 'small'));
  ev('boatFound', () => big(tr('A boat! There it is!'), 'small'));
  ev('boatSaved', () => big(tr('Saved!'), 'gold'));
  ev('friendHit', () => big(tr('They hit the balloon!'), 'small'));
  ev('bossPart', ({ left }) => big(left ? tr('Hit! {n} left', { n: left }) : tr('That was the last one!'), left ? '' : 'gold'));
  ev('hook', ({ n, of }) => big(tr('Hooked! {n} of {of}', { n, of }), n === of ? 'gold' : ''));
  ev('boltWarn', ({ on: here }) => { if (here) big(tr('Lightning! Turn away!'), 'small'); });
  ev('gust', () => big(tr('Hold on, a gust!'), 'small'));
  ev('endlessLeg', ({ points }) => big(tr('Delivered! +{n}', { n: points }), 'gold'));
  ev('dayStamp', ({ paints }) => { big(tr('The stamp of the day is yours!'), 'gold'); if (paints[0]) big(tr('New paint: {name}!', { name: tr(paints[0].title) }), 'gold'); });
  ev('endlessTime', ({ s: n }) => float(tr('+{n} s', { n }), ahead(), 'gold'));
  ev('lang', () => was.clear());

  return { update, reset, big, show(yes) { document.body.classList.toggle('flying', yes); }, telegram: (m) => Radio.telegram(m) };
})();
