'use strict';

// Sky Hub — the build bar at the bottom (SPEC.md › Building: free-form construction): tabs (Runways & taxiways · Terminals · Apron ·
// Services · Roads & parking · Other) and a button per tool of data/buildings.js' BUILD_TOOLS: its little picture
// (render/airport.js, from track B's drawings), its name and its price (per tile for the drag tools); a tool the rank
// has not opened is grey with 🔒 and the rank, and a tap says which rank opens it; one the money cannot pay has a red
// price. A tool that faces a way (a terminal, an oriented building) or a runway shows ⟳ (key T). The bar hides and
// shows (key B). ui/placing.js reads BuildBar.tool and is told about a pick through BuildBar.onPick. Session 5: the
// first-game hints (ui/hints.js) make the tool they suggest and its tab glow (BuildBar.hint(id)).

const BuildBar = (() => {
  const bar = document.getElementById('buildbar');
  const tabsEl = document.getElementById('tabs'), toolsEl = document.getElementById('tools');
  let tab = 'runways', tool = null, open = true, shown = false, hinted = null;
  let builtFor = '';
  let segAt = 0, segCache = null;
  const buttons = {};
  const NBSP_CH = '\u00A0';

  // ---------- a tool's words and numbers ----------
  function toolName(t) {
    // round 3 · U9: "1 800 m runway": the length is not a runway number, and it never breaks across lines
    if (t.type === 'runway') return tr('{len} runway', { len: tr('{n} m', { n: fmtNum(t.len) }).replace(/ /g, NBSP_CH) });
    if (t.type === 'terminal') return tr('{kind} terminal', { kind: trIn('terminal', TERMINAL_KINDS[t.kind].name) });
    return tr(t.name || BUILDINGS[t.type].name);
  }
  function toolGives(t) {
    if (t.type === 'terminal') return tr(BUILDINGS.terminal.gives);
    return tr(t.gives || (BUILDINGS[t.type] && BUILDINGS[t.type].gives) || '');
  }
  // the rank that opens the tool now (a second runway waits for its own rank)
  function unlockRank(t) {
    if (t.type === 'runway') {
      const count = game.buildings.filter((b) => b.type === 'runway').length;
      return Math.max(BUILDINGS.runway.unlock[t.len], runwayCountRank(count));
    }
    if (t.type === 'terminal') return TERMINALS[t.kind][0].unlock;
    return t.unlock || (BUILDINGS[t.type] && BUILDINGS[t.type].unlock) || 1;
  }
  // why a runway tool waits for its rank: { n: the rank, count: 2 | 3 | 4 the runway it would be } when it is the
  // runway COUNT that waits (a second runway) and not its length; null for a tool the length alone locks
  function runwayCountLock(t) {
    if (t.type !== 'runway') return null;
    const count = game.buildings.filter((b) => b.type === 'runway').length;
    if (count < 1) return null;
    const n = runwayCountRank(count);
    return n > BUILDINGS.runway.unlock[t.len] ? { n, count: Math.min(count + 1, RUNWAYS_MAX) } : null;
  }
  // the short text of a lock on a button and in the banner of a tap
  function lockText(t) {
    const r = unlockRank(t), count = t.type === 'runway' ? game.buildings.filter((b) => b.type === 'runway').length : 0;
    // round 3 · U9: with a runway built every runway tool says which runway it would be ("2nd: rank 5"), the first one just its rank
    const nb = (s) => s.replace(/ /g, NBSP_CH);
    if (count >= 1) return nb(count === 1 ? tr('2nd: rank {n}', { n: r }) : count === 2 ? tr('3rd: rank {n}', { n: r }) : tr('4th: rank {n}', { n: r }));
    return nb(tr('rank {n}', { n: r }));
  }
  // the price of one placement (a drag tool: of one tile) at this country's prices
  function toolPrice(t) {
    if (t.type === 'runway') return BUILDINGS.runway.price[t.len] * priceMul();
    if (t.type === 'terminal') return TERMINALS[t.kind][0].price * priceMul();
    if (t.type === 'buyLand') return curSite().landPrice * countryDef().price;
    if (t.type === 'reclaim') return RECLAIM_PRICE * priceMul();
    if (t.type === 'buyHouses') return curSite().landPrice * countryDef().price * HOUSE_BUY_MUL;
    if (t.type === 'bulldoze') return BULLDOZE_PRICE * priceMul();
    return BUILDINGS[t.type].price * priceMul();
  }
  function priceText(t) {
    const m = fmtMoney(toolPrice(t));
    return t.drag ? tr('{money} a tile', { money: m }) : m;
  }
  function oriented(t) { return !!t && (t.type === 'runway' || t.type === 'terminal' || !!(BUILDINGS[t.type] && BUILDINGS[t.type].oriented)); }
  function available(t) { return !(BUILDINGS[t.type] && BUILDINGS[t.type].snowOnly && !countryDef().snow); }

  // ---------- the bar ----------
  function build() {
    builtFor = game ? game.country + game.site : '';
    tabsEl.innerHTML = BUILD_TABS.map((t) => '<button data-tab="' + t.id + '" role="tab"></button>').join('');
    toolsEl.innerHTML = '';
    for (const k in buttons) delete buttons[k];
    for (const t of BUILD_TOOLS) {
      if (game && !available(t)) continue;
      const b = document.createElement('button');
      b.className = 'tool';
      b.dataset.tool = t.id;
      b.dataset.tab = t.tab;
      b.appendChild(Airport.toolPicture(t, 44, 36));
      // (the terminals' third line, "👥 7 900": reserved so the bar does not change its height when it appears)
      b.insertAdjacentHTML('beforeend', '<span class="name"></span><span class="price"></span>' + (t.type === 'terminal' ? '<span class="need"></span>' : ''));
      toolsEl.appendChild(b);
      buttons[t.id] = b;
    }
    refresh();
  }
  tabsEl.addEventListener('click', (e) => {
    const b = e.target.closest('[data-tab]');
    if (!b) return;
    tab = b.dataset.tab;
    Sfx.click();
    refresh();
  });
  toolsEl.addEventListener('click', (e) => {
    const b = e.target.closest('[data-tool]');
    if (b) pick(tool === b.dataset.tool ? null : b.dataset.tool, true);
  });

  function pick(id, fromClick) {
    const t = id ? TOOL_BY_ID[id] : null;
    if (id && !t) id = null;          // round 3 · U11: an unknown tool id (an old hint, a stale card) is no tool, not an error every frame
    if (t && game && game.rank < unlockRank(t)) {
      const r = unlockRank(t), c = runwayCountLock(t);
      if (c && game.rank < c.n) {
        const a = { n: r, rank: tr(RANKS[r - 1].name) };
        Hud.banner('🔒 ' + (c.count === 2 ? tr('A second runway opens at rank {n} · {rank}', a) : c.count === 3 ? tr('A third runway opens at rank {n} · {rank}', a) : tr('A fourth runway opens at rank {n} · {rank}', a)) +
          (game.rank >= BUILDINGS.runway.unlock[t.len] ? ' · ' + tr('for a longer runway use Lengthen on its card') : ''));
      } else Hud.banner('🔒 ' + tr('{tool} opens at rank {n} · {rank}', { tool: toolName(t), n: r, rank: tr(RANKS[r - 1].name) }));
      // (round 6 · group 3) the info panel says what the locked tool is for and when it opens, so that the rank is not the only thing a tap tells
      BuildInfoUI.show(t, true, tr('Opens at rank {n} · {rank}', { n: r, rank: tr(RANKS[r - 1].name) }));
      Sfx.error();
      return;
    }
    // (playtest round 4 · D24) the court: no new runway while Neighbours is below NEIGH_COURT — say why and what helps, do not pick the tool
    if (t && t.type === 'runway' && game && game.buildings.some((o) => o.type === 'runway') && Meters.court()) {
      const how = Meters.neighboursRaise().slice(0, 2).join(', ');
      Hud.banner('⚖️ ' + tr('The neighbours took you to court: no new runway until they are happier') + (how ? ' · ' + tr('To raise it: {list}', { list: how }) : ''));
      Sfx.error();
      return;
    }
    tool = id || null;
    if (t) tab = t.tab;
    BuildInfoUI.show(t || null);     // (round 6 · group 3) why and when to build it, what it gives now
    if (fromClick) Sfx.click();
    refresh();
    BuildBar.onPick(tool);
    // a tool the money cannot pay: the loan's hint at once (track C), not only after a refusal
    if (t && game && !t.drag && toolPrice(t) > game.money && typeof Hints !== 'undefined') Hints.poor(Math.round(toolPrice(t) - game.money));
  }

  // the names (language), the locks, the prices out of reach, the tab shown
  function refresh() {
    if (!game) return;
    if (builtFor !== game.country + game.site) { build(); return; }
    const ht = hinted && TOOL_BY_ID[hinted] && tool !== hinted ? TOOL_BY_ID[hinted].tab : null;
    tabsEl.querySelectorAll('[data-tab]').forEach((b) => {
      const T = BUILD_TABS.find((x) => x.id === b.dataset.tab);
      b.textContent = tr(T.name);
      b.classList.toggle('on', T.id === tab);
      b.classList.toggle('hinted', T.id === ht && T.id !== tab);
      b.setAttribute('aria-selected', String(T.id === tab));
    });
    // (playtest round 4 · D20) where the demand is: the passengers a day nobody flies, by terminal kind — shown on the terminal buttons of the
    // open kinds (the biggest one lit), so the choice of a kind is not blind; recounted once a second at most, on the Terminals tab
    let seg = null, segTop = null;
    if (tab === 'terminals' && game.stats && game.stats.firstFlight) {
      const now = performance.now();
      if (now - segAt > 1000) { segAt = now; try { segCache = Market.unservedByKind(); } catch (e) { segCache = null; } }
      seg = segCache;
      if (seg) {
        const open = TERMINAL_KIND_ORDER.filter((k) => game.rank >= TERMINALS[k][0].unlock);
        const top = open.slice().sort((a, c) => seg[c] - seg[a])[0];
        if (top && open.length > 1 && seg[top] >= SEG_MARK_MIN) segTop = top;
      }
    }
    for (const id in buttons) {
      const b = buttons[id], t = TOOL_BY_ID[id];
      const r = unlockRank(t), locked = game.rank < r;
      const nd = b.children[3];
      const left = t.type === 'terminal' && seg && !locked ? seg[t.kind] : 0;
      if (nd) {
        const txt = left >= SEG_MARK_MIN ? '👥 ' + fmtNum(Math.round(left / 100) * 100) : '';
        if (nd.textContent !== txt) nd.textContent = txt;
        nd.title = txt ? tr('Not served a day: {n} passengers want to fly from a terminal of this kind', { n: fmtNum(Math.round(left / 100) * 100) }) : '';
        b.classList.toggle('wanted', !!txt && segTop === t.kind);
      }
      b.hidden = t.tab !== tab;
      b.classList.toggle('on', tool === id);
      b.classList.toggle('hinted', hinted === id && tool !== id);
      b.classList.toggle('locked', locked);
      b.classList.toggle('poor', !locked && toolPrice(t) > game.money);
      const name = toolName(t);
      if (b.children[1].textContent !== name) b.children[1].textContent = name;
      // (playtest round 4 · D24) the neighbours' court forbids a new runway (Neighbours below NEIGH_COURT): the button says so, with the way out
      const court = t.type === 'runway' && !locked && game.buildings.some((o) => o.type === 'runway') && Meters.court();
      const price = locked ? '🔒 ' + lockText(t) : court ? '⚖️ ' + tr('court') : priceText(t);
      if (b.children[2].dataset.v !== price) { b.children[2].dataset.v = price; b.children[2].textContent = price; }
      b.classList.toggle('poor', court || (!locked && toolPrice(t) > game.money));
      // (round 6 · group 3) the tooltip says what it is for, and what is lacking when it is locked or too dear
      const lackM = !locked && !t.drag ? Lacks.money(toolPrice(t)) : null;
      const title = name + ' — ' + toolGives(t) + (locked ? ' · ' + tr('Opens at rank {n}', { n: r }) : lackM ? ' · ' + lackM.text : '') + (court ? ' · ' + tr('The neighbours took you to court: no new runway until they are happier') : '');
      if (b.title !== title) b.title = title;
    }
    { const mv = typeof Placing !== 'undefined' && Placing.moving; document.getElementById('rotBtn').hidden = !oriented(tool ? TOOL_BY_ID[tool] : mv ? toolOfBuilding(mv) : null); }
    measure();
    fades();
    BuildInfoUI.refresh();
  }
  // the bar's height for the cards and the ✔ ✖ above it (a CSS variable)
  function measure() {
    const h = shown && open ? bar.offsetHeight : 0;
    document.documentElement.style.setProperty('--barH', h + 'px');
  }

  function setOpen(on) {
    open = on;
    bar.hidden = !(shown && open);
    document.getElementById('barShow').hidden = !(shown && !open);
    if (!on && tool) pick(null);
    measure();
  }
  document.getElementById('barHide').addEventListener('click', () => { setOpen(false); Sfx.click(); });
  document.getElementById('barShow').addEventListener('click', () => { setOpen(true); Sfx.click(); });
  window.addEventListener('resize', measure);
  // a tab row wider than the screen fades out at the edge it goes on past (styles.css .moreL / .moreR): a tab cut in
  // half with no sign of more looked like a bug
  function fades() {
    const l = tabsEl.scrollLeft > 2, r = tabsEl.scrollLeft + tabsEl.clientWidth < tabsEl.scrollWidth - 2;
    tabsEl.classList.toggle('moreL', l);
    tabsEl.classList.toggle('moreR', r);
  }
  tabsEl.addEventListener('scroll', fades, { passive: true });
  window.addEventListener('resize', fades);

  return {
    build, pick, refresh, measure, toolName, toolPrice, unlockRank, oriented,
    toggle() { setOpen(!open); },
    // the tool a hint suggests glows (null: none); show() opens a hidden bar
    hint(id) { if (hinted !== (id || null)) { hinted = id || null; refresh(); } },
    show() { if (!open) setOpen(true); },
    onPick: () => {},
    get tool() { return tool; },
    get isOpen() { return open; },
    set visible(on) { shown = on; setOpen(open); }
  };
})();
