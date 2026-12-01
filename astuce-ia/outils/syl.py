import sys, json, wave, struct, math, re
import numpy as np
w = wave.open(sys.argv[1]); sr = w.getframerate(); x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(float)/32768
# band-limit energy 300-3000Hz via simple FFT per frame
hop = int(sr*0.01); win = int(sr*0.03)
frames = [x[i:i+win] for i in range(0, len(x)-win, hop)]
han = np.hanning(win); freqs = np.fft.rfftfreq(win, 1/sr); band = (freqs>300)&(freqs<3000)
e = np.array([np.sum(np.abs(np.fft.rfft(f*han))[band]**2) for f in frames])
db = 10*np.log10(e+1e-12)
k = np.ones(5)/5; dbs = np.convolve(db, k, mode='same')
mx = np.percentile(dbs, 99); thr = mx - 25
peaks=[]
for i in range(2, len(dbs)-2):
    if dbs[i] > thr and dbs[i]==max(dbs[i-2:i+3]):
        # dip of >= 2 dB from previous peak
        if peaks:
            j = peaks[-1]
            if i-j < 8: 
                if dbs[i] > dbs[j]: peaks[-1]=i
                continue
            if min(dbs[j:i+1]) > min(dbs[i], dbs[j]) - 2: 
                if dbs[i] > dbs[j]: peaks[-1]=i
                continue
        peaks.append(i)
t = [p*0.01 + 0.015 for p in peaks]
json.dump(t, open(sys.argv[2],'w'))
print(len(t), 'peaks', t[:5], t[-5:])
