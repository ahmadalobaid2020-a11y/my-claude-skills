# head motion of Reem in scene coordinates: undo the camera, compare hijab outline region with the still picture
import numpy as np,cv2,sys,re
WHO=sys.argv[2];src=open(sys.argv[1]).read().split('if only:')[0]
sys.argv=['x','0','1'];exec(src)
ref=cv2.cvtColor(P[0],6).astype('f4')
WH=WHO;B_=(1170,1340,1020,1340) if WH=='R' else (1150,1300,290,560);hw=cv2.createHanningWindow((B_[3]-B_[2],B_[1]-B_[0]),5);out=[]
for i in range(0,N,8):
    t=i/30;f=frame(i);z,sx,fx,sy,fy=cam(t);z*=1+.012*np.sin(t*.5);k=1080/W*z;ox=np.clip(fx-sx*k,1080-W*k,0);oy=np.clip(fy-sy*k,1920-H*k,0)
    y0,y1,x0,x1=B_
    if x1*k+ox>1080 or x0*k+ox<0:continue
    gx,gy=np.meshgrid(np.arange(x0,x1),np.arange(y0,y1))
    c=cv2.cvtColor(cv2.remap(f,(gx*k+ox).astype('f4'),(gy*k+oy).astype('f4'),1),6).astype('f4')
    v0,v1=view(t-1/30),view(t+1/30)
    if abs(v0[1]-v1[1])+abs(v0[2]-v1[2])>1.5:continue   # skip frames where the camera itself travels
    d,_=cv2.phaseCorrelate(ref[y0:y1,x0:x1],c,hw);out.append((t,*d))
o=np.array(out);sp=np.array([any(l['who']==WH and l['s']<=t<=l['e'] for l in L) for t in o[:,0]])
m=np.hypot(o[:,1],o[:,2]);print('while speaking: max %.2f px, spread x %.2f y %.2f'%(m[sp].max(),np.ptp(o[sp,1]),np.ptp(o[sp,2])),'| not speaking max %.2f'%m[~sp].max(), 'at',o[m.argmax(),0])
