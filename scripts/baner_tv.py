"""Kafelek 320×180 na ekran główny telewizora: python3 scripts/baner_tv.py ikona.png "Nazwa" wynik.png"""
import sys
from PIL import Image, ImageDraw, ImageFont

def font(bold, size):
    return ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf" % ("-Bold" if bold else ""), size)

def make(icon, name, out):
    im = Image.new("RGB", (320, 180), "#101522"); d = ImageDraw.Draw(im)
    pic = Image.open(icon).convert("RGBA"); pic.thumbnail((104, 104), Image.LANCZOS); im.paste(pic, (22 + (104 - pic.width) // 2, 38 + (104 - pic.height) // 2), pic)
    name = name.replace(" by Paker", ""); words, lines, size = name.split(), [], 26
    while size > 13:
        lines = [""]
        for w in words:
            t = (lines[-1] + " " + w).strip()
            if d.textlength(t, font(True, size)) <= 172: lines[-1] = t
            else: lines.append(w)
        if len(lines) <= 3 and all(d.textlength(x, font(True, size)) <= 172 for x in lines): break
        size -= 1
    lines = [x for x in lines if x]; step = size + 5; y = 90 - (len(lines) * step + 20) / 2
    for x in lines: d.text((138, y), x, font=font(True, size), fill="#EEF2F8"); y += step
    d.text((138, y + 2), "by Paker", font=font(False, 15), fill="#F97316"); im.save(out)

if __name__ == "__main__": make(*sys.argv[1:4])
