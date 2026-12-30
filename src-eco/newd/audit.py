import sys,re,subprocess,html as H,importlib
sys.path[:0]=['/home/claude/w/eco','/home/claude/w/eco/hand','/home/claude/adityak-study-shelf/src-gov/handnotes','/home/claude/adityak-study-shelf/tools']
import book_export as BE
def norm(t): return re.sub(r'[^a-z0-9]','',H.unescape(t).lower())
def pdft(p): return norm(subprocess.run(['pdftotext',p,'-'],capture_output=True,text=True).stdout)
hand=pdft('/home/claude/w/eco_hand_new.pdf'); book=pdft('/home/claude/w/eco_textbook_new.pdf')
shelf={}
for n in range(1,14):
    shelf[n]=norm(re.sub(r'<[^>]+>',' ',open('/home/claude/adityak-study-shelf/eco-ch%02d.html'%n,encoding='utf8').read()))
sh=''.join(shelf.values())
items=[]
for n in range(1,14):
    ch=importlib.import_module('ch%d'%n); c=[v for k,v in vars(ch).items() if hasattr(v,'secs')][0]
    L=importlib.import_module('layer%d'%n)
    for s in c.secs:
        t=s['title']
        if re.match(r'\d+ · ',t): items.append(('section',n,t.split(' · ',1)[1][:40]))
    for k,v in (L.SEC.items() if hasattr(L,'SEC') else []):
        for m in v.get('mn') or []: items.append(('mnemonic',n,(m.get('title') or '')[:40]))
    for k,v in (getattr(L,'FM',{}) or {}).items():
        for r in v: items.append(('formula',n,r[0][:30]))
    try:
        N=importlib.import_module('ncert%d'%n)
        for k,bl in N.NC.items():
            for b in bl:
                items.append(('ncert-ref',n,re.sub(r'<[^>]+>','',b['ref'])[:40]))
                for d in b.get('d',[]): items.append(('ncert-differs',n,re.sub(r'<[^>]+>','',d)[:45]))
    except Exception as ex: pass
    for lab,it in BE.ca_items(n): items.append(('current-affairs',n,re.sub(r'<[^>]+>','',it['t'])[:40]))
miss={'hand':[],'book':[],'shelf':[]}; cnt=0
for kind,n,txt in items:
    if len(norm(txt))<4: continue
    cnt+=1; q=norm(txt)
    if q not in hand: miss['hand'].append((kind,n,txt))
    if q not in book: miss['book'].append((kind,n,txt))
    if q not in shelf[n] and q not in sh: miss['shelf'].append((kind,n,txt))
print('items checked',cnt)
for k,v in miss.items():
    print(k,'missing',len(v))
    for x in v[:25]: print('   ',x)
