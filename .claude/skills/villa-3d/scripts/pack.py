import numpy as np,sys,json,base64,os,glob,oidn,ctypes
from PIL import Image
W_=__file__.rsplit('/',2)[0]; os.makedirs(W_+'/site/lm',exist_ok=True); L=ctypes.CDLL(glob.glob(os.path.dirname(oidn.__file__)+'/lib.linux.x64/libOpenImageDenoise.so*')[0]); d=json.load(open(W_+'/site/data.json')); d.setdefault('scale',{})
def dn(a,g):
    al=np.ascontiguousarray(g[...,:3]); no=np.ascontiguousarray(g[...,3:])
    a=np.ascontiguousarray(a,np.float32); o=np.zeros_like(a); h,w,_=a.shape; v=oidn.NewDevice(); oidn.CommitDevice(v); f=oidn.NewFilter(v,'RT')
    oidn.SetSharedFilterImage(f,'color',a,oidn.FORMAT_FLOAT3,w,h); oidn.SetSharedFilterImage(f,'output',o,oidn.FORMAT_FLOAT3,w,h)
    L.oidnSetFilter1b.argtypes=[ctypes.c_void_p,ctypes.c_char_p,ctypes.c_bool]; L.oidnSetFilter1b(f if isinstance(f,int) else ctypes.cast(f,ctypes.c_void_p),b'hdr',True); L.oidnSetFilter1b(ctypes.cast(f,ctypes.c_void_p),b'cleanAux',True)
    oidn.CommitFilter(f); oidn.ExecuteFilter(f); print('oidn',oidn.GetDeviceError(v)); return o
def smooth(a,g,R,rs):
    """edge-aware blur that never crosses a UV island, then islands are grown outwards so no dark rim shows"""
    a=a.astype(np.float32); al=g[...,0]+g[...,1]*7.3; no=g[...,3:]; has=al>.2; lg=np.log(a.mean(-1)+.02); num=np.zeros_like(a); den=np.zeros(a.shape[:2],np.float32)
    if R:
        for dy in range(-R,R+1):
            for dx in range(-R,R+1):
                w0=np.exp(-(dx*dx+dy*dy)/(2*(R/2)**2)); 
                if w0<.12: continue
                ro=lambda q:np.roll(q,(dy,dx),(0,1))
                w=w0*(np.abs(ro(al)-al)<.004)*np.exp(-((ro(lg)-lg)/rs)**2/2); num+=ro(a)*w[...,None]; den+=w
        a=np.where((has&(den>0))[...,None],num/np.maximum(den,1e-6)[...,None],a)
    m=has.copy(); a=np.where(m[...,None],a,0)
    for _ in range(8):
        n=np.zeros_like(a); c=np.zeros(m.shape,np.float32)
        for d in((0,1),(0,-1),(1,0),(-1,0)): r=np.roll(m,d,(0,1)); n+=np.roll(a,d,(0,1))*r[...,None]; c+=r
        f=~m&(c>0); a[f]=n[f]/c[f][:,None]; m|=f
    return a
for m in ('day','night'):
    fs=[f'{W_}/work/{m}_{k}.npy' for k in('house','furn','site')]
    if not all(map(os.path.exists,fs)): print('skip',m); continue
    G=[np.load(f'{W_}/work/guide_{k}.npy') for k in('house','furn','site')]
    A=[dn(np.load(f),np.load(f'{W_}/work/guide_{k}.npy')) for f,k in zip(fs,('house','furn','site'))]
    from concurrent.futures import ThreadPoolExecutor as TP
    A=list(TP(3).map(lambda q:smooth(*q),[(A[0],G[0],0,1),(A[1],G[1],6,.45),(A[2],G[2],0,1)]))
    s=float(max(np.percentile(a.max(-1),99.7) for a in A)); s=min(s,2.4 if m=='day' else 1.0); d['scale'][m]=s
    for a,k in zip(A,('house','furn','site')):
        x=np.clip(a/s,0,1); x=np.where(x<=.0031308,x*12.92,1.055*x**(1/2.4)-.055); x=x*255+np.random.default_rng(1).uniform(0,1,x.shape)-0.0
        Image.fromarray(np.clip(x,0,255).astype('uint8')).save(f'{W_}/site/lm/{m}_{k}.webp',quality=88,method=4)
    print(m,'scale',round(s,3))
json.dump({'glb':base64.b64encode(open(W_+'/site/villa.glb','rb').read()).decode()},open(W_+'/site/villa.json','w'))
d['bytes']=sum(os.path.getsize(f) for f in glob.glob(W_+'/site/tex/*')+glob.glob(W_+'/site/lm/day*'))+os.path.getsize(W_+'/site/villa.json'); json.dump(d,open(W_+'/site/data.json','w'),ensure_ascii=False); print('bytes',d['bytes'])
