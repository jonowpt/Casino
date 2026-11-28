const {chromium}=require('playwright');const fonts=require('./fonts');
(async()=>{const b=await chromium.launch();const errs=[];
const PROF=JSON.stringify({name:'Jono',pid:'ptest1234',was:['jono'],stats:{solo:{p:0,w:0},team:{p:0,w:0},pass:{p:0,w:0},online:{p:0,w:0},done:[]},since:1});
for(const sk of ['kitchen','xmas','contrast']){
const ctx=await b.newContext({viewport:{width:390,height:700},deviceScaleFactor:2,serviceWorkers:'block'});const p=await ctx.newPage();
p.on('pageerror',e=>errs.push(e.message));await fonts(p);await p.goto('http://localhost:8765/');
await p.evaluate(([P,sk])=>{localStorage.setItem('casino-profile',P);localStorage.setItem('casino-skin',sk);localStorage.setItem('cartas-seen','99')},[PROF,sk]);
await p.reload();await p.waitForTimeout(900);
await p.evaluate(()=>{ON.ready=true;ON.uid='me';ON.mine=[
 {code:'KQTR',game:'casino',status:'playing',n:2,seats:[{uid:'me',name:'Jono'},{uid:'x',name:'Alzira'}],members:['me','x'],state:{phase:'play',turn:0}},
 {code:'MBNW',game:'bisca',status:'playing',n:2,seats:[{uid:'x',name:'Francisca'},{uid:'me',name:'Jono'}],members:['me','x'],state:{phase:'play',turn:0}}];render()});
await p.waitForTimeout(300);console.log(sk,'banners',await p.locator('.tbrow').count());
await p.screenshot({path:`/tmp/t/audit/tb-${sk}.png`,clip:{x:0,y:0,width:390,height:420}});await ctx.close()}
console.log('errors',errs);await b.close()})();
