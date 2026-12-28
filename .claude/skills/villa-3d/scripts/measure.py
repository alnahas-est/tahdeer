"""Independent check: shoot rays inside the exported model and compare room sizes with the plan."""
import bpy,sys,json
from mathutils import Vector
W_=__file__.rsplit('/',2)[0]; sys.path.insert(0,sys.path[0]); from plan import *
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=W_+'/site/villa.glb')
H=[o for o in bpy.data.objects if o.type=='MESH' and o.name.startswith('house')]
def ray(p,d):
    b=99
    for o in H:
        i=o.matrix_world.inverted(); ok,l,n,f=o.ray_cast(i@p,(i.to_3x3()@d))
        if ok: b=min(b,(o.matrix_world@l-p).length)
    return b
bad=0;res={}
for id,n,f,x0,z0,x1,z1,_,_ in ROOMS:
    cz=(z0+z1)/2 if id!='hall' else 7; cx=(x0+x1)/2 
    c=Vector((cx,-cz,y0(f)+ht(f)-.25)); w=ray(c,Vector((1,0,0)))+ray(c,Vector((-1,0,0))); d=ray(c,Vector((0,1,0)))+ray(c,Vector((0,-1,0))); h=ray(c,Vector((0,0,1)))+ray(c,Vector((0,0,-1)))
    pw,pd=x1-x0-T,z1-z0-T; ok=abs(w-pw)<.005 and abs(d-pd)<.005 and abs(h-ht(f))<.005; bad+=not ok; res[id]=[round(w,2),round(d,2),round(h,2),bool(ok)]
    print(id,f'plan {pw:.2f}x{pd:.2f}',f'model {w:.3f}x{d:.3f} h{h:.3f}','OK' if ok else 'BAD')
json.dump(res,open(W_+'/site/measured.json','w')); print('bad',bad)
