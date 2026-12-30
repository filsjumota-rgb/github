const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1840,height:2450}});await p.goto('file://'+__dirname+'/affiches.html');await p.evaluate(()=>document.fonts.ready);
for(const id of ['promo','ouverture','soiree','culte','menu','recrute','copie'])await p.locator('#'+id).screenshot({path:__dirname+'/assets/a_'+id+'.png'});
await p.screenshot({path:__dirname+'/../out/aff.png'});await b.close()})()
