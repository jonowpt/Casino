const {chromium}=require('playwright');const fonts=require('./fonts');
(async()=>{const b=await chromium.launch();const errs=[];
const PROF=JSON.stringify({name:'Jono',pid:'ptest1234',was:['jono'],stats:{solo:{p:0,w:0},team:{p:0,w:0},pass:{p:0,w:0},online:{p:0,w:0},done:[]},since:1});
for(const sk of ['kitchen','xmas','contrast']){
const ctx=await b.newContext({viewport:{width:390,height:700},deviceScaleFactor:2,serviceWorkers:'block'});const p=await ctx.newPage();
p.on('pageerror',e=>errs.push(e.message));await fonts(p);await p.goto('http://localhost:8765/');
await p.evaluate(([P,sk])=>{localStorage.setItem('casino-profile',P);localStorage.setItem('casino-skin',sk);localStorage.removeItem('cartas-seen')},[PROF,sk]);
await p.reload();await p.waitForTimeout(1200);
const n=await p.evaluate(()=>[...document.querySelectorAll('.newsn')].map(e=>e.textContent));
console.log(sk,'upgrader sees',n);await p.screenshot({path:`/tmp/t/audit/n-${sk}.png`});
await p.click('.news [data-act="newsDone"].primary');await p.reload();await p.waitForTimeout(800);
console.log(' after dismiss+reload:',await p.locator('.news').count());
await p.click('.top [data-act="rules"], [data-act="rules"]').catch(()=>{});await p.waitForTimeout(300);
await p.click('[data-act="news"]');await p.waitForTimeout(300);
console.log(' all:',await p.locator('.newsn').count());if(sk==='kitchen')await p.screenshot({path:'/tmp/t/audit/n-all.png',fullPage:false});
await ctx.close();}
const ctx=await b.newContext({serviceWorkers:'block'});const p=await ctx.newPage();await p.goto('http://localhost:8765/');await p.waitForTimeout(800);
console.log('brand new phone popup:',await p.locator('.news').count(),'seen',await p.evaluate(()=>localStorage.getItem('cartas-seen')));
console.log('errors',errs);await b.close()})();
