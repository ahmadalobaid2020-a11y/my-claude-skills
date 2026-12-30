import cv2,numpy as np
rows=[]
for n in ['office','lobby','cafe','street','hand']:
    a=cv2.resize(cv2.imread(f'img/{n}.jpg'),(1536,1536),interpolation=cv2.INTER_AREA)
    b=cv2.resize(cv2.imread(f'img/{n}_b.jpg'),(1536,1536),interpolation=cv2.INTER_CUBIC)
    ga,gb=[cv2.cvtColor(x,cv2.COLOR_BGR2GRAY) for x in (a,b)]
    W=np.eye(2,3,dtype=np.float32)
    cc,W=cv2.findTransformECC(ga,gb,W,cv2.MOTION_AFFINE,(3,100,1e-6),None,5)
    b2=cv2.warpAffine(b,W,(1536,1536),flags=cv2.INTER_CUBIC|cv2.WARP_INVERSE_MAP,borderMode=cv2.BORDER_REPLICATE)
    d=cv2.GaussianBlur(np.abs(a.astype(int)-b2).max(2).astype(np.uint8),(9,9),0)
    print(n,round(cc,4),np.round(W,4).tolist(),'mean diff',d.mean().round(2),'color',(a.mean((0,1))-b2.mean((0,1))).round(2))
    cv2.imwrite(f'img/{n}_A.png',a);cv2.imwrite(f'img/{n}_B.png',b2)
    rows.append(np.hstack([cv2.resize(b2,(620,620)),cv2.resize(cv2.cvtColor(np.clip(d.astype(int)*4,0,255).astype(np.uint8),cv2.COLOR_GRAY2BGR),(620,620))]))
cv2.imwrite('al.jpg',np.vstack([np.hstack(rows[0:2]),np.hstack(rows[2:4]),np.hstack([rows[4],rows[4]*0])]))
