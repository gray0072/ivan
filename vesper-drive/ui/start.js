'use strict';

// Vesper Drive — the first choice of a new game: one of three cars on the turntable of the garage, each with its character and the money that comes
// with it. The old game is lost only here, when a car is taken. Opened by game.js after New game; the car is shown by ui/stage.js.

(() => {
  // the first car comes in the colour it stands here; all three are free ones of PAINTS
  const PAINT = { pip: '#f4cf3a', civet: '#c01f3a', regent: '#23629e' };
  let pick = 'pip';
  const list = () => CAR_IDS.filter((id) => CARS[id].start);
  const DRIVE = () => ({ front: tr('Front-wheel drive'), rear: tr('Rear-wheel drive'), all: tr('Four-wheel drive') });
  const build = (id) => { const b = Build.default(id); b.look.paint.a = PAINT[id] || b.look.paint.a; return b; };
  function step(d) { const l = list(); pick = l[(l.indexOf(pick) + d + l.length) % l.length]; Audio.play('tick'); UI.refresh(true); }
  UI.define('start', {
    html: () => '<div class="page startPage' + (Stage.room() ? ' room' : '') + '"><div class="bar">' + UI.btn('close', '', { glyph: 'back', title: tr('Back') }) + '<h2>' + tr('Your first car') + '</h2><span class="grow"></span>' + UI.difficulty() + '</div>' +
      '<div class="work"><div class="left scroll">' + list().map((id) => {
        const C = CARS[id], b = build(id), st = Career.stats(b), on = id === pick;
        return '<button type="button" class="pickCar' + (on ? ' on' : '') + '" data-act="pick" data-arg="' + id + '" aria-pressed="' + on + '"><b>' + esc(C.name) + '</b><small>' + tr(C.kind) + ' · ' + DRIVE()[C.drive] + '</small><p>' + tr(C.text) + '</p>' +
          '<span class="nums"><span>' + Math.round(st.top) + ' ' + tr('km/h') + '</span><span>0–100: ' + Words.secs(st.t100) + '</span>' + UI.credits(CAREER.start[id]) + '</span></button>';
      }).join('') + '</div>' + Stage.html() + '</div><div class="foot"><p class="note">' + tr('The slower the car, the more money comes with it. Every car can be sold or swapped later.') + '</p><span class="grow"></span>' + UI.btn('take', tr('Take the {car}', { car: CARS[pick].name }), { cls: 'go big', def: true, glyph: 'play' }) + '</div></div>',
    after: (root) => Stage.show(root, build(pick), 'all', 18.6),
    frame: (dt) => Stage.frame(dt),
    leave: () => Stage.leave(),
    key(e) { const d = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[e.code]; if (!d || document.documentElement.classList.contains('focusing')) return false; step(d); return true; },
    acts: { pick(id) { pick = id; UI.refresh(true); }, take() { Flow.begin(pick, PAINT[pick]); } },
    back: () => Flow.toTitle()
  });
})();
