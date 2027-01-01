"""Vœux 2027 en 3D. Usage : python scenes.py <sortie> <jumota|tresseuses|mariage> <table|ciel|chambre> [t1,t2 | '' i n]"""
import sys, time; from outils import *
from scipy.ndimage import distance_transform_edt
from scipy.spatial import Delaunay
OUT, M, SC = sys.argv[1:4]; ARG = sys.argv[4] if len(sys.argv) > 4 else ''; J = M == 'jumota'; MA = M == 'mariage'; FPS = 24
V3 = lambda *a: np.array(a, float)
sm = lambda a, b, t: (lambda u: u * u * (3 - 2 * u))(min(1, max(0, (t - a) / (b - a))))
hashf = lambda i: (math.sin(i * 127.1) * 43758.5453) % 1
C = dict(mur='#35246E', bureau=('#6B3F22', '#A96E3C'), cle=(1, .72, .42), r=['#2A1A9E', '#6A3CFF', '#FFC81E', '#E6261F', '#8F6BFF'], bg=('#FFE3AE', '#D9C8FF', '#8A6CFF'), ball=['#FFC01A', '#6A35FF', '#F02A20', '#FFC01A'], accent='#FFC81E', sombre='#1A1060') if J else \
    dict(mur='#1C6B4A', bureau=('#7A4526', '#B97A45'), cle=(1, .74, .45), r=['#0F5A3A', '#1FA067', '#F2B230', '#E07A2B', '#E2558F'], bg=('#FFE6A8', '#DDF2CF', '#5FC48D'), ball=['#FFB51E', '#0E8A55', '#E2457F', '#FFB51E'], accent='#F2B230', sombre='#0A3F28')
if MA: C = dict(mur='#7A1F3D', bureau=('#7A4A30', '#BC8458'), cle=(1, .76, .52), r=['#7D1733', '#E58FA6', '#E9C46A', '#F6D9DC', '#B23A5B'], bg=('#FFE0B4', '#FFD0D6', '#E88FA8'), ball=['#F2B640', '#C2274F', '#F2B640', '#C2274F'], accent='#E9C46A', sombre='#4A0E22')
OR = lambda: mat('or', '#FFB52E', .2, .9)
# ---------------------------------------------------------------- petits objets (chacun rend un « vide » qu'on anime)
def telephone(c, rot=(0, 0, 0), sc=1, ecran=None):
    R = vide('tel', c, rot, sc)
    with dans(R):
        boite((0, 0, 0), (.86, .09, 1.56), mat('coque', '#15151c', .25, .6, coat=.5), .045); plan((0, -.047, 0), .8, 1.38, ecran or mimg('ecr', f'ecran-{M}.jpg', .3, em=1.3)); boite((0, -.05, .62), (.2, .012, .055), mat('noir', '#050507', .3), .005)
    return R
def laptop(c, rot=(0, 0, 0), sc=1):
    R = vide('lap', c, rot, sc)
    with dans(R):
        g = mat('alu', '#B9BEC9', .3, .85); boite((0, 0, 0), (1.9, 1.25, .07), g, .03); boite((0, -.02, .037), (1.65, .62, .01), mat('clav', '#1c1c24', .6), .003)
        for i in range(5):
            for k in range(12): boite((-.74 + k * .134, -.24 + i * .115, .045), (.11, .09, .012), mat('touche', '#2c2c38', .5), .004)
        with dans(vide('e', (0, .6, .03), (-.28, 0, 0))): boite((0, 0, .62), (1.9, .05, 1.22), g, .025); plan((0, -.028, .62), 1.78, 1.08, mat('ecl', C['sombre'], .3, em=1.6)); texte('J', (0, -.04, .66), .75, mat('j', C['accent'], .3, em=2.2), ep=.008)
    return R
def ampoule(c, rot=(0, 0, 0), sc=1):
    R = vide('amp', c, rot, sc)
    with dans(R):
        sphere((0, 0, .15), .42, mat('verre', '#FFD75E', .12, em=1.1, coat=1), fn=lambda V: V * np.c_[1 - .28 * np.clip(-V[:, 2], 0, 1) ** 1.5, 1 - .28 * np.clip(-V[:, 2], 0, 1) ** 1.5, 1 + .12 * np.clip(-V[:, 2], 0, 1)])
        for i in range(4): cyl((0, 0, -.36 - i * .075), .2 - .012 * i, .06, mat('culot', '#C9CDD8', .25, .9), b=.02, n=32)
        sphere((0, 0, -.65), (.1, .1, .06), mat('noir', '#050507', .3))
    return R
def piece(c, r=.24, rot=(0, 0, 0)):
    R = vide('pi', c, rot)
    with dans(R): x = (math.pi / 2, 0, 0); cyl((0, 0, 0), r, r * .28, mat('orp', '#FFB42A', .22, .85), x, r * .06, 40); cyl((0, 0, 0), r * .78, r * .32, mat('orp2', '#FFCF5A', .3, .75), x, 0, 40); texte('F', (0, -r * .17, 0), r * 1.1, mat('orf', '#A85E00', .4), ep=.012)
    return R
def peigne(c, rot=(0, 0, 0), sc=1, col='#E2558F'):
    R = vide('pei', c, rot, sc)
    with dans(R):
        m = mat('pg' + col, col, .28, coat=.8); boite((0, 0, .2), (1.35, .09, .26), m, .04)
        for i in range(17): boite((-.62 + i * .0775, 0, -.13), (.036, .06, .46), m, .012)
        tube([(.66, 0, .22), (1.1, 0, .22), (1.6, 0, .22)], [.06, .035, .012], m)
    return R
def miroir(c, rot=(0, 0, 0), sc=1):
    R = vide('mir', c, rot, sc)
    with dans(R):
        x = (math.pi / 2, 0, 0); cyl((0, 0, .3), .6, .1, OR(), x, .04); cyl((0, -.045, .3), .5, .03, mat('glace', '#E8F4FF', .03, 1), x, .0); tube([(0, 0, -.28), (0, 0, -.7), (0, 0, -1.05)], [.09, .07, .1], OR())
    return R
def pot(c, rot=(0, 0, 0), sc=1, col='#1FA067'):
    R = vide('pot', c, rot, sc)
    with dans(R): cyl((0, 0, 0), .36, .42, mat('pt' + col, col, .3, coat=.7), b=.05); cyl((0, 0, .28), .38, .17, OR(), b=.04); cyl((0, 0, 0), .365, .2, mat('etq', '#FFF6E2', .6), b=0)
    return R
def natte(P, n, m, r=.07, a=.095, tours=9., perles=0, phase=0, fin=.55):
    """vraie tresse à trois brins le long d'une courbe"""
    K = cr(P, n); T = np.gradient(K, axis=0); T /= np.linalg.norm(T, axis=1)[:, None] + 1e-9; N = np.cross(T, V3(0, 1, .001)); N /= np.linalg.norm(N, axis=1)[:, None] + 1e-9; B = np.cross(N, T); s = np.linspace(0, 1, n); ef = 1 - (1 - fin) * s
    for i in range(3):
        f = s * tours * TAU / 2 + phase + i * TAU / 3; Q = K + (a * ef * np.sin(f))[:, None] * N + (a * .62 * ef * np.sin(2 * f))[:, None] * B; tube(Q, r * ef, m[i % len(m)], n * 2, 9)
    for j in range(perles): sphere(tuple(K[-1 - j * max(1, n // 26)]), r * 1.9 * fin, [OR(), mat('per', C['r'][3], .25, coat=.8)][j % 2], nu=16, nv=10)
def cheveux(): return [mat('chev', '#20130E', .45, coat=.4), mat('chev2', '#3A2217', .45, coat=.4)]
def boucle(c, rot=(0, 0, 0), sc=1):
    R = vide('bou', c, rot, sc)
    with dans(R): natte([(-.9, 0, .8), (-.2, .1, 1.05), (.6, 0, .7), (.55, -.1, 0), (-.1, 0, -.2), (-.35, .1, -.8), (.2, 0, -1.35)], 90, cheveux(), .115, .15, 13, 3)
    return R
def tour(prof, m, n=48):
    """solide de révolution : profil [(rayon, z)] lissé"""
    K = cr(prof, 40); K[:, 0] = np.maximum(K[:, 0], .001); V = [(r * math.cos(i / n * TAU), r * math.sin(i / n * TAU), z) for r, z in K for i in range(n)]
    return mesh('to', V, [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for k in range(39) for i in range(n)], m)
def lecture(c, sc=1):
    R = vide('lec', c, (0, 0, 0), sc)
    with dans(R):
        boite((0, 0, 0), (1.9, .34, 1.35), mat('lec', C['r'][0], .3, coat=.8), .15); m = mat('blanc', '#FFFFFF', .35, coat=.5); a = ((-.28, .38), (-.28, -.38), (.42, 0)); V = [(x, y, z) for y in (-.27, -.1) for x, z in a]
        o = mesh('tri', V, [(0, 1, 2), (5, 4, 3), (0, 3, 4, 1), (1, 4, 5, 2), (2, 5, 3, 0)], m, False); w = o.modifiers.new('b', 'BEVEL'); w.width = .03; w.segments = 3
    return R
def coeur(c, sc=1, col='#F0243C'):
    R = vide('coe', c, (0, 0, 0), sc)
    with dans(R):
        def fn(V): x, y, z = V.T; a = np.abs(x); return np.c_[x * .98, y * .5 * (1 - .25 * a), .92 * z + .62 * a * np.sqrt(np.clip(1 - a, 0, 1)) + .18 * a - .12]
        sphere((0, 0, 0), .85, mat('coe' + col, col, .22, coat=1), fn=fn, nu=72, nv=48)
    return R
def bulle(c, sc=1):
    R = vide('bul', c, (0, 0, 0), sc)
    with dans(R):
        m = mat('bul', C['r'][1], .3, coat=.8); boite((0, 0, .1), (1.95, .42, 1.2), m, .2); tube([(-.45, 0, -.35), (-.6, 0, -.7), (-.85, 0, -.95)], [.26, .15, .02], m, 16, 16)
        for i in range(3): sphere(((i - 1) * .5, -.2, .1), (.15, .09, .15), mat('blanc', '#FFFFFF', .35, coat=.5))
    return R
def pomme(c, sc=1):
    R = vide('pom', c, (0, 0, 0), sc)
    with dans(R):
        tour([(.0, .52), (.1, .56), (.3, .74), (.62, .66), (.82, .25), (.74, -.3), (.48, -.7), (.2, -.72), (.0, -.62)], mat('pom', '#E3202C', .2, coat=1)); tube([(0, 0, .5), (.04, 0, .8), (.14, 0, 1.02)], [.045, .04, .055], mat('tige', '#5A3420', .6)); tube([(.1, 0, .82), (.42, 0, 1.05), (.8, 0, 1.0)], [.02, .2, .01], mat('feuille', '#38A84F', .4, coat=.4), 16, 10, [.02, .05, .01])
    return R
def cadeau(c, sc=1):
    R = vide('cad', c, (0, 0, 0), sc)
    with dans(R):
        a, b = mat('ca1', C['r'][1], .35, coat=.6), mat('ca2', C['accent'], .3, coat=.7); boite((0, 0, -.2), (1.25, 1.25, 1.0), a, .05); boite((0, 0, .38), (1.38, 1.38, .26), a, .05); boite((0, 0, -.19), (.24, 1.29, 1.02), b, .02); boite((0, 0, -.19), (1.29, .24, 1.02), b, .02); boite((0, 0, .39), (.25, 1.42, .28), b, .02); boite((0, 0, .39), (1.42, .25, .28), b, .02)
        for s in (-1, 1): tube([(0, 0, .52), (s * .3, 0, .95), (s * .62, 0, .9), (s * .5, 0, .62), (0, 0, .54)], .075, b, 30, 12, .13)
        sphere((0, 0, .56), .12, b)
    return R
def argent(c, sc=1):
    R = vide('arg', c, (0, 0, 0), sc)
    with dans(R):
        for x, n in ((-.62, 3), (0, 6), (.62, 4)):
            for i in range(n): piece((x + .02 * math.sin(i * 2.3), .02 * math.cos(i * 3), -.75 + i * .17), .33, (math.pi / 2, 0, 0))
        piece((0, -.1, .75), .42)
    return R
def fusee(c, sc=1):
    R = vide('fus', c, (0, 0, 0), sc)
    with dans(R):
        b, k = mat('fub', '#F4F1FA', .3, coat=.8), mat('fur', C['r'][3], .3, coat=.8); tour([(.26, -.72), (.4, -.45), (.45, 0), (.38, .48), (.27, .72)], b); tour([(.28, .7), (.2, .88), (.1, 1.05), (.0, 1.16)], k); cyl((0, -.4, .2), .19, .12, mat('ch', '#C9CDD8', .25, .9), (math.pi / 2, 0, 0), .03); cyl((0, -.43, .2), .14, .1, mat('hub', C['r'][0], .1, coat=1), (math.pi / 2, 0, 0), .01); tour([(.2, -.72), (.24, -.8), (.3, -.92)], mat('ch', '#C9CDD8', .25, .9))
        for i in range(3): a = i * TAU / 3 + .52; tube([(.36 * math.cos(a), .36 * math.sin(a), -.2), (.62 * math.cos(a), .62 * math.sin(a), -.6), (.68 * math.cos(a), .68 * math.sin(a), -1.0)], [.08, .13, .04], k, 14, 12)
        tour([(.22, -.9), (.27, -1.1), (.16, -1.45), (.0, -1.8)], mat('flam', '#FF9A1A', .5, em=2))
    return R
def calendrier(c, sc=1):
    R = vide('cal', c, (0, 0, 0), sc)
    with dans(R):
        boite((0, 0, -.1), (1.6, .22, 1.6), mat('blancm', '#FFF9EC', .5), .1); boite((0, -.01, .6), (1.62, .25, .48), mat('calr', C['r'][3], .35, coat=.6), .08); texte('JANVIER', (0, -.15, .62), .27, mat('blanc', '#FFFFFF', .35, coat=.5), ep=.01); texte('2027', (0, -.13, -.2), .62, mat('calt', C['sombre'], .5), ep=.015)
        for x in (-.45, .45): tube([(x, -.18, .75), (x, 0, 1.0), (x, .18, .75)], .045, OR())
    return R
def trophee(c, sc=1):
    R = vide('tro', c, (0, 0, 0), sc)
    with dans(R):
        o = OR(); tour([(.0, .05), (.3, .1), (.52, .4), (.58, .85), (.6, .95), (.55, .95), (.5, .7), (.3, .3), (.0, .22)], o); tour([(.12, .1), (.08, -.15), (.09, -.35), (.3, -.5)], o); cyl((0, 0, -.55), .36, .12, o, b=.03); boite((0, 0, -.8), (.85, .85, .38), mat('soc', C['sombre'], .35, coat=.6), .05); texte('1', (0, -.44, -.78), .3, o, ep=.012)
        for s in (-1, 1): tube([(s * .54, 0, .8), (s * .92, 0, .78), (s * .88, 0, .42), (s * .42, 0, .3)], .06, o, 26, 12)
    return R
# ---------------------------------------------------------------- ballons : chiffre gonflé façon aluminium
def ballon(ch, col, c, sc=1.5):
    from shapely.geometry import Polygon, Point; from shapely.ops import unary_union; from shapely import contains_xy
    G = []
    for P, T, L in glyphe(ch)[0]:
        k = 0; R = []
        for l in L: R.append(P[k:k + l]); k += l
        G.append(Polygon(R[0], R[1:]).buffer(0))
    g = unary_union(G).buffer(.05, quad_segs=12).buffer(-.045).buffer(.02); x0, y0, x1, y1 = g.bounds; pas = .013
    X, Y = np.meshgrid(np.arange(x0, x1, pas), np.arange(y0, y1, pas)); X = X.ravel(); Y = Y.ravel(); BD = [np.array(r.coords) for p in getattr(g, 'geoms', [g]) for r in [p.exterior, *p.interiors]]; b = []; al = []
    for r in BD:
        from shapely.geometry import LineString; ls = LineString(r); n = int(ls.length / pas); b += [ls.interpolate(i / n, True).coords[0] for i in range(n)]; al += list(np.arange(n) * pas)
    b = np.array(b); al = np.array(al); from scipy.spatial import cKDTree; tr = cKDTree(b); d, q = tr.query(np.c_[X, Y]); ok = contains_xy(g, X, Y) & (d > pas * .6); P = np.r_[b, np.c_[X[ok], Y[ok]]]; d = np.r_[np.zeros(len(b)), d[ok]]; ar = np.r_[al, al[q[ok]]]
    D = Delaunay(P).simplices; ce = P[D].mean(1); D = D[contains_xy(g, ce[:, 0], ce[:, 1])]; e = np.cross(P[D[:, 1]] - P[D[:, 0]], P[D[:, 2]] - P[D[:, 0]]); D[e < 0] = D[e < 0][:, ::-1]
    RR = .125; u = np.clip(d / RR, 0, 1); h = RR * 1.05 * np.sqrt(np.clip(1 - (1 - u) ** 2, 0, 1)); h *= 1 + .13 * np.exp(-((d - .035) / .03) ** 2) * np.sin(ar * 95 + 2 * np.sin(ar * 17)) * (u > 0); h += .006 * np.sin(ar * 60) * np.exp(-d / .06) * (u > 0)
    n = len(P); m = np.array([(x0 + x1) / 2, (y0 + y1) / 2]); W = (P - m) * sc; V = np.r_[np.c_[W[:, 0], -h * sc, W[:, 1]], np.c_[W[:, 0], h * sc, W[:, 1]]]; F = [tuple(t) for t in D] + [tuple(t[::-1] + n) for t in D]
    R = vide('bal' + ch, c)
    with dans(R): mesh('ba', V, F, mat('alu' + col, col, .16, .92, coat=.6))
    return R
# ---------------------------------------------------------------- objets de mariage
def rose(c, r=.25, col='#E58FA6', rot=(0, 0, 0)):
    R = vide('ros', c, rot); m = mat('rs' + col, col, .55, coat=.15)
    with dans(R):
        sphere((0, 0, .02 * r), r * .5, m, nu=14, nv=10)
        for k, (n, h, o) in enumerate(((3, .62, .2), (4, .5, .5), (5, .34, .85), (6, .1, 1.15))):   # couronnes de pétales de plus en plus ouvertes
            for i in range(n):
                a = (i + .5 * (k % 2)) / n * TAU + k * .4; e = sphere((r * .42 * o * math.cos(a), r * .42 * o * math.sin(a), r * (h - .22)), (r * .2, r * (.42 + .05 * k), r * .48), m, (0, .25 + .28 * k, a), 14, 10)
    return R
ROS = ['#F7C9D2', '#C2274F', '#FFF4EA', '#E58FA6', '#FFF4EA', '#F7C9D2', '#C2274F']
def alliances(c, rot=(0, 0, 0), sc=1):
    R = vide('all', c, rot, sc)
    with dans(R):
        for x, y, a, d in ((-.36, 0, .35, 1), (.36, 0, -.35, 0)):
            with dans(vide('an', (x, y, 0), (.25 if d else -.3, 0, a))):
                P = [(.66 * math.cos(u), 0, .66 * math.sin(u)) for u in np.linspace(0, TAU * 1.02, 50)]; tube(P, .085, OR(), 99, 14, .12)
                if d:
                    cyl((0, 0, .77), .13, .1, OR(), b=.02, n=24); g = mat('dia', '#EAF6FF', .04, .15, em=.35, coat=1); V = [(.26 * math.cos(i * TAU / 10), .26 * math.sin(i * TAU / 10), .98) for i in range(10)] + [(.16 * math.cos(i * TAU / 10 + .3), .16 * math.sin(i * TAU / 10 + .3), 1.09) for i in range(10)] + [(0, 0, .74)]
                    mesh('dia', V, [(i, (i + 1) % 10, 10 + i) for i in range(10)] + [((i + 1) % 10, 10 + (i + 1) % 10, 10 + i) for i in range(10)] + [tuple(range(10, 20))] + [((i + 1) % 10, i, 20) for i in range(10)], g, False)
    return R
def bouquet(c, rot=(0, 0, 0), sc=1):
    R = vide('bqt', c, rot, sc)
    with dans(R):
        v = mat('tg', '#3E8E56', .5); L = [(0, 0, 0)] + [(.43 * math.cos(i * TAU / 6), .43 * math.sin(i * TAU / 6), -.13) for i in range(6)] + [(.74 * math.cos(i * TAU / 9 + .3), .74 * math.sin(i * TAU / 9 + .3), -.42) for i in range(9)]
        for i, (x, y, z) in enumerate(L):
            n = math.hypot(x, y); rose((x, y, z + .55), .31, ROS[i % 7], (0, n * 1.05, math.atan2(y, x) if n else 0)); tube([(x * .8, y * .8, z + .35), (x * .2, y * .2, -.35), (-x * .22, -y * .22, -1.1)], .028, v, 10, 6)
        for i in range(10): a = i * TAU / 10; tube([(.5 * math.cos(a), .5 * math.sin(a), -.05), (.85 * math.cos(a), .85 * math.sin(a), .0), (1.12 * math.cos(a), 1.12 * math.sin(a), -.18)], [.03, .15, .01], mat('tf', '#4FA66B', .5), 10, 8, [.02, .03, .005])
        cyl((0, 0, -.42), .19, .34, mat('rub', '#FFF4EA', .35, coat=.6), b=.04, n=32)
        for s in (-1, 1): tube([(0, -.2, -.38), (s * .28, -.3, -.2), (s * .36, -.3, -.46), (0, -.2, -.42)], .05, OR(), 24, 8, .09); tube([(0, -.2, -.42), (s * .12, -.28, -.75), (s * .22, -.25, -1.05)], .045, OR(), 14, 8, .015)
    return R
def faire_part(c, rot=(0, 0, 0), sc=1):
    R = vide('fp', c, rot, sc)
    with dans(R):
        a, b = mat('env', '#FBEBDD', .6), mat('env2', '#F1D5C6', .6); boite((0, 0, -.1), (2.0, .1, 1.35), a, .03); plan((0, .02, .52), 1.72, 1.15, mimg('cart', 'carton-mariage.jpg', .6)); boite((0, .07, .52), (1.76, .07, 1.19), mat('crt', '#FFFDF6', .6), .01)
        for V in ([(-1, -.06, .57), (0, -.1, -.2), (-1, -.06, -.77)], [(1, -.06, .57), (1, -.06, -.77), (0, -.1, -.2)], [(-1, -.07, -.77), (0, -.13, .05), (1, -.07, -.77)]): mesh('rab', V, [(0, 1, 2)], b if V[1][1] != -.13 else a, False)
        tube([(-1, -.075, -.77), (0, -.14, .05), (1, -.075, -.77)], .012, OR(), 3, 6, None, False); cyl((0, -.17, -.05), .23, .09, mat('cire', '#A3183C', .3, coat=.9), (math.pi / 2, 0, 0), .035, 32); coeur((0, -.215, -.05), .13, '#D8466B')
    return R
def gateau(c, rot=(0, 0, 0), sc=1):
    R = vide('gat', c, rot, sc)
    with dans(R):
        b = mat('crm', '#FFF6EC', .45, coat=.3); cyl((0, 0, -1.02), 1.02, .07, OR())
        for k, (z, r, h) in enumerate(((-.7, .84, .56), (-.18, .6, .48), (.28, .38, .44))):
            cyl((0, 0, z), r, h, b if k != 1 else mat('crm2', '#F7C9D2', .45, coat=.3), b=.04); cyl((0, 0, z - h / 2 + .05), r + .015, .07, OR(), b=.02); n = (22, 16, 10)[k]
            for i in range(n): a = i / n * TAU; sphere((r * .96 * math.cos(a), r * .96 * math.sin(a), z + h / 2), .05, b, nu=10, nv=7)
        for a, z, r, i in ((-2.2, -.38, .74, 1), (-1.85, -.36, .78, 2), (-1.55, -.4, .76, 3), (-1.0, .1, .5, 1), (-.7, .08, .52, 0), (-2.5, .5, .34, 3), (-2.0, .52, .36, 1)): rose((r * math.cos(a), r * math.sin(a), z), .15, ROS[i], (.7, 0, a + math.pi / 2))
        coeur((0, 0, .78), .27, '#D21F48')
    return R
def coupes(c, rot=(0, 0, 0), sc=1):
    R = vide('cps', c, rot, sc)
    with dans(R):
        v = mat('vre', '#F3E9E4', .08, .25, coat=1); d = mat('chp', '#FFC24A', .12, em=.55, coat=1)
        for s in (-1, 1):
            with dans(vide('cp', (s * .5, 0, 0), (0, -s * .24 * 1, 0))):
                tour([(.0, -1.1), (.36, -1.09), (.3, -1.05), (.05, -1.0), (.035, -.6), (.04, -.25), (.16, -.12)], v, 32); tour([(.1, -.18), (.25, 0), (.3, .3), (.29, .62)], d, 32); cyl((0, 0, .62), .285, .03, mat('mou', '#FFF3CF', .5, em=.3), b=.01, n=32); tour([(.292, .6), (.285, .76), (.27, .9), (.262, .9), (.27, .76)], v, 32)
                for i in range(6): sphere((.12 * math.cos(i * 2.4), -.27, .0 + .1 * i), .022, mat('bll', '#FFF7DC', .2, em=1), nu=8, nv=6)
        for i in range(7): a = (i - 3) * .36; tube([(.16 * math.sin(a), -.1, 1.12 + .16 * math.cos(a)), (.34 * math.sin(a), -.1, 1.12 + .34 * math.cos(a))], .022, mat('ecl', '#FFD25A', .3, em=2), 4, 6)
    return R
# ---------------------------------------------------------------- le guide lumineux
def avion():
    R = vide('avion'); 
    with dans(R):
        a, b = mat('av1', '#FFC01E', .35, 0, em=.35), mat('av2', '#F07A10', .35, 0, em=.25); nez, q = V3(0, .62, 0), V3(0, -.42, .06)
        for s in (-1, 1): mesh('aile', [nez, (s * .44, -.42, .14), (s * .09, -.42, .07)], [(0, 1, 2)], a, False); mesh('quille', [nez, (s * .09, -.42, .07), (0, -.42, -.2)], [(0, 1, 2)], b, False)
    return R
class guide:
    """trajectoire [(t, x, y, z)] ; avion + ruban de lumière (Jumota) ou tresse dorée vivante (Tresseuses)"""
    def __init__(s, pts, ech=1., long=.55): s.T = np.array([p[0] for p in pts]); s.P = np.array([p[1:] for p in pts], float); s.e = ech; s.l = long; s.a = avion() if J else coeur((0, 0, 0), .2, '#F0315C') if MA else None; s.lu = lampe('POINT', (0, 0, 0), (0, 0, -1), 22 * ech, (1, .75, .3), .1); s.lu.data.shadow_soft_size = .25
    def pos(s, t):
        t = np.clip(t, s.T[0], s.T[-1]); i = int(np.clip(np.searchsorted(s.T, t) - 1, 0, len(s.T) - 2)); u = (t - s.T[i]) / (s.T[i + 1] - s.T[i]); P = s.P; a, b, c, d = P[max(i - 1, 0)], P[i], P[i + 1], P[min(i + 2, len(P) - 1)]
        return .5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3)
    def __call__(s, t):
        p = s.pos(t); v = s.pos(t + .02) - s.pos(t - .02); s.lu.location = p + V3(0, -.25, .1)
        if t <= s.T[0] or t >= s.T[-1]: s.lu.location = (0, 60, 0); 
        cache = t <= s.T[0] + .02 or t >= s.T[-1] - .02; K = [s.pos(t - s.l * k / 25) + V3(0, 0, .03 * math.sin(k * .5 + t * 9) * k / 25) for k in range(26)]
        if MA: s.a.location = p if not cache else (0, 60, 0); s.a.scale = (.27 * s.e * (1 + .08 * math.sin(t * 12)),) * 3; s.a.rotation_euler = (0, .25 * math.sin(t * 4), .5 * math.sin(t * 3))
        if J:
            s.a.location = p if not cache else (0, 60, 0); s.a.scale = (s.e,) * 3
            if np.linalg.norm(v) > 1e-5: s.a.rotation_euler = (Vector(v).to_track_quat('Y', 'Z') @ Euler((0, .9 * math.sin(t * 3.1) , 0)).to_quaternion()).to_euler()
        if cache or np.linalg.norm(K[0] - K[-1]) < .05: return
        if J or MA: tube(K[2:], [.075 * s.e * (1 - k / 24) ** .8 + .002 for k in range(24)], mat('trait', '#FFB010', .4, em=1.3), 40, 8, [.012] * 24)
        else: natte(K, 60, [mat('g1', '#FFB51E', .3, .2, em=.3), mat('g2', '#FFD25A', .3, .2, em=.32), mat('g3', '#EE8A10', .3, .2, em=.25)], .06 * s.e, .085 * s.e, 9, 0, -t * 5, .25); sphere(tuple(p), .13 * s.e, mat('tete', '#FFD060', .2, .2, em=1.2), nu=18, nv=12)
# ---------------------------------------------------------------- mobilier commun
def lampe_bureau(c, rot=0):
    R = vide('lb', c, (0, 0, rot))
    with dans(R):
        n = mat('lbn', C['accent'], .35, coat=.6); cyl((0, 0, .03), .24, .06, n); tube([(0, 0, .05), (.12, 0, .6), (.04, 0, 1.15)], .028, n, rond=True); tube([(.04, 0, 1.15), (-.25, 0, 1.45), (-.5, 0, 1.5)], .028, n)
        with dans(vide('abat', (-.58, 0, 1.4), (0, .45, 0))): mesh('ab', *(lambda nu: ([(r * math.cos(i / nu * TAU), r * math.sin(i / nu * TAU), z) for z, r in ((.2, .09), (.1, .16), (-.16, .32)) for i in range(nu)], [(k * nu + i, k * nu + (i + 1) % nu, (k + 1) * nu + (i + 1) % nu, (k + 1) * nu + i) for k in range(2) for i in range(nu)]))(40), n); sphere((0, 0, -.03), .11, mat('bulb', '#FFE3A8', .4, em=14), nu=16, nv=10)
    return R
def reveil(c, rot=(0, 0, 0), sc=1):
    R = vide('rev', c, rot, sc)
    with dans(R):
        boite((0, 0, 0), (1.25, .42, .62), mat('rv', C['r'][3], .35, coat=.7), .12); boite((0, -.2, 0), (1.06, .04, .43), mat('rvn', '#08080c', .2, coat=1), .05); e = mat('led', '#FFF4D8', .4, em=5)
        a = texte('23:59', (0, -.228, 0), .4, e, ep=.004); b = texte('00:00', (0, -.228, 0), .4, e, ep=.004)
    return R, a, b
def plante(c, sc=1, t=0):
    R = vide('pla', c, (0, 0, 0), sc)
    with dans(R):
        cyl((0, 0, .2), .24, .4, mat('potp', '#E9DCC8', .7), b=.05)
        for i in range(11): a = i * 2.4; h = .55 + .35 * hashf(i); d = .28 + .22 * hashf(i + 9); tube([(0, 0, .38), (d * .4 * math.cos(a), d * .4 * math.sin(a), .38 + h * .7), (d * math.cos(a), d * math.sin(a), .38 + h)], [.02, .085, .008], mat('fe', '#2E8B4F', .5), 12, 8, [.01, .012, .004])
    return R
def cadre(c, w, h, motif):
    with dans(vide('cad', c)):
        boite((0, 0, 0), (w, .07, h), mat('cadb', '#C98D5A', .5), .02); boite((0, -.03, 0), (w - .12, .03, h - .12), mat('cadf', '#FFF3DF', .8), 0); motif()
def bureau():
    boite((0, .25, -.08), (4.3, 2.1, .16), bois('bo', *C['bureau'], 2.2), .04)
    for x in (-1.95, 1.95):
        for y in (-.6, 1.1): boite((x, y, -1.15), (.13, .13, 2), bois('bo', *C['bureau'], 2.2), .02)
def ciel_nuit(): monde(lin('#2A2350') if J else lin('#1D3A33'), .5)
def chaine(R, base, t, t0, i, amp=.5):
    """l'objet décolle, flotte et tourne doucement"""
    k = sm(t0, t0 + .9, t); f = t * (1.3 + .5 * hashf(i)) + i * 2; R.location = V3(*base[0]) + k * V3(.12 * math.sin(f), -.15 * hashf(i + 3), amp * (.6 + .8 * hashf(i + 5)) + .09 * math.sin(f * 1.3)); R.rotation_euler = [a + k * b for a, b in zip(base[1], (.5 * math.sin(f * .7), .5 * math.cos(f * .8), .7 * math.sin(f * .5 + i)))]
def pose(f, c, rot=(0, 0, 0), *a, **k): return f(c, rot, *a, **k), (c, rot)
# ================================================================ 1. la table, vue d'en haut (0 à 3 s)
def table():
    ciel_nuit(); boite((0, 0, -.1), (9, 12, .2), bois('bt', *C['bureau'], 1.2), 0); boite((1.55, 1.3, .015), (2.3, 2.5, .03), mat('tapis', C['mur'], .8, grain=.2), .01)
    k = telephone((0, 0, .06), (-math.pi / 2, 0, -.24), 1.3, mat('ecv', C['sombre'], .3, em=1.5))
    with dans(k): e = mat('hh', '#FFFFFF', .4, em=4); texte('23:59', (0, -.054, .26), .27, e, ep=.002); texte('31 décembre', (0, -.054, .47), .088, e, ep=.002); halo = plan((0, -.053, -.22), .5, .035, mat('bar', C['accent'], .4, em=5))
    O = []
    if J: piece((1.4, -.9, .05), .24, (math.pi / 2, 0, .4)); piece((1.75, -1.25, .05), .24, (math.pi / 2, 0, 1)); piece((1.62, -1.02, .13), .24, (math.pi / 2, .1, .2)); laptop((-1.9, 1.75, .06), (0, 0, .5), 1.05); ampoule((1.6, 1.5, .4), (1.35, 0, .6), .75)
    elif MA: alliances((1.5, -1.0, .45), (-.95, .1, .35), .62); bouquet((-1.55, 1.75, .5), (-1.15, 0, .6), .78); faire_part((1.55, 1.45, .25), (-math.pi / 2, 0, -.25), .72)
    else: peigne((1.5, -1.0, .06), (math.pi / 2, .5, 0), .95); pot((-1.6, 1.35, .24), (0, 0, 0), .9); pot((-1.05, 1.9, .24), (0, 0, 0), .75, '#E07A2B'); natte([(1.2, 2.3, .1), (1.9, 1.6, .1), (1.2, 1, .1), (1.8, .3, .1)], 80, cheveux(), .1, .13, 11, 3)
    boite((-1.65, -1.2, .06), (1.35, 1.75, .1), mat('carnet', C['r'][3], .7), .03, (0, 0, .25)); boite((-1.65, -1.2, .1), (1.2, 1.62, .05), mat('page', '#FFF6E2', .9), .01, (0, 0, .25))
    with dans(vide('st', (-1.5, -1.1, .17), (0, 0, .7))): tube([(0, -.6, 0), (0, .5, 0)], .045, mat('sty', C['accent'], .35, coat=.6)); tube([(0, .5, 0), (0, .68, 0)], [.045, .006], mat('noir', '#050507', .3))
    lampe('SPOT', (-3.2, 3.4, 5.2), (.1, 0, 0), 900, C['cle'], 1.15); lampe('AREA', (3, -3, 5), (0, 0, 0), 60, (.55, .5, 1) if J else (1, .6, .62) if MA else (.5, .9, .8), 3)
    g = guide([(.75, 0, -.2, .1), (.95, .1, .35, .55), (1.25, .95, .9, .9), (1.6, 1.0, -.7, .8), (1.95, -.9, -1.0, .85), (2.3, -.95, .8, 1.), (2.6, .2, .9, 1.3), (2.85, .1, .1, .8), (3.0, 0, 0, .1)], .62, .42); gar = noms()
    def img(t):
        purge(gar); g(t); u = sm(0, 3, t); z = sm(2.45, 3.0, t); camera((.35 - .35 * u, -1.5 + 1.2 * u, 9.2 - 2.3 * u - 5.4 * z ** 2), (0, .02, 0), 50, roulis=.16 - .16 * u - .12 * z)
        b = 5 + 26 * sm(.45, .8, t) * (1 - .55 * sm(.8, 1.4, t)); bpy.data.materials['bar'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = b
    return img
# ================================================================ 2. le monde des rubans (3 à 9 s)
def ciel(FIN=False, JEU=1):
    m = mat('fond', '#ffffff', 1); nt = m.node_tree; p = nt.nodes['Principled BSDF']; tc = nt.nodes.new('ShaderNodeTexCoord'); sx = nt.nodes.new('ShaderNodeSeparateXYZ'); r = nt.nodes.new('ShaderNodeValToRGB'); e = r.color_ramp.elements; e[0].color = (*lin(C['bg'][0]), 1); e[1].color = (*lin(C['bg'][2]), 1); x = e.new(.55); x.color = (*lin(C['bg'][1]), 1)
    nt.links.new(tc.outputs['Generated'], sx.inputs[0]); nt.links.new(sx.outputs[2], r.inputs[0]); p.inputs['Base Color'].default_value = (0, 0, 0, 1); p.inputs['Specular IOR Level'].default_value = 0; nt.links.new(r.outputs[0], p.inputs['Emission Color']); p.inputs['Emission Strength'].default_value = 1.6; boite((0, 14, 0), (26, .1, 19), m, 0)
    monde(lin(C['bg'][1]), .75); lampe('AREA', (-4, -6, 7), (0, 0, 0), 700, (1, .95, .88), 4); lampe('AREA', (5, -3, -3), (0, 0, 0), 180, lin(C['r'][1]), 4)
    Z = V3(0, 60, 0); H = []
    if J: H = [(3.0, lambda: telephone(Z, sc=1.7)), (4.5, lambda: ampoule(Z, sc=1.75)), (6.0, lambda: laptop(Z, sc=1.35)), (7.5, lambda: piece(Z, 1.05))]
    elif MA: H = [(3.0, lambda: telephone(Z, sc=1.7)), (4.5, lambda: bouquet(Z, sc=1.3)), (6.0, lambda: alliances(Z, sc=1.25)), (7.5, lambda: faire_part(Z, sc=1.3))]
    else: H = [(3.0, lambda: telephone(Z, sc=1.7)), (4.5, lambda: peigne(Z, sc=1.2)), (6.0, lambda: boucle(Z, sc=1.25)), (7.5, lambda: miroir(Z, sc=1.45))]
    def grand_avion(): R = vide('ga', Z, (0, 0, 0), 1.9); a = avion(); a.parent = R; a.rotation_euler = (.75, .1, .5); return R
    if JEU == 2: H = [(3.0, lambda: lecture(Z, 1.2)), (4.5, lambda: coeur(Z, 1.35)), (6.0, lambda: bulle(Z, 1.15)), (7.5, grand_avion)]
    if JEU == 3: H = [(3.0, lambda: pomme(Z, 1.25)), (4.5, lambda: cadeau(Z, 1.15)), (6.0, (lambda: fusee(Z, 1.15)) if J else (lambda: calendrier(Z, 1.15))), (7.5, lambda: argent(Z, 1.2)), (9.0, lambda: trophee(Z, 1.4))]
    if JEU == 3 and MA: H = [(3.0, lambda: pomme(Z, 1.25)), (4.5, lambda: coeur(Z, 1.4, '#E0285A')), (6.0, lambda: coupes(Z, sc=1.35)), (7.5, lambda: gateau(Z, sc=1.3)), (9.0, lambda: cadeau(Z, 1.15))]
    H = [(t, f()) for t, f in H]; P = []
    for i in range(16):
        q = piece(Z, .2 + .1 * hashf(i)) if J and i % 2 == 0 else None
        if MA and i % 2 == 0: q = rose(Z, .2 + .08 * hashf(i), ROS[i // 2 % 7])
        if q is None: q = vide('conf', Z); 
        if not ((J or MA) and i % 2 == 0):
            with dans(q): (cyl((0, 0, 0), .2, .09, mat('d%d' % (i % 5), C['r'][i % 5], .25, coat=1), b=.03) if i % 3 else sphere((0, 0, 0), .15, OR()))
        P.append(q)
    if FIN: H = []; P = P[:12]
    DEC = (0, 0, 4.1, 8.3)[JEU]; ZF = 10.1 if JEU == 3 else 8.6; MI = -1 if JEU == 2 else 1
    g = guide([(16.0, -4, 1, 1.5), (16.4, -1.6, -1, 3.1), (16.9, 1.4, -1.4, 3.2), (17.4, 1.9, -1.2, .2), (17.9, .4, -1.6, -2.4), (18.4, -1.8, -1.2, -1.6), (18.9, -1.5, -1.2, 1.6), (19.5, 1.2, -1.4, 3.2), (20.1, 4.5, -1, 3.0), (21.0, 4.5, -1, -3), (21.6, 1.2, -1.4, -2.9), (22.3, -1.9, -1.2, -2.2), (23.0, -1.9, -1.2, .4), (23.7, -.8, -1.4, 3.1), (24.5, 1.7, -1.2, 2.9), (25.3, 1.9, -1.2, -.8), (26.0, .3, -1.5, -2.7), (26.8, -3.5, -1.2, -2.4)] if FIN else [(a, MI * b, c, d) for a, b, c, d in [(2.9, -2.5, 3, 5), (3.2, -1.2, 1, 3), (3.9, 1.6, -1.2, .6), (4.5, -1.5, -1.6, -1.9), (5.2, 1.7, -1.4, -1.2), (5.9, -.6, -1.5, 2.3), (6.6, -1.7, -1.6, -.6), (7.2, 1.5, -1.6, -2), (7.9, 1.5, -1.3, 1.9), (8.5, -1.2, -1.5, 1.2), (8.9, 0, -3.5, .2), (9.1, .3, -7.6, 0)] if JEU < 3 or a < 8.6] + ([(9.2, .8, -1.5, 2.2), (9.8, -1.3, -1.6, 1.0), (10.3, 0, -3.5, .2), (10.6, .3, -7.6, 0)] if JEU == 3 else []), .8, .5); gar = noms()
    def img(t):
        purge(gar); g(t)
        for k in range(5):   # grands rubans qui ondulent
            dp = (3.5, 2.2, 5, 1.2, 6.5)[k]; za = ((3.75, -3.6, 4.7, -4.5, 4.3) if FIN else (2.6, -2.9, .9, -4.3, 4.6))[k]; L = np.linspace(-1, 1, 44); V, F = [], []; lar = (.75, .85, 1.1, .5, .9)[k]
            for i, s in enumerate(L):
                x = s * 7.5; w = s * 2.3 + t * (1.15 + .15 * k) + k * 1.7 + DEC; zc = za + (.55 if FIN else 1.1) * math.sin(w) + s * (1.6 if k % 2 else -1.4) * (.6 if FIN else 1); tw = .9 * math.sin(w * .8 + k)
                V += [(x, dp + lar * math.sin(tw) * j - .5 * math.cos(w), zc + lar * math.cos(tw) * j) for j in (-1, -.33, .33, 1)]
            F = [(4 * i + j, 4 * i + j + 1, 4 * i + 5 + j, 4 * i + 4 + j) for i in range(43) for j in range(3)]; o = mesh('rub', V, F, mat('rb%d' % k, C['r'][((k * 2) % 5 if k else 0) if JEU == 1 else (k * 2 + JEU) % 5], .45, coat=.35)); w = o.modifiers.new('s', 'SOLIDIFY'); w.thickness = .05
        for i, (t0, R) in enumerate(H):
            u = (t - t0) / 1.5; a, b = rebond(t - t0 + .12, 7, 6), sm(1.0, 1.28, u); d = 1 if i % 2 else -1
            if u < -.06 or u > 1.3: R.location = (0, 60, 0); continue
            R.location = (d * 5.5 * (1 - a) - d * 7 * b, -.8 - 1.2 * b, .25 + 3.5 * (1 - a) * d + .18 * math.sin(t * 2.4) + 3 * b); f = 1 - a
            rx, ry, rz = (.12, .16, .5) if i == 0 else ((.5, .15, .5) if J and i == 2 else (.12, .3, .35)); R.rotation_euler = (rx + .1 * math.sin(t * 2) + 2 * f, -d * ry + .1 * math.sin(t * 1.7), d * (rz - .75 * u) + 2.5 * f + (2.2 * b if i else 0))
        for i, q in enumerate(P):
            v = .28 + .2 * hashf(i + 2); u = (hashf(i * 3) + t * v) % 1; q.location = (-3.6 + 7.2 * hashf(i + 11) + .5 * math.sin(t + i), -1.2 + 4 * hashf(i + 7), -6 + 12 * u); q.rotation_euler = (t * 1.6 + i, t * 1.1 + i * 2, i)
        if FIN:
            for i, q in enumerate(P): q.location.x = (1.5 + .45 * hashf(i)) * (1 if i % 2 else -1)
        z = 0 if FIN else sm(ZF, ZF + .4, t); camera((.35 * math.sin(t * .7), -10.5 + 1.1 * sm(3, 3.6, t), .2 * math.cos(t * .6)), (0, 0, 0), 50 + 30 * z * z, (0, -.8, 0), 2.2, .1 * math.sin(t * .8))
    return img
# ================================================================ 3. la chambre à minuit (9 à 16 s)
T0 = 11.0; POP = [11.5, 12.0, 12.5, 13.0]
def chambre():
    ciel_nuit(); W = 9; boite((0, 2.0, 2.5), (W, .1, 11), mat('mur', C['mur'], .85, grain=.05), 0); boite((0, -1.5, -2.25), (W, 8, .1), bois('sol', '#5A3420', '#8A5532', 1.4), 0); bureau(); boite((0, 1.93, -2.05), (W, .06, .3), mat('plinthe', '#F4E6CF', .7), .01)
    cyl((0, -.9, -2.18), 2.2, .04, wax('tap', C['r'][0], C['accent'], C['r'][3], 2.2) if not J else mat('tapj', C['r'][1], .95, grain=.4), b=0)
    if MA: cyl((0, -.9, -2.18), 2.2, .05, mat('tapm', '#F6D9DC', .95, grain=.4), b=0)
    rv, a, b = reveil((.75, -.25, .34), (0, 0, -.18), 1); lampe_bureau((1.75, .55, 0), .15); plante((-1.85, .75, 0), .95); FL = []
    if J:
        laptop((-.55, .35, .04), (0, 0, .1), .95); FL += [pose(piece, (-1.25, -.5, .1), (.3, 0, .3), ) if 0 else (piece((-1.2, -.45, .1), .2, (math.pi / 2, 0, 0)), ((-1.2, -.45, .1), (math.pi / 2, 0, 0))), (piece((-1.5, -.2, .1), .17, (math.pi / 2, 0, 0)), ((-1.5, -.2, .1), (math.pi / 2, 0, 0))), (piece((-.2, -.6, .1), .19, (math.pi / 2, 0, 0)), ((-.2, -.6, .1), (math.pi / 2, 0, 0))), pose(telephone, (.05, -.35, .1), (-1.45, .3, 0), .5), pose(ampoule, (-1.6, .1, .3), (0, .2, 0), .5)]
        cadre((-1.75, 1.92, 1.25), 1.0, 1.25, lambda: texte('J', (0, -.06, 0), .95, mat('mj', C['r'][3], .7), ep=.01)); 
    elif MA:
        gateau((-1.05, .45, .78), (0, 0, .3), .72); FL += [pose(alliances, (-.35, -.8, .3), (-.2, 0, .3), .36), pose(faire_part, (-1.5, -.45, .12), (-1.4, 0, .2), .42), pose(bouquet, (.1, .35, .5), (.25, 0, 0), .42), pose(telephone, (-.55, -.5, .1), (-1.45, .3, 0), .46), pose(coupes, (-1.85, .1, .5), (0, 0, 0), .45)]
        cadre((-1.75, 1.92, 1.25), 1.0, 1.25, lambda: coeur((0, -.06, 0), .34, '#C2274F'))
        K = cr([(-4.2, 1.7, 4.9), (-2.9, 1.7, 5.25), (0, 1.7, 5.75), (2.9, 1.7, 5.25), (3.3, 1.7, 3.4), (3.15, 1.7, 1.2)], 46); tube(K[::5], .06, mat('tf', '#4FA66B', .5), 60, 8)
        for i, p in enumerate(K): rose(tuple(p + V3(.1 * math.sin(i * 2.1), -.12, .1 * math.cos(i * 3.3))), .2 + .08 * hashf(i), ROS[i % 7], (1.3, 0, i))
    else:
        with dans(vide('gm', (-.45, 1.75, 1.15))): x = (math.pi / 2, 0, 0); cyl((0, 0, 0), .98, .1, OR(), x, .04); cyl((0, -.05, 0), .87, .03, mat('glace', '#CFE6E0', .06, 1), x, 0)
        FL += [pose(peigne, (-.35, -.5, .1), (1.4, .3, 0), .55), pose(pot, (-1.25, .1, .2), (0, 0, 0), .55), pose(pot, (-.75, .35, .2), (0, 0, 0), .5, '#E07A2B'), pose(telephone, (.05, -.2, .1), (-1.45, .3, 0), .5), pose(peigne, (-1.4, -.5, .1), (1.4, -.4, 0), .5, '#F2B230')]
        for i in range(5): natte([(1.35 + i * .2, 1.8, 1.55), (1.33 + i * .2, 1.75, 1.0), (1.36 + i * .2, 1.78, .55 - .1 * (i % 2))], 40, [[cheveux()[0]], [mat('m1', '#8A3B1E', .5)], [mat('m2', '#F2B230', .5)]][i % 3], .05, .065, 9, 2)
        tube([(1.2, 1.78, 1.6), (2.3, 1.78, 1.6)], .03, OR())
    with dans(vide('chaise', (.35, -1.2, -1.45), (0, 0, .3))):
        cm = mat('cha', '#FBEBDD' if MA else C['r'][3] if not J else '#E8E2F5', .6); boite((0, 0, 0), (1.05, .95, .16), cm, .07); boite((0, -.47, .72), (1.0, .12, .95), cm, .06); cyl((0, 0, -.45), .05, .8, mat('mch', '#C9CDD8', .3, .9)); cyl((0, 0, -.88), .42, .06, mat('mch', '#C9CDD8', .3, .9))
    X = [-1.98, -.66, .68, 1.94]; B = [ballon(c, C['ball'][i], (X[i], .55, 3.35 + .1 * (i % 2)), 2.12) for i, c in enumerate('2027')]; col = [lin(C['ball'][i]) for i in range(4)]
    with dans(vide('susp', (0, .6, 6.5))): sphere((0, 0, 0), .62, mat('susp', '#FFE9C0', .8, em=2.2)); tube([(0, 0, .6), (0, 0, 3)], .015, mat('noir', '#050507', .3))
    L1 = lampe('AREA', (-3.2, -5.5, 6.2), (0, .5, 2.6), 0, (1, .9, .78), 3); L2 = lampe('AREA', (3.6, -4, 3), (0, .5, 2.8), 0, lin(C['r'][4]) if J else (1, .7, .55), 2.2); sp = lampe('SPOT', (1.15, .3, 1.5), (.5, -.2, 0), 260, C['cle'], 1.9); amb = lampe('AREA', (-3, -4, 4), (0, 0, 1), 170, (.6, .55, 1) if J else (1, .66, .7) if MA else (.5, .95, .8), 3); L3 = lampe('POINT', (0, -.4, 5.2), (0, 0, 0), 0, (1, .85, .6)); L3.data.shadow_soft_size = .6
    g = guide([(9.0, -.3, -3.6, 1.2), (9.35, 0, -.9, 1.3), (9.8, 1.7, .3, 1.35), (10.25, .9, -.8, .95), (10.65, -.2, -.7, .7), (11.0, .75, -.75, .95), (11.3, -2.0, -.4, 2.0), (11.5, -1.98, -.4, 3.35), (12.0, -.66, -.5, 3.5), (12.5, .68, -.5, 3.3), (13.0, 1.94, -.5, 3.5), (13.4, 2.4, -.3, 4.9), (13.9, 0, -.6, 5.0), (14.4, -2.5, -.5, 4.2), (15.0, -1.9, -.9, 1.9), (15.6, 1.4, -1, 2.0), (16.1, 3.2, -1.4, 3.6)], .62, .5); gar = noms()
    CM = [mat('cf%d' % i, C['r'][i], .5, em=.15) for i in range(5)] + [OR()]
    def img(t):
        purge(gar); g(t); a.hide_render = t >= T0; b.hide_render = t < T0; k = sm(T0, 12.4, t); fl = math.exp(-5 * (t - T0)) if t >= T0 else 0
        L1.data.energy = 620 * k; L2.data.energy = 330 * k; L3.data.energy = 170 * k + 300 * fl; amb.data.energy = 170 - 80 * k; bpy.data.materials['susp'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = .5 + 3.2 * k
        q = sm(9.3, 10, t); s = 1 + .16 * rebond(t - T0, 16, 5) * (1 - sm(T0 + .3, T0 + .8, t)) if t > T0 else 1; rv.scale = (s,) * 3; rv.location = (.75, -.25 - .1 * q, .34 + .28 * q * (1 - sm(14, 15, t) * 0) + .04 * math.sin(t * 2)); rv.rotation_euler = (.07 * math.sin(t * 1.7) * q, .1 * math.sin(t * 2.1) * q, -.18)
        for i, (R, ba) in enumerate(FL): chaine(R, ba, t, 9.2 + .12 * i, i, .55)
        for i, R in enumerate(B):
            u = t - POP[i]; s = max(.001, rebond(u, 11, 5.5)) if u > 0 else .001; R.scale = (s * (1 + .0 * u), max(.001, s * (.55 + .45 * sm(0, .5, u))), s); w = t * 1.25 + i * .9; R.location = (X[i], .55, 3.35 + .1 * (i % 2) + .07 * math.sin(w) - .5 * (1 - min(1, s))); R.rotation_euler = (.05 * math.sin(w * .9), .06 * math.sin(w * .8 + 1) + (.05 if i % 2 else -.05), .16 * math.sin(w * .7 + i))
        if t > 13:   # confettis
            for c in range(6):
                V, F = [], []
                for i in range(c, 132, 6):
                    d = t - 13; vx, vz = (hashf(i) - .5) * 5.2, 3.2 + 3.8 * hashf(i + 50); fr = (1 - math.exp(-1.6 * d)) / 1.6; p = V3((-1 if i % 2 else 1) * 2.5 * (1 - .3 * hashf(i + 9)) * (1 - fr * .9) + vx * fr, -1.8 + 2.2 * hashf(i + 20), 1.2 + vz * fr * 1.6 - .62 * d * d * (.5 + .3 * hashf(i + 4)))
                    if p[2] < -2.1: continue
                    e = Euler((d * (3 + 4 * hashf(i + 1)) + i, d * 3 + i, i)).to_matrix(); n = len(V); V += [p + np.array(e @ Vector(v)) for v in ((-.06, -.035, 0), (.06, -.035, 0), (.06, .035, 0), (-.06, .035, 0))]; F.append((n, n + 1, n + 2, n + 3))
                if V: mesh('cft', V, F, CM[c], False)
        z = sm(11.0, 12.6, t); y = sm(12.6, 16, t); camera((.55 * (1 - z) + .25 * math.sin(t * .4) * z, -5.2 - 9.0 * z + .7 * y, 1.15 + .55 * z), (.45 * (1 - z), 0, .72 + 1.45 * z), 50, (0, -.4 + .9 * z, .5 + 2.6 * z), 2.0 + 4 * z, .03 * math.sin(t * .8))
    return img
# ================================================================ 4. les vœux : rubans calmes, le guide dessine un arc puis se pose (16 à 21 s)
def fin():
    img0 = ciel(FIN=True); return img0
ciel2 = lambda: ciel(JEU=2)
souhaits = lambda: ciel(JEU=3)
DUR = dict(ciel2=(3, 9), souhaits=(3, 10.5), table=(0, 3), ciel=(3, 9), chambre=(9, 16), fin=(16, 26.5))
if __name__ == '__main__':
    A, Bn = DUR[SC]; s = reset(720, 1280, 5); s.cycles.max_bounces = 3; s.view_settings.exposure = .75 if SC in ('ciel', 'fin', 'ciel2', 'souhaits') else .6; s.cycles.use_light_tree = False; s.cycles.denoising_quality = 'FAST'; s.render.use_persistent_data = True; img = globals()[SC](); d = f'{OUT}/{M}-{SC}'; os.makedirs(d, exist_ok=True); n = round((Bn - A) * FPS)
    L = [('x%05.2f' % float(x), float(x)) for x in ARG.split(',')] if ARG else [('%04d' % i, A + (i + .5) / FPS) for i in range(n)]
    if len(sys.argv) > 6: i, k = int(sys.argv[5]), int(sys.argv[6]); L = L[i::k]; s.render.threads_mode = 'FIXED'; s.render.threads = 1 if k > 3 else 2
    for nom, t in L:
        p = f'{d}/{nom}.jpg'
        if not ARG and os.path.exists(p): continue
        t0 = time.time(); img(t); s.render.filepath = p + '.tmp.jpg'; bpy.ops.render.render(write_still=True); os.replace(p + '.tmp.jpg', p); print('IMG', M, SC, nom, round(time.time() - t0, 1), flush=True)
