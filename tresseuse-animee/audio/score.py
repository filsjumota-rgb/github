# /// script
# requires-python = ">=3.10"
# dependencies = ["librosa>=0.10", "numpy", "scipy", "soundfile"]
# ///
"""Deux musiques douces pour « La tresseuse du jour » (22 s, 120 bpm), sans bruitages.
A = piano électrique chaud ; B = kalimba. Écrit audio/music-a.wav et music-b.wav."""
import os, sys
from pathlib import Path
import numpy as np, soundfile as sf
from scipy import signal
sys.path.insert(0, os.environ["MOTION_REEL_SKILL"] + "/scripts")
from dsp import *  # noqa
HERE = Path(__file__).resolve().parent
BPM, DUR = 120, float(os.environ.get('DUREE', 22))
N = int(SR * DUR)
seed(7)
# Fa - Do/Mi - Rém - Sib : une boucle simple et chaleureuse, 4 temps par accord
CH = [["F3", "A3", "C4", "E4"], ["E3", "G3", "C4", "E4"], ["D3", "F3", "A3", "C4"], ["A#2", "F3", "A3", "D4"]]
BA = ["F2", "C2", "D2", "A#1"]
MEL = [[(0, "A4"), (1, "C5"), (1.5, "D5"), (2.5, "C5")], [(0, "G4"), (1, "C5"), (2.5, "E5")],
       [(0, "D5"), (1, "C5"), (1.5, "A4"), (2.5, "F4")], [(0, "F4"), (1, "A4"), (1.5, "C5"), (2.5, "D5")]]

def doux(note, L, dec, brillant):
    n = int(L * SR); t = tvec(n); f = hz(note)
    x = np.sin(2 * np.pi * f * t) * np.exp(-t / dec) + brillant * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t / (dec * .4)) \
        + brillant * .35 * np.sin(2 * np.pi * 5.4 * f * t) * np.exp(-t / .03)
    a = int(.004 * SR); x[:a] *= np.linspace(0, 1, a); r = int(.05 * SR); x[-r:] *= np.linspace(1, 0, r)
    return x
def basse(note, L):
    n = int(L * SR); t = tvec(n); f = hz(note)
    return (np.sin(2 * np.pi * f * t) + .25 * np.sin(4 * np.pi * f * t)) * adsr(n, .012, .15, .7, .12)
def shaker():
    n = int(.07 * SR); t = tvec(n)
    return filt(rng.standard_normal(n), "bandpass", [5000, 10000]) * np.exp(-t / .016) * np.minimum(1, t / .006)

def faire(version, sortie):
    dr, bs, ac, me = (Bus(DUR, BPM) for _ in range(4))
    for bar in range(int(DUR // 2)):
        b, c = bar * 4, bar % 4
        fin = bar == int(DUR // 2) - 1
        if fin: c = 0
        for i, nt in enumerate(CH[c]):
            if version == "a":
                ac.add(doux(nt, 3.0 if fin else 1.9, 1.1, .3), b + i * .03, .5, pan=-.3 + .2 * i)
                if not fin: ac.add(doux(nt, .8, .5, .25), b + 2.5 + i * .02, .28, pan=-.3 + .2 * i)
            elif not fin:
                for r in (i * .5, 2 + i * .5): ac.add(doux(nt[:-1] + str(int(nt[-1]) + 1), .9, .3, .4), b + r, .36, pan=-.35 + .23 * i)
            else: ac.add(doux(nt[:-1] + str(int(nt[-1]) + 1), 2.0, .8, .4), b + i * .12, .4, pan=-.35 + .23 * i)
        bs.add(basse(BA[c], 1.6 if fin else .85), b, .6)
        if fin: continue
        bs.add(basse(BA[c], .4), b + 2.5, .45)
        if bar >= 1:
            for d, nt in (MEL[c] if bar % 8 < 4 else [(a + .5 * (a > 0), n) for a, n in reversed([(x, y) for (x, _), (_, y) in zip(MEL[c], MEL[c][::-1])])]): me.add(doux(nt, 1.2, .55, .3 if version == "a" else .5), b + d, .42 if version == "a" else .5, pan=.12)
        if 12 <= bar < 15 and DUR > 30: continue   # respiration au milieu
        for k in (0, 1, 2, 3): dr.add(filt(kick(True), "lowpass", 3000), b + k, .7 if k % 2 == 0 else .5)
        if bar >= 1:
            for k in (1, 3): dr.add(filt(clap(True), "lowpass", 5000), b + k, .24)
        for i in range(8): dr.add(shaker(), b + i * .5, .11 if i % 2 else .06, pan=.2)
    ir = reverb_ir(1.4, .35); src = ac.x * .35 + me.x * .45
    wet = np.stack([signal.fftconvolve(src[i], ir[i])[:src.shape[1]] for i in range(2)])
    m = (dr.x * .8 + bs.x * .8 + ac.x * .55 + me.x * .7 + wet * .22)[:, :N]
    m = np.stack([filt(c, "highpass", 35) for c in m])
    m *= .5 / np.abs(m).max(); f = int(.9 * SR); m[:, -f:] *= np.linspace(1, 0, f) ** 1.5
    sf.write(HERE / sortie, m.T, SR, subtype="PCM_24")
faire("b", "music.wav")
