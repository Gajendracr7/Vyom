import numpy as np, scipy.signal as sp, scipy.io.wavfile as wav,subprocess as sub, pathlib,base64,json
rng=np.random.default_rng(8053)
rate=44100
def band(a,b):
 y=sp.sosfilt(sp.butter(3,[a,b],fs=rate,btype='band',output='sos'),rng.normal(size=t.size))
 return y/(y.std()+1e-7)
def hz(f):
 return np.sin(np.cumsum(np.broadcast_to(f,t.shape))*2*np.pi/rate)
def env(start,attack,decay):
 x=np.maximum(t-start,0)
 return (1-np.exp(-x/attack))*np.exp(-x/decay)
sounds={}
for name,length in [('cabin',10),('drive',12),('air',9),('ignite',5.8),('brake',4.2),('lock',2.6),('pulse',2.3),('hit',2)]:
 loop=name in ('cabin','drive','air')
 t=np.arange(int((length+(.6 if loop else 0))*rate))/rate
 bass=band(26,86); flutter=band(.8,4)
 f=40.5+.7*flutter+.4*band(7,14)
 phase=np.cumsum(f)*2*np.pi/rate
 core=.65*np.sin(phase)+.46*np.sin(2*phase+.6)+.31*np.sin(3*phase)+.1*np.sin(5*phase)
 def channel():
  low=.58*bass+.42*band(39,115)
  grain=.5*band(85,192)+.22*band(175,410)+.10*band(500,1350)+.038*band(1350,4200)
  if name=='cabin':
   return (.5*low+.65*core+.29*grain+.12*hz(159+flutter*2)+.08*hz(238+band(1,3)))*(.84+.045*flutter)
  if name=='drive':
   r=band(6,19)
   return np.tanh((.84*low+.95*grain+.48*core)*(.93+.13*r+.055*flutter))+.34*low+.16*grain+.062*hz(415+flutter*5+r*1.5)
  if name=='air':return (.19*low+grain+.12*band(680,2800))*(.82+.13*flutter)
  if name in ('ignite','brake','pulse'):
   q={'ignite':1.09,'brake':.52,'pulse':.17}[name]
   sweep=np.clip(t/q,0,1)**2
   launch=env(q,.021,.68*q+.32)
   ramp=np.minimum(1,t/q)*np.exp(-np.maximum(0,t-q)*5)
   pitch=hz(65+345*sweep+flutter*3)+.42*hz(172+612*sweep)
   return ramp*(.15*pitch+grain*.53)+launch*(hz(34+102*np.exp(-np.maximum(0,t-q)*12))+.93*low+grain)+env(q+.09,.13,1.2*q+.2)*(.5*low+.73*grain)+env(.02,.01,.1)*(.62*grain+low)
  y=np.zeros_like(t)
  for x,w in ([(.02,.55),(.21,.43),(.78,1),(.88,.5),(1.23,.38)] if name=='lock' else [(.015,1),(.105,.44),(.39,.32)]):
   y+=w*(env(x,.002,.054)*(grain*1.7+.34*band(1200,5600))+env(x,.006,.2)*(low+hz(48+105*np.exp(-np.maximum(t-x,0)*24)))+.18*env(x,.001,.18)*hz(311+flutter))
  return y
 audio=np.stack([channel(),channel()],axis=1)
 for delay,g in [(.049,.17),(.089,.13),(.166,.095),(.307,.07),(.45,.045)]:
  n=int(delay*rate);audio[n:]+=g*audio[:-n,::-1]
 audio=sp.sosfilt(sp.butter(2,27,fs=rate,btype='highpass',output='sos'),audio,axis=0)
 if loop:
  n=int(rate*.6);w=np.linspace(0,np.pi/2,n)[:,None]
  audio[:n]=audio[:n]*np.sin(w)+audio[-n:]*np.cos(w);audio=audio[:-n]
 else:audio*=np.minimum(1,t[:,None]*140)*np.clip((length-t[:,None])/.45,0,1)
 audio=np.tanh(audio*(.38 if loop else .24)/audio.std())*.86
 wav.write('sound/'+name+'.wav',rate,np.int16(32767*audio))
 sub.run(['ffmpeg','-loglevel','error','-y','-i','sound/'+name+'.wav','-c:a','libvorbis','-q:a','5','sound/'+name+'.ogg'],check=True)
 sounds[name]=base64.b64encode(pathlib.Path('sound/'+name+'.ogg').read_bytes()).decode()
pathlib.Path('soundbank.js').write_text('const soundData='+json.dumps(sounds))
