// Corps entiers façon dessin animé pour Mireille et Aïcha (la tête vient de chars.js).
// drawFull(ctx, who, P) peint le personnage en UNITÉS MODÈLE : ligne des yeux y = 0, pieds vers y = 1080.
// P = paramètres de tête de chars.js (mouth, blink, happy, brow, lookX, hair, sway, talk, blush, tilt)
//   + armL / armR : [épaule, coude] en radians. 0 = bras le long du corps ; l'épaule positive écarte
//     le bras vers l'extérieur et vers le haut ; le coude positif plie l'avant-bras vers le haut/l'intérieur.
//   + walk (phase en radians) et walkAmt (0..1) : pas sur place (genoux qui montent, corps qui rebondit)
//   + sit (bool) : assise (cuisses raccourcies), jump (0..1) : saut, lean (rad) : inclinaison du corps
//   + holdR : objet dans la main droite (côté droit de l'écran) 'phone' | 'billet' | 'comb' | null
import { drawMireille, drawAicha, PAL, SKIN } from './chars.js';
import { drawClarisse, drawTata, drawBiloa, SKIN2, SKIN3, COL, BIL } from './persos.js';
import { drawJosiane, SKINJ, JOS } from './josiane.js';

const TAU = Math.PI * 2;
const LOOK = {
  mireille: { skin: SKIN.mireille, top: '#f2b230', topD: '#d8981b', sleeve: '#f2b230', skirt: '#0f5a3a', skirtD: '#0a3f28', motif: '#f2b230', leg: SKIN.mireille.base, shoe: '#7a2e1f', short: true },
  'clarisse-maison': { skin: SKIN2.clarisse, top: '#3b6fb6', topD: '#2d5791', sleeve: '#3b6fb6', skirt: '#e07a2b', skirtD: '#b85f1c', motif: '#fff3c4', leg: SKIN2.clarisse.base, shoe: '#e2558f', short: true, head: drawClarisse },
  'clarisse-mariage': { skin: SKIN2.clarisse, top: '#0f5a3a', topD: '#0a3f28', sleeve: '#0f5a3a', skirt: '#0f5a3a', skirtD: '#0a3f28', motif: '#f2b230', leg: SKIN2.clarisse.base, shoe: '#f2b230', short: true, dress: true, head: drawClarisse },
  tata: { skin: SKIN2.tata, top: COL.violet, topD: COL.violetD, sleeve: COL.violet, skirt: COL.violet, skirtD: COL.violetD, motif: '#f2b230', leg: SKIN2.tata.base, shoe: '#13281d', dress: true, wide: 1.22, head: drawTata },
  'tata-mariage': { skin: SKIN2.tata, top: '#0f5a3a', topD: '#0a3f28', sleeve: '#0f5a3a', skirt: '#0f5a3a', skirtD: '#0a3f28', motif: '#f2b230', leg: SKIN2.tata.base, shoe: '#13281d', dress: true, wide: 1.22, head: drawTata },
  'tata-noel': { skin: SKIN2.tata, top: '#c0392b', topD: '#962d22', sleeve: '#c0392b', skirt: '#c0392b', skirtD: '#962d22', motif: '#f2b230', leg: SKIN2.tata.base, shoe: '#f2b230', dress: true, wide: 1.22, head: drawTata },
  biloa: { skin: SKIN3, top: BIL.teal, topD: BIL.tealD, sleeve: BIL.teal, skirt: BIL.teal, skirtD: BIL.tealD, motif: BIL.orange, leg: SKIN3.base, shoe: '#7a2e1f', dress: true, wide: 1.12, head: drawBiloa },
  josiane: { skin: SKINJ, top: JOS.top, topD: JOS.topD, sleeve: JOS.top, skirt: '#2c2f38', skirtD: '#1d2027', motif: null, leg: '#2c2f38', shoe: '#7a2e1f', apron: true, apronCol: JOS.orange, short: true, head: drawJosiane },
  'josiane-fete': { skin: SKINJ, top: '#6b2d8f', topD: '#4e1f6a', sleeve: '#6b2d8f', skirt: '#6b2d8f', skirtD: '#4e1f6a', motif: '#f2b230', leg: SKINJ.base, shoe: '#f2b230', short: true, dress: true, head: drawJosiane },
  // Brenda (épisode 4) : tête de chars.js (hair 'defait' puis 'knotless'), tenue de tous les jours puis robe du réveillon
  brenda: { skin: SKIN.mireille, top: '#e2558f', topD: '#c2407a', sleeve: '#e2558f', skirt: '#3b6fb6', skirtD: '#2d5791', motif: null, leg: SKIN.mireille.base, shoe: '#f2b230', short: true, head: drawMireille },
  'brenda-noel': { skin: SKIN.mireille, top: '#c0392b', topD: '#962d22', sleeve: '#c0392b', skirt: '#c0392b', skirtD: '#962d22', motif: '#f2b230', leg: SKIN.mireille.base, shoe: '#f2b230', short: true, dress: true, head: drawMireille },
  // Estelle (épisode 8) : cliente qui attend le dernier moment ; robe dorée pour le 31
  estelle: { skin: SKIN.mireille, top: '#17909a', topD: '#0f6d75', sleeve: '#17909a', skirt: '#6b2d8f', skirtD: '#4e1f6a', motif: '#f2b230', leg: SKIN.mireille.base, shoe: '#e2558f', short: true, head: drawMireille },
  'estelle-fete': { skin: SKIN.mireille, top: '#f2b230', topD: '#d8981b', sleeve: '#f2b230', skirt: '#f2b230', skirtD: '#d8981b', motif: '#fff3c4', leg: SKIN.mireille.base, shoe: '#c0392b', short: true, dress: true, head: drawMireille },
  aicha: { skin: SKIN.aicha, top: '#ffffff', topD: '#e9ece8', sleeve: '#ffffff', skirt: '#2c2f38', skirtD: '#1d2027', motif: null, leg: '#2c2f38', shoe: '#13281d', apron: true },
};

function seg(ctx, x0, y0, len, ang) { return [x0 + Math.sin(ang) * len, y0 + Math.cos(ang) * len]; }
function stroke(ctx, pts, w, col) {
  ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); ctx.restore();
}
function circ(ctx, x, y, r, col) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = col; ctx.fill(); }
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }

function holdItem(ctx, item, x, y, ang) {
  if (!item) return;
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  if (item === 'phone') {
    rr(ctx, -30, -70, 60, 108, 12); ctx.fillStyle = PAL.ink; ctx.fill();
    rr(ctx, -24, -63, 48, 94, 8); ctx.fillStyle = PAL.green; ctx.fill();
    ctx.fillStyle = PAL.gold; ctx.fillRect(-16, -52, 32, 7); ctx.fillStyle = '#fff'; ctx.fillRect(-16, -38, 24, 5); ctx.fillRect(-16, -28, 30, 5);
  } else if (item === 'billet') {
    rr(ctx, -50, -48, 100, 54, 6); ctx.fillStyle = '#7fb48d'; ctx.fill();
    ctx.strokeStyle = '#3f7a52'; ctx.lineWidth = 3; rr(ctx, -43, -41, 86, 40, 4); ctx.stroke();
    circ(ctx, 0, -21, 11, '#3f7a52');
  } else if (item === 'comb') {
    ctx.fillStyle = PAL.ink; ctx.fillRect(-8, -80, 16, 60); for (let i = 0; i < 6; i++) ctx.fillRect(8, -78 + i * 10, 18, 4);
  }
  ctx.restore();
}

function arm(ctx, L, side, sh, el, item) {
  // side = -1 (gauche écran) / +1 (droite écran)
  const sx = side * 118 * (L.wide || 1), sy = 238;
  const a1 = side * sh, a2 = side * (sh - el);
  const [ex, ey] = seg(ctx, sx, sy, 165, a1);
  const [hx, hy] = seg(ctx, ex, ey, 150, a2);
  // haut du bras : manche si manches courtes
  if (L.short) {
    const [mx, my] = seg(ctx, sx, sy, 70, a1);
    stroke(ctx, [[sx, sy], [ex, ey], [hx, hy]], 44, L.skin.base);
    stroke(ctx, [[sx, sy], [mx, my]], 52, L.sleeve);
  } else {
    const [mx, my] = seg(ctx, sx, sy, 80, a1);
    stroke(ctx, [[sx, sy], [ex, ey], [hx, hy]], 44, L.skin.base);
    stroke(ctx, [[sx, sy], [mx, my]], 54, L.sleeve);
  }
  circ(ctx, hx, hy, 28, L.skin.base);
  if (item) holdItem(ctx, item, hx, hy - 6, a2 * 0.3);
  return [hx, hy];
}

function leg(ctx, L, side, P, lift, sit) {
  const hx = side * 52, hy = 640;
  let kx, ky, fx, fy;
  if (sit) { kx = side * 70; ky = hy + 60; fx = side * 76; fy = ky + 230; }
  else {
    kx = side * (54 + 26 * lift); ky = hy + 210 - 80 * lift;
    fx = side * (52 + 6 * lift); fy = ky + 210 - 60 * lift;
  }
  stroke(ctx, [[hx, hy], [kx, ky], [fx, fy]], 50, L.leg);
  // chaussure
  ctx.save(); ctx.beginPath(); ctx.ellipse(fx + side * 14, fy + 18, 40, 20, 0, 0, TAU); ctx.fillStyle = L.shoe; ctx.fill(); ctx.restore();
}

export function drawFull(ctx, who, P = {}) {
  const L = LOOK[P.outfit ? who + '-' + P.outfit : who] || LOOK[who + '-maison'];
  const { walk = 0, walkAmt = 0, sit = false, jump = 0, lean = 0, armL = [0.12, 0.1], armR = [0.12, 0.1], holdR = null, holdL = null } = P;
  const liftL = walkAmt * Math.max(0, Math.sin(walk)), liftR = walkAmt * Math.max(0, -Math.sin(walk));
  const bob = -walkAmt * 18 * Math.abs(Math.sin(walk)) - jump * 160;
  ctx.save();
  ctx.translate(0, bob);
  // ombre au sol (ne monte pas avec le saut)
  ctx.save(); ctx.translate(0, -bob); ctx.globalAlpha = 0.18 * (1 - 0.5 * jump);
  ctx.beginPath(); ctx.ellipse(0, sit ? 1000 : 1102, 170 * (1 - 0.3 * jump), 26, 0, 0, TAU); ctx.fillStyle = '#000'; ctx.fill(); ctx.restore();
  ctx.rotate(lean);
  const wide = L.wide || 1;
  ctx.save(); ctx.scale(wide, 1);
  // jambes
  leg(ctx, L, -1, P, liftL, sit); leg(ctx, L, 1, P, liftR, sit);
  // bas : robe longue (Clarisse au mariage, Tata), jupe wax (Mireille, Clarisse) ou pantalon + tablier (Aïcha)
  if (L.dress) {
    const lo = sit ? 900 : 1060;
    ctx.beginPath(); ctx.moveTo(-104, 500); ctx.lineTo(104, 500); ctx.quadraticCurveTo(170, 800, 190, lo);
    ctx.quadraticCurveTo(0, lo + 30, -190, lo); ctx.quadraticCurveTo(-170, 800, -104, 500); ctx.closePath();
    ctx.fillStyle = L.skirt; ctx.fill();
    ctx.save(); ctx.clip(); ctx.fillStyle = L.motif;
    for (let r = 0; r < 10; r++) for (let c = -6; c <= 6; c++) {
      const x = c * 48 + (r % 2) * 24, y = 540 + r * 56;
      ctx.beginPath(); ctx.arc(x, y, 12, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(x, y, 5, 0, TAU); ctx.fillStyle = L.skirtD; ctx.fill(); ctx.fillStyle = L.motif;
    }
    ctx.restore();
  } else if (L.skirt && !L.apron) {
    ctx.beginPath(); ctx.moveTo(-100, 520); ctx.lineTo(100, 520); ctx.quadraticCurveTo(150, 700, 170, sit ? 760 : 800);
    ctx.quadraticCurveTo(0, sit ? 790 : 830, -170, sit ? 760 : 800); ctx.quadraticCurveTo(-150, 700, -100, 520); ctx.closePath();
    ctx.fillStyle = L.skirt; ctx.fill();
    ctx.save(); ctx.clip(); ctx.fillStyle = L.motif;
    for (let r = 0; r < 5; r++) for (let c = -5; c <= 5; c++) {
      const x = c * 44 + (r % 2) * 22, y = 560 + r * 56;
      ctx.beginPath(); ctx.moveTo(x, y - 14); ctx.lineTo(x + 12, y); ctx.lineTo(x, y + 14); ctx.lineTo(x - 12, y); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  } else {
    ctx.beginPath(); ctx.moveTo(-104, 520); ctx.lineTo(104, 520); ctx.lineTo(110, 680); ctx.lineTo(-110, 680); ctx.closePath(); ctx.fillStyle = L.skirt; ctx.fill();
  }
  // buste
  ctx.beginPath();
  ctx.moveTo(-120, 220); ctx.quadraticCurveTo(-150, 240, -146, 320); ctx.lineTo(-104, 540);
  ctx.lineTo(104, 540); ctx.lineTo(146, 320); ctx.quadraticCurveTo(150, 240, 120, 220);
  ctx.quadraticCurveTo(60, 196, 0, 200); ctx.quadraticCurveTo(-60, 196, -120, 220); ctx.closePath();
  ctx.fillStyle = L.top; ctx.fill();
  ctx.beginPath(); ctx.moveTo(-56, 200); ctx.quadraticCurveTo(0, 252, 56, 200); ctx.fillStyle = L.topD; ctx.fill();
  if (L.apron) {
    ctx.beginPath(); ctx.moveTo(-92, 330); ctx.quadraticCurveTo(0, 312, 92, 330); ctx.lineTo(120, sit ? 760 : 820); ctx.lineTo(-120, sit ? 760 : 820); ctx.closePath();
    ctx.fillStyle = L.apronCol || PAL.green; ctx.fill();
    stroke(ctx, [[-84, 332], [-50, 214]], 12, L.apronCol || PAL.green); stroke(ctx, [[84, 332], [50, 214]], 12, L.apronCol || PAL.green);
    rr(ctx, -54, 460, 108, 74, 12); ctx.fillStyle = PAL.gold; ctx.fill();
    ctx.fillStyle = PAL.ink; ctx.fillRect(-30, 440, 60, 12); for (let i = 0; i < 7; i++) ctx.fillRect(-28 + i * 9, 452, 4, 14);
  } else {
    // ceinture
    ctx.fillStyle = L.topD; ctx.fillRect(-104, 516, 208, 26);
  }
  ctx.restore();
  // tête + cou (chars.js / persos.js, sans buste)
  (L.head || (who === 'mireille' ? drawMireille : drawAicha))(ctx, { ...P, body: false, arm: null });
  // bras devant
  arm(ctx, L, -1, armL[0], armL[1], holdL);
  arm(ctx, L, 1, armR[0], armR[1], holdR);
  ctx.restore();
}

// Poses prêtes à l'emploi (épaule, coude)
export const POSE = {
  rest: { armL: [0.12, 0.1], armR: [0.12, 0.1] },
  hips: { armL: [0.55, 1.15], armR: [0.55, 1.15] },              // poings sur les hanches
  phone: { armL: [0.12, 0.1], armR: [-0.35, 2.3] },             // téléphone devant la poitrine
  phoneUp: { armL: [-0.2, 2.5], armR: [-0.35, 2.3] },           // deux mains sur le téléphone
  wave: (t) => ({ armL: [0.12, 0.1], armR: [2.3, -0.6 + 0.35 * Math.sin(t * TAU * 2)] }),
  joy: { armL: [2.6, -0.3], armR: [2.6, -0.3] },                  // bras levés
  hair: { armL: [2.2, 4.77], armR: [0.12, 0.1] },                // main dans les cheveux
  braid: (t) => ({ armL: [0.9 + 0.12 * Math.sin(t * 7), 2.14], armR: [0.9 + 0.12 * Math.sin(t * 7 + 1.5), 2.14] }),
  give: { armL: [0.12, 0.1], armR: [1.15, 0.25] },              // tend la main (billet)
  welcome: { armL: [1.1, 0.4], armR: [1.1, 0.4] },              // bras ouverts
  think: { armL: [0.2, 2.93], armR: [0.12, 0.1] },               // main au menton
};
