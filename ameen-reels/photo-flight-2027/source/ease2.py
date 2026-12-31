# orbit at 48 fps with a soft stop: ease2.py part parts outdir [frames]
import cv2,numpy as np,sys,os,onnxruntime as ort
o=ort.SessionOptions();o.intra_op_num_threads=1;o.enable_cpu_mem_arena=False;cv2.setNumThreads(1)
s=ort.InferenceSession('rife/r49.onnx',o,providers=['CPUExecutionProvider']);I=[(i.name,i.type) for i in s.get_inputs()]
class Src:                                          # one source frame at a time, to keep memory low
    def __len__(z):return len(os.listdir('src'))
    def __getitem__(z,i):return cv2.imread(f'src/{i:04d}.png')
F=Src()
# half turn: from straight behind him (source frame B) round to the front, easing in and out; n=0 is film time 9.0 s
L=len(F)-1;B=133;V=28.;TI,TO=1.,1.8;DD=L-B;TT=DD/V+TI/2+TO/2;N=int(np.ceil(TT*48))+1
def src(n):
    t=min(n/48,TT)
    if t<TI:return B+V*t*t/TI/2
    if t<TT-TO:return B+V*(t-TI/2)
    x=TT-t;return L-V*x*x/TO/2
ROOM=cv2.imread('room.png')
def T(f):return cv2.copyMakeBorder(f[...,::-1],0,0,0,8,cv2.BORDER_REPLICATE).astype('f4').transpose(2,0,1)[None]/255
def get(n):
    p=src(n);i=min(int(p+1e-6),L);t=p-i
    if t<.02 or i==L:f=F[i].astype('f4')
    else:
        d=dict(zip([k for k,_ in I],[T(F[i]),T(F[i+1]),np.array([t],'f4')]));r=s.run(None,d)[0][0].transpose(1,2,0)[:1920,:1080,::-1]*255;f=r
    # colours settle onto the message's own first picture at both ends
    k=np.clip((n-(N-26))/25,0,1);k=k*k*(3-2*k)
    return f*(1-k)+ROOM*k
if __name__=='__main__':
    a,b,d=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3];os.makedirs(d,exist_ok=True)
    todo=([int(x) for x in sys.argv[4].split(',')] if len(sys.argv)>4 else range(a,N,b))
    for n in todo:
        p=f'{d}/{n:04d}.png'
        if os.path.exists(p) and cv2.imread(p) is not None:continue
        cv2.imwrite(p[:-4]+'.t.png',np.uint8(np.clip(get(n)+.5,0,255)),[16,1]);os.replace(p[:-4]+'.t.png',p)
    if a==0:print(N,N/48,I)
