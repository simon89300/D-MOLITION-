// Vitres : motif de Voronoï et éclats préparés dans Blender (vitre_blender.py), aucun calcul de rupture pendant la partie.
//  1er choc : un trou et des fissures dessinés par le shader (0 triangle de plus).  2e choc : les éclats tombent, un seul appel de dessin pour tous.
import * as T from 'three';
const D=1.75,MAX=14;
const COMMUN=`uniform sampler2D tVl,tVc,tC,tN;mat2 tourneV(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
vec3 cielV(vec3 r){vec3 k=pow(texture2D(tC,vec2(atan(r.z,r.x)*.1591549+.5,asin(clamp(r.y,0.,1.))*.6366197)).rgb,vec3(2.2))*1.25;return mix(vec3(.018,.018,.020),k,smoothstep(-.03,.05,r.y));}`;
// charge le motif et fond les 100 et quelques éclats en une seule géométrie : sommet, centre, rayon, hasard
export async function vitreBlender(glb){const im=await new Promise((ok,ko)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=ko;i.src='vitre_motif.png'}),tex=f=>{const t=new T.Texture(im);t.colorSpace=T.NoColorSpace;t.wrapS=t.wrapT=T.ClampToEdgeWrapping;if(f){t.minFilter=T.LinearMipmapLinearFilter;t.anisotropy=8}else{t.minFilter=t.magFilter=T.NearestFilter;t.generateMipmaps=false}t.needsUpdate=true;return t};
 const g=await glb('vitre.glb'),P=[],C=[];g.scene.updateMatrixWorld(true);g.scene.traverse(o=>{if(!o.isMesh)return;const p=o.geometry.attributes.position,x=o.geometry.index,c=o.position;for(let i=0;i<x.count;i++){const k=x.getX(i);P.push(c.x+p.getX(k),c.y+p.getY(k),0);C.push(c.x,c.y,o.userData.rayon,o.userData.hasard)}});
 return{tVl:{value:tex(1)},tVc:{value:tex(0)},eclatsV:{value:{P,C}}}}

// fenêtre : cadre alu et deux vantaux de verre clair ; aV0 et aV1 = impact x, y, état (0 intact, < 1 rayon du trou, 2 tombé), rotation
export function vitrage(U){const mt=new T.MeshStandardMaterial({color:0x9fb2b2,roughness:.4,metalness:0,transparent:true});mt.customProgramCacheKey=()=>'vit2';mt.onBeforeCompile=s=>{for(const k of['tVl','tVc','tC','tN'])s.uniforms[k]=U[k];
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float aG;attribute vec4 aV0,aV1;varying float vG;varying vec4 vA0,vA1;varying vec3 vP,vH,vN,vW;').replace('#include <begin_vertex>','#include <begin_vertex>\nvec3 sc=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));vH=sc*.5;vP=position*sc;vN=normal;vG=aG;vA0=aV0;vA1=aV1;vW=(instanceMatrix*vec4(position,1.)).xyz;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vG;varying vec4 vA0,vA1;varying vec3 vP,vH,vN,vW;float cad=0.,pou=0.,fis=0.,fac=0.;'+COMMUN)
 .replace('#include <color_fragment>',`vec2 u,h;if(vH.x>vH.z){u=vP.xy;h=vH.xy;}else{u=vP.zy;h=vH.zy;}vec2 e=h-abs(u);cad=1.-step(.055,min(e.x,e.y));cad=max(cad,1.-step(.028,abs(u.x)));
vec4 W=u.x>=0.?vA1:vA0;vec2 q=u-W.xy,tv=tourneV(W.w)*q/${(2*D).toFixed(2)}+.5;float li=min(.9,texture2D(tVl,tv).r*(1.+fwidth(tv.x+tv.y)*320.));vec3 ce=texture2D(tVc,tv).rgb;float lq=length(q);
if(W.z>1.5){ // vantail tombé : il ne reste que le cadre et quelques pointes de verre dans la feuillure
 float bo=min(min(e.x,e.y)-.055,abs(u.x)-.028);if(cad<.5&&(ce.b<.45||bo>.025+.10*ce.b))discard;fac=ce.b-.5;fis=li*.6;}
else if(W.z>.005){if(cad<.5&&ce.g*2.<W.z)discard;float po=W.z*7.+.16;fis=li*(.22+.78*smoothstep(po*1.5,po*.45,lq))*smoothstep(po*2.6,po*1.1,lq);fis=max(fis,.55*smoothstep(W.z*1.7,W.z*.8,lq));fac=(ce.b-.5)*smoothstep(po*2.,po*.5,lq);}
fis*=1.-cad;float n=texture2D(tN,u*.11+vG*3.).r,n2=texture2D(tN,u*.6+vG).r;pou=.03+.16*smoothstep(.50,.80,n)+.16*smoothstep(-h.y+.30,-h.y,u.y);
vec3 c=mix(vec3(.16,.19,.19),vec3(.50,.47,.40),pou);c=mix(c,mix(vec3(.17,.16,.15),vec3(.36,.23,.13),smoothstep(.55,.75,n2)),cad);c=mix(c,vec3(.86,.95,.97),fis);diffuseColor=vec4(c,max(max(cad,fis*.85),.07+pou*.5));`)
 .replace('#include <opaque_fragment>',`{vec3 V=normalize(vW-cameraPosition),nw=vH.x>vH.z?vec3(0.,0.,vN.z==0.?1.:sign(vN.z)):vec3(vN.x==0.?1.:sign(vN.x),0.,0.);vec3 dn=vec3((texture2D(tN,vW.xy*.02+vW.z*.03).gb-.5)*.02,0.);nw+=vH.x>vH.z?dn:dn.zyx;nw+=vec3(fac*.16,fract(fac*7.3)*.10-.05,fac*.13)*step(.001,abs(fac));vec3 r=reflect(V,normalize(nw));float F=.11+.89*pow(1.-abs(dot(V,normalize(nw))),4.);float w=(1.-cad)*(1.-pou*.6);outgoingLight=mix(outgoingLight,cielV(r),F*w*(1.-fis));outgoingLight+=vec3(.030,.036,.042)*fis;diffuseColor.a=max(diffuseColor.a,min(1.,F*1.6)*w);}
#include <opaque_fragment>`)};return mt}

// éclats qui tombent : trajectoire, rotation et pose au sol calculées par la carte graphique
export class Eclatement{
 constructor(sc,U){const{P,C}=U.eclatsV.value,g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('aC',new T.Float32BufferAttribute(C,4));this.a={};for(const[k,n]of[['aO',4],['aI',4],['aB',4],['aF',4]]){const a=this.a[k]=new T.InstancedBufferAttribute(new Float32Array(MAX*n),n);a.setUsage(T.DynamicDrawUsage);g.setAttribute(k,a)}
  g.instanceCount=0;this.g=g;this.t=0;this.i=0;this.fin=-1;this.u={uT:{value:0},uL:{value:1}};
  this.m=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{uT:this.u.uT,tVl:U.tVl,tVc:U.tVc,tC:U.tC,tN:U.tN},
  // aO : centre de la fenêtre + axe ; aI : impact, trou, rotation ; aB : bornes du vantail, demi-hauteur, départ ; aF : sens, sol dedans, sol dehors, hasard
  vertexShader:`attribute vec4 aC,aO,aI,aB,aF;uniform float uT;varying vec2 vU;varying vec3 vN,vQ;varying float vK,vR;varying vec4 vB;
vec3 ha(float n){return fract(sin(vec3(n,n+1.7,n+3.1)*vec3(127.1,311.7,74.7))*43758.5);}
void main(){float c=cos(aI.w),s=sin(aI.w);mat2 R=mat2(c,s,-s,c);vec2 ce=aI.xy+R*aC.xy,pt=aI.xy+R*position.xy,l=pt-ce;vU=pt;vB=aB;vec3 k=ha(aC.w*91.+aF.w*17.+aC.z*7.),k2=ha(aC.w*53.+aF.w*9.+2.);
 float d=length(ce-aI.xy),t=uT-aB.w,tau=max(0.,t-d*.10-k.x*.07-.01);bool x=aO.w<.5;vec3 ux=x?vec3(1.,0.,0.):vec3(0.,0.,1.),n=(x?vec3(0.,0.,1.):vec3(1.,0.,0.))*aF.x;
 float av=k.y<.78?1.:-.55;vec3 v=n*av*(.35+1.5*k.z*exp(-d*1.3))+ux*(k2.x-.5)*.9+ux*sign(ce.x-aI.x)*.25;float vy=(k2.y-.35)*.9,y0=aO.y+ce.y,so=av>0.?aF.y:aF.z,tl=(vy+sqrt(max(0.,vy*vy+19.62*max(.02,y0-so))))/9.81,tc=min(tau,tl);
 vec3 o=vec3(aO.x,y0,aO.z)+ux*ce.x+v*tc;o.y+=vy*tc-4.905*tc*tc;
 vec3 ax=normalize(k2-.5+vec3(.01)),e=ux*l.x+vec3(0.,l.y,0.),nn=n;float an=tc*(2.+7.*k.x)*(k.z>.5?1.:-1.),ca=cos(an),sa=sin(an);e=e*ca+cross(ax,e)*sa+ax*dot(ax,e)*(1.-ca);nn=nn*ca+cross(ax,nn)*sa+ax*dot(ax,nn)*(1.-ca);
 float p=smoothstep(tl-.09,tl+.02,tau),g=k2.z*6.283;vec3 f=vec3(l.x*cos(g)-l.y*sin(g),.006+.012*k.x,l.x*sin(g)+l.y*cos(g));e=mix(e,f,p);nn=normalize(mix(nn,vec3((k.x-.5)*.25,1.,(k.y-.5)*.25),p));o.y=max(o.y,so);
 // à la fin les éclats s'effacent en rapetissant
 float fi=1.-smoothstep(13.,14.,t);e*=fi*step(0.,t);vK=step(aI.z,aC.z)*step(0.,t);vR=k.y;vN=nn;vQ=o+e;gl_Position=projectionMatrix*viewMatrix*vec4(vQ,1.);}`,
  fragmentShader:`varying vec2 vU;varying vec3 vN,vQ;varying float vK,vR;varying vec4 vB;${COMMUN}
void main(){if(vK<.5||vU.x<vB.x||vU.x>vB.y||abs(vU.y)>vB.z)discard;vec3 V=normalize(vQ-cameraPosition),n=normalize(vN);float d=abs(dot(V,n)),F=.10+.90*pow(1.-d,3.);vec3 r=reflect(V,n);float ec=pow(max(0.,dot(r,normalize(vec3(.3,.75,.45)))),160.);
 gl_FragColor=vec4(mix(vec3(.10,.13,.135),cielV(r)+vec3(.05,.06,.07),F)+vec3(.9,1.,1.1)*ec*.9,clamp(.28+F*.7+ec,0.,.92));
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`}));this.m.frustumCulled=false;this.m.visible=false;this.m.renderOrder=3;sc.add(this.m)}
 lance(g,k,u,sens,ix,iy,r,rot){const i=this.i++%MAX,a=this.a,x=u==='x',h=g.h[u],n=x?'z':'x',sol=g.p.y-g.h.y-.9,vers=sens*Math.sign(g.p[n])<0;
  a.aO.setXYZW(i,g.p.x,g.p.y,g.p.z,x?0:1);a.aI.setXYZW(i,ix,iy,r,rot);a.aB.setXYZW(i,k?.028:-h+.055,k?h-.055:-.028,g.h.y-.055,this.t);a.aF.setXYZW(i,sens,vers?sol:0,vers?0:sol,Math.random());for(const q in a)a[q].needsUpdate=true;
  this.g.instanceCount=Math.min(MAX,this.i);this.fin=this.t+14.2;this.m.visible=true}
 // un étage part : les éclats posés dessus ne restent pas en l'air
 lacher(y){const a=this.a;for(let i=0;i<Math.min(MAX,this.i);i++)if(a.aO.getY(i)>y-.6){a.aF.setY(i,0);a.aF.setZ(i,0)}a.aF.needsUpdate=true}
 vide(){this.fin=-1;this.m.visible=false;this.g.instanceCount=0;this.i=0}
 maj(dt){this.t+=dt;this.u.uT.value=this.t;if(this.t>this.fin&&this.m.visible)this.vide()}}
