'use strict';

// Vesper Drive — the races of the city. Used by sim/race.js (the line, the field, the rules), the map and the race cards.
// gates: crossings by their node id (docs/loops.txt has good rounds; tools/city-map.js shows them) or points [x, z] or [x, z, 'line']; the line runs
//   from gate to gate the quickest way and uses no road twice, everything beside it is closed by barriers.
// laps: > 0 a closed round, 0 an open road · night: true / false = only then, null = any time · rating: cars it is meant for
// halo: the motorway may be used · tide: only while the Low Road is open · count: cars, when not RACE.field[kind]
// time: seconds of a bot of skill 0.6, alone, in a car of the middle rating (one heat of a drag); tools/pace.js --times measures it, races-check.js compares it
// lag: s behind the car in front that are allowed in a chase; tools/pace.js --chase shows how often bots win
// par: [gold, silver, bronze] for a car of the middle rating on Medium; the game moves them to the player's car: Career.targets.
//   trial, s: time, + 5 %, + 12 % · drift, points: 2, 1.4 and 0.9 times what a bot of skill 0.6 makes, who slides through single bends and never links them
//   (Mirror Slide 1100, Seven Corners 670, Always Sideways 1390, Hairpin Alphabet 900; since 4a the bot of a drift is slower in bends and makes a third less, the marks stayed): a person who links two or three bends has the silver
// prize, rep: factors on the money and the points of the class (CAREER.classes, CAREER.kinds), 1 = usual; a longer race has more, the Low Road and the Halo 0.15 more
// Names are English keys for tr(). Check: node tools/races-check.js (--race <id> for one with a log).
const RACES = [
  // ---------- Glass Quarter: wide grid, right angles, tunnels, cold light ----------
  { id: 'glass-paper-round', name: 'Paper Park Round', kind: 'circuit', district: 'glass', gates: ['glass:0,3', 'glass:5,6', 'glass:4,2'], laps: 2, night: true, rating: [150, 420], time: 196, prize: 1, rep: 1 },
  { id: 'glass-night-shift', name: 'Night Shift', kind: 'circuit', district: 'glass', gates: ['glass:3,2', 'glass:1,1', 'glass:4,7', 'glass:5,5'], laps: 2, night: true, rating: [300, 620], time: 227, prize: 1.05, rep: 1.05 },
  { id: 'glass-cold-neon', name: 'Cold Neon', kind: 'circuit', district: 'glass', gates: ['glass:0,1', 'glass:0,4', 'glass:7,5'], laps: 2, night: true, rating: [480, 1000], time: 216, prize: 1.05, rep: 1.05 },
  { id: 'glass-crosstown', name: 'Crosstown Current', kind: 'sprint', district: 'glass', gates: ['glass:0,0', 'glass:3,3', 'crescent+prism-south', 'amber-mile+prism-south'], laps: 0, night: true, rating: [250, 600], time: 72, prize: 0.95, rep: 0.95 },
  { id: 'glass-lift', name: 'Express Lift', kind: 'sprint', district: 'glass', gates: ['crescent+estuary', 'crescent+oval-road', 'glass:7,3', 'glass:7,0', 'crown+millrace'], laps: 0, night: true, rating: [420, 900], time: 123, prize: 1.05, rep: 1.05 },
  { id: 'glass-mirror-slide', name: 'Mirror Slide', kind: 'drift', district: 'glass', gates: ['glass:3,2', 'glass:1,1', 'glass:4,7', 'glass:5,5'], laps: 1, night: true, rating: [200, 700], time: 112, par: [2200, 1550, 1000], prize: 0.95, rep: 0.95 },
  { id: 'glass-signal-drag', name: 'Signal to Signal', kind: 'drag', district: 'glass', gates: ['glass:0,3', 'glass:7,3', 'foundry+halo-in.foundry.off'], laps: 0, night: true, rating: [300, 1000], time: 30, prize: 1, rep: 1 },
  // ---------- Old Vesper: cobbles, narrow lanes, 90° corners ----------
  { id: 'old-lamplighter', name: 'Lamplighter Round', kind: 'circuit', district: 'old', gates: ['old:0,0', 'old:1,4', 'old:3,5'], laps: 1, night: true, rating: [150, 420], time: 103, prize: 0.9, rep: 0.9 },
  { id: 'old-needle-thread', name: 'Needle and Thread', kind: 'circuit', district: 'old', gates: ['old:2,3', 'old:1,5', 'old:8,3', 'old:8,1'], laps: 1, night: true, rating: [280, 640], time: 143, prize: 0.95, rep: 0.95 },
  { id: 'old-bell-to-bell', name: 'Bell to Bell', kind: 'circuit', district: 'old', gates: ['old:4,8', 'old:8,4', 'old:7,1'], laps: 2, night: null, rating: [420, 900], time: 213, prize: 1.05, rep: 1.05 },
  { id: 'old-baker-run', name: 'The Baker’s Run', kind: 'sprint', district: 'old', gates: ['old:0,8', 'old:4,5', 'old:9,2', 'glass:0,1', 'glass:3,0'], laps: 0, night: false, rating: [150, 480], time: 109, prize: 1.05, rep: 1.05 },
  { id: 'old-seven-corners', name: 'Seven Corners', kind: 'drift', district: 'old', gates: ['old:2,0', 'old:1,2', 'old:3,3', 'old:8,8'], laps: 1, night: true, rating: [200, 700], time: 144, par: [1350, 950, 600], prize: 1.05, rep: 1.05 },
  { id: 'old-clockwork', name: 'Clockwork', kind: 'trial', district: 'old', gates: ['old:3,1', 'old:1,3', 'old:1,6', 'old:4,6', 'old:9,4'], laps: 1, night: false, rating: [200, 700], time: 179, par: [179, 188, 200], prize: 1.1, rep: 1.1 },
  { id: 'old-quill-tail', lag: 4.5, name: 'Follow the Quill', kind: 'chase', district: 'old', gates: ['old:2,5', 'garage-bridge+viggo-quay', 'old:7,6'], laps: 1, night: true, rating: [300, 800], time: 181, prize: 1.05, rep: 1.05 },
  // ---------- Tern Harbour: wet concrete, open yards, the bay ----------
  { id: 'harbour-crane-way', name: 'Under the Cranes', kind: 'circuit', district: 'harbour', gates: ['harbour:1,0', 'harbour:0,2', 'harbour:4,0'], laps: 2, night: true, rating: [150, 480], time: 197, prize: 1, rep: 1 },
  { id: 'harbour-night-cargo', name: 'Night Cargo', kind: 'circuit', district: 'harbour', gates: ['harbour:2,0', 'harbour:1,1', 'harbour:2,2', 'harbour:4,2'], laps: 2, night: true, rating: [350, 760], time: 193, prize: 1, rep: 1 },
  { id: 'harbour-salt-wind', name: 'Salt Wind', kind: 'sprint', district: 'harbour', gates: ['harbour:2,2', 'harbour:0,1', 'abbey+salt', 'millrace+salt'], laps: 0, night: null, rating: [300, 800], time: 109, prize: 1.05, rep: 1.05 },
  { id: 'harbour-low-water', name: 'Low Water', kind: 'sprint', district: 'harbour', gates: ['harbour:0,0', 'harbour:3,2', 'amber-mile+estuary', 'amber-mile+pier'], laps: 0, night: null, tide: true, rating: [350, 900], time: 101, prize: 1.15, rep: 1.15 },
  { id: 'harbour-sideways', name: 'Always Sideways', kind: 'drift', district: 'harbour', gates: ['harbour:1,0', 'harbour:1,1', 'harbour:2,2', 'harbour:3,2', 'harbour:4,1'], laps: 2, night: true, rating: [200, 900], time: 169, par: [2800, 1950, 1250], prize: 1.1, rep: 1.1 },
  { id: 'harbour-first-tide', name: 'Before the First Tide', kind: 'trial', district: 'harbour', gates: ['harbour:2,0', 'harbour:0,1', 'harbour:4,2', 'harbour:4,1', 'halo-in.tern.off+halo-in.tern.on'], laps: 1, night: false, rating: [150, 700], time: 179, par: [179, 188, 200], prize: 1.1, rep: 1.1 },
  { id: 'harbour-rope-tail', lag: 4.7, name: 'Rope’s End', kind: 'chase', district: 'harbour', gates: ['harbour:0,0', 'harbour:1,1', 'harbour:0,2', 'harbour:4,0'], laps: 1, night: true, rating: [300, 900], time: 191, prize: 1.05, rep: 1.05 },
  { id: 'harbour-salt-flat', name: 'Salt Flat', kind: 'drag', district: 'harbour', gates: ['harbour:0,1', 'abbey+salt'], laps: 0, night: false, rating: [150, 700], time: 27, prize: 1, rep: 1 },
  // ---------- Lantern Hills: hairpins, climbs, long ways down ----------
  { id: 'hills-lantern-up', name: 'Lantern Climb', kind: 'sprint', district: 'hills', gates: ['heron-meadow+millrace', 'lantern-climb+millrace', 'lantern-climb+pinewind', 'pinewind+viaduct'], laps: 0, night: null, rating: [250, 700], time: 113, prize: 1.05, rep: 1.05 },
  { id: 'hills-cold-brakes', name: 'Cold Brakes', kind: 'sprint', district: 'hills', gates: ['pinewind+viaduct', 'pinewind+quarry-road', 'fernside+pinewind', 'crown+millrace', 'glass:7,0'], laps: 0, night: true, rating: [400, 1000], time: 70, prize: 0.95, rep: 0.95 },
  { id: 'hills-cedar-ring', name: 'Cedar Ring', kind: 'circuit', district: 'hills', gates: ['millrace+salt', 'cedar+heron-meadow', 'cedar+viaduct'], laps: 1, night: null, rating: [250, 640], time: 131, prize: 0.9, rep: 0.9 },
  { id: 'hills-summit-loop', name: 'Summit Loop', kind: 'circuit', district: 'hills', gates: ['lantern-climb+pinewind', 'lantern-climb+millrace', 'fernside+pinewind'], laps: 1, night: true, rating: [450, 1000], time: 167, prize: 0.95, rep: 0.95 },
  { id: 'hills-seventeen', name: 'Hairpin Alphabet', kind: 'drift', district: 'hills', gates: ['lantern-climb+pinewind', 'fernside+lantern-climb', 'lantern-climb+weir-track', 'lantern-climb+millrace'], laps: 0, night: true, rating: [250, 900], time: 79, par: [1800, 1250, 800], prize: 0.9, rep: 0.9 },
  { id: 'hills-dawn-patrol', name: 'Dawn Patrol', kind: 'trial', district: 'hills', gates: ['cedar-link+viaduct', 'cedar+millrace', 'lantern-climb+millrace'], laps: 1, night: false, rating: [200, 800], time: 168, par: [168, 176, 188], prize: 1.05, rep: 1.05 },
  { id: 'hills-red-lamps', lag: 3.2, name: 'Two Red Lamps', kind: 'chase', district: 'hills', gates: ['pinewind+viaduct', 'cedar-link+viaduct', 'millrace+salt', 'cedar+millrace'], laps: 0, night: true, rating: [350, 1000], time: 90, prize: 0.9, rep: 0.9 },
  // ---------- Ironworks: gravel, halls, jumps, the oval ----------
  { id: 'iron-first-heat', name: 'First Heat', kind: 'circuit', district: 'iron', gates: ['iron:1,2', 'iron:2,4', 'iron:4,3'], laps: 2, night: true, rating: [150, 480], time: 202, prize: 1, rep: 1 },
  { id: 'iron-three-halls', name: 'Three Halls', kind: 'circuit', district: 'iron', gates: ['iron:1,1', 'iron:2,2', 'iron:2,3', 'iron:3,4', 'iron:4,2', 'iron:3,1'], laps: 2, night: true, rating: [320, 760], time: 226, prize: 1.05, rep: 1.05 },
  { id: 'iron-oval-hour', name: 'Oval Hour', kind: 'circuit', district: 'iron', gates: ['infield+oval', 'oval+oval-back', 'infield+oval~2', 'oval+oval-gate'], laps: 4, night: null, rating: [450, 1000], time: 168, prize: 0.95, rep: 0.95 },
  { id: 'iron-dust-and-ore', name: 'Dust and Ore', kind: 'circuit', district: 'iron', gates: ['millrace+quarry-road', 'iron:1,2', 'iron:3,0'], laps: 1, night: false, rating: [200, 640], time: 176, prize: 1, rep: 1 },
  { id: 'iron-hammerfall', name: 'Hammerfall', kind: 'sprint', district: 'iron', gates: ['iron:4,0', 'iron:3,1', 'iron:4,2', 'iron:2,2', 'iron:0,2', 'iron:0,4', 'kiln-south+oval-gate', 'amber-mile+kiln-south'], laps: 0, night: true, rating: [350, 900], time: 132, prize: 1.1, rep: 1.1 },
  { id: 'iron-foundry-drag', name: 'White Iron', kind: 'drag', district: 'iron', gates: ['iron:4,2', 'iron:0,2', 'foundry+halo-in.foundry.off'], laps: 0, night: null, rating: [250, 1000], time: 29, prize: 1, rep: 1 },
  { id: 'iron-pit-clock', name: 'Pit Clock', kind: 'trial', district: 'iron', gates: ['pit-spiral+quarry-road', 'pit-floor+pit-spiral', 'haul+pit-floor', 'iron:4,0', 'iron:2,0'], laps: 0, night: false, rating: [150, 700], time: 90, par: [90, 94, 101], prize: 0.9, rep: 0.9 },
  // ---------- Amber Coast: fast bends, the Mile ----------
  { id: 'coast-parasol', name: 'Parasol Round', kind: 'circuit', district: 'coast', gates: ['palm+shell', 'amber-mile+gull', 'lido+palm'], laps: 2, night: null, rating: [150, 480], time: 183, prize: 1, rep: 1 },
  { id: 'coast-hotel-row', name: 'Hotel Row', kind: 'circuit', district: 'coast', gates: ['palm+prism-south', 'amber-mile+gull', 'lido+palm'], laps: 2, night: true, rating: [400, 1000], time: 214, prize: 1.05, rep: 1.05 },
  { id: 'coast-dune-line', name: 'Dune Line', kind: 'sprint', district: 'coast', gates: ['amber-mile+lido', 'dune+palm', 'dune+oval-back', 'iron:4,2'], laps: 0, night: null, rating: [250, 760], time: 59, prize: 0.9, rep: 0.9 },
  { id: 'coast-mile-drag', name: 'The Mile', kind: 'drag', district: 'coast', gates: ['amber-mile+estuary', 'amber-mile+kiln-south'], laps: 0, night: true, rating: [250, 1000], time: 29, prize: 1, rep: 1 },
  { id: 'coast-postcard', name: 'Postcard', kind: 'trial', district: 'coast', gates: ['kiln-south+palm', 'amber-mile+shell', 'amber-mile+kiln-south', 'gull+palm'], laps: 1, night: false, rating: [150, 760], time: 68, par: [68, 71, 76], prize: 0.85, rep: 0.85 },
  { id: 'coast-top-speed', lag: 5.2, name: 'Only Top Speed', kind: 'chase', district: 'coast', gates: ['amber-mile+estuary', 'amber-mile+shell', 'amber-mile+lido', 'kiln-south+palm'], laps: 1, night: true, rating: [400, 1000], time: 130, prize: 0.95, rep: 0.95 },
  { id: 'coast-late-ferry', name: 'The Late Ferry', kind: 'duel', district: 'coast', gates: ['palm+prism-south', 'dune+palm', 'amber-mile+gull', 'amber-mile+prism-south'], laps: 1, night: true, rating: [300, 1000], time: 126, prize: 0.9, rep: 0.9 },
  // ---------- the Halo, round the whole city ----------
  { id: 'halo-half-moon', name: 'Half Moon', kind: 'sprint', district: 'glass', gates: [[-1700, -500, 'halo-out'], [250, -592, 'halo-out'], [1010, 100, 'halo-out'], [600, 1030, 'halo-out']], laps: 0, night: true, halo: true, rating: [550, 1000], time: 77, prize: 1.1, rep: 1.1 },
  { id: 'halo-ring-duel', name: 'Ring Duel', kind: 'duel', district: 'old', gates: [[-1250, -640, 'halo-out'], [790, -640, 'halo-out'], [830, 965, 'halo-out'], [-880, 890, 'halo-out'], [-1940, 0, 'halo-out']], laps: 1, night: true, halo: true, rating: [450, 1000], time: 286, prize: 1.25, rep: 1.25 },
];
