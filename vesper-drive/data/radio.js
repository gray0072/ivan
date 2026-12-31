'use strict';

// Vesper Drive — the stations of the car radio. The songs are not part of the game: they are free music by other people and are played straight from
// the place where it was put (core/tuner.js), only after the player has chosen a station. by, page and licence are shown with every song.
//   loud: dB of the song (mean power), measured once; the tuner brings all of them to the same loudness
// A song that is gone is left out by the tuner; the check: tools/radio-check.js.

const STATIONS = (() => {
  const by = 'https://creativecommons.org/licenses/by/4.0/', free = 'https://creativecommons.org/publicdomain/zero/1.0/';
  const album = (n, title, loud) => ({ title, by: 'Of Far Different Nature', loud, licence: 'CC BY 4.0', terms: by, page: 'https://archive.org/details/another-step-back',
    url: 'https://archive.org/download/another-step-back/' + encodeURIComponent('Of Far Different Nature - Another Step Back - 0' + n + ' - ' + title + '.mp3') });
  const art = (title, who, page, file, loud) => ({ title, by: who, loud, licence: 'CC0', terms: free, page: 'https://opengameart.org/content/' + page, url: 'https://opengameart.org/sites/default/files/' + file });
  return [
    { id: 'own', name: 'Vesper FM', text: 'The music of the game itself, without the internet', songs: [] },
    { id: 'night', name: 'Night Drive', text: 'Drum and bass', songs: [
      album(1, 'Rush', -9.5), album(2, 'Crypt', -7.7), album(3, 'Another Step Back', -8.6), album(4, 'Ritual', -9.8),
      { ...art('1 Minute DnB', 'Of Far Different Nature', '1-minute-dnb', 'Of%20Far%20Different%20Nature%20-%201%20Minute%20DnB%20%28CC-BY%29_0.mp3', -9.2), licence: 'CC BY 4.0', terms: by }
    ] },
    { id: 'race', name: 'Red Line', text: 'Fast techno', songs: [
      art('Hyper Ultra Racing', 'cynicmusic', 'hyper-ultra-racing', 'AugustUltraAmbience.mp3', -11.3), art('City on Speed', 'section31', 'city-on-speed', 'audio_preview/S31-City%20on%20Speed_0.ogg.mp3', -6.7),
      art('Darkness Road', 'MintoDog', 'darkness-roadremeke', 'audio_preview/darkness_road_bpm165_0.ogg.mp3', -12.5), art('Darkness Road Climax', 'MintoDog', 'darkness-roadremeke', 'audio_preview/darkness_road_climax_bpm180_0.ogg.mp3', -12.3),
      art('Donuordame', 'Sudocolon', 'donuordame', 'Donuordame_0.mp3', -12)
    ] }
  ];
})();
const TUNER = { loud: -21, wait: 15, again: 60, misses: 3 };      // dB of a song in the game; s until a song that does not come is left out; s until the next try without a signal; songs in a row that make "no signal"
