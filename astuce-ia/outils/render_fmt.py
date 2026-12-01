# Montage « Astuce IA » (Jumota Agency) — 9:16, 1080x1920, 30 i/s.
# Chaque image = fonction du temps t. Vidéo face caméra lue en flux brut, cartes et sous-titres dessinés par-dessus.
import json, math, subprocess, sys, os, functools
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = sys.argv[1]; OUT = sys.argv[2]
ONLY = [float(x) for x in sys.argv[3].split(',')] if len(sys.argv) > 3 else None  # aperçu : liste de temps
FMT = os.environ.get('FMT', '9x16')
# Mises en page par format. FULL_DST : où va la vidéo « plein cadre » ; FULL_SRC : partie de la vidéo source (1080x1920) utilisée.
LAYOUTS = {
  '9x16': dict(W=1080, H=1920, FULL_DST=(0, 0, 1080, 1920), FULL_SRC=(0, 0, 1080, 1920), BUB=(178, 1420), CARD=(90, 560), HL=300, CAP=1260,
               FX=540, PILL=300, STAMP=480, FCAP=1450, FMODE='face', END=(90, 1170), BGFACE=False),
  '4x5':  dict(W=1080, H=1350, FULL_DST=(0, 0, 1080, 1350), FULL_SRC=(0, 325, 1080, 1350), BUB=(150, 1185), CARD=(90, 335), HL=95, CAP=1000,
               FX=540, PILL=140, STAMP=275, FCAP=1170, FMODE='face', END=(90, 930), BGFACE=False),
  '16x9': dict(W=1920, H=1080, FULL_DST=(1252, 0, 608, 1080), FULL_SRC=(0, 0, 1080, 1920), BUB=(150, 930), CARD=(510, 300), HL=95, CAP=965,
               FX=626, PILL=300, STAMP=470, FCAP=780, FMODE='card', FSIZE=84, END=(176, 620), BGFACE=True),
}
LY = LAYOUTS[FMT]
W, H, FPS = LY['W'], LY['H'], 30
DUR = 54.4

BG = (244, 243, 248); INK = (20, 20, 43); ACC = (91, 46, 230); ACC2 = (139, 108, 255)
RED = (229, 72, 77); GREEN = (34, 160, 107); MUTED = (107, 107, 128); WHITE = (255, 255, 255); GOLD = (255, 210, 63)
FD = '/usr/share/fonts/opentype/inter/'

@functools.lru_cache(None)
def F(size, w='Bold', disp=True):
    return ImageFont.truetype(FD + ('InterDisplay-' if disp else 'Inter-') + w + '.otf', int(size))

EMOJI_FONT = ImageFont.truetype('/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf', 109)
@functools.lru_cache(None)
def emoji(ch, size):
    im = Image.new('RGBA', (160, 160), (0, 0, 0, 0))
    ImageDraw.Draw(im).text((10, 10), ch, font=EMOJI_FONT, embedded_color=True)
    im = im.crop(im.getbbox())
    s = size / max(im.size)
    return im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)

# ------------------------------------------------------------ easing
clamp = lambda x, a=0.0, b=1.0: max(a, min(b, x))
lerp = lambda a, b, k: a + (b - a) * k
prog = lambda t, a, b: clamp((t - a) / (b - a)) if b > a else float(t >= a)
def out_cubic(k): return 1 - (1 - k) ** 3
def in_cubic(k): return k ** 3
def in_out(k): return 4 * k ** 3 if k < .5 else 1 - (-2 * k + 2) ** 3 / 2
def out_back(k, s=1.7):
    k -= 1; return 1 + (s + 1) * k ** 3 + s * k ** 2
def spring(t, f=2.2, d=6.0):
    return 1.0 if t <= 0 and False else (0.0 if t <= 0 else 1 - math.exp(-d * t) * math.cos(2 * math.pi * f * t))

# ------------------------------------------------------------ texte
WORDS = json.load(open(os.path.join(HERE, 'words.json'), encoding='utf-8'))
# monotone + durée minimale
for i in range(1, len(WORDS)):
    WORDS[i]['t0'] = max(WORDS[i]['t0'], WORDS[i - 1]['t0'] + 0.08)

def chunks(sid_list, maxc=18, maxw=3):
    ws = [w for w in WORDS if w['s'] in sid_list]
    out, cur = [], []
    for w in ws:
        txt = ' '.join(x['w'] for x in cur + [w])
        if cur and (len(txt) > maxc or len(cur) >= maxw or cur[-1]['w'][-1] in ',.:'):
            out.append(cur); cur = []
        cur.append(w)
    if cur: out.append(cur)
    res = []
    for i, c in enumerate(out):
        end = out[i + 1][0]['t0'] if i + 1 < len(out) else c[-1]['t1'] + 0.35
        if i + 1 < len(out) and out[i + 1][0]['t0'] - c[-1]['t1'] > 0.6: end = c[-1]['t1'] + 0.35
        res.append((c[0]['t0'] - 0.05, end, c))
    return res

ALL_IDS = ['hook', 'news1', 'news2', 'news3', 'lecon', 'un', 'deux', 'trois', 'fin1', 'fin2']
CHUNKS = chunks(ALL_IDS[:-1])  # fin2 : remplacé par la carte de fin

def wt(sid, word):  # début du mot (premier mot de la phrase sid qui commence par word)
    for w in WORDS:
        if w['s'] == sid and w['w'].strip('.,:').lower().startswith(word.lower()): return w['t0']
    raise KeyError((sid, word))

def tsize(d, s, f):
    b = d.textbbox((0, 0), s, font=f); return b[2] - b[0], b[3] - b[1], b

def caption(img, t, y, mode, cx=None, size=None):
    cx = W / 2 if cx is None else cx
    """Sous-titre mot par mot. mode 'face' : blanc contour noir, mot courant or. mode 'card' : encre, mot courant violet."""
    for a, b, ws in CHUNKS:
        if not (a <= t < b): continue
        d = ImageDraw.Draw(img)
        k = out_back(prog(t, a, a + 0.18))
        if mode == 'face':
            f = F(78, 'Black'); words = [w['w'].upper() for w in ws]
        else:
            f = F(size or 52, 'ExtraBold'); words = [w['w'] for w in ws]
        sp = d.textlength(' ', font=f)
        widths = [d.textlength(x, font=f) for x in words]
        total = sum(widths) + sp * (len(words) - 1)
        scale = min(1.0, (1100 if W > H else 940) / total)
        if scale < 1:
            f = F((78 if mode == 'face' else (size or 52)) * scale, 'Black' if mode == 'face' else 'ExtraBold')
            sp = d.textlength(' ', font=f); widths = [d.textlength(x, font=f) for x in words]; total = sum(widths) + sp * (len(words) - 1)
        x = cx - total / 2
        yy = y + (1 - k) * 30
        for w, x_w, s in zip(ws, widths, words):
            cur = w['t0'] <= t < (w['t1'] + 0.05) or (w is ws[-1] and t >= w['t0'])
            said = t >= w['t0']
            if mode == 'face':
                col = GOLD if cur else WHITE
                if not said: col = (255, 255, 255)
                d.text((x, yy), s, font=f, fill=col, stroke_width=9, stroke_fill=(10, 10, 25), anchor='ls')
            else:
                if cur:
                    bb = d.textbbox((x, yy), s, font=f, anchor='ls')
                    rr = Image.new('RGBA', img.size, (0, 0, 0, 0))
                    ImageDraw.Draw(rr).rounded_rectangle((bb[0] - 10, bb[1] - 8, bb[2] + 10, bb[3] + 10), 14, fill=ACC + (255,))
                    img.alpha_composite(rr) if img.mode == 'RGBA' else img.paste(rr, (0, 0), rr)
                    d = ImageDraw.Draw(img)
                    d.text((x, yy), s, font=f, fill=WHITE, anchor='ls')
                else:
                    d.text((x, yy), s, font=f, fill=INK if said else (150, 150, 165), anchor='ls')
            x += x_w + sp
        return

# ------------------------------------------------------------ sprites anticrénelés
@functools.lru_cache(None)
def rrect_sprite(w, h, r, fill, outline=None, ow=0, shadow=0):
    S = 3; pad = shadow * 2
    im = Image.new('RGBA', ((w + 2 * pad) * S, (h + 2 * pad) * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    if shadow:
        sh = Image.new('RGBA', im.size, (0, 0, 0, 0))
        ImageDraw.Draw(sh).rounded_rectangle((pad * S, (pad + shadow // 2) * S, (pad + w) * S, (pad + h + shadow // 2) * S), r * S, fill=(30, 20, 80, 46))
        sh = sh.filter(ImageFilter.GaussianBlur(shadow * S * 0.6))
        im.alpha_composite(sh); d = ImageDraw.Draw(im)
    d.rounded_rectangle((pad * S, pad * S, (pad + w) * S, (pad + h) * S), r * S, fill=fill, outline=outline, width=ow * S)
    return im.resize((w + 2 * pad, h + 2 * pad), Image.LANCZOS), pad

def paste_rr(img, x, y, w, h, r, fill, outline=None, ow=0, shadow=0, alpha=1.0):
    sp, pad = rrect_sprite(int(w), int(h), int(r), fill, outline, ow, shadow)
    if alpha < 1:
        sp = sp.copy(); a = sp.getchannel('A').point(lambda v: int(v * alpha)); sp.putalpha(a)
    img.alpha_composite(sp, (int(x) - pad, int(y) - pad))

@functools.lru_cache(None)
def circle_mask(d):
    S = 3; m = Image.new('L', (d * S, d * S), 0); ImageDraw.Draw(m).ellipse((0, 0, d * S - 1, d * S - 1), fill=255)
    return m.resize((d, d), Image.LANCZOS)

def put(img, sp, cx, cy, scale=1.0, alpha=1.0, rot=0.0):
    if scale <= 0.01 or alpha <= 0.01: return
    if scale != 1: sp = sp.resize((max(1, int(sp.width * scale)), max(1, int(sp.height * scale))), Image.BICUBIC)
    if rot: sp = sp.rotate(rot, Image.BICUBIC, expand=True)
    if alpha < 1:
        sp = sp.copy(); sp.putalpha(sp.getchannel('A').point(lambda v: int(v * alpha)))
    img.alpha_composite(sp, (int(cx - sp.width / 2), int(cy - sp.height / 2)))

@functools.lru_cache(None)
def stamp(text, col, size=70, pad=26):
    f = F(size, 'Black'); d0 = ImageDraw.Draw(Image.new('RGBA', (1, 1)))
    tw = d0.textlength(text, font=f)
    w, h = int(tw + pad * 2), int(size * 1.35)
    S = 3; im = Image.new('RGBA', (w * S, h * S), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle((4 * S, 4 * S, (w - 4) * S, (h - 4) * S), 16 * S, outline=col + (255,), width=8 * S, fill=WHITE + (235,))
    d.text((w * S / 2, h * S / 2), text, font=F(size * S, 'Black'), fill=col, anchor='mm')
    return im.resize((w, h), Image.LANCZOS)

@functools.lru_cache(None)
def pill(text, bg, fg, size=40, padx=30, icon=None):
    f = F(size, 'ExtraBold'); d0 = ImageDraw.Draw(Image.new('RGBA', (1, 1)))
    tw = d0.textlength(text, font=f); iw = int(size * 1.15) + 12 if icon else 0
    w, h = int(tw + padx * 2 + iw), int(size * 1.9)
    S = 3; im = Image.new('RGBA', (w * S, h * S), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle((0, 0, w * S - 1, h * S - 1), h * S // 2, fill=bg)
    d.text(((padx + iw) * S, h * S / 2), text, font=F(size * S, 'ExtraBold'), fill=fg, anchor='lm')
    im = im.resize((w, h), Image.LANCZOS)
    if icon:
        e = emoji(icon, int(size * 1.15)); im.alpha_composite(e, (padx - 4, (h - e.height) // 2))
    return im

# ------------------------------------------------------------ plan général
# intervalles « mode carte » (visage dans la bulle)
CARD_MODE = [(5.35, 22.75), (24.95, 43.76)]
TR = 0.42
def card_mix(t):
    v = 0.0
    for a, b in CARD_MODE:
        v = max(v, min(prog(t, a - TR / 2, a + TR / 2), 1 - prog(t, b - TR / 2, b + TR / 2)))
    return in_out(v)

CARD_SCENES = [('news1', 5.35, 11.45), ('news2', 11.45, 18.45), ('news3', 18.45, 22.75),
               ('un', 24.95, 32.77), ('deux', 32.77, 39.19), ('trois', 39.19, 43.76)]
BUB_C, BUB_R = LY['BUB'], 112
FACE_C, FACE_S = (500, 1000), 820   # centre du visage et côté du carré cadré dans la bulle

(CARD_X, CARD_Y), CARD_W, CARD_H = LY['CARD'], 900, 580

def draw_face(img, frame, m):
    """m=0 : plein écran ; m=1 : bulle ronde en bas à gauche."""
    fx, fy, fw, fh = LY['FULL_DST']; qx, qy, qw, qh = LY['FULL_SRC']
    if m <= 0.001:
        img.paste(frame.crop((qx, qy, qx + qw, qy + qh)).resize((fw, fh), Image.BILINEAR) if (qw, qh) != (fw, fh) or qx or qy else frame, (fx, fy)); return
    k = m
    dw = lerp(fw, 2 * BUB_R, k); dh = lerp(fh, 2 * BUB_R, k)
    dcx = lerp(fx + fw / 2, BUB_C[0], k); dcy = lerp(fy + fh / 2, BUB_C[1], k)
    sh = lerp(qh, FACE_S, k); sw = min(1080, sh * dw / dh)
    scx = lerp(qx + qw / 2, FACE_C[0], k); scy = lerp(qy + qh / 2, FACE_C[1], k)
    sx0, sy0 = clamp(scx - sw / 2, 0, 1080 - sw), clamp(scy - sh / 2, 0, 1920 - sh)
    crop = frame.crop((int(sx0), int(sy0), int(sx0 + sw), int(sy0 + sh))).resize((max(2, int(dw)), max(2, int(dh))), Image.BILINEAR)
    r = lerp(0, min(dw, dh) / 2, k)
    S = 2; mask = Image.new('L', (crop.width * S, crop.height * S), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, crop.width * S - 1, crop.height * S - 1), int(r * S), fill=255)
    mask = mask.resize(crop.size, Image.BILINEAR)
    x0, y0 = int(dcx - crop.width / 2), int(dcy - crop.height / 2)
    if k > 0.6:  # anneau
        ring = int(lerp(0, 9, prog(k, 0.6, 1)))
        paste_rr(img, x0 - ring, y0 - ring, crop.width + 2 * ring, crop.height + 2 * ring, (crop.width + 2 * ring) // 2, ACC + (255,), shadow=12)
    img.paste(crop.convert('RGBA'), (x0, y0), mask)

@functools.lru_cache(None)
def background():
    im = Image.new('RGBA', (W, H), BG + (255,)); d = ImageDraw.Draw(im)
    for y in range(40, H, 54):
        for x in range(27 + (y // 54 % 2) * 27, W, 54):
            d.ellipse((x - 2, y - 2, x + 2, y + 2), fill=(222, 220, 234))
    return im

def headline(img, t, small, big, t_in, big_col=ACC, y=300, out_t=None):
    d = ImageDraw.Draw(img)
    k = prog(t, t_in, t_in + 0.35);
    if k <= 0: return
    a = out_cubic(k)
    if out_t is not None:
        ko = prog(t, out_t, out_t + 0.2)
        if ko >= 1: return
        a *= 1 - ko
    col_s = tuple(int(lerp(BG[i], INK[i], a)) for i in range(3))
    col_b = tuple(int(lerp(BG[i], big_col[i], a)) for i in range(3))
    if small:
        d.text((W / 2, y + (1 - a) * 20), small, font=F(42, 'SemiBold', False), fill=col_s, anchor='mm')
    fb = F(96, 'Black')
    tw = d.textlength(big, font=fb)
    if tw > 960: fb = F(96 * 960 / tw, 'Black')
    d.text((W / 2, y + 100 + (1 - a) * 30), big, font=fb, fill=col_b, anchor='mm')

def card_frame(img, x, y, alpha=1.0):
    paste_rr(img, x, y, CARD_W, CARD_H, 40, WHITE + (255,), shadow=26, alpha=alpha)

# ------------------------------------------------------------ cartes
def scene_news1(img, t, ox):
    x0, y0 = CARD_X + ox, CARD_Y
    card_frame(img, x0, y0)
    d = ImageDraw.Draw(img)
    # icône d'appli générique (bulle de discussion)
    k = out_back(prog(t, 5.55, 5.95))
    ic = icon_app()
    put(img, ic, x0 + 190, y0 + 190, scale=k)
    d.text((x0 + 330, y0 + 150), 'Character.AI', font=F(60, 'Black'), fill=INK, anchor='ls')
    d.text((x0 + 330, y0 + 210), 'Appli de chatbots IA', font=F(38, 'Medium', False), fill=MUTED, anchor='ls')
    # utilisateurs
    tm = wt('news1', 'millions')
    n = int(30 * out_cubic(prog(t, tm - 0.3, tm + 0.6)))
    for i in range(n):
        cx = x0 + 90 + (i % 10) * 80; cy = y0 + 330 + (i // 10) * 70
        put(img, user_dot(), cx, cy, scale=out_back(prog(t, tm - 0.3 + i * 0.02, tm - 0.1 + i * 0.02)))
    if t > tm:
        d.text((x0 + CARD_W / 2, y0 + 545), 'des millions d\'utilisateurs', font=F(40, 'Bold', False), fill=ACC, anchor='ms')
    tf = wt('news1', 'faillite')
    if t >= tf - 0.05:
        s = spring(t - tf + 0.05, 1.6, 7)
        put(img, stamp('FAILLITE', RED, 96), x0 + CARD_W / 2, y0 + 380, scale=lerp(2.2, 1.0, clamp(s, 0, 1.2)), rot=-9, alpha=clamp((t - tf + 0.05) * 8))

@functools.lru_cache(None)
def icon_app():
    S = 3; s = 200; im = Image.new('RGBA', (s * S, s * S), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    for i in range(s * S):  # dégradé vertical
        c = tuple(int(lerp(ACC2[j], ACC[j], i / (s * S))) for j in range(3))
        d.line((0, i, s * S, i), fill=c)
    m = Image.new('L', im.size, 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, s * S - 1, s * S - 1), 48 * S, fill=255)
    im.putalpha(m); d = ImageDraw.Draw(im)
    d.rounded_rectangle((40 * S, 52 * S, 160 * S, 130 * S), 30 * S, fill=WHITE)
    d.polygon([(70 * S, 125 * S), (62 * S, 158 * S), (100 * S, 128 * S)], fill=WHITE)
    for i in range(3): d.ellipse(((72 + i * 28) * S, 84 * S, (86 + i * 28) * S, 98 * S), fill=ACC)
    return im.resize((s, s), Image.LANCZOS)

@functools.lru_cache(None)
def user_dot():
    S = 3; s = 58; im = Image.new('RGBA', (s * S, s * S), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.ellipse((17 * S, 4 * S, 41 * S, 28 * S), fill=ACC2)
    d.pieslice((6 * S, 30 * S, 52 * S, 76 * S), 180, 360, fill=ACC2)
    return im.resize((s, s), Image.LANCZOS)

@functools.lru_cache(None)
def bubble(w, col, txtcol, lines):
    h = 34 + 46 * len(lines); S = 3
    im = Image.new('RGBA', (w * S, h * S), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle((0, 0, w * S - 1, h * S - 1), 30 * S, fill=col)
    for i, l in enumerate(lines):
        d.text((26 * S, (22 + 46 * i) * S), l, font=F(34 * S, 'Medium', False), fill=txtcol)
    return im.resize((w, h), Image.LANCZOS)

def scene_news2(img, t, ox):
    x0, y0 = CARD_X + ox, CARD_Y
    card_frame(img, x0, y0)
    d = ImageDraw.Draw(img)
    tv = wt('news2', 'vente'); tc = wt('news2', 'conversations'); tp = wt('news2', 'changer')
    # coffre de conversations privées
    move = in_out(prog(t, tp, tp + 0.9))
    bx = lerp(x0 + 60, x0 + 470, move)
    paste_rr(img, x0 + 40, y0 + 120, 380, 400, 30, (245, 243, 252, 255), outline=(225, 220, 245, 255), ow=3)
    paste_rr(img, x0 + 480, y0 + 120, 380, 400, 30, (255, 244, 244, 255) if t > tp else (248, 248, 250, 255), outline=(RED if t > tp else (230, 230, 236)) + (255,), ow=3)
    d = ImageDraw.Draw(img)
    d.text((x0 + 230, y0 + 90), 'Utilisateurs', font=F(36, 'Bold', False), fill=MUTED, anchor='ms')
    d.text((x0 + 670, y0 + 90), 'Nouveau propriétaire ?', font=F(36, 'Bold', False), fill=RED if t > tp else MUTED, anchor='ms')
    msgs = [('Mon salaire…', 'Mes dettes…'), ('Mon mot de passe', 'c\'est…'), ('Mon client m\'a', 'dit que…')]
    for i, (l1, l2) in enumerate(msgs):
        ka = out_back(prog(t, tc - 0.4 + i * 0.15, tc + i * 0.15))
        mi = in_out(prog(t, tp + i * 0.12, tp + 0.8 + i * 0.12))
        bx_i = lerp(x0 + 230, x0 + 670, mi)
        put(img, bubble(320, (235, 230, 255, 255), INK, (l1, l2)), bx_i, y0 + 210 + i * 118, scale=ka)
        if ka > 0.9 and mi < 0.05:
            put(img, emoji('🔒', 36), bx_i + 140, y0 + 180 + i * 118)
    if t >= tv - 0.05:
        s = clamp(spring(t - tv + 0.05, 1.4, 6), 0, 1.3)
        put(img, stamp('À VENDRE', RED, 64), x0 + CARD_W / 2, y0 + 560, scale=lerp(1.8, 1, s), rot=4, alpha=clamp((t - tv) * 8))

def scene_news3(img, t, ox):
    x0, y0 = CARD_X + ox, CARD_Y
    card_frame(img, x0, y0)
    d = ImageDraw.Draw(img)
    tq = wt('news3', 'Quarante'); td = wt('news3', 'demandent'); tpr = wt('news3', 'protéger')
    n = int(round(40 * out_cubic(prog(t, tq - 0.1, tq + 0.9))))
    d.text((x0 + 250, y0 + 300), str(n), font=F(230, 'Black'), fill=ACC, anchor='ms')
    d.text((x0 + 250, y0 + 370), 'procureurs', font=F(44, 'Bold', False), fill=INK, anchor='ms')
    d.text((x0 + 250, y0 + 420), 'américains', font=F(44, 'Bold', False), fill=INK, anchor='ms')
    put(img, emoji('⚖️', 170), x0 + 660, y0 + 250, scale=out_back(prog(t, td - 0.2, td + 0.25)))
    if t > td:
        d.text((x0 + 660, y0 + 420), 'au tribunal', font=F(40, 'Bold', False), fill=MUTED, anchor='ms')
    if t > tpr - 0.1:
        k = out_back(prog(t, tpr - 0.1, tpr + 0.25))
        put(img, pill('Protégez ces conversations', GREEN + (255,), WHITE, 38, icon='🛡️'), x0 + CARD_W / 2, y0 + 515, scale=k)

ROWS_UN = [('🔑', 'Mots de passe', '••••••••', 'mots'), ('💳', 'Numéros de carte', '4970 •••• •••• 1234', 'numéros'), ('👥', 'Données de tes clients', 'noms, téléphones…', 'données')]
def scene_un(img, t, ox):
    x0, y0 = CARD_X + ox, CARD_Y
    card_frame(img, x0, y0)
    d = ImageDraw.Draw(img)
    d.text((x0 + 50, y0 + 80), 'À ne jamais donner à une IA', font=F(36, 'Bold', False), fill=MUTED, anchor='ls')
    for i, (ic, lab, sub, key) in enumerate(ROWS_UN):
        ts = wt('un', key)
        k = out_back(prog(t, ts - 0.35, ts))
        if k <= 0: continue
        yy = y0 + 130 + i * 145
        lx = x0 + 40 + (1 - k) * 80
        paste_rr(img, lx, yy, 820, 120, 26, (246, 245, 251, 255), alpha=clamp(k))
        put(img, emoji(ic, 64), lx + 70, yy + 60, alpha=clamp(k))
        d = ImageDraw.Draw(img)
        d.text((lx + 130, yy + 52), lab, font=F(42, 'ExtraBold'), fill=INK, anchor='ls')
        d.text((lx + 130, yy + 96), sub, font=F(32, 'Medium', False), fill=MUTED, anchor='ls')
        kx = out_back(prog(t, ts + 0.35, ts + 0.6))
        if kx > 0:
            put(img, x_badge(), lx + 750, yy + 60, scale=kx)

@functools.lru_cache(None)
def x_badge():
    S = 3; s = 84; im = Image.new('RGBA', (s * S, s * S), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.ellipse((0, 0, s * S - 1, s * S - 1), fill=RED)
    w = 10 * S; a, b = 26 * S, (s - 26) * S
    d.line((a, a, b, b), fill=WHITE, width=w); d.line((a, b, b, a), fill=WHITE, width=w)
    return im.resize((s, s), Image.LANCZOS)

@functools.lru_cache(None)
def check_badge(col=GREEN):
    S = 3; s = 84; im = Image.new('RGBA', (s * S, s * S), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.ellipse((0, 0, s * S - 1, s * S - 1), fill=col)
    d.line(((22 * S, 44 * S), (36 * S, 58 * S), (62 * S, 28 * S)), fill=WHITE, width=10 * S, joint='curve')
    return im.resize((s, s), Image.LANCZOS)

def toggle(img, cx, cy, on):  # on : 0..1
    w, h = 150, 84
    col = tuple(int(lerp((200, 200, 210)[i], ACC[i], on)) for i in range(3))
    paste_rr(img, cx - w / 2, cy - h / 2, w, h, h // 2, col + (255,))
    kx = lerp(cx - w / 2 + h / 2, cx + w / 2 - h / 2, on)
    put(img, knob(), kx, cy)

@functools.lru_cache(None)
def knob():
    S = 3; s = 70; im = Image.new('RGBA', (s * S, s * S), (0, 0, 0, 0))
    ImageDraw.Draw(im).ellipse((0, 0, s * S - 1, s * S - 1), fill=WHITE)
    return im.resize((s, s), Image.LANCZOS)

def scene_deux(img, t, ox):
    x0, y0 = CARD_X + ox, CARD_Y
    card_frame(img, x0, y0)
    d = ImageDraw.Draw(img)
    put(img, emoji('⚙️', 54), x0 + 80, y0 + 75)
    d = ImageDraw.Draw(img)
    d.text((x0 + 130, y0 + 92), 'Paramètres  ›  Confidentialité', font=F(38, 'Bold', False), fill=INK, anchor='ls')
    d.line((x0 + 40, y0 + 140, x0 + CARD_W - 40, y0 + 140), fill=(232, 230, 240), width=3)
    tv = wt('deux', 'vérifie'); te = wt('deux', "l'entraîner")
    d.text((x0 + 50, y0 + 230), 'Utiliser mes discussions', font=F(44, 'ExtraBold'), fill=INK, anchor='ls')
    d.text((x0 + 50, y0 + 285), 'pour entraîner le modèle', font=F(44, 'ExtraBold'), fill=INK, anchor='ls')
    on = 1 - in_out(prog(t, te + 0.15, te + 0.5))
    toggle(img, x0 + 760, y0 + 240, on)
    # doigt qui touche
    if tv - 0.2 < t < te + 1.2:
        fy = lerp(y0 + 420, y0 + 270, out_cubic(prog(t, te - 0.4, te + 0.1)))
        put(img, emoji('👆', 96), x0 + 790, fy + 40, alpha=clamp(prog(t, tv - 0.2, tv + 0.1)) * (1 - prog(t, te + 0.8, te + 1.2)))
    d = ImageDraw.Draw(img)
    if on < 0.5:
        put(img, pill('Désactivé', GREEN + (255,), WHITE, 34, icon='✅'), x0 + 230, y0 + 380, scale=out_back(prog(t, te + 0.4, te + 0.7)))
    else:
        put(img, pill('Activé par défaut', (255, 236, 236, 255), RED, 34, icon='⚠️'), x0 + 270, y0 + 380, scale=out_back(prog(t, tv - 0.2, tv + 0.15)))
    tc = wt('deux', 'chaque')
    for i, lab in enumerate(['Chatbot', 'Assistant', 'Générateur']):
        k = out_back(prog(t, tc - 0.1 + i * 0.12, tc + 0.2 + i * 0.12))
        put(img, pill(lab, (240, 236, 255, 255), ACC, 30, padx=24), x0 + 170 + i * 280, y0 + 500, scale=k)

def scene_trois(img, t, ox):
    x0, y0 = CARD_X + ox, CARD_Y
    card_frame(img, x0, y0)
    d = ImageDraw.Draw(img)
    d.text((x0 + 50, y0 + 80), 'Historique des conversations', font=F(36, 'Bold', False), fill=MUTED, anchor='ls')
    ts = wt('trois', 'supprime'); tr_ = wt('trois', 'régulièrement')
    rows = ['Devis client — prix secrets', 'Mot de passe Wi-Fi du bureau', 'Fichier clients (mars)']
    for i, lab in enumerate(rows):
        yy = y0 + 120 + i * 130
        kd = in_cubic(prog(t, ts + 0.25 + i * 0.45, ts + 0.6 + i * 0.45))
        if kd >= 1: continue
        lx = x0 + 40 - kd * 160
        paste_rr(img, lx, yy, 820, 105, 24, (246, 245, 251, 255), alpha=(1 - kd) ** 2)
        put(img, emoji('💬', 48), lx + 60, yy + 52, alpha=(1 - kd) ** 2)
        d = ImageDraw.Draw(img)
        fa = (1 - kd) ** 2
        d.text((lx + 110, yy + 66), lab, font=F(38, 'Bold'), fill=tuple(int(lerp(255, INK[i], fa)) for i in range(3)), anchor='ls')
        trash_k = out_back(prog(t, ts - 0.2 + i * 0.45, ts + 0.15 + i * 0.45))
        put(img, emoji('🗑️', 52), lx + 760, yy + 52, scale=trash_k, alpha=(1 - kd) ** 2)
    tend = ts + 0.6 + 2 * 0.45
    if t > tend:
        k = out_back(prog(t, tend, tend + 0.3))
        put(img, check_badge(), x0 + CARD_W / 2, y0 + 270, scale=k * 1.6)
        d = ImageDraw.Draw(img)
        d.text((x0 + CARD_W / 2, y0 + 420), 'Conversations supprimées', font=F(46, 'ExtraBold'), fill=GREEN, anchor='ms')
    if t > tr_:
        put(img, pill('Chaque semaine', (240, 236, 255, 255), ACC, 34, icon='📅'), x0 + CARD_W / 2, y0 + 525, scale=out_back(prog(t, tr_, tr_ + 0.3)))

SCENE_FN = {'news1': scene_news1, 'news2': scene_news2, 'news3': scene_news3, 'un': scene_un, 'deux': scene_deux, 'trois': scene_trois}
HEAD = {
    'news1': [(5.5, 'L\'appli de chatbots', 'Character.AI'), ('faillite', 'L\'appli de chatbots Character.AI', 'est en faillite.')],
    'news2': [(11.6, 'Avec la vente de l\'entreprise,', 'tes conversations'), ('changer', 'les conversations privées', 'changent de main ?')],
    'news3': [(18.6, 'Aux États-Unis,', '40 procureurs'), ('demandent', 'demandent au tribunal', 'de les protéger.')],
    'un': [(25.1, 'Règle n°1', 'Ne donne jamais')],
    'deux': [(32.9, 'Règle n°2', 'Vérifie tes paramètres')],
    'trois': [(39.35, 'Règle n°3', 'Supprime régulièrement')],
}

def draw_cards(img, t):
    for name, a, b in CARD_SCENES:
        if not (a - 0.2 <= t < b + 0.25): continue
        # glissement d'entrée / sortie
        first = (a in (5.35, 24.95)); last = (b in (22.75, 43.76))
        ox = 0.0
        if not first: ox = (W + 100) * (1 - in_out(prog(t, a - 0.2, a + 0.25)))
        if not last and t > b - 0.2: ox = -(W + 100) * in_out(prog(t, b - 0.2, b + 0.25))
        alpha = 1.0
        if first: alpha = out_cubic(prog(t, a, a + 0.3))
        if last: alpha = min(alpha, 1 - prog(t, b - 0.25, b + 0.05))
        if alpha <= 0 or ox <= -W - 99: continue
        layer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        SCENE_FN[name](layer, t, ox)
        # titre
        states = HEAD[name]; cur = None
        for st in states:
            ts = st[0] if isinstance(st[0], float) else wt(name, st[0]) - 0.05
            if t >= ts: cur = (ts, st[1], st[2])
        if cur:
            hl = Image.new('RGBA', (W, H), (0, 0, 0, 0))
            headline_rgba(hl, t, cur[1], cur[2], cur[0])
            layer.alpha_composite(hl.transform(hl.size, Image.AFFINE, (1, 0, -ox, 0, 1, 0)) if ox else hl)
        if first or last:
            k = alpha
            if k < 1: layer.putalpha(layer.getchannel('A').point(lambda v: int(v * k)))
        img.alpha_composite(layer)

def headline_rgba(img, t, small, big, t_in):
    d = ImageDraw.Draw(img)
    k = out_cubic(prog(t, t_in, t_in + 0.3))
    if small:
        d.text((W / 2, LY['HL'] + (1 - k) * 16), small, font=F(42, 'SemiBold', False), fill=INK + (int(255 * k),), anchor='mm')
    fb = F(100, 'Black'); tw = d.textlength(big, font=fb)
    if tw > 960: fb = F(100 * 960 / tw, 'Black')
    s = lerp(0.85, 1, out_back(prog(t, t_in, t_in + 0.3)))
    tmp = Image.new('RGBA', (1080, 160), (0, 0, 0, 0))
    ImageDraw.Draw(tmp).text((540, 80), big, font=fb, fill=ACC + (255,), anchor='mm')
    put(img, tmp, W / 2, LY['HL'] + 110, scale=s, alpha=k)

# ------------------------------------------------------------ séquences visage
def face_overlays(img, t):
    FX, PILL, STAMP = LY['FX'], LY['PILL'], LY['STAMP']
    d = ImageDraw.Draw(img)
    # accroche
    if t < 5.6:
        a = 1 - prog(t, 5.15, 5.45)
        put(img, pill('ALERTE IA', RED + (255,), WHITE, 46, icon='🚨'), FX, PILL, scale=out_back(prog(t, 0.15, 0.5)), alpha=a)
        te = wt('hook', 'vendues')
        if t > te - 0.05:
            s = clamp(spring(t - te + 0.05, 1.5, 6), 0, 1.3)
            put(img, stamp('VENDUES AUX ENCHÈRES', RED, 66), FX, STAMP, scale=lerp(1.9, 1, s), rot=-5, alpha=clamp((t - te) * 8) * a)
            put(img, emoji('🔨', 120), FX + 400, STAMP - 70, rot=lerp(40, -10, clamp(s)), alpha=clamp((t - te) * 8) * a)
        caption(img, t, LY['FCAP'], LY['FMODE'], FX, LY.get('FSIZE'))
    # la leçon
    if 22.5 < t < 25.3:
        k = out_back(prog(t, 23.0, 23.35)); a = 1 - prog(t, 24.8, 25.1)
        put(img, pill('LA LEÇON POUR TOI', ACC + (255,), WHITE, 50, icon='💡'), FX, PILL + 30, scale=k, alpha=a)
        put(img, stamp('ENTREPRENEUR', ACC, 70), FX, STAMP + 20, scale=out_back(prog(t, wt('lecon', 'entrepreneur'), wt('lecon', 'entrepreneur') + 0.3)), alpha=a, rot=-3)
        caption(img, t, LY['FCAP'], LY['FMODE'], FX, LY.get('FSIZE'))
    # fin 1
    if 43.6 < t < 46.4:
        a = 1 - prog(t, 46.1, 46.35)
        k = out_back(prog(t, 44.0, 44.35))
        put(img, pill('L\'IA = un outil puissant', WHITE + (255,), INK, 46, icon='⚡'), FX, PILL + 20, scale=k, alpha=a)
        tc = wt('fin1', 'pas')
        if t > tc - 0.05:
            s = clamp(spring(t - tc + 0.05, 1.5, 6), 0, 1.3)
            put(img, stamp('PAS UN COFFRE-FORT', RED, 70), FX, STAMP + 10, scale=lerp(1.9, 1, s), rot=-4, alpha=clamp((t - tc) * 8) * a)
        caption(img, t, LY['FCAP'], LY['FMODE'], FX, LY.get('FSIZE'))
    # fin 2 : carte d'abonnement
    if t >= 46.2:
        k = out_back(prog(t, 46.25, 46.7), 1.3)
        ex, ey = LY['END']; y = lerp(H + 200, ey, k)
        paste_rr(img, ex, y, 900, 330, 44, WHITE + (250,), shadow=28)
        put(img, logo(), ex + 130, y + 110)
        d = ImageDraw.Draw(img)
        d.text((ex + 240, y + 100), 'Jumota Agency', font=F(60, 'Black'), fill=INK, anchor='ls')
        d.text((ex + 240, y + 150), 'L\'actu IA chaque lundi', font=F(38, 'SemiBold', False), fill=MUTED, anchor='ls')
        tb = wt('fin2', 'Abonne')
        click = prog(t, tb + 0.3, tb + 0.5)
        subscribed = t > tb + 0.45
        bcol = (GREEN if subscribed else RED) + (255,)
        bp = pill('Abonné' if subscribed else 'S\'abonner', bcol, WHITE, 44, padx=40, icon='✅' if subscribed else '🔔')
        put(img, bp, ex + 450, y + 250, scale=1 - 0.08 * math.sin(math.pi * click))
        if tb < t < tb + 1.2:
            put(img, emoji('👆', 90), FX + 150, y + 300 - 30 * math.sin(math.pi * click), alpha=1 - prog(t, tb + 0.9, tb + 1.2))
        tl = wt('fin2', 'lundi')
        if t > tl:
            put(img, pill('Chaque lundi', ACC + (255,), WHITE, 40, icon='📅'), ex + 450, y - 60, scale=out_back(prog(t, tl, tl + 0.3)))
        put(img, pill('Abonne-toi', INK + (255,), WHITE, 56, icon='👇'), FX, PILL + 30, scale=out_back(prog(t, 46.35, 46.7)))

@functools.lru_cache(None)
def logo():
    S = 3; s = 170; im = Image.new('RGBA', (s * S, s * S), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.ellipse((0, 0, s * S - 1, s * S - 1), fill=(10, 26, 63))
    d.text((s * S / 2, s * S / 2 + 4 * S), 'J', font=F(110 * S, 'Black'), fill=(46, 230, 246), anchor='mm')
    return im.resize((s, s), Image.LANCZOS)

# ------------------------------------------------------------ rendu
def render_frame(frame, t):
    m = card_mix(t)
    if m > 0.001 or LY['BGFACE']:
        img = background().copy()
    else:
        img = Image.new('RGBA', (W, H))
    draw_face(img, frame, m)
    if m > 0.5:
        draw_cards(img, t)
        caption(img, t, LY['CAP'], 'card')
    elif m < 0.5:
        face_overlays(img, t)
    # barre de progression fine (comme la référence)
    d = ImageDraw.Draw(img)
    d.rectangle((0, H - 10, int(W * t / DUR), H), fill=ACC)
    return img.convert('RGB')

def frames_from(src):
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', src, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-r', str(FPS), '-'], stdout=subprocess.PIPE)
    n = 1080 * 1920 * 3
    while True:
        b = p.stdout.read(n)
        if len(b) < n: break
        yield Image.frombuffer('RGB', (1080, 1920), b, 'raw', 'RGB', 0, 1)

if ONLY:
    os.makedirs(OUT, exist_ok=True)
    for tt in ONLY:
        b = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(tt), '-i', SRC, '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True).stdout
        fr = Image.frombuffer('RGB', (1080, 1920), b, 'raw', 'RGB', 0, 1)
        render_frame(fr, tt).save(os.path.join(OUT, f't{tt:05.2f}.jpg'), quality=85)
    sys.exit()

enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                        '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', OUT], stdin=subprocess.PIPE)
for i, fr in enumerate(frames_from(SRC)):
    t = i / FPS
    if t >= DUR: break
    enc.stdin.write(render_frame(fr, t).tobytes())
    if i % 150 == 0: print('frame', i, flush=True)
enc.stdin.close(); enc.wait()
print('done')
