'use strict';

// Vesper Drive — the big moments that are more than a talk: the ending, a film of about a minute on Heron Quay drawn in the real city (the stage is
// render/story3d.js, the words data/story.js), the figures of a whole career, and the card of a hidden thing that was found.
//   Film.ending(lines, then) · Film.look(dt) → true while the film holds the camera · Film.found(what, then) · screen 'career'
// Every caption can be skipped one by one or all at once. Used by ui/guide.js, game.js and ui/board.js.

const Film = (() => {
  let run = null;
  // the story's own lines with the shot each is drawn with, and between them what became of everybody
  function script(lines) {
    const L = lines.slice(), own = (i, shot) => (L[i] ? [{ shot, line: L[i] }] : []), who = FATES.map(([shot, text]) => ({ shot, line: { who: null, name: null, text } }));
    return [...own(0, 'quay'), ...own(1, 'ferry'), ...who, ...own(2, 'mira'), ...own(3, 'door'), ...own(4, 'end')];
  }
  function ending(lines, then) {
    const world = Flow.world; let stage = null;
    try { stage = typeof Scene !== 'undefined' && Scene.renderer && !Scene.lost && StoryView.quay(world, Save.data); } catch (e) { console.error('the ending: ' + e.message); }
    const done = () => { stop(); Flow.eye(); career(then); };
    if (!stage) { Dialog.talk(lines, () => career(then)); return; }
    const clock = world.clock; if (clock.hour < 6.8 || clock.hour > 9) clock.hour = 6.8;      // the sun is up, the grass is green, and no fog hides the river
    const W = world.weather; W.kind = 'clear'; W.wet = world.env.wet = 0; W.fog = WORLD.weather.fogOf.clear;
    run = { stage, script: script(lines), i: 0, t: 0, then: done }; HUD.stop(); document.documentElement.classList.add('film'); Audio.play('ferry');
    UI.dialog({
      cls: 'film',
      html() {
        const s = run.script[run.i], l = s.line;
        return '<div class="say">' + (l.name ? '<h3>' + esc(tr(l.name)) + '</h3>' : '') + '<p>' + esc(tr(l.text, l.params)) + '</p></div><div class="row end">' + UI.btn('skip', tr('Skip'), { cls: 'plain' }) + UI.btn('next', run.i < run.script.length - 1 ? tr('Next') : tr('Go on'), { cls: 'go', def: true, glyph: 'next' }) + '</div>';
      },
      acts: { next, skip: () => { UI.closeDialog(); done(); } },
      back: next
    });
  }
  const long = (l) => Math.max(FILM.least, tr(l.text, l.params).length * FILM.letter);
  function next() { if (!run) return; if (++run.i >= run.script.length) { const d = run.then; run.i--; UI.closeDialog(); d(); return; } run.t = 0; if (run.script[run.i].shot === 'end') Audio.play('ferry'); UI.refresh(); }
  function stop() { if (!run) return; run.stage.dispose(); run = null; document.documentElement.classList.remove('film'); }
  // called once a frame before the city is drawn
  function look(dt) {
    if (!run) return false;
    const s = run.script[run.i], T = long(s.line); run.t += dt; run.stage.step(dt);
    if (run.t > T) { next(); if (!run) return false; }
    const q = run.script[run.i]; run.stage.shot(q.shot, run.t / long(q.line)); return true;
  }

  // ---------- the figures of a career ----------
  function figures() {
    const s = Save.data, R = Object.values(s.career.runs), sum = (k) => R.reduce((a, r) => a + (r[k] || 0), 0), tried = RACES.filter((r) => !r.leader), had = tried.filter((r) => s.career.runs[r.id]);
    return [
      ['clock', tr('Days in Vesper'), UI.count(s.day)], ['flag', tr('Races driven'), UI.count(sum('n'))], ['crown', tr('Races won'), UI.count(sum('wins'))], ['map', tr('Different races of the city'), had.length + ' / ' + tried.length],
      ['swords', tr('District leaders beaten'), Career.leaders(s) + ' / ' + LEADER_IDS.length], ['board', tr('Place on the Board'), String(Career.place(s))], ['home', tr('Cars in the garage'), String(s.cars.length)], ['star', tr('Goals of cars reached'), CAR_IDS.filter((id) => Career.carGoal(s, id).done).length + ' / ' + CAR_IDS.length],
      ['wrench', tr('Viggo’s parts found'), s.story.finds.length + ' / ' + FINDS.length], ['note', tr('Viggo’s tapes found'), s.story.tapes.length + ' / ' + TAPES.length], ['pen', tr('Streets with your name'), String((s.routes || []).filter((r) => r.wins >= CAREER.route.wins).length)]
    ];
  }
  let after = null;
  function career(then) { after = then; Flow.open('career', { end: true }); }
  UI.define('career', {
    html(data) {
      const b = Career.car(Save.data), end = data && data.end;
      return '<div class="page careerPage"><div class="bar">' + (end ? '' : UI.btn('close', '', { glyph: 'back', title: tr('Back') })) + '<div class="ttl"><h2>' + tr('Your career') + '</h2><small>' + (Save.data.career.lap === 'won' ? tr('Winner of the Last Lap') : tr('You are at place {n} of 100', { n: Career.place(Save.data) })) + '</small></div></div>' +
        '<div class="cols"><div class="col scroll"><table class="tab figures">' + figures().map(([g, t, v]) => '<tr><td>' + Glyph.svg(g, 18) + '</td><td>' + t + '</td><td class="n">' + v + '</td></tr>').join('') + '</table></div><div class="col scroll">' + CarArt.html(b) + '<h3>' + esc(CARS[b.car].name) + ' · ' + tr('Strength') + ' ' + Career.rating(b) + '</h3>' + (end ? '<p class="lead">' + tr('The roads are open again, and the whole city is yours: races, riddles, your own streets.') + '</p>' : '') + '</div></div>' +
        '<div class="foot"><span class="grow"></span>' + UI.btn('close', end ? tr('Drive on') : tr('Back'), { cls: 'go big', def: true, glyph: 'next' }) + '</div></div>';
    },
    after(root) { CarArt.fill(root); },
    back() { const t = after; after = null; if (t) { UI.close(); t(); } else Flow.back(); }
  });

  // ---------- a hidden thing is found ----------
  function found(f, then) {
    const it = Career.item(f.id), all = Career.findsOpen(Save.data).length, on = () => { UI.closeDialog(); then(); };
    UI.dialog({
      cls: 'foundCard',
      html: () => '<div class="treasure">' + Glyph.svg(f.part ? 'wrench' : 'note', 64) + '</div><div class="say"><small>' + (f.part ? tr('You have found a part of the Halcyon!') : tr('You have found one of Viggo’s tapes!')) + '</small><h3>' + esc(tr(it.name)) + '</h3>' +
        '<p class="pegs">' + Array.from({ length: f.of }, (x, i) => '<i class="' + (i < f.count ? 'on' : '') + '"></i>').join('') + '<b>' + f.count + ' / ' + f.of + '</b></p>' +
        '<p>' + (f.left ? tr('Still hidden in {district}: {n}', { district: tr(DISTRICTS[it.district].name), n: f.left }) : all ? tr('Nothing more is hidden in {district} for now', { district: tr(DISTRICTS[it.district].name) }) : tr('That was the last one for now')) + '</p>' +
        '<div class="row end">' + (f.credits ? '<span class="gain">+' + UI.count(f.credits) + ' ' + tr('cr') + '</span>' : '') + '<span class="grow"></span>' + UI.btn('on', tr('Go on'), { cls: 'go', def: true, glyph: 'next' }) + '</div></div>',
      acts: { on }, back: on
    });
  }
  return { ending, look, stop, found, script, get on() { return !!run; }, get stage() { return run && run.stage; } };
})();
