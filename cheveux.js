// Cheveux : 16 mèches guides simulées (inertie, longueur constante, collisions tête, cou et épaules, vent, souffle) ; chaque cheveu suit ses guides dans le shader.
import * as T from 'three';
import {QUAL} from './qualite.js';
const NG=16,NN=7,Y0=1.615,Y1=1.385,V=()=>new T.Vector3(),a=V(),b=V(),c=V(),m=new T.Matrix4(),mi=new T.Matrix4(),G=9.81;
export const CHEVEUX={actif:1};
export class Cheveux{
 constructor(mesh,os){this.mesh=mesh;this.os=os;const k=mesh.skeleton.bones.indexOf(os.head);this.bi=mesh.skeleton.boneInverses[k].clone().multiply(mesh.bindMatrix);
  // position de repos des guides : moyenne des vrais cheveux par secteur et par hauteur
  const P=mesh.geometry.attributes.position,S=new Float64Array(NG*NN*4);for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i),g=Math.floor((Math.atan2(x,z-.03)/6.28319+.5)*NG)%NG,t=(Y0-y)/(Y0-Y1)*(NN-1);if(t<-.6||t>NN)continue;const n=Math.min(NN-1,Math.max(0,Math.round(t))),q=(g*NN+n)*4;S[q]+=x;S[q+1]+=y;S[q+2]+=z;S[q+3]++}
  this.r=[];for(let g=0;g<NG;g++){let d=null;const A=(g+.5)/NG*6.28319-Math.PI;for(let n=0;n<NN;n++){const q=(g*NN+n)*4,w=S[q+3],y=Y0-(Y0-Y1)*n/(NN-1),p=w>6?new T.Vector3(S[q]/w,y,S[q+2]/w):d?d.clone().setY(y):new T.Vector3(Math.sin(A)*.09,y,.03+Math.cos(A)*.09);d=p;this.r.push(p)}}
  const n=NG*NN;this.p=Array.from({length:n},V);this.o=Array.from({length:n},V);this.w=Array.from({length:n},V);this.l=this.r.map((p,i)=>i%NN?p.distanceTo(this.r[i-1]):0);this.D=new Float32Array(NG*NN*4);this.tex=new T.DataTexture(this.D,NN,NG,T.RGBAFormat,T.FloatType);this.tex.needsUpdate=true;this.neuf=true;this.vents=[];this.t=0;this.vit=0;
  this.u={tH:{value:this.tex},hT:{value:0},hV:{value:0},hA:{value:0}};const mt=mesh.material,old=mt.onBeforeCompile;mt.onBeforeCompile=(s,r)=>{old?.call(mt,s,r);Object.assign(s.uniforms,this.u);
   s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
uniform sampler2D tH;uniform float hT,hV,hA;vec3 guide(float g,float n){float f=floor(n);return mix(texelFetch(tH,ivec2(int(min(f,${NN-1}.)),int(mod(g,${NG}.))),0).xyz,texelFetch(tH,ivec2(int(min(f+1.,${NN-1}.)),int(mod(g,${NG}.))),0).xyz,n-f);}`)
   .replace('#include <skinning_vertex>',`#include <skinning_vertex>
if(hA>0.){float hn=clamp((${Y0}-position.y)/${(Y0-Y1).toFixed(3)},0.,1.15)*${NN-1}.,hg=(atan(position.x,position.z-.03)/6.28319+.5)*${NG}.-.5,hs=fract(sin(floor(uv.x*97.)*12.99+position.x*3.)*437.5),hk=smoothstep(0.,1.2,hn);
 vec3 hd=mix(guide(floor(hg)+${NG}.,hn),guide(floor(hg)+${NG+1}.,hn),fract(hg));float ht=hn/${NN-1}.;transformed+=hd*hk*(.82+.36*hs)*hA;transformed+=vec3(sin(hT*7.+hs*40.+position.y*18.),.3*sin(hT*9.+hs*25.),cos(hT*6.+hs*31.+position.y*15.))*(.0007+.0050*hV)*ht*ht*hA;}`)};mt.customProgramCacheKey=()=>'cheveux';mt.needsUpdate=true}
 souffle(p,f){this.vents.push({p:p.clone(),f,t:0})}
 pas(dt,vent,sol){const u=this.u;this.t+=dt;u.hT.value=this.t;u.hA.value+=((CHEVEUX.actif&&QUAL.cheveux?1:0)-u.hA.value)*(1-Math.exp(-dt*8));if(!CHEVEUX.actif||!QUAL.cheveux){this.neuf=true;return}if(dt<1e-5)return;
  const H=this.os.head;m.multiplyMatrices(H.matrixWorld,this.bi);const{p,o,w,r,l}=this;let saut=0;for(let i=0;i<r.length;i++){a.copy(r[i]).applyMatrix4(m);if(!i)saut=a.distanceTo(w[0]);w[i].copy(a)}
  if(this.neuf||saut>.7){for(let i=0;i<r.length;i++){p[i].copy(w[i]);o[i].copy(w[i]);this.w[i].copy(w[i])}this.prec=w.map(x=>x.clone());this.neuf=false}
  // obstacles : crâne, cou, épaules, haut du dos
  const C=this.obs??=[[V(),.088],[V(),.057],[V(),.066],[V(),.066],[V(),.105]];C[0][0].set(0,1.632,.045).applyMatrix4(m);C[1][0].set(0,1.50,.012).applyMatrix4(m);this.os.upperarm_l.getWorldPosition(C[2][0]);this.os.upperarm_r.getWorldPosition(C[3][0]);a.copy(C[2][0]).add(C[3][0]).multiplyScalar(.5);C[2][0].lerp(a,.30);C[3][0].lerp(a,.30);this.os.spine_03.getWorldPosition(C[4][0]);C[4][0].lerp(a,.55);
  const bas=a.set(0,-1,0).transformDirection(m),gx=-bas.x*G*.75,gy=(-1-bas.y)*G*.75,gz=-bas.z*G*.75,n=Math.max(1,Math.min(6,Math.ceil(dt/.0085))),h=dt/n,am=Math.exp(-h*3.3);for(const x of this.vents)x.t+=dt;this.vents=this.vents.filter(x=>x.t<.5);let vm=0;
  const ra=vent.f*(.7+.5*Math.sin(this.t*1.7)+.35*Math.sin(this.t*4.3+1));
  for(let s=1;s<=n;s++){const k=s/n;for(let g=0;g<NG;g++)for(let j=0;j<NN;j++){const i=g*NN+j,q=b.copy(this.prec[i]).lerp(w[i],k);if(!j){p[i].copy(q);o[i].copy(q);continue}
    const t=j/(NN-1),rai=150*(1-t)**2+20;let fx=gx+(q.x-p[i].x)*rai,fy=gy+(q.y-p[i].y)*rai,fz=gz+(q.z-p[i].z)*rai;const so=Math.sin(g*2.1+this.t*3.1)*.5+1;fx+=vent.x*ra*so*3.2*t;fz+=vent.z*ra*so*3.2*t;
    for(const x of this.vents){c.copy(p[i]).sub(x.p);const d=c.length(),e=x.f*95/(1+d*d*.10)*Math.exp(-x.t*9)*t;c.multiplyScalar(e/(d||1));fx+=c.x;fy+=c.y+e*.25;fz+=c.z}
    const P=p[i],O=o[i],vx=(P.x-O.x)*am,vy=(P.y-O.y)*am,vz=(P.z-O.z)*am;O.copy(P);P.x+=vx+fx*h*h;P.y+=vy+fy*h*h;P.z+=vz+fz*h*h}
   for(let it=0;it<QUAL.cheveux;it++)for(let g=0;g<NG;g++)for(let j=1;j<NN;j++){const i=g*NN+j,P=p[i],A=p[i-1];a.copy(P).sub(A);const d=a.length()||1e-6;a.multiplyScalar(l[i]/d);if(j===1||it)P.copy(A).add(a);else{const e=b.copy(P).sub(A).sub(a).multiplyScalar(.5);P.sub(e);if(j>1)A.add(e)}
     for(const[x,R]of C){const rp=Math.min(R,w[i].distanceTo(x)*.97);c.copy(P).sub(x);const e=c.length();if(e<rp)P.copy(x).addScaledVector(c,rp/(e||1e-6))}}}
  // écart au repos, exprimé dans le repère du personnage
  mi.copy(this.mesh.matrixWorld).invert();const e=mi.elements;for(let i=0;i<p.length;i++){a.copy(p[i]).sub(w[i]);const L=a.length();if(L>.16)a.multiplyScalar(.16/L);this.D[i*4]=e[0]*a.x+e[4]*a.y+e[8]*a.z;this.D[i*4+1]=e[1]*a.x+e[5]*a.y+e[9]*a.z;this.D[i*4+2]=e[2]*a.x+e[6]*a.y+e[10]*a.z;vm=Math.max(vm,p[i].distanceTo(o[i])/Math.max(h,1e-3));this.prec[i].copy(w[i])}this.tex.needsUpdate=true;this.vit+=(Math.min(1,vm*.14+vent.f*.10)-this.vit)*(1-Math.exp(-dt*5));u.hV.value=this.vit;this.ecart=Math.max(...p.map((x,i)=>x.distanceTo(w[i])))}
}
