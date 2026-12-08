"""Couvertures de la vidéo « Traduit » dans le style du modèle : fond bleu profond avec halos,
grand titre blanc, sous-titre espacé entre deux traits, icône 3D, bandeau en bas.
(Ni logo Google/Gemini, ni coordonnées du modèle : seulement le style.)

Usage : python3 couverture.py <image_de_la_video.png> <dossier_sortie>
"""
import sys, numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

PHOTO, OUT = sys.argv[1], sys.argv[2]
FD = "/usr/share/fonts/opentype/inter/"
def font(n, s): return ImageFont.truetype(FD + n, s)
CJK = "/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc"
EMO = ImageFont.truetype("/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf", 109)
WHITE, YEL, BLUE = (255, 255, 255), (255, 214, 64), (47, 91, 255)

def emoji(ch, size):
    im = Image.new("RGBA", (400, 200), (0, 0, 0, 0)); ImageDraw.Draw(im).text((20, 20), ch, font=EMO, embedded_color=True)
    im = im.crop(im.getbbox()); return im.resize((size, int(im.height * size / im.width)), Image.LANCZOS)

def sparkle(size, color=(255, 255, 255, 255)):
    """Étoile à 4 branches (courbe astroïde)."""
    im = Image.new("RGBA", (size, size), (0, 0, 0, 0)); c = size / 2
    t = np.linspace(0, 2 * np.pi, 400)
    pts = [(c + c * np.cos(a) ** 3 * .98, c + c * np.sin(a) ** 3 * .98) for a in t]
    ImageDraw.Draw(im).polygon(pts, fill=color); return im

def background(w, h, cx, cy):
    y, x = np.mgrid[0:h, 0:w].astype(float)
    r = np.sqrt(((x - cx) / w) ** 2 + ((y - cy) / h) ** 2)
    k = np.clip(1 - r * 1.6, 0, 1)[..., None]
    deep, glow = np.array([3, 8, 52]), np.array([18, 60, 235])
    img = Image.fromarray((deep * (1 - k) + glow * k).astype(np.uint8)).convert("RGBA")
    lay = Image.new("RGBA", (w, h), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    rng = np.random.default_rng(3)
    for _ in range(14):   # halos lumineux (bokeh)
        bx, by, br = rng.uniform(0, w), rng.uniform(0, h), rng.uniform(.03, .09) * w
        d.ellipse((bx - br, by - br, bx + br, by + br), fill=(70, 130, 255, int(rng.uniform(40, 110))))
    lay = lay.filter(ImageFilter.GaussianBlur(w * .012))
    big = sparkle(int(w * .42), (90, 120, 255, 70)).filter(ImageFilter.GaussianBlur(w * .01))
    lay.alpha_composite(big, (int(w * .72), int(h * .18)))
    img.alpha_composite(lay); return img

def fit(text, fname, maxw, size):
    while ImageDraw.Draw(Image.new("L", (1, 1))).textlength(text, font=font(fname, size)) > maxw: size -= 2
    return font(fname, size)

def glow_text(canvas, xy, parts, f, anchor_w=None):
    """parts = [(texte, couleur)] ; texte blanc avec halo doux."""
    d0 = ImageDraw.Draw(canvas); total = sum(d0.textlength(t, font=f) for t, _ in parts)
    x, y = xy
    if anchor_w is not None: x = (anchor_w - total) / 2
    lay = Image.new("RGBA", canvas.size, (0, 0, 0, 0)); d = ImageDraw.Draw(lay); xx = x
    for t, c in parts: d.text((xx, y), t, font=f, fill=c + (255,)); xx += d.textlength(t, font=f)
    halo = Image.new("RGBA", canvas.size, (120, 160, 255, 0)); halo.putalpha(lay.getchannel("A").filter(ImageFilter.GaussianBlur(18)).point(lambda v: int(v * .7)))
    canvas.alpha_composite(halo); canvas.alpha_composite(lay); return total

def spaced(canvas, y, text, size, w, x0=None, line=True):
    f = font("Inter-SemiBold.otf", size); d = ImageDraw.Draw(canvas)
    sp = size * .32; tw = sum(d.textlength(ch, font=f) for ch in text) + sp * (len(text) - 1)
    x = (w - tw) / 2 if x0 is None else x0
    for ch in text: d.text((x, y), ch, font=f, fill=(150, 185, 255)); x += d.textlength(ch, font=f) + sp
    if line:
        lx0 = (w - tw) / 2 if x0 is None else x0
        d.line((lx0 - size * 3.2, y + size * .6, lx0 - size * .8, y + size * .6), fill=(200, 215, 255), width=3)
        d.line((lx0 + tw + size * .8, y + size * .6, lx0 + tw + size * 3.2, y + size * .6), fill=(200, 215, 255), width=3)

def bubble(text, size, fg, bg, cjk=False):
    f = ImageFont.truetype(CJK, size) if cjk else font("InterDisplay-ExtraBold.otf", size)
    tw = ImageDraw.Draw(Image.new("L", (1, 1))).textlength(text, font=f); bb = f.getbbox(text)
    w, h = int(tw + size * 1.1), int((bb[3] - bb[1]) + size * .9)
    im = Image.new("RGBA", (w, h + int(size * .5)), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle((0, 0, w, h), h // 2, fill=bg)
    d.polygon([(w * .22, h - 2), (w * .38, h - 2), (w * .2, h + size * .45)], fill=bg)
    d.text(((w - tw) / 2, (h - (bb[3] - bb[1])) / 2 - bb[1]), text, font=f, fill=fg); return im

def tile(s):
    """Icône 3D : carré blanc arrondi en relief, deux bulles de traduction."""
    pad = int(s * .35); im = Image.new("RGBA", (s + 2 * pad, s + 2 * pad), (0, 0, 0, 0)); r = int(s * .22)
    glow = Image.new("L", im.size, 0); ImageDraw.Draw(glow).rounded_rectangle((pad, pad, pad + s, pad + s), r, fill=255)
    g = Image.new("RGBA", im.size, (60, 110, 255, 0)); g.putalpha(glow.filter(ImageFilter.GaussianBlur(s * .12)).point(lambda v: int(v * .9)))
    im.alpha_composite(g)
    dep = int(s * .07); d = ImageDraw.Draw(im)
    d.rounded_rectangle((pad, pad + dep, pad + s, pad + s + dep), r, fill=(70, 95, 225))         # tranche
    face = Image.new("RGBA", (s, s)); yy = np.linspace(0, 1, s)[:, None, None]
    col = np.array([248, 249, 255]) * (1 - yy) + np.array([206, 214, 255]) * yy
    face = Image.fromarray(np.broadcast_to(col, (s, s, 3)).astype(np.uint8)).convert("RGBA")
    m = Image.new("L", (s, s), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, s - 1, s - 1), r, fill=255); face.putalpha(m)
    im.alpha_composite(face, (pad, pad))
    b1 = bubble("Bonjour !", int(s * .12), WHITE, BLUE); b2 = bubble("你好 !", int(s * .13), (30, 30, 40), YEL, cjk=True)
    b2 = b2.transpose(Image.FLIP_LEFT_RIGHT); b2 = bubble("你好 !", int(s * .13), (30, 30, 40), YEL, cjk=True)
    im.alpha_composite(b1, (pad + int(s * .1), pad + int(s * .16)))
    im.alpha_composite(b2, (pad + s - b2.width - int(s * .1), pad + int(s * .5)))
    fr, cn = emoji("🇫🇷", int(s * .2)), emoji("🇨🇳", int(s * .2))
    im.alpha_composite(fr, (pad + s - fr.width - int(s * .1), pad + int(s * .17)))
    im.alpha_composite(cn, (pad + int(s * .1), pad + int(s * .52)))
    return im

def person(w, h):
    """Portrait détouré (PNG transparent) posé en bas avec un halo ; sinon image de la vidéo fondue dans le fond."""
    im0 = Image.open(PHOTO)
    if im0.mode == "RGBA":
        sc = min(h / im0.height, w * 1.0 / im0.width)
        p = im0.resize((int(im0.width * sc), int(im0.height * sc)), Image.LANCZOS)
        out = Image.new("RGBA", (w, h), (0, 0, 0, 0)); x = (w - p.width) // 2
        halo = Image.new("RGBA", (w, h), (80, 140, 255, 0))
        a = Image.new("L", (w, h), 0); a.paste(p.getchannel("A"), (x, h - p.height))
        halo.putalpha(a.filter(ImageFilter.GaussianBlur(w * .03)).point(lambda v: int(v * .8)))
        out.alpha_composite(halo); out.alpha_composite(p, (x, h - p.height)); return out
    src = Image.open(PHOTO).convert("RGB").crop((0, 380, 1080, 1700))           # sans le filigrane
    sc = max(w / src.width, h / src.height); src = src.resize((int(src.width * sc), int(src.height * sc)), Image.LANCZOS)
    src = src.crop(((src.width - w) // 2, 0, (src.width - w) // 2 + w, h)).convert("RGBA")
    y, x = np.mgrid[0:h, 0:w].astype(float)
    a = np.clip(y / (h * .28), 0, 1) * np.clip(1 - (np.abs(x - w / 2) / (w / 2) - .55) / .45, 0, 1)
    src.putalpha(Image.fromarray((a * 255).astype(np.uint8))); return src

def bar(w, items, size):
    f = font("Inter-SemiBold.otf", size); d0 = ImageDraw.Draw(Image.new("L", (1, 1)))
    parts = [(emoji(e, int(size * 1.3)), t) for e, t in items]
    widths = [p.width + size * .5 + d0.textlength(t, font=f) for p, t in parts]
    gap = size * 2; bw = int(sum(widths) + gap * (len(parts) - 1) + size * 2.4); bh = int(size * 2.6)
    im = Image.new("RGBA", (bw, bh), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle((0, 0, bw - 1, bh - 1), bh // 2, fill=(10, 25, 110, 170), outline=(110, 140, 255, 160), width=2)
    x = size * 1.2
    for k, ((p, t), wd) in enumerate(zip(parts, widths)):
        im.alpha_composite(p, (int(x), (bh - p.height) // 2))
        d.text((x + p.width + size * .5, bh / 2), t, font=f, fill=WHITE, anchor="lm"); x += wd
        if k < len(parts) - 1: d.line((x + gap / 2, bh * .25, x + gap / 2, bh * .75), fill=(150, 175, 255), width=2); x += gap
    return im

TITLE = [[("PARLE ", WHITE), ("CHINOIS", YEL)], [("SANS L'APPRENDRE", WHITE)]]
SUB = "GEMINI 4 · LIVE TRANSLATE"
ITEMS = [("📱", "Android & iPhone"), ("🌍", "70+ langues")]

def vertical(w=1080, h=1920):
    c = background(w, h, w / 2, h * .62)
    p = person(w, int(h * .55)); c.alpha_composite(p, (0, h - p.height))
    c.alpha_composite(sparkle(70), (int(w * .78), int(h * .135)))
    for k, parts in enumerate(TITLE):
        f = fit("".join(t for t, _ in parts), "InterDisplay-Black.otf", w * .88, 150)
        glow_text(c, (0, h * .17 + k * 150), parts, f, anchor_w=w)
    spaced(c, int(h * .17 + 330), SUB, 34, w)
    b = bar(w, ITEMS, 38); c.alpha_composite(b, ((w - b.width) // 2, int(h * .17 + 420)))
    t = tile(310).rotate(-8, expand=True, resample=Image.BICUBIC)
    c.alpha_composite(t, (w - t.width + 110, int(h * .46)))
    return c

def square(w=1080, h=1080):
    c = background(w, h, w / 2, h * .7)
    p = person(int(w * .6), int(h * .54)); c.alpha_composite(p, ((w - p.width) // 2, h - p.height))
    c.alpha_composite(sparkle(56), (int(w * .84), int(h * .05)))
    for k, parts in enumerate(TITLE):
        f = fit("".join(t for t, _ in parts), "InterDisplay-Black.otf", w * .86, 120)
        glow_text(c, (0, h * .07 + k * 125), parts, f, anchor_w=w)
    spaced(c, int(h * .07 + 270), SUB, 28, w)
    b = bar(w, ITEMS, 28); c.alpha_composite(b, ((w - b.width) // 2, int(h * .07 + 330)))
    t = tile(230).rotate(-8, expand=True, resample=Image.BICUBIC)
    c.alpha_composite(t, (w - t.width + 60, int(h * .55)))
    return c

def horizontal(w=1280, h=720):
    c = background(w, h, w * .72, h * .55)
    p = person(int(w * .5), int(h * .95)); c.alpha_composite(p, (w - p.width + 20, h - p.height))
    x0 = 60
    for k, parts in enumerate(TITLE):
        f = fit("".join(t for t, _ in parts), "InterDisplay-Black.otf", w * .56, 112)
        glow_text(c, (x0, 70 + k * 120), parts, f)
    spaced(c, 330, SUB, 26, w, x0=x0, line=False)
    t = tile(220).rotate(-8, expand=True, resample=Image.BICUBIC)
    c.alpha_composite(t, (x0 - 60, 370))
    b = bar(w, ITEMS, 26); c.alpha_composite(b, (x0 + 290, 520))
    return c

for name, fn in [("couverture-9x16.png", vertical), ("couverture-1x1.png", square), ("youtube-16x9.png", horizontal)]:
    fn().convert("RGB").save(f"{OUT}/{name}"); print(name)
