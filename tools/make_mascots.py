"""Draws the four mascots, the app icon and the link preview. Run: python3 tools/make_mascots.py (needs Pillow, fonttools, brotli).

Each is a cute costume with a face hole, and a grown adult very visibly inside it."""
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
    """The face hole, 22 by 20, and whoever is stuck in it."""
    skin, hair = PEOPLE[who]; dark = ''.join(f'{v:02x}' for v in mix(rgb(skin), (110, 30, 40), .35))
    a.flat('ink', lambda d, c: d.rounded_rectangle([16, y - 1, 39, y + 20], 9, fill=c))
    a.flat(skin, lambda d, c: d.rounded_rectangle([17, y, 38, y + 19], 8, fill=c))
    if who == 'bee':                                                       # a fringe
        dab(a, hair, [21, y, 34, y + 2], [19, y + 2, 24, y + 4], [31, y + 2, 36, y + 4], [18, y + 4, 19, y + 9], [36, y + 4, 37, y + 9])
    elif who == 'berry':                                                   # a big beard
        a.flat(hair, lambda d, c: d.rounded_rectangle([17, y + 10, 38, y + 19], 7, fill=c)); dab(a, skin, [21, y + 9, 34, y + 11]); dab(a, hair, [17, y + 7, 18, y + 12], [37, y + 7, 38, y + 12], [22, y + 11, 33, y + 12])
    elif who == 'frog': dab(a, hair, [20, y, 35, y + 1], [18, y + 2, 30, y + 3], [18, y + 4, 24, y + 4])
    else: dab(a, hair, [25, y, 27, y + 2], [28, y, 29, y + 3], [30, y, 30, y + 1])      # one last tuft
    for x in (21, 31):                                                     # eyes and brows
        if flat: cross(a, x, y + 5, 4, 'ink'); continue
        dab(a, 'ffffff', [x, y + 6, x + 3, y + 9]); dab(a, 'ink', [x + 1, y + 7, x + 2, y + 9])
        if who != 'bee': dab(a, hair, [x - 1, y + 4, x + 4, y + 4])
    if who == 'frog':                                                      # glasses
        for x in (19, 29): dab(a, 'ink', [x, y + 4, x + 7, y + 4], [x, y + 11, x + 7, y + 11], [x, y + 4, x, y + 11], [x + 7, y + 4, x + 7, y + 11])
        dab(a, 'ink', [27, y + 6, 28, y + 6])
    dab(a, dark, [27, y + 9, 28, y + 11], [26, y + 11, 26, y + 11])        # nose
    if who != 'frog': dab(a, 'f08880', [18, y + 10, 20, y + 11], [35, y + 10, 37, y + 11])
    m = y + 14
    if flat: dab(a, '702030', [25, m - 1, 30, m + 2])
    elif who == 'snag': dab(a, '702030', [22, m - 1, 33, m + 2]); dab(a, 'ffffff', [23, m - 1, 32, m])            # having the time of his life
    elif who == 'bee': dab(a, '902840', [24, m, 31, m], [23, m - 1, 23, m - 1], [32, m - 1, 32, m - 1])           # polite smile
    elif who == 'berry': dab(a, '702030', [24, m, 31, m + 2]); dab(a, 'ffffff', [25, m, 30, m])
    else: dab(a, 'ink', [23, m, 32, m + 2]); dab(a, 'ffffff', [24, m, 25, m + 2], [27, m, 28, m + 2], [30, m, 31, m + 2])      # gritted teeth

def snag(a, t, flat):
    """Snag: a sausage dog puppy in a bun."""
    flop = round(math.sin(t) * 2)
    box(a, 'd87850', [3, 33, 52, 40], 4, light=False); box(a, 'f8c878', [7, 29, 48, 38], 5)
    box(a, 'e09868', [10, 1, 45, 36], 13, shade=3)
    for side, x in ((-1, 5), (1, 42)): box(a, '985840', [x, 4 + side * flop, x + 8, 23 + side * flop], 4, shade=2)
    for x in (17, 34): dab(a, 'ink', [x, 5, x + 3, 9]); dab(a, 'ffffff', [x + 1, 6, x + 1, 6])
    a.flat('ink', lambda d, c: d.rounded_rectangle([24, 7, 31, 11], 2, fill=c)); dab(a, 'ffffff', [26, 8, 27, 8])
    person(a, 14, 'snag', flat)
    box(a, 'd87850', [8, 35, 47, 39], 2, light=False, shade=0); box(a, 'f8c878', [6, 38, 49, 45], 4)
    for k in range(9): dab(a, 'ffe850', [10 + k * 4, 35 + k % 2 * 2, 13 + k * 4, 36 + k % 2 * 2])

def bee(a, t, flat):
    """Honey: a bumblebee with felt wings."""
    flap = round(math.sin(t * 2 + 1) * 2)
    for b in ([0, 11 + flap, 16, 28 + flap], [39, 11 + flap, 55, 28 + flap]): ell(a, 'd8f0ff', b, shade=2)
    for side in (-1, 1):
        x = 27 + side * 8; a.limb('504058', [(x, 9), (x + side * 2, 4)], 2); ell(a, 'ff90b0', [x + side * 3 - 3, 0, x + side * 3 + 3, 6], shade=1, light=False)
    ell(a, 'ffd040', [7, 6, 48, 46], shade=4)
    for y in (36, 41):                                                     # stripes that follow the tummy
        for q in range(y, y + 3): h = round(20 * math.sqrt(max(0, 1 - ((q - 26) / 20) ** 2))); dab(a, '504058', [28 - h, q, 27 + h, q])
    person(a, 13, 'bee', flat)

def berry(a, t, flat):
    """Jam: a strawberry. A very large strawberry."""
    a.shape('f05068', lambda d: (d.rounded_rectangle([7, 7, 48, 32], 11, fill=1), d.polygon([(7, 24), (48, 24), (38, 43), (33, 46), (22, 46), (17, 43)], fill=1)), shade=4)
    for x, y in ((11, 17), (11, 26), (43, 17), (42, 26), (15, 34), (21, 38), (27, 41), (33, 38), (39, 34)): dab(a, 'ffe890', [x, y, x + 1, y + 2])
    person(a, 14, 'berry', flat)
    sway = round(math.sin(t))
    poly(a, '68c060', [(8, 9), (13, 4), (24, 3), (32, 3), (43, 4), (48, 9), (41, 9), (38, 14), (33, 9), (28, 13), (23, 9), (18, 14), (15, 9)], shade=2, light=False)
    a.limb('68c060', [(28, 4), (30 + sway, 1)], 3)

def frog(a, t, flat):
    """Lily: a frog in a flower crown."""
    for x in (8, 34):
        ell(a, '60c068', [x, 0, x + 13, 13], shade=2)
        fe = [x + 3, 3, x + 10, 10]; a.flat('ffffff', lambda d, c: d.ellipse(fe, fill=c)); dab(a, 'ink', [x + 5, 5, x + 8, 8]); dab(a, 'ffffff', [x + 5, 5, x + 5, 5])
    a.shape('60c068', lambda d: (d.ellipse([5, 7, 50, 38], fill=1), d.ellipse([9, 18, 46, 46], fill=1)), shade=4)
    a.flat('d8f4b0', lambda d, c: d.ellipse([15, 32, 40, 45], fill=c))
    person(a, 14, 'frog', flat)
    for x, c in ((20, 'ffa8c8'), (27, 'ffffff'), (34, 'ffa8c8')):          # the crown
        dab(a, 'ink', [x - 2, 8, x + 3, 12], [x - 1, 7, x + 2, 13]); dab(a, c, [x - 1, 9, x + 2, 11], [x, 8, x + 1, 12]); dab(a, 'ffd040', [x, 10, x + 1, 10])

PEOPLE = {'snag': ('f4c8a0', '805038'), 'bee': ('a86c48', '382030'), 'berry': ('f8d0b0', 'c86830'), 'frog': ('dca070', '302838')}      # skin, hair
# who: (drawing, sleeves, socks, trainers)
CAST = {'snag': (snag, 'e09868', 'ffffff', 'f05848'), 'bee': (bee, '504058', 'ffd040', '504058'), 'berry': (berry, 'f05068', '68c060', 'ffffff'), 'frog': (frog, '60c068', 'ff90b0', 'ffd040')}

def frame(name, pose):
    """pose 0 to 3 waddles toward you, 4 stands, 5 is flat out."""
    body, sleeve, sock, shoe = CAST[name]; skin, hair = PEOPLE[name]
    a = Art(); run = pose < 4; t = pose * math.pi / 2; sw = math.sin(t) if run else 0
    for side in (-1, 1):                                                   # bare shins, odd socks, trainers
        x = 27 + side * 8; up = max(0, round(side * sw * 4))
        a.limb(skin, [(x, 42), (x, 50 - up)], 5); dab(a, hair, [x - 1, 47 - up, x - 1, 47 - up]); dab(a, sock, [x - 2, 48 - up, x + 2, 50 - up])
        box(a, shoe, [x - 4, 50 - up, x + 4, 53 - up], 1, shade=2)
    def arm(side):
        y = 31 + round(side * sw * 3); x = 27.5 + side * 24
        if name == 'bee': y += 2
        a.limb(sleeve, [(round(27.5 + side * 17), 31), (round(27.5 + side * 21), y - 1)], 6)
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
