"""Ikona „telewizory bez Androida” (img/systemy/lg-samsung.png i -anim.webp): python3 scripts/ikona_tv.py
Obudowa zostaje z obecnej ikony, a ekran rysujemy od nowa ze znakiem odtwarzania; nazwy systemów są dopiero na telewizorach do wyboru (ikony_tv_systemy.py)."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
D = Path(__file__).resolve().parents[1] / "img/systemy"; S = 6; X0, Y0, X1, Y1 = 17, 18, 229, 137; W, H = (X1 - X0) * S, (Y1 - Y0) * S
def screen(beam):
    top, bot = (52, 74, 92), (11, 25, 38); im = Image.new("RGBA", (W, H)); d = ImageDraw.Draw(im)
    for y in range(H): d.line([(0, y), (W, y)], fill=tuple(round(top[i] + (bot[i] - top[i]) * min(1, y / H * 1.15)) for i in range(3)) + (255,))
    shade = Image.new("RGBA", (W, H)); ImageDraw.Draw(shade).polygon([(W * .58, 0), (W, 0), (W, H), (W * .27, H)], fill=(6, 18, 30, 120)); im.alpha_composite(shade)
    text = Image.new("RGBA", (W, H)); t = ImageDraw.Draw(text)
    cx, cy, r = W / 2, H / 2, 27 * S; t.polygon([(cx - r * .72, cy - r), (cx + r, cy), (cx - r * .72, cy + r)], fill=(165, 245, 255, 255)); t.line([(cx - r * .72, cy - r), (cx + r, cy), (cx - r * .72, cy + r), (cx - r * .72, cy - r), (cx + r, cy)], fill=(165, 245, 255, 255), width=7 * S, joint="curve")
    mask = text.getchannel("A")
    for r, a in ((7 * S, .75), (2.5 * S, .9)):
        g = Image.new("RGBA", (W, H), (30, 180, 235, 0)); g.putalpha(mask.filter(ImageFilter.GaussianBlur(r)).point(lambda v: round(v * a))); im.alpha_composite(g)
    im.alpha_composite(text)
    if beam is not None:
        b = Image.new("RGBA", (W, H)); q = ImageDraw.Draw(b); x = beam * W; k = W * .17
        for o, c in ((0, (255, 140, 70, 150)), (.075, (60, 205, 255, 170))): q.polygon([(x + o * W + k, 0), (x + (o + .06) * W + k, 0), (x + (o + .06) * W, H), (x + o * W, H)], fill=c)
        im.alpha_composite(b.filter(ImageFilter.GaussianBlur(1.6 * S)))
    return im.resize((X1 - X0, Y1 - Y0), Image.LANCZOS)
case = Image.open(D / "lg-samsung.png").convert("RGBA"); fr = []
for b in (None, -.05, .16, .37, .58, .79):
    c = case.copy(); c.paste(screen(b), (X0, Y0)); fr.append(c)
fr[0].save(D / "lg-samsung.png", optimize=True)
order = fr[1:] + fr[:1]; order[0].save(D / "lg-samsung-anim.webp", save_all=True, append_images=order[1:], duration=[140, 140, 140, 140, 140, 1400], loop=0, quality=90, method=6)
