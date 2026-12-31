import sys,numpy as np,soundfile as sf
def env(p):
    a=sf.read(p)[0];n=len(a)//80;e=np.log(1e-3+np.sqrt((a[:n*80].reshape(n,80)**2).mean(1)));return np.convolve(e,np.hanning(7)/3,'same')
for c in sys.argv[1:]:
    a,b=env(c+'.c.wav'),env(c+'.r.wav');n=min(len(a),len(b));out=[]
    for t in np.arange(0,n/200-1.2,.4):
        i=int(t*200);q=b[i:i+260];q=q-q.mean();best=max((np.corrcoef(a[i+k:i+k+260],q[:len(a[i+k:i+k+260])])[0,1] if 0<=i+k and i+k+200<len(a) else -1,k) for k in range(-60,61))
        out.append((round(t+.65,2),round(best[1]*.005,3),round(best[0],2)))
    print(c);print(*out,sep='\n')
