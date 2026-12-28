import bpy, bmesh, json, math, sys, random
from mathutils import Vector
sys.path.insert(0,sys.path[0]); from plan import *
W_=__file__.rsplit('/',2)[0]; TEX=W_+'/site/tex/'
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; random.seed(3)
# name: colour, rough, metal, texture, metres per repeat
MAT=dict(
 limewash=('#EADFCB',.95,0,'plaster',2),plaster=('#F1EAE0',.95,0,'plaster',2),clay=('#D9BFA3',.95,0,'plaster',2),sage=('#B9BDA6',.95,0,'plaster',2),
 ceiling=('#F7F4EE',.95,0,None,1),tile=('#FFFFFF',.35,0,'tile',2.4),marble=('#FFFFFF',.16,0,'marble',2.4),oakfloor=('#FFFFFF',.5,0,'oakfloor',2),
 oak=('#FFFFFF',.55,0,'oak',1.2),walnut=('#FFFFFF',.5,0,'walnut',1.2),stone=('#FFFFFF',.9,0,'stone',2.4),paver=('#FFFFFF',.9,0,'paver',3.2),
 grass=('#FFFFFF',1,0,'grass',2.2),asphalt=('#FFFFFF',1,0,'asphalt',3),linen=('#E9DFCF',1,0,'fabric',.35),wool=('#8C6A4F',1,0,'fabric',.35),
 rust=('#94543A',1,0,'fabric',.35),olive=('#6E7350',1,0,'fabric',.35),white=('#F6F3EC',.45,0,None,1),black=('#26231F',.45,0,None,1),bronze=('#4A3B2C',.4,1,None,1),
 brass=('#B4945C',.28,1,None,1),steel=('#B9BCBE',.25,1,None,1),leaf=('#54733A',.8,0,None,1),leaf2=('#7E8C58',.8,0,None,1),trunk=('#86694C',1,0,None,1),
 basin=('#D9D7D1',.3,0,None,1),soil=('#5B4433',1,0,None,1),pool=('#7FC9CF',.4,0,None,1),screen=('#0E0F12',.12,0,None,1),mirror=('#D5DADB',.03,1,None,1),car=('#E9E6DF',.2,0,None,1),
 carglass=('#15191C',.06,0,None,1),rug=('#FFFFFF',1,0,'rug',0),paint1=('#B5633A',.8,0,None,1),paint2=('#2F5D62',.8,0,None,1),curtain=('#F1E9DC',1,0,None,1),
 glow=('#FFE2B0',1,0,None,1),glass=('#BFD5D8',.03,0,None,1),water=('#3FB2BD',.03,0,None,1),cut=('#3A2A20',1,0,None,1))
def lin(h): return tuple(((int(h[i:i+2],16)/255+.055)/1.055)**2.4 if int(h[i:i+2],16)>10 else int(h[i:i+2],16)/3294 for i in (1,3,5))+(1,)
mats={}
def mat(g,n):
    k=f'{g}__{n}'
    if k in mats: return mats[k]
    c,r,mt,t,sc=MAT[n]; m=bpy.data.materials.new(k); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=lin(c); b.inputs['Roughness'].default_value=r; b.inputs['Metallic'].default_value=mt
    if t:
        i=nt.nodes.new('ShaderNodeTexImage'); i.image=bpy.data.images.load(TEX+t+'.jpg',check_existing=True)
        x=nt.nodes.new('ShaderNodeMix'); x.data_type='RGBA'; x.blend_type='MULTIPLY'; x.inputs[0].default_value=1; x.inputs[7].default_value=lin(c)
        u=nt.nodes.new('ShaderNodeUVMap'); u.uv_map='uv0'; nt.links.new(u.outputs[0],i.inputs[0]); nt.links.new(i.outputs[0],x.inputs[6]); nt.links.new(x.outputs[2],b.inputs['Base Color'])
    if n=='glow': b.inputs['Emission Color'].default_value=lin(c); b.inputs['Emission Strength'].default_value=6
    if n in('glass','water'): b.inputs['Alpha'].default_value=.12 if n=='glass' else .45
    mats[k]=m; return m
P=lambda x,z,h:Vector((x,-z,h))
class Mesh:
    def __init__(s,name): s.v=[];s.f=[];s.m=[];s.sm=[];s.uv={};s.name=name;s.mats=[]
    def slot(s,g,n):
        m=mat(g,n)
        if m not in s.mats: s.mats.append(m)
        return s.mats.index(m)
    def add(s,vs,fs,g,n,smooth=False,uv=None):
        o=len(s.v); s.v+=vs; k=s.slot(g,n)
        for i,f in enumerate(fs):
            if uv: s.uv[len(s.f)]=uv[i]
            s.f.append([o+j for j in f]); s.m.append(k); s.sm.append(smooth)
    def make(s):
        me=bpy.data.meshes.new(s.name); me.from_pydata(s.v,[],s.f)
        for m in s.mats: me.materials.append(m)
        me.polygons.foreach_set('material_index',s.m); me.polygons.foreach_set('use_smooth',s.sm)
        u=me.uv_layers.new(name='uv0'); 
        for p in me.polygons:
            n=p.normal; sc=MAT[s.mats[p.material_index].name.split('__')[1]][4] or 1; q=s.uv.get(p.index)
            for a,l in enumerate(p.loop_indices):
                c=me.vertices[me.loops[l].vertex_index].co
                if q: t=q[a]
                elif abs(n.z)>.7: t=(c.x/sc,c.y/sc)
                elif abs(n.x)>abs(n.y): t=(c.y/sc,c.z/sc)
                else: t=(c.x/sc,c.z/sc)
                u.data[l].uv=t
        ob=bpy.data.objects.new(s.name,me); S.collection.objects.link(ob); return ob
house,furn,site,extra=Mesh('house'),Mesh('furn'),Mesh('site'),Mesh('extra')
solids=[] # collision boxes x0,z0,x1,z1,y0,y1

# ---------- structure as an exact occupancy grid: only exposed faces are emitted ----------
box=[];carve=[]
for f,o,c,a,b in WALLS:
    h0,h1=y0(f),y0(f)+ht(f); e=T/2
    box.append((c-e,a-e,c+e,b+e,h0,h1) if o=='v' else (a-e,c-e,b+e,c+e,h0,h1))
E_=T/2
box+=[(-E_,-E_,W+E_,D+E_,HG,F1),(-E_,-E_,W+E_,D+E_,R0,R1),(-E_,-E_,W+E_,D+E_,GRD,0)]
for a in [(-E_,-E_,W+E_,E_),(-E_,D-E_,W+E_,D+E_),(-E_,-E_,E_,D+E_),(W-E_,-E_,W+E_,D+E_)]: box.append((*a,R1,PAR))
carve.append((STAIR['x0'],STAIR['z0'],STAIR['x1'],STAIR['z1'],HG-.001,F1+.001))
for k,f,o,c,a,b,s,h in OPEN:
    y=y0(f); carve.append((c-E_-.0,a,c+E_,b,y+s,y+h) if o=='v' else (a,c-E_,b,c+E_,y+s,y+h))
R=lambda v:round(v,4)
X=sorted({R(b[i]) for b in box+carve for i in(0,2)});Z=sorted({R(b[i]) for b in box+carve for i in(1,3)});Y=sorted({R(b[i]) for b in box+carve for i in(4,5)})
X=[X[0]-1]+X+[X[-1]+1];Z=[Z[0]-1]+Z+[Z[-1]+1];Y=[Y[0]-1]+Y+[Y[-1]+1]
nx,nz,ny=len(X)-1,len(Z)-1,len(Y)-1
mid=lambda A,i:(A[i]+A[i+1])/2
ins=lambda b,x,z,y:b[0]<x<b[2] and b[1]<z<b[3] and b[4]<y<b[5]
occ={}
for i in range(nx):
  for k in range(nz):
    for j in range(ny):
      p=(mid(X,i),mid(Z,k),mid(Y,j)); occ[i,k,j]=any(ins(b,*p) for b in box) and not any(ins(c,*p) for c in carve)
grp=lambda y:'g' if y<HG else 'u' if y<R0 else 'r'
def room(x,z,y):
    f=0 if y<F1-SLAB/2 else 1
    if y>R0: return None
    for r in ROOMS:
        if r[2]==f and r[3]<x<r[5] and r[4]<z<r[6]: return r
def finish(cell,d,x,z,y,ax,az,ay):
    """material of the face of a solid cell looking into the air cell at (ax,az,ay)"""
    r=room(ax,az,ay)
    if not(0<ax<W and 0<az<D): r=None
    if d=='up': return ('paver' if y>R0 else r[8] if r else 'limewash') if y<R1 else 'limewash'
    if d=='dn': return 'ceiling' if r else 'limewash'
    return r[7] if r else 'limewash'
faces={}
D6=[(1,0,0),(-1,0,0),(0,1,0),(0,-1,0),(0,0,1),(0,0,-1)]
for (i,k,j),o in occ.items():
    if not o: continue
    x,z,y=mid(X,i),mid(Z,k),mid(Y,j); g=grp(y)
    for q,(di,dk,dj) in enumerate(D6):
        n=(i+di,k+dk,j+dj); air=not occ.get(n,False)
        if n not in occ: continue
        ax,az,ay=mid(X,n[0]),mid(Z,n[1]),mid(Y,n[2])
        if not air:
            if grp(ay)!=g and dj==1: m='cut'
            else: continue
        else: m=finish(None,['','','','','up','dn'][q],x,z,y,ax,az,ay)
        pl=(q,(i+(di>0)) if q<2 else (k+(dk>0)) if q<4 else (j+(dj>0)),g,m)
        faces.setdefault(pl,set()).add((k,j) if q<2 else (i,j) if q<4 else (i,k))
for (q,c,g,m),cells in faces.items():
    A,B=(Z,Y) if q<2 else (X,Y) if q<4 else (X,Z)
    while cells:
        a,b=min(cells); a2=a
        while (a2+1,b) in cells: a2+=1
        b2=b
        while all((t,b2+1) in cells for t in range(a,a2+1)): b2+=1
        for t in range(a,a2+1):
            for u in range(b,b2+1): cells.discard((t,u))
        cs=[(A[a],B[b]),(A[a2+1],B[b]),(A[a2+1],B[b2+1]),(A[a],B[b2+1])]
        vs=[P(X[c],s,t) if q<2 else P(s,Z[c],t) if q<4 else P(s,t,Y[c]) for s,t in cs]
        n=(vs[1]-vs[0]).cross(vs[2]-vs[0]); want=P(*[(1,0,0),(-1,0,0),(0,1,0),(0,-1,0),(0,0,1),(0,0,-1)][q])
        if n.dot(want)<0: vs.reverse()
        (extra if m=='cut' else house).add(vs,[(0,1,2,3)],g,m)
# collision from the same data
for f,o,c,a,b in WALLS:
    ops=sorted((q[4],q[5]) for q in OPEN if q[1]==f and q[2]==o and q[3]==c and q[0] in('door','open','main','slide'))
    t=a-E_
    for s,e in ops+[(b+E_,b+E_)]:
        if s>t: solids.append((c-E_,t,c+E_,s,y0(f),y0(f)+ht(f)) if o=='v' else (t,c-E_,s,c+E_,y0(f),y0(f)+ht(f)))
        t=e

# ---------- primitives ----------
def rb(M,g,n,x0,z0,x1,z1,h0,h1,bev=0,solid=False,rot=0):
    """box (optionally bevelled), rot in degrees about its centre"""
    if solid: solids.append((x0,z0,x1,z1,h0,h1))
    cx,cz,ch=(x0+x1)/2,(z0+z1)/2,(h0+h1)/2; bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1)
    for v in bm.verts: v.co=Vector((v.co.x*(x1-x0),v.co.y*(z1-z0),v.co.z*(h1-h0)))
    bev=min(bev,.45*min(x1-x0,z1-z0,h1-h0))
    if bev>0: bmesh.ops.bevel(bm,geom=bm.edges[:],offset=bev,segments=2 if bev>.03 else 1,profile=.6,affect='EDGES')
    c,s=math.cos(math.radians(rot)),math.sin(math.radians(rot)); bm.verts.index_update()
    vs=[Vector((v.co.x*c-v.co.y*s+cx,v.co.x*s+v.co.y*c-cz,v.co.z+ch)) for v in bm.verts]
    M.add(vs,[[v.index for v in f.verts] for f in bm.faces],g,n,bev>.03); bm.free()
def cyl(M,g,n,x,z,h0,h1,r0,r1=None,seg=20,cap=True):
    r1=r0 if r1 is None else r1; vs=[];fs=[]
    for i in range(seg):
        a=2*math.pi*i/seg
        vs+=[Vector((x+r0*math.cos(a),-z+r0*math.sin(a),h0)),Vector((x+r1*math.cos(a),-z+r1*math.sin(a),h1))]
    for i in range(seg): j=(i+1)%seg; fs.append((2*i,2*j,2*j+1,2*i+1))
    M.add(vs,fs,g,n,True)
    if cap: M.add([vs[2*i+1] for i in range(seg)],[list(range(seg))],g,n); M.add([vs[2*i] for i in range(seg)],[list(range(seg))[::-1]],g,n)
def ball(M,g,n,x,z,h,r,sub=2,sq=1,jit=0):
    bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=sub,radius=r); bm.verts.index_update()
    vs=[Vector((x,-z,h))+Vector((v.co.x,v.co.y,v.co.z*sq))*(1+random.uniform(-jit,jit)) for v in bm.verts]
    M.add(vs,[[v.index for v in f.verts] for f in bm.faces],g,n,jit==0); bm.free()
def curtain(g,o,c,a,b,h0,h1,side):
    """wavy curtain panel along the wall"""
    n=max(8,int((b-a)/.045)); vs=[];fs=[]
    for i in range(n+1):
        t=a+(b-a)*i/n; w=c+side*(.12+.035*math.sin(i*1.35))
        for h in(h0,h1): vs.append(P(w,t,h) if o=='v' else P(t,w,h))
    for i in range(n): fs.append((2*i,2*i+2,2*i+3,2*i+1))
    furn.add(vs,fs,g,'curtain',True)
# ---------- windows, doors ----------
for k,f,o,c,a,b,s,h in OPEN:
    g='g' if f==0 else 'u'; y=y0(f); lo,hi=y+s,y+h; fr=.05
    def bar(M,n,t0,t1,h0,h1,d=.035,off=0):
        rb(M,g,n,c-d+off,t0,c+d+off,t1,h0,h1) if o=='v' else rb(M,g,n,t0,c-d+off,t1,c+d+off,h0,h1)
    if k in('win','slide'):
        bar(furn,'bronze',a,a+fr,lo,hi);bar(furn,'bronze',b-fr,b,lo,hi);bar(furn,'bronze',a+fr,b-fr,hi-fr,hi);bar(furn,'bronze',a+fr,b-fr,lo,lo+(.02 if k=='slide' else fr))
        n=max(1,round((b-a)/1.3))
        for i in range(1,n): t=a+(b-a)*i/n; bar(furn,'bronze',t-.02,t+.02,lo,hi)
        e=(a+b)/2 if k=='slide' else b
        bar(extra,'glass',a+fr,e,lo+fr,hi-fr,.006)
        if k=='slide': solids.append((a,c-.1,e,c+.1,0,3))
        else:
            solids.append((c-.1,a,c+.1,b,y,y+3) if o=='v' else (a,c-.1,b,c+.1,y,y+3))
            inn=1 if c==0 else -1
            if (b-a)>1.7 and not(f==0 and o=='v' and c==12 and a==5): # curtains
                top=y+ht(f)-.12
                for p,q in((a-.35,a+.18),(b-.18,b+.35)): curtain(g,o,c+inn*.1,p,q,y+.03,top,inn)
                ro=c+inn*.23; (rb(furn,g,'brass',ro-.012,a-.4,ro+.012,b+.4,top,top+.025) if o=='v' else rb(furn,g,'brass',a-.4,ro-.012,b+.4,ro+.012,top,top+.025))
    if k in('door','main'):
        for sd in(-1,1): # casing
            off=sd*.105; m='walnut'
            bar(furn,m,a-.07,a,y,hi+.07,.012,off);bar(furn,m,b,b+.07,y,hi+.07,.012,off);bar(furn,m,a,b,hi,hi+.07,.012,off)
    if k=='door':
        # leaf stands open at 90 degrees inside the room it serves
        side={(0,5):-1,(0,8):1,(1,5):-1,(1,8):1}.get((f,c),1) if o=='v' else {(0,8):-1,(0,3.5):-1,(1,2.2):-1}[f,c]
        d2=b-a>1.3; L=(b-a)/(2 if d2 else 1)-.01; w0=c+side*.125; w1=c+side*.165; p,q=sorted((w0,w1))
        if (f,o,c,a) in ((0,'v',8,12.6),(1,'v',8,7.3)):   # no room beside the opening: stays at 90 degrees
            p,q=sorted((c+side*.1,c+side*(.1+L))); rb(furn,g,'walnut',p,a,q,a+.045,y+.01,hi-.01,.004); e=c+side*(L); rb(furn,g,'brass',e-.05,a-.05,e+.05,a+.095,y+1.0,y+1.025)
        else:                                             # leaf folded flat against the wall
            low={(0,'h',3.5),(1,'v',5),(1,'h',2.2)}
            sides=[(a-L,a),(b,b+L)] if d2 else [(a-L,a) if (f,o,c) in low and a!=12.0 else (b,b+L)]
            for t0,t1 in sides:
                rb(furn,g,'walnut',*((p,t0,q,t1) if o=='v' else (t0,p,t1,q)),y+.01,hi-.01,.004)
                e=t0+.08 if t1<=a else t1-.08; u,v=sorted((c+side*.165,c+side*.215)); rb(furn,g,'brass',*((u,e-.06,v,e+.06) if o=='v' else (e-.06,u,e+.06,v)),y+1.0,y+1.025)
# ---------- stairs ----------
st=STAIR; rise=F1/20
for i in range(9):
    z=st['z1']-(i+1)*.28; rb(furn,'g','marble',st['x0'],z,st['mid0'],z+.3,rise*i,rise*(i+1),.008)
    z=st['zl']+i*.28; rb(furn,'g','marble',st['mid1'],z-.02,st['x1'],z+.28,rise*(9+i+.4),rise*(11+i),.008)
rb(furn,'g','marble',st['x0'],st['z0'],st['x1'],st['zl']+.02,rise*10-.18,rise*10,.008)
for i in range(9):  # solid wall between flights
    z0_,z1_=st['zl']+i*.28,st['zl']+(i+1)*.28; rb(furn,'g','walnut',6.44,z0_,6.56,z1_,0,rise*(11+i)+.85)
solids.append((6.4,1.2,6.6,3.72,0,9)); solids.append((6.6,1.2,7.9,3.75,-1,1.4)); solids.append((5.1,3.66,6.56,3.76,2.6,9))
for i in range(12): rb(furn,'u','bronze',5.12+i*.12,3.74,5.14+i*.12,3.76,F1,F1+.95)
rb(furn,'u','walnut',5.1,3.72,6.56,3.78,F1+.95,F1+1.0,.01)
# ---------- furniture ----------
def sofa(g,x0,z0,x1,z1,y,back,fab,n):
    """back: side of the backrest: n s e w"""
    rb(furn,g,fab,x0,z0,x1,z1,y+.1,y+.32,.04,True); d=.2; rb(furn,g,'black',x0+.05,z0+.05,x1-.05,z1-.05,y,y+.1)
    bx=dict(n=(x0,z0,x1,z0+d),s=(x0,z1-d,x1,z1),w=(x0,z0,x0+d,z1),e=(x1-d,z0,x1,z1))[back]; rb(furn,g,fab,*bx,y+.3,y+.78,.06)
    hor=back in'ns'; L=(x1-x0) if hor else (z1-z0)
    for i in range(n):
        a,b=L*i/n+.012,L*(i+1)/n-.012
        if hor:
            zz=(z0+d,z1) if back=='n' else (z0,z1-d); rb(furn,g,fab,x0+a,zz[0],x0+b,zz[1],y+.31,y+.47,.05)
        else:
            xx=(x0+d,x1) if back=='w' else (x0,x1-d); rb(furn,g,fab,xx[0],z0+a,xx[1],z0+b,y+.31,y+.47,.05)
def cush(g,x,z,y,n,rot=0,hor=True):
    rb(furn,g,n,x-.23,z-.075,x+.23,z+.075,y+.46,y+.88,.07,rot=rot if hor else rot+90)
def table(g,x0,z0,x1,z1,y,h,top,leg='black',solid=True):
    rb(furn,g,top,x0,z0,x1,z1,y+h-.05,y+h,.012,solid)
    if solid: solids[-1]=(x0,z0,x1,z1,y,y+h)
    for a in(x0+.06,x1-.12):
        for b in(z0+.06,z1-.12): rb(furn,g,leg,a,b,a+.06,b+.06,y,y+h-.05)
def rug(g,x0,z0,x1,z1,y):
    furn.add([P(x0,z1,y+.012),P(x1,z1,y+.012),P(x1,z0,y+.012),P(x0,z0,y+.012)],[(0,1,2,3)],g,'rug',uv=[[(0,0),(1,0),(1,1),(0,1)]])
def chair(g,x,z,y,rot,fab='linen'):
    c,s=round(math.cos(math.radians(rot))),round(math.sin(math.radians(rot))); solids.append((x-.22,z-.22,x+.22,z+.22,y,y+.9))
    rb(furn,g,fab,x-.23,z-.23,x+.23,z+.23,y+.42,y+.5,.03)
    bx=(x+c*.21-(.03 if c else .22),z+s*.21-(.03 if s else .22),x+c*.21+(.03 if c else .22),z+s*.21+(.03 if s else .22)); rb(furn,g,fab,*bx,y+.48,y+.86,.025)
    for a in(-.19,.16):
        for b in(-.19,.16): rb(furn,g,'walnut',x+a,z+b,x+a+.03,z+b+.03,y,y+.42)
def bed(g,x0,z0,x1,z1,y,head,cov):
    rb(furn,g,'walnut',x0-.04,z0,x1+.04,z1,y+.08,y+.3,.02,True); rb(furn,g,'linen',x0,z0+.02,x1,z1-.02,y+.3,y+.54,.07)
    hz=(z0-.02,z0+.08) if head=='n' else (z1-.08,z1+.02); rb(furn,g,'wool',x0-.2,hz[0],x1+.2,hz[1],y,y+1.15,.035)
    s=1 if head=='n' else -1; e=z0 if head=='n' else z1; L=z1-z0
    a,b=sorted((e+s*L*.36,e+s*(L+.02))); rb(furn,g,cov,x0-.05,a,x1+.05,b,y+.36,y+.59,.06)
    a,b=sorted((e+s*L*.30,e+s*L*.42)); rb(furn,g,'white',x0-.055,a,x1+.055,b,y+.4,y+.605,.05)
    w=(x1-x0)/2
    for i in(0,1): a,b=sorted((e+s*.12,e+s*.5)); rb(furn,g,'white',x0+w*i+.06,a,x0+w*(i+1)-.06,b,y+.52,y+.68,.07)
    for x in(x0-.62,x1+.17):
        a,b=sorted((e+s*.02,e+s*.42)); rb(furn,g,'walnut',x,a,x+.45,b,y+.15,y+.5,.012,True)
        cyl(furn,g,'brass',x+.22,(a+b)/2,y+.5,y+.72,.02); cyl(extra,g,'glow',x+.22,(a+b)/2,y+.7,y+.9,.12,.09,cap=False); LAMPS.append((x+.22,(a+b)/2,y+.95,8,.08))
def wardrobe(g,x0,z0,x1,z1,y,h,o):
    rb(furn,g,'oak',x0,z0,x1,z1,y,y+h,.006,True); L=(z1-z0) if o in'ew' else (x1-x0); n=max(2,round(L/.55))
    for i in range(n+0):
        t=L*i/n
        if o in'ew':
            fx=x1 if o=='e' else x0-.012; 
            if i: rb(furn,g,'black',fx,z0+t-.004,fx+.012-.008,z0+t+.004,y+.05,y+h-.03)
            hx=x1 if o=='e' else x0-.025; rb(furn,g,'brass',hx,z0+t+(.05 if i%2 else L/n-.07),hx+.025,z0+t+(.07 if i%2 else L/n-.05),y+.9,y+1.3)
        else:
            fz=z1 if o=='s' else z0-.004
            if i: rb(furn,g,'black',x0+t-.004,fz,x0+t+.004,fz+.004,y+.05,y+h-.03)
            hz=z1 if o=='s' else z0-.025; rb(furn,g,'brass',x0+t+(.05 if i%2 else L/n-.07),hz,x0+t+(.07 if i%2 else L/n-.05),hz+.025,y+.9,y+1.3)
def pend(g,x,z,top,h,r,n=1,p=20):
    cyl(furn,g,'brass',x,z,h+.2,top,.008,seg=6); cyl(furn,g,'brass',x,z,top-.03,top,.07); cyl(furn,g,'brass',x,z,h+.02,h+.22,r,r*.35,cap=False); ball(extra,g,'glow',x,z,h+.05,r*.55); LAMPS.append((x,z,h-.06,p,.1))
def spot(g,x,z,y,p=14):
    cyl(extra,g,'glow',x,z,y-.012,y-.002,.055,seg=16); LAMPS.append((x,z,y-.05,p,.06))
def art(g,o,c,a,b,h0,h1,side,n):
    p,q=sorted((c,c+side*.03)); v=(p,a,q,b) if o=='v' else (a,p,b,q); rb(furn,g,'black',*v,h0,h1)
    p,q=sorted((c+side*.03,c+side*.034)); m=.05; v=(p,a+m,q,b-m) if o=='v' else (a+m,p,b-m,q); rb(furn,g,'linen',*v,h0+m,h1-m)
    p,q=sorted((c+side*.034,c+side*.037)); w=(b-a); 
    for i,(u,vv,s,t) in enumerate(((.2,.2,.55,.55),(.45,.4,.8,.8))):
        vx=(p,a+w*u,q+i*.002,a+w*s) if o=='v' else (a+w*u,p,a+w*s,q+i*.002); H=h1-h0; rb(furn,g,(n,'olive')[i],*vx,h0+H*vv,h0+H*t)
def plant(M,g,x,z,y,h=1.5,pot='white'):
    cyl(M,g,pot,x,z,y,y+.4,.16,.21); cyl(M,g,'soil',x,z,y+.36,y+.405,.19); solids.append((x-.2,z-.2,x+.2,z+.2,y,y+1))
    for i in range(16):
        a=i*2.4; r=.16+.24*((i*7)%5)/5; hh=y+.55+(h-.55)*(i/16); q=Vector((x,-z,y+.4+(hh-y-.4)*.5)); t=Vector((x+math.cos(a)*r*1.6,-z+math.sin(a)*r*1.6,hh)); s=Vector((-math.sin(a),math.cos(a),0))*.085; m=(q+t)/2+Vector((0,0,.12))
        M.add([q,m-s,t,m+s],[(0,1,2,3)],g,'leaf')
def toilet(g,x,z,y,d):
    dx,dz=dict(n=(0,-1),s=(0,1),e=(1,0),w=(-1,0))[d] # direction it faces
    rb(furn,g,'white',x-.19+dx*.12-abs(dx)*.12,z-.19+dz*.12-abs(dz)*.12,x+.19+dx*.12+abs(dx)*.12,z+.19+dz*.12+abs(dz)*.12,y+.06,y+.42,.07,True)
    bx=(x-dx*.27-(.08 if dx else .2),z-dz*.27-(.08 if dz else .2),x-dx*.27+(.08 if dx else .2),z-dz*.27+(.08 if dz else .2)); rb(furn,g,'white',*bx,y,y+.85,.02)
def vanity(g,x0,z0,x1,z1,y,wall):
    rb(furn,g,'walnut',x0,z0,x1,z1,y+.3,y+.8,.008,True); solids[-1]=(x0,z0,x1,z1,y,y+.9); rb(furn,g,'marble',x0-.01,z0-.01,x1+.01,z1+.01,y+.8,y+.84,.005)
    cx,cz=(x0+x1)/2,(z0+z1)/2; cyl(furn,g,'white',cx,cz,y+.84,y+.95,.15,.2); cyl(furn,g,'basin',cx,cz,y+.945,y+.952,.17)
    q=dict(n=(x0+.05,z0,x1-.05,z0+.02),s=(x0+.05,z1-.02,x1-.05,z1),w=(x0,z0+.05,x0+.02,z1-.05),e=(x1-.02,z0+.05,x1,z1-.05))[wall]; rb(furn,g,'mirror',*q,y+1.15,y+2.05); 
    t=dict(n=(cx-.015,z0+.06,cx+.015,z0+.2),s=(cx-.015,z1-.2,cx+.015,z1-.06),w=(x0+.06,cz-.015,x0+.2,cz+.015),e=(x1-.2,cz-.015,x1-.06,cz+.015))[wall]; rb(furn,g,'brass',*t,y+1.08,y+1.1)
LAMPS=[] # x,z,h,watts,radius
# majlis
sofa('g',.12,8.7,.95,13.1,0,'w','linen',5); sofa('g',1.0,8.12,4.0,8.95,0,'n','linen',3); sofa('g',1.0,13.05,4.0,13.88,0,'s','linen',3)
for z in(9.1,10.3,11.5,12.7): cush('g',.42,z,0,'rust' if z in(9.1,11.5) else 'olive',-8,False)
for x in(1.4,2.5,3.6): cush('g',x,8.42,0,'rust',5); cush('g',x,13.58,0,'olive',-5)
rug('g',1.1,9.1,4.3,12.9,0); table('g',1.9,10.2,3.0,11.8,0,.36,'walnut','brass'); cyl(furn,'g','brass',2.3,10.7,.36,.42,.16); cyl(furn,'g','brass',2.3,10.7,.42,.62,.055,.03); cyl(furn,'g','white',2.6,11.2,.36,.42,.04,.05); cyl(furn,'g','white',2.45,11.35,.36,.42,.04,.05)
plant(furn,'g',4.55,13.5,0,1.7); pend('g',2.5,11,HG,2.35,.34,p=40); art('g','v',4.9,8.25,9.05,1.1,2.1,-1,'rust')
for x,z in((1.2,9.2),(3.9,9.2),(1.2,12.8),(3.9,12.8)): spot('g',x,z,HG)
# foyer
table('g',5.12,11.95,5.5,13.35,0,.82,'walnut','brass'); cyl(furn,'g','mirror',5.3,12.65,.82,.83,.01); rb(furn,'g','mirror',5.1,12.15,5.12,13.15,1.1,2.2); plant(furn,'g',7.6,11.6,0,1.6); rug('g',5.9,9.6,7.1,12.9,0); pend('g',6.5,11,HG,2.45,.24,p=30); cyl(furn,'g','white',5.3,12.3,.82,1.08,.07,.04); spot('g',6.5,13.2,HG); spot('g',6.5,9,HG)
# living
rug('g',1.0,4.3,4.6,7.1,0); sofa('g',.95,3.3,4.35,4.25,0,'n','linen',4); sofa('g',.3,4.3,1.2,6.4,0,'w','linen',2)
for x,c in((1.4,'olive'),(2.6,'rust'),(3.8,'olive')): cush('g',x,3.62,0,c,6)
table('g',2.2,5.1,3.6,5.9,0,.36,'walnut','brass'); cyl(furn,'g','white',2.6,5.5,.36,.5,.09,.13)
rb(furn,'g','walnut',.9,7.45,4.5,7.88,.15,.5,.01,True); rb(furn,'g','oak',.7,7.84,4.7,7.9,.0,2.6); rb(furn,'g','screen',1.75,7.79,3.65,7.84,.85,1.93,.004); 
for i in range(26): rb(furn,'g','walnut',.72+i*.155,7.81,.76+i*.155,7.845,.0,2.6) if not 1.62<.72+i*.155<3.7 else None
plant(furn,'g',.5,7.2,0,1.6); plant(furn,'g',4.75,.5,0,1.8); pend('g',2.8,5.4,HG,2.4,.32,p=36); art('g','v',7.9,6.5,7.6,1.1,2.1,-1,'paint2')
for x,z in((1,1.5),(3.8,1.5),(1,3),(6.5,5.3),(6.5,7),(4.6,6.6)): spot('g',x,z,HG)
pend('u',6.5,2.4,R0,4.9,.26,p=34)
# dining
table('g',9.0,8.95,11.0,11.05,0,.75,'walnut','walnut') if False else None
rug('g',8.7,8.5,11.5,11.5,0); rb(furn,'g','walnut',9.6,8.95,10.7,11.05,.69,.75,.015,True); solids[-1]=(9.6,8.95,10.7,11.05,0,.8); rb(furn,'g','walnut',9.95,9.4,10.35,10.6,.0,.69,.02)
for z in(9.4,10.0,10.6): chair('g',9.35,z,0,180); chair('g',10.95,z,0,0)
cyl(furn,'g','white',10.15,10,.75,.95,.05,.08)
for i in range(7): a=i*.9; ball(furn,'g','leaf2',10.15+.07*math.cos(a),10+.07*math.sin(a),1.02+.03*(i%3),.05,1)
for z in(9.4,10.0,10.6): pend('g',10.15,z,HG,1.85,.13,p=11)
art('g','h',11.9,9.2,10.9,1.05,2.1,-1,'rust')
for x in(8.8,11.3): spot('g',x,8.8,HG,9); spot('g',x,11.3,HG,9)
# wc
vanity('g',10.6,12.12,11.7,12.6,0,'n'); toilet('g',10.1,13.6,0,'n'); rb(furn,'g','white',11.2,13.4,11.6,13.88,0,.4,.05,True); spot('g',9,13,HG); spot('g',11,13,HG)
# kitchen
rb(furn,'g','oak',11.3,3.65,11.88,7.85,.1,.86,.004,True); rb(furn,'g','black',11.36,3.65,11.88,7.85,0,.1); rb(furn,'g','marble',11.26,3.62,11.9,7.88,.86,.9,.004)
for i in range(7): rb(furn,'g','black',11.292,3.65+i*.6-.003,11.301,3.65+i*.6+.003,.1,.86); rb(furn,'g','brass',11.275,3.8+i*.6,11.3,4.1+i*.6,.78,.795) if i<7 and 4.1+i*.6<7.9 else None
rb(furn,'g','steel',11.4,5.6,11.75,6.4,.895,.905); rb(furn,'g','screen',11.4,4.0,11.75,4.6,.9,.907); cyl(furn,'g','brass',11.8,6,.9,1.25,.014,seg=10); rb(furn,'g','brass',11.6,5.988,11.81,6.012,1.24,1.262)
rb(furn,'g','oak',11.52,3.62,11.9,4.75,1.5,2.3,.004); rb(furn,'g','oak',11.52,7.25,11.9,7.88,1.5,2.3,.004); rb(furn,'g','steel',11.45,4.0,11.9,4.6,1.48,1.55)
rb(furn,'g','oak',8.95,3.62,9.95,4.25,0,2.4,.004,True); rb(furn,'g','steel',8.12,3.62,8.94,4.28,.02,2.0,.012,True); rb(furn,'g','oak',8.12,3.62,8.94,4.25,2.02,2.4); rb(furn,'g','black',8.527,4.28,8.533,4.284,.05,1.98); rb(furn,'g','black',8.47,4.28,8.49,4.31,.8,1.5); rb(furn,'g','black',8.57,4.28,8.59,4.31,.8,1.5); rb(furn,'g','screen',9.1,4.25,9.8,4.262,1.0,1.55)
rb(furn,'g','walnut',9.45,5.0,10.2,6.7,0,.88,.006,True); rb(furn,'g','marble',9.3,4.95,10.25,6.75,.88,.93,.006)
for z in(5.35,5.85,6.35): cyl(furn,'g','brass',9.1,z,0,.6,.02); cyl(furn,'g','brass',9.1,z,0,.02,.18); cyl(furn,'g','linen',9.1,z,.6,.68,.17); solids.append((8.92,z-.17,9.28,z+.17,0,.7))
for z in(5.4,6.3): pend('g',9.8,z,HG,2.0,.13,p=11)
cyl(furn,'g','white',9.85,5.4,.93,1.0,.1,.17); [ball(furn,'g','rust',9.85+.06*math.cos(i*2.1),5.4+.06*math.sin(i*2.1),1.02,.045,1) for i in range(3)]
for x,z in((8.8,7.4),(10.8,7.4),(10.8,4.3),(8.7,4.9)): spot('g',x,z,HG)
# maid
bed('g',8.75,.15,9.65,2.1,0,'n','olive'); wardrobe('g',11.3,1.6,11.88,3.0,0,2.2,'w'); rb(furn,'g','white',11.25,.15,11.88,.8,0,.86,.02,True); cyl(furn,'g','screen',11.24,.47,.44,.45,.01); spot('g',10,1.7,HG,16)
# master
Y1=F1
bed('u',1.5,8.13,3.5,10.2,Y1,'n','wool'); rug('u',.9,9.2,4.1,11.2,Y1); wardrobe('u',4.3,10.05,4.88,11.85,Y1,2.5,'w'); rb(furn,'u','wool',1.7,10.35,3.3,10.8,Y1+.12,Y1+.45,.06,True)
sofa('u',1.2,12.0,2.0,12.8,Y1,'w','linen',1); sofa('u',3.0,12.0,3.8,12.8,Y1,'e','linen',1); cyl(furn,'u','walnut',2.5,12.4,Y1,Y1+.45,.05); cyl(furn,'u','walnut',2.5,12.4,Y1+.45,Y1+.49,.28); solids.append((2.3,12.2,2.7,12.6,Y1,Y1+.5)); plant(furn,'u',.5,13.5,Y1,1.6)
pend('u',2.5,11.6,R0,F1+2.2,.3,p=26); 
for x,z in((1,9),(4,9),(1,13),(4,13)): spot('u',x,z,R0,9)
art('u','h',8.1,1.9,3.1,Y1+1.4,Y1+2.2,1,'paint1')
# master bath
vanity('u',6.0,11.12,7.4,11.62,Y1,'n'); rb(furn,'u','white',6.0,13.1,7.85,13.88,Y1,Y1+.56,.09,True); rb(furn,'u','basin',6.12,13.22,7.73,13.76,Y1+.555,Y1+.565); toilet('u',7.55,12.4,Y1,'w'); spot('u',6.5,12.4,R0,16); spot('u',6.9,11.5,R0,8)
# bed2
bed('u',1.2,5.75,2.8,7.87,Y1,'s','olive'); rug('u',.7,4.6,3.4,6.6,Y1); wardrobe('u',.12,2.32,3.2,2.9,Y1,2.4,'s'); table('u',4.35,3.2,4.88,4.7,Y1,.75,'oak'); chair('u',4.1,3.95,Y1,180,'olive'); art('u','h',7.9,1.5,2.5,Y1+1.4,Y1+2.1,-1,'paint2'); pend('u',2.4,4.7,R0,F1+2.2,.24,p=24); 
for x,z in((1,3.6),(4,6.8)): spot('u',x,z,R0,9)
vanity('u',1.7,.12,2.7,.6,Y1,'n'); toilet('u',.75,.6,Y1,'s') if False else toilet('u',3.1,.6,Y1,'s'); rb(furn,'u','white',.12,.15,.95,1.95,Y1,Y1+.55,.09,True); rb(furn,'u','basin',.24,.27,.83,1.83,Y1+.545,Y1+.556); spot('u',2.4,1.1,R0,16)
# bed3
bed('u',10.0,9.13,11.4,11.2,Y1,'n','rust'); rug('u',9.2,10,11.6,12.2,Y1); wardrobe('u',8.12,11.4,8.7,13.7,Y1,2.4,'e'); table('u',11.3,12.7,11.85,13.7,Y1,.75,'oak'); chair('u',11.05,13.2,Y1,180,'rust'); art('u','h',9.1,10.2,11.2,Y1+1.4,Y1+2.1,1,'rust'); pend('u',10,12,R0,F1+2.2,.24,p=22); spot('u',9,10,R0,9)
# common bath
vanity('u',9.4,6.62,10.8,7.1,Y1,'n'); toilet('u',11.5,8.45,Y1,'w'); rb(extra,'u','glass',9.0,8.0,10.1,8.012,Y1,Y1+2.0); rb(furn,'u','tile',9.0,8.0,10.4,8.88,Y1,Y1+.05); solids.append((8.95,7.98,10.1,8.03,Y1,Y1+2)); cyl(furn,'u','brass',9.7,8.45,Y1+2.2,Y1+2.22,.13); cyl(furn,'u','brass',9.7,8.45,Y1+2.22,R0,.01,seg=6); spot('u',10,7.6,R0,18)
# bed4
bed('u',9.8,4.3,11.3,6.37,Y1,'s','sage'if False else 'olive'); rug('u',9.2,3.3,11.6,5.2,Y1); wardrobe('u',8.12,1.2,8.7,3.9,Y1,2.4,'e'); table('u',9.3,.15,10.7,.7,Y1,.75,'oak'); chair('u',10,.95,Y1,90,'wool'); art('u','h',6.4,10,11.1,Y1+1.4,Y1+2.1,-1,'paint1'); pend('u',10,2.8,R0,F1+2.2,.24,p=24); spot('u',9.2,5.4,R0,9); plant(furn,'u',11.5,.5,Y1,1.5)
# hall
sofa('u',5.12,7.6,5.85,8.7,Y1,'w','linen',1) if False else None
table('u',5.9,10.5,7.1,10.88,Y1,.8,'walnut','brass'); rb(furn,'u','mirror',6.05,10.88,6.95,10.9,Y1+1.1,Y1+2.0); rug('u',5.8,5.2,7.2,9.8,Y1); plant(furn,'u',7.6,10.5,Y1,1.5); plant(furn,'u',5.45,4.4,Y1,1.4); 
for z in(4.6,6.6,8.6): spot('u',6.5,z,R0,14)
# ---------- facade ----------
def porch(M,g,n,*a): rb(M,g,n,*a)
rb(house,'g','limewash',4.6,14.1,8.4,16.0,2.95,3.25); rb(house,'g','stone',4.6,15.6,5.0,16.0,GRD,2.95); rb(house,'g','stone',8.0,15.6,8.4,16.0,GRD,2.95)
for a in((5.0,5.9,-.02,2.95),(7.1,8.0,-.02,2.95),(5.9,7.1,2.6,2.95)): rb(house,'g','stone',a[0],14.1,a[1],14.16,a[2],a[3])
for x in(5.3,7.7): rb(furn,'g','bronze',x-.05,14.16,x+.05,14.24,1.7,2.05); rb(extra,'g','glow',x-.03,14.2,x+.03,14.25,1.68,1.7); LAMPS.append((x,14.3,1.6,7,.03)); LAMPS.append((x,14.3,2.15,7,.03))
solids+= [(4.6,15.6,5.0,16,-1,3),(8,15.6,8.4,16,-1,3)]
for x in(5.8,7.2): spot('g',x,15.2,2.95,14)
i=0
while 5.06+i*.13<7.95: rb(furn,'u','oak',5.06+i*.13,14.12,5.11+i*.13,14.26,3.35,R1+.35); i+=1
for a in(3.34,R1+.33): rb(furn,'u','oak',5.0,14.1,8.0,14.27,a,a+.05)
for x0,x1,h0,h1 in((.75,4.25,F1+.25,F1+2.75),(8.75,11.25,F1+.25,F1+2.75),(.85,4.15,.15,2.95)): # window surrounds
    g='u' if h0>3 else 'g'; d=14.32; m='stone' if g=='g' else 'limewash'
    rb(house,g,m,x0,14.1,x0+.12,d,h0,h1);rb(house,g,m,x1-.12,14.1,x1,d,h0,h1);rb(house,g,m,x0+.12,14.1,x1-.12,d,h1-.12,h1);rb(house,g,m,x0+.12,14.1,x1-.12,d,h0,h0+.12)
rb(house,'r','limewash',-.16,-.16,W+.16,D+.16,PAR,PAR+.08)
for i in range(34): # najdi triangle frieze
    x=.25+i*.348
    if 4.75<x<8.0: continue
    a=[P(x,14.103,7.0),P(x+.2,14.103,7.0),P(x+.1,14.103,7.22)]; b=[v+Vector((0,-.02,0)) for v in a]; furn.add(a+b,[(3,4,5),(0,3,5,2),(1,2,5,4),(0,1,4,3)],'r','bronze')
# main door is its own moving node
md=Mesh('maindoor'); rb(md,'g','walnut',5.95,13.97,7.05,14.03,.01,2.56,.006); [rb(md,'g','brass',6.08+i*.2,14.03,6.1+i*.2,14.038,.25,2.3) for i in range(4)]; rb(md,'g','brass',6.9,14.06,6.93,14.09,.8,1.7); [rb(md,'g','brass',6.9,14.03,6.93,14.07,h,h+.03) for h in(.85,1.6)]
# ---------- site ----------
def flat(M,n,x0,z0,x1,z1,h,cuts=2.0): rb(M,'s',n,x0,z0,x1,z1,h-.1,h)
g0=GRD
X0,X1,Z0,Z1=-3,15,-4,20
flat(site,'paver',-3,12.0,15,20,g0); flat(site,'grass',-3,-4,-.1,12.0,g0); flat(site,'paver',12.1,-4,15,12,g0); flat(site,'paver',-.1,-4,12.1,-3.7,g0); flat(site,'paver',-.1,-3.7,.6,-.1,g0);flat(site,'paver',.6,-1.3,12.1,-.1,g0);flat(site,'paver',5.6,-3.7,12.1,-1.3,g0)
rb(site,'s','grass',-2.8,14.8,4.2,19.7,g0-.02,g0+.03)
for a in((.6,-3.7,5.6,-3.6),(.6,-1.4,5.6,-1.3),(.6,-3.6,.7,-1.4),(5.5,-3.6,5.6,-1.4)): rb(site,'s','pool',*a,g0-1.2,g0+.02)
rb(site,'s','pool',.7,-3.6,5.5,-1.4,g0-1.3,g0-1.2); rb(extra,'s','water',.7,-3.6,5.5,-1.4,g0-.14,g0-.12); solids.append((.6,-3.7,5.6,-1.3,-2,1))
rb(site,'s','stone',.4,-1.25,5.0,-.1,g0,0); rb(site,'s','stone',.4,-1.28,5.0,-1.25,g0,0) # terrace
rb(site,'s','stone',5.0,14.1,8.0,16.0,g0,-.02); rb(site,'s','stone',4.7,16.0,8.3,16.35,g0,-.16)
def wall(x0,z0,x1,z1): rb(site,'s','limewash',x0,z0,x1,z1,g0,2.1); rb(site,'s','stone',x0-.03,z0-.03,x1+.03,z1+.03,2.1,2.18); solids.append((x0,z0,x1,z1,-1,9))
wall(-3.2,-4.2,-3,20.2);wall(15,-4.2,15.2,20.2);wall(-3,-4.2,15,-4);wall(-3,20,5.8,20.2);wall(7.2,20,9,20.2);wall(13.6,20,15,20.2)
i=0
while 9.0+i*.12<13.6: rb(site,'s','bronze',9.02+i*.12,20.06,9.09+i*.12,20.12,g0+.05,2.0); i+=1
for h in(g0+.1,1.9): rb(site,'s','bronze',9,20.04,13.6,20.14,h,h+.06)
solids.append((9,20,13.6,20.2,-1,3)); rb(site,'s','walnut',5.8,20.06,7.2,20.12,g0+.02,2.05); solids.append((5.8,20,7.2,20.2,-1,3))
rb(site,'s','paver',-8,20.2,20,22,g0-.12,g0-.02); rb(site,'s','asphalt',-8,22,20,30,g0-.2,g0-.14)
# outdoor furniture
for x in(1.0,3.2): rb(site,'s','oak',x,-1.05,x+1.7,-.45,.18,.26,.02,True) if False else None
for x in(7.0,8.6):
    rb(site,'s','oak',x,-3.3,x+.7,-1.5,g0+.2,g0+.28,.01,True); rb(site,'s','linen',x+.03,-3.27,x+.67,-2.1,g0+.28,g0+.37,.03); rb(site,'s','linen',x+.03,-2.15,x+.67,-1.55,g0+.3,g0+.62,.04)
def palm(x,z,h,k):
    solids.append((x-.2,z-.2,x+.2,z+.2,-1,3)); pts=[]
    for i in range(9): t=i/9; cyl(site,'s','trunk',x+.25*t*t*k,z,g0+h*t,g0+h*(t+1/9)+.02,.17-.05*t,.19-.05*t,10,False)
    c=P(x+.25*k,z,g0+h)
    for i in range(20):
        a=i*2.399; up=.9-1.5*(i/20); L=2.0+.3*(i%3); d=Vector((math.cos(a),math.sin(a),0)); s=Vector((-math.sin(a),math.cos(a),0)); prev=None; vs=[];fs=[]
        for j in range(7):
            t=j/6; p=c+d*L*t*(1-.12*t)+Vector((0,0,up*t-1.3*t*t)); w=.24*math.sin(math.pi*min(1,.12+t*.9)); vs+=[p-s*w-Vector((0,0,w*.7)),p,p+s*w-Vector((0,0,w*.7))]
            if j: o=3*j; fs+=[(o-3,o,o+1,o-2),(o-2,o+1,o+2,o-1)]
        site.add(vs,fs,'s','leaf' if i%3 else 'leaf2',True)
palm(-1.6,17.2,5.2,1);palm(1.2,18.6,4.2,-1);palm(-1.8,-2.6,5.6,1);palm(13.9,-3.0,4.8,-1)
def olive(x,z,s=1):
    solids.append((x-.15,z-.15,x+.15,z+.15,-1,3)); cyl(site,'s','trunk',x,z,g0,g0+1.3*s,.09*s,.05*s,8,False)
    for i in range(260):
        u=random.uniform(-1,1); a=random.uniform(0,6.283); q=math.sqrt(1-u*u); R_=random.uniform(.45,.85)*s*(1+.18*math.sin(3*a)); d=Vector((q*math.cos(a),q*math.sin(a),u*.75))
        c=P(x,z,g0+1.9*s)+d*R_; t=Vector((random.uniform(-1,1),random.uniform(-1,1),random.uniform(-.6,1))).normalized(); e=t.cross(d+Vector((.01,.02,0))).normalized()*.055*s; t*=.15*s
        site.add([c-t,c-e,c+t,c+e],[(0,1,2,3)],'s','leaf2' if i%3 else 'leaf')
olive(3.6,16.2,1.1);olive(-1.7,5.5,1.2);olive(9.2,18.9,.0001) if False else None
for i in range(9): ball(site,'s','leaf',-2.6+i*.82,19.45,g0+.3,.42,2,.85,.12)
for i in range(11): ball(site,'s','leaf',-2.65,-.5+i*1.1,g0+.3,.42,2,.85,.12)
for x in(4.35,8.65): cyl(site,'s','stone',x,16.6,g0,g0+.5,.28,.34); cyl(site,'s','soil',x,16.6,g0+.46,g0+.505,.3); ball(site,'s','leaf',x,16.6,g0+.85,.4,2,1,.1); solids.append((x-.34,16.26,x+.34,16.94,-1,1))
# car (SUV) under a pergola
def car(cx,cz):
    W2=.95; prof=[(-2.35,.45),(-2.4,.8),(-2.25,1.02),(-1.15,1.12),(-.55,1.68),(1.6,1.72),(2.2,1.18),(2.35,1.05),(2.35,.45)]
    def ext(pts,hw,n,ins=0):
        k=len(pts); vs=[Vector((cx+sd*hw,-(cz+a),g0+b)) for sd in(-1,1) for a,b in pts]; site.add(vs,[list(range(k)),[k+i for i in range(k)][::-1]]+[(i,k+i,k+(i+1)%k,(i+1)%k) for i in range(k)],'s',n)
    prof2=[(a,b) for a,b in prof]; ext([(-2.35,.4),(-2.4,.8),(-2.25,1.0),(-1.2,1.1),(2.25,1.14),(2.38,1.0),(2.38,.4)],W2,'car'); ext([(-1.15,1.1),(-.5,1.66),(1.65,1.7),(2.2,1.14)],W2-.12,'carglass'); ext([(-.55,1.64),(-.45,1.72),(1.55,1.75),(1.72,1.68)],W2-.1,'car')
    for sd in(-1,1):
        for a in(-1.1,.25,1.5): rb(site,'s','car',cx+sd*.85-.02,cz+a-.05 if a>0 else cz+a+.52,cx+sd*.85+.02,cz+a+.05 if a>0 else cz+a+.62,g0+1.1,g0+1.68)
        for a in(-1.5,1.5):
            vs=[];n=22
            for r_,o in((.38,0),(.38,1)): vs+=[Vector((cx+sd*(.76+.21*o),-(cz+a+r_*math.cos(2*math.pi*i/n)),g0+.38+r_*math.sin(2*math.pi*i/n))) for i in range(n)]
            site.add(vs,[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]+[list(range(n,2*n))],'s','black')
            v2=[Vector((cx+sd*.975,-(cz+a+.24*math.cos(2*math.pi*i/n)),g0+.38+.24*math.sin(2*math.pi*i/n))) for i in range(n)]; site.add(v2,[list(range(n))],'s','steel')
        rb(site,'s','white',cx+sd*.6-.2,cz+2.36,cx+sd*.6+.2,cz+2.4,g0+.8,g0+.92)
    solids.append((cx-1,cz-2.4,cx+1,cz+2.4,-1,2))
car(11.2,16.9)
for x in(9.4,13.6):
    for z in(14.6,19.4): rb(site,'s','bronze',x-.05,z-.05,x+.05,z+.05,g0,2.6); solids.append((x-.05,z-.05,x+.05,z+.05,-1,3))
for x in(9.35,13.55): rb(site,'s','bronze',x,14.4,x+.1,19.6,2.6,2.75)
for i in range(18): rb(site,'s','oak',9.2,14.5+i*.29,13.8,14.6+i*.29,2.75,2.87)
# garden lamps
for x,z in((-2.4,15.4),(-.2,19.2),(3.9,19.2),(-2.2,2),(-2.2,8.5)): cyl(site,'s','bronze',x,z,g0,g0+.5,.035); cyl(extra,'s','glow',x,z,g0+.5,g0+.56,.05); LAMPS.append((x,z,g0+.75,5,.04))
for x in(-1.0,4.45,8.55,12.6): LAMPS.append((x if x>0 else .4,14.55,g0+.15,9,.04)); rb(extra,'s','glow',(x if x>0 else .4)-.06,14.5,(x if x>0 else .4)+.06,14.6,g0+.05,g0+.07)
POOL=[(2,-2.5,-.5,16,.1),(4.4,-2.5,-.5,16,.1)]
obs=[m.make() for m in(house,furn,site,extra,md)]
json.dump(dict(lamps=LAMPS,pool=POOL),open(W_+'/work/lamps.json','w'))
q=lambda v:round(v,3)
json.dump(dict(solids=[[q(v) for v in s] for s in solids],stair=STAIR,F1=F1,GRD=GRD,HG=HG,HU=HU,T=T,
 rooms=[dict(id=r[0],n=r[1],f=r[2],x0=q(r[3]+T/2),z0=q(r[4]+T/2),x1=q(r[5]-T/2),z1=q(r[6]-T/2)) for r in ROOMS],
 walls=WALLS,open=OPEN,mats={k:v for k,v in MAT.items()}),open(W_+'/site/data.json','w'),ensure_ascii=False)
bpy.ops.wm.save_as_mainfile(filepath=W_+'/work/villa.blend')
for o in obs: print(o.name,len(o.data.polygons),len(o.data.materials))
