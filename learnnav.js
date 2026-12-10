/* Learn tab sub-navigation: one section at a time (Current affairs, Schemes, English words, Articles, Mnemonics). */
(function () {
  'use strict';
  var v = document.getElementById('v-learn'); if (!v) return;
  var stack = v.querySelector('.dstack'); if (!stack) return;
  var SECS = [['ca', 'Current affairs', 'h-cac'], ['sch', 'Schemes', 'h-sch'], ['eng', 'English words', 'h-engc'], ['art', 'Articles', 'h-artc'], ['mn', 'Mnemonics', 'd-mn']];
  var cur = 'ca', due = { ca: 0, sch: 0 };
  try { var s = localStorage.getItem('learn:sub'); if (s && SECS.some(function (x) { return x[0] === s; })) cur = s; } catch (e) {}
  var css = document.createElement('style');
  css.textContent = '.lnav{position:sticky;top:var(--lnav-top,0px);z-index:5;display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding:6px 2px;background:var(--bg,#FBF8F1);margin:0 -2px}.lnav::-webkit-scrollbar{display:none}' +
    '.lnav button{flex:none;border:1px solid var(--line);background:var(--surface);color:var(--muted);font:700 13px var(--sans);border-radius:99px;padding:8px 14px;min-height:40px;cursor:pointer;white-space:nowrap}' +
    '.lnav button.on{background:var(--acc);border-color:var(--acc);color:#fff}.lnav button i{font-style:normal;font:700 10.5px var(--sans);background:var(--saf);color:#fff;border-radius:99px;padding:1px 6px;margin-left:6px}' +
    '#h-cac>.hh,#h-sch>.hh{display:none}#h-cac,#h-sch{padding:10px 12px}.ldesc{font:400 12.5px/1.45 var(--sans);color:var(--muted);margin:0 2px}';
  document.head.appendChild(css);
  var nav = document.createElement('nav'); nav.className = 'lnav'; nav.setAttribute('aria-label', 'Learn sections');
  var desc = document.createElement('p'); desc.className = 'ldesc';
  var D = { ca: 'The month’s magazine items, five core and five rapid-fire a day, with flashcards, quiz and writing practice.', sch: 'Five government schemes a day with the full profile, memory hooks, flashcards and quiz.', eng: 'Eight words a day to sharpen answer writing.', art: 'Five Constitution articles a day.', mn: 'A mnemonic with its source chapter, for quick recall.' };
  function paint() {
    nav.innerHTML = SECS.map(function (x) { return '<button type="button" data-ln="' + x[0] + '" class="' + (cur === x[0] ? 'on' : '') + '">' + x[1] + (due[x[0]] ? '<i>' + due[x[0]] + '</i>' : '') + '</button>'; }).join('');
    SECS.forEach(function (x) { var el = document.getElementById(x[2]); if (el) el.hidden = x[0] !== cur; });
    desc.textContent = D[cur];
  }
  stack.insertBefore(desc, stack.firstChild); stack.insertBefore(nav, stack.firstChild);
  nav.addEventListener('click', function (e) {
    var b = e.target.closest('[data-ln]'); if (!b) return; cur = b.getAttribute('data-ln');
    try { localStorage.setItem('learn:sub', cur); } catch (x) {}
    paint(); window.scrollTo(0, 0);
  });
  window.addEventListener('ca:due', function (e) { due.ca = e.detail || 0; paint(); });
  window.addEventListener('sch:due', function (e) { due.sch = e.detail || 0; paint(); });
  function pos() { var t = document.querySelector('.dtop'); nav.style.top = (t ? t.offsetHeight : 0) + 'px'; }
  window.addEventListener('resize', pos); pos(); paint();
})();

/* build stamp + safe refresh (keeps progress in localStorage) */
(function(){
  function go(){
    var host=document.querySelector('#v-learn .dstack'); if(!host||document.getElementById('lbuild'))return;
    var d=document.createElement('div'); d.id='lbuild';
    d.style.cssText='margin:14px 0 24px;padding:10px 12px;border:1px dashed #999;border-radius:10px;font-size:12px;display:flex;gap:10px;align-items:center;flex-wrap:wrap;opacity:.85';
    d.innerHTML='<span id="lbtxt">Checking version…</span><button type="button" id="lbbtn" style="padding:6px 10px;border-radius:8px;border:1px solid currentColor;background:transparent;color:inherit;font:inherit">Refresh app (keeps progress)</button>';
    host.appendChild(d);
    fetch('sw.js?'+Date.now(),{cache:'no-store'}).then(function(r){return r.text()}).then(function(t){
      var m=t.match(/const V='studyshelf-(sr\d+)'/); document.getElementById('lbtxt').textContent='Server build: '+(m?m[1]:'?')+' · Learn sections: Current affairs, Schemes';
    }).catch(function(){document.getElementById('lbtxt').textContent='Offline – showing cached build'});
    document.getElementById('lbbtn').onclick=function(){
      this.textContent='Refreshing…';
      var p=[];
      if(navigator.serviceWorker)p.push(navigator.serviceWorker.getRegistrations().then(function(rs){return Promise.all(rs.map(function(r){return r.unregister()}))}));
      if(window.caches)p.push(caches.keys().then(function(ks){return Promise.all(ks.map(function(k){return caches.delete(k)}))}));
      Promise.all(p).catch(function(){}).then(function(){location.reload()});
    };
  }
  if(document.readyState!=='loading')setTimeout(go,300);else document.addEventListener('DOMContentLoaded',function(){setTimeout(go,300)});
})();
