'use strict';

// Sky Hub — the airlines, real ones (SPEC.md › Рынок, авиакомпании, рейсы): each country's national and regional
// airlines, the European network carriers, the low-cost airlines, the charters and tour operators, the long-haul
// carriers, cargo and business aviation. Their liveries are simplified drawings made for the game (art/emblems.js,
// render/aircraft.js), never copied logos; their tempers come from their real, public business model (how hard they
// bargain over airport charges, how short their turnarounds are, how much punctuality matters to them) — never from
// anything a real company did wrong. The game is a free non-commercial fan game, not affiliated with any of them.
// Read by sim/ (airlines, market, schedule, flights, meters), the Airlines screen and render/ (the liveries).
//
// AIRLINE_KINDS[kind]: the defaults of a kind —
//   name, seg (the market segment its passengers come from: dom, intl, lcc, charter; null for cargo and business),
//   offer [min, max] flights a day it asks for when it comes, max (flights a day it grows to at most), temper,
//   bridges (it wants jet bridges: long-haul), share (× its weight among the offers).
// AIRLINES[id]:
//   name     the name as shown (never translated)
//   code     the flight number's prefix (IATA, or ICAO for business aviation)
//   kind     national, regional, network, lcc, charter, longhaul, cargo, business
//   home     its home country (contracts § 1), or null for a foreign one. At home a national, regional or low-cost
//            airline flies domestic flights (no passport control); every flight of a foreign airline is international,
//            and so are a home airline's with `intlHome` (a charter airline flying abroad, a long-haul arm)
//   homes    (session 4) more home countries than `home` (SAS: Sweden and Norway)
//   countries 'all' or the countries it flies to in the game
//   types    the aircraft it flies here, in its order of preference: it brings the first one the airport can take
//   temper   its own values over the kind's: patience (how long it stays unhappy before it cuts flights), charges (how much a charge
//            level hurts its mood), punctual (how much a delay caused by the airport hurts), contact (wants a stand at
//            the terminal), turn (its own turnaround in minutes, a low-cost airline's quick turn)
//   livery   contracts § 6: { top, belly, line, line2?, tail, titles, emblem, nose?, engine? }
//   src / check  where it comes from, and what is still to be checked

const AIRLINE_KINDS = {
  national: { name: 'National airline', seg: 'dom', offer: [3, 4], max: 150, share: 3,
    temper: { patience: 1, charges: 1, punctual: 1.2, contact: true } },
  regional: { name: 'Regional airline', seg: 'dom', offer: [2, 3], max: 60, share: 2,
    temper: { patience: 1.3, charges: 1.1, punctual: 1, contact: false } },
  network: { name: 'Network carrier', seg: 'intl', offer: [1, 2], max: 25, share: 2,
    temper: { patience: 1, charges: 1, punctual: 1.3, contact: true } },
  lcc: { name: 'Low-cost airline', seg: 'lcc', offer: [2, 3], max: 120, share: 2,
    temper: { patience: 0.7, charges: 1.6, punctual: 1.2, contact: false, turn: 25 } },
  charter: { name: 'Charter airline', seg: 'charter', offer: [1, 2], max: 40, share: 1.5,
    temper: { patience: 1.2, charges: 1.3, punctual: 0.8, contact: false } },
  longhaul: { name: 'Long-haul carrier', seg: 'intl', offer: [1, 1], max: 6, share: 1, bridges: true,
    temper: { patience: 1, charges: 0.8, punctual: 1.4, contact: true } },
  cargo: { name: 'Cargo airline', seg: null, offer: [1, 1], max: 6, share: 0.5,
    temper: { patience: 1.3, charges: 1, punctual: 0.8, contact: false } },
  business: { name: 'Business aviation', seg: null, offer: [1, 1], max: 6, share: 0.5,
    temper: { patience: 1.5, charges: 0.5, punctual: 1, contact: false } }
};

const AIRLINES = {
  // ---------- Sweden ----------
  sas: { name: 'SAS', code: 'SK', kind: 'national', home: 'se', homes: ['se', 'no'], countries: 'all', types: ['a320', 'e190', 'atr72', 'a321'],
    livery: { top: '#f6f7f8', belly: '#d3dbe6', line: '#f6f7f8', tail: '#0d1f5c', engine: '#0d1f5c', titles: 'SAS', emblem: ['text', 'SAS', '#ffffff'] },
    src: 'flysas.com: Scandinavia\'s network airline, hubs Copenhagen, Oslo and Stockholm; A320neo family, E195 and ATR 72 on regional routes',
    check: 'SAS is drawn as Sweden\'s national airline; it is Norway\'s and Denmark\'s too (in Norway it is a second home airline)' },
  bra: { name: 'BRA Braathens Regional Airlines', code: 'TF', kind: 'regional', home: 'se', countries: ['se'], types: ['atr72'],
    livery: { top: '#f6f7f8', belly: '#e1e4e8', line: '#f6f7f8', tail: '#1c2541', titles: 'BRA', emblem: ['text', 'BRA', '#ffffff', 'plain'] },
    src: 'en.wikipedia BRA Braathens Regional Airlines: Swedish domestic airline flying ATR 72-600s', check: 'its colours (drawn as white with a dark blue fin)' },
  novair: { name: 'Novair', code: 'N9', kind: 'charter', home: 'se', intlHome: true, countries: ['se', 'es', 'gr'], types: ['a321'],
    livery: { top: '#f7f7f7', belly: '#e6e8ea', line: '#f7f7f7', tail: '#123e7c', titles: 'novair', emblem: ['text', 'N', '#ffffff', 'lower'] },
    src: 'en.wikipedia Novair: Swedish charter airline flying for Apollo, A321neo', check: 'its colours' },
  // ---------- Norway ----------
  norwegian: { name: 'Norwegian', code: 'DY', kind: 'lcc', home: 'no', countries: 'all', types: ['b738', 'b38m'],
    temper: { patience: 0.9, charges: 1.3, turn: 30 },
    livery: { top: '#f7f7f7', belly: '#e3e5e7', line: '#f7f7f7', tail: '#d81939', nose: '#d81939', titles: 'norwegian', emblem: ['hero', '#f1dfcf', '#d81939'] },
    src: 'en.wikipedia Norwegian Air Shuttle: low-cost airline, Boeing 737-800 and MAX 8, the "tail fin heroes"',
    check: 'flies domestic routes in Sweden, Finland and Spain too: here it counts as a home low-cost airline only in Norway' },
  wideroe: { name: 'Widerøe', code: 'WF', kind: 'regional', home: 'no', countries: ['no'], types: ['dh8d', 'e190'],
    livery: { top: '#f7f8f8', belly: '#e1e6e8', line: '#1f8a8a', line2: '#9fd3d0', tail: '#1c5c74', titles: 'WIDERØE', emblem: ['bands', ['#ffffff', '#62c0c8']] },
    src: 'en.wikipedia Widerøe: Norway\'s regional airline, Dash 8 and E190-E2 on short mountain and coastal runways', check: '' },
  // ---------- Finland ----------
  finnair: { name: 'Finnair', code: 'AY', kind: 'national', home: 'fi', countries: 'all', types: ['a320', 'atr72', 'a321'],
    livery: { top: '#f7f8f9', belly: '#e6e9ec', line: '#f7f8f9', tail: '#f7f8f9', titles: 'FINNAIR', emblem: ['text', 'F', '#0b1560', 'plain'] },
    src: 'finnair.com: A320 family in Europe, ATR 72s flown by Norra on domestic routes', check: '' },
  finnairLong: { name: 'Finnair', code: 'AY', kind: 'longhaul', home: 'fi', intlHome: true, countries: ['fi'], types: ['a359', 'a330'],
    livery: { top: '#f7f8f9', belly: '#e6e9ec', line: '#f7f8f9', tail: '#f7f8f9', titles: 'FINNAIR', emblem: ['text', 'F', '#0b1560', 'plain'] },
    src: 'finnair.com: A350-900 and A330 to Asia and America from Helsinki (the shortest way to East Asia)', check: '' },
  norra: { name: 'Norra', code: 'N7', kind: 'regional', home: 'fi', countries: ['fi'], types: ['atr72', 'e190'],
    livery: { top: '#f7f8f9', belly: '#e6e9ec', line: '#f7f8f9', tail: '#f7f8f9', titles: 'FINNAIR', emblem: ['text', 'F', '#0b1560', 'plain'] },
    src: 'en.wikipedia Nordic Regional Airlines: flies ATR 72s and E190s for Finnair, in Finnair\'s colours', check: '' },
  // ---------- Iceland ----------
  icelandair: { name: 'Icelandair', code: 'FI', kind: 'national', home: 'is', intlHome: true, countries: 'all', types: ['b38m', 'a321'],
    temper: { charges: 0.9 },
    livery: { top: '#f5f6f7', belly: '#11335f', line: '#f0b323', tail: '#11335f', titles: 'ICELANDAIR', emblem: ['swoosh', '#f0b323'] },
    src: 'icelandair.com: a hub at Keflavík joining Europe and North America; 737 MAX and A321LR', check: 'its new A321LRs and the 757s it still flies' },
  icelandairDom: { name: 'Icelandair', code: 'FI', kind: 'regional', home: 'is', countries: ['is'], types: ['dh8d'],
    livery: { top: '#f5f6f7', belly: '#11335f', line: '#f0b323', tail: '#11335f', titles: 'ICELANDAIR', emblem: ['swoosh', '#f0b323'] },
    src: 'icelandair.com: domestic flights (formerly Air Iceland Connect) with Dash 8-400s', check: 'domestic flights leave from Reykjavík\'s city airport' },
  // ---------- Spain ----------
  iberia: { name: 'Iberia', code: 'IB', kind: 'national', home: 'es', countries: 'all', types: ['a320', 'a321'],
    livery: { top: '#f7f7f7', belly: '#e9e9e9', line: '#f7f7f7', tail: '#d7192d', titles: 'IBERIA', emblem: ['bands', ['#f9b000', '#f47a20']] },
    src: 'iberia.com: Spain\'s network airline from Madrid, A320 family in Europe', check: 'which of the six countries Iberia flies to' },
  iberiaLong: { name: 'Iberia', code: 'IB', kind: 'longhaul', home: 'es', intlHome: true, countries: ['es'], types: ['a359', 'a330'],
    livery: { top: '#f7f7f7', belly: '#e9e9e9', line: '#f7f7f7', tail: '#d7192d', titles: 'IBERIA', emblem: ['bands', ['#f9b000', '#f47a20']] },
    src: 'iberia.com: A350 and A330 to Latin America from Madrid', check: '' },
  airEuropa: { name: 'Air Europa', code: 'UX', kind: 'network', home: 'es', countries: ['es'], types: ['b738', 'b789'],
    livery: { top: '#f7f8f9', belly: '#e4e8ee', line: '#f7f8f9', tail: '#0b2a5b', titles: 'AirEuropa', emblem: ['text', 'AE', '#ffffff', 'plain'] },
    src: 'en.wikipedia Air Europa: Spanish airline, 737-800 in Europe, 787 across the Atlantic', check: 'its colours' },
  vueling: { name: 'Vueling', code: 'VY', kind: 'lcc', home: 'es', countries: 'all', types: ['a320', 'a321'],
    temper: { patience: 0.8, charges: 1.4 },
    livery: { top: '#f8f8f8', belly: '#8d8f91', line: '#ffcc00', tail: '#ffcc00', titles: 'vueling', emblem: ['text', 'V', '#585a5c', 'plain'] },
    src: 'en.wikipedia Vueling: Spanish low-cost airline from Barcelona, A320 family', check: '' },
  volotea: { name: 'Volotea', code: 'V7', kind: 'lcc', home: 'es', countries: ['es', 'gr'], types: ['a320'],
    livery: { top: '#f7f8fa', belly: '#e4e8ee', line: '#f7f8fa', tail: '#1d2a5b', titles: 'volotea', emblem: ['text', 'V', '#ffffff', 'lower'] },
    src: 'en.wikipedia Volotea: low-cost airline joining small and mid-size European cities, A319 and A320', check: 'its colours; its home is drawn as Spain' },
  airNostrum: { name: 'Air Nostrum', code: 'YW', kind: 'regional', home: 'es', countries: ['es'], types: ['atr72', 'e190'],
    livery: { top: '#f7f7f7', belly: '#e9e9e9', line: '#f7f7f7', tail: '#d7192d', titles: 'IBERIA REGIONAL', emblem: ['bands', ['#f9b000', '#f47a20']] },
    src: 'en.wikipedia Air Nostrum: flies Iberia Regional, ATR 72 and CRJ', check: 'it flies CRJ1000s, not E190s: the game has no CRJ' },
  binter: { name: 'Binter', code: 'NT', kind: 'regional', home: 'es', countries: ['es'], types: ['atr72'],
    livery: { top: '#f7f8f8', belly: '#e6e9ea', line: '#f7f8f8', tail: '#2e9c3a', titles: 'BINTER', emblem: ['bands', ['#f5c400', '#1f6fb5']] },
    src: 'en.wikipedia Binter Canarias: the Canary Islands\' regional airline, ATR 72s', check: 'its colours; it flies mostly in the Canaries' },
  // ---------- Greece ----------
  aegean: { name: 'Aegean', code: 'A3', kind: 'national', home: 'gr', countries: 'all', types: ['a320', 'a321'],
    livery: { top: '#f7f8fa', belly: '#e4e8ee', line: '#f7f8fa', tail: '#0b2e6f', titles: 'AEGEAN', emblem: ['bird', '#7fb8ea'] },
    src: 'aegeanair.com: Greece\'s largest airline, A320neo family from Athens', check: 'which Nordic routes it flies (summer)' },
  olympic: { name: 'Olympic Air', code: 'OA', kind: 'regional', home: 'gr', countries: ['gr'], types: ['dh8d', 'atr72'],
    livery: { top: '#f7f8fa', belly: '#e4e8ee', line: '#f7f8fa', tail: '#0d4a9e', titles: 'OLYMPIC', emblem: ['bands', ['#f2c200', '#ffffff']] },
    src: 'en.wikipedia Olympic Air: Aegean\'s regional arm to the Greek islands, Dash 8 and ATR 72', check: 'its colours' },
  skyExpress: { name: 'Sky Express', code: 'GQ', kind: 'regional', home: 'gr', countries: ['gr'], types: ['atr72', 'a320'],
    livery: { top: '#f7f8fa', belly: '#e4e8ee', line: '#f7f8fa', tail: '#1b2a6b', titles: 'SKY express', emblem: ['text', 'S', '#ffffff', 'lower'] },
    src: 'en.wikipedia Sky Express: Greek airline, ATR 72s to the islands and A320neos', check: 'its colours' },
  // ---------- European network carriers ----------
  lufthansa: { name: 'Lufthansa', code: 'LH', kind: 'network', home: null, countries: 'all', types: ['a320', 'a321'],
    livery: { top: '#f8f8f8', belly: '#eceff2', line: '#f8f8f8', tail: '#0a1d3f', engine: '#0a1d3f', titles: 'Lufthansa', emblem: ['ring', '#ffffff'] },
    src: 'lufthansa.com: from Frankfurt and Munich, A320 family in Europe', check: '' },
  ba: { name: 'British Airways', code: 'BA', kind: 'network', home: null, countries: 'all', types: ['a320', 'a321'],
    livery: { top: '#f7f8fa', belly: '#1b2a5c', line: '#c8102e', tail: '#f7f8fa', titles: 'BRITISH AIRWAYS', emblem: ['bands', ['#c8102e', '#1b2a5c']] },
    src: 'britishairways.com: from London, A320 family in Europe', check: 'the fin\'s flag is drawn as two bands' },
  airFrance: { name: 'Air France', code: 'AF', kind: 'network', home: null, countries: 'all', types: ['a220', 'a320'],
    livery: { top: '#f8f8f8', belly: '#eceff2', line: '#f8f8f8', tail: '#f8f8f8', titles: 'AIRFRANCE', emblem: ['bands', ['#002157', '#e2001a']] },
    src: 'airfrance.com: from Paris, A220 and A320 family in Europe', check: '' },
  klm: { name: 'KLM', code: 'KL', kind: 'network', home: null, countries: 'all', types: ['e190', 'b738'],
    livery: { top: '#00a1de', belly: '#f4f6f8', line: '#00a1de', tail: '#00a1de', titles: 'KLM', emblem: ['text', 'KLM', '#ffffff', 'plain'] },
    src: 'klm.com: from Amsterdam, Embraers (KLM Cityhopper) and 737s in Europe', check: '' },
  swiss: { name: 'Swiss', code: 'LX', kind: 'network', home: null, countries: 'all', types: ['a220', 'a320'],
    livery: { top: '#f8f8f8', belly: '#eceff2', line: '#f8f8f8', tail: '#d52b1e', titles: 'SWISS', emblem: ['text', 'SWISS', '#ffffff', 'plain'] },
    src: 'swiss.com: from Zurich, A220 and A320 family', check: 'the fin\'s cross is drawn as the name' },
  airBaltic: { name: 'airBaltic', code: 'BT', kind: 'network', home: null, countries: 'all', types: ['a220'],
    livery: { top: '#f8f8f8', belly: '#e6e9ea', line: '#f8f8f8', tail: '#c4d600', titles: 'airBaltic', emblem: ['text', 'B', '#ffffff', 'plain'] },
    src: 'en.wikipedia airBaltic: from Riga, an all-A220-300 fleet', check: '' },
  turkish: { name: 'Turkish Airlines', code: 'TK', kind: 'network', home: null, countries: 'all', types: ['a321', 'a330'],
    livery: { top: '#f8f8f8', belly: '#e9ecef', line: '#f8f8f8', tail: '#c8102e', titles: 'TURKISH AIRLINES', emblem: ['circle', '#ffffff', 'TK', '#c8102e'] },
    src: 'turkishairlines.com: from Istanbul, A321neo and A330 to Europe', check: '' },
  // ---------- low-cost airlines ----------
  ryanair: { name: 'Ryanair', code: 'FR', kind: 'lcc', home: null, countries: ['se', 'fi', 'es', 'gr'], types: ['b38m', 'b738'],
    temper: { patience: 0.6, charges: 1.8, turn: 25 },
    livery: { top: '#f7f8fa', belly: '#073590', line: '#f1c933', tail: '#073590', titles: 'RYANAIR', emblem: ['harp', '#f1c933'] },
    src: 'en.wikipedia Ryanair: 25-minute turnarounds, an all-737 fleet, airports chosen for low charges (its public model)',
    check: 'the Nordic airports it flies to now' },
  easyjet: { name: 'easyJet', code: 'U2', kind: 'lcc', home: null, countries: ['se', 'is', 'es', 'gr'], types: ['a320'],
    temper: { charges: 1.4, turn: 30 },
    livery: { top: '#f8f8f8', belly: '#ff6600', line: '#f8f8f8', tail: '#ff6600', titles: 'easyJet', emblem: ['text', 'easyJet', '#ffffff', 'lower'] },
    src: 'en.wikipedia easyJet: low-cost airline to main airports, A320 family', check: 'the Nordic airports it flies to now' },
  wizz: { name: 'Wizz Air', code: 'W6', kind: 'lcc', home: null, countries: 'all', types: ['a320', 'a321'],
    temper: { charges: 1.6, turn: 30 },
    livery: { top: '#f8f8f8', belly: '#c6007e', line: '#f8f8f8', tail: '#c6007e', engine: '#2a1a5e', titles: 'WIZZ', emblem: ['text', 'W', '#ffffff', 'plain'] },
    src: 'en.wikipedia Wizz Air: low-cost airline from central and eastern Europe, A320neo and A321neo', check: '' },
  eurowings: { name: 'Eurowings', code: 'EW', kind: 'lcc', home: null, countries: 'all', types: ['a320'],
    temper: { charges: 1.3, turn: 30 },
    livery: { top: '#f8f8f8', belly: '#e6e9ea', line: '#f8f8f8', tail: '#a3195b', titles: 'eurowings', emblem: ['text', 'W', '#ffffff', 'plain'] },
    src: 'en.wikipedia Eurowings: the Lufthansa Group\'s low-cost airline, A320 family', check: 'its Nordic routes' },
  transavia: { name: 'Transavia', code: 'HV', kind: 'lcc', home: null, countries: ['se', 'no', 'es', 'gr'], types: ['b738'],
    temper: { charges: 1.3, turn: 30 },
    livery: { top: '#f8f8f8', belly: '#e6e9ea', line: '#f8f8f8', tail: '#00d66c', titles: 'transavia', emblem: ['text', 't', '#ffffff', 'lower'] },
    src: 'en.wikipedia Transavia: the Air France–KLM low-cost airline, 737-800s', check: 'its Nordic routes' },
  // ---------- charters and tour operators ----------
  tui: { name: 'TUI', code: 'BY', kind: 'charter', home: null, countries: 'all', types: ['b38m', 'b789'],
    livery: { top: '#f8f9fa', belly: '#7cc3ea', line: '#f8f9fa', tail: '#0a2d64', titles: 'TUI', emblem: ['text', 'tui', '#e2001a', 'lower'] },
    src: 'en.wikipedia TUI Airways and TUI fly Nordic: tour operator airlines, 737 MAX 8 and 787-9', check: 'TUI fly Nordic flies from the Nordic countries' },
  sunclass: { name: 'Sunclass Airlines', code: 'DK', kind: 'charter', home: null, countries: ['se', 'no', 'fi', 'es', 'gr'], types: ['a321', 'a330'],
    livery: { top: '#f8f8f8', belly: '#e9ecef', line: '#f8f8f8', tail: '#ffffff', titles: 'SUNCLASS', emblem: ['circle', '#f6a800', 'S', '#ffffff'] },
    src: 'en.wikipedia Sunclass Airlines: Scandinavian charter airline (Ving, Spies), A321 and A330', check: 'its colours' },
  jet2: { name: 'Jet2', code: 'LS', kind: 'charter', home: null, countries: ['es', 'gr'], types: ['b738', 'a321'],
    livery: { top: '#f8f8f8', belly: '#e9ecef', line: '#d71920', tail: '#d71920', titles: 'Jet2.com', emblem: ['text', 'Jet2', '#ffffff', 'plain'] },
    src: 'en.wikipedia Jet2.com: British leisure airline and tour operator, 737-800 and A321neo', check: '' },
  condor: { name: 'Condor', code: 'DE', kind: 'charter', home: null, countries: 'all', types: ['a321', 'a330'],
    livery: { top: '#f8f8f8', belly: '#e9ecef', line: '#f8f8f8', tail: '#ffd400', titles: 'Condor', emblem: ['bands', ['#e4002b', '#ffffff']] },
    src: 'en.wikipedia Condor: German leisure airline, striped fins (2022), A321neo and A330', check: 'its Nordic routes (Lapland in winter)' },
  // ---------- long-haul carriers ----------
  emirates: { name: 'Emirates', code: 'EK', kind: 'longhaul', home: null, countries: ['se', 'no', 'es', 'gr'], types: ['b77w', 'a388'],
    livery: { top: '#f8f8f7', belly: '#ebe9e5', line: '#f8f8f7', tail: '#f8f8f7', titles: 'Emirates', emblem: ['flag', 'ae'] },
    src: 'emirates.com: from Dubai, 777-300ER and A380', check: '' },
  qatar: { name: 'Qatar Airways', code: 'QR', kind: 'longhaul', home: null, countries: 'all', types: ['a359', 'b789', 'b77w'],
    livery: { top: '#eeedeb', belly: '#d8d4cf', line: '#eeedeb', tail: '#5c0632', titles: 'QATAR', emblem: ['oryx', '#ffffff'] },
    src: 'qatarairways.com: from Doha, A350, 787 and 777', check: 'Reykjavík is not on its map: the game lets it come' },
  singapore: { name: 'Singapore Airlines', code: 'SQ', kind: 'longhaul', home: null, countries: ['es', 'se'], types: ['a359'],
    livery: { top: '#f8f8f8', belly: '#e9ecef', line: '#1a3a6c', line2: '#f2a900', tail: '#1a3a6c', titles: 'SINGAPORE AIRLINES', emblem: ['bird', '#f2a900'] },
    src: 'singaporeair.com: from Singapore, A350-900 to Barcelona', check: 'its Stockholm route' },
  delta: { name: 'Delta', code: 'DL', kind: 'longhaul', home: null, countries: ['se', 'no', 'is', 'es', 'gr'], types: ['a330', 'b789'],
    livery: { top: '#f8f8f8', belly: '#1d2f5e', line: '#f8f8f8', tail: '#1d2f5e', titles: 'DELTA', emblem: ['bands', ['#c8102e', '#ffffff']] },
    src: 'delta.com: from New York and Atlanta, A330s to Europe (seasonal to the north)', check: 'it flies no 787: the game lets it' },
  united: { name: 'United', code: 'UA', kind: 'longhaul', home: null, countries: ['se', 'is', 'es', 'gr'], types: ['b789'],
    livery: { top: '#f8f8f8', belly: '#0033a0', line: '#f8f8f8', tail: '#0033a0', titles: 'UNITED', emblem: ['text', 'U', '#ffffff', 'plain'] },
    src: 'united.com: from Newark and Chicago, 787-9s to Europe', check: '' },
  jal: { name: 'Japan Airlines', code: 'JL', kind: 'longhaul', home: null, countries: ['fi'], types: ['b789'],
    livery: { top: '#f8f8f8', belly: '#e9ecef', line: '#f8f8f8', tail: '#f8f8f8', titles: 'JAPAN AIRLINES', emblem: ['bird', '#d71921'] },
    src: 'jal.com: Tokyo–Helsinki with a 787', check: '' },
  // ---------- cargo ----------
  cargolux: { name: 'Cargolux', code: 'CV', kind: 'cargo', home: null, countries: 'all', types: ['b748f'],
    livery: { top: '#f4f5f6', belly: '#c9ced3', line: '#e30613', line2: '#1e3a7b', tail: '#1e3a7b', titles: 'CARGOLUX', emblem: ['text', 'CV', '#ffffff', 'plain'] },
    src: 'en.wikipedia Cargolux: Luxembourg\'s cargo airline, one of the largest 747-8F fleets', check: 'its colours' },
  ups: { name: 'UPS', code: '5X', kind: 'cargo', home: null, countries: 'all', types: ['b748f'],
    livery: { top: '#f2efe9', belly: '#351c15', line: '#351c15', tail: '#351c15', titles: 'UPS', emblem: ['text', 'UPS', '#ffb500', 'plain'] },
    src: 'en.wikipedia UPS Airlines: flies 747-8Fs', check: 'which Nordic and southern airports it serves' },
  dhl: { name: 'DHL', code: 'QY', kind: 'cargo', home: null, countries: 'all', types: ['b748f'],
    livery: { top: '#ffcc00', belly: '#ffcc00', line: '#d40511', tail: '#ffcc00', engine: '#ffcc00', titles: 'DHL', emblem: ['text', 'DHL', '#d40511'] },
    src: 'en.wikipedia DHL Aviation: its network flies 777F, 767F and 757F; 747-8Fs are flown for it by partners',
    check: 'the game draws it on the 747-8F, the game\'s only freighter' },
  // ---------- business aviation ----------
  vistajet: { name: 'VistaJet', code: 'VJT', kind: 'business', home: null, countries: 'all', types: ['gl7t'],
    livery: { top: '#f6f6f4', belly: '#c9ced3', line: '#c8102e', tail: '#f6f6f4', titles: 'VISTAJET', emblem: ['text', 'V', '#c8102e', 'serif'] },
    src: 'en.wikipedia VistaJet: business aviation, silver and red, Global 7500s', check: '' },
  netjets: { name: 'NetJets', code: 'NJE', kind: 'business', home: null, countries: 'all', types: ['gl7t'],
    livery: { top: '#f4f4f2', belly: '#1f2c3d', line: '#1f2c3d', line2: '#c3a15a', tail: '#1f2c3d', titles: '', emblem: ['text', 'NJ', '#c3a15a', 'serif'] },
    src: 'en.wikipedia NetJets Europe: fractional ownership, Global 7500 among its jets', check: '' }
};
