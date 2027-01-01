"""Draws the four mascots, the app icon and the link preview. Run: python3 tools/make_mascots.py (needs Pillow, fonttools, brotli).

Each is a cute costume with a face hole, and somebody's eyes looking out of the dark inside."""
import math, tempfile
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'public' / 'sprites'
S = 56
FRAMES = 6           # four running, one standing, one flat out
rgb = lambda s: tuple(int(s[i:i + 2], 16) for i in (0, 2, 4))
INK = rgb('2a1a2c')
mix = lambda a, b, t: tuple(round(x + (y - x) * t) for x, y in zip(a, b))

class Art:
    def __init__(self): self.im = Image.new('RGBA', (S, S))
    def shape(self, color, draw, shade=3, light=True):
        """Lays one flat shape on top of what is there: thick outline, a hard shadow on the right, a glint on the left."""
        m = Image.new('1', (S, S)); draw(ImageDraw.Draw(m)); m = m.load()
        on = lambda x, y: 0 <= x < S and 0 <= y < S and m[x, y]
        c = rgb(color); hi, lo = mix(c, (255, 250, 220), .4), mix(c, (60, 10, 70), .32)
        for y in range(S):
            for x in range(S):
                if on(x, y):
                    q = c
                    if shade and not on(x + shade, y): q = lo
                    elif light and on(x - 2, y) and not on(x - 3, y) and on(x, y - 4) and on(x, y + 4): q = hi
                    self.im.putpixel((x, y), q + (255,))
                elif on(x + 1, y) or on(x - 1, y) or on(x, y + 1) or on(x, y - 1): self.im.putpixel((x, y), INK + (255,))
    def flat(self, color, draw):
        d = ImageDraw.Draw(self.im); draw(d, (INK if color == 'ink' else rgb(color)) + (255,))
    def limb(self, color, pts, w=5):
        def go(d):
            d.line(pts, fill=1, width=w)
            for x, y in pts: d.rectangle([x - w // 2, y - w // 2, x + (w - 1) // 2, y + (w - 1) // 2], fill=1)
        self.shape(color, go, shade=2, light=False)

def box(a, c, b, r=0, **k): a.shape(c, lambda d: d.rounded_rectangle(b, r, fill=1), **k)
def ell(a, c, b, **k): a.shape(c, lambda d: d.ellipse(b, fill=1), **k)
def poly(a, c, pts, **k): a.shape(c, lambda d: d.polygon(pts, fill=1), **k)
def dab(a, c, *boxes):
    for b in boxes: a.flat(c, lambda d, q: d.rectangle(b, fill=q))
def cross(a, x, y, n=5, c='ffffff'):
    for k in range(n): dab(a, c, [x + k, y + k, x + k + 1, y + k], [x + n - 1 - k, y + k, x + n - k, y + k])
def person(a, y, who, flat):
    """The face hole, 18 by 15: pitch dark, with a pair of eyes looking out."""
    a.flat('ink', lambda d, c: d.rounded_rectangle([18, y - 1, 37, y + 15], 7, fill=c))
    a.flat('1c1020', lambda d, c: d.rounded_rectangle([19, y, 36, y + 14], 6, fill=c))
    dab(a, '483858', [23, y + 1, 32, y + 1])                               # a little light on the rim
    for side, x in ((-1, 21), (1, 30)):
        if flat: cross(a, x - 1, y + 5, 5); continue
        dab(a, 'ffffff', [x, y + 5, x + 4, y + 10])
        look = {'bear': (2 - side, 3), 'burger': (2, 2), 'king': (3, 2), 'dolphin': (2, 1)}[who]
        dab(a, 'ink', [x + look[0], y + 5 + look[1], x + look[0] + 1, y + 7 + look[1]])
        if who == 'bear': dab(a, '1c1020', [x, y + 5, x + 4, y + 6])      # not amused
        if who == 'king': dab(a, '1c1020', [x if side < 0 else x + 4, y + 5, x if side < 0 else x + 4, y + 5])
        if who == 'dolphin': dab(a, 'ffffff', [x + 1, y + 4, x + 3, y + 4], [x + 1, y + 11, x + 3, y + 11])      # wide with panic

def bear(a, t, flat):
    """Dozer: a bear who was promised this was a nap."""
    for x in (10, 34): ell(a, '7c4c34', [x, 3, x + 11, 14], shade=2); a.flat('e0a888', lambda d, c: d.ellipse([x + 3, 6, x + 8, 11], fill=c))
    box(a, '7c4c34', [13, 5, 42, 46], 11, shade=3)
    a.shape('78b8e8', lambda d: d.rounded_rectangle([13, 31, 42, 46], 7, fill=1), shade=3)          # pyjamas
    for x in (17, 22, 32, 37): dab(a, 'f4f8ff', [x, 32, x + 1, 44])
    poly(a, 'f4f8ff', [(20, 31), (35, 31), (28, 36), (27, 36)], shade=0, light=False)
    for y in (39, 43): dab(a, 'ffd040', [27, y, 28, y + 1])
    a.flat('d8a888', lambda d, c: d.rounded_rectangle([22, 8, 33, 13], 2, fill=c)); dab(a, 'ink', [26, 9, 29, 10], [27, 11, 28, 11])      # snout
    for x in (18, 34): dab(a, 'ink', [x, 10, x + 3, 10], [x, 9, x, 9], [x + 3, 9, x + 3, 9])        # the costume is asleep too
    person(a, 15, 'bear', flat)
    sway = round(math.sin(t))
    poly(a, '78b8e8', [(20, 6), (22, 1), (30, 0), (40, 2), (46, 9 + sway), (43, 11 + sway), (37, 6), (35, 6)], shade=2, light=False)
    box(a, 'f4f8ff', [19, 5, 36, 7], 1, shade=0, light=False); ell(a, 'f4f8ff', [42, 9 + sway, 48, 15 + sway], shade=1, light=False)

def burger(a, t, flat):
    """Patty: a triple stack that should have been a salad."""
    wob = round(math.sin(t))
    box(a, 'e8a048', [14, 41, 41, 47], 3, shade=3)                         # bottom bun
    box(a, '804830', [12, 37, 43, 41], 2); box(a, 'f05848', [14 + wob, 34, 41 + wob, 37], 1, light=False); box(a, '804830', [12, 30, 43, 34], 2)
    poly(a, 'ffd840', [(13, 29), (42, 29), (38, 32), (34, 36), (30, 32), (24, 32), (20, 35), (17, 32)], shade=2, light=False)      # melted cheese
    a.shape('78c850', lambda d: [d.ellipse([10 + q * 6, 25 + (q + 1) % 2, 17 + q * 6, 30 + (q + 1) % 2], fill=1) for q in range(5)], shade=2, light=False)
    a.limb('fff0d0', [(28, 5), (28, 0)], 1)                                 # a flag on a toothpick
    poly(a, 'f05848', [(30, 0), (39, 0), (36, 2), (39, 5), (30, 5)], shade=0, light=False)
    a.shape('e09840', lambda d: (d.pieslice([10, 4, 45, 42], 180, 360, fill=1), d.rounded_rectangle([10, 20, 45, 27], 3, fill=1)), shade=3)      # top bun
    for x, y in ((20, 8), (26, 6), (33, 7), (14, 15), (39, 14), (13, 21), (40, 21)): dab(a, 'fff8e0', [x, y, x + 1, y + 1])
    person(a, 11, 'burger', flat)

def king(a, t, flat):
    """Reggie: king of a cardboard castle, in a paper crown."""
    poly(a, '289090', [(18, 24), (37, 24), (44, 46), (11, 46)], shade=4)   # robe, all stars
    for x, y in ((16, 40), (37, 38), (20, 33), (34, 44), (25, 43)): dab(a, 'ffe070', [x, y, x + 2, y], [x + 1, y - 1, x + 1, y + 1])
    box(a, '289090', [15, 9, 40, 32], 9, shade=3)
    sway = round(math.sin(t))
    a.shape('fff8f0', lambda d: (d.rounded_rectangle([15, 20, 40, 32], 6, fill=1), d.polygon([(18, 28), (37, 28), (31 + sway, 43), (26 + sway, 43)], fill=1)), shade=2)      # a beard of cotton wool
    for x, y in ((21, 33), (30, 32), (26, 36), (29, 39)): dab(a, 'd0c8d8', [x, y, x + 2, y])
    person(a, 13, 'king', flat)
    a.shape('fff8f0', lambda d: (d.ellipse([20, 26, 28, 31], fill=1), d.ellipse([27, 26, 35, 31], fill=1)), shade=0, light=False)     # moustache
    poly(a, 'ff88b0', [(15, 11), (15, 1), (20, 6), (24, 0), (28, 5), (32, 0), (36, 6), (41, 1), (41, 11)], shade=3)
    for x, c in ((18, 'ffe070'), (23, '80e0f0'), (28, 'ffe070'), (33, '80e0f0'), (37, 'ffe070')): dab(a, c, [x, 8, x + 1, 9])

def dolphin(a, t, flat):
    """Squeak: a dolphin on dry land, which explains the eyes."""
    wag = round(math.sin(t) * 2)
    poly(a, '4888d0', [(28, 38), (8, 42 + wag), (5, 48 + wag), (16, 47), (28, 44), (40, 47), (51, 48 - wag), (48, 42 - wag)], shade=2, light=False)     # tail
    poly(a, '4888d0', [(38, 15), (48, 18), (50, 26), (40, 27)], shade=2, light=False)      # fin
    box(a, '58a0e8', [14, 4, 41, 46], 12, shade=3)
    a.flat('e8f8ff', lambda d, c: d.rounded_rectangle([20, 30, 35, 45], 6, fill=c))
    for x in (17, 35): dab(a, 'ink', [x, 8, x + 2, 11]); dab(a, 'ffffff', [x, 8, x, 9])
    person(a, 15, 'dolphin', flat)
    a.shape('78b8f0', lambda d: d.rounded_rectangle([21, 8, 34, 15], 3, fill=1), shade=2, light=False); dab(a, 'ink', [23, 12, 32, 12], [22, 11, 22, 11], [33, 11, 33, 11])      # beak
    for x, h in ((24, 1), (31, 1), (27, 0)): dab(a, 'c8f0ff', [x, h + abs(wag) // 2, x + 1, h + 2])        # spray
    poly(a, 'ff6858', [(17, 31), (38, 31), (28, 38), (27, 38)], shade=2, light=False); box(a, 'ff6858', [26, 35, 29, 39], 1, shade=1, light=False)      # neckerchief

PEOPLE = {'bear': ('f8d0b0', 'c86830'), 'burger': ('a86c48', '382030'), 'king': ('f4c8a0', '805038'), 'dolphin': ('dca070', '302838')}      # skin, leg hair
# who: (drawing, sleeves, socks, shoes)
CAST = {'bear': (bear, '78b8e8', 'ffd040', 'ff90b0'), 'burger': (burger, 'f0b058', 'f05848', 'ffffff'), 'king': (king, '289090', 'ffffff', '8858c8'), 'dolphin': (dolphin, '58a0e8', 'ffffff', 'ffd040')}

def frame(name, pose):
    """pose 0 to 3 waddles toward you, 4 stands, 5 is flat out."""
    body, sleeve, sock, shoe = CAST[name]; skin, hair = PEOPLE[name]
    a = Art(); run = pose < 4; t = pose * math.pi / 2; sw = math.sin(t) if run else 0
    for side in (-1, 1):                                                   # bare shins, odd socks, trainers
        x = 27 + side * 6; up = max(0, round(side * sw * 4))
        a.limb(skin, [(x, 42), (x, 50 - up)], 5); dab(a, hair, [x - 1, 47 - up, x - 1, 47 - up]); dab(a, sock, [x - 2, 48 - up, x + 2, 50 - up])
        box(a, shoe, [x - 4 + (side > 0), 50 - up, x + 3 + (side > 0), 53 - up], 1, shade=2)
    def arm(side):
        y = 31 + round(side * sw * 3); x = 27.5 + side * 20
        if name == 'king': y += 2
        a.limb(sleeve, [(round(27.5 + side * 13), 31), (round(27.5 + side * 17), y - 1)], 5)
        box(a, skin, [round(x - 2.5), y - 7, round(x + 2), y - 1], 2, shade=1, light=False); dab(a, 'ink', [round(x), y - 7, round(x), y - 6])
    body(a, t if run else .6, pose == 5)
    arm(-1); arm(1)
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
    icon = rays(60, 60, 30, 34); icon.alpha_composite(frame('burger', 0), (2, 3))
    icon.resize((480, 480), 0).save(ROOT / 'app' / 'icon.png'); icon.resize((180, 180), 0).save(ROOT / 'app' / 'apple-icon.png')
    # link preview: 300 x 157.5, four times over
    im = rays(300, 158, 150, 100); d = ImageDraw.Draw(im)
    d.rectangle([0, 112, 300, 158], fill=rgb('d85038') + (255,))
    for y in (111, 127, 143): d.line([0, y, 300, y], fill=rgb('fff6e0') + (255,))
    for m, x, y in (('bear', 20, 82), ('burger', 90, 96), ('king', 160, 82), ('dolphin', 224, 96)): im.alpha_composite(frame(m, 0), (x, y))
    im = im.resize((1200, 632), 0).crop((0, 0, 1200, 630)); d = ImageDraw.Draw(im)
    from fontTools.ttLib import TTFont
    f = TTFont(ROOT / 'public/fonts/jersey.woff2'); f.flavor = None; path = tempfile.mktemp('.ttf'); f.save(path)
    def text(s, y, size, c, off):
        t = ImageFont.truetype(path, size); w = d.textlength(s, font=t)
        for o in range(off, -1, -2): d.text((600 - w / 2 + o, y + o), s, font=t, fill=INK if o else rgb(c), stroke_width=6, stroke_fill=INK)
    text('Fumble Cup', 20, 260, 'fff6e0', 12); text('Bet on the mess. 2 to 9 players.', 270, 72, 'ffffff', 4)
    im.convert('RGB').save(ROOT / 'public' / 'preview.png')
