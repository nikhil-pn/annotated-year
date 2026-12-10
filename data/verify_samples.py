"""Verify every sample highlight appears verbatim in its Project Gutenberg source.
Run: python3 -I data/verify_samples.py   (sources in data/sources/, gitignored)
Whitespace is collapsed, curly/straight quotes normalised, and Gutenberg _italic_ markers ignored."""
import json,re,sys,pathlib
D=pathlib.Path(__file__).resolve().parent
SRC={'The Autobiography of Benjamin Franklin':[148],'The Art of War':[132],'Self-Help':[935],'Walden':[205],
'Essays: First Series':[2944],'Meditations':[55317],'The Enchiridion':[45109],'Essays of Michel de Montaigne':[3600],
'Pride and Prejudice':[1342],'Middlemarch':[145],'Jane Eyre':[1260],'Moby-Dick':[2701],'Great Expectations':[1400]}
def norm(t):
    for a,b in (('‘',"'"),('’',"'"),('“','"'),('”','"')): t=t.replace(a,b)
    return re.sub(r'\s+',' ',t.replace('_','')).strip()
cache={}
def src(book):
    if book not in cache: cache[book]=' '.join(norm((D/'sources'/f'pg{i}.txt').read_text(encoding='utf-8')) for i in SRC[book])
    return cache[book]
miss=0; tot=0; seen={}
for f in sorted((D/'samples').glob('*.json')):
    j=json.loads(f.read_text(encoding='utf-8')); hs=j['highlights']
    books=set(h['book'] for h in hs); bad=0
    for h in hs:
        tot+=1; t=norm(h['text'])
        seen.setdefault((t,h['book'],h['author']),set()).add(j['slug'])
        if t not in src(h['book']):
            bad+=1; miss+=1; print('MISS',f.name,h['date'],h['book'],'|',t[:90])
    n=len(hs); lens=[len(h['text']) for h in hs]
    print(f'{f.name}: {n} highlights, {len(books)} books, dates {min(h["date"] for h in hs)}..{max(h["date"] for h in hs)}, len {min(lens)}-{max(lens)}, misses {bad}')
shared=[k for k,v in seen.items() if len(v)>1]
print('shared passages (identical text+book+author in 2 readers):',len(shared))
for k,v in seen.items():
    if len(v)>1: print('  ',sorted(v),k[1],'|',k[0][:60])
print('TOTAL',tot,'MISSES',miss)
sys.exit(1 if miss else 0)
