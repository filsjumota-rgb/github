// Miniature YouTube 16:9 (1920×1080, JPG < 2 Mo) : node miniature-youtube.cjs [sortie.jpg]
const { chromium } = require('playwright'), fs = require('fs'), sortie = process.argv[2] || 'livrable/miniature-youtube.jpg';
const N = ['promo', 'ouverture', 'soiree', 'culte', 'menu', 'recrute'];
const mur = Array.from({ length: 50 }, (_, i) => `<img src="assets/a_${N[(i * 5 + Math.floor(i / 10)) % 6]}.png">`).join('');
const af = (n, x, y, w, c, o = '') => `<img class="af" src="assets/a_${n}.png" style="left:${x}px;top:${y}px;width:${w}px;transform:${c};${o}">`;
const html = `<meta charset="utf8"><style>
@font-face{font-family:D;src:url(fonts/display.woff2);font-weight:100 900}
*{box-sizing:border-box}body{margin:0;width:1920px;height:1080px;overflow:hidden;position:relative;background:#120A33;font-family:D;color:#fff}
.mur{position:absolute;left:-200px;top:-260px;width:2400px;display:grid;grid-template-columns:repeat(10,1fr);gap:24px;transform:rotate(-8deg);opacity:.36;filter:blur(3px) saturate(.75)}.mur img{width:100%}
.voile{position:absolute;inset:0;background:linear-gradient(90deg,#120A33 0,#120A33f5 46%,#1b0f5299 72%,#120A3399)}
.halo{position:absolute;left:700px;top:-200px;width:1500px;height:1500px;background:radial-gradient(circle,#4B2BFFcc 0,#4B2BFF55 38%,#4B2BFF00 68%)}
.disque{position:absolute;left:1085px;top:55px;width:760px;height:760px;border-radius:50%;background:linear-gradient(160deg,#FFD84A,#FFB800);box-shadow:0 0 120px #ffb80066}
.af{position:absolute;border:8px solid #fff;border-radius:6px;box-shadow:0 30px 50px #05021acc}
.p{position:absolute;left:918px;top:62px;width:1094px;filter:drop-shadow(0 6px 16px #08031f66) contrast(1.03)}
.t{position:absolute;left:78px;white-space:nowrap;font-weight:800;letter-spacing:-.025em;line-height:1}
.ia{position:absolute;left:78px;top:740px;transform:rotate(-2.5deg);background:#E5241B;font-weight:800;font-size:124px;line-height:1;padding:24px 50px 36px;border-radius:30px;white-space:nowrap}
</style><div class="mur">${mur}</div><div class="voile"></div><div class="halo"></div><div class="disque"></div>
${af('promo', 1040, 235, 225, 'perspective(1100px) rotateY(20deg) rotate(-7deg)')}${af('menu', 1672, 250, 235, 'perspective(1100px) rotateY(-20deg) rotate(7deg)')}
<img class="p" src="assets/portrait.png">
<div class="t" style="top:128px;font-size:164px">Deviens</div><div class="t" style="top:288px;font-size:164px">créateur</div>
<div class="t" style="top:462px;font-size:196px;color:#FFC81F;letter-spacing:-.022em;left:70px">d'affiches</div>
<div class="ia">avec l'IA</div>`;
(async () => { const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1920, height: 1080 } }); fs.writeFileSync('_y.html', html); await p.goto('file://' + __dirname + '/_y.html'); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300); await p.screenshot({ path: sortie, type: 'jpeg', quality: 93 }); await b.close(); fs.unlinkSync('_y.html'); })();
