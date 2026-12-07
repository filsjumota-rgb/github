import sys, numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as nd
src, out, prev = sys.argv[1:4]
im = Image.open(src).convert("RGB"); a = np.array(im).astype(float)
g = a.mean(2); sat = a.max(2) - a.min(2)
k = 21
m = nd.uniform_filter(g, k); sd = np.sqrt(np.maximum(nd.uniform_filter(g * g, k) - m * m, 0))
bg = (nd.uniform_filter(sat, k) < 18) & (m > 200) & (sd > 11)
bg = nd.binary_opening(bg, iterations=2)
lab, n = nd.label(bg)
edge = set(np.unique(np.concatenate([lab[0], lab[:, 0], lab[:, -1]]))) - {0}
bg = np.isin(lab, list(edge))
fg = ~bg
fg = nd.binary_fill_holes(fg)
lab, n = nd.label(fg); sizes = nd.sum(fg, lab, range(1, n + 1)); fg = lab == (np.argmax(sizes) + 1)
fg = nd.binary_dilation(fg, iterations=2)   # rattrape le bord mangé par la fenêtre
fg = nd.binary_erosion(fg, iterations=9)
stroke = nd.binary_dilation(fg, iterations=9) & ~fg
alpha = Image.fromarray((fg * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.5))
arr = np.array(im); arr[stroke] = 255
full = Image.fromarray(((fg | stroke) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2))
rgba = Image.fromarray(arr).convert("RGBA"); rgba.putalpha(full); rgba.save(out)
pv = Image.new("RGBA", rgba.size, (255, 0, 255, 255)); pv.alpha_composite(rgba); pv.convert("RGB").resize((600, 656)).save(prev)
