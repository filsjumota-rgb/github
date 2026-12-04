# Bannières de profil dans le style de l'affiche : YouTube (2560x1440, zone sûre 1546x423),
# Facebook (1640x624, zone sûre mobile centrée) et photo de profil TikTok (1080x1080).
import os
from PIL import Image, ImageDraw, ImageFont, ImageFilter
ICI = os.path.dirname(os.path.abspath(__file__)); OUT = f"{ICI}/../livrable"
FD = "/mnt/skills/examples/canvas-design/canvas-fonts/"
def F(n, s): return ImageFont.truetype(FD + n, s)
def FIT(n, s, txt, maxw):
    while s > 10 and ImageDraw.Draw(Image.new("RGB", (1, 1))).textlength(txt, font=F(n, s)) > maxw: s -= 1
    return F(n, s)
COND, BOLD = "BigShoulders-Bold.ttf", "BricolageGrotesque-Bold.ttf"
ROUGE, ROUGE_F, JAUNE, ENCRE, BLANC = (232, 16, 16), (150, 0, 8), (252, 196, 40), (28, 28, 28), (255, 255, 255)
PHOTO = Image.open(f"{ICI}/photo-detouree.png").convert("RGBA")
PHOTO = PHOTO.crop(PHOTO.getbbox())

def fond(W, H):
    im = Image.new("RGB", (W, H), ROUGE)
    c = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(c); u = H / 6
    for i in range(int(W / u) + 2):
        x = i * u * 1.3 - u; y = (i * 37 % 5) * u * 1.1 - u * .5
        d.rounded_rectangle((x, y, x + u * 1.2, y + u * 1.2), u * .15, outline=(255, 70, 60, 55), width=int(u * .16))
    c = c.rotate(12, resample=Image.BICUBIC); im.paste(c, (0, 0), c)
    g = Image.new("RGBA", (W, H), (0, 0, 0, 0)); dg = ImageDraw.Draw(g)
    for y in range(H): dg.line([(0, y), (W, y)], fill=(70, 0, 0, int(150 * max(0, y - H * .45) / (H * .55))))
    im.paste(g, (0, 0), g); return im

def ombre(im, box, r, fill):
    s = Image.new("RGBA", im.size, (0, 0, 0, 0))
    ImageDraw.Draw(s).rounded_rectangle((box[0] + 6, box[1] + 12, box[2] + 6, box[3] + 12), r, fill=(0, 0, 0, 90))
    s = s.filter(ImageFilter.GaussianBlur(12)); im.paste(s, (0, 0), s); ImageDraw.Draw(im).rounded_rectangle(box, r, fill=fill)

def banniere(W, H, safe, nom):
    x0, y0, x1, y1 = safe; sw, sh = x1 - x0, y1 - y0
    im = fond(W, H); d = ImageDraw.Draw(im)
    # bloc jaune + buste, coupé en bas de la zone sûre
    bw = int(sh * 1.05); bx = x0
    d.rounded_rectangle((bx, y0 + sh * .08, bx + bw, y1), int(sh * .1), fill=JAUNE)
    pw = int(bw * 1.25); p = PHOTO.resize((pw, int(PHOTO.height * pw / PHOTO.width)), Image.LANCZOS)
    p = p.crop((0, 0, pw, int(y1 - (y0 + sh * .02))))       # tête en haut de la zone, coupe au bas de la zone
    sh_ = Image.new("RGBA", p.size, (0, 0, 0, 0)); sh_.putalpha(p.split()[3].point(lambda v: int(v * .3)))
    sh_ = sh_.filter(ImageFilter.GaussianBlur(10)); px = int(bx + bw / 2 - pw / 2); py = int(y0 + sh * .02)
    im.paste(sh_, (px + 10, py + 12), sh_); im.paste(p, (px, py), p)
    # carte titre
    tx0 = bx + bw + int(sh * .12); tx1 = x1; tw = tx1 - tx0
    ombre(im, (tx0, y0 + sh * .08, tx1, y0 + sh * .66), int(sh * .1), BLANC); d = ImageDraw.Draw(im)
    cx = (tx0 + tx1) / 2; ch = sh * .58
    d.text((cx, y0 + sh * .08 + ch * .2), "ASTUCES POUR", font=FIT(BOLD, int(ch * .17), "ASTUCES POUR", tw * .8), fill=ENCRE, anchor="mm")
    d.text((cx, y0 + sh * .08 + ch * .58), "GAGNER DE L'ARGENT", font=FIT(COND, int(ch * .46), "GAGNER DE L'ARGENT", tw * .9),
           fill=JAUNE, anchor="mm", stroke_width=2, stroke_fill=(220, 160, 10))
    d.text((cx, y0 + sh * .08 + ch * .88), "avec ton téléphone", font=FIT(BOLD, int(ch * .13), "avec ton téléphone", tw * .8), fill=ROUGE, anchor="mm")
    # pastilles thèmes + bouton abonne-toi
    y = y0 + sh * .76; hh = sh * .18
    themes = ["Mobile Money", "Business en ligne", "Outils gratuits"]
    f = F(BOLD, int(hh * .42)); ws = [d.textlength(t, font=f) + hh * .9 for t in themes]
    btn = "ABONNE-TOI"; fb = F(COND, int(hh * .62)); wb = d.textlength(btn, font=fb) + hh * 1.6
    tot = sum(ws) + wb + hh * .25 * len(themes)
    if tot > tw:                                   # trop large : on retire des thèmes
        while themes and sum(ws) + wb + hh * .25 * len(themes) > tw: themes.pop(); ws.pop()
    x = tx0
    for t, w in zip(themes, ws):
        d.rounded_rectangle((x, y, x + w, y + hh), hh / 2, fill=ROUGE_F, outline=JAUNE, width=3)
        d.text((x + w / 2, y + hh / 2), t, font=f, fill=BLANC, anchor="mm"); x += w + hh * .25
    bxr = tx1 - wb
    ombre(im, (bxr, y - hh * .05, tx1, y + hh * 1.05), hh / 2, BLANC); d = ImageDraw.Draw(im)
    gx, gy, s = bxr + hh * .55, y + hh / 2, hh * .28          # cloche
    d.pieslice((gx - s, gy - s * 1.3, gx + s, gy + s * .9), 180, 360, fill=ROUGE); d.rectangle((gx - s, gy - s * .2, gx + s, gy + s * .5), fill=ROUGE)
    d.rectangle((gx - s * 1.3, gy + s * .4, gx + s * 1.3, gy + s * .7), fill=ROUGE); d.ellipse((gx - s * .3, gy + s * .65, gx + s * .3, gy + s * 1.2), fill=ROUGE)
    d.text((bxr + hh * .95, y + hh / 2), btn, font=fb, fill=ROUGE, anchor="lm")
    im.save(f"{OUT}/{nom}"); return im

yt = banniere(2560, 1440, (507, 508, 2053, 931), "banniere-youtube.png")
fb = banniere(1640, 624, (250, 70, 1390, 560), "banniere-facebook.png")

# Photo de profil TikTok (affichée en rond)
P = 1080; im = Image.new("RGB", (P, P), ROUGE); d = ImageDraw.Draw(im)
d.ellipse((90, 90, P - 90, P - 90), fill=JAUNE)
pw = 900; p = PHOTO.resize((pw, int(PHOTO.height * pw / PHOTO.width)), Image.LANCZOS).crop((0, 0, pw, 900))
m = Image.new("L", (P, P), 0); ImageDraw.Draw(m).ellipse((90, 90, P - 90, P - 90), fill=255)
calque = Image.new("RGBA", (P, P), (0, 0, 0, 0)); calque.paste(p, (90, 150), p)
haut = Image.new("L", (P, P), 0); ImageDraw.Draw(haut).rectangle((0, 0, P, P // 2), fill=255)
masque = Image.composite(calque.split()[3], Image.new("L", (P, P), 0), Image.composite(Image.new("L", (P, P), 255), m, haut))
im.paste(calque, (0, 0), masque)
im.save(f"{OUT}/photo-profil-tiktok.png")

# planche de contrôle avec les zones sûres
c = yt.resize((1280, 720)); dc = ImageDraw.Draw(c); dc.rectangle((253, 254, 1026, 465), outline=(0, 255, 0), width=3)
c.save("/tmp/claude-0/-home-user-github/4f1f0a20-39e2-511a-a2dc-58c799dfcbb4/scratchpad/affiche/yt-zone.png")
print("ok")
