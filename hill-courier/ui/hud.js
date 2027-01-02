'use strict';

// Hill Courier — what lies over the driving: energy, heat (only when it matters), the road with the machine and the ghost, the
// condition of every piece of cargo, coins, the time against the star, the pause button, the pedals of a touch screen, one line of
// messages and the first tips. All in one low row at the top, so that the road stays free on a phone in landscape. The numbers are
// written only when they change. Used by game.js: HUD.start(ctx), HUD.frame(run, dt), HUD.stop(), HUD.nudge(cause).

const HUD = (() => {
  const $ = (id) => document.getElementById(id);
  let on = false, C = null, last = {}, cargo = [], back = null, msgT = 0, tipT = 0, tipName = null, flag = 0, beaten = false, warned = false;

  // c: { id, kind: 'delivery' | 'endless' | 'test', track, star (s), ghost }
  function start(run, c) {
    C = c; on = true; last = {}; back = null; tipName = null; flag = Progress.nextFlag(0); beaten = false; warned = false;
    $('hud').hidden = false;
    $('hud').className = 'k-' + c.kind;
    load(run); $('swapBtn').hidden = true;
    $('hudEnergyIcon').innerHTML = Glyph.svg('energy', 22);
    $('hudHeat').firstElementChild.innerHTML = Glyph.svg('heat', 22);
    $('hudCoinIcon').innerHTML = Glyph.svg('coin', 20);
    $('hudClock').innerHTML = Glyph.svg(c.kind === 'endless' ? 'hill' : 'clock', 20);
    $('pauseBtn').innerHTML = Glyph.svg('pause', 26);
    $('pauseBtn').title = tr('Pause'); $('pauseBtn').setAttribute('aria-label', tr('Pause'));
    $('padGas').innerHTML = Glyph.svg('gas', 60); $('padBrake').innerHTML = Glyph.svg('brake', 60); $('padHorn').innerHTML = Glyph.svg('horn', 34);
    $('padHorn').classList.toggle('hush', run.kinds.includes('bear')); if (run.kinds.includes('bear')) $('padHorn').innerHTML += '<b class="zz">z<i>z</i></b>';
    $('padGadget').hidden = !run.build.gadget;
    if (run.build.gadget) $('padGadget').innerHTML = Glyph.svg(run.build.gadget, 34);
    $('testBack').hidden = c.kind !== 'test';
    $('testBack').innerHTML = Glyph.svg('wrench', 22) + '<span>' + esc(tr('Back to the garage')) + '</span>';
    $('hudTimeBox').classList.remove('late');
    message(null); tip(null); nudge(null);
    // the very first start: the gas pedal calls until it is pressed
    $('hud').classList.toggle('known', Object.keys(Save.data.done).length > 0);
    $('hud').classList.toggle('teach', c.kind === 'delivery' && !Save.data.seen['tip.pedals']);
    if (!Save.data.seen['tip.pedals']) $('padGas').innerHTML += '<span class="hand">' + Glyph.svg('hand', 58) + '</span>';
    askTurn();
  }
  // the cargo in the bed, and what stands on the button at a mailbox: the wheels that lie in the bed now
  function load(run) {
    $('hudCargo').innerHTML = run.cargo.map((q) => '<span class="hc" title="' + esc(tr(CARGO_TEXT[q.kind] || q.kind)) + '">' + (q.kind === 'spare' ? Pic.part(run.build.spare, 26) : Pic.cargo(q.kind, 26)) + '<i></i></span>').join('');
    cargo = [...$('hudCargo').children];
    if (run.build.spare) $('swapBtn').innerHTML = Pic.part(run.build.spare, 30) + '<span>' + esc(tr('Change the wheels')) + (Input.touch ? '' : ' (E)') + '</span>';
  }
  const atMailbox = (run) => !!run.build.spare && run.mailbox >= 0 && !run.over && Math.abs(run.car.body.x - run.saved.x) < 6;
  function swapped(run) { for (const k in last) if (/^c\d/.test(k)) delete last[k]; load(run); tipDone('swap'); message(tr('Now: {what}', { what: tr(PART_TEXT[run.build.gear].name) }), 'good'); }
  function stop() { on = false; $('hud').hidden = true; $('turn').hidden = true; }

  function put(id, key, v) { if (last[key] !== v) { last[key] = v; $(id).textContent = v; } }
  function strip(run) {
    const cv = $('hudStrip');
    if (!cv.offsetWidth) return;
    const { ctx, w, h } = fitCanvas(cv), box = { x: 6, y: 2, w: w - 12, h: h - 3 };
    // the road itself is drawn once and kept
    if (!back || back.w !== cv.width || back.h !== cv.height) {
      back = { w: cv.width, h: cv.height, cv: document.createElement('canvas') };
      back.cv.width = cv.width; back.cv.height = cv.height;
      const b = back.cv.getContext('2d'); b.setTransform(ctx.getTransform());
      Strip.road(b, box, C.track, false);
    }
    ctx.clearRect(0, 0, w, h);
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(back.cv, 0, 0); ctx.restore();
    const g = C.ghost && C.ghost[Math.min(C.ghost.length - 1, Math.floor(run.t * 10))];
    const e = run.event, chase = e && e.type !== 'collapse' && (e.state === 'on' || e.type === 'race') && isFinite(e.x) ? { type: e.type, x: e.x } : null;
    Strip.over(ctx, box, C.track, { car: run.car.body.x, ghost: g ? g[0] : null, fail: C.failX, chase });
  }

  // the endless road: the stretch between two flags with the record on it, and the moment when one of them is passed
  function goals(run) {
    const { ctx, w, h } = fitCanvas($('hudStrip')), m = Math.max(0, run.distance), g = C.ghost && C.ghost[Math.min(C.ghost.length - 1, Math.floor(run.t * 10))];
    ctx.clearRect(0, 0, w, h);
    Strip.flags(ctx, { x: 4, y: 0, w: w - 8, h }, { m, best: C.best, ghost: g ? g[0] - C.track.startX : null });
    if (run.over) return;
    if (!beaten && C.best >= 50 && m > C.best) { beaten = true; message(tr('A new record!'), 'record', 2.6); Sound.play('win'); while (flag <= m) flag = Progress.nextFlag(m); return; }
    if (m >= flag) { const at = flag; flag = Progress.nextFlag(m); message(tr('{n} m! Next flag: {m} m', { n: at, m: flag }), 'good', 2.2); Sound.play('mailbox'); }
  }

  let stripT = 0;
  function frame(run, dt) {
    if (!on) return;
    const e = Math.round(run.energy * 100);
    if (last.e !== e) {
      last.e = e;
      $('hudEnergy').style.transform = 'scaleX(' + Math.max(0, Math.min(1, run.energy)) + ')';
      $('hudEnergyBox').classList.toggle('low', run.energy < 0.2);
    }
    const hot = run.heat > 0.4;
    if (last.hot !== hot) { last.hot = hot; $('hudHeat').hidden = !hot; }
    if (hot) { $('hudHeatBar').style.transform = 'scaleX(' + Math.min(1, run.heat).toFixed(2) + ')'; $('hudHeat').classList.toggle('low', run.heat > 0.8); }
    run.cargo.forEach((q, i) => {
      const st = q.lost ? -1 : Math.ceil(q.hp * 20);
      if (!cargo[i] || last['c' + i] === st) return;
      const worse = last['c' + i] !== undefined && st < last['c' + i];
      last['c' + i] = st;
      const el = cargo[i];
      el.className = 'hc' + (q.lost ? ' lost' : q.hp < 0.5 ? ' bad' : q.hp < 0.9 ? ' worn' : '') + (worse ? ' hit' : '');
      el.lastElementChild.style.transform = 'scaleX(' + Math.max(0, q.lost ? 0 : q.hp) + ')';
      if (worse) setTimeout(() => el.classList.remove('hit'), 250);
    });
    put('hudCoins', 'coins', String(Progress.purse(C.kind, run.coins, C.coinValue)));
    if (C.kind === 'delivery') {
      const t = run.endT || run.t, late = t > C.star;              // after the finish the machine rolls on, the clock does not
      put('hudTime', 'time', UI.time(t) + ' / ' + UI.time(C.star));
      if (last.late !== late) { last.late = late; $('hudTimeBox').classList.toggle('late', late); }
    } else if (C.kind === 'endless') put('hudTime', 'time', tr('{n} m', { n: Math.max(0, Math.round(run.distance)) }));
    if ((stripT -= dt) <= 0) { stripT = 0.1; if (C.kind === 'endless') goals(run); else strip(run); }
    if ((cowT -= dt) <= 0) { cowT = 0.2; cows(run); }
    if (last.over !== run.over) { last.over = run.over; $('hud').classList.toggle('done', run.over === 'delivered'); if (run.over) $('turn').hidden = true; }      // delivered: the pedals leave the picture to the village
    const box = atMailbox(run); if (last.box !== box) { last.box = box; $('swapBtn').hidden = !box; if (box) tip('swap', esc(tr('Stop at the mailbox to change the wheels.')), 5); }
    // spare wheels aboard: the word comes while there is still room to stop
    if (run.build.spare && !box && !tipName && !run.over && run.things.some((q) => q.type === 'mailbox' && !q.taken && q.x > run.car.body.x && q.x - run.car.body.x < 26)) tip('swap', esc(tr('Stop at the mailbox to change the wheels.')), 5);
    // a load that hates heat, beside an engine that burns: said when the first damage is done, once a drive
    if (!warned && run.hot > 0 && run.enginePart.fuel && !run.over) { const q = run.cargo.find((c) => CARGO[c.kind].heat && !c.lost && c.hp < 0.97); if (q) { warned = true; message(tr('It is hot here, and the engine burns too. {what} will not like that!', { what: tr(CARGO_TEXT[q.kind]) }), 'bad', 3.4); } }
    if (!$('hudNudge').hidden && (run.over || !run.gained.told)) nudge(null);
    if (msgT > 0 && (msgT -= dt) <= 0) message(null);
    if (tipT > 0 && (tipT -= dt) <= 0) tip(null);
  }

  // a cow ahead: the horn calls, the first time with a word (the sign at the road is easy to miss); not while a bear sleeps in the bed, the
  // horn wakes it: there the horn sleeps too (zz on the button), and a word says what the cow does
  let cowT = 0;
  function cows(run) {
    const x = run.car.body.x, bear = run.kinds.includes('bear'), near = !run.over && (run.things || []).some((q) => q.type === 'cow' && !q.gone && !q.angry && q.x > x && q.x - x < 42);
    if (last.cow === near) return;
    last.cow = near;
    if (bear) { if (near) tip('bear', esc(tr('Hush, no horn! The bear is asleep. The cow will go by itself.')), 5); else if (tipName === 'bear') tipDone('bear'); return; }
    $('padHorn').classList.toggle('call', near);
    if (near) tip('cow', esc(Input.touch ? tr('A cow! Press the horn.') : tr('A cow! Space is the horn.')), 5); else if (tipName === 'cow') tipDone('cow');
  }

  Events.on('bearWakes', () => { if (on && Sounds.on) message(tr('The bear is awake! It jumps about.'), 'bad', 2.4); });

  // one line under the row; a new message replaces the old one
  function message(text, cls = '', s = 1.8) {
    const m = $('hudMsg');
    m.hidden = !text;
    if (!text) { msgT = 0; return; }
    m.textContent = text; m.className = 'hudMsg ' + cls; msgT = s;
  }
  // a tip for the hands, above the pedals; name: shown once in a game, null: hide
  function tip(name, text, s = 6) {
    const t = $('hudTip');
    if (!name) { t.hidden = true; tipT = 0; tipName = null; return; }
    if (Save.data.seen['tip.' + name] || tipName) return;
    tipName = name; tipT = s;
    t.innerHTML = text; t.hidden = false;
  }
  function tipDone(name) {
    if (Save.data.seen['tip.' + name]) return;
    if (name === 'pedals') $('hud').classList.remove('teach');
    Save.data.seen['tip.' + name] = true;
    if (tipName === name) tip(null);
  }
  // it does not get on here: somebody says a word about it, and a way to the garage lies beside it, until it gets farther after all. who: null is the driver
  let nudges = 0;
  function nudge(cause) {
    const el = $('hudNudge'); $('hud').classList.toggle('nudged', !!cause); el.hidden = !cause; if (!cause) return;
    const own = STORY.calls[cause] || STORY.calls.any, any = STORY.calls.any, k = nudges++, c = k % 2 ? any[(k >> 1) % any.length] : own[(k >> 1) % own.length];
    el.innerHTML = (c.who ? Faces.svg(c.who, 40) : Glyph.svg('mail', 34)) + '<p>' + esc(tr(c.text)) + '</p>' + UI.btn('giveUp', tr('Garage') + (Input.touch ? '' : ' (G)'), { glyph: 'wrench' });
  }
  // a phone held upright: a friendly line, the game goes on
  let turnSeen = false;
  function askTurn() {
    const ask = on && !turnSeen && isCoarsePointer && window.innerHeight > window.innerWidth;
    $('turn').hidden = !ask;
    if (ask) { $('turn').innerHTML = '<span>' + esc(tr('Turn the phone: you will see more of the road.')) + '</span><button type="button" class="btn" id="turnOk">' + esc(tr('All right')) + '</button>'; $('turnOk').onclick = () => { turnSeen = true; $('turn').hidden = true; }; }
  }
  return { start, stop, frame, atMailbox, swapped, message, nudge, tip, tipDone, resize() { back = null; stripT = 0; if (on) askTurn(); }, get on() { return on; } };
})();
