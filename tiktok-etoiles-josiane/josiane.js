// Mama Josiane : tresseuse douée, voisine d'Aïcha (épisode « Le secret d'Aïcha »). Tête seule ; le corps vient de body.js.
// Nattes collées (cornrows) tirées vers un gros chignon, bandeau orange, créoles dorées, tablier orange.
import { PAL, face, ell, circ, rr } from './chars.js';
const TAU = Math.PI * 2;
export const SKINJ = { base: '#5e3720', shade: '#482815', light: '#74452b', blush: '#8f4a30' };
export const JOS = { orange: '#e07a2b', orangeD: '#b85f1c', band: '#e07a2b', top: '#6b2d8f', topD: '#4e1f6a' };
function neck(ctx, sk) {
  rr(ctx, -34, 100, 68, 110, 30); ctx.fillStyle = sk.shade; ctx.fill();
  ctx.beginPath(); ctx.moveTo(-50, 192); ctx.quadraticCurveTo(0, 232, 50, 192); ctx.lineTo(34, 170); ctx.lineTo(-34, 170); ctx.closePath(); ctx.fillStyle = sk.base; ctx.fill();
}
export function drawJosiane(ctx, P = {}) {
  const sk = SKINJ, { tilt = 0, breathe = 0, sway = 0 } = P;
  ctx.save(); ctx.translate(0, 4 * breathe);
  neck(ctx, sk);
  ctx.save(); ctx.rotate(tilt);
  // gros chignon haut (derrière la tête)
  circ(ctx, 0, -214, 86, PAL.hair);
  ctx.save(); ctx.strokeStyle = PAL.hairHi; ctx.lineWidth = 8; ctx.lineCap = 'round';
  for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.arc(0, -214, 22 + k * 16, k * 1.3 + sway * 0.2, k * 1.3 + 4); ctx.stroke(); }
  ctx.restore();
  face(ctx, sk, P, 'josiane');
  // calotte de nattes collées
  ctx.beginPath(); ctx.moveTo(-108, -50); ctx.quadraticCurveTo(-112, -170, 0, -176); ctx.quadraticCurveTo(112, -170, 108, -50);
  ctx.quadraticCurveTo(60, -112, 0, -116); ctx.quadraticCurveTo(-60, -112, -108, -50); ctx.closePath(); ctx.fillStyle = PAL.hair; ctx.fill();
  ctx.save(); ctx.strokeStyle = PAL.hairHi; ctx.lineWidth = 7; ctx.lineCap = 'round';
  for (const x of [-84, -50, -16, 18, 52, 86]) {
    ctx.beginPath();
    for (let i = 0; i <= 6; i++) { const t = i / 6, xx = x * (1 - 0.75 * t), yy = -100 - 6 * Math.abs(x) / 30 - 76 * t; ctx.lineTo(xx + (i % 2 ? 5 : -5), yy); }
    ctx.stroke();
  }
  ctx.restore();
  // bandeau orange
  ctx.save(); ctx.lineWidth = 22; ctx.strokeStyle = JOS.band; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-104, -70); ctx.quadraticCurveTo(0, -150, 104, -70); ctx.stroke();
  ctx.restore();
  ell(ctx, 104, -80, 26, 16, JOS.orangeD, 0.6);
  // perles dorées au bout du chignon
  for (const [x, y] of [[-60, -260], [0, -290], [60, -260]]) circ(ctx, x, y, 11, PAL.gold);
  // créoles
  ctx.save(); ctx.strokeStyle = PAL.gold; ctx.lineWidth = 6; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * 100, 78, 24, 0, TAU); ctx.stroke(); } ctx.restore();
  ctx.restore(); ctx.restore();
}
