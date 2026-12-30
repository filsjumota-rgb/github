import sys; sys.path.insert(0, sys.path[0]); from outils import *
s = reset(1000, 700, 16); monde((.35, .42, .55), .5); lampe('AREA', (-3, -4, 5), (0, 0, 1.5), 420, (1, .9, .78), 2.5); lampe('AREA', (4, 1, 3), (0, 0, 1.5), 260, (.5, .7, 1), 2); boite((0, 1, -.05), (20, 20, .1), mat('sol', '#C9B79A', .8), 0)
w = wax('w1', '#0F6B5C', '#FFC81F', '#F6E7C8')
perso(dict(loc=(-1.1, 0, 0), haut=w, col=mat('col', '#0B4238', .8), sourcils=(1, -.8), sourire=-.7, mg=(-.62, -.15, .05), md=(.3, -.36, .95), md_doigts=[], tete=(.1, .12, .15), paup=.25))
perso(dict(loc=(.35, 0, 0), haut=mat('tee', '#ECECEE', .85), cheveux='casquette', barbe=1, sourire=.9, ouvre=.35, sourcils=(.5, .3), mg=(-.6, -.35, 1.1), md=(.7, -.1, 0), peau='#4F2E1F', tete=(0, -.06, -.1)))
perso(dict(loc=(1.7, 0, 0), haut=mat('or', '#F07A2A', .8), cheveux='afro', sourire=-.2, ouvre=.9, sourcils=(1.6, 1.4), paup=-.15, mg=(-.42, -.2, 1.35), md=(.42, -.2, 1.35), peau='#7A4A30'))
camera((.3, -8.5, 2.1), (.3, 0, 1.25), 60); s.render.filepath = sys.argv[1]; bpy.ops.render.render(write_still=True)
