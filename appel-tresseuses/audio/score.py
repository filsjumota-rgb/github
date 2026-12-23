# /// script
# requires-python = ">=3.10"
# dependencies = ["librosa>=0.10", "numpy", "scipy", "soundfile"]
# ///
"""Appel « La tresseuse du jour » (15 s) : attente, couronne à 4,35 s, puis groove doux. Écrit music.wav et sfx-3d / sfx-anime."""
import os, sys
from pathlib import Path
import numpy as np, soundfile as sf
from scipy import signal
sys.path.insert(0, os.environ["MOTION_REEL_SKILL"] + "/scripts")
from dsp import SR, filt, hz, reverb_ir, seed  # noqa
HERE = Path(__file__).resolve().parent; DUR = 15.0; N = int(SR * DUR); seed(3); rng = np.random.default_rng(4); TC, TF = 4.35, 9.6
def pose(b, x, t0, g, pan=0.):
    i = int(t0 * SR); x = x[-i:] if i < 0 else x; i = max(i, 0); x = x[:max(0, N - i)]; b[0, i:i + len(x)] += x * g * np.sqrt((1 - pan) / 2) * 1.41; b[1, i:i + len(x)] += x * g * np.sqrt((1 + pan) / 2) * 1.41
tt = lambda d: np.arange(int(d * SR)) / SR; br = lambda d: rng.standard_normal(int(d * SR))
def nappe(n, d, a=.5, r=.8): t = tt(d); f = hz(n); return sum(np.sin(2 * np.pi * f * h * (1 + k) * t + p) / h ** 1.8 for h in range(1, 6) for k, p in ((-.0018, 0), (.0018, 1.3))) * np.clip(np.minimum(np.minimum(1, t / a), (d - t) / r), 0, 1) ** 1.2
def kal(n, d=1.4): t = tt(d); f = hz(n); return (np.sin(2 * np.pi * f * t) * np.exp(-t / .42) + .3 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t / .15) + .07 * np.sin(2 * np.pi * 5.4 * f * t) * np.exp(-t / .03)) * np.minimum(1, t / .003)
def basse(n, d=.5): t = tt(d); f = hz(n); return (np.sin(2 * np.pi * f * t) + .25 * np.sin(4 * np.pi * f * t)) * np.minimum(1, t / .01) * np.exp(-t / .28)
def grave(f0=74, f1=34, d=1.8, k=.45): t = tt(d); return np.sin(2 * np.pi * (f1 * t + (f0 - f1) * .12 * (1 - np.exp(-t / .12)))) * np.exp(-t / k) * np.minimum(1, t / .004)
def tamb(): t = tt(.4); return grave(110, 62, .4, .1) + filt(br(.4), 'bandpass', [150, 900]) * np.exp(-t / .03) * .3
def sec(): t = tt(.2); return filt(br(.2), 'bandpass', [700, 3200]) * np.exp(-t / .035)
def shak(): t = tt(.07); return filt(br(.07), 'bandpass', [3500, 7500]) * np.exp(-t / .016) * np.minimum(1, t / .006)
def souffle(d, a=250, b=1500): q = np.linspace(0, 1, int(d * SR)); return filt(br(d), 'bandpass', [a, b]) * np.sin(np.pi * q) ** 2
def monte(d): q = np.linspace(0, 1, int(d * SR)); n = br(d); return (filt(n, 'bandpass', [180, 700]) * (1 - q) + filt(n, 'bandpass', [700, 2800]) * q * .5) * q ** 2.3 * np.minimum(1, (1 - q) / .02)
def bulle(f): t = tt(.16); return np.sin(2 * np.pi * (f * t + 900 * t * t)) * np.exp(-t / .035) * np.minimum(1, t / .003)
def pap(): t = tt(.2); return filt(br(.2), 'bandpass', [500, 3000]) * np.exp(-t / .02) * .6 + grave(150, 95, .2, .035)
m = np.zeros((2, N))
for n, g in (("D3", .05), ("A3", .035), ("F4", .02), ("D2", .06)): pose(m, nappe(n, 4.5, .8, .15), -.1, g)
for i, n in enumerate(("D5", "F5", "A5", "F5", "D5", "A4", "C5", "E5")): pose(m, kal(n), .3 + i * .3, .07, -.3 + .08 * i)
for s in (2.75, 3.45, 4.05): pose(m, grave(66, 44, .4, .09), s, .28); pose(m, grave(66, 44, .4, .09), s + .2, .18)
P = .5; ACC = [("A#1", ["D4", "F4", "A#4", "D5"]), ("C2", ["E4", "G4", "C5", "E5"]), ("F2", ["F4", "A4", "C5", "F5"]), ("D2", ["D4", "F4", "A4", "D5"]), ("A#1", ["D4", "F4", "A#4", "D5"]), ("F2", ["F4", "A4", "C5", "F5"])]
ACC = [ACC[2], ACC[1], ACC[3], ACC[0], ACC[5]]
for k, (b, ns) in enumerate(ACC):
    a = TC + k * 2; last = k == 4
    for i, n in enumerate(ns): pose(m, nappe(n, 2.5, .08 if k == 0 else .25, .6), a, .028, -.5 + .33 * i)
    for j in range(16):
        s = a + j * .125 * 1.0
        if s > 14.1: break
        if j in (0, 3, 6, 8, 11, 14): pose(m, basse(b if j != 11 else b[:-1] + str(int(b[-1]) + 1)), s, .2 if j % 8 == 0 else .13)
        if j % 8 == 0: pose(m, tamb(), s, .3)
        if j in (6, 10): pose(m, tamb(), s, .13, .2)
        if j % 8 == 4: pose(m, sec(), s, .055, .1)
        if j % 2 == 0: pose(m, shak(), s, .02 if j % 4 else .03, -.25)
        if j in (0, 3, 4, 6, 8, 10, 11, 14): pose(m, kal(ns[(j * 5 + k) % 4]), s, .075, .3 * np.sin(j))
for i, n in enumerate(("F4", "A4", "C5", "F5", "A5")): pose(m, kal(n, 2), 14.0 + .07 * i, .07, -.4 + .2 * i)
def effets(v):
    f = np.zeros((2, N)); pose(f, monte(1.3), TC - 1.3, .13); pose(f, grave(80, 34, 2, .5), TC, .5)
    for i, n in enumerate(("F5", "A5", "C6", "F6")): pose(f, kal(n, 2.2), TC + .05 + .08 * i, .09, -.3 + .2 * i)
    if v == '3d': pose(f, souffle(.8), 2.7, .17); pose(f, pap(), 1.6, .3)
    else: pose(f, pap(), 2.7, .4); pose(f, souffle(.45), 2.5, .11); [pose(f, souffle(.16, 900, 3000), .25 + i * .42, .03, (-1) ** i * .3) for i in range(5)]; [pose(f, sec(), 4.85 + i * .19, .035, (-1) ** i * .6) for i in range(8)]
    for i in range(4): pose(f, bulle(420 + 70 * i), 7.02 + .38 * i, .1, -.4 if i % 2 == 0 else .4)
    pose(f, souffle(.5), TF - .35, .13); pose(f, grave(90, 45, .8, .2), TF, .25)
    for i in range(3): pose(f, bulle(440 + 80 * i), TF + .87 + .5 * i, .09)
    pose(f, kal("C6", 2), TF + 2.55, .08); return f
ir = reverb_ir(1.8, .5); salle = lambda x, w: x + w * np.stack([signal.fftconvolve(x[c], ir[c])[:N] for c in range(2)])
for nom, x, p in (('music', salle(m, .2), .5), ('sfx-3d', salle(effets('3d'), .14), .45), ('sfx-anime', salle(effets('anime'), .14), .45)):
    x = np.stack([filt(c, 'highpass', 30) for c in x]); x[:, -int(.35 * SR):] *= np.linspace(1, 0, int(.35 * SR)); x = np.tanh(x * (p / np.percentile(np.abs(x), 99.9))); sf.write(HERE / f'{nom}.wav', x.T, SR, subtype='PCM_24'); print(nom, round(20 * np.log10(float(np.sqrt((x ** 2).mean()))), 1))
