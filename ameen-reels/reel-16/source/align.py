# find when each recorded line is spoken in the clip's own sound
import numpy as np,librosa,sys,subprocess,soundfile as sf
sys.path.insert(0,'../var2'); from timing import V
from vo import SH
sr=16000; v,_=librosa.load('../var2/audio/voice2.wav',sr=sr)
def F(y): return librosa.power_to_db(librosa.feature.melspectrogram(y=y,sr=sr,n_mels=48,hop_length=160,fmin=150,fmax=6000)+1e-6)
for k in sys.argv[1:]:
    subprocess.run(['ffmpeg','-v','error','-y','-i',f'v{k}.mp4','-ar','16000','-ac','1','a.wav']); y,_=librosa.load('a.wav',sr=sr); Y=F(y)
    for q,t in SH['s'+k][1]:
        i,o,_=V[q]; X=F(v[int(i*sr):int(o*sr)]); x=X-X.mean(1,keepdims=True); n=x.shape[1]; best=[]
        for j in range(Y.shape[1]-n+1):
            z=Y[:,j:j+n]; z=z-z.mean(1,keepdims=True); best.append((x*z).sum()/np.sqrt((x**2).sum()*(z**2).sum()))
        j=int(np.argmax(best)); print(k,q,'asked',t,'found',round(j/100,2),'score',round(best[j],2))
