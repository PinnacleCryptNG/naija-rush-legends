import sys; sys.path.insert(0, '/workspace/blender-assets/scripts')
from nlr_lib import *
reset()
bpy.ops.mesh.primitive_plane_add(size=16, location=(0, 0, 0)); o = bpy.context.active_object; o.name = 'road_tile_16m'
# plane in XY: X = across the road, Y = along (+Y forward). UV 0..1; texture rows run along Y (top row = +Y)
m = bpy.data.materials.new('road_tile'); m.use_nodes = True
t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(RENDERS + '/road_tile_topdown_3lane.png')
t.extension = 'REPEAT'
m.node_tree.links.new(t.outputs['Color'], m.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.9
o.data.materials.append(m)
export_glb('road_tile_3lane')
