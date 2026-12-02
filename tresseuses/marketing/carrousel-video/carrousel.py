# Transforme le carrousel des 6 affiches en vidéo verticale animée (TikTok / Reels / statut).
import os, subprocess
from PIL import Image, ImageDraw, ImageFilter
ICI = os.path.dirname(os.path.abspath(__file__)); MK = os.path.dirname(ICI)
TMP = f"{ICI}/tmp"; os.makedirs(TMP, exist_ok=True); os.makedirs(f"{ICI}/livrable", exist_ok=True)
W, H, S = 1080, 1920, 2           # rendu en 2x pour un zoom sans tremblement
AFFICHES = ["affiche-application.png", "affiche-application-anglais.png", "affiche.png",
            "affiche-tresseuses-anglais.png", "affiche-clientes.png", "affiche-clientes-anglais.png"]
VERT = (15, 90, 58)
DUREE, FONDU = 3.0, 0.45

def plan(src, dst):
    a = Image.open(f"{MK}/{src}").convert("RGB")
    fond = a.resize((W * S, int(a.height * W * S / a.width)), Image.LANCZOS).crop((0, 0, W * S, H * S)) \
        if a.height * W / a.width >= H else a.resize((int(a.width * H * S / a.height), H * S)).crop((0, 0, W * S, H * S))
    fond = fond.filter(ImageFilter.GaussianBlur(40))
    fond = Image.blend(fond, Image.new("RGB", fond.size, VERT), .55)
    lw = 990 * S; lh = int(a.height * lw / a.width)
    carte = a.resize((lw, lh), Image.LANCZOS)
    x, y = (W * S - lw) // 2, (H * S - lh) // 2
    ombre = Image.new("L", fond.size, 0); ImageDraw.Draw(ombre).rounded_rectangle((x + 20, y + 50, x + lw + 20, y + lh + 50), 60, fill=150)
    fond.paste((0, 0, 0), (0, 0), ombre.filter(ImageFilter.GaussianBlur(40)))
    m = Image.new("L", (lw, lh), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, lw, lh), 50, fill=255)
    fond.paste(carte, (x, y), m)
    fond.save(dst)

entrees, parts = [], []
n = int(DUREE * 30)
for i, f in enumerate(AFFICHES):
    p = f"{TMP}/p{i}.png"; plan(f, p)
    entrees += ["-loop", "1", "-framerate", "30", "-t", f"{DUREE}", "-i", p]
    # zoom lent alterné (avant / arrière)
    z = f"1+0.06*on/{n}" if i % 2 == 0 else f"1.06-0.06*on/{n}"
    parts.append(f"[{i}:v]zoompan=z='{z}':x='iw/2-iw/zoom/2':y='ih/2-ih/zoom/2':d=1:s={W}x{H}:fps=30,setsar=1,format=yuv420p[z{i}]")
fin = f"{MK}/video-presentation/work/overlays/fin.png"
entrees += ["-loop", "1", "-framerate", "30", "-t", "2.2", "-i", fin]
k = len(AFFICHES)
parts.append(f"[{k}:v]scale={W}:{H},setsar=1,format=yuv420p[z{k}]")
cur, t = "z0", DUREE
for i in range(1, k + 1):
    trans = "slideleft" if i < k else "fade"
    parts.append(f"[{cur}][z{i}]xfade=transition={trans}:duration={FONDU}:offset={t - FONDU:.3f}[x{i}]")
    cur = f"x{i}"; t += (DUREE if i < k else 2.2) - FONDU
TOTAL = t
# musique : celle de la vidéo de lancement (créée pour nous), fondu en fin
mus = "/home/user/github/tiktok-minute/audio/music.wav"
parts.append(f"[{k + 1}:a]atrim=0:{TOTAL:.3f},afade=t=in:d=0.3,afade=t=out:st={TOTAL - 1.2:.3f}:d=1.2,loudnorm=I=-14:TP=-1.5[a]")
subprocess.run(["ffmpeg", "-v", "error", "-y", *entrees, "-i", mus, "-filter_complex", ";".join(parts),
                "-map", f"[{cur}]", "-map", "[a]", "-t", f"{TOTAL:.3f}", "-r", "30",
                "-c:v", "libx264", "-crf", "19", "-preset", "medium", "-pix_fmt", "yuv420p",
                "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", f"{ICI}/livrable/carrousel-affiches.mp4"], check=True)
print("ok", round(TOTAL, 2))
