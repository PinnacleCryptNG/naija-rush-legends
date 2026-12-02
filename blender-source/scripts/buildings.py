import sys; sys.path.insert(0, '/workspace/blender-assets/scripts')
from nlr_lib import *

def common():
    return dict(
        dark=mat('dark', '#1a1b1d', 0.35, 0.3), glass=glass('glass'),
        steel=mat('steel', '#5b5f64', 0.45, 0.8, bump=(30, 0.2, 6)),
        white=mat('white', '#e9e6dc', 0.5), black=mat('black', '#101012', 0.5),
        concrete=stucco('concrete', '#8f8b82', '#403b33', 0.6, rough=0.95),
        tank=mat('tank', '#15161a', 0.35, 0.0, coat=0.3),
    )

def window(c, x, z, w, h, wall_y, frame, y_off=0.0, bars=True, louvre=True):
    box(f'winf_{x:.1f}_{z:.1f}', (x, wall_y - 0.04 + y_off, z), (w + 0.22, 0.1, h + 0.22), frame, bevel=0.02)
    box(f'wing_{x:.1f}_{z:.1f}', (x, wall_y - 0.095 + y_off, z), (w, 0.03, h), c['dark'])
    if louvre:
        n = max(3, int(h / 0.16))
        for i in range(n):
            zz = z - h / 2 + (i + 0.5) * h / n
            box(f'lou_{x:.1f}_{z:.1f}_{i}', (x, wall_y - 0.12 + y_off, zz), (w - 0.04, 0.05, 0.06), c['glass'], rot=(radians(-25), 0, 0), smooth=False)
    if bars:
        for i in range(1, 5):
            tube(f'bar_{x:.1f}_{z:.1f}_{i}', (x - w / 2 + i * w / 5, wall_y - 0.16 + y_off, z - h / 2), (x - w / 2 + i * w / 5, wall_y - 0.16 + y_off, z + h / 2), 0.012, c['black'])
        for k in (0.33, 0.66):
            tube(f'barh_{x:.1f}_{z:.1f}_{k}', (x - w / 2, wall_y - 0.16 + y_off, z - h / 2 + k * h), (x + w / 2, wall_y - 0.16 + y_off, z - h / 2 + k * h), 0.012, c['black'])
    box(f'sill_{x:.1f}_{z:.1f}', (x, wall_y - 0.12 + y_off, z - h / 2 - 0.14), (w + 0.35, 0.22, 0.07), c['concrete'], bevel=0.015)

def ac_unit(c, x, z, wall_y):
    box(f'ac_{x:.1f}_{z:.1f}', (x, wall_y - 0.3, z), (0.8, 0.38, 0.55), mat('ac', '#d9d8d2', 0.5), bevel=0.05)
    box(f'acg_{x:.1f}_{z:.1f}', (x, wall_y - 0.5, z - 0.05), (0.6, 0.02, 0.3), c['dark'])
    tube(f'acp_{x:.1f}_{z:.1f}', (x + 0.3, wall_y - 0.15, z - 0.25), (x + 0.3, wall_y - 0.05, z - 1.2), 0.025, c['white'])

def lights_ground():
    pass

# ----------------------------------------------------------------- 1. shopfront
def shop():
    c = common()
    wall = stucco('shop_wall', '#e6c36a', '#5b4a2a', 0.5)
    trim = mat('shop_trim', '#b3261e', 0.5)
    green = mat('shop_green', '#1e7a3c', 0.5)
    W, D, H = 7.4, 6.0, 7.2
    box('body', (0, D / 2, H / 2), (W, D, H), wall, bevel=0.03)
    box('parapet', (0, 0.05, H + 0.2), (W + 0.3, 0.45, 0.5), c['concrete'], bevel=0.03)
    box('plinth', (0, -0.1, 0.18), (W + 0.1, 0.4, 0.36), c['concrete'], bevel=0.02)
    # first-floor slab ledge
    box('ledge', (0, -0.15, 3.65), (W + 0.3, 0.5, 0.22), c['concrete'], bevel=0.03)
    # ground floor opening: roller shutter half open
    box('shop_open', (0, -0.04, 1.75), (5.2, 0.1, 2.5), c['dark'])
    box('interior', (0, -0.1, 1.3), (4.6, 0.04, 1.5), mat('goods_bg', '#3a2a1c', 0.8))
    # shelves w/ goods
    cols = ['#d63a2a', '#2a7ad6', '#f2b705', '#2aa84a', '#ffffff', '#e87c1e']
    for r in range(3):
        for i in range(11):
            box(f'good{r}_{i}', (-2.1 + i * 0.42, -0.14, 0.7 + r * 0.55), (0.28, 0.12, 0.34 + (i % 3) * 0.04), mat(f'goodm{r}{i}', cols[(i + r * 2) % 6], 0.6), bevel=0.02, smooth=False)
        box(f'shelf{r}', (0, -0.15, 0.5 + r * 0.55), (4.6, 0.2, 0.04), c['steel'])
    # rolled shutter (top 1/3), corrugated horizontal ribs
    box('shutter_box', (0, -0.15, 3.1), (5.4, 0.3, 0.45), c['steel'], bevel=0.03)
    for i in range(7):
        box(f'rib{i}', (0, -0.2, 2.85 - i * 0.07), (5.2, 0.06, 0.06), c['steel'], bevel=0.015, smooth=False)
    # columns beside opening
    for sx in (-1, 1):
        box(f'col{sx}', (sx * 3.05, -0.15, 1.85), (0.5, 0.35, 3.4), c['concrete'], bevel=0.03)
    # painted bottom band
    box('band', (0, -0.05, 0.55), (W + 0.01, 0.06, 0.5), green, bevel=0.01) if False else None
    # signboard
    box('signboard', (0, -0.35, 4.45), (6.2, 0.18, 1.0), trim, bevel=0.03)
    box('signframe', (0, -0.3, 4.45), (6.4, 0.12, 1.2), c['white'], bevel=0.02)
    text('sign_text', 'TOLU & SONS PROVISIONS', (0, -0.46, 4.5), 0.42, mat('sign_white', '#fff6e0', 0.5), extrude=0.03)
    text('sign_sub', 'GROCERIES - DRINKS - RECHARGE CARDS', (0, -0.46, 4.1), 0.17, mat('sign_yel', '#ffd34d', 0.5), extrude=0.02)
    # upper windows + AC
    for x in (-2.2, 2.2):
        window(c, x, 5.5, 1.3, 1.4, 0.0, c['white'])
    window(c, 0, 5.5, 1.1, 1.4, 0.0, c['white'], louvre=True)
    ac_unit(c, 1.25, 6.75, 0.0)
    # roof: water tank on stand, antenna
    for sx in (-1, 1):
        for sy in (1.5, 3.0):
            tube(f'tankleg{sx}{sy}', (sx * 0.9, sy, H + 0.3), (sx * 0.9, sy, H + 1.3), 0.06, c['steel'])
    box('tankstand', (0, 2.25, H + 1.3), (2.2, 2.2, 0.08), c['steel'])
    cyl('tank', (0, 2.25, H + 2.15), 0.85, 1.6, c['tank'], verts=28, bevel=0.05, seg=2)
    cyl('tanklid', (0, 2.25, H + 3.0), 0.35, 0.1, c['tank'], verts=16)
    tube('antenna', (2.8, 3, H + 0.3), (2.8, 3, H + 3.2), 0.025, c['steel'])
    tube('antenna2', (2.4, 3, H + 2.6), (3.2, 3, H + 2.6), 0.02, c['steel'])
    # wiring box + painted side stripe
    box('meter', (-3.0, -0.18, 2.6), (0.35, 0.12, 0.5), mat('meter', '#c9c4b5', 0.5), bevel=0.02)
    # step
    box('step', (0, -0.55, 0.08), (5.6, 0.7, 0.16), c['concrete'], bevel=0.02)
    return W

# ----------------------------------------------------------------- 2. kiosk
def kiosk():
    c = common()
    blue = weathered_paint('kiosk_blue', '#2b6cb0', rust_hex='#6b3a18', z_rust=0.4, grime=0.35)
    wood = mat('plank', '#8a6a44', 0.85, bump=(60, 0.5, 6))
    zinc = weathered_paint('zinc', '#8f9499', rust_hex='#8a4318', z_rust=1.0, grime=0.2, dent=False)
    W, D, H = 3.4, 2.8, 2.5
    box('kiosk_body', (0, D / 2, H / 2), (W, D, H), blue, bevel=0.03)
    # plank lines (vertical battens)
    for i in range(1, 14):
        box(f'batten{i}', (-W / 2 + i * W / 14, -0.01, H / 2 - 0.1), (0.035, 0.03, H - 0.3), mat('batten', '#1f4f85', 0.7), smooth=False)
    # serving window open, awning flap propped up
    box('win_dark', (0.2, -0.02, 1.4), (1.9, 0.05, 1.0), c['dark'])
    box('counter', (0.2, -0.35, 0.95), (2.2, 0.7, 0.1), wood, bevel=0.02)
    box('flap', (0.2, -0.65, 2.15), (2.2, 0.06, 0.8), mat('flap_blue', '#2563a6', 0.6), rot=(radians(-62), 0, 0), bevel=0.01)
    tube('stick_l', (-0.85, -1.0, 1.6), (-0.85, -0.7, 2.4), 0.02, wood); tube('stick_r', (1.25, -1.0, 1.6), (1.25, -0.7, 2.4), 0.02, wood)
    # goods on counter and shelves
    cols = ['#d63a2a', '#f2b705', '#2aa84a', '#ffffff', '#e87c1e', '#3aa3e0']
    for i in range(9):
        box(f'g{i}', (-0.7 + i * 0.2, -0.4, 1.14 + (i % 2) * 0.05), (0.14, 0.14, 0.22 + (i % 3) * 0.06), mat(f'gm{i}', cols[i % 6], 0.5), bevel=0.02, smooth=False)
    for i in range(6):
        cyl(f'bottle{i}', (-0.5 + i * 0.3, -0.12, 1.35), 0.035, 0.3, mat('pet', '#a9d6e8', 0.15), verts=10)
    # corrugated roof, sloped, overhanging
    r = corrugated('roof', (0, D / 2 - 0.1, H + 0.5), W + 0.9, D + 1.5, zinc, pitch=0.16, amp=0.03, rot=(radians(9), 0, 0))
    box('fascia', (0, -0.9, H + 0.1), (W + 0.9, 0.05, 0.12), mat('fascia', '#6b4a2a', 0.8))
    # sign board on top / front
    box('signboard', (-0.55, -0.1, 2.05), (1.3, 0.05, 0.4), mat('sign_white', '#f5f1e4', 0.5), bevel=0.01) if False else None
    box('signboard', (0, -0.45, 3.55), (3.2, 0.06, 0.55), mat('sign_red', '#c0261c', 0.5), bevel=0.01)
    for sx in (-1.4, 1.4): tube(f'signpost{sx}', (sx, -0.45, 2.9), (sx, -0.45, 3.3), 0.03, c['steel'])
    text('sign_text', 'PURE WATER - RECHARGE CARD - POS', (0, -0.5, 3.55), 0.22, mat('sign_wh', '#fffbe9', 0.5), extrude=0.015)
    text('sign_text2', 'ICE COLD', (-1.15, -0.03, 0.55), 0.3, mat('sign_wh2', '#fff', 0.5), extrude=0.015) if False else None
    text('paint_text', 'IJEBU DE GREAT', (-0.0, -0.03, 0.55), 0.17, mat('paint_wh', '#f6f2e4', 0.6), extrude=0.008)
    # door on the right side + padlock
    box('door', (1.35, -0.04, 0.95), (0.45, 0.04, 1.8), mat('door', '#1b4f87', 0.5), bevel=0.01) if False else None
    # bench + stools
    box('bench', (-1.1, -0.75, 0.38), (1.1, 0.35, 0.06), wood, bevel=0.01)
    for sx in (-1.55, -0.65):
        tube(f'bl{sx}', (sx, -0.82, 0.05), (sx, -0.82, 0.36), 0.03, wood); tube(f'bl2{sx}', (sx, -0.68, 0.05), (sx, -0.68, 0.36), 0.03, wood)
    # crates of drinks
    for i in range(3):
        box(f'crate{i}', (1.55 + (i % 2) * 0.1, -0.55 - i * 0.02, 0.17 + i * 0.3), (0.5, 0.35, 0.3), mat('crate', '#c0392b', 0.7, bump=(50, 0.4, 3)), bevel=0.02)
        for j in range(4):
            cyl(f'cb{i}{j}', (1.4 + j * 0.1 + (i % 2) * 0.1, -0.55, 0.38 + i * 0.3), 0.035, 0.18, mat('glassb', '#2a5a2a', 0.2), verts=8)
    # umbrella
    tube('umb_pole', (2.55, -0.9, 0.0), (2.55, -0.9, 2.2), 0.03, c['steel'])
    umb = bpy.ops.mesh.primitive_cone_add(vertices=8, radius1=0.95, radius2=0.04, depth=0.4, location=(2.55, -0.9, 2.35))
    u = bpy.context.active_object; u.name = 'umbrella'; assign(u, mat('umb', '#2e8b57', 0.7)); bpy.ops.object.shade_smooth()
    for i in range(8):
        pass
    # concrete slab
    box('slab', (0.3, -0.6, 0.03), (5.0, 2.4, 0.06), c['concrete'], bevel=0.01)
    return W

# ----------------------------------------------------------------- 3. apartment
def apartment():
    c = common()
    wall = stucco('apt_wall', '#d9a38a', '#3a2a22', 0.8, scale=2.0)
    wall2 = stucco('apt_wall2', '#c89a80', '#3a2a22', 0.7, scale=2.0)
    W, D, H = 10.0, 7.0, 13.0
    floors = 4; fh = 3.1
    box('body', (0, D / 2, H / 2), (W, D, H), wall, bevel=0.03)
    box('plinth', (0, -0.1, 0.22), (W + 0.1, 0.4, 0.45), c['concrete'], bevel=0.02)
    box('parapet', (0, 0.05, H + 0.25), (W + 0.3, 0.45, 0.55), c['concrete'], bevel=0.03)
    # ground floor arcade of shops/entrance
    box('arcade_dark', (0, -0.03, 1.6), (W - 1.4, 0.06, 2.6), c['dark'])
    for i in range(5):
        x = -W / 2 + 0.7 + i * (W - 1.4) / 4
        box(f'pillar{i}', (x, -0.2, 1.7), (0.5, 0.45, 3.2), c['concrete'], bevel=0.03)
    box('beam_g', (0, -0.2, 3.35), (W, 0.55, 0.3), c['concrete'], bevel=0.03)
    # ground-floor shutters (colourful)
    scol = ['#2a5da8', '#c0392b', '#1f8a4c', '#e5a000']
    for i in range(4):
        x = -W / 2 + 1.7 + i * (W - 1.4) / 4 * 0.98 - 0.15
        box(f'gshut{i}', (x, -0.12, 1.1), (1.6, 0.08, 1.9), mat(f'gs{i}', scol[i], 0.5), bevel=0.02)
        for k in range(8):
            box(f'gsr{i}{k}', (x, -0.17, 0.3 + k * 0.23), (1.55, 0.03, 0.03), c['steel'], smooth=False)
    # upper floors: balcony slabs + railings, windows, doors
    for f in range(1, floors):
        z0 = 3.5 + (f - 1) * fh + 0.2
        box(f'balc{f}', (0, -0.65, z0), (W + 0.2, 1.3, 0.16), c['concrete'], bevel=0.03)
        # railing
        tube(f'rail_t{f}', (-W / 2 - 0.05, -1.25, z0 + 1.05), (W / 2 + 0.05, -1.25, z0 + 1.05), 0.03, c['steel'])
        for i in range(25):
            x = -W / 2 + i * W / 24
            tube(f'rail{f}_{i}', (x, -1.25, z0 + 0.08), (x, -1.25, z0 + 1.05), 0.013, c['steel'])
        box(f'rail_side{f}a', (-W / 2 - 0.05, -0.65, z0 + 0.55), (0.03, 1.2, 0.95), mat('rails', '#2f3237', 0.5, 0.6), smooth=False) if False else None
        for x in (-3.4, -1.15, 1.15, 3.4):
            window(c, x, z0 + 1.35, 1.2, 1.3, 0.0, c['white'], bars=False, y_off=0.0)
        # door to balcony
        box(f'bdoor{f}', (0, -0.04, z0 + 1.2), (0.9, 0.06, 2.1), mat('bdoor', '#5a3b22', 0.7), bevel=0.01) if False else None
        # laundry
        lc = ['#e0c63a', '#d63a3a', '#2a73c6', '#f3f3f3', '#32a852']
        if f != 2:
            tube(f'line{f}', (-3.8, -1.2, z0 + 1.9), (-0.5, -1.2, z0 + 1.9), 0.006, c['black'])
            for i in range(5):
                box(f'cloth{f}_{i}', (-3.6 + i * 0.62, -1.2, z0 + 1.6), (0.38, 0.02, 0.55 - (i % 2) * 0.12), mat(f'cl{f}{i}', lc[(i + f) % 5], 0.9), smooth=False)
    ac_unit(c, 4.2, 9.0, 0.0); ac_unit(c, -4.2, 12.0, 0.0)
    # roof: two black tanks, stair-head, dish
    for i, x in enumerate((-2.5, 0.8)):
        for sx in (-0.9, 0.9):
            tube(f'tleg{i}{sx}', (x + sx, 2.0, H + 0.4), (x + sx, 2.0, H + 1.2), 0.07, c['steel'])
        box(f'tstand{i}', (x, 2.0, H + 1.2), (2.3, 2.3, 0.1), c['steel'])
        cyl(f'tank{i}', (x, 2.0, H + 2.15), 0.95, 1.8, c['tank'], verts=28, bevel=0.06, seg=2)
        cyl(f'tankcap{i}', (x, 2.0, H + 3.1), 0.35, 0.12, c['tank'], verts=16)
    box('stairhead', (3.6, 3.5, H + 1.2), (2.2, 2.8, 2.0), wall2, bevel=0.03)
    box('stairdoor', (3.6, 2.08, H + 0.95), (0.8, 0.05, 1.6), c['dark'])
    sph = sphere('dish', (-4.2, 1.0, H + 1.4), (0.5, 0.15, 0.5), mat('dish', '#d8d8d8', 0.4, 0.5))
    sph.rotation_euler = (radians(70), 0, 0)
    tube('dish_pole', (-4.2, 1.1, H + 0.3), (-4.2, 1.1, H + 1.4), 0.03, c['steel'])
    # name plate
    text('building_name', 'OLUWASEUN COURT', (0, -0.5, 3.65), 0.3, mat('name_white', '#f6f0e0', 0.5), extrude=0.02)
    # pipes + drain stack
    tube('drain', (-W / 2 + 0.2, -0.1, 0.4), (-W / 2 + 0.2, -0.1, H), 0.07, mat('pvc', '#d9d6cc', 0.5))
    return W

BUILDS = {'shopfront': shop, 'kiosk': kiosk, 'apartment': apartment}
CAM = {'shopfront': (3, 50, 1024), 'kiosk': (3, 50, 768), 'apartment': (3, 50, 768)}

if __name__ == '__main__':
    which = [a for a in args() if a in BUILDS] or list(BUILDS)
    spp = int([a for a in args() if a.isdigit()][0]) if [a for a in args() if a.isdigit()] else 48
    for nm in which:
        reset(); lighting(sun_rot=(radians(44), 0, radians(-22)), sun_strength=2.6, sky_strength=0.55, plane_size=60)
        BUILDS[nm]()
        if GLB:
            export_glb('building_' + nm); continue
        objs = visible_objs()
        el, lens, w = CAM[nm]
        camera_for(objs, 0, el, fov_lens=lens, margin=1.12, res=(1300, 1300))
        tmp = RENDERS + f'/_b_{nm}.png'
        render(tmp, 1300, 1300, samples=spp, tonemap_exposure=-0.3)
        autocrop(tmp, pad=8, out=RENDERS + f'/building_{nm}_front.png', width=w); os.remove(tmp)
