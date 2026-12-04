'use strict';

// Sky Hub — the people as plain data (SPEC.md › Руки, люди, автоматизация; the people are fictional, decision 4 of
// SPEC.md): first names and surnames typical of each country, the traits a department chief comes with (two strengths
// and one weakness each, sim/people.js `candidates`), and the IT department the systems need (it is not a service of
// data/domains.js). Read by sim/people.js and the Departments screen.
//
// PEOPLE_NAMES[country] = { f: [first names], m: [first names], last: [surnames] } — or, where a surname changes with
//   the person's gender, lastF / lastM side by side (Greek surnames, Icelandic patronymics); Spain gives two surnames.
// CHIEF_TRAITS[id] = { good: true | false (a strength or the weakness), group (two traits of one group never come
//   together: fast and slow, cheap and costly …), for: 'team' | 'it' | 'any' (a team's chief, IT's, or both), text (as
//   shown on the candidate's card), perks: numbers sim/people.js reads (`perk`) }:
//   fast (× (1 − fast) a team's delay), slow (× (1 + slow) the delay), right (+ share of good choices), morale (+ the
//   team's morale target), absence (× the team's sick leave), strike (× the chance of a strike; < 1 also makes the
//   union take a lower offer more often), salary (+ share of the chief's salary), skill (× (1 + skill) the team's
//   monthly learning), fatigue (× the team's fatigue), poach (× the chance another airport takes the chief away);
//   IT only: mtbf (× the time between breakdowns), fix (× the time a breakdown takes to mend), update (× the chance of
//   a failed update).
// DEPT_IT: the IT department (its jobs are the systems' `it`; its chief comes with the first system).

const PEOPLE_NAMES = {
  se: {
    f: ['Anna', 'Eva', 'Maria', 'Karin', 'Sara', 'Emma', 'Linnea', 'Elin', 'Ida', 'Johanna', 'Malin', 'Sofia', 'Ingrid', 'Helena', 'Amira', 'Nadia'],
    m: ['Erik', 'Lars', 'Anders', 'Johan', 'Per', 'Mikael', 'Nils', 'Oskar', 'Gustav', 'Henrik', 'Mats', 'Daniel', 'Olle', 'Tomas', 'Ahmed', 'Jonas'],
    last: ['Andersson', 'Johansson', 'Karlsson', 'Nilsson', 'Eriksson', 'Larsson', 'Olsson', 'Persson', 'Svensson', 'Lindqvist',
      'Berg', 'Holm', 'Sjöberg', 'Nyström', 'Engström', 'Lund', 'Forsberg', 'Åkesson', 'Strand', 'Bergman', 'Karimi', 'Saleh']
  },
  no: {
    f: ['Ingrid', 'Kari', 'Solveig', 'Marit', 'Silje', 'Ingeborg', 'Nora', 'Hanne', 'Tone', 'Ragnhild', 'Sigrid', 'Maja', 'Astrid', 'Line', 'Amina', 'Thea'],
    m: ['Ole', 'Lars', 'Knut', 'Jon', 'Arne', 'Bjørn', 'Per', 'Magnus', 'Håkon', 'Eirik', 'Sindre', 'Torbjørn', 'Kristian', 'Even', 'Ali', 'Sander'],
    last: ['Hansen', 'Johansen', 'Olsen', 'Larsen', 'Andersen', 'Pedersen', 'Nilsen', 'Kristiansen', 'Jensen', 'Berg', 'Haugen',
      'Hagen', 'Johnsen', 'Bakken', 'Dahl', 'Lie', 'Solberg', 'Moen', 'Strand', 'Eide', 'Hussain', 'Aasen']
  },
  fi: {
    f: ['Aino', 'Anna', 'Maria', 'Helena', 'Johanna', 'Liisa', 'Sanna', 'Tiina', 'Laura', 'Elina', 'Kaisa', 'Riikka', 'Heidi', 'Satu', 'Minna', 'Noora'],
    m: ['Juha', 'Mikko', 'Timo', 'Jari', 'Antti', 'Pekka', 'Matti', 'Jukka', 'Ville', 'Janne', 'Sami', 'Petri', 'Teemu', 'Lauri', 'Olli', 'Aleksi'],
    last: ['Korhonen', 'Virtanen', 'Mäkinen', 'Nieminen', 'Mäkelä', 'Hämäläinen', 'Laine', 'Heikkinen', 'Koskinen', 'Järvinen',
      'Lehtonen', 'Lehtinen', 'Saarinen', 'Salminen', 'Heinonen', 'Niemi', 'Kinnunen', 'Salo', 'Turunen', 'Lindholm']
  },
  is: {
    f: ['Guðrún', 'Anna', 'Kristín', 'Sigríður', 'Margrét', 'Helga', 'Sigrún', 'Ingibjörg', 'Jóhanna', 'Katrín', 'Elín', 'Hildur', 'Birna', 'Ásta', 'Eva', 'Sara'],
    m: ['Jón', 'Sigurður', 'Guðmundur', 'Gunnar', 'Ólafur', 'Einar', 'Kristján', 'Magnús', 'Stefán', 'Jóhann', 'Björn', 'Árni', 'Bjarni', 'Helgi', 'Ragnar', 'Davíð'],
    // patronymics: the father's name + -son or -dóttir, side by side
    lastM: ['Jónsson', 'Sigurðsson', 'Guðmundsson', 'Gunnarsson', 'Ólafsson', 'Einarsson', 'Kristjánsson', 'Magnússon', 'Stefánsson',
      'Jóhannsson', 'Björnsson', 'Árnason', 'Bjarnason', 'Helgason', 'Ragnarsson', 'Pálsson'],
    lastF: ['Jónsdóttir', 'Sigurðardóttir', 'Guðmundsdóttir', 'Gunnarsdóttir', 'Ólafsdóttir', 'Einarsdóttir', 'Kristjánsdóttir', 'Magnúsdóttir',
      'Stefánsdóttir', 'Jóhannsdóttir', 'Björnsdóttir', 'Árnadóttir', 'Bjarnadóttir', 'Helgadóttir', 'Ragnarsdóttir', 'Pálsdóttir']
  },
  es: {
    f: ['María', 'Carmen', 'Ana', 'Laura', 'Lucía', 'Isabel', 'Marta', 'Elena', 'Cristina', 'Paula', 'Pilar', 'Rocío', 'Sara', 'Nuria', 'Inés', 'Alba'],
    m: ['Antonio', 'José', 'Manuel', 'Francisco', 'David', 'Juan', 'Javier', 'Daniel', 'Carlos', 'Jesús', 'Alejandro', 'Miguel', 'Pablo', 'Sergio', 'Jorge', 'Álvaro'],
    last: ['García', 'Rodríguez', 'González', 'Fernández', 'López', 'Martínez', 'Sánchez', 'Pérez', 'Gómez', 'Martín', 'Jiménez', 'Ruiz',
      'Hernández', 'Díaz', 'Moreno', 'Muñoz', 'Álvarez', 'Romero', 'Navarro', 'Torres', 'Domínguez', 'Vázquez'],
    two: true                     // a Spaniard carries two surnames
  },
  gr: {
    f: ['Maria', 'Eleni', 'Aikaterini', 'Vasiliki', 'Sofia', 'Angeliki', 'Georgia', 'Dimitra', 'Konstantina', 'Paraskevi', 'Christina', 'Ioanna', 'Despina', 'Anna', 'Eirini', 'Zoi'],
    m: ['Georgios', 'Dimitrios', 'Konstantinos', 'Ioannis', 'Nikolaos', 'Panagiotis', 'Vasileios', 'Christos', 'Athanasios', 'Michail', 'Evangelos', 'Spyridon',
      'Andreas', 'Stavros', 'Petros', 'Alexandros'],
    // a Greek surname changes with the person's gender, side by side
    lastM: ['Papadopoulos', 'Papadakis', 'Georgiou', 'Nikolaidis', 'Vlachos', 'Oikonomou', 'Karagiannis', 'Konstantinidis', 'Makris',
      'Dimitriou', 'Ioannou', 'Antoniou', 'Pappas', 'Christodoulou', 'Alexiou', 'Angelopoulos'],
    lastF: ['Papadopoulou', 'Papadaki', 'Georgiou', 'Nikolaidou', 'Vlachou', 'Oikonomou', 'Karagianni', 'Konstantinidou', 'Makri',
      'Dimitriou', 'Ioannou', 'Antoniou', 'Pappa', 'Christodoulou', 'Alexiou', 'Angelopoulou']
  }
};

const CHIEF_TRAITS = {
  // ── strengths ──
  fast: { good: true, group: 'speed', for: 'team', text: 'Quick: the team does its work much faster.', perks: { fast: 0.4 } },
  careful: { good: true, group: 'aim', for: 'team', text: 'Careful: the team gets it right more often.', perks: { right: 0.06 } },
  calm: { good: true, group: 'mood', for: 'any', text: "A calm boss: the team's morale is higher.", perks: { morale: 8 } },
  healthy: { good: true, group: 'sick', for: 'team', text: 'Fewer sick days in the team.', perks: { absence: 0.6 } },
  trusted: { good: true, group: 'union', for: 'team', text: 'The union trusts this boss: talks go easier, a strike is less likely.', perks: { strike: 0.5 } },
  cheap: { good: true, group: 'pay', for: 'any', text: 'Asks for a modest salary.', perks: { salary: -0.25 } },
  teacher: { good: true, group: 'learn', for: 'any', text: 'A good teacher: the team learns twice as fast.', perks: { skill: 1 } },
  shifts: { good: true, group: 'tired', for: 'team', text: 'Plans the shifts well: the team tires less.', perks: { fatigue: 0.5 } },
  reliable: { good: true, group: 'mtbf', for: 'it', text: 'Maintenance on time: the systems break down less often.', perks: { mtbf: 1.5 } },
  mender: { good: true, group: 'fix', for: 'it', text: 'Mends a breakdown twice as fast.', perks: { fix: 0.5 } },
  tester: { good: true, group: 'update', for: 'it', text: 'Tests every update first: far fewer failed updates.', perks: { update: 0.35 } },
  // ── weaknesses ──
  slow: { good: false, group: 'speed', for: 'team', text: 'Takes it easy: the team is a fifth slower.', perks: { slow: 0.2 } },
  hasty: { good: false, group: 'aim', for: 'team', text: 'Hasty: a wrong choice now and then.', perks: { right: -0.05 } },
  grumpy: { good: false, group: 'mood', for: 'any', text: "Hard to work for: the team's morale is lower.", perks: { morale: -7 } },
  lenient: { good: false, group: 'sick', for: 'team', text: 'Lets people stay home: more sick days.', perks: { absence: 1.4 } },
  fighter: { good: false, group: 'union', for: 'team', text: 'An old union fighter: talks are harder, a strike more likely.', perks: { strike: 1.6 } },
  costly: { good: false, group: 'pay', for: 'any', text: 'Expensive: one of the highest salaries in the building.', perks: { salary: 0.45 } },
  restless: { good: false, group: 'stay', for: 'any', text: 'Ambitious: another airport may take this chief away.', perks: { poach: 4 } },
  sloppy: { good: false, group: 'mtbf', for: 'it', text: 'Skips the maintenance: the systems break down more often.', perks: { mtbf: 0.75 } },
  slowFix: { good: false, group: 'fix', for: 'it', text: 'Slow to mend a breakdown: it takes half as long again.', perks: { fix: 1.5 } },
  hurried: { good: false, group: 'update', for: 'it', text: 'Rolls every update out at once: more failed updates.', perks: { update: 1.8 } }
};

const DEPT_IT = { name: 'IT', dept: 'IT', union: "The engineers' union", outfit: 'it' };
