# Couvertures « style YouTube » de l'épisode 2 : fond sombre, halo orange, photo détourée à gauche, gros titre jaune et blanc.
# Usage : python3 couverture_pro.py
import os
from PIL import Image, ImageDraw, ImageFont, ImageFilter
ICI = os.path.dirname(os.path.abspath(__file__)); OUT = f"{ICI}/livrable"
FD = "/mnt/skills/examples/canvas-design/canvas-fonts/"
def F(n, s): return ImageFont.truetype(FD + n, s)
BI, B, IT, R = "InstrumentSans-BoldItalic.ttf", "InstrumentSans-Bold.ttf", "InstrumentSans-Italic.ttf", "InstrumentSans-Regular.ttf"
JAUNE, ORANGE, BLANC, NOIR = (255, 214, 10), (255, 106, 20), (255, 255, 255), (12, 10, 9)
PHOTO = Image.open(f"{ICI}/photo-detouree.png").convert("RGBA")

def fond(w, h, gx, gy, r):
    im = Image.new("RGBA", (w, h), NOIR + (255,))
    g = Image.new("RGBA", (w, h), (0, 0, 0, 0)); d = ImageDraw.Draw(g)
    for k in range(30, 0, -1):
        a = int(10 + 6 * (30 - k)); rr = r * k / 30
        d.ellipse((gx - rr, gy - rr, gx + rr, gy + rr), fill=(255, 110 + 3 * (30 - k), 20, min(255, a)))
    g = g.filter(ImageFilter.GaussianBlur(r * 0.35)); im.alpha_composite(g)
    # vignette sombre à droite
    v = Image.new("L", (w, h), 0); dv = ImageDraw.Draw(v)
    for x in range(w): dv.line((x, 0, x, h), fill=int(150 * max(0, (x - w * 0.35) / (w * 0.65))))
    im.alpha_composite(Image.new("RGBA", (w, h), NOIR + (255,)), (0, 0)) if False else None
    noir = Image.new("RGBA", (w, h), NOIR + (0,)); noir.putalpha(v); im.alpha_composite(noir)
    return im

def lueur(im, calque, x, y, col=ORANGE, r=18):
    """pose un texte avec une ombre douce pour qu'il ressorte."""
    sh = Image.new("RGBA", im.size, (0, 0, 0, 0)); sh.alpha_composite(calque, (x, y + 6))
    a = sh.split()[3].filter(ImageFilter.GaussianBlur(r)); s = Image.new("RGBA", im.size, (0, 0, 0, 255)); s.putalpha(a.point(lambda v: int(v * 0.8)))
    im.alpha_composite(s); im.alpha_composite(calque, (x, y))

def texte(txt, f, col):
    d0 = ImageDraw.Draw(Image.new("RGB", (1, 1))); b = d0.textbbox((0, 0), txt, font=f)
    c = Image.new("RGBA", (b[2] - b[0] + 20, b[3] - b[1] + 20), (0, 0, 0, 0)); ImageDraw.Draw(c).text((10 - b[0], 10 - b[1]), txt, font=f, fill=col); return c

def pilule(txt, s, plein=False):
    f = F(B, s); t = texte(txt, f, BLANC); w, h = t.width + 2 * s, t.height + s
    c = Image.new("RGBA", (w, h), (0, 0, 0, 0)); d = ImageDraw.Draw(c)
    if plein: d.rounded_rectangle((0, 0, w - 1, h - 1), h // 2, fill=ORANGE)
    else: d.rounded_rectangle((2, 2, w - 3, h - 3), h // 2, outline=ORANGE, width=4, fill=(40, 18, 8, 200))
    c.alpha_composite(t, ((w - t.width) // 2, (h - t.height) // 2)); return c

def entoure(txt, s):
    """texte en italique entouré d'un trait orange façon stylo."""
    t = texte(txt, F(IT, s), BLANC); w, h = t.width + 2 * s, t.height + int(1.2 * s)
    c = Image.new("RGBA", (w, h), (0, 0, 0, 0)); d = ImageDraw.Draw(c)
    d.ellipse((4, 4, w - 4, h - 4), outline=ORANGE, width=6, fill=(18, 12, 10, 220)); d.arc((10, 0, w - 2, h - 10), 200, 330, fill=ORANGE, width=5)
    c.alpha_composite(t, ((w - t.width) // 2, (h - t.height) // 2)); return c

def mini_affiche(titre, coul, w=130, h=170):
    c = Image.new("RGBA", (w, h), (0, 0, 0, 0)); d = ImageDraw.Draw(c)
    d.rounded_rectangle((0, 0, w, h), 16, fill=(250, 246, 240)); d.rounded_rectangle((0, 0, w, 40), 16, fill=coul); d.rectangle((0, 24, w, 40), fill=coul)
    d.text((w / 2, h * 0.55), titre, font=F(B, 30), fill=coul, anchor="mm")
    d.rounded_rectangle((18, h - 36, w - 18, h - 16), 10, fill=(30, 30, 30)); return c

def flotter(im, c, x, y, rot, flou=0):
    c = c.rotate(rot, resample=Image.BICUBIC, expand=True)
    if flou: c = c.filter(ImageFilter.GaussianBlur(flou))
    im.alpha_composite(c, (int(x - c.width / 2), int(y - c.height / 2)))

def personne(im, hauteur, cx, bas):
    p = PHOTO.resize((int(PHOTO.width * hauteur / PHOTO.height), hauteur), Image.LANCZOS)
    # léger contour orange derrière la personne
    a = p.split()[3].filter(ImageFilter.GaussianBlur(14)); halo = Image.new("RGBA", p.size, ORANGE + (0,)); halo.putalpha(a.point(lambda v: int(v * 0.55)))
    im.alpha_composite(halo, (int(cx - p.width / 2), bas - p.height)); im.alpha_composite(p, (int(cx - p.width / 2), bas - p.height))

# ---------- YouTube / Facebook : 1280 x 720
W, H = 1280, 720; im = fond(W, H, 120, 60, 520); d = ImageDraw.Draw(im)
d.arc((-120, -60, 760, 520), 200, 300, fill=(255, 255, 255, 90), width=3)
flotter(im, mini_affiche("PROMO", (230, 57, 70)), 60, 330, 12, 2)
flotter(im, mini_affiche("MENU", (255, 140, 0)), 520, 150, -10, 3)
personne(im, 740, 240, H + 60)
x0 = 640
im.alpha_composite(pilule("Épisode 2 · 1 idée de business", 30), (x0 + 50, 70))
lueur(im, texte("Créateur", F(BI, 112), JAUNE), x0, 150)
lueur(im, texte("d'affiches", F(BI, 112), JAUNE), x0, 270)
lueur(im, texte("le business que tu peux lancer", F(B, 38), BLANC), x0 + 10, 420)
im.alpha_composite(entoure("avec ton téléphone", 40), (x0 + 90, 485))
im.alpha_composite(pilule("Jumota Agency", 24), (x0 + 20, 640))
im.alpha_composite(pilule("abonne-toi", 24, True), (W - 220, 640))
im.convert("RGB").save(f"{OUT}/couverture-youtube-pro.png")

# ---------- vertical : 1080 x 1920
W, H = 1080, 1920; im = fond(W, H, 160, 1150, 900); d = ImageDraw.Draw(im)
im.alpha_composite(pilule("Épisode 2 · 1 idée de business", 40), (W // 2 - 330, 150))
t = texte("Créateur", F(BI, 190), JAUNE); lueur(im, t, (W - t.width) // 2, 260)
t = texte("d'affiches", F(BI, 190), JAUNE); lueur(im, t, (W - t.width) // 2, 460)
t = texte("le business que tu peux lancer", F(B, 62), BLANC); lueur(im, t, (W - t.width) // 2, 680)
flotter(im, mini_affiche("PROMO", (230, 57, 70), 180, 240), 120, 1080, 14, 2)
flotter(im, mini_affiche("MENU", (255, 140, 0), 180, 240), 960, 1040, -12, 2)
e = entoure("avec ton téléphone", 52); im.alpha_composite(e, ((W - e.width) // 2, 780))
personne(im, 1040, W // 2, H + 40)
im.convert("RGB").save(f"{OUT}/couverture-verticale-pro.png")
print("ok")

# ---------- Facebook : 1080 x 1350 (4:5, le format qui prend le plus de place dans le fil)
W, H = 1080, 1350; im = fond(W, H, 150, 120, 700); d = ImageDraw.Draw(im)
d.arc((-200, -120, 900, 760), 200, 300, fill=(255, 255, 255, 90), width=3)
flotter(im, mini_affiche("PROMO", (230, 57, 70), 160, 210), 90, 620, 12, 2)
flotter(im, mini_affiche("MENU", (255, 140, 0), 160, 210), 520, 160, -10, 3)
personne(im, 1060, 250, H + 80)
x0 = 560
im.alpha_composite(pilule("Épisode 2", 34), (x0 + 30, 300))
t = texte("Créateur", F(BI, 104), JAUNE); lueur(im, t, x0 - 20, 400)
t = texte("d'affiches", F(BI, 104), JAUNE); lueur(im, t, x0 - 20, 520)
lueur(im, texte("le business que", F(B, 56), BLANC), x0, 690)
lueur(im, texte("tu peux lancer", F(B, 56), BLANC), x0, 760)
e = entoure("avec ton téléphone", 36); im.alpha_composite(e, (W - e.width - 20, 900))
im.alpha_composite(pilule("Jumota Agency", 28), (x0 + 30, 1210))
im.convert("RGB").save(f"{OUT}/couverture-facebook-pro.png")
print("ok fb")
