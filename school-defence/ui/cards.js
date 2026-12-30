'use strict';

// School Defence — the Cards: a sticker album of every zombie, post and teacher met so far. The stickers are on the left,
// the card of the picked one on the right: a moving picture, what it does, what stops it, its figures and the teacher's
// note (Jokes 'notes', hidden while there is none).

const CardsScreen = makeScreen('cards', {
  html(a) {
    const p = Prefs.progress, day = Math.min(30, Progress.nextDay(p));
    const met = {
      zombies: Object.values(ZOMBIES).filter((z) => p.seen.zombies[z.id]).sort((x, y) => x.from - y.from),
      posts: Object.values(POSTS).filter((x) => x.opens <= day).sort((x, y) => x.opens - y.opens),
      teachers: Object.values(TEACHERS).filter((x) => x.opens <= day).sort((x, y) => x.opens - y.opens)
    };
    const total = { zombies: Object.keys(ZOMBIES).length, posts: Object.keys(POSTS).length, teachers: Object.keys(TEACHERS).length };
    const tabs = [['zombies', tr('Zombies')], ['posts', tr('Posts')], ['teachers', tr('Teachers')]].filter(([t]) => met[t].length);
    if (!tabs.some(([t]) => t === a.tab)) a.tab = tabs.length ? tabs[0][0] : 'zombies';
    const list = met[a.tab], left = total[a.tab] - list.length;
    if (!list.some((x) => x.id === a.id)) a.id = list.length ? list[list.length - 1].id : null;
    const x = list.find((y) => y.id === a.id);
    return '<div class="topBar">' + Dom.btn('back', '←', { cls: 'soft icon', title: tr('Back'), def: true }) + '<h2>' + tr('Cards') + '</h2><div class="tabs">' +
        tabs.map(([t, n]) => Dom.btn('tab', n, { arg: t, pressed: t === a.tab, cls: 'tab' })).join('') + '</div></div>' +
      '<div class="album"><div class="stickers scroll">' + list.map((y) => '<button type="button" class="sticker" data-act="see" data-arg="' + y.id + '" aria-pressed="' + (y.id === a.id) + '" title="' + Dom.text(y.name) + '">' + Dom.art(y.id, 3.2) + '</button>').join('') +
        (left > 0 ? '<div class="sticker empty">?<small>+' + left + '</small></div>' : '') + '</div>' + (x ? this.spec.card(x, a.tab) : '<div class="bigCard paper"></div>') + '</div>';
  },
  card(x, tab) {
    const num = (v) => I18N.num(Math.round(v * 100) / 100), rows = [];
    if (tab === 'zombies') {
      rows.push([tr('Health'), num(x.hp) + (x.armour ? ' + ' + num(x.armour) : '')], [tr('Speed'), pips(x.speed / 0.12)], [tr('Strength'), pips(x.bang / 10)]);
    } else if (tab === 'posts') {
      const s = postStats(x.id, 1, null);
      rows.push([tr('Price'), num(x.price)]);
      if (s.damage > 0) rows.push([tr('Damage'), num(s.damage)]);
      if (s.hp > 0 && isFinite(s.hp) && !x.floor) rows.push([tr('Health'), num(s.hp)]);
    } else rows.push([tr('Rest'), tr('{s} s', { s: x.cd })]);
    const note = Jokes.pick('notes', x.id);
    const pic = tab === 'zombies' ? Dom.fig('zombie', x.id, x.boss ? 8.4 : 7.2, 8.6) : tab === 'posts' && !x.floor ? Dom.fig('post', x.id, 7.2, 7.2) : Dom.art(x.id, 6.4);
    return '<div class="bigCard paper"><div class="cardPic">' + pic + '</div><div class="cardText scroll"><h3>' + Dom.text(x.name) + '</h3>' + (tab === 'teachers' ? '<p class="ab">' + Dom.text(x.ability) + '</p>' : '') +
      '<p>' + Dom.text(x.desc) + '</p>' + (x.stop ? '<p class="stop"><b>' + tr('What stops it:') + '</b> ' + Dom.text(x.stop) + '</p>' : '') + (x.boss ? '<p class="loses">' + Advice.bossLine(x.id) + '</p>' : '') +
      '<table class="figs">' + rows.map(([n, v]) => '<tr><td>' + n + '</td><td>' + v + '</td></tr>').join('') + '</table>' +
      (note ? '<p class="teacherNote"><b>' + tr("Teacher's note:") + '</b> ' + Dom.esc(note) + '</p>' : '') + '</div></div>';
  },
  acts: {
    back() { Flow.toCalendar(); },
    tab(b) { CardsScreen.args.tab = b.dataset.arg; CardsScreen.args.id = null; CardsScreen.refresh(true); },
    see(b) { CardsScreen.args.id = b.dataset.arg; CardsScreen.refresh(); }
  },
  back: 'back'
});
// one to five dots for what a child compares by eye
function pips(v) { const n = Util.clamp(Math.round(v), 1, 5); return '<span class="pips">' + [1, 2, 3, 4, 5].map((i) => '<i' + (i <= n ? ' class="on"' : '') + '></i>').join('') + '</span>'; }
