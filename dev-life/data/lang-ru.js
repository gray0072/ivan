'use strict';

// Dev Life — Russian texts, keyed by the English text (core/i18n.js, docs/languages.md). SHARED FILE IN SECTIONS
// (spec/contracts.md › Shared files): a track writes only inside the section its header names as the owner; a key
// may stand only once in the whole table — search it before adding, common words go to `common`. Plain words first,
// the real term marked [[id]] like the English (spec/words.md › Writing rules); «предложение о работе», not «оффер».
// Brand and model names stay as they are. Every key here is in data/lang-sv.js too (tools/i18n-check.js).

const TEXT_RU = {

  // ── common · owner: session 2 · track D (the months and weekdays: the integrator) ──
  "Jan": "янв", "Feb": "фев", "Mar": "мар", "Apr": "апр", "May": "мая", "Jun": "июн",
  "Jul": "июл", "Aug": "авг", "Sep": "сен", "Oct": "окт", "Nov": "ноя", "Dec": "дек",
  "Mon": "Пн", "Tue": "Вт", "Wed": "Ср", "Thu": "Чт", "Fri": "Пт", "Sat": "Сб", "Sun": "Вс",
  "{d} January {y}": "{d} января {y}", "{d} February {y}": "{d} февраля {y}", "{d} March {y}": "{d} марта {y}",
  "{d} April {y}": "{d} апреля {y}", "{d} May {y}": "{d} мая {y}", "{d} June {y}": "{d} июня {y}",
  "{d} July {y}": "{d} июля {y}", "{d} August {y}": "{d} августа {y}", "{d} September {y}": "{d} сентября {y}",
  "{d} October {y}": "{d} октября {y}", "{d} November {y}": "{d} ноября {y}", "{d} December {y}": "{d} декабря {y}",
  "January {y}": "Январь {y}", "February {y}": "Февраль {y}", "March {y}": "Март {y}", "April {y}": "Апрель {y}",
  "May {y}": "Май {y}", "June {y}": "Июнь {y}", "July {y}": "Июль {y}", "August {y}": "Август {y}",
  "September {y}": "Сентябрь {y}", "October {y}": "Октябрь {y}", "November {y}": "Ноябрь {y}", "December {y}": "Декабрь {y}",



  // ── basics: the meters and the activities (data/meters.js) · owner: the integrator ──
  "Energy": "Энергия",
  "The day's fuel: how well you work and learn today.": "Топливо на день: как хорошо ты сегодня работаешь и учишься.",
  "Rest": "Отдых",
  "Your sleep balance. Short nights pull it down, good nights fill it.": "Твой запас сна. Короткие ночи его тратят, хорошие — пополняют.",
  "Fitness": "Форма",
  "Shape and stamina. Your weight is shown with it.": "Форма и выносливость. Рядом показан твой вес.",
  "Health": "Здоровье",
  "The base of the body: how often you get ill and how fast you get well.": "Основа тела: как часто ты болеешь и как быстро выздоравливаешь.",
  "Back & Eyes": "Спина и глаза",
  "Your back, eyes and wrists. The chair, the screen and breaks decide it.": "Спина, глаза и запястья. Всё решают стул, экран и перерывы.",
  "Mood": "Настроение",
  "How cheerful you are.": "Насколько тебе радостно.",
  "Calm": "Спокойствие",
  "The opposite of stress. Deadlines and money worries lower it.": "Противоположность стресса. Его снижают сроки и заботы о деньгах.",
  "Spark": "Искра",
  "Inspiration and curiosity. New things raise it; it speeds up learning.": "Вдохновение и любопытство. Новое её разжигает, а она ускоряет учёбу.",
  "Friends": "Друзья",
  "Your circle of friends. Time together keeps it.": "Твой круг друзей. Его держит время вместе.",
  "Love": "Любовь",
  "You and your partner. Time together keeps it.": "Ты и твой партнёр. Любовь держит время вместе.",
  "Kids": "Дети",
  "Your bond with each child. Family time grows it.": "Твоя связь с каждым ребёнком. Она растёт от времени с семьёй.",
  "Sleep": "Сон",
  "Classes": "Занятия",
  "Work": "Работа",
  "Commute": "Дорога",
  "Learning": "Учёба",
  "Side project": "Свой проект",
  "Sport": "Спорт",
  "Family": "Семья",
  "Hobby & rest": "Хобби и отдых",
  "Chores & meals": "Быт и еда",



  // ── start (the session-1 placeholder) · owner: the integrator, then session 2 · track D ──
  "{name}, {age} · {date} · {home}": "{name}, {age} · {date} · {home}",
  "A programmer's life, from the first day of university in 2010 to the 50th birthday.": "Жизнь программиста — от первого дня в университете в 2010 году до 50-летия.",
  "The game is being built. This is its skeleton.": "Игра ещё строится. Это её каркас.",
  "New life": "Новая жизнь",



  // ── hud · owner: session 2 · track D ──



  // ── card · owner: session 2 · track D ──



  // ── routine · owner: session 2 · track D ──



  // ── tabs (the host, 🎓, 💰) · owner: session 2 · track D ──



  // ── why and glossary · owner: session 2 · track D ──



  // ── pause and settings · owner: session 2 · track D ──



  // ── sim: the Life feed's lines of the core sim · owner: session 1 · track A ──



  // ── skills (data/skills.js) · owner: the integrator, then session 3 · track A ──
  "Fundamentals": "Основы",
  "Web frontend": "Веб-фронтенд",
  "Backend": "Бэкенд",
  "Mobile": "Мобильная разработка",
  "Databases": "Базы данных",
  "DevOps & Cloud": "DevOps и облака",
  "Data & AI": "Данные и ИИ",
  "Game dev": "Разработка игр",
  "Security": "Безопасность",
  "Hardware": "Железо",
  "AI tools": "ИИ-инструменты",
  "English": "Английский",
  "Communication": "Общение",
  "Leadership": "Лидерство",
  "Product & business": "Продукт и бизнес",
  "none": "нет",
  "beginner": "новичок",
  "junior": "младший",
  "middle": "средний",
  "senior": "старший",
  "expert": "эксперт",
  "guru": "гуру",



  // ── university (data/university.js, sim/university.js) · owner: session 2 · track A ──
  "Programming basics": "Основы программирования",
  "Calculus": "Математический анализ",
  "Discrete maths": "Дискретная математика",
  "Computer architecture": "Архитектура компьютера",



  // ── events · student cards · owner: session 2 · track B ──



  // ── career (data/jobs.js, data/questions.js, sim/career.js, sim/offers.js, sim/market.js) · owner: session 3 · track A ──



  // ── computer (data/parts.js, data/desk.js, sim/computer.js) · owner: session 3 · track B ──
  "Old 2006 laptop": "Старый ноутбук 2006 года",
  "Small dorm desk": "Маленький стол в общежитии",
  "Wooden chair": "Деревянный стул",
  "Ceiling light": "Потолочная лампа",
  "Earbuds": "Наушники-вкладыши",



  // ── career-ui · owner: session 3 · track C ──



  // ── life (data/homes.js, sim/people.js, sim/home.js, sim/body.js illness, sim/autopilot.js) · owner: session 4 · track A ──
  "Dorm room": "Комната в общежитии",



  // ── timeline (data/eras.js, data/goals.js) · owner: session 4 · track B (the chapters and the wheel: the integrator) ──
  "Hello, World": "Привет, мир",
  "Stack Overflow": "Stack Overflow",
  "Merge Request": "Merge Request",
  "Work From Home": "Работа из дома",
  "The AI Era": "Эпоха ИИ",
  "The Long Game": "Долгая игра",
  "Legacy": "Наследие",
  "Career": "Карьера",
  "Money": "Деньги",
  "Mind": "Настрой",
  "Love & Family": "Любовь и семья",
  "Growth": "Рост",
  "Home": "Дом",



  // ── events · history, market, life and mishap cards · owner: session 4 · track B ──



  // ── pc-ui · owner: session 4 · track C ──



  // ── life-tab · owner: assigned in the session 4 brief ──



  // ── goals and the Gallery (sim/goals.js, sim/gallery.js) · owner: session 5 · track A ──



  // ── reports · owner: session 5 · track C ──



  // ── cheats · owner: the integrator ──

};
