'use strict';

// Vesper Drive — the tab "My car" of the garage: a number, a name plate, up to six stickers with their place, colour and size. The number and the plate
// are free, a sticker is paid once and may then be used on every car, some are earned; the card says how. Everything is seen on the car at once.
// Rules: sim/livery.js, the drawings: data/stickers.js, render/stickers.js. ui/garage.js shows it: list() and card() are the two columns, tried(build) the
// car with a sticker that is not paid yet, acts the presses, after(root, redraw) the fields to type in.

const LiveryTab = (() => {
  let sel = 'num', trial = null;                    // sel: 'num' | 'plate' | the place in the list of stickers, its length = a new one; trial: a sticker looked at but not owned
  const look = () => Career.car(Save.data).look, mine = () => look().stickers || (look().stickers = []), PLACES = () => ({ door: tr('Doors'), bonnet: tr('Bonnet'), roof: tr('Roof'), rear: tr('Tail') });
  const own = (id) => { const c = Livery.can(Save.data, id); return c.ok && !c.price; };
  const open = (s) => { sel = s; trial = null; };
  // the way a sticker was earned, or can be
  const story = (id) => { const h = STICKERS[id].how; return !h ? tr('Paid once, for all your cars') : h.leader ? tr('For a win against {name}', { name: tr(RIVAL_BY_ID[h.leader].name) }) : h.gold ? tr('For place 1 in a time trial') : h.goal ? tr('For the goal of a car') : tr('For the winner of the Last Lap'); };

  function list() {
    const L = look(), S = mine(), row = (arg, name, value) => '<button type="button" class="item' + (String(sel) === String(arg) ? ' on' : '') + '" data-act="liv" data-arg="' + arg + '"><span>' + name + '</span>' + (value || '') + '</button>';
    return row('num', tr('Number'), '<b class="livNum">' + (L.num ? L.num.n : '–') + '</b>') + row('plate', tr('Name plate'), '<b class="livPlate">' + esc(L.plate || '–') + '</b>') + '<p class="cap">' + tr('Stickers: {n} of {m}', { n: S.length, m: LIVERY.most }) + '</p>' +
      S.map((s, i) => row(i, Stickers.svg(s.id, s.c, 34) + ' ' + tr(STICKERS[s.id].name), '<small>' + PLACES()[s.at] + '</small>')).join('') + (S.length < LIVERY.most ? row(S.length, tr('Add a sticker'), Glyph.svg('plus', 18)) : '');
  }
  const swatches = (now, none) => '<div class="swatches">' + [...(none ? [null] : []), ...LIVERY.colours].map((h) => '<button type="button" class="swatch' + ((now || null) === h ? ' on' : '') + '" data-act="livColour" data-arg="' + (h || '') + '" title="' + (h || tr('Its own colour')) + '" aria-label="' + (h || tr('Its own colour')) + '" style="--c:' + (h || none || 'transparent') + '">' + (h ? '' : Glyph.svg('star', 16)) + '</button>').join('') + '</div>';
  function card() {
    const L = look(), S = mine();
    if (sel === 'num') return ['<h3>' + tr('Number') + '</h3><p class="note">' + tr('0 to 99, on both doors and the roof. It costs nothing.') + '</p><div class="stepper">' + UI.btn('livStep', '', { arg: -1, glyph: 'minus', title: tr('One less') }) + '<input id="livNum" type="text" inputmode="numeric" maxlength="2" autocomplete="off" value="' + (L.num ? L.num.n : '') + '" placeholder="–" aria-label="' + tr('Number') + '">' + UI.btn('livStep', '', { arg: 1, glyph: 'plus', title: tr('One more') }) + '</div><p class="cap">' + tr('Colour') + '</p>' + swatches(L.num ? L.num.c : LIVERY.colours[0]), L.num ? UI.btn('livOff', tr('No number'), { cls: 'plain', glyph: 'close' }) : ''];
    if (sel === 'plate') return ['<h3>' + tr('Name plate') + '</h3><p class="note">' + tr('Up to {n} letters, front and rear. It costs nothing and stays in this browser.', { n: LIVERY.letters }) + '</p><input id="livPlate" type="text" maxlength="' + LIVERY.letters + '" autocomplete="off" spellcheck="false" value="' + esc(L.plate || '') + '" placeholder="' + tr('Your name') + '" aria-label="' + tr('Name plate') + '">' + (CAR_SHAPES[Career.car(Save.data).car].spare ? '<p class="note">' + tr('This car carries its spare wheel at the back: only a front plate') + '</p>' : ''), L.plate ? UI.btn('livOff', tr('The plain plate'), { cls: 'plain', glyph: 'close' }) : ''];
    const s = S[sel], now = trial || (s && s.id), can = now ? Livery.can(Save.data, now) : null, D = now && STICKERS[now], names = [tr('Small'), tr('Normal'), tr('Large')];
    const grid = '<div class="stickers">' + STICKER_IDS.map((id) => { const shut = !own(id); return '<button type="button" class="stick' + (id === now ? ' on' : '') + (shut ? ' shut' : '') + '" data-act="livPick" data-arg="' + id + '" title="' + esc(tr(STICKERS[id].name)) + '" aria-label="' + esc(tr(STICKERS[id].name)) + '">' + Stickers.svg(id, s && !trial && id === s.id ? s.c : null, 44) + (shut && !STICKERS[id].price ? Glyph.svg('lock', 14) : shut ? '<small>' + STICKERS[id].price + '</small>' : '') + '</button>'; }).join('') + '</div>';
    const words = '<h3>' + (D ? tr(D.name) : tr('Choose a sticker')) + '</h3>' + (D ? '<p class="note' + (own(now) ? ' good' : '') + '">' + story(now) + '</p>' : '<p class="note">' + tr('They are only for the eye: no sticker makes a car faster') + '</p>');
    if (s && !trial) return [words + UI.seg('livPlace', LIVERY.places.map((p) => [p, PLACES()[p]]), s.at, tr('Place')) + UI.seg('livSize', names.map((n, i) => [i, n]), s.s, tr('Size')) + swatches(s.c, D.colour) + grid, UI.btn('livOff', tr('Take it off'), { cls: 'plain', glyph: 'close' })];
    return [words + grid, !now ? '' : can.ok ? UI.btn('livBuy', tr('Buy') + ' · ' + UI.credits(can.price), { cls: 'go big wide', spend: true, glyph: 'box' }) : Words.refusal(can)];
  }
  // a copy of the car with the sticker that is only looked at
  function tried(b) { if (!trial) return b; const c = JSON.parse(JSON.stringify(b)), L = c.look.stickers || (c.look.stickers = []), was = L[sel]; L[Math.min(sel, L.length)] = { id: trial, at: was ? was.at : place(), c: null, s: was ? was.s : 1 }; return c; }
  // a new one goes where the fewest are
  const place = () => { const n = (p) => mine().filter((s) => s.at === p).length; return LIVERY.places.reduce((a, p) => (n(p) < n(a) ? p : a)); };
  function putOn(id) { const S = mine(), s = S[sel]; if (s) { s.id = id; s.c = null; } else if (S.length < LIVERY.most) { S.push({ id, at: place(), c: null, s: 1 }); sel = S.length - 1; } trial = null; }
  // every press changes the car itself; done() writes and draws it (ui/garage.js)
  const acts = (done) => ({
    liv(a) { open(/^\d$/.test(a) ? +a : a); done(false); },
    livStep(d) { const L = look(); L.num = L.num ? { n: (L.num.n + +d + 100) % 100, c: L.num.c } : { n: 7, c: LIVERY.colours[0] }; done(true); },
    livColour(h) { const L = look(); if (sel === 'num') L.num = { n: L.num ? L.num.n : 7, c: h }; else if (mine()[sel]) mine()[sel].c = h || null; done(true); },
    livOff() { const L = look(); if (sel === 'num') L.num = null; else if (sel === 'plate') L.plate = ''; else { mine().splice(sel, 1); sel = Math.max(0, Math.min(sel, mine().length - 1)); } done(true); },
    livPick(id) { if (own(id)) { putOn(id); done(true); } else { trial = id; done(false); } },
    livPlace(p) { mine()[sel].at = p; done(true); }, livSize(s) { mine()[sel].s = +s; done(true); },
    livBuy() { const id = trial, r = Livery.buy(Save.data, id); if (!r.ok) return; Events.emit('buy', { what: 'sticker', price: r.price }); putOn(id); done(true); }
  });
  function after(root, redraw) {
    const n = root.querySelector('#livNum'), p = root.querySelector('#livPlate');
    if (n) n.addEventListener('input', () => { n.value = n.value.replace(/\D/g, ''); const L = look(); L.num = n.value === '' ? null : { n: +n.value, c: L.num ? L.num.c : LIVERY.colours[0] }; root.querySelector('.livNum').textContent = L.num ? L.num.n : '–'; redraw(); });
    if (p) p.addEventListener('input', () => { const v = Livery.plate(p.value); if (v !== p.value) p.value = v; look().plate = v; root.querySelector('.livPlate').textContent = v || '–'; redraw(); });
  }
  return { list, card, tried, acts, after, open, get part() { const s = mine()[sel]; const at = trial ? (s ? s.at : place()) : s && s.at; return sel === 'plate' ? 'front' : at === 'bonnet' ? 'bonnet' : at === 'rear' ? 'rear' : 'all'; } };
})();
