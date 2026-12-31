'use strict';

// Vesper Drive — the rules' texts turned into words on a screen: {key, params} of the career and the story, refusals with their way out,
// names of race kinds, parts and people, distances. One helper for each, so a thing has one name everywhere. Used by every screen.

const Words = (() => {
  // params of the rules are English keys, numbers or texts with params of their own
  function say(t) {
    if (!t) return '';
    const p = {};
    for (const k in t.params || {}) { const v = t.params[k]; p[k] = v && typeof v === 'object' ? say(v) : typeof v === 'string' ? tr(v) : typeof v === 'number' && v >= 1000 ? UI.count(v) : v; }
    return tr(t.key, p);
  }
  const KIND = () => ({ circuit: tr('Circuit'), sprint: tr('Sprint'), drift: tr('Drift race'), drag: tr('Drag race'), trial: tr('Time trial'), chase: tr('Chase'), duel: tr('Duel') });
  const kind = (k) => KIND()[k] || k;
  const KIND_GLYPH = { circuit: 'loop', sprint: 'next', drift: 'slide', drag: 'gas', trial: 'clock', chase: 'eye', duel: 'swords' };
  // what wins a race of this kind, in one line
  function rule(def) {
    switch (def.kind) {
      case 'circuit': return def.laps > 1 ? tr('First over the line after {n} laps', { n: def.laps }) : tr('First over the line after one lap');
      case 'sprint': return tr('First at the finish');
      case 'drift': return tr('Points for long, wide slides. A wall takes them away');
      case 'drag': return tr('Change the gears yourself, just before the red');
      case 'trial': return tr('Alone against the clock');
      case 'chase': return tr('Stay less than {n} s behind the car in front', { n: I18N.num(def.lag || RACE.chase.lag, 1) });
      default: return tr('Get {n} m ahead', { n: RACE.duel.gap });
    }
  }
  // what a need of a leader or of the Last Lap is called
  const need = (n) => ({ wins: () => tr('Wins in {district}', { district: n.district ? tr(DISTRICTS[n.district].name) : '' }), place: () => tr('Place on the Board'), build: () => tr('Strength of the car'), leaders: () => tr('District leaders beaten'), first: () => tr('Place on the Board'), percent: () => tr('Your best car is ready, %') }[n.why])();
  const needs = (list) => '<table class="tab needs">' + list.map((n) => '<tr class="' + (n.ok ? 'ok' : 'no') + '"><td>' + Glyph.svg(n.ok ? 'check' : 'close', 16) + '</td><td>' + need(n) + '</td><td class="n">' + n.have + ' / ' + n.need + '</td></tr>').join('') + '</table>';
  // the aim of the whole game with its three conditions: on the map and beside the Board, from the first hour on
  function aim(bare) {
    const s = Save.data, won = s.career.lap === 'won', g = Career.goals(s), all = g.every((x) => x.ok);
    return '<div class="aim"><h3>' + Glyph.svg('crown', 20) + tr('The Last Lap') + '</h3>' + (won ? '<p class="note good">' + tr('Won. The door of the garage stays open.') + '</p>' + (bare ? '' : UI.btn('career', tr('Your career'), { glyph: 'note' })) : '<p class="note">' + (all ? tr('The list is out, and your name is at the top.') : tr('One night a year, through the whole city. It starts for you when these three are done:')) + '</p>' + needs(g) + (all && !bare ? UI.btn('goto', tr('To the Last Lap'), { cls: 'go', arg: JSON.stringify({ to: 'lap' }), glyph: 'crown' }) : '')) + '</div>';
  }
  // the word on the button that leads to a goal
  const door = (g) => (g ? { race: tr('To a race'), job: tr('To the jobs'), leader: tr('To the leader'), garage: tr('To the garage'), map: tr('Show on the map'), board: tr('To the Board'), call: tr('To the duel'), lap: tr('To the Last Lap') }[g.to] : '') || '';
  // a refusal of the career: what is missing, and the button to the place where it is found
  function refusal(r) {
    if (!r) return '';
    const g = r.go, label = door(g);
    return '<div class="refuse">' + Glyph.svg('lock', 20) + '<p>' + esc(say(Career.say(r))) + '</p>' + (label ? UI.btn('goto', label, { arg: JSON.stringify(g) }) : '') + '</div>';
  }
  // the electric car has other words for two parts
  function part(id, carId) {
    const P = PARTS[id], e = CARS[carId].curve === 'electric' && P.electric;
    return { name: tr(e ? e.name : P.name), text: tr(e ? e.text : P.text), level: (l) => tr(e ? e.levels[l] : P.levels[l].name) };
  }
  // the goal of a car (Career.carGoal), in one line
  const carGoal = (g) => tr('{kind}: races won in it {have} of {n}', { kind: kind(g.kind), have: g.have, n: g.n });
  // seconds a lap a change of parts brings: data/laps.js, measured; null when it says nothing about it
  function lapGain(car, a, b) {
    const L = LAP_GAIN[car]; let s = 0; if (!L) return null;
    for (const p in L) for (let l = Math.min(a[p], b[p]); l < Math.max(a[p], b[p]); l++) s += L[p][l] * (b[p] > a[p] ? 1 : -1);
    return Math.abs(s) < 0.05 ? null : s;
  }
  const dist = (m) => (m >= 1000 ? I18N.num(m / 1000, 1) + ' ' + tr('km') : Math.round(m / 10) * 10 + ' ' + tr('m'));
  const secs = (s) => I18N.num(s, 1) + ' ' + tr('s');
  const face = (id) => { const k = String(id || '').split('-')[0]; return PEOPLE[k] ? k : id; };      // 'noor-adair' of the Board is 'noor' of the portraits
  const place = (n) => tr('Place {n}', { n });
  const when = (h) => ({ dawn: tr('Dawn'), day: tr('Day'), dusk: tr('Dusk'), night: tr('Night') }[Career.time(h)]);
  // hours from now as a time of the clock
  const at = (world, h) => UI.clock(world.clock.hour + h);
  return { carGoal, lapGain, need, needs, aim, say, kind, KIND_GLYPH, rule, refusal, door, part, dist, secs, face, place, when, at };
})();
