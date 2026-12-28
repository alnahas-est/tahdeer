import bpy,sys,time,numpy as np
sys.path.insert(0,sys.path[0]); from light import *
import os
mode,which,res,spp=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4])
src='uv.blend' if os.path.exists(W_+'/work/uv.blend') and mode!='uv' else 'villa.blend'
bpy.ops.wm.open_mainfile(filepath=W_+'/work/'+src); S=bpy.context.scene
if mode=='uv':
    for n in('house','furn','site'):
        o=bpy.data.objects[n]; u=o.data.uv_layers.new(name='lm'); o.data.uv_layers.active=u
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
        t=time.time(); bpy.ops.uv.smart_project(angle_limit=1.15,island_margin=0.0008,area_weight=0,correct_aspect=False,scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT')
        u=o.data.uv_layers['lm']; uv=np.zeros(len(u.data)*2); u.data.foreach_get('uv',uv); uv=uv.reshape(-1,2); A=0
        for p in o.data.polygons: q=uv[p.loop_start:p.loop_start+p.loop_total]; A+=abs(np.dot(q[:,0],np.roll(q[:,1],1))-np.dot(q[:,1],np.roll(q[:,0],1)))/2
        print(n,'uv fill',round(A,3),'area',round(sum(p.area for p in o.data.polygons)),round(time.time()-t,1),'s')
    bpy.ops.wm.save_as_mainfile(filepath=W_+'/work/uv.blend'); sys.exit()
setup(mode); S.render.engine='CYCLES'; S.cycles.samples=spp; S.cycles.max_bounces=6; S.cycles.sample_clamp_indirect=6; S.cycles.use_denoising=False
for n in('extra','maindoor'): bpy.data.objects[n].hide_render=True
o=bpy.data.objects[which]; img=bpy.data.images.new('b',res,res,float_buffer=True,alpha=True); img.colorspace_settings.name='Non-Color'
for ob in S.objects:
    if ob.type!='MESH': continue
    for m in ob.data.materials: m.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value=0
for m in o.data.materials:
    i=m.node_tree.nodes.new('ShaderNodeTexImage'); i.image=img; m.node_tree.nodes.active=i
bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o; o.data.uv_layers.active=o.data.uv_layers['lm']
t=time.time(); S.render.bake.margin=6; S.render.bake.margin_type='EXTEND'
bpy.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT'},margin=6,use_clear=True)
a=np.zeros(res*res*4,np.float32); img.pixels.foreach_get(a); a=a.reshape(res,res,4)[::-1,:,:3].copy()
np.save(f'{W_}/work/{mode}_{which}.npy',a); print('baked',mode,which,round(time.time()-t,1),'s mean',a.mean(),'p99',np.percentile(a,99.5))
