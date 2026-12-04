# Version horizontale 16:9 (1920x1080) pour YouTube et Facebook.
# Reprend les éléments du montage vertical : graphiques à gauche, visage en carte à droite.
import sys
WK = sys.argv[1]; _apercu = sys.argv[2:]; sys.argv = [sys.argv[0], WK]
import montage as M
from montage import *

LW, LH = 1920, 1080
def fond169():
    im = Image.new("RGB", (LW, LH), FOND); d = ImageDraw.Draw(im)
    for x in range(0, LW, 54): d.line([(x, 0), (x, LH)], fill=GRILLE, width=1)
    for y in range(0, LH, 54): d.line([(0, y), (LW, y)], fill=GRILLE, width=1)
    return im
FOND169 = fond169()

def sous_titres169(im, t, cy, clair=False, taille=52):
    M.W = LW
    try: sous_titres(im, t, cy, clair, taille)
    finally: M.W = 1080

def visage_carre(t):
    return carte_image(visage(t).crop((90, 420, 690, 1020)), 620, 44)

def panneau(t, etiquette, t_scene, dessin):
    """Graphiques du montage vertical, dessinés sur une toile 1080 de large."""
    c = FONDG.copy()
    if etiquette: poser(c, pastille(etiquette), 540, 200, back((t - t_scene) / 0.4))
    dessin(c, t)
    return c.crop((0, 162, 1080, 162 + 972))           # recalé sur la grille

def d_savoir(c, t):
    t0 = T(37.55); d = ImageDraw.Draw(c)
    a = back((t - t0) / 0.45); b = back((t - mot("vaut")) / 0.45)
    calque = Image.new("RGBA", (1080, 220), (0, 0, 0, 0)); ImageDraw.Draw(calque).text((540, 110), "Ton savoir", font=F(SANSB, 130), fill=ENCRE, anchor="mm")
    poser(c, calque, 540, 470, a)
    calque = Image.new("RGBA", (1080, 260), (0, 0, 0, 0)); ImageDraw.Draw(calque).text((540, 130), "vaut de l'argent", font=F(SERIF, 140), fill=ACC, anchor="mm")
    poser(c, calque, 540, 650, b)

def d_accroche169(c, t):
    d_accroche(c, t)
    calque = Image.new("RGBA", (1080, 330), (0, 0, 0, 0)); dd = ImageDraw.Draw(calque)
    dd.text((540, 90), "Vends un PDF", font=F(SANSB, 110), fill=ENCRE, anchor="mm")
    dd.text((540, 230), "payé en Mobile Money", font=F(SERIF, 120), fill=ACC, anchor="mm")
    s_ = 1 - ease((t - T(5.0)) / 0.3)
    poser(c, calque, 540, 830, back((t - 0.15) / 0.5) * s_)

def chapitre169(t, t0, mot_, num):
    u = t - t0; v = visage(t).crop((0, 330, 720, 735)).resize((LW, LH), Image.LANCZOS).filter(ImageFilter.GaussianBlur(30))
    im = Image.blend(v, Image.new("RGB", (LW, LH), FOND), 0.72); d = ImageDraw.Draw(im)
    calque = Image.new("RGBA", (LW, 1000), (0, 0, 0, 0)); ImageDraw.Draw(calque).text((LW / 2, 500), num, font=F(SANSB, 900), fill=(215, 213, 207, 255), anchor="mm")
    poser(im, calque, LW / 2, 470, 0.85 + 0.15 * ease(u / 0.5), ease(u / 0.3))
    a = ease((u - 0.08) / 0.3); calque = Image.new("RGBA", (LW, 260), (0, 0, 0, 0))
    ImageDraw.Draw(calque).text((LW / 2, 130), mot_, font=F(SERIF, 200), fill=ENCRE + (int(255 * a),), anchor="mm")
    im.paste(calque, (0, int(300 + (1 - a) * 40)), calque)
    a2 = ease((u - 0.25) / 0.3); calque = Image.new("RGBA", (LW, 120), (0, 0, 0, 0))
    ImageDraw.Draw(calque).text((LW / 2, 60), "étape", font=F(SANSB, 80), fill=ACC + (int(255 * a2),), anchor="mm")
    im.paste(calque, (0, 540), calque)
    for i in range(3):
        x = LW / 2 + (i - 1) * 46; on = (i == int(num) - 1)
        d.rounded_rectangle((x - (22 if on else 9), 690, x + (22 if on else 9), 708), 9, fill=ACC if on else (200, 198, 192))
    sous_titres169(im, t, 960)
    return im

def scene169(t, etiquette, t_scene, dessin):
    im = FOND169.copy()
    im.paste(panneau(t, etiquette, t_scene, dessin), (0, 54))
    poser(im, visage_carre(t), 1500, 480, 0.9 + 0.1 * back((t - t_scene) / 0.45))
    sous_titres169(im, t, 990)
    return im

def image169(t):
    for t0, m, n in CHAP:
        if t0 <= t < t0 + CHAP_D: return chapitre169(t, t0, m, n)
    if t < T(6.24): return scene169(t, None, 0, d_accroche169)
    if t < T(17.96): return scene169(t, "Étape 1 · Le problème", T(6.24) + CHAP_D, d_etape1)
    if t < T(29.10): return scene169(t, "Étape 2 · Ta boutique", T(17.96) + CHAP_D, d_etape2)
    if t < T(37.3): return scene169(t, "Étape 3 · Automatique", T(29.10) + CHAP_D, d_etape3)
    if t < T(41.9): return scene169(t, None, T(37.3), d_savoir)
    return scene169(t, "Abonne-toi", T(41.9), d_fin)

if __name__ == "__main__":
    if _apercu:
        for x in _apercu: image169(float(x)).save(f"{WK}/a169_{float(x):05.2f}.png")
        sys.exit()
    os.makedirs(f"{WK}/f169", exist_ok=True)
    for i in range(N): image169(i / FPS).save(f"{WK}/f169/{i:04d}.jpg", quality=92)
    mus = "/home/user/github/tiktok-minute/audio/music.wav"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-framerate", str(FPS), "-i", f"{WK}/f169/%04d.jpg", "-i", f"{WK}/voix.wav",
        "-stream_loop", "-1", "-i", mus, "-filter_complex",
        f"[1:a]aformat=channel_layouts=stereo,apad=pad_dur=2,volume=2dB[v];[v]asplit=2[v1][vs];"
        f"[2:a]atrim=0:{DUREE},volume=-17dB,afade=t=in:d=0.4,afade=t=out:st={DUREE - 1.2}:d=1.2[m];"
        f"[m][vs]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=300[md];"
        f"[v1][md]amix=inputs=2:duration=longest:normalize=0,loudnorm=I=-14:TP=-1.5[a]",
        "-map", "0:v", "-map", "[a]", "-t", f"{DUREE}", "-c:v", "libx264", "-crf", "19", "-preset", "medium",
        "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart",
        f"{OUT}/vendre-pdf-mobile-money-16x9.mp4"], check=True)
    print("ok", N)
