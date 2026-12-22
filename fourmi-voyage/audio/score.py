# /// script
# requires-python = ">=3.10"
# dependencies = ["librosa>=0.10", "numpy", "scipy", "soundfile"]
# ///
"""Musique et ambiance de « Voyage dans une fourmi » (22 s) : forêt (vent, oiseaux), plongée, puis monde intérieur feutré."""
import os, sys, json
from pathlib import Path
import numpy as np, soundfile as sf
from scipy import signal
sys.path.insert(0, os.environ["MOTION_REEL_SKILL"] + "/scripts")
from dsp import *  # noqa
HERE = Path(__file__).resolve().parent
DUR = 22.0; N = int(SR * DUR); T = np.arange(N) / SR; seed(5)
env = lambda *k: np.interp(T, [a for a, _ in k], [b for _, b in k])
mus, amb = np.zeros((2, N)), np.zeros((2, N))
def pose(bus, x, t0, g, pan=0.):
    i = int(t0 * SR); x = x[:max(0, N - i)]; bus[0, i:i + len(x)] += x * g * np.sqrt((1 - pan) / 2) * 1.41; bus[1, i:i + len(x)] += x * g * np.sqrt((1 + pan) / 2) * 1.41
# --- ambiance de forêt, qui s'étouffe quand on entre dans la fourmi
f = env((0, 1), (4, .9), (7, .55), (10.7, .45), (12.5, 0), (22, 0))
for c in range(2):
    n = rng.standard_normal(N); amb[c] += filt(n, "bandpass", [250, 1400]) * f * .05 * (1 + .5 * np.sin(2 * np.pi * .23 * T + c))
    amb[c] += filt(rng.standard_normal(N), "bandpass", [4200, 5200]) * f * .012 * (.5 + .5 * signal.square(2 * np.pi * 7 * T + c, .4)) * (np.sin(2 * np.pi * .4 * T) > -.2)
def oiseau(f0, f1, n, d):
    o = []
    for _ in range(n):
        L = int(d * SR); t = np.arange(L) / SR; q = t / d; o += [np.sin(2 * np.pi * np.cumsum(f0 + (f1 - f0) * q + 90 * np.sin(2 * np.pi * 28 * t)) / SR) * np.sin(np.pi * q) ** 1.5, np.zeros(int(.07 * SR))]
    return np.concatenate(o)
for t0, a, b, n, d, g, p in ((.5, 2600, 3300, 3, .11, .05, -.6), (1.7, 3900, 3000, 2, .16, .035, .7), (2.9, 2400, 3100, 4, .08, .035, .2), (5.6, 3300, 2600, 2, .14, .022, -.7), (7.9, 2700, 3300, 3, .1, .018, .6)): pose(amb, oiseau(a, b, n, d), t0, g, p)
# --- plongée vers l'écorce, puis vers l'intestin : souffle doux
for a, b, g in ((2.7, 6.2, .16), (16.2, 18.3, .13)):
    L = int((b - a) * SR); q = np.linspace(0, 1, L); n = rng.standard_normal(L); lo = filt(n, "bandpass", [150, 500]); hi = filt(n, "bandpass", [500, 1800]); pose(amb, (lo * (1 - q) + hi * q * .6) * np.sin(np.pi * q ** 1.3) ** 2, a, g)
# --- intérieur : battement grave et feutré
bat = env((0, 0), (11.5, 0), (13, .8), (17.8, 1), (21, .7), (22, 0))
for k in np.arange(11.5, 21.6, 1.0):
    for dt, g in ((0, .3), (.27, .2)):
        t = np.arange(int(.3 * SR)) / SR; pose(amb, np.sin(2 * np.pi * (52 * t - 14 * t * t)) * np.exp(-t / .07) * np.minimum(1, t / .012), k + dt, g * np.interp(k, T[::4800], bat[::4800]))
# --- nappe + kalimba, 1 accord toutes les 4 s ; dernier accord posé sur la phrase finale (20 s)
ACC = [(0, ["D3", "A3", "D4", "F#4"]), (4, ["B2", "F#3", "B3", "D4"]), (8, ["G2", "D3", "B3", "D4"]), (12, ["E3", "B3", "D4", "G4"]), (16, ["A2", "E3", "A3", "C#4"]), (20, ["D3", "A3", "D4", "F#4"])]
def nappe(n, d):
    L = int(d * SR); t = np.arange(L) / SR; f = hz(n); x = sum(np.sin(2 * np.pi * f * h * (1 + dt) * t + p) / h ** 1.7 for h in (1, 2, 3, 4) for dt, p in ((-.0016, 0), (.0016, 1.3))); a = int(1.0 * SR); e = np.ones(L); e[:a] = np.linspace(0, 1, a) ** 1.2; r = int(1.2 * SR); e[-r:] *= np.linspace(1, 0, r) ** 1.2; return x * e
def kal(n):
    t = np.arange(int(1.8 * SR)) / SR; f = hz(n); return (np.sin(2 * np.pi * f * t) * np.exp(-t / .6) + .3 * np.sin(4 * np.pi * f * t) * np.exp(-t / .2)) * np.minimum(1, t / .004)
for t0, ns in ACC:
    for i, n in enumerate(ns): pose(mus, nappe(n, 5.0 if t0 < 20 else 2.0), t0 - (.5 if t0 else 0) if t0 < 20 else 19.8, .042, -.45 + .3 * i)
    if t0 >= 20:
        for i, n in enumerate(["D4", "F#4", "A4", "D5"]): pose(mus, kal(n), 20.1 + i * .14, .13, -.3 + .2 * i)
        continue
    up = [m[:-1] + str(int(m[-1]) + 1) for m in ns[1:]]
    for j in range(8):
        if t0 == 0 and j < 2: continue
        pose(mus, kal(up[[0, 1, 2, 1, 2, 0, 1, 2][j]]), t0 + j * .5, .1 if j % 4 == 0 else .07, .35 * (-1) ** j)
ir = reverb_ir(2.4, .5); wet = np.stack([signal.fftconvolve(mus[c] + .35 * amb[c], ir[c])[:N] for c in range(2)])
m = mus + amb + wet * .3; m = np.stack([filt(c, "highpass", 32) for c in m]); m *= .5 / np.abs(m).max(); k = int(.7 * SR); m[:, -k:] *= np.linspace(1, 0, k) ** 1.4
sf.write(HERE / "music.wav", m.T, SR, subtype="PCM_24")
b = [i * .5 for i in range(45)]
json.dump(dict(bpm=120, period=.5, offset=0, beats=b, detected=[], sections={"main": [0, 44]}, source="audio/score.py"), open(HERE.parent / "beats.json", "w"))
