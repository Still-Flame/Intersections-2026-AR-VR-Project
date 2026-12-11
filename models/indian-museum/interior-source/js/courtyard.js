/* courtyard.js: OUTSIDE scene (arcades, lawn, sky, visitors)
   Part of the Indian Museum 3D walkthrough. Classic script: load in the order given in index.html. */
/* ================= OUTSIDE: courtyard ================= */
{
 const sky=new THREE.Mesh(new THREE.SphereGeometry(600,24,16),new THREE.MeshBasicMaterial({map:skyT,side:THREE.BackSide,fog:false,toneMapped:false}));OUT.add(sky);
 for(let i=0;i<9;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:cloudT,transparent:true,depthWrite:false,fog:false,opacity:.95}));const a=rnd()*PI*2,r=300+rnd()*100;s.position.set(Math.cos(a)*r,90+rnd()*120,Math.sin(a)*r);s.scale.set(240+rnd()*120,120+rnd()*60,1);OUT.add(s)}
 const sun=new THREE.DirectionalLight(0xfff0d8,1.55);sun.position.set(-30,46,22);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
 Object.assign(sun.shadow.camera,{left:-46,right:46,top:46,bottom:-46,near:5,far:140});sun.shadow.bias=-.0006;OUT.add(sun,new THREE.HemisphereLight(0xbcd7ff,0x6b7a48,.8));
 const g=new THREE.Mesh(new THREE.PlaneGeometry(160,160),new THREE.MeshStandardMaterial({map:paveT,roughness:1}));g.rotation.x=-PI/2;g.receiveShadow=true;OUT.add(g);
 const lawn=new THREE.Mesh(new THREE.PlaneGeometry(31,39),new THREE.MeshStandardMaterial({map:grassT,roughness:1}));lawn.rotation.x=-PI/2;lawn.position.y=.04;lawn.receiveShadow=true;OUT.add(lawn);
 const ext=M(plasterT(.25,.25,'#f1eee6')),inner=M(plasterT(.25,.25,'#d8d0c0')),floorM=M(floorT(2,1),{roughness:.8});
 function arcade(len,mx,mz,ry){
  const A=new THREE.Group(),H1=6.4,H2=5.4,n=Math.round(len/4.6),bw=len/n,holes=[];
  for(let i=0;i<n;i++){const x=bw*(i+.5);holes.push({x,y:.6,w:bw*.64,h:5.5},{x,y:H1+.4,w:bw*.64,h:3.9})}
  const w=wall(len,H1+H2,holes,.9,ext);w.position.x=-len/2;A.add(w);
  const add=(a,b,c,x,y,z,m)=>box(a,b,c,m||ext,x,y,z,A);
  add(len+.5,.4,1.3,0,H1+.15,.5);add(len+.6,.55,1.7,0,H1+H2+.1,.7);add(len,.9,.5,0,H1+H2+.8,.1);
  add(len,.1,.16,0,H1+1.25,.85);add(len,.12,.2,0,H1+.45,.75);
  const im=new THREE.InstancedMesh(new THREE.CylinderGeometry(.04,.05,.78,8),ext,Math.floor(len/.28)),mt=new THREE.Matrix4();
  for(let i=0;i<im.count;i++){mt.setPosition(-len/2+.2+i*.28,H1+.85,.85);im.setMatrixAt(i,mt)}A.add(im);
  /* piers' capitals */
  for(let i=0;i<=n;i++){const x=-len/2+bw*i;add(.5,.25,1.2,x,5.55,.45);add(.5,.25,1.2,x,H1+4.2,.45)}
  /* corridor behind */
  add(len,.1,4.6,0,.05,-2.3,floorM);add(len,.5,4.6,0,H1-.25,-2.3,inner);add(len,.3,4.6,0,H1+H2+.2,-2.3,inner);
  add(len,H1+H2,.4,0,(H1+H2)/2,-4.6,inner);
  for(let i=0;i<n;i++){const x=-len/2+bw*(i+.5);if(i%2==0){add(1.4,3.4,.12,x,1.7,-4.35,M(null,{color:0x4a2917,roughness:.7}))}else add(1.1,1.8,.12,x,1.2,-4.35,M(null,{color:0x2b1a10}));add(1,2.2,.12,x,H1+1.9,-4.35,M(null,{color:0x2e2018}))}
  A.position.set(mx,0,mz);A.rotation.y=ry;OUT.add(A)}
 arcade(36,0,-22,0);arcade(36,0,22,PI);arcade(44,18,0,-PI/2);arcade(44,-18,0,PI/2);
 /* plants and people */
 const pot=new THREE.CylinderGeometry(.22,.16,.35,10),leaf=new THREE.SphereGeometry(.3,8,6),potM=M(null,{color:0x9a4f33}),leafM=M(null,{color:0x3d7a2c});
 for(let i=-16;i<=16;i+=2){for(const z of[-20.4,20.4]){const p=new THREE.Mesh(pot,potM),l=new THREE.Mesh(leaf,leafM);p.position.set(i,.2,z);l.position.set(i,.6,z);p.castShadow=l.castShadow=true;OUT.add(p,l)}}
 const person=(x,z,c,lay,ry)=>{const P=new THREE.Group(),sk=M(null,{color:0x8a5a3a}),sh=M(null,{color:c}),jn=M(null,{color:0x2c3a58});
  const torso=new THREE.Mesh(new THREE.CylinderGeometry(.2,.22,.6,10),sh),legs=new THREE.Mesh(new THREE.CylinderGeometry(.17,.14,.8,10),jn),head=new THREE.Mesh(new THREE.SphereGeometry(.12,12,10),sk);
  legs.position.y=.4;torso.position.y=1.1;head.position.y=1.5;[legs,torso,head].forEach(m=>{m.castShadow=true;P.add(m)});
  if(lay){P.rotation.z=PI/2;P.position.set(x,.25,z)}else P.position.set(x,.04,z);P.rotation.y=ry||0;OUT.add(P)};
 [[-3,6,0x2a9d8f,1],[-4.4,6.6,0xdddddd,1],[2,3,0xb23a8a,0],[3,3.8,0xe9e0d0,0],[7,-6,0x244b8e,1],[-8,-10,0xc6532d,0],[10,8,0x4a8c3d,0],[5.2,12.5,0x7a8aa6,0],[6.3,12.7,0x222222,0],[7.4,12.3,0xd8c14a,0]].forEach(a=>person(a[0],a[1],a[2],a[3],rnd()*6));
}

