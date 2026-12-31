import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
let sd=7;export const R=()=>{sd=(sd*1664525+1013904223)>>>0;return sd/4294967296};
const rr=(a,b)=>a+(b-a)*R();
// the avenue: a long gentle arc
export const roadZ=x=>70+x*x/1500;
export const roadPt=(s,off=0)=>{const x=s,z=roadZ(x),d=2*x/1500,n=Math.hypot(1,d);return[x-d/n*off,z+off/n,Math.atan2(d,1)]};
function tex(w,h,fn,rep=true,aniso=8){const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=aniso;return t}
const speck=(g,w,h,n,a,cols)=>{for(let i=0;i<n;i++){g.globalAlpha=R()*a;g.fillStyle=cols[R()*cols.length|0];const s=.6+R()*2.2;g.fillRect(R()*w,R()*h,s,s)}g.globalAlpha=1};
export function buildCity(scene,env){
 const mats={
  stone:new THREE.MeshStandardMaterial({map:tex(256,256,(g,w,h)=>{g.fillStyle='#c2b49c';g.fillRect(0,0,w,h);for(let y=0;y<4;y++)for(let x=0;x<2;x++){g.fillStyle=`rgba(${R()<.5?'255,240,215':'90,70,45'},${R()*.09})`;g.fillRect(x*128,y*64,128,64)}g.strokeStyle='rgba(80,62,42,.38)';g.lineWidth=1.5;for(let y=0;y<=4;y++){g.beginPath();g.moveTo(0,y*64);g.lineTo(w,y*64);g.stroke()}for(let x=0;x<=2;x++){g.beginPath();g.moveTo(x*128,0);g.lineTo(x*128,h);g.stroke()}speck(g,w,h,1500,.12,['#fff','#6b573c'])}),roughness:.9}),
  windows:null,glass:null,
  roof:new THREE.MeshStandardMaterial({color:0xa99f8c,roughness:.95}),
  white:new THREE.MeshStandardMaterial({color:0xe9e4d8,roughness:.7}),
  dark:new THREE.MeshStandardMaterial({color:0x2a2d31,roughness:.7}),
  panel:new THREE.MeshStandardMaterial({color:0x26364c,roughness:.25,metalness:.5}),
  asphalt:new THREE.MeshStandardMaterial({map:tex(256,256,(g,w,h)=>{g.fillStyle='#4b4a49';g.fillRect(0,0,w,h);speck(g,w,h,9000,.25,['#777','#222','#8d857a'])}),roughness:.95}),
  lot:new THREE.MeshStandardMaterial({color:0x7a7266,roughness:1}),
  paving:new THREE.MeshStandardMaterial({map:tex(256,256,(g,w,h)=>{g.fillStyle='#bfb098';g.fillRect(0,0,w,h);for(let y=0;y<8;y++)for(let x=0;x<4;x++){g.fillStyle=`rgba(${R()<.5?'255,245,225':'95,75,50'},${R()*.13})`;g.fillRect(x*64+(y%2)*32,y*32,64,32)}g.strokeStyle='rgba(90,72,50,.35)';for(let y=0;y<8;y++){g.strokeRect(-1,y*32,w+2,32);for(let x=0;x<5;x++){g.beginPath();g.moveTo(x*64+(y%2)*32,y*32);g.lineTo(x*64+(y%2)*32,y*32+32);g.stroke()}}}),roughness:.95}),
  kerb:new THREE.MeshStandardMaterial({color:0xd8cfbd,roughness:.9}),
  grass:new THREE.MeshStandardMaterial({map:tex(256,256,(g,w,h)=>{g.fillStyle='#66733a';g.fillRect(0,0,w,h);speck(g,w,h,14000,.4,['#8c9a4c','#45532a','#a1a65a'])}),roughness:1}),
  hedge:new THREE.MeshStandardMaterial({color:0x4c5c2c,roughness:1,flatShading:true}),
  line:new THREE.MeshStandardMaterial({color:0xe6e0d2,roughness:.9,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),
  canopy:new THREE.MeshStandardMaterial({color:0xf1ecdf,roughness:.8,side:2}),
  sand:null};
 const winMap=(e)=>tex(512,512,(g,w,h)=>{g.fillStyle=e?'#000':'#b8a68a';g.fillRect(0,0,w,h);for(let y=0;y<4;y++)for(let x=0;x<4;x++){const X=x*128+22,Y=y*128+20;if(e){if([3,6,13].includes(y*4+x)){g.fillStyle='#ffce8a';g.fillRect(X+4,Y+4,76,84)}continue}g.fillStyle='rgba(70,52,32,.55)';g.fillRect(X-4,Y-6,92,8);const q=g.createLinearGradient(0,Y,0,Y+92);q.addColorStop(0,'#141c27');q.addColorStop(1,'#33424f');g.fillStyle=q;g.fillRect(X,Y,84,92);g.fillStyle='#8f8068';g.fillRect(X+40,Y,4,92);g.fillStyle='rgba(255,240,215,.5)';g.fillRect(X-3,Y+92,90,4);if(R()<.4){g.fillStyle='rgba(214,200,172,.55)';g.fillRect(X+2,Y+2,80,16+R()*46)}}if(!e){g.strokeStyle='rgba(70,54,36,.35)';for(let y=0;y<4;y++){g.beginPath();g.moveTo(0,y*128+1);g.lineTo(w,y*128+1);g.stroke()}}});
 mats.windows=new THREE.MeshStandardMaterial({map:winMap(0),emissiveMap:winMap(1),emissive:0xffffff,emissiveIntensity:.35,roughness:.7});
 mats.glass=new THREE.MeshStandardMaterial({map:tex(512,512,(g,w,h)=>{for(let y=0;y<4;y++)for(let x=0;x<8;x++){const v=R();g.fillStyle=`rgb(${92+v*34},${108+v*38},${124+v*42})`;g.fillRect(x*64,y*128,64,128);g.fillStyle='rgba(20,27,36,.5)';g.fillRect(x*64,y*128+96,64,32)}g.strokeStyle='#11151b';g.lineWidth=4;for(let x=0;x<=8;x++){g.beginPath();g.moveTo(x*64,0);g.lineTo(x*64,h);g.stroke()}g.lineWidth=6;for(let y=0;y<=4;y++){g.beginPath();g.moveTo(0,y*128);g.lineTo(w,y*128);g.stroke()}}),roughness:.13,metalness:.92,envMapIntensity:1.25});
 const B={};const add=(m,g)=>{(B[m]??=[]).push(g.index?g.toNonIndexed():g)};
 const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),Y=new THREE.Vector3(0,1,0);
 // box with texture coordinates in metres; faces may use different materials: {side:mat}
 function box(m,x,y,z,w,h,d,rot=0,frame=null,uv=8){const g=new THREE.BoxGeometry(w,h,d).toNonIndexed(),u=g.attributes.uv,dims=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];
  for(let f=0;f<6;f++)for(let i=0;i<6;i++){const k=f*6+i;u.setXY(k,u.getX(k)*dims[f][0]/uv,u.getY(k)*dims[f][1]/uv)}
  g.rotateY(rot);g.translate(x,y+h/2,z);if(frame)g.applyMatrix4(frame);add(m,g)}
 const flat=(m,x,z,w,d,y,frame,uv=6)=>{const g=new THREE.PlaneGeometry(w,d).toNonIndexed(),u=g.attributes.uv;for(let i=0;i<6;i++)u.setXY(i,u.getX(i)*w/uv,u.getY(i)*d/uv);g.rotateX(-Math.PI/2);g.translate(x,y,z);if(frame)g.applyMatrix4(frame);add(m,g)};
 function ribbon(m,off,w,y,a=-620,b=620,st=8,uv=6){const p=[],n=[],u=[];for(let s=a;s<b;s+=st){const e=Math.min(b,s+st),A=roadPt(s,off-w/2),C=roadPt(s,off+w/2),D=roadPt(e,off-w/2),E=roadPt(e,off+w/2);for(const [P,q,r] of [[A,0,s],[C,w,s],[D,0,e],[D,0,e],[C,w,s],[E,w,e]]){p.push(P[0],y,P[1]);n.push(0,1,0);u.push(q/uv,r/uv)}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));add(m,g)}
 const palms=[],cars=[],bushes=[],lamps=[];const palm=(x,z,s=1)=>palms.push([x,z,s*rr(.85,1.15),R()*6.28]);
 // avenue
 ribbon('asphalt',0,19,.05);ribbon('kerb',0,3.4,.24);ribbon('grass',0,2.8,.27);
 for(const s of[-1,1]){ribbon('kerb',s*9.8,.5,.2);ribbon('paving',s*13,6,.18);for(let x=-600;x<600;x+=9)ribbon('line',s*5.6,.16,.075,x,x+3.6,3.6);ribbon('line',s*2.15,.14,.07);ribbon('line',s*9.1,.14,.07);
  for(let x=-590;x<590;x+=13){const p=roadPt(x+rr(-.6,.6),s*15);palm(p[0],p[1],1.05)}
  for(let x=-580;x<580;x+=39){const p=roadPt(x+6,s*11);lamps.push([p[0],p[1],p[2]+(s>0?Math.PI:0)])}
  for(let x=-300;x<300;x+=13){const p=roadPt(x+6.5,s*15.2);bushes.push([p[0],.2,p[1],rr(.9,1.5)])}}
 for(let x=-590;x<590;x+=19.5){const p=roadPt(x,0);palm(p[0],p[1],.95)}
 for(const cx of[-93,-31,31,93,155])for(let k=-8;k<=8;k+=1.25)if(Math.abs(k)>1.9)ribbon('line',k,.6,.085,cx-1.6,cx+1.6,3.2);
 // paved ground, cross streets and planted verges between the blocks
 ribbon('paving',-46,62,.09,-296,264,8);ribbon('paving',45,60,.09,-128,262,8);
 for(const cx of[-279,-217,-155,-93,-31,31,93,155,217]){const p=roadPt(cx,-46),F=new THREE.Matrix4().compose(new THREE.Vector3(p[0],0,p[1]),Q.setFromAxisAngle(Y,-p[2]).clone(),new THREE.Vector3(1,1,1)),v=new THREE.Vector3();flat('asphalt',0,2,8,66,.13,F);for(let k=-28;k<34;k+=7)flat('line',0,k,.14,3,.15,F);
  for(const s of[-1,1]){flat('grass',s*6.1,-3,3,52,.17,F);for(let k=-26;k<22;k+=9.5){v.set(s*6.1,0,k).applyMatrix4(F);palm(v.x,v.z,.95)}}}
 {const p=[];for(let i=0;i<8;i++){const x=-230+i*66,z=-118+x*x/2600;p.push([x,z])}for(const[x,z]of p){flat('paving',x,z,66,60,.08);for(const s of[-1,1]){flat('grass',x+s*28,z,5,52,.15);for(let k=-24;k<=24;k+=8)palm(x+s*28,z+k,1)}}}
 ribbon('asphalt',-86,8,.14,-290,262);for(let x=-280;x<256;x+=11)for(const s of[-1,1]){const p=roadPt(x,-86+s*6.5);if(Math.abs(p[1]+32)>24||Math.abs(p[0])>165)palm(p[0],p[1],.9)}
 // office block: two slabs, each a stone portal around dark glass, window grid at the ends
 function block(x,z,rot,hA,hB){const F=new THREE.Matrix4().compose(new THREE.Vector3(x,0,z),Q.setFromAxisAngle(Y,rot).clone(),new THREE.Vector3(1,1,1));
  const slab=(ox,oz,h,L)=>{const W=15;
   box('glass',ox,4.4,oz,W-1.4,h-5.2,L-1.6,0,F,8);            // glass core
   box('dark',ox,0,oz,W-3.5,4.4,L-4,0,F);                       // recessed lobby
   for(const s of[-1,1]){box('windows',ox,4.4,oz+s*(L/2-.9),W-2.6,h-5.6,1.4,0,F,13.6);
    for(const q of[-1,1])box('stone',ox+q*(W/2-.6),0,oz+s*(L/2-2.2),1.2,h,4.4,0,F);
    box('stone',ox,h-1.3,oz+s*(L/2-.8),W,1.6,1.6,0,F)}
   box('stone',ox,h-.9,oz,W,.9,L,0,F);box('stone',ox,3.9,oz,W-.4,.7,L-.4,0,F);
   for(const q of[-1,1])for(let k=-L/2+7;k<=L/2-6;k+=3.4)box('dark',ox+q*(W/2-.55),4.6,oz+k,.35,h-5.6,.14,0,F);
   for(let k=-L/2+2.5;k<L/2-1;k+=5.2)for(const q of[-1,1])box('stone',ox+q*(W/2-1.4),0,oz+k,.7,4,.7,0,F);
   box('roof',ox,h,oz,W-1.6,.15,L-1.6,0,F);for(const q of[-1,1]){box('stone',ox+q*(W/2-.4),h,oz,.8,1.1,L,0,F);box('stone',ox,h,oz+q*(L/2-.4),W,1.1,.8,0,F)}
   // roof frames, as in the photo
   for(const[fz,fl]of[[-L*.24,L*.36],[L*.22,L*.36]]){for(const q of[-1,1]){box('white',ox+q*4.6,h+1.6,oz+fz,.5,.5,fl,0,F);box('white',ox,h+1.6,oz+fz+q*fl/2,9.7,.5,.5,0,F);for(const e of[-1,1])box('white',ox+q*4.6,h,oz+fz+e*fl/2,.4,1.7,.4,0,F)}
    if(R()<.65)for(let i=-1;i<=1;i++)box('panel',ox+i*2.9,h+.7,oz+fz,2.5,.18,fl-1.6,0,F);else box('dark',ox,h,oz+fz,6,1.9,fl*.55,0,F)}};
  slab(-7.9,-3,hA,36);slab(7.9,3,hB,36);box('stone',0,0,0,3,Math.min(hA,hB)-3,16,0,F);
  flat('paving',0,0,44,50,.12,F);
  // entrance canopy facing the avenue
  box('white',7.9,4.2,24.5,13,.45,8,0,F);for(const q of[-1,1])box('white',7.9+q*5.6,0,27.6,.4,4.2,.4,0,F);
  for(let i=0;i<5;i++){const v=new THREE.Vector3(-19+i*1.2+rr(-1,1),0,-20+i*10).applyMatrix4(F);palm(v.x,v.z,.9)}
  for(let i=0;i<9;i++){const v=new THREE.Vector3(-17+i*4.2,.1,23.5+rr(-.5,.5)).applyMatrix4(F);if(i<5||i>7)bushes.push([v.x,.1,v.z,rr(.7,1.3)])}}
 for(let i=0;i<9;i++){const s=-248+i*62,p=roadPt(s,-45);block(p[0],p[1],-p[2],28+(i*7%3)*4,32-(i*5%3)*3.5)}          // front row
 for(let i=0;i<8;i++){const s=-230+i*66,z=-118+s*s/2600;if(Math.abs(i-3.5)>.6||1)block(s,z,Math.PI-s/2600*2,30+(i%3)*3.5,27+(i%2)*6)}  // back row
 for(const[s,a,b]of[[-93,28,33],[-31,34,29],[31,30,34],[93,34,28],[155,28,32],[217,32,28]]){const p=roadPt(s,45);block(p[0],p[1],Math.PI-p[2],a,b)}
 // central court: planted strips and white shades
 flat('paving',0,-32,330,58,.1);flat('paving',0,-48,500,100,.06);
 for(let i=0;i<9;i++){const x=-144+i*36;flat('grass',x,-32,22,40,.16);for(let k=0;k<7;k++){box('hedge',x-9+k*3,.16,-32,1.1,1+.35*(k%2),36);}for(const s of[-1,1])for(const q of[-1,1])palm(x+q*13.5,-32+s*17,1)}
 const shade=(x,z,w,d)=>{const g=new THREE.PlaneGeometry(w,d,10,10),p=g.attributes.position;for(let i=0;i<p.count;i++){const u=p.getX(i)/w*2,v=p.getY(i)/d*2;p.setZ(i,5.2+1.7*Math.abs(u*u-v*v)-.6*(1-u*u)*(1-v*v))}g.rotateX(-Math.PI/2);g.translate(x,0,z);g.computeVertexNormals();add('canopy',g);for(const a of[-1,1])for(const b of[-1,1])box('white',x+a*w/2*.96,0,z+b*d/2*.96,.25,5.2,.25)};
 for(let i=0;i<5;i++)shade(-72+i*36+18,-32,11,26);
 // parking: garage + lots
 const carCols=[0xf2efe8,0xf2efe8,0xe4e0d6,0xb9bcc0,0x8a8f96,0x2b2f36,0x6d2323,0x2c4468,0xc7bfae];const car=(x,z,r,y=0)=>cars.push([x,y,z,r,carCols[R()*carCols.length|0]]);
 function lot(cx,cz,cols,rows,rot=0,y=.06,base='lot'){const F=new THREE.Matrix4().compose(new THREE.Vector3(cx,y,cz),new THREE.Quaternion().setFromAxisAngle(Y,rot),new THREE.Vector3(1,1,1)),v=new THREE.Vector3();flat(base,0,0,cols*2.8+8,rows*8.4+6,0,F);
  for(let r=0;r<rows;r++)for(let c=0;c<=cols;c++){const X=(c-cols/2)*2.8,Z=(r-(rows-1)/2)*8.4;box('line',X,.01,Z,.1,.012,4.8,0,F);if(c<cols&&R()<.72){v.set(X+1.4,0,Z).applyMatrix4(F);car(v.x,v.z,rot+(R()<.5?0:Math.PI),v.y)}}
  if(y<1)for(let r=0;r<rows;r+=2)for(let c=0;c<=cols;c+=7){v.set((c-cols/2)*2.8,0,(r-(rows-1)/2)*8.4+4.2).applyMatrix4(F);palm(v.x,v.z,.75)}}
 // garage (large, low, cars on the roof) south-west
 {const x=-175,z=214;for(let l=0;l<3;l++){box('stone',x,l*3.6+2.5,z,150,1.15,74);box('dark',x,l*3.6,z,146,2.6,70)}box('roof',x,10.75,z,149,.12,73);for(let i=-6;i<=6;i++)for(const s of[-1,1])box('stone',x+i*12,0,z+s*37,1.4,11.4,.8);for(const s of[-1,1])box('stone',x,11,z+s*36.8,150,.9,.5);lot(x,z,46,7,0,10.9,'roof')}
 lot(130,206,44,6,.12);lot(-330,150,24,8,-.35);lot(-20,-205,60,7,0);lot(190,-225,34,8,.1);lot(-220,-212,30,6,-.1);
 // back road
 {const g=[];for(const[x,z,w,d,r]of[[0,-166,760,11,0]]){const F=new THREE.Matrix4().makeRotationY(r);flat('asphalt',x,z,w,d,.05,F);for(let k=-370;k<370;k+=9)flat('line',k,z,3.4,.16,.07,F)}for(let x=-370;x<370;x+=15)for(const s of[-1,1])palm(x,-166+s*9,1)}
 // outer planting and scrub on the sand
 for(let i=0;i<620;i++){const a=R()*6.283,r=rr(210,620),x=Math.cos(a)*r*1.15,z=Math.sin(a)*r;if(Math.abs(z-roadZ(x))<24||(Math.abs(x)<290&&z>-250&&z<roadZ(x)+30)||(x>-262&&x<-88&&z>165&&z<262)||(x>50&&x<215&&z>165&&z<250)||(x<-240&&x>-360&&z>80&&z<200))continue;R()<.55?palm(x,z,.9):bushes.push([x,0,z,rr(.8,2)])}
 for(let i=0;i<900;i++){const x=rr(-430,430),z=roadZ(x)+rr(24,190);if((x>-262&&x<-88&&z>165&&z<262)||(x>50&&x<215&&z>165&&z<250)||(x<-240&&x>-370&&z>70&&z<215)||(x>-134&&x<265&&z<roadZ(x)+80))continue;const n=Math.sin(x*.05)+Math.cos(z*.06+x*.02);if(n<-.1)continue;R()<.72?palm(x,z,rr(.7,1.05)):bushes.push([x,0,z,rr(.8,2)])}
 // distant low town
 for(let i=0;i<420;i++){const a=R()*6.283,r=rr(640,1500),w=rr(14,34),h=rr(5,15);box(R()<.7?'stone':'white',Math.cos(a)*r,0,Math.sin(a)*r,w,h,rr(14,30),R()*3,null,10)}
 for(const k in B){const m=new THREE.Mesh(mergeGeometries(B[k].map(g=>{for(const a in g.attributes)if(!['position','normal','uv'].includes(a))g.deleteAttribute(a);return g})),mats[k]);m.castShadow=!['asphalt','paving','grass','line','lot'].includes(k);m.receiveShadow=true;scene.add(m)}
 // sand
 {const g=new THREE.PlaneGeometry(5000,5000,160,160);g.rotateX(-Math.PI/2);const p=g.attributes.position,c=[],u=g.attributes.uv,A=new THREE.Color('#d3c3a6'),D=new THREE.Color('#b8a383');for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),r=Math.hypot(x,z),n=Math.sin(x*.011+Math.sin(z*.013)*2)*Math.cos(z*.009+x*.004);const k=THREE.MathUtils.smoothstep(r,520,1300);p.setY(i,k*(n*7+4)-.02);const q=A.clone().lerp(D,.5+.5*n);c.push(q.r,q.g,q.b);u.setXY(i,x/46,z/46)}g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.computeVertexNormals();
  const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,map:tex(512,512,(g,w,h)=>{g.fillStyle='#eee8de';g.fillRect(0,0,w,h);speck(g,w,h,16000,.22,['#fff','#a48a63','#c9b48f']);})}));m.receiveShadow=true;scene.add(m)}
 const inst=(g,m,list,fn,col)=>{const o=new THREE.InstancedMesh(g,m,list.length),c=new THREE.Color();list.forEach((e,i)=>{fn(e);o.setMatrixAt(i,M);if(col)o.setColorAt(i,c.set(col(e)))});o.castShadow=o.receiveShadow=true;o.frustumCulled=false;scene.add(o);return o};
 const S=new THREE.Vector3(),P=new THREE.Vector3();
 // palms: ringed trunk and arching feathered fronds
 {const H=8.2,tr=new THREE.CylinderGeometry(.19,.32,H,7,5);{const p=tr.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i)/H+.5;p.setX(i,p.getX(i)+Math.sin(y*1.6)*.35)}}tr.translate(0,H/2,0);tr.computeVertexNormals();
  const pos=[],col=[],cA=new THREE.Color('#3f5226'),cB=new THREE.Color('#93a052');const N=17;for(let i=0;i<N;i++){const a=i/N*6.283+(i%2)*.2,up=i%3==0?1.25:i%3==1?.75:.25,L=3.5+(i%4)*.22,ca=Math.cos(a),sa=Math.sin(a);const pt=t=>{const r=L*t*(1-.12*t),y=H-.1+up*t*1.9-2.9*t*t*(1.15-up*.35);return[r,y]};const K=15;for(let k=0;k<K;k++){const t0=k/K,t1=(k+.62)/K,[r0,y0]=pt(t0),[r1,y1]=pt(t1),wd=(.32+1.0*Math.sin(Math.min(1,t0*1.08+.1)*Math.PI*.92));for(const s of[-1,1]){const tip=[r0+wd*.62,y0-.36*wd,s*wd];const V=[[r0,y0,0],[r1,y1,0],tip];if(s<0)V.reverse();for(const v of V){pos.push(v[0]*ca-v[2]*sa+.35,v[1],v[0]*sa+v[2]*ca);const q=cA.clone().lerp(cB,t0*.7+(v===tip?.3:0));col.push(q.r,q.g,q.b)}}}}
  const fr=new THREE.BufferGeometry();fr.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));fr.setAttribute('color',new THREE.Float32BufferAttribute(col,3));fr.computeVertexNormals();{const n=fr.attributes.normal;for(let i=0;i<n.count;i++){n.setXYZ(i,n.getX(i)*.5,Math.abs(n.getY(i))*.5+.5,n.getZ(i)*.5)}}
  const fn=e=>M.compose(P.set(e[0],0,e[1]),Q.setFromAxisAngle(Y,e[3]),S.set(e[2],e[2],e[2]));
  inst(tr,new THREE.MeshStandardMaterial({color:0x6d5b45,roughness:1}),palms,fn);inst(fr,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85,side:2}),palms,fn)}
 {const g=new THREE.IcosahedronGeometry(1,1);const p=g.attributes.position;for(let i=0;i<p.count;i++){const k=.86+.22*Math.sin(p.getX(i)*7+p.getY(i)*9+p.getZ(i)*5);p.setXYZ(i,p.getX(i)*k,p.getY(i)*k*.72+.4,p.getZ(i)*k)}g.computeVertexNormals();inst(g,mats.hedge,bushes,e=>M.compose(P.set(e[0],e[1],e[2]),Q.setFromAxisAngle(Y,e[0]),S.set(e[3],e[3],e[3])),e=>[0xffffff,0xd8d9a8,0xc9b98a][Math.abs(e[0]*10|0)%3])}
 {const a=new THREE.CylinderGeometry(.07,.11,9,6).toNonIndexed();a.translate(0,4.5,0);const b=new THREE.BoxGeometry(.12,.12,2.6).toNonIndexed();b.translate(0,9,1.2);const c=new THREE.BoxGeometry(.34,.1,.9).toNonIndexed();c.translate(0,8.95,2.6);inst(mergeGeometries([a,b,c]),new THREE.MeshStandardMaterial({color:0x55585c,roughness:.5,metalness:.6}),lamps,e=>M.compose(P.set(e[0],.1,e[1]),Q.setFromAxisAngle(Y,-e[2]),S.set(1,1,1)))}
 // cars: shaped body, glasshouse, wheels
 const prof=(pts,w)=>{const s=new THREE.Shape(pts.map(p=>new THREE.Vector2(...p)));const g=new THREE.ExtrudeGeometry(s,{depth:w-.16,bevelEnabled:true,bevelSize:.08,bevelThickness:.08,bevelSegments:1});g.translate(0,0,-(w-.16)/2);g.rotateY(-Math.PI/2);return g};
 const body=prof([[-2.2,.35],[-2.25,.8],[-2.0,.98],[-1.55,1.02],[1.0,1.0],[2.0,.86],[2.25,.62],[2.2,.35]],1.8),top=prof([[-1.75,1.02],[-1.2,1.44],[.25,1.46],[1.05,1.0]],1.56),wh=mergeGeometries([[-1.4,-.86],[-1.4,.86],[1.4,-.86],[1.4,.86]].map(([l,s])=>{const g=new THREE.CylinderGeometry(.34,.34,.24,12);g.rotateZ(Math.PI/2);g.translate(s,.34,l);return g}));
 const bM=new THREE.MeshStandardMaterial({roughness:.32,metalness:.35}),tM=new THREE.MeshStandardMaterial({color:0x151b22,roughness:.12,metalness:.6}),wM=new THREE.MeshStandardMaterial({color:0x17181a,roughness:.8});
 const cf=e=>M.compose(P.set(e[0],e[1],e[2]),Q.setFromAxisAngle(Y,e[3]),S.set(1,1,1));inst(body,bM,cars,cf,e=>e[4]);inst(top,tM,cars,cf);inst(wh,wM,cars,cf);
 // traffic on the avenue
 const mv=[];for(let i=0;i<34;i++){const d=i%2?1:-1;mv.push({d,lane:R()<.5?3.9:7.4,s:-560+i*33+rr(-8,8),v:11,c:carCols[R()*carCols.length|0]})}
 const mk=(g,m)=>{const o=new THREE.InstancedMesh(g,m,mv.length);o.frustumCulled=false;o.receiveShadow=true;scene.add(o);return o};
 const sh=new THREE.PlaneGeometry(2.5,5.2);sh.rotateX(-Math.PI/2);const sm=new THREE.MeshBasicMaterial({map:tex(64,128,(g,w,h)=>{g.clearRect(0,0,w,h);g.filter='blur(7px)';g.fillStyle='#000';g.fillRect(12,14,w-24,h-28)},false),transparent:true,opacity:.6,depthWrite:false});
 const T=[mk(body,bM),mk(top,tM),mk(wh,wM),mk(sh,sm)];const cc=new THREE.Color();mv.forEach((e,i)=>T[0].setColorAt(i,cc.set(e.c)));
 return{update(t){mv.forEach((e,i)=>{let s=((e.s+e.d*e.v*t+580)%1160+1160)%1160-580;const p=roadPt(s,e.d>0?e.lane:-e.lane),r=Math.PI/2-p[2]+(e.d>0?0:Math.PI);for(let k=0;k<4;k++){M.compose(P.set(p[0],k==3?.1:.06,p[1]),Q.setFromAxisAngle(Y,r),S.set(1,1,1));T[k].setMatrixAt(i,M)}});T.forEach(o=>o.instanceMatrix.needsUpdate=true)}}
}
