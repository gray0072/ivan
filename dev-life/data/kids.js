'use strict';

// Dev Life — data/kids.js: the choices for each child in the 🏠 tab's 🧸 Kids view (spec/life.md › Kids › How they
// grow), by age — who looks after the little ones by day, the school, a tutor, a club — with their cost a month and
// what they do to the child's 📖 Learning and 🌱 Wellbeing; the ways a grown child leaves home (by Learning) and how
// the first year goes (by Wellbeing); the fields they may study. sim/kids.js reads them (the money lines, the growth,
// leaving home), ui/kids.js lists them, Why.params names `uni` and `field` (ui/why.js). Names go through tr() (the
// `kids` sections of the language tables). Owner: session 8 (group 5: the 🧸 Kids view).
//
// KID_CHOICES[group] = { ages: [from, to) in years, options: [{ id, name, icon, ages?: [from, to) (narrower than the
//   group's), kr: a month in 2010 money (× the price index), learn, well: points on the child's targets, colds: × the
//   colds a child brings home from the kindergarten (sim/body.js), choresH: hours of the parents' chores a weekday,
//   day: { meter: points a day } for the parents, you: true (the hero teaches: free, needs family hours) }] }
// The first option of a group is the default (a new child, an old save's child; the old automatic hobbies line was
// the sport club).

const KID_CHOICES = {
  care: { ages: [0, KINDERGARTEN_AGES[1]], options: [
    { id: 'home', name: 'At home with you', icon: '🏠', ages: [0, KINDERGARTEN_AGES[0]], kr: 0, learn: 0, well: 0 },
    { id: 'public', name: 'Public kindergarten', icon: '🧸', ages: KINDERGARTEN_AGES, kr: KINDERGARTEN_KR, learn: 0, well: 0, colds: 1 },
    { id: 'private', name: 'Private kindergarten', icon: '🧸', ages: KINDERGARTEN_AGES, kr: 3800, learn: 4, well: 4, colds: 0.7 },
    { id: 'nanny', name: 'A nanny', icon: '👶', kr: 9000, learn: 3, well: 6, colds: 0.3, choresH: -1.5, day: { calm: 0.04 } }] },
  school: { ages: [KINDERGARTEN_AGES[1], KID_LEAVES_AGE], options: [
    { id: 'public', name: 'Public school', icon: '🏫', kr: 0, learn: 0, well: 0 },
    { id: 'private', name: 'Private school', icon: '🏫', kr: 4000, learn: 12, well: 0 }] },
  tutor: { ages: [KID_SCHOOL_AGE, KID_LEAVES_AGE], options: [
    { id: 'none', name: 'No tutor', icon: '📝', kr: 0, learn: 0, well: 0 },
    { id: 'maths', name: 'A maths tutor', icon: '🧮', kr: 1400, learn: 8, well: -3 },
    { id: 'languages', name: 'A languages tutor', icon: '🗣️', kr: 1400, learn: 7, well: -2 },
    { id: 'coding', name: 'Coding with you', icon: '💻', kr: 0, learn: 6, well: 2, you: true }] },
  club: { ages: KID_HOBBIES_AGES, options: [
    { id: 'sport', name: 'A sports club', icon: '⚽', kr: KID_HOBBIES_KR, learn: 0, well: 8 },
    { id: 'music', name: 'Music lessons', icon: '🎹', kr: 650, learn: 3, well: 6 },
    { id: 'none', name: 'No club', icon: '🏠', kr: 0, learn: 0, well: 0 }] }
};
const KID_GROUPS = ['care', 'school', 'tutor', 'club'];

// where a child goes at KID_LEAVES_AGE, by Learning (the first whose `min` it reaches)
const KID_PATHS = [
  { id: 'top', min: 70, name: 'a top university' },
  { id: 'city', min: 50, name: 'the university in town' },
  { id: 'college', min: 35, name: 'a college' },
  { id: 'gap', min: 0, name: 'a year of work, then studies' }
];
// how the first year away goes, by Wellbeing
const KID_FIRST_YEAR = [
  { min: 65, text: 'Happy and settled: new friends in the first week.' },
  { min: 40, text: 'Busy and a bit homesick at first, then fine.' },
  { min: 0, text: 'A hard first year: your calls help a lot.' }
];
// what they study: from the tutor or the club, else one of `other` (a stable pick by the child)
const KID_FIELDS = {
  cs: 'computer science', engineering: 'engineering', languages: 'languages', music: 'music', sport: 'sports science',
  medicine: 'medicine', economics: 'economics', design: 'design', biology: 'biology', history: 'history'
};
const KID_FIELD_BY = { coding: 'cs', maths: 'engineering', languages: 'languages', music: 'music' };
const KID_FIELD_OTHER = ['medicine', 'economics', 'design', 'biology', 'history', 'sport'];
