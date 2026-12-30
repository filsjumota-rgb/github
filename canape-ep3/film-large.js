// Version YouTube 16:9 : visage à droite, textes à gauche, séquences 3D recalculées en large. Temps en secondes de la vidéo finale (déjà à 1,2x).
import { W, H, TAU, clamp, lerp, prog, E, hash01, rrect, film } from './lib/motion.js';
const [M, VI] = await Promise.all(['montage.json', 'visage.json'].map((f) => fetch(f).then((r) => r.json())));
const D = '"Display"', JA = '#FFC81F', EN = '#1B1036', RO = '#E5342B', BL = '#fff', VE = '#27C26A', BU = '#2E7BFF';
const sm = (t, a, b) => { const u = clamp((t - a) / (b - a)); return u * u * (3 - 2 * u); };
const out3 = (u) => 1 - (1 - clamp(u)) ** 3;
const reb = (t, w = 11, d = 6.5) => (t <= 0 ? 0 : 1 - Math.exp(-d * t) * Math.cos(w * t));
// --- séquences : [nom, début, fin, mode, entrée]
const SC = [['tresor', .8, 2.8, 'plein', 'zoom'], ['avantapres', 7.3, 13.25, 'plein', 'glisse'], ['chezclient', 16.35, 22, 'plein', 'zoom'], ['etiquette', 26.8, 35.35, 'plein', 'monte'], ['coin', 35.35, 38.85, 'demi'], ['machine', 40.7, 47.15, 'plein', 'zoom'], ['options', 50.8, 56.15, 'demi'], ['places', 59.0, 62.6, 'demi'], ['calcul', 62.6, 70.05, 'demi'], ['filme', 72.75, 80.45, 'plein', 'glisse'], ['lieux', 81.1, 86.3, 'plein', 'monte'], ['etapes', 86.3, 97.15, 'demi'], ['piege', 102.1, 106.95, 'plein', 'zoom'], ['javel', 106.95, 115.1, 'plein', 'coupe']];
const DEMI = [[35.35, 38.85, 1, 0], [50.8, 56.15, 0, 0], [59, 70.05, 0, 0], [86.3, 97.15, 1, 0]]; // demi-écran : [début, fin, vient du plein écran]
const T_ = .3, IPS = 15, sceneA = (t) => SC.find((s) => t >= s[1] && t < s[2]);
const cache = new Map();
async function charge(src) {
  if (cache.has(src)) return; const im = new Image(); im.src = src;
  try { await im.decode(); cache.set(src, im); } catch { cache.set(src, null); console.error('image absente', src); }
  if (cache.size > 16) cache.delete(cache.keys().next().value);
}
const visage = (t) => `assets/face/${String(VI[clamp(Math.floor(t * 30), 0, M.n - 1)]).padStart(5, '0')}.jpg`;
const plaque = (s, t) => `assets/${s[3] === 'demi' ? 'ep' : 'ep16'}/${s[0]}/${String(clamp(Math.floor((t - s[1]) * IPS), 0, Math.round((s[2] - s[1]) * IPS) - 1)).padStart(4, '0')}.jpg`;
// --- zooms : coups de zoom sur les mots forts, respiration lente entre deux
const CUT = []; { let z = 0; for (const c of M.coupes) { const l = CUT.at(-1); if (!l || c - l.t > 1.9) { CUT.push({ t: c, z: z % 4 }); z++; } } }
const COUPS = [[.0, 1.18, .8], [2.8, 1.16, .95], [3.75, 1.0, 1.4], [5.15, 1.03, 2.2], [13.25, 1.12, .7], [15.05, 1.34, 1.3], [22.0, 1.1, .7], [24.24, 1.36, 1.1], [39.75, 1.22, .9], [49.55, 1.1, 1.25], [57.88, 1.24, .75], [71.6, 1.2, 1], [80.45, 1.15, .65], [99.4, 1.06, 1.6], [101.02, 1.5, 1.1], [115.8, 1.22, .85], [116.7, 1.04, 1.3], [118.0, 1.08, 4]];
function zoomV(t) { const c = CUT.findLast((q) => q.t <= t + .02) || CUT[0]; let z = [1.02, 1.12, 1.05, 1.16][c.z] + .016 * (t - c.t); const k = COUPS.find((q) => t >= q[0] && t < q[0] + q[2]); if (k) z = lerp(z, k[1] + .02 * (t - k[0]), out3((t - k[0]) / .14) * (1 - sm(t, k[0] + k[2] - .18, k[0] + k[2]))); return z; }
function dessineVisage(ctx, t, x, y, w, h, demi) {
  const im = cache.get(visage(t)); if (!im) return; let z = lerp(zoomV(t), 1.12 + .3 * (zoomV(t) - 1.08), demi); const a = h / w;
  // les yeux restent au tiers haut du cadre
  const sw = 1080 / z, sh = sw * a, oeil = 945, sx = clamp(518 - sw / 2, 0, 1080 - sw), sy = clamp(oeil - sh * lerp(.42, .46, demi), 0, 1920 - sh), k = im.width / 1080;
  ctx.drawImage(im, sx * k, sy * k, sw * k, sh * k, x, y, w, h);
  const fx = x + (518 - sx) * z, fy = y + (970 - sy) * z, R = 430 * z; ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); ctx.globalCompositeOperation = 'soft-light'; const g = ctx.createRadialGradient(fx, fy, R * .2, fx, fy, R); g.addColorStop(0, 'rgba(255,214,170,.3)'); g.addColorStop(.6, 'rgba(255,214,170,.18)'); g.addColorStop(1, 'rgba(255,214,170,0)'); ctx.fillStyle = g; ctx.fillRect(x, y, w, h); ctx.restore();
}
const PX = 860, PL = 1080; // bord gauche du visage en plein écran ; largeur du panneau 3D en demi-écran
function scene(ctx, t, d = 0) { // mur prolongé à gauche par symétrie, fondu vers le violet, visage à droite
  const x0 = lerp(PX, PL, d), im = cache.get(visage(t)); if (!im) return;
  ctx.save(); ctx.translate(x0, 0); ctx.scale(-1, 1); const z = lerp(zoomV(t), 1.12 + .3 * (zoomV(t) - 1.08), d), k = im.width / 1080, sw = 1080 / z, sh = sw * H / (W - x0), sx = clamp(518 - sw / 2, 0, 1080 - sw), sy = clamp(945 - sh * lerp(.42, .46, d), 0, 1920 - sh); ctx.drawImage(im, sx * k, sy * k, 60 * k, sh * k, 0, 0, x0, H); ctx.restore();
  dessineVisage(ctx, t, x0, 0, W - x0, H, d);
  let g = ctx.createLinearGradient(x0 - 330, 0, x0 + 170, 0); g.addColorStop(0, 'rgba(27,14,84,1)'); g.addColorStop(.35, 'rgba(27,14,84,.86)'); g.addColorStop(1, 'rgba(27,14,84,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, x0 + 170, H);
  g = ctx.createRadialGradient(400, 560, 0, 400, 560, 620); g.addColorStop(0, 'rgba(104,66,255,.42)'); g.addColorStop(.5, 'rgba(104,66,255,.2)'); g.addColorStop(1, 'rgba(104,66,255,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, 1100, H);
}
function habilleVisage(ctx) { const g = ctx.createLinearGradient(0, 760, 0, H); g.addColorStop(0, 'rgba(12,5,35,0)'); g.addColorStop(1, 'rgba(12,5,35,.42)'); ctx.fillStyle = g; ctx.fillRect(0, 760, W, H - 760); }
function rougeur(ctx, a, x) { ctx.save(); ctx.setTransform(EC, 0, 0, EC, 0, 0); const g = ctx.createRadialGradient(x, 540, 360, x, 540, 1350); g.addColorStop(0, 'rgba(190,0,5,0)'); g.addColorStop(1, `rgba(190,0,5,${a})`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore(); }
// --- texte
const nb = (s) => s.replace(/ 000/g, '\u00a0000').replace(/ ([?!:])/g, '\u00a0$1');
function mots(ctx, txt, taille) { const o = []; let fort = false, x = 0; ctx.font = `800 ${taille}px ${D}`; const esp = ctx.measureText('n').width * .5;
  for (const m of txt.split(' ')) { let s = m; if (s.startsWith('*')) { fort = true; s = s.slice(1); } const i = s.lastIndexOf('*'), f = fort; if (i >= 0) { s = s.slice(0, i) + s.slice(i + 1); fort = false; } const w = ctx.measureText(s).width; o.push({ s, x, w, f }); x += w + esp; } return [o, x - esp]; }
const SUBS = M.subs.map((s) => ({ ...s, x: nb(s.x) }));
function sousTitre(ctx, t, d) {
  const q = SUBS.findLast((s) => s.t <= t); if (!q || t > q.f + .12 || (d > 0 && d < .97)) return; const demi = d > .5, s = sceneA(t), p = reb(t - q.t + .03, 16, 11), e = .78 + .22 * p; ctx.save(); ctx.globalAlpha = clamp((t - q.t) / .05 + .4); ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  if (!s) { // face caméra : grand texte sur plusieurs lignes, dans la colonne de gauche
    let ta = 112, L; for (;;) { const [o] = mots(ctx, q.x, ta), esp = ctx.measureText('n').width * .5; L = []; let l = null; for (const m of o) { if (!l || l.w + esp + m.w > 740) L.push(l = { w: m.w, m: [{ ...m, x: 0 }] }); else { l.m.push({ ...m, x: l.w + esp }); l.w += esp + m.w; } } if (Math.max(...L.map((l) => l.w)) <= 750 && L.length <= 3) break; ta *= .95; }
    ctx.translate(430, 690); ctx.scale(e, e); ctx.font = `800 ${ta}px ${D}`; ombre(ctx, .5, 22, 7); L.forEach((l, i) => l.m.forEach((m) => { ctx.fillStyle = m.f ? JA : BL; ctx.fillText(m.s, m.x - l.w / 2, (i - (L.length - 1) / 2) * ta * 1.08); })); return ctx.restore(); }
  let ta = 86; let [o, w] = mots(ctx, q.x, ta); if (w > 1500) { ta *= 1500 / w; [o, w] = mots(ctx, q.x, ta); }
  ctx.translate(W / 2, 962); ctx.scale(e, e);
  if (demi) { ctx.save(); ombre(ctx, .45, 26, 10); ctx.fillStyle = EN; rrect(ctx, -w / 2 - 36, -64, w + 72, 128, 34); ctx.fill(); ctx.restore(); }
  ctx.font = `800 ${ta}px ${D}`; ctx.translate(-w / 2, 4);
  if (!demi) { ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 24 * EC; ctx.shadowOffsetY = 6 * EC; ctx.strokeStyle = 'rgba(16,8,38,.96)'; ctx.lineWidth = ta * .19; for (const m of o) ctx.strokeText(m.s, m.x, 0); ctx.restore(); }
  for (const m of o) { ctx.fillStyle = m.f ? JA : BL; ctx.fillText(m.s, m.x, 0); } ctx.restore();
}
const EC = window.ECHELLE || 1;
function ombre(ctx, a, b, y) { ctx.shadowColor = `rgba(10,4,30,${a})`; ctx.shadowBlur = b * EC; ctx.shadowOffsetY = y * EC; }
function puce(ctx, s, x, y, u, { col = JA, enc = EN, ta = 62, ic = null, rot = 0, centre = true } = {}) { if (u <= 0.01) return; s = nb(s); ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(u, u); ctx.font = `800 ${ta}px ${D}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; const w = ctx.measureText(s).width, k = ic ? ta * 1.25 : 0, L = w + k + ta * .95, h = ta * 1.65; if (centre) ctx.translate(-L / 2, 0);
  ctx.save(); ombre(ctx, .42, 26, 10); ctx.fillStyle = col; rrect(ctx, 0, -h / 2, L, h, h * .32); ctx.fill(); ctx.restore(); ctx.fillStyle = enc; ctx.fillText(s, ta * .47 + k, ta * .06); if (ic) { ctx.save(); ctx.translate(ta * .95, 0); ICO[ic](ctx, ta * .46, enc, col); ctx.restore(); } ctx.restore(); }
const ln = (ctx, c, w, ...p) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); p.forEach((q, i) => (i ? ctx.lineTo(...q) : ctx.moveTo(...q))); ctx.stroke(); };
const ICO = {
  ok: (c, r, e) => ln(c, e, r * .42, [-r * .8, 0], [-r * .2, r * .6], [r * .85, -r * .65]),
  non: (c, r, e) => { ln(c, e, r * .42, [-r * .7, -r * .7], [r * .7, r * .7]); ln(c, e, r * .42, [r * .7, -r * .7], [-r * .7, r * .7]); },
  prix: (c, r, e, f) => { c.fillStyle = e; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.fillStyle = f; c.font = `800 ${r * 1.35}px ${D}`; c.textAlign = 'center'; c.fillText('F', 0, r * .1); },
  etapes: (c, r, e) => { for (const i of [-1, 0, 1]) { c.fillStyle = e; c.beginPath(); c.arc(-r * .75, i * r * .68, r * .2, 0, TAU); c.fill(); ln(c, e, r * .26, [-r * .25, i * r * .68], [r * .85, i * r * .68]); } },
  alerte: (c, r, e, f) => { c.fillStyle = e; c.strokeStyle = e; c.lineWidth = r * .3; c.lineJoin = 'round'; c.beginPath(); c.moveTo(0, -r * .85); c.lineTo(r * .95, r * .75); c.lineTo(-r * .95, r * .75); c.closePath(); c.fill(); c.stroke(); ln(c, f, r * .24, [0, -r * .3], [0, r * .22]); c.fillStyle = f; c.beginPath(); c.arc(0, r * .55, r * .14, 0, TAU); c.fill(); },
  etoile: (c, r, e) => { c.fillStyle = e; c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * TAU / 10 - TAU / 4, q = i % 2 ? r * .45 : r * 1.05; c.lineTo(q * Math.cos(a), q * Math.sin(a)); } c.fill(); },
  tel: (c, r, e) => { c.save(); c.rotate(-.5); c.strokeStyle = e; c.lineWidth = r * .5; c.lineCap = 'round'; c.beginPath(); c.arc(0, -r * .75, r * 1.15, .55, Math.PI - .55); c.stroke(); c.restore(); },
  eau: (c, r, e) => { c.fillStyle = e; c.beginPath(); c.moveTo(0, -r); c.bezierCurveTo(r * .3, -r * .45, r * .78, 0, r * .78, r * .35); c.arc(0, r * .3, r * .78, 0, Math.PI); c.bezierCurveTo(-r * .78, 0, -r * .3, -r * .45, 0, -r); c.fill(); },
};
// --- habillage du face caméra
const sort = (t, a) => 1 - sm(t, a - .18, a);
function habillage(ctx, t) {
  const v = (a, b, w = 12) => reb(t - a, w, 7) * sort(t, b);
  if (t > 3.4 && t < 7.4) { puce(ctx, 'Les étapes', 540, 190, v(3.8, 7.3), { ta: 72, ic: 'etapes', rot: -.03 }); puce(ctx, 'Les prix', 540, 322, v(5.15, 7.3), { ta: 72, ic: 'prix', col: BL, rot: .025 }); puce(ctx, 'Les erreurs', 540, 454, v(5.9, 7.3), { ta: 72, ic: 'alerte', col: RO, enc: BL, rot: -.02 }); }
  if (t > 22 && t < 26.8) { puce(ctx, 'Boutique', 540, 270, v(22.15, 24.2), { ta: 84, ic: 'non', col: RO, enc: BL, rot: -.035 }); puce(ctx, 'Loyer', 540, 450, v(22.9, 24.2), { ta: 84, ic: 'non', col: RO, enc: BL, rot: .03 }); puce(ctx, 'Ton sourire', 540, 300, v(24.3, 25.05), { ta: 96, ic: 'ok', col: VE, enc: BL, rot: -.02 }); }
  if (t > 47.15 && t < 50.85) { const u = v(49.6, 50.8, 9); if (u > .01) { ctx.save(); ctx.translate(540, 290); ctx.rotate(-.05 + .02 * Math.sin(t * 4)); ctx.scale(u, u); ctx.save(); ombre(ctx, .5, 40, 16); ctx.fillStyle = JA; ctx.beginPath(); ctx.moveTo(-470, 0); ctx.lineTo(-360, -165); ctx.lineTo(430, -165); ctx.quadraticCurveTo(470, -165, 470, -125); ctx.lineTo(470, 125); ctx.quadraticCurveTo(470, 165, 430, 165); ctx.lineTo(-360, 165); ctx.fill(); ctx.restore(); ctx.fillStyle = '#5b3d9b'; ctx.beginPath(); ctx.arc(-370, 0, 28, 0, TAU); ctx.fill(); const n = Math.round(600 * out3((t - 49.6) / .7)); ctx.fillStyle = EN; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `800 58px ${D}`; ctx.fillText("jusqu'à", 60, -88); ctx.font = `800 150px ${D}`; ctx.fillText(`${n}\u00a0000\u00a0F`, 60, 40); ctx.restore(); } }
  if (t > 57.7 && t < 59.05) puce(ctx, 'Prix par place', 540, 300, v(57.9, 58.98), { ta: 88, ic: 'prix', rot: -.03 });
  if (t > 70 && t < 72.8) puce(ctx, 'Vérifie tes prix', 540, 300, v(70.95, 72.7), { ta: 84, ic: 'prix', rot: -.025 });
  if (t > 97.1 && t < 101.1) { puce(ctx, 'Un avis', 540, 270, v(99.4, 100.95), { ta: 88, ic: 'etoile', rot: -.03 }); puce(ctx, 'Un contact', 540, 425, v(100.0, 100.95), { ta: 88, ic: 'ok', col: BL, rot: .025 }); puce(ctx, 'Fenêtres ouvertes', 540, 270, v(97.15, 98.0), { ta: 80, ic: 'ok', col: BL, rot: -.02 }); }
  if (t > 101 && t < 102.15) { const a = sm(t, 101, 101.12); rougeur(ctx, .85 * a, 1400); puce(ctx, 'Le piège', 540, 300, reb(t - 101.05, 14, 8), { ta: 118, ic: 'alerte', col: RO, enc: BL, rot: -.03 }); }
  if (t > 116.6) { bouton(ctx, t); commentaires(ctx, t); }
}
function bouton(ctx, t) { const u = reb(t - 116.75, 10, 6) * sort(t, 121.95), clic = t > 117.45, q = 1 - .12 * Math.exp(-(((t - 117.45) / .07) ** 2)); if (u <= .01) return; puce(ctx, clic ? 'Abonné' : 'Abonne-toi', 540, 255, u * q, { ta: 96, ic: clic ? 'ok' : null, col: clic ? BL : RO, enc: clic ? EN : BL });
  if (t < 118.1) { const a = sm(t, 117.0, 117.42), b = sm(t, 117.6, 118.05); ctx.save(); ctx.translate(lerp(900, 690, a) + 200 * b, lerp(640, 300, a) + 420 * b); ctx.scale(2.6 * q, 2.6 * q); ombre(ctx, .5, 14, 6); ctx.fillStyle = BL; ctx.strokeStyle = EN; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 44); ctx.lineTo(11, 34); ctx.lineTo(19, 52); ctx.lineTo(28, 48); ctx.lineTo(20, 31); ctx.lineTo(34, 30); ctx.closePath(); ctx.fill(); ctx.shadowColor = 'transparent'; ctx.stroke(); ctx.restore(); } }
function commentaires(ctx, t) { puce(ctx, 'Ton idée en commentaire', 540, 400, reb(t - 118.0, 10, 6) * sort(t, 121.95), { ta: 64, col: JA, rot: -.015 }); }
// --- étiquettes sur les séquences 3D
function etiquettes(ctx, s, t) {
  const v = (a, b, w = 12) => reb(t - a, w, 7) * sort(t, b), n = s[0];
  if (n === 'avantapres') { puce(ctx, 'AVANT', 540, 235, v(7.5, 9.25), { ta: 92, col: RO, enc: BL, rot: -.03 }); puce(ctx, 'APRÈS', 540, 235, v(9.6, 12.4), { ta: 92, col: VE, enc: BL, rot: .02 }); puce(ctx, 'TON BUSINESS', 540, 235, v(12.65, 13.4), { ta: 92, rot: -.02 }); }
  if (n === 'chezclient') { puce(ctx, 'Canapé', 270, 235, v(19.6, 22.5), { ta: 62, ic: 'ok', rot: -.02 }); puce(ctx, 'Fauteuil', 780, 235, v(20.7, 22.5), { ta: 62, ic: 'ok', col: BL, rot: .02 }); puce(ctx, 'Tapis', 540, 370, v(21.35, 22.5), { ta: 62, ic: 'ok', col: VE, enc: BL }); }
  if (n === 'etiquette') { const o = { ta: 76 }; puce(ctx, "Cherche l'étiquette", 540, 235, v(27, 27.85), o); puce(ctx, "W = à l'eau", 540, 235, v(27.95, 28.95), { ta: 88, col: BU, enc: BL }); puce(ctx, 'S = solvant, sans eau', 540, 235, v(29.1, 31.35), { ta: 76, col: RO, enc: BL }); puce(ctx, 'WS = les deux', 540, 235, v(31.55, 32.75), { ta: 88, col: VE, enc: BL }); puce(ctx, 'X = aspirateur ou brosse', 540, 235, v(32.95, 35.5), { ta: 70 }); }
  if (n === 'coin') puce(ctx, 'Coin caché', 280, 110, v(36.95, 39.2), { ta: 60, ic: 'ok' });
  if (n === 'machine') { puce(ctx, 'Injecteur-extracteur', 540, 235, v(42.0, 44.2), { ta: 80, rot: -.02 }); puce(ctx, '1. Elle envoie', 540, 235, v(44.3, 45.4), { ta: 88, ic: 'eau', col: BU, enc: BL }); puce(ctx, '2. Elle aspire', 540, 235, v(45.5, 47.4), { ta: 88, ic: 'ok', col: VE, enc: BL }); }
  if (n === 'options') { puce(ctx, '1. Louer', 540, 105, v(51.55, 52.2), { ta: 66 }); puce(ctx, '2. Petit modèle', 540, 105, v(52.35, 53.4), { ta: 66, col: BL }); puce(ctx, '3. Travailler à deux', 540, 58, v(53.55, 56.6), { ta: 50, col: VE, enc: BL }); }
  if (n === 'places') { puce(ctx, '3 000 F la place', 540, 105, v(59.15, 60.6), { ta: 70 }); const k = clamp(Math.floor((t - 60.55 - .3) / .17) + 1, 0, 7); puce(ctx, k < 7 ? `${Math.max(1, k)} place${k > 1 ? 's' : ''}` : '7 places', 540, 105, v(60.75, 63) * (1 + .1 * Math.exp(-(((t - 61.87) / .06) ** 2))), { ta: 78, col: k < 7 ? BL : JA }); }
  if (n === 'calcul') { puce(ctx, '7 × 3 000 F', 540, 95, v(62.75, 64.1), { ta: 62, col: BL }); puce(ctx, 'Produits', 235, 95, v(64.4, 66.0), { ta: 62, col: RO, enc: BL }); puce(ctx, 'Transport', 845, 95, v(66.2, 67.1), { ta: 62, col: RO, enc: BL }); puce(ctx, 'Il te reste', 540, 95, v(67.25, 68.7), { ta: 66, col: VE, enc: BL }); puce(ctx, "Avant l'usure de la machine", 540, 95, v(68.8, 70.5), { ta: 54, ic: 'alerte', col: BL }); }
  if (n === 'filme') { puce(ctx, "Avec l'accord du client", 540, 235, v(73.75, 75.0), { ta: 68, ic: 'ok', col: VE, enc: BL }); puce(ctx, 'AVANT', 540, 235, v(75.1, 75.95), { ta: 88, col: RO, enc: BL, rot: -.02 }); puce(ctx, 'APRÈS', 540, 235, v(76.2, 77.1), { ta: 88, col: VE, enc: BL, rot: .02 }); puce(ctx, 'Facebook', 270, 225, v(77.25, 81), { ta: 64, col: BU, enc: BL, rot: -.03 }); puce(ctx, 'TikTok', 800, 225, v(78.12, 81), { ta: 64, col: EN, enc: BL, rot: .03 }); puce(ctx, 'Statut WhatsApp', 540, 360, v(79.0, 81), { ta: 64, col: VE, enc: BL }); }
  if (n === 'lieux') { puce(ctx, 'Hôtels', 540, 235, v(83.3, 84.1), { ta: 92 }); puce(ctx, 'Salons de coiffure', 540, 235, v(84.2, 85.15), { ta: 82, col: BL }); puce(ctx, "Salles d'attente", 540, 235, v(85.3, 87), { ta: 86, col: VE, enc: BL }); }
  if (n === 'etapes') etapes(ctx, t);
  if (n === 'piege') { puce(ctx, 'Promettre 100 %', 540, 235, v(102.4, 105.2), { ta: 84, ic: 'non', col: RO, enc: BL, rot: -.025 }); puce(ctx, 'Tissu abîmé', 540, 235, v(105.5, 107.4), { ta: 92, ic: 'alerte', col: EN, enc: BL, rot: .02 }); }
  if (n === 'javel') { puce(ctx, 'JAMAIS de mélange', 540, 235, v(107.1, 111.3), { ta: 86, ic: 'non', col: RO, enc: BL, rot: -.02 }); if (t > 111.5) { const b = .5 + .5 * Math.cos((t - 111.6) * 7); puce(ctx, 'GAZ DANGEREUX', 540, 235, v(113.4, 116, 14) * (1 + .03 * b), { ta: 88, ic: 'alerte', col: JA, enc: '#5a0505', rot: .015 }); rougeur(ctx, .5 * b * sm(t, 113.2, 113.8), 960); } }
}
const PAS = [[86.35, 'Photos'], [88.6, 'Aspirateur'], [89.95, 'Test'], [91.35, 'Taches'], [92.55, 'Nettoyer'], [93.35, 'Aspirer'], [94.1, 'Sécher']];
function etapes(ctx, t) {
  const k = Math.max(0, PAS.findLastIndex((p) => t >= p[0])), u = reb(t - PAS[k][0], 13, 8); const y = 95; ctx.save(); ctx.globalAlpha = sm(t, 86.3, 86.6);
  for (let i = 0; i < 7; i++) { const x = 60 + i * 138, f = i < k ? 1 : i === k ? clamp((t - PAS[k][0]) / ((PAS[k + 1]?.[0] ?? 97.1) - PAS[k][0])) : 0; ctx.fillStyle = 'rgba(27,16,54,.45)'; rrect(ctx, x, 34, 126, 16, 8); ctx.fill(); if (f > .06) { ctx.fillStyle = JA; rrect(ctx, x, 34, 126 * f, 16, 8); ctx.fill(); } }
  ctx.restore(); puce(ctx, `${k + 1}. ${PAS[k][1]}`, 58, y + 38, .7 + .3 * u, { ta: 66, centre: false, col: k === 6 ? VE : JA, enc: k === 6 ? BL : EN });
}
// zoom ajouté sur les séquences (l'image 3D est à 15 images/s, le zoom à 30)
const ZOOMS = { tresor: [[2.0, .1]], avantapres: [[8.5, .1], [9.6, .06], [12.65, .1]], chezclient: [[19.6, .05], [20.7, .05], [21.35, .05]], etiquette: [[27.8, .08], [28.95, .08], [31.4, .08], [32.8, .08]], coin: [[37.75, .08]], machine: [[42, .05], [44.3, .07], [45.5, .07]], options: [[51.5, .05], [52.25, .05], [54.9, .08]], places: [[59.45, .07]], calcul: [[62.7, .05], [64.7, .06], [66.9, .06], [67.05, .06]], filme: [[73.7, .04], [76.2, .07]], lieux: [], etapes: PAS.map((p) => [p[0], .05]), piege: [[103.0, .05], [105.4, .14]], javel: [[107.05, .07], [111.5, .09], [113.35, .08]] };
function illustration(ctx, s, t) {
  const im = cache.get(plaque(s, t)), demi = s[3] === 'demi', h = H, W = demi ? PL : 1920; if (im) { let z = 1.01; for (const [a, k] of ZOOMS[s[0]]) if (t >= a) z += k * Math.exp(-(t - a) * 3.6) * (1 - Math.exp(-(t - a) * 40)); const e = Math.max(W / im.width, h / im.height) * z; ctx.drawImage(im, (W - im.width * e) / 2, (h - im.height * e) * .46, im.width * e, im.height * e); }
  ctx.save(); if (!demi) { const g = ctx.createLinearGradient(0, 700, 0, H); g.addColorStop(0, 'rgba(12,5,35,0)'); g.addColorStop(1, 'rgba(12,5,35,.55)'); ctx.fillStyle = g; ctx.fillRect(0, 700, W, 380); ctx.translate(410, 190); ctx.scale(.8, .8); ctx.translate(-540, -235); }
  etiquettes(ctx, s, t); ctx.restore();
}
function draw(ctx, _u, t) {
  ctx.scale(EC, EC); ctx.fillStyle = '#120A2A'; ctx.fillRect(0, 0, W, H); const s = sceneA(t);
  const dz = DEMI.find((q) => t >= q[0] && t < q[1]); let d = 0;
  if (dz) { d = Math.min(dz[2] ? 1 : sm(t, dz[0], dz[0] + T_), 1 - sm(t, dz[1] - T_, dz[1])); const x = PL * d, vx = dz[2] ? (W - PL) * (1 - out3((t - dz[0]) / .35)) : 0;
    ctx.save(); ctx.translate(vx, 0); scene(ctx, t, d); ctx.restore(); ctx.save(); ctx.translate(x - PL, 0); ctx.beginPath(); ctx.rect(0, 0, PL, H); ctx.clip(); if (s) illustration(ctx, s, t); ctx.restore(); ctx.fillStyle = JA; ctx.fillRect(x - 6, 0, 12, H); }
  else if (s) { const u = t - s[1]; ctx.save();
    if (s[4] === 'monte' && u < .32) { scene(ctx, t); ctx.translate(0, H * (1 - out3(u / .32))); }
    else if (s[4] === 'glisse' && u < .32) { const k = out3(u / .32); ctx.save(); ctx.translate(-W * k, 0); scene(ctx, t); ctx.restore(); ctx.translate(W * (1 - k), 0); }
    else if (s[4] === 'zoom') { const k = 1 + .35 * Math.exp(-u * 13); ctx.translate(W / 2, H / 2); ctx.scale(k, k); ctx.translate(-W / 2, -H / 2); }
    ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip(); illustration(ctx, s, t); ctx.restore(); }
  else { scene(ctx, t); habilleVisage(ctx); ctx.save(); ctx.translate(430, 120); ctx.scale(.84, .84); ctx.translate(-540, -120); habillage(ctx, t); ctx.restore(); }
  sousTitre(ctx, t, d);
  // barre de progression
  ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(0, H - 12, W, 12); ctx.fillStyle = JA; ctx.fillRect(0, H - 12, W * t / M.dur, 12);
  const f = sm(t, M.dur - .25, M.dur); if (f) { ctx.fillStyle = `rgba(0,0,0,${f})`; ctx.fillRect(0, 0, W, H); }
}
await film({ draw, samples: 1, fonts: [`800 40px ${D}`, '700 40px "UI"'] });
const seek0 = window.seek;
window.seek = async (t) => { const q = t + 1 / 60, s = sceneA(q); await Promise.all([charge(visage(q)), s ? charge(plaque(s, q)) : 0]); seek0(t); };
