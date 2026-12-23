// « Deviens le créateur d'affiches de ton quartier » : face caméra + 7 temps forts illustrés. Temps en secondes.
import { W, H, TAU, clamp, lerp, prog, E, hash01, noise1, rrect, film } from './lib/motion.js';
const M = await fetch('montage.json').then((r) => r.json());
const D = '"Display"', JA = '#FFC81F', EN = '#1B1036', RO = '#E5342B', BL = '#fff';
const sm = (t, a, b) => { const u = clamp((t - a) / (b - a)); return u * u * (3 - 2 * u); };
const out3 = (u) => 1 - (1 - clamp(u)) ** 3;
const reb = (t, w = 11, d = 6.5) => (t <= 0 ? 0 : 1 - Math.exp(-d * t) * Math.cos(w * t));
// --- scènes : [nom, début, fin, mode, images/s]
const SC = [['chrono', .85, 4.35, 'plein', 30], ['mur', 10.95, 23.15, 'plein'], ['commercant', 25.5, 31.65, 'demi', 15], ['maquette', 34.9, 41.75, 'plein', 15], ['cahier', 62.7, 73.6, 'demi'], ['interdit', 101.75, 110.85, 'plein', 15], ['slogans', 118.75, 126.4, 'demi', 30]];
const T_ = .3; // durée des transitions du demi-écran
const sceneA = (t) => SC.find((s) => t >= s[1] && t < s[2]);
// --- chargement des images avant chaque image du film
const cache = new Map();
async function charge(src) {
  if (cache.has(src)) return; const im = new Image(); im.src = src;
  try { await im.decode(); cache.set(src, im); } catch { cache.set(src, null); console.error('image absente', src); }
  if (cache.size > 24) cache.delete(cache.keys().next().value);
}
const visage = (t) => `assets/face/${String(clamp(Math.floor(t * 30), 0, M.n - 1) + 1).padStart(5, '0')}.jpg`;
const plaque = (s, t) => `assets/ep/${s[0]}/${String(clamp(Math.floor((t - s[1]) * s[4]), 0, Math.round((s[2] - s[1]) * s[4]) - 1)).padStart(4, '0')}.jpg`;
// --- visage : cadrage qui respire, saute d'une coupe à l'autre
const CUT = []; { let z = 0; for (const s of M.segs) { const l = CUT.at(-1); if (!l || s.out - l.t > 2.4) { CUT.push({ t: s.out, z: z % 3 }); z++; } } }
const FORTS = [23.15, 31.65, 41.75, 73.6, 110.85, 126.4, 4.35];
function dessineVisage(ctx, t, x, y, w, h, demi) {
  const im = cache.get(visage(t)); if (!im) return;
  const c = CUT.findLast((q) => q.t <= t) || CUT[0]; let z = [1, 1.1, 1.05][c.z] + .012 * (t - c.t);
  for (const f of FORTS) if (t >= f && t < f + .6) z *= 1 + .09 * Math.exp(-(t - f) * 9);
  if (t > 24.3 && t < 25.5) z += .1 * out3((t - 24.3) / .25);
  const a = h / w, sw0 = lerp(1080, 1080, demi), sh0 = sw0 * a, cy = lerp(960, 935, demi); const sw = sw0 / z, sh = sh0 / z; const k = im.width / 1080;
  const sx = 540 - sw / 2, sy = clamp(lerp(cy, 900, (z - 1) * 3 * (1 - demi)) - sh / 2, 0, 1920 - sh);
  ctx.drawImage(im, sx * k, sy * k, sw * k, sh * k, x, y, w, h);
}
// --- texte
function mots(ctx, txt, taille) { const o = []; let fort = false, x = 0; ctx.font = `800 ${taille}px ${D}`; const esp = ctx.measureText('n').width * .5;
  for (const m of txt.split(' ')) { let s = m; const ouvre = s.startsWith('*'); if (ouvre) { fort = true; s = s.slice(1); } const i = s.lastIndexOf('*'); const f = fort; if (i >= 0) { s = s.slice(0, i) + s.slice(i + 1); fort = false; }
    const w = ctx.measureText(s).width; o.push({ s, x, w, f }); x += w + esp; } return [o, x - esp]; }
function sousTitre(ctx, t) {
  const q = M.subs.findLast((s) => s.t <= t); if (!q || t > q.f + .12) return; const s = sceneA(t); let y = 1455;
  if (s) y = s[3] === 'demi' ? 962 : { chrono: 1560, mur: 1625, maquette: 1560, interdit: 1610 }[s[0]] ?? 1500;
  let ta = 86; let [o, w] = mots(ctx, q.x, ta); if (w > 960) { ta *= 960 / w; [o, w] = mots(ctx, q.x, ta); }
  const p = reb(t - q.t + .03, 16, 11), e = .82 + .18 * p; ctx.save(); ctx.translate(W / 2, y); ctx.scale(e, e); ctx.globalAlpha = clamp((t - q.t) / .06 + .4) * (s?.[3] === 'demi' ? Math.min(sm(t, s[1] + .16, s[1] + T_), 1 - sm(t, s[2] - T_, s[2] - .14)) : 1); ctx.textBaseline = 'middle';
  if (s?.[3] === 'demi') { ctx.fillStyle = EN; rrect(ctx, -w / 2 - 34, -62, w + 68, 124, 30); ctx.fill(); }
  ctx.font = `800 ${ta}px ${D}`; ctx.lineJoin = 'round'; ctx.translate(-w / 2, 4);
  if (s?.[3] !== 'demi') { ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 22; ctx.shadowOffsetY = 5; ctx.strokeStyle = 'rgba(16,8,38,.95)'; ctx.lineWidth = ta * .17; for (const m of o) ctx.strokeText(m.s, m.x, 0); ctx.restore(); }
  for (const m of o) { ctx.fillStyle = m.f ? JA : BL; ctx.fillText(m.s, m.x, 0); } ctx.restore();
}
function ombre(ctx, a, b, y) { ctx.shadowColor = `rgba(10,4,30,${a})`; ctx.shadowBlur = b; ctx.shadowOffsetY = y; }
function affiche(ctx, im, x, y, w, rot, e = 1, omb = .45, blanc = 0) { if (!im || e <= 0) return; const h = w * 4 / 3; ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(e, e); ctx.save(); ombre(ctx, omb, w * .07, w * .035); ctx.fillStyle = BL; ctx.fillRect(-w / 2 - blanc, -h / 2 - blanc, w + 2 * blanc, h + 2 * blanc); ctx.restore(); ctx.drawImage(im, -w / 2, -h / 2, w, h); ctx.restore(); }
// --- textures fabriquées une fois
const TX = {};
function toile(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; }
function init() {
  TX.mur = toile(1400, 1400, (c, w, h) => { c.fillStyle = '#C96F4A'; c.fillRect(0, 0, w, h);
    for (let r = 0; r < 20; r++) for (let k = -1; k < 8; k++) { const i = r * 20 + k, x = k * 200 + (r % 2) * 100, y = r * 70, l = hash01(i, 3); c.fillStyle = `hsl(${14 + l * 8} ${48 + l * 12}% ${43 + l * 11}%)`; c.beginPath(); c.roundRect(x + 5, y + 5, 190, 60, 5); c.fill(); c.fillStyle = 'rgba(255,235,210,.12)'; c.fillRect(x + 8, y + 7, 184, 5); c.fillStyle = 'rgba(60,15,0,.18)'; c.fillRect(x + 8, y + 58, 184, 6); }
    for (let i = 0; i < 9000; i++) { c.fillStyle = `rgba(${hash01(i, 9) < .5 ? '40,10,0' : '255,230,200'},${.07 * hash01(i, 8)})`; const s = 1 + 5 * hash01(i, 7); c.fillRect(w * hash01(i, 5), h * hash01(i, 6), s, s); } });
  TX.pap = toile(1080, 1100, (c, w, h) => { c.fillStyle = '#FBF8EF'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(90,140,220,.3)'; c.lineWidth = 2; for (let x = 0; x <= w; x += 54) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } for (let y = 0; y <= h; y += 54) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); } c.strokeStyle = 'rgba(230,70,90,.55)'; c.lineWidth = 4; c.beginPath(); c.moveTo(97, 0); c.lineTo(97, h); c.stroke(); });
}
// ------------------------------------------------ 2. le mur du quartier, en papier découpé
const POSE = [['promo', 11.05, 290, 405, -.05], ['ouverture', 12.21, 785, 390, .045], ['soiree', 13.52, 300, 905, .04], ['culte', 14.44, 790, 890, -.045], ['menu', 15.58, 285, 1400, -.03], ['recrute', 17.49, 790, 1390, .045]];
const NOMS = POSE.map((p) => p[0]);
function mur(ctx, t, I) {
  const z = lerp(1, .3, E.inOutCubic(prog(t, 18.75, 21.0))), d = prog(t, 10.95, 18.8);
  ctx.save(); ctx.translate(W / 2, H / 2 - 60); ctx.scale(z * (1.04 - .04 * d), z * (1.04 - .04 * d)); ctx.translate(-540, -900);
  const tm = 1400, R = z < .99 ? 3 : 1; for (let i = -R; i <= R; i++) for (let j = -R; j <= R + 1; j++) ctx.drawImage(TX.mur, i * tm - 160, j * tm - 200, tm + 1, tm + 1);
  // les autres affiches, posées en cascade quand on recule
  if (t > 18.6) for (let i = 0; i < 240; i++) { const c = i % 16 - 7.5, l = Math.floor(i / 16) - 7; const x = 540 + c * 485 + 30 * noise1(i, 4), y = 900 + l * 455 + 30 * noise1(i, 5); if (x > 60 && x < 1040 && y > 230 && y < 1560) continue; const dist = Math.hypot(x - 540, (y - 900) * .7); const u = reb(t - 18.75 - dist / 2600 - .15 * hash01(i, 2), 12, 8); if (u > 0) affiche(ctx, I[NOMS[Math.floor(hash01(i, 11) * 6)]], x, y, 400, .09 * (hash01(i, 6) - .5) * 2, Math.min(u, 1.1), .35); }
  for (const [n, t0, x, y, r] of POSE) { const u = t - t0 + .05; if (u <= 0) continue; const p = clamp(u / .16); const e = lerp(1.9, 1, out3(p)) + (p >= 1 ? .05 * Math.exp(-(u - .16) * 12) * Math.cos((u - .16) * 40) : 0); ctx.globalAlpha = clamp(u / .06); affiche(ctx, I[n], x, y, 352, r + (1 - out3(p)) * .5 * Math.sign(r), e, .5 - .1 * p); ctx.globalAlpha = 1;
    if (p > .5) for (const s of [-1, 1]) { ctx.save(); ctx.translate(x, y); ctx.rotate(r); ctx.translate(s * 158, -228); ctx.rotate(s * .7); ctx.fillStyle = 'rgba(255,240,190,.72)'; ctx.fillRect(-52, -17, 104, 34); ctx.restore(); } }
  ctx.restore();
  // téléphone en papier : les affiches y entrent
  if (t > 21.0) {
    ctx.fillStyle = `rgba(27,16,54,${.45 * sm(t, 21, 21.4)})`; ctx.fillRect(0, 0, W, H); const u = reb(t - 21.05, 9, 6); ctx.save(); ctx.translate(540, 790 + (1 - u) * 1500); ctx.rotate(-.04 + .02 * Math.sin(t * 2)); ctx.save(); ombre(ctx, .6, 60, 30); ctx.fillStyle = '#17171F'; rrect(ctx, -290, -560, 580, 1120, 70); ctx.fill(); ctx.restore(); ctx.save(); rrect(ctx, -262, -532, 524, 1064, 48); ctx.clip(); ctx.fillStyle = '#E9F3EA'; ctx.fillRect(-262, -532, 524, 1064);
    const def = (t - 21.05) * 330; for (let i = 0; i < 14; i++) { const y = -300 + i * 390 - def + 500, g = i % 2; if (y < -780 || y > 800) continue; ctx.save(); ombre(ctx, .18, 14, 5); ctx.fillStyle = g ? '#D5F5CF' : BL; rrect(ctx, g ? -50 : -240, y - 178, 290, 356, 26); ctx.fill(); ctx.restore(); ctx.drawImage(I[NOMS[(i * 5 + 1) % 6]], (g ? -50 : -240) + 21, y - 160, 248, 326); }
    ctx.fillStyle = '#128C5E'; ctx.fillRect(-262, -532, 524, 130); ctx.fillStyle = BL; ctx.beginPath(); ctx.arc(-190, -460, 34, 0, TAU); ctx.fill(); ctx.font = `800 42px ${D}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText('Le quartier', -138, -458); ctx.restore(); ctx.restore();
    for (let i = 0; i < 9; i++) { const q = prog(t, 21.2 + i * .2, 21.85 + i * .2); if (q <= 0 || q >= 1) continue; const s = i % 2 ? 1 : -1, k = E.inOutCubic(q); affiche(ctx, I[NOMS[i % 6]], lerp(540 + s * 720, 540, k), lerp(300 + hash01(i, 3) * 1100, 760, k) - 200 * Math.sin(Math.PI * k), 260, s * (1 - k) * .8, 1 - .72 * k ** 3); }
  }
}
// ------------------------------------------------ 5. le cahier : dessin à la main
function trait(ctx, pts, u, col, lw, g = 1) { if (u <= 0) return null; const P = []; for (let i = 0; i < pts.length - 1; i++) { const [a, b] = [pts[i], pts[i + 1]], n = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 14)); for (let k = 0; k < n; k++) P.push([lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)]); } P.push(pts.at(-1));
  const n = Math.max(2, Math.ceil(P.length * clamp(u))); ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); let q; for (let i = 0; i < n; i++) { q = [P[i][0] + g * 2.6 * noise1(P[i][1] * .03 + i * .11, 5), P[i][1] + g * 2.6 * noise1(P[i][0] * .03 + i * .13, 9)]; i ? ctx.lineTo(...q) : ctx.moveTo(...q); } ctx.stroke(); return u < 1 ? q : null; }
const rect = (x, y, w, h) => [[x, y], [x + w, y + 3], [x + w - 3, y + h], [x + 2, y + h - 2], [x, y - 5]];
const rond = (x, y, a, b) => Array.from({ length: 34 }, (_, i) => [x + a * Math.cos(-1.9 + i * .2), y + b * Math.sin(-1.9 + i * .2) - i * .25]);
function ecrit(ctx, s, x, y, ta, col, u, rot = 0) { if (u <= 0) return null; ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.font = `${ta}px Main`; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; const w = ctx.measureText(s).width, k = clamp(u) * w; ctx.beginPath(); ctx.rect(-8, -ta, k + 8, ta * 1.5); ctx.clip(); ctx.fillStyle = col; ctx.fillText(s, 0, 0); ctx.restore(); return u < 1 ? [x + k, y - ta * .3 + 14 * Math.sin(u * 40)] : null; }
function cahier(ctx, t) {
  const n = Math.floor(t * 6) % 2, B = '#1F3FA8', R = '#D5262B', V = '#15803D'; let c = null; const o = (q) => { if (q) c = q; }; const p = (a, d) => (t - a) / d;
  ctx.save(); ctx.drawImage(TX.pap, 0, -20); ctx.translate(n * .8, n * -.6);
  o(ecrit(ctx, 'Mes 2 formules', 330, 118, 100, B, p(62.95, .8), -.02)); o(trait(ctx, [[332, 146], [560, 138], [862, 128]], p(63.75, .3), R, 8));
  // à l'unité
  o(trait(ctx, rect(150, 200, 370, 560), p(64.0, .45), B, 7)); o(ecrit(ctx, "À l'unité", 192, 288, 88, R, p(64.4, .55))); const mini = (x, y, w, h, a) => { o(trait(ctx, rect(x, y, w, h), p(a, .22), B, 6)); o(trait(ctx, [[x + w * .2, y + h * .22], [x + w * .8, y + h * .2]], p(a + .18, .1), R, 9)); o(trait(ctx, rond(x + w / 2, y + h * .6, w * .22, w * .22), p(a + .24, .16), B, 5)); };
  mini(255, 330, 160, 215, 64.95); o(ecrit(ctx, 'pour les', 205, 640, 66, B, p(65.75, .4))); o(ecrit(ctx, 'urgences !', 200, 715, 76, B, p(66.1, .5)));
  // pack
  o(trait(ctx, rect(590, 200, 410, 560), p(67.15, .4), B, 7)); o(ecrit(ctx, 'Le pack', 672, 288, 92, V, p(67.4, .5))); for (let i = 0; i < 4; i++) mini(622 + i * 92, 335 + (i % 2) * 22, 78, 108, 68.05 + i * .3); o(ecrit(ctx, 'chaque mois', 640, 540, 72, B, p(69.2, .55)));
  o(ecrit(ctx, 'moins cher', 630, 640, 80, R, p(70.1, .5))); o(ecrit(ctx, "à l'unité", 690, 715, 70, R, p(70.7, .4))); o(trait(ctx, rond(792, 655, 200, 88), p(71.2, .55), R, 6));
  o(trait(ctx, [[545, 830], [600, 862], [690, 868], [770, 846], [800, 790]], p(71.9, .4), V, 8)); o(trait(ctx, [[772, 812], [802, 784], [826, 818]], p(72.3, .2), V, 8)); o(ecrit(ctx, 'clients réguliers', 130, 862, 72, V, p(72.0, .7)));
  if (c) { ctx.translate(...c); ctx.rotate(.62 + .06 * Math.sin(t * 34)); ctx.save(); ombre(ctx, .3, 22, 16); ctx.fillStyle = '#F2B632'; ctx.fillRect(-19, -430, 38, 365); ctx.fillStyle = '#E09A1E'; ctx.fillRect(5, -430, 14, 365); ctx.fillStyle = '#F3D9B0'; ctx.beginPath(); ctx.moveTo(-19, -66); ctx.lineTo(19, -66); ctx.lineTo(0, 0); ctx.fill(); ctx.restore(); ctx.fillStyle = '#333'; ctx.beginPath(); ctx.moveTo(-6, -20); ctx.lineTo(6, -20); ctx.lineTo(0, 0); ctx.fill(); }
  ctx.restore();
}
// ------------------------------------------------ étiquettes posées sur les scènes 3D
function puce(ctx, s, x, y, u, col = JA, enc = EN, ta = 62, coche = true, rot = 0) { if (u <= 0) return; ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(u, u); ctx.font = `800 ${ta}px ${D}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; const w = ctx.measureText(s).width, k = coche ? ta * 1.05 : 0, L = w + k + ta * .9, h = ta * 1.6; ctx.save(); ombre(ctx, .4, 22, 9); ctx.fillStyle = col; rrect(ctx, 0, -h / 2, L, h, h * .3); ctx.fill(); ctx.restore(); ctx.fillStyle = enc; ctx.fillText(s, ta * .45 + k, ta * .06); if (coche) { ctx.strokeStyle = enc; ctx.lineWidth = ta * .17; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(ta * .5, 0); ctx.lineTo(ta * .76, ta * .28); ctx.lineTo(ta * 1.22, -ta * .3); ctx.stroke(); } ctx.restore(); }
function illustration(ctx, s, t, I) {
  if (s[0] === 'mur') return mur(ctx, t, I); if (s[0] === 'cahier') return cahier(ctx, t);
  const im = cache.get(plaque(s, t)), h = s[3] === 'demi' ? 960 : H; if (im) { const e = Math.max(W / im.width, h / im.height); ctx.drawImage(im, (W - im.width * e) / 2, (h - im.height * e) / 2, im.width * e, im.height * e); }
  if (s[0] === 'commercant') { puce(ctx, 'Belle', 34, 470, reb(t - 27.49), JA, EN, 56); puce(ctx, 'Rapide', 34, 585, reb(t - 28.26), JA, EN, 56); puce(ctx, 'Pas chère', 34, 700, reb(t - 29.33), JA, EN, 56); }
  if (s[0] === 'maquette') { puce(ctx, 'Rapide', 470, 300, reb(t - 39.36), JA, EN, 70); puce(ctx, 'Abordable', 470, 440, reb(t - 39.96), '#fff', EN, 70); puce(ctx, 'Pro', 470, 580, reb(t - 40.5), RO, '#fff', 70); }
}
// ------------------------------------------------ au-dessus de la tête, pendant le face caméra
function habillage(ctx, t, I) {
  // la guirlande des 5 modèles
  if (t > 54.4 && t < 62.7) { const s = sm(t, 62.2, 62.65), yy = -620 * s; const fil = (x) => 150 + 60 * (1 - ((x - 540) / 540) ** 2) + yy; const u0 = sm(t, 54.4, 54.75); ctx.strokeStyle = '#F6E7C8'; ctx.lineWidth = 6; ctx.beginPath(); for (let x = -10; x <= 1090 * u0; x += 20) x < 0 ? ctx.moveTo(x, fil(x)) : ctx.lineTo(x, fil(x)); ctx.stroke();
    const eclat = t > 60.86 ? 1 + .07 * Math.exp(-(t - 60.86) * 5) * Math.cos((t - 60.86) * 18) : 1;
    [['promo', 54.76], ['ouverture', 55.66], ['soiree', 57.14], ['menu', 58.37], ['recrute', 59.87]].forEach(([n, a], i) => { const q = t - a; if (q <= 0) return; const x = 116 + i * 212, y = fil(x), b = .28 * Math.exp(-q * 2.2) * Math.cos(q * 8) + .018 * Math.sin(t * 1.7 + i); ctx.save(); ctx.translate(x, y - 420 * (1 - out3(q / .22))); ctx.rotate(b); ctx.scale(eclat, eclat); affiche(ctx, I[n], 0, 140, 190, 0, 1, .45, 6); ctx.fillStyle = '#C98C50'; ctx.fillRect(-11, -22, 22, 58); ctx.fillStyle = '#8A5230'; ctx.fillRect(-11, 2, 22, 6); ctx.restore(); }); }
  // trois statuts, puis le prix bien visible
  if (t > 79.6 && t < 86.4) { const s = sm(t, 86.0, 86.35); [['promo', -1], ['menu', 1], ['soiree', 0]].forEach(([n, k], i) => { const u = reb(t - 79.75 - i * .16, 9, 6); if (u <= 0) return; ctx.save(); ctx.translate(540 + k * 292, 285 - (1 - u) * 700 - s * 760 + 8 * Math.sin(t * 1.8 + i)); ctx.rotate(k * .07); const e = k ? .92 : 1.04; ctx.scale(e, e); ctx.save(); ombre(ctx, .5, 34, 14); ctx.fillStyle = '#17171F'; rrect(ctx, -140, -245, 280, 490, 34); ctx.fill(); ctx.restore(); for (let j = 0; j < 3; j++) { ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(-116 + j * 79, -224, 72, 8); ctx.fillStyle = BL; const g = clamp((t - 80) * .55 - j + i * .3); ctx.fillRect(-116 + j * 79, -224, 72 * g, 8); } ctx.drawImage(I[n], -122, -192, 244, 325); ctx.fillStyle = BL; ctx.beginPath(); ctx.arc(-98, 188, 20, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.4)'; rrect(ctx, -66, 176, 150, 24, 12); ctx.fill(); ctx.restore(); });
    ctx.save(); ctx.translate(0, -760 * s); puce(ctx, 'Ton prix ici', 322, 470, reb(t - 83.9), JA, EN, 64, false, -.05); ctx.restore(); }
  // l'autorisation du client
  if (t > 95.1 && t < 101.7) { const s = sm(t, 101.3, 101.65), u = reb(t - 95.2, 9, 6); ctx.save(); ctx.translate(540, 300 - (1 - u) * 600 - 700 * s); ctx.rotate(-.025); ctx.save(); ombre(ctx, .45, 34, 14); ctx.fillStyle = BL; rrect(ctx, -430, -120, 860, 215, 48); ctx.fill(); ctx.beginPath(); ctx.moveTo(-300, 80); ctx.lineTo(-345, 150); ctx.lineTo(-215, 90); ctx.fill(); ctx.restore(); ctx.fillStyle = EN; ctx.font = `700 74px "UI"`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('Je peux montrer', 0, -56); ctx.fillText('votre affiche ?', 0, 30); ctx.restore(); ctx.save(); ctx.translate(0, -700 * s); puce(ctx, 'Oui !', 690, 440, reb(t - 97.0), '#27C26A', '#fff', 62, true, .04); ctx.restore(); }
  // épisodes
  const carte = (x, y, u, n, c, enc, h, sel) => { if (u <= 0) return; ctx.save(); ctx.translate(x, y); ctx.rotate(sel); ctx.scale(u, u); ctx.save(); ombre(ctx, .5, 36, 14); ctx.fillStyle = c; rrect(ctx, -190, -190, 380, 380, 46); ctx.fill(); ctx.restore(); ctx.fillStyle = enc; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `800 58px ${D}`; ctx.fillText('Épisode', 0, -112); ctx.font = `800 250px ${D}`; ctx.fillText(n, 0, 48); ctx.restore(); };
  if (t > 134.8 && t < 139.75) { const s = sm(t, 139.4, 139.7); ctx.save(); ctx.translate(0, -700 * s); carte(300, 300, reb(t - 134.93), '1', JA, EN, 0, -.05 + .015 * Math.sin(t * 3)); carte(780, 300, reb(t - 136.1), '2', RO, BL, 0, .05 - .015 * Math.sin(t * 3)); if (t > 136.05) { ctx.fillStyle = BL; ctx.font = `800 70px ${D}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ombre(ctx, .6, 14, 4); ctx.fillText('ou', 540, 300); } ctx.restore(); }
  if (t > 139.7) { const u = reb(t - 139.8, 8, 5); carte(540, 330 , u, '3', '#27C26A', BL, 0, -.03 + .02 * Math.sin(t * 2)); puce(ctx, 'Montage vidéo', 262, 520, reb(t - 144.2), BL, EN, 62, false, -.03); }
}
function draw(ctx, _u, t, I) {
  ctx.fillStyle = '#120A2A'; ctx.fillRect(0, 0, W, H); const s = sceneA(t);
  // demi-écran : ouverture et fermeture douces
  let d = 0, S = null; for (const q of SC) if (q[3] === 'demi') { const v = Math.min(sm(t, q[1], q[1] + T_), 1 - sm(t, q[2] - T_, q[2])); if (t >= q[1] && t < q[2]) { d = v; S = q; } }
  if (S) { const y = 960 * d; dessineVisage(ctx, t, 0, y, W, H - y, d); ctx.save(); ctx.translate(0, y - 960); ctx.beginPath(); ctx.rect(0, 0, W, 960); ctx.clip(); illustration(ctx, S, t, I); ctx.restore(); ctx.fillStyle = JA; ctx.fillRect(0, y - 5, W, 10); }
  else if (s) { const u = t - s[1], r = s[2] - t; ctx.save();
    if (s[0] === 'mur' && u < .3) { dessineVisage(ctx, t, 0, 0, W, H, 0); ctx.translate(0, H * (1 - out3(u / .3))); }
    else if (s[0] === 'maquette' && u < .3) { const k = out3(u / .3); ctx.save(); ctx.translate(-W * k, 0); dessineVisage(ctx, t, 0, 0, W, H, 0); ctx.restore(); ctx.translate(W * (1 - k), 0); }
    else if (s[0] === 'chrono') { const k = 1 + .14 * Math.exp(-u * 11); ctx.translate(W / 2, H / 2); ctx.scale(k, k); ctx.translate(-W / 2, -H / 2); }
    ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip(); illustration(ctx, s, t, I); ctx.restore();
    if (s[0] === 'interdit' && u < .08) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); } }
  else { dessineVisage(ctx, t, 0, 0, W, H, 0); const g = ctx.createLinearGradient(0, 1180, 0, 1920); g.addColorStop(0, 'rgba(12,5,35,0)'); g.addColorStop(1, 'rgba(12,5,35,.6)'); ctx.fillStyle = g; ctx.fillRect(0, 1180, W, 740); habillage(ctx, t, I); }
  if (!(s?.[0] === 'interdit' && t < s[1] + .08)) sousTitre(ctx, t);
  const f = sm(t, M.dur - .3, M.dur); if (f) { ctx.fillStyle = `rgba(0,0,0,${f})`; ctx.fillRect(0, 0, W, H); }
}
await film({ draw, init, samples: 1, fonts: [`800 40px ${D}`, '700 40px "UI"', '40px Main'], images: Object.fromEntries(NOMS.map((n) => [n, `assets/a_${n}.png`])) });
const seek0 = window.seek;
window.seek = async (t) => { const q = t + 1 / 60, s = sceneA(q); await Promise.all([charge(visage(q)), s?.[4] ? charge(plaque(s, q)) : 0]); seek0(t); };
