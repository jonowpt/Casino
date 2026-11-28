const {chromium}=require('playwright');const fonts=require('./fonts');
(async()=>{const b=await chromium.launch();const errs=[];
for(const [game,sk] of [['arrisca','kitchen'],['casino','xmas'],['bisca','contrast']]){
const ctx=await b.newContext({viewport:{width:360,height:740},deviceScaleFactor:2,serviceWorkers:'block'});const p=await ctx.newPage();
p.on('pageerror',e=>errs.push(e.message));await fonts(p);await p.goto('http://localhost:8765/');
await p.evaluate(([game,sk])=>{const c=defCfg();c.nick='Jono';c.seats[0].name='Jono';c.game=game;c.teams=false;
 localStorage.setItem('casino-cfg',JSON.stringify(c));localStorage.setItem('casino-skin',sk);localStorage.setItem('cartas-tips','["hand","bhand","ahand","score","hint","look"]');
 localStorage.setItem('casino-profile',JSON.stringify({name:'Jono',pid:'ptest1234',was:['jono'],stats:{solo:{p:0,w:0},team:{p:0,w:0},pass:{p:0,w:0},online:{p:0,w:0},done:[]},since:1}))},[game,sk]);
await p.reload();await p.waitForTimeout(1300);await p.click('[data-act="start"]');await p.waitForTimeout(1500);
await p.click('[data-act="emotog"]');await p.waitForTimeout(300);await p.screenshot({path:`/tmp/t/audit/e-tray-${game}.png`});
await p.click('[data-act="emo"][data-v="🎉"]');await p.waitForTimeout(450);
await p.evaluate(()=>fxReact(S.n>2?1:(viewerSeat()+1)%S.n,'😂'));await p.waitForTimeout(500);
await p.screenshot({path:`/tmp/t/audit/e-fly-${game}.png`});
await p.click('[data-act="emotog"]');await p.click('[data-act="emo"][data-v="🔥"]');await p.click('[data-act="emotog"]');await p.click('[data-act="emo"][data-v="👏"]');
console.log(game,'flying now',await p.evaluate(()=>document.querySelectorAll('.fxe').length));
await ctx.close()}
console.log('errors',errs);await b.close()})();
