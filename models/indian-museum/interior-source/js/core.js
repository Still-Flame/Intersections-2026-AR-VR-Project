/* core.js: renderer, scene, procedural textures, materials, arched-wall builder
   Part of the Indian Museum 3D walkthrough. Classic script: load in the order given in index.html. */

const $=s=>document.querySelector(s),rnd=Math.random,PI=Math.PI;
const R=new THREE.WebGLRenderer({canvas:$('#c'),antialias:true});
R.outputEncoding=THREE.sRGBEncoding;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.05;
R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
const S=new THREE.Scene(),cam=new THREE.PerspectiveCamera(72,1,.1,900);
const OUT=new THREE.Group(),IN=new THREE.Group();IN.position.x=300;S.add(OUT,IN);

/* ---------- procedural textures ---------- */
function T(w,h,f,rx=1,ry=1,srgb=true){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);if(srgb)t.encoding=THREE.sRGBEncoding;t.anisotropy=8;return t}
const plasterT=(rx,ry,tone='#eeeae0')=>T(256,256,(g,w,h)=>{g.fillStyle=tone;g.fillRect(0,0,w,h);
 for(let i=0;i<700;i++){const v=rnd()*60|0;g.fillStyle=`rgba(${120+v},${112+v},${96+v},.16)`;g.fillRect(rnd()*w,rnd()*h,3+rnd()*14,2+rnd()*8)}
 const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'rgba(90,80,60,0)');gr.addColorStop(1,'rgba(90,80,60,.14)');g.fillStyle=gr;g.fillRect(0,0,w,h)},rx,ry);
const floorT=(rx,ry)=>T(512,512,(g,w,h)=>{const n=4,s=w/n;
 for(let i=0;i<n;i++)for(let j=0;j<n;j++){const v=rnd()*34|0;g.fillStyle=`rgb(${156+v},${88+(v*.6|0)},${60+(v*.5|0)})`;g.fillRect(i*s,j*s,s,s)}
 for(let i=0;i<5000;i++){g.fillStyle=`rgba(${rnd()<.5?'255,220,190':'60,30,20'},.09)`;g.fillRect(rnd()*w,rnd()*h,2+rnd()*6,2)}
 g.strokeStyle='rgba(55,32,22,.6)';g.lineWidth=3;for(let i=0;i<=n;i++){g.beginPath();g.moveTo(i*s,0);g.lineTo(i*s,h);g.moveTo(0,i*s);g.lineTo(w,i*s);g.stroke()}},rx,ry);
const grassT=T(512,512,(g,w,h)=>{g.fillStyle='#5f8a34';g.fillRect(0,0,w,h);
 for(let i=0;i<14000;i++){const v=rnd();g.strokeStyle=`rgba(${60+v*70|0},${110+v*80|0},${30+v*30|0},.5)`;const x=rnd()*w,y=rnd()*h;g.beginPath();g.moveTo(x,y);g.lineTo(x+rnd()*4-2,y-4-rnd()*6);g.stroke()}
 for(let i=0;i<7;i++){g.fillStyle=`rgba(150,160,60,.08)`;g.beginPath();g.arc(rnd()*w,rnd()*h,40+rnd()*60,0,7);g.fill()}},9,11);
const paveT=T(256,256,(g,w,h)=>{g.fillStyle='#b9a68c';g.fillRect(0,0,w,h);for(let i=0;i<2500;i++){g.fillStyle=`rgba(${rnd()<.5?'240,225,200':'70,55,40'},.12)`;g.fillRect(rnd()*w,rnd()*h,3,3)}
 g.strokeStyle='rgba(70,55,40,.45)';for(let i=0;i<=4;i++){g.strokeRect(i*64,0,64,256)}},30,30);
const stoneT=T(256,256,(g,w,h)=>{g.fillStyle='#b27758';g.fillRect(0,0,w,h);for(let i=0;i<5000;i++){const v=rnd();g.fillStyle=`rgba(${v<.5?'90,50,35':'230,170,130'},.16)`;g.fillRect(rnd()*w,rnd()*h,2+rnd()*5,2+rnd()*5)}});
const reliefT=T(256,512,(g,w,h)=>{g.fillStyle='#b27758';g.fillRect(0,0,w,h);for(let i=0;i<4000;i++){const v=rnd();g.fillStyle=`rgba(${v<.5?'90,50,35':'230,170,130'},.14)`;g.fillRect(rnd()*w,rnd()*h,3,3)}
 for(let r=0;r<5;r++){const y=20+r*98;g.strokeStyle='rgba(60,30,20,.55)';g.lineWidth=5;g.strokeRect(16,y,w-32,84);
  for(let k=0;k<3;k++){g.fillStyle='rgba(70,36,24,.5)';g.beginPath();g.arc(60+k*70,y+28,13,0,7);g.fill();g.fillRect(48+k*70,y+42,24,36)}}});
const woodT=T(512,256,(g,w,h)=>{for(let i=0;i<16;i++){const v=rnd()*24|0;g.fillStyle=`rgb(${176+v},${116+v},${66+v})`;g.fillRect(0,i*16,w,16);g.fillStyle='rgba(60,30,10,.5)';g.fillRect(0,i*16,w,2)}
 for(let i=0;i<800;i++){g.fillStyle='rgba(90,50,20,.18)';g.fillRect(rnd()*w,rnd()*h,20+rnd()*60,1)}},3,3);
const cloudT=T(256,128,(g,w,h)=>{for(let i=0;i<22;i++){const x=40+rnd()*176,y=45+rnd()*40,r=24+rnd()*28,gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba(255,255,255,.85)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,w,h)}});
const skyT=T(8,256,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#2f6db8');gr.addColorStop(.55,'#8fbbe6');gr.addColorStop(1,'#dbe9f3');g.fillStyle=gr;g.fillRect(0,0,w,h)});
const glowT=T(64,64,(g,w,h)=>{const gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,244,220,1)');gr.addColorStop(.25,'rgba(255,230,180,.45)');gr.addColorStop(1,'rgba(255,220,160,0)');g.fillStyle=gr;g.fillRect(0,0,64,64)});
const winT=T(256,512,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#d4e8fb');gr.addColorStop(.6,'#b7d2c0');gr.addColorStop(1,'#6f8a58');g.fillStyle=gr;g.fillRect(0,0,w,h);
 g.fillStyle='rgba(50,90,40,.35)';for(let i=0;i<14;i++){g.beginPath();g.arc(rnd()*w,h*.65+rnd()*h*.3,20+rnd()*30,0,7);g.fill()}
 g.fillStyle='#222';for(let x=0;x<=w;x+=32)g.fillRect(x-2,0,4,h);for(let y=0;y<=h;y+=38)g.fillRect(0,y-2,w,4)});
const doorT=T(256,512,(g,w,h)=>{g.fillStyle='#4a2917';g.fillRect(0,0,w,h);for(const x of[14,138])for(let r=0;r<3;r++){const y=14+r*72;const gr=g.createLinearGradient(0,y,0,y+62);gr.addColorStop(0,'#e6f1fb');gr.addColorStop(1,'#a9c2d8');g.fillStyle=gr;g.fillRect(x,y,104,62)}
 g.strokeStyle='#2b160a';g.lineWidth=6;g.strokeRect(0,0,w,h);g.beginPath();g.moveTo(128,0);g.lineTo(128,h);g.stroke();for(const x of[14,138])g.strokeRect(x+6,250,92,240)});
const M=(map,o)=>new THREE.MeshStandardMaterial(Object.assign({map,roughness:.92,metalness:0},o));
const white=M(plasterT(1,1)),whiteWall=M(plasterT(.25,.25)),warm=M(plasterT(.25,.25,'#e3b97d')),black=new THREE.MeshStandardMaterial({color:0x121212,roughness:.5,metalness:.1});
const sand=M(stoneT,{roughness:1}),sandRel=M(reliefT,{roughness:1});
const box=(w,h,d,m,x,y,z,p,sh=true)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=sh;(p||OUT).add(o);return o};

/* ---------- arched wall builder ---------- */
function wallShape(w,h,holes){const s=new THREE.Shape();s.moveTo(0,0);s.lineTo(w,0);s.lineTo(w,h);s.lineTo(0,h);s.lineTo(0,0);
 holes.forEach(o=>{const p=new THREE.Path(),r=o.w/2;p.moveTo(o.x-r,o.y);p.lineTo(o.x+r,o.y);p.lineTo(o.x+r,o.y+o.h-r);p.absarc(o.x,o.y+o.h-r,r,0,PI,false);p.lineTo(o.x-r,o.y);s.holes.push(p)});return s}
function wall(w,h,holes,d,mat){const m=new THREE.Mesh(new THREE.ExtrudeGeometry(wallShape(w,h,holes),{depth:d,bevelEnabled:false,curveSegments:18}),mat);m.castShadow=m.receiveShadow=true;return m}

