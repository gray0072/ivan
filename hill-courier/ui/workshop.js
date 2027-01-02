'use strict';

// Hill Courier — three dialogs of the garage and the map: the workshop (upgrades and paint for coins), the player's saved
// machines, and the album of blueprints with the named shapes. A press on a price is always made on purpose: no key buys.

const WorkshopDialog = {
  cls: 'wide workshop',
  // the figure of a level as the player reads it
  figure(k, level) { return '+' + Math.round(upgradeValue(k, level) * 100) + ' %'; },
  // fresh: the upgrade that was bought just now, its bar grows
  upgrades(fresh) {
    return Object.keys(UPGRADE_TEXT).map((k) => {
      const t = UPGRADE_TEXT[k], lvl = Save.data.upgrades[k], price = Progress.price(k), can = Progress.canBuy(k), head = Glyph.svg(t.glyph, 34) + '<div><b>' + esc(tr(t.name)) + '</b>';
      if (Progress.closed(k)) { const d = Progress.list().find((q) => (q.opens || []).some((p) => p in PARTS.gadget)); return '<div class="up closed">' + head + '<small>' + esc(tr('with the first gadget, after No. {n}', { n: d.n })) + '</small></div></div>'; }
      return '<div class="up">' + head + '<small>' + esc(tr(t.good)) + '</small><span class="ubar" role="img" aria-label="' + lvl + ' / ' + UPGRADE_LEVELS + '">' + UPGRADE_PRICES.map((_, i) => '<i class="' + (i < lvl ? 'on' : '') + (fresh === k && i === lvl - 1 ? ' new' : '') + '"></i>').join('') + '</span></div>' +
        '<div class="deal"><span>' + (price === null ? esc(this.figure(k, lvl)) : esc(this.figure(k, lvl)) + ' → <b>' + esc(this.figure(k, lvl + 1)) + '</b>') + '</span>' +
        (price === null ? '<em>' + esc(tr('full')) + '</em>' : UI.btn('up', String(price), { arg: k, glyph: 'coin', size: 20, spend: true, cls: can ? 'go' : 'short', title: can ? tr(t.name) : tr('{n} coins short', { n: price - Save.data.coins }) })) + '</div></div>';
    }).join('');
  },
  paints() {
    return PAINT_SHOP.map((p) => {
      const own = Save.data.paints.includes(p.id), on = Garage.build.paint === p.id, can = own || Save.data.coins >= p.price;
      return '<button type="button" class="paint' + (on ? ' on' : '') + '" data-act="paint" data-arg="' + p.id + '" data-spend' + (can ? '' : ' disabled') + ' aria-pressed="' + on + '" title="' + esc(tr(p.name)) + '" aria-label="' + esc(tr(p.name)) + '"><i data-paint="' + p.id + '"></i><small>' + (own ? '✓' : p.price) + '</small></button>';
    }).join('');
  },
  // tab: 'paint', or left out for the upgrades
  html(tab) {
    const paint = tab === 'paint', pick = (id, text) => '<button type="button" data-act="tab" data-arg="' + id + '" aria-pressed="' + ((id === 'paint') === paint) + '">' + esc(text) + '</button>';
    return '<div class="dlgTop"><h2>' + esc(tr('Workshop')) + '</h2><div class="seg">' + pick('up', tr('Upgrades')) + pick('paint', tr('Paint')) + '</div>' + UI.coins(Save.data.coins) + UI.btn('close', tr('Close'), { def: true }) + '</div>' +
      (paint ? '<div class="paints">' + this.paints() + '</div><p class="grey">' + esc(tr('Coins lie on the road and come with every star.')) + ' ' + esc(tr('The farther from home, the more they are worth.')) + '</p>' : '<div class="ups">' + this.upgrades() + '</div>');
  },
  after(root, tab) {
    root.querySelectorAll('[data-paint]').forEach((i) => { i.style.background = PAINT_SHOP.find((p) => p.id === i.dataset.paint).color; });
    if (tab !== 'paint') this.seen();
  },
  // what can be bought now was looked at: the dot on the garage's button goes out
  seen() {
    Progress.shopSeen();
    const b = document.querySelector('#screen [data-act="shop"]');
    if (b) b.classList.remove('has');
  },
  acts: {
    tab(t) { UI.dialog(WorkshopDialog, t); },
    // the list is written anew, the window stays as it is: the next press can follow at once
    up(k) {
      const box = document.querySelector('.workshop .ups'), held = document.activeElement && document.activeElement.dataset.arg === k;
      if (!Progress.buy(k)) {
        Sound.play('refuse');
        if (Progress.price(k) !== null) UI.toast(tr('{n} coins short', { n: Progress.price(k) - Save.data.coins }));
        return;
      }
      Sound.play('upgrade', Save.data.upgrades[k] / UPGRADE_LEVELS);
      box.innerHTML = WorkshopDialog.upgrades(k);
      document.querySelector('.workshop .coins b').textContent = Save.data.coins;
      const b = box.querySelector('[data-arg="' + k + '"]'); if (held && b) b.focus();
      WorkshopDialog.seen();
      Garage.update();
    },
    paint(id) {
      const p = PAINT_SHOP.find((x) => x.id === id);
      if (!Save.data.paints.includes(id)) { if (Save.data.coins < p.price) return; Save.data.coins -= p.price; Save.data.paints.push(id); Sound.play('gift'); }
      Garage.load(Object.assign({}, Garage.build, { paint: id }));
      UI.dialog(WorkshopDialog, 'paint');
    }
  }
};

// a small picture of a machine on every canvas with data-pic, from the list `builds`
// air: on the Moon, where an engine that burns has its bottle
function paintPics(root, builds, air) {
  root.querySelectorAll('canvas[data-pic]').forEach((cv) => {
    const b = builds[+cv.dataset.pic];
    if (!b) return;
    const { ctx, w, h } = fitCanvas(cv);
    ctx.clearRect(0, 0, w, h);
    Machine.fit(ctx, Build.fix(b), 4, 4, w - 8, h - 8, { bowl: !!air });
  });
}
const shapeTitle = (b) => { const s = Build.shapeName(Build.fix(b)); return s && Save.data.album.includes(s) ? tr(BLUEPRINT_TEXT[s].name) : ''; };

const BuildsDialog = {
  cls: 'wide builds',
  list() {
    const out = [], id = Garage.id, d = Progress.get(id);
    if (d && Save.data.builds[id]) out.push({ name: tr('Delivered No. {n}', { n: d.n }), build: Save.data.builds[id], fixed: true });
    out.push({ name: tr('The first pickup'), build: Object.assign(Build.default(), { paint: Garage.build.paint }), fixed: true });
    Save.data.saved.forEach((s, i) => out.push({ name: s.name, build: s.build, i }));
    return out;
  },
  html() {
    const list = this.list(), full = Save.data.saved.length >= MAX_SAVED;
    return '<div class="dlgTop"><h2>' + esc(tr('My machines')) + '</h2>' + UI.btn('save', full ? tr('No place: {n} are kept', { n: MAX_SAVED }) : tr('Keep this one'), { cls: full ? '' : 'go', glyph: 'save', off: full }) + UI.btn('close', tr('Close'), { def: true }) + '</div>' +
      '<div class="cards">' + list.map((b, i) => '<div class="card"><button type="button" class="pic" data-act="load" data-arg="' + i + '"><canvas data-pic="' + i + '"></canvas><b>' + esc(b.name) + '</b></button>' +
        (b.fixed ? '' : '<button type="button" class="del" data-act="del" data-arg="' + b.i + '" title="' + esc(tr('Throw away')) + '" aria-label="' + esc(tr('Throw away')) + '">' + Glyph.svg('none', 24) + '</button>') + '</div>').join('') + '</div>';
  },
  after(root) { paintPics(root, this.list().map((b) => b.build), UI.name === 'garage' && Garage.airless()); },
  acts: {
    load(i) { const b = BuildsDialog.list()[+i]; UI.close(); Garage.load(Object.assign({}, b.build)); Sound.play('notch'); },
    save() {
      const n = Save.data.saved.length + 1;
      Save.data.saved.push({ name: shapeTitle(Garage.build) || tr('Machine {n}', { n }), build: Object.assign({}, Garage.build) });
      Save.write(); Sound.play('gift'); UI.dialog(BuildsDialog);
    },
    // the first press only asks, the second one throws away
    del(i, b) {
      if (!b.classList.contains('sure')) { document.querySelectorAll('.del.sure').forEach((x) => { x.classList.remove('sure'); x.innerHTML = Glyph.svg('none', 24); }); b.classList.add('sure'); b.textContent = tr('Throw away?'); return; }
      Save.data.saved.splice(+i, 1); Save.write(); UI.dialog(BuildsDialog);
    }
  }
};

// what a blueprint looks like in the album: a build that Build.shapeName() calls by this name; "Build this one" takes its shape
const ALBUM_BUILDS = {
  dachshund: { length: 4, clearance: 1, wheelF: 1, wheelR: 1 }, grasshopper: { length: 2, clearance: 4, wheelF: 3, wheelR: 3 },
  mosquito: { length: 1, clearance: 1, wheelF: 1, wheelR: 1, bed: 0 }, bull: { length: 4, clearance: 2, wheelF: 4, wheelR: 4, engine: 'diesel', energy: 'tankL', bed: 2 },
  giraffe: { length: 1, clearance: 4, wheelF: 2, wheelR: 2 }, kangaroo: { length: 2, clearance: 2, wheelF: 1, wheelR: 4 },
  mole: { length: 2, clearance: 0, wheelF: 0, wheelR: 0 }, chopper: { length: 4, clearance: 2, wheelF: 4, wheelR: 1 }
};
const AlbumDialog = {
  cls: 'wide',
  builds() { return BLUEPRINTS.map((b) => (b.secret && !Save.data.album.includes(b.id) ? null : Object.assign(Build.default(), { paint: (Save.data.build || {}).paint || 'red' }, ALBUM_BUILDS[b.id] || {}))); },
  // a: the shape that has just been found
  html(a) {
    const have = Save.data.album;
    const cards = BLUEPRINTS.map((b, i) => {
      // found: its name, a joke, and a press takes its shape. Not found: a riddle; a secret one does not even show its shadow
      const t = BLUEPRINT_TEXT[b.id], got = have.includes(b.id), pic = !got && b.secret ? '<i class="q">?</i>' : '<canvas data-pic="' + i + '"></canvas>';
      if (!got) return '<div class="card print unknown"><div class="pic">' + pic + '<small>' + esc(tr(t.riddle)) + '</small></div></div>';
      return '<div class="card print' + (a === b.id ? ' fresh' : '') + '"><button type="button" class="pic" data-act="take" data-arg="' + b.id + '" title="' + esc(tr('Build this one')) + '">' + pic + '<b>' + esc(tr(t.name)) + '</b><small>' + esc(tr(t.line)) + '</small></button></div>';
    }).join('');
    return '<div class="dlgTop"><h2>' + esc(tr('Album of shapes')) + ' <small>' + have.length + ' / ' + BLUEPRINTS.length + '</small></h2>' + (Daily.isOpen() ? UI.btn('stamps', tr('Stamps'), { glyph: 'mail' }) : '') + UI.btn('close', tr('Close'), { def: true }) + '</div>' +
      '<p class="grey">' + esc(tr('Deliver with a machine of a special shape, and its drawing lands here. Who can guess the riddles?')) + '</p><div class="cards album">' + cards + '</div>';
  },
  after(root) { paintPics(root, this.builds(), UI.name === 'garage' && Garage.airless()); },
  acts: {
    stamps() { UI.dialog(StampsDialog); },
    // the shape goes to the garage: of the delivery in work there, else of the next one
    take(id) {
      const s = ALBUM_BUILDS[id], d = Progress.next() || Progress.list()[0], at = UI.name === 'garage' ? Garage.id : d.id;
      UI.close();
      if (UI.name !== 'garage') Flow.garage(at);
      const shape = {}; for (const k of ['length', 'clearance', 'wheelF', 'wheelR', 'bed']) if (s[k] !== undefined) shape[k] = s[k];
      for (const k of ['engine', 'energy']) if (s[k] && Progress.has(s.engine) && Progress.has(s.energy)) shape[k] = s[k];          // the bull is its weight
      Garage.load(Object.assign({}, Garage.build, shape));
      Sound.play('notch');
    }
  }
};
