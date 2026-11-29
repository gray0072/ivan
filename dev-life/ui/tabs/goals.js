'use strict';

// Dev Life — ui/tabs/goals.js: the 🎯 Goals tab (spec/screens.md › The tabs, SPEC.md › Goals): the three Life Dreams
// with their progress and the change once per chapter, the chapter's three goals (★ or "not this time"), the wheel
// of life now with last year's shape as a ghost and the Life Balance, the achievements earned and locked, the 📷
// Photo Album (a polaroid a year, render/photo.js; a tap shows one large), and the ways to the last birthday report,
// the Memoir (from the 50th birthday) and the Life Gallery. It also holds the reports' shared kit (`GoalsTab.kit`),
// used by ui/birthday.js, ui/memoir.js and ui/gallery.js: the wheel (an SVG with the sectors' icons around it), the
// names of dreams, goals and achievements, a fact as a sentence, the photos painted into canvases, the full screen
// in #screen and its keys. Owner: session 5 · track C (reports UI). Contract: spec/contracts.md › UI › Tabs.
//
//   registers the tab 'goals' (🎯, order 70)
//   GoalsTab.kit.wheel(w, { ghost, second, cls, values }) → html     w: [8] in WHEEL order or { id: 0..10 }
//   GoalsTab.kit.fact({ t, p }) → html · dreamName(id) · goalName(id) · achName(id) · chapterName(n) · titleName(id)
//   GoalsTab.kit.photo(i, cls) → '<canvas data-ph>' · paintPhotos(root, photos, opts)   (opts as Photo.draw's)
//   GoalsTab.kit.screen(cls, title, html, onClick) → el · closeScreen() · screenIs(cls) · bar(p) · people(v) · fmtH(h)

const GoalsTab = (() => {
  const esc = (s) => Glossary.esc(s);
  const find = (list, id) => (typeof list !== 'undefined' && Array.isArray(list) ? list.find((x) => x.id === id) || null : null);

  // ---------- the kit ----------

  const dreamName = (id) => { const d = find(DREAMS, id); return d ? tr(d.name) : id; };
  const goalName = (id) => { const g = find(CHAPTER_GOALS, id); return g ? tr(g.name) : id; };
  const achName = (id) => { const a = find(ACHIEVEMENTS, id); return a ? tr(a.name) : id; };
  const chapterName = (n) => { const c = CHAPTERS.find((x) => x.n === n); return c ? tr(c.name) : String(n); };
  const titleName = (id) => { const t = find(TITLES, id); return t ? tr(t.name) : id || ''; };
  const skillName = (id) => { const s = find(SKILLS, id); return s ? tr(s.name) : id; };
  const actName = (id) => { const a = find(ACTIVITIES, id); return a ? tr(a.name) : id; };
  const actIcon = (id) => { const a = find(ACTIVITIES, id); return a ? a.icon : ''; };

  // a fact's params as words: Why.params names titles, homes, skills and activities; the goals' ids are named here
  function names(p) {
    const q = Why.params(p || {}) || {};
    if (p && p.dream) q.dream = dreamName(p.dream);
    if (p && p.goal) q.goal = goalName(p.goal);
    if (p && p.achieve) q.achieve = achName(p.achieve);
    if (p && typeof p.n === 'number' && p.n >= 1000) q.n = fmtMoney(p.n);
    return q;
  }
  const fact = (f) => trh(f.t, names(f.p));

  const arr = (w) => (Array.isArray(w) ? w : WHEEL_IDS.map((id) => (w && typeof w[id] === 'number' ? w[id] : 0)));
  const R = 88, LABEL = 46;     // the wheel's radius in its viewBox (−100..100), the labels' distance in % of the box
  function pts(w) {
    return arr(w).map((v, i) => {
      const a = -Math.PI / 2 + i * Math.PI / 4, r = R * Math.max(0, Math.min(10, v || 0)) / 10;
      return (Math.cos(a) * r).toFixed(1) + ',' + (Math.sin(a) * r).toFixed(1);
    }).join(' ');
  }
  function wheel(w, o) {
    o = o || {};
    const rings = [2.5, 5, 7.5, 10].map((v) => '<polygon class="wRing" points="' + pts(WHEEL_IDS.map(() => v)) + '"/>').join('');
    const spokes = WHEEL_IDS.map((id, i) => { const a = -Math.PI / 2 + i * Math.PI / 4; return '<line class="wSpoke" x1="0" y1="0" x2="' + (Math.cos(a) * R).toFixed(1) + '" y2="' + (Math.sin(a) * R).toFixed(1) + '"/>'; }).join('');
    const tip = (x) => '<title>' + esc(WHEEL.map((s, i) => tr(s.name) + ' ' + fmtNum(arr(x)[i] || 0, 1)).join(' · ')) + '</title>';
    const ghost = o.ghost ? '<polygon class="wGhost" points="' + pts(o.ghost) + '">' + tip(o.ghost) + '</polygon>' : '';
    const second = o.second ? '<polygon class="wB" points="' + pts(o.second) + '">' + tip(o.second) + '</polygon>' : '';
    const main = '<polygon class="wA" points="' + pts(w) + '">' + tip(w) + '</polygon>';
    const labels = WHEEL.map((s, i) => {
      const a = -Math.PI / 2 + i * Math.PI / 4;
      const v = arr(w)[i];
      return '<span class="wLab" style="left:' + (50 + LABEL * Math.cos(a)).toFixed(1) + '%;top:' + (50 + LABEL * Math.sin(a)).toFixed(1) + '%" title="' + esc(tr(s.name)) + '">' +
        '<i>' + s.icon + '</i>' + (o.values === false || o.second ? '' : '<b>' + fmtNum(Math.round(v || 0)) + '</b>') + '</span>';
    }).join('');
    return '<div class="rpWheel ' + (o.cls || '') + '"><svg viewBox="-100 -100 200 200" aria-hidden="true">' + rings + spokes + ghost + second + main + '</svg>' + labels + '</div>';
  }
  const bar = (p, cls) => '<div class="bar rpBar ' + (cls || '') + '"><i style="width:' + Math.round(Math.max(0, Math.min(1, p)) * 100) + '%"></i></div>';
  // a bond in words (kind, never alarming)
  function people(v) {
    if (v === null || v === undefined) return null;
    return v >= 75 ? tr('very close') : v >= 50 ? tr('close') : v >= 30 ? tr('a little far') : tr('far apart');
  }
  const fmtH = (h) => fmtNum(Math.round(h || 0));

  // the photos: a canvas per photo, painted once it has its size
  const photo = (i, cls) => '<canvas class="rpPhoto ' + (cls || '') + '" data-ph="' + i + '"></canvas>';
  function paintPhotos(root, list, opts) {
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    root.querySelectorAll('canvas[data-ph]').forEach((cv) => {
      const ph = list[+cv.dataset.ph];
      if (!ph) return;
      const w = cv.clientWidth, h = cv.clientHeight;
      if (!w || !h) return;
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      const g = cv.getContext('2d');
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, w, h);
      const o = Object.assign({}, opts || {});
      if (o.captions) o.caption = o.captions(ph);
      delete o.captions;
      try { Photo.draw(g, { x: 0, y: 0, w, h }, ph, o); } catch (e) { console.warn('GoalsTab: a photo failed', e); }
    });
  }
  // the caption of a photo: the year, and the dream or the age
  function caption(ph) {
    if (ph.kind === 'dream' && ph.id) return dreamName(ph.id);
    if (ph.kind === 'chapter') return chapterName(ph.id);
    return ph.year + ' · ' + tr('age {n}', { n: ph.age });
  }

  // ---------- the full screen (#screen) the reports share; one at a time with the shop, the assembly, the Codex ----------

  let onKey = null, overlayWas = null;
  function screenEl() { return document.getElementById('screen'); }
  function screen(cls, title, html, onClick, keys) {
    const el = screenEl();
    if (typeof Glossary !== 'undefined') Glossary.closeBubble();
    if (Why.isOpen()) Why.close();
    if (Tabs.current) Tabs.close();
    // over the start screen or the pause menu: they step aside and come back when the report closes
    const start = document.getElementById('start'), pause = document.getElementById('pause');
    if (overlayWas === null && ((start && !start.hidden) || (pause && !pause.hidden))) {
      overlayWas = start && !start.hidden ? 'start' : 'pause';
      (overlayWas === 'start' ? start : pause).hidden = true;
    }
    el.className = 'rpScreen ' + cls;
    el.innerHTML = '<div class="rpRoot"><div class="scrHead"><h2>' + title + '</h2><button type="button" class="x" data-close aria-label="' + esc(tr('Close')) + '">×</button></div>' +
      '<div class="scrBody">' + html + '</div></div>';
    el.hidden = false;
    document.body.classList.add('screenOpen');
    el.querySelector('.rpRoot').addEventListener('click', onClick);
    onKey = keys || null;
    return el;
  }
  function closeScreen() {
    const el = screenEl();
    el.hidden = true;
    el.innerHTML = '';
    el.className = '';
    document.body.classList.remove('screenOpen');
    onKey = null;
    if (S && S.ui && S.ui.screen) S.ui.screen = null;
    const was = overlayWas;
    overlayWas = null;
    if (was === 'start') StartScreen.show(StartScreen.view || null);
    else if (was === 'pause') document.getElementById('pause').hidden = false;
  }
  function screenIs(cls) { const el = screenEl(); return !!el && !el.hidden && el.classList.contains('rpScreen') && (!cls || el.classList.contains(cls)); }
  // the keys while a report is open: Esc closes (ui/tabs/pc.js presses [data-close] first), Enter / Space press the
  // screen's primary button and never reach the HUD (Space would start the time behind the report)
  window.addEventListener('keydown', (e) => {
    if (!screenIs() || e.ctrlKey || e.altKey || e.metaKey) return;
    if ((typeof Cards !== 'undefined' && Cards.isOpen()) || Why.isOpen() || Glossary.isOpen()) return;
    if (onKey && onKey(e)) { e.preventDefault(); e.stopImmediatePropagation(); return; }
    if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); const b = screenEl().querySelector('[data-close]'); if (b) b.click(); return; }
    if (e.code === 'Space' || e.code === 'Enter' || e.code === 'NumpadEnter') {
      const t = e.target;
      e.stopImmediatePropagation();
      if (t && (t.tagName === 'BUTTON' || t.tagName === 'INPUT')) return;
      e.preventDefault();
      const p = screenEl().querySelector('.scrBody button.primary');
      if (p) p.click();
    }
  }, true);

  const kit = { wheel, fact, names, dreamName, goalName, achName, chapterName, titleName, skillName, actName, actIcon, bar, people, fmtH,
    photo, paintPhotos, caption, screen, closeScreen, screenIs, find };

  // ---------- the tab ----------

  let picking = null;        // the dreams being chosen: [ids] | null
  let albumAll = false, big = -1, lastKey = '';

  function key() {
    const G = S.goals;
    return JSON.stringify([G.wheel, G.dreams, G.dreamsDone, G.dreamsMissed, G.achievements.length, G.album.length, G.chapter, picking, albumAll, big,
      Math.floor(S.hour / (24 * 30))]);
  }

  function dreamsHtml() {
    if (picking) {
      return '<p class="hint">' + trh('Pick three Life Dreams. You can change them once in each chapter.') + '</p>' +
        '<div class="rpPick">' + DREAMS.map((d) => '<button type="button" class="chip rpPickBtn" data-pick="' + d.id + '" aria-pressed="' + (picking.indexOf(d.id) >= 0) + '">' +
          d.icon + ' ' + esc(tr(d.name)) + '</button>').join('') + '</div>' +
        '<div class="btnRow"><button type="button" class="primary small" data-go="save-dreams"' + (picking.length === 3 ? '' : ' disabled') + '>' + trh('Keep these three') + '</button>' +
        '<button type="button" class="ghost small" data-go="cancel-dreams">' + trh('Cancel') + '</button></div>';
    }
    const list = Goals.dreams();
    let html = list.map((d) => {
      const def = find(DREAMS, d.id) || { icon: '', name: d.id, text: '' };
      const state = d.done ? '<span class="rpDone">' + trh('Came true') + ' ★</span>' : d.missed ? '<span class="rpMiss">' + trh('Not this time') + '</span>' :
        '<span class="rpPct">' + fmtNum(Math.round(d.p * 100)) + '%</span>';
      return '<div class="tCard rpDream' + (d.done ? ' done' : d.missed ? ' missed' : '') + '"><div class="tRow"><span><span class="rpIco">' + def.icon + '</span> <b>' + esc(tr(def.name)) + '</b></span>' + state + '</div>' +
        bar(d.p, d.done ? 'ok' : '') + '<p class="hint small">' + trh(def.text) + '</p></div>';
    }).join('');
    if (!list.length) html = '<p class="hint">' + trh('No Life Dreams chosen yet.') + '</p>';
    if (Goals.canChangeDreams()) html += '<div class="btnRow"><button type="button" class="ghost small" data-go="pick-dreams">' + (list.length ? trh('Change the dreams') : trh('Choose three dreams')) + '</button></div>';
    else html += '<p class="hint small">' + trh('The dreams can be changed again in the next chapter.') + '</p>';
    return html;
  }

  function goalsHtml() {
    const C = S.goals.chapter;
    const kinds = { career: '💼', health: '❤️', life: '🏠' };
    return '<p class="rpChapter">' + trh('Chapter {n}: {name}', { n: C.n, name: chapterName(C.n) }) + '</p>' + Goals.chapterGoals().map((g) => {
      const def = find(CHAPTER_GOALS, g.id);
      const state = g.state === 'done' ? '<span class="rpDone">★</span>' : g.state === 'missed' ? '<span class="rpMiss">' + trh('Not this time') + '</span>' :
        '<span class="rpPct">' + fmtNum(Math.round(g.p * 100)) + '%</span>';
      return '<div class="tCard rpGoal"><div class="tRow"><span><span class="rpIco">' + kinds[g.kind] + '</span> ' + esc(goalName(g.id)) + '</span>' + state + '</div>' +
        (g.state ? '' : bar(g.p)) + (g.state === 'missed' && def && def.helps ? '<p class="hint small">' + trh(def.helps) + '</p>' : '') + '</div>';
    }).join('') + '<p class="hint small">' + trh('Stars so far: {n} ★', { n: S.goals.stars || 0 }) + '</p>';
  }

  function achievementsHtml() {
    const had = S.goals.achievements;
    const earned = ACHIEVEMENTS.filter((a) => had.indexOf(a.id) >= 0), locked = ACHIEVEMENTS.filter((a) => had.indexOf(a.id) < 0);
    // the earned ones with their story; the locked ones small, the story in the tooltip
    const item = (a) => '<div class="rpAch" title="' + esc(Glossary.plain(tr(a.text))) + '"><span class="rpIco">' + a.icon + '</span><span><b>' + esc(tr(a.name)) + '</b>' +
      '<small>' + trh(a.text) + '</small></span></div>';
    const lock = (a) => '<span class="rpLock" title="' + esc(Glossary.plain(tr(a.text))) + '">' + a.icon + ' ' + esc(tr(a.name)) + '</span>';
    return '<p class="hint">' + trh('Earned: {n} of {m}', { n: earned.length, m: ACHIEVEMENTS.length }) + (S.cheated ? ' · ' + trh('a life with cheats earns none') : '') + '</p>' +
      (earned.length ? '<div class="rpAchs">' + earned.map(item).join('') + '</div>' : '') +
      (locked.length ? '<p class="hint small">' + trh('Still to find:') + '</p><div class="rpLocks">' + locked.map(lock).join('') + '</div>' : '');
  }

  function albumList() { return S.goals.album.slice().reverse(); }
  function albumHtml() {
    const list = albumList();
    if (!list.length) return '<p class="hint">' + trh('The first photo comes on your next birthday.') + '</p>';
    const n = albumAll ? list.length : Math.min(list.length, 9);
    let html = '<div class="rpAlbum">';
    for (let i = 0; i < n; i++) html += '<button type="button" class="rpPhotoBtn' + (i === big ? ' big' : '') + '" data-big="' + i + '">' + photo(i) + '</button>';
    html += '</div>';
    if (list.length > n) html += '<div class="btnRow center"><button type="button" class="ghost small" data-go="album-all">' + trh('Show all {n} photos', { n: list.length }) + '</button></div>';
    return html;
  }

  function render(el) {
    lastKey = key();
    const G = S.goals;
    const last = YearLog.last();
    const ghost = last && Array.isArray(last.wheel) ? last.wheel : null;
    const end = State.age() >= STORY_END_AGE;
    let links = '';
    if (last) links += '<button type="button" class="ghost small" data-go="report">' + trh('🎂 The last birthday') + '</button>';
    if (end) links += '<button type="button" class="ghost small" data-go="memoir">' + trh('📖 The Memoir') + '</button>';
    if (Gallery.list().length) links += '<button type="button" class="ghost small" data-go="gallery">' + trh('Life Gallery') + '</button>';
    el.innerHTML = '<div class="rpTab">' +
      '<h3>' + trh('Life Dreams') + '</h3>' + dreamsHtml() +
      '<h3>' + trh('This chapter') + '</h3>' + goalsHtml() +
      '<h3>' + trh('The wheel of life') + '</h3>' +
      '<div class="rpWheelBox">' + wheel(G.wheel, { ghost }) + '<div class="rpBal"><span>' + trh('Life Balance') + '</span><b>' + fmtNum(Math.round(G.balance || 0)) + '</b>' +
        (ghost ? '<small class="hint">' + trh('the dashed line is last year') + '</small>' : '') + '</div></div>' +
      '<p class="hint small">' + trh('A round wheel scores more than a spiky one with the same total.') + '</p>' +
      '<h3>' + trh('Achievements') + '</h3>' + achievementsHtml() +
      '<h3>' + trh('📷 Photo Album') + '</h3>' + albumHtml() +
      (links ? '<div class="btnRow rpLinks">' + links + '</div>' : '') + '</div>';
    el.querySelector('.rpTab').addEventListener('click', click);
    requestAnimationFrame(() => paintPhotos(el, albumList(), { captions: caption }));
  }

  function click(e) {
    const b = e.target.closest('button');
    if (!b) return;
    const go = b.dataset.go;
    if (b.dataset.pick) {
      const id = b.dataset.pick, i = picking.indexOf(id);
      if (i >= 0) picking.splice(i, 1); else if (picking.length < 3) picking.push(id);
    } else if (b.dataset.big !== undefined) {
      big = big === +b.dataset.big ? -1 : +b.dataset.big;
    } else if (go === 'pick-dreams') picking = S.goals.dreams.slice();
    else if (go === 'cancel-dreams') picking = null;
    else if (go === 'save-dreams') { if (Goals.setDreams(picking)) { picking = null; if (typeof Game !== 'undefined' && Game.requestSave) Game.requestSave(); } }
    else if (go === 'album-all') albumAll = true;
    else if (go === 'report') { Birthday.open(); return; }
    else if (go === 'memoir') { Memoir.open(Gallery.entry(S)); return; }
    else if (go === 'gallery') { GalleryUI.open(); return; }
    else return;
    Tabs.rerender();
  }

  Tabs.register({ id: 'goals', icon: '🎯', title: 'Goals', order: 70, render,
    refresh(el) { if (key() !== lastKey) render(el); } });
  Bus.on('lifeStart', () => { picking = null; albumAll = false; big = -1; });

  return { kit, render };
})();
