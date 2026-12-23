"""Outils communs : matières, formes et personnages 3D (Cycles). Le personnage regarde vers -y, z en haut."""
import bpy, math, os, sys, numpy as np
from mathutils import Vector, Matrix, Euler
ICI = os.path.dirname(os.path.abspath(__file__)); ASSETS = ICI + '/../assets/'
TAU = math.tau
def reset(w, h, spp=10):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = spp
    s.cycles.use_denoising = True; s.cycles.denoising_prefilter = 'FAST'; s.cycles.denoising_quality = 'BALANCED'; s.cycles.denoiser = 'OPENIMAGEDENOISE'; s.cycles.use_adaptive_sampling = False
    s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'
    s.cycles.max_bounces = 4; s.cycles.sample_clamp_indirect = 3; s.cycles.caustics_reflective = False; s.cycles.caustics_refractive = False
    s.render.resolution_x, s.render.resolution_y = w, h; s.render.resolution_percentage = int(os.environ.get("PC", 100)); s.render.image_settings.file_format = 'JPEG'; s.render.image_settings.quality = 93
    s.world = bpy.data.worlds.new('w'); s.world.use_nodes = True
    c = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); bpy.context.collection.objects.link(c); s.camera = c; return s
def monde(col, f): b = bpy.context.scene.world.node_tree.nodes['Background']; b.inputs[0].default_value = (*col, 1); b.inputs[1].default_value = f
def camera(loc, cible, focale=50, net=None, f=2.8, roulis=0):
    c = bpy.context.scene.camera; c.location = loc; q = (Vector(cible) - Vector(loc)).to_track_quat('-Z', 'Y'); c.rotation_euler = (q @ Euler((0, 0, roulis)).to_quaternion()).to_euler()
    c.data.lens = focale; c.data.dof.use_dof = net is not None
    if net is not None: c.data.dof.focus_distance = (Vector(net) - Vector(loc)).length; c.data.dof.aperture_fstop = f
def lampe(kind, loc, cible, e, col=(1, 1, 1), size=1.):
    d = bpy.data.lights.new('l', kind); d.energy = e; d.color = col
    if kind == 'AREA': d.size = size
    if kind == 'SUN': d.angle = size
    if kind == 'SPOT': d.spot_size = size; d.spot_blend = .5; d.shadow_soft_size = .25
    o = bpy.data.objects.new('l', d); o.location = loc; o.rotation_euler = (Vector(cible) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); bpy.context.collection.objects.link(o); return o
# ---- matières
def lin(h): return tuple(((c / 255) / 12.92 if c / 255 <= .04045 else ((c / 255 + .055) / 1.055) ** 2.4) for c in (int(h[i:i + 2], 16) for i in (1, 3, 5)))
def mat(name, col, rough=.5, metal=0, em=0, sss=0, coat=0, grain=0, gscale=30):
    if name in bpy.data.materials: return bpy.data.materials[name]
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; p = nt.nodes['Principled BSDF']; c = lin(col) if isinstance(col, str) else col
    p.inputs['Base Color'].default_value = (*c, 1); p.inputs['Roughness'].default_value = rough; p.inputs['Metallic'].default_value = metal
    if em: p.inputs['Emission Color'].default_value = (*c, 1); p.inputs['Emission Strength'].default_value = em
    if sss: p.inputs['Subsurface Weight'].default_value = sss; p.inputs['Subsurface Scale'].default_value = .05; p.inputs['Subsurface Radius'].default_value = (1, .35, .2)
    if coat: p.inputs['Coat Weight'].default_value = coat; p.inputs['Coat Roughness'].default_value = .12
    if grain:
        tc = nt.nodes.new('ShaderNodeTexCoord'); n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = gscale; n.inputs['Detail'].default_value = 5; b = nt.nodes.new('ShaderNodeBump'); b.inputs['Strength'].default_value = grain; b.inputs['Distance'].default_value = .03
        nt.links.new(tc.outputs['Object'], n.inputs['Vector']); nt.links.new(n.outputs[0], b.inputs['Height']); nt.links.new(b.outputs[0], p.inputs['Normal'])
    return m
def mimg(name, fichier, rough=.6, em=0, alpha=False):
    if name in bpy.data.materials: return bpy.data.materials[name]
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; p = nt.nodes['Principled BSDF']; t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(os.path.abspath(ASSETS + fichier), check_existing=True); t.extension = 'CLIP' if alpha else 'EXTEND'
    nt.links.new(t.outputs[0], p.inputs['Base Color']); p.inputs['Roughness'].default_value = rough
    if em: nt.links.new(t.outputs[0], p.inputs['Emission Color']); p.inputs['Emission Strength'].default_value = em
    if alpha: nt.links.new(t.outputs[1], p.inputs['Alpha'])
    return m
def bois(name, a, b, sc=3):
    if name in bpy.data.materials: return bpy.data.materials[name]
    m = mat(name, a, .55); nt = m.node_tree; p = nt.nodes['Principled BSDF']; tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (sc * .18, sc * 2.2, sc * 2.2); n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Detail'].default_value = 7; n.inputs['Scale'].default_value = 3; r = nt.nodes.new('ShaderNodeValToRGB')
    r.color_ramp.elements[0].position = .35; r.color_ramp.elements[1].position = .68; r.color_ramp.elements[0].color = (*lin(a), 1); r.color_ramp.elements[1].color = (*lin(b), 1)
    nt.links.new(tc.outputs['Object'], mp.inputs[0]); nt.links.new(mp.outputs[0], n.inputs[0]); nt.links.new(n.outputs[0], r.inputs[0]); nt.links.new(r.outputs[0], p.inputs['Base Color']); return m
def wax(name, a, b, c, sc=5):
    """tissu à pois et losanges, inspiration pagne"""
    if name in bpy.data.materials: return bpy.data.materials[name]
    m = mat(name, a, .75); nt = m.node_tree; p = nt.nodes['Principled BSDF']; tc = nt.nodes.new('ShaderNodeTexCoord'); v = nt.nodes.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value = sc; v.inputs['Randomness'].default_value = .15; r = nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.interpolation = 'CONSTANT'; e = r.color_ramp.elements
    e[0].color = (*lin(b), 1); e[1].position = .2; e[1].color = (*lin(a), 1); x = e.new(.34); x.color = (*lin(c), 1); x = e.new(.42); x.color = (*lin(a), 1)
    nt.links.new(tc.outputs['Object'], v.inputs[0]); nt.links.new(v.outputs['Distance'], r.inputs[0]); nt.links.new(r.outputs[0], p.inputs['Base Color']); return m
# ---- formes
PAR = [None]
def lie(o):
    if PAR[0]: o.parent = PAR[0]
    return o
def vide(name, loc=(0, 0, 0), rot=(0, 0, 0), sc=1, parent=None):
    o = bpy.data.objects.new(name, None); o.location = loc; o.rotation_euler = rot; o.scale = (sc,) * 3 if not hasattr(sc, '__len__') else sc; bpy.context.collection.objects.link(o)
    o.parent = parent or PAR[0]; return o
class dans:
    def __init__(s, p): s.p = p
    def __enter__(s): s.o = PAR[0]; PAR[0] = s.p
    def __exit__(s, *a): PAR[0] = s.o
def mesh(name, v, f, m, smooth=True, uv=None):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(map(float, q)) for q in v], [], [tuple(map(int, q)) for q in f]); me.update()
    if smooth: me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    if uv is not None:
        l = me.uv_layers.new(); [setattr(l.data[i], 'uv', uv[me.loops[i].vertex_index]) for i in range(len(me.loops))]
    me.materials.append(m); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); return lie(o)
def sphere(c, r, m, rot=(0, 0, 0), nu=40, nv=22, fn=None, vmin=0, vmax=1):
    """sphère (éventuellement une calotte vmin..vmax, 0 = haut) ; fn déforme les points unité"""
    a = np.arange(nu) * TAU / nu; p = np.linspace(vmin, vmax, nv) * math.pi; V = np.array([(math.sin(q) * math.cos(t), math.sin(q) * math.sin(t), math.cos(q)) for q in p for t in a])
    if fn: V = fn(V)
    r = (r,) * 3 if not hasattr(r, '__len__') else r; V = V * np.array(r)
    F = [(k * nu + j, (k + 1) * nu + j, (k + 1) * nu + (j + 1) % nu, k * nu + (j + 1) % nu) for k in range(nv - 1) for j in range(nu)]
    o = mesh('s', V, F, m); o.location = c; o.rotation_euler = rot; return o
def cr(P, n):
    P = np.asarray(P, float); Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); t = np.linspace(0, len(P) - 1 - 1e-9, n); i = t.astype(int); u = (t - i)[:, None]; a, b, c, d = Q[i], Q[i + 1], Q[i + 2], Q[i + 3]
    return .5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u ** 2 + (3 * b - a - 3 * c + d) * u ** 3)
def tube(pts, rad, m, n=18, ns=16, ry=None, rond=True):
    """tube lissé, bouts arrondis ; rad par point de contrôle"""
    rad = np.broadcast_to(rad, (len(pts),)).astype(float); ry = rad if ry is None else np.broadcast_to(ry, (len(pts),)); K = cr(np.c_[np.asarray(pts, float), rad, ry], n); P, R, Y = K[:, :3], np.maximum(K[:, 3], .001), np.maximum(K[:, 4], .001)
    if rond:
        d0 = P[0] - P[1]; d0 /= np.linalg.norm(d0) + 1e-9; d1 = P[-1] - P[-2]; d1 /= np.linalg.norm(d1) + 1e-9; q = np.array([1., .9, .7, .4]) * math.pi / 2
        A = [(P[0] + d0 * R[0] * math.sin(x), R[0] * math.cos(x) + 1e-4, Y[0] * math.cos(x) + 1e-4) for x in q]; B = [(P[-1] + d1 * R[-1] * math.sin(x), R[-1] * math.cos(x) + 1e-4, Y[-1] * math.cos(x) + 1e-4) for x in q[::-1]]
        P = np.vstack([[a[0] for a in A], P, [b[0] for b in B]]); R = np.r_[[a[1] for a in A], R, [b[1] for b in B]]; Y = np.r_[[a[2] for a in A], Y, [b[2] for b in B]]
    T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1)[:, None] + 1e-12; up = np.array([0, 1., 0]) if abs(T[len(T) // 2][1]) < .9 else np.array([1., 0, 0]); V = []; N = len(P)
    for k in range(N):
        a = np.cross(T[k], up); a /= np.linalg.norm(a) + 1e-12; b = np.cross(a, T[k]); up = b; t = np.arange(ns) * TAU / ns; V.append(P[k] + np.cos(t)[:, None] * a * R[k] + np.sin(t)[:, None] * b * Y[k])
    F = [(k * ns + j, (k + 1) * ns + j, (k + 1) * ns + (j + 1) % ns, k * ns + (j + 1) % ns) for k in range(N - 1) for j in range(ns)] + [tuple(range(ns)), tuple((N - 1) * ns + j for j in range(ns))[::-1]]
    return mesh('t', np.vstack(V), F, m)
def boite(c, d, m, b=.02, rot=(0, 0, 0)):
    x, y, z = (q / 2 for q in d); o = mesh('b', [(i, j, k) for i in (-x, x) for j in (-y, y) for k in (-z, z)], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], m, False); o.location = c; o.rotation_euler = rot
    if b: w = o.modifiers.new('b', 'BEVEL'); w.width = b; w.segments = 3
    return o
def plan(c, w, h, m, rot=(math.pi / 2, 0, 0), courbe=0):
    n = 12 if courbe else 1; V, U = [], []
    for i in range(n + 1):
        for v in (0, 1): u = i / n; V.append(((u - .5) * w, (v - .5) * h, courbe * (4 * (u - .5) ** 2))); U.append((u, v))
    o = mesh('p', V, [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(n)], m, bool(courbe), U); o.location = c; o.rotation_euler = rot; return o
def cyl(c, r, h, m, rot=(0, 0, 0), b=.02, n=64):
    a = np.arange(n) * TAU / n; V = [(r * math.cos(t), r * math.sin(t), z) for z in (-h / 2, h / 2) for t in a]; o = mesh('c', V, [(j, (j + 1) % n, n + (j + 1) % n, n + j) for j in range(n)] + [tuple(range(n))[::-1], tuple(range(n, 2 * n))], m, False); o.location = c; o.rotation_euler = rot
    if b: w = o.modifiers.new('b', 'BEVEL'); w.width = b; w.segments = 3; w.limit_method = 'ANGLE'
    return o
POL = {}
def glyphe(ch):
    """contours de la police, unis (sans recouvrement) puis triangulés"""
    if ch in POL: return POL[ch]
    from fontTools.ttLib import TTFont; from fontTools.pens.recordingPen import DecomposingRecordingPen; from shapely.geometry import Polygon; import mapbox_earcut as ec
    if '_f' not in POL: f = POL['_f'] = TTFont(ASSETS + 'display.ttf'); POL['_g'] = f.getGlyphSet(); POL['_c'] = f.getBestCmap(); POL['_u'] = f['head'].unitsPerEm
    n = POL['_c'][ord(ch)]; g = POL['_g'][n]; pen = DecomposingRecordingPen(POL['_g']); g.draw(pen); U = POL['_u']; C, c = [], []
    for op, a in pen.value:
        a = [np.array(x, float) / U for x in a if x is not None]
        if op == 'moveTo': c = [a[0]]
        elif op == 'lineTo': c.append(a[0])
        elif op == 'curveTo': p0 = c[-1]; c += [(1 - u) ** 3 * p0 + 3 * u * (1 - u) ** 2 * a[0] + 3 * u * u * (1 - u) * a[1] + u ** 3 * a[2] for u in np.linspace(0, 1, 9)[1:]]
        elif op == 'qCurveTo':
            for k in range(len(a) - 1):
                p0, q = c[-1], a[k]; e = a[-1] if k == len(a) - 2 else (a[k] + a[k + 1]) / 2; c += [(1 - u) ** 2 * p0 + 2 * u * (1 - u) * q + u * u * e for u in np.linspace(0, 1, 7)[1:]]
        elif op in ('closePath', 'endPath'): C.append(np.array(c)); c = []
    aire = lambda q: .5 * np.sum(q[:, 0] * np.roll(q[:, 1], -1) - np.roll(q[:, 0], -1) * q[:, 1]); P = None
    if C:
        sg = np.sign(aire(max(C, key=lambda q: abs(aire(q)))))
        for q in C:
            if np.sign(aire(q)) == sg: P = Polygon(q).buffer(0) if P is None else P.union(Polygon(q).buffer(0))
        for q in C:
            if np.sign(aire(q)) != sg: P = P.difference(Polygon(q).buffer(0))
    R = []
    for q in ([] if P is None else getattr(P, 'geoms', [P])):
        L = [np.array(q.exterior.coords)[:-1]] + [np.array(h.coords)[:-1] for h in q.interiors]; V = np.vstack(L); R.append((V, ec.triangulate_float64(V, np.cumsum([len(l) for l in L]).astype(np.uint32)).reshape(-1, 3), [len(l) for l in L]))
    POL[ch] = (R, g.width / U); return POL[ch]
def texte(s, c, taille, m, rot=(math.pi / 2, 0, 0), ep=.03, align='CENTER'):
    V, F, x = [], [], 0
    for ch in s:
        R, w = glyphe(ch)
        for P, T, L in R:
            b, n = len(V), len(P); P = P * taille; V += [(x + a, d, ep) for a, d in P] + [(x + a, d, -ep) for a, d in P]; F += [tuple(b + t) for t in T] + [tuple(b + n + t[::-1]) for t in T]; k = 0
            for l in L: F += [(b + k + i, b + k + (i + 1) % l, b + n + k + (i + 1) % l, b + n + k + i) for i in range(l)]; k += l
        x += w * taille
    V = [(a - x / 2, d - taille * .35, e) for a, d, e in V]; o = mesh('x', V, F, m, False); o.location = c; o.rotation_euler = rot; return o
# ---- personnage
def perso(P):
    """P : dict(loc, rotz, ech, peau, cheveux='court'|'casquette'|'afro', haut (matière), bas (matière), barbe,
       tete=(tangage, roulis, lacet), corps=(penche, incline), yeux=(x, z), paup 0..1, sourcils=(int, ext), sourire -1..1, ouvre 0..1, mg, md = mains (x,y,z), doigts_g/d nombre de doigts levés ou None)"""
    g = P.get
    pe = mat('peau' + g('peau', '#6B3F28'), g('peau', '#6B3F28'), .42, sss=.18, coat=.12); pf = mat('levre' + g('peau', '#6B3F28'), g('levre', '#5A2A22'), .35, coat=.3)
    bl = mat('oeil', '#F4F1EA', .18, coat=1); ir = mat('iris', '#2A140A', .15, coat=1); no = mat('noir', '#0B0807', .3, coat=.6); ch = mat('cheveux', '#120C0A', .95, grain=1, gscale=26); de = mat('dents', '#F6F2E8', .3)
    R = vide('P', g('loc', (0, 0, 0)), (0, 0, g('rotz', 0)), g('ech', 1))
    with dans(R):
        if g('robe'):
            tube([(0, 0, 1.12), (0, 0, .9), (0, .01, .6), (0, .02, .25), (0, .02, .06)], [.27, .39, .44, .5, .55], g('bas'), 26, 48, [.22, .3, .35, .41, .46], rond=False); tube([(.55 * math.sin(t), .02 - .46 * math.cos(t), .09) for t in np.linspace(0, TAU, 25)], .03, mat('orT', '#FFB52E', .22, .85), 60, 8, rond=False)
        elif g('jambes', True):
            for s in (-1, 1):
                f = g('pieds', {}).get(s, (s * .2, 0, 0)); tube([(s * .17, 0, .95), (s * .19 + (f[0] - s * .2) * .4, -.03 + f[1] * .4, .55), (f[0], f[1], f[2] + .14)], [.19, .16, .13], g('bas') or mat('jean', '#22304F', .8), 14)
                sphere((f[0], f[1] - .1, f[2] + .07), (.13, .25, .1), mat('chaussure', '#F2F2F2', .5))
        pen, inc = g('corps', (0, 0)); B = vide('B', (0, 0, .95), (pen, inc, 0))
        with dans(B):
            if g('robe'): tube([(0, 0, .02), (0, 0, .15), (0, -.02, .5), (0, .0, .74), (0, 0, .86)], [.31, .275, .355, .33, .16], g('haut'), 26, 32, [.25, .215, .275, .21, .14], rond=False); tube([(.292 * math.sin(t), -.235 * math.cos(t), .1) for t in np.linspace(0, TAU, 21)], .035, mat('orT', '#FFB52E', .22, .85), 50, 8, rond=False)
            else: tube([(0, 0, -.1), (0, 0, .15), (0, .0, .5), (0, .0, .74), (0, 0, .86)], [.385, .385, .4, .36, .17], g('haut'), 26, 32, [.285, .29, .27, .22, .15], rond=False); tube([(0, 0, -.3), (0, 0, -.06)], [.35, .375], g('bas') or mat('jean', '#22304F', .8), 8, 32, [.26, .275])
            tube([(0, 0, .78), (0, -.01, 1.0)], [.13, .125], pe, 8)
            if g('col'): tube([(.17 * math.sin(t), -.15 * math.cos(t) - .0, .86 + .03 * math.cos(2 * t)) for t in np.linspace(-math.pi, math.pi, 13)], .035, g('col'), 40, 10, rond=False)
            for s, k in ((-1, 'mg'), (1, 'md')):
                S = np.array([s * .35, 0, .68]); H = np.array(g(k, (s * .55, -.1, .0)), float); d = H - S; L = np.linalg.norm(d); a, b = .42, .42
                if L > a + b - .01: H = S + d / L * (a + b - .01); d = H - S; L = a + b - .01
                x = (a * a - b * b + L * L) / (2 * L); h = math.sqrt(max(a * a - x * x, 1e-5)); dv = d / L; pole = np.array(g(k + '_coude', (s * .8, .35, -.7)), float); pole -= dv * pole.dot(dv); pole /= np.linalg.norm(pole) + 1e-9; E = S + dv * x + pole * h
                tube([S + (-s * .06, 0, .02), S * .55 + E * .45, S * .15 + E * .85], [.145, .135, .145], g('haut'), 12, 20); tube([S * .3 + E * .7, E, E * .5 + H * .5, H], [.085, .088, .078, .062], pe, 18)
                w = H - E; w /= np.linalg.norm(w) + 1e-9; c = np.array(g(k + '_paume', (0, -1, 0)), float); c -= w * c.dot(w); c /= np.linalg.norm(c) + 1e-9; q = np.cross(w, c)
                C = H + w * .09; tube([H, C, C + w * .05], [.06, .085, .078], pe, 10, 16, [.05, .05, .045]); lv = g(k + '_doigts')
                for i in range(4):
                    o = C + w * .05 + q * (i - 1.5) * .042; plie = (lv is not None and i not in lv); r = .024
                    if plie: tube([o, o + w * .04 + c * .03, o + w * .01 + c * .085], r, pe, 8, 10)
                    else: tube([o, o + w * .07 + q * (i - 1.5) * .012, o + w * .135 + q * (i - 1.5) * .022 + c * .015], [r, r, r * .85], pe, 8, 10)
                j = -1 if (np.array([-s, 0, 0]) @ q) > 0 else 1; o = C - q * j * .07 - w * .02
                tube([o, o - q * j * .05 + w * .035, o - q * j * .06 + w * .09], [.028, .027, .022], pe, 8, 10)
            T = vide('T', (0, -.02, .98), g('tete', (0, 0, 0)))
            with dans(T):
                def crane(V):
                    V = V.copy(); z = V[:, 2]; k = np.clip(-z, 0, 1); V[:, 0] *= 1 - .2 * k ** 1.5; V[:, 1] *= 1 - .1 * k; V[:, 1] -= .1 * k; V[:, 1] += np.where(V[:, 1] > 0, .1 * V[:, 1], 0); return V
                ct = np.array([0, 0, .42]); sphere(ct, (.4, .41, .47), pe, fn=crane, nu=56, nv=32)
                for s in (-1, 1): sphere((s * .4, .03, .4), (.05, .085, .11), pe, (0, s * .2, 0))
                sphere((0, -.425, .33), (.062, .06, .055), pe); [sphere((s * .055, -.4, .315), (.042, .042, .036), pe) for s in (-1, 1)]; tube([(0, -.385, .46), (0, -.42, .37)], [.028, .045], pe, 8)
                hc = g('cheveux', 'court'); ex, ez = g('yeux', (0, 0)); pp = g('paup', .0)
                fb = .55 if hc == 'tresses' else 1
                for s in (-1, 1):
                    c = np.array([s * .155, -.325, .47]); sphere(c, .1, bl)
                    a, b = ex * .5, ez * .4; dd = np.array([math.sin(a), -math.cos(a) * math.cos(b), math.sin(b)]); rt = Vector(dd).to_track_quat('Z', 'Y').to_euler()
                    sphere(c, .1035, ir, rt, vmax=.2, nv=8); sphere(c, .105, no, rt, vmax=.1, nv=6)
                    v = Vector((-.3 + a, -1, .45)).normalized(); sphere(c + dd * .1 + np.array([-.02, -.004, .024]), .012, mat('reflet', '#FFFFFF', .1, em=2), nu=10, nv=6)
                    sphere(c, .108, pe, (math.radians(-62 + 78 * pp), 0, 0), vmax=.5, nv=12); sphere(c, .107, pe, (math.radians(180 + 50 - 28 * pp - 18 * max(0, g('sourire', 0))), 0, 0), vmax=.5, nv=12)
                    if hc == 'tresses':   # cils
                        an = math.radians(-62 + 78 * pp); cs, sn = math.cos(an), math.sin(an); arc_ = [c + .112 * np.array([math.cos(t), math.sin(t) * cs, math.sin(t) * sn]) for t in np.linspace(math.radians(188), math.radians(352), 13)]; tube(arc_, .011, no, 24, 8)
                        for k in (0, 1, 2): e_ = arc_[1 + k] if s < 0 else arc_[-2 - k]; tube([e_, e_ + np.array([s * (.05 - .012 * k), -.02, .03 + .008 * k])], [.009, .003], no, 5, 6)
                    si, se = g('sourcils', (0, 0)); si, se = (si, se) if hc != 'casquette' else (min(si, .3), min(se, .1)); tube([(s * .06, -.41, .605 + .05 * si), (s * .15, -.405, .635 + .05 * (si + se) / 2 + .012), (s * .255, -.335, .605 + .05 * se)], [.02 * fb, .026 * fb, .012 * fb], ch, 14, 10)
                so, ou = g('sourire', 0), g('ouvre', 0); larg = .13 + .035 * abs(so) - .035 * ou * (so < .2); X = np.linspace(-1, 1, 9)
                def arc(k, dz): return [(x * larg, -.405 + .085 * x * x + (.0), .19 + dz * (1 - x * x) + so * .06 * (x * x - .4)) for x in X]
                hh = .02 + .1 * ou
                if ou > .05:
                    sphere((0, -.36, .19 - so * .02), (larg * (.74 if hc == 'tresses' else .97), .055, hh * .85), mat('bouche', '#1A0303', .7), nu=28, nv=14)
                    if ou > .3: sphere((0, -.385, .19 + hh * .2 - so * .024), (larg * .74, .04, hh * .26), de, nu=24, nv=10)
                tube(arc(0, hh * .62), [.006, .018, .022, .022, .02, .022, .022, .018, .006], pf, 26, 10); tube(arc(0, -hh * .8), [.006, .02, .026, .028, .028, .028, .026, .02, .006], pf, 26, 10)
                if hc in ('court', 'afro'):
                    e = .025 if hc == 'court' else .13
                    def cal(V): V = crane(V); return V
                    sphere(ct + (0, .035, .025), (.4 + e, .41 + e, .47 + e), ch, (math.radians(-22), 0, 0), fn=cal, vmax=.47, nv=20)
                elif hc == 'tresses': tresses(P, ch, crane, ct)
                else:
                    cq = mat('casq', '#15161B', .8, grain=.4, gscale=60); sphere(ct + (0, .02, .06), (.43, .45, .45), cq, (math.radians(-20), 0, 0), fn=crane, vmax=.47, nv=20)
                    tube([(.43 * math.sin(t), .02 - .44 * math.cos(t), .64 - .2 * (1 - math.cos(t)) / 2) for t in np.linspace(-math.pi, math.pi, 17)], .022, cq, 48, 10, ry=.03, rond=False)
                    o = sphere((0, .52, .47), (.27, .25, .035), cq, (math.radians(-18), 0, 0)); sphere((0, .17, .955), .025, cq)
                if g('barbe'):
                    tube([(-.075, -.355, .045), (0, -.385, .03), (.075, -.355, .045)], [.018, .036, .018], ch, 12, 10)
                    tube([(-.1, -.4, .243), (0, -.425, .256), (.1, -.4, .243)], [.006, .012, .006], ch, 12, 8)
    return R
def tresses(P, ch, crane, ct):
    """longues tresses plaquées puis libres, avec perles dorées ; P['vent'] = balancement (x, y), P['couronne'] = True"""
    vx, vy = P.get('vent', (0, 0)); m_or = mat('orT', '#FFB52E', .22, .85); fil = mat('fil', '#1B110D', .7, coat=.15); acc = mat('mecheT', P.get('meche', '#7A3B1E'), .7, coat=.15)
    sphere(ct + (0, .04, .03), (.415, .425, .485), ch, (math.radians(-30), 0, 0), fn=crane, vmax=.47, nv=20)
    def natte(pts, r, m, bout=False, n=54):
        K = cr(pts, n); o = tube([tuple(q) for q in K], [r * (1 + .3 * abs(math.sin(i * math.pi / 3))) * (1 - .35 * i / n) for i in range(n)], m, n * 2, 8)
        if bout: [sphere(tuple(K[-1 - j * 4]), r * 1.35, m_or, nu=12, nv=8) for j in (0, 1)]
    for i in range(9):   # nattes collées, du front vers l'arrière
        x = (i - 4) / 4; w = .36 * x; pts = []
        for a in np.linspace(math.radians(40), math.radians(-35), 7):
            k = math.sqrt(max(.02, 1 - (w / .43) ** 2)); pts.append((w, .04 - .445 * k * math.sin(a), .455 + .505 * k * math.cos(a)))
        natte(pts, .034, fil if i % 4 != 1 else acc, n=36)
    rg = np.random.default_rng(3)
    for i in range(26):   # tresses libres, d'une oreille à l'autre par l'arrière
        u = i / 25 * 2 - 1; a = u * math.radians(112); L = 1.28 + .16 * rg.random(); c = abs(u); dev = c > .84; sx = math.sin(a); X, Y = .42 * sx, .05 + .40 * math.cos(a); z0 = .5 + .08 * rg.random()
        av = -.34 if dev else .06 * math.cos(a); ex = (.07 if dev else .1) * sx; pts = []
        for q in np.linspace(0, 1, 6): pts.append((X + ex * math.sin(q * 2.4) + vx * q * q, Y + av * min(1, q * 1.7) + vy * q * q + .02 * math.sin(i * 2 + q * 6), z0 - L * q * (1 - .1 * (abs(vx) + abs(vy)) * q)))
        natte(pts, .036, acc if i % 5 == 2 else fil, True)
    for s in (-1, 1): tube([(s * .425 + .06 * math.sin(t), .0, .25 + .075 * math.cos(t)) for t in np.linspace(0, TAU, 15)], .011, m_or, 40, 8, rond=False)
def couronne(loc, rot=(0, 0, 0), sc=1):
    m = mat('orC2', '#FFB42A', .2, .92); ru = mat('rubis', '#0F8A53', .1, coat=1); C = vide('Cr', loc, rot, sc)
    with dans(C):
        n = 80; h = lambda a: .19 + .2 * abs(math.cos(a * 4)) ** 3; V, F = [], []
        for r0 in (.40, .372):
            for a in np.arange(n) * TAU / n:
                for z, k in ((0, 1), (h(a), 1.13)): V.append((r0 * k * math.sin(a), -r0 * k * math.cos(a), z))
        for j in range(n):
            a, b = 2 * j, 2 * ((j + 1) % n); o = 2 * n; F += [(a, b, b + 1, a + 1), (a + o + 1, b + o + 1, b + o, a + o), (a + 1, b + 1, b + o + 1, a + o + 1), (a, a + o, b + o, b)]
        mesh('cour', V, F, m, False); [tube([(.402 * k * math.sin(t), -.402 * k * math.cos(t), z) for t in np.linspace(0, TAU, 25)], .026, m, 80, 10, rond=False) for z, k in ((.01, 1), (.12, 1.035))]
        for i in range(8): a = i * TAU / 8; sphere((.455 * math.sin(a), -.455 * math.cos(a), .42), .045, m, nu=16, nv=10); sphere((.42 * math.sin(a + .39), -.42 * math.cos(a + .39), .065), .036, ru, nu=14, nv=8)
    return C
def purge(garde):
    """supprime tout ce qui a été créé depuis « garde » (objets animés d'une image à l'autre)"""
    for o in list(bpy.data.objects):
        if o.name not in garde:
            d = o.data; bpy.data.objects.remove(o)
            if d and d.users == 0: (bpy.data.meshes if isinstance(d, bpy.types.Mesh) else bpy.data.curves if isinstance(d, bpy.types.Curve) else bpy.data.lights).remove(d)
def noms(): return {o.name for o in bpy.data.objects}
def kf(t, *k, ease=True):
    """clés (t, valeur|tuple)"""
    if t <= k[0][0]: return k[0][1]
    for (a, x), (b, y) in zip(k, k[1:]):
        if t < b:
            u = (t - a) / (b - a); u = u * u * (3 - 2 * u) if ease else u; return tuple(np.array(x) + (np.array(y) - np.array(x)) * u) if hasattr(x, '__len__') else x + (y - x) * u
    return k[-1][1]
def rebond(t, w=9, d=6): return 1 - math.exp(-d * t) * math.cos(w * t) if t > 0 else 0
