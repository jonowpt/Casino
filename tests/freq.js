const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({serviceWorkers:'block'})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8765/');await p.waitForTimeout(300);
const out=await p.evaluate(()=>{
  const st={deals:0,a4:0,a4m:0,a4m2:0,sp9:0,sp10:0,sp11:0,perf:0,perf1:0,perf2:0,perfsw:0,wins:0,games:0};
  const orig=window.endDeal;window.endDeal=function(){const hadT=S.table.length;orig();const U=units();st.deals++;
    U.forEach((u,i)=>{const pl=S.piles[u],ac=pl.filter(c=>c.r===1).length,sp=pl.filter(c=>c.s==='S').length,m=pl.some(c=>c.id==='D10'),t2=pl.some(c=>c.id==='S2');
      if(ac===4)st.a4++;if(ac===4&&m)st.a4m++;if(ac===4&&m&&t2)st.a4m2++;if(sp>=9)st.sp9++;if(sp>=10)st.sp10++;if(sp>=11)st.sp11++;
      const base=S.result.rows.filter(r=>r.label!=='Clarizas').reduce((a,r)=>a+r.pts[i],0);if(base>=11){st.perf++;if(S.sweeps[u]>=1)st.perf1++;if(S.sweeps[u]>=2)st.perf2++}});};
  for(let n=0;n<150;n++){newGame({n:2,teams:false,sweeps:true,target:31,names:['a','b'],humans:[1,1]});for(let i=0;i<20000&&S.phase!=='over';i++){if(S.phase==='play'){S.pending=null;gApply(S.turn,gBest(S.turn))}else gNext()}st.games++}
  return st});
console.log(JSON.stringify(out),errs);await b.close()})();
