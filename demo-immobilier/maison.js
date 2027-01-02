// Maison 3D : une seule scène, déplacée d'un cadre à l'autre. Maison.montre(cadre, bien, {etape, pluie, coupure, nuit})
const Maison = (() => {
  if (!window.THREE) return null;
  const T = THREE, calme = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let ren; try { ren = new T.WebGLRenderer({ antialias: true, alpha: true }); } catch { return null; }
  ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFSoftShadowMap;
  const sc = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, .1, 200), hemi = new T.HemisphereLight(0xffffff, 0xb0603a, .75), sol = new T.DirectionalLight(0xfff2d8, .85);
  sol.position.set(9, 15, 8); sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024); Object.assign(sol.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, far: 45 }); sol.shadow.bias = -.0015; sol.shadow.normalBias = .03; sc.add(hemi, sol);
  const lune = new T.DirectionalLight(0x8fa4ff, 0); lune.position.set(-8, 10, 6); const lampe = new T.PointLight(0xffc46b, 0, 11); lampe.position.set(0, 2.2, 4.4); sc.add(lune, lampe);
  // pluie
  const NB = 420, pp = new Float32Array(NB * 6), pg = new T.BufferGeometry(); for (let i = 0; i < NB; i++) { const x = (Math.random() - .5) * 15, y = Math.random() * 11, z = (Math.random() - .5) * 15; pp.set([x, y, z, x - .05, y + .5, z], i * 6); }
  pg.setAttribute('position', new T.BufferAttribute(pp, 3)); const gouttes = new T.LineSegments(pg, new T.LineBasicMaterial({ color: 0x3f7fd0, transparent: true, opacity: .75 })); gouttes.visible = false; sc.add(gouttes);
  let G, M, hote, bien, o = {}, a = .62, vise = null, tourne = true, eau = 0, obs, visible = true;
  const L = (c, x = {}) => new T.MeshLambertMaterial({ color: c, ...x });
  function bloc(w, h, d, m, x, y, z, p = G) { const e = new T.Mesh(new T.BoxGeometry(w, h, d), m); e.position.set(x, y + h / 2, z); e.castShadow = e.receiveShadow = true; p.add(e); return e; }
  function cyl(r, R, h, m, x, y, z, n = 14) { const e = new T.Mesh(new T.CylinderGeometry(r, R, h, n), m); e.position.set(x, y + h / 2, z); e.castShadow = true; G.add(e); return e; }
  function arbre(x, z, s, k) {
    if (k) { // palmier
      cyl(.07 * s, .12 * s, 2.5 * s, L('#8a5a3a'), x, 0, z, 8);
      for (let i = 0; i < 9; i++) { const g = new T.Group(), v = []; for (let j = 0; j < 6; j++) { const u = j / 5; v.push([u * 1.35 * s, (.38 * Math.sin(u * 2.3) - .62 * u * u) * s, .2 * s * Math.sin(Math.PI * Math.min(1, u * .85 + .15))]); }
        const P = [], I = []; v.forEach(([X, Y, Z], j) => { P.push(X, Y, -Z, X, Y + .05 * s, 0, X, Y, Z); if (j) { const b = j * 3; I.push(b - 3, b, b - 2, b - 2, b, b + 1, b - 2, b + 1, b - 1, b - 1, b + 1, b + 2); } });
        const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(P, 3)); q.setIndex(I); q.computeVertexNormals(); const f = new T.Mesh(q, L(i % 2 ? '#2f9a57' : '#45b368', { side: T.DoubleSide })); f.castShadow = true; g.add(f); g.position.set(x, 2.5 * s, z); g.rotation.y = i * .698; G.add(g); }
    } else { cyl(.1 * s, .16 * s, 1.2 * s, L('#7a4c32'), x, 0, z, 8); [[0, 1.75, 0, .8], [.5, 1.5, .2, .55], [-.45, 1.55, -.15, .58], [.05, 2.25, -.1, .5]].forEach(([X, Y, Z, r], i) => { const f = new T.Mesh(new T.IcosahedronGeometry(r * s, 1), L(i % 2 ? '#3aa35c' : '#2c8a4d', { flatShading: true })); f.position.set(x + X * s, Y * s, z + Z * s); f.castShadow = true; G.add(f); }); for (let i = 0; i < 6; i++) { const f = new T.Mesh(new T.SphereGeometry(.08 * s, 8, 6), L('#ff9c2a')); f.position.set(x + .75 * s * Math.cos(i * 1.1), (1.35 + .2 * (i % 3)) * s, z + .72 * s * Math.sin(i * 1.1)); G.add(f); } }
  }
  // appartement meublé vu sans le toit
  function interieur() {
    const b = bien, c = L(b.c === '#ffffff' ? '#fbe3d2' : b.c || '#fbe3d2'), bl = L('#fff8ec'), bo = L('#a8683f'), te = L(b.p || '#1f6a8a'), gr = L('#6a5a70'), ma = L('#ffc629');
    M = { vitre: L('#9fd8ea', { emissive: '#000' }), lampe: L('#fff3cf', { emissive: '#000' }), eau: L('#3d7fb8'), tele: L('#16101c', { emissive: '#000' }) }; M.nappe = new T.Mesh(new T.BoxGeometry(1, 1, 1), M.eau); M.nappe.visible = false; G.add(M.nappe); lampe.position.set(-2.2, 2.6, .6);
    bloc(11, .3, 8, L('#a8492c'), 0, -.36, 0); bloc(10.6, .06, 7.6, L('#d9a877'), 0, -.06, 0); for (let i = 1; i < 12; i++) bloc(5.9, .004, .03, L('#c08d5e'), -2.3, 0, -3.8 + i * .63);
    bloc(4.5, .02, 4.3, L('#c9b6ea'), 2.95, 0, -1.6); bloc(4.5, .02, 3, L('#d7eef2'), 2.95, 0, 2.2);
    const h = 1.15; bloc(10.9, h, .16, c, 0, 0, -3.85); bloc(.16, h, 7.7, c, -5.35, 0, 0); bloc(.16, h, 7.7, c, 5.35, 0, 0); bloc(4.1, h * .45, .16, c, -3.3, 0, 3.85); bloc(5.1, h * .45, .16, c, 2.75, 0, 3.85); bloc(.12, h, 3.1, c, .7, 0, -2.3); bloc(.12, h, 2, c, .7, 0, 2.85); bloc(3.3, h, .12, c, 3.65, 0, .62);
    for (const [x, z, w, d] of [[0, -3.85, 11, .22], [-5.35, 0, .22, 7.8], [5.35, 0, .22, 7.8]]) bloc(w, .05, d, bl, x, h, z); for (const x of [-3.2, 3.2]) { bloc(1.7, .7, .2, bl, x, .36, -3.84); bloc(1.5, .58, .24, M.vitre, x, .42, -3.84); }
    // salon
    bloc(3.3, .02, 2.3, te, -2.6, .01, .2); bloc(2.6, .34, .9, te, -2.6, .06, 1.35); bloc(2.6, .5, .26, te, -2.6, .36, 1.72); for (const s of [-1, 1]) bloc(.26, .3, .9, te, -2.6 + s * 1.3, .38, 1.35); bloc(.5, .34, .16, ma, -3.3, .42, 1.48); bloc(.5, .34, .16, L('#d3213a'), -1.95, .42, 1.48); bloc(1.3, .09, .7, bo, -2.6, .34, .2); for (const s of [-1, 1]) bloc(.08, .34, .6, bo, -2.6 + s * .5, 0, .2); bloc(.3, .05, .22, bl, -2.4, .43, .2);
    bloc(2.3, .36, .45, bo, -2.6, 0, -1.35); bloc(1.9, 1, .07, M.tele, -2.6, .42, -1.35); bloc(.07, 1, .07, gr, -2.6, .3, -1.42);
    cyl(.2, .26, .05, gr, -4.7, 0, 1.6); cyl(.03, .03, 1.5, gr, -4.7, 0, 1.6, 8); cyl(.2, .34, .42, M.lampe, -4.7, 1.4, 1.6, 20);
    // cuisine
    bloc(4, .72, .62, bl, -3, 0, -3.4); bloc(4.05, .07, .68, gr, -3, .72, -3.4); bloc(.72, .03, .46, L('#1b1422'), -3.7, .79, -3.4); for (const s of [-1, 1]) cyl(.12, .12, .02, L('#d3213a'), -3.7 + s * .18, .82, -3.4); cyl(.16, .14, .2, L('#9aa4b2'), -3.52, .84, -3.4); bloc(.66, .03, .42, L('#9aa4b2'), -2.3, .79, -3.4); bloc(.78, 1.7, .7, L('#dfe6ee'), -.45, 0, -3.35); bloc(.04, .5, .05, gr, -.72, .85, -2.98);
    // repas
    cyl(.62, .62, .07, bo, -.75, .68, -.9, 30); cyl(.08, .2, .68, bo, -.75, 0, -.9); for (const [x, z] of [[-1.6, -.9], [-.75, -1.75], [-.75, -.05]]) { bloc(.44, .08, .44, ma, x, .4, z); for (const s of [-1, 1]) for (const q of [-1, 1]) bloc(.05, .4, .05, bo, x + s * .17, 0, z + q * .17); }
    // chambre
    bloc(2.1, .3, 2.5, bo, 3.2, 0, -2.3); bloc(2, .22, 2.4, bl, 3.2, .3, -2.3); bloc(2.04, .1, 1.45, te, 3.2, .46, -1.8); bloc(2.3, 1, .14, bo, 3.2, 0, -3.62); for (const s of [-1, 1]) { bloc(.75, .17, .42, L('#fff'), 3.2 + s * .48, .52, -3.15); bloc(.45, .42, .42, bo, 3.2 + s * 1.42, 0, -3.35); cyl(.1, .17, .24, M.lampe, 3.2 + s * 1.42, .52, -3.35); } bloc(.55, 1.6, 1.5, bl, 4.95, 0, -.35); bloc(.04, 1.5, .03, gr, 4.66, .05, -.35);
    // salle d'eau
    bloc(1.5, .1, 1.5, bl, 4.5, 0, 2.95); bloc(.05, 1.3, 1.5, L('#bfe6ef', { transparent: true, opacity: .55 }), 3.75, .1, 2.95); cyl(.03, .03, 1.5, gr, 5.1, 0, 3.4, 8); cyl(.2, .2, .04, gr, 4.95, 1.5, 3.3); bloc(.4, .36, .55, bl, 2.5, 0, 3.3); bloc(.42, .5, .18, bl, 2.5, .3, 3.62); bloc(.9, .62, .5, bo, 1.6, 0, 1); cyl(.27, .2, .12, bl, 1.6, .62, 1, 20);
    cyl(.2, .15, .34, L('#d3213a'), -4.8, 0, -1.7); for (let i = 0; i < 7; i++) { const f = new T.Mesh(new T.SphereGeometry(.3, 8, 6), L(i % 2 ? '#3aa35c' : '#57c07a')); f.scale.set(.35, 1.2, .5); f.position.set(-4.8 + .22 * Math.cos(i), .72, -1.7 + .22 * Math.sin(i)); f.rotation.set(.5 * Math.sin(i), 0, -.5 * Math.cos(i)); f.castShadow = true; G.add(f); }
    if (b.eq?.includes('Climatisation')) for (const x of [-1, 4.6]) { bloc(1, .3, .26, L('#fff'), x, 1.22, -3.72); bloc(.8, .04, .03, L('#4cc3e8'), x, 1.28, -3.58); }
  }
  function construire() {
    if (G) { sc.remove(G); G.traverse((e) => { e.geometry?.dispose(); e.material?.dispose?.(); }); }
    G = new T.Group(); sc.add(G); if (o.dedans) return interieur(); const b = bien, E = o.etape ?? 5, w = b.w || 4.4, d = b.d || 3.4, n = b.niv || 1, H = 1.45, ter = b.k === 'terrain' && o.etape == null, fini = E >= 4;
    M = { vitre: L('#9fd8ea', { emissive: '#000000' }), lampe: L('#fff3cf', { emissive: '#000000' }), eau: L('#3d7fb8', { transparent: true, opacity: .78 }) };
    // le sol : un morceau de quartier
    bloc(13, .5, 11, L('#a8492c'), 0, -.56, 0); bloc(13, .08, 8.4, L(ter || E < 5 ? '#c96a43' : '#68b26b'), 0, -.07, -1.3); bloc(13, .1, 2.4, L(b.route ? '#4b4453' : '#cf7549'), 0, -.07, 4.1);
    if (b.route) for (let i = -2; i <= 2; i++) bloc(1.1, .02, .09, L('#fff'), i * 2.5, .03, 4.1); else for (let i = 0; i < 9; i++) { const q = cyl(.2, .26, .03, L('#a95535'), -5.5 + i * 1.35, .02, 3.5 + (i * 7 % 4) * .36, 9); q.scale.z = .6; }
    bloc(13, .16, .22, L('#d9cfdc'), 0, -.07, 2.86);
    M.nappe = new T.Mesh(new T.BoxGeometry(12.9, 1, 10.9), M.eau); M.nappe.visible = false; G.add(M.nappe);
    if (ter) { // parcelle bornée
      const P = [[-4.2, -4.6], [4, -4.9], [4.5, 1.9], [-4, 2.1]]; P.forEach(([x, z], i) => { bloc(.3, .6, .3, L('#fff'), x, 0, z); bloc(.32, .14, .32, L('#d3213a'), x, .6, z); const [X, Z] = P[(i + 1) % 4], l = Math.hypot(X - x, Z - z); for (let j = 0; j < 12; j++) { const u = (j + .5) / 12, e = bloc(l / 22, .05, .09, L('#ffc629'), x + (X - x) * u, .3, z + (Z - z) * u); e.rotation.y = -Math.atan2(Z - z, X - x); } });
      bloc(.1, 1.5, .1, L('#7a4c32'), -.5, 0, .8); bloc(.1, 1.5, .1, L('#7a4c32'), .9, 0, .8); bloc(2, .95, .09, L('#fff'), .2, 1.05, .86); bloc(1.7, .14, .02, L('#d3213a'), .2, 1.6, .92); bloc(1.2, .09, .02, L('#2b1230'), .2, 1.36, .92); for (let i = 0; i < 26; i++) { const g = new T.Mesh(new T.ConeGeometry(.1, .45, 5), L(i % 2 ? '#3aa35c' : '#5fb864')); g.position.set(-3.6 + (i * 37 % 73) / 10, .2, -4.2 + (i * 53 % 57) / 10); G.add(g); } arbre(-2.6, -3, 1.1); arbre(5.5, -3.7, 1, 1); arbre(3, -3.4, .7); return;
    }
    const mur = L(E < 4 ? '#b7aab0' : b.c || '#ffffff'), bord = L(E < 4 ? '#9d9197' : '#fff8ec'), pro = -1.2;
    if (E === 0) { [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].forEach(([x, z]) => { bloc(.1, .7, .1, L('#fff'), x, 0, z + pro); bloc(.12, .15, .12, L('#d3213a'), x, .7, z + pro); }); [[w, .03, 0, -d / 2], [w, .03, 0, d / 2], [.03, d, -w / 2, 0], [.03, d, w / 2, 0]].forEach(([x, z, X, Z]) => bloc(x, .03, z, L('#ffc629'), X, .5, Z + pro)); const t = new T.Mesh(new T.ConeGeometry(.9, .8, 9), L('#8f3c22', { flatShading: true })); t.position.set(4, .4, 1); t.castShadow = true; G.add(t); return; }
    bloc(w + .5, .26, d + .5, L('#cfc4cb'), 0, 0, pro); if (E === 1) { for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 2; k++) cyl(.022, .022, .8, L('#6a5a60'), -w / 2 + .1 + i * (w - .2) / 3 + k * .1, .26, pro - d / 2 + .1 + j * (d - .2) / 2, 6); for (let i = 0; i < 12; i++) bloc(.5, .22, .25, L('#a99ca3'), 4.3 + (i % 3) * .52, Math.floor(i / 6) * .23, .4 + (Math.floor(i / 3) % 2) * .3); return; }
    for (let e = 0; e < n; e++) {
      const y = .26 + e * (H + .12); bloc(w, H, d, mur, 0, y, pro); if (e < n - 1 || b.toit === 'dalle') bloc(w + .22, .12, d + .22, bord, 0, y + H, pro);
      const nb = Math.max(2, Math.round(w / 1.5)), z = pro + d / 2;
      for (let i = 0; i < nb; i++) { const x = -w / 2 + w * (i + .5) / nb, porte = e === 0 && i === (nb >> 1); if (E < 4) { bloc(porte ? .62 : .7, porte ? 1.1 : .66, .03, L('#4a3b42'), x, y + (porte ? 0 : .45), z); continue; }
        if (porte) { bloc(.74, 1.18, .06, bord, x, y, z); bloc(.6, 1.1, .1, L(b.p || '#7b2d3b'), x, y, z); bloc(.05, .05, .05, L('#ffc629'), x + .2, y + .52, z + .06); bloc(1.2, .08, .7, L(b.p || '#7b2d3b'), x, y + 1.22, z + .3); bloc(1.1, .12, .5, L('#cfc4cb'), x, 0, z + .5); continue; }
        bloc(.86, .8, .05, bord, x, y + .38, z); bloc(.72, .66, .07, M.vitre, x, y + .45, z); bloc(.04, .66, .1, bord, x, y + .45, z); for (let k = 1; k < 4; k++) bloc(.72, .02, .12, L('#5a4460'), x, y + .45 + k * .165, z + .01);
        if (e > 0) { bloc(1.15, .08, .55, bord, x, y - .04, z + .27); bloc(1.15, .04, .04, L('#5a4460'), x, y + .36, z + .52); for (let k = 0; k < 6; k++) bloc(.03, .36, .03, L('#5a4460'), x - .55 + k * .22, y + .02, z + .52); } }
      if (E >= 4) for (const s of [-1, 1]) for (const q of [-.7, .7]) { bloc(.05, .8, .8, bord, s * w / 2, y + .38, pro + q); bloc(.07, .66, .66, M.vitre, s * w / 2, y + .45, pro + q); }
    }
    const h = .26 + n * (H + .12) - .12; if (E < 3) { for (let i = 0; i < 4; i++) cyl(.03, .03, h + .5, L('#c89b52'), -w / 2 + i * w / 3, 0, pro + d / 2 + .5, 6); bloc(w + .2, .05, .5, L('#c89b52'), 0, h * .55, pro + d / 2 + .45); return; }
    const toit = L(b.ct || '#c4362f', { flatShading: true }); let haut = h + .12;
    if (b.toit === 'dalle') { for (const s of [-1, 1]) { bloc(.1, .3, d + .22, bord, s * (w / 2 + .06), haut, pro); bloc(w + .22, .3, .1, bord, 0, haut, pro + s * (d / 2 + .06)); } }
    else { const R = (w + .9) / 2, D = (d + .9) / 2, t = 1.15, r = Math.max(0, R - D), P = [-R, 0, D, R, 0, D, R, 0, -D, -R, 0, -D, -r, t, 0, r, t, 0], g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex([0, 1, 5, 0, 5, 4, 1, 2, 5, 2, 3, 4, 2, 4, 5, 3, 0, 4, 0, 2, 1, 0, 3, 2]); const q = g.toNonIndexed(); q.computeVertexNormals(); const e = new T.Mesh(q, toit); e.position.set(0, h, pro); e.castShadow = true; G.add(e); haut = h + .5; }
    if (b.solaire) for (let i = 0; i < 3; i++) { const e = bloc(.85, .05, .95, L('#1f3f86'), -w / 4 + i * .95 - .3, haut + (b.toit === 'dalle' ? .1 : -.02), pro + (b.toit === 'dalle' ? 0 : d / 4 + .1)); e.rotation.x = b.toit === 'dalle' ? .35 : .56; }
    if (!fini) return;
    if (b.forage) { for (const [x, z] of [[-.4, -.4], [.4, -.4], [.4, .4], [-.4, .4]]) bloc(.09, 2.1, .09, L('#8d7f93'), 4.9 + x, 0, -3.6 + z); bloc(1.1, .08, 1.1, L('#8d7f93'), 4.9, 2.1, -3.6); cyl(.48, .48, 1, L('#2c6fc0'), 4.9, 2.18, -3.6, 20); cyl(.14, .5, .18, L('#2560a8'), 4.9, 3.18, -3.6, 20); }
    if (b.groupe) { bloc(.95, .6, .6, L('#ffc629'), -4.7, .08, -2.6); bloc(.3, .3, .03, L('#2b1230'), -4.8, .22, -2.29); cyl(.05, .05, .35, L('#5a4460'), -4.4, .66, -2.6); }
    if (b.piscine) { bloc(3, .1, 1.5, L('#f4ead9'), 3.3, 0, 1.5); bloc(2.6, .04, 1.1, L('#35b6d6'), 3.3, .09, 1.5); }
    // lampadaire
    cyl(.05, .07, 3, L('#6a5a70'), -5.7, 0, 3); bloc(.7, .07, .12, L('#6a5a70'), -5.4, 2.96, 3); bloc(.34, .08, .18, M.lampe, -5.15, 2.88, 3); lampe.position.set(-4.8, 2.5, 3.3);
    if (E >= 5) {
      if (!b.nu) { const c = L(b.c2 || '#fff8ec'); bloc(4, .85, .14, c, -4.3, 0, 2.5); bloc(4.1, .08, .2, L('#d9cfdc'), -4.3, .85, 2.5); bloc(4, .85, .14, c, 4.3, 0, 2.5); bloc(4.1, .08, .2, L('#d9cfdc'), 4.3, .85, 2.5); for (const s of [-1, 1]) { bloc(.3, 1.15, .3, L('#d9cfdc'), s * 2.2, 0, 2.5); bloc(.14, .85, 7.9, c, s * 6.3, 0, -1.4); } bloc(13, .85, .14, c, 0, 0, -5.35); for (let i = 0; i < 15; i++) bloc(.05, .8, .05, L('#5a4460'), -1.9 + i * .27, .05, 2.5); bloc(3.9, .06, .07, L('#5a4460'), 0, .75, 2.5); bloc(1.7, .03, 2.3, L('#d8b49c'), 0, .01, 1.45); }
      arbre(-4.7, -.3, .95, b.palmier); arbre(4.7, .1 - (b.piscine ? 1.2 : 0), .8, !b.palmier); if (b.palmier) arbre(-5.2, -4, 1.15, 1);
      const v = new T.Group(); G.add(v); const j = L('#ffd028'); bloc(1.7, .36, .78, j, 0, .2, 0, v); bloc(.95, .34, .7, j, -.05, .54, 0, v); bloc(.97, .24, .72, L('#33243a'), -.05, .58, 0, v); bloc(.3, .1, .2, L('#fff'), -.05, .88, 0, v); for (const x of [-.52, .52]) for (const z of [-.38, .38]) { const r = new T.Mesh(new T.CylinderGeometry(.18, .18, .1, 14), L('#1e1422')); r.rotation.x = Math.PI / 2; r.position.set(x, .2, z); v.add(r); } v.position.set(3.1, 0, 3.75);
    }
  }
  const couleur = new T.Color();
  function ambiance() { const nuit = o.nuit, lum = nuit && (!o.coupure || bien.groupe || bien.solaire); hemi.intensity = nuit ? .28 : o.pluie ? .72 : .78; sol.intensity = nuit ? 0 : o.pluie ? .35 : .85; lune.intensity = nuit ? .5 : 0; lampe.intensity = nuit && !o.coupure ? 1.5 : 0; M.vitre.emissive.set(lum ? '#ffb640' : '#000'); M.vitre.color.set(nuit ? (lum ? '#ffe2a0' : '#2a2540') : '#9fd8ea'); M.lampe.emissive.set(nuit && (!o.coupure || o.dedans && lum) ? '#ffd98a' : '#000'); if (o.dedans) { lampe.intensity = lum ? 1.3 : 0; M.vitre.emissive.set('#000'); M.vitre.color.set(nuit ? '#26234a' : '#9fd8ea'); M.tele.emissive.set(!o.coupure || lum || (bien.groupe || bien.solaire) ? '#2f7fd0' : '#000'); } gouttes.visible = !!o.pluie; }
  function cadrer() { if (o.dedans) { const k = Math.max(1, 1.28 / cam.aspect) * 21; cam.position.set(Math.sin(a) * k * .8, k * .74, Math.cos(a) * k * .8); cam.lookAt(0, 0, .1); return; } const r = bien.k === 'terrain' ? 25 : 24 + Math.max(0, (bien.niv || 1) - 2) * 2.2, k = Math.max(1, 1.28 / cam.aspect); cam.position.set(Math.sin(a) * r * k, r * k * .47, Math.cos(a) * r * k); cam.lookAt(0, .7 + .42 * (bien.niv || 1), -.5); }
  function taille() { const w = hote.clientWidth, h = hote.clientHeight; if (!w || !h) return; ren.setPixelRatio(Math.min(devicePixelRatio, 2)); ren.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  let der = 0, sale = true;
  function image(t) { requestAnimationFrame(image); if (!hote || !visible || document.hidden) return; const dt = Math.min(.05, (t - der) / 1000); der = t; const but = o.pluie ? .06 + .42 * (bien.eauCour || 0) : 0, av = eau; eau += (but - eau) * (calme ? 1 : Math.min(1, dt * 1.1)); if (Math.abs(eau - av) > 1e-4) sale = true;
    M.nappe.visible = eau > .01 && (bien.eauCour || 0) > .05; M.nappe.scale.y = Math.max(.01, eau); M.nappe.position.y = eau / 2 - .01;
    if (vise != null) { a += (vise - a) * .25; sale = true; } else if (tourne && !calme) { a += dt * .11; sale = true; }
    if (o.pluie && !calme) { for (let i = 0; i < NB; i++) { let y = pp[i * 6 + 1] - dt * 15; if (y < 0) y += 11; pp[i * 6 + 1] = y; pp[i * 6 + 4] = y + .5; } pg.attributes.position.needsUpdate = true; sale = true; }
    if (sale) { cadrer(); ren.render(sc, cam); sale = false; } }
  const el = ren.domElement; el.setAttribute('role', 'img'); let px = null;
  el.onpointerdown = (e) => { px = e.clientX; vise = a; tourne = false; el.setPointerCapture(e.pointerId); }; el.onpointermove = (e) => { if (px == null) return; vise -= (e.clientX - px) * .009; px = e.clientX; }; el.onpointerup = el.onpointercancel = () => { px = null; a = vise ?? a; vise = null; };
  requestAnimationFrame(image); const voir = new IntersectionObserver((l) => { visible = l[l.length - 1].isIntersecting; sale = true; });
  return {
    montre(h, b, opt = {}) { const memo = b !== bien || opt.etape !== o.etape || !!opt.dedans !== !!o.dedans; if (b !== bien) eau = 0; bien = b; o = { ...opt }; if (h !== hote) { hote = h; h.querySelector('.ld')?.remove(); h.append(el); obs?.disconnect(); obs = new ResizeObserver(() => { taille(); sale = true; }); obs.observe(h); voir.disconnect(); voir.observe(h); taille(); tourne = true; } el.setAttribute('aria-label', 'Maquette 3D : ' + b.t); if (memo) construire(); ambiance(); sale = true; },
    ou: () => hote,
    photo(b) { const g = [bien, o, hote, a, eau]; bien = b; o = { dedans: b.k === 'sejour' }; a = .5 + (b.id % 4) * .1; construire(); ambiance(); ren.setPixelRatio(1); ren.setSize(560, 420, false); cam.aspect = 4 / 3; cam.updateProjectionMatrix(); cadrer(); ren.setClearColor(couleur.set(b.fond || '#ffc629'), 1); M.nappe.visible = false; ren.render(sc, cam); const u = el.toDataURL('image/jpeg', .86); ren.setClearColor(0, 0); [bien, o, hote, a, eau] = g; if (bien) { construire(); ambiance(); taille(); sale = true; } return u; }
  };
})();
