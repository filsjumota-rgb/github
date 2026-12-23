// « La tresseuse du jour », version dessin animé (22 s). Contenu : fiches/<nom>/fiche.json (mêmes fiches que tresseuse-du-jour) ;
// champ facultatif "quartiers": [...]. Josiane présente ; les photos sont celles de la tresseuse, jamais modifiées.
import { W, H, TAU, clamp, lerp, prog, E, hash01, rrect, layout, font, text, fitSize, cover, film } from './lib/motion.js';
import { drawFull, POSE } from './body.js';
const { fiche } = await (await fetch('courante.json')).json(), F = await (await fetch(`fiches/${fiche}/fiche.json`)).json();
const PH = F.photos.slice(0, 6), ST = F.styles.slice(0, 4), QU = (F.quartiers || [F.quartier]).slice(0, 4);
const C = { green: '#0f5a3a', deep: '#0a3f28', gold: '#f2b230', ink: '#13281d', white: '#fff', cream: '#fcefd0', red: '#c0392b', orange: '#e07a2b', violet: '#6b2d8f', grey: '#5d6b63', wa: '#1faa53' }, D = 'Display', UI = 'UI';
const T = { photos: 3, mur: 8.4, plan: 10, prix: 13, tel: 16, fin: 19 }, PAS = (T.mur - T.photos) / PH.length;
const sm = (t, a, b) => { const u = clamp((t - a) / (b - a)); return u * u * (3 - 2 * u); }, reb = (t, w = 11, d = 6.5) => (t <= 0 ? 0 : 1 - Math.exp(-d * t) * Math.cos(w * t)), FCFA = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, '\u00a0') + ' FCFA';
const cli = (t, s = 0) => (((t + s) % 2.7) < .12 ? 1 : 0), stand = (ctx, who, x, Y, s, P) => { ctx.save(); ctx.translate(x, Y - 1100 * s); ctx.scale(s, s); drawFull(ctx, who, P); ctx.restore(); };
function braid(ctx, y, h, col, bg, sh = 0) { ctx.fillStyle = bg; ctx.fillRect(0, y, W, h); ctx.fillStyle = col; const o = ((sh % h) + h) % h; for (let x = -2 * h + o; x < W + 2 * h; x += h) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + h / 2, y + h / 2); ctx.lineTo(x, y + h); ctx.fill(); ctx.beginPath(); ctx.moveTo(x + h / 2, y + h / 2); ctx.lineTo(x + h, y); ctx.lineTo(x + h, y + h); ctx.fill(); } }
function bande(ctx, s, x, y, taille, k, { bg = C.green, col = C.white, rot = 0, max = 860, al = 'center' } = {}) {
  if (k <= 0) return; const ta = fitSize(ctx, s, 800, D, max, taille, -.02), f = font(ta, 800, D), w = layout(ctx, s, f, -.02 * ta).width, cx = al === 'left' ? x + w / 2 + ta * .38 : x;
  ctx.save(); ctx.translate(cx, y); ctx.rotate(rot); const e = lerp(.55, 1, k); ctx.scale(e, e); ctx.globalAlpha = clamp(k * 2.5); ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.25)'; ctx.shadowBlur = 22; ctx.shadowOffsetY = 8; ctx.fillStyle = bg; rrect(ctx, -w / 2 - ta * .38, -ta * .72, w + ta * .76, ta * 1.42, ta * .3); ctx.fill(); ctx.restore(); text(ctx, s, -w / 2, ta * .35, f, col, 'left', -.02 * ta); ctx.restore();
}
function pin(ctx, x, y, s, col = C.red) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, -62, 34, Math.PI * .85, Math.PI * .15); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.arc(0, -62, 13, 0, TAU); ctx.fillStyle = C.white; ctx.fill(); ctx.restore(); }
function mur(ctx) { ctx.fillStyle = '#f7e2cc'; ctx.fillRect(0, 0, W, H); ctx.fillStyle = 'rgba(224,122,43,.10)'; for (let i = 0; i < 9; i++) ctx.fillRect(i * 130, 0, 65, H); ctx.fillStyle = '#d9c2a0'; ctx.fillRect(0, 1700, W, H); ctx.fillStyle = '#c4a983'; ctx.fillRect(0, 1700, W, 16); braid(ctx, 0, 60, C.orange, C.violet); }
function cadre(ctx, IMG, i, x, y, w, h) { const p = PH[i]; ctx.save(); ctx.shadowColor = 'rgba(60,30,10,.4)'; ctx.shadowBlur = 34; ctx.shadowOffsetY = 16; ctx.fillStyle = C.gold; rrect(ctx, x - 20, y - 20, w + 40, h + 40, 26); ctx.fill(); ctx.restore(); ctx.fillStyle = C.white; rrect(ctx, x - 9, y - 9, w + 18, h + 18, 16); ctx.fill(); ctx.save(); rrect(ctx, x, y, w, h, 10); ctx.clip(); cover(ctx, IMG['p' + i], x, y, w, h, { fx: p.fx ?? .5, fy: p.fy ?? .5, zoom: p.zoom ?? 1 }); ctx.restore(); }
function confettis(ctx, t, t0, n = 60) { const u = t - t0; if (u < 0) return; for (let i = 0; i < n; i++) { const x = W * hash01(i, 1) + 50 * Math.sin(u * 2 + i), y = -80 - 700 * hash01(i, 2) + u * (460 + 420 * hash01(i, 3)); if (y > H + 40) continue; ctx.save(); ctx.translate(x, y); ctx.rotate(u * 3 * (hash01(i, 4) - .5) + i); ctx.scale(1, Math.cos(u * 7 + i)); ctx.fillStyle = [C.gold, C.white, '#2fae6b', C.red][i % 4]; ctx.fillRect(-11, -17, 22, 34); ctx.restore(); } }
// A : la cliente cherche (0..3)
function sA(ctx, t) {
  mur(ctx); ctx.beginPath(); ctx.arc(540, 1180, 400, 0, TAU); ctx.fillStyle = '#d4e6ee'; ctx.fill(); ctx.lineWidth = 26; ctx.strokeStyle = C.violet; ctx.stroke();
  const h = sm(t, 1.5, 1.8); stand(ctx, 'mireille', 540, 1960, .9, { armL: [lerp(2.1, .12, h), lerp(4.5, .1, h)], armR: [-.35, 2.3], holdR: 'phone', hair: 'defait', mouth: h > .5 ? 'smile' : 'worry', brow: h > .5 ? .6 : -1, lookX: lerp(-.5, .3, h), lookY: .5, blink: cli(t), sway: .3 * Math.sin(t * 3), tilt: .05 * Math.sin(t * 2.5) });
  bande(ctx, 'Tu cherches', 540, 215, 112, reb(t + .1), { bg: C.white, col: C.ink, rot: -.02 }); bande(ctx, 'une tresseuse', 540, 385, 112, reb(t - .4), { bg: C.white, col: C.ink, rot: -.02 }); bande(ctx, `à ${F.ville} ?`, 540, 572, 136, reb(t - .95), { bg: C.gold, col: C.ink, rot: -.02 });
}
// B : ses réalisations (3..10)
function sB(ctx, t, IMG) {
  mur(ctx); const X = 324, Y = 360, w = 696, h = 940, n = PH.length;
  if (t < T.mur) {
    const i = clamp(Math.floor((t - T.photos) / PAS), 0, n - 1), u = t - T.photos - i * PAS;
    for (const [j, a] of [[i - 1, 1], [i, 0]]) { if (j < 0 || (a && u > .35)) continue; const q = a ? E.inCubic(clamp(u / .35)) : E.outCubic(clamp(u / .4)); ctx.save(); ctx.translate(X + w / 2, 60); ctx.rotate(a ? .5 * q : .06 * Math.cos(u * 7) * Math.exp(-u * 3)); ctx.translate(a ? 1100 * q : 0, a ? 0 : -1400 * (1 - q)); ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-w * .32, Y - 78); ctx.lineTo(0, 0); ctx.lineTo(w * .32, Y - 78); ctx.stroke(); cadre(ctx, IMG, j, -w / 2, Y - 60, w, h); ctx.restore(); }
  } else {
    const m = Math.min(n, 4), k = t - T.mur; for (let j = 0; j < m; j++) { const e = reb(k + .1 - j * .05, 10, 7), cw = 330, ch = 445, x = X + (j % 2) * (cw + 36), y = Y + (j > 1 ? ch + 50 : 0); if (e <= 0) continue; ctx.save(); ctx.translate(x + cw / 2, y + ch / 2); ctx.scale(e, e); ctx.rotate((j % 2 ? 1 : -1) * .02); cadre(ctx, IMG, j, -cw / 2, -ch / 2, cw, ch); ctx.restore(); }
  }
  const pt = .07 * Math.sin(t * 4), e = E.outBack(prog(t, T.photos - .05, T.photos + .45)); stand(ctx, 'josiane', lerp(-260, 172, e), 1960, .72, { armL: [.55, 1.15], armR: [1.95 + pt, -.2], mouth: 'grin', happy: t > T.mur ? 1 : 0, lookX: .8, lookY: -.6, blink: cli(t), sway: t, tilt: .04 * Math.sin(t * 3) });
  bande(ctx, 'La tresseuse du jour', 540, 200, 92, reb(t - T.photos - .1), { rot: -.015 });
  bande(ctx, F.nom, 672, 1430, 104, reb(t - T.photos - .5), { bg: C.gold, col: C.ink, max: 610 }); bande(ctx, 'Ses réalisations', 672, 1575, 60, reb(t - T.photos - .8), { bg: C.white, col: C.green, max: 600 });
}
// C : sa ville et ses quartiers (10..13) ; plan décoratif, pas une vraie carte
function sC(ctx, t) {
  const u = t - T.plan; ctx.fillStyle = '#e4eccf'; ctx.fillRect(0, 0, W, H); ctx.save(); const z = lerp(1.22, 1, E.outCubic(clamp(u / 1.1))); ctx.translate(540, 1000); ctx.scale(z, z); ctx.rotate(-.05); ctx.translate(-540, -1000);
  for (let r = 0; r < 13; r++) for (let c = 0; c < 8; c++) { const x = -160 + c * 180, y = -120 + r * 180, v = hash01(r * 8 + c, 5); ctx.fillStyle = v > .8 ? '#a9d08a' : v > .5 ? '#fbe7c3' : v > .25 ? '#f6d6b8' : '#efe0f3'; rrect(ctx, x, y, 146, 146, 22); ctx.fill(); if (v > .8) { ctx.fillStyle = '#5f9b52'; for (const [a, b] of [[45, 50], [96, 88], [50, 104]]) { ctx.beginPath(); ctx.arc(x + a, y + b, 21, 0, TAU); ctx.fill(); } } else { ctx.fillStyle = v > .5 ? C.orange : C.violet; ctx.globalAlpha = .8; ctx.beginPath(); ctx.moveTo(x + 34, y + 70); ctx.lineTo(x + 73, y + 36); ctx.lineTo(x + 112, y + 70); ctx.fill(); ctx.globalAlpha = 1; ctx.fillStyle = C.white; ctx.fillRect(x + 44, y + 70, 58, 44); ctx.fillStyle = C.ink; ctx.fillRect(x + 65, y + 86, 17, 28); } }
  ctx.lineCap = 'round'; ctx.strokeStyle = '#8fcbe8'; ctx.lineWidth = 120; ctx.beginPath(); ctx.moveTo(-200, 640); ctx.bezierCurveTo(300, 760, 200, 1500, 760, 2100); ctx.stroke(); ctx.strokeStyle = C.white; ctx.lineWidth = 54; ctx.beginPath(); ctx.moveTo(-100, 1500); ctx.lineTo(1200, 860); ctx.moveTo(740, -100); ctx.lineTo(900, 2100); ctx.stroke(); ctx.strokeStyle = C.gold; ctx.lineWidth = 7; ctx.setLineDash([32, 26]); ctx.stroke(); ctx.setLineDash([]); ctx.restore();
  bande(ctx, 'Où la trouver ?', 540, 210, 100, reb(u - .05), { rot: -.015 }); bande(ctx, F.ville, 540, 405, 140, reb(u - .35), { bg: C.gold, col: C.ink });
  const n = QU.length, P = n === 1 ? [[540, 960]] : [[330, 740], [740, 850], [340, 1010], [740, 1130]];
  QU.forEach((q, i) => { const k = u - .7 - i * .25; if (k <= 0) return; const [x, y] = P[i], b = E.outBack(clamp(k / .4)), r = clamp((k - .3) / .6), s = n === 1 ? 2.6 : 1.7; if (r > 0 && r < 1) { ctx.save(); ctx.globalAlpha = 1 - r; ctx.strokeStyle = C.red; ctx.lineWidth = 14; ctx.beginPath(); ctx.ellipse(x, y, 200 * r, 70 * r, 0, 0, TAU); ctx.stroke(); ctx.restore(); } ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(x, y, 40 * b, 14 * b, 0, 0, TAU); ctx.fill(); pin(ctx, x, y - 700 * (1 - Math.min(1, b)), s); bande(ctx, q, x, y + (n === 1 ? 110 : 70), n === 1 ? 104 : 64, reb(k - .25), { bg: C.white, col: C.ink, max: n === 1 ? 820 : 400 }); });
  if (F.domicile) bande(ctx, 'Se déplace à domicile', 690, 1590, 60, reb(u - 1.5), { max: 580 });
  stand(ctx, 'mireille', lerp(-250, 190, E.outCubic(clamp(u / 1.3))), 1990, .56, { walk: u * 9, walkAmt: 1 - sm(u, 1.1, 1.4), armR: [lerp(.3, 2, sm(u, 1.2, 1.5)), 0], hair: 'defait', mouth: 'grin', happy: u > 1.6 ? 1 : 0, lookX: .6, lookY: -.6, blink: cli(t) });
}
// D : ses prix (13..16)
function sD(ctx, t) {
  const u = t - T.prix; mur(ctx); bande(ctx, 'Ses prix', 540, 220, 130, reb(u - .02), { rot: -.015 });
  ST.forEach((s, i) => { const k = reb(u - .3 - i * .32, 10, 7), y = 360 + i * 160; if (k <= 0) return; ctx.save(); ctx.translate(540 + 700 * (1 - Math.min(1, k)), y + 72); ctx.shadowColor = 'rgba(60,30,10,.25)'; ctx.shadowBlur = 22; ctx.shadowOffsetY = 8; ctx.fillStyle = C.white; rrect(ctx, -460, -72, 920, 144, 32); ctx.fill(); ctx.shadowColor = 'transparent'; ctx.fillStyle = C.gold; rrect(ctx, -460, -72, 20, 144, [32, 0, 0, 32]); ctx.fill(); const p = FCFA(s.prix), pw = layout(ctx, p, font(60, 800, D), 0).width; text(ctx, p, 428, 21, font(60, 800, D), C.green, 'right'); text(ctx, s.nom, -410, 18, font(fitSize(ctx, s.nom, 700, UI, 800 - pw, 52), 700, UI), C.ink); ctx.restore(); });
  const y = 360 + ST.length * 160 + 44; ctx.save(); ctx.globalAlpha = sm(u, 1.4, 1.8); text(ctx, 'Prix indicatifs, mèches non comprises sauf mention.', 540, y, font(38, 600, UI), C.grey, 'center'); ctx.restore();
  stand(ctx, 'josiane', 330, 2040, .63, { armL: [.55, 1.15], armR: [2.3 + .08 * Math.sin(t * 5), -.2], mouth: 'grin', lookX: .3, lookY: -.8, blink: cli(t, 1), sway: t }); stand(ctx, 'mireille', 770, 2040, .63, { ...(u > 1.5 ? POSE.joy : POSE.phoneUp), hair: 'defait', mouth: 'grin', happy: u > 1.5 ? 1 : 0, lookX: -.3, lookY: -.8, blink: cli(t), jump: u > 1.5 ? .1 * Math.abs(Math.sin(u * 6)) : 0 });
}
// E : elle ouvre le profil et écrit sur WhatsApp (16..19)
function sE(ctx, t, IMG) {
  const u = t - T.tel; ctx.fillStyle = C.gold; ctx.fillRect(0, 0, W, H); braid(ctx, H - 110, 110, C.green, C.gold, t * 40);
  const k = E.outBack(clamp(u / .5)), x = 380, w = 600, y = 420 + 1300 * (1 - k), h = 1130; ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 18; ctx.fillStyle = '#101512'; rrect(ctx, x, y, w, h, 76); ctx.fill(); ctx.restore(); ctx.save(); rrect(ctx, x + 20, y + 20, w - 40, h - 40, 58); ctx.clip(); ctx.fillStyle = C.white; ctx.fillRect(x, y, w, h);
  const p = PH[0]; cover(ctx, IMG.p0, x + 20, y + 20, w - 40, 560, { fx: p.fx ?? .5, fy: p.fy ?? .4, zoom: p.zoom ?? 1 }); text(ctx, F.nom, x + 60, y + 670, font(fitSize(ctx, F.nom, 800, D, 480, 66, -.02), 800, D), C.ink); pin(ctx, x + 78, y + 752, .52); const l = `${QU[0]}, ${F.ville}`; text(ctx, l, x + 110, y + 746, font(fitSize(ctx, l, 700, UI, 420, 42), 700, UI), C.grey);
  const tap = 1.15, pr = Math.exp(-(((u - tap) / .09) ** 2)); ctx.save(); ctx.translate(x + w / 2, y + 850); ctx.scale(1 - .07 * pr, 1 - .07 * pr); ctx.fillStyle = C.wa; rrect(ctx, -240, -62, 480, 124, 36); ctx.fill(); text(ctx, 'WhatsApp', 0, 21, font(60, 800, D), C.white, 'center'); ctx.restore();
  const r = clamp((u - tap) / .5); if (r > 0 && r < 1) { ctx.save(); ctx.globalAlpha = .5 * (1 - r); ctx.fillStyle = C.wa; ctx.beginPath(); ctx.arc(x + w / 2, y + 850, 420 * r, 0, TAU); ctx.fill(); ctx.restore(); }
  const b = reb(u - 1.45, 10, 6); if (b > 0) { ctx.save(); ctx.translate(x + w - 50, y + 1080); ctx.scale(b, b); ctx.shadowColor = 'rgba(0,0,0,.2)'; ctx.shadowBlur = 16; ctx.fillStyle = '#d9fdd3'; rrect(ctx, -480, -142, 480, 142, 30); ctx.fill(); ctx.shadowColor = 'transparent'; text(ctx, 'Bonjour, vous êtes', -448, -86, font(43, 700, UI), C.ink); text(ctx, 'libre samedi ?', -448, -32, font(43, 700, UI), C.ink); ctx.restore(); } ctx.restore();
  if (u > .55 && u < 1.6) { const a = sm(u, .55, 1.05), o = 1 - sm(u, 1.3, 1.55); ctx.save(); ctx.globalAlpha = o; ctx.translate(lerp(1000, 760, a), lerp(1700, y + 870, a)); ctx.rotate(-.35); ctx.fillStyle = '#9a623f'; rrect(ctx, -30, 0, 60, 330, 30); ctx.fill(); ctx.fillStyle = '#f6c9b0'; rrect(ctx, -18, 8, 36, 44, 18); ctx.fill(); ctx.restore(); }
  stand(ctx, 'mireille', 200, 1960, .72, { armL: [.12, .1], armR: [-.35, 2.3], holdR: 'phone', hair: 'defait', mouth: 'grin', happy: u > 1.5 ? 1 : 0, lookX: .7, lookY: .2, blink: cli(t), sway: .3 * Math.sin(t * 3), jump: u > 1.5 ? .08 * Math.abs(Math.sin(u * 7)) : 0 });
  bande(ctx, 'Ouvre son profil', 540, 180, 92, reb(u - .05), { rot: -.015 }); bande(ctx, 'et écris-lui', 540, 330, 86, reb(u - .4), { rot: -.015 });
}
// F : fin (19..22)
function sF(ctx, t) {
  const u = t - T.fin; ctx.fillStyle = C.green; ctx.fillRect(0, 0, W, H); ctx.save(); ctx.translate(540, 1300); ctx.rotate(t * .12); ctx.globalAlpha = .15; ctx.fillStyle = C.gold; for (let i = 0; i < 14; i++) { ctx.rotate(TAU / 14); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(1900, -170); ctx.lineTo(1900, 170); ctx.fill(); } ctx.restore(); braid(ctx, 0, 70, C.gold, C.green, -t * 60); confettis(ctx, t, T.fin);
  const d = .5 + .5 * Math.sin(u * 5); stand(ctx, 'josiane', 320, 1930, .78, { armL: [lerp(2.6, 2.2, d), -.2], armR: [.55, 1.15], mouth: 'grin', happy: 1, sway: t, jump: .08 * d }); stand(ctx, 'mireille', 760, 1930, .78, { armL: [.12, .1], armR: [lerp(2.2, 2.6, d), -.2], hair: 'knotless', mouth: 'grin', happy: 1, sway: .5 * Math.sin(t * 4), jump: .08 * (1 - d) }); braid(ctx, H - 90, 90, C.gold, C.green, t * 60);
  bande(ctx, 'Trouve ta tresseuse sur', 540, 200, 78, reb(u + .05), { bg: C.white, col: C.ink }); bande(ctx, 'tresseuses237.com', 540, 362, 118, reb(u - .25), { bg: C.gold, col: C.ink, max: 880 });
  const k = reb(u - .7, 10, 6.5); if (k > 0) { ctx.save(); ctx.translate(540, 530); ctx.scale(k, k); ctx.fillStyle = C.white; rrect(ctx, -430, -62, 860, 124, 62); ctx.fill(); ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.strokeStyle = C.green; ctx.beginPath(); ctx.arc(-360, -6, 24, 0, TAU); ctx.moveTo(-342, 12); ctx.lineTo(-324, 30); ctx.stroke(); const n = Math.floor(clamp((u - 1) / .7) * F.nom.length), z = fitSize(ctx, F.nom, 700, UI, 660, 58); if (n) text(ctx, F.nom.slice(0, n), -286, z * .35, font(z, 700, UI), C.ink); else text(ctx, 'Quartier ou nom', -286, 18, font(50, 600, UI), '#9aa69f'); ctx.restore(); }
  const g = sm(u, 1.6, 1.9); ctx.save(); ctx.globalAlpha = g; text(ctx, 'Gratuit pour les clientes', 540, 670, font(52, 700, UI), C.cream, 'center'); ctx.restore();
}
const SC = [[0, sA], [T.photos, sB], [T.plan, sC], [T.prix, sD], [T.tel, sE], [T.fin, sF]];
await film({ samples: 1, fonts: [font(100, 800, D), font(40, 700, UI), font(40, 600, UI)], images: Object.fromEntries(PH.map((p, i) => ['p' + i, `fiches/${fiche}/${p.fichier}`])),
  draw(ctx, _u, t, IMG) {
    let i = 0; while (i + 1 < SC.length && t >= SC[i + 1][0]) i++; SC[i][1](ctx, t, IMG);
    // natte qui balaie l'écran à chaque changement de scène
    for (const [a] of SC.slice(1)) { const q = (t - a + .26) / .52; if (q > 0 && q < 1) { const y = lerp(H + 160, -H - 400, E.inOutCubic(q)); ctx.fillStyle = C.green; ctx.fillRect(0, y, W, H + 240); braid(ctx, y - 100, 100, C.gold, C.green, t * 60); braid(ctx, y + H + 240, 100, C.gold, C.green, t * 60); } }
    if (F.exemple) { ctx.save(); ctx.translate(W - 118, 118); ctx.rotate(Math.PI / 4); ctx.fillStyle = C.red; ctx.fillRect(-300, -30, 600, 60); text(ctx, 'EXEMPLE', 0, 14, font(40, 800, D), C.white, 'center', 3); ctx.restore(); }
  } });
