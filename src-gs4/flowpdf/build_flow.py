import json,re,sys,os,html as H
D=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,D)
from weasyprint import HTML
import hwstyle
sys.path.insert(0,os.path.join(D,'..'))
import gs4data
full=gs4data.load()
titles=[(c['id'],c['title']) for p in full['parts'] for c in p['chapters']]
strip=lambda t:re.sub(r'<[^>]+>','',t)
COL={'why':'#1565c0','what':'#00695c','pros':'#2e7d32','issue':'#c62828','way':'#ef6c00','law':'#6a1b9a','case':'#795548','def':'#455a64'}
def kind(l):
    s=l.lower()
    if re.search(r'challenge|threat|limit|issue|trap|problem|criticism',s):return 'issue'
    if re.search(r'significance|importance|why|role|need',s):return 'why'
    if re.search(r'benefit|advantage|pros',s):return 'pros'
    if re.search(r'build|improv|way forward|develop|strategy|aware',s):return 'way'
    if re.search(r'example|case|impact',s):return 'case'
    if re.search(r'thinker|model|law|article',s):return 'law'
    return 'what'
ICO={'why':'?','what':'●','pros':'✔','issue':'⚠','way':'➜','law':'§','case':'★','def':'●'}
TINT={'why':'#e8f1fb','what':'#e6f3f1','pros':'#e9f5ea','issue':'#fdeaea','way':'#fff1e0','law':'#f1e8f7','case':'#f1ebe7','def':'#eceff1'}
TOP=['#e3f2fd','#f3e5f5','#fff3e0','#e8f5e9','#fce4ec','#e0f2f1','#fffde7','#ede7f6']
RC=['#1565c0','#6a1b9a','#ef6c00','#2e7d32','#c62828','#00695c','#b8860b','#4527a0']
def hl(t):
    parts=re.split(r'(<[^>]+>)',t);o=[]
    for p in parts:
        if p.startswith('<'):o.append(p)
        else:o.append(re.sub(r'(?<![\w.])((?:1[0-9]{3}|20[0-9]{2})(?:-\d{2,4})?|\d+(?:\.\d+)?\s?%|\d{2,3}(?:\s?(?:to|-)\s?\d{2,3})?)(?![\w])',r'<mark>\1</mark>',p))
    return ''.join(o)
def li(t):
    t=t.strip()
    m=re.match(r'^(<b>[^<]+</b>)\s*(.*)$',t)
    items=None
    mm=re.match(r'^(.*?:</b>|[^:<]{3,40}:)\s*(.+;.+)$',t)
    if mm and t.count(';')>=2:
        lead=mm.group(1);rest=[x.strip(' .') for x in mm.group(2).split(';') if x.strip()]
        return '<div class="p">%s</div><div class="tk">%s</div>'%(hl(lead),''.join('<div><span class="ck">•</span> %s</div>'%hl(x) for x in rest))
    return '<div class="p">%s</div>'%hl(t)
def tbl(t):
    cp='<div class="tcp">%s</div>'%t['cap'] if t.get('cap') else ''
    h=''.join('<th>%s</th>'%x for x in t['head'])
    r=''.join('<tr>'+''.join('<td>%s</td>'%hl(c) for c in row)+'</tr>' for row in t['rows'])
    return cp+'<table class="tb"><tr>%s</tr>%s</table>'%(h,r)
def mnem(v):
    tiles=''.join('<span class="tile"><b>%s</b><i>%s</i></span>'%(l,strip(x)) for l,x in v['letters'])
    return '<div class="mn"><div class="mt">Memory aid · %s</div><div class="word%s">%s</div><div class="tiles">%s</div><div class="hook">%s</div></div>'%(H.escape(v.get('title') or v.get('word') or v.get('sentence','')),'' if v.get('word') else ' sen',v.get('word') or v.get('sentence',''),tiles,v.get('hook') or v.get('note',''))
W=lambda t:set(w for w in re.findall(r'[a-z]{4,}',strip(t).lower()))
def recallbox(ch,sec_text,used):
    w=W(sec_text);best=[]
    for q,a in ch['recall']:
        if q in used:continue
        s=len(w&W(q+' '+a))/ (len(W(q))+1)
        best.append((s,q))
    best.sort(reverse=True);pick=[q for s,q in best[:2] if s>=.25]
    for q in pick:used.add(q)
    if not pick:return ''
    return '<div class="cr"><b>Cover and recall</b>'+''.join('<div>▢ %s</div>'%H.escape(q) for q in pick)+'</div>'

FIX={'MKSS':'Mazdoor Kisan Shakti Sangathan','NPHCE':'National Programme for Health Care of the Elderly','CA':'Current affairs (label on margin boxes)','UK':'United Kingdom','US':'United States','UN':'United Nations','AI':'Artificial intelligence','IAS':'Indian Administrative Service','IPS':'Indian Police Service','RTI':'Right to Information','RBI':'Reserve Bank of India','UPSC':'Union Public Service Commission','CBI':'Central Bureau of Investigation','CAG':'Comptroller and Auditor General','DBT':'Direct Benefit Transfer','MGNREGA':'Mahatma Gandhi National Rural Employment Guarantee Act','NREGA':'National Rural Employment Guarantee Act','PMJDY':'Pradhan Mantri Jan Dhan Yojana','PMGSY':'Pradhan Mantri Gram Sadak Yojana','PMAY':'Pradhan Mantri Awas Yojana','PKVY':'Paramparagat Krishi Vikas Yojana','BBBP':'Beti Bachao Beti Padhao','GST':'Goods and Services Tax','SEBI':'Securities and Exchange Board of India','NIA':'National Investigation Agency','CEO':'Chief Executive Officer','IMF':'International Monetary Fund','UNICEF':'United Nations Children\'s Fund','WHO':'World Health Organization','EU':'European Union','AU':'African Union','ISRO':'Indian Space Research Organisation','HIV':'Human immunodeficiency virus','IVF':'In vitro fertilisation','COVID':'Coronavirus disease','TV':'Television','HR':'Human resources','PM':'Prime Minister','UNDP':'United Nations Development Programme','UDHR':'Universal Declaration of Human Rights','PYQ':'Previous year question','LBSNAA':'Lal Bahadur Shastri National Academy of Administration','BRICS':'Brazil, Russia, India, China, South Africa','CJI':'Chief Justice of India','NIMHANS':'National Institute of Mental Health and Neuro Sciences','IBM':'International Business Machines','ARC':'Administrative Reforms Commission','CVC':'Central Vigilance Commission','DARPG':'Department of Administrative Reforms and Public Grievances','PFMS':'Public Financial Management System','NDRF':'National Disaster Response Force','DILRMP':'Digital India Land Records Modernization Programme','NAPCC':'National Action Plan on Climate Change','MPLAD':'Members of Parliament Local Area Development','PRAGATI':'Pro-Active Governance and Timely Implementation','NIIF':'National Investment and Infrastructure Fund','ILO':'International Labour Organization','IRCTC':'Indian Railway Catering and Tourism Corporation','MCGM':'Municipal Corporation of Greater Mumbai','UIDAI':'Unique Identification Authority of India','CBDT':'Central Board of Direct Taxes','DMRC':'Delhi Metro Rail Corporation','PDS':'Public Distribution System','CBSE':'Central Board of Secondary Education','MBA':'Master of Business Administration','NGT':'National Green Tribunal','AFSPA':'Armed Forces (Special Powers) Act','SEWA':'Self Employed Women\'s Association','ISKCON':'International Society for Krishna Consciousness','PESA':'Panchayats (Extension to Scheduled Areas) Act','STEM':'Science, technology, engineering and mathematics','DGCA':'Directorate General of Civil Aviation','LGBTQ':'Lesbian, gay, bisexual, transgender, queer','NPHCE':'National Programme for Health Care of the Elderly','BJP':'Bharatiya Janata Party','ASCI':'Advertising Standards Council of India','CCPA':'Central Consumer Protection Authority','ICT':'Information and communication technology','NHA':'National Health Authority','CAT':'Central Administrative Tribunal','NHB':'National Human Rights... see handout','MCI':'Medical Council of India','MTP':'Medical Termination of Pregnancy','CSR':'Corporate social responsibility','TRP':'Television rating point','NEP':'National Education Policy','NSA':'National Security Act','NJAC':'National Judicial Appointments Commission','ICC':'International Criminal Court','CSV':'Creating Shared Value','NFRA':'National Financial Reporting Authority','LODR':'Listing Obligations and Disclosure Requirements','JAM':'Jan Dhan, Aadhaar, Mobile','PSG':'Public Service Guarantee','CCS':'Central Civil Services','AIS':'All India Services','NHB':'National Highways... '}
FIX.pop('NHB',None)
FIX.update({'EI':'Emotional intelligence','EQ':'Emotional quotient','IQ':'Intelligence quotient','ICICI':'ICICI Bank','PS':'Public Services (as in Draft PS Bill 2007)'})
OVR={2:{'SC':'Supreme Court'},6:{'SC':'Scheduled Castes','ST':'Scheduled Tribes','EC':'Election Commission','IT':'Information technology','DG':'Director General','UP':'Uttar Pradesh','IES':'Indian Engineering Service'},8:{'BC':'Before Christ','BCE':'Before Common Era'},9:{'IL':'Infrastructure Leasing','FS':'Financial Services (IL&FS)'},1:{}}
SKIP={'ID','II','APJ','KISAN','NHB'}
def shortforms(ch):
    txt=strip(json.dumps({k:ch[k] for k in ('notes','simple','terms','recall','traps','lens','visuals')},ensure_ascii=False))
    found=set(re.findall(r'(?<![A-Za-z.&])([A-Z]{2,7})(?![A-Za-z&])',txt))
    inl={}
    for m in re.finditer(r"([A-Z][A-Za-z'’,\- ]{4,80}?)\s*\(([A-Z]{2,8})\)",txt):
        ph,ab=m.group(1).strip(),m.group(2);w=ph.split()
        ini=''.join(x[0] for x in w if x[0].isupper())
        if ab in ini or ini.endswith(ab[:max(2,len(ab)-1)]): inl[ab]=' '.join(w[-len(ab)-2:]) if len(w)>len(ab)+2 else ph
    out=[];unres=[]
    for a in sorted(found):
        if a in SKIP:continue
        v=OVR.get(ch['id'],{}).get(a) or FIX.get(a) or inl.get(a)
        if v: out.append((a,v))
        else: unres.append(a)
    return out,unres
UNRES={}
def render(ch):
    notes=ch['notes'];topics=[];cur=None
    for n in notes:
        if isinstance(n,dict) and 'h' in n:
            cur={'h':n['h'],'items':[]};topics.append(cur)
        else:
            if cur is None:cur={'h':'Overview','items':[]};topics.append(cur)
            cur['items'].append(n)
    mn=[v for v in ch['visuals'] if v.get('type')=='mnemonic']
    placed=set();used=set();body='';tn=0
    for i,t in enumerate(topics):
        tn+=1;k=kind(t['h']);c=COL[k];bg=TINT[k]
        s='<div class="topic" style="background:%s;border-left:4px solid %s;--c:%s"><div class="th"><span class="bd" style="background:%s">%d</span>%s</div>'%(bg,c,c,c,tn,strip(t['h']))
        s+='<div class="chip" style="background:%s">%s %s</div>'%(COL[k],ICO[k],{'why':'Why it matters','what':'What','pros':'Benefits','issue':'Issues','way':'Way forward','law':'Law','case':'Case','def':'What'}[k])
        txt=t['h']
        for n in t['items']:
            if isinstance(n,str):s+=li(n);txt+=' '+n
            elif 'tbl' in n:s+=tbl(n['tbl']);txt+=' '+json.dumps(n['tbl'])
            elif 'alert' in n:s+='<div class="al">⚠ %s</div>'%n['alert']
            elif 'ca' in n:s+='<div class="note"><span class="tg">Current affairs</span> %s</div>'%n['ca']
            elif 'call' in n:s+='<div class="tchr"><span class="tg">%s</span> %s</div>'%(n['call']['tag'],' '.join(n['call']['body']))
        for v in mn:
            if id(v) in placed:continue
            a=v.get('after') or ''
            if a and a.lower() in (t['h']+' '+json.dumps(t['items'])).lower():
                s+=mnem(v);placed.add(id(v))
        s+=recallbox(ch,txt,used)+'</div>'
        body+=s
    for v in mn:
        if id(v) not in placed:body+=mnem(v)
    return body
def opener(ch):
    o='<div class="opn"><div class="pl">Priority <b class="pr%s">%s</b> &nbsp;·&nbsp; PYQ years: %s &nbsp;·&nbsp; %s</div>'%(ch['priority'],{'H':'High','M':'Medium','L':'Low'}[ch['priority']],H.escape(ch['pyqs']),ch['pages'])
    o+='<div class="sw"><b>In simple words</b>'+''.join('<div class="p">%s</div>'%re.sub(r'\*\*(.+?)\*\*',r'<b>\1</b>',x) for x in ch['simple'])+'</div>'
    o+='<table class="tb"><tr><th>Word you need first</th><th>Meaning</th></tr>'+''.join('<tr><td><b>%s</b></td><td>%s</td></tr>'%(a,b) for a,b in ch['terms'])+'</table>'
    o+='<div class="one"><b>One line to carry:</b> %s</div>'%ch['remember']
    L=ch['lens']
    o+='<table class="tb"><tr><th>Prelims hooks</th><th>Mains hooks</th></tr>'
    from itertools import zip_longest
    o+=''.join('<tr><td>%s</td><td>%s</td></tr>'%(a or '',b or '') for a,b in zip_longest(L['prelims'],L['mains']))+'</table>'
    if L.get('close'):o+='<div class="one">%s</div>'%L['close']
    return o+'</div>'
def mindmaps(ch):
    o=''
    for v in ch['visuals']:
        if v.get('type')=='mindmap':
            o+='<div class="mm"><div class="mt">%s</div><div class="mc">%s</div><div class="mb">%s</div></div>'%(H.escape(v.get('title','')),v['center'],''.join('<div class="br"><b>%s</b>%s</div>'%(b['t'],''.join('<div>• %s</div>'%x for x in b['c'])) for b in v['branches']))
        elif v.get('type')=='flow':
            o+='<div class="mm"><div class="mt">Flow: %s</div><div class="fl">%s</div></div>'%(H.escape(v.get('title','')),''.join('<div class="st"><b>%s</b>%s</div>'%(st[0],''.join('<div>%s</div>'%x for x in st[1:])) for st in v['steps']))
    return o
def tail(ch):
    t='<h3 class="ce">Traps and the exam-hall rule</h3>'+''.join('<div class="al"><b>%s · %s</b><br>%s<br><i>%s</i></div>'%(x['k'],x['t'],x['d'],x['r']) for x in ch['traps'])
    t+='<h3 class="ce">Recall table</h3><table class="tb rc"><tr><th>Question</th><th>Answer</th></tr>'+''.join('<tr><td>%s</td><td>%s</td></tr>'%(hl(q),hl(a)) for q,a in ch['recall'])+'</table>'
    t+='<h3 class="ce">PYQs</h3>'
    if 'pyq' in ch:
        pq=''
        for g in ch['pyq']['groups']:
            for m in g.get('mains',[]):pq+='<tr><td>%s</td><td>Mains</td><td>%s</td></tr>'%(m['year'],H.escape(m['q']))
        t+='<div class="p">%s</div><table class="tb"><tr><th>Year</th><th>Paper</th><th>Question</th></tr>%s</table>'%(H.escape(ch['pyq'].get('intro','')),pq)
    else:t+='<div class="p">%s</div>'%H.escape(ch['pyqs'])
    t+='<h3 class="ce">Self-test</h3><table class="tb">'+''.join('<tr><td>%d. %s<br>%s</td><td style="width:14%%">Ans: %s</td></tr>'%(i+1,q['q'],' &nbsp; '.join('(%s) %s'%('abcd'[j],o) for j,o in enumerate(q['o'])),'abcd'[q['a']]) for i,q in enumerate(ch['quiz']))+'</table>'
    sf,un=shortforms(ch);UNRES[ch['id']]=un
    t+='<div class="sf"><b>Short forms in this chapter (plain-language aids; verify against your class notes)</b>'+''.join('<div><b>%s</b> = %s</div>'%kv for kv in sf)+'</div>'
    return t
chips=''.join('<span class="lg" style="background:%s">%s %s</span>'%(COL[k],ICO[k],n) for k,n in [('why','Why'),('what','What'),('pros','Pros'),('issue','Issues'),('way','Way forward'),('law','Law'),('case','Case')])
rev='<div class="rev">Revise: '+''.join('<span>☐ Day %s</span>'%d for d in (1,3,7,21,45))+'</div><div class="leg">%s <mark>highlight = years, numbers</mark> · ▢ cover and recall · answers in the table at chapter end</div>'%chips
CSS=hwstyle.css('handlee','')+'''
@page{size:A4;margin:14mm 42mm 14mm 19mm;@bottom-right{content:"GS4 Ethics · Flow-style notes · " counter(page);font-size:8pt;color:#666}}
body{font-size:10.6pt;line-height:1.32}
.cov{page:cover;break-after:page;height:297mm;width:210mm;background:linear-gradient(160deg,#fffdf5 0%,#eef7f4 55%,#e3f0ec 100%);padding:12mm;box-sizing:border-box;text-align:center}
.frame{height:273mm;border:2.4pt solid #c9a24d;padding:2.2mm;box-sizing:border-box}.inner{height:100%;border:.8pt solid #1a5f6e;box-sizing:border-box;position:relative;padding-top:26mm}
.ctop{font-size:10pt;letter-spacing:3pt;color:#1a5f6e}.gp4{font-family:HandleeH;font-size:15pt;letter-spacing:5pt;color:#1a237e;margin-top:5mm}.orn{color:#c9a24d;font-size:10pt;margin:12mm 0 4mm;letter-spacing:2pt}
.rule{height:1.4pt;background:#1a5f6e;margin:4mm 40mm}.rule.g{background:#c9a24d;margin:6mm 55mm}
.cov h1{font-family:HandleeH;font-size:84pt;letter-spacing:12pt;color:#1a237e;margin:6mm 0 0;line-height:1;padding-left:12pt}.sub{font-size:22pt;color:#b07f1e;margin:4mm 0 0;font-family:HandleeH}
.topics{font-size:11pt;line-height:1.9;color:#37474f;margin:10mm 0}.ed{display:inline-block;border:1.2pt solid #1a5f6e;color:#1a5f6e;padding:1.6mm 8mm;letter-spacing:3pt;font-size:10.5pt;margin-top:6mm}
.cband{position:absolute;left:0;right:0;bottom:0;background:#1a5f6e;color:#fff;padding:5mm 0;font-family:HandleeH;font-size:14pt;letter-spacing:2pt}.cband span{display:block;font-size:8.6pt;letter-spacing:1pt;color:#cfe6e0;margin-top:1mm;font-family:HandleeM}
@page cover{margin:0;@bottom-right{content:none}}
.keyb{text-align:left;margin:0 8mm;border:1.4px solid #c9a24d;border-radius:5px;background:#fff;padding:4mm 6mm}.kh{font-family:HandleeH;font-size:13pt;color:#1a237e;margin-bottom:2mm}
.kr{display:block;margin:1.4mm 0;font-size:10.4pt}.ks{display:inline-block;width:6mm;height:6mm;line-height:6mm;border-radius:50%;color:#fff;text-align:center;font-size:9pt;margin-right:3mm}.kr b{display:inline-block;width:34mm}.kr i{font-style:normal;color:#666}
.kn{font-size:9pt;color:#795548;margin-top:2.5mm}.cfoot{position:absolute;bottom:0;left:0;right:0;font-size:8.6pt;color:#777}
.inote{margin-top:10mm;font-size:9pt;color:#666}
.idx{break-after:page;padding:6mm 0}.ihd{font-family:HandleeH;font-size:26pt;color:#1a237e;text-align:center;letter-spacing:5pt}
.ph{margin:7mm 0 1.5mm;font-family:HandleeH;font-size:11pt;color:#00695c;letter-spacing:1pt;border-bottom:1px solid #9bb;padding-bottom:.6mm}
.ix{display:block;padding:1.8mm 0;font-size:13pt;color:#111;text-decoration:none}.ix.off{color:#8a8a8a}.ix .n{display:inline-block;width:8mm;height:8mm;line-height:8mm;border-radius:50%;background:#e3ece9;color:#1a237e;text-align:center;font-size:11pt;margin-right:4mm;font-family:HandleeH}.ix:not(.off) .n{background:#1a237e;color:#fff}
a.ix::after{content:leader(".") " " target-counter(attr(href),page);color:#1a237e}
.opn{margin:2mm 0}.pl{font-size:10pt;color:#37474f;margin:1mm 0}.prH{color:#c62828}.prM{color:#ef6c00}.prL{color:#2e7d32}.sw{background:#fffde7;border-left:3px solid #c9a24d;padding:1mm 3mm;margin:2mm 0}.one{background:#e8eaf6;border-left:3px solid #1a237e;padding:.8mm 3mm;margin:2mm 0;font-size:10pt}.mm{border:1.4px solid #1a5f6e;border-radius:4px;padding:1.5mm 3mm;margin:2mm 0;break-inside:avoid}.mc{text-align:center;font-family:HandleeH;font-size:15pt;color:#1a237e}.mb{display:grid;grid-template-columns:1fr 1fr 1fr;gap:1.5mm;font-size:9pt}.br{border:1px solid #9bb;border-radius:3px;padding:.5mm 1.5mm;background:#f4fafa}.br b{display:block;color:#00695c}.fl{display:flex;flex-wrap:wrap;gap:1.5mm}.st{border:1px solid #9bb;border-radius:3px;padding:.5mm 2mm;font-size:9pt}.st b{display:block;color:#c62828}.cn{display:block;font-size:10pt;letter-spacing:3pt;color:#00695c;text-transform:uppercase}.ct{break-before:page;font-size:22pt;color:#1a237e;border-bottom:2px solid #1a237e;margin:0 0 1mm}
.rev{font-size:9.5pt;color:#555;margin:1mm 0}.rev span{margin-right:4mm}.leg{font-size:8.6pt;color:#795548;margin-bottom:3mm}
.lg{color:#fff;border-radius:3px;padding:0 1.6mm;margin-right:1.2mm;font-size:8.6pt}
mark{background:#fff176;color:inherit;padding:0}
.topic{border-radius:3px;padding:2mm 3mm 1.5mm;margin:3.5mm 0}
.th{font-size:18pt;line-height:1.1;color:var(--c);font-family:HandleeH;break-after:avoid;margin-bottom:1.5mm}
.bd{display:inline-block;width:8mm;height:8mm;border-radius:50%;color:#fff;font-size:13pt;text-align:center;line-height:8mm;margin-right:2.5mm;vertical-align:middle}
.chip{display:inline-block;color:#fff;border-radius:3px;padding:0 2mm;font-size:11pt;margin:.5mm 0 1mm;break-after:avoid;font-family:HandleeH}
.p{text-align:justify;hyphens:auto;margin:.8mm 0}.tk{column-count:2;column-gap:6mm;margin:.4mm 0 1mm 3mm}.tk div{break-inside:avoid;padding-left:3mm;text-indent:-3mm}.ck{color:var(--c);font-weight:bold}
table.tb{width:100%;border-collapse:collapse;font-size:9.6pt;margin:1.5mm 0;background:#fff}.tb th{background:#dcebe7;border:1px solid #9bb;padding:.6mm 1.6mm;text-align:left}.tb td{border:1px solid #bbb;padding:.5mm 1.6mm;vertical-align:top}.tb tr{break-inside:avoid}
.al{background:#ffebee;border-left:3px solid #c62828;padding:.8mm 2mm;margin:1.5mm 0;font-size:9.6pt}
.tchr{background:#fff3e0;border-left:4px solid #ef6c00;border-radius:3px;padding:.8mm 2mm;margin:1.5mm 0;font-size:9.8pt;text-align:justify}.tcp{font-family:HandleeH;color:#1a5f6e;font-size:10pt;margin:1.5mm 0 0;break-after:avoid}.note{background:#fff8e1;border-radius:3px;padding:.8mm 2mm;margin:1.5mm 0;font-size:9.8pt;text-align:justify}.tg{color:#8d6e00;font-family:HandleeH;font-size:8.6pt}
.mn{background:#eaf4f1;border:1.4px solid #00695c;border-radius:4px;padding:1.5mm 2.5mm;margin:2mm 0;break-inside:avoid}.mt{font-size:8.6pt;color:#00695c}.word{font-family:HandleeH;font-size:24pt;color:#c62828;letter-spacing:3pt;line-height:1.1}
.word.sen{font-size:13pt;letter-spacing:0}
.tiles{display:flex;flex-wrap:wrap;gap:1.4mm;margin:1mm 0}.tile{background:#fff;border:1px solid #9bb;border-radius:3px;padding:0 1.6mm;font-size:9pt}.tile b{color:#c62828;font-size:12pt;margin-right:1mm}.tile i{font-style:normal}.hook{font-size:9.6pt;color:#1a237e}
.cr{border:1.4px dashed #6a1b9a;border-radius:4px;background:#faf5fc;padding:1mm 2.5mm;margin:2mm 0 .5mm;break-inside:avoid;font-size:9.8pt;color:#4a148c}
.sf{border:1.4px solid #455a64;border-radius:4px;padding:1.5mm 3mm;margin-top:5mm;font-size:9.6pt;column-count:2;break-inside:avoid}.sf>b{column-span:all;display:block;color:#455a64}.sf div{break-inside:avoid}
h3.ce{color:#1a237e;font-size:15pt;margin:5mm 0 1mm;break-after:avoid}
'''

KEY=[('why','Why it matters','reasons, significance, role'),('what','What it is','definitions, types, meaning'),('pros','Benefits','advantages, gains'),('issue','Issues','challenges, threats, limits'),('way','Way forward','how to build or fix'),('law','Law and thinkers','models, authorities'),('case','Cases and examples','real examples, impact')]
key=''.join('<div class="kr"><span class="ks" style="background:%s">%s</span><b>%s</b><i>%s</i></div>'%(COL[k],ICO[k],n,d) for k,n,d in KEY)
cov=('<div class="cov"><div class="frame"><div class="inner">'
 '<div class="ctop">UPSC CIVIL SERVICES EXAMINATION &nbsp;·&nbsp; MAINS 2027</div>'
 '<div class="gp4">GENERAL STUDIES &nbsp; PAPER IV</div><div class="orn">◆ &nbsp; ◆ &nbsp; ◆</div>'
 '<h1>ETHICS</h1><div class="sub">Integrity and Aptitude</div><div class="rule g"></div>'
 '<div class="topics">Human Interface &nbsp;·&nbsp; Attitude &nbsp;·&nbsp; Aptitude &nbsp;·&nbsp; Emotional Intelligence<br>Moral Thinkers &nbsp;·&nbsp; Public Service Values &nbsp;·&nbsp; Probity in Governance</div>'
 '<div class="ed">STUDY NOTES &nbsp;·&nbsp; SAMPLE CHAPTER</div>'
 '<div class="cband">Personal Study Edition<span>Built from the Sarrthi IAS Mains Module on Ethics</span></div>'
 '</div></div></div>')
kp='<div class="idx"><div class="ihd">HOW TO READ THESE NOTES</div><div class="rule g"></div><div class="keyb"><div class="kh">Colours</div>%s<div class="kn">A topic card takes the colour of its job, so one glance tells you whether you are reading a reason, a definition, an issue or a fix.</div></div><div class="keyb" style="margin-top:6mm"><div class="kh">Marks</div><div class="kr"><mark>yellow</mark> years, numbers and amounts</div><div class="kr">▢ Cover and recall: cover the answer and say it aloud; answers are in the recall table at chapter end</div><div class="kr">Revise strip: tick Day 1, 3, 7, 21, 45</div></div></div>'%key

rows=''
pgs=[]
for p in full['parts']:
    rows+='<div class="ph">%s &nbsp;·&nbsp; %s</div>'%(p['label'],p['title'])
    for c in p['chapters']:
        rows+='<a class="ix" href="#ch%d"><span class="n">%d</span><span class="tt">%s</span></a>'%(c['id'],c['id'],c['title'])
idx='<div class="idx"><div class="ihd">CONTENTS</div><div class="rule g"></div>%s</div>'%rows
bodies=''
for p in full['parts']:
    for c in p['chapters']:
        bodies+='<div id="ch%d" class="ct"><span class="cn">Chapter %d</span>%s</div>%s%s%s%s%s'%(c['id'],c['id'],c['title'],rev,opener(c),mindmaps(c),render(c),tail(c))
html='<html><head><style>%s</style></head><body>%s%s%s%s</body></html>'%(CSS,cov,idx,kp,bodies)
r=HTML(string=html,base_url='.').render();print(len(r.pages))
r.write_pdf((sys.argv[1] if len(sys.argv)>1 else '/home/claude/work/GS4-Ethics-Flow-Style-Notes-Full.pdf'))
print('UNRESOLVED',UNRES)
