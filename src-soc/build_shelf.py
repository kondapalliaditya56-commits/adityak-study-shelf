# -*- coding: utf-8 -*-
"""GS-4 Ethics notebook generator. Usage: python3 build.py OUTDIR
Source: gs4_full.json (+ teacher_notes.json merged by gs4data.py): the same chapter data the PDFs are built from."""
import sys, os, re, json, html
G4 = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(G4, '..', 'src-gov')); sys.path.insert(0, os.path.join(G4, '..', 'src-gov', 'book')); sys.path.insert(0, G4); sys.path.insert(0, os.path.join(G4, '..', 'src-gs4', 'textbook'))
import lib
from lib import *
import viz, soc_data
lib.NB_ID, lib.BASE, lib.NB_TITLE, lib.NAME = 'gs1-society', 'gs1soc-', 'Indian Society (GS-1 Mains)', 'Society (GS-1)'
BASE = 'gs1soc-'
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(G4, '..', 'out')
os.makedirs(OUT, exist_ok=True)
FULL = soc_data.load()
PRI = {'H': 'High', 'M': 'Medium', 'L': 'Low'}
FOOT = ('Personal study notes built from the Sarrthi IAS Society module (GS Paper I) and Sajal Singh’s answer-writing templates. Current-affairs notes come from the project’s CA files and say so; mnemonics marked own memory aid and lines marked writing aid are not from the sources. Keep this private.')

_open = open
def open(path, mode='r', **kw):
    f = _open(path, mode, **kw)
    if 'w' in mode and str(path).endswith('.html'):
        w = f.write
        def fix(h):
            parts = re.split(r'(<script[^>]*>.*?</script>)', h, flags=re.S)
            for i, x in enumerate(parts):
                parts[i] = re.sub(r'\[\[(PYQ [^\]]+?)\]\]', r'\1' if i % 2 else r'<span class="pq">\1</span>', x)
            return ''.join(parts).replace('</head>', '<style>.pq{display:inline-block;background:#c62828;color:#fff;border-radius:8px;padding:0 1.8mm;font-size:7.6pt;font-family:Inter,sans-serif;line-height:1.5;vertical-align:middle;margin-left:1mm;letter-spacing:0} .fig img,figure img{max-width:100%;height:auto}</style></head>', 1)
        f.write = lambda h: w(fix(h))
    return f

def conv(s):
    s = re.sub(r'<b>(.*?)</b>', r'**\1**', s, flags=re.S)
    s = re.sub(r'<br\s*/?>', ' ', s)
    s = re.sub(r'<[^>]+>', '', s)
    return html.unescape(s)

def split_semi(t):
    parts, cur, dp = [], '', 0
    for ch in t:
        if ch == '(': dp += 1
        elif ch == ')': dp = max(0, dp - 1)
        elif ch == ';' and dp == 0: parts.append(cur.strip()); cur = ''; continue
        cur += ch
    if cur.strip(): parts.append(cur.strip())
    out, op = [], False
    for x in parts:
        if op: x = '**' + x
        op = x.count('**') % 2 == 1
        if op: x += '**'
        out.append(x)
    return out
def capf(x):
    x = x.strip().rstrip('.')
    m = re.match(r'^(\**)(.)(.*)$', x, re.S)
    return m.group(1) + m.group(2).upper() + m.group(3) if m else x
def bul(md):
    ps = split_semi(md)
    if len(ps) < 2: return '<li>%s</li>' % inline(md)
    m = re.match(r'^(.{2,70}?:(?:\*\*)?)\s+(.*)$', ps[0], re.S)
    if m:
        lab, first = m.group(1), m.group(2)
        if lab.count('**') % 2: lab += '**'; first = '**' + first
        return '<li>%s<ul class="lst subl">%s</ul></li>' % (inline(lab), ''.join('<li>%s</li>' % inline(capf(i)) for i in [first] + ps[1:]))
    return ''.join('<li>%s</li>' % inline(capf(i)) for i in ps)
def vis_html(v): return '<div class="vwrap">%s</div>' % viz.render(dict(v))

lib.EXTRA_CSS = lib.EXTRA_CSS.replace('</style>', open(os.path.join(G4, '..', 'src-gs4', 'extra.css')).read() + '</style>')

def notes_html(c):
    vis = [dict(v) for v in c['visuals'] if v.get('type') in ('mnemonic', 'fork', 'flow') and v.get('after')]
    out, buf = [], []
    def flush():
        if buf: out.append('<ul class="lst">' + ''.join(bul(conv(x)) for x in buf) + '</ul>'); buf.clear()
    def key(it):
        t = it if isinstance(it, str) else (it.get('h') or (it['tbl']['head'][0] if 'tbl' in it else ''))
        return re.sub(r'<[^>]+>', '', t)
    def after(it):
        k = key(it)
        for v in vis:
            if not v.get('done') and v['after'] in k:
                v['done'] = True; flush(); out.append(vis_html(v))
    for it in c['notes']:
        if isinstance(it, str):
            buf.append(it)
            if any(not v.get('done') and v['after'] in key(it) for v in vis): flush(); after(it)
            continue
        flush()
        if 'h' in it: out.append(h3(conv(it['h'])))
        elif 'tbl' in it:
            t = it['tbl']; out.append(tbl(conv(t['cap']) if t.get('cap') else None, [conv(x) for x in t['head']], [[conv(cc) for cc in r] for r in t['rows']]))
        elif 'fig' in it: out.append(lib.fig(it['fig']['img'], it['fig']['cap'], it['fig']['pg']))
        elif 'alert' in it: out.append(alert('Handout alert', conv(it['alert'])))
        elif 'call' in it:
            cl = it['call']; kd = {'teacher': 'teacher', 'alert': 'alert', 'note': 'note'}.get(cl['kind'], 'note')
            out.append(callout(kd, cl['tag'], '\n\n'.join(conv(b) for b in cl['body'])))
        elif 'ca' in it: out.append(callout('source', 'In the news (project CA files; verify dates)', conv(it['ca'])))
        after(it)
    flush()
    rest = [v for v in vis if not v.get('done')]
    if rest: out.append(h3('Memory aids for this chapter')); out += [vis_html(v) for v in rest]
    return ''.join(out)

def topics(c):
    ts, cur = [], None
    for it in c['notes']:
        if isinstance(it, dict) and 'h' in it: cur = {'h': it['h'], 'items': []}; ts.append(cur)
        else:
            if cur is None: cur = {'h': 'Overview', 'items': []}; ts.append(cur)
            cur['items'].append(it)
    return ts

def lens_block(c):
    L = c['lens']
    body = '**Priority:** %s. **PYQ years quoted:** %s.' % (PRI[c['priority']], conv(c['pyqs']))
    body += '\n\n**Prelims hooks**\n\n' + '\n'.join('- ' + conv(x) for x in L['prelims'])
    body += '\n\n**Mains hooks**\n\n' + '\n'.join('- ' + conv(x) for x in L['mains'])
    if L.get('close'): body += '\n\n' + conv(L['close'])
    return callout('key', 'Exam lens', body)

def opener(c):
    out = callout('note', 'In simple words', '\n'.join('- ' + conv(x) for x in c['simple']))
    out += tbl(None, ['Term', 'In plain words'], [['**%s**' % conv(a), conv(b)] for a, b in c['terms']])
    out += callout('shortcut', 'Remember it as', conv(c['remember']))
    out += ''.join(vis_html(v) for v in c['visuals'] if v.get('type') == 'mindmap' and v.get('pos') == 'top' and False)
    return out

def mapdata(c):
    mm = [v for v in c['visuals'] if v.get('type') == 'mindmap']
    if mm:
        return mm[0]['center'], [(b['t'], [(x, '') for x in b['c']]) for b in mm[0]['branches']]
    br = []
    for t in topics(c)[:8]:
        h = re.sub(r'\s*\[\[.+?\]\]|\s*\(p\.?[^)]*\)', '', conv(t['h'])).strip()
        bold = []
        for it in t['items']:
            if isinstance(it, str): bold += re.findall(r'<b>([^<]{3,40})</b>', it)
            elif isinstance(it, dict) and 'tbl' in it: bold += [r[0] for r in it['tbl']['rows'][:4]]
        leaves = [(re.sub(r'<[^>]+>', '', b).strip(' :.')[:30], '') for b in bold[:4]] or [('see notes', '')]
        br.append((h[:30], leaves))
    return c['title'], br

REV = [['Day 0', 'Read the Exam lens and the notes; mark the chapter done'], ['Day +1', 'Recall sheet: read once, hide, rebuild'],
       ['Day +3', 'Flashcards: missed ones only'], ['Day +7', 'Quick quiz; fix each miss against the Traps'],
       ['Day +21', 'Write two Mains answers from memory'], ['Day +45', 'Blank-page test: redraw the chapter map']]

chapters = [c for p in FULL['parts'] for c in p['chapters']]
CH0 = dict(n=0, title='Start Here: How to Use This Notebook', sub='Colour guide, priority and PYQ map, how class notes are added', badge='Read first')
def meta(c): return dict(n=c['id'], title=c['title'], sub=conv(c['remember']), badge='%s · %s' % (PRI[c['priority']], 'Mains'))
CHM = {c['id']: meta(c) for c in chapters}

def make_chapter(c, prev_ch, next_ch):
    secs = [Sec('Exam lens and plain words', [lens_block(c), opener(c)], label='Handout + templates + CA · ' + c['pages'], sid='lens')]
    secs = []
    secs.append(Sec('Exam lens and plain words', [lens_block(c), opener(c)], label='Handout + templates + CA · ' + c['pages']))
    # notes: one section per topic, visuals placed by anchor inside notes_html on the whole chapter, so build per topic
    allv = [dict(v) for v in c['visuals'] if v.get('type') in ('mnemonic', 'fork', 'flow')]
    for t in topics(c):
        sub = dict(c, notes=([{'h': t['h']}] + t['items']), visuals=[v for v in allv if v.get('after') and v['after'] in (re.sub(r'<[^>]+>', '', t['h']) + ' ' + json.dumps(t['items'], ensure_ascii=False))])
        for v in sub['visuals']: allv = [x for x in allv if x is not v and x.get('after') != v.get('after')]
        body = notes_html(sub).replace('<h3>', '<h3 style="display:none">', 1)
        tags = re.findall(r'\[\[.+?\]\]', t['h'])
        secs.append(Sec(re.sub(r'\s*\[\[.+?\]\]', '', conv(t['h'])), ([p(' '.join(tags))] if tags else []) + [body]))
    if allv:
        secs.append(Sec('Memory aids', [vis_html(v) for v in allv]))
    if c['traps']:
        secs.append(Sec('Traps', [tbl('Common mix-ups and the rule for the exam hall', ['Trap', 'What goes wrong, and the rule'],
                   [['**%s · %s**' % (conv(t['k']), conv(t['t'])), conv(t['d']) + ' ' + conv(t['r'])] for t in c['traps']])], sid='traps'))
    secs.append(Sec('Recall sheet', [recall(['**%s** %s' % (conv(q), conv(a)) for q, a in c['recall']])], sid='recall'))
    pyq = []
    if 'pyq' in c:
        pyq.append(p(conv(c['pyq'].get('intro', ''))))
        if any(g.get('mains') for g in c['pyq']['groups']): pyq.append(tbl(None, ['Year', 'Topic', 'Question'], [[m['year'], conv(m['topic']), conv(m['q'])] for g in c['pyq']['groups'] for m in g.get('mains', [])]))
    else:
        pyq.append(p(conv(c['pyqs'])))
    secs.append(Sec('PYQs', pyq, sid='pyqs'))
    secs.append(Sec('Revise', [tbl('Spaced schedule (count from the day you finish the chapter)', ['Day', 'What to do'], REV)], sid='revise'))
    pr = ['<h3>Quick quiz</h3><div class="count" id="score">0 / 0 correct</div><div id="quiz"></div>',
          '<h3>Flashcards</h3><p class="gdesc">Tap the card to flip.</p><div class="deck"><div class="fc" id="fc" tabindex="0" role="button" aria-label="Flashcard, press to flip"></div><div class="count" id="fccount"></div><div class="row"><button class="btn" id="fcprev" type="button">Back</button><button class="btn pri" id="fcnext" type="button">Next</button><button class="btn" id="fcmiss" type="button">Missed it</button><button class="btn" id="fcshuf" type="button">Shuffle</button><button class="btn" id="fconlymiss" type="button">Only missed</button><button class="btn" id="fcall" type="button">All cards</button></div></div>']
    secs.append(Sec('Test yourself', pr, sid='practice'))
    rendered, idx = render_sections(secs)
    root, br = mapdata(c)
    svg, outline = mindmap(root, br, 'Chapter map')
    toc = [('chapter-map', 'Chapter map')] + idx
    data = {'mcq': [{'q': q['q'], 'options': q['o'], 'answer': q['a'], 'explain': 'Answer: **%s**.' % conv(q['o'][q['a']])} for q in c['quiz']],
            'cards': [{'q': q, 'a': a} for q, a in c['recall']]}
    pills = [('Handout + templates + CA', 'cls'), (c['pages'], ''), ('PYQs: %s' % conv(c['pyqs'])[:60], '')]
    head_html = chead('Society · GS-1 · Chapter %d' % c['id'], c['title'], PRI[c['priority']] + ' priority', pills, conv(c['remember']))
    ch = CHM[c['id']]
    open(os.path.join(OUT, 'gs1soc-ch%02d.html' % c['id']), 'w', encoding='utf8').write(
        chapter_page(ch, prev_ch, next_ch, rendered, toc, svg, outline, data, head_html, FOOT, 'Society'))
    return toc, rendered

def make_start(next_ch):
    rows = [['%d · %s' % (i, t), 'PYQs: ' + (next((c['pyqs'] for c in chapters if c['id'] == i), '') or 'none')] for i, t in enumerate(soc_data.CONTENTS, 1)]
    s = [Sec('What this notebook is', [p('**Indian Society (GS Paper I)** from the Sarrthi IAS module and Sajal Singh’s answer-writing templates. The same content is in the textbook PDF and the handwritten notes.')]),
         Sec('Chapters', [tbl(None, ['Chapter', 'Mains PYQs'], rows)]),
         Sec('Mnemonic sheet: cover the meaning and recall', [tbl(None, ['Mnemonic', 'Recalls', 'Letters'], [['**%s**' % v['word'], 'Ch %d · %s' % (c['id'], v['title']), '; '.join('%s: %s' % (l, t) for l, t in v['letters'])] for c in chapters for v in c['visuals']])])]
    rendered, idx = render_sections(s)
    head_html = chead('Society · GS-1 · Start here', CH0['title'], '', [('Read first', 'cls')], 'What is in this notebook.')
    open(os.path.join(OUT, 'gs1soc-ch00.html'), 'w', encoding='utf8').write(chapter_page(CH0, None, next_ch, rendered, idx, None, None, {'mcq': [], 'cards': []}, head_html, FOOT, 'Society'))
    return idx, rendered

results = []
t0, r0 = make_start(CHM[1]); results.append((CH0, t0, r0))
for i, c in enumerate(chapters):
    prev_ch = CH0 if i == 0 else CHM[chapters[i - 1]['id']]
    next_ch = CHM[chapters[i + 1]['id']] if i + 1 < len(chapters) else None
    t, r = make_chapter(c, prev_ch, next_ch); results.append((CHM[c['id']], t, r))
def sf(idx): return [{'id': i, 't': t} for i, t in idx]
chs = []
for ch, toc, _ in results:
    chs.append(dict(n=ch['n'], title=ch['title'], sub=ch.get('sub', ''), badge=ch.get('badge', ''), slides=False, pending=False, secs=sf(toc)))
home = home_page(chs, 'Study notebook for Indian Society (GS Paper I).', FOOT).replace('Sarrthi IAS · GS Mains Modules · GS-2', 'Sarrthi IAS · GS Mains Module · GS-1')
open(os.path.join(OUT, 'gs1soc-home.html'), 'w', encoding='utf8').write(home)
entries = []
for ch, _, rendered in results:
    for h in rendered:
        m = re.match(r'<h2 id="([^"]+)">(.*?)<a class="anchor"', h, re.S)
        x = re.sub(r'\[\[|\]\]', '', strip_tags(h))
        entries.append({'c': str(ch['n']), 'n': ch['title'], 'id': m.group(1), 't': strip_tags(m.group(2)), 'x': x})
open(os.path.join(OUT, 'gs1soc-search.html'), 'w', encoding='utf8').write(search_page(entries))
json.dump({'id': 'gs1-society', 'title': 'Indian Society (GS-1 Mains)', 'sub': 'Sarrthi IAS Society module with answer-writing templates', 'base': 'gs1soc-', 'home': 'home.html', 'search': 'search.html', 'chapters': chs, 'group': 'GS Paper I (Mains)'}, open(os.path.join(OUT, 'gs1soc-chapters.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1)
print('built', len(entries), {c['n']: len(c['secs']) for c in chs})
