import sys,json,collections
sys.path.insert(0,'/home/nikhil/projects/annotated-year/data/tools')
import build,spec
o,bad=build.build(spec.S)
for b in bad: print('MISS',b)
for x in o:
    L=len(x['text'])
    if L<60 or L>420: print('LEN',L,x['_r'],x['date'],x['text'][:150])
if '-v' in sys.argv:
    for x in o: print(x['_r'][:2],x['date'],L:=len(x['text']),x['text'][:110])
if '-w' in sys.argv:
    P={'builder':('The Builder','A founder and engineer who spends the year learning how to make things happen, then learns to slow down and protect his time.'),
    'novelist':('The Novelist','A devoted fiction reader who starts the year with drawing-room comedies and ends it deep in obsession, solitude and regret.'),
    'stoic':('The Stoic','A philosophy reader who begins with ancient duty and mortality, then wanders toward the self-trust and solitude of Montaigne, Thoreau and Emerson.')}
    slug={'builder':'the-builder','novelist':'the-novelist','stoic':'the-stoic'}
    for r,(n,per) in P.items():
        hs=sorted([x for x in o if x['_r']==r],key=lambda x:x['date'])
        d={'slug':slug[r],'readerName':n,'persona':per,'highlights':[{k:x[k] for k in('text','book','author','date')} for x in hs]}
        json.dump(d,open(f'/home/nikhil/projects/annotated-year/data/samples/{slug[r]}.json','w'),ensure_ascii=False,indent=1)
        print(r,len(hs))
