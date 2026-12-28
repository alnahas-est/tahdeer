import subprocess
B='/tmp/claude-sounds/sounds/';O=__file__.rsplit('/',2)[0]+'/promo/audio.wav'
R='reciprocating-saw/zapsplat_industrial_reciprocating_saw_cordless_'
# file, start, volume, extra filters (before delay)
E=[('sfxmint/ambience-nature/leaves-rustling.mp3',9.5,.13,'aloop=-1:200000,atrim=0:13.4,afade=in:d=0.6,afade=out:st=12.6:d=0.8'),('sfxmint/ambience-nature/wind-inside-a-dark-cave.mp3',0,.22,'atrim=0:7,afade=out:st=6.4:d=0.6'),
('sfxmint/footsteps/footsteps-concrete-03.mp3',0.1,.4,'atrim=0:1.2,afade=out:st=0.9:d=0.3'),
('storycut/boom/deep-sub-boom-59541.mp3',1.4,.24,''),('sfxmint/office-tech/marker-writing-01.mp3',1.75,.8,'atrim=0:1.15'),
(R+'sawing_into_wooden_post_medium_short_114736.mp3',3.25,.5,'atrim=1:2.8,afade=in:d=0.15,afade=out:st=1.65:d=0.15'),
('sfxmint/impact/impact-slam-35.mp3',5.0,1.1,''),('storycut/boom/low-explosion-boom-236956.mp3',5.0,.7,''),('sfxmint/foley/rock-crumbling-01.mp3',5.05,.9,'atrim=0:2,afade=out:st=1.5:d=0.5'),
('storycut/cash-register/coin-flip-shimmer-248143.mp3',5.5,.35,''),('storycut/cash-register/single-coin-drop-630018.mp3',5.86,.35,''),('storycut/cash-register/money-bag-coins-338260.mp3',6.22,.4,''),('storycut/cash-register/cash-register-ka-ching-184438.mp3',6.58,.42,'atrim=0:0.6,afade=out:st=0.4:d=0.2'),
('sfxmint/foley/rock-crumbling-01.mp3',7.05,.6,'atrim=0:1.3,areverse,afade=in:d=0.2'),('sfxmint/transition/tape-stop.mp3',7.05,.3,'atrim=0:0.6'),('storycut/transition/reverse-whoosh-rise-396190.mp3',7.75,.45,''),
('sfxmint/paper-fabric/scroll-unroll-01.mp3',8.75,.7,'atrim=0:1.4'),('sfxmint/door/stone-door-grind-02.mp3',10.1,.35,'atrim=0:1.8,afade=out:st=1.3:d=0.5'),('storycut/riser/editing-riser-757504.mp3',10.15,.3,''),('storycut/boom/deep-bass-thump-630030.mp3',11.88,.4,''),
('sfxmint/footsteps/footsteps-stone-01.mp3',13.15,.55,'atrim=0:2.7,afade=out:st=2.3:d=0.4'),('sfxmint/door/door-open-01.mp3',13.35,.6,''),
('storycut/swoosh/short-swoosh-585257.mp3',15.92,.35,''),('storycut/click/ui-click-546974.mp3',17.3,.7,''),('sfxmint/transition/short-video-whoosh-01.mp3',17.45,.3,'atrim=0:0.7,afade=out:st=0.5:d=0.2'),('storycut/ding/little-bell-ding-360948.mp3',18.1,.45,''),
('storycut/whoosh/quick-air-whoosh-743010.mp3',19.62,.35,''),('storycut/click/mouse-click-678248.mp3',20.4,.7,''),('storycut/click/mechanical-button-click-475188.mp3',21.0,1.3,''),('storycut/click/single-mouse-click-534103.mp3',21.55,.7,''),
('storycut/whoosh/soft-digital-whoosh-71852.mp3',22.2,.35,''),('storycut/click/switch-flick-448394.mp3',22.9,.8,''),('sfxmint/ambience-nature/night-ambience-01.mp3',23.0,.24,'atrim=0:4.6,afade=in:d=0.5,afade=out:st=3.7:d=0.9'),
('storycut/boom/kick-sub-boom-157245.mp3',24.95,.32,''),('storycut/pop/pop-in-824189.mp3',25.3,.5,''),('storycut/success/achievement-sparkle-715067.mp3',25.75,.35,'')]
import numpy as np,wave
SR=48000;N=int(27.6*SR);M=np.zeros((N+SR*8,2))
for p,t,v,x in E:
    r=subprocess.run(['ffmpeg','-v','error','-i',B+p,'-af',(x.replace('aloop=-1:200000','aloop=-1:200000')+',' if x else '')+'aresample=48000','-ac','2','-ar','48000','-f','f32le','-'],capture_output=True,check=True).stdout
    d=np.frombuffer(r,'<f4').reshape(-1,2).astype(float)[:SR*15]
    m=np.abs(d).max(1);on=int(np.argmax(m>m.max()*.03)); d=d[on:] if not x else d   # start on the attack
    w=1440;e=(d**2).mean(1);c=np.convolve(e,np.ones(w)/w,'same');g=.22/max(np.sqrt(c.max()),1e-6);g=min(g,.95/np.abs(d).max()*1.0)
    d=d*g*v;k=int(t*SR);n=min(len(d),len(M)-k);M[k:k+n]+=d[:n]
    print(f"{t:6.2f} rms {20*np.log10(np.sqrt(c.max())*g*v+1e-9):6.1f} dB  len {len(d)/SR:4.1f}  {p.split('/')[-1]}")
M=M[:N]*1.9;M=np.where(np.abs(M)>.5,np.sign(M)*(.5+.25*np.tanh((np.abs(M)-.5)/.25)),M);M[-SR//4:]*=np.linspace(1,0,SR//4)[:,None]
w=wave.open(O,'wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((M*32767).astype('<i2').tobytes());w.close()
