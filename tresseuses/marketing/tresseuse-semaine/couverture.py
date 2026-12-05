# Couvertures de la vidéo « Tresseuse de la semaine » : verticale (TikTok, Reels) et 4:5 (grille Instagram, Facebook).
# Usage : python3 couverture.py DOSSIER_PHOTOS [numéro de photo, défaut 3]
import sys, math
import numpy as np
from PIL import Image, ImageDraw
N = int(sys.argv[2]) if len(sys.argv) > 2 else 3
sys.argv = sys.argv[:2]
from affiche import F, BOLD, REG, VERT, VERT_F, OR, ENCRE, CREME, BLANC, LOGO, NOM, LIEU, OUT, pastille, cadre, photo

def etoile(d, cx, cy, R, col):
    d.polygon([(cx + (R if k % 2 == 0 else R * .45) * math.sin(k * math.pi / 5), cy - (R if k % 2 == 0 else R * .45) * math.cos(k * math.pi / 5)) for k in range(10)], fill=col)

def couverture(W, H, nom, foc):
    im = cadre(photo(N), W, H, 0, foc)
    g = np.zeros((H, W, 4), "uint8"); g[..., :3] = VERT_F
    y = np.arange(H)[:, None]
    a = np.clip((y - H * .42) / (H * .38), 0, 1) ** 1.3 * 235 + np.clip((H * .16 - y) / (H * .16), 0, 1) * 120
    g[..., 3] = np.broadcast_to(a, (H, W)).astype("uint8"); im.alpha_composite(Image.fromarray(g))
    # zone sûre : texte dans le cadre 4:5 central pour la verticale (évite les boutons TikTok en bas)
    s = (H - 1350) / 2 if H > 1350 else 0
    yb = s + 95; txt = "      TRESSEUSE DE LA SEMAINE"; f = F(BOLD, 46)
    pastille(im, txt, W / 2, yb, f, OR, ENCRE)
    tw = ImageDraw.Draw(im).textlength(txt, font=f); etoile(ImageDraw.Draw(im), W / 2 - tw / 2 + 18, yb, 22, ENCRE)
    d = ImageDraw.Draw(im); yn = s + 1350 - 400
    d.text((W / 2, yn), NOM, font=F(BOLD, 210), fill=BLANC, anchor="mm", stroke_width=8, stroke_fill=VERT_F)
    d.text((W / 2, yn + 140), LIEU, font=F(BOLD, 64), fill=CREME, anchor="mm")
    pastille(im, "Se déplace à domicile", W / 2, yn + 250, F(BOLD, 46), BLANC, VERT)
    if H > 1350:
        pastille(im, "tresseuses237.com", W / 2, yn + 385, F(BOLD, 52), OR, ENCRE)
    im.convert("RGB").save(f"{OUT}/{nom}", quality=95)

couverture(1080, 1920, "brinda-couverture-verticale.png", .15)
couverture(1080, 1350, "brinda-couverture-4x5.png", .12)
print("ok")
