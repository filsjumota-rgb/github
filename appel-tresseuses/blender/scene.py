"""Appel aux tresseuses : la couronne. Usage : python scene.py <sortie> ["t1,t2" | "" i n] (15 images/s, 0 à 9,6 s)."""
import sys, os, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../../affiches-ep2/blender'); from outils import *
OUT = sys.argv[1]; ARG = sys.argv[2] if len(sys.argv) > 2 else ''; FPS, FIN = 15, 9.6
sm = lambda a, b, t: (lambda u: u * u * (3 - 2 * u))(min(1, max(0, (t - a) / (b - a))))
def cligne(t, *ts): return max([max(0, 1 - abs(t - x) / .09) for x in ts] + [0])
TV, TC = 2.75, 4.35   # elle se retourne ; la couronne se pose
def scene():
    monde((.004, .02, .012), 1); boite((0, 0, -.35), (30, 30, .1), mat('solT', '#06291A', .16, coat=.8), 0)
    r = mat('rideau', '#0B5A38', .8, grain=.2); V, F = [], []; n = 240
    for i in range(n + 1): x = (i / n - .5) * 16; y = 3.1 + .22 * math.sin(x * 5.2) + .08 * math.sin(x * 11 + 1); V += [(x, y, -.3), (x, y, 9)]
    F = [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(n)]; mesh('rid', V, F, r)
    m_or = mat('orP', '#FFB52E', .25, .85)
    for i, (rr, z) in enumerate(((1.75, -.24), (1.3, -.09))): cyl((0, 0, z), rr, .15, mat('pod', '#0E6B43', .3, coat=.6), b=.02, n=96); tube([(rr * math.sin(a), -rr * math.cos(a), z + .06) for a in np.linspace(0, TAU, 41)], .028, m_or, 120, 8, rond=False)
    haut = wax('waxT', '#F2B230', '#0F5A3A', '#C0392B', 7); bas = mat('jupe', '#8E1B2C', .6); rg = np.random.default_rng(9); conf = [(rg.uniform(-2.6, 2.6), rg.uniform(-2.4, 2), rg.uniform(4.4, 7.4), rg.uniform(.8, 1.5), rg.uniform(0, 6), rg.uniform(-3, 3)) for _ in range(90)]
    conf = [(x, y if abs(x) > .75 else abs(y) + .6, *k) for x, y, *k in conf]; G = noms()
    def img(t):
        purge(G); K = lambda *k: kf(t, *k); v = sm(TV, TV + .75, t); ch = t - TC; ok = sm(TC, TC + .35, t); fix = sm(1.45, 1.75, t)
        # projecteurs qui cherchent, puis se fixent
        for s, ph in ((-1, 0), (1, 2.1)):
            cx = (1 - fix) * 2.3 * math.sin(t * 2.6 + ph); cy = (1 - fix) * .8 * math.cos(t * 2.1 + ph); lampe('SPOT', (s * 3.2, -4.2, 7.2), (cx, cy + 2 * (1 - fix), 1.6), 1500 + 900 * fix, (1, .86, .62), .34 + .06 * fix)
        lampe('SPOT', (0, 2.5, 5.2), (0, 0, 1.8), 900 + 1200 * ok, (1, .75, .35), 1.0); lampe('AREA', (0, -6, 2.6), (0, 0, 1.7), 40 * fix + 175 * ok, (1, .9, .78), 2.6)
        for s in (-1, 1): lampe('AREA', (s * 4, -.5, 3), (0, 0, 1.7), 60 + 220 * ok, (.35, 1, .62) if s < 0 else (1, .7, .3), 1.2); lampe('SPOT', (s * 3, 1.6, -.1), (s * 2.2, 3.2, 6), 160 + 700 * ok, (1, .7, .25), .8)
        # vitesse du demi-tour -> les tresses volent
        dv = (sm(TV, TV + .75, t) - sm(TV, TV + .75, t - .16)); re = math.exp(-3 * max(0, t - TV - .75)) * math.sin(9 * max(0, t - TV - .75)); joie = sm(TC + .15, TC + .6, t); saut = max(0, math.sin((t - TC - .3) * 6.6)) * .1 * joie * (1 - sm(TC + 1.4, TC + 1.8, t)); bal = .03 * math.sin(t * 2.1)
        choc = .09 * math.exp(-7 * ch) * math.cos(22 * ch) if ch > 0 else 0; fin = sm(6.2, 6.9, t); surp = sm(TV + .5, TV + .8, t) * (1 - ok)
        mg = K((TV, (-.5, -.05, -.02)), (TV + .5, (-.5, -.1, 0)), (TV + .95, (-.26, -.36, .72)), (TC, (-.26, -.36, .72)), (TC + .45, (-.72, -.18, 1.32)), (6.1, (-.72, -.18, 1.32)), (6.7, (-.5, -.14, .04)))
        md = K((TV, (.5, -.05, -.02)), (TV + .5, (.5, -.1, 0)), (TV + .95, (.26, -.36, .72)), (TC, (.26, -.36, .72)), (TC + .45, (.72, -.18, 1.32)), (6.1, (.72, -.18, 1.32)), (6.7, (.66, -.42, .72)))
        rz = math.pi * (1 - v) + .1 * math.sin(t * .9) * v; onde = .07 * math.sin((t - 6.7) * 7) * fin
        q = dict(loc=(0, 0, -.02 + saut), rotz=rz, haut=haut, bas=bas, robe=True, col=mat('orT', '#FFB52E', .22, .85), peau='#7B4527', levre='#8E2B33', cheveux='tresses', vent=(-1.5 * dv + .22 * re + bal, .25 * dv - .5 * saut), mg=mg, md=(md[0] + onde, md[1], md[2]),
            corps=(.03 * surp, .025 * math.sin(t * 2) * (1 - surp)), tete=(-.1 * surp + choc + K((5.8, -.06), (6.6, .02)) * ok, .05 * math.sin(t * 1.7) * v, .28 * (1 - v) * sm(2.1, 2.6, t)), yeux=(0, K((3.5, .0), (3.75, .75), (TC, .8), (TC + .3, 0))), paup=.12 - .3 * surp + .08 * ok + .85 * cligne(t, 5.2, 6.9, 8.4),
            sourcils=(.8 * surp + .5 * joie, .6 * surp + .2 * joie), sourire=K((TC, .1), (TC + .3, 1.0)), ouvre=K((TV + .5, .0), (TV + .8, .55), (TC, .6), (TC + .35, .6), (6.2, .55), (6.9, .4)))
        if fin > 0: q['md_paume'] = (0, -1, .2)
        R = perso(q); T = [o for o in R.children_recursive if o.name.startswith('T') and o.type == 'EMPTY'][0]; bpy.context.view_layer.update()
        rr = (math.radians(-9), 0, 0)
        if ch < 0:
            z = K((1.7, 6.6), (3.2, 4.15), (3.9, 3.95), (TC, 2.72)); couronne((0, 0, z), (0, .08 * math.sin(t * 2), t * 2.2), 1.05)
        else:
            with dans(T): couronne((0, .05, .79 + .1 * abs(math.sin(ch * 9)) * math.exp(-5 * ch)), rr, 1.02)
            for i, (x, y, z, vz, a, w) in enumerate(conf):
                zz = z - 1.0 * ch * vz * 1.25; zz = zz if zz > -.25 else None
                if zz: boite((x + .18 * math.sin(ch * 2 + a), y, zz), (.085, .012, .13), [mat('cA', '#FFC93C', .3, .6), mat('cB', '#FFFFFF', .5), mat('cC', '#1FAA53', .5), mat('cD', '#E2572B', .5)][i % 4], 0, (a + ch * w * 1.6, ch * w, a))
        e = .05 * math.exp(-7 * ch) * math.sin(ch * 60) if ch > 0 else 0
        d = K((0, 7.6), (1.6, 6.9), (2.7, 6.1), (TC, 5.5), (TC + .5, 6.3), (6.4, 6.1), (9.6, 5.4)); z = K((0, 1.9), (2.6, 1.8), (TC, 2.2), (TC + .5, 2.1), (9.6, 2.1)); cz = K((0, 2.3), (2.6, 2.05), (3.4, 2.3), (TC, 2.4), (TC + .6, 2.05), (6.3, 2.1), (9.6, 2.12))
        camera((K((0, -1.3), (2.6, .5), (TC, 0), (9.6, .35)) + e, -d, z + e), (0, 0, cz), 42, (0, -.25, 2.1), 2.2)
    return img
if __name__ == '__main__':
    s = reset(720, 1280, 8); img = scene(); d = OUT + '/couronne'; os.makedirs(d, exist_ok=True)
    L = [('x%02d' % i, float(x)) for i, x in enumerate(ARG.split(','))] if ARG else [('%04d' % i, (i + .5) / FPS) for i in range(round(FIN * FPS))]
    if len(sys.argv) > 4: L = L[int(sys.argv[3])::int(sys.argv[4])]; s.render.threads_mode = 'FIXED'; s.render.threads = 2
    for nom, t in L:
        p = f'{d}/{nom}.jpg'
        if not ARG and os.path.exists(p): continue
        t0 = time.time(); img(t); s.render.filepath = p + '.tmp.jpg'; bpy.ops.render.render(write_still=True); os.replace(p + '.tmp.jpg', p); print('IMG', nom, round(time.time() - t0, 1), flush=True)
