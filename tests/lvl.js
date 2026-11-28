const fs=require('fs'),vm=require('vm');const R='/home/claude/casino/';
const ctx={console,Math,Date,JSON,Set,Map};vm.createContext(ctx);
vm.runInContext(fs.readFileSync(R+'logic.js','utf8').replace(/^let S\b/m,'var S').replace(/^let cfg\b/m,'var cfg')+'\n'+fs.readFileSync(R+'bisca.js','utf8')+'\n'+fs.readFileSync(R+'arrisca.js','utf8'),ctx);
const [game,n,la,lb,N]=process.argv.slice(2);
vm.runInContext(`
var w=[0,0],t0=Date.now(),G=${N||200},n=${n};
for(let g=0;g<G;g++){
 const lv=i=>(unitOf(i)%2===0)?${la}:${lb};
 const names=['A','B','C','D'].slice(0,n),humans=Array(n).fill(false);
 if('${game}'==='c')newGame({n,teams:n===4,sweeps:true,target:31,names,humans});
 else if('${game}'==='b')bNew({n,names,humans,hs:3,swap2:true,follow:false,matchTo:4});
 else aNew({n,names,humans,target:200});
 let guard=0;
 while(S.phase!=='over'){if(++guard>50000)throw 'stuck';
  if(S.phase==='dealEnd'){'${game}'==='c'?startDeal():'${game}'==='b'?bNext():aNext();continue}
  const s=S.turn;
  if('${game}'==='c')applyMove(s,casinoBot(s,lv(s)));else if('${game}'==='b')bApply(s,bBot(s,lv(s)));else aApply(s,aBot(s,lv(s)));
 }
 w[unitOf(S.result.winner)%2]++;
}
console.log('${game} n'+n,'L${la} vs L${lb}: wins',w,'=',(100*w[0]/G).toFixed(0)+'%',((Date.now()-t0)/G).toFixed(0)+'ms/game');`,ctx);
