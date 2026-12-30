# -*- coding: utf-8 -*-
"""Full Economy textbook, new rules: python3 book_new.py OUT.pdf  (bookdata from /home/claude/w/bk)"""
import sys, os, re, json, html as H, pickle
BK='/home/claude/w/bk/bookdata.json'; OUTP=sys.argv[1]; ARG=sys.argv[2] if len(sys.argv)>2 else None
sys.path[:0]=['/home/claude/w/eco','/home/claude/w/eco/newd','/home/claude/adityak-study-shelf/src-gov/book','/home/claude/adityak-study-shelf/tools','/home/claude/adityak-study-shelf/src-gov/handnotes']
SRC=open('/home/claude/adityak-study-shelf/src-gov/book/book.py',encoding='utf8').read()
SRC=SRC.replace("\nbuild()\n","\n")
SRC=SRC.replace("HERE = os.path.dirname(os.path.abspath(__file__))","HERE = '/home/claude/adityak-study-shelf/src-gov/book'")
sys.argv=['book.py',BK,OUTP,'full']
G={'__name__':'bookmod','__file__':'/home/claude/adityak-study-shelf/src-gov/book/book.py'}
exec(compile(SRC,'book.py','exec'),G)
import hand_new as HN
CSSB=G['CSS']
CSSB=CSSB.replace('margin:24mm 72mm 23mm 18mm;background:#fff url("%%NOTES%%") no-repeat -18mm -24mm/210mm 297mm;','margin:20mm 40mm 19mm 18mm;background:#fff;')
CSSB=CSSB.replace('@page{margin:20mm 70mm 19mm 18mm;background-position:-18mm -20mm}','')
CSSB+='''
.caa{height:0;position:relative;page-break-after:avoid;page-break-before:avoid}
.ca{box-sizing:border-box;position:absolute;left:151.5mm;top:0;width:33mm;background:#fff7dc;border:1px solid #e2b93b;border-radius:2mm;padding:1.4mm 2mm;font:7.2pt/1.3 Inter,sans-serif;color:#4a3a00}
.ca .h{font-size:5.8pt;letter-spacing:.08em;text-transform:uppercase;color:#a07a00}
.ca .tt{font:700 7.4pt Inter;color:#6b4e00;margin:.4mm 0}
.ca .src{color:#a07a00;font-size:6pt;margin-top:.6mm}
.pillx{display:inline-block;background:#4f9d45;color:#fff;border-radius:2mm;padding:0 2mm;font:600 6.4pt Inter;margin-right:1.6mm;letter-spacing:.04em}
'''
G['CSS']=CSSB
def css(): return CSSB.replace('%%RUNHEAD%%',G['M'].get('running_head','ECONOMY'))
def wrap(body): return '<!doctype html><html lang="en"><head><meta charset="utf-8"><style>%s</style></head><body>%s</body></html>'%(css(),body)
import lxml.html as LH
STOP=HN.STOP
def plain(t): return H.unescape(re.sub(r'<[^>]+>',' ',t if isinstance(t,str) else json.dumps(t)))
def words(t): return HN.words(t)
def item_text(x):
    if isinstance(x,str): return x
    return plain(json.dumps(x,ensure_ascii=False))
def prep(c,cai):
    notes=[x for x in c['notes'] if not (isinstance(x,dict) and ((x.get('h')=='Current affairs') or (x.get('call') and x['call'].get('ca'))))]
    secs=[i for i,x in enumerate(notes) if isinstance(x,dict) and 'h' in x and re.match(r'\d+ · ',x['h'])]
    cands=[i for i in range(len(notes)+1) if i==len(notes) or not isinstance(notes[i],str) or (i>0 and not isinstance(notes[i-1],str))]
    pos={}
    for lab,it in cai:
        kw=words(it['t']+' '+it['t']+' '+it['ctx']+' '+' '.join(it['pts'])); tw=words(it['t']); best=(-1,secs[0] if secs else 0)
        for si,i in enumerate(secs):
            j=secs[si+1] if si+1<len(secs) else len(notes)
            sw=words(' '.join(item_text(x) for x in notes[i:j])); sc=len(kw&sw)+4*len(tw&words(notes[i]['h']))
            if sc>best[0]: best=(sc,i)
        pos[it['id']]=[best[1]+1,it,lab]
    return notes,cands,pos
def with_ca(c,notes,pos):
    ins={}
    for k,(p,it,lab) in pos.items(): ins.setdefault(p,[]).append({'raw':HN.cabox(it,lab)})
    out=[]
    for i in range(len(notes)+1):
        out+=ins.get(i,[])
        if i<len(notes): out.append(notes[i])
    d=dict(c); d['notes']=out; return d
def resolve(c):
    cai=BE.ca_items(c['id'])
    notes,cands,pos=prep(c,cai)
    def nxt(p):
        for x in cands:
            if x>p: return x
        return len(notes)
    for pos_k in pos:
        pos[pos_k][0]=min([x for x in cands if x>=pos[pos_k][0]] or [len(notes)])
    for it_ in range(200):
        cc=with_ca(c,notes,pos)
        d=HN.HTML(string=wrap(G['chapter'](cc)),base_url=G['BASE']).render()
        g=HN.ca_geometry(d); bad=None; byp={}
        for r in g: byp.setdefault(r[0],[]).append(r)
        for p,rs in sorted(byp.items()):
            rs.sort(key=lambda r:r[2])
            for i,r in enumerate(rs):
                if r[3]>=r[4]-4 or (i>0 and r[2]<rs[i-1][3]+2): bad=r; break
            if bad: break
        ids=[r[1] for r in g]; dup=[x for x in ids if ids.count(x)>1]
        if not bad and dup: bad=[r for r in g if r[1]==dup[0]][0]
        if not bad: return cc,len(d.pages),it_,len(g),len(cai)
        pos[bad[1]][0]=nxt(pos[bad[1]][0])
    raise SystemExit('unresolved %s'%c['id'])
import book_export as BE
def lab_fix(h):
    h=re.sub(r'(<div class="[^"]*mn[^"]*">\s*(?:<[^>]+>)*)(Memory aid|Mnemonic)',r'\1earlier memory aid',h)
    h=h.replace('🧠 Memory aid ·','🧠 Earlier memory aid ·').replace('Own memory aid','Earlier memory aid').replace('Memory aid for the order','Earlier memory aid for the order')
    return h
def build(only=None):
    B=G['B']; ALL=G['ALL']
    ids=only or list(ALL)
    done={}
    for cid in ids:
        cf='/home/claude/w/cache/tb%d.pkl'%cid
        if os.path.exists(cf): done[cid]=pickle.load(open(cf,'rb'))
        else:
            r=resolve(ALL[cid]); done[cid]=r; pickle.dump(r,open(cf,'wb'))
        print('ch',cid,'pages',done[cid][1],'ca',done[cid][3],'of',done[cid][4],'iters',done[cid][2],flush=True)
    for cid in ids: ALL[cid]=done[cid][0]
    for p in B['parts']:
        p['chapters']=[ALL.get(c['id'],c) for c in p['chapters']]
    # how-to patch
    G['M']['imprint']=[x.replace('The wide margin on every page is left blank on purpose: use it for current affairs, related data and value-addition points.','The right column carries short current-affairs boxes from your monthly PDFs.') for x in G['M']['imprint']]
    src_how=G['how_to']
    def how2():
        h=src_how(); h=re.sub(r'<tr><td><b>My notes column</b></td><td>.*?</td></tr>','<tr><td><b>Current affairs</b></td><td>Short amber boxes in the right column, placed at the matching topic, from your monthly current-affairs PDFs.</td></tr>',h)
        return h
    G['how_to']=how2
    body=G['cover']()+G['front']()+G['how_to']()+G['toc'](set(ids))
    for p in B['parts']:
        chs=[c for c in p['chapters'] if c['id'] in ids]
        if not chs: continue
        pi=B['parts'].index(p)%2+1
        # reuse part opener from original build by slicing its source is complex: re-create via the original code path
        hx=G['hx']
        body+=('<section class="partop p%d"><svg class="deco" viewBox="0 0 210 297"><circle cx="195" cy="30" r="55" fill="%s" opacity=".55"/><circle cx="10" cy="270" r="60" fill="%s" opacity=".5"/><path d="M0 210 Q105 170 210 210 V297 H0Z" fill="%s" opacity=".35"/></svg><div class="pn">%s</div><h1>%s</h1><div class="rule"></div><p>%s</p></section>')%(pi,*(('#BFE3DA','#F8DDB8','#CBE7E0') if pi==1 else ('#F9D5BD','#CFE0F3','#F8DDB8')),hx(p['label']),hx(p['title']),hx(p['sub']))
        body+=''.join(G['chapter'](c) for c in chs)
    body+=G['back']()
    return body
if __name__=='__main__':
    only=None
    if ARG: only=[int(x) for x in ARG.split(',')]
    body=build(only)
    htm=lab_fix(wrap(body))
    open(OUTP.replace('.pdf','.html'),'w').write(htm)
    HN.HTML(string=htm,base_url=G['BASE']).write_pdf(OUTP); print('wrote',OUTP)
