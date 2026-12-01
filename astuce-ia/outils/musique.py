# Fond musical original (synthétisé) : 120 BPM, la mineur, Am - F - C - G. Durée = vidéo accélérée.
import numpy as np, wave, sys
SR = 48000; DUR = float(sys.argv[1]); BPM = 120; B = 60 / BPM
n = int(SR * DUR); L = np.zeros(n); R = np.zeros(n)
rng = np.random.default_rng(3)
def note(m): return 440 * 2 ** ((m - 69) / 12)
def add(buf, t, x, g=1.0):
    i = int(t * SR); k = min(len(x), n - i)
    if k > 0: buf[i:i + k] += x[:k] * g
def env(N, a, r):
    e = np.ones(N); A = int(a * SR); Rr = int(r * SR)
    if A: e[:A] = np.linspace(0, 1, A)
    if Rr: e[-Rr:] *= np.linspace(1, 0, Rr)
    return e
def kick():
    t = np.arange(int(SR * .32)) / SR
    return np.sin(2 * np.pi * (48 * t + 90 / 18 * (1 - np.exp(-t * 18)))) * np.exp(-t * 9)
def hat(o=False):
    N = int(SR * (.18 if o else .05)); x = rng.standard_normal(N)
    x = np.diff(np.concatenate([[0], x]))  # passe-haut grossier
    return x * np.exp(-np.arange(N) / SR * (18 if o else 70))
def clap():
    N = int(SR * .22); x = rng.standard_normal(N)
    x = np.convolve(x, np.ones(6) / 6, 'same'); e = np.exp(-np.arange(N) / SR * 22)
    for d in (0.0, 0.012, 0.024): e[int(d * SR):] += 0.0
    return x * e
def saw(f, N, det=0.0):
    t = np.arange(N) / SR; y = 0
    for k in range(1, 12): y = y + np.sin(2 * np.pi * f * (1 + det) * k * t) / k
    return y
def lowpass(x, a):
    y = np.zeros_like(x); acc = 0.0
    for i in range(len(x)): acc += a * (x[i] - acc); y[i] = acc
    return y
CH = [(57, [57, 60, 64]), (53, [53, 57, 60]), (48, [48, 52, 55]), (55, [55, 59, 62])]  # Am F C G
bar = 4 * B; nb = int(DUR / bar) + 1
# nappes (une par mesure, 2 mesures par accord)
for b in range(nb):
    root, ch = CH[(b // 2) % 4]
    N = int(bar * SR)
    pad = sum(saw(note(m + 12), N, d) for m in ch for d in (-0.003, 0.003))
    pad = lowpass(pad, 0.035) * env(N, 0.25, 0.3)
    add(L, b * bar, pad, 0.05); add(R, b * bar, pad, 0.05)
    # basse : croches sur la fondamentale
    for s in range(8):
        Nn = int(B / 2 * SR * 0.9); f = note(root - 12)
        t = np.arange(Nn) / SR
        bs = (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)) * env(Nn, 0.005, 0.06)
        g = 0.22 if s % 2 == 0 else 0.15
        add(L, b * bar + s * B / 2, bs, g); add(R, b * bar + s * B / 2, bs, g)
    # arpège pincé (doubles croches, une sur deux)
    arp = ch + [ch[0] + 12]
    for s in range(8):
        Nn = int(SR * 0.22); m = arp[s % 4] + 12
        t = np.arange(Nn) / SR
        pl = np.sin(2 * np.pi * note(m) * t) * np.exp(-t * 14) + 0.3 * np.sin(4 * np.pi * note(m) * t) * np.exp(-t * 20)
        pan = 0.3 + 0.4 * (s % 2)
        add(L, b * bar + s * B / 2 + B / 4, pl, 0.05 * (1 - pan)); add(R, b * bar + s * B / 2 + B / 4, pl, 0.05 * pan)
# batterie : entrée après l'accroche (mesure 1), coupure de 2 temps avant la fin
for i in range(int(DUR / B) + 1):
    t = i * B
    if t < 2 * B: continue
    add(L, t, kick(), 0.5); add(R, t, kick(), 0.5)
    if i % 2 == 1: add(L, t, clap(), 0.10); add(R, t, clap(), 0.12)
    add(L, t + B / 2, hat(True), 0.05); add(R, t + B / 2, hat(True), 0.06)
    for q in (0, 0.25, 0.75): add(L, t + q * B, hat(), 0.03); add(R, t + q * B, hat(), 0.035)
st = np.stack([L, R], 1)
fade = int(1.5 * SR); st[-fade:] *= np.linspace(1, 0, fade)[:, None]; st[:int(.3 * SR)] *= np.linspace(0, 1, int(.3 * SR))[:, None]
st /= np.abs(st).max() * 1.12
with wave.open('musique.wav', 'w') as f:
    f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes((st * 32767).astype('<i2').tobytes())
print('ok')
