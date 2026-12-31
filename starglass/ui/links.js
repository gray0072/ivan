'use strict';

// Starglass — above and below on the screens (session 4b): the links one knows of with what each would change (window `links`), the question at the
// place of a deed, its answer, a page of the Regent's day book. The rules are sim/links.js and sim/gates.js, the picture of the two layers is
// render/layers.js, the button that turns the map over is in ui/hud.js. A link says what it changes in `gives` (data/maps/mN.js).
//   UiLinks.known() → is anything under the ice known · open() → the links that wait · cold() → does he know a ring that opens in an eclipse
//   through(gate) → a line for the card of a way · ask(a, text, leave), told(a) → HTML for the windows visit and found (ui/dialogs.js)

const UiLinks = {
  known() {
    if (World.depth < 2) return false;
    if (G.below || Links.list().length) return true;
    const a = Fog.bits('you'), n = World.w * World.h;
    for (let i = n; i < 2 * n; i++) if (a[i]) return true;
    return false;
  },
  open: () => (World.depth > 1 && G.links ? Links.list().filter((k) => !k.done) : []),
  cold: () => Object.values(G.objects).some((o) => o.t === 'portal' && o.phase && Fog.seen('you', o.x, o.y, o.l)),
  through(g) {
    const well = Object.values(G.objects).some((o) => o.t === 'shaft' && o.x === g.x && o.y === g.y);
    return well ? tr(g.l ? 'Goes down the Ice Well.' : 'Goes up the Ice Well.') : tr(g.l ? 'Goes down through a ring.' : 'Goes up through a ring.');
  },
  // what a deed takes: goods, or oil of the hero who does it
  price(k) {
    const { oil = 0, ...res } = k.cost || {};
    return (oil ? '<span class="cost"><span class="oilcost">' + UiParts.icon('oil') + esc(tr('{n} oil', { n: oil })) + '</span></span>' : '') + (Object.keys(res).length ? UiParts.cost(res) : '');
  },

  // the place of the deed: a picture, the words, what changes on the other side; short of something: why, and the way out
  ask(a, text, leave) {
    const o = G.objects[a.thing], k = Links.def(o.link), can = a.ask.options[0], no = can.ok ? null : Heroes.visit(World.hero(a.hero), o, 'do');
    return '<div class="unitcard speak">' + UiParts.thing(a.thing, 124, 130) + '<div>' + text + '<p class="gives">' + UiParts.icon(k.at.l ? 'below' : 'above') + '<span>' + esc(tr(k.gives)) + '</span></p></div></div>' + (no ? UiParts.refusal(no) : '') +
      '<div class="foot">' + leave + UiParts.btn(esc(tr(k.deed)) + ' ' + this.price(k), 'pick', { id: 'do', cls: 'main', spend: true, why: no ? UiParts.say(no) : '' }) + '</div>';
  },
  told(a) {
    const o = G.objects[a.thing];
    if (a.kind === 'page') return this.leaf(o);
    // a link just done: the view goes to the other end when this window is closed
    return '<div class="unitcard speak">' + UiParts.thing(a.thing, 124, 130) + '<div><p class="tale">' + esc(UiParts.say(a.visit)) + '</p></div></div><div class="foot">' + UiParts.btn(esc(tr('See what has changed')), 'close', { safe: true, cls: 'main' }) + '</div>';
  },
  // a page of the day book: his paper, his straight hand, and a hole where the figure was
  leaf(thing) {
    const o = MISSIONS[G.mission].things.find((k) => k.id === thing.id) || thing, body = tr(o.text, { figure: '~' }).split('\n').map((s) => '<p>' + esc(s).replace('~', '<i class="hole"></i>') + '</p>').join('');
    return '<div class="leaf" data-scroll="leaf"><h3>' + esc(tr(o.title)) + '</h3>' + body + '<p class="hand">' + esc(tr('C. M.')) + '</p></div>' + (o.says ? '<p class="muted">' + esc(tr(o.says)) + '</p>' : '') +
      '<div class="foot">' + UiParts.btn(esc(tr('Continue')), 'close', { safe: true, cls: 'main' }) + '</div>';
  }
};

UI.def('links', {
  title: () => tr('What hangs together'), cls: '',
  html() {
    const L = Links.list().sort((a, b) => (a.done ? 1 : 0) - (b.done ? 1 : 0));
    const row = (q) => {
      const k = Links.def(q.id), [from, to] = q.ends;
      if (q.done) return '<li class="done">' + UiParts.icon('tick') + '<p><b>' + esc(tr(q.name)) + '</b><small>' + esc(tr('Done on day {n}.', { n: q.done })) + '</small></p></li>';
      return '<li>' + UiParts.icon('link') + '<p><b>' + esc(tr(q.name)) + '</b><span>' + esc(tr(k.gives)) + '</span><small>' + esc(tr(from.l ? 'Do it below: {name}.' : 'Do it above: {name}.', { name: tr(from.name) })) + ' ' + this.price(k) + '</small></p>' +
        '<span class="pairs">' + UiParts.btn(UiParts.icon(from.l ? 'below' : 'above') + esc(tr('Show')), 'show', { data: { x: from.x, y: from.y, l: from.l }, cls: 'main' }) + UiParts.btn(UiParts.icon(to.l ? 'below' : 'above') + esc(tr('The other end')), 'other', { data: { x: to.x, y: to.y, l: to.l } }) + '</span></li>';
    };
    return (L.length ? '<div class="scroll" data-scroll="links"><ul class="list links">' + L.map(row, this).join('') + '</ul></div>' : '<p>' + esc(tr('You know of nothing yet that joins above and below.')) + '</p>') +
      '<div class="foot">' + UiParts.btn(esc(tr('Close')), 'close', { safe: true }) + '</div>';
  },
  price: (k) => UiLinks.price(k),
  on: {
    show(d) { UI.clear(); Play.show({ x: +d.x, y: +d.y, l: +d.l }); return false; },
    // only a look: the way of the hero stays as it is
    other(d) { UI.clear(); const at = { x: +d.x, y: +d.y, l: +d.l }; Play.look(at.x, at.y, at.l, true); if (!Play.way) MapView.ring(at); return false; }
  }
});
