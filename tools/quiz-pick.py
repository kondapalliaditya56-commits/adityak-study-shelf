#!/usr/bin/env python3
"""Lists past UPSC Prelims questions on a topic for the daily Telegram quiz.
  python3 tools/quiz-pick.py --subjects                      subjects and themes
  python3 tools/quiz-pick.py "Economy" "inflation|WPI|CPI"   questions of a subject whose text, theme or topic matches
  add --skip id1,id2 to leave out questions already sent, --n 20 for more
fit=poll: the question fits in one Telegram poll (300 characters, options 100). fit=split: send the question as a message first."""
import json, os, re, sys, collections
Q = json.load(open(os.path.join(os.path.dirname(__file__), '..', 'pyqdata', 'prelims.json')))
a = sys.argv[1:]
if '--subjects' in a:
    d = collections.defaultdict(collections.Counter)
    for q in Q: d[q['sb']][q['th']] += 1
    for s in sorted(d): print(s, '|', '; '.join(f'{t} {n}' for t, n in d[s].most_common()))
    sys.exit()
def opt(k, v):
    return a[a.index(k) + 1] if k in a else v
skip, n = set(opt('--skip', '').split(',')), int(opt('--n', '12'))
sub, pat = a[0].lower(), re.compile(a[1] if len(a) > 1 and not a[1].startswith('--') else '.', re.I)
r = []
for q in Q:
    if sub not in q['sb'].lower() or q['id'] in skip or len(q.get('o') or []) < 2 or q.get('a') is None: continue
    head, body = ' '.join([q.get('th', ''), q.get('mt', '')]), q['t'] + ' ' + ' '.join(map(str, q['o']))
    s = 2 * bool(pat.search(head)) + bool(pat.search(body))
    if s: r.append((-s, -q['y'], q))
r.sort(key=lambda x: x[:2])
for _, _, q in r[:n]:
    print(json.dumps({'id': q['id'], 'year': q['y'], 'topic': q['mt'], 'fit': 'poll' if len(q['t']) <= 285 and all(len(str(o)) <= 100 for o in q['o']) else 'split', 'q': q['t'], 'options': q['o'], 'answer_index': q['a'], 'why': q.get('w', '')}, ensure_ascii=False))
