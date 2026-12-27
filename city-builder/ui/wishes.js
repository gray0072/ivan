'use strict';

// City Builder — the chip of the residents' wish (sim/wishes.js): a face, what it says, the figure behind it and what the
// city gets for it. A tap leads there: to the free lot with the tool in the hand, to the building's card, to the Next title
// card. ✖ folds it to a 💬 button until the player wants it back; the next wish comes unfolded. When it is granted the
// houses that asked send up hearts (Renderer.cheer) and the chip says thank you for a while; a tap shows them again.
// It hides under an open card, no key ever presses it, and nothing is asked of the player: a wish that is left alone goes
// away by itself. game.js calls refresh and signs, and fills onTool, onShow, onPlace and onTitle.

const Wishes = (() => {
  const chip = document.getElementById('wish');
  const THANKS_MS = 7000;                    // the thanks stay this long, counted while they can be seen
  let html = '', key = '', met = false;
  let thanks = null, left = 0, lastAt = 0;   // the granted wish { wish, pay, homes, city }, how long its thanks stay, the last refresh
  let marks = [], marksKey = '';             // the houses that still wait, and what they were worked out for
  let shown = null;                          // the last answer of signs()

  const open = () => (city && city.wishes && city.wishes.now) || null;
  const reward = (pay) => '<em><span>👥 +' + WISH_DRAW + '</span>' + (pay ? ' <span>💰 +' + money(pay) + '</span>' : '') + '</em>';
  const face = (f) => '<i class="who">' + f + '</i>';
  const X = (act, label) => '<button class="x" data-act="' + act + '" tabindex="-1" title="' + label + '" aria-label="' + label + '">✖</button>';
  const quote = (text) => '<b>' + tr('“{text}”', { text: tr(text) }) + '</b>';

  // the figure under the words, and for something big the money for it
  function fact(w) {
    const k = wishKind(w), b = w.kind === 'full' && run.byId.get(w.b);
    const d = b ? def(b) : LEVELS[w.type][w.up], n = marks.length;
    const p = w.kind === 'big' ? projectState(w) : null;
    return tr(k.fact, { n: number(n), name: tr(d.name) }) + (p && p.short ? ' · ' + money(Math.max(0, city.money)) + ' / ' + money(p.cost) : '');
  }

  function render(w) {
    const p = thanks;
    if (p) return '<button class="ask" data-act="cheer" tabindex="-1">' + face(wishText(p.wish, 'face')) + '<span>' + quote(wishText(p.wish, 'thanks')) + reward(p.pay) + '</span></button>' + X('bye', tr('Close'));
    if (w.shut) return '<button class="fold" data-act="unfold" tabindex="-1" title="' + tr('A wish') + '" aria-label="' + tr('A wish') + '">💬</button>';
    return '<button class="ask" data-act="go" tabindex="-1">' + face(wishText(w, 'face')) + '<span>' + quote(wishText(w, 'say')) +
      '<small>' + (met ? '✔ ' + tr('Done! The thanks come at the end of the month.') : fact(w)) + '</small>' + reward(w.pay) + '</span></button>' + X('fold', tr('Later'));
  }

  // the nearest to the place first: that house speaks
  const byNear = (list, w) => list.slice().sort((a, b) => Math.hypot(a.x - w.x, a.y - w.y) - Math.hypot(b.x - w.x, b.y - w.y));

  function refresh() {
    const now = performance.now(), dt = Math.min(500, now - lastAt), w = open();
    lastAt = now;
    if (thanks && !chip.hidden && chip.getClientRects().length && !document.body.classList.contains('inScreen')) left -= dt;
    if (thanks && (left <= 0 || thanks.city !== city)) thanks = null;
    if (!thanks && !w) { hide(); return; }
    // what has been answered is asked again only when the city changed
    const mk = w ? [city.seed, w.at, w.kind, run.rev, city.month].join() : '';
    if (mk !== marksKey) { marksKey = mk; met = !!w && wishMet(w); marks = w ? byNear(wishLeft(w), w) : []; shown = null; }
    const k = [mk, met, w && w.shut, !!thanks, w && w.kind === 'big' ? city.money : 0, I18N.lang].join();
    if (k !== key) {
      key = k;
      const next = render(w);
      if (next !== html) chip.innerHTML = html = next;
      chip.classList.toggle('met', !thanks && met);
      chip.classList.toggle('done', !!thanks);
    }
    chip.hidden = false;
  }

  // Who is marked on the map: the one who speaks; while the tool that helps is in the hand all who wait: { key, list } or null
  function signs(tool) {
    const w = open();
    if (!w || w.shut || thanks || met || chip.hidden || !marks.length) return null;
    const all = tool === w.type;
    if (!shown || shown.all !== all || shown.of !== marks) shown = { all, of: marks, key: marksKey + all, list: marks.slice(0, all ? marks.length : 1).map((b) => [b, wishText(w, 'face')]) };
    return shown;
  }

  const middle = (list) => { const n = list.length || 1; return { x: list.reduce((s, b) => s + b.x, 0) / n, y: list.reduce((s, b) => s + b.y, 0) / n }; };
  function showHomes(list) { if (list.length) { const m = middle(list); Renderer.centerOn(m.x + 0.5, m.y + 0.5); } }

  function go(w) {
    const d = BUILDINGS[w.type];
    if (met) { showHomes(wishFrom(w)); return; }
    if (w.kind === 'big') {
      const p = projectState(w);
      if (w.type !== 'hall' && p.short) { Wishes.onTitle(); return; }
      if (p.b) { Wishes.onShow(p.b); return; }
      const at = bestLot(w.type);
      if (at) Wishes.onPlace({ type: w.type, x: at.x, y: at.y }); else Hud.showBanner(tr('No free lot {w} × {h}: move or sell something.', { w: d.w, h: d.h }), true);
      return;
    }
    const b = run.byId.get(w.b);
    if (b) { Wishes.onShow(b, w.kind === 'festival'); return; }
    // the lot of the day it was asked may be taken by now
    const at = wishSpot(w.type, marks) || w;
    Wishes.onTool(w.type, at.x, at.y);
  }

  mouseOnly(chip);
  chip.addEventListener('click', (e) => {
    const b = e.target.closest('button'), w = open();
    if (!b) return;
    const act = b.dataset.act;
    if (act === 'cheer') { if (thanks) { showHomes(thanks.homes); Renderer.cheer(thanks.homes); } return; }
    Sfx.click();
    if (act === 'bye') thanks = null;
    else if (act === 'fold' && w) w.shut = true;
    else if (act === 'unfold' && w) delete w.shut;
    else if (act === 'go' && w) go(w);
    refresh();
  });

  GameEvents.on('wishDone', (e) => {
    thanks = { ...e, homes: e.homes.filter((b) => !b.ruin), city };
    left = THANKS_MS;
    key = '';
    Renderer.cheer(thanks.homes);
  });

  // how high the chip is: on a screen held upright the banner stands over it (--wish in styles.css)
  new ResizeObserver(() => document.documentElement.style.setProperty('--wish', chip.offsetHeight ? chip.offsetHeight + 6 + 'px' : '0px')).observe(chip);

  function hide() { chip.hidden = true; key = ''; }
  // the same from the face on the map
  function goNow() { const w = open(); if (w && !thanks) go(w); }
  return { refresh, hide, signs, go: goNow, onTool: () => {}, onShow: () => {}, onPlace: () => {}, onTitle: () => {} };
})();
