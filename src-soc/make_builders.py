# -*- coding: utf-8 -*-
"""Derives the Society builders from the Ethics (GS-4) ones so the three editions keep the same look."""
import re, os
H = os.path.dirname(os.path.abspath(__file__)); G = os.path.join(H, '..', 'src-gs4')
def rd(p): return open(os.path.join(G, p), encoding='utf8').read()
def rep(s, a, b, n=1):
    assert s.count(a) >= 1, 'missing: ' + a[:70]
    return s.replace(a, b, n)
PQCSS = ".pq{display:inline-block;background:#c62828;color:#fff;border-radius:8px;padding:0 1.8mm;font-size:7.6pt;font-family:Inter,sans-serif;line-height:1.5;vertical-align:middle;margin-left:1mm;letter-spacing:0}"
PILL = "def pill(s): return re.sub(r'\\[\\[(PYQ [^\\]]+?)\\]\\]', r'<span class=\"pq\">\\1</span>', s)\n"

# ---------- handwritten (flow) ----------
s = rd('flowpdf/build_flow.py')
s = rep(s, "sys.path.insert(0,D)\n", "sys.path.insert(0,D);sys.path.insert(0,os.path.join(D,'..','src-gs4','flowpdf'))\n")
s = rep(s, "sys.path.insert(0,os.path.join(D,'..'))\nimport gs4data\nfull=gs4data.load()", "import soc_data\nfull=soc_data.load()\n" + PILL)
s = rep(s, "OVR={2:{'SC':'Supreme Court'},", "FIX.update({'ST':'Scheduled Tribes','UT':'Union Territories','UTs':'Union Territories','GI':'Geographical Indication','ODOP':'One District One Product','AYUSH':'Ayurveda, Yoga and Naturopathy, Unani, Siddha, Homoeopathy','MHA':'Ministry of Home Affairs','PVTG':'Particularly Vulnerable Tribal Group','NEP':'National Education Policy','UPI':'Unified Payments Interface','IT':'Information Technology','NRC':'National Register of Citizens','UCC':'Uniform Civil Code','OTT':'Over-the-top streaming','NCRB':'National Crime Records Bureau','CSR':'Corporate Social Responsibility','TTD':'Tirumala Tirupati Devasthanams','ONDC':'Open Network for Digital Commerce','DINK':'Double Income, No Kids','DIKSHA':'national digital platform for school learning','PRASAD':'Pilgrimage Rejuvenation and Spiritual Augmentation Drive','UNESCO':'United Nations Educational, Scientific and Cultural Organization','DJ':'Disc jockey','LED':'Light-emitting diode','BBC':'British Broadcasting Corporation','MP':'Madhya Pradesh','UP':'Uttar Pradesh','USA':'United States of America'})\nOVR={1:{'SC':'Scheduled Castes'},2:{'SC':'Supreme Court'},")
s = rep(s, "SKIP={", "SKIP={'PYQ','DD','MRS','PEACE','SINCE','CIRCLE','CR','RRR','UPSC',")
# headings carry PYQ pills
s = rep(s, "cur={'h':n['h'],'items':[]}", "cur={'h':n['h'],'items':[]}")
s = rep(s, "</div>'%(bg,c,c,c,tn,strip(t['h']))", "</div>'%(bg,c,c,c,tn,pill(strip(t['h'])))")
s = rep(s, "            elif 'alert' in n:", "            elif 'fig' in n:\n                f=n['fig'];s+='<figure class=\"fg%s\"><img src=\"%s\"><figcaption>%s · %s</figcaption></figure>'%(' sq' if f.get('sq') else '',os.path.join(D,f['img']),f['cap'],f['pg'])\n            elif 'alert' in n:")
s = rep(s, "def mnem(v):", "def mnem_dummy():pass\ndef mnem(v):")
s = rep(s, "CSS=hwstyle.css('handlee','')+'''", "CSS=hwstyle.css('handlee','')+'''\n" + PQCSS + "\nfigure.fg{margin:2mm auto;text-align:center;break-inside:avoid}figure.fg img{max-width:100%;max-height:82mm}figure.fg.sq{display:inline-block;width:31%;margin:1mm 1%;vertical-align:top}figure.fg.sq img{max-height:40mm}figcaption{font-size:8pt;color:#555}\n")
s = rep(s, 'content:"GS4 Ethics · Flow-style notes · "', 'content:"GS1 Society · Handwritten notes · "')
# front matter
a = s.index("cov=('<div class=\"cov\">"); b = s.index("kp='<div class=\"idx\">")
s = s[:a] + '''cov=('<div class="cov"><div class="frame"><div class="inner">'
 '<div class="ctop">UPSC CIVIL SERVICES EXAMINATION &nbsp;·&nbsp; MAINS 2027</div>'
 '<div class="gp4">GENERAL STUDIES &nbsp; PAPER I</div><div class="orn">◆ &nbsp; ◆ &nbsp; ◆</div>'
 '<h1>SOCIETY</h1><div class="sub">Indian Society</div><div class="rule g"></div>'
 '<div class="topics">Salient Features &nbsp;·&nbsp; Caste &nbsp;·&nbsp; Family &nbsp;·&nbsp; Tribes &nbsp;·&nbsp; Women<br>Population &nbsp;·&nbsp; Poverty &nbsp;·&nbsp; Globalisation &nbsp;·&nbsp; Urbanisation</div>'
 '<div class="ed">HANDWRITTEN NOTES &nbsp;·&nbsp; SAMPLE CHAPTER</div>'
 '<div class="cband">Personal Study Edition<span>Built from the Sarrthi IAS Society module and Sajal Singh’s answer templates</span></div>'
 '</div></div></div>')
''' + s[b:]
a = s.index("rows=''\npgs=[]"); b = s.index("bodies=''\nfor p in full['parts']")
s = s[:a] + '''rows=''
for i,t in enumerate(soc_data.CONTENTS,1):
    rows+=('<a class="ix" href="#ch%d"><span class="n">%d</span><span class="tt">%s</span></a>' if i==1 else '<div class="ix off"><span class="n">%d</span>%s</div>')%((i,i,t) if i==1 else (i,t))
idx='<div class="idx"><div class="ihd">CONTENTS</div><div class="rule g"></div>%s</div>'%rows
''' + s[b:]
s = rep(s, "r=HTML(string=html,base_url='.')", "html=pill(html)\nr=HTML(string=html,base_url=D)")
s = rep(s, "else '/home/claude/work/GS4-Ethics-Flow-Style-Notes-Full.pdf'", "else '/home/claude/work/GS1-Society-Handwritten-Sample.pdf'")
a = s.index("def recallbox("); b = s.index("\nFIX=", a)
assert "recallbox(ch,txt,used)" in s
s = s.replace("recallbox(ch,txt,used)", "recallbox(ch,t['h'],used)")
s = s[:a] + """def recallbox(ch,head,used):
    qs=[]
    for k,ix in ch['recall_at'].items():
        if k.lower() in head.lower(): qs+=[ch['recall'][i][0] for i in ix]
    if not qs: return ''
    return '<div class="cr"><b>Cover and recall</b>'+''.join('<div>▢ %s</div>'%q for q in qs)+'</div>'
""" + s[b:]
open(os.path.join(H, 'build_flow.py'), 'w', encoding='utf8').write(s)

# ---------- textbook ----------
s = rd('textbook/book.py')
s = rep(s, "import viz\n", "sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src-gs4', 'textbook'))\nimport viz\nimport soc_data\n" + PILL)
s = rep(s, "B = json.load(open(DATA, encoding='utf8'))", "B = soc_data.load()")
s = rep(s, "BASE = os.path.dirname(os.path.abspath(DATA))", "BASE = os.path.dirname(os.path.abspath(__file__))")
s = rep(s, "CSS = open(os.path.join(HERE, 'book.css'), encoding='utf8').read()", "CSS = open(os.path.join(HERE, '..', 'src-gs4', 'textbook', 'book.css'), encoding='utf8').read() + '" + PQCSS + " figure.sq{width:46mm}'")
s = rep(s, "    if MODE=='full': h += '<div class=\"tpart\"><span>Back matter</span>", "    for i, t in enumerate(soc_data.CONTENTS[1:], 2): h += '<div class=\"tl off\"><span class=\"n\">%02d</span>%s</div>' % (i, hx(t))\n    if MODE=='full': h += '<div class=\"tpart\"><span>Back matter</span>")
s = rep(s, "    HTML(string=doc, base_url=BASE).write_pdf(OUT)", "    HTML(string=pill(doc), base_url=BASE).write_pdf(OUT)")
open(os.path.join(H, 'book.py'), 'w', encoding='utf8').write(s)

# ---------- Study Shelf ----------
s = rd('build.py')
s = rep(s, "sys.path.insert(0, G4)\nimport lib", "sys.path.insert(0, G4); sys.path.insert(0, os.path.join(G4, '..', 'src-gs4', 'textbook'))\nimport lib")
s = rep(s, "import viz, gs4data\n", "import viz, soc_data\n")
s = rep(s, "'gs4-ethics', 'gs4-', 'Ethics (GS-4 Mains)', 'Ethics (GS-4)'", "'gs1-society', 'gs1soc-', 'Indian Society (GS-1 Mains)', 'Society (GS-1)'")
s = rep(s, "BASE = 'gs4-'", "BASE = 'gs1soc-'")
s = rep(s, "FULL = gs4data.load()", "FULL = soc_data.load()")
a = s.index("FOOT = ("); b = s.index("def conv(s):")
s = s[:a] + "FOOT = ('Personal study notes built from the Sarrthi IAS Society module (GS Paper I) and Sajal Singh’s answer-writing templates. Current-affairs notes come from the project’s CA files and say so; mnemonics marked own memory aid and lines marked writing aid are not from the sources. Keep this private.')\n\n" + s[b:]
s = rep(s, "os.path.join(G4, 'extra.css')", "os.path.join(G4, '..', 'src-gs4', 'extra.css')")
s = rep(s, "        elif 'alert' in it: out.append(alert(", "        elif 'fig' in it: out.append(lib.fig(it['fig']['img'], it['fig']['cap'], it['fig']['pg']))\n        elif 'alert' in it: out.append(alert(")
s = rep(s, "secs.append(Sec(re.sub(r'<[^>]+>', '', conv(t['h'])), [body]))", "tags = re.findall(r'\\[\\[.+?\\]\\]', t['h'])\n        secs.append(Sec(re.sub(r'\\s*\\[\\[.+?\\]\\]', '', conv(t['h'])), ([p(' '.join(tags))] if tags else []) + [body]))")
s = rep(s, "h = re.sub(r'\\s*\\(p\\.?[^)]*\\)', '', conv(t['h'])).strip()", "h = re.sub(r'\\s*\\[\\[.+?\\]\\]|\\s*\\(p\\.?[^)]*\\)', '', conv(t['h'])).strip()")
s = rep(s, "chead('Ethics · GS-4 · Chapter %d'", "chead('Society · GS-1 · Chapter %d'")
s = rep(s, "data, head_html, FOOT, 'Ethics'))", "data, head_html, FOOT, 'Society'))")
# pills: convert in every written page
s = s.replace("Handout only", "Handout + templates + CA")
s = rep(s, "def conv(s):", "_open = open\ndef open(path, mode='r', **kw):\n    f = _open(path, mode, **kw)\n    if 'w' in mode and str(path).endswith('.html'):\n        w = f.write\n        def fix(h):\n            parts = re.split(r'(<script[^>]*>.*?</script>)', h, flags=re.S)\n            for i, x in enumerate(parts):\n                parts[i] = re.sub(r'\\[\\[(PYQ [^\\]]+?)\\]\\]', r'\\1' if i % 2 else r'<span class=\"pq\">\\1</span>', x)\n            return ''.join(parts).replace('</head>', '<style>" + PQCSS + " .fig img,figure img{max-width:100%;height:auto}</style></head>', 1)\n        f.write = lambda h: w(fix(h))\n    return f\n\ndef conv(s):")
a = s.index("def make_start(next_ch):"); b = s.index("results = []\n")
s = s[:a] + '''def make_start(next_ch):
    rows = [['%d · %s' % (i, t), 'Ready (sample)' if i == 1 else 'After your approval'] for i, t in enumerate(soc_data.CONTENTS, 1)]
    s = [Sec('What this notebook is', [p('**Indian Society (GS Paper I)** from the Sarrthi IAS module and Sajal Singh’s answer-writing templates. The same content is in the textbook PDF and the handwritten notes.')]),
         Sec('Chapters', [tbl(None, ['Chapter', 'Status'], rows)])]
    rendered, idx = render_sections(s)
    head_html = chead('Society · GS-1 · Start here', CH0['title'], '', [('Read first', 'cls')], 'What is in this notebook.')
    open(os.path.join(OUT, 'gs1soc-ch00.html'), 'w', encoding='utf8').write(chapter_page(CH0, None, next_ch, rendered, idx, None, None, {'mcq': [], 'cards': []}, head_html, FOOT, 'Society'))
    return idx, rendered

''' + s[b:]
s = s.replace("'gs4-ch%02d.html'", "'gs1soc-ch%02d.html'")
a = s.index("home = home_page(chs, ")
s = s[:a] + '''home = home_page(chs, 'Study notebook for Indian Society (GS Paper I).', FOOT).replace('Sarrthi IAS · GS Mains Modules · GS-2', 'Sarrthi IAS · GS Mains Module · GS-1')
open(os.path.join(OUT, 'gs1soc-home.html'), 'w', encoding='utf8').write(home)
entries = []
for ch, _, rendered in results:
    for h in rendered:
        m = re.match(r'<h2 id="([^"]+)">(.*?)<a class="anchor"', h, re.S)
        x = re.sub(r'\\[\\[|\\]\\]', '', strip_tags(h))
        entries.append({'c': str(ch['n']), 'n': ch['title'], 'id': m.group(1), 't': strip_tags(m.group(2)), 'x': x})
open(os.path.join(OUT, 'gs1soc-search.html'), 'w', encoding='utf8').write(search_page(entries))
json.dump({'id': 'gs1-society', 'title': 'Indian Society (GS-1 Mains)', 'sub': 'Sarrthi IAS Society module with answer-writing templates', 'base': 'gs1soc-', 'home': 'home.html', 'search': 'search.html', 'chapters': chs, 'group': 'GS Paper I (Mains)'}, open(os.path.join(OUT, 'gs1soc-chapters.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1)
print('built', len(entries), {c['n']: len(c['secs']) for c in chs})
'''
open(os.path.join(H, 'build_shelf.py'), 'w', encoding='utf8').write(s)

# ---- textbook fixes: small pictures sit in a row (no floats), lettered quiz options, no unused keyword-chip legend
p = os.path.join(H, 'book.py'); s = open(p, encoding='utf8').read()
s = s.replace("figure.sq{width:46mm}'", "figure.sq{float:none;display:inline-block;width:38mm;margin:1mm 3mm 1mm 0;vertical-align:top}figure.sq img{max-height:42mm;width:auto;max-width:100%}h4{clear:both}.mcq ol{list-style-type:lower-alpha}.kwkey{display:none}'")
s = s.replace("Mains questions carry keyword chips: solid = the keyword is in this chapter\\'s notes, outline = taken from the question.", "Each topic that answers a PYQ also carries a red PYQ tag.")
s = s.replace("Every Prelims and Mains PYQ mapped to the chapter, grouped by topic.", "The Mains PYQs printed in the handout for the chapter.")
open(p, 'w', encoding='utf8').write(s)

# ================= full 13-chapter book =================
def edit(name, a, b):
    p = os.path.join(H, name); s = open(p, encoding='utf8').read()
    assert a in s, '%s: missing %s' % (name, a[:60]); open(p, 'w', encoding='utf8').write(s.replace(a, b, 1))

# handwritten: whole contents, back matter (PYQ map + mnemonic sheet)
p = os.path.join(H, 'build_flow.py'); s = open(p, encoding='utf8').read()
a = s.index("rows=''\nfor i,t in enumerate(soc_data.CONTENTS"); b = s.index("bodies=''\nfor p in full['parts']")
s = s[:a] + '''CH=[c for p in full['parts'] for c in p['chapters']]
rows=''.join('<a class="ix" href="#ch%d"><span class="n">%d</span><span class="tt">%s</span></a>'%(c['id'],c['id'],c['title']) for c in CH)
rows+='<a class="ix" href="#back"><span class="n">★</span><span class="tt">PYQ map and mnemonic sheet</span></a>'
idx='<div class="idx"><div class="ihd">CONTENTS</div><div class="rule g"></div>%s</div>'%rows
''' + s[b:]
s = s.replace("HANDWRITTEN NOTES &nbsp;·&nbsp; SAMPLE CHAPTER", "HANDWRITTEN NOTES &nbsp;·&nbsp; 13 CHAPTERS")
s = s.replace("GS1-Society-Handwritten-Sample.pdf", "GS1-Society-Handwritten-Notes.pdf")
s = s.replace("html=pill(html)\n", '''back='<div id="back" class="ct"><span class="cn">Back matter</span>PYQ map and mnemonic sheet</div><h3 class="ce">Mains PYQs by chapter</h3><table class="tb rc"><tr><th>Year</th><th>Ch</th><th>Question</th></tr>'
back+=''.join('<tr><td>%s</td><td>%d</td><td>%s</td></tr>'%(q['year'],c['id'],q['q']) for c in CH for g in c['pyq']['groups'] for q in g['mains'])+'</table>'
back+='<h3 class="ce">All mnemonics: cover the meaning and recall</h3><table class="tb rc"><tr><th>Mnemonic</th><th>Recalls</th><th>Letters</th></tr>'
back+=''.join('<tr><td><b>%s</b></td><td>Ch %d · %s</td><td>%s</td></tr>'%(v['word'],c['id'],v['title'],'; '.join('<b>%s</b> %s'%(l,t) for l,t in v['letters'])) for c in CH for v in c['visuals'])+'</table>'
assert '</body>' in html
html=html.replace('</body>',back+'</body>')
html=pill(html)
''')
open(p, 'w', encoding='utf8').write(s)

# textbook: no placeholder rows, mnemonic sheet in the back matter
edit('book.py', "for i, t in enumerate(soc_data.CONTENTS[1:], 2):", "for i, t in enumerate(soc_data.CONTENTS[1:] if MODE=='sample' else [], 2):")
edit('book.py', "    return h+'</tbody></table></section>'", """    h+='</tbody></table><h3>All mnemonics</h3><table class="terms"><thead><tr><th>Mnemonic</th><th>Recalls</th><th>Letters</th></tr></thead><tbody>'
    for p in B['parts']:
        for c in p['chapters']:
            for v in c['visuals']:
                h+='<tr><td><b>%s</b></td><td>Ch %d · %s</td><td>%s</td></tr>'%(hx(v['word']),c['id'],hx(v['title']),'; '.join('<b>%s</b> %s'%(hx(l),hx(t)) for l,t in v['letters']))
    return h+'</tbody></table></section>'""")

# shelf: start page for the whole notebook
edit('build_shelf.py', "'Ready (sample)' if i == 1 else 'After your approval'", "'PYQs: ' + (next((c['pyqs'] for c in chapters if c['id'] == i), '') or 'none')")
edit('build_shelf.py', "[tbl(None, ['Chapter', 'Status'], rows)])]", "[tbl(None, ['Chapter', 'Mains PYQs'], rows)]),\n         Sec('Mnemonic sheet: cover the meaning and recall', [tbl(None, ['Mnemonic', 'Recalls', 'Letters'], [['**%s**' % v['word'], 'Ch %d · %s' % (c['id'], v['title']), '; '.join('%s: %s' % (l, t) for l, t in v['letters'])] for c in chapters for v in c['visuals']])])]")

# chapters with no printed PYQs: show the note only, never an empty table
edit('book.py', "    if not P: return ''\n", "    if not P: return ''\n    if not P['groups']: return '<div class=\"pyqblk\"><div class=\"lbl\">Past-year questions &middot; %s</div></div>' % hx(P['intro'])\n")
edit('build_flow.py', "        t+='<div class=\"p\">%s</div><table class=\"tb\"><tr><th>Year</th><th>Paper</th><th>Question</th></tr>%s</table>'%(H.escape(ch['pyq'].get('intro','')),pq)\n",
     "        t+='<div class=\"p\">%s</div>'%H.escape(ch['pyq'].get('intro',''))\n        if pq: t+='<table class=\"tb\"><tr><th>Year</th><th>Paper</th><th>Question</th></tr>%s</table>'%pq\n")
edit('build_shelf.py', "        pyq.append(tbl(None, ['Year', 'Topic', 'Question'],", "        if any(g.get('mains') for g in c['pyq']['groups']): pyq.append(tbl(None, ['Year', 'Topic', 'Question'],")

# global short forms
edit('build_flow.py', "FIX={", "FIX={" + open('extra_fix.txt').read())
