import cv2, numpy as np, sys
img = cv2.imread(sys.argv[1]); H, W = img.shape[:2]
s = 0.5; sm = cv2.resize(img, (int(W * s), int(H * s)))
k = 1932 / 1500 * s  # coordonnées mesurées sur l'aperçu 1500 px -> image réduite
def R(x0, y0, x1, y1): return int(x0 * k), int(y0 * k), int(x1 * k), int(y1 * k)
m = np.full(sm.shape[:2], cv2.GC_PR_BGD, np.uint8)
# zone probable de la personne : casquette + tête + buste
for (x0, y0, x1, y1) in [R(470, 400, 1010, 1080), R(120, 1000, 1290, 1100), R(0, 1080, 1500, 2000)]:
    m[y0:y1, x0:x1] = cv2.GC_PR_FGD
# sûr : fond (au-dessus de la casquette, côtés hauts)
x0, y0, x1, y1 = R(0, 0, 1500, 395); m[y0:y1, x0:x1] = cv2.GC_BGD
x0, y0, x1, y1 = R(0, 0, 440, 1040); m[y0:y1, x0:x1] = cv2.GC_BGD
x0, y0, x1, y1 = R(1040, 0, 1500, 1040); m[y0:y1, x0:x1] = cv2.GC_BGD
x0, y0, x1, y1 = R(0, 1040, 100, 1250); m[y0:y1, x0:x1] = cv2.GC_BGD
x0, y0, x1, y1 = R(1290, 1040, 1500, 1300); m[y0:y1, x0:x1] = cv2.GC_BGD
# sûr : personne
for (x0, y0, x1, y1) in [R(560, 470, 940, 1000), R(500, 450, 980, 700), R(200, 1150, 1250, 2000), R(80, 1300, 1420, 2000)]:
    m[y0:y1, x0:x1] = cv2.GC_FGD
bgd = np.zeros((1, 65), np.float64); fgd = np.zeros((1, 65), np.float64)
cv2.grabCut(sm, m, None, bgd, fgd, 8, cv2.GC_INIT_WITH_MASK)
a = np.where((m == cv2.GC_FGD) | (m == cv2.GC_PR_FGD), 255, 0).astype('uint8')
# plus grande composante, trous bouchés
n, lab, st, _ = cv2.connectedComponentsWithStats(a); big = 1 + np.argmax(st[1:, cv2.CC_STAT_AREA]); a = np.where(lab == big, 255, 0).astype('uint8')
inv = 255 - a; n, lab, st, _ = cv2.connectedComponentsWithStats(inv)
for i in range(1, n):
    x, y, w, h, area = st[i]
    if x > 0 and y > 0 and x + w < a.shape[1] and y + h < a.shape[0] and y + h < a.shape[0] - 2: a[lab == i] = 255
a = cv2.morphologyEx(a, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
a = cv2.resize(a, (W, H), interpolation=cv2.INTER_LINEAR)
a = cv2.GaussianBlur(a, (5, 5), 0)
rgba = cv2.cvtColor(img, cv2.COLOR_BGR2BGRA); rgba[..., 3] = a
cv2.imwrite(sys.argv[2], rgba)
prev = img.copy(); prev[a < 128] = (0, 200, 0); cv2.imwrite(sys.argv[3], cv2.resize(prev, (W // 3, H // 3)))
print('ok')
