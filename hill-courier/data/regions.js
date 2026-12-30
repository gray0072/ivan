'use strict';

// Hill Courier — the regions of the map: the order, the names, the colours of the map's picture and the places of the five
// deliveries on it (x 0..800, y 0..300, the road goes through them). The deliveries themselves are in data/tracks/. A region
// is shown with its road once its tracks exist and the region before it is delivered (ui/map.js). seed: the endless road of the region is
// the same at every start, so that it can be learned and the ghost of the best run drives along; tools/endless-check.js finds good seeds.
// Every text here is a key of the language tables (checked by tools/texts-check.js).

const REGIONS = [
  { id: 'valley', name: 'Green Valley', weather: 'sun', weatherText: 'a clear day', look: 'hills',
    sky: ['#9bdcf7', '#e9f8e4'], land: ['#a6d978', '#86c65a', '#64ab46'], road: '#e8c48a',
    nodes: [[95, 205], [235, 135], [385, 200], [530, 120], [675, 190]], endless: [385, 70], seed: 3 },
  { id: 'forest', name: 'Mushroom Forest', weather: 'fog', weatherText: 'morning fog', look: 'trees',
    sky: ['#cfe0dc', '#eef2dc'], land: ['#8fbf8a', '#5f9a68', '#3f7a55'], road: '#a07a52',
    nodes: [[95, 130], [230, 205], [380, 130], [530, 210], [675, 140]], endless: [305, 50], seed: 2 },
  { id: 'canyon', name: 'Red Canyon', weather: 'sun', weatherText: 'a hot day', look: 'rocks',
    sky: ['#ffd9a0', '#fff0cf'], land: ['#f0a463', '#d97b45', '#b95a38'], road: '#ffe0a8',
    nodes: [[95, 210], [235, 130], [385, 205], [530, 115], [675, 195]], endless: [385, 65], seed: 3 },
  { id: 'snow', name: 'Snow Pass', weather: 'cold', weatherText: 'cold', look: 'firs',
    sky: ['#b9dcf5', '#f3faff'], land: ['#ffffff', '#dcecf7', '#bcd6ea'], road: '#9db8cf',
    nodes: [[95, 140], [230, 210], [380, 125], [530, 205], [675, 125]], endless: [305, 50], seed: 1 },
  { id: 'volcano', name: 'Kettle Volcano', weather: 'night', weatherText: 'night and heat', look: 'volcano',
    sky: ['#4b3a63', '#c4574a'], land: ['#6d5470', '#54415c', '#3c2f48'], road: '#ffb066',
    nodes: [[95, 215], [235, 145], [385, 215], [530, 135], [675, 210]], endless: [385, 75], seed: 8 },
  { id: 'summit', name: 'Storm Summit', weather: 'wind', weatherText: 'a storm wind', look: 'peaks',
    sky: ['#7b93b8', '#d5e0ec'], land: ['#93a4bd', '#71839f', '#526480'], road: '#e3e8f0',
    nodes: [[95, 230], [235, 175], [385, 205], [530, 120], [675, 65]], endless: [385, 80], seed: 11 },
  { id: 'moon', name: 'The Moon', weather: 'night', weatherText: 'no air at all', look: 'craters', secret: true,
    sky: ['#171430', '#3a3563'], land: ['#d8d5e6', '#b9b5cd', '#9793b0'], road: '#f5f3ff',
    nodes: [[150, 200], [390, 130], [640, 205]], endless: [390, 40], seed: 1 }
];

// the flags of an endless road (m): the next small goal, always near enough. After the last one every 1000 m.
const FLAGS = [100, 200, 300, 450, 600, 800, 1000, 1250, 1500, 1750, 2000, 2500, 3000, 3500, 4000, 5000];
