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

def ell(a, c, box, **k): a.shape(c, lambda d: d.ellipse(box, fill=1), **k)
def fe(a, c, box): a.flat(c, lambda d, q: d.ellipse(box, fill=q))
def fl(a, c, pts, w=1): a.flat(c, lambda d, q: d.line(pts, fill=q, width=w))
def eye(a, x, y, w, h, flat, look=(1, 0), lid=0, lidc='888888'):
    """A bulging eye, with a pupil that looks somewhere and a lid that droops by `lid` rows."""
    if flat:
        for c, o in (('ink', 1), ('ffffff', 0)): fl(a, c, [x + o, y + 1 + o, x + w + o, y + h - 1 + o], 2); fl(a, c, [x + w + o, y + 1 + o, x + o, y + h - 1 + o], 2)
        return
    fe(a, 'ink', [x - 1, y - 1, x + w + 1, y + h + 1]); fe(a, 'ffffff', [x, y, x + w, y + h])
    cx, cy = x + w // 2 + look[0], y + h // 2 + look[1]
    a.flat('ink', lambda d, q: d.rectangle([cx - 1, cy - 1, cx + 1, cy + 1], fill=q)); a.flat('ffffff', lambda d, q: d.point([cx - 1, cy - 1], fill=q))
    if lid: a.flat(lidc, lambda d, q: d.rectangle([x, y, x + w, y + lid], fill=q)); fl(a, 'ink', [x - 1, y + lid + 1, x + w + 1, y + lid + 1])

def snag(a, t, flat):
    """Snag: a sausage dog who climbed into a bun and has never been happier."""
    bob = round(math.sin(t * 2)); flap = round(math.sin(t) * 3)
    a.shape('9c5030', lambda d: d.line([(6, 30), (2, 24 - flap), (3, 19 - flap)], fill=1, width=3), depth=1)                          # tail
    a.shape('e8a850', lambda d: d.rounded_rectangle([5, 21 + bob, 40, 36 + bob], 7, fill=1), depth=4)                               # back of the bun
    for x, y in ((11, 24), (17, 23), (23, 25), (29, 23)): fl(a, 'fff0c8', [x, y + bob, x + 1, y + bob])
    a.shape('a85434', lambda d: d.rounded_rectangle([3, 27 + bob, 43, 39 + bob], 6, fill=1), depth=3)                               # dog
    a.shape('a85434', lambda d: d.line([(38, 32 + bob), (42, 20 + bob)], fill=1, width=10), depth=2)                               # neck
    zig = [(6 + k * 4, (30 if k % 2 else 34) + bob) for k in range(9)]
    a.flat('ffd830', lambda d, c: d.line(zig, fill=c, width=2, joint='curve'))
    a.shape('f0b860', lambda d: d.rounded_rectangle([5, 36 + bob, 40, 45 + bob], 5, fill=1), depth=3)                               # front of the bun
    a.shape('a85434', lambda d: d.rounded_rectangle([40, 15 + bob, 55, 23 + bob], 4, fill=1), depth=2)                             # long nose
    ell(a, 'a85434', [30, 5 + bob, 47, 22 + bob], depth=3)
    ell(a, '302030', [51, 13 + bob, 55, 17 + bob], outline=False, depth=1); fl(a, 'ink', [43, 21 + bob, 53, 21 + bob])
    a.shape('ff6890', lambda d: d.rounded_rectangle([44, 22 + bob, 48, 29 + bob + flap // 2], 2, fill=1), depth=1)                # tongue
    a.shape('703020', lambda d: d.polygon([(33, 8 + bob), (37, 9 + bob), (34 - flap, 23 + bob), (28 - flap, 25 + bob), (25 - flap, 20 + bob)], fill=1), depth=2)      # ear
    eye(a, 38, 5 + bob, 7, 9, flat, (1, 1))
    a.shape('e0442c', lambda d: d.line([(36, 25 + bob), (45, 27 + bob)], fill=1, width=3), depth=1); fe(a, 'ffd030', [41, 27 + bob, 44, 30 + bob])                    # collar

def ibis(a, t, flat):
    """Kevin: a bin chicken on the run with your chips. Regrets nothing."""
    bob = round(math.sin(t * 2))
    for k, q in enumerate(((1, 24), (0, 29), (3, 34))): a.shape('38304c', lambda d: d.polygon([(16, 27 + k * 2), (q[0], q[1]), (q[0] + 3, q[1] + 3), (16, 35)], fill=1), depth=1)
    ell(a, 'f4ecdc', [8, 22 + bob, 37, 43 + bob], depth=4)
    for x, y in ((13, 29), (18, 34), (24, 37), (17, 28), (23, 32), (29, 36)): fl(a, 'b8a890', [x, y + bob, x + 3, y + 2 + bob, x + 5, y + 1 + bob])
    a.shape('38304c', lambda d: d.line([(33, 30 + bob), (36, 22 + bob), (33, 14 + bob)], fill=1, width=6), depth=1)      # bald neck
    for y in (18, 21, 24, 27): fl(a, 'd06078', [33, y + bob, 36, y + bob])
    a.shape('38304c', lambda d: d.line([(37, 11 + bob), (45, 13 + bob), (50, 20 + bob), (51, 29 + bob)], fill=1, width=4, joint='curve'), depth=1)   # that beak
    ell(a, '484060', [25, 3 + bob, 41, 17 + bob], depth=3)
    for k, (dx, c) in enumerate(((-4, 'ffd850'), (0, 'f0b830'), (4, 'ffe080'))): a.shape(c, lambda d: d.line([(50, 27 + bob), (50 + dx, 35 + bob)], fill=1, width=2), depth=1)      # stolen chips
    eye(a, 30, 5 + bob, 8, 9, flat, (2, 2), 3, '706890')
    a.shape('ffe058', lambda d: (d.polygon([(23, 4 + bob), (31, 0 + bob), (40, 4 + bob), (38, 6 + bob), (31, 4 + bob), (25, 9 + bob), (22, 10 + bob)], fill=1)), depth=1)            # banana skin hat
    fl(a, '705020', [31, 0 + bob, 31, 1 + bob])

def bin_(a, t, flat):
    """Whiff: a wheelie bin. Something lives in there, and it likes racing."""
    gape = 5 if flat else round(3 + 2.5 * abs(math.sin(t)))
    for k, x in enumerate((6, 48)):                            # the smell
        for y in range(4, 18): a.flat('a8d040', lambda d, c: d.rectangle([x + round(math.sin(y / 2 + t + k) * 2), y, x + 1 + round(math.sin(y / 2 + t + k) * 2), y], fill=c)) if y % 7 else None
    a.shape('f0d020', lambda d: d.polygon([(8, 9 - gape), (44, 14 - gape * 2), (47, 17 - gape * 2), (47, 20 - gape * 2), (8, 14 - gape)], fill=1), depth=2)       # lid
    a.flat('241830', lambda d, c: d.polygon([(10, 15 - gape), (45, 21 - gape * 2), (45, 23), (10, 23)], fill=c))
    fl(a, 'ffffff', [14, 20, 12, 12]); fl(a, 'ffffff', [10, 15, 15, 14]); fl(a, 'ffffff', [11, 18, 16, 17])                                                     # fishbone
    eye(a, 21, 13, 7, 8, flat, (1, 0), 2, '8848a0'); eye(a, 32, 12, 9, 9, flat, (2, 1), 2, '8848a0')
    a.shape('48a840', lambda d: d.polygon([(9, 23), (46, 23), (42, 47), (13, 47)], fill=1), depth=4)
    a.shape('48a840', lambda d: d.rounded_rectangle([7, 21, 48, 25], 1, fill=1), depth=1)
    a.shape('e85890', lambda d: d.rounded_rectangle([25, 22, 34, 36 + gape], 4, fill=1), depth=2); fl(a, 'b03068', [29, 24, 29, 33 + gape])                       # tongue
    for x in range(14, 46, 5):
        if not 22 < x < 36: a.flat('fff8d8', lambda d, c: d.polygon([(x - 2, 21), (x + 2, 21), (x, 25)], fill=c))
    a.flat('fff8d8', lambda d, c: d.rectangle([15, 32, 23, 38], fill=c)); fl(a, 'e0442c', [16, 33, 22, 37]); fl(a, 'e0442c', [22, 33, 16, 37])
    ell(a, '403850', [8, 41, 17, 50], depth=2); fe(a, 'c8c0d0', [11, 44, 14, 47])

def disco(a, t, flat):
    """Boogie: a mirror ball who has not been home since 1977."""
    R, cx, cy = 18, 28, 21
    ell(a, 'b8b8e0', [cx - R, cy - R, cx + R, cy + R], depth=5)
    tones = ['ffffff', 'e0d8ff', 'a898e8', '8878d0', 'ff90d0', '80e8f0', 'c8c0f0', 'fff0a0']
    spin = round(t * 2 / math.pi)
    for r in range(-4, 4):                                     # mirrors, narrower toward the edge
        y0, y1 = cy + R * math.sin(r * math.pi / 8.4), cy + R * math.sin((r + 1) * math.pi / 8.4)
        half = math.sqrt(max(0, R * R - max(abs(y0 - cy), abs(y1 - cy)) ** 2)) - 1
        for c in range(-4, 4):
            x0, x1 = cx + half * math.sin(c * math.pi / 8.4), cx + half * math.sin((c + 1) * math.pi / 8.4)
            if x1 - x0 > 1.6 and y1 - y0 > 1.6:
                n = (r * 5 + (c + spin) * 3 + (r * c) % 4) % 8; shade = (c + r) > 2
                a.flat('7868b8' if shade and n > 1 else tones[n], lambda d, q: d.rectangle([x0 + 1, y0 + 1, x1 - 1, y1 - 1], fill=q))
    for x in (14, 29):                                         # star shades
        pts = [(x + 7 + math.cos(k * math.pi / 5 - math.pi / 2) * (9 if k % 2 == 0 else 4.5), 17 + math.sin(k * math.pi / 5 - math.pi / 2) * (9 if k % 2 == 0 else 4.5)) for k in range(10)]
        a.shape('ff4898', lambda d: d.polygon(pts, fill=1), depth=2)
        if flat: fl(a, 'ink', [x + 4, 14, x + 10, 20], 2); fl(a, 'ink', [x + 10, 14, x + 4, 20], 2)
        else: fe(a, '40184c', [x + 4, 14, x + 10, 20]); fl(a, 'ffffff', [x + 5, 17, x + 7, 15])
    a.shape('5c3018', lambda d: (d.pieslice([17, 23, 30, 35], 180, 360, fill=1), d.pieslice([28, 23, 41, 35], 180, 360, fill=1), d.rectangle([16, 28, 19, 31], fill=1), d.rectangle([39, 28, 42, 31], fill=1)), depth=2)     # the moustache
    fe(a, 'ink', [24, 30, 35, 36]); a.flat('ffffff', lambda d, c: d.rectangle([26, 31, 33, 32], fill=c))
    a.flat('ffd030', lambda d, c: d.rectangle([27, 1, 30, 3], fill=c))

# who: (drawing, arms, legs, trainers)
CAST = {'snag': (snag, None, '9c5030', 'ffffff'), 'ibis': (ibis, None, '584868', 'f0583c'), 'bin': (bin_, '8848a0', '8848a0', 'ffd030'), 'disco': (disco, '8858e0', '8858e0', 'ffd030')}
HIP = {'snag': 44, 'ibis': 41, 'bin': 46, 'disco': 38}

def frame(name, pose):
    """pose 0 to 3 runs, 4 stands, 5 is flat out."""
    body, sleeve, tights, shoe = CAST[name]
    a = Art(); hip = HIP[name]; ph = pose * math.pi / 2; run = pose < 4
    def leg(t, x, tone):
        sw = math.sin(t) if run else 0; lift = max(0, math.cos(t)) * 5 if run else 0
        fx, fy = x + round(sw * (5 if name == 'snag' else 10)), 51 - round(lift)
        knee = (x + round(sw * 5) + (2 if run else 0), (hip + fy) // 2)
        if name == 'disco':                                    # flares and platforms
            a.limb(tone, [(x, hip), knee], 5); a.shape(tone, lambda d: d.polygon([(knee[0] - 2, knee[1]), (knee[0] + 2, knee[1]), (fx + 6, fy - 1), (fx - 5, fy - 1)], fill=1), depth=2)
            a.shape(shoe, lambda d: d.rectangle([fx - 3, fy, fx + 6, fy + 3], fill=1), depth=1); return
        a.limb(tone, [(x, hip), knee, (fx, fy)], 2 if name == 'ibis' else 4)
        a.shape(shoe, lambda d: d.rounded_rectangle([fx - 3, fy - 1, fx + 6, fy + 3], 2, fill=1), depth=1); fl(a, 'ffffff' if shoe != 'ffffff' else 'e0442c', [fx - 3, fy + 3, fx + 6, fy + 3])
    def arm(t, x, side, tone):
        if not sleeve: return
        sw = math.sin(t) if run else 0
        if name == 'disco': elbow, hand = (x + side * 5, 29), ((x + side * 7, 15 + round(sw * 4)) if side > 0 else (x - 6, 38 + round(sw * 3)))    # always mid-dance
        else: elbow, hand = (x + side * 3, 34), (x + side * 4 + round(sw * 5), 40 - round(abs(sw) * 6))
        a.limb(tone, [(x, 28), elbow, hand], 3); ell(a, 'ffffff', [hand[0] - 3, hand[1] - 3, hand[0] + 2, hand[1] + 2], depth=1)
        if name == 'disco' and side > 0: a.limb('ffffff', [(hand[0], hand[1] - 3), (hand[0] + 1, hand[1] - 6)], 2)
    dark = lambda c: ''.join(f'{v:02x}' for v in mix(rgb(c), (40, 10, 60), .3))
    mid = 24 if name == 'ibis' else 28
    if name != 'disco': arm(ph, 45, 1, dark(sleeve) if sleeve else '')
    if name == 'snag':                                         # four legs, galloping
        for t, x, c in ((ph + math.pi, 17, dark(tights)), (ph, 37, dark(tights)), (ph, 11, tights), (ph + math.pi, 31, tights)): leg(t, x, c)
    else: leg(ph + math.pi, mid + 4, dark(tights)); leg(ph, mid - 4, tights)
    body(a, ph if run else .6, pose == 5)
    if name == 'disco': arm(ph, 45, 1, sleeve)
    arm(ph + math.pi, 11, -1, sleeve)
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
