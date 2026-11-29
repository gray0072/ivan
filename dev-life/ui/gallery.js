'use strict';

// Dev Life — ui/gallery.js: the Life Gallery screen (spec/saves.md › The Life Gallery), a full screen in #screen over
// the start screen, the pause menu or the 🎯 tab: the finished (and unfinished) lives as cards, the newest first —
// the hero's portrait at 50, the name, the title of the life, the years, the wheel, the Life Balance, the stars and
// the dreams' icons, the tags (*unfinished*, 🧪, the difficulty); **Open** reads the life's Memoir (ui/memoir.js);
// **Compare** two lives side by side (the wheels overlaid, the key numbers with ▲▼, the hours of a life by activity
// in words); **Records** across the lives without cheats; **Save picture** draws the life's card as a PNG (the
// portrait, the wheel, the title, the key numbers, three photos) with canvas.toBlob and shares it through the phone's
// share sheet where it can, else downloads it; **Delete** with a confirmation. A full Gallery (30 lives) asks which
// life makes room for a new one. Everything comes from the entries' facts (sim/gallery.js), drawn again in the
// current language. Owner: session 5 · track C (reports UI). Contract: spec/contracts.md › UI.
//
//   GalleryUI.open({ view, pending, onClose }?)   view: 'list' | 'compare' | 'records'; pending: an entry waiting
//       for room (the Gallery was full)
//   GalleryUI.compare(idA, idB) · GalleryUI.records() · GalleryUI.close() · GalleryUI.isOpen()
//   GalleryUI.picture(entry) → Promise<Blob>      the shareable PNG (1080 × 1350)
//   GalleryUI.savePicture(entry) → Promise<bool>  the PNG shared or downloaded (dev-life-<name>-<year>.png)
//   GalleryUI.portrait(canvas, entry, young)      the hero's portrait at 50 (or 18) into a canvas (the Memoir's cover)
//
// The start screen and the pause menu call GalleryUI.open() (ui/start.js and ui/pause.js do already).

const GalleryUI = (() => {
  const esc = (s) => Glossary.esc(s);
  const K = () => GoalsTab.kit;
  let view = 'list', pending = null, onClose = null, pick = [], confirm = null, msg = null;

  // ---------- small helpers ----------

  const years = (e) => Cal.at(e.from).y + '–' + Cal.at(e.to).y;
  const LEVEL = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };
  function tags(e) {
    const t = [];
    if (!e.finished) t.push('<span class="pill">' + trh('unfinished, age {n}', { n: e.age }) + '</span>');
    if (e.cheated) t.push('<span class="pill">🧪</span>');
    t.push('<span class="pill dim">' + esc(tr(LEVEL[e.difficulty] || 'Medium')) + '</span>');
    return t.join(' ');
  }
  function dreamIcons(e) {
    const d = e.dreams || {};
    return (d.chosen || []).map((id) => {
      const def = K().find(DREAMS, id);
      const done = (d.done || []).indexOf(id) >= 0;
      return '<span class="gDream' + (done ? ' done' : '') + '" title="' + esc(K().dreamName(id) + (done ? ' ★' : '')) + '">' + (def ? def.icon : '') + '</span>';
    }).join('');
  }
  // the hero's portrait (head and shoulders) at 50, or at 18
  function portrait(cv, e, young) {
    const dpr = Math.min(3, window.devicePixelRatio || 1), w = cv.clientWidth || +cv.width, h = cv.clientHeight || +cv.height;
    if (!w || !h) return;
    if (cv.clientWidth) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    const g = cv.getContext('2d');
    if (cv.clientWidth) g.setTransform(dpr, 0, 0, dpr, 0, 0);
    paintPortrait(g, { x: 0, y: 0, w, h }, e, young);
  }
  function paintPortrait(g, r, e, young) {
    const L = young ? e.look18 || e.look50 : e.look50 || e.look18;
    if (!L) return;
    const bg = g.createLinearGradient(0, r.y, 0, r.y + r.h);
    bg.addColorStop(0, '#f3dcb6'); bg.addColorStop(1, '#d9a87a');
    g.fillStyle = bg; g.fillRect(r.x, r.y, r.w, r.h);
    const s = r.h * 1.7;           // px per metre: the head and the shoulders fill the frame
    const age = young ? 18 : L.age || e.age || 50;
    const tall = (L.heightCm || 178) / 100;
    g.save();
    g.beginPath(); g.rect(r.x, r.y, r.w, r.h); g.clip();
    HeroArt.draw(g, r.x + r.w * 0.42, r.y + r.h * 0.42 + (tall - 0.14) * s, s, { pose: 'stand', t: 0, facing: 1, age, heightCm: L.heightCm || 178, weightKg: L.kg || 70,
      look: L.look, glasses: !!L.glasses && !young, clothes: young ? 'hoodie' : 'knit', year: young ? 2010 : Cal.at(e.to).y, mood: 0.9, seed: 5, shadow: false });
    g.restore();
  }

  // ---------- the views ----------

  function card(e) {
    const k = K();
    const conf = confirm === e.id;
    const sel = pick.indexOf(e.id) >= 0;
    let actions;
    if (pending) actions = '<button type="button" class="ghost small danger" data-replace="' + e.id + '">' + trh('Remove to make room') + '</button>';
    else if (conf) actions = '<span class="gAsk">' + trh("Delete {name}'s life?", { name: e.name }) + '</span><button type="button" class="ghost small danger" data-del="' + e.id + '">' + trh('Delete') + '</button>' +
      '<button type="button" class="ghost small" data-go="no-del">' + trh('Cancel') + '</button>';
    else if (view === 'pick') actions = '<button type="button" class="ghost small" data-pick="' + e.id + '" aria-pressed="' + sel + '">' + (sel ? trh('Chosen') : trh('Choose')) + '</button>';
    else actions = '<button type="button" class="primary small" data-open="' + e.id + '">' + trh('Open') + '</button>' +
      '<button type="button" class="ghost small" data-png="' + e.id + '">' + trh('Save picture') + '</button>' +
      '<button type="button" class="ghost small" data-ask="' + e.id + '" aria-label="' + esc(tr('Delete')) + '">' + trh('Delete') + '</button>';
    return '<div class="gCard' + (sel ? ' sel' : '') + '" data-id="' + e.id + '">' +
      '<div class="gTop"><canvas class="gFace" data-face="' + e.id + '"></canvas><div class="gInfo"><b class="gName">' + esc(e.name) + '</b>' +
        '<span class="gTitle">' + esc(tr(e.title.t)) + '</span><span class="hint small">' + esc(years(e)) + '</span><div class="gTags">' + tags(e) + '</div></div>' +
        k.wheel(e.wheel, { cls: 'tiny', values: false }) + '</div>' +
      '<div class="gNums"><span>' + trh('Life Balance') + ' <b>' + fmtNum(Math.round(e.bal || 0)) + '</b></span><span><b>' + fmtNum((e.n && e.n.stars) || 0) + '</b> ★</span><span class="gDreams">' + dreamIcons(e) + '</span></div>' +
      '<div class="btnRow gBtns">' + actions + '</div></div>';
  }

  function listHtml(lives) {
    if (!lives.length) return '<p class="hint">' + trh('No lives here yet. A life comes into the Gallery at the 50th birthday, or by Save to Gallery in the pause menu from the age of 30.') + '</p>';
    let top = '';
    if (pending) top = '<p class="note warm">' + trh('The Gallery is full ({n} lives). Choose a life to remove, to make room for {name}.', { n: GALLERY_MAX_LIVES, name: pending.name }) + '</p>';
    else if (view === 'pick') top = '<p class="note warm">' + trh('Choose two lives to compare.') + ' <button type="button" class="link small" data-go="list">' + trh('Cancel') + '</button></p>';
    if (msg) top += '<p class="note warm">' + msg + '</p>';
    const tools = pending || view === 'pick' ? '' : '<div class="btnRow gTools">' + (lives.length >= 2 ? '<button type="button" class="ghost small" data-go="pick">' + trh('Compare two lives') + '</button>' : '') +
      '<button type="button" class="ghost small" data-go="records">' + trh('🏆 Records') + '</button></div>';
    return top + tools + '<div class="gGrid">' + lives.map(card).join('') + '</div>';
  }

  // Compare: the wheels overlaid, the numbers with ▲▼ (the second against the first), the hours in words
  const NUM = { bal: 'Life Balance', worth10: 'Net worth (in 2010 money)', stars: 'Stars', dreams: 'Dreams come true', pcs: 'PCs built',
    friends: 'Close friends', kids: 'Kids', kg: 'Weight, kg', talks: 'Talks given', achievements: 'Achievements' };
  function compareHtml(a, b) {
    const k = K();
    const c = Gallery.compare(a, b);
    const nums = c.numbers.map((r) => {
      const neutral = r.id === 'kg' || r.id === 'kids';
      const cls = r.d === 0 || neutral ? 'flat' : r.d > 0 ? 'up' : 'down';
      const f = (v) => (r.id === 'worth10' ? fmtMoney(v) : fmtNum(Math.round(v)));
      return '<div class="gCmpRow"><span>' + trh(NUM[r.id] || r.id) + '</span><b>' + f(r.a) + '</b><b>' + f(r.b) + '</b><span class="' + cls + '">' +
        (r.d ? (r.d > 0 ? '▲ ' : '▼ ') + esc(r.id === 'worth10' ? (r.d > 0 ? '+' : '−') + Birthday.short(Math.abs(r.d)) : fmtDelta(Math.round(r.d))) : '–') + '</span></div>';
    }).join('');
    const words = c.hours.filter((h) => h.act !== 'sleep' && Math.abs(h.d) >= 100).slice(0, 4).map((h) => '<li>' +
      (h.d > 0 ? trh('{name}: {n} more hours of {act}', { name: b.name, n: fmtNum(Math.round(h.d)), act: k.actName(h.act).toLowerCase() })
        : trh('{name}: {n} fewer hours of {act}', { name: b.name, n: fmtNum(Math.round(-h.d)), act: k.actName(h.act).toLowerCase() })) + '</li>').join('');
    return '<div class="gCmp">' +
      '<div class="gCmpHead"><div class="gWho a"><canvas class="gFace" data-face="' + a.id + '"></canvas><span><b>' + esc(a.name) + '</b><small>' + esc(tr(a.title.t)) + ' · ' + esc(years(a)) + '</small></span></div>' +
        '<div class="gWho b"><canvas class="gFace" data-face="' + b.id + '"></canvas><span><b>' + esc(b.name) + '</b><small>' + esc(tr(b.title.t)) + ' · ' + esc(years(b)) + '</small></span></div></div>' +
      '<div class="rpBdGrid"><section class="rpBox"><h3>' + trh('The wheels of life') + '</h3>' + k.wheel(a.wheel, { second: b.wheel, cls: 'cmp' }) +
        '<div class="legend gLegend"><span class="lA">' + esc(a.name) + '</span><span class="lB">' + esc(b.name) + '</span></div></section>' +
      '<section class="rpBox"><h3>' + trh('In numbers') + '</h3><div class="gCmpRow head"><span></span><b>' + esc(a.name) + '</b><b>' + esc(b.name) + '</b><span></span></div>' + nums + '</section></div>' +
      (words ? '<section class="rpBox"><h3>' + trh('The hours of a life') + '</h3><ul class="rpHl">' + words + '</ul></section>' : '') +
      '<div class="btnRow center"><button type="button" class="ghost" data-go="list">' + trh('Back to the Gallery') + '</button></div></div>';
  }

  const REC = { balance: ['⚖️', 'The best Life Balance'], dreams: ['🌟', 'The most dreams come true'], friends: ['🤝', 'The most friends at the party'],
    pcs: ['🖥️', 'The most PCs built'], title: ['💼', 'The highest title'], worth: ['💰', 'The biggest net worth (in 2010 money)'] };
  function recordsHtml() {
    const lives = Gallery.list();
    const recs = Gallery.records(lives);
    if (!recs.length) return '<p class="hint">' + trh('Records need a life without cheats in the Gallery.') + '</p>' + back();
    const rows = recs.map((r) => {
      const e = lives.find((x) => x.id === r.life);
      const v = r.id === 'title' ? K().titleName(e && e.n ? e.n.top : null) : r.id === 'worth' ? fmtMoney(r.value) : fmtNum(Math.round(r.value));
      const def = REC[r.id] || ['', r.id];
      return '<div class="gRec"><span class="rpIco">' + def[0] + '</span><span class="gRecName">' + trh(def[1]) + '</span><b>' + esc(v) + '</b><span class="hint">' + esc(r.name) +
        (e ? ' · ' + esc(tr(e.title.t)) : '') + '</span></div>';
    }).join('');
    return '<p class="hint">' + trh('Across the lives in the Gallery; lives with cheats 🧪 do not count.') + '</p><div class="gRecs">' + rows + '</div>' + back();
  }
  const back = () => '<div class="btnRow center"><button type="button" class="ghost" data-go="list">' + trh('Back to the Gallery') + '</button></div>';

  // ---------- the screen ----------

  function render() {
    const lives = Gallery.list();
    let html, title = trh('Life Gallery');
    if (view === 'compare' && pick.length === 2) {
      const a = Gallery.get(pick[0]), b = Gallery.get(pick[1]);
      if (a && b) { html = compareHtml(a, b); title = trh('Compare two lives'); } else { view = 'list'; html = listHtml(lives); }
    } else if (view === 'records') { html = recordsHtml(); title = trh('🏆 Records'); }
    else html = listHtml(lives);
    const el = K().screen('rpGallery', title, html, click);
    requestAnimationFrame(() => {
      el.querySelectorAll('canvas[data-face]').forEach((cv) => { const e = Gallery.get(cv.dataset.face); if (e) portrait(cv, e); });
    });
    return el;
  }

  function click(ev) {
    const b = ev.target.closest('button');
    if (!b) return;
    if (b.hasAttribute('data-close')) { close(); return; }
    const d = b.dataset;
    msg = null;
    if (d.open) { const e = Gallery.get(d.open); if (e) Memoir.open(e, { back: () => open({ view: 'list', keep: true }) }); return; }
    if (d.png) {
      const e = Gallery.get(d.png);
      if (e) savePicture(e).then((ok) => { msg = ok ? trh('The picture is saved.') : trh('The picture could not be saved.'); if (isOpen()) render(); });
      return;
    }
    if (d.ask) confirm = d.ask;
    else if (d.del) { Gallery.remove(d.del); confirm = null; pick = pick.filter((x) => x !== d.del); }
    else if (d.replace) { replace(d.replace); return; }
    else if (d.pick) {
      const i = pick.indexOf(d.pick);
      if (i >= 0) pick.splice(i, 1); else pick.push(d.pick);
      if (pick.length > 2) pick.shift();
      if (pick.length === 2) view = 'compare';
    } else if (d.go === 'no-del') confirm = null;
    else if (d.go === 'pick') { view = 'pick'; pick = []; }
    else if (d.go === 'records') view = 'records';
    else if (d.go === 'list') { view = 'list'; pick = []; }
    else return;
    render();
  }

  function replace(id) {
    const e = pending, fn = onClose;
    const r = Gallery.add(e, { replace: id });
    pending = null; onClose = null;
    K().closeScreen();
    if (r && r.ok && typeof HUD !== 'undefined') HUD.banner("{name}'s life is in the Gallery.", { name: e.name });
    if (fn) fn();
  }

  function open(o) {
    o = o || {};
    if (!o.keep) { pick = []; confirm = null; msg = null; }
    view = o.view || 'list';
    if (o.pending) { pending = o.pending; onClose = o.onClose || null; }
    return render();
  }
  function compare(a, b) { pick = [a, b]; view = 'compare'; return render(); }
  function records() { view = 'records'; return render(); }
  function isOpen() { return K().screenIs('rpGallery'); }
  function close() {
    const fn = onClose;
    // a life waiting for room stays out of the Gallery: the player chose not to remove one
    pending = null; onClose = null;
    K().closeScreen();
    if (fn) fn();
  }

  // ---------- Save picture: the life's card as a PNG ----------

  function wheelOn(g, cx, cy, r, w, ink) {
    const v = Array.isArray(w) ? w : [];
    const at = (i, k) => { const a = -Math.PI / 2 + i * Math.PI / 4; return [cx + Math.cos(a) * r * k, cy + Math.sin(a) * r * k]; };
    g.lineWidth = 1.5; g.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    for (const k of [0.25, 0.5, 0.75, 1]) { g.beginPath(); for (let i = 0; i < 8; i++) g.lineTo(...at(i, k)); g.closePath(); g.stroke(); }
    for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(cx, cy); g.lineTo(...at(i, 1)); g.stroke(); }
    g.beginPath();
    for (let i = 0; i < 8; i++) g.lineTo(...at(i, Math.max(0, Math.min(10, v[i] || 0)) / 10));
    g.closePath();
    g.fillStyle = 'rgba(242, 177, 90, 0.35)'; g.fill();
    g.lineWidth = 4; g.strokeStyle = '#f2b15a'; g.stroke();
    g.fillStyle = ink; g.font = '600 24px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle';
    WHEEL.forEach((s, i) => { const [x, y] = at(i, 1.24); g.fillText(tr(s.name), x, y); });
  }
  const FONT = '"Segoe UI", system-ui, -apple-system, Roboto, Arial, sans-serif';
  function star(g, x, y, r, col) {
    g.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    g.closePath(); g.fillStyle = col; g.fill();
  }
  function fit(g, text, max) {
    let t = String(text);
    while (t.length > 3 && g.measureText(t).width > max) t = t.slice(0, -2) + '…';
    return t;
  }

  function paintPicture(cv, e) {
    const W = 1080, H = 1350;
    cv.width = W; cv.height = H;
    const g = cv.getContext('2d');
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#1d2233'); bg.addColorStop(1, '#2f2a3c');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    const glow = g.createRadialGradient(W * 0.75, 360, 20, W * 0.75, 360, 520);
    glow.addColorStop(0, 'rgba(242, 177, 90, 0.18)'); glow.addColorStop(1, 'rgba(242, 177, 90, 0)');
    g.fillStyle = glow; g.fillRect(0, 0, W, H);
    const ink = '#eef1f7', dim = '#a7b0c4', accent = '#f2b15a';
    // the head: the game, the name, the title, the years
    g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    g.fillStyle = dim; g.font = '700 28px ' + FONT; g.fillText('DEV LIFE', 72, 96);
    g.fillStyle = ink; g.font = '800 76px ' + FONT; g.fillText(fit(g, e.name, W - 144), 72, 180);
    g.fillStyle = accent; g.font = '700 46px ' + FONT; g.fillText(fit(g, tr(e.title.t), W - 144), 72, 244);
    g.fillStyle = dim; g.font = '500 30px ' + FONT;
    g.fillText(years(e) + (e.finished ? '' : ' · ' + tr('unfinished, age {n}', { n: e.age })) + ' · ' + tr(LEVEL[e.difficulty] || 'Medium'), 72, 292);
    // the portrait and the wheel
    g.save();
    g.beginPath(); g.arc(250, 500, 160, 0, Math.PI * 2); g.clip();
    paintPortrait(g, { x: 90, y: 340, w: 320, h: 320 }, e);
    g.restore();
    g.lineWidth = 6; g.strokeStyle = '#f6f1e6'; g.beginPath(); g.arc(250, 500, 160, 0, Math.PI * 2); g.stroke();
    wheelOn(g, 760, 500, 150, e.wheel, dim);
    // the numbers
    const n = e.n || {}, d = e.dreams || {};
    const nums = [[tr('Life Balance'), fmtNum(Math.round(e.bal || 0))], [tr('Dreams come true'), (d.done || []).length + ' / ' + (d.chosen || []).length],
      [tr('Stars'), fmtNum(n.stars || 0)], [tr('The highest title'), K().titleName(n.top)], [tr('PCs built'), fmtNum(n.pcs || 0)],
      [tr('Net worth (in 2010 money)'), fmtMoney(n.worth10 || 0)]];
    g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    nums.forEach((r, i) => {
      const x = 72 + (i % 3) * 320, y = 724 + Math.floor(i / 3) * 112;
      g.fillStyle = 'rgba(255, 255, 255, 0.06)';
      g.beginPath(); if (g.roundRect) g.roundRect(x, y, 296, 96, 18); else g.rect(x, y, 296, 96); g.fill();
      g.fillStyle = dim; g.font = '500 22px ' + FONT; g.fillText(fit(g, r[0], 264), x + 18, y + 34);
      g.fillStyle = ink; g.font = '700 36px ' + FONT; g.fillText(fit(g, r[1], 220), x + 18, y + 76);
      if (i === 2) { g.font = '700 36px ' + FONT; star(g, x + 18 + g.measureText(r[1]).width + 24, y + 64, 15, accent); }
    });
    // three photos: the first year, one from the middle of the life (a dream's if there is one), the fiftieth
    const album = (e.album || []).map((a, i) => Gallery.photo(e, i)).filter(Boolean);
    const last = album.slice().reverse().find((p) => p.event === 'fifty') || album[album.length - 1];
    const mid = album.filter((p) => p !== last && p !== album[0]);
    const middle = mid.find((p) => p.kind === 'dream' && Math.abs(p.year - (album[0].year + last.year) / 2) < 10) || mid[Math.floor(mid.length / 2)];
    const pics = album.length <= 3 ? album : [album[0], middle, last];
    const cast = Photo.castOf(album);
    pics.forEach((p, i) => {
      const pw = 280, ph = 310, x = 100 + i * 310, y = 976 - (i === 1 ? 12 : 0);
      g.save();
      g.translate(x + pw / 2, y + ph / 2); g.rotate((i - 1) * 0.045); g.translate(-pw / 2, -ph / 2);
      g.shadowColor = 'rgba(0, 0, 0, 0.45)'; g.shadowBlur = 18; g.shadowOffsetY = 6;
      g.fillStyle = '#f6f1e6'; g.fillRect(0, 0, pw, ph);
      g.shadowColor = 'transparent';
      Photo.draw(g, { x: 0, y: 0, w: pw, h: ph }, p, Object.assign({ look: e.look50 && e.look50.look, heightCm: e.look50 && e.look50.heightCm, people: {},
        caption: String(p.year), scale: 1 }, cast));
      g.restore();
    });
    return cv;
  }

  function picture(e) {
    return new Promise((resolve, reject) => {
      try {
        const cv = paintPicture(document.createElement('canvas'), e);
        cv.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob gave nothing'))), 'image/png');
      } catch (err) { reject(err); }
    });
  }
  function fileName(e) {
    const slug = String(e.name || 'life').toLowerCase().replace(/[^a-z0-9Ѐ-ӿ]+/g, '-').replace(/^-|-$/g, '') || 'life';
    return 'dev-life-' + slug + '-' + Cal.at(e.to).y + '.png';
  }
  async function savePicture(e) {
    let blob;
    try { blob = await picture(e); } catch (err) { console.error('GalleryUI: the picture failed', err); return false; }
    const name = fileName(e);
    const touch = window.matchMedia && matchMedia('(pointer: coarse)').matches;
    try {
      const file = typeof File === 'function' ? new File([blob], name, { type: 'image/png' }) : null;
      if (touch && file && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: 'Dev Life', text: e.name + ' · ' + tr(e.title.t) });
        return true;
      }
    } catch (err) { if (err && err.name === 'AbortError') return false; }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    return true;
  }

  I18N.onChange(() => { if (isOpen()) render(); });

  return { open, compare, records, close, isOpen, picture, savePicture, paintPicture, portrait };
})();
