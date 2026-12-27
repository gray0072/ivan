'use strict';

// City Builder — the build toolbar at the bottom: a button per tool with its picture, name, price
// and keyboard key. Road and Bulldozer stand at its two ends for good; between them the others in their fixed order, a thin
// line between two parts (TOOL_PARTS, data/buildings.js: what a title opens stands on the right of what was there, so no tool
// ever moves): what the city has and, greyed with 🔒, what its next title opens (a tool that opens later still is not shown;
// on a phone held upright, where four fit, none that is locked is). A building of which there is one per city leaves the bar
// while it stands. When they do not all fit, the middle scrolls (a finger, the wheel) between two arrows with room of their
// own, a sign on a touch screen, a button for a mouse. After a title the bar goes to the first new tool and the new ones pulse
// (showNew). game.js reads Toolbar.tool and is told about a pick through Toolbar.onPick.

const Toolbar = (() => {
  const root = document.getElementById('toolbar');
  const bar = document.createElement('div');       // the part that scrolls
  bar.id = 'tools';
  const buttons = {};
  const shown = {};       // tool → what its button shows now
  const upright = window.matchMedia('(max-width: 500px) and (orientation: portrait)');
  upright.addEventListener('change', () => refresh());
  let tool = null;
  let built = false;
  // the arrows at the two edges of the part that scrolls, shown while tools are out of sight there
  const more = [-1, 1].map((dir) => {
    const e = document.createElement('button');
    e.className = 'moreTools ' + (dir < 0 ? 'back' : 'on');
    e.tabIndex = -1;
    e.innerHTML = '<span>▶</span>';
    e.addEventListener('click', () => bar.scrollBy({ left: dir * bar.clientWidth * 0.7, behavior: 'smooth' }));
    return e;
  });
  // the arrows have their two columns only when the tools do not all fit
  function showMore() {
    if (root.hidden || !built) return;
    const all = [...bar.children].filter((e) => !e.hidden), ends = [buttons.road, buttons.bulldoze];
    const need = all.length ? all[all.length - 1].getBoundingClientRect().right - all[0].getBoundingClientRect().left : 0;
    const css = getComputedStyle(root), gap = parseFloat(css.columnGap) || 0;
    const room = root.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight) - ends.reduce((s, e) => s + e.offsetWidth + gap, 0);
    root.classList.toggle('scrolls', need > room + 1);
    const end = bar.scrollWidth - bar.clientWidth;
    more[0].classList.toggle('off', bar.scrollLeft < 4);
    more[1].classList.toggle('off', bar.scrollLeft > end - 4);
  }
  bar.addEventListener('scroll', showMore, { passive: true });
  bar.addEventListener('wheel', (e) => { if (!e.deltaX) bar.scrollLeft += e.deltaY; }, { passive: true });
  new ResizeObserver(showMore).observe(root);

  function info(t) { return BUILDINGS[t] || TOOL_INFO[t]; }
  function price(t) {
    if (t === 'road') return money(ROAD_PRICE);
    if (t === 'bulldoze') return '\u00a0';             // the building it is held over says what comes back
    return money(info(t).price);
  }

  function build() {
    root.innerHTML = bar.innerHTML = '';
    const make = (t, to) => {
      const b = document.createElement('button');
      b.className = 'tool';
      b.dataset.tool = t;
      b.appendChild(Renderer.toolIcon(t, 44));
      b.insertAdjacentHTML('beforeend', '<span class="name"></span><span class="price"></span><span class="key">' + info(t).key + '</span>');
      b.addEventListener('click', () => pick(tool === t ? null : t, true));
      to.appendChild(b);
      buttons[t] = b;
    };
    make('road', root);
    root.append(more[0], bar, more[1]);
    TOOL_PARTS.forEach((part, k) => {
      if (k) { const line = document.createElement('i'); line.className = 'part'; bar.appendChild(line); }
      for (const t of part) make(t, bar);
    });
    make('bulldoze', root);
    built = true;
    refresh();
  }

  // `placed`: its lot has been found already
  function pick(t, fromClick, placed) {
    if (t && city && taken(t)) { Hud.showBanner(tr('The city has one already'), true); Sfx.error(); return; }
    if (t && city && !unlocked(t)) {
      Hud.showBanner(tr('{tool} opens when the city becomes a {title}', { tool: tr(info(t).name), title: tr(MILESTONES[info(t).unlock].name) }), true);
      Sfx.error();
      return;
    }
    if (t && city && noShore(t)) {
      const { w, h } = BUILDINGS[t];
      Hud.showBanner(tr('No free place {w} × {h} on the shore: move or sell something there.', { w, h }), true);
      Sfx.error();
      return;
    }
    // no free lot is left for the World Fair or the Central Station: the one where the fewest people live is proposed (sim/titles.js)
    if ((t === 'worldFair' || t === 'station') && city && !placed && !hasLot(t)) {
      const { w, h } = BUILDINGS[t], at = clearingFor(t);
      if (at) { Toolbar.onClear({ type: t, x: at.x, y: at.y, clear: true }); return; }
      Hud.showBanner(tr('No free lot {w} × {h}: move or sell something.', { w, h }), true);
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
    if (tool && taken(tool)) { pick(null); return; }        // it has just been built
    for (const t of TOOLS) {
      const b = buttons[t], d = info(t);
      const locked = !unlocked(t), later = locked && (upright.matches || d.unlock > city.milestone + 1) || taken(t), poor = !locked && t !== 'bulldoze' && (info(t).price || 0) - (BUILDINGS[t] ? boxShare(t, null, info(t).price) : 0) > Math.max(0, city.money);
      const full = !later && !!BUILDINGS[t] && noShore(t);      // no place for it: said before the player saves for it
      const now = [tool === t, locked, later, poor, full, tr(d.name), tr(d.desc)].join();
      if (shown[t] === now) continue;
      shown[t] = now;
      changed = true;
      b.hidden = later;
      b.classList.toggle('on', tool === t);
      b.classList.toggle('poor', poor);
      b.classList.toggle('locked', locked || full);      // greyed
      b.querySelector('.name').textContent = tr(d.name);
      b.querySelector('.price').textContent = locked ? '🔒 ' + MILESTONES[d.unlock].icon : full ? tr('no place') : price(t);
      b.title = tr(d.name) + ' — ' + tr(d.desc) + (locked ? ' (' + tr('opens at {title}', { title: tr(MILESTONES[d.unlock].name) }) + ')' : '');
    }
    if (!changed) return;
    // a line only between two parts with a tool in sight
    let seen = false, line = null;
    for (const e of bar.children) {
      if (e.className === 'part') { e.hidden = true; if (seen) line = e; }
      else if (!e.hidden) { if (line) line.hidden = false; line = null; seen = true; }
    }
    showMore();
  }

  // the tools a title opens, in their order
  function opens(index) { return TOOL_PARTS.flat().filter((t) => info(t).unlock === index); }

  // after a title: the bar goes to the first tool it opened, and the new ones pulse for a while
  function showNew() {
    refresh();
    const fresh = opens(city.milestone).filter((t) => !taken(t));
    for (const e of bar.children) e.classList.remove('fresh');
    if (!fresh.length) return;
    void bar.offsetWidth;                                    // the pulse starts again
    for (const t of fresh) buttons[t].classList.add('fresh');
    buttons[fresh[0]].scrollIntoView({ block: 'nearest', inline: 'start', behavior: 'smooth' });
  }

  // the keyboard shortcut of a tool, or null
  function toolForKey(k) {
    k = k.toLowerCase();
    return TOOLS.find((t) => info(t).key === k) || null;
  }

  return { build, pick, refresh, showNew, opens, toolForKey, onPick: () => {}, onClear: () => {}, get tool() { return tool; }, set visible(on) { root.hidden = !on; showMore(); } };
})();
