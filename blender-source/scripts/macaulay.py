"""Herbert Macaulay: rigged, animated, game-ready GLB (Run/Jump/Slide/Idle). Faces +Y (Blender) = -Z in glTF.
Built from the written brief (cream three-piece suit, red bow tie, white swept hair + moustache, brown shoes, rolled cuffs)."""
import sys; sys.path.insert(0, '/workspace/blender-assets/scripts')
import os
os.environ['NLR_GLB'] = '0'
from nlr_lib import *
from math import sin, cos

def ppbr(): pass

# ---- materials (simple PBR, glossy chunky look)
def materials():
    M = {}
    M['cream'] = mat('suit_cream', '#d6c28f', 0.42, coat=0.3)
    M['cream2'] = mat('waistcoat', '#e6d9b4', 0.4, coat=0.25)
    M['lapel'] = mat('lapel_cream', '#c4b17f', 0.45, coat=0.2)
    M['shirt'] = mat('shirt_white', '#e8e6df', 0.5)
    M['red'] = mat('bowtie_red', '#c1121f', 0.25, coat=0.6)
    M['skin'] = mat('skin', '#7b4a2d', 0.48, spec=0.5)
    M['skin2'] = mat('skin_dark', '#5a331d', 0.5)
    M['hair'] = mat('hair_white', '#e4e4df', 0.55)
    M['shoe'] = mat('shoe_brown', '#5a3216', 0.28, coat=0.6)
    M['sole'] = mat('sole', '#2a1a10', 0.6)
    M['eye'] = mat('eye_white', '#f7f7f2', 0.2)
    M['pupil'] = mat('pupil', '#140c08', 0.15, coat=1.0)
    M['gold'] = mat('gold', '#d4a62a', 0.25, 1.0)
    M['button'] = mat('button_brown', '#4a2a14', 0.35, coat=0.5)
    M['mouth'] = mat('mouth', '#3a1710', 0.6)
    return M

PARTS = []
def P(o, bone):
    PARTS.append((o, bone))
    return o

def lim(o, bone, mats=None):
    return P(o, bone)

def build_mesh():
    M = materials()
    # --- feet / shoes (rolled cuffs above)
    for sx, n in ((-1, 'L'), (1, 'R')):
        x = sx * 0.11
        P(box(f'shoe_{n}', (x, 0.07, 0.065), (0.15, 0.33, 0.13), M['shoe'], bevel=0.05, seg=3), f'foot.{n}')
        P(box(f'toe_{n}', (x, 0.19, 0.06), (0.14, 0.14, 0.11), M['shoe'], bevel=0.05, seg=3), f'foot.{n}')
        P(box(f'sole_{n}', (x, 0.075, 0.012), (0.155, 0.34, 0.025), M['sole'], bevel=0.01), f'foot.{n}')
        # trouser shin + rolled cuff (a fatter ring)
        P(cyl(f'shin_{n}', (x, 0.0, 0.31), 0.085, 0.42, M['cream'], verts=14), f'shin.{n}')
        P(cyl(f'cuff_{n}', (x, 0.0, 0.17), 0.105, 0.075, M['cream2'], verts=14, bevel=0.015, seg=2), f'shin.{n}')
        P(cyl(f'cuff_in_{n}', (x, 0.0, 0.2), 0.095, 0.02, M['lapel'], verts=14), f'shin.{n}')
        P(sphere(f'knee_{n}', (x, 0.0, 0.5), (0.1, 0.1, 0.1), M['cream'], seg=12), f'shin.{n}')
        P(cyl(f'thigh_{n}', (x, 0.0, 0.72), 0.105, 0.46, M['cream'], verts=14), f'thigh.{n}')
    # --- hips / jacket
    P(box('pelvis', (0, 0, 0.93), (0.36, 0.25, 0.2), M['cream'], bevel=0.07, seg=3), 'hips')
    P(box('jacket_skirt', (0, 0, 0.98), (0.44, 0.27, 0.22), M['cream'], bevel=0.06, seg=3), 'hips')
    P(box('jacket_waist', (0, 0, 1.12), (0.42, 0.25, 0.26), M['cream'], bevel=0.07, seg=3), 'spine')
    P(box('jacket_chest', (0, 0, 1.3), (0.5, 0.28, 0.3), M['cream'], bevel=0.1, seg=4), 'chest')
    P(sphere('shoulder_L', (-0.26, 0, 1.4), (0.1, 0.1, 0.1), M['cream'], seg=12), 'chest')
    P(sphere('shoulder_R', (0.26, 0, 1.4), (0.1, 0.1, 0.1), M['cream'], seg=12), 'chest')
    # waistcoat + shirt in the V of the jacket
    P(box('waistcoat', (0, 0.128, 1.12), (0.2, 0.03, 0.4), M['cream2'], bevel=0.012), 'spine')
    P(box('shirt_v', (0, 0.142, 1.34), (0.13, 0.02, 0.17), M['shirt'], bevel=0.01), 'chest')
    for sx, n in ((-1, 'L'), (1, 'R')):
        P(box(f'lapel_{n}', (sx * 0.085, 0.146, 1.25), (0.075, 0.03, 0.34), M['lapel'], bevel=0.012, rot=(0, radians(sx * 10), 0)), 'chest')
        P(box(f'jacket_front_{n}', (sx * 0.16, 0.14, 1.1), (0.14, 0.02, 0.5), M['cream'], bevel=0.008), 'spine')
    for i, z in enumerate((1.18, 1.06, 0.94)):
        P(sphere(f'button{i}', (0, 0.15, z), (0.02, 0.014, 0.02), M['button'], seg=8), 'spine')
    P(box('pocket_sq', (-0.15, 0.147, 1.3), (0.06, 0.012, 0.045), M['shirt'], bevel=0.005, rot=(0, radians(-10), 0)), 'chest')
    # watch chain
    P(tube('chain', (-0.07, 0.15, 1.09), (0.09, 0.15, 1.07), 0.006, M['gold'], verts=6), 'spine')
    # --- neck, collar, bow tie
    P(cyl('neck', (0, 0, 1.5), 0.075, 0.12, M['skin'], verts=12), 'neck')
    P(cyl('collar', (0, 0, 1.46), 0.105, 0.07, M['shirt'], verts=14), 'neck')
    P(sphere('bow_knot', (0, 0.1, 1.435), (0.028, 0.025, 0.028), M['red'], seg=8), 'neck')
    for sx in (-1, 1):
        P(box(f'bow_wing_{sx}', (sx * 0.055, 0.1, 1.435), (0.085, 0.022, 0.06), M['red'], bevel=0.01, rot=(0, radians(-sx * 8), radians(sx * 8))), 'neck')
    # --- arms
    for sx, n in ((-1, 'L'), (1, 'R')):
        P(cyl(f'uarm_{n}', (sx * 0.32, 0, 1.27), 0.07, 0.3, M['cream'], verts=12, rot=(0, radians(sx * -10), 0)), f'upper_arm.{n}')
        P(sphere(f'elbow_{n}', (sx * 0.34, 0, 1.13), (0.075, 0.075, 0.075), M['cream'], seg=12), f'upper_arm.{n}')
        P(cyl(f'farm_{n}', (sx * 0.33, 0, 1.01), 0.063, 0.24, M['cream'], verts=12), f'lower_arm.{n}')
        P(cyl(f'cufflink_{n}', (sx * 0.32, 0, 0.9), 0.07, 0.04, M['shirt'], verts=12), f'lower_arm.{n}')
        P(sphere(f'hand_{n}', (sx * 0.32, 0.01, 0.84), (0.065, 0.055, 0.08), M['skin'], seg=12), f'hand.{n}')
    # --- head
    P(sphere('head', (0, 0, 1.68), (0.19, 0.2, 0.215), M['skin'], seg=18), 'head')
    P(sphere('jaw', (0, 0.03, 1.6), (0.16, 0.16, 0.14), M['skin'], seg=14), 'head')
    for sx in (-1, 1):
        P(sphere(f'ear_{sx}', (sx * 0.19, -0.01, 1.68), (0.03, 0.04, 0.055), M['skin2'], seg=8), 'head')
        P(sphere(f'eye_{sx}', (sx * 0.075, 0.17, 1.72), (0.038, 0.025, 0.038), M['eye'], seg=10), 'head')
        P(sphere(f'pupil_{sx}', (sx * 0.075, 0.19, 1.72), (0.02, 0.012, 0.02), M['pupil'], seg=8), 'head')
        P(box(f'brow_{sx}', (sx * 0.08, 0.185, 1.775), (0.1, 0.03, 0.025), M['hair'], bevel=0.01, rot=(0, radians(sx * -8), 0)), 'head')
        P(sphere(f'mous_{sx}', (sx * 0.05, 0.195, 1.615), (0.065, 0.032, 0.03), M['hair'], seg=10), 'head')
        P(sphere(f'mous_curl_{sx}', (sx * 0.1, 0.18, 1.625), (0.03, 0.025, 0.026), M['hair'], seg=8), 'head')
        P(sphere(f'sideburn_{sx}', (sx * 0.17, 0.05, 1.68), (0.03, 0.05, 0.08), M['hair'], seg=8), 'head')
    P(sphere('nose', (0, 0.2, 1.665), (0.04, 0.045, 0.042), M['skin'], seg=10), 'head')
    P(box('mouth', (0, 0.19, 1.575), (0.07, 0.02, 0.012), M['mouth'], bevel=0.004), 'head')
    # hair: swept white mass back + upward tuft
    P(sphere('hair_back', (0, -0.04, 1.77), (0.2, 0.21, 0.17), M['hair'], seg=16), 'head')
    P(sphere('hair_swoop', (-0.03, 0.08, 1.84), (0.15, 0.1, 0.07), M['hair'], seg=12), 'head')
    P(sphere('hair_swoop2', (0.07, 0.05, 1.86), (0.09, 0.09, 0.07), M['hair'], seg=10), 'head')
    return M

# ---------------------------------------------------------------- rig
BONES = [
    # name, head, tail, parent
    ('root', (0, 0, 0), (0, 0, 0.15), None),
    ('hips', (0, 0, 0.93), (0, 0, 1.03), 'root'),
    ('spine', (0, 0, 1.03), (0, 0, 1.25), 'hips'),
    ('chest', (0, 0, 1.25), (0, 0, 1.45), 'spine'),
    ('neck', (0, 0, 1.45), (0, 0, 1.55), 'chest'),
    ('head', (0, 0, 1.55), (0, 0, 1.9), 'neck'),
]
for sx, n in ((-1, 'L'), (1, 'R')):
    BONES += [
        (f'upper_arm.{n}', (sx * 0.28, 0, 1.4), (sx * 0.34, 0, 1.13), 'chest'),
        (f'lower_arm.{n}', (sx * 0.34, 0, 1.13), (sx * 0.32, 0, 0.9), f'upper_arm.{n}'),
        (f'hand.{n}', (sx * 0.32, 0, 0.9), (sx * 0.32, 0, 0.78), f'lower_arm.{n}'),
        (f'thigh.{n}', (sx * 0.11, 0, 0.93), (sx * 0.11, 0, 0.5), 'hips'),
        (f'shin.{n}', (sx * 0.11, 0, 0.5), (sx * 0.11, 0, 0.1), f'thigh.{n}'),
        (f'foot.{n}', (sx * 0.11, 0, 0.1), (sx * 0.11, 0.2, 0.04), f'shin.{n}'),
    ]

def make_armature():
    ad = bpy.data.armatures.new('MacaulayRig'); arm = bpy.data.objects.new('Macaulay_Armature', ad)
    bpy.context.scene.collection.objects.link(arm)
    bpy.context.view_layer.objects.active = arm; arm.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    eb = {}
    for name, h, t, par in BONES:
        b = ad.edit_bones.new(name); b.head = h; b.tail = t
        if name.startswith('foot'): b.roll = 0
        if par: b.parent = eb[par]; b.use_connect = False
        eb[name] = b
    bpy.ops.object.mode_set(mode='OBJECT')
    return arm

def skin_mesh(arm):
    bpy.ops.object.select_all(action='DESELECT')
    # vertex groups per part, then apply modifiers and join
    for o, bone in PARTS:
        vg = o.vertex_groups.new(name=bone); vg.add([v.index for v in o.data.vertices], 1.0, 'REPLACE')
    for o, _ in PARTS:
        bpy.context.view_layer.objects.active = o
        for m in list(o.modifiers):
            bpy.ops.object.modifier_apply(modifier=m.name)
    bpy.ops.object.select_all(action='DESELECT')
    objs = [o for o, _ in PARTS]
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    body = bpy.context.active_object; body.name = 'Macaulay_Body'
    # merge degenerate material duplicates not needed
    bpy.ops.object.shade_smooth()
    body.parent = arm
    md = body.modifiers.new('Armature', 'ARMATURE'); md.object = arm
    return body

# ---------------------------------------------------------------- animation
class Pose:
    def __init__(self, arm):
        self.arm = arm
        for pb in arm.pose.bones: pb.rotation_mode = 'XYZ'
        self.sign = {}; self.up = {}
        self.calibrate()
    def reset(self):
        for pb in self.arm.pose.bones:
            pb.rotation_euler = (0, 0, 0); pb.location = (0, 0, 0)
        bpy.context.view_layer.update()
    def tail_world(self, pb):
        return self.arm.matrix_world @ pb.tail
    def calibrate(self):
        bpy.context.view_layer.objects.active = self.arm
        bpy.ops.object.mode_set(mode='POSE')
        for pb in self.arm.pose.bones:
            self.reset(); t0 = self.tail_world(pb)
            pb.rotation_euler[0] = 0.3; bpy.context.view_layer.update()
            t1 = self.tail_world(pb)
            dy = t1.y - t0.y
            # for bones pointing along Y (feet): measure z instead
            if abs(dy) < 1e-4:
                dz = t1.z - t0.z; self.sign[pb.name] = (1 if dz < 0 else -1)   # foot toe up = positive "forward"/pitch up
            else:
                self.sign[pb.name] = 1 if dy > 0 else -1
            # vertical translation axis
            self.reset(); h0 = (self.arm.matrix_world @ pb.head).z
            for i in range(3):
                pb.location = (0, 0, 0)
                loc = [0, 0, 0]; loc[i] = 0.1; pb.location = loc; bpy.context.view_layer.update()
                if (self.arm.matrix_world @ pb.head).z - h0 > 0.05: self.up[pb.name] = (i, 1); break
                if (self.arm.matrix_world @ pb.head).z - h0 < -0.05: self.up[pb.name] = (i, -1); break
        self.reset()
        print('SIGNS', self.sign, 'UP', {k: v for k, v in self.up.items() if k in ('root', 'hips')})
    def rot(self, bone, angle, frame):
        """angle > 0 = tail swings toward +Y (forward) in the sagittal plane (for feet: toes up)."""
        pb = self.arm.pose.bones[bone]
        pb.rotation_euler = (angle * self.sign[bone], 0, 0)
        pb.keyframe_insert('rotation_euler', index=0, frame=frame)
    def lift(self, bone, h, frame):
        pb = self.arm.pose.bones[bone]
        i, s = self.up[bone]; loc = [0, 0, 0]; loc[i] = h * s; pb.location = loc
        pb.keyframe_insert('location', frame=frame)
    def pose(self, frame, d, lift=None):
        """d: {bone: angle} for every bone listed; unspecified bones get 0 so loops don't drift."""
        for b in self.arm.pose.bones:
            if b.name == 'root' and False: continue
            self.rot(b.name, d.get(b.name, 0.0), frame)
        for b in ('root', 'hips'):
            self.lift(b, (lift or {}).get(b, 0.0), frame)

def new_action(P, name, fps=30):
    act = bpy.data.actions.new(name); act.use_fake_user = True
    P.arm.animation_data_create(); P.arm.animation_data.action = act
    P.reset()
    return act

def set_interp(act):
    pass

def make_animations(P):
    bpy.context.scene.render.fps = 30
    # ---- RUN: 24-frame loop (0.8 s)
    N = 24
    new_action(P, 'Run')
    for f in range(0, N + 1):
        a = 2 * pi * f / N
        s, c = sin(a), cos(a)
        d = {
            'thigh.L': 0.95 * s + 0.1, 'thigh.R': -0.95 * s + 0.1,
            'shin.L': -(0.55 + 0.55 * c), 'shin.R': -(0.55 - 0.55 * c),
            'foot.L': 0.25 * c, 'foot.R': -0.25 * c,
            'upper_arm.L': -0.85 * s, 'upper_arm.R': 0.85 * s,
            'lower_arm.L': 1.25 + 0.2 * c, 'lower_arm.R': 1.25 - 0.2 * c,
            'spine': 0.22, 'chest': 0.08 + 0.03 * s, 'neck': -0.12, 'head': -0.1, 'hips': 0.0,
        }
        P.pose(f + 1, d, lift={'root': 0.0, 'hips': -0.05 + 0.05 * cos(2 * a)})
    # ---- JUMP (non loop): crouch, launch, tuck, land-prep
    new_action(P, 'Jump')
    keys = {
        1: ({'thigh.L': 0.5, 'thigh.R': -0.4, 'shin.L': -0.7, 'shin.R': -0.4, 'upper_arm.L': -0.5, 'upper_arm.R': 0.5, 'lower_arm.L': 1.2, 'lower_arm.R': 1.2, 'spine': 0.2, 'head': -0.1}, -0.03),
        5: ({'thigh.L': 0.9, 'thigh.R': 0.9, 'shin.L': -1.5, 'shin.R': -1.5, 'foot.L': 0.3, 'foot.R': 0.3, 'upper_arm.L': -0.9, 'upper_arm.R': -0.9, 'lower_arm.L': 0.5, 'lower_arm.R': 0.5, 'spine': 0.5, 'neck': -0.2, 'head': -0.2}, -0.25),
        9: ({'thigh.L': -0.1, 'thigh.R': -0.1, 'shin.L': -0.05, 'shin.R': -0.05, 'foot.L': -0.5, 'foot.R': -0.5, 'upper_arm.L': 2.5, 'upper_arm.R': 2.5, 'lower_arm.L': 0.2, 'lower_arm.R': 0.2, 'spine': -0.05, 'head': -0.1}, 0.0),
        15: ({'thigh.L': 1.1, 'thigh.R': 0.6, 'shin.L': -1.4, 'shin.R': -0.9, 'foot.L': 0.2, 'foot.R': -0.1, 'upper_arm.L': 1.5, 'upper_arm.R': 1.3, 'lower_arm.L': 0.5, 'lower_arm.R': 0.6, 'spine': 0.15, 'head': -0.1}, 0.0),
        22: ({'thigh.L': 0.55, 'thigh.R': 0.35, 'shin.L': -0.3, 'shin.R': -0.2, 'foot.L': 0.1, 'foot.R': 0.1, 'upper_arm.L': 0.9, 'upper_arm.R': 0.6, 'lower_arm.L': 0.5, 'lower_arm.R': 0.6, 'spine': 0.18, 'head': -0.05}, 0.0),
        28: ({'thigh.L': 0.7, 'thigh.R': 0.7, 'shin.L': -0.9, 'shin.R': -0.9, 'upper_arm.L': -0.3, 'upper_arm.R': -0.3, 'lower_arm.L': 1.0, 'lower_arm.R': 1.0, 'spine': 0.35, 'head': -0.1}, -0.12),
    }
    for f, (d, h) in keys.items(): P.pose(f, d, lift={'hips': h})
    # ---- SLIDE: lean back, legs out front, low
    new_action(P, 'Slide')
    slide = {'hips': -1.0, 'thigh.L': 0.45, 'thigh.R': 0.3, 'shin.L': -0.12, 'shin.R': -0.08, 'foot.L': -0.2, 'foot.R': -0.2,
             'spine': 0.1, 'chest': 0.05, 'neck': 0.25, 'head': 0.4, 'upper_arm.L': 2.2, 'upper_arm.R': 1.7, 'lower_arm.L': 0.5, 'lower_arm.R': 0.4}
    run0 = {'thigh.L': 0.3, 'thigh.R': -0.2, 'shin.L': -0.9, 'shin.R': -0.4, 'upper_arm.L': -0.4, 'upper_arm.R': 0.4, 'lower_arm.L': 1.2, 'lower_arm.R': 1.2, 'spine': 0.22}
    P.pose(1, run0)
    P.pose(6, slide, lift={'hips': -0.6})
    P.pose(12, {**slide, 'upper_arm.L': 2.4, 'upper_arm.R': 1.5}, lift={'hips': -0.62})
    P.pose(18, slide, lift={'hips': -0.6})
    P.pose(24, {'hips': -0.35, 'thigh.L': 1.0, 'thigh.R': 0.8, 'shin.L': -1.0, 'shin.R': -0.8, 'spine': 0.3, 'upper_arm.L': 0.6, 'upper_arm.R': 0.2, 'lower_arm.L': 1.0, 'lower_arm.R': 1.0}, lift={'hips': -0.28})
    P.pose(28, run0)
    # ---- IDLE: breathing loop (2 s)
    new_action(P, 'Idle')
    N = 60
    for f in range(0, N + 1, 5):
        a = 2 * pi * f / N
        s, c = sin(a), cos(a)
        d = {'chest': 0.025 * s, 'spine': 0.03 * s, 'neck': -0.02 * s, 'head': 0.04 * sin(a + 1.2) - 0.01,
             'upper_arm.L': 0.04 * s + 0.05, 'upper_arm.R': 0.04 * s + 0.05, 'lower_arm.L': 0.18 + 0.03 * s, 'lower_arm.R': 0.18 + 0.03 * s,
             'thigh.L': 0.02, 'thigh.R': -0.02, 'hand.L': 0.05 * c, 'hand.R': 0.05 * c}
        P.pose(f + 1, d, lift={'hips': 0.008 * s})
    # make interpolation smooth (bezier default) and leave rig in rest pose
    P.arm.animation_data.action = bpy.data.actions['Idle']

def clip_ranges():
    return {a.name: (int(a.frame_range[0]), int(a.frame_range[1])) for a in bpy.data.actions}

# ---------------------------------------------------------------- main
def main():
    reset()
    M = build_mesh()
    arm = make_armature()
    body = skin_mesh(arm)
    P = Pose(arm)
    make_animations(P)
    print('CLIPS', clip_ranges())
    tris = tri_count([body]); print('TRIS', tris)
    return arm, body, P

if __name__ == '__main__':
    arm, body, P = main()
    mode = args()[0] if args() else 'export'
    out = ROOT + '/glb'; os.makedirs(out, exist_ok=True)
    if 'export' in args():
        bpy.ops.object.mode_set(mode='OBJECT')
        P.reset(); arm.animation_data.action = bpy.data.actions['Idle']
        bpy.ops.object.select_all(action='DESELECT'); arm.select_set(True); body.select_set(True)
        bpy.context.view_layer.objects.active = arm
        path = out + '/macaulay_rigged.glb'
        bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_apply=False, export_yup=True,
                                  export_animations=True, export_animation_mode='ACTIONS', export_skins=True,
                                  export_cameras=False, export_lights=False, export_force_sampling=True, export_frame_step=1)
        sz = os.path.getsize(path); n = tri_count([body])
        print('GLB macaulay_rigged', n, sz)
        open(out + '/_stats.log', 'a').write(f'macaulay_rigged.glb\ttris={n}\tbones={len(arm.data.bones)}\tclips={list(clip_ranges())}\tbytes={sz}\n')
    if 'sheet' in args():
        # pose sheet: render keyframes of each clip, small, low samples
        lighting(sun_rot=(radians(40), 0, radians(-25)), sun_strength=2.6, sky_strength=0.55, plane_size=20)
        sc = bpy.context.scene
        shots = [('Slide', 1), ('Slide', 6), ('Slide', 12), ('Slide', 24), ('Jump', 28), ('Run', 1), ('Idle', 1)] if os.environ.get('MAC_ONLY_SLIDE') else [('Run', 1), ('Run', 7), ('Run', 13), ('Run', 19), ('Jump', 5), ('Jump', 9), ('Jump', 15), ('Slide', 12), ('Idle', 1)]
        bpy.ops.object.mode_set(mode='OBJECT')
        cam = None
        for i, (clip, fr) in enumerate(shots):
            arm.animation_data.action = bpy.data.actions[clip]; sc.frame_set(fr)
            for az, tag in ((90, 'side'), (0, 'back'), (180, 'front')):
                if tag != 'side' and i != (6 if os.environ.get('MAC_ONLY_SLIDE') else 8): continue
                for o in [o for o in sc.objects if o.type == 'CAMERA']: bpy.data.objects.remove(o)
                bpy.context.view_layer.update()
                # fixed framing around a 2.2 m cube so poses are comparable
                cd = bpy.data.cameras.new('c'); cd.lens = 70; cam = bpy.data.objects.new('c', cd); sc.collection.objects.link(cam); sc.camera = cam
                el = radians(8); azr = radians(az)
                tgt = Vector((0, 0.0, 0.95)); dist = 4.3
                cam.location = tgt + Vector((math.sin(azr) * math.cos(el), -math.cos(azr) * math.cos(el), math.sin(el))) * dist
                cam.rotation_euler = (tgt - cam.location).to_track_quat('-Z', 'Y').to_euler()
                render(RENDERS + f'/_mac_{i}_{tag}.png', 420, 520, samples=int(os.environ.get('MAC_SPP', '24')), tonemap_exposure=-0.3)

    if 'hero' in args():
        lighting(sun_rot=(radians(40), 0, radians(-25)), sun_strength=2.6, sky_strength=0.55, plane_size=20)
        sc = bpy.context.scene
        bpy.ops.object.mode_set(mode='OBJECT')
        def shot(path, clip, fr, az, w, h, dist, spp=48, lens=70, tz=0.95, el=6):
            arm.animation_data.action = bpy.data.actions[clip]; sc.frame_set(fr)
            for o in [o for o in sc.objects if o.type == 'CAMERA']: bpy.data.objects.remove(o)
            cd = bpy.data.cameras.new('c'); cd.lens = lens; cam = bpy.data.objects.new('c', cd); sc.collection.objects.link(cam); sc.camera = cam
            e = radians(el); a = radians(az); tgt = Vector((0, 0, tz))
            cam.location = tgt + Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e))) * dist
            cam.rotation_euler = (tgt - cam.location).to_track_quat('-Z', 'Y').to_euler()
            render(path, w, h, samples=spp, tonemap_exposure=-0.3)
        shot(RENDERS + '/_macaulay_front.png', 'Idle', 1, 180, 900, 1100, 4.6, tz=0.98)
        shot(RENDERS + '/_macaulay_back.png', 'Idle', 1, 0, 900, 1100, 4.6, tz=0.98)
        for k in range(8):
            shot(RENDERS + f'/_macrun_{k}.png', 'Run', 1 + k * 3, 0, 420, 520, 4.3, spp=32, el=8)
