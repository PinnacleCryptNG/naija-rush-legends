from PIL import Image, ImageDraw, ImageFont
import glob, os
R = '/workspace/blender-assets/renders/'
F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 20)
def sheet(files, out, cell=(520, 460), cols=4, bg=(122, 130, 138)):
    rows = (len(files) + cols - 1) // cols
    S = Image.new('RGB', (cols * cell[0], rows * cell[1]), bg); d = ImageDraw.Draw(S)
    for i, f in enumerate(files):
        im = Image.open(f).convert('RGBA'); im.thumbnail((cell[0] - 24, cell[1] - 56), Image.LANCZOS)
        x = (i % cols) * cell[0]; y = (i // cols) * cell[1]
        S.paste(im, (x + (cell[0] - im.width) // 2, y + 12 + (cell[1] - 56 - im.height) // 2), im)
        d.text((x + 14, y + cell[1] - 36), os.path.basename(f), fill=(250, 250, 250), font=F)
    S.save(out, optimize=True); print(out, S.size)
names = ['danfo_rear', 'danfo_side', 'keke_rear', 'keke_side', 'okada_rear', 'okada_side', 'billboard_gantry_front', 'road_tile_topdown_3lane',
         'building_shopfront_front', 'building_kiosk_front', 'building_apartment_front', 'macaulay_front', 'macaulay_back', 'road_perspective_preview']
sheet([R + n + '.png' for n in names], '/workspace/blender-assets/contact-sheet.png')
sheet(sorted(glob.glob(R + '_chk_*.png')), '/workspace/blender-assets/glb-check-sheet.png', cell=(420, 420), cols=5)
