'use strict';

// Dev Life — sim/people.js: the partner and its stages, the kids by age, friends and Max, the parents, the pet, the
// household's money from the partner and the kids, and the "never lost" help cards (spec/life.md › People, Never
// lost). The meetings, the steps of love, the kids' and the parents' moments come as cards of data/events.js (rolled
// by the engine); their choices set flags this module reads and turns into the life: `crush` and `partnerMet`
// (dating begins), `moveInWish` (moving in, a home for two), `engaged`, `wedding` ('small' | 'big': married),
// `kidWish` (a baby on the way), `pet` ('cat': Byte), `parentsHelped`; it sets `kidBaby`, `kidSchool`, `kidTeen`
// (true / false, for the cards' conditions). The cards it offers itself (leaving the dorm, a home's money, a kind pause,
// the help cards) are the "life sim cards" section of data/events.js. How each child grows, the kids' choices and
// their money lines, leaving home: sim/kids.js (called from here: day, month, the cards' flags). Used by sim/clock.js (hour,
// day, week, month), sim/home.js (partnerMonthly, onMove), sim/money.js (S.people for the food bill), the 🏠 Life tab
// (S4·D) and the bot. Owner: session 4 · track A (life sim). Contract: spec/contracts.md › The state › people.
//
//   People.hour()                    the cards' flags (also the home's and the body's actions of this module's cards)
//   People.day() / week() / month()  the clock: the stages of love, births and birthdays, the kids' flags, the
//                                    partner's pay, the never-lost help, the friends' bonds, the monthly lines
//   People.partnerMonthly(estimate?) → kr   the partner's money into the household a month (Shared / Separate)
//   People.household() → { size, partner: bool, kids: [{ id, name, age, stage }], baby: bool }
//   People.kidStage(kid) → 'baby' | 'toddler' | 'child' | 'teen' | 'adult' · People.kidAge(kid) → years
//   People.next() → null | { stage, next, love, need, months, monthsNeeded }   the partner's next step (the tab)
//   People.circle() → { size, closeness }   the circle of friends: how many and how close (the Friends meter)
//   People.parentsAge() → years
//   People.setLooking(on) · People.setMoney('shared' | 'separate') · People.rename(who, name) (who: 'partner',
//   'pet' or a kid's id) · People.adoptPet(kind, name?) → bool · People.onMove(homeId) (sim/home.js)
//
// New fields (// CONTRACT: added by People.ensure(), for the integrator to move into State.newLife):
// S.people.expecting (null | { due: hour }), S.people.pause (null | hour: no new partner before it), the partner's
// { stageAt, livingAt, low, tried, uniChecked }, a friend's { bday: { m, d }, kind }.

const People = (() => {
  const has = (mod, fn) => !!mod && typeof mod[fn] === 'function';
  const LIVING = ['living', 'engaged', 'married'];
  const MONTH_H = 24 * 30.44;

  function ensure() {
    const P = S.people;
    if (!Array.isArray(P.friends)) P.friends = [];
    for (const f of P.friends) {
      if (!f.bday) f.bday = f.id === 'max' ? { m: MAX_BIRTHDAY.m, d: MAX_BIRTHDAY.d } : bdayOf(f.id);   // CONTRACT
      if (!f.kind) f.kind = f.id === 'max' ? 'uni' : 'friend';                                          // CONTRACT
    }
    if (P.expecting === undefined) P.expecting = null;                    // CONTRACT: new field { due }
    if (P.pause === undefined) P.pause = null;                            // CONTRACT: new field (an hour)
    if (!P.parents) P.parents = { helped: {}, needs: null };
    if (!P.parents.helped) P.parents.helped = {};
    const p = P.partner;
    if (p) {                                                              // CONTRACT: the partner's new fields
      if (p.stageAt === undefined) p.stageAt = p.since;
      if (p.livingAt === undefined) p.livingAt = LIVING.indexOf(p.stage) >= 0 ? p.since : null;
      if (p.low === undefined) p.low = 0;
      if (p.tried === undefined) p.tried = false;
      if (p.uniChecked === undefined) p.uniChecked = true;
      if (S.meters.love === null || S.meters.love === undefined) S.meters.love = LOVE_START;
    }
  }

  // a stable birthday from an id (never the life's random stream: a reload gives the same)
  function bdayOf(id) { const h = Rng.hash('bday', id); return { m: 1 + (h % 12), d: 1 + ((h >>> 4) % 28) }; }

  const today = () => Cal.date(Math.floor(S.hour / 24));
  const recent = (id, days) => S.events.last[id] !== undefined && S.hour - S.events.last[id] < days * 24;
  function offer(id, params) { if (Events.card(id) && !Events.pending(id)) return Events.offer(id, params || {}, 'fx'); return null; }
  function feed(t, p) { Events.feed('family', t, p || {}); }
  const lookOf = () => ({ body: Rng.pick(['a', 'b']), skin: Rng.int(0, 4), hair: Rng.pick(['short', 'long', 'curly', 'bun', 'ponytail', 'buzz']),
    hairColor: Rng.int(0, 5), eyes: Rng.int(0, 1), beard: false });

  // ── the partner ──

  function partnerSalary(field) {
    const base = (PARTNER_JOBS[field] || PARTNER_JOBS.design)[0];
    const years = Math.max(0, State.age() - 25);
    return Math.round(base * S.money.priceIndex * Math.pow(1 + PARTNER_RAISE_YEAR, years) / 100) * 100;
  }

  function startPartner(how) {
    const P = S.people;
    if (P.partner) return;
    const field = Rng.pick(Object.keys(PARTNER_JOBS));
    const working = State.age() >= 23 && S.uni.status !== 'studying';
    P.partner = { name: Rng.pick(PARTNER_NAMES), look: lookOf(), stage: 'dating', since: S.hour, met: how,
      job: { field, salary: working ? partnerSalary(field) : 0, hours: PARTNER_JOBS[field][1] },
      stageAt: S.hour, livingAt: null, low: 0, tried: false, uniChecked: S.uni.status !== 'studying' };
    S.meters.love = LOVE_START;
    feed('You started dating {name}', { name: P.partner.name });
    Bus.emit('partner', { stage: 'dating' });
  }

  function setStage(stage) {
    const p = S.people.partner;
    if (!p || p.stage === stage) return;
    p.stage = stage;
    p.stageAt = S.hour;
    p.low = 0;
    if (stage === 'living' && p.livingAt === null) p.livingAt = S.hour;
    if (stage === 'living') Routine.fix();             // the household's chores
    const T = { together: 'You and {name} are together', living: 'You moved in with {name}', engaged: 'You and {name} are engaged',
      married: 'You and {name} got married' };
    if (T[stage]) feed(T[stage], { name: p.name });
    Bus.emit('partner', { stage });
  }

  function endPartner() {
    const P = S.people, p = P.partner;
    if (!p || LIVING.indexOf(p.stage) >= 0) return;          // no breakups after moving in
    feed('You and {name} went separate ways, kindly', { name: p.name });
    P.partner = null;
    S.meters.love = null;
    P.pause = S.hour + MEET_PAUSE_DAYS * 24;
    Bus.emit('partner', { stage: null });
  }

  function moveIn() {
    const p = S.people.partner;
    if (!p || LIVING.indexOf(p.stage) >= 0) return;
    setStage('living');
    // a home for two: the current one if it fits two and is not a shared or a parents' one
    const h = Home.def();
    if (!h || (h.fits || 1) < Home.size() || h.shared) Home.act('couple');
    addFriend('partner');
  }

  // the flags of the love cards (data/events.js, and this module's own)
  function loveFlags() {
    const F = S.flags, P = S.people;
    const meet = F.partnerMet || (F.crush ? 'crush' : null);
    if (meet) {
      delete F.partnerMet;
      delete F.crush;
      if (!P.partner && !(P.pause && S.hour < P.pause)) startPartner(meet);
    }
    if (F.moveInWish) { delete F.moveInWish; moveIn(); }
    if (F.engaged) { delete F.engaged; const p = P.partner; if (p && (p.stage === 'living' || p.stage === 'together')) { if (p.stage === 'together') moveIn(); setStage('engaged'); } }
    if (F.wedding && P.partner && P.partner.stage !== 'married') {
      if (P.partner.stage !== 'engaged') { if (P.partner.stage === 'dating' || P.partner.stage === 'together') moveIn(); }
      setStage('married');
    }
    if (F.doLove) {
      const v = F.doLove;
      delete F.doLove;
      if (v === 'part') endPartner();
      else if (v === 'try' && P.partner) { P.partner.tried = true; P.partner.low = 0; }
    }
    if (F.kidWish) {
      delete F.kidWish;
      if (!P.expecting && P.kids.length < KIDS_MAX && P.partner) {
        P.expecting = { due: S.hour + PREGNANCY_DAYS * 24 };
        feed('A baby is on the way!', { name: P.partner.name });
      }
    }
  }

  function partnerDay() {
    const p = S.people.partner;
    if (!p) return;
    const love = S.meters.love === null ? LOVE_START : S.meters.love;
    // a student love not living together may end kindly at graduation
    if (!p.uniChecked && S.uni.status === 'graduated') {
      p.uniChecked = true;
      if ((p.stage === 'dating' || p.stage === 'together') && Rng.chance(LOVE_UNI_GOODBYE)) { offer('uni-goodbye', { name: p.name }); return; }
    }
    if (p.stage === 'dating' || p.stage === 'together') {
      p.low = love < LOVE_PAUSE_BELOW ? p.low + 1 : 0;
      if (p.low >= LOVE_PAUSE_DAYS && !Events.pending('love-pause')) { p.low = 0; offer('love-pause', { name: p.name }); return; }
    }
    if (p.stage === 'dating') {
      const st = LOVE_STAGES.dating;
      if (love >= st[0] && S.hour - p.stageAt >= st[1] * MONTH_H) setStage('together');
    }
    // the partner's first job after studying
    if (p.job && !p.job.salary && State.age() >= 23 && S.uni.status !== 'studying') {
      p.job.salary = partnerSalary(p.job.field);
      feed('{name} started a first job', { name: p.name });
    }
  }

  // the partner's money into the household a month: 'shared' a share of their net pay, 'separate' half the home
  function partnerMonthly(estimate) {
    const p = S.people.partner;
    if (!p || LIVING.indexOf(p.stage) < 0 || !p.job || !(p.job.salary > 0)) return 0;
    if (S.money.shared !== 'separate') return Math.round(Money.net(p.job.salary) * PARTNER_SHARED_SHARE);
    let home = 0;
    for (const f of S.money.fixed) if (['rent', 'mortgage', 'utilities'].indexOf(f.id) >= 0) home += f.amount;
    const food = Money.foodMonth() * FOOD_HOUSEHOLD.partner / (1 + FOOD_HOUSEHOLD.partner + FOOD_HOUSEHOLD.kid * kidsHome().length);
    return Math.round(home / 2 + food);
  }

  // ── kids ──

  function kidAge(k) { return Cal.age(k.born, S.hour); }
  function kidStage(k) {
    const a = kidAge(k);
    return a < 1 ? 'baby' : a < 3 ? 'toddler' : a < KID_TEEN_AGE ? 'child' : a < KID_LEAVES_AGE ? 'teen' : 'adult';
  }
  function kidsHome() { return S.people.kids.filter((k) => kidAge(k) < KID_LEAVES_AGE); }

  function born() {
    const P = S.people;
    P.expecting = null;
    if (P.kids.length >= KIDS_MAX) return;
    const used = P.kids.map((k) => k.name);
    const names = KID_NAMES.filter((n) => used.indexOf(n) < 0);
    const name = Rng.pick(names.length ? names : KID_NAMES);
    const d = today();
    const look = lookOf();
    look.skin = Rng.pick([S.hero.look.skin, P.partner ? P.partner.look.skin : S.hero.look.skin]);
    const kid = { id: State.id('kid'), name, born: { y: d.y, m: d.m, d: d.d }, look, bond: KID_BOND_START };
    P.kids.push(kid);
    Routine.special('newborn', NEWBORN_DAYS);
    feed('{kid} was born!', { kid: name });
    Bus.emit('kid', { id: kid.id });
    offer('kid-born', { kid: name, name: P.partner ? P.partner.name : '' });
  }

  function kidsDay() {
    const P = S.people;
    if (P.expecting && S.hour >= P.expecting.due) born();
    const d = today();
    let baby = false, school = false, teen = false;
    for (const k of P.kids) {
      const a = kidAge(k);
      if (a < 3) baby = true;
      if (a >= KID_SCHOOL_AGE && a < 16) school = true;
      if (a >= KID_TEEN_AGE && a < KID_LEAVES_AGE) teen = true;
      // (leaving home at KID_LEAVES_AGE has its own line and card: sim/kids.js)
      if (k.born.m === d.m && k.born.d === d.d && a > 0 && a !== KID_LEAVES_AGE) {
        if (a === KID_SCHOOL_AGE) feed('{kid} started school', { kid: k.name });
        else feed('{kid} turned {n}', { kid: k.name, n: a });
      }
    }
    const F = S.flags;
    F.kidBaby = baby;
    F.kidSchool = school;
    F.kidTeen = teen;
    if (typeof Kids !== 'undefined') Kids.day();   // how they grow, the birthdays' choices, leaving home (sim/kids.js)
  }

  // ── friends ──

  function addFriend(kind) {
    const P = S.people;
    if (P.friends.some((f) => f.kind === kind)) return null;
    const used = P.friends.map((f) => f.name);
    const names = FRIEND_NAMES.filter((n) => used.indexOf(n) < 0);
    if (!names.length) return null;
    const name = Rng.pick(names);
    const id = name.toLowerCase();
    const f = { id, name, bond: FRIEND_NEW_BOND, since: S.hour, bday: bdayOf(id), kind };
    P.friends.push(f);
    Events.feed('life', 'A new friend: {name}', { name });
    return f;
  }

  function friendsWeek() {
    const plans = S.routine.plans;
    const h = (plans.weekday.friends || 0) * 5 + (plans.weekend.friends || 0) * 2;
    const fr = S.people.friends;
    const share = 1 / Math.sqrt(Math.max(1, fr.length));
    for (const f of fr) f.bond = Math.max(5, Math.min(100, Math.round((f.bond + h * FRIEND_BOND_H * share - FRIEND_BOND_DECAY) * 10) / 10));
  }

  function circle() {
    const v = S.meters.friends;
    const close = S.people.friends.filter((f) => f.bond >= 40).length;
    return { size: Math.max(S.people.friends.length, Math.round(2 + v / 8)), closeness: v, close };
  }

  // ── the parents, the pet ──

  function parentsAge() { return State.age() + 28; }

  function adoptPet(kind, name, paid) {
    const P = S.people;
    if (P.pet || ['cat', 'dog'].indexOf(kind) < 0) return false;
    if (paid !== false) {
      const kr = Money.price(PET_ADOPT_KR);
      if (!Money.spend('pet', kr)) return false;
    }
    P.pet = { kind, name: name || (kind === 'cat' ? 'Byte' : 'Bit'), since: S.hour };
    feed('{name} joined the family', { name: P.pet.name });
    Bus.emit('pet', { kind });
    petLine();
    Routine.fix();
    return true;
  }
  function petLine() {
    const f = S.money.fixed;
    const i = f.findIndex((x) => x.id === 'vet');
    if (!S.people.pet) { if (i >= 0) f.splice(i, 1); return; }
    const line = { id: 'vet', kind: 'pet', amount: Money.price(PET_VET_KR), ref: S.people.pet.name.toLowerCase() };
    if (i >= 0) f[i] = line; else f.push(line);
  }

  // ── never lost: a meter low brings its help (the engine's cards cover Friends, Mood, Calm with a partner, the back) ──

  function neverLost() {
    const m = S.meters, low = NEVER_LOST_BELOW;
    if ((m.health < low || m.fitness < low) && !recent('help-doctor', NEVER_LOST_COOLDOWN)) { offer('help-doctor'); return; }
    if (m.rest < low && !S.routine.special && !recent('help-vacation', NEVER_LOST_COOLDOWN)) { offer('help-vacation'); return; }
    const k = kidsHome().find((x) => x.bond < low);
    if (k && !recent('help-kid-time', NEVER_LOST_COOLDOWN)) offer('help-kid-time', { kid: k.name });
  }

  // ── the clock ──

  function hour() {
    ensure();
    const F = S.flags;
    if (F.partnerMet || F.crush || F.moveInWish || F.engaged || F.wedding || F.doLove || F.kidWish) loveFlags();
    if (F.pet && !S.people.pet) { const kind = F.pet; delete F.pet; adoptPet(kind === 'dog' ? 'dog' : 'cat', null, false); }
    if (F.parentsHelped) { S.people.parents.helped[S.chapter] = true; S.people.parents.needs = null; }
    if (F.doHome) { const v = F.doHome; delete F.doHome; Home.act(v); }
    if ((F.kidPick || F.kidHelp) && typeof Kids !== 'undefined') Kids.flags();
    if (has(Home, 'flags')) Home.flags();
  }

  function day() {
    ensure();
    hour();
    partnerDay();
    kidsDay();
    // the colleague who becomes a friend
    if (S.job && !S.people.friends.some((f) => f.kind === 'colleague')) addFriend('colleague');
    neverLost();
  }

  function week() {
    ensure();
    friendsWeek();
    if (has(Autopilot, 'week')) Autopilot.week();
  }

  function upsert(line) {
    const f = S.money.fixed;
    const i = f.findIndex((x) => x.id === line.id);
    if (line.amount > 0) { if (i >= 0) f[i] = line; else f.push(line); } else if (i >= 0) f.splice(i, 1);
  }

  function month() {
    ensure();
    const P = S.people;
    const p = P.partner;
    // the partner's pay grows each January
    if (p && p.job && p.job.salary > 0 && today().m === 1) p.job.salary = Math.max(p.job.salary, partnerSalary(p.job.field));
    // the kids' lines (billed from the next month on): clothes and things here, the choices' lines (kindergarten, a
    // nanny, school, tutors, clubs, the help at university) by sim/kids.js; the child allowance
    const home = kidsHome();
    let allowance = 0;
    for (const k of home) if (kidAge(k) < KID_ALLOWANCE_UNTIL) allowance++;
    const ref = home.map((k) => k.id).join(',') || null;
    upsert({ id: 'kids', kind: 'kids', amount: Money.price(KID_COSTS * home.length), ref });
    if (typeof Kids !== 'undefined') Kids.month();
    if (allowance) Money.add('benefit', Money.price(KID_ALLOWANCE * allowance));
    petLine();
  }

  // the partner's pay comes with the hero's (Money's SALARY_DAY), at midnight
  function payday() {
    if (today().d !== SALARY_DAY) return;
    const kr = partnerMonthly();
    if (kr > 0) Money.add('partner', kr);
  }

  // ── the screens' setters ──

  function setLooking(on) { S.people.looking = !!on; return true; }
  function setMoney(mode) { if (['shared', 'separate'].indexOf(mode) < 0) return false; S.money.shared = mode; return true; }
  function rename(who, name) {
    const n = String(name || '').trim().slice(0, 24);
    if (!n) return false;
    const P = S.people;
    if (who === 'partner' && P.partner) { P.partner.name = n; return true; }
    if (who === 'pet' && P.pet) { P.pet.name = n; return true; }
    const k = P.kids.find((x) => x.id === who);
    if (k) { k.name = n; return true; }
    return false;
  }

  function household() {
    const kids = kidsHome().map((k) => ({ id: k.id, name: k.name, age: kidAge(k), stage: kidStage(k) }));
    const p = S.people.partner;
    const partner = !!p && LIVING.indexOf(p.stage) >= 0;
    return { size: 1 + (partner ? 1 : 0) + kids.length, partner, kids, baby: kids.some((k) => k.age < 1) };
  }

  // the partner's next step: what it needs (the 🏠 tab's progress line)
  function next() {
    const p = S.people.partner;
    if (!p) return null;
    const NEXT = { dating: 'together', together: 'living', living: 'engaged', engaged: 'married' };
    const st = LOVE_STAGES[p.stage];
    if (!st) return { stage: p.stage, next: null, love: S.meters.love, need: null, months: 0, monthsNeeded: 0 };
    return { stage: p.stage, next: NEXT[p.stage], love: S.meters.love, need: st[0], months: Math.floor((S.hour - p.stageAt) / MONTH_H), monthsNeeded: st[1] };
  }

  function onMove(id) {
    const h = HOMES.find((x) => x.id === id);
    if (h && !h.shared) addFriend('neighbour');
  }

  return { ensure, hour, day: () => { day(); payday(); }, week, month, partnerMonthly, household, kidStage, kidAge, next, circle,
    parentsAge, setLooking, setMoney, rename, adoptPet, onMove, addFriend };
})();
