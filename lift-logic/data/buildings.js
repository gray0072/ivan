'use strict';

// Lift Logic — the campaign's buildings in order: name, floors, the client who gives the missions, the
// interior style and colours, the special rooms of some floors, the newspaper's name and the client's line
// in it (client.interview). The chapters past `ready` are shown on the map as under construction. Read by
// the screens, sim/building.js and the view.

const BUILDINGS = [
  { id: 'grandma', chapter: 1, ready: true, name: 'Grandma\'s House', floors: 3, lift: 'old', style: 'house',
    client: { name: 'Grandma Rosa', look: 'rosa', line: 'This old lift needs a brain. Can you be its brain, Lifty?', interview: 'My cat now rides the lift on her own. I\'m not sure that\'s a good thing.' },
    idea: 'Sequences, repeat, forever', wall: '#f3e2c7', trim: '#b5835a', sky: '#bfe3f5', paper: 'The Rosa Street Post',
    rooms: { 1: 'Bakery downstairs' } },
  { id: 'school', chapter: 2, ready: true, name: 'Maple School', floors: 5, lift: 'standard', style: 'school',
    client: { name: 'Principal Oak', look: 'principal', line: 'Five floors, three hundred kids, one lift. Good luck!', interview: 'The bell rings, and for once nobody is late for class.' },
    idea: 'Conditions, sensing, comparisons', wall: '#e8efd8', trim: '#7a9a4a', sky: '#cdeaf7', paper: 'The Maple School Times',
    rooms: { 1: 'Hall', 3: 'Library', 5: 'Gym' } },
  { id: 'hotel', chapter: 3, ready: true, name: 'Grand Sunrise Hotel', floors: 8, lift: 'standard', style: 'hotel',
    client: { name: 'Ms. Bellamy', look: 'hotelGuest', line: 'Our guests expect five-star lifts, darling.', interview: 'Our guests think the lift reads their minds, darling.' },
    idea: 'Events, the plan, variables', wall: '#f6e6d6', trim: '#b0413e', sky: '#ffd9b3', paper: 'The Hotel Gazette',
    rooms: { 1: 'Lobby', 8: 'Ballroom' } },
  { id: 'hospital', chapter: 4, ready: true, name: 'St. Hope Hospital', floors: 10, lift: 'bed', style: 'hospital',
    client: { name: 'Dr. Patel', look: 'doctor', line: 'In a hospital every second counts. Every single one.', interview: 'Lifty saves us minutes every day. In a hospital, that matters.' },
    idea: 'And, or, not; who goes first; fairness', wall: '#e6f2f5', trim: '#3f8fa3', sky: '#d4ecf7', paper: 'The St. Hope Bulletin',
    rooms: { 1: 'Entrance', 2: 'Physiotherapy', 4: 'Surgery', 9: 'Wards', 10: 'Wards' } },
  { id: 'office', chapter: 5, ready: true, name: 'Glass Tower', floors: 16, lift: 'fast', style: 'office',
    client: { name: 'Mr. Bigwig', look: 'boss', line: 'Two lifts, sixteen floors, zero excuses.', interview: 'The lifts are now the most productive staff in the building.' },
    idea: 'Several lifts, messages, the clock', wall: '#dfe9f2', trim: '#41607f', sky: '#c6def2', paper: 'The Glass Tower Ledger',
    rooms: { 1: 'Lobby', 8: 'Canteen' } },
  { id: 'mall', chapter: 6, ready: true, name: 'Mega Mall', floors: 8, basements: 3, lift: 'glass', style: 'mall',
    client: { name: 'Ms. Sterling', look: 'manager', line: 'Three car park levels, five shop floors, three lifts. Make it shine.', interview: 'Shoppers reach the shops faster, and the car park is calm.' },
    idea: 'Lists, for each, negative numbers', wall: '#fbeee6', trim: '#d0643a', sky: '#ffe0c2', paper: 'The Mega Mall Weekly',
    rooms: { '-3': 'Car park', '-2': 'Car park', '-1': 'Car park', 1: 'Entrance', 4: 'Food court', 5: 'Cinema' } },
  { id: 'eiffel', chapter: 7, ready: true, name: 'Eiffel Tower, Paris', floors: 4, lift: 'pillar', style: 'tower',
    client: { name: 'Madame Durand', look: 'director', line: 'Millions of visitors a year, and every one of them wants to see Paris from the top!', interview: 'Our visitors spend their time on the view, not in the queue.' },
    idea: 'Own blocks with inputs, changing lifts, news from outside', wall: '#efe3cc', trim: '#8a5a2b', sky: '#a9d4f0', paper: 'Le Petit Ascenseur',
    rooms: { 1: 'Ground', 2: 'Brasserie', 3: 'Viewing deck', 4: 'Summit' } },
  { id: 'empire', chapter: 8, ready: true, name: 'Empire State Building, New York', floors: 102, lift: 'sky', style: 'tower',
    client: { name: 'Mr. Russo', look: 'super', line: 'A hundred and two floors, and every New Yorker is in a hurry.', interview: 'A hundred and two floors, and the lifts keep up with New York.' },
    idea: 'Zones, express trips, sorting, SCAN', wall: '#e9e0cf', trim: '#6d5a3f', sky: '#bcd7ee', paper: 'The Empire Express',
    rooms: { 1: 'Lobby', 86: 'Observatory', 102: 'Top deck' } },
  { id: 'burj', chapter: 9, ready: false, name: 'Burj Khalifa, Dubai', floors: 160, idea: 'Two-deck cabins, choose your floor first', style: 'tower' },
  { id: 'skyhook', chapter: 10, ready: false, name: 'Skyhook, the space elevator', floors: 5, idea: 'Everything together', style: 'space' }
];

const BUILDING = {};
for (const b of BUILDINGS) BUILDING[b.id] = b;
