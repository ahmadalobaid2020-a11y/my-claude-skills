# cut Ameen out of a shot into a 720x864 bust with a matte: cut.py name clip start frames cx top headwidth
import onnxruntime as ort,numpy as np,cv2,sys
from scipy.ndimage import binary_fill_holes
nm,p,a,n=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]);cx,top,hw=map(float,sys.argv[5:8])
s=288/hw;M=np.array([[s,0,360-cx*s],[0,s,36-top*s]])
o=ort.SessionOptions();o.intra_op_num_threads=2;g=ort.InferenceSession('sam/isnet.onnx',o)
v=cv2.VideoCapture(p);v.set(1,a);C=[];A=[]
for i in range(n):
    ok,f=v.read()
    if not ok:break
    c=cv2.warpAffine(f,M,(720,864),flags=cv2.INTER_AREA if s<1 else cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
    x=cv2.resize(c,(1024,1024))[...,::-1].astype('f4')/255;x=(x-np.array([.485,.456,.406])).transpose(2,0,1)[None].astype('f4')
    m=g.run(None,{g.get_inputs()[0].name:x})[0][0,0];m=np.clip(m,0,1);C.append(c);A.append(cv2.resize(m,(720,864)))
A=np.array(A,'f4');out=[]
for i in range(len(A)):
    j=[max(i-1,0),i,min(i+1,len(A)-1)];m=(A[j[0]]+2*A[j[1]]+A[j[2]])/4
    b=binary_fill_holes(np.vstack([m>.5,np.ones((1,720),bool)]))[:-1].astype('u1')
    k,l,st,_=cv2.connectedComponentsWithStats(b);b=(l==1+st[1:,4].argmax()).astype('u1')
    core=cv2.erode(b,np.ones((9,9)),borderValue=1);far=cv2.dilate(b,np.ones((7,7)))
    m=np.where(core>0,1,np.where(far>0,np.clip((m-.35)/.5,0,1),0));out.append(np.uint8(cv2.GaussianBlur(m.astype('f4'),(0,0),.8)*255))
np.savez_compressed(f'a/{nm}.npz',c=np.array(C),m=np.array(out));print(nm,len(out))
