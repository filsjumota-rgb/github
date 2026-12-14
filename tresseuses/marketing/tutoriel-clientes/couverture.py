# Couvertures du tutoriel clientes « Trouvez votre tresseuse en 6 étapes » : TikTok / Reels (1080x1920) et Facebook (1080x1350).
import os
from PIL import Image, ImageDraw, ImageFont, ImageFilter
ICI = os.path.dirname(os.path.abspath(__file__)); MK = os.path.dirname(ICI)
os.makedirs(f"{ICI}/livrable", exist_ok=True)
FB = "/mnt/skills/examples/canvas-design/canvas-fonts/BricolageGrotesque-Bold.ttf"
VERT, OR, ENCRE, BLANC, CREME = (15, 90, 58), (232, 163, 23), (24, 35, 28), (255, 255, 255), (252, 239, 208)
F = lambda s: ImageFont.truetype(FB, s)
logo = Image.open("/home/user/github/tresseuses/site/icon-512.png").convert("RGBA")

def pastille(img, txt, cx, cy, taille, fond, encre, rot=0):
    f = F(taille); w = int(ImageDraw.Draw(img).textlength(txt, font=f)) + int(taille * 1.1); h = int(taille * 1.55)
    c = Image.new("RGBA", (w + 60, h + 60), (0, 0, 0, 0)); d = ImageDraw.Draw(c)
    d.rounded_rectangle((36, 42, 36 + w, 42 + h), int(h * .3), fill=(0, 0, 0, 110)); c = c.filter(ImageFilter.GaussianBlur(8)); d = ImageDraw.Draw(c)
    d.rounded_rectangle((30, 30, 30 + w, 30 + h), int(h * .3), fill=fond)
    d.text((30 + w / 2, 30 + h / 2), txt, font=f, fill=encre, anchor="mm")
    c = c.rotate(rot, expand=True, resample=Image.BICUBIC); img.alpha_composite(c, (int(cx - c.width / 2), int(cy - c.height / 2)))

def contour(img, txt, cx, cy, taille, col):
    ImageDraw.Draw(img).text((cx, cy), txt, font=F(taille), fill=col, anchor="mm", stroke_width=max(8, taille // 9), stroke_fill=ENCRE)

def telephone(largeur, hauteur):
    """Fiche d'exemple du site, cadre rouge sur « Écrire sur WhatsApp », dans un cadre de téléphone."""
    g = Image.open(f"{ICI}/captures/4-whatsapp.png").convert("RGB"); K = 1080 / 390
    ImageDraw.Draw(g).rounded_rectangle((26 * K, 532 * K, 222 * K, 588 * K), 34, outline=(220, 30, 40), width=12)
    y0 = int(291 * K); ecran = g.crop((0, y0, 1080, y0 + int(1080 * hauteur / largeur)))
    ecran = ecran.resize((largeur, hauteur), Image.LANCZOS)
    b = 22; tel = Image.new("RGBA", (largeur + 2 * b, hauteur + 2 * b), (0, 0, 0, 0)); d = ImageDraw.Draw(tel)
    d.rounded_rectangle((0, 0, tel.width - 1, tel.height - 1), 70, fill=ENCRE)
    m = Image.new("L", (largeur, hauteur), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, largeur - 1, hauteur - 1), 50, fill=255)
    tel.paste(ecran, (b, b), m)
    om = Image.new("RGBA", (tel.width + 80, tel.height + 80), (0, 0, 0, 0))
    sh = Image.new("RGBA", tel.size, (0, 0, 0, 150)); sh.putalpha(tel.split()[3].point(lambda v: 150 if v else 0))
    om.alpha_composite(sh, (52, 58)); om = om.filter(ImageFilter.GaussianBlur(18)); om.alpha_composite(tel, (40, 40))
    return om.rotate(-6, expand=True, resample=Image.BICUBIC)

def couverture(W, H, nom, s):
    im = Image.new("RGBA", (W, H), VERT + (255,)); d = ImageDraw.Draw(im)
    for y0 in (0, H - 26):  # bande « tresse » dorée, comme sur le site
        d.rectangle((0, y0, W, y0 + 26), fill=OR)
        for x in range(0, W + 40, 40):
            d.polygon([(x, y0 + (26 if y0 == 0 else 0)), (x + 20, y0 + (8 if y0 == 0 else 18)), (x + 40, y0 + (26 if y0 == 0 else 0))], fill=VERT)
    pastille(im, "Besoin de tresses ?", W / 2, 150 * s, int(62 * s), BLANC, VERT, -3)
    contour(im, "TROUVEZ VOTRE", W / 2, 300 * s, int(112 * s), BLANC)
    contour(im, "TRESSEUSE", W / 2, 445 * s, int(150 * s), OR)
    tel = telephone(int(560 * s), int(900 * s))
    im.alpha_composite(tel, (int(W / 2 - tel.width / 2), int(540 * s)))
    # cercle « 9 étapes » posé sur le téléphone
    r = int(105 * s); cx, cy = int(W / 2 + 330 * s), int(820 * s)
    d = ImageDraw.Draw(im); d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=OR, outline=ENCRE, width=8)
    d.text((cx, cy - 22 * s), "6", font=F(int(92 * s)), fill=ENCRE, anchor="mm")
    d.text((cx, cy + 52 * s), "étapes", font=F(int(38 * s)), fill=ENCRE, anchor="mm")
    pastille(im, "Gratuit · Sans compte", W / 2, H - 300 * s, int(56 * s), OR, ENCRE)
    contour(im, "tresseuses237.com", W / 2, H - 175 * s, int(76 * s), BLANC)
    l = logo.resize((int(80 * s), int(80 * s)), Image.LANCZOS); im.alpha_composite(l, (int(W / 2 - l.width / 2), int(H - 115 * s)))
    im.convert("RGB").save(f"{ICI}/livrable/{nom}", quality=95)

couverture(1080, 1920, "couverture-clientes-verticale.png", 1.0)
couverture(1080, 1350, "couverture-clientes-facebook.png", 0.7)
print("ok")
