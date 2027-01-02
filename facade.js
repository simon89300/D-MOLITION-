// Façade : matières scannées, relief d'enduit, usure, pièces habitées, traces de tir et petits volumes.
// Chaque étape a son interrupteur ; éteinte, le shader d'origine reprend sa place.
import * as T from 'three';
export const FACADE={matieres:1,epaisseur:1,usure:1,traces:1,volumes:1};
export const NOMS={matieres:'Matières photo',epaisseur:'Épaisseur de l\'enduit',usure:'Usure logique',traces:'Traces de tir',volumes:'Petits volumes'};
export const defs=()=>{const d={},F=FACADE;if(F.matieres)d.E1='';if(F.matieres&&F.epaisseur)d.E2='';if(F.usure)d.E3='';if(F.traces)d.E5='';return d};
const N=512;
// huit couches dans une seule texture : enduit, béton, brique, béton cassé, puis leurs reliefs
export async function matieres(){const lis=u=>new Promise((ok,ko)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=ko;i.src=u}),I=await Promise.all([lis('mat_c.jpg'),lis('mat_n.jpg')]),D=new Uint8Array(N*N*4*8),c=document.createElement('canvas');c.width=N;c.height=N*4;const g=c.getContext('2d',{willReadFrequently:true});
 I.forEach((im,q)=>{g.drawImage(im,0,0);const S=g.getImageData(0,0,N,N*4).data;for(let k=0;k<4;k++)for(let y=0;y<N;y++)D.set(S.subarray((k*N+N-1-y)*N*4,(k*N+N-y)*N*4),((q*4+k)*N+y)*N*4)});
 const t=new T.DataArrayTexture(D,N,N,8);t.format=T.RGBAFormat;t.type=T.UnsignedByteType;t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=6;t.needsUpdate=true;return t}

export const PARS=`
#if defined(E1)||defined(E5)
precision highp sampler2DArray;uniform sampler2DArray tM;uniform vec3 lu;vec4 mt(float l,vec2 p){return texture(tM,vec3(p,l));}
#endif
uniform vec4 imp[8];uniform sampler2D tDg;
`;
// ---------- petits volumes accrochés aux pièces porteuses : ils suivent leur support et partent avec lui
const fusion=L=>{const o=new T.BufferGeometry();for(const n of['position','normal','color']){const A=[];for(const g of L)A.push(...g.attributes[n].array);o.setAttribute(n,new T.Float32BufferAttribute(A,3))}return o};
const pc=(g,c,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{g=g.index?g.toNonIndexed():g;g.deleteAttribute('uv');g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(1,1,1)));const k=new T.Color(c),A=[];for(let i=0;i<g.attributes.position.count;i++)A.push(k.r,k.g,k.b);g.setAttribute('color',new T.Float32BufferAttribute(A,3));return g};
const B_=(a,b,c)=>new T.BoxGeometry(a,b,c),Cy=(r,h,n=7)=>new T.CylinderGeometry(r,r,h,n);
function formes(){const clim=[pc(B_(.78,.54,.30),0xc9c6ba,0,0,.19),pc(B_(.74,.50,.02),0xa9a79d,0,0,.345),pc(new T.CircleGeometry(.20,18),0x23252a,-.12,0,.357),pc(new T.RingGeometry(.185,.215,18),0xd8d5ca,-.12,0,.360)];for(let i=0;i<5;i++)clim.push(pc(B_(.40,.008,.006),0xbdbab0,-.12,-.16+i*.08,.362));for(let i=0;i<9;i++)clim.push(pc(B_(.15,.010,.008),0x6d6b64,.27,-.19+i*.047,.358));for(const x of[-.28,.28])clim.push(pc(B_(.03,.03,.40),0x4a3a2c,x,-.285,.18),pc(B_(.03,.20,.03),0x4a3a2c,x,-.36,.02));clim.push(pc(Cy(.016,.75,6),0x8f8a7c,.34,-.60,.05));
 const gout=[pc(Cy(.052,2.8,9),0x8b8f8c),pc(Cy(.064,.07,9),0x6d706c,0,1.34),pc(B_(.15,.025,.09),0x5d4a38,0,.55,-.05),pc(B_(.15,.025,.09),0x5d4a38,0,-.75,-.05)];
 const ant=[pc(Cy(.018,1.9,6),0x9a9c9a,0,.95),pc(Cy(.010,1.0,5),0x9a9c9a,0,1.72,0,Math.PI/2)];for(let i=0;i<6;i++)ant.push(pc(Cy(.006,.62-i*.07,4),0xa8aaa8,0,1.72,-.45+i*.18,0,0,Math.PI/2));
 const pr=[];for(let i=0;i<=8;i++){const a=i/8;pr.push(new T.Vector2(Math.max(.002,a*.36),a*a*.10))}const para=[pc(new T.LatheGeometry(pr,18),0xcfcdc4,0,0,.30,Math.PI/2-.45),pc(Cy(.012,.42,5),0x6a6a66,0,-.08,.44,Math.PI/2-.9),pc(B_(.05,.05,.09),0x3a3a3c,0,-.20,.60),pc(Cy(.02,.34,6),0x5b5d5b,0,-.04,.14,Math.PI/2)];
 const cab=[];{const C=new T.CatmullRomCurve3([-1.35,-.8,-.25,.3,.85,1.35].map((x,i)=>new T.Vector3(x,-.16*(1-(x/1.35)**2)-.01*(i%2),.015)));cab.push(pc(new T.TubeGeometry(C,16,.011,5),0x141416));const D=new T.CatmullRomCurve3([-1.35,-.6,.2,.9,1.35].map(x=>new T.Vector3(x,-.07-.10*(1-(x/1.35)**2),.03)));cab.push(pc(new T.TubeGeometry(D,14,.007,4),0x2b2622))}
 return{appui:fusion([pc(B_(1,1,1),0xb7ab97)]),clim:fusion(clim),gout:fusion(gout),ant:fusion(ant),para:fusion(para),cab:fusion(cab)}}
const MX={appui:90,clim:26,gout:24,ant:8,para:10,cab:26};
export class Volumes{
 constructor(sc,bat){this.bat=bat;this.m={};const F=formes();this.mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.78,metalness:.12,side:T.DoubleSide});
  // salissure et rouille légères, accrochées à l'objet
  this.mat.onBeforeCompile=s=>{s.uniforms.tN=bat.U.tN;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vq;').replace('#include <begin_vertex>','#include <begin_vertex>\nvq=position+instanceMatrix[3].xyz;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vq;uniform sampler2D tN;').replace('#include <color_fragment>','#include <color_fragment>\nfloat a_=texture2D(tN,vec2(vq.x+vq.z,vq.y)*.16).r,b_=texture2D(tN,vec2(vq.x-vq.z,vq.y*.35)*.5).r;diffuseColor.rgb*=.62+.55*a_;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.085,.035),smoothstep(.60,.78,b_+a_*.2)*.55);')};
  for(const k in F){const n=new T.InstancedMesh(F[k],this.mat,MX[k]);n.castShadow=n.receiveShadow=true;n.frustumCulled=false;n.count=0;sc.add(n);this.m[k]=n}this.mail=Object.values(this.m)}
 // tout est tiré d'une graine fixe : l'immeuble reconstruit retrouve le même visage
 pose(pcs){let s=90125;const al=()=>(s=(s*16807)%2147483647)/2147483647,X=6.75,Z=4.05,V=(x,y,z)=>new T.Vector3(x,y,z),ry=a=>new T.Quaternion().setFromAxisAngle(V(0,1,0),a);for(const n of this.mail)n.count=0;this.liste=[];
  const acc=(k,b,x,y,z,a=0,e=null,chute=0)=>{const n=this.m[k];if(!b||n.count>=MX[k])return;const i=n.count++,f={b,i,M:n,p:V(x,y,z).sub(b.p),q:ry(a),v:e||V(1,1,1),chute:chute||1,k};this.liste.push(f);(b.fer??=new Set()).add(f);this.bat.poserFer(f)},pres=(t,x,y,z)=>{let m=null,d=1e9;for(const p of pcs)if(t.includes(p.t)){const e=Math.hypot(Math.max(0,Math.abs(p.p.x-x)-p.h.x),Math.max(0,Math.abs(p.p.y-y)-p.h.y),Math.max(0,Math.abs(p.p.z-z)-p.h.z));if(e<d){d=e;m=p}}return d<.4?m:null};
  for(const p of pcs)if(p.t==='all'){const zf=p.h.x>p.h.z,l=(zf?p.h.x:p.h.z)*2+.08,o=zf?Math.sign(p.p.z):Math.sign(p.p.x),y=p.p.y+p.h.y+.012;acc('appui',p,p.p.x+(zf?0:o*.075),y,p.p.z+(zf?o*.075:0),0,zf?V(l,.055,.30):V(.30,.055,l),1)}
  const face=(c,i)=>c<2?[-X+(i+.5)*2.7,(c?-1:1)*Z,c?Math.PI:0]:[(c===2?1:-1)*X,-Z+(i+.5)*2.7,c===2?Math.PI/2:-Math.PI/2],lim=c=>c<2?5:3;
  for(let n=0;n<22;n++){const c=[0,0,2,3,1,2,3][n%7],i=al()*lim(c)|0,e=al()*5|0,F=face(c,i),y=e*2.8+.42;if(c===0&&(i%2===0&&e>0||e===0&&i===2)||c===1&&e===0&&i===1||al()<.12)continue;const dx=(al()-.5)*.9;if(c<2)acc('clim',pres(['all'],F[0],y,F[1]),F[0]+dx,y,F[1]-.03*Math.sign(F[1]),F[2],null,2);else acc('clim',pres(['all'],F[0],y,F[1]),F[0]-.03*Math.sign(F[0]),y,F[1]+dx,F[2],null,2)}
  for(const[x,z,a]of[[-X+.52,Z+.075,0],[X-.14,Z+.075,0],[-X+.2,-Z-.075,Math.PI],[X-.5,-Z-.075,Math.PI]])for(let e=0;e<5;e++)acc('gout',pres(['pot'],x,e*2.8+1.3,z),x,e*2.8+1.4,z,a);
  for(let n=0;n<24;n++){const c=n%4,i=al()*lim(c)|0,e=1+(al()*4|0),F=face(c,i),y=e*2.8-.34+al()*.12;if(c===0&&i%2===0)continue;acc('cab',pres(['lin'],F[0],y,F[1]),c<2?F[0]:F[0]+.0*F[0],y,F[1],F[2])}
  for(const[x,z]of[[-4.9,2.6],[1.2,-2.2],[5.2,1.4],[-.9,3.2]])acc('ant',pres(['dal'],x,13.9,z),x,14,z,al()*6);
  for(let n=0;n<9;n++){const c=[2,3,0][n%3],i=c===0?[1,3][al()*2|0]:al()*3|0,e=1+(al()*4|0),F=face(c,i),dx=(al()<.5?-1:1)*.55,y=e*2.8+.55;acc('para',pres(['all'],c<2?F[0]+dx:F[0],y,c<2?F[1]:F[1]+dx),c<2?F[0]+dx:F[0],y,c<2?F[1]:F[1]+dx,F[2]+(al()-.5)*.5,null,1)}
  for(const n of this.mail){n.instanceMatrix.needsUpdate=true}
  // points d'attache de chaque objet et distance normale au mur, relevées sur l'immeuble intact
  for(const f of this.liste){const P=f.k==='gout'?[V(0,1.2,0),V(0,0,0),V(0,-1.2,0)]:f.k==='cab'?[V(-1.2,0,0),V(0,0,0),V(1.2,0,0)]:f.k==='clim'?[V(-.3,0,0),V(.3,0,0)]:f.k==='appui'?[-.38,0,.38].map(k=>f.v.x>f.v.z?V(k*f.v.x,0,0):V(0,0,k*f.v.z)):[V(0,0,0)];f.pts=P.map(a=>{a.applyQuaternion(f.q).add(f.p);a.d=-1;return a});const L=this.bat.appuis(f);L.forEach((d,i)=>f.pts[i].d=d+.07);f.pts=f.pts.filter(a=>a.d<.5)}
  this.regle()}
 regle(){for(const n of this.mail)n.visible=!!FACADE.volumes}
}
