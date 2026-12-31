# usage: tie2.py clip.mp4 out.mp4 2|3|9 [preview]: puts the silver logo tie on a shot of Ameen
import cv2,numpy as np,sys,subprocess as sp
import tie as T
from tie import ss
src,out=sys.argv[1:3];bx=sys.argv[3];prev=len(sys.argv)>4
c=cv2.VideoCapture(src);fs=[]
while 1:
    o,f=c.read()
    if not o:break
    fs.append(cv2.resize(f,(1080,1920),interpolation=cv2.INTER_LANCZOS4))
POLY={'2':[(508,1241),(545,1240),(576,1246),(591,1280),(561,1335),(571,1360),(579,1400),(587,1480),(592,1560),(592,1604),(582,1640),(572,1680),(561,1720),(547,1760),(533,1808),(512,1760),(501,1720),(489,1680),(483,1640),(476,1604),(479,1560),(484,1480),(496,1400),(502,1360),(512,1335),(487,1280)],
'3':[(465,805),(475,799),(495,798),(516,801),(529,833),(498,867),(497,919),(491,960),(484,1001),(480,1050),(473,1082),(460,1123),(446,1163),(434,1195),(427,1215),(423,1195),(414,1154),(405,1105),(402,1077),(407,1046),(417,996),(425,960),(436,924),(452,883),(462,864),(460,847),(459,824)],
'9':[(521,1226),(544,1224),(565,1228),(576,1247),(554,1282),(562,1303),(568,1338),(570,1372),(573,1414),(574,1447),(569,1468),(560,1502),(548,1540),(539,1567),(533,1580),(528,1567),(520,1533),(508,1491),(500,1464),(498,1445),(501,1407),(504,1368),(508,1334),(516,1303),(524,1282),(509,1247)]}
P=np.array(POLY[bx],'f4')
key=cv2.cvtColor(cv2.imread(f'kk{bx}.png'),6);f1=cv2.cvtColor(fs[0],6);S=cv2.SIFT_create(6000);x0,y0=P.min(0).astype(int);x1,y1=P.max(0).astype(int)
mk=np.zeros_like(key);mk[y0-120:y1+100,x0-160:x1+160]=255;mf=np.zeros_like(key);mf[y0-170:y1+150,x0-210:x1+210]=255
ka,da=S.detectAndCompute(key,mk);kb,db=S.detectAndCompute(f1,mf);g=[m for m,n in cv2.BFMatcher().knnMatch(da,db,k=2) if m.distance<.75*n.distance]
AF,inl=cv2.estimateAffine2D(np.float32([ka[m.queryIdx].pt for m in g]),np.float32([kb[m.trainIdx].pt for m in g]),ransacReprojThreshold=2.5);print('key->clip',AF.round(3).tolist(),int(inl.sum()),'of',len(g));P=cv2.transform(P[None],AF)[0].astype('f4')
z=np.zeros((1920,1080),'u1');cv2.fillPoly(z,[P.astype('i4')],1);b=cv2.split(fs[0].astype('f4'))[0]
ys=np.where(z.any(1))[0];y0,y1=ys[0],ys[-1]
def span(y):
    x=np.where(z[int(np.clip(y,y0,y1))])[0];return x[0],x[-1]
W=max(np.median([span(y)[1]-span(y)[0] for y in range(int(y0+.45*(y1-y0)),int(y0+.6*(y1-y0)))]),1)
cen=np.array([[y,sum(span(y))/2] for y in range(int(y0+.05*(y1-y0)),int(y0+.95*(y1-y0)),6)]);fit=np.polyfit(cen[:,0],cen[:,1],1)
ang=np.arctan(fit[0]);K=W/90.;print(src,'tie',y0,y1,'width',W,'angle',round(np.degrees(ang),1))
pts=[]
j=0;pitch=40*K;Y=y0+36*K;two=False;pts.append((np.polyval(fit,Y),Y));Y+=70*K
while Y<y1-26*K:
    cx=np.polyval(fit,Y);a,e=span(Y);w=e-a
    if two and w>62*K:
        d=min(22*K,w/2-15*K);pts+=[(cx-d,Y),(cx+d,Y)]
    elif not two and w>27*K:pts.append((cx,Y))
    two=not two;Y+=pitch
G0=cv2.cvtColor(fs[0],6);M=np.zeros_like(G0);X=int(2.6*W);cxm=int(cen[:,1].mean());M[max(y0-40,0):min(y1+60,1919),max(cxm-X,0):cxm+X]=255
p0=cv2.goodFeaturesToTrack(G0,200,.01,8,mask=M);A=[]
for f in fs:
    q,s,_=cv2.calcOpticalFlowPyrLK(G0,cv2.cvtColor(f,6),p0,None,winSize=(31,31));k=s.ravel()==1
    A.append(cv2.estimateAffinePartial2D(p0[k],q[k],ransacReprojThreshold=2)[0])
A=np.array(A);kk=np.array([1,4,6,4,1])/16;B=np.pad(A,((2,2),(0,0),(0,0)),'edge');A=sum(kk[i]*B[i:i+len(A)] for i in range(5))
xs=P[:,0];mg=int(40*K);box=np.s_[max(int(y0)-mg,0):min(int(y1)+mg,1920),int(xs.min())-mg:int(xs.max())+mg]
lg=T.lg;s=23*K/lg.shape[1];H,Wd=1920,1080
small=cv2.resize(np.dstack([lg[...,:3]*lg[...,3:]/255,lg[...,3]]),None,fx=s,fy=s,interpolation=cv2.INTER_AREA);hh,ww=small.shape[:2]
def layer(A):
    L=np.zeros((H,Wd,4),'f4');ca,sa=np.cos(-ang),np.sin(-ang)
    for x,y in pts:
        t=np.array([[ca,-sa,x-ca*ww/2+sa*hh/2],[sa,ca,y-sa*ww/2-ca*hh/2],[0,0,1.]])
        q=cv2.warpAffine(small,A@t,(Wd,H),flags=cv2.INTER_LINEAR);L=L*(1-q[...,3:]/255)+q
    return L
ref=np.percentile(b[z>0],70)
sz=lambda v:(max(3,int(round(v*K))|1),)*2
def frame(f,A):
    poly=cv2.transform(P[None],A)[0];Z=np.zeros((H,Wd),'u1');cv2.fillPoly(Z,[np.round(poly*16).astype('i4')],255,cv2.LINE_AA,4)
    Z=Z[box];q=f[box];D=cv2.dilate(Z,np.ones(sz(9)));C=cv2.erode(Z,np.ones(sz(5)))
    bg=cv2.inpaint(q,(D>0).astype('u1'),3,cv2.INPAINT_TELEA).astype('f4')
    t=cv2.inpaint(q,((C<255)&(cv2.dilate(D,np.ones((5,5)))>0)).astype('u1'),3,cv2.INPAINT_TELEA).astype('f4')
    q=q.astype('f4');d=t-bg;al=((q-bg)*d).sum(2)/np.maximum((d*d).sum(2),30);al=np.clip((al-.04)/.90,0,1)*(D>0)
    ch=q[...,0]-q[...,2];dark=ss(-bg.sum(2),-330,-200)
    al=al*(ss(ch,-12,12)*(1-dark)+ss(ch,24,44)*dark)*cv2.GaussianBlur(cv2.dilate(Z,np.ones(sz(7))),(0,0),1)/255.
    al=cv2.GaussianBlur(np.maximum(al,C/255.).astype('f4'),(0,0),.6)[...,None]
    tie=np.where(al>.98,q,t);sh=np.clip(tie[...,:1]/ref*.93,0,1.5)
    new=np.array((232,228,226),'f4')*np.minimum(sh,1.1)**.85*.82
    L=layer(A)[box];la=L[...,3:]/255;lc=L[...,:3]/np.maximum(la,1e-3)
    new=new*(1-la)+np.minimum(lc*(.72+.42*sh),255)*la
    o=f.copy();o[box]=np.clip(q+al*(new-tie),0,255).astype('u1');return o
if prev:
    y,x=box;I=[0,len(fs)//3,2*len(fs)//3,len(fs)-1];cv2.imwrite(out,np.hstack([frame(fs[i],A[i])[max(y0-120,0):y1+120,cxm-X:cxm+X] for i in I]))
else:
    w=sp.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s','1080x1920','-r','24','-i','-','-vf','unsharp=5:5:0.4','-c:v','libx264','-crf','14','-pix_fmt','yuv420p',out],stdin=sp.PIPE)
    for f,a in zip(fs,A):w.stdin.write(frame(f,a).tobytes())
    w.stdin.close();w.wait()
