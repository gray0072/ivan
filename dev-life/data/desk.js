'use strict';

// Dev Life — data/desk.js: the desk and the workplace's items (spec/computer.md › The desk and the workplace): what
// the hero can put on and around the desk, by slot, with their price, years and effects while at the desk. Read by
// sim/computer.js (Computer.deskMods, workplace, buyDesk), render/desk.js and art/furniture.js (the drawings), the
// 🖥️ tab's desk shop. Names are plain descriptions and go through tr() (the `computer` sections of the language
// tables); `model` is a real product's name, shown as it is (never translated), only on items of one period. Owner:
// session 3 · track B (computer sim and parts); the integrator wrote the dorm's start items (sim/state.js gives
// them to a new life).
//
// An item: { id, slot, name, model, from: year, to: year | null (still sold), price: [[year, kr]] (nominal kronor of
//   the year, linear between the years, like parts), tier: 0..3, mods (spec/contracts.md › Effects › mods, here: a
//   day at the desk), art: a drawing id for art/furniture.js (defaults to the id), forecast: true (invented, 2027+) }
// mods used here: day: { back, mood, calm, spark, fitness } meter points a day at the desk · focus (+ to the Focus
//   multiplier) · learnBooks (+ learning speed with the Books method) · side (+ side-project speed) · noise (the
//   home's noise, − is quieter) · comfort · fitnessAtWork (a standing desk used) · calls (the impression on video
//   calls: 0 = the laptop's camera and mic) · winter: { mood } (a lamp's extra in Nov–Feb, sim/computer.js adds it
//   to day) · monitors (how many screens it is, for the dual arm and the scene)
// slots: desk, chair, monitor, arm, keyboard, mouse, lamp, headphones, webcam (S.desk.items holds one id per slot;
//   null = none: the laptop's own screen, keyboard, touchpad and camera) and the extras (S.desk.extras, at most
//   DESK_EXTRAS_MAX): plant, shelf, whiteboard, panels, rug, decor, mic

const DESK_ITEMS = [
  // ── desks ──
  { id: 'kitchen-table', slot: 'desk', name: 'Kitchen table', from: 2010, to: null, price: [[2010, 0]], tier: 0, mods: { day: { back: -0.1 } } },
  { id: 'small-desk', slot: 'desk', name: 'Small desk', from: 2010, to: null, price: [[2010, 800], [2026, 1100], [2042, 1500]], tier: 1, mods: {} },
  { id: 'large-desk', slot: 'desk', name: 'Large desk', from: 2010, to: null, price: [[2010, 2000], [2026, 2600], [2042, 3400]], tier: 2, mods: { focus: 0.02, day: { back: 0.03 } } },
  { id: 'standing-desk', slot: 'desk', name: 'Standing desk', from: 2015, to: null, price: [[2015, 5500], [2020, 4500], [2025, 4000], [2042, 5000]], tier: 3, mods: { focus: 0.02, day: { back: 0.15 }, fitnessAtWork: 0.1 } },
  { id: 'smart-standing-desk', slot: 'desk', name: 'Standing desk that reminds you to stand', from: 2029, to: null, price: [[2029, 6500], [2042, 6000]], tier: 3, mods: { focus: 0.02, day: { back: 0.22 }, fitnessAtWork: 0.15 }, forecast: true },

  // ── chairs ──
  { id: 'stool', slot: 'chair', name: 'Stool', from: 2010, to: null, price: [[2010, 200], [2042, 350]], tier: 0, mods: { day: { back: -0.35 } } },
  { id: 'kitchen-chair', slot: 'chair', name: 'Kitchen chair', from: 2010, to: null, price: [[2010, 300], [2042, 500]], tier: 0, mods: { day: { back: -0.2 } } },
  { id: 'office-chair-basic', slot: 'chair', name: 'Cheap office chair', from: 2010, to: null, price: [[2010, 900], [2026, 1200], [2042, 1600]], tier: 1, mods: { day: { back: -0.05 } } },
  { id: 'gaming-chair', slot: 'chair', name: 'Gaming chair', from: 2014, to: null, price: [[2014, 2500], [2026, 2800], [2042, 3500]], tier: 1, mods: { day: { back: 0, mood: 0.05 } } },
  { id: 'ergonomic-chair', slot: 'chair', name: 'Ergonomic chair', from: 2010, to: null, price: [[2010, 2900], [2026, 3800], [2042, 5000]], tier: 2, mods: { day: { back: 0.25 } } },
  { id: 'top-ergonomic-chair', slot: 'chair', name: 'Top ergonomic chair', from: 2010, to: null, price: [[2010, 12000], [2026, 17000], [2042, 22000]], tier: 3, mods: { day: { back: 0.4 }, focus: 0.02 } },

  // ── monitors (none = the laptop's own screen) ──
  { id: 'monitor-19', slot: 'monitor', name: '19″ monitor', model: 'Samsung SyncMaster 943', from: 2010, to: 2011, price: [[2010, 1000], [2011, 900]], tier: 0, mods: { focus: 0.02, day: { back: 0.03 } }, monitors: 1 },
  { id: 'monitor-22', slot: 'monitor', name: '22″ monitor', model: 'Samsung SyncMaster 2233', from: 2010, to: 2013, price: [[2010, 1400], [2013, 1200]], tier: 1, mods: { focus: 0.04, day: { back: 0.05 } }, monitors: 1 },
  { id: 'asus-vs247h', slot: 'monitor', name: '24″ monitor', model: 'ASUS VS247H', from: 2011, to: 2015, price: [[2011, 1500], [2015, 1300]], tier: 1, mods: { focus: 0.045, day: { back: 0.05 } }, monitors: 1 },
  { id: 'dell-u2412m', slot: 'monitor', name: '24″ IPS monitor', model: 'Dell UltraSharp U2412M', from: 2011, to: 2014, price: [[2011, 2900], [2014, 2500]], tier: 2, mods: { focus: 0.05, day: { back: 0.1 } }, monitors: 1 },
  { id: 'dell-u2414h', slot: 'monitor', name: '24″ IPS monitor', model: 'Dell UltraSharp U2414H', from: 2014, to: 2018, price: [[2014, 2600], [2018, 2200]], tier: 2, mods: { focus: 0.055, day: { back: 0.1 } }, monitors: 1 },
  { id: 'dell-u2715h', slot: 'monitor', name: '27″ QHD monitor', model: 'Dell UltraSharp U2715H', from: 2015, to: 2019, price: [[2015, 5000], [2019, 4000]], tier: 2, mods: { focus: 0.07, day: { back: 0.1 } }, monitors: 1 },
  { id: 'dual-24', slot: 'monitor', name: 'Two 24″ monitors', model: '2 × Dell P2419H', from: 2018, to: 2024, price: [[2018, 4000], [2024, 3400]], tier: 2, mods: { focus: 0.065, day: { back: 0.06 } }, monitors: 2 },
  { id: 'lg-27uk850', slot: 'monitor', name: '27″ 4K monitor', model: 'LG 27UK850', from: 2018, to: 2022, price: [[2018, 5500], [2022, 4500]], tier: 3, mods: { focus: 0.08, day: { back: 0.1 } }, monitors: 1 },
  { id: 'lg-27gl850', slot: 'monitor', name: '27″ QHD 144 Hz monitor', model: 'LG 27GL850', from: 2019, to: 2022, price: [[2019, 5000], [2022, 4000]], tier: 2, mods: { focus: 0.075, day: { back: 0.1, mood: 0.03 } }, monitors: 1 },
  { id: 'lg-34wn80c', slot: 'monitor', name: '34″ ultrawide monitor', model: 'LG 34WN80C-B', from: 2020, to: 2026, price: [[2020, 5500], [2026, 4500]], tier: 3, mods: { focus: 0.1, day: { back: 0.1 } }, monitors: 1 },
  { id: 'dual-27-qhd', slot: 'monitor', name: 'Two 27″ QHD monitors', model: '2 × Dell U2722D', from: 2021, to: 2028, price: [[2021, 9000], [2025, 7000], [2028, 6500]], tier: 3, mods: { focus: 0.11, day: { back: 0.1 } }, monitors: 2 },
  { id: 'dell-u2723qe', slot: 'monitor', name: '27″ 4K USB-C monitor', model: 'Dell UltraSharp U2723QE', from: 2022, to: 2027, price: [[2022, 6500], [2027, 5500]], tier: 3, mods: { focus: 0.105, day: { back: 0.12 } }, monitors: 1 },
  { id: 'monitor-27-2026', slot: 'monitor', name: '27″ QHD monitor', model: 'Dell S2725DS', from: 2024, to: 2028, price: [[2024, 2600], [2028, 2200]], tier: 1, mods: { focus: 0.06, day: { back: 0.08 } }, monitors: 1 },
  { id: 'monitor-27-5k-2029', slot: 'monitor', name: '27″ 5K monitor', from: 2029, to: 2036, price: [[2029, 4500], [2036, 3800]], tier: 2, mods: { focus: 0.09, day: { back: 0.12 } }, monitors: 1, forecast: true },
  { id: 'monitor-32-6k', slot: 'monitor', name: '32″ 6K monitor', from: 2029, to: null, price: [[2029, 8000], [2042, 6500]], tier: 3, mods: { focus: 0.11, day: { back: 0.12 } }, monitors: 1, forecast: true },
  { id: 'dual-32-6k', slot: 'monitor', name: 'Two 32″ 6K monitors', from: 2033, to: null, price: [[2033, 13000], [2042, 11000]], tier: 3, mods: { focus: 0.13, day: { back: 0.12 } }, monitors: 2, forecast: true },
  { id: 'monitor-27-2037', slot: 'monitor', name: '27″ 5K monitor', from: 2037, to: null, price: [[2037, 3200], [2042, 3000]], tier: 1, mods: { focus: 0.09, day: { back: 0.12 } }, monitors: 1, forecast: true },
  { id: 'ar-glasses', slot: 'monitor', name: 'AR glasses as a monitor', from: 2030, to: null, price: [[2030, 15000], [2036, 9000], [2042, 7000]], tier: 3, mods: { focus: 0.12, day: { back: 0.15, mood: 0.03 } }, monitors: 3, forecast: true },

  // ── monitor arms and stands ──
  { id: 'monitor-stand', slot: 'arm', name: 'Monitor riser', from: 2010, to: null, price: [[2010, 200], [2042, 350]], tier: 1, mods: { day: { back: 0.05 } } },
  { id: 'laptop-stand', slot: 'arm', name: 'Laptop stand', from: 2012, to: null, price: [[2012, 300], [2042, 450]], tier: 1, mods: { day: { back: 0.08 } } },
  { id: 'single-arm', slot: 'arm', name: 'Monitor arm', from: 2012, to: null, price: [[2012, 1200], [2026, 1100], [2042, 1400]], tier: 2, mods: { day: { back: 0.1 } } },
  { id: 'dual-arm', slot: 'arm', name: 'Dual monitor arm', from: 2015, to: null, price: [[2015, 1800], [2026, 1600], [2042, 1900]], tier: 3, mods: { day: { back: 0.13 }, focus: 0.01 } },

  // ── keyboards (none = the laptop's own) ──
  { id: 'membrane-keyboard', slot: 'keyboard', name: 'Membrane keyboard', from: 2010, to: null, price: [[2010, 150], [2042, 250]], tier: 0, mods: { day: { back: 0.02 } } },
  { id: 'mechanical-keyboard', slot: 'keyboard', name: 'Mechanical keyboard', from: 2010, to: null, price: [[2010, 1000], [2026, 1100], [2042, 1400]], tier: 2, mods: { day: { back: 0.03, mood: 0.05 }, focus: 0.01 } },
  { id: 'logitech-mx-keys', slot: 'keyboard', name: 'Quiet office keyboard', model: 'Logitech MX Keys', from: 2019, to: 2026, price: [[2019, 1300], [2026, 1250]], tier: 2, mods: { day: { back: 0.04 }, focus: 0.02 } },
  { id: 'ergonomic-keyboard', slot: 'keyboard', name: 'Ergonomic keyboard', model: 'Microsoft Sculpt Ergonomic', from: 2013, to: 2023, price: [[2013, 1300], [2023, 1400]], tier: 2, mods: { day: { back: 0.07 } } },
  { id: 'split-keyboard', slot: 'keyboard', name: 'Split ergonomic keyboard', from: 2016, to: null, price: [[2016, 3500], [2026, 3800], [2042, 4200]], tier: 3, mods: { day: { back: 0.12, mood: 0.03 }, focus: 0.01 } },

  // ── mice (none = the touchpad) ──
  { id: 'basic-mouse', slot: 'mouse', name: 'Basic mouse', from: 2010, to: null, price: [[2010, 80], [2042, 150]], tier: 0, mods: { day: { back: 0.01 } } },
  { id: 'gaming-mouse', slot: 'mouse', name: 'Gaming mouse', model: 'Logitech G502', from: 2014, to: 2026, price: [[2014, 600], [2026, 550]], tier: 1, mods: { day: { back: 0.02, mood: 0.03 } } },
  { id: 'comfort-mouse', slot: 'mouse', name: 'Comfortable mouse', from: 2010, to: null, price: [[2010, 700], [2026, 900], [2042, 1100]], tier: 2, mods: { day: { back: 0.04 }, focus: 0.01 } },
  { id: 'trackpad', slot: 'mouse', name: 'Desk trackpad', model: 'Apple Magic Trackpad', from: 2016, to: null, price: [[2016, 1000], [2042, 1200]], tier: 2, mods: { day: { back: 0.05 }, focus: 0.01 } },
  { id: 'vertical-mouse', slot: 'mouse', name: 'Vertical mouse', from: 2012, to: null, price: [[2012, 1100], [2026, 1300], [2042, 1500]], tier: 3, mods: { day: { back: 0.08 } } },

  // ── light ── the room's ceiling light is a new life's start and never sold (hidden); the place by the window is the
  // free base choice, and every lamp is better than it on everything, a dearer one better for the eyes (Back & Eyes,
  // the slot's main number; tools/parts-check.js checks it for every slot): the daylight lamp's strength is the winter
  { id: 'ceiling-light', slot: 'lamp', name: 'Ceiling light', from: 2010, to: null, price: [[2010, 0]], tier: 0, mods: {}, hidden: true },
  { id: 'window-place', slot: 'lamp', name: 'A place by the window', from: 2010, to: null, price: [[2010, 0]], tier: 0, mods: { day: { back: 0.03, mood: 0.02 }, winter: { mood: 0.02 } } },
  { id: 'desk-lamp', slot: 'lamp', name: 'Desk lamp', from: 2010, to: null, price: [[2010, 250], [2042, 400]], tier: 1, mods: { day: { back: 0.05, mood: 0.02 }, winter: { mood: 0.04 } } },
  { id: 'bias-light', slot: 'lamp', name: 'Bias light behind the monitor', from: 2014, to: null, price: [[2014, 300], [2042, 450]], tier: 2, mods: { day: { back: 0.065, mood: 0.02 }, winter: { mood: 0.04 } } },
  { id: 'daylight-lamp', slot: 'lamp', name: 'Daylight lamp', from: 2010, to: null, price: [[2010, 900], [2042, 1100]], tier: 2, mods: { day: { back: 0.075, mood: 0.03 }, winter: { mood: 0.12 } } },
  { id: 'screenbar-lamp', slot: 'lamp', name: 'Monitor light bar', model: 'BenQ ScreenBar', from: 2018, to: null, price: [[2018, 1300], [2042, 1200]], tier: 3, mods: { day: { back: 0.1, mood: 0.03 }, winter: { mood: 0.06 } } },

  // ── headphones ──
  { id: 'earbuds', slot: 'headphones', name: 'Earbuds', from: 2010, to: null, price: [[2010, 100], [2042, 200]], tier: 0, mods: {} },
  { id: 'closed-headphones', slot: 'headphones', name: 'Closed headphones', from: 2010, to: null, price: [[2010, 1200], [2042, 1500]], tier: 1, mods: { focus: 0.03, noise: -1 } },
  { id: 'headset-mic', slot: 'headphones', name: 'Headset with a microphone', from: 2010, to: null, price: [[2010, 700], [2042, 900]], tier: 1, mods: { focus: 0.02, calls: 0.5 } },
  { id: 'nc-earbuds', slot: 'headphones', name: 'Noise-cancelling earbuds', from: 2019, to: null, price: [[2019, 2900], [2026, 2700], [2042, 2500]], tier: 2, mods: { focus: 0.04, noise: -2, calls: 0.3 } },
  { id: 'nc-headphones', slot: 'headphones', name: 'Noise-cancelling headphones', from: 2016, to: null, price: [[2016, 3500], [2026, 3800], [2042, 4000]], tier: 3, mods: { focus: 0.06, noise: -3, day: { calm: 0.05 }, calls: 0.3 } },

  // ── webcams (none = the laptop's camera) ──
  { id: 'webcam-720', slot: 'webcam', name: '720p webcam', model: 'Logitech C270', from: 2010, to: 2022, price: [[2010, 300], [2022, 250]], tier: 1, mods: { calls: 0.5 } },
  { id: 'webcam-1080', slot: 'webcam', name: '1080p webcam', from: 2012, to: null, price: [[2012, 800], [2020, 1000], [2026, 800], [2042, 700]], tier: 2, mods: { calls: 1 } },
  { id: 'webcam-4k', slot: 'webcam', name: '4K webcam with a good microphone', from: 2017, to: null, price: [[2017, 2500], [2026, 2200], [2042, 2000]], tier: 3, mods: { calls: 2, day: { calm: 0.02 } } },

  // ── extras (S.desk.extras) ──
  { id: 'plant-small', slot: 'plant', name: 'Small plant', from: 2010, to: null, price: [[2010, 100], [2042, 180]], tier: 1, mods: { day: { mood: 0.03, calm: 0.03 } } },
  { id: 'plant-big', slot: 'plant', name: 'Big plant', from: 2010, to: null, price: [[2010, 400], [2042, 700]], tier: 2, mods: { day: { mood: 0.05, calm: 0.05 } } },
  { id: 'shelf-books', slot: 'shelf', name: 'Shelf with books', from: 2010, to: null, price: [[2010, 1200], [2042, 1800]], tier: 2, mods: { learnBooks: 0.05, day: { mood: 0.01 } } },
  { id: 'whiteboard', slot: 'whiteboard', name: 'Whiteboard', from: 2010, to: null, price: [[2010, 600], [2042, 900]], tier: 2, mods: { side: 0.1, day: { spark: 0.03 } } },
  { id: 'acoustic-panels', slot: 'panels', name: 'Acoustic panels', from: 2012, to: null, price: [[2012, 2000], [2042, 2400]], tier: 2, mods: { noise: -2, day: { calm: 0.04 }, calls: 0.3 } },
  { id: 'rug', slot: 'rug', name: 'Rug', from: 2010, to: null, price: [[2010, 800], [2042, 1200]], tier: 1, mods: { noise: -1, comfort: 2 } },
  { id: 'poster-space', slot: 'decor', name: 'Space poster', from: 2010, to: null, price: [[2010, 150], [2042, 250]], tier: 1, mods: { day: { mood: 0.03 } } },
  { id: 'figures', slot: 'decor', name: 'Figures on the shelf', from: 2010, to: null, price: [[2010, 400], [2042, 600]], tier: 1, mods: { day: { mood: 0.03 } } },
  { id: 'rgb-strip', slot: 'decor', name: 'RGB light strip', from: 2016, to: null, price: [[2016, 300], [2042, 300]], tier: 1, mods: { day: { mood: 0.03 } } },
  { id: 'family-photo', slot: 'decor', name: 'Family photo', from: 2010, to: null, price: [[2010, 100], [2042, 150]], tier: 1, mods: { day: { mood: 0.05 } } },
  { id: 'cat-bed', slot: 'decor', name: "Cat's bed by the desk", from: 2010, to: null, price: [[2010, 300], [2042, 450]], tier: 1, mods: { day: { mood: 0.04, calm: 0.04 } } },
  { id: 'usb-mic', slot: 'mic', name: 'USB microphone', from: 2012, to: null, price: [[2012, 1400], [2042, 1300]], tier: 2, mods: { calls: 1 } }
];
