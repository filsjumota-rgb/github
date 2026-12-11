# Miniature de Raphaël : on garde l'image d'origine (photo, fond, « ALERTE IA », panneau),
# on efface seulement les textes du titre et on écrit le nouveau titre dans le même style.
# Sorties : 16:9 (YouTube, Facebook) et 9:16 (TikTok, Shorts, Reels).
import sys
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

SRC = sys.argv[1]
FONT = "/usr/share/fonts/opentype/inter/InterDisplay-Black.otf"
S = 2

img = cv2.imread(SRC)
# 1) effacer le texte doré et le gros texte blanc (zones rectangulaires reconstruites depuis le fond)
mask = np.zeros(img.shape[:2], np.uint8)
mask[218:330, 520:1262] = 255
mask[330:530, 505:1240] = 255
img = cv2.inpaint(img, mask, 9, cv2.INPAINT_TELEA)
base = Image.fromarray(cv2.cvtColor(img, cv2.COLOR_BGR2RGB)).convert("RGBA")
o = Image.open(SRC).convert("RGBA")
d = ImageDraw.Draw(base)
# 2) étiquette blanche : on repeint l'intérieur en blanc, et le bandeau jaune en jaune
d.rectangle((878, 33, 1262, 80), fill=o.getpixel((870, 50)))
d.rectangle((478, 576, 1094, 647), fill=o.getpixel((470, 612)))
base = base.resize((base.width * S, base.height * S), Image.LANCZOS)


def F(px):
    return ImageFont.truetype(FONT, int(px * S))


def ajuste(txt, maxw, maxh):
    t = ImageDraw.Draw(Image.new("RGBA", (10, 10)))
    for sz in range(200, 10, -1):
        b = t.textbbox((0, 0), txt, font=F(sz))
        if b[2] - b[0] <= maxw * S and b[3] - b[1] <= maxh * S:
            return F(sz), b
    return F(10), None


def ecrit(im, txt, box, fill, contour=None, sw=0, ombre=False, relief=0, align="center"):
    x0, y0, x1, y1 = box
    ft, b = ajuste(txt, x1 - x0, y1 - y0)
    w, h = b[2] - b[0], b[3] - b[1]
    x = x0 * S + ((x1 - x0) * S - w) / 2 - b[0] if align == "center" else x0 * S - b[0]
    y = y0 * S + ((y1 - y0) * S - h) / 2 - b[1]
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    ld = ImageDraw.Draw(lay)
    if ombre:
        sh = Image.new("RGBA", im.size, (0, 0, 0, 0))
        ImageDraw.Draw(sh).text((x + 6 * S, y + 10 * S), txt, font=ft, fill=(0, 0, 0, 180), stroke_width=sw * S, stroke_fill=(0, 0, 0, 180))
        lay.alpha_composite(sh.filter(ImageFilter.GaussianBlur(6 * S)))
    for i in range(relief * S, 0, -1):   # relief 3D gris
        c = int(115 + 70 * (1 - i / (relief * S)))
        ld.text((x + i * 0.35, y + i), txt, font=ft, fill=(c, c, c + 6), stroke_width=sw * S, stroke_fill=(35, 25, 25))
    if contour:
        ld.text((x, y), txt, font=ft, fill=contour, stroke_width=sw * S, stroke_fill=contour)
    if isinstance(fill[0], tuple):       # dégradé vertical
        m = Image.new("L", im.size, 0)
        ImageDraw.Draw(m).text((x, y), txt, font=ft, fill=255)
        g = Image.new("RGBA", im.size)
        gd = ImageDraw.Draw(g)
        for yy in range(int(y + b[1]), int(y + b[3]) + 1):
            t = (yy - y - b[1]) / max(1, h)
            gd.line((0, yy, im.width, yy), fill=tuple(int(fill[0][k] * (1 - t) + fill[1][k] * t) for k in range(3)) + (255,))
        lay = Image.composite(g, lay, m)
    else:
        ld.text((x, y), txt, font=ft, fill=fill)
    im.alpha_composite(lay)


im = base
ecrit(im, "AVEC CLAUDE + CANVA", (888, 40, 1244, 74), (205, 32, 40))
ecrit(im, "CRÉE TON PRODUIT", (540, 230, 1250, 318), ((255, 226, 70), (250, 160, 20)), contour=(30, 18, 10), sw=7, ombre=True)
ecrit(im, "DIGITAL !", (515, 345, 1225, 500), ((255, 255, 255), (214, 214, 220)), contour=(30, 20, 20), sw=7, ombre=True, relief=14)
ecrit(im, "SANS ÊTRE EXPERT", (486, 592, 1084, 642), (25, 15, 5))

im = im.convert("RGB")
im.save("miniature-16x9-hd.png")
im.resize((1280, 720), Image.LANCZOS).save("miniature-16x9.jpg", quality=93)

# 9:16 : la miniature entière, sans la modifier, sur un fond flou de la même image
V = Image.new("RGB", (1080, 1920))
fond = im.resize((int(1920 * 16 / 9), 1920), Image.LANCZOS)
fond = fond.crop(((fond.width - 1080) // 2, 0, (fond.width - 1080) // 2 + 1080, 1920)).filter(ImageFilter.GaussianBlur(30))
V.paste(fond)
fg = im.resize((1080, 608), Image.LANCZOS)
V.paste(fg, (0, (1920 - 608) // 2))
V.save("miniature-9x16.jpg", quality=93)
print("ok")
