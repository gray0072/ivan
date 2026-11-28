'use strict';

// Dev Life — tools/career-shots.js: screenshots of the career screens (session 3 · track C) over the fixtures
// flat-2016 (a middle developer at a bank, 2016) and family-2025 (a team lead, 2025), on a phone held upright
// (390×844) and a desktop (1440×900): the 💼 tab's four views (the job, the offers, the profile, the 📈 Market chart
// with a year read and a history mark picked), the 📚 tab, an offer rolled by Shift+O and one by Offers.roll() and
// its comparison card, a promotion and a layoff to answer, and a whole interview run through its cards by clicks (the
// chat, the impression, every question and its answer, the result). It fails (exit 1) when a step throws, a screen is
// empty or the page logs an error. A steps file for the repo's tools/cdp.js (one Chrome at a time: a second run
// waits for the lock):
//
//   node --experimental-websocket tools/cdp.js dev-life/tools/career-shots.js <out-dir> --limit 300
//   CAREER_SHOTS=desk,phone   … the sizes (both by default)
//   CAREER_DOCS=1             … also writes the picks of DOCS, small, into dev-life/docs/ui/ (career-<size>-<screen>.png)
// The files land in <out-dir> as <size>-<fixture>-<screen>.png (phone-2016-job.png, desk-2025-market.png …).

const fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');

const SIZES = [['phone', 'phone', 390, 844], ['desk', 'desktop', 1440, 900]];
const FIXTURES = [['2016', 'flat-2016'], ['2025', 'family-2025']];
const DOCS = ['desk-2016-job', 'desk-2016-compare', 'desk-2025-market', 'desk-2016-learn', 'phone-2016-compare', 'phone-2016-question', 'phone-2025-profile'];
const DOCS_DIR = path.join(root, 'docs', 'ui');
const DOCS_SCALE = { phone: 1, desk: 0.6 };
const CARD_ARM_SAFE = 650;          // a card takes no tap for CARD_ARM_MS after it shows (ui/card.js): wait a little longer

module.exports = async ({ page, phone, desktop, ev, shot, sleep, log, send, key }) => {
  const want = (process.env.CAREER_SHOTS || '').split(',').filter(Boolean);
  let failed = false;
  for (const [size, kind, w, h] of SIZES) {
    if (want.length && want.indexOf(size) < 0) continue;
    const touch = kind === 'phone';
    await (touch ? phone : desktop)(w, h);
    await page('dev-life', 1200);
    for (const [tag, fx] of FIXTURES) {
      await ev(fs.readFileSync(path.join(root, 'tools/fixtures/' + fx + '.js'), 'utf8'));
      const boot = await ev(`window.__errs = window.__errs || []; if (!window.__errHook) { window.__errHook = true; const ce = console.error;
        console.error = (...a) => { window.__errs.push(a.map(String).join(' ')); ce.apply(console, a); };
        window.addEventListener('error', (e) => window.__errs.push(String(e.message))); }
        I18N.set('en'); Cards.clear(); Tabs.close(); Game.continueLife(FIXTURES[${JSON.stringify(fx)}]()); S.nextId = Math.max(S.nextId, 500);
        PauseMenu.set('bubbles', false); Clock.ensure(); Career.ensure(); MarketChart.sel = null; MarketChart.pick = null; 'ok'`);
      if (boot !== 'ok') { log(size + ' ' + tag + ': boot ' + boot); failed = true; continue; }

      const take = async (screen, js, wait, check) => {
        if (js) {
          const r = await ev(js);
          if (typeof r === 'string' && r.indexOf('EXC') === 0) { log(size + ' ' + tag + ' ' + screen + ': ' + r); failed = true; }
        }
        await ev(`(() => { const b = document.getElementById('banner'); if (b) b.hidden = true; return 'ok'; })()`);
        await sleep(wait || 400);
        if (check) {
          const n = await ev(check);
          if (!n) { log(size + ' ' + tag + ' ' + screen + ': empty (' + check + ')'); failed = true; }
        }
        const name = size + '-' + tag + '-' + screen;
        await shot(name);
        if (process.env.CAREER_DOCS && DOCS.indexOf(name) >= 0) {
          const r2 = await send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: w, height: h, scale: DOCS_SCALE[size] / (touch ? 2 : 1) } });
          fs.mkdirSync(DOCS_DIR, { recursive: true });
          fs.writeFileSync(path.join(DOCS_DIR, 'career-' + name + '.png'), Buffer.from(r2.result.data, 'base64'));
        }
      };
      const body = `document.querySelector('#sheet .sheetBody')`;
      const click = (sel) => `(() => { const b = document.querySelector(${JSON.stringify(sel)}); if (!b) return 'EXC: no ' + ${JSON.stringify(sel)}; b.click(); return 'ok'; })()`;

      // the 💼 tab: the job, the profile, the market (a year read, then a history mark)
      await take('job', `CareerTab.view = 'job'; Tabs.open('career'); 'ok'`, 500, `${body}.querySelectorAll('.ckJob .tRow').length`);
      if (size === 'phone') await take('job-2', `${body}.scrollTop = 620; 'ok'`, 300);
      await take('profile', `CareerTab.open('profile'); 'ok'`, 400, `${body}.querySelectorAll('.pfJobs li').length`);
      await take('market', `CareerTab.open('market'); (() => { const c = document.querySelector('.mcCanvas'); const r = c.getBoundingClientRect();
        c.dispatchEvent(new PointerEvent('pointerdown', { clientX: r.left + r.width * 0.55, clientY: r.top + r.height * 0.4, bubbles: true, pointerType: 'touch' }));
        c.dispatchEvent(new PointerEvent('pointerup', { bubbles: true })); return 'ok'; })()`, 400, `document.querySelectorAll('.mcVal').length`);
      await take('market-news', `(() => { const c = document.querySelector('.mcCanvas'); const r = c.getBoundingClientRect(); const B = MarketChart.B;
        const ev = MarketChart.events(); const m = ev[ev.length - 1]; const x = MarketChart.x(m.y, B);
        c.dispatchEvent(new PointerEvent('pointerdown', { clientX: r.left + x, clientY: r.top + B.h - B.b + 8, bubbles: true, pointerType: 'touch' }));
        c.dispatchEvent(new PointerEvent('pointerup', { bubbles: true })); return MarketChart.pick.event !== undefined ? 'ok' : 'EXC: no mark picked'; })()`, 300);
      // the 📚 tab
      await take('learn', `Tabs.open('learn'); 'ok'`, 500, `${body}.querySelectorAll('.lnSkill').length`);
      if (size === 'phone') await take('learn-2', `${body}.scrollTop = 700; 'ok'`, 300);

      // an offer by the cheat (Shift+O), then one rolled here; the offers' list and the comparison
      if (tag === '2016') {
        await ev(`Tabs.close(); 'ok'`);
        await key('O', 'KeyO', 8);
        await sleep(300);
        const n = await ev(`S.career.offers.length`);
        log(size + ': offers after Shift+O: ' + n);
        if (!n) { log(size + ': Shift+O gave no offer'); failed = true; }
      }
      const oid = await ev(`(() => { Cards.clear(); const o = Offers.receive(Offers.roll({ title: S.job.title === 'middle' ? 'senior' : S.job.title, source: 'cheat' }));
        o.salary = Math.round(S.job.salary * 1.18 / 100) * 100; return o.id; })()`);
      await take('offers', `CareerTab.open('offers'); 'ok'`, 400, `${body}.querySelectorAll('.ckOffer').length`);
      await take('compare', `OfferCompare.open(${JSON.stringify(oid)}); 'ok'`, 500, `document.querySelectorAll('#cards .ocTable tbody tr').length`);
      if (size === 'phone') await take('compare-2', `document.querySelector('#cards .card').scrollTop = 700; 'ok'`, 300);
      // ask for more money (a reply card comes back, or the offer is lost: then roll one more)
      await ev(`(() => { const b = Array.from(document.querySelectorAll('#cards .choice')).find((x) => /more money/.test(x.textContent)); if (b) b.click(); return 'ok'; })()`);
      await sleep(CARD_ARM_SAFE);
      await take('compare-ask', null, 300);

      // the interview, by clicks through the cards
      await ev(`Cards.clear(); OfferCompare.close = null; 'ok'`);
      await ev(`OfferCompare.open(S.career.offers.filter((o) => !o.direct).pop().id); 'ok'`);
      await sleep(CARD_ARM_SAFE);
      const pickChoice = async (re) => ev(`(() => { const b = Array.from(document.querySelectorAll('#cards .cardWrap:last-child .choice')).find((x) => ${re}.test(x.textContent) && !x.disabled);
        if (!b) return 'EXC: no choice ' + ${JSON.stringify(String(re))}; b.click(); return 'ok'; })()`);
      let r = await pickChoice(/interview/);
      if (r !== 'ok') { log(size + ' ' + tag + ': ' + r); failed = true; }
      await sleep(CARD_ARM_SAFE);
      await take('chat', null, 200, `document.querySelectorAll('#cards .card').length`);
      await pickChoice(/chat/);
      await sleep(CARD_ARM_SAFE);
      await take('impression', null, 200, `document.querySelectorAll('#cards .ivBar').length`);
      await pickChoice(/questions|answer/);
      await sleep(CARD_ARM_SAFE);
      let qn = 0;
      for (let guard = 0; guard < 12; guard++) {
        const t = await ev(`(() => { const h = document.querySelector('#cards .cardWrap:last-child h2'); return h ? h.textContent : ''; })()`);
        if (/^Question/.test(t)) {
          if (!qn) await take('question', null, 150);
          qn++;
          // the hinted answer when there is one, else the first
          await ev(`(() => { const b = document.querySelector('#cards .cardWrap:last-child .choice.hinted') || document.querySelector('#cards .cardWrap:last-child .choice'); b.click(); return 'ok'; })()`);
          await sleep(CARD_ARM_SAFE);
          if (qn === 1) await take('answer', null, 150);
          // the 2025 run shows the kind no: the result's draw is made to fail (in this page only)
          if (tag === '2025') await ev(`window.__chance = Rng.chance; Rng.chance = () => false; 'ok'`);
          await pickChoice(/Next/);
          if (tag === '2025') await ev(`Rng.chance = window.__chance; 'ok'`);
          await sleep(CARD_ARM_SAFE);
        } else break;
      }
      await take('result', null, 200, `document.querySelectorAll('#cards .card').length`);
      log(size + ' ' + tag + ': interview ' + qn + ' questions · ' + (await ev(`document.querySelector('#cards .cardWrap:last-child h2').textContent`)) + ' · job ' +
        (await ev(`S.job.company + ' ' + S.job.title`)));
      await ev(`Cards.clear(); InterviewUI.close = null; 'ok'`);

      // a promotion and a layoff to answer (set in this page only), then a direct offer (no interview) taken
      if (tag === '2016') {
        await take('promotion', `S.career.promotion = { options: ['senior'], at: S.hour }; S.career.layoff = { at: S.hour, package: S.job.salary * 2 }; CareerTab.open('job'); ${body}.scrollTop = 0; 'ok'`, 400,
          `document.querySelectorAll('[data-promote]').length`);
        await ev(click('[data-promote]'));
        await ev(click('[data-layoff="stay"]'));
        await sleep(200);
        const ok = await ev(`S.job.title === 'senior' && !S.career.layoff && !S.career.promotion`);
        if (!ok) { log(size + ': the promotion or the layoff did not land'); failed = true; }
        await take('ru', `I18N.set('ru'); CareerTab.open('job'); 'ok'`, 400);
        await ev(`I18N.set('en'); 'ok'`);
      }
      await ev(`Tabs.close(); Cards.clear(); 'ok'`);
    }
    const errs = await ev(`window.__errs`);
    if (errs && errs.length) { log(size + ': page errors: ' + errs.join(' | ')); failed = true; }
  }
  if (failed) throw new Error('career-shots: something failed (see above)');
};
