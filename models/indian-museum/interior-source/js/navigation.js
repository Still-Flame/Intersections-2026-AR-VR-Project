/* navigation.js: camera, top/bottom navigation, input, render loop
   Part of the Indian Museum 3D walkthrough. Classic script: load in the order given in index.html. */
/* ================= camera, navigation ================= */
const st={loc:'out',x:0,z:16,yaw:0,pitch:-.02,key:{}};
const CFG={out:{b:{x:20.4,zmin:-20.4,zmax:20.4},stops:[['Lawn',0,16,0],['North arcade',0,-17.5,PI],['East side',15,0,PI/2],['West side',-15,0,-PI/2],['Enter gallery','go']]},
 in:{ox:300,stops:[['Entrance',0,15,0],['Mid hall',0,2,0],['West windows',3.5,6,PI/2],['East door',-3,10.75,-PI/2],['Rear hall',0,-25,0],['Go outside','go']]}};
const bounds=()=>st.loc=='out'?{x0:-20.4,x1:20.4,z0:-20.4,z1:20.4}:{x0:-4.3,x1:4.3,z0:-31,z1:16};
function stops(){const c=$('#stops');c.innerHTML='';CFG[st.loc].stops.forEach(s=>{const b=document.createElement('button');b.textContent=s[0];if(s[1]=='go'){b.className='go';b.onclick=()=>setLoc(st.loc=='out'?'in':'out')}else b.onclick=()=>fly(s[1],s[2],s[3]);c.appendChild(b)})}
let tw=null;
function fly(x,z,yaw){const a={x:st.x,z:st.z,y:st.yaw},d=((yaw-st.yaw+PI*3)%(PI*2))-PI;tw={t:0,a,b:{x,z,y:st.yaw+d}}}
function setLoc(l){const f=$('#fade');f.style.opacity=1;setTimeout(()=>{st.loc=l;OUT.visible=l=='out';IN.visible=l=='in';$('#tOut').setAttribute('aria-pressed',l=='out');$('#tIn').setAttribute('aria-pressed',l=='in');
  const s=CFG[l].stops[0];st.x=s[1];st.z=s[2];st.yaw=s[3];st.pitch=-.02;tw=null;stops();f.style.opacity=0},470)}
$('#tOut').onclick=()=>st.loc!='out'&&setLoc('out');$('#tIn').onclick=()=>st.loc!='in'&&setLoc('in');
IN.visible=false;stops();

/* input */
let drag=null;const cv=$('#c');
cv.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY};cv.setPointerCapture(e.pointerId);$('#hint').style.opacity=0});
cv.addEventListener('pointermove',e=>{if(!drag)return;st.yaw-=(e.clientX-drag.x)*.0042;st.pitch=Math.max(-1.1,Math.min(1.1,st.pitch-(e.clientY-drag.y)*.0035));drag={x:e.clientX,y:e.clientY};tw=null});
cv.addEventListener('pointerup',()=>drag=null);cv.addEventListener('pointercancel',()=>drag=null);
cv.addEventListener('wheel',e=>{st.key.wheel=e.deltaY},{passive:true});
const km={KeyW:'f',ArrowUp:'f',KeyS:'b',ArrowDown:'b',KeyA:'sl',KeyD:'sr',ArrowLeft:'l',ArrowRight:'r',KeyQ:'l',KeyE:'r'};
addEventListener('keydown',e=>{if(km[e.code]){st.key[km[e.code]]=1;tw=null;$('#hint').style.opacity=0}});addEventListener('keyup',e=>{if(km[e.code])st.key[km[e.code]]=0});
document.querySelectorAll('.pad button').forEach(b=>{const k=b.dataset.k,on=e=>{e.preventDefault();st.key[k]=1;tw=null;b.classList.add('on');$('#hint').style.opacity=0},off=()=>{st.key[k]=0;b.classList.remove('on')};
 b.addEventListener('pointerdown',on);['pointerup','pointerleave','pointercancel'].forEach(n=>b.addEventListener(n,off))});
setTimeout(()=>$('#hint').style.opacity=0,9000);

function resize(){R.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.fov=cam.aspect<.8?82:72;cam.updateProjectionMatrix()}
addEventListener('resize',resize);resize();

let last=performance.now();
function tick(now){const dt=Math.min(.05,(now-last)/1000);last=now;const k=st.key;
 if(tw){tw.t=Math.min(1,tw.t+dt/1.1);const e=tw.t<.5?2*tw.t*tw.t:1-Math.pow(-2*tw.t+2,2)/2;st.x=tw.a.x+(tw.b.x-tw.a.x)*e;st.z=tw.a.z+(tw.b.z-tw.a.z)*e;st.yaw=tw.a.y+(tw.b.y-tw.a.y)*e;if(tw.t>=1)tw=null}
 st.yaw+=((k.l?1:0)-(k.r?1:0))*1.6*dt;
 const fw=(k.f?1:0)-(k.b?1:0)+(k.wheel?-Math.sign(k.wheel)*.6:0),sd=(k.sr?1:0)-(k.sl?1:0);k.wheel=0;
 if(fw||sd){const sp=(st.loc=='out'?4.2:3.2)*dt,sy=Math.sin(st.yaw),cy=Math.cos(st.yaw);st.x+=(-sy*fw+cy*sd)*sp;st.z+=(-cy*fw-sy*sd)*sp}
 const b=bounds();if(st.loc=='in')(window.COL||[]).forEach(c=>{const dx=st.x-c.x,dz=st.z-c.z,d=Math.hypot(dx,dz);if(d<c.r&&d>.001){st.x=c.x+dx/d*c.r;st.z=c.z+dz/d*c.r}});st.x=Math.max(b.x0,Math.min(b.x1,st.x));st.z=Math.max(b.z0,Math.min(b.z1,st.z));
 if(st.loc=='in'&&st.z<-17&&st.z>-17.6&&Math.abs(st.x)>2.5)st.z=st.z<-17.3?-17.6:-17;if(st.loc=='in'&&st.z<-17&&Math.abs(st.x)>5.5)st.x=Math.sign(st.x)*5.5;
 cam.position.set(st.x+(st.loc=='in'?300:0),1.65,st.z);cam.rotation.set(st.pitch,st.yaw,0,'YXZ');
 R.render(S,cam);requestAnimationFrame(tick)}
requestAnimationFrame(tick);
