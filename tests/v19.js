const {chromium}=require('playwright');const fonts=require('./fonts');
(async()=>{const b=await chromium.launch();const errs=[];
const PROF=JSON.stringify({name:'Jono',pid:'ptest1234',was:['jono'],stats:{solo:{p:0,w:0},team:{p:0,w:0},pass:{p:0,w:0},online:{p:0,w:0},done:[]},since:1});
const ctx=await b.newContext({viewport:{width:390,height:700},deviceScaleFactor:2,serviceWorkers:'block'});const p=await ctx.newPage();
p.on('pageerror',e=>errs.push(e.message));await fonts(p);
await p.addInitScript(()=>{window.PUSH_TEST=1});
await p.goto('http://localhost:8765/');
await p.evaluate(P=>{localStorage.setItem('casino-profile',P);localStorage.setItem('cartas-seen','99');localStorage.setItem('cartas-tips','["hand","bhand","ahand","score","hint","look"]')},PROF);
await p.reload();await p.waitForTimeout(1200);
// bots panel
await p.click('[data-act="table"]');await p.waitForTimeout(300);await p.click('[data-act="bots"][data-v="2"]');await p.waitForTimeout(200);
await p.locator('.sheet .panel:has(h3:text("Bots"))').screenshot({path:'/tmp/t/audit/v-bots.png'});
console.log('rules line:',await p.evaluate(()=>rulesLine()));
await p.click('.sheet [data-act="closeSheet"].primary');
// stats with a fake db
await p.evaluate(()=>{const now=Date.now(),D=864e5,r=[],st=[],ss=[];
 const nm=['Jono','Francisca','Alzira','Tio Ze'];
 for(let i=0;i<40;i++){const g=['casino','bisca','arrisca'][i%3],id='g'+i;st.push({id,at:now-i*D/3,game:g,humans:1});if(i%4)r.push({gid:id,at:now-i*D/3,game:g,mins:8+i%12,online:i%5===0})}
 for(let i=0;i<30;i++)ss.push({id:'s'+i,pid:'p'+(i%4),name:nm[i%4],start:now-i*D/2,end:now-i*D/2+(5+i)*60000});
 ON.db=Object.assign(ON.db||{},{listResults:async()=>r,listRecent:async(path)=>path==='starts'?st:ss});
 sheet='stats';statsData=null;render()});
await p.waitForTimeout(500);await p.screenshot({path:'/tmp/t/audit/v-stats.png'});
await p.evaluate(()=>{const sh=document.querySelector('.sheet');sh.scrollTop=9999});await p.waitForTimeout(200);await p.screenshot({path:'/tmp/t/audit/v-stats2.png'});
// alerts panel with a fake url
await p.evaluate(()=>{PUSHC.url='https://x.workers.dev';sheet='settings';render()});await p.waitForTimeout(300);
const al=p.locator('.sheet .panel:has(h3:text("Turn alerts"))');console.log('alerts panel',await al.count());if(await al.count())await al.screenshot({path:'/tmp/t/audit/v-alerts.png'});
// play a hard Casino game with bots only to the end, fast
await p.evaluate(()=>{sheet=null;cfg.game='casino';cfg.bots=2;cfg.seats.forEach((x,i)=>x.human=false);saveCfg();localNewGame();screen='game';
 let g=0,t0=performance.now(),slow=0;while(S.phase!=='over'&&g++<5000){if(S.phase==='dealEnd'){startDeal();continue}const a=performance.now();const m=gBest(S.turn);slow=Math.max(slow,performance.now()-a);gApply(S.turn,m)}
 window._r={phase:S.phase,lvl:S.lvl,slowestMs:Math.round(slow)}});
console.log('hard casino',await p.evaluate(()=>window._r));
await p.evaluate(()=>{cfg.game='bisca';cfg.bots=2;saveCfg();localNewGame();let g=0,slow=0;while(S.phase!=='over'&&g++<5000){if(S.phase==='dealEnd'){bNext();continue}const a=performance.now();const m=gBest(S.turn);slow=Math.max(slow,performance.now()-a);gApply(S.turn,m)}window._r={phase:S.phase,lvl:S.lvl,slowestMs:Math.round(slow)}});
console.log('hard bisca',await p.evaluate(()=>window._r));
console.log('errors',errs);await b.close()})();
