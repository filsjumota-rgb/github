# Couvertures de la vidéo « 24 styles » : TikTok (1080x1920) et Facebook (1080x1350).
import os
from PIL import Image, ImageDraw, ImageFont, ImageFilter
ICI = os.path.dirname(os.path.abspath(__file__))
FB = "/mnt/skills/examples/canvas-design/canvas-fonts/BricolageGrotesque-Bold.ttf"
VERT, OR, ENCRE, BLANC = (15, 90, 58), (232, 163, 23), (24, 35, 28), (255, 255, 255)
F = lambda s: ImageFont.truetype(FB, s)
logo = Image.open("/home/user/github/tresseuses/site/icon-512.png").convert("RGBA")

def couvre(im, W, H, fy=0.5):
    r = max(W / im.width, H / im.height); im = im.resize((round(im.width * r) + 1, round(im.height * r) + 1), Image.LANCZOS)
    x, y = (im.width - W) // 2, int((im.height - H) * fy); return im.crop((x, y, x + W, y + H))

def pastille(img, txt, cx, cy, taille, fond, encre, rot=0):
    f = F(taille); w = int(ImageDraw.Draw(img).textlength(txt, font=f)) + int(taille * 1.1); h = int(taille * 1.55)
    c = Image.new("RGBA", (w + 60, h + 60), (0, 0, 0, 0)); d = ImageDraw.Draw(c)
    d.rounded_rectangle((36, 42, 36 + w, 42 + h), int(h * .3), fill=(0, 0, 0, 110)); c = c.filter(ImageFilter.GaussianBlur(8)); d = ImageDraw.Draw(c)
    d.rounded_rectangle((30, 30, 30 + w, 30 + h), int(h * .3), fill=fond)
    d.text((30 + w / 2, 30 + h / 2), txt, font=f, fill=encre, anchor="mm")
    c = c.rotate(rot, expand=True, resample=Image.BICUBIC); img.alpha_composite(c, (int(cx - c.width / 2), int(cy - c.height / 2)))

def contour(img, txt, cx, cy, taille, col):
    ImageDraw.Draw(img).text((cx, cy), txt, font=F(taille), fill=col, anchor="mm", stroke_width=max(8, taille // 9), stroke_fill=ENCRE)

def couverture(W, H, nom, echelle):
    photo = Image.open(f"{ICI}/photos/{PHOTO}.jpg").convert("RGB")
    if PHOTO == "4": photo = photo.crop((140, 180, 900, 1280))
    im = couvre(photo, W, H, 0.35).convert("RGBA")
    g = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(g)
    haut, bas = int(H * .36), int(H * .62)
    for y in range(haut): d.line([(0, y), (W, y)], fill=VERT + (int(250 * (1 - y / haut) ** 1.1),))
    for y in range(bas, H): d.line([(0, y), (W, y)], fill=VERT + (int(250 * min(1, (y - bas) / (H * .22))),))
    im.alpha_composite(g)
    s = echelle
    contour(im, "24 STYLES", W / 2, H * .085 + 60 * s, int(150 * s), OR)
    contour(im, "DE TRESSES", W / 2, H * .085 + 210 * s, int(120 * s), BLANC)
    pastille(im, "près de chez toi", W / 2, H * .085 + 345 * s, int(62 * s), BLANC, VERT, -3)
    pastille(im, "Photos · Prix · WhatsApp", W / 2, H - 330 * s, int(58 * s), OR, ENCRE)
    contour(im, "tresseuses237.com", W / 2, H - 190 * s, int(78 * s), BLANC)
    l = logo.resize((int(90 * s), int(90 * s)), Image.LANCZOS); im.alpha_composite(l, (int(W / 2 - l.width / 2), int(H - 115 * s)))
    im.convert("RGB").save(f"{ICI}/livrable/{nom}", quality=95)

import sys
PHOTO = sys.argv[1] if len(sys.argv) > 1 else "2"; X = "" if PHOTO == "2" else "-" + PHOTO
couverture(1080, 1920, f"couverture-tiktok{X}.png", 1.0)
couverture(1080, 1350, f"couverture-facebook{X}.png", 0.82)
print("ok")
