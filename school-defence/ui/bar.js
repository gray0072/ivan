'use strict';

// School Defence — the bar under the yard: the post cards on the left (on day 7 the belt with free ones, on day 21 the
// lanterns beside them), the teachers in the middle, and at its right end, under the gate, the one button of time: Start
// the day before the first wave, Next wave in a break. Bar.pick / Bar.teacher say what the next tap on the yard does; the
// same is written into View.mark for the drawing. A card can also be dragged onto the yard (ui/field.js).

const Bar = (() => {
  let sig = '', cards = [], teachers = [], picked = null, last = {};
  const $ = Dom.$;
  const mark = () => (typeof View !== 'undefined' ? View.mark : {});
  // what stands on the cards now: { kind, price, n }
  const sling = () => S.def.special === 'slingshot';      // nothing is built on that day: its slingshot lies in the place of the cards
  function list() {
    if (sling()) return [];
    if (S.belt) return S.belt.map((kind) => ({ kind, free: true }));
    const l = S.loadout.posts.map((kind) => ({ kind, price: POSTS[kind].price }));
    if (S.lanterns !== null && S.lanterns !== undefined) l.push({ kind: 'lantern', free: true, count: true });
    return l;
  }
  const nameOf = (kind) => (kind === 'lantern' ? tr('Lantern') : tr(POSTS[kind].name));
  const signature = () => I18N.lang + (sling() ? 'sling' : S.belt ? 'belt:' + S.belt.join() : S.loadout.posts.join() + (S.lanterns !== null && S.lanterns !== undefined)) + '|' + S.loadout.teachers.join();

  function build() {
    if (typeof S === 'undefined' || !S) return;
    const was = sig, wasN = cards.length;
    sig = signature(); last = {};
    const l = list(), key = (k) => (isCoarsePointer ? '' : '<kbd>' + k + '</kbd>');
    let h = '<div class="cards' + (S.belt ? ' belt' : sling() ? ' sling' : '') + '">';
    if (sling()) h += Dom.art('slingshot', 2.7) + '<span>' + tr('Only the slingshot today: nothing can be built') + '</span>';
    if (S.belt && !l.length) h += '<span class="beltWait">' + tr('A box is on its way…') + '</span>';
    l.forEach((c, i) => {
      h += '<button type="button" class="pcard' + (S.belt && was && i >= wasN ? ' fresh' : '') + '" data-i="' + i + '" title="' + Dom.esc(nameOf(c.kind)) + '" aria-label="' + Dom.esc(nameOf(c.kind)) + '">' +
        (i < 9 ? key(i + 1) : '') + Dom.art(c.kind, 2.5) + '<span class="price">' + (c.count ? '<b class="cnt"></b>' : c.free ? tr('Free') : NUT + '<b>' + c.price + '</b>') + '</span></button>';
    });
    h += '</div><div class="teachers">';
    S.loadout.teachers.forEach((id, i) => {
      h += '<button type="button" class="teach" data-id="' + id + '" title="' + Dom.esc(tr(TEACHERS[id].name) + ': ' + tr(TEACHERS[id].ability)) + '" aria-label="' + Dom.esc(tr(TEACHERS[id].name)) + '">' +
        '<span class="ring"></span>' + Dom.art(id, 2.8) + '<b class="cdN"></b>' + key('QWE'[i]) + '</button>';
    });
    h += '</div><div class="goSlot"><button type="button" class="btn go" id="goBtn" hidden></button></div>';
    $('bar').innerHTML = h;
    cards = [...$('bar').querySelectorAll('.pcard')].map((n, i) => ({ n, c: l[i] }));
    teachers = [...$('bar').querySelectorAll('.teach')].map((n) => ({ n, id: n.dataset.id }));
    cards.forEach((k, i) => { k.n.addEventListener('pointerdown', (e) => Field.cardDown(e, i)); k.n.onclick = (e) => { if (!Field.wasDrag()) choose(i); k.n.blur(); e.stopPropagation(); }; });
    teachers.forEach((k) => { k.n.onclick = () => { chooseTeacher(k.id); k.n.blur(); }; });
    $('goBtn').onclick = () => { $('goBtn').blur(); go(); };
    Dom.paint($('bar'));
    // the belt moved: the picked card is the first of its kind, or gone
    if (picked && picked.post) { const i = l.findIndex((c) => c.kind === picked.post); if (i < 0) cancel(); else picked.i = i; }
  }
  const short = (c) => (c.free ? 0 : Math.max(0, c.price - S.parts));

  function choose(i) {
    const k = cards[i];
    if (!k) { if (sling()) Notify.refuse(tr('No new posts today: the stones do the work')); return; }
    PostCard.hide();
    if (picked && picked.i === i && picked.post) {
      // in the first days a second tap means "this one, please", not "put it back": it hops and stays
      if (S.day <= KEEP_PICK_DAYS) { UiSounds.play('pick'); hop(k.n); return; }
      UiSounds.play('tap'); cancel(); return;
    }
    cancel();
    if (S.phase === 'won' || S.phase === 'lost') return;
    if (short(k.c)) {
      Notify.refuse(tr('{name}: {n} parts short', { name: nameOf(k.c.kind), n: short(k.c) }));
      Hud.shakeParts(); shake(k.n);
      return;
    }
    if (k.c.count && !S.lanterns) { Notify.refuse(tr('No lanterns left')); shake(k.n); return; }
    UiSounds.play('pick');
    picked = { post: k.c.kind, i };
    mark().build = k.c.kind;
  }
  function chooseTeacher(id) {
    PostCard.hide();
    const same = picked && picked.teacher === id, t = S.teachers[id];
    cancel();
    if (same) { UiSounds.play('tap'); return; }
    if (t.cd > 0) {
      Notify.refuse(tr('{name}: ready in {s} s', { name: tr(TEACHERS[id].name), s: Math.ceil(t.cd) }));
      const k = teachers.find((x) => x.id === id); if (k) shake(k.n);
      return;
    }
    UiSounds.play('pick');
    picked = { teacher: id };
    mark().teacher = id;
  }
  function cancel() { picked = null; const m = mark(); m.build = null; m.teacher = null; m.hover = null; }
  // a card or a teacher that has waited long is shown once more, without a word (ui/hints.js)
  function call(n) { n.classList.remove('hop', 'rdy', 'call'); void n.offsetWidth; n.classList.add('call'); }
  function hop(n) { n.classList.remove('hop'); void n.offsetWidth; n.classList.add('hop'); }
  // a tap on a free cell with nothing picked: the cards that can be paid jump; when there is none, how much is short
  function nudge() {
    if (sling()) { hop($('bar').querySelector('.sling')); UiSounds.play('tap'); return; }
    if (!cards.length) return;
    const can = cards.filter((k) => !short(k.c) && !(k.c.count && !S.lanterns));
    if (can.length) { can.forEach((k) => hop(k.n)); UiSounds.play('tap'); return; }
    Hud.shakeParts();
    Notify.refuse(tr('{n} parts short', { n: Math.min(...cards.map((k) => short(k.c) || Infinity)) }));
  }
  // the free middle of the bar, px: between the cards and the teachers
  function room() {
    const a = $('bar').querySelector('.cards'), b = $('bar').querySelector('.teachers'), go = $('bar').querySelector('.goSlot');
    if (!a) return null;
    const l = a.getBoundingClientRect(), r = (b.children.length ? b : go).getBoundingClientRect(), gap = 0.8 * Dom.rem();
    return { x: l.right + gap, y: l.top, w: r.left - l.right - gap * 2, h: l.height };
  }
  function shake(n) { n.classList.remove('no'); void n.offsetWidth; n.classList.add('no'); }
  function go() {
    cancel();
    if (S.phase === 'ready') startWaves();
    else if (S.phase === 'break') callNextWave();
  }
  function update() {
    if (signature() !== sig) build();
    cards.forEach((k, i) => {
      const st = (picked && picked.post && picked.i === i ? 'on ' : '') + (short(k.c) || (k.c.count && !S.lanterns) ? 'short' : '');
      if (last['c' + i] !== st) { last['c' + i] = st; k.n.classList.toggle('on', st.startsWith('on')); k.n.classList.toggle('short', st.includes('short')); k.n.setAttribute('aria-pressed', String(st.startsWith('on'))); }
      if (k.c.count && last.lan !== S.lanterns) { last.lan = S.lanterns; k.n.querySelector('.cnt').textContent = '× ' + S.lanterns; }
    });
    teachers.forEach((k) => {
      const t = S.teachers[k.id], sec = Math.ceil(t.cd), p = t.cd > 0 ? Math.round((1 - t.cd / t.cdMax) * 180) * 2 : 360, on = !!(picked && picked.teacher === k.id);
      const st = sec + ':' + p + ':' + on;
      if (last[k.id] === st) return;
      if (last[k.id] !== undefined && sec === 0 && last[k.id + 's'] > 0) { k.n.classList.remove('rdy'); void k.n.offsetWidth; k.n.classList.add('rdy'); }
      last[k.id] = st; last[k.id + 's'] = sec;
      k.n.style.setProperty('--p', p + 'deg');
      k.n.classList.toggle('cooling', sec > 0); k.n.classList.toggle('on', on);
      k.n.querySelector('.cdN').textContent = sec > 0 ? sec : '';
    });
    // the button of time: in a break the seconds and what calling the wave now pays
    const s = Math.ceil(S.breakLeft), wait = S.phase === 'ready' || S.phase === 'break';
    const bonus = S.phase === 'break' ? earlyBonus() : 0;
    const key = S.phase + s + ':' + bonus;
    if (last.go !== key) {
      last.go = key;
      const b = $('goBtn'), kb = isCoarsePointer ? '' : '<kbd>N</kbd>';
      b.hidden = !wait;
      if (S.phase === 'ready') b.innerHTML = kb + '<span><b>' + tr('Start the day') + '</b>' + (s > 0 ? '<small>' + tr('{s} s', { s }) + '</small>' : '') + '</span>';
      else if (wait) b.innerHTML = kb + '<span><b>' + tr('Next wave: {s} s', { s }) + '</b><small>+' + bonus + ' ' + NUT + '</small></span>';
      if (wait) Dom.paint(b);
    }
  }
  return {
    build, update, choose, chooseTeacher, cancel, go, nudge, call, room, kindOf: (i) => (cards[i] ? cards[i].c.kind : null), can: (i) => !!cards[i] && !short(cards[i].c) && !(cards[i].c.count && !S.lanterns),
    get picked() { return picked; },
    // the button of a post card, a teacher or 'go', for the hints
    node: (id) => { if (id === 'go') return $('goBtn'); const k = cards.find((x) => x.c.kind === id) || teachers.find((x) => x.id === id); return k ? k.n : null; },
    teacherAt: (i) => S.loadout.teachers[i]
  };
})();
