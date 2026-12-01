const SYM={S:'♠',H:'♥',D:'♦',C:'♣'};
const rn=r=>({1:'A',11:'J',12:'Q',13:'K'})[r]||String(r);
const lbl=c=>rn(c.r)+SYM[c.s];
const isFace=c=>c.r>10;
const isRed=c=>c.s==='H'||c.s==='D';
const itemCards=it=>it.type==='card'?[it.card]:it.cards;

function defCfg(){return{v:4,on:{n:2,person:[true,true,true,true],res:{}},mode:'local',teams:true,sweeps:true,target:31,nick:'',seats:[
  {name:'You',human:true},{name:'Avó Rosa',human:false},{name:'Tio Zé',human:false},{name:'Tia Lurdes',human:false}]}}
let cfg=defCfg();
let S=null;

const units=()=>S.teams?[0,1]:[...Array(S.n).keys()];
const unitOf=seat=>S.teams?seat%2:seat;
const seatName=i=>S.names[i]||('Player '+(i+1));
const unitName=u=>S.teams?(seatName(u)+' & '+seatName(u+2)):seatName(u);
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function addLog(m){S.log.push(m);if(S.log.length>3)S.log.shift()}

// o: {n, teams, sweeps, target, names, humans}
function newGame(o){
  S={game:"casino",n:o.n,teams:o.n===4&&!!o.teams,sweepsOn:!!o.sweeps,target:o.target,names:o.names.slice(),humans:o.humans.slice(),
    scores:{},dealer:Math.floor(Math.random()*o.n),dealNo:0,phase:'play',log:[],revealed:-1,uid:1};
  units().forEach(u=>S.scores[u]=0);
  startDeal();
}
function startDeal(){
  const deck=[];for(const s of 'SHDC')for(let r=1;r<=13;r++)deck.push({r,s,id:s+r});
  shuffle(deck);
  S.deck=deck;S.hands=Array.from({length:S.n},()=>[]);S.table=[];S.piles={};S.sweeps={};
  units().forEach(u=>{S.piles[u]=[];S.sweeps[u]=0});
  S.dealer=(S.dealer+1)%S.n;S.dealNo++;
  S.lastCap=-1;S.phase='play';S.result=null;S.revealed=-1;
  S.log=[];
  dealHands(true);
  S.turn=(S.dealer+1)%S.n;
  addLog(`Deal ${S.dealNo}: ${seatName(S.dealer)} dealt. ${seatName(S.turn)} to play.`);
}
function dealHands(withTable){
  for(let k=0;k<4;k++)for(let i=1;i<=S.n;i++)S.hands[(S.dealer+i)%S.n].push(S.deck.pop());
  if(withTable)for(let k=0;k<4;k++){const c=S.deck.pop();S.table.push({type:'card',id:c.id,card:c})}
  S.hands.forEach(h=>h.sort((a,b)=>a.r-b.r||a.s.localeCompare(b.s)));
}
const roundsLeft=()=>S.deck.length/(4*S.n);

// Can these values be split into groups that each add up to target? Returns the number of groups, or 0.
function groupCount(vals,target){
  if(!vals.length)return 0;
  let tot=0;for(const v of vals){if(v>target)return 0;tot+=v}
  if(tot%target)return 0;
  const k=tot/target,a=[...vals].sort((x,y)=>y-x),b=new Array(k).fill(0);
  function bt(i){
    if(i===a.length)return true;
    const seen=new Set();
    for(let j=0;j<k;j++){
      if(seen.has(b[j]))continue;
      if(b[j]+a[i]<=target){seen.add(b[j]);b[j]+=a[i];if(bt(i+1))return true;b[j]-=a[i]}
    }
    return false;
  }
  return bt(0)?k:0;
}
function checkCapture(p,items){
  if(!items.length)return false;
  if(isFace(p))return items.every(it=>it.type==='card'&&it.card.r===p.r);
  const vals=[];
  for(const it of items){
    if(it.type==='build'){if(it.value!==p.r)return false;vals.push(it.value)}
    else{if(isFace(it.card))return false;vals.push(it.card.r)}
  }
  return groupCount(vals,p.r)>0;
}
// Partner play: you can add to your partner's build at its value without holding that card yourself. The build stays theirs.
const partnerOf=seat=>S&&S.teams?(seat+2)%4:-1;
function buildOptions(p,items,hand,seat){
  if(isFace(p)||!items.length)return[];
  if(items.some(it=>it.type==='card'&&isFace(it.card)))return[];
  const rest=hand.filter(c=>c.id!==p.id&&!isFace(c));
  const mine=new Set(rest.map(c=>c.r));
  const pt=seat==null?-1:partnerOf(seat);
  // Only what you can see: your partner owns a build of that value, so they must hold the card.
  const theirs=new Set(pt>=0?items.filter(it=>it.type==='build'&&it.owner===pt).map(it=>it.value):[]);
  const Vs=[...new Set([...mine,...theirs])].sort((a,b)=>a-b);
  const out=[];
  for(const V of Vs){
    let ok=true;const vals=[p.r];
    for(const it of items){
      if(it.type==='build'){
        if(it.multiple&&it.value!==V){ok=false;break}
        if(it.value>V){ok=false;break}
        vals.push(it.value);
      }else vals.push(it.card.r);
    }
    if(!ok)continue;
    const k=groupCount(vals,V);
    if(k>0)out.push(mine.has(V)?{V,multiple:k>1}:{V,multiple:k>1,owner:pt});
  }
  return out;
}
// You must always keep a card that captures each build you own, and you can't drop a card while you own a build.
function postOK(seat,m){
  const hand=S.hands[seat].filter(c=>c.id!==m.card.id);
  const used=new Set(m.items);
  if(m.type==='trail'&&S.table.some(it=>it.type==='build'&&it.owner===seat))return false;
  const owned=S.table.filter(it=>it.type==='build'&&it.owner===seat&&!used.has(it.id)).map(b=>b.value);
  if(m.type==='build'&&(m.owner==null||m.owner===seat))owned.push(m.V);
  return owned.every(v=>hand.some(c=>c.r===v));
}
function legalMoves(seat){
  const hand=S.hands[seat],T=S.table,n=Math.min(T.length,13),out=[];
  for(const p of hand){
    for(let mask=1;mask<(1<<n);mask++){
      const sel=[];for(let i=0;i<n;i++)if(mask&(1<<i))sel.push(T[i]);
      const ids=sel.map(x=>x.id);
      if(checkCapture(p,sel)){const m={type:'capture',card:p,items:ids};if(postOK(seat,m))out.push(m)}
      for(const o of buildOptions(p,sel,hand,seat)){const m={type:'build',card:p,items:ids,V:o.V,multiple:o.multiple};if(o.owner!=null)m.owner=o.owner;if(postOK(seat,m))out.push(m)}
    }
    const t={type:'trail',card:p,items:[]};if(postOK(seat,t))out.push(t);
  }
  return out;
}
function pts(c){let v=0;if(c.s==='S')v+=.5;if(c.r===1)v+=2;if(c.r===10&&c.s==='D')v+=4;if(c.r===2&&c.s==='S')v+=2.5;return v}
function scoreMove(seat,m){
  const items=m.items.map(id=>S.table.find(t=>t.id===id));
  const cards=[m.card,...items.flatMap(itemCards)];
  const P=cards.reduce((a,c)=>a+pts(c),0);
  if(m.type==='capture'){
    let s=10+cards.length+P*1.5;
    if(items.length===S.table.length)s+=S.sweepsOn?7:2;
    items.forEach(it=>{if(it.type==='build'&&unitOf(it.owner)!==unitOf(seat))s+=2});
    return s;
  }
  if(m.type==='build'){
    let s=5+cards.length*.6+P;
    items.forEach(it=>{if(it.type==='build'){if(unitOf(it.owner)!==unitOf(seat))s+=3;else if(it.owner!==seat&&m.owner==null)s-=6}});
    return s;
  }
  let s=-pts(m.card)*3;
  if(!isFace(m.card))s-=1+(S.table.length===0?1.5:0);
  return s;
}
const fairMoves=seat=>legalMoves(seat);
function bestMove(seat,noise=.6){
  let best=null,bs=-1e9;
  for(const m of fairMoves(seat)){const s=scoreMove(seat,m)+Math.random()*noise;if(s>bs){bs=s;best=m}}
  return best||{type:'trail',card:S.hands[seat][0],items:[]};
}
const descItem=it=>it.type==='card'?lbl(it.card):`a build of ${it.value}`;
function applyMove(seat,m){
  const hand=S.hands[seat];hand.splice(hand.findIndex(c=>c.id===m.card.id),1);
  const items=m.items.map(id=>S.table.find(t=>t.id===id));
  S.table=S.table.filter(t=>!m.items.includes(t.id));
  const who=seatName(seat);
  const lastPlay=S.deck.length===0&&S.hands.every(h=>h.length===0);
  if(m.type==='capture'){
    const cards=[m.card,...items.flatMap(itemCards)];
    S.piles[unitOf(seat)].push(...cards);S.lastCap=seat;
    let msg=`${who} took ${items.map(descItem).join(', ')} with ${lbl(m.card)}.`;
    if(S.table.length===0&&!lastPlay){S.sweeps[unitOf(seat)]++;msg+=' Clariza!';if(cards.length>=5)momAdd(seat,'sweep')}
    if(items.some(it=>it.type==='build'&&unitOf(it.owner)!==unitOf(seat)))momAdd(seat,'stolen');
    if(items.some(it=>it.type==='build'&&it.multiple))momAdd(seat,'double');
    addLog(msg);
  }else if(m.type==='build'){
    const cards=[...items.flatMap(itemCards),m.card];
    const mult=!!(m.multiple||items.some(it=>it.type==='build'&&it.multiple));
    const own=m.owner!=null&&m.owner===partnerOf(seat)?m.owner:seat;
    S.table.push({type:'build',id:'b'+(S.uid++),cards,value:m.V,owner:own,multiple:mult});
    addLog(`${who} built ${mult?'a multiple ':''}${m.V} with ${lbl(m.card)}${own!==seat?` for ${seatName(own)}`:''}.`);
  }else{
    S.table.push({type:'card',id:m.card.id,card:m.card});
    addLog(`${who} dropped ${lbl(m.card)}.`);
  }
  S.turn=(seat+1)%S.n;S.revealed=-1;
  if(S.hands.every(h=>h.length===0)){
    if(S.deck.length){dealHands(false);const r=roundsLeft();addLog(`Four more cards each. ${r?r+' more round'+(r>1?'s':'')+' after this.':'Last round.'}`)}
    else endDeal();
  }
}
function endDeal(){
  if(S.table.length){
    const seat=S.lastCap>=0?S.lastCap:S.dealer;
    const cards=S.table.flatMap(itemCards);
    if(cards.some(c=>c.id==='D10'))momAdd(seat,'menina');
    S.piles[unitOf(seat)].push(...cards);
    addLog(`${seatName(seat)} collects the last ${cards.length} card${cards.length>1?'s':''} on the table.`);
    S.table=[];
  }
  const U=units(),rows=[];
  const award=(arr,p)=>{const mx=Math.max(...arr),w=arr.filter(x=>x===mx).length;return arr.map(x=>x===mx&&w===1?p:0)};
  const cnt=U.map(u=>S.piles[u].length);
  const sp=U.map(u=>S.piles[u].filter(c=>c.s==='S').length);
  const cmx=Math.max(...cnt),tied=cnt.filter(x=>x===cmx).length>1;
  // Tie on cards: whoever has the most spades (among the tied) takes the 3 as well.
  const cpts=tied?(()=>{const sm=Math.max(...sp.filter((x,i)=>cnt[i]===cmx));const w=sp.filter((x,i)=>cnt[i]===cmx&&x===sm).length;return cnt.map((x,i)=>x===cmx&&sp[i]===sm&&w===1?3:0)})():award(cnt,3);
  rows.push({label:'Most cards',sub:tied?'3 pts, tie to spades':'3 pts',detail:cnt,pts:cpts});
  rows.push({label:'Most spades',sub:'1 pt',detail:sp,pts:award(sp,1)});
  const has=(u,id)=>S.piles[u].some(c=>c.id===id);
  rows.push({label:'Menina 10♦',sub:'2 pts',detail:U.map(u=>has(u,'D10')?'✓':''),pts:U.map(u=>has(u,'D10')?2:0)});
  rows.push({label:'2♠',sub:'1 pt',detail:U.map(u=>has(u,'S2')?'✓':''),pts:U.map(u=>has(u,'S2')?1:0)});
  const ac=U.map(u=>S.piles[u].filter(c=>c.r===1).length);
  rows.push({label:'Aces',sub:'1 pt each',detail:ac,pts:ac});
  if(S.sweepsOn){const sw=U.map(u=>S.sweeps[u]);rows.push({label:'Clarizas',sub:'1 pt each',detail:sw,pts:sw})}
  const totals=U.map((u,i)=>rows.reduce((a,r)=>a+r.pts[i],0));
  U.forEach((u,i)=>S.scores[u]+=totals[i]);
  const g=U.map(u=>S.scores[u]),mx=Math.max(...g);
  let winner=-1;
  if(mx>=S.target&&g.filter(x=>x===mx).length===1)winner=U[g.indexOf(mx)];
  U.forEach((u,i)=>{const base=rows.filter(r=>r.label!=='Clarizas').reduce((a,r)=>a+r.pts[i],0);if(base>=11&&S.sweeps[u]>=2)momUnit(u,'perfect');if(ac[i]===4)momUnit(u,'aces');if(sp[i]>=11)momUnit(u,'spades')});
  momTrack();if(winner>=0)momFinish(winner);
  S.result={rows,totals,winner};
  S.phase=winner>=0?'over':'dealEnd';
}

/* ---------- bot levels: 0 easy, 1 normal, 2 hard ---------- */
// What the next player could take off the table we leave, weighted by how likely they hold each rank.
function cExposure(seat,m){
  let T=S.table.filter(t=>!m.items.includes(t.id));
  const used=m.items.map(id=>S.table.find(t=>t.id===id));
  if(m.type==='capture'){}
  else if(m.type==='build')T=[...T,{type:'build',id:'x',cards:[...used.flatMap(itemCards),m.card],value:m.V,owner:seat}];
  else T=[...T,{type:'card',id:m.card.id,card:m.card}];
  if(!T.length||T.length>10)return 0;
  const known=new Set([...S.hands[seat],...T.flatMap(itemCards),...Object.values(S.piles).flat()].map(c=>c.id));
  known.delete(m.card.id);if(m.type!=='capture')known.add(m.card.id);
  const cnt={};let U=0;
  for(const s of 'SHDC')for(let r=1;r<=13;r++)if(!known.has(s+r)){cnt[r]=(cnt[r]||0)+1;U++}
  if(!U)return 0;
  const nx=(seat+1)%S.n,h=Math.max(1,S.hands[nx].length-(nx===seat?1:0));
  const gains=[];
  for(const r in cnt){
    const p={r:+r,s:'X',id:'X'+r};let best=0;
    for(let mask=1;mask<(1<<T.length);mask++){
      const sel=[];for(let i=0;i<T.length;i++)if(mask&(1<<i))sel.push(T[i]);
      if(!checkCapture(p,sel))continue;
      const cards=sel.flatMap(itemCards);
      let g=10+cards.length+cards.reduce((a,c)=>a+pts(c),0)*1.5;
      if(sel.length===T.length)g+=S.sweepsOn?7:2;
      if(sel.some(it=>it.type==='build'&&it.owner===seat))g+=4;
      best=Math.max(best,g);
    }
    if(best>0)gains.push([best,1-Math.pow(1-cnt[r]/U,h)]);
  }
  gains.sort((a,b)=>b[0]-a[0]);
  let e=0,miss=1;for(const [g,p] of gains){e+=g*p*miss;miss*=1-p}
  return e;
}
function casinoBot(seat,lvl){
  if(lvl===0){const L=fairMoves(seat);if(L.length&&Math.random()<.45)return L[Math.floor(Math.random()*L.length)];return bestMove(seat,5)}
  if(lvl!==2)return bestMove(seat);
  let best=null,bs=-1e9;
  for(const m of fairMoves(seat)){const s=scoreMove(seat,m)-.8*cExposure(seat,m);if(s>bs){bs=s;best=m}}
  return best||{type:'trail',card:S.hands[seat][0],items:[]};
}
