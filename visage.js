// Visage et cheveux de Lexa : matières calculées dans les shaders de three.js.
import * as T from 'three';
export const CHV={racine:new T.Color(.0155,.0092,.0062),pointe:new T.Color(.041,.0235,.0138),reflet:new T.Color(.62,.44,.30)};
// Cheveux : deux reflets qui suivent la longueur de la mèche (un clair, un coloré), lumière qui traverse les pointes, ombre entre les mèches
export function matCheveux(m){m.transparent=false;m.alphaTest=.02;m.alphaToCoverage=true;/* la transparence des mèches ne doit pas trouer l'image finale */m.blending=T.CustomBlending;m.blendSrc=T.OneFactor;m.blendDst=T.ZeroFactor;m.blendSrcAlpha=T.OneFactor;m.blendDstAlpha=T.OneFactor;m.side=T.DoubleSide;m.depthWrite=true;m.roughness=.62;m.color.setRGB(1,1,1);if(m.map){m.map.colorSpace=T.NoColorSpace;m.map.needsUpdate=true}
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,{cR:{value:CHV.racine},cP:{value:CHV.pointe},cS:{value:CHV.reflet}});
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 _dir;attribute vec4 _tei;varying vec3 vHt;varying vec4 vHc;')
   .replace('#include <skinnormal_vertex>',`#include <skinnormal_vertex>
vec3 ht_=_dir.xyz;
#ifdef USE_SKINNING
ht_=(skinMatrix*vec4(ht_,0.)).xyz;
#endif
vHt=normalMatrix*ht_;vHc=vec4(_tei.xyz,uv.y);`);
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vHt;varying vec4 vHc;uniform vec3 cR,cP,cS;')
   .replace('#include <map_fragment>',`vec4 hm=texture2D(map,vMapUv);float ht=vHc.w,hl=hm.r,hmip=max(0.,.5*log2(max(dot(dFdx(vMapUv*1024.),dFdx(vMapUv*1024.)),dot(dFdy(vMapUv*1024.),dFdy(vMapUv*1024.)))));
float ha=hm.a*(1.+hmip*.28)*smoothstep(-.004,.008,ht-.012*hl-.050*clamp(hm.g-.25,0.,1.))*smoothstep(1.02,.90,ht+.30*(1.-hl)*ht*ht);ha=clamp((ha-.42)/max(fwidth(ha),.12)+.5,0.,1.);if(ha<.02)discard;
vec3 hc=mix(cR,cP,clamp(smoothstep(.02,.95,ht)*.85+(vHc.y-.5)*1.1,0.,1.));hc*=mix(.45,1.65,hl);hc=mix(hc,hc*vec3(1.18,.96,.80),smoothstep(.55,.95,hl));diffuseColor=vec4(hc,ha);`)
   .replace('#include <alphatest_fragment>','').replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);normal=normalize(normal+cross(normal,normalize(vHt))*(hl-.5)*1.5);vec3 nonPerturbedNormal=normal;float faceDirection=1.;')
   .replace('#include <lights_physical_pars_fragment>',`#include <lights_physical_pars_fragment>
float kk(vec3 t,vec3 h,float e){float d=dot(t,h);return smoothstep(-1.,0.,d)*pow(max(1.-d*d,0.),e*.5);}
void RE_Direct_Ch(const in IncidentLight dl,const in vec3 gp,const in vec3 N,const in vec3 V,const in vec3 cn,const in PhysicalMaterial mt,inout ReflectedLight rl){
 vec3 L=dl.direction,H=normalize(L+V),t=normalize(vHt);float nl=dot(N,L),w=clamp((nl+.42)/1.42,0.,1.),tl=dot(t,L),s=sqrt(max(0.,1.-tl*tl)),d=(texture2D(map,vMapUv*vec2(1.,.5)).r-.5)*.34+(vHc.z-.5)*.26;vec3 c=mt.diffuseColor;
 float ao=vHc.x*vHc.x;rl.directDiffuse+=dl.color*c*(w*mix(.55,1.,s)*.62)*mix(.25,1.,vHc.x)*1.15;
 vec3 t1=normalize(t+N*(.13+d)),t2=normalize(t+N*(-.17+d));float ve=smoothstep(-.12,.35,nl)*ao;
 rl.directSpecular+=dl.color*ve*(vec3(.034,.032,.030)*kk(t1,H,150.)+c*cS*2.6*kk(t2,H,34.)*(.4+1.1*hl_()));
 float tr=pow(clamp(dot(V,-L),0.,1.),5.)*(1.-abs(tl))*vHc.w;rl.directDiffuse+=dl.color*c*vec3(1.35,.95,.62)*tr*1.6*ao;}
#undef RE_Direct
#define RE_Direct RE_Direct_Ch`).replace('float kk(vec3 t','float hl_(){return texture2D(map,vMapUv).r;}\nfloat kk(vec3 t')
   .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
{float ao=vHc.x;reflectedLight.indirectDiffuse*=mix(.16,1.,ao*ao);float nv=abs(dot(normalize(vHt),geometryViewDir));reflectedLight.indirectSpecular=reflectedLight.indirectDiffuse*cS*.55*pow(1.-nv*nv,6.)*hl;}`)}}
// Peau : la lumière pénètre et rougit la limite de l'ombre, deux brillances (film gras et fond mat), oreilles et nez translucides
// La texture de rugosité range trois cartes : lèvres (R), rugosité (V), force des pores (B)
export function matPeau(m,tPe,fin,tete){m.onBeforeCompile=s=>{s.uniforms.tPe=tPe;s.uniforms.fin=fin;
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vPo;').replace('#include <begin_vertex>','#include <begin_vertex>\nvPo=position;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vPo;uniform sampler2D tPe;uniform float fin;vec3 nDoux_;float fin_,cuir_;')
 .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
nDoux_=normalize(vNormal);
{${tete?'vec3 zo=texture2D(roughnessMap,vRoughnessMapUv).rgb;float fp=zo.b*.34;vec2 pu=vNormalMapUv*21.;':'float fp=.24;vec2 pu=vNormalMapUv*28.;'}vec3 pm=texture2D(tPe,pu).rgb;float pf=fin*(1.-smoothstep(.006,.035,max(length(dFdx(pu)),length(dFdy(pu)))));normal=normalize(normal+tbn*vec3((pm.rg*2.-1.)*fp*pf,0.));diffuseColor.rgb*=mix(1.,.975+.04*pm.b,pf${tete?'*zo.b':''});roughnessFactor=clamp(${tete?'roughnessFactor':'max(.46,roughnessFactor*1.10+.05)'}+(.55-pm.b)*.12*pf,.18,1.);}
// duvet et fines : ce qui est trop petit pour l'écran devient de la rugosité, sans scintiller
{vec3 dx=dFdx(normal),dy=dFdy(normal);roughnessFactor=min(1.,sqrt(roughnessFactor*roughnessFactor+min(.12,.5*(dot(dx,dx)+dot(dy,dy)))));}
cuir_=${tete?'1.-smoothstep(.84,.97,texture2D(roughnessMap,vRoughnessMapUv).g)':'1.'};${tete?'':'{float bo=step(1.522,vPo.y)*step(vPo.y,1.562)*step(.085,vPo.z)*step(abs(vPo.x),.030);diffuseColor.rgb*=1.-.94*bo;cuir_=1.-bo;}'}fin_=${tete?'smoothstep(.0800,.0885,abs(vPo.x))*smoothstep(1.555,1.57,vPo.y)*smoothstep(1.65,1.63,vPo.y)+.14*smoothstep(.154,.166,vPo.z)':'0.'};`)
 .replace('#include <lights_physical_pars_fragment>',`#include <lights_physical_pars_fragment>
void RE_Direct_Pe(const in IncidentLight dl,const in vec3 gp,const in vec3 N,const in vec3 V,const in vec3 cn,const in PhysicalMaterial mt,inout ReflectedLight rl){
 vec3 L=dl.direction;float nl=dot(N,L),nd=dot(nDoux_,L);vec3 x=vec3(mix(nl,nd,.75),mix(nl,nd,.40),mix(nl,nd,.22)),k=vec3(.34,.15,.09),w=clamp((x+k)/(1.+k),0.,1.);w=pow(w,vec3(1.)+k*1.6);
 rl.directDiffuse+=dl.color*w*BRDF_Lambert(mt.diffuseColor);
 float tr=pow(clamp(dot(V,-normalize(L+N*.35)),0.,1.),3.)*.9+.35*clamp(-nd,0.,1.);rl.directDiffuse+=dl.color*mt.diffuseColor*vec3(1.,.26,.14)*tr*fin_*.55;
 if(nl>0.){PhysicalMaterial a=mt;a.roughness=min(1.,mt.roughness*1.28);vec3 s1=BRDF_GGX(L,V,N,a),s2;a.roughness=max(.16,mt.roughness*.66);s2=BRDF_GGX(L,V,N,a);rl.directSpecular+=dl.color*nl*mix(s1,s2,.28)*.86*cuir_;}}
#undef RE_Direct
#define RE_Direct RE_Direct_Pe`)
 .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
{float so=clamp(.35+.65*smoothstep(-.9,.35,geometryNormal.y*.6+dot(geometryNormal,geometryViewDir)*.5),0.,1.);reflectedLight.indirectSpecular*=so*.90*cuir_;reflectedLight.indirectDiffuse*=mix(vec3(1.),vec3(1.06,.99,.96),.8);}`)}}
// Œil : iris en creux sous une cornée bombée, cerne de l'iris, ombre des paupières et des cils, blanc rosé aux angles
export const REG={value:new T.Vector2()},CAT={value:.8};
export function matOeil(m){m.roughness=.07;m.onBeforeCompile=s=>{s.uniforms.reg=REG;s.uniforms.cat=CAT;
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform vec2 reg;varying vec3 vPo;').replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
vec3 oc=vec3(sign(position.x)*.0310,1.6046,.1155);mat3 or=mat3(cos(reg.x),0.,-sin(reg.x),0.,1.,0.,sin(reg.x),0.,cos(reg.x))*mat3(1.,0.,0.,0.,cos(reg.y),-sin(reg.y),0.,sin(reg.y),cos(reg.y));objectNormal=or*objectNormal;`)
 .replace('#include <begin_vertex>','vec3 transformed=or*(position-oc)+oc;vPo=transformed-oc;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vPo;uniform float cat;float iris_;vec3 cor_;vec2 eil_;')
 .replace('#include <map_fragment>',`vec2 ic=vMapUv.x+vMapUv.y*0.>.0&&distance(vMapUv,vec2(.2925,.7100))<distance(vMapUv,vec2(.7050,.2983))?vec2(.2925,.7100):vec2(.7050,.2983),e=(vMapUv-ic)/.1175;float er=length(e);
vec3 n0=normalize(vNormal),v0=normalize(vViewPosition),qx=dFdx(-vViewPosition),qy=dFdy(-vViewPosition);vec2 ux=dFdx(vMapUv),uy=dFdy(vMapUv);vec3 tU=normalize(cross(qy,n0)*ux.x+cross(n0,qx)*uy.x),tV=normalize(cross(qy,n0)*ux.y+cross(n0,qx)*uy.y);
float nv=max(.35,dot(n0,v0));vec2 pv=vec2(dot(v0,tU),dot(v0,tV))/nv;vec2 ei=e-pv*.30*(1.-min(1.,er*er));float ri=length(ei);iris_=smoothstep(1.03,.93,er);
vec3 sc_=texture2D(map,vMapUv).rgb,ir=texture2D(map,ic+ei*.1175).rgb;float an=atan(ei.y,ei.x),fb=.5+.5*sin(an*46.+sin(an*17.)*2.2+ri*5.),f2=.5+.5*sin(an*23.+1.7+ri*9.);
ir=ir*1.25+vec3(.040,.0165,.0055)*smoothstep(.30,.50,ri)*smoothstep(1.,.62,ri)*(.45+.75*fb*f2)+vec3(.026,.0115,.004)*smoothstep(.56,.40,ri)*(.5+.5*fb);ir*=mix(1.,.16,smoothstep(.80,1.0,ri));
ir*=smoothstep(.285,.325,ri);
float lat=clamp(abs(vPo.x)/.0125,0.,1.),pau=smoothstep(.0066,.0010,vPo.y)*smoothstep(-.0078,-.0040,vPo.y),om=mix(.30,1.,pau)*mix(1.,.52,smoothstep(.55,1.,lat));
sc_=mix(sc_*vec3(.90,.86,.83),sc_*vec3(.86,.66,.60),smoothstep(.45,1.,lat)*.7)*.86;sc_*=mix(.62,1.,smoothstep(.98,1.22,er));
diffuseColor.rgb=mix(sc_,ir,iris_)*om;eil_=(tU*e.x+tV*e.y).xy;if(er>1.1)eil_=vec2(9.);cor_=(tU*e.x+tV*e.y)*(er<1.12?smoothstep(1.12,.7,er):0.)*.42;`)
 .replace('#include <normal_fragment_maps>','vec3 nIr_=normalize(normal-cor_*1.1);normal=normalize(normal+cor_);')
 .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.15,.045,iris_);')
 .replace('#include <lights_physical_pars_fragment>',`#include <lights_physical_pars_fragment>
vec3 nIrg_;
void RE_Direct_Oe(const in IncidentLight dl,const in vec3 gp,const in vec3 N,const in vec3 V,const in vec3 cn,const in PhysicalMaterial mt,inout ReflectedLight rl){
 float nl=dot(N,dl.direction),w=clamp((nl+.25)/1.25,0.,1.),ci=pow(clamp(dot(nIrg_,dl.direction),0.,1.),1.5)*1.7;rl.directDiffuse+=dl.color*mix(w,ci,iris_)*BRDF_Lambert(mt.diffuseColor);
 if(nl>0.)rl.directSpecular+=dl.color*nl*BRDF_GGX(dl.direction,V,N,mt);}
#undef RE_Direct
#define RE_Direct RE_Direct_Oe`).replace('#include <lights_physical_fragment>','nIrg_=nIr_;\n#include <lights_physical_fragment>')
 .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
{float h=smoothstep(.0075,.0020,vPo.y);reflectedLight.indirectSpecular*=.15+.85*h;
// reflet net de fenêtre, toujours présent : c'est lui qui donne la vie au regard
vec2 q=eil_-vec2(-.26,.30);float f_=smoothstep(.15,.10,abs(q.x-.06*q.y))*smoothstep(.20,.145,abs(q.y))*(.82+.18*smoothstep(.0,.03,abs(q.x)))+.13*smoothstep(.13,.05,length(eil_-vec2(.34,-.34)));reflectedLight.directSpecular+=vec3(.95,.97,1.)*f_*cat*h;}`)}}
