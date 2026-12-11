# Couverture verticale 9:16 (TikTok, Facebook, YouTube Shorts) — « Comment vendre les produits digitaux avec Claude ».
# Style miniature : fond rayons orange/rouge, personne détourée, gros titres contrastés.
import math, random
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops

import sys
FMT = sys.argv[1] if len(sys.argv) > 1 else "9x16"
S = 2
W, H = (1080 * S, 1920 * S) if FMT == "9x16" else (1280 * S, 720 * S)
FD = "../fonts/display.ttf"


def F(sz):
    return ImageFont.truetype(FD, int(sz * S))


# --- fond : dégradé radial + rayons
cx, cy = (W * 0.5, H * 0.62) if FMT == "9x16" else (W * 0.28, H * 0.5)
bg = Image.new("RGB", (W, H))
px = bg.load()
sw_, sh_ = W // (4 * S) * 1, H // (4 * S)
small = Image.new("RGB", (sw_, sh_))
sp = small.load()
for y in range(sh_):
    for x in range(sw_):
        d = math.hypot(x - cx / W * sw_, y - cy / H * sh_) / (max(sw_, sh_) * 0.65)
        t = min(1, d)
        r = int(255 * (1 - t) + 150 * t)
        g = int(150 * (1 - t) + 20 * t)
        b = int(30 * (1 - t) + 20 * t)
        sp[x, y] = (r, g, b)
bg = small.resize((W, H), Image.BICUBIC)
rays = Image.new("L", (W, H), 0)
rd = ImageDraw.Draw(rays)
n = 22
for k in range(n):
    a0 = 2 * math.pi * k / n
    a1 = a0 + math.pi / n * 0.8
    R = H * 1.5
    rd.polygon([(cx, cy), (cx + R * math.cos(a0), cy + R * math.sin(a0)), (cx + R * math.cos(a1), cy + R * math.sin(a1))], fill=70)
rays = rays.filter(ImageFilter.GaussianBlur(6 * S))
bg = Image.composite(Image.new("RGB", (W, H), (255, 200, 90)), bg, rays)
# étincelles
sd = ImageDraw.Draw(bg)
rnd = random.Random(4)
for _ in range(160):
    x, y = rnd.uniform(0, W), rnd.uniform(0, H)
    r = rnd.uniform(1.5, 5) * S
    sd.ellipse((x - r, y - r, x + r, y + r), fill=(255, 220, 120))
bg = bg.convert("RGBA")

# --- personne détourée, avec contour blanc et halo
p = Image.open("personne3d.png").convert("RGBA")
if FMT == "9x16":
    p = p.crop((60, 0, 540, 630))
    sc = W / p.width
    p = p.resize((int(p.width * sc), int(p.height * sc)), Image.LANCZOS)
    px0 = 0
    py0 = int(1010 * S)
else:
    p = p.crop(p.getbbox())
    sc = H * 0.97 / p.height
    p = p.resize((int(p.width * sc), int(p.height * sc)), Image.LANCZOS)
    px0 = int(-10 * S)
    py0 = H - p.height
a = p.getchannel("A")
halo = Image.new("RGBA", (W, H), (0, 0, 0, 0))
m = Image.new("L", (W, H), 0)
m.paste(a, (px0, py0))
glow = m.filter(ImageFilter.MaxFilter(41)).filter(ImageFilter.GaussianBlur(30 * S))
halo = Image.composite(Image.new("RGBA", (W, H), (255, 230, 150, 255)), halo, glow)
bg.alpha_composite(halo)
contour = m.filter(ImageFilter.MaxFilter(17))
bg = Image.composite(Image.new("RGBA", (W, H), (255, 255, 255, 255)), bg, contour)
bg.alpha_composite(p, (px0, py0))


# --- textes
def texte(im, txt, size, y, fill, stroke=(25, 10, 5), sw=10, ombre=True, x=None, angle=0, cx=None):
    ft = F(size)
    d = ImageDraw.Draw(im)
    w = d.textlength(txt, font=ft)
    hgt = ft.getbbox(txt)[3]
    lay = Image.new("RGBA", (int(w + 80 * S), int(hgt + 80 * S)), (0, 0, 0, 0))
    ld = ImageDraw.Draw(lay)
    if ombre:
        sh = Image.new("RGBA", lay.size, (0, 0, 0, 0))
        ImageDraw.Draw(sh).text((40 * S + 8 * S, 40 * S + 12 * S), txt, font=ft, fill=(0, 0, 0, 170), stroke_width=sw * S, stroke_fill=(0, 0, 0, 170))
        lay.alpha_composite(sh.filter(ImageFilter.GaussianBlur(6 * S)))
    if isinstance(fill, tuple) and len(fill) == 2:   # dégradé vertical (or)
        mask = Image.new("L", lay.size, 0)
        ImageDraw.Draw(mask).text((40 * S, 40 * S), txt, font=ft, fill=255)
        ImageDraw.Draw(lay).text((40 * S, 40 * S), txt, font=ft, fill=stroke, stroke_width=sw * S, stroke_fill=stroke)
        grad = Image.new("RGBA", lay.size)
        gd = ImageDraw.Draw(grad)
        for yy in range(lay.height):
            t = yy / lay.height
            c = tuple(int(fill[0][i] * (1 - t) + fill[1][i] * t) for i in range(3)) + (255,)
            gd.line((0, yy, lay.width, yy), fill=c)
        lay = Image.composite(grad, lay, mask)
    else:
        ld.text((40 * S, 40 * S), txt, font=ft, fill=fill, stroke_width=sw * S, stroke_fill=stroke)
    if angle:
        lay = lay.rotate(angle, expand=True, resample=Image.BICUBIC)
    xx = ((W - lay.width) // 2 if cx is None else cx * S - lay.width // 2) if x is None else x
    im.alpha_composite(lay, (int(xx), int(y * S)))
    return lay


def bandeau(im, txt, size, y, fond, coul, angle=-3, cx=None):
    ft = F(size)
    d = ImageDraw.Draw(im)
    w = d.textlength(txt, font=ft)
    pad = 34 * S
    hgt = size * S * 1.25
    lay = Image.new("RGBA", (int(w + pad * 2 + 40 * S), int(hgt + 40 * S)), (0, 0, 0, 0))
    ld = ImageDraw.Draw(lay)
    # bords « déchirés »
    x0, y0, x1, y1 = 20 * S, 20 * S, lay.width - 20 * S, lay.height - 20 * S
    pts = []
    r = random.Random(len(txt))
    for i in range(0, 21):
        pts.append((x0 + (x1 - x0) * i / 20, y0 + r.uniform(-4, 4) * S))
    for i in range(20, -1, -1):
        pts.append((x0 + (x1 - x0) * i / 20, y1 + r.uniform(-4, 4) * S))
    sh = Image.new("RGBA", lay.size, (0, 0, 0, 0))
    ImageDraw.Draw(sh).polygon([(a + 6 * S, b + 10 * S) for a, b in pts], fill=(0, 0, 0, 140))
    lay.alpha_composite(sh.filter(ImageFilter.GaussianBlur(5 * S)))
    ld.polygon(pts, fill=fond)
    ld.text((x0 + pad, y0 + (hgt - size * S * 1.05) / 2), txt, font=ft, fill=coul)
    lay = lay.rotate(angle, expand=True, resample=Image.BICUBIC)
    im.alpha_composite(lay, (((W - lay.width) // 2 if cx is None else int(cx * S - lay.width // 2)), int(y * S)))




def texte3d(im, txt, size, y, cx=None, prof=22):
    """Gros texte blanc avec relief 3D (extrusion grise) et contour sombre, comme la référence."""
    ft = F(size)
    d = ImageDraw.Draw(im)
    w = d.textlength(txt, font=ft)
    hgt = ft.getbbox(txt)[3]
    pad = 40 * S
    lay = Image.new("RGBA", (int(w + pad * 2 + prof * S), int(hgt + pad * 2 + prof * S)), (0, 0, 0, 0))
    sh = Image.new("RGBA", lay.size, (0, 0, 0, 0))
    ImageDraw.Draw(sh).text((pad + prof * S * 0.6 + 10 * S, pad + prof * S + 14 * S), txt, font=ft, fill=(0, 0, 0, 190), stroke_width=12 * S, stroke_fill=(0, 0, 0, 190))
    lay.alpha_composite(sh.filter(ImageFilter.GaussianBlur(10 * S)))
    ld = ImageDraw.Draw(lay)
    for i in range(prof * S, 0, -2):
        t = i / (prof * S)
        c = int(120 + 60 * (1 - t))
        ld.text((pad + i * 0.6, pad + i), txt, font=ft, fill=(c, c, c + 8), stroke_width=10 * S, stroke_fill=(40, 30, 30))
    mask = Image.new("L", lay.size, 0)
    ImageDraw.Draw(mask).text((pad, pad), txt, font=ft, fill=255)
    ld.text((pad, pad), txt, font=ft, fill=(40, 30, 30), stroke_width=10 * S, stroke_fill=(40, 30, 30))
    grad = Image.new("RGBA", lay.size)
    gd = ImageDraw.Draw(grad)
    for yy in range(lay.height):
        t = max(0, min(1, (yy - pad) / max(1, hgt)))
        c = int(255 - 40 * t)
        gd.line((0, yy, lay.width, yy), fill=(c, c, c + 4 if c + 4 < 256 else 255, 255))
    lay = Image.composite(grad, lay, mask)
    xx = (W - lay.width) // 2 if cx is None else int(cx * S - lay.width // 2)
    im.alpha_composite(lay, (xx, int(y * S)))


def icone(im, x, y, r):
    """Pastille verte avec coche (à la place du panneau d'alerte)."""
    x, y, r = x * S, y * S, r * S
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    d.ellipse((x - r + 10 * S, y - r + 14 * S, x + r + 10 * S, y + r + 14 * S), fill=(0, 0, 0, 150))
    lay = lay.filter(ImageFilter.GaussianBlur(8 * S))
    d = ImageDraw.Draw(lay)
    d.ellipse((x - r, y - r, x + r, y + r), fill=(255, 255, 255, 255))
    d.ellipse((x - r * 0.84, y - r * 0.84, x + r * 0.84, y + r * 0.84), fill=(40, 170, 80, 255))
    d.line((x - r * 0.42, y + r * 0.02, x - r * 0.1, y + r * 0.34, x + r * 0.46, y - r * 0.3), fill=(255, 255, 255, 255), width=int(r * 0.2), joint="curve")
    im.alpha_composite(lay)


OR = ((255, 232, 90), (255, 160, 20))
if FMT == "9x16":
    bandeau(bg, "AVEC CLAUDE + CANVA", 46, 120, (250, 248, 240), (200, 30, 35), angle=2)
    bandeau(bg, "ZÉRO EXPÉRIENCE", 66, 230, (220, 30, 35), (255, 255, 255), angle=-1)
    texte(bg, "CRÉE TON", 120, 380, OR, sw=12)
    texte(bg, "PRODUIT", 120, 520, OR, sw=12)
    texte3d(bg, "DIGITAL !", 170, 660)
    bandeau(bg, "SANS ÊTRE EXPERT", 64, 930, (255, 215, 40), (25, 15, 5), angle=-2)
    icone(bg, 960, 1060, 70)
else:
    X = 860
    bandeau(bg, "AVEC CLAUDE + CANVA", 34, 18, (250, 248, 240), (200, 30, 35), angle=2, cx=1010)
    bandeau(bg, "ZÉRO EXPÉRIENCE", 50, 100, (220, 30, 35), (255, 255, 255), angle=-1, cx=X - 20)
    texte(bg, "CRÉE TON PRODUIT", 80, 205, OR, sw=10, cx=X)
    texte3d(bg, "DIGITAL !", 150, 320, cx=X)
    bandeau(bg, "SANS ÊTRE EXPERT", 52, 560, (255, 215, 40), (25, 15, 5), angle=-1, cx=X - 30)
    icone(bg, 1185, 610, 52)

nom = "couverture-" + FMT
bg.convert("RGB").save(nom + ".png", optimize=True)
bg.convert("RGB").resize((W // S, H // S), Image.LANCZOS).save(nom + ".jpg", quality=92)
print("ok", nom)
