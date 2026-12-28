import numpy as np, sys
from PIL import Image, ImageFilter
rng=np.random.default_rng(4); out=sys.argv[1]
def noise(n,beta=2.0,ax=1,ay=1):
    f=np.sqrt((np.fft.fftfreq(n)[:,None]*ay)**2+(np.fft.fftfreq(n)[None]*ax)**2); f[0,0]=1
    a=np.fft.ifft2(np.fft.fft2(rng.normal(size=(n,n)))/f**(beta/2)).real
    return (a-a.mean())/a.std()
def save(n,rgb): Image.fromarray(np.clip(rgb,0,255).astype('uint8')).save(f'{out}/{n}.jpg',quality=86)
def col(c,m): return np.array(c)[None,None]*(m[...,None])
N=1024; y,x=np.mgrid[0:N,0:N]
# plank floor, 2m x 2m tile, 10 planks
def wood(c,planks,joint=True):
    img=np.zeros((N,N)); h=N//planks
    for i in range(planks):
        g=noise(N,2.2,ax=.05,ay=1)[:N//planks+1]; shift=rng.integers(0,N)
        img[i*h:(i+1)*h]=1+.075*np.roll(g,shift,1)[:h]+rng.normal(0,.05)
        if joint:
            img[i*h:i*h+2]*=.62; j=rng.integers(0,N-3); img[i*h:(i+1)*h,j:j+3]*=.65
    img=img+.02*noise(N,.6); return col(c,img)
save('oakfloor',wood((190,152,110),8)); save('walnut',wood((98,70,50),1,False)); save('oak',wood((196,160,118),1,False))
v=np.abs(noise(N,3.2)+.25*noise(N,2)); m=1-.11*np.exp(-(v/.05)**2)+.02*noise(N,3); 
for k in (0,N//2): m[k:k+3]*=.84; m[:,k:k+3]*=.84
save('marble',col((232,224,212),m))
save('plaster',col((255,255,255),.955+.012*noise(N,1.6)+.008*noise(N,.4)))
save('stone',col((205,184,152),np.kron(1+rng.normal(0,.06,(16,4)),np.ones((64,256)))*(1+.045*noise(N,1.5))*np.where((y%64<3)|((x+(y//64%2)*128)%256<3),.62,1)))
save('tile',col((226,222,214),(1+.03*noise(N,2))*np.where((y%256<4)|(x%256<4),.86,1)))
save('paver',col((186,174,158),np.kron(1+rng.normal(0,.05,(8,8)),np.ones((128,128)))*(1+.04*noise(N,1))*np.where((y%128<4)|(x%128<4),.66,1)))
g=1+.16*noise(N,.7)+.08*noise(N,2.4); save('grass',np.stack([96*g+6*noise(N,2),124*g,58*g],-1))
save('fabric',col((255,255,255),.93+.05*np.sin(x*np.pi/4)*np.sin(y*np.pi/4)+.03*noise(N,.5)))
save('asphalt',col((92,90,88),1+.12*noise(N,.3)))
r=np.hypot((x-N/2)/N,(y-N/2)/N); rug=1+.05*noise(N,.4)
base=np.zeros((N,N,3))+np.array((214,198,172)); d=np.maximum(abs(x-N/2),abs(y-N/2))/(N/2)
base[(d>.86)&(d<.9)]=(120,62,44); base[(d>.92)&(d<.94)]=(120,62,44)
tri=((abs(((x/128)%1)-.5)*2)<((y/128)%1))&(d<.8)&((y//128)%2==0); base[tri]=(150,84,58)
save('rug',base*rug[...,None])
