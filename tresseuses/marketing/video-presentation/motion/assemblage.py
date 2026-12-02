# Bruitages synthétisés + assemblage final (visage + calque d'animations + voix/musique).
import json, os, subprocess, wave
import numpy as np
ICI = os.path.dirname(os.path.abspath(__file__)); BASE = os.path.dirname(ICI)
TL = json.load(open(f"{ICI}/timeline.json")); S = TL["scenes"]; TOTAL = TL["total"]
SR = 48000
son = np.zeros(int((TOTAL + 1) * SR))

def pop(t, f0=520, f1=1100, d=.09, g=.35):
    n = int(d * SR); x = np.arange(n) / SR
    f = f0 + (f1 - f0) * x / d
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-x * 38) * g
    i = int(t * SR); son[i:i + n] += s[: len(son) - i]
def whoosh(t, d=.35, g=.25):
    n = int(d * SR); rng = np.random.default_rng(int(t * 1000))
    b = rng.standard_normal(n); env = np.sin(np.pi * np.arange(n) / n) ** 2
    # filtre passe-bas glissant simple
    out = np.zeros(n); y = 0
    for k in range(n):
        a = .02 + .25 * (k / n); y += a * (b[k] - y); out[k] = y
    i = int(t * SR); son[i:i + n] += (out * env * g * 3)[: len(son) - i]
def ding(t, g=.25):
    n = int(.6 * SR); x = np.arange(n) / SR
    s = (np.sin(2 * np.pi * 1320 * x) + .5 * np.sin(2 * np.pi * 1980 * x)) * np.exp(-x * 7) * g
    i = int(t * SR); son[i:i + n] += s[: len(son) - i]

def deb(k): v = S[k]; return v[0] if isinstance(v, list) else v
for k in ["accroche", "probleme", "photos", "quartier", "direct", "tete", "appli", "deuxmin"]: pop(deb(k))
pop(deb("accroche") + .25, 640, 1300); pop(S["paie"] + .05); pop(S["minutes"]); pop(S["slogan"][0] + 1.4); pop(S["plus2"], 640, 1300)
for k in ["site", "styles", "whatsapp"]: whoosh(deb(k) - .05)
whoosh(S["inscription"] - .15, .3, .2); whoosh(S["fondateur"][0] + 1.25, .35, .18); whoosh(S["fin"][0] - .35, .45, .25)
pop(S["gratuit"], 700, 1400); ding(S["chiffre"]); ding(S["url"][0] + 1.3, .2); ding(S["fin"][0] + .55, .2)
for i in range(3): pop(S["styles"][0] + .4 + i * .2, 600 + i * 150, 1200 + i * 150, g=.25)

son = np.clip(son, -1, 1)
os.makedirs(f"{BASE}/work/motion", exist_ok=True)
with wave.open(f"{BASE}/work/motion/sfx.wav", "w") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((son * 32767 * .9).astype("<i2").tobytes())

sortie = f"{BASE}/livrable/presentation-motion.mp4"
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f"{BASE}/work/motion/base.mp4",
    "-framerate", "30", "-i", f"{BASE}/work/motion/calque/%05d.png",
    "-i", f"{BASE}/livrable/presentation.mp4", "-i", f"{BASE}/work/motion/sfx.wav",
    "-filter_complex", "[0:v][1:v]overlay=0:0:format=auto,format=yuv420p[v];"
    "[3:a]volume=-9dB,aformat=channel_layouts=stereo[s];[2:a][s]amix=inputs=2:duration=first:normalize=0,"
    "alimiter=limit=0.89,loudnorm=I=-14:TP=-1.5:LRA=11[a]",
    "-map", "[v]", "-map", "[a]", "-t", f"{TOTAL:.3f}", "-r", "30",
    "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-profile:v", "high", "-pix_fmt", "yuv420p",
    "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-movflags", "+faststart", sortie], check=True)
print("ok", sortie)
