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
      case 'chase': return tr('Stay within {n} m of the car in front', { n: RACE.chase.wide });
      default: return tr('Get {n} m ahead', { n: RACE.duel.gap });
    }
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
  const dist = (m) => (m >= 1000 ? I18N.num(m / 1000, 1) + ' ' + tr('km') : Math.round(m / 10) * 10 + ' ' + tr('m'));
  const secs = (s) => I18N.num(s, 1) + ' ' + tr('s');
  const face = (id) => { const k = String(id || '').split('-')[0]; return PEOPLE[k] ? k : id; };      // 'noor-adair' of the Board is 'noor' of the portraits
  const place = (n) => tr('Place {n}', { n });
  const when = (h) => ({ dawn: tr('Dawn'), day: tr('Day'), dusk: tr('Dusk'), night: tr('Night') }[Career.time(h)]);
  // hours from now as a time of the clock
  const at = (world, h) => UI.clock(world.clock.hour + h);
  return { say, kind, KIND_GLYPH, rule, refusal, door, part, dist, secs, face, place, when, at };
})();
