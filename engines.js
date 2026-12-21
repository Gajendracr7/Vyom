const samples={},loops={}
let ready,filter,master,lastPower=0
function audio(){
 if(!window.AudioContext)return
 if(!ac){
 ac=new AudioContext();mix=ac.createGain()
 filter=ac.createBiquadFilter();filter.type='lowpass';filter.frequency.value=14000
 master=ac.createDynamicsCompressor();master.threshold.value=-13;master.knee.value=8;master.ratio.value=6;master.attack.value=.005;master.release.value=.22
 mix.connect(filter).connect(master).connect(ac.destination)
 ready=Promise.all(Object.entries(soundData).map(async ([k,s])=>{
 let raw=Uint8Array.from(atob(s),c=>c.charCodeAt(0))
 samples[k]=await ac.decodeAudioData(raw.buffer)
 if(['cabin','drive','air'].includes(k)){
 let o=ac.createBufferSource(),g=ac.createGain();o.buffer=samples[k];o.loop=true;g.gain.value=0;o.connect(g).connect(mix);o.start();loops[k]=[o,g]}}))
 }
 ac.resume();mix.gain.value=muted?0:.87
}
function cue(k,amplitude=.78,rate=1){
 if(!ac||muted)return
 if(!samples[k]){ready.then(()=>cue(k,amplitude,rate));return}
 let o=ac.createBufferSource(),g=ac.createGain();o.buffer=samples[k];o.playbackRate.value=rate;g.gain.value=amplitude;o.connect(g).connect(mix);o.start()
}
function tone(f){if(f===65)cue('ignite');else if(f===140)cue('hit');else if(f===690)cue('pulse');else if(f===780)cue('lock',.32,1.75);else if(f===330)cue('lock',.37,.9)}
function engineMix(){
 if(!ac)return
 let air=0,power=clamp(speed/200,0,1)
 if(mode==='Transit')power=.32+.62*power
 if(mode==='Orbit')power=.06
 if(keys.KeyW)power=Math.max(power,.64)
 if(keys.ShiftLeft||keys.ShiftRight)power=1
 if(local){
 power=local.walk?0:local.phase==='landed'?0:local.phase==='ascent'?1:local.phase==='descent'?.62:.27+.56*clamp(local.v/66,0,1)
 air=local.cfg.air*(local.phase==='landed'?.14:.29+.64*power)
 }
 if(power>.81&&lastPower<.7&&mode==='Manual'&&!local)cue('ignite',.53,1.28)
 lastPower=power
 let cockpit=view===1||local?.walk
 let tick=ac.currentTime
 filter.frequency.setTargetAtTime(cockpit?1840:15000,tick,.13)
 for(let [k,[o,g]] of Object.entries(loops)){
 let vol=k==='cabin'?(local?.walk?.026:cockpit?.29:.16):k==='drive'?.018+.59*power:air*.31
 g.gain.setTargetAtTime(vol,tick,.16)
 o.playbackRate.setTargetAtTime(k==='drive'?.72+.52*power:.91+.14*power,tick,.29)
 }
}
