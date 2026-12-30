import sys; sys.path.insert(0,'.')
import numpy as np,soundfile as sf,librosa,subprocess
from cfg import *
import os
sys.path.insert(0,'../var2'); import timing
SR=48000;N=int(DUR*SR)
def ld(p): y,_=librosa.load(p,sr=SR,mono=False); return np.vstack([y,y]) if y.ndim==1 else y
vo=np.zeros((2,N));amb=np.zeros((2,N));fx=np.zeros((2,N))
def put(b,x,t,g=1):
    i=int(t*SR); n=min(x.shape[1],N-i); b[:,i:i+n]+=x[:,:n]*g
v=ld('../var2/audio/voice2.wav')
for q,(n,x,k) in L.items():
    i,o,_=timing.V[q]; sf.write('t0.wav',v[:,int(i*SR):int(o*SR)].T,SR); subprocess.run(['ffmpeg','-v','error','-y','-i','t0.wav','-af',f'rubberband=tempo={1/k:.4f},apad=pad_dur=0.05','t1.wav'],check=True) if abs(k-1)>.02 else os.replace('t0.wav','t1.wav')
    y=ld('t1.wav')[:,:int((o-i)*k*SR)+1200]; f=int(.012*SR); y[:,:f]*=np.linspace(0,1,f); y[:,-f:]*=np.linspace(1,0,f); put(vo,y,T[q])
KICKS=[K1,K2]; CHEERS=[(NET,S['2']+.5-NET),(at('7',5.0),END+.6-at('7',5.0))]
A={n:ld(f'../var2/audio/{n}.wav') for n in ['click','stamp','success','pop','music','cheer','kick','whoosh']}
pk=lambda n,l: A[n]/np.abs(A[n]).max()*l
# sound of the clips without speech
a0,b0=17/24,84/24; subprocess.run(['ffmpeg','-v','error','-y','-ss',str(a0),'-t',str(b0-a0),'-i','v2.mp4','-af','atempo=1.25','-ar','48000','-ac','2','t.wav'],check=True); x=ld('t.wav'); e=int(.03*SR); x[:,:e]*=np.linspace(0,1,e); x[:,-e:]*=np.linspace(1,0,e); put(amb,x/np.abs(x).max()*.4,S['2'])
put(fx,pk('click',.5),SEND-.05)
for t in KICKS: put(fx,pk('kick',.9),t); put(fx,pk('whoosh',.3),t+.05)
for t,d in CHEERS:
    c=pk('cheer',.5)[:,SR:SR+int(d*SR)].copy(); f=int(.5*SR); g=int(.1*SR); c[:,:g]*=np.linspace(0,1,g); c[:,-f:]*=np.linspace(1,0,f); put(fx,c,t)
# steady low crowd bed under the pitch shots
bed=pk('cheer',.09)[:,SR:]; 
for a_,b_ in((0,NET),(S['3'],S['4']),(S['5'],at('7',5.0))):
    n=int((b_-a_)*SR); x=np.tile(bed,(1,n//bed.shape[1]+1))[:,:n].copy(); f=int(.08*SR); x[:,:f]*=np.linspace(0,1,f); x[:,-f:]*=np.linspace(1,0,f); put(fx,x,a_)
put(fx,pk('stamp',.8),NG+.1); put(fx,pk('stamp',.45),GO+.1); put(fx,pk('success',.35),END+.1)
for t in [T[q]+d for q,d in(('R1',.55),('R2',.75),('R3b',.8),('R6',.15),('R6b',.15),('R6c',.15),('R6d',.15))]: put(fx,pk('pop',.26),t)
m=np.tile(A['music'],(1,N//A['music'].shape[1]+1))[:,:N]; m=m/np.sqrt((m**2).mean())*.06
e=np.abs(vo).max(0); w=int(.05*SR); e=np.convolve(e,np.ones(w)/w,'same'); d=np.where(e>.015,1,0.); w=int(.2*SR); d=np.clip(np.convolve(d,np.ones(w)/w,'same')*1.6,0,1)
g=1-.6*d; i=int((DUR-1.5)*SR); g[i:]*=np.linspace(1,0,N-i)
wh=slice(int((S['2']+1.0)*SR),int((S['2']+2.0)*SR)); g[wh]*=.5
sp=vo[:,np.abs(vo).max(0)>.02]; vo*=.16/np.sqrt((sp**2).mean())
x=vo+(fx*.55+amb)*(1-.65*d)+m*g; sf.write('mix_raw.wav',x.T,SR,subtype='FLOAT')
subprocess.run('ffmpeg -v error -y -i mix_raw.wav -af "alimiter=limit=0.8:level=false,loudnorm=I=-15:TP=-1.5:LRA=11" -ar 48000 mix.wav',shell=True,check=True)
