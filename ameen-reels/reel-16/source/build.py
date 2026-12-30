from cfg import *
bad='<span class="mk r"><svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19" stroke="#fff" stroke-width="4" fill="none"/></svg></span>'
ok='<span class="mk g"><svg viewBox="0 0 24 24"><path d="M4 12.500l5.500 5.500L20 7" stroke="#fff" stroke-width="4" fill="none"/></svg></span>'
cl=lambda i,a,b,k,h,c='':f'<div class="clip full {c}" id="{i}" data-start="{a:.3f}" data-duration="{b-a:.3f}" data-track-index="{k}">{h}</div>\n'
rows=[('To','sami****@gmail.com'),('File','PMT projects details.pdf'),('Data owner approval','None')]
var='<div class="mon"><div class="vh">VAR CHECK</div>'+''.join(f'<div class="vr" id="r{i}"><small>{a}</small><b>{b}</b>{bad}</div>' for i,(a,b) in enumerate(rows))+'</div>'
chk='<div class="ck4">'+''.join(f'<div class="c" id="c{i}">{ok}<b>{x}</b></div>' for i,x in enumerate(['Right person','Right file','Approved','Official channel']))+'</div>'
h=f'''<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=1080, height=1920"><script src="assets/gsap.min.js"></script><style>
@font-face{{font-family:Int;font-weight:500;src:url(assets/fonts/Inter-Medium.otf)}}@font-face{{font-family:Int;font-weight:600;src:url(assets/fonts/Inter-SemiBold.otf)}}@font-face{{font-family:Int;font-weight:700;src:url(assets/fonts/Inter-Bold.otf)}}@font-face{{font-family:Dis;font-weight:800;src:url(assets/fonts/InterDisplay-ExtraBold.otf)}}
*{{box-sizing:border-box;margin:0}}html,body{{width:1080px;height:1920px;overflow:hidden;background:#000}}#root{{position:relative;width:1080px;height:1920px;overflow:hidden;font-family:Int;color:#fff}}
.full,#vid{{position:absolute;left:0;top:0;width:1080px;height:1920px;overflow:hidden}}
.msg{{position:absolute;left:40px;top:1680px;width:1000px;height:186px;background:#fff;border-radius:34px;color:#0b1c40;padding:26px 36px}}.msg p{{display:flex;align-items:center;height:67px;font:700 41px/1 Int;letter-spacing:-.5px;white-space:nowrap}}.msg i{{font:500 34px/1 Int;color:#5d6983;width:86px}}
.btn{{position:absolute;right:30px;top:46px;font:700 42px/1 Int;padding:26px 44px;border-radius:20px;color:#fff;background:#1f6fff}}.sent{{background:#12804c}}
.mon{{position:absolute;left:74px;top:122px;width:938px;height:530px;padding:22px 30px}}.vh{{font:800 50px/1 Dis;color:#ffd23f;height:66px}}
.vr{{position:relative;height:134px;border-top:3px solid #2c4a86;padding-top:18px}}.vr small{{display:block;font:500 31px/1 Int;color:#b9c9ee;margin-bottom:12px}}.vr b{{font:700 50px/1.1 Int;white-space:nowrap}}
.mk{{width:78px;height:78px;border-radius:50%;display:grid;place-items:center;flex:none}}.mk svg{{width:50px}}.vr .mk{{position:absolute;right:0;top:28px}}.r{{background:#d4202f}}.g{{background:#17a05f}}
.ck4{{position:absolute;left:110px;top:70px;width:860px;background:#0b1c40;border-radius:36px;padding:26px 44px}}.c{{display:flex;align-items:center;gap:30px;height:98px;font:700 52px/1 Int}}.c .mk{{width:70px;height:70px}}
.st{{position:absolute;left:0;width:1080px;display:grid;place-items:center}}.stamp{{font:800 150px/1 Dis;letter-spacing:2px;padding:26px 54px 34px;border-radius:34px;border:14px solid #fff;color:#fff;white-space:nowrap}}
#end{{background:#000;text-align:center}}#end img{{position:absolute;left:290px;top:490px;width:500px}}.e{{position:absolute;left:0;width:1080px;font:800 88px/1.1 Dis}}
</style></head><body><div id="root" data-composition-id="main" data-start="0" data-width="1080" data-height="1920" data-fps="30" data-duration="{DUR}">
<video id="vid" class="clip" src="assets/world.mp4" data-start="0" data-duration="{END}" data-track-index="1" muted playsinline></video>
'''
h+=cl('m0',0,S['1d']-0.5/30,2,'<div class="msg"><p><i>To</i>sami****@gmail.com</p><p><i>File</i>PMT projects details.pdf</p><div class="btn" id="b0">Send</div><div class="btn sent" id="b1">Sent</div></div>')
h+=cl('m1',S['4'],S['5']-0.5/30,3,var)
h+=cl('n0',NG,S['7']-0.5/30,4,'<div class="st" style="top:1270px"><div class="stamp r">NO GOAL</div></div>')
h+=cl('m2',S['7'],S['8']-0.5/30,5,chk)
h+=cl('n1',GO,END,6,'<div class="st" style="top:1460px"><div class="stamp g">GOAL</div></div>')
h+=f'<div class="clip full" id="end" data-start="{END}" data-duration="{DUR-END:.3f}" data-track-index="7"><img id="lg" src="assets/logo.jpg"><div class="e" style="top:1030px">UR ISA Group</div><div class="e" style="top:1180px;font-size:66px;color:#ffd23f">Check before you share.</div></div>\n'
h+=f'''</div><script>const tl=gsap.timeline({{paused:true}});
gsap.set('#b1',{{opacity:0}});tl.to('#b0',{{scale:.88,duration:.08}},{SEND-.08}).set('#b0',{{opacity:0}},{SEND}).set('#b1',{{opacity:1}},{SEND});
{[round(T[q],3) for q in('R1','R2','R3b')]}.forEach((t,i)=>{{tl.fromTo('#r'+i,{{opacity:0}},{{opacity:1,duration:.2}},t-.1);tl.fromTo('#r'+i+' .mk',{{scale:0}},{{scale:1,duration:.3,ease:'back.out(2)'}},t+[.55,.75,.8][i])}});
{[round(T[q],3) for q in('R6','R6b','R6c','R6d')]}.forEach((t,i)=>{{tl.fromTo('#c'+i,{{opacity:.35}},{{opacity:1,duration:.15}},t);tl.fromTo('#c'+i+' .mk',{{scale:0}},{{scale:1,duration:.3,ease:'back.out(2)'}},t+.15)}});
[['#n0',{NG}],['#n1',{GO}]].forEach(([e,t])=>tl.fromTo(e+' .stamp',{{scale:2.2,opacity:0,rotation:-12}},{{scale:1,opacity:1,rotation:-4,duration:.16,ease:'power3.in'}},t));
tl.fromTo('#lg',{{scale:.8,opacity:0}},{{scale:1,opacity:1,duration:.4,ease:'power2.out'}},{END+.05});tl.fromTo('.e',{{opacity:0}},{{opacity:1,duration:.35,stagger:.15}},{END+.25});tl.set({{}},{{}},{DUR});
window.__timelines=window.__timelines||{{}};window.__timelines['main']=tl;</script></body></html>'''
open('film/index.html','w').write(h); print(S,END,DUR)
