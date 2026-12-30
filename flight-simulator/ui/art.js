'use strict';

// ============================================================
// Aeropilot — the pictures of the screens, drawn here as SVG text:
// the people of the radio, stars, hearts, coins, the buttons'
// signs, the Swift in its paint. Art.<name>() gives the markup;
// ui/screens.js puts it into the page with pic().
// ============================================================

const Art = (() => {
  const svg = (box, inner) => `<svg viewBox="0 0 ${box}" aria-hidden="true">${inner}</svg>`;
  const hexc = (n) => '#' + n.toString(16).padStart(6, '0');

  // ---------- the people: 64 × 64, on a round background ----------
  const face = (bg, inner) => svg('64 64', `<circle cx="32" cy="32" r="32" fill="${bg}"/>${inner}`);
  const eyes = (y, dx, c) => `<circle cx="${32 - dx}" cy="${y}" r="2.6" fill="${c || '#2a2320'}"/><circle cx="${32 + dx}" cy="${y}" r="2.6" fill="${c || '#2a2320'}"/>`;
  const PEOPLE = {
    // goggles over grey-red hair, a red scarf, half a smile
    marta: face('#8fd0ee', '<path d="M12 64c0-12 8-16 20-16s20 4 20 16z" fill="#6b4a33"/><path d="M22 49c4 5 16 5 20 0l2 7c-6 5-18 5-24 0z" fill="#e5483a"/>' +
      '<path d="M15 34c-2-16 6-24 17-24s19 8 17 24c0 6-3 10-5 12H20c-2-2-5-6-5-12z" fill="#a8543a"/><circle cx="32" cy="9" r="6" fill="#a8543a"/><ellipse cx="32" cy="35" rx="13" ry="15" fill="#f6cfa8"/>' +
      '<path d="M18 28c2-8 8-11 14-11s12 3 14 11c-8-5-20-5-28 0z" fill="#b9634a"/><path d="M15 21h34v5H15z" fill="#5a3b28"/><circle cx="25" cy="23" r="6.5" fill="#d9f1fb" stroke="#ffc629" stroke-width="2.4"/><circle cx="39" cy="23" r="6.5" fill="#d9f1fb" stroke="#ffc629" stroke-width="2.4"/>' +
      eyes(36, 5.5) + '<path d="M26 43c4 4 9 3 12-1" fill="none" stroke="#a2442f" stroke-width="2.2" stroke-linecap="round"/><path d="M23 32c2-1.4 4-1.4 5 0M36 32c1-1.4 3-1.4 5 0" stroke="#8a4a35" stroke-width="1.6" fill="none"/>'),
    // a blue cap, freckles, oil on the cheek, a wide grin
    bolt: face('#ffd873', '<path d="M11 64c0-13 9-16 21-16s21 3 21 16z" fill="#2f6db0"/><path d="M24 48h16v16H24z" fill="#3f85cf"/><path d="M17 34c0-14 6-20 15-20s15 6 15 20z" fill="#d9822b"/>' +
      '<ellipse cx="17.500" cy="36" rx="3.500" ry="4.500" fill="#eebd92"/><ellipse cx="46.500" cy="36" rx="3.500" ry="4.500" fill="#eebd92"/><ellipse cx="32" cy="36" rx="14" ry="15" fill="#f9d3ad"/>' +
      '<path d="M16 25c0-10 7-16 16-16s16 6 16 16z" fill="#2f6db0"/><path d="M14 24c8-4 24-4 38 2-2 3-6 3-9 2-9-2-19-2-27 0-2 0-3-2-2-4z" fill="#235489"/>' + eyes(35, 6) +
      '<path d="M23 42c4 7 14 7 18 0z" fill="#fff" stroke="#8a3f2b" stroke-width="1.8" stroke-linejoin="round"/><g fill="#d08a5c"><circle cx="22" cy="39" r="1"/><circle cx="25" cy="40.500" r="1"/><circle cx="42" cy="39" r="1"/></g><path d="M38 41c3-1 6-1 7 1-2 1-5 2-7-1z" fill="#4a4038" opacity=".55"/>'),
    // a top hat, a monocle, a moustache one can hang a coat on
    baron: face('#c9a7e6', '<path d="M8 64c0-13 10-17 24-17s24 4 24 17z" fill="#4b2a63"/><path d="M26 47h12l-6 9z" fill="#fff"/><path d="M26 50l6 3 6-3v7l-6-3-6 3z" fill="#e5483a"/>' +
      '<ellipse cx="32" cy="37" rx="17" ry="14.500" fill="#f8c9a6"/><path d="M18 5h28l-2 17H20z" fill="#31203f"/><path d="M19.500 16h25l-.6 5H20z" fill="#e5483a"/><rect x="11" y="20" width="42" height="4.500" rx="2.200" fill="#31203f"/>' +
      eyes(33, 7) + '<circle cx="39" cy="33" r="6" fill="#fff" fill-opacity=".3" stroke="#ffc629" stroke-width="2"/><path d="M45 35c2 5 1 9 0 13" stroke="#ffc629" stroke-width="1.200" fill="none"/>' +
      '<ellipse cx="22" cy="40" rx="3.500" ry="2.300" fill="#f09a86" opacity=".7"/><path d="M32 41c-4-3-9-1-10 2-2 2-6 1-6-3-3 6 1 9 6 8 4 0 8-2 10-4 2 2 6 4 10 4 5 1 9-2 6-8 0 4-4 5-6 3-1-3-6-5-10-2z" fill="#5a3322"/>'),
    // fair hair, headphones bigger than his head, a missing tooth
    kid: face('#a6e3b4', '<path d="M15 64c0-11 7-14 17-14s17 3 17 14z" fill="#e5483a"/><path d="M15 57h34v3H15z" fill="#fff"/><path d="M16 35c-2-15 6-22 16-22s18 7 16 22z" fill="#f3d064"/>' +
      '<ellipse cx="32" cy="37" rx="13.500" ry="14" fill="#fbd9b8"/><path d="M18 31c1-9 7-13 14-13s13 4 14 13c-4-1-6-4-8-6-3 4-12 6-20 6z" fill="#f3d064"/><path d="M14 36c0-14 7-23 18-23s18 9 18 23" fill="none" stroke="#2b3a55" stroke-width="3.500"/>' +
      '<rect x="9.500" y="31" width="9" height="14" rx="4.500" fill="#2f8fd8"/><rect x="45.500" y="31" width="9" height="14" rx="4.500" fill="#2f8fd8"/><path d="M14 45c1 6 6 8 11 7" fill="none" stroke="#2b3a55" stroke-width="2"/><circle cx="26" cy="52" r="2.300" fill="#2b3a55"/>' +
      eyes(36, 5.500) + '<path d="M26 43c3 5 9 5 12 0z" fill="#8a3f2b"/><path d="M29 43h2.500v2.400H29z" fill="#fff"/>')
  };

  const STAR = 'M12 1.800l3.100 6.600 7.200.900-5.300 5 1.400 7.100L12 17.900l-6.400 3.500L7 14.300l-5.300-5 7.200-.900z';
  const one = (d, fill) => svg('24 24', `<path d="${d}" fill="${fill || 'currentColor'}"/>`);

  // the sign of what to do now, by the type of the step
  const ENVELOPE = '<path d="M4 9h40v26H4z" fill="#fffaf0" stroke="#c9b48a" stroke-width="1.600" stroke-linejoin="round"/><path d="M4 9l20 15L44 9" fill="none" stroke="#c9b48a" stroke-width="1.600" stroke-linejoin="round"/>';
  const LETTER = {
    post: ENVELOPE + '<path d="M34 25h7v7h-7z" fill="#e5483a"/><path d="M35.500 29.500l2-2.500 2 2.500z" fill="#fff"/>',
    party: ENVELOPE + '<circle cx="17" cy="9" r="6" fill="#e5483a"/><circle cx="28" cy="6" r="5" fill="#ffd34d"/><circle cx="36" cy="11" r="5" fill="#3d9be9"/><path d="M17 15l5 12M28 11l-4 16M36 16l-8 11" stroke="#8a7a55" stroke-width="1" fill="none"/>',
    honey: '<path d="M12 12h24v3H12z" fill="#a8703d"/><path d="M13 15h22c3 5 3 15 0 21H13c-3-6-3-16 0-21z" fill="#f2a71b"/><path d="M15 21h18v9H15z" fill="#fffaf0"/><path d="M24 22.500l3 1.700v3L24 29l-3-1.800v-3z" fill="#f2a71b"/>',
    express: '<path d="M12 9h34v26H12z" fill="#fffaf0" stroke="#e5483a" stroke-width="2" stroke-linejoin="round"/><path d="M12 9l17 14L46 9" fill="none" stroke="#e5483a" stroke-width="2" stroke-linejoin="round"/><path d="M1 15h8M4 22h5M1 29h8" stroke="#ff8a1f" stroke-width="2.600" stroke-linecap="round"/>',
    glass: '<path d="M17 6h14l-3 7c6 4 8 9 6 15-1 4-4 7-10 7s-9-3-10-7c-2-6 0-11 6-15z" fill="#9fdcef" stroke="#4aa3c4" stroke-width="1.600" stroke-linejoin="round"/><path d="M18 20c-1 3-1 6 1 9" stroke="#fff" stroke-width="2.200" stroke-linecap="round" fill="none"/><path d="M39 6v6M36 9h6M7 22v4M5 24h4" stroke="#ffd34d" stroke-width="1.800" stroke-linecap="round"/>',
    secret: '<path d="M4 9h40v26H4z" fill="#4b3a6b" stroke="#2f2347" stroke-width="1.600" stroke-linejoin="round"/><path d="M4 9l20 15L44 9" fill="none" stroke="#2f2347" stroke-width="1.600"/><circle cx="24" cy="24" r="6" fill="#e5483a"/><path d="M22.500 23a1.600 1.600 0 1 1 3 0l.8 4h-4.600z" fill="#fff"/>',
    storm: '<path d="M13 24a7 7 0 0 1 1-14 10 10 0 0 1 19-1 7.500 7.500 0 0 1 2 15z" fill="#5a6b86"/><path d="M26 17l-8 11h6l-3 9 10-13h-6l4-7z" fill="#ffd34d" stroke="#8a5a00" stroke-width=".8" stroke-linejoin="round"/>'
  };
  const STAMP_COLOURS = [['#bfe6f5', '#1f5f8b'], ['#ffe2a8', '#a8541c'], ['#ffd0c4', '#9c2f3c'], ['#cfeebc', '#2c6b45'], ['#ddd0f5', '#54358c']];
  const STAMPS = [
    // the Swift, a windmill, a lighthouse, a whale, the volcano, a gull, a balloon, a palm, a sailing boat, a mountain, a feather, the Baron's hat
    '<path d="M14 40c6-4 16-5 28-3 4 1 5 5 1 6-12 2-23 1-29-3z"/><path d="M14 40l-4-8h6l5 7zM24 33h16v2.500H24zM22 43h18v2.500H22z"/><path d="M28 35v9M36 35v9M46 33v13" stroke="currentColor" stroke-width="1.500"/>',
    '<path d="M25 58l3-24h5l3 24z"/><path d="M30 33L16 21M30 33l13-13M30 33l13 13M30 33L17 46" stroke="currentColor" stroke-width="4" stroke-linecap="round"/><circle cx="30" cy="33" r="3" fill="#fffdf4"/>',
    '<path d="M24 58l3-32h7l3 32z"/><path d="M26 20h9v6h-9zM25 20l5.500-6 5.500 6z"/><path d="M37 22l12-4v9zM23 22l-12-4v9z" opacity=".45"/><path d="M26 34h8.700l.6 6H25.500z" fill="#fffdf4"/>',
    '<path d="M12 44c0-10 9-15 19-15 9 0 14 5 15 11 3-1 4-4 3-7 5 2 5 11-3 13-4 5-10 6-17 6-10 0-17-3-17-8z"/><circle cx="20" cy="41" r="1.800" fill="#fffdf4"/><path d="M27 26c0-5-4-6-6-6M27 26c0-5 4-6 6-6" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/>',
    '<path d="M10 56l14-26h11l15 26z"/><path d="M26 30l2 9 3-4 2 7 2-12z" fill="#fffdf4"/><path d="M29 26c-5-3-1-8 2-6 1-5 9-3 7 2 4 1 2 6-2 5z" opacity=".6"/>',
    '<path d="M10 34c7-7 14-6 20 3 6-9 13-10 20-3-7-1-12 2-15 9-3 3-7 3-10 0-3-7-8-10-15-9z"/>',
    '<path d="M30 16c10 0 15 7 15 15 0 8-6 13-10 17H25c-4-4-10-9-10-17 0-8 5-15 15-15z"/><path d="M30 16c-5 6-5 22-2 32h4c3-10 3-26-2-32z" fill="#fffdf4" opacity=".6"/><path d="M25 51h10v7H25z"/>',
    '<path d="M28 58c-1-10 0-18 3-25l3 1c-3 7-3 15-2 24z"/><path d="M32 33c-3-8-11-9-16-5 6 0 11 2 16 5zM32 33c0-8 7-13 13-11-5 2-9 6-13 11zM32 33c6-4 14-2 16 4-5-3-10-4-16-4zM32 33c-7-1-13 3-14 9 4-4 9-7 14-9z"/>',
    '<path d="M29 18v28H14zM32 24v22h13z"/><path d="M12 49h37l-6 8H18z"/>',
    '<path d="M8 56l16-30 8 14 5-8 15 24z"/><path d="M24 26l5 9-5 3-4-4z" fill="#fffdf4"/>',
    '<path d="M42 16C28 18 18 30 18 46l-3 10 3 1 3-8c14 0 23-14 21-33z"/><path d="M20 50c4-12 10-20 18-28" stroke="#fffdf4" stroke-width="1.800" fill="none"/>',
    '<path d="M20 22h20v22H20z"/><path d="M12 44h36v5H12z"/><path d="M20 37h20v5H20z" fill="#fffdf4"/>'
  ];

  const TASK = {
    rings: '<circle cx="12" cy="12" r="8.5" fill="none" stroke="#ffc629" stroke-width="3.6"/>',
    pop: '<path d="M12 2.5a7 7.500 0 0 1 2.500 14.500l1 2.500h-7l1-2.500A7 7.500 0 0 1 12 2.500z" fill="#ff6b5b"/><path d="M12 19.500v3" stroke="#fff" stroke-width="1.600"/>',
    land: '<path d="M8.500 3h7L20 21H4z" fill="#fff"/><path d="M12 5v3M12 10.500v3.500M12 16.500V20" stroke="#17304a" stroke-width="2"/>',
    race: '<path d="M5 2.500v19" stroke="#fff" stroke-width="2.200" stroke-linecap="round"/><path d="M6 3.500h14v10H6z" fill="#fff"/><path d="M6 3.500h4.700v3.300H6zM15.300 3.500H20v3.300h-4.700zM10.700 6.800h4.600v3.300h-4.600zM6 10.100h4.700v3.400H6zM15.300 10.100H20v3.400h-4.700z" fill="#17304a"/>',
    fires: '<path d="M12.500 2c4.500 4 7 7.500 6.500 12-.4 4.500-3.300 7.500-7 7.500S5.300 18.500 5 14.500C4.800 11.500 7 9.500 7.500 6.500c1.700 1 2.600 2.300 3 4C12.500 8 13 5 12.500 2z" fill="#ff8a2b"/><path d="M12 13c2 2 3 3.300 2.700 5-.3 1.700-1.300 2.500-2.700 2.500S9.500 19.500 9.300 18c-.2-1.700 1.700-3 2.700-5z" fill="#ffe36b"/>',
    letter: '<rect x="2" y="5" width="20" height="14.500" rx="2" fill="#fff"/><path d="M2.500 6.500 12 14l9.500-7.500" fill="none" stroke="#d8432e" stroke-width="2"/>',
    lantern: '<path d="M12 1.500v3M7.500 5h9v2.500h-9zM7.500 18.500h9V21h-9z" fill="#fff" stroke="#fff" stroke-width="1.200"/><rect x="7" y="8" width="10" height="10" rx="2" fill="#ffd952"/>',
    escort: '<path d="M12 2l8.500 3v6.500c0 5-3.700 8.500-8.500 10.500-4.800-2-8.500-5.500-8.500-10.500V5z" fill="#48c97f"/>',
    boss: '<circle cx="12" cy="12" r="7.500" fill="none" stroke="#ff6b5b" stroke-width="2.600"/><path d="M12 1.500v6M12 16.500v6M1.500 12h6M16.500 12h6" stroke="#ff6b5b" stroke-width="2.600"/>',
    rescue: '<path d="M12 7v7.500a4 4 0 1 1-7.500-2" fill="none" stroke="#fff" stroke-width="2.800" stroke-linecap="round"/><circle cx="12" cy="4.500" r="2.300" fill="none" stroke="#fff" stroke-width="2"/>',
    feather: '<path d="M4 21C5 12 10 4 21 2.500 21.500 11 16 17.500 7.500 17.500z" fill="#ffd952"/><path d="M4 21.500 15 9" stroke="#a86f00" stroke-width="1.600" stroke-linecap="round"/>'
  };
  TASK.dodge = TASK.land; TASK.thieves = TASK.endless = TASK.letter; TASK.stealth = TASK.lantern; TASK.free = TASK.feather;

  return {
    task: (type) => (type === 'drop' ? Art.drop() : type === 'search' ? Art.raft() : type === 'water' ? Art.water() : svg('24 24', TASK[type] || TASK.rings)),
    who: (id) => PEOPLE[id] || PEOPLE.marta,
    star: () => svg('24 24', `<path d="${STAR}" fill="currentColor" stroke="currentColor" stroke-width="1.600" stroke-linejoin="round"/>`),
    starOpen: () => svg('24 24', `<path d="${STAR}" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linejoin="round"/>`),
    heart: () => one('M12 21S2.500 15 2.500 8.500A5 5 0 0 1 12 6a5 5 0 0 1 9.500 2.500C21.500 15 12 21 12 21z'),
    coin: () => svg('24 24', '<circle cx="12" cy="12" r="10.500" fill="#e8a013"/><circle cx="12" cy="12" r="8.200" fill="#ffd34d"/><path d="M6 13.500c2-3 4-3 6-.6 2-2.400 4-2.400 6 .6-2-1.200-4-1-6 1.400-2-2.400-4-2.600-6-1.400z" fill="#b87406"/>'),
    clock: () => svg('24 24', '<circle cx="12" cy="13" r="8.500" fill="none" stroke="currentColor" stroke-width="2.400"/><path d="M12 8.500V13l3 2M9.500 2h5" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round"/>'),
    lock: () => svg('24 24', '<path d="M7.500 11V8a4.500 4.500 0 0 1 9 0v3" fill="none" stroke="currentColor" stroke-width="2.400"/><rect x="5" y="10.500" width="14" height="10" rx="2.500" fill="currentColor"/>'),
    pause: () => one('M6 4h4.200v16H6zM13.800 4H18v16h-4.200z'),
    // the letters of endless mail (data/letters.js)
    letter: (id) => svg('48 40', LETTER[id] || LETTER.post),
    // a stamp of the mail of the day: a motif on one of five colours, a toothed edge
    stamp: (motif, colour) => {
      const [sky, dark] = STAMP_COLOURS[colour % STAMP_COLOURS.length];
      return svg('60 72', `<path d="M3 3h54v66H3z" fill="#fffdf4" stroke="#fffdf4" stroke-width="5" stroke-dasharray="0 6" stroke-linecap="round"/><path d="M3 3h54v66H3z" fill="#fffdf4"/><path d="M8 8h44v56H8z" fill="${sky}"/><g fill="${dark}" color="${dark}">${STAMPS[motif % STAMPS.length]}</g>`);
    },
    // two arrows up: faster. (Fire is the thing to put out, not a button)
    boost: () => svg('24 24', '<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.500l7-7 7 7M5 19.500l7-7 7 7" stroke="#fff" stroke-width="4"/><path d="M5 12.500l7-7 7 7" stroke="#ffd34d" stroke-width="2.200"/><path d="M5 19.500l7-7 7 7" stroke="#ff8a1f" stroke-width="2.200"/></g>'),
    // the end of the story: evening over the islands, the Baron waves from his smallest balloon, the Swift flies beside him
    ending: () => svg('320 120', '<defs><linearGradient id="endSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5b6fb8"/><stop offset=".55" stop-color="#f3a27c"/><stop offset="1" stop-color="#ffdf9e"/></linearGradient></defs>' +
      '<rect width="320" height="120" rx="8" fill="url(#endSky)"/><circle cx="232" cy="84" r="17" fill="#fff3c4"/><path d="M0 92h320v20a8 8 0 0 1-8 8H8a8 8 0 0 1-8-8z" fill="#3f6fa3"/><path d="M206 96h52M214 102h36M221 108h22" stroke="#ffe9b0" stroke-width="2.500" stroke-linecap="round"/>' +
      '<path d="M0 92c14-16 34-19 52-10 10 4 18 8 26 10z" fill="#3b5f52"/><path d="M262 92c12-13 30-22 58-20v20z" fill="#3b5f52"/><path d="M288 77V62h7v15z" fill="#fff"/><path d="M288 67h7v4h-7z" fill="#e5483a"/><path d="M287 62l4.500-5 4.500 5z" fill="#e5483a"/>' +
      // the balloon, its basket, the Baron with his arm up
      '<path d="M130 8c17 0 27 12 27 26 0 13-12 23-20 30h-14c-8-7-20-17-20-30 0-14 10-26 27-26z" fill="#c8324a"/><path d="M130 8c7 0 11 12 11 26 0 13-5 23-8 30h-6c-3-7-8-17-8-30 0-14 4-26 11-26z" fill="#ffd34d"/>' +
      '<path d="M124 64l-2 17M136 64l2 17" stroke="#6b4a33" stroke-width="1.200"/><path d="M129 80v-6c0-3 2-4 4-4s4 1 4 4v6z" fill="#5a2f6b"/><circle cx="133" cy="67" r="3.600" fill="#f6cfa8"/><path d="M129.500 65.500h7M131 65.500v-4h4v4z" fill="#33244a" stroke="#33244a" stroke-width="1"/><path d="M130.500 69c1.500-1 3.500-1 5 0" stroke="#6b3a20" stroke-width="1.200" fill="none"/><path d="M137 74l7-8" stroke="#5a2f6b" stroke-width="2.600" stroke-linecap="round"/><circle cx="144.500" cy="65" r="1.800" fill="#f6cfa8"/><path d="M120 79h21l-2 11h-17z" fill="#a8703d"/><path d="M120 79h21v3h-21z" fill="#8a5a2f"/>' +
      '<path d="M148 62l3-2M148.500 67h3.500" stroke="#fff" stroke-width="1.300" stroke-linecap="round"/>' +
      // the Swift and two seagulls
      '<g transform="translate(62 44) rotate(-8)"><path d="M-22 0c8-5 24-6 38-3 4 1 5 5 1 6-14 3-30 2-39-3z" fill="#ffd34d"/><path d="M-22 0l-6-10h7l7 8z" fill="#e5483a"/><path d="M-4-7h16v2.200H-4zM-6 4h18v2.200H-6z" fill="#e5483a"/><path d="M0-5v9M8-5v9" stroke="#33415c" stroke-width="1"/><path d="M20-7v14" stroke="#33415c" stroke-width="1.400" stroke-linecap="round"/></g>' +
      '<path d="M178 30c3-3 5-3 7 0 2-3 4-3 7 0M200 46c2-2 4-2 5.500 0 1.500-2 3.500-2 5.500 0" fill="none" stroke="#fff" stroke-width="1.600" stroke-linecap="round"/>'),
    drop: () => svg('24 24', '<path d="M3 9a9 7 0 0 1 18 0c-2-1.300-4-1.300-6 0-2-1.300-4-1.300-6 0-2-1.300-4-1.300-6 0z" fill="#fff"/><path d="M3.500 9.300 9.500 15M20.500 9.300 14.500 15" stroke="#fff" stroke-width="1.200"/><rect x="8" y="14.500" width="8" height="7" rx="1" fill="#e0a15a"/><path d="M12 14.500v7M8 18h8" stroke="#a7662a" stroke-width="1.200"/>'),
    water: () => svg('24 24', '<path d="M12 2.500c4 5 6.500 8.300 6.500 12A6.500 6.500 0 0 1 12 21.500a6.500 6.500 0 0 1-6.500-7C5.500 10.800 8 7.500 12 2.500z" fill="#fff"/><path d="M8.500 14.500a3.600 3.600 0 0 0 3 3.600" stroke="#4aa7e8" stroke-width="1.800" fill="none" stroke-linecap="round"/>'),
    raft: () => svg('24 24', '<circle cx="12" cy="12" r="7.300" fill="none" stroke="#fff" stroke-width="5"/><path d="M12 2.200v5M12 16.800v5M2.200 12h5M16.800 12h5" stroke="#ff7a3c" stroke-width="4"/>'),
    // the upgrades
    engine: () => svg('24 24', '<ellipse cx="12" cy="5.500" rx="2.200" ry="5" fill="currentColor"/><ellipse cx="12" cy="18.500" rx="2.200" ry="5" fill="currentColor"/><circle cx="12" cy="12" r="3.600" fill="#ffc629" stroke="currentColor" stroke-width="1.600"/>'),
    tank: () => svg('24 24', '<rect x="5" y="5.500" width="14" height="16" rx="4" fill="currentColor"/><rect x="9.500" y="2" width="5" height="4" rx="1" fill="currentColor"/><path d="M12.500 8.500 8.500 14H12l-.7 4.500 4.200-6H12z" fill="#ffc629"/>'),
    guns: () => svg('24 24', '<path d="M2 7.500h13v3H2zM2 13.500h13v3H2z" fill="currentColor"/><path d="M17 9l5-2.500M17 9h5.500M17 15l5 2.500M17 15h5.500" stroke="#f08a1d" stroke-width="1.800" stroke-linecap="round"/>'),
    sight: () => svg('24 24', '<circle cx="12" cy="12" r="7.500" fill="none" stroke="currentColor" stroke-width="2.400"/><path d="M12 1.500v6M12 16.500v6M1.500 12h6M16.500 12h6" stroke="currentColor" stroke-width="2.400"/><circle cx="12" cy="12" r="1.800" fill="#e5483a"/>'),
    shield: () => svg('24 24', '<path d="M12 2l8.500 3v6.500c0 5-3.700 8.500-8.500 10.500-4.800-2-8.500-5.500-8.500-10.500V5z" fill="currentColor"/><path d="M12 17.200s-4.600-2.800-4.600-6A2.500 2.500 0 0 1 12 10a2.500 2.500 0 0 1 4.600 1.200c0 3.200-4.600 6-4.600 6z" fill="#ff6b5b"/>'),
    // the Swift from the side
    // shine: painted with metal, two sparks on it
    plane: (body, trim, shine) => {
      const t = hexc(trim), id = 'shine' + body.toString(16), b = shine ? `url(#${id})` : hexc(body);
      return svg('120 64', (shine ? `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${hexc(body)}"/><stop offset=".42" stop-color="${hexc((body >> 2 & 0x3f3f3f) + 0xc0c0c0)}"/><stop offset=".62" stop-color="${hexc(body)}"/><stop offset="1" stop-color="${hexc((body >> 1) & 0x7f7f7f)}"/></linearGradient></defs>` : '') + `<path d="M14 24l10 14H8z" fill="${t}"/><path d="M12 36c20-12 62-16 82-6 7 3 7 12 0 15-22 7-60 4-82-9z" fill="${b}"/><path d="M12 36c20 13 60 16 82 9 4-2 6-5 5-8-26 5-62 5-87-1z" fill="${t}" opacity=".22"/>` +
        `<path d="M56 27c3-9 16-9 20-1z" fill="#cfefff" stroke="${t}" stroke-width="2"/><path d="M40 42h44c3 0 4 5 0 5H46c-4 0-7-2-6-5z" fill="${b}" stroke="${t}" stroke-width="2"/><path d="M42 18h42c4 0 4 5 0 5H46c-4 0-6-2-4-5z" fill="${b}" stroke="${t}" stroke-width="2"/>` +
        `<path d="M52 23l-3 19M76 23l3 19" stroke="${t}" stroke-width="2"/><circle cx="102" cy="37" r="4" fill="${t}"/><ellipse cx="106" cy="37" rx="2.600" ry="19" fill="${t}" opacity=".45"/><path d="M66 47l-3 8M74 47l3 8" stroke="${t}" stroke-width="2.500"/><circle cx="70" cy="57" r="5.500" fill="#2b2f38"/><circle cx="70" cy="57" r="2" fill="#cfd6df"/>` +
        (shine ? '<path d="M34 4l2 6 6 2-6 2-2 6-2-6-6-2 6-2zM94 8l1.500 4.500 4.500 1.500-4.500 1.500L94 20l-1.500-4.500L88 14l4.500-1.500z" fill="#fff6c8" stroke="#e8a013" stroke-width="1"/>' : ''));
    }
  };
})();
