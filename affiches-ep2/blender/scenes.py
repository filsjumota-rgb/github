"""Séquences 3D. Usage : python scenes.py <sortie> <scene> [pas|liste t1,t2] ; temps = secondes de la vidéo finale."""
import sys, time; sys.path.insert(0, sys.path[0]); from outils import *
OUT, SC = sys.argv[1:3]; ARG = sys.argv[3] if len(sys.argv) > 3 else ''
S = {}
def scene(nom, a, b, fps, w, h, spp):
    def deco(f): S[nom] = (a, b, fps, w, h, spp, f); return f
    return deco
sm = lambda a, b, t: (lambda u: u * u * (3 - 2 * u))(min(1, max(0, (t - a) / (b - a))))
def cligne(t, *ts): return max([max(0, 1 - abs(t - x) / .09) for x in ts] + [0])

# ------------------------------------------------------------ 1. chrono et affiche
@scene('chrono', .85, 4.35, 30, 720, 1280, 8)
def chrono():
    monde((.012, .008, .04), 1); sol = mat('sol', '#1A0F3D', .18, coat=.6); boite((0, 4, -.1), (40, 40, .2), sol, 0); boite((0, 9, 8), (40, .2, 30), mat('fond', '#2B1470', .9), 0)
    lampe('AREA', (-4, -5, 7), (0, 0, 2.5), 900, (1, .85, .65), 2.5); lampe('AREA', (5, -1, 4), (0, 0, 2.5), 800, (.45, .5, 1), 2.5); lampe('AREA', (0, 5, 8), (0, 1, 2.5), 900, (1, .4, .75), 3); lampe('SPOT', (0, 5, .4), (0, 9, 6), 3200, (.6, .3, 1), 1.6)
    ja, ro, bl, en = mat('ja', '#FFB800', .5), mat('ro', '#E5201B', .5), mat('bla', '#FFFFFF', .55), mat('en', '#1B1036', .5); m_or = mat('or', '#FFB43A', .22, .9); cad = mat('cadran', '#FBF7EE', .4)
    G = noms()
    def img(T):
        t = T - .85; purge(G)
        # chrono
        q = 1 - (1 - min(1, t / .5)) ** 3; bat = .03 * math.exp(-((t * 4) % 1) * 5) * (t < 2.4)
        C = vide('C', (0, .9, 4.95 + (1 - q) * 3), (.06, .06 * math.sin(t * 2.2), .22 * math.sin(t * 1.3 + 2) * .8), 1.0 + bat)
        with dans(C):
            r = (math.pi / 2, 0, 0); cyl((0, .08, 0), 1.35, .42, m_or, r, .08, 96); cyl((0, -.14, 0), 1.2, .06, cad, r, .01, 96); cyl((0, 0, 1.5), .17, .35, m_or, (0, 0, 0), .04); cyl((0, 0, 1.75), .27, .2, ro, (0, 0, 0), .05); cyl((.98, 0, 1.12), .11, .3, m_or, (0, .72, 0), .03)
            for k in range(60):
                a = k * TAU / 60; g = k % 5 == 0; boite((1.06 * math.sin(a), -.18, 1.06 * math.cos(a)), (.045 if g else .016, .02, .18 if g else .08), en, 0, (0, a, 0))
            ang = TAU * .25 * sm(.1, 2.5, t); N = 40; pts = [(0, -.185, 0)] + [(.86 * math.sin(ang * i / N), -.185, .86 * math.cos(ang * i / N)) for i in range(N + 1)]
            if ang > .02: mesh('sect', pts, [(0, i, i + 1) for i in range(1, N + 1)], ro, False)
            a = ang; boite((.43 * math.sin(a), -.23, .43 * math.cos(a)), (.07, .03, .9), en, .01, (0, a, 0)); a = t * 7; boite((.45 * math.sin(a), -.27, .45 * math.cos(a)), (.03, .02, 1.05), ro, 0, (0, a, 0)); cyl((0, -.26, 0), .1, .1, en, r)
            texte('15 min', (0, -.2, -.5), .42, en, ep=.02)
        # affiche qui s'assemble : chaque couche vole vers sa place
        A = vide('A', (0, -.6, 1.95), (0, 0, .28 * math.sin(t * 1.1 - 1.2)), 1)
        def vol(d, k, de, rot=(0, 0, 0)):
            u = min(1, max(0, (t - d) / .5)); u = 1 - (1 - u) ** 3 * math.cos(u * 3.0) if u < 1 else 1; return vide('v', tuple(np.array(k) + np.array(de) * (1 - u)), tuple(np.array(rot) * (1 - u))), u
        with dans(A):
            v, u = vol(.0, (0, 0, 0), (0, 1, -4), (1.2, 0, 0));
            with dans(v): boite((0, 0, 0), (2.4, .08, 3.2), ja, .02)
            v, u = vol(.35, (0, -.07, 0), (5, -1, 0), (0, 1.5, 0))
            with dans(v): mesh('diag', [(1.2, y, z) for y in (0, -.05) for z in (.3, -1.6)] + [(-1.2, y, z) for y in (0, -.05) for z in (-.62, -1.6)], [(2, 6, 7, 3), (0, 1, 5, 4), (0, 4, 6, 2), (1, 3, 7, 5)], ro, False)
            v, u = vol(.7, (0, -.2, -.72), (-4, -2, -1), (0, -2, 1))
            with dans(v):
                mesh('sac', [(s * (.5 + .1 * (z < 0)), y, z) for s in (-1, 1) for y in (-.1, .1) for z in (-.55, .5)], [(0, 4, 5, 1), (2, 3, 7, 6), (0, 1, 3, 2), (4, 6, 7, 5), (1, 5, 7, 3)], bl, False); tube([(-.22, 0, .45), (-.2, 0, .72), (0, 0, .84), (.2, 0, .72), (.22, 0, .45)], .035, en, 24, 10); texte('-30%', (0, -.12, -.08), .32, ro, ep=.02)
            v, u = vol(1.1, (0, -.12, 1.15), (0, -5, 3), (2, 0, 0))
            with dans(v): texte('PROMO', (0, 0, 0), .54, en, ep=.035)
            v, u = vol(1.5, (0, -.1, .62), (4, -2, 2), (0, 0, 2))
            with dans(v): texte('du week-end', (0, 0, 0), .35, en, ep=.025)
            if t > 2.3:
                rng = np.random.default_rng(4); cols = [ja, ro, bl, mat('ble', '#2E7BFF', .4), mat('ros', '#FF3D8B', .4)]
                for i in range(60):
                    d = rng.normal(size=3); d /= np.linalg.norm(d); z = t - 2.3; k = 4.2 * rng.uniform(.5, 1) * (1 - math.exp(-3 * z)); boite((d[0] * k, -.4 - abs(d[1]) * k * .6, d[2] * k * 1.1 - 1.2 * z * z), (.11, .012, .16), cols[i % 5], 0, tuple(rng.uniform(0, 6, 3) + z * 5))
        z = sm(0, 3.5, t); camera((.55 - 1.1 * z, -12.6 + 1.3 * z, 3.2), (0, 0, 2.85), 50, (0, -.6, 2), 1.8)
    return img

# ------------------------------------------------------------ 3. le commerçant
def boutique():
    mur = mat('mur', '#2F8F83', .85, grain=.25, gscale=12); b1 = bois('b1', '#8A5230', '#5B3018'); b2 = bois('b2', '#C98C50', '#9A5F2E')
    boite((0, 2.2, 2), (12, .2, 6), mur, 0); boite((0, 0, -.05), (12, 8, .1), mat('solb', '#7C5A43', .7), 0)
    for z in (1.55, 2.55, 3.4): boite((0, 1.85, z), (6.4, .5, .07), b1)
    rng = np.random.default_rng(7); cs = ['#E5342B', '#FFC81F', '#F6E7C8', '#2E7BFF', '#FF7A45', '#8FC93A']
    for z in (1.585, 2.585, 3.435):
        x = -3
        while x < 3:
            w = rng.uniform(.16, .3); h = rng.uniform(.25, .55); m = mat('prod%d' % (k := rng.integers(6)), cs[k], .45, coat=.3)
            if rng.random() < .62: (cyl((x, 1.75, z + h / 2), w / 2, h, m, b=.02, n=24) if rng.random() < .5 else boite((x, 1.75, z + h / 2), (w, .22, h), m, .015))
            x += w + rng.uniform(.04, .2)
    boite((0, -.75, .55), (4.6, .7, 1.1), b2, .03); boite((0, -.8, 1.13), (4.9, .95, .09), b1, .03)
@scene('commercant', 25.5, 31.7, 15, 864, 768, 8)
def commercant():
    monde((.5, .6, .8), .25); boutique(); lampe('AREA', (-3.2, -4, 4.2), (0, 0, 2), 330, (1, .84, .62), 2); lampe('AREA', (3.4, -3, 2.6), (0, 0, 1.9), 130, (.5, .7, 1), 2); lampe('AREA', (1.4, 1.6, 4.4), (0, 0, 2.2), 150, (1, .75, .5), 1)
    w = wax('w1', '#0F6B5C', '#FFC81F', '#F6E7C8'); col = mat('col', '#0B4238', .8); G = noms()
    def img(t):
        purge(G); K = lambda *k: kf(t, *k)
        A = sm(26.1, 26.45, t)     # sort de sa rêverie
        jx = sm(30.2, 30.55, t); re = rebond(t - 30.25, 13, 5) if t > 30.25 else 0
        d = [] if t < 27.45 else [0] if t < 28.25 else [0, 1] if t < 29.3 else [0, 1, 2]
        md = K((26.1, (.13, -.42, .93)), (26.45, (.5, -.45, .95)), (30.2, (.5, -.45, .95)), (30.5, (.78, -.25, 1.32))); mg = K((26.1, (-.5, -.52, .16)), (30.2, (-.5, -.52, .16)), (30.5, (-.78, -.25, 1.32)))
        hoche = .07 * sum(math.exp(-((t - x) / .1) ** 2) for x in (27.55, 28.35, 29.4))
        perso(dict(loc=(0, 0, .12 + .06 * jx * math.sin(max(0, t - 30.25) * 13) * math.exp(-2 * max(0, t - 30.25))), jambes=False, haut=w, col=col, mg=mg, md=md, md_doigts=d if t < 30.25 else None, md_paume=(0, -1, 0) if A > .5 else (-1, 0, .3), md_coude=(.8, -.1, -.9), corps=(.04, .02 * math.sin(t * 2)),
            tete=(K((25.5, .13), (26.1, .1), (26.45, 0), (30.2, 0), (30.5, -.1)) + hoche, K((25.5, .14), (26.1, .12), (26.45, -.03), (30.5, .05)) + .02 * math.sin(t * 2.3), K((25.5, .28), (25.95, -.25), (26.4, 0), (31.7, 0))),
            yeux=(K((25.5, .5), (25.95, -.5), (26.4, 0)), K((25.5, -.3), (26.4, 0))), paup=.22 * (1 - A) - .06 * jx + .85 * cligne(t, 26.2, 28.9, 31.2),
            sourcils=(K((26.1, 1.1), (26.5, .5), (30.2, .4), (30.5, 1)), K((26.1, -.8), (26.5, .1), (30.5, .8))), sourire=K((26.1, -.8), (26.5, .1), (30.2, .2), (30.5, 1)), ouvre=.85 * jx + (.18 + .14 * math.sin(t * 19)) * A * (1 - jx)))
        camera((-.35 + .1 * (t - 25.5), -5.5 + .1 * (t - 25.5), 2.2), (.0, 0, 1.98), 58, (0, -.4, 2.2), 2.2)
    return img

# ------------------------------------------------------------ 4. la maquette
@scene('maquette', 34.9, 41.8, 15, 720, 1280, 8)
def maquette():
    monde((.75, .85, 1), .55); lampe('SUN', (-5, -6, 9), (0, 0, 0), 3.2, (1, .88, .7), .06); lampe('AREA', (5, -4, 4), (0, 0, 2), 160, (.6, .75, 1), 3)
    boite((0, 14, 8), (60, .2, 40), mat('ciel', '#7CC6EE', .95, em=.45), 0); boite((0, 0, -.35), (30, 24, .3), bois('table', '#B98455', '#8C5A33', 2), .05); boite((0, .6, -.1), (9.4, 6.4, .3), mat('herbe', '#8FBF5A', .95, grain=.9, gscale=60), .08); boite((0, -1.35, .06), (9.4, 1.3, .03), mat('route', '#5B5F6B', .9), 0)
    for i in range(7): boite((-4.2 + i * 1.4, -1.35, .08), (.6, .07, .01), mat('bla', '#FFFFFF', .6), 0)
    boite((0, .0, .075), (9.4, .95, .07), mat('trot', '#E4DCCB', .9), .01)
    # la grande agence
    ve = mat('vitre', '#2C4D7A', .12, .3, coat=1); gr = mat('beton', '#DDE3EC', .7); li = mat('fen', '#FFE3A0', .4, em=1.2); X = -2.35
    boite((X, 1.9, 4.2), (2.3, 2.1, 8.3), ve, .03)
    for k in range(17): boite((X, 1.9, .3 + k * .5), (2.4, 2.2, .07), gr, .01)
    for i in range(5): boite((X - 1.15 + i * .575, .83, 4.2), (.05, .06, 8.3), gr, 0)
    rng = np.random.default_rng(3)
    for k in range(16):
        for i in range(4):
            if rng.random() < .4: boite((X - .8625 + i * .575, .84, .55 + k * .5), (.5, .01, .38), li, 0)
    boite((X, .7, .55), (.9, .2, .95), mat('porte', '#16243C', .2, .2), .02); boite((X, .62, 1.35), (2.2, .16, .5), mat('ens', '#101B33', .5), .03); texte('AGENCE', (X, .52, 1.35), .36, mat('dore', '#FFC65A', .25, .8), ep=.03); 
    # la petite boutique
    Y = 2.45; boite((Y, 1.7, 1.0), (2.2, 1.7, 1.9), mat('creme', '#F6E1B8', .85, grain=.2), .03); boite((Y, 1.7, 2.02), (2.4, 1.9, .14), mat('toit', '#C4512B', .7), .03); boite((Y + .55, .84, .72), (.65, .06, 1.25), mat('port2', '#0B4238', .5), .02); boite((Y - .45, .84, 1.0), (.85, .06, .7), mat('vit2', '#9FD9EC', .1, coat=1), .02)
    for i in range(8): o = boite((Y - 1.05 + i * .3, .52, 1.62), (.3, .8, .05), mat('st%d' % (i % 2), ('#E5342B', '#FFFFFF')[i % 2], .7), .01, (.45, 0, 0))
    texte('Boutique', (Y, .74, 1.93), .26, mat('bla', '#FFFFFF', .6), ep=.03)
    for x, y, h in ((-4.2, .5, 1), (4.2, .5, .8), (-.75, 3, 1.5), (.75, 3.2, 1.9), (4.1, 3, 1.4), (0, 3.4, 1.3)): cyl((x, y, h * .3), .06, h * .7, mat('tronc', '#7A4B2A', .9), b=0, n=12); [sphere((x + a, y + b, h * .8 + c), h * .3, mat('feuil', '#4E9A3F', .95, grain=1, gscale=14), nu=20, nv=12) for a, b, c in ((0, 0, .1 * h), (.15 * h, 0, -.05), (-.15 * h, .05, -.03))]
    w = wax('w1', '#0F6B5C', '#FFC81F', '#F6E7C8'); tee = mat('tee', '#ECECEE', .85); G = noms()
    def img(t):
        purge(G); K = lambda *k: kf(t, *k)
        # étiquette de prix qui tombe de la tour
        e = rebond(t - 36.0, 11, 5) if t > 36 else 0
        if t > 36:
            E_ = vide('E', (X + .1, .25, 5.6 + (1 - min(e, 1.3)) * 5), (0, .16 * math.sin(t * 5) * math.exp(-(t - 36) * 1.2) - .1, 0))
            with dans(E_): boite((0, 0, -.75), (2.2, .1, 1.15), mat('etiq', '#E5201B', .5), .06); texte('TROP', (0, -.07, -.52), .5, mat('bla', '#FFFFFF', .6), ep=.02); texte('CHER', (0, -.07, -.98), .5, mat('bla', '#FFFFFF', .6), ep=.02); tube([(-.5, 0, -.2), (0, .1, .35), (.5, 0, -.2)], .025, mat('ficelle', '#F4F1EA', .9), 14, 8)
        jx = sm(38.9, 39.3, t); tri = 1 - jx
        perso(dict(loc=(1.45, -.05, .1), rotz=K((34.9, -.9), (37.0, -.9), (37.6, -.75), (38.6, -.9)), ech=.62, haut=w, mg=K((38.9, (-.3, -.3, .62)), (39.3, (-.7, -.2, 1.3))), md=K((38.9, (.5, -.15, .02)), (39.3, (.7, -.2, 1.3))), tete=(K((34.9, -.5), (36.9, -.45), (37.4, .2), (38.5, .05)), 0, K((34.9, .1), (38.6, .1))), paup=.1 * tri + .85 * cligne(t, 35.6, 37.3), yeux=(0, K((34.9, .5), (37, .4), (37.4, -.2), (38.6, .2))), sourcils=(.9, -.6 * tri + .6 * jx), sourire=-.8 + 1.7 * jx, ouvre=.45 * jx))
        if t > 38.0:
            q = min(1, (t - 38.0) / .55); z = 9 * (1 - q * q); y = t - 38.55; ec = 1 + (.2 * math.exp(-7 * y) * math.cos(20 * y) if y > 0 else -.12); u = sm(38.9, 39.25, t); im = .06 * math.sin(max(0, y) * 6)
            M = vide('M', (0, -.35, .1 + z), (0, 0, 0), (.86 * ec, .86 * ec, .86 * (2 - ec)))
            with dans(M):
                perso(dict(haut=tee, cheveux='casquette', barbe=1, peau='#56331F', sourire=.95, ouvre=.35 + .15 * math.sin(t * 9) * u, sourcils=(.3, .1), mg=kf(t, (38.9, (-.75, -.2, 1.1)), (39.25, (-.6, -.38, .42))), md=kf(t, (38.9, (.75, -.2, 1.1)), (39.25, (.62, -.36, 1.16 + im))), md_doigts=None, tete=(0, .05 * math.sin(t * 4), .1 * math.sin(t * 2.4)), paup=.85 * cligne(t, 40.2)))
                if u > .05:
                    A = vide('A', (-.68, -.55, .1 + .95 + .45), (0, -.12, .15), u)
                    with dans(A): boite((0, .02, 0), (.78, .03, 1.04), mat('bla', '#FFFFFF', .6), .01); plan((0, 0, 0), .75, 1.0, mimg('promo', 'a_promo.png'))
            if 0 < y < .6:
                for i in range(14): a = i * TAU / 14; r = .4 + 1.3 * (1 - math.exp(-5 * y)); sphere((r * math.cos(a), -.35 + r * math.sin(a) * .7, .16), .16 * (1 - y / .6), mat('pous', '#F2E9D8', 1), nu=12, nv=8)
        c = K((34.9, (-1.6, -9.5, 2.2)), (36.6, (-1.2, -13, 3.8)), (37.7, (0, -13.6, 4.0)), (41.8, (.2, -11.6, 3.2))); v = K((34.9, (-2.3, 0, 5.6)), (36.1, (-1.9, 0, 5.0)), (37.4, (0, 0, 2.7)), (41.8, (-.25, 0, 2.0)))
        sec = .1 * math.exp(-8 * max(0, t - 38.55)) * math.sin(45 * (t - 38.55)) if t > 38.55 else 0
        camera((c[0], c[1], c[2] + sec), (v[0], v[1], v[2] + sec), K((34.9, 32), (37.4, 40), (41.8, 44)), (v[0], 0, 1.5), .9)
    return img

# ------------------------------------------------------------ 6. interdit
@scene('interdit', 101.75, 110.85, 15, 720, 1280, 8)
def interdit():
    T0 = 102.95; monde((.02, .02, .04), .5)
    boite((0, 0, -.05), (20, 20, .1), mat('solI', '#2A2530', .35, coat=.4), 0); boite((0, 2.6, 4), (20, .2, 10), mat('murI', '#4A4358', .9, grain=.5, gscale=5), 0)
    b1 = bois('b1', '#8A5230', '#5B3018')
    for s in (-1, 1): boite((.75 + s * .62, .25, 1.35), (.09, .09, 2.9), b1, .01, (-.1, s * .05, 0))
    boite((.75, -.02, .72), (1.7, .22, .08), b1, .01); orr = mat('tshO', '#F07A2A', .8); G = noms()
    def img(t):
        purge(G); K = lambda *k: kf(t, *k); al = sm(101.8, 101.95, t); pul = al * (.72 + .28 * math.cos((t - 101.9) * 6.0)); ch = t - T0
        lampe('SPOT', (-1.5, -5, 6.5), (.2, 0, 1.6), 900 * (1 - .75 * al), (1, .82, .6), 1.0); lampe('AREA', (3.6, -2.6, 4.4), (0, .2, 1.6), 560 * pul, (1, .05, .03), 1.2); lampe('AREA', (-3.6, .8, 3.4), (0, .2, 1.8), 300 * pul, (1, .08, .04), 1); lampe('AREA', (-1.2, -5, 2.4), (-.4, 0, 2), 75, (1, .85, .75), 1.5)
        tr = .02 * math.sin(t * 47) * sm(T0, T0 + .1, t) * (1 - sm(T0 + .9, T0 + 1.6, t)); peur = sm(101.95, 102.2, t); m2 = sm(103.1, 103.4, t); fin = sm(107.2, 107.7, t)
        im = .11 * math.exp(-5 * ch) * math.sin(26 * ch) if ch > 0 else 0
        A = vide('A', (.75, .08 + im * .6, 1.68), (-.1 + im, 0, 0))
        with dans(A):
            boite((0, .03, 0), (1.5, .04, 1.98), mat('bla', '#FFFFFF', .6), .01); plan((0, -.005, 0), 1.44, 1.92, mimg('copie', 'a_copie.png'))
            if ch > .04: plan((0, -.03, 0), 1.75, .8, mimg('tampon', 'tampon.png', .6, .06, True), (math.pi / 2, -.28, 0))
        if -.5 < ch < .75:
            y = kf(ch, (-.5, -6.5), (-.0, -.12), (.1, -.12), (.75, -6), ease=True) if ch > 0 else -.12 - 6.4 * (1 - ((ch + .5) / .5) ** 2.2); z = 1.72 + max(0, ch - .1) * 3.2
            B = vide('Ta', (.75, y - .0, z), (0, -.28, 0))
            with dans(B): boite((0, -.12, 0), (1.8, .2, .84), mat('caou', '#8E1512', .6), .03); boite((0, -.38, 0), (1.9, .34, .92), b1, .06); tube([(0, -.5, 0), (0, -.85, 0), (0, -1.2, 0), (0, -1.5, 0)], [.2, .13, .2, .26], b1, 20, 24)
        mg = K((101.95, (-.5, -.12, .0)), (102.2, (-.55, -.4, .8)), (103.05, (-.55, -.4, .8)), (103.35, (-.4, -.22, 1.38)), (107.2, (-.4, -.22, 1.38)), (107.7, (-.42, -.5, .75))); md = K((101.95, (.62, .1, .55)), (102.2, (.45, -.45, .85)), (103.05, (.45, -.45, .85)), (103.35, (.4, -.22, 1.38)), (107.2, (.4, -.22, 1.38)), (107.7, (.42, -.5, .75)))
        perso(dict(loc=(-.62 + tr * .6, -.25, 0), rotz=.12, haut=orr, cheveux='afro', peau='#7A4A30', mg=mg, md=md, corps=(-.06 * peur + .1 * fin, tr), tete=(K((101.9, -.03), (102.2, -.12), (107.2, -.05), (107.7, .1)), tr * 2, K((101.95, .45), (102.25, 0), (102.9, .5), (103.5, .45), (104.2, 0), (105.4, .45), (105.9, .4), (106.6, 0))),
            yeux=(K((102.25, .1), (102.9, .8), (103.9, .6), (104.3, 0), (105.4, .7), (106.6, 0)), 0), paup=-.2 * peur + .3 * fin + .85 * cligne(t, 104.25, 106.5, 108.6), sourcils=(1.5 * peur, .9 * peur - 1.6 * fin), sourire=K((101.95, .8), (102.2, -.3), (107.2, -.4), (107.7, -.9)), ouvre=K((101.95, .15), (102.2, .55), (102.95, .6), (103.15, 1), (104.4, .5), (107.2, .35), (107.7, .05))))
        sec = .13 * math.exp(-6 * ch) if ch > 0 else 0; z = sm(103.6, 110.8, t)
        camera((K((101.75, -.5), (103, .35), (110.8, -.25)) + sec * math.sin(ch * 60), -7.6 + 1.2 * z, 1.9 + sec * math.cos(ch * 53)), (K((101.75, .02), (103, .15), (110.8, .06)), 0, 1.6 + .05 * z), 44, (-.4, -.4, 1.8), 2.4, .03 * math.sin(t))
    return img

# ------------------------------------------------------------ 7. les 10 slogans
@scene('slogans', 118.75, 126.45, 30, 768, 680, 8)
def slogans():
    monde((.01, .008, .035), 1); boite((0, 7, 0), (40, .2, 30), mat('fondS', '#1A1060', .9), 0); boite((0, 2, -2.3), (40, 20, .1), mat('solS', '#0E0830', .12, coat=1), 0)
    lampe('AREA', (-4, -6, 5), (0, 0, 0), 800, (.75, .8, 1), 3); lampe('AREA', (4, 3, 4), (0, 0, 0), 500, (.8, .3, 1), 3); lampe('SPOT', (0, 4, -2), (0, 7, 3), 1600, (.3, .4, 1), 1.7)
    G = noms(); T1 = 123.0
    def img(t):
        purge(G); b = sm(T1, T1 + .55, t); puis = 1 + .15 * math.sin(t * 7)
        amp = sm(118.8, 119.3, t); L = vide('L', (0, .6 + 1.5 * b, .1 + .35 * b), (0, 0, t * .6), (1 - (1 - amp) ** 3) * (1 - .25 * b))
        with dans(L):
            sphere((0, 0, .15), .62, mat('amp', '#FFD98A', .2, em=2.6)); tube([(0, 0, -.42), (0, 0, -.62), (0, 0, -.95)], [.3, .27, .24], mat('culot', '#C9CDD6', .25, .9), 12, 28)
            for k in range(3): tube([(.29 * math.cos(a), .29 * math.sin(a), -.58 - k * .13) for a in np.linspace(0, TAU, 13)], .03, mat('culot2', '#8D93A1', .3, .9), 40, 8, rond=False)
        lampe('POINT', (0, .2, .2), (0, 1, 0), 260 * puis * amp, (1, .78, .4))
        for i in range(10):
            n = rebond(t - 119.6 - i * .11, 9, 5) if t > 119.6 + i * .11 else 0
            if n <= 0: continue
            a = i * TAU / 10 + (t - 119.6) * .75; g = i == 7; r = 2.55 * n; c = np.array([r * math.cos(a), r * .8 * math.sin(a) + .4, .55 * math.sin(a * 2 + 1) * n + .15]); e = .95 * min(1, n); rz = .25 * math.cos(a)
            if g: k = min(1.06, rebond(t - T1, 8, 5)) if t > T1 else 0; c = c * (1 - k) + np.array([0, -2.6, .05]) * k; e = e * (1 - k) + 1.75 * k; rz *= 1 - k
            else: c = c * (1 + .5 * b) + np.array([0, 1.8 * b, -.35 * b]); e *= 1 - .25 * b
            V = vide('V', tuple(c), (0, .05 * math.sin(t * 2 + i), rz + (TAU * sm(T1, T1 + .6, t) if g else 0)), e); do = g and b > .45
            with dans(V):
                boite((0, .02, 0), (1.62, .06, .92), mat('orC', '#FFB52E', .3, .25, em=.35, coat=1) if do else mat('carte', '#FFFFFF', .45, coat=.5), .05); plan((0, -.016, 0), 1.5, .8, mimg('c%d' % i + ('o' if do else ''), f'c_{i}{"o" if do else ""}.png', .5, .45 if do else .3))
        z = sm(118.75, 126.4, t); camera((-.5 + z, -9.2 + .6 * z, .9), (0, 0, .05), 48, (0, -1.2 - 1.2 * b, 0), 1.6)
    return img

if __name__ == '__main__':
    a, b, fps, w, h, spp, f = S[SC]; s = reset(w, h, spp); img = f(); d = f'{OUT}/{SC}'; os.makedirs(d, exist_ok=True); n = round((b - a) * fps)
    L = [('x%02d' % i, float(x)) for i, x in enumerate(ARG.split(','))] if ARG else [('%04d' % i, a + (i + .5) / fps) for i in range(n)]
    if len(sys.argv) > 5: i, k = int(sys.argv[4]), int(sys.argv[5]); L = L[i::k]; s.render.threads_mode = 'FIXED'; s.render.threads = 2
    for nom, t in L:
        p = f'{d}/{nom}.jpg'
        if not ARG and os.path.exists(p): continue
        t0 = time.time(); img(t); s.render.filepath = p + '.tmp.jpg'; bpy.ops.render.render(write_still=True); os.replace(p + '.tmp.jpg', p); print('IMG', SC, nom, round(time.time() - t0, 1), flush=True)
