'use strict';

// City Builder — the card about the building picked on the map. From the top: what is wrong with it and the button that
// helps (nobody wants to live here, no road, damaged), its figures (a house: residents, happiness and what it is made of,
// when it grows; others: workers, upkeep), the upgrade as a now → after table with its button (or when it opens),
// Demolish, and what the building is, last. game.js opens it on a tap and refreshes it while it is open.

const Info = (() => {
  const card = document.getElementById('info');
  let b = null;
  let lastHtml = '';

  function happyColor(h) { return h >= 70 ? '#66bb6a' : h >= 50 ? '#c0ca33' : h >= MOVE_IN_HAPPINESS ? '#fdd835' : '#ef5350'; }
  const signed = (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v);
  const button = (act, text, cls = 'secondary') => '<button class="btn ' + cls + '" data-act="' + act + '">' + text + '</button>';
  const row = (label, value) => '<div class="row"><span>' + label + '</span><b>' + value + '</b></div>';
  // under a button the money does not cover
  const short = (cost) => (city.money < cost ? '<p class="short">' + tr('You need {cost} more.', { cost: money(cost - city.money) }) + '</p>' : '');
  const upkeepOf = (d) => Math.round(d.upkeep * DIFFICULTY[city.difficulty].upkeepMul);

  // the next level of a building: its numbers now and then, its name, text and title that opens it, and whether it can be
  // bought now; null when it has none. The only place here that knows how the levels are kept (data/buildings.js, sim/state.js)
  function nextLevel() {
    const check = upgradeCheck(b), up = BUILDINGS[b.type].upgrade;
    return check && { now: def(b), then: UPGRADED[b.type], name: up.name, desc: up.desc, unlock: up.unlock, open: upgradeUnlocked(b.type), cost: check.cost, ok: check.ok };
  }

  // the lines of the next level's table: the figure of a building's numbers d, how it is written and which way is better.
  // Only the lines that change are shown; a new number of data/buildings.js gets its line here.
  const reachOf = (d) => d.cover || (d.effect ? d.effect.radius : 0);
  const UPGRADE_ROWS = [
    { name: () => tr('Jobs'), of: (d) => d.jobs || 0, text: number, better: () => 1 },
    { name: () => tr('Reach, tiles'), of: reachOf, text: number, better: (d) => (d.effect && d.effect.happy < 0 ? -1 : 1) },
    { name: () => tr('Happiness of the houses'), of: (d) => (d.effect ? d.effect.happy : 0), text: signed, better: () => 1 },
    { name: () => tr('Newcomers a month'), of: (d) => d.draw || 0, text: signed, better: () => 1 },
    { name: () => tr('Upkeep a month'), of: upkeepOf, text: money, better: () => -1 }
  ];
  function levelTable({ now, then }) {
    let html = '<table><tr><th></th><th>' + tr('Now') + '</th><th>' + tr('After') + '</th></tr>';
    for (const r of UPGRADE_ROWS) {
      const a = r.of(now), z = r.of(then);
      if (a === z) continue;
      html += '<tr><td>' + r.name() + '</td><td>' + r.text(a) + '</td><td class="' + ((z - a) * r.better(now) > 0 ? 'plus' : 'minus') + '">' + r.text(z) + '</td></tr>';
    }
    return html + '</table>';
  }

  // a house nobody moves into: the strongest minus, and the button that takes the player to what helps against it
  function unwanted(hp) {
    const worst = hp.parts.filter((p) => p.delta < 0).sort((p, q) => p.delta - q.delta)[0];
    const has = (text) => hp.parts.some((p) => p.text === text);
    let html = '<div class="trouble"><div><p>☹️ ' + (worst ? tr('Nobody wants to live here: {reason} {n}.', { reason: tr(worst.text), n: signed(worst.delta) }) : tr('Nobody wants to live here.')) + '</p>' +
      '<p class="need">' + tr('It needs happiness {n}.', { n: MOVE_IN_HAPPINESS }) + '</p></div>';
    if (worst && worst.text === 'High taxes') html += button('budget', tr('Lower the tax'), 'default');
    else if (worst && worst.text === 'Not enough jobs') html += button('tool:shop', tr('Build a shop'), 'default');
    else if (!has('Park nearby')) html += button('tool:park', tr('Build a park'), 'default');
    else if (!has('Shop nearby')) html += button('tool:shop', tr('Build a shop'), 'default');
    return html + '</div>';
  }
  // what is wrong with the building, with the way out
  function trouble(hp) {
    if (b.fire) return '<div class="trouble"><div><p>🔥 ' + tr('On fire!') + '</p></div></div>';
    if (b.damaged) return '<div class="trouble"><div><p>🔧 ' + tr('Damaged: it does not work until it is repaired.') + '</p></div>' + button('repair', tr('Repair') + ' · ' + money(repairCost(b)), 'default') + short(repairCost(b)) + '</div>';
    if (!b.connected && b.type !== 'embankment' && b.type !== 'park') return '<div class="trouble"><div><p>🚧 ' + tr('No road to the highway: nobody can get here.') + '</p></div>' + button('tool:road', tr('Draw a road'), 'default') + '</div>';
    return hp && Scene.unwanted(b) ? unwanted(hp) : '';
  }
  function growth(hp) {
    const need = GROW_AT[b.level];
    if (b.level >= 3 || b.damaged || !b.connected || Scene.unwanted(b)) return '';
    const text = b.level === 2 && !hp.parts.some((p) => p.text === 'School nearby') ? tr('Needs a school nearby to become an apartment block.')
      : hp.value < need || b.residents < HOUSE_CAPACITY[b.level] ? tr('It grows when it is full and its happiness is {n}.', { n: need })
      : city.stats.unemployment > GROW_MAX_UNEMPLOYMENT ? tr('It will grow when the city has work for everyone.')
      : tr('Happy and full — it will grow soon!');
    return '<p class="grow">' + text + '</p>';
  }

  function render() {
    if (!b) return;
    const d = def(b), house = b.type === 'house';
    const next = nextLevel(), canUp = next && next.open;
    const head = (name, small) => '<h2><span>' + name + (small ? ' <small>' + small + '</small>' : '') + '</span><button class="x" data-act="close" aria-label="' + tr('Close') + '">✖</button></h2>';
    let html;
    if (b.ruin) {
      html = head(tr('Ruins')) + '<p>' + tr('Burnt down. Clear it with the bulldozer.') + '</p>';
    } else if (house) {
      const hp = houseHappiness(b);
      html = head(tr(HOUSE_LEVEL_NAMES[b.level]), tr('Level') + ' ' + b.level + ' / 3') + trouble(hp) +
        '<div class="pairs">' + row(tr('Residents'), b.residents + ' / ' + HOUSE_CAPACITY[b.level]) + row(tr('Happiness'), Math.round(hp.value)) + '</div>' +
        '<div class="happyBar"><div style="width:' + hp.value + '%;background:' + happyColor(hp.value) + '"></div></div>' +
        '<ul class="parts">' + hp.parts.map((p) => '<li><span>' + tr(p.text) + '</span><b class="' + (p.delta >= 0 ? 'plus' : 'minus') + '">' + signed(p.delta) + '</b></li>').join('') + '</ul>' + growth(hp);
    } else {
      // the upkeep is a line of the upgrade's table when there is one
      html = head(tr(d.name)) + trouble(null) + (d.jobs ? row(tr('Workers'), b.workers + ' / ' + jobsOf(b)) : '') +
        (d.upkeep && !canUp ? row(tr('Upkeep a month'), money(upkeepOf(d))) : '');
    }
    if (canUp) html += '<div class="upgrade"><b>' + tr(next.name) + '</b>' + levelTable(next) + '<p class="desc">' + tr(next.desc) + '</p>' +
      button('upgrade', tr('Upgrade') + ' · ' + money(next.cost), b.damaged || b.fire || !next.ok ? 'secondary' : 'default') +
      (b.damaged || b.fire ? '<p class="short">' + tr('Repair it first') + '</p>' : short(next.cost)) + '</div>';
    html += '<div class="btnRow">' + button('demolish', (b.ruin ? tr('Clear') : tr('Demolish')) + ' · ' + costText(demolishCost(b)), b.ruin ? 'default' : 'secondary') + '</div>';
    if (next && !canUp) html += '<p class="fine">🔒 ' + tr('{tool} opens when the city becomes a {title}', { tool: tr(next.name), title: tr(MILESTONES[next.unlock].name) }) + '</p>';
    if (!b.ruin) html += '<p class="fine' + (house ? ' home' : '') + '">' + tr(d.desc) + '</p>';
    if (html !== lastHtml) { card.innerHTML = html; lastHtml = html; }
  }

  card.addEventListener('mousedown', (e) => { if (e.target.closest('button')) e.preventDefault(); });   // no focus: Enter must not buy a second time
  card.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-act]');
    if (!btn || !b) return;
    const act = btn.dataset.act;
    if (act === 'close') close();
    else if (act === 'repair') { repair(b); render(); }
    else if (act === 'upgrade') { upgrade(b); render(); }
    else if (act === 'demolish') { if (demolish(b)) close(); }
    else if (act === 'budget') { close(); Budget.open(); }
    else if (act.startsWith('tool:')) Toolbar.pick(act.slice(5), true);          // the pick closes the card
  });

  function open(building) { b = building; lastHtml = ''; card.hidden = false; card.scrollTop = 0; render(); }
  function close() { b = null; card.hidden = true; Info.onClose(); }
  function refresh() {
    if (!b) return;
    if (!run.byId.has(b.id)) { close(); return; }
    render();
  }

  return { open, close, refresh, onClose: () => {}, get building() { return b; } };
})();
