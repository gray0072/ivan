'use strict';

// ============================================================
// Aeropilot — Bolt's workshop: five upgrades with three levels and
// the paints of data/upgrades.js. Every button says its price, or
// how many coins are missing.
// ============================================================

Screens.workshop = {
  icon(u) { return u.id === 'engine' ? Art.engine() : u.id === 'boost' ? Art.tank() : u.id === 'guns' ? Art.guns() : u.id === 'aim' ? Art.sight() : Art.shield(); },
  name(u) { return tr(u.title); },
  colours() { const p = PAINTS.find((x) => x.id === Progress.data.paint) || PAINTS[0]; return [p.body, p.trim]; },
  value(u, level) { return u.unit === 'hearts' ? '+' + u.values[level] : '+' + Math.round((u.values[level] / u.values[0] - 1) * 100) + ' %'; },
  back(arg) { if (arg.from === 'result') UI.open('result', arg.arg); else if (arg.from === 'endless') UI.open('endless', arg.arg); else UI.open('title'); },

  // the button is never the default one: Space and Enter do not spend
  buyButton(id, price, buy) {
    const short = price - Progress.data.coins;
    return h('button.btn.buy', { 'data-id': id, disabled: short > 0, onclick: () => { if (buy()) { Sounds.ui.buy(); UI.redraw(); } else Sounds.ui.no(); } },
      short > 0 ? h('span', tr('{coins} short', { coins: Words.coins(short) })) : [pic(Art.coin()), h('span', String(price))]);
  },

  draw(arg) {
    const up = UPGRADES.map((u) => {
      const n = Progress.level(u.id), price = Progress.price(u);
      return h('div.item' + (arg.at === u.id ? '.at' : ''), pic(this.icon(u)), h('h3', tr(u.title)), h('span.pips', [0, 1, 2].map((i) => h('i' + (i < n ? '.on' : '')))),
        h('p', tr(u.does), h('b', price === undefined ? this.value(u, n) : n ? this.value(u, n) + ' → ' + this.value(u, n + 1) : this.value(u, 1))),
        price === undefined ? h('span.done', '✓ ' + tr('The best there is')) : this.buyButton('up-' + u.id, price, () => Progress.buyUpgrade(u)));
    });
    const paints = PAINTS.map((p) => {
      const has = Progress.hasPaint(p.id), on = Progress.data.paint === p.id, short = p.price - Progress.data.coins;
      const b = h('button.paint' + (on ? '.on' : ''), { 'data-id': 'paint-' + p.id, 'aria-pressed': String(on), disabled: !has && short > 0,
        onclick: () => { if (Progress.usePaint(p)) { if (has) Sounds.ui.tap(); else Sounds.ui.buy(); GameEvents.emit('paint', { id: p.id }); UI.redraw(); } else Sounds.ui.no(); } },
      pic(Art.plane(p.body, p.trim)), h('span', tr(p.title)), h('small', on ? tr('on the plane') : has ? tr('yours') : [pic(Art.coin()), String(p.price)]));
      return b;
    });
    return h('div', h('div.paper.full',
      h('div.bar', UI.button(tr('Back'), () => this.back(arg), { id: 'back', def: true, cls: 'back' }), h('h2', tr('The workshop')), UI.purse()),
      h('div.items', up), h('div.paints', paints)));
  }
};
