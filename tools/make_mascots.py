"""Draws the four mascots, the app icon and the link preview. Run: python3 tools/make_mascots.py (needs Pillow)."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'public' / 'sprites'
hx = lambda s: tuple(int(s[i:i + 2], 16) for i in (0, 2, 4)) + (255,)
INK = hx('141428')
BASE = dict(k='141428', w='ffffff', y='f8d048', r='e84860', o='f08030', t='c88848')
# name: body, light, dark, then a drawing 16 wide. Everyone wears the same white trainers.
ART = {
 'toaster': ('e05040', 'ff9078', '982840', """
...ttt....ttt...
...tyt....tyt...
.aaaaaaaaaaaaaa.
abbbbbbbbbbbbbba
abaaaaaaaaaaaaad
aaaaaaaawwaawwad
aaaaaaaawkaawkad
aaaaaaaawkaawkad
aaaaaaaaaaaaaaad
aaaaaaaakaaaakad
addaaaaaakkkkaad
.dddddddddddddd."""),
 'duck': ('f8c830', 'fff090', 'c08020', """
.......aaaa.....
......aabaaa....
......aaawka....
......aaawkaooo.
......aaaaaaoooo
.......aaaaa....
aa....aaaaaa....
aaa..aaaaaaaa...
.aaaaaabbbbaaa..
.aaaaabbbbbbaa..
..daaaabbbbaaa..
...ddddddddd...."""),
 'cactus': ('48b868', 'a0f0a0', '207858', """
......ryyr......
.....rryyrr.....
.....aaaaaa.....
....abaaaaaa....
.aa.abawkawk.aa.
.aa.abawkawk.aa.
.aa.abaaaaaa.aa.
.aaaabaaaaaaaaa.
..aaabakkkkaaa..
....abaakkaa....
....abaaaaaa....
....ddaaaadd...."""),
 'jelly': ('5090f0', 'b0d8ff', '3050a8', """
.....aaaaaa.....
...aabbaaaaaa...
..abbaaaaaaaaa..
.abbaaaaaaaaaaa.
.abaaaawkaawkaa.
aaaaaaawkaawkaaa
aaaaaaaaaaaaaaaa
aaaaaaaaarrraaaa
dadadadadadadada
.b.a.b.a.b.a.b..
.b.a...a.b...b..
...a...a.....b.."""),
}
LEGS = ["....t......t....|....t......t....|....www....www..", "...tt.......tt..|..tt.........t..|..www........www"]
S = 20
def frame(name, legs):
    a, b, d, art = ART[name]
    rows = art.split() + LEGS[legs].split('|')
    assert len(rows) == 15 and all(len(r) == 16 for r in rows), (name, [len(r) for r in rows])
    pal = {k: hx(v) for k, v in {**BASE, 'a': a, 'b': b, 'd': d}.items()}
    px = {(x + 2, y + 4): pal[c] for y, r in enumerate(rows) for x, c in enumerate(r) if c != '.'}
    im = Image.new('RGBA', (S, S))
    for x, y in px:
        for q in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= q[0] < S and 0 <= q[1] < S: im.putpixel(q, INK)
    for q, c in px.items(): im.putpixel(q, c)
    return im
for m in ART:
    sheet = Image.new('RGBA', (S * 3, S))
    sheet.paste(frame(m, 0), (0, 0)); sheet.paste(frame(m, 1), (S, 0))
    flat = frame(m, 1).rotate(-90); low = flat.getbbox()[3]
    sheet.paste(flat, (S * 2, S - low))
    sheet.save(OUT / f'{m}.png')
    frame(m, 0).save(OUT / f'{m}-card.png')

icon = Image.new('RGBA', (24, 24), hx('2a8068'))
for y in range(24):
    for x in range(24):
        if (x // 4 + y // 4) % 2: icon.putpixel((x, y), hx('329478'))
icon.alpha_composite(frame('toaster', 1), (2, 2))
icon.resize((480, 480), 0).save(ROOT / 'app' / 'icon.png')
icon.resize((168, 168), 0).resize((180, 180), 0).save(ROOT / 'app' / 'apple-icon.png')

# link preview: 240 x 126, five times over
im = Image.new('RGBA', (240, 126), hx('1c1c40')); d = ImageDraw.Draw(im)
CROWD = ['e05040', 'f8c830', '48b868', '5090f0', 'e880b0', 'f0e8d8']
for row in range(6):
    for i in range(41):
        x, y = i * 6 - (row % 2) * 3, 44 + row * 5
        d.rectangle([x, y, x + 4, y + 5], fill=hx(CROWD[(i * 7 + row * 5) % 6])); d.rectangle([x + 1, y + 1, x + 3, y + 2], fill=hx('e8b890'))
d.rectangle([0, 0, 240, 52], fill=hx('1c1c40')); d.rectangle([0, 72, 240, 76], fill=INK); d.rectangle([0, 77, 240, 126], fill=hx('d86048'))
for y in (93, 109): d.line([0, y, 240, y], fill=hx('fff0d8'))
for x in range(4):
    for y in range(13): d.rectangle([212 + x * 4, 77 + y * 4, 215 + x * 4, 80 + y * 4], fill=hx('ffffff') if (x + y) % 2 else INK)
for m, x, y in (('duck', 26, 73), ('jelly', 76, 89), ('cactus', 126, 73), ('toaster', 176, 89)):
    im.alpha_composite(frame(m, 1), (x, y))
im = im.resize((1200, 630), 0); d = ImageDraw.Draw(im)
def text(s, y, size, c):
    # Press Start 2P, decoded from the site's own font file
    f = ImageFont.truetype(FONT, size); w = d.textlength(s, font=f)
    d.text((600 - w / 2 + 8, y + 8), s, font=f, fill=INK); d.text((600 - w / 2, y), s, font=f, fill=hx(c))
import tempfile
from fontTools.ttLib import TTFont
f = TTFont(ROOT / 'public/fonts/press-start.woff2'); f.flavor = None
FONT = tempfile.mktemp('.ttf'); f.save(FONT)
text('FUMBLE CUP', 60, 96, 'f8d048'); text('BET. TRIP. RACE. 2-9 PLAYERS', 190, 32, 'fff0d8')
im.convert('RGB').save(ROOT / 'public' / 'preview.png')
