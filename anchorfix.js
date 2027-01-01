/* Study Shelf: when a link opens a page at a section (#anchor), keep that section in view while the page's
   lazy images load and shift the layout. Stops as soon as you touch, scroll or press a key. */
(function () {
  'use strict';
  if (/ch\d+(\.html)?$/.test(location.pathname)) { var x = document.createElement('script'); x.src = 'chlinks.js'; document.head.appendChild(x); }
  /* layout guard: wide tables scroll inside their own box, chips wrap, so no page scrolls sideways on a phone */
  (function () {
    var st = document.createElement('style'); st.textContent = '.ss-tw{overflow-x:auto;max-width:100%;-webkit-overflow-scrolling:touch;margin:0 0 1em}.chip{max-width:100%;white-space:normal;overflow-wrap:anywhere}img,svg,video{max-width:100%}pre{max-width:100%;overflow-x:auto}'; document.head.appendChild(st);
    function wrap() {
      var W = document.documentElement.clientWidth;
      Array.prototype.forEach.call(document.querySelectorAll('table'), function (t) {
        var p = t.parentElement; if (!p || p.classList.contains('ss-tw') || t.closest('.ss-tw')) return;
        var r = t.getBoundingClientRect(); if (r.right <= W + 1 && t.scrollWidth <= (p.clientWidth || W) + 1) return;
        for (var a = p; a && a !== document.body; a = a.parentElement) { if (/(auto|scroll)/.test(getComputedStyle(a).overflowX)) return; }
        var d = document.createElement('div'); d.className = 'ss-tw'; p.insertBefore(d, t); d.appendChild(t);
      });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wrap); else wrap();
    addEventListener('load', wrap); addEventListener('resize', function () { setTimeout(wrap, 150); });
  })();
  var h = location.hash; if (h.length < 2) return;
  var id; try { id = decodeURIComponent(h.slice(1)); } catch (e) { id = h.slice(1); }
  var stop = false, ticks = 0, timer = null;
  ['wheel', 'touchstart', 'keydown', 'pointerdown', 'mousedown'].forEach(function (ev) { addEventListener(ev, function () { stop = true; }, { passive: true, once: true }); });
  function align() {
    if (stop) return;
    var e = document.getElementById(id); if (!e) return;
    var m = parseFloat(getComputedStyle(e).scrollMarginTop) || 70, d = e.getBoundingClientRect().top - m;
    if (Math.abs(d) > 6) window.scrollTo({ top: window.scrollY + d, behavior: 'instant' });
  }
  function run() {
    if (timer) return;
    timer = setInterval(function () { align(); if (stop || ++ticks > 30) { clearInterval(timer); } }, 200);
    align();
  }
  document.addEventListener('load', function (e) { if (e.target && e.target.tagName === 'IMG') align(); }, true);
  if (document.readyState === 'complete') run(); else { addEventListener('load', run); setTimeout(run, 300); }
})();
