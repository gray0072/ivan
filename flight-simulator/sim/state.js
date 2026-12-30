'use strict';

// ============================================================
// Aeropilot — the state the whole simulation shares (spec/code.md):
// the run, the plane, the player's wish, everything in the air.
// ============================================================

const G = {
  mode: 'menu',            // menu | play | pause | over
  kind: 'story',           // story | endless | free
  mission: null, stepIndex: 0, step: null, s: null,
  time: 0, difficulty: 'medium', D: DIFFICULTY.medium, paid: null,
  env: 'day', score: 0, combo: 0, comboT: 0, cheated: false, crashes: 0,
  chain: 0,                // balloons popped in a row without a break
  safe: false,             // the first lesson: the last heart stays
  dropKind: null,          // what a drop would be now (Drops.aim), null: nothing
  landField: null,         // the airfield to land on now: the plane slows down near it
  show: null,              // a big moment the camera looks at (Mission.show): { kind, x, y, z, r, t, s }
  stats: null
};

const P = {
  x: 0, y: 0, z: 0, heading: 0, pitch: 0, roll: 0, speed: V_CRUISE, vy: 0,
  hp: 4, hpMax: 4, boost: 1, boosting: false, state: 'fly', t: 0,
  lock: null, cargo: null, skim: 0, wake: false, invuln: 0, fireT: 0, field: null,
  hold: false              // waits on the runway until the telegram has been read
};

const CTRL = { turn: 0, climb: 0, boost: false, fire: false, action: false };

let nextId = 1;
const targets = [], bullets = [], drops = [], shots = [], props = [];

function newStats() {
  return { damage: 0, pops: 0, shots: 0, crashes: 0, landing: null, landings: 0, coins: 0, time: 0, best: 0,
    centers: 0, blue: 0, missed: 0, chains: 0, drops: 0, bulls: 0, misses: 0, tries: 0, lead: 0, scoops: 0, pours: 0, spread: 0, caught: 0, lost: 0, gold: 0,
    alarms: 0, lamps: 0, cleanDrops: 0, crater: 0, near: 0, tricks: 0, patches: 0, bolts: 0 };
}
function clearWorld() { G.show = null; targets.length = bullets.length = drops.length = shots.length = props.length = 0; }
