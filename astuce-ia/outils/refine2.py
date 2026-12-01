import cv2, numpy as np
img = cv2.imread('/root/.claude/uploads/28dd7213-dbf1-5064-92f5-df4b4adf50ce/7ae25bf5-image.jpg'); H, W = img.shape[:2]
a0 = cv2.imread('cut.png', cv2.IMREAD_UNCHANGED)[..., 3]
s = 0.5; sm = cv2.resize(img, (int(W * s), int(H * s))); a0s = cv2.resize(a0, sm.shape[1::-1])
h, w = sm.shape[:2]; k = 1932 / 1500 * s
yy, xx = np.mgrid[0:h, 0:w] / k
b, g, r = [sm[..., i].astype(int) for i in range(3)]
mx = np.maximum(np.maximum(r, g), b); mn = np.minimum(np.minimum(r, g), b); sat = mx - mn
m = np.where(a0s > 127, cv2.GC_PR_FGD, cv2.GC_PR_BGD).astype(np.uint8)
silver = (mx > 120) & (sat < 22)
pink = (r > g + 8) & (r > b)
# fond sûr
m[(yy < 395)] = cv2.GC_BGD
m[silver & (yy < 760) & ((xx < 520) | (xx > 975))] = cv2.GC_BGD           # coins de la casquette
m[silver & (yy < 1150) & ((xx < 330) | (xx > 1180))] = cv2.GC_BGD
m[silver & ~pink & (xx > 1265) & (yy > 1700)] = cv2.GC_BGD               # bas droite
m[silver & ~pink & (xx < 60) & (yy > 1100)] = cv2.GC_BGD
# personne sûre
cap = (xx > 500) & (xx < 985) & (yy > 430) & (yy < 730) & (mx < 95)
m[cap] = cv2.GC_FGD
m[(xx > 655) & (xx < 805) & (yy > 490) & (yy < 580)] = cv2.GC_FGD          # logo
m[(xx > 560) & (xx < 940) & (yy > 560) & (yy < 1000)] = cv2.GC_FGD        # visage
m[(xx > 200) & (xx < 1250) & (yy > 1120)] = cv2.GC_FGD                    # veste
m[pink & (yy > 1100) & (a0s > 127)] = cv2.GC_FGD                         # manches
bgd = np.zeros((1, 65)); fgd = np.zeros((1, 65))
cv2.grabCut(sm, m, None, bgd, fgd, 6, cv2.GC_INIT_WITH_MASK)
a = np.where((m == 1) | (m == 3), 255, 0).astype('uint8')
a = cv2.morphologyEx(a, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
n, lab, st, _ = cv2.connectedComponentsWithStats(a); big = 1 + np.argmax(st[1:, cv2.CC_STAT_AREA]); a = np.where(lab == big, 255, 0).astype('uint8')
inv = 255 - a; n, lab, st, _ = cv2.connectedComponentsWithStats(inv)
for i in range(1, n):
    x, y, ww, hh, area = st[i]
    if area < 4000 and x > 0 and x + ww < w and y + hh < h: a[lab == i] = 255
a = cv2.resize(a, (W, H), interpolation=cv2.INTER_LINEAR); a = cv2.GaussianBlur(a, (7, 7), 0)
rgba = cv2.cvtColor(img, cv2.COLOR_BGR2BGRA); rgba[..., 3] = a; cv2.imwrite('cut3.png', rgba)
prev = img.copy(); prev[a < 128] = (0, 200, 0); cv2.imwrite('prev3.jpg', cv2.resize(prev, (W // 3, H // 3)))
print('ok')
