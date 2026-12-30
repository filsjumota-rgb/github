"""Scènes 3D de l'épisode 3. Usage : python scenes.py <sortie> <scene> [t1,t2 | '' i n] ; temps = secondes de la vidéo finale."""
import sys, time; sys.path.insert(0, sys.path[0]); from outils import *
OUT, SC = sys.argv[1:3]; ARG = sys.argv[3] if len(sys.argv) > 3 else ''; S = {}; FPS = 15; P_, D_ = (864, 1536), (1080, 960)
def scene(nom, a, b, taille):
    def deco(f): S[nom] = (a, b, FPS, *taille, 6, f); return f
    return deco
sm = lambda a, b, t: (lambda u: u * u * (3 - 2 * u))(min(1, max(0, (t - a) / (b - a))))
def cligne(t, *ts): return max([max(0, 1 - abs(t - x) / .09) for x in ts] + [0])
V3 = lambda *a: np.array(a, float)
# ---------------------------------------------------------------- matières et objets
REG, TA = {}, {}
def tache(n, c, r): TA[n][0].default_value = c; TA[n][1].default_value = r
def tissu(name, propre, sale='#5A4024', force=1.):
    """tissu sale devenant propre : regle(name, x) = front de nettoyage en x monde ; rond(name, centre, rayon)"""
    if name in bpy.data.materials: return bpy.data.materials[name]
    m = mat(name, propre, .85); nt = m.node_tree; N, L = nt.nodes, nt.links; p = N['Principled BSDF']; c = lin(propre)
    p.inputs['Sheen Weight'].default_value = .35
    tc = N.new('ShaderNodeTexCoord'); ge = N.new('ShaderNodeNewGeometry'); sx = N.new('ShaderNodeSeparateXYZ'); L.new(ge.outputs['Position'], sx.inputs[0])
    def noise(sc, det, ro=.6): n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = sc; n.inputs['Detail'].default_value = det; n.inputs['Roughness'].default_value = ro; L.new(ge.outputs['Position'], n.inputs['Vector']); return n.outputs[0]
    def ramp(v, a, b): r = N.new('ShaderNodeMapRange'); r.inputs[1].default_value = a; r.inputs[2].default_value = b; r.clamp = True; L.new(v, r.inputs[0]); return r.outputs[0]
    def math_(op, a, b): q = N.new('ShaderNodeMath'); q.operation = op; [L.new(v, q.inputs[i]) if not isinstance(v, (int, float)) else setattr(q.inputs[i], 'default_value', v) for i, v in enumerate((a, b))]; return q.outputs[0]
    def mix(f, a, b):
        q = N.new('ShaderNodeMix'); q.data_type = 'RGBA'; L.new(f, q.inputs[0]) if not isinstance(f, (int, float)) else setattr(q.inputs[0], 'default_value', f)
        for i, v in ((6, a), (7, b)): (L.new(v, q.inputs[i]) if not isinstance(v, tuple) else setattr(q.inputs[i], 'default_value', (*v, 1)))
        return q.outputs[2]
    s = lin(sale); gris = tuple(.42 * c[i] + .16 * s[i] + .02 for i in range(3)); fonce = tuple(.35 * v for v in s)
    a = mix(ramp(noise(1.9, 4), .47, .6), gris, s); a = mix(ramp(noise(4.3, 3), .6, .68), a, fonce)
    vx = N.new('ShaderNodeValue'); vx.outputs[0].default_value = -99; f = ramp(math_('SUBTRACT', sx.outputs[0], vx.outputs[0]), 0, .12)
    dv = N.new('ShaderNodeVectorMath'); dv.operation = 'DISTANCE'; L.new(ge.outputs['Position'], dv.inputs[0]); vr = N.new('ShaderNodeValue'); vr.outputs[0].default_value = 0
    f = math_('MULTIPLY', f, ramp(math_('SUBTRACT', dv.outputs['Value'], vr.outputs[0]), -.03, .02))
    f = math_('MULTIPLY', f, force); col = mix(f, c, a)
    d2 = N.new('ShaderNodeVectorMath'); d2.operation = 'DISTANCE'; d2.inputs[1].default_value = (0, 0, -50); L.new(ge.outputs['Position'], d2.inputs[0]); v2 = N.new('ShaderNodeValue'); v2.outputs[0].default_value = 0
    k = math_('SUBTRACT', math_('ADD', d2.outputs['Value'], math_('MULTIPLY', noise(6, 3), .22)), v2.outputs[0]); inv = N.new('ShaderNodeMapRange'); inv.inputs[1].default_value = .09; inv.inputs[2].default_value = .13; inv.inputs[3].default_value = 1; inv.inputs[4].default_value = 0; L.new(k, inv.inputs[0])
    L.new(mix(inv.outputs[0], col, (.05, .019, .007)), p.inputs['Base Color']); TA[name] = (d2.inputs[1], v2.outputs[0])
    n2 = N.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 70; L.new(tc.outputs['Object'], n2.inputs['Vector']); bu = N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = .35; bu.inputs['Distance'].default_value = .02; L.new(n2.outputs[0], bu.inputs['Height']); L.new(bu.outputs[0], p.inputs['Normal'])
    REG[name] = (vx.outputs[0], dv.inputs[1], vr.outputs[0]); return m
def regle(n, x): REG[n][0].default_value = x
def rond(n, c, r): REG[n][1].default_value = c; REG[n][2].default_value = r
def coussin(c, d, m, e=.32, rot=(0, 0, 0)):
    def f(V):
        q = np.sign(V) * np.abs(V) ** e; k = np.maximum(np.abs(V).max(1), 1e-6)[:, None]; w = V / k; r = np.linalg.norm(V / k, axis=1)[:, None]; return w * (1 - .34 * e * ((r - 1) / .732) ** 1.4) * (.93 + .07 * (1 - (r - 1) / .732))
    return sphere(c, tuple(x / 2 for x in d), m, rot, 48, 28, f)
def canape(n, m, loc=(0, 0, 0), rotz=0, sc=1, pop=1):
    R = vide('can', loc, (0, 0, rotz), (sc * (2 - pop), sc * (2 - pop), sc * pop)); L = n * .95; pied = mat('piedb', '#3B2314', .5)
    with dans(R):
        boite((0, .02, .3), (L + .3, 1.02, .3), m, .06); coussin((0, .5, .82), (L + .42, .34, 1.12), m)
        for i in range(n): x = (i - (n - 1) / 2) * .95; coussin((x, -.05, .56), (.99, 1.08, .36), m); coussin((x, .3, .98), (.96, .42, .78), m, rot=(-.2, 0, 0))
        for s in (-1, 1): coussin((s * (L / 2 + .16), .0, .52), (.36, 1.2, .82), m)
        for s in (-1, 1):
            for y in (-.42, .42): cyl((s * (L / 2 + .08), y, .08), .05, .18, pied, n=16, b=0)
    return R
JA, ENC, BL = '#FFC21F', '#1B1036', '#FFFFFF'
def machine(loc=(0, 0, 0), rotz=0, sc=1, sale=.2, roue=0):
    R = vide('mac', loc, (0, 0, rotz), sc); co, no, gr = mat('coque', '#FFB400', .35, coat=.6), mat('noirm', '#17181D', .5), mat('grism', '#C9CFD8', .3, .7); bleu, br, ve = mat('eau', '#2FA8FF', .15, coat=1, em=.25), mat('eaus', '#5B3A1C', .4), mat('cuve', '#DDEBF5', .1)
    if not ve.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value < 1: ve.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = .22
    with dans(R):
        coussin((0, 0, .5), (.95, .8, .62), co, .3); boite((0, -.02, .2), (.98, .84, .14), no, .05)
        boite((0, -.41, .5), (.55, .04, .26), no, .03); cyl((-.14, -.44, .5), .08, .03, mat('cad2', '#F5F5F5', .3), (math.pi / 2, 0, 0), .005, 24); boite((-.13, -.46, .52), (.012, .01, .07), mat('rou', '#E5201B', .4), 0, (0, .6, 0)); [cyl((.08 + .12 * i, -.44, .5), .04, .04, mat(k, v, .3, em=1.2), (math.pi / 2, 0, 0), .005, 20) for i, (k, v) in enumerate((('ledv', '#3BE07A'), ('ledr', '#FF4A3D')))]
        for x, m2, h in ((-.24, bleu, .62), (.24, br, max(.04, .62 * sale))): cyl((x, 0, 1.18), .22, .72, ve, b=.02, n=40); cyl((x, 0, .84 + h / 2), .2, h, m2, b=0, n=40); cyl((x, 0, 1.57), .235, .08, no, n=40); cyl((x, 0, 1.64), .08, .07, co, n=24)
        tube([(-.36, .3, .5), (-.36, .42, 1.2), (-.3, .46, 1.75), (0, .47, 1.82), (.3, .46, 1.75), (.36, .42, 1.2), (.36, .3, .5)], .035, gr, 50, 12)
        for s in (-1, 1): cyl((s * .52, .22, .2), .2, .1, no, (0, math.pi / 2, 0), .02, 32); cyl((s * .575, .22, .2), .09, .03, gr, (0, math.pi / 2, 0), .005, 20); sphere((s * .36, -.3, .07), .07, no, nu=16, nv=10)
    return R
def tuyau(a, b, creux=.5, m=None, r=.035):
    a, b = V3(*a), V3(*b); P = [a, a * .75 + b * .25 + V3(0, -.05, -creux * .7), (a + b) / 2 + V3(0, -.12, -creux), a * .25 + b * .75 + V3(0, -.05, -creux * .6), b]; tube(P, r, m or mat('tuy', '#3A4150', .45, coat=.3), 40, 12); return cr(P, 60)
def lance(main, bout, larg=.42):
    """manche + tête d'aspiration"""
    main, bout = V3(*main), V3(*bout); d = main - bout; d /= np.linalg.norm(d); gr = mat('inox', '#D5DAE2', .2, .85); tube([main + d * .22, main, bout + d * .1], .03, gr, 12, 14); tube([main + d * .25, main - d * .06], .044, mat('noirm', '#17181D', .5), 6, 14)
    o = boite(bout + V3(0, 0, .05), (larg, .13, .1), mat('coque', '#FFB400', .35, coat=.6), .03); tube([bout + V3(0, 0, .06), bout + d * .16], [.1, .035], mat('coque', '#FFB400', .35), 6, 16); return main + d * .25
def vers(p, loc, rotz=0, ech=1, corps=(0, 0)):
    M = Matrix.Translation(loc) @ Euler((0, 0, rotz)).to_matrix().to_4x4() @ Matrix.Scale(ech, 4) @ Matrix.Translation((0, 0, .95)) @ Euler((corps[0], corps[1], 0)).to_matrix().to_4x4(); return tuple(M.inverted() @ Vector(p))
def etoile(c, r, m, rot=0):
    V = [(0, -.03, 0), (0, .03, 0)]; n = 8
    for i in range(n): a = i * TAU / n + rot; q = r if i % 2 == 0 else r * .28; V.append((q * math.sin(a), 0, q * math.cos(a)))
    F = [(k, 2 + i, 2 + (i + 1) % n) for i in range(n) for k in (0, 1)]; o = mesh('et', V, F, m, False); o.location = c; return o
def piece(c, r=.24, rot=(0, 0, 0)):
    R = vide('pi', c, rot)
    with dans(R): x = (math.pi / 2, 0, 0); cyl((0, 0, 0), r, r * .28, mat('orp', '#FFB42A', .22, .85), x, r * .06, 40); cyl((0, 0, 0), r * .78, r * .32, mat('orp2', '#FFCF5A', .3, .75), x, 0, 40); texte('F', (0, -r * .17, 0), r * 1.1, mat('orf', '#A85E00', .4), ep=.012)
    return R
def liasse(c, rot=(0, 0, 0), sc=1, txt='3 000'):
    R = vide('li', c, rot, sc)
    with dans(R):
        boite((0, 0, 0), (.78, .42, .13), mat('bil', '#4FB477', .7), .015); boite((0, 0, .068), (.66, .32, .01), mat('bil2', '#CDEFD6', .7), 0); boite((0, 0, 0), (.2, .435, .145), mat('bande', '#FFF6DC', .7), .005); texte(txt, (0, -.222, 0), .13, mat('bilt', '#0F4A2A', .6), ep=.004)
    return R
def billet(c, rot, sc=1):
    R = vide('bi', c, rot, sc)
    with dans(R): plan((0, 0, 0), .5, .25, mat('bil', '#4FB477', .7), (0, 0, 0), .03); boite((0, 0, .012), (.4, .17, .004), mat('bil2', '#CDEFD6', .7), 0); cyl((0, 0, .016), .06, .006, mat('bil', '#4FB477', .7), b=0, n=20)
    return R
def flacon(c, col, rot=(0, 0, 0), sc=1, spray=True, txt=None):
    R = vide('fl', c, rot, sc)
    with dans(R):
        m = mat('fl' + col, col, .3, coat=.6); b = mat('bla', BL, .5); tube([(0, 0, .02), (0, 0, .25), (0, 0, .46), (0, 0, .56)], [.17, .175, .16, .06], m, 16, 28, rond=False); cyl((0, 0, .01), .165, .02, m, b=0, n=28); boite((0, -.165, .24), (.24, .03, .24), b, .01)
        if txt: texte(txt, (0, -.185, .24), .085 if len(txt) < 6 else .055, mat('enc', ENC, .5), ep=.004)
        if spray: boite((0, -.05, .66), (.09, .26, .1), mat('rou', '#E5201B', .4), .02); boite((0, -.1, .57), (.03, .03, .14), mat('rou', '#E5201B', .4), .01, (.4, 0, 0)); cyl((0, 0, .59), .05, .1, b, n=20)
        else: cyl((0, 0, .6), .065, .1, mat('rou', '#E5201B', .4), n=24)
    return R
def telephone(c, rot, sc=1, ecran='#BFE6FF', cadre=False):
    R = vide('tel', c, rot, sc); no = mat('telo', '#101116', .25, .4, coat=.6)
    with dans(R):
        if cadre: [boite((s * 1.04, 0, 0), (.14, .12, 4.1), no, .04) for s in (-1, 1)]; [boite((0, 0, s * 1.98), (2.2, .12, .2), no, .04) for s in (-1, 1)]; cyl((0, -.07, 1.98), .04, .02, mat('len', '#2A3D66', .1), (math.pi / 2, 0, 0), 0, 20)
        else: boite((0, 0, 0), (.3, .035, .6), no, .015); boite((0, -.02, 0), (.27, .004, .55), mat('ecr' + ecran, ecran, .2, em=.8), 0); cyl((-.08, .025, .22), .035, .02, mat('len', '#2A3D66', .1), (math.pi / 2, 0, 0), 0, 20)
    return R
def coeur(c, r, m, rot=(0, 0, 0)):
    a = np.linspace(0, TAU, 40, endpoint=False); X = 16 * np.sin(a) ** 3 / 16 * r; Z = (13 * np.cos(a) - 5 * np.cos(2 * a) - 2 * np.cos(3 * a) - np.cos(4 * a)) / 16 * r; n = 40
    V = [(0, -.3 * r, 0), (0, .3 * r, 0)] + [(x, 0, z) for x, z in zip(X, Z)]; V += [(.8 * x, -.24 * r, .8 * z) for x, z in zip(X, Z)] + [(.8 * x, .24 * r, .8 * z) for x, z in zip(X, Z)]
    F = []; [F.extend([(0, 2 + n + i, 2 + n + (i + 1) % n), (1, 2 + 2 * n + i, 2 + 2 * n + (i + 1) % n), (2 + i, 2 + (i + 1) % n, 2 + n + (i + 1) % n, 2 + n + i), (2 + i, 2 + (i + 1) % n, 2 + 2 * n + (i + 1) % n, 2 + 2 * n + i)]) for i in range(n)]
    o = mesh('co', V, F, m); o.location = c; o.rotation_euler = rot; return o
def salon(mur='#2A9D8F', sol='#B98455', deco=True, h=7, y=2.2):
    boite((0, y, h / 2), (16, .2, h), mat('mur' + mur, mur, .9, grain=.15, gscale=10), 0); boite((0, 0, -.05), (16, 12, .1), bois('sol' + sol, sol, '#8C5A33', 1.4), 0); boite((0, y - .12, .12), (16, .06, .24), mat('plin', '#F4EDE0', .7), .01)
    if deco:
        for x, z, w, h2, c in ((-1.35, 3.35, .95, 1.2, '#FFC21F'), (-.2, 3.65, .8, .62, '#E5532B'), (-.2, 2.88, .8, .62, '#F4EDE0')): boite((x, y - .13, z), (w, .06, h2), mat('cadb', '#3B2314', .5), .015); boite((x, y - .165, z), (w - .12, .01, h2 - .12), mat('to' + c, c, .8), 0); sphere((x, y - .17, z - .05), (w * .22, .015, w * .22), mat('to2' + c, ENC, .7), nu=24, nv=12)
def fumee(i):
    m = mat('gaz%d' % i, ('#9BE22B', '#6DB81A', '#C6F75A')[i], 1, em=.35)
    if 'lw' not in m.node_tree.nodes:
        N, L = m.node_tree.nodes, m.node_tree.links; w = N.new('ShaderNodeLayerWeight'); w.name = 'lw'; w.inputs[0].default_value = .35; q = N.new('ShaderNodeMapRange'); q.inputs[1].default_value = .05; q.inputs[2].default_value = .75; q.inputs[3].default_value = .5; q.inputs[4].default_value = 0; L.new(w.outputs['Facing'], q.inputs[0]); L.new(q.outputs[0], N['Principled BSDF'].inputs['Alpha'])
    return m
def fenetre(x, z, y=2.08, vent=0):
    boite((x, y, z), (1.5, .08, 1.9), mat('plin', '#F4EDE0', .7), .02); boite((x, y - .045, z), (1.3, .02, 1.7), mat('jour', '#CFEBFF', .5, em=1.6), 0); boite((x, y - .06, z), (.06, .03, 1.7), mat('plin', '#F4EDE0', .7), 0)
def plante(x, y, sc=1, t=0):
    R = vide('pl', (x, y, 0), sc=sc)
    with dans(R):
        tube([(0, 0, .02), (0, 0, .5)], [.22, .3], mat('pot', '#F4EDE0', .6), 6, 28, rond=False); cyl((0, 0, .46), .27, .04, mat('terre', '#3B2314', .9), b=0)
        for i in range(9): a = i * 2.4; k = .5 + .3 * hashf(i); w = .03 * math.sin(t * 2 + i); tube([(0, 0, .45), (.18 * math.cos(a), .18 * math.sin(a), 1 + k * .4), ((.5 + w) * math.cos(a), .5 * math.sin(a), 1.25 + k * .7)], [.02, .1, .012], mat('feu', '#3E9B4F', .6), 12, 10, [.02, .02, .008])
def hashf(i): return (math.sin(i * 127.1) * 43758.5453) % 1
def jour(f=1., cle=(-3.4, -5, 5.2)):
    monde((.8, .86, 1), .42 * f); lampe('AREA', cle, (0, 0, 1.2), 520 * f, (1, .88, .72), 2.4); lampe('AREA', (3.6, -3.4, 3.4), (0, 0, 1.2), 190 * f, (.6, .76, 1), 2.4); lampe('AREA', (1, 1.6, 6), (0, 0, 1), 200 * f, (1, .85, .7), 1.6)
HERO = dict(cheveux='casquette', barbe=1, peau='#5E3822')
def hero(**k): d = dict(HERO, haut=mat('polo', JA, .8), col=mat('colp', ENC, .8), bas=mat('jean', '#22304F', .8)); d.update(k); return perso(d)
def cliente(**k): d = dict(cheveux='tresses', peau='#7A4A30', haut=wax('wc', '#C2185B', '#FFC81F', '#F6E7C8'), bas=wax('wc', '#C2185B', '#FFC81F', '#F6E7C8')); d.update(k); return perso(d)
def etincelles(t, t0, pts, m=None):
    for i, p in enumerate(pts):
        u = (t - t0 - i * .07) / .7
        if 0 < u < 1: etoile(p, .2 * math.sin(math.pi * u) * (1 + .4 * hashf(i)), m or mat('eti', '#FFFFFF', .3, em=5), u * 1.2)
# ---------------------------------------------------------------- 1. le trésor derrière le canapé
@scene('tresor', .8, 2.8, P_)
def tresor():
    monde((.05, .04, .12), 1); salon('#3A2A6B', '#6B4A3A', False); m = tissu('T1', '#2BB3A3'); canape(2, m); lampe('SPOT', (-1.5, -4.5, 6), (0, 0, .7), 900, (1, .9, .75), .75); lampe('AREA', (3, -4, 3), (0, 0, 1), 120, (.5, .55, 1), 2); G = noms()
    def img(t):
        purge(G); u = t - .8; g = sm(.85, 1.5, t); lampe('POINT', (0, 1.25, 1.1), (0, 0, 0), 420 * g, (1, .72, .2)); lampe('AREA', (0, 1.4, .6), (0, 1.0, 4), 500 * g, (1, .7, .2), 1.4)
        rg = np.random.default_rng(5)
        for i in range(34):
            q = u - .12 - rg.random() * .75; vx, vy, vz = rg.normal() * .95, -.2 - .75 * rg.random(), 4.6 + 1.9 * rg.random(); r = rg.uniform(0, 6, 3)
            if q > 0:
                z = .9 + vz * q - 4.4 * q * q
                if z > .1: piece((vx * q + rg.normal() * .5, 1.1 + vy * q * .9, z), .19, tuple(r + q * V3(5, 3, 6)))
            else: rg.random()
        for i in range(3): a = t * (5 + i) + i * 2; sphere((.75 * math.cos(a) + .3 * (i - 1), -.6 + .3 * math.sin(a * 1.3), 1.55 + .2 * math.sin(a * 1.7)), .026, mat('noir', '#0B0807', .3), nu=10, nv=6)
        z = sm(.8, 2.8, t); camera((.7 - .7 * z, -9.2 + 1.7 * z, 2.0 - .2 * z), (0, 0, 1.75), 50, (0, -.3, 1), 2.4)
    return img
# ---------------------------------------------------------------- 2. avant, après, la cliente paie
@scene('avantapres', 7.3, 13.25, P_)
def avantapres():
    jour(); salon(); fenetre(2.05, 3.1); m = tissu('T2', '#F2B632'); canape(2, m); plante(-2.0, 1.4); G = noms()
    def img(t):
        purge(G); K = lambda *k: kf(t, *k); w = sm(9.15, 10.0, t); regle('T2', -1.6 + 3.3 * w if t > 9.1 else -99); x = -1.2 + 2.4 * w
        lh = (K((9.05, -.62), (10.0, -.2), (10.4, -.62)), .98, 0); act = sm(8.9, 9.1, t) * (1 - sm(10.0, 10.25, t)); joie = sm(12.5, 12.8, t)
        main = V3(lh[0] + .42 + .25 * w, .42, 1.55); bout = V3(x, -.25, .82)
        if act > .5: h = lance(main, bout); tuyau(tuple(h), (-2.2, .9, .9), .1)
        re = V3(.12 + .0, .3, 1.75)
        md = vers(main, lh) if act > .5 else K((10.3, (.62, -.25, .2)), (10.6, (.62, -.5, .72)), (12.45, (.62, -.5, .72)), (12.8, (.7, -.2, 1.3)))
        mg = K((8.4, (-.55, -.2, .35)), (12.45, (-.55, -.2, .35)), (12.8, (-.7, -.2, 1.3)))
        hero(loc=lh, jambes=False, mg=mg, md=md, tete=(.12 * act, .04 * math.sin(t * 3), K((7.3, .35), (8.9, .3), (9.3, .1), (10.3, .5), (12.4, .5), (12.8, 0))), yeux=(K((8.8, .5), (9.2, .2), (10.3, .6), (12.6, 0)), -.3 * act), sourire=K((8.9, -.1), (9.8, .9)), ouvre=.15 + .5 * joie, sourcils=(.4, .3), paup=.85 * cligne(t, 8.2, 10.4, 12))
        cx = (.72, 1.02, 0); deg = 1 - sm(9.5, 9.9, t); don = sm(10.0, 10.3, t) * (1 - sm(12.2, 12.6, t)); no = math.sin(t * 9) * .22 * deg * sm(8.4, 8.7, t)
        mgc = K((7.3, (-.5, -.35, .55)), (9.5, (-.45, -.4, .85)), (9.9, (-.35, -.42, 1.02)), (10.1, (-.62, -.5, .72)), (12.2, (-.62, -.5, .72)), (12.6, (-.5, -.35, 1.2))); mdc = K((8.4, (.55, -.2, .3)), (8.7, (.62, -.4, .95)), (9.5, (.62, -.4, .95)), (9.9, (.35, -.42, 1.02)), (10.3, (.5, -.2, .3)), (12.3, (.5, -.2, .3)), (12.6, (.55, -.3, 1.25)))
        cliente(loc=cx, jambes=False, mg=mgc, md=mdc, tete=(K((7.3, .2), (9.6, .1), (9.9, -.06)), .05 * math.sin(t * 2), -.2 * deg + no - .3 * don), yeux=(-.2 * deg - .5 * don, K((7.3, -.7), (9.6, -.5), (10, 0))), sourire=K((9.45, -.9), (9.9, 1)), ouvre=K((9.4, .1), (9.7, .9), (10.4, .35)), sourcils=(K((9.4, -.9), (9.7, 1.3), (10.4, .5)), K((9.4, .5), (9.7, .8))), paup=.35 * deg + .85 * cligne(t, 10.6, 11.9), vent=(.05 * math.sin(t * 2), 0))
        for i in range(9):
            u = (t - 10.15 - i * .24) / .55
            if 0 < u < 1: a, b = V3(.35, .45, 1.72), V3(-.05, .4, 1.72); p = a + (b - a) * u + V3(0, -.1, .75 * math.sin(math.pi * u)); billet(p, (.6 + 2 * u, .5 * math.sin(i), .3 + u * 3), .8)
        if t > 10.5: [billet((-.06 + .01 * k, .35, 1.74 + .025 * k), (.2, .1, .3 * hashf(k)), .7) for k in range(int(min(7, (t - 10.5) / .25)))]
        etincelles(t, 9.45, [(-1.1, -.75, 1.2), (-.4, -.75, .95), (.3, -.8, 1.3), (.9, -.75, .8), (-.8, -.8, .55), (1.2, -.7, 1.3), (.1, -.8, .6), (-.2, -.8, 1.35)]); etincelles(t, 11, [(.8, -.8, 1.3), (-1, -.8, .7)])
        if joie: 
            rg = np.random.default_rng(3); z = t - 12.55
            for i in range(26): piece((rg.uniform(-1.5, 1.5), rg.uniform(-.6, .9), rg.uniform(3.6, 6.2) - 3.2 * max(0, z) - 2 * max(0, z) ** 2), .13, tuple(rg.uniform(0, 6, 3) + t * 5))
        c = K((7.3, (.15, -5.6, 1.7)), (8.4, (0, -7.6, 2.0)), (9.2, (-.25, -7.6, 2.0)), (13.25, (.15, -6.9, 2.05))); v = K((7.3, (.05, 0, 1.25)), (8.4, (0, .3, 1.62)), (13.25, (0, .4, 1.72))); camera(c, v, 50, (0, .4, 1.5), 3)
    return img
# ---------------------------------------------------------------- 3. chez le client : canapé, fauteuil, tapis
@scene('chezclient', 16.35, 22.0, P_)
def chezclient():
    jour(1.05); salon('#E8794A', '#C79A6B'); fenetre(1.6, 3.2); a, b, c = tissu('Ta', '#3E7BFA'), tissu('Tb', '#FFC21F'), tissu('Tc', '#F3E6CF'); plante(2.35, 1.6); G = noms()
    def img(t):
        purge(G); K = lambda *k: kf(t, *k); pop = lambda t0: 1 + .1 * math.exp(-6 * (t - t0)) * math.sin(22 * (t - t0)) if t > t0 else 1
        regle('Ta', -2 + 5 * sm(19.45, 19.95, t) if t > 19.4 else -99); regle('Tb', -2 + 5 * sm(20.5, 20.95, t) if t > 20.45 else -99); regle('Tc', -3 + 6 * sm(21.2, 21.6, t) if t > 21.15 else -99)
        canape(2, a, (.75, 1.2, 0), 0, .92, pop(19.7)); canape(1, b, (1.35, -1.2, 0), -.75, .85, pop(20.75))
        boite((.05, -.75, .02), (2.9, 2.0, .05 * pop(21.4)), c, .02); [boite((s * 1.42 + .05, -.75, .025), (.1, 1.96, .055), mat('fra', '#C2185B', .9), 0) for s in (-1, 1)]
        x = K((16.35, -2.9), (18.4, -1.05)); mar = 1 - sm(18.2, 18.5, t); ph = (t - 16.35) * 8.5; ty = .05
        L = (x, ty, .035 * abs(math.sin(ph)) * mar); rz = K((18.2, .95), (18.6, .25)); pi = {s: (s * .19, -.36 * math.sin(ph + (s > 0) * math.pi) * mar, .14 * max(0, math.cos(ph + (s > 0) * math.pi)) * mar) for s in (-1, 1)}
        pt = t > 18.7; cible = K((19.3, (.0, .5, 1.6)), (19.5, (-.35, .35, 1.9)), (20.4, (-.35, .3, 1.8)), (20.6, (-.25, -.4, 1.45)), (21.1, (-.25, -.4, 1.45)), (21.3, (-.45, -.5, 1.0)))
        md = vers(cible, L, rz) if pt else (.62, -.35 + .1 * math.sin(ph) * mar, .15); mg = (-.5, .28, .1) if not pt else (-.52, -.15, .15)
        hero(loc=L, rotz=rz, pieds=pi, mg=mg, md=md, tete=(K((18.5, 0), (19.5, .05), (21.3, .2)), .04 * math.sin(ph), K((18.3, -.5), (18.8, .1), (21.3, .2))), sourire=.9, ouvre=.25 + .15 * math.sin(t * 15), sourcils=(.4, .3), paup=.85 * cligne(t, 17.4, 19.2, 20.9), md_doigts=[0] if pt else None)
        mx = x - 1.1 if t < 18.45 else -2.1 ; mx = K((16.35, -4.0), (18.4, -1.95)); machine((mx, .35, 0), .35, .78, .3); 
        if not pt: tuyau((mx + .3, .35, 1.2), tuple(V3(*L) + V3(-.25, .35, 1.05)), .12)
        if t > 19.4: etincelles(t, 19.55, [(.2, .4, 1.4), (1.2, .4, 1.1), (.7, .4, .8), (1.6, .4, 1.4)]); etincelles(t, 20.6, [(1, -1.9, 1.2), (1.7, -1.8, .9), (1.3, -1.9, .5)]); etincelles(t, 21.3, [(-.9, -1.6, .3), (0, -1.7, .35), (.6, -1.6, .25), (-.4, -1.2, .3)])
        cam = K((16.35, (-1.6, -7.4, 1.7)), (18.5, (-.5, -8.6, 2.3)), (22, (.0, -10.0, 3.0))); v = K((16.35, (-1.9, 0, 1.45)), (18.4, (-.55, 0, 1.4)), (22, (.0, 0, 1.45))); camera(cam, v, 50, (-.2, 0, 1.2), 4)
    return img
# ---------------------------------------------------------------- 4. l'étiquette : W, S, WS, X
@scene('etiquette', 26.8, 35.35, P_)
def etiquette():
    jour(.95); boite((0, 2.6, 3), (18, .2, 10), mat('fondE', '#241552', .9), 0); boite((0, 0, -.05), (18, 12, .1), mat('solE', '#1A0F3D', .3, coat=.5), 0); m = tissu('T4', '#2BB3A3', force=.55)
    coussin((.35, 1.5, 2.3), (5.2, 1.6, 4.9), m, .4); lampe('SPOT', (0, 2, 7), (0, 2.6, 3), 700, (.6, .35, 1), 1.3); G = noms()
    ETAT = [(26.8, '?', None), (27.78, 'W', 'eau'), (28.92, 'S', 'solvant'), (31.38, 'WS', 'deux'), (32.76, 'X', 'brosse')]
    def img(t):
        purge(G); K = lambda *k: kf(t, *k); k = max(i for i, e in enumerate(ETAT) if t >= e[0] or i == 0); t0, L, ic = ETAT[k]; u = t - t0; fl = (1 - min(1, u / .42)) if k else 0; an = math.pi * fl ** 2 * (1 if k % 2 else -1)
        E_ = vide('E', (.45, .05, 3.0), (.05 * math.sin(t * 1.6), 0, .08 * math.sin(t * 1.1) + an), 1 + (.12 * math.exp(-5 * u) * math.sin(16 * u) if k else 0)); bl, en = mat('etqb', '#FFFDF5', .75), mat('enc', ENC, .5)
        with dans(E_):
            boite((0, 0, 0), (1.95, .05, 2.35), bl, .04); boite((0, -.03, 1.02), (1.75, .01, .14), mat('ban' + str(k), [ENC, '#2FA8FF', '#E5201B', '#27C26A', '#FF9F1C'][k], .5), 0); texte(L, (0, -.05, .28), [1.25, 1.35, 1.35, 1.05, 1.35][k], en, ep=.03); [cyl((s * .7, 0, 1.24), .025, .3, mat('filb', '#F4F1EA', .9), b=0, n=10) for s in (-1, 1)]
            def goutte(x, s): tube([(x, -.12, -.95), (x, -.12, -.72), (x, -.12, -.42)], [.15 * s, .2 * s, .012], mat('eau', '#2FA8FF', .15, coat=1, em=.25), 16, 24)
            if ic == 'eau': goutte(-.45, .8); goutte(0, 1.1); goutte(.45, .8)
            if ic == 'solvant': goutte(-.45, 1); flacon((.42, -.2, -1.05), '#E5532B', sc=1.0); boite((-.45, -.36, -.72), (.8, .05, .09), mat('rou', '#E5201B', .4, em=.4), .02, (0, .8, 0))
            if ic == 'deux': goutte(-.45, 1); texte('+', (0, -.08, -.72), .5, en); flacon((.45, -.2, -1.05), '#E5532B', sc=1.0)
            if ic == 'brosse':
                q = .14 * math.sin(t * 13); boite((q, -.2, -.6), (.8, .22, .13), bois('b2', '#C98C50', '#9A5F2E'), .04); [boite((q - .33 + .083 * i, -.2 + .06 * j, -.75), (.03, .03, .2), mat('poil', '#FFF1C9', .9), 0) for i in range(9) for j in (-1, 0, 1)]
        lh = (-.95, -1.05, -.42); lou = sm(26.8, 27.0, t) * (1 - sm(27.7, 27.95, t)); non = sm(28.95, 29.15, t) * (1 - sm(29.6, 29.9, t)); oui = sm(31.4, 31.6, t) * (1 - sm(32.7, 32.9, t)); q = t * 2.2
        pl = V3(.1 + .25 * math.sin(t * 3), -.95, 2.15 + .1 * math.cos(t * 3)); md = K((27.7, vers(tuple(pl + V3(-.32, 0, -.42)), lh)), (27.95, (.62, -.4, 1.0)), (28.95, (.62, -.4, 1.0)), (29.15, (.45, -.5, 1.05)), (29.6, (.45, -.5, 1.05)), (29.9, (.62, -.4, 1.0)))
        if non > .5: md = (.45 + .1 * math.sin(t * 16), -.5, 1.05)
        if t < 27.8:
            R = vide('lo', tuple(pl)); gr = mat('inox', '#D5DAE2', .2, .85)
            with dans(R): tube([(.32 * math.sin(a), 0, .32 * math.cos(a)) for a in np.linspace(0, TAU, 25)], .035, mat('orp', '#FFB42A', .22, .85), 60, 10, rond=False); tube([(-.2, 0, -.25), (-.4, 0, -.54)], .04, mat('rou', '#E5201B', .4), 6, 12)
        hero(loc=lh, rotz=.25, jambes=True, mg=K((31.4, (-.5, -.15, .1)), (31.6, (-.6, -.35, 1.05)), (32.7, (-.6, -.35, 1.05)), (32.95, (-.5, -.15, .1))), md=md, md_doigts=None if t < 27.85 or oui > .5 else [0], tete=(-.12 + .06 * math.sin(t * 9) * oui, .05 * math.sin(q), .25 + .3 * non * math.sin(t * 13) - .25 * oui), yeux=(.6 - .5 * oui, .5 - .5 * oui), sourire=K((28.9, .4), (29.1, -.5), (31.3, -.2), (31.6, 1)), ouvre=.2 + .15 * math.sin(t * 14) + .3 * oui, sourcils=(K((26.8, 1), (27.9, .4), (29, -.6), (31.4, .8)), .4), paup=.85 * cligne(t, 27.9, 30.4, 32.8, 34.4))
        z = sm(26.8, 35.35, t); camera((-.5 + .7 * z, -9.0 + .8 * z - .9 * math.exp(-3 * (t - 26.8)) * -1, 2.2), (0, 0, 2.05), 50, (0, -.4, 2), 3.2)
    return img
# ---------------------------------------------------------------- 5. le test dans un coin caché
@scene('coin', 35.3, 38.85, D_)
def coin():
    jour(); salon('#6C4AB6', '#B98455'); fenetre(-1.9, 2.9); m = tissu('T5', '#FF8A5B', force=.75); canape(2, m, (0, 0, 0), math.pi); plante(2.3, 1.5); C = V3(.78, -.675, 1.0); G = noms()
    def img(t):
        purge(G); K = lambda *k: kf(t, *k); r = sm(36.6, 38.0, t); rond('T5', tuple(C), .24 * r); a = t * 11; f = sm(35.7, 36.2, t); p = C + V3(.1 * math.cos(a), -.05, .1 * math.sin(a)); L = (.42, .62, 0); cp = (.42, 0)
        d = V3(.75, -.35, 1.55); main = d + (p + V3(0, .03, .1) - d) * f; q = vers(tuple(main), L, 0, 1, cp)
        main = main + V3(.42, 0, .5) * sm(37.75, 38.05, t); q = vers(tuple(main), L, 0, 1, cp)
        coussin(tuple(main + V3(0, -.03, -.08)), (.32, .1, .26), mat('chif', '#FFFFFF', .9), .5, (0, .3 * math.sin(a), 0)); perso_ = hero(loc=L, jambes=False, corps=cp, md=q, md_coude=(.9, .2, .5), mg=vers((-.25, -.45, 1.38), L, 0, 1, cp), tete=(.02 - .1 * sm(38, 38.3, t), .06, K((35.3, -.1), (36.2, .25), (38, .2), (38.3, 0))), yeux=(.4, -.7 * (1 - sm(38, 38.2, t))), sourire=K((37.9, .1), (38.2, 1)), ouvre=.1 + .4 * sm(38, 38.3, t), sourcils=(-.2, .3), paup=.15 + .7 * cligne(t, 36.4, 38.05))
        if t > 37.7: etincelles(t, 37.75, [tuple(C + V3(.25, -.1, .2)), tuple(C + V3(-.2, -.1, -.15)), tuple(C + V3(.2, -.1, -.2))])
        camera(K((35.3, (-.4, -5.4, 1.9)), (38.85, (.75, -3.9, 1.6))), K((35.3, (.1, 0, 1.4)), (38.85, (.62, 0, 1.38))), 46, tuple(C), 3)
    return img
# ---------------------------------------------------------------- 6. l'injecteur-extracteur
@scene('machine', 40.7, 47.15, P_)
def machine_():
    monde((.05, .04, .14), 1); boite((0, 3, 4), (20, .2, 12), mat('fondM', '#2B1470', .9), 0); boite((0, 0, -.05), (20, 14, .1), mat('solM', '#1A0F3D', .25, coat=.5), 0); lampe('AREA', (-3.5, -5, 6), (0, 0, 1), 800, (1, .9, .78), 2.5); lampe('AREA', (4, -3, 3), (0, 0, 1), 380, (.5, .6, 1), 2.5); lampe('SPOT', (0, 2.2, .4), (0, 3, 4), 1500, (.6, .3, 1), 1.6)
    m = tissu('T6', '#2BB3A3'); cyl((0, -.1, .1), 2.35, .2, mat('soc', '#FFFFFF', .4, coat=.4), b=.05, n=96); boite((.35, -1.2, .24), (2.1, .95, .1), m, .04); G = noms()
    def img(t):
        purge(G); K = lambda *k: kf(t, *k); e = rebond(t - 40.72, 9, 6); asp = sm(45.4, 45.7, t); inj = sm(44.2, 44.4, t); x = K((44.2, 1.25), (45.45, 1.25), (46.9, -.45)); regle('T6', 99 if False else -99); 
        # la bande se nettoie de droite à gauche : on retourne la règle avec un rond qui suit la tête
        rond('T6', (x + 1.6, -1.2, .29), 1.55 if asp > .1 else 0)
        machine((-.72, .35, .2 + 4 * (1 - min(1.05, e))), .35 + .5 * (1 - sm(40.7, 43, t)), 1.25, .1 + .6 * sm(45.8, 47, t)); L = (.98, .55, .2); ap = sm(41.0, 41.4, t)
        main, bout = V3(.62 + .55 * (x - .4) * .4 + .2, -.25, 1.62), V3(x, -1.2, .3); h = lance(main, bout, .5); P = tuyau((-.5, .25, 1.6), tuple(h), .35)
        if inj:
            for i in range(9):
                u = ((t - 44.2) * .9 + i / 9) % 1; j = int(u * 59)
                if asp < .5: sphere(tuple(P[j]), .06, mat('eau', '#2FA8FF', .15, coat=1, em=.6), nu=14, nv=8)
                else: sphere(tuple(P[59 - j]), .06, mat('eaus2', '#8A5A2B', .4, em=.15), nu=14, nv=8)
            if asp < .5:
                for i in range(26): u = ((t * 2.6) + hashf(i)) % 1; a = (hashf(i + 50) - .5) * 1.1; sphere((x + a * u * .5, -1.3 - .35 * u, .42 - .16 * u + .1 * math.sin(math.pi * u)), .022, mat('eau', '#2FA8FF', .15, coat=1, em=.6), nu=8, nv=6)
            else:
                for i in range(20): u = ((t * 2.2) + hashf(i)) % 1; a = (hashf(i + 50) - .5); sphere((x - .55 * (1 - u) + .2 * a * (1 - u), -1.2 + .5 * a * (1 - u), .32 + .1 * math.sin(math.pi * u)), .024, mat('eaus2', '#8A5A2B', .4, em=.15), nu=8, nv=6)
        hero(loc=L, rotz=-.15, md=vers(tuple(main), L, -.15), mg=K((40.9, (-.5, -.2, .1)), (41.3, (-.72, -.35, .85)), (43.9, (-.72, -.35, .85)), (44.3, (-.5, -.2, .1))), tete=(K((43.9, -.02), (44.4, .28)), .05 * math.sin(t * 2), K((40.7, -.45), (42, -.1), (43.9, -.1), (44.4, .15))), yeux=(-.2, K((43.9, 0), (44.4, -.5))), sourire=.8, ouvre=.2 + .18 * math.sin(t * 15) * (t < 44), sourcils=(.5, .3), paup=.85 * cligne(t, 42.2, 44.1, 46))
        c = K((40.7, (-1.0, -8.0, 2.0)), (43.8, (.2, -8.4, 2.2)), (44.5, (.5, -7.2, 2.3)), (47.15, (.2, -7.4, 2.4))); camera(c, K((40.7, (0, 0, 1.75)), (43.8, (0, 0, 1.65)), (44.6, (.1, 0, 1.35))), 50, (0, -.5, 1.2), 4)
    return img
# ---------------------------------------------------------------- 7. trois façons de commencer
@scene('options', 50.8, 56.15, D_)
def options():
    jour(1.05); boite((0, 3, 3), (30, .2, 9), mat('fondO', '#1F8A78', .9), 0); boite((0, 0, -.05), (30, 12, .1), mat('solO', '#176B5D', .5), 0)
    X = (-3.4, 0, 3.4); T0 = (51.45, 52.2, 53.4); [cyl((x, 0, .15), 1.3, .3, mat('so%d' % i, ('#FFC21F', '#FFFFFF', '#FF8A5B')[i], .5), b=.06, n=72) for i, x in enumerate(X)]; G = noms()
    def img(t):
        purge(G); K = lambda *k: kf(t, *k); e = [min(1.12, rebond(t - q, 10, 6)) if t > q else 0 for q in T0]
        if e[0] > .01:
            machine((X[0], .25, .3), .3, 1.02 * e[0]); A = vide('A', (X[0] + .1, -.75, .3), (0, 0, 0), e[0])
            with dans(A): boite((.55, 0, .62), (.05, .05, 1.2), mat('piedb', '#3B2314', .5), .01); B = boite((.55, -.03, 1.15), (1.15, .06, .5), mat('rou', '#E5201B', .4), .04); texte('À LOUER', (.55, -.07, 1.15), .25, mat('bla', BL, .5), ep=.012)
        if e[1] > .01: machine((X[1], .1, .3), .3 + .2 * math.sin(t * 2), .56 * e[1])
        if e[2] > .01:
            L1, L2 = (X[2] - .48, .35, .3), (X[2] + .52, .35, .3); hi = sm(54.7, 54.95, t); s = .8 * e[2]; q = V3(X[2] + .02, -.12, 1.72 + .05 * math.sin(t * 18) * (t < 55.2))
            hero(loc=L1, rotz=.25, ech=s, md=vers(tuple(q), L1, .25, s) if hi > .2 else (.55, -.2, .3), mg=(-.52, -.15, .1), tete=(0, 0, .35), yeux=(.6, 0), sourire=1, ouvre=.4, paup=.85 * cligne(t, 54.4))
            hero(loc=L2, rotz=-.25, ech=s, haut=mat('polo2', '#2E7BFF', .8), cheveux='court', barbe=0, peau='#7A4A30', mg=vers(tuple(q), L2, -.25, s) if hi > .2 else (-.55, -.2, .3), md=(.55, -.25, .15), tete=(0, 0, -.35), yeux=(-.6, 0), sourire=1, ouvre=.3 + .2 * math.sin(t * 14), paup=.85 * cligne(t, 55.1)); machine((X[2] + 1.0, -.75, 0), -.5, .62 * e[2])
            etincelles(t, 54.95, [tuple(q + V3(0, -.1, .15)), tuple(q + V3(.25, -.1, .25)), tuple(q + V3(-.25, -.1, .2))], mat('etj', '#FFD84D', .3, em=4))
        x = K((50.8, -3.4), (52.0, -3.2), (52.45, 0), (53.25, .2), (53.75, 3.35), (56.15, 3.45)); camera((x - .2, K((50.8, -6.3), (56.15, -5.6)), 1.9), (x, 0, 1.25), 48, (x, -.2, 1), 3)
    return img
# ---------------------------------------------------------------- 8. le calcul
@scene('places', 59.0, 62.6, D_)
def places():
    jour(); salon('#E8794A', '#C79A6B', h=8, y=3.0); m = tissu('T8', '#3E7BFA'); regle('T8', 99); C = [(3, (0, 1.4), 0), (2, (-2.35, -.35), 1.15), (1, (2.15, .35), -1.0), (1, (2.55, -1.15), -1.2)]; S_ = []
    for n, (x, y), r in C: canape(n, m, (x, y, 0), r, .88); S_ += [(x + .88 * ((i - (n - 1) / 2) * .95 * math.cos(r)) + .1 * math.sin(r), y + .88 * ((i - (n - 1) / 2) * .95 * math.sin(r)) - .1 * math.cos(r)) for i in range(n)]
    boite((0, -.5, .03), (2.3, 1.7, .05), mat('tapp', '#F3E6CF', .9), .02); S_ = [S_[1]] + [S_[0], S_[2]] + S_[3:]; G = noms()
    def img(t):
        purge(G); K = lambda *k: kf(t, *k)
        for i, (x, y) in enumerate(S_):
            t0 = 59.15 if i == 0 else 60.55 + i * .17
            if t > t0:
                u = min(1, (t - t0) / .3); b = abs(math.sin((t - t0 - .3) * 11)) * .28 * math.exp(-5 * (t - t0 - .3)) if u >= 1 else 0; piece((x, y - .05, .98 + 3.4 * (1 - u * u) + b), .3, (0, 0, t * 3 + i))
        c = K((59, (0, -5.0, 2.2)), (60.3, (0, -4.7, 2.1)), (60.9, (0, -8.2, 4.4)), (62.6, (.2, -7.9, 4.5))); camera(c, K((59, (0, 1.2, 1.1)), (60.3, (0, 1.2, 1.1)), (60.9, (0, .2, .75))), 48, (0, .5, 1), 4)
    return img
@scene('calcul', 62.6, 70.05, D_)
def calcul():
    jour(); salon('#2A9D8F', '#B98455', False); boite((0, -.55, .5), (5.4, .95, 1.0), mat('tab', '#F4EDE0', .6), .05); boite((0, -.55, 1.03), (5.7, 1.15, .08), bois('b2', '#C98C50', '#9A5F2E'), .03); G = noms(); bt, ct = 63.7, 65.9
    def img(t):
        purge(G); K = lambda *k: kf(t, *k); e1, e2 = min(1.1, rebond(t - bt, 10, 6)) if t > bt else 0, min(1.1, rebond(t - ct, 10, 6)) if t > ct else 0; v = 21 if t < 64.75 else 18 if t < 66.95 else 15; tv = {21: 62.6, 18: 64.75, 15: 66.95}[v]; pu = 1 + .22 * math.exp(-6 * (t - tv)) * math.cos(18 * (t - tv)); fin = sm(67.0, 67.4, t)
        texte(f'{v} 000 F', (0, .9, 3.02), .92 * pu, mat('orn', '#FFC21F', .3, .3, em=.35) if v == 15 else mat('bla2', BL, .4, em=.25), ep=.09)
        if e1 > .01: flacon((-2.05, -.6, 1.07), '#E5532B', (0, 0, .2), 1.35 * e1)
        if e2 > .01:
            R = vide('van', (2.0, -.6, 1.07), (0, 0, -.35), .82 * e2)
            with dans(R):
                bl, no, bv = mat('van', '#2E7BFF', .3, coat=.8), mat('noirm', '#17181D', .5), mat('vitv', '#BFE6FF', .1, coat=1); coussin((.12, 0, .52), (1.35, .72, .78), bl, .25); coussin((-.55, 0, .36), (.62, .7, .46), bl, .3); boite((-.35, -.335, .62), (.34, .05, .26), bv, .02); boite((.2, -.365, .5), (.62, .02, .1), mat('orv', '#FFC21F', .4), 0); [(cyl((x, y, .15), .15, .12, no, (math.pi / 2, 0, 0), .02, 28), cyl((x, y * 1.2, .15), .07, .04, mat('grism', '#C9CFD8', .3, .7), (math.pi / 2, 0, 0), 0, 18)) for x in (-.5, .45) for y in (-.33, .33)]
        for i in range(7):
            row = [(-.45, 0), (.45, 0), (-.45, 1), (.45, 1), (0, 2), (-.45, 3), (.45, 3)][i]; p = V3(row[0], -.62, 1.14 + row[1] * .145); dep = {6: (64.05, (-1.45, -.95, 1.15)), 5: (66.25, (1.05, -.95, 1.15))}.get(i); rz, sc_ = .06 * math.sin(i * 5), 1
            if i in (5, 6): p = V3(row[0] * .98, -.62, 1.14 + 2 * .145 + .145)
            u0 = min(1, max(0, (t - 62.62 - i * .07) / .25)); p[2] += 2.6 * (1 - u0 ** 2)
            if dep and t > dep[0]: u = sm(dep[0], dep[0] + .6, t); p = p + (V3(*dep[1]) - p) * u + V3(0, -.2, .8 * math.sin(math.pi * u))
            if u0 > 0: liasse(tuple(p), (0, 0, rz), .95)
        for s, t0, x in ((1, 64.6, -1.45), (1, 66.8, 1.05)):
            if t > t0: texte('- 3 000', (x + (.2 if x < 0 else -.1), -1.15, 1.5), .3 * min(1.1, rebond(t - t0, 11, 6)), mat('rou2', '#E5201B', .4, em=.3), ep=.03)
        L = (0, .45, .12 + .07 * abs(math.sin((t - 67) * 8)) * fin * math.exp(-1.2 * max(0, t - 67)))
        mg = K((62.6, (-.45, -.5, .45)), (63.7, (-.45, -.5, .45)), (64.1, (-.75, -.5, .4)), (65.2, (-.5, -.45, .4)), (67.0, (-.5, -.45, .4)), (67.3, (-.72, -.2, 1.25)), (68.7, (-.72, -.2, 1.25)), (69.1, (-.5, -.5, .35))); md = K((62.6, (.45, -.5, .45)), (65.9, (.45, -.5, .45)), (66.3, (.75, -.5, .4)), (67.0, (.5, -.45, .4)), (67.3, (.72, -.2, 1.25)), (68.7, (.72, -.2, 1.25)), (69.1, (.45, -.5, 1.05)))
        hero(loc=L, jambes=False, ech=.92, mg=mg, md=md, md_doigts=[0] if t > 68.9 else None, tete=(.05, .05 * math.sin(t * 3), K((63.6, 0), (64.1, -.4), (65.6, -.3), (66.2, .4), (66.9, .3), (67.2, 0))), yeux=(K((63.6, 0), (64, -.5), (65.8, -.3), (66.2, .5), (67.1, 0)), -.1), sourire=K((62.6, .9), (63.9, .1), (66.9, 0), (67.2, 1)), ouvre=.15 + .12 * math.sin(t * 15) + .5 * fin * (t < 68.7), sourcils=(.5, .3), paup=.85 * cligne(t, 63.4, 65.4, 68.8))
        if fin:
            rg = np.random.default_rng(4); z = t - 67.0; cs = [mat('ja', '#FFB800', .5), mat('rou', '#E5201B', .4), mat('bla', BL, .5), mat('ble', '#2E7BFF', .4)]
            for i in range(46): d = rg.normal(size=3); d /= np.linalg.norm(d); k = 3.6 * rg.uniform(.4, 1) * (1 - math.exp(-3 * z)); p = (d[0] * k, .3 + d[1] * .5, 3 + abs(d[2]) * k * .4 - 1.1 * z * z); r = tuple(rg.uniform(0, 6, 3) + z * 5); (p[2] > .2) and boite(p, (.1, .012, .15), cs[i % 4], 0, r)
        z = sm(62.6, 70, t); camera((-.4 + .8 * z, -7.3 + .5 * z, 2.5), (0, 0, 2.02), 47, (0, -.5, 1.7), 4)
    return img
# ---------------------------------------------------------------- 9. filmer avant et après
@scene('filme', 72.75, 80.45, P_)
def filme():
    jour(); salon('#6C4AB6', '#B98455'); fenetre(1.95, 3.1); m = tissu('T9', '#FFC21F'); canape(2, m); plante(-2.05, 1.4); G = noms()
    def img(t):
        purge(G); K = lambda *k: kf(t, *k); w = sm(75.85, 76.55, t); regle('T9', -1.7 + 3.4 * w if t > 75.8 else -99); pr = sm(74.6, 75.2, t); sort = sm(76.75, 77.2, t)
        # téléphone : cadre à travers lequel on voit la scène
        q = K((72.75, (0, -3.1, 1.55)), (76.7, (0, -3.1, 1.62)), (77.3, (0, -3.1, 1.62))); telephone(q, (0, .012 * math.sin(t * 2), 0), .62, cadre=True); no = mat('noirm', '#17181D', .5); boite((q[0], q[1] + .03, q[2] - 1.33), (.3, .16, .12), no, .03); [tube([(q[0], q[1] + .05, q[2] - 1.36), (q[0] + x, q[1] + y, -.05)], .03, no, 6, 10) for x, y in ((-.5, -.2), (.5, -.2), (0, .6))]
        sphere((.5, -3.2, 2.66), .05, mat('ledrec', '#FF2A1F', .3, em=4 if (t * 2) % 1 < .55 else .3), nu=14, nv=8)
        jo = sm(76.2, 76.5, t); ok = sm(73.6, 73.9, t)
        hero(loc=(-.6, 1.0, 0), jambes=False, mg=(-.5, -.2, .3), md=K((73.5, (.5, -.35, .45)), (73.9, (.62, -.45, .72)), (76.1, (.5, -.3, .5)), (76.5, (.7, -.2, 1.25))), tete=(0, .04 * math.sin(t * 3), K((73.4, .5), (74.6, .4), (75, 0))), yeux=(K((73.4, .6), (75, 0)), 0), sourire=.8, ouvre=.2 + .12 * math.sin(t * 14) + .3 * jo, sourcils=(.4, .3), paup=.85 * cligne(t, 73.3, 75.5, 78))
        cliente(loc=(.68, 1.02, 0), jambes=False, mg=K((73.5, (-.5, -.2, .3)), (76.1, (-.5, -.2, .3)), (76.4, (-.35, -.42, 1.0))), md=K((73.5, (.5, -.2, .3)), (73.8, (.6, -.42, .95)), (76.1, (.6, -.42, .95)), (76.4, (.35, -.42, 1.0))), md_doigts=[] if t < 76.1 else None, tete=(.1 * math.sin(t * 9) * ok * (t < 74.8), .04 * math.sin(t * 2), K((73.4, -.4), (75, 0))), sourire=.9, ouvre=.15 + .6 * jo, sourcils=(.5, .4), paup=.85 * cligne(t, 74.2, 76.7), vent=(.05 * math.sin(t * 2), 0))
        etincelles(t, 76.1, [(-1, -.75, 1.2), (-.3, -.75, .95), (.4, -.8, 1.3), (1, -.75, .8)])
        if sort:
            rg = np.random.default_rng(8); cs = [mat('cro', '#FF2D55', .35, coat=.6, em=.15), mat('crj', '#FFC21F', .35, coat=.6), mat('crb', '#2E7BFF', .35, coat=.6)]
            for i in range(26):
                a = 76.9 + 3.2 * i / 26; v = t - a; x, k, c_ = rg.uniform(.6, 1.15) * (-1) ** i, rg.uniform(.09, .19), int(rg.integers(3))
                if v > 0: coeur((x + .12 * math.sin(v * 3 + i), -3.5 + rg.uniform(-.2, .2), .6 + 1.15 * v), k * min(1, v * 5), cs[c_], (0, .3 * math.sin(v * 3 + i), .5 * math.sin(v * 2)))
        c = K((72.75, (.9, -9.3, 2.0)), (74.6, (.5, -8.8, 1.9)), (75.2, (0, -7.2, 1.65)), (76.8, (0, -7.0, 1.65)), (80.45, (-.25, -7.7, 1.75))); camera(c, (0, 0, K((72.75, 1.55), (75.2, 1.6), (80.45, 1.65))), 50, (0, .2, 1.4), 6)
    return img
# ---------------------------------------------------------------- 10. hôtels, salons de coiffure, salles d'attente
@scene('lieux', 81.1, 86.3, P_)
def lieux():
    monde((.6, .75, 1), .6); boite((0, 6, 4), (40, .2, 24), mat('cielL', '#4FB3E8', .95, em=.35), 0); lampe('AREA', (-4, -8, 9), (0, 0, 3.5), 1500, (1, .9, .76), 4); lampe('AREA', (5, -6, 3), (0, 0, 3), 500, (.7, .8, 1), 3); H = 2.75; W2 = 4.3
    be = mat('betonL', '#F4EDE0', .8); [boite((0, .5, k * H), (W2 + .3, 3.2, .16), be, .02) for k in range(4)]; [boite((s * (W2 / 2 + .08), .5, 1.5 * H), (.16, 3.2, 3 * H), be, .02) for s in (-1, 1)]
    murs = ['#2A9D8F', '#C2185B', '#3A2A6B']; [boite((0, 1.95, (k + .5) * H), (W2, .1, H), mat('mL%d' % k, murs[k], .85), 0) for k in range(3)]; [lampe('AREA', (0, -.3, (k + 1) * H - .15), (0, .3, k * H), 65, (1, .88, .7), 1.6) for k in range(3)]
    boite((0, .5, 3 * H + .35), (W2 + .5, 3.3, .55), mat('toitL', '#E5532B', .7), .05); boite((0, 0, -.2), (30, 20, .2), mat('trotL', '#8D93A1', .9), 0)
    # rez-de-chaussée : salle d'attente ; étage 1 : salon de coiffure ; étage 2 : hôtel
    c1 = mat('chaise', '#FFC21F', .5, coat=.3); 
    for i in range(5):
        x = -1.6 + .8 * i; coussin((x, .9, .62), (.7, .62, .16), c1, .3); coussin((x, 1.25, 1.05), (.7, .14, .72), c1, .3); [cyl((x + s * .25, .9, .33), .03, .5, mat('grism', '#C9CFD8', .3, .7), b=0, n=10) for s in (-1, 1)]
    boite((1.55, 1.88, 1.95), (.5, .04, .5), be, .02); [boite((1.55, 1.85, 1.95), d, mat('rou', '#E5201B', .4), 0) for d in ((.36, .03, .1), (.1, .03, .36))]
    for i in range(3):
        x = -1.35 + 1.35 * i; z = H + .08; no = mat('noirm', '#17181D', .5); cyl((x, .5, z + .06), .3, .1, mat('grism', '#C9CFD8', .3, .7), n=32); cyl((x, .5, z + .28), .07, .4, mat('grism', '#C9CFD8', .3, .7), b=0, n=16); coussin((x, .5, z + .58), (.74, .7, .22), no, .3); coussin((x, .85, z + 1.0), (.7, .2, .8), no, .3); boite((x, 1.86, z + 1.6), (.9, .06, 1.35), mat('orL', '#FFB42A', .3, .7), .03); boite((x, 1.82, z + 1.6), (.78, .02, 1.22), mat('mir', '#DDF1FF', .08, .6), 0)
    mh = tissu('TL', '#E5532B'); regle('TL', 99); canape(2, mh, (-.95, 1.15, 2 * H + .08), 0, .82); canape(1, mh, (1.4, 1.1, 2 * H + .08), -.3, .82); texte('HÔTEL', (-.75, 1.82, 2 * H + 2.0), .52, mat('orT2', '#FFC21F', .3, .4, em=.6), ep=.04); G = noms()
    def img(t):
        purge(G); K = lambda *k: kf(t, *k); ro = wax('wr', '#0F6B5C', '#FFC81F', '#F6E7C8')
        perso(dict(loc=(.95, .35, 2 * H + .08), rotz=-.2, ech=.78, haut=mat('cost', '#1C2747', .7), bas=mat('cost', '#1C2747', .7), col=mat('bla', BL, .5), peau='#6B3F28', md=(.62, -.35, .75 + .1 * math.sin(t * 5)), mg=(-.5, -.15, .1), sourire=.9, ouvre=.25, paup=.85 * cligne(t, 83.6)))
        cliente(loc=(-.7, .75, H + .08), rotz=.3, ech=.76, haut=ro, bas=ro, mg=(-.5, -.2, .2), md=K((84, (.5, -.3, .5)), (84.4, (.6, -.35, 1.1))), sourire=1, ouvre=.4, paup=.85 * cligne(t, 84.7), vent=(.04 * math.sin(t * 2), 0))
        for i, (x, pe, co, ch) in enumerate(((-1.6, '#7A4A30', '#E5532B', 'afro'), (0, '#5E3822', '#2E7BFF', 'court'), (.8, '#6B3F28', '#27C26A', 'court'))): perso(dict(loc=(x, .78, -.08), ech=.76, jambes=False, peau=pe, haut=mat('hL' + co, co, .8), cheveux=ch, mg=(-.3, -.42, .12), md=(.3, -.42, .12), tete=(.05, .06 * math.sin(t * 2 + i), .3 * math.sin(t * 1.3 + i * 2)), sourire=.3, paup=.2 + .6 * cligne(t, 85.5 + i * .2))); [tube([(x + s * .13, .7, .74), (x + s * .15, .28, .7), (x + s * .15, .24, .2)], .1, mat('jean', '#22304F', .8), 14, 12) for s in (-1, 1)]; [sphere((x + s * .15, .14, .1), (.1, .19, .08), mat('chaussure', '#F2F2F2', .5), nu=20, nv=12) for s in (-1, 1)]
        z = K((81.1, 4.1), (82.9, 4.1), (83.3, 2.5 * H), (83.95, 2.5 * H), (84.2, 1.5 * H), (85.0, 1.5 * H), (85.3, .5 * H + .1), (86.3, .5 * H + .15)); d = K((81.1, -17.5), (82.9, -16), (83.3, -9.6), (86.3, -9.2)); x = K((81.1, 2.2), (82.9, .9), (83.3, 0)); camera((x, d, z + .15), (0, .4, z), 50)
    return img
# ---------------------------------------------------------------- 11. les six étapes
@scene('etapes', 86.3, 97.15, D_)
def etapes():
    jour(); salon('#2A9D8F', '#C79A6B', y=2.4); fenetre(2.1, 2.6, 2.28); m = tissu('T11', '#FF8A5B'); canape(2, m); plante(-2.5, 1.5); mt = mat('tach', '#3A1D0C', .6); G = noms()
    def img(t):
        purge(G); K = lambda *k: kf(t, *k); P = [86.3, 88.55, 89.9, 91.3, 92.5, 93.3, 94.05]; k = max(i for i, a in enumerate(P) if t >= a or i == 0); u = t - P[k]; L = (K((86.3, -.1), (93.9, -.1), (94.3, -.72)), .98, 0); a = t * 9; cp = (.16 * (0 < k < 6), 0)
        w = sm(93.35, 94.0, t); regle('T11', -1.6 + 3.2 * w if t > 93.3 else -99); m1 = (-.5, -.25, .35); md = (.5, -.3, .4); mg = m1; tet = (.18, 0, .1); ye = (0, -.6); sou, ouv = .5, .1; tache = 1 - sm(91.9, 92.5, t)
        tache_ = tache; globals()['tache']('T11', (.45, -.45, .72), .27 * tache_)
        if k == 0:
            p = V3(.2, .12, 1.85); telephone(tuple(p), (.15, 0, math.pi), .8); md, mg = vers(tuple(p + V3(.2, .06, -.12)), L), vers(tuple(p + V3(-.2, .06, -.12)), L); tet, ye = (.1, 0, 0), (.1, -.3)
            for f in (86.75, 87.45, 88.1):
                if 0 <= t - f < .16: lampe('POINT', (.2, -.3, 1.95), (0, -1, .6), 420 * (1 - (t - f) / .16), (.9, .95, 1)); etoile((.13, .02, 2.03), .5 * (1 - (t - f) / .2), mat('eti', BL, .3, em=5), .4)
        elif k == 1:
            b = V3(.75 * math.sin(u * 6), -.3, .78); p = V3(.35 + .25 * math.sin(u * 6), .3, 1.6); md = vers(tuple(p), L, 0, 1, cp); h = lance(p, b, .5); tuyau(tuple(h), (1.7, 1.2, 1.2), .1); [sphere(tuple(b + V3((hashf(i) - .5) * .9 * (1 - q), -.25 * (1 - q), .02)), .02, mt, nu=8, nv=6) for i in range(14) for q in [((t * 3 + hashf(i + 9)) % 1)]]; ye = (.4 * math.sin(u * 6), -.7)
        elif k == 2:
            c = V3(-1.18, -.35, .98); q = c + V3(.08 * math.cos(a), 0, .06 * math.sin(a)); p = V3(-.55, .3, 1.25); rond('T11', tuple(c), .26 * sm(90.2, 91.1, t)); coussin(tuple(q + V3(0, -.03, 0)), (.34, .22, .1), mat('chif', BL, .9), .5); p = q + V3(.08, .12, .12); L = (-.62, .92, 0); cp = (.42, -.12); mg = vers(tuple(p), L, 0, 1, cp); md = vers((.0, .3, 1.42), L, 0, 1, cp); tet, ye = (.05, 0, -.3), (-.5, -.6)
        elif k == 3:
            p = V3(.36, .1, 1.45); flacon(tuple(p - V3(0, 0, .5)), '#2FA8FF', (.35, 0, 0), .95); md = vers(tuple(p + V3(.08, .18, -.05)), L, 0, 1, cp); [sphere(tuple(p + V3((hashf(i) - .5) * .4 * q, -.35 - .25 * q, .1 - .75 * q)), .018 + .012 * q, mat('eau', '#2FA8FF', .15, coat=1, em=.4), nu=8, nv=6) for i in range(24) for q in [(t * 2.4 + hashf(i)) % 1] if (t * 3) % 1 < .75]; tet, ye = (.2, 0, .2), (.4, -.7)
        elif k in (4, 5):
            x = .8 * math.sin(u * 9) if k == 4 else -1.35 + 2.7 * w; b = V3(x, -.3, .8); p = V3(.2 + .35 * x, .3, 1.6); md = vers(tuple(p), L, 0, 1, cp); h = lance(p, b, .52); tuyau(tuple(h), (1.7, 1.2, 1.2), .1); ye = (.4 * x, -.7)
            if k == 4: [sphere((-.85 + 1.7 * hashf(i), -.5 + .5 * hashf(i + 30), .78), .05 + .07 * hashf(i + 60), mat('mou', '#FFFFFF', .5, coat=.5), nu=14, nv=8) for i in range(int(44 * min(1, u / .45)))]
            else: [sphere((x_, -.5 + .5 * hashf(i + 30), .78), .05 + .07 * hashf(i + 60), mat('mou', '#FFFFFF', .5, coat=.5), nu=14, nv=8) for i in range(44) for x_ in [-.85 + 1.7 * hashf(i)] if x_ > x + .05]
        else:
            ge = .12 * math.sin(t * 6); md = K((94.05, (.5, -.3, .4)), (94.4, (.6, -.55, .55))); md = (md[0], md[1], md[2] + ge); mg = (-.5, -.3, .4 - ge); tet, ye = (0, .04 * math.sin(t * 3), .4), (.6, 0); sou, ouv = .8, .3 + .2 * math.sin(t * 16)
            cliente(loc=(.86 + 2 * (1 - sm(94.0, 94.4, t)), 1.02, 0), jambes=False, mg=K((95, (-.5, -.2, .3)), (95.4, (-.3, -.42, .95))), md=(.5, -.2, .3), tete=(.12 * max(0, math.sin(t * 5)), 0, -.35), yeux=(-.5, 0), sourire=.9, ouvre=.1, sourcils=(.6, .4), paup=.85 * cligne(t, 95, 96.6), vent=(-.16 * sm(95.4, 95.8, t) + .05 * math.sin(t * 5), .05))
            if t > 95.35:
                for i in range(7): q = ((t - 95.4) * .55 + hashf(i)) % 1; x = 2.0 - 3.6 * q; z = 1.0 + 1.1 * hashf(i + 5); tube([(x + .28 * j, -.55, z + .05 * math.sin(6 * x + j * 1.5)) for j in range(5)], [.002, .018, .024, .018, .002], mat('air', '#E8F8FF', .4, em=1.0), 20, 8)
                [sphere((-.8 + 1.6 * hashf(i), -.6, .9 + 1.0 * ((t * .7 + hashf(i + 3)) % 1)), .035 * (1 - ((t * .7 + hashf(i + 3)) % 1)), mat('eau', '#2FA8FF', .15, coat=1, em=.4), nu=8, nv=6) for i in range(10)]
            etincelles(t, 94.05, [(-1, -.75, 1.2), (-.3, -.75, .95), (.4, -.8, 1.3), (1, -.75, .8)])
        if k != 2: rond('T11', (-1.18, -.35, .98), .26 if k > 2 else 0)
        hero(loc=L, jambes=False, corps=cp, mg=mg, md=md, tete=tet, yeux=ye, sourire=sou, ouvre=ouv, sourcils=(.2, .3), paup=.1 + .75 * cligne(t, 87.2, 89.3, 90.8, 92.2, 95.7))
        camera(K((86.3, (-.2, -5.9, 1.9)), (89.9, (-.1, -5.6, 1.9)), (90.3, (-.35, -5.2, 1.85)), (91.3, (0, -5.4, 1.9)), (94, (.1, -5.5, 1.9)), (94.5, (0, -6.0, 1.95)), (97.15, (.1, -5.8, 1.95))), (0, .2, 1.48), 47, (0, .1, 1.4), 4)
    return img
# ---------------------------------------------------------------- 12. le piège
@scene('piege', 102.1, 106.95, P_)
def piege():
    jour(.8); salon('#8C2F39', '#8C6A4F'); m = tissu('T12', '#F3E6CF'); regle('T12', 99); canape(2, m); mt = mat('tach', '#3A1D0C', .6); G = noms()
    def img(t):
        purge(G); K = lambda *k: kf(t, *k); a = t * 13; ab = sm(105.35, 105.6, t); L = (-.55, .98, 0); cp = (.36 * (1 - ab), 0); x = -.1 + .16 * math.sin(a) * (1 - ab); p = V3(x - .37, -.02, 1.08)
        tache('T12', (-.47, .03, .98), .3)
        if ab > .02: C_ = V3(-.47, .02, .99); sphere(tuple(C_), (.19 * ab, .1, .12 * ab), mat('trou', '#050302', .95), (-.2, .25, 0), nu=11, nv=8); [coussin(tuple(C_ + V3(.14 * math.cos(i * 1.05), -.09, .085 * math.sin(i * 1.05))), ((.07 + .05 * hashf(i)) * ab, .08 * ab, (.06 + .06 * hashf(i + 7)) * ab), mat('bourre', '#E9D6A0', .95), .85, (i, i, 0)) for i in range(6)]
        if ab < .5: coussin(tuple(p), (.34, .26, .12), mat('chif', BL, .9), .5); md = vers(tuple(p + V3(0, .08, .1)), L, 0, 1, cp); mg = vers((-.95, .2, 1.4), L, 0, 1, cp)
        else: md, mg = (.36, -.2, 1.42), (-.36, -.2, 1.42)
        hero(loc=L, jambes=False, corps=cp, md=md, mg=mg, tete=(.05 + .05 * ab, .05 * math.sin(a) * (1 - ab), K((102.1, .1), (105.4, .15), (105.7, 0))), yeux=(.3, -.6 + .3 * ab), sourire=-.7, ouvre=.2 + .6 * ab, sourcils=(1.1 * ab - .2, .2 - .8 * ab), paup=.1 - .2 * ab + .8 * cligne(t, 103.4, 106.3))
        ta = .05 * math.sin(t * 7); cliente(loc=(.78, 1.02, 0), jambes=False, mg=(-.44, -.05, .12), md=(.44, -.05, .12) if t < 105.4 else K((105.4, (.44, -.05, .12)), (105.7, (.6, -.45, 1.0 + ta))), mg_coude=(-1, .1, -.1), md_coude=(1, .1, -.1), md_doigts=[0] if t > 105.5 else None, tete=(.12, ta, -.25 + .16 * math.sin(t * 5)), yeux=(-.4, -.4), sourire=-1, ouvre=.05 + .5 * ab * (.6 + .4 * math.sin(t * 17)), sourcils=(-1.4, .7), paup=.3 - .2 * ab)
        for i in range(3):
            u = (t * 1.4 + i / 3) % 1
            if ab < .5: sphere((-.75 - .12 * i, .55, 2.35 - .5 * u), (.03, .03, .045), mat('eau', '#2FA8FF', .15, coat=1, em=.25), nu=10, nv=8)
        sec = .08 * math.exp(-6 * (t - 105.4)) * math.sin(50 * (t - 105.4)) if t > 105.4 else 0
        camera((K((102.1, .5), (106.95, -.1)) + sec, K((102.1, -7.4), (105.3, -6.7), (105.7, -6.0), (106.95, -5.8)), 2.05), (.05, 0, 1.66), 50, (0, .3, 1.5), 3)
    return img
# ---------------------------------------------------------------- 13. jamais de mélange avec la Javel
@scene('javel', 106.95, 115.1, P_)
def javel():
    monde((.05, .05, .09), 1); boite((0, 2.6, 4), (20, .2, 10), mat('murJ', '#3B3553', .9, grain=.4, gscale=5), 0); boite((0, 0, -.05), (20, 14, .1), mat('solI', '#2A2530', .35, coat=.4), 0); boite((0, -.55, .5), (2.9, .95, 1.0), bois('b1', '#8A5230', '#5B3018'), .04); G = noms(); g0 = 111.5
    def img(t):
        purge(G); K = lambda *k: kf(t, *k); gz = sm(g0, 113.2, t); al = sm(107.0, 107.2, t); pul = al * (.65 + .35 * math.cos((t - 107) * 6)); fu = sm(112.0, 112.5, t); v = sm(109.2, 109.7, t) * (1 - sm(112.0, 112.3, t))
        lampe('SPOT', (-2, -5, 6.5), (0, 0, 1.6), 1500 * (1 - .45 * gz), (1, .86, .7), .9); lampe('AREA', (3.4, -2.4, 4.4), (0, 0, 1.6), 420 * pul, (1, .06, .04), 1.3); lampe('AREA', (-2, -4.5, 2.2), (0, 0, 1.7), 230, (.9, .9, 1), 1.5); lampe('POINT', (0, -.7, 1.7), (0, 0, 0), 230 * gz, (.45, 1, .15))
        tube([(0, -.62, 1.02), (0, -.62, 1.25), (0, -.62, 1.52)], [.3, .36, .42], mat('seau', '#2E7BFF', .4, coat=.5), 10, 40, rond=False); cyl((0, -.62, 1.44), .38, .03, mat('mix', '#A6E22E', .2, em=1.2 * gz + .1) if gz > .5 else mat('mix0', '#CFE8F5', .15), b=0, n=40)
        tr = .015 * math.sin(t * 40) * gz; L = (tr, .55 - .1 * fu, 0); pa, pb = V3(-.6, -.4, 2.0), V3(.6, -.4, 2.0)
        if fu < .5:
            for s, p, col, n in ((-1, pa, '#F4F4F4', 'JAVEL'), (1, pb, '#C2185B', 'PRODUIT')):
                inc = s * -1.95 * v; R = vide('b', tuple(p), (0, inc, 0), 1.05)
                with dans(R): flacon((0, 0, -.3), col, (0, 0, 0), 1, False, n)
                if v > .75: g = p + V3(-s * .36, 0, -.08); tube([tuple(g), tuple(g + V3(-s * .12, -.1, -.12)), (s * .1, -.62, 1.45)], [.03, .035, .03], mat('mix0', '#CFE8F5', .15) if s < 0 else mat('ros', '#FF5AA0', .2), 14, 10)
            mg, md = vers(tuple(pa + V3(-.1, .16, -.05)), L), vers(tuple(pb + V3(.1, .16, -.05)), L)
        else: mg, md = (-.75, -.45, .95), (.1, -.42, 1.12)
        rg = np.random.default_rng(6)
        for i in range(130):
            a = g0 + 3.2 * rg.random() ** .8; dv = i % 9 == 0; dx, r, dy = rg.normal() * .8, rg.uniform(.13, .3), (rg.uniform(-.4, -.1) if dv else rg.uniform(1.15, 1.9)); u = t - a
            if u > 0: k = 1 - math.exp(-1.5 * u); sphere(((.75 * np.sign(dx) if dv else 0) * k + dx * k * 1.7 + .1 * math.sin(u * 2 + i), -.62 + (dy + .62) * k, 1.5 + (.9 if dv else 1.9) * k * (.6 + .4 * hashf(i)) + .3 * u), r * (.35 + 1.3 * k), fumee(i % 3), (i, i * 2, 0), nu=20, nv=12)
        non = sm(107.0, 107.3, t) * (1 - sm(108.4, 108.7, t)); to = fu * max(0, math.sin(t * 14))
        hero(loc=L, jambes=False, mg=mg, md=md, corps=(.03 + .18 * to - .15 * fu, .04 * math.sin(t * 9) * fu), tete=(.08 + .15 * to - .1 * fu, .03 * math.sin(t * 3), .3 * non * math.sin(t * 12) + K((108.5, 0), (109, -.15), (110, .15), (111.5, 0))), yeux=(0, -.45 * (1 - fu)), sourire=-.6, ouvre=.1 + .5 * sm(g0, g0 + .3, t) * (1 - fu), sourcils=(K((107, -.4), (111.5, .2), (111.8, 1.5)), K((111.5, .2), (111.8, .6))), paup=K((111.6, .1), (111.8, -.2), (112.4, .65)) + .7 * cligne(t, 108.2, 110.4))
        z = sm(106.95, 115.1, t); sec = .03 * gz * math.sin(t * 37); camera((-.5 + 1.0 * z + sec, K((106.95, -7.6), (111.3, -6.6), (111.8, -7.4), (115.1, -7.9)), 2.2), (0, 0, 1.78), 50, (0, -.3, 1.7), 3, .02 * math.sin(t))
    return img
CADRE = dict(tresor=(1.5, -.1, 0), avantapres=(1.35, 0, -.22), chezclient=(1.35, 0, -.08), etiquette=(1.24, 0, -.36), machine=(1.3, 0, -.24), filme=(1.35, 0, -.2), lieux=(1.35, 0, -.22), piege=(1.35, 0, -.22), javel=(1.42, 0, -.2))  # 16:9 : (resserrement, visée verticale, décalage du sujet vers la droite)
if __name__ == '__main__':
    a, b, fps, w, h, spp, f = S[SC]; LG = os.environ.get('LARGE') and h > w  # LARGE=1 : version 16:9
    if LG: w, h = 1536, 864
    s = reset(w, h, spp)
    if LG:
        cd = s.camera.data; cd.sensor_fit = 'VERTICAL'; cd.sensor_height = 36; cd.shift_x = CADRE[SC][2]; cam0 = camera
        def camera(loc, cible, focale=50, *r, **k): z, dz, _ = CADRE[SC]; cam0(loc, (cible[0], cible[1], cible[2] + dz), focale * z, *r, **k)
    s.cycles.max_bounces = 3; s.cycles.transparent_max_bounces = 14; s.cycles.samples = 4; s.cycles.use_light_tree = False; s.cycles.denoising_quality = 'FAST'; s.render.use_persistent_data = True; img = f(); d = f'{OUT}/{SC}'; os.makedirs(d, exist_ok=True); n = round((b - a) * fps)
    L = [('x%02d' % i, float(x)) for i, x in enumerate(ARG.split(','))] if ARG else [('%04d' % i, a + (i + .5) / fps) for i in range(n)]
    if len(sys.argv) > 5: i, k = int(sys.argv[4]), int(sys.argv[5]); L = L[i::k]; s.render.threads_mode = 'FIXED'; s.render.threads = 2
    for nom, t in L:
        p = f'{d}/{nom}.jpg'
        if not ARG and os.path.exists(p): continue
        t0 = time.time(); img(t); s.render.filepath = p + '.tmp.jpg'; bpy.ops.render.render(write_still=True); os.replace(p + '.tmp.jpg', p); print('IMG', SC, nom, round(time.time() - t0, 1), flush=True)
