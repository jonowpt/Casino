const {chromium}=require('playwright');const fonts=require('./fonts');
const SK=(process.env.SKINS||'kitchen,xmas,contrast,light,dark,classic,future,oldtime').split(',');
const SC=(process.env.SCREENS||'welcome,home,online,board,table,settings,skins,rules,c4,cteam,b2,b4,scrap,slip,over').split(',');
const W=+process.env.W||360,H=+process.env.H||780;
(async()=>{const b=await chromium.launch();const errs=[];
const prof={name:'Jono',pid:'ptest1234',was:['jono'],stats:{solo:{p:3,w:2},team:{p:2,w:1},pass:{p:1,w:1},online:{p:0,w:0},done:[],streak:1,best:2,bisca:{solo:{p:1,w:1},team:{p:0,w:0},pass:{p:0,w:0},online:{p:0,w:0}}},since:1};
const res=(()=>{const mk=(i,g,ns,w,sc)=>({gid:'g'+i+'abc',at:Date.now()-i*86400000,game:g,players:ns.map((n,k)=>({name:n,human:!n.includes('Tio'),unit:ns.length===4?k%2:k,pid:n==='Jono'?'ptest1234':null})),scores:sc,winner:w});
 return [mk(1,'casino',['Jono','Alzira','Francisca','Lourdes'],0,[31,24]),mk(2,'bisca',['Alzira','Jono'],0,[4,2]),mk(3,'casino',['Jono','Tio Zé'],1,[22,31]),mk(4,'casino',['Francisca','Lourdes','Jono','Alzira'],1,[28,33])]})();
for(const sk of SK)for(const sc of SC){
  const ctx=await b.newContext({viewport:{width:W,height:H},deviceScaleFactor:2,serviceWorkers:'block'});const p=await ctx.newPage();
  p.on('pageerror',e=>errs.push(sk+'/'+sc+': '+e.message));await fonts(p);
  await p.goto('http://localhost:8765/');
  await p.evaluate(([sk,sc,prof,res])=>{const c=defCfg();c.nick='Jono';c.seats[0].name='Jono';
    if(sc==='c4'){c.teams=false}
    if(sc==='b2'||sc==='b4'){c.game='bisca';c.bisca={n:sc==='b4'?4:2,hs:3,swap2:true,follow:false,matchTo:4}}
    if(sc==='online'||sc==='aonline'){c.mode='online';c.on.n=4}
    if(sc.startsWith('a')){c.game='arrisca';c.arrisca={n:sc==='a2'?2:sc==='a3'?3:4,target:200}}
    localStorage.setItem('casino-cfg',JSON.stringify(c));localStorage.setItem('casino-skin',sk);localStorage.setItem('cartas-tips','["hand","bhand","ahand","score","hint","look"]');
    localStorage.setItem('cartas-results-q',JSON.stringify(res));
    if(sc!=='welcome')localStorage.setItem('casino-profile',JSON.stringify(prof));},[sk,sc,prof,res]);
  await p.reload();await p.waitForTimeout(700);
  const ev=(f,a)=>p.evaluate(f,a);
  if(sc==='board')await p.click('[data-act="board"]');
  if(sc==='table'||sc==='atable')await p.click('[data-act="table"]');
  if(sc==='aboard'){await p.click('[data-act="board"]');await p.click('[data-v="arrisca"]')}
  if(sc==='settings')await p.click('[data-act="settings"]');
  if(sc==='skins')await ev(()=>{showSkins=true;render()});
  if(sc==='rules')await p.click('[data-act="rules"]');
  if(['a2','a3','a4','apick','ascrap','aslip','aover'].includes(sc)){
    await p.click('[data-act="start"]');await p.waitForTimeout(300);
    await ev((sc)=>{clearTimeout(timer);const h=S.humans.slice();S.humans=S.humans.map(()=>false);
      const step=()=>{if(S.phase==='dealEnd'){gNext();return}gApply(S.turn,gBest(S.turn))};
      if(sc==='apick'){for(let i=0;i<20000;i++){if(S.phase==='over')localNewGame();if(S.phase==='play'&&S.need==='target'&&S.turn===0&&S.choice.opts.length>2)break;step()}}
      else if(sc==='ascrap'){for(let i=0;i<20000&&!(S.phase==='dealEnd'&&S.dealNo>2);i++)step()}
      else if(sc==='aover'){for(let i=0;i<20000&&S.phase!=='over';i++)step()}
      else{for(let i=0;i<20000;i++){if(S.phase==='play'&&S.need==='go'&&S.turn===0&&S.rows.filter(r=>r.cards.length>3).length>=Math.min(2,S.n-1)&&S.rows[0].cards.length>=3)break;step()}}
      S.humans=h;render();
      if(sc==='aslip'){peek='pin';drawPeek()}
    },sc);
  }
  if(['c4','cteam','b2','b4','scrap','slip','over'].includes(sc)){
    if(sc==='b2'||sc==='b4'){}
    await p.click('[data-act="start"]');await p.waitForTimeout(300);
    await ev((sc)=>{clearTimeout(timer);const h=S.humans.slice();S.humans=S.humans.map(()=>false);
      const step=()=>{S.pending=null;gApply(S.turn,gBest(S.turn))};
      if(sc==='c4'||sc==='cteam'){for(let i=0;i<5;i++)step();while(S.turn!==0)step()}
      if(sc==='b2'||sc==='b4'){for(let i=0;i<(sc==='b4'?6:3);i++)step();while(S.turn!==0&&S.phase==='play')step()}
      if(sc==='scrap'||sc==='slip'){for(let i=0;i<3000&&S.phase==='play';i++)step()}
      if(sc==='over'){for(let i=0;i<9000&&S.phase!=='over';i++){if(S.phase==='play')step();else gNext()}}
      if(sc==='slip'){gNext();for(let i=0;i<9;i++)step();while(S.turn!==0)step()}
      S.humans=h;render();
      if(sc==='slip'){peek='pin';drawPeek()}
    },sc);
  }
  await p.waitForTimeout(900);
  const m=await ev(()=>({scroll:document.documentElement.scrollHeight>innerHeight+2&&document.querySelector('.app.game')?true:false,
    over:[...document.querySelectorAll('.scoretab .u i,.seat .nm,.seat-tag .nm,.board .ln b,.scrap th,.slip th')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.textContent).slice(0,6)}));
  if(m.scroll||m.over.length)console.log(sk,sc,JSON.stringify(m));
  await p.screenshot({path:`/tmp/t/audit/${sc}-${sk}.png`});
  await ctx.close();
}
console.log('errors',errs);await b.close()})();
