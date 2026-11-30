'use strict';

// Dev Life — ui/tabs/life.js: the 🏠 Life tab (spec/screens.md › The tabs, spec/life.md › Home, People, Illness and
// burnout, SPEC.md › Idle play, The garage): five views on a switch —
//   Home:      the home now (its cost a month: the rent, or the mortgage and the building's fee; the commute; comfort),
//              the homes owned and not lived in (worth, bills, their part of the loan, Rent it out / Stop renting / Ask
//              the tenant to leave with the rent and what is left after its costs, Sell with a confirmation),
//              moving (every home open now with Home.quote: a month, the money needed now, why not — each compared
//              with the home now, ▲ better / ▼ worse: the month, the space and rooms, the commute from there, comfort,
//              the place for work, room for the family, the home's own daily effects; leaving an own home asks Sell or
//              Keep), the helpers money buys time with, the furniture, the food's mix and the coffee;
//   Garage:    ui/garage.js (GarageUI): the garage's picture, the way to work, the cars;
//   Kids:      ui/kids.js (KidsUI): what the kids cost, each child's growth and the choices by age, the grown-up ones
//              (its button shows once there is a child or one on the way);
//   People:    the partner (the stage, Love, the next step from People.next(), Looking or not, shared or separate
//              money), the kids (age, stage, the bond), the friends (the circle's size and closeness, the named ones),
//              the parents' age, the pet (or adopt one);
//   Health:    an illness now, the back and the eyes, the burnout risk's phase with Why?, sick days, the weight, the
//              warnings (sim/neglect.js: each area not fine, its step and what comes next; a tap opens its meter's Why?);
//   Autopilot: on / off, its standing answers with switches, the gentle nudges with Apply, the last lines of the life.
// Every action is a sim function (Home.*, People.*, Autopilot.*); a move asks first. Texts through tr() / trh(), the
// terms marked (spec/words.md). Owner: session 4 · track D (homes and family), built by the integrator in session 4.
// Contract: spec/contracts.md › UI › Tabs; the sim's API in sim/home.js, sim/people.js, sim/body.js, sim/autopilot.js.
//
//   registers the tab "life" (order 50) · LifeTab.open(view?) ('home' | 'garage' | 'people' | 'kids' | 'health' | 'auto') · LifeTab.redraw()

const LifeTab = {
  VIEWS: ['home', 'garage', 'people', 'kids', 'health', 'auto'],
  view: 'home',
  el: null,
  FOOD: ['cook', 'fast', 'canteen', 'delivery'],

  // ---------- names ----------
  stageName(st) {
    const f = { dating: () => tr('Dating'), together: () => tr('Together'), living: () => tr('Living together'), engaged: () => tr('Engaged'),
      married: () => tr('Married') }[st];
    return f ? f() : st;
  },
  nextName(st) {
    const f = { together: () => tr('A couple'), living: () => tr('Moving in together'), engaged: () => tr('The proposal'), married: () => tr('The wedding') }[st];
    return f ? f() : st;
  },
  kidStageName(st) {
    const f = { baby: () => tr('Baby'), toddler: () => tr('Toddler'), child: () => tr('At school'), teen: () => tr('Teenager'), adult: () => tr('Grown up') }[st];
    return f ? f() : st;
  },
  foodName(k) {
    const f = { cook: () => tr('🍳 Cooking at home'), fast: () => tr('🍜 Instant & fast food'), canteen: () => tr('🍽️ The canteen'),
      delivery: () => tr('🥗 Healthy delivery') }[k];
    return f ? f() : k;
  },
  coffeeName(k) {
    const f = { none: () => tr('No coffee'), instant: () => tr('Instant'), machine: () => tr('A coffee machine') }[k];
    return f ? f() : k;
  },
  furnitureName(id) {
    const f = { 'good-mattress': () => tr('A good mattress'), 'double-bed': () => tr('A double bed'), sofa: () => tr('A sofa'), 'big-sofa': () => tr('A big sofa'),
      'dining-table': () => tr('A dining table'), 'kids-cot': () => tr("A child's cot"), 'kids-beds': () => tr("Kids' beds"), 'garden-swing': () => tr('A garden swing'),
      renovation: () => tr('A renovation') }[id];
    return f ? f() : id;
  },
  helperName(id) {
    const f = { dishwasher: () => tr('Dishwasher'), 'robot-vacuum': () => tr('Robot vacuum'), cleaner: () => tr('A cleaner every two weeks'),
      'home-robot': () => tr('Home robot') }[id];
    return f ? f() : id;
  },
  meansName(m) {
    const f = { walk: () => tr('on foot'), bike: () => tr('by bike'), transit: () => tr('by tram and bus'), car: () => tr('by car') }[m];
    return f ? f() : m;
  },
  distName(d) {
    const f = { campus: () => tr('by the campus'), centre: () => tr('in the centre'), inner: () => tr('in the inner city'), suburb: () => tr('in a suburb'),
      out: () => tr('out of town') }[d];
    return f ? f() : d;
  },
  illName(id) {
    const f = { cold: () => tr('A cold'), flu: () => tr('The flu'), covid: () => tr('COVID') }[id];
    return f ? f() : tr('Illness');
  },
  phaseName(p) {
    const f = { fine: () => tr('Low: all fine'), warning: () => tr('Rising: watch it'), hot: () => tr('High: rest more'), edge: () => tr('Very high: rest now'),
      burnout: () => tr('Burnout') }[p];
    return f ? f() : p;
  },
  money(n) { return '<span class="lfKr">🪙 ' + Glossary.esc(fmtMoney(Math.round(n || 0))) + '</span>'; },   // the coin never on a line of its own
  // hours with the decimals they have (0.5 h is never shown as 1 h: fmtNum rounds to whole numbers by default)
  hrs(n) { const a = Math.abs(n || 0); return fmtNum(n, Math.abs(a * 10 - Math.round(a * 10)) > 1e-6 ? 2 : a % 1 ? 1 : 0); },
  bar(v, cls) {
    const x = Math.max(0, Math.min(100, Math.round(v || 0)));
    return '<span class="lfBar' + (cls ? ' ' + cls : '') + '"><i style="width:' + x + '%"></i></span>';
  },
  closeWord(v) { return v >= 70 ? tr('close') : v >= 40 ? tr('good') : v >= 20 ? tr('a bit distant') : tr('distant'); },

  // ---------- the tab ----------
  open(view) {
    if (view && this.VIEWS.indexOf(view) >= 0) this.view = view;
    if (Tabs.current === 'life') this.redraw(); else Tabs.open('life');
  },
  redraw() { if (Tabs.current === 'life' && this.el) this.render(this.el); },

  key() {
    const P = S.people, H = S.home;
    return JSON.stringify([this.view, I18N.lang, Cal.dayOfHour(S.hour), Math.round(S.money.cash / 500), H.id, H.helpers.length, H.furniture.length, H.coffee,
      JSON.stringify(H.food), (H.owned || []).map((r) => r.id).join(','), H.commute.means, S.routine.plans.weekday.commute, P.partner && P.partner.stage, P.kids.length, P.pet && P.pet.name, P.looking, S.money.shared, S.autopilot.on,
      S.autopilot.rules.join(','), S.body.illness && S.body.illness.id, S.body.eyes, !!S.body.pain, S.events.feed.length, S.money.tight,
      JSON.stringify(H.cars || []), (H.owned || []).map((r) => r.let ? (r.let.in ? 1 : 0) + (r.let.until ? 2 : 0) : -1).join(','),
      this.view === 'kids' ? JSON.stringify(P.kids.map((k) => [k.pick, k.left && k.left.help, Math.round(k.bond), k.grow && Math.round(k.grow.learn), k.grow && Math.round(k.grow.well)])) : '', !!P.expecting]);
  },

  render(el) {
    this.el = el;
    this.foodDrag = null;
    this.drawn = this.key();
    const esc = Glossary.esc;
    const names = { home: tr('Home'), garage: tr('Garage'), people: tr('People'), kids: tr('Kids'), health: tr('Health'), auto: tr('Autopilot') };
    // the Kids view once there is a child or one on the way
    const views = this.VIEWS.filter((v) => v !== 'kids' || KidsUI.shown());
    if (views.indexOf(this.view) < 0) this.view = 'people';
    el.innerHTML = '<div class="seg wide lfViews">' + views.map((v) =>
      '<button type="button" data-view="' + v + '" aria-pressed="' + (this.view === v) + '">' + esc(names[v]) + '</button>').join('') + '</div><div class="lfBody"></div>';
    const body = el.querySelector('.lfBody');
    try {
      if (this.view === 'people') this.renderPeople(body);
      else if (this.view === 'health') this.renderHealth(body);
      else if (this.view === 'auto') this.renderAuto(body);
      else if (this.view === 'garage') GarageUI.render(body);
      else if (this.view === 'kids') KidsUI.render(body);
      else this.renderHome(body);
    } catch (e) { console.error('LifeTab', this.view, e); }
    el.querySelectorAll('[data-view]').forEach((b) => b.addEventListener('click', () => {
      this.view = b.dataset.view;
      this.render(el);
      const sb = el.closest('.sheetBody');
      if (sb) sb.scrollTop = 0;
    }));
  },
  // a food slider held by a finger is never redrawn under it (a phone drags slowly, and the tab redraws often)
  refresh(el) { if (!this.foodDrag && this.key() !== this.drawn) this.render(el); },
  // an action done through the sim, then the tab drawn again (a "no" says why in a banner)
  act(ok, why) {
    if (!ok && why) HUD.banner(why, null);
    this.redraw();
  },

  // ---------- Home ----------
  renderHome(el) {
    const esc = Glossary.esc, H = S.home, h = Home.def();
    const owned = !!(h && h.buy);
    const M = S.money.mortgage;
    let cost;
    if (owned) {
      cost = '<div class="tRow"><span>' + trh('The [[mortgage|mortgage]] a month') + '</span><b>' + this.money(M ? M.monthly : 0) + '</b></div>' +
        '<div class="tRow"><span>' + trh('The building and the bills') + '</span><b>' + this.money(Money.price((h && h.fee) || 0)) + '</b></div>' +
        (M ? '<div class="tRow"><span>' + trh('Still to pay back') + '</span><b>' + this.money(M.principal) + '</b></div>' +
          '<div class="tRow"><span>' + trh('[[Interest|interest]]') + '</span><b>' + esc(tr('{n} % a year', { n: fmtNum(M.rate * 100, 1) })) + '</b></div>' +
          '<div class="tRow"><span>' + trh('Paid off') + '</span><b>' + esc(MoneyTab.paidOff(M.left)) + '</b></div>' : '') +
        '<div class="tRow"><span>' + trh('The home is worth') + '</span><b>' + this.money(Home.value()) + '</b></div>' +
        (M ? '<p class="hint small">' + trh('Pay it back sooner from the 💰 Money tab.') + '</p>' : '');
    } else cost = '<div class="tRow"><span>' + trh('The [[rent|rent]] a month, with the bills') + '</span><b>' + this.money(Home.rent()) + '</b></div>';
    const commuteH = S.routine.plans.weekday.commute || 0;
    let html = '<h3>' + trh('Your home') + '</h3><div class="tCard lfHome">' +
      '<div class="lfTitle">🏠 <b>' + esc(h ? tr(h.name) : H.id) + '</b> <span class="hint small">' + esc(this.distName(H.commute.dist)) + ' · ' +
        trh('since {date}', { date: fmtMonth(H.since || S.hour) }) + '</span></div>' + cost +
      '<div class="tRow"><span>' + trh('The [[commute|commute]] a workday') + '</span><b>' +
        esc(commuteH ? tr('{h} h {how}', { h: this.hrs(commuteH), how: this.meansName(H.commute.means) }) : tr('none')) + '</b></div>' +
      '<div class="tRow"><span>' + trh('Comfort') + '</span><b>' + this.bar(H.comfort) + ' ' + esc(fmtNum(Math.round(H.comfort))) + '</b></div>' +
      '<div class="tRow"><span>' + trh('Living here') + '</span><b>' + esc(tr('{n} of {max}', { n: Home.size(), max: (h && h.fits) || 1 })) + '</b></div>' +
      (H.mustMove ? '<p class="note warm">' + trh('You have to move out by {date}.', { date: fmtDate(H.mustMove.by) }) + '</p>' : '') +
      MoneyTab.bankNote() +
      '</div>';
    html += this.keptHtml() + this.movesHtml() + this.foodHtml() + this.thingsHtml();
    el.innerHTML = html;
    el.querySelectorAll('[data-move]').forEach((b) => b.addEventListener('click', () => this.askMove(b.dataset.move)));
    el.querySelectorAll('[data-sell]').forEach((b) => b.addEventListener('click', () => this.askSell(b.dataset.sell)));
    el.querySelectorAll('[data-let]').forEach((b) => b.addEventListener('click', () => this.askLet(b.dataset.let)));
    el.querySelectorAll('[data-unlet]').forEach((b) => b.addEventListener('click', () => this.act(Home.stopLet(b.dataset.unlet))));
    el.querySelectorAll('[data-garage]').forEach((b) => b.addEventListener('click', () => this.open('garage')));
    el.querySelectorAll('[data-furn]').forEach((b) => b.addEventListener('click', () => this.act(Home.buyFurniture(b.dataset.furn), 'Not enough money')));
    el.querySelectorAll('[data-help]').forEach((b) => b.addEventListener('click', () => this.act(Home.buyHelper(b.dataset.help), 'Not enough money')));
    el.querySelectorAll('[data-drop]').forEach((b) => b.addEventListener('click', () => this.act(Home.dropHelper(b.dataset.drop))));
    el.querySelectorAll('[data-coffee]').forEach((b) => b.addEventListener('click', () => this.act(Home.setCoffee(b.dataset.coffee), 'Not enough money')));
    // a food slider moved: the others share what is left in the proportions they had when the drag began, so the
    // shares always make 100 % and one can go all the way to 100 %; no redraw while a finger holds it (refresh)
    el.querySelectorAll('input[data-food]').forEach((i) => {
      const start = () => {
        if (this.foodDrag) return;
        const f = S.home.food, at = {};
        for (const k of this.FOOD) at[k] = Math.round((f[k] || 0) * 100);
        this.foodDrag = { at, shares: Object.assign({}, at) };
      };
      i.addEventListener('pointerdown', start);
      i.addEventListener('input', () => {
        start();
        const sh = this.foodDrag.shares = this.foodBalance(i.dataset.food, +i.value, this.foodDrag.at);
        for (const k of this.FOOD) {
          const inp = el.querySelector('input[data-food="' + k + '"]'), o = el.querySelector('[data-out="' + k + '"]');
          if (inp && inp !== i) inp.value = sh[k];
          if (o) o.textContent = sh[k] + '%';
        }
      });
      i.addEventListener('change', () => {
        const d = this.foodDrag;
        this.foodDrag = null;
        if (d) this.act(Home.setFood(d.shares));
      });
      i.addEventListener('blur', () => { if (this.foodDrag) { const d = this.foodDrag; this.foodDrag = null; this.act(Home.setFood(d.shares)); } });
    });
  },
  // the food's shares (%) with `kind` at `v`: the rest split among the others by their shares in `at`, in whole steps
  // (the largest remainders get the last steps), evenly when the others had none
  foodBalance(kind, v, at) {
    const step = FOOD_STEP_PCT;
    const val = Math.max(0, Math.min(100, Math.round(v / step) * step));
    const others = this.FOOD.filter((k) => k !== kind);
    let base = others.map((k) => Math.max(0, at[k] || 0));
    if (!(base.reduce((a, b) => a + b, 0) > 0)) base = others.map(() => 1);
    const sum = base.reduce((a, b) => a + b, 0);
    const units = Math.round((100 - val) / step);
    const exact = base.map((b) => b / sum * units);
    const got = exact.map(Math.floor);
    let left = units - got.reduce((a, b) => a + b, 0);
    const order = exact.map((x, j) => j).sort((a, b) => (exact[b] - got[b]) - (exact[a] - got[a]) || base[b] - base[a]);
    for (let j = 0; left > 0; j = (j + 1) % order.length, left--) got[order[j]]++;
    const out = { [kind]: val };
    others.forEach((k, j) => { out[k] = got[j] * step; });
    return out;
  },
  // the place for the workplace, worst to best (data/homes.js › space)
  SPACES: ['kitchen-table', 'corner', 'small-desk', 'window-desk', 'bedroom-desk', 'study', 'office'],
  spaceName(sp) {
    const f = { 'kitchen-table': () => tr('A kitchen table'), corner: () => tr('A corner of a small desk'), 'small-desk': () => tr('A small desk'),
      'window-desk': () => tr('A desk by the window'), 'bedroom-desk': () => tr('A real desk in the bedroom'), study: () => tr('A study with a door'),
      office: () => tr('A home office with a door') }[sp];
    return f ? f() : sp;
  },
  // the rooms that are the hero's: a shared home is one room, else every room but a kitchen, a hall, a garden or a garage
  roomsOf(h) { return !h ? 0 : h.shared ? 1 : h.rooms.filter((r) => ['kitchen', 'hall', 'garden', 'garage'].indexOf(r) < 0).length; },
  // the home's own daily effects on the meters (its mods and a noisy night), to compare two homes
  homeDay(h) {
    const out = {};
    if (!h || !h.mods) return out;
    for (const m of Object.keys(h.mods.day || {})) out[m] = (out[m] || 0) + h.mods.day[m];
    if (h.mods.noise) out.rest = (out.rest || 0) + h.mods.noise * HOME_NOISE_REST;
    return out;
  },
  // one home against the one lived in: a row with ▲ (better than now) or ▼ (worse) and the difference
  cmpRow(label, value, now, there, up, diff) {
    const better = now === null || there === now ? 0 : (there > now) === up ? 1 : -1;
    const mark = better > 0 ? '<i class="ocMark">▲</i>' : better < 0 ? '<i class="ocMark">▼</i>' : '';
    return '<div class="tRow"><span>' + label + '</span><b class="' + (better > 0 ? 'up' : better < 0 ? 'down' : '') + '">' + mark + value +
      (better && diff ? ' <small>' + Glossary.esc(diff) + '</small>' : '') + '</b></div>';
  },
  movesHtml() {
    const esc = Glossary.esc;
    const ids = Home.available();
    if (!ids.length) return '';
    const cur = Home.def(), monthNow = Home.monthlyNow(), commuteNow = S.routine.plans.weekday.commute || 0;
    const comfortNow = Home.comfortAt(S.home.id), dayNow = this.homeDay(cur), spaceNow = this.SPACES.indexOf(cur ? cur.space : '');
    const signed = (n, f) => (n > 0 ? '+' : '−') + f(Math.abs(n));
    const rows = ids.map((id) => {
      const q = Home.quote(id), h = Home.def(id);
      if (!q || !h) return '';
      const can = q.ok || id === 'parents';
      const commute = Home.commuteAt(id), comfort = Home.comfortAt(id), rooms = this.roomsOf(h);
      // the home's own effects a day against the one now (higher is better on every meter)
      const day = this.homeDay(h), fx = [];
      for (const m of METERS) {
        const d = (day[m.id] || 0) - (dayNow[m.id] || 0);
        if (Math.abs(d) < 0.005) continue;
        fx.push('<span class="fxi ' + (d > 0 ? 'up' : 'down') + '" title="' + esc(tr(m.name)) + '">' + m.icon + '<b>' + (d > 0 ? '▲' : '▼') + '</b></span>');
      }
      return '<div class="lfMove' + (can ? '' : ' off') + '">' +
        '<div class="lfMoveTop"><b>' + esc(tr(h.name)) + '</b><span class="hint small">' + esc(this.distName(h.dist)) +
          (q.kind === 'buy' ? ' · ' + trh('to buy') : q.kind === 'own' ? ' · ' + trh('yours') : '') + '</span></div>' +
        this.cmpRow(trh('A month'), this.money(q.monthly), monthNow, q.monthly, false, signed(q.monthly - monthNow, fmtMoney)) +
        this.cmpRow(trh('Space'), esc(tr('{n} m²', { n: h.area || '?' })) + ' · ' + esc(rooms === 1 ? tr('1 room') : tr('{n} rooms', { n: rooms })),
          cur ? cur.area : null, h.area, true, signed((h.area || 0) - (cur ? cur.area : 0), (n) => tr('{n} m²', { n }))) +
        this.cmpRow(trh('The [[commute|commute]] a workday'), esc(commute ? tr('{h} h', { h: this.hrs(commute) }) : tr('none')), commuteNow, commute, false,
          signed(commute - commuteNow, (n) => tr('{h} h', { h: this.hrs(n) }))) +
        this.cmpRow(trh('Comfort'), esc(fmtNum(comfort)), comfortNow, comfort, true, signed(comfort - comfortNow, fmtNum)) +
        this.cmpRow(trh('For work at home'), esc(this.spaceName(h.space)), spaceNow, this.SPACES.indexOf(h.space), true, '') +
        this.cmpRow(trh('Room for'), esc(tr('{n} of {max}', { n: Home.size(), max: h.fits || 1 })), cur ? cur.fits || 1 : null, h.fits || 1, true, '') +
        (fx.length ? '<div class="tRow"><span>' + trh('Every day there') + '</span><span class="fx">' + fx.join('') + '</span></div>' : '') +
        this.upkeepHtml(h) +
        (q.kind === 'buy' ? this.loanHtml(q) : '') +
        '<div class="tRow"><span>' + (q.kind === 'buy' ? (q.cash ? '✓ ' : '✗ ') + trh('Needed now: the [[down payment|down-payment]], the fees, the move') : trh('Needed now: the move')) +
          '</span><b class="' + (q.cash ? '' : 'down') + '">' + this.money(q.need) + '</b></div>' +
        (q.bank ? this.bankRow(q.bank) : '') +
        (q.why || !Home.fits(id) ? '<p class="hint small">' + trh(q.why || 'Too small for the family') + '</p>' : '') +
        (q.ok && !q.comfy && q.kind === 'buy' ? '<p class="hint small">' + trh('Little money would be left after it.') + '</p>' : '') +
        '<button type="button" class="ghost small" data-move="' + esc(id) + '"' + (can ? '' : ' disabled') + '>' +
          (q.kind === 'buy' ? trh('Buy and move') : q.kind === 'own' ? trh('Move back in') : trh('Move here')) + '</button>' +
        '</div>';
    }).join('');
    // homes to buy: how the down payment and the mortgage work, the bank's check; none open yet: the year they come
    const buys = ids.filter((id) => (Home.def(id) || {}).buy);
    const first = HOMES.filter((x) => x.buy).map((x) => +x.from).sort((a, b) => a - b)[0];
    const buyHint = buys.length ? '<p class="hint small">' + trh('To buy: you pay {p} % of the price (the [[down payment|down-payment]]) and the fees now; the bank lends the rest (a [[mortgage|mortgage]]). Alone or as a couple, the bank wants an income, and the homes at most half of it each month.',
      { p: Math.round(DOWN_SHARE * 100) }) + '</p>'
      : first && Cal.at(S.hour).y < first ? '<p class="hint small">' + trh('Flats to buy with a [[mortgage|mortgage]] come on the market in {y}.', { y: first }) + '</p>' : '';
    return '<h3>' + trh('Move') + '</h3>' + buyHint + '<p class="hint">' + trh('Money you have: {n} (with the savings, the fund and what your home would sell for).', { n: fmtMoney(Home.quote(ids[0]).have) }) + '</p>' +
      '<p class="hint small">' + trh('▲ better than your home now, ▼ worse. The commute is to your job and classes now, by the way you would go from there.') + '</p>' +
      '<div class="lfMoves">' + rows + '</div>';
  },
  // a house's upkeep a month in its parts (data/homes.js › upkeep): heating, repairs, the garden and the water, other
  upkeepHtml(h) {
    const u = h && h.upkeep;
    if (!u) return '';
    return '<div class="tRow"><span>' + trh('[[Upkeep|upkeep]] a month') + '</span><b>' + this.money(Money.price(h.fee || 0)) + '</b></div>' +
      '<p class="hint small">' + trh('Heating {h}, repairs {r}, the garden and water {g}, insurance and the rest {o}.',
        { h: fmtMoney(Money.price(u.heating)), r: fmtMoney(Money.price(u.repairs)), g: fmtMoney(Money.price(u.garden)), o: fmtMoney(Money.price(u.other)) }) + '</p>';
  },
  // a home to buy: the price, the down payment, the loan, its interest, the month to the bank and how long it runs
  loanHtml(q) {
    const esc = Glossary.esc, b = q.bank;
    const row = (label, value) => '<div class="tRow"><span>' + label + '</span><b>' + value + '</b></div>';
    return '<div class="lfLoan">' +
      row(trh('The price'), this.money(q.price)) +
      row(trh('The [[down payment|down-payment]], {p} %', { p: Math.round(DOWN_SHARE * 100) }), this.money(q.down)) +
      row(trh('The loan from the bank'), this.money(q.loan)) +
      row(trh('[[Interest|interest]]'), esc(tr('{n} % a year', { n: fmtNum(q.rate * 100, 1) }))) +
      row(trh('To the bank a month'), this.money(b.interest + b.back) + ' <small>' + esc(tr('{i} interest + {b} paid back', { i: fmtMoney(b.interest), b: fmtMoney(b.back) })) + '</small>') +
      row(trh('Paid off'), esc(tr('in {n} years', { n: b.years }))) +
      '</div>';
  },
  // the bank's check: an income, and the homes' month after the move at most half of it
  bankRow(b) {
    const esc = Glossary.esc;
    return '<div class="tRow"><span>' + (b.ok ? '✓ ' : '✗ ') + trh("The bank's check: the homes at most half of your income a month") + '</span><b class="' + (b.ok ? '' : 'down') + '">' +
      esc(b.income > 0 ? tr('{n} of {max}', { n: fmtMoney(b.load), max: fmtMoney(b.max) }) : tr('no income')) + '</b></div>';
  },
  askMove(id) {
    const q = Home.quote(id), h = Home.def(id), cur = Home.def();
    if (!q || !h) return;
    const params = { home: tr(h.name), need: fmtMoney(q.need), monthly: fmtMoney(q.monthly) };
    const done = (ok) => { if (!ok) HUD.banner('Not enough money', null); this.redraw(); };
    const choices = [];
    let text = 'It takes {need} now and about {monthly} a month. Moving takes a weekend.';
    if (q.kind === 'buy' && q.bank) {
      params.loan = fmtMoney(q.loan); params.rate = fmtNum(q.rate * 100, 1); params.bank = fmtMoney(q.bank.interest + q.bank.back);
      text = "It takes {need} now: the down payment and the fees. The bank lends {loan} at {rate} % a year: {bank} a month to it, {monthly} with the building's fee. Moving takes a weekend.";
    }
    if (cur && cur.buy) {
      // the own home left: sold (as before), or kept — its bills and its part of the loan go on, and it can be sold later
      const sq = Home.saleQuote(S.home.id), qk = Home.quote(id, true);
      params.mine = tr(cur.name); params.net = fmtMoney(sq ? sq.net : 0); params.bills = fmtMoney(Money.price(cur.fee || 0));
      text += ' Your {mine} would bring {net} if sold; kept, its bills stay, {bills} a month.';
      choices.push({ label: 'Sell yours and move', params, fx: HOME_MOVE_FX, onPick: () => done(Home.move(id)) });
      choices.push({ label: 'Keep yours and move', params, fx: HOME_MOVE_FX, disabled: qk && qk.ok ? null : qk && qk.cash && qk.why ? qk.why : 'Not enough money without selling',
        onPick: () => done(Home.move(id, false, true)) });
    } else choices.push({ label: q.kind === 'buy' ? 'Buy and move' : 'Move', params, fx: HOME_MOVE_FX, onPick: () => done(Home.move(id)) });
    choices.push({ label: 'Not now', primary: true, onPick: () => {} });
    Cards.open({ title: q.kind === 'buy' ? 'Buy: {home}?' : 'Move: {home}?', params, icon: '🏠', text, choices });
  },
  // the homes owned and not lived in: what each is worth, its bills, Sell
  keptHtml() {
    const esc = Glossary.esc;
    const list = Home.kept();
    if (!list.length) return '';
    return '<h3>' + trh('Your other homes') + '</h3><div class="tCard">' + list.map((r) => {
      const h = Home.def(r.id), sq = Home.saleQuote(r.id);
      if (!h || !sq) return '';
      return '<div class="lfKept"><div class="lfTitle">🏠 <b>' + esc(tr(h.name)) + '</b> <span class="hint small">' + esc(this.distName(h.dist)) + ' · ' +
          trh('yours since {date}', { date: fmtMonth(r.since) }) + '</span></div>' +
        '<div class="tRow"><span>' + trh('Worth now') + '</span><b>' + this.money(sq.price) + '</b></div>' +
        '<div class="tRow"><span>' + (h.upkeep ? trh('[[Upkeep|upkeep]] a month') : trh('The building and the bills')) + '</span><b>' + this.money(Money.price(h.fee || 0)) + '</b></div>' +
        (sq.debt ? '<div class="tRow"><span>' + trh('Its part of the [[mortgage|mortgage]]') + '</span><b>' + this.money(sq.debt) + '</b></div>' : '') +
        this.letHtml(r) +
        '<div class="btnRow">' + this.letBtn(r) +
        '<button type="button" class="ghost small" data-sell="' + esc(r.id) + '">' + trh('Sell for {n}', { n: fmtMoney(sq.net) }) + '</button></div></div>';
    }).join('') + '<p class="hint small">' + trh('A home you do not live in costs its bills every month. Rent it out to a [[tenant|tenant]], move back in from the list below, or sell it.') + '</p></div>';
  },
  // a home kept: rented out or not — the rent, what the tax and the upkeep take, what is left after its own costs
  letHtml(r) {
    const esc = Glossary.esc, q = Home.letQuote(r.id), L = r.let;
    if (!q) return '';
    const signed = (n) => (n >= 0 ? '+' : '−') + fmtMoney(Math.abs(n));
    const row = (label, v, cls) => '<div class="tRow"><span>' + label + '</span><b class="' + (cls || '') + '">' + v + '</b></div>';
    if (!L) {
      return row(trh('A [[tenant|tenant]] would pay'), esc(tr('{n} a month', { n: fmtMoney(q.rent) }))) +
        '<p class="hint small">' + trh('About what the home costs a new owner a month, and a fifth more. The tax and the upkeep take {p} %: {keep} would come to you, {left} after its own costs.',
          { p: Math.round(LET_COST_SHARE * 100), keep: fmtMoney(q.keep), left: signed(q.left) }) + '</p>';
    }
    if (!L.in) return '<p class="note">' + trh('Looking for a [[tenant|tenant]]: someone moves in about {date}.', { date: fmtDate(L.from) }) + '</p>';
    return row(trh('Rented out: [[rental income|rental-income]]'), esc(tr('+{n} a month', { n: fmtMoney(q.keep) })), 'up') +
      '<p class="hint small">' + trh('The [[tenant|tenant]] pays {rent}; the tax and the upkeep take {cost}.', { rent: fmtMoney(q.rent), cost: fmtMoney(q.cost) }) + '</p>' +
      row(trh('Left after its costs'), esc(tr('{n} a month', { n: signed(q.left) })), q.left >= 0 ? 'up' : 'down') +
      (L.until ? '<p class="note">' + trh('Your tenant moves out by {date}.', { date: fmtDate(L.until) }) + '</p>' : '');
  },
  letBtn(r) {
    const esc = Glossary.esc, L = r.let;
    if (!L) return '<button type="button" class="ghost small" data-let="' + esc(r.id) + '">' + trh('Rent it out') + '</button>';
    if (!L.in) return '<button type="button" class="ghost small" data-unlet="' + esc(r.id) + '">' + trh('Stop renting') + '</button>';
    if (!L.until) return '<button type="button" class="ghost small" data-unlet="' + esc(r.id) + '">' + trh('Ask the tenant to leave') + '</button>';
    return '';
  },
  askLet(id) {
    const h = Home.def(id), q = Home.letQuote(id);
    if (!h || !q) return;
    const params = { home: tr(h.name), rent: fmtMoney(q.rent), keep: fmtMoney(q.keep), costs: fmtMoney(q.costs), days: LET_FIND_DAYS, n: fmtMoney(q.rent) };
    Cards.open({
      title: 'Rent out: {home}?', params, icon: '🏠',
      text: 'A tenant pays {rent} a month and moves in within about {days} days. After the tax and the upkeep, {keep} comes to you; its own costs are {costs}. You move back in only after they leave, a month after you ask.',
      choices: [
        { label: 'Rent it out for {n}', params, onPick: () => { Home.letOut(id); this.redraw(); } },
        { label: 'Not now', primary: true, onPick: () => {} }
      ]
    });
  },
  askSell(id) {
    const h = Home.def(id), sq = Home.saleQuote(id);
    if (!h || !sq) return;
    const params = { home: tr(h.name), price: fmtMoney(sq.price), fee: fmtMoney(sq.fee), debt: fmtMoney(sq.debt), net: fmtMoney(sq.net), n: fmtMoney(sq.net) };
    Cards.open({
      title: 'Sell: {home}?', params, icon: '🏠',
      text: Home.tenants().some((r) => r.id === id) ? 'It sells for {price} with the tenant, who stays with the new owner. {net} comes to your account after the agent and the loan.'
        : sq.debt ? 'It sells for {price}. The agent takes {fee}, {debt} pays off its part of the loan, and {net} comes to your account.'
        : 'It sells for {price}. The agent takes {fee}, and {net} comes to your account.',
      choices: [
        { label: 'Sell for {n}', params, onPick: () => { Home.sell(id); this.redraw(); } },
        { label: 'Not now', primary: true, onPick: () => {} }
      ]
    });
  },
  foodHtml() {
    const esc = Glossary.esc, f = S.home.food;
    const rows = this.FOOD.map((k) => {
      const v = Math.round((f[k] || 0) * 100);
      return '<label class="lfFoodRow"><span>' + esc(this.foodName(k)) + '</span>' +
        '<input type="range" min="0" max="100" step="' + FOOD_STEP_PCT + '" value="' + v + '" data-food="' + k + '" aria-label="' + esc(this.foodName(k)) + '">' +
        '<b data-out="' + k + '">' + v + '%</b></label>';
    }).join('');
    const coffee = ['none', 'instant', 'machine'].map((k) =>
      '<button type="button" data-coffee="' + k + '" aria-pressed="' + (S.home.coffee === k) + '">' + esc(this.coffeeName(k)) +
      (k === 'machine' && S.home.coffee !== 'machine' ? '<small>' + this.money(Money.price(COFFEE_MACHINE_KR)) + '</small>' : '') + '</button>').join('');
    const meals = typeof Home.choresHours === 'function' ? Home.choresHours('weekday') : null;
    return '<h3>' + trh('Food') + '</h3><div class="tCard lfFood">' + rows +
      (S.money.tight ? '<p class="note warm">' + trh('Money is tight: the cheapest choices are on until the account grows again.') + '</p>' : '') +
      '<div class="tRow"><span>' + trh('Food a month') + '</span><b>' + this.money(Money.foodMonth()) + '</b></div>' +
      (meals !== null ? '<div class="tRow"><span>' + trh('Chores and meals a day') + '</span><b>' + esc(tr('{h} h', { h: this.hrs(Math.round(meals * 10) / 10) })) + '</b></div>' : '') +
      '<p class="hint small">' + trh('Cooking is the cheapest and the healthiest, but it takes time. Fast food buys an hour with money and health.') + '</p>' +
      '</div><h3>' + trh('Coffee') + '</h3><div class="seg wide lfCoffee">' + coffee + '</div>';
  },
  thingsHtml() {
    const esc = Glossary.esc, H = S.home, h = Home.def();
    const y = Cal.at(S.hour).y;
    const owned = !!(h && h.buy), garden = !!(h && h.rooms.indexOf('garden') >= 0);
    const pt = S.people.partner, living = !!pt && ['living', 'engaged', 'married'].indexOf(pt.stage) >= 0;
    const money = S.money.cash + S.money.savings + S.money.fund;
    const furn = Object.keys(HOME_FURNITURE).filter((id) => {
      const f = HOME_FURNITURE[id];
      if (H.furniture.indexOf(id) >= 0) return false;
      return !(f.own && !owned) && !(f.garden && !garden) && !(f.kids && !S.people.kids.length) && !(f.partner && !living);
    }).map((id) => {
      const f = HOME_FURNITURE[id], kr = Money.price(f.kr);
      return '<div class="lfItem"><span>' + esc(this.furnitureName(id)) + '<small>' + esc(tr('Comfort +{n}', { n: f.comfort })) + '</small></span>' +
        '<button type="button" class="ghost small" data-furn="' + id + '"' + (money >= kr ? '' : ' disabled') + '>' + this.money(kr) + '</button></div>';
    }).join('');
    const have = H.furniture.filter((id) => HOME_FURNITURE[id]).map((id) => this.furnitureName(id)).join(', ');
    const helpers = Object.keys(HOME_HELPERS).filter((id) => y >= HOME_HELPERS[id].from).map((id) => {
      const x = HOME_HELPERS[id], on = H.helpers.indexOf(id) >= 0;
      const saves = x.choresH ? tr('−{h} h of chores a day', { h: this.hrs(-x.choresH) }) : x.commuteX ? tr('A shorter commute') : '';
      const price = (x.kr ? fmtMoney(Money.price(x.kr)) : '') + (x.monthly ? (x.kr ? ' + ' : '') + tr('{n} a month', { n: fmtMoney(Money.price(x.monthly)) }) : '');
      return '<div class="lfItem"><span>' + esc(this.helperName(id)) + '<small>' + esc(saves) + '</small></span>' +
        (on ? '<button type="button" class="ghost small" data-drop="' + id + '">' + trh('Stop') + '</button>'
          : '<button type="button" class="ghost small" data-help="' + id + '">🪙 ' + esc(price) + '</button>') + '</div>';
    }).join('');
    const car = typeof Garage !== 'undefined' && Garage.has() ? Garage.def(Garage.cars()[0].id) : null;
    const carRow = '<div class="lfItem"><span>🚗 ' + esc(car ? tr(car.name) : tr('A car')) + '<small>' + esc(tr('A shorter commute')) + '</small></span>' +
      '<button type="button" class="ghost small" data-garage>' + trh('Garage') + '</button></div>';
    return '<h3>' + trh('Money buys time') + '</h3><div class="tCard">' + helpers + carRow + '</div>' +
      '<h3>' + trh('Furniture') + '</h3><div class="tCard">' + (have ? '<p class="hint small">' + trh('At home: {list}', { list: have }) + '</p>' : '') +
      (furn || '<p class="hint small">' + trh('Nothing more to buy for this home now.') + '</p>') +
      '<p class="hint small">' + trh('A new thing makes you happy for a few months, then it is just normal: [[lifestyle creep|lifestyle-creep]].') + '</p></div>';
  },

  // ---------- People ----------
  renderPeople(el) {
    const esc = Glossary.esc, P = S.people;
    let html = '<h3>' + trh('Love') + '</h3>';
    const p = P.partner;
    if (p) {
      const n = People.next();
      html += '<div class="tCard"><div class="lfTitle">💞 <b>' + esc(p.name) + '</b> <span class="hint small">' + esc(this.stageName(p.stage)) + ' · ' +
        trh('since {date}', { date: fmtMonth(p.since) }) + '</span></div>' +
        '<div class="tRow"><span>' + trh('Love') + '</span><b>' + this.bar(S.meters.love) + ' ' + esc(fmtNum(Math.round(S.meters.love || 0))) + '</b></div>' +
        (p.job ? '<div class="tRow"><span>' + trh('Their work') + '</span><b>' + esc(tr('{h} h a day', { h: fmtNum(p.job.hours || 8) })) + '</b></div>' : '');
      if (n && n.next) {
        const ok = (n.love || 0) >= n.need;
        html += '<div class="tRow"><span>' + trh('Next: {step}', { step: this.nextName(n.next) }) + '</span><b>' +
          esc(tr('{m} of {need} months', { m: Math.min(n.months, n.monthsNeeded), need: n.monthsNeeded })) + '</b></div>' +
          '<p class="hint small">' + (ok ? trh('Love is high enough. It comes when the time is right.') : trh('It needs Love of {n} or more: time together helps.', { n: n.need })) + '</p>';
      } else if (p.stage === 'married') html += '<p class="hint small">' + trh('Married. Time together keeps Love up.') + '</p>';
      if (['living', 'engaged', 'married'].indexOf(p.stage) >= 0) {
        html += '<div class="tRow"><span>' + trh('Money') + '</span><span class="seg"><button type="button" data-money="shared" aria-pressed="' + (S.money.shared !== 'separate') + '">' + trh('Shared') +
          '</button><button type="button" data-money="separate" aria-pressed="' + (S.money.shared === 'separate') + '">' + trh('Separate') + '</button></span></div>';
      }
      html += '</div>';
    } else {
      html += '<div class="tCard"><p class="hint">' + trh('No partner now. Free evenings, friends and hobbies are where people meet.') + '</p>' +
        '<div class="tRow"><span>' + trh('Looking for love') + '</span><span class="seg"><button type="button" data-look="1" aria-pressed="' + !!P.looking + '">' + trh('On') +
        '</button><button type="button" data-look="0" aria-pressed="' + !P.looking + '">' + trh('Off') + '</button></span></div></div>';
    }
    // the kids
    if (P.kids.length) {
      html += '<h3>' + trh('Kids') + '</h3><div class="tCard">' + P.kids.map((k) => {
        const age = People.kidAge(k);
        const months = Math.max(0, Math.floor((S.hour - Cal.hourOf(k.born.y, k.born.m, k.born.d, 0)) / (24 * 30.44)));
        return '<div class="lfRow"><span>🧸 <b>' + esc(k.name) + '</b> <span class="hint small">' + esc(this.kidStageName(People.kidStage(k))) + ' · ' +
          esc(age < 1 ? tr('{n} months', { n: months }) : tr('age {n}', { n: age })) + '</span></span><b>' + this.bar(k.bond) + '</b></div>';
      }).join('') + '<p class="hint small">' + trh('The bond grows with family time and the moments you answer.') + '</p>' +
        '<button type="button" class="ghost small" data-kidsview>' + trh('🧸 How they grow, and their costs') + '</button></div>';
    } else if (P.expecting) html += '<h3>' + trh('Kids') + '</h3><div class="tCard"><p class="hint">' + trh('A baby is on the way: due in {date}.', { date: fmtMonth(P.expecting.due) }) + '</p></div>';
    // the friends
    const c = People.circle();
    html += '<h3>' + trh('Friends') + '</h3><div class="tCard"><div class="tRow"><span>' + trh('Your circle') + '</span><b>' +
      esc(tr('People: {n}, close: {close}', { n: c.size, close: c.close })) + '</b></div>' +
      '<div class="tRow"><span>' + trh('How close') + '</span><b>' + this.bar(c.closeness) + ' ' + esc(this.closeWord(c.closeness)) + '</b></div>' +
      P.friends.map((f) => '<div class="lfRow"><span>🤝 ' + esc(f.name) + (f.since ? ' <span class="hint small">' + trh('since {y}', { y: Cal.at(f.since).y }) + '</span>' : '') +
        '</span><b>' + this.bar(f.bond) + '</b></div>').join('') + '</div>';
    // the parents and the pet
    html += '<h3>' + trh('Family') + '</h3><div class="tCard"><div class="tRow"><span>👵 ' + trh('Your parents') + '</span><b>' +
      esc(tr('about {n}', { n: People.parentsAge() })) + '</b></div>';
    const pet = P.pet;
    if (pet) {
            html += '<div class="tRow"><span>' + (pet.kind === 'dog' ? '🐶 ' : '🐱 ') + '<b>' + esc(pet.name) + '</b></span><b>' + esc(tr('with you since {y}', { y: Cal.at(pet.since || S.hour).y })) + '</b></div>';
    } else {
      const kr = Money.price(PET_ADOPT_KR);
      html += '<p class="hint small">' + trh('A pet: Mood and Calm up, a little more chores, the vet each month.') + '</p>' +
        '<div class="btnRow"><button type="button" class="ghost small" data-pet="cat">' + trh('🐱 Adopt a cat') + ' · ' + this.money(kr) + '</button>' +
        '<button type="button" class="ghost small" data-pet="dog">' + trh('🐶 Adopt a dog') + ' · ' + this.money(kr) + '</button></div>';
    }
    html += '</div>';
    el.innerHTML = html;
    el.querySelectorAll('[data-look]').forEach((b) => b.addEventListener('click', () => this.act(People.setLooking(b.dataset.look === '1'))));
    el.querySelectorAll('[data-money]').forEach((b) => b.addEventListener('click', () => this.act(People.setMoney(b.dataset.money))));
    el.querySelectorAll('[data-pet]').forEach((b) => b.addEventListener('click', () => this.act(People.adoptPet(b.dataset.pet), 'Not enough money')));
    el.querySelectorAll('[data-kidsview]').forEach((b) => b.addEventListener('click', () => this.open('kids')));
  },

  // ---------- Health ----------
  renderHealth(el) {
    const esc = Glossary.esc, B = S.body;
    const ill = Body.ill();
    let html = '<h3>' + trh('Now') + '</h3><div class="tCard">';
    if (ill) html += '<div class="tRow"><span>🤒 <b>' + esc(this.illName(ill.id)) + '</b></span><b>' + esc(ill.daysLeft === 1 ? tr('1 day left') : tr('{n} days left', { n: ill.daysLeft })) + '</b></div>';
    if (B.pain) html += '<div class="tRow"><span>😣 ' + trh('Your back hurts') + '</span><b>' + trh('[[Physio|physio]] or a better chair helps') + '</b></div>';
    if (B.eyes === 'tired') html += '<div class="tRow"><span>👓 ' + trh('Your eyes are tired') + '</span><b>' + trh('Glasses or breaks help') + '</b></div>';
    if (!ill && !B.pain && B.eyes !== 'tired') html += '<p class="hint">' + trh('You are well.') + '</p>';
    html += '<div class="tRow"><span>' + trh('Sick days this year') + '</span><b>' + esc(fmtNum(B.sickDaysYear || 0)) + '</b></div>' +
      '<div class="tRow"><span>' + trh('Weight') + '</span><b>' + esc(tr('{n} kg', { n: fmtNum(Math.round(S.hero.weightKg * 10) / 10) })) + '</b></div></div>';
    const ph = Body.burnoutPhase();
    html += '<h3>' + trh('[[Burnout|burnout]] risk') + '</h3><button type="button" class="tCard lfBurn ' + esc(ph) + '" data-why="burnout">' +
      '<div class="tRow"><span>🔥 <b>' + esc(this.phaseName(ph)) + '</b></span><b>' + this.bar(B.burnout, 'hot') + ' ' + trh('Why?') + '</b></div>' +
      '<p class="hint small">' + trh('It grows while Calm, Rest and Mood all stay low, and with overtime. Sleep, sport, friends and time off bring it down.') + '</p>' +
      (B.lessonUntil && S.hour < B.lessonUntil ? '<p class="hint small">' + trh('Lesson learned: the risk grows slower until {date}.', { date: fmtMonth(B.lessonUntil) }) + '</p>' : '') +
      '</button>';
    // when a warning is ignored (sim/neglect.js): every area that is not fine, its step and what comes next
    const warns = typeof Neglect !== 'undefined' ? Neglect.list() : [];
    html += '<h3>' + trh('Warnings') + '</h3><div class="tCard lfWarns">' + (warns.length ? warns.map((s) =>
      '<button type="button" class="lfWarn ' + esc(s.step) + '" data-meter="' + esc(s.meter) + '"><span class="lfWarnIcon">' + s.icon + '</span><span>' +
      trh(s.text, Why.params(s.params)) + '</span></button>').join('') :
      '<p class="hint small">' + trh('No warnings. Every part of your life is fine.') + '</p>') +
      '<p class="hint small">' + trh('A meter low for weeks brings hints, then a warning card, then something happens. A cheap fix early is always the easiest way.') + '</p></div>';
    html += '<p class="hint">' + trh('Every meter has its Why: tap it in the meters.') + '</p>';
    el.innerHTML = html;
    const w = el.querySelector('[data-why]');
    if (w) w.addEventListener('click', () => Why.open('burnout'));
    el.querySelectorAll('.lfWarn[data-meter]').forEach((b) => b.addEventListener('click', () => Why.open('meter', b.dataset.meter)));
  },

  // ---------- Autopilot ----------
  renderAuto(el) {
    const esc = Glossary.esc, A = S.autopilot;
    let html = '<h3>' + trh('Autopilot') + '</h3><div class="tCard"><div class="tRow"><span>' + trh('Answer small cards for me') + '</span><span class="seg">' +
      '<button type="button" data-on="1" aria-pressed="' + !!A.on + '">' + trh('On') + '</button><button type="button" data-on="0" aria-pressed="' + !A.on + '">' + trh('Off') + '</button></span></div>' +
      '<p class="hint small">' + trh('With the autopilot on, cards are answered by your rules below, or with their usual answer. Real decisions still wait for you.') + '</p></div>';
    html += '<h3>' + trh('Your rules') + '</h3><div class="tCard lfRules">' + Autopilot.RULES.map((r) =>
      '<label class="lfRule"><input type="checkbox" data-rule="' + esc(r.id) + '"' + (Autopilot.has(r.id) ? ' checked' : '') + '><span>' + trh(r.text) + '</span></label>').join('') + '</div>';
    const nudges = Autopilot.nudges();
    html += '<h3>' + trh('Gentle nudges') + '</h3><div class="tCard">' + (nudges.length ? nudges.map((n, i) => {
      const m = METERS.find((x) => x.id === n.meter);
      return '<div class="lfItem"><span>' + (m ? m.icon + ' ' : '') + trh(n.text, Why.params(n.params)) + '</span><button type="button" class="ghost small" data-nudge="' + i + '">' + trh('Apply') + '</button></div>';
    }).join('') : '<p class="hint small">' + trh('Nothing has been falling for weeks. All good.') + '</p>') + '</div>';
    const lines = S.events.feed.filter((f) => ['auto', 'family', 'life', 'health'].indexOf(f.k) >= 0).slice(-8).reverse();
    if (lines.length) html += '<h3>' + trh('Lately') + '</h3><div class="tCard lfFeed">' + lines.map((f) =>
      '<div class="lfFeedRow"><span class="hint small">' + esc(fmtDate(f.h)) + '</span><span>' + HUD.feedText(f) + '</span></div>').join('') + '</div>';
    el.innerHTML = html;
    el.querySelectorAll('[data-on]').forEach((b) => b.addEventListener('click', () => this.act(Autopilot.setOn(b.dataset.on === '1'))));
    el.querySelectorAll('[data-rule]').forEach((b) => b.addEventListener('change', () => this.act(Autopilot.setRule(b.dataset.rule, b.checked))));
    el.querySelectorAll('[data-nudge]').forEach((b) => b.addEventListener('click', () => this.act(Autopilot.apply(nudges[+b.dataset.nudge]))));
  }
};

Tabs.register({
  id: 'life', icon: '🏠', title: 'Life', order: 50,
  visible: () => !!S,
  render: (el) => LifeTab.render(el),
  refresh: (el) => LifeTab.refresh(el)
});
