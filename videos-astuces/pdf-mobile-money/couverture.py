# Couverture YouTube Shorts (1080x1920) dans le style du montage.
import sys
WK = sys.argv[1]; sys.argv = [sys.argv[0], WK]
from montage import *
im = FONDG.copy(); d = ImageDraw.Draw(im)
poser(im, pastille("Astuce argent"), W / 2, 190, 1.2)
d.text((W / 2, 370), "Vends un PDF", font=F(SANSB, 120), fill=ENCRE, anchor="mm")
d.text((W / 2, 500), "payé en", font=F(SANSB, 84), fill=ENCRE, anchor="mm")
d.text((W / 2, 625), "Mobile Money", font=F(SERIF, 150), fill=ACC, anchor="mm")
poser(im, doc_pdf(10), W / 2 - 200, 1000, 0.8)
poser(im, LOGO_OM, W / 2 + 230, 880, 0.75)
poser(im, LOGO_MOMO, W / 2 + 230, 1130, 0.75)
v = visage(T(43.9)).crop((90, 470, 690, 970))
poser(im, carte_image(v, CW, 40), W / 2, 1530, 1.05)
c = Image.new("RGBA", (W, 120), (0, 0, 0, 0)); ImageDraw.Draw(c).text((W / 2, 60), "même pendant que tu dors", font=F(SANSB, 52), fill=GRIS, anchor="mm")
poser(im, c, W / 2, 1850)
im.save(f"{OUT}/couverture-shorts.png")
print("ok")
