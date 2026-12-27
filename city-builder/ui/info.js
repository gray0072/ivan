'use strict';

// City Builder — the card about the building picked on the map. From the top: what is wrong with it and the button that
// helps (no road, damaged, closed, its smoke reaches houses, more visitors than places, nobody wants to live here), its figures (a house: residents, happiness and what it is made of,
// when it grows; others: workers, visitors, upkeep), the next level as a now → after table with its button (or when it opens),
// (the World Fair: its halls, ui/fair.js; the Central Station: its two trains, ui/trains.js),
// what can be done with it at any time, each with its figure (Close, Move, Demolish, or Undo in the month it was built),
// and what the building is, last. A ruin: Rebuild. game.js opens it on a tap, refreshes it while it is open and gives it
// onMove and onShow.

const Info = (() => {
  const card = document.getElementById('info');
  let b = null;
  let lastHtml = '';

  function happyColor(h) { return h >= 70 ? '#66bb6a' : h >= 50 ? '#c0ca33' : h >= MOVE_IN_HAPPINESS ? '#fdd835' : '#ef5350'; }
  const signed = (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v);
  const button = (act, text, cls = 'secondary') => '<button class="btn ' + cls + '" data-act="' + act + '" tabindex="-1">' + text + '</button>';
  const row = (label, value) => '<div class="row"><span>' + label + '</span><b>' + value + '</b></div>';
  // under a button the money does not cover
  const short = (cost) => (city.money < cost ? '<p class="short">' + tr('You need {cost} more.', { cost: money(cost - city.money) }) + '</p>' : '');
  const upkeepAt = (d) => Math.round(d.upkeep * DIFFICULTY[city.difficulty].upkeepMul);
  const box = (text, more = '') => '<div class="trouble"><div><p>' + text + '</p></div>' + more + '</div>';

  // what a service gives now and would give at its next level, with the people who live round it: [now, then] or null.
  // Asked again only when the city changed
  let crowdKey = '', crowdPair = null;
  function crowdNext() {
    const key = [b.id, b.up, run.rev].join();
    if (key !== crowdKey) { const c = crowdOf(b), z = c && crowdAt(b, b.up + 1); crowdKey = key; crowdPair = z ? [c.gives, z.gives] : null; }
    return crowdPair;
  }

  // the towers a hospital in this building's place would let grow (sim/towers.js), asked again only when the city changed
  let towerKey = '', towerRoom = null;
  function towersHere() {
    const key = [b.id, b.up, run.rev].join();
    if (key !== towerKey) { towerKey = key; towerRoom = towersAt(b.x, b.y, b); }
    return towerRoom;
  }

  // the next level of a building: its numbers now and then, its name, text and title that opens it, and whether it can be
  // bought now; null when it has none. The only place here that knows how the levels are kept (data/buildings.js, sim/state.js)
  function nextLevel() {
    const check = upgradeCheck(b), up = nextLevelOf(b);
    return check && { room: up.towers ? towersHere().people : 0, now: def(b), crowd: crowdNext(), then: LEVELS[b.type][b.up + 1], name: up.name, desc: up.desc, unlock: up.unlock, open: levelOpen(up), cost: check.cost, ok: check.ok };
  }

  // the lines of the next level's table: the figure of a building's numbers d, how it is written and which way is better.
  // Only the lines that change are shown; a new number of data/buildings.js gets its line here.
  const reachOf = (d) => d.cover || (d.effect ? d.effect.radius : 0);
  const UPGRADE_ROWS = [
    { name: () => tr('Jobs'), of: (d) => d.jobs || 0, text: number, better: () => 1 },
    { name: () => tr('Reach, tiles'), of: reachOf, text: number, better: (d) => (d.effect && d.effect.happy < 0 ? -1 : 1) },
    { name: () => tr('Happiness of the houses'), crowd: true, of: (d) => (d.effect ? d.effect.happy : 0), text: signed, better: () => 1 },
    { name: () => tr('Room for visitors'), of: (d) => (crowdsOn() ? d.serves || 0 : 0), text: number, better: () => 1 },
    { name: () => tr('Newcomers a month'), of: (d) => d.draw || 0, text: signed, better: () => 1 },
    { name: () => (b.type === 'factory' ? tr('The harbour pays') : tr('Earns a month')), of: (d) => earnsOf(d), text: money, better: () => 1 },
    { name: () => tr('Upkeep a month'), of: upkeepAt, text: money, better: () => -1 }
  ];
  function levelTable({ now, then, crowd, room }) {
    let html = '<table' + (then.towers ? ' class="tall"' : '') + '><tr><th></th><th>' + tr('Now') + '</th><th>' + tr('After') + '</th></tr>';
    for (const r of UPGRADE_ROWS) {
      const [a, z] = r.crowd && crowd ? crowd : [r.of(now), r.of(then)];
      if (a === z) continue;
      html += '<tr><td>' + r.name() + '</td><td>' + r.text(a) + '</td><td class="' + ((z - a) * r.better(now) > 0 ? 'plus' : 'minus') + '">' + r.text(z) + '</td></tr>';
    }
    // a hospital: the room its towers will have
    if (then.towers) html += '<tr><td>' + tr('Room in towers') + '</td><td>0</td><td' + (room ? ' class="plus"' : '') + '>' + (room ? '+' : '') + number(room) + '</td></tr>';
    return html + '</table>';
  }

  // a house nobody moves into: the strongest minus, and the button that takes the player to what helps against it
  function unwanted(hp) {
    const worst = hp.parts.filter((p) => p.delta < 0).sort((p, q) => p.delta - q.delta)[0];
    const has = (text) => hp.parts.some((p) => p.text === text);
    const smoker = worst && worst.text === 'Factory smoke' && smokers()[0];
    let html = '<div class="trouble"><div><p>☹️ ' + (worst ? tr('Nobody wants to live here: {reason} {n}.', { reason: tr(worst.text), n: signed(worst.delta) }) : tr('Nobody wants to live here.')) + '</p>' +
      '<p class="need">' + tr('It needs happiness {n}.', { n: MOVE_IN_HAPPINESS }) + '</p></div>';
    if (smoker) html += button('moveSmoker', tr('Move the factory') + ' · ' + money(moveCost(smoker)), 'default');
    else if (worst && worst.text === 'High taxes') html += button('budget', tr('Lower the tax'), 'default');
    else if (worst && worst.text === 'Not enough jobs') html += button('tool:shop', tr('Build a shop'), 'default');
    else if (!has('Park nearby')) html += button('tool:park', tr('Build a park'), 'default');
    else if (!has('Shop nearby')) html += button('tool:shop', tr('Build a shop'), 'default');
    else if (fullest(hp)) html += button('crowd', tr('Show it') + ': ' + tr(def(fullest(hp)).name), 'default');
    return html + '</div>';
  }
  // the crowded service that takes the most from this house, or null
  function fullest(hp) {
    const lost = (p) => { const c = crowdOf(p.crowded); return c ? c.happy - c.gives : 0; };
    const p = hp.parts.filter((q) => q.crowded).sort((p, q) => lost(q) - lost(p))[0];
    return p ? p.crowded : null;
  }
  // the factories whose smoke reaches this house and that can be moved, the cheapest move first
  function smokers() {
    return city.buildings.filter((f) => f.type === 'factory' && isWorking(f) && !moveBlocked(f) && homesInReach(f).includes(b)).sort((p, q) => moveCost(p) - moveCost(q));
  }
  // the people of a house who are away until it is whole again
  function waiting() {
    if (!waitMonths(b)) return '';
    const n = { n: b.away, m: waitMonths(b) };
    return ' ' + (b.ruin ? tr('Residents who wait for it: {n}. Months left: {m}.', n) : b.damaged ? tr('Residents who wait for the repair: {n}. Months left: {m}.', n) : tr('Residents who wait for a road: {n}. Months left: {m}.', n));
  }
  const canMove = () => !moveBlocked(b);
  // a building that stands in the wrong place: its smoke or noise reaches houses, or its good reaches none
  function misplaced() {
    const d = def(b), r = d.cover || (d.effect && d.effect.radius);
    if (!r || !isWorking(b) || !canMove()) return '';
    const homes = homesInReach(b).length;
    if (d.effect && d.effect.happy < 0) return !homes ? '' : b.type === 'factory' ? '🏭 ' + tr('Houses in its smoke: {n}.', { n: homes }) : '🔊 ' + tr('Houses in its noise: {n}.', { n: homes });
    if (d.effect) return homes ? '' : tr('No house in its reach: nobody is happier for it.');
    let near = false;
    eachInReach(b, d, r, (i) => { if (run.occ[i] && run.occ[i] !== b.id) near = true; });
    return near ? '' : tr('Nothing in its reach: it protects nobody.');
  }
  // one more of the kind of a crowded service
  const oneMore = (cls) => { const price = BUILDINGS[b.type].price; return button('tool:' + b.type, tr('One more') + ' · ' + money(price), price > city.money ? 'secondary' : cls); };
  // more visitors than places: how many and what the houses lose by it, with one more of its kind as the way out (when the
  // next level can be bought, both buttons stand under that level's table)
  function crowdBox(c, canUp) {
    const n = { n: number(c.visitors), m: number(c.serves) };
    return box('👥 ' + tr('Visitors {n} / {m}: too crowded.', n) + ' <span class="how">' + tr('The houses get {a} instead of {b}.', { a: signed(c.gives), b: signed(c.happy) }) + ' ' + (canUp ? tr('Upgrade it, or build one more nearby.') : tr('Build one more nearby.')) + '</span>', canUp ? '' : oneMore('default'));
  }
  // ----- E1: what the city lives on -----
  // an office with empty desks, a harbour with no goods, a hotel the guests do not pay for
  function earnTrouble() {
    const d = def(b);
    if (d.wantsUni && desksOf(b) < d.jobs) {
      const s = schoolFor(b);
      return box('🎓 ' + tr('Desks {n} / {m}: no university nearby.', { n: desksOf(b), m: d.jobs }) + (s ? '' : ' <span class="how">' + tr('Build a school here and make it a university.') + '</span>'),
        s ? button('uni', tr('Show it') + ': ' + tr(def(s).name), 'default') : button('tool:school', tr('Build a school'), 'default'));
    }
    const e = earners();
    if (d.trade && !e.goods) return box('🏭 ' + tr('No factory works: the ships have nothing to take.'), button('tool:factory', tr('Build a factory'), 'default'));
    if (d.perGuest && earnsOf(d, e) < upkeepAt(d)) return box('🛏️ ' + tr('Too few guests to pay for it. Hotels: {n}. Sights: {m}.', { n: e.hotels.length, m: sightsOf(e) }) + ' <span class="how">' + (savedBy(b, e) > 0 ? tr('Close or sell a hotel, or build a new sight.') : tr('A new sight brings more guests.')) + '</span>');
    return '';
  }
  // the lines of what earns: a harbour, a hotel
  function earnRows(canUp) {
    const d = def(b), e = earners();
    if (!d.trade && !d.perGuest) return '';
    const rows = d.trade ? row(tr('Goods of the factories'), number(e.goods)) : row(tr('Rooms taken'), guestsOf(e) + ' / ' + HOTEL_ROOMS) + row(tr('Sights of the city'), sightsOf(e));
    return rows + (canUp ? '' : row(tr('Earns a month'), money(earnsOf(d, e))));       // else it is a line of the table
  }
  // what closing brings a month: the upkeep, less what the city would no longer earn
  const closeFigure = () => { const v = savedBy(b); return tr('{cost} a month', { cost: (v < 0 ? '' : '+') + money(v) }); };

  // what is wrong with the building, with the way out
  function trouble(hp, canUp) {
    if (b.fire) return box('🔥 ' + tr('On fire!') + ' ' + (isProtected(b) ? tr('The firefighters will put it out.') : tr('No fire station is near, so nobody comes.')));
    if (b.mends) return box('🚒 ' + tr('The firefighters put the fire out and are mending it. It is ready next month.'));
    if (b.damaged) return box('🔧 ' + tr('Damaged: it does not work until it is repaired.') + waiting(), button('repair', tr('Repair') + ' · ' + money(repairCost(b)), 'default') + short(repairCost(b)));
    if (b.closed) return box('🚫 ' + tr('Closed: no upkeep, no jobs, no effect.'), button('open', tr('Open again') + ' · ' + money(openCost(b)), openCost(b) > city.money ? 'secondary' : 'default') + short(openCost(b)));
    if (needsRoad(b) && !b.connected) return box('🚧 ' + tr('No road to the highway: nobody can get here.') + waiting(), button('tool:road', tr('Draw a road'), 'default'));
    if (d0().cover && crewAway(b)) return box('🚒 ' + tr('Its firefighters are on their way back. Months left: {n}.', { n: b.openedAt + CREW_MONTHS - city.month }));
    if (hp && Scene.unwanted(b)) return unwanted(hp);
    const wrong = misplaced();
    if (wrong) return box(wrong);
    const poor = earnTrouble();
    if (poor) return poor;
    const c = crowdOf(b);
    return c && c.crowded ? crowdBox(c, canUp) : '';
  }
  const d0 = () => BUILDINGS[b.type];
  function growth(hp) {
    if (b.away && b.connected && !b.damaged) return '<p class="grow">' + (b.level < b.was ? tr('Residents who wait until it has grown back: {n}. Months left: {m}.', { n: b.away, m: waitMonths(b) }) : tr('Coming home this month: {n}.', { n: b.away })) + '</p>';
    const need = GROW_AT[b.level], wants = wantsHappy(b);
    if (heldLow(b) && !b.damaged && b.connected) return step(tr('It stays small: the Old Town Square is near.'), button('square', tr('Show it')));
    if (b.damaged || !b.connected || Scene.unwanted(b)) return '';
    // a service nearby that is too full keeps it from growing, or its people sad: which one, and the way to it
    const full = hp.value < wants && fullest(hp), way = full ? '<div class="full"><span>👥 ' + tr('Too crowded: {name}', { name: tr(def(full).name) }) + '</span>' + button('crowd', tr('Show it')) + '</div>' : '';
    if (b.level >= HOUSE_TOP) return way;
    if (b.level === BLOCK_LEVEL) { const stop = towerStop(); if (stop !== null) return stop + way; }
    const text = b.level === 2 && !hp.parts.some((p) => p.text === 'School nearby') ? tr('Needs a school nearby to become an apartment block.')
      : hp.value < need || b.residents < HOUSE_CAPACITY[b.level] ? tr('It grows when it is full and its happiness is {n}.', { n: need })
      : city.stats.unemployment > GROW_MAX_UNEMPLOYMENT ? tr('It will grow when the city has work for everyone.')
      : b.level === BLOCK_LEVEL && blockReady(b) && blocksBefore(b) ? tr('Happy and full. The hospital lets one tower grow every {m} months. Before this one: {n}.', { m: TOWER_MONTHS, n: blocksBefore(b) })
      : tr('Happy and full — it will grow soon!');
    // full and happy, and only the work is missing
    if (hp.value >= need && b.residents >= HOUSE_CAPACITY[b.level] && city.stats.unemployment > GROW_MAX_UNEMPLOYMENT && !(b.level === 2 && !hp.parts.some((p) => p.text === 'School nearby'))) return step(text, button('tool:factory', tr('Build a factory')));
    return b.level === BLOCK_LEVEL && !full && hp.value < need ? step(text, happier(hp)) : '<p class="grow">' + text + '</p>' + way;
  }
  // a line of what the house needs to grow, with the button that helps beside it
  const step = (text, button) => (button ? '<div class="full"><span>' + text + '</span>' + button + '</div>' : '<p class="grow">' + text + '</p>');
  // An apartment block without a working hospital in reach cannot become a tower: why, and the way to one ('' while the city is
  // too small to hear of it); null when the place is right
  function towerStop() {
    if (placeLetsGrow(b)) return null;
    const near = hospitalNear(b), up = BUILDINGS.clinic.levels[0];
    if (near && near.stop === 'broken') return step(tr('The hospital nearby does not work: no tower can grow here.'), button('near', tr('Show it')));
    if (!unlocked('clinic')) return '';
    const text = tr('Needs a hospital nearby to become a tower.');
    if (!levelOpen(up)) return step(text + ' 🔒 ' + tr('{tool} opens when the city becomes a {title}', { tool: tr(up.name), title: tr(MILESTONES[up.unlock].name) }));
    return step(near ? tr('Needs a hospital nearby to become a tower: the clinic can become one.') : text, near ? button('near', tr('Show it')) : button('tool:clinic', tr('Build a clinic')));
  }
  // what would make the house happier now: the button that leads there, or ''. A tax or a minus first, then what it has not got, then
  // the next level of what it has
  function happier(hp) {
    const has = (text) => hp.parts.some((p) => p.text === text);
    if (has('High taxes')) return button('budget', tr('Lower the tax'));
    if (has('Not enough jobs')) return button('tool:shop', tr('Build a shop'));
    if (has('Factory smoke') && smokers()[0]) return button('moveSmoker', tr('Move the factory') + ' · ' + money(moveCost(smokers()[0])));
    if (!has('Park nearby')) return button('tool:park', tr('Build a park'));
    if (!has('Shop nearby')) return button('tool:shop', tr('Build a shop'));
    const better = betterNear();
    return better ? button('better', tr('Upgrade: {name}', { name: tr(def(better).name) })) : has('Stadium nearby') ? '' : button('tool:stadium', tr('Build a stadium'));
  }
  // the service this house is served by whose next level is open and adds the most happiness here, or null
  function betterNear() {
    let best = null, most = 0;
    for (const type of ['park', 'shop', 'school', 'stadium']) {
      const s = servedBy(type, idx(b.x, b.y)), up = s && nextLevelOf(s.b);
      if (!levelOpen(up) || !up.effect || up.effect.happy - s.happy <= most) continue;
      most = up.effect.happy - s.happy; best = s.b;
    }
    return best;
  }

  // what can always be done with it: what it does, its figure under it. A building in the wrong place has Move in orange
  let fests = false;                           // a low screen: the hall's card shows its festivals instead of its other deeds
  function deeds(wrong) {
    const deed = (act, name, figure, cls, off) => '<button class="btn deed ' + (cls || 'secondary') + '" data-act="' + act + '" tabindex="-1"' + (off ? ' disabled' : '') + '><b>' + name + '</b><span>' + figure + '</span></button>';
    const out = [], back = demolishCost(b), price = def(b).price, box = boxBack(b);
    // … and what goes back into the residents' box
    const backText = (box ? '🐷 ' + money(box) + (back ? ' ' : '') : '') + (back || !box ? costText(back) : '');
    if (b.ruin) return '<div class="deeds">' + deed('demolish', tr('Clear'), costText(back)) + '</div>';
    if (b.type === 'hall' && isWorking(b)) out.push(Festivals.opener());
    if (canClose(b) && !b.damaged && !b.fire) out.push(deed('shut', tr('Close'), closeFigure()));
    if (canMove()) { const cost = moveCost(b); out.push(deed('move', tr('Move'), cost > city.money ? tr('{cost} more needed', { cost: money(cost - city.money) }) : money(cost), wrong ? 'default' : '', cost > city.money)); }
    // what comes back, out of what was paid: the rest is lost
    if (isNew(b)) out.push(deed('demolish', tr('Undo'), backText));
    else out.push(deed('demolish', tr('Demolish'), box ? backText : back < 0 ? tr('{back} of {price}', { back: costText(back), price: money(price) }) : money(back)));
    return '<div class="deeds">' + out.join('') + '</div>';
  }

  function render() {
    if (!b) return;
    const d = def(b), house = b.type === 'house';
    const works = !b.damaged && !b.fire && !b.closed && (b.connected || !needsRoad(b)), wrong = !house && !b.ruin && works && !!misplaced();
    // what is wrong comes first; only a factory's next level is a way out itself (less smoke)
    const next = nextLevel(), canUp = next && next.open && works && (!wrong || b.type === 'factory');
    const head = (name, small) => '<h2><span>' + name + (small ? ' <small>' + small + '</small>' : '') + '</span><button class="x" data-act="close" tabindex="-1" aria-label="' + tr('Close') + '">✖</button></h2>';
    const c = works && crowdOf(b);
    let html, foot = '';
    if (b.ruin) {
      const cost = rebuildCost(b);
      html = head(tr('Ruins'), tr(house ? HOUSE_LEVEL_NAMES[b.was || 1] : d.name)) + box('🔥 ' + tr('Burnt down.') + waiting(), button('rebuild', tr('Rebuild') + ' · ' + money(cost), cost > city.money ? 'secondary' : 'default') + short(cost)) +
        '<p class="fine">' + (house ? tr('It comes back as: {name}.', { name: tr(HOUSE_LEVEL_NAMES[rebuildLevel(b)]) }) : tr('It comes back as it was, for half the price.')) + '</p>';
    } else if (house) {
      const hp = houseHappiness(b);
      html = head(tr(HOUSE_LEVEL_NAMES[b.level]), tr('Level') + ' ' + b.level + ' / ' + HOUSE_TOP) + trouble(hp) +
        (works ? '<div class="pairs">' + row(tr('Residents'), b.residents + ' / ' + HOUSE_CAPACITY[b.level]) + row(tr('Happiness'), Math.round(hp.value)) + '</div>' +
        '<div class="happyBar"><div style="width:' + hp.value + '%;background:' + happyColor(hp.value) + '"></div></div>' +
        '<ul class="parts">' + hp.parts.map((p) => '<li><span>' + tr(p.text) + (p.crowded ? ' 👥' : '') + '</span><b class="' + (p.delta >= 0 ? 'plus' : 'minus') + '">' + signed(p.delta) + '</b></li>').join('') + '</ul>' : '');
      foot = works ? growth(hp) : '';
    } else {
      const t = works && d.towers && towersOf(b);
      const visitors = (t ? row(tr('Towers in its reach'), t.towers) + (t.homes ? row(tr('Apartment blocks that may grow'), t.homes) : '') : '') + (c && !c.crowded && crowdsOn() ? row(tr('Visitors'), number(c.visitors) + ' / ' + number(c.serves)) : '');
      const fair = b.type === 'worldFair';
      // the upkeep is a line of the upgrade's table when there is one
      html = head(tr(d.name), fair ? tr('Halls') + ' ' + hallsOf(b).length + ' / ' + FAIR_HALLS.length : d.jobs && works ? tr('Workers') + ' ' + b.workers + ' / ' + jobsOf(b) : '') + trouble(null, canUp) + visitors + (works ? earnRows(canUp) : '') +
        (works && fair ? Fair.block(b) : '') + (works && b.type === 'oldTown' ? Fair.square(b, row) : '') + (works && b.type === 'station' ? Trains.block(row) : '') +
        (d.upkeep && !canUp && !b.closed && !t ? row(tr('Upkeep a month'), money(upkeepAt(d))) : '');
    }
    if (canUp) html += '<div class="upgrade"><b>' + tr(next.name) + '</b>' + levelTable(next) + '<p class="desc">' + tr(next.desc) + '</p>' +
      button('upgrade', tr('Upgrade') + ' · ' + money(next.cost), next.ok ? 'default' : 'secondary') + (c && c.crowded && (next.ok || city.money >= BUILDINGS[b.type].price) ? oneMore(next.ok ? 'secondary' : 'default') : '') + short(next.cost) + '</div>';
    if (b.type === 'hall' && works) html += Festivals.block();      // F1
    // on a low screen what a home needs to grow and its one deed stand side by side (styles.css, .foot)
    html += foot ? '<div class="foot"><div>' + foot + '</div>' + deeds(wrong) + '</div>' : deeds(wrong);
    if (isNew(b)) html += '<p class="fine undo">' + (b.gone ? tr('Built this month: Undo gives the whole price back, and the homes that made room for it.') : tr('Built this month: Undo gives the whole price back.')) + '</p>';
    if (next && !next.open) html += '<p class="fine">🔒 ' + tr('{tool} opens when the city becomes a {title}', { tool: tr(next.name), title: tr(MILESTONES[next.unlock].name) }) + '</p>';
    if (!b.ruin && !(works && (b.type === 'worldFair' || b.type === 'station'))) html += '<p class="fine' + (house ? ' home' : ' known') + '">' + tr(d.desc) + '</p>';
    card.classList.toggle('fair', works && !b.ruin && b.type === 'worldFair');
    card.classList.toggle('station', works && !b.ruin && b.type === 'station');
    card.classList.toggle('fests', fests && b.type === 'hall' && works);
    if (html !== lastHtml) { card.innerHTML = html; lastHtml = html; card.classList.toggle('wide', !!canUp); card.classList.toggle('home', house && !!foot); }
  }

  mouseOnly(card);
  card.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-act]');
    if (!btn || !b) return;
    const act = btn.dataset.act;
    if (act === 'close') close();
    else if (act === 'repair') { repair(b); render(); }
    else if (act === 'rebuild') { rebuild([b]); refreshStats(); render(); }
    else if (act === 'upgrade') { upgrade(b); render(); }
    else if (b.type === 'worldFair' && Fair.act(b, act)) render();
    else if (b.type === 'station' && Trains.act(act)) render();
    else if (act === 'square') { const s = standing('oldTown'); if (s) Info.onShow(s); }
    else if (act === 'fests') { fests = !fests; render(); }
    else if (act.startsWith('fest:')) { if (holdFestival(act.slice(5))) refreshStats(); if (b) render(); }
    else if (act === 'shut') { closeBuilding(b); render(); }
    else if (act === 'open') { openBuilding(b); render(); }
    else if (act === 'demolish') { if (demolish(b)) close(); }
    else if (act === 'move' || act === 'moveSmoker') { const m = act === 'move' ? b : smokers()[0]; if (m) { close(); Info.onMove(m); } }
    else if (act === 'near') { const near = hospitalNear(b); if (near) Info.onShow(near.b); }
    else if (act === 'better') { const s = betterNear(); if (s) Info.onShow(s); }
    else if (act === 'crowd') { const full = fullest(houseHappiness(b)); if (full) Info.onShow(full); }
    else if (act === 'uni') { const s = schoolFor(b); if (s) Info.onShow(s); }
    else if (act === 'budget') { close(); Budget.open(); }
    else if (act.startsWith('tool:')) Toolbar.pick(act.slice(5), true);          // the pick closes the card
  });

  function open(building, festivals = false) { b = building; fests = festivals; lastHtml = ''; card.hidden = false; card.scrollTop = 0; render(); }
  function close() { b = null; card.hidden = true; Info.onClose(); }
  function refresh() {
    if (!b) return;
    if (!run.byId.has(b.id)) { close(); return; }
    render();
  }

  return { open, close, refresh, onClose: () => {}, onMove: () => {}, onShow: () => {}, get building() { return b; } };
})();
