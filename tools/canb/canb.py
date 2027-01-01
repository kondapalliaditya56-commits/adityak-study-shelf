#!/usr/bin/env python3
"""Current Affairs Notebook: add a monthly magazine and rebuild every link (notes <-> PYQs <-> chapters).
Read tools/canb/README.md first. All state is in the deployed files: cadata/ca.json, cadata/notes.bin (encrypted), pyqdata/*.json.
  canb.py status
  canb.py draft   WORK MONTH magazine.txt     magazine text -> WORK/items.json + WORK/items.txt
  canb.py themes  [Subject]                   numbered themes and existing micro-themes
  canb.py qcheck  WORK MONTH                  check WORK/q.txt (format, coverage, key words against the note)
  canb.py cand    WORK MONTH                  WORK/cand.txt: PYQs and chapter sections to choose from
  canb.py build   WORK MONTH                  merge, encrypt, rebuild links and pages, bump sw.js, write WORK/artifacts/
  canb.py build   WORK                        rebuild links and pages only
  canb.py check                               every link and count in the deployed files
MONTH is '12' for December 2026 and YYMM from 2027 on ('2701' = January 2027). The reading code comes from env CANB_KEY."""
import sys, os, re, json, gzip, math, glob, hashlib, html, unicodedata
from collections import Counter, defaultdict
HERE = os.path.dirname(os.path.abspath(__file__)); R = os.path.dirname(os.path.dirname(HERE)) + '/'
J = lambda f: json.load(open(f, encoding='utf8'))
def W(f, x, **k): open(f, 'w', encoding='utf8').write(json.dumps(x, ensure_ascii=False, separators=(',', ':'), **k))
slug = lambda s: re.sub(r'[^A-Za-z0-9]', '-', s)
SUB = {'Polity': 'Polity and Governance', 'Economy': 'Economy', 'IR': 'International Relations', 'Environment': 'Environment', 'Science': 'Science and Technology', 'Geography': 'Geography and Disasters', 'Society': 'Society and Social Justice', 'Security': 'Internal Security', 'Art': 'Art, Culture and History', 'Ethics': 'Ethics', 'Misc': 'Awards, Sports and Others'}
MONTHS = 'January February March April May June July August September October November December'.split()
mlab = lambda m: MONTHS[int(m[-2:]) - 1] + ' ' + ('20' + m[:2] if len(m) > 2 else '2026')
BANK = {'p': 'prelims', 'm': 'mains', 's': 'sociology'}

# ---------- encrypted notes ----------
def key(salt):
    from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
    from cryptography.hazmat.primitives import hashes
    c = re.sub(r'[^A-Z0-9]', '', os.environ.get('CANB_KEY', '').upper())
    if not c: sys.exit('Set CANB_KEY to the reading code (project doc claude/ca-automation.md).')
    return PBKDF2HMAC(hashes.SHA256(), 32, salt, 250000).derive(c.encode())
def notes_load():
    from cryptography.hazmat.primitives.ciphers.aead import AESGCM
    b = open(R + 'cadata/notes.bin', 'rb').read()
    return json.loads(gzip.decompress(AESGCM(key(b[:16])).decrypt(b[16:28], b[28:], None)))
def notes_save(n):
    from cryptography.hazmat.primitives.ciphers.aead import AESGCM
    s, iv = os.urandom(16), os.urandom(12)
    open(R + 'cadata/notes.bin', 'wb').write(s + iv + AESGCM(key(s)).encrypt(iv, gzip.compress(json.dumps(n, ensure_ascii=False, separators=(',', ':')).encode(), 9), None))

# ---------- magazine text -> items ----------
nz = lambda t: re.sub(r'[^a-z0-9]', '', t.lower())
def toc(L):
    out = []; pend = ''
    for l in L[:700]:
        s = (pend + ' ' + l).strip() if pend else l.strip(); g = re.match(r'^(\d+(?:\.\d+){0,2})\.?\s+(.+?)\s*\.{3,}\s*\d+$', s)
        if g: out.append((g[1], g[2].strip())); pend = ''
        elif re.match(r'^\d+(\.\d+){1,2}\.?\s+\S', l.strip()) and '...' not in l: pend = l.strip()
        elif pend and len(pend) < 220 and not re.match(r'CURRENT|Current Aff|\d+$', l.strip()): pend = s
        else: pend = ''
    T = []
    for a, b in out:
        g = re.match(r'^(.*?)\.? ?(?:\d{2} )?(\d+\.\d+\.\d+) ([A-Z].*)$', b)
        if g and g[2].split('.')[0] == a.split('.')[0]: T += [(a, re.sub(r'\s*\d{2}$', '', g[1])), (g[2], g[3])]
        else: T.append((a, b))
    return T
def parse(text, AN):
    L = [unicodedata.normalize('NFKC', l) if re.search('[\U0001d400-\U0001d7ff]', l) else l for l in text.split('\n')]; T = toc(L)
    if len(T) < 20: sys.exit(f'Only {len(T)} contents lines found. This magazine has another layout: write WORK/items.json by hand or with a small script (see README).')
    te = max(i for i, l in enumerate(L[:700]) if re.search(r'\.{5,}\s*\d+( \d+\.\d+.*)?$', l)); B = []
    for l in L[te + 1:]:
        s = l.strip().replace('\u200b', '')
        if s and not re.match(r'^(CURRENT AFFAIRS|Current Affairs - \w+( 20\d\d)?|\d{1,3}|\[This note.*)$', s): B.append(s)
    nb = [nz(re.sub(r'^\d+(\.\d+){1,2}\s+|^\d+\.\s+(?=[A-Z])', '', x)) for x in B]
    par = {a for a, _ in T for c, _ in T if c.startswith(a + '.')}; pos = []; cur = 0; miss = []
    def find(t, a0, b0):
        n = nz(t); tg = n[:70]
        for i in range(a0, b0):
            acc = ''
            for k in range(9):
                if i + k >= len(B): break
                acc += nb[i + k]
                if acc == n or (len(acc) >= len(tg) and acc.startswith(tg) and len(acc) < len(n) + 4): return i, k + 1
                if not tg.startswith(acc[:len(tg)]): break
    def find2(t, a0, b0):
        tg = nz(t)
        for i in range(a0, b0):
            if len(tg) > 4 and nb[i].startswith(tg) and not B[i].startswith('●') and len(nb[i]) > len(tg):
                x = re.sub(r'^\d+(\.\d+){1,2}\s+', '', B[i]); c = 0
                while nz(x[:c]) != tg and c < len(x): c += 1
                r = x[c:].lstrip(' ).’\'')
                if r[:1].isupper() or r[:1] in '●“"': return i, 0, r
    for a, t in T:
        if a in AN: i = next(i for i in range(cur, len(B)) if B[i].startswith(AN[a])); pos.append((i, 0, a, t)); cur = i + 1; continue
        w = min(len(B), cur + 900) if '.' in a else len(B); r = find(t, cur, w); r2 = find2(t, cur, w)
        if r2 and (not r or r2[0] < r[0]): B[r2[0]] = r2[2]; nb[r2[0]] = nz(r2[2]); pos.append((r2[0], 0, a, t)); cur = r2[0] + 1
        elif r: pos.append((r[0], r[1], a, t)); cur = r[0] + r[1]
        else: miss.append((a, t))
    sec = {a: t for a, t in T if '.' not in a}
    return [dict(a=a, t=t, sec=sec.get(a.split('.')[0], ''), leaf=a not in par, seg=B[p + k:pos[j + 1][0] if j + 1 < len(pos) else len(B)]) for j, (p, k, a, t) in enumerate(pos)], miss
PL = r'(Concerns?|Challenges|Way Forward|Opportunities|Limitations|Risks|Disadvantages|Criticisms?|Issues)'
H0 = re.compile(r'^(Context|Conclusion|Way [Ff]orward.*|🎯.*|✍️.*|Prelims Fodder.*|Mains Fodder.*|About\b.*|Key (Highlights|Features|Findings|Provisions|Facts|Points).*|Significance.*|Background.*|Assessment.*)$')
def blocks(S):
    """lines -> [type, text]; h heading, 1 2 3 bullet levels, p paragraph, q past UPSC question"""
    B=[]
    pq=False
    for i,l in enumerate(S):
        nx=S[i+1] if i+1<len(S) else ''
        if re.match(r'^PYQ Connect',l): pq=True;B.append(['q',re.sub(r'^PYQ Connect\s*:?\s*','',l)]);continue
        if re.match(r'^(Other [Dd]evelopments? in (the )?[Nn]ews|Quick [Uu]pdates?|Miscellaneous|Species in [Nn]ews|Places in [Nn]ews)$',l): pq=False;continue
        if pq:
            if re.match(r'^(Connect(ing|ed) News|Related News|Related Development|Do you know|Note:)',l): pq=False
            elif l[0] in '●○' : pq=False
            else: B[-1][1]+='\n'+l;continue
        c=l[0]
        if c in '●○■▪•':
            B.append([{'●':'1','•':'1','○':'2'}.get(c,'3'),l[1:].strip()]);continue
        p=B[-1] if B else None
        pe=(not p) or p[0]=='h' or (bool(re.search(r'[.!?;:”"]$',p[1])) and not re.search(r'(\b[A-Z]\.|\bvs?\.|\bNo\.|\bDr\.|\bMr\.|\bRs\.|\betc\.,|\bi\.e\.|[Ee]\.g\.|\bSt\.|\bJustice)$',p[1]) and not (p[1].endswith(':') and p[0] in '123'))
        prs=S[i-1] if i else ''
        if re.search(r'(Prelims|Mains) Fodder',l): B.append(['h','Prelims and mains points' if 'Mains' in l and 'Prelims' in l else re.sub(r'[🎯✍️]','',l).strip()]);continue
        if H0.match(l) and len(l)<110 and not l.endswith('.') and (pe or len(prs)<50 or nx[:1] in '●' or l in('Context','Conclusion')): B.append(['h',l]);continue
        if nx[:1]=='●' and len(l)<115 and (c.isupper() or c.isdigit()) and not l.endswith('.') and (pe or len(prs)<48 or (p and p[0]=='p' and (len(prs)<72 or '\n' in p[1]) and len(l)<70)):
            B.append(['h',l]);continue
        if p and p[0]!='h' and (not pe or c.islower()): 
            p[1]+=('\n' if p[0]=='p' and (len(prs)<72 or '\n' in p[1]) and not c.islower() else '' if p[1].endswith('-') else ' ')+l;continue
        if pe and len(l)<75 and c.isupper() and not re.search(r'[.,;]$',l) and not re.match(r'^(E\.g|Note)',l) and nx and nx[0].isupper() and p and p[0]!='h': B.append(['h',l]);continue
        if p and p[0]=='p' : p[1]+='\n'+l
        else: B.append(['p',l])
    C=[]
    for b in B:
        if b[0] in('p','h') and re.search(r'\s●\s*\S',b[1]):
            x=re.split(r'\s*●\s*',b[1]);C.append([b[0],x[0]]);C+=[['1',z] for z in x[1:] if z]
        elif b[0]=='1' and ' ● ' in b[1]: C+=[['1',z] for z in b[1].split(' ● ') if z]
        else: C.append(b)
    B=[b for b in C if b[1].strip()]
    for b in B:
        if b[0]=='h':
            g=re.match(r'^(.*?\b(?:Significance|Benefits|Importance|Opportunities|Advantages|Strengths|Positives|Arguments in [Ff]avour|Challenges|Concerns|Issues|Need|Impacts?|Causes)[^A-Z]*?) ('+PL[1:-1]+r')\b(.*)$',b[1])
            if g and len(b[1])<70 and ' and ' not in g[1][-5:] and '&' not in b[1]: b[1]=f'{g[1]}  |  {g[2]}{g[3]}'
    return B
def draft(WK, m, src):
    opt = lambda f: J(f'{WK}/{f}') if os.path.exists(f'{WK}/{f}') else {}
    it, miss = parse(open(src, encoding='utf8').read(), opt('anchors.json')); SP = opt('splits.json'); out = []
    for x in it:
        S = x['seg']
        if x['a'] in SP:
            C = SP[x['a']]
            for i, (s, t, d) in enumerate(C):
                e = C[i + 1][0] if i + 1 < len(C) else len(S)
                if t: out.append(dict(x, a=f"{x['a']}.{i + 1}", t=t, seg=S[s + d:e], leaf=True))
        elif x['leaf'] or len(S) >= 14: out.append(x)
    seen = set(); rv = []
    for y in out:
        c = y['sec']; y['s'] = next((v for k, v in (('Polity', 'Polity'), ('International R', 'IR'), ('Society', 'Society'), ('Social', 'Society'), ('Science', 'Science'), ('Geography', 'Geography'), ('Security', 'Security'), ('Econom', 'Economy'), ('Environment', 'Environment'), ('Ethics', 'Ethics'), ('Art', 'Art'), ('Misc', 'Misc')) if k in c), 'Misc')
        y['id'] = m + '-' + y['a']
        while y['id'] in seen: y['id'] += 'b'
        seen.add(y['id']); y['m'] = m; y['t'] = y['t'].strip().rstrip('.'); y['b'] = blocks(y['seg'])
        fl = [w for w, k in (('EMPTY', not y['b']), ('LONG: several notes inside? use splits.json', len(y['seg']) > 230), ('PARENT WITH TEXT: split or drop', not y['leaf']), ('ROUND-UP: split into single notes with splits.json', re.search(r'in [Nn]ews|[Uu]pdates|Developments', y['t']))) if k]
        rv.append(f"## {y['id']} [{y['s']}] {y['t']}" + (f"  <<< {'; '.join(fl)}" if fl else '') + '\n' + ('\n'.join(f'{i}: {l[:110]}' for i, l in enumerate(y['seg'])) if fl else ' | '.join(b[1].replace('\n', ' ')[:160] for b in y['b'])[:900]))
    W(f'{WK}/items.json', [{k: v for k, v in y.items() if k not in ('seg', 'leaf', 'sec')} for y in out]); open(f'{WK}/items.txt', 'w').write('\n\n'.join(rv))
    print(len(out), 'notes', dict(Counter(y['s'] for y in out)), '\nNOT FOUND (add the first words of their text line to anchors.json {"1.2":"first words"}):', miss)

# ---------- questions ----------
H = lambda s: int(hashlib.md5(s.encode()).hexdigest(), 16)
NO = re.compile(r'\b(the same|this|these|those|also|then|that is|such)\b', re.I)
def qlines(WK):
    X = {}
    for l in open(f'{WK}/q.txt', encoding='utf8'):
        l = l.rstrip('\n')
        if not l.strip() or l[0] == '#': continue
        r = l.split('|'); assert len(r) in (3, 7), f'need 3 or 7 fields: {l[:90]}'; assert r[0] not in X, 'twice: ' + r[0]; X[r[0]] = r
    return X
def theme(T, r):
    s, n = r[1].split('/'); return next(k for k, v in T.items() if k.startswith(SUB[s] + '|') and v['i'] == int(n))
def mkq(y, r, T):
    k = theme(T, r); sb, th = k.split('|'); q = dict(id=y['id'], m=y['m'], sb=sb, th=th, mt=r[2], T=y['t'])
    if len(r) < 7: return q
    if r[5]:
        S = r[4].split('~'); V = [c == 'T' for c in r[5]]; assert len(S) == len(V) in (2, 3), y['id'] + ': 2 or 3 statements with one T or F each'; ex = r[6]
        if not any(NO.search(x) for x in S):
            o = sorted(range(len(S)), key=lambda i: H(y['id'] + str(i)))
            if not re.match(r'(Its|Their)\b', S[o[0]]): S = [S[i] for i in o]; V = [V[i] for i in o]
        n = len(S); t1 = [i + 1 for i, v in enumerate(V) if v]; w = [i + 1 for i, v in enumerate(V) if not v]
        q['k'] = 'Statements'; q['t'] = f'Consider the following statements about {r[3]}:\n' + '\n'.join(f"{i + 1}. {x.rstrip('.')}." for i, x in enumerate(S)) + '\nWhich of the statements given above is/are correct?'
        if n == 2: q['o'] = ['1 only', '2 only', 'Both 1 and 2', 'Neither 1 nor 2']; q['a'] = {(1,): 0, (2,): 1, (1, 2): 2, (): 3}[tuple(t1)]
        else:
            q['o'] = ['1 and 2 only', '2 and 3 only', '1 and 3 only', '1, 2 and 3']; q['a'] = {(1, 2): 0, (2, 3): 1, (1, 3): 2, (1, 2, 3): 3}.get(tuple(t1))
            if q['a'] is None: q['t'] = q['t'].replace('Which of the statements given above is/are correct?', 'How many of the above statements are correct?'); q['o'] = ['Only one', 'Only two', 'All three', 'None']; q['a'] = {1: 0, 0: 3}[len(t1)]
        q['w'] = (f'Statement {w[0]} is wrong. ' if len(w) == 1 else 'Statements ' + ' and '.join(map(str, w)) + ' are wrong. ') + ex if w else ('Both' if n == 2 else 'All three') + ' statements are right. ' + ex
    else:
        O = sorted(r[4].split('~'), key=lambda x: H(y['id'] + x)); assert len(O) == 4 and sum(x[0] == '*' for x in O) == 1, y['id'] + ': 4 options, the right one starts with *'
        q['k'] = 'Direct question'; q['t'] = r[3]; q['o'] = [x.lstrip('*') for x in O]; q['a'] = next(i for i, x in enumerate(O) if x[0] == '*'); q['w'] = r[6]
    return q
def qcheck(WK, m):
    it = {y['id']: y for y in J(f'{WK}/items.json')}; X = qlines(WK); T = J(R + 'cadata/ca.json')['T']
    print('notes without a line:', [i for i in it if i not in X], '\nlines without a note:', [i for i in X if i not in it]); Q = [mkq(it[i], r, T) for i, r in X.items() if i in it]
    A = [q for q in Q if 'o' in q]; print(len(Q), 'notes', len(A), 'questions', 'no question:', [q['id'] for q in Q if 'o' not in q]); print('answer spread', dict(Counter((len(re.findall(r'(?m)^\d\. ', q['t'])), q['a']) for q in A)), '(no answer should hold over 40% of its type)')
    fl = lambda s: re.sub(r'[^a-z0-9]', '', re.sub(r'(?<=\d),(?=\d)', '', unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower())); C = set('the it its this that they he she in on of for and a an is are was by to from india indian first one two three four five both all there what which state union government country world new statement statements wrong right'.split())
    for i, r in X.items():
        if len(r) < 7 or i not in it: continue
        src = fl(it[i]['t'] + ' ' + ' '.join(b[1] for b in it[i]['b'])); S = [s for s, k in zip(r[4].split('~'), r[5]) if k == 'T'] if r[5] else [o[1:] for o in r[4].split('~') if o[0] == '*']; ms = []
        for t in S + [r[6]]:
            for w in re.findall(r"[A-Za-zÀ-ž0-9][\w’'.,-]*", t):
                n = fl(w)
                if n and n not in C and (any(c.isdigit() for c in n) or w[0].isupper()) and (n if any(c.isdigit() for c in n) or len(n) < 5 else n[:max(4, len(n) - 3)]) not in src: ms.append(w)
        if ms: print('CHECK AGAINST NOTE', i, ms, '|', ' / '.join(S)[:120])

# ---------- matching ----------
ST = set('the of and in a to is as how do you what with an on by its it are was from for that this has have be or not at which can their them his her he she they we our your discuss explain critically answer give suitable example examples illustrate short note write analyse analyze comment elucidate evaluate following statements statement correct consider reference given above select using code codes below one two three between into than also been such some most more only both neither nor were would could should will may might very there these those about over under after before during while when where who whom whose why many much each any all other others new role main important india indian question year recently context launched government national scheme act ministry state states country countries world global international development system report first key facts news number used issue issues significance challenges features provide support including based through various different terms sense context respect regard best describes refer refers pair pairs match correctly matched list highlight examine view light assess measures suggest steps taken impact need'.split())
def tk(t):
    o = []
    for w in re.findall(r'[a-z0-9]+', re.sub(r"[’']s\b", '', t.lower()).replace('’', '').replace('‑', '-')):
        if w in ST or len(w) < 2 or w.isdigit(): continue
        if len(w) > 4: w = re.sub(r'ies$', 'y', w); w = re.sub(r'(?<![su])s$', '', w)
        if w not in ST: o.append(w)
    return o
def grams(t, w=1):
    c = Counter(); L = tk(t)
    for x in L: c[x] += w
    for a, b in zip(L, L[1:]): c[a + ' ' + b] += w * 1.3
    return c
def bank():
    B = {}
    for k, f in BANK.items():
        for q in J(f'{R}pyqdata/{f}.json'): q.pop('c', None); B[k + ':' + slug(q['id'])] = q
    return B
def nvec(q, n):
    c = grams(q['T'], 3) + grams(q['mt'], 1); f = Counter()
    for b in n:
        if b[0] == 'q': continue
        if b[0] == 'h': f += grams(b[1], .6)
        else:
            m = re.match(r'^([^:.]{2,60}):\s', b[1]); f += grams(b[1], .25)
            if m: f += grams(m[1], .5)
    for k, v in f.items(): c[k] += min(v, 2.2)
    return c
SKIP = re.compile(r'mains-ready|^Phases$|the story first|merged notes|mains radar|in simple words|key terms|current affairs|overview|from the class|recall|test yourself|practice|exam lens|chapter map|revise|connects to|mnemonic|flash|self.?check|past-year|pyq|mind map|answer bank|start here|traps|what this|Abbreviation|Timeline|Places in news|Initiatives and events|way forward|Formula|Quick|Miscell', re.I)
NB = {'': 'Modern India', 'pol-': 'Polity', 'eco-': 'Economy', 'geo-': 'Geography', 'wm-': 'World Mapping', 'gov-': 'Governance', 'ir-': 'International Relations', 'pg2-': 'Polity (GS2)', 'sj-': 'Social Justice', 'gs3-': 'GS3', 'gs4-': 'Ethics', 'ca-': 'Current Affairs', 'gs1soc-': 'Indian Society'}
NBS = {'Polity and Governance': ['pol-', 'pg2-', 'gov-'], 'Economy': ['eco-', 'gs3-'], 'International Relations': ['ir-'], 'Environment': ['geo-', 'gs3-', 'ca-'], 'Science and Technology': ['ca-'], 'Geography and Disasters': ['geo-', 'gs3-', 'wm-'], 'Society and Social Justice': ['sj-', 'gs1soc-', 'gov-'], 'Internal Security': ['gs3-', 'ca-'], 'Art, Culture and History': ['', 'ca-'], 'Ethics': ['gs4-', 'ca-'], 'Awards, Sports and Others': ['ca-']}
def sections():
    S = []
    for b in J(R + 'library.json'):
        if b['base'] not in NB: continue
        for c in b['chapters']:
            f = b['base'] + 'ch%02d.html' % c['n']
            if not c['n'] or not os.path.exists(R + f): continue
            s = re.sub(r'data:image[^"\']+', '', re.sub(r'(?s)<(script|style|nav|footer)\b.*?</\1>', '', open(R + f, encoding='utf8').read()))
            X = [(m.start(), m[1], ' '.join(html.unescape(re.sub('<[^>]+>', '', m[2])).replace('#', '').split())) for m in re.finditer(r'(?s)<h[23][^>]*\bid="([^"]+)"[^>]*>(.*?)</h[23]>', s)]
            for i, (p, id, t) in enumerate(X):
                x = html.unescape(re.sub('<[^>]+>', ' ', s[p:X[i + 1][0] if i + 1 < len(X) else len(s)]))
                if SKIP.search(t) or re.match(r'(Q\.?\s*[\d)]|Ans|\(?(19|20)\d\d)', t) or len(x) < 60: continue
                S.append(dict(nb=b['base'], h=f + '#' + id, l=f"{NB[b['base']]} ch {c['n']}: {t[:60]}", k=Counter(tk(x)), t=set(tk(t)), c=set(tk(c['title']))))
    return S
def gold(n, B):
    """PYQs that the magazine itself prints under the note"""
    z = nz(' '.join(b[1] for b in n if b[0] == 'q')); G = []
    if z:
        for k, q in B.items():
            t = nz(q['t'])
            if len(t) > 45 and (t[:70] in z or t[-60:] in z and k[0] != 'p'):
                if k[0] == 'p' and t.startswith('considerthefollowing') and nz(' '.join(q['t'].split('\n')[1:3]))[:40] not in z: continue
                G.append(k)
    return G
def cand(WK, m):
    it = J(f'{WK}/items.json'); X = qlines(WK); D = J(R + 'cadata/ca.json'); B = bank(); S = sections(); V = {}
    for k, q in B.items():
        c = grams(q['t']) + grams(q['mt'], 1.6)
        for a, v in (grams(' '.join(q.get('o') or []), .5) + grams(' '.join(' '.join(r) for r in q.get('tb') or []), .7)).items(): c[a] += v
        V[k] = c
    N = [(y, mkq(y, X[y['id']], D['T'])) for y in it if y['id'] in X]; C = [nvec(q, y['b']) for y, q in N]; DF = Counter()
    for c in list(V.values()) + C: DF.update(c.keys())
    n = len(V) + len(C); idf = lambda w: math.log(n / DF[w])
    def vec(c): v = {w: (1 + math.log(1 + x) if x >= 1 else x) * idf(w) for w, x in c.items()}; s = math.sqrt(sum(x * x for x in v.values())) or 1; return {w: x / s for w, x in v.items()}
    inv = defaultdict(list)
    for k, c in V.items():
        for w, x in vec(c).items(): inv[w].append((k, x))
    sd = Counter(); [sd.update(set(x['k']) | x['t'] | x['c']) for x in S]; sidf = lambda w: math.log(1 + len(S) / (1 + sd[w])); av = sum(sum(x['k'].values()) for x in S) / len(S)
    out = []; O = {}
    for (y, q), c in zip(N, C):
        s = Counter(); g = gold(y['b'], B)
        for w, x in vec(c).items():
            for k, v in inv.get(w, ()): s[k] += x * v
        L = [k for k, v in s.most_common(16) if k not in g and v > (.13 if k[0] == 's' else .09)][:5]; a = set(tk(q['T'])); Z = {w: 3 * sidf(w) for w in a}
        for w in tk(q['mt'] + ' ' + q['th']): Z[w] = max(Z.get(w, 0), sidf(w))
        tot = sum(Z.values()) or 1; ta = sum(Z[w] for w in a) or 1; P = []
        for x in S:
            if x['nb'] not in NBS[q['sb']]: continue
            n1 = sum(x['k'].values()); sc = sum(v * (x['k'][w] * 2.2 / (x['k'][w] + 1.2 * (.4 + .6 * n1 / av)) + 1.3 * (w in x['t']) + .9 * (w in x['c'])) for w, v in Z.items()) / tot * (sum(Z[w] for w in a if x['k'].get(w)) / ta)
            if sc > .6: P.append((sc, x))
        P = sorted(P, key=lambda p: -p[0])[:2]; O[y['id']] = dict(p=L, s=[[x['h'], x['l']] for _, x in P], g=g)
        if L or P or g: out.append(f"{y['id']}|{q['T'][:70]}" + ''.join(f"\n  = {B[k]['mt']}: {B[k]['t'][:80]!r}" for k in g) + ''.join(f"\n  {'abcde'[i]} {BANK[k[0]]} {B[k].get('y') or ''} {B[k]['mt'][:40]}: {' '.join(B[k]['t'].split())[:110]}" for i, k in enumerate(L)) + ''.join(f"\n  {i + 1} {x['l']}" for i, (_, x) in enumerate(P)))
    W(f'{WK}/cand.json', O); open(f'{WK}/cand.txt', 'w').write('\n'.join(out)); print(len(out), 'notes with candidates in', f'{WK}/cand.txt', '; lines with = are linked by themselves')

# ---------- build ----------
cut = lambda t, n: (lambda t: t if len(t) <= n else t[:n].rsplit(' ', 1)[0] + '…')(' '.join(t.split()))
def rebuild(D, B):
    """PYQ files and chapter files from the links kept in ca.json"""
    by = defaultdict(list); ch = defaultdict(lambda: defaultdict(lambda: [[], []]))
    def put(h, k, x):
        f, _, s = h.partition('#'); a = ch[f][s][k]
        if x not in a: a.append(x)
    pp = lambda k, q: q.get('p', '') if k[0] != 'p' else ''
    for k, q in B.items():
        if q.get('l'): put(q['l'][0], 0, [k[0], k[2:], q.get('y') or 0, pp(k, q), q['mt'], cut(q['t'], 110)])
    for q in D['Q']:
        r = q.get('rl')
        if not r: continue
        me = [slug(q['id']), q['T'], q['m']]; r['r'] = [[x[0], x[1], B[x[0] + ':' + x[1]].get('y') or 0, pp(x[0], B[x[0] + ':' + x[1]]), B[x[0] + ':' + x[1]]['mt'], cut(B[x[0] + ':' + x[1]]['t'], 170)] for x in r['r']]
        for x in r['r']: by[x[0] + ':' + x[1]].append(me)
        ok = []
        for h, l in r['c']:
            f, _, s = h.partition('#'); t = open(R + f, encoding='utf8').read() if os.path.exists(R + f) else ''
            if t and s and f'id="{s}"' not in t: h = f
            if t: ok.append([h, l]); put(h, 1, me)
            else: print('chapter gone, link dropped:', q['id'], h)
        r['c'] = ok
    mk = lambda m: (len(m), m)
    for k, f in BANK.items():
        A = J(f'{R}pyqdata/{f}.json')
        for q in A:
            q.pop('c', None); c = by.get(k + ':' + slug(q['id']))
            if c: q['c'] = sorted(c, key=lambda x: mk(x[2]), reverse=True)
        W(f'{R}pyqdata/{f}.json', A)
    G = defaultdict(dict)
    for f, x in ch.items():
        for s in x.values(): s[0].sort(key=lambda r: -r[2]); s[1].sort(key=lambda r: mk(r[2]), reverse=True)
        G[re.match(r'(.*?)ch\d+', f)[1].strip('-') or 'mi'][f[:-5]] = x
    for g, x in G.items(): W(f'{R}pyqdata/ch/{g}.json', x)
def build(WK, m=None):
    D = J(R + 'cadata/ca.json'); B = bank(); N = notes_load(); T = D['T']
    if m:
        it = J(f'{WK}/items.json'); X = qlines(WK); C = J(f'{WK}/cand.json'); pk = {}
        for x in open(f'{WK}/picks.txt').read().split(): i, k = x.rsplit(':', 1); pk[i] = k
        lost = [y['id'] for y in it if y['id'] not in X]; assert not lost, ('no line in q.txt', lost); assert not (set(pk) - set(X)), set(pk) - set(X)
        ix = {nz(q['t']): q for q in B.values() if q.get('a') is not None and q.get('o')}
        for i in [q['id'] for q in D['Q'] if q['m'] == m]: N.pop(i, None)
        D['Q'] = [q for q in D['Q'] if q['m'] != m]
        for y in it:
            q = mkq(y, X[y['id']], T); nb = []
            for k, t in y['b']:
                if k == 'q':
                    t = re.sub(r'[🎯✍️]', '', re.sub(r'\n(Do you know:|🎯.*|✍️.*)(?=\n|$)', '', t.strip())).strip()
                    if len(t) < 25: continue
                    q['p'] = 1; z = nz(t); A = [] if re.search(r'Answers?\s*[:\-]', t) else [[f"{'ABCD'[v['a']]}. {v['o'][v['a']]}", v.get('y')] for f, v in ix.items() if len(f) > 60 and f in z]; nb.append(['q', t] + ([A] if A else []))
                else: nb.append([k, t])
            N[y['id']] = nb; c = C.get(y['id'], dict(p=[], s=[], g=[])); k = pk.get(y['id'], ''); L = list(dict.fromkeys(([] if '0' in k else c['g']) + [c['p']['abcde'.index(x)] for x in k if x in 'abcde']))
            L.sort(key=lambda k: (k[0] == 's', -(B[k].get('y') or 0))); S = [c['s'][int(x) - 1] for x in k if x in '12']
            for j in L:
                l = B[j].get('l')
                if l and len(S) < 3 and l[0] not in [s[0] for s in S]: S.append(l)
            if L or S: q['rl'] = dict(r=[[j[0], j[2:]] for j in L], c=S)
            D['Q'].append(q)
    assert {q['id'] for q in D['Q']} == set(N); rebuild(D, B); W(R + 'cadata/ca.json', D)
    if m: notes_save(N)
    ms = sorted({q['m'] for q in D['Q']}, key=lambda x: (len(x), x)); nq = sum('o' in q for q in D['Q']); a, b = mlab(ms[0]), mlab(ms[-1]); span = (a[:-5] if a[-4:] == b[-4:] else a) + ' to ' + b
    w = 'zero one two three four five six seven eight nine ten eleven twelve'.split(); A = f'{WK}/artifacts'; os.makedirs(A, exist_ok=True)
    for src, dst in (('shelf', R + 'ca-notes.html'), ('artifact', A + '/index.html')):
        t = open(f'{HERE}/{src}.tpl.html', encoding='utf8').read()
        for x, v in (('N', f"{len(D['Q']):,}"), ('QN', f'{nq:,}'), ('MAGS', w[len(ms)] if len(ms) < 13 else str(len(ms))), ('SPAN', span), ('NOQ', str(len(D['Q']) - nq))): t = t.replace(f'@@{x}@@', v)
        assert '@@' not in t; open(dst, 'w', encoding='utf8').write(t)
    W(A + '/ca.json', D); W(A + '/notes.json', N)
    s = open(R + 'sw.js').read(); v = int(re.search(r'studyshelf-sr(\d+)', s)[1]); open(R + 'sw.js', 'w').write(s.replace(f'studyshelf-sr{v}', f'studyshelf-sr{v + 1}', 1))
    print('notes', len(D['Q']), 'questions', nq, span, 'with PYQs', sum(bool(q.get('rl', {}).get('r')) for q in D['Q']), 'with chapters', sum(bool(q.get('rl', {}).get('c')) for q in D['Q']), 'sw', v + 1)
    if m: print('this month:', sum(q['m'] == m for q in D['Q']), 'notes,', sum(q['m'] == m and bool(q.get('rl', {}).get('r')) for q in D['Q']), 'linked to PYQs,', sum(q['m'] == m and bool(q.get('rl', {}).get('c')) for q in D['Q']), 'to chapters')
def check():
    D = J(R + 'cadata/ca.json'); I = {slug(q['id']) for q in D['Q']}; B = bank(); bad = []; assert len(I) == len(D['Q'])
    for q in D['Q']:
        if q['sb'] + '|' + q['th'] not in D['T']: bad.append(('theme', q['id']))
        if 'o' in q and not (len(q['o']) == 4 and 0 <= q['a'] < 4 and len(set(q['o'])) == 4 and q['w']): bad.append(('question', q['id']))
        for x in q.get('rl', {}).get('r', []):
            if x[0] + ':' + x[1] not in B: bad.append(('pyq', q['id'], x[:2]))
        for h, _ in q.get('rl', {}).get('c', []):
            f, _, s = h.partition('#')
            if not os.path.exists(R + f) or s and f'id="{s}"' not in open(R + f, encoding='utf8').read(): bad.append(('chapter', q['id'], h))
    n = 0
    for f in glob.glob(R + 'pyqdata/ch/*.json'):
        for x in J(f).values():
            for a, c in x.values(): n += len(a) + len(c); bad += [('ch', r[:2]) for r in a if r[0] + ':' + r[1] not in B] + [('ch', r) for r in c if r[0] not in I]
    for f in BANK.values(): bad += [('c', q['id']) for q in J(f'{R}pyqdata/{f}.json') for c in q.get('c', []) if c[0] not in I]
    k = re.sub(r'[^A-Z0-9]', '', os.environ.get('CANB_KEY', '').upper())
    if k:
        for p, d, F in os.walk(R):
            if '.git' in d: d.remove('.git')
            for f in F:
                if f.endswith(('.html', '.js', '.json', '.py', '.md', '.txt')) and k in re.sub(r'-', '', open(os.path.join(p, f), encoding='utf8', errors='ignore').read()): bad.append(('READING CODE IN REPO', f))
    print('links in chapters', n, 'problems', len(bad), bad[:10]); sys.exit(bool(bad))
if __name__ == '__main__':
    a = sys.argv[1:]
    if not a: sys.exit(__doc__)
    if a[0] == 'status':
        D = J(R + 'cadata/ca.json'); c = Counter(q['m'] for q in D['Q']); print({mlab(m): c[m] for m in sorted(c, key=lambda x: (len(x), x))})
    elif a[0] == 'themes':
        D = J(R + 'cadata/ca.json'); mt = defaultdict(Counter)
        for q in D['Q']: mt[q['sb'] + '|' + q['th']][q['mt']] += 1
        for s, n in SUB.items():
            if len(a) < 2 or a[1] == s:
                for k, v in sorted(D['T'].items(), key=lambda x: x[1]['i']):
                    if k.startswith(n + '|'): print(f"{s}/{v['i']} {k.split('|')[1]}: " + '; '.join(x for x, _ in mt[k].most_common()))
    elif a[0] == 'draft': draft(*a[1:4])
    elif a[0] == 'qcheck': qcheck(*a[1:3])
    elif a[0] == 'cand': cand(*a[1:3])
    elif a[0] == 'build': build(*a[1:3])
    elif a[0] == 'check': check()
    else: sys.exit(__doc__)
