"""Original procedural score and menu sounds for Crystal Chronicles; no sampled music."""
from pathlib import Path
import math, wave, subprocess, tempfile
import numpy as np
SR=32000
ROOT=Path(__file__).resolve().parents[1]/'dist'/'audio'
ROOT.mkdir(exist_ok=True)
rng=np.random.default_rng(137)
def freq(n): return 440*2**((n-69)/12)
def tone(note, seconds, kind):
    t=np.arange(max(1,int(seconds*SR)))/SR
    f=freq(note); p=2*np.pi*f*t
    if kind=='bell':
        x=.73*np.sin(p)+.24*np.sin(p*2.005)+.11*np.sin(p*3.01)+.06*np.sin(p*5.02)
        a=.008; env=np.exp(-t/(seconds*.54))
    elif kind=='lead':
        wob=.24*np.sin(2*np.pi*5.2*t)
        x=.73*np.sin(p+wob)+.21*np.sin(2*p+wob)+.1*np.sin(3*p+wob)+.035*np.sin(5*p)
        a=.035;env=.78+.22*np.exp(-t/.18)
    elif kind=='pad':
        x=.53*np.sin(p)+.19*np.sin(p*1.003)+.17*np.sin(2*p)+.07*np.sin(3*p)
        a=.14;env=.82+.18*np.cos(t*2)
    elif kind=='bass':
        x=.75*np.sin(p)+.23*np.sin(2*p)+.05*np.sin(3*p)
        a=.012;env=np.exp(-t/(seconds*.72))
    elif kind=='kick':
        x=np.sin(2*np.pi*(43*t+37*(1-np.exp(-t*38))/38));a=.003;env=np.exp(-t*13)
    else:
        noise=rng.standard_normal(len(t));x=(noise-np.r_[0,noise[:-1]])*.35
        a=.002;env=np.exp(-t*(22 if kind=='snare' else 48))
    env=env*np.minimum(1,t/max(a,1/SR))*np.minimum(1,(seconds-t)/min(.09,seconds*.3))
    return x*env
def writewav(path,y,peak=.8):
    y=np.asarray(y);m=np.max(np.abs(y))
    if m>0:y=y*(peak/m)
    z=np.clip(y,-1,1)
    with wave.open(str(path),'wb') as w:
        w.setnchannels(1 if z.ndim==1 else z.shape[1]);w.setsampwidth(2);w.setframerate(SR);w.writeframes((z*32767).astype('<i2').tobytes())
def track(name,bpm,progressions,melody,battle=False):
    beat=60/bpm; L=round(len(progressions)*4*beat*SR); mix=np.zeros((L,2))
    def add(n,start,d,kind,amp,pan=0):
        y=tone(n,d*beat,kind)*amp; idx=(np.arange(len(y))+round(start*beat*SR))%L
        g=[math.sqrt((1-pan)/2),math.sqrt((1+pan)/2)]
        for c in range(2):np.add.at(mix[:,c],idx,y*g[c])
    for i,(root,notes) in enumerate(progressions):
        b=i*4
        for j,n in enumerate(notes):
            add(n,b,4.05,'pad',.11,[-.6,.2,.55][j%3])
        arp=[notes[0],notes[1],notes[2],notes[1],notes[0]+12,notes[2],notes[1],notes[2]]
        for k,n in enumerate(arp):
            add(n+12,b+k*.5,.72 if not battle else .42,'bell',.048 if not battle else .045,(-.48 if k%2 else .48))
        if battle:
            for k,n in enumerate([root,root,root+12,root,root+7,root,root+12,root+7]):
                add(n,b+k*.5,.40,'bass',.12)
            for k in (0,1.5,2.5):add(36,b+k,.45,'kick',.14)
            for k in (1,3):add(40,b+k,.25,'snare',.05,.12)
            for k in range(8):add(48,b+k*.5,.12,'hat',.022,-.1)
        else:
            add(root,b,1.85,'bass',.12);add(root+7,b+2,1.65,'bass',.09)
        for start,d,n in melody[i]:
            add(n,b+start,d,'lead' if battle else 'bell',.18 if battle else .23,.08)
            if not battle:add(n,b+start+.33,d*.9,'bell',.036,-.65)
    mix=mix+np.roll(mix[:,::-1],int(.17*SR),axis=0)*.12+np.roll(mix,int(.31*SR),axis=0)*.07
    # Gentle saturation, then encoding with gapless metadata.
    mix=np.tanh(mix*1.4)
    with tempfile.TemporaryDirectory() as td:
        f=Path(td)/'track.wav';writewav(f,mix,.72)
        subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(f),'-c:a','libmp3lame','-b:a','112k',str(ROOT/(name+'.mp3'))],check=True)
T=[(45,[57,60,64]),(41,[53,57,60]),(48,[55,60,64]),(43,[55,59,62]),(45,[57,60,64]),(40,[52,56,59]),(41,[53,57,60]),(43,[55,59,62]),(48,[55,60,64]),(43,[55,59,62]),(45,[57,60,64]),(41,[53,57,60]),(50,[57,62,65]),(41,[53,57,60]),(40,[56,59,64]),(45,[57,60,64])]
M=[[(0,1,72),(1,1,76),(2,1.7,74)],[(0,1,69),(1.5,.5,72),(2,1.8,65)],[(0,.75,67),(1,.75,72),(2,1.6,76)],[(0,1,74),(1,1,71),(2,1.8,67)],[(0,1,72),(1.5,.5,69),(2,1.7,76)],[(0,1,71),(1,1,68),(2,1.8,64)],[(0,.75,69),(1,.75,72),(2,1.7,77)],[(0,1,74),(1.5,.5,71),(2,1.7,67)],[(0,1,76),(1,1,79),(2,1.8,81)],[(0,1,79),(1.5,.5,74),(2,1.7,71)],[(0,1,72),(1,1,76),(2,1.7,81)],[(0,1,77),(1,1,72),(2,1.8,69)],[(0,.7,74),(1,.7,77),(2,1.8,81)],[(0,1,77),(1,1,76),(2,1.8,72)],[(0,.75,71),(1,.75,68),(2,1.7,76)],[(0,1,72),(1,1,69),(2,1.9,69)]]
track('crystal-sanctuary',88,T,M)
B=[(38,[50,53,57]),(34,[46,50,53]),(41,[53,57,60]),(36,[48,52,55]),(38,[50,53,57]),(43,[55,58,62]),(34,[46,50,53]),(33,[45,49,52]),(38,[50,53,57]),(41,[53,57,60]),(34,[46,50,53]),(36,[48,52,55]),(38,[50,53,57]),(43,[55,58,62]),(34,[46,50,53]),(33,[45,49,52])]
BM=[[(0,.7,74),(1,.45,77),(1.5,.45,81),(2,1.7,79)],[(0,.7,77),(1,.45,74),(1.5,.45,72),(2,1.7,70)],[(0,.7,72),(1,.45,77),(1.5,.45,81),(2,1.5,84)],[(0,.7,79),(1,.45,76),(1.5,.45,72),(2,1.6,76)],[(0,.45,69),(0.5,.45,74),(1,.45,77),(1.5,.45,81),(2,1.8,86)],[(0,.7,84),(1,.45,82),(1.5,.45,79),(2,1.7,77)],[(0,.7,74),(1,.45,77),(1.5,.45,82),(2,1.75,81)],[(0,.7,76),(1,.45,73),(1.5,.45,69),(2,1.7,73)],[(0,.7,74),(1,.7,77),(2,.45,81),(2.5,.45,84),(3,.75,86)],[(0,1,84),(1,.45,81),(1.5,.45,77),(2,1.7,81)],[(0,.7,82),(1,.45,77),(1.5,.45,74),(2,1.7,70)],[(0,.7,72),(1,.7,76),(2,1.65,79)],[(0,.45,81),(0.5,.45,79),(1,.45,77),(1.5,.45,74),(2,1.65,81)],[(0,.7,79),(1,.45,82),(1.5,.45,86),(2,1.6,84)],[(0,.7,82),(1,.45,81),(1.5,.45,77),(2,1.7,74)],[(0,.7,76),(1,.45,73),(1.5,.45,76),(2,1.65,69)]]
track('shardbound-march',126,B,BM,True)
def effect(name, notes, d):
    y=np.zeros(round(d*SR))
    for n,start,seconds,amp in notes:
        x=tone(n,seconds,'bell')*amp;i=round(start*SR);lim=min(len(x),len(y)-i)
        y[i:i+lim]+=x[:lim]
    writewav(ROOT/(name+'.wav'),y,.56)
effect('select',[(79,0,.10,.6)],.12)
effect('confirm',[(67,0,.15,.7),(74,.065,.18,.8)],.28)
effect('cancel',[(73,0,.13,.7),(65,.08,.16,.65)],.27)
effect('loot',[(72,0,.18,.65),(76,.065,.19,.65),(83,.13,.28,.7)],.44)
effect('level-up',[(60,0,.25,.5),(67,.07,.24,.55),(72,.15,.29,.65),(76,.23,.34,.65),(84,.31,.48,.7)],.81)
