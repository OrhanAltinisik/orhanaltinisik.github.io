#!/usr/bin/env python3
"""Generates the 32x32 pixel-art avatar for the site.

Original character: a young viking warrior with auburn hair, a braid,
a scar across the nose, a fur-collared cloak and a dagger over the shoulder.
Pure Python (no Pillow needed).  Usage:
    python3 tools/make_avatar.py            -> img/avatar-32.png (+ transparent version)
    python3 tools/make_avatar.py --preview DIR   -> also writes 8x-scaled previews
"""
import math, os, struct, sys, zlib

def hexc(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4)) + (255,)

P = {k: hexc(v) for k, v in {
    "bg1": "#2f3e2c", "bg2": "#38492f",
    "out": "#1a1410",
    "skin": "#e9b995", "skin_s": "#c98e6c", "skin_l": "#f6d3b4",
    "hair": "#a4462a", "hair_s": "#7a2f1e", "hair_l": "#cf6a3c",
    "tunic": "#3c4a5e", "tunic_s": "#2c3646",
    "fur": "#8a6a45", "fur_s": "#5f4630", "fur_l": "#b08d62",
    "eye_w": "#f3ebdd", "iris": "#5fa04a", "pupil": "#1a1410",
    "brow": "#5a2416", "lip": "#a85a4a", "scar": "#f2a6a0",
    "steel": "#b9c2cc", "steel_s": "#7f8893", "grip": "#5a3a22", "gold": "#d8b25a",
}.items()}


class Canvas:
    def __init__(self, n):
        self.n = n
        self.s = n / 64.0                     # design space is 64 units
        self.px = [[None] * n for _ in range(n)]

    def put(self, x, y, c):
        if 0 <= x < self.n and 0 <= y < self.n:
            self.px[y][x] = c

    def get(self, x, y):
        if 0 <= x < self.n and 0 <= y < self.n:
            return self.px[y][x]
        return None

    def ellipse(self, cx, cy, rx, ry, base, shade=None, light=None, ymin=-1e9, ymax=1e9):
        """Filled ellipse in design units, lit from the top-left."""
        s = self.s
        for y in range(self.n):
            for x in range(self.n):
                ux, uy = (x + 0.5) / s, (y + 0.5) / s
                if not (ymin <= uy <= ymax):
                    continue
                dx, dy = (ux - cx) / rx, (uy - cy) / ry
                d = dx * dx + dy * dy
                if d <= 1:
                    c = base
                    lit = -dx * 0.7 - dy * 0.7
                    if shade and (dx > 0.45 or lit < -0.75):
                        c = shade
                    elif light and lit > 0.55 and d > 0.25:
                        c = light
                    self.put(x, y, c)

    def rect(self, x0, y0, x1, y1, c):
        s = self.s
        for y in range(self.n):
            for x in range(self.n):
                ux, uy = (x + 0.5) / s, (y + 0.5) / s
                if x0 <= ux < x1 and y0 <= uy < y1:
                    self.put(x, y, c)

    def poly(self, pts, c):
        s = self.s
        for y in range(self.n):
            for x in range(self.n):
                ux, uy = (x + 0.5) / s, (y + 0.5) / s
                inside = False
                j = len(pts) - 1
                for i in range(len(pts)):
                    xi, yi = pts[i]; xj, yj = pts[j]
                    if (yi > uy) != (yj > uy) and ux < (xj - xi) * (uy - yi) / (yj - yi) + xi:
                        inside = not inside
                    j = i
                if inside:
                    self.put(x, y, c)

    def line(self, x0, y0, x1, y1, c):
        s = self.s
        a = (x0 * s, y0 * s); b = (x1 * s, y1 * s)
        steps = int(max(abs(b[0] - a[0]), abs(b[1] - a[1]))) + 1
        for i in range(steps + 1):
            t = i / steps
            self.put(int(a[0] + (b[0] - a[0]) * t), int(a[1] + (b[1] - a[1]) * t), c)

    def outline(self, col):
        """Dark 1px outline around every drawn shape (pixel-art look)."""
        add = []
        for y in range(self.n):
            for x in range(self.n):
                if self.px[y][x] is None:
                    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                        if self.get(x + dx, y + dy) is not None:
                            add.append((x, y)); break
        for x, y in add:
            self.px[y][x] = col


def draw(n):
    c = Canvas(n)
    # --- back layer: dagger over the right shoulder ---
    c.rect(48, 22, 52, 34, P["steel"]);  c.rect(50.5, 22, 52, 34, P["steel_s"])
    c.poly([(48, 22), (52, 22), (50, 17)], P["steel"])
    c.rect(44, 34, 56, 37, P["gold"])
    c.rect(48.5, 37, 51.5, 46, P["grip"])
    # --- hair behind the head (long sides + braid) ---
    c.ellipse(32, 30, 19, 20, P["hair"], P["hair_s"], P["hair_l"], ymax=48)
    for i, by in enumerate(range(40, 58, 4)):
        c.ellipse(15 - i * 0.3, by, 2.6, 2.4, P["hair"] if i % 2 else P["hair_l"], P["hair_s"])
    c.outline(P["out"])
    # --- body: tunic + fur collar ---
    c.ellipse(32, 74, 29, 22, P["tunic"], P["tunic_s"])
    c.rect(26, 40, 38, 54, P["skin_s"])                       # neck
    c.ellipse(32, 55, 21, 6.5, P["fur"], P["fur_s"], P["fur_l"])
    for fx in range(13, 52, 5):                               # fur tufts
        c.ellipse(fx, 58.5, 2.6, 2.2, P["fur_l"] if fx % 2 else P["fur"], P["fur_s"])
    c.rect(30, 58, 34, 62, P["gold"])                         # brooch
    # --- head ---
    c.ellipse(32, 31, 13.5, 15.5, P["skin"], P["skin_s"], P["skin_l"])
    c.ellipse(18.6, 32, 2, 3, P["skin_s"]); c.ellipse(45.4, 32, 2, 3, P["skin_s"])   # ears
    # --- hair front: crown + spiky bangs ---
    c.ellipse(32, 20, 16, 10, P["hair"], P["hair_s"], P["hair_l"])
    c.poly([(16, 20), (20, 31), (23, 23), (26, 29), (29, 22), (32, 28), (35, 22),
            (38, 29), (41, 23), (44, 31), (48, 20)], P["hair"])
    c.poly([(17, 22), (15, 36), (20, 27)], P["hair_s"])      # side locks
    c.poly([(47, 22), (49, 36), (44, 27)], P["hair_s"])
    c.line(24, 16, 29, 13, P["hair_l"]); c.line(34, 13, 40, 15, P["hair_l"])
    c.outline(P["out"])

    # --- face features: placed per pixel so they stay crisp at both sizes ---
    s = c.s
    def px(ux, uy, col):
        c.put(int(ux * s), int(uy * s), col)

    if n >= 64:
        for ex, flip in ((25, 1), (37, -1)):
            for dx in range(4):
                for dy in range(3):
                    c.put(ex + dx, 32 + dy, P["eye_w"])
            ix = ex + (1 if flip == 1 else 1)
            for dx in range(2):
                for dy in range(3):
                    c.put(ix + dx, 32 + dy, P["iris"])
            c.put(ix + (1 if flip == 1 else 0), 33, P["pupil"])
            c.put(ix + (0 if flip == 1 else 1), 32, P["eye_w"])        # catch-light
            for dx in range(5):                                          # upper lid
                c.put(ex - 1 + dx, 31, P["out"])
            for dx in range(5):                                          # angled brow
                c.put(ex - 1 + dx, 28 + (dx // 2 if flip == 1 else (4 - dx) // 2), P["brow"])
        c.put(31, 37, P["skin_s"]); c.put(32, 38, P["skin_s"]); c.put(31, 38, P["skin_s"])
        for dx in range(6):
            c.put(29 + dx, 42, P["lip"])
        c.put(28, 41, P["skin_s"])
        for i in range(7):                                               # scar across nose
            c.put(27 + i, 34 + i // 2 + 1, P["scar"])
        c.put(22, 39, P["skin_s"]); c.put(41, 39, P["skin_s"])           # jaw shading
    else:
        for ex in (12, 18):
            c.put(ex, 16, P["eye_w"]); c.put(ex + 1, 16, P["iris"])
            c.put(ex, 15, P["out"]); c.put(ex + 1, 15, P["out"])
            c.put(ex, 14, P["brow"]); c.put(ex + 1, 14, P["brow"])
        c.put(18, 16, P["iris"]); c.put(19, 16, P["eye_w"])
        c.put(15, 18, P["skin_s"])
        c.put(15, 21, P["lip"]); c.put(16, 21, P["lip"]); c.put(14, 21, P["lip"])
        c.put(14, 17, P["scar"]); c.put(15, 17, P["scar"]); c.put(16, 18, P["scar"])
    return c


def to_png(c, path, scale=1, background=True):
    n = c.n
    rows = []
    for y in range(n * scale):
        row = bytearray([0])
        for x in range(n * scale):
            px_ = c.px[y // scale][x // scale]
            if px_ is None:
                if background:
                    px_ = P["bg2"] if ((y // scale) * 64 // n) % 4 < 2 else P["bg1"]
                else:
                    px_ = (0, 0, 0, 0)
            row += bytes(px_)
        rows.append(bytes(row))
    raw = b"".join(rows)

    def chunk(t, d):
        return struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xffffffff)
    w = h = n * scale
    data = (b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 6, 0, 0, 0))
            + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b""))
    with open(path, "wb") as f:
        f.write(data)


if __name__ == "__main__":
    here = os.path.dirname(os.path.abspath(__file__))
    out = os.path.join(here, "..", "img")
    os.makedirs(out, exist_ok=True)
    preview = sys.argv[2] if len(sys.argv) > 2 and sys.argv[1] == "--preview" else None
    for n in (32,):
        cv = draw(n)
        to_png(cv, os.path.join(out, f"avatar-{n}.png"))
        to_png(cv, os.path.join(out, f"avatar-{n}-transparent.png"), background=False)
        if preview:
            to_png(cv, os.path.join(preview, f"avatar-{n}-x{512 // n}.png"), scale=512 // n)
    print("ok")
