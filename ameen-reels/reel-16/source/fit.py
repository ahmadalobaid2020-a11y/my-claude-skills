# start and speed of each recorded line that best match the clip's speech
import numpy as np,librosa,sys,json,cv2
sys.path.insert(0,'../var2'); from timing import V
from vo import SH
sr=16000; v,_=librosa.load('../var2/audio/voice2.wav',sr=sr)
F=lambda y: librosa.power_to_db(librosa.feature.melspectrogram(y=y,sr=sr,n_mels=40,hop_length=160,fmin=150,fmax=6000)+1e-6)
for k in sys.argv[1:]:
    y,_=librosa.load(f'w{k}.wav',sr=sr); Y=F(y)
    for q,_ in SH['s'+k][1]:
        i,o,_=V[q]; X=F(v[int(i*sr):int(o*sr)]); X=np.maximum(X,X.max()-45); R=[]
        for s in np.arange(.7,1.41,.03):
            n=int(X.shape[1]*s); x=cv2.resize(X,(n,40)); x=x-x.mean(1,keepdims=True); xn=np.sqrt((x**2).sum())
            for j in range(0,Y.shape[1]-n+1,2):
                z=Y[:,j:j+n]; z=np.maximum(z,z.max()-45); z=z-z.mean(1,keepdims=True); R.append(((x*z).sum()/(xn*np.sqrt((z**2).sum())+1e-9),j/100,s))
        R.sort(reverse=True); print(k,q,'len',round(o-i,2),[(round(a,2),round(b,2),round(c,2)) for a,b,c in R[:1]])
