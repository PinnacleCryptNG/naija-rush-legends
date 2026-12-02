import sys; sys.path.insert(0, '/workspace/blender-assets/scripts')
from nlr_lib import *

def build(az=0):
    reset(); lighting(sun_rot=(radians(40), 0, radians(az - 22)), sun_strength=2.6, sky_strength=0.5)
    yellow = weathered_paint('keke_yellow', '#f4b400', z_rust=0.8, grime=0.12)
    green = weathered_paint('keke_green', '#1f8a3b', rust_hex='#5a3a1a', z_rust=0.3, grime=0.15, dent=True)
    black = mat('black', '#0d0d0e', 0.35, coat=0.08)
    steel = mat('steel', '#4d5054', 0.42, 0.85, bump=(30, 0.25, 8))
    chrome = mat('chrome', '#d6d6d6', 0.18, 1.0)
    gl = glass(); rubber = tyre(); rim = mat('rim', '#2a2b2e', 0.4, 0.8)
    red = mat('tail', '#d10f0f', 0.15, emit='#ff1010', emit_str=1.4)
    white = mat('white', '#ece8dc', 0.4)
    seat = mat('seat', '#3a2a22', 0.8, bump=(80, 0.3, 4))
    plate = mat('plate', '#e9e6dc', 0.5)
    L = 2.7; W = 1.32
    # rear passenger tub
    box('tub', (0, -0.55, 0.78), (W, 1.45, 0.62), yellow, bevel=0.09, seg=4)
    # rear panel upper (behind seat) with window
    box('rearpanel', (0, -1.18, 1.2), (W - 0.04, 0.14, 1.1), yellow, bevel=0.07, seg=4)
    box('rearwinf', (0, -1.255, 1.27), (0.84, 0.02, 0.36), black, bevel=0.02)
    box('rearwin', (0, -1.265, 1.27), (0.78, 0.02, 0.3), gl, bevel=0.012)
    # green stripe around tub
    box('stripe', (0, -0.55, 0.92), (W + 0.012, 1.47, 0.12), green, bevel=0.02)
    # pillars + canopy roof
    for sx in (-1, 1):
        for y in (-1.15, 0.2):
            box(f'pil{sx}{y}', (sx * (W / 2 - 0.04), y, 1.2), (0.045, 0.045, 1.0), black if y > 0 else yellow, bevel=0.01)
    roof = box('roof', (0, -0.38, 1.77), (W + 0.18, 1.78, 0.09), green, bevel=0.04, seg=4)
    box('roofwhite', (0, -0.38, 1.82), (W - 0.1, 1.6, 0.025), white, bevel=0.01)
    # driver cab front: nose, windscreen, hood
    box('cab', (0, 0.55, 0.88), (W - 0.2, 0.95, 0.85), yellow, bevel=0.3, seg=7)
    box('nose', (0, 1.1, 0.72), (0.8, 0.7, 0.62), yellow, bevel=0.28, seg=7)
    box('windscreen', (0, 0.22, 1.3), (W - 0.34, 0.03, 0.55), gl, bevel=0.02, rot=(radians(-14), 0, 0))
    tube('wiper', (-0.2, 0.2, 1.1), (0.25, 0.2, 1.3), 0.008, black)
    # front mudguard + wheel
    box('fguard', (0, 1.42, 0.48), (0.3, 0.7, 0.05), yellow, bevel=0.02)
    cyl('ftyre', (0, 1.4, 0.3), 0.3, 0.17, rubber, axis='X', bevel=0.03, seg=3)
    cyl('frim', (0, 1.4, 0.3), 0.18, 0.18, rim, axis='X', verts=24)
    box('fhead', (0, 1.52, 0.78), (0.3, 0.05, 0.2), white, bevel=0.04)
    cyl('fork', (0, 1.4, 0.58), 0.03, 0.55, steel, verts=12)
    # handlebar + mirrors
    tube('hbar', (-0.38, 0.45, 1.12), (0.38, 0.45, 1.12), 0.018, steel)
    for sx in (-1, 1):
        tube(f'mir{sx}', (sx * 0.38, 0.45, 1.12), (sx * 0.5, 0.42, 1.4), 0.01, black)
        box(f'mirh{sx}', (sx * 0.5, 0.42, 1.43), (0.14, 0.03, 0.09), black, bevel=0.015)
    # rear wheels
    for sx in (-1, 1):
        x = sx * (W / 2 - 0.02)
        cyl(f'rt{sx}', (x, -0.8, 0.3), 0.3, 0.17, rubber, axis='X', bevel=0.03, seg=3)
        cyl(f'rr{sx}', (x + sx * 0.03, -0.8, 0.3), 0.18, 0.16, rim, axis='X', verts=24)
        cyl(f'rh{sx}', (x + sx * 0.1, -0.8, 0.3), 0.05, 0.03, chrome, axis='X', verts=12)
        box(f'wguard{sx}', (sx * (W / 2 + 0.03), -0.8, 0.62), (0.22, 0.7, 0.04), yellow, bevel=0.015)
    # seat inside (visible from rear through window? no) - seat for side view
    box('seat', (0, -0.55, 1.2), (W - 0.18, 0.35, 0.3), seat, bevel=0.06)
    box('seatb', (0, -0.95, 1.4), (W - 0.18, 0.12, 0.45), seat, bevel=0.05)
    box('seatf', (0, 0.28, 1.15), (0.55, 0.3, 0.26), seat, bevel=0.05)
    # bumper rear, plate, tail lights
    box('bump', (0, -1.33, 0.55), (W + 0.04, 0.1, 0.1), steel, bevel=0.03)
    box('plate', (0, -1.285, 0.82), (0.5, 0.02, 0.12), plate, bevel=0.01)
    text('plate_t', 'KJA 513 YE', (0, -1.3, 0.82), 0.085, mat('ink', '#142a5e', 0.6), rot=(pi / 2, 0, 0), extrude=0.003, font=FONT_DISPLAY)
    for sx in (-1, 1):
        box(f'tail{sx}', (sx * 0.5, -1.285, 0.88), (0.12, 0.04, 0.2), red, bevel=0.02)
    # rear lettering
    text('slogan', 'NO CONDITION IS PERMANENT', (0, -1.255, 1.03), 0.075, mat('letters', '#f1efe4', 0.6), rot=(pi / 2, 0, 0), extrude=0.004) if False else None
    text('slogan', 'GRACE', (0, -1.265, 1.64), 0.11, mat('letters', '#fff7de', 0.6), rot=(pi / 2, 0, 0), extrude=0.006)
    text('slogan2', 'NAPEP', (0, -1.255, 1.5), 0.0001, mat('l2', '#fff', 0.6)) if False else None
    # exhaust
    cyl('exh', (0.4, -1.3, 0.38), 0.035, 0.3, steel, axis='Y', verts=12)
    # roof canopy supports on front: poles
    for sx in (-1, 1):
        tube(f'fpole{sx}', (sx * (W / 2 - 0.05), 0.2, 1.1), (sx * (W / 2 - 0.05), 0.12, 1.74), 0.02, black)
    return None

if __name__ == '__main__' and GLB:
    build(0); export_glb('keke')
elif __name__ == '__main__':
    for tag, az, el, w in (('rear', 0, 6, 512), ('side', 90, 4, 640)):
        build(az); objs = visible_objs()
        camera_for(objs, az, el, fov_lens=85, margin=1.12, res=(1100, 1100) if tag == 'rear' else (1400, 1100))
        tmp = RENDERS + f'/_keke_{tag}.png'
        render(tmp, 1100 if tag == 'rear' else 1400, 1100, samples=int(args()[0]) if args() else 48)
        autocrop(tmp, pad=8, out=RENDERS + f'/keke_{tag}.png', width=w); os.remove(tmp)
