'use strict';

// City Builder — the Next title card (a tap on the title in the HUD or on the line "Saving for"): what the next title asks
// for and what it brings. On the left the residents, how many months they take at today's newcomers and what the title
// opens; on the right a button for each project: its price, what it does that the others do not, how much of it is
// saved and in how many months the rest will be. A tap on one that is paid for starts it (a building: its ghost on the best free
// lot, waiting for ✔; a level: the card of the building it grows from), on another makes it what the city saves for. After the
// last title it shows the months of all of them. From the Metropolis on the card has a second side, the five stars (sim/stars.js):
// a button for each with its figure, what is missing, and the way to the place where it is won; the button beside the head turns
// the card over. The figures come from sim/titles.js; A button under it all opens the list
// "What can be upgraded now" (ui/upgrades.js). game.js opens the card and gives it onPlace, onShow, onStar and onUpgrades.

const Title = (() => {
  const card = document.getElementById('title');
  let html = '', list = [], side = 'title', stars = [];

  const line = (cls, text) => '<span class="' + cls + '">' + text + '</span>';
  // the project's own line: what it does that the others do not
  const choice = (d, type) => { const { w, h } = BUILDINGS[type], e = d.effect || {}; return d.choice ? tr(d.choice, { draw: '+' + (d.draw || 0), happy: '+' + (e.happy || 0), radius: e.radius || 0, w, h, every: '+' + (d.everyHouse || 0) }) : ''; };
  const STOPS = {
    ruin: () => tr('It has burnt down. Rebuild it.'),
    fire: () => tr('It is on fire.'),
    damaged: () => tr('It is damaged. Repair it.'),
    mends: () => tr('The firefighters are mending it. It is ready next month.'),
    closed: () => tr('It is closed. Open it again.'),
    road: () => tr('It has no road to the highway.')
  };
  // where a project stands: [class, text]
  function standOf(p) {
    if (p.done) return ['ok', '✔ ' + tr('Done')];
    if (p.stop) return ['short', '⚠️ ' + STOPS[p.stop]()];
    const { w, h } = BUILDINGS[p.type];
    if (p.weak) return ['short', '⚠️ ' + tr('No hall would bring enough people yet: tap to see what they need.')];
    const at = !p.b && !hasLot(p.type) && clearingFor(p.type);
    if (at) return ['short', '⚠️ ' + (at.homes ? tr('No free place {w} × {h}. Homes that would have to go: {n}. Tap to see them.', { w, h, n: at.homes }) : tr('No free place {w} × {h}. Buildings that would have to go: {n}. Tap to see them.', { w, h, n: at.list.length }))];
    if (!p.b && !hasLot(p.type)) return ['short', '⚠️ ' + tr('No free lot {w} × {h}: move or sell something.', { w, h })];
    if (!p.short) return ['ok', p.b && p.type === 'worldFair' ? tr('The money is there: tap to choose a hall.') : p.b ? tr('The money is there: tap to upgrade.') : tr('The money is there: tap to build.')];
    const saved = tr('{cost} saved', { cost: money(p.cost - p.short) });
    return ['', saved + ' · ' + (p.months === null ? tr('at today\'s balance never') : tr('the rest in {n} months', { n: number(p.months) }))];
  }
  function projectButton(p, k, goal, pick) {
    const [cls, text] = standOf(p), ready = cls === 'ok' && !p.done, chosen = goal && goal.type === p.type && goal.up === p.up;
    return '<button class="way proj' + (ready ? ' first' : '') + (chosen ? ' goal' : '') + '" data-k="' + k + '" tabindex="-1"' + (p.done ? ' disabled' : '') + '>' +
      '<b><span>' + (p.type === 'worldFair' ? tr('World Fair with {n} halls', { n: p.up }) : tr(p.name)) + (chosen && pick && p.short ? ' <i>' + tr('saving for it') + '</i>' : '') + '</span>' + (p.done || p.stop && !p.cost ? '' : '<em>' + money(p.cost) + '</em>') + '</b>' +
      (pick ? line('does', choice(p.d, p.type)) : p.halls !== undefined && !p.done ? line('does', p.b ? tr('Halls open: {n} of {m}.', { n: p.halls, m: p.up }) : tr('First its grounds, then the halls you choose.')) : '') + line('state ' + cls, text) + '</button>';
  }
  // the titles won so far with the month of each: a strip
  function strip() {
    return '<ul class="titles">' + MILESTONES.map((m, i) => (i && i <= city.milestone && city.titledAt[i] !== undefined ? '<li><i>' + m.icon + '</i>' + tr(m.name) + '<b>' + durationText(city.titledAt[i]) + '</b></li>' : '')).join('') + '</ul>';
  }
  // the names of what a title opens: [tools, levels]
  function opens(index) {
    return [Object.keys(BUILDINGS).filter((k) => BUILDINGS[k].unlock === index).map((k) => BUILDINGS[k]),
      Object.keys(BUILDINGS).flatMap((k) => (k === 'worldFair' ? [] : BUILDINGS[k].levels || []).filter((l) => l.unlock === index))];
  }

  // how many months the residents still take when the newcomers grow with the city, as they do from the Town on
  function monthsFor(left, draw) { const g = city.milestone >= 2 ? DRAW_GROWS : 0; return Math.ceil(g ? (Math.sqrt(draw * draw + 2 * g * left) - draw) / g : left / draw); }
  // ----- the stars -----
  const starCount = () => '⭐ ' + tr('{n} of {m}', { n: stars.filter((s) => s.met).length, m: STARS.length });
  // the five in a row, those the city holds lit: the dialog of the Metropolis, the end of the game
  function starStrip() {
    return '<ul class="stars">' + starStates().map((s) => '<li class="' + (s.met ? 'held' : '') + '" title="' + tr(s.star.name) + '">' + s.star.icon + '</li>').join('') + '</ul>';
  }
  // the figure of a star, and what it needs (Fast has its limit in the words: two dates are too long for a line)
  function starFigure({ star, now, need }) {
    if (star.id === 'fast') return now === undefined ? '—' : durationText(now);
    const f = star.id === 'rich' ? money : number;
    return f(now) + ' / ' + f(need);
  }
  const STAR_TEXT = {
    fast: (s) => tr('A Metropolis within {time}.', { time: durationText(s.need) }) + (s.stop === 'late' ? ' ' + tr('Too late here: try it in the next city.') : ''),
    happy: () => tr('Average happiness: a low tax, and services with room for all.'),
    green: () => tr('Grown trees. Plant new ones and keep the old.') + (city.planted && city.planted.length ? ' ' + tr('Young trees that still grow: {n}.', { n: number(city.planted.length) }) : ''),
    safe: () => { const n = new Set([...unprotected(), ...floodReached()]).size; return tr('Months with nothing burnt down or flooded.') + (n ? ' ' + tr('Buildings in danger: {n}.', { n: number(n) }) : ''); },
    rich: (s) => tr('Left over every month, at a tax of {tax} % or less.', { tax: STAR_RICH_TAX }) + (s.stop === 'tax' ? ' ' + tr('Your tax: {tax} %.', { tax: city.tax }) : '')
  };
  function starButton(s) {
    const lost = s.stop === 'late' || s.stop === 'helped';
    return '<button class="way star' + (s.met ? ' held' : '') + '" data-star="' + s.star.id + '" tabindex="-1"' + (s.star.id === 'fast' || lost ? ' disabled' : '') + '><i>' + s.star.icon + '</i><span class="body"><b><span>' + tr(s.star.name) + (s.met ? '<u> ✔</u>' : '') + '</span><em>' + starFigure(s) + '</em></b>' +
      line('state', s.stop === 'helped' ? tr('On Hard not for a city that the region helped.') : STAR_TEXT[s.star.id](s)) + '</span></button>';
  }

  // the way to the list of all levels the city could buy (ui/upgrades.js)
  const upgradesButton = () => (anyUpgrade() ? '<button class="btn secondary upgrades" data-act="upgrades" tabindex="-1">⬆️ ' + tr('What can be upgraded now') + '</button>' : '');

  function render() {
    const next = nextTitle(), st = city.stats, two = starsOpen();
    stars = two ? starStates() : [];
    const turn = !two ? '' : side === 'stars' ? '<button class="turn" data-act="turn" tabindex="-1">🏛️ ' + (next ? tr('Title') : tr('Titles')) + '</button>' : '<button class="turn" data-act="turn" tabindex="-1">' + starCount() + '</button>';
    const head = (icon, text) => '<h2>' + icon + ' <span>' + text + '</span>' + turn + '<button class="x" data-act="close" tabindex="-1" aria-label="' + tr('Close') + '">✖</button></h2>';
    let out;
    if (two && side === 'stars') {
      list = [];
      out = head('⭐', tr('Stars: {n} of {m}', { n: stars.filter((s) => s.met).length, m: STARS.length })) + '<div class="ways five">' + stars.map(starButton).join('') + '</div>';
    } else if (!next) {
      const m = MILESTONES[city.milestone];
      list = [];
      out = head(m.icon, tr(m.name)) + '<p class="lead">' + tr('The last title of the game. The city goes on as long as you like.') + '</p>' + strip() + upgradesButton();
    } else {
      list = projects();
      const goal = savingFor(), pick = !!next.any && next.any.length > 1, left = next.pop - st.population, draw = cityDraw().total;
      const news = opens(city.milestone + 1).flat().map((d) => tr(d.name)).join(', ');
      out = head(next.icon, tr('Next title: {title}', { title: tr(next.name) })) + '<div class="asks">' +
        '<div class="row"><span>' + tr('Residents') + '</span><b>' + number(st.population) + ' / ' + number(next.pop) + '</b></div>' +
        '<div class="happyBar"><div style="width:' + Math.min(100, st.population / next.pop * 100).toFixed(1) + '%"></div></div>' +
        '<p>' + (left <= 0 ? '✔ ' + tr('Enough residents.') : homesShort() ? tr('Newcomers find no home. Build houses.') : draw > 0 ? tr('{n} newcomers a month: about {m} months.', { n: '+' + number(draw), m: number(monthsFor(left, draw)) }) : tr('Nobody moves in now.')) + '</p>' +
        // the residents' money box (sim/titles.js)
        (city.box > 0 ? '<div class="box"><div class="row"><span>🐷 ' + tr('The residents have put by') + '</span><b>' + money(city.box) + '</b></div><p>' + tr('You have the people but not the money? The residents collect it for you.') + '</p></div>' : '') +
        '<p class="gives">' + (news ? tr('It opens: {list}.', { list: '<b>' + news + '</b>' }) + ' ' : '') + tr('The title brings {n} newcomers a month.', { n: '<b>+' + (DRAW_FAME[city.milestone + 1] - DRAW_FAME[city.milestone]) + '</b>' }) + '</p></div>' +
        (list.length ? '<div class="ways"><p class="which">' + (next.all ? tr('And all of these:') : pick ? (list.some((p) => p.done) ? tr('One of these is done, that is enough:') : tr('One is enough for the title. Each opens something of its own.')) : tr('And a project:')) + '</p>' + list.map((p, k) => projectButton(p, k, goal, !next.all)).join('') + upgradesButton() + '</div>' : upgradesButton());
    }
    if (out !== html) { card.innerHTML = html = out; card.classList.toggle('many', list.length > 3); fit(); }
  }
  // on a low screen the way to the list of upgrades moves to the left column when the projects need the room beside it.
  // the five stars on a low screen: when they are too high under a bar of two lines, the head takes the free sixth place among them
  // (game.js calls it too when the HUD or the toolbar gets higher under an open card)
  function fit() {
    if (card.hidden) return;
    card.classList.remove('tight');
    const up = card.querySelector('.ways .upgrades, .asks .upgrades'), long = () => card.scrollHeight > card.clientHeight;
    if (up) { card.querySelector('.ways').append(up); if (window.innerHeight <= 500 && long()) card.querySelector('.asks').append(up); }
    if (side === 'stars' && long()) card.classList.add('tight');
  }

  mouseOnly(card);
  card.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.act === 'close') { close(); return; }
    if (b.dataset.act === 'turn') { Sfx.click(); open(side === 'stars' ? 'title' : 'stars'); return; }
    if (b.dataset.act === 'upgrades') { Sfx.click(); Title.onUpgrades(); return; }
    if (b.dataset.star) { Title.onStar(b.dataset.star); return; }
    const p = list[+b.dataset.k];
    if (!p || p.done) return;
    if (p.stop) { Title.onShow(p.b); return; }
    setGoal(p);
    if (p.weak) { Title.onShow(p.b); return; }
    // no lot is free: the one where the fewest people live is shown, with what would have to go from it
    const room = !p.b && !hasLot(p.type) && clearingFor(p.type);
    if (room) { close(); Title.onPlace({ type: p.type, x: room.x, y: room.y, clear: true }); return; }
    if (p.short) { Sfx.click(); render(); return; }
    if (p.b) { Title.onShow(p.b); return; }
    const at = bestLot(p.type);
    if (!at) { render(); return; }
    close();
    Title.onPlace({ type: p.type, x: at.x, y: at.y });
  });

  // `to`: 'title' or 'stars'; without it the next title, and when there is none any more, the stars
  function open(to) { side = to || (nextTitle() ? 'title' : 'stars'); html = ''; card.hidden = false; card.scrollTop = 0; render(); }
  function close() { card.hidden = true; }
  function refresh() { if (!card.hidden) render(); }

  return { open, close, refresh, fit, strip, starStrip, starFigure, opens, onPlace: () => {}, onShow: () => {}, onStar: () => {}, onUpgrades: () => {}, get isOpen() { return !card.hidden; } };
})();
