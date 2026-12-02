import sys; sys.path.insert(0, '/workspace/blender-assets/scripts')
from nlr_lib import *

def build(az=0):
    reset(); lighting(sun_rot=(radians(40), 0, radians(az - 22)), sun_strength=2.6, sky_strength=0.5)
    red = weathered_paint('bike_red', '#c8201a', rust_hex='#5a2a14', z_rust=0.4, grime=0.2)
    black = mat('black', '#0e0e10', 0.4, coat=0.05)
    steel = mat('steel', '#55585c', 0.4, 0.85, bump=(30, 0.2, 6))
    chrome = mat('chrome', '#d6d6d6', 0.18, 1.0)
    rubber = tyre(); rim = mat('rim', '#9a9c9f', 0.35, 0.9)
    seat = mat('seat', '#1c1613', 0.75)
    redl = mat('tail', '#d10f0f', 0.15, emit='#ff1010', emit_str=1.4)
    white = mat('white', '#ece8dc', 0.4)
    skin = mat('skin', '#5a3722', 0.55, spec=0.35)
    shirt = weathered_paint('shirt', '#1f6fb5', rust_hex='#154a7a', z_rust=0.2, grime=0.2, dent=False)
    trou = mat('trousers', '#2c2f3a', 0.9, bump=(200, 0.4, 3))
    helmet = mat('helmet', '#f2b705', 0.25, coat=0.6)
    shoe = mat('shoe', '#2a1c14', 0.6)
    plate = mat('plate', '#e9e6dc', 0.5)
    # wheels (axis X), bike faces +Y
    for y in (-0.7, 0.7):
        cyl(f'tyre{y}', (0, y, 0.34), 0.34, 0.1, rubber, axis='X', bevel=0.02, seg=3)
        cyl(f'rim{y}', (0, y, 0.34), 0.22, 0.11, rim, axis='X', verts=24)
        cyl(f'hub{y}', (0, y, 0.34), 0.05, 0.14, chrome, axis='X', verts=12)
    # rear fender, frame, tank, seat
    box('fender', (0, -0.78, 0.62), (0.16, 0.6, 0.04), red, bevel=0.015, rot=(radians(-10), 0, 0))
    box('frame', (0, 0, 0.5), (0.12, 1.1, 0.12), steel, bevel=0.03)
    box('engine', (0, 0.05, 0.38), (0.26, 0.4, 0.3), steel, bevel=0.05)
    box('tank', (0, 0.35, 0.82), (0.3, 0.5, 0.26), red, bevel=0.1, seg=5)
    box('seat', (0, -0.3, 0.74), (0.3, 0.85, 0.12), seat, bevel=0.05, seg=3)
    box('carrier', (0, -0.95, 0.72), (0.34, 0.3, 0.03), steel, bevel=0.01)
    box('tail', (0, -1.0, 0.64), (0.14, 0.04, 0.07), redl, bevel=0.015)
    box('plate', (0, -1.01, 0.5), (0.24, 0.015, 0.1), plate, bevel=0.005)
    text('plate_t', 'OKD 77', (0, -1.02, 0.5), 0.06, mat('ink', '#142a5e', 0.6), rot=(pi / 2, 0, 0), extrude=0.003, font=FONT_DISPLAY)
    # forks, handlebar, headlight
    for sx in (-1, 1):
        tube(f'fork{sx}', (sx * 0.08, 0.7, 0.34), (sx * 0.08, 0.5, 1.0), 0.022, chrome)
        tube(f'shock{sx}', (sx * 0.1, -0.5, 0.6), (sx * 0.1, -0.7, 0.34), 0.02, steel)
        tube(f'grip{sx}', (sx * 0.2, 0.5, 1.07), (sx * 0.4, 0.46, 1.1), 0.02, black)
        tube(f'mirarm{sx}', (sx * 0.4, 0.46, 1.1), (sx * 0.46, 0.42, 1.35), 0.01, black)
        box(f'mir{sx}', (sx * 0.46, 0.42, 1.38), (0.12, 0.025, 0.08), black, bevel=0.01)
    tube('hbar', (-0.2, 0.5, 1.05), (0.2, 0.5, 1.05), 0.02, black)
    box('headl', (0, 0.62, 0.98), (0.18, 0.14, 0.16), white, bevel=0.05)
    # exhaust pipe (visible right side)
    tube('exh', (0.14, 0.2, 0.28), (0.18, -1.05, 0.3), 0.04, steel)
    cyl('muffler', (0.19, -0.8, 0.32), 0.07, 0.5, chrome, axis='Y', verts=16)
    # rider: seated on seat, leaning slightly forward
    zb = 0.8
    box('hips', (0, -0.35, zb + 0.12), (0.34, 0.28, 0.2), trou, bevel=0.08, seg=4)
    torso = box('torso', (0, -0.3, zb + 0.5), (0.4, 0.24, 0.66), shirt, bevel=0.1, seg=4, rot=(radians(-14), 0, 0))
    sphere('shoulders', (0, -0.3, zb + 0.78), (0.3, 0.14, 0.12), shirt)
    cyl('neck', (0, -0.25, zb + 0.9), 0.06, 0.14, skin, verts=12)
    sphere('head', (0, -0.2, zb + 1.0), (0.115, 0.125, 0.135), skin)
    sphere('helmet', (0, -0.21, zb + 1.04), (0.14, 0.15, 0.13), helmet)
    box('helmet_rim', (0, -0.11, zb + 0.98), (0.2, 0.1, 0.03), helmet, bevel=0.01)
    for sx in (-1, 1):
        # arms to grips
        tube(f'uarm{sx}', (sx * 0.26, -0.28, zb + 0.78), (sx * 0.33, 0.1, zb + 0.55), 0.045, shirt)
        tube(f'farm{sx}', (sx * 0.33, 0.1, zb + 0.55), (sx * 0.3, 0.46, 1.06), 0.04, skin)
        sphere(f'hand{sx}', (sx * 0.3, 0.46, 1.07), (0.05, 0.05, 0.05), skin)
        # legs to pegs
        tube(f'thigh{sx}', (sx * 0.14, -0.35, zb + 0.14), (sx * 0.2, 0.1, zb - 0.1), 0.075, trou)
        tube(f'shin{sx}', (sx * 0.2, 0.1, zb - 0.1), (sx * 0.2, 0.02, 0.28), 0.06, trou)
        box(f'shoe{sx}', (sx * 0.2, 0.08, 0.24), (0.12, 0.28, 0.1), shoe, bevel=0.03)
    # backpack-ish delivery bag on the carrier for rear-view identity
    box('bag', (0, -0.98, 0.9), (0.34, 0.25, 0.3), mat('bag', '#2a8a3a', 0.85, bump=(180, 0.4, 3)), bevel=0.06, seg=3)

if __name__ == '__main__' and GLB:
    build(0); export_glb('okada')
elif __name__ == '__main__':
    for tag, az, el, w in (('rear', 0, 8, 480), ('side', 90, 4, 640)):
        build(az); objs = visible_objs()
        camera_for(objs, az, el, fov_lens=85, margin=1.12, res=(1000, 1100) if tag == 'rear' else (1400, 1100))
        tmp = RENDERS + f'/_okada_{tag}.png'
        render(tmp, 1000 if tag == 'rear' else 1400, 1100, samples=int(args()[0]) if args() else 48)
        autocrop(tmp, pad=8, out=RENDERS + f'/okada_{tag}.png', width=w); os.remove(tmp)
