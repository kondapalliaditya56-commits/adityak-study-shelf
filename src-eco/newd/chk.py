import subprocess,re,sys
def check(pdf,thr_x=484,col_cnt=None):
    n=int(re.search(r'Pages:\s+(\d+)',subprocess.run(['pdfinfo',pdf],capture_output=True,text=True).stdout).group(1))
    x=subprocess.run(['pdftotext','-bbox',pdf,'-'],capture_output=True,text=True).stdout
    pages=x.split('<page ')[1:]; tot=0; bad=[]
    for i,pg in enumerate(pages,1):
        W=[(float(a),float(b),float(c),float(d),w) for a,b,c,d,w in re.findall(r'xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">([^<]*)<',pg)]
        col=[w for w in W if w[0]>=thr_x]
        if not col: continue
        tot+=sum(1 for w in col if w[4]=='CURRENT')
        mx=max(w[2] for w in col)*.3528; my=max(w[3] for w in col)*.3528; mi=min(w[0] for w in col)*.3528
        body=[w for w in W if w[0]<thr_x]; bx=max(w[2] for w in body)*.3528 if body else 0
        cs=sorted(col,key=lambda w:(w[1],w[0]))
        cont = 'CURRENT' not in [w[4] for w in cs[:3]]
        ov=0
        for a in range(len(col)):
            for b in range(a+1,len(col)):
                A,B=col[a],col[b]
                if min(A[2],B[2])-max(A[0],B[0])>1 and min(A[3],B[3])-max(A[1],B[1])>1.5: ov+=1
        if mx>206 or my>284 or ov or bx>171 or cont: bad.append((i,round(mx),round(my),ov,round(bx),'CONT' if cont else ''))
    print(pdf,'pages',n,'CA boxes seen',tot,'problem pages',bad)
check('/home/claude/w/eco_hand_new.pdf'); check('/home/claude/w/eco_textbook_new.pdf')
