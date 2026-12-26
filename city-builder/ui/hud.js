'use strict';

// City Builder — the bar at the top (money, population and newcomers, date, the title with the figures
// of the next one, the speed buttons) and the alerts under it (a fire with "Show me", the flood, the damaged buildings
// with "Repair all", the debt). game.js calls Hud.update every frame and fills Hud.onShowMe.

const Hud = (() => {
  const el = (id) => document.getElementById(id);
  const root = el('hud'), alerts = el('alerts');
  const speeds = document.querySelectorAll('.speeds button');
  const last = {};                    // what each part shows now
  let alertKey = '';
  const set = (id, text) => { if (last[id] !== text) { last[id] = text; el(id).textContent = text; } };

  // the alerts stand right under the bar, however many lines it takes on this screen
  new ResizeObserver(() => { alerts.style.top = root.offsetTop + root.offsetHeight + 6 + 'px'; }).observe(root);

  // what the bar and the alerts show, as one line: while it stays the same nothing is touched
  // (fires, damage and residents all count run.rev up)
  let shown = '';
  function update() {
    const st = city.stats;
    const now = [city.seed, run.rev, city.money, city.month, city.milestone, city.debtMonths, run.speed, city.flood ? 1 : 0].join();
    if (now === shown) return;
    shown = now;
    set('money', money(city.money));
    const debt = city.money < 0;
    if (last.debt !== debt) { last.debt = debt; el('moneyBtn').classList.toggle('debt', debt); }
    set('pop', number(st.population));
    set('draw', st.draw ? '+' + number(st.draw) : '0');
    // red: nobody wants to come; orange: they come and find no home
    const flow = !st.draw ? 'none' : homesShort() ? 'full' : '';
    if (last.flow !== flow) { last.flow = flow; el('draw').className = flow; }
    set('date', dateText(city.month));
    const m = MILESTONES[city.milestone], next = MILESTONES[city.milestone + 1];
    set('msIcon', m.icon);
    set('msName', tr(m.name) + (next ? ' · ' + number(st.population) + ' / ' + number(next.pop) : ''));
    const p = next ? clamp((st.population - m.pop) / (next.pop - m.pop), 0, 1) : 1;
    const width = (p * 100).toFixed(1) + '%', title = next ? tr('{pop} residents to become a {title}', { pop: number(next.pop), title: tr(next.name) }) : '';
    if (last.fill !== width) el('msFill').style.width = last.fill = width;
    if (last.title !== title) el('msFill').parentNode.title = last.title = title;
    if (last.speed !== run.speed) { last.speed = run.speed; speeds.forEach((b) => b.classList.toggle('on', +b.dataset.speed === run.speed)); }
    updateAlerts();
  }

  function updateAlerts() {
    const fires = city.buildings.filter((b) => b.fire);
    const damaged = damagedBuildings();
    const debt = city.money < 0 ? DIFFICULTY[city.difficulty].debtMonths - city.debtMonths : 0;
    const items = [];
    if (fires.length) items.push({ cls: 'fire', text: tr('🔥 Fire! {n} burning', { n: fires.length }), btn: tr('Show me'), act: 'fire' });
    if (city.flood) items.push({ cls: 'flood', text: tr('🌊 The river is flooding!') });
    if (damaged.length) items.push({ cls: '', text: tr('🔧 {n} damaged', { n: damaged.length }), btn: tr('Repair all · {cost}', { cost: money(repairAllCost()) }), act: 'repair' });
    if (debt > 0) items.push({ cls: 'debt', text: debt === 1 ? tr('💸 In debt! Bankrupt next month!') : tr('💸 In debt! Bankrupt in {n} months', { n: debt }) });
    const key = JSON.stringify(items);
    if (key === alertKey) return;
    alertKey = key;
    alerts.innerHTML = items.map((a) => '<div class="alert ' + a.cls + '"><span>' + a.text + '</span>' +
      (a.btn ? '<button data-act="' + a.act + '">' + a.btn + '</button>' : '') + '</div>').join('');
  }
  alerts.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-act]');
    if (!b) return;
    if (b.dataset.act === 'fire') Hud.onShowMe();
    else if (b.dataset.act === 'repair') repairAll();
    refresh();
  });

  function showBanner(text) {
    const b = el('banner');
    b.textContent = text;
    b.style.opacity = '1';
    clearTimeout(showBanner.t);
    showBanner.t = setTimeout(() => { b.style.opacity = '0'; }, 2600);
  }

  // everything is written again at the next update (another language, another city)
  function refresh() { shown = alertKey = ''; for (const k in last) delete last[k]; }
  function setVisible(on) {
    root.hidden = !on;
    alerts.hidden = !on;
    if (on) refresh();
  }

  return { update, showBanner, setVisible, onShowMe: () => {}, refresh };
})();
