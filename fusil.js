// Fusil d'assaut : balles, usure des murs couche par couche, décor arrachable, douilles, éclair de bouche.
import * as T from 'three';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),rnd=(a=1)=>(Math.random()-.5)*2*a,m4=new T.Matrix4(),q0=new T.Quaternion(),q1=new T.Quaternion(),v1=V(),v2=V(),v3=V(),c0=new T.Color(),UN=V(1,1,1);
export const TIR={cadence:.098,chargeur:40,dispersion:.0045,dispersionMax:.020, // secondes entre deux balles, coups, écart en radians
 percer:9,        // impacts au même endroit pour traverser une brique
 maille:.16};     // taille de cet « endroit », en mètres

// ================= CARTE DES DÉGÂTS : enduit (rouge), brique ou béton (vert), tôle (bleu) des quatre façades =================
const N=2048;
export class Degats{
 constructor(){this.rt=new T.WebGLRenderTarget(N,N,{depthBuffer:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter});this.file=[];this.net=true;const MX=64,g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);this.a=new T.InstancedBufferAttribute(new Float32Array(MX*4),4);this.b=new T.InstancedBufferAttribute(new Float32Array(MX*4),4);g.setAttribute('a',this.a);g.setAttribute('b',this.b);this.g=g;this.MX=MX;
  const me=new T.Mesh(g,new T.ShaderMaterial({depthTest:false,depthWrite:false,transparent:true,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,
   vertexShader:'attribute vec4 a,b;varying vec2 u;varying vec4 k;void main(){u=position.xy;k=b;gl_Position=vec4(a.xy*2.-1.+position.xy*a.zw*2.,0.,1.);}',
   fragmentShader:'varying vec2 u;varying vec4 k;void main(){float a=atan(u.y,u.x),r=length(u)*(1.+.16*sin(a*3.+k.w)+.13*sin(a*5.-k.w*2.3)+.10*sin(a*9.+k.w*4.1)),f=max(0.,1.-r);gl_FragColor=vec4(k.x*smoothstep(0.,.62,f),k.y*smoothstep(0.,.9,f),k.z*smoothstep(.25,.45,f),1.);}'}));me.frustumCulled=false;this.s=new T.Scene();this.s.add(me);this.c=new T.Camera()}
 // place un point du bâtiment sur la carte ; null si ce n'est pas une façade
 ou(p,n){const z=Math.abs(n.z)>.7;if(Math.abs(n.y)>.7||(z?Math.abs(p.z)<3.6:Math.abs(p.x)<6.3))return null;return[((z?p.x:p.z)+7.5)/30+((z?p.z:p.x)>0?0:.5),p.y/32+(z?0:.5)]}
 touche(p,n,r,e,b,t){const u=this.ou(p,n);if(!u||p.y<0||p.y>15.9)return;this.file.push([u[0],u[1],r/30,r/32,e,b,t,Math.random()*6.3])}
 vide(){this.file.length=0;this.net=true}
 rend(r){if(!this.net&&!this.file.length)return;const rt=r.getRenderTarget(),ac=r.autoClear,sm=r.shadowMap.autoUpdate;r.autoClear=false;r.shadowMap.autoUpdate=false;r.setRenderTarget(this.rt);if(this.net){const c=r.getClearColor(c0).clone(),a=r.getClearAlpha();r.setClearColor(0,0);r.clear(true,false,false);r.setClearColor(c,a);this.net=false}
  const L=this.file.splice(0,this.MX);if(L.length){L.forEach((x,i)=>{this.a.setXYZW(i,x[0],x[1],x[2],x[3]);this.b.setXYZW(i,x[4],x[5],x[6],x[7])});this.a.needsUpdate=this.b.needsUpdate=true;this.g.instanceCount=L.length;r.render(this.s,this.c)}r.setRenderTarget(rt);r.autoClear=ac;r.shadowMap.autoUpdate=sm}
}

// boîtes englobantes des petits volumes : centre, demi-taille, résistance, métal
const DECO={appui:[[0,0,0],[.5,.5,.5],7,0],clim:[[0,-.05,.19],[.40,.33,.19],8,1],gout:[[0,0,0],[.065,1.4,.06],6,1],ant:[[0,1.2,0],[.10,.85,.50],2,1],para:[[0,0,.33],[.37,.37,.20],4,1],cab:[[0,-.10,.02],[1.35,.08,.03],1,0]};
const TON={appui:0xb7ab97,clim:0xc9c6ba,gout:0x8b8f8c,ant:0x9a9c9a,para:0xcfcdc4,cab:0x141416};

export class Fusil{
 constructor(o){Object.assign(this,o);this.cel=new Map();this.libres=[];this.secs=[];this.do=[];this.tr=[];this.ecl=o.fx.ecl;
  // douilles et chargeurs vides
  const nd=70;this.im=new T.InstancedMesh(this.douilleG,this.douilleM,nd);this.im.frustumCulled=false;this.im.count=0;this.im.castShadow=false;this.sc.add(this.im);this.D=[];this.nd=nd;this.id=0;
  // traceuses et éclair de bouche
  const g=new T.PlaneGeometry(1,1);this.trG=g;for(let i=0;i<6;i++){const k=new T.Mesh(g,new T.MeshBasicMaterial({color:0xffc98a,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,toneMapped:false}));k.visible=false;k.frustumCulled=false;this.sc.add(k);this.tr.push({k,t:9})}
  const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.translate(64,64);for(let i=0;i<5;i++){x.save();x.rotate(i*1.2566+.2);const a=x.createLinearGradient(0,0,0,-60);a.addColorStop(0,'rgba(255,240,205,1)');a.addColorStop(.4,'rgba(255,170,70,.75)');a.addColorStop(1,'rgba(255,90,20,0)');x.fillStyle=a;x.beginPath();x.moveTo(-11,0);x.quadraticCurveTo(-7,-34,0,-60);x.quadraticCurveTo(7,-34,11,0);x.fill();x.restore()}const a=x.createRadialGradient(0,0,0,0,0,30);a.addColorStop(0,'#fffbe8');a.addColorStop(.5,'rgba(255,196,110,.8)');a.addColorStop(1,'rgba(255,120,30,0)');x.fillStyle=a;x.fillRect(-64,-64,128,128);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;
  const mt=()=>new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,toneMapped:false});this.fl=new T.Group();const f1=new T.Mesh(new T.PlaneGeometry(.26,.26),mt()),f2=new T.Mesh(new T.PlaneGeometry(.17,.34),mt()),f3=f2.clone();f2.position.z=f3.position.z=.11;f2.rotation.x=Math.PI/2;f3.rotation.set(Math.PI/2,Math.PI/2,0);this.fl.add(f1,f2,f3);this.fl.visible=false;this.sc.add(this.fl);this.tf=0}
 vide(){this.cel.clear();this.degats.vide();this.im.count=0;this.D.length=0;this.id=0;for(const x of[...this.libres,...(this.poses||[])])this.monde.removeRigidBody(x.b);this.libres.length=0;this.poses=[];this.secs.length=0;for(const x of this.do)this.sc.remove(x.o);this.do.length=0}
 eclat(n,p,d,f,k,col){const e=this.ecl;e.un(n,p.x,p.y,p.z,d.x*f+rnd(f*.55),d.y*f+rnd(f*.4)+.35*f*Math.random(),d.z*f+rnd(f*.55),col);const a=e.act[e.act.length-1];a.t=Math.max(.012,a.t*k);e.pose(a)}
 etincelles(p,n,nb,vit=3.4){for(let i=0;i<nb;i++)this.part({p:p.clone().addScaledVector(n,.02),v:V(n.x*vit+rnd(vit*.8),n.y*vit+rnd(vit*.7)+.6,n.z*vit+rnd(vit*.8)).multiplyScalar(.35+Math.random()*.8),d:.12+Math.random()*.30,a:.020,b:.006,c:i%3?'#ffcf80':'#fff3d8',add:1,g:9,f:.35})}

 // ---- une balle
 tire(o,dir,bouche,q){const R=this.RP,d=dir;let reste=150;const p=o.clone();this.nt=(this.nt||0)+1;let fin=p.clone().addScaledVector(d,reste),touche=null;
  for(let pas=0;pas<6;pas++){const c=this.monde.castRayAndGetNormal(new R.Ray(p,d),reste,true,undefined,undefined,this.caps(),this.corps());let t=c?c.timeOfImpact:reste;
   const g=this.bat.vitreSur(p,v1.copy(d).multiplyScalar(t)),tg=g?g.t*t:1e9,f=this.surDeco(p,d,Math.min(t,tg));
   if(f){fin=p.clone().addScaledVector(d,f.t);this.deco(f.f,fin,f.n);touche=1;if(DECO[f.f.k][3]&&f.f.k!=='ant')break;p.copy(fin).addScaledVector(d,.02+f.ep);reste-=f.t+f.ep;continue}
   if(g&&tg<t){const x=p.clone().addScaledVector(d,tg);this.vitre(g.p,x,d);p.copy(x).addScaledVector(d,.03);reste-=tg+.03;fin=p.clone().addScaledVector(d,Math.max(.1,t-tg));continue}
   if(c){fin=p.clone().addScaledVector(d,t);this.impact(c.collider,fin,V(c.normal.x,c.normal.y,c.normal.z),d);touche=1}break}
  // effets à la bouche
  this.fl.position.copy(bouche);this.fl.quaternion.copy(q);this.fl.rotateZ(Math.random()*6.3);this.fl.scale.setScalar(.75+Math.random()*.55);this.fl.visible=true;this.tf=.034;this.eclair(bouche,11+Math.random()*5);
  this.part({p:bouche.clone(),v:d.clone().multiplyScalar(1.2+Math.random()).add(V(rnd(.2),.25,rnd(.2))),d:.45+Math.random()*.4,a:.05,b:.42,c:'#8d8a86',op:.16});
  if(this.nt%3===0){const L=bouche.distanceTo(fin);if(L>4){const k=this.tr.reduce((a,b)=>a.t>b.t?a:b);k.t=0;k.a=bouche.clone();k.d=fin.clone().sub(bouche).normalize();k.L=L;k.k.visible=true}}
  return touche}
 vitre(g,p,d){const n=v2.copy(d).negate(),e=this.bat.chocVitre(g,p,.055+Math.random()*.02,d);for(let i=0;i<(e?3:0);i++)this.eclat('verre',p,i<1?n:d,1.1,.20)}
 impact(col,p,n,d){const b=this.bat,x=b.byCol.get(col.handle),loin=p.distanceTo(this.cam.position);this.der={t:x?.t,st:x?.st,p:p.toArray()};
  if(!x){ // sol, muret, gravat
   this.pous.tir(p,n,null,.7);for(let i=0;i<2;i++)this.eclat('gravier',p,n,1.5,.14);if(Math.random()<.25)this.etincelles(p,n,2);const c=col.parent();if(c&&c.isDynamic())c.applyImpulseAtPoint({x:d.x*.02,y:d.y*.02,z:d.z*.02},p,true);this.choc(loin,0);return}
  const tole=x.t==='gar'||x.t==='cli'||x.t==='cit';
  if(tole){x.cou=(x.cou||0)+1;this.degats.touche(p,n,.021,0,0,1);this.etincelles(p,n,5+Math.random()*4|0);this.eclat('tole',p,n,1.9,.11);if(Math.random()<.5)this.eclat('tole',p,n,1.5,.07);this.pous.tir(p,n,0x6a5a4c,.35);this.choc(loin,2);if(x.cou>=(x.t==='gar'?18:22)&&x.st===0){x.hp=.4;b.detacher(x);b.actif=6;b.tStress=.1}return}
  const u=this.degats.ou(p,n),brique=x.t==='all'||x.t==='lin'||x.t==='acr',k=u?`${u[0]*30/TIR.maille|0},${u[1]*32/TIR.maille|0}`:`${p.x/.2|0},${p.y/.2|0},${p.z/.2|0}`,c=(this.cel.get(k)||0)+1;this.cel.set(k,c);
  // couche 1 : l'enduit saute en écailles ; couche 2 : la brique s'effrite ; couche 3 : elle cède. Le béton porteur, lui, arrête tout.
  const nu=c>2;this.degats.touche(p,n,c===1?.085+Math.random()*.045:.10+Math.random()*.05,c===1?.62:.34,brique?(c>1?.17:.05):(c>1?.10:.03),0);
  if(!nu){for(let i=0;i<3;i++)this.eclat('enduit',p,n,1.3,.16+Math.random()*.16,x.c);this.eclat('gravier',p,n,1.2,.12);this.pous.tir(p,n,x.c,.85)}
  else if(brique){for(let i=0;i<2;i++)this.eclat('brique',p,n,1.7,.16+Math.random()*.16);this.eclat('gravier',p,n,1.4,.13);if(Math.random()<.4)this.eclat('enduit',p,n,1,.2,x.c);this.pous.tir(p,n,0xa8522f,1)}
  else{this.eclat('beton',p,n,2,.12+Math.random()*.10);this.eclat('gravier',p,n,1.8,.12);if(Math.random()<.55)this.etincelles(p,n,2+Math.random()*3|0,4.2);this.pous.tir(p,n,0xb4a898,.6)}
  this.choc(loin,brique||!nu?0:1);if(brique&&x.st===0&&c>=TIR.percer){this.cel.set(k,3);if(b.trouer(x,p)){this.degats.touche(p,n,.27,.60,.10,0);for(let i=0;i<4;i++)this.eclat('enduit',p,n,1.2,.35,x.c);for(let i=0;i<5;i++)this.eclat('brique',p,i%2?n:v3.copy(n).negate(),1.5,.45);this.pous.tir(p,n,0xa8522f,1.6);this.pous.tir(p,v3.copy(n).negate(),0xa8522f,1.2);this.trous=(this.trous||0)+1}}}
 choc(d,k){const n=performance.now();if(n-(this.tc||0)<55)return;this.tc=n;const s=this.fx.son,a=1/(1+d/9);if(k===2){s.ton(.16,1900+Math.random()*1500,900,.10*a,'triangle');s.bruit(.05,5200,2400,.18*a,'bandpass',2)}else if(k===1){s.bruit(.06,4200,900,.26*a,'bandpass',1.2);if(Math.random()<.25)s.ton(.32,2600+Math.random()*900,1100,.05*a,'sine')}else s.bruit(.07,1900,350,.26*a,'lowpass',.8)}

 // ---- petits volumes
 surDeco(o,d,mx){if(!this.visible())return null;let b=null;for(const f of this.bat.vol.liste){if(f.parti||f.b.st!==0)continue;const B=DECO[f.k];v1.copy(f.p).add(f.b.p);if(v2.copy(v1).sub(o).lengthSq()>(mx+2)**2)continue;q1.copy(f.q).invert();const lo=v2.copy(o).sub(v1).applyQuaternion(q1),ld=v3.copy(d).applyQuaternion(q1);let t0=0,t1=Math.min(mx,b?b.t:1e9),ax=-1,sg=1,ok=true;for(let i=0;i<3;i++){const s=f.v.getComponent(i),c=B[0][i]*s,h=B[1][i]*s,x=lo.getComponent(i)-c,y=ld.getComponent(i);if(Math.abs(y)<1e-6){if(Math.abs(x)>h){ok=false;break}continue}let a=(-h-x)/y,e=(h-x)/y,g=-1;if(a>e){[a,e]=[e,a];g=1}if(a>t0){t0=a;ax=i;sg=g}if(e<t1)t1=e;if(t0>t1){ok=false;break}}if(ok&&ax>=0){const n=V();n.setComponent(ax,sg);b={f,t:t0,ep:Math.max(.02,Math.min(.4,t1-t0)),n:n.applyQuaternion(f.q)}}}return b}
 deco(f,p,n){const B=DECO[f.k],loin=p.distanceTo(this.cam.position);f.vie=(f.vie??B[2]*(.8+Math.random()*.5))-1;c0.set(TON[f.k]);if(B[3]){this.etincelles(p,n,5+Math.random()*4|0);this.eclat('tole',p,n,1.7,.09);this.choc(loin,2)}else{for(let i=0;i<2;i++)this.eclat('gravier',p,n,1.4,.14);this.choc(loin,0)}this.pous.tir(p,n,TON[f.k],.45);if(f.k!=='cab'){f.sec=.25;f.ax=V(rnd(),rnd(.3),rnd()).normalize();if(!this.secs.includes(f))this.secs.push(f)}
  if(f.vie<=0){this.lache(f,V(n.x*.5,.3,n.z*.5));if(B[3])this.etincelles(p,n,9);if(f.k==='clim')this.pous.tir(p,n,0xd8d8d0,1.2)}}
 // un objet tombé puis figé repart si ce qui le portait a disparu
 controle(){const P=this.poses;if(!P?.length)return;const x=P[this.kp=((this.kp||0)+1)%P.length],t=x.b.translation(),D=DECO[x.f.k];if(t.y<.5)return;const h=D[1].map((a,i)=>Math.max(.03,a*x.f.v.getComponent(i)*.95));const r=x.b.rotation();v1.set(...D[0]).multiply(x.f.v).applyQuaternion(q0.set(r.x,r.y,r.z,r.w)).add(t);if(this.bat.porte(v1.clone(),r,...h,x.b))return;x.b.userData=null;x.b.setBodyType(0,true);x.t=0;x.vy=0;P.splice(P.indexOf(x),1);this.libres.push(x)}
 // l'objet quitte son support et tombe avec sa vraie forme
 lache(f,v){if(f.parti)return;f.parti=1;const i=this.secs.indexOf(f);if(i>=0)this.secs.splice(i,1);const b=f.b,cl=b.cl;v1.copy(f.p);q0.copy(f.q);if(cl){v1.copy(b.lp).add(f.p).applyQuaternion(cl.q).add(cl.p);q0.premultiply(cl.q)}else v1.add(b.p);b.fer?.delete(f);
  if(f.k==='cab'||this.libres.length>=46){f.M.setMatrixAt(f.i,m4.makeScale(0,0,0));f.M.instanceMatrix.needsUpdate=true;return}
  const R=this.RP,B=DECO[f.k],g=this.monde.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(v1.x,v1.y,v1.z).setRotation({x:q0.x,y:q0.y,z:q0.z,w:q0.w}).setLinvel(v.x,v.y,v.z).setAngvel({x:rnd(3),y:rnd(2),z:rnd(3)}).setAngularDamping(.5)),h=B[1].map((a,i)=>Math.max(.02,a*f.v.getComponent(i)*.92));if(f.k==='gout')h[1]*=.98;if(f.k==='ant'){h[0]=.03;h[2]=.25}
  this.monde.createCollider(R.ColliderDesc.cuboid(...h).setTranslation(...B[0].map((a,i)=>a*f.v.getComponent(i))).setDensity(f.k==='clim'?.35:f.k==='appui'?2.2:.9).setFriction(.8).setRestitution(.12),g);this.libres.push({f,b:g,t:0,vy:0})}

 // ---- douille éjectée
 douille(p,dr,av){const i=this.id++%this.nd;this.D[i]={p:p.clone(),v:dr.clone().multiplyScalar(1.7+Math.random()*.9).add(V(rnd(.25),1.3+Math.random()*.6,rnd(.25))).addScaledVector(av,-.25),q:new T.Quaternion().setFromUnitVectors(V(0,0,1),av),w:V(rnd(),rnd(),rnd()).normalize(),s:16+Math.random()*14,t:0,r:0};this.im.count=Math.max(this.im.count,i+1)}
 jette(o,v){this.sc.add(o);this.do.push({o,v,w:V(rnd(),rnd(.3),rnd()).normalize(),t:0,r:0});if(this.do.length>6)this.sc.remove(this.do.shift().o)}
 chute(x,dt,p,h){x.v.y-=9.81*dt;p.addScaledVector(x.v,dt);const s=this.sol();if(p.y<s+h&&x.v.y<0){p.y=s+h;if(x.v.y<-.9&&x.r<3){x.v.y*=-.32;x.v.x*=.55;x.v.z*=.55;x.r++;return 1}x.v.set(0,0,0);x.fin=1;return 2}return 0}
 maj(dt){for(let i=0;i<this.D.length;i++){const x=this.D[i];if(!x||x.fin)continue;const c=this.chute(x,dt,x.p,.006);if(c===1){x.s*=.6;if(Math.random()<.6)this.fx.son.ton(.07,5200+Math.random()*1800,4200,.018,'triangle')}q0.setFromAxisAngle(x.w,x.s*dt);x.q.premultiply(q0);if(c===2){const e=new T.Euler().setFromQuaternion(x.q,'YXZ');x.q.setFromEuler(new T.Euler(0,e.y,rnd(3)))}this.im.setMatrixAt(i,m4.compose(x.p,x.q,UN));this.im.instanceMatrix.needsUpdate=true}
  for(const x of this.do){if(x.fin)continue;const c=this.chute(x,dt,x.o.position,.02);if(c){this.fx.son.bruit(.06,1500,500,.16,'bandpass',1.5);x.s=(x.s??5)*.4}x.o.quaternion.premultiply(q0.setFromAxisAngle(x.w,(x.s??5)*dt));if(c===2){const f=V(1,0,0).applyQuaternion(x.o.quaternion);x.o.quaternion.premultiply(q0.setFromUnitVectors(f,V(0,f.y<0?-1:1,0)))}}
  for(let i=this.libres.length;i--;){const x=this.libres[i],b=x.b,f=x.f,t=b.translation(),r=b.rotation(),l=b.linvel().y;f.M.setMatrixAt(f.i,m4.compose(v1.set(t.x,t.y,t.z),q0.set(r.x,r.y,r.z,r.w),f.v));f.M.instanceMatrix.needsUpdate=true;if(x.vy<-1.8&&l-x.vy>1.2){this.pous.rebond(t.x,Math.max(.1,t.y-.2),t.z,.012,l-x.vy,0x9a9c9a);if(DECO[f.k][3])this.choc(v2.set(t.x,t.y,t.z).distanceTo(this.cam.position),2)}x.vy=l;this.bouge();x.t+=dt;if(b.isSleeping()||x.t>14){b.setBodyType(1,false);this.libres.splice(i,1);(this.poses??=[]).push(x);const q=b.translation();b.userData={y:q.y}}}
  for(let i=this.secs.length;i--;){const f=this.secs[i];f.sec-=dt;if(f.sec<=0||f.b.st===2){this.secs.splice(i,1);if(f.b.st!==2)this.bat.poserFer(f);continue}if(f.b.st!==0)continue;q0.setFromAxisAngle(f.ax,Math.sin(f.sec*90)*f.sec*.22).multiply(f.q);f.M.setMatrixAt(f.i,m4.compose(v1.copy(f.p).add(f.b.p),q0,f.v));f.M.instanceMatrix.needsUpdate=true}
  if(this.tf>0&&(this.tf-=dt)<=0)this.fl.visible=false;
  for(const k of this.tr){if(!k.k.visible)continue;k.t+=dt;const z=k.t*330,a=Math.min(k.L,z),b=Math.max(0,z-5.5);if(b>=k.L){k.k.visible=false;continue}v1.copy(k.a).addScaledVector(k.d,(a+b)/2);v2.copy(this.cam.position).sub(v1).cross(k.d).normalize();v3.crossVectors(k.d,v2);k.k.matrixAutoUpdate=false;k.k.matrix.makeBasis(v2.clone().multiplyScalar(.016),k.d.clone().multiplyScalar(Math.max(.1,a-b)),v3.normalize()).setPosition(v1);k.k.matrixWorldNeedsUpdate=true;k.k.material.opacity=.55}}
}
