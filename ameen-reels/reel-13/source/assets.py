# rebuilds the UI pictures: Ameen cut out of the poster, logo with alpha
import cv2,numpy as np,glob
p=cv2.imread(glob.glob('/root/.claude/uploads/*/9cfc40e2-image.png')[0]).astype('f4')
R=p[600:1505,240:1080];b,g,r=R[...,0],R[...,1],R[...,2]
# poster blue = low red, very high blue, hardly any texture
key=np.clip((b-np.maximum(r,g)-60)/60,0,1)*(b>200)
a=1-key
n,l,s,_=cv2.connectedComponentsWithStats((a>.5).astype('u1'));k=1+s[1:,4].argmax();m=cv2.dilate((l==k).astype('u1'),np.ones((3,3)))
a=cv2.GaussianBlur(cv2.erode((a*m).astype('f4'),np.ones((2,2))),(0,0),.7)
f=(l==k).astype('u1');h=np.zeros((f.shape[0]+2,f.shape[1]+2),'u1');inv=1-f;q=inv.copy();cv2.floodFill(q,h,(0,0),2);a[q==1]=1
b2=np.minimum(b,np.maximum(r,g)+25);out=np.dstack([np.where(a<.98,b2,b),g,r,a*255]).clip(0,255).astype('u1')
ys,xs=np.where(a>.5);print("x0",240+xs.min(),"y0",600+ys.min());out=out[ys.min():ys.max()+1,xs.min():xs.max()+1];print(out.shape);out[295:634,86:254,3]=0;cv2.imwrite('hf/assets/man.png',out)
L=cv2.imread('../../reallife/film/assets/logo.jpg').astype('f4');al=np.clip((L.max(2)-25)/110,0,1);c=np.where(al[...,None]>0,L/np.maximum(al[...,None],.05),0)
ys,xs=np.where(al>.5);o=np.dstack([c,al*255]).clip(0,255).astype('u1');s0,s1=min(ys.min(),xs.min())-4,max(ys.max(),xs.max())+4;cv2.imwrite('hf/assets/logo.png',o[max(s0,0):s1,max(s0,0):s1])
