#!/usr/bin/env python3
"""Build schemes/schemes.json from tools/schemes_src/b*.py (+ magazine matches from cadaily/*.json)."""
import os, re, json, glob, random, importlib.util
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
S = []
for f in sorted(glob.glob(os.path.join(ROOT, 'tools', 'schemes_src', 'b*.py'))):
    sp = importlib.util.spec_from_file_location('b', f); m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m); S += m.S
ids = [s['id'] for s in S]; assert len(ids) == len(set(ids)), 'duplicate ids'
names = {s['n']: s['id'] for s in S}
# magazine matches
mags = []
for f in sorted(glob.glob(os.path.join(ROOT, 'cadaily', '2026-*.json')), reverse=True):
    d = json.load(open(f))
    for x in d['items']: mags.append((d['label'], x))
for s in S:
    rec = []
    rx = re.compile(r'\b(?:' + s['rx'] + r')\b', re.I)
    for lab, x in mags:
        if rx.search(x['t']):
            rec.append(dict(m=lab, t=x['t'], s=x['nw'][:220], i=x['i']))
    s['rec'] = rec[:4]
    del s['rx']
    def rid(r):
        rl = r.lower()
        for q in S:
            if q['id'] != s['id'] and (rl == q['n'].lower() or rl in q['n'].lower() or q['n'].lower() in rl or rl in q['a'].lower().split(', ')): return q['id']
        return None
    s['rel'] = [[r, rid(r)] for r in s.get('rel', [])]
    for k in ('mn',):
        s[k]['w'] = [str(x) for x in s[k]['w']]
# cards + quiz
cards, qs = [], []
def pool(key, s, n=3):
    c = [q for q in S if q['id'] != s['id'] and q[key] != s[key]]
    random.Random(s['id']).shuffle(c); out = []
    for q in c:
        if q[key] not in [o for o in out]: out.append(q[key])
        if len(out) == n: break
    return out
for s in S:
    n = s['n']; i = s['id']
    cards.append(dict(i=i, f='%s: in one line, what is it?' % n, b=s['w']))
    cards.append(dict(i=i, f='%s: which ministry runs it?' % n, b=s['m']))
    cards.append(dict(i=i, f='%s: when and how was it launched?' % n, b='%s. %s' % (s['y'], s['ty'])))
    for a, b in s['d'][:4]: cards.append(dict(i=i, f='%s: %s?' % (n, a), b=b))
    cards.append(dict(i=i, f='Memory hook for %s' % n, b='%s: %s' % (' · '.join(s['mn']['w']), s['mn']['note'])))
    for t in s['tr'][:2]: cards.append(dict(i=i, f='Prelims trap on %s?' % n, b=t))
    # quizzes
    o = pool('m', s) + [s['m']]; random.Random(i + 'm').shuffle(o)
    qs.append(dict(i=i, q='Which ministry is the nodal ministry for %s?' % n, o=o, a=o.index(s['m']), e='%s is run by %s.' % (n, s['m'])))
    yrs = sorted(set(q['y'] for q in S if q['y'] != s['y'])); random.Random(i + 'y').shuffle(yrs); o = yrs[:3] + [s['y']]; random.Random(i + 'z').shuffle(o)
    qs.append(dict(i=i, q='In which year was %s launched or approved?' % n, o=o, a=o.index(s['y']), e='%s: %s (%s).' % (n, s['y'], s['ty'])))
    sib = [q['n'] for q in S if q['c'] == s['c'] and q['id'] != s['id']]; random.Random(i + 's').shuffle(sib)
    oth = [q['n'] for q in S if q['c'] != s['c']]; random.Random(i + 'o').shuffle(oth)
    o = (sib + oth)[:3] + [n]; random.Random(i + 'q').shuffle(o)
    qs.append(dict(i=i, q='Which scheme is this? “%s”' % s['w'], o=o, a=o.index(n), e='%s. Ministry: %s.' % (n, s['m'])))
# queue: tier A first then B; round-robin categories within a tier
cats = {}
for s in S: cats.setdefault((s['t'], s['c']), []).append(s['id'])
queue = []
for t in 'AB':
    groups = [v for (tt, c), v in sorted(cats.items()) if tt == t]
    while any(groups):
        for g in groups:
            if g: queue.append(g.pop(0))
out = dict(schemes=S, cards=cards, qs=qs, queue=queue, cats=sorted(set(s['c'] for s in S)))
os.makedirs(os.path.join(ROOT, 'schemes'), exist_ok=True)
json.dump(out, open(os.path.join(ROOT, 'schemes', 'schemes.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(S), 'schemes,', len(cards), 'cards,', len(qs), 'mcqs;', sum(1 for s in S if s['rec']), 'with magazine news;', sum(1 for s in S if s['t'] == 'A'), 'tier A')
for s in S:
    pass
