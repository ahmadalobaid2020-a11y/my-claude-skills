import torch,torch.nn as nn,torch.nn.functional as F,cv2,numpy as np
class N(nn.Module):
    def __init__(s):
        super().__init__();b=[nn.Conv2d(3,64,3,1,1),nn.PReLU(64)]
        for _ in range(32):b+=[nn.Conv2d(64,64,3,1,1),nn.PReLU(64)]
        b+=[nn.Conv2d(64,48,3,1,1)];s.body=nn.ModuleList(b);s.u=nn.PixelShuffle(4)
    def forward(s,x):
        o=x
        for l in s.body:o=l(o)
        return s.u(o)+F.interpolate(x,scale_factor=4,mode='nearest')
a=torch.load('m/sr.pth',map_location='cpu')['params'];b=torch.load('m/srw.pth',map_location='cpu')['params']
n=N();n.load_state_dict({k:a[k]*.25+b[k]*.75 for k in a});n.eval()   # mostly the faithful, low-smoothing weights
p=cv2.imread('p.jpg');x=torch.from_numpy(p[...,::-1].copy()).permute(2,0,1)[None].float()/255
x=F.pad(x,(16,16,16,16),mode='reflect')
with torch.no_grad():y=n(x)[0,:,64:-64,64:-64].clamp(0,1)
s=np.uint8(y.permute(1,2,0).numpy()[...,::-1]*255+.5).astype('f4')
up=lambda i:cv2.resize(i,(5160,2896),interpolation=cv2.INTER_CUBIC)
# keep the original photo exactly at its own scale: put back any colour or tone difference
for _ in range(3):s=s+up(p.astype('f4')-cv2.resize(s,(1290,724),interpolation=cv2.INTER_AREA))
s=np.uint8(np.clip(s,0,255));cv2.imwrite('p4.png',s)
d=cv2.resize(s,(1290,724),interpolation=cv2.INTER_AREA).astype(float)-p;print('difference from the photo at its own size: mean',np.abs(d).mean().round(3),'PSNR',(10*np.log10(65025/(d**2).mean())).round(1))
f=lambda x,y,w,h:cv2.resize(s[y*4:(y+h)*4,x*4:(x+w)*4],(960,960));cv2.imwrite('z.jpg',cv2.hconcat([f(835,520,150,150),f(985,495,150,150)]));cv2.imwrite('z2.jpg',cv2.hconcat([f(540,355,150,150),f(980,390,150,150)]))
