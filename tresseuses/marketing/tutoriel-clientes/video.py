# Vidéo verticale « Trouver sa tresseuse en 6 étapes » (clientes) : vraies captures du site en mode
# démonstration (profil « Exemple – Aïcha Tresses »), chaque étape défile jusqu'au cadre rouge.
# Captures : node capt.cjs (site servi en local sur le port 8766).
import os, subprocess, wave
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ICI = os.path.dirname(os.path.abspath(__file__))
TMP = f"{ICI}/tmp"; os.makedirs(f"{TMP}/f", exist_ok=True); os.makedirs(f"{ICI}/livrable", exist_ok=True)
W, H, FPS = 1080, 1920, 30
VERT, OR, ENCRE, CREME, BLANC, ROUGE = (15, 90, 58), (232, 163, 23), (24, 35, 28), (252, 239, 208), (255, 255, 255), (220, 30, 40)
FB = "/mnt/skills/examples/canvas-design/canvas-fonts/BricolageGrotesque-Bold.ttf"
FR = "/mnt/skills/examples/canvas-design/canvas-fonts/BricolageGrotesque-Regular.ttf"
F = lambda s: ImageFont.truetype(FB, s)
K = 1080 / 390                     # pixels par px CSS des captures

INTRO, ETAPE, GLISSE, OUTRO = 3.4, 4.6, 0.35, 4.0

def ease(x): x = max(0.0, min(1.0, x)); return 1 - (1 - x) ** 3
def douce(x): x = max(0.0, min(1.0, x)); return x * x * (3 - 2 * x)
def back(x): x = max(0.0, min(1.0, x)); c = 1.7; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2

def lignes(d, txt, f, larg):
    out, cur = [], ""
    for m in txt.split():
        t2 = (cur + " " + m).strip()
        if d.textlength(t2, font=f) > larg and cur: out.append(cur); cur = m
        else: cur = t2
    return out + [cur]

def bandeau(n, titre, sous):
    im = Image.new("RGB", (W, 600), VERT); d = ImageDraw.Draw(im)
    d.ellipse((40, 55, 150, 165), fill=OR); d.text((95, 112), str(n), font=F(72), fill=ENCRE, anchor="mm")
    ft, fs = F(58), ImageFont.truetype(FR, 40); y = 58
    for l in lignes(d, titre, ft, 850): d.text((185, y), l, font=ft, fill=BLANC); y += 70
    y += 12
    for l in lignes(d, sous, fs, 860): d.text((185, y), l, font=fs, fill=CREME); y += 52
    hb = y + 40; im = im.crop((0, 0, W, hb)); d = ImageDraw.Draw(im); d.rectangle((0, hb - 12, W, hb), fill=OR)
    return im

# (capture, cadre en px CSS (x0, y0, x1, y1), numéro, titre, sous-titre)
DEF = [
    ("1-accueil", (10, 596, 380, 750), 1, "Choisissez votre ville", "et le style de coiffure que vous voulez."),
    ("2-liste", (10, 993, 380, 1528), 2, "Touchez une tresseuse", "Ses photos, ses styles, son quartier et ses avis."),
    ("3-profil", (14, 702, 376, 848), 3, "Comparez les styles et les prix", "Les prix sont donnés par la tresseuse elle-même."),
    ("5-avis", (10, 1105, 380, 1266), 4, "Lisez les avis des clientes", "Elles disent si c'est propre, pas serré, et si la tresseuse est à l'heure."),
    ("4-whatsapp", (26, 532, 222, 588), 5, "Touchez « Écrire sur WhatsApp »", "Le message est déjà écrit : il ne reste qu'à l'envoyer pour réserver."),
    ("5-avis", (10, 1272, 380, 1646), 6, "Après la coiffure, laissez un avis", "Quelques étoiles et votre prénom : ça aide les autres clientes."),
]
ETAPES = []
for nom, (x0, y0, x1, y1), n, titre, sous in DEF:
    corps = Image.open(f"{ICI}/captures/{nom}.png").convert("RGB")
    d = ImageDraw.Draw(corps)
    d.rounded_rectangle((x0 * K, y0 * K, x1 * K, y1 * K), 34, outline=ROUGE, width=12)
    tete = bandeau(n, titre, sous); hy = tete.height; vue = H - hy
    haut, bas = y0 * K, y1 * K
    y = max((haut + bas) / 2 - vue * 0.45, bas + 80 - vue); y = min(y, haut - 60)
    fin_def = int(max(0, min(corps.height - vue, y)))
    ETAPES.append((tete, corps, hy, fin_def))
N_ET = len(ETAPES)
FIN = INTRO + N_ET * ETAPE + OUTRO

def fond():
    im = Image.new("RGB", (W, H), VERT); d = ImageDraw.Draw(im)
    for y0 in (0, H - 26):
        d.rectangle((0, y0, W, y0 + 26), fill=OR)
        for x in range(0, W + 40, 40):
            d.polygon([(x, y0 + (26 if y0 == 0 else 0)), (x + 20, y0 + (8 if y0 == 0 else 18)), (x + 40, y0 + (26 if y0 == 0 else 0))], fill=VERT)
    return im
FOND = fond()

# neige en cristaux (comme sur le site), fonction pure du temps
R = np.random.default_rng(237)
FLOC = [dict(x=R.uniform(0, W), y0=R.uniform(0, H), r=R.uniform(10, 24), v=R.uniform(60, 140), sw=R.uniform(15, 40), ph=R.uniform(0, 6.3), rot=R.uniform(0, 6.3), rv=R.uniform(-.4, .4)) for _ in range(30)]
def neige(im, t):
    d = ImageDraw.Draw(im)
    for f in FLOC:
        y = (f["y0"] + f["v"] * t) % (H + 80) - 40; x = f["x"] + np.sin(t * .9 + f["ph"]) * f["sw"]; a0 = f["rot"] + f["rv"] * t; r = f["r"]
        for i in range(6):
            a = a0 + i * np.pi / 3; c, s = np.cos(a), np.sin(a)
            d.line((x, y, x + c * r, y + s * r), fill=BLANC, width=3)
            for fr in (.5, .75):
                bx, by, b = x + c * r * fr, y + s * r * fr, r * .3 * (1.1 - fr)
                for da in (.8, -.8): d.line((bx, by, bx + np.cos(a + da) * b, by + np.sin(a + da) * b), fill=BLANC, width=2)

def texte_centre(im, txt, cy, taille, col, s=1.0, a=1.0, contour=0):
    if a <= 0 or s <= 0.01: return
    f = F(max(8, int(taille * s)))
    calque = Image.new("RGBA", (W, int(taille * 2.2)), (0, 0, 0, 0)); d = ImageDraw.Draw(calque)
    d.text((W / 2, calque.height / 2), txt, font=f, fill=col + (int(255 * a),), anchor="mm", stroke_width=contour, stroke_fill=ENCRE + (int(255 * a),))
    im.paste(calque, (0, int(cy - calque.height / 2)), calque)

def pastille(im, txt, cy, taille, bg, fg, s=1.0):
    if s <= 0.02: return
    f = F(int(taille * s)); d = ImageDraw.Draw(im)
    w = d.textlength(txt, font=f) + taille * 1.1 * s; h = taille * 1.7 * s
    d.rounded_rectangle((W / 2 - w / 2, cy - h / 2, W / 2 + w / 2, cy + h / 2), h / 2, fill=bg)
    d.text((W / 2, cy + taille * .03 * s), txt, font=f, fill=fg, anchor="mm")

def intro(t):
    im = FOND.copy(); neige(im, t)
    texte_centre(im, "Besoin d'une", 600, 96, BLANC, back(t / .4), 1)
    texte_centre(im, "tresseuse ?", 740, 140, OR, back((t - .25) / .45), 1, contour=6)
    texte_centre(im, "Trouvez-la en", 930, 70, BLANC, 1, ease((t - .7) / .35))
    texte_centre(im, "6 étapes", 1060, 120, BLANC, back((t - 1.0) / .45), 1, contour=4)
    pastille(im, "Gratuit, sans compte", 1280, 56, CREME, VERT, back((t - 1.5) / .4))
    return im

LOGO = Image.open(f"{ICI}/captures/logo.png").convert("RGBA").resize((260, 260), Image.LANCZOS)
def fin(t):
    im = FOND.copy(); neige(im, t); d = ImageDraw.Draw(im)
    s = back(t / .45)
    if s > .02:
        r = int(150 * s); d.ellipse((W / 2 - r, 560 - r, W / 2 + r, 560 + r), fill=OR)
        lg = LOGO.resize((max(1, int(260 * s)),) * 2); im.paste(lg, (int(W / 2 - lg.width / 2), int(560 - lg.height / 2)), lg)
    texte_centre(im, "Tresseuses du Cameroun", 800, 66, BLANC, 1, ease((t - .3) / .35))
    pastille(im, "tresseuses237.com", 960, 84, OR, ENCRE, back((t - .5) / .45))
    texte_centre(im, "Gratuit pour les clientes", 1130, 54, CREME, 1, ease((t - 1.0) / .4))
    texte_centre(im, "Photos · Prix · WhatsApp", 1210, 48, CREME, 1, ease((t - 1.2) / .4))
    return im

def etape(k, u):
    tete, corps, hy, fin_def = ETAPES[k]
    y = int(fin_def * douce((u - 0.6) / 1.9))
    im = Image.new("RGB", (W, H), (245, 243, 236)); im.paste(corps.crop((0, y, W, y + H - hy)), (0, hy)); im.paste(tete, (0, 0))
    return im

def glisse(a, b, v):
    x = int(W * ease(v / GLISSE)); im = Image.new("RGB", (W, H)); im.paste(a, (-x, 0)); im.paste(b, (W - x, 0)); return im

def image(t):
    if t < INTRO: return intro(t)
    k = int((t - INTRO) // ETAPE)
    if k >= N_ET:
        v = t - INTRO - N_ET * ETAPE
        return glisse(etape(N_ET - 1, ETAPE), fin(v), v) if v < GLISSE else fin(v)
    u = t - INTRO - k * ETAPE
    cur = etape(k, u)
    if u < GLISSE: return glisse(intro(INTRO) if k == 0 else etape(k - 1, ETAPE), cur, u)
    return cur

if __name__ == "__main__":
    import sys
    if len(sys.argv) > 1:          # aperçu : python3 video.py 1.0 5.0 ...
        for s in sys.argv[1:]: image(float(s)).save(f"{TMP}/apercu_{s}.png")
        raise SystemExit
    N = int(FIN * FPS)
    for i in range(N): image(i / FPS).save(f"{TMP}/f/{i:04d}.png", compress_level=1)
    SR = 48000; son = np.zeros(int((FIN + 1) * SR))
    def pop(t, f0=520, f1=1100, d=.08, g=.22):
        n = int(d * SR); x = np.arange(n) / SR; f = f0 + (f1 - f0) * x / d
        s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-x * 40) * g; i = int(t * SR); son[i:i + n] += s
    def swoosh(t, d=.35, g=.18):
        n = int(d * SR); bb = np.random.default_rng(int(t * 99)).standard_normal(n); out = np.zeros(n); y = 0
        for j in range(n): a = .02 + .25 * j / n; y += a * (bb[j] - y); out[j] = y
        i = int(max(0, t) * SR); son[i:i + n] += out * np.sin(np.pi * np.arange(n) / n) ** 2 * g * 3
    pop(.05, 600, 1200, g=.3); pop(.3, 650, 1300); pop(1.0, 700, 1400); pop(1.5, 750, 1500)
    for k in range(N_ET + 1): swoosh(INTRO + k * ETAPE - .1)
    son = np.clip(son, -1, 1)
    with wave.open(f"{TMP}/sfx.wav", "w") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((son * 32767 * .9).astype("<i2").tobytes())
    mus = "/home/user/github/tiktok-minute/audio/music.wav"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-framerate", str(FPS), "-i", f"{TMP}/f/%04d.png", "-i", mus, "-i", f"{TMP}/sfx.wav",
        "-filter_complex", f"[1:a]atrim=0:{FIN},afade=t=in:d=0.2,afade=t=out:st={FIN - 1.2}:d=1.2,volume=-4dB[m];"
        f"[2:a]aformat=channel_layouts=stereo,volume=-6dB[s];[m][s]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.89,loudnorm=I=-14:TP=-1.5[a]",
        "-map", "0:v", "-map", "[a]", "-t", f"{FIN}", "-c:v", "libx264", "-crf", "19", "-preset", "medium", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", f"{ICI}/livrable/tutoriel-clientes.mp4"], check=True)
    print("ok", N, "images", FIN, "s")
