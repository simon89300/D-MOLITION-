// Tourelle laser : le rayon traverse tout et tranche chaque élément à l'endroit exact où il est passé.
// La découpe est un simple partage de boîte (Batiment.trancher) ; les bords en fusion sont dessinés en un seul appel.
import * as T from 'three';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),MAX=900,a=V(),b=V(),c=V(),m=new T.Matrix4(),q=new T.Quaternion(),UN=V(1,1,1),AXES=['x','y','z'],NB=12;
export const PLACE_T=V(3.4,0,18.5);
export class Tourelle{
 constructor(o){Object.assign(this,o);const g=this.g=o.glb.scene;g.position.copy(PLACE_T);this.sc.add(g);const n=x=>g.getObjectByName(x);this.pivot=n('Pivot');this.canon=n('Canon');this.bout=n('Lentille');this.lueurs=[];
  g.traverse(x=>{if(!x.isMesh)return;x.castShadow=x.receiveShadow=true;x.material.envMap=this.env;x.material.envMapIntensity=.9;if(x.material.name==='t_lueur'){x.material.emissive=new T.Color('#ff3a14');x.material.color.set('#300800');this.lueurs.push(x.material)}});
  // obstacle fixe
  const c_=this.monde.createRigidBody(this.RP.RigidBodyDesc.fixed().setTranslation(PLACE_T.x,.62,PLACE_T.z));this.monde.createCollider(this.RP.ColliderDesc.cylinder(.62,.42).setFriction(.8),c_);
  this.yaw=0;this.tang=.06;this.vy=this.vt=0;this.occupe=false;this.feu=0;this.dir=V(0,0,-1);this.prec=null;this.fin=null;this.coupes=[];this.nb=0;
  const add=(c,o_,g_)=>{const k=new T.Mesh(g_,new T.MeshBasicMaterial({color:c,transparent:true,opacity:o_,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false}));k.visible=false;k.frustumCulled=false;this.sc.add(k);return k},cy=r=>{const x=new T.CylinderGeometry(r,r,1,10,1,true);x.rotateX(Math.PI/2);x.translate(0,0,.5);return x};
  this.ray=[add('#fff2e6',1,cy(.014)),add('#ff5a2a',.55,cy(.034)),add('#ff2208',.20,cy(.085))];
  this.hal=[0,1].map(i=>{const s=new T.Sprite(new T.SpriteMaterial({map:this.nimbe,color:i?'#ffb070':'#ff5a24',transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));s.visible=false;this.sc.add(s);return s});
  // traces en fusion
  const e=new T.InstancedBufferGeometry();e.setAttribute('position',new T.Float32BufferAttribute([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0],3));e.setIndex([0,1,2,0,2,3]);this.mt=new T.InstancedBufferAttribute(new Float32Array(MAX*16),16);this.tn=new T.InstancedBufferAttribute(new Float32Array(MAX).fill(-99),1);e.setAttribute('aM0',new T.InterleavedBufferAttribute(this.ib=new T.InstancedInterleavedBuffer(this.mt.array,16,1),4,0));for(let i=1;i<4;i++)e.setAttribute('aM'+i,new T.InterleavedBufferAttribute(this.ib,4,i*4));e.setAttribute('aT',this.tn);e.instanceCount=0;this.ge=e;this.uT={value:0};this.M=[];this.im=0;
  this.tr=new T.Mesh(e,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,uniforms:{uT:this.uT},
   vertexShader:'attribute vec4 aM0,aM1,aM2,aM3;attribute float aT;uniform float uT;varying vec2 u;varying float k;void main(){u=position.xy*2.;k=uT-aT;gl_Position=projectionMatrix*viewMatrix*mat4(aM0,aM1,aM2,aM3)*vec4(position,1.);}',
   fragmentShader:`varying vec2 u;varying float k;void main(){float d=abs(u.y),h=exp(-k*.55),c=smoothstep(.55,.10,d),f=smoothstep(1.,.25,d);vec3 o=mix(vec3(.85,.07,.01),vec3(1.,.50,.10),smoothstep(.25,.7,h));o=mix(o,vec3(1.,.93,.75),smoothstep(.72,1.,h));
 vec3 col=mix(vec3(.018,.014,.012),o*(.4+1.5*h),smoothstep(.02,.22,h)*c)+vec3(1.,.22,.04)*h*h*f*.55;gl_FragColor=vec4(col,max(c*.92,f*(.35*h+.28)));
#include <colorspace_fragment>
}`}));this.tr.frustumCulled=false;this.tr.renderOrder=2;this.sc.add(this.tr)}
 // où se tient celle qui la manœuvre
 poste(o=V()){return o.set(PLACE_T.x-Math.sin(this.yaw)*1.02,0,PLACE_T.z+Math.cos(this.yaw)*1.02)}
 poignee(c_){return this.canon.localToWorld(V(c_==='l'?-.20:.20,.005,.575))}
 // vise un point : mouvement lourd, avec un peu d'élan
 vise(cible,dt){if(dt<1e-4)return;this.g.updateMatrixWorld(true);a.copy(cible).sub(this.pivot.getWorldPosition(b).setY(PLACE_T.y+1.26));const Y=Math.atan2(a.x,-a.z),P=Math.max(-.30,Math.min(.95,Math.atan2(a.y,Math.hypot(a.x,a.z))));let e=Y-this.yaw;e=Math.atan2(Math.sin(e),Math.cos(e));const f=P-this.tang,lim=(x,l)=>Math.max(-l,Math.min(l,x)),k=1-Math.exp(-dt*14);
  this.vy+=(lim(e*9,1.25)-this.vy)*k;this.vt+=(lim(f*9,.85)-this.vt)*k;this.yaw+=this.vy*dt;this.tang+=this.vt*dt}
 pose(){this.pivot.rotation.y=-this.yaw;this.canon.rotation.x=this.tang;this.g.updateMatrixWorld(true)}
 marque(p,n,t,l,pc){t=t.clone().addScaledVector(n,-t.dot(n));if(t.lengthSq()<1e-8)return;t.normalize();const i=this.im++%MAX,w=c.crossVectors(n,t).clone(),L=l,W=.085;m.makeBasis(t.clone().multiplyScalar(L),w.multiplyScalar(W),n).setPosition(p.x+n.x*.006,p.y+n.y*.006,p.z+n.z*.006);m.toArray(this.mt.array,i*16);this.tn.array[i]=this.uT.value;this.M[i]={pc,m:m.clone(),l:pc?p.clone().sub(pc.p):null,st:0};this.ib.needsUpdate=this.tn.needsUpdate=true;this.ge.instanceCount=Math.min(MAX,this.im)}
 // les traces suivent leur morceau de mur quand il tombe
 suivre(){let s=false;for(let i=0;i<this.ge.instanceCount;i++){const k=this.M[i],p=k?.pc;if(!p)continue;if(p.st===2){const E=p.eclatL;let r=null;if(E){let d=1e9;const P=p.p.clone().add(k.l);for(const e of E){if(e.st===2&&!e.eclatL)continue;const D=Math.hypot(Math.max(0,Math.abs(P.x-e.p.x)-e.h.x),Math.max(0,Math.abs(P.y-e.p.y)-e.h.y),Math.max(0,Math.abs(P.z-e.p.z)-e.h.z));if(D<d){d=D;r=e}}if(r)k.l=P.sub(r.p);k.pc=r}else k.pc=null;if(!k.pc){this.M[i]=null;this.tn.array[i]=-99;this.mt.array.fill(0,i*16,i*16+16);s=true}continue}
   if(p.st===1&&p.cl&&!(p.cl.pose&&k.st)){k.st=p.cl.pose?1:0;const Q=p.cl.q;this.bat.pos(p,a).add(b.copy(k.l).applyQuaternion(Q));m.extractRotation(k.m);const e=c.setFromMatrixScale(k.m);q.setFromRotationMatrix(m).premultiply(Q);m.compose(a,q,e);m.toArray(this.mt.array,i*16);s=true}}if(s)this.ib.needsUpdate=this.tn.needsUpdate=true}
 // ce que le rayon traverse, sans limite d'épaisseur : rien ne l'arrête avant le sol
 passe(o,d,L,mv){let pr=null;for(const p of this.vif){if(p.st!==0)continue;let t0=0,t1=L,ax=null;for(const k of AXES){const u=p.p[k]-o[k],e=d[k];if(Math.abs(e)<1e-7){if(Math.abs(u)>p.h[k]){t1=-1;break}continue}let x=(u-p.h[k])/e,y=(u+p.h[k])/e;if(x>y){const z=x;x=y;y=z}if(x>t0){t0=x;ax=k}if(y<t1)t1=y;if(t0>t1)break}
   if(t1<t0||!ax)continue;const E=a.copy(o).addScaledVector(d,t0).clone(),S=b.copy(o).addScaledVector(d,t1).clone(),n=V();n[ax]=-Math.sign(d[ax]);if(!pr||t0<pr.t)pr={t:t0,p:E,n,pc:p};if(mv)this.entame(p,E,S,d,mv,n)}return pr}
 entame(p,E,S,d,mv,n){const N=c.crossVectors(d,mv),s=mv.length();if(s<1e-5)return;let k=null,w=-1;for(const x of AXES){if(p.h[x]<.13)continue;const f=Math.abs(N[x]);if(f>w){w=f;k=x}}if(!k)return;let t=null;w=-1;for(const x of AXES)if(x!==k){const f=Math.abs(mv[x])*(p.h[x]>.13?1:.05);if(f>w){w=f;t=x}}
  const G=p.las??={};const e=G[k+t]??={b:new Uint8Array(NB),s:0,n:0},i=x=>Math.max(0,Math.min(NB-1,Math.floor((x[t]-p.p[t]+p.h[t])/(2*p.h[t])*NB))),i0=Math.min(i(E),i(S)),i1=Math.max(i(E),i(S));for(let j=i0;j<=i1;j++)e.b[j]=1;e.s+=(E[k]+S[k])/2;e.n++;
  if(!p.tM||p.tM.distanceToSquared(E)>.0036){this.marque(E,n,mv,Math.max(.10,s*1.5),p);(p.tM??=V()).copy(E)}
  let r=0;for(const x of e.b)r+=x;if(r>=NB-1||p.h[t]*2*(NB-r)/NB<.07)this.prets.push([p,k,e.s/e.n])}
 // image par image
 maj(dt,tir){this.uT.value+=dt;this.pose();this.feu+=((tir?1:0)-this.feu)*(1-Math.exp(-dt*(tir?16:12)));const f=this.feu,bat=this.bat,pul=.86+.14*Math.sin(this.uT.value*61)*Math.sin(this.uT.value*23);for(const x of this.lueurs)x.emissiveIntensity=(this.occupe?1.5:.55+.25*Math.sin(this.uT.value*2.2))+f*5*pul;
  const on=f>.06;for(const r of this.ray)r.visible=on;for(const h of this.hal)h.visible=on;this.son(f,this.touche?1:0);this.suivre();if(!on){this.prec=null;this.touche=null;this.basc(dt);return}
  const o=this.bout.getWorldPosition(V()),d=V(0,0,-1).transformDirection(this.canon.matrixWorld),L=d.y<-.002?Math.min(80,(o.y-.01)/-d.y):80;this.dir.copy(d);this.vif=bat.pcs.filter(p=>p.st===0&&!p.nog);this.prets=[];let pr=null;
  const D0=this.prec||d.clone(),an=D0.angleTo(d),n=tir?Math.max(1,Math.min(22,Math.ceil(an*20/.055))):0;for(let i=1;i<=n;i++){const e=V().copy(D0).lerp(d,i/n).normalize(),mv=an>1e-5?V().copy(d).sub(D0).multiplyScalar(16/n):null;pr=this.passe(o,e,L,mv);
   for(let j=0;j<8;j++){const g=bat.vitreSur(o,a.copy(e).multiplyScalar(L));if(!g)break;const P=V().copy(o).addScaledVector(e,g.t*L),k=bat.vantail(g.p,P);bat.chute(g.p,k,e);this.fx.son.verre(P.distanceTo(this.cam.position)*.6);this.ombre()}}
  if(!n)pr=this.passe(o,d,L,null);this.prec=d.clone();
  for(const[p,k,x]of this.prets){if(p.st!==0)continue;const r=this.caler(p,k,x),E=bat.trancher(p,k,r);if(E){p.eclatL=E;this.coupes.push({k,x:r,t:this.uT.value});this.nb++;this.ombre();if(k==='y'&&p.t==='pot')this.aTomber={s:p.s,y:r,d:d.clone()}}else if(p.las)p.las={}}
  // gravats et blocs déjà tombés : ils se brisent sous le rayon
  const h=this.monde.castRayAndGetNormal(new this.RP.Ray(o,d),L,true,undefined,undefined,this.caps(),this.corps());this.tb=(this.tb||0)-dt;if(tir&&h&&this.tb<0){const x=bat.byCol.get(h.collider.handle);if(x&&x.st===1){this.tb=.09;const P=V().copy(o).addScaledVector(d,h.timeOfImpact);this.marque(P,V(h.normal.x,h.normal.y,h.normal.z),V(.3,.7,.2),.16,x);x.chauf=(x.chauf||0)+1;if(x.chauf>2){bat.casser(x,.7);bat.actif=6}}if(!pr||h.timeOfImpact<pr.t)pr={t:h.timeOfImpact,p:V().copy(o).addScaledVector(d,h.timeOfImpact),n:V(h.normal.x,h.normal.y,h.normal.z)}}
  {const f_=tir&&this.fusil.surDeco(o.clone(),d,pr?pr.t:L);if(f_&&this.tb<.05)this.fusil.deco(f_.f,V().copy(o).addScaledVector(d,f_.t),f_.n)}
  if(!pr&&L<80){const P=V().copy(o).addScaledVector(d,L);pr={t:L,p:P,n:V(0,1,0)};if(tir&&an>1e-4&&(!this.sM||this.sM.distanceTo(P)>.07)){this.marque(P,pr.n,V().copy(P).sub(this.sM||V(P.x-.1,0,P.z)),.14,null);this.sM=P.clone()}}
  this.touche=pr;const loin=bat.nb0?L:L;this.ray.forEach((r,i)=>{r.position.copy(o);r.quaternion.setFromUnitVectors(V(0,0,1),d);const k=f*(i?pul:1);r.scale.set(k*(1+i*.15*Math.random()),k*(1+i*.15*Math.random()),loin)});
  this.hal[1].position.copy(o).addScaledVector(d,.05);this.hal[1].scale.setScalar(.55*f*pul);if(pr){const P=V().copy(pr.p).addScaledVector(pr.n,.05);this.hal[0].position.copy(P);this.hal[0].scale.setScalar((.95+.35*Math.random())*f*Math.max(1,pr.t*.045));this.eclair(P,15*f*pul);
   if(tir){this.te=(this.te||0)+dt*70;while(this.te>1){this.te--;this.part({p:P.clone(),v:V(pr.n.x*2.2+(Math.random()-.5)*3.4,pr.n.y*2+Math.random()*2.6,pr.n.z*2.2+(Math.random()-.5)*3.4),d:.22+Math.random()*.45,a:.045,b:.010,c:Math.random()<.4?'#fff0cf':'#ffa04a',add:1,g:9.8,f:.4})}this.tp=(this.tp||0)-dt;if(this.tp<0){this.tp=.07;this.fumee(P.x,P.y,P.z,pr.n)}}}else this.hal[0].visible=false;this.basc(dt)}
 // deux éléments voisins coupés presque à la même hauteur le sont exactement à la même : la tranche est nette
 caler(p,k,x){const t=this.uT.value;this.coupes=this.coupes.filter(c_=>t-c_.t<14);let r=x,d=.24;for(const c_ of this.coupes)if(c_.k===k&&Math.abs(c_.x-x)<d&&c_.x>p.p[k]-p.h[k]+.07&&c_.x<p.p[k]+p.h[k]-.07){d=Math.abs(c_.x-x);r=c_.x}return r}
 // assez de poteaux tranchés : l'étage craque, puis tout le haut part
 basc(dt){const A=this.aTomber;if(A){this.aTomber=null;const r=this.bat.porteurs(A.s);if(r<.62){const w=r<.34?.7:2.6;if(!this.ins||this.ins.s!==A.s)this.craque(0);this.ins={...A,w:this.ins?.s===A.s?Math.min(this.ins.w,w):w};if(r>=.34)this.ins.w=w}}const I=this.ins;if(!I)return;const av=I.w;I.w-=dt;if(av>.5&&I.w<=.5)this.craque(0);if(I.w<=0){this.ins=null;this.bat.basculer(I.s,I.y,I.d);this.craque(1)}}
 vide(){this.M=[];this.im=0;this.ge.instanceCount=0;this.coupes=[];this.aTomber=this.ins=null}}
