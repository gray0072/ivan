'use strict';

// Vesper Drive — the radio on the screen: the line with the name of a new song, the switch on the title, the row in the settings. B turns to the next
// station, N to the next song. The radio itself: core/tuner.js, the songs: data/radio.js. (Dialog.radio is something else: people who call the player.)

const RadioUI = (() => {
  let timer = 0;
  const line = () => document.getElementById('tune');
  function show(html) { const n = line(); if (!n) return; n.innerHTML = Glyph.svg('note', 18) + html; n.hidden = false; clearTimeout(timer); timer = setTimeout(() => { n.hidden = true; }, 6000); if (UI.name === 'settings' || UI.name === 'title') UI.refresh(true); }
  const who = (s) => '<b>' + UI.esc(s.title) + '</b> <span>' + UI.esc(s.by) + '</span>';
  Events.on('song', (e) => show(who(e.song)));
  Events.on('noSignal', () => { show('<span>' + tr('No signal: the music of the game plays on') + '</span>'); });
  const link = (url, text) => '<a href="' + UI.esc(url) + '" target="_blank" rel="noopener noreferrer">' + UI.esc(text) + '</a>';
  return {
    turn() { if (Save.data.music !== 'on') Audio.setMusic(true); Tuner.turn(); show('<b>' + UI.esc(tr(Tuner.station.name)) + '</b> <span>' + tr(Tuner.station.text) + '</span>'); },
    next() { const own = !Tuner.station.songs.length; if (own) this.turn(); else Tuner.next(); },
    // the button of the title
    button: () => UI.btn('radio', '<i class="word">' + tr('Radio') + ' </i><b class="state">' + UI.esc(tr(Tuner.station.name)) + '</b>', { cls: 'toggle', glyph: 'note', title: tr('Radio') + ': ' + tr(Tuner.station.name) }),
    // the control and the words of the settings
    control: () => UI.seg('radioTo', STATIONS.map((s) => [s.id, tr(s.name)]), Tuner.station.id, tr('Radio')) + (Tuner.station.songs.length ? UI.btn('songNext', tr('Next song'), { glyph: 'play' }) : ''),
    note() {
      const s = Tuner.song, st = Tuner.station; if (!st.songs.length) return tr(st.text);
      return tr(st.text) + '. ' + (s ? link(s.page, s.title + ' · ' + s.by) + ', ' + link(s.terms, s.licence) : Tuner.lost ? tr('No signal: the music of the game plays on') : tr('The songs come over the internet, 1 to 10 MB each'));
    }
  };
})();
