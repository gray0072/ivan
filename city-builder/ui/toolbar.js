'use strict';

// City Builder — the build toolbar at the bottom: a button per tool with its picture, name, price
// and keyboard key: what the city has, then, greyed with 🔒, what its next title opens (a tool that opens
// later still is not shown). When they do not all fit, the bar scrolls (a finger, the wheel) and an arrow at its edge
// says there is more: a sign on a touch screen, a button for a mouse. game.js reads
// Toolbar.tool and is told about a pick through Toolbar.onPick.

const Toolbar = (() => {
  const bar = document.getElementById('toolbar');
  const buttons = {};
  const shown = {};       // tool → what its button shows now
  let tool = null;
  let built = false;
  // the arrows at the bar's two edges, shown while tools are out of sight there
  const more = [-1, 1].map((dir) => {
    const e = document.createElement('button');
    e.className = 'moreTools ' + (dir < 0 ? 'back' : 'on');
    e.tabIndex = -1;
    e.hidden = true;
    e.innerHTML = '<span>▶</span>';
    e.addEventListener('click', () => bar.scrollBy({ left: dir * bar.clientWidth * 0.7, behavior: 'smooth' }));
    bar.after(e);
    return e;
  });
  function showMore() {
    const end = bar.scrollWidth - bar.clientWidth;          // 0 for a hidden bar
    more[0].hidden = bar.scrollLeft < 4;
    more[1].hidden = bar.scrollLeft > end - 4;
  }
  bar.addEventListener('scroll', showMore, { passive: true });
  bar.addEventListener('wheel', (e) => { if (!e.deltaX) bar.scrollLeft += e.deltaY; }, { passive: true });
  new ResizeObserver(showMore).observe(bar);

  function info(t) { return BUILDINGS[t] || TOOL_INFO[t]; }
  function price(t) {
    if (t === 'road') return money(ROAD_PRICE);
    if (t === 'bulldoze') return '+' + Math.round(DEMOLISH_REFUND * 100) + ' %';     // what a building gives back
    return money(BUILDINGS[t].price);
  }

  function build() {
    bar.innerHTML = '';
    for (const t of TOOLS) {
      const b = document.createElement('button');
      b.className = 'tool';
      b.dataset.tool = t;
      b.appendChild(Renderer.toolIcon(t, 44));
      b.insertAdjacentHTML('beforeend', '<span class="name"></span><span class="price"></span><span class="key">' + info(t).key + '</span>');
      b.addEventListener('click', () => pick(tool === t ? null : t, true));
      bar.appendChild(b);
      buttons[t] = b;
    }
    built = true;
    refresh();
  }

  function pick(t, fromClick) {
    if (t && city && !unlocked(t)) {
      Hud.showBanner(tr('{tool} opens when the city becomes a {title}', { tool: tr(info(t).name), title: tr(MILESTONES[info(t).unlock].name) }));
      Sfx.error();
      return;
    }
    tool = t;
    refresh();
    if (t) buttons[t].scrollIntoView({ block: 'nearest', inline: 'nearest' });
    Toolbar.onPick(t, fromClick);
  }

  // the names (language), the locks and which prices are out of reach; a button is touched only when what it
  // shows changes (each text written makes the page swap its icons and lay the bar out again)
  function refresh() {
    if (!built || !city) return;
    let changed = false;
    for (const t of TOOLS) {
      const b = buttons[t], d = info(t);
      const locked = !unlocked(t), later = locked && d.unlock > city.milestone + 1, poor = !locked && t !== 'bulldoze' && (BUILDINGS[t] ? BUILDINGS[t].price : 0) > city.money;
      const now = [tool === t, locked, later, poor, tr(d.name), tr(d.desc)].join();
      if (shown[t] === now) continue;
      shown[t] = now;
      changed = true;
      b.hidden = later;
      b.classList.toggle('on', tool === t);
      b.classList.toggle('locked', locked);
      b.classList.toggle('poor', poor);
      b.querySelector('.name').textContent = tr(d.name);
      b.querySelector('.price').textContent = locked ? '🔒 ' + MILESTONES[d.unlock].icon : price(t);
      b.title = tr(d.name) + ' — ' + tr(d.desc) + (locked ? ' (' + tr('opens at {title}', { title: tr(MILESTONES[d.unlock].name) }) + ')' : '');
    }
    if (changed) showMore();
  }

  // the keyboard shortcut of a tool, or null
  function toolForKey(k) {
    k = k.toLowerCase();
    return TOOLS.find((t) => info(t).key === k) || null;
  }

  return { build, pick, refresh, toolForKey, onPick: () => {}, get tool() { return tool; }, set visible(on) { bar.hidden = !on; showMore(); } };
})();
