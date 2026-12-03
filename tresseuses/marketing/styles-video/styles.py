# Vidéo verticale « 24 styles de tresses » (TikTok / Reels / statut WhatsApp), texte animé aux couleurs du site.
import math, os, subprocess, wave
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ICI = os.path.dirname(os.path.abspath(__file__)); MK = os.path.dirname(ICI)
TMP = f"{ICI}/tmp"; os.makedirs(f"{TMP}/f", exist_ok=True); os.makedirs(f"{ICI}/livrable", exist_ok=True)
W, H, FPS = 1080, 1920, 30
VERT, OR, ENCRE, CREME, BLANC = (15, 90, 58), (232, 163, 23), (24, 35, 28), (252, 239, 208), (255, 255, 255)
FD = "/mnt/skills/examples/canvas-design/canvas-fonts/BricolageGrotesque-Bold.ttf"
FU = "/home/user/github/tiktok-minute/fonts/ui.woff2"
F = lambda s, d=True: ImageFont.truetype(FD if d else FU, s)

STYLES = ["Knotless braids", "Fulani braids", "Box braids", "Tresses collées", "Natte américaine", "Rasta américaine",
          "Rasta classique", "Passe mèche", "Vanille (twist)", "Bantu knots", "Crochet braids", "Tresses au fil",
          "Tresses enfants", "Cornrows homme", "Tissage", "Lace frontale", "Pose greffe", "Locks", "Chignon",
          "Coiffure au vent", "Curly", "Coupe", "Brushing", "Shampoing"]
# Découpage (secondes)
A, P, DP = 0.0, 2.4, 1.1                     # accroche, puis 5 photos de 1,1 s
B = P + 5 * DP; C = B + 9.0; D = C + 3.6; FIN = D + 3.2
PAS = (C - B - 0.6) / len(STYLES)          # une étiquette toutes les ~0,37 s

def ease(x): x = max(0.0, min(1.0, x)); return 1 - (1 - x) ** 3
def back(x):  # petit rebond à l'arrivée
    x = max(0.0, min(1.0, x)); c = 1.7; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2

def fond():
    im = Image.new("RGB", (W, H), VERT); d = ImageDraw.Draw(im)
    # bande « tresse » dorée en haut et en bas, comme sur le site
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

def pastille(im, txt, cx, cy, taille, bg, fg, s=1.0):
    if s <= 0.02: return
    f = F(int(taille * s)); d0 = ImageDraw.Draw(im)
    w = d0.textlength(txt, font=f) + taille * 1.0 * s; h = taille * 1.6 * s
    d0.rounded_rectangle((cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2), h / 2, fill=bg)
    d0.text((cx, cy + taille * .03 * s), txt, font=f, fill=fg, anchor="mm")

# Disposition des 24 étiquettes (calculée une fois, en lignes centrées)
TP = 54; dm = ImageDraw.Draw(FOND.copy()); fP = F(TP)
lignes, cur, larg = [], [], 0
for st in STYLES:
    w = dm.textlength(st, font=fP) + TP * 1.0
    if cur and larg + w + 18 > 1020: lignes.append(cur); cur, larg = [], 0
    cur.append((st, w)); larg += w + 18
lignes.append(cur)
POS, y = {}, 540
for li in lignes:
    tot = sum(w for _, w in li) + 18 * (len(li) - 1); x = (W - tot) / 2
    for st, w in li: POS[st] = (x + w / 2, y); x += w + 18
    y += TP * 1.6 + 22

POINTS = ["Les photos de leurs réalisations", "Leurs prix affichés", "Contact direct sur WhatsApp", "Gratuit, sans compte"]
# Photos de réalisations (recadrées pour remplir l'écran ; la 1re est une capture : on retire les barres du téléphone)
def couvre(im):
    r = max(W / im.width, H / im.height); im = im.resize((int(im.width * r) + 1, int(im.height * r) + 1), Image.LANCZOS)
    x, y = (im.width - W) // 2, (im.height - H) // 2; return im.crop((x, y, x + W, y + H))
PHOTOS = []
for i in range(1, 6):
    ph = Image.open(f"{ICI}/photos/{i}.jpg").convert("RGB")
    if i == 1: ph = ph.crop((0, 135, ph.width, 1135))
    PHOTOS.append(couvre(ph).resize((int(W * 1.1), int(H * 1.1)), Image.LANCZOS))
DEGRADE = Image.new("RGBA", (W, H), (0, 0, 0, 0)); _d = ImageDraw.Draw(DEGRADE)
for yy in range(1250, H): _d.line([(0, yy), (W, yy)], fill=VERT + (int(235 * min(1, (yy - 1250) / 420)),))

def scene_photos(t):
    k = t - P; j = min(4, int(k / DP)); u = (k - j * DP) / DP
    z = 1.1 - 0.08 * u if j % 2 == 0 else 1.02 + 0.08 * u     # zoom lent, alterné
    big = PHOTOS[j]; w, h = int(W * z), int(H * z)
    im = big.resize((w, h), Image.BILINEAR).crop(((w - W) // 2, (h - H) // 2, (w - W) // 2 + W, (h - H) // 2 + H)).convert("RGBA")
    im.alpha_composite(DEGRADE); im = im.convert("RGB")
    texte_centre(im, "Des tresseuses talentueuses", 1640, 64, BLANC, 1, ease(k / .3), contour=3)
    texte_centre(im, "près de chez toi", 1735, 64, OR, 1, ease((k - .15) / .3), contour=3)
    return im

fin = Image.open(f"{MK}/video-presentation/work/overlays/fin.png").convert("RGB")

def image(t):
    if t >= D:
        im = fin.copy()
        if t < D + .25: im = Image.blend(scene_c(D - 1e-3), im, ease((t - D) / .25))
        return im
    if t >= C: return scene_c(t)
    if P <= t < B: return scene_photos(t)
    im = FOND.copy()
    if t < P:
        k = t - A
        texte_centre(im, "Tu cherches une", 760, 92, BLANC, back(k / .45), 1)
        texte_centre(im, "TRESSEUSE ?", 900, 150, OR, back((k - .25) / .5), 1, contour=6)
        texte_centre(im, "Douala · Yaoundé · tout le Cameroun", 1080, 46, CREME, 1, ease((k - .8) / .4))
        return im
    k = t - B
    n = min(len(STYLES), int(k / PAS) + 1 if k >= 0 else 0)
    texte_centre(im, "styles de tresses", 400, 76, BLANC, 1, ease(k / .3))
    texte_centre(im, str(n), 255, 170, OR, 1 + .12 * max(0, 1 - ((k % PAS) / .15)), 1, contour=7)
    for i, st in enumerate(STYLES[:n]):
        s = back((k - i * PAS) / .28)
        cx, cy = POS[st]
        bg, fg = (OR, ENCRE) if i % 3 == 0 else (CREME, ENCRE) if i % 3 == 1 else (BLANC, VERT)
        pastille(im, st, cx, cy, TP, bg, fg, s)
    texte_centre(im, "Trouve la tienne sur tresseuses237.com", 1740, 44, CREME, 1, ease((k - (C - B - .9)) / .4))
    return im

def scene_c(t):
    im = FOND.copy(); d = ImageDraw.Draw(im); k = t - C
    texte_centre(im, "Sur tresseuses237.com", 470, 70, OR, back(k / .4), 1, contour=4)
    texte_centre(im, "tu vois :", 570, 60, BLANC, 1, ease((k - .2) / .3))
    for i, p in enumerate(POINTS):
        e = ease((k - .5 - i * .45) / .35)
        if e <= 0: continue
        y = 780 + i * 190; x = 110 - (1 - e) * 600
        d.ellipse((x, y - 42, x + 84, y + 42), fill=OR)
        d.line([(x + 22, y + 2), (x + 38, y + 20), (x + 64, y - 18)], fill=ENCRE, width=11, joint="curve")
        d.text((x + 115, y), p, font=F(54), fill=BLANC, anchor="lm")
    return im

N = int(FIN * FPS)
for i in range(N):
    image(i / FPS).save(f"{TMP}/f/{i:04d}.png", compress_level=1)

# Bruitages : un « pop » par étiquette, un « swoosh » à chaque changement de scène
SR = 48000; son = np.zeros(int((FIN + 1) * SR))
def pop(t, f0=520, f1=1100, d=.08, g=.22):
    n = int(d * SR); x = np.arange(n) / SR; f = f0 + (f1 - f0) * x / d
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-x * 40) * g; i = int(t * SR); son[i:i + n] += s
def swoosh(t, d=.35, g=.18):
    n = int(d * SR); b = np.random.default_rng(int(t * 99)).standard_normal(n); out = np.zeros(n); y = 0
    for j in range(n): a = .02 + .25 * j / n; y += a * (b[j] - y); out[j] = y
    i = int(t * SR); son[i:i + n] += out * np.sin(np.pi * np.arange(n) / n) ** 2 * g * 3
pop(.05, 600, 1200, g=.3); pop(.3, 700, 1400, g=.3)
for i in range(len(STYLES)): pop(B + i * PAS, 500 + (i % 6) * 60, 1000 + (i % 6) * 90)
for i in range(len(POINTS)): pop(C + .5 + i * .45, 650, 1300)
swoosh(P - .12); [pop(P + i * DP, 450, 900, g=.18) for i in range(1, 5)]; swoosh(B - .12); swoosh(C - .12); swoosh(D - .2, .45)
son = np.clip(son, -1, 1)
with wave.open(f"{TMP}/sfx.wav", "w") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((son * 32767 * .9).astype("<i2").tobytes())

mus = "/home/user/github/tiktok-minute/audio/music.wav"
subprocess.run(["ffmpeg", "-v", "error", "-y", "-framerate", str(FPS), "-i", f"{TMP}/f/%04d.png", "-i", mus, "-i", f"{TMP}/sfx.wav",
    "-filter_complex", f"[1:a]atrim=0:{FIN},afade=t=in:d=0.2,afade=t=out:st={FIN - 1.2}:d=1.2,volume=-4dB[m];"
    f"[2:a]aformat=channel_layouts=stereo,volume=-6dB[s];[m][s]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.89,loudnorm=I=-14:TP=-1.5[a]",
    "-map", "0:v", "-map", "[a]", "-t", f"{FIN}", "-c:v", "libx264", "-crf", "19", "-preset", "medium", "-pix_fmt", "yuv420p",
    "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", f"{ICI}/livrable/24-styles.mp4"], check=True)
print("ok", N, "images")
