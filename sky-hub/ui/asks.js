'use strict';

// Sky Hub — the owner's ask line (SPEC.md › Рост аэропорта: «Просьбы владельца»; › Экраны › Игра: "строка просьбы
// владельца"): at the bottom of the map, over the build bar, one small strip per open ask (Asks.list(): one or two) —
// 🎯, its text, a progress bar with its count ("2 / 3"), the owner's grant and ✖ to say no (a second tap confirms:
// Actions.dismissAsk, the next ask opens). Written again every ASK_REFRESH_MS. The asks' news as banners: a new ask
// (with a short chime), one done (with its grant), one that can no longer be done. game.js calls AskLine.update
// every frame; the sounds are in ui/sounds.js.

const AskLine = (() => {
  const box = document.getElementById('askLine');
  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  let at = 0, lastHtml = '', sure = null;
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
      const no = sure === a.id;
      return '<div class="ask" data-ask="' + esc(a.id) + '"><span class="askIcon">🎯</span>' +
        '<div class="askMain"><span class="askText" title="' + esc(a.text) + '">' + esc(a.text) + '</span>' +
        '<span class="askProg"><span class="bar"><span style="width:' + p + '%"></span></span>' + (a.progText ? '<small>' + esc(a.progText) + '</small>' : '') + '</span></div>' +
        '<b class="askGrant" title="' + esc(tr("The owner's grant")) + '">🪙 +' + esc(fmtMoney(a.grant)) + '</b>' +
        '<button class="askNo' + (no ? ' sure' : '') + '" data-no="' + esc(a.id) + '" title="' + esc(tr('Not this one')) + '">' + (no ? esc(tr('Skip?')) : '✖') + '</button></div>';
    }).join('') + fold;
  }
  function update(playing) {
    if (!playing || !game || game.over) { box.hidden = true; at = 0; return; }
    const now = performance.now();
    if (now - at < ASK_REFRESH_MS) return;
    at = now;
    const list = Asks.list();
    const h = list.length ? html(list) : '';
    if (h !== lastHtml) { lastHtml = h; box.innerHTML = h; }
    box.hidden = !h;
  }
  box.addEventListener('click', (e) => {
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
  GameEvents.on('newGame', () => { sure = null; lastHtml = ''; at = 0; });
  GameEvents.on('loaded', () => { sure = null; lastHtml = ''; at = 0; });

  // ---------- the news ----------
  const live = () => !preview && (state === 'playing' || state === 'screen');
  GameEvents.on('askNew', (e) => { at = 0; if (live() && e.ask) Hud.news('🎯 ' + tr('The owner asks: {text}', { text: e.ask.text })); });
  GameEvents.on('askDone', (e) => { at = 0; if (live() && e.ask) Hud.news('🎉 ' + tr('Done: {text} · +{money}', { text: e.ask.text, money: fmtMoney(e.grant || 0) })); });
  GameEvents.on('askFailed', (e) => { at = 0; if (live() && e.ask) Hud.news('❌ ' + tr('Too late for: {text}', { text: e.ask.text })); });

  return { update };
})();
