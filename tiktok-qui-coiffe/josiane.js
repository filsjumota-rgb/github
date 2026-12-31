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
  const sk = SKINJ, { tilt = 0, breathe = 0, sway = 0, hair = 'chignon' } = P;
  ctx.save(); ctx.translate(0, 4 * breathe);
  // nouvelle coiffure (épisode 9) : nattes collées qui finissent en longues tresses perlées, derrière les épaules
  if (hair === 'nouveau') {
    ctx.save(); ctx.rotate(tilt);
    for (let i = 0; i < 16; i++) {
      const a = -1 + (2 * i) / 15, x0 = a * 98, y0 = -110 + Math.abs(a) * 70, x1 = x0 * 1.6 + sway * 45 * (0.6 + 0.4 * Math.abs(a)), y1 = 345 - 30 * Math.abs(a);
      ctx.strokeStyle = i % 2 ? PAL.hair : PAL.hairHi; ctx.lineWidth = 17; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(x0 * 1.75, 120, x1, y1); ctx.stroke();
      rr(ctx, x1 - 11, y1 - 34, 22, 16, 6); ctx.fillStyle = PAL.gold; ctx.fill(); rr(ctx, x1 - 11, y1 - 12, 22, 20, 6); ctx.fillStyle = JOS.orange; ctx.fill();
    }
    ctx.restore();
  }
  if (P.buste) {
    ctx.beginPath(); ctx.moveTo(-190, 420); ctx.bezierCurveTo(-190, 250, -150, 200, -60, 190); ctx.lineTo(60, 190); ctx.bezierCurveTo(150, 200, 190, 250, 190, 420); ctx.closePath(); ctx.fillStyle = JOS.top; ctx.fill();
    ctx.beginPath(); ctx.moveTo(-60, 190); ctx.quadraticCurveTo(0, 245, 60, 190); ctx.fillStyle = JOS.topD; ctx.fill();
  }
  neck(ctx, sk);
  ctx.save(); ctx.rotate(tilt);
  if (hair === 'foulard') { teteFoulard(ctx, sk, P); ctx.restore(); ctx.restore(); return; }
  if (hair === 'defait') { teteDefaite(ctx, sk, P); ctx.restore(); ctx.restore(); return; }
  // gros chignon haut (derrière la tête)
  if (hair === 'chignon') {
  circ(ctx, 0, -214, 86, PAL.hair);
  ctx.save(); ctx.strokeStyle = PAL.hairHi; ctx.lineWidth = 8; ctx.lineCap = 'round';
  for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.arc(0, -214, 22 + k * 16, k * 1.3 + sway * 0.2, k * 1.3 + 4); ctx.stroke(); }
  ctx.restore();
  }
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
  if (hair === 'chignon') {
  // bandeau orange
  ctx.save(); ctx.lineWidth = 22; ctx.strokeStyle = JOS.band; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-104, -70); ctx.quadraticCurveTo(0, -150, 104, -70); ctx.stroke();
  ctx.restore();
  ell(ctx, 104, -80, 26, 16, JOS.orangeD, 0.6);
  // perles dorées au bout du chignon
  for (const [x, y] of [[-60, -260], [0, -290], [60, -260]]) circ(ctx, x, y, 11, PAL.gold);
  } else for (const x of [-66, -33, 0, 33, 66]) circ(ctx, x * 0.9, -150 + Math.abs(x) * 0.32, 8, PAL.gold);
  // créoles
  ctx.save(); ctx.strokeStyle = PAL.gold; ctx.lineWidth = 6; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * 100, 78, 24, 0, TAU); ctx.stroke(); } ctx.restore();
  ctx.restore(); ctx.restore();
}

function creoles(ctx) { ctx.save(); ctx.strokeStyle = PAL.gold; ctx.lineWidth = 6; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * 100, 78, 24, 0, TAU); ctx.stroke(); } ctx.restore(); }
// foulard de travail orange noué haut (cache la coiffure)
function teteFoulard(ctx, sk, P) {
  ctx.beginPath(); ctx.moveTo(-112, -40); ctx.bezierCurveTo(-136, -180, -60, -262, 6, -262); ctx.bezierCurveTo(92, -262, 142, -180, 112, -40); ctx.quadraticCurveTo(0, -112, -112, -40); ctx.closePath();
  ctx.fillStyle = JOS.orange; ctx.fill(); ctx.save(); ctx.clip(); ctx.fillStyle = '#ffd9a8';
  for (let r = 0; r < 5; r++) for (let c = -4; c <= 4; c++) circ(ctx, c * 40 + (r % 2) * 20, -240 + r * 44, 8, '#ffd9a8');
  ctx.restore();
  ell(ctx, -50, -254, 50, 30, JOS.orangeD, -0.5); ell(ctx, -104, -244, 42, 24, JOS.orange, 0.3); circ(ctx, -76, -250, 18, JOS.orangeD);
  face(ctx, sk, P, 'josiane');
  ctx.beginPath(); ctx.moveTo(-108, -52); ctx.quadraticCurveTo(0, -132, 108, -52); ctx.quadraticCurveTo(0, -104, -108, -52); ctx.fillStyle = JOS.orangeD; ctx.fill();
  creoles(ctx);
}
// sans foulard : cheveux en bataille, touffes dans tous les sens
function teteDefaite(ctx, sk, P) {
  const sw = P.sway || 0;
  [[-118, -80, 72], [-70, -165, 84], [20, -190, 92], [104, -140, 76], [136, -50, 66], [-150, -10, 54], [140, 30, 46], [-40, -220, 58], [74, -220, 54]].forEach(([x, y, r], i) => circ(ctx, x + 5 * Math.sin(sw * 3 + i), y, r, i % 3 ? PAL.hair : PAL.hairHi));
  ctx.save(); ctx.strokeStyle = PAL.hair; ctx.lineWidth = 15; ctx.lineCap = 'round';
  [[-150, -120, -215, -170], [-90, -230, -140, -300], [0, -270, -10, -345], [90, -250, 140, -315], [150, -120, 225, -160], [165, -20, 225, 0]].forEach(([a, b, c, d], i) => { ctx.beginPath(); ctx.moveTo(a, b); ctx.quadraticCurveTo((a + c) / 2 + 18 * Math.sin(sw * 4 + i), (b + d) / 2 - 12, c, d); ctx.stroke(); });
  // un peigne oublié dans les cheveux
  ctx.translate(70, -205); ctx.rotate(0.6); ctx.fillStyle = JOS.orange; ctx.fillRect(-42, -16, 84, 20); for (let i = 0; i < 8; i++) ctx.fillRect(-40 + i * 11, 2, 5, 28);
  ctx.restore();
  face(ctx, sk, P, 'josiane');
  [[-70, -126, 40], [-22, -142, 46], [34, -140, 44], [78, -118, 36]].forEach(([x, y, r]) => circ(ctx, x, y, r, PAL.hair));
  creoles(ctx);
}
