import sys; sys.path.insert(0,'../var2')
import numpy as np,soundfile as sf
from timing import V
v,sr=sf.read('../var2/audio/voice2.wav',dtype='float32'); v=v if v.ndim==1 else v.mean(1)
# shot: (length, [(line, time in shot)])
SH={'s1':(6,[('P1',4.2)]),'s3':(4,[('A1',.35),('A1b',1.3)]),'s4':(6,[('R1',.35),('R2',1.75),('R3b',3.8)]),'s5':(5,[('P2',.3),('A2',1.9)]),'s6':(4,[('A4',.3),('R5',2.1)]),'s7':(7,[('R6',.3),('R6b',1.45),('R6c',2.6),('R6d',3.5),('A5',5.75)])}
if __name__=='__main__':
    for n,(d,L) in SH.items():
        x=np.zeros(int(d*sr),'float32')
        for q,t in L:
            i,o,_=V[q]; s=v[int(i*sr):int(o*sr)].copy(); f=int(.012*sr); s[:f]*=np.linspace(0,1,f); s[-f:]*=np.linspace(1,0,f); k=int(t*sr); assert k+len(s)<=len(x),(n,q); x[k:k+len(s)]+=s
        g=.7/np.abs(x).max(); sf.write(n+'.wav',x*g,sr); print(n,d,[(q,t,round(t+V[q][1]-V[q][0],2)) for q,t in L])
