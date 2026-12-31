'use strict';

// Vesper Drive — the garage: parts with their effect before and after, the look, the tuning with the dyno, the cars, the time of the day. The car
// stands between the list and the card. Nothing is bought by looking: a choice is only tried on (the car shown is a copy) until the button with
// the price is pressed. data: { tab, focus } or a place of the city { id, type }. Rules: sim/career.js. The room: ui/stage.js.

(() => {
  let tab = 'parts', sel = 'engine', want = null, carSel = null;
  const save = () => Save.data, mine = () => Career.car(save());
  const copy = (b) => JSON.parse(JSON.stringify(b));
  const TABS = () => [['parts', 'wrench', tr('Parts')], ['look', 'paint', tr('Look')], ['mine', 'star', tr('My car')], ['tune', 'gear', tr('Tuning')], ['cars', 'home', tr('Cars')], ['time', 'clock', tr('Wait')]];
  const LOOKS = () => [...LOOK_IDS.map((id) => [id, tr(LOOK[id].name)]), ['paint', tr('Paint')], ['colour', tr('Colour')], ['twotone', tr('Second colour')], ['pattern', tr('Pattern')], ['patternColor', tr('Colour of the pattern')], ['glow', tr('Underglow')], ['lamp', tr('Lamp colour')], ['tint', tr('Dark windows')]];

  // ---------- trying on ----------
  function value(b, what) { const k = b.look; return PARTS[what] ? b.parts[what] : what.startsWith('kind:') ? b.kind[what.slice(5)] : what === 'paint' ? k.paint.kind : what === 'colour' ? k.paint.a : what === 'twotone' ? k.paint.b : k[what]; }
  function put(b, what, v) { const k = b.look; if (PARTS[what]) b.parts[what] = v; else if (what.startsWith('kind:')) b.kind[what.slice(5)] = v; else if (what === 'paint') k.paint.kind = v; else if (what === 'colour') k.paint.a = v; else if (what === 'twotone') k.paint.b = v; else k[what] = v; return b; }
  const tried = () => (tab === 'cars' && carSel && carSel.id ? Build.default(carSel.id) : tab === 'cars' && carSel ? save().cars[carSel.i] : want ? put(copy(mine()), want.what, want.v) : tab === 'mine' ? LiveryTab.tried(mine()) : mine());
  function choose(what) { sel = what; want = null; if (tab === 'parts') { const l = mine().parts[what]; if (l < 3) want = { what, v: l + 1 }; } }

  // a part is bought: its next level, or, while that one is locked, the part that is worth the most now
  function nextPart() { choose(sel); const a = Career.advice(save()); if (a && (!want || !Career.canFit(save(), want.what, want.v).ok)) choose(a.what); }

  // ---------- before and after ----------
  // [label, value, worst, best, digits, unit]; a bar is longer when the car is better, also where less is more
  const FIG = () => [[tr('Strength'), (s) => s.rating, 100, 1000, 0, ''], [tr('Power'), (s) => s.power, 40, 420, 0, tr('kW')], [tr('Top speed'), (s) => s.top, 150, 330, 0, tr('km/h')], ['0–100', (s) => s.t100, 13, 2.6, 1, tr('s')], ['100–0', (s) => s.brake100, 46, 26, 1, tr('m')], [tr('Grip'), (s) => s.grip, 0.9, 1.6, 2, 'g'], [tr('Nitro'), (s) => s.nitro.push * s.nitro.time, 4, 26, 1, ''], [tr('Lamps reach'), (s) => s.lamps, 30, 115, 0, tr('m')]];
  function bar([label, get, lo, hi, digits, unit], a, b) {
    const x = get(a), y = get(b), f = (v) => Utils.clamp((v - lo) / (hi - lo), 0.02, 1) * 100, p = f(x), q = f(y), up = q >= p, num = (v) => I18N.num(v, digits), same = num(x) === num(y);
    return '<div class="fig"><span>' + label + '</span><i class="barB"><u style="--from:0%;--to:' + Math.min(p, q).toFixed(1) + '%"></u>' + (same ? '' : '<u class="' + (up ? 'up' : 'down') + '" style="--from:' + Math.min(p, q).toFixed(1) + '%;--to:' + Math.max(p, q).toFixed(1) + '%"></u>') + '</i><b>' + num(y) + ' ' + unit + (same ? '' : ' <em class="' + (up ? 'good' : 'bad') + '">' + (y > x ? '+' : '−') + I18N.num(Math.abs(y - x), digits) + '</em>') + '</b></div>';
  }
  // only what changes, the strength always
  function figures(a, b, all) { return '<div class="figs">' + FIG().filter((f, i) => all || !i || I18N.num(f[1](a), f[4]) !== I18N.num(f[1](b), f[4])).slice(0, all ? 8 : 5).map((f) => bar(f, a, b)).join('') + '</div>'; }

  // what the change is worth on the road, in seconds
  function lap(a, b) {
    const s = Words.lapGain(a.car, a.parts, b.parts); if (s === null) return '';
    return '<p class="lapGain ' + (s > 0 ? 'good' : 'bad') + '">' + Glyph.svg('clock', 18) + (s > 0 ? tr('about {n} s faster in a lap', { n: I18N.num(s, 1) }) : tr('about {n} s slower in a lap', { n: I18N.num(-s, 1) })) + '</p>';
  }

  // the one button of the card: buy, fit for nothing, or why not
  function deal(what, v, done) {
    const now = value(mine(), what) === v;
    if (now) return '<p class="fitted">' + Glyph.svg('check', 18) + done + '</p>';
    const can = Career.canFit(save(), what, v);
    if (!can.ok) return Words.refusal(can);
    return UI.btn('buy', can.price ? tr('Buy') + ' · ' + UI.credits(can.price) : tr('Fit it: already yours'), { cls: 'go big wide', spend: true, glyph: can.price ? 'box' : 'check' });
  }

  // ---------- the tabs: [the list on the left, the card on the right] ----------
  const pips = (l) => '<span class="pips">' + [1, 2, 3].map((i) => '<i class="' + (i <= l ? 'on' : '') + '"></i>').join('') + '</span>';
  function parts() {
    const b = mine(), adv = Career.advice(save()), l = b.parts[sel], P = Words.part(sel, b.car), v = want && want.what === sel ? want.v : l, a = Career.stats(b), n = Career.stats(tried()), kinds = KINDS[sel];
    const left = PART_IDS.map((id) => '<button type="button" class="item' + (id === sel ? ' on' : '') + '" data-act="sel" data-arg="' + id + '"><span>' + Words.part(id, b.car).name + (adv && adv.what === id ? ' <i class="best">' + Glyph.svg('star', 15) + '</i>' : '') + '</span>' + pips(b.parts[id]) + '</button>').join('');
    const right = '<h3>' + P.name + (adv && adv.what === sel ? ' <small class="good">' + tr('the most for its price') + '</small>' : '') + '</h3><p class="note">' + P.text + '</p>' + UI.seg('level', [0, 1, 2, 3].map((i) => [i, String(i)]), v, tr('Level')) + '<p><b>' + P.level(v) + '</b></p>' + lap(b, tried()) + figures(a, n) +
      (kinds && l === 3 ? '<div class="kinds">' + Object.keys(kinds).map((k) => '<button type="button" class="kind' + ((want && want.what === 'kind:' + sel ? want.v : b.kind[sel]) === k ? ' on' : '') + '" data-act="kind" data-arg="' + k + '"><b>' + tr(kinds[k].name) + '</b><small>' + tr(kinds[k].text) + '</small></button>').join('') + '</div>' : '');
    return [left, right, want && want.what.startsWith('kind:') ? deal(want.what, want.v, tr('Fitted')) : deal(sel, v, l === 3 ? tr('The best there is') : tr('Fitted')) + (want && v > l && !Flow.world.race && !Trips.job ? UI.btn('tryOut', tr('Try it on the road'), { cls: 'plain wide', glyph: 'play' }) : '')];
  }
  const swatch = (hex, name, on, off) => '<button type="button" class="swatch' + (on ? ' on' : '') + '" data-act="try" data-arg="' + (hex || '') + '" title="' + esc(name) + '" aria-label="' + esc(name) + '" style="--c:' + (hex || 'transparent') + '">' + (off ? Glyph.svg('lock', 16) : hex ? '' : Glyph.svg('close', 18)) + '</button>';
  function look() {
    const b = mine(), v = want && want.what === sel ? want.v : value(b, sel), style = Build.style(b), has = (id) => { const x = value(b, id); return id === 'paint' ? x !== 'gloss' : id === 'colour' ? false : id === 'lamp' ? x !== LAMP_COLOURS[0].hex : !!x; };
    const left = LOOKS().filter(([id]) => id !== 'patternColor' || (want && want.what === 'pattern' ? want.v : b.look.pattern)).map(([id, name]) => '<button type="button" class="item' + (id === sel ? ' on' : '') + '" data-act="sel" data-arg="' + id + '"><span>' + name + '</span>' + (has(id) ? Glyph.svg('check', 16) : '') + '</button>').join('');
    let choice = '', name = '';
    const words = (list, now) => '<div class="kinds two">' + list.map(([k, t]) => '<button type="button" class="kind' + (String(now) === String(k) ? ' on' : '') + '" data-act="try" data-arg="' + k + '"><b>' + t + '</b></button>').join('') + '</div>';
    if (LOOK[sel]) choice = words(LOOK[sel].items.map((x, i) => [i, tr(x.name)]), v);
    else if (sel === 'paint') choice = words(Object.keys(PAINT_KINDS).map((k) => [k, tr(PAINT_KINDS[k].name)]), v);
    else if (sel === 'pattern') choice = words([['', tr('None')], ...PATTERNS.map((p) => [p.id, tr(p.name)])], v || '');
    else if (sel === 'tint') choice = words([[0, tr('Clear')], [1, tr('Smoke')], [2, tr('Dark')]], v);
    else {
      const list = sel === 'glow' ? [null, ...GLOW.colours].map((h) => [h, h ? '' : tr('None')]) : sel === 'lamp' ? LAMP_COLOURS.map((c) => [c.hex, '']) : (sel === 'colour' ? [] : [[null, tr('None')]]).filter(() => sel === 'twotone').concat(PAINTS.map((p) => [p.hex, tr(p.name), p.style > style]));
      choice = '<div class="swatches">' + list.map(([h, t, off]) => swatch(h, t, (v || null) === h, off)).join('') + '</div>'; const p = PAINTS.find((x) => x.hex === v); name = p && sel !== 'glow' ? '<p><b>' + tr(p.name) + '</b></p>' : '';
    }
    const s1 = Build.style(tried());
    return [left, '<h3>' + (LOOKS().find((x) => x[0] === sel) || ['', ''])[1] + '</h3>' + choice + name + '<p class="note">' + tr('Style of the car: {n}', { n: s1 }) + (s1 !== style ? ' <em class="' + (s1 > style ? 'good' : 'bad') + '">' + (s1 > style ? '+' : '−') + Math.abs(s1 - style) + '</em>' : '') + '. ' + tr('Style opens more colours, it does not change the speed') + '</p>', deal(sel, v, tr('On the car'))];
  }
  function my() { const [card, foot] = LiveryTab.card(); return [LiveryTab.list(), card, foot]; }
  function tune() {
    const b = mine(), st = Career.stats(b);
    const left = '<div class="sliders">' + Object.keys(TUNE).filter((k) => k !== 'gear' || CARS[b.car].curve !== 'electric').map((k) => '<label><span><b>' + tr(TUNE[k].name) + '</b></span><input type="range" min="-1" max="1" step="0.1" value="' + (b.tune[k] || 0) + '" data-tune="' + k + '" aria-label="' + tr(TUNE[k].name) + '"><small><i>' + tr(TUNE[k].low) + '</i><i>' + tr(TUNE[k].high) + '</i></small></label>').join('') + '</div>';
    return [left, '<h3>' + tr('Power test') + '</h3><canvas class="dyno"></canvas><div class="nums4"></div><p class="note">' + tr('Tuning is free. Try it, then drive.') + '</p>', UI.btn('reset', tr('All to the middle'), { glyph: 'rewind' }), st];
  }
  function cars() {
    const s = save(), own = s.cars.map((b, i) => ({ i, b })), shop = CAR_IDS.filter((id) => !CARS[id].story && !s.cars.some((b) => b.car === id)), ready = shop.filter((id) => Career.leaders(s) >= CAR_SHOP[id]), later = shop.filter((id) => !ready.includes(id));
    if (!carSel) carSel = { i: s.now };
    const row = (b, arg, on, more) => '<button type="button" class="item carItem' + (on ? ' on' : '') + '" data-act="car" data-arg="' + arg + '">' + CarArt.html(b, 'mini') + '<span>' + esc(CARS[b.car].name) + '<small>' + more + '</small></span></button>';
    const left = '<p class="cap">' + tr('Yours') + '</p>' + own.map(({ i, b }) => row(b, i, carSel.i === i, (i === s.now ? tr('in use') : tr('Strength') + ' ' + Career.rating(b)) + ' · ' + Build.percent(b) + ' %')).join('') + (ready.length ? '<p class="cap">' + tr('For sale') + '</p>' + ready.map((id) => row(Build.default(id), id, carSel.id === id, UI.credits(CARS[id].price))).join('') : '') +
      (later.length ? '<p class="note">' + tr('Later: {names}', { names: later.slice(0, 3).map((id) => CARS[id].name).join(', ') }) + '</p>' : '');
    const id = carSel.id || s.cars[carSel.i].car, goal = Career.carGoal(s, id), C = CARS[id], b = carSel.id ? Build.default(id) : s.cars[carSel.i], head = '<h3>' + esc(C.name) + ' <small>' + tr(C.kind) + '</small></h3><p class="note">' + tr(C.text) + '</p><p class="carGoal' + (goal.done ? ' good' : '') + '">' + Glyph.svg('star', 18) + (goal.done ? tr('The goal of this car is reached') : Words.carGoal(goal)) + '</p>' + figures(Career.stats(mine()), Career.stats(b), true);
    let foot;
    if (carSel.id) {
      const can = Career.canBuyCar(s, id), swap = Career.canBuyCar(s, id, true), story = CARS[mine().car].story;
      foot = (can.ok ? UI.btn('buyCar', tr('Buy') + ' · ' + UI.credits(can.price), { cls: 'go big wide', spend: true, glyph: 'box' }) : '') + (swap.ok && !story ? UI.btn('swapCar', tr('Swap the {car}', { car: esc(CARS[mine().car].name) }) + ' · ' + UI.credits(swap.price), { cls: can.ok ? 'wide' : 'go wide', spend: true, glyph: 'swap' }) : '') || Words.refusal(story ? can : swap);
    } else {
      const sell = Career.canSell(s, carSel.i);
      foot = (carSel.i === s.now ? '<p class="fitted">' + Glyph.svg('check', 18) + tr('This car is in use') + '</p>' : UI.btn('use', tr('Drive this one'), { cls: 'go big wide', glyph: 'play' })) + (sell.ok ? UI.btn('sell', tr('Sell') + ' · ' + UI.credits(sell.price), { cls: 'plain', spend: true }) : '');
    }
    return [left, head, foot];
  }
  const HOURS = [['dawn', 5.5, 'dusk'], ['day', 12, 'sun'], ['dusk', 18.5, 'dusk'], ['night', 22, 'moon']];
  function time() {
    const T = { dawn: [tr('Dawn'), tr('Empty roads, soft light')], day: [tr('Noon'), tr('Jobs, hidden things, busy streets')], dusk: [tr('Dusk'), tr('The lamps come on one by one')], night: [tr('Night'), tr('Races pay 50 % more')] }, now = Career.time(Flow.world.clock.hour);
    return [null, '<div class="hours">' + HOURS.map(([k, h, g]) => '<button type="button" class="hour h-' + k + (now === k ? ' on' : '') + '" data-act="wait" data-arg="' + h + '">' + Glyph.svg(g, 34) + '<b>' + T[k][0] + ' · ' + UI.clock(h) + '</b><small>' + T[k][1] + '</small></button>').join('') + '</div><p class="note">' + tr('It is {time}. Every new day brings three jobs, and the Board moves while you sleep.', { time: UI.clock(Flow.world.clock.hour) }) + '</p>', ''];
  }

  // ---------- the drawings ----------
  const VIEW_OF = { patternColor: 'pattern', colour: 'paint', twotone: 'paint' };
  const stage = (root) => Stage.show(root, tried(), tab === 'look' || tab === 'parts' ? VIEW_OF[sel] || sel : tab === 'mine' ? LiveryTab.part : 'all', Flow.world.clock.hour);
  // power in amber, torque in green over the engine's speed; the figures beside it
  function dyno(root) {
    const cv = root.querySelector('.dyno'); if (!cv) return;
    const b = mine(), D = Build.dyno(b), st = D.stats, { ctx, w, h } = fitCanvas(cv), P = D.curve, mp = Math.max(...P.map((p) => p[1])) * 1.12, mt = Math.max(...P.map((p) => p[2])) * 1.25, X = (r) => 6 + (w - 12) * r / st.redline;
    ctx.clearRect(0, 0, w, h); ctx.strokeStyle = 'rgba(157,176,211,.22)'; ctx.lineWidth = 1; for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(6, h * i / 4); ctx.lineTo(w - 6, h * i / 4); ctx.stroke(); }
    for (const [k, m, c] of [[2, mt, '#3fd0b4'], [1, mp, '#ffb648']]) { ctx.strokeStyle = c; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.beginPath(); P.forEach((p, i) => (i ? ctx.lineTo(X(p[0]), h - 4 - (h - 20) * p[k] / m) : ctx.moveTo(X(p[0]), h - 4 - (h - 20) * p[k] / m))); ctx.stroke(); }
    ctx.font = '700 12px "Segoe UI", system-ui, sans-serif'; ctx.textBaseline = 'top'; ctx.fillStyle = '#ffb648'; ctx.fillText(Math.round(st.power) + ' ' + tr('kW'), 8, 4); ctx.fillStyle = '#3fd0b4'; ctx.fillText(Math.max(...P.map((p) => p[2])) + ' ' + tr('Nm'), 74, 4);
    root.querySelector('.nums4').innerHTML = [['0–100', Words.secs(st.t100)], [tr('Top speed'), Math.round(st.top) + ' ' + tr('km/h')], ['100–0', I18N.num(st.brake100, 1) + ' ' + tr('m')], [tr('Strength'), st.rating]].map(([a, c]) => '<span><small>' + a + '</small><b>' + c + '</b></span>').join('');
  }

  function focus(data) {
    const f = data && data.focus, adv = Career.advice(save()); want = null; carSel = null;
    if (f && f.id === 'cars') { tab = 'cars'; carSel = f.car ? { id: f.car } : f.index !== undefined ? { i: f.index } : null; }
    else if (f && PARTS[f.id]) { tab = 'parts'; choose(f.id); if (f.value) want = { what: f.id, v: f.value }; }
    else if (f && ['dawn', 'day', 'dusk', 'night'].includes(f.id)) tab = 'time';
    else if (f && LOOKS().some((x) => x[0] === f.id)) { tab = 'look'; sel = f.id; if (f.value) want = { what: f.id, v: f.value }; }
    else if (f && f.id === 'mine') tab = 'mine';
    else if (f && f.id === 'look' || (data && data.type === 'paint')) { tab = 'look'; sel = 'colour'; }
    else { tab = 'parts'; choose(adv ? adv.what : 'engine'); }
  }
  const got = (r) => { if (!r.ok) { UI.toast(Words.say(Career.say(r)), 'warn'); return false; } Save.write(); Car.rebuild(Flow.world.player.car, mine()); return true; };
  const paid = (what, price) => { Events.emit('buy', { what, price }); };
  const told = (name, data) => { Story.on(save(), name, data); Save.write(); Guide.scenes(() => {}); };

  UI.define('garage', {
    html(data) {
      if (data && !data.seen) { focus(data); data.seen = true; }
      const s = save(), b = mine(), [left, right, foot] = { parts, look, mine: my, tune, cars, time }[tab](), home = !data || !data.type || data.type === 'garage';
      return '<div class="page garagePage t-' + tab + (Stage.room() ? ' room' : '') + '"><div class="bar">' + UI.btn('close', '', { glyph: 'back', title: tr('Drive on') }) + '<div class="ttl"><h2>' + (home ? tr('Viggo\'s Garage') : tr(Flow.world.city.places.find((p) => p.id === data.id).name)) + '</h2><small>' + esc(CARS[b.car].name) + ' · ' + tr('Strength') + ' ' + Career.rating(b) + ' · ' + Build.percent(b) + ' %</small></div><span class="grow"></span>' + UI.credits(s.credits) + '</div>' +
        '<div class="tabs" role="tablist">' + TABS().map(([id, g, t]) => '<button type="button" role="tab" data-act="tab" data-arg="' + id + '" aria-selected="' + (id === tab) + '">' + Glyph.svg(g, 18) + '<span>' + t + '</span></button>').join('') + '</div>' +
        '<div class="work">' + (left === null ? '' : '<div class="left scroll">' + left + '</div>') + (tab === 'time' ? '' : Stage.html()) + '<div class="right"><div class="scroll">' + right + '</div>' + (foot ? '<div class="deal">' + foot + '</div>' : '') + '</div></div></div>';
    },
    after(root) {
      CarArt.fill(root); stage(root); if (tab === 'tune') dyno(root); if (tab === 'mine') LiveryTab.after(root, () => { stage(root); got({ ok: true }); });
      const on = root.querySelector('.left .on'), L = root.querySelector('.left'); if (on && L && (on.offsetTop + on.offsetHeight > L.scrollTop + L.clientHeight || on.offsetTop < L.scrollTop)) L.scrollTop = on.offsetTop - 60;
      root.querySelectorAll('[data-tune]').forEach((i) => i.addEventListener('input', () => { mine().tune[i.dataset.tune] = +i.value; Career.sync(save()); dyno(root); Car.rebuild(Flow.world.player.car, mine()); }));
    },
    acts: {
      tab(t) { tab = t; want = null; carSel = null; if (t === 'parts') { const a = Career.advice(save()); choose(a ? a.what : 'engine'); } else if (t === 'look') sel = 'colour'; UI.refresh(true); },
      sel(id) { choose(id); UI.refresh(true); }, level(l) { want = { what: sel, v: +l }; UI.refresh(true); }, kind(k) { want = { what: 'kind:' + sel, v: k }; UI.refresh(true); },
      try(v) { want = { what: sel, v: LOOK[sel] || sel === 'tint' ? +v : v || null }; UI.refresh(true); },
      buy() { const w = want; if (!w) return; const r = Career.fit(save(), w.what, w.v); if (!got(r)) return; if (r.price) paid(w.what, r.price); if (tab === 'parts') nextPart(); else want = null; UI.refresh(true); told('fit'); },
      tryOut() { const w = want; if (w) Flow.tryOut(copy(tried()), Words.part(sel, mine().car).level(w.v), { id: sel, value: w.v }); },
      car(a) { carSel = /^\d+$/.test(a) ? { i: +a } : { id: a }; UI.refresh(true); },
      use() { if (got(Career.use(save(), carSel.i))) UI.refresh(true); },
      sell() { const i = carSel.i, name = CARS[save().cars[i].car].name, p = Career.canSell(save(), i); if (p.ok) UI.confirm(tr('Sell the {car} for {price} credits?', { car: name, price: UI.count(p.price) }), tr('Sell'), () => { const r = Career.sellCar(save(), i); carSel = null; if (got(r)) { Events.emit('money', { sum: r.price }); UI.refresh(true); told('carSell'); } }); },
      buyCar() { trade(false); }, swapCar() { trade(true); },
      wait(h) { Flow.wait(+h); UI.refresh(true); Guide.scenes(() => {}); },
      reset() { const t = mine().tune; for (const k in t) t[k] = 0; Career.sync(save()); got({ ok: true }); UI.refresh(true); },
      goto(a) { Flow.go(JSON.parse(a)); },
      ...LiveryTab.acts((changed) => { if (changed) got({ ok: true }); UI.refresh(true); })
    },
    frame(dt) { Stage.frame(dt); },
    leave() { Stage.leave(); Save.write(); Guide.goal(); },
    back: () => Flow.back()
  });
  function trade(swap) { const id = carSel.id, last = mine().look, r = Career.buyCar(save(), id, swap); if (r.ok) Livery.carry(last, mine().look); if (!got(r)) return; carSel = null; paid('car', r.price); UI.refresh(true); told(swap ? 'carTrade' : 'carBuy', { words: { car: CARS[id].name } }); }
})();
