// Arrisca: a push-your-luck game. Shares S, units(), unitOf(), seatName(), shuffle(), addLog() with logic.js.
// Deck of 94: number cards 0 to 12 (one 0, one 1, two 2s ... twelve 12s), +2 +4 +6 +8 +10 and x2,
// and three each of Freeze, Flip Three and Second Chance.
// On your turn flip a card or stay. A repeated number busts you for the round. Seven different numbers
// scores 15 extra and ends the round for everyone. First to the target (200) wins.
// Everything resolves in the engine until someone has to decide: S.turn is always the seat that decides next,
// either hit/stay (S.need==='go') or who gets an action card (S.need==='target', details in S.choice).
const A_ACT={fz:'Freeze',f3:'Flip Three',sc:'Second Chance'};
function aDeckNew(){
  const d=[{k:'n',v:0,id:'n0'}];
  for(let v=1;v<=12;v++)for(let i=0;i<v;i++)d.push({k:'n',v,id:`n${v}_${i}`});
  [2,4,6,8,10].forEach(v=>d.push({k:'m',v,id:'m'+v}));d.push({k:'x',v:2,id:'x2'});
  for(let i=0;i<3;i++)['fz','f3','sc'].forEach(a=>d.push({k:'a',a,id:a+i}));
  return shuffle(d);
}
const aLbl=c=>c.k==='n'?String(c.v):c.k==='m'?'+'+c.v:c.k==='x'?'x2':A_ACT[c.a];
const aNums=r=>r.cards.filter(c=>c.k==='n');
const aUniq=r=>new Set(aNums(r).map(c=>c.v)).size;
const aHasSC=r=>r.cards.some(c=>c.k==='a'&&c.a==='sc');
const aActive=()=>[...Array(S.n).keys()].filter(i=>S.rows[i].st==='in');
// Points a row is worth right now (a bust row is worth nothing). x2 doubles the numbers only.
function aParts(r){
  const n=aNums(r).reduce((a,c)=>a+c.v,0),x=r.cards.some(c=>c.k==='x');
  const m=r.cards.filter(c=>c.k==='m').reduce((a,c)=>a+c.v,0),seven=aUniq(r)>=7?15:0;
  return {n,x,m,seven,total:r.st==='bust'?0:n*(x?2:1)+m+seven};
}
const aPts=r=>aParts(r).total;

// o: {n, names, humans, target}
function aNew(o){
  S={game:'arrisca',n:o.n,teams:false,names:o.names.slice(),humans:o.humans.slice(),target:o.target||200,
    scores:{},dealer:Math.floor(Math.random()*o.n),dealNo:0,phase:'play',log:[],revealed:-1,deck:aDeckNew(),discard:[]};
  units().forEach(u=>S.scores[u]=0);
  aDeal();
}
function aDeal(){
  if(S.rows)S.rows.forEach(r=>S.discard.push(...r.cards));
  S.dealer=(S.dealer+1)%S.n;S.dealNo++;
  S.rows=Array.from({length:S.n},()=>({cards:[],st:'in',dup:null}));
  S.hands=Array.from({length:S.n},()=>[]);
  S.phase='play';S.result=null;S.choice=null;S.need=null;S.log=[];S.q=[];S.dealing=true;S.cur=S.dealer;S.turn=S.dealer;S.steps=0;
  for(let k=1;k<=S.n;k++)S.q.push({to:(S.dealer+k)%S.n,left:1,kind:'deal',held:[]});
  addLog(`Round ${S.dealNo}: ${seatName(S.dealer)} deals.`);
  aRun();
}
function aDraw(){
  if(!S.deck.length){if(!S.discard.length)return null;S.deck=shuffle(S.discard);S.discard=[];addLog('Out of cards. The discards are shuffled back in.')}
  return S.deck.pop();
}
// Work through the queue of cards to flip until somebody has to decide something.
function aRun(){
  while(S.phase==='play'&&!S.choice){
    const t=S.q[0];
    if(t){
      const r=S.rows[t.to];
      if(t.left>0&&r.st==='in'){t.left--;const c=aDraw();if(!c){t.left=0;continue}S.steps++;aFlip(t.to,c,t);continue}
      if(t.held.length&&r.st==='in'){aAction(t.to,t.held.shift());continue}
      if(t.held.length){S.discard.push(...t.held);t.held=[]}
      S.q.shift();continue;
    }
    if(S.dealing)S.dealing=false;
    if(S.rows.some(r=>r.st==='seven')||!aActive().length){aEnd();return}
    let s=S.cur;do{s=(s+1)%S.n}while(S.rows[s].st!=='in');
    S.turn=s;S.need='go';return;
  }
}
function aFlip(s,c,t){
  const r=S.rows[s],nm=seatName(s);
  if(c.k==='a'){
    // Freeze or Flip Three turning up during a Flip Three waits until the three are done
    if(t.kind==='f3'&&t.left>0&&c.a!=='sc'){t.held.push(c);addLog(`${nm} turns up ${A_ACT[c.a]}. It waits until the three are done.`);return}
    aAction(s,c);return;
  }
  if(c.k==='n'){
    if(aNums(r).some(x=>x.v===c.v)){
      if(aHasSC(r)){
        const i=r.cards.findIndex(x=>x.k==='a'&&x.a==='sc');
        S.discard.push(r.cards.splice(i,1)[0],c);addLog(`${nm} flipped a second ${c.v}. Saved by the Second Chance!`);S.boom=1;momAdd(s,'saved');return;
      }
      const was=aPts(r);
      r.cards.push(c);r.st='bust';S.boom=1;r.dup=c.id;if(was>=35)momAdd(s,'flames');addLog(`${nm} flipped a second ${c.v}. Bust!`);return;
    }
    r.cards.push(c);
    if(aUniq(r)>=7){r.st='seven';momAdd(s,'lucky7');S.q.forEach(x=>S.discard.push(...x.held));S.q=[];addLog(`${nm} has seven different numbers! +15 and the round ends.`)}
    return;
  }
  r.cards.push(c);
}
function aAction(s,c){
  const nm=seatName(s),act=aActive();
  if(c.a==='sc'){
    if(!aHasSC(S.rows[s])){S.rows[s].cards.push(c);addLog(`${nm} gets a Second Chance.`);return}
    const opts=act.filter(i=>i!==s&&!aHasSC(S.rows[i]));
    if(!opts.length){S.discard.push(c);addLog(`${nm} already has a Second Chance and nobody can take another.`);return}
    aAsk(s,c,opts);return;
  }
  aAsk(s,c,act.includes(s)?act:[s,...act]);
}
function aAsk(s,c,opts){
  if(opts.length===1){aTarget(s,c,opts[0]);return}
  S.choice={seat:s,card:c,opts};S.turn=s;S.need='target';
}
function aTarget(s,c,to){
  const nm=seatName(s),who=to===s?(c.a==='sc'?'keeps it':'on themselves'):seatName(to),r=S.rows[to];
  r.cards.push(c);
  if(c.a==='sc')addLog(`${nm} gives the Second Chance to ${who}.`);
  else if(c.a==='fz'){
    if(r.st==='in')r.st='frozen';S.boom=1;
    addLog(to===s?`${nm} freezes and banks ${aPts(r)}.`:`${nm} freezes ${who} on ${aPts(r)}.`);
  }else{S.q.unshift({to,left:3,kind:'f3',held:[]});S.boom=1;addLog(to===s?`${nm} has to flip three.`:`${nm} makes ${who} flip three.`)}
}
function aLegal(seat){
  if(S.phase!=='play'||S.turn!==seat)return [];
  if(S.need==='target')return S.choice.opts.map(to=>({type:'target',to}));
  return [{type:'hit'},{type:'stay'}];
}
function aApply(s,m){
  S.steps=0;S.boom=0;
  if(m.type==='target'){const c=S.choice.card;S.choice=null;S.need=null;aTarget(s,c,m.to);aRun();return}
  S.cur=s;S.need=null;
  if(m.type==='stay'){S.rows[s].st='stay';addLog(`${seatName(s)} stays on ${aPts(S.rows[s])}.`)}
  else S.q.push({to:s,left:1,kind:'hit',held:[]});
  aRun();
}
function aEnd(){
  const U=units(),pts=U.map(u=>aPts(S.rows[u]));
  U.forEach((u,i)=>S.scores[u]+=pts[i]);
  const top=Math.max(...U.map(u=>S.scores[u])),lead=U.filter(u=>S.scores[u]===top);
  const over=top>=S.target&&lead.length===1;
  U.forEach((u,i)=>{if(S.rows[u].st==='stay'&&pts[i]>=50)momAdd(u,'nerves')});
  momTrack();if(over)momFinish(lead[0]);
  S.result={pts,winner:over?lead[0]:-1};S.phase=over?'over':'dealEnd';S.need=null;S.choice=null;
  const best=Math.max(...pts);
  addLog(best>0?`${U.filter((u,i)=>pts[i]===best).map(seatName).join(' and ')} scored best this round with ${best}.`:'Nobody scored this round.');
}
const aNext=()=>aDeal();

/* ---------- bot ---------- */
// Chance the next card busts this seat. A Second Chance doesn't count: it saves you once.
function aRisk(s){
  const r=S.rows[s],have=new Set(aNums(r).map(c=>c.v)),pool=S.deck.length?S.deck:S.discard;
  if(!pool.length)return 0;
  return pool.filter(c=>c.k==='n'&&have.has(c.v)).length/pool.length;
}
function aGain(s){
  const r=S.rows[s],have=new Set(aNums(r).map(c=>c.v)),pool=S.deck.length?S.deck:S.discard,x=r.cards.some(c=>c.k==='x');
  const safe=pool.filter(c=>!(c.k==='n'&&have.has(c.v)));if(!safe.length)return 0;
  let g=0;safe.forEach(c=>{g+=c.k==='n'?c.v*(x?2:1):c.k==='m'?c.v:c.k==='x'?aParts(r).n:3});
  g/=safe.length;
  if(aUniq(r)===6)g+=15*safe.filter(c=>c.k==='n').length/safe.length;
  return g;
}
function aBest(s,k=1){
  if(S.need==='target'&&S.choice&&S.choice.seat===s)return {type:'target',to:aPick(s)};
  const r=S.rows[s],pts=aPts(r);
  if(aHasSC(r))return {type:'hit'};
  const others=units().filter(u=>u!==s),theirs=Math.max(...others.map(u=>S.scores[u]));
  if(S.scores[s]+pts>=S.target&&S.scores[s]+pts>theirs)return {type:'stay'};
  const p=aRisk(s);
  const nerve=theirs-S.scores[s]>60?1.35:theirs>=S.target-30?1.5:1;
  return (1-p)*aGain(s)*nerve*k>p*pts?{type:'hit'}:{type:'stay'};
}
function aPick(s){
  const {card:c,opts}=S.choice,o=opts.filter(i=>i!==s),U=i=>S.scores[i];
  if(!o.length)return opts[0];
  const max=(a,f)=>a.reduce((x,y)=>f(y)>f(x)?y:x);
  if(c.a==='sc')return max(o,i=>-U(i));
  if(c.a==='fz'){
    const me=S.rows[s];
    if(opts.includes(s)&&aPts(me)>=18&&aRisk(s)>.2)return s;
    return max(o,i=>U(i)-2*aPts(S.rows[i]));
  }
  return max(o,i=>aRisk(i)*(aPts(S.rows[i])+8)+U(i)*.03-(aHasSC(S.rows[i])?6:0));
}

/* ---------- bot levels: 0 easy, 1 normal, 2 hard ---------- */
function aBot(s,lvl,k){
  if(lvl===0){
    if(S.need==='target'&&S.choice&&S.choice.seat===s){const o=S.choice.opts.filter(i=>i!==s);return {type:'target',to:(o.length?o:S.choice.opts)[Math.floor(Math.random()*(o.length||S.choice.opts.length))]}}
    if(aHasSC(S.rows[s]))return {type:'hit'};
    return aPts(S.rows[s])<12+Math.random()*12?{type:'hit'}:{type:'stay'};
  }
  return aBest(s,lvl===2?(k||1):1);
}
