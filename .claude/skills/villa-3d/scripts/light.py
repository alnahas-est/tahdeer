import bpy, json, math
from mathutils import Vector
W_=__file__.rsplit('/',2)[0]
def lin(h): return tuple((int(h[i:i+2],16)/255)**2.2 for i in(1,3,5))
def setup(mode):
    S=bpy.context.scene
    for o in list(S.objects):
        if o.type=='LIGHT': bpy.data.objects.remove(o)
    w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; nt=w.node_tree; bg=nt.nodes['Background']
    # gradient sky
    tc=nt.nodes.new('ShaderNodeTexCoord'); sp=nt.nodes.new('ShaderNodeSeparateXYZ'); r=nt.nodes.new('ShaderNodeValToRGB')
    nt.links.new(tc.outputs['Generated'],sp.inputs[0]); nt.links.new(sp.outputs[2],r.inputs[0]); nt.links.new(r.outputs[0],bg.inputs[0])
    e=r.color_ramp.elements
    day=mode=='day'
    e[0].position=0; e[0].color=(*lin('#EBD9BE' if day else '#C47A5A'),1); e[1].position=.55; e[1].color=(*lin('#6FA3D8' if day else '#1B2A55'),1)
    m=r.color_ramp.elements.new(.14); m.color=(*lin('#B9D2E8' if day else '#6E5A86'),1)
    bg.inputs[1].default_value=1.15 if day else .16
    if day:
        l=bpy.data.lights.new('sun','SUN'); l.energy=5.2; l.angle=.02; l.color=(1,.88,.72); o=bpy.data.objects.new('sun',l); S.collection.objects.link(o)
        d=Vector((.62,.52,-.60)); o.rotation_euler=d.to_track_quat('-Z','Y').to_euler()   # late-morning sun from the south-west
    J=json.load(open(W_+'/work/lamps.json'))
    for x,z,h,p,r_ in J['lamps']:
        l=bpy.data.lights.new('l','POINT'); l.energy=p*(1.0 if day else 1.5); l.color=(1,.74,.46) if not day else (1,.82,.6); l.shadow_soft_size=r_
        o=bpy.data.objects.new('l',l); o.location=(x,-z,h); S.collection.objects.link(o)
    if not day:
        for x,z,h,p,r_ in J['pool']:
            l=bpy.data.lights.new('l','POINT'); l.energy=p*2; l.color=(.3,.85,1); l.shadow_soft_size=r_; o=bpy.data.objects.new('l',l); o.location=(x,-z,h); S.collection.objects.link(o)
