// Nuit : ciel, étoiles, Lune et clair de lune. Tout est calculé dans les shaders ; rien n'est mis à jour par image sauf l'heure.
import * as T from 'three';
export const NUIT={
 lune:1,           // force du clair de lune (0 à 2)
 etoiles:1,        // densité d'étoiles (0 à 2)
 luneAngle:-150,   // direction de la Lune, en degrés (0 = derrière l'immeuble, -90 = à gauche, 180 = dans le dos du joueur)
 luneHaut:27,      // hauteur de la Lune au-dessus de l'horizon, en degrés
 ombre:19,         // distance d'ombre : demi-largeur couverte autour de l'immeuble, en mètres
 basse:0};         // 1 = qualité basse : ombres plus légères, sans Voie lactée, moitié moins d'étoiles
const TAILLE=.047; // rayon apparent de la Lune (sinus de l'angle)

// Le clair de lune lit sa propre ombre en 6 points seulement, et l'ombre d'Héléna calculée par le projecteur qui la suit.
// À appeler avant la création des matériaux.
export function branche(){const C=T.ShaderChunk,k='lights_fragment_begin';
 C.shadowmap_pars_fragment=C.shadowmap_pars_fragment.replace('float getShadow(',`float ombreLune(sampler2D m,vec2 s,float b,vec4 c){vec3 p=c.xyz/c.w;if(p.x<0.||p.x>1.||p.y<0.||p.y>1.||p.z>1.)return 1.;p.z+=b;float a=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832,r=0.;for(int i=0;i<6;i++){float f=float(i);vec2 o=vec2(cos(a+f*2.39996),sin(a+f*2.39996))*sqrt((f+.5)/6.)*2.9;r+=texture2DCompare(m,p.xy+o/s,p.z);}vec2 e=min(p.xy,1.-p.xy);return mix(1.,r/6.,smoothstep(0.,.02,min(e.x,e.y)));}
	float getShadow(`);
 let s=C[k];const A='directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;',
  B='directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;';
 if(!s.includes(A)||!s.includes(B)){console.error('nuit : ombres non branchées');return}
 C[k]='float ombreH=1.;\n'+s.replace(A,`{float o_=(directLight.visible&&receiveShadow)?getShadow(spotShadowMap[i],spotLightShadow.shadowMapSize,spotLightShadow.shadowBias,spotLightShadow.shadowRadius,vSpotLightCoord[i]):1.0;directLight.color*=o_;
		#if UNROLLED_LOOP_INDEX == 0
		ombreH=o_;
		#endif
		}`).replace(B,'directLight.color*=ombreH*(receiveShadow?ombreLune(directionalShadowMap[i],directionalLightShadow.shadowMapSize,directionalLightShadow.shadowBias,vDirectionalShadowCoord[i]):1.0);')}

const CIEL_V=`varying vec3 d;uniform mat4 ip,iw;void main(){vec4 p=ip*vec4(position.xy,1.,1.);d=mat3(iw)*(p.xyz/p.w);gl_Position=vec4(position.xy,1.,1.);}`;
const CIEL_F=`varying vec3 d;uniform vec3 l,ux,uy,so;uniform sampler2D tL,tN;uniform float t,f;
// bruit sans couture sur toute la sphère
float nb(vec3 v,float s){vec3 w=pow(abs(v),vec3(6.));w/=w.x+w.y+w.z;return texture2D(tN,v.zy*s+.13).r*w.x+texture2D(tN,v.xz*s+.47).r*w.y+texture2D(tN,v.xy*s+.81).r*w.z;}
void main(){vec3 v=normalize(d);float c=dot(v,l);
 vec3 s=vec3(.019,.025,.060); // jamais de noir plat, et aucun horizon : le même espace tout autour
 float g=max(c,0.),a=acos(clamp(c,-1.,1.));s+=vec3(.30,.37,.50)*f*(.52*exp(-a*13.)+.19*exp(-a*3.6)+.04*exp(-a*1.1));                                                     // halo atmosphérique
#ifndef BASSE
 float n1=nb(v,.085),n2=nb(v.zxy,.15);s+=vec3(.034,.022,.066)*smoothstep(.42,.80,n1)+vec3(.008,.030,.056)*smoothstep(.45,.82,n2); // voiles de nébuleuse
 vec3 vn=vec3(.600,.772,.210);float b=dot(v,vn),vl=exp(-b*b*15.);if(vl>.01){float n=nb(v,.19),m=nb(v.yzx,.46);s+=(vec3(.080,.086,.130)+vec3(.040,.018,.004)*exp(-b*b*70.))*vl*smoothstep(.24,.82,n*.62+m*.48)*(1.-.80*smoothstep(.50,.68,m*.6+n*.45)*exp(-b*b*130.));} // Voie lactée, cercle complet
#endif
 vec2 q=vec2(dot(v,ux),dot(v,uy))/${TAILLE};float r=dot(q,q),in_=c>0.?1.-smoothstep(.975,1.,sqrt(r)):0.;
 if(in_>0.){vec4 x=texture2D(tL,q/1.012*.5+.5);float z=sqrt(max(0.,1.-r));vec2 e=(x.gb-.5)*2.3;vec3 n=normalize(vec3(q+e,z)),n0=vec3(q,z);float li=pow(max(dot(n,so),0.),.72)*smoothstep(-.03,.16,dot(n0,so));float al=.07+1.0*x.r;
  vec3 m=vec3(1.,.985,.955)*al*(li*.96)+vec3(.050,.060,.085)*al;s=s*(1.-.12*in_)*mix(1.,.72,in_*li)+m*in_;}
 s+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5)-.5)/190.;gl_FragColor=vec4(s,1.);}`;
// étoiles : un seul nuage de points fixe, scintillement et occultation par la Lune dans le shader
const ET_V=`attribute vec4 al;uniform vec3 l;uniform float t,k,px,f;varying vec3 c;void main(){vec3 d=position;float m=al.x;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*d,1.);p.z=p.w*.999999;
 float sc=1.-.24*(.5+.5*sin(t*(2.1+al.z*5.)+al.z*40.)*sin(t*(1.3+al.w*2.7)+al.w*23.)),g=dot(d,l);
 float lu=m*sc*(1.-.62*f*smoothstep(.86,1.,g));if(al.w>k||g>${Math.cos(TAILLE*1.03).toFixed(6)}){p=vec4(2.,2.,2.,1.);}
 c=mix(vec3(.72,.82,1.),vec3(1.,.86,.70),al.y)*lu*1.25;gl_Position=p;gl_PointSize=px*(1.45+1.9*m*m);}`;
const ET_F=`varying vec3 c;void main(){vec2 p=gl_PointCoord-.5;float d=dot(p,p)*4.;if(d>1.)discard;gl_FragColor=vec4(c*(1.-d)*(1.-d*.5),1.);}`;

export class Nuit{
 constructor(sc,cam,tN){this.sc=sc;this.cam=cam;this.dir=new T.Vector3();const V=()=>({value:new T.Vector3()}),tL={value:null};
  this.pret=new Promise(ok=>{const x=new T.TextureLoader().load('lune.jpg',ok,undefined,ok);x.colorSpace=T.NoColorSpace;x.anisotropy=4;tL.value=x});
  this.u={ip:{value:cam.projectionMatrixInverse},iw:{value:cam.matrixWorld},l:V(),ux:V(),uy:V(),so:{value:new T.Vector3(-.60,.26,.76).normalize()},tL,tN,t:{value:0},f:{value:1}};
  // triangle plein écran au fond de la scène : il ne coûte que là où rien ne le cache
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));this.ciel=new T.Mesh(g,new T.ShaderMaterial({uniforms:this.u,vertexShader:CIEL_V,fragmentShader:CIEL_F,depthWrite:false,toneMapped:false}));this.ciel.frustumCulled=false;this.ciel.renderOrder=900;sc.add(this.ciel);
  const N=7200,P=new Float32Array(N*3),A=new Float32Array(N*4);let s=4711;const al=()=>(s=(s*16807)%2147483647)/2147483647,vn=new T.Vector3(.600,.772,.210).normalize(),v=new T.Vector3();for(let i=0;i<N;i++){do{const y=al()*2-1,a=al()*6.2832,r=Math.sqrt(1-y*y);v.set(Math.cos(a)*r,y,Math.sin(a)*r)}while(al()>.50+.5*Math.exp(-(v.dot(vn)**2)*12));v.toArray(P,i*3);const m=.34+.66*Math.pow(al(),4.2);A.set([m,Math.pow(al(),2.2),al(),al()*2],i*4)}
  const e=new T.BufferGeometry();e.setAttribute('position',new T.BufferAttribute(P,3));e.setAttribute('al',new T.BufferAttribute(A,4));this.ue={l:this.u.l,t:this.u.t,f:this.u.f,k:{value:1},px:{value:1}};this.et=new T.Points(e,new T.ShaderMaterial({uniforms:this.ue,vertexShader:ET_V,fragmentShader:ET_F,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));this.et.frustumCulled=false;this.et.renderOrder=-5;sc.add(this.et);
  const L=this.lum=new T.DirectionalLight('#b4caf5',1);L.castShadow=true;L.shadow.mapSize.setScalar(2048);L.shadow.bias=-.0006;L.shadow.normalBias=.04;L.shadow.autoUpdate=false;L.target.position.set(0,6.2,1);sc.add(L,L.target);
  // lueur du ciel : appoint large et sans ombre, pour que la face opposée à la Lune reste lisible
  const ap=this.appoint=new T.DirectionalLight('#8fa9e6',1);ap.target.position.set(0,5,0);sc.add(ap,ap.target);this.regle()}
 // à rappeler seulement quand un réglage change ; renvoie vrai si les ombres doivent être refaites
 regle(blanc=false){const a=(blanc?-136:NUIT.luneAngle)*Math.PI/180,h=(blanc?34:NUIT.luneHaut)*Math.PI/180,d=this.dir.set(Math.sin(a)*Math.cos(h),Math.sin(h),-Math.cos(a)*Math.cos(h)),u=this.u,L=this.lum,b=NUIT.basse>.5;u.l.value.copy(d);u.ux.value.set(0,1,0).cross(d).normalize().negate();u.uy.value.copy(d).cross(u.ux.value).normalize();if(u.uy.value.y<0)u.uy.value.negate();u.f.value=.35+.65*Math.min(1.5,NUIT.lune);
  this.ue.k.value=NUIT.etoiles*(b?.5:1);this.ciel.visible=this.et.visible=!blanc;L.intensity=blanc?1.7:3.1*NUIT.lune;L.color.set(blanc?'#fff6e8':'#b4caf5');this.appoint.position.set(-d.x*50,34,-d.z*50);this.appoint.intensity=blanc?.5:.25+.30*NUIT.lune;L.position.copy(L.target.position).addScaledVector(d,60);
  const k=[NUIT.luneAngle,NUIT.luneHaut,NUIT.ombre,b,blanc].join(),n=k!==this.cle;if(n){this.cle=k;const s=L.shadow,c=s.camera,o=NUIT.ombre;c.left=-o;c.right=o;c.top=o*.72;c.bottom=-o*.72;c.near=15;c.far=130;c.updateProjectionMatrix();const t=b?1024:2048;if(s.mapSize.x!==t){s.mapSize.setScalar(t);s.map?.dispose();s.map=null}
   const m=this.ciel.material;if(!!m.defines?.BASSE!==b){m.defines=b?{BASSE:1}:{};m.needsUpdate=true}}return n}
 maj(t,pr){this.u.t.value=t%5000;this.ue.px.value=pr}
}
