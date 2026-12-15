# Montage « Épisode 2 : Créateur d'affiches » (série « 1 idée de business », Jumota Agency).
# Vidéo face caméra 9:16, voix accélérée x1,2 et débruitée (bruit de fond enlevé), sortie 4K, musique en fond abaissée sous la voix.
# Textes à l'écran calés sur les mots de la voix (minutage mesuré par reconnaissance vocale).
# Même style que l'épisode 1 (videos-astuces/pdf-mobile-money) : cartes blanches, Instrument Sans/Serif, orange.
# Usage : python3 montage.py <video_source.mp4> [aperçu : t1 t2 ...]
import os, sys, subprocess
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ICI = os.path.dirname(os.path.abspath(__file__))
SRC = sys.argv[1]
OUT = f"{ICI}/livrable"; os.makedirs(OUT, exist_ok=True)
W, H, FPS, VIT = 1080, 1920, 30, 1.2
W4, H4 = 2160, 3840                       # sortie 4K (les images sont composées en 1080 puis agrandies)
FD = "/mnt/skills/examples/canvas-design/canvas-fonts/"
def F(n, s): return ImageFont.truetype(FD + n, s)
SANS, SANSB, SERIF = "InstrumentSans-Regular.ttf", "InstrumentSans-Bold.ttf", "InstrumentSerif-Italic.ttf"
ENCRE, GRIS, ACC, BLANC, VERT, ROUGE = (22, 22, 22), (110, 110, 110), (255, 90, 31), (255, 255, 255), (34, 160, 90), (220, 45, 45)
FIN_SRC = 168.6                            # fin de la parole (temps d'origine) + marge
DUREE = FIN_SRC / VIT
def T(t): return t / VIT                   # temps d'origine -> temps de la vidéo accélérée

def cl(x): return max(0.0, min(1.0, x))
def ease(x): x = cl(x); return 1 - (1 - x) ** 3
def back(x): x = cl(x); c = 1.6; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2

def ombre_carte(w, h, r, fill=BLANC):
    c = Image.new("RGBA", (w + 80, h + 80), (0, 0, 0, 0)); d = ImageDraw.Draw(c)
    d.rounded_rectangle((40, 54, 40 + w, 54 + h), r, fill=(0, 0, 0, 70)); c = c.filter(ImageFilter.GaussianBlur(16))
    d = ImageDraw.Draw(c); d.rounded_rectangle((40, 40, 40 + w, 40 + h), r, fill=fill); return c

def poser(im, calque, cx, cy, s=1.0, a=1.0):
    if s <= 0.01 or a <= 0.01: return
    c = calque if abs(s - 1) < 1e-3 else calque.resize((max(1, int(calque.width * s)), max(1, int(calque.height * s))), Image.BILINEAR)
    if a < 1: c = c.copy(); c.putalpha(c.split()[3].point(lambda v: int(v * a)))
    im.alpha_composite(c, (int(cx - c.width / 2), int(cy - c.height / 2)))

# ---------- éléments graphiques (mis en cache) ----------
CACHE = {}
def memo(f):
    def g(*a):
        k = (f.__name__,) + a
        if k not in CACHE: CACHE[k] = f(*a)
        return CACHE[k]
    return g

@memo
def pastille(txt):
    f = F(SANSB, 36); d0 = ImageDraw.Draw(Image.new("RGB", (1, 1)))
    w = int(d0.textlength(txt, font=f)) + 104; h = 70
    c = Image.new("RGBA", (w + 20, h + 20), (0, 0, 0, 0)); d = ImageDraw.Draw(c)
    d.rounded_rectangle((10, 10, 10 + w, 10 + h), h // 2, fill=ENCRE)
    d.ellipse((36, 10 + h / 2 - 11, 58, 10 + h / 2 + 11), fill=ACC)
    d.text((76, 10 + h / 2), txt, font=f, fill=BLANC, anchor="lm"); return c

@memo
def titre(l1, l2):
    f1, f2 = F(SANSB, 76), F(SERIF, 104); d0 = ImageDraw.Draw(Image.new("RGB", (1, 1)))
    w = int(max(d0.textlength(l1, font=f1), d0.textlength(l2, font=f2))) + 110; w = min(max(w, 560), 960); h = 250
    c = ombre_carte(w, h, 44); d = ImageDraw.Draw(c)
    d.text((40 + w / 2, 40 + 82), l1, font=f1, fill=ENCRE, anchor="mm")
    d.text((40 + w / 2, 40 + 178), l2, font=f2, fill=ACC, anchor="mm"); return c

def icone(d, kind, x, y, n=None):
    if kind == "ok":
        d.ellipse((x - 30, y - 30, x + 30, y + 30), fill=VERT)
        d.line([(x - 15, y + 1), (x - 4, y + 12), (x + 16, y - 11)], fill=BLANC, width=7, joint="curve")
    elif kind == "x":
        d.ellipse((x - 30, y - 30, x + 30, y + 30), fill=ROUGE)
        d.line([(x - 12, y - 12), (x + 12, y + 12)], fill=BLANC, width=7); d.line([(x - 12, y + 12), (x + 12, y - 12)], fill=BLANC, width=7)
    elif kind == "num":
        d.ellipse((x - 30, y - 30, x + 30, y + 30), fill=ACC); d.text((x, y + 1), str(n), font=F(SANSB, 36), fill=BLANC, anchor="mm")
    else:
        d.ellipse((x - 30, y - 30, x + 30, y + 30), fill=ACC)
        d.line([(x - 13, y), (x + 13, y)], fill=BLANC, width=7); d.line([(x, y - 13), (x, y + 13)], fill=BLANC, width=7)

@memo
def puce(txt, kind, sous, larg, n):
    h = 128 if sous else 104
    c = ombre_carte(larg, h, 30); d = ImageDraw.Draw(c); x0, y0 = 40, 40
    icone(d, kind, x0 + 62, y0 + h / 2, n); tx = x0 + 118
    taille = 44 if larg > 700 else 40
    f = F(SANSB, taille)
    while d.textlength(txt, font=f) > larg - 150 and taille > 26: taille -= 2; f = F(SANSB, taille)
    if sous:
        d.text((tx, y0 + h / 2 - 22), txt, font=f, fill=ENCRE, anchor="lm")
        d.text((tx, y0 + h / 2 + 26), sous, font=F(SANS, 30), fill=GRIS, anchor="lm")
    else: d.text((tx, y0 + h / 2), txt, font=f, fill=ENCRE, anchor="lm")
    return c

@memo
def gros(txt):
    f = F(SERIF, 112); d0 = ImageDraw.Draw(Image.new("RGB", (1, 1)))
    w = int(d0.textlength(txt, font=f)) + 100; h = 170
    c = ombre_carte(w, h, 85, fill=ACC); d = ImageDraw.Draw(c)
    d.text((40 + w / 2, 40 + h / 2 + 4), txt, font=f, fill=BLANC, anchor="mm"); return c

@memo
def bouton_abonne(press):
    w, h = 620, 140; c = Image.new("RGBA", (w + 40, h + 40), (0, 0, 0, 0)); d = ImageDraw.Draw(c)
    d.rounded_rectangle((20, 26, 20 + w, 26 + h), h // 2, fill=(0, 0, 0, 60)); c = c.filter(ImageFilter.GaussianBlur(10)); d = ImageDraw.Draw(c)
    d.rounded_rectangle((20, 20, 20 + w, 20 + h), h // 2, fill=(200, 30, 30) if press else (230, 33, 33))
    d.text((20 + w / 2 - 40, 20 + h / 2), "Abonne-toi", font=F(SANSB, 58), fill=BLANC, anchor="mm")
    bx, by = 20 + w - 105, 20 + h / 2
    d.pieslice((bx - 28, by - 34, bx + 28, by + 28), 180, 360, fill=BLANC); d.rectangle((bx - 28, by - 4, bx + 28, by + 16), fill=BLANC)
    d.ellipse((bx - 8, by + 14, bx + 8, by + 30), fill=BLANC)
    return c

# ---------- le plan : (début, fin, étiquette, titre ligne 1, titre ligne 2, éléments) en temps d'origine ----------
# élément : (t, texte, type, sous-texte) ; type : plus / ok / x / num / gros / abonne ; "2col" = chips sur 2 colonnes
B = [
    (0.0, 10.2, "Épisode 2", "1 affiche", "en 15 minutes", [(3.5, "Tout le monde en a besoin", "plus", None)]),
    (10.25, 13.8, "1 idée de business", "Créateur d'affiches", "de ton quartier", []),
    (13.8, 23.6, "Les commandes", "Ils ont tous besoin", "d'affiches", "2col", [
        (13.9, "Promo du week-end", "plus", None), (15.3, "Ouverture boutique", "plus", None), (16.55, "Soirée", "plus", None),
        (17.85, "Culte spécial", "plus", None), (19.35, "Menu du restaurant", "plus", None), (22.7, "Recrutement", "plus", None)]),
    (23.65, 31.55, "Les commandes", "Des centaines", "chaque semaine", [
        (26.5, "Sur WhatsApp", "plus", None), (27.4, "Sur Facebook", "plus", None), (30.0, "Pourquoi pas toi ?", "gros", None)]),
    (31.6, 41.45, "Pourquoi ça marche", "Rapide + pas cher", "+ joli", [
        (36.8, "Rapide", "ok", None), (38.6, "Pas trop cher", "ok", None), (40.3, "Qui donne envie", "ok", None)]),
    (41.5, 48.7, "Pourquoi ça marche", "Ce qui bloque", "les commerçants", [
        (41.5, "Pas de logiciel de design", "x", None), (45.1, "Agences trop chères", "x", None)]),
    (48.75, 53.2, "Pourquoi ça marche", "Toi, tu te places", "au milieu", [
        (50.35, "Rapide", "ok", None), (50.95, "Abordable", "ok", None), (51.9, "Professionnel", "ok", None)]),
    (53.25, 63.55, "Pour démarrer", "Ce qu'il", "te faut", [
        (53.9, "Smartphone ou ordinateur", "plus", None), (56.5, "Canva", "plus", None),
        (57.3, "Un outil d'IA", "plus", "idées de textes + images")]),
    (63.6, 76.6, "Pour démarrer", "Prépare", "5 modèles", "2col", [
        (67.3, "Promo", "num", 1), (69.1, "Ouverture", "num", 2), (70.4, "Événement", "num", 3),
        (72.0, "Menu", "num", 4), (73.5, "Recrutement", "num", 5), (75.4, "= tes vitrines", "gros", None)]),
    (76.65, 88.65, "Ton offre et ton prix", "Deux", "formules", [
        (78.1, "1 affiche", "plus", "à l'unité · pour les urgences"), (81.3, "Pack de 5 par mois", "plus", "moins cher à l'unité · clients réguliers")]),
    (88.7, 94.05, "Ton offre et ton prix", "Demande toujours", "une avance", [(90.2, "Avant de commencer", "ok", None)]),
    (94.1, 110.35, "Tes 3 premiers clients", "Statut WhatsApp", "= vitrine", [
        (95.9, "Publie tes modèles", "plus", "chaque jour"), (100.9, "Prix bien visible", "plus", None),
        (103.8, "Groupes Facebook", "plus", "de ton quartier et de ta ville")]),
    (110.4, 119.85, "Tes 3 premiers clients", "Chaque affiche", "= une nouvelle pub", [
        (111.8, "Demande l'autorisation", "ok", "au client, après chaque commande"), (114.2, "Montre son affiche", "plus", None)]),
    (119.85, 135.5, "L'erreur à éviter", "Copier les logos", "des autres", [
        (121.9, "Logos de grandes marques", "x", None), (124.1, "Images trouvées au hasard", "x", None),
        (129.5, "Éléments de Canva", "ok", None), (131.5, "Photos de ton client", "ok", None), (133.4, "Images que tu as générées", "ok", None)]),
    (135.55, 152.75, "Astuce · Jumota Agency", "Demande", "10 slogans à l'IA", [
        (142.4, "Garde le meilleur", "ok", None), (145.2, "2 fois plus vite", "plus", None),
        (148.6, "Comme une vraie agence", "plus", "pour ton client")]),
    (152.8, FIN_SRC + 1, "À toi de choisir", "Épisode 1", "ou épisode 2 ?", [
        (157.8, "Réponds en commentaire", "plus", None), (159.1, "", "abonne", None),
        (160.3, "Épisode 3 : le montage", "plus", "de vidéos produits")]),
]
B = [(b[0], b[1], b[2], b[3], b[4], b[5] if b[5] == "2col" else None, b[-1]) for b in B]

Y_TITRE, Y_LISTE = 395, 1190
def scene(im, t):
    to = t * VIT
    b = next((b for b in B if b[0] <= to < b[1]), None)
    if not b: return
    t0, t1, lab, l1, l2, col2, items = b
    u = (to - t0) / VIT; sortie = ease((to - t1 + 0.25 * VIT) / (0.25 * VIT)); a = 1 - sortie
    poser(im, pastille(lab), W / 2, 165, back(u / 0.4), a)
    poser(im, titre(l1, l2), W / 2, Y_TITRE, 0.85 + 0.15 * back((u - 0.05) / 0.45), a * ease((u - 0.05) / 0.25))
    listes = [i for i in items if i[2] not in ("gros", "abonne")]
    for k, (ti, txt, kind, sous) in enumerate(items):
        p = back((to - ti) / VIT / 0.4); s = p
        if p <= 0.01: continue
        if kind == "gros":
            yb = Y_LISTE + (len(listes) + 1) // (2 if col2 else 1) * 128 + 60 if listes else Y_LISTE + 60
            poser(im, gros(txt), W / 2, min(yb, 1640), s, a); continue
        if kind == "abonne":
            tc = ti + 0.6; press = tc < to < tc + 0.25
            poser(im, bouton_abonne(press), W / 2, Y_LISTE + 360, s * (0.94 if press else 1), a); continue
        j = listes.index((ti, txt, kind, sous))
        if col2:
            cx = W / 2 + (-250 if j % 2 == 0 else 250); cy = Y_LISTE + (j // 2) * 128
            poser(im, puce(txt, kind, None if kind == "num" else sous, 470, sous if kind == "num" else None), cx, cy, s, a)
        else:
            hh = 150 if any(i[3] and i[2] != "num" for i in listes) else 124
            n = sous if kind == "num" else None
            poser(im, puce(txt, kind, None if kind == "num" else sous, 860, n), W / 2, Y_LISTE + j * hh, s, a)

def degrade():
    g = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(g)
    for i in range(420): d.line([(0, i), (W, i)], fill=(0, 0, 0, int(70 * (1 - i / 420))))
    for i in range(700): d.line([(0, H - 700 + i), (W, H - 700 + i)], fill=(0, 0, 0, int(110 * i / 700)))
    return g
DEG = degrade()

def zoom(t):
    """Léger zoom lent à chaque scène (le visage reste net, sans à-coups)."""
    to = t * VIT; b = next((b for b in B if b[0] <= to < b[1]), B[-1]); u = (to - b[0]) / VIT
    return 1.0 + 0.05 * ease(u / 6)

def image(frame, t):
    z = zoom(t)
    if z > 1.001:
        cw, ch = W / z, H / z; x0, y0 = (W - cw) / 2, (H - ch) * 0.35
        frame = frame.crop((int(x0), int(y0), int(x0 + cw), int(y0 + ch))).resize((W, H), Image.BILINEAR)
    im = frame.convert("RGBA"); im.alpha_composite(DEG); scene(im, t)
    return im.convert("RGB")

def lecteur():
    """Images de la vidéo source, accélérées x1,2, en 1080x1920, lues en flux (pas de fichiers)."""
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-i", SRC, "-vf", f"setpts=PTS/{VIT},fps={FPS},scale={W}:{H}:flags=lanczos",
                          "-t", f"{DUREE}", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
    n = W * H * 3
    while True:
        buf = p.stdout.read(n)
        if len(buf) < n: break
        yield Image.frombuffer("RGB", (W, H), buf, "raw", "RGB", 0, 1)

if __name__ == "__main__":
    apercu = [float(x) for x in sys.argv[2:]]
    if apercu:
        for t in apercu:
            p = subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{t * VIT}", "-i", SRC, "-frames:v", "1", "-vf", f"scale={W}:{H}",
                                "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True).stdout
            image(Image.frombuffer("RGB", (W, H), p, "raw", "RGB", 0, 1), t).save(f"{ICI}/tmp_apercu_{t:06.2f}.png")
        sys.exit()
    tmpv = f"{ICI}/tmp_video.mp4"
    enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                            "-vf", f"scale={W4}:{H4}:flags=lanczos", "-c:v", "libx264", "-crf", "18", "-preset", "medium", "-pix_fmt", "yuv420p", tmpv], stdin=subprocess.PIPE)
    for i, fr in enumerate(lecteur()):
        enc.stdin.write(image(fr, i / FPS).tobytes())
        if i % 600 == 0: print(i, flush=True)
    enc.stdin.close(); enc.wait()
    # Son : voix accélérée (sans changer la hauteur) et débruitée + musique en fond, abaissée sous la voix
    mus = "/home/user/github/tiktok-minute/audio/music.wav"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", tmpv, "-i", SRC, "-stream_loop", "-1", "-i", mus, "-filter_complex",
        f"[1:a]atempo={VIT},highpass=f=90,lowpass=f=12000,afftdn=nr=20:nf=-30:tn=1,anlmdn=s=0.0008,aformat=channel_layouts=stereo,volume=2dB[v];[v]asplit=2[v1][vs];"
        f"[2:a]atrim=0:{DUREE},volume=-19dB,afade=t=in:d=0.4,afade=t=out:st={DUREE - 1.5}:d=1.5[m];"
        f"[m][vs]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=300[md];"
        f"[v1][md]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-14:TP=-1.5[a]",
        "-map", "0:v", "-map", "[a]", "-t", f"{DUREE}", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart",
        f"{OUT}/episode-2-createur-affiches-4k.mp4"], check=True)
    os.remove(tmpv); print("ok", DUREE)
