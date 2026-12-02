import sys
from PIL import Image
def autocrop(path, out, width, pad=8):
    im = Image.open(path).convert('RGBA')
    bb = im.split()[3].point(lambda v: 255 if v > 10 else 0).getbbox()
    if bb:
        bb = (max(0, bb[0]-pad), max(0, bb[1]-pad), min(im.width, bb[2]+pad), min(im.height, bb[3]+pad))
        im = im.crop(bb)
    if width and im.width != width:
        im = im.resize((width, round(im.height*width/im.width)), Image.LANCZOS)
    scale = 1.0
    im.save(out, optimize=True)
    import json; json.dump({'crop_bbox': bb, 'out_size': im.size}, open(out[:-4] + '.crop.json', 'w'))
    print('CROP', out, im.size, bb)
if __name__ == '__main__':
    autocrop(sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]) if len(sys.argv) > 4 else 8)
