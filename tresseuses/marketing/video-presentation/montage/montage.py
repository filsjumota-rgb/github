# Montage de la vidéo de présentation (Tresseuses du Cameroun)
# Entrée : source/brut.mp4 (vidéo face caméra, 1080x1920) ; sortie : livrable/presentation.mp4
import subprocess, os
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ICI = os.path.dirname(os.path.abspath(__file__))
BASE = os.path.dirname(ICI)
SRC = f"{BASE}/source/brut.mp4"
OV = f"{BASE}/work/overlays"; os.makedirs(OV, exist_ok=True)
OUT = f"{BASE}/livrable"; os.makedirs(OUT, exist_ok=True)
SITE = f"{BASE}/work/site"
FB = "/mnt/skills/examples/canvas-design/canvas-fonts/BricolageGrotesque-Bold.ttf"
FR = "/mnt/skills/examples/canvas-design/canvas-fonts/BricolageGrotesque-Regular.ttf"
W, H = 1080, 1920
VERT, OR, ENCRE, CREME = (15, 90, 58), (232, 163, 23), (24, 35, 28), (252, 239, 208)

# --- 1. Morceaux gardés (temps de la vidéo brute) : on enlève les blancs ---
GARDE = [(0.85, 9.40), (9.75, 14.15), (14.50, 21.70), (22.05, 29.25), (29.75, 34.45),
         (34.95, 40.40), (40.82, 47.85), (48.28, 60.70)]
def t_out(t):
    """Temps brut -> temps dans le montage."""
    acc = 0.0
    for a, b in GARDE:
        if t < a: return acc
        if t <= b: return acc + t - a
        acc += b - a
    return acc
DUREE_VISAGE = sum(b - a for a, b in GARDE)
FIN = 3.0  # écran de fin
TOTAL = DUREE_VISAGE + FIN

# --- 2. Sous-titres (texte corrigé, temps bruts tirés de la transcription) ---
SOUS_TITRES = [
    (1.05, 1.95, "Tu es tresseuse"), (1.95, 2.82, "et tu aimerais avoir"), (2.82, 3.95, "plus de clientes ?"),
    (4.14, 5.40, "Alors écoute-moi bien."), (5.67, 7.25, "Je m'appelle Raphaël,"),
    (7.29, 9.35, "et j'ai créé Tresseuses du Cameroun."),
    (9.84, 10.55, "Beaucoup de tresseuses"), (10.55, 11.85, "travaillent très bien,"),
    (11.88, 13.05, "mais les clientes"), (13.08, 14.10, "ne les trouvent pas."),
    (14.64, 16.85, "Sur tresseuses237.com,"), (16.98, 18.80, "tu crées ton profil"), (18.93, 19.98, "gratuitement."),
    (20.01, 21.65, "Tu mets tes photos,"), (22.17, 24.00, "tes styles et tes prix."),
    (24.03, 25.90, "Les clientes de ton quartier"), (25.98, 27.42, "te trouvent et t'écrivent"),
    (27.45, 29.20, "directement sur WhatsApp."),
    (29.88, 30.95, "Pas d'intermédiaire :"), (31.11, 33.03, "la cliente te paie directement,"),
    (33.03, 34.40, "comme d'habitude."),
    (35.10, 36.02, "En ce moment,"), (36.03, 38.35, "les 75 premières tresseuses"), (38.49, 40.35, "ont le Premium offert :"),
    (40.95, 42.36, "ton profil apparaît"), (42.39, 43.77, "en tête des résultats."),
    (43.80, 46.02, "Tu peux même télécharger l'application"), (46.05, 47.80, "via ton téléphone."),
    (48.42, 51.45, "Rendez-vous sur tresseuses237.com."), (51.54, 53.16, "L'inscription est gratuite"),
    (53.19, 55.15, "et ne prend que 2 minutes."), (55.53, 56.85, "Tresseuses du Cameroun :"),
    (57.15, 58.40, "plus de visibilité,"), (58.50, 60.60, "plus de clientes !"),
]

def police(f, s): return ImageFont.truetype(f, s)

def sous_titre(texte, chemin):
    img = Image.new("RGBA", (W, 260), (0, 0, 0, 0)); d = ImageDraw.Draw(img)
    f = police(FB, 74); texte = texte.replace(" :", "\u00a0:").replace(" ?", "\u00a0?").replace(" !", "\u00a0!"); mots = texte.split(" "); lignes = [""]
    for m in mots:
        essai = (lignes[-1] + " " + m).strip()
        if d.textlength(essai, font=f) > W - 140 and lignes[-1]: lignes.append(m)
        else: lignes[-1] = essai
    y = 130 - len(lignes) * 44
    for l in lignes:
        w = d.textlength(l, font=f)
        d.text(((W - w) / 2, y), l, font=f, fill="white", stroke_width=9, stroke_fill=(0, 0, 0))
        y += 88
    img.save(chemin)

def bandeau(texte, chemin, fond=OR, encre=ENCRE, taille=66):
    f = police(FB, taille); tmp = ImageDraw.Draw(Image.new("RGBA", (1, 1)))
    w = int(tmp.textlength(texte, font=f)) + 90; h = taille + 60
    img = Image.new("RGBA", (W, h + 30), (0, 0, 0, 0)); d = ImageDraw.Draw(img)
    x = (W - w) // 2
    d.rounded_rectangle((x + 8, 18, x + w + 8, h + 18), 26, fill=(0, 0, 0, 90))
    d.rounded_rectangle((x, 10, x + w, h + 10), 26, fill=fond)
    d.text((x + 45, 10 + (h - taille) / 2 - taille * 0.12), texte, font=f, fill=encre)
    img.save(chemin)

def logo(taille):
    # médaillon doré du site (icône officielle)
    return Image.open("/home/user/github/tresseuses/site/icon-512.png").convert("RGBA").resize((taille, taille), Image.LANCZOS)

def carte_site(capture, chemin, titre, crop=None, largeur=860):
    """Plan d'insert plein écran : capture réelle du site dans une carte, sur fond vert."""
    img = Image.new("RGBA", (W, H), VERT); d = ImageDraw.Draw(img)
    # motif discret
    for y in range(0, H, 120):
        for x in range(-60 if (y // 120) % 2 else 0, W, 120):
            d.ellipse((x + 56, y + 56, x + 64, y + 64), fill=(255, 255, 255, 18))
    c = Image.open(capture).convert("RGBA")
    if crop: c = c.crop(crop)
    r = largeur / c.width; c = c.resize((largeur, int(c.height * r)), Image.LANCZOS)
    hmax = 1180
    if c.height > hmax: c = c.crop((0, 0, c.width, hmax))
    masque = Image.new("L", c.size, 0); ImageDraw.Draw(masque).rounded_rectangle((0, 0, *c.size), 36, fill=255)
    x = (W - c.width) // 2; y = 330 + (hmax - c.height) // 2 - 120 if c.height < 700 else 330
    ombre = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(ombre).rounded_rectangle((x + 10, y + 24, x + c.width + 10, y + c.height + 24), 36, fill=(0, 0, 0, 110))
    img = Image.alpha_composite(img, ombre.filter(ImageFilter.GaussianBlur(18)))
    img.paste(c, (x, y), masque)
    d = ImageDraw.Draw(img); f = police(FB, 64)
    w = d.textlength(titre, font=f); d.text(((W - w) / 2, 175), titre, font=f, fill=OR)
    img.convert("RGB").save(chemin)

def ecran_fin(chemin):
    img = Image.new("RGBA", (W, H), VERT); d = ImageDraw.Draw(img)
    l = logo(300); img.paste(l, ((W - 300) // 2, 430), l)
    f1, f2, f3 = police(FB, 92), police(FB, 84), police(FR, 52)
    for txt, f, y, c in [("Tresseuses", f1, 790, "white"), ("du Cameroun", f1, 895, "white")]:
        d.text(((W - d.textlength(txt, font=f)) / 2, y), txt, font=f, fill=c)
    url = "tresseuses237.com"; w = d.textlength(url, font=f2)
    d.rounded_rectangle(((W - w) / 2 - 50, 1090, (W + w) / 2 + 50, 1230), 34, fill=OR)
    d.text(((W - w) / 2, 1103), url, font=f2, fill=ENCRE)
    for txt, y in [("Inscription gratuite", 1300), ("Plus de visibilité, plus de clientes", 1375)]:
        d.text(((W - d.textlength(txt, font=f3)) / 2, y), txt, font=f3, fill=CREME)
    img.convert("RGB").save(chemin)

# --- 3. Fabrication des images ---
for i, (_, _, t) in enumerate(SOUS_TITRES): sous_titre(t, f"{OV}/st{i:02d}.png")
bandeau("Tresseuses, écoutez ça !", f"{OV}/accroche.png", taille=72)
bandeau("Premium offert aux 75 premières", f"{OV}/offre.png", taille=58)
bandeau("tresseuses237.com", f"{OV}/url.png", fond=VERT, encre=(255, 255, 255), taille=82)
bandeau("Fondateur de Tresseuses du Cameroun", f"{OV}/fondateur.png", fond=(255, 255, 255), encre=VERT, taille=46)
carte_site(f"{SITE}/accueil.png", f"{OV}/i_accueil.png", "tresseuses237.com", crop=(0, 0, 1170, 2050))
carte_site(f"{SITE}/inscription.png", f"{OV}/i_inscription.png", "Inscription gratuite", crop=(0, 560, 1170, 2290))
carte_site(f"{SITE}/contact.png", f"{OV}/i_whatsapp.png", "Contact direct sur WhatsApp", crop=(0, 0, 1074, 310), largeur=1000)
carte_site("/home/user/github/tresseuses/marketing/espace-premium.png", f"{OV}/i_premium.png", "En tête des résultats", crop=(0, 0, 716, 370), largeur=1000)
ecran_fin(f"{OV}/fin.png")

# --- 4. Graphismes : (fichier, début brut, fin brut, y) ; y=None = plein écran ---
GRAPH = [
    ("accroche.png", 0.85, 4.05, 250),
    ("fondateur.png", 7.29, 9.38, 250),
    ("i_accueil.png", 14.55, 16.95, None),
    ("i_inscription.png", 16.95, 20.00, None),
    ("i_whatsapp.png", 27.40, 29.24, None),
    ("offre.png", 36.03, 40.38, 250),
    ("i_premium.png", 40.83, 43.78, None),
    ("url.png", 48.40, 51.50, 250),
]

# --- 5. Filtre ffmpeg ---
parts, vlab, alab = [], [], []
for i, (a, b) in enumerate(GARDE):
    # un plan sur deux légèrement plus serré : les coupes deviennent des « zooms »
    crop = "crop=855:1520:112:200" if i % 2 == 0 else "crop=760:1351:160:372"
    parts.append(f"[0:v]trim={a}:{b},setpts=PTS-STARTPTS,{crop},scale={W}:{H}:flags=lanczos,setsar=1,fps=30[v{i}]")
    parts.append(f"[0:a]atrim={a}:{b},asetpts=PTS-STARTPTS,afade=t=in:d=0.02,afade=t=out:st={b-a-0.03:.3f}:d=0.03[a{i}]")
    vlab.append(f"[v{i}]"); alab.append(f"[a{i}]")
parts.append(f"{''.join(v + a for v, a in zip(vlab, alab))}concat=n={len(GARDE)}:v=1:a=1[vc][ac]")
parts.append(f"[vc]tpad=stop_mode=clone:stop_duration={FIN}[vb]")
parts.append(f"[ac]apad=pad_dur={FIN},highpass=f=80,lowpass=f=12000,afftdn=nr=18:nf=-38:tn=1,agate=threshold=0.012:ratio=2:attack=5:release=200,acompressor=threshold=-20dB:ratio=3:attack=5:release=120,loudnorm=I=-16:TP=-2:LRA=9,asplit[voix][cle]")
parts.append("[cle]apad=whole_dur={T:.3f}[clep]".format(T=TOTAL))
MUSIQUE = None  # index fixé plus bas
parts.append("[MUS:a]atrim=0:{T:.3f},asetpts=PTS-STARTPTS,volume=-20dB,afade=t=in:d=1.0,"
             "volume='if(gte(t,{D:.3f}),4,1)':eval=frame,afade=t=out:st={F:.3f}:d=1.5[mus]".format(T=TOTAL, D=DUREE_VISAGE, F=TOTAL - 1.5))
parts.append("[mus][clep]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=350[musd]")
parts.append("[voix][musd]amix=inputs=2:duration=longest:normalize=0,apad=whole_dur={T:.3f},atrim=0:{T:.3f},loudnorm=I=-14:TP=-1.5:LRA=11[aout]".format(T=TOTAL))

entrees = []
def ajoute(png): entrees.extend(["-loop", "1", "-framerate", "30", "-i", png]); return len(entrees) // 6
cur = "vb"; n = 0
def couche(png, t0, t1, y, fade=0.18):
    global cur, n
    k = ajoute(png); n += 1
    d = t1 - t0
    parts.append(f"[{k}:v]format=rgba,trim=0:{d + 0.01:.3f},setpts=PTS-STARTPTS+{t0:.3f}/TB,"
                 f"fade=t=in:st={t0:.3f}:d={fade}:alpha=1,fade=t=out:st={t1 - fade:.3f}:d={fade}:alpha=1[g{n}]")
    pos = "0:0" if y is None else f"0:{y}"
    parts.append(f"[{cur}][g{n}]overlay={pos}:eof_action=pass:enable='between(t,{t0:.3f},{t1:.3f})'[o{n}]")
    cur = f"o{n}"

for f, a, b, y in GRAPH: couche(f"{OV}/{f}", t_out(a), t_out(b), y, fade=0.001 if y is None else 0.18)
for i, (a, b, _) in enumerate(SOUS_TITRES): couche(f"{OV}/st{i:02d}.png", t_out(a), t_out(b), 1420, fade=0.06)
couche(f"{OV}/fin.png", DUREE_VISAGE, TOTAL, None, fade=0.3)
parts.append(f"[{cur}]format=yuv420p[vout]")

k_mus = 1 + len(entrees) // 6
open(f"{BASE}/work/filtre.txt", "w").write(";\n".join(parts).replace("[MUS:a]", f"[{k_mus}:a]"))
cmd = ["ffmpeg", "-v", "error", "-y", "-i", SRC, *entrees, "-i", f"{ICI}/musique.wav", "-filter_complex_script", f"{BASE}/work/filtre.txt",
       "-map", "[vout]", "-map", "[aout]", "-t", f"{TOTAL:.3f}", "-r", "30",
       "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-profile:v", "high", "-pix_fmt", "yuv420p",
       "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-movflags", "+faststart", f"{OUT}/presentation.mp4"]
subprocess.run(cmd, check=True)
print("durée :", round(TOTAL, 2), "s")
