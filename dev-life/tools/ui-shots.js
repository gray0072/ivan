'use strict';

// Dev Life — tools/ui-shots.js: screenshots of the UI kit (session 2 · track D) over the dorm-2010 fixture, at the
// three sizes the game is checked at — a phone held upright (390×844), the same phone sideways (844×390) and a
// desktop (1440×900): the title, the New life form, Welcome back, the HUD with the 🗓️ Day tab, a card, a Why? sheet,
// a term's bubble, the 📖 Dictionary, the pause menu, the 🎓 and 💰 tabs. A steps file for the repo's tools/cdp.js;
// it prints the page's errors (there must be none). Until the sim and the words' tracks are merged, the sim's
// answers (Meters.causes, Routine.preview, University.examChance, Save.load), a few Dictionary words and one card
// are sample stand-ins set up below — only in this page, never in the game's files.
//
//   node --experimental-websocket tools/cdp.js dev-life/tools/ui-shots.js <out-dir> --limit 300
//   UI_SHOTS=desk,phone UI_ONLY=card,why  … the sizes and the screens to take (all by default)
//   UI_DOCS=1                            … also writes the picks of DOCS, small, into dev-life/docs/ui/
// The files land in <out-dir> as <size>-<screen>.png (phone-day.png, land-card.png, desk-dict.png …). The small
// copies are taken by Chrome itself at a lower scale (a phone at 1 px per CSS px, a desktop at 0.6).

const fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');

const SIZES = [['phone', 'phone', 390, 844], ['land', 'phone', 844, 390], ['desk', 'desktop', 1440, 900]];
const DOCS = ['desk-day', 'desk-bubble', 'desk-dict', 'desk-pause', 'phone-day', 'phone-card', 'phone-uni', 'land-card'];
const DOCS_DIR = path.join(root, 'docs', 'ui');
const DOCS_SCALE = { phone: 1, land: 1, desk: 0.6 };   // × the CSS px (a phone shot is 2× pixels)

// a few Dictionary words in the format of data/glossary.js (the real ones come from session 2 · track B)
const SAMPLE_WORDS = {
  stipend: { group: 'uni', from: '2010-09', codex: null, related: ['average-grade', 'exam-session'],
    en: { name: 'stipend', short: 'Money the university pays you every month for studying well.', long: 'A stipend is money from the university. You get it every month of a semester after a good exam session. Better grades give a bigger one; a retake means none next semester.', example: 'All exams "Good" → 1 500 a month; a retake → nothing next semester.' },
    ru: { name: 'стипендия', real: null, short: 'Деньги от университета каждый месяц за хорошую учёбу.', long: 'Стипендию платит университет каждый месяц семестра после удачной сессии. Чем лучше оценки, тем она больше; после пересдачи её нет.', example: 'Все экзамены на «хорошо» → 1 500 в месяц.' },
    sv: { name: 'studiebidrag', real: 'stipend', short: 'Pengar från universitetet varje månad för bra studier.', long: 'Universitetet betalar det varje månad under en termin efter en bra tentaperiod. Bättre betyg ger mer; en omtenta ger inget nästa termin.', example: 'Alla tentor "Bra" → 1 500 i månaden.' } },
  'exam-session': { group: 'uni', from: '2010-09', related: ['retake'],
    en: { name: 'exam session', short: 'Two or three weeks of exams at the end of a semester.', long: 'The exam session comes in January and June. There are no classes: you prepare and sit three to five exams.', example: 'January 2011: four exams in three weeks.' },
    ru: { name: 'сессия', short: 'Две-три недели экзаменов в конце семестра.', long: 'Сессия бывает в январе и июне. Занятий нет: ты готовишься и сдаёшь три-пять экзаменов.', example: 'Январь 2011: четыре экзамена за три недели.' },
    sv: { name: 'tentaperiod', short: 'Två eller tre veckor med tentor i slutet av en termin.', long: 'Tentaperioden kommer i januari och juni. Inga lektioner: du pluggar och skriver tre till fem tentor.', example: 'Januari 2011: fyra tentor på tre veckor.' } },
  retake: { group: 'uni', from: '2010-09', related: ['exam-session'],
    en: { name: 'retake', short: 'A second try at an exam you did not pass.', long: 'If an exam does not go well, you sit it again later. It costs holiday time and the stipend of the next semester.', example: 'Calculus not passed → the retake on 4 February.' },
    ru: { name: 'пересдача', short: 'Вторая попытка сдать экзамен.', long: 'Если экзамен не сдан, его сдают ещё раз позже. Это стоит каникул и стипендии.', example: 'Матанализ не сдан → пересдача 4 февраля.' },
    sv: { name: 'omtenta', short: 'Ett nytt försök på en tenta du inte klarade.', long: 'Går en tenta dåligt skriver du den igen senare. Det kostar lov och nästa termins bidrag.', example: 'Matematisk analys ej godkänd → omtenta 4 februari.' } },
  'average-grade': { group: 'uni', from: '2010-09',
    en: { name: 'average grade', short: 'All your exam grades added up and divided by their number.', long: 'Excellent is 5, Good 4, Pass 3. The average shows how well you study.', example: '5, 4, 4 → an average of 4.33.' },
    ru: { name: 'средний балл', short: 'Сумма оценок за экзамены, делённая на их число.', long: '«Отлично» — 5, «хорошо» — 4, «удовлетворительно» — 3.', example: '5, 4, 4 → средний балл 4,33.' },
    sv: { name: 'medelbetyg', short: 'Alla tentabetyg ihop, delat med hur många de är.', long: 'Utmärkt är 5, Bra 4, Godkänd 3.', example: '5, 4, 4 → medelbetyg 4,33.' } },
  dorm: { group: 'life', from: '2010-09',
    en: { name: 'dorm', short: "A student house: cheap rooms near the university, often shared.", long: 'A dorm is a house for students with small rooms, a shared kitchen and many neighbours.', example: 'You share a room with Max for 3 000 a month.' },
    ru: { name: 'общежитие', short: 'Студенческий дом: дешёвые комнаты рядом с университетом.', long: 'В общежитии маленькие комнаты, общая кухня и много соседей.', example: 'Комната с Максом — 3 000 в месяц.' },
    sv: { name: 'studentkorridor', short: 'Ett studenthus: billiga rum nära universitetet.', long: 'Små rum, ett gemensamt kök och många grannar.', example: 'Du delar rum med Max för 3 000 i månaden.' } },
  'student-job': { group: 'work', from: '2010-09',
    en: { name: 'student job', short: 'A part-time job next to your studies.', long: 'A few hours a week in a café, as a courier or a tutor. It pays, but takes study time.', example: 'A café: 6 000 a month for 15 hours a week.' },
    ru: { name: 'подработка', short: 'Работа на неполный день рядом с учёбой.', long: 'Несколько часов в неделю: кафе, курьер, репетитор.', example: 'Кафе: 6 000 в месяц за 15 часов в неделю.' },
    sv: { name: 'extrajobb', short: 'Ett deltidsjobb vid sidan av studierna.', long: 'Några timmar i veckan på ett kafé, som bud eller läxhjälp.', example: 'Ett kafé: 6 000 i månaden för 15 timmar i veckan.' } },
  budget: { group: 'money', from: '2010-09',
    en: { name: 'budget', short: 'A plan of what comes in and what goes out each month.', long: 'A budget lists your money in and your costs, so you know what is left.', example: 'In 4 500, out 4 250 → 250 left.' },
    ru: { name: 'бюджет', short: 'План: сколько приходит и сколько уходит за месяц.', long: 'В бюджете доходы и расходы, чтобы знать, что останется.', example: 'Пришло 4 500, ушло 4 250 → осталось 250.' },
    sv: { name: 'budget', short: 'En plan för vad som kommer in och går ut varje månad.', long: 'En budget visar inkomster och kostnader.', example: 'In 4 500, ut 4 250 → 250 kvar.' } },
  ram: { group: 'pc', from: '2010-09',
    en: { name: 'RAM', short: "The computer's quick memory for what is open right now.", long: 'RAM holds the programs you are using. More RAM lets more run at once without slowing down.', example: '2 GB: an editor and a browser, and it is full.' },
    ru: { name: 'оперативная память', real: 'RAM', short: 'Быстрая память компьютера для того, что открыто сейчас.', long: 'В ней лежат открытые программы.', example: '2 ГБ: редактор и браузер — и всё занято.' },
    sv: { name: 'arbetsminne', real: 'RAM', short: 'Datorns snabba minne för det som är öppet nu.', long: 'Det håller programmen du använder.', example: '2 GB: en editor och en webbläsare, sedan är det fullt.' } },
  burnout: { group: 'health', from: '2010-09',
    en: { name: 'burnout', short: 'Being so tired for so long that nothing works any more.', long: 'Burnout comes after weeks of stress with little rest. Sleep, time off and help bring you back.', example: 'Calm, Rest and Mood below 35 for weeks.' },
    ru: { name: 'выгорание', short: 'Усталость так долго, что ничего уже не получается.', long: 'Выгорание приходит после недель стресса без отдыха.', example: 'Спокойствие, отдых и настроение ниже 35 неделями.' },
    sv: { name: 'utbrändhet', short: 'Så trött så länge att inget fungerar längre.', long: 'Det kommer efter veckor av stress utan vila.', example: 'Lugn, vila och humör under 35 i veckor.' } }
};

// one card in the format of data/events.js (spec/contracts.md › Event cards: the contract's own example)
const SAMPLE_CARD = { id: 'max-birthday', kind: 'invite', tags: ['student'], art: 'party', pause: 'important',
  title: "Max's birthday", text: 'Max invites you to his [[dorm|dorm]] party on Saturday. Everyone from the floor will be there.',
  params: { gift: ['int', 150, 300] },
  choices: [
    { id: 'go', label: 'Go to the party', fx: { friends: 8, mood: 4, money: -200, rest: -9 },
      odds: [{ p: 0.3, fx: {}, text: 'Max may mention a job at his company.' }] },
    { id: 'gift', label: 'Send a gift', fx: { friends: 3, money: '-{gift}' } },
    { id: 'skip', label: 'Stay home', fx: { friends: -2, xp: { fund: 20 } } }] };

// the sim's answers the screens ask for, as the sim tracks will give them
const SAMPLE_SIM = `
  Meters.causes = (id) => id === 'back' ? [
    { text: 'Sitting {h} h a day', params: { h: 10 }, perWeek: -6 },
    { text: 'A stool instead of a chair', params: {}, perWeek: -4 },
    { text: 'Little sport', params: {}, perWeek: -2 },
    { text: 'Sleep', params: {}, perWeek: 3 }] : [];
  Routine.preview = (plans) => {
    const d = plans.weekday, e = plans.weekend;
    const w = (k) => d[k] * 5 + e[k] * 2;
    return { meters: { energy: (w('sleep') - 56) * 0.6 - w('study') * 0.05, rest: (w('sleep') - 54) * 0.8, fitness: w('sport') * 0.8 - 3,
      health: w('sport') * 0.2 - 0.3, back: w('sport') * 0.5 - w('study') * 0.15 - 1, mood: w('hobby') * 0.12 + w('friends') * 0.1 - 3,
      calm: w('hobby') * 0.1 - w('study') * 0.05, spark: w('study') * 0.05, friends: w('friends') * 0.25 - 3 },
      money: -950, xp: { fund: w('study') * 3, english: 6 } };
  };
  University.examChance = (id) => ({ 'prog-basics': { p: 0.78 }, calculus: { p: 0.31 }, discrete: { p: 0.52 }, architecture: { p: 0.66 }, english: { p: 0.82 } })[id];
  Save.load = () => FIXTURES['dorm-2010']();
`;

module.exports = async ({ page, phone, desktop, ev, shot, sleep, log, send }) => {
  const want = (process.env.UI_SHOTS || '').split(',').filter(Boolean);
  const only = (process.env.UI_ONLY || '').split(',').filter(Boolean);
  const fixture = fs.readFileSync(path.join(root, 'tools/fixtures/dorm-2010.js'), 'utf8');
  for (const [name, kind, w, h] of SIZES) {
    if (want.length && want.indexOf(name) < 0) continue;
    await (kind === 'phone' ? phone : desktop)(w, h);
    await page('dev-life', 1200);
    await ev(fixture);
    await ev(`I18N.set('en'); Object.assign(GLOSSARY, ${JSON.stringify(SAMPLE_WORDS)}); EVENT_CARDS.push(${JSON.stringify(SAMPLE_CARD)}); ${SAMPLE_SIM};
      Game.placeholder = () => {}; 'ok'`);
    const take = async (screen, js, wait) => {
      if (only.length && only.indexOf(screen) < 0) return;
      const r = await ev(js);
      if (typeof r === 'string' && r.indexOf('EXC') === 0) log(name + ' ' + screen + ': ' + r);
      await sleep(wait || 350);
      await shot(name + '-' + screen);
      if (process.env.UI_DOCS && DOCS.indexOf(name + '-' + screen) >= 0) {
        const r2 = await send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: w, height: h, scale: DOCS_SCALE[name] / (kind === 'phone' ? 2 : 1) } });
        fs.mkdirSync(DOCS_DIR, { recursive: true });
        fs.writeFileSync(path.join(DOCS_DIR, name + '-' + screen + '.png'), Buffer.from(r2.result.data, 'base64'));
      }
    };
    // the start: the title, the form, Welcome back
    await take('title', `S = null; Save.load = () => null; HUD.show(false); StartScreen.show('title'); 'ok'`);
    await take('new', `StartScreen.go('newlife'); 'ok'`);
    await take('welcome', `Save.load = () => FIXTURES['dorm-2010'](); StartScreen.show(); 'ok'`);
    // the life: the HUD and the tabs
    // the new words' own bubbles stay shut for the shots (one is opened by hand below)
    await ev(`StartScreen.hide(); S = FIXTURES['dorm-2010'](); PauseMenu.set('bubbles', false); HUD.update(S); 'ok'`);
    await take('hud', `Tabs.close(); 'ok'`, 500);
    await take('day', `Tabs.open('day'); 'ok'`, 500);
    await take('uni', `Tabs.open('uni'); 'ok'`);
    await take('money', `Tabs.open('money'); 'ok'`);
    await take('card', `Tabs.close(); Cards.show({ iid: 'c1', id: 'max-birthday', at: S.hour, params: { gift: 220 }, from: 'roll' }); 'ok'`, 900);
    await take('bubble', `(() => { Glossary.closeBubble(); const t = document.querySelector('#cards .term'); Glossary.bubble(t.dataset.term, t); return 'ok'; })()`);
    await take('why', `Glossary.closeBubble(); Cards.clear(); Why.open('meter', 'back'); 'ok'`);
    await take('chance', `Why.close(); Why.open('chance', { p: 0.31, title: 'The exam in {subject}', params: { subject: 'calculus' } }); 'ok'`);
    await take('dict', `Why.close(); Glossary.open('stipend'); 'ok'`);
    await take('pause', `Glossary.close(); PauseMenu.set('bubbles', true); PauseMenu.open(); 'ok'`);
    await take('ru', `I18N.set('ru'); 'ok'`);
    await ev(`I18N.set('en'); PauseMenu.close(); 'ok'`);
  }
};
