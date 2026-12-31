import subprocess as sp,numpy as np,librosa,soundfile as sf
FR=24
# clip, first frame, frames
S=[('tie-6-white-pattern.mp4',0,96),('w2.mp4',0,96),('w3.mp4',0,168),('v4.mp4',0,96),('v5.mp4',0,97),('v6.mp4',0,113),('v7.mp4',0,68),('v8.mp4',0,84),('w9.mp4',0,179),('w9.mp4*',179,108)]
st=np.cumsum([0]+[n for *_,n in S])/FR;END=108;X=10
T=dict(zip(['1','2','3','4','5','6','7','8','9','9b','E'],st));print({k:round(float(v),2) for k,v in T.items()})
DUR=T['E']+(END-X)/FR
inp=[];f=''
for i,(c,a,n) in enumerate(S):
    inp+=['-i',c.strip('*')]
    crop='scale=1350:2400:flags=lanczos,crop=1080:1920:140:480,' if '*' in c else 'scale=1080:1920:flags=lanczos,'
    sharp='' if c[0]in'tw' else 'unsharp=5:5:0.4,'
    f+=f'[{i}:v]trim=start_frame={a}:end_frame={a+n},setpts=PTS-STARTPTS,fps=24,{crop}{sharp}setsar=1,format=yuv420p[s{i}];'
inp+=['-i','end.mp4'];k=len(S);f+=''.join(f'[s{i}]' for i in range(k))+f'concat=n={k}:v=1[m];[{k}:v]fps=24,setsar=1,format=yuv420p[e];[m]settb=1/24[m1];[e]settb=1/24[e1];[m1][e1]xfade=transition=fade:duration={X/FR}:offset={T["E"]-X/FR}[v]'
SR=48000;N=int((T['E']+(END-X)/FR)*SR)
ld=lambda p:np.atleast_2d(librosa.load(p,sr=SR,mono=False)[0])*np.ones((2,1))
vo=np.zeros((2,N));fx=np.zeros((2,N))
def put(b,x,t,g=1,fi=.012,fo=.02):
    x=x.copy();a,c=int(fi*SR),int(fo*SR);x[:,:a]*=np.linspace(0,1,a);x[:,-c:]*=np.linspace(1,0,c)
    i=int(t*SR);n=min(x.shape[1],N-i);b[:,i:i+n]+=x[:,:n]*g
nrm=lambda x:x*.13/np.sqrt((x[:,np.abs(x).max(0)>.02]**2).mean())
l1,a2,l2=ld('l1.mp3'),ld('a2.mp3'),ld('l2.mp3');cut=lambda x,a,b:x[:,int(a*SR):int(b*SR)]
g1=.13/np.sqrt((l1[:,np.abs(l1).max(0)>.02]**2).mean());g2=.13/np.sqrt((l2[:,np.abs(l2).max(0)>.02]**2).mean())
put(vo,cut(l1,0,3.78),.2,g1);put(vo,cut(a2,0,3.95),T['2']+.1,g1)
put(vo,cut(l2,.05,7.0),T['3']+.12,g2)
put(vo,cut(l2,7.12,15.2),T['4']+.1,g2)
put(vo,cut(l2,15.42,19.75),T['6']+.2,g2)
put(vo,cut(l2,20.0,22.12),T['7']+.12,g2)
put(vo,cut(l2,22.25,25.2),T['8']+.1,g2)
for a,b,d in((25.30,27.95,.1),(27.95,32.6,.13),(32.6,33.55,.1),(33.55,37.1,.22)):put(vo,cut(l2,a,b),T['9']+a-25.30+d,g2)
for q,c,g,n in(('4','v4.mp4',.9,96),('5','v5.mp4',.7,97),('7','v7.mp4',.8,68),('8','v8.mp4',1.0,84)):
    sp.run(['ffmpeg','-v','error','-y','-i',c,'-ar','48000','-ac','2','t.wav'],check=True);put(fx,ld('t.wav')[:,:int(n/FR*SR)],T[q],g,.05,.12)
m=ld('music.mp3');off=max(0,m.shape[1]/SR-N/SR-.3);m=m[:,int(off*SR):][:,:N];m=np.pad(m,((0,0),(0,N-m.shape[1])));m*=.055/np.sqrt((m**2).mean())
e=np.abs(vo).max(0);w=int(.05*SR);e=np.convolve(e,np.ones(w)/w,'same');d=np.where(e>.01,1,0.);w=int(.6*SR);d=np.clip(np.convolve(d,np.ones(w)/w,'same')*1.5,0,1)
g=1-.45*d;a=int(.6*SR);g[:a]*=np.linspace(0,1,a);a=int(1.2*SR);g[-a:]*=np.linspace(1,0,a)
sf.write('mix_raw.wav',(vo+fx*(1-.4*d)+m*g).T,SR,subtype='FLOAT');sf.write('vo.wav',vo.T,SR)
sp.run('ffmpeg -v error -y -i mix_raw.wav -af "loudnorm=I=-15:TP=-1.5:LRA=11" -ar 48000 mix.wav',shell=True,check=True)
sp.run(['ffmpeg','-v','error','-y',*inp,'-i','mix.wav','-filter_complex',f,'-map','[v]','-map',f'{k+1}:a','-c:v','libx264','-crf','19','-preset','fast','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-shortest','-movflags','+faststart','out.mp4'],check=True)
