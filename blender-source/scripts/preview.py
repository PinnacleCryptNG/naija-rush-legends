import sys
from PIL import Image
for p in sys.argv[2:]:
    im=Image.open(p).convert('RGBA'); bg=Image.new('RGBA',im.size,(120,128,136,255)); bg.alpha_composite(im); bg.convert('RGB').save(sys.argv[1]+'/p'+__import__('time').strftime('%H%M%S')+'_'+p.split('/')[-1].replace('.png','.jpg'),quality=88)
