# Affiche carrée 1200x1200 « Gagne de l'argent avec un PDF » (mise en page inspirée de la référence :
# fond rouge, bloc jaune derrière la personne, carte titre blanche, deux cartes d'étapes).
import os
from PIL import Image, ImageDraw, ImageFont, ImageFilter
ICI = os.path.dirname(os.path.abspath(__file__))
FD = "/mnt/skills/examples/canvas-design/canvas-fonts/"
def F(n, s): return ImageFont.truetype(FD + n, s)
def FIT(n, s, txt, maxw):
    """Police n à la taille s, réduite jusqu'à ce que txt tienne dans maxw."""
    while s > 10 and ImageDraw.Draw(Image.new("RGB", (1, 1))).textlength(txt, font=F(n, s)) > maxw: s -= 1
    return F(n, s)
COND, BOLD, REG = "BigShoulders-Bold.ttf", "BricolageGrotesque-Bold.ttf", "BricolageGrotesque-Regular.ttf"
ROUGE, ROUGE_F, JAUNE, JAUNE_C, ENCRE, BLANC = (232, 16, 16), (160, 0, 8), (252, 196, 40), (255, 243, 160), (28, 28, 28), (255, 255, 255)
W = H = 1200
LOGOS = "/tmp/claude-0/-home-user-github/4f1f0a20-39e2-511a-a2dc-58c799dfcbb4/scratchpad/pdfvid/logos"

im = Image.new("RGB", (W, H), ROUGE)
# carrés en relief dans le fond, puis assombrissement vers le bas
calque = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(calque)
for x, y, s in ((-60, 120, 260), (980, -40, 300), (1020, 520, 240), (60, 900, 200), (700, 980, 260), (380, -120, 220)):
    d.rounded_rectangle((x, y, x + s, y + s), 30, outline=(255, 70, 60, 70), width=40)
im.paste(calque.rotate(12, resample=Image.BICUBIC), (0, 0), calque.rotate(12, resample=Image.BICUBIC))
ombre = Image.new("RGBA", (W, H), (0, 0, 0, 0)); do = ImageDraw.Draw(ombre)
for y in range(600, H): do.line([(0, y), (W, y)], fill=(70, 0, 0, int(200 * (y - 600) / 600)))
im.paste(ombre, (0, 0), ombre)
d = ImageDraw.Draw(im)

# bloc jaune + personne
d.rounded_rectangle((135, 80, 810, 1040), 60, fill=JAUNE)
p = Image.open(f"{ICI}/photo-detouree.png").convert("RGBA")
pw = 860; p = p.resize((pw, int(p.height * pw / p.width)), Image.LANCZOS)
sh = Image.new("RGBA", p.size, (0, 0, 0, 0)); sh.putalpha(p.split()[3].point(lambda v: int(v * .35)))
sh = sh.filter(ImageFilter.GaussianBlur(14))
px, py = 0, 150
im.paste(sh, (px + 14, py + 18), sh); im.paste(p, (px, py), p)
# bas assombri par-dessus la photo pour le pied de page
fondu = Image.new("RGBA", (W, H), (0, 0, 0, 0)); df = ImageDraw.Draw(fondu)
for y in range(980, H): df.line([(0, y), (W, y)], fill=(110, 0, 4, min(255, int(255 * (y - 980) / 110))))
im.paste(fondu, (0, 0), fondu); d = ImageDraw.Draw(im)

def carte(box, r, fill):
    x0, y0, x1, y1 = box
    s = Image.new("RGBA", (W, H), (0, 0, 0, 0)); ImageDraw.Draw(s).rounded_rectangle((x0 + 8, y0 + 14, x1 + 8, y1 + 14), r, fill=(0, 0, 0, 90))
    s = s.filter(ImageFilter.GaussianBlur(14)); im.paste(s, (0, 0), s)
    ImageDraw.Draw(im).rounded_rectangle(box, r, fill=fill)

# carte titre
carte((590, 130, 1065, 490), 48, BLANC); d = ImageDraw.Draw(im)
d.text((828, 200), "GAGNE DE L'ARGENT", font=FIT(BOLD, 40, "GAGNE DE L'ARGENT", 400), fill=ENCRE, anchor="mm")
d.text((828, 310), "AVEC UN PDF", font=FIT(COND, 150, "AVEC UN PDF", 410), fill=JAUNE, anchor="mm", stroke_width=2, stroke_fill=(220, 160, 10))
d.rounded_rectangle((640, 395, 1015, 450), 28, fill=ROUGE)
d.text((828, 422), "même pendant que tu dors", font=FIT(BOLD, 30, "même pendant que tu dors", 340), fill=BLANC, anchor="mm")

def logo(path, cote):
    l = Image.open(path).convert("RGB")
    if "momo" in path: l = l.crop((430, 260, 2130, 1180))
    l = l.resize((cote, int(l.height * cote / l.width)), Image.LANCZOS)
    m = Image.new("L", l.size, 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, l.width - 1, l.height - 1), 10, fill=255); return l, m

def etape(y0, fond, titre_col, num, titre, pastille, contour, ligne, sous_col, logos=False):
    carte((590, y0, 1065, y0 + 230), 48, fond); d = ImageDraw.Draw(im)
    ft = FIT(COND, 54, titre, 360); d.text((670, y0 + 58), titre, font=ft, fill=titre_col, anchor="lm")
    tw = d.textlength(titre, font=ft)
    if 690 + tw < 1000: d.line([(690 + tw, y0 + 60), (1030, y0 + 60)], fill=titre_col, width=2)
    d.rounded_rectangle((665, y0 + 98, 890, y0 + 148), 25, fill=ROUGE)
    d.text((777, y0 + 123), pastille, font=FIT(BOLD, 28, pastille, 200), fill=BLANC, anchor="mm")
    d.rounded_rectangle((898, y0 + 98, 1030, y0 + 148), 25, outline=JAUNE, width=4, fill=fond)
    d.text((964, y0 + 123), contour, font=FIT(BOLD, 26, contour, 112), fill=titre_col if fond != ROUGE_F else BLANC, anchor="mm")
    d.text((670, y0 + 186), ligne, font=FIT(BOLD, 27, ligne, 370), fill=sous_col, anchor="lm")
    # pastille ronde « 01 ÉTAPE »
    cx, cy = 588, y0 + 100
    d.ellipse((cx - 64, cy - 64, cx + 64, cy + 64), fill=BLANC)
    d.text((cx, cy - 18), num, font=F(COND, 64), fill=ROUGE, anchor="mm")
    d.text((cx, cy + 30), "ÉTAPE", font=F(BOLD, 22), fill=ENCRE, anchor="mm")

etape(520, ROUGE_F, BLANC, "01", "CRÉE TON GUIDE", "Ton savoir-faire", "10 pages",
      "Ce que tu sais déjà faire", JAUNE)
etape(770, JAUNE_C, ROUGE, "02", "VENDS SUR CHARIOW", "Orange Money", "MTN MoMo",
      "Tout est automatique", ENCRE)
# pied de page : abonnement
bx, by = 150, 1118
d.pieslice((bx - 20, by - 26, bx + 20, by + 18), 180, 360, fill=BLANC); d.rectangle((bx - 20, by - 4, bx + 20, by + 10), fill=BLANC)
d.rectangle((bx - 26, by + 8, bx + 26, by + 14), fill=BLANC); d.ellipse((bx - 6, by + 13, bx + 6, by + 25), fill=BLANC)
d.text((190, 1120), "ABONNE-TOI", font=F(COND, 56), fill=BLANC, anchor="lm")
d.text((1065, 1120), "pour plus d'astuces argent", font=F(BOLD, 32), fill=JAUNE, anchor="rm")

os.makedirs(f"{ICI}/../livrable", exist_ok=True)
im.save(f"{ICI}/../livrable/affiche-pdf-mobile-money.png")
print("ok")
