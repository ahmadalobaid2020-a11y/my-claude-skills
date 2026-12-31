import soundfile as sf,numpy as np,subprocess as sp
from scipy.signal import correlate
g=sf.read('g.wav')[0];r=sf.read('r.wav')[0]
def env(a):
    n=len(a)//80;return np.sqrt((a[:n*80].reshape(n,80)**2).mean(1))
a,b=env(g),env(r);a=a-a.mean();b=b-b.mean()
c=correlate(a,b,'full');L=(c.argmax()-len(b)+1)*.005
print('lag s',L,'corr',c.max()/np.sqrt((a*a).sum()*(b*b).sum()))
d=int(round(L*1000));ln=121/24
sp.run(['ffmpeg','-v','error','-y','-i','v1.mp4','-i','l1.mp3','-filter_complex',
f'[0:v]scale=1080:1920:flags=lanczos,unsharp=5:5:0.4[v];[1:a]atrim=0:3.78,afade=t=out:st=3.68:d=0.10,adelay={d}:all=1,loudnorm=I=-16:TP=-1.5,apad,atrim=0:{ln}[a]',
'-map','[v]','-map','[a]','-c:v','libx264','-crf','17','-preset','medium','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-ar','48000','-movflags','+faststart','ameen-2027-message-sample.mp4'],check=True)
