/* Receives "read" ticks from the home screen widget: index.html#ticks=<id,time36,on,day,index>~...
   Runs before the other scripts, so they load the updated progress. */
(function () {
  'use strict';
  function read(k) { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } }
  function write(k, v) { localStorage.setItem(k, JSON.stringify(v)); }
  function take() {
    var m = /^#ticks=(.*)$/.exec(location.hash);
    if (!m) return false;
    var n = 0;
    try {
      var seen = read('wt:v1'), ca = read('ca:v1'), sch = read('sch:v1'), hub = read('hub:v1');
      ca.read = ca.read || {}; sch.done = sch.done || {};
      hub.v = hub.v || 1; hub.en = hub.en || {}; hub.art = hub.art || {}; hub.hab = hub.hab || {};
      m[1].split('~').forEach(function (item) {
        var f = item.split(','), id, ts, on, day, j, kind, key;
        try { id = decodeURIComponent(f[0]); } catch (e) { return; }
        ts = parseInt(f[1], 36) || 0; on = f[2] === '1'; day = f[3] || ''; j = f[4];
        kind = id.slice(0, 2); key = id.slice(2);
        // each change is applied once, so a later change made in the Shelf is not undone by an old link
        if (!key || key === '__proto__' || (seen[id] !== undefined && seen[id] >= ts)) return;
        if (kind === 'c:' || kind === 's:') {
          var map = kind === 'c:' ? ca.read : sch.done;
          if (on) map[key] = map[key] || ts || Date.now(); else delete map[key];
        } else if ((kind === 'e:' || kind === 'a:') && /^\d{4}-\d\d-\d\d$/.test(day) && /^[0-7]$/.test(j)) {
          var box = kind === 'e:' ? hub.en : hub.art, o = box[day] = box[day] || {};
          o[j] = on ? (ts || Date.now()) : -(ts || Date.now());
          var done = Object.keys(o).filter(function (k) { return o[k] > 0; }).length;
          var hab = hub.hab[day] = hub.hab[day] || {}, h = kind === 'e:' ? 'eng' : 'art';
          if (done >= (kind === 'e:' ? 8 : 5)) hab[h] = Date.now(); else if (hab[h] > 0) hab[h] = -Date.now();
        } else return;
        seen[id] = ts; n++;
      });
      if (n) { write('ca:v1', ca); write('sch:v1', sch); write('hub:v1', hub); write('wt:v1', seen); }
    } catch (e) { n = -1; }
    history.replaceState(null, '', location.pathname + location.search);
    addEventListener('DOMContentLoaded', function () {
      var d = document.createElement('div');
      d.setAttribute('role', 'status');
      d.textContent = n < 0 ? 'Could not save the widget ticks on this device.' : n ? n + ' widget tick' + (n > 1 ? 's' : '') + ' saved to Study Shelf.' : 'Widget ticks are already up to date.';
      d.style.cssText = 'position:fixed;left:16px;right:16px;bottom:72px;z-index:99;padding:12px 16px;border-radius:10px;background:#0E6B5C;color:#fff;font:600 15px system-ui,sans-serif;text-align:center';
      document.body.appendChild(d);
      setTimeout(function () { d.remove(); }, 5000);
    });
    return true;
  }
  take();
  // the Shelf may already be open when the link arrives
  addEventListener('hashchange', function () { if (/^#ticks=/.test(location.hash)) location.reload(); });
})();
