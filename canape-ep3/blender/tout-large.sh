# scènes plein écran en 16:9 : bash tout-large.sh <sortie> <python>
D=$(dirname $0); for s in javel etiquette filme machine avantapres chezclient lieux piege tresor; do echo $s; done | LARGE=1 xargs -P 2 -I{} sh -c "$2 $D/scenes.py $1 {} '' 0 1 2>&1 | grep --line-buffered -E 'IMG|Error:|line [0-9]'"
echo FINI
