// « Voyage dans une fourmi » : un seul zoom continu, de la forêt à l'intérieur de l'intestin (22 s, 9:16).
// Les images viennent de blender/scene.py (Cycles). Unité du monde : la longueur de la fourmi. w = largeur vue à l'écran.
import * as M from './lib/motion.js';
const { W, H, E, prog, lerp, clamp, hash01, noise1, font, text, layout, rrect, TAU } = M;
const D = 'Display', UI = 'UI', CIBLE = [0.066, -0.34];
const FIN_MARCHE = 8.7, F_PAS = 1.7;   // la fourmi s'arrête à 8,7 s ; pas par seconde
const T_TUN = 17.75;                   // entrée dans l'intestin

// ---- caméra : splines monotones (pas de rebond) sur log(w), x, y
function spline(keys) {
  const n = keys.length, x = keys.map((k) => k[0]), y = keys.map((k) => k[1]), d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((y[i + 1] - y[i]) / (x[i + 1] - x[i]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]));
  return (t) => {
    if (t <= x[0]) return y[0]; if (t >= x[n - 1]) return y[n - 1];
    let i = 0; while (t > x[i + 1]) i++;
    const h = x[i + 1] - x[i], s = (t - x[i]) / h, s2 = s * s, s3 = s2 * s;
    return (2 * s3 - 3 * s2 + 1) * y[i] + (s3 - 2 * s2 + s) * h * m[i] + (-2 * s3 + 3 * s2) * y[i + 1] + (s3 - s2) * h * m[i + 1];
  };
}
const logW = spline([[0, 400], [2.4, 285], [4.4, 26], [6.1, 1.9], [8, 1.5], [9.5, 0.5], [10.6, 0.47], [12.8, 0.47], [16.1, 0.4], [17.5, 0.07], [18.4, 0.016]].map(([t, w]) => [t, Math.log(w)]));
const camX = spline([[0, 0], [16, 0], [17.1, CIBLE[0]], [22, CIBLE[0]]]);
const camY = spline([[0, 0], [5, 0], [7.6, 0.14], [9.5, 0.36], [10.6, 0.33], [12.7, -0.29], [16, -0.31], [17.1, CIBLE[1]], [22, CIBLE[1]]]);
const scan = (t) => lerp(0.62, -0.75, E.inOutSine(prog(t, 10.7, 13.1)));   // ligne qui rend la fourmi transparente

// ---- phase de la marche : ralentit et finit sur la pose 0
const phase = (t) => { const a = FIN_MARCHE - 0.6; return t >= FIN_MARCHE ? 0 : t <= a ? (t - a) * F_PAS - 0.3 * F_PAS : -F_PAS * (FIN_MARCHE - t) ** 2 / 1.2; };

let cam;
const X = (x) => W / 2 + (x - cam.x) * cam.k, Y = (y) => H / 2 - (y - cam.y) * cam.k;
// dessine une plaque centrée en (px, py), large de pw unités
function plaque(ctx, im, px, py, pw, a = 1) {
  if (!im || a <= 0) return;
  const s = (pw * cam.k) / im.width, x = X(px) - (im.width * s) / 2, y = Y(py) - (im.height * s) / 2;
  const x0 = Math.max(0, -x / s), y0 = Math.max(0, -y / s), x1 = Math.min(im.width, (W - x) / s), y1 = Math.min(im.height, (H - y) / s);
  if (x1 - x0 <= 0 || y1 - y0 <= 0) return;
  ctx.save(); ctx.globalAlpha *= a; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(im, x0, y0, x1 - x0, y1 - y0, x + x0 * s, y + y0 * s, (x1 - x0) * s, (y1 - y0) * s); ctx.restore();
}
const toile = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
function estompe(im, m = 0.16) {   // bords fondus, pour poser un détail sur la plaque plus large
  const c = toile(im.width, im.height), x = c.getContext('2d'); x.drawImage(im, 0, 0); x.globalCompositeOperation = 'destination-in';
  for (const [gx, gy] of [[im.width, 0], [0, im.height]]) { const g = x.createLinearGradient(0, 0, gx, gy); g.addColorStop(0, '#0000'); g.addColorStop(m, '#000'); g.addColorStop(1 - m, '#000'); g.addColorStop(1, '#0000'); x.fillStyle = g; x.fillRect(0, 0, im.width, im.height); }
  return c;
}
function brume(im, col, a0, a1) {   // brouillard : plus dense vers le bas
  const c = toile(im.width, im.height), x = c.getContext('2d'); x.drawImage(im, 0, 0); x.globalCompositeOperation = 'source-atop';
  const g = x.createLinearGradient(0, 0, 0, im.height); g.addColorStop(0, `rgba(${col},${a0})`); g.addColorStop(1, `rgba(${col},${a1})`); x.fillStyle = g; x.fillRect(0, 0, im.width, im.height); return c;
}
function flou(im, r) { const c = toile(im.width / 3, im.height / 3), x = c.getContext('2d'); x.filter = `blur(${r}px)`; x.drawImage(im, 0, 0, c.width, c.height); return c; }
let P = {}, tun, tctx;

function rayons(ctx, t, a, seed) {
  ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.translate(W * 0.2, -260); ctx.rotate(0.42);
  for (let i = 0; i < 7; i++) {
    const x = -420 + i * 190 + 40 * noise1(t * 0.25 + i, seed), w = 60 + 130 * hash01(i, seed), al = a * (0.45 + 0.55 * noise1(t * 0.5 + i * 3, seed + 1) ** 2);
    const g = ctx.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, 'rgba(255,236,170,0)'); g.addColorStop(0.5, `rgba(255,236,170,${al})`); g.addColorStop(1, 'rgba(255,236,170,0)'); ctx.fillStyle = g; ctx.fillRect(x, 0, w, 2900);
  }
  ctx.restore();
}
function foret(ctx, t, w) {
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#f3f2b8'); g.addColorStop(0.45, '#bcd58a'); g.addColorStop(1, '#4b7a3a'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const h = ctx.createRadialGradient(W * 0.34, H * 0.2, 0, W * 0.34, H * 0.2, 1100); h.addColorStop(0, 'rgba(255,252,220,.95)'); h.addColorStop(1, 'rgba(255,252,220,0)'); ctx.fillStyle = h; ctx.fillRect(0, 0, W, H);
  const c0 = cam, couche = (im, z, pw, dx) => { cam = { x: dx, y: 0, k: W / (w + z) }; plaque(ctx, im, 0, 0, pw); cam = c0; };
  const gl = 14 * Math.sin(t * 0.5);
  couche(P.f0, 1100, 1700, gl * 1.6); rayons(ctx, t, 0.35, 5); couche(P.f1, 480, 1050, gl); rayons(ctx, t, 0.28, 9); couche(P.f2, 220, 800, gl * 0.5);
}
function poussieres(ctx, t, w) {
  ctx.save(); ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < 90; i++) {
    const z = -330 + 560 * hash01(i, 3), d = w + z; if (d < 14) continue;
    const k = W / d, x = W / 2 + ((hash01(i, 1) - 0.5) * 520 + 9 * noise1(t * 0.4 + i, 2)) * k, y = H / 2 + ((hash01(i, 2) - 0.5) * 820 + 9 * noise1(t * 0.4 + i, 7) - t * 2) * k, r = Math.min(26, 0.8 * k * (0.5 + hash01(i, 4)));
    if (x < -30 || x > W + 30 || y < -30 || y > H + 30) continue;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r + 1.5); g.addColorStop(0, `rgba(255,244,190,${0.75 * clamp((d - 14) / 60)})`); g.addColorStop(1, 'rgba(255,244,190,0)'); ctx.fillStyle = g; ctx.fillRect(x - r - 2, y - r - 2, 2 * r + 4, 2 * r + 4);
  }
  ctx.restore();
}
function tronc(ctx, t, w) {
  const oy = -0.4 * phase(t);   // l'écorce défile sous la fourmi qui marche
  plaque(ctx, P.t4, 0, oy, 450); 
  for (const [im, pw] of [[P.t0, 150], [P.t1, 48], [P.t2, 15], [P.t3, 5.1]]) if (w < pw * 2.4) plaque(ctx, im, 0, oy, pw, clamp((pw * 2.4 - w) / (pw * 1.2)));
}
// ---- étiquettes
function ombre(ctx, f) { ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.75)'; ctx.shadowBlur = 26; ctx.shadowOffsetY = 3; f(); ctx.restore(); }
function titre(ctx, t, a, b, lignes, y, size, col = '#fff') {
  const k = Math.min(E.outCubic(prog(t, a, a + 0.45)), 1 - E.inCubic(prog(t, b - 0.35, b))); if (k <= 0) return;
  ctx.save(); ctx.globalAlpha = k; ombre(ctx, () => lignes.forEach((l, i) => { const s = Math.min(size, M.fitSize(ctx, l, 800, D, 900, size, -0.01)); text(ctx, l, W / 2, y + i * size * 1.12 + 40 * (1 - E.outCubic(prog(t, a + i * 0.12, a + 0.5 + i * 0.12))), font(s, 800, D), col, 'center', -0.01 * s); })); ctx.restore();
}
function etiquette(ctx, t, a, b, nom, det, wx, wy, lx, ly, col) {
  const k = Math.min(E.outBack(prog(t, a, a + 0.4), 1.4), 1 - prog(t, b - 0.3, b)); if (k <= 0) return;
  const x = X(wx), y = Y(wy), f = font(62, 800, D), f2 = font(40, 600, UI), w = Math.max(layout(ctx, nom, f).width, layout(ctx, det, f2).width) + 68, h = 158, x0 = clamp(lx - w / 2, 48, W - 48 - w), bas = ly > y ? ly : ly + h, l = E.outCubic(prog(t, a, a + 0.3));
  ctx.save(); ctx.globalAlpha = clamp(k); ctx.strokeStyle = col; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(lerp(x, lx, l), lerp(y, bas, l)); ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, 13 + 3 * Math.sin(t * 6), 0, TAU); ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = '#fff'; ctx.stroke();
  ctx.translate(x0 + w / 2, ly + h / 2); ctx.scale(Math.max(k, 0.01), Math.max(k, 0.01)); ctx.translate(-w / 2, -h / 2); rrect(ctx, 0, 0, w, h, 30); ctx.fillStyle = 'rgba(6,18,26,.88)'; ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 5; ctx.stroke();
  text(ctx, nom, w / 2, 70, f, '#fff', 'center'); text(ctx, det, w / 2, 126, f2, '#d5e6ee', 'center'); ctx.restore();
}
// ---- repas : gouttes dorées de la bouche à l'intestin
const TUBE = [[0, 0.44], [0, 0.25], [0, 0.05], [0, -0.15], [0.004, -0.22], [0.004, -0.29], [-0.024, -0.34], [-0.036, -0.383], [-0.028, -0.402], [-0.004, -0.402], [0.018, -0.38], [0.026, -0.352], [0.044, -0.33], [0.066, -0.34], [0.07, -0.366], [0.056, -0.39], [0.036, -0.408], [0.012, -0.428]];
const cum = [0]; TUBE.forEach((p, i) => { if (i) cum.push(cum[i - 1] + Math.hypot(p[0] - TUBE[i - 1][0], p[1] - TUBE[i - 1][1])); });
const sx = spline(cum.map((c, i) => [c, TUBE[i][0]])), sy = spline(cum.map((c, i) => [c, TUBE[i][1]]));
function gouttes(ctx, t) {
  const a = prog(t, 11.2, 12) * (1 - prog(t, 16.9, 17.3)); if (a <= 0) return; ctx.save(); ctx.globalCompositeOperation = 'screen';
  const L = cum[cum.length - 1];
  for (let i = 0; i < 34; i++) { const s = ((i / 34 + t * 0.085) % 1) * L, x = X(sx(s)), y = Y(sy(s)), r = 0.0085 * cam.k, al = a * 0.85 * Math.min(1, s / 0.05, (L - s) / 0.05); const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(255,240,170,${al})`); g.addColorStop(0.35, `rgba(255,190,60,${al * 0.6})`); g.addColorStop(1, 'rgba(255,150,30,0)'); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, 2 * r, 2 * r); }
  ctx.restore();
}
function interieur(ctx, t, w) {
  ctx.fillStyle = 'rgba(3,14,22,.86)'; ctx.fillRect(0, 0, W, H);
  const g = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, 1000); g.addColorStop(0, 'rgba(30,110,140,.42)'); g.addColorStop(1, 'rgba(0,10,20,.3)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  plaque(ctx, P.rayon, 0, 0, 0.72, 1);
  if (t > 11.6) plaque(ctx, P.gastre, 0, -0.32, 0.34);
  if (w < 0.33) plaque(ctx, P.detail, ...CIBLE, 0.085, clamp((0.33 - w) / 0.12));
  gouttes(ctx, t);
}
function tunnel(ctx, t, IMG) {
  const p = prog(t, T_TUN, T_TUN + 0.75); if (p <= 0) return;
  const f = Math.floor((((t - T_TUN) * 0.8) % 1) * 30) % 30, im = IMG['u' + f]; if (!im) return;
  const z = lerp(0.7, 1.1, E.outCubic(p)), s = (H / im.height) * z, x = 24 * Math.sin(t * 1.1), y = 18 * Math.sin(t * 1.5);
  tctx.setTransform(1, 0, 0, 1, 0, 0); tctx.globalCompositeOperation = 'source-over'; tctx.clearRect(0, 0, W, H); tctx.translate(W / 2 + x, H / 2 + y); tctx.rotate(0.05 * Math.sin(t * 0.8)); tctx.drawImage(im, (-im.width * s) / 2, (-im.height * s) / 2, im.width * s, im.height * s);
  if (p < 1) { tctx.setTransform(1, 0, 0, 1, 0, 0); tctx.globalCompositeOperation = 'destination-in'; const r = 1500 * E.inCubic(p) + 1, g = tctx.createRadialGradient(W / 2, H / 2, r * 0.45, W / 2, H / 2, r); g.addColorStop(0, '#000'); g.addColorStop(1, '#0000'); tctx.fillStyle = g; tctx.fillRect(0, 0, W, H); }
  ctx.drawImage(tun, 0, 0);
}
const deux = (n) => String(n).padStart(2, '0');
const images = { t0: 'tronc0', t1: 'tronc1', t2: 'tronc2', t3: 'tronc3', t4: 'tronc4', f0: 'foret0', f1: 'foret1', f2: 'foret2', f3: 'foret3', corps: 'corps', rayon: 'rayon', gastre: 'gastre', detail: 'detail' };
for (let i = 0; i < 16; i++) images['m' + i] = 'marche' + deux(i);
for (let i = 0; i < 30; i++) images['u' + i] = 'tunnel' + deux(i);
M.film({
  fonts: [font(100, 800, D), font(40, 600, UI)], samples: 5,
  images: Object.fromEntries(Object.entries(images).map(([k, v]) => [k, `assets/${v}.webp`])),
  init(ctx, I) {
    P = { ...I }; const v = '196,216,140';
    P.f0 = brume(I.f0, v, 0.62, 0.8); P.f1 = brume(I.f1, v, 0.36, 0.55); P.f2 = brume(I.f2, v, 0.12, 0.28); P.f3 = flou(I.f3, 5);
    for (const k of ['t0', 't1', 't2', 't3', 'gastre', 'detail']) if (I[k]) P[k] = estompe(I[k], k === 'gastre' ? 0.06 : 0.2);
    // le tronc 0 garde ses bords gauche et droit : la plaque est plus large que lui
    tun = toile(W, H); tctx = tun.getContext('2d');
  },
  draw(ctx, u, t, IMG) {
    const w = Math.exp(logW(t)); cam = { x: camX(t), y: camY(t), k: W / w };
    if (t < T_TUN + 0.8) {
      ctx.fillStyle = '#0a120a'; ctx.fillRect(0, 0, W, H);
      if (w > 40) foret(ctx, t, w);
      if (t < 13.2) {
        tronc(ctx, t, w);
        const ph = ((phase(t) % 1) + 1) % 1; plaque(ctx, IMG['m' + (Math.floor(ph * 16 + 1e-6) % 16)], 0, 0.16, 1.5);
        if (t >= FIN_MARCHE - 0.02) plaque(ctx, P.corps, 0, 0, 0.72, prog(t, FIN_MARCHE, FIN_MARCHE + 0.2));
      } else tronc(ctx, 13.2, w);
      if (w > 14) { poussieres(ctx, t, w); if (w > 195) { const c = cam; cam = { x: 0, y: 0, k: W / (w - 180) }; plaque(ctx, P.f3, 0, 0, 420, clamp((w - 195) / 50)); cam = c; } }
      const ly = Y(scan(t));
      if (t > 10.7) {
        ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, clamp(ly, 0, H)); ctx.clip(); interieur(ctx, t, w); ctx.restore();
        if (ly > -80 && ly < H + 80) { const g = ctx.createLinearGradient(0, ly - 150, 0, ly + 40); g.addColorStop(0, 'rgba(90,230,255,0)'); g.addColorStop(0.78, 'rgba(120,240,255,.42)'); g.addColorStop(0.8, 'rgba(230,255,255,.95)'); g.addColorStop(1, 'rgba(90,230,255,0)'); ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = g; ctx.fillRect(0, ly - 150, W, 190); ctx.restore(); }
      }
    }
    tunnel(ctx, t, IMG);
  },
  post(ctx, u, t, IMG) {
    const g = ctx.createRadialGradient(W / 2, H / 2, 620, W / 2, H / 2, 1250); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.5)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const w = Math.exp(logW(t)); cam = { x: camX(t), y: camY(t), k: W / w };
    titre(ctx, t, 0.15, 3.1, ['Quelque part', 'dans cette forêt…'], 420, 112);
    titre(ctx, t, 6.3, 8.6, ['…une fourmi.'], 400, 124);
    etiquette(ctx, t, 13.0, 16.5, 'Le jabot', 'ses réserves à partager', 0.02, -0.205, 540, 290, '#ffc247');
    etiquette(ctx, t, 13.9, 16.5, "L'estomac", 'il digère', -0.036, -0.35, 250, 1330, '#ff9a6b');
    etiquette(ctx, t, 14.8, 16.8, "L'intestin", 'on y va !', 0.066, -0.36, 800, 1330, '#ff8fa6');
    titre(ctx, t, 18.5, 20.0, ['Dans son intestin'], 420, 108);
    if (t > 20) { ctx.fillStyle = `rgba(30,0,4,${0.38 * prog(t, 20, 20.6)})`; ctx.fillRect(0, 0, W, H); }
    titre(ctx, t, 20.1, 23, ['Tout un monde…', 'dans une fourmi.'], 850, 124);
    if (t < 0.12) { ctx.fillStyle = 'rgba(0,0,0,0)'; }
  },
});
