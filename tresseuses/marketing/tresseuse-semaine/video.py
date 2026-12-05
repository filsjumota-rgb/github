# Vidéo « Tresseuse de la semaine » (1080x1920, ~15 s) : titre, vidéo de la tresseuse, photos, fin.
# Usage : python3 video.py DOSSIER_PHOTOS  (photo1..4.jpg + video1.mov)
import sys, os, math, subprocess, glob
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
sys.argv = [sys.argv[0], sys.argv[1]]
import affiche as A
from affiche import F, BOLD, REG, VERT, VERT_F, OR, ENCRE, CREME, BLANC, LOGO, NOM, LIEU, pastille, cadre, photo
SRC = sys.argv[1]; TMP = f"{A.ICI}/tmp"; os.makedirs(f"{TMP}/clip", exist_ok=True)
W, H, FPS = 1080, 1920, 30
def cl(x): return max(0.0, min(1.0, x))
def ease(x): x = cl(x); return 1 - (1 - x) ** 3
def back(x): x = cl(x); c = 1.6; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2
FOND = A.fond(W, H)
T_TITRE, T_CLIP, T_PH, T_FIN = 2.2, 6.4, 1.5, 3.4
D_PH = 3 * T_PH; TOTAL = T_TITRE + T_CLIP + D_PH + T_FIN
subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", "0.8", "-i", f"{SRC}/video1.mov", "-t", str(T_CLIP + .1), "-vf", f"fps={FPS},scale={W}:{H}", f"{TMP}/clip/%04d.jpg"], check=True)
CLIP = sorted(glob.glob(f"{TMP}/clip/*.jpg"))
PH = [photo(i) for i in (2, 3, 4)]

def etoile(d, cx, cy, R, col):
    d.polygon([(cx + (R if k % 2 == 0 else R * .45) * math.sin(k * math.pi / 5), cy - (R if k % 2 == 0 else R * .45) * math.cos(k * math.pi / 5)) for k in range(10)], fill=col)

def texte(im, txt, cx, cy, f, col, a, dy=0, contour=0):
    if a <= 0: return
    c = Image.new("RGBA", (W, int(f.size * 2)), (0, 0, 0, 0))
    ImageDraw.Draw(c).text((W / 2, c.height / 2), txt, font=f, fill=col + (int(255 * a),), anchor="mm", stroke_width=contour, stroke_fill=VERT_F + (int(255 * a),))
    im.alpha_composite(c, (int(cx - W / 2), int(cy - c.height / 2 + dy)))

def badge_haut(im, a):
    if a <= 0: return
    c = Image.new("RGBA", (W, 200), (0, 0, 0, 0)); pastille(c, "      TRESSEUSE DE LA SEMAINE", W / 2, 100, F(BOLD, 44), OR, ENCRE)
    tw = ImageDraw.Draw(c).textlength("      TRESSEUSE DE LA SEMAINE", font=F(BOLD, 44)); etoile(ImageDraw.Draw(c), W / 2 - tw / 2 + 16, 100, 21, ENCRE)
    c.putalpha(c.split()[3].point(lambda v: int(v * a))); im.alpha_composite(c, (0, 40))

def titre(u):
    im = FOND.copy(); badge_haut(im, ease(u / .4))
    s = back((u - .25) / .5)
    if s > 0:
        c = Image.new("RGBA", (W, 300), (0, 0, 0, 0)); ImageDraw.Draw(c).text((W / 2, 150), NOM, font=F(BOLD, 230), fill=BLANC, anchor="mm", stroke_width=8, stroke_fill=VERT_F)
        c = c.resize((max(1, int(W * s)), max(1, int(300 * s))), Image.LANCZOS); im.alpha_composite(c, (int(W / 2 - c.width / 2), int(840 - c.height / 2)))
    texte(im, LIEU, W / 2, 1010, F(BOLD, 70), CREME, ease((u - .6) / .4), (1 - ease((u - .6) / .4)) * 30)
    p = back((u - .9) / .4)
    if p > 0:
        c = Image.new("RGBA", (W, 200), (0, 0, 0, 0)); pastille(c, "Se déplace à domicile", W / 2, 100, F(BOLD, 48), BLANC, VERT)
        c = c.resize((max(1, int(W * p)), max(1, int(200 * p)))); im.alpha_composite(c, (int(W / 2 - c.width / 2), int(1160 - c.height / 2)))
    l = LOGO.resize((130, 130), Image.LANCZOS); l.putalpha(l.split()[3].point(lambda v: int(v * ease((u - 1.1) / .4)))); im.alpha_composite(l, (W // 2 - 65, 1500))
    return im

def bandeau(im, a, l1, l2):
    if a <= 0: return
    c = Image.new("RGBA", (W, 330), (0, 0, 0, 0)); d = ImageDraw.Draw(c)
    for y in range(330): d.line([(0, y), (W, y)], fill=(8, 52, 33, int(200 * y / 330)))
    d.text((60, 170), l1, font=F(BOLD, 86), fill=BLANC, anchor="lm"); d.text((62, 255), l2, font=F(BOLD, 46), fill=OR, anchor="lm")
    c.putalpha(c.split()[3].point(lambda v: int(v * a))); im.alpha_composite(c, (0, H - 330 + int((1 - a) * 60)))

def clip(u):
    i = min(len(CLIP) - 1, int(u * FPS)); im = Image.open(CLIP[i]).convert("RGBA")
    badge_haut(im, 1.0); bandeau(im, ease((u - .3) / .5), NOM, LIEU)
    return im

def plein(p, u, dur):
    """Photo en plein écran, fond flou, léger zoom (effet Ken Burns)."""
    z = 1.0 + .06 * u / dur
    bg = p.copy(); s = max(W / bg.width, H / bg.height); bg = bg.resize((int(bg.width * s) + 1, int(bg.height * s) + 1)).crop((0, 0, W, H)).filter(ImageFilter.GaussianBlur(40))
    bg = Image.blend(bg, Image.new("RGB", (W, H), VERT_F), .35).convert("RGBA")
    w = int(W * .9 * z); h = int(p.height * w / p.width)
    if h > H * .78 * z: h = int(H * .78 * z); w = int(p.width * h / p.height)
    fg = cadre(p, w, h, 40, .5); bg.alpha_composite(fg, (W // 2 - w // 2, int(H * .47 - h / 2)))
    return bg

def photos(u):
    k = min(2, int(u / T_PH)); v = u - k * T_PH
    im = plein(PH[k], v, T_PH)
    if v < .25 and k > 0:                       # glissement depuis la photo précédente
        q = ease(v / .25); prev = plein(PH[k - 1], T_PH, T_PH); out = Image.new("RGBA", (W, H))
        out.paste(prev, (int(-W * q), 0)); out.paste(im, (int(W * (1 - q)), 0)); im = out
    badge_haut(im, 1.0); bandeau(im, 1.0, NOM, LIEU)
    return im

def fin(u):
    im = FOND.copy(); badge_haut(im, 1.0)
    texte(im, NOM, W / 2, 560, F(BOLD, 150), BLANC, ease(u / .4), contour=6)
    texte(im, "Retrouve-la sur", W / 2, 820, F(REG, 64), CREME, ease((u - .3) / .4))
    p = back((u - .5) / .45)
    if p > 0:
        c = Image.new("RGBA", (W, 260), (0, 0, 0, 0)); pastille(c, "tresseuses237.com", W / 2, 130, F(BOLD, 82), OR, ENCRE)
        c = c.resize((max(1, int(W * p)), max(1, int(260 * p)))); im.alpha_composite(c, (int(W / 2 - c.width / 2), int(980 - c.height / 2)))
    texte(im, "et écris-lui sur WhatsApp", W / 2, 1150, F(BOLD, 54), BLANC, ease((u - .9) / .4))
    l = LOGO.resize((150, 150), Image.LANCZOS); l.putalpha(l.split()[3].point(lambda v: int(v * ease((u - 1.1) / .4)))); im.alpha_composite(l, (W // 2 - 75, 1420))
    return im

def image(t):
    if t < T_TITRE: im = titre(t)
    elif t < T_TITRE + T_CLIP: im = clip(t - T_TITRE)
    elif t < T_TITRE + T_CLIP + D_PH: im = photos(t - T_TITRE - T_CLIP)
    else: im = fin(t - T_TITRE - T_CLIP - D_PH)
    return im.convert("RGB")

def sfx(chemin):
    import wave
    SR = 48000; x = np.zeros(int((TOTAL + 1) * SR))
    def pop(t, f0=500, f1=1300, d=.08, g=.2):
        n = int(d * SR); tt = np.arange(n) / SR; f = f0 + (f1 - f0) * tt / d
        x[int(t * SR):int(t * SR) + n] += np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 40) * g
    def swoosh(t, d=.35, g=.35):
        n = int(d * SR); b = np.random.default_rng(int(t * 7)).standard_normal(n); y = np.zeros(n); v = 0
        for j in range(n): v += (.02 + .3 * j / n) * (b[j] - v); y[j] = v
        x[int(t * SR):int(t * SR) + n] += y * np.sin(np.pi * np.arange(n) / n) ** 2 * g
    pop(.3); pop(.6, 700, 1500); pop(1.0, 600, 1200, g=.12); swoosh(T_TITRE - .2)
    for k in range(3): swoosh(T_TITRE + T_CLIP + k * T_PH - .15)
    s0 = T_TITRE + T_CLIP + D_PH; pop(s0 + .5, 500, 1400, .12, .22); pop(s0 + 1.1, 900, 1700)
    with wave.open(chemin, "w") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(x, -1, 1) * 30000).astype("<i2").tobytes())

if __name__ == "__main__":
    if len(sys.argv) > 2: pass
    d = f"{TMP}/frames"; os.makedirs(d, exist_ok=True)
    apercu = os.environ.get("APERCU")
    if apercu:
        for t in map(float, apercu.split(",")): image(t).resize((270, 480)).save(f"{TMP}/ap_{t:05.2f}.png")
        sys.exit()
    N = int(TOTAL * FPS)
    for i in range(N): image(i / FPS).save(f"{d}/{i:04d}.jpg", quality=90)
    sfx(f"{TMP}/sfx.wav")
    mus = "/home/user/github/tiktok-minute/audio/music.wav"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-framerate", str(FPS), "-i", f"{d}/%04d.jpg", "-stream_loop", "-1", "-i", mus, "-i", f"{TMP}/sfx.wav",
        "-filter_complex", f"[1:a]atrim=0:{TOTAL},afade=t=in:d=0.4,afade=t=out:st={TOTAL - 1.5}:d=1.5,volume=-5dB[m];[2:a]aformat=channel_layouts=stereo[s];"
        f"[m][s]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.89,loudnorm=I=-14:TP=-1.5[a]",
        "-map", "0:v", "-map", "[a]", "-t", str(TOTAL), "-c:v", "libx264", "-crf", "19", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k",
        "-movflags", "+faststart", f"{A.OUT}/brinda-tresseuse-de-la-semaine.mp4"], check=True)
    print("ok", round(TOTAL, 1))
