import bpy,sys,time
sys.path.insert(0,sys.path[0]); from light import *
from mathutils import Vector
V=dict(yard=((-1.5,19.2,1.5),(8,11,2.6),20,1.0),bed3=((8.5,13.4,5.1),(11,9.5,4.2),19,2.2),bed4=((8.4,6.0,5.1),(11,1,4.2),19,2.2),mbath=((5.4,11.4,5.1),(7.5,13.6,4.1),18,2.2),wc=((8.3,12.4,1.6),(11.5,13.4,.9),18,2.2),bed2=((4.6,3.0,5.1),(1.2,7.5,4.2),19,2.2),front=((-1.0,29.5,2.6),(7.0,10,2.5),26,1.0),majlis=((4.6,8.6,1.6),(1.2,12.2,1.1),20,2.2),living=((7.5,7.6,1.65),(2.2,2.6,1.2),20,2.2),kitchen=((8.5,7.7,1.6),(10.8,4.6,1.1),19,2.4),
 master=((4.6,13.6,5.1),(1.6,8.6,4.3),20,2.2),back=((14.3,-3.6,1.7),(2,1.5,2.2),19,1.0),hall=((6.6,10.2,5.1),(6.6,2,4.0),19,2.4),top=((6,7.01,34),(6,7,0),36,1.0),dining=((8.4,11.7,1.6),(11,8.6,1.0),19,2.4),foyer=((6.5,13.6,1.6),(6.5,3,1.3),20,2.4))
mode,name,w,h,spp=sys.argv[1],sys.argv[2].split(','),int(sys.argv[3]),int(sys.argv[4]),int(sys.argv[5])
bpy.ops.wm.open_mainfile(filepath=W_+'/work/villa.blend'); setup(mode); S=bpy.context.scene
S.render.engine='CYCLES'; S.cycles.samples=spp; S.cycles.use_denoising=True; S.cycles.max_bounces=8; S.cycles.sample_clamp_indirect=6; S.render.resolution_x=w;S.render.resolution_y=h; S.view_settings.view_transform='AgX'; S.view_settings.look='AgX - Medium High Contrast'
bpy.data.materials['g__glass'].node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value=.08
for n in name:
    p,t,f,ex=V[n]; c=bpy.data.cameras.new('c'); c.lens=f; c.clip_start=.05; o=bpy.data.objects.new('c',c); S.collection.objects.link(o); o.location=(p[0],-p[1],p[2]); o.rotation_euler=(Vector((t[0],-t[1],t[2]))-o.location).to_track_quat('-Z','Y').to_euler(); S.camera=o
    for ob in S.objects:
        if ob.name=='house': ob.hide_render=False
    S.view_settings.exposure=math.log2(ex*(1 if mode=='day' else 2.2 if n in('front','back','top') else 1.0)); S.render.filepath=f'{W_}/work/{mode}_{n}.png'; t0=time.time(); bpy.ops.render.render(write_still=True); print(n,round(time.time()-t0,1))
