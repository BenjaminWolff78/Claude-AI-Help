"""sheet2.py out.jpg img1 img2 ... [--w 1600] : a simple contact sheet, images scaled to equal height, wrapped at width W, filename captions"""
import sys
from PIL import Image, ImageDraw, ImageFont
args = sys.argv[1:]; W = 1600; H = 420
if '--w' in args: i = args.index('--w'); W = int(args[i + 1]); del args[i:i + 2]
if '--h' in args: i = args.index('--h'); H = int(args[i + 1]); del args[i:i + 2]
out, files = args[0], args[1:]
ims = []
for f in files:
    im = Image.open(f).convert('RGB'); s = H / im.height; ims.append((f.split('/')[-1], im.resize((int(im.width * s), H))))
rows, row, x = [], [], 0
for n, im in ims:
    if x + im.width > W and row: rows.append(row); row, x = [], 0
    row.append((n, im)); x += im.width + 4
if row: rows.append(row)
sheet = Image.new('RGB', (W, len(rows) * (H + 18)), (24, 24, 24)); d = ImageDraw.Draw(sheet)
try: font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 12)
except Exception: font = ImageFont.load_default()
for r, row in enumerate(rows):
    x = 0
    for n, im in row: sheet.paste(im, (x, r * (H + 18) + 16)); d.text((x + 3, r * (H + 18) + 2), n, fill=(230, 230, 230), font=font); x += im.width + 4
sheet.save(out, quality=88)
