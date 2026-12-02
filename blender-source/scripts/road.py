import sys; sys.path.insert(0, '/workspace/blender-assets/scripts')
from nlr_lib import *

LANE = 3.4; TILE = 16.0; BLEND = 4.0; PPM = 64
HALF = 8.0   # half width of tile (m)
EDGE = LANE * 1.5 + 0.35     # asphalt half width = 5.45
KERB_W = 0.25; PAVE_W = HALF - EDGE - KERB_W

def asphalt_mat():
    m = bpy.data.materials.new('asphalt'); m.use_nodes = True
    nt = m.node_tree; N = nt.nodes; L = nt.links; p = nt.nodes['Principled BSDF']
    geo = N.new('ShaderNodeNewGeometry'); sep = N.new('ShaderNodeSeparateXYZ'); L.new(geo.outputs['Position'], sep.inputs[0])
    def noise(scale, detail=6, rough=0.55):
        n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail; n.inputs['Roughness'].default_value = rough
        L.new(geo.outputs['Position'], n.inputs['Vector']); return n
    def ramp(inp, a, b, ca=(0, 0, 0, 1), cb=(1, 1, 1, 1)):
        r = N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = a; r.color_ramp.elements[1].position = b
        r.color_ramp.elements[0].color = ca; r.color_ramp.elements[1].color = cb; L.new(inp, r.inputs[0]); return r
    def mixc(f, a, b, aval=None, bval=None):
        x = N.new('ShaderNodeMix'); x.data_type = 'RGBA'
        if aval is not None: x.inputs[6].default_value = aval
        if bval is not None: x.inputs[7].default_value = bval
        if f is not None: L.new(f, x.inputs[0])
        return x
    grain = noise(380, 3); blot = noise(1.6, 8); mid = noise(14, 6)
    base = mixc(None, None, None, hexc('#232427'), hexc('#3c3c40')); base.inputs[0].default_value = 0.5
    # aggregate speckle
    g = ramp(grain.outputs['Fac'], 0.4, 0.7)
    c1 = mixc(g.outputs[0], None, None, hexc('#26272a'), hexc('#5a5a5e'))
    # blotchy wear
    b = ramp(blot.outputs['Fac'], 0.35, 0.65)
    c2 = mixc(b.outputs[0], None, None, None, hexc('#3a3a3d')); L.new(c1.outputs[2], c2.inputs[6])
    # tyre tracks: darker oily bands at x = lane centre +/-0.8
    tr = N.new('ShaderNodeMath'); tr.operation = 'SINE'
    trabs = N.new('ShaderNodeMath'); trabs.operation = 'ABSOLUTE'
    mul = N.new('ShaderNodeMath'); mul.operation = 'MULTIPLY'; L.new(sep.outputs['X'], mul.inputs[0]); mul.inputs[1].default_value = 2 * pi / (LANE) * 1.0
    L.new(mul.outputs[0], tr.inputs[0]); L.new(tr.outputs[0], trabs.inputs[0])
    # tracks at 4 per lane: use cos(2pi*(x-0)/ (LANE/2))
    mul.inputs[1].default_value = 2 * pi / LANE
    trk = ramp(trabs.outputs[0], 0.8, 0.97, (0, 0, 0, 1), (1, 1, 1, 1))
    wob = noise(2.2, 3)
    trk_m = N.new('ShaderNodeMath'); trk_m.operation = 'MULTIPLY'; L.new(trk.outputs[0], trk_m.inputs[0]); L.new(wob.outputs['Fac'], trk_m.inputs[1])
    c3 = mixc(trk_m.outputs[0], None, None, None, hexc('#1c1c1f')); c3.inputs[0].default_value = 0.0
    L.new(trk_m.outputs[0], c3.inputs[0]); L.new(c2.outputs[2], c3.inputs[6])
    # cracks: voronoi distance to edge with warped coords
    warp = N.new('ShaderNodeTexNoise'); warp.inputs['Scale'].default_value = 1.8; warp.inputs['Detail'].default_value = 4
    L.new(geo.outputs['Position'], warp.inputs['Vector'])
    vadd = N.new('ShaderNodeVectorMath'); vadd.operation = 'ADD'; L.new(geo.outputs['Position'], vadd.inputs[0])
    vs = N.new('ShaderNodeVectorMath'); vs.operation = 'SCALE'; vs.inputs['Scale'].default_value = 0.9; L.new(warp.outputs['Color'], vs.inputs[0]); L.new(vs.outputs[0], vadd.inputs[1])
    vor = N.new('ShaderNodeTexVoronoi'); vor.feature = 'DISTANCE_TO_EDGE'; vor.inputs['Scale'].default_value = 0.55
    L.new(vadd.outputs[0], vor.inputs['Vector'])
    vmask = noise(0.7, 2)   # only some areas are cracked
    crk = ramp(vor.outputs['Distance'], 0.0, 0.028, (1, 1, 1, 1), (0, 0, 0, 1))
    vm = ramp(vmask.outputs['Fac'], 0.5, 0.58)
    cm = N.new('ShaderNodeMath'); cm.operation = 'MULTIPLY'; L.new(crk.outputs[0], cm.inputs[0]); L.new(vm.outputs[0], cm.inputs[1])
    fine = N.new('ShaderNodeTexVoronoi'); fine.feature = 'DISTANCE_TO_EDGE'; fine.inputs['Scale'].default_value = 3.1
    L.new(vadd.outputs[0], fine.inputs['Vector'])
    fcr = ramp(fine.outputs['Distance'], 0.0, 0.02, (1, 1, 1, 1), (0, 0, 0, 1))
    fm = ramp(noise(0.9, 2).outputs['Fac'], 0.6, 0.66)
    fcm = N.new('ShaderNodeMath'); fcm.operation = 'MULTIPLY'; L.new(fcr.outputs[0], fcm.inputs[0]); L.new(fm.outputs[0], fcm.inputs[1])
    cmax = N.new('ShaderNodeMath'); cmax.operation = 'MAXIMUM'; L.new(cm.outputs[0], cmax.inputs[0]); L.new(fcm.outputs[0], cmax.inputs[1])
    c4 = mixc(cmax.outputs[0], None, None, None, hexc('#0a0a0b')); L.new(c3.outputs[2], c4.inputs[6])
    # sand/dust drift along the edges
    ax = N.new('ShaderNodeMath'); ax.operation = 'ABSOLUTE'; L.new(sep.outputs['X'], ax.inputs[0])
    sandg = N.new('ShaderNodeMapRange'); sandg.inputs['From Min'].default_value = EDGE - 1.2; sandg.inputs['From Max'].default_value = EDGE + 0.1
    sandg.inputs['To Min'].default_value = 0.0; sandg.inputs['To Max'].default_value = 1.0; L.new(ax.outputs[0], sandg.inputs['Value'])
    sn = noise(9, 5)
    sm = N.new('ShaderNodeMath'); sm.operation = 'MULTIPLY'; L.new(sandg.outputs['Result'], sm.inputs[0]); L.new(sn.outputs['Fac'], sm.inputs[1]); sm.use_clamp = True
    sr = ramp(sm.outputs[0], 0.25, 0.6)
    c5 = mixc(sr.outputs[0], None, None, None, hexc('#8a7a5f')); L.new(c4.outputs[2], c5.inputs[6])
    # oil patches
    oil = ramp(noise(0.5, 3).outputs['Fac'], 0.66, 0.72)
    c6 = mixc(oil.outputs[0], None, None, None, hexc('#161618')); L.new(c5.outputs[2], c6.inputs[6]); c6.inputs[0].default_value = 0.0
    L.new(oil.outputs[0], c6.inputs[0])
    L.new(c6.outputs[2], p.inputs['Base Color'])
    p.inputs['Roughness'].default_value = 0.88; p.inputs['Specular IOR Level'].default_value = 0.25
    # bump from grain + cracks
    bsum = N.new('ShaderNodeMath'); bsum.operation = 'SUBTRACT'; L.new(grain.outputs['Fac'], bsum.inputs[0]); L.new(cmax.outputs[0], bsum.inputs[1])
    bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = 0.6; bp.inputs['Distance'].default_value = 0.02
    L.new(bsum.outputs[0], bp.inputs['Height']); L.new(bp.outputs['Normal'], p.inputs['Normal'])
    return m

def paint_mat(name, hexc_):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; N = nt.nodes; L = nt.links; p = N['Principled BSDF']
    geo = N.new('ShaderNodeNewGeometry')
    n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 22; n.inputs['Detail'].default_value = 8
    n2 = N.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 140; n2.inputs['Detail'].default_value = 3
    L.new(geo.outputs['Position'], n.inputs['Vector']); L.new(geo.outputs['Position'], n2.inputs['Vector'])
    r = N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = 0.38; r.color_ramp.elements[1].position = 0.55
    r.color_ramp.elements[0].color = hexc('#6b6b66'); r.color_ramp.elements[1].color = hexc(hexc_)
    L.new(n.outputs['Fac'], r.inputs[0]); L.new(r.outputs[0], p.inputs['Base Color'])
    p.inputs['Roughness'].default_value = 0.65
    bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = 0.5; bp.inputs['Distance'].default_value = 0.01
    L.new(n2.outputs['Fac'], bp.inputs['Height']); L.new(bp.outputs['Normal'], p.inputs['Normal'])
    return m

def paving_mat():
    m = bpy.data.materials.new('paving'); m.use_nodes = True
    nt = m.node_tree; N = nt.nodes; L = nt.links; p = N['Principled BSDF']
    geo = N.new('ShaderNodeNewGeometry'); mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1, 1, 1); L.new(geo.outputs['Position'], mp.inputs[0])
    br = N.new('ShaderNodeTexBrick'); br.offset = 0.0; br.inputs['Scale'].default_value = 1.7
    br.inputs['Mortar Size'].default_value = 0.014; br.inputs['Brick Width'].default_value = 0.5; br.inputs['Row Height'].default_value = 0.5
    br.inputs['Color1'].default_value = hexc('#8c8579'); br.inputs['Color2'].default_value = hexc('#79736a'); br.inputs['Mortar'].default_value = hexc('#4a463f')
    br.inputs['Bias'].default_value = 0.0
    L.new(mp.outputs[0], br.inputs['Vector'])
    n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 3.0; n.inputs['Detail'].default_value = 8
    L.new(geo.outputs['Position'], n.inputs['Vector'])
    mix = N.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.inputs[7].default_value = hexc('#4d4233')
    r = N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = 0.5; r.color_ramp.elements[1].position = 0.75
    L.new(n.outputs['Fac'], r.inputs[0]); L.new(r.outputs[0], mix.inputs[0]); L.new(br.outputs['Color'], mix.inputs[6]); L.new(mix.outputs[2], p.inputs['Base Color'])
    p.inputs['Roughness'].default_value = 0.9
    bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = 0.6; bp.inputs['Distance'].default_value = 0.02
    L.new(br.outputs['Fac'], bp.inputs['Height']); L.new(bp.outputs['Normal'], p.inputs['Normal'])
    return m

def build(length=TILE + BLEND, y0=0.0):
    sc = reset(); sc.render.film_transparent = False
    lighting(sun_rot=(radians(36), 0, radians(-40)), sun_strength=3.4, sky_strength=0.55, shadow_plane=False)
    am = asphalt_mat(); pave = paving_mat()
    kerb = stucco('kerb', '#b5b1a6', '#4a443a', 0.55, rough=0.9)
    white = paint_mat('white_paint', '#e8e6dc'); yellow = paint_mat('yellow_paint', '#e6b21a')
    cy = y0 + length / 2
    # asphalt + base under everything
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, cy, 0)); a = bpy.context.active_object; a.name = 'asphalt'
    a.scale = (HALF * 2 + 4, length + 6, 1); bpy.ops.object.transform_apply(location=True, scale=True); assign(a, am)
    sd = a.modifiers.new('sub', 'SUBSURF'); sd.subdivision_type = 'SIMPLE'; sd.levels = 0
    for sx in (-1, 1):
        box(f'kerb{sx}', (sx * (EDGE + KERB_W / 2), cy, 0.09), (KERB_W, length + 6, 0.18), kerb, bevel=0.02)
        bpy.ops.mesh.primitive_plane_add(size=1, location=(sx * (EDGE + KERB_W + PAVE_W / 2 + 1), cy, 0.18)); pv = bpy.context.active_object; pv.name = f'pave{sx}'
        pv.scale = (PAVE_W + 2, length + 6, 1); bpy.ops.object.transform_apply(location=True, scale=True); assign(pv, pave)
    # lane paint: dashes between lanes, solid edge lines
    k = -1
    while True:
        ys = k * 8.0
        if ys > y0 + length + 2: break
        if ys + 4 > y0 - 2:
            for sx in (-1, 1):
                box(f'dash{sx}_{k}', (sx * LANE / 2, ys + 2, 0.003), (0.16, 4.0, 0.006), white, bevel=0.0, smooth=False)
        k += 1
    for sx in (-1, 1):
        box(f'edge{sx}', (sx * (EDGE - 0.2), cy, 0.003), (0.14, length + 6, 0.006), white, smooth=False)
    # manhole cover, drain grate (placed away from blend zones), speed-bump stripe skipped
    mh = cyl('manhole', (LANE, y0 + 8.0, 0.004), 0.36, 0.01, mat('iron', '#2a2a2c', 0.55, 0.7, bump=(60, 0.3, 4)), verts=40)
    cyl('manhole_ring', (LANE, y0 + 8.0, 0.002), 0.4, 0.008, mat('iron2', '#111113', 0.8), verts=40)
    for i in range(7):
        box(f'mh_rib{i}', (LANE - 0.27 + i * 0.09, y0 + 8.0, 0.012), (0.02, 0.5, 0.008), mat('iron3', '#3a3a3d', 0.5, 0.7), smooth=False)
    grate = mat('grate', '#18181a', 0.6, 0.6)
    box('drain_base', (EDGE - 0.05, y0 + 10.0, 0.002), (0.34, 0.9, 0.01), mat('drain_dark', '#080808', 0.9), smooth=False)
    for i in range(8):
        box(f'drain_bar{i}', (EDGE - 0.05, y0 + 9.65 + i * 0.1, 0.012), (0.3, 0.025, 0.012), grate, smooth=False)

if __name__ == '__main__' and GLB:
    pass
elif __name__ == '__main__':
    build()
    sc = bpy.context.scene
    cd = bpy.data.cameras.new('top'); cd.type = 'ORTHO'; cd.ortho_scale = HALF * 2; cd.sensor_fit = 'HORIZONTAL'
    cam = bpy.data.objects.new('top', cd); sc.collection.objects.link(cam); sc.camera = cam
    cam.location = (0, (TILE + BLEND) / 2, 20); cam.rotation_euler = (0, 0, 0)
    W = int(HALF * 2 * PPM); H = int((TILE + BLEND) * PPM)
    tmp = RENDERS + '/_road_strip.png'
    render(tmp, W, H, samples=int(args()[0]) if args() else 48, tonemap_exposure=-0.45)
