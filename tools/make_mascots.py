"""Draws the four mascots, the app icon and the link preview. Run: python3 tools/make_mascots.py (needs Pillow, fonttools, brotli).

Each is a performer in a foam suit: shapes are laid over one another, and every shape is lit from the top left."""
import math, tempfile
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'public' / 'sprites'
S = 48
FRAMES = 6           # four running, one standing, one flat out
rgb = lambda s: tuple(int(s[i:i + 2], 16) for i in (0, 2, 4))
INK = rgb('2a1a2c')
mix = lambda a, b, t: tuple(round(x + (y - x) * t) for x, y in zip(a, b))

class Art:
    def __init__(self): self.im = Image.new('RGBA', (S, S))
    def shape(self, color, draw, outline=True, depth=3):
        """Lays one lit shape on top of what is there. `draw` paints it on a mask."""
        m = Image.new('1', (S, S)); draw(ImageDraw.Draw(m)); m = m.load()
        on = lambda x, y: 0 <= x < S and 0 <= y < S and m[x, y]
        c = rgb(color); hi, lo, deep = mix(c, (255, 250, 220), .45), mix(c, (70, 20, 80), .3), mix(c, (50, 10, 70), .5)
        for y in range(S):
            for x in range(S):
                if on(x, y):
                    q = c
                    if not on(x + depth + 2, y + depth + 2) and (x + y) % 2: q = lo
                    if not on(x + depth, y + depth): q = lo
                    if depth > 1 and not on(x + 1, y + 1): q = deep
                    elif not on(x - 2, y - 2) and on(x + depth, y + depth): q = hi
                    self.im.putpixel((x, y), q + (255,))
                elif outline and (on(x + 1, y) or on(x - 1, y) or on(x, y + 1) or on(x, y - 1)): self.im.putpixel((x, y), INK + (255,))
    def flat(self, color, draw):
        d = ImageDraw.Draw(self.im); draw(d, (INK if color == 'ink' else rgb(color)) + (255,))
    def limb(self, color, pts, w=4):
        def go(d):
            d.line(pts, fill=1, width=w)
            for x, y in pts: d.ellipse([x - w // 2, y - w // 2, x + (w - 1) // 2, y + (w - 1) // 2], fill=1)
        self.shape(color, go, depth=1)

def eyes(a, x, y, gap, flat):
    for i in (0, 1):
        ex = x + i * gap
        if flat:
            a.flat('ink', lambda d, c: (d.line([ex, y + 1, ex + 5, y + 6], fill=c), d.line([ex + 5, y + 1, ex, y + 6], fill=c)))
        else:
            a.flat('ink', lambda d, c: d.ellipse([ex - 1, y - 1, ex + 6, y + 8], fill=c))
            a.flat('ffffff', lambda d, c: d.ellipse([ex, y, ex + 5, y + 7], fill=c))
            a.flat('ink', lambda d, c: d.rectangle([ex + 3, y + 3, ex + 4, y + 5], fill=c))
def mouth(a, x, y, w, h, color='7a2040'):
    """The gap the performer looks out of."""
    a.flat('ink', lambda d, c: d.pieslice([x - 1, y - h - 1, x + w + 1, y + h + 1], 0, 180, fill=c))
    a.flat(color, lambda d, c: d.pieslice([x, y - h, x + w, y + h], 0, 180, fill=c))
    a.flat('fff6e8', lambda d, c: d.line([x + 2, y + 1, x + w - 2, y + 1], fill=c))

def toaster(a, flat):
    for x in (13, 26):
        a.shape('d89848', lambda d: (d.rounded_rectangle([x, 3, x + 10, 16], 3, fill=1)))
        a.flat('f8dca0', lambda d, c: d.rectangle([x + 2, 6, x + 7, 13], fill=c))
    a.shape('e8e4ec', lambda d: d.rounded_rectangle([7, 11, 41, 35], 6, fill=1), depth=4)
    a.shape('e84838', lambda d: d.rounded_rectangle([7, 11, 41, 15], 2, fill=1), depth=1)
    a.shape('e84838', lambda d: d.rectangle([8, 31, 40, 34], fill=1), depth=1)
    a.shape('3a3048', lambda d: d.rectangle([4, 19, 7, 22], fill=1), depth=1)
    eyes(a, 21, 17, 10, flat); mouth(a, 21, 26, 14, 4)
def duck(a, flat):
    a.shape('f8c020', lambda d: d.polygon([(3, 19), (9, 22), (14, 30), (6, 29)], fill=1))
    a.shape('f8c020', lambda d: d.ellipse([7, 18, 35, 37], fill=1), depth=4)
    a.shape('f8c020', lambda d: d.ellipse([14, 3, 35, 23], fill=1), depth=4)
    a.shape('f8c020', lambda d: d.polygon([(20, 4), (18, 0), (23, 2), (25, 0), (27, 4)], fill=1), depth=1)
    a.shape('30a0a8', lambda d: d.rounded_rectangle([14, 20, 33, 24], 2, fill=1), depth=1)
    a.shape('f0a018', lambda d: d.ellipse([10, 24, 25, 33], fill=1))
    a.shape('f07020', lambda d: d.ellipse([28, 11, 44, 19], fill=1), depth=2)
    a.flat('ink', lambda d, c: d.line([31, 15, 43, 15], fill=c))
    eyes(a, 20, 7, 8, flat)
def cactus(a, flat):
    for box in ([5, 16, 11, 28], [37, 11, 43, 24]): a.shape('38a050', lambda d: d.rounded_rectangle(box, 3, fill=1))
    a.shape('38a050', lambda d: d.rounded_rectangle([6, 24, 18, 29], 2, fill=1)); a.shape('38a050', lambda d: d.rounded_rectangle([30, 20, 42, 25], 2, fill=1))
    a.shape('40b058', lambda d: d.rounded_rectangle([13, 5, 35, 37], 10, fill=1), depth=4)
    a.flat('207840', lambda d, c: [d.line([x, 9 + abs(x - 24) // 4, x, 36], fill=c) for x in (17, 31)])
    for x, y in ((15, 14), (15, 22), (15, 30), (33, 15), (33, 29), (24, 8), (24, 34), (8, 20), (40, 15)): a.flat('f0f8c0', lambda d, c: (d.line([x - 1, y, x + 1, y], fill=c), d.line([x, y - 1, x, y], fill=c)))
    for dx, dy in ((-4, 0), (4, 0), (0, -3), (0, 2)): a.shape('f060a0', lambda d: d.ellipse([21 + dx, 2 + dy, 26 + dx, 6 + dy], fill=1), depth=1)
    a.flat('f8d848', lambda d, c: d.rectangle([23, 3, 24, 5], fill=c))
    eyes(a, 19, 14, 9, flat); mouth(a, 19, 24, 13, 6)
def jelly(a, flat):
    for i, x in enumerate((9, 15, 21, 27, 33, 39)):
        a.shape('b088f0' if i % 2 else '88a8f8', lambda d: d.line([(x, 24), (x + (-2 if i % 2 else 2), 29), (x, 33), (x + (2 if i % 2 else -2), 37)], fill=1, width=3), depth=1)
    a.shape('5888f0', lambda d: (d.pieslice([4, 2, 44, 46], 180, 360, fill=1), d.rectangle([4, 23, 44, 25], fill=1)), depth=4)
    a.shape('b088f0', lambda d: [d.ellipse([x, 22, x + 7, 28], fill=1) for x in range(4, 40, 7)], depth=1)
    for b in ([11, 9, 16, 13], [19, 5, 22, 7], [8, 16, 10, 18]): a.flat('c0dcff', lambda d, c: d.ellipse(b, fill=c))
    eyes(a, 21, 9, 10, flat); mouth(a, 22, 18, 11, 3)
# who: (drawing, sleeves and tights, trainers)
CAST = {'toaster': (toaster, '4868b0', 'e84838'), 'duck': (duck, 'e87830', '30a0a8'), 'cactus': (cactus, 'c07840', 'f8d040'), 'jelly': (jelly, '383868', 'f070a8')}

def frame(name, pose):
    """pose 0 to 3 runs, 4 stands, 5 is flat out."""
    body, skin, shoe = CAST[name]
    a = Art(); hip = 35; ph = pose * math.pi / 2
    def leg(t, x, tone):
        if pose > 3: knee, foot = (x, 39), (x, 43)
        else:
            sw = math.sin(t); lift = max(0, math.cos(t)) * 4
            knee, foot = (x + round(sw * 4) + 2, 39), (x + round(sw * 8), 43 - round(lift))
        a.limb(tone, [(x, hip), knee, foot], 4)
        fx, fy = foot
        a.shape(shoe, lambda d: d.rounded_rectangle([fx - 3, fy - 1, fx + 5, fy + 2], 1, fill=1), depth=1)
        a.flat('ffffff', lambda d, c: d.line([fx - 3, fy + 2, fx + 5, fy + 2], fill=c))
    def arm(t, x, tone):
        if name == 'cactus': return
        sw = 0 if pose > 3 else math.sin(t)
        hand = (x + round(sw * 7) + (0 if pose < 4 else (-3 if x < 24 else 3)), 34 - round(abs(sw) * 4))
        a.limb(tone, [(x, 27), hand], 3); a.shape('ffffff', lambda d: d.ellipse([hand[0] - 2, hand[1] - 2, hand[0] + 2, hand[1] + 2], fill=1), depth=1)
    dark = ''.join(f'{v:02x}' for v in mix(rgb(skin), (40, 10, 60), .35))
    arm(ph, 38, dark); leg(ph + math.pi, 27, dark); leg(ph, 20, skin)
    body(a, pose == 5); arm(ph + math.pi, 11, skin)
    return a.im

def sheet(name):
    im = Image.new('RGBA', (S * FRAMES, S))
    for i in range(5): im.paste(frame(name, i), (S * i, 0))
    flat = frame(name, 5).rotate(-90); low = flat.getbbox()[3]
    im.paste(flat, (S * 5, S - low))
    return im

if __name__ == '__main__':
    for m in CAST:
        sheet(m).save(OUT / f'{m}.png'); frame(m, 4).save(OUT / f'{m}-card.png')
    def rays(w, h, cx, cy):
        im = Image.new('RGBA', (w, h))
        for y in range(h):
            for x in range(w): im.putpixel((x, y), rgb('ffd048' if int((math.atan2(y - cy, x - cx) + math.pi) / math.pi * 12) % 2 else 'ffb830') + (255,))
        return im
    icon = rays(60, 60, 30, 34); icon.alpha_composite(frame('duck', 0), (6, 7))
    icon.resize((480, 480), 0).save(ROOT / 'app' / 'icon.png'); icon.resize((180, 180), 0).save(ROOT / 'app' / 'apple-icon.png')
    # link preview: 300 x 157.5, four times over
    im = rays(300, 158, 150, 100); d = ImageDraw.Draw(im)
    d.rectangle([0, 112, 300, 158], fill=rgb('d85038') + (255,))
    for y in (111, 127, 143): d.line([0, y, 300, y], fill=rgb('fff6e0') + (255,))
    for m, x, y in (('jelly', 28, 90), ('cactus', 94, 102), ('toaster', 162, 90), ('duck', 226, 102)): im.alpha_composite(frame(m, 0), (x, y))
    im = im.resize((1200, 632), 0).crop((0, 0, 1200, 630)); d = ImageDraw.Draw(im)
    from fontTools.ttLib import TTFont
    f = TTFont(ROOT / 'public/fonts/jersey.woff2'); f.flavor = None; path = tempfile.mktemp('.ttf'); f.save(path)
    def text(s, y, size, c, off):
        t = ImageFont.truetype(path, size); w = d.textlength(s, font=t)
        for o in range(off, -1, -2): d.text((600 - w / 2 + o, y + o), s, font=t, fill=INK if o else rgb(c), stroke_width=6, stroke_fill=INK)
    text('Fumble Cup', 20, 260, 'fff6e0', 12); text('Bet on the mess. 2 to 9 players.', 270, 72, 'ffffff', 4)
    im.convert('RGB').save(ROOT / 'public' / 'preview.png')
