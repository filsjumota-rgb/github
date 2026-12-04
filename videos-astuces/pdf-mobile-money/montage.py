# Montage « Vendre un PDF payé en Mobile Money » (9:16, style de la vidéo de référence :
# fond clair quadrillé, visage en carte, étiquettes, titres d'étape en serif italique,
# sous-titres mot par mot). Voix accélérée x1,2 et débruitée, musique de fond.
import os, re, json, subprocess, wave, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ICI = os.path.dirname(os.path.abspath(__file__))
WK = sys.argv[1]                      # dossier de travail : src/ (images 30 i/s), voix.wav, logos/
OUT = f"{ICI}/livrable"; os.makedirs(OUT, exist_ok=True); os.makedirs(f"{WK}/f", exist_ok=True)
W, H, FPS = 1080, 1920, 30
FD = "/mnt/skills/examples/canvas-design/canvas-fonts/"
def F(n, s): return ImageFont.truetype(FD + n, s)
SANS, SANSB, SERIF = "InstrumentSans-Regular.ttf", "InstrumentSans-Bold.ttf", "InstrumentSerif-Italic.ttf"
FOND, GRILLE, ENCRE, GRIS, ACC, BLANC = (244, 243, 239), (229, 228, 223), (22, 22, 22), (120, 120, 120), (255, 90, 31), (255, 255, 255)

SRC = sorted(os.listdir(f"{WK}/src")); NSRC = len(SRC)
def T(t): return (t - 0.2) / 1.2      # temps d'origine -> temps de la vidéo accélérée

# ---------- phrases (temps d'origine, calés sur les pauses de la voix) ----------
PH = [(0.29, 2.29, "Tu peux vendre un simple PDF,"), (2.39, 3.62, "payé en Mobile Money,"),
      (3.62, 4.81, "même pendant que tu dors."), (5.18, 6.12, "Voici comment."),
      (6.24, 10.01, "Choisis un problème précis que tu sais déjà régler."),
      (10.38, 12.45, "Par exemple, faire des visuels sur Canva"), (12.58, 14.37, "ou gérer une page Facebook."),
      (14.65, 17.38, "Transforme-le en guide PDF de dix pages."),
      (17.96, 21.90, "Crée ta boutique sur une plateforme comme Chariow."),
      (22.06, 23.19, "J'ajoute mon fichier,"), (23.32, 24.73, "je fixe mon prix,"),
      (24.83, 28.63, "et le client peut payer avec Orange Money ou MTN MoMo."),
      (29.28, 30.29, "Tout est automatique."), (30.58, 33.70, "Le client paie et reçoit son fichier par e-mail."),
      (34.15, 35.75, "Et si tu ne vends rien,"), (35.85, 37.08, "tu ne paies aucun frais."),
      (37.55, 39.29, "Ton savoir vaut de l'argent."), (39.44, 41.95, "Pour plus d'astuces,"), (42.13, 44.10, "abonne-toi !")]
CLES = {"PDF", "PDF,", "Mobile", "Money,", "dors.", "comment.", "problème", "précis", "Canva", "Facebook.", "guide",
        "boutique", "Chariow.", "fichier,", "prix,", "Orange", "Money", "MTN", "MoMo.", "automatique.", "e-mail.",
        "aucun", "frais.", "savoir", "l'argent.", "astuces,", "abonne-toi"}
def syl(m):
    m = m.lower().replace("pdf", "pédéèf").replace("mtn", "emtéèn")
    return max(1, len(re.findall(r"[aeiouyéèêàâîôû]+", m)))
MOTS = []                              # (début, fin, mot, clé, n° de phrase) en temps de sortie
for k, (a, b, txt) in enumerate(PH):
    ms = txt.split(); s = [syl(m) for m in ms]; c = np.concatenate([[0], np.cumsum(s)]) / sum(s)
    for i, m in enumerate(ms):
        MOTS.append((T(a + (b - a) * c[i]), T(a + (b - a) * c[i + 1]), m, m.rstrip("!") .strip() in CLES or m in CLES, k))
def mot(txt, n=0):
    """Début (temps de sortie) du n-ième mot contenant txt."""
    r = [m for m in MOTS if txt in m[2]]; return r[n][0]

# groupes de sous-titres : 4 mots max, coupés aux virgules
GROUPES = []
for k in range(len(PH)):
    ms = [m for m in MOTS if m[4] == k]; cur = []
    for m in ms:
        cur.append(m)
        if len(cur) >= 4 or m[2].endswith(","): GROUPES.append(cur); cur = []
    if cur: GROUPES.append(cur)
for i, g in enumerate(GROUPES):
    fin = GROUPES[i + 1][0][0] if i + 1 < len(GROUPES) else 99
    GROUPES[i] = (g[0][0], min(fin, g[-1][1] + 0.6), g)

DUREE = T(44.4) + 1.0
N = int(DUREE * FPS)

# ---------- outils ----------
def cl(x): return max(0.0, min(1.0, x))
def ease(x): x = cl(x); return 1 - (1 - x) ** 3
def back(x): x = cl(x); c = 1.6; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2
def entre(t, a, d=0.3): return ease((t - a) / d)
def visage(t):   # la fin de la vidéo source est un écran CapCut : on s'arrête avant
    i = min(NSRC - 1, int(T(44.1) * FPS) - 1, int(t * FPS)); return Image.open(f"{WK}/src/{SRC[i]}").convert("RGB")

def fond():
    im = Image.new("RGB", (W, H), FOND); d = ImageDraw.Draw(im)
    for x in range(0, W, 54): d.line([(x, 0), (x, H)], fill=GRILLE, width=1)
    for y in range(0, H, 54): d.line([(0, y), (W, y)], fill=GRILLE, width=1)
    return im
FONDG = fond()

def ombre_carte(w, h, r, fill=BLANC, bord=(232, 232, 228)):
    c = Image.new("RGBA", (w + 80, h + 80), (0, 0, 0, 0)); d = ImageDraw.Draw(c)
    d.rounded_rectangle((40, 52, 40 + w, 52 + h), r, fill=(0, 0, 0, 40)); c = c.filter(ImageFilter.GaussianBlur(16))
    d = ImageDraw.Draw(c); d.rounded_rectangle((40, 40, 40 + w, 40 + h), r, fill=fill, outline=bord, width=2)
    return c

def poser(im, calque, cx, cy, s=1.0, a=1.0):
    """Colle un calque RGBA centré en (cx, cy), échelle s, opacité a."""
    if s <= 0.01 or a <= 0.01: return
    c = calque if abs(s - 1) < 1e-3 else calque.resize((max(1, int(calque.width * s)), max(1, int(calque.height * s))), Image.LANCZOS)
    if a < 1: al = c.split()[3].point(lambda v: int(v * a)); c = c.copy(); c.putalpha(al)
    im.paste(c, (int(cx - c.width / 2), int(cy - c.height / 2)), c)

def arrondi(img, r):
    m = Image.new("L", img.size, 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, img.width - 1, img.height - 1), r, fill=255)
    o = img.convert("RGBA"); o.putalpha(m); return o

def carte_image(img, w, r=36):
    h = int(img.height * w / img.width); im = arrondi(img.resize((w, h), Image.LANCZOS), r)
    c = ombre_carte(w, h, r); c.paste(im, (40, 40), im); return c

def pastille(txt, point=ACC, taille=34):
    f = F(SANSB, taille); d0 = ImageDraw.Draw(Image.new("RGB", (1, 1)))
    w = int(d0.textlength(txt, font=f)) + 100; h = int(taille * 1.9)
    c = Image.new("RGBA", (w + 20, h + 20), (0, 0, 0, 0)); d = ImageDraw.Draw(c)
    d.rounded_rectangle((10, 10, 10 + w, 10 + h), h // 2, fill=ENCRE)
    d.ellipse((34, 10 + h / 2 - 11, 56, 10 + h / 2 + 11), fill=point)
    d.text((72, 10 + h / 2), txt, font=f, fill=BLANC, anchor="lm"); return c

def coche(d, x, y, s, col, w=8):
    d.line([(x, y), (x + s * .35, y + s * .35), (x + s, y - s * .45)], fill=col, width=w, joint="curve")

def puce(txt, icone, w=760, h=150, sous=None):
    c = ombre_carte(w, h, 34); d = ImageDraw.Draw(c); x0, y0 = 40, 40
    d.rounded_rectangle((x0 + 28, y0 + 28, x0 + 28 + h - 56, y0 + h - 28), 22, fill=(255, 237, 228))
    icone(d, x0 + 28 + (h - 56) / 2, y0 + h / 2)
    tx = x0 + h + 10
    if sous:
        d.text((tx, y0 + h / 2 - 22), txt, font=F(SANSB, 40), fill=ENCRE, anchor="lm")
        d.text((tx, y0 + h / 2 + 26), sous, font=F(SANS, 30), fill=GRIS, anchor="lm")
    else: d.text((tx, y0 + h / 2), txt, font=F(SANSB, 42), fill=ENCRE, anchor="lm")
    return c

# icônes dessinées (pas d'émoji)
def ic_cible(d, x, y):
    for r, col in ((40, ACC), (27, (255, 237, 228)), (14, ACC)): d.ellipse((x - r, y - r, x + r, y + r), fill=col)
def ic_palette(d, x, y):
    d.ellipse((x - 40, y - 34, x + 40, y + 34), fill=ACC)
    for dx, dy in ((-18, -12), (2, -20), (20, -8)): d.ellipse((x + dx - 7, y + dy - 7, x + dx + 7, y + dy + 7), fill=BLANC)
def ic_page(d, x, y):
    d.rounded_rectangle((x - 40, y - 30, x + 40, y + 30), 10, fill=ACC)
    d.rectangle((x - 28, y - 18, x + 28, y - 8), fill=BLANC); d.rectangle((x - 28, y + 2, x + 8, y + 18), fill=BLANC)
def ic_fichier(d, x, y):
    d.polygon([(x - 28, y - 40), (x + 14, y - 40), (x + 30, y - 24), (x + 30, y + 40), (x - 28, y + 40)], fill=ACC)
    d.text((x + 1, y + 10), "PDF", font=F(SANSB, 20), fill=BLANC, anchor="mm")
def ic_prix(d, x, y):
    d.polygon([(x - 38, y - 22), (x + 12, y - 22), (x + 38, y), (x + 12, y + 22), (x - 38, y + 22)], fill=ACC)
    d.ellipse((x + 6, y - 6, x + 18, y + 6), fill=BLANC)
def ic_coche(d, x, y):
    d.ellipse((x - 40, y - 40, x + 40, y + 40), fill=(34, 160, 90)); coche(d, x - 20, y + 2, 40, BLANC, 9)
def ic_mail(d, x, y):
    d.rounded_rectangle((x - 42, y - 30, x + 42, y + 30), 8, fill=ACC)
    d.line([(x - 40, y - 26), (x, y + 6), (x + 40, y - 26)], fill=BLANC, width=7, joint="curve")

L = {k: Image.open(f"{WK}/logos/{f}").convert("RGB") for k, f in
     (("icone", "chariow-icon.webp"), ("momo", "momo.jpg"), ("vignette", "chariow-vignette.jpg"), ("orange", "orange.png"))}
def carte_logo(img, cote=300, r=60):
    im = arrondi(img.resize((cote, cote), Image.LANCZOS), r); c = ombre_carte(cote, cote, r); c.paste(im, (40, 40), im); return c
# MTN MoMo : on garde la partie logo de la bannière (fond jaune)
momo_carre = L["momo"].crop((430, 260, 2130, 1180))
LOGO_OM = carte_logo(L["orange"], 300); LOGO_MOMO = carte_image(momo_carre, 420, 48); LOGO_CH = carte_logo(L["icone"], 220, 50)
LOGO_OM_P = carte_logo(L["orange"], 150, 34); LOGO_MOMO_P = carte_image(momo_carre, 210, 28)
VIGNETTE = carte_image(L["vignette"], 900, 34)

def doc_pdf(pages):
    w, h = 520, 660; c = ombre_carte(w, h, 30); d = ImageDraw.Draw(c); x0, y0 = 40, 40
    d.rounded_rectangle((x0, y0, x0 + w, y0 + 170), 30, fill=ACC); d.rectangle((x0, y0 + 120, x0 + w, y0 + 170), fill=ACC)
    d.text((x0 + 40, y0 + 62), "GUIDE", font=F(SANSB, 44), fill=BLANC, anchor="lm")
    d.text((x0 + 40, y0 + 118), "PDF", font=F(SERIF, 64), fill=BLANC, anchor="lm")
    for i, lw in enumerate((420, 380, 440, 300, 400, 350, 260)):
        d.rounded_rectangle((x0 + 40, y0 + 220 + i * 48, x0 + 40 + lw, y0 + 240 + i * 48), 10, fill=(232, 232, 228))
    d.rounded_rectangle((x0 + w - 230, y0 + h - 90, x0 + w - 36, y0 + h - 30), 30, fill=ENCRE)
    d.text((x0 + w - 133, y0 + h - 60), f"{pages} / 10 pages" if pages < 10 else "10 pages", font=F(SANSB, 28), fill=BLANC, anchor="mm")
    return c

def bouton_abonne(press):
    w, h = 620, 150; c = Image.new("RGBA", (w + 40, h + 40), (0, 0, 0, 0)); d = ImageDraw.Draw(c)
    col = (200, 30, 30) if press else (230, 33, 33)
    d.rounded_rectangle((20, 26, 20 + w, 26 + h), h // 2, fill=(0, 0, 0, 50)); c = c.filter(ImageFilter.GaussianBlur(10)); d = ImageDraw.Draw(c)
    d.rounded_rectangle((20, 20, 20 + w, 20 + h), h // 2, fill=col)
    d.text((20 + w / 2 - 40, 20 + h / 2), "Abonne-toi", font=F(SANSB, 60), fill=BLANC, anchor="mm")
    bx, by = 20 + w - 110, 20 + h / 2                  # cloche
    d.pieslice((bx - 30, by - 36, bx + 30, by + 30), 180, 360, fill=BLANC); d.rectangle((bx - 30, by - 4, bx + 30, by + 18), fill=BLANC)
    d.rectangle((bx - 38, by + 14, bx + 38, by + 22), fill=BLANC); d.ellipse((bx - 9, by + 20, bx + 9, by + 36), fill=BLANC)
    return c

# ---------- visage ----------
def visage_plein(t, zoom=1.0):
    v = visage(t); z = 1.5 * zoom; cw, ch = W / z, H / z; cx, cy = 390, 700
    x0 = min(max(0, cx - cw / 2), 720 - cw)
    y0 = min(max(135, cy - ch / 2), 1105 - ch)   # bande sans le filigrane de l'appli (haut < 130, bas > 1110)
    return v.crop((int(x0), int(y0), int(x0 + cw), int(y0 + ch))).resize((W, H), Image.LANCZOS)

CW, CH_ = 600, 500
def carte_visage(t):
    v = visage(t).crop((90, 470, 690, 970))
    return carte_image(v, CW, 40)

# ---------- sous-titres mot par mot ----------
def sous_titres(im, t, cy, clair, taille=52):
    g = next((g for g in GROUPES if g[0] - 0.05 <= t < g[1]), None)
    if not g: return
    d = ImageDraw.Draw(im); mots = g[2]
    fs = [F(SERIF, int(taille * 1.25)) if m[3] else F(SANSB, taille) for m in mots]
    sp = taille * 0.32; lg = [d.textlength(m[2], font=f) for m, f in zip(mots, fs)]
    x = W / 2 - (sum(lg) + sp * (len(mots) - 1)) / 2
    for m, f, l in zip(mots, fs, lg):
        a = cl((t - m[0] + 0.06) / 0.14); dy = (1 - ease(a)) * 14
        if a > 0:
            calque = Image.new("RGBA", (int(l) + 30, int(taille * 2.4)), (0, 0, 0, 0)); dd = ImageDraw.Draw(calque)
            if clair:
                dd.text((15, calque.height / 2 + 3), m[2], font=f, fill=(0, 0, 0, int(120 * a)), anchor="lm")
                col = (ACC if m[3] else BLANC)
            else: col = (ACC if m[3] else ENCRE)
            dd.text((15, calque.height / 2), m[2], font=f, fill=col + (int(255 * a),), anchor="lm")
            im.paste(calque, (int(x - 15), int(cy - calque.height / 2 + dy)), calque)
        x += l + sp

# ---------- carte de chapitre ----------
CHAP = [(T(6.24), "Première", "1"), (T(17.96), "Deuxième", "2"), (T(29.10), "Troisième", "3")]
CHAP_D = 1.15
def chapitre(t, t0, mot_, num):
    u = t - t0; v = visage_plein(t, 1.4).filter(ImageFilter.GaussianBlur(28))
    im = Image.blend(v, Image.new("RGB", (W, H), FOND), 0.72); d = ImageDraw.Draw(im)
    s = 0.85 + 0.15 * ease(u / 0.5)
    calque = Image.new("RGBA", (W, 1000), (0, 0, 0, 0)); ImageDraw.Draw(calque).text((W / 2, 500), num, font=F(SANSB, 900), fill=(215, 213, 207, 255), anchor="mm")
    poser(im, calque, W / 2, 860, s, ease(u / 0.3))
    a = ease((u - 0.08) / 0.3); dy = (1 - a) * 40
    calque = Image.new("RGBA", (W, 260), (0, 0, 0, 0)); dd = ImageDraw.Draw(calque)
    dd.text((W / 2, 130), mot_, font=F(SERIF, 190), fill=ENCRE + (int(255 * a),), anchor="mm"); im.paste(calque, (0, int(700 + dy)), calque)
    a2 = ease((u - 0.25) / 0.3)
    calque = Image.new("RGBA", (W, 120), (0, 0, 0, 0)); dd = ImageDraw.Draw(calque)
    dd.text((W / 2, 60), "étape", font=F(SANSB, 76), fill=ACC + (int(255 * a2),), anchor="mm"); im.paste(calque, (0, 930), calque)
    for i in range(3):
        x = W / 2 + (i - 1) * 46; on = (i == int(num) - 1)
        d.rounded_rectangle((x - (22 if on else 9), 1086, x + (22 if on else 9), 1104), 9, fill=ACC if on else (200, 198, 192))
    sous_titres(im, t, 1600, False, 50)
    return im

# ---------- scènes ----------
def scene_split(t, etiquette, t_scene, dessin):
    im = FONDG.copy()
    poser(im, pastille(etiquette), W / 2, 200, back((t - t_scene) / 0.4))
    dessin(im, t)
    poser(im, carte_visage(t), W / 2, 1440, 0.9 + 0.1 * back((t - t_scene) / 0.45))
    sous_titres(im, t, 1760, False, 48)
    return im

def d_etape1(im, t):
    t1 = T(6.24) + CHAP_D; tc, tf, tp = mot("Canva"), mot("Facebook"), mot("Transforme")
    sortie = ease((t - tp + 0.1) / 0.3)
    if sortie < 1:
        y = -sortie * 120; a = 1 - sortie
        poser(im, puce("Un problème précis", ic_cible, sous="que tu sais déjà régler"), W / 2, 420 + y, back((t - t1) / 0.4), a)
        poser(im, puce("Faire des visuels", ic_palette, sous="sur Canva"), W / 2, 610 + y, back((t - tc + 0.25) / 0.4), a)
        poser(im, puce("Gérer une page", ic_page, sous="Facebook"), W / 2, 800 + y, back((t - tf + 0.25) / 0.4), a)
    if t > tp - 0.1:
        u = t - tp; pages = 1 + int(9 * cl((u - 0.5) / 1.6))
        poser(im, doc_pdf(pages), W / 2, 640, back(u / 0.45) * 0.92)
        if pages >= 10:
            c = Image.new("RGBA", (130, 130), (0, 0, 0, 0)); dd = ImageDraw.Draw(c)
            dd.ellipse((5, 5, 125, 125), fill=(34, 160, 90)); coche(dd, 35, 68, 60, BLANC, 12)
            poser(im, c, W / 2 + 250, 340, back((u - 2.1) / 0.35))

def d_etape2(im, t):
    t2 = T(17.96) + CHAP_D; tf, tp = mot("J'ajoute"), mot("fixe")
    to, tm = mot("Orange"), mot("MTN")
    haut = ease((t - tf + 0.1) / 0.35)
    if t < to - 0.15:
        poser(im, VIGNETTE, W / 2, 560 - 250 * haut, back((t - t2) / 0.45) * (1 - 0.35 * haut))
        poser(im, LOGO_CH, W / 2 - 360, 330, back((t - t2 - 0.3) / 0.4) * (1 - haut))
        if t > tf - 0.1:
            poser(im, puce("guide.pdf", ic_fichier, sous="Fichier ajouté"), W / 2, 640, back((t - tf + 0.1) / 0.4))
            u = cl((t - tf) / 0.9); dd = ImageDraw.Draw(im)
            dd.rounded_rectangle((W / 2 - 230, 700, W / 2 + 330, 712), 6, fill=(232, 232, 228))
            dd.rounded_rectangle((W / 2 - 230, 700, W / 2 - 230 + 560 * u, 712), 6, fill=ACC)
        if t > tp - 0.1:
            poser(im, puce("5 000 FCFA", ic_prix, sous="Ton prix, fixé par toi"), W / 2, 840, back((t - tp + 0.1) / 0.4))
    else:
        u = t - to
        c = Image.new("RGBA", (W, 120), (0, 0, 0, 0)); ImageDraw.Draw(c).text((W / 2, 60), "Le client paie avec", font=F(SANSB, 50), fill=ENCRE, anchor="mm")
        poser(im, c, W / 2, 370, 1, ease(u / 0.3))
        poser(im, LOGO_OM, W / 2 - 230, 700, back(u / 0.45))
        poser(im, LOGO_MOMO, W / 2 + 200, 700, back((t - tm + 0.15) / 0.45))

def d_etape3(im, t):
    t3 = T(29.10) + CHAP_D; tm, tr = mot("e-mail"), mot("rien")
    sortie = ease((t - tr + 0.1) / 0.3)
    if sortie < 1:
        a = 1 - sortie; y = -120 * sortie
        poser(im, puce("Paiement reçu", ic_coche, sous="Orange Money · MTN MoMo"), W / 2, 450 + y, back((t - t3) / 0.4), a)
        fl = ease((t - mot("reçoit")) / 0.35)
        if fl > 0:
            dd = ImageDraw.Draw(im); y0 = 545 + y; y1 = y0 + 90 * fl
            dd.line([(W / 2, y0), (W / 2, y1)], fill=ACC, width=8)
            if fl > .95: dd.polygon([(W / 2 - 20, y1 - 6), (W / 2 + 20, y1 - 6), (W / 2, y1 + 18)], fill=ACC)
        poser(im, puce("Fichier envoyé", ic_mail, sous="par e-mail, tout seul"), W / 2, 760 + y, back((t - tm + 0.2) / 0.4), a)
    if t > tr - 0.1:
        u = t - tr + 0.1; c = ombre_carte(820, 560, 40); d = ImageDraw.Draw(c)
        d.text((40 + 410, 40 + 120), "Pas de vente ?", font=F(SANSB, 56), fill=ENCRE, anchor="mm")
        d.text((40 + 410, 40 + 290), "0 FCFA", font=F(SERIF, 200), fill=ACC, anchor="mm")
        d.text((40 + 410, 40 + 450), "de frais à payer", font=F(SANS, 48), fill=GRIS, anchor="mm")
        poser(im, c, W / 2, 640, back(u / 0.45))

def plein(t, t0, zoom0=1.0, zoom1=1.08, gros=False):
    u = (t - t0); im = visage_plein(t, zoom0 + (zoom1 - zoom0) * cl(u / 6))
    v = Image.new("RGBA", (W, H), (0, 0, 0, 0)); dv = ImageDraw.Draw(v)
    for i in range(500): dv.line([(0, H - 500 + i), (W, H - 500 + i)], fill=(0, 0, 0, int(150 * i / 500)))
    im.paste(v, (0, 0), v)
    sous_titres(im, t, 1440 if not gros else 1300, True, 58 if not gros else 72)
    return im

def d_accroche(im, t):
    tp, tm = mot("PDF"), mot("Mobile")
    c = Image.new("RGBA", (300, 380), (0, 0, 0, 0)); c0 = doc_pdf(10).resize((300, 380), Image.LANCZOS)
    s = 1 - ease((t - T(5.0)) / 0.3)
    poser(im, c0, W / 2 - 250, 470, back((t - tp + 0.1) / 0.4) * s)
    poser(im, LOGO_OM_P, W / 2 + 120, 400, back((t - tm) / 0.4) * s)
    poser(im, LOGO_MOMO_P, W / 2 + 290, 560, back((t - tm - 0.15) / 0.4) * s)

def d_fin(im, t):
    t0 = T(41.9); u = t - t0
    c = Image.new("RGBA", (W, 300), (0, 0, 0, 0)); d = ImageDraw.Draw(c)
    d.text((W / 2, 90), "Pour plus", font=F(SANSB, 80), fill=ENCRE, anchor="mm")
    d.text((W / 2, 200), "d'astuces", font=F(SERIF, 120), fill=ACC, anchor="mm")
    poser(im, c, W / 2, 470, back(u / 0.45))
    tc = T(42.6); press = tc + 0.35 < t < tc + 0.55
    poser(im, bouton_abonne(press), W / 2, 820, back((t - T(42.13)) / 0.45) * (0.94 if press else 1))
    if t > tc - 0.4:                                # curseur qui vient cliquer
        k = ease((t - tc + 0.4) / 0.7); cx, cy = W / 2 + 420 - 250 * k, 1080 - 210 * k
        cur = Image.new("RGBA", (90, 110), (0, 0, 0, 0)); dd = ImageDraw.Draw(cur)
        dd.polygon([(8, 4), (8, 86), (30, 66), (46, 102), (60, 96), (44, 60), (74, 60)], fill=BLANC, outline=ENCRE, width=4)
        im.paste(cur, (int(cx), int(cy)), cur)

def image(t):
    for t0, m, n in CHAP:
        if t0 <= t < t0 + CHAP_D: return chapitre(t, t0, m, n)
    if t < T(6.24):
        im = plein(t, 0, 1.33, 1.42); d_accroche(im, t); return im
    if t < T(17.96): return scene_split(t, "Étape 1 · Le problème", T(6.24) + CHAP_D, d_etape1)
    if t < T(29.10): return scene_split(t, "Étape 2 · Ta boutique", T(17.96) + CHAP_D, d_etape2)
    if t < T(37.3): return scene_split(t, "Étape 3 · Automatique", T(29.10) + CHAP_D, d_etape3)
    if t < T(41.9): return plein(t, T(37.3), 1.36, 1.5, gros=True)
    return scene_split(t, "Abonne-toi", T(41.9), d_fin)

if __name__ == "__main__":
    seul = [float(x) for x in sys.argv[2:]]
    if seul:                                         # aperçu de quelques instants
        for t in seul: image(t).save(f"{WK}/apercu_{t:05.2f}.png")
        sys.exit()
    for i in range(N): image(i / FPS).save(f"{WK}/f/{i:04d}.jpg", quality=92)
    # Son : voix débruitée + musique en fond, abaissée sous la voix
    mus = "/home/user/github/tiktok-minute/audio/music.wav"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-framerate", str(FPS), "-i", f"{WK}/f/%04d.jpg", "-i", f"{WK}/voix.wav",
        "-stream_loop", "-1", "-i", mus, "-filter_complex",
        f"[1:a]aformat=channel_layouts=stereo,apad=pad_dur=2,volume=2dB[v];[v]asplit=2[v1][vs];"
        f"[2:a]atrim=0:{DUREE},volume=-17dB,afade=t=in:d=0.4,afade=t=out:st={DUREE - 1.2}:d=1.2[m];"
        f"[m][vs]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=300[md];"
        f"[v1][md]amix=inputs=2:duration=longest:normalize=0,loudnorm=I=-14:TP=-1.5[a]",
        "-map", "0:v", "-map", "[a]", "-t", f"{DUREE}", "-c:v", "libx264", "-crf", "19", "-preset", "medium",
        "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart",
        f"{OUT}/vendre-pdf-mobile-money.mp4"], check=True)
    print("ok", N, DUREE)
