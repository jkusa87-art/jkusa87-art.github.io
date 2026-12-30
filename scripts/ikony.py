"""Ikona, animacja i grafiki instalatora z pięciu klatek (python3 scripts/ikony.py <id> <folder z repozytoriami>).

Klatki leżą w repozytorium programu: art/ikona-1.webp … ikona-5.webp (512×512, przezroczyste tło).
Pierwsza klatka jest ikoną. Animacja na stronę: img/<id>-anim.webp."""
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

HUB = Path(__file__).resolve().parents[1]
SIZES = (16, 20, 24, 32, 40, 48, 64, 128, 256)
# id: repozytorium, nazwa i dwa wiersze na ekranie powitalnym, folder instalatora, pliki ikony (rozmiar), pliki .ico, animacja w programie
APPS = {
    "drivers": ("Drivers-by-Paker", "Sterowniki", "znajdzie", "każdy sterownik", "desktop/installer", {"desktop/build/icon.png": 512, "desktop/renderer/frames/f0.png": 128}, ("desktop/build/icon.ico",), "desktop/renderer/frames/anim.webp"),
    "start-menu": ("Start-Menu-by-Paker", "Start Menu & Taskbar", "a handier menu,", "a better taskbar", "installer", {"art/icon.png": 512, "art/start-menu.png": 384}, ("src/app.ico",), "art/start-menu-anim.webp"),
    "taskbar": ("Taskbar-by-Paker", "Taskbar", "makes your", "taskbar beautiful", "installer", {"art/icon.png": 512, "src/logo.png": 128}, ("src/app.ico",), "art/taskbar-anim.webp"),
    "schematics": ("Schematics-by-Paker", "Schematics", "schemat i płyta", "w jednym oknie", "desktop/installer", {p: 512 for p in ("shared/icon.png", "desktop/icon.png", "ikona-dla-strony.png", "android/app/src/main/res/drawable/ic_launcher.png")}, ("desktop/build/icon.ico",), ""),
    "invoices": ("Invoices-by-Paker", "Faktury", "faktury, klienci", "i KSeF", "installer", {"build/icon.png": 512, "installer/icon.png": 512, "app/ikona.png": 128}, ("build/icon.ico",), ""),
    "messengers": ("Komunikatory-by-Paker", "Komunikatory", "all your chats", "in one window", "installer", {"build/icon.png": 512}, ("build/icon.ico",), "build/anim.webp"),
    "clouds": ("Clouds-by-Paker", "All Your Clouds", "all your clouds", "in one window", "desktop/installer", {"desktop/build/icon.png": 512, "desktop/ui/icon.png": 128}, ("desktop/build/icon.ico",), "desktop/ui/anim.webp"),
    "file-manager-ai": ("File-Manager-AI-by-Paker", "File Manager", "two panes,", "every file", "installer", {"art/icon.png": 512, "shared/paker.png": 256, "android/app/src/main/res/drawable-nodpi/paker.png": 256}, ("art/paker.ico",), "shared/paker-anim.webp"),
    "mail": ("Mail-by-Paker", "Mail", "all mailboxes,", "fewer scams", "desktop/installer", {"desktop/build/icon.png": 512, "desktop/ui/icon.png": 128}, ("desktop/build/icon.ico",), "desktop/ui/anim.webp"),
    "web-browser": ("Web-Browser-by-Paker", "Safe Browser", "fewer ads,", "fewer scams", "desktop/installer", {"desktop/build/icon.png": 512, "desktop/ui/icon.png": 128}, ("desktop/build/icon.ico",), "desktop/ui/anim.webp"),
}


def panel(icon, name, line1, line2):
    top, bottom, W, H = (62, 75, 93), (16, 21, 30), 328, 628
    o = Image.new("RGB", (W, H)); d = ImageDraw.Draw(o)
    for y in range(H):
        d.line([(0, y), (W, y)], fill=tuple(round(top[i] + (bottom[i] - top[i]) * y / H) for i in range(3)))
    i = icon.resize((272, 272), Image.LANCZOS); o.paste(i, ((W - 272) // 2, 60), i)
    def tx(y, s, n, bold="", fill="white"):
        while True:
            f = ImageFont.truetype(f"/usr/share/fonts/truetype/dejavu/DejaVuSans{bold}.ttf", n)
            if d.textlength(s, font=f) <= W - 24 or n < 12: break
            n -= 1
        d.text((W / 2, y), s, font=f, fill=fill, anchor="mm")
    tx(388, name, 36, "-Bold"); tx(434, "by Paker", 25, fill=(255, 138, 74)); d.rectangle((124, 474, 204, 476), fill=(242, 101, 34)); tx(516, line1, 20); tx(544, line2, 20)
    return o


def main(ident, base):
    repo, name, l1, l2, inst, pngs, icos, anim = APPS[ident]; R = Path(base) / repo
    fr = [Image.open(R / f"art/ikona-{i}.webp").convert("RGBA") for i in range(1, 6)]
    at = lambda i, n: fr[i].resize((n, n), Image.LANCZOS)
    for p, n in pngs.items():
        at(0, n).save(R / p, optimize=True)
    big = [at(0, n) for n in SIZES]
    for p in (*icos, f"{inst}/icon.ico"):
        big[-1].save(R / p, sizes=[(n, n) for n in SIZES], append_images=big[:-1])
    for k, i in enumerate((0, 1, 2, 4), 1):
        panel(fr[i], name, l1, l2).save(R / inst / f"welcome-{k}.bmp")
    panel(fr[0], name, l1, l2).save(R / inst / "welcome.bmp")
    h = Image.new("RGB", (300, 114), "white"); i = at(0, 104); h.paste(i, (186, 5), i); h.save(R / inst / "header.bmp")
    small = [at(i, 384) for i in range(5)]
    for p in [HUB / f"img/{ident}-anim.webp"] + ([R / anim] if anim else []):
        small[0].save(p, save_all=True, append_images=small[1:], duration=[320, 220, 280, 280, 900], loop=0, quality=84, method=6)
    small[0].save(HUB / f"img/{ident}.png", optimize=True)
    b = HUB / f"banner/{ident}.png"
    if b.exists():
        at(0, 96).save(b, optimize=True)


if __name__ == "__main__":
    main(*sys.argv[1:3])
