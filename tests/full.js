const {chromium}=require('playwright');
(async()=>{
  const b=await chromium.launch();const errs=[];
  for(const [skin,game] of [['xmas','casino'],['xmas','bisca'],['contrast','casino'],['contrast','bisca'],['kitchen','casino']]){
    const p=await b.newPage({viewport:{width:390,height:700}});p.on('pageerror',e=>errs.push(skin+game+': '+e.message));
    await p.route(/fonts\.(googleapis|gstatic)|firebase|gstatic/,r=>r.abort());
    await p.goto('http://localhost:8765/');await p.waitForTimeout(1200);
    await p.evaluate(([skin,game])=>{const c=defCfg();c.nick='Jono';c.seats[0].name='Jono';c.hints=-1;
      if(game==='bisca'){c.game='bisca';c.bisca={n:2,hs:3,swap2:true,follow:false,matchTo:1}}
      localStorage.setItem('casino-cfg',JSON.stringify(c));localStorage.setItem('casino-skin',skin);localStorage.removeItem('cartas-tips');
      localStorage.setItem('casino-profile',JSON.stringify({name:'Jono',stats:{solo:{p:0,w:0},team:{p:0,w:0},pass:{p:0,w:0},online:{p:0,w:0},done:[],streak:0,best:0},since:1}))},[skin,game]);
    await p.reload();await p.waitForTimeout(400);
    await p.click('[data-act="start"]');
    // wait for my turn and check the tip appears
    let tipSeen=[];
    for(let i=0;i<40;i++){await p.waitForTimeout(300);const t=await p.evaluate(()=>!document.getElementById('tip').hidden&&document.getElementById('tip').dataset.id);if(t){tipSeen.push(t);break}}
    if(tipSeen.length){await p.screenshot({path:`/tmp/t/tip-${skin}-${game}.png`});
      for(let k=0;k<6;k++){const ok=await p.$('#tip [data-tip="ok"]');if(!ok)break;await ok.click();await p.waitForTimeout(150);const t=await p.evaluate(()=>!document.getElementById('tip').hidden&&document.getElementById('tip').dataset.id);if(t)tipSeen.push(t)}}
    const res=await p.evaluate(async()=>{
      clearTimeout(timer);S.humans=S.humans.map(()=>false);
      for(let i=0;i<5000;i++){
        if(S.phase==='play'){S.pending=null;const m=gBest(S.turn);gApply(S.turn,m);}
        else if(S.phase==='dealEnd'){gNext();}
        else break;
        if(i%25===0)render();
      }
      render();return {phase:S.phase,result:S.result,skins:prof.stats.skins};
    });
    console.log(skin,game,'tips:',tipSeen.join(','),'end:',res.phase,JSON.stringify(res.skins));
    await p.close();
  }
  console.log('errors',errs);await b.close();
})();
