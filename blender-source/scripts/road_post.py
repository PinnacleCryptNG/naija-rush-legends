import numpy as np
from PIL import Image
R = '/workspace/blender-assets/renders/'
PPM = 64; TILE = 16; BLEND = 4
S = np.array(Image.open(R + '_road_strip.png').convert('RGB')).astype(float)
H = S.shape[0]  # (TILE+BLEND)*PPM rows, top = y max
def row_of_y(y): return int(round((TILE + BLEND - y) * PPM))
out = np.zeros((TILE * PPM, S.shape[1], 3))
for t in range(TILE * PPM):
    y = TILE - (t + 0.5) / PPM          # tile row -> y in [0,16)
    r = min(H - 1, int((TILE + BLEND - y) * PPM))
    if y < BLEND:
        r2 = min(H - 1, int((TILE + BLEND - (y + TILE)) * PPM))   # y+16 row (nearer top)
        w = y / BLEND
        out[t] = S[r2] * (1 - w) + S[r] * w
    else:
        out[t] = S[r]
im = Image.fromarray(out.clip(0, 255).astype('uint8'))
im.save(R + 'road_tile_topdown_3lane.png', optimize=True)
# seam check: tile stacked twice, crop around the join
two = Image.new('RGB', (im.width, im.height * 2)); two.paste(im, (0, 0)); two.paste(im, (0, im.height))
two.crop((0, im.height - 256, im.width, im.height + 256)).save('/tmp/prev/road_seam_check.png')
# perspective preview: warp 3 stacked tiles to a trapezoid (pseudo-3D look)
tiles = Image.new('RGB', (im.width, im.height * 3));
for i in range(3): tiles.paste(im, (0, i * im.height))
W2, H2 = 1024, 640
top_w = 0.22 * W2
src = tiles
# trapezoid: output quad (top-left, bottom-left, bottom-right, top-right) <- src rectangle
import numpy as np
def persp_coeffs(pa, pb):
    A = []; B = []
    for p1, p2 in zip(pa, pb):
        A.append([p1[0], p1[1], 1, 0, 0, 0, -p2[0]*p1[0], -p2[0]*p1[1]]); A.append([0, 0, 0, p1[0], p1[1], 1, -p2[1]*p1[0], -p2[1]*p1[1]]); B += [p2[0], p2[1]]
    return np.linalg.solve(np.array(A, float), np.array(B, float))
out_quad = [((W2 - top_w) / 2, 0), (0 - 120, H2), (W2 + 120, H2), ((W2 + top_w) / 2, 0)]  # TL BL BR TR
src_quad = [(0, 0), (0, src.height / 3 * 1.3), (src.width, src.height / 3 * 1.3), (src.width, 0)]
c = persp_coeffs(out_quad, src_quad)
prev = src.convert('RGBA').transform((W2, H2), Image.PERSPECTIVE, tuple(c), Image.BICUBIC)
sky = Image.new('RGBA', (W2, H2), (190, 205, 225, 255)); sky.alpha_composite(prev); sky.convert('RGB').save(R + 'road_perspective_preview.png')
print('road done', im.size)
