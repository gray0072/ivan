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
  // the feed (sim/money.js, sim/skills.js)
  "Money is tight: the cheapest food and no going out for now": "Pengarna är knappa: den billigaste maten och inga utekvällar just nu",
  "Money is fine again": "Pengarna räcker igen",
  "Your parents helped with {n}": "Dina föräldrar hjälpte till med {n}",
  "Parents' help +{n}": "Föräldrarnas hjälp +{n}",
  "Stipend +{n}": "Stipendium +{n}",
  "Salary +{n}": "Lön +{n}",
  "{skill} {from} → {to}": "{skill} {from} → {to}",
  "{skill}: the learning goal is reached": "{skill}: målet för lärandet är nått",
  "{skill} is getting rusty: level {to}": "{skill} börjar rosta: nivå {to}",
  // a meter's causes (sim/meters.js → the Why? sheet)
  "Sleep, {h} h a week": "Sömn, {h} h i veckan",
  "Classes, {h} h a week": "Föreläsningar, {h} h i veckan",
  "Work, {h} h a week": "Jobb, {h} h i veckan",
  "Commute, {h} h a week": "Pendling, {h} h i veckan",
  "Learning, {h} h a week": "Lärande, {h} h i veckan",
  "Side project, {h} h a week": "Sidoprojekt, {h} h i veckan",
  "Sport, {h} h a week": "Träning, {h} h i veckan",
  "Family, {h} h a week": "Familj, {h} h i veckan",
  "Friends, {h} h a week": "Vänner, {h} h i veckan",
  "Hobby & rest, {h} h a week": "Hobby & vila, {h} h i veckan",
  "Chores & meals, {h} h a week": "Hushåll & mat, {h} h i veckan",
  "It drifts back to normal": "Det går tillbaka till det vanliga av sig självt",
  "Money worries": "Pengaoro",
  "Food: fast food": "Mat: snabbmat",
  "Food: home cooking": "Mat: lagar hemma",
  "Food: the canteen": "Mat: mensan",
  "Food: healthy delivery": "Mat: nyttig hemleverans",
  "Your desk and your home": "Ditt skrivbord och ditt hem",
  "{card}": "{card}",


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
  "Max snores": "Max snarkar",
  "Max, your roommate in the student house ([[dorm|dorm]]), snores like a small tractor. You woke up three times last night.": "Max, din rumskompis på [[studentboendet|dorm]], snarkar som en liten traktor. Du vaknade tre gånger i natt.",
  "Buy earplugs": "Köp öronproppar",
  "Ask Max to turn over": "Be Max vända sig på sidan",
  "Max tries. Some nights are quiet now.": "Max försöker. Nu är vissa nätter tysta.",
  "Live with it": "Stå ut med det",
  "A party before the exam": "Fest före tentan",
  "It is the [[exam session|exam-session]], with an [[exam|exam]] every few days. Max's friends bring music and pizza to your room tonight.": "Det är [[tentaperiod|exam-session]]: en [[tenta|exam]] med några dagars mellanrum. I kväll kommer Max kompisar med musik och pizza till ert rum.",
  "Join for an hour": "Var med en timme",
  "Party all night": "Festa hela natten",
  "Study in the library": "Plugga på biblioteket",
  "The student card is gone": "Studentkortet är borta",
  "Your student card is lost. Without it there are no student prices ([[student discount|student-discount]]) and no library. A new card costs 100.": "Ditt studentkort är borta. Utan det blir det inga studentpriser ([[studentrabatt|student-discount]]) och inget bibliotek. Ett nytt kort kostar 100.",
  "Order a new card": "Beställ ett nytt kort",
  "Search the whole room": "Leta i hela rummet",
  "It was in the pocket of your winter jacket.": "Det låg i fickan på vinterjackan.",
  "Ask at the lost and found": "Fråga på hittegodset",
  "Someone handed it in. Lucky!": "Någon har lämnat in det. Tur!",
  "A weekend hackathon": "Ett hackathon i helgen",
  "Teams build an app in 48 hours at a [[hackathon|hackathon]]. Pizza, little sleep and a prize for the best idea.": "På ett [[hackathon|hackathon]] bygger lag en app på 48 timmar. Pizza, lite sömn och ett pris för bästa idén.",
  "Join a team": "Gå med i ett lag",
  "Your team wins the prize!": "Ert lag vinner priset!",
  "Come for the final show": "Kom till slutvisningen",
  "Sleep in this weekend": "Sov ut i helgen",
  "Sneezing season": "Nyssäsong",
  "Sneezing, a sore throat and a heavy head. A [[cold|cold]] usually goes away in about a week.": "Nysningar, ont i halsen och ett tungt huvud. En [[förkylning|cold]] går oftast över på ungefär en vecka.",
  "Stay in bed for three days": "Stanna i sängen i tre dagar",
  "Go to classes anyway": "Gå på lektionerna ändå",
  "Two classmates catch it from you.": "Två kurskamrater blir smittade av dig.",
  "See the campus doctor": "Gå till campusläkaren",
  "The club fair": "Föreningsmässan",
  "Tables fill the main hall: the IT club, sports, music, debates. Each [[student club|club]] meets one evening a week.": "Stora hallen är full av bord: IT-föreningen, idrott, musik, debatt. Varje [[studentförening|club]] träffas en kväll i veckan.",
  "Look at the clubs": "Titta på föreningarna",
  "Just grab the free snacks": "Ta bara gratisfikat",
  "Maybe next year": "Kanske nästa år",
  "An evening at the IT club": "En kväll i IT-föreningen",
  "A classmate takes you to the IT [[club|club]]. Tonight an older student shows how she made her first game.": "En kurskamrat tar med dig till IT-[[föreningen|club]]. I kväll visar en äldre student hur hon gjorde sitt första spel.",
  "Go and listen": "Gå och lyssna",
  "Ask how to join": "Fråga hur man går med",
  "Stay home tonight": "Stanna hemma i kväll",
  "Parents come to visit": "Föräldrarna hälsar på",
  "Your parents arrive for the weekend with a big bag of home food. Mum already wants to see your room.": "Dina föräldrar kommer över helgen med en stor kasse hemlagad mat. Mamma vill redan se ditt rum.",
  "Show them the campus": "Visa dem campus",
  "Dad slips you 500 \"for books\".": "Pappa smyger till dig 500 \"till böcker\".",
  "Clean the room first": "Städa rummet först",
  "Meet only for dinner": "Ses bara på middag",
  "A laptop too cheap": "En för billig laptop",
  "An ad online: a brand-new laptop for 1 500. The seller wants the money first. A deal this good can be a [[scam|scam]].": "En annons på nätet: en helt ny laptop för 1 500. Säljaren vill ha pengarna först. Ett så bra erbjudande kan vara ett [[bedrägeri|scam]].",
  "Send the money": "Skicka pengarna",
  "No laptop ever comes. The seller is gone.": "Ingen laptop kommer någonsin. Säljaren är borta.",
  "Ask to meet and check it": "Be att få träffas och kolla den",
  "The seller stops answering. Your money is safe.": "Säljaren slutar svara. Dina pengar är kvar.",
  "Close the ad": "Stäng annonsen",
  "The café needs summer help": "Kaféet söker sommarhjälp",
  "A [[student job|student-job]] for July and August: the café by the station needs help. Full time pays about 16 000 a month.": "Ett [[extrajobb|student-job]] i juli och augusti: kaféet vid stationen behöver folk. Heltid ger runt 16 000 i månaden.",
  "See the summer jobs": "Titta på sommarjobben",
  "Keep the summer free": "Ha sommaren ledig",
  "A smile in the canteen": "Ett leende i mensan",
  "Someone from your group always sits near you in the canteen. Today there is a smile and a question about the homework.": "Någon från din grupp sätter sig alltid nära dig i mensan. I dag blir det ett leende och en fråga om läxan.",
  "Ask them out for a coffee": "Bjud på en kaffe",
  "The answer is yes!": "Svaret är ja!",
  "Explain the homework": "Förklara läxan",
  "Smile back and go to class": "Le tillbaka och gå till lektionen",
  "Coffee together": "Kaffe tillsammans",
  "An hour flies by over two cups of coffee. You talk about films, games and the strict Calculus teacher.": "En timme flyger förbi över två koppar kaffe. Ni pratar om filmer, spel och den stränga analysläraren.",
  "Ask to meet again": "Föreslå att ses igen",
  "Stay good friends": "Fortsätt vara goda vänner",
  "Max's giant pasta": "Max jättepasta",
  "Max cooked a whole pot of pasta, enough for five. \"Want some? You wash up.\"": "Max har kokat en hel kastrull pasta, nog för fem. \"Vill du ha? Du diskar.\"",
  "Eat and wash up": "Ät och diska",
  "Promise to cook tomorrow": "Lova att laga mat i morgon",
  "Eat at the canteen": "Ät i mensan",
  "The first stipend": "Det första stipendiet",
  "The university paid your first [[stipend|stipend]]: money for good grades. Where should it go?": "Universitetet har betalat ditt första [[stipendium|stipend]]: pengar för bra betyg. Vart ska de ta vägen?",
  "Put some aside": "Lägg undan en del",
  "Treat friends to pizza": "Bjud vännerna på pizza",
  "Buy a programming book": "Köp en bok om programmering",
  "Books for the semester": "Kursböcker för terminen",
  "New subjects, new books: about 1 200 for this [[semester|semester]]. Older students sell theirs cheaper.": "Nya ämnen, nya böcker: runt 1 200 för den här [[terminen|semester]]. Äldre studenter säljer sina billigare.",
  "Buy new books": "Köp nya böcker",
  "Buy used from older students": "Köp begagnat av äldre studenter",
  "Read in the library": "Läs på biblioteket",
  "A study group": "En studiegrupp",
  "Three classmates want to prepare for the [[exam session|exam-session]] together. They meet in the library every Tuesday.": "Tre kurskamrater vill plugga inför [[tentaperioden|exam-session]] tillsammans. De träffas på biblioteket varje tisdag.",
  "Join the group": "Gå med i gruppen",
  "Study on your own": "Plugga på egen hand",
  "Keep the evenings free": "Ha kvällarna lediga",
  "Sun instead of a lecture": "Sol i stället för föreläsning",
  "The first warm day of spring. Friends are going to the park instead of the morning [[lecture|lecture]]. Skipping lowers your [[attendance|attendance]].": "Vårens första varma dag. Kompisarna går till parken i stället för morgonens [[föreläsning|lecture]]. Att skippa sänker din [[närvaro|attendance]].",
  "Go to the lecture": "Gå på föreläsningen",
  "Go to the park": "Gå till parken",
  "Lecture first, park after": "Föreläsning först, park sedan",
  "A team for the contest": "Ett lag till tävlingen",
  "Max and a classmate need a third person for the [[programming contest|programming-contest]]. Training is two evenings a week until November.": "Max och en kurskamrat behöver en tredje person till [[programmeringstävlingen|programming-contest]]. Träning två kvällar i veckan fram till november.",
  "Join the team": "Gå med i laget",
  "Your team takes a good place.": "Ert lag tar en fin placering.",
  "Cheer for them instead": "Heja på dem i stället",
  "Help with an old subject": "Hjälp med en restkurs",
  "One subject from last year is still not passed: an [[academic debt|academic-debt]]. The teacher offers extra help on Fridays.": "Ett ämne från förra året är fortfarande inte klart: en [[restkurs|academic-debt]]. Läraren erbjuder extra hjälp på fredagar.",
  "Go on Fridays": "Gå dit på fredagar",
  "Study it by yourself": "Plugga in det själv",
  "Almost out of money": "Nästan slut på pengar",
  "Only a little is left until next month. A [[budget|budget]] shows where the money goes each month.": "Det är lite kvar till nästa månad. En [[budget|budget]] visar vart pengarna tar vägen varje månad.",
  "Make a budget": "Gör en budget",
  "Call your parents": "Ring föräldrarna",
  "They send 1 000 and a long list of advice.": "De skickar 1 000 och en lång lista med råd.",
  "Look for evening work": "Leta efter kvällsjobb",
  "A birthday in the dorm": "Födelsedag på studentboendet",
  "Max hid a cake under his bed all day. Now he is singing, badly and very loudly.": "Max har gömt en tårta under sängen hela dagen. Nu sjunger han, falskt och väldigt högt.",
  "Invite everyone over": "Bjud in alla",
  "Cake and a film with Max": "Tårta och film med Max",
  "Call home first": "Ring hem först",
  "Two free weeks": "Två lediga veckor",
  "The [[exam session|exam-session]] is over, and two free weeks lie ahead. How will you spend them?": "[[Tentaperioden|exam-session]] är över, och två lediga veckor väntar. Hur vill du använda dem?",
  "Go home for a week": "Åk hem en vecka",
  "Stay and build something": "Stanna och bygg något",
  "Go skiing with friends": "Åk skidor med kompisar",
  "A week at the lake": "En vecka vid sjön",
  "Friends book a cabin by a lake for a week. Tents, a campfire and a swim every morning.": "Kompisarna hyr en stuga vid en sjö i en vecka. Tält, lägereld och ett dopp varje morgon.",
  "Go for the whole week": "Åk hela veckan",
  "Come for the weekend": "Kom över helgen",
  "Stay and save money": "Stanna och spara pengar",
  "Max's big idea": "Max stora idé",
  "Max wants to build an app to book the [[dorm|dorm]] washing machines. \"This could be big. Are you in?\"": "Max vill bygga en app för att boka tvättmaskinerna på [[studentboendet|dorm]]. \"Det här kan bli stort. Är du med?\"",
  "Help on weekends": "Hjälp till på helgerna",
  "Give advice, keep studying": "Ge råd och plugga vidare",
  "Say it is not for you": "Säg att det inte är din grej",
  "Career day on campus": "Karriärdag på campus",
  "Companies fill the hall, looking for students for the summer. An [[internship|internship]] is real work at a company in July and August.": "Företag fyller hallen och letar efter studenter till sommaren. En [[praktik|internship]] är riktigt jobb på ett företag i juli och augusti.",
  "Talk to them with your CV": "Prata med dem med ditt CV",
  "One company asks you to send your grades.": "Ett företag ber dig skicka dina betyg.",
  "Collect the free stickers": "Samla gratisklistermärken",
  "A question from the teacher": "En fråga från läraren",
  "In the middle of the [[lecture|lecture]] the teacher looks right at you. \"And what do you think?\"": "Mitt i [[föreläsningen|lecture]] tittar läraren rakt på dig. \"Och vad tror du?\"",
  "Try to answer": "Försök svara",
  "You get it right. The teacher nods.": "Du svarar rätt. Läraren nickar.",
  "Say you are not sure yet": "Säg att du inte är säker än",
  "A sore back": "Ont i ryggen",
  "Long evenings on a stool, bent over the laptop: now your back aches. Sitting straight ([[posture|posture]]) helps, and a real chair helps more.": "Långa kvällar på en pall, böjd över laptopen: nu värker ryggen. Att sitta rakt ([[hållning|posture]]) hjälper, och en riktig stol hjälper mer.",
  "Raise the laptop and stretch": "Höj laptopen och stretcha",
  "Look at chairs in the shop": "Titta på stolar i butiken",
  "It will pass by itself": "Det går över av sig självt",
  "The night before the exam": "Natten före tentan",
  "The [[exam|exam]] is tomorrow morning, and half of the notes are still unread. Sleep helps memory more than you think.": "[[Tentan|exam]] är i morgon bitti, och halva anteckningarna är olästa. Sömn hjälper minnet mer än du tror.",
  "Stay up and cram": "Vaka och plugga",
  "Read an hour, then sleep": "Läs en timme, sov sedan",
  "Asleep in the lecture": "Sömn på föreläsningen",
  "Your head slowly drops onto the desk. That is [[sleep debt|sleep-debt]]: the hours of sleep your body is missing.": "Huvudet sjunker sakta ner mot bänken. Det är [[sömnskuld|sleep-debt]]: sömntimmar som kroppen saknar.",
  "Go to bed early tonight": "Lägg dig tidigt i kväll",
  "Buy an energy drink": "Köp en energidryck",
  "Shaky hands": "Darriga händer",
  "Before the [[exam|exam]] your hands shake and your heart races. A little [[stress|stress]] is normal, and it can be calmed.": "Före [[tentan|exam]] darrar händerna och hjärtat slår fort. Lite [[stress|stress]] är normalt, och det går att lugna.",
  "Take a walk and breathe": "Ta en promenad och andas",
  "Call a friend": "Ring en vän",
  "Read the notes once more": "Läs anteckningarna en gång till",
  "Grey weeks": "Gråa veckor",
  "For weeks everything feels heavy, even the things you love. It can be the start of [[burnout|burnout]].": "I flera veckor har allt känts tungt, även det du tycker om. Det kan vara början på [[utbrändhet|burnout]].",
  "Talk to the student counsellor": "Prata med studentkuratorn",
  "Take a weekend off everything": "Ta en helg ledigt från allt",
  "Push through": "Bita ihop",
  "Max needs 500": "Max behöver 500",
  "Max's [[stipend|stipend]] comes next week, but his phone bill is due today. \"Can you lend me 500?\"": "Max [[stipendium|stipend]] kommer nästa vecka, men telefonräkningen ska betalas i dag. \"Kan du låna mig 500?\"",
  "Lend him 500": "Låna ut 500 till honom",
  "Explain you are short too": "Förklara att du också har ont om pengar",
  "Max pays back": "Max betalar tillbaka",
  "Max returns the 500 with a chocolate bar on top. \"That is the [[interest|interest]],\" he grins.": "Max lämnar tillbaka 500 med en chokladkaka ovanpå. \"Det är [[räntan|interest]]\", flinar han.",
  "Take it and share the chocolate": "Ta emot och dela chokladen",
  "Let him keep 100 for food": "Låt honom behålla 100 till mat",
  "The fire alarm at night": "Brandlarm mitt i natten",
  "At three in the morning the fire alarm screams. Someone on your floor burned their toast.": "Klockan tre på natten tjuter brandlarmet. Någon på våningen har bränt sin toast.",
  "Go outside with everyone": "Gå ut med alla",
  "Half the floor stands outside in pyjamas. New friends!": "Halva våningen står ute i pyjamas. Nya vänner!",
  "Grab the laptop first": "Ta laptopen först",
  "A talk with free pizza": "Ett föredrag med gratis pizza",
  "A local company gives a talk on campus tonight: how they test their apps. Free pizza for everyone.": "Ett lokalt företag håller ett föredrag på campus i kväll: hur de testar sina appar. Gratis pizza till alla.",
  "Go and ask a question": "Gå dit och ställ en fråga",
  "The speaker gives you a card: \"Write to us next summer.\"": "Talaren ger dig ett kort: \"Skriv till oss nästa sommar.\"",
  "Go just for the pizza": "Gå bara för pizzans skull",
  "You leave with three slices and a pen.": "Du går därifrån med tre bitar och en penna.",
  "A maths tutor wanted": "Mattehjälp sökes",
  "A neighbour asks you to help her son with school maths. She pays 150 an hour, two hours a week.": "En granne ber dig hjälpa hennes son med skolmatten. Hon betalar 150 i timmen, två timmar i veckan.",
  "Help him this month": "Hjälp honom den här månaden",
  "Look for a regular student job": "Leta efter ett fast extrajobb",
  "Say you have no time": "Säg att du inte har tid",
  "Caps in the air": "Mössorna i luften",
  "Caps fly into the air, and Max cries a little. Your [[diploma|diploma]] is real: four years are behind you.": "Mössorna flyger upp i luften, och Max gråter lite. Ditt [[examensbevis|diploma]] är på riktigt: fyra år ligger bakom dig.",
  "Party with everyone": "Festa med alla",
  "Dinner with your parents": "Middag med föräldrarna",
  "Coffee every morning": "Kaffe varje morgon",
  "A café coffee costs 25. On every school day that is about 500 a month. Small daily costs add up in a [[budget|budget]].": "En kaffe på kafé kostar 25. Varje skoldag blir det runt 500 i månaden. Små dagliga kostnader märks i en [[budget|budget]].",
  "Buy a thermos, brew at home": "Köp en termos, brygg hemma",
  "Keep buying café coffee": "Fortsätt köpa kaffe på kafé",



  // ── career (data/jobs.js, data/questions.js, sim/career.js, sim/offers.js, sim/market.js) · owner: session 3 · track A ──



  // ── computer (data/parts.js, data/desk.js, sim/computer.js) · owner: session 3 · track B ──
  "Old 2006 laptop": "Gammal laptop från 2006",
  "Small desk": "Litet skrivbord",
  "Stool": "Pall",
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



  // ── life-tab (ui/tabs/life.js) · owner: session 4 · track D ──



  // ── goals and the Gallery (sim/goals.js, sim/gallery.js) · owner: session 5 · track A ──



  // ── reports · owner: session 5 · track C ──



  // ── cheats · owner: the integrator ──

};
