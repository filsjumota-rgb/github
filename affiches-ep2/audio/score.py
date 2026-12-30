# /// script
# requires-python = ">=3.10"
# dependencies = ["librosa>=0.10", "numpy", "scipy", "soundfile"]
# ///
"""Bande-son cinéma (147,5 s) : musique (music.wav) et bruitages doux (sfx.wav), calés sur les temps forts de film.js."""
import os, sys, json
from pathlib import Path
import numpy as np, soundfile as sf
from scipy import signal
sys.path.insert(0, os.environ["MOTION_REEL_SKILL"] + "/scripts")
from dsp import SR, filt, hz, reverb_ir, seed  # noqa
HERE = Path(__file__).resolve().parent; DUR = 147.4667; N = int(SR * DUR); seed(5); rng = np.random.default_rng(8)
mus, env_, fx = np.zeros((2, N)), np.zeros((2, N)), np.zeros((2, N))
def pose(bus, x, t0, g, pan=0.):
    i = int(t0 * SR)
    if i < 0: x = x[-i:]; i = 0
    x = x[:max(0, N - i)]; bus[0, i:i + len(x)] += x * g * np.sqrt((1 - pan) / 2) * 1.41; bus[1, i:i + len(x)] += x * g * np.sqrt((1 + pan) / 2) * 1.41
tt = lambda d: np.arange(int(d * SR)) / SR
br = lambda d: rng.standard_normal(int(d * SR))
# ---- instruments
def nappe(n, d, a=.9, r=1.0, br_=1.7):
    t = tt(d); f = hz(n); x = sum(np.sin(2 * np.pi * f * h * (1 + k) * t + p) / h ** br_ for h in range(1, 7) for k, p in ((-.0018, 0), (.0018, 1.3))); e = np.minimum(1, t / a) * np.minimum(1, (d - t) / r); return x * np.clip(e, 0, 1) ** 1.3
def corde(n, d=.32):
    t = tt(d); f = hz(n); x = signal.sawtooth(2 * np.pi * f * t) + signal.sawtooth(2 * np.pi * f * 1.004 * t); return filt(x, 'lowpass', min(1700, f * 5)) * np.minimum(1, t / .012) * np.exp(-t / (d * .42))
def piano(n):
    t = tt(2.2); f = hz(n); return sum(np.sin(2 * np.pi * f * h * t) / h ** 1.6 * np.exp(-t * (1.5 + h * .8)) for h in range(1, 6)) * np.minimum(1, t / .004)
def grave(f0=58, f1=34, d=1.6, k=.45): t = tt(d); ph = 2 * np.pi * (f1 * t + (f0 - f1) * .12 * (1 - np.exp(-t / .12))); return np.sin(ph) * np.exp(-t / k) * np.minimum(1, t / .004)
def impact(): x = grave(74, 33, 2.4, .6); n = filt(br(2.4), 'lowpass', 420) * np.exp(-tt(2.4) / .3) * .5; return x + n
def tambour(): t = tt(.7); return grave(92, 52, .7, .16) + filt(br(.7), 'bandpass', [120, 700]) * np.exp(-t / .05) * .35
def montee(d): q = np.linspace(0, 1, int(d * SR)); n = br(d); a = filt(n, 'bandpass', [180, 700]); b = filt(n, 'bandpass', [700, 3000]); t = tt(d); return ((a * (1 - q) + b * q * .55) * q ** 2.4 + .25 * np.sin(2 * np.pi * (70 * t + 45 * t * t / d)) * q ** 2) * np.minimum(1, (1 - q) / .015)
def souffle(d, lo=300, hi=1500): q = np.linspace(0, 1, int(d * SR)); return filt(br(d), 'bandpass', [lo, hi]) * np.sin(np.pi * q) ** 2
def papier(): t = tt(.2); return filt(br(.2), 'bandpass', [500, 3400]) * np.exp(-t / .022) * .7 + grave(150, 95, .2, .035) * .9
def choc(): t = tt(.5); return grave(120, 55, .5, .1) + filt(br(.5), 'lowpass', 900) * np.exp(-t / .04) * .5
def bulle(f=520): t = tt(.16); return np.sin(2 * np.pi * (f * t + 900 * t * t)) * np.exp(-t / .035) * np.minimum(1, t / .003)
def cloche(n, d=2.4): t = tt(d); f = hz(n); return (np.sin(2 * np.pi * f * t) + .35 * np.sin(2 * np.pi * 2.0 * f * t) * np.exp(-t * 2) + .12 * np.sin(2 * np.pi * 3 * f * t) * np.exp(-t * 4)) * np.exp(-t / .6) * np.minimum(1, t / .004)
def tic(f): t = tt(.06); return np.sin(2 * np.pi * f * t) * np.exp(-t / .009) + filt(br(.06), 'bandpass', [900, 3000]) * np.exp(-t / .005) * .3
# ---- musique : ré mineur, 100 à la minute, un accord toutes les 4,8 s ; énergie par passage
NRJ = [(0, .35), (.85, .8), (4.3, .5), (10.9, .9), (18.8, 1), (23.1, .45), (25.4, .55), (34.9, .85), (38.6, 1), (41.7, .4), (54, .5), (62.6, .6), (73.6, .4), (90, .5), (100.2, .45), (100.9, 0), (111.2, 0), (112.5, .4), (118.7, .7), (123, 1), (126.5, .6), (139, .8), (144.5, 1), (147.4, .9)]
nr = lambda t: np.interp(t, [a for a, _ in NRJ], [b for _, b in NRJ])
ACC = [("D2", ["D3", "A3", "D4", "F4"]), ("A#1", ["D3", "F3", "A#3", "D4"]), ("F2", ["C3", "F3", "A3", "C4"]), ("C2", ["C3", "G3", "C4", "E4"])]
def haut(n): return n[:-1] + str(int(n[-1]) + 1)
k = 0
while k * 4.8 < DUR - 1:
    a = k * 4.8; b, ns = ACC[k % 4]
    if 101 < a < 111 or a > 143.9: k += 1; continue
    e = nr(a + 2.4)
    for i, n in enumerate(ns): pose(mus, nappe(n, 5.7), a - .4, .03 * (.7 + .5 * e), -.5 + .33 * i)
    pose(mus, nappe(b, 5.4, .5), a - .2, .05 * (.5 + .6 * e))
    for j in range(16):
        s = a + j * .3; e = nr(s)
        if e > .42: pose(mus, corde(haut(b) if j % 4 else b), s, .055 * e ** 1.5 * (1 if j % 4 == 0 else .62), -.12)
        if e > .55 and j % 2 == 0: pose(mus, corde(ns[[0, 2, 1, 3, 2, 1, 3, 2][j // 2]], .4), s, .03 * e, .35)
        if e > .62 and j in (0, 3, 6, 8, 11, 14): pose(mus, tambour(), s, .17 * e * (1 if j in (0, 8) else .55), .1 * (-1) ** j)
    for j, m in ((0, 3), (4, 2), (10, 1)):
        if .3 < nr(a + j * .3) and rng.random() < .85: pose(mus, piano(haut(ns[m])), a + j * .3, .055, .25)
    k += 1
# scène « Attention » : silence, impact, bourdon tendu et cœur qui bat
for n, g in (("D2", .08), ("A2", .035), ("D#3", .022), ("D3", .025)): pose(mus, nappe(n, 9.6, 1.2, 1.2, 1.3), 101.8, g)
for s in np.arange(103.95, 110.4, .82):
    for d, g in ((0, .3), (.24, .2)): pose(mus, grave(66, 44, .4, .09), s + d, g)
for n in ("D2", "D3", "A3", "F#4", "A4", "D5"): pose(mus, nappe(n, 3.6, .5, 1.6), 143.8, .045)
for i, n in enumerate(("D4", "F#4", "A4", "D5", "F#5")): pose(mus, piano(n), 144.2 + .16 * i, .09, -.4 + .2 * i)
# ---- montées et impacts des temps forts
for t0, d, g in ((10.95, 1.5, .13), (25.5, 1.0, .08), (34.9, 1.3, .11), (62.7, 1.0, .08), (118.75, 1.2, .1), (123.0, 1.3, .13), (144.2, 1.5, .09)): pose(fx, montee(d), t0 - d, g)
for t0, g in ((.85, .42), (10.95, .4), (25.5, .24), (34.9, .36), (62.7, .22), (101.78, .5), (118.75, .28), (123.05, .4), (144.2, .32)): pose(fx, impact(), t0, g)
# 1. chrono
for i, s in enumerate(np.arange(.95, 3.3, .25)): pose(fx, tic(1050 if i % 2 else 1300), s, .09, .2)
for s in (1.2, 1.55, 1.95, 2.35): pose(fx, souffle(.34), s - .02, .1, rng.uniform(-.6, .6)); pose(fx, papier(), s + .27, .13)
for i, n in enumerate(("A4", "D5", "F#5")): pose(fx, cloche(n), 3.15 + i * .06, .07, -.2 + .2 * i)
# 2. mur
for s in (11.05, 12.21, 13.52, 14.44, 15.58, 17.49): pose(fx, papier(), s + .08, .38, rng.uniform(-.3, .3)); pose(fx, choc(), s + .08, .13)
pose(fx, souffle(2.3, 150, 900), 18.7, .13)
for i in range(46): pose(fx, papier(), 18.85 + 1.8 * (i / 46) ** .8, .05 + .05 * rng.random(), rng.uniform(-.8, .8))
pose(fx, souffle(.5), 21.0, .13)
for i in range(9): pose(fx, bulle(420 + 30 * (i % 4)), 21.8 + i * .2, .05, (-1) ** i * .3)
# 3. commerçant, guirlande, bulles, épisodes
for s, f in ((27.49, 440), (28.26, 520), (29.33, 600), (39.36, 440), (39.96, 520), (40.5, 620), (83.9, 520), (95.2, 420), (97.0, 620), (134.93, 440), (136.1, 520), (139.8, 600), (144.2, 700)): pose(fx, bulle(f), s, .12)
for s in (54.76, 55.66, 57.14, 58.37, 59.87): pose(fx, papier(), s + .14, .14); pose(fx, bulle(380), s + .16, .05)
for i in range(3): pose(fx, souffle(.35), 79.75 + i * .16, .07, -.5 + .5 * i)
for i, n in enumerate(("F4", "A4", "C5")): pose(fx, cloche(n), 60.86 + .07 * i, .035)
# 4. maquette
pose(fx, souffle(.3), 35.95, .12, -.5); pose(fx, choc(), 36.14, .36, -.4); pose(fx, choc(), 36.45, .12, -.4); pose(fx, souffle(.6, 250, 1200), 38.0, .15); pose(fx, choc(), 38.55, .5); pose(fx, impact(), 38.55, .22)
for i, n in enumerate(("F4", "A4", "D5")): pose(fx, cloche(n), 38.95 + .08 * i, .05)
# 5. cahier : crayon
for a, d in ((62.95, .8), (63.75, .3), (64.0, .4), (64.4, .5), (64.95, .4), (65.75, .8), (67.15, .8), (68.05, 1.1), (69.2, .5), (70.1, 1.0), (71.2, .5), (71.9, .8)):
    t = tt(d); x = filt(br(d), 'bandpass', [1300, 3600]) * (.35 + .65 * np.abs(np.sin(2 * np.pi * (6.5 + rng.random()) * t))) * np.minimum(1, t / .02) * np.minimum(1, (d - t) / .03); pose(fx, x, a, .032, -.2)
# 6. tampon
pose(fx, souffle(.5, 120, 700), 102.5, .2, .4); pose(fx, impact(), 102.95, .8); pose(fx, choc(), 102.95, .7, .2)
# 7. cartes
for i in range(10): pose(fx, souffle(.22, 500, 2200), 119.6 + i * .11, .06, -.6 + .13 * i)
for i, n in enumerate(("D5", "F5", "A5", "D6")): pose(fx, cloche(n), 123.12 + .08 * i, .055, -.3 + .2 * i)
# ---- pièce, sortie
ir = reverb_ir(2.6, .6)
def salle(x, w): return x + w * np.stack([signal.fftconvolve(x[c], ir[c])[:N] for c in range(2)])
coupe = np.ones(N); i, j = int(101.0 * SR), int(101.72 * SR); coupe[i:j] = np.linspace(1, 0, j - i) ** .7
m = salle(mus, .28) * 1.0; m[:, :j] *= coupe[:j]; f = salle(fx, .16)
for nom, x, p in (('music', m, .42), ('sfx', f, .42)):
    x = np.stack([filt(c, 'highpass', 30) for c in x]); x[:, -int(.6 * SR):] *= np.linspace(1, 0, int(.6 * SR)); x = np.tanh(x * (p / np.percentile(np.abs(x), 99.95))); sf.write(HERE / f'{nom}.wav', x.T, SR, subtype='PCM_24'); print(nom, round(float(np.abs(x).max()), 2), 'rms', round(20 * np.log10(float(np.sqrt((x ** 2).mean()))), 1))
json.dump(dict(bpm=100, period=.6, offset=0, beats=[round(i * .6, 3) for i in range(246)], detected=[], sections={"main": [0, 245]}, source="audio/score.py"), open(HERE.parent / "beats.json", "w"))
