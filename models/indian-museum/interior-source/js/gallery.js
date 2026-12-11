/* gallery.js: INSIDE scene (hall, sculptures, lights, labels)
   Part of the Indian Museum 3D walkthrough. Classic script: load in the order given in index.html. */
/* ================= INSIDE: sculpture gallery ================= */
{
 const L=IN,H=9.5,W=13,D=34;
 const fl=new THREE.Mesh(new THREE.PlaneGeometry(W,D+14),new THREE.MeshStandardMaterial({map:floorT(3.6,13),roughness:.5,metalness:.05}));fl.rotation.x=-PI/2;fl.position.z=-7;fl.receiveShadow=true;L.add(fl);
 box(W,.4,D,white,0,H+.2,0,L);box(W,.3,14,M(woodT,{}),0,6.9,-24,L);
 /* side walls with arched windows and one door */
 const zs=[-11.25,-5.75,-.25,5.25,10.75];
 function side(ox,ry,mirror){const hs=zs.map(z=>{const c=mirror?z+17:17-z;return{x:c,y:2.6,w:2.4,h:5.6}});if(mirror)hs[4]={x:hs[4].x,y:.05,w:2.2,h:6.2};
  const w=wall(D,H,hs,.5,whiteWall);w.position.set(ox,0,mirror?-17:17);w.rotation.y=ry;L.add(w);
  zs.forEach((z,i)=>{const dr=mirror&&i==4,pl=new THREE.Mesh(new THREE.PlaneGeometry(dr?2.4:2.6,dr?6.5:5.9),new THREE.MeshBasicMaterial({map:dr?doorT:winT}));
   pl.position.set(ox+(mirror?.05:-.05)*(mirror?1:1)+(mirror?.42:-.42)*0,dr?3.15:5.5,z);pl.rotation.y=mirror?-PI/2:PI/2;pl.position.x=mirror?6.95:-6.95;pl.position.y=dr?3.15:5.5;L.add(pl);
   const sill=box(2.9,.2,.8,white,mirror?6.4:-6.4,dr?.1:2.55,z,L);if(dr)sill.visible=false});}
 side(-7,PI/2,false);side(7,-PI/2,true);
 /* piers */
 [-14,-8.5,-3,2.5,8,13.5].forEach(z=>[-1,1].forEach(s=>{box(1.0,H,1.3,whiteWall,s*5.85,H/2,z,L);box(1.3,.5,1.6,white,s*5.85,H-.5,z,L);box(1.3,.35,1.6,white,s*5.85,.2,z,L)}));
 [-1,1].forEach(s=>box(.5,.7,D,white,s*6.25,H-.35,0,L));
 /* far wall & arch to rear hall */
 const fw=wall(W,H,[],.5,whiteWall);fw.position.set(-W/2,0,16.5);L.add(fw);
 const ew=wall(W,H,[{x:6.5,y:.05,w:5.4,h:6.4}],.5,whiteWall);ew.position.set(-W/2,0,-17.5);L.add(ew);
 box(6.4,.4,.8,white,0,6.65,-16.9,L);
 /* rear hall: warm walls, wood ceiling, tall window */
 box(.5,6.9,14,warm,-6.5,3.45,-24.5,L);box(.5,6.9,14,warm,6.5,3.45,-24.5,L);
 const bw=wall(W,6.9,[{x:6.5,y:1.4,w:3.2,h:4.6}],.5,warm);bw.position.set(-W/2,0,-31.5);L.add(bw);
 const bwin=new THREE.Mesh(new THREE.PlaneGeometry(3.4,4.8),new THREE.MeshBasicMaterial({map:winT}));bwin.position.set(0,3.7,-32.2);L.add(bwin);
 for(let i=0;i<5;i++)box(.35,.5,W,M(woodT,{color:0x8a5a30}),0,6.55,-19.5-i*2.7,L).rotation.y=PI/2;
 const rw=new THREE.PointLight(0xffc88a,.9,18,1.6);rw.position.set(0,5,-24);L.add(rw);
 /* lighting */
 L.add(new THREE.HemisphereLight(0xfff3e0,0x8a5a40,.7));
 [[-3,12],[3,12],[-3,3],[3,3],[-3,-6],[3,-6],[0,-13]].forEach(([x,z])=>{const s=new THREE.SpotLight(0xfff0d8,1.3,26,.9,.8,1.4);s.position.set(x,H-.4,z);s.target.position.set(x*1.7,0,z-1);L.add(s,s.target)});
 const win=new THREE.DirectionalLight(0xdfeaff,.4);win.position.set(-10,8,3);L.add(win);
 /* track lights */
 const rails=[[-3,17,-16],[3,17,-16],[-3,-17.5,-30],[3,-17.5,-30],[0,-17.5,-30]];
 const hd=new THREE.InstancedMesh(new THREE.CylinderGeometry(.07,.09,.28,10),black,90),mt=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler();let k=0;
 rails.forEach(([x,a,b],ri)=>{const y=ri<2?H-.15:6.65,len=Math.abs(a-b);box(.06,.06,len,black,x,y,(a+b)/2,L,false);
  for(let z=Math.min(a,b)+1;z<Math.max(a,b)&&k<90;z+=1.6){e.set(.5+rnd()*.3,0,(x>0?.25:-.25));q.setFromEuler(e);mt.compose(new THREE.Vector3(x,y-.15,z),q,new THREE.Vector3(1,1,1));hd.setMatrixAt(k++,mt);
   const f=new THREE.Sprite(new THREE.SpriteMaterial({map:glowT,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:.9}));f.position.set(x,y-.3,z);f.scale.set(.9,.9,1);L.add(f)}});
 hd.count=k;L.add(hd);
 /* exhibits: detailed sculptures */
 const COL=window.COL=[];
 const mkStone=(base,lt,dk)=>{const c=T(256,256,(g,w,h)=>{g.fillStyle=base;g.fillRect(0,0,w,h);for(let i=0;i<8000;i++){g.fillStyle=`rgba(${rnd()<.5?dk:lt},${.05+rnd()*.15})`;const s=1+rnd()*5;g.fillRect(rnd()*w,rnd()*h,s,s)}});return new THREE.MeshStandardMaterial({map:c,bumpMap:c,bumpScale:1.6,roughness:1})};
 const red=mkStone('#a9694a','240,180,140','70,35,25'),dark=mkStone('#3a3a3d','130,130,135','6,6,8'),grey=mkStone('#5b5a58','150,148,142','20,20,20');
 const relief=k=>T(256,384,(g,w,h)=>{const V=v=>`rgb(${v|0},${v|0},${v|0})`;g.fillStyle=V(120);g.fillRect(0,0,w,h);for(let i=0;i<6000;i++){g.fillStyle=V(90+rnd()*80);g.fillRect(rnd()*w,rnd()*h,2,2)}
  const E=(x,y,rx,ry,v)=>{g.fillStyle=V(v);g.beginPath();g.ellipse(x,y,rx,ry,0,0,7);g.fill()},man=(x,y,s,v)=>{E(x,y,13*s,15*s,v);E(x,y+42*s,21*s,30*s,v);E(x,y+100*s,15*s,34*s,v-15);E(x-26*s,y+45*s,6*s,24*s,v-10);E(x+26*s,y+45*s,6*s,24*s,v-10);E(x,y+34*s,24*s,6*s,v+15)};
  if(k=='buddha'){g.strokeStyle=V(225);g.lineWidth=8;g.beginPath();g.moveTo(12,h);g.lineTo(12,128);g.arc(128,128,116,PI,0);g.lineTo(244,h);g.stroke();
   for(let a=.1;a<PI;a+=.2){const x=128-Math.cos(a)*100,y=128-Math.sin(a)*100;g.fillStyle=V(215);g.beginPath();g.moveTo(x-7,y+4);g.lineTo(x,y-20);g.lineTo(x+7,y+4);g.fill()}
   E(128,150,52,52,150);man(128,138,1.4,235);for(let i=0;i<9;i++)E(34+i*24,350,12,20,210);man(52,235,.5,205);man(204,235,.5,205)}
  if(k=='couple'){E(128,120,100,100,150);man(80,70,1.15,230);man(176,80,1.1,215)}
  if(k=='panel'){for(let r=0;r<4;r++){const y=14+r*94;g.strokeStyle=V(220);g.lineWidth=6;g.strokeRect(14,y,w-28,84);man(70,y+6,.4,215);man(130,y+8,.4,205);man(190,y+6,.4,215)}}
  if(k=='medal'){for(let r=0;r<3;r++){const y=60+r*120;E(128,y,80,80,150);E(128,y,64,64,200);for(let i=0;i<12;i++){const a=i*PI/6;E(128+Math.cos(a)*44,y+Math.sin(a)*44,12,12,235)}E(128,y,20,20,240)}}});
 const RT={buddha:relief('buddha'),couple:relief('couple'),panel:relief('panel'),medal:relief('medal')};
 const relM=(k,c)=>new THREE.MeshStandardMaterial({color:c,map:RT[k],bumpMap:RT[k],bumpScale:2.4,roughness:1});
 const S_=(r,w=16)=>new THREE.SphereGeometry(r,w,12),C_=(a,b,h,s=14)=>new THREE.CylinderGeometry(a,b,h,s),TR=(r,t,s,a)=>new THREE.TorusGeometry(r,t,8,s,a);
 const mk=(G,m)=>(g,x,y,z,sx=1,sy=1,sz=1,rx=0,rz=0)=>{const a=new THREE.Mesh(g,m);a.position.set(x,y,z);a.scale.set(sx,sy,sz);a.rotation.set(rx,0,rz);a.castShadow=true;G.add(a);return a};
 function head0(A,y,o){A(S_(.11,24),0,y,.01,1,1.18,1.05);A(S_(.058),0,y+.17,0);A(C_(.05,.06,.1),0,y-.13,0);
  for(let i=0;i<22;i++){const a=i/22*PI*2,r=.1;A(S_(.022,8),Math.cos(a)*r,y+.08+(i%2)*.03,Math.sin(a)*r*.95)}
  [-1,1].forEach(s=>{A(S_(.03),s*.115,y-.02,0,.6,2.2,.8);A(TR(.1,.008,20,PI),s*.0,y+.04,.06,1,1,1,0,0).visible=false});
  A(new THREE.BoxGeometry(.022,.045,.03),0,y-.015,.11);A(TR(.03,.007,12,PI),0,y-.06,.105,1,1,1,0,PI);
  [-1,1].forEach(s=>A(TR(.028,.006,10,PI),s*.044,y+.025,.105,1,1,1,0,0));
  if(o.crown){A(C_(.0,.105,.2,16),0,y+.27,0);A(TR(.115,.015,24),0,y+.1,0,1,1,1,PI/2);[-1,1].forEach(s=>A(S_(.035),s*.13,y-.07,0))}}
 function seated0(m,o={}){const G=new THREE.Group(),A=mk(G,m),f=o.fat?1.35:1;
  A(C_(.36,.42,.1,30),0,.05,0);A(TR(.37,.035,30),0,.11,0,1,1,1,PI/2);
  for(let i=0;i<16;i++){const a=i/16*PI*2,p=A(S_(.065),Math.cos(a)*.4,.1,Math.sin(a)*.4,1,.45,1.9);p.rotation.y=-a}
  A(S_(.3,26),0,.22,.02,1.2*f,.36,.8);A(TR(.27,.045,24),0,.31,.2,1.1,1,1,PI/2.3);A(TR(.2,.03,20,PI),0,.29,.26,1,1,1,PI/2.1,PI);
  A(new THREE.LatheGeometry([[.22,0],[.19,.14],[.17,.26],[.22,.4],[.255,.52],[.22,.6],[.085,.66],[.07,.72]].map(a=>new THREE.Vector2(a[0]*f,a[1])),30),0,.36,0);
  const sash=A(TR(.22*f,.02,24,PI*1.15),0,.82,.02,1,1,1,.35,PI*.9);
  [-1,1].forEach(s=>{A(S_(.07),s*.25*f,1.03,0);A(C_(.05,.045,.3),s*.29*f,.88,.04,1,1,1,.12,s*.1);A(C_(.045,.04,.3),s*.3*f,.58,.16,1,1,1,s>0?.95:1.2,0);A(S_(.045),s>0?.32*f:-.08,s>0?.43:.4,s>0?.3:.32,1.2,.7,1.3);A(TR(.02,.005,8),s*.285*f,.76,.07,1,1,1,0,0)});
  if(o.arms4)[-1,1].forEach(s=>{A(C_(.04,.035,.34),s*.42,1.12,0,1,1,1,0,-s*.9);A(S_(.045),s*.55,1.27,0);A(TR(.06,.012,14),s*.55,1.3,.02,1,1,1,0,0)});
  A(TR(.17*f,.012,24),0,.92,.1,1,1,1,PI/2.6,0);if(o.goddess)for(let i=0;i<7;i++)A(S_(.02),-.12+i*.04,.84-Math.abs(i-3)*.012,.17);
  head(A,1.12,o);
  if(o.naga){for(let i=0;i<7;i++){const t=PI*(i+.5)/7;A(S_(.07),Math.cos(t)*.38,1.12+Math.sin(t)*.38,-.12,1,1.4,.8)}A(C_(.4,.4,.04,40),0,1.12,-.16,1,1,1,PI/2);for(let i=0;i<4;i++)A(TR(.46-i*.04,.065,30),0,.2+i*.12,-.05,1,1,1,PI/2);}
  else{A(C_(.34,.34,.03,40),0,1.12,-.14,1,1,1,PI/2);A(TR(.34,.022,40),0,1.12,-.125);A(TR(.26,.01,40),0,1.12,-.12)}
  return G}
 function pleats(m,rt,rb,h,n,amp){const g=new THREE.CylinderGeometry(rt,rb,h,48,20),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),y=p.getY(i),a=Math.atan2(z,x),f=1+amp*Math.sin(a*n+y*2.2)*(.6+.4*Math.cos(y*3));p.setX(i,x*f);p.setZ(i,z*f)}g.computeVertexNormals();return g}
 function standing0(m,o={}){const G=new THREE.Group(),A=mk(G,m);
  A(new THREE.BoxGeometry(.7,.1,.5),0,.05,0);A(pleats(m,.17,.27,1.3,9,.07),0,.75,0);
  A(new THREE.LatheGeometry([[.2,0],[.19,.14],[.225,.34],[.2,.5],[.07,.6]].map(a=>new THREE.Vector2(...a)),30),0,1.12,0);
  A(TR(.22,.022,24,PI*1.2),0,1.42,.05,1,1,1,.3,PI*.85);A(TR(.2,.018,20,PI),0,1.1,.12,1,1,1,PI/2.4,PI);
  [-1,1].forEach(s=>{A(S_(.07),s*.23,1.62,0);A(C_(.05,.045,.5),s*.26,1.38,.02,1,1,1,0,s*.08);A(pleats(m,.07,.09,.28,5,.12),s*.27,1.08,.05);A(S_(.05),s*.27,.96,.07,1,1.4,.8)});
  A(C_(.045,.04,.4),.3,1.3,.14,1,1,1,-.8,.2);A(S_(.045),.3,1.12,.28,1,1.3,.7);
  head(A,1.85,o);A(C_(.3,.3,.03,36),0,1.87,-.15,1,1,1,PI/2);A(TR(.3,.02,36),0,1.87,-.135);for(let i=0;i<30;i++){const a=i/30*PI*2;A(S_(.022,8),Math.cos(a)*.32,1.87+Math.sin(a)*.32,-.13)}
  return G}
 function boulder(m,w,h){const g=new THREE.SphereGeometry(1,48,32),p=g.attributes.position;for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);const n=1+.06*Math.sin(x*7+y*5)+.05*Math.sin(y*11+z*6)+.03*Math.sin(x*17+z*13);p.setXYZ(i,x*n*w/2,(y>0?y:y*.12)*n*h*.6+h*.05,z*n*.16)}g.computeVertexNormals();const o=new THREE.Mesh(g,m);o.castShadow=true;return o}
 function stl0(x,y,z,ry,w,h,kind,mat,fig,s){const r=w/2,sh=new THREE.Shape();sh.moveTo(-r,0);sh.lineTo(r,0);sh.lineTo(r,h-r);sh.absarc(0,h-r,r,0,PI,false);sh.lineTo(-r,0);
  const g=new THREE.ExtrudeGeometry(sh,{depth:.14,bevelEnabled:true,bevelSize:.03,bevelThickness:.035,bevelSegments:2,curveSegments:24}),p=g.attributes.position,uv=g.attributes.uv;for(let i=0;i<p.count;i++)uv.setXY(i,(p.getX(i)+r)/w,p.getY(i)/h);g.translate(0,0,-.07);
  const G=new THREE.Group(),m=new THREE.Mesh(g,mat);m.castShadow=true;G.add(m);if(fig){const f=fig();f.position.set(0,h*.06,.12);f.scale.setScalar(s||w*.95);G.add(f)}G.position.set(x,y,z);G.rotation.y=ry;L.add(G);return G}
 const bk=(w,h,d,x,z,y0=0)=>box(w,h,d,black,x,y0+h/2,z,L),sc=(x,z,r)=>COL.push({x,z,r}),
  put=(o,x,y,z,ry,s=1)=>{o.position.set(x,y,z);o.rotation.y=ry;o.scale.setScalar(s);L.add(o);return o},
  tag=(x,y,z,ry)=>{const p=new THREE.Mesh(new THREE.PlaneGeometry(.2,.1),new THREE.MeshBasicMaterial({color:0xece6d8}));p.position.set(x,y,z);p.rotation.y=ry;L.add(p)};
 const bronze=new THREE.MeshStandardMaterial({color:0xb07a38,metalness:.75,roughness:.38}),
 wood=new THREE.MeshStandardMaterial({map:T(256,256,(g,w,h)=>{g.fillStyle='#8b5330';g.fillRect(0,0,w,h);for(let i=0;i<600;i++){g.fillStyle=`rgba(${rnd()<.5?'50,25,10':'190,120,70'},.18)`;g.fillRect(rnd()*w,rnd()*h,1+rnd()*3,10+rnd()*40)}}),roughness:.55,metalness:.05});
 const relief2=k=>T(256,384,(g,w,h)=>{const V=v=>`rgb(${v|0},${v|0},${v|0})`,E=(x,y,rx,ry,v)=>{g.fillStyle=V(v);g.beginPath();g.ellipse(x,y,rx,ry,0,0,7);g.fill()},Sc=(x,y,r)=>{g.strokeStyle=V(228);g.lineWidth=5;g.beginPath();g.arc(x,y,r,0,5.4);g.stroke();E(x,y,r*.35,r*.35,240)};
  g.fillStyle=V(118);g.fillRect(0,0,w,h);for(let i=0;i<6000;i++){g.fillStyle=V(88+rnd()*80);g.fillRect(rnd()*w,rnd()*h,2,2)}
  for(let i=0;i<16;i++){const a=PI*(i+.5)/16;Sc(128-Math.cos(a)*108,130-Math.sin(a)*108,13)}for(let y=130;y<300;y+=26){Sc(20,y,11);Sc(236,y,11)}for(let i=0;i<8;i++)Sc(20+i*31,364,12);
  for(let i=0;i<5;i++)E(128,78-i*9,19-i*3,7,235-i*4);E(128,100,20,23,240);for(let i=0;i<4;i++){g.strokeStyle=V(238);g.lineWidth=3;g.beginPath();g.arc(128,118,22+i*8,.2,PI-.2);g.stroke()}
  E(128,172,26,40,226);[[1,45,-10,60,-55],[-1,45,-10,60,-55],[1,52,25,84,8],[-1,52,25,84,8],[1,30,42,6,72],[-1,30,42,6,72]].forEach(a=>{g.strokeStyle=V(222);g.lineWidth=11;g.lineCap='round';g.beginPath();g.moveTo(128+a[0]*18,134);g.lineTo(128+a[0]*a[1],134+a[2]);g.lineTo(128+a[0]*a[3],134+a[4]);g.stroke();E(128+a[0]*a[3],134+a[4],9,9,238)});
  E(128,214,42,22,216);for(let i=-5;i<=5;i++){g.strokeStyle=V(235);g.lineWidth=2;g.beginPath();g.moveTo(128+i*7,200);g.lineTo(128+i*8,232);g.stroke()}E(168,240,38,13,226);E(96,270,13,36,222);
  if(k=='shiva'){g.strokeStyle=V(238);g.lineWidth=6;g.beginPath();g.moveTo(52,60);g.lineTo(52,230);g.stroke();for(const dx of[-9,0,9]){g.beginPath();g.moveTo(52+dx,60);g.lineTo(52+dx,42);g.stroke()}E(128,326,92,26,205);E(60,306,20,22,215);E(205,296,12,14,225)}});
 RT.dance=relief2('dance');RT.shiva=relief2('shiva');
 function ridged(rt,rb,h,k,amp){const g=new THREE.CylinderGeometry(rt,rb,h,40,70),p=g.attributes.position;for(let i=0;i<p.count;i++){const f=1+amp*Math.sin(p.getY(i)*k);p.setX(i,p.getX(i)*f);p.setZ(i,p.getZ(i)*f)}g.computeVertexNormals();return g}
 function lotus(A,y,r,rings){for(let k=0;k<rings;k++){const n=10+k*2,rr=r*(1-k*.16);for(let i=0;i<n;i++){const a=i/n*PI*2+k*.3,p=A(S_(.08*r/.3,10),Math.cos(a)*rr,y+k*.045,Math.sin(a)*rr,2.2,.45,1);p.rotation.y=-a}}}
 function faceDetail(A,y){[-1,1].forEach(s=>{A(S_(.016,10),s*.045,y+.022,.1,1.7,.65,.5);A(TR(.036,.005,12,PI),s*.045,y+.03,.104,1,1,1,0,0);A(TR(.044,.006,12,PI),s*.047,y+.07,.097,1,1,1,0,0);A(S_(.008,6),s*.014,y-.045,.113)});A(S_(.02),0,y-.056,.104,1.7,.5,.8);A(S_(.018),0,y-.072,.098,1.4,.5,.8);A(S_(.012),0,y-.005,.123,1.2,1,1);A(S_(.006,6),0,y+.045,.112)}
 function hand(A,x,y,z,rz){A(new THREE.BoxGeometry(.045,.05,.014),x,y,z,1,1,1,0,rz);for(let i=0;i<4;i++)A(C_(.0065,.005,.05-(i==3?.012:0),6),x-.018+i*.012,y+.05,z,1,1,1,0,rz);A(C_(.007,.005,.035,6),x+.03,y+.01,z,1,1,1,0,rz-.9)}
 function head(A,y,o){head0(A,y,o);faceDetail(A,y);if(o.crown){for(let i=0;i<5;i++){const r=.12-i*.018;A(C_(r,r+.012,.06,16),0,y+.3+i*.055,0);A(TR(r,.008,18),0,y+.33+i*.055,0,1,1,1,PI/2)}A(S_(.025),0,y+.62,0);A(C_(0,.02,.06),0,y+.66,0);[-1,1].forEach(s=>{A(TR(.05,.01,12),s*.13,y-.1,.02,1,1,1,0,0);A(S_(.02),s*.13,y-.16,.02)});A(S_(.014),0,y+.06,.115)}}
 function seated(m,o={}){const G=seated0(m,o),A=mk(G,m);if(o.crown||o.goddess){[.16,.2,.24].forEach((r,i)=>A(TR(r,.008,28,PI),0,.92-i*.07,.1+i*.012,1,1,1,PI/2.3,PI));A(S_(.02),0,.75,.2);[-1,1].forEach(s=>{A(TR(.045,.012,12),s*.3,.7,.1,1,1,1,PI/2,0);A(TR(.04,.01,12),s*.31,.8,.04,1,1,1,PI/2,0)});A(TR(.19,.016,26),0,.44,.08,1,1,1,PI/2.4,0);for(let i=0;i<7;i++)A(C_(.012,.006,.1),-.12+i*.04,.37-Math.abs(i-3)*.01,.18)}return G}
 function standing(m,o={}){return standing0(m,o)}
 function stl(x,y,z,ry,w,h,kind,mat,fig,s){const G=stl0(x,y,z,ry,w,h,kind,mat,fig,s);if(kind=='panel'||kind=='medal')return G;const A=mk(G,mat),r=w/2,n=Math.round(w*22);
  for(let i=0;i<=n;i++){const t=PI*i/n;A(i%2?S_(.03,8):TR(.03,.01,10),Math.cos(t)*(r-.07),h-r+Math.sin(t)*(r-.07),.11)}
  for(let yy=.14,j=0;yy<h-r;yy+=.1,j++)[-1,1].forEach(sd=>A(j%2?S_(.03,8):TR(.028,.01,10),sd*(r-.07),yy,.11));A(new THREE.BoxGeometry(w*.96,.07,.2),0,.04,.05);return G}
 function goddess(m,o={}){const G=new THREE.Group(),A=mk(G,m);
  A(new THREE.BoxGeometry(.95,.1,.75),0,.05,0);A(new THREE.BoxGeometry(.8,.08,.6),0,.14,0);for(let i=0;i<9;i++)A(S_(.03,8),-.36+i*.09,.05,.38,1,1,.6);lotus(A,.19,.26,2);A(C_(.2,.22,.06,24),0,.26,0);
  [-1,1].forEach(s=>{A(ridged(.095,.125,.64,70,.06),s*.085,.6,0);A(TR(.06,.012,14),s*.085,.3,0,1,1,1,PI/2);A(new THREE.BoxGeometry(.09,.035,.16),s*.085,.3,.03)});
  A(ridged(.2,.16,.24,80,.05),0,.95,0,1,1,.8);A(TR(.19,.02,26),0,1.06,0,1,1,.85,PI/2);A(S_(.04),0,1.06,.16);for(let i=-3;i<=3;i++)A(C_(.014,.008,.16-Math.abs(i)*.012),i*.04,.94,.16);
  A(new THREE.LatheGeometry([[.13,0],[.115,.1],[.125,.2],[.15,.3],[.11,.38]].map(a=>new THREE.Vector2(...a)),28),0,1.07,0,1,1,.8);
  [-1,1].forEach(s=>{A(S_(.072),s*.07,1.35,.08);A(S_(.035),s*.07,1.35,.15);A(S_(.055),s*.17,1.46,0);A(C_(.034,.03,.22),s*.22,1.36,0,1,1,1,0,s*.45);A(TR(.04,.012,12),s*.23,1.33,0,1,1,1,PI/2);A(TR(.04,.012,12),s*.22,1.4,0,1,1,1,PI/2)});
  A(C_(.028,.024,.22),.285,1.15,0,1,1,1,0,.15);A(S_(.035),.3,1.02,0,1,1.4,.6);A(TR(.03,.008,10),.3,1.07,0,1,1,1,PI/2);
  A(C_(.028,.024,.24),-.3,1.38,.03,1,1,1,0,.3);A(S_(.035),-.33,1.52,.05);A(S_(.04),-.33,1.6,.05,1,1.6,1);for(let i=0;i<5;i++){const a=i/5*PI*2;A(S_(.022),-.33+Math.cos(a)*.035,1.58,.05+Math.sin(a)*.035,1,1.8,1)}
  for(let i=0;i<3;i++)A(TR(.12+i*.02,.009,26),0,1.45-i*.07,.02,1,1,.8,PI/2.2);A(S_(.02),0,1.2,.1);
  [-1,1].forEach(s=>{A(S_(.078),s*.17,1.5,0,1.25,.55,1.15);A(TR(.075,.01,16),s*.17,1.47,0,1,1,1,PI/2);for(let i=0;i<7;i++){const a=i/7*PI;A(S_(.014,6),s*.17+Math.cos(a)*.075*s,1.46,Math.sin(a)*.075)}
   A(new THREE.BoxGeometry(.11,.62,.014),s*.3,.78,-.03,1,1,1,0,s*.12);for(let i=0;i<9;i++)A(S_(.012,6),s*.3-.045+i*.011+s*.06,.46,-.03);
   A(TR(.045,.01,12),s*.085,.24,.02,1,1,1,PI/2);A(TR(.045,.01,12),s*.085,.2,.02,1,1,1,PI/2);for(let i=0;i<5;i++)A(S_(.014,6),s*.085+(i-2)*.018,.205,.14);
   A(C_(.012,.008,.3),s*.1,1.5,-.06,1,1,1,0,s*.1)});
  A(TR(.17,.008,24,PI),0,.92,.1,1,1,.6,PI/2.1,PI);A(TR(.15,.008,24,PI),0,.84,.14,1,1,.5,PI/2.1,PI);A(S_(.045),0,.84,.2,1,1,.6);A(S_(.075),0,1.74,-.1,1.2,1,1);
  hand(A,.3,1.0,0,0);hand(A,-.33,1.5,.05,.3);
  head(A,1.62,o);A(C_(.27,.27,.025,36),0,1.62,-.14,1,1,1,PI/2);for(let i=0;i<26;i++){const a=i/26*PI*2;A(C_(0,.014,.08,6),Math.cos(a)*.3,1.62+Math.sin(a)*.3,-.14,1,1,1,0,a-PI/2)}
  if(o.arms4)[-1,1].forEach(s=>{A(C_(.03,.026,.3),s*.3,1.6,-.04,1,1,1,0,-s*.9);A(S_(.04),s*.46,1.78,-.04,1,1.6,1)});
  if(o.arch){for(let i=0;i<=16;i++){const t=PI*i/16,px=Math.cos(t)*.62,py=1.45+Math.sin(t)*.62;A(i%2?S_(.035,8):TR(.05,.012,12),px,py,-.12);A(TR(.62,.02,48,PI),0,1.45,-.12);A(TR(.52,.012,48,PI),0,1.45,-.12)}
   for(let y=.3,j=0;y<1.4;y+=.1,j++)[-1,1].forEach(s=>A(j%2?S_(.034,8):TR(.045,.012,12),s*.62,y,-.12));[-1,1].forEach(s=>A(C_(.02,.02,1.3),s*.62,.8,-.12));A(S_(.11),0,2.12,-.1,1.2,1,.8);[-1,1].forEach(s=>{A(C_(0,.03,.14,8),s*.1,2.22,-.1,1,1,1,0,-s*.5);A(S_(.012),s*.04,2.14,-.0)})}
  return G}
 function saraswati(m){const G=new THREE.Group(),A=mk(G,m);[[1.05,.1,.8],[.95,.1,.72],[.86,.1,.64]].forEach((d,i)=>{A(new THREE.BoxGeometry(d[0],d[1],d[2]),0,.05+i*.1,0);for(let k=0;k<9;k++)A(S_(.03,8),-.38+k*.095,.05+i*.1,d[2]/2+.01,1,1,.6)});
  lotus(A,.36,.34,3);const f=seated(m,{crown:1,arms4:1,goddess:1});f.position.y=.52;G.add(f);
  A(C_(.013,.013,1.0),.04,1.14,.22,1,1,1,0,-.72);A(S_(.1),-.3,.78,.22,1,.8,.7);A(S_(.04),.38,1.52,.22,1.2,1,1);for(let i=0;i<7;i++)A(TR(.017,.004,8),-.15+i*.075,.9+i*.08,.22,1,1,1,PI/2);return G}
 const BS=()=>seated(dark),BR=()=>seated(red);
 function gate(x,z,ry){const G=new THREE.Group(),jm=relM('panel',0xb07555);
  [-.65,.65].forEach(dx=>{const j=new THREE.Mesh(new THREE.BoxGeometry(.4,2.1,.34),jm);j.position.set(dx,1.05+.35,0);j.castShadow=true;G.add(j)});
  const l=new THREE.Mesh(new THREE.BoxGeometry(1.9,.3,.42),jm);l.position.set(0,2.6,0);l.castShadow=true;G.add(l);
  for(let i=0;i<14;i++){const b=new THREE.Mesh(S_(.07),red);b.position.set(-.86+i*.132,2.8,.1);b.scale.set(1,.7,1);G.add(b)}
  [-1,1].forEach(s=>{const c=new THREE.Mesh(C_(.15,.15,.46),red);c.rotation.z=PI/2;c.position.set(s*.95,2.6,0);c.rotation.x=0;G.add(c)});
  const a=new THREE.Mesh(new THREE.BoxGeometry(1.8,.35,.8),black),b2=new THREE.Mesh(new THREE.BoxGeometry(1.5,.35,.65),black);a.position.y=.175;b2.position.y=.52;G.add(a,b2);
  G.position.set(x,0,z);G.rotation.y=ry;L.add(G)}
 function railSet(x,z,ry){const G=new THREE.Group(),pm=relM('medal',0xb07555),lm=relM('panel',0xb07555);
  [-.9,0,.9].forEach(dx=>{const p=new THREE.Mesh(new THREE.BoxGeometry(.5,1.5,.28),pm);p.position.set(dx,.75+.5,0);p.castShadow=true;G.add(p)});
  const l=new THREE.Mesh(new THREE.BoxGeometry(2.7,.24,.36),lm);l.position.y=2.37;l.castShadow=true;G.add(l);
  [-.45,.45].forEach(dx=>{const b=new THREE.Mesh(C_(.05,.05,.5),red);b.rotation.z=PI/2;b.position.set(dx,1.7,0);G.add(b)});
  const a=new THREE.Mesh(new THREE.BoxGeometry(3.2,.5,.9),black);a.position.y=.25;G.add(a);G.position.set(x,0,z);G.rotation.y=ry;L.add(G)}
 function cab(x,z,ry){const G=new THREE.Group();G.position.set(x,0,z);G.rotation.y=ry;L.add(G);box(1.5,.9,1,black,0,.45,0,G);
  const gl=new THREE.Mesh(new THREE.BoxGeometry(1.5,1.2,1),new THREE.MeshStandardMaterial({color:0xcfe6ee,transparent:true,opacity:.14,roughness:0,metalness:.2,depthWrite:false}));gl.position.y=1.5;G.add(gl);
  const ed=new THREE.LineSegments(new THREE.EdgesGeometry(gl.geometry),new THREE.LineBasicMaterial({color:0x111111}));ed.position.y=1.5;G.add(ed);box(1.5,.08,1,black,0,2.14,0,G);
  box(1.2,.03,.6,M(null,{color:0xfff0d0,emissive:0xffe2b0,emissiveIntensity:1.4}),0,2.08,0,G,false);
  [-.45,0,.45].forEach((dx,i)=>{const f=i==1?goddess(bronze,{crown:1}):seated(red);f.position.set(dx,.9,0);f.scale.setScalar(i==1?.4:.5);G.add(f)})}
 /* west wall: red and dark stone figures on low platforms */
 bk(1.5,.6,3.8,-5.6,10.6);put(standing(red),-5.6,.6,11.9,PI/2,1.0);stl(-5.75,.6,10.2,PI/2,.8,1.4,'couple',relM('couple',0xb07555));stl(-5.75,.6,9.1,PI/2,.5,1.1,'panel',relM('panel',0xb07555));
 bk(1.5,.7,4,-5.6,5.25);stl(-5.7,.7,6.4,PI/2,1.0,1.45,'buddha',relM('buddha',0x59595c),BS);stl(-5.7,.7,4.9,PI/2,.9,1.3,'buddha',relM('buddha',0x59595c),BS);stl(-5.75,.7,3.6,PI/2,.85,1.4,'dance',relM('dance',0x6a5a4e));
 bk(1.5,.62,4.4,-5.6,-.25);stl(-5.7,.62,1.3,PI/2,.9,1.35,'buddha',relM('buddha',0x4a4a4d),()=>seated(dark,{crown:1,arms4:1,goddess:1}));stl(-5.7,.62,-.1,PI/2,.7,1.0,'buddha',relM('buddha',0x4a4a4d),()=>seated(dark,{crown:1,goddess:1}));stl(-5.7,.62,-1.6,PI/2,1.2,1.5,'buddha',relM('buddha',0x4a4a4d),()=>seated(dark,{fat:1,crown:1}),.9);
 bk(1.5,.6,4,-5.6,-5.75);stl(-5.75,.6,-4.6,PI/2,.7,1.7,'panel',relM('panel',0xb07555));stl(-5.75,.6,-5.9,PI/2,.9,1.6,'shiva',relM('shiva',0x5a5d62));put(standing(red),-5.5,.6,-7.1,PI/2,.7);
 bk(1.5,.55,3.8,-5.6,-11.25);put(standing(grey),-5.5,.55,-10.4,PI/2,.95);stl(-5.75,.55,-12,PI/2,.8,1.3,'buddha',relM('buddha',0x6a4a3a),BR);
 /* east wall */
 bk(1.5,.7,3.6,5.6,5.25);stl(5.7,.7,6.1,-PI/2,1.0,1.45,'buddha',relM('buddha',0x59595c),BS);stl(5.7,.7,4.4,-PI/2,1.0,1.45,'buddha',relM('buddha',0x59595c),()=>seated(dark,{crown:1}));
 bk(1.5,.6,3.8,5.6,-.25);put(standing(red),5.5,.6,.8,-PI/2,.95);put(seated(red),5.5,.6,-.6,-PI/2,1.2);stl(5.75,.6,-1.6,-PI/2,.6,1.0,'panel',relM('panel',0xb07555));
 bk(1.5,.55,4,5.6,-5.75);stl(5.75,.55,-4.5,-PI/2,.85,1.5,'dance',relM('dance',0x7a5a46));stl(5.75,.55,-6.9,-PI/2,.9,1.6,'shiva',relM('shiva',0x5a5d62));put(standing(red),5.5,.55,-5.7,-PI/2,.75);
 cab(5.5,-12,-PI/2);cab(5.5,-9.9,-PI/2);cab(-5.4,9,PI/2);
 /* centre aisle */
 bk(1.2,1.0,1.0,-2,9.5);const bo=boulder(grey,.9,1.8);put(bo,-2,1.06,9.5,.2);sc(-2,9.5,.95);
 bk(1.1,.9,1.1,2.3,7.2);stl(2.3,.9,7.2,-.3,1.0,1.5,'buddha',relM('buddha',0x59595c),()=>seated(dark,{crown:1,arms4:1,fat:1}));sc(2.3,7.2,.9);
 bk(1.2,1.6,1.0,-1.6,.5);bk(1.4,.5,1.1,-1.4,2.0);put(seated(dark,{naga:1}),-1.4,.5,2.0,.15,1.25);sc(-1.5,1.2,1.2);
 put(standing(dark),1.2,0,-.2,0,0.001).visible=false;
 gate(2.4,-2.3,.35);sc(2.4,-2.3,1.1);
 bk(1.3,2.6,1.0,-2.3,-7.2);bk(1.5,.35,.8,-2.3,-6.3);stl(-2.3,.35,-6.3,0,.8,1.45,'couple',relM('couple',0xb07555));put(standing(red),-2.3,0,-8.4,0,.001).visible=false;sc(-2.3,-6.8,1.2);
 railSet(1.7,-9.8,.1);sc(.9,-9.8,.8);sc(2.5,-9.8,.8);
 bk(1.0,.5,1.0,0,-13.5);put(standing(red),0,.5,-13.5,0,1.0);sc(0,-13.5,.7);
 bk(1.2,.4,1.2,-.1,-3.6);put(seated(red),-.1,.4,-3.6,0,1.0);sc(-.1,-3.6,.8);
 bk(1.1,.9,1.1,2.4,3.2);put(saraswati(wood),2.4,.9,3.2,-.4,.62);sc(2.4,3.2,.9);
 bk(.9,.8,.9,-2.6,-3.8);put(goddess(bronze,{crown:1}),-2.6,.8,-3.8,.5,.5);sc(-2.6,-3.8,.8);
 bk(1.0,.8,1.0,1.0,-6.3);put(goddess(bronze,{crown:1,arms4:1,arch:1}),1.0,.8,-6.3,-.2,.55);sc(1.0,-6.3,.9);
 const GB=(x,z,ry,o,s=.5,h=.8,wd=.9)=>{bk(wd,h,wd,x,z);put(goddess(bronze,o),x,h,z,ry,s);sc(x,z,wd*.8)},WS=(x,z,ry,h=.9)=>{bk(1.1,h,1.1,x,z);put(saraswati(wood),x,h,z,ry,.62);sc(x,z,.9)};
 GB(-2.8,12.4,.3,{crown:1});GB(2.8,12.4,-.3,{crown:1,arms4:1,arch:1},.55);WS(-2.6,5.6,.5);GB(1.3,-12.2,.2,{crown:1,arms4:1});WS(-2.8,-10.8,.4);GB(-1.9,-15.2,.2,{crown:1,arms4:1,arch:1},.55);
 GB(-3.4,-21,.5,{crown:1},.55);GB(3.4,-21,-.5,{crown:1,arms4:1,arch:1},.55);WS(-3.4,-26,.4);WS(3.4,-26,-.4);GB(0,-23.5,0,{crown:1,arms4:1,arch:1},.6,.9);
 [-14,-8.5,-3,2.5,8,13.5].forEach((z,i)=>{const k=['dance','shiva','buddha'][i%3],k2=['shiva','buddha','dance'][i%3],tn=q=>q=='buddha'?0x59595c:q=='dance'?0x6a5a4e:0x5a5d62;stl(-5.33,1.5,z,PI/2,.75,1.4,k,relM(k,tn(k)),k=='buddha'?BS:null);stl(5.33,1.5,z,-PI/2,.75,1.4,k2,relM(k2,tn(k2)),k2=='buddha'?BS:null)});
 [-20,-24,-28].forEach((z,i)=>{const k=i%2?'shiva':'dance',k2=i%2?'dance':'shiva',tn=q=>q=='dance'?0x7a5a46:0x5a5d62;stl(-6.2,1.2,z,PI/2,1.1,1.9,k,relM(k,tn(k)));stl(6.2,1.2,z,-PI/2,1.1,1.9,k2,relM(k2,tn(k2)))});
 /* more detailed sculptures throughout */
 bk(1.0,.8,1.0,2.7,12.8);put(goddess(bronze,{crown:1,arms4:1,arch:1}),2.7,.8,12.8,-.3,.5);sc(2.7,12.8,.8);
 bk(1.1,.9,1.1,-2.7,12.8);put(saraswati(wood),-2.7,.9,12.8,.3,.6);sc(-2.7,12.8,.9);
 bk(1.5,.6,2.1,5.6,8.2);stl(5.75,.6,8.2,-PI/2,.85,1.5,'dance',relM('dance',0x7a5a46));
 bk(1.0,.8,1.0,-2.4,-11.2);put(goddess(bronze,{crown:1}),-2.4,.8,-11.2,.4,.5);sc(-2.4,-11.2,.8);
 bk(1.1,.9,1.1,3.2,-13.8);put(saraswati(wood),3.2,.9,-13.8,-.5,.6);sc(3.2,-13.8,.9);
 /* rear hall */
 bk(1.4,.6,9,-5.3,-24.5);stl(-5.55,.6,-21.5,PI/2,.85,1.5,'dance',relM('dance',0x6a5a4e));put(goddess(bronze,{crown:1,arms4:1,arch:1}),-5.3,.6,-23.2,PI/2,.5);stl(-5.55,.6,-25,PI/2,.9,1.6,'shiva',relM('shiva',0x5a5d62));put(saraswati(wood),-5.3,.6,-26.7,PI/2,.55);stl(-5.55,.6,-28.3,PI/2,1.0,1.45,'buddha',relM('buddha',0x59595c),BS);
 bk(1.4,.6,9,5.3,-24.5);stl(5.55,.6,-21.5,-PI/2,1.0,1.45,'buddha',relM('buddha',0x6a4a3a),BR);put(goddess(bronze,{crown:1}),5.3,.6,-23.2,-PI/2,.5);stl(5.55,.6,-25,-PI/2,.85,1.5,'dance',relM('dance',0x7a5a46));put(standing(red),5.3,.6,-26.7,-PI/2,.8);stl(5.55,.6,-28.3,-PI/2,.9,1.6,'shiva',relM('shiva',0x5a5d62));
 bk(1.2,.9,1.2,0,-22.5);put(saraswati(wood),0,.9,-22.5,0,.7);sc(0,-22.5,.9);
 bk(1.0,.8,1.0,-2.3,-27);put(goddess(bronze,{crown:1,arms4:1,arch:1}),-2.3,.8,-27,.2,.6);sc(-2.3,-27,.8);
 bk(1.0,.8,1.0,2.3,-27);put(goddess(bronze,{crown:1,arms4:1,arch:1}),2.3,.8,-27,-.2,.6);sc(2.3,-27,.8);
 cab(-3.4,-30.3,0);cab(3.4,-30.3,0);
 [[-3,-22],[3,-22],[0,-27]].forEach(([x,z])=>{const s=new THREE.SpotLight(0xffe6c0,1.2,18,.9,.8,1.4);s.position.set(x,6.4,z);s.target.position.set(x*1.5,0,z-1);L.add(s,s.target)});
 [[-5.6,10.6,PI/2],[5.6,5.25,-PI/2],[-5.6,-.25,PI/2]].forEach(a=>tag(a[0]+(a[2]>0?.76:-.76),.4,a[1]+1.2,a[2]));
 const tape=new THREE.Group();tape.position.set(.3,.02,1.2);[.6,-.6].forEach(r=>{const t=new THREE.Mesh(new THREE.PlaneGeometry(1.4,.08),new THREE.MeshBasicMaterial({color:0xf2eee6}));t.rotation.set(-PI/2,0,r);tape.add(t)});L.add(tape);
 /* display screen and sign boards */
 const scr=new THREE.Mesh(new THREE.PlaneGeometry(1,1.6),new THREE.MeshBasicMaterial({map:T(64,100,(g,w,h)=>{g.fillStyle='#c4222a';g.fillRect(0,0,w,h);g.fillStyle='#f4e8d8';g.beginPath();g.arc(32,38,16,0,7);g.fill();g.fillRect(14,58,36,6);g.fillRect(14,70,36,4)})}));scr.position.set(-6.2,3.2,-22);scr.rotation.y=PI/2;L.add(scr);
 const sgn=new THREE.Mesh(new THREE.PlaneGeometry(2.4,1.5),new THREE.MeshBasicMaterial({map:T(128,80,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);g.strokeStyle='#1d6fc4';g.lineWidth=7;g.strokeRect(3,3,w-6,h-6);g.fillStyle='#4a5a70';for(let i=0;i<7;i++)g.fillRect(14,14+i*9,40+rnd()*60,3)})}));sgn.position.set(0,3.3,16.2);sgn.rotation.y=PI;L.add(sgn);
 const OLD=()=>{
 const plinth=(x,z,w,d,h)=>{box(w,h,d,black,x,h/2,z,L);return h};
 function figure(x,y,z,s,ry){const G=new THREE.Group(),m=sand,
  a=new THREE.Mesh(new THREE.CylinderGeometry(.14,.18,.9,10),m),b=new THREE.Mesh(new THREE.CylinderGeometry(.2,.15,.7,10),m),c=new THREE.Mesh(new THREE.SphereGeometry(.13,12,10),m),d=new THREE.Mesh(new THREE.ConeGeometry(.11,.22,10),m),h=new THREE.Mesh(new THREE.BoxGeometry(.5,.1,.3),m);
  a.position.y=.45;b.position.y=1.25;c.position.y=1.74;d.position.y=1.95;h.position.y=.05;[a,b,c,d,h].forEach(o=>{o.castShadow=true;G.add(o)});
  G.scale.setScalar(s);G.position.set(x,y,z);G.rotation.y=ry;L.add(G)}
 function stele(x,y,z,w,h,ry){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,.22),sandRel);m.position.set(x,y+h/2,z);m.rotation.y=ry||0;m.castShadow=true;L.add(m)}
 function railSet(x,z){const y=plinth(x,z,3.2,1.1,.55);for(let i=0;i<3;i++)stele(x-1+i,y,z,.5,1.5);box(3,.18,.3,sandRel,x,y+1.45,z,L)}
 function cabinet(x,z,ry){const G=new THREE.Group();G.position.set(x,0,z);G.rotation.y=ry;L.add(G);box(1.5,.9,1,black,0,.45,0,G);
  const gl=new THREE.Mesh(new THREE.BoxGeometry(1.5,1.2,1),new THREE.MeshStandardMaterial({color:0xcfe6ee,transparent:true,opacity:.14,roughness:0,metalness:.2,depthWrite:false}));gl.position.y=1.5;G.add(gl);
  const ed=new THREE.LineSegments(new THREE.EdgesGeometry(gl.geometry),new THREE.LineBasicMaterial({color:0x111111}));ed.position.y=1.5;G.add(ed);
  box(1.5,.08,1,black,0,2.14,0,G);const lamp=box(1.2,.03,.6,M(null,{color:0xfff0d0,emissive:0xffe2b0,emissiveIntensity:1.4}),0,2.08,0,G,false);
  [-.4,0,.4].forEach(dx=>{const o=new THREE.Mesh(new THREE.SphereGeometry(.12,10,8),sand);o.scale.y=1.2;o.position.set(dx,1.05,0);G.add(o)})}
 /* west wall platform */
 plinth(-5.15,-1,1.6,9,.55);for(let z=-4.5;z<2.6;z+=1.4)stele(-5.15,.55,z,.55,1.4,PI/2*.2);figure(-5.15,.55,-5.3,1.1,PI/2);
 /* east wall */
 plinth(5.1,-6,1.6,5,.55);figure(5.1,.55,-4.4,1.3,-PI/2);figure(5.1,.55,-6.4,1.2,-PI/2);stele(5.1,.55,-7.8,.7,1.6,-PI/2);
 plinth(5.1,3,1.4,2.2,1.0);figure(5.1,1,3,1,-PI/2);
 cabinet(5.5,-12,-PI/2);cabinet(-5.4,9,PI/2);cabinet(5.5,-9.7,-PI/2);
 /* floor pieces */
 let y=plinth(-1.6,8,1.2,1.2,1.0);figure(-1.6,y,8,1.1,.4);y=plinth(1.6,-1,1.2,1.2,.8);stele(1.6,y,-1,.8,1.9,.3);
 y=plinth(-2,-5,1.1,1.1,.9);figure(-2,y,-5,1,-.3);y=plinth(1.8,-11,1.2,1.2,.6);figure(1.8,y,-11,1.25,.2);
 railSet(-3.4,-13.6);y=plinth(0,13,1.5,1.5,.7);stele(0,y,13,.9,1.7,0);
 stele(5.75,0,13,.8,2.2,-PI/2);
 const tape=new THREE.Group();tape.position.set(.3,.02,1.2);[.6,-.6].forEach(r=>{const t=new THREE.Mesh(new THREE.PlaneGeometry(1.4,.08),new THREE.MeshBasicMaterial({color:0xf2eee6}));t.rotation.set(-PI/2,0,r);tape.add(t)});L.add(tape);
 };/* labels & fans */
 const lab=(x,y,z,ry)=>{const p=new THREE.Mesh(new THREE.PlaneGeometry(.55,.75),new THREE.MeshStandardMaterial({map:T(64,96,(g,w,h)=>{g.fillStyle='#ece3cf';g.fillRect(0,0,w,h);g.fillStyle='#6a5f4c';for(let i=0;i<9;i++)g.fillRect(8,10+i*9,rnd()*30+22,2)}),roughness:1}));p.position.set(x,y,z);p.rotation.y=ry;L.add(p)};
 [-9,-3.2,3.6,9.2].forEach(z=>lab(-6.47,2.1,z,PI/2));[-8,-1.5,5].forEach(z=>lab(6.47,2.1,z,-PI/2));
 const cageT=T(64,64,(g,w,h)=>{g.strokeStyle='#2a2a2a';g.lineWidth=2;for(let i=1;i<4;i++){g.beginPath();g.arc(32,32,i*8,0,7);g.stroke()}for(let i=0;i<8;i++){g.beginPath();g.moveTo(32,32);g.lineTo(32+Math.cos(i*PI/4)*30,32+Math.sin(i*PI/4)*30);g.stroke()}},1,1,false);
 const fan=(x,y,z,ry)=>{const G=new THREE.Group(),arm=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,.4,6),black),dsk=new THREE.Mesh(new THREE.CircleGeometry(.3,24),new THREE.MeshBasicMaterial({map:cageT,transparent:true,side:THREE.DoubleSide,color:0x888888}));
  arm.rotation.x=PI/2;arm.position.z=.2;dsk.position.z=.42;G.add(arm,dsk);G.position.set(x,y,z);G.rotation.y=ry;L.add(G)};
 [-12,-6.5,-1,4.5,10,14].forEach((z,i)=>{fan(-6.1,6,z,PI/2);fan(6.1,6,z-.2,-PI/2)});
 IN.updateMatrixWorld(true);IN.traverse(o=>{o.updateMatrix();o.matrixAutoUpdate=false});
}

