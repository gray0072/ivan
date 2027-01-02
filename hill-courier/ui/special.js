'use strict';

// Hill Courier — the special delivery on the screens: the red envelope on the map (ui/map.js), the small dialog behind it, the page of
// the stamps, and how a road without a number is called. Which road it is and what it brings: core/daily.js; the drawings of the stamps: ui/stamps-special.js.
// Nothing here runs away: there is no clock on the envelope, and a day without a drive costs nothing.

// how a road is called in a line of text, and in the head of a screen (HTML)
const roadName = (d) => (d.special ? '' : d.n + '. ') + tr(d.name);
const roadHead = (d) => (d.special ? Glyph.svg('mail', 26) + ' ' : '<small>' + d.n + '</small> ') + esc(tr(d.name));

const SpecialUI = (() => {
  // the envelope flies: two small wings and a seal; grey and asleep before its time, with a tick when today's road is done
  const WING = 'M0 0c-5-12-19-15-25-11 1 4 4 6 7 6-3 1-5 2-7 5 4 4 9 4 12 3-2 2-3 4-3 6 6 2 13-1 16-9z';
  function envelope(state) {
    const on = state !== 'near', S = 'stroke="#2b2740" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"', paper = on ? '#e2503f' : '#c9c4d6', flap = on ? '#f0705f' : '#dcd8e6';
    return '<svg viewBox="-42 -32 84 58" width="76" height="52" aria-hidden="true"><g class="wing"><path d="' + WING + '" transform="translate(-20 -2)" fill="#fff" ' + S + '/></g><g class="wing"><path d="' + WING + '" transform="translate(20 -2) scale(-1 1)" fill="#fff" ' + S + '/></g>' +
      '<path d="M-24-16h48v34h-48z" fill="' + paper + '" ' + S + '/><path d="M-24 18-5 2M24 18 5 2" fill="none" ' + S + '/><path d="M-24-16 0 7l24-23z" fill="' + flap + '" ' + S + '/>' +
      (state === 'sent' ? '<circle cx="0" cy="4" r="9" fill="#58b04a" ' + S + '/><path d="M-4 4l3 3.500 5.500-7" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' : '<circle cx="0" cy="4" r="6.500" fill="' + (on ? '#ffcf3d' : '#eceaf3') + '" ' + S + '/>') + '</svg>';
  }
  // null: not a word about it yet; near: it will come; new: today's is waiting; sent: today's is delivered
  const state = () => (!Daily.isNear() ? null : !Daily.now() ? 'near' : Daily.isSent() ? 'sent' : 'new');
  function html() {
    const s = state(); if (!s) return '';
    const note = { near: tr('after No. {n}', { n: SPECIAL.after }), new: tr('Special delivery'), sent: tr('Delivered') }[s];
    return '<button type="button" class="special ' + s + '" data-act="special" data-snd="paper" aria-label="' + esc(tr('Special delivery')) + '">' + envelope(s) + '<b>' + esc(note) + '</b></button>';
  }
  function press() {
    const s = state();
    if (s !== 'new') { UI.dialog(SpecialDialog, s); return; }
    const go = () => Flow.scout(Daily.now().id);
    if (Save.data.seen.special) { go(); return; }
    Save.data.seen.special = true; Save.write();
    showLetter(SPECIAL.letter, tr('Show me!'), go);
  }
  return { envelope, state, html, press };
})();

// what the envelope says when there is no new road in it
const SpecialDialog = {
  cls: 'specialDlg',
  html(s) {
    const top = '<div class="dlgTop"><span class="env ' + s + '">' + SpecialUI.envelope(s) + '</span><h2>' + esc(tr('Special delivery')) + '</h2></div>';
    if (s === 'near') return top + '<p class="big">' + esc(tr('Somebody always needs something at once. After delivery No. {n} there is a new road here every day.', { n: SPECIAL.after })) + '</p><div class="row end">' + UI.btn('close', tr('Close'), { cls: 'go', def: true }) + '</div>';
    const d = Daily.now(), b = d && Daily.before(d);
    return top + (b ? '<div class="today">' + SpecialStamps.svg(b.who, 62) + '<div><b>' + esc(tr(STORY.people[b.who].name)) + '</b>' + UI.stars(Save.bestStars(d.id), 24) + '</div></div>' : '') +
      '<p class="big">' + esc(tr('Tomorrow there is a new one.')) + '</p>' +
      '<div class="row">' + UI.btn('more', tr('One more'), { cls: 'go big', def: true, glyph: 'go' }) + UI.btn('again', tr('The same road again'), { cls: 'big' }) + '</div>' +
      '<div class="row low">' + UI.btn('stamps', tr('Stamps'), { glyph: 'book' }) + '<span class="grow"></span>' + UI.btn('close', tr('Close'), { cls: 'plain' }) + '</div>';
  },
  acts: {
    more() { Flow.more(); },
    again() { Flow.scout(Daily.now().id); },
    stamps() { UI.dialog(StampsDialog); }
  }
};

// the page of the stamps: one from every customer. Who has not been met yet is not told; a secret region is not betrayed by the sum
const StampsDialog = {
  cls: 'wide',
  // who: the stamp that has just come
  html(who) {
    const list = Daily.stamps().filter((q) => q.n || Progress.regionOpen(q.region) || !REGIONS.find((r) => r.id === q.region).secret), have = list.filter((q) => q.n).length;
    const met = (q) => Save.isDone((Progress.list().find((d) => d.n === SPECIAL.customers[q.who].met) || {}).id);
    return '<div class="dlgTop"><h2>' + esc(tr('Stamps')) + ' <small>' + have + ' / ' + list.length + '</small></h2>' + UI.btn('shapes', tr('Shapes'), { glyph: 'book' }) + UI.btn('close', tr('Close'), { def: true }) + '</div>' +
      '<p class="grey">' + esc(tr('Everybody who gets a special delivery sends a stamp. They wait for you, there is no hurry.')) + '</p><div class="stampPage">' +
      list.map((q) => '<figure class="' + (q.n ? 'got' : '') + (q.who === who ? ' fresh' : '') + '">' + (q.n ? SpecialStamps.svg(q.who, 74) : SpecialStamps.blank(q.who, 74)) + '<figcaption>' + esc(q.n || met(q) ? tr(STORY.people[q.who].name) : '?') + (q.n > 1 ? ' <small>× ' + q.n + '</small>' : '') + '</figcaption></figure>').join('') + '</div>';
  },
  after(root) { const f = root.querySelector('.fresh'); if (f) f.scrollIntoView({ block: 'center' }); },
  acts: { shapes() { UI.dialog(AlbumDialog); } }
};
