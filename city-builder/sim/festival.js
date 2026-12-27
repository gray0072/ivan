'use strict';

// City Builder — the festivals of the hall (data/festivals.js): money into newcomers, for a while. One at a time; it goes on for
// FEST_MONTHS, then the city rests for FEST_REST, whichever it was: the cheap one now, the dear one later, or the money for the
// next title. No DOM: the hall's card asks festivalStop() and calls holdFestival(), cityDraw (sim/city.js) adds festivalDraw(),
// moneyAt festivalPays(), happinessOf festivalHappy(), monthStep calls festivalMonth(). Which one is a decision: newcomers (a fair, a
// concert, City Day), money (the Inventors' Show) or happiness (the Games). Events: 'festival' { kind, b }, 'festivalOver' { kind, b, came, earned, gone }.
//
// city.festival = the last one, or nothing: { kind (id), b (id of the building it is held at), from (the month it began), came (the
//   newcomers it brought), earned ($ it brought, or absent), over (it has ended) }
//
// Not an endless button, and no way round the rest: the price follows the residents; nothing is paid back, and the rest is counted
// from the day it would have ended, whatever happens to the place. A place that does not work (closed, burnt, damaged, no road)
// brings nothing while it lasts; one that is gone (sold, undone, a ruin) ends the festival. tools/festival-check.js plays the loops.

const festivalKind = (id) => FESTIVALS.find((k) => k.id === id) || null;
// the one that goes on now, or null
function festivalNow() { const f = city.festival; return f && !f.over && festivalKind(f.kind) ? f : null; }
function festivalPlace(f) { const b = run.byId.get(f.b); return b && !b.ruin ? b : null; }
// the month it ends, the month from which the hall may hold another one
function festivalEnd() { return city.festival.from + FEST_MONTHS; }
function festivalNext() { return city.festival ? festivalEnd() + FEST_REST : 0; }
// the kind that goes on now at a place that works, or null
function festivalOn() { const f = festivalNow(), b = f && festivalPlace(f); return b && isWorking(b) ? festivalKind(f.kind) : null; }
// the newcomers a month it brings now (cityDraw), the $ a month (moneyAt), the points of happiness for every home (recount)
function festivalDraw() { const k = festivalOn(); return k ? k.draw : 0; }
function festivalPays(k = festivalOn()) { return k && k.pays ? Math.round(city.stats.population * k.pays) : 0; }
function festivalHappy() { const k = festivalOn(); return (k && k.happy) || 0; }

// $ for one today: two figures, so that it does not change every month
function festivalPrice(k) {
  const v = Math.max(k.min, city.stats.population * k.each), step = Math.pow(10, Math.floor(Math.log10(v)) - 1);
  return Math.round(v / step) * step;
}
// the working building it would be held at: of several kinds the one after the last festival's, so each has its day; or null
function festivalAt(k) {
  const list = k.at.map(standing).filter((b) => b && isWorking(b) && (b.up || 0) >= (k.up || 0));
  const last = city.festival ? list.findIndex((b) => b.id === city.festival.b) : -1;
  return list[(last + 1) % Math.max(1, list.length)] || null;
}
function hallWorks() { const h = standing('hall'); return !!h && isWorking(h); }
// why it cannot begin now: '' (it can), 'hall', 'now' (one goes on), 'rest', 'flood', 'place' (nothing to hold it at), 'money'
function festivalStop(k) {
  if (!hallWorks()) return 'hall';
  if (festivalNow()) return 'now';
  if (city.month < festivalNext()) return 'rest';
  if (city.flood) return 'flood';
  if (!festivalAt(k)) return 'place';
  return city.money < festivalPrice(k) ? 'money' : '';
}
// the one that brings the most newcomers of those that could begin today, or null (the People card tells of it)
function festivalReady() { return FESTIVALS.reduce((best, k) => (k.draw > (best ? best.draw : 0) && !festivalStop(k) ? k : best), null); }

function holdFestival(id) {
  const k = festivalKind(id);
  if (!k || festivalStop(k)) return false;
  const b = festivalAt(k);
  city.money -= festivalPrice(k);
  city.festival = { kind: k.id, b: b.id, from: city.month, came: 0 };
  if (k.happy) run.happyDirty = true; else run.statsDirty = true;
  GameEvents.emit('festival', { kind: k, b });
  return true;
}

// at every month's end, after the newcomers have moved in: `brought` of them came for the festival
function festivalMonth(brought) {
  const f = festivalNow();
  if (!f) return;
  const b = festivalPlace(f);
  const k = festivalKind(f.kind);
  f.came += Math.max(0, brought - city.stats.turnedAway);       // who found no home drove on
  if (k.pays) f.earned = (f.earned || 0) + city.stats.earnFestival;
  if (b && city.month < festivalEnd()) return;
  f.over = true;
  if (k.happy) run.happyDirty = true; else run.statsDirty = true;
  GameEvents.emit('festivalOver', { kind: k, b, came: f.came, earned: f.earned || 0, gone: !b });
}
