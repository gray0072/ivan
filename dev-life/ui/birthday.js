'use strict';

// Dev Life — ui/birthday.js: the birthday report and its Details book (spec/screens.md › The birthday report), a full
// screen in #screen. The report: the cake with the age's candles (a tap blows them out), the year's photo as a
// polaroid (render/photo.js, with the shutter's sound), the title and the employer; the year in a few lines — the
// money, the career, the body, the people — and its three highlights; the wheel of life with last year's shape as a
// ghost and the Life Balance; the Life Dreams' progress; the chapter's goals (★ or "not this time"); **Details** and
// **Continue**. Details: the hours of the year by activity (a stacked bar and the hours against last year), the
// meters month by month (small charts), money in and out (and what the kids took) and the net worth by month, the weight, the skills gained,
// the dreams and the goals, three gentle hints from the data, the year's events. Charts are SVG drawn at the width
// they get (phone-friendly), each mark with its value as a tooltip. On the 50th birthday Continue opens the Memoir,
// which puts the life into the Life Gallery when it closes. Numbers come from Goals.report() and the year log
// (sim/goals.js, sim/yearlog.js). Owner: session 5 · track C (reports UI). Contract: spec/contracts.md › UI.
//
//   Birthday.open(rep?)      the report of the last birthday (rep = Goals.report() by default)
//   Birthday.details()       the Details book of the same year · Birthday.close() · Birthday.isOpen()
//   Birthday.onClose = fn    called once when the report closes (game.js: the time runs on)
//   Birthday.short(n) → '12k' | '1.3M'   a big number for an axis or a tight cell (ui/gallery.js)
//
// The opening is game.js's (the integrator's): on the Bus's `birthday` the hour's step ends, the birthday slot is
// saved, the time pauses (unless Auto-pause: None) and Birthday.open() shows the report (Shift+B too).

const Birthday = (() => {
  const esc = (s) => Glossary.esc(s);
  const K = () => GoalsTab.kit;
  let rep = null, view = 'report', blown = false, raf = 0, t0 = 0;

  // ---------- the cake ----------

  function cake(cv, t) {
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    const w = cv.clientWidth, h = cv.clientHeight;
    if (!w || !h) return;
    if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    const g = cv.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    const cx = w / 2, base = h * 0.92, cw = Math.min(w * 0.8, h * 1.1);
    // the plate, two tiers, the icing's drips
    g.fillStyle = '#e9e4da'; g.beginPath(); g.ellipse(cx, base, cw * 0.58, h * 0.05, 0, 0, Math.PI * 2); g.fill();
    const tier = (y, tw, th, col, icing) => {
      g.fillStyle = col; g.fillRect(cx - tw / 2, y - th, tw, th);
      g.beginPath(); g.ellipse(cx, y, tw / 2, th * 0.12, 0, 0, Math.PI); g.fill();
      g.fillStyle = icing;
      g.beginPath(); g.ellipse(cx, y - th, tw / 2, th * 0.14, 0, 0, Math.PI * 2); g.fill();
      for (let i = 0; i < 7; i++) {
        const x = cx - tw / 2 + tw * (i + 0.5) / 7, d = th * (0.25 + ((i * 37) % 5) * 0.06);
        g.beginPath(); g.ellipse(x, y - th + d / 2, tw * 0.045, d / 2 + 2, 0, 0, Math.PI * 2); g.fill();
      }
      g.fillRect(cx - tw / 2, y - th, tw, th * 0.12);
    };
    tier(base - h * 0.02, cw, h * 0.26, '#c98c63', '#fbeee0');
    tier(base - h * 0.30, cw * 0.68, h * 0.2, '#e7a7b4', '#fff6f2');
    // the candles: the age's digits as two number candles
    const top = base - h * 0.5;
    const digits = String(rep ? rep.age : '').split('');
    const ch = h * 0.24, gap = ch * 0.62;
    g.font = '800 ' + Math.round(ch) + 'px ' + getComputedStyle(document.body).fontFamily;
    g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    digits.forEach((d, i) => {
      const x = cx + (i - (digits.length - 1) / 2) * gap;
      g.lineWidth = 3; g.strokeStyle = '#fff'; g.strokeText(d, x, top);
      g.fillStyle = ['#5f9ac8', '#f2b15a', '#6cc58f'][i % 3]; g.fillText(d, x, top);
      g.strokeStyle = '#3a3030'; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(x, top - ch * 0.72); g.lineTo(x, top - ch * 0.86); g.stroke();
      const fy = top - ch * 0.98;
      if (!blown) {
        const f = 1 + Math.sin(t * 9 + i * 2) * 0.12;
        const glow = g.createRadialGradient(x, fy, 0, x, fy, ch * 0.5);
        glow.addColorStop(0, 'rgba(255, 210, 120, 0.55)'); glow.addColorStop(1, 'rgba(255, 210, 120, 0)');
        g.fillStyle = glow; g.fillRect(x - ch * 0.5, fy - ch * 0.5, ch, ch);
        g.fillStyle = '#ffb347'; g.beginPath(); g.ellipse(x, fy, ch * 0.07, ch * 0.14 * f, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#fff3c4'; g.beginPath(); g.ellipse(x, fy + ch * 0.03, ch * 0.035, ch * 0.07 * f, 0, 0, Math.PI * 2); g.fill();
      } else if (t - blown < 2.5) {
        const k = (t - blown) / 2.5;
        g.strokeStyle = 'rgba(200, 200, 210, ' + (0.6 * (1 - k)).toFixed(2) + ')'; g.lineWidth = 2;
        g.beginPath(); g.moveTo(x, fy + ch * 0.1);
        for (let j = 1; j <= 6; j++) g.lineTo(x + Math.sin(t * 3 + j) * ch * 0.08 * j / 3, fy + ch * 0.1 - j * ch * 0.12 * (0.5 + k));
        g.stroke();
      }
    });
  }
  function animate() {
    cancelAnimationFrame(raf);
    const step = (now) => {
      const cv = document.querySelector('#screen .rpCake');
      if (!cv || !isOpen()) { raf = 0; return; }
      const t = (now - t0) / 1000;
      cake(cv, t);
      if (!blown || t - blown < 2.6) raf = requestAnimationFrame(step);
      else raf = 0;
    };
    raf = requestAnimationFrame(step);
  }

  // ---------- the report ----------

  function lineRow(icon, name, html) { return '<div class="rpLine"><span class="rpIco">' + icon + '</span><span class="rpLn">' + trh(name) + '</span><span class="rpLv">' + html + '</span></div>'; }
  const deltaHtml = (d, unit, invert) => (d === null || d === undefined ? '' : ' <span class="' + (d === 0 ? 'flat' : (d > 0) !== !!invert ? 'up' : 'down') + '">' + (d > 0 ? '▲' : d < 0 ? '▼' : '') + ' ' + esc(fmtDelta(d, unit === 'kg' ? 1 : 0)) + (unit ? ' ' + esc(tr(unit)) : '') + '</span>');

  function lines(r) {
    const L = r.lines || {}, k = K();
    const out = [];
    out.push(lineRow('💰', 'Money', trh('net worth {n}', { n: fmtMoney(L.worth || 0) }) + deltaHtml(L.worthD)));
    if (L.title) {
      out.push(lineRow('💼', 'Career', esc(k.titleName(L.title)) + (L.salary ? ' · ' + trh('{n} a month', { n: fmtMoney(L.salary) }) : '') +
        (L.best ? ' · ' + trh('best skill: {skill}', { skill: k.skillName(L.best) }) : '')));
    } else if (L.best) out.push(lineRow('🎓', 'Studies', trh('best skill: {skill}', { skill: k.skillName(L.best) })));
    const body = [];
    if (L.kgD !== null && L.kgD !== undefined) body.push(trh('weight') + deltaHtml(L.kgD, 'kg', true));
    if (L.fitness !== undefined) body.push(trh('Fitness {n}', { n: L.fitness }));
    if (L.sick !== undefined) body.push(L.sick ? trh('{n} days ill', { n: L.sick }) : trh('never ill'));
    out.push(lineRow('💪', 'Body', body.join(' · ')));
    const ppl = [];
    if (L.love !== null && L.love !== undefined) ppl.push(trh('Love: {w}', { w: k.people(L.love) }));
    if (L.kids !== null && L.kids !== undefined) ppl.push(trh('Kids: {w}', { w: k.people(L.kids) }));
    if (L.friends !== undefined) ppl.push(trh('Friends: {w}', { w: k.people(L.friends) }));
    out.push(lineRow('🤝', 'People', ppl.join(' · ')));
    return out.join('');
  }

  function dreamsHtml(list) {
    return list.map((d) => {
      const def = K().find(DREAMS, d.id) || { icon: '', name: d.id };
      const st = d.done ? '<b class="rpDone">' + trh('Came true') + ' ★</b>' : d.missed ? '<span class="rpMiss">' + trh('Not this time') + '</span>' : '<span class="rpPct">' + fmtNum(Math.round(d.p * 100)) + '%</span>';
      return '<div class="rpDreamLine"><span>' + def.icon + ' ' + esc(tr(def.name)) + '</span>' + K().bar(d.p, d.done ? 'ok' : '') + st + '</div>';
    }).join('');
  }
  function goalsHtml(list, n) {
    const kinds = { career: '💼', health: '❤️', life: '🏠' };
    return '<p class="hint small">' + trh('Chapter {n}: {name}', { n, name: K().chapterName(n) }) + '</p>' + list.map((g) => {
      const st = g.state === 'done' ? '<b class="rpDone">★</b>' : g.state === 'missed' ? '<span class="rpMiss">' + trh('not this time') + '</span>' : '<span class="rpPct">' + fmtNum(Math.round(g.p * 100)) + '%</span>';
      return '<div class="rpDreamLine"><span>' + kinds[g.kind] + ' ' + esc(K().goalName(g.id)) + '</span>' + (g.state ? '<i></i>' : K().bar(g.p)) + st + '</div>';
    }).join('');
  }

  function reportHtml(r) {
    const k = K();
    const y = r.year;
    if (!y) return '<p class="hint">' + trh('The first report comes on your next birthday.') + '</p><div class="btnRow center"><button type="button" class="primary" data-go="continue">' + trh('Continue') + '</button></div>';
    const L = r.lines || {};
    const who = L.title ? trh('{title} at {company}', { title: k.titleName(L.title), company: L.company || '' }) : y.n && y.n.uni === 'studying' ? trh('A student') : '';
    const end = r.age >= STORY_END_AGE;
    const hl = (r.hl || []).map((f) => '<li>' + k.fact(f) + '</li>').join('');
    const bd = r.balancePrev === null || r.balancePrev === undefined ? null : Math.round(r.balance) - Math.round(r.balancePrev);
    return '<div class="rpBdTop">' +
        '<div class="rpBdArt"><button type="button" class="rpCakeBtn" data-go="blow" aria-label="' + esc(tr('Blow out the candles')) + '"><canvas class="rpCake"></canvas></button>' +
        '<div class="rpBdPhoto rpFlash">' + k.photo(0, 'rpBig') + '</div></div>' +
        '<div class="rpBdText"><p class="rpWho">' + who + '</p>' + lines(r) +
          (hl ? '<h3>' + trh("The year's highlights") + '</h3><ul class="rpHl">' + hl + '</ul>' : '') + '</div>' +
      '</div>' +
      '<div class="rpBdGrid">' +
        '<section class="rpBox"><h3>' + trh('The wheel of life') + '</h3><div class="rpWheelBox">' + k.wheel(r.wheel, { ghost: r.wheelPrev }) +
          '<div class="rpBal"><span>' + trh('Life Balance') + '</span><b>' + fmtNum(Math.round(r.balance || 0)) + '</b>' + (bd === null ? '' : deltaHtml(bd)) +
          (r.wheelPrev ? '<small class="hint">' + trh('the dashed line is last year') + '</small>' : '') + '</div></div></section>' +
        '<section class="rpBox"><h3>' + trh('Life Dreams') + '</h3>' + (r.dreams.length ? dreamsHtml(r.dreams) : '<p class="hint">' + trh('No Life Dreams chosen yet.') + '</p>') +
          '<h3>' + trh('This chapter') + '</h3>' + goalsHtml(r.goals, (y.goals && y.goals.n) || S.chapter) + '</section>' +
      '</div>' +
      '<div class="btnRow center rpBtns"><button type="button" class="ghost" data-go="details">' + trh('Details') + '</button>' +
        '<button type="button" class="primary" data-go="continue">' + (end ? trh('Read the Memoir') : trh('Continue')) + '</button></div>';
  }

  // ---------- Details: the charts (SVG at the width they get) ----------

  const svgEsc = (s) => esc(String(s));
  const monthOf = (ym) => monthShort(+String(ym).slice(5, 7));
  // a line chart: series [{ name, values: [n | null], cls }], one scale (min..max), the months under it
  function lineSvg(w, h, months, series, min, max, fmt) {
    const padL = 34, padR = 8, padT = 8, padB = 18;
    const n = months.length;
    const X = (i) => padL + (n <= 1 ? 0 : i * (w - padL - padR) / (n - 1));
    const Y = (v) => padT + (h - padT - padB) * (1 - (v - min) / Math.max(1e-9, max - min));
    let s = '<svg class="rpSvg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '">';
    for (const v of [min, (min + max) / 2, max]) s += '<line class="gGrid" x1="' + padL + '" x2="' + (w - padR) + '" y1="' + Y(v).toFixed(1) + '" y2="' + Y(v).toFixed(1) + '"/><text class="gAx" x="' + (padL - 4) + '" y="' + (Y(v) + 3.5).toFixed(1) + '" text-anchor="end">' + svgEsc(fmt(v)) + '</text>';
    const every = Math.max(1, Math.ceil(n / Math.max(2, Math.floor((w - padL) / 34))));
    months.forEach((m, i) => { if ((i % every === 0 && n - 1 - i >= every * 0.6) || i === n - 1) s += '<text class="gAx" x="' + X(i).toFixed(1) + '" y="' + (h - 4) + '" text-anchor="middle">' + svgEsc(monthOf(m)) + '</text>'; });
    for (const se of series) {
      const p = se.values.map((v, i) => (v === null || v === undefined ? null : X(i).toFixed(1) + ',' + Y(v).toFixed(1))).filter(Boolean);
      if (p.length) s += '<polyline class="gLine ' + (se.cls || '') + '" points="' + p.join(' ') + '"/>';
      se.values.forEach((v, i) => { if (v !== null && v !== undefined) s += '<circle class="gHit" cx="' + X(i).toFixed(1) + '" cy="' + Y(v).toFixed(1) + '" r="7"><title>' + svgEsc(monthOf(months[i]) + ' · ' + (se.name ? se.name + ' ' : '') + fmt(v)) + '</title></circle>'; });
      const last = se.values.length - 1;
      if (se.values[last] !== null && se.values[last] !== undefined) s += '<circle class="gDot ' + (se.cls || '') + '" cx="' + X(last).toFixed(1) + '" cy="' + Y(se.values[last]).toFixed(1) + '" r="3.5"/>';
    }
    return s + '</svg>';
  }
  // money in and out by month: two bars a month on one scale
  function inOutSvg(w, h, months) {
    const padL = 44, padR = 6, padT = 8, padB = 18;
    const n = months.length;
    const max = Math.max(1, ...months.map((m) => Math.max(m.in || 0, m.out || 0)));
    const cw = (w - padL - padR) / Math.max(1, n), bw = Math.max(2, Math.min(12, cw * 0.36));
    const Y = (v) => padT + (h - padT - padB) * (1 - v / max);
    let s = '<svg class="rpSvg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '">';
    for (const v of [0, max / 2, max]) s += '<line class="gGrid" x1="' + padL + '" x2="' + (w - padR) + '" y1="' + Y(v).toFixed(1) + '" y2="' + Y(v).toFixed(1) + '"/><text class="gAx" x="' + (padL - 4) + '" y="' + (Y(v) + 3.5).toFixed(1) + '" text-anchor="end">' + svgEsc(short(v)) + '</text>';
    const every = Math.max(1, Math.ceil(n / Math.max(2, Math.floor((w - padL) / 34))));
    months.forEach((m, i) => {
      const x = padL + cw * i + cw / 2;
      const bar = (v, dx, cls, name) => {
        const y = Y(v || 0), hh = Math.max(1, Y(0) - y);
        return '<rect class="' + cls + '" x="' + (x + dx).toFixed(1) + '" y="' + (Y(0) - hh).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + hh.toFixed(1) + '" rx="2"><title>' + svgEsc(monthOf(m.ym) + ' · ' + name + ' ' + fmtMoney(v || 0)) + '</title></rect>';
      };
      s += bar(m.in, -bw - 1, 'gIn', tr('in')) + bar(m.out, 1, 'gOut', tr('out'));
      if ((i % every === 0 && n - 1 - i >= every * 0.6) || i === n - 1) s += '<text class="gAx" x="' + x.toFixed(1) + '" y="' + (h - 4) + '" text-anchor="middle">' + svgEsc(monthOf(m.ym)) + '</text>';
    });
    return s + '</svg>';
  }
  // 12 400 → "12k", 1 250 000 → "1.3M" (the axes only)
  function short(v) {
    const a = Math.abs(v);
    if (a >= 1e6) return fmtNum(v / 1e6, a >= 1e7 ? 0 : 1) + 'M';
    if (a >= 1e4) return fmtNum(Math.round(v / 1e3)) + 'k';
    return fmtNum(Math.round(v));
  }
  // the hours of the year: one stacked bar (sleep left out: the other hours are the life)
  const HOUR_ACTS = ['work', 'classes', 'study', 'side', 'family', 'friends', 'sport', 'hobby', 'chores', 'commute'];
  function hoursSvg(w, hours) {
    const h = 26;
    const total = HOUR_ACTS.reduce((t, a) => t + (hours[a] || 0), 0) || 1;
    let x = 0, s = '<svg class="rpSvg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '">';
    for (const a of HOUR_ACTS) {
      const v = hours[a] || 0;
      if (v <= 0) continue;
      const bw = v / total * w;
      const def = K().find(ACTIVITIES, a);
      s += '<rect x="' + (x + 1).toFixed(1) + '" y="0" width="' + Math.max(0.5, bw - 2).toFixed(1) + '" height="' + h + '" rx="4" fill="' + (def ? def.color : '#888') + '"><title>' + svgEsc(K().actName(a) + ' · ' + tr('{n} h', { n: K().fmtH(v) })) + '</title></rect>';
      x += bw;
    }
    return s + '</svg>';
  }

  function hints(y, prev) {
    const out = [];
    const months = y.months || [];
    // the lowest meter of the year
    const avg = {};
    for (const id of METER_IDS) {
      const v = months.map((m) => m.m && m.m[id]).filter((x) => typeof x === 'number');
      if (v.length) avg[id] = v.reduce((a, b) => a + b, 0) / v.length;
    }
    let low = null;
    for (const id of Object.keys(avg)) if (id !== 'kids' && (!low || avg[id] < avg[low])) low = id;
    const MH = { back: 'Your back and eyes suffered most this year: a better chair, or half an hour of sport, would help.',
      rest: 'Rest was the lowest this year: an hour more of sleep on weekdays would lift it.',
      calm: 'Calm was the lowest this year: fewer extra hours at work and a hobby would lift it.',
      fitness: 'Fitness was the lowest this year: two hours of sport a week would lift it.',
      friends: 'Friends was the lowest this year: an evening with friends every week keeps them close.',
      love: 'Love was the lowest this year: time together every week keeps it warm.',
      energy: 'Energy was the lowest this year: sleep, sport and good food give more of it.' };
    if (low && avg[low] < 60) {
      const m = K().find(METERS, low);
      out.push(MH[low] ? trh(MH[low]) : trh('{meter} was the lowest this year. Its Why? sheet shows what helps.', { meter: m ? tr(m.name) : low }));
    }
    // money
    const mi = (y.money && y.money.in) || 0, mo = (y.money && y.money.out) || 0;
    if (mi > 0) {
      const rate = Math.round((mi - mo) / mi * 100);
      if (rate < 0) out.push(trh('You spent more than came in this year. A look at the fixed costs in 💰 may help.'));
      else if (rate >= 20) out.push(trh('You saved {n}% of what came in. With a cushion of a few months put aside, the rest could grow in a fund.', { n: rate }));
      else out.push(trh('You saved {n}% this year. A little put aside every month adds up.', { n: rate }));
    }
    // the hours
    const H = y.hours || {};
    if ((H.sport || 0) < 100) out.push(trh('Only {n} hours of sport this year. Two hours a week keeps Fitness up.', { n: K().fmtH(H.sport || 0) }));
    else if ((H.friends || 0) + (H.family || 0) < 300) out.push(trh('Few hours with friends and family this year. An evening a week makes a difference.'));
    else if (prev && prev.hours && (H.work || 0) > (prev.hours.work || 0) * 1.15) out.push(trh('You worked much more than the year before. Keep an eye on Rest and Calm.'));
    else out.push(trh('Your week looks well balanced. Keep it up!'));
    return out.slice(0, 3);
  }

  function detailsHtml(r) {
    const y = r.year, prev = r.prev, k = K();
    if (!y) return '<p class="hint">' + trh('The first report comes on your next birthday.') + '</p>';
    const H = y.hours || {}, PH = (prev && prev.hours) || null;
    const acts = HOUR_ACTS.filter((a) => (H[a] || 0) > 0).sort((a, b) => (H[b] || 0) - (H[a] || 0));
    const hourRows = acts.map((a) => {
      const def = k.find(ACTIVITIES, a);
      const d = PH ? Math.round((H[a] || 0) - (PH[a] || 0)) : null;
      return '<div class="rpHourRow"><i class="rpSw" style="background:' + (def ? def.color : '#888') + '"></i><span>' + (def ? def.icon : '') + ' ' + esc(k.actName(a)) + '</span><b>' + trh('{n} h', { n: k.fmtH(H[a]) }) + '</b>' +
        (d === null ? '<span></span>' : '<span class="' + (d === 0 ? 'flat' : d > 0 ? 'up' : 'down') + '">' + esc(fmtDelta(d)) + '</span>') + '</div>';
    }).join('');
    // the meters: a small chart each
    const months = (y.months || []);
    const meters = METERS.filter((m) => months.some((x) => x.m && typeof x.m[m.id] === 'number'));
    const meterCells = meters.map((m) => {
      const last = months[months.length - 1] && months[months.length - 1].m ? months[months.length - 1].m[m.id] : null;
      return '<div class="rpMini"><div class="rpMiniHead"><span>' + m.icon + ' ' + esc(tr(m.name)) + '</span><b>' + (last === null || last === undefined ? '–' : fmtNum(last)) + '</b></div><div class="rpChart" data-chart="meter" data-id="' + m.id + '"></div></div>';
    }).join('');
    // the skills: the year's levels against the year before
    const sk = y.skills || {}, psk = (prev && prev.skills) || {};
    const skills = Object.keys(sk).sort((a, b) => sk[b] - sk[a] || SKILL_IDS.indexOf(a) - SKILL_IDS.indexOf(b));
    const skillRows = skills.map((id) => {
      const d = sk[id] - (psk[id] || 0);
      return '<div class="rpSkill"><span>' + esc(k.skillName(id)) + '</span>' + k.bar(sk[id] / 10) + '<b>' + sk[id] + '</b>' +
        (d ? '<span class="' + (d > 0 ? 'up' : 'down') + '">' + esc(fmtDelta(d)) + '</span>' : '<span></span>') + '</div>';
    }).join('');
    const facts = (y.facts || []).map((f) => GoalsTab.kit.fact(Goals.factText(f))).map((x) => '<li>' + x + '</li>').join('');
    const sleep = H.sleep ? '<p class="hint small">' + trh('And {n} hours of sleep.', { n: k.fmtH(H.sleep) }) + '</p>' : '';
    const yd = (y.dreams || []).map((d) => ({ id: d[0], p: d[1], done: d[2] === 1, missed: d[2] === -1 }));
    return '<p class="hint">' + trh('The year from age {a} to age {b}.', { a: Math.max(0, (y.turned || r.age) - 1), b: y.turned || r.age }) + '</p>' +
      '<section class="rpBox"><h3>' + trh('The hours of the year') + '</h3><div class="rpChart" data-chart="hours"></div><div class="rpHours">' + hourRows + '</div>' + sleep +
        (PH ? '<p class="hint small">' + trh('▲▼ against the year before.') + '</p>' : '') + '</section>' +
      '<section class="rpBox"><h3>' + trh('Money, month by month') + '</h3><div class="legend"><span class="lIn">' + trh('in') + '</span><span class="lOut">' + trh('out') + '</span></div>' +
        '<div class="rpChart" data-chart="inout"></div>' +
        (y.money && y.money.kids > 0 ? '<p class="hint small">' + trh('The kids took {n} of it this year: clothes, kindergarten, school, tutors, clubs, the help at university.', { n: fmtMoney(y.money.kids) }) + '</p>' : '') +
        '<div class="rpTwo"><div><h4>' + trh('Net worth') + '</h4><div class="rpChart" data-chart="worth"></div></div><div><h4>' + trh('Weight, kg') + '</h4><div class="rpChart" data-chart="kg"></div></div></div></section>' +
      '<section class="rpBox"><h3>' + trh('The meters, month by month') + '</h3><div class="rpMinis">' + meterCells + '</div></section>' +
      '<div class="rpBdGrid">' +
        '<section class="rpBox"><h3>' + trh('Skills') + '</h3>' + (skillRows || '<p class="hint">' + trh('No skills yet.') + '</p>') + '</section>' +
        '<section class="rpBox"><h3>' + trh('Goals') + '</h3>' + (yd.length ? dreamsHtml(yd) : '') + goalsHtml(r.goals, (y.goals && y.goals.n) || S.chapter) + '</section>' +
      '</div>' +
      '<section class="rpBox"><h3>' + trh('Hints') + '</h3><ul class="rpHints">' + hints(y, prev).map((x) => '<li>' + x + '</li>').join('') + '</ul></section>' +
      (facts ? '<section class="rpBox"><h3>' + trh('What happened') + '</h3><ul class="rpHl">' + facts + '</ul></section>' : '') +
      '<div class="btnRow center rpBtns"><button type="button" class="ghost" data-go="report">' + trh('Back to the report') + '</button>' +
        '<button type="button" class="primary" data-go="continue">' + (r.age >= STORY_END_AGE ? trh('Read the Memoir') : trh('Continue')) + '</button></div>';
  }

  function drawCharts(root) {
    const y = rep && rep.year;
    if (!y) return;
    const months = y.months || [];
    const yms = months.map((m) => m.ym);
    root.querySelectorAll('.rpChart').forEach((el) => {
      const w = Math.floor(el.clientWidth);
      if (!w) return;
      const c = el.dataset.chart;
      if (c === 'hours') el.innerHTML = hoursSvg(w, y.hours || {});
      else if (c === 'inout') el.innerHTML = inOutSvg(w, 150, months);
      else if (c === 'worth') {
        const v = months.map((m) => m.worth);
        const lo = Math.min(0, ...v), hi = Math.max(1, ...v);
        el.innerHTML = lineSvg(w, 120, yms, [{ name: '', values: v, cls: 'gA' }], lo, hi, short);
      } else if (c === 'kg') {
        const v = months.map((m) => m.kg);
        const lo = Math.floor(Math.min(...v) - 1), hi = Math.ceil(Math.max(...v) + 1);
        el.innerHTML = lineSvg(w, 120, yms, [{ name: '', values: v, cls: 'gA' }], lo, hi, (x) => fmtNum(x, x % 1 ? 1 : 0));
      } else if (c === 'meter') {
        const id = el.dataset.id;
        el.innerHTML = lineSvg(w, 70, yms, [{ name: '', values: months.map((m) => (m.m ? m.m[id] : null)), cls: 'gA' }], 0, 100, (x) => fmtNum(x));
      }
    });
  }

  // ---------- the screen ----------

  function render() {
    const r = rep;
    const title = view === 'details' ? trh('📊 The year in detail') : trh('🎂 Happy birthday, {name}! You are {n}.', { name: S ? S.hero.name : '', n: r ? r.age : '' });
    const el = K().screen('rpBday' + (view === 'details' ? ' rpDetails' : ''), title, view === 'details' ? detailsHtml(r) : reportHtml(r), click);
    if (view === 'report') {
      blown = false; t0 = performance.now();
      animate();
      if (r && r.year && r.year.photo) {
        requestAnimationFrame(() => {
          K().paintPhotos(el, [r.year.photo], { captions: (p) => p.year + ' · ' + tr('age {n}', { n: r.age }) });
          if (typeof Sounds !== 'undefined' && Sounds.play) Sounds.play('shutter');
        });
      }
    } else requestAnimationFrame(() => drawCharts(el));
    el.querySelector('.scrBody').scrollTop = 0;
    return el;
  }

  function click(e) {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.hasAttribute('data-close')) { close(); return; }
    const go = b.dataset.go;
    if (go === 'blow' && !blown) {
      blown = (performance.now() - t0) / 1000;
      animate();
      if (typeof Sounds !== 'undefined' && Sounds.play) Sounds.play('chime');
    } else if (go === 'details') { view = 'details'; render(); }
    else if (go === 'report') { view = 'report'; render(); }
    else if (go === 'continue') close(true);
  }

  function open(r) {
    if (!S) return null;
    try { rep = r || Goals.report(); } catch (e) { console.error('Birthday: no report', e); rep = null; }
    if (!rep) return null;
    view = 'report';
    return render();
  }
  function details(r) {
    if (r || !rep) { try { rep = r || Goals.report(); } catch (e) { return null; } }
    view = 'details';
    return render();
  }
  function isOpen() { return K().screenIs('rpBday'); }

  // closing: at the 50th birthday the Memoir comes next (and the life goes into the Gallery after it)
  function close(next) {
    const end = rep && rep.age >= STORY_END_AGE && rep.year;
    cancelAnimationFrame(raf); raf = 0;
    K().closeScreen();
    const fn = Birthday.onClose;
    Birthday.onClose = null;
    if (next && end) {
      let entry = null;
      try { entry = Gallery.entry(S); } catch (e) { console.error('Birthday: no Gallery entry', e); }
      if (entry) { Memoir.open(entry, { end: true, onClose: fn }); return; }
    }
    if (fn) fn();
  }

  window.addEventListener('resize', () => { if (isOpen() && view === 'details') drawCharts(document.getElementById('screen')); });
  I18N.onChange(() => { if (isOpen()) render(); });

  return { open, details, close, isOpen, onClose: null, hints, short };
})();
