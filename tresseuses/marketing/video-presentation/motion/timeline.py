# Prépare la base vidéo (visage, coupes, zooms) et la chronologie des animations.
import json, os, re, subprocess
ICI = os.path.dirname(os.path.abspath(__file__))
BASE = os.path.dirname(ICI)
src = open(f"{BASE}/montage/montage.py").read()
exec(src[: src.index("# --- 3.")].replace("__file__", repr(f"{BASE}/montage/montage.py")))

# Sous-titres mot par mot : chaque mot reçoit un instant proportionnel à sa longueur.
lignes = []
for a, b, texte in SOUS_TITRES:
    t0, t1 = t_out(a), t_out(b)
    texte = texte.replace(" :", " :").replace(" ?", " ?").replace(" !", " !")
    mots = texte.split(" ")
    total = sum(len(m) + 1 for m in mots)
    acc, liste = 0, []
    for m in mots:
        liste.append({"m": m, "t": round(t0 + (t1 - t0) * acc / total, 3)})
        acc += len(m) + 1
    lignes.append({"t0": round(t0, 3), "t1": round(t1, 3), "mots": liste})

ICI = os.path.dirname(os.path.abspath(__file__)); BASE = os.path.dirname(ICI)
T = lambda s: round(t_out(s), 3)
scenes = {
    "accroche": [T(0.85), T(4.05)], "fondateur": [T(5.67), T(9.38)], "probleme": [T(9.84), T(14.12)],
    "site": [T(14.55), T(20.00)], "inscription": T(16.95), "gratuit": T(18.93),
    "photos": [T(20.01), T(21.70)], "styles": [T(22.05), T(24.02)], "quartier": [T(24.03), T(27.40)],
    "whatsapp": [T(27.40), T(29.24)], "direct": [T(29.88), T(34.42)], "paie": T(31.11),
    "offre": [T(35.10), T(40.38)], "chiffre": T(36.03), "tete": [T(40.83), T(43.78)],
    "appli": [T(43.80), T(47.82)], "url": [T(48.40), T(51.50)], "deuxmin": [T(51.54), T(55.15)],
    "minutes": T(53.19), "slogan": [T(55.53), DUREE_VISAGE], "plus2": T(58.50),
    "fin": [DUREE_VISAGE, TOTAL],
}
coupes = [round(t_out(b), 3) for a, b in GARDE[:-1]]
json.dump({"total": TOTAL, "lignes": lignes, "scenes": scenes, "coupes": coupes},
          open(f"{ICI}/timeline.json", "w"), ensure_ascii=False, indent=1)

# Base vidéo : visage seul, coupes + alternance de cadrage + léger zoom avant continu.
os.makedirs(f"{BASE}/work/motion", exist_ok=True)
parts, vl = [], []
for i, (a, b) in enumerate(GARDE):
    d = b - a
    cw, ch, cx, cy = (855, 1520, 112, 200) if i % 2 == 0 else (760, 1351, 160, 372)
    # zoom avant lent (4 % sur le plan), centré sur le visage
    n = max(1, int(d * 30))
    parts.append(f"[0:v]trim={a}:{b},setpts=PTS-STARTPTS,fps=30,crop={cw}:{ch}:{cx}:{cy},"
                 f"scale={W}:{H}:flags=lanczos,setsar=1,"
                 f"zoompan=z='1+0.04*on/{n}':x='iw/2-iw/zoom/2':y='(ih-ih/zoom)*0.45':d=1:s={W}x{H}:fps=30[v{i}]")
    vl.append(f"[v{i}]")
parts.append(f"{''.join(vl)}concat=n={len(GARDE)}:v=1:a=0[vc]")
parts.append(f"[vc]tpad=stop_mode=clone:stop_duration={FIN},format=yuv420p[vout]")
open(f"{BASE}/work/motion/base_filtre.txt", "w").write(";\n".join(parts))
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", SRC, "-filter_complex_script", f"{BASE}/work/motion/base_filtre.txt",
                "-map", "[vout]", "-t", f"{TOTAL:.3f}", "-c:v", "libx264", "-crf", "14", "-preset", "fast",
                f"{BASE}/work/motion/base.mp4"], check=True)
print("ok", TOTAL, len(lignes))
