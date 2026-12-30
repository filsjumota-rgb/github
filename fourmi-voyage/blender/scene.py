"""Plaques 3D (Cycles) du film « Voyage dans une fourmi ». Unité : longueur du corps = 1 (environ 1 cm).
Tête vers +y, dos vers +z, écorce en z = 0. Usage : python scene.py <sortie> <plaque> [plaque...]  (voir PLAQUES en bas)
Préfixe « q: » = brouillon rapide."""
import bpy, sys, os, math, time
import numpy as np
from mathutils import Vector
OUT = os.path.abspath(sys.argv[1]); os.makedirs(OUT, exist_ok=True)
TAU = math.tau
rng = np.random.default_rng(4)

# ------------------------------------------------------------ outils
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'
    s.cycles.use_denoising = True; s.cycles.denoiser = 'OPENIMAGEDENOISE'
    s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'
    s.render.image_settings.file_format = 'PNG'; s.cycles.max_bounces = 4; s.cycles.use_adaptive_sampling = False; s.render.use_persistent_data = True; s.cycles.transparent_max_bounces = 24
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True
    return s
def monde(col, f): b = bpy.context.scene.world.node_tree.nodes['Background']; b.inputs[0].default_value = (*col, 1); b.inputs[1].default_value = f
def lampe(kind, loc, cible, e, col, size=1.):
    d = bpy.data.lights.new('l', kind); d.energy = e; d.color = col
    if kind == 'AREA': d.size = size
    if kind == 'SUN': d.angle = size
    o = bpy.data.objects.new('l', d); o.location = loc; o.rotation_euler = (Vector(cible) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.collection.objects.link(o); return o
def mesh(name, v, f, mat, smooth=True):
    m = bpy.data.meshes.new(name); m.from_pydata(np.asarray(v, float).tolist(), [], [list(map(int, q)) for q in f]); m.update()
    if smooth: m.polygons.foreach_set('use_smooth', [True] * len(m.polygons))
    if mat: m.materials.append(mat)
    o = bpy.data.objects.new(name, m); bpy.context.collection.objects.link(o); return o
def cr(P, n):
    """Catmull-Rom sur des lignes de valeurs"""
    P = np.asarray(P, float); Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); t = np.linspace(0, len(P) - 1 - 1e-9, n)
    i = t.astype(int); u = (t - i)[:, None]; a, b, c, d = Q[i], Q[i + 1], Q[i + 2], Q[i + 3]
    return .5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u ** 2 + (3 * b - a - 3 * c + d) * u ** 3)
def tube(name, pts, rad, mat, ns=20, ry=None, bouts=True):
    """tube le long de pts (n,3), rayon rad (n) ; ry = rayon vertical si différent"""
    pts = np.asarray(pts, float); n = len(pts); rad = np.broadcast_to(rad, (n,)); ry = rad if ry is None else np.broadcast_to(ry, (n,))
    T = np.gradient(pts, axis=0); T /= np.linalg.norm(T, axis=1)[:, None] + 1e-12
    up = np.array([0, 0, 1.]) if abs(T[0][2]) < .9 else np.array([1., 0, 0]); V, F = [], []
    for k in range(n):
        A = np.cross(T[k], up); A /= np.linalg.norm(A) + 1e-12; B = np.cross(A, T[k]); up = B
        a = np.arange(ns) * TAU / ns; V.append(pts[k] + np.cos(a)[:, None] * A * rad[k] + np.sin(a)[:, None] * B * ry[k])
    V = np.vstack(V)
    for k in range(n - 1):
        for j in range(ns): F.append((k * ns + j, k * ns + (j + 1) % ns, (k + 1) * ns + (j + 1) % ns, (k + 1) * ns + j))
    if bouts: F += [tuple(range(ns))[::-1], tuple((n - 1) * ns + j for j in range(ns))]
    return mesh(name, V, F, mat)
def corps(name, keys, mat, n=90, ns=64, post=None):
    """partie du corps : lignes (y, z, rx, rz)"""
    K = cr(keys, n); K[:, 2:] = np.maximum(K[:, 2:], 1e-4)
    if post: K = post(K)
    return tube(name, np.c_[np.zeros(len(K)), K[:, 0], K[:, 1]], K[:, 2], mat, ns, K[:, 3])
def boule(name, c, r, mat, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, location=c, rotation=rot); o = bpy.context.object; o.scale = r; o.name = name
    o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons)); o.data.materials.append(mat); return o

# ------------------------------------------------------------ matières
def nodal(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; return m, m.node_tree, m.node_tree.nodes['Principled BSDF']
def nd(nt, t, **kw):
    n = nt.nodes.new(t)
    for k, v in kw.items():
        if k.startswith('i_'): n.inputs[k[2:].replace('_', ' ')].default_value = v
        else: setattr(n, k, v)
    return n
def pos(nt, sc=(1, 1, 1)):
    g = nd(nt, 'ShaderNodeNewGeometry'); m = nd(nt, 'ShaderNodeMapping'); m.inputs['Scale'].default_value = sc; nt.links.new(g.outputs['Position'], m.inputs[0]); return m.outputs[0]
def rampe(nt, src, stops):
    r = nd(nt, 'ShaderNodeValToRGB'); nt.links.new(src, r.inputs[0]); e = r.color_ramp.elements
    while len(e) < len(stops): e.new(.5)
    for x, (p, c) in zip(e, stops): x.position = p; x.color = (*c, 1) if len(c) == 3 else c
    return r.outputs[0]
def bump(nt, bsdf, src, force, dist, prev=None):
    b = nd(nt, 'ShaderNodeBump'); b.inputs['Strength'].default_value = force; b.inputs['Distance'].default_value = dist
    nt.links.new(src, b.inputs['Height'])
    if prev: nt.links.new(prev, b.inputs['Normal'])
    if bsdf: nt.links.new(b.outputs[0], bsdf.inputs['Normal'])
    return b.outputs[0]
def bruit(nt, p, scale, detail=6, rough=.55): n = nd(nt, 'ShaderNodeTexNoise', i_Scale=scale, i_Detail=detail, i_Roughness=rough); nt.links.new(p, n.inputs['Vector']); return n.outputs['Fac']
def cuticule(name, a, b, rough=.4):
    m, nt, p = nodal(name); q = pos(nt)
    nt.links.new(rampe(nt, bruit(nt, q, 9, 8), [(.3, a), (.72, b)]), p.inputs['Base Color'])
    v = nd(nt, 'ShaderNodeTexVoronoi', i_Scale=170.); nt.links.new(q, v.inputs['Vector'])
    n1 = bump(nt, None, v.outputs['Distance'], .16, .0012); bump(nt, p, bruit(nt, q, 40, 6), .25, .003, n1)
    p.inputs['Roughness'].default_value = rough; p.inputs['Subsurface Weight'].default_value = .25; p.inputs['Subsurface Scale'].default_value = .02
    p.inputs['Subsurface Radius'].default_value = (1, .35, .1); p.inputs['Coat Weight'].default_value = .35; p.inputs['Coat Roughness'].default_value = .2; return m
def organe(name, a, b, scale, rough=.25, sss=.03, stries=None):
    m, nt, p = nodal(name); q = pos(nt); f = bruit(nt, q, scale, 7)
    nt.links.new(rampe(nt, f, [(.32, a), (.68, b)]), p.inputs['Base Color']); n1 = bump(nt, None, f, .5, .004)
    v = nd(nt, 'ShaderNodeTexVoronoi', i_Scale=scale * 6, feature='SMOOTH_F1'); nt.links.new(q, v.inputs['Vector']); bump(nt, p, v.outputs['Distance'], .35, .0015, n1)
    p.inputs['Roughness'].default_value = rough; p.inputs['Subsurface Weight'].default_value = .5; p.inputs['Subsurface Scale'].default_value = sss
    p.inputs['Subsurface Radius'].default_value = (1, .4, .25); p.inputs['Coat Weight'].default_value = .7; p.inputs['Coat Roughness'].default_value = .08; return m
def verre(name, col, bord, fond=.04):
    """carapace transparente : visible surtout sur les bords"""
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    o = nd(nt, 'ShaderNodeOutputMaterial'); tr = nd(nt, 'ShaderNodeBsdfTransparent'); em = nd(nt, 'ShaderNodeEmission'); em.inputs[0].default_value = (*col, 1); em.inputs[1].default_value = 1.1
    lw = nd(nt, 'ShaderNodeLayerWeight'); lw.inputs[0].default_value = .35
    r = rampe(nt, lw.outputs['Facing'], [(0, (fond,) * 3), (.55, (fond + .06,) * 3), (1, (bord,) * 3)]); mx = nd(nt, 'ShaderNodeMixShader')
    nt.links.new(r, mx.inputs[0]); nt.links.new(tr.outputs[0], mx.inputs[1]); nt.links.new(em.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], o.inputs[0]); return m
def uni(name, col, rough=.5, em=0):
    m, nt, p = nodal(name); p.inputs['Base Color'].default_value = (*col, 1); p.inputs['Roughness'].default_value = rough
    if em: p.inputs['Emission Color'].default_value = (*col, 1); p.inputs['Emission Strength'].default_value = em
    return m

# ------------------------------------------------------------ la fourmi (tisserande, vue de dessus)
Z = .17
GASTRE = [(-.115, Z - .01, .012, .012), (-.135, Z, .045, .045), (-.17, Z + .01, .088, .08), (-.235, Z + .015, .122, .108), (-.31, Z + .012, .13, .115), (-.385, Z + .005, .112, .1), (-.45, Z - .005, .073, .066), (-.49, Z - .015, .032, .03), (-.502, Z - .018, .006, .006)]
def marches(K):
    # tergites : quatre plaques qui se recouvrent
    for y0, y1 in ((-.135, -.225), (-.225, -.315), (-.315, -.395), (-.395, -.455)):
        k = (K[:, 0] <= y0) & (K[:, 0] > y1); f = (y0 - K[k, 0]) / (y0 - y1); K[k, 2:] *= (1.0 + .035 * f ** 1.5)[:, None]
    return K
def fourmi(phase, m, pattes=True, poils=True):
    S = []
    S.append(corps('gastre', GASTRE, m['gastre'], 220, 96, marches))
    S.append(corps('petiole', [(-.02, Z - .02, .02, .022), (-.05, Z - .012, .024, .034), (-.08, Z - .012, .02, .024), (-.12, Z - .012, .014, .015), (-.14, Z - .01, .012, .012)], m['corps'], 60, 40))
    S.append(corps('thorax', [(.262, Z, .012, .014), (.25, Z, .034, .034), (.215, Z + .008, .056, .05), (.17, Z + .01, .056, .05), (.12, Z, .036, .036), (.085, Z - .004, .031, .033), (.05, Z + .004, .041, .043), (.01, Z, .043, .042), (-.02, Z - .012, .03, .03), (-.032, Z - .016, .01, .01)], m['corps'], 160, 64))
    S.append(corps('tete', [(.24, Z, .014, .014), (.255, Z + .002, .055, .04), (.285, Z + .006, .088, .06), (.335, Z + .008, .1, .067), (.385, Z + .003, .09, .058), (.425, Z - .005, .066, .044), (.45, Z - .012, .045, .03), (.458, Z - .014, .01, .01)], m['corps'], 160, 80))
    for s in (-1, 1):
        S.append(boule('oeil', (s * .083, .352, Z + .042), (.019, .026, .017), m['oeil'], (0, s * .5, s * .15)))
        # mandibule : lame courbe dentée
        P = cr([(s * .046, .438, Z - .015), (s * .062, .475, Z - .02), (s * .046, .515, Z - .024), (s * .008, .54, Z - .026), (-s * .012, .546, Z - .027)], 40)
        S.append(tube('mandibule', P, np.interp(np.linspace(0, 1, 40), [0, .3, .7, 1], [.017, .021, .013, .002]), m['mandibule'], 20, np.interp(np.linspace(0, 1, 40), [0, .4, 1], [.013, .011, .002])))
        for k in range(5):
            c = P[17 + k * 4] - [s * .006, .006, 0]; d = np.array([-s * .013, -.009, 0.]); S.append(tube('dent', cr([c, c + d * .6, c + d * 1.4], 6), np.linspace(.0075, .0008, 6), m['mandibule'], 8))
        # antenne : scape puis funicule de 11 articles
        w = .03 * math.sin(TAU * phase + (0 if s > 0 else 2)); a0 = np.array([s * .034, .418, Z + .034]); a1 = np.array([s * (.19 + w), .6, Z + .09])
        S.append(tube('scape', cr([a0, (a0 + a1) / 2 + [s * .008, -.01, .018], a1], 24), np.interp(np.linspace(0, 1, 24), [0, .1, 1], [.008, .0085, .0115]), m['patte'], 14))
        A = cr([a1, a1 + [s * .02, .08, -.005], a1 + [s * (.005 + w), .19, -.03], a1 + [-s * (.04 - 2 * w), .3, -.07]], 111); q = np.linspace(0, 11, 111) % 1
        S.append(tube('funicule', A, (.0085 + .004 * np.linspace(0, 1, 111)) * (.72 + .28 * np.sin(np.pi * np.clip(q, .02, .98)) ** .5) * np.where(np.arange(111) > 104, np.linspace(1.9, .5, 111 - 0)[np.arange(111)] * .7 + .2, 1), m['patte'], 14))
    if pattes:
        PAS = .2
        for j, (hy, fx, fy) in enumerate(((.185, .4, .47), (.08, .52, .02), (.02, .46, -.42))):
            for s in (-1, 1):
                ph = (phase + (.5 if (j + (s > 0)) % 2 else 0)) % 1
                if ph < .5: dy, lz = PAS * (.5 - 2 * ph), 0                     # appui : le pied recule
                else: k = (ph - .5) * 2; dy, lz = PAS * (-.5 + k * k * (3 - 2 * k)), .07 * math.sin(math.pi * k)
                h = np.array([s * .036, hy, Z - .03]); ft = np.array([s * fx, fy + dy, .008 + lz]); d = ft - h; d[2] = 0; d /= np.linalg.norm(d)
                an = ft - d * .13 + [0, 0, .03]; L1, L2 = .32, .33; v = an - h; D = min(np.linalg.norm(v), .64); e = v / np.linalg.norm(v)
                a = (L1 ** 2 - L2 ** 2 + D * D) / (2 * D); hh = math.sqrt(max(L1 * L1 - a * a, 1e-5)); up = np.array([0, 0, 1.]) - e * e[2]; up /= np.linalg.norm(up); up = up * .75 + np.cross(e, [0, 0, 1.]) * (-.5 * s * (.15 if j == 0 else 1 if j == 2 else .3)); up /= np.linalg.norm(up)
                kn = h + e * a + up * hh; t = np.linspace(0, 1, 30)
                S.append(tube('coxa', cr([h + [-s * .015, 0, .015], h, h + (kn - h) * .1], 12), [.018, .02, .021, .021, .02, .019, .018, .017, .016, .015, .014, .013], m['corps'], 16))
                S.append(tube('femur', cr([h + (kn - h) * .06, (h + kn) / 2 + [0, 0, .008], kn], 30), np.interp(t, [0, .15, .45, .92, 1], [.008, .013, .0155, .0095, .0105]), m['patte'], 16))
                S.append(tube('tibia', cr([kn, (kn + an) / 2 + [0, 0, .006], an], 30), np.interp(t, [0, .06, .5, .95, 1], [.0095, .008, .0105, .0085, .007]), m['patte'], 16))
                ta = cr([an, an + (ft - an) * .5 + [0, 0, -.012], ft], 61); q = np.linspace(0, 5, 61) % 1
                S.append(tube('tarse', ta, .0052 * (.7 + .5 * q) * np.linspace(1.15, .8, 61), m['patte'], 12))
                n = np.cross(d, [0, 0, 1.])
                for c in (-1, 1): S.append(tube('griffe', cr([ft, ft + d * .014 + n * c * .008, ft + d * .022 + n * c * .01 - [0, 0, .008]], 8), np.linspace(.003, .0004, 8), m['oeil'], 6))
    if poils:
        V, F = [], []; r = np.random.default_rng(11)
        dens = {'gastre': 1500, 'tete': 520, 'thorax': 420, 'petiole': 60, 'femur': 60, 'tibia': 90, 'scape': 40, 'funicule': 160, 'coxa': 8, 'tarse': 46}
        for o in S:
            nm = o.name.split('.')[0]; k = dens.get(nm)
            if not k: continue
            M = o.data; P = np.zeros(len(M.vertices) * 3); M.vertices.foreach_get('co', P); P = P.reshape(-1, 3); N = np.zeros(len(M.vertices) * 3); M.vertices.foreach_get('normal', N); N = N.reshape(-1, 3)
            for i in r.integers(0, len(P), k):
                nn = -N[i];   # les faces des tubes regardent vers l'intérieur
                ax = np.array([0, -1., 0]) if nm in ('gastre', 'tete', 'thorax', 'petiole') else np.array([0, 0, 0.])
                L = (.026 if nm in ('gastre', 'thorax', 'tete') else .013) * r.uniform(.5, 1.3); w = .0006 if L > .012 else .0005
                d = nn + ax * .9 + r.normal(0, .25, 3); d /= np.linalg.norm(d); a = np.cross(d, [.3, .5, .8]); a /= np.linalg.norm(a); b = np.cross(d, a); p = P[i]; c1 = p + d * L * .55; c2 = p + d * L + ax * L * .25; b0 = len(V)
                for c, ww in ((p, w), (c1, w * .75)): V += [c + a * ww, c - a * ww * .5 + b * ww * .87, c - a * ww * .5 - b * ww * .87]
                V.append(c2)
                for z in range(3): F.append((b0 + z, b0 + (z + 1) % 3, b0 + 3 + (z + 1) % 3, b0 + 3 + z)); F.append((b0 + 3 + z, b0 + 3 + (z + 1) % 3, b0 + 6))
        S.append(mesh('poils', V, F, m['poil']))
    return S
def peau(): return dict(corps=cuticule('corps', (.36, .085, .012), (.62, .2, .035)), gastre=cuticule('gastre', (.13, .03, .008), (.42, .12, .025), .33), patte=cuticule('patte', (.42, .12, .018), (.66, .25, .05)),
                        mandibule=cuticule('mandibule', (.16, .035, .008), (.34, .08, .014), .2), oeil=uni('oeil', (.006, .006, .008), .12), poil=uni('poil', (.85, .62, .32), .4))
def peau_verre():
    v = verre('verre', (.35, .8, 1), .85); vp = verre('verrep', (.3, .7, .95), .7, .1)
    return dict(corps=v, gastre=v, patte=vp, mandibule=vp, oeil=verre('oeilv', (.2, .5, .8), .8, .25), poil=vp)

# ------------------------------------------------------------ les organes
def organes():
    jab = organe('jabot', (.85, .4, .04), (1., .68, .16), 26, .15, .06); est = organe('estomac', (.72, .2, .1), (.95, .42, .22), 40); inte = organe('intestin', (.78, .2, .24), (.98, .45, .42), 60)
    rec = organe('rectum', (.35, .1, .2), (.62, .22, .32), 40); ges = organe('gesier', (.8, .6, .4), (1, .85, .62), 60); mal = organe('malpighi', (.75, .68, .3), (.95, .9, .55), 80); nerf = organe('nerf', (.55, .62, .85), (.8, .85, 1), 50); coeur = organe('coeur', (.6, .05, .06), (.85, .12, .1), 60)
    z = Z
    # cerveau + chaîne nerveuse (ventrale)
    for s in (-1, 1): boule('cerv', (s * .024, .345, z + .012), (.027, .024, .02), nerf); boule('lobe', (s * .062, .35, z + .015), (.02, .013, .013), nerf)
    tube('chaine', cr([(0, .3, z - .02), (0, .2, z - .022), (0, .05, z - .024), (0, -.08, z - .014), (0, -.2, z - .06), (0, -.42, z - .05)], 80), .0042, nerf, 12)
    for y in (.2, .12, .04): boule('ganglion', (0, y, z - .02), (.013, .016, .009), nerf)
    # oesophage : bouche -> jabot
    tube('oesophage', cr([(0, .44, z - .008), (0, .345, z - .004), (0, .25, z), (0, .1, z), (0, -.08, z - .008), (0, -.15, z), (0, -.17, z + .005)], 120), .0062, jab, 16)
    # jabot social : grande poche dorée à l'avant du gastre
    K = cr([(-.15, .006), (-.165, .03), (-.19, .058), (-.22, .068), (-.25, .058), (-.268, .03), (-.278, .012)], 60); t = np.linspace(0, 1, 60)
    tube('jabot', np.c_[np.full(60, 0.), K[:, 0], z + .015 + 0 * t], K[:, 1] * (1 + .03 * np.sin(t * 40)), jab, 56, K[:, 1] * .85)
    # gésier (proventricule)
    tube('gesier', cr([(0, -.274, z + .015), (.002, -.284, z + .015), (.004, -.296, z + .015), (.006, -.304, z + .015)], 20), np.interp(np.linspace(0, 1, 20), [0, .5, 1], [.009, .0165, .008]), ges, 24)
    # estomac (ventricule) : ovale, annelé
    t = np.linspace(0, 1, 90); P = cr([(.004, -.3, z + .015), (-.012, -.325, z + .016), (-.03, -.352, z + .014), (-.036, -.38, z + .01)], 90)
    tube('estomac', P, .038 * np.sin(np.pi * np.clip(t, .03, .97)) ** .55 * (1 + .035 * np.sin(t * 75)), est, 48)
    # intestin (iléon) : repart vers l'avant, fait une boucle, puis descend
    t = np.linspace(0, 1, 260); P = cr(ILEON, 260)
    tube('intestin', P, .0125 * (1 + .1 * np.sin(t * 95)) * np.interp(t, [0, .05, .9, 1], [.7, 1, 1, .8]), inte, 32)
    # rectum
    P = cr([(.012, -.425, z + .008), (.006, -.44, z + .004), (0, -.462, z - .004), (0, -.482, z - .012), (0, -.498, z - .018)], 40); t = np.linspace(0, 1, 40)
    tube('rectum', P, .024 * np.sin(np.pi * np.clip(t, .06, .94)) ** .7, rec, 32)
    # tubes de Malpighi : fins fils à la jonction estomac/intestin
    r = np.random.default_rng(3)
    for k in range(12):
        a = k * TAU / 12; p = np.array([-.036, -.383, z + .004]); Q = [p]
        for i in range(7): a += r.normal(0, .8); p = p + np.array([math.cos(a) * .02, math.sin(a) * .015, r.normal(0, .007)]); p[0] = np.clip(p[0], -.082, .06); p[1] = np.clip(p[1], -.43, -.3); p[2] = np.clip(p[2], z - .05, z + .012); Q.append(p)
        tube('malpighi', cr(Q, 60), .0024, mal, 8)
    # coeur : fin vaisseau du dos
    t = np.linspace(0, 1, 120); P = cr([(.0, -.14, z + .05), (.0, -.2, z + .1), (0, -.3, z + .108), (0, -.4, z + .088), (0, -.46, z + .05)], 120); tube('coeur', P + [.0, 0, 0], .003 * (1 + .35 * np.sin(t * 50)), coeur, 12)
ILEON = [(-.036, -.383, Z + .01), (-.028, -.402, Z + .012), (-.004, -.402, Z + .02), (.018, -.38, Z + .026), (.026, -.352, Z + .03), (.044, -.33, Z + .03), (.066, -.34, Z + .026), (.07, -.366, Z + .022), (.056, -.39, Z + .02), (.036, -.408, Z + .016), (.012, -.428, Z + .008)]

# ------------------------------------------------------------ écorce
def ecorce(vaste):
    m, nt, p = nodal('ecorce'); L = nt.links; q = pos(nt); et = pos(nt, (1, .28, 1))
    # fissures verticales à plusieurs échelles : le zoom reste cohérent
    def crev(sc, d): 
        v = nd(nt, 'ShaderNodeTexVoronoi', i_Scale=sc, feature='DISTANCE_TO_EDGE'); w = nd(nt, 'ShaderNodeVectorMath', operation='ADD'); n = nd(nt, 'ShaderNodeTexNoise', i_Scale=sc * 1.3, i_Detail=6.); L.new(et, n.inputs['Vector']); s = nd(nt, 'ShaderNodeVectorMath', operation='SCALE'); s.inputs['Scale'].default_value = .9 / sc; L.new(n.outputs['Color'], s.inputs[0]); L.new(et, w.inputs[0]); L.new(s.outputs[0], w.inputs[1]); L.new(w.outputs[0], v.inputs['Vector'])
        return rampe(nt, v.outputs['Distance'], [(0, (0,) * 3), (d, (1,) * 3)])
    g, f, x = crev(.16, .22), crev(.75, .25), crev(4., .3); n = bruit(nt, et, .5, 15, .62); fin = bruit(nt, q, 7, 12, .65)
    b = bump(nt, None, g, 1, 1.6 if vaste else 1.0); b = bump(nt, None, f, .8, .28, b); b = bump(nt, None, n, .9, .5, b); b = bump(nt, None, x, .5, .035, b); bump(nt, p, fin, .8, .06, b)
    base = rampe(nt, n, [(.3, (.035, .02, .011)), (.5, (.13, .078, .044)), (.7, (.27, .185, .115))])
    def melange(fac, a, bcol):
        k = nd(nt, 'ShaderNodeMix', data_type='RGBA'); L.new(fac, k.inputs[0]); L.new(a, k.inputs[6]); 
        if isinstance(bcol, tuple): k.inputs[7].default_value = (*bcol, 1)
        else: L.new(bcol, k.inputs[7])
        return k.outputs[2]
    c = melange(rampe(nt, g, [(0, (.85,) * 3), (.8, (0,) * 3)]), base, (.018, .011, .007)); c = melange(rampe(nt, f, [(0, (.6,) * 3), (.7, (0,) * 3)]), c, (.03, .018, .01))
    # lichen pâle et mousse verte
    li = rampe(nt, bruit(nt, q, .9, 10, .7), [(.56, (0,) * 3), (.62, (.55,) * 3)]); c = melange(li, c, rampe(nt, fin, [(.3, (.16, .2, .12)), (.7, (.42, .47, .33))]))
    mo = rampe(nt, bruit(nt, q, .055, 14, .62), [(.5, (0,) * 3), (.6, (.92,) * 3)]); c = melange(mo, c, rampe(nt, bruit(nt, q, 11, 8, .7), [(.3, (.018, .05, .006)), (.7, (.13, .24, .03))]))
    L.new(c, p.inputs['Base Color']); p.inputs['Roughness'].default_value = .82; return m

# ------------------------------------------------------------ rendu
def camera(cx, cy, w, rx, ry, spp, fichier, ortho=True):
    s = bpy.context.scene; c = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', c); bpy.context.collection.objects.link(o); s.camera = o
    c.type = 'ORTHO'; h = w * ry / rx; c.ortho_scale = max(w, h); o.location = (cx, cy, 900); c.clip_end = 3000; c.clip_start = .01
    if Q: rx, ry, spp = rx // 3, ry // 3, max(6, spp // 4)
    s.render.resolution_x, s.render.resolution_y = rx, ry; s.cycles.samples = spp; s.render.filepath = f'{OUT}/{fichier}.png'
    t = time.time(); bpy.ops.render.render(write_still=True); print('PLAQUE', fichier, round(time.time() - t, 1), 's', flush=True)
def lumiere_macro():
    monde((.55, .75, .5), .45); lampe('SUN', (-3, 4, 5), (0, 0, 0), 4.2, (1, .86, .62), .12); lampe('AREA', (1.6, -.6, 1.6), (0, 0, .15), 9, (.55, .8, 1), 1.6); lampe('AREA', (-.5, 1.6, .7), (0, .2, .15), 5, (1, .9, .7), .8)
def p_tronc(k):
    w = {4: 300, 0: 100, 1: 32, 2: 10, 3: 3.4}[k]; s = reset(); s.render.film_transparent = True; m = ecorce(k in (0, 4))
    # tronc : cylindre (axe y), rayon 24, sommet en z = 0
    R = 24; a = np.linspace(0, TAU, 160, endpoint=False); y = np.linspace(-450, 450, 300); V, F = [], []
    for yy in y:
        r = R * (1 + .03 * np.sin(a * 3 + yy * .02) + .02 * np.sin(a * 7 - yy * .03)); r = r - r[40] + R; V.append(np.c_[r * np.cos(a), np.full(160, yy), r * np.sin(a) - R])
    for i in range(299):
        for j in range(160): F.append((i * 160 + j, i * 160 + (j + 1) % 160, (i + 1) * 160 + (j + 1) % 160, (i + 1) * 160 + j))
    mesh('tronc', np.vstack(V), [f[::-1] for f in F], m)
    monde((.5, .7, .5), .5); lampe('SUN', (-3, 4, 4.2), (0, 0, 0), 4.4, (1, .86, .62), .06); camera(0, 0, w * 1.5, 1260, 2240, 5, f'tronc{k}')
def p_marche(i, n=16):
    s = reset(); s.render.film_transparent = True; fourmi(i / n, peau()); lumiere_macro()
    bpy.ops.mesh.primitive_plane_add(size=6); bpy.context.object.is_shadow_catcher = True; camera(0, .16, 1.5, 960, 1440, 8, f'marche{i:02d}')
def p_corps(verre_):
    s = reset(); s.render.film_transparent = True; fourmi(0, peau_verre() if verre_ else peau(), poils=not verre_); lumiere_macro()
    if verre_: organes(); monde((.5, .7, .9), .5)
    camera(0, 0, .72, 1440, 2300, 8, 'rayon' if verre_ else 'corps')
def p_gastre():
    s = reset(); s.render.film_transparent = True; fourmi(0, peau_verre(), pattes=False, poils=False); organes(); lumiere_macro(); monde((.5, .7, .9), .5); camera(0, -.32, .34, 1440, 2160, 8, 'gastre')
def p_detail():
    s = reset(); s.render.film_transparent = True; organes(); lumiere_macro(); monde((.5, .7, .9), .5); camera(CIBLE[0], CIBLE[1], .085, 1080, 1920, 10, 'detail')
# ------------------------------------------------------------ la forêt (plans découpés, du plus loin au plus proche)
def feuilles(name, P, D, L, mat, larg=.36):
    """feuilles pointues : position, direction, longueur"""
    n = len(P); D = D / np.linalg.norm(D, axis=1)[:, None]; A = np.cross(D, rng.normal(0, 1, (n, 3))); A /= np.linalg.norm(A, axis=1)[:, None]; N = np.cross(A, D); L = L[:, None]
    pr = [(0, 0, 0), (.25, .75, .06), (.55, .95, .1), (.85, .4, .04), (1, 0, -.1)]; V = []
    for t, w, _ in pr: V.append(P + D * L * t - N * L * .22 * t * t); V.append(V[-1] + A * L * larg * w * .5 + N * L * .09 * w); V.append(V[-2] - A * L * larg * w * .5 + N * L * .09 * w)
    V = np.stack(V, 1).reshape(-1, 3); F = []
    for i in range(n):
        b = i * 15
        for k in range(4): F += [(b + k * 3, b + k * 3 + 1, b + k * 3 + 4, b + k * 3 + 3), (b + k * 3, b + k * 3 + 3, b + k * 3 + 5, b + k * 3 + 2)]
    return mesh(name, V, F, mat)
def mat_feuille(a, b):
    m = bpy.data.materials.new('feuille'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); o = nd(nt, 'ShaderNodeOutputMaterial'); d = nd(nt, 'ShaderNodeBsdfDiffuse'); t = nd(nt, 'ShaderNodeBsdfTranslucent'); g = nd(nt, 'ShaderNodeBsdfGlossy'); g.inputs['Roughness'].default_value = .4
    c = rampe(nt, bruit(nt, pos(nt), .06, 4), [(.35, a), (.65, b)]); mx = nd(nt, 'ShaderNodeMixShader'); mx.inputs[0].default_value = .55; m2 = nd(nt, 'ShaderNodeMixShader'); m2.inputs[0].default_value = .06
    L = nt.links; L.new(c, d.inputs[0]); L.new(c, t.inputs[0]); L.new(d.outputs[0], mx.inputs[1]); L.new(t.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], m2.inputs[1]); L.new(g.outputs[0], m2.inputs[2]); L.new(m2.outputs[0], o.inputs[0]); return m
def p_foret(k):
    """k = 0 loin, 1 milieu, 2 proche, 3 premier plan"""
    global rng; rng = np.random.default_rng(20 + k); s = reset(); s.render.film_transparent = True
    w = (1700, 1050, 800, 420)[k]; h = w * 2400 / 1440; nT = (26, 9, 4, 0)[k]; R = ((10, 26), (14, 30), (16, 26), (1, 2))[k]; e = ecorce(True); fe = mat_feuille((.03, .11, .012), (.14, .32, .03))
    xs = (np.arange(nT) + rng.uniform(.15, .85, nT)) / max(nT, 1) * w - w / 2
    if k == 2: xs = np.array([-330, -215, 190, 330.])
    if k == 1: xs = xs[np.abs(xs) > 60]
    for x in xs:
        r = rng.uniform(*R); y = np.linspace(-h * .55, h * .55, 40); c = np.c_[x + np.cumsum(rng.normal(0, 1.2, 40)) + rng.normal(0, .028) * y, y, rng.uniform(-120, 0) + 0 * y]; ev = 1 + .55 * np.exp(-(y + h * .36) / 70).clip(0, 1.8)
        tube('arbre', c, r * ev * np.linspace(1.1, .8, 40), e, 40)
        for _ in range(3 if k else 1):   # lianes
            yy = np.linspace(h * .55, rng.uniform(-h * .2, h * .2), 30); X = x + rng.uniform(-60, 60); tube('liane', np.c_[X + 12 * np.sin(yy * .02 + rng.uniform(0, 6)), yy, 0 * yy + 25], .9 + rng.uniform(0, 1), e, 8)
    # feuillage du haut, sous-bois
    if k < 3:
        n = (5200, 5200, 4200)[k]; sz = (15, 17, 20)[k]; cen = np.c_[rng.uniform(-w / 2, w / 2, 60), h / 2 - rng.exponential(h * .07, 60), rng.uniform(-60, 60, 60)]
        if k == 2: cen[:, 0] = np.sign(cen[:, 0]) * (np.abs(cen[:, 0]) * .75 + 110)
        P = cen[rng.integers(0, 60, n)] + rng.normal(0, 1, (n, 3)) * [48, 24, 40]; feuilles('haut', P, rng.normal(0, 1, (n, 3)) + [0, -.9, .2], sz * rng.uniform(.6, 1.5, n), fe)
        base = -h * (.24, .27, .3)[k]; m = (230, 170, 120)[k]; f2 = mat_feuille((.02, .09, .01), (.1, .27, .03)); PP, DD, LL = [], [], []
        for _ in range(m):   # fougères : frondes arquées
            c = np.array([rng.uniform(-w / 2, w / 2), base - rng.uniform(0, h * .24), rng.uniform(-70, 120)]); H = sz * rng.uniform(2.6, 5)
            for j in range(9):
                a = rng.uniform(0, TAU); dr = np.array([math.cos(a), 0, math.sin(a)]); t = np.linspace(.12, 1, 22)[:, None]; C = c + dr * H * t * .95 + np.array([0, 1, 0]) * H * (2.3 * t - 1.5 * t * t); tg = np.gradient(C, axis=0); sd = np.cross(tg, [0, 1, .01]); sd /= np.linalg.norm(sd, axis=1)[:, None]
                for q in (-1, 1): PP.append(C); DD.append(sd * q + np.array([0, -.75, 0]) + tg / np.linalg.norm(tg, axis=1)[:, None] * .5); LL.append(H * .3 * np.sin(np.pi * np.linspace(.18, .97, 22)))
        feuilles('fougeres', np.vstack(PP), np.vstack(DD), np.concatenate(LL), f2, .3)
        nb = (1500, 1300, 1000)[k]; cb_ = np.c_[rng.uniform(-w / 2, w / 2, 70), base - rng.uniform(-h * .02, h * .22, 70), rng.uniform(-40, 140, 70)]; feuilles('buissons', cb_[rng.integers(0, 70, nb)] + rng.normal(0, 1, (nb, 3)) * [30, 20, 20], rng.normal(0, 1, (nb, 3)) + [0, .25, .3], sz * rng.uniform(1, 2.3, nb), f2, .5)
        sol = uni('sol', (.02, .03, .008), .9); mesh('sol', [(-w, base - h * .06, -200), (w, base - h * .06, -200), (w, -h, 0), (-w, -h, 0)], [(0, 1, 2, 3)], sol)
    else:
        n = 46; sg = rng.choice([-1, 1], n); P = np.c_[sg * rng.uniform(175, 260, n), rng.uniform(-h / 2, h / 2, n), rng.uniform(-20, 20, n)]; feuilles('devant', P, np.c_[-sg * rng.uniform(.5, 1, n), rng.uniform(-.9, .5, n), rng.uniform(-.2, .5, n)], rng.uniform(60, 130, n), fe, .42)
    monde((.55, .8, .5), .55); lampe('SUN', (-3, 5, -3.2), (0, 0, 0), 7, (1, .9, .6), .05); lampe('SUN', (-2, 4, 4), (0, 0, 0), 1.6, (1, .9, .7), .1); camera(0, 0, w, 1080, 1800, 5, f'foret{k}')

# ------------------------------------------------------------ dans l'intestin : tube en hélice, boucle parfaite
def p_tunnel(liste, n=60):
    s = reset(); s.cycles.max_bounces = 3; a, om, p = 1.1, TAU / 26, 4.; ns, S0 = 220, np.arange(-3, 44, .05); th = np.arange(ns) * TAU / ns
    C = lambda z: np.stack([a * np.cos(om * z), a * np.sin(om * z), z], -1)
    V, U1, U2 = [], [], []
    for z in S0:
        k = TAU * z / p; an = om * z
        pli = (.5 + .5 * np.cos(6 * th + .5 * np.sin(k))) ** 2; ann = (.5 + .5 * math.cos(2 * k + 0)) ** 3; r = 1.05 - .3 * pli * (.75 + .25 * math.cos(k)) - .16 * ann * (1 + .4 * np.cos(3 * th + 1)) - .025 * np.cos(17 * th + 2 * np.sin(k)) * np.cos(6 * k + 3 * th)
        V.append(C(np.array(z)) + np.stack([r * np.cos(th + an), r * np.sin(th + an), 0 * th], -1)); U1.append(np.c_[np.cos(th), np.sin(th)]); U2.append(np.tile([math.cos(k), math.sin(k)], (ns, 1)))
    V = np.vstack(V); U = [np.vstack(U1), np.vstack(U2)]; m0 = len(S0); q = np.arange(ns); F = np.vstack([np.c_[j * ns + q, j * ns + (q + 1) % ns, (j + 1) * ns + (q + 1) % ns, (j + 1) * ns + q] for j in range(m0 - 1)])
    m, nt, b = nodal('paroi'); L = nt.links; o = mesh('paroi', V, F, m); li = np.zeros(len(o.data.loops), int); o.data.loops.foreach_get('vertex_index', li)
    for nm, u in zip('ab', U): o.data.uv_layers.new(name=nm).data.foreach_set('uv', u[li].ravel())
    ua, ub = (nd(nt, 'ShaderNodeUVMap', uv_map=c) for c in 'ab'); sa, sb = nd(nt, 'ShaderNodeSeparateXYZ'), nd(nt, 'ShaderNodeSeparateXYZ'); L.new(ua.outputs[0], sa.inputs[0]); L.new(ub.outputs[0], sb.inputs[0]); cb = nd(nt, 'ShaderNodeCombineXYZ')
    for x in (0, 1): L.new(sa.outputs[x], cb.inputs[x])
    L.new(sb.outputs[0], cb.inputs[2])
    def br(sc, d): t = nd(nt, 'ShaderNodeTexNoise', noise_dimensions='4D', i_Scale=sc, i_Detail=d); L.new(cb.outputs[0], t.inputs['Vector']); L.new(sb.outputs[1], t.inputs['W']); return t.outputs['Fac']
    vo = nd(nt, 'ShaderNodeTexVoronoi', voronoi_dimensions='4D', i_Scale=7., feature='F1'); L.new(cb.outputs[0], vo.inputs['Vector']); L.new(sb.outputs[1], vo.inputs['W'])
    L.new(rampe(nt, br(2.2, 8.), [(.3, (.5, .07, .06)), (.5, (.85, .25, .16)), (.7, (1, .5, .32))]), b.inputs['Base Color']); n1 = bump(nt, None, vo.outputs['Distance'], .6, .09); bump(nt, b, br(9, 6.), .4, .05, n1)
    b.inputs['Roughness'].default_value = .3; b.inputs['Coat Weight'].default_value = .8; b.inputs['Coat Roughness'].default_value = .1; 
    # nourriture (dorée) et bactéries (bleutées), répétées à chaque période
    r = np.random.default_rng(8); ma = organe('miette', (.9, .5, .08), (1, .8, .3), 6, .2, .1); mb = organe('bacterie', (.15, .5, .6), (.45, .85, .85), 8, .25, .05)
    for j in range(20):
        z0, an, rr = r.uniform(0, p), r.uniform(0, TAU), r.uniform(.3, .62); sz = r.uniform(.022, .06); ro = r.uniform(0, 6, 3); bac = j % 2
        for t in range(-1, 11):
            z = z0 + t * p; A = an + om * z; c = C(np.array(z)) + [rr * math.cos(A), rr * math.sin(A), 0]
            if bac: d = np.array([math.cos(ro[0] + om * t * p), math.sin(ro[0] + om * t * p), .6]); tube('b', cr([c - d * .07, c, c + d * .07], 10), .024 * np.array([.3, .8, 1, 1, 1, 1, 1, 1, .8, .3]), mb, 14)
            else: boule('m', c, (sz, sz * .8, sz * 1.1), ma, (0, 0, A))
    monde((.25, .03, .03), .12); c = bpy.data.cameras.new('c'); c.lens = 16; c.sensor_width = 24; c.sensor_fit = 'HORIZONTAL'; c.clip_start = .02; oc = bpy.data.objects.new('c', c); bpy.context.collection.objects.link(oc); s.camera = oc
    garde = []
    for i in liste:
        for g in garde: bpy.data.objects.remove(g)
        garde = []; z = i / n * p
        pc = C(np.array(z)); vi = C(np.array(z + 3.2)); oc.location = pc; an = om * z; f = Vector(vi - pc).normalized(); up = Vector((-math.sin(an), math.cos(an), 0)); x = f.cross(up).normalized(); y = x.cross(f)
        from mathutils import Matrix; M = Matrix((x, y, -f)).transposed().to_4x4(); M.translation = Vector(pc); oc.matrix_world = M
        R = lambda dz, dr, da: tuple(C(np.array(z + dz)) + [dr * math.cos(an + da), dr * math.sin(an + da), 0])
        garde.append(lampe('POINT', R(.4, .3, 1), (0, 0, 0), 30, (1, .88, .75))); garde.append(lampe('POINT', R(7, .2, 3), (0, 0, 0), 120, (1, .5, .25))); garde.append(lampe('POINT', R(15, .2, 0), (0, 0, 0), 260, (1, .3, .2)))
        rx, ry, spp = (270, 480, 8) if Q else (648, 1152, 5); s.render.resolution_x, s.render.resolution_y = rx, ry; s.cycles.samples = spp; s.render.filepath = f'{OUT}/tunnel{i:02d}.png'; t = time.time(); bpy.ops.render.render(write_still=True); print('PLAQUE tunnel', i, round(time.time() - t, 1), flush=True)

CIBLE = (.066, -.34)
Q = False
for a in sys.argv[2:]:
    Q = a.startswith('q:'); a = a.replace('q:', '')
    if a.startswith('tronc'): p_tronc(int(a[5:]))
    elif a.startswith('marche'): p_marche(int(a[6:]))
    elif a.startswith('foret'): p_foret(int(a[5:]))
    elif a.startswith('tunnel'): p_tunnel(range(*map(int, a[6:].split('-'))))
    elif a == 'corps': p_corps(False)
    elif a == 'rayon': p_corps(True)
    elif a == 'gastre': p_gastre()
    elif a == 'detail': p_detail()
