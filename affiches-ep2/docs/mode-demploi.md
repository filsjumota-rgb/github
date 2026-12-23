# Vidéo face caméra + temps forts illustrés (épisode 2 : créateur d'affiches)
1. `python3 montage.py <video.mp4> assets/face` : raccourcit les silences, cale les sous-titres (liste ST), extrait les images et la voix.
2. `node affiches.cjs`, `node cartes.cjs` : affiches et cartes. `assets/display.ttf` = police d'affichage convertie.
3. `python blender/scenes.py <dossier> chrono|commercant|maquette|interdit|slogans` (Python 3.11 + bpy, shapely, mapbox_earcut, fonttools), puis lien `assets/ep` vers ce dossier.
4. `audio/score.py` : musique et bruitages synthétisés (aucun droit à payer).
5. `film.js` : affichage plein écran / demi-écran / illustration, textes, transitions. Rendu `render.mjs --fps 30`, puis `mix.mjs`.
La vidéo d'origine, la voix et les images extraites ne sont pas enregistrées dans le dépôt.
Personnages réutilisables : `perso()` dans `blender/outils.py` (visage, mains, coiffure, vêtements, expressions).
