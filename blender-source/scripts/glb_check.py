import sys; sys.path.insert(0, '/workspace/blender-assets/scripts')
from nlr_lib import *
import glob
for f in sorted(glob.glob(ROOT + '/glb/*.glb')):
    nm = os.path.basename(f)[:-4]
    reset(); lighting(sun_rot=(radians(40), 0, radians(-22)), sun_strength=2.6, sky_strength=0.55, plane_size=60)
    bpy.ops.import_scene.gltf(filepath=f)
    sc = bpy.context.scene
    if nm.startswith('macaulay'):
        arm = [o for o in sc.objects if o.type == 'ARMATURE'][0]
        acts = [a.name for a in bpy.data.actions]
        print('CHECK_ACTIONS', acts)
        for a in bpy.data.actions:
            if a.name.startswith('Run'): arm.animation_data_create(); arm.animation_data.action = a
        sc.frame_set(7)
    objs = [o for o in sc.objects if o.type == 'MESH' and o.name != 'shadowcatcher']
    # glTF import is Y-up -> Blender converts back to Z-up; vehicles should face +Y again
    az = 35
    bpy.context.view_layer.update()
    camera_for(objs, az, 14, fov_lens=60, margin=1.15, res=(500, 500))
    render(RENDERS + f'/_chk_{nm}.png', 500, 500, samples=12)
    print('CHECKED', nm, len(objs))
