"""Telewizory do wyboru systemu (img/systemy/tv-samsung, tv-lg, tv-hisense: .png i -anim.webp): python3 scripts/ikony_tv_systemy.py
Obudowa z ikony lg-samsung.png, ekran rysowany od nowa: świecąca nazwa systemu naszym krojem i błysk, który przebiega co kilka sekund."""
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont
D = Path(__file__).resolve().parents[1] / "img/systemy"; K = 2; S = 3 * K; X0, Y0, X1, Y1 = 17, 18, 229, 137; W, H = (X1 - X0) * S, (Y1 - Y0) * S
FONT = "/usr/share/fonts/truetype/google-fonts/Poppins-Bold.ttf"
TV = {"samsung": ("Tizen", (38, 78, 132), (8, 18, 38), (205, 232, 255), (45, 140, 255)), "lg": ("webOS", (112, 34, 74), (30, 9, 26), (255, 226, 238), (255, 60, 130)), "hisense": ("VIDAA", (16, 98, 98), (5, 26, 32), (200, 255, 246), (25, 215, 195))}
def base(name, top, bot, ink, glow):
    im = Image.new("RGBA", (W, H)); d = ImageDraw.Draw(im)
    for y in range(H): d.line([(0, y), (W, y)], fill=tuple(round(top[i] + (bot[i] - top[i]) * min(1, y / H * 1.1)) for i in range(3)) + (255,))
    halo = Image.new("L", (W, H)); ImageDraw.Draw(halo).ellipse((W * .14, H * .2, W * .86, H * .84), fill=95); g = Image.new("RGBA", (W, H), glow + (0,)); g.putalpha(halo.filter(ImageFilter.GaussianBlur(20 * S))); im.alpha_composite(g)
    shade = Image.new("RGBA", (W, H)); ImageDraw.Draw(shade).polygon([(W * .58, 0), (W, 0), (W, H), (W * .27, H)], fill=(0, 4, 14, 70)); im.alpha_composite(shade)
    f = ImageFont.truetype(FONT, 56 * S); mask = Image.new("L", (W, H)); ImageDraw.Draw(mask).text((W / 2, H / 2), name, font=f, fill=255, anchor="mm")
    for r, a in ((8 * S, .8), (2.5 * S, .85)): g = Image.new("RGBA", (W, H), glow + (0,)); g.putalpha(mask.filter(ImageFilter.GaussianBlur(r)).point(lambda v: round(v * a))); im.alpha_composite(g)
    text = Image.new("RGBA", (W, H), ink + (0,)); text.putalpha(mask); im.alpha_composite(text); return im, mask
def shine(im, mask, x):  # smuga światła: delikatna na ekranie, mocna na literach
    im = im.copy(); k = W * .2; b = Image.new("L", (W, H)); q = ImageDraw.Draw(b)
    for o, w, c in ((0, .11, 255), (.15, .035, 190)): a = (x + o) * W; q.polygon([(a + k, 0), (a + k + w * W, 0), (a + w * W, H), (a, H)], fill=c)
    b = b.filter(ImageFilter.GaussianBlur(3.2 * S)); l = Image.new("RGBA", (W, H), (255, 255, 255, 0)); l.putalpha(b.point(lambda v: round(v * .42))); im.alpha_composite(l)
    near = mask.filter(ImageFilter.GaussianBlur(1.2 * S)); l = Image.new("RGBA", (W, H), (255, 255, 255, 0)); l.putalpha(ImageChops.multiply(b, near)); im.alpha_composite(l); return im
src = Image.open(D / "lg-samsung.png").convert("RGBA"); case = src.resize((src.width * K, src.height * K), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.4, 70, 2)); N = 16
def tv(scr): c = case.copy(); c.paste(scr.resize(((X1 - X0) * K, (Y1 - Y0) * K), Image.LANCZOS), (X0 * K, Y0 * K)); return c
for n, (i, cfg) in enumerate(TV.items()):
    im, mask = base(*cfg); still = tv(im); still.save(D / f"tv-{i}.png", optimize=True); fr = [tv(shine(im, mask, -.42 + 1.5 * k / (N - 1))) for k in range(N)]
    wait = 350 + 450 * n; seq = [still] + fr + [still]; ms = [wait] + [45] * N + [3600 - wait]  # błysk biegnie kolejno przez trzy telewizory
    seq[0].save(D / f"tv-{i}-anim.webp", save_all=True, append_images=seq[1:], duration=ms, loop=0, quality=88, method=6); print(i, still.size, (D / f"tv-{i}-anim.webp").stat().st_size)
