# /// script
# requires-python = ">=3.10"
# dependencies = ["librosa>=0.10", "numpy", "scipy", "soundfile"]
# ///
"""Bande-son rythmée (122,4 s) : musique (music.wav) et bruitages doux (sfx.wav), calés sur les temps forts de film.js."""
import os, sys, json
from pathlib import Path
import numpy as np, soundfile as sf
from scipy import signal
sys.path.insert(0, os.environ["MOTION_REEL_SKILL"] + "/scripts")
from dsp import SR, filt, hz, reverb_ir, seed  # noqa
HERE = Path(__file__).resolve().parent; DUR = 122.3667; N = int(SR * DUR); seed(5); rng = np.random.default_rng(8)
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
def kick(): return grave(98, 46, .45, .13)
def clap(): t = tt(.22); return filt(br(.22), 'bandpass', [700, 2600]) * (np.exp(-t / .05) + .6 * np.exp(-((t - .012) / .004) ** 2)) * .8
def charley(): t = tt(.07); return filt(br(.07), 'bandpass', [4200, 8500]) * np.exp(-t / .014)
def basse(n, d=.4): t = tt(d); f = hz(n); return (np.sin(2 * np.pi * f * t) + .45 * np.sin(4 * np.pi * f * t) + .18 * np.sin(6 * np.pi * f * t)) * np.minimum(1, t / .006) * np.exp(-t / (d * .55)) * np.clip((d - t) / .04, 0, 1)
def pluck(n): t = tt(.7); f = hz(n); return sum(np.sin(2 * np.pi * f * h * t) / h ** 1.35 * np.exp(-t * (5 + 4 * h)) for h in range(1, 7)) * np.minimum(1, t / .003)
def piece(): t = tt(.9); return sum(np.sin(2 * np.pi * f * t) * np.exp(-t / d) for f, d in ((1568, .16), (2093, .22), (2637, .1))) * np.minimum(1, t / .003) * .5
def clic(): t = tt(.05); return (np.sin(2 * np.pi * 900 * t) + filt(br(.05), 'bandpass', [800, 2600]) * .6) * np.exp(-t / .008)
# ---- musique : 105 à la minute, ré mineur puis fa majeur ; énergie par passage (0 = silence tendu)
P = 60 / 105; MES = 4 * P
NRJ = [(0, .3), (.75, .3), (.8, .95), (6.9, .7), (7.3, 1), (13.3, .6), (16.3, 1), (22, .55), (24.2, .35), (26.8, .8), (35.3, .7), (40.0, .5), (40.7, 1), (47.2, .55), (49.4, .8), (59, .75), (62.6, .9), (67.0, 1), (70, .5), (72.7, 1), (80.4, .7), (86.3, .95), (97.1, .5), (101.0, .5), (101.05, 0), (115.0, 0), (115.1, .7), (116.6, 1), (122.4, 1)]
nr = lambda t: np.interp(t, [a for a, _ in NRJ], [b for _, b in NRJ])
ACC = [("D2", ["D3", "F3", "A3", "D4"]), ("A#1", ["D3", "F3", "A#3", "D4"]), ("F2", ["C3", "F3", "A3", "C4"]), ("C2", ["C3", "E3", "G3", "C4"])]
def haut(n): return n[:-1] + str(int(n[-1]) + 1)
nm = int(DUR / MES) + 1
for m in range(nm):
    a = .8 + (m - 0) * MES; b, ns = ACC[m % 4]
    for i, n in enumerate(ns):
        if nr(a + MES / 2) > .1: pose(mus, nappe(n, MES + .5, .25, .5), a - .1, .022, -.5 + .33 * i)
    for j in range(16):
        s = a + j * P / 4; e = nr(s)
        if e < .1 or s > DUR - .4: continue
        if j in (0, 7, 10) and e > .4: pose(mus, kick(), s, .34 * e)
        if j in (4, 12) and e > .6: pose(mus, clap(), s, .09 * e, .1)
        if j % 2 == 0 and e > .5: pose(mus, charley(), s, .035 * e * (1 if j % 4 else .6), .3)
        if j in (0, 3, 6, 10, 13) and e > .4: pose(mus, basse(haut(b), .42), s, .17 * e)
        if j in (0, 3, 6, 9, 12, 14) and e > .45: n = ns[[0, 2, 3, 1, 2, 3][(0, 3, 6, 9, 12, 14).index(j)]]; pose(mus, pluck(haut(n)), s, .06 * e, .4 * (-1) ** j)
        if j in (0, 6, 12) and e > .85 and m % 2: pose(mus, pluck(haut(haut(ns[(j // 6 + 1) % 4]))), s, .03, -.35)
# « le piège » : la musique coupe, bourdon grave et cœur qui bat, puis retour
for n, g in (("D2", .08), ("A2", .035), ("D#3", .018), ("D3", .025)): pose(mus, nappe(n, 13.9, .8, 1., 1.3), 101.2, g)
for s in np.arange(102.4, 114.6, .8 ):
    for d, g in ((0, .3), (.22, .2)): pose(mus, grave(66, 44, .4, .09), s + d, g)
for i, n in enumerate(("F4", "A4", "C5", "F5")): pose(mus, piano(n), 121.0 + .1 * i, .07, -.4 + .25 * i)
# ---- transitions vers et depuis la 3D
for t0, d, g in ((.8, .7, .1), (7.3, .7, .09), (16.35, .8, .09), (26.8, .6, .07), (40.7, .7, .09), (72.75, .8, .09), (81.1, .5, .06), (102.1, .9, .1), (115.1, 1.1, .1)): pose(fx, montee(d), t0 - d, g)
for t0, g in ((.8, .42), (16.35, .3), (40.7, .34), (72.75, .26), (101.04, .5), (102.12, .25), (106.95, .32), (111.6, .4), (116.7, .26)): pose(fx, impact(), t0, g)
for t0 in (2.8, 7.32, 13.25, 22.0, 26.85, 35.4, 38.7, 47.15, 50.85, 56.0, 59.05, 69.9, 72.75, 80.45, 81.15, 86.35, 97.0): pose(fx, souffle(.42, 250, 1500), t0 - .15, .15, rng.uniform(-.4, .4))
# zooms marqués du face caméra
for t0 in (13.27, 15.05, 24.25, 39.75, 57.88, 71.6, 119.85): pose(fx, souffle(.26, 180, 900), t0 - .1, .13); pose(fx, choc(), t0, .1)
# étiquettes
for i, t0 in enumerate((3.8, 5.15, 5.9, 7.5, 9.6, 12.65, 19.6, 20.7, 21.35, 27.0, 27.95, 29.1, 31.55, 32.95, 36.95, 42.0, 44.3, 45.5, 51.55, 52.35, 53.55, 57.9, 59.15, 64.4, 66.2, 68.8, 70.95, 73.75, 75.1, 76.2, 77.25, 78.12, 79.0, 83.3, 84.2, 85.3, 97.15, 99.4, 100.0, 118.0)): pose(fx, bulle((440, 500, 560)[i % 3]), t0, .11, (-1) ** i * .15)
for t0 in (86.35, 88.6, 89.95, 91.35, 92.55, 93.35, 94.1): pose(fx, cloche('A4', 1.2), t0, .04); pose(fx, bulle(480), t0, .09)
for t0 in (22.15, 22.9, 102.4, 105.5, 107.1): pose(fx, grave(150, 95, .28, .07), t0, .2); pose(fx, grave(120, 75, .28, .07), t0 + .11, .18)
# pièces, argent, étoiles
for s in np.arange(.95, 2.7, .16): pose(fx, piece(), s, .035 + .02 * rng.random(), rng.uniform(-.6, .6))
for i, n in enumerate(("F5", "A5", "C6")): [pose(fx, cloche(n, 1.6), t0 + .07 * i, .035, -.2 + .2 * i) for t0 in (9.65, 24.35, 38.4, 76.25, 95.4)]
for s in (10.3, 10.6, 11.0): pose(fx, papier(), s, .12)
for i in range(7): pose(fx, piece(), 60.85 + i * .17, .07, -.45 + .15 * i)
for s in np.arange(49.62, 50.25, .07): pose(fx, tic(1000), s, .06)
pose(fx, piece(), 50.3, .11)
for s in (62.75, 62.95, 63.15, 63.35, 63.55): pose(fx, papier(), s, .11)
for s in (64.75, 66.95): pose(fx, souffle(.3), s - .15, .1); pose(fx, choc(), s + .12, .14)
for i in range(4): pose(fx, piece(), 67.25 + .1 * i, .08, -.3 + .2 * i)
# machine : souffle grave d'aspirateur, eau qui passe
def moteur(d): t = tt(d); e = np.minimum(1, t / .25) * np.clip((d - t) / .25, 0, 1); return (filt(br(d), 'bandpass', [180, 900]) * .6 + .35 * np.sin(2 * np.pi * 92 * t) + .15 * np.sin(2 * np.pi * 184 * t)) * e
for a, d, g in ((9.2, .9, .05), (41.2, 5.7, .045), (88.6, 1.2, .05), (93.35, .9, .05)): pose(fx, moteur(d), a, g)
for s in list(np.arange(44.4, 45.4, .11)) + list(np.arange(91.6, 92.4, .12)): pose(fx, bulle(300 + 160 * rng.random()), s, .04, rng.uniform(-.4, .4))
for s in (92.65, 92.85, 93.05): pose(fx, filt(br(.16), 'bandpass', [600, 2400]) * np.sin(np.pi * np.linspace(0, 1, int(.16 * SR))), s, .05)
pose(fx, souffle(2.2, 200, 1000), 95.0, .09)
# javel : gaz qui monte
def gaz(d): t = tt(d); return filt(br(d), 'bandpass', [260, 1700]) * np.minimum(1, t / .1) * np.exp(-t / 1.7)
pose(fx, gaz(3.6), 111.6, .12)
for s in np.arange(110.4, 111.5, .1): pose(fx, bulle(240 + 120 * rng.random()), s, .06)
for s in (113.4, 113.95, 114.5): pose(fx, cloche('D4', .6), s, .08); pose(fx, cloche('G#4', .6), s, .05)
# fin
pose(fx, clic(), 117.45, .22)
for i, n in enumerate(("A4", "D5", "F5")): pose(fx, cloche(n), 117.5 + i * .07, .06, -.2 + .2 * i)
# ---- pièce, sortie
ir = reverb_ir(2.6, .6)
def salle(x, w): return x + w * np.stack([signal.fftconvolve(x[c], ir[c])[:N] for c in range(2)])
coupe = np.ones(N); i, j = int(100.75 * SR), int(101.2 * SR); coupe[i:j] = np.linspace(1, 0, j - i) ** .7
m = salle(mus, .28) * 1.0; m[:, :j] *= coupe[:j]; f = salle(fx, .16)
for nom, x, p in (('music', m, .42), ('sfx', f, .42)):
    x = np.stack([filt(c, 'highpass', 30) for c in x]); x[:, -int(.6 * SR):] *= np.linspace(1, 0, int(.6 * SR)); x = np.tanh(x * (p / np.percentile(np.abs(x), 99.95))); sf.write(HERE / f'{nom}.wav', x.T, SR, subtype='PCM_24'); print(nom, round(float(np.abs(x).max()), 2), 'rms', round(20 * np.log10(float(np.sqrt((x ** 2).mean()))), 1))
json.dump(dict(bpm=105, period=P, offset=.8, beats=[round(.8 + i * P, 3) for i in range(int((DUR - .8) / P))], detected=[], sections={"main": [0, 200]}, source="audio/score.py"), open(HERE.parent / "beats.json", "w"))
