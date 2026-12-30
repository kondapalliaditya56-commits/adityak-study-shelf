# -*- coding: utf-8 -*-
import sys, re, html, importlib, os
sys.path[:0]=['/home/claude/w/eco','/home/claude/w/eco/hand','/home/claude/adityak-study-shelf/src-gov/handnotes','/home/claude/adityak-study-shelf/tools']
import book_export as BE
from weasyprint import HTML
SH='/home/claude/adityak-study-shelf/'
FONTS=SH+'src-gov/handnotes/fonts'
def e(t): return html.escape(str(t),quote=False)
def md(t):
    t=str(t)
    t=re.sub(r'\*\*(.+?)\*\*',r'<b>\1</b>',t,flags=re.S)
    return t
def fixent(t): return str(t).replace('&lt;','<').replace('&gt;','>') if False else str(t)

CSS='''
@font-face{font-family:Handlee;src:url(%(F)s/handlee-latin-400-normal.woff)}
@font-face{font-family:HandleeM;src:url(%(F)s/handlee-medium.ttf)}
@font-face{font-family:HandleeH;src:url(%(F)s/handlee-heavy.ttf)}
@page{size:A4;margin:12mm 40mm 14mm 19mm;@bottom-center{content:"Economy · %(foot)s · " counter(page);font-family:Handlee;font-size:7.5pt;color:#9aa}}
@page cover{margin:0;@bottom-center{content:""}}
body{font-family:Handlee;font-size:9.6pt;line-height:1.38;color:#222}
b{font-family:HandleeH;font-weight:normal;color:#1a3a6b;font-style:italic}
h1{font-family:HandleeH;font-weight:normal;font-size:21pt;color:#12514b;margin:0 0 2mm;border-bottom:2px solid #1e7f74;padding-bottom:2mm;page-break-before:always}
h1.first{page-break-before:auto}
.rev{font-size:7.6pt;color:#666;margin:0 0 3mm}.rev span{border:1px solid #bbb;border-radius:3px;padding:0 3mm;margin-left:2mm}
.hookline{font-family:HandleeM;color:#12514b;margin:0 0 3mm;font-size:9.8pt}
h2{font-family:HandleeH;font-weight:normal;font-size:12.4pt;color:#1a3a6b;border:1.6px solid #1a3a6b;border-radius:14px;padding:1.4mm 5mm;margin:5mm 0 2.5mm;background:#fbfcff;page-break-after:avoid;display:block}
h3{font-family:HandleeM;font-size:10.4pt;color:#1a3a6b;margin:3mm 0 1mm;page-break-after:avoid}
.und{page-break-after:avoid;background:#e8f4f1;border:1.3px solid #1e7f74;border-radius:7px;padding:2mm 3mm;margin:2mm 0 3mm;page-break-inside:avoid}
.und b.l{font-style:normal;color:#12514b}
.und b{color:#9a5a00}
p{margin:1.2mm 0}
ul,ol{margin:1mm 0 2mm;padding-left:0;list-style:none}
li{margin:.8mm 0;padding-left:5mm;position:relative}
ul li:before{content:"➤";position:absolute;left:0;color:#2a5bb5;font-size:7.5pt;top:.6mm}
ol{counter-reset:o}ol li:before{counter-increment:o;content:counter(o) ".";position:absolute;left:0;color:#2a5bb5;font-family:HandleeH}
table{border-collapse:collapse;width:100%%;margin:2mm 0 3mm;font-size:8.7pt;page-break-inside:auto}
tr{page-break-inside:avoid}
th{background:#0f4f48;color:#fff;font-family:HandleeM;font-weight:normal;text-align:left;padding:1.2mm 2mm;font-size:8.2pt}
td{border:1px solid #b5d4cf;padding:1.2mm 2mm;vertical-align:top;background:#f6fbfa}
td:first-child{font-family:HandleeM}
.tcap{font-family:HandleeM;font-size:8.4pt;color:#12514b;margin-top:2mm;page-break-after:avoid}
.card{border-radius:7px;padding:1.8mm 3mm;margin:2.2mm 0;page-break-inside:avoid;border:1.3px solid}
.card.pur .t{page-break-after:avoid}
.card .t{font-family:HandleeH;font-size:9.2pt}
.card.blue{background:#eef3fd;border-color:#4a76d1}.card.blue .t{color:#1a3a6b}
.card.org{background:#fff3e3;border-color:#e08a1e}.card.org .t{color:#a85d00}
.card.grn{background:#eef8ec;border-color:#4f9d45}.card.grn .t{color:#2d6a26}
.card.pur{page-break-inside:auto;background:#f3eefa;border-color:#8a63c4}.card.pur .t{color:#5a3a96}
.card.chk{background:#fdf0f0;border-color:#d05050}.card.chk .t{color:#b02a2a}
.card.fm{background:#fff;border-color:#1e7f74;border-style:solid}.card.fm .t{color:#12514b}
.fmrow{margin:.8mm 0}.fmrow .eq{font-family:HandleeH;font-size:9.6pt;color:#12514b}.fmrow .nt{color:#667;font-size:8pt}
.pill{display:inline-block;background:#e08a1e;color:#fff;border-radius:9px;padding:0 2.4mm;font-size:7.4pt;margin-right:2mm;font-family:HandleeM}
.pill.p{background:#8a63c4}.pill.g{background:#4f9d45}
.red{color:#c0262d;font-family:HandleeM}
.ncl{margin:.8mm 0 .5mm;color:#5a3a96;font-family:HandleeM;font-size:9pt}
.fig{margin:2mm 0;text-align:center;page-break-inside:avoid}.fig img{max-width:100%%;max-height:62mm}.fig .fc{font-size:7.6pt;color:#555;text-align:left}
.mn{background:#e6f3f0;border:1.3px solid #1e7f74;border-radius:8px;padding:2mm 3mm;margin:2.5mm 0;page-break-inside:avoid}
.mn .t{font-family:HandleeH;color:#12514b;font-size:9.2pt}.mn .big{font-family:HandleeH;font-size:12.5pt;color:#9a5a00;margin:1mm 0}
.tiles{display:flex;flex-wrap:wrap}.tile{background:#fff;border:1px solid #1e7f74;border-radius:4px;padding:.4mm 2mm;margin:0 1.4mm 1.4mm 0;font-size:8.2pt}.tile b{color:#12514b;font-style:normal;margin-right:1mm}
.rec{border:1.5px dashed #8a63c4;border-radius:8px;padding:2mm 3mm;margin:3mm 0;background:#fcfaff;page-break-inside:avoid}
.rec .t{font-size:7.4pt;letter-spacing:.6px;color:#8a63c4;font-family:HandleeM;text-transform:uppercase}
.rec .q{font-family:HandleeM;color:#1a1a1a;margin-top:1.2mm}.rec .a{color:#555;font-size:8.4pt;padding-left:3mm}
.chips{display:flex;flex-wrap:wrap;margin:1mm 0}.chip{border:1.2px solid #e08a1e;border-radius:9px;padding:.4mm 2.5mm;margin:0 1mm 1.2mm 0;font-size:8.4pt;background:#fff}
.caa{height:0;position:relative;page-break-after:avoid;page-break-before:avoid}
.ca{box-sizing:border-box;position:absolute;left:150.5mm;top:0;width:33mm;background:#fff7dc;border:1px solid #e2b93b;border-radius:4px;padding:1.4mm 2mm;font-size:7.3pt;line-height:1.28;color:#4a3a00;page-break-inside:avoid}
.ca .h{font-family:HandleeM;font-size:6.4pt;letter-spacing:.4px;text-transform:uppercase;color:#a07a00}
.ca .tt{font-family:HandleeH;font-size:8pt;color:#6b4e00;margin:.4mm 0}
.ca .src{color:#a07a00;font-size:6.6pt;margin-top:.6mm}
.cover{page:cover;page-break-after:always;height:297mm;width:210mm;background:#f3faf8;text-align:center}
.cover .in{padding-top:70mm}.cover h1{border:0;page-break-before:auto;font-size:34pt;color:#12514b}.cover .s{font-family:HandleeM;font-size:14pt;color:#1a3a6b}
.cover .n{margin:14mm 30mm;text-align:left;font-size:10pt;background:#fff;border:1.3px solid #1e7f74;border-radius:8px;padding:4mm 6mm}
'''

def fig(img,cap):
    p=img if img.startswith('/') else ('/home/claude/w/eco/'+img if os.path.exists('/home/claude/w/eco/'+img) else SH+'img/'+os.path.basename(img))
    if not os.path.exists(p): p=SH+img
    return '<div class="fig"><img src="file://%s"><div class="fc">%s</div></div>'%(p,e(cap))
def table(head,rows,cap=None):
    h=('<div class="tcap">%s</div>'%e(cap)) if cap else ''
    h+='<table><tr>'+''.join('<th>%s</th>'%md(x) for x in head)+'</tr>'
    for r in rows: h+='<tr>'+''.join('<td>%s</td>'%md(x) for x in r)+'</tr>'
    return h+'</table>'
def lst(tag,xs): return '<%s>%s</%s>'%(tag,''.join('<li>%s</li>'%md(x) for x in xs),tag)
def item(it):
    k=it[0]
    if k=='p': return '<p>%s</p>'%md(it[1])
    if k=='ul': return lst('ul',it[1])
    if k=='ol': return lst('ol',it[1])
    if k=='h3': return '<h3>%s</h3>'%md(it[1])
    if k=='table': return table(it[2],it[3],it[1])
    if k=='fig': return fig('/home/claude/adityak-study-shelf/img/'+it[1],it[2])
    if k=='call':
        kind,title,pts=it[1],it[2],it[3]
        if kind=='teacher': cls,lab='org','Class note'
        elif kind=='alert': cls,lab='chk','Check'
        elif kind=='note': cls,lab='blue','Note'
        else: cls,lab='blue',''
        return '<div class="card %s"><div class="t">%s%s</div>%s</div>'%(cls,('<span class="pill%s">%s</span>'%(' p' if cls=='blue' else '',lab) if lab else ''),md(title),''.join('<div>%s</div>'%md(x) for x in pts))
    return ''
def fmcards(rows):
    h='<div class="card fm"><div class="t"><span class="pill g">Formula</span></div>'
    for r in rows:
        h+='<div class="fmrow"><span class="eq">%s</span> &nbsp;<span class="nt">%s</span></div>'%(r[1].replace('&lt;','<'),e(r[2]) if len(r)>2 and r[2] else e(r[0]))
    return h+'</div>'
def sent1(t):
    t=re.sub(r'<[^>]+>','',t); m=re.match(r'(.+?[.!?])(\s|$)',t,flags=re.S); return (m.group(1) if m else t)
def ncert_full(b):
    h='<div class="card pur"><div class="t"><span class="pill p">From NCERT</span>%s</div><p>%s</p>'%(e(b['ref']),b['why'])
    for k in b['blocks']:
        h+='<div class="ncl">%s</div>'%k['h']
        for p in k.get('pts',[]): h+='<div>• %s</div>'%p
        if k.get('tbl'): h+=table(k['tbl']['head'],k['tbl']['rows'],k['tbl'].get('cap'))
        if k.get('fig'):
            f=k['fig']; h+=fig('/home/claude/w/eco/'+f[0],f[1])
    for d in b.get('d',[]): h+='<div class="card chk" style="margin-top:1.5mm"><span class="red">NCERT differs:</span> %s</div>'%d
    return h+'</div>'
def ncert_short(b):
    h='<div class="card pur"><div class="t"><span class="pill p">From NCERT</span>%s</div>'%e(b['ref'])
    h+='<div>%s</div><ul>'%sent1(b['why'])
    for k in b['blocks']:
        if k.get('pts'): h+='<li><i>%s</i> %s</li>'%(re.sub(r'^(Step )?\d+ · |^Step \d · ','',k['h']).split(' (')[0]+':',sent1(k['pts'][0]))
    h+='</ul>'
    for d in b.get('d',[]): h+='<div><span class="red">NCERT differs:</span> %s</div>'%sent1(d)
    return h+'</div>'
def mncard(m):
    h='<div class="mn"><div class="t"><span class="pill g">earlier memory aid</span>%s</div><div class="big">%s</div><div class="tiles">%s</div><div style="font-size:8pt;color:#566">%s</div></div>'%(
      e(m['title']),e(m['sentence']),''.join('<div class="tile"><b>%s</b>%s</div>'%(e(a),e(b)) for a,b in m['letters']),e(m.get('note','')))
    return h
def recall(qa):
    h='<div class="rec"><div class="t">Cover and recall</div>'
    for i,(q,a) in enumerate(qa,1): h+='<div class="q">%d. %s</div><div class="a">→ %s</div>'%(i,q,a)
    return h+'</div>'
def cabox(it,short=True):
    pts=it['pts']
    h='<div class="caa"><div class="ca"><div class="h">Current affairs · %s</div><div class="tt">%s</div>%s<div class="src">%s</div></div></div>'%(
      'Prelims + Mains' if it.get('tag')=='PM' else 'Prelims',e(it['t']),'<div>%s</div>'%e(it['ctx'])+''.join('<div style="margin-top:.6mm">%s</div>'%e(p) for p in pts[:1]),'CA Sept 2026')
    return h

# ---------- hybrid (H) additions ----------
HCSS='''
.fmh{font-family:HandleeH;font-size:10pt;color:#0d47a1;margin:3mm 0 1mm;page-break-after:avoid}
.fmg{display:flex;flex-wrap:wrap;margin:0 0 2.5mm}
.fmx{flex:1 1 40%;border:2.4px solid #0d47a1;background:#fffde7;box-shadow:1.1mm 1.1mm 0 #0d47a1;border-radius:2px;padding:.3mm 2.2mm .8mm;margin:0 2mm 2mm 0;page-break-inside:avoid}
.fmx.w{flex:1 1 calc(100% - 3.5mm)}.fmx.nc{border-color:#a8551a;box-shadow:1.1mm 1.1mm 0 #a8551a;background:#fff}
.fmx .fn{font-family:HandleeM;font-size:7.8pt;color:#0d47a1;letter-spacing:.5px;text-transform:uppercase}
.fmx.nc .fn{color:#a8551a}
.fmx .ff{font-family:HandleeH;font-size:13pt;color:#111;line-height:1.25}
.fmx .fx{font-size:8pt;color:#555;line-height:1.1}
.card.pch{background:#fdf1e3;border-color:#c77b30;page-break-inside:auto}.card.pch .t{color:#a8551a;page-break-after:avoid}
.card.pch .pill{background:#c77b30}
.nw{background:#fff;border-left:4px solid #00897b;padding:.6mm 2mm;margin:.8mm 0;color:#004d40}
.card.pch .ncl{color:#a8551a;border-bottom:1.2px solid #e0b88a;margin-top:1.6mm}
.star{border:2px solid #7b3fb0;background:#f6efff;border-radius:7px;padding:1.4mm 3mm;margin:2.5mm 0;font-family:HandleeH;color:#4a1a7a;page-break-inside:avoid}
.cmap{border:1.5px solid #9aa;border-radius:8px;padding:2mm 3mm;margin:2mm 0 3mm}
.cmap .ct{text-align:center;font-family:HandleeH;font-size:9.6pt;color:#1a3a6b;margin-bottom:1.5mm}
.cr{display:flex;margin:1mm 0;page-break-inside:avoid}
.cr .lb{width:27mm;border:2px solid;border-radius:5px;padding:1mm 2mm;font-family:HandleeH;font-size:8.8pt;display:flex;align-items:center}
.cr .ln{flex:1;padding-left:3mm;font-size:8.6pt;line-height:1.28}
.glo{border:1.5px solid #6b7;border-radius:7px;background:#f4faf4;padding:2mm 3mm;margin:4mm 0;font-size:8.4pt}
.glo .gh{font-family:HandleeH;color:#2d6a26;margin-bottom:1mm}.glo .ge{margin:.4mm 0}.glo b{font-style:normal;color:#2d6a26}
'''
CRCOL=['#d32f2f','#e08a1e','#f0b400','#2e8b3a','#1565c0','#6a1b9a','#00838f','#c2185b']
def chapmap(mm):
    center,rows=mm
    h='<div class="cmap"><div class="ct">Chapter map: %s</div>'%e(center)
    for i,(lab,lines) in enumerate(rows):
        c=CRCOL[i%len(CRCOL)]
        h+='<div class="cr"><div class="lb" style="border-color:%s;color:%s">%s</div><div class="ln">%s</div></div>'%(c,c,e(lab),'<br>'.join('→ '+e(a)+((' <i style="color:#667">('+e(b)+')</i>') if b else '') for a,b in lines))
    return h+'</div>'
def fmgrid(rows,head=None,ncert=False):
    h=('<div class="fmh">%s</div>'%head) if head else ''
    h+='<div class="fmg">'
    for r in rows:
        wide=len(r)>3 and r[3]=='wide'
        h+='<div class="fmx%s%s"><div class="fn">%s</div><div class="ff">%s</div>%s</div>'%(' w' if wide or len(r[1])>34 else '',' nc' if ncert else '',r[0],r[1].replace('&lt;','<'),('<div class="fx">%s</div>'%r[2]) if len(r)>2 and r[2] else '')
    return h+'</div>'
def ncert_h(b):
    h='<div class="card pch"><div class="t"><span class="pill">NCERT</span>%s</div><div class="nw"><b>In plain words:</b> %s</div>'%(e(b['ref']),b['why'])
    if b.get('link'): h+='<div class="nw" style="border-color:#6a1b9a;color:#4a148c"><b>Link:</b> %s</div>'%b['link']
    for k in b['blocks']:
        h+='<div class="ncl">%s</div>'%k['h']
        for p in k.get('pts',[]): h+='<div>• %s</div>'%p
        if k.get('fm'): h+=fmgrid(k['fm'],ncert=True)
        if k.get('tbl'): h+=table(k['tbl']['head'],k['tbl']['rows'],k['tbl'].get('cap'))
        if k.get('fig'):
            f=k['fig']; h+=fig('/home/claude/w/eco/'+f[0],f[1])
    for d in b.get('d',[]): h+='<div class="card chk" style="margin-top:1.5mm"><span class="red">NCERT differs:</span> %s <i>(handout/teacher wins in class)</i></div>'%d
    return h+'</div>'
def gloss(ents):
    h='<div class="glo"><div class="gh">🔤 Short forms in these topics <i>(plain-language aids, verify before quoting)</i></div>'
    for a,full,brief in ents: h+='<div class="ge"><b>%s</b> = %s%s</div>'%(e(a),e(full),(' — '+e(brief)) if brief else '')
    return h+'</div>'
