'use strict';

// School Defence — the Swedish texts, keyed by the English text (core/i18n.js). A session adds lines
// only inside its own section; every line ends with a comma.
const TEXT_SV = {
  // ── screens and HUD ──
  "Play": "Spela",
  "Continue": "Fortsätt",
  "Continue · Day {day}": "Fortsätt · Dag {day}",
  "Open the calendar": "Öppna kalendern",
  "30 days until the vaccine. Hold the school!": "30 dagar till vaccinet. Försvara skolan!",
  "The school held for 30 days!": "Skolan höll i 30 dagar!",
  "Change the hero": "Byt hjälte",
  "Difficulty": "Svårighetsgrad",
  "Easy": "Lätt", // context: a difficulty level
  "Medium": "Medel", // context: a difficulty level
  "Hard": "Svårt", // context: a difficulty level
  "Fewer and weaker zombies, more lives, stones stop them for longer.": "Färre och svagare zombier, fler liv, stenar stoppar dem längre.",
  "The town as it is: no gifts, no mercy.": "Stan som den är: inga gåvor, ingen nåd.",
  "More and tougher zombies, fewer lives, and the first wave does not wait.": "Fler och tåligare zombier, färre liv, och första vågen väntar inte.",
  "Sound": "Ljud",
  "Hints": "Tips",
  "On": "på", // context: a switch, after "Sound:" or "Hints:"
  "Off": "av", // context: a switch, after "Sound:" or "Hints:"
  "The intro": "Början", // context: a button that plays the opening cartoon again
  "The ending": "Slutet", // context: a button that plays the closing cartoon
  "Who defends the school?": "Vem försvarar skolan?",
  "A boy": "En pojke",
  "A girl": "En flicka",
  "Name": "Namn",
  "Another funny name": "Ett annat roligt namn",
  "To the roof!": "Upp på taket!", // context: the button that ends the pick of the hero; the hero stands on the school's roof
  "Done": "Klart",
  "Back": "Tillbaka",
  "Close": "Stäng",
  "How to play": "Så spelar du",
  "Build": "Bygg",
  "Pick a card below, then tap a free cell of the yard. Posts cost parts; every zombie you knock out drops some.": "Välj ett kort längst ner och tryck på en ledig ruta på skolgården. Poster kostar delar; varje utslagen zombie tappar några.",
  "Throw": "Kasta",
  "Tap a zombie: the hero on the roof throws a stone and it stumbles. Hold to keep throwing.": "Tryck på en zombie: hjälten på taket kastar en sten och zombien snubblar. Håll kvar för att fortsätta kasta.",
  "Call a teacher": "Kalla på en lärare",
  "Tap a teacher, then the place in the yard. Then the teacher needs a rest.": "Tryck på en lärare och sedan på en plats på gården. Sedan behöver läraren vila.",
  "Repair": "Laga",
  "Tap a post to make it stronger, tap a broken barricade to mend it. Behind the barricades is the school!": "Tryck på en post för att göra den starkare, på en trasig barrikad för att laga den. Bakom barrikaderna är skolan!",
  "Collect stars": "Samla stjärnor",
  "No zombie got in: three stars. Spend them on the Upgrades board; you can always take them back.": "Ingen zombie kom in: tre stjärnor. Använd dem på uppgraderingstavlan; du kan alltid ta tillbaka dem.",
  "<b>Keys:</b> 1–6 a post, Q W E a teacher, U upgrade, N the next wave, F speed, P pause. The right button cancels.": "<b>Tangenter:</b> 1–6 en post, Q W E en lärare, U uppgradera, N nästa våg, F fart, P paus. Höger musknapp avbryter.",
  "Start screen": "Startskärmen",
  "The vaccine: {pct} % ready": "Vaccinet: {pct} % klart",
  "{n} day to go|{n} days to go": "{n} dag kvar|{n} dagar kvar",
  "Ready!": "Klart!", // context: the vaccine is ready (feminine in Russian)
  "Day {day}": "Dag {day}",
  "Play day {day}": "Spela dag {day}",
  "Win day {day} first": "Klara dag {day} först",
  "All 30 days!": "Alla 30 dagar!",
  "Tap a day to play it again for more stars.": "Tryck på en dag för att spela den igen och få fler stjärnor.",
  "Won on Easy": "Klarad på Lätt",
  "Won on Medium": "Klarad på Medel",
  "Won on Hard": "Klarad på Svårt",
  "Calendar": "Kalender",
  "Upgrades": "Uppgraderingar",
  "Cards": "Kort", // context: an album with a card for every zombie, post and teacher
  "Rain": "Regn",
  "Every zombie is wet: the zap hits twice as hard. Chalk gets soggy.": "Alla zombier är blöta: elstöten slår dubbelt så hårt. Kritan blir mjuk.",
  "Night": "Natt",
  "Posts shoot only at what is lit. The hero can aim at the eyes in the dark.": "Poster skjuter bara på det som är upplyst. Hjälten kan sikta på ögonen i mörkret.",
  "Clear": "Klart väder", // context: the weather
  "Good weather for a walk. The zombies think so too.": "Fint väder för en promenad. Det tycker zombierna också.",
  "Free posts come on a belt. Build what you get!": "Gratis poster kommer på ett band. Bygg med det du får!",
  "No new posts today: the hero shoots twice as fast and four times as hard.": "Inga nya poster i dag: hjälten skjuter dubbelt så fort och fyra gånger så hårt.",
  "The school has no light. You get lanterns to put in the yard.": "Skolan har inget ljus. Du får lyktor att ställa på gården.",
  "All the parts come at the start, and there will be no more.": "Alla delar kommer på en gång, och det blir inga fler.",
  "New": "Nytt",
  "Who is coming": "Vilka som kommer",
  "Stops it: {what}": "Stoppas av: {what}",
  "Take {max} posts": "Ta med {max} poster",
  "Take {max} teachers": "Ta med {max} lärare",
  "{max} posts is the most: tap one to leave it at home": "{max} poster är max: tryck på en för att lämna den hemma",
  "{max} teachers is the most: tap one to leave it at home": "{max} lärare är max: tryck på en för att lämna den hemma",
  "Take at least one post with you": "Ta med minst en post",
  "Start": "Starta",
  "{n} life|{n} lives": "{n} liv",
  "Get ready": "Gör dig redo",
  "Wave {n} / {of}": "Våg {n} / {of}",
  "Wave {n}": "Våg {n}",
  "The last wave!": "Sista vågen!",
  "The boss is here!": "Bossen är här!",
  "Wave cleared: +{n} parts": "Vågen är klar: +{n} del|Vågen är klar: +{n} delar",
  "A zombie got into the school!": "En zombie tog sig in i skolan!",
  "The caretaker swept it out!": "Vaktmästaren sopade ut den!",
  "The barricade of lane {lane} is broken!": "Barrikaden i spår {lane} är trasig!",
  "{name}, the school is safe!": "{name}, skolan är räddad!",
  "Speed (F)": "Fart (F)",
  "Pause (P)": "Paus (P)",
  "Repair the barricade": "Laga barrikaden",
  "Start the day": "Starta dagen",
  "Next wave: {s} s": "Nästa våg: {s} s",
  "{s} s": "{s} s", // context: seconds
  "Free": "Gratis", // context: a post card without a price
  "Lantern": "Lykta",
  "No lanterns left": "Inga lyktor kvar",
  "A box is on its way…": "En låda är på väg…",
  "{name}: {n} parts short": "{name}: {n} del för lite|{name}: {n} delar för lite",
  "{name}: ready in {s} s": "{name}: redo om {s} s",
  "Damage": "Skada",
  "Hits a second": "Träffar per sekund",
  "Health": "Hälsa",
  "Reach in cells": "Räckvidd i rutor",
  "Upgrade": "Uppgradera", // context: a button on the card of a post
  "Take": "Ta", // context: a button that picks one of two masteries of a post
  "Level {level}: from day {day}": "Nivå {level}: från dag {day}",
  "Masteries: from day {day}": "Mästerskap: från dag {day}", // context: the special upgrade of a post after level 3
  "Sell": "Sälj",
  "Sure? Sell": "Säkert? Sälj",
  "Paused": "Paus",
  "Restart the day": "Börja om dagen",
  "A day is not saved in the middle.": "En dag sparas inte halvvägs.",
  "The school is overrun!": "Skolan är överfull av zombier!",
  "Most zombies came in lane {lane}. Put more posts there.": "Flest zombier kom i spår {lane}. Ställ fler poster där.",
  "Cheats were used: no stars are saved.": "Fusk användes: inga stjärnor sparas.",
  "Try again": "Försök igen",
  "The school held": "Skolan höll",
  "More than half of the lives left": "Mer än hälften av liven kvar",
  "No zombie got in": "Ingen zombie kom in",
  "The school is saved!": "Skolan är räddad!",
  "Day {day} survived!": "Dag {day} är klarad!",
  "Tomorrow: {name}": "I morgon: {name}",
  "Play the day again": "Spela dagen igen",
  "Next day": "Nästa dag",
  "Hero": "Hjälten",
  "Teachers": "Lärare",
  "School": "Skolan",
  "Bought": "Köpt",
  "Buy: {name}": "Köp: {name}",
  "to spend": "att använda", // context: after the number of free stars
  "Take all stars back": "Ta tillbaka alla stjärnor",
  "Nothing yet. Win days with more stars!": "Inget än. Klara dagar och samla stjärnor!",
  "Everything here is yours!": "Allt här är ditt!",
  "{name}: after {what}": "{name}: efter {what}",
  "{name}: from day {day}": "{name}: från dag {day}",
  "Zombies": "Zombier",
  "Posts": "Poster", // context: what the pupils build in the yard to stop zombies
  "Speed": "Fart",
  "Strength": "Styrka",
  "Price": "Pris",
  "Rest": "Vila", // context: the seconds a teacher rests before helping again
  "What stops it:": "Det stoppar den:",
  "Teacher's note:": "Lärarens anteckning:",
  "Cheat: {what}": "Fusk: {what}",
  "the day is won": "dagen är vunnen",
  "the day is lost": "dagen är förlorad",
  "500 parts": "500 delar",
  "the next wave": "nästa våg",
  "every zombie is knocked out": "alla zombier är utslagna",
  "barricades and lives are full": "barrikader och liv är fulla",
  "every teacher is ready": "alla lärare är redo",
  "the last wave": "sista vågen",
  "everything is open, nothing is saved": "allt är öppet, inget sparas",
  "10 more stars, nothing is saved": "10 stjärnor till, inget sparas",

  // ── posts, zombies, teachers, upgrades (data/) ──

  // ── days and radio lines (data/days.js) ──

  // ── hints ──

  // ── cartoons ──

  // ── refusals of the rules (sim/) ──
};
