import cv2,numpy as np,subprocess,sys
from cfg import *
from multiprocessing import Pool
cv2.setNumThreads(1); W,H=720,1280
def rd(f):
    c=cv2.VideoCapture(f);F=[]
    while 1:
        ok,x=c.read()
        if not ok: return F
        F.append(x)
# parts of the picture that are background in the shots that need fixing
BG={'1d':[(0,560,130,900),(590,560,720,900),(0,0,720,330)],'2':[(0,60,170,1000),(0,0,720,90)],'3':[(0,60,110,480),(600,60,720,900),(0,0,720,110)],'8':[(0,300,150,900),(600,60,720,560),(470,0,720,260)]}
def track(F,n):
    m=np.zeros((H,W),np.uint8)
    for x0,y0,x1,y1 in BG[n]: m[y0:y1,x0:x1]=255
    g=[cv2.cvtColor(x,6) for x in F]; M=np.eye(3); T=[M]
    for i in range(1,len(g)):
        q=cv2.goodFeaturesToTrack(g[i-1],900,.003,5,mask=m); r,st,_=cv2.calcOpticalFlowPyrLK(g[i-1],g[i],q,None,winSize=(25,25)); k=st[:,0]==1
        A,_=cv2.estimateAffinePartial2D(q[k],r[k],ransacReprojThreshold=.5,maxIters=5000); M=np.vstack([A,[0,0,1]])@M; T.append(M)
    return np.array(T)
def fixes(F,n,mode):
    T=track(F,n); sc=np.hypot(T[:,0,0],T[:,1,0])
    if mode=='lock':
        r=int(np.argmax(sc)); X=[T[r]@np.linalg.inv(t) for t in T]
    else:   # keep the zoom, hold the horizon
        X=[]
        for t in T:
            a=np.array([360,640,1.]); d=(t@a)[:2]-a[:2]; X.append(np.array([[1,0,-d[0]],[0,1,-d[1]],[0,0,1.]]))
    # crop just enough that no empty edge shows
    z=1.
    for k in range(200):
        C=np.array([[z,0,360*(1-z)],[0,z,640*(1-z)],[0,0,1]]); ok=1
        for x in X:
            I=np.linalg.inv(C@x)
            for c in ((0,0),(W,0),(0,H),(W,H)):
                p=(I@np.array([*c,1.]))[:2]
                if p[0]<-.5 or p[1]<-.5 or p[0]>W+.5 or p[1]>H+.5: ok=0
        if ok: break
        z+=.005
    print(n,mode,'zoom path',round(sc.min(),3),round(sc.max(),3),'extra crop',round(z,3),flush=True)
    return [C@x for x in X]
def job(p):
    n,f,seg,mode=p; F=rd(f); a0=seg[0][0]; b0=seg[-1][1]; F=F[a0:b0]; X=fixes(F,n,mode) if mode else None
    dis=cv2.DISOpticalFlow_create(2); out=f'p_{n}.mp4'
    w=subprocess.Popen(f'ffmpeg -v error -y -f rawvideo -pix_fmt bgr24 -s 1080x1920 -r {R} -i - -vf unsharp=5:5:0.35 -c:v libx264 -crf 12 -preset fast -pix_fmt yuv420p {out}'.split(),stdin=subprocess.PIPE)
    gy,gx=np.mgrid[0:H,0:W].astype(np.float32); U=np.array([[1.5,0,0],[0,1.5,0],[0,0,1]])
    for q in SEQ[n]:
        q-=a0; i=int(q); t=q-i
        def warp(k): return cv2.warpAffine(F[k],(U@(X[k] if X else np.eye(3)))[:2],(1080,1920),flags=cv2.INTER_LANCZOS4,borderMode=cv2.BORDER_REPLICATE)
        if t<.12 or i+1>=len(F): o=warp(min(i,len(F)-1))
        elif t>.88: o=warp(i+1)
        else:
            A,B=F[i],F[i+1]; ga,gb=cv2.cvtColor(A,6),cv2.cvtColor(B,6); fa=dis.calc(ga,gb,None); fb=dis.calc(gb,ga,None)
            wa=cv2.remap(A,gx-t*fa[...,0],gy-t*fa[...,1],1,borderMode=2).astype(np.float32); wb=cv2.remap(B,gx-(1-t)*fb[...,0],gy-(1-t)*fb[...,1],1,borderMode=2)
            m=(wa*(1-t)+wb*t).astype(np.uint8); M=(X[i]*(1-t)+X[i+1]*t) if X else np.eye(3); o=cv2.warpAffine(m,(U@M)[:2],(1080,1920),flags=cv2.INTER_LANCZOS4,borderMode=cv2.BORDER_REPLICATE)
        w.stdin.write(o.tobytes())
    w.stdin.close(); w.wait()
if __name__=='__main__':
    with Pool(4) as p: p.map(job,P,chunksize=1)
    open('l.txt','w').write(''.join(f"file p_{p[0]}.mp4\n" for p in P)); subprocess.run('ffmpeg -v error -y -f concat -i l.txt -c:v libx264 -crf 13 -preset fast -g 30 -pix_fmt yuv420p film/assets/world.mp4'.split(),check=True)
