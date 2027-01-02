// Petits éclats : 13 sortes. Ils volent (trajectoire simple, sans moteur physique), se posent, puis deviennent un décor figé.
import * as T from 'three';
import {QUAL} from './qualite.js';
const rnd=(a=1)=>(Math.random()-.5)*2*a,NB={nappe:150,poudre:280},PAR=520,m=new T.Matrix4(),q=new T.Quaternion(),q2=new T.Quaternion(),v=new T.Vector3(),s=new T.Vector3(),c=new T.Color(),e=new T.Euler(),NUL=new T.Matrix4().makeScale(0,0,0);
// ---------- formes (dimension la plus grande : environ 1, épaisseur selon y)
const h=(i,k)=>{const x=Math.sin(i*127.1+k*311.7)*43758.5453;return x-Math.floor(x)};
const geo=(P,I)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);const n=g.toNonIndexed();n.computeVertexNormals();return n};
const fusion=L=>{const A=[];for(const g of L)A.push(...(g.index?g.toNonIndexed():g).attributes.position.array);const o=new T.BufferGeometry();o.setAttribute('position',new T.Float32BufferAttribute(A,3));o.computeVertexNormals();return o};
const secoue=(g,a,k,ech=[1,1,1])=>{const p=g.attributes.position,M=new Map();for(let i=0;i<p.count;i++){const t=[p.getX(i),p.getY(i),p.getZ(i)].map(x=>x.toFixed(3)).join();if(!M.has(t))M.set(t,M.size);const n=M.get(t);p.setXYZ(i,(p.getX(i)+(h(n,k)-.5)*a)*ech[0],(p.getY(i)+(h(n,k+1)-.5)*a)*ech[1],(p.getZ(i)+(h(n,k+2)-.5)*a)*ech[2])}g.computeVertexNormals();return g};
const plaque=(n,ep,k,bombe=0,R=.5)=>{const P=[],I=[];for(const y of[ep/2,-ep/2]){P.push(0,y+bombe,0);for(let i=0;i<n;i++){const a=(i+h(i,k)*.7)/n*6.283,r=R*(.55+.45*h(i,k+3));P.push(Math.cos(a)*r,y,Math.sin(a)*r*.85)}}const b=n+1;for(let i=0;i<n;i++){const j=(i+1)%n;I.push(0,1+j,1+i,b,b+1+i,b+1+j,1+i,1+j,b+1+i,1+j,b+1+j,b+1+i)}return geo(P,I)};
const boite=(x,y,z,X=0,Y=0,Z=0)=>new T.BoxGeometry(x,y,z).translate(X,Y,Z);
const semis=(n,k,t0,t1)=>{const L=[];for(let i=0;i<n;i++){const a=h(i,k)*6.28,r=Math.sqrt(h(i,k+1))*.5,t=t0+(t1-t0)*h(i,k+2)**2;L.push(secoue(new T.OctahedronGeometry(t,0),t*.8,k+i*5,[1,.7,1]).translate(Math.cos(a)*r,t*.35,Math.sin(a)*r))}return fusion(L)};
const fer=()=>{const P=[],I=[],N=7;for(let i=0;i<=N;i++){const t=i/N,x=(t-.5),z=.16*Math.sin(t*4.2)+.05*t,y=.03+.06*Math.sin(t*5)*t;for(let j=0;j<4;j++){const a=j*1.5708;P.push(x,y+Math.cos(a)*.012,z+Math.sin(a)*.012);if(i<N){const b=i*4+j,d=i*4+(j+1)%4;I.push(b,b+4,d,d,b+4,d+4)}}}return geo(P,I)};
const tole=()=>{const P=[],I=[],N=11;for(let i=0;i<=N;i++){const t=i/N,x=t-.5;for(let j=0;j<3;j++){const z=(j/2-.5)*(.55+.12*h(i,9))+.05*h(i,2);P.push(x,.045*(i%2)+.13*t*t+.05*j*(h(i,4)-.4),z);if(i<N&&j<2){const b=i*3+j;I.push(b,b+1,b+3,b+3,b+1,b+4)}}}return geo(P,I)};
const verre=()=>{const L=[];for(let i=0;i<5;i++){const t=.10+.16*h(i,5),a=h(i,8)*6.28,r=.36*Math.sqrt(h(i,6)),g=geo([0,0,0,t*2,.006,t*.5*h(i,1),t*.5,.004,t*(.8+h(i,2))],[0,2,1]);g.rotateY(a).translate(Math.cos(a)*r,.004+i*.002,Math.sin(a)*r);L.push(g)}return fusion(L)};
const SORTES={ // géométrie, matière, posé à plat, épaisseur, tailles mini/maxi, couleurs
 beton:[()=>secoue(new T.IcosahedronGeometry(.5,0),.34,3,[1,.72,.85]),'min',0,.30,.07,.36,[0x9c9486,0x857d70,0xaaa294]],
 dalle:[()=>plaque(7,.17,11),'min',1,.085,.14,.50,[0xa39b8c,0x8c8477]],
 gravier:[()=>semis(8,21,.035,.10),'min',1,0,.30,.70,[0x958d7f,0x7d766a,0xa9a090]],
 poudre:[()=>semis(13,57,.014,.045),'min',1,0,.55,1.2,[0xb0a797,0x8f8779]],
 nappe:[()=>semis(24,91,.008,.045),'min',1,0,1.1,2.4,[0x968e80,0x7f786c,0xa39b8b]],
 brique:[()=>secoue(boite(1,.42,.52),.17,33),'min',1,.21,.10,.22,[0xa8522f,0x8f4326,0xb8653c]],
 tuile:[()=>plaque(5,.10,41,.07),'min',1,.05,.09,.24,[0xb5613a,0x9a4d2c]],
 parpaing:[()=>secoue(fusion([boite(1,.12,.6,0,-.22,0),boite(.13,.5,.6,-.43,.05,0),boite(.13,.42,.56,.06,.02,0)]),.05,44),'min',1,.28,.15,.34,[0x8d8a83,0x77746e]],
 enduit:[()=>plaque(8,.035,51,.03),'min',1,.018,.09,.42,null],
 carreau:[()=>geo([-.5,.03,-.5,.32,.03,-.5,.5,.03,-.12,.10,.03,.5,-.5,.03,.34,-.5,-.03,-.5,.32,-.03,-.5,.5,-.03,-.12,.10,-.03,.5,-.5,-.03,.34],[0,2,1,0,3,2,0,4,3,5,6,7,5,7,8,5,8,9,0,1,5,1,6,5,1,2,6,2,7,6,2,3,7,3,8,7,3,4,8,4,9,8,4,0,9,0,5,9]),'min',1,.03,.09,.22,[0xd9d4c6,0xc4cfc9,0xb9ae9a]],
 bois:[()=>secoue(boite(1,.06,.10).toNonIndexed(),.045,63),'min',1,.04,.18,.80,[0x7a5836,0x5f432a,0x9a7a52]],
 fer:[fer,'met',1,.012,.35,1.25,[0x5c3420,0x6e4228,0x46291b]],
 tole:[tole,'met',1,.01,.20,.62,[0x3f8f93,0x36797d,0x7a4a2c]],
 verre:[verre,'ver',1,.004,.22,.60,[0xbfe0e2,0x9fc6c8]]};
const NOMS=Object.keys(SORTES);
const MELANGE={mur:['beton','beton','enduit','enduit','enduit','brique','brique','tuile','gravier','gravier','poudre','nappe','parpaing','carreau','bois'],pot:['beton','beton','dalle','gravier','poudre','fer','fer','enduit'],dal:['beton','beton','dalle','dalle','carreau','carreau','gravier','poudre','nappe','fer','parpaing'],gar:['tole','tole','tole','fer','poudre'],toit:['tuile','tole','beton','gravier','fer'],choc:['beton','beton','gravier','gravier','poudre','nappe','dalle','enduit','brique','bois','fer']};
const FAMILLE={pot:'pot',ref:'pot',dal:'dal',bal:'dal',gar:'gar',all:'mur',lin:'mur',acr:'mur',edi:'mur',cit:'toit',cli:'gar'};
export class Eclats{
 constructor(sc,U,surDalle,sonde){this.sur=surDalle;this.sonde=sonde;this.S={};this.act=[];this.haut=[];this.kr=0;
  const grain=mt=>{mt.onBeforeCompile=x=>{x.uniforms.tG=U.tG;x.uniforms.tN=U.tN;x.vertexShader=x.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vL;').replace('#include <begin_vertex>','#include <begin_vertex>\nvL=position*length(instanceMatrix[0].xyz)+vec3(instanceMatrix[3].x*3.1,instanceMatrix[3].z*1.7,instanceMatrix[3].x);');
    x.fragmentShader=x.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vL;uniform sampler2D tG,tN;').replace('#include <color_fragment>','#include <color_fragment>\n{vec3 g=texture2D(tG,(vL.xz+vL.y*.7)*3.2).rgb,k=texture2D(tN,(vL.xz+vL.yx*.5)*.35).rgb;diffuseColor.rgb*=.55+.75*g.b+.45*(k.r-.35);}')};return mt};
  this.M={min:grain(new T.MeshStandardMaterial({roughness:.95,flatShading:true})),met:grain(new T.MeshStandardMaterial({roughness:.58,metalness:.45,flatShading:true,side:T.DoubleSide})),ver:new T.MeshStandardMaterial({roughness:.06,metalness:.55,side:T.DoubleSide,transparent:true,opacity:.72})};
  this.mail=[];for(const n of NOMS){const[g,mt,plat,ep,a,b,cols]=SORTES[n],o=new T.InstancedMesh(g(),this.M[mt],NB[n]||PAR);o.frustumCulled=false;o.receiveShadow=mt!=='ver';o.count=0;o.instanceMatrix.setUsage(T.DynamicDrawUsage);o.setColorAt(0,c.set(0xffffff));sc.add(o);this.mail.push(o);this.S[n]={o,plat,ep,a,b,cols,i:0,n:NB[n]||PAR,P:new Array(NB[n]||PAR).fill(null)}}}
 vide(){for(const n of NOMS){const S=this.S[n];S.o.count=0;S.i=0;S.P.fill(null)}this.act.length=this.haut.length=0}
 total(){let n=0;for(const k of NOMS)n+=this.S[k].o.count;return n}
 // un éclat ; col : couleur de la pièce d'origine (enduit peint)
 un(n,x,y,z,vx,vy,vz,col){const S=this.S[n],i=S.i++%S.n,old=S.P[i];if(old)old.mort=1;const t=S.a+(S.b-S.a)*Math.random()**1.8,p={S,i,x,y,z,vx,vy,vz,t,q:new T.Quaternion().setFromEuler(e.set(rnd(3),rnd(3),rnd(3))),w:[rnd(6),rnd(6),rnd(6)],r:null,sol:0,vu:0,b:0};
  if(S.plat)p.r=new T.Quaternion().setFromEuler(e.set(rnd(.10)+(Math.random()<.4&&S.ep>.01&&S.ep<.06?Math.PI:0),rnd(3.14),rnd(.10),'YXZ'));S.P[i]=p;S.o.count=Math.max(S.o.count,i+1);
  c.set(S.cols?S.cols[Math.random()*S.cols.length|0]:col??0xe0cda8);c.multiplyScalar(.78+Math.random()*.4);S.o.setColorAt(i,c);S.o.instanceColor.needsUpdate=true;this.pose(p);this.act.push(p)}
 // gerbe d'éclats. Trois cas : percement par une roquette (axe connu), souffle rasant, ou simple effritement qui tombe droit.
 gerbe(fam,o,d,n,vit,src,imp=0,col){const L=MELANGE[fam]||MELANGE.mur,A=src&&this.axe;n=n*QUAL.eclats;n=Math.floor(n)+(Math.random()<n%1?1:0);for(let k=0;k<n;k++){let x=o.x+rnd(d.x),y=Math.max(.05,o.y+rnd(d.y)),z=o.z+rnd(d.z);this.elan(v,x,y,z,vit,src,imp,A);if(A&&this.dehors){x+=A.n.x*.12;z+=A.n.z*.12}this.un(L[Math.random()*L.length|0],x,y,z,v.x,v.y,v.z,col)}}
 elan(v,x,y,z,vit,src,imp,A){this.dehors=false;
  if(A){const loin=Math.max(.25,1-Math.hypot(x-src.x,y-src.y,z-src.z)/3.2);
   if(Math.random()<.74){this.dehors=true;const f=(1.3+5.6*Math.random()**2)*Math.sqrt(loin),o=.16+.14*Math.random();v.set(A.n.x+rnd(o)*1.2,A.n.y*.6+rnd(o)*.7+.06,A.n.z+rnd(o)*1.2).normalize().multiplyScalar(f)} // cône vers le tireur
   else{const f=(.4+3.2*Math.random()**1.6)*loin;v.set(A.d.x+rnd(.3),A.d.y+rnd(.25),A.d.z+rnd(.3)).normalize().multiplyScalar(f)}              // emporté vers l'intérieur
   return}
  v.set(rnd(vit*.55),rnd(vit*.35),rnd(vit*.55));
  if(src){s.set(x-src.x,(y-src.y)*.4,z-src.z);const D=s.length()||1;v.addScaledVector(s,imp*.55*Math.max(.1,1-D/4)*(.4+Math.random()*.7)/D);v.y+=Math.random()*.8}
  else{const r=Math.hypot(x,z);if(r>3&&r<13){const u=vit*.8*Math.random()**1.6;v.x+=x/r*u;v.z+=z/r*u}}} // l'effondrement pousse un peu vers l'extérieur
 piece(o,d,t,col,src,imp,k=1){const vol=d.x*d.y*d.z*8;this.gerbe(FAMILLE[t]||'mur',o,d,k<1?3+Math.min(9,vol*60|0):Math.min(38,18+vol*20|0),1.1,src,imp,col)}
 vitre(o,d){const A=this.axe;for(let k=0;k<8;k++){const x=o.x+rnd(d.x),y=o.y+rnd(d.y),z=o.z+rnd(d.z);if(A)this.elan(v,x,y,z,1,A.p,0,A);else v.set(rnd(.7),rnd(.4),rnd(.7));this.un('verre',x,y,z,v.x,v.y,v.z)}if(Math.random()<.35)this.un('bois',o.x,o.y,o.z,rnd(.6),.2,rnd(.6))}
 choc(p,f){this.gerbe('choc',p,v.set(1.6,.2,1.6).clone(),10+f*16|0,1.5+f*.8)}
 // une explosion pousse les éclats déjà posés : courte portée, au ras du sol, dans le sens du tir
 souffle(p,R){const A=this.axe,W=R*1.25;let n=0;for(const k of NOMS)for(const a of this.S[k].P){if(!a)continue;const dx=a.x-p.x,dy=a.y-p.y,dz=a.z-p.z,d=Math.hypot(dx,dy,dz);if(d>W||n>500)continue;const u=1-d/W,f=u*3.4*(.5+Math.random()*.7),l=Math.hypot(dx,dz)+.2;a.vx=dx/l*f+(A?A.d.x*u*1.6:0)+rnd(.25);a.vz=dz/l*f+(A?A.d.z*u*1.6:0)+rnd(.25);a.vy=.4+u*(.8+Math.random()*1.6);a.w=[rnd(5),rnd(5),rnd(5)];if(a.fige){a.fige=0;this.act.push(a)}a.sol=0;n++}}
 pose(p){p.S.o.setMatrixAt(p.i,m.compose(v.set(p.x,p.y,p.z),p.q,s.setScalar(p.t)));p.S.sale=1}
 maj(dt,remue){let R=110;const A=this.act;
  for(let k=A.length;k--;){const p=A[k];if(p.mort){A[k]=A[A.length-1];A.pop();continue}
   p.vy-=9.81*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;const dedans=this.sur(p.x,p.z);
   if(!dedans){if(p.y<-9){p.S.P[p.i]=null;p.S.o.setMatrixAt(p.i,NUL);p.S.sale=1;A[k]=A[A.length-1];A.pop();continue}p.b=-99}
   else{if(p.b<-50)p.b=p.y>-.1?0:-99;if(p.b>-50&&p.vy<0&&p.y<5&&Math.abs(p.x)<13&&Math.abs(p.z)<12&&R>0&&(p.vu=(p.vu+1)%3)===0){R--;const g=this.sonde(p.x,p.y+.25,p.z,.25+p.y+.05);p.b=g===null?0:Math.max(0,g)}}
   const base=p.b+p.S.ep*p.t;if(p.y<=base&&p.b>-50){p.y=base;if(p.vy<-1.3){p.vy*=-.24;p.vx*=.6;p.vz*=.6;p.w=p.w.map(x=>x*.45)}else{p.vy=0;p.vx*=Math.exp(-9*dt);p.vz*=Math.exp(-9*dt);p.w=p.w.map(x=>x*Math.exp(-14*dt));p.sol+=dt}
     if(p.r)p.q.slerp(p.r,1-Math.exp(-dt*(p.sol?16:7)))}
   const l=Math.hypot(...p.w);if(l>.05){q2.setFromAxisAngle(v.set(p.w[0]/l,p.w[1]/l,p.w[2]/l),l*dt);p.q.premultiply(q2)}
   this.pose(p);
   if(p.sol>.35){if(p.r)p.q.copy(p.r);this.pose(p);p.fige=1;A[k]=A[A.length-1];A.pop();if(p.b>.06)this.haut.push(p)}} // figé : plus aucun calcul
  // éclats posés sur un bloc : si le bloc est parti, ils retombent
  if(remue)this.tour=this.haut.length+60;if(this.tour>0&&this.haut.length)for(let i=0;i<40;i++){this.tour--;const j=this.kr++%this.haut.length,p=this.haut[j];if(!p.fige||p.mort){this.haut[j]=this.haut[this.haut.length-1];this.haut.pop();if(!this.haut.length)break;continue}const g=this.sonde(p.x,p.y+.12,p.z,.30);if(g===null||Math.abs(g-p.b)>.10){p.fige=0;p.sol=0;p.vx=p.vy=p.vz=0;p.b=0;this.act.push(p);this.haut[j]=this.haut[this.haut.length-1];this.haut.pop();if(!this.haut.length)break}}
  for(const n of NOMS){const S=this.S[n];if(S.sale){S.sale=0;S.o.instanceMatrix.needsUpdate=true}}}
}
