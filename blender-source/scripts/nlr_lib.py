"""Shared helpers for Naija Legends Rush Blender sprites. Run with:
   blender -b -P script.py -- [args]
"""
import bpy, bmesh, math, os, sys, json, time
from math import pi, radians
from mathutils import Vector, Matrix
from bpy_extras.object_utils import world_to_camera_view

GLB = os.environ.get('NLR_GLB') == '1'
ROOT = '/workspace/blender-assets'
RENDERS = ROOT + '/renders'
FONT_BOLD = '/usr/share/fonts/truetype/sand-box/google/Barlow Condensed/BarlowCondensed-Bold.ttf'
FONT_DISPLAY = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'

def hexc(h, a=1.0):
    h = h.lstrip('#')
    r, g, b = [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]
    f = lambda c: c ** 2.2
    return (f(r), f(g), f(b), a)

# ---------------------------------------------------------------- scene
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.render.film_transparent = True
    sc.view_settings.view_transform = os.environ.get('NLR_VT', 'Standard')
    try: sc.view_settings.look = os.environ.get('NLR_LOOK', 'None')
    except Exception: pass
    sc.cycles.use_denoising = True
    try:
        sc.cycles.denoiser = 'OPENIMAGEDENOISE'
    except Exception:
        pass
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.render.image_settings.compression = 15
    return sc

def lighting(sun_rot=(radians(52), 0, radians(-35)), sun_strength=4.5, sun_color=(1.0, 0.86, 0.68),
             sky_strength=0.55, shadow_plane=True, plane_size=60, sun_angle=radians(2.2)):
    sc = bpy.context.scene
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    nt = w.node_tree; nt.nodes.clear()
    sky = nt.nodes.new('ShaderNodeTexSky'); sky.sky_type = 'NISHITA'
    sky.sun_disc = False; sky.sun_elevation = radians(40); sky.sun_rotation = radians(200)
    sky.air_density = 1.2; sky.dust_density = 3.0
    bg = nt.nodes.new('ShaderNodeBackground'); bg.inputs['Strength'].default_value = sky_strength
    out = nt.nodes.new('ShaderNodeOutputWorld')
    nt.links.new(sky.outputs[0], bg.inputs[0]); nt.links.new(bg.outputs[0], out.inputs[0])
    sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = sun_strength; sun.color = sun_color; sun.angle = sun_angle
    so = bpy.data.objects.new('sun', sun); sc.collection.objects.link(so); so.rotation_euler = sun_rot
    if shadow_plane:
        bpy.ops.mesh.primitive_plane_add(size=plane_size, location=(0, 0, 0))
        p = bpy.context.active_object; p.name = 'shadowcatcher'
        p.is_shadow_catcher = True
    return so

def camera_for(objs, azimuth, elevation, fov_lens=70, margin=1.08, res=(1000, 1000), target_off=(0, 0, 0), ortho=False):
    """Place a camera looking at the bbox centre of objs from azimuth (deg, 0 = from -Y) and elevation (deg)."""
    sc = bpy.context.scene
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = res[0], res[1], 100
    pts = []
    for o in objs:
        for c in o.bound_box:
            pts.append(o.matrix_world @ Vector(c))
    mn = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    mx = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    ctr = (mn + mx) / 2 + Vector(target_off)
    radius = (mx - mn).length / 2
    cd = bpy.data.cameras.new('cam'); cd.lens = fov_lens; cd.sensor_width = 36
    cam = bpy.data.objects.new('cam', cd); sc.collection.objects.link(cam); sc.camera = cam
    az, el = radians(azimuth), radians(elevation)
    dist = 20
    cam.location = ctr + Vector((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el))) * dist
    d = ctr - cam.location
    cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    bpy.context.view_layer.update()
    # fit: shrink distance until bbox fills frame
    def extent():
        xs, ys = [], []
        for p in pts:
            v = world_to_camera_view(sc, cam, p)
            xs.append(v.x); ys.append(v.y)
        return min(xs), max(xs), min(ys), max(ys)
    fwd = d.normalized()
    for _ in range(40):
        x0, x1, y0, y1 = extent()
        w, h = (x1 - x0), (y1 - y0)
        k = max(w, h)  # fraction of frame
        want = 1 / margin
        if abs(k - want) < 0.01: break
        cam.location = ctr - fwd * (( (ctr - cam.location).length) * (k / want))
        bpy.context.view_layer.update()
    # recentre
    x0, x1, y0, y1 = extent()
    return cam

def render(path, w, h, samples=48, tonemap_exposure=0.0):
    sc = bpy.context.scene
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = w, h, 100
    sc.cycles.samples = samples
    sc.cycles.use_adaptive_sampling = True
    sc.cycles.adaptive_threshold = 0.03
    sc.cycles.max_bounces = 6; sc.cycles.glossy_bounces = 4; sc.cycles.transmission_bounces = 6
    sc.cycles.use_denoising = True
    sc.cycles.denoising_input_passes = 'RGB_ALBEDO_NORMAL' if hasattr(sc.cycles, 'denoising_input_passes') else None
    sc.view_settings.exposure = tonemap_exposure
    sc.render.threads_mode = 'FIXED'; sc.render.threads = int(os.environ.get('NLR_THREADS', '6'))
    sc.render.filepath = path
    t = time.time()
    bpy.ops.render.render(write_still=True)
    dt = time.time() - t
    print(f'RENDER {os.path.basename(path)} {dt:.1f}s')
    with open(RENDERS + '/_times.log', 'a') as f:
        f.write(f'{os.path.basename(path)}\t{dt:.1f}s\t{w}x{h}\t{samples}spp\n')
    return dt

# ---------------------------------------------------------------- materials
def _pb(m):
    return m.node_tree.nodes['Principled BSDF']

def mat(name, color, rough=0.5, metal=0.0, coat=0.0, spec=0.5, emit=None, emit_str=0.0, bump=None):
    """Simple principled material; color hex string or rgba."""
    m = bpy.data.materials.new(name); m.use_nodes = True
    p = _pb(m)
    p.inputs['Base Color'].default_value = hexc(color) if isinstance(color, str) else color
    p.inputs['Roughness'].default_value = rough
    p.inputs['Metallic'].default_value = metal
    p.inputs['Coat Weight'].default_value = coat
    p.inputs['Specular IOR Level'].default_value = spec
    if emit:
        p.inputs['Emission Color'].default_value = hexc(emit)
        p.inputs['Emission Strength'].default_value = emit_str
    if bump and not GLB:
        add_bump(m, *bump)
    return m

def add_bump(m, scale=40, strength=0.15, detail=8):
    nt = m.node_tree; p = _pb(m)
    tc = nt.nodes.new('ShaderNodeTexCoord')
    n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail
    b = nt.nodes.new('ShaderNodeBump'); b.inputs['Strength'].default_value = strength
    nt.links.new(tc.outputs['Object'], n.inputs['Vector'])
    nt.links.new(n.outputs['Fac'], b.inputs['Height'])
    nt.links.new(b.outputs['Normal'], p.inputs['Normal'])

def weathered_paint(name, base_hex, rust_hex='#7a3b17', z_rust=0.9, dent=True, grime=0.5, dirt_hex='#5a4630'):
    """Painted metal: base colour, rust blooming from low z, scratches, grime streaks, dent bump. Uses world position."""
    if GLB: return mat(name, base_hex, rough=0.5, spec=0.5, coat=0.0)
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; p = _pb(m)
    N = nt.nodes; L = nt.links
    geo = N.new('ShaderNodeNewGeometry')
    sep = N.new('ShaderNodeSeparateXYZ'); L.new(geo.outputs['Position'], sep.inputs[0]) if False else L.new(geo.outputs['Position'], sep.inputs[0])
    # rust mask: noise + low-z gradient
    n1 = N.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value = 7; n1.inputs['Detail'].default_value = 12; n1.inputs['Roughness'].default_value = 0.65
    L.new(geo.outputs['Position'], n1.inputs['Vector'])
    n2 = N.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 55; n2.inputs['Detail'].default_value = 6
    L.new(geo.outputs['Position'], n2.inputs['Vector'])
    grad = N.new('ShaderNodeMapRange'); grad.inputs['From Min'].default_value = 0.35; grad.inputs['From Max'].default_value = z_rust + 0.25
    grad.inputs['To Min'].default_value = 1.0; grad.inputs['To Max'].default_value = 0.0
    L.new(sep.outputs['Z'], grad.inputs['Value'])
    add = N.new('ShaderNodeMath'); add.operation = 'MULTIPLY_ADD'
    L.new(n1.outputs['Fac'], add.inputs[0]); add.inputs[1].default_value = 1.1; L.new(grad.outputs['Result'], add.inputs[2])
    ramp = N.new('ShaderNodeValToRGB'); ramp.color_ramp.elements[0].position = 0.9; ramp.color_ramp.elements[1].position = 1.05
    ramp.color_ramp.elements[0].color = (0, 0, 0, 1); ramp.color_ramp.elements[1].color = (1, 1, 1, 1)
    L.new(add.outputs[0], ramp.inputs[0])
    # edge scratches/chips: fine noise high threshold -> rust spots
    chip = N.new('ShaderNodeValToRGB'); chip.color_ramp.elements[0].position = 0.7; chip.color_ramp.elements[1].position = 0.74
    L.new(n2.outputs['Fac'], chip.inputs[0])
    mx = N.new('ShaderNodeMath'); mx.operation = 'MAXIMUM'
    L.new(ramp.outputs[0], mx.inputs[0]); L.new(chip.outputs[0], mx.inputs[1])
    mxs = N.new('ShaderNodeMath'); mxs.operation = 'MULTIPLY'; mxs.inputs[1].default_value = 0.0
    # grime from the bottom
    gr = N.new('ShaderNodeMapRange'); gr.inputs['From Min'].default_value = 0.2; gr.inputs['From Max'].default_value = 1.2
    gr.inputs['To Min'].default_value = grime; gr.inputs['To Max'].default_value = 0.0
    L.new(sep.outputs['Z'], gr.inputs['Value'])
    mixr = N.new('ShaderNodeMix'); mixr.data_type = 'RGBA'
    mixr.inputs[6].default_value = hexc(base_hex); mixr.inputs[7].default_value = hexc(rust_hex)
    L.new(mx.outputs[0], mixr.inputs[0])
    # rust colour variation
    rv = N.new('ShaderNodeMix'); rv.data_type = 'RGBA'; rv.inputs[6].default_value = hexc(rust_hex); rv.inputs[7].default_value = hexc('#a4561f')
    L.new(n2.outputs['Fac'], rv.inputs[0]); L.new(rv.outputs[2], mixr.inputs[7])
    mixd = N.new('ShaderNodeMix'); mixd.data_type = 'RGBA'
    mixd.inputs[7].default_value = hexc(dirt_hex)
    L.new(gr.outputs['Result'], mixd.inputs[0]); L.new(mixr.outputs[2], mixd.inputs[6])
    L.new(mixd.outputs[2], p.inputs['Base Color'])
    # roughness: paint glossy, rust rough
    rr = N.new('ShaderNodeMapRange'); rr.inputs['To Min'].default_value = 0.32; rr.inputs['To Max'].default_value = 0.85
    L.new(mx.outputs[0], rr.inputs['Value']); L.new(rr.outputs['Result'], p.inputs['Roughness'])
    p.inputs['Coat Weight'].default_value = 0.0
    p.inputs['Specular IOR Level'].default_value = 0.55
    mm = N.new('ShaderNodeMath'); mm.operation = 'MULTIPLY'; mm.inputs[1].default_value = 0.6
    L.new(mx.outputs[0], mm.inputs[0])
    # metallic where rust is NOT (paint on steel) -> small
    # bump: dents (low freq) + rust pitting
    if dent:
        d1 = N.new('ShaderNodeTexNoise'); d1.inputs['Scale'].default_value = 2.6; d1.inputs['Detail'].default_value = 3; d1.inputs['Roughness'].default_value = 0.55
        L.new(geo.outputs['Position'], d1.inputs['Vector'])
        d2 = N.new('ShaderNodeTexNoise'); d2.inputs['Scale'].default_value = 14; d2.inputs['Detail'].default_value = 4
        L.new(geo.outputs['Position'], d2.inputs['Vector'])
        bsum = N.new('ShaderNodeMath'); bsum.operation = 'ADD'
        L.new(d1.outputs['Fac'], bsum.inputs[0]); L.new(d2.outputs['Fac'], bsum.inputs[1])
        bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = 0.2; bp.inputs['Distance'].default_value = 0.02
        L.new(bsum.outputs[0], bp.inputs['Height']); L.new(bp.outputs['Normal'], p.inputs['Normal'])
    return m

def stucco(name, base_hex, stain_hex='#3a3025', stain=0.5, scale=3.0, rough=0.9):
    """Weathered painted wall: world-space noise stains plus vertical streaking."""
    if GLB: return mat(name, base_hex, rough=rough)
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; N = nt.nodes; L = nt.links; p = _pb(m)
    geo = N.new('ShaderNodeNewGeometry')
    mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1.0, 1.0, 0.18)  # stretched in z = vertical streaks
    L.new(geo.outputs['Position'], mp.inputs[0])
    n1 = N.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value = scale * 2.2; n1.inputs['Detail'].default_value = 9
    L.new(mp.outputs[0], n1.inputs[0])
    n2 = N.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 60; n2.inputs['Detail'].default_value = 4
    L.new(geo.outputs['Position'], n2.inputs[0])
    sep = N.new('ShaderNodeSeparateXYZ'); L.new(geo.outputs['Position'], sep.inputs[0])
    gr = N.new('ShaderNodeMapRange'); gr.inputs['From Min'].default_value = 0.0; gr.inputs['From Max'].default_value = 2.0
    gr.inputs['To Min'].default_value = 0.65; gr.inputs['To Max'].default_value = 0.0
    L.new(sep.outputs['Z'], gr.inputs[0])
    r = N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = 0.45; r.color_ramp.elements[1].position = 0.75
    L.new(n1.outputs['Fac'], r.inputs[0])
    sc_ = N.new('ShaderNodeMath'); sc_.operation = 'MULTIPLY'; sc_.inputs[1].default_value = stain * 1.2
    L.new(r.outputs[0], sc_.inputs[0])
    ad = N.new('ShaderNodeMath'); ad.operation = 'ADD'; L.new(sc_.outputs[0], ad.inputs[0]); L.new(gr.outputs[0], ad.inputs[1])
    cl = N.new('ShaderNodeMath'); cl.operation = 'MULTIPLY'; cl.inputs[1].default_value = stain
    L.new(ad.outputs[0], cl.inputs[0]); cl.use_clamp = True
    mix = N.new('ShaderNodeMix'); mix.data_type = 'RGBA'
    mix.inputs[6].default_value = hexc(base_hex); mix.inputs[7].default_value = hexc(stain_hex)
    L.new(cl.outputs[0], mix.inputs[0]); L.new(mix.outputs[2], p.inputs['Base Color'])
    p.inputs['Roughness'].default_value = rough
    bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = 0.25; bp.inputs['Distance'].default_value = 0.01
    L.new(n2.outputs['Fac'], bp.inputs['Height']); L.new(bp.outputs['Normal'], p.inputs['Normal'])
    return m

def glass(name='glass', color='#0a141a', rough=0.05):
    m = mat(name, color, rough=rough, spec=0.8)
    p = _pb(m); p.inputs['Metallic'].default_value = 0.0
    p.inputs['Coat Weight'].default_value = 1.0; p.inputs['Coat Roughness'].default_value = 0.02
    return m

def tyre(name='tyre'):
    return mat(name, '#111111', rough=0.85, spec=0.3, bump=(120, 0.4, 4))

# ---------------------------------------------------------------- geometry
def assign(o, m):
    if o.type == 'MESH' or o.type == 'FONT' or o.type == 'CURVE':
        if o.data.materials: o.data.materials[0] = m
        else: o.data.materials.append(m)

def box(name, loc, size, m=None, bevel=0.0, seg=3, rot=(0, 0, 0), smooth=True):
    if GLB:
        seg = min(seg, 2)
        if bevel < 0.03: bevel = 0.0
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = bpy.context.active_object; o.name = name
    o.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel > 0:
        b = o.modifiers.new('bev', 'BEVEL'); b.width = bevel; b.segments = seg; b.limit_method = 'ANGLE'; b.angle_limit = radians(30)
    if smooth: bpy.ops.object.shade_smooth()
    if m: assign(o, m)
    return o

def cyl(name, loc, radius, depth, m=None, axis='Z', verts=32, bevel=0.0, seg=2, rot=None, smooth=True):
    if GLB: verts = min(verts, 16); seg = 1
    rots = {'Z': (0, 0, 0), 'X': (0, pi / 2, 0), 'Y': (pi / 2, 0, 0)}
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=radius, depth=depth, location=loc, rotation=rot or rots[axis])
    o = bpy.context.active_object; o.name = name
    if bevel > 0:
        b = o.modifiers.new('bev', 'BEVEL'); b.width = bevel; b.segments = seg; b.limit_method = 'ANGLE'; b.angle_limit = radians(35)
    if smooth: bpy.ops.object.shade_smooth()
    if m: assign(o, m)
    return o

def sphere(name, loc, scale, m=None, seg=32):
    if GLB: seg = min(seg, 16)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg // 2, location=loc)
    o = bpy.context.active_object; o.name = name; o.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    bpy.ops.object.shade_smooth()
    if m: assign(o, m)
    return o

def tube(name, p0, p1, radius, m=None, verts=12):
    if GLB: verts = 6
    a, b = Vector(p0), Vector(p1)
    d = b - a
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=radius, depth=d.length, location=(a + b) / 2)
    o = bpy.context.active_object; o.name = name
    o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    bpy.ops.object.shade_smooth()
    if m: assign(o, m)
    return o

def text(name, body, loc, size, m, rot=(pi / 2, 0, 0), extrude=0.01, font=None, align='CENTER', shear=0):
    bpy.ops.object.text_add(location=loc, rotation=rot)
    o = bpy.context.active_object; o.name = name
    o.data.body = body; o.data.size = size; o.data.extrude = extrude
    o.data.resolution_u = 1 if GLB else 12
    o.data.align_x = align; o.data.align_y = 'CENTER'
    f = font or FONT_BOLD
    if os.path.exists(f):
        o.data.font = bpy.data.fonts.load(f)
    assign(o, m)
    return o

def corrugated(name, loc, width, length, m, pitch=0.12, amp=0.025, rot=(0, 0, 0)):
    """Corrugated sheet: ridges run along local Y; sine profile across X."""
    nx = int(width / pitch * 8); ny = 2
    verts, faces = [], []
    for j in range(ny):
        for i in range(nx + 1):
            x = -width / 2 + width * i / nx
            z = amp * math.sin(2 * pi * x / pitch)
            verts.append((x, -length / 2 + length * j, z))
    for j in range(ny - 1):
        for i in range(nx):
            a = j * (nx + 1) + i
            faces.append((a, a + 1, a + nx + 2, a + nx + 1))
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.update()
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    o.location = loc; o.rotation_euler = rot
    s = o.modifiers.new('sol', 'SOLIDIFY'); s.thickness = 0.01
    for p in me.polygons: p.use_smooth = True
    assign(o, m)
    return o

def join(objs, name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    o = bpy.context.active_object; o.name = name
    return o

def apply_mods():
    for o in bpy.context.scene.objects:
        if o.type == 'MESH':
            bpy.context.view_layer.objects.active = o
            for m in list(o.modifiers):
                try: bpy.ops.object.modifier_apply(modifier=m.name)
                except Exception: pass

def visible_objs():
    return [o for o in bpy.context.scene.objects if o.type in ('MESH', 'FONT', 'CURVE') and o.name != 'shadowcatcher']

# ---------------------------------------------------------------- post
def autocrop(path, pad=6, out=None, width=None):
    import subprocess
    subprocess.run([ROOT + '/venv/bin/python', ROOT + '/scripts/post.py', path, out or path, str(width or 0), str(pad)], check=True)
    return None

def args():
    return sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []


def tri_count(objs):
    dg = bpy.context.evaluated_depsgraph_get(); n = 0
    for o in objs:
        if o.type != 'MESH': continue
        me = o.evaluated_get(dg).to_mesh()
        n += sum(len(p.vertices) - 2 for p in me.polygons)
        o.evaluated_get(dg).to_mesh_clear()
    return n

def export_glb(name, subdir='glb'):
    """Export visible geometry as a GLB: text->mesh, modifiers applied, simple PBR materials only."""
    bpy.ops.object.select_all(action='DESELECT')
    for o in list(bpy.context.scene.objects):
        if o.type in ('FONT', 'CURVE'):
            o.select_set(True); bpy.context.view_layer.objects.active = o
    if bpy.context.selected_objects:
        bpy.ops.object.convert(target='MESH')
    apply_mods()
    objs = merge_by_material(name)
    tris = tri_count(objs)
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    os.makedirs(f'{ROOT}/{subdir}', exist_ok=True)
    path = f'{ROOT}/{subdir}/{name}.glb'
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_apply=True, export_yup=True,
                              export_cameras=False, export_lights=False, export_image_format='AUTO')
    sz = os.path.getsize(path)
    print(f'GLB {name} tris={tris} objects={len(objs)} bytes={sz}')
    with open(f'{ROOT}/{subdir}/_stats.log', 'a') as f:
        f.write(f'{name}.glb\ttris={tris}\tnodes={len(objs)}\tbytes={sz}\n')


KEEP_PREFIX = ('ad_face', 'tyre', 'rim', 'hub', 'ftyre', 'frim', 'rt', 'rr', 'rh', 'lens')

def merge_by_material(prefix):
    """Join all single-material meshes that share a material into one named node '<prefix>__<material>'
    (cuts draw calls from hundreds to ~20). Wheels and the ad face stay separate named nodes."""
    groups = {}
    for o in visible_objs():
        if o.type != 'MESH': continue
        if o.name.startswith(KEEP_PREFIX) and not o.name.startswith('rail') and not o.name.startswith('rib'): continue
        key = o.data.materials[0].name if o.data.materials else 'none'
        groups.setdefault(key, []).append(o)
    for key, objs in groups.items():
        bpy.ops.object.select_all(action='DESELECT')
        for o in objs: o.select_set(True)
        bpy.context.view_layer.objects.active = objs[0]
        if len(objs) > 1: bpy.ops.object.join()
        j = bpy.context.active_object; j.name = f'{prefix}__{key}'
        bpy.context.scene.cursor.location = (0, 0, 0)
        bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
    return visible_objs()
