const earth=bodies[2]
function intro(){
 let p=earth.p.clone().add(vec(-148,31,40))
 cam.position.copy(p);cam.lookAt(earth.p.clone().add(vec(14,3,-90)));cam.updateMatrixWorld()
 ship.position.set(3.6,-1.42,-16).applyMatrix4(cam.matrixWorld)
 ship.quaternion.copy(cam.quaternion);ship.rotateY(.53);ship.rotateX(.64);ship.rotateZ(.14)
 environment(p);renderer.render(world,cam)
}
const pos=vec(),up=vec(0,1,0),forward=vec(0,0,-1),dir=vec(),frame=new T.Object3D(),keys={},seen=new Set()
let state='cover',mode='Orbit',home=earth,target=bodies[3],selected=3,orbit=0,trip=null,speed=0,health=100,cool=0,shield=0,scan=0,scanHeld=false,notice=0,view=0,clean=false,yaw=0,pitch=0,zoom=1,drag=null,bank=0,impact=0,signal=false,muted=false,ac,mix,engineGain,hum,beat=0,confirmReset=false
try{for(let i of JSON.parse(localStorage.vyom22||'[]'))if(bodies[i])seen.add(i)}catch{}
function save(){try{localStorage.vyom22=JSON.stringify([...seen])}catch{}}
function announce(s,d=3){$('toast').textContent=s;notice=d}
function count(){return bodies.slice(0,8).filter(b=>seen.has(b.id)).length}
function clear(){for(let k in keys)keys[k]=false;scanHeld=false;drag=null}
function screen(s){
 state=s;clear()
 for(let k of ['cover','map','pause'])$(k).hidden=s!==k
 $('hud').hidden=s!=='fly'||clean;$('options').hidden=s==='map'||(clean&&s==='fly')
 $('visor').hidden=view!==1||s!=='fly'||clean
 if(ac)mix.gain.value=muted?0:s==='fly'?.87:.08
}
function offset(b,a=0){
 let d=b.id===9?vec(.7,.2,1):b.L.clone()
 d.applyAxisAngle(up,.79+a);d.y=.22+.23*Math.sin(a*.72)
 return d.normalize().multiplyScalar(b.r*(b.id===5?3.55:b.id===10?6.4:b.id===9?3.6:2.54)+10)
}
function lookAt(b){return b.p.clone().sub(pos).normalize()}
function align(){frame.lookAt(dir.clone().negate());frame.updateMatrixWorld()}
function capture(b,reset=true){
 leaveSite();home=b;mode='Orbit';trip=null;speed=0;orbit=0;scan=0;health=Math.min(100,health+32)
 if(reset)pos.copy(b.p).add(offset(b))
 dir.copy(lookAt(b));align();yaw=pitch=0
 announce(b.name+' orbit  •  '+(seen.has(b.id)?'Survey complete':'Hold R to scan'),3.5);tone(330,1.3,660)
}
function start(b){audio();view=0;zoom=1;clean=false;health=100;impact=shield=cool=0;target=b===earth?bodies[3]:earth;capture(b);screen('fly')}
function nearest(){let best=earth,d=Infinity;for(let b of bodies){let l=pos.distanceTo(b.p)-b.r;if(l<d){d=l;best=b}}return best}
function closeTo(b){return pos.distanceTo(b.p)<b.r*(b.id===10?8:4.6)+25}
function cruise(){
 if(mode==='Transit'){manual();return}
 if(closeTo(target)&&nearest()===target){capture(target);return}
 let a=pos.clone(),b=target.p.clone().add(offset(target)),len=a.distanceTo(b),src=nearest()
 let h=Math.min(1400,len*.15),aa=a.clone().add(vec(0,h,0)),bb=b.clone().add(vec(0,h,0))
 if(closeTo(src))aa.addScaledVector(a.clone().sub(src.p).normalize(),Math.min(len*.2,src.r*3.6))
 bb.addScaledVector(offset(target),.83)
 let curve=new T.CubicBezierCurve3(a,aa,bb,b)
 trip={curve,t:0,duration:clamp(14+len/1250,16,38),hits:0,warning:0,events:len<1300?[.54]:[.31,.69],next:0}
 mode='Transit';scan=0;pitch=yaw=0;announce('Course locked  /  '+target.name+'  •  Space deploys a shield',3);tone(65,2,285,.105)
}
function manual(){trip=null;mode='Manual';speed=Math.min(speed,90);scan=0;announce('Manual control   •   F resumes navigation',2)}
function pulse(){if(cool>0)return;shield=2.85;cool=3.7;tone(690,.75,74,.1);announce('Deflector online',1)}
function survey(dt){
 const b=nearest()
 if((scanHeld||keys.KeyR)&&mode!=='Transit'&&closeTo(b)&&!seen.has(b.id)){
 scan+=dt
 if(scan>=3){seen.add(b.id);save();scan=0;health=100;tone(330,2,990)
 if(count()===8&&!seen.has(10)){target=bodies[10];announce('Signal decoded  •  F to investigate Kaal',8)}
 else if(seen.has(10)&&count()===8)announce('EXPEDITION COMPLETE  /  Kaal signal archived',10)
 else announce(b.name+' logged  /  '+b.desc+'  •  Hull restored',4)
 }
 }else scan=0
}
const swarm=new T.InstancedMesh(rock,new T.MeshStandardMaterial({color:0x968678,flatShading:true}),62);world.add(swarm)
const bits=Array.from({length:62},()=>[rnd()*6.283,5+rnd()*32,rnd()*140,.3+rnd()*2.35])
function debris(t){
 swarm.visible=t>=0;if(t<0)return
 swarm.position.copy(pos);swarm.quaternion.copy(frame.quaternion)
 bits.forEach(([a,r,z,s],i)=>{tmp.position.set(Math.cos(a)*r,Math.sin(a)*r,80*t-z-72);tmp.rotation.set(t,a,t+a);tmp.scale.set(s,s*.8,s*.63);tmp.updateMatrix();swarm.setMatrixAt(i,tmp.matrix)})
 swarm.instanceMatrix.needsUpdate=true;swarm.frustumCulled=false
}
const streak=new T.BufferGeometry(),streakPos=new Float32Array(220*6),dust=Array.from({length:220},()=>[rnd()*6.283,5+rnd()*68,rnd()*180])
streak.setAttribute('position',new T.BufferAttribute(streakPos,3))
const trails=new T.LineSegments(streak,new T.LineBasicMaterial({color:0xacf0ff,transparent:true,opacity:.5,blending:T.AdditiveBlending,depthWrite:false}))
world.add(trails);trails.frustumCulled=false;trails.visible=swarm.visible=false
let travel=0
function particles(dt){
 trails.visible=speed>7;trails.position.copy(pos);trails.quaternion.copy(frame.quaternion)
 let amount=clamp(speed/540,0,1);travel+=dt*(8+amount*120)
 trails.material.opacity=.13+amount*.26
 dust.forEach(([a,r,z],i)=>{let x=Math.cos(a)*r,y=Math.sin(a)*r,l=(travel+z)%180-175;streakPos.set([x,y,l,x,y,l-.23-amount*8],i*6)})
 streak.attributes.position.needsUpdate=true
}
function simulate(dt){
 time.value+=dt;notice-=dt;cool-=dt;shield-=dt;impact-=dt;beat-=dt
 if(local){surfaceStep(dt);return}
 let old=pos.clone(),boost=keys.ShiftLeft||keys.ShiftRight
 if(mode==='Orbit'){
 orbit+=dt*(home.id===10?.019:.046)
 pos.copy(home.p).add(offset(home,orbit));dir.copy(lookAt(home));speed=old.distanceTo(pos)/dt
 }else if(mode==='Transit'){
 let tr=trip
 tr.t=Math.min(1,tr.t+dt*(boost?1.65:1)/tr.duration)
 let t=tr.t,e=t*t*(3-2*t)
 pos.copy(tr.curve.getPointAt(e))
 for(let b of bodies){let min=b.r*(b.id===10?4:1.32)+11
 if(pos.distanceTo(b.p)<min)pos.sub(b.p).normalize().multiplyScalar(min).add(b.p)}
 let aim=lookAt(target)
 dir.lerp(aim,Math.min(1,dt*2.9)).normalize()
 speed=old.distanceTo(pos)/dt
 let left=(tr.events[tr.next]-t)*tr.duration
 if(left<=2.5&&!tr.warning){tr.warning=1;tone(780,.25,380)}
 if(left<=0){tr.next++;tr.warning=0
 if(shield>0){announce('Debris deflected',2);tone(410,.6,870)}
 else{health-=29;impact=.8;tone(140,1,28,.23);announce('Impact  /  −29 hull',2)}
 }
 if(t>=1){capture(target);station.visible=comet.visible=false}
 }else{
 let turn=+!!(keys.KeyD||keys.ArrowRight)-+!!(keys.KeyA||keys.ArrowLeft),elev=+!!keys.ArrowUp-+!!keys.ArrowDown
 let a=Math.atan2(dir.x,-dir.z)+turn*dt*1.35,b=clamp(Math.asin(clamp(dir.y,-1,1))+elev*dt*1.1,-1.55,1.55)
 dir.set(Math.sin(a)*Math.cos(b),Math.sin(b),-Math.cos(a)*Math.cos(b));bank+=(-turn*.51-bank)*dt*4
 speed=clamp(speed+(keys.KeyS?-260:keys.KeyW?boost?290:43:0)*dt,0,boost?690:156)
 pos.addScaledVector(dir,speed*dt)
 let near=nearest(),min=near.r*(near.id===10?1.35:1.035)+5
 if(pos.distanceTo(near.p)<min){if(sites[near.id]){pos.sub(near.p).normalize().multiplyScalar(min).add(near.p);enterSite(near);return}pos.sub(near.p).normalize().multiplyScalar(min).add(near.p);speed=0;dir.copy(lookAt(near)).negate();announce('Terrain avoidance  •  Heading reversed')}
 }
 if(mode!=='Manual')bank*=Math.exp(-dt*4)
 if(health<=0){health=100;capture(home);announce('Emergency recovery  /  last safe orbit',5)}
 align();survey(dt)

}
function visor(){
 let c=$('visor'),w=c.width=innerWidth,h=c.height=innerHeight,g=c.getContext('2d')
 let grad=g.createLinearGradient(0,h*.72,0,h);grad.addColorStop(0,'#566579');grad.addColorStop(.17,'#171e28');grad.addColorStop(.9,'#050910')
 function poly(pts,fill){g.beginPath();for(let [x,y] of pts)g.lineTo(w*x,h*y);g.closePath();g.fillStyle=fill;g.fill();g.strokeStyle='#55677a';g.stroke()}
 for(let j of [0,1]){g.save();if(j){g.translate(w,0);g.scale(-1,1)}
 poly([[0,.02],[.18,0],[.1,.05],[.047,.49],[.18,.89],[0,1]],grad)
 poly([[0,.2],[.081,.048],[.028,.49],[.118,.84],[0,1]],'#05080d')
 poly([[0,.66],[.34,.87],[.41,1],[0,1]],grad)
 poly([[.063,.744],[.266,.872],[.25,.965],[.06,.94]],'#01111d')
 for(let i=0;i<22;i++){g.fillStyle=i<16?'#76eeee':'#294559';g.fillRect(w*(.078+i*.0074),h*(.79+i*.0049),w*.005,h*(.108-i*.0038))}
 g.restore()}
 g.strokeStyle='#83edff99';g.lineWidth=1
 for(let i=-3;i<=3;i++){if(!i)continue;let y=h*(.5+i*.052);g.beginPath();g.moveTo(.46*w,y);g.lineTo(.478*w,y);g.moveTo(.522*w,y);g.lineTo(.54*w,y);g.stroke()}
 g.beginPath();g.arc(w*.5,h*.5,22,0,2*pi);g.stroke()
}
function encounters(){
 station.visible=comet.visible=false
 if(!trip)return
 let q=trip.t
 if(q<.27&&home===earth){
 station.visible=true;station.quaternion.copy(frame.quaternion);station.rotateZ(.46);station.rotateY(-.34)
 station.position.set(-31,12,Math.min(90,-220+q*1070)).applyQuaternion(frame.quaternion).add(pos)
 }
 if(q>.37&&q<.64){
 comet.visible=true;comet.quaternion.copy(frame.quaternion)
 comet.position.set((q-.505)*1540,32-(q-.5)*365,-121).applyQuaternion(frame.quaternion).add(pos)
 }
}
const spaceHelp=$('help').innerHTML
function render(dt){
 engineMix()
 if(local&&local.phase!=='approach'){surfaceRender();return}
 $('help').innerHTML=spaceHelp
 $('land').hidden=!!trip||!!local||!sites[nearest().id]||!closeTo(nearest())
 $('land').textContent=giant(nearest())?'L · Dive':'L · Land'
 
 encounters()
 let shake=Math.max(impact,0)
 ship.visible=view===0;ship.position.copy(pos);ship.quaternion.copy(frame.quaternion);ship.rotateZ(bank+Math.sin(time.value*.84)*.038)
 cam.quaternion.copy(frame.quaternion);cam.rotateY(yaw);cam.rotateX(pitch);cam.rotateZ(bank*.4+shake*Math.sin(time.value*55)*.036)
 cam.position.copy(pos)
 if(view===0){cam.position.add(vec(0,4.8,18*zoom).applyQuaternion(cam.quaternion));cam.rotateX(-.105)}
 if(view===2){cam.position.add(vec(0,2.4,8*zoom).applyQuaternion(cam.quaternion));ship.visible=true;cam.rotateX(-.16)}
 let throttle=clamp(speed/430,0,1)
 cam.fov=(view===1?67:55)+throttle*12;cam.updateProjectionMatrix();cam.updateMatrixWorld()
 for(let {gas,fire,z} of exhaust){gas.scale.y=1.15+throttle*6.7+rnd()*.35;gas.position.z=z+gas.scale.y*.5;fire.material.opacity=1.34+rnd()*.35+throttle}
 particles(dt)
 let tDebris=-1
 if(trip)for(let a of trip.events){let t=(trip.t-a)*trip.duration;if(t>-1.5&&t<2.7)tDebris=t+1.5}
 debris(tDebris)
 environment(pos);renderer.render(world,cam)
 let b=nearest(),warning=trip?.warning
 $('mode').textContent=mode+'   /   '+['Chase','Cockpit','Hull'][view]
 $('name').textContent=mode==='Transit'?target.name:closeTo(b)?b.name:'Deep space'
 $('read').textContent=mode==='Transit'?Math.ceil((1-trip.t)*trip.duration)+' s  •  '+(trip.t<.17?'Departure':trip.t<.82?'Cruise':'Approach'):closeTo(b)?b.desc:'Heliocentric flight'
 $('mission').textContent=scan>0?'Surveying '+b.name:count()===8?seen.has(10)?'Expedition complete':'Investigate Kaal':count()+' / 8 planets surveyed'
 $('progress').style.width=(scan?scan/3:trip?trip.t:count()/8)*100+'%'
 $('hp').textContent=health+'%';$('bar').style.width=health+'%'
 $('speed').textContent=Math.round(speed)+' units/s'
 $('shield').textContent=shield>0?'Shield active':cool>0?'Recharge '+cool.toFixed(1)+' s':'Space  /  Shield ready'
 $('target').textContent='Target  /  '+target.name;$('dist').textContent=Math.round(pos.distanceTo(target.p)-target.r).toLocaleString()+' units'
 $('scan').disabled=!closeTo(b)||seen.has(b.id)||!!trip;$('scan').textContent=seen.has(b.id)?'Logged':'Hold R · Scan'
 $('toast').hidden=notice<=0&&!warning
 if(warning){$('toast').textContent=shield>0?'Shield active  /  Hold course':'DEBRIS   •   PRESS SPACE';$('toast').style.color='#ffcf6e'}else $('toast').style.color=''
 $('fx').style.boxShadow='inset 0 0 12vw '+(shake?'#ff4322bd':shield>0?'#2fc7ff94':'#0007')
 let p=target.p.clone().project(cam),off=p.z>1||p.z< -1
 $('marker').hidden=!!trip||home===target&&mode==='Orbit'
 $('marker').style.left=clamp(50+50*p.x*(off?-1:1),8,92)+'%';$('marker').style.top=clamp(50-50*p.y*(off?-1:1),22,72)+'%'
 $('marker').lastElementChild.textContent=target.name+(off?' · behind':'')
}
function select(id){
 selected=id;let b=bodies[id]
 Array.from($('grid').children).forEach((e,i)=>e.classList.toggle('on',id===i))
 $('detail').textContent=b.name+'  /  '+b.desc+(state==='map'&&!fromCover?'   •   '+Math.round(pos.distanceTo(b.p))+' flight units':'')+(id===10?'   •   Fictional black hole':'')
}
let fromCover=false
function chart(){
 fromCover=state==='cover';screen('map');$('grid').replaceChildren()
 $('maptitle').textContent=fromCover?'Choose departure orbit':'Choose a destination'
 $('engage').textContent=fromCover?'Launch here':'Engage autopilot';$('track').hidden=fromCover
 for(let b of bodies){
 let btn=document.createElement('button'),c=document.createElement('canvas');c.width=c.height=130
 let g=c.getContext('2d');g.save();g.beginPath();g.arc(65,65,48,0,pi*2);g.clip()
 if(b.key){let im=maps[b.key].image;g.drawImage(im,im.width/4,0,im.width/2,im.height,17,17,96,96)}
 else {g.fillStyle='black';g.fillRect(0,0,130,130)}
 let grad=g.createRadialGradient(38,42,5,65,65,54);grad.addColorStop(0,'#0000');grad.addColorStop(.55,'#0001');grad.addColorStop(1,'#000e')
 g.fillStyle=grad;g.fillRect(0,0,130,130);g.restore()
 if(b.id===5||b.id===10){g.strokeStyle=b.id===5?'#ddca9a':'#f79342';g.lineWidth=5;g.beginPath();g.ellipse(65,65,64,12,-.32,0,pi);g.stroke()}
 btn.append(c,b.name);let s=document.createElement('small');s.textContent=seen.has(b.id)?'Logged':b.id<8?'Planet 0'+(b.id+1):['Satellite','Star','Anomaly'][b.id-8]||'Dwarf planet';btn.append(s);btn.onclick=()=>select(b.id);$('grid').append(btn)
 }
 select(fromCover?2:target.id)
}
$('exit').onclick=eva;$('land').onclick=landAction;
$('launch').onclick=()=>start(earth);$('choose').onclick=$('nav').onclick=chart
$('back').onclick=()=>screen(fromCover?'cover':'fly')
$('engage').onclick=()=>{if(fromCover)return start(bodies[selected]);if(local)toOrbit();target=bodies[selected];screen('fly');trip=null;mode='Manual';cruise()}
$('track').onclick=()=>{if(local)toOrbit();target=bodies[selected];if(trip)manual();screen('fly');announce('Tracking '+target.name+'   •   F to fly')}
function pause(){
 if(state==='map')return $('back').click()
 if(state==='pause')return screen('fly')
 if(state!=='fly')return
 confirmReset=false;$('startover').textContent='New expedition'
 $('log').textContent='Survey log   /   '+([...seen].map(i=>bodies[i].name).join(', ')||'Empty')
 screen('pause')
}
$('resume').onclick=pause;$('reset').onclick=()=>start(earth)
$('startover').onclick=()=>{if(!confirmReset){confirmReset=true;$('startover').textContent='Clear survey log? Click again';return}seen.clear();save();start(earth)}
$('sound').onclick=()=>{muted=!muted;$('sound').textContent=muted?'Sound off':'Sound on';if(ac)mix.gain.value=muted?0:.87}
$('quality').onclick=()=>{high=!high;$('quality').textContent=high?'High':'Balanced';size();if(state==='cover')intro()}
$('fullscreen').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.()
$('scan').onpointerdown=e=>{e.target.setPointerCapture(e.pointerId);scanHeld=true}
$('scan').onlostpointercapture=()=>scanHeld=false
window.onkeydown=e=>{
 if(['Space','ArrowUp','ArrowDown','ArrowRight','ArrowLeft'].includes(e.code))e.preventDefault()
 if(e.repeat)return
 let k=e.code
 if(k==='Escape'||k==='KeyP')return pause()
 if(state==='map'&&k==='KeyM')return $('back').click()
 if(state==='cover'&&k==='Enter')return start(earth)
 if(state!=='fly')return
 keys[k]=true
 if(k==='KeyL')return landAction()
 if(local){
 if(k==='KeyE')return eva()
 if(k==='KeyO')return toOrbit()
 if(!['KeyC','KeyM','KeyV','KeyH'].includes(k)||local.walk&&k==='KeyC')return
 }
 if(['KeyW','KeyS','ArrowUp','ArrowDown','ArrowRight','ArrowLeft','KeyA','KeyD'].includes(k)&&mode!=='Manual')manual()
 if(k==='KeyM')chart()
 if(k==='KeyF')cruise()
 if(k==='KeyO'){let b=nearest();if(closeTo(b))capture(b);else announce('Approach a planet first')}
 if(k==='Space')pulse()
 if(k==='KeyH'){clean=!clean;$('hud').hidden=$('options').hidden=clean;$('visor').hidden=view!==1||clean}
 if(k==='KeyC'){view=(view+1)%3;yaw=pitch=0;$('visor').hidden=view!==1||clean;visor()}
 if(k==='KeyV'){yaw=pitch=0;zoom=1}
}
window.onkeyup=e=>keys[e.code]=false
renderer.domElement.onpointerdown=e=>{if(state==='fly'){drag=[e.clientX,e.clientY];renderer.domElement.setPointerCapture(e.pointerId)}}
window.onpointermove=e=>{if(drag){yaw-=(e.clientX-drag[0])*.006;pitch=clamp(pitch-(e.clientY-drag[1])*.006,-1.4,1.4);drag=[e.clientX,e.clientY]}}
window.onpointerup=()=>drag=null
window.onwheel=e=>{if(state==='fly')zoom=clamp(zoom+e.deltaY*.0008,.78,2.6)}
window.onblur=()=>{if(state==='fly')pause()}
window.addEventListener('resize',()=>{visor();if(state==='cover')intro()})
let previous=0
function tick(now){
 requestAnimationFrame(tick);let dt=clamp((now-previous)/1000,.001,.1);previous=now
 if(state==='fly'){for(let t=dt;t>1e-8;t-=1/60)simulate(Math.min(t,1/60));render(dt)}
}
Promise.all(loaded).then(()=>{intro();$('boot').hidden=true;requestAnimationFrame(tick)}).catch(e=>{$('boot').textContent='Texture loading failed. Reopen the complete game file.';console.error(e)})
