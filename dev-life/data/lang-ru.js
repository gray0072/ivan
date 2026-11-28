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
  // the feed (sim/money.js, sim/skills.js)
  "Money is tight: the cheapest food and no going out for now": "Денег в обрез: пока самая дешёвая еда и никаких походов в кафе",
  "Money is fine again": "С деньгами снова всё в порядке",
  "Your parents helped with {n}": "Родители помогли: {n}",
  "Parents' help +{n}": "Помощь родителей +{n}",
  "Stipend +{n}": "Стипендия +{n}",
  "Salary +{n}": "Зарплата +{n}",
  "{skill} {from} → {to}": "{skill} {from} → {to}",
  "{skill}: the learning goal is reached": "{skill}: цель учёбы достигнута",
  "{skill} is getting rusty: level {to}": "{skill} забывается: уровень {to}",
  // a meter's causes (sim/meters.js → the Why? sheet)
  "Sleep, {h} h a week": "Сон, {h} ч в неделю",
  "Classes, {h} h a week": "Занятия, {h} ч в неделю",
  "Work, {h} h a week": "Работа, {h} ч в неделю",
  "Commute, {h} h a week": "Дорога, {h} ч в неделю",
  "Learning, {h} h a week": "Учёба, {h} ч в неделю",
  "Side project, {h} h a week": "Свой проект, {h} ч в неделю",
  "Sport, {h} h a week": "Спорт, {h} ч в неделю",
  "Family, {h} h a week": "Семья, {h} ч в неделю",
  "Friends, {h} h a week": "Друзья, {h} ч в неделю",
  "Hobby & rest, {h} h a week": "Хобби и отдых, {h} ч в неделю",
  "Chores & meals, {h} h a week": "Быт и еда, {h} ч в неделю",
  "It drifts back to normal": "Само возвращается к обычному",
  "Money worries": "Заботы о деньгах",
  "Food: fast food": "Еда: фастфуд",
  "Food: home cooking": "Еда: готовишь дома",
  "Food: the canteen": "Еда: столовая",
  "Food: healthy delivery": "Еда: здоровая доставка",
  "Your desk and your home": "Твой стол и твой дом",
  "{card}": "{card}",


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
  "Max snores": "Макс храпит",
  "Max, your roommate in the student house ([[dorm|dorm]]), snores like a small tractor. You woke up three times last night.": "Макс, твой сосед по комнате в [[общежитии|dorm]], храпит, как маленький трактор. Этой ночью он будил тебя три раза.",
  "Buy earplugs": "Купить беруши",
  "Ask Max to turn over": "Попросить Макса повернуться на бок",
  "Max tries. Some nights are quiet now.": "Макс старается. Теперь бывают тихие ночи.",
  "Live with it": "Потерпеть",
  "A party before the exam": "Вечеринка перед экзаменом",
  "It is the [[exam session|exam-session]], with an [[exam|exam]] every few days. Max's friends bring music and pizza to your room tonight.": "Идёт [[сессия|exam-session]]: [[экзамен|exam]] каждые несколько дней. Сегодня вечером друзья Макса несут к вам в комнату музыку и пиццу.",
  "Join for an hour": "Посидеть часок",
  "Party all night": "Гулять всю ночь",
  "Study in the library": "Учиться в библиотеке",
  "The student card is gone": "Пропал студенческий",
  "Your student card is lost. Without it there are no student prices ([[student discount|student-discount]]) and no library. A new card costs 100.": "Студенческий билет потерялся. Без него нет студенческих цен ([[скидки|student-discount]]) и библиотеки. Новый стоит 100.",
  "Order a new card": "Заказать новый",
  "Search the whole room": "Обыскать всю комнату",
  "It was in the pocket of your winter jacket.": "Он был в кармане зимней куртки.",
  "Ask at the lost and found": "Спросить в бюро находок",
  "Someone handed it in. Lucky!": "Кто-то его сдал. Повезло!",
  "A weekend hackathon": "Хакатон на выходных",
  "Teams build an app in 48 hours at a [[hackathon|hackathon]]. Pizza, little sleep and a prize for the best idea.": "На [[хакатоне|hackathon]] команды делают приложение за 48 часов. Пицца, мало сна и приз за лучшую идею.",
  "Join a team": "Войти в команду",
  "Your team wins the prize!": "Ваша команда выигрывает приз!",
  "Come for the final show": "Прийти на финальный показ",
  "Sleep in this weekend": "Отоспаться в выходные",
  "Sneezing season": "Сезон чихания",
  "Sneezing, a sore throat and a heavy head. A [[cold|cold]] usually goes away in about a week.": "Чихание, больное горло и тяжёлая голова. [[Простуда|cold]] обычно проходит примерно за неделю.",
  "Stay in bed for three days": "Три дня полежать в постели",
  "Go to classes anyway": "Всё равно пойти на занятия",
  "Two classmates catch it from you.": "Двое однокурсников заражаются от тебя.",
  "See the campus doctor": "Сходить к врачу в кампусе",
  "The club fair": "Ярмарка клубов",
  "Tables fill the main hall: the IT club, sports, music, debates. Each [[student club|club]] meets one evening a week.": "Главный холл заставлен столами: IT-клуб, спорт, музыка, дебаты. Каждый [[студенческий клуб|club]] собирается раз в неделю по вечерам.",
  "Look at the clubs": "Посмотреть клубы",
  "Just grab the free snacks": "Просто взять бесплатное печенье",
  "Maybe next year": "Может, в следующем году",
  "An evening at the IT club": "Вечер в IT-клубе",
  "A classmate takes you to the IT [[club|club]]. Tonight an older student shows how she made her first game.": "Однокурсник ведёт тебя в IT-[[клуб|club]]. Сегодня старшекурсница показывает, как сделала свою первую игру.",
  "Go and listen": "Пойти послушать",
  "Ask how to join": "Спросить, как вступить",
  "Stay home tonight": "Остаться сегодня дома",
  "Parents come to visit": "Приезжают родители",
  "Your parents arrive for the weekend with a big bag of home food. Mum already wants to see your room.": "Родители приезжают на выходные с большой сумкой домашней еды. Мама уже хочет посмотреть твою комнату.",
  "Show them the campus": "Показать им кампус",
  "Dad slips you 500 \"for books\".": "Папа незаметно суёт тебе 500 «на книжки».",
  "Clean the room first": "Сначала убрать комнату",
  "Meet only for dinner": "Встретиться только за ужином",
  "A laptop too cheap": "Слишком дешёвый ноутбук",
  "An ad online: a brand-new laptop for 1 500. The seller wants the money first. A deal this good can be a [[scam|scam]].": "Объявление в интернете: новый ноутбук за 1 500. Продавец просит деньги вперёд. Такая выгодная сделка может оказаться [[мошенничеством|scam]].",
  "Send the money": "Отправить деньги",
  "No laptop ever comes. The seller is gone.": "Ноутбук так и не приходит. Продавец пропал.",
  "Ask to meet and check it": "Предложить встретиться и проверить",
  "The seller stops answering. Your money is safe.": "Продавец перестаёт отвечать. Деньги целы.",
  "Close the ad": "Закрыть объявление",
  "The café needs summer help": "Кафе ищет людей на лето",
  "A [[student job|student-job]] for July and August: the café by the station needs help. Full time pays about 16 000 a month.": "[[Подработка|student-job]] на июль и август: кафе у вокзала нужны люди. Полный день — около 16 000 в месяц.",
  "See the summer jobs": "Посмотреть работу на лето",
  "Keep the summer free": "Оставить лето свободным",
  "A smile in the canteen": "Улыбка в столовой",
  "Someone from your group always sits near you in the canteen. Today there is a smile and a question about the homework.": "Кто-то из твоей группы всегда садится рядом в столовой. Сегодня — улыбка и вопрос про домашку.",
  "Ask them out for a coffee": "Позвать на кофе",
  "The answer is yes!": "Ответ — «да»!",
  "Explain the homework": "Объяснить домашку",
  "Smile back and go to class": "Улыбнуться в ответ и пойти на пару",
  "Coffee together": "Кофе вдвоём",
  "An hour flies by over two cups of coffee. You talk about films, games and the strict Calculus teacher.": "Час пролетает за двумя чашками кофе. Вы болтаете о фильмах, играх и строгом преподавателе матанализа.",
  "Ask to meet again": "Предложить встретиться ещё",
  "Stay good friends": "Остаться хорошими друзьями",
  "Max's giant pasta": "Гигантская паста Макса",
  "Max cooked a whole pot of pasta, enough for five. \"Want some? You wash up.\"": "Макс сварил целую кастрюлю пасты — на пятерых. «Будешь? Посуда за тобой».",
  "Eat and wash up": "Поесть и помыть посуду",
  "Promise to cook tomorrow": "Пообещать приготовить завтра",
  "Eat at the canteen": "Поесть в столовой",
  "The first stipend": "Первая стипендия",
  "The university paid your first [[stipend|stipend]]: money for good grades. Where should it go?": "Университет перечислил первую [[стипендию|stipend]] — деньги за хорошие оценки. Куда их деть?",
  "Put some aside": "Отложить часть",
  "Treat friends to pizza": "Угостить друзей пиццей",
  "Buy a programming book": "Купить книгу по программированию",
  "Books for the semester": "Учебники на семестр",
  "New subjects, new books: about 1 200 for this [[semester|semester]]. Older students sell theirs cheaper.": "Новые предметы — новые учебники: около 1 200 за этот [[семестр|semester]]. Старшекурсники продают свои дешевле.",
  "Buy new books": "Купить новые",
  "Buy used from older students": "Купить у старшекурсников",
  "Read in the library": "Читать в библиотеке",
  "A study group": "Учебная группа",
  "Three classmates want to prepare for the [[exam session|exam-session]] together. They meet in the library every Tuesday.": "Трое однокурсников хотят готовиться к [[сессии|exam-session]] вместе. Они собираются в библиотеке по вторникам.",
  "Join the group": "Присоединиться к группе",
  "Study on your own": "Готовиться самостоятельно",
  "Keep the evenings free": "Оставить вечера свободными",
  "Sun instead of a lecture": "Солнце вместо лекции",
  "The first warm day of spring. Friends are going to the park instead of the morning [[lecture|lecture]]. Skipping lowers your [[attendance|attendance]].": "Первый тёплый весенний день. Друзья идут в парк вместо утренней [[лекции|lecture]]. Прогул снижает [[посещаемость|attendance]].",
  "Go to the lecture": "Пойти на лекцию",
  "Go to the park": "Пойти в парк",
  "Lecture first, park after": "Сначала лекция, потом парк",
  "A team for the contest": "Команда на олимпиаду",
  "Max and a classmate need a third person for the [[programming contest|programming-contest]]. Training is two evenings a week until November.": "Максу и однокурснику нужен третий для [[олимпиады по программированию|programming-contest]]. Тренировки — два вечера в неделю до ноября.",
  "Join the team": "Вступить в команду",
  "Your team takes a good place.": "Ваша команда занимает хорошее место.",
  "Cheer for them instead": "Лучше болеть за них",
  "Help with an old subject": "Помощь со старым предметом",
  "One subject from last year is still not passed: an [[academic debt|academic-debt]]. The teacher offers extra help on Fridays.": "Один предмет с прошлого года всё ещё не сдан — это [[академическая задолженность|academic-debt]]. Преподаватель предлагает помощь по пятницам.",
  "Go on Fridays": "Ходить по пятницам",
  "Study it by yourself": "Разобраться самостоятельно",
  "Almost out of money": "Деньги почти кончились",
  "Only a little is left until next month. A [[budget|budget]] shows where the money goes each month.": "До следующего месяца осталось совсем немного. [[Бюджет|budget]] показывает, куда уходят деньги каждый месяц.",
  "Make a budget": "Составить бюджет",
  "Call your parents": "Позвонить родителям",
  "They send 1 000 and a long list of advice.": "Они присылают 1 000 и длинный список советов.",
  "Look for evening work": "Поискать работу по вечерам",
  "A birthday in the dorm": "День рождения в общаге",
  "Max hid a cake under his bed all day. Now he is singing, badly and very loudly.": "Макс весь день прятал торт под кроватью. Теперь он поёт — фальшиво и очень громко.",
  "Invite everyone over": "Позвать всех в гости",
  "Cake and a film with Max": "Торт и фильм с Максом",
  "Call home first": "Сначала позвонить домой",
  "Two free weeks": "Две свободные недели",
  "The [[exam session|exam-session]] is over, and two free weeks lie ahead. How will you spend them?": "[[Сессия|exam-session]] позади, впереди две свободные недели. Как их провести?",
  "Go home for a week": "Уехать домой на неделю",
  "Stay and build something": "Остаться и что-нибудь сделать",
  "Go skiing with friends": "Поехать с друзьями на лыжах",
  "A week at the lake": "Неделя на озере",
  "Friends book a cabin by a lake for a week. Tents, a campfire and a swim every morning.": "Друзья снимают домик у озера на неделю. Палатки, костёр и купание каждое утро.",
  "Go for the whole week": "Поехать на всю неделю",
  "Come for the weekend": "Приехать на выходные",
  "Stay and save money": "Остаться и сэкономить",
  "Max's big idea": "Большая идея Макса",
  "Max wants to build an app to book the [[dorm|dorm]] washing machines. \"This could be big. Are you in?\"": "Макс хочет сделать приложение для записи на стиральные машины в [[общежитии|dorm]]. «Это может выстрелить. Ты со мной?»",
  "Help on weekends": "Помогать по выходным",
  "Give advice, keep studying": "Дать совет и учиться дальше",
  "Say it is not for you": "Сказать, что это не твоё",
  "Career day on campus": "День карьеры в кампусе",
  "Companies fill the hall, looking for students for the summer. An [[internship|internship]] is real work at a company in July and August.": "Компании заполнили холл: ищут студентов на лето. [[Стажировка|internship]] — это настоящая работа в компании в июле и августе.",
  "Talk to them with your CV": "Поговорить с ними с резюме в руках",
  "One company asks you to send your grades.": "Одна компания просит прислать твои оценки.",
  "Collect the free stickers": "Собрать бесплатные наклейки",
  "A question from the teacher": "Вопрос от преподавателя",
  "In the middle of the [[lecture|lecture]] the teacher looks right at you. \"And what do you think?\"": "Посреди [[лекции|lecture]] преподаватель смотрит прямо на тебя. «А вы как думаете?»",
  "Try to answer": "Попробовать ответить",
  "You get it right. The teacher nods.": "Ответ верный. Преподаватель кивает.",
  "Say you are not sure yet": "Честно сказать, что ответа пока нет",
  "A sore back": "Болит спина",
  "Long evenings on a stool, bent over the laptop: now your back aches. Sitting straight ([[posture|posture]]) helps, and a real chair helps more.": "Долгие вечера на табурете, согнувшись над ноутбуком, — и теперь болит спина. Помогает ровная спина ([[осанка|posture]]), а настоящий стул — ещё больше.",
  "Raise the laptop and stretch": "Поднять ноутбук на книги и размяться",
  "Look at chairs in the shop": "Посмотреть стулья в магазине",
  "It will pass by itself": "Само пройдёт",
  "The night before the exam": "Ночь перед экзаменом",
  "The [[exam|exam]] is tomorrow morning, and half of the notes are still unread. Sleep helps memory more than you think.": "[[Экзамен|exam]] завтра утром, а половина конспектов ещё не прочитана. Сон помогает памяти сильнее, чем кажется.",
  "Stay up and cram": "Не спать и зубрить",
  "Read an hour, then sleep": "Час почитать и спать",
  "Asleep in the lecture": "Сон на лекции",
  "Your head slowly drops onto the desk. That is [[sleep debt|sleep-debt]]: the hours of sleep your body is missing.": "Голова медленно опускается на парту. Это [[недосып|sleep-debt]] — часы сна, которых не хватает телу.",
  "Go to bed early tonight": "Сегодня лечь пораньше",
  "Buy an energy drink": "Купить энергетик",
  "Shaky hands": "Дрожат руки",
  "Before the [[exam|exam]] your hands shake and your heart races. A little [[stress|stress]] is normal, and it can be calmed.": "Перед [[экзаменом|exam]] дрожат руки и колотится сердце. Немного [[стресса|stress]] — это нормально, и его можно успокоить.",
  "Take a walk and breathe": "Прогуляться и подышать",
  "Call a friend": "Позвонить другу",
  "Read the notes once more": "Ещё раз перечитать конспекты",
  "Grey weeks": "Серые недели",
  "For weeks everything feels heavy, even the things you love. It can be the start of [[burnout|burnout]].": "Уже несколько недель всё даётся тяжело, даже любимые дела. Так может начинаться [[выгорание|burnout]].",
  "Talk to the student counsellor": "Поговорить с психологом университета",
  "Take a weekend off everything": "Взять выходные от всего",
  "Push through": "Перетерпеть",
  "Max needs 500": "Максу нужно 500",
  "Max's [[stipend|stipend]] comes next week, but his phone bill is due today. \"Can you lend me 500?\"": "[[Стипендия|stipend]] у Макса будет только через неделю, а за телефон платить сегодня. «Одолжишь 500?»",
  "Lend him 500": "Одолжить ему 500",
  "Explain you are short too": "Объяснить, что денег мало и у тебя",
  "Max pays back": "Макс возвращает долг",
  "Max returns the 500 with a chocolate bar on top. \"That is the [[interest|interest]],\" he grins.": "Макс возвращает 500 и кладёт сверху шоколадку. «Это [[проценты|interest]]», — ухмыляется он.",
  "Take it and share the chocolate": "Взять и поделить шоколадку",
  "Let him keep 100 for food": "Оставить ему 100 на еду",
  "The fire alarm at night": "Пожарная тревога ночью",
  "At three in the morning the fire alarm screams. Someone on your floor burned their toast.": "В три часа ночи воет пожарная сигнализация. Кто-то на этаже сжёг тост.",
  "Go outside with everyone": "Выйти на улицу со всеми",
  "Half the floor stands outside in pyjamas. New friends!": "Пол-этажа стоит на улице в пижамах. Новые друзья!",
  "Grab the laptop first": "Сначала схватить ноутбук",
  "A talk with free pizza": "Доклад с бесплатной пиццей",
  "A local company gives a talk on campus tonight: how they test their apps. Free pizza for everyone.": "Сегодня вечером местная компания рассказывает в кампусе, как тестирует свои приложения. Пицца для всех бесплатно.",
  "Go and ask a question": "Пойти и задать вопрос",
  "The speaker gives you a card: \"Write to us next summer.\"": "Докладчик даёт тебе визитку: «Напиши нам следующим летом».",
  "Go just for the pizza": "Пойти только ради пиццы",
  "You leave with three slices and a pen.": "С собой — три куска пиццы и ручка.",
  "A maths tutor wanted": "Нужен репетитор по математике",
  "A neighbour asks you to help her son with school maths. She pays 150 an hour, two hours a week.": "Соседка просит помочь её сыну со школьной математикой. Она платит 150 в час, два часа в неделю.",
  "Help him this month": "Помогать ему этот месяц",
  "Look for a regular student job": "Поискать постоянную подработку",
  "Say you have no time": "Сказать, что нет времени",
  "Caps in the air": "Шапочки в воздух",
  "Caps fly into the air, and Max cries a little. Your [[diploma|diploma]] is real: four years are behind you.": "Шапочки летят в воздух, а Макс немного плачет. [[Диплом|diploma]] настоящий: четыре года позади.",
  "Party with everyone": "Праздновать со всеми",
  "Dinner with your parents": "Ужин с родителями",
  "Coffee every morning": "Кофе каждое утро",
  "A café coffee costs 25. On every school day that is about 500 a month. Small daily costs add up in a [[budget|budget]].": "Кофе в кафе стоит 25. Если покупать его каждый учебный день, выйдет около 500 в месяц. Мелкие траты заметно меняют [[бюджет|budget]].",
  "Buy a thermos, brew at home": "Купить термос и варить дома",
  "Keep buying café coffee": "Покупать дальше в кафе",



  // ── career (data/jobs.js, data/questions.js, sim/career.js, sim/offers.js, sim/market.js) · owner: session 3 · track A ──



  // ── computer (data/parts.js, data/desk.js, sim/computer.js) · owner: session 3 · track B ──
  "Old 2006 laptop": "Старый ноутбук 2006 года",
  "Small desk": "Маленький стол",
  "Stool": "Табурет",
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



  // ── life-tab (ui/tabs/life.js) · owner: session 4 · track D ──



  // ── goals and the Gallery (sim/goals.js, sim/gallery.js) · owner: session 5 · track A ──



  // ── reports · owner: session 5 · track C ──



  // ── cheats · owner: the integrator ──

};
