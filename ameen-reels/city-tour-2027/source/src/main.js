import * as THREE from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {buildCity,roadPt} from './city.js';
const $=s=>document.querySelector(s),cv=$('#view'),vid=$('#ameen');
const TOUR=20,END=47,q=new URLSearchParams(location.search),OFF=q.has('offline');
const rn=new THREE.WebGLRenderer({canvas:cv,antialias:true,preserveDrawingBuffer:OFF,powerPreference:'high-performance'});
rn.shadowMap.enabled=true;rn.shadowMap.type=THREE.PCFShadowMap;rn.toneMapping=THREE.ACESFilmicToneMapping;rn.toneMappingExposure=1.02;rn.autoClear=false;
const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(40,1,.5,4200);
const sun=new THREE.Vector3(-.62,.44,.64).normalize();
// evening sky: one shader for the dome and for reflections
const skyM=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{s:{value:sun}},vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 d;uniform vec3 s;void main(){vec3 n=normalize(d);float h=max(n.y,0.);vec3 c=mix(vec3(.90,.72,.50),vec3(.52,.60,.66),smoothstep(0.,.22,h));c=mix(c,vec3(.20,.33,.50),smoothstep(.15,.9,h));float g=max(dot(n,s),0.);c+=vec3(1.,.62,.28)*(.34*pow(g,6.)+.5*pow(g,60.))+vec3(9.,7.,4.5)*smoothstep(.9993,.9997,g);if(n.y<0.)c=mix(c,vec3(.50,.40,.28),smoothstep(0.,-.12,n.y));gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});
const sky=new THREE.Mesh(new THREE.SphereGeometry(3600,32,20),skyM);
{const pm=new THREE.PMREMGenerator(rn),s2=new THREE.Scene();s2.add(sky);sc.environment=pm.fromScene(s2,0,1,5000).texture;sc.environmentIntensity=.62}
sc.add(sky);sc.fog=new THREE.Fog(0xd9c4a0,340,1800);
const dl=new THREE.DirectionalLight(0xffd3a0,3.5);dl.position.copy(sun).multiplyScalar(700);dl.castShadow=true;{const c=dl.shadow.camera;c.left=-420;c.right=420;c.top=330;c.bottom=-330;c.near=60;c.far=1500;const S=Math.min(rn.capabilities.maxTextureSize,innerWidth<800&&!OFF?4096:8192);dl.shadow.mapSize.set(S,S);dl.shadow.bias=-.0004;dl.shadow.normalBias=.35}sc.add(dl,dl.target);
const city=buildCity(sc);rn.shadowMap.autoUpdate=false;rn.shadowMap.needsUpdate=true;
/* camera path: a clamped cubic spline through time, so speed and turning stay continuous */
const rp=(s,o,y)=>{const p=roadPt(s,o);return[p[0],y,p[1]]};
const K=[ // time, camera, [heading (0 = along the avenue), tilt]
 [0,[-318,212,322],[47,-25]],[3,[-276,166,282],[43,-23]],[5.3,[-226,92,210],[29,-16]],
 [7.3,[-186,32,130],[16,-7]],[9,rp(-146,5.7,6.5),[10,0]],[11,rp(-94,5.7,3.8),[7,2.5]],[13,rp(-44,5.7,3.8),[3.5,2.5]],
 [14.7,rp(-13,5.5,10),[4,-1]],[16.2,[-16,44,84],[11,-10]],[18,[-84,120,176],[28,-21]],[TOUR,[-170,184,270],[43,-26]],
 [27,[-204,222,356],[55,-28]],[37,[-90,236,404],[75,-29]],[END,[50,238,404],[95,-29]]];
const spl=(()=>{const n=K.length,t=K.map(k=>k[0]),mk=f=>{const y=K.map(f),a=[],b=[],c=[],d=[],m=[];b[0]=1;c[0]=0;d[0]=0;a[n-1]=0;b[n-1]=1;d[n-1]=0; // zero velocity at both ends
  for(let i=1;i<n-1;i++){const h0=t[i]-t[i-1],h1=t[i+1]-t[i];a[i]=h1;b[i]=2*(h0+h1);c[i]=h0;d[i]=3*(h1*(y[i]-y[i-1])/h0+h0*(y[i+1]-y[i])/h1)}
  for(let i=1;i<n;i++){const w=a[i]/b[i-1];b[i]-=w*c[i-1];d[i]-=w*d[i-1]}m[n-1]=d[n-1]/b[n-1];for(let i=n-2;i>=0;i--)m[i]=(d[i]-c[i]*m[i+1])/b[i];
  return x=>{x=Math.min(t[n-1],Math.max(0,x));let i=0;while(i<n-2&&x>t[i+1])i++;const h=t[i+1]-t[i],u=(x-t[i])/h,v=1-u;return y[i]*(1+2*u)*v*v+m[i]*h*u*v*v+y[i+1]*u*u*(3-2*u)-m[i+1]*h*u*u*v}};
 const P=[0,1,2].map(a=>mk(k=>k[1][a])),L=[0,1].map(a=>mk(k=>k[2][a]));return x=>[P.map(f=>f(x)),L.map(f=>f(x))]})();
const PL=[[.5,3.6,'The city from above'],[4,6.4,'The central court'],[8.3,11.3,'Palm Avenue'],[11.8,15,'The office blocks'],[16.6,END,'The whole city']];
const tgt=new THREE.Vector3();
function place(t){const[p,l]=spl(t),y=l[0]*Math.PI/180,k=l[1]*Math.PI/180,D=p[1]>60?p[1]/Math.max(.2,Math.sin(-k)):60;cam.position.fromArray(p);tgt.set(p[0]+Math.cos(y)*Math.cos(k)*D,p[1]+Math.sin(k)*D,p[2]-Math.sin(y)*Math.cos(k)*D);const a=cam.aspect<1?1:0;if(a){const k=THREE.MathUtils.smoothstep(p[1],12,150)*.42;cam.position.addScaledVector(cam.position.clone().sub(tgt).normalize().multiplyScalar(cam.position.y/.42),k)}cam.lookAt(tgt)}
/* picture layers drawn after the city, on the same canvas, so a recording holds exactly what is on screen */
const quad=new THREE.Scene(),oc=new THREE.OrthographicCamera(-1,1,1,-1,0,1),full=new THREE.PlaneGeometry(2,2);
let rt=null;const post=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{t:{value:null},px:{value:new THREE.Vector2()},b:{value:0}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`varying vec2 v;uniform sampler2D t;uniform vec2 px;uniform float b;void main(){float k=smoothstep(.16,.54,abs(v.y-.46))*b;vec3 c=vec3(0.);float w=0.;for(int i=0;i<22;i++){float f=float(i),r=sqrt((f+.5)/22.)*k,a=f*2.39996;vec3 s=texture2D(t,v+vec2(cos(a),sin(a))*r*px).rgb;c+=s;w+=1.;}c/=w;c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.08);float g=1.-.26*pow(length((v-.5)*vec2(1.,.9))*1.35,2.6);gl_FragColor=vec4(c*g,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});quad.add(new THREE.Mesh(full,post));
const over=new THREE.Scene();let aT=new THREE.VideoTexture(vid);aT.colorSpace=THREE.NoColorSpace;aT.generateMipmaps=false;aT.minFilter=THREE.LinearFilter;
const aM=new THREE.ShaderMaterial({transparent:true,depthTest:false,toneMapped:false,uniforms:{t:{value:aT},o:{value:0}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec2 v;uniform sampler2D t;uniform float o;void main(){vec2 p=clamp(v,vec2(.002),vec2(.998));vec3 c=texture2D(t,vec2(p.x,.5+p.y*.5)).rgb;float a=smoothstep(.06,.95,texture2D(t,vec2(p.x,p.y*.5)).g);gl_FragColor=vec4(c,a*o);}`});
const ame=new THREE.Mesh(new THREE.PlaneGeometry(1,1),aM);
const cc=document.createElement('canvas'),cg=cc.getContext('2d');const cT=new THREE.CanvasTexture(cc);cT.colorSpace=THREE.NoColorSpace;cT.generateMipmaps=false;cT.minFilter=THREE.LinearFilter;cT.premultiplyAlpha=true;
const cM=new THREE.ShaderMaterial({transparent:true,depthTest:false,toneMapped:false,premultipliedAlpha:true,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,uniforms:{t:{value:cT},o:{value:0}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;uniform sampler2D t;uniform float o;void main(){gl_FragColor=texture2D(t,v)*o;}'});
const cap=new THREE.Mesh(new THREE.PlaneGeometry(1,1),cM);ame.renderOrder=1;cap.renderOrder=2;over.add(ame,cap);const ov=new THREE.OrthographicCamera(0,1,1,0,-1,1);
let W=0,H=0,capTxt='';
function size(w,h){W=w;H=h;rn.setPixelRatio(1);rn.setSize(w,h,false);rt?.dispose();rt=new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,samples:4});post.uniforms.t.value=rt.texture;cam.aspect=w/h;cam.fov=w<h?52:38;cam.updateProjectionMatrix();ov.right=w;ov.top=h;ov.updateProjectionMatrix();
 const port=w<h,ah=port?h*.35:h*.6,aw=ah*720/760;ame.scale.set(aw,ah,1);ame.position.set(port?w*.5+(w-aw)*.0:w-aw*.5-w*.015,ah/2-1,0);capTxt=''}
function caption(s){if(s===capTxt)return;capTxt=s;const u=Math.min(W,H)/1080,port=W<H,fs=Math.round((port?52:46)*u),pad=Math.round(30*u);cg.font=`600 ${fs}px Alexandria`;const w=Math.ceil(cg.measureText(s).width)+pad*2,h=Math.round(fs*1.95);cc.width=w;cc.height=h;cg.font=`600 ${fs}px Alexandria`;cg.fillStyle='rgba(20,30,43,.82)';cg.beginPath();cg.roundRect(0,0,w,h,h*.2);cg.fill();cg.fillStyle='#fff3dd';cg.textBaseline='middle';cg.fillText(s,pad,h*.53);cT.dispose();cT.needsUpdate=true;cap.scale.set(w,h,1);cap.position.set(port?W/2:W*.04+w/2,(port?H*.045:H*.075)+h/2,0)}
const ss=THREE.MathUtils.smoothstep;
const SPK=[[.0,15.0],[34.08,45.9]]; // when Ameen is speaking on camera
function overlays(t){let o=0,s='';for(const[a,b,x]of PL)if(t>=a&&t<=b){s=x;o=ss(t,a,a+.5)*(1-ss(t,b-.5,b))}if(t>25)o*=1-ss(t,25,25.6);if(s)caption(s);cM.uniforms.o.value=o;cap.visible=o>0;
 o=0;for(const[a,b]of SPK)if(t>=a&&t<=b)o=ss(t,a,a+.4)*(1-ss(t,b-.35,b));aM.uniforms.o.value=o;ame.visible=o>0}
const mini=()=>ss(cam.position.y,14,110);
function draw(time,t){city.update(time);sky.position.copy(cam.position);rn.setRenderTarget(rt);rn.clear();const tm=rn.toneMapping;rn.toneMapping=THREE.NoToneMapping;rn.render(sc,cam);rn.toneMapping=tm;rn.setRenderTarget(null);const r=mini()*H*.0062;post.uniforms.b.value=1;post.uniforms.px.value.set(r/W,r/H);rn.clear();rn.render(quad,oc);if(t>=0){overlays(t);rn.render(over,ov)}}
/* offline drawing, used to make the finished video */
if(OFF){document.body.className='offline';size(+q.get('w')||1920,+q.get('h')||1080);const im=new THREE.Texture();im.colorSpace=THREE.NoColorSpace;im.generateMipmaps=false;im.minFilter=THREE.LinearFilter;aM.uniforms.t.value=im;
 window.frame=async(t,src)=>{if(src){const i=new Image();i.src=src;await i.decode();im.image=i;im.needsUpdate=true}place(t);draw(t,t);return cv.toDataURL('image/jpeg',.96)};window.path=t=>{place(t);return[cam.position.toArray(),cam.getWorldDirection(new THREE.Vector3()).toArray()]};window.at=(p,l)=>{cam.position.set(...p);cam.lookAt(...l);draw(3,-1);return cv.toDataURL('image/jpeg',.95)};document.fonts.load('600 40px Alexandria').then(()=>window.ready=1)}
else{
 const oc2=new OrbitControls(cam,cv);oc2.enableDamping=true;oc2.maxPolarAngle=1.5;oc2.minDistance=25;oc2.maxDistance=750;oc2.autoRotateSpeed=.35;oc2.autoRotate=!matchMedia('(prefers-reduced-motion: reduce)').matches;
 const home=()=>{place(0);oc2.target.copy(tgt);oc2.update()};
 // the message is carried inside the page; as a blob the browser lets it be drawn and recorded
 {const e=$('#msg'),b=atob(e.textContent.trim()),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);vid.src=URL.createObjectURL(new Blob([u],{type:e.dataset.type}));e.remove()}
 let dl=null;window.claude?.use?.('downloads').then(d=>{dl=d;ui()}).catch(()=>{});const framed=!!window.claude;
 let mode='free',rec=null,file=null,fname='',url='';
 const fit=()=>{if(rec)return;const r=Math.min(devicePixelRatio||1,1.75);size(Math.round(innerWidth*r),Math.round(innerHeight*r))};fit();home();addEventListener('resize',()=>{fit();if(mode==='free')oc2.update()});
 oc2.addEventListener('start',()=>oc2.autoRotate=false);
 const say=s=>$('#note').textContent=s||'';
 let ac=null,dest=null;
 const wire=()=>{if(ac)return;const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ac=new A();const s=ac.createMediaElementSource(vid);dest=ac.createMediaStreamDestination();s.connect(ac.destination);s.connect(dest)};
 const ui=()=>{const on=mode==='tour';document.body.classList.toggle('touring',on);document.body.classList.toggle('recording',on&&!!rec);$('#tour').hidden=$('#record').hidden=on;$('#stop').hidden=!on;$('#stop').textContent=rec?'Stop recording':'Stop tour';$('#save').hidden=on||!file||(framed&&!dl)};
 async function start(record){say('');if(record&&(!cv.captureStream||!window.MediaRecorder)){say('This browser cannot record video. Open the page in Chrome, Edge or Safari.');return}
  if(record){wire();file=null}else if(ac)ac.resume();
  try{vid.currentTime=0;if(ac)await ac.resume();await vid.play()}catch(e){say('The message could not play. Tap Tour again.');return}
  if(record){const p=innerWidth<innerHeight;rec={ch:[]};size(p?1080:1920,p?1920:1080);const st=cv.captureStream(30);if(dest)dest.stream.getAudioTracks().forEach(t=>st.addTrack(t));const ty=['video/mp4;codecs=avc1.640028,mp4a.40.2','video/mp4','video/webm;codecs=vp9,opus','video/webm'].find(t=>MediaRecorder.isTypeSupported(t));
   try{rec.m=new MediaRecorder(st,{mimeType:ty,videoBitsPerSecond:12e6})}catch(e){rec=null;vid.pause();fit();say('Recording could not start in this browser.');ui();return}
   const me=rec;rec.m.ondataavailable=e=>e.data.size&&me.ch.push(e.data);rec.m.onstop=()=>{const x=/mp4/.test(rec.m.mimeType||ty)?'mp4':'webm';if(url)URL.revokeObjectURL(url);fname='city-tour-ameen-2027.'+x;file=new File(me.ch,fname,{type:x==='mp4'?'video/mp4':'video/webm'});url=URL.createObjectURL(file);st.getVideoTracks().forEach(t=>t.stop());rec=null;fit();ui();say(framed&&!dl?'The video is recorded, but this view cannot save files.':framed||touch?'Your video is ready. Tap Save video.':'Your video is ready.');save(true)};rec.m.start(1000)}
  mode='tour';ui()}
 function finish(){if(mode!=='tour')return;vid.pause();mode='free';oc2.target.copy(tgt);if(rec)rec.m.stop();ui();$('#tour').focus({preventScroll:true})}
 const touch=matchMedia('(pointer:coarse)').matches;
 async function save(auto){if(!file)return;if(framed){if(auto||!dl)return;try{await dl.save({filename:fname,data:file});say('Saved.')}catch(e){say('The video was not saved. Tap Save video to try again.')}return}if(touch&&navigator.canShare?.({files:[file]})){if(auto)return;try{await navigator.share({files:[file]});return}catch(e){if(e.name==='AbortError')return}}const a=document.createElement('a');a.href=url;a.download=fname;document.body.append(a);a.click();a.remove()}
 $('#tour').onclick=()=>start(false);$('#record').onclick=()=>start(true);$('#stop').onclick=finish;$('#save').onclick=()=>save(false);vid.onended=finish;addEventListener('keydown',e=>e.key==='Escape'&&finish());
 let vt=0,lt=0,t0=performance.now();
 rn.setAnimationLoop(now=>{const d=Math.min(.1,(now-t0)/1000);t0=now;lt+=d;if(mode==='tour'){const c=vid.currentTime;vt+=d;if(Math.abs(c-vt)>.25)vt=c;else vt+=(c-vt)*.08;vt=Math.max(0,vt);if(vt>=END-.02)return finish();place(vt);draw(lt,vt)}else{vt=0;oc2.update();if(cam.position.y<2)cam.position.y=2;draw(lt,-1)}});
 window.app={get mode(){return mode},get t(){return vt},get file(){return file},get err(){return $('#note').textContent}};document.fonts.load('600 40px Alexandria');ui();document.body.classList.add('up')}
