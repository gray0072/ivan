'use strict';

// City Builder — the game in Swedish: every English text the screens, the HUD and the messages
// show, and its translation. The key is the English text exactly as in the code (or the inner
// HTML of a [data-i18n] element in index.html); {name} marks a value filled in by tr().

const TEXT_SV = {
  // ---------- the start screen ----------
  'Lay roads, build houses, shops and factories, keep your residents happy — and grow a tiny hamlet into the Capital!': 'Bygg vägar, hus, affärer och fabriker, håll invånarna glada — och låt ett litet torp växa till en huvudstad!',
  'Continue': 'Fortsätt',
  'Difficulty': 'Svårighetsgrad',
  'New City': 'Ny stad',
  'Sound': 'Ljud',
  'On': 'På',
  'Off': 'Av',
  'How to play': 'Så spelar du',
  'Pick a building in the toolbar at the bottom and click or tap the map to build it. Every building but a park and a beach needs a <b>road</b> that leads to the highway on the left edge of the map: drag to draw roads. Over water a road becomes a bridge.': 'Välj en byggnad i verktygsfältet längst ner och klicka eller tryck på kartan för att bygga den. Varje byggnad utom en park och en strand behöver en <b>väg</b> som leder till motorvägen vid kartans vänstra kant: dra för att rita vägar. Över vatten blir vägen en bro.',
  'Residents move into <b>houses</b>, work in <b>shops</b> and <b>factories</b> and pay taxes every month. Parks, shops and schools make them happy; factory smoke and too few jobs make them sad. Happy full houses grow bigger.': 'Invånarna flyttar in i <b>hus</b>, jobbar i <b>affärer</b> och <b>fabriker</b> och betalar skatt varje månad. Parker, affärer och skolor gör dem glada; fabriksrök och för få jobb gör dem ledsna. Fulla hus med glada invånare växer.',
  'Tap a building to open its card. Once the city is big enough, most buildings can be <b>upgraded</b> there: a shop into a shopping mall, a fire station into one with a helicopter, a school into a university, and more. The card of the next title has a list of all that can be upgraded now, the best bargain on top.': 'Tryck på en byggnad för att öppna dess kort. När staden har vuxit kan de flesta byggnader <b>uppgraderas</b> där: en butik till ett köpcentrum, en brandstation till en med helikopter, en skola till ett universitet och mer. På kortet för nästa titel finns en lista över allt som kan uppgraderas nu, med det bästa köpet överst.',
  '<b>Mouse:</b> left click builds, drag draws roads, right drag or the arrow keys move the map, the wheel zooms. Keys: R road, H house, S shop, F factory, P park, B bulldozer, Space stops time, Esc pause.': '<b>Mus:</b> vänsterklick bygger, dra för att rita vägar, högerdrag eller piltangenterna flyttar kartan, hjulet zoomar. Tangenter: R väg, H hus, S affär, F fabrik, P park, B bulldozer, mellanslag stoppar tiden, Esc paus.',
  '<b>Phone and tablet:</b> the game goes fullscreen. Tap to build, drag with one finger to move the map (or to draw a road with the road tool), pinch with two fingers to zoom. Big buildings ask for a ✔ before they are built, and the Bulldozer before it takes a building.': '<b>Mobil och surfplatta:</b> spelet visas i helskärm. Tryck för att bygga, dra med ett finger för att flytta kartan (eller rita en väg med vägverktyget), nyp med två fingrar för att zooma. Stora byggnader byggs först efter ✔, och bulldozern river ett hus först efter ✔.',
  '🏆 Records': '🏆 Rekord',
  'Easy': 'Lätt',
  'Medium': 'Medel',
  'Hard': 'Svår',
  '{name} · {pop} residents · {date} · {difficulty}': '{name} · {pop} invånare · {date} · {difficulty}',

  // ---------- the HUD ----------
  'Budget': 'Budget',
  'Stop time (Space)': 'Stoppa tiden (mellanslag)',
  'Normal speed': 'Normal fart',
  'Fast': 'Snabbt',
  'Fastest': 'Snabbast',
  'Show how happy the houses are': 'Visa hur glada invånarna är',
  'Pause (Esc)': 'Paus (Esc)',
  'Build here': 'Bygg här',
  'Cancel': 'Avbryt',
  '{month}, Year {year}': '{month}, år {year}',
  'Jan': 'jan', 'Feb': 'feb', 'Mar': 'mar', 'Apr': 'apr', 'May': 'maj', 'Jun': 'jun',
  'Jul': 'jul', 'Aug': 'aug', 'Sep': 'sep', 'Oct': 'okt', 'Nov': 'nov', 'Dec': 'dec',
  '{y} y {m} mo': '{y} år {m} mån',
  '{n} mo': '{n} mån',
  'Hamlet': 'Torp',
  'Village': 'By',
  'Town': 'Småstad',
  'City': 'Stad',
  'Metropolis': 'Metropol',
  '🔥 Burning: {n}, no fire station near': '🔥 Brinner: {n}, ingen brandstation nära',
  'Show me': 'Visa',

  // ---------- the toolbar ----------
  'Road': 'Väg',
  'House': 'Hus',
  'Shop': 'Affär',
  'Factory': 'Fabrik',
  'Park': 'Park',
  'Fire Station': 'Brandstation',
  'Embankment': 'Vall',
  'School': 'Skola',
  'Stadium': 'Arena',
  'Airport': 'Flygplats',
  'Bulldozer': 'Bulldozer',
  'Gives jobs. Houses nearby are happier.': 'Ger jobb. Husen i närheten blir gladare.',
  'Gives many jobs, but its smoke makes houses nearby unhappy.': 'Ger många jobb, men röken gör husen i närheten ledsna.',
  'Houses nearby are happier. It needs no road.': 'Husen i närheten blir gladare. Den behöver ingen väg.',
  'Its fire truck puts out fires nearby. Houses in its cover feel safer.': 'Brandbilen släcker bränder i närheten. Husen nära känner sig tryggare.',
  'A wall on the shore: a flood does not get past it.': 'En mur vid stranden: översvämningen kommer inte förbi den.',
  'Houses nearby can grow into apartment blocks.': 'Husen i närheten kan växa till höghus.',
  'Football matches! A big happiness bonus for a large area, and new residents come for it.': 'Fotbollsmatcher! Mycket gladare boende i ett stort område, och nya invånare flyttar hit för den.',
  'Removes buildings, roads, ruins and trees. A road gives its price back, a building half of it.': 'Tar bort byggnader, vägar, ruiner och träd. En väg ger hela priset tillbaka, en byggnad halva.',
  // the upgrades (data/buildings.js)
  'Shopping Mall': 'Köpcentrum',
  'Modern Factory': 'Modern fabrik',
  'Big Park': 'Stor park',
  'Helicopter Fire Station': 'Brandstation med helikopter',
  'University': 'Universitet',
  'Arena': 'Inomhusarena',
  'International Airport': 'Internationell flygplats',
  'A big mall: many more jobs, and houses in a wider area are happier.': 'Ett stort köpcentrum: många fler jobb, och husen i ett större område blir gladare.',
  'Twice the jobs, and a filter on the chimney: much less smoke.': 'Dubbelt så många jobb och ett filter på skorstenen: mycket mindre rök.',
  'A playground and a fountain: houses in a wider area are even happier.': 'En lekplats och en fontän: husen i ett större område blir ännu gladare.',
  'A fire helicopter flies straight to fires twice as far away, no road needed. The truck still drives to the near ones.': 'En brandhelikopter flyger raka vägen till bränder dubbelt så långt bort, ingen väg behövs. Brandbilen kör fortfarande till de nära.',
  'New residents come to study here. Many jobs, and houses in a wide area are happier and can grow into apartment blocks.': 'Nya invånare flyttar hit för att studera. Många jobb, och husen i ett stort område blir gladare och kan växa till höghus.',
  'A covered arena with matches and concerts all year: even happier houses in a huge area, and even more new residents.': 'En inomhusarena med matcher och konserter året runt: ännu gladare hus i ett jättestort område, och ännu fler nya invånare.',
  'Big planes from all over the world: even more new residents and many more jobs.': 'Stora plan från hela världen: ännu fler nya invånare och många fler jobb.',
  '{tool} opens when the city becomes a {title}': '{tool} blir tillgänglig när staden blir en {title}',
  'opens at {title}': 'öppnas vid {title}',

  // ---------- building: why not ----------
  'Not unlocked yet': 'Inte upplåst än',
  'Outside the map': 'Utanför kartan',
  'Can\'t build on water': 'Det går inte att bygga på vatten',
  'Something is already here': 'Här finns redan något',
  'Flooded': 'Översvämmat',
  'Only on the shore, next to water': 'Bara på stranden, intill vattnet',
  'Repair it first': 'Laga den först',
  'Nothing to remove here': 'Inget att ta bort här',
  'Can\'t build a road here': 'Här går det inte att bygga väg',

  // ---------- the building card ----------
  'Cottage': 'Stuga',
  'Apartment block': 'Höghus',
  'Ruins': 'Ruiner',
  'Residents': 'Invånare',
  'Level': 'Nivå',
  'Happiness': 'Glädje',
  'Shop nearby': 'Affär i närheten',
  'Park nearby': 'Park i närheten',
  'School nearby': 'Skola i närheten',
  'Stadium nearby': 'Arena i närheten',
  'Factory smoke': 'Fabriksrök',
  'Airport noise': 'Flygbuller',
  'Fire station nearby': 'Brandstation i närheten',
  'Not enough jobs': 'För få jobb',
  'High taxes': 'Höga skatter',
  'Low taxes': 'Låga skatter',
  'Damaged': 'Skadat',
  'Happy and full — it will grow soon!': 'Glatt och fullt — snart växer det!',
  'Needs a school nearby to become an apartment block.': 'Behöver en skola i närheten för att bli ett höghus.',
  'Workers': 'Anställda',
  'No road to the highway: nobody can get here.': 'Ingen väg till motorvägen: ingen kan ta sig hit.',
  'On fire!': 'Det brinner!',
  'Damaged: it does not work until it is repaired.': 'Skadat: fungerar inte förrän det är lagat.',
  'Repair': 'Laga',
  'Clear': 'Röj',
  'Demolish': 'Riv',
  'Upgrade': 'Uppgradera',

  // ---------- the budget ----------
  'Last month': 'Förra månaden',
  'Taxes from residents': 'Skatt från invånare',
  'Taxes from businesses': 'Skatt från företag',
  'Roads and bridges': 'Vägar och broar',
  'Parks and services': 'Parker och tjänster',
  'Jobs': 'Jobb',
  'Without a job': 'Utan jobb',
  'Tax': 'Skatt',
  'Normal is {n} %. Every percent more makes the residents less happy, and in a big city some of them do not pay it.': 'Normalt är {n} %. Varje procent till gör invånarna mindre glada, och i en stor stad betalar inte alla den.',

  // ---------- the dialogs ----------
  '⏸ Paused': '⏸ Paus',
  'Main Menu': 'Huvudmeny',
  '{name} is now a {title}!': '{name} är nu en {title}!',
  'It took': 'Det tog',
  'Best ({difficulty})': 'Bäst ({difficulty})',
  '🏆 New record!': '🏆 Nytt rekord!',
  'Cheats were used — this city doesn\'t count for the records.': 'Fusk har använts — den här staden räknas inte till rekorden.',
  'Start a new city?': 'Börja en ny stad?',
  'Your saved city {name} will be lost.': 'Din sparade stad {name} försvinner.',
  'Yes, a new city': 'Ja, en ny stad',

  // ---------- messages ----------
  '🔥 A fire, and no fire station near! It may jump to the next building.': '🔥 Det brinner, och ingen brandstation i närheten! Elden kan hoppa till huset bredvid.',
  'A building burned down. Build a fire station nearby!': 'En byggnad brann ner. Bygg en brandstation i närheten!',
  'The water has gone down. Repair the damaged buildings.': 'Vattnet har sjunkit undan. Laga de skadade byggnaderna.',
  'The water has gone down. Nothing was damaged!': 'Vattnet har sjunkit undan. Inget skadades!',
  'Cheat: the city is a {title}': 'Fusk: staden är en {title}',
  'Cheat: +$10 000': 'Fusk: +$10 000',
  'Cheat: a fire': 'Fusk: en brand',
  'Cheat: a flood': 'Fusk: en översvämning',
  'Cheat: every house grows': 'Fusk: alla hus växer',
  'Cheat: every building unlocked': 'Fusk: alla byggnader upplåsta',
  'Cheat: every building upgraded': 'Fusk: alla byggnader uppgraderade',

  // ---------- the newcomers: the People card, its banners, the milestone dialog ----------
  '<b>Newcomers:</b> the number next to the population says how many people want to move in every month. Free jobs, happy residents, a bigger title and attractions (a stadium, a university, an airport) draw more of them; without a free home they drive on. Tap it to see what to do next.': '<b>Nyinflyttade:</b> siffran bredvid folkmängden visar hur många som vill flytta in varje månad. Lediga jobb, glada invånare, en finare titel och sevärdheter (en arena, ett universitet, en flygplats) lockar fler; utan ett ledigt hem åker de vidare. Tryck på den för att se vad du kan göra.',
  'Who moves in, and why': 'Vilka som flyttar in, och varför',
  'People': 'Invånarna',
  'Newcomers: {n} a month': 'Nyinflyttade: {n} i månaden',
  'Not enough homes: last month {n} of the newcomers drove on.': 'För få hem: förra månaden åkte {n} av de nya vidare.',
  'The free homes are too unhappy to live in: last month {n} of the newcomers drove on.': 'De lediga hemmen är för olyckliga att bo i: förra månaden åkte {n} av de nya vidare.',
  'No work for {n} of your residents.': '{n} av dina invånare saknar jobb.',
  'The residents are not happy: {n} of 100.': 'Invånarna är inte glada: {n} av 100.',
  'Build houses': 'Bygg hus',
  'Build a factory': 'Bygg en fabrik',
  'Build a shop': 'Bygg en affär',
  'Show the faces': 'Visa ansiktena',
  'Would bring more people: {list}': 'Skulle locka fler: {list}',
  'The highway': 'Motorvägen',
  'Free jobs': 'Lediga jobb',
  'Happy residents': 'Glada invånare',
  'Unhappy residents': 'Missnöjda invånare',
  'Free homes': 'Lediga hem',
  'Nobody wants to live there': 'Ingen vill bo där',
  '{n} places': '{n} platser',
  'This city was started under the old rules, so it doesn\'t count for the records.': 'Den här staden började med de gamla reglerna, så den räknas inte för rekorden.',
  // ---------- the first steps, a house nobody wants, the upgrade's table, the tax's effect ----------
  'Close': 'Stäng',
  'Draw a road from the highway': 'Dra en väg från motorvägen',
  'Build houses along it': 'Bygg hus längs den',
  'Give them work:': 'Ge dem jobb:',   // context: them: the people of the houses just built; two buttons follow, a shop or a factory
  'Factory, away from the houses': 'Fabrik, långt från husen',
  'Smoke would reach {n} houses': 'Röken skulle nå {n} hus',
  'Nobody wants to live here: {reason} {n}.': 'Ingen vill bo här: {reason} {n}.',
  'Nobody wants to live here.': 'Ingen vill bo här.',
  'It needs happiness {n}.': 'Det krävs glädje {n}.',   // context: how happy a house must be before people move in
  'Lower the tax': 'Sänk skatten',
  'Build a park': 'Bygg en park',
  'Draw a road': 'Dra en väg',
  'It grows when it is full and its happiness is {n}.': 'Det växer när det är fullt och glädjen är {n}.',
  'It will grow when the city has work for everyone.': 'Det växer när staden har jobb åt alla.',
  'You need {cost} more.': 'Det fattas {cost}.',
  'Now': 'Nu',   // context: the upgrade table's column: the figures of the building as it is
  'After': 'Efter',   // context: the upgrade table's column: the building's figures after the upgrade
  'Reach, tiles': 'Räckvidd, rutor',
  'Happiness of the houses': 'Husens glädje',
  'Newcomers a month': 'Nyinflyttade i månaden',
  'Upkeep a month': 'Underhåll i månaden',
  'At {n} %:': 'Vid {n} %:',   // context: n: the tax; the lines under it say what this tax does
  'Money every month': 'Pengar varje månad',
  'Left over': 'Blir över',   // context: last month's taxes minus upkeep
  // ---------- more things a mistake is put right with: the words of the chips, the way-out card (ui/wayout.js) and the building card ----------
  'More money at the start, more newcomers, higher taxes, cheaper upkeep, and disasters are rare. After {n} months in debt the region helps.': 'Mer pengar från början, fler nyinflyttade, högre skatter, billigare drift och sällan olyckor. Efter {n} månader i skuld hjälper regionen till.',
  'A normal city: some fires and floods. After {n} months in debt the region helps.': 'En vanlig stad: några bränder och översvämningar. Efter {n} månader i skuld hjälper regionen till.',
  'Little money, fewer newcomers, lower taxes, costly upkeep, frequent disasters. After {n} months in debt the region helps, but only a little.': 'Lite pengar, färre nyinflyttade, lägre skatter, dyr drift och ofta olyckor. Efter {n} månader i skuld hjälper regionen till, men bara lite.',
  '<b>When something goes wrong</b>, a ⚠ sign under the top bar says what, and a tap on it shows the ways out. Almost every mistake can be put right: a building can be closed and opened again, moved, or undone in the month it was built; what burnt down is rebuilt for half the price, and its residents wait for it. If the debt lasts too long, the region helps.': '<b>När något går fel</b> visar en ⚠-skylt under den övre raden vad det är, och ett tryck på den visar vägarna ut. Nästan alla misstag går att rätta till: en byggnad kan stängas och öppnas igen, flyttas eller ångras samma månad som den byggdes; det som brunnit ner byggs upp igen för halva priset, och de boende väntar på det. Om skulden varar för länge hjälper regionen till.',
  '🤝 With the region\'s help.': '🤝 Med hjälp av regionen.',
  '🤝 With the region\'s help: {n}': '🤝 Med hjälp av regionen, gånger: {n}',
  '🤝 helped by the region: {n}': '🤝 hjälp av regionen, gånger: {n}',
  'Not enough money: {cost} more needed': 'Pengarna räcker inte: {cost} till behövs',
  'Open it first': 'Öppna den först',
  'It can\'t be moved': 'Den går inte att flytta',
  'Its firefighters are out at a fire': 'Brandmännen är ute på en brand',
  'Wait until the water has gone down': 'Vänta tills vattnet har sjunkit undan',
  'Pick a new place': 'Välj en ny plats',
  'Pick the new place': 'Välj den nya platsen',
  'Repaired: {n}': 'Reparerat: {n}',
  'Repaired: {n} of {all}. {cost} more for the rest.': 'Reparerat: {n} av {all}. {cost} till för resten.',
  'Rebuilt: {n}': 'Återuppbyggt: {n}',
  'Rebuilt: {n} of {all}. {cost} more for the rest.': 'Återuppbyggt: {n} av {all}. {cost} till för resten.',
  'Closed: no upkeep until it opens again.': 'Stängt: ingen drift att betala förrän det öppnas igen.',
  'The tax is now {n} %.': 'Skatten är nu {n} %.',
  'Move the factory': 'Flytta fabriken',
  'Residents who wait for it: {n}. Months left: {m}.': 'Boende som väntar på det: {n}. Månader kvar: {m}.',   // context: it: the burnt house; they come back when it is rebuilt in time
  'Residents who wait for the repair: {n}. Months left: {m}.': 'Boende som väntar på reparationen: {n}. Månader kvar: {m}.',
  'Residents who wait for a road: {n}. Months left: {m}.': 'Boende som väntar på en väg: {n}. Månader kvar: {m}.',
  'Residents who wait until it has grown back: {n}. Months left: {m}.': 'Boende som väntar tills huset har vuxit igen: {n}. Månader kvar: {m}.',
  'Coming home this month: {n}.': 'Kommer hem den här månaden: {n}.',
  'Houses in its smoke: {n}.': 'Hus i dess rök: {n}.',   // context: a factory's smoke
  'Houses in its noise: {n}.': 'Hus i dess buller: {n}.',   // context: an airport's noise
  'No house in its reach: nobody is happier for it.': 'Inget hus i närheten: ingen blir gladare av den.',
  'Nothing in its reach: it protects nobody.': 'Inget i närheten: den skyddar ingen.',   // context: a fire station
  'Closed: no upkeep, no jobs, no effect.': 'Stängt: ingen drift, inga jobb, ingen nytta.',
  'Open again': 'Öppna igen',
  'Its firefighters are on their way back. Months left: {n}.': 'Brandmännen är på väg tillbaka. Månader kvar: {n}.',
  '{cost} a month': '{cost} i månaden',
  'Move': 'Flytta',
  '{cost} more needed': '{cost} till behövs',
  'Undo': 'Ångra',   // context: a building of this month taken back for its whole price
  '{back} of {price}': '{back} av {price}',   // context: the money that comes back, of the price that was paid
  'Burnt down.': 'Nerbrunnet.',
  'Rebuild': 'Bygg upp igen',
  'It comes back as: {name}.': 'Det kommer tillbaka som: {name}.',   // context: name: a cottage, a house or an apartment block
  'It comes back as it was, for half the price.': 'Den kommer tillbaka som den var, för halva priset.',
  'Built this month: Undo gives the whole price back.': 'Byggt den här månaden: Ångra ger hela priset tillbaka.',
  'The region had to help': 'Regionen fick hjälpa till',   // context: a line of the newcomers' sum: fewer come
  'Some always come by the highway': 'Några kommer alltid med motorvägen',
  'In debt: {cost}': 'I skuld: {cost}',
  'In debt! The region acts next month': 'I skuld! Regionen griper in nästa månad',
  'In debt! The region acts in {n} months': 'I skuld! Regionen griper in om {n} månader',
  'The city loses {cost} a month': 'Staden förlorar {cost} i månaden',
  'Burnt down: {n}': 'Nerbrunna: {n}',
  'Damaged by the flood: {n}': 'Skadade av översvämningen: {n}',
  'Damaged: {n}': 'Skadade: {n}',
  'People are leaving': 'Folk flyttar härifrån',
  'Empty homes: {n}': 'Tomma hus: {n}',
  'Closed by the region: {n}': 'Stängda av regionen: {n}',
  'Residents who wait for their home: {n}. Months left: {m}. After that they are gone.': 'Boende som väntar på sitt hem: {n}. Månader kvar: {m}. Sedan är de borta.',
  'The city is in debt': 'Staden är i skuld',
  '{cost} in hand': '{cost} i kassan',   // context: the city's money now
  'Next month the region steps in: it pays the debt, closes your dearest buildings, and fewer people come for a while.': 'Nästa månad griper regionen in: den betalar skulden, stänger dina dyraste byggnader, och en tid kommer färre människor.',
  'In {n} months the region steps in: it pays the debt, closes your dearest buildings, and fewer people come for a while.': 'Om {n} månader griper regionen in: den betalar skulden, stänger dina dyraste byggnader, och en tid kommer färre människor.',
  'The city earns again. Months until the debt is paid: {n}.': 'Staden tjänar pengar igen. Månader tills skulden är betald: {n}.',
  'The debt neither grows nor shrinks.': 'Skulden varken växer eller krymper.',
  'The city spends more than it earns': 'Staden gör av med mer än den tjänar',
  'It is in debt next month.': 'Nästa månad är den i skuld.',
  'It is in debt in {n} months.': 'Om {n} månader är den i skuld.',
  'After {n} months in debt the region steps in: it closes buildings for you, and fewer people come for a while.': 'Efter {n} månader i skuld griper regionen in: den stänger byggnader åt dig, och en tid kommer färre människor.',
  'Rebuild them for half the price. A home comes back one level lower.': 'Bygg upp dem igen för halva priset. Ett hus kommer tillbaka en nivå lägre.',
  'What is damaged does not work until it is repaired.': 'Det som är skadat fungerar inte förrän det är reparerat.',
  'Residents not long ago: {was}. Now: {now}.': 'Invånare nyligen: {was}. Nu: {now}.',
  'Fewer residents pay fewer taxes. This helps the most:': 'Färre invånare betalar mindre skatt. Det här hjälper mest:',   // context: the ways out follow as buttons
  'Nobody has moved in for half a year.': 'Ingen har flyttat in på ett halvår.',
  'Their streets cost money every month and nobody there pays taxes.': 'Gatorna där kostar pengar varje månad och ingen där betalar skatt.',
  'The region has helped the city': 'Regionen har hjälpt staden',
  'It paid the debt of {debt} and left {cost}.': 'Den betalade skulden på {debt} och lämnade {cost}.',
  'Buildings it closed: {n}.': 'Byggnader den stängde: {n}.',
  'Fewer newcomers a month: {n}. Months of that left: {m}.': 'Färre nyinflyttade i månaden: {n}. Månader kvar: {m}.',
  'newcomers {n}': 'nyinflyttade {n}',   // context: n: with a plus or a minus, more or fewer a month
  'jobs {n}': 'jobb {n}',   // context: n: with a plus or a minus: how many more or fewer residents have work
  'Close: {list}': 'Stäng: {list}',
  'less happy houses: {n}': 'mindre glada hus: {n}',
  'open again: {cost}': 'öppna igen: {cost}',
  'Open again: {list}': 'Öppna igen: {list}',
  'Tax {a} % → {b} %': 'Skatt {a} % → {b} %',
  'happiness {n}': 'lycka {n}',
  'Sell empty homes: {n}': 'Sälj tomma hus: {n}',
  'Sell roads nobody needs: {n}': 'Sälj vägar som ingen behöver: {n}',
  'Sell: {list}': 'Sälj: {list}',
  '{cost} now': '{cost} nu',
  'lost: {cost}': 'förlorat: {cost}',   // context: the part of the price that does not come back
  'Rebuild {n} of {all}': 'Bygg upp {n} av {all} igen',
  'Rebuild the homes: {n}': 'Bygg upp husen igen: {n}',
  'Rebuild all: {n}': 'Bygg upp allt igen: {n}',
  'Repair {n} of {all}': 'Reparera {n} av {all}',
  'Repair on credit: {n} of {all}': 'Reparera på kredit: {n} av {all}',
  'Rebuild on credit: {n} of {all}': 'Bygg upp på kredit: {n} av {all}',
  'debt: {cost}': 'skuld: {cost}',   // context: the debt the city has after it
  'their people come home: {n}': 'invånare som kommer hem: {n}',
  'months to pay it back: {n}': 'månader att betala tillbaka: {n}',
  'Repair all: {n}': 'Reparera alla: {n}',
  'Build a wall on this shore': 'Bygg en vall vid den här stranden',
  'still in the water\'s reach: {n} of {all}': 'vattnet når ändå {n} av {all}',
  'no flood gets past it': 'ingen översvämning tar sig förbi den',
  'Build a fire station here': 'Bygg en brandstation här',
  'Move: {name}': 'Flytta: {name}',
  'houses in its smoke: {n}': 'hus i dess rök: {n}',
  'homes without a road: {n}': 'hus utan väg: {n}',
  'residents without work: {n}': 'invånare utan jobb: {n}',
  'homes without a park: {n}': 'hus utan park i närheten: {n}',
  'homes without a shop: {n}': 'hus utan affär i närheten: {n}',
  'Nothing to do now: wait a month.': 'Inget att göra nu: vänta en månad.',
  'Time stands still while you decide.': 'Tiden står still medan du bestämmer dig.',

  // ---------- crowded services and third levels ----------
  'Department Store': 'Varuhus',
  'City Garden': 'Stadsträdgård',
  'Everything under one roof: room for very many visitors, and a very wide reach.': 'Allt under ett tak: plats för väldigt många besökare och mycket lång räckvidd.',
  'A big fountain, flowers and a pavilion: the best park, with room for a whole district.': 'En stor fontän, blommor och en paviljong: den bästa parken, med plats för en hel stadsdel.',
  'Big home wants more': 'Stort hus vill ha mer',   // context: a minus in the list of what a house's happiness is made of
  'Room for visitors': 'Plats för besökare',
  'Visitors': 'Besökare',
  'Visitors {n} / {m}: too crowded.': 'Besökare {n} / {m}: för trångt.',
  'Upgrade it, or build one more nearby.': 'Uppgradera, eller bygg en till i närheten.',
  'Build one more nearby.': 'Bygg en till i närheten.',
  'The houses get {a} instead of {b}.': 'Husen får {a} i stället för {b}.',   // context: points of happiness
  'One more': 'Bygg en till',   // context: a button with the price after it: builds another park, shop, school or stadium
  'Show it': 'Visa',   // context: a button: goes to the crowded building on the map
  'Too crowded: {name}': 'För trångt: {name}',
  'Too crowded.': 'För trångt.',
  '{name}: visitors {n} / {m}.': '{name}: besökare {n} / {m}.',
  'Too crowded to make people happy.': 'För trångt för att göra folk glada.',
  '{name} → {next}': '{name} → {next}',   // context: an upgrade: the building now and its next level
  'One more: {name}': 'Bygg en till: {name}',
  '👥 {n} / {m}: too crowded': '👥 {n} / {m}: för trångt',
  'Visitors here: {n} / {m}': 'Besökare här: {n} / {m}',
  '<b>Crowds:</b> a park, a shop, a school, a clinic and a stadium have room for only so many visitors. A 👥 sign over one says that it is too crowded and makes people less happy than it could: upgrade it, or build one more nearby. People in big houses expect more than those in cottages.': '<b>Trängsel:</b> en park, en affär, en skola, en vårdcentral och en arena har bara plats för ett visst antal besökare. Skylten 👥 över en av dem betyder att det är för trångt och att den gör folk mindre glada än den kunde: uppgradera den, eller bygg en till i närheten. De som bor i stora hus vill ha mer än de som bor i stugor.',

  // ---------- titles and the buildings of the city ----------
  'Big City': 'Storstad',
  'Capital': 'Huvudstad',   // context: the last title: the capital city
  'Village Hall': 'Bystuga',
  'Town Hall': 'Rådhus',
  'City Hall': 'Stadshus',
  'Amusement Park': 'Nöjespark',
  'Zoo': 'Djurpark',
  'TV Tower': 'Tv-torn',
  'The heart of the city: more newcomers every month. It grows with the city.': 'Stadens hjärta: fler nyinflyttade varje månad. Den växer med staden.',
  'A clock tower over the roofs: even more newcomers.': 'Ett klocktorn över taken: ännu fler nyinflyttade.',
  'Columns, a green dome and a golden spike: a Capital needs it.': 'Pelare, en grön kupol och en gyllene spira: en huvudstad behöver det.',
  'Families move here for the big wheel: the most newcomers, and happier houses around.': 'Familjer flyttar hit för pariserhjulet: flest nyinflyttade, och gladare hus runt omkring.',
  'The happiest neighbourhood: a big bonus for the houses in a wide area, and new residents come for it.': 'Den gladaste stadsdelen: mycket gladare hus i ett stort område, och nya invånare flyttar hit för den.',
  'Every house in the city is a little happier, wherever it stands. It takes only one tile.': 'Varje hus i staden blir lite gladare, var det än står. Tar bara en ruta.',
  'Amusement park nearby': 'Nöjespark i närheten',
  'Zoo nearby': 'Djurpark i närheten',
  'TV tower': 'Tv-torn',   // context: a line of a house's happiness: the city has a TV tower

  // ---------- what a project does that the others do not ----------
  'Houses near it may grow into apartment blocks.': 'Husen i närheten kan växa till höghus.',
  'The hall gets its dome. {draw} newcomers a month.': 'Rådhuset får sin kupol. {draw} nyinflyttade i månaden.',
  'The most newcomers: {draw} a month.': 'Flest nyinflyttade: {draw} i månaden.',
  'The happiest houses: {happy} for {radius} tiles around.': 'De gladaste husen: {happy} i {radius} rutor runt om.',
  'Every house of the city: {every}. It takes only one tile.': 'Varje hus i staden: {every}. Tar bara en ruta.',

  // ---------- the Next title card, the line under the HUD ----------
  'needs a project': 'behöver ett projekt',   // context: in the title chip: the residents are there, only the building the next title asks for is missing
  'Next title: {title}': 'Nästa titel: {title}',
  'And all of these:': 'Och alla de här:',
  'Enough residents.': 'Tillräckligt med invånare.',
  'Newcomers find no home. Build houses.': 'De nya hittar inget hem. Bygg hus.',
  '{n} newcomers a month: about {m} months.': '{n} nyinflyttade i månaden: ungefär {m} månader.',
  'Nobody moves in now.': 'Ingen flyttar in nu.',
  'It opens: {list}.': 'Den öppnar: {list}.',   // context: it: the next title
  'The title brings {n} newcomers a month.': 'Titeln ger {n} nyinflyttade i månaden.',
  '{cost} saved': '{cost} sparat',
  'the rest in {n} months': 'resten om {n} mån',
  'at today\'s balance never': 'med dagens överskott aldrig',
  'saving for it': 'sparar',   // context: a small label beside the project the player saves for
  'The money is there: tap to build.': 'Pengarna finns: tryck för att bygga.',
  'The money is there: tap to upgrade.': 'Pengarna finns: tryck för att uppgradera.',
  'No free lot {w} × {h}: move or sell something.': 'Ingen ledig tomt {w} × {h}: flytta eller sälj något.',
  'Done': 'Klart',   // context: a project of the next title: it stands and works
  'It has burnt down. Rebuild it.': 'Den har brunnit ner. Bygg upp den.',
  'It is on fire.': 'Den brinner.',
  'It is damaged. Repair it.': 'Den är skadad. Reparera den.',
  'It is closed. Open it again.': 'Den är stängd. Öppna den igen.',
  'It has no road to the highway.': 'Den har ingen väg till motorvägen.',
  'The last title of the game. The city goes on as long as you like.': 'Spelets sista titel. Staden fortsätter så länge du vill.',
  'Saving for: {name}': 'Sparar till: {name}',
  '{name}: the money is there!': '{name}: pengarna finns!',
  '{name}: it does not work': '{name}: fungerar inte',
  'Choose a project for the next title': 'Välj ett projekt för nästa titel',
  'For the next title: {n} projects': 'För nästa titel: {n} projekt',
  'The city has one already': 'Staden har redan en',

  // ---------- the dialog of a title, the end of the game ----------
  '{name} is the Capital!': '{name} är huvudstad!',
  'It began with a road from the highway. Today {n} people live here.': 'Det började med en väg från motorvägen. I dag bor {n} människor här.',
  'Homes': 'Hem',   // context: a figure of the finished city: how many houses it has
  'Other buildings': 'Andra byggnader',
  'People at work': 'I arbete',   // context: a figure of the finished city: how many residents have a job
  'Go on building': 'Bygg vidare',

  // ---------- E1: what the city lives on ----------
  'Office': 'Kontor',
  'Office Tower': 'Kontorstorn',
  'Skyscraper': 'Skyskrapa',
  'Harbour': 'Hamn',
  'Container Port': 'Containerhamn',
  'Hotel': 'Hotell',   // context: one hotel
  'Hotels': 'Hotell',   // context: a line of the budget: what all the hotels earn
  'Grand Hotel': 'Grand Hotel',
  'High-Tech Plant': 'Högteknologisk fabrik',   // context: the third level of a factory: no smoke
  'Many clean jobs and no smoke at all: homes may stand next to it.': 'Många rena jobb och ingen rök alls: hus kan stå alldeles intill.',
  'Many clean jobs on one tile. Far from a university only half of its desks are filled.': 'Många rena jobb på en ruta. Långt från ett universitet är bara hälften av skrivborden bemannade.',
  'Three times the desks on the same tile.': 'Tre gånger så många skrivbord på samma ruta.',
  'The skyline is seen from far away: new residents come for it, and one tile gives work to a whole district.': 'Den syns på långt håll: nya invånare flyttar hit för den, och en enda ruta ger jobb åt en hel stadsdel.',
  'Ships take what the factories make: the more factories and the higher their level, the more money. It stands on the shore, and a flood does it no harm.': 'Fartygen tar det som fabrikerna gör: ju fler fabriker och ju högre nivå, desto mer pengar. Hamnen ligger vid vattnet, och en översvämning skadar den inte.',
  'Big ships and a tall crane: much more money for everything the factories make.': 'Stora fartyg och en hög kran: mycket mer pengar för allt som fabrikerna gör.',
  'Guests pay to see the city. More sights bring more guests; more hotels share them.': 'Gäster betalar för att se staden. Fler sevärdheter ger fler gäster; fler hotell delar på dem.',
  'Suites with a view: every guest pays three times as much.': 'Sviter med utsikt: varje gäst betalar tre gånger så mycket.',
  'Desks {n} / {m}: no university nearby.': 'Skrivbord {n} / {m}: inget universitet i närheten.',   // context: an office: how many of its jobs are filled
  'Desks {n} / {m}: a university is near.': 'Skrivbord {n} / {m}: ett universitet ligger nära.',
  'Build a school here and make it a university.': 'Bygg en skola här och gör den till universitet.',
  'Build a school': 'Bygg en skola',
  'It would earn {cost} a month': 'Den skulle tjäna {cost} i månaden',   // context: it: the harbour or the hotel in the hand
  'One more hotel: {cost} more a month from all hotels': 'Ett hotell till: {cost} mer i månaden från alla hotell',
  'Its upkeep is {cost}.': 'Underhållet är {cost}.',
  'The harbour pays': 'Hamnen betalar',   // context: a line of a factory's table, then $ a month
  'Earns a month': 'Tjänar per månad',
  'No factory works: the ships have nothing to take.': 'Ingen fabrik är igång: fartygen har inget att hämta.',
  'Too few guests to pay for it. Hotels: {n}. Sights: {m}.': 'För få gäster för att betala det. Hotell: {n}. Sevärdheter: {m}.',
  'Close or sell a hotel, or build a new sight.': 'Stäng eller sälj ett hotell, eller bygg en ny sevärdhet.',
  'A new sight brings more guests.': 'En ny sevärdhet ger fler gäster.',
  'Goods of the factories': 'Fabrikernas varor',   // context: a harbour's card: how much the factories make, one for every level
  'Rooms taken': 'Upptagna rum',
  'Sights of the city': 'Stadens sevärdheter',   // context: a hotel's card: how many there are
  'No free place {w} × {h} on the shore: move or sell something there.': 'Ingen ledig plats {w} × {h} vid vattnet: flytta eller sälj något där.',
  'no place': 'ingen plats',   // context: under a tool in place of its price: nowhere to build it
  'desks it fills in the offices: {n}': 'skrivbord den bemannar på kontoren: {n}',   // context: a school that becomes a university
  '<b>What the city lives on:</b> taxes are not everything. A harbour on the shore sells what the factories make. Hotels live on guests, and guests come for sights: a stadium, a zoo, a TV tower … Offices give many clean jobs on one tile, but only near a university are all their desks filled. In a Metropolis the trains of a <b>Central Station</b> bring people for your empty jobs: they move in, or come for the day and pay. Tap the money to see it all and to set the <b>tax</b>: one percent more brings more money, but fewer newcomers and sadder people.': '<b>Vad staden lever på:</b> inte bara skatter. En hamn vid vattnet säljer det som fabrikerna gör. Hotell lever på gäster, och gästerna kommer för sevärdheterna: en arena, en djurpark, ett tv-torn … Kontor ger många rena jobb på en ruta, men bara nära ett universitet är alla skrivbord bemannade. I en metropol tar tågen från <b>Centralstationen</b> hit folk till dina lediga jobb: de flyttar in, eller kommer över dagen och betalar. Tryck på pengarna för att se allt och välja <b>skatt</b>: en procent mer ger mer pengar, men färre nyinflyttade och ledsnare invånare.',

  // ---------- the residents' wishes: the chip, the People card's line (said by people: short, as one speaks) ----------
  'Good news travels': 'Goda nyheter sprids',
  '“{text}”': '”{text}”',
  'A wish': 'En önskan',
  'Later': 'Senare',
  'Done! The thanks come at the end of the month.': 'Klart! Tacket kommer när månaden är slut.',
  'Cheat: a wish': 'Fusk: en önskan',
  // what stands under the words
  'Houses with no park nearby: {n}': 'Hus utan park i närheten: {n}',
  'Houses with no shop nearby: {n}': 'Hus utan affär i närheten: {n}',
  'Houses with no school nearby: {n}': 'Hus utan skola i närheten: {n}',
  'Houses with no clinic nearby: {n}': 'Hus utan vårdcentral i närheten: {n}',
  'Buildings with no fire station nearby: {n}': 'Byggnader utan brandstation i närheten: {n}',
  'Houses in factory smoke: {n}': 'Hus i fabriksrök: {n}',
  'They wish for: {name}': 'De önskar sig: {name}',
  'Too full: {name}': 'För fullt: {name}',
  // a park, a shop, a school, a clinic, a fire station nearby; smoke: the words and the thanks
  'My children have nowhere to play!': 'Mina barn har ingenstans att leka!',
  'Hooray, a park of our own! Thank you!': 'Hurra, en egen park! Tack!',
  'I walk for half an hour to buy bread!': 'Jag går en halvtimme för att köpa bröd!',
  'Fresh bread just round the corner! Thank you!': 'Färskt bröd runt hörnet! Tack!',
  'I ride the bus to school for an hour!': 'Jag åker buss en timme till skolan!',
  'Now I walk to school with my friends!': 'Nu går jag till skolan med mina vänner!',
  'My knees hurt, and the doctor is so far away!': 'Jag har ont i knäna, och det är så långt till doktorn!',
  'The doctor cured my knees. I can dance again!': 'Doktorn botade mina knän. Nu kan jag dansa igen!',
  'If our kitchen catches fire, who will come?': 'Om det brinner i köket, vem kommer då?',
  'Now we sleep well. Thank you!': 'Nu sover vi gott. Tack!',
  'I hang out white sheets and take in grey ones!': 'Jag hänger ut vita lakan och tar in grå!',
  'The air is clean! I open all the windows!': 'Luften är ren! Jag öppnar alla fönster!',
  // the next level of a park and a shop, and services that are too full
  'Just one swing for all of us? I wish for a playground!': 'En enda gunga till oss alla? Jag vill ha en lekplats!',
  'I will play here every day!': 'Här ska jag leka varje dag!',
  'A garden with flowers and a big fountain, what a dream!': 'En trädgård med blommor och en stor fontän, vilken dröm!',
  'Smell the roses! Thank you!': 'Känn doften av rosorna! Tack!',
  'One small shop for all of us? We need a real mall!': 'En liten affär till oss alla? Vi behöver ett riktigt köpcentrum!',
  'So many shops! See you there on Saturday!': 'Så många affärer! Vi ses där på lördag!',
  'I wish we had a store with everything under one roof!': 'Tänk om allt fanns i ett enda varuhus!',
  'I went in for a hat and stayed all day!': 'Jag skulle köpa en hatt och stannade hela dagen!',
  'There is a queue for every swing!': 'Det är kö till varenda gunga!',
  'Now there is a swing for everyone!': 'Nu finns det en gunga till alla!',
  'I stood in line for milk for an hour!': 'Jag köade en timme för mjölk!',
  'No more queues! Thank you!': 'Inga köer längre! Tack!',
  'Three of us sit at one desk!': 'Vi sitter tre vid samma bänk!',
  'I have a desk of my own!': 'Jag har en egen bänk!',
  'The waiting room is full of people who sneeze!': 'Väntrummet är fullt av folk som nyser!',
  'The doctor saw us at once! Thank you!': 'Doktorn tog emot oss direkt! Tack!',
  'We never get tickets for the match!': 'Vi får aldrig biljetter till matchen!',
  'We have tickets! See you at the match!': 'Vi har biljetter! Vi ses på matchen!',
  // something big for the whole city
  'We want to get married. But where?': 'Vi vill gifta oss. Men var?',
  'I never know what time it is. We need a clock tower!': 'Jag vet aldrig vad klockan är. Vi behöver ett klocktorn!',
  'I want to be a doctor. Must I leave the city to study?': 'Jag vill bli läkare. Måste jag flytta för att plugga?',
  'We play football in the street!': 'Vi spelar fotboll på gatan!',
  'A concert in the rain? We need a roof!': 'Konsert i regnet? Vi behöver ett tak!',
  'I want to ride a big wheel!': 'Jag vill åka pariserhjul!',
  'I want to see a real giraffe!': 'Jag vill se en riktig giraff!',
  'My TV shows nothing but snow!': 'Min tv visar bara myrornas krig!',
  'My grandson lives far away. If only he could fly here!': 'Mitt barnbarn bor långt bort. Tänk om han kunde flyga hit!',
  'The whole city came to see it. Thank you!': 'Hela staden kom för att titta. Tack!',

  // ---------- how to play ----------
  '<b>Wishes:</b> now and then a family asks for one small thing: a park, a shop, room at school. Tap the wish and the game shows you where to start. A wish that comes true brings a little money, and for a year more newcomers. You don\'t have to: it goes away by itself, and ✖ puts it aside.': '<b>Önskningar:</b> ibland ber en familj om något litet: en park, en affär, plats i skolan. Tryck på önskan så visar spelet var du kan börja. En uppfylld önskan ger lite pengar och fler inflyttare i ett år. Du måste inte: den försvinner av sig själv, och ✖ lägger den åt sidan.',
  '<b>Titles:</b> the hamlet becomes a Village, a Town, a City, a Big City, a Metropolis and at last the Capital. Each title opens new buildings. From the Town on it asks not only for residents but also for a project: a school, a stadium, a zoo … Tap the title in the top bar to see what it costs and when you will have the money.': '<b>Titlar:</b> torpet blir en by, en småstad, en stad, en storstad, en metropol och till sist huvudstaden. Varje titel öppnar nya byggnader. Från småstaden krävs inte bara invånare utan också ett projekt: en skola, en arena, en djurpark … Tryck på titeln i översta raden för att se vad det kostar och när pengarna räcker.',

  // ---------- the land: kinds of map, water and trees, the announced flood (session S3) ----------
  'Map': 'Karta',
  'Random': 'Slumpad',
  'River': 'Flod',
  'Lakes': 'Sjöar',
  'Forest': 'Skog',
  'Plain': 'Slätt',
  'Another land every time.': 'Ett nytt landskap varje gång.',
  'Homes by the water are happier, but in spring it floods. A bridge leads to the other bank.': 'Hem vid vattnet är lyckligare, men på våren svämmar det över. En bro leder till andra stranden.',
  'Shores everywhere: happy homes by the water, and walls to build against floods.': 'Stränder överallt: lyckliga hem vid vattnet, och vallar att bygga mot översvämningar.',
  'Homes among trees are happier: keep some groves between the streets.': 'Hem bland träd är lyckligare: spara några dungar mellan gatorna.',
  'Free land, but no free happiness: parks and shops from the first street on.': 'Gott om plats, men ingen gratis lycka: parker och butiker från första gatan.',
  'By the water': 'Vid vattnet',
  'Trees nearby': 'Träd i närheten',
  'Beach nearby': 'Strand i närheten',
  'Beach': 'Strand',
  'Sand by the water: happier houses nearby. A flood does it no harm, and it stops no flood. It needs no road.': 'Sand vid vattnet: lyckligare hus i närheten. En översvämning skadar den inte, men den stoppar ingen heller. Den behöver ingen väg.',
  'Plant trees': 'Plantera träd',
  'Young trees on free grass, drawn as a line. In a year they are forest: four of them within two tiles make a house happier.': 'Unga träd på fritt gräs, i en linje. Om ett år är de skog: fyra träd inom två rutor gör ett hus lyckligare.',
  'Trees need a free tile of grass': 'Träd behöver en fri gräsruta',
  'Happiness of a house here: {n}': 'Lyckan i ett hus här: {n}',
  'A house here: very happy': 'Ett hus här: mycket lyckligt',
  'happy': 'lyckligt',
  'nobody moves in': 'ingen flyttar in',
  'A university is near': 'Ett universitet är nära',
  'It can stand here, on the shore': 'Den kan stå här, vid stranden',
  'Houses that would lose their trees: {n}': 'Hus som skulle förlora sina träd: {n}',
  '🌊 The water is over the shore!': '🌊 Vattnet är över stranden!',
  '🌊 The water rises next month. Nothing is in its way.': '🌊 Vattnet stiger nästa månad. Ingen fara.',
  'A flood next month! In danger: {n}': 'Översvämning nästa månad! I fara: {n}',
  'A flood comes next month': 'Nästa månad kommer en översvämning',
  'Buildings the water would reach: {n}. Repairing them: {cost}.': 'Byggnader som vattnet når: {n}. Att laga dem: {cost}.',
  'Homes among them: {n}. Their people wait for the repair, and leave if it takes too long.': 'Hem bland dem: {n}. De boende väntar på reparationen och flyttar om den dröjer för länge.',
  'A wall on the shore keeps the water out for good.': 'En vall vid stranden håller vattnet ute för gott.',
  'A flood can reach it': 'En översvämning kan nå hit',
  'There is no room for a wall before them.': 'Det finns ingen plats för en vall framför dem.',
  'Build the wall by hand': 'Bygg vallen själv',
  '{cost} a tile': '{cost} per ruta',
  'go to the place': 'visa platsen',
  'Drag to draw a road. Every building but a park and a beach needs one. Over water it is a bridge.': 'Dra för att rita en väg. Varje byggnad utom en park och en strand behöver en. Över vatten blir den en bro.',
  '<b>The land:</b> homes by the water and homes among trees are happier, and it costs nothing. With the house tool in your hand the map shows how happy a home would be on every free lot. The kind of map you pick decides how much water and forest there is; from the Town on you can plant trees yourself.': '<b>Landet:</b> hem vid vattnet och hem bland träd är lyckligare, och det kostar inget. Med husverktyget i handen visar kartan hur lyckligt ett hem skulle bli på varje fri tomt. Vilken sorts karta du väljer avgör hur mycket vatten och skog det finns; från Småstad kan du plantera träd själv.',
  'From the Town on watch out for <b>fires</b>: where no fire station is near, a building burns down and the fire can jump to any building that touches it. Hold the Fire Station tool and a 🔥 stands over every building that has no station near. Spring <b>floods</b> are announced a month before, and an embankment on the shore keeps the water out.': 'Från Småstad: se upp för <b>bränder</b>: där ingen brandstation är nära brinner en byggnad ner, och elden kan hoppa till en byggnad som står intill. Håll verktyget Brandstation i handen, så står en 🔥 över varje sådan byggnad. Vårens <b>översvämningar</b> sägs till en månad innan, och en vall på stranden håller vattnet ute.',
  'Watch out for <b>fires</b> (build fire stations) and spring <b>floods</b> (build embankments on the shore).': 'Se upp för <b>bränder</b> (bygg brandstationer) och <b>översvämningar</b> på våren (bygg vallar vid stranden).',

  // ---------- H1: clinics, hospitals, towers ----------
  'Home for residents. Grows into a bigger house, an apartment block and, near a hospital, a tower when its people are happy.': 'Ett hem för invånare. När de som bor där är glada växer det till ett större hus, ett höghus och, nära ett sjukhus, ett bostadstorn.',
  'Clinic': 'Vårdcentral',
  'Hospital': 'Sjukhus',
  'Tower': 'Bostadstorn',   // context: a house of the fourth level, a very tall block of flats; not the TV tower
  'Doctor nearby': 'Läkare i närheten',   // context: a line of a house's happiness: a clinic or a hospital is near
  'A doctor nearby: happier houses. It can become a hospital, and towers grow only near one.': 'En läkare i närheten: gladare hus. Den kan bli ett sjukhus, och bostadstorn växer bara nära ett sådant.',
  'Every four months an apartment block in its reach grows into a tower with 100 residents.': 'Var fjärde månad växer ett höghus i närheten till ett bostadstorn med 100 invånare.',
  'Happy and full. The hospital lets one tower grow every {m} months. Before this one: {n}.': 'Glatt och fullt. Sjukhuset låter ett bostadstorn växa var {m}:e månad. Före detta: {n}.',   // context: a card of an apartment block; {n} is how many blocks grow before it
  'Room in towers': 'Plats i torn',   // context: a line of the clinic's upgrade table: how many more residents the towers round the hospital will hold
  'Towers in its reach': 'Torn i närheten',
  'Apartment blocks that may grow': 'Höghus som kan växa',   // context: a figure of the hospital's card: apartment blocks near it that may become towers
  'A hospital here: {n} apartment blocks may become towers, +{m} residents': 'Ett sjukhus här: {n} höghus kan bli bostadstorn, +{m} invånare',
  'A hospital here: no apartment block to become a tower': 'Ett sjukhus här: inget höghus som kan bli ett bostadstorn',
  'The hospital nearby does not work: no tower can grow here.': 'Sjukhuset i närheten fungerar inte: inget bostadstorn kan växa här.',
  'Needs a hospital nearby to become a tower.': 'Behöver ett sjukhus i närheten för att bli ett bostadstorn.',
  'Needs a hospital nearby to become a tower: the clinic can become one.': 'Behöver ett sjukhus i närheten för att bli ett bostadstorn: vårdcentralen kan bli ett.',
  'Build a clinic': 'Bygg en vårdcentral',
  'Show the clinic': 'Visa vårdcentralen',
  'Build a bridge': 'Bygg en bro',
  'Build a stadium': 'Bygg en arena',
  'Upgrade: {name}': 'Uppgradera: {name}',   // context: a button on a house's card that opens the card of a service near it: a park, a shop …
  'The land here is almost full: grow taller with a hospital, or cross the river.': 'Marken här är nästan full: väx på höjden med ett sjukhus, eller gå över floden.',
  'The land here is almost full: cross the river.': 'Marken här är nästan full: gå över floden.',
  'The land here is almost full: grow taller with a hospital.': 'Marken här är nästan full: väx på höjden med ett sjukhus.',
  'Towers': 'Bostadstorn',   // context: a figure of the finished city: how many towers of flats it has
  '<b>Tall or wide:</b> where a hospital reaches, happy apartment blocks grow into towers with 100 residents each. Put it where the centre of your city should be. Or build a wide city, with bridges over the water: both ways lead to the Capital.': '<b>På höjden eller på bredden:</b> nära ett sjukhus växer glada höghus till bostadstorn med 100 invånare var. Ställ det där stadens centrum ska ligga. Eller bygg staden på bredden, med broar över vattnet: båda vägarna leder till huvudstaden.',

  // ---------- fires that grow (session S5) ----------
  'Burnt down in a year: {n}. No fire station is near them.': 'Nedbrunna på ett år: {n}. Ingen brandstation är nära dem.',   // context: the banner when a building burns down: n buildings in the last twelve months
  'The firefighters will put it out.': 'Brandmännen släcker den.',   // context: the card of a burning building, after "On fire!"
  'No fire station is near, so nobody comes.': 'Ingen brandstation är nära, så ingen kommer.',   // context: the card of a burning building, after "On fire!"
  'The firefighters put the fire out and are mending it. It is ready next month.': 'Brandmännen släckte elden och lagar byggnaden. Den är klar nästa månad.',   // context: it: the building
  'The firefighters are mending it. It is ready next month.': 'Brandmännen lagar den. Den är klar nästa månad.',   // context: it: a building that a title asks for
  'The firefighters are mending it': 'Brandmännen lagar den',   // context: why a building cannot be upgraded or moved now
  'No fire station near: {n}.': 'Utan brandstation nära: {n}.',   // context: the card about burnt buildings: n of them
  'No fire station would come here': 'Hit kommer inga brandmän',   // context: what the fire sign over a building means while a fire station is in the hand
  'Every building has a fire station near': 'Alla byggnader har en brandstation i närheten',
  'Buildings it would protect: {n}': 'Byggnader den skulle skydda: {n}',   // context: the tip at a fire station that is being placed: buildings no other station protects yet
  // ---------- F1: festivals ----------
  'Festivals': 'Fester',   // context: the head of the block on the hall's card
  'Street Fair': 'Gatufest',   // context: a festival at the hall: stalls and dancing; a button with little room
  'Concert': 'Konsert',   // context: a festival at the stadium; a button with little room
  'City Day': 'Stadens dag',   // context: a festival at a landmark, with fireworks; a button with little room
  '{name}: months left {n}': '{name}: {n} månader kvar',   // context: a festival that goes on
  'Newcomers more a month: {n}.': 'Fler nyinflyttade i månaden: {n}.',
  'Its place does not work: nobody comes.': 'Platsen fungerar inte: ingen kommer.',
  'The city rests. Months until the next festival: {n}.': 'Staden vilar. Månader till nästa fest: {n}.',
  'Not during a flood.': 'Inte under en översvämning.',
  'It lasts {n} months, then the city rests for {m}.': 'Den varar i {n} månader, sedan vilar staden i {m}.',   // context: a festival; {n} and {m} are 4
  'A concert needs a stadium.': 'En konsert kräver en arena.',
  'City Day needs an amusement park, a zoo or a TV tower.': 'Stadens dag kräver en nöjespark, en djurpark eller ett tv-torn.',
  'The street fair begins! Cakes, balloons and music!': 'Gatufesten börjar! Kakor, ballonger och musik!',
  'The concerts begin! The whole stadium sings!': 'Konserterna börjar! Hela arenan sjunger!',
  'City Day begins! Look at the sky!': 'Stadens dag börjar! Titta mot himlen!',
  'The street fair is over. The cakes are all eaten!': 'Gatufesten är slut. Alla kakor är uppätna!',
  'The last song is over. Everybody still hums it!': 'Den sista låten är slut. Alla nynnar fortfarande på den!',
  'City Day is over. People talk of nothing else!': 'Stadens dag är slut. Ingen pratar om något annat!',
  'The festival is over: its place is gone.': 'Festen är slut: platsen finns inte längre.',
  'New residents: {n}.': 'Nya invånare: {n}.',   // context: how many people a festival brought
  'A festival brings more people: {name} +{n} a month.': 'En fest lockar fler: {name} +{n} i månaden.',
  'When did we last dance in the street?': 'När dansade vi på gatan senast?',
  '{name}: the place for a festival': '{name}: här kan man ordna en fest',
  'We danced all night! Thank you!': 'Vi dansade hela natten! Tack!',
  'In {n} months': 'Om {n} månader',   // context: the hall's button of the festivals: when the next one may begin
  '<b>Festivals:</b> five of them wait on the card of the hall. A street fair, a concert (it needs a stadium) and a City Day (an amusement park, a zoo or a TV tower) bring more people for some months. The inventors\' show (a university) brings money. The games (an arena) make everybody happy. Then the city rests, so choose what it needs now.': '<b>Fester:</b> fem stycken väntar på bystugans eller rådhusets kort. En gatufest, en konsert (kräver en arena) och Stadens dag (en nöjespark, en djurpark eller ett tv-torn) lockar fler människor i några månader. Uppfinnarmässan (ett universitet) ger pengar. Spelen (en inomhusarena) gör alla glada. Sedan vilar staden, så välj det som den behöver nu.',
  // ---------- S6: the five stars, the records ----------
  'Fast city': 'Snabb stad',   // context: a star of the finished city: its Metropolis came soon
  'Happy city': 'Glad stad',   // context: a star of the finished city
  'Green city': 'Grön stad',   // context: a star of the finished city
  'Safe city': 'Trygg stad',   // context: a star of the finished city
  'Rich city': 'Rik stad',   // context: a star of the finished city
  'Stars': 'Stjärnor',   // context: the five stars of a finished city; a row of the records
  'Stars: {n} of {m}': 'Stjärnor: {n} av {m}',   // context: the head of the card with the five stars
  '{n} of {m}': '{n} av {m}',   // context: after a star sign: how many of the five stars
  'Title': 'Titel',   // context: a small button: back to the card of the next title
  'Titles': 'Titlar',   // context: a small button: the titles won so far
  'A Metropolis within {time}.': 'En metropol inom {time}.',   // context: the star Fast city; {time} is like 18 y 9 mo
  'Too late here: try it in the next city.': 'För sent här: försök i nästa stad.',
  'Average happiness: a low tax, and services with room for all.': 'Genomsnittlig lycka: låg skatt och service med plats för alla.',   // context: the star Happy city; beside it 80 / 85
  'Grown trees. Plant new ones and keep the old.': 'Vuxna träd. Plantera nya och spara de gamla.',   // context: the star Green city; beside it 210 / 400
  'Young trees that still grow: {n}.': 'Unga träd som växer: {n}.',   // context: trees the player planted that do not count yet
  'Months with nothing burnt down or flooded.': 'Månader utan att något brunnit ner eller översvämmats.',   // context: the star Safe city; beside it 12 / 60
  'Left over every month, at a tax of {tax} % or less.': 'Över varje månad med högst {tax} % skatt.',   // context: the star Rich city; beside it $12 000 / $24 000
  'Buildings in danger: {n}.': 'Byggnader i fara: {n}.',   // context: after the star Safe city: no fire station near, or in reach of a flood
  'Your tax: {tax} %.': 'Din skatt: {tax} %.',
  'On Hard not for a city that the region helped.': 'På Svår bara för städer som klarat sig utan regionens hjälp.',   // context: why the stars Fast and Rich cannot be won here
  'Next star: {name}': 'Nästa stjärna: {name}',   // context: the line under the bar; {name} is like Green city
  '⭐ The city has won the star {name}! Stars: {n} of {m}': '⭐ En ny stjärna: {name}! Stjärnor: {n} av {m}',   // context: a message; {name} is like Green city
  'The star {name} has gone for now. Stars: {n} of {m}': 'Stjärnan {name} har slocknat för nu. Stjärnor: {n} av {m}',   // context: a quiet message; it can be won again
  '<b>Stars:</b> a Metropolis can win five stars: fast, happy, green, safe and rich. Tap the title to see what each one asks for. A star can go again and be won again; the records keep the most stars you had at once. Every kind of map and every difficulty has records of its own.': '<b>Stjärnor:</b> en metropol kan vinna fem stjärnor: snabb, glad, grön, trygg och rik stad. Tryck på titeln för att se vad var och en kräver. En stjärna kan slockna och vinnas igen; rekorden sparar flest stjärnor samtidigt. Varje sorts karta och varje svårighetsgrad har egna rekord.',
  'Five stars to win from now on: tap the title to see how.': 'Nu finns fem stjärnor att vinna: tryck på titeln för att se hur.',   // context: the dialog of the Metropolis; the five icons follow
  'The fastest way to each title, the biggest population and the most stars at once. Tap a city to see its figures.': 'Snabbast till varje titel, störst befolkning och flest stjärnor samtidigt. Tryck på en stad för att se dess rekord.',   // context: under the table of the records
  // ---------- what a newcomer sees (session U2) ----------
  'A park near it would help it to grow': 'En park i närheten hjälper det att växa',
  'A shop near it would help it to grow': 'En affär i närheten hjälper det att växa',
  'a park or a shop near helps': 'en park eller affär nära hjälper',
  'it stays small for now': 'förblir litet än så länge',
  'No road here: it will not work': 'Ingen väg här: det fungerar inte',
  'This road does not lead to the highway yet: draw it on.': 'Den här vägen når inte motorvägen än: rita den vidare.',
  'Happiness by the tax': 'Glädje av skatten',
  'no change': 'som vanligt',
  'In {n} months fires and floods may come: a fire station and a wall help.': 'Om {n} månader kan bränder och översvämningar komma: en brandstation och en vall hjälper.',
  'Tap one to make it bigger: {list}': 'Tryck på en byggnad för att göra den större: {list}',
  'Newcomers find no home': 'Nyinflyttade hittar inget hem',
  'No free lot by a road': 'Ingen fri tomt vid en väg',
  'Newcomers find no home, the land is full': 'Inget hem för nya, och marken är full',
  'Nobody wants the free homes': 'Ingen vill bo i de lediga hemmen',
  'Residents without work: {n}': 'Invånare utan jobb: {n}',
  'One of these is done, that is enough:': 'Ett av dem är klart, det räcker:',
  'And a project:': 'Och ett projekt:',
  'It can be rebuilt for half the price. A home comes back one level lower.': 'Den kan byggas upp igen för halva priset. Ett hem kommer tillbaka en nivå lägre.',
  'Rebuild it': 'Bygg upp den igen',
  'Repair it': 'Reparera den',
  'buildings it would protect: {n}': 'byggnader den skulle skydda: {n}',
  // ---------- the World Fair, the Old Town Square, the residents' money box (session G2) ----------
  'World Fair': 'Världs\u00ADutställning',
  'Old Town Square': 'Gamla torget',
  'Houses round the square stay small, and people come to see them.': 'Husen runt torget förblir små, och folk kommer för att se dem.',
  'Every hall shows what your city has: the more you have, the more people come.': 'Varje hall visar vad din stad har: ju mer du har, desto fler kommer.',
  'Every next hall is dearer. Open the best one first!': 'Varje ny hall är dyrare. Öppna den bästa först!',
  'Machine Hall': 'Maskinhallen',   // context: a hall of the World Fair
  'Hall of Ideas': 'Idéhallen',
  'World Hall': 'Världshallen',   // context: its guests come from the whole world
  'Tower Hall': 'Tornhallen',
  'Sea Hall': 'Havshallen',
  'Garden Hall': 'Trädgårdshallen',
  'Goods of the factories: {n}': 'Fabrikernas varor: {n}',   // context: on a hall's button, little room
  'Desks in offices: {n}': 'Kontorsplatser: {n}',
  'Guests in hotels: {n}': 'Hotellgäster: {n}',
  'Residential towers: {n}': 'Bostadstorn: {n}',
  'Residents over the water: {n}': 'Boende över vattnet: {n}',
  'City Gardens: {n}': 'Stadsträdgårdar: {n}',
  'More goods from factories make it stronger.': 'Mer varor från fabrikerna gör den starkare.',
  'More office desks near a university make it stronger.': 'Fler kontorsplatser nära ett universitet gör den starkare.',
  'More guests in the hotels make it stronger.': 'Fler gäster på hotellen gör den starkare.',
  'More residential towers make it stronger.': 'Fler bostadstorn gör den starkare.',
  'More residents on the other bank make it stronger.': 'Fler boende på andra stranden gör den starkare.',
  'More City Gardens make it stronger.': 'Fler stadsträdgårdar gör den starkare.',
  'Halls': 'Hallar',   // context: how many of the fair's six are open: Halls 2 / 6
  'Choose a hall. Each costs {cost} now.': 'Välj en hall. Var och en kostar {cost} nu.',
  'All six halls are open!': 'Alla sex hallarna är öppna!',
  'This land has no other bank.': 'Det här landet har ingen andra strand.',
  'It is as strong as a hall can be.': 'Starkare kan en hall inte bli.',
  'It opens when it brings {n} newcomers a month.': 'Den kan öppnas när den ger {n} nyinflyttade i månaden.',
  'This hall would bring too few people yet': 'Den här hallen skulle locka för få än',
  'Open: {name}': 'Öppna: {name}',   // context: a hall of the fair, its price follows
  'People come for its halls: {n} a month': 'Folk kommer för hallarna: {n} i månaden',
  'Small houses round it': 'Små hus runt om',   // context: how many of them are lived in
  'Houses that stay small: {n}': 'Hus som förblir små: {n}',
  '{n} newcomers a month': '{n} nyinflyttade i månaden',   // context: n: with a plus
  'Too few small houses near: nobody would come': 'För få små hus nära: ingen skulle komma',
  'It stays small: the Old Town Square is near.': 'Det förblir litet: Gamla torget ligger nära.',   // context: a house
  'Built this month: Undo gives the whole price back, and the homes that made room for it.': 'Byggt den här månaden: Ångra ger hela priset tillbaka, och hemmen som stod här.',
  'Pull down and build': 'Riv och bygg',   // context: the button ✔ where homes would have to go
  'Homes that would go: {n}, residents: {m}': 'Hem som skulle rivas: {n}, boende: {m}',
  'Buildings that would go: {n}': 'Byggnader som skulle rivas: {n}',
  'No free place {w} × {h}. Homes that would have to go: {n}. Tap to see them.': 'Ingen ledig plats {w} × {h}. Hem som måste rivas: {n}. Tryck för att se dem.',
  'No free place {w} × {h}. Buildings that would have to go: {n}. Tap to see them.': 'Ingen ledig plats {w} × {h}. Byggnader som måste rivas: {n}. Tryck för att se dem.',
  'The project is missing, so the residents collect for it: {cost} a month.': 'Bara projektet fattas, så invånarna samlar till det: {cost} i månaden.',
  'You have the people but not the money? The residents collect it for you.': 'Har du folket men inte pengarna? Invånarna samlar ihop dem åt dig.',
  'The residents have put by': 'Invånarna har sparat',
  'The residents collect: {name}': 'Invånarna samlar till: {name}',   // context: money for a project; its name follows
  'The residents collect': 'Invånarna samlar',   // context: a sum follows
  'The money is there: choose a project': 'Pengarna finns: välj ett projekt',
  'The money is there: tap to choose a hall.': 'Pengarna finns: tryck och välj en hall.',
  'No hall would bring enough people yet: tap to see what they need.': 'Ingen hall skulle locka tillräckligt många än: tryck för att se vad de behöver.',
  'World Fair with {n} halls': 'Världsutställning med {n} hallar',
  'Halls open: {n} of {m}.': 'Öppna hallar: {n} av {m}.',
  'First its grounds, then the halls you choose.': 'Först området, sedan hallarna du väljer.',
  'Your homes stand empty: build work, not homes': 'Dina hem står tomma: bygg jobb, inte hem',
  '<b>The World Fair:</b> the Capital asks for a fair with three halls. Every hall shows what your city has: the more you have, the more people come. Every next hall is dearer, so open the best one first! Houses round an <b>Old Town Square</b> stay small, and people come to see them. And when you have the people for a title but not the money for its project, the residents collect it for you.': '<b>Världsutställningen:</b> huvudstaden behöver en utställning med tre hallar. Varje hall visar vad din stad har: ju mer du har, desto fler kommer. Varje ny hall är dyrare, så öppna den bästa först! Husen runt <b>Gamla torget</b> förblir små, och folk kommer för att se dem. Och om du har folket för en titel men inte pengarna till projektet, samlar invånarna ihop dem åt dig.',
  // ---------- G3: the Central Station, two festivals, the tax a percent at a time, what can be upgraded ----------
  'Central Station': 'Central\u00ADstation',
  'Trains bring people for your empty jobs: do they move in, or come for the day and pay?': 'Tågen tar hit folk till dina lediga jobb: ska de flytta in, eller komma över dagen och betala?',   // context: the station's card, over its two buttons
  'They move in': 'De flyttar in',   // context: a button of the station: its train brings new residents
  'They come for the day': 'De kommer över dagen',   // context: a button of the station: they work and pay, but do not live here
  'Almost every job is taken: nobody has a reason to come. Build work.': 'Nästan alla jobb är tagna: ingen har skäl att komma. Bygg jobb.',
  'The trains are full. More empty jobs bring no more.': 'Tågen är fulla. Fler lediga jobb ger inte fler människor.',
  'The more jobs are empty, the more people come.': 'Ju fler lediga jobb, desto fler människor kommer.',
  'Its trains today: {a}, or {b}': 'Tågen i dag: {a}, eller {b}',   // context: a: newcomers a month, b: money a month
  'Trains': 'Tåg',   // context: a line of the budget: what the people who come for the day pay
  'No new land: a school becomes one. {draw} newcomers a month. It opens the Inventors\' Show, and offices need one near.': 'Ingen ny mark: en skola byggs om. {draw} nyinflyttade i månaden. Öppnar uppfinnarmässan, och kontor behöver ett nära sig.',
  'Happier houses in a wide area: {happy}. {draw} newcomers a month. It opens the Concert.': 'Gladare hus i ett stort område: {happy}. {draw} nyinflyttade i månaden. Öppnar konserten.',
  'No new land: a stadium becomes one. Happier houses, no noise. It opens the Games.': 'Ingen ny mark: en arena byggs om. Gladare hus, inget buller. Öppnar spelen.',
  'The most newcomers: {draw} a month. The hotels get more guests. It is loud and takes {w} × {h} tiles.': 'Flest nyinflyttade: {draw} i månaden. Hotellen får fler gäster. Den bullrar och tar {w} × {h} rutor.',
  'Planes bring more new residents every month, and more guests for the hotels — but they are loud.': 'Flygplanen tar hit fler nya invånare varje månad och fler gäster till hotellen — men de låter mycket.',
  'One is enough for the title. Each opens something of its own.': 'Ett räcker för titeln. Vart och ett öppnar något eget.',   // context: over the projects of a title, of which the city needs one
  'Inventors\' Show': 'Uppfinnarmässa',   // context: a festival at a university; a button with little room
  'The Games': 'Spelen',   // context: a festival of sport at the arena, like the Olympic Games; a button with little room
  'The inventors\' show needs a university.': 'Uppfinnarmässan behöver ett universitet.',
  'The games need an arena.': 'Spelen behöver en inomhusarena.',
  'The inventors\' show begins! Balloons, sparks and strange machines!': 'Uppfinnarmässan börjar! Ballonger, gnistor och konstiga maskiner!',
  'The inventors\' show is over. Every machine has found a buyer!': 'Uppfinnarmässan är slut. Varje maskin har fått en köpare!',
  'The games begin! The whole city runs and cheers!': 'Spelen börjar! Hela staden springer och hejar!',
  'The games are over. Everybody has won something!': 'Spelen är slut. Alla har vunnit något!',
  'It brings {cost} a month.': 'Den ger {cost} i månaden.',   // context: the inventors' show that goes on
  'Every home is happier: {n}.': 'Alla hem är gladare: {n}.',   // context: the games that go on; n: with a plus
  'It brought {cost}.': 'Den gav {cost}.',   // context: the inventors' show that is over
  'One percent more: more money, fewer newcomers.': 'En procent mer: mer pengar, färre nyinflyttade.',   // context: the budget card, over two buttons: a percent less, a percent more
  'The next title waits for people, not for money. A lower tax brings them.': 'Nästa titel väntar på människor, inte på pengar. En lägre skatt lockar dem.',
  'Full homes that this tax keeps from growing': 'Fulla hem som skatten hindrar från att växa',
  'Your tax is {tax}\u00a0%. At {n}\u00a0%:': 'Din skatt är {tax}\u00a0%. Vid {n}\u00a0%:',   // context: the People card
  'homes that would grow: {n}': 'hem som skulle växa: {n}',
  'What can be upgraded now': 'Vad kan uppgraderas nu',   // context: a button and the head of a card
  'The best bargain stands on top.': 'Det bästa köpet står överst.',
  'What each brings every month:': 'Vad varje sak ger i månaden:',
  'Counting …': 'Räknar …',
  'Nothing now: every level the city may have is there. The next title opens more.': 'Inget nu: allt som går är redan uppgraderat. Nästa titel öppnar mer.',
  'towers: {n}': 'torn: {n}',   // context: the towers a hospital would let grow: a figure with little room
  'homes: {n}': 'hem: {n}',   // context: homes that would be happier: a figure with little room, after 😊
  'jobs: {n}': 'jobb: {n}',   // context: n: with a plus; a figure with little room
  'in {n} months': 'om {n} månader',   // context: when the money for it is there
};
