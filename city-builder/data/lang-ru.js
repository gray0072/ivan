'use strict';

// City Builder — the game in Russian: every English text the screens, the HUD and the messages
// show, and its translation. The key is the English text exactly as in the code (or the inner
// HTML of a [data-i18n] element in index.html); {name} marks a value filled in by tr().

const TEXT_RU = {
  // ---------- the start screen ----------
  'Lay roads, build houses, shops and factories, keep your residents happy — and grow a tiny hamlet into the Capital!': 'Прокладывай дороги, строй дома, магазины и фабрики, заботься о жителях — и преврати маленький хутор в столицу!',
  'Continue': 'Продолжить',
  'Difficulty': 'Сложность',
  'New City': 'Новый город',
  'Sound': 'Звук',
  'On': 'Вкл',
  'Off': 'Выкл',
  'How to play': 'Как играть',
  'Pick a building in the toolbar at the bottom and click or tap the map to build it. Every building but a park and a beach needs a <b>road</b> that leads to the highway on the left edge of the map: drag to draw roads. Over water a road becomes a bridge.': 'Выбери здание на панели внизу и нажми на карту, чтобы его построить. Каждому зданию, кроме парка и пляжа, нужна <b>дорога</b>, ведущая к шоссе у левого края карты: дороги рисуются перетаскиванием. Над водой дорога становится мостом.',
  'Residents move into <b>houses</b>, work in <b>shops</b> and <b>factories</b> and pay taxes every month. Parks, shops and schools make them happy; factory smoke and too few jobs make them sad. Happy full houses grow bigger.': 'Жители заселяются в <b>дома</b>, работают в <b>магазинах</b> и на <b>фабриках</b> и каждый месяц платят налоги. Парки, магазины и школы их радуют, а дым фабрик и нехватка работы огорчают. Полные дома со счастливыми жителями растут.',
  'Tap a building to open its card. Once the city is big enough, most buildings can be <b>upgraded</b> there: a shop into a shopping mall, a fire station into one with a helicopter, a school into a university, and more. The card of the next title has a list of all that can be upgraded now, the best bargain on top.': 'Нажми на здание, чтобы открыть его карточку. Когда город подрастёт, большинство зданий там можно <b>улучшить</b>: магазин — в торговый центр, пожарную часть — в часть с вертолётом, школу — в университет, и не только. В карточке следующего звания есть список всего, что можно улучшить сейчас: самое выгодное сверху.',
  '<b>Mouse:</b> left click builds, drag draws roads, right drag or the arrow keys move the map, the wheel zooms. Keys: R road, H house, S shop, F factory, P park, B bulldozer, Space stops time, Esc pause.': '<b>Мышь:</b> левый щелчок строит, перетаскивание рисует дороги, правая кнопка или стрелки двигают карту, колесо приближает. Клавиши: R дорога, H дом, S магазин, F фабрика, P парк, B бульдозер, пробел останавливает время, Esc пауза.',
  '<b>Phone and tablet:</b> the game goes fullscreen. Tap to build, drag with one finger to move the map (or to draw a road with the road tool), pinch with two fingers to zoom. Big buildings ask for a ✔ before they are built, and the Bulldozer before it takes a building.': '<b>Телефон и планшет:</b> игра открывается на весь экран. Нажми, чтобы строить, веди одним пальцем, чтобы двигать карту (или рисовать дорогу, если выбрана дорога), своди и разводи два пальца, чтобы приблизить. Большие здания строятся только после ✔, и бульдозер сносит здание тоже только после ✔.',
  '🏆 Records': '🏆 Рекорды',
  'Easy': 'Лёгкая',
  'Medium': 'Средняя',
  'Hard': 'Трудная',
  '{name} · {pop} residents · {date} · {difficulty}': '{name} · жителей: {pop} · {date} · {difficulty}',

  // ---------- the HUD ----------
  'Budget': 'Бюджет',
  'Stop time (Space)': 'Остановить время (пробел)',
  'Normal speed': 'Обычная скорость',
  'Fast': 'Быстро',
  'Fastest': 'Очень быстро',
  'Show how happy the houses are': 'Показать, насколько счастливы жители',
  'Pause (Esc)': 'Пауза (Esc)',
  'Build here': 'Построить здесь',
  'Cancel': 'Отмена',
  '{month}, Year {year}': '{month}, год {year}',
  'Jan': 'Янв', 'Feb': 'Фев', 'Mar': 'Мар', 'Apr': 'Апр', 'May': 'Май', 'Jun': 'Июн',
  'Jul': 'Июл', 'Aug': 'Авг', 'Sep': 'Сен', 'Oct': 'Окт', 'Nov': 'Ноя', 'Dec': 'Дек',
  '{y} y {m} mo': '{y} г. {m} мес.',
  '{n} mo': '{n} мес.',
  'Hamlet': 'Хутор',
  'Village': 'Деревня',
  'Town': 'Посёлок',
  'City': 'Город',
  'Metropolis': 'Мегаполис',
  '🔥 Burning: {n}, no fire station near': '🔥 Горит: {n}, пожарной части нет',
  'Show me': 'Показать',

  // ---------- the toolbar ----------
  'Road': 'Дорога',
  'House': 'Дом',
  'Shop': 'Магазин',
  'Factory': 'Фабрика',
  'Park': 'Парк',
  'Fire Station': 'Пожарная часть',
  'Embankment': 'Дамба',
  'School': 'Школа',
  'Stadium': 'Стадион',
  'Airport': 'Аэропорт',
  'Bulldozer': 'Бульдозер',
  'Gives jobs. Houses nearby are happier.': 'Даёт работу. Жителям домов рядом веселее.',
  'Gives many jobs, but its smoke makes houses nearby unhappy.': 'Даёт много работы, но её дым огорчает жителей домов рядом.',
  'Houses nearby are happier. It needs no road.': 'Жителям домов рядом веселее. Дорога ему не нужна.',
  'Its fire truck puts out fires nearby. Houses in its cover feel safer.': 'Её пожарная машина тушит пожары поблизости. Жители рядом чувствуют себя спокойнее.',
  'A wall on the shore: a flood does not get past it.': 'Стена на берегу: наводнение через неё не пройдёт.',
  'Houses nearby can grow into apartment blocks.': 'Дома рядом могут вырасти в многоэтажки.',
  'Football matches! A big happiness bonus for a large area, and new residents come for it.': 'Футбольные матчи! Большая радость для всего района, и ради него приезжают новые жители.',
  'Removes buildings, roads, ruins and trees. A road gives its price back, a building half of it.': 'Убирает здания, дороги, руины и деревья. За дорогу возвращается вся цена, за здание — половина.',
  // the upgrades (data/buildings.js)
  'Shopping Mall': 'Торговый центр',
  'Modern Factory': 'Современная фабрика',
  'Big Park': 'Большой парк',
  'Helicopter Fire Station': 'Пожарная часть с вертолётом',
  'University': 'Университет',
  'Arena': 'Арена',
  'International Airport': 'Международный аэропорт',
  'A big mall: many more jobs, and houses in a wider area are happier.': 'Большой торговый центр: намного больше работы, и жителям в большем районе веселее.',
  'Twice the jobs, and a filter on the chimney: much less smoke.': 'Вдвое больше работы, а фильтр на трубе — намного меньше дыма.',
  'A playground and a fountain: houses in a wider area are even happier.': 'Детская площадка и фонтан: жителям в большем районе ещё веселее.',
  'A fire helicopter flies straight to fires twice as far away, no road needed. The truck still drives to the near ones.': 'Пожарный вертолёт летит напрямую к пожарам вдвое дальше, дороги ему не нужны. К ближним пожарам по-прежнему ездит машина.',
  'New residents come to study here. Many jobs, and houses in a wide area are happier and can grow into apartment blocks.': 'Сюда приезжают учиться новые жители. Много работы, а дома в большом районе счастливее и могут вырасти в многоэтажки.',
  'A covered arena with matches and concerts all year: even happier houses in a huge area, and even more new residents.': 'Крытая арена с матчами и концертами круглый год: ещё больше радости для огромного района и ещё больше новых жителей.',
  'Big planes from all over the world: even more new residents and many more jobs.': 'Большие самолёты со всего мира: ещё больше новых жителей и намного больше работы.',
  '{tool} opens when the city becomes a {title}': '{tool} откроется со званием «{title}»',
  'opens at {title}': 'откроется на звании «{title}»',

  // ---------- building: why not ----------
  'Not unlocked yet': 'Ещё не открыто',
  'Outside the map': 'За краем карты',
  'Can\'t build on water': 'На воде строить нельзя',
  'Something is already here': 'Здесь уже что-то есть',
  'Flooded': 'Затоплено',
  'Only on the shore, next to water': 'Только на берегу, рядом с водой',
  'Repair it first': 'Сначала почини',
  'Nothing to remove here': 'Здесь нечего убирать',
  'Can\'t build a road here': 'Здесь нельзя проложить дорогу',

  // ---------- the building card ----------
  'Cottage': 'Домик',
  'Apartment block': 'Многоэтажка',
  'Ruins': 'Руины',
  'Residents': 'Жители',
  'Level': 'Уровень',
  'Happiness': 'Счастье',
  'Shop nearby': 'Магазин рядом',
  'Park nearby': 'Парк рядом',
  'School nearby': 'Школа рядом',
  'Stadium nearby': 'Стадион рядом',
  'Factory smoke': 'Дым фабрики',
  'Airport noise': 'Шум аэропорта',
  'Fire station nearby': 'Пожарная часть рядом',
  'Not enough jobs': 'Не хватает работы',
  'High taxes': 'Высокие налоги',
  'Low taxes': 'Низкие налоги',
  'Damaged': 'Повреждено',
  'Happy and full — it will grow soon!': 'Все счастливы и мест нет — скоро дом вырастет!',
  'Needs a school nearby to become an apartment block.': 'Чтобы стать многоэтажкой, нужна школа рядом.',
  'Workers': 'Работники',
  'No road to the highway: nobody can get here.': 'Нет дороги к шоссе: сюда никто не доберётся.',
  'On fire!': 'Горит!',
  'Damaged: it does not work until it is repaired.': 'Повреждено: не работает, пока не починишь.',
  'Repair': 'Починить',
  'Clear': 'Убрать',
  'Demolish': 'Снести',
  'Upgrade': 'Улучшить',

  // ---------- the budget ----------
  'Last month': 'Прошлый месяц',
  'Taxes from residents': 'Налоги жителей',
  'Taxes from businesses': 'Налоги предприятий',
  'Roads and bridges': 'Дороги и мосты',
  'Parks and services': 'Парки и службы',
  'Jobs': 'Рабочие места',
  'Without a job': 'Без работы',
  'Tax': 'Налог',
  'Normal is {n} %. Every percent more makes the residents less happy, and in a big city some of them do not pay it.': 'Обычный налог — {n} %. Каждый процент сверху огорчает жителей, а в большом городе его платят не все.',

  // ---------- the dialogs ----------
  '⏸ Paused': '⏸ Пауза',
  'Main Menu': 'Главное меню',
  '{name} is now a {title}!': 'Новое звание города {name}: {title}!',
  'It took': 'Понадобилось',
  'Best ({difficulty})': 'Рекорд ({difficulty})',
  '🏆 New record!': '🏆 Новый рекорд!',
  'Cheats were used — this city doesn\'t count for the records.': 'Были читы — этот город не идёт в рекорды.',
  'Start a new city?': 'Начать новый город?',
  'Your saved city {name} will be lost.': 'Сохранённый город {name} пропадёт.',
  'Yes, a new city': 'Да, новый город',

  // ---------- messages ----------
  '🔥 A fire, and no fire station near! It may jump to the next building.': '🔥 Пожар, а пожарной части рядом нет! Огонь может перекинуться на соседний дом.',
  'A building burned down. Build a fire station nearby!': 'Здание сгорело. Построй рядом пожарную часть!',
  'The water has gone down. Repair the damaged buildings.': 'Вода спала. Почини повреждённые здания.',
  'The water has gone down. Nothing was damaged!': 'Вода спала. Ничего не пострадало!',
  'Cheat: the city is a {title}': 'Чит: звание города — {title}',
  'Cheat: +$10 000': 'Чит: +$10 000',
  'Cheat: a fire': 'Чит: пожар',
  'Cheat: a flood': 'Чит: наводнение',
  'Cheat: every house grows': 'Чит: все дома выросли',
  'Cheat: every building unlocked': 'Чит: открыты все здания',
  'Cheat: every building upgraded': 'Чит: все здания улучшены',

  // ---------- the newcomers: the People card, its banners, the milestone dialog ----------
  '<b>Newcomers:</b> the number next to the population says how many people want to move in every month. Free jobs, happy residents, a bigger title and attractions (a stadium, a university, an airport) draw more of them; without a free home they drive on. Tap it to see what to do next.': '<b>Новые жители:</b> число рядом с населением показывает, сколько людей хочет приехать каждый месяц. Их привлекают свободная работа, счастливые жители, звание города и интересные места (стадион, университет, аэропорт); если свободного дома нет, они едут дальше. Нажми на него, чтобы узнать, что делать.',
  'Who moves in, and why': 'Кто приезжает и почему',
  'People': 'Жители города',
  'Newcomers: {n} a month': 'Новые жители: {n} в месяц',
  'Not enough homes: last month {n} of the newcomers drove on.': 'Домов не хватает. Проехали мимо в прошлом месяце: {n}.',
  'The free homes are too unhappy to live in: last month {n} of the newcomers drove on.': 'В свободных домах слишком грустно жить. Проехали мимо в прошлом месяце: {n}.',
  'No work for {n} of your residents.': 'Жителей без работы: {n}.',
  'The residents are not happy: {n} of 100.': 'Жители недовольны: счастье {n} из 100.',
  'Build houses': 'Строить дома',
  'Build a factory': 'Построить фабрику',
  'Build a shop': 'Построить магазин',
  'Show the faces': 'Показать лица',
  'Would bring more people: {list}': 'Можно привлечь больше людей: {list}',
  'The highway': 'Шоссе',
  'Free jobs': 'Свободная работа',
  'Happy residents': 'Счастливые жители',
  'Unhappy residents': 'Недовольные жители',
  'Free homes': 'Свободные дома',
  'Nobody wants to live there': 'Тут жить не хотят',
  '{n} places': 'мест: {n}',
  'This city was started under the old rules, so it doesn\'t count for the records.': 'Этот город начат по старым правилам, поэтому он не идёт в рекорды.',
  // ---------- the first steps, a house nobody wants, the upgrade's table, the tax's effect ----------
  'Close': 'Закрыть',
  'Draw a road from the highway': 'Проведи дорогу от шоссе',
  'Build houses along it': 'Построй вдоль неё дома',
  'Give them work:': 'Дай людям работу:',   // context: them: the people of the houses just built; two buttons follow, a shop or a factory
  'Factory, away from the houses': 'Фабрика подальше от домов',
  'Smoke would reach {n} houses': 'Дым достанет до домов: {n}',
  'Nobody wants to live here: {reason} {n}.': 'Никто не хочет здесь жить: {reason} {n}.',
  'Nobody wants to live here.': 'Никто не хочет здесь жить.',
  'It needs happiness {n}.': 'Нужно счастье {n}.',   // context: how happy a house must be before people move in
  'Lower the tax': 'Снизить налог',
  'Build a park': 'Построить парк',
  'Draw a road': 'Провести дорогу',
  'It grows when it is full and its happiness is {n}.': 'Вырастет, когда заполнится и счастье станет {n}.',
  'It will grow when the city has work for everyone.': 'Вырастет, когда в городе всем хватит работы.',
  'You need {cost} more.': 'Не хватает {cost}.',
  'Now': 'Сейчас',   // context: the upgrade table's column: the figures of the building as it is
  'After': 'Станет',   // context: the upgrade table's column: the building's figures after the upgrade
  'Reach, tiles': 'Радиус, клеток',
  'Happiness of the houses': 'Счастье домов',
  'Newcomers a month': 'Новые жители в месяц',
  'Upkeep a month': 'Расход в месяц',
  'At {n} %:': 'При налоге {n} %:',   // context: n: the tax; the lines under it say what this tax does
  'Money every month': 'Денег каждый месяц',
  'Left over': 'Осталось',   // context: last month's taxes minus upkeep
  // ---------- more things a mistake is put right with: the words of the chips, the way-out card (ui/wayout.js) and the building card ----------
  'More money at the start, more newcomers, higher taxes, cheaper upkeep, and disasters are rare. After {n} months in debt the region helps.': 'Больше денег на старте, больше новых жителей, выше налоги, дешевле содержание, беды редко. Если город в долгах, область поможет через {n} мес.',
  'A normal city: some fires and floods. After {n} months in debt the region helps.': 'Обычный город: иногда пожары и наводнения. Если город в долгах, область поможет через {n} мес.',
  'Little money, fewer newcomers, lower taxes, costly upkeep, frequent disasters. After {n} months in debt the region helps, but only a little.': 'Мало денег, меньше новых жителей, низкие налоги, дорогое содержание, частые беды. Если город в долгах, область поможет через {n} мес., но совсем немного.',
  '<b>When something goes wrong</b>, a ⚠ sign under the top bar says what, and a tap on it shows the ways out. Almost every mistake can be put right: a building can be closed and opened again, moved, or undone in the month it was built; what burnt down is rebuilt for half the price, and its residents wait for it. If the debt lasts too long, the region helps.': '<b>Если что-то пошло не так</b>, знак ⚠ под верхней полосой говорит, что случилось, а нажатие на него показывает, как это исправить. Почти любую ошибку можно исправить: здание можно закрыть и открыть снова, перенести или отменить в том месяце, когда его построили; сгоревшее восстановить за полцены, и жильцы его дождутся. Если долг тянется слишком долго, поможет область.',
  '🤝 With the region\'s help.': '🤝 С помощью области.',
  '🤝 With the region\'s help: {n}': '🤝 С помощью области, раз: {n}',
  '🤝 helped by the region: {n}': '🤝 помощь области, раз: {n}',
  'Not enough money: {cost} more needed': 'Не хватает денег: нужно ещё {cost}',
  'Open it first': 'Сначала открой',
  'It can\'t be moved': 'Это нельзя перенести',
  'Its firefighters are out at a fire': 'Её пожарные сейчас на пожаре',
  'Wait until the water has gone down': 'Подожди, пока спадёт вода',
  'Pick a new place': 'Выбери другое место',
  'Pick the new place': 'Выбери новое место',
  'Repaired: {n}': 'Починено: {n}',
  'Repaired: {n} of {all}. {cost} more for the rest.': 'Починено: {n} из {all}. На остальное нужно ещё {cost}.',
  'Rebuilt: {n}': 'Восстановлено: {n}',
  'Rebuilt: {n} of {all}. {cost} more for the rest.': 'Восстановлено: {n} из {all}. На остальное нужно ещё {cost}.',
  'Closed: no upkeep until it opens again.': 'Закрыто: содержание не платим, пока не откроешь снова.',
  'The tax is now {n} %.': 'Теперь налог {n} %.',
  'Move the factory': 'Перенести фабрику',
  'Residents who wait for it: {n}. Months left: {m}.': 'Жителей ждут этот дом: {n}. Осталось месяцев: {m}.',   // context: it: the burnt house; they come back when it is rebuilt in time
  'Residents who wait for the repair: {n}. Months left: {m}.': 'Жителей ждут ремонта: {n}. Осталось месяцев: {m}.',
  'Residents who wait for a road: {n}. Months left: {m}.': 'Жителей ждут дорогу: {n}. Осталось месяцев: {m}.',
  'Residents who wait until it has grown back: {n}. Months left: {m}.': 'Жителей ждут, пока дом снова вырастет: {n}. Осталось месяцев: {m}.',
  'Coming home this month: {n}.': 'Вернутся в этом месяце: {n}.',
  'Houses in its smoke: {n}.': 'Домов в её дыму: {n}.',   // context: a factory's smoke
  'Houses in its noise: {n}.': 'Домов, где слышен его шум: {n}.',   // context: an airport's noise
  'No house in its reach: nobody is happier for it.': 'Рядом нет домов: оно никого не радует.',
  'Nothing in its reach: it protects nobody.': 'Рядом ничего нет: защищать некого.',   // context: a fire station
  'Closed: no upkeep, no jobs, no effect.': 'Закрыто: не стоит денег, не даёт работы и пользы.',
  'Open again': 'Открыть снова',
  'Its firefighters are on their way back. Months left: {n}.': 'Её пожарные ещё возвращаются. Осталось месяцев: {n}.',
  '{cost} a month': '{cost} в месяц',
  'Move': 'Перенести',
  '{cost} more needed': 'нужно ещё {cost}',
  'Undo': 'Отменить',   // context: a building of this month taken back for its whole price
  '{back} of {price}': '{back} из {price}',   // context: the money that comes back, of the price that was paid
  'Burnt down.': 'Сгорело.',
  'Rebuild': 'Восстановить',
  'It comes back as: {name}.': 'Здесь снова будет: {name}.',   // context: name: a cottage, a house or an apartment block
  'It comes back as it was, for half the price.': 'Будет как раньше, за полцены.',
  'Built this month: Undo gives the whole price back.': 'Построено в этом месяце: отмена вернёт всю цену.',
  'The region had to help': 'Городу помогла область',   // context: a line of the newcomers' sum: fewer come
  'Some always come by the highway': 'Кто-то всегда приезжает по шоссе',
  'In debt: {cost}': 'Долг: {cost}',
  'In debt! The region acts next month': 'Долг! Область вмешается в следующем месяце',
  'In debt! The region acts in {n} months': 'Долг! Область вмешается через {n} мес.',
  'The city loses {cost} a month': 'Город теряет {cost} в месяц',
  'Burnt down: {n}': 'Сгорело зданий: {n}',
  'Damaged by the flood: {n}': 'Повреждено наводнением: {n}',
  'Damaged: {n}': 'Повреждено: {n}',
  'People are leaving': 'Жители уезжают',
  'Empty homes: {n}': 'Пустых домов: {n}',
  'Closed by the region: {n}': 'Закрыто областью: {n}',
  'Residents who wait for their home: {n}. Months left: {m}. After that they are gone.': 'Жителей ждут свой дом: {n}. Осталось месяцев: {m}. Потом они уедут насовсем.',
  'The city is in debt': 'Город в долгах',
  '{cost} in hand': 'денег сейчас: {cost}',   // context: the city's money now
  'Next month the region steps in: it pays the debt, closes your dearest buildings, and fewer people come for a while.': 'В следующем месяце вмешается область: она заплатит долг, закроет самые дорогие здания, и какое-то время людей будет приезжать меньше.',
  'In {n} months the region steps in: it pays the debt, closes your dearest buildings, and fewer people come for a while.': 'Через {n} мес. вмешается область: она заплатит долг, закроет самые дорогие здания, и какое-то время людей будет приезжать меньше.',
  'The city earns again. Months until the debt is paid: {n}.': 'Город снова зарабатывает. Месяцев до конца долга: {n}.',
  'The debt neither grows nor shrinks.': 'Долг не растёт, но и не уменьшается.',
  'The city spends more than it earns': 'Город тратит больше, чем зарабатывает',
  'It is in debt next month.': 'В следующем месяце он будет в долгах.',
  'It is in debt in {n} months.': 'Через {n} мес. он будет в долгах.',
  'After {n} months in debt the region steps in: it closes buildings for you, and fewer people come for a while.': 'Если долг не отдать {n} мес., вмешается область: сама закроет здания, и какое-то время людей будет приезжать меньше.',
  'Rebuild them for half the price. A home comes back one level lower.': 'Их можно восстановить за полцены. Дом станет на уровень ниже.',
  'What is damaged does not work until it is repaired.': 'Повреждённое не работает, пока не починишь.',
  'Residents not long ago: {was}. Now: {now}.': 'Недавно жителей было: {was}. Сейчас: {now}.',
  'Fewer residents pay fewer taxes. This helps the most:': 'Меньше жителей — меньше налогов. Лучше всего поможет:',   // context: the ways out follow as buttons
  'Nobody has moved in for half a year.': 'Уже полгода сюда никто не въезжает.',
  'Their streets cost money every month and nobody there pays taxes.': 'Их улицы каждый месяц стоят денег, а налогов там никто не платит.',
  'The region has helped the city': 'Область помогла городу',
  'It paid the debt of {debt} and left {cost}.': 'Она заплатила долг {debt} и оставила {cost}.',
  'Buildings it closed: {n}.': 'Закрыла зданий: {n}.',
  'Fewer newcomers a month: {n}. Months of that left: {m}.': 'Новых жителей в месяц меньше на {n}. Осталось месяцев: {m}.',
  'newcomers {n}': 'новых жителей {n}',   // context: n: with a plus or a minus, more or fewer a month
  'jobs {n}': 'работа есть у {n}',   // context: n: with a plus or a minus: how many more or fewer residents have work
  'Close: {list}': 'Закрыть: {list}',
  'less happy houses: {n}': 'огорчится домов: {n}',
  'open again: {cost}': 'открыть снова: {cost}',
  'Open again: {list}': 'Открыть снова: {list}',
  'Tax {a} % → {b} %': 'Налог {a} % → {b} %',
  'happiness {n}': 'счастье {n}',
  'Sell empty homes: {n}': 'Продать пустые дома: {n}',
  'Sell roads nobody needs: {n}': 'Продать ненужные дороги: {n}',
  'Sell: {list}': 'Продать: {list}',
  '{cost} now': '{cost} сразу',
  'lost: {cost}': 'пропадёт: {cost}',   // context: the part of the price that does not come back
  'Rebuild {n} of {all}': 'Восстановить {n} из {all}',
  'Rebuild the homes: {n}': 'Восстановить дома: {n}',
  'Rebuild all: {n}': 'Восстановить всё: {n}',
  'Repair {n} of {all}': 'Починить {n} из {all}',
  'Repair on credit: {n} of {all}': 'Починить в долг: {n} из {all}',
  'Rebuild on credit: {n} of {all}': 'Восстановить в долг: {n} из {all}',
  'debt: {cost}': 'долг: {cost}',   // context: the debt the city has after it
  'their people come home: {n}': 'жителей вернётся домой: {n}',
  'months to pay it back: {n}': 'месяцев, чтобы вернуть долг: {n}',
  'Repair all: {n}': 'Починить всё: {n}',
  'Build a wall on this shore': 'Построить дамбу на этом берегу',
  'still in the water\'s reach: {n} of {all}': 'вода всё ещё дойдёт до {n} из {all}',
  'no flood gets past it': 'вода через неё не пройдёт',
  'Build a fire station here': 'Построить тут пожарную часть',
  'Move: {name}': 'Перенести: {name}',
  'houses in its smoke: {n}': 'домов в её дыму: {n}',
  'homes without a road: {n}': 'домов без дороги: {n}',
  'residents without work: {n}': 'жителей без работы: {n}',
  'homes without a park: {n}': 'домов без парка рядом: {n}',
  'homes without a shop: {n}': 'домов без магазина рядом: {n}',
  'Nothing to do now: wait a month.': 'Сейчас делать нечего: подожди месяц.',
  'Time stands still while you decide.': 'Пока ты решаешь, время стоит.',

  // ---------- crowded services and third levels ----------
  'Department Store': 'Универмаг',
  'City Garden': 'Городской сад',
  'Everything under one roof: room for very many visitors, and a very wide reach.': 'Всё под одной крышей: хватит места очень многим, и ездят сюда издалека.',
  'A big fountain, flowers and a pavilion: the best park, with room for a whole district.': 'Большой фонтан, цветы и беседка: лучший парк, в котором хватит места целому району.',
  'Big home wants more': 'Большому дому мало',   // context: a minus in the list of what a house's happiness is made of
  'Room for visitors': 'Вместимость',
  'Visitors': 'Посетители',
  'Visitors {n} / {m}: too crowded.': 'Посетителей {n} / {m}: слишком тесно.',
  'Upgrade it, or build one more nearby.': 'Улучши здание или построй рядом ещё одно.',
  'Build one more nearby.': 'Построй рядом ещё одно.',
  'The houses get {a} instead of {b}.': 'Дома получают {a} вместо {b}.',   // context: points of happiness
  'One more': 'Построить ещё',   // context: a button with the price after it: builds another park, shop, school or stadium
  'Show it': 'Показать',   // context: a button: goes to the crowded building on the map
  'Too crowded: {name}': 'Слишком тесно: {name}',
  'Too crowded.': 'Слишком тесно.',
  '{name}: visitors {n} / {m}.': '{name}: посетителей {n} / {m}.',
  'Too crowded to make people happy.': 'Слишком тесно: жителям мало радости.',
  '{name} → {next}': '{name} → {next}',   // context: an upgrade: the building now and its next level
  'One more: {name}': 'Построить ещё: {name}',
  '👥 {n} / {m}: too crowded': '👥 {n} / {m}: слишком тесно',
  'Visitors here: {n} / {m}': 'Посетителей тут: {n} / {m}',
  '<b>Crowds:</b> a park, a shop, a school, a clinic and a stadium have room for only so many visitors. A 👥 sign over one says that it is too crowded and makes people less happy than it could: upgrade it, or build one more nearby. People in big houses expect more than those in cottages.': '<b>Теснота:</b> в парке, магазине, школе, клинике и на стадионе хватает места не всем. Знак 👥 над зданием говорит, что там слишком тесно и оно радует людей меньше, чем могло бы: улучши его или построй рядом ещё одно. Жители больших домов хотят большего, чем жители домиков.',

  // ---------- titles and the buildings of the city ----------
  'Big City': 'Большой город',
  'Capital': 'Столица',   // context: the last title: the capital city
  'Village Hall': 'Сельский совет',
  'Town Hall': 'Ратуша',
  'City Hall': 'Мэрия',
  'Amusement Park': 'Луна-парк',
  'Zoo': 'Зоопарк',
  'TV Tower': 'Телебашня',
  'The heart of the city: more newcomers every month. It grows with the city.': 'Сердце города: каждый месяц больше новых жителей. Растёт вместе с городом.',
  'A clock tower over the roofs: even more newcomers.': 'Башня с часами над крышами: новых жителей ещё больше.',
  'Columns, a green dome and a golden spike: a Capital needs it.': 'Колонны, зелёный купол и золотой шпиль: столице без неё нельзя.',
  'Families move here for the big wheel: the most newcomers, and happier houses around.': 'Семьи едут сюда ради колеса обозрения: больше всего новых жителей, а дома вокруг счастливее.',
  'The happiest neighbourhood: a big bonus for the houses in a wide area, and new residents come for it.': 'Самый счастливый район: большая радость для домов далеко вокруг, и ради него приезжают новые жители.',
  'Every house in the city is a little happier, wherever it stands. It takes only one tile.': 'Каждый дом в городе немного счастливее, где бы он ни стоял. Занимает всего одну клетку.',
  'Amusement park nearby': 'Луна-парк рядом',
  'Zoo nearby': 'Зоопарк рядом',
  'TV tower': 'Телебашня',   // context: a line of a house's happiness: the city has a TV tower

  // ---------- what a project does that the others do not ----------
  'Houses near it may grow into apartment blocks.': 'Дома рядом смогут вырасти в многоэтажки.',
  'The hall gets its dome. {draw} newcomers a month.': 'У ратуши появится купол. Новых жителей в месяц: {draw}.',
  'The most newcomers: {draw} a month.': 'Больше всего новых жителей: {draw} в месяц.',
  'The happiest houses: {happy} for {radius} tiles around.': 'Самые счастливые дома: {happy} на {radius} клеток вокруг.',
  'Every house of the city: {every}. It takes only one tile.': 'Каждому дому города: {every}. Занимает одну клетку.',

  // ---------- the Next title card, the line under the HUD ----------
  'needs a project': 'нужен проект',   // context: in the title chip: the residents are there, only the building the next title asks for is missing
  'Next title: {title}': 'Следующее звание: {title}',
  'And all of these:': 'И всё это:',
  'Enough residents.': 'Жителей хватает.',
  'Newcomers find no home. Build houses.': 'Приезжим негде жить. Построй дома.',
  '{n} newcomers a month: about {m} months.': 'Новых жителей в месяц: {n}. Осталось месяцев: около {m}.',
  'Nobody moves in now.': 'Сейчас никто не приезжает.',
  'It opens: {list}.': 'Откроет: {list}.',   // context: it: the next title
  'The title brings {n} newcomers a month.': 'Звание даёт новых жителей в месяц: {n}.',
  '{cost} saved': 'накоплено {cost}',
  'the rest in {n} months': 'остальное через {n} мес.',
  'at today\'s balance never': 'при нынешнем доходе — никогда',
  'saving for it': 'копим',   // context: a small label beside the project the player saves for
  'The money is there: tap to build.': 'Денег хватает: нажми, чтобы построить.',
  'The money is there: tap to upgrade.': 'Денег хватает: нажми, чтобы улучшить.',
  'No free lot {w} × {h}: move or sell something.': 'Нет места {w} × {h}: что-нибудь передвинь или снеси.',
  'Done': 'Готово',   // context: a project of the next title: it stands and works
  'It has burnt down. Rebuild it.': 'Сгорело. Построй заново.',
  'It is on fire.': 'Горит.',
  'It is damaged. Repair it.': 'Повреждено. Почини.',
  'It is closed. Open it again.': 'Закрыто. Открой снова.',
  'It has no road to the highway.': 'Нет дороги к шоссе.',
  'The last title of the game. The city goes on as long as you like.': 'Это последнее звание в игре. Город можно строить сколько хочешь.',
  'Saving for: {name}': 'Копим: {name}',
  '{name}: the money is there!': '{name}: денег хватает!',
  '{name}: it does not work': '{name}: не работает',
  'Choose a project for the next title': 'Выбери проект для нового звания',
  'For the next title: {n} projects': 'Для нового звания проектов: {n}',
  'The city has one already': 'В городе это уже есть',

  // ---------- the dialog of a title, the end of the game ----------
  '{name} is the Capital!': '{name} — столица!',
  'It began with a road from the highway. Today {n} people live here.': 'Всё началось с дороги от шоссе. Сегодня жителей здесь: {n}.',
  'Homes': 'Жилые дома',   // context: a figure of the finished city: how many houses it has
  'Other buildings': 'Другие здания',
  'People at work': 'Работают',   // context: a figure of the finished city: how many residents have a job
  'Go on building': 'Строить дальше',

  // ---------- E1: what the city lives on ----------
  'Office': 'Офис',
  'Office Tower': 'Офисная башня',
  'Skyscraper': 'Небоскрёб',
  'Harbour': 'Порт',
  'Container Port': 'Контейнерный порт',
  'Hotel': 'Гостиница',   // context: one hotel
  'Hotels': 'Гостиницы',   // context: a line of the budget: what all the hotels earn
  'Grand Hotel': 'Гранд-отель',
  'High-Tech Plant': 'Чистая фабрика',   // context: the third level of a factory: no smoke
  'Many clean jobs and no smoke at all: homes may stand next to it.': 'Много чистой работы и совсем нет дыма: дома могут стоять рядом.',
  'Many clean jobs on one tile. Far from a university only half of its desks are filled.': 'Много чистой работы на одной клетке. Вдали от университета занята только половина столов.',
  'Three times the desks on the same tile.': 'Втрое больше столов на той же клетке.',
  'The skyline is seen from far away: new residents come for it, and one tile gives work to a whole district.': 'Его видно издалека: ради него приезжают новые жители, а одна клетка даёт работу целому району.',
  'Ships take what the factories make: the more factories and the higher their level, the more money. It stands on the shore, and a flood does it no harm.': 'Корабли увозят то, что делают фабрики: чем больше фабрик и чем выше их уровень, тем больше денег. Порт стоит на берегу, и наводнение ему не вредит.',
  'Big ships and a tall crane: much more money for everything the factories make.': 'Большие корабли и высокий кран: гораздо больше денег за всё, что делают фабрики.',
  'Guests pay to see the city. More sights bring more guests; more hotels share them.': 'Гости платят, чтобы увидеть город. Больше достопримечательностей — больше гостей; гостиницы делят их между собой.',
  'Suites with a view: every guest pays three times as much.': 'Номера с видом на город: каждый гость платит втрое больше.',
  'Desks {n} / {m}: no university nearby.': 'Занято столов {n} / {m}: рядом нет университета.',   // context: an office: how many of its jobs are filled
  'Desks {n} / {m}: a university is near.': 'Занято столов {n} / {m}: университет рядом.',
  'Build a school here and make it a university.': 'Построй тут школу и сделай её университетом.',
  'Build a school': 'Построить школу',
  'It would earn {cost} a month': 'Принесёт в месяц: {cost}',   // context: it: the harbour or the hotel in the hand
  'One more hotel: {cost} more a month from all hotels': 'Ещё одна гостиница: все вместе дадут в месяц больше на {cost}',
  'Its upkeep is {cost}.': 'Содержание: {cost}.',
  'The harbour pays': 'Порт платит',   // context: a line of a factory's table, then $ a month
  'Earns a month': 'Приносит в месяц',
  'No factory works: the ships have nothing to take.': 'Ни одна фабрика не работает: кораблям нечего везти.',
  'Too few guests to pay for it. Hotels: {n}. Sights: {m}.': 'Гостей мало, она не окупается. Гостиниц: {n}. Достопримечательностей: {m}.',
  'Close or sell a hotel, or build a new sight.': 'Закрой или снеси одну гостиницу или построй новую достопримечательность.',
  'A new sight brings more guests.': 'Новая достопримечательность приведёт больше гостей.',
  'Goods of the factories': 'Товары фабрик',   // context: a harbour's card: how much the factories make, one for every level
  'Rooms taken': 'Занято номеров',
  'Sights of the city': 'Достопримечательности',   // context: a hotel's card: how many there are
  'No free place {w} × {h} on the shore: move or sell something there.': 'На берегу нет места {w} × {h}: что-нибудь там передвинь или снеси.',
  'no place': 'нет места',   // context: under a tool in place of its price: nowhere to build it
  'desks it fills in the offices: {n}': 'займёт столов в офисах: {n}',   // context: a school that becomes a university
  '<b>What the city lives on:</b> taxes are not everything. A harbour on the shore sells what the factories make. Hotels live on guests, and guests come for sights: a stadium, a zoo, a TV tower … Offices give many clean jobs on one tile, but only near a university are all their desks filled. In a Metropolis the trains of a <b>Central Station</b> bring people for your empty jobs: they move in, or come for the day and pay. Tap the money to see it all and to set the <b>tax</b>: one percent more brings more money, but fewer newcomers and sadder people.': '<b>На что живёт город:</b> не только на налоги. Порт на берегу продаёт то, что делают фабрики. Гостиницы живут на гостей, а гости едут к достопримечательностям: стадиону, зоопарку, телебашне … В офисах много чистой работы на одной клетке, но все столы заняты только рядом с университетом. В мегаполисе поезда <b>Главного вокзала</b> привозят людей на свободные рабочие места: они переезжают или приезжают на день и платят. Нажми на деньги, чтобы увидеть всё это и выбрать <b>налог</b>: на один процент больше — больше денег, но меньше новых жителей, и они грустнее.',

  // ---------- the residents' wishes: the chip, the People card's line (said by people: short, as one speaks) ----------
  'Good news travels': 'Добрая слава',
  '“{text}”': '«{text}»',
  'A wish': 'Желание',
  'Later': 'Потом',
  'Done! The thanks come at the end of the month.': 'Готово! Спасибо скажут в конце месяца.',
  'Cheat: a wish': 'Чит: желание',
  // what stands under the words
  'Houses with no park nearby: {n}': 'Домов без парка рядом: {n}',
  'Houses with no shop nearby: {n}': 'Домов без магазина рядом: {n}',
  'Houses with no school nearby: {n}': 'Домов без школы рядом: {n}',
  'Houses with no clinic nearby: {n}': 'Домов без клиники рядом: {n}',
  'Buildings with no fire station nearby: {n}': 'Зданий без пожарной части рядом: {n}',
  'Houses in factory smoke: {n}': 'Домов в дыму фабрики: {n}',
  'They wish for: {name}': 'Мечта: {name}',
  'Too full: {name}': 'Тесно: {name}',
  // a park, a shop, a school, a clinic, a fire station nearby; smoke: the words and the thanks
  'My children have nowhere to play!': 'Моим детям негде играть!',
  'Hooray, a park of our own! Thank you!': 'Ура, у нас свой парк! Спасибо!',
  'I walk for half an hour to buy bread!': 'За хлебом хожу по полчаса!',
  'Fresh bread just round the corner! Thank you!': 'Свежий хлеб прямо за углом! Спасибо!',
  'I ride the bus to school for an hour!': 'Я еду в школу целый час!',
  'Now I walk to school with my friends!': 'Теперь я хожу в школу с друзьями!',
  'My knees hurt, and the doctor is so far away!': 'Колени болят, а до врача так далеко!',
  'The doctor cured my knees. I can dance again!': 'Врач вылечил мне колени. Я снова танцую!',
  'If our kitchen catches fire, who will come?': 'А загорится кухня — кто приедет?',
  'Now we sleep well. Thank you!': 'Теперь мы спим спокойно. Спасибо!',
  'I hang out white sheets and take in grey ones!': 'Вешаю бельё белым, а снимаю серым!',
  'The air is clean! I open all the windows!': 'Воздух чистый! Открываю все окна!',
  // the next level of a park and a shop, and services that are too full
  'Just one swing for all of us? I wish for a playground!': 'Одни качели на всех? Хочу детскую площадку!',
  'I will play here every day!': 'Буду играть тут каждый день!',
  'A garden with flowers and a big fountain, what a dream!': 'Сад с цветами и большим фонтаном — вот мечта!',
  'Smell the roses! Thank you!': 'Как пахнут розы! Спасибо!',
  'One small shop for all of us? We need a real mall!': 'Один магазинчик на всех? Нам нужен торговый центр!',
  'So many shops! See you there on Saturday!': 'Сколько магазинов! Увидимся там в субботу!',
  'I wish we had a store with everything under one roof!': 'Вот бы магазин, где есть всё сразу!',
  'I went in for a hat and stayed all day!': 'Зашла за шляпкой и осталась на весь день!',
  'There is a queue for every swing!': 'На все качели очередь!',
  'Now there is a swing for everyone!': 'Теперь качелей хватает всем!',
  'I stood in line for milk for an hour!': 'За молоком стояла целый час!',
  'No more queues! Thank you!': 'Больше никаких очередей! Спасибо!',
  'Three of us sit at one desk!': 'Мы сидим втроём за одной партой!',
  'I have a desk of my own!': 'У меня своя парта!',
  'The waiting room is full of people who sneeze!': 'У врача полно народу, и все чихают!',
  'The doctor saw us at once! Thank you!': 'Врач принял нас сразу! Спасибо!',
  'We never get tickets for the match!': 'На матч никогда нет билетов!',
  'We have tickets! See you at the match!': 'Билеты есть! Увидимся на матче!',
  // something big for the whole city
  'We want to get married. But where?': 'Мы хотим пожениться. А где?',
  'I never know what time it is. We need a clock tower!': 'Вечно не знаю, который час. Нам бы башню с часами!',
  'I want to be a doctor. Must I leave the city to study?': 'Хочу стать врачом. Неужели учиться уезжать?',
  'We play football in the street!': 'Мы играем в футбол прямо на улице!',
  'A concert in the rain? We need a roof!': 'Концерт под дождём? Нам нужна крыша!',
  'I want to ride a big wheel!': 'Хочу на колесо обозрения!',
  'I want to see a real giraffe!': 'Хочу увидеть живого жирафа!',
  'My TV shows nothing but snow!': 'Мой телевизор показывает одни помехи!',
  'My grandson lives far away. If only he could fly here!': 'Внук живёт далеко. Вот бы он мог прилететь!',
  'The whole city came to see it. Thank you!': 'Весь город пришёл посмотреть. Спасибо!',

  // ---------- how to play ----------
  '<b>Wishes:</b> now and then a family asks for one small thing: a park, a shop, room at school. Tap the wish and the game shows you where to start. A wish that comes true brings a little money, and for a year more newcomers. You don\'t have to: it goes away by itself, and ✖ puts it aside.': '<b>Желания:</b> иногда семья просит о чём-то небольшом: о парке, магазине, месте в школе. Нажми на желание, и игра покажет, с чего начать. Исполненное желание приносит немного денег, а ещё целый год в город приезжает больше людей. Это не обязанность: желание пройдёт само, а ✖ его отложит.',
  '<b>Titles:</b> the hamlet becomes a Village, a Town, a City, a Big City, a Metropolis and at last the Capital. Each title opens new buildings. From the Town on it asks not only for residents but also for a project: a school, a stadium, a zoo … Tap the title in the top bar to see what it costs and when you will have the money.': '<b>Звания:</b> хутор становится деревней, посёлком, городом, большим городом, мегаполисом и наконец столицей. Каждое звание открывает новые здания. Начиная с посёлка нужны не только жители, но и проект: школа, стадион, зоопарк … Нажми на звание в верхней строке: там видно, сколько это стоит и когда хватит денег.',

  // ---------- the land: kinds of map, water and trees, the announced flood (session S3) ----------
  'Map': 'Карта',
  'Random': 'Случайная',
  'River': 'Река',
  'Lakes': 'Озёра',
  'Forest': 'Лес',
  'Plain': 'Равнина',
  'Another land every time.': 'Каждый раз другая местность.',
  'Homes by the water are happier, but in spring it floods. A bridge leads to the other bank.': 'Домам у воды живётся лучше, но весной бывают наводнения. На другой берег ведёт мост.',
  'Shores everywhere: happy homes by the water, and walls to build against floods.': 'Берега повсюду: счастливые дома у воды и дамбы от наводнений.',
  'Homes among trees are happier: keep some groves between the streets.': 'Среди деревьев домам живётся лучше: оставляй рощи между улицами.',
  'Free land, but no free happiness: parks and shops from the first street on.': 'Места много, а счастья даром нет: парки и магазины с первой же улицы.',
  'By the water': 'У воды',
  'Trees nearby': 'Деревья рядом',
  'Beach nearby': 'Пляж рядом',
  'Beach': 'Пляж',
  'Sand by the water: happier houses nearby. A flood does it no harm, and it stops no flood. It needs no road.': 'Песок у воды: дома вокруг счастливее. Наводнение ему не вредит, но и пляж наводнения не остановит. Дорога ему не нужна.',
  'Plant trees': 'Посадить деревья',
  'Young trees on free grass, drawn as a line. In a year they are forest: four of them within two tiles make a house happier.': 'Молодые деревья на свободной траве, сажаются линией. Через год это лес: четыре дерева не дальше двух клеток делают дом счастливее.',
  'Trees need a free tile of grass': 'Деревьям нужна свободная клетка травы',
  'Happiness of a house here: {n}': 'Счастье дома на этом месте: {n}',
  'A house here: very happy': 'Дом здесь: очень счастлив',
  'happy': 'счастлив',
  'nobody moves in': 'никто не въедет',
  'A university is near': 'Университет рядом',
  'It can stand here, on the shore': 'Можно построить здесь, на берегу',
  'Houses that would lose their trees: {n}': 'Домов, которые лишатся деревьев: {n}',
  '🌊 The water is over the shore!': '🌊 Вода вышла на берег!',
  '🌊 The water rises next month. Nothing is in its way.': '🌊 Вода поднимется через месяц. Опасности нет.',
  'A flood next month! In danger: {n}': 'Через месяц наводнение! Под угрозой: {n}',
  'A flood comes next month': 'Через месяц будет наводнение',
  'Buildings the water would reach: {n}. Repairing them: {cost}.': 'Зданий, до которых дойдёт вода: {n}. Их ремонт: {cost}.',
  'Homes among them: {n}. Their people wait for the repair, and leave if it takes too long.': 'Среди них домов: {n}. Их жители будут ждать ремонта и уедут, если он затянется.',
  'A wall on the shore keeps the water out for good.': 'Дамба на берегу остановит воду навсегда.',
  'A flood can reach it': 'Сюда может дойти наводнение',
  'There is no room for a wall before them.': 'Перед ними нет места для дамбы.',
  'Build the wall by hand': 'Построить дамбу самому',
  '{cost} a tile': '{cost} за клетку',
  'go to the place': 'показать место',
  'Drag to draw a road. Every building but a park and a beach needs one. Over water it is a bridge.': 'Перетаскивай, чтобы нарисовать дорогу. Она нужна каждому зданию, кроме парка и пляжа. Над водой это мост.',
  '<b>The land:</b> homes by the water and homes among trees are happier, and it costs nothing. With the house tool in your hand the map shows how happy a home would be on every free lot. The kind of map you pick decides how much water and forest there is; from the Town on you can plant trees yourself.': '<b>Земля:</b> дома у воды и дома среди деревьев счастливее, и это ничего не стоит. Когда в руке дом, карта показывает, насколько счастлив он был бы на каждом свободном месте. Сколько на карте воды и леса, решает её вид, который ты выбираешь; с Посёлка деревья можно сажать и самому.',
  'From the Town on watch out for <b>fires</b>: where no fire station is near, a building burns down and the fire can jump to any building that touches it. Hold the Fire Station tool and a 🔥 stands over every building that has no station near. Spring <b>floods</b> are announced a month before, and an embankment on the shore keeps the water out.': 'С Посёлка берегись <b>пожаров</b>: где нет пожарной части рядом, здание сгорает, и огонь может перекинуться на здание вплотную к нему. Возьми инструмент «Пожарная часть», и знак 🔥 встанет над каждым таким зданием. О весенних <b>наводнениях</b> предупреждают за месяц, а дамба на берегу не пускает воду.',
  'Watch out for <b>fires</b> (build fire stations) and spring <b>floods</b> (build embankments on the shore).': 'Берегись <b>пожаров</b> (строй пожарные части) и весенних <b>наводнений</b> (строй дамбы на берегу).',

  // ---------- H1: clinics, hospitals, towers ----------
  'Home for residents. Grows into a bigger house, an apartment block and, near a hospital, a tower when its people are happy.': 'Дом для жителей. Когда они счастливы, он вырастает в большой дом, потом в многоэтажку, а рядом с больницей — в высотку.',
  'Clinic': 'Клиника',
  'Hospital': 'Больница',
  'Tower': 'Высотка',   // context: a house of the fourth level, a very tall block of flats; not the TV tower
  'Doctor nearby': 'Врач рядом',   // context: a line of a house's happiness: a clinic or a hospital is near
  'A doctor nearby: happier houses. It can become a hospital, and towers grow only near one.': 'Врач рядом: жителям домов веселее. Она может стать больницей, а высотки растут только рядом с больницей.',
  'Every four months an apartment block in its reach grows into a tower with 100 residents.': 'Раз в 4 месяца многоэтажка рядом вырастает в высотку на 100 жителей.',
  'Happy and full. The hospital lets one tower grow every {m} months. Before this one: {n}.': 'Все счастливы и мест нет. Раз в {m} месяца больница даёт вырасти одной высотке. Перед этой: {n}.',   // context: a card of an apartment block; {n} is how many blocks grow before it
  'Room in towers': 'Мест в высотках',   // context: a line of the clinic's upgrade table: how many more residents the towers round the hospital will hold
  'Towers in its reach': 'Высоток рядом',
  'Apartment blocks that may grow': 'Многоэтажек могут вырасти',   // context: a figure of the hospital's card: apartment blocks near it that may become towers
  'A hospital here: {n} apartment blocks may become towers, +{m} residents': 'Больница здесь: новых высоток — {n}, жителей +{m}',
  'A hospital here: no apartment block to become a tower': 'Больница здесь: многоэтажек рядом нет, высоткам расти не из чего',
  'The hospital nearby does not work: no tower can grow here.': 'Больница рядом не работает: высотка здесь не вырастет.',
  'Needs a hospital nearby to become a tower.': 'Чтобы стать высоткой, нужна больница рядом.',
  'Needs a hospital nearby to become a tower: the clinic can become one.': 'Для высотки нужна больница рядом: улучши клинику.',
  'Build a clinic': 'Построить клинику',
  'Show the clinic': 'Показать клинику',
  'Build a bridge': 'Построить мост',
  'Build a stadium': 'Построить стадион',
  'Upgrade: {name}': 'Улучшить: {name}',   // context: a button on a house's card that opens the card of a service near it: a park, a shop …
  'The land here is almost full: grow taller with a hospital, or cross the river.': 'Земля здесь почти кончилась: расти вверх с больницей или иди за реку.',
  'The land here is almost full: cross the river.': 'Земля здесь почти кончилась: иди за реку.',
  'The land here is almost full: grow taller with a hospital.': 'Земля здесь почти кончилась: расти вверх с больницей.',
  'Towers': 'Высотки',   // context: a figure of the finished city: how many towers of flats it has
  '<b>Tall or wide:</b> where a hospital reaches, happy apartment blocks grow into towers with 100 residents each. Put it where the centre of your city should be. Or build a wide city, with bridges over the water: both ways lead to the Capital.': '<b>Вверх или вширь:</b> рядом с больницей счастливые многоэтажки вырастают в высотки, по 100 жителей в каждой. Ставь её там, где будет центр города. Или строй город вширь, с мостами через воду: к столице ведут оба пути.',

  // ---------- fires that grow (session S5) ----------
  'Burnt down in a year: {n}. No fire station is near them.': 'Сгорело за год: {n}. Пожарной части рядом с ними нет.',   // context: the banner when a building burns down: n buildings in the last twelve months
  'The firefighters will put it out.': 'Пожарные его потушат.',   // context: the card of a burning building, after "On fire!"
  'No fire station is near, so nobody comes.': 'Пожарной части рядом нет, поэтому никто не приедет.',   // context: the card of a burning building, after "On fire!"
  'The firefighters put the fire out and are mending it. It is ready next month.': 'Пожарные потушили огонь и чинят здание. Оно будет готово в следующем месяце.',   // context: it: the building
  'The firefighters are mending it. It is ready next month.': 'Его чинят пожарные. Оно будет готово в следующем месяце.',   // context: it: a building that a title asks for
  'The firefighters are mending it': 'Его чинят пожарные',   // context: why a building cannot be upgraded or moved now
  'No fire station near: {n}.': 'Без пожарной части рядом: {n}.',   // context: the card about burnt buildings: n of them
  'No fire station would come here': 'Сюда пожарные не приедут',   // context: what the fire sign over a building means while a fire station is in the hand
  'Every building has a fire station near': 'У каждого здания есть пожарная часть рядом',
  'Buildings it would protect: {n}': 'Защитит зданий: {n}',   // context: the tip at a fire station that is being placed: buildings no other station protects yet
  // ---------- F1: festivals ----------
  'Festivals': 'Праздники',   // context: the head of the block on the hall's card
  'Street Fair': 'Ярмарка',   // context: a festival at the hall: stalls and dancing; a button with little room
  'Concert': 'Концерт',   // context: a festival at the stadium; a button with little room
  'City Day': 'День города',   // context: a festival at a landmark, with fireworks; a button with little room
  '{name}: months left {n}': '{name}: осталось месяцев — {n}',   // context: a festival that goes on
  'Newcomers more a month: {n}.': 'Новых жителей в месяц больше на {n}.',
  'Its place does not work: nobody comes.': 'Место праздника не работает: никто не едет.',
  'The city rests. Months until the next festival: {n}.': 'Город отдыхает. Месяцев до следующего праздника: {n}.',
  'Not during a flood.': 'Не во время наводнения.',
  'It lasts {n} months, then the city rests for {m}.': 'Праздник идёт {n} месяца, потом город отдыхает {m} месяца.',   // context: a festival; {n} and {m} are 4
  'A concert needs a stadium.': 'Для концерта нужен стадион.',
  'City Day needs an amusement park, a zoo or a TV tower.': 'Для Дня города нужен луна-парк, зоопарк или телебашня.',
  'The street fair begins! Cakes, balloons and music!': 'Ярмарка началась! Пироги, шары и музыка!',
  'The concerts begin! The whole stadium sings!': 'Концерты начались! Поёт весь стадион!',
  'City Day begins! Look at the sky!': 'День города начался! Смотри в небо!',
  'The street fair is over. The cakes are all eaten!': 'Ярмарка закончилась. Все пироги съедены!',
  'The last song is over. Everybody still hums it!': 'Последняя песня спета. Её до сих пор напевают все!',
  'City Day is over. People talk of nothing else!': 'День города закончился. Все только о нём и говорят!',
  'The festival is over: its place is gone.': 'Праздник закончился: его места больше нет.',
  'New residents: {n}.': 'Новых жителей: {n}.',   // context: how many people a festival brought
  'A festival brings more people: {name} +{n} a month.': 'Праздник привлечёт людей: {name} +{n} в месяц.',
  'When did we last dance in the street?': 'Когда мы в последний раз танцевали на улице?',
  '{name}: the place for a festival': '{name}: здесь можно устроить праздник',
  'We danced all night! Thank you!': 'Мы танцевали всю ночь! Спасибо!',
  'In {n} months': 'Через {n} мес.',   // context: the hall's button of the festivals: when the next one may begin
  '<b>Festivals:</b> five of them wait on the card of the hall. A street fair, a concert (it needs a stadium) and a City Day (an amusement park, a zoo or a TV tower) bring more people for some months. The inventors\' show (a university) brings money. The games (an arena) make everybody happy. Then the city rests, so choose what it needs now.': '<b>Праздники:</b> в карточке сельского совета или ратуши их пять. Ярмарка, концерт (нужен стадион) и День города (луна-парк, зоопарк или телебашня) на несколько месяцев привлекают больше людей. Выставка изобретателей (нужен университет) приносит деньги. Игры (нужна арена) радуют всех. Потом город отдыхает, поэтому выбирай то, что ему сейчас нужно.',
  // ---------- S6: the five stars, the records ----------
  'Fast city': 'Быстрый город',   // context: a star of the finished city: its Metropolis came soon
  'Happy city': 'Счастливый город',   // context: a star of the finished city
  'Green city': 'Зелёный город',   // context: a star of the finished city
  'Safe city': 'Безопасный город',   // context: a star of the finished city
  'Rich city': 'Богатый город',   // context: a star of the finished city
  'Stars': 'Звёзды',   // context: the five stars of a finished city; a row of the records
  'Stars: {n} of {m}': 'Звёзды: {n} из {m}',   // context: the head of the card with the five stars
  '{n} of {m}': '{n} из {m}',   // context: after a star sign: how many of the five stars
  'Title': 'Звание',   // context: a small button: back to the card of the next title
  'Titles': 'Звания',   // context: a small button: the titles won so far
  'A Metropolis within {time}.': 'Мегаполис не позже чем через {time}',   // context: the star Fast city; {time} is like 18 y 9 mo
  'Too late here: try it in the next city.': 'Поздно: попробуй в новом городе.',
  'Average happiness: a low tax, and services with room for all.': 'Среднее счастье: низкий налог и места для всех в парках и школах.',   // context: the star Happy city; beside it 80 / 85
  'Grown trees. Plant new ones and keep the old.': 'Взрослые деревья. Сажай новые и береги старые.',   // context: the star Green city; beside it 210 / 400
  'Young trees that still grow: {n}.': 'Ещё растут: {n}.',   // context: trees the player planted that do not count yet
  'Months with nothing burnt down or flooded.': 'Месяцы без сгоревших и затопленных зданий.',   // context: the star Safe city; beside it 12 / 60
  'Left over every month, at a tax of {tax} % or less.': 'Остаётся каждый месяц при налоге не выше {tax} %.',   // context: the star Rich city; beside it $12 000 / $24 000
  'Buildings in danger: {n}.': 'В опасности зданий: {n}.',   // context: after the star Safe city: no fire station near, or in reach of a flood
  'Your tax: {tax} %.': 'Твой налог: {tax} %.',
  'On Hard not for a city that the region helped.': 'На сложном уровне — только без помощи области.',   // context: why the stars Fast and Rich cannot be won here
  'Next star: {name}': 'Следующая звезда: {name}',   // context: the line under the bar; {name} is like Green city
  '⭐ The city has won the star {name}! Stars: {n} of {m}': '⭐ Новая звезда: {name}! Звёзды: {n} из {m}',   // context: a message; {name} is like Green city
  'The star {name} has gone for now. Stars: {n} of {m}': 'Звезда «{name}» пока погасла. Звёзды: {n} из {m}',   // context: a quiet message; it can be won again
  '<b>Stars:</b> a Metropolis can win five stars: fast, happy, green, safe and rich. Tap the title to see what each one asks for. A star can go again and be won again; the records keep the most stars you had at once. Every kind of map and every difficulty has records of its own.': '<b>Звёзды:</b> мегаполис может получить пять звёзд: быстрый, счастливый, зелёный, безопасный и богатый город. Нажми на звание вверху, и увидишь, что нужно для каждой. Звезда может погаснуть, и её можно получить снова; в рекордах остаётся больше всего звёзд сразу. Рекорды свои у каждой карты и каждой сложности.',
  'Five stars to win from now on: tap the title to see how.': 'Теперь можно получить пять звёзд: нажми на звание вверху, и увидишь, как их получить.',   // context: the dialog of the Metropolis; the five icons follow
  'The fastest way to each title, the biggest population and the most stars at once. Tap a city to see its figures.': 'Самый быстрый путь к каждому званию, самое большое население и больше всего звёзд сразу. Нажми на город, чтобы увидеть его рекорды.',   // context: under the table of the records
  // ---------- what a newcomer sees (session U2) ----------
  'A park near it would help it to grow': 'Парк рядом поможет ему вырасти',
  'A shop near it would help it to grow': 'Магазин рядом поможет ему вырасти',
  'a park or a shop near helps': 'поможет парк или магазин рядом',
  'it stays small for now': 'пока останется маленьким',
  'No road here: it will not work': 'Здесь нет дороги: работать не будет',
  'This road does not lead to the highway yet: draw it on.': 'Эта дорога пока не ведёт к шоссе: проложи её дальше.',
  'Happiness by the tax': 'Счастье из-за налога',
  'no change': 'как обычно',
  'In {n} months fires and floods may come: a fire station and a wall help.': 'Через {n} мес. возможны пожары и наводнения: помогут пожарная часть и дамба.',
  'Tap one to make it bigger: {list}': 'Нажми на здание, чтобы его улучшить: {list}',
  'Newcomers find no home': 'Новым жителям негде жить',
  'No free lot by a road': 'Нет свободных мест у дороги',
  'Newcomers find no home, the land is full': 'Негде жить, и места больше нет',
  'Nobody wants the free homes': 'В свободные дома никто не хочет',
  'Residents without work: {n}': 'Жители без работы: {n}',
  'One of these is done, that is enough:': 'Одно из них есть, этого достаточно:',
  'And a project:': 'И проект:',
  'It can be rebuilt for half the price. A home comes back one level lower.': 'Его можно отстроить за полцены. Дом вернётся на уровень ниже.',
  'Rebuild it': 'Отстроить',
  'Repair it': 'Починить',
  'buildings it would protect: {n}': 'защитит зданий: {n}',
  // ---------- the World Fair, the Old Town Square, the residents' money box (session G2) ----------
  'World Fair': 'Всемирная выставка',
  'Old Town Square': 'Старая площадь',
  'Houses round the square stay small, and people come to see them.': 'Дома вокруг площади остаются маленькими, и люди едут на них посмотреть.',
  'Every hall shows what your city has: the more you have, the more people come.': 'Каждый павильон показывает, что есть в твоём городе: чем больше, тем больше людей приедет.',
  'Every next hall is dearer. Open the best one first!': 'Каждый следующий павильон дороже. Открой сначала лучший!',
  'Machine Hall': 'Павильон машин',   // context: a hall of the World Fair
  'Hall of Ideas': 'Павильон идей',
  'World Hall': 'Павильон мира',   // context: its guests come from the whole world
  'Tower Hall': 'Павильон башен',
  'Sea Hall': 'Павильон моря',
  'Garden Hall': 'Павильон садов',
  'Goods of the factories: {n}': 'Товары заводов: {n}',   // context: on a hall's button, little room
  'Desks in offices: {n}': 'Места в офисах: {n}',
  'Guests in hotels: {n}': 'Гости гостиниц: {n}',
  'Residential towers: {n}': 'Жилые башни: {n}',
  'Residents over the water: {n}': 'Жители за рекой: {n}',
  'City Gardens: {n}': 'Городские сады: {n}',
  'More goods from factories make it stronger.': 'Больше товаров на заводах — больше людей приедет.',
  'More office desks near a university make it stronger.': 'Больше мест в офисах рядом с университетом — больше людей приедет.',
  'More guests in the hotels make it stronger.': 'Больше гостей в гостиницах — больше людей приедет.',
  'More residential towers make it stronger.': 'Больше жилых башен — больше людей приедет.',
  'More residents on the other bank make it stronger.': 'Больше жителей на другом берегу — больше людей приедет.',
  'More City Gardens make it stronger.': 'Больше городских садов — больше людей приедет.',
  'Halls': 'Павильоны',   // context: how many of the fair's six are open: Halls 2 / 6
  'Choose a hall. Each costs {cost} now.': 'Выбери павильон. Любой сейчас стоит {cost}.',
  'All six halls are open!': 'Все шесть павильонов открыты!',
  'This land has no other bank.': 'На этой земле нет другого берега.',
  'It is as strong as a hall can be.': 'Сильнее павильон уже не станет.',
  'It opens when it brings {n} newcomers a month.': 'Его можно открыть, когда он будет давать новых жителей в месяц: {n}.',
  'This hall would bring too few people yet': 'Этот павильон пока привлечёт слишком мало людей',
  'Open: {name}': 'Открыть: {name}',   // context: a hall of the fair, its price follows
  'People come for its halls: {n} a month': 'Павильоны дают новых жителей в месяц: {n}',
  'Small houses round it': 'Маленькие дома вокруг',   // context: how many of them are lived in
  'Houses that stay small: {n}': 'Домов, которые останутся маленькими: {n}',
  '{n} newcomers a month': 'Новых жителей в месяц: {n}',   // context: n: with a plus
  'Too few small houses near: nobody would come': 'Рядом мало маленьких домов: никто не приедет',
  'It stays small: the Old Town Square is near.': 'Останется маленьким: рядом Старая площадь.',   // context: a house
  'Built this month: Undo gives the whole price back, and the homes that made room for it.': 'Построено в этом месяце: отмена вернёт всю цену и дома, которые стояли здесь.',
  'Pull down and build': 'Снести и построить',   // context: the button ✔ where homes would have to go
  'Homes that would go: {n}, residents: {m}': 'Придётся снести домов: {n}, жителей в них: {m}',
  'Buildings that would go: {n}': 'Придётся снести зданий: {n}',
  'No free place {w} × {h}. Homes that would have to go: {n}. Tap to see them.': 'Нет места {w} × {h}. Придётся снести домов: {n}. Нажми, чтобы их увидеть.',
  'No free place {w} × {h}. Buildings that would have to go: {n}. Tap to see them.': 'Нет места {w} × {h}. Придётся снести зданий: {n}. Нажми, чтобы их увидеть.',
  'The project is missing, so the residents collect for it: {cost} a month.': 'Не хватает только проекта, и жители собирают на него деньги: {cost} в месяц.',
  'You have the people but not the money? The residents collect it for you.': 'Жителей хватает, а денег нет? Жители соберут их для тебя.',
  'The residents have put by': 'Жители накопили',
  'The residents collect: {name}': 'Жители собирают: {name}',   // context: money for a project; its name follows
  'The residents collect': 'Жители собирают',   // context: a sum follows
  'The money is there: choose a project': 'Деньги есть: выбери проект',
  'The money is there: tap to choose a hall.': 'Деньги есть: нажми и выбери павильон.',
  'No hall would bring enough people yet: tap to see what they need.': 'Пока ни один павильон не привлечёт достаточно людей: нажми и узнай, чего им не хватает.',
  'World Fair with {n} halls': 'Всемирная выставка, павильонов: {n}',
  'Halls open: {n} of {m}.': 'Открыто павильонов: {n} из {m}.',
  'First its grounds, then the halls you choose.': 'Сначала площадка, потом павильоны на твой выбор.',
  'Your homes stand empty: build work, not homes': 'Дома пустуют: строй не дома, а рабочие места',
  '<b>The World Fair:</b> the Capital asks for a fair with three halls. Every hall shows what your city has: the more you have, the more people come. Every next hall is dearer, so open the best one first! Houses round an <b>Old Town Square</b> stay small, and people come to see them. And when you have the people for a title but not the money for its project, the residents collect it for you.': '<b>Всемирная выставка:</b> столице нужна выставка с тремя павильонами. Каждый павильон показывает, что есть в твоём городе: чем больше, тем больше людей приедет. Каждый следующий павильон дороже, поэтому открой сначала лучший! Дома вокруг <b>Старой площади</b> остаются маленькими, и люди едут на них посмотреть. А если жителей для звания хватает, а денег на проект нет, жители соберут их для тебя.',
  // ---------- G3: the Central Station, two festivals, the tax a percent at a time, what can be upgraded ----------
  'Central Station': 'Главный вокзал',
  'Trains bring people for your empty jobs: do they move in, or come for the day and pay?': 'Поезда привозят людей на свободные рабочие места. Пусть переезжают или приезжают на день и платят?',   // context: the station's card, over its two buttons
  'They move in': 'Переезжают',   // context: a button of the station: its train brings new residents
  'They come for the day': 'Приезжают на день',   // context: a button of the station: they work and pay, but do not live here
  'Almost every job is taken: nobody has a reason to come. Build work.': 'Почти вся работа занята: приезжать незачем. Построй рабочие места.',
  'The trains are full. More empty jobs bring no more.': 'Поезда полны. Больше свободной работы людей не прибавит.',
  'The more jobs are empty, the more people come.': 'Чем больше свободной работы, тем больше людей приедет.',
  'Its trains today: {a}, or {b}': 'Поезда сегодня: {a} или {b}',   // context: a: newcomers a month, b: money a month
  'Trains': 'Поезда',   // context: a line of the budget: what the people who come for the day pay
  'No new land: a school becomes one. {draw} newcomers a month. It opens the Inventors\' Show, and offices need one near.': 'Им становится школа. Новых жителей в месяц: {draw}. Открывает выставку изобретателей, нужен офисам.',
  'Happier houses in a wide area: {happy}. {draw} newcomers a month. It opens the Concert.': 'Дома далеко вокруг счастливее: {happy}. Новых жителей в месяц: {draw}. Открывает концерт.',
  'No new land: a stadium becomes one. Happier houses, no noise. It opens the Games.': 'Без новой земли: ею становится стадион. Дома счастливее, шума нет. Открывает игры.',
  'The most newcomers: {draw} a month. The hotels get more guests. It is loud and takes {w} × {h} tiles.': 'Больше всего новых жителей: {draw} в месяц. В гостиницах больше гостей. Шумит и занимает {w} × {h} клеток.',
  'Planes bring more new residents every month, and more guests for the hotels — but they are loud.': 'Самолёты каждый месяц привозят больше новых жителей и гостей для гостиниц — но они шумят.',
  'One is enough for the title. Each opens something of its own.': 'Для звания хватит одного. Каждое открывает что-то своё.',   // context: over the projects of a title, of which the city needs one
  'Inventors\' Show': 'Выставка изобретателей',   // context: a festival at a university; a button with little room
  'The Games': 'Игры',   // context: a festival of sport at the arena, like the Olympic Games; a button with little room
  'The inventors\' show needs a university.': 'Для выставки изобретателей нужен университет.',
  'The games need an arena.': 'Для игр нужна арена.',
  'The inventors\' show begins! Balloons, sparks and strange machines!': 'Выставка изобретателей началась! Воздушные шары, искры и странные машины!',
  'The inventors\' show is over. Every machine has found a buyer!': 'Выставка изобретателей закончилась. Каждая машина нашла покупателя!',
  'The games begin! The whole city runs and cheers!': 'Игры начались! Весь город бегает и болеет за своих!',
  'The games are over. Everybody has won something!': 'Игры закончились. Каждый что-нибудь выиграл!',
  'It brings {cost} a month.': 'Приносит в месяц: {cost}.',   // context: the inventors' show that goes on
  'Every home is happier: {n}.': 'Все дома счастливее: {n}.',   // context: the games that go on; n: with a plus
  'It brought {cost}.': 'Принесла: {cost}.',   // context: the inventors' show that is over
  'One percent more: more money, fewer newcomers.': 'На один процент больше: больше денег, меньше новых жителей.',   // context: the budget card, over two buttons: a percent less, a percent more
  'The next title waits for people, not for money. A lower tax brings them.': 'До нового звания не хватает людей, а не денег. Налог пониже их привлечёт.',
  'Full homes that this tax keeps from growing': 'Полные дома, которым расти мешает налог',
  'Your tax is {tax}\u00a0%. At {n}\u00a0%:': 'Твой налог — {tax}\u00a0%. При {n}\u00a0%:',   // context: the People card
  'homes that would grow: {n}': 'выросло бы домов: {n}',
  'What can be upgraded now': 'Что можно улучшить сейчас',   // context: a button and the head of a card
  'The best bargain stands on top.': 'Самое выгодное — сверху.',
  'What each brings every month:': 'Что каждое даёт в месяц:',
  'Counting …': 'Считаем…',
  'Nothing now: every level the city may have is there. The next title opens more.': 'Сейчас ничего: всё, что можно, уже улучшено. Новое звание откроет ещё.',
  'towers: {n}': 'башен: {n}',   // context: the towers a hospital would let grow: a figure with little room
  'homes: {n}': 'домов: {n}',   // context: homes that would be happier: a figure with little room, after 😊
  'jobs: {n}': 'работа: {n}',   // context: n: with a plus; a figure with little room
  'in {n} months': 'через {n} мес.',   // context: when the money for it is there
};
