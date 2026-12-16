'use strict';

// Sky Hub — the random events of the played day and the peaks of the year (SPEC.md › Events and weather). sim/events.js
// rolls one random event a month (EVENT_CHANCE; a trouble × the difficulty's trouble) among those that may happen now —
// by the month, the country, the rank and what the airport has — weighted by `weight`, and starts it at its minute of
// the played day; the peaks raise the month's demand. Events never blame a real company: it is "the baggage system"
// that sticks, "the airport" that is attacked, "the handling contractor" whose staff strike.
// Read by sim/events.js, sim/cheats.js (Shift+E) and the screens (the name, the icon, the texts).
//
// EVENTS[id]:
//   name, icon, kind     'trouble' (bad luck: × trouble), 'good' (a little luck), 'peak' (more passengers this month)
//   weight               among the events that may happen
//   months               the months it may happen (0 = January), null = any
//   countries            the countries it may happen in, null = any
//   rank                 the lowest rank it happens at
//   needs                what the airport must have: 'flights' (a played day with flights), 'teams' (a team at level 1),
//                        'systems' (a system at level 2–3), 'snow' (a country with snow), 'bags' (a baggage hall or
//                        system), 'stand' (a stand free for an extra flight)
//   at                   [from, to] game hours it starts between
//   minutes              how long it lasts (0: the moment it happens, or until its task is done)
//   task                 the tray task it brings ('fix' the stuck belts, 'child' a lost child, 'animal' the runway)
//   text                 the banner when it happens; end — when it is over
//   demand               a peak: × the month's demand (PEAK_K)

const EVENTS = {
  strike: { name: 'Strike', icon: '✊', kind: 'trouble', weight: 1, months: null, countries: null, rank: 2, needs: 'teams',
    at: [6, 9], minutes: 0, text: 'A team walks out: its tasks come back to the tray until tonight', end: 'The strike is over' },
  handlers: { name: 'Contractor strike', icon: '✊', kind: 'trouble', weight: 0.8, months: null, countries: null, rank: 1, needs: 'flights',
    at: [6, 10], minutes: 360, text: "The handling contractor's staff strike: turnarounds are slow", end: 'The handlers are back at work' },
  flu: { name: 'Flu', icon: '🤒', kind: 'trouble', weight: 1, months: [10, 11, 0, 1, 2], countries: null, rank: 1, needs: 'flights',
    at: [5, 6], minutes: 0, text: 'Flu: many staff are off sick today', end: '' },
  power: { name: 'Power cut', icon: '⚡', kind: 'trouble', weight: 0.8, months: null, countries: null, rank: 1, needs: 'flights',
    at: [8, 18], minutes: 90, text: 'A power cut: the desks work slowly and the systems go down', end: 'The power is back' },
  update: { name: 'Failed update', icon: '💾', kind: 'trouble', weight: 0.8, months: null, countries: null, rank: 3, needs: 'systems',
    at: [5, 7], minutes: 0, text: 'A system update failed: the system is down for a while', end: '' },
  cyber: { name: 'Cyber attack', icon: '🛡️', kind: 'trouble', weight: 0.4, months: null, countries: null, rank: 4, needs: 'systems',
    at: [7, 14], minutes: 180, text: "A cyber attack on the airport's systems: everything by hand for three hours", end: 'The systems are clean and back' },
  bags: { name: 'Stuck baggage', icon: '🧳', kind: 'trouble', weight: 1, months: null, countries: null, rank: 1, needs: 'flights',
    at: [7, 16], minutes: 120, task: 'fix', text: 'The baggage belts are stuck: bags pile up', end: 'The belts run again' },
  fuel: { name: 'Fuel shortage', icon: '⛽', kind: 'trouble', weight: 0.6, months: null, countries: null, rank: 1, needs: 'flights',
    at: [6, 12], minutes: 240, text: 'A fuel shortage: the trucks wait for the tanker', end: 'The tanker is here' },
  elk: { name: 'Elk on the runway', icon: '🫎', kind: 'trouble', weight: 0.8, months: [4, 5, 6, 7, 8, 9, 10], countries: ['se', 'no', 'fi'], rank: 1,
    needs: 'flights', at: [5, 20], minutes: 0, task: 'animal', text: 'An elk on the runway: it is closed until it is chased away', end: 'The elk is back in the forest' },
  birds: { name: 'Birds', icon: '🐦', kind: 'trouble', weight: 1, months: [2, 3, 4, 8, 9, 10], countries: null, rank: 1, needs: 'flights',
    at: [6, 18], minutes: 0, task: 'animal', text: 'A flock of birds by the runway: chase them away before a strike', end: 'The birds are gone' },
  ash: { name: 'Volcanic ash', icon: '🌋', kind: 'trouble', weight: 0.15, months: null, countries: ['is'], rank: 1, needs: 'flights',
    at: [5, 10], minutes: 420, text: 'Volcanic ash in the sky: every flight waits on the ground', end: 'The ash has blown away' },
  vip: { name: 'VIP flight', icon: '⭐', kind: 'good', weight: 0.7, months: null, countries: null, rank: 2, needs: 'stand',
    at: [9, 17], minutes: 0, text: 'A VIP flight today: a handling fee and a lot of attention', end: '' },
  child: { name: 'A lost child', icon: '🧒', kind: 'good', weight: 0.7, months: null, countries: null, rank: 1, needs: 'flights',
    at: [8, 18], minutes: 0, task: 'child', text: 'A child got lost at security: call the parents', end: 'The child is back with the parents — a happy end' },
  medical: { name: 'Medical landing', icon: '🚑', kind: 'good', weight: 0.6, months: null, countries: null, rank: 1, needs: 'stand',
    at: [8, 19], minutes: 0, text: 'A medical landing: a passenger needs a hospital, the ambulance waits at a stand', end: '' },
  concert: { name: 'A big concert', icon: '🎤', kind: 'peak', weight: 0.6, months: [4, 5, 6, 7, 8], countries: null, rank: 2, needs: null,
    at: [5, 5], minutes: 0, demand: 'concert', text: 'A big concert in town: fans fly in this month', end: '' },
  sports: { name: 'A sports final', icon: '🏆', kind: 'peak', weight: 0.5, months: [4, 5, 6], countries: null, rank: 2, needs: null,
    at: [5, 5], minutes: 0, demand: 'sports', text: 'A big sports final: fans fly in this month', end: '' }
};

// the peak every year has: Christmas (December), on top of the countries' seasons (data/countries.js season)
const YEAR_PEAKS = { 11: { id: 'christmas', name: 'Christmas', icon: '🎄', demand: 'christmas', text: 'Christmas: families fly home' } };

// round 2 · T2: event chains — an event that happened (strike, handlers, vip, power, bags) leaves follow-up tasks for the director on the next
// played days (sim/events.js chains; the tray's 'chain' kind). EVENT_CHAINS[id] = { like: another chain's steps } or { steps: [{ days, at, text,
// meter, done, missed }] }: `days` the played days after the previous step (0 = the same day, `at` then minutes after it), `at` [from, to] the game
// hours of the day it comes in, `text` the tray's line, `meter` what it moves: 'airlines' (every airline's mood), 'staff' (every department's
// morale), 'passengers', 'neighbours' or 'safety' (the meters), `done` the gain when the player does it, `missed` (a negative number) when the
// duty officer does it late or the night falls first.
const EVENT_CHAINS = {
  strike: { steps: [
    { days: 1, at: [9, 12], text: 'After the strike the union asks for a word: meet its representative', meter: 'staff', done: 4, missed: -4 },
    { days: 1, at: [10, 15], text: 'Journalists ask how the airport will avoid new strikes: give them a short statement', meter: 'passengers', done: 3, missed: -3 }] },
  handlers: { like: 'strike' },
  vip: { steps: [
    { days: 0, at: [90, 90], text: 'The VIP is leaving: see the guest off at the stand', meter: 'airlines', done: 4, missed: -3 },
    { days: 1, at: [10, 14], text: "The VIP's office phones to thank the airport: arrange a photo for the local paper", meter: 'neighbours', done: 3, missed: -1 }] },
  power: { steps: [
    { days: 1, at: [8, 11], text: 'The grid company asks to inspect the backup power: let its engineers in', meter: 'safety', done: 3, missed: -3 },
    { days: 1, at: [10, 14], text: 'The airlines want to know what went wrong in the power cut: call them with the report', meter: 'airlines', done: 3, missed: -3 }] },
  bags: { steps: [
    { days: 1, at: [9, 13], text: 'Passengers whose bags were late queue at the desk: go and apologise', meter: 'passengers', done: 3, missed: -3 }] }
};
