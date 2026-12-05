# « Comment ça marche » : vidéo motion design (vertical 1080x1920 et 16:9 1920x1080).
# Style inspiré d'une présentation d'appli : fond vert, téléphone tenu en main, chaque écran
# se construit bloc par bloc (forme vide puis contenu), glissement entre les écrans.
# Usage : python3 motion.py DOSSIER_CAPTURES [v|h|both] [apercu t1 t2 ...]
import os, sys, json, glob, math, subprocess, wave
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops

ICI = os.path.dirname(os.path.abspath(__file__))
SCR = sys.argv[1]; MODE = sys.argv[2] if len(sys.argv) > 2 else "both"
APERCU = [float(x) for x in sys.argv[4:]] if len(sys.argv) > 3 and sys.argv[3] == "apercu" else None
OUT = f"{ICI}/livrable"; TMP = f"{ICI}/tmp"; os.makedirs(OUT, exist_ok=True); os.makedirs(TMP, exist_ok=True)
FPS = 30
FD = "/mnt/skills/examples/canvas-design/canvas-fonts/"
def F(n, s): return ImageFont.truetype(FD + n, int(s))
BOLD, REG = "BricolageGrotesque-Bold.ttf", "BricolageGrotesque-Regular.ttf"
VERT, VERT_F, VERT_C, OR, ENCRE, CREME, BLANC = (15, 90, 58), (8, 52, 33), (40, 128, 86), (232, 163, 23), (24, 35, 28), (252, 239, 208), (255, 255, 255)
LOGO = Image.open("/home/user/github/tresseuses/site/icon-512.png").convert("RGBA")

def cl(x, a=0.0, b=1.0): return max(a, min(b, x))
def ease(x): x = cl(x); return 1 - (1 - x) ** 3
def inout(x): x = cl(x); return 4 * x ** 3 if x < .5 else 1 - (-2 * x + 2) ** 3 / 2
def back(x): x = cl(x); c = 1.5; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2

# ---------------------------------------------------------------- écrans (taille d'écran du téléphone)
SW, SH = 660, 1428                      # 390x844 css, x 1.692
K = SW / 390
TEXTE = {"H1", "H2", "H3", "P", "LI", "SPAN", "STRONG", "A", "SMALL"}

def charger(i):
    j = json.load(open(f"{SCR}/{i:02d}.json")); im = Image.open(f"{SCR}/{i:02d}.png").convert("RGB").resize((SW, SH), Image.LANCZOS)
    bl = []
    for x, y, w, h, tag in j["blocs"]:
        b = (x * K, y * K, (x + w) * K, (y + h) * K)
        bl.append([b, tag])
    # on garde les feuilles : un bloc qui en contient un autre devient du décor
    def dans(a, b): return a[0] >= b[0] - 1 and a[1] >= b[1] - 1 and a[2] <= b[2] + 1 and a[3] <= b[3] + 1 and a != b
    feuilles = [b for b in bl if not any(dans(o[0], b[0]) for o in bl)]
    feuilles.sort(key=lambda b: (round(b[0][1] / 12), b[0][0]))
    a = np.asarray(im)
    fond = im.copy(); d = ImageDraw.Draw(fond); cols = []
    for (x0, y0, x1, y1), tag in feuilles:
        sx, sy = int(cl(x0 - 4, 0, SW - 1)), int(cl(y0 - 3, 0, SH - 1))
        c = tuple(int(v) for v in a[sy, sx]); cols.append(c)
        d.rectangle((x0 - 1, y0 - 1, x1 + 1, y1 + 1), fill=c)
    tap = j["tap"] and [v * K for v in j["tap"]]
    return dict(nom=j["nom"], im=im, fond=fond, blocs=feuilles, cols=cols, tap=tap)

ECR = [charger(i) for i in range(1, 19)]
for e in ECR:                                         # écrans d'aide : seul le panneau d'aide se construit
    if e["nom"].startswith("aide"):
        i0 = next(k for k, b in enumerate(e["blocs"]) if b[1] == "B")
        keep = [e["blocs"][i0]] + [b for b in e["blocs"][i0 + 1:] if b[1] == "LI"][:3]
        fond = e["im"].copy(); dd = ImageDraw.Draw(fond)
        for (x0, y0, x1, y1), tag in keep: dd.rectangle((x0 - 1, y0 - 1, x1 + 1, y1 + 1), fill=(255, 255, 255))
        e["fond"], e["blocs"], e["cols"] = fond, keep, [(255, 255, 255)] * len(keep)
E = {e["nom"]: e for e in ECR}

def assombrir(c, f=0.9): return tuple(int(v * f) for v in c)

def ecran_construit(e, u, dur):
    """L'écran e, u secondes après son entrée : le décor apparaît, puis chaque bloc (forme vide -> contenu)."""
    im = e["fond"].copy()
    n = len(e["blocs"]); pas = min(0.11, 1.3 / max(1, n))
    for k, (((x0, y0, x1, y1), tag), c) in enumerate(zip(e["blocs"], e["cols"])):
        s = 0.15 + k * pas
        if u < s: continue
        p1 = ease((u - s) / 0.25)                     # forme vide
        p2 = ease((u - s - 0.2) / 0.35)               # contenu
        w, h = x1 - x0, y1 - y0
        if p2 < 1:
            sk = Image.new("RGBA", (int(w) + 2, int(h) + 2), (0, 0, 0, 0))
            lum = sum(c) / 3; col = assombrir(c, .9) if lum > 120 else tuple(min(255, v + 30) for v in c)
            ImageDraw.Draw(sk).rounded_rectangle((0, 0, w * (0.85 + .15 * p1), h), min(18, h / 2), fill=col + (int(200 * p1 * (1 - p2)),))
            im.paste(sk, (int(x0), int(y0)), sk)
        if p2 > 0:
            bloc = e["im"].crop((int(x0), int(y0), int(x1), int(y1)))
            m = Image.new("L", bloc.size, 0); dm = ImageDraw.Draw(m)
            if tag in TEXTE:                          # le texte s'écrit de gauche à droite
                dm.rectangle((0, 0, bloc.width * p2, bloc.height), fill=255)
                m = m.filter(ImageFilter.GaussianBlur(4)); dy = 0
            else:
                dm.rectangle((0, 0, bloc.width, bloc.height), fill=int(255 * p2)); dy = int((1 - p2) * 14)
            im.paste(bloc, (int(x0), int(y0) + dy), m)
    return im

def tapotement(im, e, u, dur):
    if not e["tap"]: return
    t0 = dur - 0.95; v = u - t0
    if v < 0: return
    x, y, w, h = e["tap"]; cx, cy = x + w / 2, y + h / 2
    c = Image.new("RGBA", (SW, SH), (0, 0, 0, 0)); d = ImageDraw.Draw(c)
    a = ease(v / 0.2) * (1 - ease((v - 0.55) / 0.25))
    r = 26 * (0.8 + .2 * ease(v / .2))
    d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=(255, 255, 255, int(170 * a)), outline=(24, 35, 28, int(120 * a)), width=3)
    if v > 0.25:                                     # onde
        q = ease((v - .25) / .5); R = 26 + 60 * q
        d.ellipse((cx - R, cy - R, cx + R, cy + R), outline=(255, 255, 255, int(220 * (1 - q))), width=5)
    im.paste(c, (0, 0), c)

# ---------------------------------------------------------------- écrans dessinés (dans le téléphone)
def lignes(d, txt, f, larg):
    txt = txt.replace("« ", "«\u00a0").replace(" »", "\u00a0»").replace(" :", "\u00a0:").replace(" !", "\u00a0!")
    mots, out, cur = txt.split(" "), [], ""
    for m in mots:
        t2 = (cur + " " + m).strip()
        if d.textlength(t2, font=f) > larg and cur: out.append(cur); cur = m
        else: cur = t2
    return out + [cur]

def splash(u, petit, grand, sous=None):
    im = Image.new("RGB", (SW, SH), VERT); d = ImageDraw.Draw(im)
    for y0 in (SH - 40,):
        d.rectangle((0, y0, SW, SH), fill=OR)
    a = back(u / 0.5); l = LOGO.resize((int(200 * a) + 1, int(200 * a) + 1), Image.LANCZOS)
    im.paste(l, (SW // 2 - l.width // 2, 360 - l.height // 2), l)
    def apparait(txt, f, y, col, t0):
        p = ease((u - t0) / 0.4)
        if p <= 0: return
        c = Image.new("RGBA", (SW, 200), (0, 0, 0, 0)); ImageDraw.Draw(c).text((SW / 2, 100), txt, font=f, fill=col + (int(255 * p),), anchor="mm")
        im.paste(c, (0, int(y - 100 + (1 - p) * 30)), c)
    apparait(petit, F(BOLD, 40), 600, CREME, .25)
    yy = 700
    fg = 84
    while fg > 40 and " " not in grand and d.textlength(grand, font=F(BOLD, fg)) > SW - 80: fg -= 2
    for k, l2 in enumerate(lignes(d, grand, F(BOLD, fg), SW - 80)):
        apparait(l2, F(BOLD, fg), yy, OR if k == 0 else BLANC, .4 + .12 * k); yy += fg + 12
    if sous:
        for l2 in lignes(d, sous, F(REG, 40), SW - 100):
            apparait(l2, F(REG, 40), yy + 40, CREME, .8); yy += 52
    return im

def chat(u):
    """Conversation WhatsApp avec le message déjà écrit par le site."""
    im = Image.new("RGB", (SW, SH), (236, 229, 221)); d = ImageDraw.Draw(im)
    d.rectangle((0, 0, SW, 170), fill=(7, 94, 84))
    d.ellipse((90, 70, 160, 140), fill=CREME); d.text((125, 105), "AT", font=F(BOLD, 30), fill=VERT, anchor="mm")
    d.text((180, 88), "Aïcha Tresses", font=F(BOLD, 38), fill=BLANC, anchor="lm")
    d.text((180, 128), "WhatsApp", font=F(REG, 28), fill=(200, 230, 220), anchor="lm")
    d.polygon([(30, 105), (55, 85), (55, 125)], fill=BLANC)
    # barre de saisie
    d.rounded_rectangle((24, SH - 130, SW - 120, SH - 40), 45, fill=BLANC)
    d.ellipse((SW - 105, SH - 130, SW - 15, SH - 40), fill=(0, 168, 132))
    d.polygon([(SW - 78, SH - 106), (SW - 38, SH - 85), (SW - 78, SH - 64), (SW - 72, SH - 85)], fill=BLANC)
    msg = "Bonjour Aïcha Tresses, je vous ai trouvée sur Tresseuses du Cameroun. Je voudrais me faire tresser."
    f = F(REG, 34)
    if u < 1.0:                                       # le message est déjà prêt dans la barre de saisie
        n = len(msg) if u > 0.3 else 0
        txt = msg[:60] + "…"
        d.text((50, SH - 85), txt[:34] + "…", font=F(REG, 30), fill=(80, 80, 80), anchor="lm")
    else:
        p = back((u - 1.0) / 0.45); L = lignes(d, msg, f, SW - 200); hb = 40 + 46 * len(L) + 40
        b = Image.new("RGBA", (SW - 110, hb), (0, 0, 0, 0)); db = ImageDraw.Draw(b)
        db.rounded_rectangle((0, 0, SW - 110, hb), 26, fill=(217, 253, 211))
        for k, l2 in enumerate(L): db.text((30, 36 + 46 * k), l2, font=f, fill=(20, 20, 20))
        db.text((SW - 140, hb - 26), "12:04  ✓✓".replace("✓✓", ""), font=F(REG, 24), fill=(120, 120, 120), anchor="rm")
        db.line([(SW - 190, hb - 26), (SW - 180, hb - 16), (SW - 165, hb - 34)], fill=(52, 183, 241), width=3)
        bb = b.resize((max(1, int(b.width * p)), max(1, int(b.height * p))), Image.LANCZOS)
        im.paste(bb, (SW - 40 - bb.width, SH - 200 - bb.height), bb)
    if 0.5 < u < 1.2:                                 # tap sur « envoyer »
        v = u - 0.5; c = Image.new("RGBA", (SW, SH), (0, 0, 0, 0)); dc = ImageDraw.Draw(c)
        a = ease(v / .2) * (1 - ease((v - .45) / .25)); cx, cy = SW - 60, SH - 85
        dc.ellipse((cx - 30, cy - 30, cx + 30, cy + 30), fill=(255, 255, 255, int(150 * a)))
        im.paste(c, (0, 0), c)
    return im

# ---------------------------------------------------------------- chronologie
S = []          # (début, durée, type, données, titre court, légende)
def ajoute(dur, typ, data, titre, legende): S.append([sum(s[1] for s in S), dur, typ, data, titre, legende])
ajoute(3.0, "intro", None, "TRESSEUSES DU CAMEROUN", "")
ajoute(2.6, "splash", ("Pour les clientes", "Trouve ta tresseuse", None), "POUR LES CLIENTES", "")
ajoute(4.0, "ecran", "accueil", "POUR LES CLIENTES", "Ouvre tresseuses237.com")
ajoute(4.6, "ecran", "recherche", "POUR LES CLIENTES", "Choisis ta ville et ton style")
ajoute(4.4, "ecran", "resultats", "POUR LES CLIENTES", "Compare photos, prix et avis")
ajoute(3.8, "ecran", "profil", "POUR LES CLIENTES", "Découvre ses réalisations")
ajoute(4.0, "ecran", "contact", "POUR LES CLIENTES", "Écris-lui sur WhatsApp")
ajoute(3.6, "chat", None, "POUR LES CLIENTES", "Le message est déjà écrit")
ajoute(2.6, "splash", ("Gratuit", "Sans commission", "Tu parles directement avec la tresseuse."), "POUR LES CLIENTES", "")
ajoute(2.8, "splash", ("Pour les tresseuses", "Inscris-toi en 2 minutes", None), "POUR LES TRESSEUSES", "")
ajoute(3.0, "ecran", "accueil2", "POUR LES TRESSEUSES", "Appuie sur « Je suis tresseuse »")
ajoute(3.6, "ecran", "compte", "POUR LES TRESSEUSES", "Crée ton compte gratuit")
ajoute(3.0, "ecran", "email", "POUR LES TRESSEUSES", "Confirme ton e-mail")
ajoute(3.0, "ecran", "connexion", "POUR LES TRESSEUSES", "Connecte-toi")
ajoute(3.8, "ecran", "infos", "POUR LES TRESSEUSES", "Ton nom, ta ville, ton WhatsApp")
ajoute(3.4, "ecran", "photos", "POUR LES TRESSEUSES", "Ajoute jusqu'à 12 photos")
ajoute(3.4, "ecran", "styles", "POUR LES TRESSEUSES", "Coche tes styles et tes prix")
ajoute(3.0, "ecran", "publier", "POUR LES TRESSEUSES", "Publie ton profil")
ajoute(4.2, "ecran", "enligne", "POUR LES TRESSEUSES", "C'est en ligne : suis tes vues et tes clics")
ajoute(2.8, "splash", ("Très important", "Installe l'application", "Sur Android et sur iPhone"), "INSTALLER L'APPLICATION", "")
ajoute(3.4, "ecran", "inst-android", "SUR ANDROID", "Appuie sur « Installer »")
ajoute(4.0, "ecran", "aide-android", "SUR ANDROID", "Sinon : menu de Chrome, « Installer l'application »")
ajoute(2.8, "accueil_tel", "android", "SUR ANDROID", "L'icône apparaît sur ton téléphone")
ajoute(3.4, "ecran", "inst-iphone", "SUR IPHONE", "Ouvre le site dans Safari, appuie sur « Installer »")
ajoute(4.2, "ecran", "aide-iphone", "SUR IPHONE", "Partager, puis « Sur l'écran d'accueil »")
ajoute(2.8, "accueil_tel", "iphone", "SUR IPHONE", "Appuie sur « Ajouter » : c'est installé !")
ajoute(3.6, "splash", ("Offre de lancement", "37 jours de Premium offerts", "aux 75 premières tresseuses inscrites"), "OFFRE DE LANCEMENT", "")
ajoute(4.4, "outro", None, "TRESSEUSES DU CAMEROUN", "")
TOTAL = S[-1][0] + S[-1][1]
GL = 0.38                                            # durée du glissement entre deux écrans

def ecran_accueil(u, os_):
    """Écran d'accueil du téléphone (illustration) : l'icône de l'application arrive."""
    im = Image.new("RGB", (SW, SH)); a = np.linspace(0, 1, SH)[:, None, None]
    c0, c1 = np.array((32, 44, 60)), np.array((70, 52, 84))
    im = Image.fromarray(np.broadcast_to(c0 * (1 - a) + c1 * a, (SH, SW, 3)).astype("uint8")); d = ImageDraw.Draw(im)
    d.text((70, 70), "09:41", font=F(BOLD, 34), fill=BLANC, anchor="lm")
    T_ = 118; gx, gy = 70, 220
    for k in range(20):
        r, c = divmod(k, 4); x, y = gx + c * 140, gy + r * 175
        if k == 9: continue
        d.rounded_rectangle((x, y, x + T_, y + T_), 30, fill=(120, 130, 150))
        d.rounded_rectangle((x + 20, y + T_ + 14, x + T_ - 20, y + T_ + 26), 6, fill=(150, 155, 170))
    x, y = gx + 1 * 140, gy + 2 * 175
    q = back((u - 0.35) / 0.5)
    if q > 0:
        sz = max(1, int(T_ * q)); ic = LOGO.resize((sz, sz), Image.LANCZOS)
        m = Image.new("L", (sz, sz), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, sz - 1, sz - 1), int(30 * q), fill=255)
        im.paste(ic, (int(x + T_ / 2 - sz / 2), int(y + T_ / 2 - sz / 2)), m)
        p = ease((u - 0.7) / 0.3)
        if p > 0:
            c = Image.new("RGBA", (300, 60), (0, 0, 0, 0)); ImageDraw.Draw(c).text((150, 30), "Tresseuses", font=F(BOLD, 26), fill=BLANC + (int(255 * p),), anchor="mm")
            im.paste(c, (int(x + T_ / 2 - 150), int(y + T_ + 2)), c)
        if u > 0.9:                                   # halo doré autour de l'icône
            v = ease((u - 0.9) / 0.8); R = T_ / 2 + 10 + 50 * v
            h = Image.new("RGBA", (SW, SH), (0, 0, 0, 0)); ImageDraw.Draw(h).ellipse((x + T_ / 2 - R, y + T_ / 2 - R, x + T_ / 2 + R, y + T_ / 2 + R), outline=OR + (int(255 * (1 - v)),), width=6)
            im.paste(h, (0, 0), h)
    d.rounded_rectangle((40, SH - 200, SW - 40, SH - 50), 50, fill=(90, 96, 115))
    for k in range(4): d.rounded_rectangle((70 + k * 140, SH - 180, 70 + k * 140 + 110, SH - 70), 28, fill=(130, 138, 158))
    return im

def contenu(seg, u):
    t0, dur, typ, data, *_ = seg
    if typ == "ecran":
        e = E[data]; im = ecran_construit(e, u, dur); tapotement(im, e, u, dur); return im
    if typ == "splash": return splash(u, *data)
    if typ == "chat": return chat(u)
    if typ == "accueil_tel": return ecran_accueil(u, data)
    if typ == "intro": return splash(u + 0.6, "Comment ça marche ?", "tresseuses237.com")
    if typ == "outro": return splash(5, "Comment ça marche ?", "tresseuses237.com")

def ecran_a(t):
    """Image de l'écran du téléphone à l'instant t (avec glissement entre segments)."""
    i = max(k for k, s in enumerate(S) if s[0] <= t)
    seg = S[i]; u = t - seg[0]
    if i + 1 < len(S) and u > seg[1] - GL and S[i + 1][2] != "outro" and not str(S[i + 1][3]).startswith("aide"):
        q = inout((u - (seg[1] - GL)) / GL)
        a = contenu(seg, u); b = contenu(S[i + 1], 0.0)
        im = Image.new("RGB", (SW, SH)); x = int(SW * q)
        im.paste(a, (-x, 0)); im.paste(b, (SW - x, 0)); return im
    return contenu(seg, u)

# ---------------------------------------------------------------- téléphone, main, décor
B = 26                                                # bord du téléphone
def cadre_tel():
    w, h = SW + 2 * B, SH + 2 * B
    c = Image.new("RGBA", (w, h), (0, 0, 0, 0)); d = ImageDraw.Draw(c)
    d.rounded_rectangle((0, 0, w - 1, h - 1), 96, fill=(14, 16, 15))
    d.rounded_rectangle((3, 3, w - 4, h - 4), 94, outline=(60, 64, 62), width=3)
    return c
CADRE = cadre_tel()
MASQUE_ECRAN = Image.new("L", (SW, SH), 0); ImageDraw.Draw(MASQUE_ECRAN).rounded_rectangle((0, 0, SW - 1, SH - 1), 72, fill=255)

def main_dessin():
    """Main stylisée, vert sombre (comme la silhouette de la référence)."""
    w, h = SW + 2 * B, SH + 2 * B
    arr = Image.new("RGBA", (w + 700, h + 900), (0, 0, 0, 0)); ox, oy = 300, 200
    d = ImageDraw.Draw(arr); col = (6, 46, 28, 255)
    d.ellipse((ox - 160, oy + h * .55, ox + w + 120, oy + h + 700), fill=col)            # paume
    d.rounded_rectangle((ox - 120, oy + h * .62, ox + 110, oy + h + 600), 110, fill=col)    # base du pouce
    pouce = Image.new("RGBA", (190, 560), (0, 0, 0, 0)); ImageDraw.Draw(pouce).rounded_rectangle((0, 0, 189, 559), 95, fill=col)
    pouce = pouce.rotate(-18, expand=True, resample=Image.BICUBIC); arr.paste(pouce, (ox - 150, int(oy + h * .38)), pouce)
    d.rounded_rectangle((ox + w - 160, oy + h * .40, ox + w + 150, oy + h + 600), 120, fill=col)   # dos de la main
    av = arr.copy(); da = ImageDraw.Draw(av)                                               # doigts devant le bord droit
    for k in range(4):
        y = oy + h * (.42 + .13 * k); L = 260 - 18 * k
        da.rounded_rectangle((ox + w - 38, y, ox + w - 38 + L, y + 110), 55, fill=col)
    arriere = arr.filter(ImageFilter.GaussianBlur(3))
    doigts = Image.new("RGBA", av.size, (0, 0, 0, 0)); m = ImageChops.subtract(av.split()[3], arr.split()[3])
    doigts.paste(av, (0, 0), m)
    return arriere, doigts.filter(ImageFilter.GaussianBlur(2)), (ox, oy)
MAIN_AR, MAIN_AV, MAIN_O = main_dessin()

def telephone(t):
    """Téléphone complet (main + cadre + écran), taille réelle."""
    ar, av, (ox, oy) = MAIN_AR, MAIN_AV, MAIN_O
    tout = Image.new("RGBA", ar.size, (0, 0, 0, 0))
    sh = Image.new("RGBA", ar.size, (0, 0, 0, 0)); ImageDraw.Draw(sh).rounded_rectangle((ox + 20, oy + 40, ox + CADRE.width + 20, oy + CADRE.height + 40), 96, fill=(0, 0, 0, 120))
    tout.alpha_composite(sh.filter(ImageFilter.GaussianBlur(30)))
    tout.alpha_composite(ar)
    tout.alpha_composite(CADRE, (ox, oy))
    tout.paste(ecran_a(t), (ox + B, oy + B), MASQUE_ECRAN)
    ImageDraw.Draw(tout).rounded_rectangle((ox + B + SW / 2 - 110, oy + B + 14, ox + B + SW / 2 + 110, oy + B + 62), 24, fill=(5, 5, 5))  # encoche
    tout.alpha_composite(av)
    return tout, (ox + CADRE.width / 2, oy + CADRE.height / 2)

def fond(W, H):
    y, x = np.mgrid[0:H, 0:W]
    r = np.sqrt(((x - W * .25) / W) ** 2 + ((y - H * .2) / H) ** 2)
    k = np.clip(1 - r * 1.1, 0, 1)[..., None]
    a = np.array(VERT) * (1 - k * .0) + (np.array((70, 150, 104)) - np.array(VERT)) * k
    return Image.fromarray(a.astype("uint8"))

def zoom_tel(t):
    """Échelle du téléphone : petit au début, avance, petit à la fin (comme la référence)."""
    z0, z1 = 0.62, 1.0
    if t < 3.0: return z0 + (z1 - z0) * inout((t - 0.6) / 2.2)
    if t > TOTAL - 3.4: return z1 - (z1 - z0) * inout((t - (TOTAL - 3.4)) / 2.0)
    return z1 + 0.025 * math.sin(t * .35)

def titre_court(t):
    i = max(k for k, s in enumerate(S) if s[0] <= t)
    while i > 0 and S[i - 1][4] == S[i][4]: i -= 1
    return S[i][4], S[i][0]

def legende(t):
    i = max(k for k, s in enumerate(S) if s[0] <= t); return S[i][5], t - S[i][0], S[i][1]

def texte_alpha(im, txt, cx, cy, f, col, a, dy=0, ombre=False):
    if a <= 0 or not txt: return
    d0 = ImageDraw.Draw(im); w = int(d0.textlength(txt, font=f)) + 40; h = int(f.size * 1.6)
    c = Image.new("RGBA", (w, h), (0, 0, 0, 0)); dc = ImageDraw.Draw(c)
    if ombre: dc.text((w / 2 + 2, h / 2 + 4), txt, font=f, fill=(0, 0, 0, int(90 * a)), anchor="mm")
    dc.text((w / 2, h / 2), txt, font=f, fill=col + (int(255 * a),), anchor="mm")
    im.paste(c, (int(cx - w / 2), int(cy - h / 2 + dy)), c)

def espace(txt, n=4): return (" " * 0).join(ch + (" " if ch != " " else "  ") for ch in txt).strip() if False else txt

def image(t, W, H, FOND):
    im = FOND.copy()
    vert = H > W
    tel, (tcx, tcy) = telephone(t)
    z = zoom_tel(t) * (0.92 if vert else 0.62)
    tw, th = int(tel.width * z), int(tel.height * z)
    tel = tel.resize((tw, th), Image.BILINEAR)
    if vert: cx, cy = W / 2, H * .565 + (1 - zoom_tel(t)) * 200
    else: cx, cy = W * .7, H * .56 + (1 - zoom_tel(t)) * 120
    im.paste(tel, (int(cx - tcx * z), int(cy - tcy * z)), tel)
    # petit titre en haut (comme « UI/UX DESIGN »)
    tc, t0 = titre_court(t); a = ease((t - t0) / .4) if t0 > 0 else ease(t / .5)
    big = TOTAL - t < 3.0 or t < 2.6
    if vert:
        if big:
            p = ease((t - 0.2) / .5) if t < 2.6 else ease((t - (TOTAL - 3.0)) / .5)
            texte_alpha(im, "TRESSEUSES DU CAMEROUN", W / 2, 120, F(BOLD, 64), BLANC, p, ombre=True)
            texte_alpha(im, "COMMENT ÇA MARCHE", W / 2, 200, F(REG, 46), CREME, p)
        else:
            texte_alpha(im, tc, W / 2, 95, F(BOLD, 40), CREME, a)
            lg, u, dur = legende(t)
            p = ease(u / .35) * (1 - ease((u - (dur - .3)) / .3))
            L = lignes(ImageDraw.Draw(im), lg, F(BOLD, 54), 1000) if lg else []
            fz = 60 if len(L) == 1 else 50
            for k, l2 in enumerate(L):
                texte_alpha(im, l2, W / 2, 175 + k * 62 - (len(L) - 1) * 14, F(BOLD, fz), BLANC, p, dy=(1 - ease(u / .35)) * 20, ombre=True)
    else:
        X0 = W * .3
        if big:
            p = ease((t - 0.2) / .5) if t < 2.6 else ease((t - (TOTAL - 3.0)) / .5)
            texte_alpha(im, "TRESSEUSES", X0, 400, F(BOLD, 110), BLANC, p, ombre=True)
            texte_alpha(im, "DU CAMEROUN", X0, 520, F(BOLD, 110), OR, p, ombre=True)
            texte_alpha(im, "Comment ça marche", X0, 640, F(REG, 56), CREME, p)
        else:
            texte_alpha(im, tc, X0, 330, F(BOLD, 44), CREME, a)
            lg, u, dur = legende(t)
            p = ease(u / .35) * (1 - ease((u - (dur - .3)) / .3))
            d0 = ImageDraw.Draw(im); L = lignes(d0, lg, F(BOLD, 84), 900) if lg else []
            for k, l2 in enumerate(L):
                texte_alpha(im, l2, X0, 470 + k * 100, F(BOLD, 84), BLANC, p, dy=(1 - ease(u / .35)) * 20, ombre=True)
            texte_alpha(im, "tresseuses237.com", X0, 900, F(BOLD, 44), OR, 1 if lg else 0)
    if TOTAL - t < 2.4:                                    # fin : adresse + application
        p = ease((t - (TOTAL - 2.4)) / .5)
        if vert:
            pil = Image.new("RGBA", (W, 260), (0, 0, 0, 0)); d = ImageDraw.Draw(pil)
            d.rounded_rectangle((W / 2 - 380, 20, W / 2 + 380, 140), 60, fill=OR + (int(255 * p),))
            d.text((W / 2, 80), "tresseuses237.com", font=F(BOLD, 64), fill=ENCRE + (int(255 * p),), anchor="mm")
            d.text((W / 2, 200), "Gratuit · Installe l'application", font=F(BOLD, 44), fill=BLANC + (int(255 * p),), anchor="mm")
            im.paste(pil, (0, H - 330), pil)
        else:
            pil = Image.new("RGBA", (1000, 260), (0, 0, 0, 0)); d = ImageDraw.Draw(pil)
            d.rounded_rectangle((60, 20, 940, 140), 60, fill=OR + (int(255 * p),))
            d.text((500, 80), "tresseuses237.com", font=F(BOLD, 70), fill=ENCRE + (int(255 * p),), anchor="mm")
            d.text((500, 200), "Gratuit · Installe l'application", font=F(BOLD, 44), fill=BLANC + (int(255 * p),), anchor="mm")
            im.paste(pil, (int(X0 - 500), 760), pil)
    return im

# ---------------------------------------------------------------- son
def son(chemin):
    SR = 48000; x = np.zeros(int((TOTAL + 1) * SR))
    def pop(t, f0=700, f1=1300, d=.06, g=.12):
        n = int(d * SR); tt = np.arange(n) / SR; f = f0 + (f1 - f0) * tt / d
        s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 50) * g; i = int(t * SR); x[i:i + n] += s
    def swoosh(t, d=.4, g=.5):
        n = int(d * SR); bb = np.random.default_rng(int(t * 97)).standard_normal(n); out = np.zeros(n); y = 0
        for j in range(n): a = .02 + .3 * j / n; y += a * (bb[j] - y); out[j] = y
        i = int(max(0, t) * SR); x[i:i + n] += out * np.sin(np.pi * np.arange(n) / n) ** 2 * g
    def clic(t, g=.35):
        n = int(.03 * SR); tt = np.arange(n) / SR; s = np.random.default_rng(int(t * 13)).standard_normal(n) * np.exp(-tt * 260) * g
        s += np.sin(2 * np.pi * 2200 * tt) * np.exp(-tt * 180) * g * .6; i = int(t * SR); x[i:i + n] += s
    for k, (t0, dur, typ, data, *_r) in enumerate(S):
        if k: swoosh(t0 - GL)
        if typ == "ecran":
            e = E[data]; n = len(e["blocs"]); pas = min(0.11, 1.3 / max(1, n))
            for j in range(0, n, 3): pop(t0 + .15 + j * pas, 650 + 40 * (j % 5), 1250, g=.07)
            if e["tap"]: clic(t0 + dur - 0.95 + .1)
        if typ == "splash": pop(t0 + .1, 400, 900, d=.12, g=.2); pop(t0 + .45, 600, 1200, g=.12)
        if typ == "accueil_tel": pop(t0 + .4, 500, 1400, d=.12, g=.22); pop(t0 + .95, 1200, 1800, d=.08, g=.1)
        if typ == "chat": clic(t0 + 0.6); pop(t0 + 1.05, 900, 1600, d=.09, g=.2)
    x = np.clip(x, -1, 1)
    with wave.open(chemin, "w") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767 * .9).astype("<i2").tobytes())

def rendre(W, H, nom):
    FOND = fond(W, H); d = f"{TMP}/{nom}"; os.makedirs(d, exist_ok=True)
    N = int(TOTAL * FPS)
    for i in range(N): image(i / FPS, W, H, FOND).save(f"{d}/{i:05d}.jpg", quality=90)
    mus = "/home/user/github/tiktok-minute/audio/music.wav"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-framerate", str(FPS), "-i", f"{d}/%05d.jpg",
        "-stream_loop", "-1", "-i", mus, "-i", f"{TMP}/sfx.wav", "-filter_complex",
        f"[1:a]atrim=0:{TOTAL},afade=t=in:d=0.5,afade=t=out:st={TOTAL - 1.8}:d=1.8,volume=-6dB[m];"
        f"[2:a]aformat=channel_layouts=stereo,volume=-3dB[s];[m][s]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.89,loudnorm=I=-14:TP=-1.5[a]",
        "-map", "0:v", "-map", "[a]", "-t", f"{TOTAL}", "-c:v", "libx264", "-crf", "19", "-preset", "medium", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", f"{OUT}/{nom}.mp4"], check=True)

if __name__ == "__main__":
    print("durée", round(TOTAL, 1), "s")
    formats = {"v": (1080, 1920, "comment-ca-marche-vertical"), "h": (1920, 1080, "comment-ca-marche-16x9")}
    choix = ["v", "h"] if MODE == "both" else [MODE]
    if APERCU is not None:
        for m in choix:
            W, H, nom = formats[m]; FOND = fond(W, H)
            for t in APERCU: image(t, W, H, FOND).save(f"{TMP}/apercu_{m}_{t:05.2f}.png")
        sys.exit()
    son(f"{TMP}/sfx.wav")
    for m in choix: rendre(*formats[m])
    print("ok")
