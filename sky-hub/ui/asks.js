'use strict';

// Sky Hub — the owner's ask line (SPEC.md › Airport growth: the owner's asks; › Screens › Game: "the owner's ask
// line"): at the bottom of the map, over the build bar, one small strip per open ask (Asks.list(): one or two) —
// 🎯, its text, a progress bar with its count ("2 / 3"), the owner's grant and ✖ to say no (a second tap confirms:
// Actions.dismissAsk, the next ask opens). Written again every ASK_REFRESH_MS. The asks' news lines (a new ask, one done with its grant, one that
// can no longer be done) are in ui/news.js. game.js calls AskLine.update
// every frame; the sounds are in ui/sounds.js. The later list (round 3 · LATE): a chip "Later (N)" under the asks
// (#laterChip) opens a small panel (#laterPanel) with the postponed and the dismissed asks — text, grant, "Take"
// (Actions.takeAsk; disabled with the reason while no ask place is free).

const AskLine = (() => {
  const box = document.getElementById('askLine');
  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  let at = 0, lastHtml = '', sure = null, howOpen = null;   // howOpen: the ask whose "what is missing" lines are shown in full (a tap on them)
  const chip = document.getElementById('laterChip'), panel = document.getElementById('laterPanel');
  let laterOpen = false, lastChip = '', lastPanel = '';
  // the list folded to one chip (desktop: a compact corner list; the choice is remembered in the settings)
  let folded = null;        // read from the settings at the first look (they load after this file)

  function html(list) {
    if (folded === null) folded = Settings.get('asksFolded') === true;
    box.classList.toggle('folded', folded);
    // the fold chip is the LAST child (CSS `order: -1` puts it first on screen, so :nth-child rules over the asks hold)
    const fold = '<button class="askFold" data-fold="1" title="' + esc(folded ? tr('Show the owner\'s asks') : tr('Hide the owner\'s asks')) + '">🎯 ' +
      esc(tr('The owner\'s asks: {n}', { n: list.length })) + ' ' + (folded ? '▸' : '▾') + '</button>';
    return list.map((a) => {
      const p = Math.round(clamp(a.prog || 0, 0, 1) * 100);
      const no = sure === a.id, how = a.how && a.how.length ? a.how : null;
      return '<div class="ask" data-ask="' + esc(a.id) + '"><span class="askIcon">🎯</span>' +
        '<div class="askMain"><span class="askText" title="' + esc(a.text) + '">' + esc(a.text) + '</span>' +
        '<span class="askProg"><span class="bar"><span style="width:' + p + '%"></span></span>' + (a.progText ? '<small' + (a.progText.length > 12 ? ' class="long"' : '') + '>' + esc(a.progText) + '</small>' : '') + '</span>' +
        (how ? '<small class="askHow' + (howOpen === a.id ? ' wide' : '') + '" data-how="' + esc(a.id) + '" title="' + esc(how.join('. ')) + '">' + esc(howOpen === a.id ? how.join('. ') : how[0]) + '</small>' : '') + '</div>' +
        '<b class="askGrant" title="' + esc(tr("The owner's grant")) + '">🪙 +' + esc(fmtMoney(a.grant)) + '</b>' +
        '<button class="askNo' + (no ? ' sure' : '') + '" data-no="' + esc(a.id) + '" title="' + esc(tr('Not this one')) + '">' + (no ? esc(tr('Skip?')) : '✖') + '</button></div>';
    }).join('') + fold;
  }
  // the later list: the chip and (open) the panel; written again only when their text changes
  function laterHtml(later, full) {
    let h = '<div class="laterHead"><b>' + esc(tr('Put off for later')) + '</b><button class="x" data-lclose="1" title="' + esc(tr('Close')) + '">✖</button></div>';
    h += later.map((l) => '<div class="laterRow"><div class="laterMain"><span class="askText" title="' + esc(l.text) + '">' + esc(l.text) + '</span>' +
      '<small' + (l.met ? ' class="ok"' : '') + '>' + esc(l.met ? tr('Done already: the owner pays tonight') : l.dismissed ? tr('Skipped by you') : tr('Put off by the owner')) + '</small></div>' +
      '<b class="askGrant" title="' + esc(tr("The owner's grant")) + '">🪙 +' + esc(fmtMoney(l.grant)) + '</b>' +
      (l.met ? '' : '<button class="btn laterTake" data-take="' + esc(l.id) + '"' + (full ? ' disabled' : '') + '>' + esc(tr('Take')) + '</button>') + '</div>').join('');
    if (full && later.some((l) => !l.met)) h += '<p class="fine">' + esc(tr('Finish or skip one of the open asks first')) + '</p>';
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

  function update(playing) {
    if (!playing || !game || game.over) { box.hidden = true; chip.hidden = true; panel.hidden = true; laterOpen = false; at = 0; return; }
    const now = performance.now();
    if (now - at < ASK_REFRESH_MS) return;
    at = now;
    const list = Asks.list();
    const h = list.length ? html(list) : '';
    if (h !== lastHtml) { lastHtml = h; box.innerHTML = h; }
    box.hidden = !h;
    updateLater(true);
  }
  box.addEventListener('click', (e) => {
    const hw = e.target.closest('[data-how]');
    if (hw) { howOpen = howOpen === hw.dataset.how ? null : hw.dataset.how; lastHtml = ''; at = 0; Sfx.click(); update(true); return; }
    if (e.target.closest('[data-fold]')) { folded = !folded; Settings.set('asksFolded', folded); lastHtml = ''; at = 0; Sfx.click(); update(true); return; }
    const b = e.target.closest('[data-no]');
    // a short screen shows the first ask as one chip (styles.css): a tap on its text opens or closes the others
    if (!b) { if (e.target.closest('.askMain') && box.children.length > 2) box.classList.toggle('open'); return; }
    const id = b.dataset.no;
    if (sure !== id) { sure = id; at = 0; Sfx.click(); update(true); return; }
    sure = null;
    const r = Actions.dismissAsk(id);
    if (r && !r.ok) Hud.banner(r.reason);
    else Sfx.click();
    at = 0; update(true);
  });
  // a tap elsewhere takes the "Skip?" back
  document.addEventListener('pointerdown', (e) => { if (sure && !e.target.closest('#askLine')) { sure = null; at = 0; } });
  GameEvents.on('newGame', () => { sure = null; laterOpen = false; lastHtml = ''; at = 0; });
  GameEvents.on('loaded', () => { sure = null; laterOpen = false; lastHtml = ''; at = 0; });
  // (the owner's lines in the HUD are in ui/news.js) a change of the asks is drawn at once
  for (const ev of ['askNew', 'askDone', 'askLater', 'askFailed']) GameEvents.on(ev, () => { at = 0; });

  return { update };
})();
