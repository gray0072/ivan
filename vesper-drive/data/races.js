'use strict';

// Vesper Drive — the races of the city. Used by sim/race.js (the line, the field, the rules), the map and the race cards.
// gates: crossings by their node id (docs/loops.txt has good rounds; tools/city-map.js shows them) or points [x, z] or [x, z, 'line']; the line runs
//   from gate to gate the quickest way and uses no road twice, everything beside it is closed by barriers.
// laps: > 0 a closed round, 0 an open road · night: true / false = only then, null = any time · rating: cars it is meant for
// halo: the motorway may be used · tide: only while the Low Road is open · count: cars, when not RACE.field[kind]
// par: [gold, silver, bronze], seconds of a trial (a bot of skill 0.9, 0.6, 0.3 in a car of the middle rating) or points of a drift (a bot makes the bronze) · prize: credits for the first · rep: points for the Board
// Names are English keys for tr(). Check: node tools/races-check.js (--race <id> for one with a log).
const RACES = [
  // ---------- Glass Quarter: wide grid, right angles, tunnels, cold light ----------
  { id: 'glass-paper-round', name: 'Paper Park Round', kind: 'circuit', district: 'glass', gates: ['glass:0,3', 'glass:5,6', 'glass:4,2'], laps: 2, night: true, rating: [150, 420], prize: 900, rep: 10 },
  { id: 'glass-night-shift', name: 'Night Shift', kind: 'circuit', district: 'glass', gates: ['glass:3,2', 'glass:1,1', 'glass:4,7', 'glass:5,5'], laps: 2, night: true, rating: [300, 620], prize: 1700, rep: 16 },
  { id: 'glass-cold-neon', name: 'Cold Neon', kind: 'circuit', district: 'glass', gates: ['glass:0,1', 'glass:0,4', 'glass:7,5'], laps: 2, night: true, rating: [480, 1000], prize: 3200, rep: 26 },
  { id: 'glass-crosstown', name: 'Crosstown Current', kind: 'sprint', district: 'glass', gates: ['glass:0,0', 'glass:3,3', 'crescent+prism-south', 'amber-mile+prism-south'], laps: 0, night: true, rating: [250, 600], prize: 1300, rep: 14 },
  { id: 'glass-lift', name: 'Express Lift', kind: 'sprint', district: 'glass', gates: ['crescent+estuary', 'crescent+oval-road', 'glass:7,3', 'glass:7,0', 'crown+millrace'], laps: 0, night: true, rating: [420, 900], prize: 2300, rep: 20 },
  { id: 'glass-mirror-slide', name: 'Mirror Slide', kind: 'drift', district: 'glass', gates: ['glass:3,2', 'glass:1,1', 'glass:4,7', 'glass:5,5'], laps: 1, night: true, rating: [200, 700], par: [3600, 2200, 1000], prize: 1400, rep: 14 },
  { id: 'glass-signal-drag', name: 'Signal to Signal', kind: 'drag', district: 'glass', gates: ['glass:0,3', 'glass:7,3', 'foundry+halo-in.foundry.off'], laps: 0, night: true, rating: [300, 1000], prize: 1500, rep: 12 },
  // ---------- Old Vesper: cobbles, narrow lanes, 90° corners ----------
  { id: 'old-lamplighter', name: 'Lamplighter Round', kind: 'circuit', district: 'old', gates: ['old:0,0', 'old:1,4', 'old:2,6'], laps: 2, night: true, rating: [150, 420], prize: 850, rep: 10 },
  { id: 'old-needle-thread', name: 'Needle and Thread', kind: 'circuit', district: 'old', gates: ['old:2,3', 'old:1,5', 'old:8,3', 'old:8,1'], laps: 1, night: true, rating: [280, 640], prize: 1800, rep: 17 },
  { id: 'old-bell-to-bell', name: 'Bell to Bell', kind: 'circuit', district: 'old', gates: ['old:4,8', 'old:8,4', 'old:7,1'], laps: 2, night: null, rating: [420, 900], prize: 2600, rep: 22 },
  { id: 'old-baker-run', name: 'The Baker’s Run', kind: 'sprint', district: 'old', gates: ['old:0,8', 'old:4,5', 'old:9,2', 'glass:0,1', 'glass:3,0'], laps: 0, night: false, rating: [150, 480], prize: 800, rep: 9 },
  { id: 'old-seven-corners', name: 'Seven Corners', kind: 'drift', district: 'old', gates: ['old:2,0', 'old:1,2', 'old:3,3', 'old:8,8'], laps: 1, night: true, rating: [200, 700], par: [2400, 1500, 650], prize: 1300, rep: 14 },
  { id: 'old-clockwork', name: 'Clockwork', kind: 'trial', district: 'old', gates: ['old:3,1', 'old:1,3', 'old:1,6', 'old:4,6', 'old:9,4'], laps: 1, night: false, rating: [200, 700], par: [174, 184, 196], prize: 1000, rep: 9 },
  { id: 'old-quill-tail', name: 'Follow the Quill', kind: 'chase', district: 'old', gates: ['old:2,5', 'garage-bridge+viggo-quay', 'old:7,6'], laps: 1, night: true, rating: [300, 800], prize: 1900, rep: 18 },
  // ---------- Tern Harbour: wet concrete, open yards, the bay ----------
  { id: 'harbour-crane-way', name: 'Under the Cranes', kind: 'circuit', district: 'harbour', gates: ['harbour:1,0', 'harbour:0,2', 'harbour:4,0'], laps: 2, night: true, rating: [150, 480], prize: 950, rep: 10 },
  { id: 'harbour-night-cargo', name: 'Night Cargo', kind: 'circuit', district: 'harbour', gates: ['harbour:2,0', 'harbour:1,1', 'harbour:2,2', 'harbour:4,2'], laps: 2, night: true, rating: [350, 760], prize: 2100, rep: 19 },
  { id: 'harbour-salt-wind', name: 'Salt Wind', kind: 'sprint', district: 'harbour', gates: ['harbour:2,2', 'harbour:0,1', 'abbey+salt', 'millrace+salt'], laps: 0, night: null, rating: [300, 800], prize: 1700, rep: 16 },
  { id: 'harbour-low-water', name: 'Low Water', kind: 'sprint', district: 'harbour', gates: ['harbour:0,0', 'harbour:3,2', 'amber-mile+estuary', 'amber-mile+pier'], laps: 0, night: null, tide: true, rating: [350, 900], prize: 2600, rep: 24 },
  { id: 'harbour-sideways', name: 'Always Sideways', kind: 'drift', district: 'harbour', gates: ['harbour:1,0', 'harbour:1,1', 'harbour:2,2', 'harbour:3,2', 'harbour:4,1'], laps: 2, night: true, rating: [200, 900], par: [4800, 3000, 1300], prize: 1800, rep: 18 },
  { id: 'harbour-first-tide', name: 'Before the First Tide', kind: 'trial', district: 'harbour', gates: ['harbour:2,0', 'harbour:0,1', 'harbour:4,2', 'harbour:4,1', 'halo-in.tern.off+halo-in.tern.on'], laps: 1, night: false, rating: [150, 700], par: [171, 180, 190], prize: 900, rep: 8 },
  { id: 'harbour-rope-tail', name: 'Rope’s End', kind: 'chase', district: 'harbour', gates: ['harbour:0,0', 'harbour:1,1', 'harbour:0,2', 'harbour:4,0'], laps: 1, night: true, rating: [300, 900], prize: 2000, rep: 18 },
  { id: 'harbour-salt-flat', name: 'Salt Flat', kind: 'drag', district: 'harbour', gates: ['harbour:0,1', 'abbey+salt'], laps: 0, night: false, rating: [150, 700], prize: 1000, rep: 9 },
  // ---------- Lantern Hills: hairpins, climbs, long ways down ----------
  { id: 'hills-lantern-up', name: 'Lantern Climb', kind: 'sprint', district: 'hills', gates: ['heron-meadow+millrace', 'lantern-climb+millrace', 'lantern-climb+pinewind', 'pinewind+viaduct'], laps: 0, night: null, rating: [250, 700], prize: 1600, rep: 16 },
  { id: 'hills-cold-brakes', name: 'Cold Brakes', kind: 'sprint', district: 'hills', gates: ['pinewind+viaduct', 'pinewind+quarry-road', 'fernside+pinewind', 'crown+millrace', 'glass:7,0'], laps: 0, night: true, rating: [400, 1000], prize: 2500, rep: 22 },
  { id: 'hills-cedar-ring', name: 'Cedar Ring', kind: 'circuit', district: 'hills', gates: ['millrace+salt', 'cedar+heron-meadow', 'cedar+viaduct'], laps: 1, night: null, rating: [250, 640], prize: 1700, rep: 16 },
  { id: 'hills-summit-loop', name: 'Summit Loop', kind: 'circuit', district: 'hills', gates: ['lantern-climb+pinewind', 'lantern-climb+millrace', 'fernside+pinewind'], laps: 1, night: true, rating: [450, 1000], prize: 2800, rep: 24 },
  { id: 'hills-seventeen', name: 'Hairpin Alphabet', kind: 'drift', district: 'hills', gates: ['lantern-climb+pinewind', 'fernside+lantern-climb', 'lantern-climb+weir-track', 'lantern-climb+millrace'], laps: 0, night: true, rating: [250, 900], par: [2800, 1700, 750], prize: 1900, rep: 20 },
  { id: 'hills-dawn-patrol', name: 'Dawn Patrol', kind: 'trial', district: 'hills', gates: ['cedar-link+viaduct', 'cedar+millrace', 'lantern-climb+millrace'], laps: 1, night: false, rating: [200, 800], par: [163, 173, 185], prize: 1000, rep: 9 },
  { id: 'hills-red-lamps', name: 'Two Red Lamps', kind: 'chase', district: 'hills', gates: ['pinewind+viaduct', 'cedar-link+viaduct', 'millrace+salt', 'cedar+millrace'], laps: 0, night: true, rating: [350, 1000], prize: 2200, rep: 20 },
  // ---------- Ironworks: gravel, halls, jumps, the oval ----------
  { id: 'iron-first-heat', name: 'First Heat', kind: 'circuit', district: 'iron', gates: ['iron:1,2', 'iron:2,4', 'iron:4,3'], laps: 2, night: true, rating: [150, 480], prize: 950, rep: 10 },
  { id: 'iron-three-halls', name: 'Three Halls', kind: 'circuit', district: 'iron', gates: ['iron:1,1', 'iron:2,2', 'iron:2,3', 'iron:3,4', 'iron:4,2', 'iron:3,1'], laps: 2, night: true, rating: [320, 760], prize: 2000, rep: 19 },
  { id: 'iron-oval-hour', name: 'Oval Hour', kind: 'circuit', district: 'iron', gates: ['infield+oval', 'oval+oval-back', 'infield+oval~2', 'oval+oval-gate'], laps: 4, night: null, rating: [450, 1000], prize: 2700, rep: 22 },
  { id: 'iron-dust-and-ore', name: 'Dust and Ore', kind: 'circuit', district: 'iron', gates: ['millrace+quarry-road', 'iron:1,2', 'iron:3,0'], laps: 1, night: false, rating: [200, 640], prize: 1500, rep: 15 },
  { id: 'iron-hammerfall', name: 'Hammerfall', kind: 'sprint', district: 'iron', gates: ['iron:4,0', 'iron:3,1', 'iron:4,2', 'iron:2,2', 'iron:0,2', 'iron:0,4', 'kiln-south+oval-gate', 'amber-mile+kiln-south'], laps: 0, night: true, rating: [350, 900], prize: 2200, rep: 20 },
  { id: 'iron-foundry-drag', name: 'White Iron', kind: 'drag', district: 'iron', gates: ['iron:4,2', 'iron:0,2', 'foundry+halo-in.foundry.off'], laps: 0, night: null, rating: [250, 1000], prize: 1400, rep: 12 },
  { id: 'iron-pit-clock', name: 'Pit Clock', kind: 'trial', district: 'iron', gates: ['pit-spiral+quarry-road', 'pit-floor+pit-spiral', 'haul+pit-floor', 'iron:4,0', 'iron:2,0'], laps: 0, night: false, rating: [150, 700], par: [86, 92, 98], prize: 1000, rep: 10 },
  // ---------- Amber Coast: fast bends, the Mile ----------
  { id: 'coast-parasol', name: 'Parasol Round', kind: 'circuit', district: 'coast', gates: ['palm+shell', 'amber-mile+gull', 'lido+palm'], laps: 2, night: null, rating: [150, 480], prize: 950, rep: 10 },
  { id: 'coast-hotel-row', name: 'Hotel Row', kind: 'circuit', district: 'coast', gates: ['palm+prism-south', 'amber-mile+gull', 'lido+palm'], laps: 2, night: true, rating: [400, 1000], prize: 2900, rep: 24 },
  { id: 'coast-dune-line', name: 'Dune Line', kind: 'sprint', district: 'coast', gates: ['amber-mile+lido', 'dune+palm', 'dune+oval-back', 'iron:4,2'], laps: 0, night: null, rating: [250, 760], prize: 1500, rep: 15 },
  { id: 'coast-mile-drag', name: 'The Mile', kind: 'drag', district: 'coast', gates: ['amber-mile+estuary', 'amber-mile+kiln-south'], laps: 0, night: true, rating: [250, 1000], prize: 1600, rep: 14 },
  { id: 'coast-postcard', name: 'Postcard', kind: 'trial', district: 'coast', gates: ['kiln-south+palm', 'amber-mile+shell', 'amber-mile+kiln-south', 'gull+palm'], laps: 1, night: false, rating: [150, 760], par: [67, 71, 75], prize: 900, rep: 8 },
  { id: 'coast-top-speed', name: 'Only Top Speed', kind: 'chase', district: 'coast', gates: ['amber-mile+estuary', 'amber-mile+shell', 'amber-mile+lido', 'kiln-south+palm'], laps: 1, night: true, rating: [400, 1000], prize: 2400, rep: 21 },
  { id: 'coast-late-ferry', name: 'The Late Ferry', kind: 'duel', district: 'coast', gates: ['palm+prism-south', 'dune+palm', 'amber-mile+gull', 'amber-mile+prism-south'], laps: 1, night: true, rating: [300, 1000], prize: 2000, rep: 20 },
  // ---------- the Halo, round the whole city ----------
  { id: 'halo-half-moon', name: 'Half Moon', kind: 'sprint', district: 'glass', gates: [[-1700, -500, 'halo-out'], [250, -592, 'halo-out'], [1010, 100, 'halo-out'], [600, 1030, 'halo-out']], laps: 0, night: true, halo: true, rating: [550, 1000], prize: 3400, rep: 28 },
  { id: 'halo-ring-duel', name: 'Ring Duel', kind: 'duel', district: 'old', gates: [[-1250, -640, 'halo-out'], [790, -640, 'halo-out'], [830, 965, 'halo-out'], [-880, 890, 'halo-out'], [-1940, 0, 'halo-out']], laps: 1, night: true, halo: true, rating: [450, 1000], prize: 2600, rep: 25 },
];
