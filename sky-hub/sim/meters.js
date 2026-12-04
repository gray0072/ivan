'use strict';

// Sky Hub — the meters (SPEC.md › Шкалы), game.meters 0..100: Airlines — the moods of the airlines flying here,
// weighted by their flights; Passengers — 1–5 stars from each departure: its queues, the walk (a remote stand and the
// bus), lost bags, the delay, the wait at the baggage claim of its arrivals, the shops (the kids' favourites), as an
// average that moves a little with every flight (METER_EMA). Staff (session 3) is the departments' morale weighted by
// their jobs (sim/people.js updateMeter; its start value until the first team); people let go push Neighbours down
// (sim/people.js laidOff). Neighbours and Safety otherwise keep their start values until session 4, Green from rank 4. A departure also moves its
// airline's mood (sim/airlines.js month() moves it again at the night by the month's efficiency). Used by
// sim/flights.js, sim/airlines.js, sim/market.js (attractiveness), sim/month.js and the HUD.

const METERS_START = { airlines: 60, passengers: 60, neighbours: 70, staff: 70, safety: 80, green: null };

const Meters = {
  // a meter 0..100 → stars 1..5 in halves
  stars(v) { return clamp(Math.round((1 + 4 * clamp(v, 0, 100) / 100) * 2) / 2, 1, 5); },
  // the Airlines meter: their moods weighted by their flights (unchanged with no airline)
  updateAirlines() {
    const ids = Object.keys(game.airlines);
    let w = 0, s = 0;
    for (const id of ids) { const al = game.airlines[id]; w += Math.max(1, al.flights); s += al.mood * Math.max(1, al.flights); }
    if (w) game.meters.airlines = Math.round(s / w * 10) / 10;
  },
  // what a departure's passengers think of it, 0..100
  flightScore(f) {
    let p = 85;
    const wait = f.checked > 0 ? f.waitSum / f.checked : 0;
    p -= Math.max(0, wait - QUEUE_OK_MIN) * 1.5;
    const st = Stands.get(f.standWas || f.stand);
    if (st && !st.contact) p -= REMOTE_WALK;
    if (f.lostBags) p -= LOST_BAG_PAX * Math.min(3, f.lostBags / 5 + 1);
    p -= Math.max(0, f.delay - ONTIME_MIN) * 0.4;
    if (f.arrWait && f.paxArr) p -= Math.max(0, f.arrWait / f.paxArr - 15) * 0.8;
    if (f.missed) p -= Math.min(20, f.missed);
    const b = f.term && run.byId.get(f.term);
    if (b) p += Math.min(6, Terminal.kidsBonus(b) * 1.5) + Math.min(6, (Terminal.spendK(b, f) / TERMINAL_KINDS[b.kind].shops - 1) * 2);
    return clamp(p, 0, 100);
  },
  // a flight left: the Passengers meter and its airline's mood
  departed(f) {
    const m = game.meters;
    if (!f.cargo && !f.biz && f.checked > 0) {
      const s = this.flightScore(f);
      m.passengers = clamp(m.passengers + (s - m.passengers) * METER_EMA.passengers, 0, 100);
    }
    const al = game.airlines[f.al];
    if (!al) return;
    let target = 85 - Math.max(0, f.adelay - ONTIME_MIN) * 0.8;
    const tp = Airlines.temper(f.al);
    if (al.fallback) target -= MOOD_FALLBACK;
    const st = Stands.get(f.standWas || f.stand);
    if (tp.contact && st && !st.contact) target -= MOOD_CONTACT;
    if (f.lostBags) target -= 5;
    al.mood = clamp(al.mood + (target - al.mood) * METER_EMA.airlines / Math.max(0.5, tp.patience), 0, 100);
  },
  // a flight lost (diverted, cancelled): its airline is unhappy, its passengers too
  lost(f) {
    const al = game.airlines[f.al];
    if (al && f.why !== 'night') al.mood = clamp(al.mood - 6 / Math.max(0.5, Airlines.temper(f.al).patience), 0, 100);
    if (!f.cargo && !f.biz) game.meters.passengers = clamp(game.meters.passengers - 1.5, 0, 100);
  },
  // the night: the Airlines meter from the moods; → the change of each meter this month (for the night report)
  month(before) {
    this.updateAirlines();
    const out = {};
    for (const k of Object.keys(game.meters)) {
      const v = game.meters[k];
      if (v === null) continue;
      out[k] = { value: Math.round(v), change: Math.round(v - (before && before[k] !== undefined && before[k] !== null ? before[k] : v)), stars: this.stars(v) };
    }
    return out;
  }
};
