# Miniatures « Astuce IA » dans le style de la référence (visage choqué détouré, fond explosion rouge, gros titres).
import math, sys, random
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance

CUT = sys.argv[1]; OUTDIR = sys.argv[2]; PHOTO = len(sys.argv) > 3
FD = '/usr/share/fonts/opentype/inter/'
def F(s, w='Black'): return ImageFont.truetype(FD + 'InterDisplay-' + w + '.otf', int(s))
YEL = (255, 214, 10); RED = (226, 28, 33); WHITE = (255, 255, 255); BLACK = (12, 8, 10)

# ---------------------------------------------------------- personne : étalonnage + halo
def person():
    im = Image.open(CUT).convert('RGBA')
    a_ = np.asarray(im).copy(); rgb_ = a_[..., :3].astype(int)
    silver = (rgb_.max(2) > 120) & ((rgb_.max(2) - rgb_.min(2)) < 22)
    hh, ww = silver.shape; zone = np.zeros_like(silver); zone[int(hh * 0.86):, int(ww * 0.85):] = True
    a_[..., 3][silver & zone] = 0; im = Image.fromarray(a_, 'RGBA')
    im = im.crop((100, 450, 1830, im.height))
    im = im.crop(im.getchannel('A').getbbox())
    if PHOTO:
        im = ImageEnhance.Contrast(im).enhance(1.12); im = ImageEnhance.Color(im).enhance(1.18)
        im = ImageEnhance.Brightness(im).enhance(1.06); return im.filter(ImageFilter.UnsharpMask(3, 70, 2))
    a = np.asarray(im).astype(float)
    rgb = a[..., :3] / 255
    rgb = rgb * np.array([1.22, 1.06, 0.78])           # corrige la dominante bleue
    rgb = np.clip(rgb, 0, 1) ** 0.72                       # éclaircit
    rgb = np.clip((rgb - 0.5) * 1.18 + 0.5, 0, 1)          # contraste
    out = np.dstack([rgb * 255, a[..., 3:]]).astype('uint8')
    im = Image.fromarray(out, 'RGBA')
    im = ImageEnhance.Color(im).enhance(1.15)
    im = im.filter(ImageFilter.UnsharpMask(3, 80, 2))
    return im

def with_glow(p, scale):
    p = p.resize((int(p.width * scale), int(p.height * scale)), Image.LANCZOS)
    pad = 60
    canvas = Image.new('RGBA', (p.width + 2 * pad, p.height + 2 * pad), (0, 0, 0, 0))
    al = Image.new('L', canvas.size, 0); al.paste(p.getchannel('A'), (pad, pad))
    glow = al.filter(ImageFilter.MaxFilter(19)).filter(ImageFilter.GaussianBlur(16))
    g = Image.new('RGBA', canvas.size, (255, 190, 40, 0)); g.putalpha(glow.point(lambda v: min(255, int(v * 1.4))))
    stroke = al.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(1))
    s = Image.new('RGBA', canvas.size, (255, 236, 150, 0)); s.putalpha(stroke)
    sh3 = Image.new('RGBA', canvas.size, (20, 0, 0, 0)); sh3.putalpha(al.filter(ImageFilter.GaussianBlur(10)).point(lambda v: int(v * 0.75)))
    canvas.alpha_composite(g); canvas.alpha_composite(sh3, (14, 18)); canvas.alpha_composite(s); canvas.alpha_composite(p, (pad, pad))
    return canvas, pad

# ---------------------------------------------------------- fond
def background(W, H, cx, cy, seed=4):
    rnd = random.Random(seed)
    yy, xx = np.mgrid[0:H, 0:W].astype(float)
    d = np.sqrt((xx - cx) ** 2 + (yy - cy) ** 2) / max(W, H)
    c1 = np.array([255, 150, 20]); c2 = np.array([215, 30, 10]); c3 = np.array([45, 4, 6])
    k1 = np.clip(d / 0.35, 0, 1)[..., None]; k2 = np.clip((d - 0.35) / 0.55, 0, 1)[..., None]
    rgb = c1 * (1 - k1) + c2 * k1
    rgb = rgb * (1 - k2) + c3 * k2
    # rayons
    ang = np.arctan2(yy - cy, xx - cx)
    rays = (np.sin(ang * 18 + 0.4) > 0.55).astype(float) * np.clip(1 - d * 1.4, 0, 1) * 0.35
    rgb = rgb + rays[..., None] * np.array([255, 200, 120])
    bg = Image.fromarray(np.clip(rgb, 0, 255).astype('uint8')).convert('RGBA')
    # étincelles
    sp = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d2 = ImageDraw.Draw(sp)
    for _ in range(int(W * H / 2600)):
        r_ = rnd.random() ** 0.7 * 0.75 * max(W, H); th = rnd.random() * math.tau
        x, y = cx + math.cos(th) * r_, cy + math.sin(th) * r_
        s = rnd.choice([1, 1, 2, 2, 3]); col = rnd.choice([(255, 220, 120), (255, 170, 40), (255, 240, 200)])
        d2.ellipse((x - s, y - s, x + s, y + s), fill=col + (rnd.randint(120, 255),))
        if rnd.random() < 0.25:
            L = rnd.randint(8, 30); d2.line((x, y, x + math.cos(th) * L, y + math.sin(th) * L), fill=col + (160,), width=2)
    bg.alpha_composite(sp.filter(ImageFilter.GaussianBlur(0.6)))
    bg.alpha_composite(sp)
    return bg

def shard(img, x, y, s, rot, rnd):
    pts = []
    n = rnd.randint(4, 6)
    for i in range(n):
        a = rot + i / n * math.tau + rnd.uniform(-0.3, 0.3); r = s * rnd.uniform(0.5, 1.0)
        pts.append((x + math.cos(a) * r, y + math.sin(a) * r * 0.7))
    layer = Image.new('RGBA', img.size, (0, 0, 0, 0)); d = ImageDraw.Draw(layer)
    d.polygon(pts, fill=(230, 240, 255, 70), outline=(255, 255, 255, 220), width=3)
    d.line((pts[0], pts[2]), fill=(255, 255, 255, 140), width=2)
    img.alpha_composite(layer)

# ---------------------------------------------------------- texte façon affiche
def poster_text(text, size, fill_top, fill_bot, stroke=None, depth=None, cond=0.86, skew=-0.0):
    stroke = stroke or max(6, int(size * 0.075)); depth = depth or max(4, int(size * 0.08))
    f = F(size)
    d0 = ImageDraw.Draw(Image.new('L', (1, 1)))
    bb = d0.textbbox((0, 0), text, font=f, stroke_width=stroke)
    w, h = bb[2] - bb[0] + depth + 10, bb[3] - bb[1] + depth + 10
    ox, oy = -bb[0] + 5, -bb[1] + 5
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    for i in range(depth, 0, -1):  # relief
        d.text((ox + i, oy + i), text, font=f, fill=(60, 10, 10, 255), stroke_width=stroke, stroke_fill=(30, 4, 6, 255))
    d.text((ox, oy), text, font=f, fill=BLACK, stroke_width=stroke, stroke_fill=BLACK)
    m = Image.new('L', (w, h), 0); ImageDraw.Draw(m).text((ox, oy), text, font=f, fill=255)
    grad = Image.new('RGBA', (w, h)); gd = ImageDraw.Draw(grad)
    for yv in range(h):
        k = yv / h; gd.line((0, yv, w, yv), fill=tuple(int(fill_top[j] * (1 - k) + fill_bot[j] * k) for j in range(3)) + (255,))
    im.paste(grad, (0, 0), m)
    # reflet en haut
    hl = Image.new('L', (w, h), 0); ImageDraw.Draw(hl).rectangle((0, 0, w, int(oy + size * 0.38)), fill=60)
    hl = Image.fromarray(np.minimum(np.asarray(hl), np.asarray(m)))
    white = Image.new('RGBA', (w, h), (255, 255, 255, 0)); white.putalpha(hl); im.alpha_composite(white)
    im = im.resize((int(w * cond), h), Image.LANCZOS)
    if skew: im = im.transform(im.size, Image.AFFINE, (1, skew, -skew * h / 2, 0, 1, 0), Image.BICUBIC)
    sh = Image.new('RGBA', (im.width + 30, im.height + 30), (0, 0, 0, 0)); sh.alpha_composite(im, (6, 6))
    shadow = Image.new('RGBA', sh.size, (0, 0, 0, 0)); a = sh.getchannel('A').filter(ImageFilter.GaussianBlur(8))
    shadow.putalpha(a.point(lambda v: int(v * 0.6))); out = Image.new('RGBA', sh.size, (0, 0, 0, 0))
    out.alpha_composite(shadow, (8, 10)); out.alpha_composite(sh)
    return out

def brush(w, h, col, seed=1):
    rnd = random.Random(seed); S = 2
    im = Image.new('RGBA', (w * S, h * S), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    top = [(x, rnd.randint(0, int(h * S * 0.12))) for x in range(0, w * S + 1, 14)]
    bot = [(x, h * S - rnd.randint(0, int(h * S * 0.12))) for x in range(w * S, -1, -14)]
    left = [(rnd.randint(0, 22), y) for y in range(h * S, 0, -18)]
    d.polygon(top + [(w * S - rnd.randint(0, 22), y) for y in range(0, h * S, 18)] + bot + left, fill=col)
    for _ in range(40):  # traînées de pinceau
        y = rnd.randint(0, h * S); x = rnd.randint(0, w * S)
        d.line((x, y, x + rnd.randint(40, 200), y), fill=tuple(min(255, c + rnd.randint(-25, 25)) for c in col[:3]) + (255,), width=rnd.randint(2, 5))
    return im.resize((w, h), Image.LANCZOS).rotate(rnd.uniform(-2, 2), Image.BICUBIC, expand=True)

def banner(text, size, bg, fg, padx=40, pady=18, seed=1):
    f = F(size); d0 = ImageDraw.Draw(Image.new('L', (1, 1)))
    bb = d0.textbbox((0, 0), text, font=f)
    tw, th = (bb[2] - bb[0]) * 0.9, bb[3] - bb[1]
    b = brush(int(tw + 2 * padx), int(th + 2 * pady), bg, seed)
    t = Image.new('RGBA', (int((bb[2] - bb[0]) + 20), int(th + 20)), (0, 0, 0, 0))
    ImageDraw.Draw(t).text((10 - bb[0], 10 - bb[1]), text, font=f, fill=fg)
    t = t.resize((int(t.width * 0.9), t.height), Image.LANCZOS)
    b.alpha_composite(t, ((b.width - t.width) // 2, (b.height - t.height) // 2))
    return b

def warning(size):
    S = 3; s = size * S; im = Image.new('RGBA', (s, s), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    pts = [(s / 2, s * 0.06), (s * 0.97, s * 0.92), (s * 0.03, s * 0.92)]
    d.polygon(pts, fill=(255, 255, 255));
    inner = [(s / 2, s * 0.17), (s * 0.85, s * 0.86), (s * 0.15, s * 0.86)]
    d.polygon(inner, fill=RED)
    d.rounded_rectangle((s * 0.455, s * 0.36, s * 0.545, s * 0.66), s * 0.04, fill=WHITE)
    d.ellipse((s * 0.445, s * 0.7, s * 0.555, s * 0.8), fill=WHITE)
    im = im.resize((size, size), Image.LANCZOS)
    out = Image.new('RGBA', (size + 30, size + 30), (0, 0, 0, 0))
    sh = Image.new('RGBA', out.size, (0, 0, 0, 0)); sh.putalpha(Image.new('L', out.size, 0));
    a = Image.new('L', out.size, 0); a.paste(im.getchannel('A'), (12, 14)); sh = Image.new('RGBA', out.size, (0, 0, 0, 255)); sh.putalpha(a.filter(ImageFilter.GaussianBlur(6)).point(lambda v: int(v * .5)))
    out.alpha_composite(sh); out.alpha_composite(im, (4, 4))
    return out

def place(img, sp, cx, cy, rot=0):
    if rot: sp = sp.rotate(rot, Image.BICUBIC, expand=True)
    img.alpha_composite(sp, (int(cx - sp.width / 2), int(cy - sp.height / 2)))

def fit(sp, maxw):
    if sp.width <= maxw: return sp
    k = maxw / sp.width; return sp.resize((int(sp.width * k), int(sp.height * k)), Image.LANCZOS)

P = person()

def make(W, H, name, lay):
    img = background(W, H, *lay['burst'])
    # ambiance sombre à droite (comme la référence)
    dark = Image.new('RGBA', (W, H), (0, 0, 0, 0)); dd = ImageDraw.Draw(dark)
    rnd = random.Random(9)
    for i in range(6):
        shard(img, rnd.uniform(0, W), rnd.uniform(0, H), rnd.uniform(18, 46) * W / 1280, rnd.uniform(0, 6), rnd)
    pc, pad = with_glow(P, lay['pscale'])
    img.alpha_composite(pc, (int(lay['px'] - pc.width / 2), int(lay['py'])))
    for item in lay['items']:
        kind = item[0]
        if kind == 'banner':
            _, txt, size, bg, fg, cx, cy, rot, seed = item; place(img, fit(banner(txt, size, bg, fg, seed=seed), lay['maxw']), cx, cy, rot)
        elif kind == 'poster':
            _, txt, size, top, bot, cx, cy, rot = item; place(img, fit(poster_text(txt, size, top, bot), lay['maxw']), cx, cy, rot)
        elif kind == 'warn':
            _, size, cx, cy, rot = item; place(img, warning(size), cx, cy, rot)
    # vignette légère
    v = Image.new('L', (W, H), 0); ImageDraw.Draw(v).rectangle((0, 0, W, H), outline=255, width=int(min(W, H) * 0.05))
    v = v.filter(ImageFilter.GaussianBlur(min(W, H) * 0.05)); blk = Image.new('RGBA', (W, H), (0, 0, 0, 255)); blk.putalpha(v.point(lambda x: int(x * 0.55)))
    img.alpha_composite(blk)
    img.convert('RGB').save(f'{OUTDIR}/{name}', quality=92)
    print('ok', name)

ORANGE = (255, 140, 0)
# YouTube 1280x720 : visage à gauche, titres à droite
make(1280, 720, 'miniature_youtube.jpg', dict(
    burst=(330, 330), pscale=0.36, px=300, py=40, maxw=760,
    items=[
        ('banner', 'CHARACTER.AI EN FAILLITE', 30, (255, 255, 255, 255), RED, 1080, 52, 3, 3),
        ('banner', 'ALERTE IA', 64, (RED[0], RED[1], RED[2], 255), WHITE, 900, 140, -2, 1),
        ('poster', 'TES CONVERSATIONS', 104, (255, 236, 80), ORANGE, 900, 285, -2),
        ('poster', 'À VENDRE !', 150, (255, 255, 255), (205, 205, 215), 880, 440, -2),
        ('banner', '3 RÈGLES POUR TE PROTÉGER', 44, (YEL[0], YEL[1], YEL[2], 255), BLACK, 790, 610, -2, 5),
        ('warn', 130, 1190, 600, 6),
    ]))
# Facebook 1080x1350 : titres en haut, visage en bas
make(1080, 1350, 'miniature_facebook.jpg', dict(
    burst=(540, 950), pscale=0.60, px=540, py=600, maxw=1000,
    items=[
        ('banner', 'CHARACTER.AI EN FAILLITE', 38, (255, 255, 255, 255), RED, 540, 70, 2, 3),
        ('banner', 'ALERTE IA', 76, (RED[0], RED[1], RED[2], 255), WHITE, 540, 180, -2, 1),
        ('poster', 'TES CONVERSATIONS', 124, (255, 236, 80), ORANGE, 540, 345, -2),
        ('poster', 'À VENDRE !', 178, (255, 255, 255), (205, 205, 215), 540, 520, -2),
        ('banner', '3 RÈGLES POUR TE PROTÉGER', 50, (YEL[0], YEL[1], YEL[2], 255), BLACK, 540, 1250, -2, 5),
        ('warn', 170, 930, 1000, 8),
    ]))
# TikTok 1080x1920 : titres dans la zone visible au centre (le profil TikTok recadre en 3:4)
make(1080, 1920, 'couverture_tiktok.jpg', dict(
    burst=(540, 1250), pscale=0.64, px=540, py=930, maxw=1000,
    items=[
        ('banner', 'CHARACTER.AI EN FAILLITE', 40, (255, 255, 255, 255), RED, 540, 300, 2, 3),
        ('banner', 'ALERTE IA', 84, (RED[0], RED[1], RED[2], 255), WHITE, 540, 420, -2, 1),
        ('poster', 'TES CONVERSATIONS', 124, (255, 236, 80), ORANGE, 540, 600, -2),
        ('poster', 'À VENDRE !', 190, (255, 255, 255), (205, 205, 215), 540, 790, -2),
        ('banner', '3 RÈGLES POUR TE PROTÉGER', 54, (YEL[0], YEL[1], YEL[2], 255), BLACK, 540, 1690, -2, 5),
        ('warn', 180, 930, 1330, 8),
    ]))
