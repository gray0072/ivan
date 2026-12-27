'use strict';

// City Builder — the screens over the map: the start menu (continue, difficulty, the kind of map, sound, how to
// play, records), the pause dialog, the milestone dialog, the end of the game (the headline over the city that has become the
// Capital, then what became of it) and the "new city?" question; plus the date and duration texts the HUD shares. game.js wires their buttons to the
// flow; arrow keys move the focus between the visible buttons (moveFocus / pressDefault).

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DIFFICULTY_TEXT = {
  easy: 'More money at the start, more newcomers, higher taxes, cheaper upkeep, and disasters are rare. After {n} months in debt the region helps.',
  medium: 'A normal city: some fires and floods. After {n} months in debt the region helps.',
  hard: 'Little money, fewer newcomers, lower taxes, costly upkeep, frequent disasters. After {n} months in debt the region helps, but only a little.'
};
const MAP_NAMES = { random: 'Random', river: 'River', lakes: 'Lakes', forest: 'Forest', plain: 'Plain' };
// what each kind of map asks of the player: under the row on the start screen, and in the first steps of a new city
const MAP_TEXT = {
  random: 'Another land every time.',
  river: 'Homes by the water are happier, but in spring it floods. A bridge leads to the other bank.',
  lakes: 'Shores everywhere: happy homes by the water, and walls to build against floods.',
  forest: 'Homes among trees are happier: keep some groves between the streets.',
  plain: 'Free land, but no free happiness: parks and shops from the first street on.'
};
const DIFFICULTY_NAMES = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };

function dateText(month) {
  return tr('{month}, Year {year}', { month: tr(MONTH_NAMES[month % MONTHS_PER_YEAR]), year: Math.floor(month / MONTHS_PER_YEAR) + 1 });
}
function durationText(months) {
  const y = Math.floor(months / MONTHS_PER_YEAR), m = months % MONTHS_PER_YEAR;
  return y ? tr('{y} y {m} mo', { y, m }) : tr('{n} mo', { n: m });
}

const HEADLINE_MS = 5000;      // the city and its fireworks are seen this long before the panel comes over them

const Screens = (() => {
  const overlay = document.getElementById('overlay');
  const panels = {
    menu: document.getElementById('menu'),
    pause: document.getElementById('pausePanel'),
    milestone: document.getElementById('milestonePanel'),
    headline: document.getElementById('headline'),
    capital: document.getElementById('capitalPanel'),
    confirm: document.getElementById('confirmPanel')
  };
  let current = null;
  let difficulty = Storage.difficulty();
  let mapKind = Storage.mapKind();

  function show(name) {
    overlay.style.display = 'flex';
    for (const k in panels) panels[k].hidden = k !== name;
    current = name;
    overlay.classList.toggle('clear', name === 'headline');      // the city is seen behind the headline
    document.body.classList.add('inScreen');                     // the alerts, the chip and the messages wait
    if (name === 'menu') renderMenu();
    syncSound();
    requestAnimationFrame(() => { overlay.scrollTop = 0; });     // not here: it would lay the whole dialog out at once
  }
  // The first layout of the new-title dialog loads the emoji font: a third of a second on a phone, in the middle of the
  // game. So it is laid out once in the menu, unseen (all in one go, nothing of it is painted).
  function warmUp() {
    if (current !== 'menu') return;
    const p = panels.milestone, rec = p.querySelector('.msRecord'), was = rec.hidden;
    document.getElementById('msBigIcon').textContent = MILESTONES.map((m) => m.icon).join('');
    p.style.cssText = 'position:absolute;visibility:hidden';
    p.hidden = rec.hidden = false;
    void p.offsetHeight;
    p.hidden = true;
    rec.hidden = was;
    p.style.cssText = '';
  }
  setTimeout(warmUp, 600);
  function hide() {
    overlay.style.display = 'none';
    document.body.classList.remove('inScreen');
    current = null;
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  }

  // a row of Easy / Medium / Hard toggles; picking one remembers it
  function diffRow(el, textEl) {
    el.innerHTML = DIFFICULTY_ORDER.map((d) =>
      '<button class="btn toggle' + (d === difficulty ? ' on' : '') + '" data-diff="' + d + '">' + tr(DIFFICULTY_NAMES[d]) + '</button>').join('');
    if (textEl) textEl.textContent = tr(DIFFICULTY_TEXT[difficulty], { n: DIFFICULTY[difficulty].debtMonths });
  }
  // … and one of the kinds of map
  function mapRow(id) {
    document.getElementById(id).innerHTML = ['random', ...MAP_KINDS].map((k) =>
      '<button class="btn toggle' + (k === mapKind ? ' on' : '') + '" data-map="' + k + '">' + tr(MAP_NAMES[k]) + '</button>').join('');
    document.getElementById(id + 'Text').textContent = tr(MAP_TEXT[mapKind]);
  }
  function pickMap(k) {
    mapKind = k;
    Storage.setMapKind(k);
    mapRow('menuMap');
    mapRow('confirmMap');
    Screens.onMap(k);
  }
  function pickDifficulty(d) {
    difficulty = d;
    Storage.setDifficulty(d);
    diffRow(document.getElementById('menuDiff'), document.getElementById('menuDiffText'));
    diffRow(document.getElementById('confirmDiff'));
  }
  overlay.addEventListener('click', (e) => {
    const b = e.target.closest('[data-diff]');
    if (b) pickDifficulty(b.dataset.diff);
    const m = e.target.closest('[data-map]');
    if (m) pickMap(m.dataset.map);
    const r = e.target.closest('[data-record]');
    if (r) { recordAt = r.dataset.record.split(' '); renderRecords(); document.querySelector('#recordCells .on').focus(); }
    const s = e.target.closest('[data-sound]');
    if (s) { setSound(s.dataset.sound === 'on'); syncSound(); }
  });
  function syncSound() {
    document.querySelectorAll('[data-sound]').forEach((b) => b.classList.toggle('on', (b.dataset.sound === 'on') === soundOn));
  }

  function renderMenu() {
    const saved = Storage.loadCity();
    const box = document.getElementById('continueBox');
    box.hidden = !saved;
    if (saved) {
      const pop = saved.stats ? saved.stats.population : 0;
      document.getElementById('saveInfo').textContent = tr('{name} · {pop} residents · {date} · {difficulty}',
        { name: saved.name, pop: number(pop), date: dateText(saved.month), difficulty: tr(DIFFICULTY_NAMES[saved.difficulty]) }) + ' · ' + tr(MAP_NAMES[saved.mapKind]) + (saved.rescues ? ' · ' + tr('🤝 helped by the region: {n}', { n: saved.rescues }) : '');
    }
    document.getElementById('newBtn').classList.toggle('default', !saved);
    diffRow(document.getElementById('menuDiff'), document.getElementById('menuDiffText'));
    mapRow('menuMap');
    renderRecords();
  }

  // The records: a cell for every kind of map and level that has some, with its highest title, the time to it and its stars; a tap
  // on one shows all its figures under the table. Four kinds x three levels x six titles do not fit on a phone at once
  let recordAt = null;           // the cell that is open: [kind, difficulty]
  function renderRecords() {
    const all = Storage.records(), of = (k, d) => (all[k] && all[k][d] && Object.keys(all[k][d]).length ? all[k][d] : null);
    const cells = MAP_KINDS.flatMap((k) => DIFFICULTY_ORDER.filter((d) => of(k, d)).map((d) => [k, d]));
    document.getElementById('records').hidden = !cells.length;
    if (!cells.length) return;
    const last = city && cells.find(([k, d]) => k === city.mapKind && d === city.difficulty);     // at first that of the saved city
    if (!recordAt || !of(...recordAt)) recordAt = last || cells[0];
    const cell = (k, d) => {
      const r = of(k, d), top = r && MILESTONES.filter((m) => r[m.id] !== undefined).pop();
      return '<td>' + (r ? '<button class="cell' + (k === recordAt[0] && d === recordAt[1] ? ' on' : '') + '" data-record="' + k + ' ' + d + '"><b>' + (top ? durationText(r[top.id]) : number(r.maxPop)) + '</b><span>' + (top ? top.icon : '👥') +
        (r.stars ? ' ⭐ ' + tr('{n} of {m}', { n: r.stars, m: STARS.length }) : '') + '</span></button>' : '—') + '</td>';
    };
    document.querySelector('#recordCells thead').innerHTML = '<tr><th></th>' + DIFFICULTY_ORDER.map((d) => '<th>' + tr(DIFFICULTY_NAMES[d]) + '</th>').join('') + '</tr>';
    document.querySelector('#recordCells tbody').innerHTML = MAP_KINDS.filter((k) => cells.some((c) => c[0] === k)).map((k) => '<tr><td>' + tr(MAP_NAMES[k]) + '</td>' + DIFFICULTY_ORDER.map((d) => cell(k, d)).join('') + '</tr>').join('');
    // one city's worth of figures; 🤝: a record of a city the region had to help
    const r = of(...recordAt), line = (name, id, text) => (r[id] === undefined ? '' : '<li><span>' + name + '</span><b>' + text(r[id]) + (r.helped && r.helped[id] ? ' 🤝' : '') + '</b></li>');
    document.getElementById('recordName').textContent = tr(MAP_NAMES[recordAt[0]]) + ' · ' + tr(DIFFICULTY_NAMES[recordAt[1]]);
    document.getElementById('recordList').innerHTML = MILESTONES.slice(1).map((m) => line(m.icon + ' ' + tr(m.name), m.id, durationText)).join('') + line('👥 ' + tr('Residents'), 'maxPop', number) + line('⭐ ' + tr('Stars'), 'stars', (n) => tr('{n} of {m}', { n, m: STARS.length }));
    document.getElementById('recordsHelp').hidden = !(r.helped && Object.keys(r.helped).length);
  }

  function showMilestone(e) {
    const m = MILESTONES[e.index];
    document.getElementById('msBigIcon').textContent = m.icon;
    document.getElementById('msTitle').textContent = tr('{name} is now a {title}!', { name: city.name, title: tr(m.name) });
    const [built, ups] = Title.opens(e.index), opened = built.concat(Object.values(TOOL_INFO).filter((d) => d.unlock === e.index));      // Plant trees is a tool, not a building
    const lines = [];
    if (opened.length) lines.push(tr('New: {list}', { list: '<b>' + opened.map((d) => tr(d.name)).join(', ') + '</b>' }));
    if (ups.length) lines.push(tr('Upgrades: {list}', { list: '<b>' + ups.map((l) => tr(l.name)).join(', ') + '</b>' }), tr('Tap a building to upgrade it.'));
    // what draws people from now on: the title itself, and the attractions it opened
    lines.push(tr('A {title} is better known: {n} more newcomers every month.', { title: tr(m.name), n: DRAW_FAME[e.index] - DRAW_FAME[e.index - 1] }));
    const draws = opened.concat(ups).filter((d) => d.draw);
    if (draws.length) lines.push(tr('New people will also come for: {list}', { list: draws.map((d) => tr(d.name) + ' +' + d.draw).join(', ') }));
    // what comes after it, so that nobody has to look for it
    const next = MILESTONES[e.index + 1];
    if (next) {
      const names = needsOf(next).map((n) => tr(LEVELS[n.type][n.up].name)).join(', ');
      const text = { title: tr(next.name), n: number(next.pop), list: names };
      lines.push(next.all ? tr('Next: {title}, with {n} residents and all of these: {list}.', text) : needsOf(next).length > 1 ? tr('Next: {title}, with {n} residents and one of these: {list}.', text) : tr('Next: {title}, with {n} residents and this: {list}.', text));
    }
    if (e.index === STAR_TITLE) lines.push(tr('And five stars to win from now on: tap the title to see how.') + Title.starStrip());
    document.getElementById('msUnlocks').innerHTML = lines.join('<br>');
    figures(document.getElementById('milestonePanel'), e);
    show('milestone');
  }
  // the time it took, the best one, and what keeps a city out of the records
  function figures(panel, e) {
    const el = (name) => panel.querySelector('.' + name);
    el('msTime').textContent = durationText(e.months);
    el('msBestLabel').textContent = tr('Best ({difficulty})', { difficulty: tr(DIFFICULTY_NAMES[city.difficulty]) });
    el('msBest').textContent = e.record ? durationText(e.record.best) : '—';
    el('msRecord').hidden = !(e.record && e.record.isNew);
    el('msHelped').hidden = !city.rescues;
    el('msHelped').textContent = tr('🤝 With the region\'s help: {n}', { n: city.rescues || 0 });
    el('msCheat').hidden = !city.cheated;
    el('msOld').hidden = city.cheated || Storage.counts(city);
  }

  // ---------- the end of the game: the city first, under its headline, then what became of it ----------
  let ending = null, endingT = 0;
  function showCapital(e) {
    ending = e;
    document.getElementById('hlText').textContent = tr('{name} is the Capital!', { name: city.name });
    show('headline');
    clearTimeout(endingT);
    endingT = setTimeout(capitalPanel, HEADLINE_MS);
  }
  function capitalPanel() {
    clearTimeout(endingT);
    if (current !== 'headline') return;
    const st = city.stats, homes = city.buildings.filter((b) => b.type === 'house' && !b.ruin).length, towers = city.buildings.filter((b) => b.type === 'house' && !b.ruin && b.level === TOWER_LEVEL).length;
    document.getElementById('capTitle').textContent = tr('{name} is the Capital!', { name: city.name });
    document.getElementById('capText').textContent = tr('It began with a road from the highway. Today {n} people live here.', { n: number(st.population) });
    const box = (name, value) => '<div class="stat"><span>' + name + '</span><b>' + value + '</b></div>';
    document.getElementById('capCity').innerHTML = box(tr('Homes'), number(homes)) + (towers ? box(tr('Towers'), number(towers)) : '') + box(tr('Other buildings'), number(city.buildings.filter((b) => !b.ruin).length - homes)) +
      box(tr('People at work'), number(st.employed)) + box(tr('Happiness'), Math.round(averageHappiness()));
    document.getElementById('capTitles').innerHTML = Title.strip() + '<p class="starsHead">⭐ ' + tr('Stars: {n} of {m}', { n: starStates().filter((s) => s.met).length, m: STARS.length }) + '</p>' + Title.starStrip();
    figures(document.getElementById('capitalPanel'), ending);
    show('capital');
  }
  overlay.addEventListener('click', () => { if (current === 'headline') capitalPanel(); });

  function confirmNew(saved) {
    document.getElementById('confirmText').textContent = tr('Your saved city {name} will be lost.', { name: saved.name });
    diffRow(document.getElementById('confirmDiff'));
    mapRow('confirmMap');
    show('confirm');
  }

  // ---------- the keyboard in the menus ----------
  function visibleButtons() {
    if (!current || current === 'headline') return [];
    return [...panels[current].querySelectorAll('button')].filter((b) => b.offsetParent !== null);
  }
  function moveFocus(dx, dy) {
    const list = visibleButtons();
    if (!list.length) return;
    const from = list.includes(document.activeElement) ? document.activeElement : list.find((b) => b.classList.contains('default')) || list[0];
    if (from !== document.activeElement && !list.includes(document.activeElement)) { from.focus(); if (!dx && !dy) return; }
    const r0 = from.getBoundingClientRect(), cx = r0.left + r0.width / 2, cy = r0.top + r0.height / 2;
    let best = null, bestD = Infinity;
    for (const b of list) {
      if (b === from) continue;
      const r = b.getBoundingClientRect(), bx = r.left + r.width / 2, by = r.top + r.height / 2;
      const ax = bx - cx, ay = by - cy;
      if (dx && Math.sign(ax) !== dx || dy && Math.sign(ay) !== dy) continue;
      if (dx && Math.abs(ax) < 2 || dy && Math.abs(ay) < 2) continue;
      const d = dx ? Math.abs(ax) + Math.abs(ay) * 3 : Math.abs(ay) + Math.abs(ax) * 3;
      if (d < bestD) { bestD = d; best = b; }
    }
    if (best) best.focus();
  }
  function pressDefault() {
    if (current === 'headline') { capitalPanel(); return; }
    const list = visibleButtons();
    const b = list.includes(document.activeElement) ? document.activeElement : list.find((x) => x.classList.contains('default'));
    if (b) b.click();
  }

  return { show, hide, showMilestone, showCapital, confirmNew, renderMenu, moveFocus, pressDefault, syncSound,
    get current() { return current; }, get difficulty() { return difficulty; }, get mapKind() { return mapKind; }, onMap: () => {} };
})();
