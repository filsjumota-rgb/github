# Miniatures de la vidéo de présentation : verticale (TikTok / Shorts) et horizontale (YouTube).
import os
from PIL import Image, ImageDraw, ImageFont, ImageFilter
ICI = os.path.dirname(os.path.abspath(__file__)); BASE = os.path.dirname(ICI)
FB = "/mnt/skills/examples/canvas-design/canvas-fonts/BricolageGrotesque-Bold.ttf"
VERT, OR, ENCRE, ROUGE, BLANC = (15, 90, 58), (232, 163, 23), (24, 35, 28), (229, 72, 77), (255, 255, 255)
photo = Image.open(f"{BASE}/work/mini/s60.5.png").convert("RGB").crop((0, 200, 1080, 1920))  # sans le filigrane
logo = Image.open("/home/user/github/tresseuses/site/icon-512.png").convert("RGBA")
F = lambda s: ImageFont.truetype(FB, s)

def pastille(img, txt, cx, cy, taille, fond, encre, rot=0):
    d0 = ImageDraw.Draw(img); f = F(taille)
    w = int(d0.textlength(txt, font=f)) + int(taille * 1.1); h = int(taille * 1.55)
    calque = Image.new("RGBA", (w + 60, h + 60), (0, 0, 0, 0)); d = ImageDraw.Draw(calque)
    d.rounded_rectangle((36, 42, 36 + w, 42 + h), int(h * .3), fill=(0, 0, 0, 110))
    calque = calque.filter(ImageFilter.GaussianBlur(8)); d = ImageDraw.Draw(calque)
    d.rounded_rectangle((30, 30, 30 + w, 30 + h), int(h * .3), fill=fond)
    d.text((30 + w / 2, 30 + h / 2 + taille * .02), txt, font=f, fill=encre, anchor="mm")
    calque = calque.rotate(rot, expand=True, resample=Image.BICUBIC)
    img.alpha_composite(calque, (int(cx - calque.width / 2), int(cy - calque.height / 2)))

def contour(img, txt, cx, cy, taille, col):
    d = ImageDraw.Draw(img)
    d.text((cx, cy), txt, font=F(taille), fill=col, anchor="mm", stroke_width=max(8, taille // 9), stroke_fill=(0, 0, 0))

# --- Verticale 1080x1920 ---
v = Image.new("RGBA", (1080, 1920), VERT)
p = photo.resize((1080, int(1720 * 1080 / 1080)), Image.LANCZOS)
v.paste(p, (0, 200))
# dégradé vert en haut et en bas pour la lisibilité
g = Image.new("RGBA", (1080, 1920), (0, 0, 0, 0)); dg = ImageDraw.Draw(g)
for y in range(0, 720):
    dg.line([(0, y), (1080, y)], fill=VERT + (int(255 * max(0, 1 - y / 720) ** 1.2),))
for y in range(1300, 1920):
    dg.line([(0, y), (1080, y)], fill=VERT + (int(255 * min(1, (y - 1300) / 420)),))
v.alpha_composite(g)
pastille(v, "TRESSEUSES,", 540, 190, 92, OR, ENCRE, 3)
contour(v, "PLUS DE", 540, 360, 150, BLANC)
contour(v, "CLIENTES ?", 540, 520, 150, OR)
pastille(v, "INSCRIPTION GRATUITE", 540, 1510, 70, ROUGE, BLANC, -3)
pastille(v, "tresseuses237.com", 540, 1690, 80, OR, ENCRE)
l = logo.resize((110, 110), Image.LANCZOS); v.alpha_composite(l, (485, 1790))
v.convert("RGB").save(f"{BASE}/livrable/miniature-verticale.png")

# --- Horizontale 1280x720 (YouTube) ---
h = Image.new("RGBA", (1280, 720), VERT)
ph = photo.crop((0, 380, 1080, 1460)).resize((720, 720), Image.LANCZOS)
h.paste(ph, (560, 0))
g = Image.new("RGBA", (1280, 720), (0, 0, 0, 0)); dg = ImageDraw.Draw(g)
for x in range(560, 860):
    dg.line([(x, 0), (x, 720)], fill=VERT + (int(255 * (1 - (x - 560) / 300) ** 1.5),))
h.alpha_composite(g)
pastille(h, "TRESSEUSES,", 300, 110, 56, OR, ENCRE, 3)
contour(h, "PLUS DE", 320, 250, 104, BLANC)
contour(h, "CLIENTES ?", 320, 365, 104, OR)
pastille(h, "INSCRIPTION GRATUITE", 320, 500, 44, ROUGE, BLANC, -3)
pastille(h, "tresseuses237.com", 320, 615, 52, OR, ENCRE)
h.convert("RGB").save(f"{BASE}/livrable/miniature-youtube.png", quality=95)
print("ok")

# --- Affiche Facebook 1080x1350 (format 4:5, le mieux affiché dans le fil) ---
fb = Image.new("RGBA", (1080, 1350), VERT)
pf = photo.crop((0, 140, 1080, 1490)).resize((1080, 1350), Image.LANCZOS)
fb.paste(pf, (0, 0))
g = Image.new("RGBA", (1080, 1350), (0, 0, 0, 0)); dg = ImageDraw.Draw(g)
for y in range(0, 640):
    dg.line([(0, y), (1080, y)], fill=VERT + (int(255 * max(0, 1 - y / 640) ** 1.1),))
for y in range(900, 1350):
    dg.line([(0, y), (1080, y)], fill=VERT + (int(255 * min(1, (y - 900) / 300)),))
fb.alpha_composite(g)
pastille(fb, "TRESSEUSES,", 540, 120, 80, OR, ENCRE, 3)
contour(fb, "PLUS DE", 540, 255, 118, BLANC)
contour(fb, "CLIENTES ?", 540, 385, 118, OR)
pastille(fb, "INSCRIPTION GRATUITE", 540, 1070, 64, ROUGE, BLANC, -3)
pastille(fb, "tresseuses237.com", 540, 1230, 76, OR, ENCRE)
fb.convert("RGB").save(f"{BASE}/livrable/affiche-facebook.png")
print("facebook ok")
