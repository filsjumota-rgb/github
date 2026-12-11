# Montage « Produit digi » — Jumota Agency.
# Calque du haut (cartes animées + sous-titres mot par mot) généré image par image en Python,
# posé par ffmpeg sur la vidéo de Raphaël. Voix nettoyée, effets sonores synthétisés, vitesse x1,2.
import math, subprocess, wave, struct, random
import numpy as np
from PIL import Image, ImageDraw, ImageFont

FPS = 30
W, H = 1080, 1920
SRC = "in/produit-digi.mov"
DUREE = 51.2
SPLIT = 4.25          # passage au format « cartes en haut, vous en bas »
CROP_Y = 500          # recadrage de la moitié basse

# Segments de parole (détection des silences) -> phrases du script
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

# Cartes du haut : (début, fichier, animation)
CARTES = [
    (4.25, "e1", "slide"), (9.83, "e2a", "slide"), (14.13, "e2b", "list"), (15.84, "e2c", "fade"),
    (21.05, "e3a", "slide"), (27.41, "e3b", "slide"), (30.92, "e3c", "slide"),
    (34.76, "e4", "slide"), (40.28, "e5", "slide"), (45.43, "fin", "slide"),
]
IMGS = {n: Image.open(f"cartes/{n}.png").convert("RGBA") for _, n, _ in CARTES}
BADGE = Image.open("cartes/badge.png").convert("RGBA")
CREME = (244, 239, 231, 255)
ORANGE = (217, 119, 87, 255)

FCAP = ImageFont.truetype("fonts/display.ttf", 76)


def ease(x):
    x = max(0.0, min(1.0, x))
    return 1 - (1 - x) ** 3


def back(x):
    x = max(0.0, min(1.0, x))
    c = 1.70158
    return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2


# ---- mots minutés (répartis dans chaque segment selon leur longueur) ----
MOTS = []  # (debut, fin, mot, id_segment)
for si, (a, b, txt) in enumerate(SEGS):
    mots = txt.split()
    poids = [len(m) + 2 for m in mots]
    tot = sum(poids)
    t = a
    for m, p in zip(mots, poids):
        d = (b - a) * p / tot
        MOTS.append((t, t + d, m, si))
        t += d

# groupes de 2-3 mots courts (max ~16 caractères), sans traverser un segment
GROUPES = []
cur = []
for i, w in enumerate(MOTS):
    if cur and (w[3] != MOTS[cur[0]][3] or sum(len(MOTS[k][2]) for k in cur) + len(w[2]) > 16 or len(cur) == 3):
        GROUPES.append(cur)
        cur = []
    cur.append(i)
    if w[2][-1] in ".,:" and len(cur) >= 1:
        GROUPES.append(cur)
        cur = []
if cur:
    GROUPES.append(cur)


def nettoie(m):
    return m.upper().rstrip(",.:")


CACHE = {}


def rendu_groupe(gi, actif):
    cle = (gi, actif)
    if cle in CACHE:
        return CACHE[cle]
    ids = GROUPES[gi]
    mots = [nettoie(MOTS[k][2]) for k in ids]
    mots = [m for m in mots if m]
    tmp = ImageDraw.Draw(Image.new("RGBA", (10, 10)))
    esp = tmp.textlength(" ", font=FCAP)
    larg = [tmp.textlength(m, font=FCAP) for m in mots]
    tw = sum(larg) + esp * (len(mots) - 1)
    im = Image.new("RGBA", (W, 140), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    x = (W - tw) / 2
    for j, (m, lw) in enumerate(zip(mots, larg)):
        k = ids[j] if j < len(ids) else ids[-1]
        coul = ORANGE if k == actif else (255, 255, 255, 255)
        d.text((x, 20), m, font=FCAP, fill=coul, stroke_width=9, stroke_fill=(20, 18, 16, 255))
        x += lw + esp
    CACHE[cle] = im
    return im


def sous_titre(t):
    for gi, ids in enumerate(GROUPES):
        a = MOTS[ids[0]][0]
        b = MOTS[ids[-1]][1]
        if a - 0.05 <= t < b + 0.25:
            actif = ids[-1]
            for k in ids:
                if MOTS[k][0] <= t:
                    actif = k
            return rendu_groupe(gi, actif), t - a
    return None, 0


def carte_a(t):
    idx = None
    for i, (a, n, an) in enumerate(CARTES):
        if t >= a:
            idx = i
    return idx


def calque(t):
    L = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    if t < SPLIT:
        # badge d'intro qui tombe du haut
        p = back((t - 0.15) / 0.5)
        y = int(-200 + p * 300)
        L.alpha_composite(BADGE, (0, y))
    else:
        haut = Image.new("RGBA", (W, 960), CREME)
        i = carte_a(t)
        a, n, an = CARTES[i]
        dt = t - a
        img = IMGS[n]
        if an == "slide" and i > 0 and dt < 0.4:
            p = ease(dt / 0.4)
            prev = IMGS[CARTES[i - 1][1]]
            haut.alpha_composite(prev, (int(-W * p), 0))
            haut.alpha_composite(img, (int(W * (1 - p)), 0))
        elif an == "slide" and i == 0 and dt < 0.4:
            p = ease(dt / 0.4)
            haut.alpha_composite(img, (0, int(-960 * (1 - p))))
        elif an == "list":
            # la réponse de Claude apparaît ligne par ligne
            haut.alpha_composite(IMGS[CARTES[i - 1][1]])
            p = ease(dt / 1.4)
            yc = int(450 + p * 450)
            haut.paste(img.crop((0, 0, W, yc)), (0, 0))
        elif an == "fade" and dt < 0.3:
            haut.alpha_composite(IMGS[CARTES[i - 1][1]])
            m = img.copy()
            m.putalpha(m.getchannel("A").point(lambda v: int(v * dt / 0.3)))
            haut.alpha_composite(m)
        else:
            haut.alpha_composite(img)
        # entrée du split : le haut descend
        if t - SPLIT < 0.35:
            p = ease((t - SPLIT) / 0.35)
            L.alpha_composite(haut.crop((0, int(960 * (1 - p)), W, 960)), (0, 0))
        else:
            L.alpha_composite(haut, (0, 0))
    st, age = sous_titre(t)
    if st is not None:
        y = 890 if t >= SPLIT else 1380
        s = 0.86 + 0.14 * back(age / 0.18)
        if s != 1:
            st2 = st.resize((int(W * s), int(140 * s)))
            L.alpha_composite(st2, ((W - st2.width) // 2, y + (140 - st2.height) // 2))
        else:
            L.alpha_composite(st, (0, y))
    return L


# ---------------- effets sonores (synthèse) ----------------
SR = 48000


def env(n, att=0.003, dec=0.1):
    t = np.arange(n) / SR
    return np.minimum(1, t / att) * np.exp(-t / dec)


def whoosh(d=0.45):
    n = int(SR * d)
    bruit = np.random.default_rng(1).standard_normal(n)
    t = np.arange(n) / SR
    # bruit filtré qui monte puis descend
    out = np.zeros(n)
    y = 0
    for i in range(n):
        a = 0.02 + 0.25 * math.sin(math.pi * t[i] / d)
        y += a * (bruit[i] - y)
        out[i] = y
    return out * np.sin(np.pi * t / d) ** 2 * 1.6


def pop(f=900, d=0.09):
    n = int(SR * d)
    t = np.arange(n) / SR
    fr = f * (1 + 1.5 * np.exp(-t / 0.01))
    return np.sin(2 * np.pi * np.cumsum(fr) / SR) * env(n, 0.001, 0.025) * 0.5


def clic(seed):
    n = int(SR * 0.03)
    r = np.random.default_rng(seed).standard_normal(n)
    return r * env(n, 0.0005, 0.004) * 0.35


def coche_son():
    return np.concatenate([pop(1200, 0.06), pop(1600, 0.08)]) * 0.8


def ding():
    n = int(SR * 0.6)
    t = np.arange(n) / SR
    return (np.sin(2 * np.pi * 1320 * t) + 0.5 * np.sin(2 * np.pi * 1980 * t)) * env(n, 0.002, 0.18) * 0.28


SONS = []  # (temps, signal)
SONS.append((0.15, whoosh(0.4) * 0.6))
SONS.append((0.55, pop(700)))
SONS.append((SPLIT - 0.05, whoosh(0.5)))
for a, n, an in CARTES[1:]:
    if an == "slide":
        SONS.append((a - 0.05, whoosh(0.42) * 0.8))
SONS.append((9.83 + 0.45, pop(800)))
for k in range(26):  # frappe au clavier pendant la demande
    SONS.append((10.4 + k * 0.085 + random.Random(k).uniform(-0.02, 0.02), clic(k)))
SONS.append((12.85, pop(1000) * 0.9))
for k in range(6):   # lignes de la réponse
    SONS.append((14.13 + k * 0.23, pop(1100 + k * 60, 0.06) * 0.5))
for k, ok in enumerate([1, 1, 0, 1, 0]):  # coches
    SONS.append((16.0 + k * 0.4, coche_son() if ok else pop(300, 0.12)))
SONS.append((34.76 + 0.5, pop(900)))
for k in range(3):
    SONS.append((40.4 + k * 1.6, pop(850 + k * 150)))
SONS.append((45.9, ding()))


def ecrit_sfx(path):
    total = np.zeros(int(SR * (DUREE + 1)))
    for t, s in SONS:
        i = int(t * SR)
        total[i:i + len(s)] += s[: len(total) - i]
    total = np.clip(total * 0.55, -1, 1)
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((total * 32767).astype("<i2").tobytes())


if __name__ == "__main__":
    import sys
    ecrit_sfx("audio/sfx.wav")
    # 1) calque animé (rgba brut -> qtrle avec alpha)
    if "--sans-calque" not in sys.argv:
        p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgba",
                              "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-c:v", "qtrle", "audio/calque.mov"],
                             stdin=subprocess.PIPE)
        n = int(DUREE * FPS)
        for f in range(n):
            p.stdin.write(calque(f / FPS).tobytes())
            if f % 150 == 0:
                print("image", f, "/", n, flush=True)
        p.stdin.close()
        p.wait()
    print("calque ok")
