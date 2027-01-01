/* Study Shelf: links from a notebook chapter to its past-year questions and current affairs notes.
   Data: pyqdata/ch/<notebook>.json = {chapter:{sectionId:[[bank,id,year,paper,micro-theme,text]...],[[noteId,title,month]...]}} */
(function () {
  'use strict';
  var f = (location.pathname.split('/').pop() || '').replace(/\.html$/, ''), m = f.match(/^(.*?)ch\d+$/); if (!m || window.__cx) return; window.__cx = 1;
  var main = document.querySelector('main.page') || document.querySelector('main'); if (!main) return;
  var BK = { p: ['Prelims', 'pyq-prelims.html'], m: ['Mains', 'pyq-mains.html'], s: ['Sociology', 'pyq-sociology.html'] };
  var mlab = function (m) { return 'January February March April May June July August September October November December'.split(' ')[+m.slice(-2) - 1] + ' ' + (m.length > 2 ? '20' + m.slice(0, 2) : '2026'); };
  var E = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt() + ';'; }); };
  var pq = function (r) { return '<a href="' + BK[r[0]][1] + '#q-' + E(r[1]) + '" target="_blank" rel="noopener"><span>' + BK[r[0]][0] + (r[2] ? ' ' + r[2] : '') + (r[3] ? ', ' + E(r[3]) : '') + '</span><b>' + E(r[4]) + '</b>' + E(r[5]) + '</a>'; };
  var cn = function (c) { return '<a href="ca-notes.html#n-' + E(c[0]) + '" target="_blank" rel="noopener"><span>' + mlab(c[2]) + '</span><b>' + E(c[1]) + '</b></a>'; };
  var n = function (k, w) { return k + ' ' + w + (k === 1 ? '' : 's'); };
  var say = function (a, b) { return (a ? n(a, 'PYQ') : '') + (a && b ? ' and ' : '') + (b ? n(b, 'current affairs note') : ''); };
  fetch('pyqdata/ch/' + (m[1].replace(/-$/, '') || 'mi') + '.json').then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (D) {
    var X = D[f]; if (!X) return;
    var css = document.createElement('style');
    css.textContent = '.cx,.cxs{font-family:var(--sans,system-ui,sans-serif);font-size:16px;line-height:1.45}.cx{border:1px solid var(--line);border-radius:12px;background:var(--surface);padding:12px 16px;margin:16px 0}.cx p{margin:0 0 4px;font-size:17px}' +
      '.cx summary,.cxs summary{display:flex;align-items:center;min-height:44px;cursor:pointer;font-weight:700;color:var(--acc);gap:8px}.cx summary::before,.cxs summary::before{content:"+";font-size:20px;font-weight:400}.cx details[open]>summary::before,.cxs[open]>summary::before{content:"\\2013"}.cx summary::-webkit-details-marker,.cxs summary::-webkit-details-marker{display:none}' +
      '.cxs summary{display:inline-flex;font-size:15px;color:var(--saf)}.cx h4{margin:12px 0 6px;font:700 16px/1.35 var(--sans,system-ui,sans-serif);color:var(--ink)}.cxg{display:grid;gap:8px;grid-template-columns:repeat(auto-fill,minmax(min(100%,290px),1fr));margin-bottom:12px}' +
      '.cxg a{display:block;border:1px solid var(--line);border-radius:10px;padding:10px 14px;background:var(--bg);color:var(--ink);text-decoration:none;font-size:15px;overflow-wrap:anywhere}.cxg a:hover b{text-decoration:underline}.cxg span{display:block;color:var(--saf);font-weight:700}.cxg b{display:block;font-size:16px}' +
      '@media print{.cx,.cxs{display:none!important}}';
    document.head.appendChild(css);
    var A = [], B = [], S = [];
    Object.keys(X).forEach(function (id) {
      var h = id && document.getElementById(id), t = '';
      if (h) { var c = h.cloneNode(true); c.querySelectorAll('a.anchor,.anchor,button,svg').forEach(function (e) { e.remove(); }); t = c.textContent.trim().replace(/\s+/g, ' ').replace(/#$/, ''); }
      S.push({ h: h, t: t, p: X[id][0], c: X[id][1] });
    });
    S.sort(function (a, b) { return !a.h ? 1 : !b.h ? -1 : a.h.compareDocumentPosition(b.h) & 4 ? -1 : 1; });
    var P = {}, C = {}, np = 0, nc = 0;
    S.forEach(function (s) { s.p.forEach(function (r) { var k = r[0] + r[1]; if (!P[k]) { P[k] = 1; np++; } }); s.c.forEach(function (r) { if (!C[r[0]]) { C[r[0]] = 1; nc++; } }); });
    var seen = {}, seenC = {};
    S.forEach(function (s) {
      var h4 = '<h4>' + E(s.t || 'Whole chapter') + '</h4>';
      var p = s.p.filter(function (r) { var k = r[0] + r[1]; return seen[k] ? 0 : (seen[k] = 1); }), c = s.c.filter(function (r) { return seenC[r[0]] ? 0 : (seenC[r[0]] = 1); });
      if (p.length) A.push(h4 + '<div class="cxg">' + p.map(pq).join('') + '</div>');
      if (c.length) B.push(h4 + '<div class="cxg">' + c.map(cn).join('') + '</div>');
      if (s.h && /^H[2-4]$/.test(s.h.tagName)) {
        var d = document.createElement('details'); d.className = 'cxs hl-ui'; d.innerHTML = '<summary>' + say(s.p.length, s.c.length) + ' on this topic</summary>';
        d.addEventListener('toggle', function () { if (d.open && !d.dataset.f) { d.dataset.f = 1; d.insertAdjacentHTML('beforeend', '<div class="cxg">' + s.p.map(pq).join('') + s.c.map(cn).join('') + '</div>'); } });
        s.h.insertAdjacentElement('afterend', d);
      }
    });
    var b = document.createElement('section'); b.className = 'cx hl-ui'; b.setAttribute('aria-label', 'Questions and current affairs for this chapter');
    b.innerHTML = '<p><b>This chapter links to ' + say(np, nc) + '.</b></p>' + (np ? '<details><summary>Past-year questions (' + np + ')</summary>' + A.join('') + '</details>' : '') + (nc ? '<details><summary>Current affairs (' + nc + ')</summary>' + B.join('') + '</details>' : '');
    var t = main.querySelector('.chead'); t ? t.insertAdjacentElement('afterend', b) : main.insertAdjacentElement('afterbegin', b);
  }).catch(function () {});
})();
