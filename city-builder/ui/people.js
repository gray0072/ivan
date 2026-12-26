'use strict';

// City Builder — the People card (a tap on the population): how many people want to move in every month
// and why (cityDraw in sim/city.js), with the one thing to do about it first; and the banner, at most once
// a year, when they find no home or hardly anybody comes. game.js opens it and gives it onPick, onShowFaces and onShow.

const People = (() => {
  const card = document.getElementById('people');
  let lastHtml = '';

  // the crowded service that weighs the most on the residents: the strongest cause (cause) or not. Worked out again only
  // when the city changed
  let crowdKey = '', crowd = null;
  function crowded() {
    const key = [city.seed, run.rev, city.month, city.tax].join();
    if (key !== crowdKey) {
      crowdKey = key;
      const loss = crowdLoss();
      crowd = loss.points >= 1 ? { b: loss.worst, points: loss.points, cause: (worstCause() || {}).why === 'crowd' } : null;
    }
    return crowd;
  }
  const crowdText = (b) => { const c = crowdOf(b); return tr('{name}: visitors {n} / {m}.', { name: tr(def(b).name), n: number(c.visitors), m: number(c.serves) }); };

  // the first thing that keeps people away: { text, buttons: [[action, label]] }, or null when all is well
  function trouble() {
    const st = city.stats;
    if (homesShort()) {
      const homes = freeHomes();
      if (!homes.open && homes.sad) return { text: tr('The free homes are too unhappy to live in: last month {n} of the newcomers drove on.', { n: number(st.turnedAway) }), buttons: [['faces', tr('Show the faces')]] };
      const text = tr('Not enough homes: last month {n} of the newcomers drove on.', { n: number(st.turnedAway) }), full = outOfRoom();
      if (full && (full.tall || full.wide)) {
        // the land is used up: taller, or over the water
        const buttons = [];
        if (full.tall && unlocked('clinic')) buttons.push(full.clinic ? ['clinicShow', tr('Show the clinic')] : ['clinic', tr('Build a clinic')]);
        if (full.wide) buttons.push(['road', tr('Build a bridge')]);
        const lot = full.tall && !full.clinic && !hasLot('clinic') ? ' ⚠️ ' + tr('No free lot {w} × {h}: move or sell something.', { w: BUILDINGS.clinic.w, h: BUILDINGS.clinic.h }) : '';
        if (buttons.length) return { text: text + ' ' + (buttons.length > 1 ? tr('The land here is almost full: grow taller with a hospital, or cross the river.') : full.wide ? tr('The land here is almost full: cross the river.') : tr('The land here is almost full: grow taller with a hospital.')) + lot, buttons };
      }
      return { text, buttons: [['house', tr('Build houses')]] };
    }
    const idle = st.workforce - st.employed;
    if (idle > 0) return { text: tr('No work for {n} of your residents.', { n: number(idle) }), buttons: [['factory', tr('Build a factory')], ['shop', tr('Build a shop')]] };
    const happy = averageHappiness();
    const full = st.population && happy < UNHAPPY_CITY && crowded();
    if (full && full.cause) return { text: tr('Too crowded to make people happy.') + ' ' + crowdText(full.b), buttons: [['crowd', tr('Show it')]] };
    if (st.population && happy < UNHAPPY_CITY) return { text: tr('The residents are not happy: {n} of 100.', { n: Math.floor(happy) }), buttons: [['faces', tr('Show the faces')]], sad: true };
    return null;
  }

  // what the player may already build that would bring more people, and how many: 'Stadium +3, University +3'
  function ideas() {
    const out = [];
    for (const t in BUILDINGS) {
      const d = BUILDINGS[t], own = city.buildings.filter((b) => b.type === t && !b.ruin);
      if (d.draw && !own.length) { if (unlocked(t)) out.push(tr(d.name) + '\u00a0+' + d.draw); }
      else if (own.length) {
        // the best one's next level, when it brings more people than that one does
        const best = own.reduce((a, b) => (b.up > a.up ? b : a)), up = nextLevelOf(best), had = def(best).draw || 0;
        if (levelOpen(up) && up.draw > had) out.push(tr(up.name) + '\u00a0+' + (up.draw - had));
      }
    }
    return out.length ? '<p class="more">' + tr('Would bring more people: {list}', { list: '<b>' + out.join(', ') + '</b>' }) + '</p>' : '';
  }

  // a service that is too full, when it is not the first trouble
  function fuller() {
    const full = crowded();
    return full && full.points >= CROWD_TELL ? '<div class="full"><span>👥 ' + tr('Too crowded.') + ' ' + crowdText(full.b) + '</span><button class="btn secondary" data-act="crowd">' + tr('Show it') + '</button></div>' : '';
  }

  function signed(v) { return '<b class="' + (v > 0 ? 'plus' : 'minus') + '">' + (v < 0 ? '−' : '+') + Math.abs(v) + '</b>'; }
  function render() {
    const st = city.stats, draw = cityDraw(), bad = trouble();
    const total = tr('Newcomers: {n} a month', { n: draw.total ? '+' + number(draw.total) : '0' });
    let html = '<h2>👥 ' + tr('People') + '<button class="x" data-act="close" aria-label="Close">✖</button></h2>';
    html += '<p class="lead' + (bad ? ' bad' : '') + '">' + (bad ? bad.text : total) + '</p>';
    if (bad) html += '<div class="btnRow">' + bad.buttons.map(([act, text]) => '<button class="btn" data-act="' + act + '">' + text + '</button>').join('') + '</div>' + (bad.sad ? fuller() : '') + '<p class="sum">' + total + '</p>';
    else html += Festivals.hint() + fuller() + ideas();
    html += '<ul class="parts">' + draw.parts.map((p) => '<li><span>' + tr(p.text) + '</span>' + signed(p.delta) + '</li>').join('') + '</ul>';
    const homes = freeHomes();
    html += '<div class="places"><div class="row total"><span>' + tr('Free homes') + '</span><b>' + tr('{n} places', { n: number(homes.open) }) + '</b></div>';
    if (homes.sad) html += '<div class="row"><span>' + tr('Nobody wants to live there') + '</span><b class="minus">' + tr('{n} places', { n: number(homes.sad) }) + '</b></div>';
    html += '<div class="row"><span>' + tr('Free jobs') + '</span><b>' + number(st.jobs - st.employed) + '</b></div></div>';
    if (bad) html += ideas();
    if (html !== lastHtml) { card.innerHTML = html; lastHtml = html; }
  }
  card.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-act]');
    if (!b) return;
    close();
    if (b.dataset.act === 'faces') People.onShowFaces();
    else if (b.dataset.act === 'crowd') { if (crowded()) People.onShow(crowded().b); }
    else if (b.dataset.act === 'clinicShow') { const full = outOfRoom(); if (full && full.clinic) People.onShow(full.clinic); }
    else if (b.dataset.act === 'hall') { if (standing('hall')) People.onShow(standing('hall'), true); }
    else if (b.dataset.act !== 'close') People.onPick(b.dataset.act);
  });

  // the banner: each of the two at most once a year of a city's life
  let told = {};
  function tell(kind, text) {
    const key = city.seed + ':' + kind;
    if (told[key] !== undefined && city.month >= told[key] && city.month < told[key] + MONTHS_PER_YEAR) return;
    told = Object.assign({}, told, { [key]: city.month });
    Hud.showBanner(text);
  }
  GameEvents.on('newcomers', () => {
    if (!city.buildings.some((b) => b.type === 'house' && b.connected)) return;
    const idle = city.stats.workforce > city.stats.employed;
    if (homesShort() && !freeHomes().sad) tell('full', tr('People want to move in, but every home is full.'));
    else if (homesShort()) tell('none', tr('Nobody wants to live in the free homes: they are too unhappy.'));
    else if (city.stats.thin) tell('none', idle ? tr('Hardly anybody moves in: there is no work. Build a shop or a factory.') : tr('Hardly anybody moves in: the residents are not happy.'));
  });

  function open() { lastHtml = ''; card.hidden = false; render(); }
  function close() { card.hidden = true; }
  function refresh() { if (!card.hidden) render(); }

  return { open, close, refresh, onPick: () => {}, onShowFaces: () => {}, onShow: () => {}, get isOpen() { return !card.hidden; } };
})();
