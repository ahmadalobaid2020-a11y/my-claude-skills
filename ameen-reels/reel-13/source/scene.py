import cv2;cv2.setNumThreads(1)
import cv2,numpy as np,json,sys,subprocess
K,NP=int(sys.argv[1]),int(sys.argv[2]);only=[float(x) for x in sys.argv[3].split(',')] if len(sys.argv)>3 else None
T=json.load(open('timing.json'));L=T['L'];N=T['N'];D=T['D']
P=[cv2.imread(f'p{i}.jpg') for i in range(8)];H,W=P[0].shape[:2]
LIFT5,LIFT6=(-3,14),(-6,32)
# in two reaction pictures Ameen's head sits lower; lift it back to where it is in the talking picture
def lift(im,dx,dy,rx=330):
    gy,gx=np.mgrid[0:H,0:W].astype('f4');q=np.sqrt(((gx-425)/rx)**2+((gy-1330)/430)**2)
    g=np.clip((1-q)/.42,0,1);g=g*g*(3-2*g);return cv2.remap(im,gx+dx*g,gy+dy*g,2,borderMode=1)
P[5]=lift(P[5],*LIFT5);P[6]=lift(P[6],*LIFT6,265)
def ramp(x0,x1,y0,y1,f=14):
    m=np.zeros((H,W),'f4');m[y0:y1,x0:x1]=1;return cv2.GaussianBlur(m,(0,0),f/2)
M={'A':ramp(285,575,1452,1640),'R':ramp(1000,1262,1488,1640)}
E={'A':ramp(345,565,1318,1428),'R':ramp(1000,1235,1348,1450)}
def side(who,x):
    m=np.zeros((H,W),'f4')
    if who=='A': m[:,:x]=1
    else: m[:,x:]=1
    return cv2.GaussianBlur(m,(0,0),4)
SA={k:side('A',int(b*W)) for k,b in {5:.575}.items()};SA0=side('A',int(.53*W))
SR={7:side('R',int(.53*W))};SR0=side('R',int(.585*W))
w=lambda i,s:next(x[1] for x in L[i]['w'] if x[0].startswith(s))
# pose lists: (start,end,plate); outside them the character is on the talking plate
PA=[(L[1]['e']+.08,L[2]['s']-.4,4),(w(4,'is')+.05,L[5]['s']-.4,5),(L[5]['e']+.08,L[6]['s']-.4,5),
    (L[9]['e']-.55,L[10]['s']-.4,6),(L[12]['e']+.1,L[13]['s']+.2,4),(w(13,'Not')-.1,D+1,7)]
PR=[(L[1]['s']+.3,L[2]['s']+.2,4),(L[5]['s']-.1,L[6]['s']-.1,5),
    (L[8]['s']+.5,L[9]['s']-.6,4),(L[10]['s']-.3,L[11]['s']-.9,5),(L[13]['e']+.35,D+1,7)]
X=.3   # seconds a change of pose takes
def pose(t,PL):
    for a,b,p in PL:
        if a<=t<b+X:
            u=np.clip((t-a)/X,0,1)*np.clip((b+X-t)/X,0,1);u=u*u*(3-2*u);return p,float(u)
    return 0,0
r=np.array(T['rms']);hi=np.percentile(r[r>.01],85)
# mouth opening is a smooth curve (0 closed, 1 half, 2 wide), not a switch between three pictures
def curve(who):
    t=np.arange(N)/30;on=np.zeros(N)
    for l in L:
        if l['who']==who:on=np.maximum(on,((t>=l['s']-.04)&(t<=l['e']+.05)).astype(float))
    e=np.maximum(r,np.roll(r,-1))[:N]/hi;o=np.clip((e-.1)/.75,0,1)*2*on
    g=np.exp(-.5*(np.arange(-4,5)/1.25)**2);return np.clip(np.convolve(o,g/g.sum(),'same')*1.08,0,2)
OP={w_:curve(w_) for w_ in 'AR'}
rng=np.random.default_rng(5);BL={}
for who in 'AR':
    t=1.6+rng.random();BL[who]=[]
    while t<D:BL[who].append(t);t+=2.3+2.4*rng.random()
BP=[.4,.85,1,1,.75,.45,.2]
def lid(i,who):
    for b in BL[who]:
        k=i-int(np.ceil(b*30))
        if 0<=k<len(BP):return BP[k]
    return 0.
# in-between pictures: both ends are bent toward each other along the optical flow, then mixed
FL={}
def flow(p,q,box,sm):
    k=(p,q,box)
    if k not in FL:
        y0,y1,x0,x1=box;g=[cv2.cvtColor(P[j][y0:y1,x0:x1],6) for j in (p,q)]
        d=cv2.DISOpticalFlow_create(1);FL[k]=[cv2.GaussianBlur(d.calc(g[a],g[1-a],None),(0,0),sm) for a in (0,1)]
    return FL[k]
def morph(a,b,f,u):
    h_,w_=a.shape[:2];gx,gy=np.meshgrid(np.arange(w_,dtype='f4'),np.arange(h_,dtype='f4'))
    A=cv2.remap(a,gx-u*f[0][...,0],gy-u*f[0][...,1],1,borderMode=1);B_=cv2.remap(b,gx-(1-u)*f[1][...,0],gy-(1-u)*f[1][...,1],1,borderMode=1)
    return cv2.addWeighted(A,1-u,B_,u,0)
MC={}
def part(p,q,u,box):
    u=round(u*16)/16;k=(p,q,u,box)
    if k not in MC:
        y0,y1,x0,x1=box;a,b=P[p][y0:y1,x0:x1],P[q][y0:y1,x0:x1]
        MC[k]=a if u==0 else b if u==1 else morph(a,b,flow(p,q,box,5),u)
    return MC[k]
# blink: the lid of the closed-eye picture is slid down over the open eye. (open lash line, closed lash line) per eye
EY={'R':[([(1016,1383),(1035,1376),(1050,1379),(1065,1393),(1077,1412)],[(1016,1404),(1035,1413),(1055,1417),(1077,1419)]),
         ([(1134,1417),(1145,1395),(1165,1385),(1190,1388),(1210,1400),(1222,1405)],[(1134,1423),(1160,1426),(1180,1425),(1200,1419),(1222,1408)])],
    'A':[([(360,1387),(375,1364),(395,1354),(415,1354),(430,1364),(439,1382)],[(360,1388),(380,1395),(400,1398),(420,1396),(439,1387)]),
         ([(488,1374),(500,1352),(520,1342),(535,1347),(543,1363),(548,1378)],[(488,1382),(510,1388),(530,1386),(548,1375)])]}
LC={}
def lids(who,u):
    if (who,u) in LC:return LC[who,u]
    y0,y1,x0,x1=FB[who];im=P[0][y0:y1,x0:x1].astype('f4');cl=P[3][y0:y1,x0:x1];h_,w_=im.shape[:2]
    if u>=1:LC[who,u]=cl;return cl
    gx,gy=np.meshgrid(np.arange(w_,dtype='f4'),np.arange(h_,dtype='f4'))
    m=E[who][y0:y1,x0:x1,None];low=np.clip((u-.55)/.45,0,1);im=im*(1-m*low)+cl*m*low
    for op,cp in EY[who]:
        xs=np.arange(w_)+x0;yt=cv2.GaussianBlur(np.interp(xs,*zip(*op)).astype('f4')[None],(0,0),2.5)[0]-y0;yc=cv2.GaussianBlur(np.interp(xs,*zip(*cp)).astype('f4')[None],(0,0),2.5)[0]-y0
        yc=np.maximum(yc,yt+1);yl=yt+(yc-yt)*u;top=yt-13
        src=cv2.remap(cl,gx,(top+(gy-top)*(yc-top)/(yl-top)).astype('f4'),1)
        a=np.clip((gy-top)/8,0,1)*np.clip(yl+(2.2 if who=='R' else 1.2)-gy,0,1)*np.clip((xs-op[0][0])/3,0,1)*np.clip((op[-1][0]-xs)/3,0,1)
        im=im*(1-a[...,None])+src*a[...,None]
    LC[who,u]=(im+.5).clip(0,255).astype('uint8');return LC[who,u]
def patch(dst,im,m,box):
    y0,y1,x0,x1=box;a=m[y0:y1,x0:x1,None];d=dst[y0:y1,x0:x1];dst[y0:y1,x0:x1]=(d*(1-a)+im*a+.5).astype('uint8')
BOX={'A':(1050,2100,0,900),'R':(1050,2100,790,W)}
FB={'A':(1290,1670,260,600),'R':(1320,1670,975,1285)}
# arms and hands: they come up solid with a short rise, instead of fading in see-through
LM={}
def limb(who,p):
    if (who,p) not in LM:
        y0,y1,x0,x1=BOX[who];d=np.abs(P[p][y0:y1,x0:x1].astype('f4')-P[0][y0:y1,x0:x1]).max(2)
        gy,gx=np.mgrid[y0:y1,x0:x1];zone=((gx>585)|(gy>1655)) if who=='A' else ((gx<985)|(gy>1660))
        if who=='A' and p==6:zone=gy<0   # hands on the face: a plain blend reads best
        if who=='R' and p==5:zone=(gx<1088)&(gy>1500)
        m=((d>26)&zone).astype('u1');m=cv2.morphologyEx(cv2.morphologyEx(m,2,np.ones((5,5))),3,cv2.getStructuringElement(2,(31,31)))
        n,l,st,_=cv2.connectedComponentsWithStats(m);keep=np.isin(l,[j for j in range(1,n) if st[j,4]>1500])
        LM[who,p]=cv2.GaussianBlur(keep.astype('f4'),(0,0),2)
    return LM[who,p]
def comp(i):
    t=i/30;o=P[0].copy()
    for who,PL,S0,S in(('R',PR,SR0,SR),('A',PA,SA0,SA)):
        m=OP[who][min(i,N-1)];fb=FB[who]
        if m>.03:patch(o,part(0,1,m,fb) if m<=1 else part(1,2,m-1,fb),M[who],fb)
        e=lid(i,who)
        if e:patch(o,lids(who,e),E[who],fb)
        p,u=pose(t,PL)
        if u>0:
            bx=BOX[who];y0,y1,x0,x1=bx;b=P[p][y0:y1,x0:x1]
            if u>=1:im=b
            else:
                old=o[y0:y1,x0:x1].copy();im=morph(old,b,flow(0,p,bx,9),u).astype('f4');g=limb(who,p)
                v=float(np.clip((u-.3)/.4,0,1));sh=np.float32([[1,0,0],[0,1,34*(1-u)]]);sz=(x1-x0,y1-y0)
                im=im*(1-g[...,None])+old*g[...,None]                       # the limb area starts as it was
                gs=cv2.warpAffine(g,sh,sz)*v;im=im*(1-gs[...,None])+cv2.warpAffine(b,sh,sz,borderMode=1)*gs[...,None]
            patch(o,im,S.get(p,S0),bx)
    return o
# gentle head sway about the neck
yy,xx=np.mgrid[0:1920,0:1080].astype('f4')
HD={'A':(410,1330,300,330,420,1610),'R':(1190,1360,290,330,1190,1640)}
def sway(t,who):
    return 0.,0.   # no head motion for either of them, speaking or not
    sp=[l for l in L if l['who']==who];on=0.
    for l in sp:on=max(on,np.clip((t-l['s']+.15)/.25,0,1)*np.clip((l['e']+.3-t)/.3,0,1))
    ph=0 if who=='A' else 1.9
    a=.22*np.sin(t*1.15+ph)+on*(.42*np.sin(t*5.3+ph)+.2*np.sin(t*8.7))
    dy=2.2*np.sin(t*1.9+ph)+on*4.5*np.sin(t*7.1+ph)
    return np.deg2rad(a),dy
EZ=lambda u:1-(1-u)**4 if u<1 else 1
AC,RC,WD=(1.5,410,470,1130,840),(1.5,1190,690,1170,850),(1.03,765,540,1130,826)
CAM=[(0,(1.12,765,540,1130,850)),(L[1]['e'],WD),(w(4,'you'),AC),(L[6]['s']-.35,WD),(w(9,'your'),AC),(L[11]['s']-.6,RC),(L[12]['s']-.3,AC),(L[13]['s']-.6,RC),(w(13,'Not')-.15,(1.0,765,540,1130,798))]
CT=.85  # seconds a camera move takes: eases in and out
def cam(t):
    cur=np.array(CAM[0][1],'f8')
    for a,c in CAM[1:]:
        u=np.clip((t-a+.2)/CT,0,1);cur=cur+(np.array(c)-cur)*(u*u*u*(u*(6*u-15)+10))
    return cur
def view(t):
    z,sx,fx,sy,fy=cam(t);z*=1+.012*np.sin(t*.5);k=1080/W*z
    return k,np.clip(fx-sx*k,1080-W*k,0),np.clip(fy-sy*k,1920-H*k,0)
B=np.exp
def shot(im,t,v,cubic):
    k,ox,oy=v;X_=(xx-ox)/k;Y_=(yy-oy)/k;mx,my=X_.copy(),Y_.copy()
    for who,(cx,cy,rx,ry,px,py) in HD.items():
        a,dy=sway(t,who)
        if a==0 and dy==0:continue
        q=((X_-cx)/rx)**2+((Y_-cy)/ry)**2;g=np.clip((1.0-q)/.62,0,1);g=g*g*(3-2*g)
        mx+=g*(-a*(Y_-py));my+=g*(a*(X_-px)-dy)
    return cv2.remap(im,mx.astype('f4'),my.astype('f4'),2 if cubic else 1,borderMode=1)
def frame(i):
    t=i/30;im=comp(i);a,b=view(t-.3/30),view(t+.3/30)
    far=max(abs((x-b[1])/b[0]*0+(x-a[1])/a[0]*b[0]+b[1]-x) for x in (0,1080))
    n=int(np.clip(np.ceil(far/3),1,12))          # motion blur while the camera travels
    if n==1:return shot(im,t,view(t),view(t)[0]>.9)
    acc=np.zeros((1920,1080,3),'f4')
    for j in range(n):acc+=shot(im,t,view(t+.6/30*((j+.5)/n-.5)),False)
    return (acc/n+.5).astype('uint8')
if only:
    cv2.imwrite('chk.jpg',np.hstack([cv2.resize(frame(int(t*30))[700:1700],None,fx=.45,fy=.45,interpolation=cv2.INTER_AREA) for t in only]));sys.exit()
a,b=N*K//NP,N*(K+1)//NP
ff=subprocess.Popen(f'ffmpeg -v error -y -f rawvideo -pix_fmt bgr24 -s 1080x1920 -r 30 -i - -c:v libx264 -preset fast -crf 13 -g 1 -pix_fmt yuv420p s{K}.mp4'.split(),stdin=subprocess.PIPE)
for i in range(a,b):ff.stdin.write(frame(i).tobytes())
ff.stdin.close();ff.wait()
