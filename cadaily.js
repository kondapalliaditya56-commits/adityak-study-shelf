/* Daily Current Affairs for the Learn tab: Read, Cards (spaced repetition), Quiz, Write, Plan.
   Data: cadaily/manifest.json -> cadaily/<yyyy-mm>.json (built by tools/build_ca_daily.py). Progress lives in this device only (localStorage 'ca:v1'). */
(function () {
  'use strict';
  var root = document.getElementById('ca-daily');
  if (!root) return;
  var KEY = 'ca:v1', DAY = 864e5, BOX = [10 * 6e4, DAY, 3 * DAY, 7 * DAY, 21 * DAY];
  var MODES = { 5: { c: 2, r: 3, cards: 8, qz: 3, nm: 'Quick · 5 min' }, 15: { c: 5, r: 5, cards: 15, qz: 5, nm: 'Normal · 15 min' }, 30: { c: 5, r: 5, cards: 25, qz: 8, nm: 'Deep · 30 min' } };
  var PRI = { VH: 'Very high', H: 'High', M: 'Medium', L: 'Low' };
  var D = { items: {}, cards: [], qs: [], qc: [], qr: [], terms: [], kw: {}, months: [] }, S, tab = 'read', Z = null, C = { flip: false, list: null, i: 0, done: 0 };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function today() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function load() { try { S = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { S = {}; } S.mode = S.mode || 15; S.read = S.read || {}; S.box = S.box || {}; S.sel = S.sel || {}; S.log = S.log || {}; S.qdone = S.qdone || {}; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  var T = today();
  function lg() { return S.log[T] || (S.log[T] = { cards: 0, quiz: 0, qok: 0, write: 0 }); }
  /* ---------- css ---------- */
  var css = '#h-cac,#ca-daily,.ca-wrap,.ca-it,.ca-quick,.ca-card,.ca-quick>div{min-width:0;max-width:100%;box-sizing:border-box}.ca-wrap *{overflow-wrap:anywhere}#ca-daily{--p-vh:#B3261E;--p-h:#B25E09;--p-m:#0E6B5C;--p-l:#6B7280}' +
    '.ca-wrap{display:grid;gap:10px}.ca-top{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.ca-top .sp{flex:1}' +
    '.ca-tabs{display:flex;gap:4px;overflow-x:auto;scrollbar-width:none;border-bottom:1px solid var(--line)}.ca-tabs button{border:0;background:none;font:700 13.5px var(--sans);color:var(--muted);padding:8px 11px;border-bottom:3px solid transparent;cursor:pointer;white-space:nowrap;min-height:40px}' +
    '.ca-tabs button.on{color:var(--acc);border-color:var(--acc)}.ca-tabs i{font-style:normal;font:700 10.5px var(--sans);background:var(--surface2);border-radius:99px;padding:1px 6px;margin-left:4px;color:var(--muted)}' +
    '.ca-sel{font:600 12.5px var(--sans);border:1px solid var(--line);background:var(--surface);color:var(--ink);border-radius:8px;padding:6px 8px;min-height:36px}' +
    '.ca-it{border:1px solid var(--line);border-radius:12px;background:var(--surface);padding:12px;display:grid;gap:8px}.ca-it.cdone{border-color:var(--good);background:var(--good-soft)}' +
    '.ca-row{display:flex;gap:6px;flex-wrap:wrap;align-items:center}.ca-chip{font:700 10.5px var(--sans);letter-spacing:.05em;text-transform:uppercase;border-radius:99px;padding:2px 8px;background:var(--surface2);color:var(--muted)}' +
    '.ca-chip.vh{background:var(--red-soft);color:var(--p-vh)}.ca-chip.h{background:#FDF0DC;color:var(--p-h)}.ca-chip.m{background:var(--good-soft);color:var(--p-m)}.ca-chip.l{background:var(--surface2);color:var(--p-l)}' +
    '.ca-it h3{margin:0;font:700 17px/1.3 var(--serif,Georgia,serif);color:var(--ink)}.ca-why{font:italic 400 12.5px/1.45 var(--sans);color:var(--muted);margin:0}.ca-news{font:500 14px/1.55 var(--sans);margin:0}' +
    '.ca-it ul{margin:0;padding-left:18px;display:grid;gap:4px;font:400 13.5px/1.5 var(--sans)}.ca-h{font:700 11px var(--sans);letter-spacing:.06em;text-transform:uppercase;color:var(--muted);margin:2px 0 -2px}' +
    '.ca-mn{border:1.5px dashed var(--saf);background:var(--saf-soft);border-radius:10px;padding:8px 10px;display:grid;gap:5px}.ca-tiles{display:flex;gap:6px;flex-wrap:wrap}.ca-tiles b{font:800 16px var(--serif,Georgia,serif);color:var(--saf);background:var(--surface);border:1px solid var(--saf);border-radius:8px;padding:2px 9px;min-width:30px;text-align:center}' +
    '.ca-mn ol{margin:0;padding-left:20px;font:400 13px/1.5 var(--sans)}.ca-mn p{margin:0;font:600 13px var(--sans);color:var(--saf)}' +
    '.ca-kws{display:flex;gap:5px;flex-wrap:wrap}.ca-kws span{font:600 11.5px var(--sans);border:1px solid var(--line);border-radius:99px;padding:2px 8px;color:var(--muted)}.ca-kws span.hit{background:var(--good-soft);border-color:var(--good);color:var(--good)}' +
    '.ca-src{font:400 11.5px var(--sans);color:var(--muted)}.ca-links a{font:600 12.5px var(--sans);color:var(--acc);margin-right:10px}.ca-btn{font:700 13px var(--sans);border-radius:10px;border:1px solid var(--acc);background:var(--acc);color:#fff;padding:9px 14px;cursor:pointer;min-height:42px}' +
    '.ca-btn.ghost{background:var(--surface);color:var(--acc)}.ca-btn.bad{background:var(--surface);color:var(--red);border-color:var(--red)}.ca-btn.sm{padding:5px 10px;min-height:34px;font-size:12.5px}' +
    '.ca-quick{border:1px solid var(--line);border-radius:10px;background:var(--surface);padding:0}.ca-quick>summary>span:nth-child(2){flex:1;min-width:0}.ca-quick>summary>.ca-chip{flex:none}.ca-quick>summary{list-style:none;cursor:pointer;padding:9px 11px;display:flex;gap:8px;align-items:center;font:600 13.5px/1.35 var(--sans)}.ca-quick>summary::-webkit-details-marker{display:none}.ca-quick>div{padding:0 11px 10px;display:grid;gap:6px}' +
    '.ca-quick.cdone{background:var(--good-soft);border-color:var(--good)}.ca-quick .ca-ck{margin-left:auto;font:700 11px var(--sans);color:var(--good)}' +
    '.ca-card{border:1px solid var(--line);border-radius:14px;background:var(--surface);padding:16px;display:grid;gap:12px;min-height:200px;align-content:start}.ca-card .cq{font:700 18px/1.4 var(--serif,Georgia,serif);margin:0}.ca-card .cans{font:500 15px/1.55 var(--sans);margin:0;padding:10px;border-left:3px solid var(--acc);background:var(--surface2);border-radius:0 8px 8px 0}' +
    '.ca-blank{border-bottom:2px solid var(--acc);color:var(--acc);font-weight:800}.ca-prog{height:6px;border-radius:9px;background:var(--surface2);overflow:hidden}.ca-prog>i{display:block;height:100%;background:var(--acc)}' +
    '.ca-opt{display:block;width:100%;text-align:left;border:1.5px solid var(--line);background:var(--surface);color:var(--ink);border-radius:10px;padding:10px 12px;font:500 14px/1.45 var(--sans);cursor:pointer;margin-top:6px}.ca-opt.ok{border-color:var(--good);background:var(--good-soft)}.ca-opt.no{border-color:var(--red);background:var(--red-soft)}' +
    '.ca-exp{padding:10px;border-radius:10px;font:400 13.5px/1.55 var(--sans);background:var(--surface2)}.ca-exp.ok{background:var(--good-soft)}.ca-exp.no{background:var(--red-soft)}' +
    '.ca-ta{width:100%;min-height:130px;box-sizing:border-box;border:1px solid var(--line);border-radius:10px;padding:10px;font:400 14px/1.5 var(--sans);background:var(--surface);color:var(--ink)}' +
    '.ca-bars{display:grid;gap:6px}.ca-bar{display:grid;grid-template-columns:92px 1fr auto;gap:8px;align-items:center;font:600 12.5px var(--sans)}.ca-chk{display:flex;gap:10px;align-items:center;font:600 14px var(--sans);padding:8px 0;border-bottom:1px dashed var(--line)}.ca-chk b{width:22px;height:22px;border-radius:50%;border:2px solid var(--line);display:grid;place-items:center;font-size:12px;color:#fff}.ca-chk.on b{background:var(--good);border-color:var(--good)}' +
    '.ca-term{border-left:4px solid var(--saf);padding:8px 12px;background:var(--saf-soft);border-radius:0 10px 10px 0;display:grid;gap:3px}.ca-term h4{margin:0;font:800 15px var(--serif,Georgia,serif)}.ca-term p{margin:0;font:400 13.5px/1.5 var(--sans)}.ca-empty{font:400 14px/1.55 var(--sans);color:var(--muted);padding:6px 0}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  /* ---------- data ---------- */
  function mergeMonth(m) {
    var base = D.cards.length, bq = D.qs.length;
    m.items.forEach(function (x) { x.month = m.label; D.items[x.i] = x; });
    m.cards.forEach(function (c, k) { c.k = m.key + 'c' + k; D.cards.push(c); });
    m.qs.forEach(function (q, k) { q.k = m.key + 'q' + k; D.qs.push(q); });
    D.qc = D.qc.concat(m.qc); D.qr = D.qr.concat(m.qr);
    if (m.term) D.terms.push(m.term);
    if (m.kwset) D.kw[m.key] = m.kwset;
    D.months.push(m.label);
  }
  function fetchJ(u) { return fetch(u, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }); }
  /* ---------- selection of the day ---------- */
  function pick() {
    var m = MODES[S.mode], sel = S.sel[T];
    if (sel && sel.mode === S.mode) return sel;
    function next(q, n, ex) { var o = []; q.forEach(function (id) { if (o.length < n && !S.read[id] && ex.indexOf(id) < 0) o.push(id); }); return o; }
    var keep = sel && sel.mode !== S.mode ? sel : null;
    var core = next(D.qc, m.c, []), rapid = next(D.qr, m.r, []);
    if (keep) { core = keep.core.concat(next(D.qc, Math.max(0, m.c - keep.core.length), keep.core)).slice(0, Math.max(m.c, keep.core.length)); rapid = keep.rapid.concat(next(D.qr, Math.max(0, m.r - keep.rapid.length), keep.rapid)).slice(0, Math.max(m.r, keep.rapid.length)); }
    if (core.length < m.c) core = core.concat(next(D.qr, m.c - core.length, rapid)); /* articles ran out: promote rapid items */
    return (S.sel[T] = { mode: S.mode, core: core, rapid: rapid });
  }
  function todayIds() { var s = pick(); return s.core.concat(s.rapid); }
  /* ---------- cards ---------- */
  function cardsOf(id) { return D.cards.filter(function (c) { return c.i === id; }); }
  function schedule(id) { cardsOf(id).forEach(function (c) { if (!S.box[c.k]) S.box[c.k] = { b: 0, due: Date.now() }; }); }
  function dueList() {
    var now = Date.now(), o = [];
    D.cards.forEach(function (c) { var b = S.box[c.k]; if (b && b.b < BOX.length && b.due <= now) o.push(c); });
    o.sort(function (a, b) { return S.box[a.k].due - S.box[b.k].due; }); return o;
  }
  function grade(c, g) { var b = S.box[c.k] || { b: 0 }; b.b = g === 0 ? 0 : Math.min(BOX.length, b.b + (g === 2 ? 2 : 1)); b.due = Date.now() + (b.b >= BOX.length ? 99 * DAY : BOX[b.b]); S.box[c.k] = b; lg().cards++; save(); }
  /* ---------- views ---------- */
  function chip(p) { return '<span class="ca-chip ' + p.toLowerCase() + '">' + esc(PRI[p] || p) + ' priority</span>'; }
  function itemHTML(x, core) {
    var d = S.read[x.i], h = '<article class="ca-it' + (d ? ' cdone' : '') + '" data-cid="' + esc(x.i) + '"><div class="ca-row">' + chip(x.p) + '<span class="ca-chip">' + esc(x.sub) + ' · ' + esc(x.gs) + '</span></div>' +
      '<h3>' + esc(x.t) + '</h3><p class="ca-news">' + esc(x.nw) + '</p><p class="ca-why">Why it matters: ' + esc(x.w) + '</p>';
    if (x.k && x.k.length) h += '<div class="ca-h">Know this</div><ul>' + x.k.map(function (k) { return '<li>' + esc(k) + '</li>'; }).join('') + '</ul>';
    if (x.mn) h += '<div class="ca-mn"><div class="ca-h" style="margin:0">Memory hook</div><div class="ca-tiles">' + x.mn.word.map(function (w) { return '<b>' + esc(w) + '</b>'; }).join('') + '</div><p>' + esc(x.mn.note) + '</p><ol>' + x.mn.parts.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ol></div>';
    if (x.pf && x.pf.length && !x.mn) h += '<div class="ca-h">Prelims fodder</div><ul>' + x.pf.map(function (k) { return '<li>' + esc(k) + '</li>'; }).join('') + '</ul>';
    if (x.mm) h += '<div class="ca-h">Mains angle</div><p class="ca-news">' + esc(x.mm) + '</p>';
    if (x.kw && x.kw.length) h += '<div class="ca-h">Mains keywords</div><div class="ca-kws">' + x.kw.map(function (k) { return '<span>' + esc(k) + '</span>'; }).join('') + '</div>';
    if (x.l && x.l.length) h += '<div class="ca-links">' + x.l.map(function (l) { return '<a href="' + esc(l[1]) + '">' + (l[2] ? 'Closest chapter: ' : 'Read in notes: ') + esc(l[0]) + ' ↗</a>'; }).join('') + '</div>';
    h += '<div class="ca-row"><span class="ca-src">' + esc(x.src) + '</span><span style="flex:1"></span><button class="ca-btn' + (d ? ' ghost' : '') + ' sm" data-ca="read" data-cid="' + esc(x.i) + '">' + (d ? '✓ Read · undo' : 'Mark as read') + '</button></div></article>';
    return h;
  }
  function quickHTML(x) {
    var d = S.read[x.i];
    return '<details class="ca-quick' + (d ? ' cdone' : '') + '"><summary>' + '<span class="ca-chip ' + x.p.toLowerCase() + '">' + esc(x.p) + '</span><span>' + esc(x.t) + '</span>' + (d ? '<span class="ca-ck">✓</span>' : '') + '</summary><div><p class="ca-news">' + esc(x.nw) + '</p>' +
      (x.k && x.k.length ? '<ul>' + x.k.slice(0, 3).map(function (k) { return '<li>' + esc(k) + '</li>'; }).join('') + '</ul>' : '') +
      (x.l && x.l.length ? '<div class="ca-links">' + x.l.map(function (l) { return '<a href="' + esc(l[1]) + '">Closest chapter: ' + esc(l[0]) + ' ↗</a>'; }).join('') + '</div>' : '') +
      '<div class="ca-row"><span class="ca-src">' + esc(x.src) + '</span><span style="flex:1"></span><button class="ca-btn ' + (d ? 'ghost ' : '') + 'sm" data-ca="read" data-cid="' + esc(x.i) + '">' + (d ? '✓ Got it · undo' : 'Got it') + '</button></div></div></details>';
  }
  function vRead() {
    var s = pick(), h = '', n = s.core.length + s.rapid.length, r = s.core.concat(s.rapid).filter(function (id) { return S.read[id]; }).length;
    if (!n) return '<p class="ca-empty">Every item in the loaded magazines is marked read. Add the next month\'s magazine to refill the queue.</p>';
    var t = D.terms.length ? D.terms[(Object.keys(S.read).length) % D.terms.length] : null;
    if (t) h += '<div class="ca-term"><div class="ca-h">Term of the day</div><h4>' + esc(t.t) + '</h4><p>' + esc(t.d) + '</p><span class="ca-src">' + esc(t.s) + '</span></div>';
    h += '<div class="ca-row"><b style="font:700 14px var(--sans)">Core ' + s.core.length + '</b><span class="ca-src">read in full, with the hook</span></div>' + s.core.map(function (id, k) { var x = D.items[id]; return '<details class="sc-det"' + (k === 0 ? ' open' : '') + '><summary><span class="ca-chip ' + x.p.toLowerCase() + '">' + x.p + '</span><span>' + esc(x.t) + '</span>' + (S.read[id] ? '<span class="ca-chip m">✓</span>' : '') + '</summary><div>' + itemHTML(x, 1) + '</div></details>'; }).join('');
    if (s.rapid.length) h += '<div class="ca-row" style="margin-top:6px"><b style="font:700 14px var(--sans)">Rapid fire ' + s.rapid.length + '</b><span class="ca-src">tap to open, then “Got it”</span></div>' + s.rapid.map(function (id) { return quickHTML(D.items[id]); }).join('');
    h += '<p class="ca-src">' + r + ' of ' + n + ' read today. Items you mark read go into your flashcards and come back at 10 minutes, 1, 3, 7 and 21 days.</p>';
    return h;
  }
  function vCards() {
    var due = dueList(), lim = MODES[S.mode].cards;
    if (!C.list) { C.list = due.slice(0, lim); C.i = 0; C.flip = false; }
    var tot = Object.keys(S.box).length;
    if (!tot) return '<div class="ca-empty">No flashcards yet. Mark an item as read on the Read tab and its cards appear here.</div>';
    if (C.i >= C.list.length) {
      var rest = dueList().length, nxt = 0, now = Date.now(); Object.keys(S.box).forEach(function (k) { if (S.box[k].due > now && S.box[k].due < now + DAY) nxt++; });
      return '<div class="ca-card"><h3 style="margin:0">' + (C.list.length ? 'Round done' : 'Nothing due') + '</h3><p class="ca-news">' + (C.list.length ? C.list.length + ' cards reviewed. ' : '') + rest + ' still due now, ' + nxt + ' more become due within a day. ' + tot + ' cards in your deck.</p>' + (rest ? '<button class="ca-btn" data-ca="more">Review ' + Math.min(rest, lim) + ' more</button>' : '') + '</div>';
    }
    var c = C.list[C.i], it = D.items[c.i], q = esc(c.f);
    if (c.c) q = q.replace('____', '<span class="ca-blank">' + esc(c.b) + '</span>');
    var h = '<div class="ca-row"><span class="ca-chip">' + esc(it ? it.sub : '') + '</span><span class="ca-src">Card ' + (C.i + 1) + ' of ' + C.list.length + ' · box ' + ((S.box[c.k] || { b: 0 }).b + 1) + ' of 5</span></div><div class="ca-prog"><i style="width:' + Math.round(C.i / C.list.length * 100) + '%"></i></div>';
    h += '<div class="ca-card"><p class="cq">' + q + '</p>' + (C.flip ? '<p class="cans">' + esc(c.b) + '</p><div class="ca-row"><button class="ca-btn bad" data-ca="g0">Again</button><button class="ca-btn ghost" data-ca="g1">Good</button><button class="ca-btn" data-ca="g2">Easy</button></div>' : '<button class="ca-btn ghost" data-ca="flip">Show answer</button>') + '</div>';
    return h;
  }
  function qPool() {
    var m = MODES[S.mode], ids = todayIds(), pool = D.qs.filter(function (q) { return ids.indexOf(q.i) >= 0 && !S.qdone[q.k]; });
    if (pool.length < m.qz) pool = pool.concat(D.qs.filter(function (q) { return S.read[q.i] && !S.qdone[q.k] && pool.indexOf(q) < 0; }));
    if (pool.length < m.qz) pool = pool.concat(D.qs.filter(function (q) { return !S.qdone[q.k] && pool.indexOf(q) < 0; }));
    return pool.slice(0, m.qz);
  }
  function vQuiz() {
    if (!Z) Z = { list: qPool(), i: 0, pick: null, score: 0, miss: [] };
    if (!Z.list.length) return '<div class="ca-empty">You have answered every magazine question in the loaded months. New ones arrive with the next month.</div>';
    if (Z.i >= Z.list.length) return '<div class="ca-card"><h3 style="margin:0">' + Z.score + ' of ' + Z.list.length + ' correct</h3><p class="ca-news">' + (Z.miss.length ? Z.miss.length + ' missed. Their flashcards are back in Box 1 so you see them again today.' : 'Clean sheet. These questions will not repeat.') + '</p><button class="ca-btn" data-ca="qagain">Another set</button></div>';
    var q = Z.list[Z.i], L = 'ABCD', h = '<div class="ca-row"><span class="ca-chip">' + esc(q.t) + '</span><span class="ca-src">Question ' + (Z.i + 1) + ' of ' + Z.list.length + (q.y ? ' · PYQ ' + esc(q.y) : '') + '</span></div><div class="ca-card"><p class="cq" style="font-size:16px">' + esc(q.q) + '</p>';
    if (q.st && q.st.length) h += '<ol style="margin:0;padding-left:20px;font:400 14px/1.5 var(--sans)">' + q.st.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>';
    q.o.forEach(function (o, k) { var c = ''; if (Z.pick !== null) c = k === q.a ? ' ok' : (k === Z.pick ? ' no' : ''); h += '<button class="ca-opt' + c + '" data-ca="opt" data-ck="' + k + '"' + (Z.pick !== null ? ' disabled' : '') + '><b>' + L[k] + '.</b> ' + esc(o) + '</button>'; });
    if (Z.pick !== null) { var ok = Z.pick === q.a; h += '<div class="ca-exp ' + (ok ? 'ok' : 'no') + '"><b>' + (ok ? 'Correct.' : 'Not quite. The answer is ' + L[q.a] + '.') + '</b> ' + esc(q.e) + '</div><button class="ca-btn" data-ca="qnext">' + (Z.i + 1 >= Z.list.length ? 'See score' : 'Next') + '</button>'; }
    return h + '</div>';
  }
  var W = { id: null, txt: '' };
  function vWrite() {
    var s = pick(), id = W.id || s.core.concat(s.rapid).filter(function (i) { return D.items[i] && D.items[i].kw && D.items[i].kw.length; })[0] || s.core[0];
    var x = D.items[id]; if (!x) return '<div class="ca-empty">Nothing to write on yet.</div>'; W.id = id;
    var kws = (x.kw && x.kw.length ? x.kw : (x.k || []).map(function (k) { return k.split(':')[0]; }).slice(0, 6));
    var t = W.txt.toLowerCase(), hit = 0;
    var chips = kws.map(function (k) { var ok = k.toLowerCase().split(/[\s/]+/).filter(function (w) { return w.length > 3; }).some(function (w) { return t.indexOf(w) >= 0; }); if (ok) hit++; return '<span class="' + (ok ? 'hit' : '') + '">' + (ok ? '✓ ' : '') + esc(k) + '</span>'; }).join('');
    return '<div class="ca-card"><div class="ca-row"><span class="ca-chip">' + esc(x.sub) + '</span><span class="ca-src">Close the notes. Write 5 lines from memory.</span></div><p class="cq" style="font-size:16px">' + esc(x.t) + '</p><textarea class="ca-ta" id="ca-ta" placeholder="What happened, why it matters, one example or provision, and a way forward…">' + esc(W.txt) + '</textarea>' +
      '<div class="ca-h">Keywords you have used (' + hit + ' of ' + kws.length + ')</div><div class="ca-kws" id="ca-kws">' + chips + '</div>' + (x.mm ? '<details><summary class="ca-src" style="cursor:pointer">Show the Mains angle</summary><p class="ca-news">' + esc(x.mm) + '</p></details>' : '') +
      '<div class="ca-row"><button class="ca-btn ghost sm" data-ca="wnext">Another topic</button><button class="ca-btn sm" data-ca="wdone">I wrote it</button></div></div>';
  }
  function vPlan() {
    var s = pick(), ids = s.core.concat(s.rapid), r = ids.filter(function (i) { return S.read[i]; }).length, l = lg(), due = dueList().length, h = '';
    function row(on, t, sub) { return '<div class="ca-chk ' + (on ? 'on' : '') + '"><b>' + (on ? '✓' : '') + '</b><span>' + t + '<br><small style="font-weight:400;color:var(--muted)">' + sub + '</small></span></div>'; }
    h += row(r === ids.length && ids.length, 'Read today\'s items', r + ' of ' + ids.length);
    h += row(l.cards >= Math.min(MODES[S.mode].cards, 5) , 'Review flashcards', l.cards + ' done today · ' + due + ' due now');
    h += row(l.quiz > 0, 'Quiz', l.quiz ? l.qok + ' of ' + l.quiz + ' correct today' : 'not started');
    h += row(l.write > 0, 'Write from memory', l.write ? 'done' : 'not started');
    var by = {}, tot = {}; Object.keys(D.items).forEach(function (i) { var x = D.items[i]; tot[x.sub] = (tot[x.sub] || 0) + 1; if (S.read[i]) by[x.sub] = (by[x.sub] || 0) + 1; });
    h += '<div class="ca-h" style="margin-top:8px">Coverage by subject</div><div class="ca-bars">' + Object.keys(tot).sort().map(function (k) { var a = by[k] || 0; return '<div class="ca-bar"><span>' + esc(k) + '</span><div class="ca-prog"><i style="width:' + Math.round(a / tot[k] * 100) + '%"></i></div><span>' + a + '/' + tot[k] + '</span></div>'; }).join('') + '</div>';
    var streak = 0, d = new Date(); for (var k = 0; k < 400; k++) { var key = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2), g = S.log[key]; if (g && (g.cards || g.quiz || g.write || ids.length && k === 0 && r)) streak++; else if (k > 0) break; d = new Date(d.getTime() - DAY); }
    h += '<p class="ca-src" style="margin-top:8px">Streak: ' + streak + ' day' + (streak === 1 ? '' : 's') + ' · Loaded: ' + esc(D.months.join(', ')) + ' · Progress is saved on this device only.</p>';
    return h;
  }
  /* ---------- paint ---------- */
  function dkey(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function paintProg() {
    var el = document.getElementById('ca-prog'); if (!el) return;
    var ids = Object.keys(D.items), tot = ids.length, rd = Object.keys(S.read).filter(function (i) { return D.items[i]; }).length;
    var deck = Object.keys(S.box).length, mast = Object.keys(S.box).filter(function (k) { return S.box[k].b >= BOX.length; }).length, due = dueList().length;
    var qa = 0, qo = 0; Object.keys(S.log).forEach(function (k) { qa += S.log[k].quiz || 0; qo += S.log[k].qok || 0; });
    var days = [], mx = 1, d = new Date();
    for (var k = 6; k >= 0; k--) { var dd = new Date(d.getTime() - k * DAY), key = dkey(dd), g = S.log[key] || {}, r = 0; Object.keys(S.read).forEach(function (i) { if (dkey(new Date(S.read[i])) === key) r++; }); var v = r + (g.cards || 0) + (g.quiz || 0); mx = Math.max(mx, v); days.push([['S', 'M', 'T', 'W', 'T', 'F', 'S'][dd.getDay()], v, k === 0]); }
    var by = {}, bt = {}; ids.forEach(function (i) { var x = D.items[i]; bt[x.sub] = (bt[x.sub] || 0) + 1; if (S.read[i]) by[x.sub] = (by[x.sub] || 0) + 1; });
    function st(n, l) { return '<div class="stat"><b>' + n + '</b><span>' + l + '</span></div>'; }
    el.innerHTML = '<div class="stats" style="grid-template-columns:repeat(2,1fr)">' + st(rd + '/' + tot, 'items read') + st(due, 'cards due') + st(mast + '/' + deck, 'cards mastered') + st(qa ? Math.round(qo / qa * 100) + '%' : '–', 'quiz accuracy') + '</div>' +
      '<div class="ca-bars" style="margin-top:10px">' + days.map(function (x) { return '<div class="ca-bar" style="grid-template-columns:24px 1fr 28px"><span>' + x[0] + (x[2] ? '•' : '') + '</span><div class="ca-prog"><i style="width:' + Math.round(x[1] / mx * 100) + '%"></i></div><span>' + x[1] + '</span></div>'; }).join('') + '</div><p class="ca-src">Last 7 days: items read + cards reviewed + quiz answers.</p>' +
      '<div class="ca-h" style="margin-top:8px">Coverage by subject</div><div class="ca-bars">' + Object.keys(bt).sort().map(function (k) { var a = by[k] || 0; return '<div class="ca-bar"><span>' + esc(k) + '</span><div class="ca-prog"><i style="width:' + Math.round(a / bt[k] * 100) + '%"></i></div><span>' + a + '/' + bt[k] + '</span></div>'; }).join('') + '</div>';
  }
  function paint() {
    var due = dueList().length, h = '<div class="ca-wrap"><div class="ca-top"><div class="sp"></div><select class="ca-sel" id="ca-mode" aria-label="Session length">' + [5, 15, 30].map(function (m) { return '<option value="' + m + '"' + (m === S.mode ? ' selected' : '') + '>' + MODES[m].nm + '</option>'; }).join('') + '</select></div>';
    h += '<div class="ca-tabs" role="tablist">' + [['read', 'Read'], ['cards', 'Cards'], ['quiz', 'Quiz'], ['write', 'Write'], ['plan', 'Plan']].map(function (t) { return '<button role="tab" class="' + (tab === t[0] ? 'on' : '') + '" data-ca="tab" data-ct="' + t[0] + '">' + t[1] + (t[0] === 'cards' && due ? '<i>' + due + '</i>' : '') + '</button>'; }).join('') + '</div><div id="ca-body">';
    h += tab === 'read' ? vRead() : tab === 'cards' ? vCards() : tab === 'quiz' ? vQuiz() : tab === 'write' ? vWrite() : vPlan();
    root.innerHTML = h + '</div></div>';
    var ta = document.getElementById('ca-ta');
    if (ta) ta.oninput = function () { W.txt = ta.value; var x = D.items[W.id], kws = (x.kw && x.kw.length ? x.kw : (x.k || []).map(function (k) { return k.split(':')[0]; }).slice(0, 6)), t = W.txt.toLowerCase(); document.getElementById('ca-kws').innerHTML = kws.map(function (k) { var ok = k.toLowerCase().split(/[\s/]+/).filter(function (w) { return w.length > 3; }).some(function (w) { return t.indexOf(w) >= 0; }); return '<span class="' + (ok ? 'hit' : '') + '">' + (ok ? '✓ ' : '') + esc(k) + '</span>'; }).join(''); };
    paintProg();
    try { window.dispatchEvent(new CustomEvent('ca:due', { detail: due })); } catch (e) {}
  }
  root.addEventListener('change', function (e) { if (e.target.id === 'ca-mode') { S.mode = +e.target.value; C.list = null; Z = null; save(); paint(); } });
  root.addEventListener('click', function (e) {
    var b = e.target.closest('[data-ca]'); if (!b) return; var a = b.getAttribute('data-ca');
    if (a === 'tab') { tab = b.getAttribute("data-ct"); if (tab === 'cards') C.list = null; paint(); return; }
    if (a === 'read') { var id = b.getAttribute("data-cid"); if (S.read[id]) { delete S.read[id]; } else { S.read[id] = Date.now(); schedule(id); } save(); var op = []; root.querySelectorAll('details[open]').forEach(function (d) { op.push(d.querySelector('summary span:nth-child(2)').textContent); }); var y = window.scrollY; paint(); root.querySelectorAll('details').forEach(function (d) { if (op.indexOf(d.querySelector('summary span:nth-child(2)').textContent) >= 0) d.open = true; }); window.scrollTo(0, y); return; }
    if (a === 'flip') { C.flip = true; paint(); return; }
    if (a === 'more') { C.list = null; C.list = dueList().slice(0, MODES[S.mode].cards); C.i = 0; C.flip = false; paint(); return; }
    if (/^g[012]$/.test(a)) { grade(C.list[C.i], +a[1]); C.i++; C.flip = false; paint(); return; }
    if (a === 'opt') { var q = Z.list[Z.i], k = +b.getAttribute("data-ck"); if (Z.pick !== null) return; Z.pick = k; S.qdone[q.k] = 1; var l = lg(); l.quiz++; if (k === q.a) { Z.score++; l.qok++; } else { Z.miss.push(q); cardsOf(q.i).forEach(function (c) { S.box[c.k] = { b: 0, due: Date.now() }; }); } save(); paint(); return; }
    if (a === 'qnext') { Z.i++; Z.pick = null; paint(); return; }
    if (a === 'qagain') { Z = null; paint(); return; }
    if (a === 'wnext') { var ids = todayIds(), k2 = ids.indexOf(W.id); W.id = ids[(k2 + 1) % ids.length]; W.txt = ''; paint(); return; }
    if (a === 'wdone') { lg().write++; save(); tab = 'plan'; paint(); return; }
  });
  /* ---------- boot ---------- */
  load();
  root.innerHTML = '<p class="ca-empty">Loading today\'s current affairs…</p>';
  fetchJ('cadaily/manifest.json').then(function (mf) {
    return Promise.all(mf.months.map(function (m) { return fetchJ('cadaily/' + m + '.json'); }));
  }).then(function (ms) { ms.forEach(mergeMonth); Object.keys(S.read).forEach(schedule); save(); paint(); window.CADAILY = { due: function () { return dueList().length; } }; })
    .catch(function () { root.innerHTML = '<p class="ca-empty">Current affairs could not load. Open the app once with internet, then it works offline.</p>'; });
})();
