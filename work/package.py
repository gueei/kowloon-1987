"""Pack the game project and precomputed assets, excluding caches and saves."""
from pathlib import Path
import zipfile
import hashlib
import os
root = Path(__file__).resolve().parent
os.chdir(root)
out = root.parent/'outputs'
out.mkdir(exist_ok=True)
target = out/'Kowloon 1987 - source.zip'
prefix = 'After Closing/'
entries = {}
def add(file, key=None):
    path = Path(file)
    entries[prefix+(key or 'work/'+str(path))] = path
for f in ['README.md','PUZZLES.md']:
    add(f if Path(f).exists() else Path('..')/f,f)
for f in sorted(root.glob('research-*.md')) or sorted((root.parent/'research').glob('*.md')):
    add(f,'research/'+f.stem.removeprefix('research-')+'.md')
for folder in ['src','assets']:
    for f in sorted(Path(folder).iterdir()):
        if f.is_file() and f.suffix in ('.js','.html','.css','.webp','.bin','.woff2','.sha'):
            add(f)
for f in ['build.mjs','package.json','package-lock.json','guide.mjs','guide.html','package.py','art/bake.sh','art/bake.cpp','art/materials.py','art/subset.py']:
    add(f)
for name in ['counter','chair','approach']:
    add('art/gallery-'+name+'.jpg')
for test in ['play','benchmark','solve','return','device','touch','offline','gallery','qa-agent','export','guide','interactions','preview','puzzles','collisions','portals']:
    f = Path('tests')/(test+'.mjs')
    if f.is_file(): add(f)
for p in ['three','@fontsource/barlow','@fontsource/barlow-condensed','@fontsource/lxgw-wenkai-tc','@fontsource/noto-serif-tc']:
    add('node_modules/'+p+'/LICENSE','third-party/'+p.split('/')[-1]+'-LICENSE.txt')
for f in ['PERFORMANCE.md']:
    doc = Path(f) if Path(f).exists() else Path('..')/f
    if doc.is_file(): add(doc,f)
for name in ['perf-balanced','perf-low','perf-high','collisions','reachable']:
    f=Path('art')/(name+'.json')
    if not f.is_file(): f=Path('../benchmarks')/f.name
    if f.is_file(): add(f,'benchmarks/'+f.name)
with zipfile.ZipFile(target,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=9) as z:
    for k, file in sorted(entries.items()):
        z.write(file,k)
with zipfile.ZipFile(target) as z:
    assert z.testzip() is None
    for name in z.namelist():
        if name.endswith(('.mjs','.md','.js','.py','.css','.sh')):
            assert (b'/Use'+b'rs/') not in z.read(name), name
    print(target.name,len(z.namelist()),'files',f'{target.stat().st_size/1048576:.2f} MiB')
for f in sorted(out.iterdir()):
    if f.is_file(): print(hashlib.sha256(f.read_bytes()).hexdigest(),f.name)
