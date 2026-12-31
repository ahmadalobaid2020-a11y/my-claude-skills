# camera flight over the photo and in through one window: fly.py part parts outdir   (48 fps, 1080x1920)
import cv2,numpy as np,sys,os
cv2.setNumThreads(1)
FR=48;DUR=9.5;N=int(DUR*FR);W,H=1080,1920;S0=H/724
P=cv2.imread('p4.png').astype('f4');PB=cv2.GaussianBlur(P,(0,0),3);D=cv2.GaussianBlur(np.load('d.npy'),(0,0),1.6).astype('f4');ROOM=cv2.imread('src/0133.png').astype('f4')   # Ameen seen from behind
T0=432                              # film frame where the turn around him begins
def room(t):
    n=int(round(t*48))-T0
    return ROOM if n<=0 else cv2.imread(f'R/{n:04d}.png').astype('f4')
# soft light of the office with nobody in it, seen on the glass until the camera reaches the window
_m=np.ones((1920,1080),'f4');cv2.fillPoly(_m,[np.array([(300,470),(740,470),(760,900),(960,1100),(980,1920),(70,1920),(100,1100),(300,900)])],0)
_s=lambda a:cv2.resize(a,(108,192),interpolation=3)
_a,_k=_s(ROOM*_m[...,None]),_s(_m);_g=lambda a,q:cv2.GaussianBlur(a,(0,0),q,borderType=cv2.BORDER_REPLICATE);_f=_g(_a,40)/(_g(_k,40)[...,None]+1e-4);_w=np.clip(_g(_k,9)*1.0,0,1)[...,None]
GLOW=cv2.resize(_g(_f*(1-_w)+_g(_a,9)/(_g(_k,9)[...,None]+1e-2)*_w,8),(1080,1920),interpolation=1)
Q=np.float32([(600.79,415.16),(621.57,423.32),(622.91,468.35),(602.40,459.36)])   # window wall of the third building in the front row
U0,DU,NU,HW,V0,DV,NV,HH=.128,.186,5,.052,.055,.1275,7,.053   # its windows: first centre, spacing, count, half width; first top, spacing, count, half height
Q=Q;U=np.float32([(0,0),(1,0),(1,1),(0,1)])
HF=cv2.getPerspectiveTransform(U,Q);HI=np.linalg.inv(HF)
ap=lambda M,p:(lambda q:q[:,:2]/q[:,2:])(np.c_[p,np.ones(len(p))]@M.T)
uW=np.array([U0+2*DU,V0+3*DV+HH]);T=ap(HF,uW[None])[0];d0=float(D[int(T[1]),int(T[0])]);fw,fh=20.5,44.
ss=lambda x,a,b:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
q5=lambda t:(lambda x:x*x*x*(x*(6*x-15)+10))(np.clip(t,0,1))
frame=np.float32([(0,0),(W,0),(W,H),(0,H)]);cor=(frame/[W,H]-.5)
ZEND=np.log2(585/S0)   # close enough for the slanted window to clear every corner of the frame
def cam(t):
    t=t*12/DUR;E=12.
    # zoom in octaves: a light push during the glide, then one long dive
    x=np.clip((t-4.6)/(E-4.6),0,1);z=.2*q5(t/7.5)+(ZEND-.2)*x**2.4;S=S0*2**z
    e=1-q5((t+.8)/8.6);e/=1-q5(.8/8.6)
    c=np.array([T[0]-e*(T[0]-206),0.]);lim=724-H/2/S;k=26*(1-ss(np.log2(S/S0),1.0,3.2))+.05;m0=min(lim,T[1]);c[1]=m0-k*np.log(np.exp(-(lim-m0)/k)+np.exp(-(T[1]-m0)/k));c[1]=min(c[1],lim)
    c[0]=np.clip(c[0],W/2/S,1290-W/2/S)
    return c,S,e
def mats(t):
    c,S,e=cam(t);r=c+cor*[W/S,H/S];b=0   # the photo keeps its own angle all the way in: the camera only moves closer
    if b>0:
        uv=ap(HI,c[None])[0]+cor*[W/S/fw,H/S/fh];f=np.array([1,1.]);uvc=np.clip(uv,-1.6,2.6);r=r*(1-b)+ap(HF,uvc)*b if b<1 else ap(HF,uv)
    return cv2.getPerspectiveTransform(frame,np.float32(r)),c,S,e
Y,X=np.mgrid[0:H,0:W].astype('f4');X+=.5;Y+=.5
def pr(M):
    w=M[2,0]*X+M[2,1]*Y+M[2,2];return ((M[0,0]*X+M[0,1]*Y+M[0,2])/w).astype('f4'),((M[1,0]*X+M[1,1]*Y+M[1,2])/w).astype('f4')
def shot(t):
    M,c,S,e=mats(t);qx,qy=pr(M);sh=float((T[0]-c[0])*.075)
    if abs(sh)>.02:
        x=qx
        for _ in range(4):x=qx-np.float32(sh)*(cv2.remap(D,x-.5,qy-.5,1,borderMode=1)-np.float32(d0))
        qx=x
    out=cv2.remap(P,qx*4-.5,qy*4-.5,cv2.INTER_CUBIC if S<9 else 1,borderMode=1);z=S/S0
    al=ss(np.log2(S),2.6,3.9)
    if al>0:
        A=HI@M;u,v=pr(A);px=1/(S*fw);py=1/(S*fh)  # size of one screen pixel on the facade
        i=np.clip(np.round((u-U0)/DU),0,NU-1);j=np.clip(np.round((v-V0-HH)/DV),0,NV-1)
        du=u-(U0+i*DU);dv=v-(V0+j*DV+HH);hw,hh=HW,HH
        def rect(du,dv,g=0.,ax=1,ay=1):return np.clip((hw+g-np.abs(du))/(px*ax)+.5,0,1)*np.clip((hh+g*.58-np.abs(dv))/(py*ay)+.5,0,1)
        op=rect(du,dv)                                  # outer edge of each window
        # the window sits deeper than the facade, so its inner edge is seen a little toward the view centre
        ku=(u-uW[0])*.055;kv=(v-uW[1])*.055;ins=rect(du-ku*-1,dv-kv*-1,-.004)*op
        face=np.clip(u/px+.5,0,1)*np.clip((1-u)/px+.5,0,1)*np.clip(v/py+.5,0,1)*np.clip((1-v)/py+.5,0,1)
        # facade colour is taken from the photo itself
        wall=np.empty((H,W,3),'f4');wall[:]=(134,139,136);wall*=(.98-.2*np.clip(v,0,1)-.10*np.clip(u,0,1))[...,None]
        gr=(NO[(np.clip(v,0,1)*1500).astype(int)%512,(np.clip(u,0,1)*900).astype(int)%512]);wall*=(1+.02*gr*ss(np.log2(S),4,5.5))[...,None]
        edge=np.clip(1-(np.maximum(np.abs(du)-hw,(np.abs(dv)-hh)*1.7))/.006,0,1);wall*=(1+.16*edge*(1-op))[...,None]
        lit=ss(np.log2(S),3.9,6.4)
        rev=wall*(.55+.0*lit)+np.array([40,86,128],'f4')*lit*.6       # window sides catch the warm light from the room
        fo=ap(np.linalg.inv(M),Q);k=ss(np.log2(S*fh/H),-.5,.7);rq=np.float32(fo*(1-k)+frame*k)
        TR=cv2.getPerspectiveTransform(frame,rq);R=cv2.warpPerspective(GLOW,TR,(W,H),flags=1,borderMode=1)*.80;clr=ss(np.log2(S),6.6,7.7)
        if clr>0:R=R*(1-clr)+cv2.warpPerspective(room(t),TR,(W,H),flags=1,borderMode=1)*clr
        kd=ss(np.log2(S),2.8,4.4);dark=out*(1-kd)+np.array([44,38,26],'f4')*(1+.45*np.sin(i*2.7+j*4.1))[...,None]*kd;gl=1-clr
        tone=(.72+.30*np.sin(i*2.7+j*4.1)*(1-clr)*.5+.28*clr)[...,None];refl=np.clip(1-np.abs((du/hw*.35+dv/hh)*1.1+.35)*2.2,0,1)[...,None]*22*gl
        inside=dark*(1-lit)+(R*tone+refl)*lit
        cg=wall*(1-op[...,None])+(rev*(1-ins[...,None])+inside*ins[...,None])*op[...,None]
        m=(face*al)[...,None];out=out*(1-m)+cg*m
    return out
NO=cv2.GaussianBlur(np.random.default_rng(1).normal(0,1,(512,512)).astype('f4'),(0,0),.8);NO/=NO.std()
def draw(n):
    if n>=N:return ROOM
    t=n/FR;v=abs(np.log2(cam(min(t+.02,DUR))[1]/cam(t)[1]))/.02;k=1 if v<.35 else 4 if v<1.2 else 6
    return np.mean([shot(min(t+(i+.5)/k*.5/FR,DUR-1e-6)) for i in range(k)],0) if k>1 else shot(t)
if __name__=='__main__':
    a,b,o=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3];os.makedirs(o,exist_ok=True)
    L=[int(x) for x in sys.argv[4].split(',')] if len(sys.argv)>4 else range(a,N,b)
    for n in L:cv2.imwrite(f'{o}/{n:04d}.png',np.uint8(np.clip(draw(n)+.5,0,255)),[16,1])
