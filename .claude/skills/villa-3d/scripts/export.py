"""GLB for the web page: split by <group>__<material>, lightmap in uv1."""
import bpy
W_=__file__.rsplit('/',2)[0]; bpy.ops.wm.open_mainfile(filepath=W_+'/work/uv.blend')
for m in bpy.data.materials:
    nt=m.node_tree; b=nt.nodes['Principled BSDF']
    for l in list(b.inputs['Base Color'].links): nt.links.remove(l)
for o in list(bpy.data.objects):
    if o.type!='MESH': continue
    n=o.name; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o; b4=set(bpy.data.objects)
    if n!='maindoor' : 
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.separate(type='MATERIAL'); bpy.ops.object.mode_set(mode='OBJECT')
        for p in [o]+[x for x in bpy.data.objects if x not in b4]: p.name=n+'__'+p.data.materials[p.data.polygons[0].material_index].name
bpy.ops.export_scene.gltf(filepath=W_+'/site/villa.glb',export_format='GLB',export_yup=True,export_apply=False,export_materials='EXPORT',export_image_format='NONE',export_animations=False,export_lights=False)
