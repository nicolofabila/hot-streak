"""Doubles the detail of the small icons. Run after make_faces.py and make_emotes.py: python3 tools/smooth.py (needs Pillow)."""
from pathlib import Path
from PIL import Image
OUT = Path(__file__).resolve().parent.parent / 'public' / 'sprites'
SIZES = {'face': 12, 'bot': 12, 'emote': 18, 'crown': 11}
def double(im):
    """Scale2x: corners are rounded off instead of doubled."""
    w, h = im.size; g = lambda x, y: im.getpixel((min(max(x, 0), w - 1), min(max(y, 0), h - 1)))
    out = Image.new('RGBA', (w * 2, h * 2))
    for y in range(h):
        for x in range(w):
            p, a, b, c, d = g(x, y), g(x, y - 1), g(x + 1, y), g(x - 1, y), g(x, y + 1)
            out.putpixel((x * 2, y * 2), a if c == a and c != d and a != b else p)
            out.putpixel((x * 2 + 1, y * 2), b if a == b and a != c and b != d else p)
            out.putpixel((x * 2, y * 2 + 1), c if d == c and d != b and c != a else p)
            out.putpixel((x * 2 + 1, y * 2 + 1), d if b == d and b != a and d != c else p)
    return out
for f in sorted(OUT.glob('*.png')):
    size = SIZES.get(f.stem.split('-')[0]); im = Image.open(f).convert('RGBA')
    if size and im.width == size: double(double(im)).save(f)
