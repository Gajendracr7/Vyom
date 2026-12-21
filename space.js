const T=THREE,V=T.Vector3,vec=(...a)=>new V(...a),pi=Math.PI,clamp=T.MathUtils.clamp,$=id=>document.getElementById(id)
const world=new T.Scene(),cam=new T.PerspectiveCamera(54,1,.035,120000),renderer=new T.WebGLRenderer({antialias:true,logarithmicDepthBuffer:true})
document.body.prepend(renderer.domElement)
let high=true
function size(){renderer.setPixelRatio(Math.min(devicePixelRatio,high?1.5:1,(high?2150:1200)/innerWidth));renderer.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()}
size();addEventListener('resize',size)
let seed=4422
function rnd(){return (seed=seed*16807%2147483647)/2147483647}
const maps={},loaded=[],loader=new T.TextureLoader()
for(const k in images)loaded.push(new Promise((resolve,reject)=>{let t=maps[k]=loader.load(images[k],resolve,undefined,reject);t.anisotropy=4;t.wrapS=T.RepeatWrapping}))
function mesh(geo,mat,parent=world){let o=new T.Mesh(geo,mat);parent.add(o);return o}
const basic=(color,o={})=>new T.MeshBasicMaterial({color,...o}),ball=new T.SphereGeometry(1,128,72)
function sphere(r,m,parent){let o=mesh(ball,m,parent);o.scale.setScalar(r);return o}
const starMap=maps.stars_milky_way;starMap.colorSpace=T.SRGBColorSpace
const sky=sphere(82000,basic(0xa4b8ea,{map:starMap,side:T.BackSide,depthWrite:false}));sky.rotation.z=.48
const dots=new T.BufferGeometry(),pts=[],colors=[]
for(let i=0;i<14000;i++){let a=rnd()*6.28,b=Math.acos(2*rnd()-1),s=rnd()**5+.055;pts.push(71000*Math.cos(a)*Math.sin(b),71000*Math.cos(b),71000*Math.sin(a)*Math.sin(b));colors.push(s*(.65+rnd()*.45),s*.86,s*(.6+rnd()*.8))}
dots.setAttribute('position',new T.Float32BufferAttribute(pts,3));dots.setAttribute('color',new T.Float32BufferAttribute(colors,3))
const stars=new T.Points(dots,new T.PointsMaterial({size:1.35,vertexColors:true,sizeAttenuation:false,transparent:true,depthWrite:false}));world.add(stars)
function halo(color,w,parent=world,amount=1){
 const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d'),a=g.createRadialGradient(128,128,0,128,128,128)
 for(let [p,v] of [[0,1],[.07,.94],[.18,.42],[.42,.09],[.7,.023],[1,0]])a.addColorStop(p,'rgba(255,255,255,'+v+')')
 g.fillStyle=a;g.fillRect(0,0,256,256);let o=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),color,opacity:amount,blending:T.AdditiveBlending,depthWrite:false}));o.scale.set(w,w,1);parent.add(o);return o
}
const time={value:0}
const vs=`varying vec2 v;varying vec3 N,W;
#include <common>
#include <logdepthbuf_pars_vertex>
void main(){v=uv;N=normalize(mat3(modelMatrix)*normal);W=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);
#include <logdepthbuf_vertex>
}`
function shader(code,params={},extra={}){let uniforms={time};for(let k in params)uniforms[k]={value:params[k]};return new T.ShaderMaterial({vertexShader:vs,uniforms,fragmentShader:`
#include <common>
#include <logdepthbuf_pars_fragment>
varying vec2 v;varying vec3 N,W;uniform float time;
`+code.replace('void main(){','void main(){\n#include <logdepthbuf_fragment>\n'),...extra})}
const surface=`uniform sampler2D albedo,cloud,night;uniform vec3 tint,L;uniform float atm,id;
void main(){
 vec3 n=normalize(N),eye=normalize(cameraPosition-W);float d=dot(n,L),mu=max(dot(n,eye),0.);
 vec2 st=v;if(id==12.)st.y=max(st.y,.34);vec3 col=texture2D(albedo,st).rgb;
 float shine=0.;
 if(id==2.){
 float ocean=smoothstep(.02,.17,col.b-col.r);
 float f=texture2D(cloud,v+vec2(time*.00042,0.)).r;
 col=mix(col,vec3(1.),min(f*1.23,1.));
 shine=pow(max(dot(reflect(-L,n),eye),0.),48.)*ocean*.66*(1.-f);
 }
 float sun=smoothstep(-.13,.34,d);
 vec3 c=col*(.048+1.22*pow(max(d,0.),.49))+vec3(1.,.84,.57)*shine*sun;
 if(id==2.)c+=texture2D(night,v).rgb*vec3(1.5,1.12,.85)*(1.-smoothstep(-.2,.04,d));
 float rim=pow(1.-mu,3.);
 c+=tint*atm*(rim*.93+.065)*smoothstep(-.34,.65,d);
 c+=vec3(1.,.45,.23)*pow(1.-abs(d),18.)*atm*.21*(.25+rim);
 gl_FragColor=vec4(c,1.);
}`
const data=[
 ['Mercury','mercury',38,850,2.9,0xcccccc,0,'Caloris Basin'],
 ['Venus','venus_atmosphere',65,1570,1.94,0xffbe64,.76,'Sulfur clouds'],
 ['Earth','earth_daymap',82,2460,.70,0x388cff,1,'Blue marble'],
 ['Mars','mars',53,3650,-.25,0xff9056,.42,'Valles Marineris'],
 ['Jupiter','jupiter',230,6600,-1.12,0xffd6ae,.39,'Great Red Spot'],
 ['Saturn','saturn',192,9900,-2.45,0xffe1a4,.39,'Ring plane'],
 ['Uranus','uranus',112,13600,2.74,0x68eaff,.86,'Tilted ice giant'],
 ['Neptune','neptune',109,17600,1.47,0x568bff,.86,'Supersonic winds'],
 ['Moon','moon',31,0,0,0x888888,0,'Tranquility'],
 ['Sun','sun',310,0,0,0xffb546,0,'Corona'],
 ['Kaal','',280,23500,.11,0xff9966,0,'Gravity anomaly'],
 ['Ceres','ceres',33,4970,.27,0xffffff,0,'Bright salt deposits'],
 ['Pluto','pluto',48,19900,-.46,0x78adff,.22,'Nitrogen ice'],
 ['Haumea','haumea',38,21400,1.16,0x999999,0,'Elongated dwarf'],
 ['Makemake','makemake',39,22200,2.03,0xffb676,0,'Frozen methane'],
 ['Eris','eris',49,25800,-1.76,0xccccff,0,'Distant ice world']
]
const bodies=data.map(([name,key,r,dist,a,color,atm,desc],id)=>{
 let p=vec(Math.cos(a)*dist,Math.sin(2*a)*dist*.037,Math.sin(a)*dist)
 if(id===8)p.copy(vec(2460*Math.cos(.70)-402,155,2460*Math.sin(.70)+245))
 let L=p.clone().normalize().negate(),tint=new T.Color(color),obj,glow
 if(id<9||id>=11){
 obj=sphere(r,shader(surface,{albedo:maps[key],night:maps.earth_nightmap,cloud:maps.earth_clouds,tint,L,atm,id}))
 obj.rotation.y=id===2?2.03:id;obj.rotation.z=[.02,.06,.39,.42,.06,.46,1.71,.48,0][id]||0
 if(atm){glow=sphere(r*1.04,shader(`uniform vec3 tint,L;uniform float atm;void main(){
 vec3 n=normalize(N);float t=abs(dot(n,normalize(W-cameraPosition)));
 float f=pow(clamp(t/.28,0.,1.),4.)*smoothstep(-.38,.58,dot(n,L));
 gl_FragColor=vec4(tint,atm*f*.9);}`,{tint,L,atm},{side:T.BackSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));glow.position.copy(p)}
 }else if(id===9){
 obj=sphere(r,shader('uniform sampler2D img;void main(){gl_FragColor=vec4(texture2D(img,v).rgb*vec3(2.3,1.7,1.12)+vec3(.2,.16,.05),1.);}',{img:maps.sun}))
 halo(0xffb15d,4400,world,.85);halo(0xffe8af,1830,world,1.5)
 }else{
 obj=mesh(new T.PlaneGeometry(10*r,10*r),shader(`void main(){
 vec2 q=(v-.5)*10.;float h=length(q);float a=atan(q.y,q.x);
 float ring=exp(-abs(h-1.04)*44.);float arc=exp(-abs(h-1.28-.08*cos(4.*a))*9.);
 float rad=length(vec2(q.x,q.y*6.));float dist=abs(rad-2.);
 float disk=(1.-smoothstep(1.,4.8,rad))*smoothstep(.85,1.1,h);
 float band=.74+.16*sin(46.*rad+3.*sin(a*5.+time))+.09*sin(103.*rad-time*4.);
 float intensity=ring+arc*.7+disk*band*1.7+exp(-abs(h-1.1)*2.)*.18;
 vec3 c=vec3(1.65,.89,.41)*intensity*(.92-.42*sin(a+1.6))+pow(intensity,3.)*.24;
 gl_FragColor=vec4(c*smoothstep(.94,1.,h),max(1.-smoothstep(1.,1.15,h),min(1.,intensity*3.)));}`,{},{transparent:true}))
 }
 if(id===13)obj.scale.set(r*1.32,r*.77,r*.93);obj.position.copy(p)
 return {name,key,r,p,L,obj,id,desc}
})
let rings=mesh(new T.RingGeometry(1.21,2.32,240,4),shader(`uniform sampler2D tex;uniform vec3 center,L;void main(){
 vec4 c=texture2D(tex,vec2((length(W-center)/192.-1.21)/1.11,.5));vec3 q=W-center;
 float shade=dot(q,L)<0.?smoothstep(187.,197.,length(cross(q,L))):1.;
 gl_FragColor=vec4(c.rgb*(.12+shade*1.27),min(1.,c.a*1.7));}`,{tex:maps.saturn_ring_alpha,center:bodies[5].p,L:bodies[5].L},{transparent:true,side:T.DoubleSide,depthWrite:false}))
rings.scale.setScalar(192);rings.position.copy(bodies[5].p);rings.rotation.order='ZXY';rings.rotation.set(pi/2,0,.46)
const light=new T.DirectionalLight(0xffecd3,3.5);world.add(light,new T.HemisphereLight(0xc7deff,0x615b80,.68))
const edge=new T.DirectionalLight(0x7ccaff,1.38);edge.position.set(2,-.4,1);world.add(edge)
const rock=new T.IcosahedronGeometry(1,1)
for(let i=0;i<rock.attributes.position.count;i++){let v=vec().fromBufferAttribute(rock.attributes.position,i);v.multiplyScalar(1+.21*Math.sin(v.x*9+v.z*24+v.y*7));rock.attributes.position.setXYZ(i,v.x,v.y,v.z)}
rock.computeVertexNormals()
const belt=new T.InstancedMesh(rock,new T.MeshStandardMaterial({color:0x47433f,flatShading:true}),6400),tmp=new T.Object3D()
for(let i=0;i<belt.count;i++){let a=rnd()*pi*2,d=4540+rnd()*810;tmp.position.set(Math.sin(a)*d,(rnd()-.5)*460,Math.cos(a)*d);tmp.rotation.set(rnd()*6,rnd()*6,rnd()*6);tmp.scale.set(1,.73,.52).multiplyScalar(1+7*rnd()**3);tmp.updateMatrix();belt.setMatrixAt(i,tmp.matrix)}
world.add(belt)
// Aagney 22, section-built hull with swept fins and variable exhaust.
const ship=new T.Group();world.add(ship)
const metal=(color,shininess=60)=>new T.MeshPhongMaterial({color,shininess,specular:0xbfc8ce,flatShading:true,side:T.DoubleSide})
const red=metal(0x9e0c13),wine=metal(0x480813),gold=metal(0xe39139,90),graph=metal(0x191d24),alloy=metal(0x69707a),glass=metal(0x102a40,110),ion=basic(0x94f9ff),white=basic(0xeaffff)
const exhaust=[]
function part(g,m,x=0,y=0,z=0){let o=mesh(g,m,ship);o.position.set(x,y,z);return o}
function rail(m,x,y,z,w,h,l,ry=0,rz=0){let o=part(new T.BoxGeometry(w,h,l),m,x,y,z);o.rotation.set(0,ry,rz);return o}
function loft(mat,sections){
 let vertices=[],idx=[]
 for(let [z,x,y,w,h] of sections)for(let [u,v] of [[-.52,1],[.52,1],[1,.26],[.86,-.57],[.38,-1],[-.38,-1],[-.86,-.57],[-1,.26]])vertices.push(x+w*u,y+h*v,z)
 let last=sections.length*8-8
 for(let i=0;i<last;i++){let j=i%8===7?i-7:i+1;idx.push(i,j,i+8,j,j+8,i+8)}
 for(let i=1;i<7;i++)idx.push(0,i+1,i,last,last+i,last+i+1)
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setIndex(idx);g.computeVertexNormals();return part(g,mat)
}
function tube(m,x,y,z,r,h,r2=r,n=32){let o=part(new T.CylinderGeometry(r,r2,h,n),m,x,y,z);o.rotation.x=pi/2;return o}
function engine(x,y,z,r){
 tube(graph,x,y,z,r,.84,r*1.06)
 for(let i=0;i<5;i++)tube(i===1?gold:alloy,x,y,z-.32+i*.12,r*1.04,.038)
 tube(gold,x,y,z+.4,r,.14,r*1.1);tube(graph,x,y,z+.49,r*.94,.09)
 tube(ion,x,y,z+.55,r*.82,.06);tube(white,x,y,z+.59,r*.61,.04)
 for(let j=0;j<16;j++){let a=j*pi/8;rail(graph,x+Math.cos(a)*r,y+Math.sin(a)*r,z+.29,.055,.055,.45,0,a)}
 let fire=halo(0x47cfff,6*r,ship,1.7);fire.position.set(x,y,z+.7)
 let gas=tube(new T.MeshBasicMaterial({color:0x69dfff,transparent:true,opacity:.32,blending:T.AdditiveBlending,depthWrite:false}),x,y,z+.6,.012,1,r*.75)
 exhaust.push({gas,fire,z:z+.6})
}
loft(red,[[-5.7,0,-.2,.05,.05],[-3.2,0,-.14,.68,.33],[-.55,0,0,1.25,.64],[1.1,0,0,1.48,.68],[3.4,0,.09,.92,.58]])
loft(gold,[[-5.71,0,-.17,.04,.038],[-2,0,.26,.37,.09],[1,0,.63,.69,.08],[3.43,0,.59,.58,.1]])
loft(graph,[[-3.42,0,.17,.22,.05],[-1.6,0,.51,.71,.44],[.32,0,.59,.84,.65],[1.83,0,.64,.49,.1]])
loft(glass,[[-3.3,0,.25,.11,.04],[-1.5,0,.56,.67,.44],[.18,0,.66,.78,.63],[.88,0,.68,.67,.34]])
loft(red,[[.19,0,.72,.81,.59],[.42,0,.75,.81,.55],[2.5,0,.69,.48,.08]])
for(let i=0;i<7;i++)rail(i===6?gold:graph,0,1.195-i*.064,.8+i*.21,.91-i*.052,.06,.112)
engine(0,-.02,3.26,.66)
for(let s of [-1,1]){
 loft(wine,[[-2.5,s*.48,-.22,.16,.12],[1.8,s*2.6,-.23,2.17,.27],[3.9,s*4.86,-.03,.36,.085]])
 loft(red,[[-1.85,s*1,-.08,.16,.11],[1.34,s*2.44,0,1.64,.21],[3.5,s*4.72,.11,.43,.085],[3.98,s*5.22,.19,.09,.039]])
 loft(gold,[[-1.76,s*1.08,.057,.048,.04],[1.38,s*3.59,.176,.26,.065],[3.93,s*5.16,.22,.036,.07]])
 loft(graph,[[-2.79,s*1.51,-.13,.24,.14],[-.6,s*1.86,.04,.58,.52],[2.89,s*2.19,.09,.71,.65]])
 loft(red,[[-2.78,s*1.51,-.06,.24,.16],[-.54,s*1.85,.17,.63,.51],[1.67,s*2.14,.19,.75,.66],[2.65,s*2.18,.21,.68,.57]])
 loft(gold,[[-2.7,s*1.51,.08,.1,.063],[.6,s*1.98,.715,.24,.111],[2.62,s*2.17,.75,.34,.088]])
 for(let j=0;j<6;j++)rail(graph,s*(1.99+.025*j),.846,.73+j*.26,.36,.04,.095,.14*s)
 engine(s*2.19,.06,2.97,.67)
 loft(red,[[.1,s*2.4,.24,.08,.11],[2.84,s*2.97,1.13,.115,1.13],[3.23,s*3.14,1.72,.055,.56]])
 rail(gold,s*3.07,2.27,3.04,.18,.07,.49)
 rail(ion,s*5.03,.24,3.72,.077,.045,.53,s*.6)
 for(let j=0;j<4;j++)rail(graph,s*(3.11+j*.19),.218,1.68+j*.19,.07,.06,.89,s*.71)
 rail(ion,s*1.27,.31,2.03,.072,.086,2.14,s*.08)
}
function environment(pos){
 sky.position.copy(pos);stars.position.copy(pos);bodies[10].obj.quaternion.copy(cam.quaternion);bodies[10].obj.rotateZ(.21)
 light.position.copy(pos).normalize().negate()
 for(let b of bodies)if(b.id!==10)b.obj.rotation.y=(b.id===2?2.03:b.id)+time.value*(b.id===2?.009:.017)
}
// Research platform Prerna. A truss with four articulated arrays.
const station=new T.Group();world.add(station)
function beam(m,x,y,z,w,h,d){let p=mesh(new T.BoxGeometry(w,h,d),m,station);p.position.set(x,y,z);return p}
function pod(x,y,z,r,l){let p=mesh(new T.CylinderGeometry(r,r,l,24),metal(0xc3c9cd),station);p.position.set(x,y,z);p.rotation.z=pi/2
 for(let i of [-1,0,1]){let q=mesh(new T.CylinderGeometry(r*1.05,r*1.05,.18,20),i?graph:gold,station);q.position.set(x+i*l*.41,y,z);q.rotation.z=pi/2}}
beam(alloy,0,0,0,36,.57,.6);pod(0,0,0,1.72,9);pod(0,2.42,0,.98,5);pod(0,-2.42,0,.98,6)
let panel=metal(0x16438c)
for(let s of [-1,1]){
 pod(s*5.6,0,0,.85,3)
 for(let k of [9,15]){
 beam(gold,s*k,0,0,.18,28,.2)
 for(let j of [-1,1]){
 beam(graph,s*k,j*7.2,0,5.46,12.8,.2)
 for(let a of [-1,1])for(let h=0;h<10;h++)beam(panel,s*k+a*1.33,j*(1.51+h*1.25),.14,2.56,1.18,.09)
 beam(ion,s*k,j*13.6,0,1,.12,.24)
 }
 }
}
const comet=new T.Group();world.add(comet)
mesh(rock,alloy,comet).scale.setScalar(2.5);halo(0xc4faff,26,comet,1.7)
for(let i=0;i<34;i++){let p=halo(0x77bbff,14+i*.76,comet,.36*(1-i/34));p.position.set(-i*2.3,i*.61,0)}
comet.visible=station.visible=false
