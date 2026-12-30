# referee only listens in the wide shot: keep his lips closed by carrying the closed lower face of frame 0 along with his head
import cv2,numpy as np,subprocess
c=cv2.VideoCapture('v7.mp4'); F=[]
while 1:
    ok,f=c.read()
    if not ok: break
    F.append(f)
X0,Y0,X1,Y1=470,340,640,520
R=F[0][Y0:Y1,X0:X1]; g0=cv2.cvtColor(R,6).astype(np.float32)
h,w=g0.shape; yy,xx=np.mgrid[0:h,0:w].astype(np.float32)
# 200px view coords /1.25 + (10,10)
P=lambda x,y:(x/1.25+10,y/1.25+10)
up=np.zeros((h,w),np.uint8); a,b=P(48,55),P(138,125); cv2.rectangle(up,tuple(map(int,a)),tuple(map(int,b)),255,-1)
poly=np.array([P(48,122),P(75,124),P(105,124),P(128,130),P(122,156),P(119,172),P(108,182),P(82,184),P(70,172),P(60,160),P(50,140)],np.float32)
m=np.zeros((h,w),np.uint8); cv2.fillPoly(m,[poly.astype(int)],255); m=cv2.GaussianBlur(m,(0,0),2.2).astype(np.float32)/255
prev=np.eye(2,3,dtype=np.float32); T=[]
for i,f in enumerate(F):
    if 2<=i<=99:
        o=f[Y0:Y1,X0:X1]; g=cv2.cvtColor(o,6).astype(np.float32); W=prev.copy()
        try: cc,W=cv2.findTransformECC(g0,g,W,cv2.MOTION_EUCLIDEAN,(3,60,1e-4),up,3)
        except cv2.error: cc=0; W=prev
        prev=W; r=cv2.warpAffine(R,W,(w,h),flags=cv2.INTER_CUBIC,borderMode=1).astype(np.float32); q=cv2.warpAffine(m,W,(w,h))*min(1,(i-1)/3,(100-i)/3)
        q=q[...,None]; f[Y0:Y1,X0:X1]=np.clip(o*(1-q)+r*q,0,255).astype(np.uint8)
        if i%5==4: a=cv2.resize(f[350:520,480:640],None,fx=1.25,fy=1.25); cv2.putText(a,f'{i} {cc:.2f}',(4,22),0,.6,(0,255,255),2); T.append(a)
cv2.imwrite('am2.png',np.vstack([np.hstack(T[i:i+10]) for i in range(0,len(T)//10*10,10)]))
p=subprocess.Popen('ffmpeg -v error -y -f rawvideo -pix_fmt bgr24 -s 720x1280 -r 24 -i - -c:v libx264 -crf 10 -pix_fmt yuv420p v7l.mp4'.split(),stdin=subprocess.PIPE)
for f in F: p.stdin.write(f.tobytes())
p.stdin.close(); p.wait()
