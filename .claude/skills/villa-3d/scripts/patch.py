"""Bake only selected materials again, and island/normal guides for the denoiser."""
import bpy,sys,time,numpy as np
sys.path.insert(0,sys.path[0]); from light import *
mode,which,res,spp=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]); names=set(sys.argv[5].split(',')) if len(sys.argv)>5 else None
bpy.ops.wm.open_mainfile(filepath=W_+'/work/uv.blend'); S=bpy.context.scene; S.render.engine='CYCLES'; S.cycles.samples=spp; S.cycles.max_bounces=6; S.cycles.sample_clamp_indirect=6
o=bpy.data.objects[which]; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o
def go(kind,**k):
    global o
    img=bpy.data.images.new(kind+str(time.time()),res,res,float_buffer=True,alpha=True); img.generated_color=(0,0,0,0); img.colorspace_settings.name='Non-Color'
    for m in o.data.materials: i=m.node_tree.nodes.new('ShaderNodeTexImage'); i.image=img; m.node_tree.nodes.active=i
    o.data.uv_layers.active=o.data.uv_layers['lm']; bpy.ops.object.bake(type=kind,use_clear=True,**k)
    a=np.zeros(res*res*4,np.float32); img.pixels.foreach_get(a); return a.reshape(res,res,4)[::-1].copy()
if mode=='guide':
    # colour every UV island at random, normals in object space
    me=o.data; uv=np.zeros(len(me.loops)*2); me.uv_layers['lm'].data.foreach_get('uv',uv); uv=np.round(uv.reshape(-1,2),6); par={}
    def fd(x):
        while par.setdefault(x,x)!=x: par[x]=par[par[x]]; x=par[x]
        return x
    ks=[[(me.loops[l].vertex_index,*uv[l]) for l in p.loop_indices] for p in me.polygons]
    for k in ks:
        for q in k[1:]: par[fd(q)]=fd(k[0])
    rng=np.random.default_rng(2); col={}; at=me.color_attributes.new('isl','FLOAT_COLOR','CORNER'); c=np.zeros((len(me.loops),4),np.float32)
    for p,k in zip(me.polygons,ks): c[p.loop_start:p.loop_start+p.loop_total]=col.setdefault(fd(k[0]),(*rng.uniform(.1,1,3),1))
    at.data.foreach_set('color',c.ravel()); print('islands',len(col)); S.cycles.samples=1
    n=go('NORMAL',normal_space='OBJECT',margin=2)
    for m in me.materials:
        nt=m.node_tree; a=nt.nodes.new('ShaderNodeVertexColor'); a.layer_name='isl'; e=nt.nodes.new('ShaderNodeEmission'); nt.links.new(a.outputs[0],e.inputs[0]); nt.links.new(e.outputs[0],[x for x in nt.nodes if x.type=='OUTPUT_MATERIAL'][0].inputs[0])
    i=go('EMIT',margin=2); np.save(f'{W_}/work/guide_{which}.npy',np.concatenate([i[...,:3],n[...,:3]*2-1],-1).astype(np.float32)); print('guide',which); sys.exit()
setup(mode)
for n in('extra','maindoor'): bpy.data.objects[n].hide_render=True
for ob in S.objects:
    if ob.type=='MESH':
        for m in ob.data.materials: m.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value=0
b4=set(bpy.data.objects)
for p in o.data.polygons: p.select=o.data.materials[p.material_index].name.split('__')[1] in names
bpy.context.tool_settings.mesh_select_mode=(False,False,True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.separate(type='SELECTED'); bpy.ops.object.mode_set(mode='OBJECT')
o=[x for x in bpy.data.objects if x not in b4][0]; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o
print('patch polys',len(o.data.polygons)); a=go('DIFFUSE',pass_filter={'DIRECT','INDIRECT'},margin=3); k=a[...,3]>.5; f=f'{W_}/work/{mode}_{which}.npy'; d=np.load(f); print('texels',k.mean(),'before',d[k].mean(),'after',a[k][:,:3].mean()); d[k]=a[k][:,:3]; np.save(f,d)
