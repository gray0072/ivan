'use strict';

// Vesper Drive — where Viggo's nine parts and nine tapes are hidden (names, hours and conditions: FINDS and TAPES in data/career.js).
// x, z in metres, the height is City.ground(city, x, z, null).y; thing = what is seen there, for render/; riddle = the line on the map that
// leads there. All lie away from the road, on ground a car can reach: tools/story-check.js tries it. After a change in data/city.js run it again.

const HIDES = {
  'part-lamps': { x: -1087, z: 245, thing: 'cafe-table',
    riddle: 'Go behind the cathedral, to the café on the square. Read the menu by day: it has better light than you.' },
  'part-brakes': { x: -1712, z: 768, thing: 'flower-drums',
    riddle: 'Where would you grow flowers in a harbour? Where the water stands on legs, north of Customs Road.' },
  'part-gearbox': { x: 1821, z: 220, thing: 'hall-door',
    riddle: 'Drive the Crane Cut through its hall. One door never closes. Look at its feet.' },
  'part-tyres': { x: 695, z: 1625, thing: 'tyre-swings',
    riddle: 'Behind the Big Lantern the children fly on rubber. Take the sand, not the pier.' },
  'part-suspension': { x: -620, z: -1060, thing: 'garden-gate',
    riddle: 'Meadow Road, at dawn. Up in the grass a gate closes like a yawn. Gates should not yawn.' },
  'part-weight': { x: 120, z: -228, thing: 'door-sculpture',
    riddle: 'On Prism Plaza stands a work of art with two handles. Art does not need handles.' },
  'part-turbo': { x: 2080, z: -1180, thing: 'whistling-pipe',
    riddle: 'Leave the Pit Road at dusk, halfway down, and follow the two notes over the ledge.' },
  'part-nitro': { x: -700, z: 1610, thing: 'tide-pole',
    riddle: 'Low Road, coast side. One pole stands alone in the sand to the south. It wears something blue.' },
  'part-engine': { x: -770, z: -100, thing: 'covered-engine',
    riddle: 'When Old Vesper is dark, turn into the yards behind Cellar Lane, near the river. Brass answers lamps.' },
  'tape-1': { x: -790, z: 690, thing: 'bench',
    riddle: 'Out of the garage, across the grass, to the river. A bench with crumbs that no gull has dared to take.' },
  'tape-2': { x: -458, z: -30, thing: 'bridge-foot',
    riddle: 'Bell Bridge, glass side. Beside its foot, by the water, somebody left a cap on a stone.' },
  'tape-3': { x: -2050, z: 1235, thing: 'crane-foot',
    riddle: 'Count the cranes to the west until there are no more. Then look where the last one stands.' },
  'tape-4': { x: -1040, z: -1570, thing: 'view-rail',
    riddle: 'Cedar Terrace, when the lamps come on. She stood at the rail with her compass. He stood behind her with soup.' },
  'tape-5': { x: 1700, z: -200, thing: 'old-rails',
    riddle: 'The Ore Yard has rails for a train that never came. Follow them until they give up.' },
  'tape-6': { x: 695, z: 1850, thing: 'pier-lamp',
    riddle: 'Drive out on Lantern Pier until there is only sea. Be there before the baker.' },
  'tape-7': { x: -930, z: 1500, thing: 'lighthouse-stones',
    riddle: 'Halfway along the Low Road the ground climbs. Stop on the highest stones, nose to the sea.' },
  'tape-8': { x: -160, z: -228, thing: 'dark-screen',
    riddle: 'Relay Plaza has the brightest screen in the city. Come when it is black.' },
  'tape-9': { x: -786, z: 693, thing: 'bench',
    riddle: 'You know this bench. Come back at night, when the last ferry goes by.' },
};
