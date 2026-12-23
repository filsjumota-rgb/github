const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:900,height:480}});
const S=['Le goût qui rassemble','Chaud, bon, pas cher','Mange bien, paie moins','Un plat, un sourire','Le vrai goût du pays','Midi sauvé !','Ta faim, notre passion','Le meilleur poulet du quartier','Goûte, tu reviendras','Servi vite, servi bien'];
const url='file://'+__dirname+'/index.html';
const css=`<style>@font-face{font-family:D;src:url(file://${__dirname}/fonts/display.woff2);font-weight:100 900}body{margin:0}div{width:900px;height:480px;display:grid;place-items:center;text-align:center;font:800 104px/1.02 D;letter-spacing:-.02em;box-sizing:border-box;padding:30px;text-wrap:balance}</style>`;
const fs=require('fs');const f=__dirname+'/_c.html';
const go=async(h,o,tr)=>{fs.writeFileSync(f,'<!doctype html><meta charset=utf-8>'+css+h);await p.goto('file://'+f);await p.evaluate(()=>document.fonts.ready);await p.screenshot({path:__dirname+'/assets/'+o,omitBackground:!!tr})};
for(let i=0;i<10;i++){await go(`<div style="background:#fff;color:#1B1036">${S[i]}</div>`,`c_${i}.png`)}
await go(`<div style="background:#FFC02E;color:#1B1036">${S[7]}</div>`,'c_7o.png');
await p.setViewportSize({width:1050,height:480});await go(`<div style="width:1050px;padding:26px"><span style="display:grid;place-items:center;width:100%;height:100%;box-sizing:border-box;border:22px solid #C00000;border-radius:44px;color:#C00000;font-size:182px">INTERDIT</span></div>`,'tampon.png',1);
fs.unlinkSync(f);await b.close()})()
