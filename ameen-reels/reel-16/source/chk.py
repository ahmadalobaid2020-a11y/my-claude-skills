import cv2,numpy as np,sys,librosa
from cfg import *; from world import BG,W,H
c=cv2.VideoCapture('film/assets/world.mp4');F=[]
while 1:
    ok,x=c.read()
    if not ok: break
    F.append(cv2.resize(cv2.cvtColor(x,6),(W,H),interpolation=3))
K=list(S)+['e']; B=[round(v*R) for v in S.values()]+[len(F)]
BG=dict(BG); BG['4']=[(0,0,720,420)]; BG['5']=[(0,0,720,480)]; BG['6']=[(0,300,200,480),(530,300,720,480)]; BG['8']=[(0,560,170,700),(560,330,720,400)]; BG['7']=[(0,250,720,420)]; BG['1b']=[(0,760,250,860),(560,860,720,900),(600,360,720,470)]; BG['1c']=[(0,900,720,1280)]
for k,n in enumerate(K[:-1]):
    G=F[B[k]:B[k+1]]; m=np.zeros((H,W),np.uint8)
    for a,b,p,q in BG[n]: m[b:q,a:p]=255
    y=[0.]; 
    for i in range(1,len(G)):
        q=cv2.goodFeaturesToTrack(G[i-1],600,.003,5,mask=m); r,s,_=cv2.calcOpticalFlowPyrLK(G[i-1],G[i],q,None,winSize=(25,25)); y.append(y[-1]+float(np.median((r-q)[s[:,0]==1][:,0,1])))
    print(n,'background up/down range px of 1280:',round(np.ptp(y),1),end=' | ')
m,sr=librosa.load('mix.wav',sr=16000); print()
