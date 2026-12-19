'use strict';

// Sky Hub — the build bar at the bottom (SPEC.md › Building: free-form construction): tabs (Runways & taxiways · Terminals · Apron ·
// Services · Roads & parking · Other) and a button per tool of data/buildings.js' BUILD_TOOLS: its little picture
// (render/airport.js, from track B's drawings), its name and its price (per tile for the drag tools); a tool the rank
// has not opened is grey with 🔒 and the rank, and a tap says which rank opens it; one the money cannot pay has a red
// price. A tool that faces a way (a terminal, an oriented building) or a runway shows ↻ (key T). The bar hides and
// shows (key B). ui/placing.js reads BuildBar.tool and is told about a pick through BuildBar.onPick. Session 5: the
// first-game hints (ui/hints.js) make the tool they suggest and its tab glow (BuildBar.hint(id)).
// Round 7 · group G (docs/game-ui.md rule 3, "show a thing when it can matter"): a tab shows the open tools and those of the
// NEXT rank (grey, 🔒 rank N); the tools of later ranks are hidden and the tab ends with one chip "🔒 +N at rank K" (K the nearest
// of them; a tap opens Development at that rank's fold). A hinted tool is never hidden. With a runway built and the next runway
// not open yet, a length tool the rank opens says "Lengthen: on its card" (a tap opens the card of the runway to lengthen), the
// others are hidden, and one chip says "🔒 2nd runway: rank 4".

const BuildBar = (() => {
  const bar = document.getElementById('buildbar');
  const tabsEl = document.getElementById('tabs'), toolsEl = document.getElementById('tools');
  let tab = 'runways', tool = null, open = true, shown = false, hinted = null;
  let builtFor = '';
  let segAt = 0, segCache = null;
  const buttons = {}, mores = {};
  const NBSP_CH = '\u00A0';

  // ---------- a tool's words and numbers ----------
  // (round 6 · group 5) the name and the price come from sim/advice.js, which the Development screen and the advice share
  function toolName(t) { return Advice.toolName(t); }
  function toolGives(t) {
    if (t.type === 'terminal') return tr(BUILDINGS.terminal.gives);
    return BuildInfo.gives(t.type, t.gives || (BUILDINGS[t.type] && BUILDINGS[t.type].gives) || '');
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
  const nb = (s) => s.replace(/ /g, NBSP_CH);
  // the short text of a lock on a button (round 7 · group G: a tool the runway COUNT locks is no longer a grey button — see runwayMode)
  function lockText(t) { return nb(Lacks.rankShort(unlockRank(t))); }
  // (round 7 · group G) a runway tool while the next runway is not open yet: null when it is an ordinary tool; { lengthen: the runway to lengthen
  // to its length } when the rank opens its length and a runway is shorter (a tap opens that runway's card); { hide: true } else (its length is
  // built already, or it waits for the next runway's rank too — the tab's one chip "2nd runway: rank N" says so)
  function runwayMode(t) {
    if (!game || t.type !== 'runway') return null;
    const c = runwayCountLock(t);
    if (!c || game.rank >= c.n) return null;
    if (game.rank >= BUILDINGS.runway.unlock[t.len]) {
      const shorter = game.buildings.filter((b) => b.type === 'runway' && b.len < t.len && !b.build).sort((a, b) => b.len - a.len)[0];
      if (shorter) return { lengthen: shorter };
    }
    return { hide: true };
  }
  // (round 7 · group G) the next runway the rank has not opened: { n: its rank, count: 2 | 3 | 4 } or null
  function nextRunwayLock() {
    if (!game) return null;
    const count = game.buildings.filter((b) => b.type === 'runway').length;
    if (count < 1 || count >= RUNWAYS_MAX) return null;
    const n = runwayCountRank(count);
    return n > game.rank ? { n, count: count + 1 } : null;
  }
  // (round 7 · group G) a tool of a rank two or more ahead is not shown (one chip per tab counts them); a hinted tool always is
  function farAhead(t) { return game.rank + 1 < unlockRank(t) && hinted !== t.id; }
  // the price of one placement (a drag tool: of one tile) at this country's prices
  function toolPrice(t) { return Advice.toolPrice(t); }
  function priceText(t) {
    const m = fmtMoney(toolPrice(t));
    return t.drag ? tr('{money} a tile', { money: m }) : m;
  }
  function oriented(t) { return !!t && (t.type === 'runway' || t.type === 'terminal' || t.type === 'tunnel' || !!(BUILDINGS[t.type] && BUILDINGS[t.type].oriented)); }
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
      // (the terminals' third line, "👥 7 900 wait": reserved so the bar does not change its height when it appears)
      b.insertAdjacentHTML('beforeend', '<span class="name"></span><span class="price"></span>' + (t.type === 'terminal' ? '<span class="need"></span>' : ''));
      toolsEl.appendChild(b);
      buttons[t.id] = b;
    }
    // (round 7 · group G) each tab's last chip: what later ranks open there, "🔒 +N at rank K"
    for (const T of BUILD_TABS) {
      const m = document.createElement('button');
      m.className = 'toolMore';
      m.dataset.more = T.id;
      m.hidden = true;
      toolsEl.appendChild(m);
      mores[T.id] = m;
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
    const m = e.target.closest('[data-more]');
    // (round 7 · group G) the chip of later ranks: Development, at the fold of that rank (what it opens, with the prices and the passengers it needs)
    if (m) { Sfx.click(); openScreen('development', { fold: 'lock' + m.dataset.rank }); return; }
    const b = e.target.closest('[data-tool]');
    if (b) pick(tool === b.dataset.tool ? null : b.dataset.tool, true);
  });

  function pick(id, fromClick) {
    const t = id ? TOOL_BY_ID[id] : null;
    if (id && !t) id = null;          // round 3 · U11: an unknown tool id (an old hint, a stale card) is no tool, not an error every frame
    // (round 7 · group G) a length the rank opens, while the next runway does not: lengthening is done on the runway's card
    const rm = t && runwayMode(t);
    if (rm && rm.lengthen) {
      const b = rm.lengthen;
      if (tool) { tool = null; BuildBar.onPick(null); }
      BuildInfoUI.show(null);
      Iso.centerOn(b.x + b.w / 2, b.y + b.h / 2, Iso.cam.zoom);
      Cards.open(b);
      // the card's Lengthen button of this length (or the first one) in view
      const btn = document.querySelector('#card [data-act="extend:' + t.len + '"], #card [data-act="extendbuy:' + t.len + '"]') || document.querySelector('#card [data-act^="extend"]');
      if (btn) requestAnimationFrame(() => btn.scrollIntoView({ block: 'nearest' }));
      if (fromClick) Sfx.click();
      refresh();
      return;
    }
    if (t && game && game.rank < unlockRank(t)) {
      const r = unlockRank(t), c = runwayCountLock(t);
      if (c && game.rank < c.n) {
        const a = { n: r, rank: tr(RANKS[r - 1].name) };
        Hud.banner('🔒 ' + (c.count === 2 ? tr('A second runway opens at rank {n} · {rank}', a) : c.count === 3 ? tr('A third runway opens at rank {n} · {rank}', a) : tr('A fourth runway opens at rank {n} · {rank}', a)) +
          (game.rank >= BUILDINGS.runway.unlock[t.len] ? ' · ' + tr('for a longer runway use Lengthen on its card') : ''));
      } else Hud.banner('🔒 ' + toolName(t) + ': ' + Lacks.rank(r));
      // (round 6 · group 3) the info panel says what the locked tool is for and when it opens, so that the rank is not the only thing a tap tells
      BuildInfoUI.show(t, true, Lacks.rank(r));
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
    const far = {}, rwLock = tab === 'runways' ? nextRunwayLock() : null;
    for (const id in buttons) {
      const b = buttons[id], t = TOOL_BY_ID[id];
      const rm = runwayMode(t), lengthen = !!(rm && rm.lengthen);
      const r = unlockRank(t), locked = game.rank < r && !lengthen;
      // (round 7 · group G) what is two ranks or more away, and a runway the next runway's rank waits for, is not shown
      const away = t.tab === tab && hinted !== id && ((rm && rm.hide) || (!rm && farAhead(t)));
      if (away && !(rm && rm.hide)) (far[r] = far[r] || []).push(id);
      const nd = b.children[3];
      const left = t.type === 'terminal' && seg && !locked ? seg[t.kind] : 0;
      if (nd) {
        // (final pass: "👥 2 900" said nothing on a phone, where there is no tooltip) the figure with its word
        const txt = left >= SEG_MARK_MIN ? tr('👥 {n} wait', { n: fmtNum(Math.round(left / 100) * 100) }) : '';
        if (nd.textContent !== txt) nd.textContent = txt;
        nd.title = txt ? tr('Not served a day: {n} passengers want to fly from a terminal of this kind', { n: fmtNum(Math.round(left / 100) * 100) }) : '';
        b.classList.toggle('wanted', !!txt && segTop === t.kind);
      }
      b.hidden = t.tab !== tab || away;
      b.classList.toggle('lengthen', lengthen);
      b.classList.toggle('on', tool === id);
      b.classList.toggle('hinted', hinted === id && tool !== id);
      b.classList.toggle('locked', locked);
      b.classList.toggle('poor', !locked && toolPrice(t) > game.money);
      const name = toolName(t);
      if (b.children[1].textContent !== name) b.children[1].textContent = name;
      // (playtest round 4 · D24) the neighbours' court forbids a new runway (Neighbours below NEIGH_COURT): the button says so, with the way out
      const court = t.type === 'runway' && !locked && game.buildings.some((o) => o.type === 'runway') && Meters.court();
      const price = lengthen ? tr('Lengthen: on its card') : locked ? '🔒 ' + lockText(t) : court ? '⚖️ ' + tr('court') : priceText(t);
      if (b.children[2].dataset.v !== price) { b.children[2].dataset.v = price; b.children[2].textContent = price; }
      b.classList.toggle('poor', !lengthen && (court || (!locked && toolPrice(t) > game.money)));
      // (round 6 · group 3) the tooltip says what it is for, and what is lacking when it is locked or too dear
      const lackM = !locked && !t.drag ? Lacks.money(toolPrice(t)) : null;
      const title = name + ' — ' + toolGives(t) + (lengthen ? ' · ' + tr('for a longer runway use Lengthen on its card') : locked ? ' · ' + Lacks.rank(r) : lackM ? ' · ' + lackM.text : '') + (court && !lengthen ? ' · ' + tr('The neighbours took you to court: no new runway until they are happier') : '');
      if (b.title !== title) b.title = title;
    }
    // (round 7 · group G) the chips: only the open tab's; the runways' says which runway waits for which rank, the others how many tools the nearest later rank adds
    for (const k in mores) {
      const m = mores[k];
      let txt = '', rk = 0;
      if (k === tab && rwLock) {
        rk = rwLock.n;
        txt = rwLock.count === 2 ? tr('2nd runway: rank {n}', { n: rk }) : rwLock.count === 3 ? tr('3rd runway: rank {n}', { n: rk }) : tr('4th runway: rank {n}', { n: rk });
      } else if (k === tab) {
        const ranks = Object.keys(far).map(Number).sort((a, c) => a - c);
        if (ranks.length) { rk = ranks[0]; txt = tr('+{n} at rank {k}', { n: far[rk].length, k: rk }); }
      }
      m.hidden = !txt;
      if (txt) {
        txt = '🔒 ' + nb(txt);
        if (m.dataset.v !== txt) { m.dataset.v = txt; m.textContent = txt; }
        m.dataset.rank = rk;
        m.title = tr('What rank {n} opens: Development (D)', { n: rk });
      }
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
    document.body.classList.toggle('barFolded', shown && !open);   // (round 7 · Ж+З) the asks keep clear of the chip in the middle (styles.css)
    if (!on && tool) pick(null);
    measure();
  }
  document.getElementById('barHide').addEventListener('click', () => { autoFolded = false; setOpen(false); Sfx.click(); });
  document.getElementById('barShow').addEventListener('click', () => { autoFolded = false; setOpen(true); Sfx.click(); });
  // (round 7 · Д+Е: "on a phone at rank 5 the map is a quarter of the screen") a phone: the bar folds while a card or a screen is open and comes back after
  // (unless a tool is in hand), and it starts folded once a game is at rank BAR_FOLD_RANK — B or the Build button bring it back. game.js calls it every frame
  let autoFolded = false, rankFoldedFor = null;
  const small = () => isCoarsePointer || window.innerHeight < 520 || window.innerWidth < 760;
  function auto(busy) {
    if (!shown || !game) return;
    if (!small()) { if (autoFolded) { autoFolded = false; setOpen(true); } return; }
    if (rankFoldedFor !== game && game.rank >= BAR_FOLD_RANK) { rankFoldedFor = game; if (open && !tool) setOpen(false); }
    if (busy && open && !tool) { autoFolded = true; setOpen(false); }
    else if (!busy && autoFolded) { autoFolded = false; setOpen(true); }
  }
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
    toggle() { autoFolded = false; setOpen(!open); },
    auto,
    // (round 7 · group G) the tab shown, e.g. the Terminals tab at the start of a game, while the guide's first step is the terminal
    setTab(id) { if (BUILD_TABS.some((x) => x.id === id) && tab !== id) { tab = id; refresh(); } },
    get tab() { return tab; },
    // the tool a hint suggests glows (null: none); show() opens a hidden bar
    hint(id) { if (hinted !== (id || null)) { hinted = id || null; refresh(); } },
    show() { autoFolded = false; if (!open) setOpen(true); },
    onPick: () => {},
    get tool() { return tool; },
    get isOpen() { return open; },
    set visible(on) { shown = on; setOpen(open); }
  };
})();
