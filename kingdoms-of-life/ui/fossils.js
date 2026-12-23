'use strict';

// Kingdoms of Life — the fossil map and the fossil bed on screen (session 10d, HMM3's puzzle map and Grail; sim/
// fossils.js, spec/adventure.md › The fossil map and the fossil bed). FossilUI.chip(): the HUD chip (the puzzle icon
// with the fossils studied of the FOSSIL_MAP_SHOW needed; a pick once the bed is marked; gone once it is dug);
// UI.views.fossilMap (key F, the chip, the menu, the atlas's Fossils tab): the decision first — dig here, swim to the
// bed, or the way to the nearest fossil not studied yet — then the picture: the sea around the bed in its biomes'
// colours on old paper, with its rocks, sites and sources, under stone pieces that each fossil studied lifts (the bed's
// red cross comes with the FOSSIL_MAP_SHOW-th); FossilUI.digBlock(obj): the bed's own card (ui/cards.js); the toasts
// and pop-ups of a new piece, the bed marked and the bed dug (the mentor's hint `firstFossil` at the first piece).
// Used by ui/hud.js, ui/cards.js, ui/atlas.js and game.js.

const FossilUI = (() => {
  const on = () => !!(G && G.bed);
  // session 11e: chapter 2's bed (the Rhynie hot spring) lies on land: "go there", not "swim there"
  const onLand = () => G.bed && (condAt(G.bed.x, G.bed.y) || []).includes('land');
  // the HUD chip: only once the first fossil is studied, until the bed is dug
  function chip() {
    if (!on() || G.bed.dug || (!G.fosMap.length && !G.bed.shown)) return '';
    const inner = G.bed.shown ? '<span class="ico">🧩</span><b>⛏</b>' : '<span class="ico">🧩</span><b>' + G.fosMap.length + '/' + FOSSIL_MAP_SHOW + '</b>';
    return '<button class="chip fossil' + (G.bed.shown ? ' shown' : '') + '" id="cFos" title="' + esc(tr('Fossil map')) + '">' + inner + '</button>';
  }

  // the nearest fossil the kingdom has not studied yet that the map shows → the object or null
  function nearestFossil() {
    const l = selLeader();
    let best = null, bd = Infinity;
    for (const o of G.objects) {
      if (o.t !== 'fossil' || G.fosMap.includes(o.id) || !isSeen(o.x, o.y)) continue;
      const p = findPath(l, o.x, o.y), d = p ? p.total : 1000 + Math.hypot(o.x - l.x, o.y - l.y);
      if (d < bd) { bd = d; best = o; }
    }
    return best;
  }

  // ── the picture: the region around the bed (sim/fossils.js fossilRegion) under its pieces ──
  const PAPER = [232, 217, 176];
  // the picture's width in CSS px: at most PIC_MAX, less on a narrow screen
  const PIC_MAX = 216;
  const picPx = () => Math.min(PIC_MAX, Math.floor((typeof innerWidth === 'number' ? innerWidth : 873) * 0.3));
  function mix(hex, f) {
    const n = parseInt(hex.slice(1), 16), c = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    return 'rgb(' + c.map((v, i) => Math.round(v * (1 - f) + PAPER[i] * f)).join(',') + ')';
  }
  function drawMap(ctx, W, H) {
    const R = fossilRegion(), T = W / R.w, open = fossilPiecesOpen(), P = FOSSIL_PIECE_TILES;
    const b = (x, y) => biomeAt(R.x0 + x, R.y0 + y);
    // the sea and the rocks in their colours, on old paper
    for (let y = 0; y < R.h; y++) for (let x = 0; x < R.w; x++) {
      const B = BIOMES[b(x, y)];
      ctx.fillStyle = B.impassable ? '#6b5a45' : mix(B.color, 0.25);
      ctx.fillRect(x * T, y * T, T + 0.5, T + 0.5);
    }
    // the coasts of the biomes
    ctx.strokeStyle = 'rgba(70,50,30,0.75)'; ctx.lineWidth = Math.max(1, T * 0.09); ctx.lineCap = 'round';
    ctx.beginPath();
    for (let y = 0; y < R.h; y++) for (let x = 0; x < R.w; x++) {
      if (x + 1 < R.w && b(x + 1, y) !== b(x, y)) { ctx.moveTo((x + 1) * T, y * T); ctx.lineTo((x + 1) * T, (y + 1) * T); }
      if (y + 1 < R.h && b(x, y + 1) !== b(x, y)) { ctx.moveTo(x * T, (y + 1) * T); ctx.lineTo((x + 1) * T, (y + 1) * T); }
    }
    ctx.stroke();
    // the landmarks that stay: settlement sites, atom sources, colonies
    const inR = (o) => o.x >= R.x0 && o.y >= R.y0 && o.x < R.x0 + R.w && o.y < R.y0 + R.h;
    for (const o of G.objects) if ((o.t === 'site' || o.t === 'source') && inR(o)) Art.object(Object.assign({}, o, { owner: null }), ctx, (o.x - R.x0 + 0.5) * T, (o.y - R.y0 + 0.5) * T, T * 1.1);
    for (const c of G.colonies) if (inR(c)) Art.colony(c, ctx, (c.x - R.x0 + 0.5) * T, (c.y - R.y0 + 0.6) * T, T * 1.1, KINGDOMS[G.kingdom].color);
    // X marks the spot
    const bx = (G.bed.x - R.x0 + 0.5) * T, by = (G.bed.y - R.y0 + 0.5) * T, d = T * 0.42;
    ctx.lineCap = 'round';
    for (const [w, c] of [[T * 0.42, 'rgba(40,20,10,0.9)'], [T * 0.26, '#d32f2f']]) {
      ctx.lineWidth = w; ctx.strokeStyle = c;
      ctx.beginPath(); ctx.moveTo(bx - d, by - d); ctx.lineTo(bx + d, by + d); ctx.moveTo(bx + d, by - d); ctx.lineTo(bx - d, by + d); ctx.stroke();
    }
    // the pieces still covered: a slab of stone with a shell pressed in
    const pw = P * T;
    for (let i = 0; i < FOSSIL_MAP_COLS * FOSSIL_MAP_ROWS; i++) {
      if (open.has(i)) continue;
      const px = (i % FOSSIL_MAP_COLS) * pw, py = Math.floor(i / FOSSIL_MAP_COLS) * pw;
      const g = ctx.createLinearGradient(px, py, px + pw, py + pw);
      g.addColorStop(0, '#9c8b72'); g.addColorStop(1, '#6f604c');
      ctx.fillStyle = g; ctx.fillRect(px, py, pw, pw);
      ctx.strokeStyle = 'rgba(255,240,210,0.18)'; ctx.lineWidth = 1;
      for (let k = 1; k < 4; k++) { ctx.beginPath(); ctx.moveTo(px, py + pw * k / 4 + (i % 3)); ctx.lineTo(px + pw, py + pw * k / 4 - (i % 2) * 2); ctx.stroke(); }
      // a spiral shell
      const cx = px + pw / 2, cy = py + pw / 2;
      ctx.strokeStyle = 'rgba(40,30,20,0.55)'; ctx.lineWidth = Math.max(1.2, T * 0.12);
      ctx.beginPath();
      for (let t = 0; t <= 1.001; t += 0.04) { const r = pw * 0.22 * t, a = t * Math.PI * 5; const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r; t ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.stroke();
    }
    // the seams between the pieces and the frame
    ctx.strokeStyle = 'rgba(40,25,10,0.7)'; ctx.lineWidth = 1.5;
    for (let c = 1; c < FOSSIL_MAP_COLS; c++) { ctx.beginPath(); ctx.moveTo(c * pw, 0); ctx.lineTo(c * pw, H); ctx.stroke(); }
    for (let r = 1; r < FOSSIL_MAP_ROWS; r++) { ctx.beginPath(); ctx.moveTo(0, r * pw); ctx.lineTo(W, r * pw); ctx.stroke(); }
    ctx.lineWidth = 3; ctx.strokeRect(1.5, 1.5, W - 3, H - 3);
  }
  function wireMap(win) {
    const cv = win.querySelector('canvas.fosMap');
    if (!cv) return;
    const css = +cv.getAttribute('width'), cssH = +cv.getAttribute('height'), dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    cv.style.width = css + 'px'; cv.style.height = cssH + 'px';
    cv.width = Math.round(css * dpr); cv.height = Math.round(cssH * dpr);
    const c = cv.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawMap(c, css, cssH);
  }

  // the dig: the Leader standing on the bed
  function digNow() {
    const r = dig(selLeader());
    if (!r.ok) { UI.toast(Txt.why(r), 'warn'); return; }
    Save.save(); HUD.update(); Render.dirty(); UI.closeAll(true);   // the dig's pop-up waits in the queue
  }
  // the decision on the bed's card and the fossil map: Dig here (with the Leader on it), or why not with the way out
  function digBlock(obj) {
    const l = selLeader(), r = canDig(l);
    if (r.ok) return '<div class="decide"><button class="btn primary" data-act="dig">⛏ ' + tr('Dig here') + '</button><span class="cost">' + tr('uses the rest of today: {n} move points', { n: Txt.mp(l.mp) }) + '</span></div>';
    if (l.x === obj.x && l.y === obj.y && r.go) return '<p class="warn">' + Txt.why(r) + '</p><div class="decide">' + ColonyUI.goBtn(r.go).replace('data-act="go"', 'data-act="way"') + '</div>';
    return '';
  }

  UI.views.fossilMap = (data) => {
    if (!on()) return { html: '<p>' + tr('There is no fossil bed on this map.') + '</p>' };
    const b = G.bed, obj = bedObject(), total = fossilTotal(), n = G.fosMap.length, left = fossilsToShow();
    let html = '<h2>🧩 ' + tr('Fossil map') + '</h2>', decide = '';
    const acts = {
      dig: digNow,
      go: (el) => ColonyUI.go(JSON.parse(el.dataset.go), { name: 'fossilMap', data }),
      way: (el) => ColonyUI.go(JSON.parse(el.dataset.go), { name: 'fossilMap', data }),
      card: () => UI.open('atlasCard', { id: b.card, back: { name: 'fossilMap', data } })
    };
    if (b.dug) {
      decide = '<p class="lead ok">' + tr('You found the fossil bed! The third star is yours when life lives through the {cat}.', { cat: tr(chapterData().cat.name).toLowerCase() }) + '</p>' +
        (ATLAS[b.card] ? '<div class="decide"><button class="btn primary" data-act="card">📖 ' + tr(ATLAS[b.card].title) + '</button></div>' : '');
    } else if (obj) {
      const l = selLeader(), here = l.x === obj.x && l.y === obj.y;
      decide = '<p class="lead">' + (onLand() ? tr('The fossil bed is marked on the map: go there with a land army and dig!') : tr('The fossil bed is marked on the map: swim there and dig!')) + '</p>';
      decide += here ? digBlock(obj) : '<div class="decide">' + ColonyUI.goBtn({ kind: 'tile', x: obj.x, y: obj.y }) + '</div>';
    } else {
      const f = nearestFossil();
      decide = '<p class="lead">' + tr('Study {n} more fossil to see where the fossil bed lies.|Study {n} more fossils to see where the fossil bed lies.', { n: left }) + '</p>';
      decide += f ? '<div class="decide">' + ColonyUI.goBtn({ kind: 'tile', x: f.x, y: f.y }, tr('Go to the nearest fossil')) + '</div>'
        : '<p class="grey">' + (twoRealms() ? tr('Fossils are stone discs on the map: explore the sea and the land to find them.') : tr('Fossils are stone discs on the map: explore the sea to find them.')) + '</p>';
    }
    const R = fossilRegion(), T = Math.floor(picPx() / R.w);
    const pic = '<canvas class="fosMap" width="' + (T * R.w) + '" height="' + (T * R.h) + '"></canvas>';
    let side = '<p><b>' + tr('Fossils studied: {n} of {m}', { n, m: total }) + '</b></p>';
    if (n >= 2 && !b.shown) side += '<p>' + tr('The picture shows the {biome}.', { biome: Txt.biome(biomeAt(b.x, b.y)) }) + '</p>';
    side += '<p class="fact">' + tr('Each fossil a Leader studies lifts a piece of stone off the map. Fossils are clues: they lead scientists to the rocks where life of the past lies buried.') + '</p>';
    html += decide + '<div class="fosRow">' + pic + '<div class="fosSide">' + side + '</div></div>';
    return { html, cls: 'wide fosWin', actions: acts, onOpen: (win) => wireMap(win) };
  };

  // ── the messages ──
  if (typeof GameEvents !== 'undefined') {
    GameEvents.on('fossilPiece', ({ n }) => {
      if (typeof document === 'undefined' || !G) return;
      if (n === 1) Mentor.say('firstFossil', { n: FOSSIL_MAP_SHOW }, () => UI.open('fossilMap'));
      if (typeof HUD !== 'undefined') HUD.update();
    });
    GameEvents.on('bedShown', ({ x, y }) => {
      if (typeof document === 'undefined' || !G) return;
      UI.queue({ id: 'bedShown', html: '<h3>🧩 ' + tr('The fossil map is clear!') + '</h3><p>' + (onLand() ? tr('A gold ring with a red cross marks the fossil bed on the map. Go there with a land army and dig.') : tr('A gold ring with a red cross marks the fossil bed on the map. Swim there with a Leader and dig.')) + '</p>',
        btns: '<button class="btn" data-act="show">' + tr('Show on the map') + '</button><button class="btn" data-act="map">🧩 ' + tr('Fossil map') + '</button>',
        actions: { show: () => Play.showTile(x, y), map: () => UI.open('fossilMap') } });
      if (typeof Render !== 'undefined') Render.reset();
    });
    GameEvents.on('dug', () => {
      if (typeof document === 'undefined' || !G) return;
      const card = ATLAS[G.bed.card] ? G.bed.card : null;   // (session 13e: Ghost Ranch's card comes in 13f)
      UI.queue({ id: 'dug', html: '<h3>⛏ ' + tr('You found a fossil bed!') + '</h3>' + (card ? '<p class="lead">' + esc(tr(ATLAS[card].fact)) + '</p>' : '') +
        '<p class="ok">★★★ ' + tr('The third star is yours when life lives through the {cat}.', { cat: tr(chapterData().cat.name).toLowerCase() }) + '</p>',
        btns: card ? '<button class="btn" data-act="card">📖 ' + tr('Open the card') + '</button>' : '', actions: { card: () => UI.open('atlasCard', { id: card }) } });
    });
  }

  return { chip, digBlock, digNow, nearestFossil };
})();
