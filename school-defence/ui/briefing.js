'use strict';

// School Defence — the briefing before a day: the radio's message, the weather and what it changes, the new thing of the
// day, who is coming, and from day 15 / 16 the pick of three teachers and six posts. SPEC › Screens › Briefing.

// the name, text and kind of any id: a post, a zombie, a teacher or an upgrade
function thingOf(id) {
  return (typeof POSTS !== 'undefined' && POSTS[id]) || (typeof ZOMBIES !== 'undefined' && ZOMBIES[id]) || (typeof TEACHERS !== 'undefined' && TEACHERS[id]) ||
    (typeof UPGRADES !== 'undefined' && UPGRADES[id]) || null;
}
const isTeacher = (id) => !!(typeof TEACHERS !== 'undefined' && TEACHERS[id]);
// what a teacher's card says: the ability first
const thingText = (t) => Dom.text(t.desc);

const Briefing = {
  // the kinds of a day in the order they come, the new ones and the boss first
  kinds(def) {
    const list = [];
    for (const w of def.waves || []) for (const g of w) if (!list.includes(g.kind)) list.push(g.kind);
    if (def.boss && !list.includes(def.boss)) list.push(def.boss);
    const rank = (k) => (ZOMBIES[k] && ZOMBIES[k].boss ? 0 : ZOMBIES[k] && ZOMBIES[k].from === def.day ? 1 : 2);
    return list.filter((k) => ZOMBIES[k]).sort((a, b) => rank(a) - rank(b));
  },
  // the posts and teachers offered on a day, and the last pick as far as it is still open
  // On the day of a boss the Desk Wall is in the bag when it is open: a desk in front of a boss is what wins time. It takes the
  // place of the first post nobody recommends against those who come today. Who left it at home on that day is not asked again.
  leftDesk: {},
  withDesk(day, open, k) {
    const def = DAYS[day];
    if (!def.boss || this.leftDesk[day] || !open.includes('desk') || k.includes('desk')) return k;
    if (k.length < LOADOUT_POSTS) return k.concat('desk');
    const need = this.kinds(def).flatMap((z) => Advice.helps(z)).concat(def.opens || []), out = k.slice().sort((a, b) => open.indexOf(a) - open.indexOf(b)).find((id) => !need.includes(id)) || k[k.length - 1];
    return k.filter((id) => id !== out).concat('desk');
  },
  offer(day) {
    const p = Prefs.progress, posts = Progress.openPosts(p, day), teachers = Progress.openTeachers(p, day);
    const keep = (was, open, max) => { const k = (was || []).filter((x) => open.includes(x)); for (const x of open.slice().reverse()) if (k.length < max && !k.includes(x)) k.push(x); const best = open === posts ? this.withDesk(day, open, k.slice(0, max)) : k.slice(0, max); return open.filter((x) => best.includes(x)); };
    return {
      posts, teachers,
      choosePosts: posts.length > LOADOUT_POSTS, chooseTeachers: teachers.length > LOADOUT_TEACHERS,
      loadout: { posts: keep(p.loadout.posts, posts, LOADOUT_POSTS), teachers: keep(p.loadout.teachers, teachers, LOADOUT_TEACHERS) }
    };
  }
};

const BriefingScreen = makeScreen('briefing', {
  html(a) {
    const def = DayInfo.def(a.day), p = Prefs.progress;
    if (!a.offer) a.offer = Briefing.offer(a.day);
    const o = a.offer, pick = o.choosePosts || o.chooseTeachers;
    const kinds = Briefing.kinds(def);
    const news = (def.opens || []).filter((id) => thingOf(id) && !ZOMBIES[id]);
    // a new zombie (or the boss) tells about itself at once, when there is room for its card
    if (a.look === undefined) a.look = kinds.length && (ZOMBIES[kinds[0]].boss ? !pick || !news.length : !pick && !p.seen.zombies[kinds[0]]) ? kinds[0] : null;
    const wx = [];
    // only of what the player has: the zap is no news before there is a generator
    if (def.weather.rain) wx.push(['🌧', tr('Rain'), o.posts.includes('static') ? tr('Every zombie is wet: the zap hits twice as hard. Chalk gets soggy.') : tr('Chalk gets soggy and hits less hard. Nobody can build in a puddle.')]);
    if (def.weather.night) wx.push(['🌙', tr('Night'), tr('Posts shoot only at what is lit. The hero can aim at the eyes in the dark.')]);
    const special = {
      delivery: ['📦', '', tr('Free posts come on a belt. Build what you get!')],
      slingshot: ['🎯', '', tr('No new posts today: the hero shoots twice as fast and four times as hard.')],
      blackout: ['🕯', '', tr('The school has no light. You get lanterns to put in the yard.')],
      supplies: ['🧰', '', tr('One box of parts now, two more over the fence: after wave {a} and after wave {b}. Zombies and cleared waves pay nothing. Only an early next wave and a slammed door still pay a little.', { a: def.supplies && def.supplies[0].after, b: def.supplies && def.supplies[1].after })]
    }[def.special];
    if (special) wx.unshift(special);
    const many = !pick && kinds.length > 4;
    const who = kinds.map((k) => {
      const z = ZOMBIES[k], isNew = !p.seen.zombies[k];
      return '<button type="button" class="who' + (z.boss ? ' boss' : '') + (pick ? '' : ' large') + '" data-act="who" data-arg="' + k + '" aria-pressed="' + (a.look === k) + '">' + (pick ? Dom.art(k, kinds.length > 8 ? 2.45 : 2.9) : many ? Dom.fig('zombie', k, 3.9, 3.35) : Dom.fig('zombie', k, 4.7, 4.9)) +
        '<span class="whoName" style="--w:' + Math.max(...tr(z.name).split(/[\s-]/).map((w) => w.length)) + '">' + Dom.text(z.name) + '</span>' + (isNew ? '<span class="new">' + tr('New') + '</span>' : '') + '</button>';
    }).join('');
    const chip = (id, on) => '<button type="button" class="chip" data-act="pick" data-arg="' + id + '" aria-pressed="' + on + '" title="' + Dom.text(thingOf(id).name) + '">' + Dom.art(id, 2.3) +
      (news.includes(id) ? '<span class="new">' + tr('New') + '</span>' : '') + '<span class="tick">✓</span></button>';
    const lo = o.loadout;
    // the card of what was tapped last: a zombie, a post or a teacher
    const seen = a.look && thingOf(a.look);
    const info = seen ? '<div class="infoCard">' + Dom.art(a.look, 2.8) + '<div><b>' + Dom.text(seen.name) + '</b><p>' + (seen.boss && Advice.isGuest(a.look, a.day) ? '' : thingText(seen)) +
      (seen.stop ? ' <span class="stop">' + (Advice.of(a.look, a.day) || Dom.text(seen.stop)) + '</span>' : '') + (seen.boss ? ' <span class="loses">' + Advice.bossLine(a.look, a.day) + '</span>' : '') + '</p></div>' + Dom.btn('unlook', '✖', { cls: 'x', title: tr('Close') }) + '</div>' : '';
    // on the day of a boss its card has three things to say: it stands on the left, where the news of other days are
    const left = pick || (kinds.length && ZOMBIES[kinds[0]].boss && !news.length);
    const newCard = news.map((id) => '<div class="newThing">' + Dom.art(id, pick ? 2.6 : 3.4) + '<div><span class="new">' + tr('New') + '</span> <b>' + Dom.text(thingOf(id).name) + '</b><p>' + thingText(thingOf(id)) + '</p></div></div>').join('');
    return '<div class="briefHead"><span class="dayTag">' + tr('Day {day}', { day: a.day }) + '</span><h2>' + Dom.text(def.name) + '</h2>' + DayInfo.medal(DayInfo.best(a.day).level) +
        (DayInfo.best(a.day).stars ? Dom.stars(DayInfo.best(a.day).stars) : '') + '</div>' +
      '<div class="briefBody' + (pick ? ' picking' : '') + '"><div class="briefL scroll">' +
        '<div class="radio">' + RADIO + '<p>' + Dom.text(def.story) + '</p></div>' +
        wx.map(([i, n, t]) => '<div class="wx"><span class="wxI">' + i + '</span><p>' + (n ? '<b>' + n + '.</b> ' : '') + t + '</p></div>').join('') +
        (left && info ? info : newCard) + '</div>' +
      '<div class="briefR scroll"><div class="lbl">' + tr('Who is coming') + '</div><div class="whoRow' + (many ? ' many' : '') + '">' + who + '</div>' + (left ? '' : info) +
        (o.choosePosts ? '<div class="lbl pickLbl">' + tr('Take {max} posts', { max: LOADOUT_POSTS }) + ' <span class="count' + (lo.posts.length < LOADOUT_POSTS ? ' low' : '') + '">' + lo.posts.length + ' / ' + LOADOUT_POSTS + '</span></div><div class="chips">' + o.posts.map((id) => chip(id, lo.posts.includes(id))).join('') + '</div>' : '') +
        (o.chooseTeachers ? '<div class="lbl pickLbl">' + tr('Take {max} teachers', { max: LOADOUT_TEACHERS }) + ' <span class="count' + (lo.teachers.length < LOADOUT_TEACHERS ? ' low' : '') + '">' + lo.teachers.length + ' / ' + LOADOUT_TEACHERS + '</span></div><div class="chips">' + o.teachers.map((id) => chip(id, lo.teachers.includes(id))).join('') + '</div>' : '') +
      '</div></div>' +
      '<div class="foot">' + Dom.btn('back', tr('Calendar'), { cls: 'soft' }) + '<span class="footDiff">' + { easy: tr('Easy'), medium: tr('Medium'), hard: tr('Hard') }[Prefs.difficulty] + '</span>' +
        Dom.btn('start', tr('Start'), { cls: 'go big', def: true }) + '</div>';
  },
  acts: {
    back() { Flow.toCalendar(); },
    who(b) { const a = BriefingScreen.args; a.look = a.look === b.dataset.arg ? null : b.dataset.arg; BriefingScreen.refresh(); },
    unlook() { BriefingScreen.args.look = null; BriefingScreen.refresh(); },
    pick(b) {
      const a = BriefingScreen.args, id = b.dataset.arg, t = isTeacher(id), list = t ? a.offer.loadout.teachers : a.offer.loadout.posts, max = t ? LOADOUT_TEACHERS : LOADOUT_POSTS;
      a.look = id;
      const i = list.indexOf(id);
      if (i >= 0) list.splice(i, 1);
      else if (list.length < max) list.push(id);
      else Notify.refuse(t ? tr('{max} teachers is the most: tap one to leave it at home', { max }) : tr('{max} posts is the most: tap one to leave it at home', { max }));
      BriefingScreen.refresh();
    },
    start() {
      const a = BriefingScreen.args, o = a.offer;
      if (!o.loadout.posts.length && o.posts.length) { Notify.refuse(tr('Take at least one post with you')); return; }
      const order = (all, on) => all.filter((x) => on.includes(x));
      const loadout = { posts: order(o.posts, o.loadout.posts), teachers: order(o.teachers, o.loadout.teachers) };
      const p = Prefs.progress;
      Briefing.leftDesk[a.day] = !loadout.posts.includes('desk');
      if (o.choosePosts) p.loadout.posts = loadout.posts;
      if (o.chooseTeachers) p.loadout.teachers = loadout.teachers;
      for (const k of Briefing.kinds(DayInfo.def(a.day))) { p.seen.zombies[k] = true; if (k === 'piggy') p.seen.zombies.rider = true; }
      Prefs.save();
      enterFullscreen();
      Flow.play(a.day, loadout);
    }
  },
  back: 'back'
});

// the staff room's radio, drawn here
const RADIO = '<svg class="radioPic" viewBox="0 0 64 52" aria-hidden="true"><path d="M14 14 44 3" stroke="#2b2a3d" stroke-width="3" stroke-linecap="round"/><circle cx="45" cy="3" r="3" fill="#e5484d"/>' +
  '<rect x="3" y="13" width="58" height="36" rx="8" fill="#e5733f" stroke="#2b2a3d" stroke-width="3"/><circle cx="20" cy="31" r="11" fill="#ffe3b8" stroke="#2b2a3d" stroke-width="3"/>' +
  '<path d="M14 27h12M13 31h14M14 35h12" stroke="#2b2a3d" stroke-width="2"/><rect x="37" y="20" width="18" height="9" rx="2" fill="#fff6d8" stroke="#2b2a3d" stroke-width="2.5"/><path d="M44 21v7" stroke="#e5484d" stroke-width="2.5"/>' +
  '<circle cx="41" cy="39" r="4" fill="#ffc93c" stroke="#2b2a3d" stroke-width="2.5"/><circle cx="52" cy="39" r="4" fill="#ffc93c" stroke="#2b2a3d" stroke-width="2.5"/></svg>';
