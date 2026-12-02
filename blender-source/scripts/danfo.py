import sys; sys.path.insert(0, '/workspace/blender-assets/scripts')
from nlr_lib import *

def build(az=0):
    reset(); lighting(sun_rot=(radians(40), 0, radians(az - 22)), sun_strength=2.6, sky_strength=0.5)
    yellow = weathered_paint('danfo_paint', '#f2b705', z_rust=0.6, grime=0.3)
    black = mat('danfo_black', '#0d0d0e', rough=0.35, coat=0.08)
    steel = mat('steel', '#4d5054', rough=0.42, metal=0.85, bump=(30, 0.25, 8))
    gl = glass(); frame = mat('frame', '#0e0e0e', 0.5)
    rubber = tyre(); rim = mat('rim', '#8b8d90', 0.35, 0.9)
    red = mat('tail', '#d10f0f', 0.15, emit='#ff1010', emit_str=1.4)
    amber = mat('amber', '#ff9a1a', 0.15, emit='#ff8a00', emit_str=0.6)
    white = mat('plate', '#e9e6dc', 0.5)
    chrome = mat('chrome', '#d6d6d6', 0.18, 1.0)
    cloth = mat('cloth', '#2a6b9a', 0.95, bump=(260, 0.5, 2)); cloth2 = mat('cloth2', '#a63a2c', 0.95, bump=(260, 0.5, 2)); rope = mat('rope', '#c8b48a', 0.9)
    W, L, H = 1.92, 4.7, 2.28
    z0 = 0.42
    # body shell (lower rounded box)
    body = box('body', (0, 0, z0 + H / 2), (W, L, H), yellow, bevel=0.16, seg=6)
    # tapered nose: slightly lower front hood
    hood = box('hood', (0, L / 2 - 0.35, z0 + 0.8), (W * 0.98, 1.1, 1.3), yellow, bevel=0.14, seg=5)
    # black stripe band (rear + sides)
    band = box('band', (0, -0.15, z0 + 0.95), (W + 0.012, L - 0.9, 0.32), black, bevel=0.03, seg=2)
    band2 = box('band_rear', (0, -L / 2 + 0.01, z0 + 0.95), (W - 0.1, 0.03, 0.30), black, bevel=0.01)
    # roof panel slightly overhanging and rounded
    roof = box('roof', (0, -0.15, z0 + H + 0.01), (W * 0.99, L - 0.95, 0.09), yellow, bevel=0.04, seg=3)
    # windows: sides (4 panes) and rear
    for sx in (-1, 1):
        for i in range(4):
            y = -1.45 + i * 0.95
            box(f'win{sx}{i}', (sx * (W / 2 + 0.003), y, z0 + 1.5), (0.03, 0.82, 0.7), gl, bevel=0.012)
            box(f'winf{sx}{i}', (sx * (W / 2 + 0.001), y, z0 + 1.5), (0.026, 0.88, 0.76), frame, bevel=0.012)
        # door seam + handle
        box(f'seam{sx}', (sx * (W / 2 + 0.004), 0.4, z0 + 0.75), (0.012, 0.012, 1.55), frame)
        box(f'handle{sx}', (sx * (W / 2 + 0.02), 0.3, z0 + 0.8), (0.03, 0.18, 0.035), chrome, bevel=0.01)
    # windscreen
    box('windscreen', (0, L / 2 - 0.82, z0 + 1.52), (W - 0.28, 0.03, 0.78), gl, bevel=0.02)
    # rear window + frame + wiper
    box('rearwinf', (0, -L / 2 - 0.004, z0 + 1.55), (1.42, 0.03, 0.78), frame, bevel=0.025)
    box('rearwin', (0, -L / 2 - 0.02, z0 + 1.55), (1.32, 0.03, 0.68), gl, bevel=0.015)
    tube('wiper', (-0.35, -L / 2 - 0.05, z0 + 1.36), (0.25, -L / 2 - 0.05, z0 + 1.62), 0.008, frame)
    # rear door seams (twin doors) and handles
    box('rseam', (0, -L / 2 - 0.006, z0 + 0.62), (0.014, 0.014, 0.95), frame)
    box('rseam_top', (0, -L / 2 - 0.006, z0 + 0.14), (W - 0.2, 0.014, 0.014), frame)
    box('rhandle', (0.12, -L / 2 - 0.03, z0 + 0.58), (0.05, 0.04, 0.2), chrome, bevel=0.012)
    # slogan on stripe
    text('slogan', "GOD'S TIME IS THE BEST", (0, -L / 2 - 0.03, z0 + 0.95), 0.2, mat('letters', '#f4f1e6', 0.6), rot=(pi / 2, 0, 0), extrude=0.008)
    text('route', "BOLADE - OSHODI", (0, -L / 2 - 0.02, z0 + 1.95), 0.12, mat('black_txt', '#161616', 0.6), rot=(pi / 2, 0, 0), extrude=0.005)
    # bumper
    box('bumper', (0, -L / 2 - 0.1, z0 + 0.07), (W + 0.08, 0.2, 0.2), steel, bevel=0.05, seg=3)
    box('bumper_f', (0, L / 2 + 0.1, z0 + 0.07), (W + 0.08, 0.2, 0.2), steel, bevel=0.05, seg=3)
    # plate
    box('plate', (0, -L / 2 - 0.1, z0 + 0.36), (0.52, 0.02, 0.12), white, bevel=0.01)
    text('plate_t', "LND 247 XY", (0, -L / 2 - 0.115, z0 + 0.36), 0.09, mat('plate_ink', '#142a5e', 0.6), rot=(pi / 2, 0, 0), extrude=0.003, font=FONT_DISPLAY)
    # tail lights, indicators
    for sx in (-1, 1):
        box(f'tail{sx}', (sx * 0.78, -L / 2 - 0.015, z0 + 0.42), (0.17, 0.05, 0.38), red, bevel=0.03)
        box(f'ind{sx}', (sx * 0.78, -L / 2 - 0.015, z0 + 0.14), (0.14, 0.04, 0.09), amber, bevel=0.02)
        box(f'headl{sx}', (sx * 0.65, L / 2 + 0.02, z0 + 0.5), (0.28, 0.06, 0.2), white, bevel=0.04)
        # mirrors
        tube(f'mirarm{sx}', (sx * (W / 2), L / 2 - 0.9, z0 + 1.1), (sx * (W / 2 + 0.28), L / 2 - 0.85, z0 + 1.4), 0.014, frame)
        box(f'mir{sx}', (sx * (W / 2 + 0.3), L / 2 - 0.85, z0 + 1.42), (0.08, 0.04, 0.2), frame, bevel=0.02)
    # wheels (rear camera sees rear pair)
    for sx in (-1, 1):
        for y in (-1.45, 1.45):
            x = sx * (W / 2 - 0.06)
            t = cyl(f'tyre{sx}{y}', (x, y, 0.38), 0.38, 0.26, rubber, axis='X', bevel=0.04, seg=3)
            cyl(f'rim{sx}{y}', (x + sx * 0.04, y, 0.38), 0.24, 0.24, rim, axis='X', verts=24)
            cyl(f'hub{sx}{y}', (x + sx * 0.17, y, 0.38), 0.07, 0.04, chrome, axis='X', verts=16)
            # wheel arch (dark disc behind the tyre top)
            cyl(f'arch{sx}{y}', (sx * (W / 2 - 0.2), y, 0.48), 0.5, 0.12, frame, axis='X', verts=32)
    # undercarriage
    box('under', (0, 0, z0 + 0.02), (W - 0.3, L - 0.3, 0.14), frame)
    # exhaust
    cyl('exhaust', (0.7, -L / 2 - 0.12, z0 - 0.03), 0.04, 0.4, steel, axis='Y', verts=16)
    # roof rack: rails + crossbars + luggage
    rz = z0 + H + 0.1
    for sx in (-1, 1):
        tube(f'rack_r{sx}', (sx * 0.85, -L / 2 + 0.55, rz + 0.18), (sx * 0.85, L / 2 - 1.1, rz + 0.18), 0.018, steel)
        for y in (-1.7, -0.6, 0.5, 1.4):
            tube(f'rack_p{sx}{y}', (sx * 0.85, y, rz), (sx * 0.85, y, rz + 0.18), 0.015, steel)
    for y in (-1.7, -1.0, -0.3, 0.4, 1.1, 1.4):
        tube(f'rack_c{y}', (-0.85, y, rz + 0.18), (0.85, y, rz + 0.18), 0.015, steel)
    # luggage: mattress roll, sacks, boxes strapped
    box('bag1', (-0.3, -1.1, rz + 0.5), (0.95, 0.8, 0.55), cloth, bevel=0.07, seg=4)
    box('bag2', (0.4, -0.7, rz + 0.44), (0.8, 0.9, 0.42), cloth2, bevel=0.06, seg=4)
    box('bag3', (-0.15, 0.3, rz + 0.36), (0.9, 0.7, 0.36), mat('cardboard', '#a07a4a', 0.95), bevel=0.04)
    cyl('roll', (0.0, -1.55, rz + 0.5), 0.2, 1.3, mat('mattress', '#d9c27a', 0.95), axis='X', verts=24)
    for y in (-1.2, -0.4):
        tube(f'rope{y}', (-0.5, y, rz + 0.78), (0.6, y, rz + 0.68), 0.008, rope)
    # roof vent / destination lamp
    box('roofsign', (0, L / 2 - 1.2, z0 + H + 0.12), (0.7, 0.14, 0.14), white, bevel=0.03)
    return body

if __name__ == '__main__' and GLB:
    build(0); export_glb('danfo')
elif __name__ == '__main__':
    for tag, az, el, w, ras in (('rear', 0, 11, 512, 1.0), ('side', 90, 6, 768, 1.0)):
        build(az); objs = visible_objs()
        camera_for(objs, az, el, fov_lens=85, margin=1.12, res=(1100, 1100) if tag == 'rear' else (1500, 1100))
        # side view lights: rotate sun to keep light from camera-left/above
        tmp = RENDERS + f'/_danfo_{tag}.png'
        render(tmp, 1100 if tag == 'rear' else 1500, 1100, samples=int(args()[0]) if args() else 48)
        print(autocrop(tmp, pad=8, out=RENDERS + f'/danfo_{tag}.png', width=w))
        os.remove(tmp)
