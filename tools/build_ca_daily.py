#!/usr/bin/env python3
"""Parse a monthly CA magazine text into cadaily/<month>.json (items, cards, quick updates, PYQs).
usage: build_ca_daily.py <magazine.txt> <key e.g. 2026-10> <label e.g. 'October 2026'>"""
import re, sys, json, os, html, math
from collections import Counter
src, key, label = sys.argv[1], sys.argv[2], sys.argv[3]
L = open(src, encoding='utf-8').read().split('\n')
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def n(s): return re.sub(r'[^a-z0-9]', '', s.lower())
# ---- TOC
toc = []; secs = {}
for i, l in enumerate(L[:260]):
    m = re.match(r'^(\d+(?:\.\d+){0,2})\.?\s+(.+?)\.{3,}', l)
    if m:
        num, t = m.group(1), m.group(2).strip()
        if '.' not in num: secs[num] = t
        else: toc.append([num, t])
    else:
        m = re.match(r'^(\d+(?:\.\d+){1,2})\.?\s+(.+?)\s*$', l)
        if m and i > 5 and not l.rstrip().endswith('.') and len(l) < 150 and 'Current Affairs' not in l:
            pass
# body start
bs = next(i for i, l in enumerate(L) if l.strip() == 'CURRENT AFFAIRS' and i > 120)
body = L[bs:]
JUNK = re.compile(r'^(CURRENT AFFAIRS|Current Affairs - \w+ 2026|\d{1,3})$')
body = [l for l in body if not JUNK.match(l.strip()) and l.strip()]
# ---- locate each toc entry
nb = [n(l) for l in body]
pos = []; cur = 0
parents = set()
for k, (num, t) in enumerate(toc):
    if k + 1 < len(toc) and toc[k + 1][0].startswith(num + '.'): parents.add(num)
for num, t in toc:
    if num in parents: continue
    target = n(t)[:60]; found = -1
    for i in range(cur, len(body)):
        acc = ''
        for k in range(0, 9):
            if i + k >= len(body): break
            acc += nb[i + k]
            if len(acc) >= len(target) and acc.startswith(target) or (acc == target):
                found = i; break
            if not target.startswith(acc[:len(target)]): break
        if found >= 0: break
    if found >= 0:
        pos.append((found, num, t)); cur = found + 1
    else:
        print('NOT FOUND', num, t, file=sys.stderr)
secname = lambda num: secs.get(num.split('.')[0], '')
STOPQ = re.compile(r'^(Quick Updates|Other Developments in the News)$')
def clean(s): return re.sub(r'\s+', ' ', s.replace('’', "'").replace('‘', "'")).strip()
def bullets(lines):
    """top-level bullets (● ) with continuation lines joined"""
    out = []; cur = None
    for l in lines:
        s = l.strip()
        if s.startswith('●'):
            if cur: out.append(cur)
            cur = s[1:].strip()
        elif s.startswith('○'):
            if cur is not None: cur += ' ‣ ' + s[1:].strip()
        elif cur is not None and not re.match(r'^(🎯|✍️|PYQ Connect|Context|Conclusion)', s):
            cur += ' ' + s
        elif re.match(r'^(🎯|✍️|PYQ Connect|Conclusion)', s):
            if cur: out.append(cur); cur = None
    if cur: out.append(cur)
    return [clean(b) for b in out]
items = []
for idx, (p, num, t) in enumerate(pos):
    end = pos[idx + 1][0] if idx + 1 < len(pos) else len(body)
    seg = body[p:end]
    # drop heading lines of the title itself (up to first non-title line)
    j = 0; acc = ''
    while j < len(seg) and len(n(acc)) < len(n(t)[:60]): acc += seg[j]; j += 1
    seg = seg[j:]
    seg = [l for l in seg if not STOPQ.match(l.strip())]
    txt = '\n'.join(seg)
    quick = num.split('.')[1] in () or bool(re.match(r'^\d+\.(\d+)\.\d+$', num)) and False
    # quick update: toc number has 3 parts and parent is "Quick Updates"
    parent = '.'.join(num.split('.')[:2])
    is_quick = num.count('.') == 2 and parent in parents and any(tt == 'Quick Updates' for nn, tt in toc if nn == parent)
    is_other = num.count('.') == 2 and not is_quick
    ctx = ''
    m = re.search(r'^Context\n(.*?)(?=\n[●○🎯✍]|\nAbout|\nWhy|\nKey|\nBackground|\n[A-Z][^\n]{3,60}\n●)', txt, re.S | re.M)
    if m: ctx = clean(m.group(1))
    bl = bullets(seg)
    pf = ''
    pm = re.search(r'🎯 Prelims Fodder(.*?)(?=PYQ Connect|$)', txt, re.S)
    prel = bullets(pm.group(1).split('\n')) if pm else []
    kw = ''
    km = re.search(r'Keywords?:\s*(.+?)(?=\n[●○🎯✍]|\nPYQ|\Z)', txt, re.S)
    if km: kw = clean(km.group(1))
    pyq = ''
    qm = re.search(r'PYQ Connect:?\s*(.*?)(?=\n(?:CURRENT AFFAIRS|●|🎯|✍️)|\Z)', txt, re.S)
    if qm: pyq = clean(qm.group(1))
    first = ''
    for b in bl:
        if len(b) > 40: first = b; break
    items.append(dict(id='%s-%s' % (key, num), num=num, sec=secname(num), title=clean(t), quick=bool(is_quick or is_other),
        ctx=ctx, bl=bl, prel=prel, kw=kw, pyq=pyq, first=first, raw=clean(txt)[:1800]))

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
# ---------------- stage 2: final JSON ----------------
def mcqs(p):
    out = []
    for m in re.finditer(r'\(a\)\s*(.+?)\s*\(b\)\s*(.+?)\s*\(c\)\s*(.+?)\s*\(d\)\s*(.+?)\s*(?:Answer:\s*\(?([a-dA-D])\)?)', p, re.S):
        pre = p[:m.start()]
        cut = max([x.end() for x in re.finditer(r'Answer:\s*\(?[a-dA-D]\)?|\((?:19|20)\d\d\)(?=\s+\d+\.\s)', pre)] or [0])
        q = re.sub(r'^\d+\.\s*', '', pre[cut:].strip()).lstrip(': ').strip()
        if re.search(r'\s2\.\s', q) and not re.search(r'(^|\s)1\.\s', q): continue
        if len(q) < 12: continue
        y2 = re.search(r'\(((?:19|20)\d\d)\)', m.group(0) + ' ' + q)
        out.append(dict(q=q, o=[m.group(k).strip() for k in (1, 2, 3, 4)], a='abcd'.index(m.group(5).lower()), y=(y2.group(1) if y2 else '')))
    return out
SECS = {'Polity & Governance': ('Polity', 'GS2', 'VH'), 'Environment': ('Environment', 'GS3', 'VH'), 'Economy': ('Economy', 'GS3', 'H'),
  'Geography and Disaster Management': ('Geography', 'GS1', 'H'), 'Art & Culture': ('Culture', 'GS1', 'H'), 'Science and Technology': ('S&T', 'GS3', 'H'),
  'International Relations': ('IR', 'GS2', 'M'), 'Society and Social Justice': ('Society', 'GS2', 'M'), 'Internal Security': ('Security', 'GS3', 'M'),
  'Ethics': ('Ethics', 'GS4', 'L'), 'Miscellaneous': ('Misc', 'GS1', 'L')}
PW = {'VH': 'VERY HIGH', 'H': 'HIGH', 'M': 'MEDIUM', 'L': 'LOW'}
RANK = {'VH': 0, 'H': 1, 'M': 2, 'L': 3}
# ---- notebook link index
SA = json.load(open(os.path.join(ROOT, 'search-all.json')))
SEC2NB = {'Polity & Governance': ['polity', 'polity-gs2', 'governance'], 'Economy': ['economy', 'gs3'], 'International Relations': ['international-relations', 'world-mapping'],
  'Society and Social Justice': ['social-justice-gs2', 'sociology', 'sociology2'], 'Environment': ['geography', 'gs3'], 'Geography and Disaster Management': ['geography', 'world-mapping'],
  'Science and Technology': [], 'Internal Security': ['gs3', 'governance'], 'Art & Culture': [], 'Ethics': [], 'Miscellaneous': []}
nbids = [x[0] for x in SA['nb']]
STOP = set('integrated indian national international session initiative framework scheme yojana exercise programme mission guidelines revised recommendations development authority centre system security 2026 2027 about the and for with that this from are was were has have had its their into than also under which such other more most any all can will not but may per new act state india indian union government'.split())
def toks(t): return [w for w in re.findall(r'[a-z0-9]{3,}', html.unescape(t).lower()) if w not in STOP]
chap = {}
for r in SA['r']:
    k = (r[0], r[1])
    c = chap.setdefault(k, dict(nb=r[0], n=r[1], title=r[2], rows=[], toks=Counter()))
    c['rows'].append(r); c['toks'].update(toks(r[2] + ' ' + r[3] + ' ' + r[5])); c.setdefault('head', set()).update(toks(r[2] + ' ' + r[3]))
df = Counter()
for c in chap.values():
    for w in c['toks']: df[w] += 1
N = len(chap)
RULES = [
 (r'electoral roll|election commission|independent institution|voter', [('Polity · Elections and Electoral Reforms', 'pol-ch24.html'), ('Polity · Election Commission', 'pol-ch30.html')]),
 (r'defection', [('Polity GS-2 · Anti-defection law', 'pg2-ch26.html'), ('Polity · Tenth Schedule', 'pol-ch04.html')]),
 (r'\bRTI\b|right to information', [('Polity · Right to Information Act', 'pol-ch56.html')]),
 (r'privilege', [('Polity GS-2 · Speaker, Privileges, Bicameralism', 'pg2-ch16.html')]),
 (r'data protection|DPDP|privacy', [('Polity GS-2 · Article 21: Privacy', 'pg2-ch09.html')]),
 (r'press council', [('Polity GS-2 · Media, Digital Regulation', 'pg2-ch07.html')]),
 (r'uniform civil code', [('Polity GS-2 · Directive Principles, UCC', 'pg2-ch12.html')]),
 (r'union territor|ladakh', [('Polity · Union Territories', 'pol-ch26.html')]),
 (r'citizenship|FRRO|foreigner', [('Polity · Citizenship', 'pol-ch29.html')]),
 (r'GST', [('Economy · Goods and Services Tax (GST)', 'eco-ch11.html'), ('Polity · GST Council', 'pol-ch34.html')]),
 (r'GVA|GDP|national income|value added', [('Economy · National Income Accounting', 'eco-ch05.html')]),
 (r'\bCRR\b|\bSLR\b|\brepo\b|monetary|liquidity', [('Economy · Money and Monetary Policy', 'eco-ch08.html')]),
 (r'inflation|\bCPI\b|\bWPI\b', [('Economy · Inflation', 'eco-ch06.html')]),
 (r'bank|NBFC|\bNPA', [('Economy · Banking and NBFCs', 'eco-ch07.html')]),
 (r'budget|fiscal', [('Economy · Government Budget and Fiscal Policy', 'eco-ch12.html')]),
 (r'BIMSTEC|neighbour|SAARC|Bangladesh|Nepal|Sri Lanka|Bhutan|Maldives', [('International Relations · India and its Neighbourhood', 'ir-ch03.html')]),
 (r'gig|unorganised|social security|social assistance|NSAP', [('Social Justice GS-2 notebook', 'sj-home.html')]),
]
def link_for(it):
    for rx, ls in RULES:
        if re.search(rx, it['title'], re.I): return [[a, b, 'closest'] for a, b in ls]
    if it['sec'] == 'Environment': return [['Current Affairs · Environment notebook (Aug–Sep)', 'ca-ch03.html', 'closest']]
    return []
cur = {}
cp = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ca_curated_%s.json' % key)
if os.path.exists(cp): cur = json.load(open(cp))
cnum = lambda s: (re.search(r'· (\d+(?:\.\d+)*) ', s) or [0, ''])[1]
cit = {cnum(x['src']): x for x in cur.get('ITEMS', [])}
ccard = {}
for c in cur.get('CARDS', []): ccard.setdefault(c['s'], []).append(c)
cqs = {}
for q in cur.get('QS', []): cqs.setdefault(q['src'].split(' ')[0], []).append(q)
def short(t, n): t = t.strip(); return t if len(t) <= n else t[:n].rsplit(' ', 1)[0] + '…'
def lab(b):
    m = re.match(r'^([^:‣]{3,55}):\s+(.{25,})$', b)
    if not m or b.startswith('E.g'): return None
    l = m.group(1).strip()
    if len(l.split()) > 6 or re.search(r'\b(it|also|that|which|is|are|was|were|has|have|will|would|can|may|this|these|those)\b', l, re.I) and len(l.split()) > 3: return None
    if not l[0].isupper() and not l[0].isdigit(): return None
    return (l, m.group(2).strip())
out_items, out_cards, out_qs = [], [], []
for it in items:
    subj, gs, pri = SECS.get(it['sec'], ('Misc', 'GS1', 'L'))
    pq = mcqs(it['pyq']); has_pq = bool(it['pyq']); has_pf = bool(it['prel'])
    why = '%s is %s in your PYQ sheet.' % (subj, PW[pri])
    if has_pq: why += ' A PYQ is linked to this topic in the magazine.'
    elif has_pf: why += ' The magazine marks it as Prelims fodder.'
    if pri in ('M', 'L') and has_pq: pri = 'H' if pri == 'M' else 'M'
    news = it['ctx'] or it['first']
    labs = [x for x in (lab(b) for b in it['bl']) if x]
    know = [('%s: %s' % x) for x in labs[:5]] or [short(b, 220) for b in it['bl'][:4]]
    know = [short(k, 230) for k in know]
    node = dict(i=it['id'], n=it['num'], sub=subj, gs=gs, p=pri, w=why, t=it['title'], q=int(it['quick']), nw=short(news, 260), k=know,
        kw=[k.strip() for k in re.split(r',\s*', it['kw'])[:8]] if it['kw'] else [], pf=[short(b, 160) for b in it['prel'][:3]], src='%s · %s %s' % (label, it['num'], it['title']))
    c = cit.get(it['num'])
    if c:
        node.update(gs=c['gs'], p={'high': 'H', 'med': 'M'}.get(c['pri'], pri), w=c['why'], t=c['title'], nw=c['news'], k=c['know'], mn=c['mn'], mm=c['mains'], l=[[a, b] for a, b in c['link']], cur=1)
    else:
        node['l'] = link_for(it)
    out_items.append(node)
    # cards
    if c: 
        for x in ccard.get(it['num'], []): out_cards.append(dict(i=it['id'], f=x['q'], b=x['a'], c=int(bool(x.get('cloze')))))
    else:
        cc = labs[:3] + [x for x in (lab(b) for b in it['prel']) if x][:1]
        if it['quick'] and not cc and news: out_cards.append(dict(i=it['id'], f='What was the news: %s?' % it['title'], b=short(news, 260), c=0))
        for lb, tx in cc[:4]: out_cards.append(dict(i=it['id'], f='%s: %s?' % (it['title'], lb), b=short(tx, 260), c=0))
    # quiz
    if c:
        for q in cqs.get(it['num'], []): out_qs.append(dict(i=it['id'], t=subj, q=q['stem'], st=q['st'], o=q['o'], a=q['a'], e=q['e'], y=(re.search(r'PYQ (\d{4})', q['src']) or [0, ''])[1]))
    for q in pq:
        out_qs.append(dict(i=it['id'], t=subj, q=q['q'], st=[], o=q['o'], a=q['a'], e='From the magazine PYQ Connect. Revisit: %s.' % it['title'], y=q['y']))
# queue: priority, then round-robin across subjects so no day is one subject
def queue(its):
    g = {}
    for x in its: g.setdefault((RANK[x['p']], x['sub']), []).append(x['i'])
    out = []
    for rk in range(4):
        subs = [v for (r_, s_), v in sorted(g.items()) if r_ == rk]
        while any(subs):
            for v in subs:
                if v: out.append(v.pop(0))
    return out
core = [x for x in out_items if not x['q']]; rapid = [x for x in out_items if x['q']]
res = dict(key=key, label=label, term=cur.get('TERM'), kwset=cur.get('KW'), items=out_items, cards=out_cards, qs=out_qs, qc=queue(core), qr=queue(rapid))
os.makedirs(os.path.join(ROOT, 'cadaily'), exist_ok=True)
json.dump(res, open(os.path.join(ROOT, 'cadaily', key + '.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(out_items), 'items', len(out_cards), 'cards', len(out_qs), 'mcqs', 'linked', sum(1 for x in out_items if x.get('l')), 'curated', sum(1 for x in out_items if x.get('cur')))
