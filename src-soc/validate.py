# usage: python3 validate.py ch/ch02.py   -> structural checks for one chapter
import sys, os, re, importlib.util
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H)
f = os.path.abspath(sys.argv[1]); sp = importlib.util.spec_from_file_location('c', f); m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m); c = m.chapter
bad = []
def chk(x, msg):
    if not x: bad.append(msg)
for k in ['id','title','pages','priority','pyqs','prelims_pyqs','lens','simple','terms','remember','notes','visuals','recall','recall_at','traps','quiz','pyq']:
    chk(k in c, 'missing key ' + k)
heads = []; anchors = []
for n in c['notes']:
    if isinstance(n, str): anchors.append(n)
    else:
        chk(len(n) == 1 and list(n)[0] in ('h','tbl','alert','ca','fig'), 'unknown note item %s' % list(n))
        if 'h' in n: heads.append(n['h']); anchors.append(n['h'])
        if 'tbl' in n:
            t = n['tbl']; anchors.append(t['head'][0])
            chk(all(len(r) == len(t['head']) for r in t['rows']), 'row width mismatch in table %s' % t['head'])
        if 'fig' in n: chk(os.path.exists(os.path.join(H, n['fig']['img'])), 'missing image ' + n['fig']['img'])
chk(c['notes'] and 'h' in c['notes'][0], 'first note must be a heading (Mains radar)')
for v in c['visuals']:
    chk(v['type'] == 'mnemonic', 'only mnemonic visuals')
    w = re.sub('[^A-Za-z]', '', v['word']).upper()
    chk(w == ''.join(l for l, _ in v['letters']).upper(), 'mnemonic %s letters do not spell it' % v['word'])
    for l, t in v['letters']:
        chk(re.search(r'(?<![A-Za-z])' + l, t, re.I), 'mnemonic %s: no word starting %s in "%s"' % (v['word'], l, t))
    chk(any(v['after'] in a for a in anchors), 'mnemonic %s anchor not found: %s' % (v['word'], v['after']))
used = []
for k, ix in c['recall_at'].items():
    chk(any(k.lower() in h.lower() for h in heads), 'recall_at key matches no heading: ' + k); used += ix
chk(all(0 <= i < len(c['recall']) for i in used), 'recall_at index out of range')
for q in c['quiz']: chk(len(q['o']) == 4 and 0 <= q['a'] < 4, 'quiz options/answer: ' + q['q'])
for n in c['notes']:
    for t in re.findall(r'\[\[([^\[\]\x27\x22][^\[\]]*?)\]\]', str(n)): chk(t.startswith('PYQ '), 'pill must start with "PYQ ": ' + t)
chk('​' not in str(c), 'zero-width space present')
print('notes', len(c['notes']), 'headings', len(heads), 'recall', len(c['recall']), 'mnemonics', len(c['visuals']))
print('OK' if not bad else 'PROBLEMS:\n- ' + '\n- '.join(bad))
