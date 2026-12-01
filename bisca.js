// Bisca (Portuguese), 40-card pack. Shares S, units(), unitOf(), seatName(), shuffle(), addLog() with logic.js.
// Ranking high to low: A 7 K J Q 6 5 4 3 2. Points: A 11, 7 10, K 4, J 3, Q 2 (120 in the pack).
// Trump: the card turned up under the stock; it is the last card drawn.
// House-rule switches: hs (cards in hand: 3, 7 or 9), swap2 (2 of trumps swaps for the turned-up trump),
// follow (once the stock is gone you must follow suit if you can), matchTo (games to win the match).
const B_ORDER=[2,3,4,5,6,12,11,13,7,1];
const bStr=c=>B_ORDER.indexOf(c.r);
const bVal=c=>({1:11,7:10,13:4,11:3,12:2})[c.r]||0;
const bStock=()=>S.deck.length+(S.trumpTaken?0:1);
const bTotal=cards=>cards.reduce((a,c)=>a+bVal(c),0);

// o: {n, teams, names, humans, hs, swap2, follow, matchTo}
function bNew(o){
  S={game:'bisca',n:o.n,teams:o.n===4,names:o.names.slice(),humans:o.humans.slice(),
    hs:o.n===4?3:(o.hs||3),swap2:o.swap2!==false,follow:!!o.follow,matchTo:o.matchTo||4,
    games:{},dealer:Math.floor(Math.random()*o.n),dealNo:0,phase:'play',log:[],revealed:-1};
  units().forEach(u=>S.games[u]=0);
  bDeal();
}
function bDeal(){
  const deck=[];for(const s of 'SHDC')for(const r of B_ORDER)deck.push({r,s,id:s+r});
  shuffle(deck);
  S.dealer=(S.dealer+1)%S.n;S.dealNo++;
  S.hands=Array.from({length:S.n},()=>[]);S.piles={};S.tricks={};
  units().forEach(u=>{S.piles[u]=[];S.tricks[u]=0});
  for(let k=0;k<S.hs;k++)for(let i=1;i<=S.n;i++)S.hands[(S.dealer+i)%S.n].push(deck.pop());
  S.trump=deck.pop();S.trumpSuit=S.trump.s;S.trumpTaken=false;S.deck=deck;
  S.trick=[];S.lastTrick=null;S.phase='play';S.result=null;S.revealed=-1;S.log=[];
  S.turn=(S.dealer+1)%S.n;S.leader=S.turn;
  S.hands.forEach(bSort);
  addLog(`Hand ${S.dealNo}: ${seatName(S.dealer)} dealt. Trumps are ${SYM[S.trumpSuit]}. ${seatName(S.turn)} leads.`);
}
function bSort(h){
  const order='SHCD';
  h.sort((a,b)=>(a.s===S.trumpSuit)-(b.s===S.trumpSuit)||order.indexOf(a.s)-order.indexOf(b.s)||bStr(a)-bStr(b));
}
function bCanSwap(seat){
  if(!S.swap2||S.trumpTaken||S.phase!=='play'||S.turn!==seat||S.trump.r===2)return false;
  if(S.deck.length<1)return false;
  return S.hands[seat].some(c=>c.s===S.trumpSuit&&c.r===2);
}
function bPlayable(seat){
  const h=S.hands[seat];
  if(S.follow&&bStock()===0&&S.trick.length){
    const led=S.trick[0].card.s,same=h.filter(c=>c.s===led);
    if(same.length)return same;
  }
  return h.slice();
}
function bLegal(seat){
  const m=bPlayable(seat).map(c=>({type:'play',card:c}));
  if(bCanSwap(seat))m.push({type:'swap'});
  return m;
}
// Index into trick of the card currently winning
function bWinnerIdx(trick){
  let w=0;
  for(let i=1;i<trick.length;i++){
    const a=trick[w].card,b=trick[i].card;
    if(b.s===a.s){if(bStr(b)>bStr(a))w=i}
    else if(b.s===S.trumpSuit)w=i;
  }
  return w;
}
function bApply(seat,m){
  if(m.type==='swap'){
    const h=S.hands[seat],i=h.findIndex(c=>c.s===S.trumpSuit&&c.r===2);
    const old=S.trump;S.trump=h[i];h[i]=old;bSort(h);
    addLog(`${seatName(seat)} swapped the 2 for the ${lbl(old)}.`);
    return;
  }
  const h=S.hands[seat],i=h.findIndex(c=>c.id===m.card.id);
  const card=h.splice(i,1)[0];
  if(!S.trick.length)S.lastTrick=null;
  S.trick.push({seat,card});
  if(S.trick.length<S.n){S.turn=(seat+1)%S.n;return}
  // Trick complete
  const wi=bWinnerIdx(S.trick),win=S.trick[wi].seat,u=unitOf(win),p=bTotal(S.trick.map(t=>t.card));
  const wc=S.trick[wi].card;
  if(wc.r===1&&wc.s===S.trumpSuit&&S.trick.some(t=>t.card.r===7&&t.card.s===S.trumpSuit))momAdd(win,'tiny');
  S.piles[u].push(...S.trick.map(t=>t.card));S.tricks[u]++;
  S.lastTrick={cards:S.trick,winner:win,pts:p};S.trick=[];
  addLog(`${seatName(win)} took the trick${p?` (${p})`:''}.`);
  for(let k=0;k<S.n&&bStock()>0;k++){
    const s=(win+k)%S.n;
    if(S.deck.length)S.hands[s].push(S.deck.pop());else{S.hands[s].push(S.trump);S.trumpTaken=true}
  }
  S.hands.forEach(bSort);
  S.turn=win;S.leader=win;
  if(S.hands.every(x=>!x.length))bEnd();
}
function bEnd(){
  const U=units(),pts=U.map(u=>bTotal(S.piles[u]));
  // Two sides (2 players or 2 teams): 61+ wins 1 game, 91+ wins 2, every trick wins 4. 60-60 is a draw.
  const awards=U.map((u,i)=>{
    const p=pts[i];if(p<61)return 0;
    if(U.every(o=>o===u||S.tricks[o]===0))return 4;
    return p>=91?2:1;
  });
  U.forEach((u,i)=>S.games[u]+=awards[i]);
  const lead=U.filter(u=>S.games[u]>=S.matchTo).sort((a,b)=>S.games[b]-S.games[a]);
  U.forEach((u,i)=>{if(awards[i]===4)momUnit(u,'limpa');else if(pts[i]>=100)momUnit(u,'rout')});
  momTrack();if(lead.length)momFinish(lead[0]);
  S.result={pts,awards,winner:lead.length?lead[0]:-1,hand:U[pts.indexOf(Math.max(...pts))]};
  if(pts[0]===pts[1])S.result.hand=-1;
  S.phase=lead.length?'over':'dealEnd';
  addLog(S.result.hand<0?'60 all. Nobody scores.':`${unitName(S.result.hand)} won the hand with ${Math.max(...pts)}.`);
}
const bNext=()=>bDeal();

/* ---------- bot ---------- */
function bCost(c){return bVal(c)+(c.s===S.trumpSuit?5+bStr(c)*.6:0)+bStr(c)*.08}
function bBest(seat){
  if(bCanSwap(seat))return {type:'swap'};
  const cards=bPlayable(seat);
  const cheapest=a=>a.reduce((x,y)=>bCost(y)<bCost(x)?y:x);
  const play=c=>({type:'play',card:c});
  if(!S.trick.length){
    // Lead something cheap; keep trumps and points back while the stock lasts
    const plain=cards.filter(c=>c.s!==S.trumpSuit&&bVal(c)===0);
    return play(cheapest(plain.length?plain:cards));
  }
  const wi=bWinnerIdx(S.trick),winSeat=S.trick[wi].seat,winCard=S.trick[wi].card;
  const last=S.trick.length===S.n-1;
  const onPot=bTotal(S.trick.map(t=>t.card));
  const beats=c=>{const t=[...S.trick,{seat,card:c}];return bWinnerIdx(t)===t.length-1};
  if(S.teams&&unitOf(winSeat)===unitOf(seat)){
    // Partner is winning: load points on if it's safe, otherwise throw something cheap
    const safe=last||(winCard.s===S.trumpSuit&&bStr(winCard)>=7)||(bStr(winCard)>=8&&winCard.s===S.trick[0].card.s&&S.trick.length>1);
    const plain=cards.filter(c=>c.s!==S.trumpSuit);
    if(safe&&plain.length)return play(plain.reduce((x,y)=>bVal(y)>bVal(x)?y:x));
    return play(cheapest(cards));
  }
  const wins=cards.filter(beats);
  if(wins.length){
    const w=cheapest(wins);
    const isTrump=w.s===S.trumpSuit;
    const take=onPot>=10||(!isTrump&&(onPot>0||bVal(w)>0||last))||(isTrump&&onPot>=2&&bVal(w)===0)||(isTrump&&onPot>=4&&bVal(w)<=4);
    if(take&&(last||!S.teams||onPot+bVal(w)>=4||!isTrump))return play(w);
  }
  return play(cheapest(cards));
}

/* ---------- bot levels: 0 easy, 1 normal, 2 hard ---------- */
// Once the stock is gone every card is known, so the hard bot plays the end perfectly.
function bSolve(seat){
  const me=unitOf(seat),memo=new Map();
  const H=S.hands.map(h=>h.slice()),trick=S.trick.slice();
  const playable=(h,tr)=>{if(S.follow&&tr.length){const s=h.filter(c=>c.s===tr[0].card.s);if(s.length)return s}return h};
  function go(turn,tr){
    if(H.every(h=>!h.length)&&!tr.length)return 0;
    const key=turn+'|'+tr.map(t=>t.card.id).join()+'|'+H.map(h=>h.map(c=>c.id).sort().join()).join('/');
    if(memo.has(key))return memo.get(key);
    const mine=unitOf(turn)===me;let best=mine?-1e9:1e9;
    for(const c of playable(H[turn],tr)){
      const i=H[turn].indexOf(c);H[turn].splice(i,1);
      const t2=[...tr,{seat:turn,card:c}];let v;
      if(t2.length<S.n)v=go((turn+1)%S.n,t2);
      else{const w=t2[bWinnerIdx(t2)].seat,p=bTotal(t2.map(x=>x.card));v=(unitOf(w)===me?p:-p)+go(w,[])}
      H[turn].splice(i,0,c);
      if(mine?v>best:v<best)best=v;
    }
    memo.set(key,best);return best;
  }
  let bm=null,bv=-1e9;
  for(const c of playable(H[seat],trick)){
    const i=H[seat].indexOf(c);H[seat].splice(i,1);
    const t2=[...trick,{seat,card:c}];let v;
    if(t2.length<S.n)v=go((seat+1)%S.n,t2);
    else{const w=t2[bWinnerIdx(t2)].seat,p=bTotal(t2.map(x=>x.card));v=(unitOf(w)===me?p:-p)+go(w,[])}
    H[seat].splice(i,0,c);
    if(v>bv){bv=v;bm=c}
  }
  return {type:'play',card:bm};
}
function bBot(seat,lvl){
  if(lvl===0){if(bCanSwap(seat))return {type:'swap'};const c=bPlayable(seat);if(Math.random()<.5)return {type:'play',card:c[Math.floor(Math.random()*c.length)]};return bBest(seat)}
  if(lvl===2&&bStock()===0&&S.hands.reduce((a,h)=>a+h.length,0)<=(S.n===4?12:10))return bSolve(seat);
  return bBest(seat);
}
