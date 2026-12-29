'use strict';

// School Defence — the funny random names of the hero (SPEC › Humour), used by Jokes.name() in core/jokes.js: one word of
// `first`, a space and one word of `last`, or a ready name of `whole`. Written anew in each language, not translated.
// NAME_MAX (16) letters at most together with the space: a longer pair is never offered. Every name must suit a boy and
// a girl: in Russian the first word is a rank, a job or a thing without an ending that tells the gender of a person.
// Counted by tools/names-check.js.
const NAMES = {
  en: {
    first: ['Captain', 'Professor', 'Agent', 'Doctor', 'Major', 'Chef', 'Ninja', 'Turbo', 'Super', 'Mega', 'Pilot', 'Sleepy', 'Cosmic', 'Grumpy', 'Secret', 'Rocket', 'Detective', 'Wizard'],
    last: ['Sock', 'Pancake', 'Noodle', 'Pickle', 'Waffle', 'Muffin', 'Potato', 'Broccoli', 'Banana', 'Biscuit', 'Turnip', 'Mitten', 'Crumb', 'Meatball', 'Homework', 'Spoon', 'Hamster', 'Nugget', 'Pudding', 'Backpack', 'Sandwich', 'Teapot', 'Eraser', 'Penguin'],
    whole: ['Late Again', 'Lost My Pencil', 'Two Left Socks', 'Five More Mins', 'Dog Ate It', 'Not Me, Miss', 'The Last Cookie', 'Sir Naps-a-Lot', 'Extra Cheese', 'Almost Ready']
  },
  ru: {
    first: ['Капитан', 'Агент', 'Профессор', 'Доктор', 'Майор', 'Шеф', 'Супер', 'Турбо', 'Мега', 'Ниндзя', 'Маэстро', 'Пилот', 'Космо', 'Адмирал', 'Инспектор', 'Командир', 'Гений', 'Магистр'],
    last: ['Носок', 'Пельмень', 'Блин', 'Кефир', 'Огурец', 'Сырник', 'Тапок', 'Бублик', 'Компот', 'Вареник', 'Ластик', 'Батон', 'Хомяк', 'Пончик', 'Кабачок', 'Борщ', 'Кактус', 'Дневник', 'Валенок', 'Чайник', 'Пирожок', 'Винегрет', 'Зонтик', 'Омлет'],
    whole: ['Вторая Сменка', 'Ещё 5 Минуточек', 'Каша с Комками', 'Собака Съела', 'Гроза Котлет', 'Тётин Свитер', 'Дежурный Ёжик', 'Лови Бутерброд', 'Последний Звонок', 'Третий Завтрак']
  },
  sv: {
    first: ['Kapten', 'Agent', 'Professor', 'Doktor', 'Major', 'Kocken', 'Ninja', 'Turbo', 'Super', 'Mega', 'Pilot', 'Kosmo', 'Amiral', 'Detektiv', 'Baron', 'Trötta', 'Hemliga', 'Raket'],
    last: ['Strumpa', 'Köttbulle', 'Pannkaka', 'Gurka', 'Kanelbulle', 'Potatis', 'Falukorv', 'Vante', 'Banan', 'Våffla', 'Semla', 'Morot', 'Hamster', 'Sked', 'Toffel', 'Prinskorv', 'Knäckebröd', 'Suddgummi', 'Makaron', 'Mössa', 'Smörgås', 'Igelkott', 'Blåbär', 'Läxa'],
    whole: ['Fem Minuter Till', 'Hunden Åt Den', 'Extra Ketchup', 'Sista Bullen', 'Glömde Läxan', 'Fredagsmys', 'Två Vänsterskor', 'Snart Klar', 'Inte Jag, Fröken', 'Lördagsgodis']
  }
};
