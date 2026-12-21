// Surface coordinates are local metres. One active landing region at a time.
let local=null
const sites={
 0:['Caloris rim',0x716961,0xccc3ad,0x030308,0x171322,0,1],
 1:['Ishtar highlands',0x82411a,0xd99249,0xef9936,0xffda81,1,0],
 2:['Himalayan valley',0x435f31,0x6b7565,0x2468b5,0xffeed2,1,0],
 3:['Valles foothills',0x9e4125,0xe5a064,0x813e2b,0xffbe81,.58,0],
 4:['Jovian jet stream',0xcc8158,0xffdfac,0x67382c,0xf9ce95,1,0],
 5:['Golden cloud deck',0xf3c065,0xffedbb,0x635335,0xffe6b5,1,0],
 6:['Methane haze',0x43a4ad,0xa9fafd,0x155177,0xadf6f0,1,0],
 7:['Midnight storm',0x23489b,0x6aafff,0x071137,0x759dff,1,0],
 8:['Tranquility rim',0x636367,0xbbb9b6,0x010106,0x141628,0,1],
 11:['Occator basin',0x474546,0xacaaa9,0x010205,0x11101c,0,1],
 12:['Sputnik ice fields',0x996452,0xe5e4d9,0x010617,0x558bc9,.05,0],
 13:['Crystal escarpment',0x526780,0xdaebff,0x010108,0x201d33,0,0],
 14:['Ochre basin',0x813224,0xd98a58,0x03000b,0x25131c,0,1],
 15:['Frost plains',0x798395,0xf8fbff,0x03010c,0x211831,0,1]
}
const giant=b=>b.id>=4&&b.id<=7
function smooth(a,b,t){t=clamp((t-a)/(b-a),0,1);return t*t*(3-2*t)}
function buildSite(b){
 let [name,lo,hi,top,horizon,air,craters]=sites[b.id],gas=giant(b),scene=new T.Scene(),ice=b.id>=12&&b.id!==14
 let s=1953+b.id*479,rand=()=>((s=s*16807%2147483647)/2147483647),grid=Float32Array.from({length:65536},rand)
 function noise(x,y){
 let i=Math.floor(x),j=Math.floor(y),u=smooth(0,1,x-i),v=smooth(0,1,y-j)
 let f=(a,b)=>grid[(a&255)+((b&255)<<8)]
 return (f(i,j)*(1-u)+f(i+1,j)*u)*(1-v)+(f(i,j+1)*(1-u)+f(i+1,j+1)*u)*v
 }
 let pits=[]
 if(craters)for(let i=0;i<27;i++)pits.push([rand()*1600-800,rand()*1600-800,20+rand()*102])
 function terrain(x,z){
 let d=Math.hypot(x,z),roll=noise(x*.0031+23,z*.0031)*60-30
 let ridge=1-Math.abs(2*noise(x*.00155+5,z*.00167+2)-1)
 let m=smooth(170,920,d)*(gas?145:b.id===2?520:ice?340:240)
 let f=noise(x*.007,z*.007)*.42+noise(x*.018,z*.018)*.17+noise(x*.054,z*.054)*.046+noise(x*.16,z*.16)*.012
 let y=(roll+f*27-9+ridge*ridge*m*(.41+f*1.5))
 if(craters)for(let [a,c,r] of pits){let t=((x-a)**2+(z-c)**2)/(r*r);if(t<1.65)y+=r*(.12*Math.exp(-((t-.91)**2)*22)-.36*Math.max(0,1-t))}
 return y*smooth(13,75,d)
 }
 let fog=gas?.0019:air>.9?.0011:.00053
 scene.fog=new T.FogExp2(horizon,fog)
 let lightDir=vec(-.72,.48,-.82).normalize()
 let sun=new T.DirectionalLight(b.id===1?0xffbd63:ice?0xe8f1ff:0xffe3bf,gas?1.75:2.35)
 sun.position.copy(lightDir).multiplyScalar(500);scene.add(sun.target)
 sun.castShadow=!gas;sun.shadow.mapSize.set(1536,1536);sun.shadow.normalBias=.065;sun.shadow.bias=-.00012
 Object.assign(sun.shadow.camera,{left:-60,right:60,top:60,bottom:-60,near:1,far:850})
 scene.add(sun,new T.HemisphereLight(air?0xfff3e7:0xb7caf1,lo,gas?1.65:.91))
 let dome=sphere(4800,shader(`uniform vec3 top,hz,lightDir;uniform float air;
 float hash(vec2 p){return fract(sin(dot(p,vec2(37.13,91.7)))*43758.5);}
 float noise(vec2 p){vec2 f=fract(p);f=f*f*(3.-2.*f);vec2 a=floor(p);return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),mix(hash(a+vec2(0,1)),hash(a+1.),f.x),f.y);}
 void main(){
 vec3 d=normalize(W-cameraPosition);float h=max(d.y,0.),l=length(d-lightDir);
 vec3 c=mix(hz,top,smoothstep(0.,.59,h));
 if(air>.25&&h>.01){
 vec2 p=d.xz/(h+.07)*2.+vec2(time*.016,0.);
 float m=0.;float k=.56;for(int j=0;j<5;j++){m+=k*noise(p);p=p*2.08+1.;k*=.49;}
 c=mix(c,vec3(1.,.93,.84),smoothstep(.45,.78,m)*smoothstep(.0,.18,h)*air*.82);}
 if(air<.25)c+=vec3(step(.9985,hash(floor(d.xy*710.)))*.42*smoothstep(.1,.44,h));
 c+=vec3(1.,.79,.55)*(.016/(l+.005)+.16*exp(-l*6.)+1.-smoothstep(.027,.03,l));
 gl_FragColor=vec4(c,1.);}`,{top:new T.Color(top).convertLinearToSRGB(),hz:new T.Color(horizon).convertLinearToSRGB(),lightDir,air},{side:T.BackSide,depthWrite:false}),scene)
 let terrainGeo=new T.PlaneGeometry(2,2,300,300),p=terrainGeo.attributes.position,col=[],c0=new T.Color(lo),c1=new T.Color(hi)
 for(let i=0;i<p.count;i++){
 let f=t=>t*(355+1700*t*t),x=f(p.getX(i)),z=-f(p.getY(i)),y=terrain(x,z)
 p.setXYZ(i,x,y,z)
 let tint=clamp(.22+noise(x*.02,z*.02)*.4+.22*Math.sin(y*.22+Math.cos(x*.015))+.25*rand()+y*.001,0,1)
 let c=c0.clone().lerp(c1,tint)
 if(b.id===2)c.lerp(new T.Color(0xe6edf0),smooth(120,245,y+rand()*30))
 col.push(c.r,c.g,c.b)
 }
 terrainGeo.setAttribute('color',new T.Float32BufferAttribute(col,3));terrainGeo.computeVertexNormals()
 let texC=document.createElement('canvas');texC.width=texC.height=512
 let g=texC.getContext('2d'),im=g.createImageData(512,512)
 for(let i=0;i<512*512;i++){let x=i%512,z=i>>9,v=clamp(132+rand()*61+noise(x/8,z/8)*76+noise(x/32,z/32)*29,0,255);im.data.set([v,v,v,255],i*4)}
 g.putImageData(im,0,0);let tex=new T.CanvasTexture(texC);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4
 let uv=terrainGeo.attributes.uv
 for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)/19,p.getZ(i)/19)
 let land=mesh(terrainGeo,new T.MeshStandardMaterial({vertexColors:true,roughness:1,map:gas?null:tex,bumpMap:gas?null:tex,bumpScale:.19}),scene)
 function scatter(geo,mat,n,fn){
 let o=new T.InstancedMesh(geo,mat,n)
 for(let i=0;i<n;i++){let a=rand()*pi*2,r=9+rand()**2*850,x=r*Math.sin(a),z=r*Math.cos(a)
 tmp.position.set(x,terrain(x,z),z);tmp.rotation.set(0,0,0);tmp.scale.set(1,1,1);fn(tmp,r,i);tmp.updateMatrix();o.setMatrixAt(i,tmp.matrix)}
 o.castShadow=o.receiveShadow=true;scene.add(o);return o
 }
 land.receiveShadow=true
 if(!gas){
 scatter(rock,new T.MeshStandardMaterial({color:lo,roughness:1}),2600,(o,r,i)=>{
 let f=.07+rand()**4*Math.min(6,r*.026);o.scale.set(f,ice?f*1.95:f*.73,f*.79);o.rotation.set(rand(),rand()*6,rand());o.position.y-=.1*f})
 if(b.id===2){
 let c=document.createElement('canvas');c.width=256;c.height=512
 let g=c.getContext('2d');g.fillStyle='#472914';g.fillRect(124,12,8,500)
 for(let j=0;j<540;j++){
 let y=440-rand()*429,k=rand()>.5?1:-1,w=(y*.26+3)*(.35+.65*rand())
 g.strokeStyle='rgb('+Math.floor(14+rand()*21)+','+Math.floor(48+rand()*42)+',31)'
 g.lineWidth=2;g.beginPath();g.moveTo(128,y)
 for(let l=0;l<19;l++){let u=l/18,x=128+k*w*u,v=y+w*.32*u+rand()*5;g.lineTo(x,v);g.lineTo(x+k*6,v-rand()*21);g.lineTo(x,v)}
 g.stroke()
 }
 let pine=new T.CanvasTexture(c);pine.colorSpace=T.SRGBColorSpace
 let trees=scatter(new T.PlaneGeometry(1,1),new T.MeshLambertMaterial({map:pine,alphaTest:.35,side:T.DoubleSide}),2700,(o,r)=>{
 let h=4+rand()*11;o.position.y+=h*.4;o.scale.set(h*.56,h,1);o.rotation.y=rand()*pi;if(r<55||o.position.y>116||Math.abs(o.position.x)<26)o.scale.setScalar(0)})
 let pair=trees.clone()
 for(let j=0;j<trees.count;j++){trees.getMatrixAt(j,tmp.matrix);tmp.matrix.multiply(new T.Matrix4().makeRotationY(pi/2));pair.setMatrixAt(j,tmp.matrix)}
 scene.add(pair)
 }
 }else{
 land.visible=false
 let m=dome.material
 m.uniforms.grain={value:tex};m.uniforms.lightC={value:c1.clone().convertLinearToSRGB()};m.uniforms.deepC={value:c0.clone().convertLinearToSRGB()}
 m.fragmentShader=m.fragmentShader.replace('uniform vec3 top;', 'uniform vec3 top;').replace('uniform vec3 top,hz','uniform sampler2D grain; uniform vec3 lightC,deepC; uniform vec3 top,hz')
 .replace('gl_FragColor=vec4(c,1.);',`
 if(d.y<0.015){
 vec3 p=cameraPosition;float trans=1.;vec3 sum=vec3(0.);
 float stepLen=clamp(12./max(.16,-d.y),12.,58.);
 p+=d*max(0.,(p.y-130.)/max(.025,-d.y));
 for(int i=0;i<22;i++){
 vec2 uv=p.xz*.00131+vec2(time*.004,0.)+p.y*vec2(.00033,.00012);
 float n=noise(uv*4.)*.55+noise(uv*11.)*.27+noise(uv*27.)*.14+noise(uv*61.)*.07;
 float density=smoothstep(.29,.61,n-p.y*.0049)*.47;
 vec3 layer=mix(deepC*.32,lightC*1.02,smoothstep(-35.,184.,p.y+n*54.));
 sum+=trans*density*layer;trans*=1.-density;
 p+=d*stepLen;if(trans<.02)break;
 }
 c=mix(c,sum+trans*hz,smoothstep(0.,.16,-d.y)*.96);
 }
 gl_FragColor=vec4(c,1.);`)
 }
 let earthrise
 if(b.id===8){earthrise=sphere(100,basic(0xffffff,{map:maps.earth_daymap,fog:false}),scene);earthrise.position.set(-310,294,-1370);earthrise.rotation.y=1.55}
 let shade=mesh(new T.CircleGeometry(1,48),basic(0x110b09,{transparent:true,opacity:.6,depthWrite:false}),scene);shade.rotation.x=-pi/2
 let dustFX=new T.BufferGeometry(),grains=new Float32Array(530*3)
 dustFX.setAttribute('position',new T.BufferAttribute(grains,3))
 let spray=new T.Points(dustFX,new T.PointsMaterial({color:hi,size:.081,transparent:true,opacity:.52,depthWrite:false}));spray.frustumCulled=false;scene.add(spray)
 let landing=new T.Group();scene.add(landing)
 for(let o of ship.children)if(o.isMesh&&!o.material.transparent)o.castShadow=o.receiveShadow=true
 for(let i=0;i<3;i++){let a=i*2*pi/3
 let leg=mesh(new T.CylinderGeometry(.09,.14,1.58,10),alloy,landing)
 leg.position.set(Math.sin(a)*1.94,-.88,-Math.cos(a)*2.36)
 leg.castShadow=true;let foot=mesh(new T.BoxGeometry(.65,.15,.88),graph,landing);foot.position.copy(leg.position);foot.position.y=-1.69}
 return {b,scene,spray,grains,sun,lightDir,shade,landing,dome,terrain,gas,cfg:{name,air},phase:'descent',t:0,x:0,z:0,y:520,angle:0,v:0,walk:false,wx:0,wz:0,rot:0,base:0}
}
function leaveSite(){
 if(!local)return
 world.add(ship);local.sun.shadow.dispose();renderer.shadowMap.enabled=false;for(let e of exhaust)e.gas.visible=e.fire.visible=true
 let keep=new Set([rock,ball]),materials=new Set([graph,alloy])
 local.scene.traverse(o=>{if(o.geometry&&!keep.has(o.geometry)&&!o.isSprite)o.geometry.dispose()
 if(o.material&&!materials.has(o.material)){if(o.material.map&&o.material.map!==maps.earth_daymap)o.material.map.dispose();o.material.dispose()}})
 local=null;$('veil').style.opacity=0;$('exit').hidden=true;$('scan').hidden=false
}
function enterSite(b){
 if(!sites[b.id])return announce('No landing zone here')
 local=buildSite(b);local.start=pos.clone();local.approach=clamp((pos.distanceTo(b.p)/b.r-1.09)*2.4,.45,4)
 local.phase='approach';trip=null;mode='Descent';home=b;target=b;speed=scan=0;pitch=yaw=0;clear()
 cue('brake');announce(giant(b)?'Cloud dive initiated':'Approach locked  /  '+sites[b.id][0],2.8)
}
function landAction(){
 if(!local){
 let b=nearest()
 if(trip||!closeTo(b))return announce('Enter a nearby orbit first')
 return enterSite(b)
 }
 let a=local
 if(a.walk)return announce('E  /  Return to ship')
 if(a.phase==='landed'){a.phase='ascent';a.t=0;cue('ignite');announce('Liftoff  /  W for low flight · L for orbit')}
 else if(a.phase==='flight'){a.phase='settle';a.t=0;a.base=a.y;cue('brake')}
 else if(a.phase==='clouds'||a.phase==='ascent')toOrbit()
}
function toOrbit(){
 if(!local)return
 let b=local.b;leaveSite();capture(b);clear();cue('ignite',.65);announce('Orbit restored  /  '+b.name)
}
function eva(){
 let a=local;if(!a||a.phase!=='landed')return
 a.walk=!a.walk;yaw=pitch=0;a.wx=a.x+Math.sin(a.angle)*13;a.wz=a.z+Math.cos(a.angle)*13
 if(a.walk){view=0;$('visor').hidden=true}
 cue('lock');announce(a.walk?'On foot  /  Drag to look · WASD to explore':'Back aboard')
}
function surfaceStep(dt){
 let a=local;a.t+=dt
 let turn=+!!(keys.KeyD||keys.ArrowRight)-+!!(keys.KeyA||keys.ArrowLeft)
 let throttle=+!!keys.KeyW-+!!keys.KeyS
 if(a.phase==='approach'){
 let t=clamp(a.t/a.approach,0,1),p=a.start.clone().sub(a.b.p)
 pos.copy(p).setLength(T.MathUtils.lerp(p.length,a.b.r*1.045,smooth(0,1,t))).add(a.b.p)
 dir.copy(lookAt(a.b));align();speed=65
 $('veil').style.opacity=smooth(.7,1,t)
 if(t>=1){a.t=0;a.phase='descent';a.scene.add(ship);a.z=228;cue('brake',.65,.76)}
 return
 }
 if(a.phase==='descent'){
 let u=clamp(a.t/11,0,1)
 $('veil').style.opacity=1-smooth(0,.85,a.t)
 a.z=228*(1-u)**2;a.y=(a.gas?146:1.79)+490*(1-u)**2.4;a.v=42*(1-u)
 if(u>=1){a.phase=a.gas?'clouds':'landed';a.t=0;cue(a.gas?'brake':'lock');announce(a.gas?'Cloud cruise  /  W to accelerate':'Touchdown  /  E to step outside · L to launch',5)}
 }else if(a.phase==='landed'){
 a.v=0
 if(a.walk){
 let v=(keys.ShiftLeft?12:4.8)*dt
 if((throttle||keys.KeyD||keys.KeyA)&&a.t>(a.step||0)){a.step=a.t+(keys.ShiftLeft?.29:.49);cue('hit',.14,.8+Math.random()*.3)}
 yaw+=(+!!keys.ArrowLeft-+!!keys.ArrowRight)*dt*1.6
 let side=+!!keys.KeyD-+!!keys.KeyA,ang=a.angle+yaw
 a.wx=clamp(a.wx+v*(side*Math.cos(ang)-throttle*Math.sin(ang)),-720,720)
 a.wz=clamp(a.wz-v*(side*Math.sin(ang)+throttle*Math.cos(ang)),-720,720)
 if(Math.hypot(a.wx-a.x,a.wz-a.z)<5.2){let q=Math.atan2(a.wx-a.x,a.wz-a.z);a.wx=a.x+5.2*Math.sin(q);a.wz=a.z+5.2*Math.cos(q)}
 }
 }else if(a.phase==='ascent'){
 a.y=1.79+42*smooth(.7,4.2,a.t)
 if(a.t>4.2){a.phase='flight';announce('WASD to fly  /  L to touch down · O to orbit',4)}
 }else if(a.phase==='settle'){
 a.v=0;a.y=1.79+(a.base-1.79)*(1-smooth(0,4.7,a.t))
 if(a.t>=4.7){a.phase='landed';a.step=0;cue('lock');announce('Touchdown  /  E to explore')}
 }else{
 a.angle-=turn*dt*1.14
 a.v=clamp(a.v+dt*(throttle*36-(throttle?0:Math.sign(a.v)*9)),0,keys.ShiftLeft?92:55)
 a.x-=Math.sin(a.angle)*a.v*dt;a.z-=Math.cos(a.angle)*a.v*dt
 if(Math.max(Math.abs(a.x),Math.abs(a.z))>740){a.angle+=pi;a.v=8;a.x=clamp(a.x,-738,738);a.z=clamp(a.z,-738,738);announce('Survey boundary  /  Turning back')}
 a.y=clamp(a.y+dt*44*(+!!keys.ArrowUp-+!!keys.ArrowDown),a.gas?120:10,330)
 }
 speed=a.v;survey(dt)
}
function surfaceRender(){
 let a=local,b=a.b,h=a.terrain(a.x,a.z),landed=a.phase==='landed'
 let y=h+a.y
 ship.position.set(a.x,y,a.z);ship.rotation.set(a.phase==='descent'?-.07:0,a.angle,0,'YXZ');ship.visible=view!==1||a.walk
 a.spray.visible=!a.gas&&a.y<14&&!landed
 if(a.spray.visible){
 a.spray.position.set(a.x,h,a.z)
 for(let i=0;i<530;i++){
 let q=(a.t*.86+i*.618)%1,ang=i*165.57,r=1.1+q*(10+Math.sin(i)*4)
 a.grains.set([r*Math.cos(ang),.065+Math.sin(pi*q)*(.9+.63*Math.cos(i*43)),r*Math.sin(ang)],i*3)
 }
 a.spray.geometry.attributes.position.needsUpdate=true
 }
 a.landing.position.copy(ship.position);a.landing.rotation.y=a.angle;a.landing.visible=!a.gas&&a.y<23&&ship.visible
 a.shade.position.set(a.x,h+.092,a.z);a.shade.scale.set(4,5,1);a.shade.material.opacity=.58*(1-smooth(2,32,a.y));a.shade.visible=false
 for(let {gas,fire,z} of exhaust){gas.visible=fire.visible=!landed;gas.scale.y=1+a.v/23;gas.position.z=z+gas.scale.y*.5}
 cam.fov=62;cam.updateProjectionMatrix()
 let q=a.angle+yaw
 if(a.walk){cam.position.set(a.wx,a.terrain(a.wx,a.wz)+1.82,a.wz);cam.rotation.set(pitch,q,0,'YXZ')}
 else if(view===1){cam.position.copy(ship.position).add(vec(0,1.1,0));cam.rotation.set(pitch-.14-.4*smooth(55,390,a.y),q,0,'YXZ')}
 else{
 let d=(view===2?12:19)*zoom
 let elev=clamp(.24+pitch+.38*smooth(55,370,a.y),-.12,1.45)
 cam.position.set(a.x+Math.sin(q)*d*Math.cos(elev),y+d*Math.sin(elev),a.z+Math.cos(q)*d*Math.cos(elev))
 cam.position.y=Math.max(cam.position.y,a.terrain(cam.position.x,cam.position.z)+1.3)
 cam.lookAt(a.x,y+(a.gas?-1.9:1.63),a.z)
 }
 renderer.shadowMap.enabled=!a.gas;renderer.shadowMap.type=T.PCFSoftShadowMap
 a.sun.target.position.copy(a.walk?cam.position:ship.position);a.sun.position.copy(a.sun.target.position).addScaledVector(a.lightDir,500)
 a.dome.position.copy(cam.position);renderer.render(a.scene,cam)
 $('mode').textContent=b.name+' / '+(a.walk?'EVA':a.phase);$('name').textContent=a.cfg.name
 $('read').textContent=a.walk?Math.round(Math.hypot(a.wx-a.x,a.wz-a.z))+' m to ship':a.gas?'Atmospheric survey':Math.round(a.y-1.79)+' m above terrain'
 $('target').textContent=a.gas?'No solid surface':'Landing zone'
 $('dist').textContent='O · Return to orbit'
 $('exit').hidden=!landed;$('exit').textContent=a.walk?'E · Board':'E · Exit ship'
 $('land').hidden=a.walk||!['landed','flight','clouds','ascent'].includes(a.phase)
 $('land').textContent=landed?'L · Launch':a.phase==='flight'?'L · Land':'L · Orbit'
 $('scan').hidden=true;$('marker').hidden=true
 $('hp').textContent=health+'%';$('speed').textContent=a.walk?'Suit telemetry':Math.round(a.v*3.6)+' km/h'
 $('shield').textContent=seen.has(b.id)?'Survey logged':'Hold R · Survey'
 $('mission').textContent=scan?'Scanning':b.desc
 $('progress').style.width=(scan?scan/3:seen.has(b.id)?1:0)*100+'%'
 $('help').innerHTML=a.walk?'WASD · Walk &nbsp; Shift · Run &nbsp; Mouse drag · Look<br>E · Return to ship':landed?'E · Explore on foot &nbsp; L · Lift off<br>Drag to look around &nbsp; H · Hide HUD':'W S · Speed &nbsp; A D · Turn &nbsp; ↑ ↓ · Altitude<br>C · Camera &nbsp; O · Return to orbit'
 $('toast').hidden=notice<=0
}
