# rendu 3D complet, 4 processus : bash tout.sh <sortie> <python> (reprend où il s'est arrêté)
D=$(dirname $0); for m in ${3:-tresseuses jumota}; do for s in chambre ciel table souhaits ciel2 fin; do for i in 0 1 2 3; do echo $m $s $i; done; done; done | xargs -P 4 -L 1 sh -c "$2 $D/scenes.py $1 \$0 \$1 '' \$2 4 2>&1 | grep --line-buffered -E '^IMG|Error|line [0-9]'"
echo FINI
