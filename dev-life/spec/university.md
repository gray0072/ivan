# Dev Life — the university

Part of [SPEC.md](../SPEC.md). Chapter 1, *Hello, World*: four years of a bachelor's degree in computer science, September 2010 → June 2014, age 18–22 — classes, exams, the stipend, student jobs, the dorm, the internship, the thesis. The degree is a **four-year bachelor's with an optional two-year master's** after it (settled with the user, [SPEC.md › Settled questions](../SPEC.md#settled-questions)); see "After the diploma". The data lives in `data/university.js` (the subjects, the timetable, the stipend's rules, the student jobs), the rules in `sim/university.js`; the numbers in `constants.js`.

The university is the tutorial of the whole game: the routine with a fixed part (classes instead of a job's core hours), money that depends on how well the hero does (the stipend instead of a salary), the first trade-offs (study, a part-time job, friends, sleep), the first PC — at a gentler pace than the career, and with a clear rhythm of semesters and exam sessions.

## The calendar

| Months | What happens |
|---|---|
| September → December | The autumn semester: classes, labs, homework, a course project in the 2nd and 3rd years |
| January | The **exam session** (3–4 exams, about three weeks), then two weeks of winter holidays |
| February → May | The spring semester |
| June | The exam session (4–5 exams); in the 4th year the thesis defence instead |
| July → August | Summer: free time, a summer job, the internship (after the 3rd year), a trip with friends |

The 1st of September 2010 opens the game: the welcome card at the university's gate, the dorm room, the roommate.

## In the routine

- **Classes** are the fixed grey part of the weekday (like a job's core hours): 4–7 h by the timetable of the year (1st year the most, 4th the least). They can be **skipped** — the slider goes below the timetable: *attendance* falls, and with it the subjects' progress and, at some teachers, the right to sit the exam without a retake.
- **📚 Study hours** during a semester go to the semester's subjects — homework, labs, the course project, exam preparation. A slider *Uni ↔ own learning* splits them: the hero may spend part of them on a skill of their own choice ([career.md › Learning](career.md#learning)), at the cost of the grades.
- **The exam session** replaces classes with *exam preparation*: the routine suggests the *Session* preset (sleep 8 h, study 8 h, a walk, little else) and shows each exam's chance live as the sliders move.
- **Summer** has no classes: the free hours are all the player's.

## Subjects

Each semester has 4–6 subjects from `data/university.js`; each has a **progress** 0–100 that grows with attendance and study hours × Focus × Spark (the classes take the Focus of the meters only: the PC, the desk and the home cost Focus at home, [computer.md](computer.md)), and gives **skill XP** as it grows. The subjects are fixed by the year, the electives are chosen at the start of the 3rd and 4th years.

| Year | Subjects | Skills they feed |
|---|---|---|
| 1st | Programming basics, Calculus, Discrete maths, Computer architecture, English | Fundamentals, Hardware, English |
| 2nd | Algorithms & data structures, Operating systems, Databases, Object-oriented programming, Probability & statistics; **course project**: a small game or a database app | Fundamentals, Backend, Databases, Data & AI |
| 3rd | Networks, Software engineering, Web development, Security basics, **two electives** (Mobile, Machine learning, Computer graphics, Embedded systems, Game development); **team course project**: a web or mobile app with two classmates | Web frontend, Backend, Security, the electives' skill, Communication |
| 4th | Distributed systems, Project management, **two electives**, the **thesis** | DevOps & Cloud, Product & business, the thesis's skill |

The course projects and the thesis go into the hero's **portfolio** — what the first employers look at.

## Exams and grades

- An **exam** is a card in the session: the subject, its progress, the hero's Rest and Calm that day, and the chance of each grade in words (*Excellent likely*, *Good maybe*…). The player may choose to **sit it now** or **postpone it to the retake** (a week later, more preparation time, the stipend lost for the next semester).
- **Grades:** *Excellent* (5), *Good* (4), *Pass* (3), *Not passed*. The **average grade** (out of 5) is shown in the 🎓 tab and the birthday report.
- **A retake** comes two weeks later (in the holidays: the holidays are shorter); a second retake before the next semester's end. A subject still not passed after that is carried into the next year as a debt (it takes study hours); on **Hard** two such debts mean *repeat the year* (one more year, no stipend that year). Nobody is ever expelled: the worst outcome is a lost year.
- **The all-nighter** — a card the night before an exam when the subject's progress is low: *Stay up and cram* (the subject +10, Rest −−, the exam's chance −5 from tiredness — the card says it plainly: sleep helps memory) or *Sleep* (Rest +, the chance as it is). The player learns which works.
- **Cheat sheets** are not in the game.

## Money

The student's money has three sources and the game shows them as separate lines in 💰. The amounts have the size of Swedish kronor in 2010 and grow with the difficulty's inflation (SPEC "Settings › Money"); the hero starts with **6 000** saved from a summer job after school.

| Source | 2010 money / month | Rule |
|---|---|---|
| 🎓 **The stipend** | 1 500 base, 2 250 increased, 4 500 named | Paid every month of the semester that follows a session. **No stipend** after a session with a retake. **Base** after a session with Good and Pass. **Increased** (×1.5) after a session with all Excellent. **A named stipend** (×3) for a year, for an average of 4.8+ with a contest win, a published student paper or the department's research work |
| 🏠 **Parents' help** | 4 500 in the 1st year, −500 each year, none after graduation | Chosen at the start with the family's background (*Generous*: 7 000, *Modest*: 4 500 by default, *None*: 0, with the **social stipend** 1 500 regardless of grades and a dorm discount of 1 000) |
| 💼 **A student job** | by the job (below) | Paid by the hours worked |

Expenses a month: the dorm (3 000), food (canteen 1 800 / cooking 1 500 / fast food 2 400), the phone (150), the student transport pass (300, half price), textbooks once a semester (≈ 1 200), going out (≈ 150 an evening). The *Modest* help and the base stipend just cover a careful month; the first semester, before the first stipend, eats into the savings — the first small lesson. The first PC (about **9 000** for a sensible build from parts in 2011–2012, [computer.md › Examples by year](computer.md#examples-by-year-the-shops-typical-choices)) is a big goal: a few months of a student job's pay put aside, or one summer job — or a long year of saving with a named stipend.

**Student discounts** are a small lesson: half-price transport, cheaper software (the free student licences of developer tools, a Codex card), a discount at the computer shop with the student card.

## Student jobs

A student job is a part-time job with its own hours in the routine (weekdays, evenings, weekends or summer only). Hours taken from study show at once as the grades' chances falling.

The pay is a month's pay after tax (about 80–125 an hour in 2010).

**Where it is chosen (as built):** the 🎓 tab's *Work while you study* — the job taken (its hours, pay, *Leave the job*), then every student job as a card: its pay a month, hours a week, when (evenings and weekends, between classes, any time), what it gives (the skills, the meters ▲▼), **the study hours it would take** (`University.jobPreview`: the day plan with the job, by the plan's own take order — hobby, friends, the side project, then study; *Your study hours stay: it takes free time* or *It takes N h of study a week: lower exam chances*) and *Take it* / *For the summer* (a job without a summer version, or not open yet, says why: *From year 2*, *Average grade 4.3 or more*, *Web frontend 2 or more*). The internship's offers (March–June of the 3rd year, each with its company and pay, *Pick one by the end of June*) and the part-time junior job a good internship brings are taken there too. A full-time programmer's job is not open to a full-time student — no job offers come while studying full time (`Offers.day`); the tab says so: it comes after the diploma, or beside evening study. Studying in the evenings (or a part-time master's) the section points to 💼 Career, where the job and the offers are.

| Job | From | Pay (2010, a month) | Hours | Gives |
|---|---|---|---|---|
| ☕ Café / waiter | 1st year | 6 000 for 15 h/week | Evenings, weekends | Communication +, Friends +, Energy − |
| 🚲 Courier on a bike | 1st year | 4 800 for 12 h/week, flexible | Any | Fitness ++, Rest − in winter |
| 📖 Tutoring school kids in maths | 1st year | 3 200 for 6 h/week | Evenings | Fundamentals +, Communication + |
| 🛠️ The university's IT help desk | 2nd year | 4 200 for 10 h/week | Between classes | Hardware ++ (fixing PCs; the Codex fills), a reference |
| 🌐 Small websites for local shops | 2nd year, Web 2+ | per gig, 2 000–8 000 | Side-project hours | Web frontend ++, portfolio, the first freelance cards |
| 🎮 Game tester | 2nd year | 3 600 for 10 h/week | Evenings | Spark ++, little else |
| 🔬 Lab assistant at the department | 3rd year, average 4.3+ | 2 800 for 8 h/week + the named stipend's chance | 8 h/week | Data & AI or the elective's skill +, a published student paper *maybe* |
| ☀️ Summer job (any of the above full time) | summers | ≈ 16 000–18 000 (full-time hours at the same rate) | July–August | Money for the PC |

## Student life

Cards and choices of the four years (`data/events.js`, tagged *student*):

- **The dorm and Max.** The roommate is **Max**, the friend for life: shared dinners, his snoring (Rest − until earplugs), his parties (*Join* / *Sleep at a friend's* / *Ask him to stop*), his idea of a startup on the 4th year's spring (a small card; the real offer comes in a later chapter).
- **The first year's welcome week** — the student club's fair: pick up to two **clubs** (the **IT club** — talks, a first hackathon, Spark +; **sports** — free gym, football or running, Fitness +; **music / drama** — Mood +, Friends +; **the debate club** — Communication +). A club takes a fixed evening in the routine.
- **Programming contests** — a team of three (Max and a classmate) for the autumn regional round, from the 1st year: training hours in the routine, a contest weekend card; a good result gives Fundamentals ++, Reputation +, the named stipend's chance, and early internship offers. A win in the 3rd or 4th year sends the team to a final abroad (a trip card, the photo of the year).
- **Hackathons** — a weekend from the 2nd year: Rest −−, Spark +++, portfolio +, *a long shot* of a prize.
- **The student conference** — a talk about the course project (Communication ++, the first line in the profile's *Talks*).
- **The exchange semester abroad** — in the 3rd year, needs English 4 and an average of 4+: a semester in another country (the timetable there, a small exchange stipend, Spark +++, English ++, Friends here − and a new circle there); the semester's grades count at home.
- **The first love** — a classmate, a club's member or a friend of Max: the partner's meeting cards of [life.md › Partner](life.md#partner) can start here; a student relationship may end kindly (*we want different things* after graduation) or carry on.
- **Parties, trips and the student life's balance** — the dorm's parties, a summer trip with friends (money, Friends +++, the photo), a birthday in the dorm, the New Year after the winter session.
- **Moving out of the dorm** — from the 3rd year: a rented room with friends (more comfort, more money) is a choice.
- **Academic leave** — after a burnout, a long illness or a family reason: one semester paused (no classes, no stipend), the subjects wait.
- **Dropping out** — a button in the 🎓 tab with a confirmation: the hero leaves the university and starts working full time at once (offers by the skills, as in the career). Some offers want a diploma (enterprise, government, abroad, the AI labs): the comparison card shows *Diploma ✘*. The hero may come back any time to finish by **evening study** (alongside a job). Not a loss, a different path.
  - **If you leave now** (as built) — a card above the button, from the offers' own numbers (`Offers.outlook`, no dice): the offers' pace without a job (*one every ≈ N days*: the middle of `OFFER_EVERY_DAYS` with the reputation, the demand and the juniors' market, as `Offers.schedule`), the interview's chance on average (a word, the number in the tooltip) without a diploma and with one, how many offers in 10 want a diploma, the pay range of the title the skills fit (the templates as the roll weighs them, before tax), *A job in about N weeks* (the first offer in `OFFER_FIRST_DAYS`, then one offer each gap until an interview is likely won), what is lost a month (the stipend, the parents' help, the student job), that the pay does not depend on the diploma (only the interviews that ask for one are harder: `INTERVIEW_MISSING.diploma`) and that coming back is possible. The confirmation repeats the weeks. A hero who already has the bachelor's (a master's student) sees no diploma rows.
  - **Coming back** (as built, `University.comeBack('full' | 'evening')`) — from the *Study* card of 💼 Career (the job view) and 📚 Learn: *Back to the university*, the year it goes on with and the subjects passed, *Full time* (only without a job) or *In the evenings*, each with a confirmation listing what it means. The return begins at the **next term's start** (1 September or 15 February; within `UNI_BACK_LATE_DAYS` of a start it begins at once) — until then the card says when, with *Change your mind* (`University.cancelStart`). On that day the hero goes on with the year left (the next one when every subject of it was passed), the passed subjects stay passed, the year's missing subjects come back (and the spring's, in the spring term), the attendance starts afresh; no stipend until the first session (the social one from the start for the background *None*), the parents' help by its rule of the year (often none by then). Full time: the classes of the year, no job offers (a student job is possible); a job taken before the start makes it the evening study. **Evening study** (`S.uni.status = 'evening'`): no classes in the day, the study hours for the university count `UNI_PARTTIME_X` times (the evening lectures), the 🗓️ slider *Learning hours for the university* splits the 📚 hours as for a full-time student (`Skills.ownShare`), the exams in the sessions, no stipend and no fee, the job and the offers go on; it ends with the same diploma. A master's student who left comes back to the master's (`'master'` in the evenings).

## The internship

- In the **3rd year's spring** (2013), internship offers arrive as cards (two or three by the grades, the portfolio, the contests and the IT help desk's reference) — the first comparison card of the game: a big company's internship (paid well, ≈ 20 000 a month before tax; strict; a good name in the profile), a startup's (paid less, ≈ 12 000; more to learn, Spark +), the department's research project (unpaid but the named stipend and a paper).
- **The internship** runs over the **summer** (July–August, full time) with its own small *Intern* performance; a good one brings a card in September: **a part-time junior job** for the 4th year (16–20 h a week, a real salary of ≈ 15 000 before tax, a company laptop) — and, at graduation, a **full-time offer**. A weak one ends with a kind reference.

## The thesis and the graduation

- **The topic** is chosen at the start of the 4th year by the direction (web, mobile, data, games, systems, hardware & embedded) — it feeds that skill and becomes the main item of the portfolio; **the supervisor** is a choice of two (*strict and helpful*: more hours asked, better result; *relaxed and busy*: less pressure, a weaker result).
- The thesis takes study hours from October to May; its **progress** sets the defence's chance.
- **The defence** (June 2014) is a card with a short presentation: the result by the progress and Communication; *Excellent*, *Good* or *Pass*.
- **The diploma:** an average of 4.75+ with an Excellent defence gives the **diploma with honours** (a line in the profile, a little more interest from some employers). The graduation party card (Friends, the photo of the year with the cap), the parents' visit.
- **After the diploma:** the career begins — the internship's full-time offer, or the job search with *Open to offers* switched on automatically. A **master's degree** (the optional two years after the bachelor's, 2014–2016, full time with the stipend's rules of this chapter, or part time in the evenings alongside a job) is a card at graduation: it opens research, the AI labs and some jobs abroad, and gives Fundamentals and the chosen skill a big push.
  - **As built** (`University.startMaster('full' | 'part')`): the *Study* card of 💼 Career and 📚 Learn offers *A master's degree* to a hero with the bachelor's for the rest of the life — *Full time* (only without a job: the classes of year 5, the stipend's rules, no parents' help, no job offers) or *In the evenings* (beside the job, as the evening study above), each with a confirmation of what it means. It begins on the next 1 September (in September at once); until then the card says so, with *Change your mind*. A job taken before then makes it the evening master's. While it runs, the 📚 way *Master's degree* is open.

## Goals of the chapter

*Career:* **Graduate with a job offer in hand** · *Health:* **Keep Rest above 50 through every exam session** · *Life:* **Build your first PC** (from parts, with the stipend and a student job's money).

## The 🎓 tab

While the hero studies, the 💼 Career tab is the **🎓 University** tab: the semester's subjects with progress and attendance, the next exams with their chances, the average grade, the stipend's level now and what it will be after the session at the current pace, *Work while you study* (the student job, the internship offers, the part-time junior job: "Student jobs" above), the clubs, the course project and the thesis; *If you leave now* and *Drop out* at the bottom. Studying in the evenings or a part-time master's, both 🎓 and 💼 are in the tab bar (the job is 💼's). A hero who dropped out or has the bachelor's finds the way to study in 💼 and 📚 (*Study*: back to the university, a master's). A part-time junior job in the 4th year adds its card above the subjects. After graduation the tab becomes 💼 Career; the university's record stays in the profile.
