// Poussière de démolition : souffle, panache et nappe, portés par une grille d'air qui suit les vraies ouvertures de l'immeuble.
import * as T from 'three';

// ---------- réglages exposés (modifiables à chaud, voir aussi le menu du jeu)
export const REGLAGES={
 densite:1,        // quantité de poussière produite (0 à 2)
 dissipation:1,    // vitesse à laquelle elle s'efface (0,3 = très persistante, 3 = brève)
 vent:.35,         // force du vent dehors, en m/s
 ventAngle:70,     // direction vers laquelle il souffle, en degrés (0 = vers la droite de la façade, 90 = vers le joueur)
 graviteFines:1,   // vitesse de chute des particules fines (0 = flotte sans fin)
 turbulence:1,chaleur:1,souffle:1,opacite:1,voile:1,
 plafond:500,      // nombre maximal de nuages à l'écran
 surface:12,       // surface dessinée maximale, en nombre d'écrans superposés
 resolution:.5};   // finesse du calque de poussière par rapport à l'écran

const rnd=(a=1)=>(Math.random()-.5)*2*a,cl=(x,a,b)=>x<a?a:x>b?b:x,ss=(a,b,x)=>{x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const R=REGLAGES,col=new T.Color(),BETON=new T.Color(0xcdc3b2);

// ================= AIR : une case par pièce et par étage, plus une marge dehors =================
const GX=11,GY=7,GZ=9,NC=GX*GY*GZ,S=[2.7,2.8,2.7],O=[-14.85,0,-9.45],SUB=5,PAS=[1,GX,GX*GY],DIM=[GX,GY,GZ];
const id=(i,j,k)=>i+GX*(j+GY*k);
class Air{
 constructor(){const f=()=>new Float32Array(NC);this.P=f();this.D=f();this.C=f();this.D2=f();this.C2=f();this.U=[f(),f(),f()];this.ouv=[f(),f(),f()];this.mq=[new Int32Array(NC),new Int32Array(NC),new Int32Array(NC)];this.ca=[f(),f(),f()];this.cb=[f(),f(),f()];
  this.L=[f(),f()];this.tr=[f().fill(1),f().fill(1)];this.vis=f();this.sale=true;this.tM=0;this.tL=0;this.calme=true;this.v=[0,0,0];
  this.ded=new Uint8Array(NC);for(let k=0;k<GZ;k++)for(let j=0;j<GY;j++)for(let i=0;i<GX;i++)this.ded[id(i,j,k)]=i>=3&&i<8&&k>=2&&k<5&&j<5?1:0}
 vide(){for(const a of[this.P,this.D,this.C,...this.U,this.vis])a.fill(0);for(const a of this.tr)a.fill(1);this.sale=true;this.calme=true}
 cas(x,y,z){const i=Math.floor((x-O[0])/S[0]),j=Math.floor(y/S[1]),k=Math.floor((z-O[2])/S[2]);return i<0||j<0||k<0||i>=GX||j>=GY||k>=GZ?-1:id(i,j,k)}
 // part ouverte de chaque cloison, mesurée sur 5 x 5 points d'après les morceaux encore debout
 mesure(pcs){const X=['x','y','z'];for(const m of this.mq)m.fill(0);
  for(const p of pcs){if(p.st!==0)continue;for(let a=0;a<3;a++){const pa=p.p[X[a]],K=Math.round((pa-O[a])/S[a]);if(K<1||K>=DIM[a]||Math.abs(pa-O[a]-K*S[a])-p.h[X[a]]>.25)continue;
    const b=(a+1)%3,c=(a+2)%3,db=S[b]/SUB,dc=S[c]/SUB,pb=p.p[X[b]]-O[b],pc=p.p[X[c]]-O[c],hb=p.h[X[b]],hc=p.h[X[c]];
    const b0=Math.max(0,Math.ceil((pb-hb)/db-.5)),b1=Math.min(DIM[b]*SUB-1,Math.floor((pb+hb)/db-.5)),c0=Math.max(0,Math.ceil((pc-hc)/dc-.5)),c1=Math.min(DIM[c]*SUB-1,Math.floor((pc+hc)/dc-.5));
    for(let u=b0;u<=b1;u++)for(let w=c0;w<=c1;w++){const n=(K-1)*PAS[a]+(u/SUB|0)*PAS[b]+(w/SUB|0)*PAS[c];this.mq[a][n]|=1<<(u%SUB+SUB*(w%SUB))}}}
  for(let a=0;a<3;a++)for(let n=0;n<NC;n++){const m=this.mq[a][n];if(!m){this.ouv[a][n]=1;this.ca[a][n]=this.cb[a][n]=.5;continue}let q=0,x=0,y=0;for(let i=0;i<25;i++)if(!(m>>i&1)){q++;x+=i%SUB+.5;y+=(i/SUB|0)+.5}this.ouv[a][n]=q/25;this.ca[a][n]=q?x/q/SUB:.5;this.cb[a][n]=q?y/q/SUB:.5}}
 souffle(x,y,z,p,r=1){const c=this.cas(x,y,z);if(c<0)return;this.P[c]=Math.min(70,this.P[c]+p*r);this.calme=false}
 poudre(x,y,z,d,chaud=0){const c=this.cas(x,y,z);if(c<0)return;this.D[c]=Math.min(6,this.D[c]+d);this.C[c]=Math.min(3,this.C[c]+chaud);this.calme=false}
 pas(dt,bat,lampes){if(this.calme)return;
  if(this.sale&&(this.tM-=dt)<=0){this.sale=false;this.tM=.12;this.mesure(bat.pcs)}
  const{P,D,C,U,ouv}=this,n=dt>.022?Math.ceil(dt/.017):1,h=dt/n,va=R.ventAngle*Math.PI/180,W=[Math.cos(va)*R.vent,0,Math.sin(va)*R.vent];
  for(let s=0;s<n;s++){
   for(let a=0;a<3;a++){const u=U[a],o=ouv[a],q=PAS[a],w=W[a],fr=Math.exp(-2.4*h);for(let c=0;c<NC;c++){const k=(c/q|0)%DIM[a],bord=k===DIM[a]-1,e=bord?-1:c+q;if(o[c]<=0){u[c]=0;continue}
     let v=(u[c]+(P[c]-(bord?0:P[e]))*18*h);const out=!this.ded[c]&&(bord||!this.ded[e]);v=out?w+(v-w)*fr:v*fr+w*.12*h*o[c];if(a===1)v+=(C[c]+(bord?0:C[e]))*.5*1.7*R.chaleur*h;u[c]=cl(v,-22,22)}}
   for(let c=0;c<NC;c++){let d=0;for(let a=0;a<3;a++){const q=PAS[a],k=(c/q|0)%DIM[a];d+=U[a][c]*ouv[a][c];if(k>0)d-=U[a][c-q]*ouv[a][c-q]}P[c]=(P[c]-d*18*h)*(1-3*h);const i=c%GX,j=(c/GX|0)%GY,k=c/(GX*GY)|0;if(!i||i===GX-1||j===GY-1||!k||k===GZ-1)P[c]*=.75}}
  // transport de la poussière et de la chaleur
  let act=0;const D2=this.D2,C2=this.C2;D2.set(D);C2.set(C);
  for(let a=0;a<3;a++){const u=U[a],o=ouv[a],q=PAS[a];for(let c=0;c<NC;c++){if(o[c]<=0)continue;const k=(c/q|0)%DIM[a],bord=k===DIM[a]-1,e=c+q,f=cl(u[c]*o[c]*dt/S[a],-.15,.15),src=f>0?c:bord?-1:e;
    if(src>=0){const x=Math.abs(f)*D[src],y=Math.abs(f)*C[src];D2[src]-=x;C2[src]-=y;const t=f>0?(bord?-1:e):c;if(t>=0){D2[t]+=x;C2[t]+=y}}
    if(!bord){const g=.16*o[c]*dt*(D[c]-D[e]);D2[c]-=g;D2[e]+=g}}}
  const ed=Math.exp(-dt*.035*R.dissipation),ec=Math.exp(-dt*.55),g=R.graviteFines*.03*dt;
  for(let c=0;c<NC;c++){let d=D2[c]*(this.ded[c]?ed:Math.exp(-dt*.12*R.dissipation));if(c%(GX*GY)>=GX){const x=d*g*ouv[1][c-GX];d-=x;D2[c-GX]+=x}else d-=d*g;D[c]=d>1e-4?d:0;C[c]=C2[c]*ec;act+=D[c]+Math.abs(P[c])*.05}
  if(act<.01)this.calme=true;
  // lumière qui parvient à chaque case à travers la poussière et les ouvertures
  if((this.tL-=dt)<=0){this.tL=.1;for(let l=0;l<2;l++){const p=lampes[l],L=this.L[l];for(let c=0;c<NC;c++){const i=c%GX,j=(c/GX|0)%GY,k=c/(GX*GY)|0;let x=O[0]+(i+.5)*S[0],y=(j+.5)*S[1],z=O[2]+(k+.5)*S[2],dx=p.x-x,dy=p.y-y,dz=p.z-z,m=2.2/Math.hypot(dx,dy,dz),t=D[c]*.35,o=1,I=[i,j,k],q=c;dx*=m;dy*=m;dz*=m;for(let s=0;s<5;s++){x+=dx;y+=dy;z+=dz;const e=this.cas(x,y,z);if(e<0)break;if(e!==q){const N=[e%GX,(e/GX|0)%GY,e/(GX*GY)|0];for(let a=0;a<3;a++)if(N[a]!==I[a])o*=.12+.88*ouv[a][N[a]>I[a]?q:Math.max(0,q-PAS[a])];I=N;q=e}t+=D[e]}const e=Math.exp(-t*.42),v=e*o;this.tr[l][c]+=(e-this.tr[l][c])*.4;L[c]+=(v-L[c])*.4}}}}
 // vitesse de l'air au point donné, attirée vers le centre des ouvertures traversées
 vent(x,y,z){const V=this.v,c=this.cas(x,y,z),va=R.ventAngle*Math.PI/180;if(c<0||this.calme){V[0]=Math.cos(va)*R.vent;V[1]=0;V[2]=Math.sin(va)*R.vent;return c}
  const p=[(x-O[0])/S[0],y/S[1],(z-O[2])/S[2]];V[0]=V[1]=V[2]=0;for(let a=0;a<3;a++){const f=p[a]-Math.floor(p[a]),q=PAS[a],k=Math.floor(p[a]),A=k>0?this.U[a][c-q]*ss(0,.12,this.ouv[a][c-q]):0,B=this.U[a][c]*ss(0,.12,this.ouv[a][c]);V[a]+=A+(B-A)*f;
   const e=f>.5?c:k>0?c-q:-1,u=f>.5?B:-A;if(e>=0&&u>.15&&this.ouv[a][e]<.95&&this.ouv[a][e]>0){const b=(a+1)%3,d=(a+2)%3,g=Math.min(1.6,u)*1.3;V[b]+=(this.ca[a][e]-p[b]+Math.floor(p[b]))*S[b]*g;V[d]+=(this.cb[a][e]-p[d]+Math.floor(p[d]))*S[d]*g}}return c}
 bloque(a,c,x,y,z){const p=[(x-O[0])/S[0]*SUB,y/S[1]*SUB,(z-O[2])/S[2]*SUB],b=(a+1)%3,d=(a+2)%3,u=((Math.floor(p[b])%SUB)+SUB)%SUB,w=((Math.floor(p[d])%SUB)+SUB)%SUB;return this.mq[a][c]>>(u+SUB*w)&1}
 lis(F,x,y,z,def){const X=(x-O[0])/S[0]-.5,Y=y/S[1]-.5,Z=(z-O[2])/S[2]-.5,i=Math.floor(X),j=Math.floor(Y),k=Math.floor(Z),a=X-i,b=Y-j,c=Z-k;let r=0;for(let n=0;n<8;n++){const I=i+(n&1),J=Math.max(0,j+(n>>1&1)),K=k+(n>>2);r+=(I<0||J>=GY||K<0||I>=GX||K>=GZ?def:F[id(I,J,K)])*(n&1?a:1-a)*(n>>1&1?b:1-b)*(n>>2?c:1-c)}return r}
}

// ================= ATLAS : quatre nuages déchirés en bruit fBM, relief précalculé =================
function atlas(){const n=512,h=256,P=new Uint8Array(65536);for(let i=0;i<65536;i++)P[i]=Math.random()*256;
 const g=(x,y)=>P[(x&255)+((y&255)<<8)]/255,N=(x,y)=>{const i=Math.floor(x),j=Math.floor(y);let a=x-i,b=y-j;a=a*a*(3-2*a);b=b*b*(3-2*b);return(g(i,j)*(1-a)+g(i+1,j)*a)*(1-b)+(g(i,j+1)*(1-a)+g(i+1,j+1)*a)*b};
 const F=(x,y,o)=>{let s=0,a=.5,t=0;for(let i=0;i<o;i++){s+=a*N(x,y);t+=a;x=x*2.03+17.1;y=y*2.03+9.7;a*=.55}return s/t},B=(x,y,o)=>{let s=0,a=.5,t=0;for(let i=0;i<o;i++){s+=a*(1-Math.abs(N(x,y)*2-1));t+=a;x=x*2.07+5.3;y=y*2.07+31.7;a*=.52}return s/t}; // B : bourrelets de chou-fleur
 const H=new Float32Array(n*n),D=new Uint8Array(n*n*4);
 for(let q=0;q<4;q++){const ox=(q&1)*h,oy=(q>>1)*h,sx=q*41+3,sy=q*23+7;for(let y=0;y<h;y++)for(let x=0;x<h;x++){let u=x/h*2-1,v=y/h*2-1;const wx=F(u*1.6+sx,v*1.6+sy,3)-.5,wy=F(u*1.6+sx+50,v*1.6+sy+20,3)-.5,X=u+wx*.85,Y=v+wy*.85,r=Math.hypot(X*(1+.25*Math.sin(q*2.1)),Y),bo=B(X*2.3+sx,Y*2.3+sy,5),f=F(X*4.2+sx,Y*4.2+sy,5);
    const bord=1-ss(.70,.97,Math.hypot(u,v));H[(oy+y)*n+ox+x]=cl((1.02-r*1.12)+(bo-.55)*1.05+(f-.5)*.75,0,1)*bord}}
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=y*n+x,a=(H[y*n+Math.max(0,x-2)]-H[y*n+Math.min(n-1,x+2)])*3.2,b=(H[Math.max(0,y-2)*n+x]-H[Math.min(n-1,y+2)*n+x])*3.2,l=Math.hypot(a,b,1);D[i*4]=H[i]*255;D[i*4+1]=127+a/l*127;D[i*4+2]=127+b/l*127;D[i*4+3]=255}
 const t=new T.DataTexture(D,n,n);t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true;return t}

// ================= NUAGES =================
const NM=560,SEG=[[0,120],[120,390],[390,NM]]; // souffle, panache, nappe
const CH=['x','y','z','vx','vy','vz','t','l','s0','s1','lim','a','r','g','b','rot','w','seed','ch','sol','fr','plat','li0','li1'];
const VS=`attribute vec4 iP,iC,iR,iL;attribute vec3 iV;uniform vec3 l0,l1,fp;uniform float fi;varying vec2 vU,vR,vV;varying vec4 vC;varying vec4 vI;varying vec3 vL0,vL1;varying vec4 vF,vM;varying float vZ,vS;uniform mat4 iv,m2;
void main(){vec4 c=viewMatrix*vec4(iP.xyz,1.);vec2 q=position.xy;vU=q;float s=sin(iR.x),k=cos(iR.x);vR=vec2(k,s);vec3 up=viewMatrix[1].xyz;q*=iP.w;q.y*=mix(1.,iL.z,up.y*up.y);vec3 v=mat3(viewMatrix)*iV;float l=length(v.xy);vec2 a=l>.001?v.xy/l:vec2(1.,0.);q+=a*dot(q,a)*iL.w;
 vec3 o=c.xyz;c.xy+=q;vC=iC;vC.a*=smoothstep(.35,1.9,-o.z);vZ=-c.z;vS=iP.w;vV=c.xy/max(.05,-c.z);vI=vec4(iR.yzw,0.);vec3 d=normalize(c.xyz),p0=normalize((viewMatrix*vec4(l0,1.)).xyz-o),p1=normalize((viewMatrix*vec4(l1,1.)).xyz-o);
 vL0=p0;vL1=p1;vI.w=pow(max(dot(d,p0),0.),5.)*iL.x;vec3 f=(viewMatrix*vec4(fp,1.)).xyz-o;float e=dot(f,f);vF=vec4(normalize(f),fi/(1.2+e)*(.35+pow(max(dot(d,normalize(f)),0.),3.)*1.6));vL0*=iL.x;vL1*=iL.y;vL1*=1.+1.4*pow(max(dot(d,p1),0.),5.);vec4 W=iv*c;vM=m2*W;gl_Position=projectionMatrix*c;}`;
const FS=`#include <packing>
uniform sampler2D s2;varying vec4 vM;float omb(sampler2D s,vec4 q){vec3 p=q.xyz/q.w;if(q.w<0.||p.x<0.||p.x>1.||p.y<0.||p.y>1.||p.z>1.)return 1.;return step(p.z-.0004,unpackRGBAToDepth(texture2D(s,p.xy)));}
uniform sampler2D tA,tN,tD;uniform vec2 res,nf;uniform vec3 k0,k1,am,fc;uniform float t,op;varying vec2 vU,vR,vV;varying vec4 vC,vI,vF;varying vec3 vL0,vL1;varying float vZ,vS;
void main(){float rr=dot(vU,vU);if(rr>1.)discard;
 float z=texture2D(tD,gl_FragCoord.xy/res).r;z=nf.x*nf.y/(nf.y-z*(nf.y-nf.x));float so=clamp((z-vZ)/(.22+vS*.42),0.,1.);if(so<=0.)discard;
 vec2 pr=vec2(vU.x*vR.x-vU.y*vR.y,vU.x*vR.y+vU.y*vR.x),g=pr*vS+vI.z*vec2(37.,91.);vec3 m=texture2D(tN,g*.055+t*vec2(.0035,-.0022)).rgb,f=texture2D(tN,g*.31-t*.006).rgb,gr=texture2D(tN,g*.95+7.).rgb;
 vec2 p=vU+(m.gb-.5)*.5;p=vec2(p.x*vR.x-p.y*vR.y,p.x*vR.y+p.y*vR.x);vec3 a=texture2D(tA,(clamp(p*.5+.5,.01,.99)+vec2(mod(vI.x,2.),floor(vI.x*.5)))*.5).rgb;
 float d=a.r*(.50+1.0*m.r)*(.78+.26*f.r+.22*gr.r);float al=smoothstep(vI.y,vI.y+.34,d);al*=vC.a*so*op*smoothstep(1.,.72,rr);if(al<.004)discard;
 vec2 n2=(a.gb*2.-1.)*1.15+(f.gb-.5)*.55+(gr.gb-.5)*.60;n2=vec2(n2.x*vR.x+n2.y*vR.y,-n2.x*vR.y+n2.y*vR.x);vec3 n=normalize(vec3(vU*.75+n2,.56));
 float e0=omb(s2,vM);float coeur=smoothstep(.16,1.05,d),w0=max(0.,dot(n,vL0)*.62+length(vL0)*.30)*mix(.25,1.30,e0),w1=max(0.,dot(n,vL1)*.62+length(vL1)*.30);
 vec3 b=vC.rgb*mix(vec3(1.),vec3(.60,.585,.575),smoothstep(.50,.72,m.r+(f.r-.5)*.4)*.75);
 vec3 c=b*(am*(.62+.45*n.y)+k0*w0+k1*w1);c*=mix(1.10,.60,coeur)*(.86+.28*gr.r);
 c+=vC.rgb*k0*vI.w*e0*1.5*(1.-coeur)*(1.-al*.6)*.75;                               // liseré à contre-jour
 c+=vC.rgb*fc*vF.w*(.45+.75*max(0.,dot(n,vF.xyz)))*mix(1.25,.5,coeur);     // explosions et arcs vus à travers le nuage
 gl_FragColor=vec4(c*al,al);}`;
const FC=`uniform sampler2D tP,tD,tN;uniform vec2 nf;uniform vec3 vc;uniform float vd,t,asp;varying vec2 u;
void main(){vec4 p=texture2D(tP,u);float z=texture2D(tD,u).r;z=nf.x*nf.y/(nf.y-z*(nf.y-nf.x));
 float m=texture2D(tN,u*vec2(asp,1.)*.10+t*vec2(.006,.002)).r,v=vd>.001?(1.-exp(-vd*(.55+.9*m)*min(z,14.))):0.;v=min(v,.62);p.rgb+=vc*(.8+.4*m)*v*(1.-p.a);p.a+=v*(1.-p.a); // voile de la caméra
 if(p.a<.003)discard;vec3 c=p.rgb/p.a;c=c*(1.+c*.12)/(1.+c*.62);c=pow(max(c,0.),vec3(1./2.2));float g=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5)-.5;gl_FragColor=vec4((c+g*.012)*p.a,p.a);}`;

export class Poussiere{
 constructor(sc,r,cam,o){Object.assign(this,{sc,r,cam},o);this.air=new Air();this.n=0;this.t=0;this.q=1;this.kf=1;this.src=[];this.seau=30;this.p={};for(const k of CH)this.p[k]=new Float32Array(NM);this.ord=new Uint16Array(NM);this.cle=new Float32Array(NM);this.voileD=0;this.lent=new Uint8Array(NM); // lent : apparition progressive
  const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);this.at={};for(const[k,z]of[['iP',4],['iC',4],['iR',4],['iL',4],['iV',3]])g.setAttribute(k,this.at[k]=new T.InstancedBufferAttribute(new Float32Array(NM*z),z).setUsage(T.DynamicDrawUsage));g.instanceCount=0;this.g=g;
  const hf=r.capabilities.isWebGL2&&(r.extensions.has('EXT_color_buffer_float')||r.extensions.has('EXT_color_buffer_half_float'));
  this.rd=new T.WebGLRenderTarget(4,4,{minFilter:T.NearestFilter,magFilter:T.NearestFilter});this.rd.depthTexture=new T.DepthTexture(4,4,T.UnsignedIntType);this.rp=new T.WebGLRenderTarget(4,4,{type:hf?T.HalfFloatType:T.UnsignedByteType,depthBuffer:false});
  const nf={value:new T.Vector2(cam.near,cam.far)},tD={value:this.rd.depthTexture},t={value:0},V=()=>({value:new T.Vector3()});this.u={tA:{value:atlas()},tN:o.tN,tD,nf,t,res:{value:new T.Vector2()},s2:{value:null},m2:{value:new T.Matrix4()},iv:{value:new T.Matrix4()},l0:V(),l1:V(),k0:V(),k1:V(),am:V(),fp:V(),fc:V(),fi:{value:0},op:{value:1}};
  this.m=new T.Mesh(g,new T.ShaderMaterial({uniforms:this.u,vertexShader:VS,fragmentShader:FS,transparent:true,depthTest:false,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor}));this.m.frustumCulled=false;this.sp=new T.Scene();this.sp.add(this.m);
  // calque plein écran, dessiné dans la scène avant les flammes
  this.bl=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1);this.bl.needsUpdate=true;this.uc={tP:{value:this.rp.texture},tD,tN:o.tN,nf,vc:V(),vd:{value:0},t,asp:{value:2}};this.cal=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:this.uc,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:FC,transparent:true,depthTest:false,depthWrite:false,toneMapped:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor}));this.cal.frustumCulled=false;this.cal.renderOrder=4;this.cal.visible=false;sc.add(this.cal);
  this.sd=new T.Scene();this.sd.matrixWorldAutoUpdate=false;this.sd.overrideMaterial=new T.MeshBasicMaterial({colorWrite:false,side:T.DoubleSide})}
 vide(){this.p.l.fill(0);this.src.length=0;this.air.vide();this.voileD=0;this.g.instanceCount=0;this.viv=0}

 // ---- émission
 naît(c,x,y,z,vx,vy,vz,l,s0,s1,a,k,o){const p=this.p,[d,f0]=SEG[c],f=d+Math.max(8,Math.floor((f0-d)*Math.min(1,R.plafond/NM)*this.q));let i=-1,m=-1;for(let n=d;n<f;n++){if(p.l[n]<=0){i=n;break}const u=p.t[n]/p.l[n];if(u>m){m=u;i=n}}
  this.lent[i]=0;p.x[i]=x;p.y[i]=y;p.z[i]=z;p.vx[i]=vx;p.vy[i]=vy;p.vz[i]=vz;p.t[i]=0;p.l[i]=l;p.s0[i]=s0;p.s1[i]=s1;p.lim[i]=9;p.a[i]=a;const n=.82+Math.random()*.36;p.r[i]=k.r*n;p.g[i]=k.g*n;p.b[i]=k.b*n;p.rot[i]=Math.random()*6.3;p.w[i]=rnd(c?.10:.5);p.seed[i]=Math.random();p.ch[i]=o?.ch||0;p.sol[i]=o?.sol||0;p.fr[i]=o?.fr??3;p.plat[i]=o?.plat||1;p.li0[i]=p.li1[i]=-1;return i}
 // teinte : béton pulvérisé, un quart de la couleur du matériau, parfois plus sèche ou plus sombre
 teinte(c,part=.26){col.copy(BETON);if(c)col.lerp(c.isColor?c:T_c.set(c),part);const h=Math.random();if(h<.22)col.multiplyScalar(.62);else if(h>.80)col.lerp(BLANC,.28);return col}
 // impact d'explosion. b : bilan de la casse {m: tonnes, s: surface de fracture m2, e: épaisseur m, c: couleur moyenne}
 impact(P,E,axe,b){const M=b?.m||0,Sf=b?.s||0,ep=b?.e||0,q=cl((.34*E+.42*Math.sqrt(M)+.075*Math.sqrt(Sf))*(.72+Math.min(.6,ep)*.7),.22,2.1)*Math.sqrt(R.densite),A=this.air,n=axe?.n?V1.copy(axe.n).normalize():V1.set(0,1,0),dir=!!axe?.n,sol=P.y<.7,x=P.x,y=P.y,z=P.z,cc=b?.c||null;if(R.densite<=0)return;this.dern={E,m:M,s:Sf,e:ep,q};A.sale=true;A.tM=0;
  // air : surpression des deux côtés de la paroi touchée
  const pr=26*E*R.souffle;A.souffle(x-n.x*1.4,Math.max(.3,y-n.y),z-n.z*1.4,pr);A.souffle(x+n.x*1.3,Math.max(.3,y+n.y),z+n.z*1.3,pr*.55);const pd=q*(.35+M*.8);A.poudre(x-n.x*1.4,Math.max(.3,y),z-n.z*1.4,pd,.9*E);A.poudre(x+n.x*1.2,Math.max(.3,y),z+n.z*1.2,pd*.55,.7*E);
  // 1. souffle : anneau dans le plan de la paroi, plus un cône qui revient vers le tireur
  V2.set(Math.abs(n.y)>.8?1:0,Math.abs(n.y)>.8?0:1,0).cross(n).normalize();V3.copy(n).cross(V2);const N=Math.round((13+15*q)*this.q),v0=(9+8.5*E)*R.souffle;
  for(let i=0;i<N;i++){const an=(i+Math.random()*.8)/N*6.283,c=Math.cos(an),s=Math.sin(an),f=v0*(.62+Math.random()*.55),k=.18+Math.random()*.38;this.naît(0,x+n.x*.25+(V2.x*c+V3.x*s)*.35,Math.max(.12,y+n.y*.25+(V2.y*c+V3.y*s)*.35),z+n.z*.25+(V2.z*c+V3.z*s)*.35,(V2.x*c+V3.x*s+n.x*k)*f,(V2.y*c+V3.y*s+n.y*k)*f,(V2.z*c+V3.z*s+n.z*k)*f,.34+Math.random()*.26,.35,1.0+.65*q+Math.random()*.5,.62,this.teinte(cc,.18),{fr:7.5,ch:.2})}
  if(dir)for(let i=0;i<N*.5;i++){const f=v0*(.35+Math.random()*.75);this.naît(0,x+n.x*.3,y,z+n.z*.3,n.x*f+rnd(f*.34),n.y*f+rnd(f*.34)+.6,n.z*f+rnd(f*.34),.36+Math.random()*.3,.4,1.2+.7*q,.6,this.teinte(cc,.18),{fr:6.5,ch:.3})}
  // 2. panache : la paroi pulvérisée continue de cracher sa poussière, dehors et dans la pièce derrière
  const base={x,y,z,n:n.clone(),c:cc&&T_c.copy(cc).clone(),r:.35+.45*q,E};this.src.push({...base,k:1,cote:1,N:(5+15*q),t:-.10,d:.55+.5*q,q});if(dir||!sol)this.src.push({...base,k:1,cote:-1,N:(4+13*q),t:-.06,d:.5+.6*q,q});else this.src.push({...base,k:1,cote:1,N:4+6*q,t:-.1,d:.8,q});
  // 3. nappe : ce qui retombe au pied de la façade
  this.src.push({...base,k:2,cote:1,N:(3+8*q),t:-1.5-Math.min(3,y*.22),d:2.6+q*1.4,q});if(this.src.length>46)this.src.splice(0,this.src.length-46)}
 // une paroi cède ou s'écrase : bouffée proportionnelle à sa masse, dans la limite du seau
 rupture(x,y,z,r,m,c,f=1){const n=Math.min(6,(.8+Math.sqrt(m)*2.0)*f*R.densite);this.air.poudre(x,y,z,Math.min(.8,m*.30)*R.densite,.05);for(let i=0;i<n;i++){if((this.seau-=1)<0)return;this.naît(1,x+rnd(r),Math.max(.15,y+rnd(r*.5)),z+rnd(r),rnd(1.7)*f,rnd(.5)+.35,rnd(1.7)*f,3+Math.random()*3.4,.45+r*.3,1.5+r*.55+Math.random()*.9,.46,this.teinte(c),{fr:2.6,ch:.10})}}
 // gros choc au sol pendant l'effondrement : vague basse qui chasse vers l'extérieur
 choc(x,y,z,f){f=Math.min(2,f);this.air.poudre(x,y,z,.5*f*R.densite,.08);this.air.souffle(x,y,z,7*f*R.souffle);const n=(4+5*f)*R.densite;for(let i=0;i<n;i++){if((this.seau-=1)<0)return;const a=Math.random()*6.283,v=(3+Math.random()*5)*Math.sqrt(f),bas=y<2.4;this.naît(bas&&i%2?2:1,x+Math.cos(a)*.8,bas?.35+Math.random()*.7:y+rnd(.8),z+Math.sin(a)*.8,Math.cos(a)*v,.3+Math.random()*1.1,Math.sin(a)*v,bas&&i%2?16+Math.random()*14:4.5+Math.random()*4,.8,2.4+f*.9+Math.random(),bas&&i%2?.30:.48,this.teinte(null),{fr:1.5,ch:.06,plat:bas&&i%2?.55:1})}}
 // un bloc touche le sol ou rebondit : micro-bouffée
 rebond(x,y,z,m,dv,c){const e=cl(Math.sqrt(m)*dv*.24,.12,1.3)*R.densite;if(e<.05||(this.seau-=.8)<0)return;const n=1+Math.min(4,e*4)|0;for(let i=0;i<n;i++){const a=Math.random()*6.283,v=.6+e*2.4*Math.random();this.naît(1,x+Math.cos(a)*.12,Math.max(.1,y),z+Math.sin(a)*.12,Math.cos(a)*v,.25+Math.random()*.5*e,Math.sin(a)*v,1.3+Math.random()*1.6+e,.14+e*.18,.55+e*1.1,.34+.12*e,this.teinte(c),{fr:3.4,ch:.03,plat:.8})}this.nreb=(this.nreb||0)+1}
 // balle dans un mur : un petit jet qui s'écrase aussitôt dans l'air
 tir(p,n,c,f=1){for(let i=0;i<2;i++){if(i&&(this.viv>300||Math.random()>.35*f))break;const v=(.9+Math.random()*1.5)*(i?.5:1)*Math.sqrt(f);this.naît(1,p.x+n.x*.04,p.y+n.y*.04,p.z+n.z*.04,n.x*v+rnd(.28),n.y*v+.12+Math.random()*.25,n.z*v+rnd(.28),.55+Math.random()*.75+f*.35,.03,(.13+Math.random()*.16)*(.6+f*.6),.20+.08*Math.min(2,f),this.teinte(c,.38),{fr:5.5,ch:.015})}}
 trainee(x,y,z,c){if((this.seau-=.7)<0)return;this.naît(1,x+rnd(.3),y,z+rnd(.3),rnd(.4),-.4,rnd(.4),1.4+Math.random()*1.4,.35,1.4+Math.random()*.6,.24,this.teinte(c),{fr:2})}
 bouffee(x,y,z,r,n,f=1){this.rupture(x,y,z,Math.min(2.6,r),n*.05,null,Math.min(1.8,f))}
 // vitres soufflées par la surpression : l'air se crée de nouvelles sorties
 vitres(bat,dt){if(this.air.calme)return;const P=this.air.P;let m=0;for(let c=0;c<NC;c++)if(P[c]>m)m=P[c];if(m<2.6)return;for(const g of bat.glass){if(g.st!==0)continue;const a=g.h.x<g.h.z?0:2,K=Math.round((g.p[a?'z':'x']-O[a])/S[a]),x=g.p.x,y=g.p.y,z=g.p.z,c0=a?this.air.cas(x,y,O[2]+(K-.5)*S[2]):this.air.cas(O[0]+(K-.5)*S[0],y,z);if(c0<0)continue;const d=Math.abs(P[c0]-P[c0+PAS[a]]);if(d>2.6&&Math.random()<(d-2)*.09){{const k=Math.random()<.5?-.5:.5;bat.chocVitre(g,{x:g.p.x+(a?0:0)+(g.h.x>g.h.z?k*g.h.x:0),y:g.p.y+(Math.random()-.5)*g.h.y,z:g.p.z+(g.h.x>g.h.z?0:k*g.h.z),distanceTo(c){return Math.hypot(this.x-c.x,this.y-c.y,this.z-c.z)}},.06,null)}this.nvit=(this.nvit||0)+1}}}
 // une masse d'étages qui descend chasse l'air sous elle
 piston(bat,dt){if((this.tp=(this.tp||0)-dt)>0)return;this.tp=.1;for(const k of bat.cl){const l=k.b.linvel(),vh=Math.hypot(l.x,l.z),vt=Math.hypot(vh,l.y);
   // bloc qui bascule ou glisse : il soulève une nappe devant et autour de lui
   if(k.pcs.size>3&&vt>1.4&&k.p.y<8&&Math.random()<Math.min(.95,vt*.16)*R.densite&&(this.seau-=.6)>0){const L=1.2+Math.min(3.5,Math.sqrt(k.pcs.size)*.55),a=Math.random()*6.283,n=k.pcs.size>18?3:1;for(let i=0;i<n;i++){const b=a+i*2.1,ux=(l.x*.6+Math.cos(b)*1.6)/(vh*.6+1.6),uz=(l.z*.6+Math.sin(b)*1.6)/(vh*.6+1.6);this.naît(i%2?1:2,k.p.x+ux*L,.4+Math.random()*1.1,k.p.z+uz*L,ux*(1.5+vh*.7),.4,uz*(1.5+vh*.7),i%2?6+Math.random()*4:16+Math.random()*13,1.0,3.0+Math.random()*1.4,i%2?.42:.32,this.teinte(null),{fr:1.1,ch:.05,plat:i%2?1:.65})}}
   if(k.pcs.size<18)continue;if(l.y>-1.2)continue;const p=k.p,f=Math.min(6,-l.y)*R.souffle;for(let i=0;i<5;i++){const x=cl(p.x+rnd(6),-6,6),z=cl(p.z+rnd(3.6),-3.6,3.6);this.air.souffle(x,.8+Math.random()*2.4,z,f*1.5);this.air.poudre(x,1.2,z,.12*R.densite)}}}

 maj(dt,bat){this.t+=dt;const A=this.air,p=this.p;this.seau=Math.min(34*this.q,this.seau+dt*52*this.q);this.piston(bat,dt);this.vitres(bat,dt);A.pas(dt,bat,this.lampes.map(l=>l.position));
  for(let i=this.src.length;i--;){const s=this.src[i],t0=s.t;s.t+=dt;if(s.t<0)continue;if(s.t>s.d){this.src.splice(i,1);continue}s.reste=(s.reste||0)+s.N*this.q*dt/s.d*(1.7-1.4*s.t/s.d)*1.12;const n=s.n;while(s.reste>=1){s.reste--;const c=s.cote,k=1-s.t/s.d;
    if(s.k===1){const v=(1.1+2.6*s.E*k)*(.4+Math.random()*.8);this.naît(1,s.x+n.x*c*(.35+Math.random()*.5)+rnd(s.r),Math.max(.2,s.y+rnd(s.r*.8)),s.z+n.z*c*(.35+Math.random()*.5)+rnd(s.r),n.x*c*v+rnd(.9),.35+Math.random()*1.0+n.y*v,n.z*c*v+rnd(.9),(c>0?4.2:7)+Math.random()*3.6,.55+.25*s.q,(c>0?2.3:1.7)+s.q*.75+Math.random()*.9,.52,this.teinte(s.c),{fr:2.4,ch:.55*k+.12})}
    else{const a=Math.random()*6.283,r=Math.random()*(1+s.q),o=1.0+Math.random()*1.6;let x=s.x+n.x*o+Math.cos(a)*r,z=s.z+n.z*o+Math.sin(a)*r;this.naît(2,x,.35+Math.random()*.5,z,Math.cos(a)*.7+n.x*.8,0,Math.sin(a)*.7+n.z*.8,17+Math.random()*13,.8,2.6+Math.random()*1.4+s.q*.6,.20,this.teinte(s.c,.18),{fr:.7,plat:.5})}}}
  // infiltration : une pièce chargée de poussière où l'on ne voit encore aucun nuage en reçoit un
  A.vis.fill(0);const T0=this.t,tu=R.turbulence;let vivants=0;
  for(let i=0;i<NM;i++){if(p.l[i]<=0)continue;const c=i<SEG[0][1]?0:i<SEG[1][1]?1:2,kd=c===1?.55+.45*R.dissipation:c===2?.35+.65*R.dissipation:1;p.t[i]+=dt*kd;const u=p.t[i]/p.l[i];if(u>=1){p.l[i]=0;continue}vivants++;
   let x=p.x[i],y=p.y[i],z=p.z[i];const k0=A.vent(x,y,z),V=A.v,ded=k0>=0&&A.ded[k0];let ax=V[0],ay=V[1],az=V[2];
   if(c){ // tourbillons sans divergence : rotationnel d'une somme de sinus
    const s=c===1?.62:.22,a=x*.9+T0*.31,b=y*.9-T0*.23,d=z*.9+T0*.27,s2=.45,a2=x*2.3-T0*.7,b2=y*2.3+T0*.55,d2=z*2.3-T0*.6;ax+=(Math.cos(b)-Math.sin(d)+s2*(Math.cos(b2)-Math.sin(d2)))*s*tu;ay+=(Math.cos(d)-Math.sin(a)+s2*(Math.cos(d2)-Math.sin(a2)))*s*tu*(c===1?.8:.25);az+=(Math.cos(a)-Math.sin(b)+s2*(Math.cos(a2)-Math.sin(b2)))*s*tu;
    p.ch[i]*=Math.exp(-dt*.38);ay+=p.ch[i]*3.0*R.chaleur-(c===1?.05+.22*u:.10)*R.graviteFines}
   const f=1-Math.exp(-p.fr[i]*dt);p.vx[i]+=(ax-p.vx[i])*f;p.vy[i]+=(ay-p.vy[i])*f;p.vz[i]+=(az-p.vz[i])*f;
   const N=[x+p.vx[i]*dt,y+p.vy[i]*dt,z+p.vz[i]*dt];if(k0>=0){const o=[x,y,z],vv=['vx','vy','vz'];for(let a=0;a<3;a++){const g0=Math.floor((o[a]-O[a])/S[a]),g1=Math.floor((N[a]-O[a])/S[a]);if(g1===g0||g1<0||g1>=DIM[a])continue;if(A.bloque(a,g1>g0?k0:k0-PAS[a],x,y,z)){N[a]=o[a];p[vv[a]][i]*=-.12}}}
   x=N[0];y=N[1];z=N[2];const ta=this.taille(i,u);const sol=(c===2?.22:.16)+ta*(c===2?.10:.16);if(y<sol){y=sol;if(p.vy[i]<0)p.vy[i]=0}
   if(c===2&&ded&&y%S[1]<.35&&A.mq[1][k0-GX]){y+=.35-(y%S[1])}p.x[i]=x;p.y[i]=y;p.z[i]=z;p.rot[i]+=p.w[i]*dt*(1-u*.6);p.lim[i]+=((ded?1.75:9)-p.lim[i])*(1-Math.exp(-dt*(ded?3:.5)));
   // un panache qui retombe près du sol devient une nappe
   if(c===1&&u>.62&&y<1.5&&Math.random()<dt*.5&&!ded){const e=1-u;this.naît(2,x,y,z,p.vx[i]*.5,0,p.vz[i]*.5,14+Math.random()*12,ta*.9,ta+1.4,.16,col.setRGB(p.r[i],p.g[i],p.b[i]),{fr:.8,plat:.55})}
   if(k0>=0)A.vis[k0]+=p.a[i]*(1-u)*ta*ta;
   // lumière lissée
   const L0=A.calme?1:A.lis(A.L[0],x,y,z,1),L1=A.calme?1:A.lis(A.L[1],x,y,z,1),g=p.li0[i]<0?1:1-Math.exp(-dt*5);p.li0[i]+=(L0-p.li0[i])*g;p.li1[i]+=(L1-p.li1[i])*g}
  this.viv=vivants;
  if(!A.calme&&(this.ti=(this.ti||0)-dt)<=0){this.ti=.07;let m=.10,b=-1;for(let c=0;c<NC;c++){if(!A.ded[c])continue;const d=A.D[c]-A.vis[c]*.22;if(d>m){m=d;b=c}}if(b>=0){const i=b%GX,j=(b/GX|0)%GY,k=b/(GX*GY)|0,d=Math.min(1,A.D[b]);const n=this.naît(1,O[0]+(i+.2+Math.random()*.6)*S[0],(j+.2+Math.random()*.55)*S[1],O[2]+(k+.2+Math.random()*.6)*S[2],0,0,0,8+Math.random()*7,1.0,1.75,.16+.30*d,this.teinte(null),{fr:2.5,ch:.02});this.p.lim[n]=1.75;this.lent[n]=1;this.ninf=(this.ninf||0)+1}}
  // voile : poussière autour de l'objectif
  const c=this.cam.position;let v=A.calme?0:A.lis(A.D,c.x,c.y,c.z,0)*.10;for(let i=0;i<NM;i++){if(p.l[i]<=0)continue;const dx=p.x[i]-c.x,dy=p.y[i]-c.y,dz=p.z[i]-c.z,s=this.taille(i,p.t[i]/p.l[i])*1.15,d=(dx*dx+dy*dy+dz*dz)/(s*s);if(d<1)v+=(1-d)*p.a[i]*(1-p.t[i]/p.l[i])*.11}this.voileD+=(Math.min(.32,v)*R.voile-this.voileD)*(1-Math.exp(-dt*3))}
 taille(i,u){const p=this.p,k=i<SEG[0][1]?1-(1-u)**3:1-Math.exp(-u*(i<SEG[1][1]?3.4:2.6));return Math.min(p.lim[i],p.s0[i]+(p.s1[i]-p.s0[i])*k)}

 // ---- rendu : profondeur de la scène, nuages triés à demi-résolution, puis calque
 dessine(){const p=this.p,cam=this.cam,e=cam.matrixWorldInverse.elements;let n=0;
  if(!this.viv&&this.voileD<.002){this.cal.visible=false;this.g.instanceCount=0;return}
  const h=1/Math.tan(cam.fov*Math.PI/360),as=cam.aspect,tg=Math.tan(cam.fov*Math.PI/360);let sur=0;
  for(let i=0;i<NM;i++){if(p.l[i]<=0)continue;const z=-(e[2]*p.x[i]+e[6]*p.y[i]+e[10]*p.z[i]+e[14]),s=this.taille(i,p.t[i]/p.l[i])*1.2;if(z<-s*.2||z<.3)continue;const X=e[0]*p.x[i]+e[4]*p.y[i]+e[8]*p.z[i]+e[12],Y=e[1]*p.x[i]+e[5]*p.y[i]+e[9]*p.z[i]+e[13];if(Math.abs(X)>z*tg*as+s||Math.abs(Y)>z*tg+s)continue;const q=s*h/z;sur+=Math.min(1,q*q*.785/as);this.cle[i]=z;this.ord[n++]=i}
  const lim=R.surface*this.q,but=sur>lim?lim/sur:1;this.kf+=(but-this.kf)*(but<this.kf?.35:.05);this.sur=sur;const cle=this.cle,O_=this.ord.subarray(0,n).sort((a,b)=>cle[b]-cle[a]),a=this.at;let m=0;
  for(let j=0;j<n;j++){const i=O_[j],c=i<SEG[0][1]?0:i<SEG[1][1]?1:2,u=p.t[i]/p.l[i];const tri=this.kf>.995?1:cl((this.kf*1.12-p.seed[i])*8,0,1);if(tri<=0)continue;
   const nait=this.lent?.[i]&&c===1?ss(0,.16,u):c===0?Math.min(1,u*14):c===1?ss(0,.05,u):ss(0,.09,u);let al=p.a[i]*nait*(c===0?(1-u)**1.2:c===1?1-ss(.35,1,u):1-ss(.45,1,u))*tri*(this.kf<.995?1.15:1);if(al<.006)continue;const s=this.taille(i,u);
   a.iP.setXYZW(m,p.x[i],p.y[i],p.z[i],s*1.28);a.iC.setXYZW(m,p.r[i],p.g[i],p.b[i],Math.min(1,al*1.55));a.iR.setXYZW(m,p.rot[i],Math.floor(p.seed[i]*3.999),(c===0?.10:.05)+u*(c===1?.44:c===0?.30:.26),p.seed[i]);const v=c===0?Math.min(1.5,Math.hypot(p.vx[i],p.vy[i],p.vz[i])*.11):0;a.iL.setXYZW(m,p.li0[i],p.li1[i],p.plat[i]+(1-p.plat[i])*(c===2?0:u),v);a.iV.setXYZ(m,p.vx[i],p.vy[i],p.vz[i]);m++}
  this.g.instanceCount=m;this.des=m;for(const k in a){a[k].clearUpdateRanges();if(m){a[k].addUpdateRange(0,m*a[k].itemSize);a[k].needsUpdate=true}}
  const r=this.r,W=r.domElement.width,H=r.domElement.height,k=R.resolution*(this.q<.6?.72:1)/Math.max(1,r.getPixelRatio()/2),w=Math.max(64,W*Math.min(1,k)|0),hh=Math.max(36,H*Math.min(1,k)|0);if(this.rp.width!==w||this.rp.height!==hh){this.rp.setSize(w,hh);this.rd.setSize(w,hh)}
  const U=this.u,b=this.blanc(),[L0,L1]=this.lampes;U.s2.value=this.lune.lum.shadow.map?.texture||this.bl;U.m2.value.copy(this.lune.lum.shadow.matrix);U.iv.value.copy(cam.matrixWorld);U.res.value.set(w,hh);U.t.value=this.t;U.op.value=R.opacite;U.l0.value.copy(L0.position);U.l1.value.copy(L1.position);for(const[q,L,g]of[[U.k0,L0,b?.75:.50],[U.k1,L1,b?1.1:1.55]])q.value.set(L.color.r,L.color.g,L.color.b).multiplyScalar(L.intensity*g);b?U.am.value.set(.95,.95,.94):U.am.value.set(.135,.150,.200);
  const F=this.flash;U.fp.value.copy(F.position);U.fc.value.set(F.color.r,F.color.g,F.color.b);U.fi.value=Math.min(34,F.intensity*.13);
  this.uc.vd.value=this.voileD;this.uc.asp.value=as;const lv=this.air.calme?.5:.25+.75*this.air.lis(this.air.L[0],cam.position.x,cam.position.y,cam.position.z,1);this.uc.vc.value.set(.60,.565,.51).multiplyScalar((b?1.05:.24)*(b?1:lv)).addScaledVector(U.fc.value,Math.min(.8,U.fi.value/(6+F.position.distanceToSquared(cam.position))));
  this.sc.updateMatrixWorld();this.sd.children=this.opaques();const ac=r.autoClear,sm=r.shadowMap.autoUpdate,cc=r.getClearColor(C0),ca=r.getClearAlpha(),bg=r.getRenderTarget();r.shadowMap.autoUpdate=false;r.setClearColor(0,0);r.autoClear=true;r.setRenderTarget(this.rd);r.render(this.sd,cam);r.setRenderTarget(this.rp);r.render(this.sp,cam);r.setRenderTarget(bg);r.setClearColor(cc,ca);r.autoClear=ac;r.shadowMap.autoUpdate=sm;this.cal.visible=true}
 // réduit la qualité si le jeu ralentit, la rend doucement ensuite
 regle(moy,dt){if((this.tq=(this.tq||0)+dt)<.5)return;this.tq=0;if(moy>.0225&&this.viv>40)this.q=Math.max(.35,this.q-.09);else if(moy<.0180)this.q=Math.min(1,this.q+.03)}
}
const V1=new T.Vector3(),V2=new T.Vector3(),V3=new T.Vector3(),T_c=new T.Color(),BLANC=new T.Color(0xf2ece0),C0=new T.Color();
