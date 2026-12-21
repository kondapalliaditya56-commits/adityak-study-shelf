/* Government Schemes: 5 a day with full profile, memory hooks, spaced-repetition cards, quiz, browse and plan.
   Data: schemes/schemes.json (built by tools/build_schemes.py). Progress in this device only (localStorage 'sch:v1'). */
(function () {
  'use strict';
  var root = document.getElementById('sch-daily'); if (!root) return;
  var KEY = 'sch:v1', DAY = 864e5, BOX = [10 * 6e4, DAY, 3 * DAY, 7 * DAY, 21 * DAY];
  var D = null, S, tab = 'learn', Z = null, C = { list: null, i: 0, flip: false }, BR = { q: '', c: '', t: '', open: null };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function dk(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  var T = dk(new Date());
  function load() { try { S = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { S = {}; } S.n = S.n || 5; S.done = S.done || {}; S.box = S.box || {}; S.sel = S.sel || {}; S.log = S.log || {}; S.qdone = S.qdone || {}; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function lg() { return S.log[T] || (S.log[T] = { cards: 0, quiz: 0, qok: 0 }); }
  var st = document.createElement('style');
  st.textContent = '.sc-d{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:6px}.sc-d div{border:1px solid var(--line);border-radius:10px;padding:6px 8px;background:var(--surface2)}.sc-d b{display:block;font:700 10.5px var(--sans);letter-spacing:.05em;text-transform:uppercase;color:var(--muted)}.sc-d span{font:700 14px/1.35 var(--sans);color:var(--ink)}' +
    '.sc-news{border-left:3px solid var(--acc);padding:4px 10px;display:grid;gap:2px}.sc-news b{font:700 13px var(--sans)}.sc-news small{font:400 12.5px/1.45 var(--sans);color:var(--muted)}.sc-rel button{font:600 12px var(--sans);border:1px solid var(--line);background:var(--surface);color:var(--acc);border-radius:99px;padding:3px 10px;cursor:pointer;margin:0 6px 6px 0}' +
    '.sc-trap{background:var(--red-soft);border-radius:8px;padding:6px 10px;font:500 13.5px/1.5 var(--sans)}.sc-in{width:100%;box-sizing:border-box;border:1px solid var(--line);border-radius:10px;padding:9px 10px;font:400 14px var(--sans);background:var(--surface);color:var(--ink)}.sc-det{border:1px solid var(--line);border-radius:10px;background:var(--surface)}.sc-det>summary{list-style:none;cursor:pointer;padding:9px 11px;display:flex;gap:8px;align-items:center;font:600 14px/1.35 var(--sans)}.sc-det>summary::-webkit-details-marker{display:none}.sc-det>summary span:nth-child(2){flex:1;min-width:0}.sc-det>div{padding:0 10px 10px}';
  document.head.appendChild(st);
  function byId(id) { return D.map[id]; }
  function pickDay() {
    var ids = S.sel[T];
    if (ids && ids.length >= S.n) return ids.slice(0, Math.max(S.n, ids.length));
    ids = ids || [];
    D.queue.forEach(function (id) { if (ids.length < S.n && !S.done[id] && ids.indexOf(id) < 0) ids.push(id); });
    return (S.sel[T] = ids);
  }
  function cardsOf(id) { return D.cards.filter(function (c) { return c.i === id; }); }
  function schedule(id) { cardsOf(id).forEach(function (c) { if (!S.box[c.k]) S.box[c.k] = { b: 0, due: Date.now() }; }); }
  function dueList() { var now = Date.now(); return D.cards.filter(function (c) { var b = S.box[c.k]; return b && b.b < BOX.length && b.due <= now; }).sort(function (a, b) { return S.box[a.k].due - S.box[b.k].due; }); }
  function grade(c, g) { var b = S.box[c.k] || { b: 0 }; b.b = g === 0 ? 0 : Math.min(BOX.length, b.b + (g === 2 ? 2 : 1)); b.due = Date.now() + (b.b >= BOX.length ? 99 * DAY : BOX[b.b]); S.box[c.k] = b; lg().cards++; save(); }
  function ul(a) { return '<ul>' + a.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>'; }
  function full(s, withBtn) {
    var d = S.done[s.id], h = '<div class="ca-row"><span class="ca-chip ' + (s.t === 'A' ? 'vh' : 'm') + '">Tier ' + s.t + (s.t === 'A' ? ' · high yield' : '') + '</span><span class="ca-chip">' + esc(s.c) + '</span><span class="ca-chip">' + esc(s.y) + '</span></div>' +
      '<h3>' + esc(s.n) + '</h3><p class="ca-news">' + esc(s.w) + '</p><p class="ca-why">Ministry: ' + esc(s.m) + ' · ' + esc(s.ty) + '</p>' +
      '<div class="ca-h">Why it exists</div><p class="ca-news">' + esc(s.p) + '</p><div class="ca-h">Who gets it</div><p class="ca-news">' + esc(s.b) + '</p>' +
      '<div class="ca-h">How it works</div>' + ul(s.f) + '<div class="ca-h">Numbers to memorise</div><div class="sc-d">' + s.d.map(function (x) { return '<div><b>' + esc(x[0]) + '</b><span>' + esc(x[1]) + '</span></div>'; }).join('') + '</div>' +
      '<div class="ca-h">In the news</div>' + (s.rec.length ? s.rec.map(function (r) { return '<div class="sc-news"><b>' + esc(r.t) + '</b><small>' + esc(r.m) + ' · ' + esc(r.s) + '</small></div>'; }).join('') : '<p class="ca-src">Not covered in the August to October magazines. Add it here when it appears in the news.</p>') +
      '<div class="ca-mn"><div class="ca-h" style="margin:0">Memory hook</div><div class="ca-tiles">' + s.mn.w.map(function (w) { return '<b>' + esc(w) + '</b>'; }).join('') + '</div><p>' + esc(s.mn.note) + '</p><ol>' + s.mn.parts.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ol></div>' +
      '<div class="ca-h">Prelims traps</div>' + s.tr.map(function (t) { return '<div class="sc-trap">' + esc(t) + '</div>'; }).join('') +
      '<div class="ca-h">Mains angle</div><div class="ca-kws">' + s.ma.k.map(function (k) { return '<span>' + esc(k) + '</span>'; }).join('') + '</div><p class="ca-news">' + esc(s.ma.ang) + '</p>';
    if (s.rel.length) h += '<div class="ca-h">Connected schemes</div><div class="sc-rel">' + s.rel.map(function (r) { return r[1] ? '<button data-sc="open" data-scid="' + esc(r[1]) + '">' + esc(r[0]) + '</button>' : '<span class="ca-chip" style="margin-right:6px">' + esc(r[0]) + '</span>'; }).join('') + '</div>';
    if (withBtn) h += '<div class="ca-row"><span class="ca-src">Compiled from public scheme guidelines; check figures against the latest PIB release</span><span style="flex:1"></span><button class="ca-btn' + (d ? ' ghost' : '') + ' sm" data-sc="done" data-scid="' + esc(s.id) + '">' + (d ? '✓ Learned · undo' : 'Mark as learned') + '</button></div>';
    return h;
  }
  function vLearn() {
    var ids = pickDay(), n = ids.filter(function (i) { return S.done[i]; }).length;
    if (!ids.length) return '<p class="ca-empty">You have learned every scheme loaded so far. More are added as the library grows.</p>';
    return '<div class="ca-row"><b style="font:700 14px var(--sans)">Today’s ' + ids.length + ' schemes</b><span style="flex:1"></span><select class="ca-sel" id="sc-n" aria-label="Schemes per day">' + [3, 5, 8].map(function (k) { return '<option value="' + k + '"' + (k === S.n ? ' selected' : '') + '>' + k + ' a day</option>'; }).join('') + '</select></div>' +
      ids.map(function (id, k) { var s = byId(id); return '<details class="sc-det"' + (k === 0 ? ' open' : '') + '><summary><span class="ca-chip ' + (s.t === 'A' ? 'vh' : 'm') + '">' + s.t + '</span><span>' + esc(s.n) + '</span>' + (S.done[id] ? '<span class="ca-chip m">✓</span>' : '') + '</summary><div class="ca-it" style="border:0;padding:4px 2px">' + full(s, 1) + '</div></details>'; }).join('') +
      '<p class="ca-src">' + n + ' of ' + ids.length + ' learned today. Learned schemes enter your flashcards and quizzes.</p>';
  }
  function vCards() {
    var due = dueList(), lim = 15;
    if (!C.list) { C.list = due.slice(0, lim); C.i = 0; C.flip = false; }
    if (!Object.keys(S.box).length) return '<div class="ca-empty">No flashcards yet. Mark a scheme as learned and its cards appear here.</div>';
    if (C.i >= C.list.length) { var rest = dueList().length; return '<div class="ca-card"><h3 style="margin:0">' + (C.list.length ? 'Round done' : 'Nothing due') + '</h3><p class="ca-news">' + rest + ' still due now, ' + Object.keys(S.box).length + ' cards in your deck.</p>' + (rest ? '<button class="ca-btn" data-sc="more">Review ' + Math.min(rest, lim) + ' more</button>' : '') + '</div>'; }
    var c = C.list[C.i], s = byId(c.i);
    return '<div class="ca-row"><span class="ca-chip">' + esc(s.c) + '</span><span class="ca-src">Card ' + (C.i + 1) + ' of ' + C.list.length + ' · box ' + ((S.box[c.k] || { b: 0 }).b + 1) + ' of 5</span></div><div class="ca-prog"><i style="width:' + Math.round(C.i / C.list.length * 100) + '%"></i></div><div class="ca-card"><p class="cq">' + esc(c.f) + '</p>' + (C.flip ? '<p class="cans">' + esc(c.b) + '</p><div class="ca-row"><button class="ca-btn bad" data-sc="g0">Again</button><button class="ca-btn ghost" data-sc="g1">Good</button><button class="ca-btn" data-sc="g2">Easy</button></div>' : '<button class="ca-btn ghost" data-sc="flip">Show answer</button>') + '</div>';
  }
  function qPool() {
    var ids = pickDay(), p = D.qs.filter(function (q) { return !S.qdone[q.k] && (S.done[q.i] || ids.indexOf(q.i) >= 0); });
    if (p.length < 8) p = p.concat(D.qs.filter(function (q) { return !S.qdone[q.k] && p.indexOf(q) < 0; }));
    return p.slice(0, 8);
  }
  function vQuiz() {
    if (!Z) Z = { list: qPool(), i: 0, pick: null, score: 0, miss: [] };
    if (!Z.list.length) return '<div class="ca-empty">You have answered every question loaded so far.</div>';
    if (Z.i >= Z.list.length) return '<div class="ca-card"><h3 style="margin:0">' + Z.score + ' of ' + Z.list.length + ' correct</h3><p class="ca-news">' + (Z.miss.length ? 'The cards for the schemes you missed are back in Box 1.' : 'Clean sheet.') + '</p><button class="ca-btn" data-sc="qagain">Another set</button></div>';
    var q = Z.list[Z.i], L = 'ABCD', h = '<div class="ca-row"><span class="ca-chip">' + esc(byId(q.i).c) + '</span><span class="ca-src">Question ' + (Z.i + 1) + ' of ' + Z.list.length + '</span></div><div class="ca-card"><p class="cq" style="font-size:16px">' + esc(q.q) + '</p>';
    q.o.forEach(function (o, k) { var c = ''; if (Z.pick !== null) c = k === q.a ? ' ok' : (k === Z.pick ? ' no' : ''); h += '<button class="ca-opt' + c + '" data-sc="opt" data-sck="' + k + '"' + (Z.pick !== null ? ' disabled' : '') + '><b>' + L[k] + '.</b> ' + esc(o) + '</button>'; });
    if (Z.pick !== null) { var ok = Z.pick === q.a; h += '<div class="ca-exp ' + (ok ? 'ok' : 'no') + '"><b>' + (ok ? 'Correct.' : 'Not quite. The answer is ' + L[q.a] + '.') + '</b> ' + esc(q.e) + '</div><button class="ca-btn" data-sc="qnext">' + (Z.i + 1 >= Z.list.length ? 'See score' : 'Next') + '</button>'; }
    return h + '</div>';
  }
  function vBrowse() {
    var ql = BR.q.toLowerCase(), list = D.schemes.filter(function (s) { return (!BR.c || s.c === BR.c) && (!BR.t || s.t === BR.t) && (!ql || (s.n + ' ' + s.a + ' ' + s.m).toLowerCase().indexOf(ql) >= 0); });
    var h = '<input class="sc-in" id="sc-q" type="search" placeholder="Search schemes, ministry, acronym…" value="' + esc(BR.q) + '"><div class="ca-row"><select class="ca-sel" id="sc-c"><option value="">All categories</option>' + D.cats.map(function (c) { return '<option' + (BR.c === c ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('') + '</select><select class="ca-sel" id="sc-t"><option value="">All tiers</option><option value="A"' + (BR.t === 'A' ? ' selected' : '') + '>Tier A</option><option value="B"' + (BR.t === 'B' ? ' selected' : '') + '>Tier B</option></select><span class="ca-src">' + list.length + ' schemes</span></div>';
    return h + list.map(function (s) { return '<details class="sc-det" data-scid="' + esc(s.id) + '"' + (BR.open === s.id ? ' open' : '') + '><summary><span class="ca-chip ' + (s.t === 'A' ? 'vh' : 'm') + '">' + s.t + '</span><span>' + esc(s.n) + '</span>' + (S.done[s.id] ? '<span class="ca-chip m">✓</span>' : '') + '</summary><div class="ca-it" style="border:0;padding:4px 2px">' + (BR.open === s.id ? full(s, 1) : '') + '</div></details>'; }).join('');
  }
  function vPlan() {
    var ids = pickDay(), n = ids.filter(function (i) { return S.done[i]; }).length, l = lg(), h = '';
    function row(on, t, sub) { return '<div class="ca-chk ' + (on ? 'on' : '') + '"><b>' + (on ? '✓' : '') + '</b><span>' + t + '<br><small style="font-weight:400;color:var(--muted)">' + sub + '</small></span></div>'; }
    h += row(n === ids.length && ids.length, 'Learn today’s schemes', n + ' of ' + ids.length) + row(l.cards >= 5, 'Review flashcards', l.cards + ' done today · ' + dueList().length + ' due now') + row(l.quiz > 0, 'Quiz', l.quiz ? l.qok + ' of ' + l.quiz + ' correct' : 'not started');
    var tot = D.schemes.length, dn = Object.keys(S.done).length, left = tot - dn, days = Math.ceil(left / S.n);
    h += '<p class="ca-src" style="margin-top:8px">' + dn + ' of ' + tot + ' schemes learned. At ' + S.n + ' a day, the library is finished in about ' + days + ' days. Tier A (high yield) comes first.</p>';
    return h;
  }
  function prog() {
    var el = document.getElementById('sch-prog'); if (!el) return;
    var tot = D.schemes.length, dn = Object.keys(S.done).length, due = dueList().length, mast = Object.keys(S.box).filter(function (k) { return S.box[k].b >= BOX.length; }).length, deck = Object.keys(S.box).length, qa = 0, qo = 0;
    Object.keys(S.log).forEach(function (k) { qa += S.log[k].quiz || 0; qo += S.log[k].qok || 0; });
    var by = {}, bt = {}; D.schemes.forEach(function (s) { bt[s.c] = (bt[s.c] || 0) + 1; if (S.done[s.id]) by[s.c] = (by[s.c] || 0) + 1; });
    function t(n, l) { return '<div class="stat"><b>' + n + '</b><span>' + l + '</span></div>'; }
    el.innerHTML = '<div class="stats" style="grid-template-columns:repeat(2,1fr)">' + t(dn + '/' + tot, 'schemes learned') + t(due, 'cards due') + t(mast + '/' + deck, 'cards mastered') + t(qa ? Math.round(qo / qa * 100) + '%' : '–', 'quiz accuracy') + '</div><div class="ca-h" style="margin-top:8px">Coverage by category</div><div class="ca-bars">' + Object.keys(bt).sort().map(function (k) { var a = by[k] || 0; return '<div class="ca-bar" style="grid-template-columns:120px 1fr auto"><span>' + esc(k) + '</span><div class="ca-prog"><i style="width:' + Math.round(a / bt[k] * 100) + '%"></i></div><span>' + a + '/' + bt[k] + '</span></div>'; }).join('') + '</div>';
  }
  function paint() {
    var due = dueList().length, h = '<div class="ca-wrap"><div class="ca-tabs" role="tablist">' + [['learn', 'Learn'], ['cards', 'Cards'], ['quiz', 'Quiz'], ['browse', 'Browse'], ['plan', 'Plan']].map(function (t) { return '<button role="tab" class="' + (tab === t[0] ? 'on' : '') + '" data-sc="tab" data-sct="' + t[0] + '">' + t[1] + (t[0] === 'cards' && due ? '<i>' + due + '</i>' : '') + '</button>'; }).join('') + '</div><div>';
    h += tab === 'learn' ? vLearn() : tab === 'cards' ? vCards() : tab === 'quiz' ? vQuiz() : tab === 'browse' ? vBrowse() : vPlan();
    root.innerHTML = h + '</div></div>'; prog(); try { window.dispatchEvent(new CustomEvent('sch:due', { detail: due })); } catch (e) {}
  }
  function keep(fn) { var op = []; root.querySelectorAll('details[open]').forEach(function (d) { var s = d.querySelector('summary span:nth-child(2)'); if (s) op.push(s.textContent); }); var y = window.scrollY; fn(); root.querySelectorAll('details').forEach(function (d) { var s = d.querySelector('summary span:nth-child(2)'); if (s && op.indexOf(s.textContent) >= 0) d.open = true; }); window.scrollTo(0, y); }
  root.addEventListener('change', function (e) {
    var id = e.target.id;
    if (id === 'sc-n') { S.n = +e.target.value; delete S.sel[T]; save(); paint(); }
    if (id === 'sc-c') { BR.c = e.target.value; paint(); } if (id === 'sc-t') { BR.t = e.target.value; paint(); }
  });
  root.addEventListener('input', function (e) { if (e.target.id === 'sc-q') { BR.q = e.target.value; var p = e.target.selectionStart; paint(); var i = document.getElementById('sc-q'); if (i) { i.focus(); i.setSelectionRange(p, p); } } });
  root.addEventListener('toggle', function (e) { var d = e.target; if (tab === 'browse' && d.classList && d.classList.contains('sc-det') && d.open && d.getAttribute('data-scid') && BR.open !== d.getAttribute('data-scid')) { BR.open = d.getAttribute('data-scid'); var inner = d.querySelector('.ca-it'); if (inner && !inner.innerHTML) inner.innerHTML = full(byId(BR.open), 1); } }, true);
  root.addEventListener('click', function (e) {
    var b = e.target.closest('[data-sc]'); if (!b) return; var a = b.getAttribute('data-sc');
    if (a === 'tab') { tab = b.getAttribute('data-sct'); if (tab === 'cards') C.list = null; paint(); return; }
    if (a === 'done') { var id = b.getAttribute('data-scid'); if (S.done[id]) delete S.done[id]; else { S.done[id] = Date.now(); schedule(id); } save(); keep(paint); return; }
    if (a === 'open') { BR.open = b.getAttribute('data-scid'); BR.q = ''; BR.c = ''; BR.t = ''; tab = 'browse'; paint(); var d = root.querySelector('details[data-scid="' + BR.open + '"]'); if (d) { d.open = true; d.querySelector('.ca-it').innerHTML = full(byId(BR.open), 1); d.scrollIntoView(); } return; }
    if (a === 'flip') { C.flip = true; paint(); return; }
    if (a === 'more') { C.list = dueList().slice(0, 15); C.i = 0; C.flip = false; paint(); return; }
    if (/^g[012]$/.test(a)) { grade(C.list[C.i], +a[1]); C.i++; C.flip = false; paint(); return; }
    if (a === 'opt') { var q = Z.list[Z.i], k = +b.getAttribute('data-sck'); if (Z.pick !== null) return; Z.pick = k; S.qdone[q.k] = 1; var l = lg(); l.quiz++; if (k === q.a) { Z.score++; l.qok++; } else { Z.miss.push(q); cardsOf(q.i).forEach(function (c) { S.box[c.k] = { b: 0, due: Date.now() }; }); } save(); paint(); return; }
    if (a === 'qnext') { Z.i++; Z.pick = null; paint(); return; }
    if (a === 'qagain') { Z = null; paint(); return; }
  });
  load();
  root.innerHTML = '<p class="ca-empty">Loading schemes…</p>';
  fetch('schemes/schemes.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) {
    D = d; D.map = {}; d.schemes.forEach(function (s) { D.map[s.id] = s; });
    D.cards.forEach(function (c, k) { c.k = 'c' + c.i + '-' + k; }); D.qs.forEach(function (q, k) { q.k = 'q' + q.i + '-' + k; });
    Object.keys(S.done).forEach(schedule); save();
    paint();
  }).catch(function () { root.innerHTML = '<p class="ca-empty">Schemes could not load. Open the app once with internet, then it works offline.</p>'; });
})();
