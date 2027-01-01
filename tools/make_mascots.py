"""Draws the four mascots, the app icon and the link preview. Run: python3 tools/make_mascots.py (needs Pillow, fonttools, brotli).

Each is a performer in a foam suit: shapes are laid over one another, and every shape is lit from the top left."""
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
def eye(a, x, y, w, h, flat, look=0):
    """The costume's own eye: blank, painted on and slightly too big."""
    dab(a, 'ink', [x - 1, y - 1, x + w, y + h])
    if flat: cross(a, x + w // 2 - 3, y + h // 2 - 2); return
    dab(a, 'ffffff', [x, y, x + w - 1, y + h - 1]); dab(a, 'ink', [x + w // 2 - 1 + look, y + h // 2 - 1, x + w // 2 + 1 + look, y + h - 2])
def peek(a, x, y, flat, gap=8):
    """The person inside, who did not read the contract."""
    for k in (0, gap):
        if flat: dab(a, 'ffffff', [x + k, y + 1, x + k + 3, y + 1])
        else: dab(a, 'ffffff', [x + k, y, x + k + 3, y + 2]); dab(a, 'ink', [x + k + 2, y + 1, x + k + 3, y + 2])

def snag(a, t, flat):
    """Snag: a sausage dog wearing a bun like a rubber ring."""
    box(a, 'b05830', [1, 32, 54, 39], 3)                                   # the sausage, out both sides
    box(a, 'f0b050', [7, 27, 48, 34], 4); dab(a, 'ffe8b0', [13, 29, 14, 29], [20, 30, 21, 30], [36, 29, 37, 29])
    box(a, 'b05830', [6, 33, 49, 38], 1, light=False)
    for k in range(10): dab(a, 'ffd030', [7 + k * 4, 34 + k % 2 * 2, 10 + k * 4, 35 + k % 2 * 2])
    box(a, 'f0b050', [6, 38, 49, 46], 4)
    box(a, 'b05830', [15, 2, 40, 28], 8)
    flop = round(math.sin(t) * 2)
    box(a, '703020', [8, 5 + flop, 16, 25 + flop], 4); box(a, '703020', [39, 5 - flop, 47, 25 - flop], 4)
    eye(a, 19, 7, 6, 7, flat, 1); eye(a, 30, 7, 6, 7, flat, -1)
    box(a, 'e0a070', [18, 15, 37, 26], 4); box(a, '302838', [24, 14, 31, 17], 1, light=False)
    dab(a, 'ink', [20, 20, 35, 25]); peek(a, 22, 21, flat)
    box(a, 'ff6890', [25, 26, 30, 31], 1, shade=2, light=False)

def ibis(a, t, flat):
    """Kevin: a bin chicken, off with your chips."""
    bob = round(abs(math.sin(t)) * 2)
    poly(a, '383050', [(14, 40), (4, 46), (12, 47), (28, 44), (44, 47), (52, 46), (42, 40)])
    a.shape('f4ecdc', lambda d: (d.ellipse([10, 20, 45, 47], fill=1), d.polygon([(18, 18), (37, 18), (43, 30), (12, 30)], fill=1)), shade=4)
    dab(a, 'c8b8a0', [17, 39, 20, 39], [23, 42, 26, 42], [33, 41, 36, 41], [15, 35, 17, 35])
    for y in (16, 19): box(a, 'd86080', [20, y, 35, y + 3], 1, light=False)
    box(a, '484068', [17, 3 - bob // 2, 38, 17], 6)
    eye(a, 19, 7, 6, 5, flat, 1); eye(a, 31, 7, 6, 5, flat, -1)
    if not flat: dab(a, '282040', [18, 5, 25, 7], [30, 5, 37, 7])          # unimpressed
    dab(a, 'ink', [16, 25, 39, 32]); peek(a, 18, 27, flat, 15)
    a.shape('282040', lambda d: d.polygon([(25, 12), (31, 12), (31, 26), (29, 35), (25, 39), (23, 38), (26, 32)], fill=1), shade=2)
    poly(a, 'ffd838', [(16, 7), (19, 2), (26, 0), (30, 0), (37, 2), (40, 8), (36, 6), (32, 4), (28, 8), (24, 4), (20, 6)], light=False); dab(a, '705020', [27, 0, 29, 1])

def bin_(a, t, flat):
    """Whiff: a wheelie bin with somebody in it."""
    gape = 4 if flat else round(2 + 3 * abs(math.sin(t)))
    for x in (6, 49):                                                      # the smell
        for y in range(2, 16): dab(a, '90c828', [x + round(math.sin(y / 2 + t) * 1.5), y, x + 1 + round(math.sin(y / 2 + t) * 1.5), y])
    dab(a, 'ink', [12, 9, 43, 24]); peek(a, 20, 14, flat, 12)
    dab(a, 'ffffff', [14, 20, 17, 20], [15, 18, 15, 22], [39, 18, 41, 19])
    poly(a, '88c838', [(8, 21), (47, 21), (42, 47), (13, 47)], shade=4); box(a, '88c838', [7, 20, 48, 25], 1)
    for x in (12, 18, 36, 42): a.flat('fff8d8', lambda d, c: d.polygon([(x - 2, 21), (x + 2, 21), (x, 25)], fill=c))
    eye(a, 15, 29, 8, 8, flat, 1); eye(a, 32, 27, 9, 10, flat, -1)
    box(a, 'ff5890', [24, 22, 31, 37 + gape], 3, shade=2); dab(a, 'b83068', [27, 25, 27, 34 + gape])
    dab(a, '508028', [18, 41, 37, 42], [20, 44, 35, 44])
    poly(a, 'f07828', [(7, 9 - gape), (15, 5 - gape), (41, 5 - gape), (48, 9 - gape), (48, 12 - gape), (7, 12 - gape)])
    for x in (9, 40): box(a, '383050', [x, 43, x + 6, 50], 2, light=False)

def disco(a, t, flat):
    """Boogie: a mirror ball who has not been home since 1977."""
    ell(a, 'c0b8f0', [8, 2, 47, 41], shade=5)
    tones = ['ffffff', 'e8e0ff', '9080d0', 'ff90d0', '80e8f0', 'c0b8f0', 'fff0a0']; spin = round(t * 2 / math.pi)
    for r in range(6):                                                     # mirrors
        y = 5 + r * 6; half = math.sqrt(max(0, 19 ** 2 - max(abs(y - 21), abs(y + 5 - 21)) ** 2))
        for c in range(6):
            x = 11 + c * 6
            if 27.5 - half <= x and x + 4 <= 27.5 + half: dab(a, tones[(r * 3 + (c + spin) * 2 + r * c) % 7], [x, y, x + 4, y + 4])
    for x in (12, 29):                                                     # star shades
        pts = [(x + 7 + math.cos(k * math.pi / 5 - math.pi / 2) * (9 if k % 2 == 0 else 5), 16 + math.sin(k * math.pi / 5 - math.pi / 2) * (9 if k % 2 == 0 else 5)) for k in range(10)]
        poly(a, 'ff4898', pts, light=False); dab(a, '40184c', [x + 4, 13, x + 10, 18]); cross(a, x + 4, 13) if flat else dab(a, 'ffffff', [x + 5, 14, x + 6, 15])
    dab(a, 'ink', [18, 28, 37, 36]); peek(a, 20, 31, flat, 12)
    a.shape('703818', lambda d: (d.pieslice([13, 21, 29, 34], 180, 360, fill=1), d.pieslice([26, 21, 42, 34], 180, 360, fill=1), d.rectangle([11, 26, 15, 30], fill=1), d.rectangle([40, 26, 44, 30], fill=1)), shade=2)
    box(a, 'ffd030', [25, 0, 30, 2], light=False)

# who: (drawing, arms, legs, shoes, hip)
CAST = {'snag': (snag, 'b05830', 'f4f0e8', 'e0442c', 46), 'ibis': (ibis, 'f4ecdc', '383050', 'f0583c', 46), 'bin': (bin_, '8848a0', '8848a0', 'ffd030', 46), 'disco': (disco, '8858e0', '8858e0', 'ffd030', 40)}

def frame(name, pose):
    """pose 0 to 3 waddles toward you, 4 stands, 5 is flat out."""
    body, sleeve, tights, shoe, hip = CAST[name]
    a = Art(); run = pose < 4; t = pose * math.pi / 2; sw = math.sin(t) if run else 0
    for side in (-1, 1):
        x = 28 + side * 8; up = max(0, round(side * sw * 5))
        a.limb(tights, [(x, hip), (x, 50 - up)], 5)
        if name == 'disco': poly(a, tights, [(x - 2, 42 - up), (x + 2, 42 - up), (x + 5, 50 - up), (x - 5, 50 - up)], light=False)
        box(a, shoe, [x - 4 + side, 50 - up, x + 4 + side, 53 - up], 1, shade=2)
    def arm(side):
        lift = round(side * sw * 4)
        if name == 'snag': pts = [(28 + side * 20, 28), (28 + side * 24, 22 + lift)]
        elif name == 'ibis': pts = [(28 + side * 16, 30), (28 + side * 22, 36 + lift)] if side < 0 else [(44, 30), (50, 23 + lift)]
        elif name == 'bin': pts = [(28 + side * 20, 32), (28 + side * 24, 27 + lift)] if side < 0 else [(47, 32), (51, 38 + lift)]
        else: pts = [(8, 27), (4, 35 + lift)] if side < 0 else [(47, 23), (51, 13 + lift)]
        a.limb(sleeve, pts, 5); x, y = pts[-1]
        if name == 'ibis':
            if side > 0:                                                   # the chips
                for k, c in ((-3, 'ffd850'), (0, 'ffe890'), (3, 'f0b830')): box(a, c, [x + k - 1, y - 9 - k % 2 * 2, x + k, y - 2], light=False, shade=0)
                box(a, 'e0442c', [x - 4, y - 4, x + 3, y + 3], 1, light=False)
            return
        box(a, 'ffffff', [x - 3, y - 3, x + 2, y + 2], 2, light=False, shade=2)
        if name == 'disco' and side > 0: box(a, 'ffffff', [x - 1, y - 8, x, y - 3], light=False, shade=0)
    arm(-1)
    if name == 'snag': arm(1)
    body(a, t if run else .6, pose == 5)
    if name != 'snag': arm(1)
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
    icon = rays(60, 60, 30, 34); icon.alpha_composite(frame('ibis', 0), (2, 3))
    icon.resize((480, 480), 0).save(ROOT / 'app' / 'icon.png'); icon.resize((180, 180), 0).save(ROOT / 'app' / 'apple-icon.png')
    # link preview: 300 x 157.5, four times over
    im = rays(300, 158, 150, 100); d = ImageDraw.Draw(im)
    d.rectangle([0, 112, 300, 158], fill=rgb('d85038') + (255,))
    for y in (111, 127, 143): d.line([0, y, 300, y], fill=rgb('fff6e0') + (255,))
    for m, x, y in (('snag', 20, 82), ('ibis', 90, 96), ('bin', 160, 82), ('disco', 224, 96)): im.alpha_composite(frame(m, 0), (x, y))
    im = im.resize((1200, 632), 0).crop((0, 0, 1200, 630)); d = ImageDraw.Draw(im)
    from fontTools.ttLib import TTFont
    f = TTFont(ROOT / 'public/fonts/jersey.woff2'); f.flavor = None; path = tempfile.mktemp('.ttf'); f.save(path)
    def text(s, y, size, c, off):
        t = ImageFont.truetype(path, size); w = d.textlength(s, font=t)
        for o in range(off, -1, -2): d.text((600 - w / 2 + o, y + o), s, font=t, fill=INK if o else rgb(c), stroke_width=6, stroke_fill=INK)
    text('Fumble Cup', 20, 260, 'fff6e0', 12); text('Bet on the mess. 2 to 9 players.', 270, 72, 'ffffff', 4)
    im.convert('RGB').save(ROOT / 'public' / 'preview.png')
