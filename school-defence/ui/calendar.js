'use strict';

// School Defence — the calendar: the vaccine's bar, the month of 30 days with the stars, the medals and the marks of
// bosses and special days, and the buttons Play day N, Upgrades, Cards.

const SPECIAL_MARK = { delivery: '📦', slingshot: '🎯', blackout: '🕯', supplies: '🧰' };

// what is shown of a day in more than one place
const DayInfo = {
  // the best stars of a day on any level, and the hardest level it was won on
  best(day) {
    const s = Prefs.progress.stars;
    let stars = 0, level = null;
    for (const l of Prefs.levels) { const n = (s[l] && s[l][day]) || 0; if (n > 0) level = l; stars = Math.max(stars, n); }
    return { stars, level };
  },
  // the Upgrades were never opened and there are stars for them: the button jumps until they are, once in a campaign
  push: () => { const p = Prefs.progress; return !p.hints.board && Progress.nextDay(p) >= UPGRADES_DAY && Progress.starsFree(p) > 1; },
  def: (day) => DAYS[day],
  medal: (level) => (level ? '<span class="medal ' + level + '" title="' + { easy: tr('Won on Easy'), medium: tr('Won on Medium'), hard: tr('Won on Hard') }[level] + '"></span>' : '')
};

const CalendarScreen = makeScreen('calendar', {
  html() {
    const p = Prefs.progress, next = Progress.nextDay(p), pct = Math.round(Progress.vaccine(p) * 100), done = next > 30;
    let cells = '';
    for (let i = 0; i < 7; i++) cells += '<div class="wd">' + I18N.weekday(i) + '</div>';
    for (let day = 1; day <= 30; day++) {
      const d = DayInfo.def(day), b = DayInfo.best(day), open = Progress.isOpen(p, day);
      const mark = d.boss ? Dom.art(d.boss, 1.9, 'mark') : d.special ? '<span class="mark sp">' + SPECIAL_MARK[d.special] + '</span>' : '';
      cells += '<button type="button" class="day' + (day === next ? ' next' : '') + (open ? '' : ' shut') + (b.stars ? ' won' : '') + (d.boss ? ' boss' : '') + (d.special ? ' special' : '') + '" data-act="day" data-arg="' + day + '">' +
        '<b class="num">' + day + '</b>' + mark + (b.stars ? Dom.stars(b.stars) + DayInfo.medal(b.level) : '') + '</button>';
    }
    // the empty end of the sheet: all the stars, and what the medals mean once there is one
    const levels = [['easy', tr('Easy')], ['medium', tr('Medium')], ['hard', tr('Hard')]];
    if (next > 1) cells += '<div class="legend"><span class="total">★ ' + Progress.starsTotal(p) + ' / 90</span>' + levels.map(([l, n]) => '<span>' + DayInfo.medal(l) + n + '</span>').join('') + '</div>';
    const free = Progress.starsFree(p), nd = !done && DayInfo.def(next);
    return '<div class="topBar">' + Dom.btn('back', '←', { cls: 'soft icon', title: tr('Start screen') }) +
        '<div class="vaccine"><div class="tube"><div class="juice" style="width:' + pct + '%"></div><span class="tubeText">' +
          tr('The vaccine: {pct} % ready', { pct }) + '</span></div>' + Dom.art('vaccine', 2.2) + '</div>' +
        '<span class="daysLeft">' + (done ? tr('Ready!') : tr('{n} day to go|{n} days to go', { n: 31 - next })) + '</span></div>' +
      '<div class="calBody"><div class="sheet"><div class="rings"></div><div class="grid">' + cells + '</div></div>' +
      '<div class="calSide">' +
        (done ? '<div class="note yellow nextNote"><b>' + tr('All 30 days!') + '</b><p>' + tr('Tap a day to play it again for more stars.') + '</p></div>'
          : '<div class="note yellow nextNote"><b>' + tr('Day {day}', { day: next }) + '</b><p>' + Dom.text(nd.name) + '</p></div>' + Dom.btn('play', tr('Play day {day}', { day: next }), { cls: 'go big', def: true, arg: next })) +
        (next > 2 ? Dom.btn('upgrades', tr('Upgrades') + (free > 0 ? ' <span class="badge">★ ' + free + '</span>' + (DayInfo.push() ? '<small>' + tr('Stars buy stronger stones, walls and teachers') + '</small>' : '') : ''), { cls: 'blue' + (DayInfo.push() ? ' push' : '') }) : '') +
        (next > 1 ? Dom.btn('cards', tr('Cards'), { cls: 'soft' }) : '') +
      '</div></div>';
  },
  acts: {
    back() { Flow.toStart(); },
    play(b) { Flow.toBriefing(+b.dataset.arg); },
    day(b) {
      const day = +b.dataset.arg;
      if (Progress.isOpen(Prefs.progress, day)) { Flow.toBriefing(day); return; }
      Notify.refuse(tr('Win day {day} first', { day: Progress.nextDay(Prefs.progress) }));
      const n = CalendarScreen.root.querySelector('.day.next');
      if (n) { n.classList.remove('jump'); void n.offsetWidth; n.classList.add('jump'); }
    },
    upgrades() { Flow.open('upgrades', { from: 'calendar' }); },
    cards() { Flow.open('cards', { from: 'calendar' }); }
  },
  back: 'back'
});
