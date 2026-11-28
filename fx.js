// Card movement animations. Every face-up card carries data-cid. Before each render we note where every card,
// seat and the deck sit on screen; after the render we slide each card from where it was (or from where it came:
// the deck, or the player who played it) to where it is now. Cards that vanished fly off to whoever took them.
const FX={busy:0};
const fxReduce=()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){return false}};
const center=r=>({x:r.left+r.width/2,y:r.top+r.height/2});

function fxSnap(){
  if(screen!=='game'||!S||fxReduce())return null;
  const cards=new Map();
  document.querySelectorAll('#app [data-cid]').forEach(el=>{cards.set(el.dataset.cid,{r:el.getBoundingClientRect(),el})});
  const seats={};document.querySelectorAll('#app [data-seat]').forEach(el=>{seats[el.dataset.seat]=el.getBoundingClientRect()});
  const dk=document.querySelector('#app .deck .stack, #app .deck .bpile');
  const L=FX.last||{};
  const fresh=!document.querySelector('#app .tabletop')||!FX.last;
  return Object.assign({counts:[],turn:-1,gid:null,dealNo:-1,lastWinner:null,pendingSeat:null,v:-1},L,{cards,seats,deck:dk?dk.getBoundingClientRect():null,fresh});
}
function fxRemember(){
  FX.last=(screen==='game'&&S)?{counts:S.hands.map(h=>h.length),turn:S.turn,gid:S.gid,dealNo:S.dealNo,
    lastWinner:S.lastTrick?S.lastTrick.winner:null,pendingSeat:S.pending?S.pending.seat:null,v:viewerSeat()}:null;
}

function fxLayer(){let l=document.getElementById('fx');if(!l){l=document.createElement('div');l.id='fx';document.body.appendChild(l)}return l}
function fxGhost(html,from,to,{w,delay=0,dur=480,fade=true,scaleTo}){
  const g=document.createElement('div');g.className='fxg';g.innerHTML=html;
  const c=g.firstElementChild;if(c&&w)c.style.setProperty('--w',w+'px');
  g.style.left=(from.x)+'px';g.style.top=(from.y)+'px';
  fxLayer().appendChild(g);
  const s=scaleTo??.45;
  const a=g.animate([
    {transform:'translate(-50%,-50%) scale(1)',opacity:1},
    {transform:`translate(calc(-50% + ${to.x-from.x}px), calc(-50% + ${to.y-from.y}px)) scale(${s}) rotate(${(Math.random()*30-15).toFixed(0)}deg)`,opacity:fade?0:1}
  ],{duration:dur,delay,easing:'cubic-bezier(.45,.05,.3,1)',fill:'both'});
  a.onfinish=()=>g.remove();a.oncancel=()=>g.remove();
}

function fxPlay(prev){
  if(!prev||screen!=='game'||!S||fxReduce())return;
  const newDeal=prev.fresh||prev.gid!==S.gid||prev.dealNo!==S.dealNo;
  const sameViewer=prev.v===viewerSeat();
  const deckEl=document.querySelector('#app .deck .stack, #app .deck .bpile');
  const deckR=deckEl?deckEl.getBoundingClientRect():prev.deck;
  const seatR=i=>{const el=document.querySelector(`#app [data-seat="${i}"]`);return el?el.getBoundingClientRect():prev.seats[i]};
  let stagger=0;
  const seen=new Set();
  document.querySelectorAll('#app [data-cid]').forEach(el=>{
    const id=el.dataset.cid;seen.add(id);
    const now=el.getBoundingClientRect(),nc=center(now);
    const old=newDeal?null:prev.cards.get(id);
    let from=null,scale=1,delay=0,dur=420;
    if(old){
      const oc=center(old.r);
      if(Math.abs(oc.x-nc.x)<2&&Math.abs(oc.y-nc.y)<2)return;
      from=oc;scale=old.r.width/now.width;dur=360;
    }else{
      const inHand=!!el.closest('.hand');
      if(inHand&&!sameViewer&&!newDeal)return;
      const by=el.closest('[data-by]');
      if(newDeal||inHand){
        if(!deckR)return;
        from=center(deckR);scale=deckR.width/now.width;delay=stagger*70;stagger++;dur=460;
      }else{
        const seat=by?+by.dataset.by:(prev.pendingSeat??prev.turn);
        const r=seatR(seat);if(!r)return;
        from=center(r);scale=.55;dur=440;
      }
    }
    el.animate([
      {transform:`translate(${from.x-nc.x}px, ${from.y-nc.y}px) scale(${scale})`},
      {transform:'none'}
    ],{duration:dur,delay,easing:'cubic-bezier(.2,.75,.25,1)',fill:'backwards'});
  });
  // Cards that left the screen: fly them to whoever took them
  if(!newDeal){
    const dest=isB()?(prev.lastWinner??prev.turn):(S.phase!=='play'&&S.lastCap>=0?S.lastCap:prev.turn);
    const dr=seatR(dest);
    let k=0;
    prev.cards.forEach((o,id)=>{
      if(seen.has(id)||!dr||!o.el)return;
      fxGhost(o.el.outerHTML,center(o.r),center(dr),{w:o.r.width,delay:k*40,dur:520});k++;
    });
  }
  // Cards dealt or drawn to other players: backs fly from the deck to their seat
  if(deckR){
    const v=viewerSeat();
    S.hands.forEach((h,i)=>{
      if(i===v||(!sameViewer&&!newDeal))return;
      const before=newDeal?0:(prev.counts[i]||0),add=h.length-before;
      const r=seatR(i);if(add<=0||!r)return;
      for(let k=0;k<add;k++)fxGhost(backHTML(),center(deckR),center(r),{w:deckR.width,delay:(stagger++)*70,dur:440,scaleTo:.35});
    });
  }
}
