'use strict';

// City Builder — the bar at the top (money, population and newcomers, date, the title with the figures
// of the next one or, when only its project is missing, that, the speed buttons) and the alerts under it: a fire that no fire station comes to with "Show me", the flood, and a ⚠ chip for each of
// the two most pressing troubles (sim/wayout.js), a button that opens its way-out card (ui/wayout.js). game.js calls
// Hud.update every frame and fills Hud.onShowMe.

// the buttons of a card that spends money or changes the city take only a finger or the mouse: with no focus on them,
// Space and Enter never press one (Space stops the time)
function mouseOnly(card) {
  card.addEventListener('mousedown', (e) => { if (e.target.closest('button')) e.preventDefault(); });
  for (const type of ['keydown', 'keyup']) card.addEventListener(type, (e) => { if (e.target.closest('button') && (e.code === 'Space' || e.code === 'Enter' || e.code === 'NumpadEnter')) e.preventDefault(); });
}

const Hud = (() => {
  const el = (id) => document.getElementById(id);
  const root = el('hud'), alerts = el('alerts');
  const speeds = document.querySelectorAll('.speeds button');
  const last = {};                    // what each part shows now
  let alertKey = '';
  const set = (id, text) => { if (last[id] !== text) { last[id] = text; el(id).textContent = text; } };

  // what the bar and the alerts show, as one line: while it stays the same nothing is touched
  // (fires, damage and residents all count run.rev up)
  let shown = '', alertsDue = false;
  function update() {
    const st = city.stats;
    const now = [city.seed, run.rev, city.money, city.month, city.milestone, city.debtMonths, city.tax, run.speed, city.flood ? 1 : 0, city.floodNext ? 1 : 0, WayOut.isOpen].join();
    // the alerts follow a frame later: a change of the city is much to work out in one
    if (alertsDue) { alertsDue = false; updateAlerts(); }
    if (now === shown) return;
    shown = now;
    alertsDue = true;
    set('money', money(city.money));
    const debt = city.money < 0;
    if (last.debt !== debt) { last.debt = debt; el('moneyBtn').classList.toggle('debt', debt); }
    set('pop', number(st.population));
    set('draw', st.draw ? '+' + number(st.draw) : '0');
    // red: only those the highway always brings; orange: they come and find no home
    const flow = st.thin ? 'none' : homesShort() ? 'full' : '';
    if (last.flow !== flow) { last.flow = flow; el('draw').className = flow; }
    set('date', dateText(city.month));
    const m = MILESTONES[city.milestone], next = MILESTONES[city.milestone + 1];
    set('msIcon', m.icon);
    // the residents are there and only the project is missing: the bar is full and says so
    const ready = !!next && st.population >= next.pop && !projectDone(next);
    const held = !next && city.stars ? '⭐ ' + tr('{n} of {m}', { n: city.stars.held.length, m: STARS.length }) : '';      // after the last title: the stars
    const name = tr(m.name), num = ready ? tr('needs a project') : next ? number(st.population) + ' / ' + number(next.pop) : held;
    set('msName', name + (num ? ' · ' : ''));
    set('msNum', num);
    // on a low, narrow screen a long text would push the bar into a second line: the title's icon stands for its name (styles.css)
    const long = !!next && name.length + num.length > 18;
    if (last.long !== long) { last.long = long; el('msBtn').classList.toggle('long', long); }
    if (last.ready !== ready) { last.ready = ready; el('msBtn').classList.toggle('ready', ready); }
    // an old city may have fewer residents than its title asks for today: its bar counts from nothing
    const from = st.population < m.pop ? 0 : m.pop, p = next ? clamp((st.population - from) / (next.pop - from), 0, 1) : 1;
    const width = (p * 100).toFixed(1) + '%', title = next ? tr('Next title: {title}', { title: tr(next.name) }) : tr(m.name);
    if (last.fill !== width) el('msFill').style.width = last.fill = width;
    if (last.title !== title) el('msBtn').title = last.title = title;
    if (last.speed !== run.speed) { last.speed = run.speed; speeds.forEach((b) => b.classList.toggle('on', +b.dataset.speed === run.speed)); }
  }

  function updateAlerts() {
    const fires = city.buildings.filter((b) => b.fire && !isProtected(b));     // the others are put out and mended by the firefighters
    const items = [];
    if (fires.length) items.push({ cls: 'fire', text: tr('🔥 Burning: {n}, no fire station near', { n: fires.length }), btn: tr('Show me'), act: 'fire' });
    if (city.flood) items.push({ cls: 'flood', text: tr('🌊 The water is over the shore!') });
    // a flood that is announced and would hurt something has its chip below
    else if (city.floodNext && !inDanger().length) items.push({ cls: 'flood', text: tr('🌊 The water rises next month. Nothing is in its way.') });
    // the way-out card stands for its chip, and the others wait until it is closed
    if (!WayOut.isOpen) for (const t of WayOut.current().slice(0, 2)) items.push({ cls: t.kind === 'debt' ? 'debt' : '', chip: (t.kind === 'rising' ? '🌊 ' : '⚠️ ') + WayOut.chip(t), act: 'way:' + t.kind });
    const key = JSON.stringify(items);
    if (key === alertKey) return;
    alertKey = key;
    alerts.innerHTML = items.map((a) => a.chip ? '<button class="alert wayChip ' + a.cls + '" data-act="' + a.act + '" tabindex="-1">' + a.chip + '<i>▶</i></button>' : '<div class="alert ' + a.cls + '"><span>' + a.text + '</span>' +
      (a.btn ? '<button data-act="' + a.act + '">' + a.btn + '</button>' : '') + '</div>').join('');
  }
  mouseOnly(alerts);
  alerts.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-act]');
    if (!b) return;
    if (b.dataset.act === 'fire') Hud.onShowMe();
    else if (b.dataset.act.startsWith('way:')) Hud.onTrouble(b.dataset.act.slice(4));
    refresh();
  });

  // ---------- the message: one at a time, as long as its words need, the next after it ----------
  // An answer to what the player has just done (soon: true) does not wait: it takes the place of the message that is shown.
  // Behind a dialog the time of a message stands still
  const MS_FIRST = 1500, MS_WORD = 350, MS_LEAST = 2600, MS_MOST = 8000, WAITING_MOST = 3;
  const messageMs = (text) => clamp(MS_FIRST + MS_WORD * text.split(/\s+/).filter((w) => /[\p{L}\d]/u.test(w)).length, MS_LEAST, MS_MOST);
  let queue = [], saying = null;          // what waits: { text, kind }; what is shown: { text, kind, left (ms) }
  const MS_STEP = 100;
  function say(m) {
    const { text } = m;
    saying = Object.assign(m, { left: messageMs(text) });
    el('banner').textContent = text;
    el('banner').style.opacity = '1';
    clearTimeout(hush.t);
    makeRoom(true);
    if (!say.t) say.t = setInterval(tick, MS_STEP);
  }
  function tick() {
    if (document.body.classList.contains('inScreen') || (saying.left -= MS_STEP) > 0) return;
    if (queue.length) { say(queue.shift()); return; }
    hush();
  }
  function hush() {
    clearInterval(say.t);
    say.t = 0;
    saying = null;
    queue = [];
    el('banner').style.opacity = '0';
    clearTimeout(hush.t);
    hush.t = setTimeout(() => makeRoom(false), 300);
  }
  // while a message is there a tall card on an upright phone is lower (body.said, styles.css): what was under the finger stays there
  function makeRoom(on) {
    if (document.body.classList.contains('said') === on) return;
    const card = document.querySelector('.card:not([hidden])'), at = card ? card.scrollTop : 0, h = card ? card.clientHeight : 0;
    document.body.classList.toggle('said', on);
    if (card && card.clientHeight !== h) card.scrollTop = at + h - card.clientHeight;
  }
  // kind: a later message of the same kind replaces the one before it (a count that goes up)
  function showBanner(text, soon, kind) {
    if (saying && saying.text === text) { saying.left = messageMs(text); return; }
    if (!saying || soon || kind && saying.kind === kind) { say({ text, kind }); return; }
    queue = queue.filter((m) => m.text !== text && !(kind && m.kind === kind));
    queue.push({ text, kind });
    if (queue.length > WAITING_MOST) queue.shift();
  }

  // everything is written again at the next update (another language, another city)
  function refresh() { shown = alertKey = ''; for (const k in last) delete last[k]; }
  function setVisible(on) {
    root.hidden = !on;
    alerts.hidden = !on;
    hush();                                // another city hears nothing of this one
    if (on) refresh();
  }

  return { update, showBanner, messageMs, setVisible, onShowMe: () => {}, onTrouble: () => {}, refresh };
})();
