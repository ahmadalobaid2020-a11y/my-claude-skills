# fit one camera move per frame to the whole picture, ignoring moving people (RANSAC); measured against first frame directly
import cv2,numpy as np
from cfg import *
c=cv2.VideoCapture('film/assets/world.mp4');F=[]
while 1:
    ok,x=c.read()
    if not ok: break
    F.append(cv2.resize(cv2.cvtColor(x,6),(720,1280),interpolation=3))
K=list(S); B=[round(v*R) for v in S.values()]+[len(F)]
for k,n in enumerate(K):
    G=F[B[k]:B[k+1]]; M=np.eye(3); y=[0.]; z=[1.]; inl=[]
    for i in range(1,len(G)):
        q=cv2.goodFeaturesToTrack(G[i-1],1200,.003,6); r,s,_=cv2.calcOpticalFlowPyrLK(G[i-1],G[i],q,None,winSize=(25,25)); o=s[:,0]==1
        A,I=cv2.estimateAffinePartial2D(q[o],r[o],ransacReprojThreshold=.5,maxIters=4000); inl.append(I.mean()); M=np.vstack([A,[0,0,1]])@M
        y.append((M@[360,500,1])[1]-500); z.append(np.hypot(M[0,0],M[1,0]))
    print(n,'up/down',round(float(np.ptp(y)),1),'zoom',round(min(z),3),round(max(z),3),'min inliers',round(min(inl),2))
