# canapé moitié sale, moitié propre + pièces, fond transparent : python couverture.py <sortie.png> <canape|pieces|nettoyeur|cliente>
import sys; SORTIE, Q = sys.argv[1:3]; sys.argv = ['x', '.', 'tresor']
import os; exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scenes.py')).read().split("if __name__")[0])
PERSO = Q in ('nettoyeur', 'cliente'); s = reset(*((2100, 1400) if Q == 'canape' else (1000, 1400) if PERSO else (1500, 1500)), 24); s.render.film_transparent = True; s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'; s.cycles.use_light_tree = False; jour(1.1)
if Q == 'canape':
    m = tissu('T2', '#F2B632'); canape(2, m); regle('T2', .02); camera((-.1, -7.6, 1.75), (0, 0, .72), 78); M = mat('et', '#ffffff', .4, em=2)
    for c, r in (((-1.05, -.85, 1.25), .17), ((-.35, -.85, .8), .11), ((-1.2, -.85, .62), .09)): etoile(c, r, M)
elif PERSO:
    camera((0, -7.5, 1.75), (0, 0, 1.42), 78)
    if Q == 'nettoyeur':
        L = (0, 0, 0); md = V3(.78, -.45, 1.72); flacon(tuple(md + V3(.02, -.2, -.12)), '#2E7BFF', (0, .12, -.25), 1.15); hero(loc=L, rotz=.12, md=vers(md, L, .12), mg=(-.62, -.15, .3), tete=(-.04, .05, .12), yeux=(.25, 0), sourire=1, ouvre=.35, sourcils=(.5, .5))
    else: cliente(loc=(0, 0, 0), rotz=-.12, mg=(-.62, -.3, 1.2), md=(.62, -.3, 1.2), tete=(-.05, -.06, -.12), yeux=(-.25, -.05), sourire=1, ouvre=.55, sourcils=(.9, .6))
else:
    rg = np.random.default_rng(11); camera((0, -8, 0), (0, 0, 0), 50)
    for i in range(16): a = i / 16 * TAU + rg.uniform(-.1, .1); R = rg.uniform(1.55, 2.25); piece((R * math.cos(a), rg.uniform(-1.5, .6), R * math.sin(a)), rg.uniform(.2, .3), tuple(rg.uniform(-.75, .75, 3)))
s.render.filepath = SORTIE; bpy.ops.render.render(write_still=True)
