import json, re
S = json.load(open('script.json')); P = json.load(open('peaks.json'))
OV = {"IA":2,"Character.AI":5,"chatbots":2,"Jumota":3,"Agency":3,"l'IA":2,"coffre-fort":2,"Abonne-toi":3,"l'actu":2,"Un":1,"Deux":1,"Trois":1,"Quarante":2}
def syl(w):
    c = w.strip(".,:;!?«»")
    if c in OV: return OV[c]
    s = c.lower()
    s = re.sub(r"(es|ent|e)$", "", s) if len(s) > 3 else s
    n = len(re.findall(r"[aeiouyàâäéèêëîïôöùûü]+", s))
    return max(1, n)
pauses = [(0,1.66),(5.00,5.71),(10.26,10.52),(11.26,11.64),(11.86,12.15),(17.18,17.44),(18.07,18.82),(22.47,23.02),(28.13,28.40),(31.72,32.17),(32.56,32.97),(39.06,39.32),(43.63,43.89),(45.82,46.36),(50.38,50.73),(51.04,54.44)]
def pk_in(a,b): return sum(1 for t in P if a<=t<b)
# syllables per sentence
for s in S:
    s['words'] = s['text'].replace(' :', ':').split()
    s['syl'] = [syl(w) for w in s['words']]
    print(s['id'], sum(s['syl']))
print('total text syl', sum(sum(s['syl']) for s in S), 'peaks', len(P))
# peaks between pauses
for (a0,a1),(b0,b1) in zip(pauses, pauses[1:]):
    print(f"{a1:6.2f}-{b0:6.2f}  peaks={pk_in(a1,b0)}")

SPANS = {"hook":(1.66,5.00),"news1":(5.71,11.26),"news2":(11.64,18.07),"news3":(18.82,22.47),
         "lecon+un":(23.02,32.56),"deux":(32.97,39.06),"trois":(39.32,43.63),"fin1":(43.89,45.82),"fin2":(46.36,51.04)}
groups = [["hook"],["news1"],["news2"],["news3"],["lecon","un"],["deux"],["trois"],["fin1"],["fin2"]]
out = []
for g in groups:
    key = "+".join(g); a, b = SPANS[key]
    pk = [t for t in P if a <= t < b]
    words = [(s['id'], w, n) for s in S if s['id'] in g for w, n in zip(s['words'], s['syl'])]
    tot = sum(n for _, _, n in words); cum = 0
    def at(c):  # time of cumulative syllable position c (0..tot)
        x = c / tot * len(pk)
        if x <= 0: return a
        i = int(x); fr = x - i
        t0 = a if i == 0 else pk[i-1]
        t1 = pk[i] if i < len(pk) else b
        # start of syllable ~ 0.08s before nucleus
        return max(a, (t0 + (t1 - t0) * fr) - 0.0)
    for sid, w, n in words:
        st = max(a, (pk[min(len(pk)-1, int(cum/tot*len(pk)))] - 0.09) if cum > 0 else a)
        cum += n
        en = b if cum >= tot else max(st + 0.12, pk[min(len(pk)-1, int(cum/tot*len(pk)))] - 0.09)
        out.append({"s": sid, "w": w, "t0": round(st, 3), "t1": round(en, 3)})
json.dump(out, open('words.json','w'), ensure_ascii=False, indent=0)
for o in out: print(f"{o['t0']:6.2f} {o['t1']:6.2f} {o['s']:6} {o['w']}")
