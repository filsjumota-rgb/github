# /// script
# requires-python = ">=3.10"
# dependencies = ["librosa>=0.10", "numpy", "scipy", "soundfile"]
# ///
"""Musique africaine (afro-pop façon makossa / soukous) pour le dessin animé « Les étoiles de Josiane » (épisode 5).
120 BPM, 4/4, 120 temps = 60 s, do majeur. Guitare soukous en arpèges (Karplus-Strong), guitare rythmique
en contretemps, basse syncopée, tambour parlant (glissando), congas, shaker, clap.
Écrit audio/music.wav et beats.json (grille mesurée sur la batterie seule)."""
import json, os, sys
from pathlib import Path
import numpy as np
import soundfile as sf
from scipy import signal

SKILL = Path(os.environ["MOTION_REEL_SKILL"])
sys.path.insert(0, str(SKILL / "scripts"))
from dsp import *  # noqa

HERE = Path(__file__).resolve().parent
FILM = HERE.parent
BPM, BEAT, DUR = 120, 0.5, 60.0
N = int(SR * DUR)
seed(20261220)
T = lambda b: b * BEAT

_ks = {}
def guit(note, length=0.35, bright=0.75, gain=1.0):
    k = (note, round(length, 3), bright)
    if k not in _ks:
        _ks[k] = filt(ks_pluck(hz(note), length, bright, 0.0), "highpass", 180)
    return _ks[k] * gain

def talking(glide, gain=1.0, up=True):
    x = bayan("ge", glide)
    return x * gain

def conga(high=True):
    return dayan("na", 330 if high else 220) * 0.8

def shaker():
    n = int(0.08 * SR); t = tvec(n)
    return filt(rng.standard_normal(n), "bandpass", [4000, 11000]) * np.exp(-t / 0.018)

PROG = [["C", "E", "G"], ["F", "A", "C"], ["G", "B", "D"], ["C", "E", "G"]]
ROOT = ["C2", "F2", "G2", "C2"]
FIFTH = ["G2", "C3", "D3", "G2"]

def main():
    drums, perc, bass, gtr, keysb = (Bus(DUR, BPM) for _ in range(5))
    def sec(b):
        if b < 12: return "intro"
        if 56 <= b < 66: return "break"
        if b >= 112: return "outro"
        return "main"
    for bar in range(30):
        b0 = bar * 4
        s = sec(b0)
        ch = bar % 4
        tri = PROG[ch]
        # --- batterie
        if s in ("main", "outro") or (s == "break" and bar % 2 == 0):
            for kb in (0, 1.5, 2, 3.5) if s == "main" else (0, 2):
                drums.add(kick(), b0 + kb, 0.85)
            for cb in (1, 3):
                drums.add(clap(True), b0 + cb, 0.35, pan=0.05)
        for i in range(16):
            acc = 0.16 if i % 4 == 2 else (0.1 if i % 2 else 0.06)
            if s == "intro" and bar < 1: acc *= 0.5
            drums.add(shaker(), b0 + i * 0.25, acc, pan=0.3 if i % 2 else -0.2)
        # --- tambour parlant + congas
        tk = [(0.5, 0.6, 0.5), (1.25, 1.2, 0.45), (2.5, 0.4, 0.5), (3.25, 1.5, 0.55), (3.75, 0.8, 0.4)]
        if s != "outro" or bar < 29:
            for (pb, gl, g) in tk:
                if s == "break" and pb not in (0.5, 2.5): continue
                perc.add(talking(gl), b0 + pb, g, pan=-0.25)
            for pb in (0.75, 1.75, 2.75, 3.25):
                perc.add(conga(pb % 1 == 0.75), b0 + pb, 0.25, pan=0.35)
        # --- basse syncopée
        if s != "intro" or bar >= 2:
            for (bb, which, ln) in [(0, ROOT, 0.9), (1.5, FIFTH, 0.4), (2, ROOT, 0.4), (2.75, FIFTH, 0.3), (3.5, ROOT, 0.4)]:
                if s == "break" and bb not in (0, 2): continue
                bass.add(bass_note(which[ch], T(ln), 900), b0 + bb, 0.55)
        # --- guitare rythmique : accords en contretemps
        for ob in (0.5, 1.5, 2.5, 3.5):
            for j, nt in enumerate(tri):
                gtr.add(guit(nt + "4", 0.18, 0.55, 0.35), b0 + ob + j * 0.012, 1.0, pan=-0.35)
        # --- guitare soukous (sebene) : arpèges en doubles croches, plus haut dans la partie principale
        if s in ("main", "outro") or (s == "intro" and bar >= 1):
            octv = "5" if s == "main" and bar % 8 >= 4 else "4"
            pat = [0, 1, 2, 1, 2, 0, 1, 2, 0, 2, 1, 0, 1, 2, 1, 0]
            for i, p in enumerate(pat):
                nt = tri[p] + (octv if p else str(int(octv) + 1))
                gtr.add(guit(nt, 0.3, 0.85, 0.5 if i % 4 == 0 else 0.33), b0 + i * 0.25, 1.0, pan=0.3)
        # --- clavier doux
        keysb.add(pad_chord([tri[0] + "3", tri[1] + "4", tri[2] + "4"], T(4), 1600, 0.2, 0.4), b0, 0.12)
    # fin : accord final tenu
    gtr.add(guit("C5", 1.6, 0.9, 0.6), 116, 1.0); gtr.add(guit("E5", 1.6, 0.9, 0.5), 116.05, 1.0); gtr.add(guit("G5", 1.6, 0.9, 0.5), 116.1, 1.0)
    bass.add(bass_note("C2", T(3), 700), 116, 0.6); drums.add(crash(1.8), 116, 0.3)

    kick_t = [T(b) for b in range(12, 116, 2)]
    pump = sidechain(kick_t, bass.x.shape[1], 0.3, 0.1)
    ir = reverb_ir(1.3, 0.3)
    wet_src = gtr.x * 0.3 + keysb.x * 0.4 + perc.x * 0.1
    wet = np.stack([signal.fftconvolve(wet_src[c], ir[c])[: wet_src.shape[1]] for c in range(2)])
    bed = drums.x * 0.8 + perc.x * 0.75 + bass.x * pump * 0.85 + gtr.x * 0.7 + keysb.x * pump * 0.6 + wet * 0.4
    bed = np.stack([filt(c, "highpass", 30) for c in bed])[:, :N]
    bed /= np.abs(bed).max() + 1e-9; bed *= 0.5
    fade = int(0.6 * SR); bed[:, -fade:] *= np.linspace(1, 0, fade) ** 2
    sf.write(HERE / "music.wav", bed.T, SR, subtype="PCM_24")
    grid_src = drums.x[:, :N].mean(axis=0)
    grid = measure_beats(grid_src, SR, BPM, n_beats=121)
    grid.update({"designed_bpm": BPM, "downbeats": grid["beats"][::4],
                 "sections": {"intro": [0, 12], "main": [12, 56], "break": [56, 66], "main2": [66, 112], "end": [112, 120]},
                 "source": "audio/score.py, batterie seule"})
    (FILM / "beats.json").write_text(json.dumps(grid, indent=1))
    print(f"beats: {grid['bpm']} bpm, offset {grid['offset']*1000:.1f} ms, {grid['fit_inliers']} inliers")

if __name__ == "__main__":
    main()
