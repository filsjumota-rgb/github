"""Montage vidéo « Gemini 4 Live Translate » (9:16, 1080x1920, 30 i/s).

- recadrage qui supprime le filigrane « Made with Teleprompter.com »
- vitesse x1.2 (même découpe que audio.py)
- alternance plein écran / carte arrondie sur fond clair (style de la vidéo de référence)
- sous-titres courts avec un mot mis en valeur, cartes d'information animées

Usage : python3 montage.py <source.mp4> <dossier_travail> [--preview t1,t2,...]
"""
import json, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

SRC, WD = sys.argv[1], sys.argv[2]
PREVIEW = [float(x) for x in sys.argv[sys.argv.index("--preview") + 1].split(",")] if "--preview" in sys.argv else None
T0, T1, SPEED, FPS, W, H = 3.9, 52.2, 1.2, 30, 1080, 1920
DUR = (T1 - T0) / SPEED
NF = int(round(DUR * FPS))
CROP = "crop=844:1500:58:200,scale=1080:1920"      # enlève le filigrane (haut et bas)

BG = (238, 240, 244); INK = (22, 24, 33); MUTED = (110, 116, 130)
ACC = (47, 91, 255); YEL = (255, 214, 64)
FD = "/usr/share/fonts/opentype/inter/"
def font(name, size): return ImageFont.truetype(FD + name, size)
F_CAP, F_CAPI = font("InterDisplay-ExtraBold.otf", 72), font("InterDisplay-ExtraBoldItalic.otf", 72)

# ---------- texte prononcé, découpé en sous-titres (le mot entre * est mis en valeur) ----------
PHRASES = [  # (sous-titres, mise en page)
    (["Tu peux maintenant", "parler à un client *chinois*…"], "full"),
    (["sans parler *chinois.*"], "full"),
    (["Cette semaine, Google a lancé", "*Gemini 4* Live Translate"], "gemini"),
    (["la traduction vocale *en direct*", "dans plus de *70 langues*"], "langues"),
    (["Tu parles en *français*,", "ton client entend la traduction", "presque *tout de suite*"], "full"),
    (["moins de *2 secondes* d'attente", "contre plus de 3 avant"], "vitesse"),
    (["Où la trouver ?", "Dans l'appli *Google Traduction*", "sur Android et iPhone", "avec *n'importe quels* écouteurs"], "appli"),
    (["Le déploiement est en cours :", "*mets l'appli à jour*"], "maj"),
    (["Pour ton *business* :", "négocier avec un *fournisseur* étranger"], "business"),
    (["répondre à un client *anglophone*", "vendre tes services *à l'international*"], "business"),
    (["Fais un *test*", "avant un vrai rendez-vous"], "full"),
    (["*Abonne-toi* :", "chaque *lundi*, l'actu IA", "utile pour ton business"], "abo"),
]
SPEECH0, SPEECH1 = 4.10, 51.69
PAUSES = [(7.40, 7.82), (9.51, 9.91), (11.31, 11.66), (15.61, 16.00), (16.48, 17.24), (20.59, 21.12),
          (24.19, 24.50), (26.98, 27.27), (31.43, 31.77), (32.99, 33.90), (34.85, 35.13), (36.96, 37.26),
          (40.26, 40.63), (42.83, 43.14), (45.85, 46.49)]

def speech_time(frac):
    """Position (s, temps source) d'une fraction du texte, en ne comptant que les moments parlés."""
    total = (SPEECH1 - SPEECH0) - sum(b - a for a, b in PAUSES)
    left, t = frac * total, SPEECH0
    for a, b in PAUSES + [(SPEECH1, SPEECH1)]:
        if left <= a - t: return t + left
        left -= a - t; t = b
    return SPEECH1

def snap(t, d=1.0):
    best = min(PAUSES, key=lambda p: abs((p[0] + p[1]) / 2 - t))
    m = (best[0] + best[1]) / 2
    return m if abs(m - t) < d else t

clean = lambda s: s.replace("*", "")
lens = [sum(len(clean(c)) + 1 for c in caps) for caps, _ in PHRASES]
tot = sum(lens); acc = 0; bounds = [SPEECH0]
for L in lens:
    acc += L
    raw = speech_time(acc / tot) if acc < tot else SPEECH1
    sn = snap(raw)
    bounds.append(sn if sn > bounds[-1] + 1.0 else max(raw, bounds[-1] + 1.0))
out = lambda ts: max(0.0, (ts - T0) / SPEED)          # temps source -> temps montage
CAPS, SEGS = [], []
for i, (caps, lay) in enumerate(PHRASES):
    a, b = bounds[i], bounds[i + 1]
    SEGS.append((out(a), out(b), lay))
    cl = [len(clean(c)) + 1 for c in caps]; x = a
    for c, L in zip(caps, cl):
        y = x + (b - a) * L / sum(cl); CAPS.append((out(x), out(y), c)); x = y
SEGS[0] = (0.0, SEGS[0][1], SEGS[0][2]); SEGS[-1] = (SEGS[-1][0], DUR, SEGS[-1][2])
CAPS[-1] = (CAPS[-1][0], DUR, CAPS[-1][2])
json.dump({"segs": SEGS, "caps": CAPS}, open(f"{WD}/timing.json", "w"), ensure_ascii=False, indent=1)

# ---------- éléments graphiques ----------
def ease(x): x = min(1, max(0, x)); return 1 - (1 - x) ** 3
def back(x):
    x = min(1, max(0, x)); c = 1.6; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2

def caption_img(text, on_light=False):
    parts = []
    for k, chunk in enumerate(text.split("*")):
        if chunk: parts.append((chunk, k % 2 == 1))
    widths = [ImageDraw.Draw(Image.new("L", (1, 1))).textlength(p, font=F_CAPI if hl else F_CAP) for p, hl in parts]
    w = int(sum(widths)) + 40; h = 110
    if w > 1000:  # trop long : réduire
        sc = 1000 / w
    else: sc = 1
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0)); d = ImageDraw.Draw(img)
    x = 20
    for (p, hl), pw in zip(parts, widths):
        d.text((x, 14), p, font=F_CAPI if hl else F_CAP, fill=(YEL if hl else (255, 255, 255)) + (255,),
               stroke_width=0)
        x += pw
    sh = Image.new("RGBA", (w, h), (0, 0, 0, 0)); sh.putalpha(img.getchannel("A").filter(ImageFilter.GaussianBlur(10)).point(lambda v: int(v * .85)))
    base = Image.new("RGBA", (w, h), (0, 0, 0, 0)); base.alpha_composite(sh, (0, 4)); base.alpha_composite(img)
    if sc < 1: base = base.resize((int(w * sc), int(h * sc)), Image.LANCZOS)
    return base

def card(w, h, r=44, fill=(255, 255, 255)):
    im = Image.new("RGBA", (w + 80, h + 80), (0, 0, 0, 0))
    sh = Image.new("L", im.size, 0); ImageDraw.Draw(sh).rounded_rectangle((40, 52, 40 + w, 52 + h), r, fill=60)
    im.putalpha(sh.filter(ImageFilter.GaussianBlur(18)))
    ImageDraw.Draw(im).rounded_rectangle((40, 40, 40 + w, 40 + h), r, fill=fill + (255,))
    return im

def pill(text, f, fg, bg, pad=(34, 18)):
    tw = ImageDraw.Draw(Image.new("L", (1, 1))).textlength(text, font=f)
    a, b = f.getbbox(text)[1], f.getbbox(text)[3]
    im = Image.new("RGBA", (int(tw) + pad[0] * 2, (b - a) + pad[1] * 2), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle((0, 0, im.width - 1, im.height - 1), im.height // 2, fill=bg)
    d.text((pad[0], pad[1] - a), text, font=f, fill=fg); return im

def center_text(d, y, text, f, fill, W0):
    d.text(((W0 - d.textlength(text, font=f)) / 2, y), text, font=f, fill=fill)

CW, CH = 900, 620                        # carte d'information (haut de l'écran)
def info_card(kind, p):
    """Carte d'information ; p = avancement 0..1 dans la séquence (pour les animations internes)."""
    im = card(CW, CH); d = ImageDraw.Draw(im); ox, oy = 40, 40
    if kind == "gemini":
        im.alpha_composite(pill("NOUVEAU · CETTE SEMAINE", font("Inter-Bold.otf", 30), (255, 255, 255), ACC), (ox + 60, oy + 70))
        d.text((ox + 60, oy + 170), "Gemini 4", font=font("InterDisplay-Black.otf", 150), fill=INK)
        d.text((ox + 60, oy + 350), "Live Translate", font=font("InterDisplay-BoldItalic.otf", 96), fill=ACC)
        d.text((ox + 60, oy + 490), "Traduction vocale en direct · Google", font=font("Inter-Medium.otf", 36), fill=MUTED)
    elif kind == "langues":
        n = int(round(70 * ease(p * 2.2)))
        center_text(d, oy + 70, f"{n}+", font("InterDisplay-Black.otf", 260), ACC, CW + 80)
        center_text(d, oy + 380, "langues", font("InterDisplay-Bold.otf", 84), INK, CW + 80)
        center_text(d, oy + 500, "traduites en direct, à la voix", font("Inter-Medium.otf", 38), MUTED, CW + 80)
    elif kind == "vitesse":
        d.text((ox + 60, oy + 60), "Temps d'attente", font=font("InterDisplay-Bold.otf", 64), fill=INK)
        fl, fb = font("Inter-SemiBold.otf", 38), font("InterDisplay-Black.otf", 64)
        g = ease(p * 2.5)
        d.text((ox + 60, oy + 190), "Avant", font=fl, fill=MUTED)
        d.rounded_rectangle((ox + 60, oy + 250, ox + 60 + int(600 * g), oy + 330), 40, fill=(206, 210, 220))
        d.text((ox + 690, oy + 255), "+3 s", font=fb, fill=MUTED)
        g2 = ease(p * 2.5 - .5)
        d.text((ox + 60, oy + 380), "Gemini 4", font=fl, fill=ACC)
        d.rounded_rectangle((ox + 60, oy + 440, ox + 60 + max(80, int(360 * g2)), oy + 520), 40, fill=ACC)
        d.text((ox + 690, oy + 445), "< 2 s", font=fb, fill=ACC)
    elif kind == "appli":
        # 1) l'appli (icône + nom)  2) les deux téléphones montent  3) les écouteurs apparaissent
        q = ease((p - .45) / .09)                       # passage aux téléphones
        if q < 1:
            la = Image.new("RGBA", im.size, (0, 0, 0, 0)); dl = ImageDraw.Draw(la)
            dl.text((ox + 60, oy + 60), "Où la trouver ?", font=font("Inter-SemiBold.otf", 40), fill=MUTED)
            dl.text((ox + 60, oy + 150), "Google", font=font("InterDisplay-Black.otf", 104), fill=INK)
            dl.text((ox + 60, oy + 270), "Traduction", font=font("InterDisplay-Black.otf", 104), fill=ACC)
            dl.text((ox + 60, oy + 440), "Mets l'appli à jour pour l'avoir", font=font("Inter-Medium.otf", 36), fill=MUTED)
            k = back((p - .15) / .1)
            if k > 0:
                ic = APP_ICON.resize((max(1, int(230 * k)),) * 2, Image.LANCZOS)
                la.alpha_composite(ic, (ox + 770 - ic.width // 2, oy + 250 - ic.height // 2))
            if q > 0: la.putalpha(la.getchannel("A").point(lambda v: int(v * (1 - q))))
            im.alpha_composite(la)
        if q > 0:
            lay2 = Image.new("RGBA", im.size, (0, 0, 0, 0)); dl = ImageDraw.Draw(lay2)
            fl = font("InterDisplay-Bold.otf", 44)
            for k, (ph, cx, lab) in enumerate([(PHONE_I, 250, "iPhone"), (PHONE_A, 730, "Android")]):
                g = back((p - .45 - .05 * k) / .12)
                y = oy + 40 + int((1 - g) * 600)
                lay2.alpha_composite(ph, (cx - ph.width // 2, y))
                tw = dl.textlength(lab, font=fl)
                dl.text((cx - tw / 2, y + ph.height + 4), lab, font=fl, fill=INK)
            g = back((p - .68) / .1)
            if g > 0:
                hp = sticker(emoji("🎧", int(190 * g)), 8)
                lay2.alpha_composite(hp, (490 - hp.width // 2, oy + 230 - hp.height // 2))
                if g > .6:
                    pi = pill("Tous écouteurs", font("Inter-Bold.otf", 30), (255, 255, 255), ACC, pad=(24, 14))
                    lay2.alpha_composite(pi, (490 - pi.width // 2, oy + 360))
            m = Image.new("L", im.size, 0); ImageDraw.Draw(m).rounded_rectangle((40, 40, 40 + CW, 40 + CH), 44, fill=255)
            lay2.putalpha(Image.fromarray(np.minimum(np.array(lay2.getchannel("A")), np.array(m))))
            im.alpha_composite(lay2)
    elif kind == "business":
        d.text((ox + 60, oy + 60), "Pour ton business", font=font("InterDisplay-Bold.otf", 70), fill=INK)
        rows = ["Négocier avec un fournisseur", "Répondre à un client anglophone", "Vendre à l'international"]
        fr = font("Inter-SemiBold.otf", 42)
        for k, lab in enumerate(rows):
            if p * 3.2 > k:
                y = oy + 200 + k * 130
                d.ellipse((ox + 60, y, ox + 130, y + 70), fill=ACC)
                d.line((ox + 78, y + 37, ox + 92, y + 50, ox + 114, y + 22), fill=(255, 255, 255), width=8, joint="curve")
                d.text((ox + 160, y + 10), lab, font=fr, fill=INK)
    elif kind == "abo":
        center_text(d, oy + 70, "Chaque lundi", font("InterDisplay-Black.otf", 104), INK, CW + 80)
        center_text(d, oy + 200, "l'actu IA utile pour ton business", font("Inter-Medium.otf", 40), MUTED, CW + 80)
        s = 1 + .05 * np.sin(p * 18) * (p > .3)
        b = pill("Abonne-toi", font("InterDisplay-Black.otf", 84), (255, 255, 255), (230, 40, 40), pad=(80, 40))
        bw, bh = int(b.width * s), int(b.height * s); b = b.resize((bw, bh), Image.LANCZOS)
        im.alpha_composite(b, ((CW + 80 - bw) // 2, oy + 330 + (b.height - bh) // 2))
    return im

def toast(text):
    f = font("Inter-Bold.otf", 40); t = pill("  " + text, f, INK, (255, 255, 255), pad=(40, 26))
    im = Image.new("RGBA", (t.width + 40, t.height + 40), (0, 0, 0, 0))
    sh = Image.new("L", im.size, 0); ImageDraw.Draw(sh).rounded_rectangle((20, 26, 20 + t.width, 26 + t.height), t.height // 2, fill=90)
    im.putalpha(sh.filter(ImageFilter.GaussianBlur(14))); im.alpha_composite(t, (20, 20))
    ImageDraw.Draw(im).ellipse((48, 20 + t.height // 2 - 12, 72, 20 + t.height // 2 + 12), fill=ACC)
    return im

# ---------- autocollants : drapeaux, téléphones, écouteurs, fournisseur ----------
F_EMO = ImageFont.truetype("/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf", 109)
F_CJK = "/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc"
_emo = {}
def emoji(ch, size):
    if ch not in _emo:
        im = Image.new("RGBA", (400, 200), (0, 0, 0, 0))
        ImageDraw.Draw(im).text((20, 20), ch, font=F_EMO, embedded_color=True)
        _emo[ch] = im.crop(im.getbbox())
    e = _emo[ch]; size = max(2, size)
    return e.resize((size, max(1, int(e.height * size / e.width))), Image.LANCZOS)

def sticker(img, b=12):
    """Contour blanc + ombre douce, façon autocollant."""
    pad = b + 24
    a = Image.new("L", (img.width + 2 * pad, img.height + 2 * pad), 0); a.paste(img.getchannel("A"), (pad, pad))
    ring = a.filter(ImageFilter.MaxFilter(2 * (b // 2) + 1)).filter(ImageFilter.MaxFilter(2 * (b // 2) + 1))
    out = Image.new("RGBA", a.size, (0, 0, 0, 0))
    sh = Image.new("RGBA", a.size, (0, 0, 0, 0)); sh.putalpha(ring.filter(ImageFilter.GaussianBlur(10)).point(lambda v: int(v * .35)))
    out.alpha_composite(sh, (0, 6))
    wh = Image.new("RGBA", a.size, (255, 255, 255, 0)); wh.putalpha(ring); out.alpha_composite(wh)
    out.alpha_composite(img, (pad, pad)); return out

def bubble(text, size=56, fg=INK, bg=(255, 255, 255), tail="left", cjk=False):
    f = ImageFont.truetype(F_CJK, size) if cjk else font("InterDisplay-ExtraBold.otf", size)
    tw = ImageDraw.Draw(Image.new("L", (1, 1))).textlength(text, font=f); bb = f.getbbox(text)
    w, h = int(tw) + 70, (bb[3] - bb[1]) + 50
    im = Image.new("RGBA", (w + 40, h + 70), (0, 0, 0, 0))
    sh = Image.new("L", im.size, 0); ds = ImageDraw.Draw(sh)
    ds.rounded_rectangle((20, 26, 20 + w, 26 + h), 34, fill=80); im.putalpha(sh.filter(ImageFilter.GaussianBlur(12)))
    d = ImageDraw.Draw(im); d.rounded_rectangle((20, 20, 20 + w, 20 + h), 34, fill=bg)
    tx = 20 + 50 if tail == "left" else 20 + w - 50
    d.polygon([(tx - 18, 20 + h - 2), (tx + 18, 20 + h - 2), (tx - 6 if tail == "left" else tx + 6, 20 + h + 34)], fill=bg)
    d.text((20 + 35, 20 + 25 - bb[1]), text, font=f, fill=fg); return im

def phone(kind, w=230):
    """Téléphone dessiné (pas de logo) : iPhone avec îlot, Android avec caméra ronde."""
    h = int(w * 2.04); r = int(w * (.2 if kind == "i" else .13))
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle((0, 0, w - 1, h - 1), r, fill=(196, 200, 208) if kind == "i" else (52, 56, 64))
    d.rounded_rectangle((5, 5, w - 6, h - 6), r - 4, fill=(18, 19, 24))
    bz = 13; d.rounded_rectangle((bz, bz, w - bz, h - bz), r - 10, fill=(246, 247, 250))
    if kind == "i": d.rounded_rectangle((w // 2 - 38, bz + 12, w // 2 + 38, bz + 36), 12, fill=(18, 19, 24))
    else: d.ellipse((w // 2 - 11, bz + 13, w // 2 + 11, bz + 35), fill=(18, 19, 24))
    d.text((bz + 18, bz + 56), "Traduction", font=font("Inter-Bold.otf", 22), fill=MUTED)
    b1 = bubble("Bonjour !", 26, (255, 255, 255), ACC, "right"); b1 = b1.resize((int(b1.width * .9), int(b1.height * .9)), Image.LANCZOS)
    b2 = bubble("你好！", 28, INK, (226, 230, 240), "left", cjk=True)
    im.alpha_composite(b1, (w - b1.width - 4, bz + 100)); im.alpha_composite(b2, (6, bz + 100 + b1.height + 10))
    d.ellipse((w // 2 - 30, h - bz - 90, w // 2 + 30, h - bz - 30), fill=ACC)       # bouton micro
    d.rounded_rectangle((w // 2 - 7, h - bz - 76, w // 2 + 7, h - bz - 52), 7, fill=(255, 255, 255))
    d.arc((w // 2 - 14, h - bz - 66, w // 2 + 14, h - bz - 42), 0, 180, fill=(255, 255, 255), width=4)
    return im

def app_icon(s=230):
    """Icône générique de traduction (ce n'est pas le logo officiel)."""
    im = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    g = np.linspace(0, 1, s)[:, None]
    col = (np.array(ACC)[None, None, :] * (1 - g[..., None]) + np.array((126, 72, 255))[None, None, :] * g[..., None])
    grad = Image.fromarray(np.broadcast_to(col, (s, s, 3)).astype(np.uint8)).convert("RGBA")
    m = Image.new("L", (s, s), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, s - 1, s - 1), int(s * .23), fill=255)
    im.paste(grad, (0, 0), m)
    a = bubble("Aa", 52, INK, (255, 255, 255), "left"); b = bubble("文", 52, INK, YEL, "right", cjk=True)
    im.alpha_composite(a.resize((int(a.width * .9), int(a.height * .9))), (8, 20))
    im.alpha_composite(b.resize((int(b.width * .9), int(b.height * .9))), (s - int(b.width * .9) - 8, s - int(b.height * .9) - 10))
    return sticker(im, 10)

APP_ICON = app_icon(); PHONE_I = phone("i"); PHONE_A = phone("a")
FLAG = lambda ch, s: sticker(emoji(ch, s), 14)

# (début, fin, image, centre x, centre y, angle)
STICKERS = [
    (1.35, 3.92, FLAG("🇨🇳", 320), 540, 360, -5),
    (1.75, 3.92, bubble("你好 !", 70, tail="left", cjk=True), 790, 230, 4),
    (3.09, 3.92, sticker(emoji("🤯", 150), 10), 260, 230, -10),
    (9.92, 15.21, FLAG("🇫🇷", 240), 250, 420, -6),
    (10.30, 15.21, bubble("Bonjour !", 54, tail="left"), 300, 230, -3),
    (11.50, 15.21, FLAG("🇨🇳", 240), 830, 420, 6),
    (11.90, 15.21, bubble("你好！", 60, (255, 255, 255), ACC, "right", cjk=True), 790, 230, 3),
    (13.70, 15.21, sticker(emoji("⚡", 120), 10), 540, 400, 0),
    # fournisseur à l'étranger
    (28.63, 30.45, sticker(emoji("🏭", 230), 12), 165, 1010, -8),
    (28.85, 30.45, sticker(emoji("🚢", 230), 12), 915, 1160, 7),
    (29.10, 30.45, sticker(emoji("📦", 160), 12), 175, 1290, 6),
    (29.30, 30.45, FLAG("🇨🇳", 150), 925, 925, -6),
    # client anglophone / international
    (30.45, 32.21, FLAG("🇬🇧", 200), 165, 1010, -8),
    (30.65, 32.21, FLAG("🇺🇸", 200), 915, 1040, 7),
    (30.85, 32.21, sticker(emoji("🤝", 170), 12), 180, 1280, 5),
    (32.21, 34.31, sticker(emoji("🌍", 240), 12), 910, 1060, 6),
    (32.40, 34.31, sticker(emoji("✈️", 170), 12), 170, 1050, -10),
    (32.60, 34.31, sticker(emoji("📦", 150), 12), 175, 1290, 6),
]

def draw_stickers(canvas, t):
    for k, (a, b, img, cx, cy, ang) in enumerate(STICKERS):
        if not (a <= t < b): continue
        s = back((t - a) / .35) * (1 - ease((t - (b - .15)) / .15))
        if s <= .02: continue
        bob = 7 * np.sin(2 * np.pi * (.7 * t + k * .37)); rot = ang + 2.5 * np.sin(2 * np.pi * (.5 * t + k * .21))
        im = img.resize((max(1, int(img.width * s)), max(1, int(img.height * s))), Image.BILINEAR)
        im = im.rotate(rot, expand=True, resample=Image.BICUBIC)
        x, y = int(cx - im.width / 2), int(cy + bob - im.height / 2)
        im = im.crop((max(0, -x), max(0, -y), im.width, im.height)); canvas.alpha_composite(im, (max(0, x), max(0, y)))

CAP_IMGS = {c: caption_img(c) for _, _, c in CAPS}
TOAST = toast("Mets l'appli à jour")

# rectangle source (dans l'image recadrée) et destination à l'écran, selon la mise en page
FULL = ((0, 0, W, H), (0, 0, W, H), 0)
CARD = ((0, 330, W, 1530), (150, 860, 930, 1727), 56)   # visage + buste dans une carte arrondie
def layout_rect(lay): return FULL if lay in ("full", "maj") else CARD

def lerp(a, b, t): return tuple(int(x + (y - x) * t) for x, y in zip(a, b))
TR = .38   # durée des transitions

def state(t):
    i = next(k for k, s in enumerate(SEGS) if t < s[1] or k == len(SEGS) - 1)
    a, b, lay = SEGS[i]
    cur = layout_rect(lay); prev = layout_rect(SEGS[i - 1][2]) if i else cur
    g = ease((t - a) / TR) if prev != cur else 1
    src = lerp(prev[0], cur[0], g); dst = lerp(prev[1], cur[1], g); r = int(prev[2] + (cur[2] - prev[2]) * g)
    return i, a, b, lay, src, dst, r, g

def render(t, frame):
    i, a, b, lay, src, dst, r, g = state(t)
    canvas = Image.new("RGBA", (W, H), BG + (255,))
    # légère respiration (zoom lent) pour garder du mouvement
    z = 1 + .03 * ((t - a) / max(.1, b - a))
    sx0, sy0, sx1, sy1 = src; cx, cy = (sx0 + sx1) / 2, (sy0 + sy1) / 2
    hw, hh = (sx1 - sx0) / 2 / z, (sy1 - sy0) / 2 / z
    crop = frame.crop((int(cx - hw), int(cy - hh), int(cx + hw), int(cy + hh)))
    dw, dh = dst[2] - dst[0], dst[3] - dst[1]
    pic = crop.resize((dw, dh), Image.BILINEAR).convert("RGBA")
    if r:
        m = Image.new("L", (dw, dh), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, dw - 1, dh - 1), r, fill=255)
        pic.putalpha(m)
        sh = Image.new("RGBA", (dw + 120, dh + 120), (0, 0, 0, 0))
        sm = Image.new("L", sh.size, 0); ImageDraw.Draw(sm).rounded_rectangle((60, 75, 60 + dw, 75 + dh), r, fill=70)
        sh.putalpha(sm.filter(ImageFilter.GaussianBlur(22))); canvas.alpha_composite(sh, (dst[0] - 60, dst[1] - 60))
    canvas.alpha_composite(pic, (dst[0], dst[1]))
    # carte d'information
    if layout_rect(lay) is CARD:
        j = i
        while j > 0 and SEGS[j - 1][2] == lay: j -= 1
        k2 = i
        while k2 + 1 < len(SEGS) and SEGS[k2 + 1][2] == lay: k2 += 1
        ba, bb = SEGS[j][0], SEGS[k2][1]
        p = (t - ba) / max(.1, bb - ba)
        first = t - ba
        k = back((first - .12) / .45); al = ease((first - .1) / .25)
        if al > 0:
            im = info_card(lay, p)
            s = .86 + .14 * k; iw, ih = int(im.width * s), int(im.height * s)
            im = im.resize((iw, ih), Image.BILINEAR)
            if al < 1: im.putalpha(im.getchannel("A").point(lambda v: int(v * al)))
            canvas.alpha_composite(im, ((W - iw) // 2, 150 + (im.height - ih) // 2 + int((1 - k) * 40)))
    if lay == "maj":
        k = back((t - a - .2) / .45)
        if k > 0: canvas.alpha_composite(TOAST, ((W - TOAST.width) // 2, int(160 - 220 * (1 - k))))
    draw_stickers(canvas, t)
    # sous-titre
    for ca, cb, c in CAPS:
        if ca <= t < cb:
            im = CAP_IMGS[c]; k = back((t - ca) / .22)
            if layout_rect(lay) is CARD and im.width > 760: im = im.resize((760, int(im.height * 760 / im.width)), Image.LANCZOS)
            s = .8 + .2 * k; iw, ih = max(1, int(im.width * s)), max(1, int(im.height * s))
            im = im.resize((iw, ih), Image.BILINEAR)
            y = 1500 if layout_rect(lay) is FULL else 1560
            canvas.alpha_composite(im, ((W - iw) // 2, y - ih // 2)); break
    return canvas.convert("RGB")

# ---------- rendu ----------
vf = f"trim={T0}:{T1},setpts=(PTS-STARTPTS)/{SPEED},fps={FPS},{CROP},eq=saturation=1.05:contrast=1.03"
dec = subprocess.Popen(["ffmpeg", "-v", "error", "-i", SRC, "-an", "-vf", vf, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
                       stdout=subprocess.PIPE)
if PREVIEW is None:
    enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
                            "-r", str(FPS), "-i", "-", "-i", f"{WD}/mix.wav", "-map", "0:v", "-map", "1:a",
                            "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p",
                            "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart",
                            f"{WD}/gemini4-final.mp4"], stdin=subprocess.PIPE)
want = sorted(int(x * FPS) for x in PREVIEW) if PREVIEW else None
shots = []
for n in range(NF):
    raw = dec.stdout.read(W * H * 3)
    if len(raw) < W * H * 3: break
    if want is not None and n not in want:
        if n > want[-1]: break
        continue
    frame = Image.frombuffer("RGB", (W, H), raw)
    out_img = render(n / FPS, frame)
    if want is not None: shots.append(out_img.resize((270, 480)))
    else: enc.stdin.write(out_img.tobytes())
dec.kill()
if want is not None:
    cols = 6; rows = (len(shots) + cols - 1) // cols
    sheet = Image.new("RGB", (270 * cols, 480 * rows), (0, 0, 0))
    for k, s in enumerate(shots): sheet.paste(s, ((k % cols) * 270, (k // cols) * 480))
    sheet.save(f"{WD}/preview.png")
else:
    enc.stdin.close(); enc.wait()
print("ok", NF, "images")
