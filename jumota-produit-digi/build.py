# Montage « Produit digi » — Jumota Agency, en 4K (2160x3840).
# Style repris de la vidéo de référence : badge + pastilles sur la vidéo plein écran au début,
# puis panneau crème en haut (60 %) avec « Étape N. » orange et petites interfaces animées
# (curseur, frappe, coches), la personne en bas (40 %), sous-titres mot par mot à la jonction.
# Le calque est dessiné image par image ici et envoyé directement à ffmpeg.
import math, os, random, subprocess, sys, wave
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

K = 2                      # 1 = 1080p, 2 = 4K
FPS = 30
W, H = 1080, 1920          # coordonnées de dessin (multipliées par K)
PH = 1152                  # hauteur du panneau du haut
SPLIT = 4.25
CROP_Y = 560
DUREE = 51.2
SRC = "in/produit-digi.mov"

CREME = (244, 239, 231, 255)
ORANGE = (217, 119, 87, 255)
NOIR = (32, 30, 28, 255)
GRIS = (120, 114, 106, 255)
BLANC = (255, 255, 255, 255)
VERT = (46, 160, 90, 255)
ROUGE = (210, 70, 60, 255)
FD, FU = "fonts/display.ttf", "fonts/ui.ttf"
FM = "/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf"
_F = {}


def F(p, s):
    if (p, s) not in _F:
        _F[(p, s)] = ImageFont.truetype(p, int(s * K))
    return _F[(p, s)]


class Dw:
    """ImageDraw en coordonnées de dessin (mise à l'échelle K automatique)."""
    def __init__(self, im):
        self.im, self.d = im, ImageDraw.Draw(im)

    def text(self, xy, t, font, fill, sw=0, sf=None):
        self.d.text((xy[0] * K, xy[1] * K), t, font=font, fill=fill, stroke_width=int(sw * K), stroke_fill=sf)

    def tl(self, t, font):
        return self.d.textlength(t, font=font) / K

    def rr(self, b, r, fill=None, outline=None, width=1):
        self.d.rounded_rectangle([v * K for v in b], int(r * K), fill=fill, outline=outline, width=int(width * K))

    def el(self, b, fill=None, outline=None, width=1):
        self.d.ellipse([v * K for v in b], fill=fill, outline=outline, width=int(width * K))

    def line(self, pts, fill, width):
        self.d.line([v * K for v in pts], fill=fill, width=int(width * K), joint="curve")

    def poly(self, pts, fill, outline=None, width=1):
        self.d.polygon([v * K for v in pts], fill=fill, outline=outline, width=int(width * K))


def colle(dst, src, x, y):
    dst.alpha_composite(src, (int(x * K), int(y * K)))


def ease(x):
    x = max(0.0, min(1.0, x))
    return 1 - (1 - x) ** 3


def back(x):
    x = max(0.0, min(1.0, x))
    c = 1.70158
    return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2


def wrap(d, txt, font, maxw):
    mots, lignes, cur = txt.split(), [], ""
    for m in mots:
        t = (cur + " " + m).strip()
        if d.tl(t, font) <= maxw:
            cur = t
        else:
            lignes.append(cur)
            cur = m
    lignes.append(cur)
    return lignes


def ombre_carte(im, box, r=28):
    x0, y0, x1, y1 = box
    o = Image.new("RGBA", im.size, (0, 0, 0, 0))
    ImageDraw.Draw(o).rounded_rectangle([(x0 + 4) * K, (y0 + 14) * K, (x1 + 4) * K, (y1 + 14) * K], r * K, fill=(0, 0, 0, 50))
    im.alpha_composite(o.filter(ImageFilter.GaussianBlur(16 * K)))
    Dw(im).rr(box, r, fill=BLANC)


def fenetre(im, box, titre=""):
    ombre_carte(im, box)
    d = Dw(im)
    x0, y0, x1, _ = box
    for i, c in enumerate([(237, 106, 94), (245, 191, 79), (98, 197, 84)]):
        d.el((x0 + 26 + i * 30, y0 + 24, x0 + 44 + i * 30, y0 + 42), fill=c)
    if titre:
        d.text((x0 + 130, y0 + 17), titre, F(FU, 28), GRIS)
    d.line((x0, y0 + 64, x1, y0 + 64), (232, 228, 220), 2)


def coche(d, x, y, ok=True, s=40):
    d.el((x, y, x + s, y + s), fill=VERT if ok else ROUGE)
    if ok:
        d.line((x + s * .25, y + s * .52, x + s * .43, y + s * .7, x + s * .76, y + s * .32), BLANC, 5)
    else:
        d.line((x + s * .3, y + s * .3, x + s * .7, y + s * .7), BLANC, 5)
        d.line((x + s * .7, y + s * .3, x + s * .3, y + s * .7), BLANC, 5)


def pilule(d, x, y, txt, fond=BLANC, coul=NOIR, size=40, font=FU):
    ft = F(font, size)
    w = d.tl(txt, ft)
    d.rr((x, y, x + w + 60, y + size + 36), (size + 36) / 2, fill=fond)
    d.text((x + 30, y + 15), txt, ft, coul)
    return w + 60


def etoile(d, cx, cy, r, coul=ORANGE):
    # petite étoile à rayons (évoque l'assistant, simple dessin)
    for k in range(10):
        a = k * math.pi / 5
        d.line((cx + math.cos(a) * r * .25, cy + math.sin(a) * r * .25, cx + math.cos(a) * r, cy + math.sin(a) * r), coul, r * .22)


def panneau(titre_or, titre_noir):
    im = Image.new("RGBA", (W * K, PH * K), CREME)
    d = Dw(im)
    d.text((60, 64), titre_or, F(FD, 62), ORANGE)
    d.text((60 + d.tl(titre_or + " ", F(FD, 62)), 64), titre_noir, F(FD, 62), NOIR)
    return im


def curseur(im, x, y, clic=0.0):
    d = Dw(im)
    if clic > 0:
        r = 20 + 50 * clic
        d.el((x - r, y - r, x + r, y + r), outline=(217, 119, 87, int(255 * (1 - clic))), width=6)
    pts = (x, y, x, y + 52, x + 13, y + 40, x + 23, y + 62, x + 32, y + 58, x + 22, y + 37, x + 39, y + 37)
    d.poly(pts, fill=BLANC, outline=NOIR, width=3)


def chemin(t, pts):
    """pts = [(t, x, y)] -> position interpolée avec easing."""
    if t <= pts[0][0]:
        return pts[0][1:]
    for (t0, x0, y0), (t1, x1, y1) in zip(pts, pts[1:]):
        if t <= t1:
            p = ease((t - t0) / (t1 - t0)) if t1 > t0 else 1
            return x0 + (x1 - x0) * p, y0 + (y1 - y0) * p
    return pts[-1][1:]


# ------------------------------------------------------------------ script et timing
SEGS = [
    (0.81, 3.80, "Tu peux créer ton premier produit digital sans être expert."),
    (4.25, 9.43, "Étape 1 : choisis un problème précis. Par exemple : les commerçants qui ne savent pas quoi publier sur Facebook."),
    (9.83, 13.72, "Étape 2 : ouvre Claude et demande-lui vingt prompts qui règlent ce problème."),
    (14.13, 15.46, "Regarde, je le fais en direct."),
    (15.84, 17.73, "Puis teste chaque prompt toi-même :"),
    (18.32, 20.29, "garde seulement ceux qui donnent un vrai résultat."),
    (21.05, 26.90, "Étape 3 : range-les dans un PDF propre sur Canva, avec un exemple de résultat pour chaque prompt."),
    (27.41, 30.50, "Mets-le en vente sur une plateforme comme Payhip,"),
    (30.92, 34.31, "ou une plateforme qui accepte le Mobile Money."),
    (34.76, 39.95, "Commence avec un petit prix et demande l'avis de tes premiers acheteurs."),
    (40.28, 42.48, "Un pack de prompts, c'est simple, utile,"),
    (42.74, 45.06, "et tu le crées une seule fois."),
    (45.43, 49.81, "Abonne-toi à Jumota Agency pour lancer ton business digital pas à pas."),
]
MOTS = []
for si, (a, b, txt) in enumerate(SEGS):
    ms = txt.split()
    poids = [len(m) + 2 for m in ms]
    t = a
    for m, p in zip(ms, poids):
        dd = (b - a) * p / sum(poids)
        MOTS.append((t, t + dd, m, si))
        t += dd


def tmot(mot, apres=0.0):
    for a, b, m, s in MOTS:
        if m.startswith(mot) and a >= apres:
            return a
    raise KeyError(mot)


# groupes courts (1 à 2 mots, comme la référence)
GROUPES, cur = [], []
for i, w in enumerate(MOTS):
    if cur and (w[3] != MOTS[cur[0]][3] or len(cur) == 2 or sum(len(MOTS[k][2]) for k in cur) + len(w[2]) > 15):
        GROUPES.append(cur)
        cur = []
    cur.append(i)
    if w[2][-1] in ".,:":
        GROUPES.append(cur)
        cur = []
if cur:
    GROUPES.append(cur)

FCAP = F(FM, 70)
_CAP = {}


def rendu_groupe(gi, actif):
    if (gi, actif) in _CAP:
        return _CAP[(gi, actif)]
    ids = GROUPES[gi]
    mots = [(k, MOTS[k][2].upper().rstrip(",.:")) for k in ids]
    mots = [(k, m) for k, m in mots if m]
    im = Image.new("RGBA", (W * K, 150 * K), (0, 0, 0, 0))
    d = Dw(im)
    esp = d.tl(" ", FCAP)
    larg = [d.tl(m, FCAP) for _, m in mots]
    x = (W - sum(larg) - esp * (len(mots) - 1)) / 2
    for (k, m), lw in zip(mots, larg):
        d.text((x, 30), m, FCAP, ORANGE if k == actif else BLANC, sw=7, sf=(15, 14, 13, 255))
        x += lw + esp
    _CAP[(gi, actif)] = im
    return im


def sous_titre(t):
    for gi, ids in enumerate(GROUPES):
        a, b = MOTS[ids[0]][0], MOTS[ids[-1]][1]
        if a - 0.04 <= t < b + 0.2:
            actif = ids[0]
            for k in ids:
                if MOTS[k][0] <= t:
                    actif = k
            return rendu_groupe(gi, actif), t - a
    return None, 0


# ------------------------------------------------------------------ éléments fixes
BADGE = None


def fait_badge():
    im = Image.new("RGBA", (W * K, 200 * K), (0, 0, 0, 0))
    d = Dw(im)
    ft = F(FD, 50)
    a, b = "Produit", "digi"
    wa, wb = d.tl(a + " ", ft), d.tl(b, ft)
    tot = 30 + 52 + 18 + wa + wb + 40 + 24
    x = (W - tot) / 2
    d.rr((x, 40, x + tot, 140), 50, fill=BLANC)
    d.rr((x + 20, 64, x + 72, 116), 14, fill=ORANGE)
    d.text((x + 34, 62), "J", F(FD, 44), BLANC)
    d.text((x + 90, 55), a, ft, NOIR)
    bx = x + 90 + wa - 6
    d.rr((bx, 56, bx + wb + 36, 126), 22, fill=ORANGE)
    d.text((bx + 18, 55), b, ft, BLANC)
    return im


INTRO_PILLS = ["un problème", "des prompts", "un PDF", "la vente"]


def pastille_coche(txt):
    ft = F(FU, 44)
    tmp = Dw(Image.new("RGBA", (10, 10)))
    w = tmp.tl(txt, ft) + 130
    im = Image.new("RGBA", (int(w * K) + 40 * K, 130 * K), (0, 0, 0, 0))
    ombre_carte(im, (10, 10, w, 100), 45)
    d = Dw(im)
    coche(d, 30, 30, True, 50)
    d.text((100, 28), txt, ft, NOIR)
    return im


def capture_img(src, crop=None, maxw=900, maxh=760):
    c = Image.open(src).convert("RGBA")
    if crop:
        c = c.crop(crop)
    r = min(maxw / c.width, maxh / c.height)
    return c, r


def place_capture(im, c, r, y0, radius=22):
    cw, ch = c.width * r, c.height * r
    x, y = (W - cw) / 2, y0
    ombre_carte(im, (x - 14, y - 14, x + cw + 14, y + ch + 14), radius + 8)
    cc = c.resize((int(cw * K), int(ch * K)), Image.LANCZOS)
    m = Image.new("L", cc.size, 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, cc.width - 1, cc.height - 1), radius * K, fill=255)
    im.paste(cc, (int(x * K), int(y * K)), m)
    return x, y, r


# ------------------------------------------------------------------ scènes du haut
REQ = "Donne-moi 20 prompts pour aider les commerçants à savoir quoi publier sur Facebook."
REP = ["Idées de posts pour la semaine", "Légendes qui font vendre", "Réponses aux commentaires",
       "Promo du week-end", "Avant / après produit"]
OK = [True, True, False, True, False]


class Scenes:
    def __init__(self):
        self.cache = {}
        self.canva = next((f"in/{f}" for f in sorted(os.listdir("in")) if f.lower().startswith("canva")), None)
        self.t_type0, self.t_type1, self.t_send = 10.35, 12.55, 12.8
        self.t_rep = 14.13
        self.t_coches = [tmot("teste") + 0.2 + k * 0.45 for k in range(5)]
        self.t_pills = [tmot("simple"), tmot("utile"), tmot("crées", 40) - 0.1]

    def fixe(self, nom):
        if nom not in self.cache:
            self.cache[nom] = getattr(self, "f_" + nom)()
        return self.cache[nom]

    # --- étape 1
    def f_e1(self):
        im = panneau("Étape 1.", "Le problème")
        fenetre(im, (90, 220, 990, 900), "Ton idée")
        d = Dw(im)
        d.text((150, 310), "Choisis UN problème précis", F(FU, 36), GRIS)
        y = 380
        for l in wrap(d, "Les commerçants qui ne savent pas quoi publier sur Facebook", F(FD, 60), 760):
            d.text((150, y), l, F(FD, 60), NOIR)
            y += 78
        return im

    def e1(self, t):
        im = self.fixe("e1").copy()
        p = back((t - tmot("Par") ) / 0.35)
        if p > 0:
            d = Dw(im)
            # soulignement du public visé
            d.rr((150, 456, 150 + 470 * min(1, p), 466), 5, fill=ORANGE)
        p2 = back((t - (tmot("Facebook") + 0.1)) / 0.35)
        if p2 > 0:
            pil = Image.new("RGBA", im.size, (0, 0, 0, 0))
            w = pilule(Dw(pil), 150, 740, "Précis = facile à vendre", fond=ORANGE, coul=BLANC, size=38)
            colle(im, pil.crop((0, 0, pil.width, pil.height)), 0, 30 * (1 - p2))
        return im

    # --- étape 2 : conversation
    def f_chat(self):
        im = panneau("Étape 2.", "Les prompts")
        fenetre(im, (70, 200, 1010, 1080), "Claude")
        return im

    def chat(self, t):
        im = self.fixe("chat").copy()
        d = Dw(im)
        sent = t >= self.t_send
        # zone de saisie en bas
        d.rr((110, 950, 970, 1060), 24, fill=(246, 243, 238), outline=(226, 220, 210), width=2)
        if not sent:
            n = int(len(REQ) * max(0, min(1, (t - self.t_type0) / (self.t_type1 - self.t_type0))))
            if n == 0:
                d.text((140, 985), "Comment puis-je t'aider ?", F(FU, 32), GRIS)
                etoile(d, 540, 560, 70)
                d.text((540 - d.tl("Bonjour", F(FD, 50)) / 2, 660), "Bonjour", F(FD, 50), NOIR)
            else:
                txt = REQ[:n] + ("|" if int(t * 3) % 2 == 0 else "")
                ls = wrap(d, txt, F(FU, 30), 690)[-2:]
                for i, l in enumerate(ls):
                    d.text((140, 965 + i * 40), l, F(FU, 30), NOIR)
            d.el((900, 980, 950, 1030), fill=ORANGE)
            d.line((925, 1017, 925, 993, 913, 1005, 925, 993, 937, 1005), BLANC, 4)
        else:
            d.text((140, 985), "Répondre…", F(FU, 32), GRIS)
            # bulle de la demande
            p = back((t - self.t_send) / 0.3)
            ls = wrap(d, REQ, F(FU, 31), 560)
            h = 40 + 42 * len(ls)
            y0 = 260 + 30 * (1 - p)
            d.rr((370, y0, 960, y0 + h), 24, fill=(240, 236, 229))
            for i, l in enumerate(ls):
                d.text((396, y0 + 20 + i * 42), l, F(FU, 31), NOIR)
            # réponse de Claude
            if t >= self.t_rep - 0.6:
                etoile(d, 140, 450, 26)
                d.text((180, 432), "Voici 20 prompts :", F(FU, 32), GRIS)
            for k, l in enumerate(REP):
                tk = self.t_rep + k * 0.22
                if t < tk:
                    break
                y = 500 + k * 64
                pk = ease((t - tk) / 0.2)
                ok = None
                if t >= self.t_coches[k]:
                    ok = OK[k]
                    coche(d, 120, y + 2, ok, 40)
                coul = GRIS if ok is False else NOIR
                d.text((180 + 20 * (1 - pk), y), f"{k + 1}. {l}", F(FU, 34), coul)
                if ok is False:
                    w = d.tl(f"{k + 1}. {l}", F(FU, 34))
                    d.line((180, y + 22, 180 + w, y + 22), GRIS, 3)
            if t >= self.t_rep + 5 * 0.22:
                d.text((180, 500 + 5 * 64 + 4), "… jusqu'à 20 prompts", F(FU, 32), GRIS)
            if t >= self.t_coches[0]:
                pilule(d, 560, 862, "Garde ceux qui marchent", fond=VERT, coul=BLANC, size=30) if t >= self.t_coches[-1] + 0.3 else None
        # curseur qui clique sur « envoyer »
        if self.t_type1 - 0.6 <= t < self.t_send + 0.6:
            x, y = chemin(t, [(self.t_type1 - 0.6, 760, 1120), (self.t_type1, 922, 1005)])
            clic = (t - self.t_type1 - 0.1) / 0.4 if self.t_type1 + 0.1 <= t < self.t_type1 + 0.5 else 0
            curseur(im, x, y, clic)
        return im

    # --- étape 3 : PDF / Canva
    def f_e3a(self):
        im = panneau("Étape 3.", "Le PDF sur Canva")
        if self.canva:
            c, r = capture_img(self.canva, maxw=900, maxh=740)
            place_capture(im, c, r, 200)
            d = Dw(im)
            txt = "Choisis un modèle PDF sur Canva"
            w = d.tl(txt, F(FU, 38)) + 60
            pilule(d, (W - w) / 2, 972, txt, fond=ORANGE, coul=BLANC, size=38)
            return im
        d = Dw(im)
        for i, (x, y, rot) in enumerate([(150, 260, -6), (390, 230, 0), (630, 260, 6)]):
            p = Image.new("RGBA", (300 * K, 430 * K), (0, 0, 0, 0))
            pd = Dw(p)
            pd.rr((0, 0, 299, 429), 16, fill=BLANC)
            pd.rr((0, 0, 299, 92), 16, fill=ORANGE if i == 1 else (250, 226, 214))
            pd.text((20, 26), ["Prompt 1", "PACK 20 PROMPTS", "Prompt 2"][i], F(FD, 28 if i == 1 else 32), BLANC if i == 1 else NOIR)
            for k in range(6):
                pd.rr((20, 120 + k * 44, 280 - (k % 3) * 40, 140 + k * 44), 8, fill=(232, 228, 220))
            pd.rr((20, 360, 210, 410), 10, fill=(214, 238, 222))
            pd.text((32, 366), "Exemple", F(FU, 26), VERT)
            p = p.rotate(-rot, expand=True, resample=Image.BICUBIC)
            sh = Image.new("RGBA", im.size, (0, 0, 0, 0))
            sh.paste((0, 0, 0, 60), (int((x + 8) * K), int((y + 20) * K)), p)
            im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(14 * K)))
            colle(im, p, x, y)
        pilule(d, 190, 820, "Fait sur Canva", size=38)
        pilule(d, 520, 820, "+ 1 exemple / prompt", fond=ORANGE, coul=BLANC, size=38)
        return im

    # --- étape 3 : Payhip (capture réelle)
    def f_e3b(self):
        im = panneau("Étape 3.", "Mets-le en vente")
        c, r = capture_img("in/payhip.png", crop=(0, 300, 1284, 1340), maxw=920, maxh=740)
        x, y, r = place_capture(im, c, r, 200)
        self.payhip = (x, y, r)
        pilule(Dw(im), (W - 220) / 2, 990, "Payhip", fond=ORANGE, coul=BLANC, size=40)
        return im

    def e3b(self, t):
        im = self.fixe("e3b").copy()
        x, y, r = self.payhip
        # carte « Ajoutez votre premier produit » (dans la capture recadrée : x 0-411, y 771-1020)
        bx0, by0, bx1, by1 = x + 0 * r, y + 771 * r, x + 411 * r, y + 1020 * r
        a = 27.41
        tc = a + 1.6
        if t >= tc:
            p = ease((t - tc) / 0.25)
            Dw(im).rr((bx0 - 6, by0 - 6, bx1 + 6, by1 + 6), 18, outline=ORANGE, width=6 * p)
        cx, cy = (bx0 + bx1) / 2, (by0 + by1) / 2
        px, py = chemin(t, [(a + 0.4, 760, 1100), (tc, cx, cy)])
        clic = (t - tc) / 0.4 if tc <= t < tc + 0.4 else 0
        curseur(im, px, py, clic)
        return im

    def f_e3c(self):
        im = panneau("Étape 3.", "Mets-le en vente")
        c, r = capture_img("in/mobile-money.png", maxw=860, maxh=700)
        place_capture(im, c, r, 210)
        d = Dw(im)
        txt = "Ou une plateforme Mobile Money"
        w = d.tl(txt, F(FU, 40)) + 60
        pilule(d, (W - w) / 2, 980, txt, fond=ORANGE, coul=BLANC, size=40)
        return im

    def f_e4(self):
        im = panneau("Petit prix", "+ avis")
        d = Dw(im)
        ombre_carte(im, (100, 230, 980, 440))
        d.rr((140, 285, 240, 385), 22, fill=(250, 226, 214))
        d.text((165, 295), "%", F(FD, 64), ORANGE)
        d.text((280, 276), "Prix de lancement", F(FD, 54), NOIR)
        d.text((280, 350), "petit, pour tes premiers acheteurs", F(FU, 34), GRIS)
        fenetre(im, (100, 500, 980, 1040), "Message à l'acheteur")
        return im

    def e4(self, t):
        im = self.fixe("e4").copy()
        d = Dw(im)
        ta = tmot("demande", 34)
        if t >= ta:
            p = back((t - ta) / 0.35)
            ft = F(FU, 38)
            ls = wrap(d, "Merci pour ton achat ! Qu'est-ce qui t'a le plus aidé ? Qu'est-ce que je peux améliorer ?", ft, 680)
            y0 = 600 + 40 * (1 - p)
            d.rr((160, y0, 920, y0 + 50 + 52 * len(ls)), 26, fill=(220, 248, 198))
            for i, l in enumerate(ls):
                d.text((190, y0 + 25 + i * 52), l, ft, NOIR)
        return im

    def f_e5(self):
        im = panneau("Un pack", "de prompts")
        return im

    def e5(self, t):
        im = self.fixe("e5").copy()
        d = Dw(im)
        for i, (txt, tp) in enumerate(zip(["Simple", "Utile", "Créé une seule fois"], self.t_pills)):
            if t < tp:
                continue
            p = back((t - tp) / 0.3)
            ft = F(FD, 66)
            w = d.tl(txt, ft) + 130
            x = (W - w) / 2
            y = 320 + i * 210 + 30 * (1 - p)
            fond = ORANGE if i == 2 else BLANC
            ombre_carte(im, (x, y, x + w, y + 140), 70) if i < 2 else d.rr((x, y, x + w, y + 140), 70, fill=fond)
            coche(d, x + 35, y + 45, True, 50) if i < 2 else None
            d.text((x + (95 if i < 2 else 65), y + 24), txt, ft, NOIR if i < 2 else BLANC)
        return im

    def f_fin(self):
        im = Image.new("RGBA", (W * K, PH * K), CREME)
        d = Dw(im)
        ft = F(FD, 84)
        for i, (t, c) in enumerate([("Abonne-toi à", NOIR), ("Jumota Agency", ORANGE)]):
            d.text(((W - d.tl(t, ft)) / 2, 300 + i * 116), t, ft, c)
        for i, l in enumerate(wrap(d, "pour lancer ton business digital pas à pas", F(FU, 44), 820)):
            d.text(((W - d.tl(l, F(FU, 44))) / 2, 580 + i * 60), l, F(FU, 44), GRIS)
        return im

    def fin(self, t):
        im = self.fixe("fin").copy()
        d = Dw(im)
        tb = tmot("Abonne") + 0.3
        p = back((t - tb) / 0.35)
        if p > 0:
            ft = F(FD, 54)
            w = d.tl("S'abonner", ft) + 110
            x = (W - w) / 2
            s = 1 + 0.06 * math.sin(max(0, t - tb - 0.6) * 6) * (t > tb + 0.6)
            d.rr((x - 10 * (s - 1) * 10, 800, x + w + 10 * (s - 1) * 10, 912), 56, fill=ORANGE)
            d.text((x + 55, 818), "S'abonner", ft, BLANC)
            tc = tb + 1.2
            if t >= tc - 0.6:
                px, py = chemin(t, [(tc - 0.6, 900, 1120), (tc, x + w * 0.7, 870)])
                clic = (t - tc) / 0.4 if tc <= t < tc + 0.4 else 0
                curseur(im, px, py, clic)
        return im


SC = Scenes()
PLAN = [  # (début, rendu)
    (4.25, SC.e1), (9.83, SC.chat), (21.05, lambda t: SC.fixe("e3a")), (27.41, SC.e3b),
    (30.92, lambda t: SC.fixe("e3c")), (34.76, SC.e4), (40.28, SC.e5), (45.43, SC.fin),
]


def haut(t):
    i = max(k for k, (a, _) in enumerate(PLAN) if t >= a)
    a, f = PLAN[i]
    img = f(t)
    dt = t - a
    if i > 0 and dt < 0.4:  # glissement : l'ancien sort à gauche, le nouveau entre à droite
        p = ease(dt / 0.4)
        prev = PLAN[i - 1][1](a - 0.001)
        out = Image.new("RGBA", img.size, CREME)
        out.alpha_composite(prev, (int(-W * K * p), 0))
        out.alpha_composite(img, (int(W * K * (1 - p)), 0))
        return out
    return img


BADGE = fait_badge()
PILLS = [pastille_coche(x) for x in INTRO_PILLS]
T_PILLS = [1.25, 1.85, 2.45, 3.05]


def calque(t):
    L = Image.new("RGBA", (W * K, H * K), (0, 0, 0, 0))
    if t < SPLIT:
        p = back((t - 0.15) / 0.5)
        colle(L, BADGE, 0, -200 + p * 260)
        for k, (pl, tp) in enumerate(zip(PILLS, T_PILLS)):
            if t >= tp:
                q = back((t - tp) / 0.3)
                sc = 0.6 + 0.4 * q
                im = pl.resize((max(1, int(pl.width * sc)), max(1, int(pl.height * sc))))
                cx = W / 2 + (-1 if k % 2 == 0 else 1) * 215
                colle(L, im, cx - im.width / K / 2, 1360 + (k // 2) * 125 + (130 - im.height / K) / 2)
    if t >= SPLIT:
        h = haut(t)
        p = ease((t - SPLIT) / 0.4)
        yoff = -PH * (1 - p)
        colle(L, h, 0, yoff)
    st, age = sous_titre(t)
    if st is not None:
        y = PH - 80 if t >= SPLIT else 1640
        s = 0.88 + 0.12 * back(age / 0.16)
        st2 = st.resize((int(st.width * s), int(st.height * s)))
        colle(L, st2, (W - st2.width / K) / 2, y + (150 - st2.height / K) / 2)
    return L


# ------------------------------------------------------------------ effets sonores
SR = 48000


def env(n, att=0.003, dec=0.1):
    tt = np.arange(n) / SR
    return np.minimum(1, tt / att) * np.exp(-tt / dec)


def whoosh(d=0.45, seed=1):
    n = int(SR * d)
    b = np.random.default_rng(seed).standard_normal(n)
    tt = np.arange(n) / SR
    out = np.zeros(n)
    y = 0.0
    for i in range(n):
        a = 0.02 + 0.25 * math.sin(math.pi * tt[i] / d)
        y += a * (b[i] - y)
        out[i] = y
    return out * np.sin(np.pi * tt / d) ** 2 * 1.6


def pop(f=900, d=0.09):
    n = int(SR * d)
    tt = np.arange(n) / SR
    fr = f * (1 + 1.5 * np.exp(-tt / 0.01))
    return np.sin(2 * np.pi * np.cumsum(fr) / SR) * env(n, 0.001, 0.025) * 0.5


def clic(seed, g=0.35):
    n = int(SR * 0.03)
    return np.random.default_rng(seed).standard_normal(n) * env(n, 0.0005, 0.004) * g


def ding():
    n = int(SR * 0.6)
    tt = np.arange(n) / SR
    return (np.sin(2 * np.pi * 1320 * tt) + 0.5 * np.sin(2 * np.pi * 1980 * tt)) * env(n, 0.002, 0.18) * 0.28


def sons():
    S = [(0.15, whoosh(0.4) * 0.6), (0.6, pop(700))]
    S += [(tp, pop(900 + 120 * k)) for k, tp in enumerate(T_PILLS)]
    S += [(SPLIT - 0.05, whoosh(0.5, 2))]
    S += [(a - 0.05, whoosh(0.42, 3 + i) * 0.8) for i, (a, _) in enumerate(PLAN[1:])]
    S += [(tmot("Par") , pop(800) * 0.7), (tmot("Facebook") + 0.1, pop(1000))]
    S += [(SC.t_type0 + k * (SC.t_type1 - SC.t_type0) / 28 + random.Random(k).uniform(-0.02, 0.02), clic(k)) for k in range(28)]
    S += [(SC.t_type1 + 0.1, clic(99, 0.6)), (SC.t_send, pop(1000) * 0.9)]
    S += [(SC.t_rep + k * 0.22, pop(1100 + k * 60, 0.06) * 0.5) for k in range(5)]
    for k, ok in enumerate(OK):
        S.append((SC.t_coches[k], np.concatenate([pop(1200, 0.06), pop(1600, 0.08)]) * 0.8 if ok else pop(300, 0.12)))
    S += [(27.41 + 1.6, clic(7, 0.6)), (tmot("demande", 34), pop(900))]
    S += [(tp, pop(850 + k * 150)) for k, tp in enumerate(SC.t_pills)]
    S += [(tmot("Abonne") + 0.3, ding()), (tmot("Abonne") + 1.5, clic(8, 0.6))]
    return S


def ecrit_sfx(path):
    tot = np.zeros(int(SR * (DUREE + 1)))
    for t, s in sons():
        i = int(t * SR)
        tot[i:i + len(s)] += s[: len(tot) - i]
    tot = np.clip(tot * 0.55, -1, 1)
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((tot * 32767).astype("<i2").tobytes())


# ------------------------------------------------------------------ rendu
def rendu(sortie):
    os.makedirs("audio", exist_ok=True)
    ecrit_sfx("audio/sfx.wav")
    VW, VH = W * K, H * K
    fc = (f"[0:v]fps={FPS},scale={VW}:{VH}:flags=lanczos,setsar=1,split[a][b];"
          f"[b]crop={VW}:{(H - PH) * K}:0:{CROP_Y * K},pad={VW}:{VH}:0:{PH * K}[bas];"
          f"[a][bas]overlay=0:0:enable='gte(t,{SPLIT})'[base];"
          f"[base][1:v]overlay=0:0:shortest=1,unsharp=5:5:0.5,setpts=PTS/1.2[v];"
          "[0:a]highpass=f=90,lowpass=f=11000,afftdn=nf=-28:tn=1,agate=threshold=0.012:ratio=3:attack=5:release=120,"
          "acompressor=threshold=0.1:ratio=3:attack=10:release=150,volume=1.6,aresample=48000[voix];"
          "[2:a]aresample=48000,volume=0.9[s];"
          "[voix][s]amix=inputs=2:normalize=0:duration=first,atempo=1.2,loudnorm=I=-14:TP=-1.5[aout]")
    cmd = ["ffmpeg", "-v", "error", "-y", "-i", SRC,
           "-f", "rawvideo", "-pix_fmt", "rgba", "-s", f"{VW}x{VH}", "-r", str(FPS), "-i", "-",
           "-i", "audio/sfx.wav", "-filter_complex", fc, "-map", "[v]", "-map", "[aout]",
           "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-profile:v", "high", "-level", "5.1",
           "-pix_fmt", "yuv420p", "-r", str(FPS), "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", sortie]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    n = int(DUREE * FPS)
    for f in range(n):
        p.stdin.write(calque(f / FPS).tobytes())
        if f % 150 == 0:
            print("image", f, "/", n, flush=True)
    p.stdin.close()
    p.wait()
    print("fini", sortie)


def apercu(ts, path):
    sh = Image.new("RGB", (6 * 270, ((len(ts) + 5) // 6) * 480))
    for i, t in enumerate(ts):
        L = calque(t)
        bg = Image.new("RGBA", L.size, (60, 60, 200, 255))
        bg.alpha_composite(L)
        sh.paste(bg.convert("RGB").resize((270, 480)), ((i % 6) * 270, (i // 6) * 480))
    sh.save(path)


if __name__ == "__main__":
    if sys.argv[1:2] == ["apercu"]:
        apercu([float(x) for x in sys.argv[3:]], sys.argv[2])
    else:
        rendu("livrable/produit-digi-jumota-4k.mp4")
