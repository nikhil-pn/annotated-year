import re,sys
def load(id):
    t=open(f'/home/nikhil/projects/annotated-year/data/sources/pg{id}.txt',encoding='utf-8').read()
    t=t.replace('_','')
    for a,b in [('‘',"'"),('’',"'"),('“','"'),('”','"')]: t=t.replace(a,b)
    return re.sub(r'\s+',' ',t)
if __name__=='__main__':
    id=sys.argv[1]; pat=re.compile(sys.argv[2],re.I); n=int(sys.argv[3]) if len(sys.argv)>3 else 15
    t=load(id); t=t[t.find('*** START'):][2000:]; c=0
    for m in re.finditer(r'[A-Z"][^.!?]{60,330}[.!?]"?',t):
        s=m.group(0)
        if pat.search(s):
            print('-',s); c+=1
            if c>=n: break
