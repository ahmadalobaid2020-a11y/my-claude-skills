# intro: soft air, a rush through the window, and the film's own music leading in; then the film's sound untouched
import numpy as np,librosa,soundfile as sf
from scipy.signal import butter,sosfilt
SR=48000;F=9.5;D=14.25;ld=lambda p:np.atleast_2d(librosa.load(p,sr=SR,mono=False)[0])*np.ones((2,1))
mix=ld('../ny/mix.wav');raw=ld('../ny/mix_raw.wav');mu=ld('../ny/music.mp3');N=mix.shape[1];k=int(47*SR);g=np.sqrt((mix[:,k:k+SR]**2).mean()/(raw[:,k:k+SR]**2).mean())
off=int(max(0,mu.shape[1]/SR-N/SR-.3)*SR);lev=.055/np.sqrt((mu[:,off:off+N]**2).mean())*g
n=int(D*SR);T=np.arange(n)/SR;out=np.zeros((2,n+N));out[:,n:]=mix
x=int(.6*SR);L=off;lead=mu[:,off-L:off+x]*lev;L2=L;s=n-L2
f=np.ones(L2+x);a=int(1.0*SR);f[:a]=np.sin(np.linspace(0,np.pi/2,a));f[-x:]=np.linspace(1,0,x);d=int(.5*SR);f[L2-d:L2]*=np.linspace(1,.55,d);f[L2:]*=.55
out[:,s:s+L2+x]+=lead*f
A=int((D-L/SR+2.2)*SR)
# start the earlier music where its beat lines up with the lead-in at the crossfade
h=480;en=lambda y:np.maximum(np.diff(np.log(1e-6+np.sqrt((y[:,:y.shape[1]//h*h].mean(0).reshape(-1,h)**2).mean(1)))),0)
em=en(mu);w0=400;q=em[(off-L)//h:(off-L)//h+w0];best=max(range(300,2000),key=lambda f:np.corrcoef(em[f+int((D-L/SR)*100):][:w0],q)[0,1] if f+int((D-L/SR)*100)+w0<len(em) else -1)
a0=best*h;print('earlier music from',best/100,'s, beat match',np.corrcoef(em[best+int((D-L/SR)*100):][:w0],q)[0,1].round(2));pre=mu[:,a0:a0+A]*lev;w=np.ones(A);c=int(1.6*SR);w[:int(.7*SR)]=np.linspace(0,1,int(.7*SR));w[-c:]*=np.cos(np.linspace(0,np.pi/2,c));out[:,:A]+=pre*w*.66
r=np.random.default_rng(3);wn=r.normal(0,1,(2,n+SR));bp=lambda x,a,b:sosfilt(butter(2,[a,b],'band',fs=SR,output='sos'),x)
air=bp(wn,120,700);air/=air.std();out[:,:n]+=air[:,:n]*.026*(1-np.exp(-T*2))*(1+.35*np.sin(T*1.3)+.2*np.sin(T*2.9+1))*np.where(T<F,np.clip((F-T)/.5,.12,1),.12*np.clip((D-T)/2,0,1))
t=np.arange(n+SR)/SR;hi=bp(wn,350,2600);hi/=hi.std();lo=bp(wn,60,260);lo/=lo.std();e=np.where(t<F-.12,np.exp((t-(F-.12))*1.7),np.exp(-(t-(F-.12))*5));out[:,:n+SR]+=(hi*.040+lo*.06)*e*np.clip((t-3.6)/2.4,0,1)
sf.write('full3.wav',np.clip(out,-.9,.9).T,SR);print('peak',np.abs(out).max().round(2),'length',out.shape[1]/SR)
