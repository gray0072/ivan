'use strict';

// Vesper Drive — the first choice of a new game: one of three cars, each with its picture, its character and the money that comes with it.
// The old game is lost only here, when a car is taken. Opened by game.js after New game.

(() => {
  let pick = 'pip';
  const list = () => CAR_IDS.filter((id) => CARS[id].start);
  const DRIVE = () => ({ front: tr('Front-wheel drive'), rear: tr('Rear-wheel drive'), all: tr('Four-wheel drive') });
  UI.define('start', {
    html: () => '<div class="page startPage"><div class="bar">' + UI.btn('close', '', { glyph: 'back', title: tr('Back') }) + '<h2>' + tr('Your first car') + '</h2><span class="grow"></span>' + UI.difficulty() + '</div>' +
      '<div class="three">' + list().map((id) => {
        const C = CARS[id], b = Build.default(id), st = Career.stats(b), on = id === pick;
        b.look.paint.a = { pip: '#f4cf3a', civet: '#c01f3a', regent: '#23629e' }[id] || b.look.paint.a;
        return '<button type="button" class="pickCar' + (on ? ' on' : '') + '" data-act="pick" data-arg="' + id + '" aria-pressed="' + on + '">' + CarArt.html(b) + '<b>' + esc(C.name) + '</b><small>' + tr(C.kind) + ' · ' + DRIVE()[C.drive] + '</small><p>' + tr(C.text) + '</p>' +
          '<span class="nums"><span>' + Math.round(st.top) + ' ' + tr('km/h') + '</span><span>0–100: ' + Words.secs(st.t100) + '</span>' + UI.credits(CAREER.start[id]) + '</span></button>';
      }).join('') + '</div><div class="foot"><p class="note">' + tr('The slower the car, the more money comes with it. Every car can be sold or swapped later.') + '</p><span class="grow"></span>' + UI.btn('take', tr('Take the {car}', { car: CARS[pick].name }), { cls: 'go big', def: true, glyph: 'play' }) + '</div></div>',
    after: (root) => CarArt.fill(root),
    acts: { pick(id) { pick = id; UI.refresh(true); }, take() { Flow.begin(pick); } },
    back: () => Flow.toTitle()
  });
})();
