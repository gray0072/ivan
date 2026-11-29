'use strict';

// Dev Life — ui/memoir.js: the Memoir book of a life (spec/screens.md › The Memoir), a full screen in #screen made
// from a Life Gallery entry (Gallery.memoir(entry): facts and ids, so it reads in any language). The pages: the cover
// (the name, the title of the life, the years, the final wheel of life and the Life Balance, the stars, the levels
// played, 🧪 or *unfinished*), a page per chapter (its photos as polaroids, its three goals with ★ or "not this time",
// the years' highlights in short sentences), the people and the work (the partner, the kids, the friends at the
// party, the jobs, the PCs built drawn in a row from the old laptop to the last build), and the last page (the
// dreams, the achievements, the life's numbers and its hours). Page turns by the arrows, the dots, ← / → and a
// sideways swipe. Opened at the 50th birthday (after the report; closing it puts the life into the Gallery), from
// 🎯 after it, and from the Life Gallery (Open). Owner: session 5 · track C (reports UI). Contract: spec/contracts.md
// › UI.
//
//   Memoir.open(entry?, { end, back, onClose })   entry = a Gallery entry (default: Gallery.entry(S)); end: the
//       story's end — closing adds the entry to the Gallery (a full Gallery opens the Gallery to choose a life to
//       remove); back: what the close button returns to (the Gallery); onClose: called after
//   Memoir.page(n) · Memoir.close() · Memoir.isOpen() · Memoir.pages → the page count

const Memoir = (() => {
  const esc = (s) => Glossary.esc(s);
  const K = () => GoalsTab.kit;
  let entry = null, book = null, opts = {}, at = 0, pages = [], photos = [], cast = {};

  // ---------- the pages ----------

  const years = (e) => Cal.at(e.from).y + '–' + Cal.at(e.to).y;
  function tags(e) {
    const t = [];
    if (!e.finished) t.push('<span class="pill">' + trh('unfinished, age {n}', { n: e.age }) + '</span>');
    if (e.cheated) t.push('<span class="pill">🧪 ' + trh('with cheats') + '</span>');
    return t.join(' ');
  }
  function levelsText(e) {
    const names = { easy: tr('Easy'), medium: tr('Medium'), hard: tr('Hard') };
    return (e.levels || [e.difficulty]).map((l) => names[l] || l).join(' · ');
  }

  function cover(e, b) {
    const k = K();
    return '<div class="mPage mCover">' +
      '<p class="mKicker">' + trh('The Memoir of') + '</p><h3 class="memName">' + esc(b.name) + '</h3>' +
      '<p class="mTitle">' + esc(tr(b.title.t)) + '</p><p class="mYears">' + esc(years(e)) + ' · ' + esc(levelsText(e)) + '</p>' + tags(e) +
      '<div class="mFaces"><figure><canvas data-face="18"></canvas><figcaption>' + trh('age {n}', { n: 18 }) + '</figcaption></figure>' +
        '<figure class="now"><canvas data-face="50"></canvas><figcaption>' + trh('age {n}', { n: e.age }) + '</figcaption></figure></div>' +
      '<div class="rpWheelBox">' + k.wheel(b.wheel) + '<div class="rpBal"><span>' + trh('Life Balance') + '</span><b>' + fmtNum(Math.round(b.bal || 0)) + '</b>' +
        '<small class="hint">' + trh('{n} ★ from the chapters', { n: (b.numbers && b.numbers.stars) || 0 }) + '</small></div></div>' +
      '<p class="hint center">' + trh('Turn the pages with the arrows or a swipe.') + '</p></div>';
  }

  function chapterPage(c) {
    const k = K();
    // the chapter's photos: the dreams' first, then the years', at most three
    const list = c.photos.slice().sort((a, b) => (b.kind === 'dream') - (a.kind === 'dream') || a.year - b.year).slice(0, 3);
    const shown = list.map((p) => { photos.push(p); return k.photo(photos.length - 1, 'mPhoto'); }).join('');
    const kinds = { career: '💼', health: '❤️', life: '🏠' };
    const goals = c.goals ? ['career', 'health', 'life'].map((kd) => {
      const id = c.goals.ids && c.goals.ids[kd];
      if (!id) return '';
      const r = c.goals.res && c.goals.res[kd];
      return '<li>' + kinds[kd] + ' ' + esc(k.goalName(id)) + ' <b class="' + (r === 'done' ? 'rpDone' : 'rpMiss') + '">' + (r === 'done' ? '★' : trh('not this time')) + '</b></li>';
    }).join('') : '';
    let lastY = null;
    const lines = c.lines.map((l) => {
      const head = l.y !== lastY ? '<span class="mYear">' + l.y + ' · ' + trh('age {n}', { n: l.age }) + '</span>' : '';
      lastY = l.y;
      return '<li>' + head + k.fact(l) + '</li>';
    }).join('');
    return '<div class="mPage mChapter"><p class="mKicker">' + trh('Chapter {n}', { n: c.n }) + ' · ' + c.from + (c.to ? '–' + c.to : '') + '</p>' +
      '<h3>' + esc(k.chapterName(c.n)) + '</h3>' +
      (shown ? '<div class="mPhotos">' + shown + '</div>' : '') +
      (goals ? '<ul class="mGoals">' + goals + '</ul>' : '') +
      (lines ? '<ul class="mLines">' + lines + '</ul>' : '<p class="hint">' + trh('Quiet years.') + '</p>') + '</div>';
  }

  function peoplePage(e, b) {
    const k = K(), P = b.people || {};
    const rows = [];
    if (P.partnerName) rows.push('<li>💞 ' + trh(P.partner === 'married' ? 'Married to {name}' : 'Together with {name}', { name: P.partnerName }) + '</li>');
    if (P.kids && P.kids.length) rows.push('<li>🧸 ' + trh('Kids: {names}', { names: P.kids.join(', ') }) + '</li>');
    rows.push('<li>🤝 ' + trh('Close friends at the party: {n}', { n: P.friends || 0 }) + '</li>');
    const jobs = (b.jobs || []).map((j) => '<li><b>' + esc(k.titleName(j.title)) + '</b>' + (j.company ? ' · ' + esc(j.company) : '') + ' <span class="hint">' + j.from + (j.to && j.to !== j.from ? '–' + j.to : j.to ? '' : '–') + '</span></li>').join('');
    const pcs = (b.pcs || []).map((p, i) => '<div class="mPc"><canvas class="mPcArt" data-pc="' + i + '"></canvas><small>' + p.year + (p.built ? ' · ' + esc(tr('built')) : '') + '</small></div>').join('');
    return '<div class="mPage"><p class="mKicker">' + trh('The people and the work') + '</p>' +
      '<ul class="mList">' + rows.join('') + '</ul>' +
      (jobs ? '<h4>' + trh('Jobs') + '</h4><ul class="mList">' + jobs + '</ul>' : '') +
      (pcs ? '<h4>' + trh('The computers, from the first to the last') + '</h4><div class="mPcs">' + pcs + '</div>' : '') + '</div>';
  }

  function lastPage(e, b) {
    const k = K(), n = b.numbers || {}, d = b.dreams || { chosen: [], done: [], missed: [] };
    const dreams = (d.chosen || []).map((id) => {
      const def = k.find(DREAMS, id) || { icon: '', name: id };
      const done = (d.done || []).indexOf(id) >= 0;
      return '<li>' + def.icon + ' ' + esc(tr(def.name)) + ' <b class="' + (done ? 'rpDone' : 'rpMiss') + '">' + (done ? trh('came true') + ' ★' : trh('not this time')) + '</b></li>';
    }).join('');
    const ach = (b.achievements || []).map((id) => { const a = k.find(ACHIEVEMENTS, id); return '<span class="mAch" title="' + esc(a ? Glossary.plain(tr(a.text)) : '') + '">' + (a ? a.icon : '') + ' ' + esc(k.achName(id)) + '</span>'; }).join('');
    const nums = [
      [trh('Net worth (in 2010 money)'), fmtMoney(n.worth10 || 0)],
      [trh('The highest title'), esc(k.titleName(n.top))],
      [trh('Best skills'), esc((n.skills || []).map((s) => k.skillName(s[0]) + ' ' + s[1]).join(', '))],
      [trh('PCs built'), fmtNum(n.pcs || 0)],
      [trh('Talks given'), fmtNum(n.talks || 0)],
      [trh('Weight at 18 and now'), fmtNum(n.kg18 || 0) + ' → ' + fmtNum(n.kg || 0) + ' ' + esc(tr('kg'))],
      [trh('Words learned · Codex cards'), fmtNum(n.words || 0) + ' · ' + fmtNum(n.codex || 0)]
    ].map((r) => '<div class="tRow"><span>' + r[0] + '</span><b>' + r[1] + '</b></div>').join('');
    const hrs = n.hours || {};
    const top = Object.keys(hrs).filter((a) => a !== 'sleep').sort((a, c) => hrs[c] - hrs[a]).slice(0, 6)
      .map((a) => '<div class="tRow"><span>' + k.actIcon(a) + ' ' + esc(k.actName(a)) + '</span><b>' + trh('{n} h', { n: k.fmtH(hrs[a]) }) + '</b></div>').join('');
    return '<div class="mPage"><p class="mKicker">' + trh('The whole life') + '</p>' +
      (dreams ? '<h4>' + trh('Life Dreams') + '</h4><ul class="mList">' + dreams + '</ul>' : '') +
      '<h4>' + trh('Achievements') + '</h4>' + (ach ? '<div class="mAchs">' + ach + '</div>' : '<p class="hint">' + (e.cheated ? trh('a life with cheats earns none') : trh('None this time.')) + '</p>') +
      '<h4>' + trh('In numbers') + '</h4>' + nums +
      (top ? '<h4>' + trh('The hours of a life') + '</h4>' + top : '') +
      '<p class="mEnd">' + trh('The end of the story, and a good one.') + '</p></div>';
  }

  // ---------- the book ----------

  function build() {
    photos = [];
    const b = book;
    pages = [cover(entry, b)].concat(b.chapters.map(chapterPage), [peoplePage(entry, b), lastPage(entry, b)]);
  }

  function render() {
    const title = trh('📖 The Memoir of {name}', { name: book.name });
    const dots = pages.map((p, i) => '<button type="button" class="mDot" data-page="' + i + '" aria-pressed="' + (i === at) + '" aria-label="' + (i + 1) + '"></button>').join('');
    const html = '<div class="mBook"><button type="button" class="mTurn prev" data-go="prev"' + (at ? '' : ' disabled') + ' aria-label="' + esc(tr('Back')) + '">‹</button>' +
      '<div class="mLeaf">' + pages[at] + '</div>' +
      '<button type="button" class="mTurn next" data-go="next"' + (at < pages.length - 1 ? '' : ' disabled') + ' aria-label="' + esc(tr('Next')) + '">›</button></div>' +
      '<div class="mFoot"><div class="mDots">' + dots + '</div>' +
      (at === pages.length - 1 ? '<button type="button" class="primary" data-go="done">' + (opts.end ? trh('Close the book') : trh('Close')) + '</button>' :
        '<button type="button" class="primary" data-go="next">' + trh('Next page') + '</button>') + '</div>';
    const el = K().screen('rpMemoir', title, html, click, keys);
    const leaf = el.querySelector('.mLeaf');
    leaf.classList.add(turnDir > 0 ? 'inR' : turnDir < 0 ? 'inL' : 'in');
    swipe(el.querySelector('.mBook'));
    requestAnimationFrame(() => { paint(el); });
    return el;
  }
  let turnDir = 0;
  function paint(el) {
    const look = entry.look50 ? entry.look50.look : null;
    K().paintPhotos(el, photos, Object.assign({ look, heightCm: entry.look50 ? entry.look50.heightCm : 178, people: {}, captions: (p) => K().caption(p) }, cast));
    el.querySelectorAll('canvas[data-face]').forEach((cv) => GalleryUI.portrait(cv, entry, cv.dataset.face === '18'));
    el.querySelectorAll('canvas[data-pc]').forEach((cv) => {
      const p = book.pcs[+cv.dataset.pc];
      if (!p || typeof PartsArt === 'undefined') return;
      const caseId = (p.parts || []).find((id) => { const x = typeof PARTS !== 'undefined' && PARTS.find((q) => q.id === id); return x && x.kind === 'case'; });
      const dpr = Math.min(3, window.devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight;
      if (!w || !h) return;
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      const g = cv.getContext('2d');
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      try { PartsArt.draw(g, caseId || p.model || (p.kind === 'laptop' ? 'laptop' : 'case'), 0, 0, w, h, { view: 'codex' }); } catch (err) { console.warn('Memoir: no drawing for a PC', p, err); }
    });
  }
  function page(n) {
    const to = Math.max(0, Math.min(pages.length - 1, n));
    turnDir = to > at ? 1 : to < at ? -1 : 0;
    at = to;
    if (typeof Sounds !== 'undefined' && Sounds.play && turnDir) Sounds.play('tick');
    render();
  }
  // a sideways swipe turns the page (a tap stays a tap)
  function swipe(box) {
    let x0 = null, y0 = 0;
    box.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') { x0 = e.clientX; y0 = e.clientY; } });
    box.addEventListener('pointerup', (e) => {
      if (x0 === null) return;
      const dx = e.clientX - x0, dy = e.clientY - y0;
      x0 = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) page(at + (dx < 0 ? 1 : -1));
    });
    box.addEventListener('pointercancel', () => { x0 = null; });
  }
  function keys(e) {
    if (e.key === 'ArrowRight' || e.key === 'PageDown') { page(at + 1); return true; }
    if (e.key === 'ArrowLeft' || e.key === 'PageUp') { page(at - 1); return true; }
    return false;
  }
  function click(e) {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.hasAttribute('data-close') || b.dataset.go === 'done') { close(); return; }
    if (b.dataset.go === 'next') page(at + 1);
    else if (b.dataset.go === 'prev') page(at - 1);
    else if (b.dataset.page !== undefined) page(+b.dataset.page);
  }

  function open(e, o) {
    entry = e || (S ? Gallery.entry(S) : null);
    if (!entry) return null;
    opts = o || {};
    book = Gallery.memoir(entry);
    const album = (entry.album || []).map((a, i) => Gallery.photo(entry, i));
    cast = Photo.castOf(album);
    at = 0; turnDir = 0;
    build();
    return render();
  }
  function isOpen() { return K().screenIs('rpMemoir'); }

  // closing: the story's end puts the life into the Gallery; from the Gallery the close goes back to it
  function close() {
    const o = opts, e = entry;
    opts = {};
    K().closeScreen();
    if (o.end && e) {
      let r = null;
      try { r = Gallery.add(e); } catch (err) { console.error('Memoir: Gallery.add failed', err); }
      if (r && r.full) { GalleryUI.open({ pending: e, onClose: o.onClose }); return; }
      if (r && r.ok && typeof HUD !== 'undefined') HUD.banner("{name}'s life is in the Gallery.", { name: e.name });
    }
    if (o.back) o.back();
    if (o.onClose) o.onClose();
  }

  I18N.onChange(() => { if (isOpen()) { build(); render(); } });

  return { open, page, close, isOpen, get pages() { return pages.length; }, get at() { return at; } };
})();
