'use strict';

// Vesper Drive — the Russian texts, keyed by the English ones (core/i18n.js). Checked by tools/i18n-check.js. The words of the
// game: credits = кредиты (кр), rewind = перемотка, Board = Табло, Low Road = Нижняя дорога. The player is «ты».

const TEXT_RU = {
  // the title, difficulty, settings
  "One city. A hundred drivers. One night a year.": "Один город. Сто гонщиков. Одна ночь в году.",
  "Continue": "Продолжить",
  "Day {n}": "День {n}", // context: the number of the day in the game
  "New game": "Новая игра",
  "Settings": "Настройки",
  "Difficulty": "Сложность",
  "Easy": "Легко",
  "Medium": "Средне", // context: the difficulty
  "Hard": "Сложно",
  "Help with steering and braking, calmer rivals, 5 rewinds": "Помощь с рулём и тормозом, соперники спокойнее, 5 перемоток",
  "Light help, 2 rewinds": "Небольшая помощь, 2 перемотки",
  "No help, faster rivals, no rewind": "Без помощи, соперники быстрее, без перемотки",
  "Sound": "Звук",
  "Music": "Музыка",
  "On": "Вкл", // context: a switch
  "Off": "Выкл", // context: a switch
  "Start again? The game of day {n} will be lost.": "Начать заново? Игра дня {n} пропадёт.",
  "Start again": "Начать заново",
  "Cancel": "Отмена",
  "Back": "Назад",
  "Picture quality": "Качество картинки",
  "Auto": "Авто", // context: the game chooses the quality
  "Low": "Низкое", // context: picture quality
  "Middle": "Среднее", // context: picture quality
  "High": "Высокое", // context: picture quality
  "Auto follows the speed of the device": "«Авто» подстраивается под устройство",
  "Gears": "Передачи",
  "Automatic": "Автомат", // context: the gearbox
  "Manual": "Ручные", // context: the gearbox
  "E and Q on the keyboard, RB and LB on a gamepad": "E и Q на клавиатуре, RB и LB на геймпаде",
  "Automatic gas": "Автогаз", // context: the car accelerates by itself on a phone
  "The car pulls by itself, the right half is nitro": "Машина едет сама, правая половина — нитро",
  "The right half is gas, nitro has its own button": "Правая половина — газ, у нитро своя кнопка",
  // the pause and the controls
  "Pause": "Пауза",
  "Start the race again": "Начать гонку заново",
  "Leave the race": "Уйти из гонки",
  "To the title screen": "На главный экран",
  "Controls": "Управление",
  "Keyboard": "клавиатура",
  "Gamepad": "геймпад",
  "Touch": "сенсорный экран", // context: the kind of controls
  "Space": "Пробел", // context: the key
  "Drive": "Ехать",
  "Handbrake": "Ручник",
  "Nitro": "Нитро",
  "Gear up, down": "Передача выше, ниже",
  "Go in, take part": "Войти, участвовать",
  "Rewind": "Перемотка назад",
  "Camera": "Камера",
  "Map": "Карта",
  "Horn": "Гудок",
  "Gas, brake": "Газ, тормоз",
  "Left stick": "Левый стик",
  "Steering": "Руль",
  "Left half": "Левая половина", // context: of the screen
  "Right half": "Правая половина", // context: of the screen
  "Put a thumb down and slide: steering": "Поставь палец и веди вбок: руль",
  "Hold: nitro. The gas is automatic": "Держи: нитро. Газ сам",
  "Hold: gas": "Держи: газ",
  "Brake, reverse": "Тормоз, задний ход",
  "Handbrake: hold it in a bend to slide": "Ручник: держи в повороте, чтобы скользить",
  // the HUD
  "km/h": "км/ч",
  "km": "км",
  "m": "м", // context: metres
  "h": "ч", // context: hours
  "M": "млн", // context: millions
  "cr": "кр", // context: credits, the money of the city
  "N": "С", // context: north on the map
  "Low Road open": "Нижняя дорога открыта", // context: the road over the harbour floor, dry at low tide
  "Low Road under water": "Нижняя дорога под водой",
  "Lap": "Круг",
  "Time": "Время",
  "Drift": "Дрифт", // context: the label of the score
  "drift": "дрифт", // context: after a number: +350 drift
  "Go!": "Поехали!",
  "Lap {n}: {time}": "Круг {n}: {time}",
  "You found something!": "Находка!",
  "Into the garage": "В гараж",
  "Into the shop": "В магазин",
  "Into the paint shop": "В покрасочную",
  "Take part in the race": "Участвовать в гонке",
  "Look around": "Осмотреться",
  "Fill up nitro": "Заправить нитро",
  "Go in": "Войти",
  "This door opens later": "Эта дверь откроется позже",
  "The city wakes up …": "Город просыпается …",
  "Drive to the garage by the river": "Езжай в гараж у реки", // context: the first goal
  "Turn the phone sideways": "Поверни телефон боком",
  // the frame
  "Click this button with the mouse": "Нажми эту кнопку мышкой",
  "Press again to confirm": "Нажми ещё раз для подтверждения",
  "Cheat: {what}": "Чит: {what}",
  "This cheat does not work here": "Здесь этот чит не работает",
  "Skip": "Пропустить",
  "Next": "Дальше",
  "Go on": "Продолжить", // context: closes a talk
  // places and people
  "Glass Quarter": "Стеклянный квартал",
  "Old Vesper": "Старый Веспер",
  "Tern Harbour": "Гавань Крачек",
  "Lantern Hills": "Фонарные холмы",
  "Ironworks": "Железный цех",
  "Amber Coast": "Янтарный берег",
  "Mira Solberg": "Мира Сольберг",
  "Noor Adair": "Нур Адэр",
  "Iris Vane": "Айрис Вейн",
  "Tomas Quill": "Томас Квилл",
  "Juno Kask": "Юнона Каск",
  "Elio Marsh": "Элио Марш",
  "Berta Flint": "Берта Флинт",
  "Sunny Rask": "Санни Раск",
  "Pelle": "Пелле",
  "Viggo's last apprentice": "последняя ученица Вигго",
  "number 1 of the Board": "номер 1 Табло", // context: the Board: the city's table of 100 racers
  "leader of the Glass Quarter": "лидер Стеклянного квартала",
  "leader of Old Vesper": "лидер Старого Веспера",
  "leader of Tern Harbour": "лидер Гавани Крачек",
  "leader of Lantern Hills": "лидер Фонарных холмов",
  "leader of the Ironworks": "лидер Железного цеха",
  "leader of the Amber Coast": "лидер Янтарного берега",
  "the voice of Dusk FM": "голос «Сумерки FM»"
};
