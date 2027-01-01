/* Study Shelf to Google Sheets sync for STEP 2027, v2. Runs in Aditya's own Google account. The web app URL is private, like a password.
   This public copy has no IDs: __ACC__ and __TRK__ are filled in the Apps Script editor only. */
var ACC_ID = '__ACC__', ACC_TAB = 'Aditya_STEP Schedule 2027', TRK_ID = '__TRK__', CHUNK = 45000;
var TABS = { journal: 'Daily Journal', weeks: 'Passport Weeks', months: 'Passport Months', subjects: 'Passport Subjects', backlogs: 'Backlogs', log: 'Block Log' };
/* whole tables: [tab, first column, number of columns] from row 2 */
var FULL = { tracker: ['Daily Tracker', 1, 15], log: ['Block Log', 1, 13], journal: ['Daily Journal', 1, 20], weeks: ['Passport Weeks', 1, 12], months: ['Passport Months', 1, 12], subjects: ['Passport Subjects', 1, 7], backlogs: ['Backlogs', 1, 5], recall: ['Recall', 1, 8], reasons: ['Data', 1, 2], stats: ['Data', 4, 6] };

function doGet() { return out_({ ok: true, app: 'STEP sync', v: 2, time: Date.now() }); }
function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(25000);
    var p = JSON.parse(e.postData.contents);
    if (!p || p.app !== 'step') throw new Error('Not a Study Shelf request');
    var trk = SpreadsheetApp.openById(TRK_ID), state = readState_(trk);
    state = inbox_(trk, merge_(state, p.state || {}));
    writeState_(trk, state);
    (p.acc || []).forEach(function (r) { accRow_(r); });
    if (p.full) { Object.keys(FULL).forEach(function (k) { if (Array.isArray(p.full[k])) full_(trk, FULL[k], p.full[k]); }); trk.getSheetByName('Data').getRange('K2').setValue(new Date()); }
    else if (p.v !== 2) Object.keys(TABS).forEach(function (k) { (p[k] || []).forEach(function (r) { keyRow_(trk.getSheetByName(TABS[k]), r); }); });
    if (p.sunday) { try { sunday_(p.sunday); } catch (x) {} }
    if (p.recallDays) { try { recall_(p.recallDays); } catch (x) {} }
    return out_({ ok: true, state: state, time: Date.now() });
  } catch (err) { return out_({ ok: false, error: String(err && err.message || err) }); }
  finally { try { lock.releaseLock(); } catch (x) {} }
}
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
/* state = {section: {key: {..., u: ms}}}: the newest entry wins */
function merge_(a, b) {
  Object.keys(b).forEach(function (s) {
    if (!b[s] || typeof b[s] !== 'object') return;
    a[s] = a[s] || {};
    Object.keys(b[s]).forEach(function (k) { var x = b[s][k], y = a[s][k]; if (x && (!y || (x.u || 0) > (y.u || 0))) a[s][k] = x; });
  });
  return a;
}
function readState_(ss) {
  var sh = ss.getSheetByName('App state'), v = sh.getRange(1, 1, sh.getMaxRows(), 1).getValues(), t = '';
  for (var i = 0; i < v.length && v[i][0] !== ''; i++) t += String(v[i][0]).slice(1);
  return t ? JSON.parse(t) : {};
}
function writeState_(ss, st) {
  var sh = ss.getSheetByName('App state'), t = JSON.stringify(st), rows = [], i;
  for (i = 0; i < t.length; i += CHUNK) rows.push(['~' + t.slice(i, i + CHUNK)]);
  if (rows.length >= sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), rows.length);
  var n = sh.getMaxRows(); while (rows.length < n) rows.push(['']);
  sh.getRange(1, 1, n, 1).setNumberFormat('@').setValues(rows);
}
/* rows that Claude adds in "Claude updates": section|key, JSON value, ms, applied */
function inbox_(ss, st) {
  var sh = ss.getSheetByName('Claude updates'), n = sh.getLastRow(); if (n < 2) return st;
  sh.getRange(2, 1, n - 1, 4).getValues().forEach(function (r, i) {
    if (!r[0] || r[3]) return;
    var mark = 'yes';
    try { var k = String(r[0]), c = k.indexOf('|'), o = {}, x = JSON.parse(r[1]); x.u = Number(r[2]) || Date.now(); o[k.slice(0, c)] = {}; o[k.slice(0, c)][k.slice(c + 1)] = x; merge_(st, o); } catch (e) { mark = 'error'; }
    sh.getRange(i + 2, 4).setValue(mark);
  });
  return st;
}
function full_(ss, f, rows) {
  var sh = ss.getSheetByName(f[0]); if (!sh) return;
  if (rows.length + 2 > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), rows.length + 20 - sh.getMaxRows() + 2);
  sh.getRange(2, f[1], sh.getMaxRows() - 1, f[2]).clearContent();
  if (rows.length) sh.getRange(2, f[1], rows.length, f[2]).setValues(rows.map(function (r) { r = r.slice(0, f[2]); while (r.length < f[2]) r.push(''); return r.map(safe_); }));
}
function accRow_(r) {
  var sh = SpreadsheetApp.openById(ACC_ID).getSheetByName(ACC_TAB), n = Math.max(7, sh.getLastRow());
  var col = sh.getRange(7, 1, n - 6, 1).getDisplayValues(), row = -1;
  for (var i = 0; i < col.length; i++) if (col[i][0].trim() === r.date) { row = i + 7; break; }
  if (row < 0) { row = n + 1; sh.getRange(7, 1, 1, 35).copyTo(sh.getRange(row, 1, 1, 35), SpreadsheetApp.CopyPasteType.PASTE_FORMAT, false); }
  var cells = r.row.slice(0, 35); while (cells.length < 35) cells.push('');
  sh.getRange(row, 1, 1, 35).setValues([cells.map(safe_)]);
}
function keyRow_(sh, r) {
  var n = sh.getLastRow(), row = n + 1;
  if (n > 1) { var c = sh.getRange(2, 1, n - 1, 1).getDisplayValues(); for (var i = 0; i < c.length; i++) if (c[i][0] === String(r[0])) { row = i + 2; break; } }
  if (row > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), 50);
  sh.getRange(row, 1, 1, r.length).setValues([r.map(safe_)]);
}
/* typed text must never turn into a formula */
function safe_(v) { return (typeof v === 'string' && /^[=+\-@]/.test(v)) ? "'" + v : v; }
function day_(k) { var a = k.split('-'); return CalendarApp.getDefaultCalendar().getEventsForDay(new Date(+a[0], a[1] - 1, +a[2])); }
/* keeps the two Sunday "lives" in Google Calendar in step with what was missed */
function sunday_(s) {
  day_(s.date).forEach(function (x) { var t = x.getTitle(); ['1', '2'].forEach(function (n) { if (t.indexOf('STEP \u00b7 Life ' + n) === 0 && s['l' + n] != null && x.getDescription() !== s['l' + n]) x.setDescription(s['l' + n]); }); });
}
/* puts the topics to recall into the morning "Wake up" event of each day */
function recall_(days) {
  days.slice(0, 7).forEach(function (d) {
    var txt = d.t.length ? 'ACTIVE RECALL TODAY (' + d.t.length + '). Say 3 points aloud for each, without notes:\n' + d.t.slice(0, 15).map(function (x, i) { return (i + 1) + '. ' + x; }).join('\n') + '\n\nThen mark them in Study Shelf, Recall tab.' : 'No recall topic is due today. Recall yesterday\'s two topics aloud, without notes.';
    day_(d.d).forEach(function (x) { if (x.getTitle().indexOf('STEP \u00b7 Wake up') === 0 && x.getDescription() !== txt) x.setDescription(txt); });
  });
}

/* ---------- design: run design() once from the editor ---------- */
function design() {
  var ss = SpreadsheetApp.openById(TRK_ID), G = '#0E6B5C', L = '#E8F3F0', INK = '#1F2A27', LINE = '#CFDAD6';
  ss.setSpreadsheetTimeZone('Asia/Kolkata');
  function tab(n) { return ss.getSheetByName(n) || ss.insertSheet(n); }
  function size(sh, r, c) { if (sh.getMaxColumns() < c) sh.insertColumnsAfter(sh.getMaxColumns(), c - sh.getMaxColumns()); if (sh.getMaxColumns() > c) sh.deleteColumns(c + 1, sh.getMaxColumns() - c); if (sh.getMaxRows() < r) sh.insertRowsAfter(sh.getMaxRows(), r - sh.getMaxRows()); }
  function rules(sh, a1) {
    var r = sh.getRange(a1), R = []; [['Done', '#CDEBD3', '#14532D'], ['Recovered', '#CDEBD3', '#14532D'], ['Partly', '#FDECC8', '#7A4B00'], ['Not done', '#F8D3D0', '#8B1A12'], ['To mark', '#E4E7EC', '#3F4A5A'], ['Due now', '#F8D3D0', '#8B1A12'], ['On track', '#CDEBD3', '#14532D'], ['Backlog', '#F8D3D0', '#8B1A12'], ['Yes', '#CDEBD3', '#14532D'], ['Mastered', '#CDEBD3', '#14532D']].forEach(function (x) { R.push(SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo(x[0]).setBackground(x[1]).setFontColor(x[2]).setRanges([r]).build()); });
    return R;
  }
  function table(n, heads, widths, rows, freeze, stat) {
    var sh = tab(n), c = heads.length; size(sh, rows, c); sh.getBandings().forEach(function (b) { b.remove(); });
    sh.getRange(1, 1, 1, c).setValues([heads]).setBackground(G).setFontColor('#FFFFFF').setFontWeight('bold').setWrap(true);
    sh.getRange(1, 1, sh.getMaxRows(), c).setFontFamily('Roboto').setFontSize(10).setVerticalAlignment('middle');
    sh.getRange(2, 1, sh.getMaxRows() - 1, c).setFontColor(INK).setBackground('#FFFFFF').setWrap(true).setBorder(null, null, true, null, null, true, LINE, SpreadsheetApp.BorderStyle.SOLID);
    sh.setRowHeight(1, 36); widths.forEach(function (w, i) { sh.setColumnWidth(i + 1, w); }); sh.setFrozenRows(1); sh.setFrozenColumns(freeze || 0); sh.setHiddenGridlines(true);
    sh.setConditionalFormatRules(stat ? rules(sh, stat) : []); return sh;
  }
  var t = table('Daily Tracker', ['Date', 'Week', 'First block', 'Status', 'Second block (Sunday: Life 1)', 'Status', 'MCQs', 'Backlog class (Sunday: Life 2)', 'Status', 'Sociology', 'Status', 'Done', 'Hours', 'Why missed', 'Missed blocks go to'], [95, 90, 270, 85, 270, 85, 85, 230, 85, 165, 85, 65, 60, 180, 150], 160, 1, 'D2:D160');
  t.getRange('A2:A160').setNumberFormat('ddd, d mmm').setFontWeight('bold').setHorizontalAlignment('left');
  ['D2:D160', 'F2:G160', 'I2:I160', 'K2:M160'].forEach(function (a) { t.getRange(a).setHorizontalAlignment('center'); }); t.getRange('L2:L160').setNumberFormat('@'); t.getRange('O2:O160').setNumberFormat('@').setHorizontalAlignment('left');
  var R = []; ['D2:D160', 'F2:G160', 'I2:I160', 'K2:K160'].forEach(function (a) { R = R.concat(rules(t, a).slice(0, 5)); });
  function f(x, bg, fc) { var b = SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied(x).setBackground(bg).setRanges([t.getRange('A2:O160')]); if (fc) b.setFontColor(fc); R.push(b.build()); }
  f('=$A2=TODAY()', '#FFF3B8'); f('=LEFT($C2,4)="EXAM"', '#F8D3D0', '#8B1A12'); f('=AND($A2<>"",WEEKDAY($A2)=1)', '#F1F4F3'); f('=$B2="Before start"', '#F4EFE4'); t.setConditionalFormatRules(R);
  var r = table('Recall', ['Subject', 'Topic', 'Studied on', 'Next recall', 'Stage', 'Times recalled', 'Last recall', 'Priority'], [150, 430, 100, 100, 110, 95, 100, 80], 400, 0);
  r.getRange('C2:D400').setNumberFormat('ddd, d mmm'); r.getRange('G2:G400').setNumberFormat('ddd, d mmm'); r.getRange('C2:H400').setHorizontalAlignment('center');
  r.setConditionalFormatRules([SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied('=AND($D2<>"",$D2<=TODAY())').setBackground('#F8D3D0').setFontColor('#8B1A12').setRanges([r.getRange('A2:H400')]).build(), SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied('=$D2=TODAY()+1').setBackground('#FDECC8').setRanges([r.getRange('A2:H400')]).build()]);
  var b = table('Block Log', ['Key', 'Date', 'Day', 'Block', 'Planned', 'Status', 'From', 'To', 'What I did', 'Reasons', 'Note', 'Recovered on', 'Goes to'], [100, 90, 90, 130, 330, 85, 60, 60, 280, 200, 180, 95, 110], 1000, 4, 'F2:F1000'); b.hideColumns(1); b.getRange('A2:M1000').setNumberFormat('@');
  table('Backlogs', ['Subject (in priority order)', 'Pending at start', 'Done', 'Left', 'Expected finish'], [220, 130, 90, 90, 190], 20, 1);
  table('Daily Journal', ['Date', 'Day', 'Days to 23 May', 'My affirmation', 'STEP targets (self study)', 'Prelims Navigator targets', 'Blocks done', 'Score /10', 'Hours studied', 'Recall 1', 'Recall 2', 'Recall 3', 'What broke my focus', 'One thing I will do differently', 'My first task tomorrow', 'Today I am proud that I', 'It was hard to', 'but I still', 'If I keep improving until 23 May, I will', 'Mood'], [90, 90, 75, 170, 380, 170, 75, 70, 70, 170, 170, 170, 170, 170, 170, 170, 150, 150, 190, 65], 200, 2);
  var w = table('Passport Weeks', ['Week', 'Dates', 'Sunday test', 'Score', 'Percent', 'I lost most marks by', 'Topic to fix', 'My win this week', 'What I carry to next week', 'Days done', 'Status', 'Blocks missed'], [80, 130, 95, 90, 70, 170, 190, 190, 200, 70, 90, 75], 40, 1, 'K2:K40'); w.getRange('B2:D40').setNumberFormat('@'); ['E2:E40', 'J2:L40'].forEach(function (a) { w.getRange(a).setHorizontalAlignment('center'); }); ss.getSheetByName('Backlogs').getRange('B2:E20').setHorizontalAlignment('center'); ss.getSheetByName('Daily Journal').getRange('C2:C200').setHorizontalAlignment('center'); ss.getSheetByName('Daily Journal').getRange('G2:I200').setHorizontalAlignment('center');
  table('Passport Months', ['Month', 'Goal 1', 'Goal 2', 'Goal 3', 'One habit I will protect', 'Subjects finished', 'Days studied', 'Tests taken', 'Best test, %', 'Weak areas to revise', 'What this month taught me', 'My rating /10'], [130, 180, 180, 180, 180, 180, 75, 75, 75, 180, 200, 75], 20, 1);
  table('Passport Subjects', ['Subject', 'First study', 'Studied once', 'PYQs solved', 'Blocks planned', 'Blocks done', 'Blocks missed'], [240, 150, 100, 100, 95, 95, 95], 20, 1, 'C2:D20').getRange('C2:G20').setHorizontalAlignment('center');
  var d = tab('Data'); d.getRange('A1:K1').setValues([['Reason', 'Times', '', 'Week', 'Done', 'Partly', 'Not done', 'Hours', 'Test %', 'Test', 'Last sync']]); d.getRange('J2:J22').setFormula('=N(I2)');

  /* dashboard */
  var h = tab('Dashboard'); h.getCharts().forEach(function (c) { h.removeChart(c); }); h.getRange(1, 1, h.getMaxRows(), h.getMaxColumns()).breakApart().clear().clearDataValidations(); h.setConditionalFormatRules([]); size(h, 80, 14);
  h.setHiddenGridlines(true); h.setFrozenRows(0); h.getRange(1, 1, 80, 14).setFontFamily('Roboto').setFontSize(11).setFontColor(INK).setVerticalAlignment('middle');
  [20, 120, 120, 120, 120, 120, 120, 24, 120, 120, 120, 120, 120, 20].forEach(function (x, i) { h.setColumnWidth(i + 1, x); });
  function head(a1, x) { h.getRange(a1).merge().setValue(x).setBackground(G).setFontColor('#FFFFFF').setFontWeight('bold').setFontSize(12).setHorizontalAlignment('left'); }
  function sub(row, col, arr) { arr.forEach(function (x) { var g = h.getRange(row, col, 1, x[1]); if (x[1] > 1) g.merge(); g.setValue(x[0]).setBackground(L).setFontWeight('bold').setFontSize(10); col += x[1]; }); }
  function merges(r0, n, col, spans) { for (var i = 0; i < n; i++) { var c = col; spans.forEach(function (s) { if (s > 1) h.getRange(r0 + i, c, 1, s).merge(); c += s; }); } var tot = spans.reduce(function (a, s) { return a + s; }, 0); h.getRange(r0, col, n, tot).setWrap(true).setBorder(null, null, true, null, null, true, LINE, SpreadsheetApp.BorderStyle.SOLID); }
  h.getRange('B2:G2').merge().setValue('STEP 2027 tracker').setFontSize(22).setFontWeight('bold').setFontColor(G); h.setRowHeight(2, 40);
  h.getRange('I2:M2').merge().setFormula('="Last update from Study Shelf: "&IF(Data!K2="","not yet",TEXT(Data!K2,"ddd d mmm, h:mm am/pm"))').setHorizontalAlignment('right').setFontSize(10);
  var tiles = [['B', 'Days to Group-I', '=MAX(0,DATE(2027,1,24)-TODAY())'], ['C', 'Days to Group-II', '=MAX(0,DATE(2027,2,21)-TODAY())'], ['D', 'Days to Prelims', '=MAX(0,DATE(2027,5,23)-TODAY())'], ['E', 'Blocks done', "=COUNTIFS('Block Log'!F2:F,\"Done\",'Block Log'!D2:D,\"<>Catch-up\")"], ['F', 'Blocks missed', "=COUNTIFS('Block Log'!F2:F,\"Not done\",'Block Log'!D2:D,\"<>Catch-up\")"], ['G', 'Catch-up left', "=COUNTIFS('Block Log'!F2:F,\"Not done\",'Block Log'!D2:D,\"Catch-up\",'Block Log'!L2:L,\"\")"],
    ['I', 'Lives left this week', '=MAX(0,2-IFERROR(VLOOKUP(INT((TODAY()-DATE(2026,12,28))/7)+1,Data!D2:G,4,FALSE),0))'], ['J', 'Hours this week', '=IFERROR(VLOOKUP(INT((TODAY()-DATE(2026,12,28))/7)+1,Data!D2:H,5,FALSE),0)'], ['K', 'Hours in all', '=SUM(Data!H2:H)'], ['L', 'Recall due now', '=COUNTIFS(Recall!D2:D,"<="&TODAY(),Recall!D2:D,">0")'], ['M', 'Topics in recall', '=COUNTA(Recall!B2:B)']];
  tiles.forEach(function (x) { h.getRange(x[0] + '4').setValue(x[1]).setFontSize(10).setBackground(L).setHorizontalAlignment('center').setWrap(true); h.getRange(x[0] + '5').setFormula(x[2]).setFontSize(24).setFontWeight('bold').setFontColor(G).setBackground(L).setHorizontalAlignment('center').setNumberFormat('0.#;-0.#;0'); });
  h.getRange('K5').setNumberFormat('0'); h.setRowHeight(4, 34); h.setRowHeight(5, 46);
  ['F5', 'G5', 'L5'].forEach(function (a) { h.getRange(a).setNumberFormat('0'); }); ['B5', 'C5', 'D5', 'E5', 'I5', 'M5'].forEach(function (a) { h.getRange(a).setNumberFormat('0'); }); h.getRange('J5').setNumberFormat('0.0');

  head('B7:G7', 'Today'); h.getRange('B7').setFormula('="Today, "&TEXT(TODAY(),"dddd d mmmm")');
  sub(8, 2, [['Block', 1], ['What to study', 4], ['Status', 1]]); merges(9, 5, 2, [1, 4, 1]);
  function td(c) { return "=IFERROR(INDEX('Daily Tracker'!" + c + '2:' + c + "160,MATCH(TODAY(),'Daily Tracker'!A2:A160,0))&\"\",\"\")"; }
  [['First', 'C', 'D'], ['Second', 'E', 'F'], ['MCQs', '', 'G'], ['Backlog', 'H', 'I'], ['Sociology', 'J', 'K']].forEach(function (x, i) { h.getRange(9 + i, 2).setValue(x[0]).setFontWeight('bold'); if (x[1]) h.getRange(9 + i, 3).setFormula(td(x[1])); else h.getRange(9 + i, 3).setValue("PYQs and MCQs on today's topics"); h.getRange(9 + i, 7).setFormula(td(x[2])).setHorizontalAlignment('center'); h.setRowHeight(9 + i, 38); });

  head('I7:M7', 'Missed topics and where they go'); sub(8, 9, [['Topic', 4], ['Goes to', 1]]); merges(9, 8, 9, [4, 1]);
  h.getRange('I9').setFormula("=IFERROR(INDEX(FILTER('Block Log'!E2:E,'Block Log'!M2:M<>\"\"),ROW()-8),IF(ROW()=9,\"Nothing is waiting. Good.\",\"\"))"); h.getRange('M9').setFormula("=IFERROR(INDEX(FILTER('Block Log'!M2:M,'Block Log'!M2:M<>\"\"),ROW()-8),\"\")");
  for (var i = 10; i < 17; i++) { h.getRange('I' + i).setFormula("=IFERROR(INDEX(FILTER('Block Log'!E2:E,'Block Log'!M2:M<>\"\"),ROW()-8),\"\")"); h.getRange('M' + i).setFormula("=IFERROR(INDEX(FILTER('Block Log'!M2:M,'Block Log'!M2:M<>\"\"),ROW()-8),\"\")"); h.setRowHeight(i, 38); }
  h.getRange('I9:M16').setFontSize(10);

  head('B19:G19', 'Backlog classes, in order'); sub(20, 2, [['Subject', 1], ['Done', 1], ['Left', 1], ['Progress', 2], ['Finish by', 1]]); merges(21, 5, 2, [1, 1, 1, 2, 1]);
  for (i = 0; i < 5; i++) { var q = 21 + i, z = 2 + i; h.getRange(q, 2).setFormula('=Backlogs!A' + z).setFontWeight('bold').setFontSize(10); h.getRange(q, 3).setFormula('=Backlogs!C' + z + '&" of "&Backlogs!B' + z); h.getRange(q, 4).setFormula('=Backlogs!D' + z); h.getRange(q, 5).setFormula('=SPARKLINE(N(Backlogs!C' + z + '),{"charttype","bar";"max",MAX(1,Backlogs!B' + z + ');"color1","' + G + '"})'); h.getRange(q, 7).setFormula('=Backlogs!E' + z).setFontSize(10); }
  head('I19:M19', 'STEP subjects, first study'); sub(20, 9, [['Subject', 2], ['Done', 1], ['Progress', 1], ['Missed', 1]]); merges(21, 9, 9, [2, 1, 1, 1]);
  for (i = 0; i < 9; i++) { q = 21 + i; z = 2 + i; h.getRange(q, 9).setFormula("='Passport Subjects'!A" + z).setFontWeight('bold').setFontSize(10); h.getRange(q, 11).setFormula("='Passport Subjects'!F" + z + "&\" of \"&'Passport Subjects'!E" + z); h.getRange(q, 12).setFormula("=SPARKLINE(N('Passport Subjects'!F" + z + "),{\"charttype\",\"bar\";\"max\",MAX(1,'Passport Subjects'!E" + z + ');"color1","' + G + '"})'); h.getRange(q, 13).setFormula("='Passport Subjects'!G" + z); }
  ['C21:D25', 'G21:G25', 'K21:K29', 'M21:M29'].forEach(function (a) { h.getRange(a).setHorizontalAlignment('center').setNumberFormat(a[0] === 'G' ? 'd mmm yyyy' : '0'); }); h.getRange('B9:G13').setFontSize(10);

  head('B32:G32', 'Active recall due now'); sub(33, 2, [['Subject', 1], ['Topic', 4], ['Due since', 1]]); merges(34, 8, 2, [1, 4, 1]);
  for (i = 0; i < 8; i++) { q = 34 + i; var fl = 'FILTER(Recall!#2:#,Recall!D2:D<>"",Recall!D2:D<=TODAY())'; ['A', 'B', 'D'].forEach(function (c, j) { h.getRange(q, [2, 3, 7][j]).setFormula('=IFERROR(INDEX(' + fl.replace(/#/g, c) + ',' + (i + 1) + '),' + (i === 0 && j === 1 ? '"Nothing is due. Finished topics come here by themselves."' : '""') + ')'); }); h.setRowHeight(q, 34); }
  h.getRange('G34:G41').setNumberFormat('d mmm').setHorizontalAlignment('center'); h.getRange('B34:G41').setFontSize(10);
  head('I32:M32', 'Why blocks were missed'); sub(33, 9, [['Reason', 3], ['Times', 1], ['', 1]]); merges(34, 8, 9, [3, 1, 1]);
  for (i = 0; i < 8; i++) { q = 34 + i; h.getRange(q, 9).setFormula('=IF(Data!A' + (i + 2) + '="",' + (i ? '""' : '"No reason recorded yet"') + ',Data!A' + (i + 2) + ')'); h.getRange(q, 12).setFormula('=IF(Data!B' + (i + 2) + '="","",Data!B' + (i + 2) + ')').setHorizontalAlignment('center'); h.getRange(q, 13).setFormula('=IF(Data!B' + (i + 2) + '="","",SPARKLINE(Data!B' + (i + 2) + ',{"charttype","bar";"max",MAX(Data!$B$2:$B);"color1","#B3261E"}))'); }
  h.setConditionalFormatRules(rules(h, 'G9:G13'));
  function chart(type, cols, title, colr, row, col, stack, max) { var c = h.newChart().setChartType(type).addRange(d.getRange('D1:D22')); cols.forEach(function (x) { c.addRange(d.getRange(x + '1:' + x + '22')); }); c.setNumHeaders(1).setOption('title', title).setOption('colors', colr).setOption('width', 720 - (col > 2 ? 110 : 0)).setOption('height', 280).setOption('hAxis', { title: 'STEP week' }).setOption('vAxis', { viewWindow: { min: 0, max: max } }).setOption('legend', { position: cols.length > 1 ? 'top' : 'none' }).setPosition(row, col, 0, 0); if (stack) c.setOption('isStacked', true); h.insertChart(c.build()); }
  chart(Charts.ChartType.COLUMN, ['E', 'F', 'G'], 'Blocks each week', ['#2E7D4F', '#E0A526', '#B3261E'], 44, 2, true, 35);
  chart(Charts.ChartType.COLUMN, ['J'], 'Sunday test, percent', [G], 44, 9, false, 100);

  ['Dashboard', 'Daily Tracker', 'Recall', 'Block Log', 'Backlogs', 'Passport Weeks', 'Passport Subjects', 'Passport Months', 'Daily Journal', 'Claude updates', 'Data', 'App state'].forEach(function (n, i) { var s = ss.getSheetByName(n); ss.setActiveSheet(s); ss.moveActiveSheet(i + 1); if (i < 5) s.setTabColor(G); });
  ['Claude updates', 'Data', 'App state'].forEach(function (n) { ss.getSheetByName(n).hideSheet(); }); ss.setActiveSheet(h);
}
