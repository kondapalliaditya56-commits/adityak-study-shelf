"""Register the GS1 Society notebook on the Study Shelf. Usage: python3 src-soc/register.py OUTDIR"""
import sys, os, re, json, shutil, subprocess
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); OUT = sys.argv[1]
os.chdir(R)
for f in os.listdir(OUT):
    if f.startswith('gs1soc-') and f.endswith('.html'): shutil.copy(os.path.join(OUT, f), f)
for f in os.listdir('src-soc/img'): shutil.copy('src-soc/img/' + f, 'img/' + f)
new = json.load(open(os.path.join(OUT, 'gs1soc-chapters.json'), encoding='utf8'))
lib = [n for n in json.load(open('library.json', encoding='utf8')) if n['id'] != 'gs1-society']
i = [k for k, n in enumerate(lib) if n['id'] == 'sociology'][0]
lib.insert(i, new)
txt = json.dumps(lib, ensure_ascii=False)
open('library.json', 'w', encoding='utf8').write(txt)
ix = open('index.html', encoding='utf8').read()
ix = re.sub(r'(<script type="application/json" id="libdata">).*?(</script>)', lambda m: m.group(1) + txt.replace('</', '<\\/') + m.group(2), ix, count=1, flags=re.S)
open('index.html', 'w', encoding='utf8').write(ix)
sw = open('sw.js', encoding='utf8').read()
m = re.search(r"const V='studyshelf-sr(\d+)'", sw); v = int(m.group(1))
sw = sw.replace(m.group(0), "const V='studyshelf-sr%d'" % (v + 1), 1)
fl = re.search(r'const FILES=(\[.*?\]);', sw, re.S); files = json.loads(fl.group(1))
for f in sorted(os.listdir('.')):
    if f.startswith('gs1soc-') and f.endswith('.html') and f not in files: files.append(f)
sw = sw.replace(fl.group(0), 'const FILES=' + json.dumps(files) + ';', 1)
open('sw.js', 'w', encoding='utf8').write(sw)
subprocess.run([sys.executable, 'tools/build_search_all.py'], check=True)
print('registered; sw version', v + 1)
