const fs=require('fs'),vm=require('vm');
const ctx={console,Math,Date,JSON,Set,Map};vm.createContext(ctx);
const src=fs.readFileSync('/home/claude/casino/logic.js','utf8').replace(/^let S\b/m,'var S')+'\n'+fs.readFileSync('/home/claude/casino/arrisca.js','utf8');
vm.runInContext(src+`
var stats={games:0,rounds:0,busts:0,sevens:0,fz:0,f3:0,targets:0,maxRounds:0,wins:[0,0,0,0]};
function check(){const all=[...S.deck,...S.discard,...S.rows.flatMap(r=>r.cards),...S.q.flatMap(t=>t.held),...(S.choice?[S.choice.card]:[])];
 const ids=new Set(all.map(c=>c.id));if(all.length!==94||ids.size!==94)throw new Error('card count '+all.length+' '+ids.size)}
for(let g=0;g<400;g++){const n=2+g%3;aNew({n,names:['A','B','C','D'].slice(0,n),humans:Array(n).fill(false),target:200});let guard=0;
 while(S.phase!=='over'){if(++guard>20000)throw new Error('stuck');check();
  if(S.phase==='dealEnd'){stats.rounds++;S.rows.forEach(r=>{if(r.st==='bust')stats.busts++;if(r.st==='seven')stats.sevens++});aNext();continue}
  const m=aBest(S.turn);if(m.type==='target')stats.targets++;
  const L=aLegal(S.turn);if(!L.some(x=>JSON.stringify(x)===JSON.stringify(m)))throw new Error('illegal '+JSON.stringify(m));
  aApply(S.turn,m)}
 stats.rounds++;stats.games++;stats.maxRounds=Math.max(stats.maxRounds,S.dealNo);stats.wins[S.result.winner]++;}
console.log(JSON.stringify(stats),'avg rounds',(stats.rounds/stats.games).toFixed(1));`,ctx);
