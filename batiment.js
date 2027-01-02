// Immeuble fait de pieces porteuses (poteaux, dalles, murs...) + calcul de structure + rupture.
import * as T from 'three';
import {QUAL} from './qualite.js';
import {FACADE,defs,PARS,Volumes} from './facade.js';
import {Eclatement,vitrage} from './vitres.js';
import {ajuste,part,contact,sommets,matiereCoupee,ombreCoupee} from './coupe.js';
const NX=5,NZ=3,NS=5,B=2.7,H=2.8,EP=.2,C=.2; // travees, etages, dimensions (m)
const DENS=2.4,CAPC=340,MAXF=900,NP=2600,RES=420,NFE=340,ND=620;                       // tonnes/m3, gravats physiques max
const PEINT=[0xe8d3ac,0xf0e0c0,0xd9b98a],BANDE=0xb8643f,BETON=0xb4a898,TURQ=0x3f8f93;
const v=new T.Vector3(),q=new T.Quaternion(),m=new T.Matrix4(),v2=new T.Vector3(),q2=new T.Quaternion(),col=new T.Color();

// distance d'un point à la boîte d'une pièce centrée en o
const ecart=(p,o,x,y,z)=>Math.hypot(Math.max(0,Math.abs(x-o.x)-p.h.x),Math.max(0,Math.abs(y-o.y)-p.h.y),Math.max(0,Math.abs(z-o.z)-p.h.z));
// matieres. aInfo : graine, degats, type (0 beton brut, 1 enduit, 2 tole peinte), libere (0/1)
function matiere(U,gravat){const mt=new T.MeshStandardMaterial({roughness:.93,vertexColors:gravat});mt.defines={...mt.defines,...defs()};
 mt.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
  s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
attribute vec4 aInfo;${gravat?'':'attribute vec3 aOr;uniform sampler2D tAO;'}varying vec3 vP,vH,vN,vB,vTx,vTy;varying vec4 vI;varying float vAO;`)
  .replace('#include <begin_vertex>',`#include <begin_vertex>
{vec3 sc=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));vH=sc*.5;vP=position*sc;vN=normal;vI=aInfo;
${gravat?'vB=vP+aInfo.x*31.;vAO=step(.6,color.r);':'vB=aOr+vP;vAO=texelFetch(tAO,ivec2(gl_VertexID,gl_InstanceID),0).r;'}
vec3 an=abs(normal),x=an.x>.7?vec3(0,0,1):vec3(1,0,0),y=an.y>.7?vec3(0,0,1):vec3(0,1,0);mat3 I=mat3(instanceMatrix[0].xyz/sc.x,instanceMatrix[1].xyz/sc.y,instanceMatrix[2].xyz/sc.z);vTx=normalMatrix*(I*x);vTy=normalMatrix*(I*y);}`);
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vP,vH,vN,vB,vTx,vTy;varying vec4 vI;varying float vAO;uniform sampler2D tN,tG;${PARS}vec3 N3(vec2 p){return texture2D(tN,p/16.).rgb;}vec2 bo=vec2(0.);float ru=.93,mtl=0.,occ=1.;`)
  .replace('#include <color_fragment>',`#include <color_fragment>
vec3 an=abs(vN);vec2 u=an.y>.7?vB.xz:an.x>.7?vB.zy:vB.xy;u+=an.y>.7?vec2(0.):vec2(vN.x+vN.z)*3.7;
vec3 k=N3(u*.62+vI.x*3.),k2=N3(u*2.7),k3=N3(u*7.5),g=texture2D(tG,u*1.35).rgb;float ty=vI.z;vec3 pe=diffuseColor.rgb;
// beton brut : lignes de coffrage, bulles, auréoles
vec3 be=mix(vec3(.40,.365,.32),vec3(.56,.52,.455),smoothstep(.28,.72,k.r))*(.80+.26*k2.r+.32*(g.b-.15));float cof=abs(fract(u.y*2.05+.1)-.5);be*=1.-.20*smoothstep(.020,.004,cof)*step(an.y,.5);be=mix(be,be*vec3(.70,.62,.52),smoothstep(.55,.75,N3(vec2(u.x*2.4,u.y*.22)).r)*.55);
vec2 bb=(k2.gb*2.-1.)*.16+(g.rg*2.-1.)*.6;float hau=1.;vec3 dg=vec3(0.);float dgp=0.;
${gravat?'':`if(an.y<.5&&(an.z>.7?abs(vB.z)>3.6:abs(vB.x)>6.3)){vec2 dq=an.z>.7?vec2((vB.x+7.5)/30.+(vB.z>0.?0.:.5),vB.y/32.):vec2((vB.z+7.5)/30.+(vB.x>0.?0.:.5),vB.y/32.+.5);dg=textureLod(tDg,dq,0.).rgb;if(ty>1.5)dg.rg=vec2(0.);else dg.b=0.;if(dg.r+dg.g>.01){vec3 dx=textureLod(tDg,dq+vec2(.0007,0.),0.).rgb,dy=textureLod(tDg,dq+vec2(0.,.0007),0.).rgb;bo=vec2(dg.r+dg.g*1.6-dx.r-dx.g*1.6,dg.r+dg.g*1.6-dy.r-dy.g*1.6)*1.5;dgp=1.;}}vec2 bdg=bo;`}
#ifdef E1
{float ca0=${gravat?'1.':'smoothstep(.06,.015,vAO)'},ly=1.;
#ifdef E5
 if(ca0>.5||dg.g+(k3.r-.5)*.12>.20&&!(ty>1.1&&ty<1.5))ly=3.;else
#endif
 if(ty>1.1&&ty<1.5)ly=2.;vec2 bu=ly>2.5?u*1.15+vI.x*7.:ly>1.5?u*1.03:u*.43+vI.x*3.;vec4 mc=mt(ly,bu),mn=mt(ly+4.,bu);be=mc.rgb*mc.rgb*(ly>2.5?vec3(1.55):ly>1.5?vec3(.92,.84,.78):vec3(1.02))*(.78+.44*k.r);hau=mn.b;bb=-(mn.xy*2.-1.)*(ly>2.5?.95:1.25)+(g.rg*2.-1.)*.18;}
#endif
${gravat?`float pt=smoothstep(.62,.72,vN.z+(k2.r-.5)*.25);vec3 c=mix(vec3(.17,.075,.035),mix(be*1.06,pe*(.72+.45*k.r),pt),vAO);c*=.80;bo=(k3.gb*2.-1.)*.22+(g.rg*2.-1.)*.75;bo*=1.-pt*.6;`
:`float cache=smoothstep(.06,.015,vAO),ext=step(.5,ty)*(1.-cache);vec3 c=be;bo=bb;
if(ty>.5&&ty<1.5){ // enduit use
 float h=mod(vB.y,2.8),bas=smoothstep(.95,.0,vB.y+(k2.r-.5)*.7);
 vec3 en=pe*(.80+.34*k.r)*(.90+.18*k3.r);en=mix(en,en*vec3(.86,.80,.70),smoothstep(.45,.75,N3(u*.23+7.).r)*.6);
#ifdef E1
 vec4 pc=mt(0.,u*.40+.3),pn=mt(4.,u*.78);en*=mix(vec3(1.),pc.rgb*pc.rgb/vec3(.33,.285,.19),.72);
#endif

 float co=N3(vec2(u.x*3.4,u.y*.16+2.)).r*.7+N3(vec2(u.x*9.,u.y*.35)).r*.3,haut=smoothstep(-.1,1.,(vP.y+vH.y)/(2.*vH.y));       // coulures sous les rebords
 en=mix(en,vec3(.235,.185,.135),smoothstep(.50,.72,co)*haut*.62*step(an.y,.5));
 en=mix(en,vec3(.33,.17,.08),smoothstep(.66,.78,co)*smoothstep(.55,1.,haut)*.35*step(an.y,.5));                               // rouille
 float ec=N3(u*.95+vI.x*5.).r+(k3.r-.5)*.30+(k2.r-.5)*.22+bas*.10;ec+=dg.r*.85*(.80+.5*k3.r);float plus=0.;
#ifdef E5
 for(int i=0;i<8;i++){if(imp[i].w<=0.)continue;float di=length(vB-imp[i].xyz)/imp[i].w;plus+=.34*(1.-smoothstep(.55,1.75,di));}ec+=min(plus,.34);
#endif
#ifdef E3
 float al_=an.x>.7?vB.z+4.05:vB.x+6.75,lb=mod(al_,2.7)-1.35,bo3=min(vH.x,vH.z)<.25&&max(vH.x,vH.z)<.25?1.:0.;ec+=.075*bo3*smoothstep(.10,.0,min(vH.x-abs(vP.x)+step(an.x,.5)*0.+an.x*9.,vH.z-abs(vP.z)+an.z*9.));
#endif
 float ecl=smoothstep(.665,.685,ec),bd=smoothstep(.635,.665,ec)-ecl; // enduit eclate
#ifdef E1
 ecl=smoothstep(.672,.680,ec);bd=smoothstep(.655,.672,ec)-ecl;
#endif
 vec3 fd=mix(be*.86,vec3(.44,.25,.17)*(.8+.4*k3.r),smoothstep(.40,.6,k.r)*.7);
#ifdef E1
 fd=be;
#endif
 en*=1.+bd*.16;c=mix(en,fd,ecl);
 
#ifdef E3
 c=mix(c,c*vec3(.50,.50,.42)+vec3(.012,.018,.008),bas*.80);c=mix(c,vec3(.62,.60,.55),smoothstep(.10,.02,abs(vB.y-.62-(k.r-.5)*.5))*smoothstep(.50,.72,k2.r)*.35); // humidité et salpêtre
 if(an.y<.5){float sl=N3(vec2(al_*2.3,floor(vB.y/2.8)*3.7+.5)).r,fi1=N3(vec2(al_*9.,vB.y*.30)).r,ci=exp(-pow((abs(lb)-.90)/.085,2.)),sous=step(h,.9)*smoothstep(0.,.86,h)*smoothstep(-.25,.25,h-.9+sl*1.25+ci*.35);float dr=sous*smoothstep(.34,.66,sl*.55+fi1*.45+ci*.30);c=mix(c,c*vec3(.30,.27,.235),dr*.80);      // coulures sous les appuis
  float bt=step(3.9,vB.z)*step(.5,mod(floor(al_/2.7)+1.,2.)),hr=mod(vB.y+.25,2.8),ro=bt*smoothstep(1.35,2.75,hr+sl*.7)*smoothstep(.42,.70,fi1*.6+sl*.4+.22*exp(-pow((abs(lb)-1.12)/.12,2.)));c=mix(c,vec3(.30,.125,.045)*(.7+.6*k3.r),ro*.62*step(2.8,vB.y+.9));  // rouille des balcons
  c*=1.-.34*smoothstep(2.25,2.62,h+(k2.r-.5)*.3);}
#else
 c=mix(c,vec3(.66,.46,.28)*(.8+.3*g.b),bas*.55);
#endif
bo=(g.rg*2.-1.)*.42+(k3.gb*2.-1.)*.16+(k2.gb*2.-1.)*ecl*.32+(g.rg*2.-1.)*ecl*.5;
#ifdef E1
 bo=mix(-(pn.xy*2.-1.)*.95+(g.rg*2.-1.)*.20,bb,ecl);
#endif
#ifdef E2
 {vec2 l2=an.y>.7?lu.xz:an.x>.7?lu.zy:lu.xy;float ln=max(.25,dot(lu,vN));l2=clamp(l2/ln,-2.5,2.5)*.022;vec2 u2=u+l2;float e2=N3(u2*.95+vI.x*5.).r+(N3(u2*7.5).r-.5)*.30+(ec-(N3(u*.95+vI.x*5.).r+(k3.r-.5)*.30)),d2=smoothstep(.668,.682,e2);c*=1.-.72*ecl*(1.-d2);c*=1.+.55*(1.-ecl)*d2;c*=1.-.22*ecl*smoothstep(.74,.68,ec);
  bo+=-(N3(u*.95+vI.x*5.).gb*2.-1.)*1.9*smoothstep(.650,.674,ec)*(1.-smoothstep(.676,.69,ec));}
#endif
 float fi=abs(N3(u*.42+vI.x*9.).r-.5)+abs(k2.r-.5)*.10;c*=1.-.62*smoothstep(.0075,.002,fi)*smoothstep(.5,.62,k.r+.08);c=mix(c,be,cache);
}else if(ty>1.5){ // tole de balcon peinte, rouillee
 float on=u.x*30.;vec3 pa=pe*(.80+.35*k.r);float ro=smoothstep(.60,.70,N3(u*1.5+vI.x*7.).r+(k3.r-.5)*.35+smoothstep(.12,.0,vH.y-abs(vP.y))*.13);c=mix(pa,mix(vec3(.23,.09,.035),vec3(.42,.19,.075),k3.r),ro);
 c*=1.-.30*smoothstep(.45,.75,N3(vec2(u.x*5.,u.y*.4)).r);bo=vec2(-cos(on)*.42*step(an.y,.5),0.)+(g.rg*2.-1.)*.18*(1.+ro);ru=mix(.46,.95,ro);mtl=.25*(1.-ro);}
#ifdef E5
{float su=0.;for(int i=0;i<8;i++){if(imp[i].w<=0.)continue;vec3 dv=vB-imp[i].xyz;float a=atan(dv.y,dv.x+dv.z),di=length(dv)/imp[i].w,ra=N3(vec2(a*2.6+float(i)*3.,di*.55)).r;su=max(su,(1.-smoothstep(.75,2.55,di+(ra-.5)*1.5+(k2.r-.5)*.4)));}c=mix(c,c*vec3(.085,.078,.075)+vec3(.004),su*.90);ru=mix(ru,1.,su);}
#endif`}
${gravat?'':`if(ty<1.5){float cav=smoothstep(.30,1.05,dg.g+(k3.r-.5)*.30);c=mix(c,c*vec3(.30,.27,.26),cav);bo+=bdg;}else{float tr=smoothstep(.50,.72,dg.b);c=mix(c,vec3(.46,.46,.48),smoothstep(.10,.34,dg.b)*(1.-tr));mtl=mix(mtl,.9,smoothstep(.10,.34,dg.b));c=mix(c,vec3(.010),tr);}`}
// aretes ebrechees et fissures de degats
vec3 e=vH-abs(vP);float b=min(min(max(e.x,e.y),max(e.y,e.z)),max(e.x,e.z));${gravat?'':'{float fr=step(.4,vI.w)*step(vI.w,.8);c=mix(c,be*1.12,smoothstep(.030,.012,b+(k3.r-.5)*.05)*step(.5,ty)*step(ty,1.5)*.8*(1.-fr));c*=1.-fr*.72*smoothstep(.011,.002,b+(k3.r-.5)*.012)*smoothstep(.10,.45,vI.y+(k.r-.5)*.35);c=mix(c,be,fr*smoothstep(.05,.0,b+(k3.r-.5)*.06)*smoothstep(.28,.6,vI.y+(k2.r-.5)*.3)*.75);}'}
float cr=abs(k.r-.5)+abs(k2.r-.5)*.3;c*=1.-.8*smoothstep(.055*vI.y+.001,0.,cr)*step(.02,vI.y);c*=1.-.35*vI.y*k2.r;
diffuseColor.rgb=c;occ=${gravat?'.80':'mix(max(vAO,.03),.82,vI.w)'};`)
  .replace('#include <roughnessmap_fragment>','float roughnessFactor=ru;').replace('#include <metalnessmap_fragment>','float metalnessFactor=mtl;')
  .replace('#include <normal_fragment_maps>','normal=normalize(normal-(normalize(vTx)*bo.x+normalize(vTy)*bo.y)*.85);')
  .replace('#include <aomap_fragment>','reflectedLight.indirectDiffuse*=occ;reflectedLight.indirectSpecular*=occ*occ;')};
 mt.customProgramCacheKey=()=>'mat'+gravat;return mt}

function eclat(k,fer){ // morceau de beton irregulier
  const g=new T.BoxGeometry(1,1,1,2,2,2).toNonIndexed(),p=g.attributes.position,c=[];
  const j=(x,y,z,o)=>{const s=Math.sin(x*12.9+y*78.2+z*37.7+k*9.1+o*3.3)*43758.5;return(s-Math.floor(s)-.5)*.34};
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),b=(Math.abs(x)+Math.abs(y)+Math.abs(z))>1.2?.80:1;p.setXYZ(i,x*b+j(x,y,z,1),y*b+j(x,y,z,2),z*b+j(x,y,z,3));c.push(1,1,1)}
  g.deleteAttribute('uv');g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.computeVertexNormals();if(!fer)return g;
  const L=[g];for(const[x,z,r]of[[.2,.15,.3],[-.22,-.1,-.25]]){const t=new T.CylinderGeometry(.022,.022,1.5,5).toNonIndexed();t.rotateZ(r);t.translate(x,.25,z);t.deleteAttribute('uv');t.setAttribute('color',new T.Float32BufferAttribute(new Array(t.attributes.position.count).fill([.42,.2,.1]).flat(),3));L.push(t)}
  const o=new T.BufferGeometry();for(const n of['position','normal','color']){const A=[];for(const q of L)A.push(...q.attributes[n].array);o.setAttribute(n,new T.Float32BufferAttribute(A,3))}return o}

export class Batiment{
 constructor(R,world,scene,fx,U){Object.assign(this,{R,world,scene,fx});this.tAO=new T.DataTexture(new Uint8Array(24*NP).fill(255),24,NP,T.RedFormat,T.UnsignedByteType);this.tAO.needsUpdate=true;const Ub={tN:U.tN,tG:U.tG,tM:U.tM,lu:U.lu,imp:U.imp,tDg:U.tDg,tAO:{value:this.tAO}};this.U=U;
  this.fixe=world.createRigidBody(R.RigidBodyDesc.fixed());
  const mb=new T.InstancedMesh(new T.BoxGeometry(1,1,1),matiere(Ub,false),NP);mb.castShadow=mb.receiveShadow=true;mb.frustumCulled=false;scene.add(mb);this.mb=mb;
  this.info=new T.InstancedBufferAttribute(new Float32Array(NP*4),4);mb.geometry.setAttribute('aInfo',this.info);this.or=new T.InstancedBufferAttribute(new Float32Array(NP*3),3);mb.geometry.setAttribute('aOr',this.or);
  // éléments tranchés en biais : mêmes attributs que l'immeuble, plus les plans de coupe ; rien à dessiner tant qu'il n'y en a pas
  this.uTl={value:0};{const g=mb.geometry.clone();g.setAttribute('aInfo',this.info);g.setAttribute('aOr',this.or);this.c1=new T.InstancedBufferAttribute(new Float32Array(NP*4).fill(99),4);this.c2=new T.InstancedBufferAttribute(new Float32Array(NP*4).fill(99),4);this.ct=new T.InstancedBufferAttribute(new Float32Array(NP),1);g.setAttribute('aC1',this.c1);g.setAttribute('aC2',this.c2);g.setAttribute('aCt',this.ct);const mx=this.mx=new T.InstancedMesh(g,matiereCoupee(matiere(Ub,false),this.uTl),NP);mx.customDepthMaterial=ombreCoupee();mx.castShadow=mx.receiveShadow=true;mx.frustumCulled=false;mx.visible=false;scene.add(mx);this.nx=0}
  const mv=new T.InstancedMesh(new T.BoxGeometry(1,1,1),vitrage(U),120);mv.geometry.setAttribute('aG',new T.InstancedBufferAttribute(new Float32Array(120).map((_,i)=>Math.abs(Math.sin(i*12.99+3)*437.5)%1),1));this.aV=[0,1].map(k=>{const a=new T.InstancedBufferAttribute(new Float32Array(480),4);a.setUsage(T.DynamicDrawUsage);mv.geometry.setAttribute('aV'+k,a);return a});this.ecv=new Eclatement(scene,U);mv.receiveShadow=true;mv.frustumCulled=false;scene.add(mv);this.mv=mv;
  const mc=matiere(Ub,true);this.gm=[];this.ginfo=[];for(let k=0;k<3;k++){const g=eclat(k,k===2),n=new T.InstancedMesh(g,mc,CAPC),a=new T.InstancedBufferAttribute(new Float32Array(CAPC*4),4);g.setAttribute('aInfo',a);for(let i=0;i<CAPC;i++)a.setXYZW(i,Math.random(),.2,0,1);n.castShadow=n.receiveShadow=true;n.frustumCulled=false;n.count=0;scene.add(n);this.gm.push(n)}
  // gravats figés : même aspect, plus aucun calcul
  this.gf=[];this.fig=[];for(let k=0;k<3;k++){const g=this.gm[k].geometry.clone(),n=new T.InstancedMesh(g,mc,MAXF),a=new T.InstancedBufferAttribute(new Float32Array(MAXF*4),4);g.setAttribute('aInfo',a);for(let i=0;i<MAXF;i++)a.setXYZW(i,Math.random(),.2,0,1);n.castShadow=n.receiveShadow=true;n.frustumCulled=false;n.count=0;n.setColorAt(0,col.set(0xffffff));n.nx=0;n.P=[];scene.add(n);this.gf.push(n)}
  // ferraille : bouquets de fers tordus qui restent accroches aux pieces voisines
  {const P=[],N=[],I=[];for(let f=0;f<5;f++){const x0=(f%3-1)*.10+(f>2?.05:0),z0=(f>2?.07:-.05),L=.45+.13*(f*7%4),bx=(f*37%7-3)*.045,bz=(f*53%7-3)*.045,b=P.length/3;for(let i=0;i<=5;i++){const t=i/5;for(let j=0;j<5;j++){const a=j*1.2566;P.push(x0+bx*t*t*2.2+Math.cos(a)*.011,L*t-.05,z0+bz*t*t*2.2+Math.sin(a)*.011);N.push(Math.cos(a),0,Math.sin(a));if(i<5){const q=b+i*5+j,r=b+i*5+(j+1)%5;I.push(q,q+5,r,r,q+5,r+5)}}}}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setIndex(I);this.mfe=new T.InstancedMesh(g,new T.MeshStandardMaterial({color:0x6a3a20,roughness:.8,metalness:.35}),NFE);this.mfe.castShadow=true;this.mfe.frustumCulled=false;scene.add(this.mfe);this.fers=[]}
  this.mde=[];for(let k=0;k<2;k++){const g=eclat(k+5,false),n=new T.InstancedMesh(g,mc,ND),a=new T.InstancedBufferAttribute(new Float32Array(ND*4),4);g.setAttribute('aInfo',a);for(let i=0;i<ND;i++)a.setXYZW(i,Math.random(),.35,0,1);n.castShadow=n.receiveShadow=true;n.frustumCulled=false;n.count=0;n.nx=0;n.P=[];n.setColorAt(0,col.set(0xffffff));scene.add(n);this.mde.push(n)}
  this.mc=mc;this.vol=new Volumes(scene,this);this.tombe=[];this.byCol=new Map();this.pcs=[];this.cl=new Set();this.ch=[];this.construire()}
 // change les étapes actives de la façade
 etapes(){const d=defs();for(const o of[this.mb.material,this.mx.material,this.mc,this.mv.material]){const s=o.defines.STANDARD;o.defines={...d};if(s!==undefined)o.defines.STANDARD=s;o.needsUpdate=true}this.vol.regle()}
 // suie et enduit arraché ; lumières coupées près du choc
 marque(c,R){const I=this.U.imp.value;I[this.nim++%8].set(c.x,c.y,c.z,R);}
 veille(dt){this.ecv.maj(dt)}

 construire(){const {world}=this;
  for(const c of this.cl)world.removeRigidBody(c.b);for(const c of this.ch)world.removeRigidBody(c.b);for(const p of this.pcs)if(p.col&&p.st===0)world.removeCollider(p.col,false);
  for(const n of this.gf){n.count=0;n.nx=0;for(const f of n.P)if(f&&f.b)world.removeRigidBody(f.b);n.P=[]}
  this.byCol.clear();this.pcs=[];this.posees=[];this.nx=0;this.mx.visible=false;m.makeScale(0,0,0);for(let i=0;i<NP;i++)this.mx.setMatrixAt(i,m);this.cl.clear();this.ch=[];this.chutes=[];this.kg=this.kd=this.ronde=0;this.glass=[];this.tStress=0;this.actif=0;m.makeScale(0,0,0);for(let i=0;i<NFE;i++)this.mfe.setMatrixAt(i,m);this.mfe.instanceMatrix.needsUpdate=true;this.fers=[];this.nf=0;this.nv=0;for(const n of this.mde){n.count=n.nx=0;n.P=[]}if(this.ao0){this.tAO.image.data.set(this.ao0);this.tAO.needsUpdate=true}
  const X=NX*B/2,Z=NZ*B/2,add=(t,x,y,z,hx,hy,hz,c,str,s,o={})=>{const p={id:this.pcs.length,t,p:new T.Vector3(x,y,z),h:new T.Vector3(hx,hy,hz),c,str,s,hp:1,st:0,nb:new Set(),m:8*hx*hy*hz*DENS*(o.creux||1),...o};this.pcs.push(p);return p};
  const cx=i=>i===0?-X+C:i===NX?X-C:-X+i*B,cz=j=>j===0?-Z+C:j===NZ?Z-C:-Z+j*B,hc=(H-EP)/2;
  for(let s=0;s<NS;s++){const y=s*H,cl=s===0?BANDE:PEINT[0];
   for(let i=0;i<=NX;i++)for(let j=0;j<=NZ;j++)add('pot',cx(i),y+hc,cz(j),C,hc,C,(i%NX&&j%NZ)?BETON:s===0?BANDE:PEINT[1],1.3,s,{k:1});
   for(let i=0;i<NX;i++)for(let j=0;j<NZ;j++)add('dal',-X+(i+.5)*B,y+H-EP/2,-Z+(j+.5)*B,B/2,EP/2,B/2,BETON,1.5,s);
   const baie=(x,z,l,ax,door,balc)=>{const hx=ax?.09:l/2,hz=ax?l/2:.09,t=x+z;
     if(!door)add('all',x,y+.45,z,hx,.45,hz,cl,.8,s);
     add('lin',x,y+H-EP-.2,z,hx,.2,hz,s===0?BANDE:PEINT[2],.7,s);
     if(!door){const g=add('vit',x,y+(.9+H-EP-.4)/2,z,ax?.015:l/2-.03,(H-EP-.4-.9)/2,ax?l/2-.03:.015,0,.1,s,{nog:1});this.glass.push(g)}};
   for(let i=0;i<NX;i++){const a=cx(i)+C,b=cx(i+1)-C,x=(a+b)/2,l=b-a;baie(x,Z-.12,l,0,s===0&&i===2);baie(x,-Z+.12,l,0,s===0&&i===1)}
   for(let j=0;j<NZ;j++){const a=cz(j)+C,b=cz(j+1)-C,z=(a+b)/2,l=b-a;baie(X-.12,z,l,1);baie(-X+.12,z,l,1)}
   // refends interieurs
   for(const i of[1,4]){const x=cx(i),a=cz(1)+C,b=cz(2)-C;add('ref',x,y+hc,(a+b)/2,.08,hc,(b-a)/2,BETON,1.1,s,{k:1.5})}
   if(s>0)for(const i of[0,2,4]){const x=-X+(i+.5)*B;add('bal',x,y-EP/2,Z+.55,B/2-.12,EP/2,.55,PEINT[1],1,s-1);add('gar',x,y+.45,Z+1.04,B/2-.12,.45,.05,TURQ,.5,s,{creux:.5})}}
  const yt=NS*H;for(let i=0;i<NX;i++)for(const z of[-Z+.1,Z-.1])add('acr',-X+(i+.5)*B,yt+.35,z,B/2,.35,.1,PEINT[2],.7,NS);
  for(let j=0;j<NZ;j++)for(const x of[-X+.1,X-.1])add('acr',x,yt+.35,-Z+(j+.5)*B,.1,.35,B/2-(j===1?0:.1),PEINT[2],.7,NS);
  add('edi',-B,yt+1.1,0,1.2,1.1,1.1,PEINT[1],1,NS,{creux:.3});add('cit',B*1.2,yt+.9,.2,.9,.9,.9,0x8fa7a6,.7,NS,{creux:.5});
  for(const[x,z]of[[B*2,-2.2],[.4,-2.4],[-B*2,2.2]])add('cli',x,yt+.35,z,.45,.35,.35,0xd8d8d0,.5,NS,{creux:.4});
  // liaisons
  const P=this.pcs,d=['x','y','z'];for(let i=0;i<P.length;i++)for(let j=i+1;j<P.length;j++){const a=P[i],b=P[j];let ok=1,w=0;for(const k of d){const o=Math.min(a.p[k]+a.h[k],b.p[k]+b.h[k])-Math.max(a.p[k]-a.h[k],b.p[k]-b.h[k]);if(o<-.045){ok=0;break}if(o>(a.nog||b.nog?.02:.05))w++}if(ok&&w>=2){a.nb.add(b);b.nb.add(a)}}
  this.mtot=0;for(const p of P){this.mtot+=p.nog?0:p.m;p.seed=Math.random();this.collider(p,this.fixe,p.p)}
  // capacite de chaque porteur, d'apres la charge initiale de son etage
  for(let s=0;s<NS;s++){const E=this.etage(s);const moy=E.W/E.K;for(const p of E.sup)p.cap=moy*p.k*2.45*(.9+Math.random()*.2)}
  this.lib=[];let i=0;for(const p of P){if(p.nog)continue;p.i=i++;this.info.setXYZW(p.i,p.seed,0,p.t==='gar'||p.t==='cli'?2:p.t==='dal'||p.t==='ref'||p.c===BETON?0:p.t==='all'||p.t==='acr'||p.t==='lin'?1.25:1,0);this.or.setXYZ(p.i,p.p.x,p.p.y,p.p.z);this.mb.setColorAt(p.i,col.setHex(p.c));this.poser(p)}
  this.mb.count=this.ni=i;this.glass.forEach((p,k)=>{p.i=k;this.poser(p)});this.mv.count=this.glass.length;this.info.needsUpdate=this.or.needsUpdate=true;this.mb.instanceColor.needsUpdate=true;this.nim=0;for(const x of this.U.imp.value)x.set(0,0,0,0);for(const a of this.aV){a.array.fill(0);a.needsUpdate=true}for(const g of this.glass)g.pan=[0,0];this.ecv.vide();this.vol.pose(P);if(!this.aoFait){this.aoFait=true;this.occlusion()}}

 // ombre des recoins : pour chaque coin de face, part du ciel visible (calcule une fois, au chargement)
 occlusion(){const {world,R}=this,dt=world.timestep;world.timestep=1e-5;world.step();world.timestep=dt;const G=this.mb.geometry.attributes,D=this.tAO.image.data,NR=12,MX=3.4,o={x:0,y:0,z:0},d={x:0,y:0,z:0},ray=new R.Ray(o,d),dirs=[];for(let i=0;i<NR;i++){const y=1-(i+.5)/NR*1.0,r=Math.sqrt(1-y*y),a=i*2.39996;dirs.push([Math.cos(a)*r,y*.9+.1,Math.sin(a)*r])}
  const n=v,c=v2,in_=x=>{for(const p of this.vois)if(!p.nog&&p!==this.cur&&Math.abs(x.x-p.p.x)<p.h.x+.012&&Math.abs(x.y-p.p.y)<p.h.y+.012&&Math.abs(x.z-p.p.z)<p.h.z+.012)return true;return false};
  for(const p of this.pcs){if(p.nog)continue;this.cur=p;this.vois=p.nb;for(let k=0;k<24;k++){n.set(G.normal.getX(k),G.normal.getY(k),G.normal.getZ(k));c.set(G.position.getX(k)*2,G.position.getY(k)*2,G.position.getZ(k)*2);for(const x of['x','y','z']){const m=Math.min(.16,p.h[x]*.35);c[x]=p.p[x]+(n[x]?n[x]*(p.h[x]+.02):c[x]*(p.h[x]-m))}
    let A=0;if(!in_(c)){for(const e of dirs){const X=Math.abs(n.x),Y=Math.abs(n.y);if(Y>.5){d.x=e[0];d.y=e[1]*n.y;d.z=e[2]}else if(X>.5){d.x=e[1]*n.x;d.y=e[0];d.z=e[2]}else{d.x=e[0];d.y=e[2];d.z=e[1]*n.z}o.x=c.x;o.y=c.y;o.z=c.z;ray.origin=o;ray.dir=d;const h=world.castRay(ray,MX,true,undefined,undefined,p.col,undefined,x=>this.byCol.has(x.handle));const t=h?h.timeOfImpact/MX:1;A+=t*t*.35+t*.65}A=Math.max(.07,Math.pow(A/NR,1.5)*(n.y<-.5?.42:1))}D[p.i*24+k]=Math.round(A*255)}}
  this.tAO.needsUpdate=true;this.ao0=D.slice()}
 fer(p,c,Q){let n=0;for(const b of p.nb){if(b.nog||b.st===2||n>1||!/pot|dal|ref|lin/.test(b.t))continue;n++;const i=this.nf++%NFE,old=this.fers[i];if(old&&old.b.fer)old.b.fer.delete(old);const bq=b.cl?b.cl.q:new T.Quaternion(),l=c.clone().sub(this.pos(b,new T.Vector3())).applyQuaternion(bq.clone().invert()),a=new T.Vector3(Math.max(-b.h.x,Math.min(b.h.x,l.x)),Math.max(-b.h.y,Math.min(b.h.y,l.y)),Math.max(-b.h.z,Math.min(b.h.z,l.z))),dir=l.clone().sub(a);let k='x';for(const x of['y','z'])if(Math.abs(dir[x])/p.h[x]>Math.abs(dir[k])/p.h[k])k=x;const ax=new T.Vector3();ax[k]=Math.sign(dir[k])||1;ax.x+=(Math.random()-.5)*.35;ax.y+=(Math.random()-.5)*.35;ax.z+=(Math.random()-.5)*.35;
   const f={b,i,p:a,q:new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),ax.normalize()).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Math.random()*6)),s:.75+Math.random()*.6};this.fers[i]=f;(b.fer??=new Set()).add(f);this.poserFer(f)}}
 poserFer(f){const b=f.b;if(b.st===2){m.makeScale(0,0,0);if(f.chute&&FACADE.volumes){f.chute=0;this.tombe.push(f);return}}else{const Q=b.cl?b.cl.q:q.identity();this.pos(b,v);v2.copy(f.p).applyQuaternion(Q).add(v);m.compose(v2,q2.copy(Q).multiply(f.q),f.v?v.copy(f.v):v.setScalar(f.s))}const M=f.M||this.mfe;M.setMatrixAt(f.i,m);M.instanceMatrix.needsUpdate=true}


 collider(p,b,l){if(p.nog)return;const R=this.R;let D=p.cp&&R.ColliderDesc.convexHull(new Float32Array(sommets(p.h,p.cp).flat()));const biais=!!D;D=(D||R.ColliderDesc.cuboid(p.h.x-.008,p.h.y-.008,p.h.z-.008)).setTranslation(l.x,l.y,l.z).setDensity(DENS*(p.creux||1)).setFriction(.75).setRestitution(.02).setActiveEvents(R.ActiveEvents.CONTACT_FORCE_EVENTS).setContactForceEventThreshold(350);if(biais)D.setFriction(.04).setFrictionCombineRule(R.CoefficientCombineRule.Min);
  p.col=this.world.createCollider(D,b);this.byCol.set(p.col.handle,p)}
 poser(p){if(p.cp&&!p.nog){if(p.st===2)m.makeScale(0,0,0);else m.compose(this.pos(p,v),p.cl?p.cl.q:q.identity(),v2.copy(p.h).multiplyScalar(2));this.mx.setMatrixAt(p.i,m);this.mx.instanceMatrix.needsUpdate=true;m.makeScale(0,0,0);this.mb.setMatrixAt(p.i,m);this.mb.instanceMatrix.needsUpdate=true;if(p.fer)for(const f of p.fer)this.poserFer(f);return}const M=p.nog?this.mv:this.mb;if(p.st===2)m.makeScale(0,0,0);else m.compose(this.pos(p,v),p.cl?p.cl.q:q.identity(),v2.copy(p.h).multiplyScalar(2));M.setMatrixAt(p.i,m);M.instanceMatrix.needsUpdate=true;if(p.fer)for(const f of p.fer)this.poserFer(f)}
 pos(p,o){return p.cl?o.copy(p.lp).applyQuaternion(p.cl.q).add(p.cl.p):o.copy(p.p)}
 vit(p,o){if(!p.cl||!p.cl.b)return o.set(0,0,0);const c=p.cl,l=c.b.linvel(),w=c.b.angvel();return o.set(w.x,w.y,w.z).cross(v2.copy(p.lp).applyQuaternion(c.q)).add(v.set(l.x,l.y,l.z))}

 // ---- structure
 etage(s){let W=0,ex=0,ez=0;for(const p of this.pcs)if(p.st===0&&!p.nog&&(p.s>s||(p.s===s&&p.t==='dal'))){W+=p.m;ex+=p.m*p.p.x;ez+=p.m*p.p.z}
  const sup=this.pcs.filter(p=>p.k&&p.st===0&&p.s===s);let K=0,x=0,z=0;for(const p of sup){const k=p.k*Math.max(p.hp,.15);K+=k;x+=k*p.p.x;z+=k*p.p.z}
  x/=K||1;z/=K||1;let ix=.5,iz=.5;for(const p of sup){const k=p.k*Math.max(p.hp,.15);ix+=k*(p.p.x-x)**2;iz+=k*(p.p.z-z)**2}
  return{W,ex:W?ex/W-x:0,ez:W?ez/W-z:0,K,x,z,ix,iz,sup}}
 stress(){ // 1) pieces sans appui  2) porteurs surcharges
  const P=this.pcs,cost=new Map(),Q=[];for(const p of P)if(p.st===0&&p.p.y-p.h.y<.04){cost.set(p,0);Q.push(p)}
  for(let i=0;i<Q.length;i++){const a=Q[i],ca=cost.get(a);for(const b of a.nb){if(b.st)continue;const oy=Math.min(a.p.y+a.h.y,b.p.y+b.h.y)-Math.max(a.p.y-a.h.y,b.p.y-b.h.y),L=(a.par||b.par)?Math.hypot(a.p.x-b.p.x,a.p.z-b.p.z)*.36:1,c=ca+(oy>.06?L:b.p.y>a.p.y?0:(b.par?.35+Math.abs(a.p.y-b.p.y)*.3:1.6));if(c<=1.61&&!(cost.get(b)<=c)){cost.set(b,c);Q.push(b)}}}
  const tomb=P.filter(p=>p.st===0&&!cost.has(p));if(tomb.length)this.liberer(tomb);
  let bouge=tomb.length>0;
  for(let s=0;s<NS;s++){const E=this.etage(s);if(!E.W||!E.sup.length)continue;let cap=0,sur=[];
   for(const p of E.sup){const k=p.k*Math.max(p.hp,.15),c=p.cap*p.hp,f=E.W*k*(1/E.K+(p.p.x-E.x)*E.ex/E.ix+(p.p.z-E.z)*E.ez/E.iz)*1;cap+=c;p.r=f/Math.max(c,.01);if(p.r>1)sur.push(p);else if(p.r>.72&&Math.random()<.12)this.fissure(p)}
   if(!sur.length)continue;bouge=true;
   if(E.W>cap*.98||sur.length>E.sup.length*.62){ // l'etage lache : tout le dessus tombe d'un bloc
    const haut=P.filter(p=>p.st===0&&(p.s>s||(p.s===s&&(p.t==='dal'||p.t==='lin'||p.t==='bal'))));this.fx.craque(E.x,s*H+1.4,E.z,1);for(const p of sur)this.casser(p,1);this.liberer(haut.filter(p=>p.st===0));break}
   sur.sort((a,b)=>b.r-a.r);for(const p of sur.slice(0,2)){this.fx.craque(p.p.x,p.p.y,p.p.z,.4);this.casser(p,1.1)}}
  return bouge}
 fissure(p){if(p.nog)return;p.hp=Math.max(.35,p.hp-.05);this.degat(p);const y=p.p.y+(Math.random()-.5)*p.h.y;this.fx.poussiere(p.p.x,y,p.p.z,.5,2,.4)}
 degat(p){if(!p.nog){this.info.setY(p.i,1-p.hp);this.info.needsUpdate=true}}

 // ---- passage en dynamique
 composantes(S){const vu=new Set(),L=[];for(const a of S){if(vu.has(a))continue;const c=[a];vu.add(a);for(let i=0;i<c.length;i++)for(const b of c[i].nb)if(S.has(b)&&!vu.has(b)){vu.add(b);c.push(b)}L.push(c)}return L}
 couper(p,S){for(const b of p.nb)if(!S.has(b)){p.nb.delete(b);b.nb.delete(p)}}
 liberer(L){if(L.length>40)this.ecv.lacher(Math.min(...L.map(p=>p.p.y)));if(this.fx.pous)this.fx.pous.air.sale=true;const S=new Set(L);for(const p of L)this.couper(p,S);for(const c of this.composantes(S)){if(c.every(p=>p.nog)){for(const p of c)this.vitre(p);continue}
   for(const p of c)if(p.col){this.byCol.delete(p.col.handle);this.world.removeCollider(p.col,false);p.col=null}
   this.corps(c,null)}this.actif=6}
 corps(c,src){ // cree un corps rigide compose avec les pieces c ; src = bloc d'origine
  const o=new T.Vector3(),R=this.R;let M=0;const L=c.map(p=>{const l=(src?p.lp:p.p).clone(),k=p.nog?.001:p.m;o.addScaledVector(l,k);M+=k;return l});o.divideScalar(M);
  const D=R.RigidBodyDesc.dynamic().setAngularDamping(.12).setLinearDamping(.02),k={pcs:new Set(c),q:new T.Quaternion(),p:new T.Vector3(),M,dirty:false,cd:0,neuf:true};
  if(src){k.q.copy(src.q);k.p.copy(o).applyQuaternion(src.q);const l=src.b.linvel(),w=src.b.angvel(),r=new T.Vector3(w.x,w.y,w.z).cross(k.p);D.setLinvel(l.x+r.x,l.y+r.y,l.z+r.z).setAngvel({x:w.x,y:w.y,z:w.z});k.p.add(src.p)}else{k.p.copy(o)}
  D.setTranslation(k.p.x,k.p.y,k.p.z).setRotation({x:k.q.x,y:k.q.y,z:k.q.z,w:k.q.w});k.b=this.world.createRigidBody(D);
  c.forEach((p,i)=>{if(p.col){this.byCol.delete(p.col.handle);this.world.removeCollider(p.col,false);p.col=null}p.st=1;p.cl=k;p.lp=L[i].sub(o);if(!p.nog){this.info.setW(p.i,1);this.info.needsUpdate=true}this.collider(p,k.b,p.lp)});this.cl.add(k);return k}
 detacher(p){ // sort une piece de son bloc
  if(p.st===2)return;if(p.st===0){this.liberer([p]);return}
  const k=p.cl;if(k.pcs.size===1)return;for(const b of p.nb)b.nb.delete(p);p.nb.clear();k.pcs.delete(p);this.corps([p],k);k.dirty=true;this.sales=true}
 // masse, surface de fracture, épaisseur et couleur de ce qui est pulvérisé par l'explosion en cours
 compte(p){const B=this.bris;if(!B||p.nog)return;const h=[p.h.x,p.h.y,p.h.z].sort((a,b)=>b-a);B.m+=p.m;B.s+=4*h[0]*h[1]+4*(h[0]+h[1])*h[2];B.e=Math.max(B.e,2*h[2]);col.setHex(p.c);B.c.r+=col.r*p.m;B.c.g+=col.g*p.m;B.c.b+=col.b*p.m}
 retirer(p){if(this.fx.pous)this.fx.pous.air.sale=true;for(const b of p.nb){b.nb.delete(p);if(b.nog&&b.st!==2)this.vitre(b)}p.nb.clear();if(p.col){this.byCol.delete(p.col.handle);this.world.removeCollider(p.col,true);p.col=null}
  if(p.cl){p.cl.pcs.delete(p);if(!p.cl.pcs.size){this.world.removeRigidBody(p.cl.b);this.cl.delete(p.cl)}else{p.cl.dirty=true;this.sales=true}}p.st=2;this.poser(p);if(!p.nog){this.lib.push(p.i);p.i=NP-1}this.actif=6}
 axes(g){return g.h.x>g.h.z?['x','z']:['z','x']}
 vantail(g,q){return q[this.axes(g)[0]]>=g.p[this.axes(g)[0]]?1:0}
 chocVitre(g,q,r,d){if(g.st!==0)return 0;const k=this.vantail(g,q),[u]=this.axes(g);if(g.pan[k]===2)return 0;const t=performance.now();
  if(g.pan[k]===0){const a=this.aV[k],mi=.03+r*.5,x=Math.max(k?mi:-g.h[u]+mi,Math.min(k?g.h[u]-mi:-mi,q[u]-g.p[u])),y=Math.max(-g.h.y+mi,Math.min(g.h.y-mi,q.y-g.p.y));a.setXYZW(g.i,x,y,r,Math.random()*6.283);a.needsUpdate=true;g.pan[k]=1;g.tp=t;this.fx.son.fele?.(q.distanceTo(this.fx.cam));return 1}
  if(t-(g.tp||0)<110)return 1;this.chute(g,k,d);this.fx.son.verre(q.distanceTo(this.fx.cam)*.6);return 2}
 // le vantail cède : les éclats préparés dans Blender tombent, animés par la carte graphique
 chute(g,k,d){const a=this.aV[k],[u,n]=this.axes(g);if(g.pan[k]===0)a.setXYZW(g.i,(k?.5:-.5)*g.h[u]*(.7+Math.random()*.6),(Math.random()-.5)*g.h.y,.01,Math.random()*6.283);
  const s=d&&Math.abs(d[n])>.02?Math.sign(d[n]):-Math.sign(g.p[n])||1;this.ecv.lance(g,k,u,s,a.getX(g.i),a.getY(g.i),a.getZ(g.i),a.getW(g.i));a.setZ(g.i,2);a.needsUpdate=true;g.pan[k]=2;if(this.fx.pous)this.fx.pous.air.sale=true}
 vitre(p){if(p.st===2)return;const plein=!p.pan||p.pan[0]<2||p.pan[1]<2;if(p.st===0&&p.pan)for(const k of[0,1])if(p.pan[k]<2)this.chute(p,k,null);if(this.fx.pous)this.fx.pous.air.sale=true;const c=this.pos(p,new T.Vector3());if(plein)this.fx.verre(c,p.h);for(const b of p.nb)b.nb.delete(p);p.nb.clear();if(p.cl){p.cl.pcs.delete(p);if(!p.cl.pcs.size){this.world.removeRigidBody(p.cl.b);this.cl.delete(p.cl)}}p.st=2;this.poser(p)}
 casser(p,vmax=.9,src=null,imp=0){ // reduit une piece en gravats
  if(p.st===2)return;if(p.nog)return this.vitre(p);
  if(p.t==='gar'&&p.st===0&&Math.random()<.6){p.hp=.3;this.degat(p);this.detacher(p);return}
  const c=this.pos(p,new T.Vector3()),Q=p.cl?p.cl.q.clone():new T.Quaternion(),V=this.vit(p,new T.Vector3()).clone(),h=p.cp?p.h.clone().multiplyScalar(Math.cbrt(p.fr||.5)):p.h;
  const n=k=>Math.max(1,Math.min(3,Math.round(h[k]*2/.85)));let a=n('x'),b=n('y'),d=n('z');if(this.nact>200||this.cl.size>150){a=Math.min(a,2);b=Math.min(b,2);d=Math.min(d,2)}
  if(p.t!=='gar')this.fer(p,c,Q);this.retirer(p);const l=new T.Vector3();
  const cp=n=>{const o=[0];for(let i=1;i<n;i++)o.push((i+(Math.random()-.5)*.62)/n);o.push(1);return o},ca=cp(a),cb=cp(b),cd=cp(d);for(let i=0;i<a;i++)for(let j=0;j<b;j++)for(let k=0;k<d;k++){const e={x:h.x*(ca[i+1]-ca[i]),y:h.y*(cb[j+1]-cb[j]),z:h.z*(cd[k+1]-cd[k])};l.set(ca[i]+ca[i+1]-1,cb[j]+cb[j+1]-1,cd[k]+cd[k+1]-1).multiply(h).applyQuaternion(Q).add(c);
   const w=V.clone().add(v.set(Math.random()-.5,Math.random()-.3,Math.random()-.5).multiplyScalar(vmax));if(src){const D=this.sens(v,l,src);w.addScaledVector(v,imp*Math.max(.12,1-D/((this.rX||2)*1.5))*(.55+Math.random()*.6))}
   if(p.t!=='gar')this.gravat(l,Q,e,w,p.c)}
  if(src)this.compte(p);else if(this.fx.pous)this.fx.pous.rupture(c.x,c.y,c.z,Math.max(h.x,h.z)*.8+.2,p.m,p.c);this.fx.ecl?this.fx.ecl.piece(c,h,p.t,p.c,src,imp):this.fx.petits(c,h,p.c,5,src,imp)}
 gravat(l,Q,e,w,c){if(this.ch.length>=QUAL.gravats){let k=this.ch.findIndex(x=>x.b.isSleeping());if(k<0){k=0;let b=1e9;for(let i=0;i<this.ch.length;i++){const l=this.ch[i].b.linvel(),s=Math.abs(l.x)+Math.abs(l.y)+Math.abs(l.z)+(this.ch[i].b.translation().y>1.2?5:0);if(s<b){b=s;k=i}}}this.figer(k)}
  const R=this.R,b=this.world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(l.x,l.y,l.z).setRotation({x:Q.x,y:Q.y,z:Q.z,w:Q.w}).setLinvel(w.x,w.y,w.z).setAngvel({x:(Math.random()-.5)*3,y:(Math.random()-.5)*3,z:(Math.random()-.5)*3}).setAngularDamping(.4)),r=.82;
  this.world.createCollider(R.ColliderDesc.cuboid(Math.max(e.x*r,.05),Math.max(e.y*r,.05),Math.max(e.z*r,.05)).setDensity(DENS).setFriction(.85).setRestitution(.05),b);
  this.ch.push({b,s:new T.Vector3(e.x*2.1,e.y*2.1,e.z*2.1),k:Math.random()<.22?2:Math.random()<.5?0:1,c:new T.Color(c),a:0})}

 // un gravat devient un simple decor ; les gros gardent un obstacle fixe (gratuit), les petits rien
 figer(k){const c=this.ch[k],t=c.b.translation(),r=c.b.rotation(),n=this.gf[c.k],i=n.nx++%MAXF,old=n.P[i];if(old&&old.b)this.world.removeRigidBody(old.b);const f={x:t.x,y:t.y,z:t.z,c:c.c.getHex(),b:null,s:c.s,q:new T.Quaternion(r.x,r.y,r.z,r.w),n,i},vole=!c.b.isSleeping(),l=c.b.linvel(),gros=!vole&&Math.max(c.s.x,c.s.y,c.s.z)>.55;
  m.compose(v.set(t.x,t.y,t.z),q.set(r.x,r.y,r.z,r.w),c.s);n.setMatrixAt(i,m);n.setColorAt(i,c.c);n.count=Math.max(n.count,i+1);n.instanceMatrix.needsUpdate=n.instanceColor.needsUpdate=true;n.P[i]=f;
  if(gros)this.ancrer(f);if(vole){f.v=[l.x,l.y,l.z];this.chutes.push(f)}
  this.world.removeRigidBody(c.b);this.ch.splice(k,1)}
 ancrer(f){const R=this.R;f.b=this.world.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(f.x,f.y,f.z).setRotation(f.q));f.b.userData=f;this.world.createCollider(R.ColliderDesc.cuboid(f.s.x*.40,f.s.y*.40,f.s.z*.40).setFriction(.85),f.b)}
 // y a-t-il quelque chose sous cet objet ? (un gravat figé plus haut que lui ne compte pas)
 porte(t,r,hx,hy,hz,b){let ok=false;this.world.intersectionsWithShape({x:t.x,y:t.y-.07,z:t.z},r,new this.R.Cuboid(hx,hy,hz),()=>{ok=true;return false},undefined,undefined,undefined,b||undefined,c=>{const g=c.parent()?.userData;return!(g&&g.y>=t.y)});return ok||t.y<.12}
 // ce qui est figé en hauteur est recontrôlé à tour de rôle : sans appui, ça retombe
 soutien(dt){if(this.actif>0||this.nact>0)this.ronde=this.gf.reduce((a,n)=>a+n.nx,0)+200;if(this.ronde>0){for(let k=0;k<18;k++){this.ronde--;const n=this.gf[this.kg%3],i=(this.kg/3|0)%Math.max(1,Math.min(MAXF,Math.max(...this.gf.map(g=>g.nx))));this.kg++;const f=n.P[i];if(!f||f.v||f.y<.3)continue;if(!this.porte(f,f.q,f.s.x*.46,f.s.y*.46,f.s.z*.46,f.b)){if(f.b){this.world.removeRigidBody(f.b);f.b=null}f.v=[0,0,0];this.chutes.push(f)}}
   for(let k=0;k<5&&this.vol.liste?.length;k++)this.tient(this.vol.liste[this.kd++%this.vol.liste.length]);this.fusil?.controle()}
  for(let j=this.chutes.length;j--;){const f=this.chutes[j],ote=()=>{this.chutes[j]=this.chutes[this.chutes.length-1];this.chutes.pop()};if(f.n.P[f.i]!==f){ote();continue}f.v[1]-=9.81*dt;const e=m.makeRotationFromQuaternion(f.q).elements,h=(Math.abs(e[1])*f.s.x+Math.abs(e[5])*f.s.y+Math.abs(e[9])*f.s.z)*.42,d=Math.max(0,-f.v[1]*dt);
   const c=f.v[1]<0&&this.world.castRay(new this.R.Ray({x:f.x,y:f.y,z:f.z},{x:0,y:-1,z:0}),h+d+.02,true);f.x+=f.v[0]*dt;f.z+=f.v[2]*dt;if(c){f.y=f.y-c.timeOfImpact+h;f.v=null;ote();if(Math.max(f.s.x,f.s.y,f.s.z)>.55)this.ancrer(f)}else{f.y+=f.v[1]*dt;f.q.premultiply(q2.setFromAxisAngle(v.set(.6,.1,.79),dt*2.2));if(f.y<-12){f.n.P[f.i]=null;ote();m.makeScale(0,0,0);f.n.setMatrixAt(f.i,m);f.n.instanceMatrix.needsUpdate=true;continue}}
   f.n.setMatrixAt(f.i,m.compose(v.set(f.x,f.y,f.z),f.q,f.s));f.n.instanceMatrix.needsUpdate=true}}
 // gouttière, câble, climatiseur... : tombe si le mur n'est plus derrière ses points d'attache
 appuis(f){const b=f.b,k=b.cl,o=k?b.lp:b.p;return f.pts.map(a=>{const x=o.x+a.x,y=o.y+a.y,z=o.z+a.z;let d=1e9;for(const p of k?k.pcs:this.pcs){if(p.nog||(k?p.st!==1:p.st!==0))continue;const e=ecart(p,k?p.lp:p.p,x,y,z);if(e<d){d=e;if(d<=a.d)break}}return d})}
 tient(f){if(f.parti||!f.chute||f.b.st===2)return;const L=this.appuis(f);let n=0;for(let i=0;i<L.length;i++)if(L[i]<=f.pts[i].d)n++;if(n>=(f.k==='gout'||f.k==='cab'?L.length:Math.ceil(L.length/2)))return;f.chute=0;this.tombe.push(f)}
 // les gravats endormis depuis un moment sont figes petit a petit
 repos(dt){this.tr=(this.tr||0)-dt;if(this.tr>0||this.actif>0)return;this.tr=.05;for(let i=0;i<this.ch.length;i++){const c=this.ch[i];if(c.b.isSleeping()){if((c.a+=.05)>1.2||this.ch.length>90){this.figer(i);return}}else c.a=0}}
 // ---- fracture : un element touche se fend en morceaux inegaux ; seuls ceux du trou partent
 touche(a,b){let w=0;for(const k of['x','y','z']){const o=Math.min(a.p[k]+a.h[k],b.p[k]+b.h[k])-Math.max(a.p[k]-a.h[k],b.p[k]-b.h[k]);if(o<-.045)return false;if(o>(a.nog||b.nog?.02:.03))w++}return w>=2&&(!(a.cp||b.cp)||contact(a,b))}
 decoupe(p,c,R){ // coupes au hasard, fines pres de l'impact, larges plus loin
  const L=[],B=[[p.p.clone(),p.h.clone(),0]],mur=p.t==='ref'||p.t==='pot';while(B.length){const[o,h,n]=B.pop();let k='x';const Q=p.t==='pot'?['y']:['x','y','z'];k=Q[0];for(const x of Q)if(h[x]>h[k])k=x;if(mur&&p.t==='ref'&&n<3)k=p.h.x>p.h.z?'x':'z';
    const d=Math.hypot(Math.max(Math.abs(c.x-o.x)-h.x,0),Math.max(Math.abs(c.y-o.y)-h.y,0),Math.max(Math.abs(c.z-o.z)-h.z,0)),t=d<R*.45?.20:d<R*.8?.34:d<R*1.15?.62:1.05;
    if(n>7||h[k]*2<=t*(.8+Math.random()*.5)||h[k]<.09||L.length+B.length>34){L.push([o,h]);continue}
    const f=.30+Math.random()*.40,a=h[k]*2*f,b=h[k]*2-a,o1=o.clone(),o2=o.clone(),h1=h.clone(),h2=h.clone();h1[k]=a/2;h2[k]=b/2;o1[k]=o[k]-h[k]+a/2;o2[k]=o[k]+h[k]-b/2;B.push([o1,h1,n+1],[o2,h2,n+1])}return L}
 fendre(p,c,R,L0=null){let L=L0||this.decoupe(p,c,R);if(p.cp&&!(L0&&L0.biais))L=L.map(([o,h])=>{const r=new T.Vector3().subVectors(o,p.p);return ajuste(o,h,p.cp.map(k=>({n:k.n,e:k.e-k.n.dot(r),t:k.t})))}).filter(x=>x);if(L.length<2||this.ni+L.length-this.lib.length>NP-2-(L0?0:RES))return null;const D=this.tAO.image.data,A=D.slice(p.i*24,p.i*24+24),G=this.mb.geometry.attributes,vois=[...p.nb],lib=p.i;
  for(const b of vois)b.nb.delete(p);p.nb.clear();if(p.col){this.byCol.delete(p.col.handle);this.world.removeCollider(p.col,false);p.col=null}
  const H=p.fer?[...p.fer]:[];p.fer=null;if(p.cp){m.makeScale(0,0,0);this.mx.setMatrixAt(p.i,m);this.mx.instanceMatrix.needsUpdate=true}const E=L.map(([o,h,cp],n)=>{const fr=cp?Math.max(.03,part(h,cp)):1,q={cp:cp||null,fr,id:this.pcs.length,t:p.t,p:o,h,c:p.c,str:p.str,s:p.s,hp:p.hp,st:0,nb:new Set(),m:8*h.x*h.y*h.z*fr*DENS*(p.creux||1),creux:p.creux,seed:p.seed,par:p.par||p.id+1,i:n?(this.lib.length?this.lib.pop():this.ni++):lib};
    if(p.k&&p.t==='ref'){const a=p.h.x>p.h.z?'x':'z';if(h.y>p.h.y*.98){const f=h[a]/p.h[a];q.k=p.k*f;q.cap=p.cap*f}}
    this.pcs.push(q);if(cp){const k=cp[0],l=cp[1];this.c1.setXYZW(q.i,k.n.x,k.n.y,k.n.z,k.e);if(l)this.c2.setXYZW(q.i,l.n.x,l.n.y,l.n.z,l.e);else this.c2.setXYZW(q.i,0,0,0,99);this.ct.setX(q.i,(l||k).t??-99);this.c1.needsUpdate=this.c2.needsUpdate=this.ct.needsUpdate=true;this.nx=Math.max(this.nx,q.i+1)}this.collider(q,this.fixe,o);this.info.setXYZW(q.i,p.seed,1-q.hp,p.t==='gar'||p.t==='cli'?2:p.t==='dal'||p.t==='ref'||p.c===BETON?0:p.t==='all'||p.t==='acr'||p.t==='lin'?1.25:1,.55);this.or.setXYZ(q.i,o.x,o.y,o.z);this.mb.setColorAt(q.i,col.setHex(p.c));
    // ombre des recoins heritee de l'element d'origine ; les faces de cassure montrent le beton brut
    for(let f=0;f<6;f++){const k0=f*4,nx=G.normal.getX(k0),ny=G.normal.getY(k0),nz=G.normal.getZ(k0),ax=nx?'x':ny?'y':'z',sg=nx+ny+nz,ext=Math.abs((o[ax]+sg*h[ax])-(p.p[ax]+sg*p.h[ax]))<.004;for(let j=0;j<4;j++){let v_=0;if(ext){let S=0,W=0;const u={x:G.position.getX(k0+j)*2,y:G.position.getY(k0+j)*2,z:G.position.getZ(k0+j)*2};for(let g=0;g<4;g++){let w=1;for(const a of['x','y','z'])if(a!==ax){const t=(o[a]+u[a]*h[a]-p.p[a])/p.h[a],s=G.position['get'+a.toUpperCase()](k0+g)*2;w*=Math.max(0,(1+t*s)/2)}S+=w*A[k0+g];W+=w}v_=S/(W||1)}D[q.i*24+k0+j]=v_}}
    return q});
  p.st=2;p.par=0;const T_=[...E,...vois];for(let i=0;i<E.length;i++)for(let j=i+1;j<T_.length;j++){const a=E[i],b_=T_[j];if(b_.st!==2&&this.touche(a,b_)){a.nb.add(b_);b_.nb.add(a)}}
  for(const q_ of E)this.poser(q_);for(const f of H){{const x=f.p.x+p.p.x,y=f.p.y+p.p.y,z=f.p.z+p.p.z;let d=1e9;for(const e of E){const k=ecart(e,e.p,x,y,z);if(k<d){d=k;f.b=e}}}f.p.add(p.p).sub(f.b.p);(f.b.fer??=new Set()).add(f);this.poserFer(f)}
  this.mb.count=this.ni;if(this.nx){this.mx.visible=true;this.mx.count=this.nx;this.mx.instanceColor=this.mb.instanceColor}this.info.needsUpdate=this.or.needsUpdate=this.tAO.needsUpdate=this.mb.instanceColor.needsUpdate=true;return E}
 dent(b,l,dir,t,cl){const n=this.mde[Math.random()*2|0],i=n.nx++%ND,old=n.P[i];if(old&&old.b.fer)old.b.fer.delete(old);const f={b,i,M:n,p:l,dent:1,q:new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Math.random()*6.3)),v:new T.Vector3(t.x,t.y,t.z)};n.P[i]=f;(b.fer??=new Set()).add(f);n.count=Math.max(n.count,i+1);n.setColorAt(i,col.setHex(cl));n.instanceColor.needsUpdate=true;this.poserFer(f)}
 // laser : tranche nette, perpendiculaire à l'axe k, à la position x ; les deux moitiés ne se touchent plus
 trancher(p,k,x){if(p.st!==0)return null;const g=.032,lo=p.p[k]-p.h[k],hi=p.p[k]+p.h[k];if(x-lo<.07||hi-x<.07)return null;const f=(a,b)=>{const o=p.p.clone(),h=p.h.clone();o[k]=(a+b)/2;h[k]=(b-a)/2;return[o,h]};const n=p.k&&p.t==='pot';const E=this.fendre(p,p.p,0,[f(lo,x-g),f(x+g,hi)]);if(!E)return null;
  if(n){if(k!=='y')for(const e of E){e.k=p.k*.5;e.cap=p.cap*.5}else{ // un poteau tranché reste posé sur lui-même tant que l'étage n'a pas lâché
    E[0].k=p.k;E[0].cap=p.cap;E[0].coupe=1;E[0].nb.add(E[1]);E[1].nb.add(E[0]);this.posees.push([E[0],E[1]])}}this.actif=6;this.tStress=Math.min(this.tStress||.1,.12);return E}
 // plan quelconque : n (orienté vers le haut) et un point c du plan, repère de l'immeuble
 biaiser(p,n,c){if(p.st!==0)return null;if((p.cp||[]).length>1){this.casser(p,.4);this.actif=6;return null}const g=.027,e=n.dot(v.subVectors(c,p.p)),r=Math.abs(n.x)*p.h.x+Math.abs(n.y)*p.h.y+Math.abs(n.z)*p.h.z;if(r-Math.abs(e)<.06)return null;
  const L=[ajuste(p.p,p.h,[...(p.cp||[]),{n:n.clone(),e:e-g,t:this.uTl.value}]),ajuste(p.p,p.h,[...(p.cp||[]),{n:n.clone().negate(),e:-e-g,t:this.uTl.value}])];if(!L[0]||!L[1])return null;L.biais=1;const E=this.fendre(p,p.p,0,L);if(!E)return null;
  if(p.k&&p.t==='pot'){if(Math.abs(n.y)<.3)for(const x of E){x.k=p.k*.5;x.cap=p.cap*.5}else{E[0].k=p.k;E[0].cap=p.cap;E[0].coupe=1;E[0].nb.add(E[1]);E[1].nb.add(E[0]);this.posees.push([E[0],E[1]])}}this.actif=6;this.tStress=Math.min(this.tStress||.1,.12);return E}
 colonnes(){if(this.cols)return this.cols;const X=NX*B/2,Z=NZ*B/2,L=[];for(let i=0;i<=NX;i++)for(let j=0;j<=NZ;j++)L.push({x:i===0?-X+C:i===NX?X-C:-X+i*B,z:j===0?-Z+C:j===NZ?Z-C:-Z+j*B});return this.cols=L}
 // S(x,z) -> {y, ok} : hauteur de la surface balayée par le laser ; part des poteaux qui tiennent encore le haut
 bilan(S){let n=0,u=0;const P=this.pcs.filter(p=>p.st===0&&p.t==='pot');for(const k of this.colonnes()){const s=S(k.x,k.z);if(s.y<.15||s.y>NS*H-.2)continue;if(s.ok)n++;else if(P.some(p=>Math.abs(p.p.x-k.x)<.35&&Math.abs(p.p.z-k.z)<.35&&Math.abs(p.p.y-s.y)<p.h.y+.05))u++}return{n,r:n+u?u/(n+u):1}}
 // tout ce qui est au-dessus de la surface part d'un bloc et glisse dans le sens de la pente
 basculer(S,d){let gx=0,gz=0,nb=0;const pente=(x,z)=>[(S(x+.25,z).y-S(x-.25,z).y)*2,(S(x,z+.25).y-S(x,z-.25).y)*2];for(const k of this.colonnes()){const s=S(k.x,k.z);if(s.y<.1||s.y>NS*H+.5)continue;const g=pente(k.x,k.z);gx+=Math.max(-1.5,Math.min(1.5,g[0]));gz+=Math.max(-1.5,Math.min(1.5,g[1]));nb++}if(!nb)return 0;gx/=nb;gz/=nb;
  // ce que le rayon n'a pas fini de trancher cède le long de la même surface
  let f=0;for(const p of this.pcs.filter(p=>p.st===0&&!p.nog)){const s=S(p.p.x,p.p.z),g=pente(p.p.x,p.p.z),e=p.h.y+Math.abs(g[0])*p.h.x+Math.abs(g[1])*p.h.z;if(Math.abs(s.y-p.p.y)>e-.06||f>140)continue;const n=new T.Vector3(-g[0],1,-g[1]).normalize();let dedansY=true;if(p.cp)for(const k of p.cp)if(Math.abs(k.n.dot(n))>.93&&Math.abs(k.n.dot(v.set(p.p.x,s.y,p.p.z).sub(p.p))-k.e)<.16)dedansY=false;if(!dedansY)continue;if(this.biaiser(p,n,new T.Vector3(p.p.x,s.y,p.p.z)))f++}
  for(const[a,b_]of this.posees){a.nb.delete(b_);b_.nb.delete(a)}this.posees=[];
  const H_=this.pcs.filter(p=>p.st===0&&p.p.y>S(p.p.x,p.p.z).y);if(!H_.length)return 0;const avant=new Set(this.cl);this.liberer(H_);const s=Math.hypot(gx,gz),l=Math.hypot(d.x,d.z)||1,ux=s>.12?-gx/s:d.x/l,uz=s>.12?-gz/s:d.z/l,w=.45+1.6*Math.min(1.1,s);
  for(const k of this.cl)if(!avant.has(k)){const g=k.pcs.size>20;k.b.setLinvel({x:ux*w,y:-.35-s*w,z:uz*w},true);if(g){k.b.setAngvel({x:uz*.05,y:.02,z:-ux*.05},true);k.glisse=s>.2?2.2:0;k.choc=s>.2?0:.5}}return H_.length}
 // une balle de trop au meme endroit : la brique cede sur quelques centimetres, le reste du mur tient
 trouer(p,c){if(p.st!==0||p.cp)return false;const h=p.h,o=p.p,t=h.x<h.z?'x':'z',a=t==='x'?'z':'x';if(h[a]<.20&&h.y<.20||this.ni+5-this.lib.length>NP-RES){if(h[a]<.20&&h.y<.20){this.casser(p,.5);this.actif=6;this.tStress=.1;return true}return false}
  const B=k=>{const w=(k==='y'?.085:.115)*(.85+Math.random()*.45);let l=Math.max(o[k]-h[k],c[k]-w),r=Math.min(o[k]+h[k],c[k]+w);if(l-(o[k]-h[k])<.07)l=o[k]-h[k];if(o[k]+h[k]-r<.07)r=o[k]+h[k];return[l,r]},A=B(a),Y=B('y'),L=[],add=(a0,a1,y0,y1)=>{if(a1-a0<.01||y1-y0<.01)return;const q=o.clone(),e=h.clone();q[a]=(a0+a1)/2;e[a]=(a1-a0)/2;q.y=(y0+y1)/2;e.y=(y1-y0)/2;L.push([q,e])};
  add(A[0],A[1],Y[0],Y[1]);add(o[a]-h[a],o[a]+h[a],Y[1],o.y+h.y);add(o[a]-h[a],o[a]+h[a],o.y-h.y,Y[0]);add(o[a]-h[a],A[0],Y[0],Y[1]);add(A[1],o[a]+h[a],Y[0],Y[1]);
  if(L.length<2){this.casser(p,.5)}else{const E=this.fendre(p,c,0,L);if(!E)return false;const x=E[0];this.retirer(x);if(Math.random()<.6)this.gravat(x.p.clone(),new T.Quaternion(),{x:.045,y:.035,z:.05},new T.Vector3((Math.random()-.5),.2,(Math.random()-.5)),0xa8522f);for(let i=1;i<E.length;i++)if(E[i].m<.012)this.casser(E[i],.4)}
  this.actif=6;this.tStress=.1;return true}
 // perce un trou irregulier dans l'element p ; renvoie true s'il a ete traite
 percer(p,c,R,F){const E=this.fendre(p,c,R);if(!E)return false;const N=this.nuage,part=[],reste=[];
  for(const e of E){const d=Math.hypot(Math.max(Math.abs(c.x-e.p.x)-e.h.x*.6,0),Math.max(Math.abs(c.y-e.p.y)-e.h.y*.6,0),Math.max(Math.abs(c.z-e.p.z)-e.h.z*.6,0)),n=.5+.27*Math.sin(e.p.x*4.7+e.p.y*2.1+N[0])+.23*Math.sin(e.p.y*5.3-e.p.z*4.1+e.p.x*1.7+N[1]),r=R*(.24+.52*n)/Math.sqrt(p.str)*(p.t==='pot'?1.15:1);e.dr=d/r;(d<r?part:reste).push(e)}
  if(!part.length&&E.length)part.push(E.reduce((a,b)=>a.dr<b.dr?a:b)),reste.splice(reste.indexOf(part[0]),1);
  const S=new Set(part);for(const e of part)for(const b of e.nb){if(S.has(b)||b.st!==0||b.nog)continue;const o=e.p.clone().sub(b.p),a=new T.Vector3(Math.max(-b.h.x,Math.min(b.h.x,o.x)),Math.max(-b.h.y,Math.min(b.h.y,o.y)),Math.max(-b.h.z,Math.min(b.h.z,o.z))),dir=o.clone().sub(a);if(dir.lengthSq()<1e-5)continue;dir.normalize();this.bords.push({b,p:a.clone().add(b.p),d:dir.clone()});
    if(/dal|ref|pot|all|lin|acr|edi|bal/.test(b.t)&&Math.random()<.8){const g=Math.min(.16,Math.min(b.h.x,b.h.y,b.h.z)*1.25);for(let i=0;i<(Math.random()<.45?2:1);i++){const l=a.clone();for(const k of['x','y','z'])if(Math.abs(dir[k])<.5)l[k]=Math.max(-b.h[k],Math.min(b.h[k],a[k]+(Math.random()-.5)*Math.min(b.h[k],e.h[k])*1.6));const t={x:g*(1.1+Math.random()*1.5),y:.08+Math.random()*.26,z:g*(1.1+Math.random()*1.1)};this.dent(b,l,dir,t,b.c)}}}
  for(const e of part)this.compte(e);part.sort((a,b)=>b.m-a.m);let gros=0;for(const e of part){if(/dal|ref|pot|lin|bal/.test(e.t)&&Math.random()<.34)this.fer(e,e.p.clone(),new T.Quaternion());const o=e.p.clone(),h=e.h.clone();this.retirer(e);
    if(e.m>.045&&gros<7&&this.ch.length<QUAL.gravats+40){gros++;const D=this.sens(v,o,c),w=v.clone().multiplyScalar(F*Math.max(.12,1-D/(R*1.5))*(.5+Math.random()*.6));w.x+=(Math.random()-.5)*.7;w.y+=(Math.random()-.4)*.5;w.z+=(Math.random()-.5)*.7;this.gravat(o,new T.Quaternion(),h,w,e.c)}
    this.fx.ecl?this.fx.ecl.piece(o,h,e.t,e.c,c,F,.42):this.fx.petits(o,h,e.c,3,c,F)}
  for(const e of reste)if(e.st===0){if(e.dr<1.28&&Math.random()<.22){e.hp=.2;this.detacher(e)}else{e.hp=Math.max(.3,Math.min(e.hp,1-.5*Math.max(0,1.7-e.dr)));this.degat(e)}}
  return true}
 // vitre traversee par le segment a -> a+d (d non normalise) : renvoie la piece et la fraction, ou null
 vitreSur(a,d,cadre){let best=null,bt=1;for(const p of this.glass){if(p.st!==0)continue;const k=p.h.x<p.h.z?'x':'z',o=k==='x'?'z':'x';if(Math.abs(d[k])<1e-6)continue;const t=(p.p[k]-a[k])/d[k];if(t<0||t>bt)continue;if(Math.abs(a.y+d.y*t-p.p.y)<=p.h.y&&Math.abs(a[o]+d[o]*t-p.p[o])<=p.h[o]){if(!cadre&&p.pan[a[o]+d[o]*t>=p.p[o]?1:0]===2)continue;bt=t;best=p}}return best&&{p:best,t:bt}}
 // ---- actions exterieures
 // dir : sens de la poussee (trajectoire de la roquette), sinon souffle rayonnant et rasant
 sens(o,l,src){o.copy(l).sub(src);const D=o.length();o.divideScalar(D||1);if(this.dirX)o.multiplyScalar(.45).addScaledVector(this.dirX,.85);else o.y*=.5;o.normalize();return D}
 explosion(c,R,F,dir=null){this.dirX=dir;this.rX=R;const L=[];for(const p of this.pcs){if(p.st===2)continue;this.pos(p,v);v2.copy(c).sub(v);if(p.cl)v2.applyQuaternion(q2.copy(p.cl.q).invert());
   const d=Math.hypot(Math.max(Math.abs(v2.x)-p.h.x,0),Math.max(Math.abs(v2.y)-p.h.y,0),Math.max(Math.abs(v2.z)-p.h.z,0));if(d<(p.nog?R*2.3:R))L.push([p,d])}
  this.bris={m:0,s:0,e:0,c:new T.Color(0,0,0)};this.bords=[];this.nuage=[Math.random()*9,Math.random()*9];const casse=[],det=[];for(const[p,d]of L){if(p.st===2)continue;if(p.nog){if(d<R*.45)this.vitre(p);else if(p.st===0&&Math.random()<1.7-d/(R*2.3)){const[u,w]=this.axes(p);for(const k of[0,1]){v2.copy(p.p);v2[u]+=(k?.5:-.5)*p.h[u]*(.5+Math.random());v2.y+=(Math.random()-.5)*p.h.y;const D=new T.Vector3();D[w]=Math.sign(p.p[w]-c[w])||1;p.tp=0;if(d<R*1.05&&p.pan[k]===0)this.chute(p,k,D);else this.chocVitre(p,v2,.07+Math.random()*.08,D)}}else if(p.st!==0)this.vitre(p);continue}const f=1-d/R;if(p.st===0){const g=Math.max(p.h.x,p.h.y,p.h.z)*2;if(p.t==='pot'){p.hp-=f*f*1.9/p.str;if(p.hp<=0){if(!this.percer(p,c,R,F))casse.push(p)}else this.degat(p);continue}if(g>.5&&f>.30&&/dal|all|lin|ref|acr|bal|edi/.test(p.t)&&this.percer(p,c,R,F))continue}
   p.hp-=f*f*1.9/p.str+(p.k?0:.12);if(f>.55&&p.hp<=0)casse.push(p);else if(p.hp<=.12){det.push(p)}else this.degat(p)}
  for(const p of casse)this.casser(p,.9,c,F);for(const p of det){if(Math.random()<.45)this.casser(p,.8,c,F*.6);else{p.hp=.15;this.degat(p);this.detacher(p)}}
  for(const[p]of L)if(p.st===1&&!p.nog){this.pos(p,v);const D=v.distanceTo(c),i=F*Math.min(p.m,2.5)*Math.max(0,1-D/(R*1.5))*1.1;this.sens(v2,v,c);v2.y+=.06;p.cl.b.applyImpulseAtPoint({x:v2.x*i,y:v2.y*i,z:v2.z*i},{x:v.x,y:v.y,z:v.z},true)}
  for(const g of this.ch){const t=g.b.translation();const D=this.sens(v2,v.set(t.x,t.y,t.z),c);if(D<R*1.5){const k=F*(1-D/(R*1.5))*.8;v2.y+=.12;const l=g.b.linvel();g.b.setLinvel({x:l.x+v2.x*k,y:l.y+v2.y*k,z:l.z+v2.z*k},true)}}
  for(const n of this.gf)for(let i=0;i<n.P.length;i++){const f=n.P[i];if(!f||Math.hypot(f.x-c.x,f.y-c.y,f.z-c.z)>R*1.25)continue;if(f.b)this.world.removeRigidBody(f.b);n.P[i]=null;m.makeScale(0,0,0);n.setMatrixAt(i,m);n.instanceMatrix.needsUpdate=true;this.fx.ecl?.gerbe('choc',f,v2.set(.3,.2,.3).clone(),7,.8,c,F,f.c)}
  for(const k of this.cl)k.b.wakeUp();this.actif=6;this.tStress=.12;this.separer();this.dirX=null;const B=this.bris;this.bris=null;this.degats=B;if(B.m>0)B.c.multiplyScalar(1/B.m);else B.c.set(0xb4a898);return this.bords.filter(x=>x.b.st===0)}
 contact(h1,h2,F){ // F : force normalisee (kN a 60 Hz)
  const a=this.byCol.get(h1),b=this.byCol.get(h2);for(const[p,o]of[[a,b],[b,a]]){if(!p||p.st===2)continue;if(p.st===0&&!o&&F<900)continue;
   const f=F/(p.str*620);if(f<1)continue;p.hp-=Math.min(.75,(f-1)*.22);if(this.nbr>26){this.degat(p);continue}
   if(p.cl&&p.cl.pcs.size>18&&p.cl.cd<=0&&f>1.5){this.zone(p,3.4,.5);p.cl.cd=.1;this.fx.impact(this.pos(p,v),Math.min(2,F/2500))}
   if(p.hp<=0){this.nbr++;if(f>2.2||Math.random()<.5)this.casser(p,.9);else{p.hp=.3;this.detacher(p)}if(Math.random()<.3)this.fx.impact(o&&o.st!==2?this.pos(o,v):v.copy(p.p),.6)}else this.degat(p)}}
 zone(p,r,pr){const k=p.cl;for(const a of k.pcs)if(a.lp.distanceTo(p.lp)<r)for(const b of a.nb)if(Math.random()<pr*(a.nog||b.nog?0:1)){a.nb.delete(b);b.nb.delete(a)}k.dirty=true;this.sales=true}
 separer(){if(!this.sales)return;this.sales=false;for(const k of[...this.cl]){if(!k.dirty)continue;k.dirty=false;const L=this.composantes(k.pcs);if(L.length<2)continue;L.sort((a,b)=>b.length-a.length);
   for(const c of L.slice(1)){for(const p of c)k.pcs.delete(p);if(c.every(p=>p.nog)){for(const p of c){k.pcs.add(p);this.vitre(p)}continue}this.corps(c,k)}
   // le reste garde son corps ; on recentre par un nouveau corps si beaucoup a change
   if(k.pcs.size&&[...k.pcs].every(p=>p.nog))for(const p of[...k.pcs])this.vitre(p)}}
 // un bloc qui heurte le sol s'ecrase par le bas, etage apres etage, et se fend quand il penche
 broyer(k,dt){const l=k.b.linvel(),n=k.pcs.size,vy=l.y,vh=Math.hypot(l.x,l.z);if(k.vy!==undefined){const dv=Math.max(0,vy-k.vy)+Math.abs(vh-k.vh)*.6;if(dv>.55)k.choc=Math.min(1.1,(k.choc||0)+.12+dv*.16)}if(n<14&&this.fx.pous){if(k.vy<-1.6&&vy-k.vy>1.1){const p=[...k.pcs][0];this.pos(p,v);this.fx.pous.rebond(v.x,Math.max(.1,v.y-Math.min(p.h.x,p.h.y,p.h.z)),v.z,k.M,vy-k.vy,p.c)}else if(vy<-3.2&&k.M>.12&&Math.random()<dt*7){const p=[...k.pcs][0];this.pos(p,v);this.fx.pous.trainee(v.x,v.y,v.z,p.c)}}k.vy=vy;k.vh=vh;if(n<14)return;if(k.glisse>0){k.glisse-=dt;k.choc=Math.min(k.choc||0,.25)}
  k.tb=(k.tb||.1)-dt;if(k.tb>0)return;k.tb=.13;k.choc=(k.choc||0)-.13;const pen=1-new T.Vector3(0,1,0).applyQuaternion(k.q).y;
  if(k.choc>0){let bas=1e9;const Y=new Map();for(const p of k.pcs){const y=this.pos(p,v).y;Y.set(p,y);if(y<bas)bas=y}const L=[...k.pcs].filter(p=>!p.nog&&Y.get(p)<bas+1.9),r=.25+Math.min(.45,k.choc*.5);let c=0;
   for(const p of L){if(k.pcs.size<3)break;for(const b of[...p.nb])if(Math.random()<r){p.nb.delete(b);b.nb.delete(p)}k.dirty=this.sales=true;if(c<9&&Math.random()<(p.k?r:r*.45)){c++;this.casser(p,1.2)}}
   if(c){const p=L[0];this.pos(p,v);this.fx.impact(v.clone(),Math.min(1.5,.4+c*.12));for(let i=0;i<8;i++){const o=L[Math.random()*L.length|0];if(o.st!==2){this.pos(o,v);this.fx.poussiere(v.x,v.y,v.z,2.4,2,3.6)}}}
   for(const p of k.pcs)if(p.nog&&Math.random()<.3)this.vitre(p)}
  else if(pen>.012&&n>40&&Math.hypot(vy,vh)>.4){ // fissures dues a l'inclinaison
   const A=[...k.pcs],p=A[Math.random()*A.length|0];if(!p.nog){this.zone(p,3,.4);this.pos(p,v);this.fx.poussiere(v.x,v.y,v.z,1,3,1)}}}
 avant(){this.nbr=0;for(const f of this.tombe.splice(0))this.fusil?.lache(f,new T.Vector3((Math.random()-.5)*2,.5,(Math.random()-.5)*2))}
 apres(dt){for(const k of[...this.cl])if(k.pcs.size&&!k.b.isSleeping())this.broyer(k,dt);this.separer();this.repos(dt);this.soutien(dt);let n=0;
  for(const k of this.cl){k.cd-=dt;const dort=k.b.isSleeping();if(dort&&k.pose&&!k.neuf)continue;n++;const t=k.b.translation(),r=k.b.rotation();k.p.set(t.x,t.y,t.z);k.q.set(r.x,r.y,r.z,r.w);k.neuf=false;k.pose=dort;for(const p of k.pcs)this.poser(p)}
  const N=[0,0,0];for(const c of this.ch){const t=c.b.translation();if(!c.b.isSleeping()){n++;const y=c.b.linvel().y,P=this.fx.pous;if(P){const M=c.s.x*c.s.y*c.s.z*2.2;if(c.vy<-1.5&&y-c.vy>1.0)P.rebond(t.x,t.y-Math.min(c.s.x,c.s.y,c.s.z)*.4,t.z,M,y-c.vy,c.c);else if(y<-3&&M>.1&&Math.random()<dt*4)P.trainee(t.x,t.y,t.z,c.c)}c.vy=y}const r=c.b.rotation(),i=N[c.k]++;m.compose(v.set(t.x,t.y,t.z),q.set(r.x,r.y,r.z,r.w),c.s);this.gm[c.k].setMatrixAt(i,m);this.gm[c.k].setColorAt(i,c.c)}
  this.gm.forEach((g,k)=>{g.count=N[k];g.instanceMatrix.needsUpdate=true;if(g.instanceColor)g.instanceColor.needsUpdate=true});this.nact=n;
  this.actif-=dt;this.tStress-=dt;if(this.actif>0&&this.tStress<=0){this.tStress=.14;if(this.stress())this.actif=6}}
 detruit(){this.U.bat.value+=((this.pcs[0]?1-Math.min(1,(this.det||0)*1.3):1)-this.U.bat.value)*.05;let r=0;for(const p of this.pcs){if(p.nog||p.st===2)continue;if(p.st===0)r+=p.m;else if(p.cl.pcs.size>7)r+=p.m*Math.min(1,Math.max(0,(this.pos(p,v).y/p.p.y-.35)*1.7))}return this.det=1-r/this.mtot}
}
export const HAUT=NS*H;
