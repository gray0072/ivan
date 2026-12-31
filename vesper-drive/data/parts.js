'use strict';

// Vesper Drive — everything that can be fitted: technical parts with levels 0..3 (0 = as bought) and, at level 3, a
// choice of kind; look parts; paints, patterns, lights. Plain data: sim/build.js turns it into driving, the garage
// shows it. Prices in credits, × CARS[id].cost. Texts are English keys for tr().
const PARTS = {
  engine: {
    name: 'Engine', text: 'More push at every speed.',
    levels: [{ name: 'As built', price: 0 }, { name: 'Clean breather', price: 1600 }, { name: 'Forged heart', price: 4200 }, { name: 'Night shift', price: 9500 }],
    power: [1, 1.1, 1.21, 1.34],
  },
  turbo: {
    name: 'Turbo', text: 'Extra push that needs a moment to build up.',
    levels: [{ name: 'None', price: 0 }, { name: 'Soft blow', price: 1500 }, { name: 'Firm blow', price: 3900 }, { name: 'Storm', price: 8800 }],
    gain: [0, 0.08, 0.16, 0.24],
    electric: { name: 'Inverter', text: 'Lets the motor take more current.', levels: ['As built', 'Cool circuit', 'Double circuit', 'Open circuit'] },
  },
  gearbox: {
    name: 'Gearbox', text: 'Shorter pauses between the gears.',
    levels: [{ name: 'As built', price: 0 }, { name: 'Short lever', price: 1100 }, { name: 'Close steps', price: 3000 }, { name: 'Quick hand', price: 6800 }],
    time: [0.4, 0.28, 0.17, 0.08],   // s without push at a change
    waste: [1, 0.985, 0.965, 0.945],  // lost to friction: smaller is better (used as 1/waste)
    electric: { name: 'Drive unit', text: 'Less is lost between the motor and the road.', levels: ['As built', 'Slim gears', 'Oiled gears', 'Glass gears'] },
  },
  suspension: {
    name: 'Suspension', text: 'Holds the body flat and the wheels on the road.',
    levels: [{ name: 'As built', price: 0 }, { name: 'Firm springs', price: 1200 }, { name: 'Street legs', price: 3100 }, { name: 'Harbour legs', price: 7000 }],
    side: [1, 1.022, 1.045, 1.075], quick: [1, 1.06, 1.12, 1.18],
  },
  tyres: {
    name: 'Tyres', text: 'Grip for bends, braking and starts.',
    levels: [{ name: 'Everyday', price: 0 }, { name: 'Sport', price: 1300 }, { name: 'Race', price: 3500 }, { name: 'Night league', price: 7800 }],
    grip: [0, 0.04, 0.08, 0.12],
  },
  brakes: {
    name: 'Brakes', text: 'Shorter braking, later into the bend.',
    levels: [{ name: 'As built', price: 0 }, { name: 'Drilled discs', price: 900 }, { name: 'Four pistons', price: 2500 }, { name: 'Six pistons', price: 5600 }],
    power: [1, 1.1, 1.2, 1.32],
  },
  weight: {
    name: 'Weight', text: 'A lighter car starts, turns and stops better.',
    levels: [{ name: 'Full trim', price: 0 }, { name: 'No back seat', price: 1000 }, { name: 'Thin doors', price: 3300 }, { name: 'Bare shell', price: 8200 }],
    mass: [1, 0.955, 0.91, 0.86],
  },
  nitro: {
    name: 'Nitro', text: 'A strong push for some seconds. Drifts and jumps fill it again.',
    levels: [{ name: 'Small bottle', price: 0 }, { name: 'Steel bottle', price: 1400 }, { name: 'Twin bottles', price: 3600 }, { name: 'Blue tank', price: 7600 }],
    push: [3.2, 4.0, 4.9, 6.0],      // m/s²
    time: [1.8, 2.4, 3.0, 3.6],      // s a full bottle lasts
  },
  lamps: {
    name: 'Headlights', text: 'See further when the street is dark.',
    levels: [{ name: 'As built', price: 0 }, { name: 'White lamps', price: 600 }, { name: 'Long beam', price: 1700 }, { name: 'Lighthouse', price: 3800 }],
    range: [45, 62, 82, 110],        // m
  },
};
const PART_IDS = Object.keys(PARTS);

// The choice of character at level 3. The first one is fitted when nothing is chosen. side, long: × grip · len: × gear length · push: × the engine's push
const KINDS = {
  turbo: {
    small: { name: 'Small wheel', text: 'Pushes early, fades at the top. Good in town.' },
    big: { name: 'Big wheel', text: 'Late, then all at once. Good on long roads.' },
  },
  gearbox: {
    short: { name: 'Short', text: 'Jumps out of bends, lower top speed.', len: 0.87, push: 1.035 },
    long: { name: 'Long', text: 'Higher top speed, slower away.', len: 1.06, push: 0.985 },
  },
  suspension: {
    stiff: { name: 'Stiff', text: 'Sharp on smooth roads, nervous on cobbles and dirt.', side: 1.015, quick: 1.1, rough: 0.14, land: 0.8 },
    soft: { name: 'Soft', text: 'Kind over cobbles, kerbs and jumps, slower to turn.', side: 0.995, quick: 0.96, rough: 0.02, land: 1.4 },
  },
  tyres: {
    road: { name: 'Road', text: 'Good everywhere, also in the rain.', side: 1, long: 1, wet: 1.06, loose: 0, slide: 0 },
    slick: { name: 'Slick', text: 'The best grip on dry roads, poor in the wet and on dirt.', side: 1.04, long: 1.04, wet: 0.84, loose: -0.3, slide: -0.1 },
    slide: { name: 'Slide', text: 'The tail comes round easily and drifts keep their speed.', side: 0.95, long: 0.98, wet: 0.98, loose: 0, slide: 0.45 },
    dirt: { name: 'Dirt', text: 'Bites on gravel, sand and grass, soft on tarmac.', side: 0.94, long: 0.96, wet: 1, loose: 0.75, slide: 0.05 },
  },
};

// Sliders of the garage, −1..1. low and high name the ends.
const TUNE = {
  gear: { name: 'Gear length', low: 'Short', high: 'Long', size: 0.1 },
  height: { name: 'Ride height', low: 'Low', high: 'High', size: 0.05 },      // m
  brake: { name: 'Brake balance', low: 'Rear', high: 'Front', size: 0.12 },
  steer: { name: 'Steering', low: 'Calm', high: 'Quick', size: 0.22 },
  nitro: { name: 'Nitro shot', low: 'Long', high: 'Strong', size: 0.35 },
};

// Look parts: index 0 = as bought. style: points for guests and paints that open with style; never speed.
const LOOK = {
  front: { name: 'Front bumper', items: [{ name: 'As built', price: 0, style: 0 }, { name: 'Chin', price: 700, style: 5 }, { name: 'Gill', price: 1500, style: 9 }, { name: 'Snowplough', price: 2600, style: 14 }] },
  rear: { name: 'Rear bumper', items: [{ name: 'As built', price: 0, style: 0 }, { name: 'Clean cut', price: 600, style: 5 }, { name: 'Fins', price: 1400, style: 9 }, { name: 'Tunnel', price: 2400, style: 14 }] },
  bonnet: { name: 'Bonnet', items: [{ name: 'As built', price: 0, style: 0 }, { name: 'Twin slots', price: 650, style: 5 }, { name: 'Ridge', price: 1300, style: 8 }, { name: 'Chimney', price: 2300, style: 13 }] },
  wing: { name: 'Wing', items: [{ name: 'None', price: 0, style: 0 }, { name: 'Lip', price: 500, style: 4 }, { name: 'Bridge', price: 1500, style: 9 }, { name: 'Gull', price: 2900, style: 15 }] },
  skirts: { name: 'Side skirts', items: [{ name: 'As built', price: 0, style: 0 }, { name: 'Blade', price: 600, style: 5 }, { name: 'Step', price: 1200, style: 8 }, { name: 'Keel', price: 2100, style: 12 }] },
  wheels: { name: 'Wheels', items: [{ name: 'As built', price: 0, style: 0 }, { name: 'Star', price: 800, style: 5 }, { name: 'Dish', price: 1400, style: 8 }, { name: 'Lace', price: 2200, style: 12 }, { name: 'Compass', price: 3200, style: 16 }] },
  exhaust: { name: 'Exhaust', items: [{ name: 'As built', price: 0, style: 0 }, { name: 'Twin', price: 500, style: 4 }, { name: 'Centre', price: 1100, style: 7 }, { name: 'Organ pipes', price: 2000, style: 12 }] },
};
const LOOK_IDS = Object.keys(LOOK);

const PAINT_KINDS = {
  gloss: { name: 'Gloss', price: 400, style: 2 },
  metal: { name: 'Metallic', price: 900, style: 6 },
  matt: { name: 'Matt', price: 1200, style: 8 },
  pearl: { name: 'Pearl', price: 14000, style: 16 },      // for whoever has every part: the colour changes with the angle
  mirror: { name: 'Mirror', price: 36000, style: 24 },
};
const TWO_TONE = { price: 700, style: 5 };   // a second colour
// style: points the car needs before the colour is sold
const PAINTS = [
  { id: 'milk', name: 'Harbour milk', hex: '#e9e6dc' }, { id: 'ink', name: 'Night ink', hex: '#141a2b' },
  { id: 'fog', name: 'Fog', hex: '#8f9aa3' }, { id: 'brick', name: 'Old brick', hex: '#9c3b2b' },
  { id: 'amber', name: 'Lamp amber', hex: '#f0a02c' }, { id: 'moss', name: 'Canal moss', hex: '#4d6b3c' },
  { id: 'tide', name: 'Tide green', hex: '#1f9e8a' }, { id: 'bay', name: 'Bay blue', hex: '#23629e' },
  { id: 'cherry', name: 'Cherry crate', hex: '#c01f3a' }, { id: 'sail', name: 'Yellow sail', hex: '#f4cf3a' },
  { id: 'plum', name: 'Plum dusk', hex: '#5a2f66', style: 20 }, { id: 'rust', name: 'Good rust', hex: '#a85a24', style: 20 },
  { id: 'ice', name: 'River ice', hex: '#b7dcec', style: 35 }, { id: 'coral', name: 'Pier coral', hex: '#f2705a', style: 35 },
  { id: 'aurora', name: 'Aurora', hex: '#46e0a0', style: 55 }, { id: 'violet', name: 'Late neon', hex: '#7a4bff', style: 55 },
  { id: 'copper', name: 'Lantern copper', hex: '#c77743', style: 75 }, { id: 'halcyon', name: 'Halcyon blue', hex: '#2f86c9', style: 90 },
];
const PATTERNS = [
  { id: 'keel', name: 'Keel stripe', price: 600, style: 6 },         // one broad stripe off the middle
  { id: 'signal', name: 'Signal flags', price: 1100, style: 10 },    // slanted blocks along the side
  { id: 'wave', name: 'High tide', price: 1200, style: 10 },         // a wave line, darker below
  { id: 'rain', name: 'Slant rain', price: 1300, style: 11 },        // thin slanted lines, denser to the rear
  { id: 'map', name: 'Street map', price: 1800, style: 14 },         // fine lines of a made-up street plan
  { id: 'gulls', name: 'Gulls', price: 1500, style: 12 },            // small wing marks that rise to the roof
  { id: 'split', name: 'Night and day', price: 1700, style: 13 },    // one half dark, one half light
];
const GLOW = { price: 1500, style: 12, colours: ['#2ce6ff', '#ff9d2c', '#3dff9e', '#ff4fa0', '#8a6bff', '#fff1c9'] };
const LAMP_COLOURS = [{ hex: '#fff3d6', price: 0, style: 0 }, { hex: '#dff0ff', price: 300, style: 2 }, { hex: '#ffd23c', price: 400, style: 3 }, { hex: '#9fe8ff', price: 600, style: 4 }];
const TINT = { prices: [0, 300, 600], style: [0, 2, 4] };
