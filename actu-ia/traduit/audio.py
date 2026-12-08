"""Audio du montage « Traduit » : voix nettoyée + accélérée x1.2, musique synthétisée, mix -14 LUFS."""
import subprocess, sys, wave, numpy as np
SRC, OUT = sys.argv[1], sys.argv[2]           # vidéo source, dossier de travail
T0, T1, SPEED, SR = 0.35, 51.95, 1.2, 48000
DUR = (T1 - T0) / SPEED
def ff(*a): subprocess.run(["ffmpeg", "-v", "error", "-y", *a], check=True)

# 1) Voix : coupe, débruitage, égalisation, compression, vitesse x1.2 (sans changer la hauteur)
ff("-ss", str(T0), "-to", str(T1), "-i", SRC, "-vn", "-ac", "1", "-ar", str(SR),
   "-af", "highpass=f=85,afftdn=nf=-28:nr=18,lowpass=f=13000,"
          "acompressor=threshold=-20dB:ratio=3:attack=8:release=120,atempo=1.2,"
          "afade=t=in:d=0.05", f"{OUT}/voice.wav")

# 2) Musique synthétisée (aucun droit d'auteur) : pad + kick doux + charleston, 100 BPM
rng = np.random.default_rng(7)
n = int((DUR + 1.5) * SR); t = np.arange(n) / SR
bpm = 108; beat = 60 / bpm; bar = 4 * beat
chords = [[50, 53, 57, 60], [46, 50, 53, 57], [53, 57, 60, 64], [48, 52, 55, 62]]  # Dm7 Bbmaj7 Fmaj7 Cadd9
f = lambda m: 440 * 2 ** ((m - 69) / 12)
mus = np.zeros(n)
for i in range(int(n / SR / bar) + 1):
    s = int(i * bar * SR); e = min(n, int((i + 1) * bar * SR) + int(.3 * SR))
    if s >= n: break
    tt = np.arange(e - s) / SR
    env = np.minimum(1, tt / .4) * np.exp(-tt * .25)
    for m in chords[i % 4]:
        mus[s:e] += .05 * env * (np.sin(2*np.pi*f(m)*tt) + .3*np.sin(2*np.pi*2*f(m)*tt + .5))
    bass = chords[i % 4][0] - 12
    mus[s:e] += .09 * np.exp(-tt * 1.2) * np.sin(2*np.pi*f(bass)*tt)
    # arpège pincé (croches) pour donner du rythme
    for j in range(8):
        a0 = s + int(j * beat / 2 * SR); a1 = min(n, a0 + int(.4 * SR))
        if a0 >= n: break
        ta = np.arange(a1 - a0) / SR; nt = chords[i % 4][[0, 2, 3, 1, 2, 3, 1, 2][j]] + 12
        mus[a0:a1] += .035 * np.exp(-ta * 9) * np.sign(np.sin(2*np.pi*f(nt)*ta)) * .5
def hit(at, sig):
    s = int(at * SR); e = min(n, s + len(sig)); mus[s:e] += sig[:e - s]
kt = np.arange(int(.35 * SR)) / SR
kick = .5 * np.exp(-kt * 14) * np.sin(2*np.pi*(48 + 70*np.exp(-kt*30))*kt)
ht = np.arange(int(.05 * SR)) / SR
hat = .05 * np.exp(-ht * 90) * np.diff(rng.standard_normal(len(ht) + 1))
k = 0
while k * beat < n / SR:
    if k % 4 in (0, 2) or (k % 8 == 7): hit(k * beat, kick)
    hit(k * beat + beat / 2, hat); k += 1
mus /= np.abs(mus).max(); mus *= .5
fade = np.ones(n); fo = int(1.2 * SR); fade[-fo:] = np.linspace(1, 0, fo)
mus *= fade
with wave.open(f"{OUT}/music.wav", "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((mus * 32767).astype(np.int16).tobytes())

# 3) Mix : musique baissée sous la voix (ducking), mastering -14 LUFS / -1 dBTP
ff("-i", f"{OUT}/voice.wav", "-i", f"{OUT}/music.wav", "-filter_complex",
   "[1]volume=0.32[m];[0]asplit[v][sc];[m][sc]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=300[md];"
   f"[v][md]amix=inputs=2:normalize=0:duration=first,atrim=0:{DUR:.3f},"
   "loudnorm=I=-14:TP=-1:LRA=9,volume=1.2dB,alimiter=limit=0.89,aresample=48000", "-ac", "2", f"{OUT}/mix.wav")
print(f"durée {DUR:.2f}s")
