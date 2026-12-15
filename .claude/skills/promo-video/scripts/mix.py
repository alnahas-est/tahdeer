import numpy as np,wave,sys,os
D=sys.argv[1];SR=44100;DUR=30.0;N=int(SR*DUR);rng=np.random.default_rng(4)
T=np.arange(N)/SR
def rd(n):
    w=wave.open(os.path.join(D,n+'.wav'));a=np.frombuffer(w.readframes(w.getnframes()),np.int16).reshape(-1,2).astype(np.float64)/32768;return a
def norm(a,p=1.0):return a/(np.abs(a).max()+1e-9)*p
def fade(a,fi=.01,fo=.05):
    a=a.copy();n=len(a);i=min(int(fi*SR),n);o=min(int(fo*SR),n)
    if i:a[:i]*=np.linspace(0,1,i)[:,None]
    if o:a[-o:]*=np.linspace(1,0,o)[:,None]
    return a
def st(m):return np.stack([m,m],1)
mus=np.zeros((N,2));fx=np.zeros((N,2));vo=np.zeros((N,2))
def add(buf,a,at,g=1.0):
    i=int(at*SR)
    if a.ndim==1:a=st(a)
    n=min(len(a),N-i);buf[i:i+n]+=a[:n]*g
def lp1(x,fc):
    a=1-np.exp(-2*np.pi*np.asarray(fc,dtype=float)/SR);a=np.broadcast_to(a,x.shape);y=np.empty_like(x);s=0.0
    for i in range(len(x)):s+=a[i]*(x[i]-s);y[i]=s
    return y
def lpf(x,fc):return lp1(lp1(x,fc),fc)
BPM=120;B=60/BPM
# ---------- آلات ----------
def kick():
    n=int(.45*SR);t=np.arange(n)/SR;f=45+110*np.exp(-t*32);ph=2*np.pi*np.cumsum(f)/SR
    return np.tanh(2.2*np.sin(ph)*np.exp(-t*6.5))*.9+rng.standard_normal(n)*np.exp(-t*300)*.25
def clap():
    n=int(.35*SR);t=np.arange(n)/SR;nz=rng.standard_normal(n);e=np.zeros(n)
    for d in(0,.011,.022):e+=np.where(t>=d,np.exp(-(t-d)*(140 if d<.02 else 18)),0)
    x=nz*e;x=x-lpf(x,900);x=lpf(x,6000);return x*.9
HAT=fade(norm(rd('acoustic-drum-kit-closed-hat-01'))[:int(.09*SR)],.0,.04)
def saw(f,n,det=0):
    t=np.arange(n)/SR;return 2*((t*f*(1+det))%1)-1
NOTE=lambda m:440*2**((m-69)/12)
CH=[[62,65,69],[58,62,65],[53,57,60],[60,64,67]]  # Dm Bb F C
ROOT=[38,34,41,36]
def pad(at,dur,notes,cut=1400,g=.12):
    n=int(dur*SR);x=np.zeros(n)
    for m in notes:
        for d in(-.006,0,.006):x+=saw(NOTE(m),n,d)
    x=lpf(x,cut);t=np.arange(n)/SR;e=np.minimum(1,t/.25)*np.minimum(1,(dur-t)/.3);add(mus,x*e/9*g*4,at)
def bass(at,dur,m,g=.35):
    n=int(dur*SR);t=np.arange(n)/SR;f=NOTE(m);x=np.sin(2*np.pi*f*t)+.35*np.tanh(3*np.sin(2*np.pi*f*t))
    x=lpf(saw(f,n)*.4+x,350);e=np.minimum(1,t/.01)*np.exp(-t*2.2)*np.minimum(1,(dur-t)/.03);add(mus,x*e*g,at)
def pluck(at,m,g=.10):
    n=int(.35*SR);t=np.arange(n)/SR;x=saw(NOTE(m),n)+saw(NOTE(m),n,.004);x=lp1(x,600+5000*np.exp(-t*25));add(mus,x*np.exp(-t*9)*g,at)
def bar_chord(tt):return int(((tt-8)//2)%4) if tt>=8 else int((tt//2)%4)
# ---------- ترتيب الموسيقى ----------
# مقدمة 0–3: باد مع فلتر يفتح
pad(0,3.1,CH[0],cut=900,g=.09)
for k in range(8):add(mus,HAT,1.0+k*B/2,.18 if k%2 else .1)
# الكرة 3–8
for b in range(0,5):pad(3+b*1.0 if False else 3+b,1.05,CH[(b//2)%4],cut=1100+b*150,g=.10) if False else None
pad(3,2.0,CH[0],1100,.1);pad(5,2.0,CH[1],1300,.1);pad(7,1.0,CH[3],1700,.11)
for k in range(10):add(mus,kick(),3+k*B,.45)
for k in range(12):
    tt=5+k*B/4*2
    pluck(tt,CH[0 if tt<6 else 1][k%3]+12,.06)
# لفّة سنير قبل الدروب
for k in range(16):tt=7+(1-(1-k/16)**1.6)*.95;add(mus,clap(),tt,.12+.25*k/16)
# الدروب 8–20
for bar in range(6):
    b0=8+bar*2;ci=bar%4
    pad(b0,2.0,CH[ci],1800,.08)
    for q in range(4):
        tt=b0+q*B
        if q in(0,2) or (q==3): add(mus,kick(),tt,.9 if q!=3 else .55)
        if q in(1,3): add(mus,clap(),tt,.55)
    add(mus,kick(),b0+1.75,.45)
    for s16 in range(16):add(mus,HAT,b0+s16*B/4,.16 if s16%2 else .26)
    for e8 in range(8):bass(b0+e8*B/2,B/2,ROOT[ci],.32)
    for s16 in range(16):pluck(b0+s16*B/4,CH[ci][s16%3]+12+(12 if s16%8==7 else 0),.05)
# مونتاج 20–23.6: ضربات على كل كلمة
for tt in(20.0,20.65,21.3):add(mus,kick(),tt,1.0);add(mus,clap(),tt,.4)
pad(20,2.5,CH[0],2200,.12);pad(22.5,1.1,CH[3],2600,.12)
for k in range(8):add(mus,HAT,22.5+k*B/4,.12+.03*k)
# الخاتمة 24–30
pad(23.6,2.0,CH[2],1500,.13);pad(25.6,2.0,CH[3],1500,.12);pad(27.6,2.4,CH[0]+[74],1700,.13)
for k in range(12):add(mus,kick(),24+k*B,.35)
bass(23.6,2.0,41,.3);bass(25.6,2.0,36,.3);bass(27.6,2.4,38,.3)
# ---------- مؤثرات من المكتبة ----------
S=lambda n,p=1.0:norm(rd(n),p)
add(fx,S('short-video-whoosh-01'),.25,.35);add(fx,S('short-video-whoosh-01'),1.2,.3)
add(fx,S('war-drum-01'),1.9,.8);add(fx,S('cinematic-boom-01'),1.92,.4)
add(fx,fade(S('spaceship-flyby-01')),2.35,.45);add(fx,S('transition-glitch-08'),2.6,.15)
add(fx,S('reveal-impact-01'),5.9,.5);add(fx,S('short-video-impact-01'),5.25,.35)
add(fx,S('transition-riser-01'),6.0,.5);add(fx,fade(S('spaceship-flyby-01')),6.9,.5)
add(fx,S('cinematic-boom-01'),7.97,.95);add(fx,S('war-drum-01'),7.98,.7)
def loop(name,a,b,g,xf=.3):
    s=S(name);L=len(s)/SR;t=a
    while t<b:
        seg=s[:int(min(L,(b-t))*SR)];seg=fade(seg,xf,xf);add(fx,seg,t,g);t+=L-xf
loop('mechanical-engine-39',8.0,12.3,.32);loop('bus-engine-01',8.1,12.0,.2)
add(fx,fade(S('car-on-gravel-01'),.05,.4),10.8,.35)
add(fx,S('short-video-impact-01'),8.35,.45)
add(fx,fade(S('mechanical-lever-36'),.05,.5),12.2,.55)
add(fx,fade(S('sand-pour-01'),.3,.6),12.75,.6)
add(fx,S('transition-glitch-08'),13.55,.18);add(fx,fade(S('spaceship-flyby-01')),13.3,.45)
add(fx,S('reveal-impact-01'),14.0,.55)
loop('mechanical-engine-39',14.0,17.2,.3);add(fx,fade(S('car-on-gravel-01'),.05,.4),16.2,.35)
add(fx,S('short-video-impact-01'),14.35,.45)
add(fx,fade(S('mechanical-lever-36'),.05,.5),17.5,.5);add(fx,fade(S('mechanical-lever-36'),.05,.5),19.1,.35)
add(fx,fade(S('sand-pour-01'),.2,.5)[:int(1.2*SR)],19.25,.5)
add(fx,fade(S('spaceship-flyby-01')),19.3,.45);add(fx,S('transition-glitch-08'),19.55,.2)
for tt in(20.0,20.65,21.3):add(fx,S('short-video-impact-01'),tt,.5)
add(fx,S('transition-riser-01'),21.6,.45);add(fx,fade(S('spaceship-flyby-01')),22.9,.45)
add(fx,S('logo-reveal-01'),24.05,.8);add(fx,S('war-drum-01'),24.1,.45);add(fx,S('ready-pop-01'),27.75,.3)
# ---------- الصوت ----------
for n,at in[('nv1',.45),('nv2',5.0),('nv3',8.35),('nv4',14.35),('nv5',20.05),('nv6',24.6),('nv7',27.75)]:add(vo,norm(rd(n),.95),at)
ve=np.abs(vo).max(1);k=int(.15*SR);ve=np.convolve(ve,np.ones(k)/k,'same');duck=1-.55*np.clip(ve/ve.max()*4,0,1)
endf=np.minimum(1,(DUR-T)/1.2)
mix=(mus*.9+fx*.85)*duck[:,None]*endf[:,None]+vo*1.25
# توسيع ستيريو بسيط للموسيقى
mix[:,0]+=np.roll(mus[:,0],int(.012*SR))*.08;mix[:,1]-=np.roll(mus[:,1],int(.012*SR))*.08
mix=np.tanh(mix*1.3)/np.tanh(1.3);mix=mix/np.abs(mix).max()*.95
w=wave.open(sys.argv[2],'w');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((mix*32767).astype(np.int16).tobytes());w.close()
