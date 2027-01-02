/* Fills Aditya's own STEP daily journal (A4) and STEP passport (64 pages, A6) with what he typed in Study Shelf,
   and saves the filled page as PDF or image. The two PDFs are in tpl/, encrypted: this repo is public and they are not ours.
   The key comes from his private sheet through the sync (state cf.tk), so only his connected devices can open them.
   All positions are in PDF points from the top left. */
(function () {
  'use strict';
  var C = window.StepCore, doc = document, INK = '#1E3A8A', A4 = [595.5, 842.25], A6 = [297.638, 420.945], cache = {}, F = '"Kalam","Noto Sans Telugu","Noto Sans Devanagari",sans-serif';
  var WK = [8, 10, 12, 14, 16, 20, 22, 24, 26, 30, 32, 34, 36, 40, 42, 44, 46, 50, 52, 54, 56], ROW = [94.4, 134.1, 173.7, 213.4, 253.1, 292.8, 333.3];
  var MON = { '2027-01': [6, 209.7, 233.9, 258, 280.6], '2027-02': [18, 186.4, 210.6, 234.7, 257.3], '2027-03': [28, 186.4, 210.6, 234.7, 257.3], '2027-04': [38, 224.4, 244.2, 264.1, 284], '2027-05': [48, 224.4, 244.2, 264.1, 284] };
  var TAKEN = [['2027-01', 7, ['Geography', 'Economy', 'Science & Technology']], ['2027-02', 19, ['Environment', 'Polity', 'Modern History']], ['2027-03', 29, ['CSAT', 'Ancient, Medieval, Art & Culture', 'Mapping', 'Backlog cleared']], ['2027-04', 39, ['Revision 1: all subjects', 'Revision 2: Polity']], ['2027-05', 49, ['Revision 2: all subjects', 'Revision 3: all subjects']]];
  var SUBJ = ['Geography', 'Economy', 'Science & Technology', 'Environment', 'Polity', 'Modern History', 'CSAT', 'Ancient, Medieval, Art & Culture', 'Mapping'], SY = [89.2, 120.2, 150.6, 181, 211.6, 242, 272.5, 303, 333.4];
  function st() { return window.ssStep.state(); } function en() { return window.ssStep.engine(); }

  /* ---- what goes where: lists of small drawing steps ---- */
  function T(t, x, y, w, o) { t = String(t == null ? '' : t).trim(); return t ? Object.assign({ k: 't', t: t, x: x, y: y, w: w, s: 10, m: 6.5, n: 1, lh: 1.12 }, o || {}) : null; }
  function mid(t, x, y, s) { return T(t, x, y, 60, { s: s || 10, a: 'c' }); }
  function tick(x, y, s, half) { return { k: half ? 'h' : 'v', x: x, y: y, s: s }; }
  function ring(x, y, r, c, w) { return { k: 'o', x: x, y: y, r: r, c: c || INK, w: w || 1.6 }; }
  function two(t, x, w, y1, y2, s) { return T(t, x, y2 - 3, w, { s: s || 9.5, m: 6, n: 2, lh: (y2 - y1) / (s || 9.5), top: y1 - 3 }); }
  function pnList(t) { return String(t || '').split('\n').filter(function (l) { return l.trim(); }).map(function (l) { var m = /^\[(x| |~)\] ?(.*)$/.exec(l); return { d: m ? m[1] : ' ', t: m ? m[2] : l }; }); }

  function journal(k, ov) {
    ov = ov || {}; var S = st(), j = ov.j || S.j[k] || {}, e = en(), P = e.P, L = [], tg = ov.tg || (e.by[k] && k >= P.start ? e.targets(k) : []), h0 = ov.h0 != null ? ov.h0 : Math.round(e.dayMin(k) / 6) / 10, im = j.im;
    if (!im) Object.keys(S.j).sort().forEach(function (d) { if (d <= k && S.j[d].im) im = S.j[d].im; });
    L.push(T(C.dot(k).replace(/\./g, '/'), 86, 135.5, 76, { s: 12 })); L.push(ring([386.2, 197, 228.5, 260.5, 292, 322.8, 354.8][C.dow(k)], 131.6, 14.5, '#E8910C', 2.4));
    L.push(mid(Math.max(0, C.diff(P.exam, k)), 534.8, 135.8, 12.5)); L.push(T(j.af, 194, 176, 364, { s: 11 }));
    [280.2, 311.6, 343, 374.5, 405.8].forEach(function (y, i) {
      var a = pnList(j.pn)[i], b = tg[i]; if (a) { L.push(T(a.t, 62.5, y - 2.5, 224, { s: 10, m: 7, n: 2 })); if (a.d !== ' ') L.push(tick(45.2, y - 8.6, 8.5, a.d === '~')); }
      if (b) { L.push(T(b.t, 335, y - 2.5, 223, { s: 10, m: 7, n: 2 })); if (b.st === 'D' || b.st === 'P') L.push(tick(317.4, y - 8.6, 8.5, b.st === 'P')); }
    });
    L.push(mid(j.sc, 206, 441.5, 13)); L.push(mid(j.hr != null && j.hr !== '' ? j.hr : h0 || '', 478.5, 441.5, 13));
    [j.r1, j.r2, j.r3].forEach(function (t, i) { L.push(T(t, 67, [556, 590.5, 625.3][i] - 2, 206, { s: 10, m: 7, n: 2 })); });
    [j.br, j.df, j.fi].forEach(function (t, i) { L.push(T(t, 310, [539, 590.3, 642][i] - 2.5, 248, { s: 10, m: 7, n: 2 })); });
    L.push(T(j.pr, 199, 708.5, 345, { s: 10.5, m: 7, n: 2 })); L.push(T(j.ha, 140, 735.5, 170, { s: 10.5, m: 7, n: 2 })); L.push(T(j.st, 374, 735.5, 170, { s: 10.5, m: 7, n: 2 })); L.push(T(im, 276, 762.5, 268, { s: 10.5, m: 7, n: 2 }));
    return L.filter(Boolean);
  }
  function dayScores(w, L) {
    var S = st(); C.weekDays(w).forEach(function (d, i) { var j = S.j[d]; if (!j || w === 1 && i === 0 || w === 21 && i === 6) return; if (j.sc) L.push(mid(j.sc, 169, ROW[i] + 4.4, 13)); if (j.md) { L.push({ k: 'd', x: [209.2, 230.7, 252.6][j.md - 1], y: ROW[i] - .4, r: 9.4, c: '#F5B301' }); } });
  }
  function daysDone(list) { var S = st(), e = en(); return list.filter(function (d) { return (S.j[d] && S.j[d].sc) || e.dayMin(d) > 0; }).length; }
  function between(a, b) { var l = []; for (var d = a; d <= b; d = C.add(d, 1)) l.push(d); return l; }
  function tests(a, b) { var S = st(), r = []; for (var w = 1; w <= 20; w++) { var x = S.wk[w], d = C.weekDays(w)[6]; if (x && x.pc != null && x.pc !== '' && d >= a && d <= b) r.push(+x.pc); } return r; }
  function passport(p) {
    var S = st(), L = [], i, w = WK.indexOf(p) + 1, v = WK.indexOf(p - 1) + 1, g = S.pg || {}, me = g.me || {}, ed = g.end || {}, td = en().today();
    if (w) dayScores(w, L);
    else if (v) {
      var x = S.wk[v] || {}, ds = C.weekDays(v), n = daysDone(ds), over = td > ds[6];
      if (v === 21) { L.push(T(x.ec, 104, 107, 158)); L.push(T(x.rt, 114, 131, 148)); ['Admit card', 'Photo ID', 'Black pen'].forEach(function (t, q) { if ((x.kr || []).indexOf(t) >= 0) L.push(tick([50.4, 138.8, 215][q], 163.4, 7.5)); }); }
      else { L.push(T(x.sc, 76, 107, 72, { s: 10.5 })); L.push(T(x.pc != null && x.pc !== '' ? x.pc + '%' : '', 190, 107, 72, { s: 10.5 })); ['Not knowing', 'Misreading', 'Guessing'].forEach(function (t, q) { if ((x.lm || []).indexOf(t) >= 0) L.push(tick([50.4, 135.8, 216.6][q], 140.2, 7.5)); }); L.push(T(x.fx, 97, 168.5, 166, { s: 9.5, m: 6, n: 1 })); }
      L.push(two(x.wn, 37, 234, 222.7, 244.3)); L.push(two(x.cr, 37, 234, 288, 308.7)); if (n) L.push(mid(n, 94, 331, 11));
      var ok = x.ok || (over ? en().weekRow(v)[10] : ''); if (ok) L.push(tick(ok === 'On track' ? 149.4 : 228.7, 328.2, 7.5));
    } else if (p === 2) {
      L.push(T(me.nm, 139, 118.5, 122, { s: 11 })); L.push(T(me.at, 139, 153.5, 122, { s: 11 })); L.push(T(me.ts, 139, 188, 122, { s: 11 })); L.push(T(me.ct, 28, 217, 110, { s: 11 })); L.push(T(me.op, 151, 217, 110, { s: 11 })); L.push(two(me.wy, 28, 233, 278.6, 294));
    } else if (p === 5) SUBJ.forEach(function (s, q) { var z = S.sb[s] || {}; if (z.o) L.push(tick(167.3, SY[q], 9)); if (z.p) L.push(tick(236, SY[q] + 5, 9)); });
    else if (p === 58) for (i = 1; i <= 20; i++) { var t = S.wk[i]; if (t && t.pc != null && t.pc !== '') L.push(T(t.pc + '%', i < 11 ? 70 : 196, [91.2, 118, 145.6, 173.2, 200.8, 227.5, 255.1, 282.7, 309.4, 337][(i - 1) % 10] - 2, 62, { s: 11 })); }
    else if (p === 59) { var pts = []; for (i = 1; i <= 20; i++) { var q2 = S.wk[i]; if (q2 && q2.pc != null && q2.pc !== '') pts.push([67 + 10.48 * (i - 1), 328.4 - 2.558 * Math.max(0, Math.min(100, +q2.pc))]); } L.push({ k: 'g', p: pts }); }
    else if (p === 60) {
      var all = tests('2026-12-29', '2027-05-23'), rv = 0; ['2027-04', '2027-05'].forEach(function (m) { ((S.mo[m] || {}).sf || []).forEach(function (r) { if (/: all subjects$/.test(r)) rv++; }); });
      L.push(mid(daysDone(between('2026-12-29', '2027-05-22')) || '', 64.2, 83, 12)); L.push(mid(all.length || '', 144.5, 83, 12)); L.push(mid(rv || '', 225.4, 83, 12)); if (all.length) { L.push(T(all[0] + '%', 84, 134, 56)); L.push(T(Math.max.apply(null, all) + '%', 204, 134, 56)); }
      for (i = 1; i <= 7; i++) L.push(T(ed['a' + i], 37, [185.4, 213, 240.6, 267.3, 294.9, 322.5, 350.1][i - 1] - 2, 224, { s: 9.5, m: 6 }));
    } else if (p === 61) {
      L.push(T(ed.c1, 36, 139.8, 233, { s: 9.5, m: 6, n: 3, lh: 2.27 })); L.push(T(ed.hd, 36, 225.5, 233, { s: 9.5, m: 6, n: 3, lh: 2.2 })); L.push(two(ed.os, 36, 233, 272.5, 294)); L.push(T(ed.sg, 84, 315, 76, { s: 11 })); L.push(T(ed.dt, 192, 315, 76, { s: 10 }));
    } else Object.keys(MON).forEach(function (m) {
      var a = MON[m], o = S.mo[m] || {}; if (p !== a[0]) return; [o.g1, o.g2, o.g3].forEach(function (t, q) { L.push(T(t, 38, a[q + 1] + 11.5, 224, { s: 10, m: 6 })); }); L.push(T(o.hb, 28, a[4] + 33, 234, { s: 10, m: 6 }));
    });
    TAKEN.forEach(function (a) {
      if (p !== a[1]) return; var o = S.mo[a[0]] || {}, s = a[0] === '2027-01' ? '2026-12-29' : a[0] + '-01', e = a[0] === '2027-05' ? '2027-05-22' : C.add(C.add(a[0] + '-28', 5).slice(0, 8) + '01', -1), ts = tests(s, e), nd = daysDone(between(s, e));
      a[2].forEach(function (t, q) { if ((o.sf || []).indexOf(t) >= 0) L.push(tick(40.2, [87.3, 102.7, 118, 133.2][q], 7.5)); });
      if (nd) L.push(mid(nd, 71.9, 153, 12)); if (ts.length) { L.push(mid(ts.length, 153, 153, 12)); L.push(mid(Math.max.apply(null, ts) + '%', 233, 153, 12)); }
      L.push(two(o.wa, 36, 234, 225, 246.5)); L.push(two(o.ln, 36, 234, 290.4, 311.4)); if (o.rt) L.push(ring([44.8, 69, 93, 116.7, 140.5, 164.8, 188.6, 212.4, 236.2, 260][o.rt - 1], 349.2, 9.8, INK, 2.2));
    });
    return L.filter(Boolean);
  }

  /* ---- drawing ---- */
  function wrap(c, t, w, n) {
    var out = []; String(t).split(/\s*\n\s*/).join('; ').split(/\s+/).forEach(function (u) { var l = out.length ? out[out.length - 1] + ' ' + u : u; if (out.length && c.measureText(l).width <= w) out[out.length - 1] = l; else out.push(u); });
    return out;
  }
  function draw(c, L, k) {
    c.save(); c.scale(k, k); c.lineCap = 'round'; c.lineJoin = 'round';
    L.forEach(function (o) {
      c.fillStyle = INK; c.strokeStyle = o.c || INK; c.beginPath();
      if (o.k === 't') {
        var s = o.s, r; for (;; s -= .5) { c.font = s + 'px ' + F; r = wrap(c, o.t, o.w, o.n); var wide = r.some(function (l) { return c.measureText(l).width > o.w; }); if ((r.length <= o.n && !wide) || s <= o.m) break; }
        if (r.length > o.n) { r = r.slice(0, o.n); r[o.n - 1] += '…'; } r = r.map(function (l) { while (l.length > 2 && c.measureText(l).width > o.w) l = l.slice(0, -2) + '…'; return l; });
        c.textAlign = o.a === 'c' ? 'center' : 'left'; var lh = o.top ? o.y - o.top : o.lh > 1.5 ? o.lh * o.s : o.lh * s, first = o.top || (o.lh > 1.5 ? o.y - lh * (o.n - 1) : o.y - lh * (r.length - 1));
        r.forEach(function (l, i) { c.fillText(l, o.x, first + lh * i); });
      } else if (o.k === 'v') { c.lineWidth = o.s * .24; c.moveTo(o.x - o.s * .55, o.y); c.lineTo(o.x - o.s * .1, o.y + o.s * .5); c.lineTo(o.x + o.s * .8, o.y - o.s * .75); c.stroke(); }
      else if (o.k === 'h') { c.lineWidth = o.s * .22; c.moveTo(o.x - o.s * .5, o.y + o.s * .5); c.lineTo(o.x + o.s * .5, o.y - o.s * .5); c.stroke(); }
      else if (o.k === 'o') { c.lineWidth = o.w; c.arc(o.x, o.y, o.r, 0, 7); c.stroke(); }
      else if (o.k === 'd') { c.globalCompositeOperation = 'source-over'; c.globalAlpha = .5; c.fillStyle = o.c; c.arc(o.x, o.y, o.r, 0, 7); c.fill(); c.globalAlpha = 1; c.beginPath(); c.strokeStyle = '#C77700'; c.lineWidth = 1.8; c.arc(o.x, o.y, o.r, 0, 7); c.stroke(); }
      else if (o.k === 'g') { c.lineWidth = 1.6; o.p.forEach(function (p, i) { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.stroke(); o.p.forEach(function (p) { c.beginPath(); c.arc(p[0], p[1], 2.6, 0, 7); c.fill(); }); }
    }); c.restore();
  }
  function script(u) { return new Promise(function (ok, no) { var s = doc.createElement('script'); s.src = u; s.onload = ok; s.onerror = function () { no(new Error('offline')); }; doc.head.appendChild(s); }); }
  function libs() { return cache.libs || (cache.libs = (window.pdfjsLib ? Promise.resolve() : script('vendor/pdfjs/pdf.min.js')).then(function () { pdfjsLib.GlobalWorkerOptions.workerSrc = 'vendor/pdfjs/pdf.worker.min.js'; return window.PDFLib || script('vendor/pdflib/pdf-lib.min.js'); }).then(function () { return Promise.all(['latin', 'devanagari'].map(function (n) { return new FontFace('Kalam', 'url(vendor/kalam-' + n + '-400-normal.woff2)', n === 'latin' ? {} : { unicodeRange: 'U+0900-097F,U+1CD0-1CFF,U+200C-200D,U+A8E0-A8FF' }).load().then(function (f) { doc.fonts.add(f); }).catch(function () {}); })); }).catch(function (e) { cache.libs = null; throw e; })); }
  function bytes(n) {
    if (cache[n]) return cache[n]; var t = (st().cf || {}).tk; if (!t || !t.k) return Promise.reject(new Error('key'));
    return (cache[n] = Promise.all([fetch('tpl/' + n + '.bin').then(function (r) { if (!r.ok) throw new Error('offline'); return r.arrayBuffer(); }), crypto.subtle.importKey('raw', Uint8Array.from(atob(t.k), function (c) { return c.charCodeAt(0); }), 'AES-GCM', false, ['decrypt'])]).then(function (a) { var b = new Uint8Array(a[0]); return crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, a[1], b.slice(12)); }).then(function (b) { return new Uint8Array(b); }).catch(function (e) { cache[n] = null; throw e; }));
  }
  function js(n) { return cache['d' + n] || (cache['d' + n] = bytes(n).then(function (b) { return pdfjsLib.getDocument({ data: b.slice() }).promise; }).catch(function (e) { cache['d' + n] = null; throw e; })); }
  /* a page: {n: 'journal' or 'passport', p: page number, k: day} */
  function steps(g) { return g.n === 'journal' ? journal(g.k, g.ov) : passport(g.p); }
  function image(g, k) { return js(g.n).then(function (d) { return d.getPage(g.n === 'journal' ? 1 : g.p); }).then(function (p) { var v = p.getViewport({ scale: k }), c = doc.createElement('canvas'); c.width = Math.round(v.width); c.height = Math.round(v.height); var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); return p.render({ canvasContext: x, viewport: v }).promise.then(function () { draw(x, steps(g), k); return c; }); }); }
  function blob(c, t) { return new Promise(function (ok) { c.toBlob(ok, t || 'image/png', .92); }); }
  function pdf(list) {
    var L = PDFLib, n = list[0].n, whole = list.length > 8;
    return bytes(n).then(function (b) { return L.PDFDocument.load(b); }).then(function (src) {
      return (whole ? Promise.resolve([src, src.getPages()]) : L.PDFDocument.create().then(function (o) { return o.copyPages(src, list.map(function (g) { return n === 'journal' ? 0 : g.p - 1; })).then(function (a) { a.forEach(function (p) { o.addPage(p); }); return [o, a]; }); }));
    }).then(function (a) {
      return list.reduce(function (ch, g, i) { return ch.then(function () { var s = steps(g); if (!s.length || s.length === 1 && s[0].k === 'g' && !s[0].p.length) return; var z = n === 'journal' ? A4 : A6, k = n === 'journal' ? 3.2 : 4.2, c = doc.createElement('canvas'); c.width = Math.round(z[0] * k); c.height = Math.round(z[1] * k); draw(c.getContext('2d'), s, k); return blob(c).then(function (q) { return q.arrayBuffer(); }).then(function (q) { return a[0].embedPng(q); }).then(function (im) { a[1][i].drawImage(im, { x: 0, y: 0, width: z[0], height: z[1] }); }); }); }, Promise.resolve()).then(function () { return a[0].save(); });
    }).then(function (b) { return new Blob([b], { type: 'application/pdf' }); });
  }

  /* ---- viewer ---- */
  var el = null, cur = null, tok = 0;
  function close() { if (el) { el.remove(); el = null; cur = null; tok++; doc.body.style.overflow = ''; } }
  function say(t) { var m = el && el.querySelector('.sxp-m'); if (m) m.textContent = t; }
  function fail(e) { say(e && e.message === 'key' ? 'This device is not connected yet. Open Plan, Sheets and connect it once. Then your filled pages open here.' : e && e.message === 'offline' ? 'The page could not load. Check your internet and try again.' : 'The page could not be made. Please try again.'); }
  function give(b, name) {
    var f = new File([b], name, { type: b.type }), u = URL.createObjectURL(b), a = doc.createElement('a'); cur.file = f; a.href = u; a.download = name; doc.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 60000);
    var s = el.querySelector('[data-p=share]'); if (navigator.canShare && navigator.canShare({ files: [f] })) s.hidden = false; say('Saved: ' + name + '. Look in Downloads.' + (s.hidden ? '' : ' Or tap Share.'));
  }
  function label(g) { if (g.n === 'journal') return 'STEP journal ' + C.dot(g.k).replace(/\./g, '-'); var w = WK.indexOf(g.p) + 1, v = WK.indexOf(g.p - 1) + 1; return 'STEP passport ' + (w ? 'week ' + w : v ? 'week ' + v + ' review' : 'page ' + g.p); }
  var JUMP = [[2, 'My details'], [5, 'My subjects'], [6, 'January plan'], [7, 'January checkpoint'], [18, 'February plan'], [19, 'February checkpoint'], [28, 'March plan'], [29, 'March checkpoint'], [38, 'April plan'], [39, 'April checkpoint'], [48, 'May plan'], [49, 'May checkpoint'], [58, 'My test scores'], [59, 'My score graph'], [60, 'How far I have come'], [61, 'Before the exam']].concat(WK.reduce(function (a, p, i) { return a.concat([[p, 'Week ' + (i + 1)], [p + 1, 'Week ' + (i + 1) + ' review']]); }, [])).sort(function (a, b) { return a[0] - b[0]; });
  function show(g) {
    cur = Object.assign(cur || {}, { g: g }); var my = ++tok, box = el.querySelector('.sxp-pg'), sel = el.querySelector('select'); el.querySelector('h2').textContent = g.n === 'journal' ? 'Daily journal, ' + C.WD[C.dow(g.k)].slice(0, 3) + ' ' + C.dm(g.k) : 'STEP passport, page ' + g.p; if (sel) sel.value = JUMP.some(function (q) { return q[0] === g.p; }) ? g.p : ''; say('Filling the page…');
    libs().then(function () { return image(g, g.n === 'journal' ? 1.7 : 2.8); }).then(function (c) { if (my !== tok) return; c.setAttribute('role', 'img'); c.setAttribute('aria-label', el.querySelector('h2').textContent + ', filled'); box.replaceChildren(c); say(''); }).catch(function (e) { if (my === tok) { box.replaceChildren(); fail(e); } });
  }
  function open(g) {
    close(); el = doc.createElement('div'); el.className = 'sx-ov sxp'; var ps = g.n === 'passport';
    el.innerHTML = '<div class="sx-sheet" role="dialog" aria-modal="true" aria-label="Filled page"><div class="hh"><div><small>Filled with your entries</small><h2></h2></div><button type="button" class="hb sm" data-p="close">Close</button></div><div class="sxp-nav"><button type="button" class="hb sm" data-p="prev">Previous</button>' + (ps ? '<select class="hsel" aria-label="Go to page"><option value="">Go to page</option>' + JUMP.map(function (q) { return '<option value="' + q[0] + '">' + q[1] + '</option>'; }).join('') + '</select>' : '') + '<button type="button" class="hb sm" data-p="next">Next</button></div><p class="sxp-m hmut" role="status"></p><div class="sxp-pg"></div><div class="sx-acts"><button type="button" class="hb pri" data-p="pdf">Save as PDF</button><button type="button" class="hb pri" data-p="png">Save as image</button>' + (ps ? '<button type="button" class="hb" data-p="all">Save whole passport (64 pages)</button>' : '') + '<button type="button" class="hb" data-p="share" hidden>Share</button></div></div>';
    doc.body.appendChild(el); doc.body.style.overflow = 'hidden'; cur = null; show(g); el.querySelector('[data-p=close]').focus();
  }
  doc.addEventListener('click', function (e) {
    if (!el) return; if (e.target === el) return close(); var b = e.target.closest && e.target.closest('[data-p]'); if (!b || !el.contains(b)) return; var a = b.dataset.p, g = cur.g;
    if (a === 'close') close();
    else if (a === 'prev' || a === 'next') { var d = a === 'next' ? 1 : -1; if (g.n === 'journal') { var k = C.add(g.k, d); if (k >= '2026-12-29' && k <= '2027-05-23') show({ n: 'journal', k: k }); } else if (g.p + d >= 1 && g.p + d <= 64) show({ n: 'passport', p: g.p + d }); }
    else if (a === 'share') navigator.share({ files: [cur.file] }).catch(function () {});
    else { b.disabled = true; say(a === 'all' ? 'Filling all 64 pages. This can take half a minute.' : 'Saving…'); var all = [], i; if (a === 'all') for (i = 1; i <= 64; i++) all.push({ n: 'passport', p: i });
      libs().then(function () { return a === 'png' ? image(g, g.n === 'journal' ? 3 : 4.5).then(function (c) { return blob(c, 'image/jpeg'); }) : pdf(a === 'all' ? all : [g]); }).then(function (x) { if (el) give(x, (a === 'all' ? 'STEP passport full' : label(g)) + (a === 'png' ? '.jpg' : '.pdf')); }).catch(fail).then(function () { b.disabled = false; }); }
  });
  doc.addEventListener('change', function (e) { if (el && el.contains(e.target) && e.target.tagName === 'SELECT' && e.target.value) show({ n: 'passport', p: +e.target.value }); });
  doc.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
  window.ssPages = { journal: function (k) { open({ n: 'journal', k: k }); }, passport: function (p) { open({ n: 'passport', p: p }); }, weekPage: function (w) { return WK[w - 1]; }, monthPage: function (m) { return MON[m][0]; }, pnList: pnList,
    /* used by tools/journal-jpg.js: what the day's page needs, and the page itself as a JPG data address */
    _day: function (k) { var S = st(), e = en(), j = Object.assign({}, S.j[k] || {}); if (!j.im) Object.keys(S.j).sort().forEach(function (d) { if (d <= k && S.j[d].im) j.im = S.j[d].im; }); return { k: k, j: j, tg: e.by[k] && k >= e.P.start ? e.targets(k) : [], h0: Math.round(e.dayMin(k) / 6) / 10 }; },
    _jpg: function (o, scale) { return libs().then(function () { return image({ n: 'journal', k: o.k, ov: o }, scale || 2.4); }).then(function (c) { return c.toDataURL('image/jpeg', .9); }); },
    _pdf: function (l) { return libs().then(function () { return pdf(l); }); } };
})();
