'use strict';

// Vesper Drive — the words of the car radio in Russian and Swedish; English is the key. They go into the tables of the languages.

const RADIO_TEXT = {
  ru: {
    'Radio': 'Радио',
    'Vesper FM': 'Веспер FM',
    'Night Drive': 'Ночная езда',
    'Red Line': 'Красная зона',
    'The music of the game itself, without the internet': 'Своя музыка игры, без интернета',
    'Drum and bass': 'Драм-н-бейс',
    'Fast techno': 'Быстрое техно',
    'Next song': 'Другая песня',
    'The songs come over the internet, 1 to 10 MB each': 'Песни идут из интернета, по 1–10 МБ каждая',
    'No signal: the music of the game plays on': 'Нет сигнала: играет музыка игры',
    'Radio: station, song': 'Радио: станция, песня'
  },
  sv: {
    'Radio': 'Radio',
    'Vesper FM': 'Vesper FM',
    'Night Drive': 'Nattkörning',
    'Red Line': 'Röda linjen',
    'The music of the game itself, without the internet': 'Spelets egen musik, utan internet',
    'Drum and bass': 'Drum and bass',
    'Fast techno': 'Snabb techno',
    'Next song': 'Nästa låt',
    'The songs come over the internet, 1 to 10 MB each': 'Låtarna kommer via internet, 1–10 MB var',
    'No signal: the music of the game plays on': 'Ingen signal: spelets egen musik fortsätter',
    'Radio: station, song': 'Radio: station, låt'
  }
};
if (typeof TEXT_RU !== 'undefined') for (const k in RADIO_TEXT.ru) if (!(k in TEXT_RU)) TEXT_RU[k] = RADIO_TEXT.ru[k];
if (typeof TEXT_SV !== 'undefined') for (const k in RADIO_TEXT.sv) if (!(k in TEXT_SV)) TEXT_SV[k] = RADIO_TEXT.sv[k];
