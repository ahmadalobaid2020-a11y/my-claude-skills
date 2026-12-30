import json
T=json.load(open('timing.json'));L=T['L'];D=T['D'];END=T['END']
W=lambda i,s:next(x[1] for x in L[i]['w'] if x[0].startswith(s))
LAB=[('Public','#12a150','globe'),('Non-Business Use','#64748b','cup'),('Company General Use','#1f6feb','bldg'),('Confidential','#e07a00','lock'),('Gov Confidential','#d11a4a','col')]
IC=dict(globe='<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3.5 3 3.5 15 0 18M12 3c-3.5 3-3.5 15 0 18"/>',
cup='<path d="M5 9h11v6a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4zM16 10h2a2 2 0 0 1 0 5h-2M9 3v3M12.500 3v3"/>',
bldg='<path d="M5 21V4h9v17M14 9h5v12M3 21h18M8 8h3M8 12h3M8 16h3"/>',
lock='<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
col='<path d="M3 9l9-6 9 6zM5 9v9M10 9v9M14 9v9M19 9v9M3 21h18"/>')
svg=lambda k,s,c:f'<svg width="{s}" height="{s}" viewBox="0 0 24 24" fill="none" stroke="{c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">{IC[k]}</svg>'
FN=['General news','BBQ photos','Office move','Salary list','Gov project']
ln=lambda w,c='#dfe5ee',h=14:f'<i class="ln" style="width:{w}%;background:{c};height:{h}px"></i>'
ribs='''<svg viewBox="0 0 340 330" width="340" height="330"><defs><linearGradient id="sk" x2="0" y2="1"><stop stop-color="#ffb35c"/><stop offset="1" stop-color="#ffe6b8"/></linearGradient></defs><rect width="340" height="330" fill="url(#sk)"/><circle cx="60" cy="70" r="34" fill="#fff3d0"/><path d="M0 210q90-40 180-8t160-14v142H0z" fill="#7fb069"/></svg>'''
plate='''<svg viewBox="0 0 170 120" width="230" height="150" style="position:absolute;left:66px;top:168px"><ellipse cx="85" cy="92" rx="80" ry="20" fill="#f4f6fa" stroke="#c9d1de" stroke-width="3"/><g stroke="#4b1c0c" stroke-width="3"><rect x="18" y="38" width="134" height="46" rx="16" fill="#8f3a17"/><path d="M42 40v42M66 40v42M90 40v42M114 40v42M134 42v38" stroke="#5c220d" stroke-width="5"/></g><path d="M28 50q50-9 112 0" stroke="#d9783c" stroke-width="6" fill="none" stroke-linecap="round"/></svg>'''
bottle='''<svg viewBox="0 0 68 172" width="68" height="172" style="position:absolute;left:30px;top:106px"><path d="M26 4h16v20H26z" fill="#f4c430"/><path d="M20 22h28v12c12 6 18 12 18 26v98a12 12 0 0 1-12 12H14a12 12 0 0 1-12-12V60c0-14 6-20 18-26z" fill="#a3230f"/><rect x="2" y="74" width="64" height="50" fill="#fff3d0"/><text x="34" y="108" text-anchor="middle" font-family="Inter" font-weight="700" font-size="26" fill="#a3230f">BBQ</text></svg>'''
CARD=[f'<b class="k" style="color:#12a150">GENERAL NEWS</b><h3>Can be shared with the news</h3>{ln(100)}{ln(92)}{ln(97)}{ln(60)}<div class="web">{svg("globe",40,"#12a150")}<span>OK to share</span></div>',
f'<div class="pol"><div class="ph">{ribs}<img src="assets/man.png" class="man">{bottle}{plate}</div><span>Weekend BBQ</span></div>',
f'<b class="k" style="color:#1f6feb">STAFF MEMO</b><h3>We are moving to Floor 3</h3><div class="bx"><i></i><i></i><i></i></div>{ln(100)}<p class="to">To: all employees</p>',
f'<b class="k" style="color:#e07a00">SALARY LIST</b><div class="tb">'+''.join(f'<div class="{"me" if n=="Ameen" else ""}"><span>{n}</span><em>{a}</em></div>' for n,a in [('Employee','Salary'),('Reem','•••••'),('Ameen','•••••'),('Omar','•••••'),('Noura','•••••')])+'</div>',
f'<b class="k" style="color:#d11a4a">PROJECT FILE</b><div class="gv">{svg("col",112,"#d11a4a")}</div><h3 style="text-align:center">Government entity</h3>{ln(100,"#1b2436",18)}{ln(72,"#1b2436",18)}']
cards=''.join(f'<div class="card" id="c{i}">{c}<div class="stamp" id="s{i}" style="background:{LAB[i][1]}">{svg(LAB[i][2],34,"#fff")}<span>{LAB[i][0]}</span></div></div>' for i,c in enumerate(CARD))
rows=''.join(f'<div class="row" id="r{i}" style="top:{i*94}px"><div class="fill" id="f{i}" style="background:{c}"></div><div class="ic" style="background:{c}">{svg(k,34,"#fff")}</div><span id="t{i}">{n}</span></div>' for i,(n,c,k) in enumerate(LAB))
SH=['Public','Non-Business<br>Use','Company<br>General Use','Confidential','Gov<br>Confidential']
tiles=''.join(f'<div class="tile" id="g{i}" style="left:{28+i*187}px"><div class="fo"><svg viewBox="0 0 140 112" width="140" height="112"><path d="M6 20a10 10 0 0 1 10-10h34l14 16h60a10 10 0 0 1 10 10v60a10 10 0 0 1-10 10H16A10 10 0 0 1 6 96z" fill="#8fc4ff"/><path id="gf{i}" d="M6 44h128v52a10 10 0 0 1-10 10H16A10 10 0 0 1 6 96z" fill="#4c9dff"/></svg><b class="q" id="q{i}">?</b><b class="ck" id="k{i}">{svg(LAB[i][2],48,"#fff")}</b></div><span>{FN[i].replace(" ","<br>",1)}</span><small id="n{i}">No label</small><em id="e{i}" style="background:{LAB[i][1]}">{SH[i]}</em></div>' for i in range(5))
dots=''.join(f'<i id="d{i}"><u style="background:{LAB[i][1]}"></u></i>' for i in range(5))
# captions: one pill per sentence group
caps=[];n=0
SPL={0:['labels.'],2:['news.'],4:['photos.','Ameen...'],5:['Use.'],7:['world.'],8:['list.'],10:['Confidential!'],11:['one.'],12:['Confidential.'],13:['it.','sure?']}
for i,l in enumerate(L):
    cur=[];seen=set()
    for w in l['w']:
        cur.append(w)
        if w[0] in SPL.get(i,[]) and not(i==13 and w[0]=='it.' and w[1]<W(13,'share')) and not(i==10 and w[0] in seen):
            seen.add(w[0]);caps.append((l['who'],cur));cur=[]
    if cur:caps.append((l['who'],cur))
ch='';cj=[]
for j,(who,ws) in enumerate(caps):
    s=ws[0][1]-.06;e=min(ws[-1][2]+.3,caps[j+1][1][0][1]-.08 if j+1<len(caps) else 99)
    ch+=f'<div class="cap {who}" id="p{j}"><b>{"Reem" if who=="R" else "Ameen"}</b><div>'+' '.join(f'<span id="w{j}_{m}">{w[0]}</span>' for m,w in enumerate(ws))+'</div></div>'
    cj.append([round(s,3),round(e,3),[w[1] for w in ws]])
FILE=[dict(open=L[2]['s']-.55,pick=W(3,'Public')-.02,by='R'),dict(open=L[4]['s']-.55,pick=W(5,'Non')+.05,by='A'),
 dict(open=L[6]['s']-.55,pick=W(7,'Company')+.05,by='R',wrong=[0,W(6,'Public'),'A']),dict(open=L[8]['s']-.55,pick=W(10,'Conf')+.02,by='A',wrong=[2,W(8,'General')+.1,'A']),
 dict(open=L[11]['s']-.55,pick=W(12,'Gov')+.05,by='A')]
for a,b in zip(FILE,FILE[1:]):a['close']=b['open']-.12
FILE[4]['close']=L[13]['s']-.55
ev=dict(D=D,END=END,F=FILE,cap=cj,win=L[0]['e']-.45,grid=L[13]['s']-.4,col=[c for _,c,_ in LAB],outro=END-.02)
json.dump(ev,open('ev.json','w'))
html=f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=1080, height=1920"><title>Where does this go?</title>
<script src="assets/gsap.min.js"></script><style>
@font-face{{font-family:"Inter";font-weight:500;src:url(assets/fonts/Inter-Medium.otf)}}@font-face{{font-family:"Inter";font-weight:600;src:url(assets/fonts/Inter-SemiBold.otf)}}@font-face{{font-family:"Inter";font-weight:700;src:url(assets/fonts/Inter-Bold.otf)}}@font-face{{font-family:"InterD";font-weight:800;src:url(assets/fonts/InterDisplay-ExtraBold.otf)}}
*{{box-sizing:border-box;margin:0;padding:0}}html,body{{width:1080px;height:1920px;overflow:hidden;background:#dfe3e8}}
#root{{position:relative;width:1080px;height:1920px;overflow:hidden;font-family:Inter,sans-serif;font-weight:500;color:#101a30}}
#scene{{position:absolute;inset:0;width:1080px;height:1920px}}.layer{{position:absolute;inset:0}}
#title{{position:absolute;left:50px;top:150px;width:980px;text-align:center;font:800 124px/1.02 InterD;letter-spacing:-.035em;color:#0b1b3f}}#title span{{display:inline-block}}#title .u{{color:#0a47b8}}
#win{{position:absolute;left:50px;top:150px;width:980px;height:620px;border-radius:34px;background:#fff;box-shadow:0 40px 90px rgba(13,28,66,.32),0 0 0 2px rgba(13,28,66,.06);overflow:hidden}}
#bar{{position:absolute;left:0;top:0;width:980px;height:84px;background:#0b1b3f;color:#fff;display:flex;align-items:center;padding:0 30px;gap:18px;font-weight:700;font-size:34px}}#bar img{{width:52px;height:52px}}#dots{{margin-left:auto;display:flex;gap:12px}}#dots i{{width:44px;height:16px;border-radius:9px;background:#33456f;overflow:hidden;display:block}}#dots u{{display:block;width:100%;height:100%}}
.tile{{position:absolute;top:190px;width:176px;text-align:center;font-weight:600;font-size:30px;line-height:1.15}}.fo{{position:relative;width:140px;height:112px;margin:0 auto 16px}}.q,.ck{{position:absolute;left:0;top:44px;width:140px;text-align:center;font:800 52px/60px InterD;color:#fff}}.tile small{{position:absolute;left:0;top:220px;width:176px;height:80px;border:3px dashed #aab6ca;border-radius:16px;display:grid;place-items:center;font-size:28px;color:#5b6880}}.tile em{{position:absolute;left:0;top:220px;width:176px;display:flex;align-items:center;justify-content:center;font-style:normal;color:#fff;font-weight:700;font-size:25px;line-height:1.12;border-radius:16px;height:80px;letter-spacing:-.02em}}
#deck{{position:absolute;left:0;top:84px;width:980px;height:536px}}
.card{{position:absolute;left:30px;top:34px;width:366px;height:468px;border-radius:24px;background:#fff;box-shadow:0 16px 40px rgba(13,28,66,.2),0 0 0 2px #e6ebf3;padding:30px 26px}}.k{{font-size:26px;letter-spacing:.04em}}.card h3{{font:800 44px/1.08 InterD;letter-spacing:-.025em;margin:12px 0 20px}}.ln{{display:block;border-radius:8px;margin-bottom:16px}}.web{{display:flex;gap:14px;align-items:center;font-weight:700;font-size:30px;color:#12a150;margin-top:8px}}
.pol{{position:absolute;left:18px;top:18px;width:330px;text-align:center;font:700 32px Inter}}.ph{{position:relative;width:330px;height:290px;overflow:hidden;border-radius:12px;margin-bottom:12px}}.ph svg{{display:block}}.man{{position:absolute;left:-3px;top:24px;width:333px}}
.bx{{display:flex;gap:16px;margin-bottom:26px}}.bx i{{width:84px;height:70px;border-radius:8px;background:linear-gradient(#b9834c 0 22px,#d9a56c 22px)}}.to{{font-weight:700;font-size:30px;color:#1f6feb}}
.tb{{margin-top:10px;font-size:32px;font-weight:600}}.tb div{{display:flex;justify-content:space-between;padding:7px 14px;border-radius:12px}}.tb div:first-child{{color:#66738c;font-size:28px}}.tb em{{font-style:normal;letter-spacing:.08em}}.tb div:first-child em{{letter-spacing:0}}.tb .me{{background:#fff0dc;color:#b35c00}}.gv{{text-align:center;margin-top:12px}}.gv+h3{{margin:6px 0 18px;font-size:40px}}.gv svg{{width:92px;height:92px}}
.stamp{{position:absolute;left:-6px;bottom:18px;height:76px;border-radius:18px;color:#fff;display:flex;align-items:center;gap:10px;padding:0 18px;font-weight:700;font-size:29px;white-space:nowrap;letter-spacing:-.015em;box-shadow:0 12px 26px rgba(13,28,66,.35)}}
#rows{{position:absolute;left:424px;top:34px;width:522px;height:468px}}.row{{position:absolute;left:0;width:522px;height:84px;border-radius:20px;background:#f1f4f9;display:flex;align-items:center;gap:18px;padding:0 16px;font-weight:700;font-size:34px;letter-spacing:-.02em;overflow:hidden}}.row .fill{{position:absolute;inset:0}}.row .ic{{position:relative;width:54px;height:54px;border-radius:15px;display:grid;place-items:center}}.row span{{position:relative;white-space:nowrap}}
.cur{{position:absolute;left:50px;top:150px;width:10px;height:10px}}.cur svg{{position:absolute;left:0;top:0}}.cur b{{position:absolute;left:12px;top:56px;color:#fff;font-size:28px;font-weight:700;padding:5px 16px;border-radius:14px}}.ring{{position:absolute;left:-36px;top:-36px;width:80px;height:80px;border-radius:50%;border:7px solid}}
.capbox{{position:absolute;left:90px;top:1590px;width:900px;height:220px;display:flex;align-items:center;justify-content:center}}.cap{{position:absolute;max-width:900px;background:rgba(9,20,50,.93);border-radius:32px;padding:20px 38px 24px;text-align:center;color:#fff}}.cap b{{display:block;font-size:30px;font-weight:700;margin-bottom:4px}}.cap.R b{{color:#6fe3ff}}.cap.A b{{color:#7df0a6}}.cap div{{font-weight:700;font-size:52px;line-height:1.16;letter-spacing:-.02em;text-wrap:balance}}.cap span{{display:inline-block}}
#out{{position:absolute;left:50px;top:150px;width:980px;height:620px;border-radius:34px;background:#0b1b3f;color:#fff;overflow:hidden}}#out .lg{{position:absolute;left:54px;top:150px;width:104px}}#out .ur{{position:absolute;left:176px;top:174px;font-weight:700;font-size:44px}}#out h2{{position:absolute;left:54px;top:298px;width:540px;font:800 84px/1.02 InterD;letter-spacing:-.035em}}#out p{{position:absolute;left:54px;top:496px;width:540px;font-size:36px;line-height:1.25;font-weight:600;color:#9fd8ff}}#qrb{{position:absolute;right:54px;top:150px;width:320px;height:320px;border-radius:28px;background:#fff;padding:26px}}#qrb img{{width:268px;height:268px;display:block}}#qrt{{position:absolute;right:54px;top:496px;width:320px;text-align:center;font-weight:700;font-size:34px}}
</style></head><body><div id="root" data-composition-id="main" data-start="0" data-duration="{D:.3f}" data-width="1080" data-height="1920">
<video id="scene" class="clip" src="assets/scene.mp4" muted playsinline data-start="0" data-duration="{D:.3f}" data-track-index="0"></video>
<audio id="mix" src="assets/mix.wav" data-start="0" data-duration="{D:.3f}" data-track-index="9" data-volume="1"></audio>
<div id="ui" class="clip layer" data-start="0" data-duration="{D:.3f}" data-track-index="1">
<div id="title"><span>Where</span> <span>does</span><br><span class="u">this</span> <span class="u">go?</span></div>
<div id="win"><div id="bar"><img src="assets/logo.png" alt=""><span>Shared Folder</span><div id="dots">{dots}</div></div><div id="grid">{tiles}</div><div id="deck">{cards}<div id="rows">{rows}</div></div></div>
<div class="cur" id="cA"><div class="ring" style="border-color:#0f9d58"></div><svg width="52" height="58" viewBox="0 0 26 29"><path d="M2 2l20 12-9 2.500L8.500 26z" fill="#0f9d58" stroke="#fff" stroke-width="2.200" stroke-linejoin="round"/></svg><b style="background:#0f9d58">Ameen</b></div>
<div class="cur" id="cR"><div class="ring" style="border-color:#0b86b8"></div><svg width="52" height="58" viewBox="0 0 26 29"><path d="M2 2l20 12-9 2.500L8.500 26z" fill="#0b86b8" stroke="#fff" stroke-width="2.200" stroke-linejoin="round"/></svg><b style="background:#0b86b8">Reem</b></div>
<div id="out"><img class="lg" src="assets/logo.png" alt=""><div class="ur">UR ISA Group</div><h2>Label it before you share it.</h2><div id="qrb"><img src="assets/qr.svg" alt="QR"></div></div>
</div></div>
<script>
const V={json.dumps(ev)};
const tl=gsap.timeline({{paused:true}}),$=s=>document.querySelector(s);
const set=(e,o,t)=>tl.set(e,o,t),ft=(e,a,b,t)=>tl.fromTo(e,a,{{...b,immediateRender:false}},t);
gsap.set(['#win','#out','.stamp','.ck','.tile em','.cur','.ring','.row .fill','#dots u'],{{autoAlpha:0}});gsap.set('.card,#rows',{{autoAlpha:0}});
// hook title
tl.fromTo('#title span',{{y:0,scale:1}},{{y:-14,scale:1.04,duration:.22,stagger:.09,ease:'power2.out',yoyo:true,repeat:1}},.12);
tl.to('#title span',{{y:-90,autoAlpha:0,duration:.3,stagger:.03,ease:'power3.in'}},V.win-.3);
// window rises out of the laptop
ft('#win',{{autoAlpha:0,scale:.18,x:-190,y:820,rotation:-5}},{{autoAlpha:1,scale:1,x:0,y:0,rotation:0,duration:.7,ease:'expo.out'}},V.win);
ft('.tile',{{y:60,autoAlpha:0}},{{y:0,autoAlpha:1,duration:.4,stagger:.06,ease:'back.out(1.8)'}},V.win+.22);
tl.to('.q',{{y:-10,duration:.16,stagger:.05,yoyo:true,repeat:1,ease:'power2.out'}},V.win+.8);
const cy=i=>84+34+i*94+46,CX=884;
const go=(c,x,y,t,d=.5)=>tl.to(c,{{x,y,duration:d,ease:'power3.inOut'}},t-d);
const click=(c,t)=>{{ft(c+' .ring',{{autoAlpha:1,scale:.3}},{{autoAlpha:0,scale:1.5,duration:.45,ease:'power2.out'}},t);tl.to(c+' svg',{{scale:.8,transformOrigin:'0 0',duration:.08,yoyo:true,repeat:1}},t-.06)}};
gsap.set('#cA',{{x:560,y:700}});gsap.set('#cR',{{x:900,y:700}});
V.F.forEach((f,i)=>{{
  const t=f.open,gx=28+i*187+88,c='#c'+i;
  // open: tile grows into the document, later files slide in from the deck
  if(i==0){{tl.to('.tile',{{autoAlpha:0,y:-30,duration:.22,stagger:.03}},t);
    ft(c,{{autoAlpha:0,x:gx-232,y:-20,scale:.3,rotation:-8}},{{autoAlpha:1,x:0,y:0,scale:1,rotation:0,duration:.55,ease:'expo.out'}},t+.05);
    set('#rows',{{autoAlpha:1}},t);ft('.row',{{x:520}},{{x:0,duration:.5,stagger:.06,ease:'expo.out'}},t+.12)}}
  else ft(c,{{autoAlpha:0,x:-60,y:560,rotation:10,scale:.9}},{{autoAlpha:1,x:0,y:0,rotation:0,scale:1,duration:.55,ease:'expo.out'}},t);
  const cu=f.by=='R'?'#cR':'#cA';
  const show=(q,at)=>tl.to(q,{{autoAlpha:1,duration:.15}},at),hide=(q,at)=>tl.to(q,{{autoAlpha:0,duration:.18}},at);
  if(f.wrong){{const [k,w,b]=f.wrong,q=b=='R'?'#cR':'#cA';show(q,w-.6);go(q,CX,cy(k),w);click(q,w);
    tl.to('#r'+k,{{backgroundColor:'#ffd9d6',duration:.1}},w+.02).to('#r'+k,{{keyframes:{{x:[0,-14,14,-10,8,0]}},duration:.42}},w+.02).to('#r'+k,{{backgroundColor:'#f1f4f9',duration:.3}},w+.75);
    if(q!=cu)hide(q,w+.9);else tl.to(q,{{x:CX-14,y:'+=26',duration:.5,ease:'sine.inOut'}},w+.8)}}
  if(!f.wrong||f.wrong[2]!=f.by)show(cu,f.pick-.75);
  go(cu,CX,cy(i),f.pick,.55);click(cu,f.pick);
  ft('#f'+i,{{autoAlpha:1,scaleX:0,transformOrigin:'0 50%'}},{{scaleX:1,duration:.28,ease:'power3.out'}},f.pick);
  tl.to('#t'+i,{{color:'#fff',duration:.15}},f.pick+.06);tl.to('#r'+i,{{scale:1.04,duration:.12,yoyo:true,repeat:1}},f.pick);
  ft('#s'+i,{{autoAlpha:0,scale:2.3,rotation:9}},{{autoAlpha:1,scale:1,rotation:-4,duration:.3,ease:'power4.in'}},f.pick+.1);
  tl.to(c,{{rotation:-1.6,y:7,duration:.07}},f.pick+.4).to(c,{{rotation:0,y:0,duration:.4,ease:'elastic.out(1.1,.5)'}},f.pick+.47);
  ft('#d'+i+' u',{{autoAlpha:1,scaleX:0,transformOrigin:'0 50%'}},{{scaleX:1,duration:.35,ease:'power3.out'}},f.pick+.45);
  hide(cu,f.close-.3);
  // file away into the progress bar
  tl.to(c,{{x:560+i*50,y:-300,scale:.08,rotation:14,autoAlpha:0,duration:.36,ease:'power3.in'}},f.close-.2);
  tl.to('#f'+i,{{autoAlpha:0,duration:.25}},f.close-.05);tl.to('#t'+i,{{color:'#101a30',duration:.2}},f.close-.05);
}});
// gov: heavier hold
// tidy grid
const g=V.grid;tl.to('.row',{{x:540,duration:.35,stagger:.03,ease:'power3.in'}},g-.35);set('#rows',{{autoAlpha:0}},g+.15);
for(let i=0;i<5;i++){{const t=g+.1+i*.13;set('#q'+i+',#n'+i,{{autoAlpha:0}},g);set('#gf'+i,{{attr:{{fill:V.col[i]}}}},g);
 ft('#g'+i,{{autoAlpha:0,y:70,scale:.8}},{{autoAlpha:1,y:0,scale:1,duration:.45,ease:'back.out(1.7)'}},t);
 ft('#k'+i,{{autoAlpha:0,scale:0}},{{autoAlpha:1,scale:1,duration:.3,ease:'back.out(2.5)'}},t+.25);
 ft('#e'+i,{{autoAlpha:0,scaleX:0}},{{autoAlpha:1,scaleX:1,duration:.3,ease:'power3.out'}},t+.32)}}
// outro
const o=V.outro;ft('#out',{{autoAlpha:1,clipPath:'circle(0% at 10% 14%)'}},{{clipPath:'circle(140% at 10% 14%)',duration:.7,ease:'power3.inOut'}},o);set('#win',{{autoAlpha:0}},o+.72);
ft('#out .lg',{{scale:0,rotation:-30}},{{scale:1,rotation:0,duration:.5,ease:'back.out(1.8)'}},o+.3);ft('#out .ur',{{x:-40,autoAlpha:0}},{{x:0,autoAlpha:1,duration:.4}},o+.42);
ft('#out h2',{{y:50,autoAlpha:0}},{{y:0,autoAlpha:1,duration:.5,ease:'power3.out'}},o+.5);
ft('#qrb',{{scale:.6,autoAlpha:0}},{{scale:1,autoAlpha:1,duration:.5,ease:'back.out(1.5)'}},o+.6);
tl.to({{}},{{duration:.01}},V.D-.01);
window.__timelines=window.__timelines||{{}};window.__timelines['main']=tl;
</script></body></html>'''
open('hf/index.html','w').write(html)
