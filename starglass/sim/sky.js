'use strict';

// Starglass — the phases of the sky: seven of a mission repeat (its first days may have their own on a difficulty: `skyFirst`), a Sky Dial
// may move one day (Castles.turnDial). Used by movement, sight, battles and the strip of the HUD.

const PHASES = {
  dawn:    { name: 'Dawn',    text: 'Movement +10 %; your side has +1 spirit' },
  noon:    { name: 'Noon',    text: 'Sight +1; shooters +10 %' },
  eclipse: { name: 'Eclipse', text: 'Sight −2; the Regency hits 10 % harder' }
};
const PHASE_RING = ['dawn', 'noon', 'eclipse'];

const Sky = {
  phase(day = G.day) {
    if (G.dial && G.dial[day]) return G.dial[day];
    const M = MISSIONS[G.mission], sky = M.sky || PHASE_RING, p = ((M.skyFirst || {})[G.difficulty] || [])[day - 1] || sky[(day - 1) % sky.length];
    return PHASES[p] ? p : 'dawn';
  },
  strip(days = 7) { return Array.from({ length: days }, (_, i) => ({ day: G.day + i, phase: this.phase(G.day + i) })); },
  // step = 1 or -1 along the ring; for tomorrow
  shift(step) {
    const day = G.day + 1, at = PHASE_RING.indexOf(this.phase(day));
    G.dial = G.dial || {};
    for (const d in G.dial) if (+d < G.day) delete G.dial[d];
    return (G.dial[day] = PHASE_RING[(at + step + 3) % 3]);
  },
  sight() { const p = this.phase(); return p === 'noon' ? SIGHT.noon : p === 'eclipse' ? SIGHT.eclipse : 0; },
  oil() { return this.phase() === 'dawn' ? OIL_DAWN : 1; }
};
