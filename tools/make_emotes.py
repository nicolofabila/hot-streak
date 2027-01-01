"""Draws the six quick reactions: the person inside Snag pulling faces. Run: python3 tools/make_emotes.py (needs Pillow)."""
from pathlib import Path
from PIL import Image
OUT = Path(__file__).resolve().parent.parent / 'public' / 'sprites'
hx = lambda s: tuple(int(s[i:i + 2], 16) for i in (0, 2, 4)) + (255,)
PAL = {k: hx(v) for k, v in dict(k='141428', a='f4c8a0', b='d88850', d='985840', w='ffffff', t='e0a020', y='ffd030', c='70c8ff', p='ff78b0', m='701830').items()}
HEAD = ["....bbbbbbbb....", "..bbaaaaaaaabb..", ".ddaaaaaaaaaadd."] + ["dddaaaaaaaaaaddd"] * 7 + ["dd.aaaaaaaaaa.dd", "...aaaaaaaaaa...", "....aaaaaaaa...."]
# 12 x 9 face, laid over the body
FACES = {
 'laugh': "............ ..k......k.. .k.k....k.k. ............ .kkkkkkkkkk. .kwwwwwwwwk. ..kmmmmmmk.. ...kmppmk... ....kkkk....",
 'groan': "............ ............ .kkkk..kkkk. ..kk....kk.. ............ ............ ...kkkkkk... ............ ............",
 'shock': "..www..www.. .wwwwwwwwww. .wwkw..wkww. .wwww..wwww. ..ww....ww.. .....kk..... ....kmmk.... ....kmmk.... .....kk.....",
 'cry': "............ .kk......kk. ...kk..kk... .ccc....ccc. .cc......cc. .cc......cc. .cc.kkkk.cc. .cck....kcc. .cc......cc.",
 'rage': ".kk......kk. ..kkk..kkk.. ..wkk..kkw.. ..ww....ww.. ............ ..kkkkkkkk.. ..kwkwkwkk.. ..kkwkwkwk.. ..kkkkkkkk..",
 'love': ".pp.pppp.pp. pppppppppppp pppppppppppp .pppp..pppp. ..pp....pp.. ............ ..k......k.. ...k....k... ....kkkk....",
}
for name, art in FACES.items():
    face = art.split()
    assert len(face) == 9 and all(len(r) == 12 for r in face), name
    px = {(x + 1, y + 1): PAL[c] for y, r in enumerate(HEAD) for x, c in enumerate(r) if c != '.'}
    px |= {(x + 3, y + 5): PAL[c] for y, r in enumerate(face) for x, c in enumerate(r) if c != '.'}
    im = Image.new('RGBA', (18, 18))
    for x, y in px:
        for q in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)): im.putpixel(q, PAL['k'])
    for q, c in px.items(): im.putpixel(q, c)
    im.save(OUT / f'emote-{name}.png')
