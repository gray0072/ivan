'use strict';

// School Defence — the Russian texts, keyed by the English text (core/i18n.js). A session adds lines
// only inside its own section; every line ends with a comma.
const TEXT_RU = {
  // ── screens and HUD ──
  "Play": "Играть",
  "Continue": "Продолжить",
  "Continue · Day {day}": "Продолжить · День {day}",
  "Open the calendar": "Открыть календарь",
  "30 days until the vaccine. Hold the school!": "30 дней до вакцины. Держим школу!",
  "The school held for 30 days!": "Школа продержалась 30 дней!",
  "Change the hero": "Сменить героя",
  "Difficulty": "Сложность",
  "Easy": "Легко", // context: a difficulty level
  "Medium": "Средне", // context: a difficulty level
  "Hard": "Сложно", // context: a difficulty level
  "Fewer and weaker zombies, more lives, stones stop them for longer.": "Зомби меньше и они слабее, жизней больше, камень останавливает дольше.",
  "The town as it is: no gifts, no mercy.": "Город как есть: без подарков и поблажек.",
  "More and tougher zombies, fewer lives, and the first wave does not wait.": "Зомби больше и они крепче, жизней меньше, первая волна не ждёт.",
  "Sound": "Звук",
  "Hints": "Подсказки",
  "On": "вкл.", // context: a switch, after "Sound:" or "Hints:"
  "Off": "выкл.", // context: a switch, after "Sound:" or "Hints:"
  "The intro": "Начало", // context: a button that plays the opening cartoon again
  "The ending": "Концовка", // context: a button that plays the closing cartoon
  "Who defends the school?": "Кто защищает школу?",
  "A boy": "Мальчик",
  "A girl": "Девочка",
  "Name": "Имя",
  "Another funny name": "Другое смешное имя",
  "To the roof!": "На крышу!", // context: the button that ends the pick of the hero; the hero stands on the school's roof
  "Done": "Готово",
  "Back": "Назад",
  "Close": "Закрыть",
  "How to play": "Как играть",
  "Build": "Строй",
  "Pick a card below, then tap a free cell of the yard. Posts cost parts; every zombie you knock out drops some.": "Выбери карточку внизу, потом нажми на свободную клетку двора. Посты стоят деталей; детали выпадают из оглушённых зомби.",
  "Throw": "Бросай",
  "Tap a zombie: the hero on the roof throws a stone and it stumbles. Hold to keep throwing.": "Нажми на зомби: с крыши полетит камень, и зомби споткнётся. Держи палец, чтобы бросать ещё.",
  "Call a teacher": "Зови учителя",
  "Tap a teacher, then the place in the yard. Then the teacher needs a rest.": "Нажми на учителя, потом на место во дворе. После этого учителю нужен отдых.",
  "Repair": "Чини",
  "Tap a post to make it stronger, tap a broken barricade to mend it. Behind the barricades is the school!": "Нажми на пост, чтобы его усилить, на сломанную баррикаду, чтобы починить. За баррикадами школа!",
  "Collect stars": "Собирай звёзды",
  "No zombie got in: three stars. Spend them on the Upgrades board; you can always take them back.": "Ни один зомби не прошёл: три звезды. Трать их на доске улучшений; их всегда можно вернуть.",
  "<b>Keys:</b> 1–6 a post, Q W E a teacher, U upgrade, N the next wave, F speed, P pause. The right button cancels.": "<b>Клавиши:</b> 1–6 пост, Q W E учитель, U улучшить, N следующая волна, F скорость, P пауза. Правая кнопка мыши отменяет выбор.",
  "Start screen": "На главную",
  "The vaccine: {pct} % ready": "Вакцина готова на {pct} %",
  "{n} day to go|{n} days to go": "Остался {n} день|Осталось {n} дня|Осталось {n} дней",
  "Ready!": "Готова!", // context: the vaccine is ready (feminine in Russian)
  "Day {day}": "День {day}",
  "Play day {day}": "Играть день {day}",
  "Win day {day} first": "Сначала пройди день {day}",
  "All 30 days!": "Все 30 дней!",
  "Tap a day to play it again for more stars.": "Нажми на день, чтобы сыграть его снова и собрать больше звёзд.",
  "Won on Easy": "Пройден на лёгком",
  "Won on Medium": "Пройден на среднем",
  "Won on Hard": "Пройден на сложном",
  "Calendar": "Календарь",
  "Upgrades": "Улучшения",
  "Cards": "Карточки", // context: an album with a card for every zombie, post and teacher
  "Rain": "Дождь",
  "Every zombie is wet: the zap hits twice as hard. Chalk gets soggy.": "Все зомби мокрые: разряд бьёт вдвое сильнее. Мел размокает.",
  "Night": "Ночь",
  "Posts shoot only at what is lit. The hero can aim at the eyes in the dark.": "Посты стреляют только туда, где светло. А с крыши можно целиться по глазам в темноте.",
  "Clear": "Ясно", // context: the weather
  "Good weather for a walk. The zombies think so too.": "Хорошая погода для прогулки. Зомби тоже так думают.",
  "Free posts come on a belt. Build what you get!": "Бесплатные посты едут по ленте. Строй из того, что приехало!",
  "No new posts today: the hero shoots twice as fast and four times as hard.": "Новых постов сегодня нет: стреляем с крыши вдвое быстрее и вчетверо сильнее.",
  "The school has no light. You get lanterns to put in the yard.": "В школе нет света. Зато есть фонари: ставь их во дворе.",
  "All the parts come at the start, and there will be no more.": "Все детали выдают сразу, больше их не будет.",
  "New": "Новое",
  "Who is coming": "Кто идёт",
  "Stops it: {what}": "Чем остановить: {what}",
  "Take {max} posts": "Возьми {max} постов",
  "Take {max} teachers": "Возьми {max} учителей",
  "{max} posts is the most: tap one to leave it at home": "Больше {max} постов нельзя: нажми на лишний, чтобы оставить его дома",
  "{max} teachers is the most: tap one to leave it at home": "Больше {max} учителей нельзя: нажми на лишнего, чтобы оставить его дома",
  "Take at least one post with you": "Возьми с собой хотя бы один пост",
  "Start": "Начать",
  "{n} life|{n} lives": "{n} жизнь|{n} жизни|{n} жизней",
  "Get ready": "Готовься",
  "Wave {n} / {of}": "Волна {n} / {of}",
  "Wave {n}": "Волна {n}",
  "The last wave!": "Последняя волна!",
  "The boss is here!": "А вот и босс!",
  "Wave cleared: +{n} parts": "Волна отбита: +{n} деталь|Волна отбита: +{n} детали|Волна отбита: +{n} деталей",
  "A zombie got into the school!": "Зомби пробрался в школу!",
  "The caretaker swept it out!": "Завхоз вымел его шваброй!",
  "The barricade of lane {lane} is broken!": "Баррикада на дорожке {lane} сломана!",
  "{name}, the school is safe!": "{name}, школа спасена!",
  "Speed (F)": "Скорость (F)",
  "Pause (P)": "Пауза (P)",
  "Repair the barricade": "Починить баррикаду",
  "Start the day": "Начать день",
  "Next wave: {s} s": "Волна через {s} с",
  "{s} s": "{s} с", // context: seconds
  "Free": "Даром", // context: a post card without a price
  "Lantern": "Фонарь",
  "No lanterns left": "Фонари кончились",
  "A box is on its way…": "Коробка уже едет…",
  "{name}: {n} parts short": "{name}: не хватает {n} детали|{name}: не хватает {n} деталей|{name}: не хватает {n} деталей",
  "{name}: ready in {s} s": "{name}: через {s} с",
  "Damage": "Урон",
  "Hits a second": "Ударов в секунду",
  "Health": "Здоровье",
  "Reach in cells": "Дальность в клетках",
  "Upgrade": "Улучшить", // context: a button on the card of a post
  "Take": "Взять", // context: a button that picks one of two masteries of a post
  "Level {level}: from day {day}": "Уровень {level}: с дня {day}",
  "Masteries: from day {day}": "Мастерство: с дня {day}", // context: the special upgrade of a post after level 3
  "Sell": "Продать",
  "Sure? Sell": "Точно продать?",
  "Paused": "Пауза",
  "Restart the day": "День заново",
  "A day is not saved in the middle.": "День не сохраняется на середине.",
  "The school is overrun!": "Школу захватили!",
  "Most zombies came in lane {lane}. Put more posts there.": "Больше всего зомби прошло по дорожке {lane}. Поставь там больше постов.",
  "Cheats were used: no stars are saved.": "Были читы: звёзды не сохраняются.",
  "Try again": "Ещё раз",
  "The school held": "Школа выстояла",
  "More than half of the lives left": "Осталось больше половины жизней",
  "No zombie got in": "Ни один зомби не прошёл",
  "The school is saved!": "Школа спасена!",
  "Day {day} survived!": "День {day} пройден!",
  "Tomorrow: {name}": "Завтра: {name}",
  "Play the day again": "Сыграть день снова",
  "Next day": "Следующий день",
  "Hero": "Герой",
  "Teachers": "Учителя",
  "School": "Школа",
  "Bought": "Куплено",
  "Buy: {name}": "Купить: {name}",
  "to spend": "свободно", // context: after the number of free stars
  "Take all stars back": "Вернуть все звёзды",
  "Nothing yet. Win days with more stars!": "Пока пусто. Проходи дни и собирай звёзды!",
  "Everything here is yours!": "Здесь всё уже твоё!",
  "{name}: after {what}": "{name}: сначала {what}",
  "{name}: from day {day}": "{name}: с дня {day}",
  "Zombies": "Зомби",
  "Posts": "Посты", // context: what the pupils build in the yard to stop zombies
  "Speed": "Скорость",
  "Strength": "Сила",
  "Price": "Цена",
  "Rest": "Отдых", // context: the seconds a teacher rests before helping again
  "What stops it:": "Чем остановить:",
  "Teacher's note:": "Замечание учителя:",
  "Cheat: {what}": "Чит: {what}",
  "the day is won": "день пройден",
  "the day is lost": "день проигран",
  "500 parts": "500 деталей",
  "the next wave": "следующая волна",
  "every zombie is knocked out": "все зомби оглушены",
  "barricades and lives are full": "баррикады и жизни полны",
  "every teacher is ready": "все учителя готовы",
  "the last wave": "последняя волна",
  "everything is open, nothing is saved": "всё открыто, ничего не сохраняется",
  "10 more stars, nothing is saved": "ещё 10 звёзд, ничего не сохраняется",

  // ── posts, zombies, teachers, upgrades (data/) ──

  // ── days and radio lines (data/days.js) ──

  // ── hints ──

  // ── cartoons ──

  // ── refusals of the rules (sim/) ──
};
