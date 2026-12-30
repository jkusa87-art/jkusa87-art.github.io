"""Barwy kafli: obok siebie (z boku, nad i pod sobą, po skosie) nigdy nie stoją dwa podobne tła.

Ta sama barwa („hue”) jest na stronie i w Menedżerach (Windows, Android, Linux). Kafle różnie się układają: jeden do trzech obok siebie
(gry w Menedżerach do siedmiu), a każda zakładka systemu pokazuje tylko swoje programy. Dlatego barwy dobieramy tak, żeby pasowały we wszystkich tych układach naraz.
Program dostaje barwę możliwie bliską swojej ikonie. Dobre barwy zostają; po dodaniu programu zmieniają się tylko te, które się gryzą."""
import colorsys, functools, math, random, re

PALETTE = tuple(range(5, 360, 10))
TURN = 13 / 40
SIDE, CORNER = 13, 8   # najmniejsza różnica barw (CIELAB): obok i nad sobą oraz po skosie; przy ponad trzech kolumnach wystarcza CORNER


@functools.lru_cache(None)
def lab(hue):
    """Środek przejścia na kaflu w jasnym motywie."""
    rgb = [((c + .055) / 1.055) ** 2.4 if c > .04045 else c / 12.92 for c in colorsys.hls_to_rgb(hue / 360, .88, .62)]
    x, y, z = (sum(k * c for k, c in zip(row, rgb)) for row in ((.4339, .3762, .1899), (.2126, .7152, .0722), (.0177, .1095, .8728)))
    f = lambda t: t ** (1 / 3) if t > .008856 else 7.787 * t + 16 / 116
    return 116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))


@functools.lru_cache(None)
def distance(a, b):
    """Różnica barw; błękit i niebieski leżą w CIELAB dość daleko, a na kaflach wyglądają tak samo, dlatego liczy się też kąt na kole barw."""
    turn = abs(a - b) % 360
    return min(math.dist(lab(a), lab(b)), min(turn, 360 - turn) * TURN)


def layouts(data):
    """Wszystkie listy kafli: (kolejność programów, możliwe liczby kolumn)."""
    apps, devices = data["apps"], data.get("devices", {})
    words = lambda a: (a.get("platforms") or {}).get("en", "")
    has = lambda kind, a: a["id"] in devices.get(kind, [])
    systems = (
        lambda a: True,
        lambda a: a.get("asset") or a.get("sitePage") and re.search("windows", words(a), re.I),
        lambda a: (a.get("downloads") or {}).get("linux"),
        lambda a: a.get("android"),
        lambda a: a.get("android") and not has("notPhone", a),
        lambda a: (a.get("android") or a.get("web")) and not has("notPhone", a),
        lambda a: a.get("asset") or a.get("web"),   # Menedżery na Windows i Linuxa pokazują też wersje w przeglądarce
        lambda a: (a.get("downloads") or {}).get("linux") or a.get("web"),
        lambda a: has("tv", a) or has("car", a) or a["id"] == "tv-samsung-lg",
        lambda a: a.get("enigma2"),
        lambda a: a.get("web") and a["id"] != "tv-samsung-lg",
    )
    seen = set()
    for section in [s["id"] for s in data["sections"]]:
        for runs in systems:
            ids = tuple(a["id"] for a in apps if a.get("section") == section and (a.get("game") or runs(a)))
            if len(ids) > 1 and ids not in seen:
                seen.add(ids)
                yield ids, range(1, 8 if section == "rozrywka" else 4)
    for kind in ("tv", "car"):   # krótkie listy Menedżera na telewizorze i w radiu
        if devices.get(kind):
            yield tuple(devices[kind]), range(1, 3)


def neighbours(data):
    """→ {program: {sąsiad: wymagana różnica barw}}"""
    out = {a["id"]: {} for a in data["apps"]}
    for ids, columns in layouts(data):
        for cols in columns:
            for i, a in enumerate(ids):
                near = [(1, SIDE)] if i % cols < cols - 1 else []
                near.append((cols, SIDE if cols < 4 else CORNER))
                if cols < 4 and i % cols: near.append((cols - 1, CORNER))
                if cols < 4 and i % cols < cols - 1: near.append((cols + 1, CORNER))
                for step, need in near:
                    if 0 < step and i + step < len(ids):
                        b = ids[i + step]
                        out[a][b] = out[b][a] = max(need, out[a].get(b, 0))
    return out


def clashes(data, hues, near=None):
    return sorted((a, b) for a, near in (near or neighbours(data)).items() for b, need in near.items() if a < b and distance(hues[a], hues[b]) < need)


def assign(data, hues, icons):
    """→ barwy bez podobnych sąsiadów, możliwie bliskie ikonom. hues: dotychczasowe (tylko już dobrane), icons: barwy ikon."""
    start = {i: hues.get(i, icons[i]) for i in icons}
    if not clashes(data, start):
        return start
    near = neighbours(data)
    ids, count, pull = list(near), {}, {}
    for a in data["apps"]:   # pierwsze programy grupy mocniej trzymają się barwy ikony
        place = count[a.get("section")] = count.get(a.get("section"), 0) + 1
        pull[a["id"]] = 6 if place < 3 else 1.2

    def cost(i, h, now):
        bad = sum(100 + 5 * (need - distance(h, now[b])) for b, need in near[i].items() if distance(h, now[b]) < need)
        return bad + pull[i] * distance(h, icons[i]) + (25 if i in hues and h != hues[i] else 0)

    best = None
    for seed in range(12):   # wyżarzanie; stałe ziarno, więc wynik jest zawsze ten sam
        # przy poprawce (nowy program) zaczynamy na zimno i wokół zderzeń, żeby reszta barw została
        rnd, now, steps, hot = random.Random(seed), dict(start), 200000, 60 if len(hues) < len(ids) / 2 else 3 + 3 * seed
        pool = ids
        for step in range(steps):
            if hot < 60 and step % 500 == 0:
                bad = {i for pair in clashes(data, now, near) for i in pair} if step < steps * .8 else set()
                pool = sorted(bad | {b for i in bad for b in near[i]}) or ids
            heat = hot * (1 - step / steps) ** 2 + .05
            i, h = rnd.choice(pool), rnd.choice(PALETTE)
            worse = cost(i, h, now) - cost(i, now[i], now)
            if worse <= 0 or rnd.random() < math.exp(-worse / heat):
                now[i] = h
        score = len(clashes(data, now, near)), sum(cost(i, now[i], now) for i in ids)
        if best is None or score < best[0]:
            best = score, now
        if seed >= 3 and not best[0][0]:
            break
    if best[0][0] and set(hues) == set(icons) and best[0][0] >= len(clashes(data, start)):
        return start   # lepiej się nie da: nie zmieniamy barw przy każdym uruchomieniu
    if best[0][0]:
        print("Uwaga: podobne barwy sąsiednich kafli:", clashes(data, best[1]))
    return best[1]
