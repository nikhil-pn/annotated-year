import sys,re
sys.path.insert(0,'.')
import build
for a in sys.argv[1:]:
    k,f=a.split('|',1); t=build.text(k); m=re.search(re.escape(f),t,re.I)
    if not m: print(f'## MISS {a}'); continue
    p=build.sents(t,m.start()); print(f'## {a}\n   {t[p:p+330]}')
