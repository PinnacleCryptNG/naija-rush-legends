import sys; sys.path.insert(0, '/workspace/blender-assets/scripts')
from nlr_lib import *

PW, PH, PZ = 8.0, 3.2, 7.4   # ad face width/height, centre height (m)
FACE_Y = -0.2

def build(az=0):
    reset(); lighting(sun_rot=(radians(42), 0, radians(az - 18)), sun_strength=2.6, sky_strength=0.55, plane_size=80)
    steel = weathered_paint('gantry_steel', '#5b6066', rust_hex='#7a3b17', z_rust=0.6, grime=0.2, dent=False)
    dark = mat('frame_dark', '#2b2e33', 0.45, 0.7, bump=(25, 0.15, 5))
    concrete = stucco('footing', '#7d7a72', '#3b362e', 0.55, rough=0.95)
    face_m = mat('ad_face_material', '#9c9c9c', 0.85, spec=0.15)   # flat neutral: swap/composite brand art here
    lamp = mat('lamp', '#fff4d0', 0.2, emit='#fff0c0', emit_str=3.0)
    hazard = mat('hazard', '#f2b705', 0.6)
    # footings + posts
    for sx in (-1, 1):
        box(f'footing{sx}', (sx * 3.4, 0.2, 0.25), (1.3, 1.3, 0.5), concrete, bevel=0.04)
        box(f'baseplate{sx}', (sx * 3.4, 0.2, 0.55), (0.8, 0.8, 0.08), steel, bevel=0.01)
        box(f'post{sx}', (sx * 3.4, 0.2, 3.5), (0.42, 0.34, 6.0), steel, bevel=0.03)
        box(f'postband{sx}', (sx * 3.4, 0.2, 0.9), (0.45, 0.37, 0.7), hazard, bevel=0.02)
        for k in range(4):   # gussets
            box(f'gus{sx}{k}', (sx * 3.4 + (0.3 if k < 2 else -0.3) * (1 if k % 2 else -1) * 0, 0.2, 0.7), (0.05, 0.05, 0.05), steel) if False else None
    # horizontal beams carrying the panel
    for z in (PZ - PH / 2 - 0.05, PZ + PH / 2 + 0.05):
        box(f'beam{z:.1f}', (0, 0.2, z), (PW + 0.6, 0.3, 0.22), steel, bevel=0.02)
    # panel body, frame, face
    box('panel_back', (0, 0.0, PZ), (PW + 0.3, 0.4, PH + 0.3), dark, bevel=0.04)
    for nm, loc, sz in (('top', (0, FACE_Y, PZ + PH / 2 + 0.11), (PW + 0.5, 0.3, 0.22)),
                        ('bot', (0, FACE_Y, PZ - PH / 2 - 0.11), (PW + 0.5, 0.3, 0.22)),
                        ('left', (-PW / 2 - 0.14, FACE_Y, PZ), (0.22, 0.3, PH + 0.44)),
                        ('right', (PW / 2 + 0.14, FACE_Y, PZ), (0.22, 0.3, PH + 0.44))):
        box('frame_' + nm, loc, sz, dark, bevel=0.03)
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 0, 0))
    face = bpy.context.active_object; face.name = 'ad_face'; face.scale = (PW, PH, 1); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    face.location = (0, FACE_Y - 0.02, PZ)
    assign(face, face_m)
    # plane normal: rotate so it faces -Y
    face.rotation_euler = (pi / 2, 0, 0)
    # diagonal braces
    for sx in (-1, 1):
        tube(f'brace_a{sx}', (sx * 3.4, 0.2, 1.4), (sx * 1.8, 0.2, PZ - PH / 2 - 0.1), 0.06, steel)
        tube(f'brace_b{sx}', (sx * 3.4, 0.2, 4.6), (sx * 2.6, 0.2, PZ - PH / 2 - 0.1), 0.05, steel)
    # catwalk with rail along the bottom
    box('catwalk', (0, -0.65, PZ - PH / 2 - 0.35), (PW, 0.9, 0.06), steel, bevel=0.01)
    tube('rail_top', (-PW / 2, -1.08, PZ - PH / 2 - 0.07), (PW / 2, -1.08, PZ - PH / 2 - 0.07), 0.03, steel)
    tube('rail_mid', (-PW / 2, -1.08, PZ - PH / 2 - 0.2), (PW / 2, -1.08, PZ - PH / 2 - 0.2), 0.025, steel)
    n = 9
    for i in range(n):
        x = -PW / 2 + PW * i / (n - 1)
        tube(f'rail_p{i}', (x, -1.08, PZ - PH / 2 - 0.32), (x, -1.08, PZ - PH / 2 - 0.07), 0.025, steel)
    # floodlights on arms above the panel
    for i in range(5):
        x = -PW / 2 + 0.8 + i * (PW - 1.6) / 4
        tube(f'arm{i}', (x, -0.05, PZ + PH / 2 + 0.22), (x, -1.1, PZ + PH / 2 + 0.75), 0.035, steel)
        box(f'flood{i}', (x, -1.2, PZ + PH / 2 + 0.78), (0.42, 0.22, 0.18), dark, bevel=0.03, rot=(radians(25), 0, 0))
        box(f'lens{i}', (x, -1.31, PZ + PH / 2 + 0.7), (0.34, 0.02, 0.1), lamp, rot=(radians(25), 0, 0))
    # small ad-space sign on a post
    box('placard', (0, -0.1, 0.5), (0.001, 0.001, 0.001), steel) if False else None

if __name__ == '__main__' and GLB:
    build(0); export_glb('billboard_gantry')
elif __name__ == '__main__':
    build(0); objs = visible_objs()
    camera_for(objs, 0, 4, fov_lens=60, margin=1.1, res=(1400, 1500))
    sc = bpy.context.scene; cam = sc.camera
    tmp = RENDERS + '/_billboard.png'
    render(tmp, 1400, 1500, samples=int(args()[0]) if args() else 48)
    # project face corners into render pixels -> JSON (full-canvas px), later remapped after crop
    bpy.context.view_layer.update()
    face = bpy.data.objects['ad_face']
    pts = []
    wv = [face.matrix_world @ v.co for v in face.data.vertices]
    xs = sorted(set(round(v.x, 3) for v in wv)); zs = sorted(set(round(v.z, 3) for v in wv))
    for (px, pz) in ((xs[0], zs[-1]), (xs[-1], zs[-1]), (xs[-1], zs[0]), (xs[0], zs[0])):
        v = world_to_camera_view(sc, cam, Vector((px, FACE_Y - 0.02, pz)))
        pts.append((v.x * 1400, (1 - v.y) * 1500))
    json.dump({'corners_tl_tr_br_bl_canvas_px': pts, 'canvas': [1400, 1500]}, open(RENDERS + '/_billboard_face.json', 'w'))
    autocrop(tmp, pad=8, out=RENDERS + '/billboard_gantry_front.png', width=1024)
