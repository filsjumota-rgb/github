// Couverture 1080×1920 (assets/portrait.png = photo détourée) : node couverture.cjs [sortie]
const { chromium } = require('playwright'), fs = require('fs'), sortie = process.argv[2] || 'livrable/couverture.png';
const N = ['promo', 'ouverture', 'soiree', 'culte', 'menu', 'recrute'];
const mur = Array.from({ length: 48 }, (_, i) => `<img src="assets/a_${N[(i * 5 + Math.floor(i / 6) * 2) % 6]}.png">`).join('');
const af = (n, x, y, w, c, o = '') => `<img class="af" src="assets/a_${n}.png" style="left:${x}px;top:${y}px;width:${w}px;transform:${c};${o}">`;
const html = `<meta charset="utf8"><style>
@font-face{font-family:D;src:url(fonts/display.woff2);font-weight:100 900}
*{box-sizing:border-box}body{margin:0;width:1080px;height:1920px;overflow:hidden;position:relative;background:#120A33;font-family:D;color:#fff}
.mur{position:absolute;left:-330px;top:-160px;width:1740px;display:grid;grid-template-columns:repeat(6,1fr);gap:26px;transform:rotate(-9deg);opacity:.34;filter:blur(3px) saturate(.75)}.mur img{width:100%}
.voile{position:absolute;inset:0;background:linear-gradient(180deg,#120A33 0%,#120A33f2 30%,#1b0f52b8 48%,#120A33a8 100%)}
.halo{position:absolute;left:50%;top:1200px;width:1500px;height:1500px;transform:translate(-50%,-50%);background:radial-gradient(circle,#4B2BFFcc 0,#4B2BFF55 38%,#4B2BFF00 68%)}
.disque{position:absolute;left:180px;top:776px;width:720px;height:720px;border-radius:50%;background:linear-gradient(160deg,#FFD84A,#FFB800);box-shadow:0 0 120px #ffb80066}
.af{position:absolute;border:8px solid #fff;border-radius:6px;box-shadow:0 34px 60px #05021acc}
.p{position:absolute;left:-52px;top:792px;width:1184px;filter:drop-shadow(0 6px 16px #08031f66) contrast(1.03)}
.bas{position:absolute;left:0;right:0;bottom:0;height:330px;background:linear-gradient(0deg,#120A33dd 4%,#120A3300)}
.t{position:absolute;z-index:1;left:0;right:0;text-align:center;white-space:nowrap;font-weight:800;letter-spacing:-.025em;line-height:1}
.ia{position:absolute;left:50%;top:250px;transform:translateX(-50%) rotate(-2.5deg);background:#E5241B;color:#fff;font-weight:800;font-size:62px;line-height:1;padding:15px 36px 21px;border-radius:22px;white-space:nowrap;z-index:0}
</style><div class="mur">${mur}</div><div class="voile"></div><div class="halo"></div><div class="disque"></div>
${af('soiree', 28, 775, 210, 'perspective(1100px) rotateY(24deg) rotate(-13deg)', 'filter:brightness(.8) blur(1px)')}${af('recrute', 842, 775, 210, 'perspective(1100px) rotateY(-24deg) rotate(13deg)', 'filter:brightness(.8) blur(1px)')}
${af('promo', 40, 965, 268, 'perspective(1100px) rotateY(20deg) rotate(-6deg)')}${af('menu', 772, 965, 268, 'perspective(1100px) rotateY(-20deg) rotate(6deg)')}
<img class="p" src="assets/portrait.png"><div class="bas"></div>
<div class="t" style="top:366px;font-size:92px">Deviens le créateur</div>
<div class="t" style="top:452px;font-size:204px;color:#FFC81F;letter-spacing:-.022em">d'affiches</div>
<div class="t" style="top:664px;font-size:92px">de ton quartier</div>
<div class="ia">avec l'IA</div>`;
(async () => { const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1080, height: 1920 } }); fs.writeFileSync('_c.html', html); await p.goto('file://' + __dirname + '/_c.html'); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300); await p.screenshot({ path: sortie }); await b.close(); fs.unlinkSync('_c.html'); })();
