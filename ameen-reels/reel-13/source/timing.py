import json,numpy as np,subprocess,wave
cuts=[0,3.02,4.30,7.12,8.06,13.29,16.0,17.93,22.46,25.12,27.45,30.31,34.23,37.02,40.98]
gap={0:.5,1:.05,2:.75,4:1.05,5:.35,6:.75,8:.95,10:.35,11:.9,13:1.15}
who="RAARRAARARARAR"
words=[l for l in """Five 0 .32|files, .4 1.12|zero 1.28 1.6|labels. 1.68 2.24|Ready? 2.56 3.0
Born 3.44 3.6|ready! 3.68 4.2
General 4.3 4.7|news. 4.86 5.4|It 5.82 5.9|can 5.98 6.06|be 6.14 6.22|shared 6.3 6.62|with 6.7 6.86|the 6.9 6.94|news. 7.02 7.65
Then 7.4 7.5|it's 7.5 7.6|Public. 7.68 7.95
Weekend 8.48 8.88|barbecue 9.04 9.52|photos. 9.68 10.3|Ameen... 10.72 11.3|is 11.52 11.6|that 11.72 11.84|you, 11.92 12.3|with 12.48 12.56|the 12.6 12.64|ribs? 12.72 13.25
Non-Business 13.52 14.24|Use. 14.32 14.72|Moving 14.88 15.12|on! 15.2 15.7
Office 16.3 16.4|move 16.4 16.56|memo. 16.64 17.1|Public? 17.36 17.7
It's 18.16 18.2|for 18.24 18.32|employees, 18.72 19.28|not 19.36 19.52|the 19.56 19.6|whole 19.68 19.84|world. 19.92 20.6|Company 20.88 21.28|General 21.44 21.76|Use. 21.92 22.35
Salary 22.6 23.12|list. 23.2 23.76|General 24 24.32|use 24.4 24.64|too? 24.72 25.05
Want 25.28 25.52|everyone 25.6 26.08|to 26.12 26.16|see 26.32 26.4|your 26.48 26.56|salary? 26.64 27.2
Confidential! 27.96 28.72|Very 29.04 29.36|confidential! 29.44 30.2
Last 30.48 30.72|one. 30.8 31.12|This 31.6 31.76|project 31.84 32.16|file 32.24 32.48|belongs 32.56 32.96|to 33 33.04|a 33.12 33.2|government 33.28 33.6|entity. 33.68 34
Gov 34.56 34.8|Confidential. 34.88 35.92|No 36.16 36.32|guessing. 36.4 36.9
Label 37.28 37.52|it 37.6 37.76|before 37.92 38.08|you 38.16 38.24|share 38.36 38.48|it. 38.56 38.92|Not 39.12 39.28|sure? 39.36 39.9|Ask 40.08 40.32|first. 40.4 40.9""".split('\n')]
sr=48000
v=np.frombuffer(subprocess.run('ffmpeg -v error -i voice.mp3 -ac 1 -ar 48000 -f f32le -',shell=True,capture_output=True).stdout,'f4')
nw=np.frombuffer(subprocess.run('ffmpeg -v error -i news.mp3 -ac 1 -ar 48000 -f f32le -',shell=True,capture_output=True).stdout,'f4').copy()
R=lambda x:np.sqrt((x[np.abs(x)>.01]**2).mean())
nz=np.where(np.abs(nw)>.01)[0];nw=nw[:min(len(nw),nz[-1]+int(.08*sr))]*(R(v[int(4.4*sr):int(7*sr)])/R(nw));NL=len(nw)/sr;print('news',nz[0]/sr,NL)
off=0;L=[];seg=[]
for i in range(14):
    off+=gap.get(i,.12);a,b=cuts[i],cuts[i+1]
    ws=[[x[0],round(float(x[1])+off,3),round(float(x[2])+off,3)] for x in (w.split() for w in words[i].split('|'))]
    L.append(dict(who=who[i],s=ws[0][1],e=ws[-1][2],w=ws));seg.append((a,b,off))
    if i==2:off+=NL-(b-a)
END=round(cuts[-1]+off,2);D=round((END+4.6)*30)/30
o=np.zeros(int(D*sr),'f4')
for a,b,k in seg:
    x=nw.copy() if a==cuts[2] else v[int(a*sr):int(b*sr)].copy();n=int(.012*sr);x[:n]*=np.linspace(0,1,n);x[-n:]*=np.linspace(1,0,n)
    j=int((a+k)*sr);o[j:j+len(x)]+=x
w=wave.open('voice.wav','wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(sr);w.writeframes((np.clip(o,-1,1)*32000).astype('<i2').tobytes())
N=round(D*30);F=sr//30
rms=np.array([np.sqrt((o[max(0,i*F-F//2):i*F+F+F//2]**2).mean()) for i in range(N)])
json.dump(dict(D=D,END=END,L=L,N=N,rms=[round(float(x),4) for x in rms]),open('timing.json','w'))
print(D,END);[print(i,l['who'],l['s'],l['e'],' '.join(x[0] for x in l['w'])) for i,l in enumerate(L)]
