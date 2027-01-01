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
        look = {'snag': (2, 2), 'bee': (3, 2), 'berry': (2 - side, 3), 'frog': (2, 1)}[who]
        dab(a, 'ink', [x + look[0], y + 5 + look[1], x + look[0] + 1, y + 7 + look[1]])
        if who == 'berry': dab(a, '1c1020', [x, y + 5, x + 4, y + 6])      # not amused
        if who == 'bee': dab(a, '1c1020', [x if side < 0 else x + 4, y + 5, x if side < 0 else x + 4, y + 5])
        if who == 'frog': dab(a, 'ffffff', [x + 1, y + 4, x + 3, y + 4], [x + 1, y + 11, x + 3, y + 11])      # wide with panic

def snag(a, t, flat):
    """Snag: a long sausage dog, standing up, with a bun round the waist."""
    flop = round(math.sin(t) * 2)
    box(a, 'f8c878', [9, 31, 46, 38], 4)
    box(a, 'e09868', [14, 1, 41, 45], 11, shade=3)
    for side, x in ((-1, 9), (1, 39)): box(a, '985840', [x, 4 + side * flop, x + 7, 24 + side * flop], 3, shade=2)
    for x in (19, 33): dab(a, 'ink', [x, 5, x + 3, 9]); dab(a, 'ffffff', [x + 1, 6, x + 1, 6])
    a.flat('ink', lambda d, c: d.rounded_rectangle([24, 7, 31, 11], 2, fill=c)); dab(a, 'ffffff', [26, 8, 27, 8])
    person(a, 14, 'snag', flat)
    box(a, 'd87850', [10, 33, 45, 36], 1, light=False, shade=0); box(a, 'f8c878', [8, 36, 47, 42], 3)
    for k in range(8): dab(a, 'ffe850', [12 + k * 4, 33 + k % 2 * 2, 15 + k * 4, 34 + k % 2 * 2])

def bee(a, t, flat):
    """Honey: a long thin bee with felt wings."""
    flap = round(math.sin(t * 2 + 1) * 2)
    for b in ([3, 10 + flap, 17, 29 + flap], [38, 10 + flap, 52, 29 + flap]): ell(a, 'd8f0ff', b, shade=2)
    for side in (-1, 1):
        x = 27 + side * 6; a.limb('504058', [(x, 8), (x + side * 2, 4)], 2); ell(a, 'ff90b0', [x + side * 3 - 3, 0, x + side * 3 + 3, 6], shade=1, light=False)
    box(a, 'ffd040', [14, 6, 41, 46], 12, shade=3)
    for y, x in ((29, 14), (35, 14), (41, 18)): dab(a, '504058', [x, y, 55 - x, y + 2])
    person(a, 11, 'bee', flat)

def berry(a, t, flat):
    """Jam: one of those long strawberries."""
    a.shape('f05068', lambda d: (d.rounded_rectangle([13, 6, 42, 32], 9, fill=1), d.polygon([(13, 24), (42, 24), (36, 42), (32, 47), (23, 47), (19, 42)], fill=1)), shade=3)
    for x, y in ((15, 17), (15, 26), (39, 17), (39, 26), (18, 33), (24, 32), (30, 32), (36, 33), (21, 39), (27, 37), (33, 39), (27, 43)): dab(a, 'ffe890', [x, y, x + 1, y + 2])
    person(a, 14, 'berry', flat)
    sway = round(math.sin(t))
    poly(a, '68c060', [(11, 9), (17, 4), (24, 3), (32, 3), (38, 4), (44, 9), (39, 9), (36, 14), (32, 9), (28, 13), (23, 9), (19, 14), (16, 9)], shade=2, light=False)
    a.limb('68c060', [(28, 4), (30 + sway, 1)], 3)

def frog(a, t, flat):
    """Lily: a lanky frog in a flower crown."""
    for x in (12, 32):
        ell(a, '60c068', [x, 0, x + 11, 12], shade=2)
        fe = [x + 2, 2, x + 9, 9]; a.flat('ffffff', lambda d, c: d.ellipse(fe, fill=c)); dab(a, 'ink', [x + 4, 4, x + 7, 7]); dab(a, 'ffffff', [x + 4, 4, x + 4, 4])
    box(a, '60c068', [13, 7, 42, 46], 11, shade=3)
    a.flat('d8f4b0', lambda d, c: d.rounded_rectangle([19, 31, 35, 45], 6, fill=c))
    person(a, 14, 'frog', flat)
    for x, c in ((21, 'ffa8c8'), (27, 'ffffff'), (33, 'ffa8c8')):          # the crown
        dab(a, 'ink', [x - 2, 8, x + 3, 12], [x - 1, 7, x + 2, 13]); dab(a, c, [x - 1, 9, x + 2, 11], [x, 8, x + 1, 12]); dab(a, 'ffd040', [x, 10, x + 1, 10])

PEOPLE = {'snag': ('f4c8a0', '805038'), 'bee': ('a86c48', '382030'), 'berry': ('f8d0b0', 'c86830'), 'frog': ('dca070', '302838')}      # skin, hair
# who: (drawing, sleeves, socks, trainers)
CAST = {'snag': (snag, 'e09868', 'ffffff', 'f05848'), 'bee': (bee, '504058', 'ffd040', '504058'), 'berry': (berry, 'f05068', '68c060', 'ffffff'), 'frog': (frog, '60c068', 'ff90b0', 'ffd040')}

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
        if name == 'bee': y += 2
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
    icon = rays(60, 60, 30, 34); icon.alpha_composite(frame('bee', 0), (2, 3))
    icon.resize((480, 480), 0).save(ROOT / 'app' / 'icon.png'); icon.resize((180, 180), 0).save(ROOT / 'app' / 'apple-icon.png')
    # link preview: 300 x 157.5, four times over
    im = rays(300, 158, 150, 100); d = ImageDraw.Draw(im)
    d.rectangle([0, 112, 300, 158], fill=rgb('d85038') + (255,))
    for y in (111, 127, 143): d.line([0, y, 300, y], fill=rgb('fff6e0') + (255,))
    for m, x, y in (('snag', 20, 82), ('bee', 90, 96), ('berry', 160, 82), ('frog', 224, 96)): im.alpha_composite(frame(m, 0), (x, y))
    im = im.resize((1200, 632), 0).crop((0, 0, 1200, 630)); d = ImageDraw.Draw(im)
    from fontTools.ttLib import TTFont
    f = TTFont(ROOT / 'public/fonts/jersey.woff2'); f.flavor = None; path = tempfile.mktemp('.ttf'); f.save(path)
    def text(s, y, size, c, off):
        t = ImageFont.truetype(path, size); w = d.textlength(s, font=t)
        for o in range(off, -1, -2): d.text((600 - w / 2 + o, y + o), s, font=t, fill=INK if o else rgb(c), stroke_width=6, stroke_fill=INK)
    text('Fumble Cup', 20, 260, 'fff6e0', 12); text('Bet on the mess. 2 to 9 players.', 270, 72, 'ffffff', 4)
    im.convert('RGB').save(ROOT / 'public' / 'preview.png')
