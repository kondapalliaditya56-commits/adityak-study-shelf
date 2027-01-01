/* STEP 2027: the Today board and the Plan tab. Engine: step-core.js. Data: step-plan.json.
   Records live in localStorage 'step:v1' and, once connected, in Aditya's own Google Sheets (see README). */
(function () {
  'use strict';
  var C = window.StepCore, LS = 'step:v1', LU = 'step:url', LD = 'step:dirty', LT = 'step:sync';
  var doc = document, P = null, S, en, view = 'week', wk = null, jd = null, sh = null, syncing = false, syncT = null, msg = '', openAsk = false, pre = '';
  var host = doc.getElementById('sx-today'), plan = doc.getElementById('sx-plan'); if (!host || !plan || !C) return;
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function put(k, v) { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function load() { try { S = JSON.parse(get(LS)); } catch (e) { S = null; } var f = C.fresh(); S = S && S.v ? S : f; Object.keys(f).forEach(function (k) { if (S[k] == null) S[k] = f[k]; }); }
  function eng() { en = new C.Engine(P, S, new Date()); return en; }
  function dirty(k) { var d = {}; try { d = JSON.parse(get(LD) || '{}'); } catch (e) {} [].concat(k).forEach(function (x) { d[x] = 1; }); put(LD, JSON.stringify(d)); }
  /* finished topics go to the Recall tab; an answer changed back to Not done takes its untouched topic out again */
  function autoRecall() {
    var R = window.ssRecall; if (!R || !P) return false; var w = en.recallWants(), ch = false, all = R.all();
    Object.keys(w).forEach(function (id) { if (R.ensure(id, w[id])) ch = true; });
    Object.keys(all).forEach(function (id) { if (id.indexOf('st-') || w[id]) return; var r = S.b[id.slice(3)]; if (r && R.drop(id, r.u || 1)) ch = true; });
    if (ch) { dirty('rc'); R.commit(); } return ch;
  }
  function rcOf(k) { var t = window.ssRecall && window.ssRecall.all()['st-' + k]; return t && !t.del ? t : null; }
  function save(sec, key, val, mark) { val.u = Date.now(); S[sec][key] = val; put(LS, JSON.stringify(S)); dirty(mark || sec + ':' + key); eng(); autoRecall(); render(); clearTimeout(syncT); syncT = setTimeout(sync, 1500); }
  var TINT = { Geography: 'g', Economy: 'e', 'Science & Tech': 's', Environment: 'v', 'Environment (mapping)': 'v', Polity: 'p', 'Modern History': 'h', CSAT: 'c', 'Ancient, Medieval, Art & Culture': 'a', Mapping: 'm', Sociology: 'o', 'Indian Society': 'o', Ethics: 'c', 'Group-I revision': 'x', 'Group-II revision': 'x', Exam: 'x', Test: 't', PYQs: 't', Life: 'l' };
  function tag(s) { return '<span class="sx-tag sx-' + (TINT[s] || 'n') + '">' + esc(s) + '</span>'; }
  var ST = { D: ['Done', 'zd'], P: ['Partly', 'zp'], M: ['Not done', 'zm'] };
  function dl(k) { return C.WD[C.dow(k)] + ', ' + C.dm(k); }
  function hrs(m) { return (Math.round(m / 6) / 10) + ' h'; }
  function hearts(n) { return '<span class="sx-hearts" aria-label="' + n + ' of 2 lives left">' + [0, 1].map(function (i) { return '<i class="' + (i < n ? 'on' : '') + '"></i>'; }).join('') + '</span>'; }

  /* ---------- Today ---------- */
  var RAMP = ['sleep on time and finish the 7:30 block', 'add the 7:00 sunlight and recall', 'add the 10:30 block, no reels from 9:30 to 10:30', 'add MCQs and PYQs after lunch', 'add the lecture block, pen in hand', 'add the recap and tomorrow\'s list', 'test, analysis, then switch off'];
  function warnHtml(w, big) {
    var r = en.room(), pj = en.project(), x = en.week(w), lost = x.missed.reduce(function (a, k) { return a + en.len(k); }, 0), sun = C.weekDays(w)[6], wait = pj.miss.filter(function (m) { return m.d <= sun && m.on !== sun; }).length, td = en.today(), ex = P.dates.filter(function (d) { return d.x && d.d >= td; })[0];
    var li = [];
    li.push('<b>' + x.miss + ' blocks missed this week</b>, ' + hrs(lost) + ' of study. A week has only 2 lives.');
    li.push(wait ? '<b>' + wait + ' of them cannot fit into this Sunday.</b> They push next week\'s Sunday, and each following week inherits the load.' : 'They fill both Sunday lives, so this week has no room for one more.');
    li.push(r.over ? '<b>' + r.over + ' backlog class' + (r.over > 1 ? 'es' : '') + ' will now spill past 28 February</b>, into office days with half the time: ' + esc(r.overBy.slice(0, 1).map(function (c) { return c.s + ' class ' + c.i + ' onwards'; }).join('')) + '.' : 'The whole leave has only ' + r.spare + ' spare block' + (r.spare === 1 ? '' : 's') + ' left. After that, every missed block spills past 28 February.');
    if (ex) li.push(esc(ex.t) + ' is ' + C.diff(ex.d, td) + ' days away. Those days do not come back.');
    return '<ul class="sx-warn">' + li.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul>' + (big ? '<p class="sx-p"><b>What to do now:</b> do not try to recover it today or tomorrow. Finish the next block on time, sleep on time, and let Sunday repair this.</p>' : '');
  }
  var FACE = ['', '<path d="M8 16.5c1-1.700 2.400-2.500 4-2.500s3 .8 4 2.500"/>', '<path d="M8 15.500h8"/>', '<path d="M8 14c1 1.700 2.400 2.500 4 2.500s3-.8 4-2.500"/>'];
  function faces(d, v) { return '<div class="sx-faces" role="group" aria-label="Mood" data-seg="md">' + [1, 2, 3].map(function (n) { return '<button type="button" aria-pressed="' + (+v === n) + '" aria-label="' + ['', 'Low', 'Okay', 'Good'][n] + '" data-sx="mood" data-d="' + d + '" data-v="' + n + '"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.500"/><path d="M9 9v.6M15 9v.6"/>' + FACE[n] + '</svg></button>'; }).join('') + '</div>'; }
  function scoreSel(d, v) { return '<select class="hsel sx-sc" aria-label="Score out of 10" data-score="' + d + '"><option value="">-</option>' + [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(function (n) { return '<option' + (+v === n ? ' selected' : '') + '>' + n + '</option>'; }).join('') + '</select><span>/ 10</span>'; }
  /* saves without redrawing, so text being typed is never lost */
  function keep(sec, key, val, mark) { val.u = Date.now(); S[sec][key] = val; put(LS, JSON.stringify(S)); dirty(mark || sec + ':' + key); eng(); clearTimeout(syncT); syncT = setTimeout(sync, 2500); }
  function dayPut(d, o) { keep('j', d, Object.assign({}, S.j[d], o), ['j:' + d]); }
  var FORMS = { j: function () { return ['j', jd, ['j:' + jd]]; }, w: function () { return ['wk', String(wk), 'w:' + wk]; }, m: function () { return ['mo', mon, 'mo:' + mon]; }, me: function () { return ['pg', 'me', 'pg']; }, end: function () { return ['pg', 'end', 'pg']; } };
  function formGet(f) {
    var o = form(f); if (f.dataset.form === 'j') { o.pn = [0, 1, 2, 3, 4].map(function (i) { var t = o['p' + i], c = o['c' + i]; delete o['p' + i]; delete o['c' + i]; return t ? (c ? '[x] ' : '[ ] ') + t : ''; }).filter(Boolean).join('\n'); }
    return Object.assign({}, (S[FORMS[f.dataset.form]()[0]] || {})[FORMS[f.dataset.form]()[1]], o);
  }
  function auto(f) { var a = FORMS[f.dataset.form](); keep(a[0], a[1], formGet(f), a[2]); }
  function blockRow(s, o, act) {
    var r = en.rec(s.key), lv = en.live(s), ed = en.ended(s), core = C.COUNT[s.id], h = '<li class="sx-row' + (lv ? ' live' : '') + (r ? ' s' + r.st : '') + '">' + (act && s.id !== 'ex' ? '<button type="button" class="sx-tick" role="checkbox" aria-checked="' + (r ? r.st === 'D' ? 'true' : r.st === 'P' ? 'mixed' : 'false' : 'false') + '" aria-label="Done: ' + esc(o.t) + '" data-sx="tick" data-k="' + s.key + '"></button>' : '<span></span>') + '<time>' + C.t12(s.f).replace(' ', '&nbsp;') + '<br><small>' + C.t12(s.t).replace(' ', '&nbsp;') + '</small></time><div class="sx-bd"><div class="sx-nm">' + (o.s ? tag(o.s === 'Life' ? (s.id === 'l1' ? 'Life 1' : 'Life 2') : o.s) : '') + (lv ? '<em>Now</em>' : '') + (r ? '<em class="sx-st ' + ST[r.st][1] + '">' + ST[r.st][0] + (r.rec ? ', recovered' : '') + '</em>' : (ed && core ? '<em class="sx-st zq">Answer pending</em>' : '')) + '</div><b>' + esc(o.t) + '</b>' + (s.n && /^(b1|b2|bl|so|ts|wk|rc)$/.test(s.id) && o.t !== s.n ? '<small>' + esc(s.n) + '</small>' : '');
    if (r && r.rs && r.rs.length) h += '<small>Reason: ' + esc(r.rs.join(', ')) + '</small>';
    var rt = r && rcOf(s.key); if (rt) h += '<small class="sx-rc">' + (rt.nx ? 'In Recall, next on ' + C.dm(rt.nx) : 'In Recall, mastered') + '</small>';
    if (act && s.id !== 'ex') h += '<div class="sx-acts">' + (r ? '<button type="button" class="hb sm" data-sx="ans" data-k="' + s.key + '" data-v="' + r.st + '">' + (r.st === 'D' ? 'Edit time or details' : 'Change') + '</button>' : (core ? '<button type="button" class="hb sm" data-sx="ans" data-k="' + s.key + '" data-v="P">Partly</button><button type="button" class="hb sm" data-sx="ans" data-k="' + s.key + '" data-v="M">Not done</button>' : '')) + '</div>';
    return h.replace('<div class="sx-acts"></div>', '') + '</div></li>';
  }
  function today() {
    var td = en.today(), x = en.by[td], h = '', pj = en.project(), w = C.weekNo(td), s = en.week(w), un = en.unanswered(), cu = (P.catchup || []).filter(function (d) { return !en.rec(d + '|b1') || !en.rec(d + '|b2'); });
    if (s.miss > 2) h += '<section class="sx-alert" role="alert"><h2>Lives are over: ' + s.miss + ' blocks missed</h2>' + warnHtml(w, true) + '</section>';
    var sl = x ? en.slots(td) : [], cur = sl.filter(function (z) { return en.live(z); })[0], nx = sl.filter(function (z) { return !en.ended(z) && !en.live(z); })[0], f = cur || nx, o = f && pj.b[f.key];
    if (td < P.start) h += '<section class="sx-now"><small>Up next</small><h2>Your STEP plan begins on ' + dl(P.start) + '</h2><p>First block at 7:30 am: ' + esc(en.project().b[P.start + '|b1'].t.split(':')[0]) + '.</p></section>';
    else if (f) {
      var r = en.rec(f.key), mn = cur ? (C.mins(f.t) || 1440) - en.clock() : C.mins(f.f) - en.clock();
      h += '<section class="sx-now"><small>' + (cur ? 'Now, ' + mn + ' min left' : 'Next, in ' + (mn > 59 ? Math.floor(mn / 60) + ' h ' + (mn % 60) + ' min' : mn + ' min')) + '</small><h2>' + esc(o.s && o.s !== 'Life' && o.t.indexOf(o.s) < 0 ? o.s + ': ' : '') + esc(o.t) + '</h2><p>' + C.t12(f.f) + ' to ' + C.t12(f.t) + (f.id === 'mq' ? '. <a href="pyq-prelims.html">Open Prelims PYQs</a>' : f.id === 'bl' || f.id === 'so' ? '. Keep writing while you watch.' : '') + '</p>';
      if (cur && !r && f.id !== 'ex') h += '<div class="sx-acts"><button type="button" class="hb pri" data-sx="focus" data-k="' + f.key + '">Start focus timer</button><button type="button" class="hb" data-sx="ans" data-k="' + f.key + '" data-v="D">Done</button>' + (C.COUNT[f.id] ? '<button type="button" class="hb" data-sx="ans" data-k="' + f.key + '" data-v="M">Not done</button>' : '') + '</div>';
      h += '</section>';
    } else if (x) h += '<section class="sx-now"><small>Day over</small><h2>' + hrs(en.dayMin(td)) + ' studied today</h2><p>Close your books with the journal, then sleep.</p><div class="sx-acts"><button type="button" class="hb pri" data-sx="jr" data-d="' + td + '">Fill tonight\'s journal</button></div></section>';
    else h += '<section class="sx-now"><small>' + dl(td) + '</small><h2>' + esc(rangeOf(td)) + '</h2><p>The STEP plan ended with the Prelims. Rest first, then plan Mains.</p></section>';
    h += dayCard(td, pj);
    if (un.length) h += '<section class="hcard sx-ask"><div class="hh"><div><small>Waiting for your answer</small><h2>' + un.length + ' block' + (un.length > 1 ? 's' : '') + ' to mark</h2></div>' + (un.length > 2 ? '<button type="button" class="hb sm" data-sx="askall">' + (openAsk ? 'Show fewer' : 'Show all') + '</button>' : '') + '</div><ul class="sx-list">' + (openAsk ? un : un.slice(-2)).map(function (z) { var oo = pj.b[z.key]; return '<li class="sx-row"><time>' + (z.d === td ? 'Today' : C.dm(z.d)) + '<br><small>' + C.t12(z.f) + '</small></time><div class="sx-bd"><b>Did you finish: ' + esc(oo.t) + '?</b><div class="sx-acts"><button type="button" class="hb sm pri" data-sx="ans" data-k="' + z.key + '" data-v="D">Yes, done</button><button type="button" class="hb sm" data-sx="ans" data-k="' + z.key + '" data-v="P">Partly</button><button type="button" class="hb sm" data-sx="ans" data-k="' + z.key + '" data-v="M">No</button></div></div></li>'; }).join('') + '</ul></section>';
    if (cu.length && td <= '2027-01-17') h += '<section class="hcard sx-ask"><div class="hh"><div><small>Before you started</small><h2>STEP targets of 30 Dec to 1 Jan</h2></div></div><p class="hmut">STEP began on 30 December. Tell me what is already done. Done topics go to your Recall list. Anything not done goes to Sunday as a short 75-minute catch-up and does not cost a life.</p><ul class="sx-list">' + cu.map(function (d) { return ['b1', 'b2'].filter(function (b) { return !en.rec(d + '|' + b); }).map(function (b) { var t = en.by[d][b]; return '<li class="sx-row"><time>' + C.dm(d) + '</time><div class="sx-bd">' + tag(t.s) + '<b>' + esc(t.t) + '</b><div class="sx-acts"><button type="button" class="hb sm pri" data-sx="cu" data-k="' + d + '|' + b + '" data-v="D">Done</button><button type="button" class="hb sm" data-sx="cu" data-k="' + d + '|' + b + '" data-v="M">Not done</button></div></div></li>'; }).join(''); }).join('') + '</ul></section>';
    if (x && td >= P.start) {
      var tot = sl.filter(function (z) { return C.COUNT[z.id]; }), dn = tot.filter(function (z) { var q = en.rec(z.key); return q && q.st === 'D'; }).length, ne = P.dates.filter(function (d) { return d.x && d.d >= td; })[0], rn = C.diff(td, P.start);
      h += '<div class="sx-tiles"><div><small>Blocks today</small><b>' + dn + ' / ' + tot.length + '</b><i class="sx-bar"><u style="width:' + (tot.length ? 100 * dn / tot.length : 0) + '%"></u></i></div><div><small>Lives this week</small><b>' + hearts(s.lives) + '</b><span>' + (s.miss ? s.miss + ' missed' : 'none used') + '</span></div><div><small>' + (ne ? esc(ne.t.replace(' Screening Test', '').replace(' 2027', '')) : 'Prelims') + '</small><b>' + (ne ? C.diff(ne.d, td) : 0) + '</b><span>days left</span></div><div><small>Studied today</small><b>' + hrs(en.dayMin(td)) + '</b><span>goal ' + (td > P.leave && x.kind !== 'sun' ? '5.5 h on office days' : '7 to 8 h self-study and lectures') + '</span></div></div>';
      if (rn < 7) h += '<p class="sx-ramp"><b>Day ' + (rn + 1) + ' of 7:</b> ' + RAMP[rn] + '. Keep what you added on earlier days.</p>';
    }
    host.innerHTML = h;
  }
  var hd = null;
  /* the day's schedule with tick boxes, score and mood, on the home page */
  function dayCard(td, pj) {
    var d = hd || (td < P.start ? P.start : td), x = en.by[d], j = S.j[d] || {}, late = new Date().getHours() < 2 && !hd && td >= P.start; if (!x || d < P.start) return '';
    var sl = en.slots(d), tot = sl.filter(function (z) { return C.COUNT[z.id]; }), dn = tot.filter(function (z) { var q = en.rec(z.key); return q && q.st === 'D'; }).length, real = C.K(new Date());
    return '<section class="hcard" id="sx-day"><div class="hh"><div><small>' + (d === real ? 'Today' : d === C.add(real, 1) ? 'Tomorrow' : d === C.add(real, -1) ? 'Yesterday' : 'STEP week ' + x.w) + ', ' + dn + ' of ' + tot.length + ' done</small><h2>' + dl(d) + '</h2></div><div class="hrow"><button type="button" class="hb sm" data-sx="hd" data-v="-1"' + (d <= P.start ? ' disabled' : '') + ' aria-label="Previous day">Previous</button><button type="button" class="hb sm" data-sx="hd" data-v="1"' + (d >= C.add(P.end, 1) ? ' disabled' : '') + ' aria-label="Next day">Next</button></div></div>' +
      (late ? '<p class="hmut">It is after midnight, so this is still your last study day. Tap Next for the new day.</p>' : '') + '<p class="hmut">Tick the box when a topic is done. If not, tap Partly or Not done and pick the reason.</p><ul class="sx-list">' + sl.map(function (z) { return blockRow(z, pj.b[z.key] || { t: z.n }, true); }).join('') + '</ul>' +
      '<div class="sx-eve"><div><b>My score for the day</b><div class="sx-scw">' + scoreSel(d, j.sc) + '</div></div><div><b>My mood</b>' + faces(d, j.md) + '</div></div><div class="sx-acts"><button type="button" class="hb pri" data-sx="jr" data-d="' + d + '">' + (j.r1 || j.pr || j.br ? 'Edit journal' : 'Fill journal') + '</button><button type="button" class="hb" data-sx="pgj" data-d="' + d + '">My filled journal page</button><button type="button" class="hb" data-sx="pgp" data-v="w" data-d="' + d + '">My passport page</button></div><p class="hmut">' + syncLine() + '</p></section>';
  }
  function rangeOf(k) { var r = P.ranges.filter(function (z) { return k >= z.a && k <= z.b; })[0]; return r ? r.s.join(' + ') : (C.dow(k) === 0 ? 'Revision + free test' : 'Revision'); }
  function syncLine() { var u = get(LU), t = +get(LT); return u ? (msg || (t ? 'Google Sheets updated ' + new Date(t).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) + '.' : 'Google Sheets connected.')) : 'Saved on this device only. Connect Google Sheets once in Plan, Sheets.'; }

  /* ---------- Plan tab ---------- */
  var VIEWS = [['week', 'Week'], ['map', 'Calendar'], ['bk', 'Backlogs'], ['jr', 'Journal'], ['pass', 'Passport'], ['stat', 'Progress'], ['sync', 'Sheets']];
  function planTab() {
    var td = en.today(); if (!wk) wk = Math.max(1, C.weekNo(td < P.start ? P.start : td)); if (!jd) jd = td < P.start ? P.start : td;
    var b = { week: vWeek, map: vMap, bk: vBk, jr: vJr, pass: vPass, stat: vStat, sync: vSync }[view]();
    plan.innerHTML = '<div class="sx-tabs" role="tablist" aria-label="Plan sections">' + VIEWS.map(function (v) { return '<button type="button" role="tab" aria-selected="' + (v[0] === view) + '" data-sx="view" data-v="' + v[0] + '">' + v[1] + '</button>'; }).join('') + '</div>' + b;
  }
  function vWeek() {
    var ds = C.weekDays(wk), s = en.week(wk), pj = en.project(), off = P.officialWeeks.indexOf(wk) >= 0, td = en.today(), h = '<section class="hcard"><div class="hh"><div><small>STEP week ' + wk + ' of 21</small><h2>' + C.dm(ds[0]) + ' to ' + C.dm(ds[6]) + '</h2></div><div class="hrow"><button type="button" class="hb sm" data-sx="wk" data-v="-1" aria-label="Previous week">Previous</button><button type="button" class="hb sm" data-sx="wk" data-v="0">This week</button><button type="button" class="hb sm" data-sx="wk" data-v="1" aria-label="Next week">Next</button></div></div>';
    h += '<p class="sx-p">' + (off ? 'Topics are from the official STEP weekly sheet.' : 'Subject dates are official STEP dates. <b>The day topics are provisional</b> until the STEP sheet for this week arrives. Send the sheet to Claude in the UPSC project and the topics here, in the calendar and in the sheets change to match.') + '</p>';
    if (ds[0] <= P.end) h += '<div class="sx-mini"><span>' + hearts(s.lives) + ' lives left</span><span><b>' + s.done + '</b> done</span><span><b>' + s.part + '</b> partly</span><span><b>' + s.miss + '</b> missed</span><span><b>' + hrs(s.min) + '</b> studied</span></div>';
    if (s.miss > 2) h += '<div class="sx-alert in"><h2>More than 2 blocks missed</h2>' + warnHtml(wk) + '</div>';
    h += '</section>';
    ds.forEach(function (d) {
      var x = en.by[d]; if (!x || d < P.start) { if (d >= '2026-12-29') { h += '<section class="hcard"><div class="hh"><h2>' + dl(d) + '</h2></div>' + (x && x.b1 ? '<p class="sx-p">' + tag(x.b1.s) + ' ' + esc(x.b1.t) + '</p><p class="sx-p">' + tag(x.b2.s) + ' ' + esc(x.b2.t) + '</p>' : '<p class="sx-p">' + esc(rangeOf(d)) + '</p>') + '</section>'; } return; }
      var ev = P.dates.filter(function (z) { return z.d === d; });
      h += '<section class="hcard sx-day' + (d === td ? ' td' : '') + '"><div class="hh"><div><small>' + (x.kind === 'sun' ? 'Two lives' : x.kind === 'exam' ? 'Exam day' : d === td ? 'Today' : '') + '</small><h2>' + dl(d) + '</h2></div>' + (x.b1 ? '<button type="button" class="hb sm" data-sx="edit" data-d="' + d + '">Change topics</button>' : '') + '</div>' + ev.map(function (z) { return '<p class="sx-ev' + (z.x ? ' x' : '') + '">' + esc(z.t) + '</p>'; }).join('') + '<ul class="sx-list">' + en.slots(d).filter(function (z) { return z.id !== 'wk' && z.id !== 'rc'; }).map(function (z) { return blockRow(z, pj.b[z.key], true); }).join('') + '</ul></section>';
    }); return h;
  }
  function vMap() {
    var td = en.today(), pj = en.project(), h = '';
    [['2027-01', 'January 2027'], ['2027-02', 'February 2027'], ['2027-03', 'March 2027'], ['2027-04', 'April 2027'], ['2027-05', 'May 2027']].filter(function (m) { return m[0] >= td.slice(0, 7); }).forEach(function (m) {
      var d = m[0] + '-01', off = (C.dow(d) + 6) % 7, h2 = ''; for (var i = 0; i < off; i++) h2 += '<span></span>';
      for (; d.slice(0, 7) === m[0]; d = C.add(d, 1)) {
        var x = en.by[d], sl = x && d >= P.start ? en.slots(d).filter(function (z) { return C.COUNT[z.id]; }) : [], dn = 0, ms = 0; sl.forEach(function (z) { var r = en.rec(z.key); if (r) { if (r.st === 'D') dn++; if (r.st === 'M') ms++; } });
        var bl = pj.b[d + '|bl'];
        h2 += '<button type="button" class="sx-cell' + (d === td ? ' td' : '') + (x && x.kind === 'exam' ? ' ex' : '') + (x && x.kind === 'sun' ? ' su' : '') + '" data-sx="day" data-d="' + d + '"><b>' + C.D(d).getDate() + '</b>' + (x && x.b1 ? '<i class="sx-' + (TINT[x.b1.s] || 'n') + '">' + esc(x.b1.s) + '</i>' + (x.b2 && x.b2.s !== x.b1.s ? '<i class="sx-' + TINT[x.b2.s] + '">' + esc(x.b2.s) + '</i>' : '') + (x.pm && pj.b[d + '|so'] ? '<i class="sx-' + (TINT[pj.b[d + '|so'].s] || 'n') + '">' + esc(pj.b[d + '|so'].s) + '</i>' : '') + (bl && bl.c ? '<i class="sx-n">' + esc(bl.c.s + ' ' + bl.c.i) + '</i>' : '') : x && x.kind === 'exam' ? '<i class="sx-x xx">' + esc(x.ex.replace(' Screening Test', '').replace(' 2027', '')) + '</i>' : x ? '<i class="sx-l">Test + 2 lives</i>' : '') + (dn || ms ? '<u>' + (dn ? '<s class="d">' + dn + '</s>' : '') + (ms ? '<s class="m">' + ms + '</s>' : '') + '</u>' : '') + '</button>';
      }
      h += '<section class="hcard"><h2 class="sx-h">' + m[1] + '</h2><div class="sx-cal"><em>Mon</em><em>Tue</em><em>Wed</em><em>Thu</em><em>Fri</em><em>Sat</em><em>Sun</em>' + h2 + '</div></section>';
    });
    h += '<section class="hcard"><h2 class="sx-h">Road to 23 May</h2><ul class="sx-road">' + P.ranges.map(function (r) { var now = td >= r.a && td <= r.b, past = td > r.b; return '<li class="' + (now ? 'now' : past ? 'past' : '') + '"><time>' + C.dm(r.a) + (r.a !== r.b ? ' to ' + C.dm(r.b) : '') + '</time><div>' + r.s.map(tag).join(' ') + (r.a === '2027-04-01' ? '<small>Revision 1 starts</small>' : r.a === '2027-04-28' ? '<small>Revision 2 starts</small>' : r.a === '2027-05-15' ? '<small>Revision 3 starts</small>' : '') + '</div></li>'; }).join('') + '<li><time>23 May</time><div>' + tag('Exam') + ' <b>UPSC CSE Prelims 2027</b></div></li></ul></section>';
    return h;
  }
  function vBk() {
    var pj = en.project(), r = en.room(), h = '<section class="hcard"><div class="hh"><div><small>In your priority order</small><h2>Backlog classes</h2></div></div>';
    h += '<p class="sx-p">' + (r.over ? '<b>' + r.over + ' class' + (r.over > 1 ? 'es do' : ' does') + ' not fit in your leave and will take your Sunday slots from March.</b> Watch CSAT at 1.5x and finish two in one block to avoid this.' : 'Everything fits before 28 February with <b>' + r.spare + ' spare block' + (r.spare === 1 ? '' : 's') + '</b>. Every missed block and every extra CSAT class uses one.') + '</p>';
    P.backlog.map(function (b) { return b.s; }).concat(['Sociology']).forEach(function (s) {
      var n = en.total(s), d = en.doneN(s), f = pj.fin[s], dots = ''; for (var i = 0; i < n && i < 100; i++) dots += '<i class="' + (i < d ? 'on' : '') + '"></i>';
      h += '<div class="sx-bk"><div class="sx-bkh">' + tag(s) + '<b>' + d + ' of ' + n + '</b><span>' + (f === 'done' ? 'Finished' : f ? 'Expected finish ' + C.dm(f) : 'Not before Prelims at this pace') + '</span></div><div class="sx-dots" aria-hidden="true">' + dots + '</div><div class="sx-acts"><button type="button" class="hb sm" data-sx="bk" data-s="' + esc(s) + '" data-v="1">' + (s === 'CSAT' ? 'Live class went to backlog (+1)' : 'Add a class') + '</button><button type="button" class="hb sm" data-sx="bk" data-s="' + esc(s) + '" data-v="-1">Remove one</button></div></div>';
    });
    return h + '</section>';
  }
  function fld(id, l, v, o) { o = o || {}; return '<label class="sx-f' + (o.w ? ' w' : '') + '"><span>' + l + '</span>' + (o.a ? '<textarea class="hi" rows="' + (o.a === 1 ? 2 : o.a) + '" data-f="' + id + '" maxlength="600">' + esc(v || '') + '</textarea>' : '<input class="hi" data-f="' + id + '" type="' + (o.t || 'text') + '" ' + (o.x || '') + ' value="' + esc(v == null ? '' : v) + '">') + '</label>'; }
  function seg(id, v, opts) { return '<div class="sx-seg" role="group" data-seg="' + id + '">' + opts.map(function (o) { return '<button type="button" aria-pressed="' + (String(v) === String(o[0])) + '" data-sx="seg" data-v="' + o[0] + '">' + o[1] + '</button>'; }).join('') + '</div>'; }
  function vJr() {
    var j = S.j[jd] || {}, td = en.today(), tg = en.by[jd] && jd >= P.start ? en.targets(jd) : [], pd = j.im ? j : (S.j[Object.keys(S.j).sort().filter(function (k) { return S.j[k].im; }).pop()] || {}), h0 = Math.round(en.dayMin(jd) / 6) / 10;
    return '<section class="hcard" data-form="j"><div class="hh"><div><small>STEP daily target journal, ' + C.diff(P.exam, jd) + ' days to 23 May</small><h2>' + dl(jd) + '</h2></div><div class="hrow"><button type="button" class="hb sm" data-sx="jd" data-v="-1">Previous</button><button type="button" class="hb sm" data-sx="jd" data-v="1"' + (jd >= td ? ' disabled' : '') + '>Next</button></div></div>' + fld('af', 'My affirmation for today', j.af) +
      '<div class="sx-two"><div><h3>S.T.E.P (self study)</h3><ul class="sx-tg">' + (tg.map(function (t) { return '<li class="' + (t.st || 'n') + '"><button type="button" class="sx-tick" role="checkbox" aria-checked="' + (t.st === 'D' ? 'true' : t.st === 'P' ? 'mixed' : 'false') + '" aria-label="Done: ' + esc(t.t) + '" data-sx="tick" data-k="' + t.k + '"></button><span>' + esc(t.t) + (t.st ? '' : ' <button type="button" class="sx-lnk" data-sx="ans" data-k="' + t.k + '" data-v="M">Not done</button>') + '</span></li>'; }).join('') || '<li class="n"><i></i>No blocks on this day</li>') + '</ul><p class="hmut">Tick here or on the home page. Both are the same.</p></div><div>' + '<h3>Prelims Navigator, if any</h3>' + [0, 1, 2, 3, 4].map(function (i) { var q = (window.ssPages ? window.ssPages.pnList(j.pn) : [])[i] || { d: ' ', t: '' }; return '<div class="sx-pn"><input type="checkbox" data-f="c' + i + '" aria-label="Target ' + (i + 1) + ' done"' + (q.d === 'x' ? ' checked' : '') + '><input class="hi" data-f="p' + i + '" maxlength="120" aria-label="Prelims Navigator target ' + (i + 1) + '" value="' + esc(q.t) + '"></div>'; }).join('') + '</div></div>' +
      '<div class="sx-two"><div class="sx-f"><span>My score for the day, out of 10</span>' + seg('sc', j.sc, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(function (n) { return [n, n]; })) + '</div><div>' + fld('hr', 'I studied for (hours)', j.hr != null && j.hr !== '' ? j.hr : (h0 || ''), { t: 'number', x: 'min="0" max="20" step="0.1" inputmode="decimal"' }) + '</div></div>' +
      '<div class="sx-f"><span>My mood (for the passport)</span>' + faces(jd, j.md) + '</div><h3>Before I close my books</h3><p class="hmut">3 things I can recall without notes</p>' + fld('r1', '1', j.r1) + fld('r2', '2', j.r2) + fld('r3', '3', j.r3) +
      fld('br', 'What broke my focus today', j.br) + fld('df', 'One thing I will do differently', j.df) + fld('fi', 'My first task tomorrow', j.fi || (en.by[C.add(jd, 1)] && C.add(jd, 1) >= P.start ? (en.project().b[C.add(jd, 1) + '|b1'] || en.project().b[C.add(jd, 1) + '|ts'] || { t: '' }).t : '')) +
      '<h3>Honesty check</h3>' + fld('pr', 'Today I am proud that I', j.pr) + '<div class="sx-two">' + fld('ha', 'It was hard to', j.ha) + fld('st', 'but I still', j.st) + '</div>' + fld('im', 'If I keep improving until 23 May, I will', j.im || pd.im) + '<div class="sx-acts"><button type="button" class="hb pri" data-sx="jsave">Save journal and see my page</button><button type="button" class="hb" data-sx="report" data-d="' + jd + '">Copy day report for Claude</button></div><p class="hmut" role="status" id="sx-jm"></p></section>';
  }
  var SUBJ = [['Geography', '30 Dec to 9 Jan'], ['Economy', '30 Dec to 16 Jan'], ['Science & Technology', '11 to 23 Jan'], ['Environment', '25 Jan to 13 Feb'], ['Polity', '8 to 27 Feb'], ['Modern History', '15 to 27 Feb'], ['CSAT', '1 to 20 Mar'], ['Ancient, Medieval, Art & Culture', '8 to 20 Mar'], ['Mapping', '22 to 27 Mar']];
  var MSUB = { '2027-01': ['Geography', 'Economy', 'Science & Technology'], '2027-02': ['Environment', 'Polity', 'Modern History'], '2027-03': ['CSAT', 'Ancient, Medieval, Art & Culture', 'Mapping', 'Backlog cleared'], '2027-04': ['Revision 1: all subjects', 'Revision 2: Polity'], '2027-05': ['Revision 2: all subjects', 'Revision 3: all subjects'] };
  var mon = null;
  function vPass() {
    var td = en.today(), w = wk, x = S.wk[w] || {}, d = C.weekDays(w), h; if (!mon) mon = td.slice(0, 7) < '2027-01' ? '2027-01' : td.slice(0, 7) > '2027-05' ? '2027-05' : td.slice(0, 7);
    h = '<section class="hcard"><div class="hh"><div><small>The original booklet, filled with your entries</small><h2>My STEP passport</h2></div><button type="button" class="hb pri" data-sx="pgp" data-v="w">Open my passport</button></div><p class="hmut">See any page, then save it as PDF or image. You can also save the whole booklet.</p></section><section class="hcard" data-form="w"><div class="hh"><div><small>My week ' + w + ' of 21</small><h2>Sunday test, ' + C.dm(d[6]) + '</h2></div><div class="hrow"><button type="button" class="hb sm" data-sx="wk" data-v="-1">Previous</button><button type="button" class="hb sm" data-sx="wk" data-v="1">Next</button></div></div><p class="hmut">Choose the score and tap a face for each day. It saves by itself.</p><ul class="sx-pw">' + d.map(function (k) { var j = S.j[k] || {}; if (k < '2026-12-29' || k > '2027-05-22') return ''; return '<li><b>' + C.WD[C.dow(k)].slice(0, 3) + ' ' + C.D(k).getDate() + '</b><span class="sx-tgt">' + (C.dow(k) === 0 ? ({ '2027-03-07': ['Free test'], '2027-05-09': ['Environment', 'Free test'], '2027-05-16': ['Economy', 'Free test'] }[k] || ['Revision', 'Free test']) : (P.ranges.filter(function (z) { return k >= z.a && k <= z.b; })[0] || { s: [rangeOf(k)] }).s).map(tag).join(' ') + '</span><div class="sx-scw">' + scoreSel(k, j.sc) + '</div>' + faces(k, j.md) + '</li>'; }).join('') + '</ul><h3>' + (w === 21 ? 'UPSC Prelims, 23 May' : 'Sunday test') + '</h3><div class="sx-two">' + (w === 21 ? fld('ec', 'Exam centre', x.ec) + fld('rt', 'Reporting time', x.rt) + '</div><div class="sx-f"><span>Keep ready the day before</span>' + chips('kr', x.kr || [], ['Admit card', 'Photo ID', 'Black pen']) + '</div><div class="sx-two" hidden>' : '') + fld('sc', 'Score', x.sc, { x: 'placeholder="e.g. 84 / 200"' }) + fld('pc', 'Percent', x.pc, { t: 'number', x: 'min="0" max="100" step="0.1" inputmode="decimal"' }) + '</div><div class="sx-f"><span>I lost most marks by</span>' + chips('lm', x.lm || [], ['Not knowing', 'Misreading', 'Guessing']) + '</div>' + fld('fx', 'Topic to fix', x.fx) + fld('wn', 'My win this week', x.wn) + fld('cr', 'What I carry to next week', x.cr) + '<div class="sx-f"><span>Status</span>' + seg('ok', x.ok, [['On track', 'On track'], ['Backlog', 'Backlog']]) + '</div><div class="sx-acts"><button type="button" class="hb pri" data-sx="wsave">Save week</button><button type="button" class="hb" data-sx="pgp" data-v="w">Week page</button><button type="button" class="hb" data-sx="pgp" data-v="r">Week review page</button></div><p class="hmut" role="status" id="sx-wm"></p></section>';
    h += '<section class="hcard"><div class="hh"><div><small>First study</small><h2>My subjects</h2></div></div><div class="sx-subs">' + SUBJ.map(function (s) { var z = S.sb[s[0]] || {}; return '<div><b>' + esc(s[0]) + '</b><small>' + s[1] + '</small><button type="button" class="sx-stamp" aria-pressed="' + !!z.o + '" data-sx="stamp" data-s="' + esc(s[0]) + '" data-v="o">Studied once</button><button type="button" class="sx-stamp" aria-pressed="' + !!z.p + '" data-sx="stamp" data-s="' + esc(s[0]) + '" data-v="p">PYQs solved</button></div>'; }).join('') + '</div></section>';
    var m = S.mo[mon] || {}, a = en.monthAuto(mon);
    h += '<section class="hcard" data-form="m"><div class="hh"><div><small>My plan and checkpoint</small><h2>' + ({ '2027-01': 'Dec and January', '2027-02': 'February', '2027-03': 'March', '2027-04': 'April', '2027-05': 'May' })[mon] + '</h2></div><div class="hrow">' + ['2027-01', '2027-02', '2027-03', '2027-04', '2027-05'].map(function (k) { return '<button type="button" class="hb sm' + (k === mon ? ' on' : '') + '" data-sx="mon" data-v="' + k + '">' + C.MN[+k.slice(5) - 1] + '</button>'; }).join('') + '</div></div><h3>My three goals</h3>' + fld('g1', '1', m.g1) + fld('g2', '2', m.g2) + fld('g3', '3', m.g3) + fld('hb', 'One habit I will protect', m.hb) + '<h3>Checkpoint, fill on the last day</h3><div class="sx-mini"><span><b>' + a.days + '</b> days studied</span><span><b>' + a.tests + '</b> tests taken</span><span><b>' + (a.best === null ? '-' : a.best + '%') + '</b> best test</span></div><div class="sx-f"><span>Subjects finished</span>' + chips('sf', m.sf || [], MSUB[mon]) + '</div>' + fld('wa', 'Weak areas to revise', m.wa) + fld('ln', 'What this month taught me', m.ln) + '<div class="sx-f"><span>Rate your month</span>' + seg('rt', m.rt, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(function (n) { return [n, n]; })) + '</div><div class="sx-acts"><button type="button" class="hb pri" data-sx="msave">Save month</button><button type="button" class="hb" data-sx="pgp" data-v="m">Month plan page</button><button type="button" class="hb" data-sx="pgp" data-v="c">Checkpoint page</button></div><p class="hmut" role="status" id="sx-mm"></p></section>';
    var me = (S.pg || {}).me || {}, ed = (S.pg || {}).end || {};
    h += '<section class="hcard" data-form="me"><div class="hh"><div><small>Passport page 2</small><h2>My details</h2></div></div><div class="sx-two">' + fld('nm', 'Name', me.nm) + fld('at', 'Attempt No.', me.at) + fld('ts', 'Target score', me.ts) + fld('ct', 'City', me.ct) + fld('op', 'Optional subject', me.op) + '</div>' + fld('wy', 'Why I started', me.wy) + '<div class="sx-acts"><button type="button" class="hb pri" data-sx="pgsave" data-v="me">Save details</button></div></section>';
    h += '<section class="hcard"><details data-form="end"><summary><b>Last pages, fill in May</b></summary><h3>My accomplishments</h3>' + [1, 2, 3, 4, 5, 6, 7].map(function (n) { return fld('a' + n, n, ed['a' + n]); }).join('') + fld('c1', 'Things I can do now that I could not in January', ed.c1, { a: 3 }) + fld('hd', 'My hardest day, and how I got through it', ed.hd, { a: 3 }) + fld('os', 'One sentence I will carry into the hall', ed.os, { a: 1 }) + '<div class="sx-two">' + fld('sg', 'Signature (type your name)', ed.sg) + fld('dt', 'Date', ed.dt) + '</div><div class="sx-acts"><button type="button" class="hb pri" data-sx="pgsave" data-v="end">Save last pages</button></div></details></section>';
    return h;
  }
  function chips(id, v, o) { return '<div class="sx-chips" data-chips="' + id + '">' + o.map(function (t) { return '<button type="button" aria-pressed="' + (v.indexOf(t) >= 0) + '" data-sx="chip" data-v="' + esc(t) + '">' + esc(t) + '</button>'; }).join('') + '</div>'; }
  function vStat() {
    var td = en.today(), h, tot = { d: 0, p: 0, m: 0 }, k, rs = en.reasons(), rl = Object.keys(rs).sort(function (a, b) { return rs[b] - rs[a]; }), mx = rl.length ? rs[rl[0]] : 1, own = {}; C.REASONS.forEach(function (r) { own[r[0]] = r[1]; });
    for (k in S.b) { var q = k.split('|'); if (q[0] >= P.start && C.COUNT[q[1]] && S.b[k].st) tot[S.b[k].st.toLowerCase()]++; }
    var all = tot.d + tot.p + tot.m, mins = P.days.reduce(function (a, x) { return a + en.dayMin(x.d); }, 0), nd = P.days.filter(function (x) { return en.dayMin(x.d) > 0; }).length;
    h = '<section class="hcard"><div class="hh"><div><small>Since 2 January</small><h2>How the plan is going</h2></div></div><div class="sx-tiles"><div><small>Blocks done</small><b>' + (all ? Math.round(100 * (tot.d + tot.p / 2) / all) + '%' : '-') + '</b><span>' + tot.d + ' done, ' + tot.p + ' partly, ' + tot.m + ' missed</span></div><div><small>Hours studied</small><b>' + hrs(mins) + '</b><span>' + (nd ? hrs(mins / nd) + ' a day' : 'no day logged yet') + '</span></div><div><small>Waiting for Sunday</small><b>' + en.pending().length + '</b><span>blocks to recover</span></div><div><small>Spare blocks left</small><b>' + en.room().spare + '</b><span>till 28 Feb</span></div></div></section>';
    h += '<section class="hcard"><h2 class="sx-h">Every block, day by day</h2><p class="hmut">Rows are blocks, columns are days. Green is done, amber is partly, red is missed.</p><div class="sx-tblw"><div class="sx-heat" style="--n:' + P.days.filter(function (x) { return x.d >= P.start; }).length + '">' + [['b1', 'First'], ['b2', 'Second'], ['mq', 'MCQs'], ['bl', 'Backlog'], ['so', 'Sociology']].map(function (b) { return '<em>' + b[1] + '</em>' + P.days.filter(function (x) { return x.d >= P.start; }).map(function (x) { var id = x.kind === 'sun' ? { b1: 'ts', b2: 'l1', mq: null, bl: 'l2', so: 'so' }[b[0]] : x.kind === 'exam' ? (b[0] === 'so' && !x.sk ? 'so' : null) : x.kind === 'off' && (b[0] === 'b2' || b[0] === 'bl') || x.kind === 'rev' && (b[0] === 'bl' || b[0] === 'so') ? null : b[0], r = id && en.rec(x.d + '|' + id); return '<i class="' + (r ? r.st : id ? '' : 'z') + (x.d === td ? ' td' : '') + '" title="' + C.dm(x.d) + (r ? ': ' + ST[r.st][0] : '') + '"></i>'; }).join(''); }).join('') + '</div></div></section>';
    h += '<section class="hcard"><h2 class="sx-h">Why blocks were missed</h2>' + (rl.length ? '<ul class="sx-rs">' + rl.map(function (r) { return '<li><span>' + esc(r) + (own[r] ? '<small>in your control</small>' : '') + '</span><i class="sx-bar"><u class="' + (own[r] ? 'a' : '') + '" style="width:' + 100 * rs[r] / mx + '%"></u></i><b>' + rs[r] + '</b></li>'; }).join('') + '</ul>' : '<p class="hmut">Nothing missed yet. Reasons you pick will be counted here.</p>') + '</section>';
    var pts = []; for (var w = 1; w <= 20; w++) if (S.wk[w] && S.wk[w].pc != null && S.wk[w].pc !== '') pts.push([w, +S.wk[w].pc]);
    var X = function (w) { return 34 + (w - 1) * 29; }, Y = function (p) { return 190 - p * 1.7; };
    h += '<section class="hcard"><h2 class="sx-h">My score graph</h2><div class="sx-tblw"><svg viewBox="0 0 610 215" class="sx-svg" role="img" aria-label="Sunday test percent by week">' + [0, 25, 50, 75, 100].map(function (p) { return '<line x1="30" x2="600" y1="' + Y(p) + '" y2="' + Y(p) + '"/><text x="24" y="' + (Y(p) + 4) + '" text-anchor="end">' + p + '</text>'; }).join('') + [1, 4, 8, 12, 16, 20].map(function (w) { return '<text x="' + X(w) + '" y="208" text-anchor="middle">W' + w + '</text>'; }).join('') + (pts.length > 1 ? '<polyline points="' + pts.map(function (p) { return X(p[0]) + ',' + Y(p[1]); }).join(' ') + '"/>' : '') + pts.map(function (p) { return '<circle cx="' + X(p[0]) + '" cy="' + Y(p[1]) + '" r="5"><title>Week ' + p[0] + ': ' + p[1] + '%</title></circle>'; }).join('') + '</svg></div>' + (pts.length ? '' : '<p class="hmut">Add your Sunday test percent in Passport to start the line.</p>') + '</section>';
    return h;
  }
  function vSync() {
    var u = get(LU);
    return '<section class="hcard"><div class="hh"><div><small>Google Sheets</small><h2>' + (u ? 'Connected' : 'Connect once, then it updates by itself') + '</h2></div></div><p class="sx-p">' + (u ? 'Every tick, reason, journal and passport entry goes to your sheets in a few seconds: your accountability sheet (tab Aditya_STEP Schedule 2027) and your private STEP 2027 Tracker. Your other devices pick it up when you connect them with the same link.' : 'Follow the setup steps Claude gave you in the chat, then paste the web app URL here. Until then everything is saved on this device, and nothing is lost: it all goes up the moment you connect.') + '</p>' + '<label class="sx-f w"><span>Web app URL</span><input class="hi" id="sx-url" type="url" inputmode="url" autocomplete="off" placeholder="https://script.google.com/macros/s/.../exec" value="' + esc(u || pre) + '"></label><div class="sx-acts"><button type="button" class="hb pri" data-sx="conn">' + (u ? 'Save and sync' : 'Connect') + '</button>' + (u ? '<button type="button" class="hb" data-sx="syncnow">Sync now</button><button type="button" class="hb" data-sx="link">Copy link for my other devices</button><button type="button" class="hb" data-sx="unconn">Disconnect this device</button>' : '') + '</div><p class="sx-p" role="status" id="sx-sm">' + esc(msg || (u ? syncLine() : '')) + '</p><p class="hmut">Keep this URL private. Anyone who has it can write to these sheets.</p></section><section class="hcard"><h2 class="sx-h">Day report</h2><p class="sx-p">No connection yet? Copy the report and paste it to Claude in the UPSC project. Claude fills the sheets from it.</p><div class="sx-acts"><button type="button" class="hb" data-sx="report" data-d="' + en.today() + '">Copy today\'s report</button></div></section>';
  }

  /* ---------- answer sheet ---------- */
  function openSheet(key, v) {
    var p = key.split('|'), s = en.slots(p[0]).filter(function (z) { return z.id === p[1]; })[0], o = en.project().b[key] || { t: '' }, r = S.b[key] && S.b[key].st ? S.b[key] : {}, core = C.COUNT[p[1]]; if (!s) return;
    var life = /^l[12]$/.test(p[1]), cls = p[1] === 'bl' || life, sub = r.sub || ((p[1] === 'b1' || p[1] === 'b2') && o.s ? (o.s.indexOf('revision') > 0 ? o.s : o.s + ' Revision') + ' - ' + o.t : o.t), c0 = o.c ? o.c.s : ((o.items || []).filter(function (m) { return m.k; })[0] || {}).k, bks = P.backlog.map(function (b) { return b.s; });
    close(); sh = doc.createElement('div'); sh.className = 'sx-ov'; sh.dataset.key = key; sh.dataset.v = v;
    var h = '<div class="sx-sheet" role="dialog" aria-modal="true" aria-label="Mark this block"><div class="hh"><div><small>' + dl(p[0]) + ', ' + C.t12(s.f) + ' to ' + C.t12(s.t) + '</small><h2>' + esc(o.t) + '</h2></div><button type="button" class="hb sm" data-sx="close">Close</button></div>';
    if (core) h += seg('st', v, [['D', 'Done'], ['P', 'Partly'], ['M', 'Not done']]);
    if (v !== 'M') {
      if (p[1] === 'wk') h += '<div class="sx-two">' + fld('f', 'I woke up at', r.f || (p[0] === C.K(new Date()) && new Date().getHours() > 3 && new Date().getHours() < 10 ? C.pad(new Date().getHours()) + ':' + C.pad(new Date().getMinutes()) : s.f), { t: 'time' }) + '</div>';
      else {
        h += '<div class="sx-two">' + fld('f', 'From', r.f || s.f, { t: 'time' }) + fld('t', 'To', r.t || s.t, { t: 'time' }) + '</div>';
        if (life && o.items && o.items.length) h += '<div class="sx-f"><span>What you recovered</span><div class="sx-items">' + o.items.map(function (m) { return '<label><input type="checkbox" checked data-it="' + m.key + '"> ' + esc(m.lab || m.t) + '</label>'; }).join('') + '</div></div>';
        h += fld('sub', 'What I did (goes to your sheet)', sub, { a: 2 });
        if (cls && !(en.by[p[0]].bl) && (!life || c0 || !(o.items || []).length)) h += '<div class="sx-two"><label class="sx-f"><span>Backlog subject</span><select class="hsel" data-f="k">' + bks.map(function (b) { return '<option' + (b === (r.k || c0 || bks[0]) ? ' selected' : '') + '>' + b + '</option>'; }).join('') + '</select></label><div class="sx-f"><span>Classes finished</span>' + seg('n', r.n != null ? r.n : v === 'P' ? 0 : 1, [[0, '0'], [1, '1'], [2, '2'], [3, '3']]) + '</div></div>';
        if (p[1] !== 'rc') h += fld('rel', 'Relaxing after it (optional)', r.rel, { x: 'placeholder="e.g. 30 Min"' });
        if (/^(b1|b2|bl|so|l1|l2)$/.test(p[1]) && window.ssRecall) h += '<label class="sx-chk"><input type="checkbox" data-f="rc"' + ((v === 'D' ? !r.nr : r.rc) ? ' checked' : '') + '> ' + (v === 'D' ? 'Remind me to recall this topic from tomorrow' : 'Remind me to recall the part I finished') + '</label>';
      }
    }
    if (v !== 'D' && core) h += '<div class="sx-f"><span>' + (v === 'M' ? 'Why was it missed?' : 'What cut it short?') + ' Pick all that apply.</span>' + chips('rs', r.rs || [], C.REASONS.map(function (z) { return z[0]; })) + '</div>' + fld('nt', 'Note (optional)', r.nt) + '<p class="hmut">' + (p[0] >= '2027-02-28' ? 'The leave plan ends this Sunday.' : 'It moves to Sunday, not to tomorrow. Carry on with the next block.') + '</p>';
    h += '<p class="sx-err" role="alert"></p><div class="sx-acts"><button type="button" class="hb pri" data-sx="asave">Save</button>' + (r.st ? '<button type="button" class="hb" data-sx="aclear">Clear answer</button>' : '') + '</div></div>';
    sh.innerHTML = h; doc.body.appendChild(sh); doc.body.style.overflow = 'hidden'; var b = sh.querySelector('[data-sx=asave]'); if (b) b.focus({ preventScroll: true });
  }
  function close() { if (sh) { sh.remove(); sh = null; doc.body.style.overflow = ''; } }
  function form(el) {
    var o = {}; el.querySelectorAll('[data-f]').forEach(function (i) { o[i.dataset.f] = i.type === 'checkbox' ? i.checked : i.value.trim(); });
    el.querySelectorAll('[data-seg]').forEach(function (g) { var b = g.querySelector('[aria-pressed=true]'); o[g.dataset.seg] = b ? (isNaN(+b.dataset.v) ? b.dataset.v : +b.dataset.v) : ''; });
    el.querySelectorAll('[data-chips]').forEach(function (g) { o[g.dataset.chips] = [].map.call(g.querySelectorAll('[aria-pressed=true]'), function (b) { return b.dataset.v; }); }); return o;
  }
  function saveAnswer() {
    var key = sh.dataset.key, v = sh.dataset.v, p = key.split('|'), f = form(sh), old = S.b[key] || {}, r = { st: v }, w = C.weekNo(p[0]), before = en.week(w).miss, pj = en.project().b[key] || {};
    if (v !== 'D' && C.COUNT[p[1]] && !(f.rs && f.rs.length)) { sh.querySelector('.sx-err').textContent = 'Pick at least one reason. It takes two seconds and shows the pattern later.'; return; }
    if (v !== 'M') { r.f = f.f || '07:00'; r.t = f.t || ''; r.sub = f.sub || ''; if (f.rel) r.rel = f.rel; if (p[1] === 'so') r.n = v === 'D' ? 1 : 0; if (f.k) { r.k = f.k; r.n = f.n === '' ? 0 : f.n; } }
    if (f.rs && f.rs.length) r.rs = f.rs; if (f.nt) r.nt = f.nt; if (old.rec) r.rec = old.rec;
    var marks = ['d:' + p[0], 'w:' + w, 'bk'];
    if (/^l[12]$/.test(p[1])) {
      (old.it || []).forEach(function (k) { if (S.b[k]) { delete S.b[k].rec; S.b[k].u = Date.now(); marks.push('d:' + k.split('|')[0]); } });
      r.it = [].map.call(sh.querySelectorAll('[data-it]:checked'), function (i) { return i.dataset.it; });
      if (!r.it.length && old.it && old.it.length && !sh.querySelector('[data-it]')) r.it = old.it;
      r.it.forEach(function (k) { if (S.b[k]) { S.b[k].rec = p[0]; S.b[k].u = Date.now(); marks.push('d:' + k.split('|')[0]); } });
      r.so = r.it.filter(function (k) { return /\|so$/.test(k); }).length;
    }
    if (v === 'D' && f.rc === false) r.nr = 1; if (v === 'P' && f.rc) r.rc = 1;
    close();
    save('b', key, r, marks);
    var rt = rcOf(key); if (rt && rt.nx && v !== 'M') toast('Added to Recall. First recall: ' + C.dm(rt.nx) + '.');
    var aft = en.week(w).miss; if (v === 'M' && aft > 2 && aft > before) alarm(w);
  }
  function alarm(w) {
    close(); sh = doc.createElement('div'); sh.className = 'sx-ov'; var x = en.week(w), avoid = x.missed.filter(function (k) { return ((S.b[k] || {}).rs || []).some(function (r) { return C.REASONS.some(function (z) { return z[0] === r && z[1]; }); }); }).length;
    sh.innerHTML = '<div class="sx-sheet sx-red" role="alertdialog" aria-modal="true" aria-label="Warning"><h2>Stop. That is ' + x.miss + ' missed blocks this week.</h2>' + warnHtml(w, true) + (avoid ? '<p class="sx-p">' + avoid + ' of the ' + x.miss + ' had a reason that was in your control. Lives are for emergencies.</p>' : '') + '<div class="sx-acts"><button type="button" class="hb pri" data-sx="close">I will finish the next block</button></div></div>';
    doc.body.appendChild(sh); try { if (navigator.vibrate) navigator.vibrate([300, 150, 300]); } catch (e) {} sh.querySelector('button').focus();
    try { if ('Notification' in window && Notification.permission === 'granted') new Notification('Lives are over: ' + x.miss + ' blocks missed', { body: 'Sunday cannot absorb more. Finish the next block on time.', icon: 'icon-192.png' }); } catch (e) {}
  }
  function editSheet(d) {
    var x = en.by[d], pj = en.project().b; close(); sh = doc.createElement('div'); sh.className = 'sx-ov'; sh.dataset.d = d; var su = ['Economy', 'Geography', 'Science & Tech', 'Environment', 'Polity', 'Modern History', 'Group-I revision', 'Group-II revision', 'CSAT', 'Ancient, Medieval, Art & Culture', 'Mapping', 'Reserve days', 'Current affairs'];
    sh.innerHTML = '<div class="sx-sheet" role="dialog" aria-modal="true" aria-label="Change topics"><div class="hh"><div><small>' + dl(d) + '</small><h2>Change this day\'s topics</h2></div><button type="button" class="hb sm" data-sx="close">Close</button></div>' + ['b1', 'b2'].filter(function (b) { return pj[d + '|' + b]; }).map(function (b, i) { var o = pj[d + '|' + b], sz = en.slots(d).filter(function (z) { return z.id === b; })[0]; return '<h3>' + C.t12(sz.f) + ' to ' + C.t12(sz.t) + '</h3><label class="sx-f"><span>Subject</span><select class="hsel" data-f="s' + b + '">' + su.map(function (s) { return '<option' + (s === o.s ? ' selected' : '') + '>' + esc(s) + '</option>'; }).join('') + '</select></label>' + fld('t' + b, 'Topic', o.t, { a: 2 }); }).join('') + '<div class="sx-acts"><button type="button" class="hb pri" data-sx="esave">Save topics</button></div></div>';
    doc.body.appendChild(sh); doc.body.style.overflow = 'hidden';
  }
  function report(d) {
    var pj = en.project(), L = ['STEP day report, ' + dl(d) + ' 2027. Please update my sheets from this.']; var w = S.b[d + '|wk']; if (w) L.push('Woke up: ' + w.f);
    en.slots(d).forEach(function (s) { if (s.id === 'wk') return; var r = en.rec(s.key), o = pj.b[s.key]; L.push(s.f + '-' + s.t + ' ' + o.t + ': ' + (r ? ST[r.st][0] + (r.st !== 'M' ? ' (' + r.f + '-' + r.t + ', ' + r.sub + (r.rel ? ', relaxing ' + r.rel : '') + ')' : '') + (r.rs ? ', reason: ' + r.rs.join(', ') : '') : 'not marked')); });
    var j = S.j[d]; if (j) L.push('Journal: score ' + (j.sc || '-') + '/10, hours ' + (j.hr || '-') + ', mood ' + (j.md ? ['', 'Low', 'Okay', 'Good'][j.md] : '-') + '; recall: ' + [j.r1, j.r2, j.r3].filter(Boolean).join(' / ') + '; broke focus: ' + (j.br || '-') + '; differently: ' + (j.df || '-') + '; first task: ' + (j.fi || '-') + '; proud: ' + (j.pr || '-') + '; hard to ' + (j.ha || '-') + ' but I still ' + (j.st || '-') + '; if I keep improving: ' + (j.im || '-') + '; affirmation: ' + (j.af || '-'));
    return L.join('\n');
  }
  function copy(t, done) { function fb() { var a = doc.createElement('textarea'); a.value = t; doc.body.appendChild(a); a.select(); try { doc.execCommand('copy'); } catch (e) {} a.remove(); done(); } if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, fb); else fb(); }
  function toast(t) { var e = doc.querySelector('.sx-toast'); if (e) e.remove(); e = doc.createElement('div'); e.className = 'sx-toast'; e.setAttribute('role', 'status'); e.textContent = t; doc.body.appendChild(e); setTimeout(function () { e.remove(); }, 3500); }

  /* ---------- sync ---------- */
  function okUrl(u) { return /^https:\/\/script\.google\.com\/macros\/s\/[\w-]{20,}\/exec$/.test(u); }
  function sync(all, again) {
    var u = get(LU); if (!u || syncing || !P) return Promise.resolve(); if (!navigator.onLine) { msg = 'Offline. It will sync when you are back online.'; return Promise.resolve(); }
    var d = {}; try { d = JSON.parse(get(LD) || '{}'); } catch (e) {} var ks = Object.keys(d), days = {}, wks = {}, mos = {};
    ks.forEach(function (k) { var a = k.split(':'); if (a[0] === 'd' || a[0] === 'j') { days[a[1]] = 1; mos[a[1].slice(0, 7)] = 1; } if (a[0] === 'w' || a[0] === 'wk') wks[a[1]] = 1; if (a[0] === 'mo') mos[a[1]] = 1; });
    if (all === 'all') { Object.keys(S.b).forEach(function (k) { days[k.split('|')[0]] = 1; }); Object.keys(S.j).forEach(function (k) { days[k] = 1; }); Object.keys(S.wk).forEach(function (k) { wks[k] = 1; }); Object.keys(S.mo).forEach(function (k) { mos[k] = 1; }); }
    Object.keys(days).forEach(function (k) { wks[C.weekNo(k)] = 1; });
    var R = window.ssRecall, tp = R ? R.all() : {}, rc = {}, st = {}, pj = en.project(), body = { app: 'step', v: 2 };
    Object.keys(S).forEach(function (k) { st[k] = S[k]; }); Object.keys(tp).forEach(function (k) { var o = JSON.parse(JSON.stringify(tp[k])); o.u = o.t || 1; rc[k] = o; }); st.rc = rc; body.state = st;
    if (ks.length || all === 'all') {
      var nd = C.sunOf(en.today()), q; body.acc = Object.keys(days).filter(function (k) { return k >= P.start && en.by[k]; }).sort().map(function (k) { return en.accRow(k); });
      q = {}; Object.keys(S.j).concat(Object.keys(S.b).map(function (k) { return k.split('|')[0]; })).forEach(function (k) { if (k >= P.start && en.by[k] && (S.j[k] || Object.keys(S.b).some(function (z) { return z.indexOf(k) === 0 && S.b[z].st; }))) q[k] = 1; });
      var wk21 = []; for (var i = 1; i <= 21; i++) wk21.push(i);
      body.full = { tracker: en.trackerRows(), log: en.allLog(), journal: Object.keys(q).sort().map(function (k) { return en.journalRow(k); }), weeks: wk21.map(function (w) { return en.weekRow(w); }), months: Object.keys(MSUB).map(function (m) { return en.monthRow(m); }),
        subjects: SUBJ.map(function (s) { var z = S.sb[s[0]] || {}; return [s[0], s[1], z.o ? 'Yes' : '', z.p ? 'Yes' : ''].concat(en.subjectStats(s[0])); }), backlogs: en.backlogRows(), recall: en.recallRows(tp), reasons: (function () { var o = en.reasons(); return Object.keys(o).sort(function (x, y) { return o[y] - o[x]; }).map(function (k) { return [k, o[k]]; }); })(), stats: en.weekStats() };
      if (pj.b[nd + '|l1']) body.sunday = { date: nd, l1: pj.b[nd + '|l1'].t, l2: pj.b[nd + '|l2'].t };
      var rd = en.recallDays(tp, 7), rs = JSON.stringify(rd); if (rs !== get('step:rd')) body.recallDays = rd;
    }
    syncing = true; msg = 'Updating Google Sheets…'; line();
    return fetch(u, { method: 'POST', body: JSON.stringify(body), redirect: 'follow' }).then(function (r) { return r.json(); }).then(function (o) {
      if (!o.ok) throw new Error(o.error || 'The script refused the request');
      var ch = false; Object.keys(o.state || {}).forEach(function (s) { var a = o.state[s]; if (!a || typeof a !== 'object') return; if (s === 'rc') { if (R && R.merge(a)) ch = true; return; } S[s] = S[s] || {}; Object.keys(a).forEach(function (k) { if (a[k] && (!S[s][k] || (a[k].u || 0) > (S[s][k].u || 0))) { S[s][k] = a[k]; ch = true; } }); });
      put(LS, JSON.stringify(S)); var n = {}; try { n = JSON.parse(get(LD) || '{}'); } catch (e) {} ks.forEach(function (k) { if (d[k]) delete n[k]; }); put(LD, JSON.stringify(n)); put(LT, String(Date.now())); if (body.recallDays) put('step:rd', rs); msg = ''; eng(); if (autoRecall()) ch = true; syncing = false; if (ch && !again) { clearTimeout(syncT); syncT = setTimeout(function () { sync('all', true); }, 400); } if (ch && !sh && !typing()) render(); else line();
    }).catch(function (e) { syncing = false; msg = 'Sheets not updated yet (' + (e && e.message || 'no answer') + '). Your entries are safe here and will be sent again.'; line(); });
  }
  function line() { var e = doc.getElementById('sx-sm'); if (e) e.textContent = msg || syncLine(); }
  function typing() { var a = doc.activeElement; return a && /INPUT|TEXTAREA|SELECT/.test(a.tagName) && plan.contains(a); }

  /* ---------- events ---------- */
  function stat(id, t) { var e = doc.getElementById(id); if (e) e.textContent = t; }
  doc.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('[data-sx]'); if (!b) { if (sh && ev.target === sh && !sh.querySelector('[role=alertdialog]')) close(); return; } var a = b.dataset.sx, v = b.dataset.v, k = b.dataset.k;
    if (a === 'ans') openSheet(k, v);
    else if (a === 'cu') { var x = en.by[k.split('|')[0]][k.split('|')[1]]; save('b', k, v === 'D' ? { st: 'D', f: '', t: '', sub: x.s + ' - ' + x.t } : { st: 'M' }, ['cu', 'd:' + k.split('|')[0]]); var ct = rcOf(k); if (v === 'D' && ct) toast('Added to Recall. First recall: ' + C.dm(ct.nx) + '.'); }
    else if (a === 'seg') { var g = b.parentNode; g.querySelectorAll('button').forEach(function (z) { z.setAttribute('aria-pressed', String(z === b)); }); if (g.dataset.seg === 'st') openSheet(sh.dataset.key, v); }
    else if (a === 'chip') b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true'));
    else if (a === 'close') close(); else if (a === 'asave') saveAnswer();
    else if (a === 'aclear') { var key = sh.dataset.key, o = S.b[key] || {}; (o.it || []).forEach(function (z) { if (S.b[z]) { delete S.b[z].rec; S.b[z].u = Date.now(); } }); close(); save('b', key, { st: '' }, ['d:' + key.split('|')[0], 'bk']); }
    else if (a === 'askall') { openAsk = !openAsk; today(); }
    else if (a === 'goplan') { view = 'week'; wk = null; planTab(); window.ssTab('plan'); }
    else if (a === 'jr') { view = 'jr'; jd = b.dataset.d; planTab(); window.ssTab('plan'); }
    else if (a === 'view') { view = v; planTab(); var t = plan.querySelector('[aria-selected=true]'); if (t) { t.focus({ preventScroll: true }); t.scrollIntoView({ block: 'nearest', inline: 'center' }); } }
    else if (a === 'wk') { var c = Math.max(1, C.weekNo(en.today())); wk = v === '0' ? c : Math.min(21, Math.max(1, wk + +v)); planTab(); }
    else if (a === 'day') { view = 'week'; wk = C.weekNo(b.dataset.d); planTab(); }
    else if (a === 'jd') { jd = C.add(jd, +v); planTab(); }
    else if (a === 'mon') { mon = v; planTab(); }
    else if (a === 'edit') editSheet(b.dataset.d);
    else if (a === 'esave') { var f = form(sh), d = sh.dataset.d; close(); if (f.sb2) S.tp[d + '|b2'] = { s: f.sb2, t: f.tb2, u: Date.now() }; save('tp', d + '|b1', { s: f.sb1, t: f.tb1 }, 'd:' + d); }
    else if (a === 'bk') { save('bk', b.dataset.s, { n: Math.max(en.doneN(b.dataset.s), en.total(b.dataset.s) + +v) }, 'bk'); }
    else if (a === 'jsave') { var j = formGet(plan.querySelector('[data-form=j]')); save('j', jd, j, ['j:' + jd]); stat('sx-jm', 'Saved. ' + syncLine()); toast('Journal saved'); if (window.ssPages) window.ssPages.journal(jd); }
    else if (a === 'wsave') { var w0 = wk; save('wk', String(w0), form(plan.querySelector('[data-form=w]')), 'w:' + w0); stat('sx-wm', 'Saved.'); toast('Week ' + w0 + ' saved'); if (window.ssPages) window.ssPages.passport(window.ssPages.weekPage(w0) + 1); }
    else if (a === 'msave') { var m0 = mon; save('mo', m0, form(plan.querySelector('[data-form=m]')), 'mo:' + m0); stat('sx-mm', 'Saved.'); toast('Month saved'); if (window.ssPages) window.ssPages.passport(window.ssPages.monthPage(m0) + (C.K(new Date()) >= m0 + '-20' ? 1 : 0)); }
    else if (a === 'tick') { var r1 = en.rec(k); openSheet(k, 'D'); if (!sh) return; if (r1 && r1.st === 'D') { var cb = sh.querySelector('[data-sx=aclear]'); if (cb) cb.click(); toast('Mark removed'); } else saveAnswer(); }
    else if (a === 'hd') { var td0 = en.today(); hd = C.add(hd || (td0 < P.start ? P.start : td0), +v); if (hd === td0) hd = null; today(); }
    else if (a === 'mood') { var v0 = b.getAttribute('aria-pressed') === 'true' ? '' : +v; b.parentNode.querySelectorAll('button').forEach(function (z) { z.setAttribute('aria-pressed', String(z === b && v0 !== '')); }); dayPut(b.dataset.d, { md: v0 }); if (host.contains(b)) planTab(); else today(); }
    else if (a === 'pgj') window.ssPages.journal(b.dataset.d);
    else if (a === 'pgp') { var G = window.ssPages, w9 = b.dataset.d ? C.weekNo(b.dataset.d) : wk; G.passport(v === 'm' ? G.monthPage(mon) : v === 'c' ? G.monthPage(mon) + 1 : G.weekPage(Math.min(21, w9)) + (v === 'r' ? 1 : 0)); }
    else if (a === 'pgsave') { auto(plan.querySelector('[data-form=' + v + ']')); toast('Saved'); window.ssPages.passport(v === 'me' ? 2 : 60); }
    else if (a === 'stamp') { var z0 = Object.assign({}, S.sb[b.dataset.s] || {}); z0[v] = z0[v] ? 0 : 1; save('sb', b.dataset.s, z0, 'sb'); }
    else if (a === 'focus') { var q = k.split('|'), sl = en.slots(q[0]).filter(function (z) { return z.id === q[1]; })[0], e0 = C.mins(sl.t) || 1440, o1 = en.project().b[k]; if (window.ssFocus) window.ssFocus.start(Math.max(5, Math.min(180, e0 - en.clock())), o1.s || 'Study', o1.t.slice(0, 80)); }
    else if (a === 'report') copy(report(b.dataset.d), function () { toast('Report copied. Paste it to Claude.'); });
    else if (a === 'conn') { var u = doc.getElementById('sx-url').value.trim(); if (!okUrl(u)) { msg = 'That is not a web app URL. It starts with https://script.google.com/macros/s/ and ends with /exec.'; line(); return; } put(LU, u); sync('all').then(function () { planTab(); }); }
    else if (a === 'syncnow') sync('all').then(function () { planTab(); });
    else if (a === 'unconn') { put(LU, null); msg = ''; planTab(); }
    else if (a === 'link') copy(location.href.split(/[?#]/)[0] + '#connect=' + get(LU).split('/s/')[1].split('/')[0], function () { toast('Link copied. Open it on your other device. Do not share it.'); });
  });
  doc.addEventListener('keydown', function (e) { if (e.key === 'Escape' && sh) close(); });
  doc.addEventListener('change', function (e) { var d = e.target.dataset && e.target.dataset.score; if (d) { dayPut(d, { sc: e.target.value ? +e.target.value : '' }); if (host.contains(e.target)) planTab(); else today(); } });
  var auT = null; function late(f) { clearTimeout(auT); auT = setTimeout(function () { auT = null; if (f.isConnected) auto(f); }, 500); }
  plan.addEventListener('input', function (e) { var f = e.target.closest('[data-form]'); if (f && e.target.dataset.f) late(f); });
  plan.addEventListener('click', function (e) { var f = e.target.closest('[data-form]'), q = e.target.closest('button'); if (!f || !q) return; if (q.dataset.sx === 'seg' || q.dataset.sx === 'chip') setTimeout(function () { if (f.isConnected) auto(f); }, 0); else if (auT) { clearTimeout(auT); auT = null; auto(f); } }, true);

  function render() { eng(); today(); if (!typing()) planTab(); badge(); }
  function badge() { var n = en.unanswered().length, b = doc.querySelector('#dnav [data-tab=today]'); if (!b) return; var s = b.querySelector('.sx-nb'); if (!s) { s = doc.createElement('span'); s.className = 'dbadge sx-nb'; b.appendChild(s); } s.textContent = n; s.hidden = !n; }
  function hookConnect() { var m = /^#connect=([\w-]{20,})$/.exec(location.hash); if (!m) return; pre = 'https://script.google.com/macros/s/' + m[1] + '/exec'; msg = 'Check that this link came from your own other device, then tap Connect.'; history.replaceState(null, '', location.pathname + '#plan'); view = 'sync'; }
  load(); hookConnect(); if (!get('ss:exam')) put('ss:exam', '2027-05-23');
  fetch('step-plan.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (p) {
    P = p; eng(); autoRecall(); if (get(LU) && get('step:v') !== '52') { dirty('all'); put('step:v', '52'); } doc.body.classList.add('sx-on'); if (view === 'sync') { window.ssTab && window.ssTab('plan'); window.dispatchEvent(new Event('hashchange')); } render(); sync();
    var last = en.today() + en.clock(); setInterval(function () { if (sh || doc.hidden) return; eng(); var n = en.today() + en.clock(); if (n !== last) { last = n; today(); badge(); } }, 30000);
  }).catch(function () { host.innerHTML = '<section class="hcard"><p class="hmut">The plan could not load. Check your connection and reopen the app.</p></section>'; });
  doc.addEventListener('visibilitychange', function () { if (!doc.hidden && P) { load(); render(); sync(); } });
  window.addEventListener('online', function () { sync(); });
  window.addEventListener('storage', function (e) { if (e.key === LS && P) { load(); render(); } });
  window.ssStep = { rc: function () { if (!P) return; dirty('rc'); clearTimeout(syncT); syncT = setTimeout(sync, 1500); render(); }, state: function () { return S; }, engine: function () { return en; }, reload: function () { load(); render(); }, sync: sync };
})();
