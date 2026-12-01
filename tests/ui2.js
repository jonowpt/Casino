const {chromium}=require('playwright');const fonts=require('./fonts');
const SK=(process.env.SKINS||'kitchen').split(',');
(async()=>{const b=await chromium.launch();const errs=[];
for(const sk of SK){
 const ctx=await b.newContext({viewport:{width:360,height:780},deviceScaleFactor:2,serviceWorkers:'block'});const p=await ctx.newPage();p.on('pageerror',e=>errs.push(sk+': '+e.message));p.on('console',m=>{if(m.type()==='error')errs.push('console: '+m.text())});await fonts(p);
 await p.goto('http://localhost:8765/');
 await p.evaluate(sk=>{const now=Date.now(),D=864e5;
  localStorage.setItem('casino-skin',sk);localStorage.setItem('cartas-seen','99');localStorage.setItem('cartas-noinstall',String(now));localStorage.setItem('cartas-tips','["hand","bhand","ahand","score","hint","look"]');
  localStorage.setItem('casino-profile',JSON.stringify({name:'Jono',pid:'p0',was:['jono'],since:1,stats:{solo:{p:3,w:2},team:{p:2,w:1},pass:{p:1,w:1},online:{p:0,w:0},done:[],streak:1,best:2}}));
  const P=(n,pid,u,h=true)=>({name:n,human:h,unit:u,pid});
  const mk=(i,ago,g,pl,w,sc,mom)=>({gid:'g'+i,at:now-ago,game:g,players:pl,scores:sc,winner:w,online:true,mom:mom||[]});
  const J=P('Jono','p0',0),A=P('Alzira','pA',1),F=P('Francisca','pF',1);
  const mm=(k,n,pid)=>({k,name:n,pid});
  const R=[mk(1,.2*D,'casino',[J,A],0,[31,22],[mm('stolen','Jono','p0'),mm('sweep','Jono','p0'),mm('comeback','Jono','p0')]),
   mk(2,.5*D,'casino',[J,A],1,[20,31],[mm('aces','Alzira','pA'),mm('double','Alzira','pA')]),
   mk(3,.7*D,'bisca',[J,A],0,[4,2],[mm('tiny','Jono','p0')]),
   mk(4,.9*D,'casino',[J,F],0,[31,12],[mm('menina','Jono','p0'),mm('stolen','Francisca','pF')]),
   mk(5,.95*D,'arrisca',[J,A,F],2,[100,200,210],[mm('lucky7','Francisca','pF'),mm('saved','Jono','p0')]),
   mk(6,.97*D,'casino',[J,A],1,[28,31],[]),
   mk(7,3*D,'casino',[A,F],0,[31,10],[]),
   mk(8,20*D,'casino',[J,A],1,[10,31],[]),mk(9,21*D,'casino',[J,A],1,[12,31],[]),mk(10,22*D,'casino',[J,A],1,[3,31],[]),mk(11,23*D,'bisca',[J,A],1,[1,4],[])];
  localStorage.setItem('cartas-results-q',JSON.stringify(R));
  const c=defCfg();c.nick='Jono';c.seats[0].name='Jono';c.seats[2].human=true;c.seats[2].name='Alzira';localStorage.setItem('casino-cfg',JSON.stringify(c))},sk);
 await p.reload();await p.waitForTimeout(500);
 // two offline games, one casino one bisca
 await p.click('[data-act="start"]');await p.waitForTimeout(300);
 await p.evaluate(()=>{const h=S.humans;S.humans=S.humans.map(()=>false);for(let i=0;i<6;i++){S.pending=null;gApply(S.turn,gBest(S.turn))}S.humans=h;render()});
 await p.click('[data-act="quit"]');await p.waitForTimeout(300);
 await p.evaluate(()=>{cfg.game='bisca';saveCfg();render()});
 await p.click('[data-act="start"]');await p.waitForTimeout(300);
 await p.click('[data-act="quit"]');await p.waitForTimeout(400);
 await p.evaluate(()=>{ON.ready=true;ON.famOK=true;ON.uid='me';ON.db=new Proxy({}, {get:(t,k)=>async()=>[]});
   ON.mine=[{code:'KXQZ',game:'casino',status:'playing',seats:[{uid:'me',name:'Jono'},{uid:'u2',name:'Alzira'}],state:{phase:'play',turn:0}},{code:'PLMN',game:'bisca',status:'playing',seats:[{uid:'u3',name:'Francisca'},{uid:'me',name:'Jono'}],state:{phase:'play',turn:0}}];render()});
 await p.waitForTimeout(300);
 await p.screenshot({path:`u2-${sk}-home.png`});
 const nGames=await p.evaluate(()=>document.querySelectorAll('.grow').length);
 // leaderboard views
 await p.evaluate(()=>{homeTab='board';render()});await p.waitForTimeout(300);
 await p.addStyleTag({content:'.dealbar{display:none!important}'});await p.screenshot({path:`u2-${sk}-table.png`,fullPage:true});
 await p.evaluate(()=>{boardView='trophies';render()});await p.waitForTimeout(200);
 await p.screenshot({path:`u2-${sk}-trophies.png`,fullPage:true});
 await p.evaluate(()=>{boardView='rivals';render()});await p.waitForTimeout(200);
 await p.screenshot({path:`u2-${sk}-rivals.png`,fullPage:true});
 // resume the offline casino game and fire a toast
 await p.evaluate(()=>{boardView='table';homeTab=null;render()});
 await p.click('[data-act="playLocal"] >> nth=0').catch(e=>errs.push('no playLocal '+e.message));await p.waitForTimeout(500);
 await p.evaluate(()=>{S.humans=S.humans.map((h,i)=>i<2);S.moms=(S.moms||[]);S.moms.push({k:'menina',seat:0,d:S.dealNo});S.moms.push({k:'perfect',seat:1,d:S.dealNo});render()});
 await p.waitForTimeout(900);
 await p.screenshot({path:`u2-${sk}-toast.png`});
 await p.waitForTimeout(4200);
 await p.screenshot({path:`u2-${sk}-toast2.png`});
 console.log(sk,'game rows',nGames);
 await ctx.close()}
console.log(errs.length?errs.join('\n'):'no errors');await b.close()})();
