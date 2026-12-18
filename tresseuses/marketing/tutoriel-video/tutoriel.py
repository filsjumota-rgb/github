# Vidéo verticale « S'inscrire en 2 minutes » (TikTok / Reels / statut WhatsApp / Facebook)
# à partir des 9 images du guide d'inscription : chaque étape défile jusqu'au cadre rouge.
import os, subprocess, wave
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ICI = os.path.dirname(os.path.abspath(__file__)); MK = os.path.dirname(ICI)
TMP = f"{ICI}/tmp"; os.makedirs(f"{TMP}/f", exist_ok=True); os.makedirs(f"{ICI}/livrable", exist_ok=True)
EN = os.environ.get("TUTO_LANG") == "en"   # TUTO_LANG=en : version anglaise
GUIDE = f"{MK}/guide-inscription" + ("/en" if EN else "")
TX = lambda fr, en: en if EN else fr
W, H, FPS = 1080, 1920, 30
VERT, OR, ENCRE, CREME, BLANC = (15, 90, 58), (232, 163, 23), (24, 35, 28), (252, 239, 208), (255, 255, 255)
FD = "/mnt/skills/examples/canvas-design/canvas-fonts/BricolageGrotesque-Bold.ttf"
F = lambda s: ImageFont.truetype(FD, s)

INTRO, ETAPE, GLISSE, OUTRO = 2.8, 3.0, 0.35, 3.2
N_GUIDE = 9
N_ET = N_GUIDE + 1          # + une étape bonus : les statistiques
FIN = INTRO + N_ET * ETAPE + OUTRO

def ease(x): x = max(0.0, min(1.0, x)); return 1 - (1 - x) ** 3
def douce(x): x = max(0.0, min(1.0, x)); return x * x * (3 - 2 * x)
def back(x):
    x = max(0.0, min(1.0, x)); c = 1.7; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2

# Analyse des images : hauteur du bandeau (jusqu'à la ligne dorée) et position du cadre rouge
ETAPES = []
for i in range(1, N_GUIDE + 1):
    im = Image.open(f"{GUIDE}/inscription-{i}.jpg").convert("RGB")
    a = np.asarray(im).astype(int); r, g, b = a[..., 0], a[..., 1], a[..., 2]
    gold = ((abs(r - 232) < 30) & (abs(g - 163) < 35) & (b < 80)).mean(1)
    hy = next(y for y in range(50, len(gold)) if gold[y] > .9)
    while hy < len(gold) and gold[hy] > .9: hy += 1          # bas de la ligne dorée
    red = (r > 190) & (g < 70) & (b < 70); red[:hy + 10] = False
    ys = np.where(red.sum(1) > 3)[0]
    haut, bas = (ys.min() - hy, ys.max() - hy) if len(ys) else (0, 0)
    tete = im.crop((0, 0, W, hy)); corps = im.crop((0, hy, W, im.height))
    vue = H - hy
    y = max((haut + bas) / 2 - vue * 0.45, bas + 80 - vue)   # cadre rouge bien visible en entier
    y = min(y, haut - 40)
    fin_def = max(0, min(corps.height - vue, y))
    if corps.height < vue:  # image courte : on la complète avec le fond du site
        c2 = Image.new("RGB", (W, vue), tuple(a[-5, 5])); c2.paste(corps, (0, 0)); corps = c2; fin_def = 0
    ETAPES.append((tete, corps, hy, fin_def))

# Étape bonus : l'encadré « Vos statistiques » de l'image 9, avec un bandeau maison
def bandeau_bonus():
    FB = "/mnt/skills/examples/canvas-design/canvas-fonts/BricolageGrotesque-Bold.ttf"
    FR = "/mnt/skills/examples/canvas-design/canvas-fonts/BricolageGrotesque-Regular.ttf"
    hb = 400; im = Image.new("RGB", (W, hb), VERT); d = ImageDraw.Draw(im)
    d.ellipse((40, 55, 150, 165), fill=OR); d.text((95, 112), "+", font=ImageFont.truetype(FB, 80), fill=ENCRE, anchor="mm")
    def lignes(txt, f, larg):
        mots, out, cur = txt.split(), [], ""
        for m in mots:
            t2 = (cur + " " + m).strip()
            if d.textlength(t2, font=f) > larg and cur: out.append(cur); cur = m
            else: cur = t2
        return out + [cur]
    ft, fs = ImageFont.truetype(FB, 54), ImageFont.truetype(FR, 38); y = 62
    for l in lignes(TX("Bonus : active les notifications", "Bonus: turn on notifications"), ft, 850): d.text((185, y), l, font=ft, fill=BLANC); y += 66
    y += 14
    for l in lignes(TX("Dans « Je suis tresseuse », appuie sur « Activer les notifications » puis « Autoriser » : tu es prévenue dès qu'une cliente regarde ton profil ou touche WhatsApp.", "In “I'm a braider”, tap “Turn on notifications”, then “Allow”: you get an alert as soon as a client views your profile or taps WhatsApp."), fs, 860):
        d.text((185, y), l, font=fs, fill=CREME); y += 50
    hb = y + 40; im = im.crop((0, 0, W, hb)); d = ImageDraw.Draw(im)
    d.rectangle((0, hb - 12, W, hb), fill=OR)
    return im
_tete = bandeau_bonus(); _hb = _tete.height
_bx = Image.open(f"{GUIDE}/bonus-notifications.png").convert("RGB")
_bx = _bx.resize((W, round(_bx.height * W / _bx.width)), Image.LANCZOS)   # encadré déjà entouré de rouge
_fond = tuple(np.asarray(_bx)[3, 3])
_corps = Image.new("RGB", (W, H - _hb), _fond)
_corps.paste(_bx, (0, max(40, (H - _hb - _bx.height) // 3)))
ETAPES.append((_tete, _corps, _hb, 0))

def fond():
    im = Image.new("RGB", (W, H), VERT); d = ImageDraw.Draw(im)
    for y0 in (0, H - 26):
        d.rectangle((0, y0, W, y0 + 26), fill=OR)
        for x in range(0, W + 40, 40):
            d.polygon([(x, y0 + (26 if y0 == 0 else 0)), (x + 20, y0 + (8 if y0 == 0 else 18)), (x + 40, y0 + (26 if y0 == 0 else 0))], fill=VERT)
    return im
FOND = fond()

def texte_centre(im, txt, cy, taille, col, s=1.0, a=1.0, contour=0):
    if a <= 0 or s <= 0.01: return
    f = F(max(8, int(taille * s)))
    calque = Image.new("RGBA", (W, int(taille * 2.2)), (0, 0, 0, 0)); d = ImageDraw.Draw(calque)
    d.text((W / 2, calque.height / 2), txt, font=f, fill=col + (int(255 * a),), anchor="mm",
           stroke_width=contour, stroke_fill=ENCRE + (int(255 * a),))
    im.paste(calque, (0, int(cy - calque.height / 2)), calque)

def pastille(im, txt, cy, taille, bg, fg, s=1.0):
    if s <= 0.02: return
    f = F(int(taille * s)); d = ImageDraw.Draw(im)
    w = d.textlength(txt, font=f) + taille * 1.1 * s; h = taille * 1.7 * s
    d.rounded_rectangle((W / 2 - w / 2, cy - h / 2, W / 2 + w / 2, cy + h / 2), h / 2, fill=bg)
    d.text((W / 2, cy + taille * .03 * s), txt, font=f, fill=fg, anchor="mm")

def intro(t):
    im = FOND.copy()
    texte_centre(im, TX("Tresseuse ?", "Braider?"), 640, 130, OR, back(t / .45), 1, contour=6)
    texte_centre(im, TX("Inscris-toi sur le site", "Sign up on the site"), 830, 70, BLANC, 1, ease((t - .45) / .35))
    texte_centre(im, TX("en 2 minutes", "in 2 minutes"), 960, 110, BLANC, back((t - .75) / .45), 1, contour=4)
    pastille(im, TX("C'est gratuit", "It's free"), 1170, 58, CREME, VERT, back((t - 1.3) / .4))
    texte_centre(im, TX("Suis les 9 étapes", "Follow the 9 steps"), 1420, 50, CREME, 1, ease((t - 1.8) / .4))
    return im

def etape(k, u):
    """Étape k (0..8), u = temps écoulé dans l'étape."""
    tete, corps, hy, fin_def = ETAPES[k]
    p = douce((u - 0.55) / 1.5)                     # pause, défilement, puis arrêt sur le cadre rouge
    y = int(fin_def * p)
    im = Image.new("RGB", (W, H)); im.paste(corps.crop((0, y, W, y + H - hy)), (0, hy)); im.paste(tete, (0, 0))
    return im

fin_img = Image.open(f"{MK}/video-presentation/work/overlays/fin.png").convert("RGB")
if EN:   # écran de fin en anglais : on remplace les deux lignes du bas
    _d = ImageDraw.Draw(fin_img); _d.rectangle((0, 1280, W, 1470), fill=VERT)
    _fr = ImageFont.truetype(FD.replace("Bold", "Regular"), 52)
    for _t, _y in [("Free sign-up", 1300), ("More visibility, more clients", 1375)]:
        _d.text(((W - _d.textlength(_t, font=_fr)) / 2, _y), _t, font=_fr, fill=CREME)

def image(t):
    if t < INTRO: return intro(t)
    k = int((t - INTRO) // ETAPE)
    if k >= N_ET:
        v = t - INTRO - N_ET * ETAPE
        a = etape(N_ET - 1, ETAPE); b = fin_img
        if v < GLISSE:
            e = ease(v / GLISSE); x = int(W * e)
            im = Image.new("RGB", (W, H)); im.paste(a, (-x, 0)); im.paste(b, (W - x, 0)); return im
        return b.copy()
    u = t - INTRO - k * ETAPE
    cur = etape(k, u)
    if u < GLISSE:
        prev = intro(INTRO) if k == 0 else etape(k - 1, ETAPE)
        e = ease(u / GLISSE); x = int(W * e)
        im = Image.new("RGB", (W, H)); im.paste(prev, (-x, 0)); im.paste(cur, (W - x, 0)); return im
    return cur

N = int(FIN * FPS)
for i in range(N):
    image(i / FPS).save(f"{TMP}/f/{i:04d}.png", compress_level=1)

# Bruitages : « swoosh » à chaque changement d'étape, « pop » sur les textes de l'intro
SR = 48000; son = np.zeros(int((FIN + 1) * SR))
def pop(t, f0=520, f1=1100, d=.08, g=.22):
    n = int(d * SR); x = np.arange(n) / SR; f = f0 + (f1 - f0) * x / d
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-x * 40) * g; i = int(t * SR); son[i:i + n] += s
def swoosh(t, d=.35, g=.18):
    n = int(d * SR); bb = np.random.default_rng(int(t * 99)).standard_normal(n); out = np.zeros(n); y = 0
    for j in range(n): a = .02 + .25 * j / n; y += a * (bb[j] - y); out[j] = y
    i = int(max(0, t) * SR); son[i:i + n] += out * np.sin(np.pi * np.arange(n) / n) ** 2 * g * 3
pop(.05, 600, 1200, g=.3); pop(.8, 650, 1300); pop(1.35, 700, 1400)
for k in range(N_ET + 1): swoosh(INTRO + k * ETAPE - .1)
son = np.clip(son, -1, 1)
with wave.open(f"{TMP}/sfx.wav", "w") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((son * 32767 * .9).astype("<i2").tobytes())

mus = "/home/user/github/tiktok-minute/audio/music.wav"
subprocess.run(["ffmpeg", "-v", "error", "-y", "-framerate", str(FPS), "-i", f"{TMP}/f/%04d.png", "-i", mus, "-i", f"{TMP}/sfx.wav",
    "-filter_complex", f"[1:a]atrim=0:{FIN},afade=t=in:d=0.2,afade=t=out:st={FIN - 1.2}:d=1.2,volume=-4dB[m];"
    f"[2:a]aformat=channel_layouts=stereo,volume=-6dB[s];[m][s]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.89,loudnorm=I=-14:TP=-1.5[a]",
    "-map", "0:v", "-map", "[a]", "-t", f"{FIN}", "-c:v", "libx264", "-crf", "19", "-preset", "medium", "-pix_fmt", "yuv420p",
    "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", f"{ICI}/livrable/tutoriel-inscription" + ("-anglais" if EN else "") + ".mp4"], check=True)
print("ok", N, "images", FIN, "s")
