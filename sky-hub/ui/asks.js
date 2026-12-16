'use strict';

// Sky Hub — the owner's ask line (SPEC.md › Airport growth: the owner's asks; › Screens › Game: "the owner's ask
// line"): at the bottom of the map, over the build bar, one small strip per open ask (Asks.list(): one or two) —
// 🎯, its short title, a progress bar with its count ("2 / 3") — the first ask's five basics as icons with ticks —, the
// owner's grant and ✖. Written again every ASK_REFRESH_MS. Round 7 · group B (docs/game-ui.md rules 5 and 15):
//   · ✖ folds an ask away to the chip "🎯 The owner's asks: N ▸" (game.ui.tucked; the chip brings them all back) — it no
//     longer says no to it;
//   · a tap on an ask opens its detail under it: why (data/asks.js), how to do it in at most three lines (Asks.how, or the
//     data's how line; the first ask: what is missing), "Show me" that goes to the place (Asks.target: a tool picked, a
//     building's card, the Services screen at the service and its step, a screen, the meters' pop-up, a map mode, the grand
//     programmes) and "Give up this ask" — a second tap confirms (Actions.dismissAsk: it goes to the later list, the next
//     one opens). While a detail is open the hints wait (ui/hints.js, AskLine.detailOpen).
// The asks' news lines (a new ask, one done with its grant, one that can no longer be done) are in ui/news.js. game.js
// calls AskLine.update every frame; the sounds are in ui/sounds.js. The later list (round 3 · LATE): a chip "Later (N)"
// under the asks (#laterChip) opens a small panel (#laterPanel) with the postponed and the given-up asks — text, grant,
// "Take" (Actions.takeAsk; disabled with the reason while no ask place is free).
// Round 7 · Ж+З (a phone at 844 × 390: the plate lay over the bottom of an open card and the "Construction" chip): on a phone or a short window
// (up to 640 high: the asks sit at the bottom right there), while a building's
// or a flight's card is open, the plates fold to their chip "🎯 The owner's asks: N ▸" at the bottom left (body.asksCover, styles.css; the offer
// and the people notices step away too) — a tap on it closes the card and the asks come back. Final pass: a map mode (its labels) folds them too; a tap ends the mode.

const AskLine = (() => {
  const box = document.getElementById('askLine');
  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  let at = 0, lastHtml = '', sure = null, detail = null;   // sure: the ask whose "Give up" waits for its second tap; detail: the ask whose detail is open
  const chip = document.getElementById('laterChip'), panel = document.getElementById('laterPanel');
  let laterOpen = false, lastChip = '', lastPanel = '';
  // the list folded to one chip (desktop: a compact corner list; the choice is remembered in the settings)
  let folded = null;        // read from the settings at the first look (they load after this file)
  // (round 7 · Ж+З) a phone or a short window (the asks at the bottom right, where a card opens) with a card open: the plates fold to their chip
  let cover = false;
  const small = () => isCoarsePointer || window.innerHeight <= 640 || window.innerWidth < 760;
  // the asks folded away one by one with their ✖ (kept in the game: game.ui.tucked)
  function tucked() {
    if (!game.ui) game.ui = { hintsSeen: null, tucked: [] };
    if (!game.ui.tucked) game.ui.tucked = [];
    return game.ui.tucked;
  }
  // the first ask's five basics as icons: done ✔, under construction ⏳, built but not working ⚠️, missing dimmed
  const PART_ICON = { terminal: '🏢', stand: '🛩️', runway: '🛬', tower: '🗼', fire: '🚒', flight: '✈' };   // (final pass: the sixth, the first flight)
  const PART_MARK = { done: '✔', building: '⏳', broken: '⚠️', missing: '' };
  const PART_NAME = { terminal: 'terminal', stand: 'stands', runway: 'runway', tower: 'control tower', fire: 'fire station', flight: 'first flight' };
  function partsHtml(parts) {
    return '<span class="askParts">' + parts.map((p) => '<span class="part ' + p.state + '" title="' + esc(tr(PART_NAME[p.key])) + '">' + PART_ICON[p.key] +
      (PART_MARK[p.state] ? '<i>' + PART_MARK[p.state] + '</i>' : '') + '</span>').join('') + '</span>';
  }
  // the detail of an ask: why, how (at most three lines), Show me, Give up
  function detailHtml(a) {
    const lines = [];
    if (a.why) lines.push(a.why);
    const how = (a.how || []).length ? a.how : a.howText ? [a.howText] : [];
    for (const l of how) if (lines.length < 3) lines.push(l);
    // (round 7 · Д+Е) the basics are the icons with their names, not a sentence repeating the icons above ("Missing: no terminal, no stands…")
    const names = a.parts ? '<p class="askPartNames">' + a.parts.map((p) => '<span class="part ' + p.state + '">' + PART_ICON[p.key] + (PART_MARK[p.state] ? '<i>' + PART_MARK[p.state] + '</i>' : '') + ' ' + esc(tr(PART_NAME[p.key])) + '</span>').join(' ') + '</p>' : '';
    return '<div class="askDetail">' + names + lines.map((l) => '<p>' + esc(l) + '</p>').join('') + '<div class="askActs">' +
      (a.target ? '<button class="btn small primary" data-go="' + esc(a.id) + '">' + esc(tr('Show me')) + ' ▸</button>' : '') +
      '<button class="askGiveUp' + (sure === a.id ? ' sure' : '') + '" data-giveup="' + esc(a.id) + '">' + esc(sure === a.id ? tr('Sure? Give it up') : tr('Give up this ask')) + '</button></div></div>';
  }
  function html(list) {
    if (folded === null) folded = Settings.get('asksFolded') === true;
    const tk = tucked(), shown = folded || cover ? [] : list.filter((a) => tk.indexOf(a.id) < 0), hidden = list.length - shown.length;
    box.classList.toggle('folded', folded);
    if (detail && !shown.some((a) => a.id === detail)) detail = null;
    // the fold chip is the LAST child (CSS `order: -1` puts it first on screen, so :nth-child rules over the asks hold); with asks folded away it shows on every screen
    const fold = '<button class="askFold' + (hidden ? ' tucked' : '') + (cover ? ' cover' : '') + '" data-fold="1" title="' + esc(hidden ? tr('Show the owner\'s asks') : tr('Hide the owner\'s asks')) + '">🎯 ' +
      esc(tr('The owner\'s asks: {n}', { n: hidden || list.length })) + ' ' + (hidden ? '▸' : '▾') + '</button>';
    return shown.map((a) => {
      const p = Math.round(clamp(a.prog || 0, 0, 1) * 100);
      const how = a.how && a.how.length ? a.how : null;
      const prog = a.parts ? partsHtml(a.parts)
        : '<span class="bar"><span style="width:' + p + '%"></span></span>' + (a.progText ? '<small' + (a.progText.length > 12 ? ' class="long"' : '') + '>' + esc(a.progText) + '</small>' : '');
      return '<div class="ask' + (detail === a.id ? ' open' : '') + '" data-ask="' + esc(a.id) + '"><span class="askIcon">🎯</span>' +
        '<div class="askMain" data-open="' + esc(a.id) + '"><span class="askText" title="' + esc(a.text) + '">' + esc(a.text) + '</span>' +
        '<span class="askProg">' + prog + '</span>' +
        (how && detail !== a.id ? '<small class="askHow">' + esc(how[0]) + '</small>' : '') + '</div>' +
        '<b class="askGrant" title="' + esc(tr("The owner's grant")) + '">🪙 +' + esc(fmtMoney(a.grant)) + '</b>' +
        '<button class="askNo" data-tuck="' + esc(a.id) + '" title="' + esc(tr('Fold it away: the chip brings it back')) + '">✖</button>' +
        (detail === a.id ? detailHtml(a) : '') + '</div>';
    }).join('') + fold;
  }
  // the later list: the chip and (open) the panel; written again only when their text changes
  function laterHtml(later, full) {
    let h = '<div class="laterHead"><b>' + esc(tr('Put off for later')) + '</b><button class="x" data-lclose="1" title="' + esc(tr('Close')) + '">✖</button></div>';
    h += later.map((l) => '<div class="laterRow"><div class="laterMain"><span class="askText" title="' + esc(l.text) + '">' + esc(l.text) + '</span>' +
      '<small' + (l.met ? ' class="ok"' : '') + '>' + esc(l.met ? tr('Done already: the owner pays tonight') : l.dismissed ? tr('Given up by you') : tr('Put off by the owner')) + '</small></div>' +
      '<b class="askGrant" title="' + esc(tr("The owner's grant")) + '">🪙 +' + esc(fmtMoney(l.grant)) + '</b>' +
      (l.met ? '' : '<button class="btn laterTake" data-take="' + esc(l.id) + '"' + (full ? ' disabled' : '') + '>' + esc(tr('Take')) + '</button>') + '</div>').join('');
    if (full && later.some((l) => !l.met)) h += '<p class="fine">' + esc(tr('Finish or give up one of the open asks first')) + '</p>';
    return h;
  }
  function updateLater(on) {
    const later = on ? Asks.laterList() : [];
    if (!later.length) laterOpen = false;
    const full = Asks.list().length >= ASKS_ACTIVE;
    const c = later.length ? '⏳ ' + tr('Later: {n}', { n: later.length }) : '';
    if (c !== lastChip) { lastChip = c; chip.textContent = c; }
    chip.hidden = !c;
    chip.classList.toggle('on', laterOpen);
    const p = laterOpen ? laterHtml(later, full) : '';
    if (p !== lastPanel) { lastPanel = p; setHtml(panel, p); }
    panel.hidden = !laterOpen;
  }
  chip.addEventListener('click', () => { laterOpen = !laterOpen; Sfx.click(); updateLater(true); });
  panel.addEventListener('click', (e) => {
    if (e.target.closest('[data-lclose]')) { laterOpen = false; Sfx.click(); updateLater(true); return; }
    const b = e.target.closest('[data-take]');
    if (!b || b.disabled) return;
    const r = Actions.takeAsk(b.dataset.take);
    if (r && !r.ok) Hud.banner(r.reason); else Sfx.click();
    at = 0; update(true);
  });
  // a tap elsewhere closes the panel
  document.addEventListener('pointerdown', (e) => { if (laterOpen && !e.target.closest('#laterPanel, #laterChip')) { laterOpen = false; updateLater(true); } });

  let offerPeek = false;
  function update(playing) {
    if (!playing || !game || game.over) { if (cover) { cover = false; document.body.classList.remove('asksCover'); } box.hidden = true; chip.hidden = true; panel.hidden = true; laterOpen = false; detail = null; sure = null; at = 0; return; }
    // (final pass: the plates lay over the Load mode's labels on a phone) a map mode with its labels folds them the same way
    // (round 9 · 48) on a low screen an open airline offer folds them too: the offer and the asks left a strip of map; a tap on the chip shows them until the offer goes
    if (!game.offer) offerPeek = false;
    const c = small() && !!(Cards.building || Cards.flight || MapModes.mode || (window.innerHeight <= 520 && game.offer && !offerPeek));
    if (c !== cover) { cover = c; at = 0; document.body.classList.toggle('asksCover', c); if (c) detail = null; }
    const now = performance.now();
    if (now - at < ASK_REFRESH_MS) return;
    at = now;
    const list = Asks.list();
    // (final pass) an ask done, put off or failed leaves the folded list: the chip counts only what it hides, and an ask taken back opens unfolded
    const tk = tucked();
    for (let i = tk.length - 1; i >= 0; i--) if (!list.some((a) => a.id === tk[i])) tk.splice(i, 1);
    const h = list.length ? html(list) : '';
    if (h !== lastHtml) { lastHtml = h; box.innerHTML = h; }
    box.hidden = !h;
    updateLater(true);
  }
  const redraw = () => { lastHtml = ''; at = 0; update(true); };
  // "Show me": the place of the act (the same ways as the Development screen's advice, and three of its own)
  function go(act) {
    if (!act) return;
    if (act.type === 'meter') Hud.showMeter(act.key);
    else if (act.type === 'mode') { if (MapModes.mode !== act.mode) MapModes.set(act.mode); }
    else if (act.type === 'prog') openScreen('programmes');
    else Development.go(act);
  }
  box.addEventListener('click', (e) => {
    if (e.target.closest('[data-fold]')) {
      if (cover) { if (Cards.building || Cards.flight) { Cards.close(); Sfx.click(); } else if (MapModes.mode) MapModes.set(MapModes.mode); else offerPeek = true; redraw(); return; }   // the card (or the map mode) goes, the asks come back as they were
      const tk = tucked();
      if (folded || tk.length) { folded = false; tk.length = 0; } else folded = true;
      Settings.set('asksFolded', folded); detail = null; Sfx.click(); redraw(); return;
    }
    const t = e.target.closest('[data-tuck]');
    if (t) { const tk = tucked(); if (tk.indexOf(t.dataset.tuck) < 0) tk.push(t.dataset.tuck); if (detail === t.dataset.tuck) detail = null; sure = null; Sfx.click(); redraw(); return; }
    const g = e.target.closest('[data-go]');
    if (g) {
      const a = Asks.list().find((x) => x.id === g.dataset.go);
      detail = null; sure = null; redraw();
      if (a && a.target) go(a.target); else Sfx.error();
      return;
    }
    const u = e.target.closest('[data-giveup]');
    if (u) {
      const id = u.dataset.giveup;
      if (sure !== id) { sure = id; Sfx.click(); redraw(); return; }
      sure = null; detail = null;
      const r = Actions.dismissAsk(id);
      if (r && !r.ok) Hud.banner(r.reason); else Sfx.click();
      redraw();
      return;
    }
    if (e.target.closest('.askDetail')) return;
    const m = e.target.closest('[data-open]');
    if (m) { detail = detail === m.dataset.open ? null : m.dataset.open; sure = null; Sfx.click(); redraw(); return; }
    // a short screen shows the first ask as one chip with "+1" (styles.css): a tap beside its text opens or closes the others
    if (e.target.closest('.ask') && box.children.length > 2) box.classList.toggle('open');
  });
  // a tap elsewhere closes the detail and takes the "Give up?" back
  document.addEventListener('pointerdown', (e) => { if ((sure || detail) && !e.target.closest('#askLine')) { sure = null; detail = null; at = 0; lastHtml = ''; } });
  GameEvents.on('newGame', () => { sure = null; detail = null; laterOpen = false; lastHtml = ''; at = 0; });
  GameEvents.on('loaded', () => { sure = null; detail = null; laterOpen = false; lastHtml = ''; at = 0; });
  // (the owner's lines in the HUD are in ui/news.js) a change of the asks is drawn at once
  for (const ev of ['askNew', 'askDone', 'askLater', 'askFailed']) GameEvents.on(ev, () => { at = 0; });

  return { update, get detailOpen() { return !!detail && !box.hidden; }, get cover() { return cover; } };
})();
