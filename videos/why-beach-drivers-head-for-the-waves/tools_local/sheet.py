# usage: python3 sheet.py out.jpg cols scale img1 img2 ...  (labels = file stems)
import sys
from PIL import Image, ImageDraw, ImageFont
out, cols, sc = sys.argv[1], int(sys.argv[2]), float(sys.argv[3]); fs = sys.argv[4:]
ims = [Image.open(f).convert('RGB') for f in fs]; w, h = ims[0].size; w2, h2 = int(w * sc), int(h * sc)
rows = (len(ims) + cols - 1) // cols; S = Image.new('RGB', (w2 * cols, h2 * rows), (20, 20, 24)); d = ImageDraw.Draw(S)
f = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", max(12, w2 // 18))
for i, (im, fn) in enumerate(zip(ims, fs)):
    x, y = (i % cols) * w2, (i // cols) * h2; S.paste(im.resize((w2, h2)), (x, y)); n = fn.split('/')[-1].rsplit('.', 1)[0]
    d.rectangle([x, y, x + d.textlength(n, font=f) + 6, y + f.size + 6], fill=(0, 0, 0)); d.text((x + 3, y + 2), n, font=f, fill=(255, 230, 150))
S.save(out, quality=88)
