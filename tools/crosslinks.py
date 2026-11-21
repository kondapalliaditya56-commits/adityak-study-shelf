#!/usr/bin/env python3
"""Cross-links between Polity Foundation (pol-) and GS-2 notebooks (pg2-, gov-, sj-) on the Study Shelf.
data/crosslinks.json = {"sections": {"pol-chNN.html#id": [{"to": "pg2-chNN.html#id", "label": "..."}]}, "chapters": {"pol-chNN.html": [{"to": "pg2-chNN.html", "label": "..."}]}}
Reverse links (GS-2 -> Foundation) are generated automatically. Idempotent (markers <!--xl-->...<!--/xl-->); rerun after any notebook rebuild."""
import os, re, json, html, glob
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = json.load(open(os.path.join(R, 'data/crosslinks.json'), encoding='utf8'))
BOOK = {'pol': 'Polity Foundation', 'pg2': 'GS-2 Polity', 'gov': 'GS-2 Governance', 'sj': 'GS-2 Social Justice'}
CSS = ('<style id="xlcss">.xl{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:4px 0 12px;font:600 13px/1.35 var(--sans,system-ui,sans-serif)}'
       '.xl .xlh{color:var(--muted,#5D6A68);font-weight:700;font-size:11.5px;letter-spacing:.05em;text-transform:uppercase}'
       '.xl a{display:inline-flex;gap:6px;align-items:baseline;text-decoration:none;border:1px solid var(--line,#DAD6C8);background:var(--surface,#fff);color:var(--acc,#0E6B5C);border-radius:99px;padding:4px 11px;max-width:100%}'
       '.xl a:hover{border-color:var(--acc,#0E6B5C)}.xl a small{color:var(--muted,#5D6A68);font-weight:500}'
       '.xl.top{border:1px dashed var(--acc,#0E6B5C);border-radius:12px;padding:8px 10px;background:var(--acc-soft,#DDF0EA)}'
       '@media print{.xl{display:none}}</style>')
def meta():
    T = {}
    for f in glob.glob(os.path.join(R, '*-ch*.html')):
        b = os.path.basename(f); pre = b.split('-ch')[0]
        if pre not in BOOK: continue
        s = open(f, encoding='utf8').read()
        t = html.unescape(re.search(r'<title>([^<]*)', s).group(1))
        T[b] = t
        for m in re.finditer(r'<h2 id="([^"]+)"[^>]*>(.*?)</h2>', s, re.S):
            T[b + '#' + m.group(1)] = re.sub(r'\s*#\s*$', '', html.unescape(re.sub(r'<[^>]+>', '', m.group(2)))).strip()
    return T
T = meta()
def short(t, n=60): return t if len(t) <= n else t[:n - 1].rsplit(' ', 1)[0] + '…'
sec, chap = {}, {}
for src, ls in D['sections'].items():
    for l in ls:
        if l['to'] not in T or src not in T: continue
        sec.setdefault(src, []).append((l['to'], l.get('label', '')))
        sec.setdefault(l['to'], []).append((src, 'Foundation: ' + l.get('label', '')))
for src, ls in D['chapters'].items():
    for l in ls:
        if l['to'] not in T or src not in T: continue
        chap.setdefault(src, []).append((l['to'], l.get('label', '')))
        chap.setdefault(l['to'], []).append((src, ''))
# reverse section links: keep at most 4 per GS-2 section, dedupe
for k in list(sec):
    seen = set(); out = []
    for to, lab in sec[k]:
        if to in seen: continue
        seen.add(to); out.append((to, lab))
    sec[k] = out[:4]
for k in list(chap):
    seen = set(); chap[k] = [x for x in chap[k] if not (x[0] in seen or seen.add(x[0]))][:6]
def chip(to, lab):
    page = to.split('#')[0]; pre = page.split('-ch')[0]
    chn = re.search(r'-ch(\d+)', page).group(1).lstrip('0') or '0'
    sect = T.get(to, '') if '#' in to else ''
    txt = '%s Ch %s' % (BOOK[pre], chn) + (' · ' + html.escape(short(sect)) if sect else ' · ' + html.escape(short(re.sub(r'^Ch \d+\s*·\s*', '', T[page]), 56)))
    tip = html.escape(lab, quote=True)
    return '<a href="%s" title="%s">%s</a>' % (to, tip, txt)
pages = sorted({k.split('#')[0] for k in list(sec) + list(chap)})
n = 0
for page in pages:
    p = os.path.join(R, page); s = open(p, encoding='utf8').read()
    s = re.sub(r'<!--xl-->.*?<!--/xl-->', '', s, flags=re.S)
    s = re.sub(r'<style id="xlcss">.*?</style>', '', s, flags=re.S)
    s = s.replace('</head>', CSS + '</head>', 1)
    other = 'GS-2' if page.startswith('pol-') else 'Polity Foundation'
    if chap.get(page):
        bar = '<!--xl--><div class="xl top"><span class="xlh">🔗 Same topic in %s</span>%s</div><!--/xl-->' % (other, ''.join(chip(t, l) for t, l in chap[page]))
        m = re.search(r'<section class="mapblock">|<h2 id=', s)
        if m: s = s[:m.start()] + bar + s[m.start():]
    def rep(m):
        key = page + '#' + m.group(1)
        if key not in sec: return m.group(0)
        return m.group(0) + '<!--xl--><div class="xl"><span class="xlh">🔗 Also in %s</span>%s</div><!--/xl-->' % (other, ''.join(chip(t, l) for t, l in sec[key]))
    s = re.sub(r'<h2 id="([^"]+)"[^>]*>.*?</h2>', rep, s, flags=re.S)
    open(p, 'w', encoding='utf8').write(s); n += 1
print('pages updated:', n, '| section link sets:', len(sec), '| chapter bars:', len(chap))
