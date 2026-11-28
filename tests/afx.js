const {chromium}=require('playwright');const fonts=require('./fonts');
(async()=>{const b=await chromium.launch();const errs=[];
for(const sk of (process.env.SKINS||'kitchen').split(',')){
const ctx=await b.newContext({viewport:{width:390,height:780},deviceScaleFactor:2,serviceWorkers:'block'});const p=await ctx.newPage();
p.on('pageerror',e=>errs.push(e.message));await fonts(p);
await p.goto('http://localhost:8765/');
await p.evaluate((sk)=>{const c=defCfg();c.nick='Jono';c.seats[0].name='Jono';c.game='arrisca';c.arrisca={n:4,target:200};
 localStorage.setItem('casino-cfg',JSON.stringify(c));localStorage.setItem('casino-skin',sk);localStorage.setItem('cartas-tips','["hand","bhand","ahand","score","hint","look"]');
 localStorage.setItem('casino-profile',JSON.stringify({name:'Jono',pid:'ptest1234',was:['jono'],stats:{solo:{p:0,w:0},team:{p:0,w:0},pass:{p:0,w:0},online:{p:0,w:0},done:[],streak:0,best:0},since:1}))},sk);
await p.reload();await p.waitForTimeout(1300);
await p.click('[data-act="start"]');
await p.evaluate(()=>{S.humans=S.humans.map(()=>false);tick()});
const got={};const t0=Date.now();
while(Date.now()-t0<150000&&Object.keys(got).length<4){
  const k=await p.evaluate(()=>{const e=document.querySelector('.fxs');if(!e)return null;const b=e.querySelector('b');const op=b?+getComputedStyle(b).opacity:0;return op>.9?e.className.split('fxs-')[1]:null});
  if(k&&!got[k]){got[k]=1;await p.screenshot({path:`/tmp/t/audit/fx-${k}-${sk}.png`})}
  const ph=await p.evaluate(()=>S&&S.phase);
  if(ph==='dealEnd'||ph==='over'){await p.waitForTimeout(2200);if(!got.scrap){got.scrap=1;await p.screenshot({path:`/tmp/t/audit/fx-scrap-${sk}.png`})}
    await p.evaluate(()=>{if(S.phase==='over'){localNewGame()}else gNext();S.humans=S.humans.map(()=>false);render();tick()})}
  await p.waitForTimeout(120);
}
console.log(sk,Object.keys(got));await ctx.close()}
console.log('errors',errs);await b.close()})();
