# Couvertures de l'épisode 2 « Créateur d'affiches » : verticale (TikTok / Shorts / Reels) et horizontale (YouTube / Facebook).
# Même style que l'épisode 1 : fond clair quadrillé, Instrument Sans/Serif, orange.
# Usage : python3 couverture.py <video_source.mp4>
import os, sys, subprocess
from PIL import Image, ImageDraw, ImageFont, ImageFilter
ICI = os.path.dirname(os.path.abspath(__file__)); OUT = f"{ICI}/livrable"
FD = "/mnt/skills/examples/canvas-design/canvas-fonts/"
def F(n, s): return ImageFont.truetype(FD + n, s)
SANSB, SERIF = "InstrumentSans-Bold.ttf", "InstrumentSerif-Italic.ttf"
ENCRE, GRIS, ACC, BLANC = (22, 22, 22), (110, 110, 110), (255, 90, 31), (255, 255, 255)
FOND = (244, 242, 238)

def visage(t):
    p = f"{OUT}/tmp_visage.png"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(t), "-i", sys.argv[1], "-frames:v", "1", "-vf", "scale=1080:1920", p], check=True)
    im = Image.open(p).convert("RGBA"); os.remove(p); return im

def fond(w, h):
    im = Image.new("RGBA", (w, h), FOND + (255,)); d = ImageDraw.Draw(im)
    for x in range(0, w, 60): d.line((x, 0, x, h), fill=(232, 229, 223), width=2)
    for y in range(0, h, 60): d.line((0, y, w, y), fill=(232, 229, 223), width=2)
    return im

def carte(img, r=40):
    w, h = img.size; c = Image.new("RGBA", (w + 80, h + 80), (0, 0, 0, 0)); d = ImageDraw.Draw(c)
    d.rounded_rectangle((40, 54, 40 + w, 54 + h), r, fill=(0, 0, 0, 70)); c = c.filter(ImageFilter.GaussianBlur(16))
    m = Image.new("L", (w, h), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, w, h), r, fill=255)
    c.paste(img, (40, 40), m); return c

def pastille(txt, s=36):
    f = F(SANSB, s); w = int(ImageDraw.Draw(Image.new("RGB", (1, 1))).textlength(txt, font=f)) + int(s * 2.9); h = int(s * 1.95)
    c = Image.new("RGBA", (w, h), (0, 0, 0, 0)); d = ImageDraw.Draw(c)
    d.rounded_rectangle((0, 0, w, h), h // 2, fill=ENCRE); d.ellipse((s * 0.72, h / 2 - s * 0.3, s * 1.32, h / 2 + s * 0.3), fill=ACC)
    d.text((s * 1.8, h / 2), txt, font=f, fill=BLANC, anchor="lm"); return c

def affiche(titre, sous, coul, fond_c, w=300, h=400):
    """Petite affiche d'exemple dessinée (aucun logo ni image d'autrui)."""
    c = Image.new("RGBA", (w, h), fond_c + (255,)); d = ImageDraw.Draw(c)
    d.rectangle((0, 0, w, 90), fill=coul)
    d.text((w / 2, 45), sous, font=F(SANSB, 30), fill=BLANC, anchor="mm")
    ys = h * 0.47
    for i, l in enumerate(titre.split("\n")): d.text((w / 2, ys + i * 60), l, font=F(SANSB, 46), fill=coul, anchor="mm")
    d.rounded_rectangle((40, h - 80, w - 40, h - 32), 24, fill=ENCRE); d.text((w / 2, h - 56), "Infos WhatsApp", font=F(SANSB, 24), fill=BLANC, anchor="mm")
    return carte(c, 22)

def poser(im, c, cx, cy, rot=0, s=1.0):
    if s != 1: c = c.resize((int(c.width * s), int(c.height * s)), Image.LANCZOS)
    if rot: c = c.rotate(rot, resample=Image.BICUBIC, expand=True)
    im.alpha_composite(c, (int(cx - c.width / 2), int(cy - c.height / 2)))

AFF = [("PROMO\n-30 %", "CE WEEK-END", (230, 57, 70), (255, 244, 236)),
       ("GRANDE\nOUVERTURE", "SAMEDI 10 H", (15, 90, 58), (240, 248, 242)),
       ("MENU\nDU JOUR", "RESTAURANT", (255, 140, 0), (255, 248, 230))]
V = visage(112.0)

# ---------- verticale 1080 x 1920
W, H = 1080, 1920; im = fond(W, H); d = ImageDraw.Draw(im)
poser(im, pastille("Épisode 2 · 1 idée de business"), W / 2, 190)
d.text((W / 2, 360), "Créateur d'affiches", font=F(SANSB, 104), fill=ENCRE, anchor="mm")
d.text((W / 2, 480), "le business que tu peux lancer", font=F(SANSB, 60), fill=ENCRE, anchor="mm")
d.text((W / 2, 610), "avec ton téléphone", font=F(SERIF, 124), fill=ACC, anchor="mm")
for (t, s, c, f), x, r in zip(AFF, (230, 540, 850), (8, 0, -8)): poser(im, affiche(t, s, c, f), x, 950 + (0 if r == 0 else 30), r, 0.92)
poser(im, carte(V.crop((140, 560, 940, 1160)).resize((700, 525))), W / 2, 1480)
d.text((W / 2, 1850), "1 affiche en 15 minutes", font=F(SANSB, 54), fill=GRIS, anchor="mm")
im.convert("RGB").save(f"{OUT}/couverture-verticale.png")

# ---------- horizontale 1280 x 720
W, H = 1280, 720; im = fond(W, H); d = ImageDraw.Draw(im)
f = V.crop((180, 380, 900, 1340)).resize((480, 640))
poser(im, carte(f, 36), 1010, 370)
poser(im, pastille("Épisode 2 · 1 idée de business", 26), 330, 80)
d.text((60, 170), "Créateur d'affiches", font=F(SANSB, 70), fill=ENCRE, anchor="lm")
d.text((60, 250), "le business que tu peux lancer", font=F(SANSB, 44), fill=ENCRE, anchor="lm")
d.text((60, 330), "avec ton téléphone", font=F(SERIF, 90), fill=ACC, anchor="lm")
for (t, s, c, fc), x, r in zip(AFF, (170, 400, 630), (7, 0, -7)): poser(im, affiche(t, s, c, fc), x, 555, r, 0.56)
im.convert("RGB").save(f"{OUT}/couverture-youtube.png")
print("ok")
