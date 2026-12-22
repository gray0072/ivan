'use strict';

// Kingdoms of Life — the fossil map and the fossil bed (session 10d; HMM3's obelisks, puzzle map and Grail; spec/
// adventure.md › The fossil map and the fossil bed, spec/world.md › Result of the chapter). The chapter's map hides a
// fossil bed (`bed: { x, y, card }` in data/maps/; a Lagerstätte like the Burgess Shale). Every fossil a Leader studies
// for the first time (by any Leader: G.fosMap, the fossils' ids in the order studied) uncovers its share of the
// fossil map, a picture of the sea around the bed in FOSSIL_MAP_COLS × FOSSIL_MAP_ROWS pieces (the far ones first; the
// piece with the bed comes with the FOSSIL_MAP_SHOW-th fossil). With FOSSIL_MAP_SHOW fossils studied the bed is marked
// on the map: an object `bed` is put on its tile (before that it is plain water, so no path goes round it) and its
// tiles are seen. A Leader standing on it digs (canDig / dig): the rest of the day's move points, at least some left;
// it opens the bed's atlas card and gives the chapter's third star (sim/chapter.js: ★★★ = the fossil bed found or the
// Master of the Era beaten). No DOM: emits `fossilPiece {n, total, shown}`, `bedShown {x, y}`, `dug {leader, x, y}`.
// Used by sim/leader.js (visit), sim/state.js (newGame, loadGame), sim/chapter.js, ui/fossils.js, ui/cards.js,
// game.js and the tools (map-check, the bot).

// the bed of a new game from the map's data, or null when the chapter has none
function bedOfMap(md) { return md && md.bed ? { x: md.bed.x, y: md.bed.y, card: md.bed.card || null, shown: false, dug: 0 } : null; }

// the fossils of the map (studied or not) → how many make the whole fossil map
function fossilTotal() { return G.objects.filter((o) => o.t === 'fossil').length + G.fosMap.filter((id) => !objectById(id)).length; }
// the pieces of the fossil map
function fossilPieceCount() { return FOSSIL_MAP_COLS * FOSSIL_MAP_ROWS; }
// how many pieces n fossils uncover (all of them with every fossil)
function piecesFor(n) { const t = fossilTotal(); return t ? Math.min(fossilPieceCount(), Math.round(fossilPieceCount() * n / t)) : 0; }

// the region of the map the picture shows → { x0, y0, w, h, piece: { c, r } of the bed }: the bed stands in the middle
// tile of the piece in column 1, row 1 (moved when the map's edge is near)
function fossilRegion() {
  const P = FOSSIL_PIECE_TILES, w = FOSSIL_MAP_COLS * P, h = FOSSIL_MAP_ROWS * P, b = G.bed;
  const x0 = clamp(b.x - (P + Math.floor(P / 2)), 0, Math.max(0, G.map.w - w)), y0 = clamp(b.y - (P + Math.floor(P / 2)), 0, Math.max(0, G.map.h - h));
  return { x0, y0, w, h, piece: { c: Math.floor((b.x - x0) / P), r: Math.floor((b.y - y0) / P) } };
}

// the order the pieces are uncovered in → [piece index r * COLS + c]: the far ones first (a game's seed breaks the
// ties), and the bed's piece with its two nearest neighbours as the share of the FOSSIL_MAP_SHOW-th fossil
function fossilPieceOrder() {
  const R = fossilRegion(), C = FOSSIL_MAP_COLS, n = fossilPieceCount();
  const tie = (i) => ((i + 1) * 2654435761 ^ (G.seed || 0)) >>> 0;
  const dist = (i) => Math.max(Math.abs((i % C) - R.piece.c), Math.abs(Math.floor(i / C) - R.piece.r)) + Math.hypot((i % C) - R.piece.c, Math.floor(i / C) - R.piece.r) / 10;
  const all = Array.from({ length: n }, (x, i) => i).sort((a, b) => dist(b) - dist(a) || tie(a) - tie(b));
  const total = fossilTotal(), per = total ? n / total : n;
  const k = Math.max(1, Math.min(3, Math.round(per)));
  const near = all.slice(-k), rest = all.slice(0, n - k);
  const at = Math.max(0, Math.round(per * (FOSSIL_MAP_SHOW - 1)));
  return rest.slice(0, at).concat(near, rest.slice(at));
}
// the pieces uncovered now → Set of piece indices
function fossilPiecesOpen() { return new Set(fossilPieceOrder().slice(0, piecesFor(G.fosMap.length))); }

// a fossil studied by a Leader (sim/leader.js visit): a new one adds its piece; the FOSSIL_MAP_SHOW-th marks the bed
function fossilStudied(obj) {
  if (!G.bed || !obj || G.fosMap.includes(obj.id)) return null;
  G.fosMap.push(obj.id);
  const n = G.fosMap.length, out = { n, total: fossilTotal(), shown: false };
  if (n >= FOSSIL_MAP_SHOW && !G.bed.shown) { showBed(); out.shown = true; }
  GameEvents.emit('fossilPiece', out);
  return out;
}

// the bed marked on the map: its object on the tile, the tiles around it seen
function showBed() {
  const b = G.bed;
  if (!b || b.shown) return;
  b.shown = true;
  if (!G.objects.some((o) => o.t === 'bed')) G.objects.push({ id: 'bed', t: 'bed', x: b.x, y: b.y, card: b.card, dug: !!b.dug });
  reveal(b.x, b.y, 1);
  GameEvents.emit('bedShown', { x: b.x, y: b.y });
}
function bedObject() { return G.objects.find((o) => o.t === 'bed') || null; }
// how many more fossils until the bed is marked (0 once it is)
function fossilsToShow() { return G.bed ? Math.max(0, FOSSIL_MAP_SHOW - G.fosMap.length) : 0; }

// can the Leader dig here → { ok } or a refusal with its way out
function canDig(leader) {
  const b = G.bed, obj = bedObject();
  if (!b) return refuse('There is no fossil bed on this map.');
  if (!obj) return refuse('Study {n} more fossil: then the fossil map shows where to dig.|Study {n} more fossils: then the fossil map shows where to dig.', { n: fossilsToShow() }, { go: { kind: 'fossilMap' } });
  if (b.dug) return refuse('You found this fossil bed already.', {}, { done: true });
  if (G.result) return refuse('The chapter is over');
  if (!leader || leader.x !== obj.x || leader.y !== obj.y) return refuse('Stand your Leader on it first.', {}, { go: { kind: 'tile', x: obj.x, y: obj.y } });
  if (leader.mp < 1) return refuse('Digging takes the rest of the day: no move points left today. Dig tomorrow.', {}, { go: { kind: 'endDay' } });
  return { ok: true, mp: leader.mp };
}
// digging: the day's move points are spent, the bed found → { ok, card }
function dig(leader) {
  const r = canDig(leader);
  if (!r.ok) return r;
  leader.mp = 0;
  leader.plan = null;
  G.bed.dug = G.day;
  const obj = bedObject();
  if (obj) obj.dug = true;
  if (G.bed.card && typeof atlasOpen === 'function') atlasOpen(G.bed.card);
  GameEvents.emit('dug', { leader, x: G.bed.x, y: G.bed.y });
  return { ok: true, card: G.bed.card };
}
