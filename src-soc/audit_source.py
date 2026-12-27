# usage: python3 audit_source.py ch/ch02.py FIRST_PDF_PAGE LAST_PDF_PAGE [chapter2range...]
# Lists handout sentences whose fact tokens (numbers, names, longer words) are missing from the chapter.
import sys, os, re, subprocess, importlib.util
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H)
PDF = '/mnt/user-data/uploads/Merged_-_Society__MMP_2027__docx_-_Google_Docs_compressed.pdf'
sp = importlib.util.spec_from_file_location('c', os.path.abspath(sys.argv[1])); m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m)
def toks(s): return re.findall(r'\d+(?:[.,]\d+)*|[A-Za-z]{5,}', s.replace('​', ''))
def stem(w): return w.lower().replace(',', '')[:6]
have = {stem(t) for t in toks(re.sub(r'<[^>]+>', ' ', repr(m.chapter)))}
nums = set(re.findall(r'\d+(?:\.\d+)?', repr(m.chapter).replace(',', '')))
tot = miss = 0; out = []
rng = list(map(int, sys.argv[2:]))
for a, b in zip(rng[::2], rng[1::2]):
    for pg in range(a, b + 1):
        t = subprocess.run(['pdftotext', '-raw', '-f', str(pg), '-l', str(pg), PDF, '-'], capture_output=True, text=True).stdout.replace('​', '')
        t = re.sub(r'MAINS\s+MODULE\s+Society', ' ', t)
        for s in re.split(r'(?<=[.;:])\s+|\n?●|\n?○|\n\d+\.\s', t.replace('\n', ' ')):
            w = toks(s)
            if len(w) < 2: continue
            gone = [x for x in w if (x[0].isdigit() and x.replace(',', '') not in nums) or (not x[0].isdigit() and stem(x) not in have)]
            tot += len(w); miss += len(gone)
            if any(x[0].isdigit() for x in gone) or len(gone) > max(2, 0.3 * len(w)): out.append((pg, gone, s.strip()[:220]))
for o in out: print('p%d MISSING %s :: %s' % o)
print('token coverage %.1f%%, sentences flagged %d' % (100 * (1 - miss / max(1, tot)), len(out)))
