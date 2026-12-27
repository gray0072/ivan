'use strict';

// City Builder — the Next title card (a tap on the title in the HUD or on the line "Saving for"): what the next title asks
// for and what it brings. On the left the residents, how many months they take at today's newcomers and what the title
// opens; on the right a button for each project: its price, what it does that the others do not, how much of it is
// saved and in how many months the rest will be. A tap on one that is paid for starts it (a building: its ghost on the best free
// lot, waiting for ✔; a level: the card of the building it grows from), on another makes it what the city saves for. After the
// last title it shows the months of all of them. The figures come from sim/titles.js; game.js opens it and gives it onPlace and onShow.

const Title = (() => {
  const card = document.getElementById('title');
  let html = '', list = [];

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
    if (!p.b && !hasLot(p.type)) return ['short', '⚠️ ' + tr('No free lot {w} × {h}: move or sell something.', { w, h })];
    if (!p.short) return ['ok', p.b ? tr('The money is there: tap to upgrade.') : tr('The money is there: tap to build.')];
    const saved = tr('{cost} saved', { cost: money(Math.max(0, city.money)) });
    return ['', saved + ' · ' + (p.months === null ? tr('at today\'s balance never') : tr('the rest in {n} months', { n: number(p.months) }))];
  }
  function projectButton(p, k, goal, pick) {
    const [cls, text] = standOf(p), ready = cls === 'ok' && !p.done, chosen = goal && goal.type === p.type && goal.up === p.up;
    return '<button class="way proj' + (ready ? ' first' : '') + (chosen ? ' goal' : '') + '" data-k="' + k + '" tabindex="-1"' + (p.done ? ' disabled' : '') + '>' +
      '<b><span>' + tr(p.name) + (chosen && pick ? ' <i>' + tr('saving for it') + '</i>' : '') + '</span>' + (p.done || p.stop && !p.cost ? '' : '<em>' + money(p.cost) + '</em>') + '</b>' +
      (pick ? line('does', choice(p.d, p.type)) : '') + line('state ' + cls, text) + '</button>';
  }
  // the titles won so far with the month of each: a strip
  function strip() {
    return '<ul class="titles">' + MILESTONES.map((m, i) => (i && i <= city.milestone && city.titledAt[i] !== undefined ? '<li><i>' + m.icon + '</i>' + tr(m.name) + '<b>' + durationText(city.titledAt[i]) + '</b></li>' : '')).join('') + '</ul>';
  }
  // the names of what a title opens: [tools, levels]
  function opens(index) {
    return [Object.keys(BUILDINGS).filter((k) => BUILDINGS[k].unlock === index).map((k) => BUILDINGS[k]),
      Object.keys(BUILDINGS).flatMap((k) => (BUILDINGS[k].levels || []).filter((l) => l.unlock === index))];
  }

  function render() {
    const next = nextTitle(), st = city.stats;
    const head = (icon, text) => '<h2>' + icon + ' <span>' + text + '</span><button class="x" data-act="close" tabindex="-1" aria-label="' + tr('Close') + '">✖</button></h2>';
    let out;
    if (!next) {
      const m = MILESTONES[city.milestone];
      list = [];
      out = head(m.icon, tr(m.name)) + '<p class="lead">' + tr('The last title of the game. The city goes on as long as you like.') + '</p>' + strip();
    } else {
      list = projects();
      const goal = savingFor(), pick = !!next.any && next.any.length > 1, left = next.pop - st.population, draw = cityDraw().total;
      const news = opens(city.milestone + 1).flat().map((d) => tr(d.name)).join(', ');
      out = head(next.icon, tr('Next title: {title}', { title: tr(next.name) })) + '<div class="asks">' +
        '<div class="row"><span>' + tr('Residents') + '</span><b>' + number(st.population) + ' / ' + number(next.pop) + '</b></div>' +
        '<div class="happyBar"><div style="width:' + Math.min(100, st.population / next.pop * 100).toFixed(1) + '%"></div></div>' +
        '<p>' + (left <= 0 ? '✔ ' + tr('Enough residents.') : homesShort() ? tr('Newcomers find no home. Build houses.') : draw > 0 ? tr('{n} newcomers a month: about {m} months.', { n: '+' + number(draw), m: number(Math.ceil(left / draw)) }) : tr('Nobody moves in now.')) + '</p>' +
        '<p class="gives">' + (news ? tr('It opens: {list}.', { list: '<b>' + news + '</b>' }) + ' ' : '') + tr('The title brings {n} newcomers a month.', { n: '<b>+' + (DRAW_FAME[city.milestone + 1] - DRAW_FAME[city.milestone]) + '</b>' }) + '</p></div>' +
        (list.length ? '<div class="ways"><p class="which">' + (next.all ? tr('And all of these:') : pick ? tr('And one of these, you choose:') : tr('And this:')) + '</p>' + list.map((p, k) => projectButton(p, k, goal, !next.all)).join('') + '</div>' : '');
    }
    if (out !== html) { card.innerHTML = html = out; card.classList.toggle('many', list.length > 3); }
  }

  mouseOnly(card);
  card.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.act === 'close') { close(); return; }
    const p = list[+b.dataset.k];
    if (!p || p.done) return;
    if (p.stop) { Title.onShow(p.b); return; }
    setGoal(p);
    if (p.short) { Sfx.click(); render(); return; }
    if (p.b) { Title.onShow(p.b); return; }
    const at = bestLot(p.type);
    if (!at) { render(); return; }
    close();
    Title.onPlace({ type: p.type, x: at.x, y: at.y });
  });

  function open() { html = ''; card.hidden = false; card.scrollTop = 0; render(); }
  function close() { card.hidden = true; }
  function refresh() { if (!card.hidden) render(); }

  return { open, close, refresh, strip, opens, onPlace: () => {}, onShow: () => {}, get isOpen() { return !card.hidden; } };
})();
