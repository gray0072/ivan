'use strict';

// Kingdoms of Life — the four mentors (spec/learning.md › Mentors). One is picked at random for each new game (or the
// one chosen in the menu, kingdomsOfLife.settings.v1 `mentor`); the hints are the same for all of them (data/hints.js),
// but each has its own portrait (`look`, drawn by art/mentors.js), its greeting and a line about the catastrophe from
// its own science. Names and lines are English, shown through tr(). Used by ui/mentor.js, ui/results.js, the menu.

const MENTORS = {
  ada: { name: 'Dr. Ada Ammon', science: 'palaeontologist', color: '#d9a066',
    look: { skin: '#f2c9a8', hair: '#7a4a2a', style: 'bun', glasses: false, coat: '#e9e2d0', sign: 'fossil' },
    greeting: 'Hi! I am Dr. Ada Ammon. I study fossils, the stones that remember ancient life.',
    catLine: 'Fossils show it: after the glaciation, the survivors filled the empty seas with new species.',
    // session 11f: chapter 2's greeting and catastrophe line (ui/mentor.js Mentor.line)
    lines: { 2: { greeting: 'Welcome back! 80 million years have passed. Look at the shore: plants and animals are leaving the water.',
      catLine: 'Fossils show it: fish with legs and plants on land lived on, but the great reefs did not come back for millions of years.' },
      // session 12f: chapter 3's
      3: { greeting: 'Welcome back! Forests fill the swamps, and something huge moves in the ferns. Look out for the first egg with a shell.',
        catLine: 'Fossils show it: after the Great Dying the seas were almost empty, and it took millions of years to fill them again.' },
      // session 13f: chapter 4 (spec/chapter4.md › 12.3: Ghost Ranch, Lystrosaurus in Antarctica, the ichthyosaurs, Skåne)
      4: { greeting: 'Welcome back! The same Lystrosaurus lived in Africa and in Antarctica: the land is one. Look out for the first dinosaurs.',
        catLine: 'Fossils show it: after the end of the Triassic the crocodiles\' cousins were gone, and the dinosaurs took the land.' },
      // session 14f: chapter 5 (spec/chapter5.md › 12.3: the dinosaurs, Mary Anning, Jehol, Skåne's mosasaur and Sweden's dinosaurs)
      5: { greeting: 'Welcome back! Dinosaurs everywhere, and the first birds among them. Even Skåne had a warm sea with mosasaurs.',
        catLine: 'Fossils show it: only small dinosaurs lived on, the birds. Beside them small mammals, crocodiles and turtles got through.' },
      // session 16f: chapter 6 (spec/chapter6.md › 12.3: Messel, fat and the frozen mammoths, taurine and the sabre-tooth)
      6: { greeting: 'Welcome back! The mammals take the empty world. At Messel in Germany a lake kept a horse with her foal inside.',
        catLine: 'Mammoths lived through the cold under fur and fat. A baby mammoth was found frozen in Siberia, 42 000 years old.' } } },
  otto: { name: 'Professor Otto Oxy', science: 'chemist', color: '#e53935',
    look: { skin: '#f6d2b5', hair: '#cfd8dc', style: 'bald', glasses: true, coat: '#ffffff', sign: 'flask' },
    greeting: 'Hello! I am Professor Otto Oxy. I study atoms and how they join into molecules.',
    catLine: 'Cold water holds more oxygen than warm water: that is why the cold seas stayed alive.',
    // session 11f: chapter 2's greeting and catastrophe line (ui/mentor.js Mentor.line)
    lines: { 2: { greeting: 'Welcome back! Air holds far more oxygen than water. On land the first plants make more of it every day.',
      catLine: 'Warm water holds little oxygen, and bacteria used up the rest. On land the air still had plenty of it.' },
      3: { greeting: 'Welcome back! The air has more oxygen than ever: that is why the insects grow so big. But too much oxygen burns.',
        catLine: 'Carbon dioxide makes water sour, and sour water dissolves limestone shells. That is what the volcanoes did to the sea.' },
      // session 13f: chapter 4 (thin air, the sun, basking and vitamin D)
      4: { greeting: 'Welcome back! The air has less oxygen now, and the sun is hot. Reptiles warm up in it, and sunlight makes vitamin D in skin.',
        catLine: 'The volcanoes sent carbon dioxide and sulfur gas into the air. Sulfur gas and rain make acid rain.' },
      // session 14f: chapter 5 (light, photosynthesis, the food chain's energy, the dark)
      5: { greeting: 'Welcome back! All food starts with light: plants join carbon dioxide and water into sugar. Watch the Light chip.',
        catLine: 'Dust and soot stopped the light. With no photosynthesis no new sugar was made, and the food chain fell from the bottom.' },
      // session 16f: chapter 6 (warm blood burns sugar, fat stores more)
      6: { greeting: 'Welcome back! A warm body burns sugar with oxygen all the time, like a small fire. That is why warm blood costs food.',
        catLine: 'Less carbon dioxide in the air kept less heat in. Svante Arrhenius of Stockholm worked it out in 1896.' } } },
  mira: { name: 'Dr. Mira Micro', science: 'microbiologist', color: '#7e57c2',
    look: { skin: '#c98e62', hair: '#1f1a24', style: 'long', glasses: true, coat: '#e3f2fd', sign: 'cell' },
    greeting: 'Hi! I am Dr. Mira Micro. I study cells and bacteria, the smallest living things.',
    catLine: 'Bacteria lived through the glaciation everywhere: in the cold mud, under the ice and at the black smokers.',
    // session 11f: chapter 2's greeting and catastrophe line (ui/mentor.js Mentor.line)
    lines: { 2: { greeting: 'Welcome back! Lichens, fungi and soil bacteria are turning bare rock into the first soil.',
      catLine: 'Bacteria ate the dead algae and used up the oxygen of the sea. Their cousins on land made the first soil.' },
      3: { greeting: 'Welcome back! Dead trees fall into the swamp water and do not rot: they pile up as peat. Watch the fungi that eat wood.',
        catLine: 'Microbes lived through the Great Dying. Their mats covered the empty sea floor again, as in the oldest times.' },
      // session 13f: chapter 4 (the desert crust, trehalose and tardigrades, coccolithophores, root fungi)
      4: { greeting: 'Welcome back! In the desert, bacteria glue the sand into a crust, and tiny animals dry up and wait for rain.',
        catLine: 'Tiny algae with chalk plates lived through the acid sea. Fungi on the roots kept the plants alive on land.' },
      // session 14f: chapter 5 (chalk, diatoms, mareld, the fungal spike, the fern spike)
      5: { greeting: 'Welcome back! The warm seas are white with chalk made by tiny algae. On a summer night the sea glows: mareld.',
        catLine: 'In the dark, decomposers ate the dead and spores waited. Fungi grew first, then ferns covered the land.' },
      // session 16f: chapter 6 (snow algae, permafrost bacteria, krill)
      6: { greeting: 'Welcome back! Even ice is alive: red algae grow in snow, and bacteria sleep in frozen ground for thousands of years.',
        catLine: 'Krill are as salty inside as the sea, so they do not freeze. Under the sea ice, algae feed the whole polar food chain.' } } },
  leo: { name: 'Dr. Leo Lava', science: 'geologist', color: '#ff7043',
    look: { skin: '#8d5a3b', hair: '#2b2b2b', style: 'short', glasses: false, coat: '#ffe0b2', sign: 'volcano' },
    greeting: 'Hello! I am Dr. Leo Lava. I study rocks, volcanoes and the climate of the Earth.',
    catLine: 'Ice on the land took water from the oceans: so the sea fell and the warm shallow seas dried out.',
    // session 11f: chapter 2's greeting and catastrophe line (ui/mentor.js Mentor.line)
    lines: { 2: { greeting: 'Welcome back! Plants take carbon dioxide out of the air. Watch the CO₂ bar: the climate will change.',
      catLine: 'The forests took carbon dioxide out of the air, and the Earth got colder: ice came back near the South Pole.' },
      3: { greeting: 'Welcome back! The continents are joining into one, Pangaea. Ice lies at the South Pole, and the swamp will not stay wet.',
        catLine: 'The volcanoes of Siberia erupted for a million years. Their carbon dioxide made the climate hot and the sea sour.' },
      // session 13f: chapter 4 (the rift, the CAMP volcanoes, acid rain and kalkning)
      4: { greeting: 'Welcome back! Pangaea is starting to crack in the middle. Your home stands in the crack, where lava will come out.',
        catLine: 'Lava poured out where Pangaea split, and the Atlantic opened there later. Its acid rain made lakes sour, as Sweden\'s lakes once were.' },
      // session 14f: chapter 5 (the drift, the High Sea, the asteroid, the Deccan Traps, Siljan)
      5: { greeting: 'Welcome back! The continents drift apart and the sea is rising. Cross the land bridge while it is still there.',
        catLine: 'A rock 10 km wide hit Mexico. Sweden has an older crater too: the lakes of Siljan in Dalarna lie in it.' },
      // session 16f: chapter 6 (the cooling, CO₂, albedo, the ice over Sweden)
      6: { greeting: 'Welcome back! The Earth is hot now, with palms near the Arctic. Watch the carbon dioxide fall, and the ice come.',
        catLine: 'White ice sends sunlight back, so it gets colder still. Ice up to 3 km thick lay over Sweden, and the land still rises.' } } }
};
const MENTOR_IDS = Object.keys(MENTORS);
