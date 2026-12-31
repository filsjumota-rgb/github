# /// script
# requires-python = ">=3.10"
# dependencies = ["librosa>=0.10", "numpy", "scipy", "soundfile"]
# ///
"""Musique douce des vœux 2027 (40 s, 120 BPM, ré majeur) : tout est synthétisé, aucun droit à payer. score.py <jumota|tresseuses>
0-3 s nuit calme ; 3-15 s rubans et mercis ; 15-17 s attente (tic-tac feutré) ; 17 s minuit ; 17,5 à 19 s les ballons ; 22-29,5 s les souhaits ; 29,5 s les vœux ; 35 s signature."""
import os, sys
from pathlib import Path
import numpy as np, soundfile as sf
from scipy import signal
sys.path.insert(0, os.environ["MOTION_REEL_SKILL"] + "/scripts")
from dsp import *  # noqa
TAU = 2 * np.pi
M = sys.argv[1]; A = M == "tresseuses"; DUR = 40.0; N = int(SR * DUR); seed(2027); HERE = Path(__file__).resolve().parent
def marimba(note, g=1.0, L=.7):
    f = hz(note); t = tvec(int(L * SR)); a = np.minimum(1, t / .004)
    return g * a * (np.sin(TAU * f * t) * np.exp(-t / .22) + .22 * np.sin(TAU * 3.93 * f * t) * np.exp(-t / .05))
def cloche(note, g=1.0, L=2.2):
    f = hz(note); t = tvec(int(L * SR)); a = np.minimum(1, t / .006)
    return g * a * sum(k * np.sin(TAU * f * r * t) * np.exp(-t / d) for r, k, d in ((1, 1, .8), (2.0, .3, .45), (3.01, .1, .2)))
def souffle(L, f0, f1, g):
    n = int(L * SR); t = np.linspace(0, 1, n); x = sweep_filter(rng.standard_normal(n), f0 * (f1 / f0) ** t, "bandpass", .8); return g * x[:n] * np.sin(np.pi * t) ** 2
pad, mel, bas, bat, fx = (Bus(DUR, 120) for _ in range(5))
CH = [("D", "F#", "A", "D2"), ("B", "D", "F#", "B1"), ("G", "B", "D", "G1"), ("A", "C#", "E", "A1")]
def accord(s, i, L, g, cut): a, b, c, _ = CH[i]; pad.add(pad_chord([a + "3", b + "4", c + "4", a + "4"], L + .5, cut, .35, .5), 0, g, at=s)
def basse(s, i, L, g=.5): bas.add(bass_note(CH[i][3], L, 700), 0, g, at=s)
# nuit : une nappe, quelques notes
accord(0, 1, 3, .16, 900)
for s, n in ((.5, "F#4"), (1, "A4"), (1.5, "B4"), (2, "D5"), (2.5, "F#5")): mel.add(marimba(n, .5), 0, .35, at=s, pan=.2)
fx.add(souffle(1.0, 300, 1500, .5), 0, .35, at=2.3)
# rubans : un accord par objet
for k in range(8): accord(3 + 1.5 * k, k % 4, 1.5, .2 + .004 * k, 1800); basse(3 + 1.5 * k, k % 4, .8); basse(3.75 + 1.5 * k, k % 4, .4, .35)
ARP = [0, 1, 2, 1, 2, 1]
def motif(s0, k, g, oc=0, n=6):
    for i in range(n): a = CH[k][ARP[i % 6]]; mel.add(marimba(a + str(5 + oc if i % 6 in (2, 4) else 4 + oc), .55), 0, g, at=s0 + i * .25, pan=(-.35, .3)[i % 2])
for k in range(8): motif(3 + 1.5 * k, k % 4, .42, 1 if k > 5 else 0)
def rythme(s0, s1, g):
    b = s0
    while b < s1 - .01:
        bat.add(kick(True), 0, g, at=b)
        if A:   # percussion à main, façon Cameroun
            for o, h, q in ((.375, 1, .26), (.625, 0, .3), (.875, 1, .22)): bat.add(filt(dayan("na", 300 if h else 210), "lowpass", 2200), 0, g * q, at=b + o * 1.0, pan=.3 if h else -.3)
        n = int(.06 * SR)
        for j in range(4): bat.add(filt(rng.standard_normal(n), "bandpass", [3000, 6500]) * np.exp(-tvec(n) / .016) * np.minimum(1, tvec(n) / .004), 0, g * (.13 if j % 2 else .06), at=b + j * .25, pan=.25)
        b += 1.0 if A else .5
rythme(4.5, 15, .55)
fx.add(souffle(.9, 1400, 350, .5), 0, .3, at=14.4)
# attente : nappe basse, tic-tac feutré
accord(15, 3, 2, .15, 900)
for j in range(4): n = int(.05 * SR); fx.add(filt(rng.standard_normal(n), "bandpass", [700 if j % 2 else 950, 2200]) * np.exp(-tvec(n) / .01), 0, .3, at=15 + j * .5); mel.add(marimba("A3" if j % 2 else "E4", .5), 0, .3, at=15 + j * .5)
fx.add(souffle(1.3, 300, 2200, .5), 0, .4, at=15.9)
# minuit : grand accord, puis quatre ballons
accord(17, 0, 2, .3, 2400); basse(17, 0, 1.6, .7); bat.add(kick(True), 0, .8, at=17)
for i, n in enumerate(("D5", "F#5", "A5", "D6")): fx.add(cloche(n, .3), 0, .28, at=17 + i * .03)
for s, n in ((17.5, "D5"), (18, "F#5"), (18.5, "A5"), (19, "D6")): mel.add(cloche(n, .6), 0, .42, at=s); mel.add(marimba(n[:-1] + "4", .7), 0, .4, at=s); bat.add(kick(True), 0, .4, at=s)
for k, s in ((0, 19), (2, 20), (3, 21)): accord(s, k, 1, .27, 2400); basse(s, k, .8, .6); motif(s, k, .48, n=4)
# souhaits : un accord et une cloche par souhait
for i, k in enumerate((0, 1, 2, 3, 0)): s = 22 + 1.5 * i; accord(s, k, 1.5, .25, 2200); basse(s, k, .8, .55); basse(s + .75, k, .4, .35); motif(s, k, .44); mel.add(cloche(("D6", "B5", "G5", "A5", "D6")[i], .5), 0, .3, at=s)
rythme(19, 35, .68)
# vœux, puis signature
for k, s in ((2, 29.5), (3, 31), (1, 32.5)): accord(s, k, 1.5, .24, 2200); basse(s, k, .8, .55); basse(s + .75, k, .4, .35); motif(s, k, .45)
accord(34, 3, 1, .24, 2200); basse(34, 3, .8, .5); motif(34, 3, .45, n=4)
accord(35, 0, 4.8, .3, 2200); basse(35, 0, 4, .6); bat.add(kick(True), 0, .6, at=35)
for i, n in enumerate(("D4", "A4", "D5", "F#5", "A5", "D6")): mel.add(cloche(n, .5, 3), 0, .34, at=35.0 + i * .125, pan=(-.3, .3)[i % 2])
for i, n in enumerate(("F#5", "A5", "D5", "A4", "D5")): mel.add(marimba(n, .5), 0, .34, at=36.5 + i * .5)
ir = reverb_ir(1.8, .4); src = pad.x * .3 + mel.x * .5 + fx.x * .4; wet = np.stack([signal.fftconvolve(src[c], ir[c])[:src.shape[1]] for c in range(2)])
m = pad.x * .8 + mel.x * .8 + bas.x * .8 + bat.x * .8 + fx.x * .7 + wet * .35
m = np.stack([filt(filt(c, "highpass", 35), "lowpass", 7500) for c in m])[:, :N]; m = m / np.abs(m).max() * .7; f = int(1.4 * SR); m[:, -f:] *= np.linspace(1, 0, f) ** 1.5
sf.write(HERE / f"{M}.wav", m.T, SR, subtype="PCM_24"); print(M, [round(float(np.sqrt(np.mean(m[:, int(a * SR):int(b * SR)] ** 2))), 3) for a, b in ((0, 3), (3, 15), (15, 17), (17, 22), (22, 29), (29, 35), (35, 40))])
