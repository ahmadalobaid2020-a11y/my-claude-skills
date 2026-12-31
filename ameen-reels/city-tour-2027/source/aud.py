# message voice + music only (no office sounds)
import re,subprocess as sp
s=open('../ny/film.py').read();i=s.index("for q,c,g,n in((");j=s.index("m=ld('music.mp3')");s=s[:i]+s[j:]
from scipy.ndimage import uniform_filter1d as uf
s=s.replace("np.convolve(e,np.ones(w)/w,'same')",'uf(e,w)').replace("np.convolve(d,np.ones(w)/w,'same')",'uf(d,w)')
s=s.split("sf.write('mix_raw.wav'")[0]
import os;os.chdir('../ny');exec(s)
L=47*SR
x=(vo+m*g)[:,:L].copy();x=np.pad(x,((0,0),(0,L-x.shape[1])));k=int(1.2*SR);x[:,-k:]*=np.linspace(1,0,k)
sf.write('../city/raw.wav',x.T,SR,subtype='FLOAT')
sp.run('ffmpeg -v error -y -i ../city/raw.wav -af loudnorm=I=-15:TP=-1.5:LRA=11 -ar 48000 ../city/mix.wav',shell=True,check=True)
