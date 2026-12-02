"""Composite a brand image into the billboard sprite.
usage: venv/bin/python scripts/composite_ad.py ad.png out.png
Uses renders/_billboard_face.json (corner quad in render canvas px) + renders/billboard_gantry_front.crop.json.
The neutral grey face's own shading is kept by multiplying (face_luma / mean_face_luma)."""
import sys, json
from PIL import Image
import numpy as np
R = '/workspace/blender-assets/renders/'
base = Image.open(R + 'billboard_gantry_front.png').convert('RGBA')
face = json.load(open(R + '_billboard_face.json'))['corners_tl_tr_br_bl_canvas_px']
crop = json.load(open(R + 'billboard_gantry_front.crop.json'))
x0, y0, x1, y1 = crop['crop_bbox']; sc = crop['out_size'][0] / (x1 - x0)
q = [((x - x0) * sc, (y - y0) * sc) for x, y in face]
ad = Image.open(sys.argv[1]).convert('RGB')
W, H = base.size
# PIL QUAD transform maps output -> source: build mapping from base-size quad to ad rectangle
tl, tr, br, bl = q
ad_w, ad_h = ad.size
coeffs = None
src = [(0, 0), (ad_w, 0), (ad_w, ad_h), (0, ad_h)]
A = []; B = []
for (X, Y), (u, v) in zip(q, src):
    A.append([X, Y, 1, 0, 0, 0, -u * X, -u * Y]); A.append([0, 0, 0, X, Y, 1, -v * X, -v * Y]); B += [u, v]
coeffs = np.linalg.solve(np.array(A, float), np.array(B, float))
warped = ad.transform((W, H), Image.PERSPECTIVE, tuple(coeffs), Image.BICUBIC)
mask = Image.new('L', (W, H), 0)
from PIL import ImageDraw
ImageDraw.Draw(mask).polygon(q, fill=255)
b = np.array(base).astype(float); w = np.array(warped).astype(float); m = np.array(mask)[..., None] / 255.0
inside = m[..., 0] > 0.5
mean_l = b[..., :3][inside].mean() if inside.any() else 128
shade = (b[..., :3] / mean_l).clip(0, 1.6)
out = b.copy(); out[..., :3] = b[..., :3] * (1 - m) + (w * shade).clip(0, 255) * m
Image.fromarray(out.astype('uint8'), 'RGBA').save(sys.argv[2]); print('wrote', sys.argv[2])
