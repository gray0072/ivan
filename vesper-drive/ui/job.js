'use strict';

// Vesper Drive — the card of a job, where it is taken: what to bring or to try, how far, how long, what it pays. data: { id } (its number of the day).

(() => {
  UI.define('job', {
    html({ id }) {
      const j = Career.jobs(Save.data)[id], I = Trips.jobInfo(j), b = j.car && Build.default(j.car), facts = [];
      if (I.length) facts.push(['map', Words.dist(I.length)]); if (I.time) facts.push(['clock', UI.time(I.time, 0)]); if (j.kind === 'clean') facts.push(['hand', tr('knocks forgiven: {n}', { n: j.hits })]);
      return '<div class="panel jobPanel"><div class="bar"><h2>' + Glyph.svg('box', 24) + tr(JOB_KINDS[j.kind].name) + '</h2><span class="grow"></span>' + UI.credits(j.pay) + '</div><div class="scroll">' + (b ? CarArt.html(b) : '') + '<p class="lead">' + esc(Words.say(Career.jobText(j))) + '</p><div class="facts">' + facts.map(([g, t]) => '<span class="chip">' + Glyph.svg(g, 18) + '<b>' + t + '</b></span>').join('') + '</div>' + (b ? '<p class="note">' + tr('You drive the shop\'s car. Yours is brought to you at the end.') + '</p>' : '') + '</div><div class="foot">' + UI.btn('close', tr('Not now')) + '<span class="grow"></span>' + UI.btn('take', tr('Take the job'), { cls: 'go big', def: true, glyph: 'play' }) + '</div></div>';
    },
    after: (root) => CarArt.fill(root),
    acts: { take() { const j = Career.jobs(Save.data)[UI.data.id]; Trips.take(j); Flow.drive(); } },
    back: () => Flow.drive()
  });
})();
