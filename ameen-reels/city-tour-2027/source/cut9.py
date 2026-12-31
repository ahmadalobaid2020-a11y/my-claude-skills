import onnxruntime as ort,numpy as np,cv2,sys
s=288/300;M=np.array([[s,0,360-547*s],[0,s,36-777*s]])
P=np.array([(285,385),(272,402),(240,438),(200,455),(150,475),(116,491),(104,510),(90,560),(72,630),(50,710),(35,770),(25,810),(21,870),(679,870),(673,800),(659,710),(641,620),(626,560),(613,510),(602,492),(560,474),(500,446),(470,425),(440,402),(428,385)],'f4')
H1=np.array([(171,748),(162,780),(160,835),(177,870),(181,820),(177,780)],'f4');H2=np.array([(532,768),(527,800),(526,858),(547,838),(540,790)],'f4')
HD=np.array([(195,0),(520,0),(520,330),(470,420),(250,420),(195,330)],'i4')
def poly(ps,holes):
    z=np.zeros((864,720),'u1');cv2.fillPoly(z,[np.round(ps*16).astype('i4')],255,cv2.LINE_AA,4)
    for h in holes:cv2.fillPoly(z,[np.round(h*16).astype('i4')],0,cv2.LINE_AA,4)
    return z.astype('f4')/255
NK=np.array([(288,350),(422,350),(432,400),(400,440),(300,440),(276,400)],'f4')
E1=np.array([(244,232),(226,224),(212,234),(208,262),(216,292),(232,311),(246,312)],'f4');E2=np.array([(462,226),(480,219),(496,228),(503,254),(496,286),(480,306),(460,308)],'f4')
B0=np.maximum.reduce([poly(P,[H1,H2]),poly(NK,[]),poly(E1,[]),poly(E2,[])]);hd=np.zeros((864,720),'u1');cv2.fillPoly(hd,[HD],1)
o=ort.SessionOptions();o.intra_op_num_threads=2;g=ort.InferenceSession('sam/isnet.onnx',o);D=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
v=cv2.VideoCapture('../ny/w9.mp4');C=[];A=[];G0=None;Y,X=np.mgrid[0:864,0:720].astype('f4');fl=None;step=int(sys.argv[1]);i=-1
while 1:
    ok,f=v.read();i+=1
    if not ok:break
    if i%step:continue
    c=cv2.warpAffine(f,M,(720,864),flags=cv2.INTER_CUBIC);gr=cv2.cvtColor(c,6)
    if G0 is None:G0=gr
    fl=D.calc(gr,G0,fl.copy() if fl is not None else None);u=cv2.GaussianBlur(cv2.medianBlur(fl,5),(0,0),3)
    b=cv2.remap(B0,X+u[...,0],Y+u[...,1],cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
    x=cv2.resize(c,(1024,1024))[...,::-1].astype('f4')/255;x=(x-np.array([.485,.456,.406])).transpose(2,0,1)[None].astype('f4')
    m=cv2.resize(np.clip(g.run(None,{g.get_inputs()[0].name:x})[0][0,0],0,1),(720,864));m=np.clip((m-.35)/.5,0,1)*hd
    k,l,st,_=cv2.connectedComponentsWithStats((m>.3).astype('u1'));m*=cv2.dilate((l==1+st[1:,4].argmax()).astype('u1'),np.ones((7,7)))
    b=np.where(b>.5,1-(1-b)*2*.5,b) if False else np.clip((b-.12)/.8,0,1)
    C.append(c);A.append(np.uint8(cv2.GaussianBlur(np.maximum(m,b).astype('f4'),(0,0),.8)*255))
np.savez_compressed('a/s9.npz' if step==1 else 'a/t9.npz',c=np.array(C),m=np.array(A));print(len(C))
