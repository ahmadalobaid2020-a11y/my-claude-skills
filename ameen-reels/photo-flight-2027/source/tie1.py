# usage: tie1.py clip.mp4 out.mp4 [preview]: the silver logo tie on the one-take office shot (jacket already without a pin)
import cv2,numpy as np,sys,subprocess as sp
import tie as T
src,out=sys.argv[1:3];T.nopin=lambda f,c:f;c=cv2.VideoCapture(src);fs=[]
while 1:
    o,f=c.read()
    if not o:break
    fs.append(cv2.resize(f,(1080,1920),interpolation=cv2.INTER_LANCZOS4))
A=T.motion(fs);v=T.V['6-white-pattern'];q=cv2.transform(T.P[None],A[0])[0];print(len(fs),'frames, scale',A[0][0,0].round(3),'shift',A[0][:,2].round(1),'drift',np.abs(A[:,:,2]-A[0][:,2]).max().round(1))
do=lambda i:T.make(T.prep(fs[i],A[i],None),A[i],*v)
if len(sys.argv)>3:cv2.imwrite(out,np.hstack([do(i)[950:1500,340:760] for i in np.linspace(0,len(fs)-1,6).astype(int)]))
else:
    w=sp.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s','1080x1920','-r','24','-i','-','-vf','unsharp=5:5:0.4','-c:v','libx264','-crf','14','-pix_fmt','yuv420p',out],stdin=sp.PIPE)
    for i in range(len(fs)):w.stdin.write(do(i).tobytes())
    w.stdin.close();w.wait()
