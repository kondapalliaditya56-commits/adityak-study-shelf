# -*- coding: utf-8 -*-
"""Full Economy handwritten notes in the hybrid design. python3 hand_new.py OUT.pdf [1,2,..]"""
import sys, re, html as H, importlib, json
sys.path[:0]=['/home/claude/w/eco','/home/claude/w/eco/hand','/home/claude/w/eco/newd','/home/claude/adityak-study-shelf/src-gov/handnotes','/home/claude/adityak-study-shelf/tools']
import hand_eco as HE, book_export as BE
import hwlib, hwstyle
from weasyprint import HTML
import lxml.html as LH
def e(t): return H.escape(str(t),quote=False)
OVR='''
@page{size:A4;margin:12mm 40mm 14mm 19mm;background:#fff;@bottom-right{content:none}@bottom-center{content:"Economy · Handwritten Revision Notes · " counter(page);font-family:HandleeM;font-size:7.5pt;color:#9aa}}
body{background:#fff}
.k,.pk .k{background:none!important;padding:0}
.ttl{font-family:HandleeH!important;font-weight:normal;font-size:21pt!important;color:#12514b!important;border:0!important;border-bottom:2px solid #1e7f74!important;border-radius:0!important;box-shadow:none!important;background:none!important;text-align:left!important;padding:0 0 2mm!important;margin:0 0 2mm!important;display:block}
.rev{font-family:HandleeM;font-size:7.6pt;color:#666;margin:0 0 2.5mm}.rev span{border:1px solid #bbb;border-radius:3px;padding:0 3mm;margin-left:2mm}
.hookline{font-family:HandleeM;color:#12514b;margin:0 0 3mm}
.sec,.sec.c1,.sec.c2,.sec.c3,.sec.c4,.sec.c5,.sec.c6{font-family:HandleeH!important;font-size:12.6pt!important;color:#1a3a6b!important;border:1.6px solid #1a3a6b!important;border-radius:14px!important;box-shadow:none!important;background:#fbfcff!important;padding:.8mm 5mm!important;margin:5mm 0 2.5mm!important}
.sh{color:#1a3a6b!important;border-bottom:1.4px solid #1a3a6b!important}
.und{background:#e8f4f1!important;border:1.3px solid #1e7f74!important;border-radius:7px!important;color:#222!important}.und .t{color:#12514b!important}
.eg{background:#eef8ec!important;border:1.3px solid #4f9d45!important;border-radius:7px!important;color:#222!important}.eg .t{color:#2d6a26!important}
.hk{background:#f6efff!important;border:2px solid #7b3fb0!important;border-radius:7px!important;color:#4a1a7a!important}
.cb{border-radius:7px!important}
.cb.alert{background:#fdf0f0!important;border:1.3px solid #d05050!important;color:#4a1010!important}.cb.alert .t{color:#b02a2a!important}
.cb.key{background:#eef3fd!important;border:1.3px solid #4a76d1!important;color:#12264a!important}.cb.key .t{color:#1a3a6b!important}
.cb.teacher{background:#fff3e3!important;border:1.3px solid #e08a1e!important;color:#3a2200!important}.cb.teacher .t{color:#a85d00!important}
.cb.note{background:#eef3fd!important;border:1.3px dashed #4a76d1!important}
.mnc{background:#e6f3f0!important;border:1.3px solid #1e7f74!important;border-radius:8px!important}.mnc .mh{color:#12514b!important}
.mnc .big{color:#9a5a00!important}.mnc .tile{border:1px solid #1e7f74!important;border-radius:4px!important}.mnc .tile b{color:#12514b!important}
.pill{display:inline-block;background:#4f9d45;color:#fff;border-radius:9px;padding:0 2.4mm;font-size:7.4pt;margin-right:2mm;font-family:HandleeM}
.num{border:1.3px solid #1e7f74!important;background:#f3faf8!important}.num .nh{color:#12514b!important}.num .nl{border-color:#1e7f74!important}
.glo{border:1.4px solid #6b7!important;background:#f4faf4!important;color:#222!important}.glo .gh{color:#2d6a26!important}.glo b{color:#2d6a26!important}.glo u{color:#222!important}
.pq .yr{background:#8a63c4!important}
th{background:#0f4f48!important;color:#fff!important}
.caa{height:0;position:relative;page-break-after:avoid;page-break-before:avoid}
.ca{box-sizing:border-box;position:absolute;left:150.5mm;top:0;width:33mm;background:#fff7dc;border:1px solid #e2b93b;border-radius:4px;padding:1.4mm 2mm;font-size:7.2pt;line-height:1.26;color:#4a3a00;font-family:HandleeM}
.ca .h{font-size:6.2pt;letter-spacing:.4px;text-transform:uppercase;color:#a07a00}
.ca .tt{font-family:HandleeH;font-size:7.8pt;color:#6b4e00;margin:.4mm 0}
.ca .src{color:#a07a00;font-size:6.4pt;margin-top:.6mm}
'''
def cabox(it,label):
    pts=it['pts']; short=pts[0] if pts else ''
    tag={'P':'Prelims','M':'Mains','PM':'Prelims + Mains'}.get(it.get('tag'),'')
    return '<div class="caa" data-ca="%s"><div class="ca" data-id="%s"><div class="h">Current affairs · %s</div><div class="tt">%s</div><div>%s</div><div style="margin-top:.6mm">%s</div><div class="src">CA %s</div></div></div>'%(
        e(it["id"]),e(it["id"]),tag,e(HE.plain(it['t'])),e(it['ctx']),e(short),e(label))
STOP=set('the and for with from that this which into are was were has have been their its over under about between'.split())
def words(t): return {w for w in re.findall(r'[a-z]{5,}',HE.plain(t).lower()) if w not in STOP}
def pick_section(blocks,secidx,it):
    kw=words(it['t']+' '+it['t']+' '+it['ctx']+' '+' '.join(it['pts']))
    tw=words(it['t'])
    best=(-1,None)
    for si,(i,title) in enumerate(secidx):
        j=secidx[si+1][0] if si+1<len(secidx) else len(blocks)
        txt=' '.join(HE.plain(b) for b in blocks[i:j])
        sw=words(txt); sc=len(kw&sw)+4*len(tw&words(title))
        if sc>best[0]: best=(sc,i)
    return best[1]
def split_blocks(hch):
    m=re.match(r'(<div class="chap"[^>]*>)(.*)</div>$',hch,flags=re.S)
    wrap,inner=m.group(1),m.group(2)
    par=LH.fragment_fromstring(inner,create_parent='div')
    blocks=[]
    for ch in par:
        s=LH.tostring(ch,encoding='unicode',with_tail=False); 
        blocks.append(s)
    return wrap,blocks
def mod_header(n,title,remember,wrap_html):
    return wrap_html
def chapter_blocks(cid):
    c=importlib.import_module('ch%d'%cid).c
    ch=BE.chapter(c,extras=False)
    ch['notes']=[x for x in ch['notes'] if not (isinstance(x,dict) and ((x.get('h')=='Current affairs') or (x.get('call') and x['call'].get('ca'))))]
    ch['visuals']=[v for v in ch['visuals'] if v.get('type')!='mindmap']
    layer=importlib.import_module('layer%d'%cid)
    try:
        nm=importlib.import_module('ncert%d'%cid); layer.NCX=nm.NC; layer.NCSRC=nm.SRC
        for a in ('NCMAP','NCQ','NCKEY','NCONLY'): setattr(layer,a,getattr(nm,a,None))
    except ImportError: pass
    hch,ents,miss=HE.chapter_html(ch,layer)
    if miss: print('unexpanded',cid,miss)
    wrap,blocks=split_blocks(hch)
    # header
    title=ch['title'].split(':')[0]
    blocks[0]='<div class="ttl">Chapter %d · %s</div>'%(cid,e(ch['title']))
    blocks.insert(1,'<div class="rev">Revise: <span>Day 1 ☐</span><span>Day 3 ☐</span><span>Day 7 ☐</span><span>Day 21 ☐</span><span>Day 45 ☐</span></div><div class="hookline">Chapter: %s</div>'%e(ch['remember']))
    # mnemonic label
    blocks=[re.sub(r'🧠 Memory aid( \(order matters\))? · ','<span class="pill">earlier memory aid</span> \\g<0>'.replace('\\g<0>','') ,b) if 'class="mnc"' in b else b for b in blocks]
    blocks=[b.replace('Own memory aid (not from the handout)','Earlier memory aid (not from the handout)') for b in blocks]
    blocks=[b.replace('Own memory aid','Earlier memory aid').replace('Memory aid for the order','Earlier memory aid for the order').replace('Memory aid made from','Earlier memory aid made from') for b in blocks]
    return wrap,blocks,BE.ca_items(cid)
def place(blocks,cai):
    secidx=[(i,HE.plain(b)) for i,b in enumerate(blocks) if b.startswith('<div class="sec') and re.search(r'>\d+ · ',HE.plain(b)[:6] and b)]
    secidx=[(i,t) for i,t in secidx if re.match(r'\s*\d+ · ',t)]
    pos={}
    for lab,it in cai:
        pos[it['id']]=(pick_section(blocks,secidx,it)+1,it,lab)
    return pos
def assemble(wrap,blocks,pos):
    ins={}
    for k,(p,it,lab) in pos.items(): ins.setdefault(p,[]).append(cabox(it,lab))
    out=[]
    for i,b in enumerate(blocks):
        out.append(b)
        out+=ins.get(i+1-1+1-1+0,[]) if False else []
    # insertion index p means: insert before block p
    out=[]
    for i,b in enumerate(blocks):
        out+=ins.get(i,[]); out.append(b)
    out+=ins.get(len(blocks),[])
    return wrap+''.join(out)+'</div>'
def css_all():
    return hwlib.CSS+hwstyle.css('handlee','')+HE.CSS+HE.NCCSS+HE.FMCSS+OVR
def render(htmlbody):
    return HTML(string='<html><head><meta charset="utf-8"><style>%s</style></head><body>%s</body></html>'%(css_all(),htmlbody),base_url='/home/claude/w/eco/').render()
def ca_geometry(doc):
    res=[]
    for pi,page in enumerate(doc.pages):
        pb=page._page_box
        bottom=pb.content_box_y()+pb.height
        def walk(b):
            el=getattr(b,'element',None)
            if el is not None and el.get('class')=='ca' and b.__class__.__name__=='AbsolutePlaceholder':
                h=b.height+b.padding_top+b.padding_bottom+2*0.75
                res.append((pi,el.get("data-id"),b.position_y,b.position_y+h,bottom)); return
            for ch in getattr(b,'children',[]) or []: walk(ch)
        walk(pb)
    return res
def resolve(cid):
    wrap,blocks,cai=chapter_blocks(cid)
    pos=place(blocks,cai)
    for it_ in range(200):
        doc=render(assemble(wrap,blocks,pos))
        g=ca_geometry(doc)
        bad=None
        byp={}
        for r in g: byp.setdefault(r[0],[]).append(r)
        for p,rs in sorted(byp.items()):
            rs.sort(key=lambda r:r[2])
            for i,r in enumerate(rs):
                if r[3]>=r[4]-4 : bad=r; break
                if i>0 and r[2]<rs[i-1][3]+2: bad=r; break
            if bad: break
        # also page splits: same id appearing twice
        ids=[r[1] for r in g]
        dup=[x for x in ids if ids.count(x)>1]
        if not bad and dup: bad=[r for r in g if r[1]==dup[0]][0]
        if not bad:
            return assemble(wrap,blocks,pos),len(doc.pages),it_,len(g),len(cai)
        k=bad[1]; p,it,lab=pos[k]; pos[k]=(p+1,it,lab)
    raise SystemExit('unresolved %s'%cid)
COVER=('<div class="cov"><div class="s">UPSC CSE 2027 · GS Foundation</div><h1>ECONOMY</h1><div class="s">Handwritten revision notes · hybrid design</div>'
 '<div><span class="bx">Complete · 13 chapters · NCERT integrated</span></div><div class="t">Built from the Sarrthi IAS Economy handout (Aditya Kalia) with PYQs from your sheets.<br>Every fact of the handout is kept. Plain-words boxes, boxed formulas, NCERT boxes, examples, memory aids, short forms and current affairs in the right column.<br>The left binding margin and the right column are kept for your own use.<br><br>Personal study edition · for printing</div></div>')
HOWTO=('<div class="chap"><div class="ttl">HOW TO READ THESE NOTES</div><table class="howto"><tr><th>Box</th><th>What it gives you</th></tr>'
 '<tr><td><b>Understand it first</b> (teal)</td><td>The idea in everyday words, before the technical notes.</td></tr>'
 '<tr><td><b>Example</b> (green)</td><td>The handout’s own worked numbers, or a labelled practice picture.</td></tr>'
 '<tr><td><b>Formulas of this section</b> (yellow, blue shadow)</td><td>Every formula boxed: cover and recall.</td></tr>'
 '<tr><td><b>NCERT</b> (peach)</td><td>NCERT’s extra view, with red “NCERT differs” lines where it disagrees; the handout and teacher win in class.</td></tr>'
 '<tr><td><b>Check</b> (red), <b>Class note</b> (orange), <b>Note</b> (blue)</td><td>Handout alerts and traps, the teacher’s additions, and plain notes.</td></tr>'
 '<tr><td><b>Remember</b> (purple)</td><td>One line to hold the section.</td></tr>'
 '<tr><td><b>earlier memory aid</b> (teal card)</td><td>Mnemonics built earlier from the handout’s own lists; none are the teacher’s.</td></tr>'
 '<tr><td><b>Current affairs</b> (amber, right column)</td><td>Short boxes from your monthly current-affairs PDFs, placed at the matching topic.</td></tr>'
 '<tr><td><b>Short forms</b></td><td>At the end of every chapter: every abbreviation used, expanded.</td></tr></table></div>')
def build(chs,out):
    body=[COVER,'@@INDEX@@',HOWTO]; tot=0
    for cid in chs:
        import os,pickle
        cf='/home/claude/w/cache/hn%d.pkl'%cid
        if os.path.exists(cf): h,np,iters,ng,nc=pickle.load(open(cf,'rb'))
        else:
            h,np,iters,ng,nc=resolve(cid); os.makedirs('/home/claude/w/cache',exist_ok=True); pickle.dump((h,np,iters,ng,nc),open(cf,'wb'))
        body.append(h); tot+=np
        print('ch',cid,'pages',np,'ca placed',ng,'of',nc,'iters',iters,flush=True)
    full=''.join(body); items=[]
    for m in re.finditer(r'<div class="chap" id="(c[^"]+)"><div class="ttl">(.*?)</div>|<div class="sec c\d" id="(s[^"]+)">(.*?)</div>',full,flags=re.S):
        if m.group(1): items.append(('ch',m.group(1),re.sub(r'<[^>]+>|&nbsp;',' ',m.group(2)).strip()))
        else: items.append(('sec',m.group(3),re.sub(r'<[^>]+>','',m.group(4)).strip()))
    ix='<div class="chap idx"><div class="ttl">INDEX</div><p class="idn">Chapters and their sections, with page numbers. In the PDF viewer the bookmarks panel gives the same list as tap-to-jump links.</p>'
    for k,i,t in items: ix+='<a class="ix ix%s" href="#%s">%s</a>'%({'ch':'c','sec':'s'}[k],i,t)
    ix+='</div>'
    full=full.replace('@@INDEX@@',ix).replace('Own memory aid','Earlier memory aid').replace('Memory aid for the order','Earlier memory aid for the order').replace('Memory aid made from','Earlier memory aid made from')
    IDX='.idx{page-break-after:always}.idn{font-size:.85em;opacity:.7;margin:1mm 0 3mm}a.ix{display:block;color:inherit;text-decoration:none;line-height:1.35}a.ix::after{content:leader(dotted) target-counter(attr(href),page)}a.ixc{font-weight:700;font-size:1.08em;margin-top:2.6mm}a.ixs{padding-left:6mm;font-size:.92em}.ttl{bookmark-level:1;bookmark-label:content()}.sec{bookmark-level:2;bookmark-label:content()}.idx .ttl{bookmark-level:none}.cov .s,.howto{bookmark-level:none}'
    htm='<html><head><meta charset="utf-8"><style>%s%s</style></head><body>%s</body></html>'%(IDX,css_all(),full)
    open(out.replace('.pdf','.html'),'w').write(htm)
    d=HTML(string=htm,base_url='/home/claude/w/eco/').render(); print('pages',len(d.pages)); d.write_pdf(out)
if __name__=='__main__':
    chs=[int(x) for x in sys.argv[2].split(',')] if len(sys.argv)>2 else list(range(1,14))
    build(chs,sys.argv[1])
