const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:360,height:780},serviceWorkers:'block'})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8765/');
await p.evaluate(()=>{localStorage.setItem('cartas-seen','99');localStorage.setItem('casino-profile',JSON.stringify({name:'Jono',pid:'p0',was:['jono'],since:1}))});
await p.reload();await p.waitForTimeout(400);
const out=await p.evaluate(()=>{
  const tally={};const add=(g)=>{(S.moms||[]).forEach(m=>{const k=g+':'+m.k;tally[k]=(tally[k]||0)+1})};
  const run=(mk,g,N)=>{for(let n=0;n<N;n++){mk();S.humans=S.humans.map(()=>true);for(let i=0;i<20000&&S.phase!=='over';i++){if(S.phase==='play'){S.pending=null;const m=gBest(S.turn);gApply(S.turn,m)}else gNext()}add(g)}};
  run(()=>newGame({n:4,teams:true,sweeps:true,target:31,names:['a','b','c','d'],humans:[1,1,1,1]}),'casino',60);
  run(()=>newGame({n:2,teams:false,sweeps:true,target:31,names:['a','b'],humans:[1,1]}),'casino2',60);
  run(()=>bNew({n:2,teams:false,names:['a','b'],humans:[1,1],hs:3,swap2:true,follow:false,matchTo:4}),'bisca',60);
  run(()=>aNew({n:4,names:['a','b','c','d'],humans:[1,1,1,1],target:200}),'arrisca',40);
  return tally});
console.log(JSON.stringify(out),errs);await b.close()})();
