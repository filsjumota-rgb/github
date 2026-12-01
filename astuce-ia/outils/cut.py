import numpy as np, sys
from PIL import Image, ImageFilter
im = Image.open(sys.argv[1]).convert('RGB'); a = np.asarray(im).astype(float)
r, g, b = a[..., 0], a[..., 1], a[..., 2]
# fond : mur bleu-violet lumineux (bleu dominant, assez clair)
bgm = (b > r + 20) & (g >= r - 8) & (b > 110)
fg = ~bgm
# nettoyage : plus grande composante + trous bouchés
from collections import deque
H, W = fg.shape
lab = np.zeros((H, W), int); best = (0, 0); cur = 0
# composante connexe par balayage (4-voisins) sur image réduite pour la vitesse
small = Image.fromarray((fg * 255).astype('uint8')).resize((W // 4, H // 4), Image.NEAREST)
s = np.asarray(small) > 127; h, w = s.shape; seen = np.zeros_like(s); comps = []
for y in range(h):
    for x in range(w):
        if s[y, x] and not seen[y, x]:
            q = deque([(y, x)]); seen[y, x] = 1; pts = []
            while q:
                cy, cx = q.popleft(); pts.append((cy, cx))
                for dy, dx in ((1,0),(-1,0),(0,1),(0,-1)):
                    ny, nx = cy + dy, cx + dx
                    if 0 <= ny < h and 0 <= nx < w and s[ny, nx] and not seen[ny, nx]:
                        seen[ny, nx] = 1; q.append((ny, nx))
            comps.append(pts)
big = max(comps, key=len); keep = np.zeros_like(s)
for y, x in big: keep[y, x] = 1
# boucher les trous : remplissage du fond depuis les bords
bgfill = np.zeros_like(s); q = deque()
for y in range(h):
    for x in (0, w - 1):
        if not keep[y, x]: q.append((y, x)); bgfill[y, x] = 1
for x in range(w):
    for y in (0,):
        if not keep[y, x] and not bgfill[y, x]: q.append((y, x)); bgfill[y, x] = 1
while q:
    cy, cx = q.popleft()
    for dy, dx in ((1,0),(-1,0),(0,1),(0,-1)):
        ny, nx = cy + dy, cx + dx
        if 0 <= ny < h and 0 <= nx < w and not keep[ny, nx] and not bgfill[ny, nx]:
            bgfill[ny, nx] = 1; q.append((ny, nx))
mask_s = ~bgfill
m = Image.fromarray((mask_s * 255).astype('uint8')).resize((W, H), Image.BILINEAR)
# affiner au bord avec le masque couleur pleine résolution
full = Image.fromarray((fg * 255).astype('uint8')).filter(ImageFilter.MedianFilter(5))
m = Image.fromarray(np.minimum(np.asarray(m), np.maximum(np.asarray(full), (np.asarray(m.filter(ImageFilter.MinFilter(15))))))).filter(ImageFilter.GaussianBlur(1.5))
out = im.convert('RGBA'); out.putalpha(m); out.save(sys.argv[2])
prev = Image.new('RGB', im.size, (0, 200, 0)); prev.paste(im, (0, 0), m); prev.resize((540, 960)).save(sys.argv[3])
