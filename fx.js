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
  const dk=document.querySelector('#app .deck .stack, #app .deck .bpile, #app .apile .stack');
  const L=FX.last||{};
  const fresh=!document.querySelector('#app .tabletop')||!FX.last;
  return Object.assign({counts:[],turn:-1,gid:null,dealNo:-1,lastWinner:null,pendingSeat:null,v:-1},L,{cards,seats,deck:dk?dk.getBoundingClientRect():null,fresh});
}
function fxRemember(){
  FX.last=(screen==='game'&&S)?{counts:S.hands.map(h=>h.length),turn:S.turn,gid:S.gid,dealNo:S.dealNo,
    lastWinner:S.lastTrick?S.lastTrick.winner:null,pendingSeat:S.pending?S.pending.seat:null,v:viewerSeat(),deckN:S.deck?S.deck.length:0,game:S.game||'casino',
    rows:isA()?S.rows.map(r=>({st:r.st,sc:aHasSC(r),f3:r.cards.filter(c=>c.a==='f3').length,fz:r.cards.filter(c=>c.a==='fz').length})):null}:null;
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
  const deckEl=document.querySelector('#app .deck .stack, #app .deck .bpile, #app .apile .stack');
  const deckR=deckEl?deckEl.getBoundingClientRect():prev.deck;
  const seatR=i=>{const el=document.querySelector(`#app [data-seat="${i}"]`);return el?el.getBoundingClientRect():prev.seats[i]};
  let stagger=0;
  const seen=new Set(),laneAt={};
  // A flip or two plays out one card at a time; a big catch-up (resuming a game) deals in quickly
  const slow=isA()&&!newDeal&&[...document.querySelectorAll('#app .alane [data-cid]')].filter(el=>!prev.cards.has(el.dataset.cid)).length<=4;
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
      if(newDeal||inHand||el.closest('.alane')||el.closest('.apend')){
        if(!deckR)return;
        from=center(deckR);scale=deckR.width/now.width;delay=stagger*(slow?300:70);stagger++;dur=isA()?520:460;
      }else{
        const seat=by?+by.dataset.by:(prev.pendingSeat??prev.turn);
        const r=seatR(seat);if(!r)return;
        from=center(r);scale=.55;dur=440;
      }
    }
    const ln=el.closest('.alane');
    if(ln&&isA()&&el.classList.contains('aact')&&from&&(!old||!old.el.closest('.alane'))){fxSlam(el,ln,from,nc,scale,delay);laneAt[ln.dataset.seat]=Math.max(laneAt[ln.dataset.seat]||0,delay+820);return}
    if(ln)laneAt[ln.dataset.seat]=Math.max(laneAt[ln.dataset.seat]||0,delay+dur*.75);
    el.animate([
      {transform:`translate(${from.x-nc.x}px, ${from.y-nc.y}px) scale(${scale})`},
      {transform:'none'}
    ],{duration:dur,delay,easing:'cubic-bezier(.2,.75,.25,1)',fill:'backwards'});
  });
  if(isA()&&!newDeal)fxEvents(prev,laneAt);
  if(!isA()&&!isB()&&!newDeal&&prev.game==='casino'&&prev.deckN>0&&!S.deck.length&&S.phase==='play'){
    const tt=document.querySelector('#app .tabletop');if(tt)fxStamp(tt,'last','Last hand!',stagger*70+300);
  }
  // Cards that left the screen: fly them to whoever took them
  if(!newDeal){
    const dest=isB()?(prev.lastWinner??prev.turn):(S.phase!=='play'&&S.lastCap>=0?S.lastCap:prev.turn);
    const dr=isA()?deckR:seatR(dest);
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

// Arrisca action card played on someone: it lifts, swings over their row and slams down. The row shakes, dust puffs, phone thuds.
function fxSlam(el,lane,from,nc,scale,delay){
  const dx=from.x-nc.x,dy=from.y-nc.y,tilt=dx>0?-10:10;
  el.style.position='relative';el.style.zIndex='60';
  const a=el.animate([
    {transform:`translate(${dx}px,${dy}px) scale(${scale})`,easing:'cubic-bezier(.25,.8,.35,1)'},
    {transform:`translate(${dx*.25}px,${dy*.25-46}px) scale(2.1) rotate(${tilt}deg)`,offset:.55,easing:'cubic-bezier(.7,0,1,.6)'},
    {transform:'scale(.9) rotate(1deg)',offset:.82,easing:'ease-out'},
    {transform:'scale(1.06)',offset:.91},
    {transform:'none'}],{duration:900,delay,fill:'backwards'});
  const done=()=>{el.style.position='';el.style.zIndex=''};a.onfinish=done;a.oncancel=done;
  setTimeout(()=>{
    const x=document.querySelector(`#app .alane[data-seat="${lane.dataset.seat}"]`)||lane;
    x.animate([{transform:'none'},{transform:'translateY(5px) scale(.99)'},{transform:'translateY(-3px)'},{transform:'translateY(1px)'},{transform:'none'}],{duration:320,easing:'ease-out'});
    const R=el.getBoundingClientRect(),p=document.createElement('div');p.className='fxdust';
    p.style.cssText=`left:${R.left+R.width/2}px;top:${R.top+R.height*.8}px`;
    let bits='';for(let k=0;k<10;k++)bits+=`<i style="--a:${k*36+Math.random()*20}deg;--d:${(28+Math.random()*26).toFixed(0)}px"></i>`;
    p.innerHTML=bits;fxLayer().appendChild(p);setTimeout(()=>p.remove(),700);
    buzz(70);
  },delay+740);
}

// Arrisca moments, made for the kids: a big stamp over the player's row when they bust, get frozen,
// flip seven numbers, get saved by a Second Chance or have to flip three.
function fxEvents(prev,laneAt){
  if(!prev.rows||!S.rows)return;
  S.rows.forEach((r,i)=>{
    const was=prev.rows[i];if(!was)return;
    const el=document.querySelector(`#app .alane[data-seat="${i}"]`);if(!el)return;
    const d=laneAt[i]||0,sc=aHasSC(r),f3=r.cards.filter(c=>c.a==='f3').length;
    if(was.st!==r.st){
      if(r.st==='bust')fxStamp(el,'bust','Bust!',d);
      else if(r.st==='frozen')fxStamp(el,'frozen','Frozen!',d);
      else if(r.st==='seven')fxStamp(el,'seven','Seven! +15',d);
    }else if(was.sc&&!sc&&r.st==='in')fxStamp(el,'saved','Saved!',d);
    else if(f3>was.f3&&r.st==='in')fxStamp(el,'f3','Flip 3!',d);
  });
}
function fxStamp(lane,kind,text,delay){
  const R=lane.getBoundingClientRect(),w=document.createElement('div');
  w.className=`fxs fxs-${kind}`;w.style.cssText=`left:${R.left}px;top:${R.top}px;width:${R.width}px;height:${R.height}px;--d:${Math.round(delay)}ms`;
  let bits='';
  if(kind==='frozen')for(let k=0;k<12;k++)bits+=`<i style="left:${4+k*8}%;--k:${k}">❄</i>`;
  if(kind==='seven'||kind==='saved')for(let k=0;k<18;k++)bits+=`<i style="--a:${k*20}deg;--k:${k%6}"></i>`;
  if(kind==='bust')for(let k=0;k<8;k++)bits+=`<i style="--a:${k*45+20}deg"></i>`;
  w.innerHTML=`<div class="fxbits">${bits}</div><b>${text}</b>`;
  fxLayer().appendChild(w);
  setTimeout(()=>w.remove(),delay+2200);
  if(kind==='bust')setTimeout(()=>{const x=document.querySelector(`#app .alane[data-seat="${lane.dataset.seat}"]`);x&&x.animate([{transform:'none'},{transform:'translateX(-9px) rotate(-1deg)'},{transform:'translateX(8px) rotate(1deg)'},{transform:'translateX(-6px)'},{transform:'translateX(4px)'},{transform:'none'}],{duration:420})},delay);
  if(kind==='bust'||kind==='last')setTimeout(()=>buzz(kind==='bust'?120:[30,50,30]),delay);
}

// An emoji flies up from a player's seat, lands over the table and pops.
function fxReact(seat,e){
  const tt=document.querySelector('#app .tabletop');if(!tt)return;
  const se=document.querySelector(`#app [data-seat="${seat}"]`),T=tt.getBoundingClientRect();
  const R=se?se.getBoundingClientRect():{left:T.left+T.width/2-20,top:T.bottom-40,width:40,height:40};
  const from={x:R.left+R.width/2,y:R.top+R.height/2},to={x:T.left+T.width*(.35+Math.random()*.3),y:T.top+T.height*(.3+Math.random()*.25)};
  const g=document.createElement('div');g.className='fxe';g.textContent=e;g.style.left=from.x+'px';g.style.top=from.y+'px';
  fxLayer().appendChild(g);
  const dx=to.x-from.x,dy=to.y-from.y,tw=(Math.random()*40-20).toFixed(0);
  const a=g.animate(fxReduce()?[{transform:`translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px)) scale(2)`,opacity:1},{transform:`translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px)) scale(2)`,opacity:0}]:[
    {transform:'translate(-50%,-50%) scale(.5) rotate(0)',opacity:0},
    {transform:`translate(calc(-50% + ${dx*.5}px),calc(-50% + ${dy*.5-60}px)) scale(1.3) rotate(${tw}deg)`,opacity:1,offset:.35},
    {transform:`translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px)) scale(2.3) rotate(0)`,opacity:1,offset:.62},
    {transform:`translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px)) scale(2.1) rotate(${-tw/2}deg)`,opacity:1,offset:.85},
    {transform:`translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px)) scale(3) rotate(0)`,opacity:0}],{duration:1800,easing:'cubic-bezier(.3,.7,.3,1)',fill:'both'});
  a.onfinish=()=>g.remove();a.oncancel=()=>g.remove();
}
