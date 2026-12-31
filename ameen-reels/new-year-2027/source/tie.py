import cv2,numpy as np,glob,sys,subprocess as sp
R='/home/user/my-claude-skills/ameen-reels/'
lg=cv2.imread(R+'reel-13/source/film/logo.png',-1).astype('f4')
ys,xs=np.where(lg[...,3]>128);lg=lg[ys.min():ys.max()+1,xs.min():xs.max()+1]
# tie outline on frame 1, full-frame pixels
P=np.array([[487,1030],[498,1024],[543,1025],[553,1034],[558,1058],[540,1093],[552,1140],[561,1220],[563,1295],[545,1360],[530,1410],[515,1458],[496,1410],[480,1350],[468,1292],[472,1215],[484,1140],[498,1093],[482,1058]],'f4')
F0=cv2.imread('tie/f001.png');G0=cv2.cvtColor(F0,6)
m=np.zeros_like(G0);m[1000:1600,400:740]=255
p0=cv2.goodFeaturesToTrack(G0,150,.01,8,mask=m)
def ss(x,a,b):
    t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def motion(fs):
    A=[]
    for f in fs:
        q,s,_=cv2.calcOpticalFlowPyrLK(G0,cv2.cvtColor(f,6),p0,None,winSize=(31,31));k=s.ravel()==1
        a,_=cv2.estimateAffinePartial2D(p0[k],q[k],ransacReprojThreshold=2);A.append(a)
    A=np.array(A);k=np.array([1,4,6,4,1])/16
    B=np.pad(A,((2,2),(0,0),(0,0)),'edge');return sum(k[i]*B[i:i+len(A)] for i in range(5))
def pinbox(f,A):
    c=A@np.array([656,1144,1.]);x,y=int(c[0]),int(c[1]);X,Y=x-62,y-70
    q=f[Y:Y+140,X:X+110].astype('f4');m=((q[...,0]-q[...,2]>48)&(q[...,0]>80)).astype('u1')
    n,l,st,_=cv2.connectedComponentsWithStats(cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((9,9))))
    k=1+st[1:,4].argmax();cs,_=cv2.findContours((l==k).astype('u1'),0,2)
    return cv2.convexHull(np.vstack(cs))[:,0]+[X,Y]
def nopin(f,hull):
    M=np.zeros(f.shape[:2],'u1');cv2.fillConvexPoly(M,hull.astype('i4'),255);M=cv2.dilate(M,cv2.getStructuringElement(2,(11,11)))
    x,y,w,h=cv2.boundingRect(M);dx,dy=-34,88
    src=f[y+dy-2:y+dy+h+2,x+dx-2:x+dx+w+2];mm=M[y-2:y+h+2,x-2:x+w+2]
    # match brightness around the rim, then blend the clean cloth in
    ring=cv2.dilate(mm,np.ones((7,7)))-mm;t=f[y-2:y+h+2,x-2:x+w+2].astype('f4')
    fill=cv2.inpaint(f[y-12:y+h+12,x-12:x+w+12],cv2.dilate(M,np.ones((3,3)))[y-12:y+h+12,x-12:x+w+12],5,cv2.INPAINT_NS)[10:-10,10:-10].astype('f4')
    g=src.astype('f4');tex=g-cv2.GaussianBlur(g,(0,0),6)
    a=cv2.GaussianBlur(mm,(0,0),1.5)[...,None]/255.
    o=f.copy();o[y-2:y+h+2,x-2:x+w+2]=np.clip(t*(1-a)+(cv2.GaussianBlur(fill,(0,0),2)+tex)*a,0,255).astype('u1');return o
def logo_layer(shape,A,pts,size):
    H,W=shape;L=np.zeros((H,W,4),'f4');s=size/lg.shape[1]
    small=cv2.resize(np.dstack([lg[...,:3]*lg[...,3:]/255,lg[...,3]]),None,fx=s,fy=s,interpolation=cv2.INTER_AREA)
    for (cx,cy) in pts:
        T=np.array([[1,0,cx-small.shape[1]/2],[0,1,cy-small.shape[0]/2],[0,0,1.]])
        q=cv2.warpAffine(small,(A@T),(W,H),flags=cv2.INTER_LINEAR)
        L=L*(1-q[...,3:]/255)+q
    return L
X0,Y0,X1,Y1=420,970,620,1510
def prep(f,A,c):
    f=nopin(f,c);poly=cv2.transform(P[None],A)[0]
    z=np.zeros(f.shape[:2],'u1');cv2.fillPoly(z,[np.round(poly*16).astype('i4')],255,cv2.LINE_AA,4)
    s=np.s_[Y0:Y1,X0:X1];z=z[s];q=f[s]
    D=cv2.dilate(z,np.ones((19,19)));C=cv2.erode(z,np.ones((7,7)))
    bg=cv2.inpaint(q,(D>0).astype('u1'),3,cv2.INPAINT_TELEA).astype('f4')
    t=cv2.inpaint(q,(C<255).astype('u1')*((cv2.dilate(D,np.ones((5,5)))>0)),3,cv2.INPAINT_TELEA).astype('f4')
    q=q.astype('f4');d=t-bg;al=((q-bg)*d).sum(2)/np.maximum((d*d).sum(2),30)
    al=np.clip((al-.04)/.90,0,1)*(D>0);ch=q[...,0]-q[...,2];dark=ss(-bg.sum(2),-330,-200)
    al=al*(ss(ch,-12,12)*(1-dark)+ss(ch,24,44)*dark)*cv2.GaussianBlur(cv2.dilate(z,np.ones((13,13))),(0,0),1)/255.
    al=np.maximum(al,C/255.)
    al=cv2.GaussianBlur(al.astype('f4'),(0,0),.6)
    return f,q,t,al[...,None]
def make(pr,A,col,pts,size):
    f,q,t,al=pr;s=np.s_[Y0:Y1,X0:X1]
    tie=np.where(al>.98,q,t);sh=np.clip(tie[...,:1]/150.,0,1.5)
    new=np.array(col[::-1],'f4')*sh**.85
    L=logo_layer(f.shape[:2],A,pts,size)[s];la=L[...,3:]/255;lc=L[...,:3]/np.maximum(la,1e-3)
    new=new*(1-la)+np.minimum(lc*(0.72+0.42*sh),255)*la
    o=f.copy();o[s]=np.clip(q+al*(new-tie),0,255).astype('u1');return o
ONE=[(517,1238)]
REP=[(517,1130),(499,1170),(536,1170),(517,1210),(494,1250),(540,1250),(517,1290),(495,1330),(538,1330),(517,1370),(516,1418),(521,1060)]
V={'1-silver':((188,194,203),ONE,64),'2-burgundy':((122,22,42),ONE,64),'3-black':((34,36,42),ONE,64),'4-emerald':((14,92,72),ONE,64),'5-gold':((206,164,84),ONE,64),'6-white-pattern':((226,228,232),REP,23)}
if __name__=='__main__':
    fs=[cv2.imread(f'tie/f{i:03d}.png') for i in range(1,122)];A=motion(fs)
    c=[pinbox(f,a) for f,a in zip(fs,A)]
    if len(sys.argv)<2:
        rows=[]
        for i in(0,40,59):
            p=prep(fs[i],A[i],c[i]);rows.append(np.hstack([make(p,A[i],*v)[950:1500,370:760] for v in V.values()]))
        cv2.imwrite('v.jpg',np.vstack(rows))
    else:
        W={k:sp.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s','1080x1920','-r','24','-i','-','-i','ameen-2027-message-sample.mp4','-map','0:v','-map','1:a','-c:a','copy','-vf','unsharp=5:5:0.4','-c:v','libx264','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart',f'tie-{k}.mp4'],stdin=sp.PIPE) for k in sys.argv[1:]}
        for i in range(121):
            p=prep(fs[i],A[i],c[i])
            for k,w in W.items():w.stdin.write(make(p,A[i],*V[k]).tobytes())
        for w in W.values():w.stdin.close();w.wait()
