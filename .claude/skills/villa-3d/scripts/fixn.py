"""Turn wrongly facing normals outward (car) / into the room (curtains); UVs stay as they are."""
import bpy,bmesh
from mathutils import Vector
W_=__file__.rsplit('/',2)[0]; bpy.ops.wm.open_mainfile(filepath=W_+'/work/uv_orig.blend')
def run(ob,names,want):
    me=ob.data; idx={i for i,m in enumerate(me.materials) if m.name.split('__')[1] in names}; bm=bmesh.new(); bm.from_mesh(me); fl=[]
    for f in bm.faces:
        if f.material_index in idx:
            d=want(f,me.materials[f.material_index].name.split('__')[1])
            if d is not None and f.normal.dot(d)<0: fl.append(f)
    print(ob.name,names,'flipped',len(fl)); bmesh.ops.reverse_faces(bm,faces=fl); bm.to_mesh(me); bm.free()
C=Vector((11.2,-16.9,.5))
def car(f,n):
    c=f.calc_center_median()
    if n in('car','carglass'):
        if abs(f.normal.x)>.8 : return Vector((c.x-C.x,0,0)) if abs(c.x-C.x)>.5 else None
        return Vector((0,c.y-C.y,(c.z-C.z)*2))
    if abs(f.normal.x)>.8: return Vector((c.x-C.x,0,0))
    a=min((-1.5,1.5),key=lambda a:abs(-(16.9+a)-c.y)); return Vector((0,c.y+(16.9+a),c.z-.08))
run(bpy.data.objects['site'],{'car','carglass','black','steel'},car)
def cur(f,n):
    c=f.calc_center_median(); x,z=c.x,-c.y
    # nearest outer wall: face away from it
    d=min((x,Vector((1,0,0))),(12-x,Vector((-1,0,0))),(z,Vector((0,-1,0))),(14-z,Vector((0,1,0))),key=lambda q:q[0]); return d[1]
run(bpy.data.objects['furn'],{'curtain'},cur)
bpy.ops.wm.save_as_mainfile(filepath=W_+'/work/uv.blend')
