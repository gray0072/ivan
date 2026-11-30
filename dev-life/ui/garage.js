'use strict';

// Dev Life — ui/garage.js: the 🏠 tab's 🚗 Garage view (spec/life.md › The garage, spec/screens.md › The tabs): the
// garage's picture (render/garage.js: the street or the drive by the home, the cars owned, the hour's light), the
// way to work now (on foot, by bike, by tram and bus or by car: the hours a workday, the cost, Fitness), and — simple
// at first — one first step (a used small car) until a car is owned or the money for a new one is there; then the
// cars by class, each with its price, its upkeep a month in parts, its seats, how fast its value falls and what it
// does (the commute, the meters ▲▼), compared with the car now; the cars owned with their value, Sell, Swap for and
// a second car for a partner who drives to work. Every action is a sim function (Garage.*) asked first on a card.
// Owner: session 8 (group 4: homes and the garage). Contract: sim/garage.js.
//
//   GarageUI.render(el)   (ui/tabs/life.js calls it for the 'garage' view)

const GarageUI = {
  money(n) { return LifeTab.money(n); },
  meansIcon(m) { return { walk: '🚶', bike: '🚲', transit: '🚌', car: '🚗' }[m] || '🚌'; },

  render(el) {
    const esc = Glossary.esc;
    const cars = Garage.cars(), c = Garage.commute();
    let html = '<div class="grPicBox"><canvas class="grPic"></canvas></div>';
    // the way now
    const tr0 = S.money.fixed.find((f) => f.id === 'transport');
    html += '<h3>' + trh('Your way to work now') + '</h3><div class="tCard">' +
      '<div class="tRow"><span>' + this.meansIcon(c.means) + ' ' + esc(LifeTab.meansName(c.means)) + '</span><b>' +
        esc(c.now ? tr('{h} h a workday', { h: LifeTab.hrs(c.now) }) : tr('none')) + '</b></div>' +
      (tr0 ? '<div class="tRow"><span>' + trh('Tickets a month') + '</span><b>' + this.money(tr0.amount) + '</b></div>' : '') +
      (cars.length ? '<p class="hint small">' + trh('Without a car: {h} h a workday {how}, and more Fitness on the way.', { h: LifeTab.hrs(c.without), how: LifeTab.meansName(c.other) }) + '</p>'
        : c.means === 'walk' || c.means === 'bike' ? '<p class="hint small">' + trh('Walking or cycling keeps you fit on the way. A car is faster but you sit more.') + '</p>'
          : '<p class="hint small">' + trh('By car the way would take {h} h a workday.', { h: LifeTab.hrs(c.car) }) + '</p>') +
      '</div>';
    if (!cars.length) {
      html += '<h3>' + trh('A first car') + '</h3>' + this.card(Garage.first(), { mode: 'buy' });
      if (Garage.showroom()) html += '<h3>' + trh('Other cars') + '</h3>' + this.list(null);
      else html += '<p class="hint small">' + trh('More cars to choose from once you have a car, or the money for a new one.') + '</p>';
    } else {
      html += '<h3>' + trh('Your cars') + '</h3>' + cars.map((r, i) => this.owned(r, i)).join('');
      html += '<h3>' + trh('Swap or add a car') + '</h3>' +
        (Garage.second() && cars.length < CARS_MAX ? '<p class="hint small">' + trh(Garage.second()) + '</p>' : '') + this.list(0);
    }
    html += '<p class="hint small">' + trh('A car loses value every year ([[depreciation|depreciation]]); selling it gets what it is worth now. A nicer car pleases you for a few months, then it is just normal: [[lifestyle creep|lifestyle-creep]].') + '</p>';
    el.innerHTML = html;
    this.draw(el.querySelector('.grPic'));
    el.querySelectorAll('[data-buy]').forEach((b) => b.addEventListener('click', () => this.ask('buy', b.dataset.buy)));
    el.querySelectorAll('[data-swap]').forEach((b) => b.addEventListener('click', () => this.ask('swap', b.dataset.swap)));
    el.querySelectorAll('[data-sellcar]').forEach((b) => b.addEventListener('click', () => this.ask('sell', +b.dataset.sellcar)));
  },

  draw(cv) {
    if (!cv || typeof GarageScene === 'undefined') return;
    const dpr = window.devicePixelRatio || 1;
    const w = cv.clientWidth || 380, h = cv.clientHeight || 190;
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    const ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    try { GarageScene.draw(ctx, { x: 0, y: 0, w, h }, S, 0); } catch (e) { console.error('GarageScene.draw', e); }
  },

  // every car of the year but the ones owned; with a car: the swap for the first one, and a second car when allowed
  list(swap) {
    const own = Garage.cars().map((r) => r.id);
    const ids = Garage.available().filter((id) => own.indexOf(id) < 0 && (swap !== null || id !== Garage.first()));
    return ids.length ? '<div class="lfMoves">' + ids.map((id) => this.card(id, { mode: swap === null ? 'buy' : 'swap' })).join('') + '</div>'
      : '<p class="hint small">' + trh('No other cars this year.') + '</p>';
  },

  // the meters a car moves a day, as ▲▼ chips (and Fitness for the first car: sitting instead of walking)
  chips(day) {
    const esc = Glossary.esc, out = [];
    for (const m of METERS) {
      const d = day[m.id] || 0;
      if (Math.abs(d) < 0.005) continue;
      out.push('<span class="fxi ' + (d > 0 ? 'up' : 'down') + '" title="' + esc(tr(m.name)) + '">' + m.icon + '<b>' + (d > 0 ? '▲' : '▼') + '</b></span>');
    }
    return out.join('');
  },
  upkeepLine(u) {
    return '<p class="hint small">' + trh('[[Insurance|car-insurance]] {i}, fuel or charging {f}, service {s}, parking and tax {p}.',
      { i: fmtMoney(u.insurance), f: fmtMoney(u.fuel), s: fmtMoney(u.service), p: fmtMoney(u.parking) }) + '</p>';
  },

  // a car to buy (mode 'buy') or to swap the first car for (mode 'swap'), compared with the car now
  card(id, o) {
    const esc = Glossary.esc, car = Garage.def(id);
    if (!car) return '';
    const cars = Garage.cars(), cur = cars.length ? Garage.def(cars[0].id) : null;
    const swap = o.mode === 'swap';
    const q = Garage.quote(id, swap ? 0 : null), c = Garage.commute();
    const day = Object.assign({}, car.day);
    if (!cars.length) day.fitness = (day.fitness || 0) + CAR_FITNESS_DAY;
    if (!S.people.kids.length) delete day.kids;
    const curDay = cur ? Object.assign({}, cur.day) : {};
    const diff = {};
    for (const m of Object.keys(Object.assign({}, day, curDay))) diff[m] = (day[m] || 0) - (swap ? curDay[m] || 0 : 0);
    const upNow = cur && swap ? Garage.upkeep(cur.id).total : null;
    const fx = this.chips(swap ? diff : day);
    const room = Home.size();
    const cmp = (label, value, now, there, up) => LifeTab.cmpRow(label, value, now, there, up, '');
    let html = '<div class="lfMove grCar"><div class="lfMoveTop"><b>🚗 ' + esc(tr(car.name)) + '</b><span class="hint small">' +
      esc(car.used ? tr('second-hand') : tr('new')) + '</span></div>' +
      '<div class="tRow"><span>' + trh('The price') + '</span><b>' + this.money(q.price) + '</b></div>' +
      cmp(trh('[[Upkeep|upkeep]] a month'), this.money(q.upkeep.total), upNow, q.upkeep.total, false) + this.upkeepLine(q.upkeep) +
      (!cars.length ? '<div class="tRow"><span>' + trh('The [[commute|commute]] a workday') + '</span><b class="up"><i class="ocMark">▲</i>' +
        esc(tr('{a} h → {b} h', { a: LifeTab.hrs(c.now), b: LifeTab.hrs(c.car) })) + '</b></div>' : '') +
      cmp(trh('Seats'), esc(String(car.seats)) + (car.family ? ' · ' + esc(tr('a big boot')) : ''), cur && swap ? cur.seats + (cur.family ? 0.5 : 0) : null, car.seats + (car.family ? 0.5 : 0), true) +
      (car.seats < room ? '<p class="hint small">' + trh('Too small for the family: {n} people.', { n: room }) + '</p>' : '') +
      '<div class="tRow"><span>' + trh('Its value falls') + '</span><b>' + esc(tr('≈ {p} % a year', { p: Math.round(car.fall * 100) })) + '</b></div>' +
      (fx ? '<div class="tRow"><span>' + trh('Every day') + '</span><span class="fx">' + fx + '</span></div>' : '');
    if (swap) {
      html += '<div class="tRow"><span>' + trh('Yours brings') + '</span><b>' + this.money(q.back) + '</b></div>' +
        (q.ok || q.why === 'Not enough money' ? '<button type="button" class="ghost small" data-swap="' + esc(id) + '"' + (q.ok ? '' : ' disabled') + '>' + (q.back > q.price ? trh('Swap for it: {n} back', { n: fmtMoney(q.back - q.price) }) : trh('Swap for it: {n} more', { n: fmtMoney(q.need) })) + '</button>' : '');
      const q2 = Garage.quote(id);
      if (q2.ok) html += ' <button type="button" class="ghost small" data-buy="' + esc(id) + '">' + trh('A second car for {n}', { n: fmtMoney(q2.price) }) + '</button>';
    } else {
      html += (q.why ? '<p class="hint small">' + trh(q.why) + '</p>' : '') +
        '<button type="button" class="ghost small" data-buy="' + esc(id) + '"' + (q.ok ? '' : ' disabled') + '>' + trh('Buy for {n}', { n: fmtMoney(q.price) }) + '</button>';
    }
    return html + '</div>';
  },

  // a car owned: since when, its value now, its upkeep, Sell
  owned(r, i) {
    const esc = Glossary.esc, car = Garage.def(r.id);
    if (!car) return '';
    const u = Garage.upkeep(r.id), v = Garage.value(i);
    const pt = S.people.partner;
    return '<div class="lfMove grCar"><div class="lfMoveTop"><b>🚗 ' + esc(tr(car.name)) + '</b><span class="hint small">' +
        (i === 1 && pt ? esc(tr('{name} drives it to work', { name: pt.name })) + ' · ' : '') + trh('since {date}', { date: fmtMonth(r.since) }) + '</span></div>' +
      '<div class="tRow"><span>' + trh('Worth now') + '</span><b>' + this.money(v) + ' <small>' + esc(tr('paid {n}', { n: fmtMoney(r.paid) })) + '</small></b></div>' +
      '<div class="tRow"><span>' + trh('[[Upkeep|upkeep]] a month') + '</span><b>' + this.money(u.total) + '</b></div>' + this.upkeepLine(u) +
      '<button type="button" class="ghost small" data-sellcar="' + i + '">' + trh('Sell for {n}', { n: fmtMoney(v) }) + '</button></div>';
  },

  // buy, swap or sell: asked first on a card with the numbers
  ask(what, arg) {
    const done = (ok) => { if (!ok) HUD.banner('Not enough money', null); LifeTab.redraw(); };
    let title, text, label, params, pick;
    if (what === 'sell') {
      const r = Garage.cars()[arg], car = r && Garage.def(r.id);
      if (!car) return;
      params = { car: tr(car.name), n: fmtMoney(Garage.value(arg)) };
      title = 'Sell: {car}?'; label = 'Sell for {n}';
      text = Garage.cars().length > 1 || arg > 0 ? 'It sells for {n}, what it is worth now.' : 'It sells for {n}, what it is worth now. Without a car you go on foot, by bike or by bus again.';
      pick = () => done(Garage.sell(arg));
    } else {
      const car = Garage.def(arg);
      const q = Garage.quote(arg, what === 'swap' ? 0 : null), u = q.upkeep;
      params = { car: tr(car.name), n: fmtMoney(what === 'swap' ? q.need : q.price), price: fmtMoney(q.price), back: fmtMoney(q.back), up: fmtMoney(u.total) };
      if (what === 'swap') {
        title = 'Swap for: {car}?';
        if (q.back > q.price) { params.n = fmtMoney(q.back - q.price); label = 'Swap for it: {n} back'; text = 'It costs {price}; yours brings {back}, so {n} comes back to you. Its upkeep is {up} a month.'; }
        else { label = 'Swap for it: {n} more'; text = 'It costs {price}; yours brings {back}, so you pay {n}. Its upkeep is {up} a month.'; }
        pick = () => done(Garage.swap(0, arg));
      } else {
        title = 'Buy: {car}?'; label = 'Buy for {n}';
        text = Garage.has() ? 'A second car for your partner: {price}, and {up} a month for its upkeep.' : 'It costs {price}, and {up} a month for its upkeep: insurance, fuel, service and parking.';
        pick = () => done(Garage.buy(arg));
      }
    }
    Cards.open({ title, params, icon: '🚗', text, choices: [{ label, params, onPick: pick }, { label: 'Not now', primary: true, onPick: () => {} }] });
  }
};
