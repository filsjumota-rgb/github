// Personnages des films « Le mariage de demain » et « Tata Kengne veut des tresses pour Noël » (têtes ; le corps vient de body.js).
//   Ngono : l'héroïne. hair: 'bonnet' (bonnet de satin rose, à la maison) | 'defait' (cheveux défaits)
//              | 'chignon' (tresses relevées en chignon, perles dorées : le jour du mariage).
//   Tata Kengne : la tante. Grand foulard violet et or, lunettes, kaba.
// Mêmes unités et mêmes paramètres P que chars.js (ligne des yeux y = 0).
import { PAL, face, ell, circ, rr } from './chars.js';

const TAU = Math.PI * 2;
export const SKIN2 = {
  clarisse: { base: '#5c3621', shade: '#472816', light: '#70442b', blush: '#8f4a30' },
  tata: { base: '#7a4a2e', shade: '#613a22', light: '#8e5a3a', blush: '#a8563a' },
};
export const COL = {
  rose: '#e2558f', roseD: '#b83a6f', roseL: '#f59ac0',
  violet: '#6b2d8f', violetD: '#4e1f6a', violetL: '#9255b5',
};

function neck(ctx, sk) {
  rr(ctx, -34, 100, 68, 110, 30); ctx.fillStyle = sk.shade; ctx.fill();
  ctx.beginPath(); ctx.moveTo(-50, 192); ctx.quadraticCurveTo(0, 232, 50, 192); ctx.lineTo(34, 170); ctx.lineTo(-34, 170); ctx.closePath(); ctx.fillStyle = sk.base; ctx.fill();
}

// ---------------------------------------------------------------- CLARISSE
export function drawClarisse(ctx, P = {}) {
  const sk = SKIN2.clarisse, { tilt = 0, sway = 0, breathe = 0, hair = 'bonnet' } = P;
  ctx.save();
  ctx.translate(0, 4 * breathe);
  neck(ctx, sk);
  ctx.save(); ctx.rotate(tilt);

  if (hair === 'chignon') {
    // tresses fines qui remontent vers un chignon haut, bagues dorées
    ctx.beginPath(); ctx.ellipse(0, -96, 110, 86, 0, Math.PI, TAU); ctx.fillStyle = PAL.hair; ctx.fill();
    // chignon
    circ(ctx, 0, -236, 78, PAL.hair);
    ctx.save(); ctx.strokeStyle = PAL.hairHi; ctx.lineWidth = 9; ctx.lineCap = 'round';
    for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.arc(0, -236, 18 + k * 13, k * 1.1, k * 1.1 + 4.2); ctx.stroke(); }
    ctx.restore();
    // bijou or sur le chignon
    ctx.save(); ctx.strokeStyle = PAL.gold; ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(0, -236, 80, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); ctx.restore();
    circ(ctx, 0, -318, 12, PAL.goldL);
    // deux tresses fines le long du visage
    for (const s of [-1, 1]) {
      ctx.save(); ctx.strokeStyle = PAL.hair; ctx.lineWidth = 12; ctx.lineCap = 'round';
      const sw = 10 * Math.sin(sway * 3 + s);
      ctx.beginPath(); ctx.moveTo(s * 98, -50); ctx.quadraticCurveTo(s * 118, 60, s * 108 + sw, 170); ctx.stroke(); ctx.restore();
      rr(ctx, s * 108 + sw - 9, 160, 18, 24, 6); ctx.fillStyle = PAL.gold; ctx.fill();
    }
  } else if (hair === 'defait') {
    // cheveux défaits : touffes irrégulières, quelques vieilles tresses défaites qui pendent
    const puffs = [[-104, -96, 64], [-46, -150, 70], [26, -160, 72], [94, -112, 66], [124, -30, 52], [-128, -24, 54], [50, -196, 44], [-20, -196, 46]];
    puffs.forEach(([x, y, r], i) => circ(ctx, x + 5 * Math.sin(sway * 3 + i), y, r, i % 3 ? PAL.hair : PAL.hairHi));
    ctx.save(); ctx.strokeStyle = PAL.hair; ctx.lineWidth = 9; ctx.lineCap = 'round';
    [[-140, -60, -176, 40], [150, -70, 182, 30], [-60, -220, -86, -262], [70, -214, 96, -250]].forEach(([a, b, c, d], i) => {
      ctx.beginPath(); ctx.moveTo(a, b); ctx.quadraticCurveTo((a + c) / 2 + 14 * Math.sin(sway * 4 + i), (b + d) / 2, c, d); ctx.stroke();
    });
    ctx.restore();
  } else {
    // bonnet de satin rose (derrière)
    ctx.beginPath(); ctx.ellipse(0, -120, 150, 132, 0, 0, TAU); ctx.fillStyle = COL.rose; ctx.fill();
    ctx.save(); ctx.globalAlpha = 0.35; ell(ctx, -50, -190, 60, 26, COL.roseL, -0.4); ctx.restore();
  }

  face(ctx, sk, P, 'clarisse');

  if (hair === 'bonnet') {
    // bord froncé du bonnet sur le front
    ctx.beginPath(); ctx.moveTo(-122, -40);
    for (let i = 0; i <= 12; i++) { const a = Math.PI + (i / 12) * Math.PI, x = Math.cos(a) * 124, y = -40 + Math.sin(a) * 96; ctx.lineTo(x, y + (i % 2 ? -10 : 0)); }
    ctx.quadraticCurveTo(0, -108, -122, -40); ctx.closePath(); ctx.fillStyle = COL.roseD; ctx.fill();
  } else if (hair === 'defait') {
    [[-66, -126, 42], [-14, -138, 46], [40, -134, 44], [82, -110, 36]].forEach(([x, y, r]) => circ(ctx, x, y, r, PAL.hair));
  } else {
    // lisière nette, raies tirées vers l'arrière
    ctx.beginPath(); ctx.moveTo(-100, -70); ctx.quadraticCurveTo(-90, -150, 0, -156); ctx.quadraticCurveTo(90, -150, 100, -70); ctx.quadraticCurveTo(60, -118, 0, -122); ctx.quadraticCurveTo(-60, -118, -100, -70); ctx.fillStyle = PAL.hair; ctx.fill();
    ctx.save(); ctx.strokeStyle = PAL.hairHi; ctx.lineWidth = 3;
    for (const x of [-60, -20, 20, 60]) { ctx.beginPath(); ctx.moveTo(x, -120); ctx.lineTo(x * 0.3, -180); ctx.stroke(); }
    ctx.restore();
  }
  // boucles : petites perles, grandes créoles le jour du mariage
  if (hair === 'chignon') {
    ctx.save(); ctx.strokeStyle = PAL.gold; ctx.lineWidth = 6; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * 100, 80, 26, 0, TAU); ctx.stroke(); } ctx.restore();
  } else { circ(ctx, -98, 50, 6, PAL.white); circ(ctx, 98, 50, 6, PAL.white); }
  ctx.restore();
  ctx.restore();
}

// ---------------------------------------------------------------- TATA KENGNE
//   hair: 'foulard' (grand foulard violet, par défaut) | 'defait' (cheveux en bataille + bigoudis)
//         | 'tresses' (longues tresses fines, perles dorées : le réveillon). crown: 0..1 (couronne de Noël)
export function drawTata(ctx, P = {}) {
  const sk = SKIN2.tata, { tilt = 0, breathe = 0, sway = 0, hair = 'foulard', crown = 0 } = P;
  ctx.save();
  ctx.translate(0, 4 * breathe);
  neck(ctx, sk);
  ctx.save(); ctx.rotate(tilt);
  if (hair === 'defait') {
    const puffs = [[-128, -84, 70], [-70, -160, 78], [6, -186, 84], [82, -156, 76], [138, -78, 66], [-156, -10, 52], [160, -6, 50], [-24, -250, 50], [64, -236, 46]];
    puffs.forEach(([x, y, r], i) => circ(ctx, x + 6 * Math.sin(sway * 3 + i), y, r, i % 3 ? PAL.hair : PAL.hairHi));
    ctx.save(); ctx.strokeStyle = PAL.hair; ctx.lineWidth = 9; ctx.lineCap = 'round';
    [[-170, -60, -214, 10], [176, -70, 222, 0], [-80, -270, -110, -318], [90, -262, 124, -306], [0, -280, 8, -334]].forEach(([a, b, c, d], i) => {
      ctx.beginPath(); ctx.moveTo(a, b); ctx.quadraticCurveTo((a + c) / 2 + 16 * Math.sin(sway * 4 + i), (b + d) / 2, c, d); ctx.stroke();
    });
    ctx.restore();
  } else if (hair === 'tresses') {
    // calotte + longues tresses qui tombent sur les épaules
    ctx.beginPath(); ctx.ellipse(0, -96, 128, 102, 0, Math.PI, TAU); ctx.fillStyle = PAL.hair; ctx.fill();
    for (const s of [-1, 1]) for (let i = 0; i < 7; i++) {
      const x0 = s * (70 + i * 10), y0 = -110 + i * 14, sw = 8 * Math.sin(sway * 3 + i + s);
      const x1 = s * (118 + i * 12) + sw, y1 = 250 + (i % 3) * 26;
      ctx.save(); ctx.strokeStyle = i % 2 ? PAL.hairHi : PAL.hair; ctx.lineWidth = 14; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(s * (140 + i * 10), 60, x1, y1); ctx.stroke(); ctx.restore();
      circ(ctx, x1, y1 + 12, 11, PAL.gold); circ(ctx, x1 - s * 2, y1 - 40, 7, PAL.goldL);
    }
  } else {
    // grand foulard (attaché haut, plis en éventail)
    const pleats = [[-150, -150, -0.7], [-90, -250, -0.35], [0, -280, 0], [90, -250, 0.35], [150, -150, 0.7]];
    pleats.forEach(([x, y, r], i) => {
      ctx.save(); ctx.translate(x, y); ctx.rotate(r);
      ctx.beginPath(); ctx.ellipse(0, 0, 70, 120, 0, 0, TAU); ctx.fillStyle = i % 2 ? COL.violetD : COL.violet; ctx.fill();
      ctx.strokeStyle = PAL.gold; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(0, 0, 50, 100, 0, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
      ctx.restore();
    });
    ctx.beginPath(); ctx.ellipse(0, -100, 130, 100, 0, Math.PI, TAU); ctx.fillStyle = COL.violet; ctx.fill();
  }
  face(ctx, sk, P, 'tata');
  if (hair === 'defait') {
    [[-70, -124, 44], [-16, -140, 48], [42, -136, 46], [88, -112, 38]].forEach(([x, y, r]) => circ(ctx, x, y, r, PAL.hair));
    // bigoudis roses
    [[-96, -170, 0.5], [10, -214, 0], [104, -180, -0.4]].forEach(([x, y, r]) => { ctx.save(); ctx.translate(x, y); ctx.rotate(r); rr(ctx, -34, -18, 68, 36, 16); ctx.fillStyle = COL.roseL; ctx.fill(); ctx.fillStyle = COL.rose; ctx.fillRect(-6, -18, 12, 36); ctx.restore(); });
  } else if (hair === 'tresses') {
    // lisière nette et rangées de tresses vers l'arrière
    ctx.beginPath(); ctx.moveTo(-108, -66); ctx.quadraticCurveTo(-96, -156, 0, -162); ctx.quadraticCurveTo(96, -156, 108, -66); ctx.quadraticCurveTo(64, -120, 0, -124); ctx.quadraticCurveTo(-64, -120, -108, -66); ctx.fillStyle = PAL.hair; ctx.fill();
    ctx.save(); ctx.strokeStyle = PAL.hairHi; ctx.lineWidth = 4;
    for (const x of [-72, -36, 0, 36, 72]) { ctx.beginPath(); ctx.moveTo(x, -122); ctx.lineTo(x * 1.3, -196); ctx.stroke(); }
    ctx.restore();
  } else {
    // bandeau du foulard sur le front
    ctx.beginPath(); ctx.moveTo(-118, -50); ctx.quadraticCurveTo(0, -150, 118, -50); ctx.quadraticCurveTo(0, -112, -118, -50); ctx.fillStyle = COL.violetD; ctx.fill();
    ctx.save(); ctx.strokeStyle = PAL.gold; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-100, -64); ctx.quadraticCurveTo(0, -128, 100, -64); ctx.stroke(); ctx.restore();
  }
  // lunettes
  ctx.save(); ctx.strokeStyle = PAL.goldD; ctx.lineWidth = 6;
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * 40, 2, 30, 26, 0, 0, TAU); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(-10, -2); ctx.quadraticCurveTo(0, -8, 10, -2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-70, -4); ctx.lineTo(-98, -10); ctx.moveTo(70, -4); ctx.lineTo(98, -10); ctx.stroke();
  ctx.restore();
  // grosses boucles d'oreilles
  for (const s of [-1, 1]) { circ(ctx, s * 100, 56, 10, PAL.gold); rr(ctx, s * 100 - 12, 62, 24, 40, 10); ctx.fillStyle = PAL.goldL; ctx.fill(); }
  // couronne de reine de Noël
  if (crown > 0) {
    ctx.save(); ctx.translate(0, -190); ctx.scale(crown, crown);
    ctx.beginPath(); ctx.moveTo(-100, 30); ctx.lineTo(-110, -60); ctx.lineTo(-55, -10); ctx.lineTo(0, -80); ctx.lineTo(55, -10); ctx.lineTo(110, -60); ctx.lineTo(100, 30); ctx.closePath();
    ctx.fillStyle = PAL.gold; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = PAL.goldD; ctx.stroke();
    circ(ctx, 0, -80, 13, '#c0392b'); circ(ctx, -110, -60, 10, '#0f5a3a'); circ(ctx, 110, -60, 10, '#0f5a3a'); circ(ctx, 0, 6, 14, '#c0392b');
    ctx.restore();
  }
  ctx.restore();
  ctx.restore();
}

// ---------------------------------------------------------------- MADAME BILOA (invitée du réveillon)
//   Foulard wax orange et vert noué en nœud sur le côté (ses cheveux ne sont pas faits), boucles créoles,
//   petit grain de beauté. stars: 0..1 (yeux qui brillent d'admiration).
export const SKIN3 = { base: '#9a623f', shade: '#7e4c2e', light: '#b07250', blush: '#c0644a' };
export const BIL = { orange: '#e07a2b', orangeD: '#b85f1c', teal: '#1f7a6a', tealD: '#155a4e', cream: '#fff3c4' };
export function drawBiloa(ctx, P = {}) {
  const sk = SKIN3, { tilt = 0, breathe = 0, sway = 0, stars = 0 } = P;
  ctx.save();
  ctx.translate(0, 4 * breathe);
  neck(ctx, sk);
  ctx.save(); ctx.rotate(tilt);
  // foulard : volume arrondi + gros nœud sur le côté droit
  ctx.beginPath(); ctx.ellipse(0, -120, 150, 128, 0, 0, TAU); ctx.fillStyle = BIL.orange; ctx.fill();
  ctx.save(); ctx.clip();
  ctx.fillStyle = BIL.teal;
  for (let r = 0; r < 6; r++) for (let c = -4; c <= 4; c++) { const x = c * 44 + (r % 2) * 22, y = -230 + r * 40; ctx.beginPath(); ctx.moveTo(x, y - 12); ctx.lineTo(x + 12, y); ctx.lineTo(x, y + 12); ctx.lineTo(x - 12, y); ctx.closePath(); ctx.fill(); }
  ctx.restore();
  const nk = 6 * Math.sin(sway * 3);
  for (const [a, col] of [[-0.6, BIL.orangeD], [0.5, BIL.orange]]) {
    ctx.save(); ctx.translate(120, -210); ctx.rotate(a + 0.05 * nk); ctx.beginPath(); ctx.ellipse(0, -50, 40, 72, 0, 0, TAU); ctx.fillStyle = col; ctx.fill(); ctx.restore();
  }
  circ(ctx, 120, -206, 30, BIL.tealD);
  face(ctx, sk, P, 'biloa');
  // bord du foulard sur le front
  ctx.beginPath(); ctx.moveTo(-122, -36); ctx.quadraticCurveTo(0, -160, 122, -36); ctx.quadraticCurveTo(0, -104, -122, -36); ctx.fillStyle = BIL.tealD; ctx.fill();
  ctx.save(); ctx.strokeStyle = BIL.cream; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-104, -52); ctx.quadraticCurveTo(0, -126, 104, -52); ctx.stroke(); ctx.restore();
  // grain de beauté
  circ(ctx, 46, 62, 4, sk.shade);
  // créoles
  ctx.save(); ctx.strokeStyle = PAL.gold; ctx.lineWidth = 6; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * 102, 78, 24, 0, TAU); ctx.stroke(); } ctx.restore();
  // étoiles dans les yeux (admiration)
  if (stars > 0) for (const s of [-1, 1]) {
    ctx.save(); ctx.translate(s * 40, 0); ctx.scale(stars, stars); ctx.rotate(sway); ctx.fillStyle = PAL.gold; ctx.beginPath();
    for (let j = 0; j < 10; j++) { const r = j % 2 ? 9 : 24, a = -Math.PI / 2 + j * Math.PI / 5; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    ctx.closePath(); ctx.fill(); ctx.restore();
  }
  ctx.restore();
  ctx.restore();
}
