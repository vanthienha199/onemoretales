import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';

const section=document.getElementById('room'),pin=document.getElementById('roompin'),canvas=document.getElementById('rc');
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const isMobile=matchMedia('(max-width:900px)').matches||matchMedia('(pointer:coarse)').matches;
const q=new URLSearchParams(location.search);
const fixedP=q.has('p')?+q.get('p'):null;
window.__room={fps:0,ready:false,mode:isMobile?'mobile':'desktop'};

let booted=false;
const boot=async()=>{
  if(booted)return;booted=true;
  try{await init()}catch(e){console.warn('room fallback',e);section.classList.add('nogl')}
};
new IntersectionObserver(es=>{if(es[0].isIntersecting)boot()},{rootMargin:'120% 0px'}).observe(section);
if(fixedP!==null)boot();

async function init(){
  if(document.fonts)await Promise.all([document.fonts.load('900 60px Montserrat'),document.fonts.load('700 30px Manrope')]).catch(()=>{});
  const r=new THREE.WebGLRenderer({canvas,antialias:!isMobile,powerPreference:'high-performance'});
  const maxPR=isMobile?1.5:2;
  r.setPixelRatio(Math.min(devicePixelRatio,maxPR));
  r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=1.0;
  if(!isMobile){r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap}
  const scene=new THREE.Scene();scene.background=new THREE.Color(0x0c0a1e);scene.fog=new THREE.FogExp2(0x0c0a1e,.009);
  const pm=new THREE.PMREMGenerator(r);scene.environment=pm.fromScene(new RoomEnvironment(),.04).texture;scene.environmentIntensity=.16;
  const cam=new THREE.PerspectiveCamera(38,1,.1,400);

  const tex=(w,h,draw,rep)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=isMobile?2:8;if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(...rep)}return t};
  const rnd=(a,b)=>a+Math.random()*(b-a);
  const rr=(x,X,Y,w,h,rad)=>{x.beginPath();x.roundRect(X,Y,w,h,rad)};
  const std=o=>new THREE.MeshStandardMaterial(o);
  const add=(m,p,parent=scene)=>{if(p)m.position.set(...p);m.castShadow=!isMobile;m.receiveShadow=!isMobile;parent.add(m);return m};

  const woodTex=tex(1024,512,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#7c5a3c');g.addColorStop(1,'#6a4a30');x.fillStyle=g;x.fillRect(0,0,w,h);for(let i=0;i<340;i++){const y=rnd(0,h),a=rnd(.03,.14),dark=Math.random()<.6;x.strokeStyle=dark?`rgba(45,26,12,${a})`:`rgba(170,128,88,${a})`;x.lineWidth=rnd(.6,3.2);x.beginPath();const ph=rnd(0,6),amp=rnd(.5,5);x.moveTo(0,y);for(let X=0;X<=w;X+=24)x.lineTo(X,y+Math.sin(X*.006+ph)*amp);x.stroke()}});
  const floorTex=tex(1024,1024,(x,w,h)=>{const ph=h/8;for(let row=0;row<8;row++){let X=-rnd(0,300);while(X<w){const L=rnd(260,520),l=rnd(28,42);x.fillStyle=`hsl(28,${rnd(28,40)}%,${l}%)`;x.fillRect(X,row*ph,L,ph);for(let k=0;k<22;k++){x.strokeStyle=`rgba(40,22,10,${rnd(.04,.12)})`;x.lineWidth=rnd(.5,2);const y=row*ph+rnd(0,ph);x.beginPath();x.moveTo(X,y);x.lineTo(X+L,y+rnd(-3,3));x.stroke()}x.fillStyle='rgba(20,12,6,.55)';x.fillRect(X,row*ph,2,ph);X+=L}x.fillStyle='rgba(20,12,6,.6)';x.fillRect(0,row*ph,w,2)}},[3,3]);
  const plasterTex=tex(512,512,(x,w,h)=>{x.fillStyle='#ddd2c2';x.fillRect(0,0,w,h);for(let i=0;i<9000;i++){x.fillStyle=`rgba(${Math.random()<.5?'255,255,255':'120,100,80'},${rnd(.02,.06)})`;x.fillRect(rnd(0,w),rnd(0,h),rnd(1,3),rnd(1,3))}},[4,4]);
  const loader=new THREE.TextureLoader();
  const skyTex=loader.load('media/sky.jpg');skyTex.colorSpace=THREE.SRGBColorSpace;

  const wood=std({map:woodTex,roughness:.55,metalness:0});
  const alu=std({color:0xe4e7eb,metalness:1,roughness:.24,envMapIntensity:2.2});
  const darkAlu=std({color:0x3a3d42,metalness:.9,roughness:.35});
  const black=std({color:0x0b0c0e,roughness:.45});
  const plaster=std({map:plasterTex,roughness:.95});
  const white=std({color:0xf3f0ea,roughness:.5});

  const hemi=new THREE.HemisphereLight(0x6070c0,0x2a1a14,.16);scene.add(hemi);
  const sun=new THREE.DirectionalLight(0xaab8ff,1.9);sun.position.set(13,9,-19);sun.target.position.set(0,0,0);scene.add(sun,sun.target);
  if(!isMobile){sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-14,right:14,top:14,bottom:-14,near:1,far:70});sun.shadow.bias=-.0004;sun.shadow.normalBias=.03;sun.shadow.radius=4}
  const fill=new THREE.PointLight(0x8f9fff,3,30,2);fill.position.set(3,5,-2.5);scene.add(fill);
  const roomWarm=new THREE.PointLight(0xffd9a8,isMobile?9:6,26,1.6);roomWarm.position.set(1,5.5,6);scene.add(roomWarm);

  const outside=new THREE.Mesh(new THREE.PlaneGeometry(190,107),new THREE.MeshBasicMaterial({map:skyTex,toneMapped:false,fog:false}));outside.position.set(4,8,-48);scene.add(outside);
  const floor=add(new THREE.Mesh(new THREE.PlaneGeometry(80,80),std({map:floorTex,roughness:.6})),[0,-7.5,10]);floor.rotation.x=-Math.PI/2;floor.castShadow=false;

  const W={z:-4.4,t:.35,x0:-0.4,x1:6.8,y0:1.1,y1:6.6,L:-9,R:12,B:-7.5,T:11,F:11};
  const wallPiece=(x0,x1,y0,y1,z=W.z)=>add(new THREE.Mesh(new THREE.BoxGeometry(x1-x0,y1-y0,W.t),plaster),[(x0+x1)/2,(y0+y1)/2,z]);
  wallPiece(W.L,W.x0,W.B,W.T);wallPiece(W.x1,W.R,W.B,W.T);wallPiece(W.x0,W.x1,W.B,W.y0);wallPiece(W.x0,W.x1,W.y1,W.T);
  const sideWall=x=>add(new THREE.Mesh(new THREE.BoxGeometry(W.t,W.T-W.B,W.F-W.z),plaster),[x,(W.T+W.B)/2,(W.F+W.z)/2]);
  sideWall(W.L);sideWall(W.R);
  const DX0=-5.8,DX1=5.8,DY=6.6;
  wallPiece(W.L,DX0,W.B,W.T,W.F);wallPiece(DX1,W.R,W.B,W.T,W.F);wallPiece(DX0,DX1,DY,W.T,W.F);
  add(new THREE.Mesh(new THREE.BoxGeometry(.4,DY-W.B,.7),alu),[DX0,(DY+W.B)/2,W.F]);add(new THREE.Mesh(new THREE.BoxGeometry(.4,DY-W.B,.7),alu),[DX1,(DY+W.B)/2,W.F]);add(new THREE.Mesh(new THREE.BoxGeometry(DX1-DX0+.4,.4,.7),alu),[(DX0+DX1)/2,DY,W.F]);
  const ceil=new THREE.Mesh(new THREE.PlaneGeometry(W.R-W.L,W.F-W.z),new THREE.MeshBasicMaterial({color:0x15112a}));ceil.rotation.x=Math.PI/2;ceil.position.set((W.L+W.R)/2,W.T,(W.F+W.z)/2);scene.add(ceil);
  add(new THREE.Mesh(new THREE.BoxGeometry(W.R-W.L,.5,.08),white),[(W.L+W.R)/2,W.B+.25,W.z+W.t/2+.04]);

  /* window (from the presentation engine) */
  const frameMat=std({color:0xf4f1ea,roughness:.4});
  const fr=(w,h,d,p)=>add(new THREE.Mesh(new THREE.BoxGeometry(w,h,d),frameMat),p);
  const fw=W.x1-W.x0,fh=W.y1-W.y0,cx=(W.x0+W.x1)/2,cy=(W.y0+W.y1)/2;
  fr(fw+.3,.16,.5,[cx,W.y1,W.z]);fr(fw+.3,.16,.5,[cx,W.y0,W.z]);fr(.16,fh,.5,[W.x0,cy,W.z]);fr(.16,fh,.5,[W.x1,cy,W.z]);
  fr(.1,fh,.16,[cx,cy,W.z]);fr(fw,.1,.16,[cx,W.y0+fh*.62,W.z]);fr(fw+.8,.12,.7,[cx,W.y0-.06,W.z+.35]);
  const glass=new THREE.Mesh(new THREE.PlaneGeometry(fw,fh),new THREE.MeshPhysicalMaterial({color:0xdfe8ff,roughness:.04,metalness:0,transparent:true,opacity:.07,envMapIntensity:1.2}));glass.position.set(cx,cy,W.z);scene.add(glass);
  const curtain=x=>{const g=new THREE.PlaneGeometry(1.5,fh+1.1,48,1);const p=g.attributes.position;for(let i=0;i<p.count;i++){const u=p.getX(i);p.setZ(i,Math.sin(u*9)*.09+Math.sin(u*23)*.025)}g.computeVertexNormals();const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:0xefe6d6,roughness:.9,side:THREE.DoubleSide,transparent:true,opacity:.92}));m.position.set(x,cy+.2,W.z+.42);m.castShadow=!isMobile;scene.add(m)};
  curtain(W.x0-.35);curtain(W.x1+.35);
  add(new THREE.Mesh(new THREE.CylinderGeometry(.04,.04,fw+2.6,12),darkAlu),[cx,W.y1+.55,W.z+.42]).rotation.z=Math.PI/2;

  /* desk (from the presentation engine) */
  const desk=new THREE.Group();scene.add(desk);
  add(new THREE.Mesh(new RoundedBoxGeometry(13,.36,6.4,4,.08),wood),[0,-.18,0],desk);
  [[-6,-2.8],[6,-2.8],[-6,2.8],[6,2.8]].forEach(([x,z])=>add(new THREE.Mesh(new THREE.BoxGeometry(.32,7.1,.32),std({color:0x1d1d1f,metalness:.6,roughness:.4})),[x,-3.9,z],desk));

  /* props */
  const keyTex=tex(512,160,(x,w,h)=>{x.fillStyle='#1b1d22';x.fillRect(0,0,w,h);for(let rw=0;rw<5;rw++)for(let c=0;c<16;c++){rr(x,10+c*31,12+rw*28,26,23,4);x.fillStyle='#2b2e36';x.fill()}});
  add(new THREE.Mesh(new RoundedBoxGeometry(2.8,.1,.95,3,.04),std({color:0x2c2f36,metalness:.8,roughness:.35})),[-.4,.05,2.35],desk);
  const kb=new THREE.Mesh(new THREE.PlaneGeometry(2.6,.82),new THREE.MeshBasicMaterial({map:keyTex,toneMapped:false,color:0x9a9aa2}));kb.rotation.x=-Math.PI/2;kb.position.set(-.4,.105,2.35);desk.add(kb);
  add(new THREE.Mesh(new RoundedBoxGeometry(.38,.12,.6,3,.05),std({color:0x2c2f36,metalness:.8,roughness:.35})),[2.0,.06,2.4],desk);
  add(new THREE.Mesh(new THREE.CylinderGeometry(.28,.24,.5,20),std({color:0xe9e1d2,roughness:.4})),[3.4,.25,2.6],desk);
  const lamp=new THREE.Group();lamp.position.set(-6.0,0,-2.4);desk.add(lamp);
  add(new THREE.Mesh(new THREE.CylinderGeometry(.45,.5,.1,24),darkAlu),[0,.05,0],lamp);
  const arm=add(new THREE.Mesh(new THREE.CylinderGeometry(.04,.04,2.2,10),darkAlu),[.35,1.1,0],lamp);arm.rotation.z=-.3;
  const shade=add(new THREE.Mesh(new THREE.ConeGeometry(.5,.55,24,1,true),std({color:0xffc15a,emissive:0xffa733,emissiveIntensity:.9,side:THREE.DoubleSide,roughness:.5})),[.9,2.2,0],lamp);shade.rotation.z=.25;
  const lampL=new THREE.PointLight(0xffb868,isMobile?6:10,9,2);lampL.position.set(.85,2,.2);lamp.add(lampL);

  /* video monitors */
  const portrait=pin.clientWidth<pin.clientHeight;
  const ms=portrait?.7:1,xs=portrait?[-3.3,-1.1,1.1,3.3]:[-4.35,-1.45,1.45,4.35];
  const films=[
    {x:-4.35,name:'The launch reel',src:'media/reel.mp4',poster:'media/reel.jpg',vid:true},
    {x:-1.45,name:'Day 1 vs now',src:'media/trial1.mp4',poster:'media/trial1.jpg',vid:!isMobile},
    {x:1.45,name:'Hero intro',src:'media/hero.mp4',poster:'media/hero.jpg',vid:true},
    {x:4.35,name:'Huss huss huss',src:'media/bulldog.mp4',poster:'media/bulldog.jpg',vid:!isMobile}
  ];
  const monitors=[],videos=[];
  films.forEach((f,fi)=>{
    f.x=xs[fi];const g=new THREE.Group();g.position.set(f.x,0,-1.1);g.rotation.y=-f.x*.05;g.scale.setScalar(ms);scene.add(g);
    add(new THREE.Mesh(new RoundedBoxGeometry(.9,.08,.7,2,.03),darkAlu),[0,.04,0],g);
    add(new THREE.Mesh(new THREE.CylinderGeometry(.09,.11,1.15,12),darkAlu),[0,.6,-.05],g);
    add(new THREE.Mesh(new RoundedBoxGeometry(2.3,4.0,.14,3,.06),black),[0,3.1,0],g);
    const mat=new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false});
    const pt=loader.load(f.poster);pt.colorSpace=THREE.SRGBColorSpace;mat.map=pt;
    const sc=new THREE.Mesh(new THREE.PlaneGeometry(2.1,3.7333),mat);sc.position.set(0,3.1,.075);g.add(sc);
    if(!isMobile){const l=new THREE.PointLight(0xffffff,5,7,2);l.position.set(0,3.1,1.6);g.add(l);f.light=l}
    f.mat=mat;f.group=g;monitors.push(g);
  });
  const startVideos=()=>{films.forEach(f=>{if(!f.vid||f.v)return;const v=document.createElement('video');v.muted=true;v.loop=true;v.playsInline=true;v.setAttribute('playsinline','');v.preload='auto';v.src=f.src;f.v=v;videos.push(v);
    const t=new THREE.VideoTexture(v);t.colorSpace=THREE.SRGBColorSpace;t.minFilter=THREE.LinearFilter;t.generateMipmaps=false;
    v.addEventListener('playing',()=>{f.mat.map=t;f.mat.needsUpdate=true},{once:true});
    v.play().catch(()=>{})})};
  const stopVideos=()=>videos.forEach(v=>v.pause());
  const resumeVideos=()=>videos.forEach(v=>v.play().catch(()=>{}));

  /* lightsabers (from the presentation engine) */
  const sabers=[];
  const saber=(col,x,z,lean)=>{const g=new THREE.Group();const bm=new THREE.MeshBasicMaterial({color:col,toneMapped:false});const blade=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,1.25,10),bm);blade.position.y=.82;g.add(blade);const glow=new THREE.Mesh(new THREE.CylinderGeometry(.075,.075,1.3,10),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.2,toneMapped:false,depthWrite:false}));glow.position.y=.82;g.add(glow);const hilt=new THREE.Mesh(new THREE.CylinderGeometry(.045,.05,.38,10),std({color:0xaab0ba,metalness:.9,roughness:.3}));g.add(hilt);const ring=new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,.05,10),std({color:0x222428,metalness:.8,roughness:.4}));ring.position.y=.17;g.add(ring);g.position.set(x,.4,z);g.rotation.z=lean;scene.add(g);
    if(!isMobile){const l=new THREE.PointLight(col,2.2,3.2,2);l.position.set(x+lean*-1.2,1.1,z+.2);scene.add(l)}sabers.push(glow)};
  add(new THREE.Mesh(new RoundedBoxGeometry(1.2,.22,.6,3,.06),darkAlu),[6.05,.11,2.3]);
  saber(0x35d6ff,5.75,2.3,.14);saber(0xff3b5c,6.35,2.3,-.14);

  /* bookcase on the left wall, holds the kit */
  const caseM=std({color:0x4a2f1e,roughness:.7});
  const CX=-8.45,CZ=0,CW=7,CBot=-7.5,CTop=6.9;
  add(new THREE.Mesh(new THREE.BoxGeometry(.9,CTop-CBot,.12),caseM),[CX+.05,(CTop+CBot)/2,CZ-CW/2]);
  add(new THREE.Mesh(new THREE.BoxGeometry(.9,CTop-CBot,.12),caseM),[CX+.05,(CTop+CBot)/2,CZ+CW/2]);
  add(new THREE.Mesh(new THREE.BoxGeometry(.12,CTop-CBot,CW),caseM),[CX-.4,(CTop+CBot)/2,CZ]);
  const boards=[6.9,4.3,1.7,-.9,-3.5,-6.1];
  boards.forEach(y=>add(new THREE.Mesh(new THREE.BoxGeometry(.9,.12,CW),caseM),[CX+.05,y,CZ]));
  const bm=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),std({roughness:.75}),320);const o=new THREE.Object3D();const col=new THREE.Color();let bi=0;
  const pal=[0x8a3b2e,0x2f4a63,0xd8c39a,0x3f5a3c,0x1f2530,0xb0603a,0x6b4a7a,0xc9a227,0x2d6f73,0x9c2f3f,0xe0d6c2,0x3b3f6b];
  boards.forEach((y,k)=>{if(k===0||k===1)return;if(k===2)return;let z=CZ-CW/2+.2;const end=CZ+CW/2-.2;while(z<end){const w=rnd(.18,.34),h=rnd(.9,1.35);if(bi>=320)break;o.position.set(CX+.1,y+.06+h/2,z+w/2);o.scale.set(rnd(.5,.62),h,w);o.rotation.set(Math.random()<.05?.12:0,0,0);o.updateMatrix();bm.setMatrixAt(bi,o.matrix);bm.setColorAt(bi,col.setHex(pal[(bi*7+k)%pal.length]));bi++;z+=w+.02}});
  boards.slice(0,1).forEach(y=>{let z=CZ-CW/2+.2;while(z<CZ+CW/2-.2){const w=rnd(.18,.34),h=rnd(.9,1.3);if(bi>=320)break;o.position.set(CX+.1,y+.06+h/2,z+w/2);o.scale.set(rnd(.5,.62),h,w);o.rotation.set(0,0,0);o.updateMatrix();bm.setMatrixAt(bi,o.matrix);bm.setColorAt(bi,col.setHex(pal[(bi*5)%pal.length]));bi++;z+=w+.02}});
  bm.count=bi;bm.castShadow=!isMobile;bm.receiveShadow=!isMobile;scene.add(bm);

  const label=(title,sub,bg,fg)=>tex(512,512,(x,w,h)=>{x.fillStyle=bg;x.fillRect(0,0,w,h);x.strokeStyle=fg;x.lineWidth=10;x.strokeRect(22,22,w-44,h-44);x.fillStyle=fg;x.textAlign='center';let fs=92;x.font='900 '+fs+'px Montserrat, system-ui';while(x.measureText(title).width>w-110){fs-=4;x.font='900 '+fs+'px Montserrat, system-ui'}x.fillText(title,w/2,h/2+10);x.font='700 34px Manrope, system-ui';x.fillText(sub,w/2,h/2+86)});
  const face=(parent,tx,w,h,pos)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({map:tx,roughness:.6,emissiveMap:tx,emissive:0xffffff,emissiveIntensity:.14}));m.position.set(...pos);m.rotation.y=Math.PI/2;parent.add(m);return m};
  const partsG=new THREE.Group();scene.add(partsG);const shelfTop=y=>y+.06;
  // Skill: amber cartridge
  const skill=new THREE.Group();skill.position.set(CX+.15,shelfTop(4.3),-1.7);partsG.add(skill);
  add(new THREE.Mesh(new RoundedBoxGeometry(.7,1.55,1.25,3,.08),std({color:0x24262c,metalness:.7,roughness:.35})),[0,.78,0],skill);
  face(skill,label('SKILL','23 files','#ffb12a','#1a1206'),1.05,1.05,[.36,.8,0]);
  const sl=new THREE.PointLight(0xffa733,isMobile?0:2,5,2);sl.position.set(1.2,1,0);skill.add(sl);
  // Guide: standing book
  const guide=new THREE.Group();guide.position.set(CX+.15,shelfTop(4.3),1.4);partsG.add(guide);
  add(new THREE.Mesh(new RoundedBoxGeometry(.5,2.0,1.45,3,.03),std({color:0xf1e9d8,roughness:.6})),[0,1,0],guide);
  face(guide,label('GUIDE','12 pages','#f1e9d8','#1c1a33'),1.25,1.25,[.26,1.05,0]);
  // Library: crate with folders
  const lib=new THREE.Group();lib.position.set(CX+.15,shelfTop(1.7),-1.7);partsG.add(lib);
  add(new THREE.Mesh(new RoundedBoxGeometry(.75,1.0,1.7,2,.03),std({color:0x8a6a47,roughness:.65})),[0,.5,0],lib);
  [-.5,-.17,.17,.5].forEach((z,i)=>add(new THREE.Mesh(new THREE.BoxGeometry(.3,.5,.22),std({color:[0xffb12a,0x35d6ff,0xff6b4a,0xe0d6c2][i],roughness:.6})),[-.05,1.2,z],lib));
  face(lib,label('LIBRARY','6 Luau, 2 Python','#2c1d12','#ffb12a'),1.45,1.45,[.385,.5,0]);
  // Templates: card rack
  const tp=new THREE.Group();tp.position.set(CX+.15,shelfTop(1.7),1.4);partsG.add(tp);
  for(let i=0;i<5;i++){const c=add(new THREE.Mesh(new THREE.BoxGeometry(.05,1.6,1.15),std({color:[0xf1e9d8,0xe9d7a8,0xf0c36b,0xe0d6c2,0xffffff][i],roughness:.6})),[-.15+i*.11,.85,-.22+i*.11],tp);c.rotation.z=-.16}
  const tf=new THREE.Mesh(new THREE.PlaneGeometry(1.1,1.1),new THREE.MeshStandardMaterial({map:label('TEMPLATES','5 files, 20 hooks','#ffd54a','#1a1206'),roughness:.6,emissiveMap:null}));tf.position.set(.42,.95,.14);tf.rotation.y=Math.PI/2;tf.rotation.z=-.16*0;tp.add(tf);
  const shelfLight=new THREE.PointLight(0xffd7a0,isMobile?8:14,10,2);shelfLight.position.set(-4.8,3,0);scene.add(shelfLight);

  /* dust motes (alive, cheap) */
  const N=isMobile?70:160,pp=new Float32Array(N*3);for(let i=0;i<N;i++){pp[i*3]=rnd(-8,11);pp[i*3+1]=rnd(-1,8);pp[i*3+2]=rnd(-4,10)}
  const dg=new THREE.BufferGeometry();dg.setAttribute('position',new THREE.BufferAttribute(pp,3));
  const dust=new THREE.Points(dg,new THREE.PointsMaterial({color:0xffe2a8,size:.06,transparent:true,opacity:.55,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));scene.add(dust);

  /* post */
  let composer=null,bloom=null;
  if(!isMobile){composer=new EffectComposer(r);composer.addPass(new RenderPass(scene,cam));bloom=new UnrealBloomPass(new THREE.Vector2(256,256),.5,.6,.85);composer.addPass(bloom);composer.addPass(new OutputPass())}

  /* camera path */
  const ALL=[0,1,2,3];
  const stopsD=[
    {n:'door',c:0,m:[0,1,2,3],p:[0,2.6,18.5],t:[0,2.4,-1]},
    {n:'desk',c:1,m:[0,1,2,3],p:[3.17,3.87,9.46],t:[0.8,2.5,-1.1]},
    {n:'mon',c:2,m:[0,1,2,3],p:[-8.06,3.75,10.41],t:[-1.2,1.75,-1.1]},
    {n:'sab',c:2,m:[1,2,3],p:[5.91,3.11,9.85],t:[2.2,2.35,0.6]},
    {n:'reel',c:3,m:[0,1,2,3],p:[3.99,3.6,8.88],t:[1,2.65,-1.1]},
    {n:'shelf',c:4,m:[],p:[-0.5,6.9,-0.9],t:[-9,3.6,-0.15]},
    {n:'turn',c:5,m:[0,1,2,3],p:[3.11,7.58,9.27],t:[0.8,2.45,-1.1]}
  ];
  const stopsM=[
    {n:'door',c:0,m:[0,1,2,3],p:[0,2.6,18.5],t:[0,2.4,-1]},
    {n:'desk',c:1,m:[0,1,2,3],p:[3.13,3.24,9.34],t:[0.2,2.55,-1.1]},
    {n:'mon',c:2,m:[1],p:[0.32,2.44,3.64],t:[-2.1,1.65,-1.1]},
    {n:'mon',c:2,m:[2],p:[-0.19,2.42,3.21],t:[1.9,1.65,-1.1]},
    {n:'sab',c:2,m:[3],p:[5.46,2.21,4.29],t:[4.9,1.95,0.4]},
    {n:'reel',c:3,m:[0],p:[-2.72,2.39,2.75],t:[-3.5,2.4,-1.1]},
    {n:'shelf',c:4,m:[],p:[-2,3.3,-1.7],t:[-9,3.2,-1.7]},
    {n:'shelf',c:4,m:[],p:[-2,3.3,1.4],t:[-9,3.2,1.4]},
    {n:'turn',c:5,m:[0,1,2,3],p:[-3.09,7.03,9.19],t:[-0.6,2.9,-1.1]}
  ];
  const stops=portrait?stopsM:stopsD;
  const pathP=new THREE.CatmullRomCurve3(stops.map(s=>new THREE.Vector3(...s.p)),false,'centripetal');
  const pathT=new THREE.CatmullRomCurve3(stops.map(s=>new THREE.Vector3(...s.t)),false,'centripetal');
  const NS=stops.length-1;window.__room.ns=NS;window.__room.cam=cam;window.__room.stops=stops;section.style.height=(NS*(portrait?80:85)+100)+'vh';

  /* DOM labels */
  const tagsEl=document.getElementById('tags');
  const defs=[
    ...films.map((f,i)=>({txt:f.name,sub:'',obj:monitors[i],off:[0,.95*ms,.45],below:true,show:portrait?['mon','reel','sab']:['mon','reel','desk','door','turn','sab']})),
    {txt:'Skill',sub:'23 files, 21 scripts',obj:skill,off:[.3,2.1,0],show:['shelf']},
    {txt:'Guide',sub:'14-page PDF + 10 lessons',obj:guide,off:[.3,2.4,0],show:['shelf']},
    {txt:'Library',sub:'6 Luau + 2 Python',obj:lib,off:[.3,1.5,0],show:['shelf']},
    {txt:'Templates',sub:'5 files, 20 hooks',obj:tp,off:[.3,1.9,0],show:['shelf']}
  ];
  defs.forEach(d=>{d.el=document.createElement('div');d.el.className='tag';d.el.innerHTML=d.txt+(d.sub?'<small>'+d.sub+'</small>':'');tagsEl.appendChild(d.el)});
  const caps=[...document.querySelectorAll('#rcaps .rc')];
  const dotsEl=document.getElementById('dots');
  stops.forEach((s,i)=>{const b=document.createElement('button');b.setAttribute('aria-label','Go to stop '+(i+1));b.onclick=()=>{const top=section.getBoundingClientRect().top+scrollY;scrollTo({top:top+(i/NS)*(section.offsetHeight-innerHeight),behavior:reduce?'auto':'smooth'})};dotsEl.appendChild(b)});

  const v3=new THREE.Vector3(),tw=new THREE.Vector3(),lk=new THREE.Vector3(),ps=new THREE.Vector3();
  const corner=[];[-1,1].forEach(a=>[1.1,5.1].forEach(y=>[-.07,.07].forEach(z=>corner.push([a*1.15,y,z]))));
  window.__room.probe=(p,t,fov,pts)=>{cam.position.set(...p);cam.fov=fov||cam.fov;cam.updateProjectionMatrix();cam.lookAt(...t);cam.updateMatrixWorld(true);scene.updateMatrixWorld(true);const caps2=caps.map(c=>{const r=c.getBoundingClientRect();return {x:r.left-pin.getBoundingClientRect().left,y:r.top-pin.getBoundingClientRect().top,w:r.width,h:c.offsetHeight}});const nav=0;return {w,h,caps:caps2,pts:(pts||[]).map(q=>{v3.set(...q).project(cam);return {x:(v3.x*.5+.5)*w,y:(-v3.y*.5+.5)*h,front:v3.z<1}}),boxes:monitors.map(g=>{let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9,front=true;corner.forEach(c=>{v3.set(...c).applyMatrix4(g.matrixWorld).project(cam);if(v3.z>1||v3.z<-1)front=false;const X=(v3.x*.5+.5)*w,Y=(-v3.y*.5+.5)*h;x0=Math.min(x0,X);x1=Math.max(x1,X);y0=Math.min(y0,Y);y1=Math.max(y1,Y)});return {x0,x1,y0,y1,front}})}};
  let card=null,target=0,cur=0,visible=false,activeStop=-1,w=0,h=0;
  const hintEl=document.getElementById('hint');
  const compute=()=>{
    if(fixedP!==null){target=fixedP;return}
    const rc=section.getBoundingClientRect();const total=section.offsetHeight-innerHeight;const p=Math.min(Math.max(-rc.top/total,0),1);
    const s=p*NS,i=Math.min(Math.floor(s),NS-1),f=s-i;const e=Math.min(Math.max((f-.22)/.56,0),1);const sm=e*e*(3-2*e);target=(i+sm)/NS;
  };
  const resize=()=>{w=pin.clientWidth;h=pin.clientHeight;r.setPixelRatio(Math.min(devicePixelRatio,maxPR));r.setSize(w,h,false);if(composer){composer.setPixelRatio(r.getPixelRatio());composer.setSize(w,h)}cam.aspect=w/h;cam.fov=cam.aspect<1?86:38;cam.updateProjectionMatrix()};
  resize();addEventListener('resize',resize);
  const pull=()=>1;

  const place=(k)=>{
    pathP.getPoint(k,ps);pathT.getPoint(k,lk);
    const pl=pull();if(pl!==1)ps.copy(lk).lerp(ps,pl);
    cam.position.copy(ps);
    if(!reduce){const tt=performance.now()*.0004;cam.position.x+=Math.sin(tt)*.05;cam.position.y+=Math.cos(tt*1.3)*.03}
    cam.lookAt(lk);
  };
  place(0);

  let last=performance.now(),fcount=0,facc=0;
  const frame=(now)=>{
    requestAnimationFrame(frame);
    if(!visible)return;
    const dt=Math.min((now-last)/1000,.1);last=now;
    compute();
    cur+=(target-cur)*(1-Math.exp(-dt*(reduce?30:5.5)));
    if(Math.abs(target-cur)<1e-4)cur=target;
    place(cur);
    const stop=Math.round(cur*NS);
    if(stop!==activeStop){activeStop=stop;{const ac=caps[stops[stop].c],r=ac.getBoundingClientRect(),pr=pin.getBoundingClientRect();card={x0:r.left-pr.left-6,x1:r.right-pr.left+6,y0:r.top-pr.top-24-6,y1:r.top-pr.top-24+ac.offsetHeight+6}}caps.forEach((c,i)=>c.classList.toggle('on',i===stops[stop].c));[...dotsEl.children].forEach((b,i)=>b.classList.toggle('on',i===stop));defs.forEach(d=>d.el.classList.toggle('v',d.show.includes(stops[stop].n)))}
    hintEl.style.opacity=cur>.02?0:1;
    {let dmin=9;stops.forEach((x,i)=>{if(x.n==='shelf')dmin=Math.min(dmin,Math.abs(cur*NS-i))});const k=Math.max(0,Math.min(1,(dmin-.08)/.45));const ks=k*k*(3-2*k);monitors[0].scale.setScalar(.001+.999*ks)}
    // tags
    defs.forEach(d=>{if(!d.el.classList.contains('v')){d.el.style.opacity='';return}d.obj.getWorldPosition(tw);tw.x+=d.off[0];tw.y+=d.off[1];tw.z+=d.off[2];v3.copy(tw).project(cam);const lw=d.el.offsetWidth,lh=d.el.offsetHeight;let X=(v3.x*.5+.5)*w,Y=(-v3.y*.5+.5)*h;const rawIn=X>lw/2&&X<w-lw/2;X=Math.max(lw/2+8,Math.min(w-lw/2-8,X));const top=d.below?Y+4:Y-lh;const hit=card&&X+lw/2>card.x0&&X-lw/2<card.x1&&top+lh>card.y0&&top<card.y1;const vis=v3.z<1&&rawIn&&!hit&&top>76&&top+lh<h-8;d.el.style.transform=`translate(${X}px,${Y}px) translate(-50%,${d.below?'4px':'-100%'})`;d.el.style.opacity=vis?1:0});
    const tt=now*.001;
    if(!reduce){sabers.forEach((s,i)=>{s.material.opacity=.2+Math.sin(tt*5+i*2)*.04});lampL.intensity=(isMobile?6:10)+Math.sin(tt*2.3)*.4;dust.rotation.y=tt*.01;dust.position.y=Math.sin(tt*.3)*.15;outside.position.x=4+Math.sin(tt*.05)*2}
    if(composer)composer.render();else r.render(scene,cam);
    fcount++;facc+=dt;if(facc>=1){window.__room.fps=Math.round(fcount/facc);fcount=0;facc=0}
  };
  new IntersectionObserver(es=>{const v=es[0].isIntersecting;if(v&&!visible){last=performance.now();startVideos();resumeVideos()}if(!v&&visible)stopVideos();visible=v}).observe(pin);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopVideos();else if(visible)resumeVideos()});
  window.__room.ready=true;window.__room.renderer=r;
  requestAnimationFrame(frame);
}
