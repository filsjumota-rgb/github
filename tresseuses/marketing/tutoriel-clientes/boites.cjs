const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 700 }, deviceScaleFactor: 1080 / 390, locale: 'fr-FR', serviceWorkers: 'block' });
  await ctx.route('**/config.js', r => r.fulfill({ contentType: 'application/javascript', body: 'window.TRESSES_CONFIG={supabaseUrl:"",supabaseAnonKey:"",contact:""};' }));
  await ctx.route(/jsdelivr|supabase|neige\.js/, r => r.abort());
  const p = await ctx.newPage();
  await p.goto('http://localhost:8766/index.html#t/demo-1'); await p.waitForTimeout(1500);
  await p.addStyleTag({ content: '#demo-banner,#offre,#install,#install-aide{display:none!important}' });
  await p.waitForTimeout(400);
  const bb = sel => p.locator(sel).first().evaluate(e => { const r = e.getBoundingClientRect(); return [r.x + scrollX, r.y + scrollY, r.x + scrollX + r.width, r.y + scrollY + r.height].map(Math.round); });
  console.log(JSON.stringify({ avis: await bb('.panel:has(.review)'), form: await bb('form:has(.star-pick)'), wa: await bb('.btn.wa'), prices: await bb('.prices') }));
  await p.screenshot({ path: 'captures/5-avis.png', fullPage: true });
  await b.close();
})();
