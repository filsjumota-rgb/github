import cv2, numpy as np
img = cv2.imread('/root/.claude/uploads/28dd7213-dbf1-5064-92f5-df4b4adf50ce/2ec969c0-image.png'); H, W = img.shape[:2]
gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY).astype(np.float32)
b, g, r = [img[..., i].astype(int) for i in range(3)]
mx = np.maximum(np.maximum(r, g), b); mn = np.minimum(np.minimum(r, g), b)
gx = cv2.Sobel(gray, cv2.CV_32F, 1, 0, ksize=3); gy = cv2.Sobel(gray, cv2.CV_32F, 0, 1, ksize=3)
e = ((np.abs(gx) > 60) | (np.abs(gy) > 60)).astype(np.float32)
dens = cv2.boxFilter(e, -1, (17, 17))
neutral = ((mx - mn) < 14) & (mx > 195)
neu_frac = cv2.boxFilter(neutral.astype(np.float32), -1, (17, 17))
checker = (dens > 0.16) & (neu_frac > 0.9)
checker = cv2.morphologyEx(checker.astype(np.uint8), cv2.MORPH_OPEN, np.ones((5, 5), np.uint8)).astype(bool)
cv2.imwrite('checker.png', (checker * 255).astype(np.uint8))
yy, xx = np.mgrid[0:H, 0:W]
m = np.full((H, W), cv2.GC_PR_FGD, np.uint8)
m[(yy < 560) & ((xx < 380) | (xx > 820))] = cv2.GC_PR_BGD
m[checker] = cv2.GC_BGD
core = np.zeros((H, W), bool)
core[(xx > 470) & (xx < 740) & (yy > 40) & (yy < 500)] = True        # tête (sans les bords)
core[(xx > 260) & (xx < 940) & (yy > 600)] = True                     # veste
core[(xx > 70) & (xx < 220) & (yy > 760)] = True; core[(xx > 980) & (xx < 1130) & (yy > 720)] = True
m[core & ~checker] = cv2.GC_FGD
bgd = np.zeros((1, 65)); fgd = np.zeros((1, 65))
cv2.grabCut(img, m, None, bgd, fgd, 8, cv2.GC_INIT_WITH_MASK)
a = np.where((m == 1) | (m == 3), 255, 0).astype('uint8')
a[checker] = 0
a = cv2.morphologyEx(a, cv2.MORPH_OPEN, np.ones((7, 7), np.uint8))
n, lab, st, _ = cv2.connectedComponentsWithStats(a); big = 1 + np.argmax(st[1:, cv2.CC_STAT_AREA]); a = np.where(lab == big, 255, 0).astype('uint8')
inv = 255 - a; n, lab, st, _ = cv2.connectedComponentsWithStats(inv)
for i in range(1, n):
    if st[i][4] < 2500: a[lab == i] = 255
a = cv2.GaussianBlur(a, (3, 3), 0)
rgba = cv2.cvtColor(img, cv2.COLOR_BGR2BGRA); rgba[..., 3] = a; cv2.imwrite('cut_new2.png', rgba)
prev = img.copy(); prev[a < 128] = (0, 200, 0); cv2.imwrite('prev_new2.jpg', cv2.resize(prev, (W // 2, H // 2)))
print('ok')
