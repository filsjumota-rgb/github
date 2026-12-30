"""Face caméra : silences raccourcis, passages retirés, vitesse 1,2, sous-titres calés. Usage : python3 montage.py <video> [--images]"""
import sys, json, re, subprocess, os
V = sys.argv[1]; H = os.path.dirname(os.path.abspath(__file__)); FPS = 30; VIT = 1.2
RETIRE = [(22.65, 29.62), (169.52, 171.18)]   # indication de tournage lue à voix haute ; année mal prononcée
mx = float(re.search(r'max_volume: (-?[\d.]+)', subprocess.run(['ffmpeg', '-hide_banner', '-i', V, '-vn', '-ac', '1', '-af', 'volumedetect', '-f', 'null', '-'], capture_output=True, text=True).stderr)[1])
r = subprocess.run(['ffmpeg', '-hide_banner', '-i', V, '-ac', '1', '-ar', '16000', '-af', f'highpass=f=90,volume={-1 - mx}dB,silencedetect=-32.5dB:d=0.24', '-f', 'null', '-'], capture_output=True, text=True).stderr
st = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', r)]; en = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', r)]
GARDE = .2; cut = list(RETIRE)
for s in st:
    e = next((y for y in en if y > s), None)
    if e and s > .8 and e < 176.5 and e - s > GARDE + .06 and not any(a - .05 < e and s < b + .05 for a, b in RETIRE): cut.append((s + GARDE * .55, e - GARDE * .45))
cut.sort(); segs = []; a = .5
for s, e in cut: segs.append([a, s]); a = e
segs.append([a, 178.4]); S, t = [], 0.
for x, y in segs: x, y = round(x * 48000) / 48000, round(y * 48000) / 48000; S.append(dict(src=x, d=y - x, out=t / VIT)); t += y - x
n = int(t / VIT * FPS); dur = n / FPS
def out(s):
    for q in S:
        if s < q['src'] + q['d']: return round(q['out'] + max(0, s - q['src']) / VIT, 3)
    return dur
def src(o):
    q = [q for q in S if q['out'] <= o + 1e-6][-1]; return q['src'] + (o - q['out']) * VIT
ST = """0.75 Ton prochain *business*|1.57 se cache peut-être|2.5 derrière *ce canapé sale*.|4.35 Reste *jusqu'au bout* :|5.40 je te donne *les étapes*,|7.23 un exemple de *prix*|8.19 et les *erreurs*|8.94 à ne jamais faire.
10.89 Regarde ce canapé.|12.78 Tu l'aurais *jeté* ?|14.01 Regarde-le *maintenant* !|15.42 Des gens *paient*|16.44 pour ce résultat,|17.34 et tu peux en faire|18.54 *ton business*.|19.55 Moi, je travaille|20.28 avec une entreprise|21.03 qui fait ça.|21.92 *Je te montre.*
29.73 Le principe :|30.90 tu vas *chez le client*|32.10 avec ton matériel|33.75 et tu nettoies|34.7 ses *canapés*,|36.30 ses *fauteuils*,|37.2 ses *tapis*.|38.70 Pas de *boutique*.|39.84 Pas de *loyer*.|41.04 Ton vrai travail,|42.03 c'est *ton sourire*.
43.38 Avant de mouiller un canapé,|45.99 cherche *l'étiquette*.|47.49 Nettoyage *à l'eau*.|49.11 *Pas d'eau*,|49.83 seulement *un solvant* adapté.|52.17 *Les deux* sont possibles.|54.18 *Aspirateur* ou brosse|55.9 uniquement.|57.30 Et tu *testes* toujours|59.22 sur un petit *coin caché*.|61.44 Entraîne-toi d'abord|62.58 *chez toi*.
63.72 La machine s'appelle|65.19 un *injecteur-extracteur*.|68.07 Elle *envoie* le produit|69.48 et *aspire* la saleté.|71.82 Au Cameroun,|72.84 un modèle professionnel|74.0 peut coûter|74.70 jusqu'à *600 000 francs*.|76.50 Donc commence|77.40 par *louer*,|78.84 par un *petit modèle*,|80.34 ou en travaillant|81.21 avec *quelqu'un*|81.96 qui est déjà équipé.
84.27 Le plus simple,|85.83 c'est un prix|87.87 *par place*.|88.9 Exemple :|89.82 *3 000 francs* la place.|92.19 Une salle de *7 places*,|93.84 ça fait *21 000 francs*.|95.82 Tu enlèves *3 000 francs*|98.22 de produits|99.30 et *3 000 francs*|100.02 de transport.|100.74 Il reste *15 000 francs*,|103.08 avant l'usure de la machine.|104.58 Fais ce calcul|106.44 avec *les prix*|107.2 de ta boutique.
109.29 *Filme* chaque travail|110.52 avec *l'accord* du client.|112.68 Le même angle,|113.70 *avant* et *après*.|115.32 Publie-le|115.8 sur *Facebook*,|116.85 sur *TikTok*|117.90 et en *statut WhatsApp*.|120.15 Puis, va voir ceux|121.0 qui ont *beaucoup de sièges* :|123.48 les *hôtels*,|124.53 les *salons de coiffure*,|125.82 les *salles d'attente*.
127.14 Tu prends *des photos*|129.12 en arrivant.|130.23 Tu passes *l'aspirateur*.|132.03 Tu *testes* le produit.|133.71 Tu traites *les taches*.|135.45 Tu *nettoies*,|136.50 tu *aspires*|137.40 et tu expliques au client|139.0 comment *laisser sécher*,|141.66 *fenêtres ouvertes*.|142.86 En partant,|143.52 tu lui demandes|144.51 *un avis* et *un contact*.
146.97 *Le piège ?*|148.53 Ne promets *jamais*|149.55 d'enlever *toutes* les taches.|151.68 Certaines ont abîmé|153.18 le tissu|154.47 *pour toujours*.|155.9 Et ne mélange *jamais*|157.7 des produits entre eux,|159.00 surtout avec|160.2 de *l'eau de Javel*.|162.12 Ça peut dégager|165.21 un *gaz dangereux*.
167.61 Ce business,|168.54 tu peux *le lancer*.|171.24 *Abonne-toi*|172.20 et dis-moi|172.77 *en commentaire*|173.85 quelle idée de business|174.81 voudrais-tu|175.26 que je te *détaille*."""
sub = [(float(x.split(' ', 1)[0]), x.split(' ', 1)[1]) for l in ST.split('\n') for x in l.split('|')]
subs = [dict(t=out(s - .04), src=s, x=x) for s, x in sub]
for i, q in enumerate(subs): q['f'] = subs[i + 1]['t'] if i + 1 < len(subs) else dur - .3
coupes = [round(q['out'], 3) for q in S]
json.dump(dict(fps=FPS, n=n, dur=dur, vit=VIT, coupes=coupes, segs=S, subs=subs), open(H + '/montage.json', 'w'), ensure_ascii=False, indent=0)
json.dump(dict(title="Transforme un canapé en business, épisode 3", duration=dur, formats=['9x16'], poster=5), open(H + '/film.json', 'w'), ensure_ascii=False)
print('durée', round(dur, 2), 'coupes', len(S)); print(' '.join(f"{q['t']:.2f}:{q['x']}" for q in subs))
if '--images' in sys.argv:
    fa = ''.join(f"[0:a]atrim={s['src']:.6f}:{s['src'] + s['d']:.6f},asetpts=PTS-STARTPTS,afade=t=in:d=0.01,afade=t=out:st={s['d'] - .012:.5f}:d=0.012[a{i}];" for i, s in enumerate(S)) + ''.join(f'[a{i}]' for i in range(len(S))) + f"concat=n={len(S)}:v=0:a=1,highpass=f=85,afftdn=nf=-34,rubberband=tempo={VIT}:formant=preserved,equalizer=f=220:t=q:w=1:g=-1.5,equalizer=f=3400:t=q:w=1:g=2.5,volume=7dB,acompressor=threshold=-22dB:ratio=3:attack=6:release=120:makeup=3dB,aresample=48000[o]"
    pa = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-i', V, '-filter_complex', fa, '-map', '[o]', H + '/audio/vo.wav'])
    idx = [round(src((i + .5) / FPS) * FPS - .5) for i in range(n)]; u = sorted(set(idx)); pos = {k: i + 1 for i, k in enumerate(u)}
    json.dump([pos[k] for k in idx], open(H + '/visage.json', 'w'))
    R = []; a = b = u[0]
    for k in u[1:] + [10 ** 9]:
        if k == b + 1: b = k
        else: R.append((a, b)); a = b = k
    # l'image utilisée une fois sur six est sautée : sélection par intervalles puis renumérotation
    sel = '+'.join(f'between(n,{a},{b})' for a, b in R); TMP = H + '/audio/brut'; os.makedirs(TMP, exist_ok=True); open(H + '/audio/sel.txt', 'w').write(f"fps=30,select='{sel}'")
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', V, '-filter_script:v', H + '/audio/sel.txt', '-fps_mode', 'passthrough', '-q:v', '1', TMP + '/%05d.jpg'], check=True); pa.wait(); K = len(u); Q = K // 4 + 1
    F = "hqdn3d=2:1.5:3:3,scale=1440:2560:flags=lanczos,unsharp=7:7:0.7,eq=contrast=1.12:saturation=1.1:brightness=0.03:gamma=1.1,colorbalance=rm=.03:bm=-.03:rh=.02:bh=-.02"
    P = [subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-threads', '1', '-start_number', str(1 + k * Q), '-i', TMP + '/%05d.jpg', '-frames:v', str(Q), '-vf', F, '-q:v', '2', '-start_number', str(1 + k * Q), H + '/assets/face/%05d.jpg']) for k in range(4)]; [q.wait() for q in P]; __import__('shutil').rmtree(TMP); print('images', K, len(os.listdir(H + '/assets/face')))
