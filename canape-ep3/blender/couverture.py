# canapé moitié sale, moitié propre + pièces, fond transparent : python couverture.py <sortie.png> <canape|pieces>
import sys; SORTIE, Q = sys.argv[1:3]; sys.argv = ['x', '.', 'tresor']
import os; exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scenes.py')).read().split("if __name__")[0])
s = reset(1500, 1000 if Q == 'canape' else 1500, 24); s.render.film_transparent = True; s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'; s.cycles.use_light_tree = False; jour(1.1)
if Q == 'canape':
    m = tissu('T2', '#F2B632'); canape(2, m); regle('T2', .02); camera((-.1, -7.6, 1.75), (0, 0, .72), 78); M = mat('et', '#ffffff', .4, em=2)
    for c, r in (((-1.05, -.85, 1.25), .17), ((-.35, -.85, .8), .11), ((-1.2, -.85, .62), .09)): etoile(c, r, M)
else:
    rg = np.random.default_rng(11); camera((0, -8, 0), (0, 0, 0), 50)
    for i in range(16): a = i / 16 * TAU + rg.uniform(-.1, .1); R = rg.uniform(1.55, 2.25); piece((R * math.cos(a), rg.uniform(-1.5, .6), R * math.sin(a)), rg.uniform(.2, .3), tuple(rg.uniform(-.75, .75, 3)))
s.render.filepath = SORTIE; bpy.ops.render.render(write_still=True)
