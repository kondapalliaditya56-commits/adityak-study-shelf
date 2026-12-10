"""Copy the built GS-4 pages to the repo root and register the notebook (library.json, index.html libdata, sw.js, search-all.json).
Usage: python3 src-gs4/build.py /tmp/gs4out && python3 src-gs4/register.py /tmp/gs4out"""
import sys, os, re, json, shutil, subprocess
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); OUT = sys.argv[1]
os.chdir(R)
for f in os.listdir(OUT):
    if f.startswith('gs4-') and f.endswith('.html'): shutil.copy(os.path.join(OUT, f), f)
new = json.load(open(os.path.join(OUT, 'gs4-chapters.json'), encoding='utf8'))
lib = json.load(open('library.json', encoding='utf8'))
lib = [n for n in lib if n['id'] != 'gs4-ethics']
i = [k for k, n in enumerate(lib) if n['id'] == 'gs3'][0] + 1
lib.insert(i, new)
txt = json.dumps(lib, ensure_ascii=False)
open('library.json', 'w', encoding='utf8').write(json.dumps(lib, ensure_ascii=False))
ix = open('index.html', encoding='utf8').read()
ix = re.sub(r'(<script type="application/json" id="libdata">).*?(</script>)', lambda m: m.group(1) + txt.replace('</', '<\\/') + m.group(2), ix, count=1, flags=re.S)
open('index.html', 'w', encoding='utf8').write(ix)
sw = open('sw.js', encoding='utf8').read()
m = re.search(r"const V='studyshelf-sr(\d+)'", sw); v = int(m.group(1))
sw = sw.replace(m.group(0), "const V='studyshelf-sr%d'" % (v + 1), 1)
fl = re.search(r'const FILES=(\[.*?\]);', sw, re.S)
files = json.loads(fl.group(1))
for f in sorted(os.listdir('.')):
    if f.startswith('gs4-') and f.endswith('.html') and f not in files: files.append(f)
sw = sw.replace(fl.group(0), 'const FILES=' + json.dumps(files) + ';', 1)
open('sw.js', 'w', encoding='utf8').write(sw)
subprocess.run([sys.executable, 'tools/build_search_all.py'], check=True)
print('registered; sw version', v + 1)
