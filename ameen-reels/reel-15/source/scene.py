import cv2,numpy as np,sys,subprocess,random
from timing import *
import soundfile as sf
D=553.
F={'office':{'A':((137,215),(179,210),(162,262)),'R':((388,157),(435,155),(412,198))},
'lobby':{'M':((138,166),(167,163),(145,207)),'A':((277,187),(308,187),(292,220)),'R':((429,205),(460,204),(440,237))},
'cafe':{'1':((58,253),(86,251),(71,285)),'2':((164,250),(187,250),(175,278)),'A':((276,188),(308,188),(294,223)),'R':((429,204),(462,201),(440,235))},
'street':{'A':((275,187),(308,187),(293,222)),'R':((429,204),(461,203),(440,238))},
'hand':{'O':((334,196),(362,197),(350,228)),'R':((452,209),(483,208),(463,238)),'A':((205,193),(240,193),(223,225))}}
CAM={'office':[(0,.5,.5,1.0),(2.1,.47,.47,1.07),(3.7,.53,.46,1.10),(5.9,.5,.5,1.02)],
'lobby':[(5.9,.5,.5,1.0),(9.8,.47,.5,1.07),(11.8,.47,.5,1.10),(14.3,.55,.5,1.10)],
'cafe':[(14.3,.5,.5,1.0),(17.7,.52,.5,1.07),(19.7,.52,.5,1.10),(22.0,.56,.5,1.10)],
'street':[(22.0,.5,.5,1.0),(25.3,.5,.5,1.06),(27.3,.5,.5,1.09),(29.3,.54,.5,1.09)],
'hand':[(29.3,.55,.52,1.10),(34.1,.56,.54,1.16),(34.9,.5,.5,1.02),(38.9,.5,.5,1.05)]}
a,sr=sf.read('audio/v16.wav',dtype='float32')
def mouth(spk):
    n=int(DUR*FPS)+2; m=np.zeros(n)
    for k,(i,o,t) in V.items():
        if k[0]!=spk: continue
        seg=a[int(i*sr):int(o*sr)]
        e=np.array([np.sqrt(np.mean(seg[max(0,int((j/FPS-.02)*sr)):int((j/FPS+.035)*sr)]**2)+1e-12) for j in range(int((o-i)*FPS))])
        e=e/np.percentile(e,92); m[round(t*FPS):round(t*FPS)+len(e)]=np.clip((e-.12)/.62,0,1)
    s=m.copy()
    for j in range(1,n): s[j]=s[j-1]+(m[j]-s[j-1])*(.8 if m[j]>s[j-1] else .55)
    return s
MO={'A':mouth('A'),'R':mouth('R')}
def ss(x,a,b): x=np.clip((x-a)/(b-a),0,1); return x*x*(3-2*x)
class Face:
    def __init__(s,A,B,P,S,flow=True):
        k=S/D; e1,e2,m=[(np.array(p)*k) for p in P]; ec=(e1+e2)/2; ed=np.linalg.norm(e2-e1); s.c=(ec+m)/2; s.ed=ed
        r=1.75*ed if S else 0
        x0,x1=int(max(0,s.c[0]-r)),int(min(S,s.c[0]+r)); y0,y1=int(max(0,ec[1]-1.25*ed)),int(min(S,m[1]+1.15*ed)); s.box=(x0,y0,x1,y1)
        yy,xx=np.mgrid[y0:y1,x0:x1].astype(np.float32); s.A=A[y0:y1,x0:x1].astype(np.float32); s.B=B[y0:y1,x0:x1].astype(np.float32)
        d=np.sqrt(((xx-(ec[0]+m[0])/2)/(1.5*ed))**2+((yy-s.c[1])/((y1-y0)/2))**2); M=1-ss(d,.78,.98)
        sp=ec[1]+.5*(m[1]-ec[1]); u=1-ss(yy,sp-.1*ed,sp+.1*ed); s.U=(M*u)[...,None]; s.L=(M*(1-u))[...,None]
        s.yy=yy; s.et=ec[1]-.42*ed; s.eb=ec[1]+.36*ed; sl=(e2[1]-e1[1])/max(1,e2[0]-e1[0]); s.tilt=(xx-ec[0])*sl
        ga,gb=[cv2.cvtColor(z.astype(np.uint8),cv2.COLOR_BGR2GRAY) for z in(s.A,s.B)]
        f=cv2.DISOpticalFlow_create(2); fab=cv2.GaussianBlur(f.calc(ga,gb,None),(0,0),ed*.05); fba=cv2.GaussianBlur(f.calc(gb,ga,None),(0,0),ed*.05)
        h,w=ga.shape; gy,gx=np.mgrid[0:h,0:w].astype(np.float32); s.lv=[s.A]
        for t in(.25,.5,.75):
            wa=cv2.remap(s.A,gx-t*fab[...,0],gy-t*fab[...,1],1,borderMode=2); wb=cv2.remap(s.B,gx-(1-t)*fba[...,0],gy-(1-t)*fba[...,1],1,borderMode=2)
            q=ss(t,.15,.6); s.lv.append(wa*(1-q)+wb*q)
        s.lv.append(s.B)
    def draw(s,img,mo,bl):
        x0,y0,x1,y1=s.box; o=s.A
        if mo<.08 and bl<=0: return
        L=s.lv[int(round(np.clip(mo,0,1)*4))]; o=o+(L-s.A)*s.L
        if bl>0:
            ln=s.et+(s.eb-s.et)*bl; w=1-ss(s.yy-s.tilt,ln-2,ln+2) if bl<1 else 1
            if bl<1: w=w[...,None]
            o=o+(s.B-s.A)*s.U*w
        img[y0:y1,x0:x1]=np.clip(o,0,255).astype(np.uint8)
def cam(n,t):
    K=CAM[n]
    if t>=K[-1][0]: return K[-1][1:]
    for p,q in zip(K,K[1:]):
        if p[0]<=t<=q[0]:
            u=ss(t,p[0],q[0]); return tuple(p[i]+(q[i]-p[i])*u for i in(1,2,3))
    return K[0][1:]
def run(n,t0,t1,out,only=None):
    rnd=random.Random(n); close=[None]
    def setup(S):
        A=cv2.resize(cv2.imread(f'img/{n}.jpg'),(S,S),interpolation=cv2.INTER_AREA); B=cv2.resize(cv2.imread(f'img/{n}_b.jpg'),(S,S),interpolation=cv2.INTER_CUBIC)
        fc={k:Face(A,B,p,S) for k,p in F[n].items()}
        yy,xx=np.mgrid[0:1080,0:1080].astype(np.float32)
        r=dict(S=S,A=A,B=B,f=fc)
        if n=='hand':
            k=S/D; hy,hx=np.mgrid[0:S,0:S].astype(np.float32); d=np.sqrt(((hx-223*k)/(56*k))**2+((hy-190*k)/(62*k))**2); r['H']=(1-ss(d,.9,1.0))[...,None]
            m=cv2.imread('img/man.png',-1); z=1.12*S/1536; m=cv2.resize(m,None,fx=z,fy=z,interpolation=cv2.INTER_AREA if z<1 else cv2.INTER_CUBIC); r['man']=m
        return r
    W=setup(1536); W2=setup(2048) if n=='hand' else None
    bl={}
    for k in F[n]:
        t=t0+rnd.uniform(.6,1.8); bl[k]=[]
        while t<t1: bl[k].append(t); t+=rnd.uniform(2.1,3.7)
    seq=[.5,1,1,1,.55]
    yy,xx=np.mgrid[0:1080,0:1080].astype(np.float32)
    w=None if only is not None else subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s','1080x1080','-r','30','-i','-','-c:v','libx264','-crf','12','-preset','fast','-pix_fmt','yuv420p',out],stdin=subprocess.PIPE)
    fr=range(round(t0*FPS),round(t1*FPS)) if only is None else [round(x*FPS) for x in only]
    res=[]
    for i in fr:
        t=i/FPS; tight=n=='hand' and t>=38.95; R=W2 if tight else W; S=R['S']; img=R['A'].copy(); hm={}
        turn=(1. if t>=TURN else 0.) if n=='hand' else 0
        if turn>0:
            back=1-ss(t,41.9,42.0) if 0 else 1
            H=R['H']*turn; img=(img*(1-H)+R['B']*H).astype(np.uint8)
        for k,f in R['f'].items():
            b=0
            for q in bl[k]:
                j=i-round(q*FPS)
                if 0<=j<5: b=seq[j]
            mo=MO[k][i] if k in MO else 0
            if n=='hand' and k=='A':
                hm['A']=(f,MO['A'][i]); continue
            f.draw(img,mo,b); hm[k]=(f,mo)
        man=None
        if n=='hand' and t>=MAN:
            p=np.clip((t-MAN)/.55,0,1); e=1-(1-p)**3; m=R['man']; g=S/1536
            x=int((-1000+(-290+1000)*e)*g); y=int((250+6*np.sin(t*2.6)+(-14*np.sin(p*np.pi*3)*(1-p)))*g); man=(m,x,y)
            mh,mw=m.shape[:2]; xa,xb=max(0,x),min(S,x+mw); ya,yb=max(0,y),min(S,y+mh)
            if xb>xa:
                q=m[ya-y:yb-y,xa-x:xb-x].astype(np.float32); al=q[...,3:]/255; img[ya:yb,xa:xb]=(img[ya:yb,xa:xb]*(1-al)+q[...,:3]*al).astype(np.uint8)
        if tight: u=ss(t,38.95,42.7); cx,cy,z=.761+.006*u,.445,2.09+.05*u
        else: cx,cy,z=cam(n,t)
        # impact shake on stamps
        for s0 in [q[1] for q in Q]+[SAFE]:
            j=t-s0
            if 0<=j<.4: cx+=.006*np.sin(j*70)*(1-j/.4); cy+=.007*np.cos(j*62)*(1-j/.4)
        c=S/z; cx=np.clip(cx*S,c/2,S-c/2); cy=np.clip(cy*S,c/2,S-c/2)
        mx=cx-c/2+(xx+.5)*c/1080-.5; my=cy-c/2+(yy+.5)*c/1080-.5
        dx=np.zeros_like(mx); dy=np.zeros_like(mx)
        for j,(k,(f,mo)) in enumerate(hm.items()):
            if n=='hand' and k=='A' and t>=MAN and not tight: pass
            r=f.ed*1.75; G=np.exp(-(((mx-f.c[0])/r)**2+((my-(f.c[1]-.3*f.ed))/(r*1.05))**2)**1.5)
            am=f.ed*.045; ph=j*1.9
            dx+=G*am*(np.sin(t*1.7+ph)+.5*np.sin(t*2.9+ph*2))*(1+.8*mo); dy+=G*(am*.6*np.sin(t*2.3+ph)-f.ed*.055*mo)
        if n=='hand' and not tight:
            k=S/D; q=(i-round(TURN*FPS)); hd=0
            if -4<=q<0: hd=-(q+5)*1.1
            elif 0<=q<7: hd=5.0*(1-q/7)**2
            G=np.exp(-(((mx-223*k)/(52*k))**2+((my-186*k)/(56*k))**2)**2); dx+=G*hd*k
            if turn>0:
                ey=G2=np.exp(-(((mx-222*k)/(24*k))**2+((my-(234)*k)/(11*k))**2)); dy-=G2*6.0*k*(1-min(1,MO['A'][i]*1.15))
        out_=cv2.remap(cv2.GaussianBlur(img,(0,0),.55) if z<1.3 else img,(mx-dx).astype(np.float32),(my-dy).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
        if w: w.stdin.write(out_.tobytes())
        else: res.append(out_)
    if w: w.stdin.close(); w.wait()
    return res
if __name__=='__main__':
    n=sys.argv[1]; s=[x for x in SC if x[0]==n][0]
    if len(sys.argv)>2:
        r=run(*s,None,only=[float(x) for x in sys.argv[2:]]); cv2.imwrite(f'chk_{n}.jpg',np.hstack([cv2.resize(x,(700,700),interpolation=cv2.INTER_AREA) for x in r]))
    else: run(*s,f'clip_{n}.mp4')
