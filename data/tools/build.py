import re,json,sys,os
sys.path.insert(0,os.path.dirname(__file__))
from cands import load
B={'franklin':(148,'The Autobiography of Benjamin Franklin','Benjamin Franklin'),
'war':(132,'The Art of War','Sun Tzu'),'smiles':(935,'Self-Help','Samuel Smiles'),
'walden':(205,'Walden','Henry David Thoreau'),'emerson':(2944,'Essays: First Series','Ralph Waldo Emerson'),
'med':(55317,'Meditations','Marcus Aurelius'),'ench':(45109,'The Enchiridion','Epictetus'),
'mont':(3600,'Essays of Michel de Montaigne','Michel de Montaigne'),
'pp':(1342,'Pride and Prejudice','Jane Austen'),'mm':(145,'Middlemarch','George Eliot'),
'je':(1260,'Jane Eyre','Charlotte Bronte'),'moby':(2701,'Moby-Dick','Herman Melville'),
'ge':(1400,'Great Expectations','Charles Dickens')}
T={}
def text(k):
    if k not in T:
        t=load(B[k][0]); i=t.find('*** START'); T[k]=t[i+300:]
    return T[k]
def sents(t,pos):
    # sentence start: scan back to previous sentence end
    a=pos
    while a>0:
        m=re.search(r'[.!?]["\']? $',t[max(0,a-3):a])
        if m and re.match(r'["\']?[A-Z]',t[a:a+2]): break
        a-=1
    return a
def build(spec):
    out=[];bad=[]
    for rd,k,date,frag,n in spec:
        t=text(k); frag=frag.lstrip('^') if False else frag; st=frag.startswith('^'); frag=frag.lstrip('^'); p=t.find(frag)
        if p<0: bad.append((k,frag)); continue
        a=p if frag[0].isupper() or frag[0] in '"' and False else sents(t,p)
        a=p if st else sents(t,p)
        e=a
        for _ in range(n):
            m=re.search(r'[.!?]["\']?(?= [A-Z"\']|$)',t[e+1:])
            e=e+1+m.end() if m else len(t)
        s=re.sub(r' \d+\.$','',t[a:e].strip())
        if '[' in s and k=='war': s=s[:s.index(' [')]
        if k=='ench': s=re.sub(r'^[IVXL]+ ','',s)
        if s.count('"')%2:
            s=s[1:] if s.startswith('"') else (s[:-1] if s.endswith('"') else s)
        out.append({'_r':rd,'text':s,'book':B[k][1],'author':B[k][2],'date':date,'_k':k})
    return out,bad
