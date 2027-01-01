/* STEP 2027 plan engine: dates, block records, the backlog queue, Sunday lives and sheet rows.
   No DOM here, so tools and tests can run it in Node. The screen is step.js. */
(function (root) {
  'use strict';
  var WD = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var MN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var COUNT = { b1: 1, b2: 1, mq: 1, bl: 1, so: 1, ts: 1 };       // blocks that cost a life when missed
  var RANK = { so: 0, b1: 1, b2: 2, ts: 3, bl: 4, mq: 5, cu: 6 }; // Sunday order
  var REASONS = [
    ['Woke up late', 1], ['Poor sleep', 0], ['Unwell or headache', 0], ['Family or home work', 0], ['Had to travel', 0], ['Office call', 0],
    ['Earlier block ran over', 1], ['Topic took longer than planned', 0], ['Live class at the same time', 0], ['Power, internet or class not available', 0],
    ['Tired, low energy', 1], ['Phone, reels, social media', 1], ['Did not feel like it', 1], ['Other', 0]]; // 1 = in his control
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function D(k) { var a = k.split('-'); return new Date(+a[0], a[1] - 1, +a[2], 12); }
  function K(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function add(k, n) { var d = D(k); d.setDate(d.getDate() + n); return K(d); }
  function diff(a, b) { return Math.round((D(a) - D(b)) / 864e5); }
  function dow(k) { return D(k).getDay(); }
  function mins(t) { var a = String(t || '0:0').split(':'); return +a[0] * 60 + +a[1]; }
  function dm(k) { var d = D(k); return d.getDate() + ' ' + MN[d.getMonth()]; }
  function t12(t) { var m = mins(t), h = Math.floor(m / 60) % 24, x = m % 60; return (h % 12 || 12) + ':' + pad(x) + (h < 12 ? ' am' : ' pm'); }
  function sunOf(k) { return add(k, (7 - dow(k)) % 7); }
  function weekNo(k) { return Math.floor(diff(k, '2026-12-28') / 7) + 1; }
  function weekDays(w) { var m = add('2026-12-28', (w - 1) * 7), a = []; for (var i = 0; i < 7; i++) a.push(add(m, i)); return a; }

  function Engine(plan, S, now) {
    this.P = plan; this.S = S; this.now = now || new Date(); this.by = {};
    var t = this; plan.days.forEach(function (x) { t.by[x.d] = x; });
  }
  var E = Engine.prototype;
  /* the study day ends at 2 am, so a 12:10 am entry still belongs to the day before */
  E.today = function () { return K(new Date(this.now.getTime() - 2 * 36e5)); };
  E.clock = function () { var n = new Date(this.now.getTime()), m = n.getHours() * 60 + n.getMinutes(); return m < 120 ? m + 1440 : m; };
  E.slots = function (k) { var x = this.by[k]; if (!x) return []; return this.P.slots[x.sk || x.kind].map(function (s) { return { id: s[0], f: s[1], t: s[2], n: s[3], key: k + '|' + s[0], d: k }; }); };
  E.rec = function (key) { var r = this.S.b[key]; return r && r.st ? r : null; };
  E.total = function (s) { var v = this.S.bk[s], p = s === 'Sociology' ? this.P.soc : (this.P.backlog.filter(function (b) { return b.s === s; })[0] || {}).n; return v && v.n != null ? v.n : p; };
  E.doneN = function (s) { var n = 0, b = this.S.b; for (var k in b) { var r = b[k]; if (!r || !r.st || r.st === 'M') continue; if (s === 'Sociology') { if (/\|so$/.test(k) ? r.st === 'D' : r.so) n += /\|so$/.test(k) ? (r.n || 1) : r.so; } else if (r.k === s) n += r.n || 0; } return Math.min(n, this.total(s)); };
  E.ended = function (sl) { var td = this.today(); if (sl.d < td) return true; if (sl.d > td) return false; var e = mins(sl.t); if (e === 0) e = 1440; return this.clock() >= e; };
  E.live = function (sl) { var e = mins(sl.t); if (e === 0 || e < mins(sl.f)) e = 1440; return sl.d === this.today() && this.clock() >= mins(sl.f) && this.clock() < e; };
  E.len = function (key) { var p = key.split('|'), s = this.slots(p[0]).filter(function (x) { return x.id === p[1]; })[0]; if (!s) return 120; var e = mins(s.t); if (e === 0) e = 1440; return e - mins(s.f); };

  /* what each block holds, with the backlog classes dealt out in priority order */
  E.project = function () {
    if (this._p) return this._p;
    var t = this, P = this.P, q = [], soc = this.doneN('Sociology'), socT = this.total('Sociology'), out = {}, fin = {}, spare = 0, usedLives = 0, late = [], past = [];
    P.backlog.forEach(function (b) { var d = t.doneN(b.s), n = t.total(b.s); for (var i = d + 1; i <= n; i++) q.push({ s: b.s, i: i, n: n }); if (d >= n) fin[b.s] = 'done'; });
    function take(k) { var c = q.shift(); if (c) { fin[c.s] = k; if (k > P.leave) past.push(c); } return c; }
    function lab(c) { return c ? { s: c.s, t: c.s + ' class ' + c.i + ' of ' + c.n, c: c } : { s: 'Revision', t: 'Backlog is clear: revise the week\'s weak topics' }; }
    var miss = this.pending(), allotted = {};
    P.days.forEach(function (x) {
      if (x.d < P.start) return;
      t.slots(x.d).forEach(function (sl) {
        var r = t.rec(sl.key), o = null;
        if (sl.id === 'b1' || sl.id === 'b2') { var ov = t.S.tp[sl.key]; o = { s: (ov && ov.s) || x[sl.id].s, t: (ov && ov.t) || x[sl.id].t, src: ov ? 'yours' : x.src }; }
        else if (sl.id === 'mq') o = { s: 'PYQs', t: x.mq };
        else if (sl.id === 'so') { if (r && r.st === 'D') o = { s: 'Sociology', t: r.sub || 'Sociology class' }; else if (r) o = { s: 'Sociology', t: 'Sociology class' }; else { if (soc < socT) { soc++; fin.Sociology = x.d; o = { s: 'Sociology', t: 'Sociology class ' + soc + ' of ' + socT }; } else o = x.pm ? { s: x.pm.s, t: x.pm.t } : { s: 'Sociology', t: 'Sociology answer writing and revision' }; } }
        else if (sl.id === 'bl') { if (x.bl) o = { s: x.bl.test ? 'Test' : 'Revision', t: x.bl.r }; else if (r) o = { s: r.k || 'Backlog', t: r.sub || 'Backlog lecture' }; else o = lab(take(x.d)); }
        else if (sl.id === 'ts') o = { s: 'Test', t: x.ts || 'STEP test of week ' + x.w + ' + analysis' };
        else if (sl.id === 'ex') o = { s: 'Exam', t: x.ex + ', ' + x.et };
        else if (sl.id === 'l1' || sl.id === 'l2') {
          if (r) { o = { s: 'Life', t: r.sub || 'Life used', items: [] }; }
          else {
            var cap = sl.id === 'l1' ? 150 : 180, left = cap, items = [];
            miss.forEach(function (m) { if (allotted[m.key] || m.d >= x.d) return; if (m.min <= left || (!items.length && m.min <= 180)) { items.push(m); allotted[m.key] = x.d; left -= m.min;
              if (m.id === 'bl' && !t.by[m.d].bl) { var z = take(x.d); m.lab = z ? z.s + ' class ' + z.i + ' of ' + z.n + ' (missed block of ' + dm(m.d) + ')' : m.t; m.k = z && z.s; }
              if (m.id === 'so' && soc < socT) { soc++; fin.Sociology = x.d; m.lab = 'Sociology class ' + soc + ' of ' + socT + ' (missed on ' + dm(m.d) + ')'; } } });
            if (items.length) { usedLives++; o = { s: 'Life', t: items.map(function (m) { return m.lab || m.t; }).join(' + '), items: items }; }
            else { var c = x.d >= t.today() ? take(x.d) : null; if (x.d >= t.today() && !c && x.d <= P.leave) spare++; o = c ? { s: c.s, t: 'Nothing missed: ' + c.s + ' class ' + c.i + ' of ' + c.n, c: c, items: [] } : { s: 'Life', t: x.d < t.today() ? 'Not used' : 'Free. Rest, you earned it.', items: [] }; if (c) late.push(x.d); }
          }
        }
        else o = { s: '', t: sl.n };
        out[sl.key] = o;
      });
    });
    miss.forEach(function (m) { m.on = allotted[m.key] || null; });
    if (soc < socT) fin.Sociology = null; else if (!fin.Sociology) fin.Sociology = 'done';
    q.forEach(function (c) { fin[c.s] = null; }); q = past.concat(q); var base = q.length;
    this._p = { b: out, fin: fin, over: base, overBy: q, spare: spare, livesUsed: usedLives, livesForBacklog: late.length, miss: miss };
    return this._p;
  };
  /* missed or half-done blocks that still wait for a Sunday */
  E.pending = function () {
    var t = this, a = [], b = this.S.b;
    Object.keys(b).forEach(function (k) {
      var r = b[k], p = k.split('|'); if (!r || (r.st !== 'M' && r.st !== 'P') || r.rec) return; if (!COUNT[p[1]]) return;
      var x = t.by[p[0]]; if (!x) return; var ov = t.S.tp[k], nm = p[1] === 'so' ? 'Extra Sociology class' : p[1] === 'bl' ? (x.bl ? x.bl.r : 'Extra backlog class') : p[1] === 'mq' ? 'MCQs and PYQs' : p[1] === 'ts' ? 'STEP test' : ((ov && ov.s) || x[p[1]].s) + ': ' + ((ov && ov.t) || x[p[1]].t).split(':')[0];
      a.push({ key: k, d: p[0], id: p[1], half: r.st === 'P', min: Math.round(t.len(k) * (r.st === 'P' ? 0.5 : 1)), t: nm + (r.st === 'P' ? ' (rest of it)' : '') + ' from ' + dm(p[0]) });
    });
    (this.P.catchup || []).forEach(function (d) { ['b1', 'b2'].forEach(function (s) { var r = b[d + '|' + s]; if (r && r.st === 'M' && !r.rec) { a = a.filter(function (z) { return z.key !== d + '|' + s; }); a.push({ key: d + '|' + s, d: d, id: 'cu', min: 75, t: t.by[d][s].s + ': ' + t.by[d][s].t.split(':')[0] + ' (catch-up of ' + dm(d) + ')' }); } }); });
    a.sort(function (x, y) { return (RANK[x.id] - RANK[y.id]) || (x.d < y.d ? -1 : 1); });
    return a;
  };
  E.week = function (w) {
    var t = this, r = { done: 0, part: 0, miss: 0, open: 0, plan: 0, min: 0, missed: [], days: 0 };
    weekDays(w).forEach(function (d) {
      var any = false; if (d < t.P.start) return;
      t.slots(d).forEach(function (sl) {
        var x = t.rec(sl.key); if (x && x.st !== 'M') { r.min += t.worked(sl.key); any = true; }
        if (!COUNT[sl.id]) return; r.plan++;
        if (!x) { if (t.ended(sl)) r.open++; return; }
        if (x.st === 'D') r.done++; else if (x.st === 'P') r.part++; else { r.miss++; r.missed.push(sl.key); }
      }); if (any) r.days++;
    });
    r.lives = Math.max(0, 2 - r.miss); return r;
  };
  E.worked = function (key) { var r = this.S.b[key]; if (!r || r.st === 'M') return 0; var a = mins(r.f), b = mins(r.t); if (b <= a) b += 1440; var m = b - a; return m > 0 && m < 600 ? m : 0; };
  E.dayMin = function (k) { var t = this; return this.slots(k).reduce(function (a, s) { return a + (s.id === 'wk' ? 0 : t.worked(s.key)); }, 0); };
  E.unanswered = function () { var t = this, a = [], td = this.today(); this.P.days.forEach(function (x) { if (x.d < t.P.start || x.d > td) return; t.slots(x.d).forEach(function (s) { if (!COUNT[s.id] || t.rec(s.key)) return; if (t.ended(s)) a.push(s); }); }); return a; };
  /* spare slots between now and the end of study leave, and what is still to fit */
  E.room = function () {
    var p = this.project(); return { spare: p.spare, over: p.over, overBy: p.overBy };
  };
  E.reasons = function () { var o = {}, b = this.S.b; Object.keys(b).forEach(function (k) { ((b[k] && b[k].rs) || []).forEach(function (r) { o[r] = (o[r] || 0) + 1; }); }); return o; };


  /* ---- recall: every finished topic becomes a recall topic ---- */
  var RSUB = { 'Modern History': 'Modern India', 'Ancient, Medieval, Art & Culture': 'Ancient & Medieval', 'Environment (mapping)': 'Environment' };
  function rname(sub, s) { sub = String(sub || ''); var i = sub.indexOf(' - '); if (i > 0 && i < 50 && s && sub.indexOf(s) === 0) sub = sub.slice(i + 3); return sub.slice(0, 160); }
  E.recallWants = function () {
    var t = this, b = this.S.b, w = {};
    Object.keys(b).forEach(function (k) {
      var r = b[k], p = k.split('|'), x = t.by[p[0]]; if (!r || !x || !(r.st === 'D' && !r.nr || r.st === 'P' && r.rc)) return;
      function put(id, s, n, c) { n = rname(n, s); if (n) w['st-' + id] = { s: RSUB[s] || s, n: n, p: 'H', c: c, u: r.u || 1 }; }
      if (p[1] === 'b1' || p[1] === 'b2') { var ov = t.S.tp[k] || {}, s = ov.s || x[p[1]].s; put(k, s, r.sub || ov.t || x[p[1]].t, p[0]); }
      else if (p[1] === 'so') { if (x.pm && t.doneN('Sociology') >= t.total('Sociology') && !/^Sociology/.test(r.sub || '')) put(k, x.pm.s, r.sub || x.pm.t, p[0]); else put(k, 'Sociology', r.sub || 'Sociology class', p[0]); }
      else if (p[1] === 'bl') { if (!x.bl && r.k && r.n > 0) put(k, r.k, r.sub || r.k + ' class', p[0]); }
      else if (/^l[12]$/.test(p[1])) {
        (r.it || []).forEach(function (q) { var z = q.split('|'), y = t.by[z[0]]; if (!y) return; if (z[1] === 'b1' || z[1] === 'b2') { var o = t.S.tp[q] || {}; put(q, o.s || y[z[1]].s, o.t || y[z[1]].t, p[0]); } else if (z[1] === 'so') put(q, 'Sociology', 'Sociology class (missed on ' + dm(z[0]) + ')', p[0]); });
        if (r.k && r.n > 0) put(k, r.k, r.sub || r.k + ' class', p[0]);
      }
    }); return w;
  };
  /* what to recall on each of the next n days; overdue topics count for today */
  E.recallDays = function (topics, n) {
    var td = this.today(), a = []; for (var i = 0; i < n; i++) a.push({ d: add(td, i), t: [] });
    Object.keys(topics || {}).forEach(function (k) { var t = topics[k]; if (!t || t.del || !t.nx) return; var i = Math.max(0, diff(t.nx, td)); if (i < n) a[i].t.push(t.s + ': ' + t.n); }); return a;
  };

  /* ---- rows for the sheets ---- */
  function ser(k) { return diff(k, '1899-12-30'); }
  E.cell = function (k, id) { var r = this.rec(k + '|' + id), t = this; if (r) return r.st !== 'D' && r.rec ? 'Recovered' : STN[r.st]; var s = this.slots(k).filter(function (z) { return z.id === id; })[0]; return s && (COUNT[id] && this.ended(s)) ? 'To mark' : ''; };
  E.goesTo = function (k) { var p = this.project(), a = []; p.miss.forEach(function (m) { if (m.d !== k) return; var x = m.on ? 'Sun ' + dm(m.on) : 'No Sunday left'; if (a.indexOf(x) < 0) a.push(x); }); var b = this.S.b; Object.keys(b).forEach(function (q) { if (q.indexOf(k + '|') === 0 && b[q] && b[q].rec && b[q].st && b[q].st !== 'D') { var x = 'Recovered ' + dm(b[q].rec); if (a.indexOf(x) < 0) a.push(x); } }); return a.join(', '); };
  E.trackerRows = function () {
    var t = this, P = this.P, pj = this.project().b;
    return P.days.map(function (x) {
      var k = x.d, pre = k < P.start, T = function (id) { var o = pj[k + '|' + id]; return o ? o.t : ''; }, B = function (id) { if (!x[id]) return ''; var ov = t.S.tp[k + '|' + id]; return ((ov && ov.s) || x[id].s) + ': ' + ((ov && ov.t) || x[id].t); }, c, rs = [], dn = 0, tot = 0;
      if (pre) c = [B('b1'), t.cell(k, 'b1') || 'To mark', B('b2'), t.cell(k, 'b2') || 'To mark', '', '', '', '', ''];
      else if (x.kind === 'sun') c = [T('ts'), t.cell(k, 'ts'), 'Life 1: ' + T('l1'), t.cell(k, 'l1'), '', 'Life 2: ' + T('l2'), t.cell(k, 'l2'), T('so'), t.cell(k, 'so')];
      else if (x.kind === 'exam') c = ['EXAM: ' + x.ex, '', '', '', '', '', '', T('so'), t.cell(k, 'so')];
      else c = [B('b1'), t.cell(k, 'b1'), B('b2'), t.cell(k, 'b2'), t.cell(k, 'mq'), T('bl'), t.cell(k, 'bl'), T('so'), t.cell(k, 'so')];
      (pre ? [{ id: 'b1' }, { id: 'b2' }] : t.slots(k)).forEach(function (s) { if (!COUNT[s.id]) return; tot++; var r = t.rec(k + '|' + s.id); if (r && r.st === 'D') dn++; ((r && r.rs) || []).forEach(function (z) { if (rs.indexOf(z) < 0) rs.push(z); }); });
      return [ser(k), pre ? 'Before start' : 'Week ' + x.w].concat(c, [dn + ' of ' + tot, pre ? '' : Math.round(t.dayMin(k) / 6) / 10 || '', rs.join(', '), t.goesTo(k)]);
    });
  };
  E.allLog = function () { var t = this, a = []; this.P.days.forEach(function (x) { a = a.concat(t.logRows(x.d)); }); return a; };
  E.subjectStats = function (s) { var t = this, r = [0, 0, 0]; this.P.days.forEach(function (x) { if (x.d >= '2027-04-01') return; ['b1', 'b2'].forEach(function (id) { if (!x[id]) return; var k = x.d + '|' + id, ov = t.S.tp[k], n = (ov && ov.s) || x[id].s; if ((n === 'Science & Tech' ? 'Science & Technology' : n) !== s) return; r[0]++; var q = t.rec(k); if (q && (q.st === 'D' || q.rec)) r[1]++; else if (q) r[2]++; }); }); return r; };
  E.recallRows = function (topics) { return Object.keys(topics || {}).map(function (k) { return topics[k]; }).filter(function (t) { return t && !t.del; }).sort(function (a, b) { return (a.nx || '9') < (b.nx || '9') ? -1 : 1; }).map(function (t) { return [t.s, t.n, ser(t.c), t.nx ? ser(t.nx) : '', t.nx ? 'Recall ' + ((t.st || 0) + 1) + ' of 6' : 'Mastered', (t.r || []).length, (t.r || []).length ? ser(t.r[t.r.length - 1]) : '', { H: 'High', M: 'Medium', L: 'Low' }[t.p] || '']; }); };
  E.weekStats = function () { var a = []; for (var w = 1; w <= 21; w++) { var s = this.week(w), x = this.S.wk[w] || {}; a.push([w, s.done, s.part, s.miss, Math.round(s.min / 6) / 10, x.pc != null && x.pc !== '' ? +x.pc : '']); } return a; };
  function dot(k) { var a = k.split('-'); return a[2] + '.' + a[1] + '.' + a[0]; }
  E.accRow = function (k) {
    var t = this, w = this.S.b[k + '|wk'], row = [dot(k), WD[dow(k)], (w && w.st !== 'M' && w.f) || ''];
    this.slots(k).forEach(function (s) {
      if (s.id === 'wk' || s.id === 'rc') return; var r = t.rec(s.key); if (!r || r.st === 'M') return;
      if (row.length + 4 > 35) return; row.push(r.f || s.f, r.t || s.t, (r.sub || '') + (r.st === 'P' ? ' (partly done)' : ''), r.rel || '');
    });
    while (row.length < 35) row.push(''); return { date: dot(k), row: row };
  };
  var STN = { D: 'Done', P: 'Partly', M: 'Not done' };
  E.logRows = function (k) {
    var t = this, pr = this.project(), pre = k < this.P.start; return this.slots(k).filter(function (s) { return t.rec(s.key); }).map(function (s) { var r = t.rec(s.key), o = pr.b[s.key]; return [s.key, dot(k), WD[dow(k)], pre ? 'Catch-up' : s.n, pre ? t.by[k][s.id].s + ': ' + t.by[k][s.id].t : o ? o.t : '', STN[r.st], r.st === 'M' || pre ? '' : r.f || s.f, r.st === 'M' || pre ? '' : r.t || s.t, r.st === 'M' ? '' : r.sub || '', (r.rs || []).join(', '), r.nt || '', r.rec ? dot(r.rec) : '', r.st !== 'D' && !r.rec && COUNT[s.id] ? (pr.miss.filter(function (m) { return m.key === s.key; }).map(function (m) { return m.on ? 'Sunday ' + dm(m.on) : 'No Sunday left'; })[0] || '') : '']; });
  };
  E.targets = function (k) { var pr = this.project(), a = [], t = this; this.slots(k).forEach(function (s) { if (s.id === 'wk' || s.id === 'rc') return; var o = pr.b[s.key], r = t.rec(s.key); if (o) a.push({ k: s.key, t: (/^(b1|b2)$/.test(s.id) ? o.s + ': ' : '') + o.t, st: r ? r.st : '' }); }); return a; };
  E.journalRow = function (k) {
    var j = this.S.j[k] || {}, tg = this.targets(k), dn = tg.filter(function (x) { return x.st === 'D'; }).length, h = Math.round(this.dayMin(k) / 6) / 10;
    return [dot(k), WD[dow(k)], diff(this.P.exam, k), j.af || '', tg.map(function (x) { return (x.st === 'D' ? '[x] ' : x.st === 'P' ? '[~] ' : '[ ] ') + x.t; }).join('\n'), j.pn || '', dn + ' of ' + tg.length, j.sc != null && j.sc !== '' ? +j.sc : '', j.hr != null && j.hr !== '' ? +j.hr : (h || ''), j.r1 || '', j.r2 || '', j.r3 || '', j.br || '', j.df || '', j.fi || '', j.pr || '', j.ha || '', j.st || '', j.im || '', j.md ? ['', 'Low', 'Okay', 'Good'][j.md] : ''];
  };
  E.weekRow = function (w) { var d = weekDays(w), x = this.S.wk[w] || {}, s = this.week(w), pend = this.pending().filter(function (m) { return m.d <= d[6]; }).length; return ['Week ' + w, dm(w === 1 ? '2026-12-29' : d[0]) + ' to ' + dm(d[6]), dot(d[6]), x.sc || '', x.pc != null && x.pc !== '' ? +x.pc : '', (x.lm || []).join(', '), x.fx || '', x.wn || '', x.cr || '', s.days, x.ok || (!this.S.wk[w] && d[0] > this.today() ? '' : pend ? 'Backlog' : 'On track'), s.miss]; };
  E.monthRow = function (m) { var x = this.S.mo[m] || {}, a = this.monthAuto(m); return [({ '2027-01': 'Dec and January', '2027-02': 'February', '2027-03': 'March', '2027-04': 'April', '2027-05': 'May' })[m] || m, x.g1 || '', x.g2 || '', x.g3 || '', x.hb || '', (x.sf || []).join(', '), a.days, a.tests, a.best === null ? '' : a.best, x.wa || '', x.ln || '', x.rt || '']; };
  E.monthAuto = function (m) { var t = this, n = 0, ts = 0, best = null; this.P.days.forEach(function (x) { if (x.d.slice(0, 7) === m && t.dayMin(x.d) > 0) n++; }); Object.keys(this.S.wk).forEach(function (w) { var x = t.S.wk[w], s = weekDays(+w)[6]; if (x && s.slice(0, 7) === m && x.pc != null && x.pc !== '') { ts++; best = best === null ? +x.pc : Math.max(best, +x.pc); } }); return { days: n, tests: ts, best: best }; };
  E.backlogRows = function () { var t = this, p = this.project(); return this.P.backlog.map(function (b) { return b.s; }).concat(['Sociology']).map(function (s) { var n = t.total(s), d = t.doneN(s), f = p.fin[s]; return [s === 'Sociology' ? 'Sociology (daily)' : s, n, d, Math.max(0, n - d), f === 'done' ? 'Finished' : f ? dm(f) + ' ' + f.slice(0, 4) : 'Not before Prelims at this pace']; }); };

  root.StepCore = { Engine: Engine, REASONS: REASONS, COUNT: COUNT, WD: WD, MN: MN, D: D, K: K, add: add, diff: diff, dow: dow, mins: mins, dm: dm, dot: dot, t12: t12, sunOf: sunOf, weekNo: weekNo, weekDays: weekDays, pad: pad, fresh: function () { return { v: 1, b: {}, j: {}, wk: {}, mo: {}, sb: {}, bk: {}, tp: {}, cf: {}, pg: {} }; } };
})(typeof window !== 'undefined' ? window : module.exports);
