"""Draws the mascot sprites. Run: python3 tools/make_sprites.py  (needs Pillow)

Each mascot has four 48x48 walk frames; frame 0 doubles as the idle pose.
Output in sprites/: <name>.png (idle), <name>_walk.png (192x48 strip),
<name>_walk.gif (8x preview), mascots_sheet.png (all strips) and preview.png.
"""
from pathlib import Path
from PIL import Image, ImageDraw

S = 48
OUT = Path(__file__).resolve().parent.parent / "sprites"
INK = "#1c1020"
WHITE = "#fcf8f0"


class Sprite:
    def __init__(self):
        self.im = Image.new("RGBA", (S, S))

    def part(self, draw, dy=0, outline=True):
        """Composite one shape layer, with a 1px ink outline around it."""
        layer = Image.new("RGBA", (S, S))
        d = ImageDraw.Draw(layer)
        d.fontmode = "1"
        draw(d)
        if dy:
            moved = Image.new("RGBA", (S, S))
            moved.paste(layer, (0, dy))
            layer = moved
        if outline:
            a = layer.getchannel("A")
            ink = Image.new("RGBA", (S, S), INK)
            for ox, oy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                m = Image.new("L", (S, S))
                m.paste(a, (ox, oy))
                self.im.paste(ink, (0, 0), m)
        self.im.alpha_composite(layer)


def px(d, color, *pts):
    d.point(pts, fill=color)


def eyes(d, x, y, gap=3):
    """The performer's eyes peeking out of the costume."""
    for ex in (x, x + gap):
        d.rectangle((ex, y, ex + 1, y + 1), fill=WHITE)
        px(d, INK, (ex + (ex == x), y + 1))


def legs(s, lift, lx, rx, top, leg, shade, shoe, shoe_hi, sock=None, w=5):
    for x, up, side in ((lx, lift[0], -1), (rx, lift[1], 1)):
        def f(d):
            d.rectangle((x, top, x + w - 1, 42), fill=leg)
            d.line((x + w - 1, top, x + w - 1, 42), fill=shade)
            if sock:
                d.rectangle((x, 38, x + w - 1, 42), fill=sock)
                d.line((x, 40, x + w - 1, 40), fill="#c8c0d0")
            a, b = (x - 2, x + w - 1) if side < 0 else (x, x + w + 1)
            d.rectangle((a, 43, b, 45), fill=shoe)
            d.point(((a, 43) if side < 0 else (b, 43)), fill=(0, 0, 0, 0))
            d.line((a + 1, 44, a + 2, 44), fill=shoe_hi)
        s.part(f, -up)


def bear(lift, bob, sw):
    R, D, H = "#f0481c", "#b82818", "#fc8848"
    P, PD, PH = "#8c3088", "#5c1c64", "#b454a8"
    s = Sprite()
    legs(s, lift, 15, 28, 34, R, D, "#4c2450", "#8c5c94", WHITE, 6)
    s.part(lambda d: (d.ellipse((13, 29, 34, 39), fill=R),
                      d.line((17, 38, 30, 38), fill=D)), bob)
    for x0, x1, pawx, dy in ((14, 8, 3, sw), (33, 39, 36, -sw)):
        def arm(d):
            d.line((x0, 23, x1, 22), fill=R, width=5)
            d.rectangle((pawx + 2, 14, pawx + 6, 23), fill=R)
            d.line((pawx + 6, 16, pawx + 6, 23), fill=D)
            d.rounded_rectangle((pawx, 9, pawx + 8, 15), 2, fill=R)
            px(d, H, *[(pawx + i, 10) for i in (1, 3, 5, 7)],
               *[(pawx + i, 11) for i in (1, 3, 5, 7)])
        s.part(arm, bob + dy)

    def shirt(d):
        d.polygon([(16, 19), (31, 19), (37, 21), (37, 26), (33, 26), (34, 33),
                   (13, 33), (14, 26), (10, 26), (10, 21)], fill=P)
        d.line((14, 33, 33, 33), fill=PD)
        d.line((32, 27, 33, 32), fill=PD)
        d.line((31, 27, 32, 32), fill=PD)
        d.line((10, 26, 13, 26), fill=WHITE)
        d.line((34, 26, 37, 26), fill=WHITE)
        d.line((15, 23, 15, 28), fill=PH)
        d.polygon([(18, 19), (29, 19), (24, 27), (23, 27)], fill=WHITE)
        d.polygon([(20, 19), (27, 19), (24, 25), (23, 25)], fill=D)
        d.rectangle((20, 20, 27, 22), fill=INK)
        eyes(d, 21, 21, 4)
    s.part(shirt, bob)

    def head(d):
        for x in (14, 28):
            d.ellipse((x, 2, x + 5, 7), fill=R)
            d.rectangle((x + 2, 4, x + 3, 5), fill=H)
        d.rounded_rectangle((15, 4, 32, 17), 5, fill=R)
        d.line((32, 9, 32, 13), fill=D)
        d.line((18, 5, 22, 5), fill=H)
        for x in (18, 26):
            d.rectangle((x, 7, x + 3, 10), fill=WHITE)
            d.rectangle((x + 1, 8, x + 2, 10), fill=INK)
        d.ellipse((17, 10, 30, 17), fill=H)
        d.rectangle((21, 10, 26, 12), fill="#7c1c28")
        px(d, "#d86468", (22, 10), (23, 10))
        d.line((19, 13, 28, 13), fill="#7c1c28")
        d.line((20, 14, 27, 14), fill="#7c1c28")
        d.line((21, 15, 26, 15), fill="#fc8c8c")
    s.part(head, bob)
    return s.im


def king(lift, bob, sw):
    M, MD, MH = "#a02030", "#681828", "#cc4040"
    G, GD = "#fcc020", "#d08010"
    F, FD, C, CD = "#fca850", "#e07830", "#f8e8b8", "#d8b880"
    s = Sprite()
    legs(s, lift, 17, 26, 36, "#6c3020", "#481c18", "#6c3020", "#a05838")

    def robe(d):
        d.polygon([(17, 23), (30, 23), (36, 28), (39, 43), (8, 43), (11, 28)], fill=M)
        d.polygon([(21, 24), (26, 24), (29, 43), (18, 43)], fill=MD)
        for a, b in (((20, 24), (16, 43)), ((27, 24), (31, 43))):
            d.line((*a, *b), fill=G, width=2)
        d.rectangle((8, 42, 17, 43), fill=G)
        d.rectangle((31, 42, 39, 43), fill=GD)
        d.line((13, 30, 11, 40), fill=MH)
        d.line((35, 30, 37, 40), fill=MD)
    s.part(robe, bob)

    def sceptre(d):
        d.line((34, 42, 41, 25), fill="#c86838", width=2)
        d.rectangle((38, 24, 44, 25), fill="#a04820")
        d.rectangle((39, 21, 43, 23), fill=G)
        px(d, WHITE, (40, 21))
        px(d, "#f0481c", (41, 20), (41, 19))
    s.part(sceptre, bob + sw)
    for x, dy in ((11, -sw), (34, sw)):
        s.part(lambda d: (d.rounded_rectangle((x, 30, x + 5, 35), 2, fill=C),
                          px(d, CD, (x + 1, 34), (x + 3, 34), (x + 5, 33))), bob + dy)

    def ruff(d):
        d.ellipse((7, 20, 40, 29), fill=C)
        d.arc((7, 20, 40, 29), 10, 170, fill=CD)
        px(d, CD, *[(x, 26) for x in range(12, 37, 4)], *[(x, 27) for x in range(12, 37, 4)])
    s.part(ruff, bob)

    def plumes(d):
        for m in (1, -1):  # left plume, then its mirror image
            for i, color in enumerate(("#8c3030", WHITE, "#8c3030", "#8c3030")):
                x = 15 + i if m == 1 else 32 - i
                d.line((x, 2, x + 3 * m, 9), fill=color)
    s.part(plumes, bob)

    def head(d):
        for pts in ([(16, 11), (11, 5), (20, 7)], [(31, 11), (36, 5), (27, 7)],
                    [(15, 11), (9, 10), (15, 15)], [(32, 11), (38, 10), (32, 15)],
                    [(15, 16), (10, 18), (16, 20)], [(32, 16), (37, 18), (31, 20)]):
            d.polygon(pts, fill=G)
        d.rounded_rectangle((15, 6, 32, 25), 6, fill="#e87020")
        d.rounded_rectangle((17, 9, 30, 25), 5, fill=F)
        d.polygon([(21, 8), (26, 8), (24, 11), (23, 11)], fill="#e87020")
        d.line((30, 14, 30, 21), fill=FD)
        for x in (18, 26):
            d.rectangle((x, 12, x + 3, 15), fill=WHITE)
            d.rectangle((x + 1, 13, x + 2, 15), fill=INK)
        d.rectangle((23, 14, 24, 18), fill="#f88ca0")
        px(d, "#d05c78", (24, 18))
        d.rounded_rectangle((19, 20, 28, 23), 1, fill=INK)
        eyes(d, 21, 21, 4)
    s.part(head, bob)
    return s.im


def hotdog(lift, bob, sw):
    R, D, H = "#d83820", "#a02018", "#f87850"
    B, BD, BH = "#f0a048", "#c87028", "#fcd090"
    J, JD = "#b02038", "#781830"
    s = Sprite()
    legs(s, lift, 16, 27, 36, "#f8e0a8", "#d8b070", "#d82820", "#fc8878")
    for x, dy, e in ((8, sw, -1), (35, -sw, 1)):
        def arm(d):
            d.rounded_rectangle((x, 18, x + 4, 29), 2, fill=J)
            d.line((x + 4, 20, x + 4, 29), fill=JD)
            g = x - 1
            d.rounded_rectangle((g, 30, g + 6, 35), 2, fill=WHITE)
            px(d, "#c0b8c8", (g + 2, 34), (g + 4, 34), (g + 2, 35), (g + 4, 35))
        s.part(arm, bob + dy)
    for x in (12, 27):
        s.part(lambda d: (d.rounded_rectangle((x, 10, x + 8, 38), 4, fill=B),
                          d.line((x + 1, 15, x + 1, 32), fill=BH),
                          d.line((x + 7, 14, x + 7, 35), fill=BD)), bob)

    def dog(d):
        d.rounded_rectangle((18, 2, 29, 40), 5, fill=R)
        d.line((29, 7, 29, 36), fill=D)
        d.line((28, 8, 28, 36), fill=D)
        d.line((19, 6, 19, 11), fill=H)
        for x in (19, 25):
            d.rectangle((x, 5, x + 2, 7), fill=WHITE)
            d.rectangle((x + 1, 6, x + 1, 7), fill=INK)
        d.line((21, 11, 26, 11), fill=INK)
        px(d, INK, (20, 10), (27, 10))
        y = 14
        # mustard: switchback runs joined at alternating ends
        for i in range(6):
            d.line((20, y, 27, y), fill="#fccc28")
            d.line((20, y + 1, 27, y + 1), fill="#e8a010")
            if i < 5:
                jx = 26 if i % 2 == 0 else 20
                d.rectangle((jx, y, jx + 1, y + 4), fill="#fccc28")
            y += 4
        d.rectangle((20, 18, 27, 21), fill=INK)
        eyes(d, 21, 19, 4)
    s.part(dog, bob)
    return s.im


def fish(lift, bob, sw):
    N, NH = "#242c54", "#4c5c94"
    Y, B, BD, BH = "#d8e060", "#3454c4", "#20307c", "#6c90f0"
    G, GD = "#80cc88", "#489464"
    s = Sprite()
    legs(s, lift, 16, 27, 35, G, GD, G, "#b8f0b0")
    for pts, dy in (([(12, 22), (6, 27), (4, 34), (9, 33), (14, 31)], sw),
                    ([(35, 22), (41, 27), (43, 34), (38, 33), (33, 31)], -sw)):
        s.part(lambda d: (d.polygon(pts, fill=N),
                          d.line((*pts[1], *pts[2]), fill=Y)), bob + dy)

    def body(d):
        d.ellipse((10, 19, 37, 40), fill=B)
        for j, y in enumerate((29, 33, 37)):
            for x in range(8 + 3 * (j % 2), 38, 6):
                if y == 37 and not 15 <= x <= 29:
                    continue
                d.arc((x, y - 4, x + 6, y), 0, 180, fill=BD)
                if 11 < x < 32:
                    px(d, BH, (x + 2, y - 2), (x + 3, y - 2))
    s.part(body, bob)

    def lure(d):
        d.line((24, 8, 24, 4), fill=N, width=2)
        d.line((25, 3, 30, 3), fill=N, width=2)
        d.ellipse((30, 2, 34, 6), fill="#f8f080")
        px(d, WHITE, (31, 3), (32, 3))
    s.part(lure, bob)

    def head(d):
        d.polygon([(20, 7), (27, 7), (34, 12), (38, 19), (37, 27), (33, 30),
                   (14, 30), (10, 27), (9, 19), (13, 12)], fill=N)
        d.line((14, 12, 20, 8), fill=NH)
        for x in (10, 33):
            d.ellipse((x, 11, x + 4, 15), fill="#f08828")
            d.rectangle((x + 2, 12, x + 3, 14), fill=INK)
        d.polygon([(19, 13), (28, 13), (33, 18), (35, 27), (32, 29),
                   (15, 29), (12, 27), (14, 18)], fill=Y)
        d.polygon([(20, 15), (27, 15), (31, 19), (33, 26), (31, 27),
                   (16, 27), (14, 26), (16, 19)], fill="#100c18")
        d.line((18, 19, 21, 16), fill="#48405c")
        eyes(d, 20, 21, 6)
    s.part(head, bob)
    return s.im


MASCOTS = {"bear": bear, "king": king, "hotdog": hotdog, "fish": fish}
# (left foot lift, right foot lift), body bob, arm swing
WALK = [((0, 0), 0, 0), ((3, 0), -1, 1), ((0, 0), 0, 0), ((0, 3), -1, -1)]


def main():
    OUT.mkdir(exist_ok=True)
    sheet = Image.new("RGBA", (S * 4, S * 4))
    preview = Image.new("RGBA", (S * 4 + 8, S + 8), "#38843c")
    for row, (name, fn) in enumerate(MASCOTS.items()):
        frames = [fn(*pose) for pose in WALK]
        strip = Image.new("RGBA", (S * 4, S))
        for i, f in enumerate(frames):
            strip.paste(f, (i * S, 0))
        frames[0].save(OUT / f"{name}.png")
        strip.save(OUT / f"{name}_walk.png")
        sheet.paste(strip, (0, row * S))
        preview.alpha_composite(frames[0], (4 + row * S, 4))
        big = []
        for f in frames:
            bg = Image.new("RGBA", (S, S), "#38843c")
            bg.alpha_composite(f)
            big.append(bg.convert("RGB").resize((S * 8, S * 8), Image.NEAREST))
        big[0].save(OUT / f"{name}_walk.gif", save_all=True, append_images=big[1:],
                    duration=140, loop=0)
    sheet.save(OUT / "mascots_sheet.png")
    preview.resize((preview.width * 8, preview.height * 8), Image.NEAREST).save(OUT / "preview.png")


if __name__ == "__main__":
    main()
