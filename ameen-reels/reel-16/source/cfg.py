R=30
# (shot, file, [(first frame, last frame, speed)], camera fix)   1.25 = every source frame shown once
P=[('1b','v1.mp4',[(0,38,1.25)],None),('1c','v1.mp4',[(38,60,1.25)],None),('1d','v1.mp4',[(82,132,1.25)],'shift'),('2','v2.mp4',[(17,84,1.25)],'lock'),
('3','v3.mp4',[(20,38,1.1),(38,51,2.5),(51,84,1.1)],'lock'),('4','v4.mp4',[(28,144,1.1)],None),('5','v5.mp4',[(17,48,1.1),(48,60,2.5),(60,119,1.1)],None),
('6','v6.mp4',[(11,62,1.0),(62,97,1.25)],None),('7','v7l.mp4',[(0,130,1.25)],None),('8','v7l.mp4',[(130,168,1.25)],'lock')]
S={};MAP={};SEQ={};t=0
for n,f,seg,fx in P:
    o=[];tt=0
    for a,b,s in seg: tt+=(b-a)/24/s
    N=round(tt*R); q=[]
    for i in range(N):
        x=i/R
        for a,b,s in seg:
            d=(b-a)/24/s
            if x<d-1e-6 or (a,b,s)==seg[-1]: q.append(min(a+x*24*s,b-1)); break
            x-=d
    SEQ[n]=q; S[n]=t; t+=N/R
END=t; DUR=round((END+3.2)*R)/R
def at(n,sec):
    x=0
    for a,b,s in dict((p[0],p[2]) for p in P)[n]:
        if sec*24<=b: return S[n]+x+(sec*24-a)/24/s
        x+=(b-a)/24/s
    return S[n]+x
sp=lambda n,sec:[s for a,b,s in dict((p[0],p[2]) for p in P)[n] if a<=sec*24<b][0]
_L={'P1':('1d',4.24,1.15),'A1':('3',.98,.97),'A1b':('3',2.18,.88),'R1':('4',1.36,.85),'R2':('4',2.5,.82),'R3b':('4',4.2,.94),'P2':('5',.8,.88),'A2':('5',2.54,.85),'A4':('6',.5,.76),'R5':('6',1.84,.94),'R6':('7',.22,1),'R6b':('7',1.28,.97),'R6c':('7',2.38,.94),'R6d':('7',3.22,.94),'A5':('8',5.56,1)}
L={q:(n,x,k/sp(n,x)) for q,(n,x,k) in _L.items()}
T={q:at(n,x) for q,(n,x,_) in L.items()}
SEND=.55; K1=at('1b',.66); K2=at('7',3.92); NG=at('6',2.95); GO=at('8',5.75); NET=at('1c',2.05)
if __name__=='__main__': print({k:round(v,2) for k,v in S.items()},round(END,2),round(DUR,2)); print({k:(round(T[k],2),round(1/L[k][2],2)) for k in L})
