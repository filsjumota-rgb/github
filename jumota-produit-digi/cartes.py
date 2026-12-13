# Cartes du haut (1080x960) pour la vidéo « Produit digi » — Jumota Agency.
# Style inspiré de la référence (fond crème, titre « Étape N. » orange, petites fenêtres),
# contenu propre à Jumota. Les captures Payhip et Mobile Money sont celles fournies.
from PIL import Image, ImageDraw, ImageFont, ImageFilter

W, H = 1080, 960
CREME = (244, 239, 231)
ORANGE = (217, 119, 87)
NOIR = (32, 30, 28)
GRIS = (120, 114, 106)
BLANC = (255, 255, 255)
VERT = (46, 160, 90)
ROUGE = (210, 70, 60)
FD = "fonts/display.ttf"
FU = "fonts/ui.ttf"


def f(path, size):
    return ImageFont.truetype(path, size)


def base(etape=None, titre=None):
    im = Image.new("RGBA", (W, H), CREME + (255,))
    d = ImageDraw.Draw(im)
    if etape:
        x, y = 60, 70
        d.text((x, y), f"Étape {etape}.", font=f(FD, 64), fill=ORANGE)
        w = d.textlength(f"Étape {etape}. ", font=f(FD, 64))
        d.text((x + w, y), titre, font=f(FD, 64), fill=NOIR)
    return im, d


def carte(im, box, r=28):
    x0, y0, x1, y1 = box
    ombre = Image.new("RGBA", im.size, (0, 0, 0, 0))
    ImageDraw.Draw(ombre).rounded_rectangle((x0 + 6, y0 + 14, x1 + 6, y1 + 14), r, fill=(0, 0, 0, 55))
    im.alpha_composite(ombre.filter(ImageFilter.GaussianBlur(18)))
    ImageDraw.Draw(im).rounded_rectangle(box, r, fill=BLANC)


def fenetre(im, box, titre=""):
    carte(im, box)
    d = ImageDraw.Draw(im)
    x0, y0, x1, _ = box
    for i, c in enumerate([(237, 106, 94), (245, 191, 79), (98, 197, 84)]):
        d.ellipse((x0 + 26 + i * 30, y0 + 24, x0 + 44 + i * 30, y0 + 42), fill=c)
    if titre:
        d.text((x0 + 130, y0 + 18), titre, font=f(FU, 28), fill=GRIS)
    d.line((x0, y0 + 62, x1, y0 + 62), fill=(232, 228, 220), width=2)


def wrap(d, txt, font, maxw):
    mots, lignes, cur = txt.split(), [], ""
    for m in mots:
        t = (cur + " " + m).strip()
        if d.textlength(t, font=font) <= maxw:
            cur = t
        else:
            lignes.append(cur)
            cur = m
    lignes.append(cur)
    return lignes


def coche(d, x, y, ok=True, s=40):
    d.ellipse((x, y, x + s, y + s), fill=VERT if ok else ROUGE)
    if ok:
        d.line((x + s * .25, y + s * .52, x + s * .43, y + s * .7, x + s * .76, y + s * .32), fill=BLANC, width=6)
    else:
        d.line((x + s * .3, y + s * .3, x + s * .7, y + s * .7), fill=BLANC, width=6)
        d.line((x + s * .7, y + s * .3, x + s * .3, y + s * .7), fill=BLANC, width=6)


def pilule(d, x, y, txt, fond=BLANC, coul=NOIR, size=40):
    ft = f(FU, size)
    w = d.textlength(txt, font=ft)
    d.rounded_rectangle((x, y, x + w + 56, y + size + 34), 40, fill=fond)
    d.text((x + 28, y + 15), txt, font=ft, fill=coul)
    return w + 56


def badge(txt):
    # badge du début, posé sur la vidéo plein écran
    im = Image.new("RGBA", (W, 200), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    ft = f(FD, 54)
    w = d.textlength(txt, font=ft)
    x = (W - w - 110) / 2
    d.rounded_rectangle((x, 40, x + w + 110, 140), 50, fill=BLANC)
    d.rounded_rectangle((x + 18, 58, x + 82, 122), 18, fill=ORANGE)
    d.text((x + 33, 60), "J", font=f(FD, 50), fill=BLANC)
    d.text((x + 96, 54), txt, font=ft, fill=NOIR)
    im.save("cartes/badge.png")


def e1():
    im, d = base(1, "Un problème précis")
    fenetre(im, (90, 210, 990, 820), "Le problème")
    ft = f(FD, 56)
    y = 320
    for l in wrap(d, "Les commerçants qui ne savent pas quoi publier sur Facebook", ft, 780):
        d.text((150, y), l, font=ft, fill=NOIR)
        y += 74
    pilule(d, 150, y + 40, "Précis = facile à vendre", fond=ORANGE, coul=BLANC, size=36)
    im.save("cartes/e1.png")


def chat(lignes_reponse, n_coches=None, fname="e2a"):
    im, d = base(2, "Demande à Claude")
    fenetre(im, (70, 190, 1010, 900), "Nouvelle conversation")
    ft = f(FU, 32)
    d.rounded_rectangle((300, 280, 960, 420), 24, fill=(240, 236, 229))
    y = 296
    for l in wrap(d, "Donne-moi 20 prompts pour aider les commerçants à savoir quoi publier sur Facebook.", ft, 610):
        d.text((326, y), l, font=ft, fill=NOIR)
        y += 40
    y = 460
    for i, l in enumerate(lignes_reponse):
        if n_coches is not None and i < len(n_coches):
            coche(d, 120, y, n_coches[i], 38)
        d.text((180, y), l, font=f(FU, 32), fill=NOIR if (n_coches is None or i >= len(n_coches) or n_coches[i]) else GRIS)
        y += 62
    im.save(f"cartes/{fname}.png")


REP = ["1. Idées de posts pour la semaine", "2. Légendes qui font vendre", "3. Réponses aux commentaires",
       "4. Promo du week-end", "5. Avant / après produit", "… jusqu'à 20 prompts"]


def e3a():
    im, d = base(3, "Un PDF propre")
    for i, (x, y, rot) in enumerate([(160, 250, -6), (420, 230, 0), (680, 250, 6)]):
        p = Image.new("RGBA", (300, 420), (0, 0, 0, 0))
        pd = ImageDraw.Draw(p)
        pd.rounded_rectangle((0, 0, 299, 419), 16, fill=BLANC)
        pd.rectangle((0, 0, 299, 90), fill=ORANGE if i == 1 else (250, 226, 214))
        t = ["Prompt 1", "PACK 20 PROMPTS", "Prompt 2"][i]
        pd.text((20, 26), t, font=f(FD, 30 if i == 1 else 32), fill=BLANC if i == 1 else NOIR)
        for k in range(6):
            pd.rounded_rectangle((20, 120 + k * 44, 280 - (k % 3) * 40, 140 + k * 44), 8, fill=(232, 228, 220))
        pd.rounded_rectangle((20, 380 - 30, 200, 400), 10, fill=(214, 238, 222))
        pd.text((30, 354), "Exemple", font=f(FU, 24), fill=VERT)
        p = p.rotate(-rot, expand=True, resample=Image.BICUBIC)
        sh = Image.new("RGBA", im.size, (0, 0, 0, 0))
        sh.paste((0, 0, 0, 60), (x + 10, y + 20), p)
        im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(14)))
        im.alpha_composite(p, (x, y))
    pilule(d, 200, 760, "Fait sur Canva", size=38)
    pilule(d, 560, 760, "+ 1 exemple / prompt", fond=ORANGE, coul=BLANC, size=38)
    im.save("cartes/e3a.png")


def capture(src, titre, fname, legende):
    im, d = base(3, titre)
    c = Image.open(src).convert("RGBA")
    maxw, maxh = 860, 560
    r = min(maxw / c.width, maxh / c.height)
    c = c.resize((int(c.width * r), int(c.height * r)), Image.LANCZOS)
    x, y = (W - c.width) // 2, 190 + (maxh - c.height) // 2
    carte(im, (x - 14, y - 14, x + c.width + 14, y + c.height + 14), 26)
    m = Image.new("L", c.size, 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, c.width - 1, c.height - 1), 18, fill=255)
    im.paste(c, (x, y), m)
    ft = f(FU, 38)
    w = d.textlength(legende, font=ft)
    pilule(d, int((W - w - 56) / 2), 780, legende, fond=ORANGE, coul=BLANC, size=38)
    im.save(f"cartes/{fname}.png")


def payhip_crop():
    c = Image.open("in/payhip.png").convert("RGB")
    c.crop((0, 300, c.width, 1340)).save("cartes/payhip-crop.png")


def e4():
    im, d = base(None)
    d.text((60, 70), "Petit prix", font=f(FD, 64), fill=ORANGE)
    d.text((60 + d.textlength("Petit prix ", font=f(FD, 64)), 70), "+ avis", font=f(FD, 64), fill=NOIR)
    # étiquette prix (sans chiffre inventé)
    carte(im, (110, 220, 970, 420))
    d.rounded_rectangle((150, 270, 250, 370), 22, fill=(250, 226, 214))
    d.text((176, 282), "%", font=f(FD, 64), fill=ORANGE)
    d.text((290, 262), "Prix de lancement", font=f(FD, 52), fill=NOIR)
    d.text((290, 334), "petit, pour tes premiers acheteurs", font=f(FU, 34), fill=GRIS)
    # message à l'acheteur
    fenetre(im, (110, 470, 970, 860), "Message à l'acheteur")
    ft = f(FU, 36)
    d.rounded_rectangle((170, 570, 910, 790), 26, fill=(220, 248, 198))
    y = 592
    for l in wrap(d, "Merci pour ton achat ! Qu'est-ce qui t'a le plus aidé ? Qu'est-ce que je peux améliorer ?", ft, 690):
        d.text((200, y), l, font=ft, fill=NOIR)
        y += 48
    im.save("cartes/e4.png")


def e5():
    im, d = base(None)
    d.text((60, 70), "Un pack de prompts", font=f(FD, 64), fill=NOIR)
    for i, (t, fond, coul) in enumerate([("Simple", BLANC, NOIR), ("Utile", BLANC, NOIR),
                                         ("Créé une seule fois", ORANGE, BLANC)]):
        y = 270 + i * 170
        ft = f(FD, 64)
        w = d.textlength(t, font=ft)
        x = (W - w - 120) / 2
        d.rounded_rectangle((x, y, x + w + 120, y + 120), 60, fill=fond)
        d.text((x + 60, y + 18), t, font=ft, fill=coul)
    im.save("cartes/e5.png")


def fin():
    im, d = base(None)
    ft = f(FD, 80)
    for i, (t, c) in enumerate([("Abonne-toi à", NOIR), ("Jumota Agency", ORANGE)]):
        w = d.textlength(t, font=ft)
        d.text(((W - w) / 2, 250 + i * 110), t, font=ft, fill=c)
    t = "pour lancer ton business digital pas à pas"
    for i, l in enumerate(wrap(d, t, f(FU, 42), 820)):
        w = d.textlength(l, font=f(FU, 42))
        d.text(((W - w) / 2, 520 + i * 58), l, font=f(FU, 42), fill=GRIS)
    w = d.textlength("S'abonner", font=f(FD, 50))
    x = (W - w - 100) / 2
    d.rounded_rectangle((x, 700, x + w + 100, 800), 50, fill=ORANGE)
    d.text((x + 50, 716), "S'abonner", font=f(FD, 50), fill=BLANC)
    im.save("cartes/fin.png")


badge("Ton 1er produit digital")
e1()
chat([], None, "e2a")
chat(REP, None, "e2b")
chat(REP, [True, True, False, True, False], "e2c")
e3a()
payhip_crop()
capture("cartes/payhip-crop.png", "Mets-le en vente", "e3b", "Payhip")
capture("in/mobile-money.png", "Mets-le en vente", "e3c", "Ou une plateforme Mobile Money")
e4()
e5()
fin()
print("cartes ok")
