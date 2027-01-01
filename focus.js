/* Study Shelf - Focus sessions and distraction-free reading.
   One module for every page. State lives in localStorage 'ss:focus:v1' so a session survives
   reloads, app switches, screen lock and a killed tab. The timer is always computed from a
   wall-clock end time, never from counting ticks. */
(function () {
  'use strict';
  if (window.ssFocus) return;
  var KEY = 'ss:focus:v1', RKEY = 'ss:readfocus';
  var doc = document, body = doc.body;
  var SUBJECTS = ['Polity', 'Economy', 'Geography', 'History', 'Society', 'IR', 'Ethics', 'GS3', 'Current affairs', 'Schemes', 'Sociology', 'Essay', 'Revision'];
  var LENS = [25, 50, 90];

  /* ---------- storage ---------- */
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  var ST;
  function fresh() { return { cur: null, log: [], pref: { len: 25, brk: 1, brkLen: 5, subj: 'Polity', snd: 1, vib: 1 } }; }
  function load() {
    var s = null;
    try { s = JSON.parse(lsGet(KEY)); } catch (e) {}
    if (!s || typeof s !== 'object') s = fresh();
    s.pref = Object.assign(fresh().pref, s.pref || {});
    if (!Array.isArray(s.log)) s.log = [];
    ST = s;
  }
  function save() {
    if (ST.log.length > 400) ST.log = ST.log.slice(-400);
    lsSet(KEY, JSON.stringify(ST));
  }
  load();

  /* ---------- helpers ---------- */
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function dkey(d) { d = d || new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function mmss(ms) { var s = Math.max(0, Math.ceil(ms / 1000)); var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60); return (h ? h + ':' + pad(m) : pad(m)) + ':' + pad(s % 60); }
  function $(s, r) { return (r || doc).querySelector(s); }
  function left(c) { return c.paused ? c.left : Math.max(0, c.end - Date.now()); }

  /* ---------- session engine ---------- */
  var TICK = null, WL = null, baseTitle = doc.title;
  function start(min, subj, topic, kind) {
    min = Math.max(1, Math.min(300, Math.round(+min || 25)));
    kind = kind === 'break' ? 'break' : 'focus';
    load();
    ST.cur = { id: Date.now().toString(36), kind: kind, dur: min * 60000, end: Date.now() + min * 60000, paused: false, left: min * 60000, subj: subj || ST.pref.subj, topic: topic || '', extra: 0 };
    if (kind === 'focus') { ST.pref.len = min; if (subj) ST.pref.subj = subj; }
    save(); afterChange(); askNotify();
  }
  function pause() { var c = ST.cur; if (!c || c.paused) return; c.left = Math.max(0, c.end - Date.now()); c.paused = true; save(); afterChange(); }
  function resume() { var c = ST.cur; if (!c || !c.paused) return; c.end = Date.now() + c.left; c.paused = false; save(); afterChange(); }
  function addMin(m) { var c = ST.cur; if (!c) return; var ms = m * 60000; c.dur += ms; if (c.paused) c.left += ms; else c.end += ms; save(); afterChange(); }
  function elapsedMin(c) { return Math.floor((c.dur - left(c)) / 60000); }
  function record(c, minutes, how) {
    if (c.kind !== 'focus' || minutes < 1) return;
    ST.log.push({ id: c.id, d: dkey(), m: minutes, s: c.subj, t: c.topic, ts: Date.now(), how: how, ap: 0 });
  }
  function finish(early, discard) {
    load(); var c = ST.cur; if (!c) return;
    var done = early ? (discard ? 0 : elapsedMin(c)) : Math.round(c.dur / 60000);
    record(c, done, early ? 'early' : 'full');
    ST.cur = null; save();
    var msg = '';
    if (c.kind === 'focus') {
      msg = done ? (done + ' min logged' + (c.subj ? ' for ' + c.subj : '') + '.') : 'Session ended. Nothing logged.';
      if (!early) signal('Focus block complete', done + ' minutes logged. Take a short break.');
    } else if (!early) signal('Break over', 'Ready for the next block?');
    afterChange(); hub();
    toast(msg || (c.kind === 'break' ? 'Break ended.' : ''));
    if (!early && c.kind === 'focus' && ST.pref.brk) { start(ST.pref.brkLen || 5, 'Break', '', 'break'); }
  }

  /* ---------- alerts ---------- */
  var actx = null;
  function chime() {
    if (!ST.pref.snd) return;
    try {
      var A = window.AudioContext || window.webkitAudioContext; if (!A) return;
      actx = actx || new A(); if (actx.state === 'suspended') actx.resume();
      [[660, 0], [880, 0.22], [1175, 0.44]].forEach(function (n) {
        var o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + n[1];
        o.type = 'sine'; o.frequency.value = n[0]; o.connect(g); g.connect(actx.destination);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
        o.start(t); o.stop(t + 0.55);
      });
    } catch (e) {}
  }
  function askNotify() { try { if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission(); } catch (e) {} }
  function signal(title, text) {
    chime();
    try { if (ST.pref.vib && navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate([250, 120, 250, 120, 250]); } catch (e) {}
    try { if ('Notification' in window && Notification.permission === 'granted' && doc.hidden) new Notification(title, { body: text, icon: 'icon-192.png', tag: 'ssf' }); } catch (e) {}
  }

  /* ---------- wake lock ---------- */
  function wantWake() { return !!(ST.cur && !ST.cur.paused) || (body && body.classList.contains('focus')); }
  function syncWake() {
    try {
      if (!navigator.wakeLock) return;
      if (wantWake() && !doc.hidden) {
        if (!WL) navigator.wakeLock.request('screen').then(function (l) { WL = l; l.addEventListener('release', function () { WL = null; }); }).catch(function () { WL = null; });
      } else if (WL) { try { WL.release(); } catch (e) {} WL = null; }
    } catch (e) {}
  }

  /* ---------- styles ---------- */
  var css = '' +
    '.ssf-ov{position:fixed;inset:0;z-index:99995;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;padding:max(20px,env(safe-area-inset-top)) 20px max(24px,env(safe-area-inset-bottom));background:radial-gradient(120% 90% at 50% 0%,#12463d 0%,#0a1f1b 60%,#061411 100%);color:#e8f3f0;font:16px/1.4 var(--sans,system-ui,sans-serif);overflow:auto;height:100vh;height:100dvh;box-sizing:border-box}' +
    '.ssf-ov[hidden]{display:none}.ssf-ov.brk{background:radial-gradient(120% 90% at 50% 0%,#2c4a2f 0%,#14261a 60%,#0b160f 100%)}' +
    '.ssf-chip{font:700 12px var(--sans,sans-serif);letter-spacing:.14em;text-transform:uppercase;padding:5px 12px;border-radius:99px;background:rgba(255,255,255,.12)}' +
    '.ssf-sub{font:600 17px/1.35 var(--serif,Georgia,serif);text-align:center;max-width:22em;overflow-wrap:anywhere}.ssf-sub small{display:block;font:500 13px var(--sans,sans-serif);opacity:.7;margin-top:3px}' +
    '.ssf-ring{position:relative;width:min(72vw,300px);aspect-ratio:1}.ssf-ring svg{width:100%;height:100%;transform:rotate(-90deg)}' +
    '.ssf-ring circle{fill:none;stroke-width:9}.ssf-ring .bg{stroke:rgba(255,255,255,.14)}.ssf-ring .fg{stroke:#5fd6bf;stroke-linecap:round;transition:stroke-dashoffset .4s linear}.ssf-ov.brk .fg{stroke:#a8e08a}' +
    '.ssf-time{position:absolute;inset:0;display:grid;place-items:center;font:700 clamp(40px,14vw,64px) var(--mono,ui-monospace,Menlo,monospace);letter-spacing:.02em;font-variant-numeric:tabular-nums}.ssf-time span{display:block;text-align:center}.ssf-time>div{text-align:center}.ssf-time em{display:block;font:600 13px var(--sans,sans-serif);letter-spacing:.08em;text-transform:uppercase;opacity:.65;margin-top:-6px;font-style:normal}' +
    '.ssf-ctl{display:flex;gap:10px;flex-wrap:wrap;justify-content:center}.ssf-b{font:700 16px var(--sans,sans-serif);min-height:50px;padding:0 22px;border-radius:14px;border:1.5px solid rgba(255,255,255,.35);background:transparent;color:#e8f3f0;cursor:pointer}' +
    '.ssf-b.pri{background:#5fd6bf;border-color:#5fd6bf;color:#06221c;min-width:150px}.ssf-b.dng{border-color:rgba(255,160,150,.6);color:#ffb4aa}.ssf-b:active{transform:scale(.97)}.ssf-b:focus-visible,.ssf-x:focus-visible{outline:3px solid #fff;outline-offset:2px}' +
    '.ssf-x{position:absolute;top:max(12px,env(safe-area-inset-top));right:14px;width:44px;height:44px;border-radius:50%;border:0;background:rgba(255,255,255,.12);color:#fff;font-size:22px;cursor:pointer}' +
    '.ssf-tip{font:500 13px var(--sans,sans-serif);opacity:.6;text-align:center;max-width:26em}.ssf-fin{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}' +
    '.ssf-pill{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(78px + env(safe-area-inset-bottom,0px));z-index:99989;display:flex;align-items:center;gap:8px;padding:0 6px 0 14px;height:44px;border-radius:99px;background:#0e6b5c;color:#fff;border:1px solid rgba(255,255,255,.25);box-shadow:0 6px 22px rgba(0,0,0,.28);font:700 15px var(--mono,ui-monospace,Menlo,monospace);cursor:pointer;max-width:92vw}' +
    '.ssf-pill[hidden]{display:none}.ssf-pill.brk{background:#3d7a3a}.ssf-pill.pz{background:#5b6663}.ssf-pill small{font:600 12px var(--sans,sans-serif);opacity:.85;max-width:9em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.ssf-pill button{all:unset;cursor:pointer;width:34px;height:34px;border-radius:50%;background:rgba(255,255,255,.2);display:grid;place-items:center;font-size:14px}.ssf-pill button:focus-visible{outline:2px solid #fff}' +
    'body.focus .ssf-pill{display:none!important}' +
    '.ssf-dock{position:fixed;left:50%;transform:translateX(-50%);top:calc(10px + env(safe-area-inset-top,0px));z-index:99988;display:none;gap:8px;align-items:center;padding:6px;border-radius:99px;background:var(--surface,#fff);color:var(--ink,#1f2a2a);border:1px solid var(--line,#dad6c8);box-shadow:0 6px 22px rgba(0,0,0,.22)}' +
    'body.focus .ssf-dock{display:flex}.ssf-dock button{font:700 14px var(--sans,sans-serif);min-height:42px;padding:0 16px;border-radius:99px;border:1px solid var(--line,#dad6c8);background:var(--surface2,#f3f1ea);color:var(--ink,#1f2a2a);cursor:pointer;white-space:nowrap}.ssf-dock button.pri{background:var(--acc,#0e6b5c);color:var(--acc-ink,#fff);border-color:transparent}' +
    'body.focus .bar,body.focus .sidetoc,body.focus .ra-pill{display:none!important}body.focus .layout{display:block}' +
    'body.focus main,body.focus article,body.focus .wrap{margin-left:auto;margin-right:auto}' +
    'body.focus{padding-top:56px}' +
    '.ssf-hide{display:none!important}body:has(.sheet:not([hidden])) .ra-fab,body:has(.sheet:not([hidden])) .hl-ui,body:has(.sheet:not([hidden])) .ra-panel,body:has(.ssf-ov:not([hidden])) .ra-fab,body:has(.ssf-ov:not([hidden])) .ssf-pill{display:none!important}' +
    '.ssf-barbtn{font:700 13px var(--sans,sans-serif);min-height:34px;padding:0 12px;border-radius:9px;border:1px solid var(--line,#dad6c8);background:var(--surface2,#f3f1ea);color:var(--ink,#1f2a2a);cursor:pointer;flex:none}' +
    '.ssf-toast{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(150px + env(safe-area-inset-bottom,0px));z-index:99996;background:#1f2a2a;color:#fff;border-radius:12px;padding:10px 16px;font:600 14px var(--sans,sans-serif);max-width:90vw;box-shadow:0 6px 24px rgba(0,0,0,.3)}' +
    /* hub launcher */
    '.ssl{display:grid;gap:12px}.ssl-sec{display:grid;gap:6px}.ssl-lab{font:700 11px var(--sans,sans-serif);letter-spacing:.08em;text-transform:uppercase;color:var(--muted,#5d6a68)}' +
    '.ssl-chips{display:flex;gap:6px;flex-wrap:wrap}#ssl-subj{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;margin:0 -2px;padding:2px}#ssl-subj::-webkit-scrollbar{display:none}#ssl-subj button{flex:none}.ssl-chips button{font:600 14px var(--sans,sans-serif);min-height:40px;padding:0 14px;border-radius:99px;border:1px solid var(--line,#dad6c8);background:var(--surface2,#f3f1ea);color:var(--ink,#1f2a2a);cursor:pointer}' +
    '.ssl-chips button[aria-pressed="true"]{background:var(--acc-soft,#ddf0ea);border-color:var(--acc,#0e6b5c);color:var(--acc,#0e6b5c)}' +
    '.ssl input[type=text],.ssl input[type=number]{font:500 16px var(--sans,sans-serif);min-height:44px;padding:0 12px;border-radius:10px;border:1px solid var(--line,#dad6c8);background:var(--surface,#fff);color:var(--ink,#1f2a2a);width:100%;box-sizing:border-box}' +
    '.ssl-go{font:700 17px var(--sans,sans-serif);min-height:52px;border-radius:14px;border:0;background:var(--acc,#0e6b5c);color:var(--acc-ink,#fff);cursor:pointer}.ssl-go:active{transform:scale(.98)}' +
    '.ssl-row{display:flex;gap:10px;align-items:center;flex-wrap:wrap}.ssl-sw{display:flex;gap:8px;align-items:center;font:500 14px var(--sans,sans-serif);min-height:40px}.ssl-sw input{width:20px;height:20px;accent-color:var(--acc,#0e6b5c)}' +
    '.ssl-run{display:grid;gap:10px;justify-items:start}.ssl-big{font:700 40px var(--mono,ui-monospace,Menlo,monospace);font-variant-numeric:tabular-nums}.ssl-stats{display:flex;gap:18px;flex-wrap:wrap;font:500 14px var(--sans,sans-serif);color:var(--muted,#5d6a68)}.ssl-stats b{color:var(--ink,#1f2a2a);font-size:20px;display:block;font-family:var(--serif,Georgia,serif)}' +
    '.ssl-hist{display:grid;gap:6px;margin:0;padding:0;list-style:none;font:500 14px var(--sans,sans-serif)}.ssl-hist li{display:flex;justify-content:space-between;gap:10px;padding:8px 0;border-bottom:1px solid var(--line,#dad6c8)}.ssl-hist li span:first-child{overflow-wrap:anywhere}.ssl-hist li b{white-space:nowrap}' +
    '@media (prefers-reduced-motion:reduce){.ssf-ring .fg{transition:none}.ssf-b:active,.ssl-go:active{transform:none}}';
  var st = doc.createElement('style'); st.textContent = css; (doc.head || doc.documentElement).appendChild(st);

  /* ---------- toast ---------- */
  var toastT = null;
  function toast(t) {
    if (!t) return; var e = $('.ssf-toast'); if (e) e.remove();
    e = doc.createElement('div'); e.className = 'ssf-toast'; e.setAttribute('role', 'status'); e.textContent = t; body.appendChild(e);
    clearTimeout(toastT); toastT = setTimeout(function () { e.remove(); }, 4200);
  }

  /* ---------- overlay ---------- */
  var ov = null, pill = null, ovOpen = false;
  function buildOv() {
    ov = doc.createElement('div'); ov.className = 'ssf-ov'; ov.hidden = true; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'Focus session');
    ov.innerHTML = '<button type="button" class="ssf-x" data-a="min" aria-label="Minimise, keep timer running">&#8964;</button>' +
      '<span class="ssf-chip" id="ssf-kind">Focus</span><div class="ssf-sub" id="ssf-sub"></div>' +
      '<div class="ssf-ring"><svg viewBox="0 0 200 200" aria-hidden="true"><circle class="bg" cx="100" cy="100" r="92"/><circle class="fg" cx="100" cy="100" r="92" stroke-dasharray="578.05" stroke-dashoffset="0"/></svg><div class="ssf-time"><div><span id="ssf-t">25:00</span><em id="ssf-s">remaining</em></div></div></div>' +
      '<div class="ssf-ctl" id="ssf-ctl"></div><div class="ssf-fin" id="ssf-fin" hidden></div><div class="ssf-tip" id="ssf-tip"></div>';
    body.appendChild(ov);
    ov.addEventListener('click', function (e) {
      var b = e.target.closest('[data-a]'); if (!b) return; var a = b.dataset.a;
      if (a === 'min') closeOv();
      else if (a === 'pz') pause(); else if (a === 'rs') resume();
      else if (a === 'p5') addMin(5);
      else if (a === 'end') { var c = ST.cur; if (!c) return; if (c.kind === 'focus' && elapsedMin(c) >= 1) showFin(); else finish(true, true); }
      else if (a === 'fin-log') { finish(true, false); closeOv(); }
      else if (a === 'fin-drop') { finish(true, true); closeOv(); }
      else if (a === 'fin-back') { $('#ssf-fin').hidden = true; $('#ssf-ctl').hidden = false; }
      else if (a === 'skip') { finish(true, true); closeOv(); }
    });
  }
  function showFin() {
    var c = ST.cur, f = $('#ssf-fin'); $('#ssf-ctl').hidden = true; f.hidden = false;
    f.innerHTML = '<button type="button" class="ssf-b pri" data-a="fin-log">Finish and log ' + elapsedMin(c) + ' min</button><button type="button" class="ssf-b dng" data-a="fin-drop">Discard</button><button type="button" class="ssf-b" data-a="fin-back">Keep going</button>';
  }
  function openOv() {
    if (!ST.cur) return; if (!ov) buildOv();
    ov.hidden = false; ovOpen = true; $('#ssf-fin').hidden = true; $('#ssf-ctl').hidden = false; drawOv(); paint();
    body.style.overflow = 'hidden'; var b = ov.querySelector('.ssf-b.pri,.ssf-b'); if (b) try { b.focus({ preventScroll: true }); } catch (e) {}
  }
  function closeOv() { if (ov) ov.hidden = true; ovOpen = false; body.style.overflow = ''; paint(); }
  function drawOv() {
    var c = ST.cur; if (!ov || !c) return;
    ov.classList.toggle('brk', c.kind === 'break');
    $('#ssf-kind').textContent = c.kind === 'break' ? 'Break' : (c.paused ? 'Paused' : 'Focus');
    $('#ssf-sub').innerHTML = c.kind === 'break' ? 'Stretch, water, look away from the screen' : esc(c.subj || 'Study block') + (c.topic ? '<small>' + esc(c.topic) + '</small>' : '');
    $('#ssf-ctl').innerHTML = (c.paused ? '<button type="button" class="ssf-b pri" data-a="rs">Resume</button>' : '<button type="button" class="ssf-b pri" data-a="pz">Pause</button>') +
      '<button type="button" class="ssf-b" data-a="p5">+5 min</button>' + (c.kind === 'break' ? '<button type="button" class="ssf-b" data-a="skip">Skip break</button>' : '<button type="button" class="ssf-b dng" data-a="end">Finish</button>');
    $('#ssf-tip').textContent = c.kind === 'break' ? 'Next block starts when you choose it.' : 'Timer keeps running if you switch apps or lock the screen. Minutes are logged when the block ends.';
  }

  /* ---------- pill ---------- */
  function buildPill() {
    pill = doc.createElement('div'); pill.className = 'ssf-pill'; pill.hidden = true; pill.setAttribute('role', 'button'); pill.tabIndex = 0; pill.setAttribute('aria-label', 'Open focus timer');
    pill.innerHTML = '<span id="ssf-pt">25:00</span><small id="ssf-ps"></small><button type="button" data-a="pp" aria-label="Pause or resume">&#10074;&#10074;</button>';
    body.appendChild(pill);
    pill.addEventListener('click', function (e) { var b = e.target.closest('[data-a="pp"]'); if (b) { e.stopPropagation(); if (ST.cur) (ST.cur.paused ? resume : pause)(); return; } openOv(); });
    pill.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && e.target === pill) { e.preventDefault(); openOv(); } });
  }

  /* ---------- paint / tick ---------- */
  var CIRC = 2 * Math.PI * 92;
  function paint() {
    var c = ST.cur;
    if (!pill) buildPill();
    if (!c) { pill.hidden = true; if (doc.title !== baseTitle && /^\(?\d/.test(doc.title)) doc.title = baseTitle; paintLauncher(true); return; }
    var l = left(c);
    if (!c.paused && l <= 0) { finish(false); return; }
    var t = mmss(l);
    pill.hidden = ovOpen; pill.className = 'ssf-pill' + (c.kind === 'break' ? ' brk' : '') + (c.paused ? ' pz' : '');
    $('#ssf-pt').textContent = t; $('#ssf-ps').textContent = c.kind === 'break' ? 'Break' : (c.paused ? 'Paused' : (c.subj || 'Focus'));
    var pb = pill.querySelector('button'); pb.innerHTML = c.paused ? '&#9654;' : '&#10074;&#10074;';
    if (ovOpen) {
      $('#ssf-t').textContent = t; $('#ssf-s').textContent = c.paused ? 'paused' : 'remaining';
      var fg = ov.querySelector('.fg'); fg.setAttribute('stroke-dasharray', CIRC.toFixed(2)); fg.setAttribute('stroke-dashoffset', (CIRC * (1 - l / c.dur)).toFixed(2));
    }
    doc.title = t + ' · ' + (c.kind === 'break' ? 'Break' : 'Focus') + ' · Study Shelf';
    var lt = $('#ssl-big'); if (lt) lt.textContent = t;
    paintDock();
  }
  function tick() {
    var c = ST.cur;
    if (c && !c.paused) paint();
    else if (!c && TICK) { clearInterval(TICK); TICK = null; }
  }
  function afterChange() {
    drawOv(); syncWake();
    if (ST.cur) { if (!TICK) TICK = setInterval(tick, 500); if (!ovOpen && ST.cur.kind === 'focus' && !ST.cur.seen) { ST.cur.seen = 1; save(); openOv(); } else if (!ovOpen && ST.cur.kind === 'break' && !ST.cur.seen) { ST.cur.seen = 1; save(); openOv(); } }
    else { if (ovOpen) closeOv(); }
    paint(); paintLauncher(true); mountHistory(); try { window.dispatchEvent(new CustomEvent('ssf:change')); } catch (e) {}
  }

  /* ---------- hub integration ---------- */
  function hub() { try { if (typeof window.ssFocusApply === 'function') window.ssFocusApply(); } catch (e) {} }
  function pending() { load(); return ST.log.filter(function (x) { return !x.ap; }); }
  function markApplied(ids) { load(); var set = {}; ids.forEach(function (i) { set[i] = 1; }); ST.log.forEach(function (x) { if (set[x.id]) x.ap = 1; }); save(); }
  function dayTotal(d) { d = d || dkey(); var m = 0, n = 0; ST.log.forEach(function (x) { if (x.d === d) { m += x.m; n++; } }); return { m: m, n: n }; }
  function streak() {
    var days = {}; ST.log.forEach(function (x) { days[x.d] = 1; });
    var n = 0, d = new Date(); if (!days[dkey(d)]) d.setDate(d.getDate() - 1);
    while (days[dkey(d)]) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }

  /* ---------- launcher (hub Today card) ---------- */
  var sel = { len: null, subj: null, topic: '', custom: false };
  function paintLauncher(force) {
    var el = $('#h-focus .ssl-host'); if (!el) return;
    var c = ST.cur, sig = c ? 'run' + c.id + c.paused + c.kind : 'idle' + ST.log.length + '|' + sel.len + '|' + sel.subj + '|' + sel.custom + '|' + ST.pref.brk + '|' + ST.pref.snd;
    var tp = el.querySelector('#ssl-topic'); if (tp) sel.topic = tp.value;
    if (el.dataset.sig === sig) return;
    el.dataset.sig = sig;
    var tt = dayTotal(), stk = streak(), h;
    var stats = '<div class="ssl-stats"><span><b>' + tt.m + '</b>min today</span><span><b>' + tt.n + '</b>block' + (tt.n === 1 ? '' : 's') + '</span><span><b>' + stk + '</b>day streak</span></div>';
    if (c) {
      h = '<div class="ssl-run"><div class="ssl-big" id="ssl-big">' + mmss(left(c)) + '</div><div class="ssl-lab">' + (c.kind === 'break' ? 'Break' : esc(c.subj || 'Focus') + (c.topic ? ' · ' + esc(c.topic) : '')) + (c.paused ? ' · paused' : '') + '</div>' +
        '<div class="ssl-row"><button type="button" class="ssl-go" data-l="open" style="padding:0 22px">Open timer</button><button type="button" class="ssf-b" style="color:var(--ink,#1f2a2a);border-color:var(--line,#dad6c8)" data-l="' + (c.paused ? 'rs' : 'pz') + '">' + (c.paused ? 'Resume' : 'Pause') + '</button></div></div>' + stats;
    } else {
      var len = sel.len || ST.pref.len, subj = sel.subj || ST.pref.subj, cust = sel.custom || LENS.indexOf(len) < 0;
      h = '<div class="ssl"><div class="ssl-sec"><span class="ssl-lab">Subject</span><div class="ssl-chips" id="ssl-subj">' +
        SUBJECTS.map(function (s) { return '<button type="button" data-s="' + esc(s) + '" aria-pressed="' + (s === subj) + '">' + esc(s) + '</button>'; }).join('') + '</div></div>' +
        '<div class="ssl-sec"><label class="ssl-lab" for="ssl-topic">Topic (optional)</label><input type="text" id="ssl-topic" maxlength="80" placeholder="e.g. Fundamental Rights, Art. 14-18" value="' + esc(sel.topic) + '" autocomplete="off"></div>' +
        '<div class="ssl-sec"><span class="ssl-lab">Length</span><div class="ssl-chips" id="ssl-len">' +
        LENS.map(function (m) { return '<button type="button" data-m="' + m + '" aria-pressed="' + (!cust && m === len) + '">' + m + ' min</button>'; }).join('') +
        '<button type="button" data-m="custom" aria-pressed="' + cust + '">Custom</button></div>' +
        (cust ? '<input type="number" id="ssl-cust" inputmode="numeric" min="5" max="240" step="5" value="' + len + '" aria-label="Custom minutes">' : '') + '</div>' +
        '<div class="ssl-row"><label class="ssl-sw"><input type="checkbox" id="ssl-brk"' + (ST.pref.brk ? ' checked' : '') + '> 5-min break after each block</label><label class="ssl-sw"><input type="checkbox" id="ssl-snd"' + (ST.pref.snd ? ' checked' : '') + '> Sound</label></div>' +
        '<button type="button" class="ssl-go" data-l="go">Start ' + len + '-minute focus</button></div>' + stats +
        '<p class="hmut" style="margin:0">Phone away, one subject. Keeps running if you lock the screen or switch apps.</p>';
    }
    el.innerHTML = h;
  }
  function mountLauncher() {
    var card = $('#h-focus'); if (!card || card.dataset.ssf) return;
    card.dataset.ssf = '1';
    card.innerHTML = '<div class="hh"><div><small>Focus</small><h2>Study block</h2></div></div><div class="ssl-host"></div>';
    card.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.s) { sel.subj = b.dataset.s; ST.pref.subj = b.dataset.s; save(); paintLauncher(true); return; }
      if (b.dataset.m) { if (b.dataset.m === 'custom') { sel.custom = true; sel.len = sel.len || ST.pref.len; } else { sel.custom = false; sel.len = +b.dataset.m; } paintLauncher(true); return; }
      var a = b.dataset.l; if (!a) return;
      if (a === 'go') { var tp = $('#ssl-topic', card), cu = $('#ssl-cust', card), m = cu ? +cu.value : (sel.len || ST.pref.len); if (!(m >= 1)) m = 25; start(m, sel.subj || ST.pref.subj, tp ? tp.value.trim() : ''); sel.topic = ''; }
      else if (a === 'open') openOv(); else if (a === 'pz') pause(); else if (a === 'rs') resume();
    });
    card.addEventListener('change', function (e) {
      var t = e.target;
      if (t.id === 'ssl-brk') { ST.pref.brk = t.checked ? 1 : 0; save(); } else if (t.id === 'ssl-snd') { ST.pref.snd = t.checked ? 1 : 0; save(); if (t.checked) chime(); }
      else if (t.id === 'ssl-cust') { sel.len = Math.max(1, Math.min(240, Math.round(+t.value || 25))); paintLauncher(true); }
    });
    paintLauncher(true);
  }
  function mountHistory() {
    var box = $('#h-fhist'); if (!box) return;
    var days = {}; ST.log.forEach(function (x) { days[x.d] = (days[x.d] || 0) + x.m; });
    var rec = ST.log.slice(-6).reverse();
    var tot = 0; for (var i = 0; i < 7; i++) { var d = new Date(); d.setDate(d.getDate() - i); tot += days[dkey(d)] || 0; }
    box.innerHTML = '<div class="hh"><div><small>Focus</small><h2>Recent study blocks</h2></div></div>' +
      (rec.length ? '<ul class="ssl-hist">' + rec.map(function (x) { return '<li><span>' + esc(x.s || 'Study') + (x.t ? ' · ' + esc(x.t) : '') + '<br><small class="hmut">' + esc(x.d) + '</small></span><b>' + x.m + ' min</b></li>'; }).join('') + '</ul><p class="hmut">' + tot + ' focused minutes in the last 7 days.</p>'
        : '<p class="hmut">No focus blocks yet. Start one from the Today tab.</p>');
  }

  /* ---------- reader integration ---------- */
  var isReader = !!($('.bar .bartitle') || $('#aabtn'));
  function paintDock() {
    var d = $('.ssf-dock'); if (!d) return;
    var c = ST.cur, sb = d.querySelector('[data-d="t"]');
    if (!c) { sb.className = 'pri'; sb.textContent = 'Start ' + (ST.pref.len || 25) + ' min'; sb.dataset.m = 's'; }
    else { sb.className = ''; sb.textContent = (c.paused ? 'Paused ' : '') + mmss(left(c)); sb.dataset.m = 'o'; }
  }
  function chapterTitle() { var t = $('.bartitle'); return t ? t.textContent.replace(/\s+/g, ' ').trim() : ''; }
  function nbSubject() {
    var p = location.pathname.split('/').pop() || '', m = { ch: 'History', eco: 'Economy', geo: 'Geography', gov: 'Polity', pol: 'Polity', gs3: 'GS3', gs4: 'Ethics', gs1soc: 'Society', soc: 'Sociology', ir: 'IR', ca: 'Current affairs', wm: 'Geography', sj: 'Society', pg2: 'Polity' };
    var k = (p.match(/^([a-z]+\d?[a-z]*)(?=-|\d|\.)/) || [])[1]; return m[k] || ST.pref.subj;
  }
  function setReadFocus(on) {
    body.classList.toggle('focus', !!on);
  }
  function readerInit() {
    var ex = Array.prototype.filter.call(body.querySelectorAll('button'), function (b) { return b.textContent === 'Exit focus'; });
    ex.forEach(function (b) { b.classList.add('ssf-hide'); });
    var dock = doc.createElement('div'); dock.className = 'ssf-dock';
    dock.innerHTML = '<button type="button" data-d="x">&#10005; Exit focus</button><button type="button" data-d="t" class="pri">Start 25 min</button>';
    body.appendChild(dock);
    dock.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.d === 'x') setReadFocus(false);
      else if (b.dataset.d === 't') { if (ST.cur) openOv(); else start(ST.pref.len || 25, nbSubject(), chapterTitle().slice(0, 80)); }
    });
    var barin = $('.barin'), aa = $('#aabtn');
    if (barin && aa && !$('.ssf-barbtn')) {
      var fb = doc.createElement('button'); fb.type = 'button'; fb.className = 'ssf-barbtn'; fb.textContent = 'Focus'; fb.setAttribute('aria-label', 'Focus mode: hide the toolbar and read without distraction');
      fb.onclick = function () { setReadFocus(true); }; barin.insertBefore(fb, aa);
    }
    // persist and apply side effects whenever the class changes (covers the Aa sheet, Escape and our own button)
    var last = body.classList.contains('focus');
    new MutationObserver(function () {
      var now = body.classList.contains('focus'); if (now === last) return; last = now;
      lsSet(RKEY, now ? '1' : '0');
      if (now) { Array.prototype.forEach.call(doc.querySelectorAll('.sheet'), function (s) { s.hidden = true; }); toast('Focus mode on. Tap Exit focus or press Esc to leave.'); window.scrollBy(0, 0); }
      paintDock(); syncWake();
    }).observe(body, { attributes: true, attributeFilter: ['class'] });
    if (lsGet(RKEY) === '1') setReadFocus(true);
    paintDock();
  }

  /* ---------- lifecycle ---------- */
  doc.addEventListener('visibilitychange', function () {
    if (!doc.hidden) { load(); var c = ST.cur; if (c && !c.paused && left(c) <= 0) finish(false); else afterChange(); }
    else syncWake();
  });
  window.addEventListener('storage', function (e) { if (e.key === KEY) { load(); afterChange(); hub(); } });
  window.addEventListener('pageshow', function (e) { if (e.persisted) { load(); afterChange(); } });
  doc.addEventListener('keydown', function (e) { if (e.key === 'Escape' && ovOpen) closeOv(); });

  window.ssFocus = { start: start, pause: pause, resume: resume, open: openOv, state: function () { load(); return ST; }, pending: pending, markApplied: markApplied, today: dayTotal, refresh: function () { mountLauncher(); mountHistory(); paintLauncher(true); } };

  function init() {
    body = doc.body;
    if (isReader) readerInit();
    mountLauncher(); mountHistory();
    var c = ST.cur;
    if (c) {
      if (!c.paused && left(c) <= 0) { finish(false); }
      else { afterChange(); if (c.seen && c.kind === 'focus' && !ovOpen) { /* keep minimised on reload; pill shows the time */ } }
    } else afterChange();
    hub();
    try { if (/[?&]focus=1/.test(location.search)) { var fc = $('#h-focus'); if (fc) setTimeout(function () { fc.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 700); } } catch (e) {}
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init); else init();
})();
