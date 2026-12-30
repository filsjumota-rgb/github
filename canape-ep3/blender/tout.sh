# rendu complet, 2 scènes à la fois : bash tout.sh <sortie> <python>
D=$(dirname $0); for s in tresor avantapres chezclient calcul etapes machine etiquette piege javel filme lieux places options coin; do echo $s; done | xargs -P 2 -I{} sh -c "$2 $D/scenes.py $1 {} '' 0 1 2>&1 | grep --line-buffered -E 'IMG|Error|line '"
echo FINI
