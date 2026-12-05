# Affiche « Tresseuse de la semaine » (format 4:5 pour Facebook/Instagram, 9:16 pour statut/TikTok).
# Usage : python3 affiche.py DOSSIER_PHOTOS  (photo1.jpg … photo4.jpg)
import sys, os
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageOps
SRC = sys.argv[1]; ICI = os.path.dirname(os.path.abspath(__file__)); OUT = f"{ICI}/livrable"; os.makedirs(OUT, exist_ok=True)
FD = "/mnt/skills/examples/canvas-design/canvas-fonts/"
def F(n, s): return ImageFont.truetype(FD + n, int(s))
BOLD, REG = "BricolageGrotesque-Bold.ttf", "BricolageGrotesque-Regular.ttf"
VERT, VERT_F, OR, ENCRE, CREME, BLANC = (15, 90, 58), (8, 52, 33), (232, 163, 23), (24, 35, 28), (252, 239, 208), (255, 255, 255)
LOGO = Image.open("/home/user/github/tresseuses/site/icon-512.png").convert("RGBA")
NOM, LIEU = "BRINDA", "Douala · Sincatex"

def photo(i):
    im = ImageOps.exif_transpose(Image.open(f"{SRC}/photo{i}.jpg")).convert("RGB")
    if i == 4:                                   # capture d'écran : on garde seulement la photo
        a = np.asarray(im.convert("L")); rows = np.where(a.mean(1) > 40)[0]
        bloc = rows[(rows > 110) & (rows < im.height - 150)]
        im = im.crop((0, bloc.min() + 2, im.width, bloc.max() - 2))
    return im

def cadre(im, w, h, r=36, foc=0.35):
    s = max(w / im.width, h / im.height); im = im.resize((int(im.width * s) + 1, int(im.height * s) + 1), Image.LANCZOS)
    x = (im.width - w) // 2; y = int((im.height - h) * foc); im = im.crop((x, y, x + w, y + h))
    m = Image.new("L", (w, h), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, w - 1, h - 1), r, fill=255)
    out = Image.new("RGBA", (w, h)); out.paste(im, (0, 0), m); return out

def ombre(im, box, r):
    s = Image.new("RGBA", im.size, (0, 0, 0, 0)); ImageDraw.Draw(s).rounded_rectangle((box[0] + 8, box[1] + 14, box[2] + 8, box[3] + 14), r, fill=(0, 0, 0, 110))
    im.alpha_composite(s.filter(ImageFilter.GaussianBlur(14)))

def pastille(im, txt, cx, cy, f, fond, encre):
    d = ImageDraw.Draw(im); w = d.textlength(txt, font=f) + f.size * 1.3; h = f.size * 1.75
    ombre(im, (cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2), h / 2)
    ImageDraw.Draw(im).rounded_rectangle((cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2), h / 2, fill=fond)
    ImageDraw.Draw(im).text((cx, cy), txt, font=f, fill=encre, anchor="mm")

def fond(W, H):
    y, x = np.mgrid[0:H, 0:W]; k = np.clip(1 - np.sqrt(((x - W * .2) / W) ** 2 + ((y - H * .1) / H) ** 2) * 1.2, 0, 1)[..., None]
    a = np.array(VERT) + (np.array((60, 140, 98)) - np.array(VERT)) * k
    im = Image.fromarray(a.astype("uint8")).convert("RGBA"); d = ImageDraw.Draw(im)
    for y0 in (0, H - 22):                       # bande « tresse » dorée, comme sur le site
        d.rectangle((0, y0, W, y0 + 22), fill=OR)
        for xx in range(0, W + 36, 36):
            d.polygon([(xx, y0 + (22 if y0 == 0 else 0)), (xx + 18, y0 + (7 if y0 == 0 else 15)), (xx + 36, y0 + (22 if y0 == 0 else 0))], fill=VERT)
    return im

def affiche(W, H, nom_fichier):
    im = fond(W, H); vert = H > 1500
    y = 105 if not vert else 150
    pastille(im, "      TRESSEUSE DE LA SEMAINE", W / 2, y, F(BOLD, 42), OR, ENCRE)
    import math
    tw = ImageDraw.Draw(im).textlength("      TRESSEUSE DE LA SEMAINE", font=F(BOLD, 42)); sx, sy, R = W / 2 - tw / 2 + 16, y, 20
    ImageDraw.Draw(im).polygon([(sx + (R if k % 2 == 0 else R * .45) * math.sin(k * math.pi / 5), sy - (R if k % 2 == 0 else R * .45) * math.cos(k * math.pi / 5)) for k in range(10)], fill=ENCRE)
    d = ImageDraw.Draw(im)
    d.text((W / 2, y + 140), NOM, font=F(BOLD, 150), fill=BLANC, anchor="mm", stroke_width=6, stroke_fill=VERT_F)
    d.text((W / 2, y + 245), LIEU, font=F(BOLD, 52), fill=CREME, anchor="mm")
    # mosaïque : une grande photo à gauche, trois petites à droite
    top = y + 320; bas = H - (230 if not vert else 380); g = 18; m = 50
    hh = bas - top; wl = int((W - 2 * m - g) * .58); wr = W - 2 * m - g - wl; hs = (hh - 2 * g) // 3
    P = [photo(i) for i in (1, 2, 3, 4)]
    ombre(im, (m, top, m + wl, bas), 36); im.alpha_composite(cadre(P[0], wl, hh, foc=.3), (m, top))
    for k, (p, foc) in enumerate(zip(P[1:], (.3, .08, .32))):
        x0, y0 = m + wl + g, top + k * (hs + g)
        ombre(im, (x0, y0, x0 + wr, y0 + hs), 28); im.alpha_composite(cadre(p, wr, hs, 28, foc), (x0, y0))
    pastille(im, "🏠  Se déplace à domicile".replace("🏠  ", ""), m + wl / 2, bas - 50, F(BOLD, 34), BLANC, VERT)
    yb = bas + (95 if not vert else 120)
    if vert:
        d = ImageDraw.Draw(im); d.text((W / 2, yb), "Trouve-la sur", font=F(REG, 46), fill=CREME, anchor="mm"); yb += 95
    pastille(im, "tresseuses237.com", W / 2, yb, F(BOLD, 58), OR, ENCRE)
    l = LOGO.resize((70, 70), Image.LANCZOS); im.alpha_composite(l, (int(W / 2 - 35), int(yb + 62)))
    im.convert("RGB").save(f"{OUT}/{nom_fichier}", quality=95)

affiche(1080, 1350, "brinda-affiche-4x5.png")
affiche(1080, 1920, "brinda-affiche-verticale.png")
print("ok")
