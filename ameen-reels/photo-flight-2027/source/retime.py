# lip timing: retime.py clip out.mp4 frames "t:lag_in_frames ..." ; whole frames stay untouched, only the short slides between them are interpolated
import cv2,numpy as np,sys,subprocess as sp,onnxruntime as ort
from concurrent.futures import ThreadPoolExecutor
clip,out,N,an=sys.argv[1],sys.argv[2],int(sys.argv[3]),[tuple(map(float,x.split(':'))) for x in sys.argv[4].split()]
cv2.setNumThreads(1);v=cv2.VideoCapture(clip);F=[]
while 1:
    o,f=v.read()
    if not o:break
    F.append(f)
t=np.arange(N)/24;p=np.clip(np.arange(N)+np.interp(t,*zip(*an)),0,len(F)-1);print(len(F),'->',N,'interpolated',int((np.abs(p-p.round())>.04).sum()),'step',np.diff(p).min().round(2),np.diff(p).max().round(2))
o=ort.SessionOptions();o.intra_op_num_threads=1;o.enable_cpu_mem_arena=False;s=ort.InferenceSession('../fly/rife/r49.onnx',o,providers=['CPUExecutionProvider']);I=[i.name for i in s.get_inputs()]
T=lambda f:cv2.copyMakeBorder(f[...,::-1],0,0,0,16,cv2.BORDER_REPLICATE).astype('f4').transpose(2,0,1)[None]/255
def g(x):
    i=int(x+.04);a=x-i
    if a<.04:return F[i]
    return np.uint8(np.clip(s.run(None,dict(zip(I,[T(F[i]),T(F[i+1]),np.array([a],'f4')])))[0][0].transpose(1,2,0)[:1280,:720,::-1]*255+.5,0,255))
with ThreadPoolExecutor(2) as ex:R=list(ex.map(g,p))
w=sp.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s','720x1280','-r','24','-i','-','-c:v','libx264','-crf','6','-pix_fmt','yuv420p',out],stdin=sp.PIPE)
for f in R:w.stdin.write(np.ascontiguousarray(f).tobytes())
w.stdin.close();w.wait()
