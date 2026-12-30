import numpy as np,soundfile as sf,librosa,subprocess
from timing import *
SR=48000;N=int(DUR*SR)
def ld(p): y,_=librosa.load(p,sr=SR,mono=False); return np.vstack([y,y]) if y.ndim==1 else y
vo=np.zeros((2,N));fx=np.zeros((2,N));v=ld('audio/voice.mp3')
def put(b,x,t,g=1):
    i=int(t*SR); n=min(x.shape[1],N-i); b[:,i:i+n]+=x[:,:n]*g
for k,(i,o,t) in V.items():
    s=v[:,int(i*SR):int(o*SR)].copy(); f=int(.012*SR); s[:,:f]*=np.linspace(0,1,f); s[:,-f:]*=np.linspace(1,0,f); put(vo,s,t)
A={n:ld(f'audio/{n}.wav') for n in ['click','stamp','tick','whoosh','success','typing','pop','music']}
pk=lambda n,l: A[n]/np.abs(A[n]).max()*l
for t in(8.0,15.8,23.3,33.85): put(fx,pk('click',.5),t)
put(fx,pk('typing',.28),6.3)
for a,b in Q:
    put(fx,pk('pop',.3),a); 
    for d in(0,.5,1,1.5): put(fx,pk('tick',.42),a+d-.05)
    put(fx,pk('stamp',.85),b+.02)
put(fx,pk('stamp',.6),SAFE+.02); put(fx,pk('success',.4),SAFE+.12)
for t in(5.9,14.3,22.0,29.3): put(fx,pk('whoosh',.4),t-.22)
for t in(2.15,3.75,23.42,30.75,32.0,33.1,39.4,39.85,40.3): put(fx,pk('pop',.26),t)
put(fx,pk('whoosh',.35),35.0); put(fx,pk('pop',.4),35.45); put(fx,pk('success',.35),42.8)
m=A['music'][:,:N]; m=m/np.sqrt((m**2).mean())*.075
e=np.abs(vo).max(0); w=int(.05*SR); e=np.convolve(e,np.ones(w)/w,'same'); d=np.where(e>.015,1,0.); w=int(.25*SR); d=np.convolve(d,np.ones(w)/w,'same')
g=1-.62*np.clip(d*1.6,0,1)
for a,b in Q: g[int(a*SR):int((b)*SR)]*=.55
g[int(45.8*SR):]*=np.linspace(1,0,N-int(45.8*SR))
sp=vo[:,np.abs(vo).max(0)>.02]; vo*= .16/np.sqrt((sp**2).mean())
x=vo+fx*.55+m*g; sf.write('mix_raw.wav',x.T,SR,subtype='FLOAT')
subprocess.run('ffmpeg -v error -y -i mix_raw.wav -af "alimiter=limit=0.8:level=false,loudnorm=I=-15:TP=-1.5:LRA=11" -ar 48000 mix.wav',shell=True,check=True)
