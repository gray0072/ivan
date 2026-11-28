'use strict';

// Dev Life — Swedish texts, keyed by the English text (core/i18n.js, docs/languages.md). SHARED FILE IN SECTIONS
// (spec/contracts.md › Shared files): a track writes only inside the section its header names as the owner; a key
// may stand only once in the whole table — search it before adding, common words go to `common`. Plain everyday
// words first, the English term in brackets only where Swedish developers use it (spec/words.md › Writing rules).
// Brand and model names stay as they are. Every key here is in data/lang-ru.js too (tools/i18n-check.js).

const TEXT_SV = {

  // ── common · owner: session 2 · track D (the months and weekdays: the integrator) ──
  "Jan": "jan", "Feb": "feb", "Mar": "mar", "Apr": "apr", "May": "maj", "Jun": "jun",
  "Jul": "jul", "Aug": "aug", "Sep": "sep", "Oct": "okt", "Nov": "nov", "Dec": "dec",
  "Mon": "mån", "Tue": "tis", "Wed": "ons", "Thu": "tor", "Fri": "fre", "Sat": "lör", "Sun": "sön",
  "{d} January {y}": "{d} januari {y}", "{d} February {y}": "{d} februari {y}", "{d} March {y}": "{d} mars {y}",
  "{d} April {y}": "{d} april {y}", "{d} May {y}": "{d} maj {y}", "{d} June {y}": "{d} juni {y}",
  "{d} July {y}": "{d} juli {y}", "{d} August {y}": "{d} augusti {y}", "{d} September {y}": "{d} september {y}",
  "{d} October {y}": "{d} oktober {y}", "{d} November {y}": "{d} november {y}", "{d} December {y}": "{d} december {y}",
  "January {y}": "januari {y}", "February {y}": "februari {y}", "March {y}": "mars {y}", "April {y}": "april {y}",
  "May {y}": "maj {y}", "June {y}": "juni {y}", "July {y}": "juli {y}", "August {y}": "augusti {y}",
  "September {y}": "september {y}", "October {y}": "oktober {y}", "November {y}": "november {y}", "December {y}": "december {y}",



  // ── basics: the meters and the activities (data/meters.js) · owner: the integrator ──
  "Energy": "Energi",
  "The day's fuel: how well you work and learn today.": "Dagens bränsle: hur bra du jobbar och lär dig i dag.",
  "Rest": "Vila",
  "Your sleep balance. Short nights pull it down, good nights fill it.": "Din sömnbalans. Korta nätter drar ner den, goda nätter fyller på.",
  "Fitness": "Kondition",
  "Shape and stamina. Your weight is shown with it.": "Form och ork. Din vikt visas bredvid.",
  "Health": "Hälsa",
  "The base of the body: how often you get ill and how fast you get well.": "Kroppens grund: hur ofta du blir sjuk och hur fort du blir frisk.",
  "Back & Eyes": "Rygg & ögon",
  "Your back, eyes and wrists. The chair, the screen and breaks decide it.": "Rygg, ögon och handleder. Stolen, skärmen och pauserna avgör.",
  "Mood": "Humör",
  "How cheerful you are.": "Hur glad du är.",
  "Calm": "Lugn",
  "The opposite of stress. Deadlines and money worries lower it.": "Motsatsen till stress. Tidspress och pengaoro sänker det.",
  "Spark": "Gnista",
  "Inspiration and curiosity. New things raise it; it speeds up learning.": "Inspiration och nyfikenhet. Nya saker tänder den, och den gör att du lär dig snabbare.",
  "Friends": "Vänner",
  "Your circle of friends. Time together keeps it.": "Din vänkrets. Tid tillsammans håller den vid liv.",
  "Love": "Kärlek",
  "You and your partner. Time together keeps it.": "Du och din partner. Tid tillsammans håller kärleken vid liv.",
  "Kids": "Barn",
  "Your bond with each child. Family time grows it.": "Ditt band till varje barn. Tid med familjen stärker det.",
  "Sleep": "Sömn",
  "Classes": "Föreläsningar",
  "Work": "Jobb",
  "Commute": "Pendling",
  "Learning": "Lärande",
  "Side project": "Sidoprojekt",
  "Sport": "Träning",
  "Family": "Familj",
  "Hobby & rest": "Hobby & vila",
  "Chores & meals": "Hushåll & mat",



  // ── start (the session-1 placeholder) · owner: the integrator, then session 2 · track D ──
  "{name}, {age} · {date} · {home}": "{name}, {age} · {date} · {home}",
  "A programmer's life, from the first day of university in 2010 to the 50th birthday.": "En programmerares liv, från första dagen på universitetet 2010 till 50-årsdagen.",
  "The game is being built. This is its skeleton.": "Spelet byggs fortfarande. Det här är dess skelett.",
  "New life": "Nytt liv",



  // ── hud · owner: session 2 · track D ──



  // ── card · owner: session 2 · track D ──



  // ── routine · owner: session 2 · track D ──



  // ── tabs (the host, 🎓, 💰) · owner: session 2 · track D ──



  // ── why and glossary · owner: session 2 · track D ──



  // ── pause and settings · owner: session 2 · track D ──



  // ── sim: the Life feed's lines of the core sim · owner: session 1 · track A ──



  // ── skills (data/skills.js) · owner: the integrator, then session 3 · track A ──
  "Fundamentals": "Grunder",
  "Web frontend": "Webbfrontend",
  "Backend": "Backend",
  "Mobile": "Mobilappar",
  "Databases": "Databaser",
  "DevOps & Cloud": "DevOps & moln",
  "Data & AI": "Data & AI",
  "Game dev": "Spelutveckling",
  "Security": "Säkerhet",
  "Hardware": "Hårdvara",
  "AI tools": "AI-verktyg",
  "English": "Engelska",
  "Communication": "Kommunikation",
  "Leadership": "Ledarskap",
  "Product & business": "Produkt & affärer",
  "none": "ingen",
  "beginner": "nybörjare",
  "junior": "junior",
  "middle": "medel",
  "senior": "senior",
  "expert": "expert",
  "guru": "guru",



  // ── university (data/university.js, sim/university.js) · owner: session 2 · track A ──
  "Programming basics": "Programmeringens grunder",
  "Calculus": "Analys",
  "Discrete maths": "Diskret matematik",
  "Computer architecture": "Datorarkitektur",



  // ── events · student cards · owner: session 2 · track B ──



  // ── career (data/jobs.js, data/questions.js, sim/career.js, sim/offers.js, sim/market.js) · owner: session 3 · track A ──



  // ── computer (data/parts.js, data/desk.js, sim/computer.js) · owner: session 3 · track B ──
  "Old 2006 laptop": "Gammal laptop från 2006",
  "Small dorm desk": "Litet skrivbord på studentrummet",
  "Wooden chair": "Trästol",
  "Ceiling light": "Taklampa",
  "Earbuds": "Små hörlurar",



  // ── career-ui · owner: session 3 · track C ──



  // ── life (data/homes.js, sim/people.js, sim/home.js, sim/body.js illness, sim/autopilot.js) · owner: session 4 · track A ──
  "Dorm room": "Studentrum",



  // ── timeline (data/eras.js, data/goals.js) · owner: session 4 · track B (the chapters and the wheel: the integrator) ──
  "Hello, World": "Hej, världen",
  "Stack Overflow": "Stack Overflow",
  "Merge Request": "Merge Request",
  "Work From Home": "Jobba hemifrån",
  "The AI Era": "AI-eran",
  "The Long Game": "Det långa spelet",
  "Legacy": "Arvet",
  "Career": "Karriär",
  "Money": "Pengar",
  "Mind": "Sinne",
  "Love & Family": "Kärlek & familj",
  "Growth": "Utveckling",
  "Home": "Hem",



  // ── events · history, market, life and mishap cards · owner: session 4 · track B ──



  // ── pc-ui · owner: session 4 · track C ──



  // ── life-tab · owner: assigned in the session 4 brief ──



  // ── goals and the Gallery (sim/goals.js, sim/gallery.js) · owner: session 5 · track A ──



  // ── reports · owner: session 5 · track C ──



  // ── cheats · owner: the integrator ──

};
