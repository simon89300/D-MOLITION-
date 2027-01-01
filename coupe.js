// Découpe en biais : un élément reste une boîte, plus un ou deux plans de coupe (n·x <= e, repère de l'élément).
// Le shader efface ce qui dépasse et dessine la tranche ; la collision utilise la vraie forme.
import * as T from 'three';
const A=['x','y','z'],d3=(a,b,c)=>a[0]*(b[1]*c[2]-b[2]*c[1])-a[1]*(b[0]*c[2]-b[2]*c[0])+a[2]*(b[0]*c[1]-b[1]*c[0]);
export const dedans=(cp,x,y,z,m=0)=>{for(const p of cp)if(p.n.x*x+p.n.y*y+p.n.z*z>p.e+m)return false;return true};
// sommets de la boîte coupée : toutes les rencontres de trois plans qui restent à l'intérieur
export function sommets(h,cp){const F=[];for(let i=0;i<3;i++)for(const s of[1,-1]){const n=[0,0,0];n[i]=s;F.push([n,h[A[i]]])}for(const p of cp)F.push([[p.n.x,p.n.y,p.n.z],p.e]);const S=[];
 for(let i=0;i<F.length;i++)for(let j=i+1;j<F.length;j++)for(let k=j+1;k<F.length;k++){const[a,p]=F[i],[b,q]=F[j],[c,r]=F[k],D=d3(a,b,c);if(Math.abs(D)<1e-5)continue;const C=[p,q,r],M=[a,b,c],X=[0,1,2].map(t=>{const N=M.map((m,i)=>m.map((v,l)=>l===t?C[i]:v));return d3(N[0],N[1],N[2])/D});
  if(F.every(([n,e])=>n[0]*X[0]+n[1]*X[1]+n[2]*X[2]<=e+1e-4)&&!S.some(s=>Math.abs(s[0]-X[0])+Math.abs(s[1]-X[1])+Math.abs(s[2]-X[2])<.002))S.push(X)}return S}
export const part=(h,cp)=>{let n=0;for(let i=0;i<6;i++)for(let j=0;j<6;j++)for(let k=0;k<6;k++)if(dedans(cp,h.x*((i+.5)/3-1),h.y*((j+.5)/3-1),h.z*((k+.5)/3-1)))n++;return n/216};
// boîte ajustée autour de ce qui reste : [centre, demi-tailles, plans] ou null
export function ajuste(o,h,cp){const S=sommets(h,cp);if(S.length<4)return null;const a=[9e9,9e9,9e9],b=[-9e9,-9e9,-9e9];for(const s of S)for(let i=0;i<3;i++){a[i]=Math.min(a[i],s[i]);b[i]=Math.max(b[i],s[i])}const c=new T.Vector3((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2),g=new T.Vector3((b[0]-a[0])/2,(b[1]-a[1])/2,(b[2]-a[2])/2);if(Math.min(g.x,g.y,g.z)<.012)return null;
 const q=cp.map(p=>({n:p.n,e:p.e-p.n.dot(c),t:p.t})).filter(p=>Math.abs(p.n.x)*g.x+Math.abs(p.n.y)*g.y+Math.abs(p.n.z)*g.z>p.e+.002);return[o.clone().add(c),g,q.length?q:null]}
// deux éléments se touchent-ils vraiment, une fois les coupes prises en compte ?
export function contact(a,b){const lo=[],hi=[];for(const k of A){const l=Math.max(a.p[k]-a.h[k],b.p[k]-b.h[k]),r=Math.min(a.p[k]+a.h[k],b.p[k]+b.h[k]);lo.push(l);hi.push(r)}let n=0;for(let i=0;i<5;i++)for(let j=0;j<5;j++)for(let k=0;k<5;k++){const x=lo[0]+(hi[0]-lo[0])*(i+.5)/5,y=lo[1]+(hi[1]-lo[1])*(j+.5)/5,z=lo[2]+(hi[2]-lo[2])*(k+.5)/5;if((!a.cp||dedans(a.cp,x-a.p.x,y-a.p.y,z-a.p.z,.02))&&(!b.cp||dedans(b.cp,x-b.p.x,y-b.p.y,z-b.p.z,.02)))n++}return n>=8}
// la même matière que l'immeuble, avec la tranche : béton ou brique à vif, encore rouge juste après le laser
export function matiereCoupee(mt,uT){const old=mt.onBeforeCompile;mt.side=T.DoubleSide;mt.onBeforeCompile=(s,r)=>{old(s,r);s.uniforms.uTl=uT;
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aC1,aC2;attribute float aCt;varying vec4 vC1,vC2;varying float vCt;varying vec3 vVd,vM1,vM2;').replace('vTx=normalMatrix*(I*x);','vTx=normalMatrix*(I*x);vC1=aC1;vC2=aC2;vCt=aCt;vM1=normalMatrix*(I*aC1.xyz);vM2=normalMatrix*(I*aC2.xyz);vVd=vP-(cameraPosition-instanceMatrix[3].xyz)*I;');
  let f=s.fragmentShader;for(const k of['vP','vB','vN','vAO'])f=f.replace(new RegExp('\\b'+k+'\\b','g'),'p'+k.slice(1));
  f=f.replace('varying vec3 pP,vH,pN,pB,vTx,vTy;varying vec4 vI;varying float pAO;','varying vec3 vP,vH,vN,vB,vTx,vTy;varying vec4 vI;varying float vAO;varying vec4 vC1,vC2;varying float vCt;varying vec3 vVd,vM1,vM2;uniform float uTl;vec3 pP,pB,pN;float pAO,cap=0.;vec3 capN=vec3(0.,1.,0.);')
  .replace('void main() {',`void main() {
pP=vP;pB=vB;pN=vN;pAO=vAO;if(dot(vC1.xyz,vP)>vC1.w||dot(vC2.xyz,vP)>vC2.w)discard;
if(!gl_FrontFacing){vec3 c0=vP-vVd;float t=-1.,a=dot(vC1.xyz,vVd),b=dot(vC2.xyz,vVd);vec3 nn=vec3(0.);if(vC1.w<90.&&a<-1e-6){t=(vC1.w-dot(vC1.xyz,c0))/a;nn=vC1.xyz;capN=vM1;}if(vC2.w<90.&&b<-1e-6){float q=(vC2.w-dot(vC2.xyz,c0))/b;if(q>t){t=q;nn=vC2.xyz;capN=vM2;}}
 vec3 Q=c0+vVd*t;if(t<=0.||any(greaterThan(abs(Q),vH+.004)))discard;cap=1.;pP=Q;pB=vB+(Q-vP);vec3 m=abs(nn);pN=m.y>m.x&&m.y>m.z?vec3(0.,sign(nn.y),0.):m.x>m.z?vec3(sign(nn.x),0.,0.):vec3(0.,0.,sign(nn.z));pAO=0.;}`)
  .replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nif(cap>.5)normal=normalize(capN);')
  .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
if(cap>.5){float ag=max(0.,uTl-vCt),n=N3(pB.xz*1.7+pB.y).r,h=exp(-ag*(.34+.5*n));diffuseColor.rgb*=mix(.42,1.,smoothstep(6.,30.,ag));totalEmissiveRadiance+=(mix(vec3(.55,.035,.004),vec3(1.,.36,.06),smoothstep(.35,.95,h))*h*1.5+vec3(1.,.8,.5)*smoothstep(.86,1.,h))*(.55+.7*n);}`);s.fragmentShader=f};
 mt.customProgramCacheKey=()=>'matcoupe';return mt}
export function ombreCoupee(){const m=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide});m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aC1,aC2;varying vec4 vC1,vC2;varying vec3 vLp;').replace('#include <begin_vertex>','#include <begin_vertex>\nvLp=position*vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));vC1=aC1;vC2=aC2;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec4 vC1,vC2;varying vec3 vLp;').replace('void main() {','void main() {\nif(dot(vC1.xyz,vLp)>vC1.w||dot(vC2.xyz,vLp)>vC2.w)discard;')};return m}
