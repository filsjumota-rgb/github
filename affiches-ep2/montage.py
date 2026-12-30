"""Découpe la vidéo face caméra (silences raccourcis), cale les sous-titres : montage.json, audio/vo.wav, scratch frames.
Usage : python3 montage.py <video.mp4> <dossier images>"""
import sys, json, re, subprocess, os
V, D = sys.argv[1:3]; H = os.path.dirname(os.path.abspath(__file__))
sil = subprocess.run(['ffmpeg', '-hide_banner', '-i', V, '-ac', '1', '-ar', '16000', '-af', 'silencedetect=-32dB:d=0.3', '-f', 'null', '-'], capture_output=True, text=True).stderr
st = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', sil)]; en = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', sil)]
FPS = 30; segs = []; a = .36; paires = [(x, min(y for y in en if y > x)) for x in st if x > .5 and any(y > x for y in en)]
LONG = {119.514: .7, 2.17294: .3, 30.9133: .3, 52.4904: .35, 152.211: .35}   # respirations gardées avant les temps forts
for s, e in paires:
    g = e - s; garde = next((v for k, v in LONG.items() if abs(k - s) < .06), .24)
    if g > garde + .06: segs.append([a, s + garde * .55]); a = e - garde * .45
if e < 169: segs.append([a, 169.6])
else: segs[-1][1] = segs[-1][1] + .6
S, t = [], 0
for x, y in segs:
    f0 = round(x * FPS); n = round(y * FPS) - f0; S.append(dict(src=f0 / FPS, n=n, out=t / FPS)); t += n
def out(src):
    for s in S:
        if src < s['src'] + s['n'] / FPS: return round(s['out'] + max(0, src - s['src']), 3)
    return t / FPS
ST = """0.66 Une affiche|1.32 en *15 minutes*|2.97 Tout le monde|3.39 a besoin d'affiches|4.53 Avec *l'IA*,|5.64 tu peux en faire une|6.6 en une *quinzaine de minutes*|8.16 et des gens *paient* pour ça.
10.32 Aujourd'hui, deviens|11.16 le *créateur d'affiches*|12.18 de ton quartier.|13.86 *Promo* du week-end|15.18 *ouverture* d'une boutique|16.59 *soirée*|17.88 *culte* spécial|19.35 *menu* du restaurant|22.2 annonce de *recrutement*
23.67 Chaque semaine,|24.66 des *centaines* d'affiches|26.13 circulent sur WhatsApp,|27.42 Facebook…|28.89 Quelqu'un les fabrique.|30.0 *Pourquoi pas toi ?*
31.73 Un commerçant|32.31 veut *3 choses* :|34.5 une *belle* affiche|36.66 la *rapidité*|38.43 *pas trop cher*|39.45 et qui *donne envie*.
41.52 Beaucoup ne savent pas|42.39 utiliser les logiciels de design|44.97 et les *grandes agences*|46.11 sont *trop chères*|47.61 pour eux.|48.72 *Toi*, tu te places|49.74 *au milieu* :|50.37 rapide,|50.97 abordable|51.54 et *professionnel*.
53.25 Il te faut un *smartphone*|55.05 ou un ordinateur.|56.64 *Canva* et un outil|57.63 d'intelligence artificielle|58.86 pour trouver des *idées*,|60.69 des *textes*|61.65 et générer des *images*.
63.54 Avant de chercher|64.59 des clients,|65.58 prépare *5 modèles* :|67.2 une promo,|68.46 une ouverture,|70.32 un événement,|71.91 un menu|73.41 et un recrutement.|74.67 Ce sont tes *vitrines*.
76.65 Propose *2 formules* :|78.18 une affiche *à l'unité*|79.68 pour les urgences,|81.12 et un *pack*|81.99 de plusieurs affiches par mois,|84.48 un peu *moins cher* à l'unité|86.76 pour les clients réguliers.|88.71 Demande toujours|89.76 *une avance*|90.3 avant de commencer,|91.89 surtout au début.
94.08 Pour tes *3 premiers clients*,|95.97 publie tes modèles|97.59 dans ton *statut WhatsApp*|99.57 chaque jour,|100.53 avec ton *prix bien visible*.|103.83 Partage-les aussi|104.91 dans les *groupes Facebook*|105.99 de ton quartier|107.04 et de ta ville.|108.39 Les gens commandent|109.23 *ce qu'ils voient*.|110.28 Et après chaque commande,|111.81 demande au client|113.0 *l'autorisation*|114.0 de montrer ton affiche.|115.86 Chaque travail devient|117.84 une *nouvelle publicité*|118.95 pour toi.
119.85 *Attention !*|120.93 N'utilise *jamais* le logo|122.4 d'une *grande marque*,|123.75 ni une image|124.8 trouvée *au hasard*|126.51 sur Internet|127.71 sans en avoir le *droit*.|129.51 Utilise les éléments de Canva,|131.49 les photos de ton client|133.26 ou des images|134.22 que tu as générées.
135.57 *Mon astuce :*|136.17 avant chaque affiche,|137.91 demande à *l'IA*|139.02 *10 slogans*|140.07 pour la promo de ton client.|142.08 Garde *le meilleur* :|143.16 tu vas t'en servir|145.74 plus *rapidement*|147.3 et donner l'impression|150.06 de travailler avec|151.23 *une vraie agence*.
152.79 Alors, tu choisis quelle idée ?|155.34 L'épisode *1*|156.51 ou l'épisode *2* ?|157.86 Réponds *en commentaire*|159.01 et *abonne-toi* !|160.35 Dans l'épisode *3*,|161.73 je te montre|162.78 comment *gagner des clients*|165.06 avec le *montage vidéo*."""
sub = [(float(x.split(' ', 1)[0]), x.split(' ', 1)[1]) for l in ST.split('\n') for x in l.split('|')]
subs = [dict(t=out(s - .04), src=s, x=x) for s, x in sub]
for i, q in enumerate(subs): q['f'] = subs[i + 1]['t'] if i + 1 < len(subs) else t / FPS - .3
json.dump(dict(fps=FPS, n=t, dur=t / FPS, segs=S, subs=subs), open(H + '/montage.json', 'w'), ensure_ascii=False, indent=0)
print('durée', t / FPS, 'coupes', len(S)); print(' '.join(f"{q['t']:.2f}:{q['x']}" for q in subs))
if D != '-':
    os.makedirs(D, exist_ok=True)
    fa = ''.join(f"[0:a]atrim={s['src']:.5f}:{s['src'] + s['n'] / FPS:.5f},asetpts=PTS-STARTPTS,afade=t=in:d=0.012,afade=t=out:st={s['n'] / FPS - .015:.5f}:d=0.015[a{i}];" for i, s in enumerate(S)) + ''.join(f'[a{i}]' for i in range(len(S))) + f"concat=n={len(S)}:v=0:a=1,highpass=f=85,afftdn=nf=-32,equalizer=f=3200:t=q:w=1:g=2,acompressor=threshold=-22dB:ratio=3:attack=6:release=120:makeup=4dB,aresample=48000[o]"
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', V, '-filter_complex', fa, '-map', '[o]', H + '/audio/vo.wav'], check=True)
    sel = '+'.join(f"between(n,{round(s['src'] * FPS)},{round(s['src'] * FPS) + s['n'] - 1})" for s in S)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', V, '-vf', f"fps=30,select='{sel}',scale=1080:1920:flags=lanczos,unsharp=5:5:0.4,eq=contrast=1.04:saturation=1.06:brightness=0.025", '-fps_mode', 'passthrough', '-q:v', '3', D + '/%05d.jpg'], check=True); print('images', len(os.listdir(D)))
    import shutil, glob  # la vidéo d'origine peut finir quelques images trop tôt : on tient la dernière
    k = len(glob.glob(D + '/*.jpg'))
    for i in range(k + 1, t + 1): shutil.copy(f'{D}/{k:05d}.jpg', f'{D}/{i:05d}.jpg')
