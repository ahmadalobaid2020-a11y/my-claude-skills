import json,subprocess
E=json.load(open('ev.json'));D=E['D'];S='../../'
ev=[f"add({E['win']-.05:.3f},whoosh(.7,300,2600),.5)"]
for i,f in enumerate(E['F']):
    ev+=[f"add({f['open']-.05:.3f},whoosh(.4,500,3000),.32)",f"add({f['pick']:.3f},pop(700),.5)",f"add({f['pick']+.38:.3f},boom(.5,70),.42)",f"add({f['pick']+.42:.3f},bell({[784,880,988,1047,1175][i]},.8),.12)"]
    if f.get('wrong'):ev+=[f"add({f['wrong'][1]:.3f},pop(420),.4)",f"add({f['wrong'][1]+.05:.3f},np.sign(np.sin(2*np.pi*150*T(.28)))*np.exp(-T(.28)*7),.07)"]
ev+=[f"add({E['grid']+.35+i*.13:.3f},pop({600+i*90}),.38)" for i in range(5)]+[f"add({E['outro']:.3f},whoosh(.7,300,2400),.45)",f"add({E['outro']+.6:.3f},bell(1047,1.4),.14)"]
open('sfx.py','w').write(open(S+'sfxhead.py').read().replace('DUR',str(D))+'\n'+'\n'.join(ev)+'\n'+open(S+'sfxtail.py').read())
subprocess.run(['python3','sfx.py'],check=True)
fc=f"[1:a]aresample=48000,asplit[v][k];[v]pan=stereo|c0=c0|c1=c0,highpass=f=80,acompressor=threshold=0.1:ratio=3:attack=8:release=120:makeup=1.8[vo];[0:a]atrim=0:{D},aresample=48000,volume=0.4,afade=t=in:d=0.3,afade=t=out:st={D-1.8}:d=1.8[m];[m][k]sidechaincompress=threshold=0.03:ratio=5:attack=30:release=350[md];[2:a]volume=0.55[s];[vo][md][s]amix=3:normalize=0,loudnorm=I=-15:TP=-1.5:LRA=11,aresample=48000[a]"
subprocess.run(['ffmpeg','-v','error','-y','-stream_loop','-1','-i',S+'music/flick-music-2-playful.mp3','-i','voice.wav','-i','sfx.wav','-filter_complex',fc,'-map','[a]','-t',str(D),'hf/assets/mix.wav'],check=True)
