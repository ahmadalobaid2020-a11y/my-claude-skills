# all of Ameen's shots on the 47 s timeline: colour on top, matte underneath, 720x760 each
import numpy as np,cv2,subprocess as sp,os,sys
H=760;FR=24;N=47*FR;ST={'s1':0,'s2':96,'s3':192,'s9':818}
def load(n):
    z=np.load(f'a/{n}.npz');c,m=z['c'][:,:H].copy(),z['m'][:,:H].copy()
    if n=='s3':
        X=np.arange(720)[None,None];Y=np.arange(H)[None,:,None];b,r=c[...,0].astype(int),c[...,2].astype(int)
        # reference outline of the jacket from frames where the matte is clean, then remove bright-screen spill outside it
        clean=(m[:,560:]>127).sum((1,2));ref=np.median(m[np.argsort(clean)[:40]],0);ref=cv2.dilate((ref>100).astype('u1'),np.ones((17,17)))
        for i in range(len(c)):
            br=((b[i]>120)&((X[0]<230)|(X[0]>540))&(Y[0]>560)).astype('u1');br=cv2.dilate(cv2.morphologyEx(br,cv2.MORPH_OPEN,np.ones((3,3))),np.ones((9,9)))
            a=m[i].copy();skin=cv2.dilate(((r[i]>b[i]+25)&(r[i]>90)).astype('u1'),np.ones((9,9)));a[(br>0)&(skin==0)]=0;a[(Y[0]>560)[:,0]]=np.where((ref>0)|(skin>0),a,0)[(Y[0]>560)[:,0]]
            q,l,st,_=cv2.connectedComponentsWithStats((a>127).astype('u1'));l=cv2.dilate((l==1+st[1:,4].argmax()).astype('u1'),np.ones((3,3)));a[l==0]=0
            e=cv2.morphologyEx(a,cv2.MORPH_OPEN,cv2.getStructuringElement(2,(21,21)));a[560:]=e[560:];
            from scipy.ndimage import gaussian_filter1d as gf,minimum_filter1d as mn,maximum_filter1d as mx
            y0=470;w=a[y0:]>127;L=w.argmax(1).astype(float);R=719-w[:,::-1].argmax(1).astype(float);L2=np.minimum(gf(mn(L,25),9),L+9);R2=np.maximum(gf(mx(R,25),9),R-9);k=np.clip((np.arange(H-y0)-10)/30,0,1);L=L*(1-k)+L2*k;R=R*(1-k)+R2*k
            x=np.arange(720)[None];a[y0:]=(np.clip(x-L[:,None]+.5,0,1)*np.clip(R[:,None]-x+.5,0,1)*255).astype('u1');m[i]=a;m[i][560:]=cv2.GaussianBlur(a,(0,0),1.2)[560:]
        c=np.clip(c*np.array([1.0,1.09,1.2]),0,255).astype('u1')
    if n=='s9':
        HK=np.zeros((H,720),'u1');cv2.fillPoly(HK,[np.array([(225,90),(300,50),(420,50),(478,110),(478,215),(462,235),(455,320),(420,370),(300,370),(262,320),(245,235),(225,190)])],1);q=np.array([a[HK>0].astype(float).mean() for a in m]);med=np.array([np.median(q[max(0,i-12):i+13]) for i in range(len(q))]);bad=np.where(q<np.maximum(med,np.percentile(q,60))-1.2)[0];good=np.setdiff1d(np.arange(len(q)),bad);print('head repaired in',bad.tolist())
        for i in bad:
            a=good[good<i];b=good[good>i];a=a[-1] if len(a) else b[0];b=b[0] if len(b) else a;D=cv2.DISOpticalFlow_create(1);g=lambda j:cv2.cvtColor(c[j],6);Y,X=np.mgrid[0:H,0:720].astype('f4');R=[]
            for j in(a,b):f=D.calc(g(i),g(j),None);f=cv2.GaussianBlur(f,(0,0),4);R.append(cv2.remap(m[j],X+f[...,0],Y+f[...,1],1))
            m[i]=np.maximum(m[i],np.minimum(*R)) if i-a<2 and b-i<2 else np.maximum(m[i],np.uint8((R[0].astype(int)+R[1])/2))
        for i in range(len(m)): # inside of the head is always solid
            u=np.uint8(m[i][:420]>110);cs=cv2.findContours(cv2.morphologyEx(u,cv2.MORPH_CLOSE,np.ones((9,9))),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)[0];z=np.zeros_like(u);cv2.drawContours(z,[max(cs,key=cv2.contourArea)],-1,1,-1);z=cv2.erode(z,np.ones((9,9)),borderValue=1);m[i][:420][z>0]=255
        print('head solid: min',min(a[HK>0].mean() for a in m).round(2))
    if n=='s2':
        from scipy.ndimage import gaussian_filter1d as gf
        g=lambda f:np.float32(cv2.cvtColor(f,6)[500:760,130:590]);w=m[0][470:]>127;L=gf(w.argmax(1).astype(float),4);R=gf(719-w[:,::-1].argmax(1).astype(float),4);x=np.arange(720)[None];g0=g(c[0]);win=cv2.createHanningWindow((460,260),cv2.CV_32F);D=[cv2.phaseCorrelate(g0,g(f),win)[0] for f in c];D=gf(np.array(D),1.5,axis=0);print('body shift',np.abs(D).max(0).round(1))
        for i in range(len(c)):
            dx,dy=D[i];yy=np.clip(np.arange(290)-dy,0,289);l=np.interp(yy,np.arange(290),L)+dx;r=np.interp(yy,np.arange(290),R)+dx
            k=np.clip(np.arange(290)/12,0,1)[:,None];a=m[i][470:].astype(float);a[:, :60]=0;a[:,650:]=0;b=np.clip(x-l[:,None]+.5,0,1)*np.clip(r[:,None]-x+.5,0,1)*255;m[i][470:]=np.uint8(a*(1-k)+b*k);m[i][:470,640:]=0
            m[i][470:]=cv2.GaussianBlur(m[i],(0,0),.8)[470:]
    return c,m
W=[x for x in ST if os.path.exists(f'a/{x}.npz')];print(W)
if __name__=='__main__':
    os.makedirs('fr',exist_ok=True);out='-frames' in sys.argv
    p=sp.Popen('ffmpeg -v error -y -f rawvideo -pix_fmt bgr24 -s 720x1520 -r 24 -i - -i mix.wav -map 0:v -map 1:a -c:v libx264 -profile:v high -preset slow -crf 21 -g 24 -pix_fmt yuv420p -c:a aac -b:a 160k -t 47 -movflags +faststart ameen.mp4',shell=True,stdin=sp.PIPE)
    last=None;t=0
    def put(f):
        global t
        p.stdin.write(f.tobytes())
        if t<1105 and f.any():cv2.imwrite(f'fr/{t:04d}.jpg',f,[1,94])
        t+=1
    for n in W:
        while t<ST[n]:put(np.zeros((1520,720,3),'u1'))
        c,m=load(n)
        for i in range(len(c)):
            f=np.vstack([c[i],np.repeat(m[i][...,None],3,2)])
            if last is not None and n!='s9' and i<5:f=cv2.addWeighted(f,(i+1)/6,last,1-(i+1)/6,0)
            put(f)
            if t==(192+168 if n=='s3' else 0):break
        last=f;del c,m
    while t<N:put(np.zeros((1520,720,3),'u1'))
    p.stdin.close();p.wait();print(t,os.path.getsize('ameen.mp4'))
