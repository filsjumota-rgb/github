# Couvertures (miniatures) de la vidéo « Comment ça marche » et de l'extrait « Installe l'application ».
# Usage : python3 couvertures.py DOSSIER_CAPTURES
import sys
SCR = sys.argv[1]; sys.argv = [sys.argv[0], SCR, "v"]
import motion as M
from motion import *

def contour(im, txt, cx, cy, f, col):
    ImageDraw.Draw(im).text((cx, cy), txt, font=f, fill=col, anchor="mm", stroke_width=max(6, f.size // 10), stroke_fill=VERT_F)

def fit(txt, s, maxw):
    d = ImageDraw.Draw(Image.new("RGB", (1, 1)))
    while d.textlength(txt, font=F(BOLD, s)) > maxw: s -= 2
    return F(BOLD, s)

def pastille(im, txt, cx, cy, f, fond, encre):
    d = ImageDraw.Draw(im); w = d.textlength(txt, font=f) + f.size * 1.2; h = f.size * 1.7
    s = Image.new("RGBA", im.size, (0, 0, 0, 0)); ImageDraw.Draw(s).rounded_rectangle((cx - w / 2 + 6, cy - h / 2 + 10, cx + w / 2 + 6, cy + h / 2 + 10), h / 2, fill=(0, 0, 0, 90))
    im.alpha_composite(s.filter(ImageFilter.GaussianBlur(10)))
    d.rounded_rectangle((cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2), h / 2, fill=fond)
    d.text((cx, cy), txt, font=f, fill=encre, anchor="mm")

def tel(t, h):
    im, _ = telephone(t); im = im.crop(im.getbbox())
    return im.resize((int(im.width * h / im.height), h), Image.LANCZOS)

def couverture(W, H, t, haut, gros, gros2, pilules, nom):
    im = fond(W, H).convert("RGBA"); vert = H > W
    if vert:
        pastille(im, haut, W / 2, 130, F(BOLD, 46), BLANC, VERT)
        contour(im, gros, W / 2, 275, fit(gros, 130, W - 80), OR)
        contour(im, gros2, W / 2, 410, fit(gros2, 110, W - 80), BLANC)
        p = tel(t, 1650); im.alpha_composite(p, (int(W / 2 - p.width * .40), 490))
        y = H - 330
        for k, txt in enumerate(pilules): pastille(im, txt, W / 2, y + k * 0, F(BOLD, 44), OR, ENCRE)
        pastille(im, "tresseuses237.com", W / 2, H - 190, F(BOLD, 58), BLANC, VERT)
    else:
        X = W * .33
        pastille(im, haut, X, H * .17, F(BOLD, int(H * .05)), BLANC, VERT)
        contour(im, gros, X, H * .36, fit(gros, int(H * .15), W * .6), OR)
        contour(im, gros2, X, H * .54, fit(gros2, int(H * .13), W * .6), BLANC)
        pastille(im, pilules[0], X, H * .72, F(BOLD, int(H * .045)), OR, ENCRE)
        pastille(im, "tresseuses237.com", X, H * .86, F(BOLD, int(H * .055)), BLANC, VERT)
        p = tel(t, int(H * 1.25)); im.alpha_composite(p, (int(W * .78 - p.width * .42), int(H * .1)))
    im.convert("RGB").save(f"{OUT}/{nom}", quality=95)

TP, TI = 21.0, 77.6           # écran « profil » et icône sur l'écran d'accueil
for W, H, suf in ((1080, 1920, "verticale"), (1280, 720, "youtube")):
    couverture(W, H, TP, "Tresseuses du Cameroun", "COMMENT ÇA", "MARCHE ?", ["Clientes · Tresseuses · Application"], f"couverture-comment-ca-marche-{suf}.png")
    couverture(W, H, TI, "Android et iPhone", "INSTALLE", "L'APPLICATION", ["Gratuit · 10 secondes"], f"couverture-installer-{suf}.png")
print("ok")

# Instagram : format 4:5 (1080x1350), celui de la grille du profil et des publications.
def couverture_insta(t, haut, gros, gros2, pilule, nom):
    W, H = 1080, 1350; im = fond(W, H).convert("RGBA")
    pastille(im, haut, W / 2, 85, F(BOLD, 40), BLANC, VERT)
    contour(im, gros, W / 2, 195, fit(gros, 115, W - 100), OR)
    contour(im, gros2, W / 2, 310, fit(gros2, 100, W - 100), BLANC)
    p = tel(t, 1200); im.alpha_composite(p, (int(W / 2 - p.width * .40), 380))
    pastille(im, pilule, W / 2, H - 205, F(BOLD, 40), OR, ENCRE)
    pastille(im, "tresseuses237.com", W / 2, H - 95, F(BOLD, 52), BLANC, VERT)
    im.convert("RGB").save(f"{OUT}/{nom}", quality=95)
couverture_insta(TP, "Tresseuses du Cameroun", "COMMENT ÇA", "MARCHE ?", "Clientes · Tresseuses · Application", "couverture-comment-ca-marche-instagram.png")
couverture_insta(TI, "Android et iPhone", "INSTALLE", "L'APPLICATION", "Gratuit · 10 secondes", "couverture-installer-instagram.png")
