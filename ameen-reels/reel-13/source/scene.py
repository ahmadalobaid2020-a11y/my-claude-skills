import cv2,numpy as np,json,sys,subprocess
K,NP=int(sys.argv[1]),int(sys.argv[2]);only=[float(x) for x in sys.argv[3].split(',')] if len(sys.argv)>3 else None
T=json.load(open('timing.json'));L=T['L'];N=T['N'];D=T['D']
P=[cv2.imread(f'p{i}.jpg') for i in range(8)];H,W=P[0].shape[:2]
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
PA=[(L[1]['e']-.02,L[2]['s']-.3,4),(w(4,'is')+.05,L[5]['s']-.04,5),(L[5]['e']+.02,L[6]['s']-.3,5),
    (L[9]['e']-.55,L[10]['s']-.05,6),(L[12]['e']+.1,L[13]['s']+.2,4),(w(13,'Not')-.1,D+1,7)]
PR=[(L[1]['s']+.3,L[2]['s']+.2,4),(L[5]['s']-.1,L[6]['s']-.1,5),
    (L[8]['s']+.5,L[9]['s']-.6,4),(L[10]['s']-.3,L[11]['s']-.9,5),(L[13]['e']+.35,D+1,7)]
X=.13
def pose(t,PL):
    """returns [(plate,weight)]"""
    for a,b,p in PL:
        if a<=t<b+X:
            u=np.clip((t-a)/X,0,1)*np.clip((b+X-t)/X,0,1);u=u*u*(3-2*u);return p,u
    return 0,0
r=np.array(T['rms']);hi=np.percentile(r[r>.01],85)
def mouth(i,who):
    i=i//2*2;t=i/30+.02
    if not any(l['who']==who and l['s']-.05<=t<=l['e']+.08 for l in L):return 0
    e=max(r[min(i,N-1)],r[min(i+1,N-1)])/hi
    return 2 if e>.62 else 1 if e>.2 else 0
rng=np.random.default_rng(5);BL={}
for who in 'AR':
    t=1.6+rng.random();BL[who]=[]
    while t<D:BL[who].append(t);t+=2.3+2.4*rng.random()
def talk(i,who):
    t=i/30;im=P[0];m=mouth(i,who)
    ov=[]
    if m:ov.append((P[m],M[who]))
    if any(b<=t<b+.12 for b in BL[who]):ov.append((P[3],E[who]))
    return ov
def blend(dst,src,m,box):
    y0,y1,x0,x1=box;a=m[y0:y1,x0:x1,None];d=dst[y0:y1,x0:x1]
    dst[y0:y1,x0:x1]=(d*(1-a)+src[y0:y1,x0:x1]*a+.5).astype('uint8')
BOX={'A':(1050,2100,0,900),'R':(1050,2100,790,W)}
FB={'A':(1290,1670,260,600),'R':(1320,1670,975,1285)}
def comp(i):
    t=i/30;o=P[0].copy()
    for who,PL,S0,S in(('R',PR,SR0,SR),('A',PA,SA0,SA)):
        for im,m in talk(i,who):blend(o,im,m,FB[who])
        p,u=pose(t,PL)
        if u>0:blend(o,P[p],S.get(p,S0)*np.float32(u),BOX[who])
    return o
# gentle head sway about the neck
yy,xx=np.mgrid[0:1920,0:1080].astype('f4')
HD={'A':(410,1330,300,330,420,1610),'R':(1190,1360,290,330,1190,1640)}
def sway(t,who):
    if who=='R':return 0.,0.   # no head motion for Reem, speaking or not
    sp=[l for l in L if l['who']==who];on=0.
    for l in sp:on=max(on,np.clip((t-l['s']+.15)/.25,0,1)*np.clip((l['e']+.3-t)/.3,0,1))
    ph=0 if who=='A' else 1.9
    a=.22*np.sin(t*1.15+ph)+on*(.42*np.sin(t*5.3+ph)+.2*np.sin(t*8.7))
    dy=2.2*np.sin(t*1.9+ph)+on*4.5*np.sin(t*7.1+ph)
    return np.deg2rad(a),dy
EZ=lambda u:1-(1-u)**4 if u<1 else 1
AC,RC,WD=(1.5,410,470,1130,840),(1.5,1190,690,1170,850),(1.03,765,540,1130,826)
CAM=[(0,(1.12,765,540,1130,850)),(L[1]['e'],WD),(w(4,'you'),AC),(L[6]['s']-.35,WD),(w(9,'your'),AC),(L[11]['s']-.6,RC),(L[12]['s']-.3,AC),(L[13]['s']-.6,RC),(w(13,'Not')-.15,(1.0,765,540,1130,798))]
def cam(t):
    cur=np.array(CAM[0][1],'f8')
    for a,c in CAM[1:]:
        if t>a:cur=cur+(np.array(c)-cur)*EZ((t-a)/.6)
    return cur
B=np.exp
def frame(i):
    t=i/30;im=comp(i);z,sx,fx,sy,fy=cam(t);z*=1+.012*np.sin(t*.5)
    k=1080/W*z;ox=np.clip(fx-sx*k,1080-W*k,0);oy=np.clip(fy-sy*k,1920-H*k,0)
    X_=(xx-ox)/k;Y_=(yy-oy)/k;mx,my=X_.copy(),Y_.copy()
    for who,(cx,cy,rx,ry,px,py) in HD.items():
        a,dy=sway(t,who);q=((X_-cx)/rx)**2+((Y_-cy)/ry)**2
        g=np.clip((1.0-q)/.62,0,1);g=g*g*(3-2*g)
        mx+=g*(-a*(Y_-py));my+=g*(a*(X_-px)-dy)
    return cv2.remap(im,mx.astype('f4'),my.astype('f4'),cv2.INTER_CUBIC if z>1.3 else cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
if only:
    cv2.imwrite('chk.jpg',np.hstack([cv2.resize(frame(int(t*30))[700:1700],None,fx=.45,fy=.45,interpolation=cv2.INTER_AREA) for t in only]));sys.exit()
a,b=N*K//NP,N*(K+1)//NP
ff=subprocess.Popen(f'ffmpeg -v error -y -f rawvideo -pix_fmt bgr24 -s 1080x1920 -r 30 -i - -c:v libx264 -preset fast -crf 14 -g 15 -pix_fmt yuv420p s{K}.mp4'.split(),stdin=subprocess.PIPE)
for i in range(a,b):ff.stdin.write(frame(i).tobytes())
ff.stdin.close();ff.wait()
