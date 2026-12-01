import json, numpy as np, wave
SR = 48000; DUR = 54.4
W = json.load(open('words.json', encoding='utf-8'))
def wt(s, p): return next(w['t0'] for w in W if w['s'] == s and w['w'].strip('.,:').lower().startswith(p.lower()))
out = np.zeros(int(SR * DUR))
rng = np.random.default_rng(7)
def add(t, x, g):
    i = int(t * SR); n = min(len(x), len(out) - i); out[i:i + n] += x[:n] * g
def whoosh(L=0.45):
    n = int(SR * L); noise = rng.standard_normal(n)
    # passe-bande glissant simple : moyenne mobile de largeur décroissante
    env = np.sin(np.linspace(0, np.pi, n)) ** 2
    y = np.zeros(n); acc = 0.0
    for i in range(n):
        a = 0.02 + 0.25 * (i / n)  # coefficient du filtre passe-bas, s'ouvre
        acc += a * (noise[i] - acc); y[i] = acc
    return y * env / (np.abs(y).max() + 1e-9)
def pop(f=880, L=0.12):
    t = np.arange(int(SR * L)) / SR
    return np.sin(2 * np.pi * f * t * (1 + 0.6 * np.exp(-t * 40))) * np.exp(-t * 32)
def thud(L=0.35):
    t = np.arange(int(SR * L)) / SR
    return (np.sin(2 * np.pi * 70 * t * (1 + np.exp(-t * 25))) * np.exp(-t * 11) + 0.25 * rng.standard_normal(len(t)) * np.exp(-t * 60))
for t in [5.35, 11.45, 18.45, 22.75, 24.95, 32.77, 39.19, 43.76]:
    add(t - 0.22, whoosh(), 0.20)
for t in [wt('hook', 'vendues'), wt('news1', 'faillite'), wt('news2', 'vente'), wt('fin1', 'pas')]:
    add(t, thud(), 0.42)
for t in [0.15, wt('lecon', 'entrepreneur'), wt('news3', 'protéger'), 46.3]:
    add(t, pop(1046), 0.16)
for k in ['mots', 'numéros', 'données']:
    add(wt('un', k) + 0.35, pop(660), 0.16)
te = wt('deux', "l'entraîner"); add(te + 0.15, pop(1318, 0.08), 0.15)
ts = wt('trois', 'supprime')
for i in range(3): add(ts + 0.25 + i * 0.45, whoosh(0.25), 0.12)
add(ts + 1.5, pop(1568), 0.16)
add(wt('fin2', 'Abonne') + 0.4, pop(1760, 0.1), 0.18)
y = np.clip(out, -1, 1)
with wave.open('sfx.wav', 'w') as f:
    f.setnchannels(1); f.setsampwidth(2); f.setframerate(SR); f.writeframes((y * 32767).astype('<i2').tobytes())
print('ok', np.abs(y).max())
