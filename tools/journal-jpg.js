/* Makes the filled STEP daily page (the day's journal and targets) as a JPG, without opening the app by hand.
   Needs Node and Playwright with Chromium. Nothing private is stored here: entries and the template key come in as input.
     node tools/journal-jpg.js --sheet sheet.json --day 2027-01-02 --slim day.json --out page.jpg
     node tools/journal-jpg.js --slim-in day.json --out page.jpg
   --sheet    column A of the tracker tab "App state" (a Sheets API answer with "values", or plain text)
   --slim     also writes the few entries of that one day, enough to make the same page on another machine
   --slim-in  makes the page from such a file
   --check    only reports what is filled; makes no page
   Prints one line of JSON: {day, filled, missing, blocks, unmarked, out}. */
const fs = require('fs'), path = require('path'), http = require('http');
const arg = n => { const i = process.argv.indexOf('--' + n); return i < 0 ? '' : (process.argv[i + 1] || ''); }, has = n => process.argv.includes('--' + n);
const root = path.join(__dirname, '..');
function readSheet(f) { let t = fs.readFileSync(f, 'utf8').trim(), rows; try { rows = JSON.parse(t).values.map(r => r[0] || ''); } catch (e) { rows = t.split('\n'); } return JSON.parse(rows.filter(Boolean).map(r => r.replace(/^~/, '')).join('')); }
function report(o) {
  const j = o.j || {}, e = x => x == null || String(x).trim() === '', miss = [], tg = o.tg || [], un = tg.filter(x => !x.st).map(x => x.t);
  if (e(j.sc)) miss.push('score out of 10'); if (e(j.r1) && e(j.r2) && e(j.r3)) miss.push('three things recalled'); if (!j.md) miss.push('mood'); if (e(j.br)) miss.push('what broke focus'); if (e(j.df)) miss.push('one thing to do differently'); if (e(j.fi)) miss.push('first task tomorrow');
  return { day: o.k, filled: !e(j.sc) && !(e(j.r1) && e(j.r2) && e(j.r3)) && tg.some(x => x.st), missing: miss, blocks: tg.filter(x => x.st === 'D').length + ' of ' + tg.length, unmarked: un };
}
(async () => {
  const { chromium } = require('playwright'), slim = arg('slim-in') ? JSON.parse(fs.readFileSync(arg('slim-in'), 'utf8')) : null;
  const S = slim ? { cf: { tk: { k: slim.key, u: 1 } } } : readSheet(arg('sheet')), day = slim ? slim.k : arg('day');
  if (!/^\d{4}-\d\d-\d\d$/.test(day)) throw new Error('Give --day as YYYY-MM-DD');
  const state = Object.assign({ v: 1, b: {}, j: {}, wk: {}, mo: {}, sb: {}, bk: {}, tp: {}, cf: {}, pg: {} }, S);
  const srv = http.createServer((q, r) => { const f = path.normalize(path.join(root, decodeURIComponent(q.url.split('?')[0]))); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2' }[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0, '127.0.0.1');
  await new Promise(ok => srv.once('listening', ok));
  const b = await chromium.launch();
  try {
    const c = await b.newContext({ timezoneId: 'Asia/Kolkata', serviceWorkers: 'block' }), p = await c.newPage(), base = 'http://127.0.0.1:' + srv.address().port;
    await p.route('**/*', x => x.request().url().startsWith(base) || /^(data|blob):/.test(x.request().url()) ? x.continue() : x.abort());
    await p.addInitScript(s => { localStorage['step:v1'] = s; }, JSON.stringify(state));
    await p.goto(base + '/index.html'); await p.waitForFunction(() => window.ssPages && window.ssStep && window.ssStep.engine(), null, { timeout: 30000 });
    const o = slim || await p.evaluate(k => window.ssPages._day(k), day), out = report(o);
    if (arg('slim')) { const j = {}; Object.keys(o.j).forEach(k => { if (k !== 'u') j[k] = o.j[k]; }); fs.writeFileSync(arg('slim'), JSON.stringify({ k: o.k, j, tg: o.tg.map(x => ({ t: x.t, st: x.st })), h0: o.h0, key: ((state.cf || {}).tk || {}).k || '' })); }
    if (!has('check') && arg('out')) { const d = await p.evaluate(x => window.ssPages._jpg(x, 2.4), { k: o.k, j: o.j, tg: o.tg, h0: o.h0 }); fs.writeFileSync(arg('out'), Buffer.from(d.split(',')[1], 'base64')); out.out = arg('out'); }
    console.log(JSON.stringify(out));
  } finally { await b.close(); srv.close(); }
})().catch(e => { console.error('FAILED: ' + e.message); process.exit(1); });
