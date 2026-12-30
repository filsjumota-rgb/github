// Personnages de l'histoire, dessinés en code (illustration plate, couleurs du site).
//   Mireille : la cliente. hair: 'defait' (afro défait) | 'knotless' (après la coiffure).
//   Aïcha    : la tresseuse. Foulard or au motif tressé du site, créoles dorées, tablier vert.
// drawMireille(ctx, P) / drawAicha(ctx, P) peignent un buste en UNITÉS MODÈLE :
//   centre du visage x = 0, ligne des yeux y = 0, +y vers le bas ; le buste va d'environ y -260 à 420.
//   L'appelant place le repère (translate/scale) avant.
// P (tout optionnel) : { tilt (rad), lookX, lookY (-1..1), blink (0..1), happy (0..1 yeux ^^),
//   brow (-1 inquiète .. 1 surprise), mouth: 'smile'|'grin'|'worry'|'o'|'talk'|'flat', talk (0..1 ouverture),
//   blush (0..1), sway (rad, mèches), breathe (0..1), arm: null|'phone'|'wave'|'pay'|'braid', armT (0..1) }
// Fonctions pures : le même P peint toujours les mêmes pixels.

const TAU = Math.PI * 2;
export const SKINS = null;
export const PAL = {
  ink: '#13281d', green: '#0f5a3a', greenD: '#0a3f28', gold: '#f2b230', goldL: '#ffd66b', goldD: '#c98a12',
  white: '#ffffff', cream: '#fcefd0',
  hair: '#1b1311', hairHi: '#3a2a24', hairD: '#0d0908',
  mouth: '#5a1f1a', tongue: '#c95b55', teeth: '#fffaf2', lipM: '#7a3328', lipA: '#5e2a22',
  sclera: '#fffaf4', iris: '#2a1810',
};
export const SKIN = {
  mireille: { base: '#9a623f', shade: '#7f4d30', light: '#b07650', blush: '#c9704f' },
  aicha: { base: '#6e4229', shade: '#57321f', light: '#84533a', blush: '#a8563a' },
};

// ---------------------------------------------------------------- petits outils
export function ell(ctx, x, y, rx, ry, col, rot = 0) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, TAU); ctx.fillStyle = col; ctx.fill(); }
export function circ(ctx, x, y, r, col) { ell(ctx, x, y, r, r, col); }
export function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function poly(ctx, pts, col) { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); }

// ---------------------------------------------------------------- visage commun
export function face(ctx, sk, P, who) {
  const { lookX = 0, lookY = 0, blink = 0, happy = 0, brow = 0, mouth = 'smile', talk = 0, blush = 0 } = P;
  // tête + oreilles
  ell(ctx, -96, 18, 20, 30, sk.shade); ell(ctx, 96, 18, 20, 30, sk.shade);
  ctx.beginPath();
  ctx.moveTo(0, -150);
  ctx.bezierCurveTo(70, -150, 100, -90, 100, -10);
  ctx.bezierCurveTo(100, 70, 60, 128, 0, 132);
  ctx.bezierCurveTo(-60, 128, -100, 70, -100, -10);
  ctx.bezierCurveTo(-100, -90, -70, -150, 0, -150);
  ctx.fillStyle = sk.base; ctx.fill();
  // ombre douce de la mâchoire
  ctx.save(); ctx.clip();
  ell(ctx, 30, 120, 110, 40, sk.shade + '55');
  ctx.restore();
  // joues
  if (blush > 0) { ctx.save(); ctx.globalAlpha = 0.45 * blush; ell(ctx, -58, 48, 22, 12, sk.blush); ell(ctx, 58, 48, 22, 12, sk.blush); ctx.restore(); }
  // sourcils
  const by = -48 - 10 * brow, tilt = -0.16 * brow;
  ctx.save(); ctx.strokeStyle = PAL.hairD; ctx.lineWidth = 9; ctx.lineCap = 'round';
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(s * 22, by + s * 0 + (brow < 0 ? -8 : 0) * 1);
    ctx.quadraticCurveTo(s * 42, by - 10 + tilt * 40 * s * 0, s * 64, by + 4 - (brow < 0 ? -6 : 0));
    ctx.stroke();
  }
  ctx.restore();
  // yeux
  const lx = 7 * lookX, ly = 5 * lookY;
  for (const s of [-1, 1]) {
    const ex = s * 40, ey = 0;
    if (happy > 0.5) {
      ctx.save(); ctx.strokeStyle = PAL.hairD; ctx.lineWidth = 8; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(ex, ey + 8, 15, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke(); ctx.restore();
      continue;
    }
    const open = 1 - blink;
    if (open < 0.15) {
      ctx.save(); ctx.strokeStyle = PAL.hairD; ctx.lineWidth = 7; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(ex - 16, ey + 2); ctx.quadraticCurveTo(ex, ey + 9, ex + 16, ey + 2); ctx.stroke(); ctx.restore();
      continue;
    }
    ctx.save();
    ctx.beginPath(); ctx.ellipse(ex, ey, 19, 15 * open, 0, 0, TAU); ctx.fillStyle = PAL.sclera; ctx.fill(); ctx.clip();
    circ(ctx, ex + lx, ey + ly, 11, PAL.iris);
    circ(ctx, ex + lx + 4, ey + ly - 4, 3.6, PAL.white);
    ctx.restore();
    // paupière / cils
    ctx.save(); ctx.strokeStyle = PAL.hairD; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.ellipse(ex, ey, 20, 16 * open, 0, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ex + s * 18, ey - 6 * open); ctx.lineTo(ex + s * 26, ey - 11 * open); ctx.stroke();
    ctx.restore();
  }
  // nez
  ctx.save(); ctx.strokeStyle = sk.shade; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-12, 46); ctx.quadraticCurveTo(0, 54, 12, 46); ctx.stroke();
  ell(ctx, -10, 44, 5, 3, sk.shade); ell(ctx, 10, 44, 5, 3, sk.shade);
  ctx.restore();
  // bouche
  const lip = who === 'aicha' ? PAL.lipA : PAL.lipM, my = 84;
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (mouth === 'smile') {
    ctx.strokeStyle = lip; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(-26, my - 4); ctx.quadraticCurveTo(0, my + 14, 26, my - 4); ctx.stroke();
  } else if (mouth === 'flat') {
    ctx.strokeStyle = lip; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-18, my); ctx.lineTo(18, my); ctx.stroke();
  } else if (mouth === 'worry') {
    ctx.strokeStyle = lip; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(-24, my + 6); ctx.quadraticCurveTo(-12, my - 4, 0, my + 2); ctx.quadraticCurveTo(12, my + 8, 24, my); ctx.stroke();
  } else {
    // bouches ouvertes : grin (grand sourire), o (surprise), talk (ouverture variable)
    let w = 30, h = 22, top = my - 8;
    if (mouth === 'o') { w = 14; h = 20; top = my - 10; }
    if (mouth === 'talk') { w = 22; h = 4 + 20 * talk; top = my - 4; }
    ctx.beginPath();
    if (mouth === 'grin') { ctx.moveTo(-w, top); ctx.quadraticCurveTo(0, top + 8, w, top); ctx.quadraticCurveTo(w * 0.7, top + h * 1.8, 0, top + h * 1.8); ctx.quadraticCurveTo(-w * 0.7, top + h * 1.8, -w, top); }
    else ctx.ellipse(0, top + h / 2, w, h / 2 + 2, 0, 0, TAU);
    ctx.fillStyle = PAL.mouth; ctx.fill();
    ctx.save(); ctx.clip();
    if (mouth === 'grin') { ctx.fillStyle = PAL.teeth; ctx.fillRect(-w, top - 2, 2 * w, 13); }
    ell(ctx, 0, top + h * (mouth === 'grin' ? 1.8 : 1), w * 0.6, h * 0.45, PAL.tongue);
    ctx.restore();
  }
  ctx.restore();
}

// ---------------------------------------------------------------- bras simple (manche + main)
function arm(ctx, sk, sleeve, from, to, { hand = 26, width = 44 } = {}) {
  ctx.save(); ctx.lineCap = 'round';
  ctx.strokeStyle = sleeve; ctx.lineWidth = width;
  ctx.beginPath(); ctx.moveTo(from[0], from[1]);
  const mx = (from[0] + to[0]) / 2 + (to[1] - from[1]) * 0.15, my = (from[1] + to[1]) / 2 + 30;
  ctx.quadraticCurveTo(mx, my, to[0], to[1]); ctx.stroke();
  ctx.restore();
  circ(ctx, to[0], to[1], hand, sk.base);
}
function phone(ctx, x, y, rot = 0, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  rr(ctx, -34, -60, 68, 120, 14); ctx.fillStyle = PAL.ink; ctx.fill();
  rr(ctx, -28, -52, 56, 104, 9); ctx.fillStyle = PAL.green; ctx.fill();
  ctx.fillStyle = PAL.gold; ctx.fillRect(-20, -40, 40, 8); ctx.fillStyle = PAL.white; ctx.fillRect(-20, -24, 30, 6); ctx.fillRect(-20, -12, 36, 6);
  ctx.restore();
}
function billet(ctx, x, y, rot = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  rr(ctx, -46, -24, 92, 48, 6); ctx.fillStyle = '#7fb48d'; ctx.fill();
  ctx.strokeStyle = '#3f7a52'; ctx.lineWidth = 3; rr(ctx, -40, -18, 80, 36, 4); ctx.stroke();
  circ(ctx, 0, 0, 10, '#3f7a52');
  ctx.restore();
}

// ---------------------------------------------------------------- MIREILLE (cliente)
export function drawMireille(ctx, P = {}) {
  const sk = SKIN.mireille, { tilt = 0, sway = 0, breathe = 0, hair = 'defait', arm: A = null, armT = 0 } = P;
  const top = P.top || '#f2b230', topD = P.topD || '#d8981b';
  ctx.save();
  ctx.translate(0, 4 * breathe);
  if (hair === 'knotless') {
  ctx.save(); ctx.rotate(tilt);
  // knotless : longues tresses fines qui tombent derrière les épaules, perles dorées
  for (let i = 0; i < 18; i++) {
    const a = -1 + (2 * i) / 17, x0 = a * 96, y0 = -120 + Math.abs(a) * 60;
    const sw = sway * (0.6 + 0.4 * Math.abs(a));
    const x1 = x0 * 1.55 + sw * 60, y1 = 330;
    ctx.save(); ctx.strokeStyle = i % 2 ? PAL.hair : PAL.hairHi; ctx.lineWidth = 15; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(x0 * 1.7, 120, x1, y1); ctx.stroke();
    // relief tressé : petits chevrons
    ctx.strokeStyle = PAL.hairD; ctx.lineWidth = 3;
    for (let k = 1; k < 9; k++) { const t = k / 9, bx = (1 - t) ** 2 * x0 + 2 * (1 - t) * t * x0 * 1.7 + t * t * x1, byy = (1 - t) ** 2 * y0 + 2 * (1 - t) * t * 120 + t * t * y1; ctx.beginPath(); ctx.moveTo(bx - 6, byy - 4); ctx.lineTo(bx, byy + 2); ctx.lineTo(bx + 6, byy - 4); ctx.stroke(); }
    ctx.restore();
    if (i % 3 === 0) { ctx.save(); rr(ctx, x1 - 9, y1 - 6, 18, 22, 6); ctx.fillStyle = PAL.gold; ctx.fill(); ctx.restore(); }
  }
  ctx.restore();
  }
  // corps : haut or à col rond
  if (P.body !== false) {
  ctx.beginPath();
  ctx.moveTo(-190, 420); ctx.bezierCurveTo(-190, 250, -150, 200, -60, 190);
  ctx.lineTo(60, 190); ctx.bezierCurveTo(150, 200, 190, 250, 190, 420); ctx.closePath();
  ctx.fillStyle = top; ctx.fill();
  ctx.beginPath(); ctx.moveTo(-60, 190); ctx.quadraticCurveTo(0, 245, 60, 190); ctx.fillStyle = topD; ctx.fill();
  }
  // cou
  rr(ctx, -34, 100, 68, 110, 30); ctx.fillStyle = sk.shade; ctx.fill();
  ctx.beginPath(); ctx.moveTo(-50, 192); ctx.quadraticCurveTo(0, 236, 50, 192); ctx.lineTo(34, 170); ctx.lineTo(-34, 170); ctx.closePath(); ctx.fillStyle = sk.base; ctx.fill();
  // collier fin
  ctx.save(); ctx.strokeStyle = PAL.goldL; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-40, 196); ctx.quadraticCurveTo(0, 236, 40, 196); ctx.stroke(); circ(ctx, 0, 228, 7, PAL.goldL); ctx.restore();

  ctx.save(); ctx.rotate(tilt);
  if (hair === 'defait') {
    // afro défait, volumineux et un peu en bataille
    const puffs = [[-120, -90, 78], [-60, -160, 86], [20, -175, 90], [100, -130, 82], [140, -40, 70], [-150, -10, 66], [-130, 60, 52], [135, 55, 52], [70, -190, 60], [-10, -200, 60]];
    const gf = 1 + (P.gonfle || 0);
    puffs.forEach(([x, y, r], i) => circ(ctx, x * gf + 6 * Math.sin(sway * 3 + i), (y + 60) * gf - 60, r * gf, i % 3 ? PAL.hair : PAL.hairHi));
    // mèches rebelles
    ctx.save(); ctx.strokeStyle = PAL.hair; ctx.lineWidth = 10; ctx.lineCap = 'round';
    [[-170, -120, -205, -150], [150, -170, 190, -205], [40, -255, 50, -290], [-90, -235, -110, -275]].forEach(([a, b, c, d], i) => {
      ctx.beginPath(); ctx.moveTo(a, b); ctx.quadraticCurveTo((a + c) / 2 + 15 * Math.sin(sway * 4 + i), (b + d) / 2, c, d); ctx.stroke();
    });
    ctx.restore();
  } else {
    // dessus de tête net, raies
    ctx.beginPath(); ctx.ellipse(0, -95, 108, 82, 0, Math.PI, TAU); ctx.fillStyle = PAL.hair; ctx.fill();
    ctx.save(); ctx.strokeStyle = PAL.hairHi; ctx.lineWidth = 3;
    for (const x of [-50, 0, 50]) { ctx.beginPath(); ctx.moveTo(x * 0.4, -170); ctx.lineTo(x, -110); ctx.stroke(); }
    ctx.restore();
  }
  face(ctx, sk, P, 'mireille');
  if (hair === 'defait') {
    // frange de l'afro au-dessus du front
    [[-70, -128, 46], [-20, -142, 50], [36, -140, 48], [80, -118, 40]].forEach(([x, y, r]) => circ(ctx, x, y, r, PAL.hair));
  } else {
    ctx.beginPath(); ctx.moveTo(-100, -70); ctx.quadraticCurveTo(-90, -150, 0, -156); ctx.quadraticCurveTo(90, -150, 100, -70); ctx.quadraticCurveTo(60, -120, 0, -124); ctx.quadraticCurveTo(-60, -120, -100, -70); ctx.fillStyle = PAL.hair; ctx.fill();
  }
  // petites boucles d'oreilles
  circ(ctx, -98, 50, 7, PAL.goldL); circ(ctx, 98, 50, 7, PAL.goldL);
  ctx.restore();

  // bras
  if (A === 'phone') { arm(ctx, sk, top, [140, 260], [70 - 10 * armT, 300 - 20 * armT]); phone(ctx, 60 - 10 * armT, 250 - 20 * armT, -0.15); arm(ctx, sk, top, [140, 260], [96, 318]); }
  if (A === 'wave') { arm(ctx, sk, top, [150, 250], [220, 40 + 20 * Math.sin(armT * TAU * 2)]); }
  if (A === 'pay') { arm(ctx, sk, top, [140, 260], [lerpN(120, 230, armT), 300]); billet(ctx, lerpN(150, 270, armT), 280, -0.2); }
  ctx.restore();
}

// ---------------------------------------------------------------- AÏCHA (tresseuse)
export function drawAicha(ctx, P = {}) {
  const sk = SKIN.aicha, { tilt = 0, breathe = 0, arm: A = null, armT = 0 } = P;
  ctx.save();
  ctx.translate(0, 4 * breathe);
  // t-shirt blanc + tablier vert à poche or
  if (P.body !== false) {
  ctx.beginPath();
  ctx.moveTo(-195, 420); ctx.bezierCurveTo(-195, 250, -155, 200, -60, 190);
  ctx.lineTo(60, 190); ctx.bezierCurveTo(155, 200, 195, 250, 195, 420); ctx.closePath();
  ctx.fillStyle = PAL.white; ctx.fill();
  ctx.beginPath(); ctx.moveTo(-120, 420); ctx.lineTo(-110, 250); ctx.quadraticCurveTo(0, 228, 110, 250); ctx.lineTo(120, 420); ctx.closePath(); ctx.fillStyle = PAL.green; ctx.fill();
  ctx.save(); ctx.strokeStyle = PAL.green; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(-100, 254); ctx.lineTo(-56, 196); ctx.moveTo(100, 254); ctx.lineTo(56, 196); ctx.stroke(); ctx.restore();
  rr(ctx, -50, 320, 100, 70, 12); ctx.fillStyle = PAL.gold; ctx.fill();
  // peigne dans la poche
  ctx.save(); ctx.fillStyle = PAL.ink; ctx.fillRect(-30, 300, 60, 12); for (let i = 0; i < 7; i++) ctx.fillRect(-28 + i * 9, 312, 4, 14); ctx.restore();
  }
  // cou
  rr(ctx, -34, 100, 68, 110, 30); ctx.fillStyle = sk.shade; ctx.fill();
  ctx.beginPath(); ctx.moveTo(-50, 192); ctx.quadraticCurveTo(0, 232, 50, 192); ctx.lineTo(34, 170); ctx.lineTo(-34, 170); ctx.closePath(); ctx.fillStyle = sk.base; ctx.fill();

  ctx.save(); ctx.rotate(tilt);
  // foulard noué haut (or, motif tressé vert du site)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-112, -40); ctx.bezierCurveTo(-130, -170, -60, -250, 10, -250);
  ctx.bezierCurveTo(90, -250, 140, -180, 112, -40);
  ctx.quadraticCurveTo(0, -112, -112, -40); ctx.closePath();
  ctx.fillStyle = PAL.gold; ctx.fill(); ctx.clip();
  ctx.fillStyle = PAL.green;
  for (let row = 0; row < 3; row++) {
    const y = -220 + row * 60, s = 34;
    for (let x = -160 + (row % 2) * 17; x < 160; x += s) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + s / 2, y + 14); ctx.lineTo(x + s, y); ctx.lineTo(x + s / 2, y + 7); ctx.closePath(); ctx.fill(); }
  }
  ctx.restore();
  // nœud du foulard
  ell(ctx, 60, -240, 48, 30, PAL.goldD, 0.5); ell(ctx, 110, -232, 40, 24, PAL.gold, -0.3); circ(ctx, 82, -238, 18, PAL.goldD);
  face(ctx, sk, P, 'aicha');
  // bord du foulard sur le front
  ctx.beginPath(); ctx.moveTo(-108, -52); ctx.quadraticCurveTo(0, -128, 108, -52); ctx.quadraticCurveTo(0, -108, -108, -52); ctx.fillStyle = PAL.goldD; ctx.fill();
  // tempes : deux petites tresses qui dépassent
  ctx.save(); ctx.strokeStyle = PAL.hair; ctx.lineWidth = 12; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-100, -40); ctx.quadraticCurveTo(-112, 40, -104, 120); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(100, -40); ctx.quadraticCurveTo(112, 40, 104, 120); ctx.stroke();
  ctx.restore();
  // créoles dorées
  ctx.save(); ctx.strokeStyle = PAL.gold; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(-100, 74, 22, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.arc(100, 74, 22, 0, TAU); ctx.stroke();
  ctx.restore();
  ctx.restore();

  if (A === 'phone') { arm(ctx, sk, PAL.white, [-140, 260], [-70 + 10 * armT, 300 - 20 * armT]); phone(ctx, -60 + 10 * armT, 250 - 20 * armT, 0.15); }
  if (A === 'wave') { arm(ctx, sk, PAL.white, [-150, 250], [-220, 40 + 20 * Math.sin(armT * TAU * 2)]); }
  if (A === 'braid') {
    const k = Math.sin(armT * TAU * 3);
    arm(ctx, sk, PAL.white, [-150, 250], [-80 + 10 * k, 120 + 14 * k]);
    arm(ctx, sk, PAL.white, [150, 250], [80 - 10 * k, 130 - 14 * k]);
  }
  if (A === 'pay') { arm(ctx, sk, PAL.white, [-140, 260], [-120, 300]); }
  ctx.restore();
}

function lerpN(a, b, t) { return a + (b - a) * t; }
