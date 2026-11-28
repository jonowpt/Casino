const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const errs=[];
const p=await b.newPage({viewport:{width:390,height:700},deviceScaleFactor:2});p.on('pageerror',e=>errs.push(e.message));
await p.route(/fonts\.(googleapis|gstatic)|firebase|gstatic/,r=>r.abort());
await p.goto('http://localhost:8765/');await p.waitForTimeout(1200);
await p.evaluate(()=>localStorage.clear());await p.reload();await p.waitForTimeout(500);
await p.fill('#welcome-name','Jono');await p.click('[data-act="welcome"]');await p.waitForTimeout(200);
const pid1=await p.evaluate(()=>prof.pid);
// pass and play game with Alzira
await p.evaluate(()=>{cfg.seats[2].name='Alzira';cfg.seats[2].human=true;cfg.teams=true;saveCfg();localStorage.setItem('cartas-tips','["hand","bhand","score","hint","look"]')});
await p.click('[data-act="start"]');await p.waitForTimeout(200);
await p.evaluate(()=>{clearTimeout(timer);const h=S.humans.slice();S.humans=S.humans.map(()=>false);for(let i=0;i<5000&&S.phase!=='over';i++){if(S.phase==='play'){S.pending=null;gApply(S.turn,gBest(S.turn))}else gNext()}S.humans=h;render();screen='setup';S=null;render()});
// rename
await p.evaluate(()=>{setName('Dad');render()});
await p.click('[data-act="board"]');await p.waitForTimeout(200);
console.log('board after rename:',await p.evaluate(()=>boardStats().map(o=>o.name+':'+o.p)));
await p.screenshot({path:'/tmp/t/pid-board.png'});
// new phone: keep results queue, drop profile
await p.evaluate(()=>{const q=localStorage.getItem('cartas-results-q');const nm=JSON.stringify({[prof.pid]:{name:'Dad',at:Date.now()}});localStorage.clear();localStorage.setItem('cartas-results-q',q);localStorage.setItem('cartas-names',nm)});
await p.reload();await p.waitForTimeout(500);
console.log('chips:',await p.evaluate(()=>[...document.querySelectorAll('[data-act="iam"]')].map(b=>b.textContent)));
await p.fill('#welcome-name','dad');await p.click('[data-act="welcome"]');await p.waitForTimeout(200);
await p.screenshot({path:'/tmp/t/pid-ask.png'});
await p.click('[data-act="iam"]');await p.waitForTimeout(200);
console.log('same pid:',(await p.evaluate(()=>prof.pid))===pid1, await p.evaluate(()=>prof.name));
// new person path
await p.evaluate(()=>{localStorage.removeItem('casino-profile')});await p.reload();await p.waitForTimeout(500);
console.log('chips2:',await p.evaluate(()=>[...document.querySelectorAll('[data-act="iam"]')].map(b=>b.dataset.v)));
await p.click('[data-act="iam"][data-v="n:Alzira"]');await p.waitForTimeout(200);
await p.evaluate(()=>{setName('Zira');people=null});
console.log('alzira history kept after rename:',await p.evaluate(()=>boardStats().map(o=>o.name+':'+o.p)));
console.log('new pid differs:',(await p.evaluate(()=>prof.pid))!==pid1,errs);await b.close()})();
