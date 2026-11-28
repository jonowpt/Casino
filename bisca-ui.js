// Bisca screens. Uses helpers from ui.js (cardHTML, backHTML, seatHTML, relPos, viewerSeat, unitLabel, esc, DECOR...).
const SUITNAME={S:'spades',H:'hearts',D:'diamonds',C:'clubs'};

const BRULES=`
<h2>How Bisca works</h2>
<p>A 40-card pack: no 8s, 9s or 10s. Three cards each (or 7 or 9 in two-player games, if you choose). The next card is turned face up under the deck: its suit is <b>trumps</b> for the whole hand, and it's the last card anyone draws.</p>
<h3>Playing</h3>
<ul>
<li>Play one card each. Highest trump wins the trick; with no trumps, the highest card of the suit that was led wins.</li>
<li>You don't have to follow suit while there are cards left to draw.</li>
<li>The winner takes the trick, everyone draws a card (winner first) and the winner leads next.</li>
<li>Order, high to low: A, 7, K, J, Q, 6, 5, 4, 3, 2.</li>
</ul>
<h3>Points</h3>
<ul>
<li>Ace 11, Seven 10, King 4, Jack 3, Queen 2. 120 in the pack.</li>
<li>61 or more wins the hand: 1 game. 91 or more: 2 games. Every trick: 4 games. 60 all: nobody scores.</li>
<li>First to the agreed number of games wins the match.</li>
</ul>
<h3>House rules you can switch</h3>
<ul>
<li><b>Swap the 2:</b> holding the 2 of trumps, swap it for the turned-up trump card on your turn, while there are still cards to draw.</li>
<li><b>Follow suit at the end:</b> once the deck is gone, you must follow the suit led if you can.</li>
</ul>
<p>With four players, partners sit opposite and share their tricks.</p>
<h3>Controls</h3>
<p>Tap a card to pick it, then tap it again or press Play. Hint picks a card for you. Hold the score tab to see points so far.</p>`;

function bOpts(){return Object.assign({n:2,hs:3,swap2:true,follow:false,matchTo:4},cfg.bisca||{})}

function bSetupPanel(){
  const o=bOpts();
  return `<div class="panel"><h3>Bisca rules</h3>
    ${cfg.mode!=='online'?`<div class="seg"><button data-act="bn" data-v="2" aria-pressed="${o.n===2}">2 players</button><button data-act="bn" data-v="4" aria-pressed="${o.n===4}">4 players, 2 teams</button></div>`:''}
    ${(cfg.mode==='online'?cfg.on.n:o.n)===2?`<div class="seg"><button data-act="bhs" data-v="3" aria-pressed="${o.hs===3}">3 cards</button><button data-act="bhs" data-v="7" aria-pressed="${o.hs===7}">7 cards</button><button data-act="bhs" data-v="9" aria-pressed="${o.hs===9}">9 cards</button></div>`:''}
    <div class="seg"><button data-act="bswap2" data-v="1" aria-pressed="${o.swap2}">2 swaps the trump</button><button data-act="bswap2" data-v="0" aria-pressed="${!o.swap2}">No swapping</button></div>
    <div class="seg"><button data-act="bfollow" data-v="0" aria-pressed="${!o.follow}">Play anything</button><button data-act="bfollow" data-v="1" aria-pressed="${o.follow}">Follow suit at the end</button></div>
    <div class="seg"><button data-act="bmatch" data-v="4" aria-pressed="${o.matchTo===4}">First to 4 games</button><button data-act="bmatch" data-v="10" aria-pressed="${o.matchTo===10}">First to 10</button></div>
  </div>`;
}
function bLocalNew(){
  const o=bOpts(),n=o.n;
  const seats=n===2?[cfg.seats[0],cfg.seats[2]]:cfg.seats;
  bNew({n,teams:n===4,names:seats.map(s=>s.name),humans:seats.map(s=>s.human),hs:o.hs,swap2:o.swap2,follow:o.follow,matchTo:o.matchTo});
}

function bScoreTabHTML(){
  return `<button class="scoretab" data-peek aria-label="Score sheet. Hold to read it, or tap to pin it open">${units().map(u=>`<span class="u">${esc(unitLabel(u))} <b>${S.games[u]}</b></span>`).join('')}<small>games<br>hold</small></button>`;
}
function bSlipHTML(){
  const U=units(),v=viewerSeat(),myU=v>=0?unitOf(v):-1;
  const pts=U.map(u=>bTotal(S.piles[u]));
  const big=U.map(u=>S.piles[u].filter(c=>c.r===1||c.r===7).map(c=>lbl(c)).join(' ')||'–');
  return `<div class="slip" aria-label="Score sheet"><h2>Hand ${S.dealNo} · first to ${S.matchTo}</h2><table>
    <thead><tr><th></th>${U.map(u=>`<th><span class="${u===myU?'me':''}">${esc(unitLabel(u))}</span></th>`).join('')}</tr></thead><tbody>
    <tr class="tot"><td>Games</td>${U.map(u=>`<td>${S.games[u]}</td>`).join('')}</tr>
    <tr><td>Points</td>${U.map((u,i)=>`<td class="${pts[i]>60?'lead':''}">${pts[i]}</td>`).join('')}</tr>
    <tr><td>Tricks</td>${U.map(u=>`<td>${S.tricks[u]}</td>`).join('')}</tr>
    <tr><td>Aces &amp; 7s</td>${U.map((u,i)=>`<td>${big[i]}</td>`).join('')}</tr>
    </tbody></table>
    <div class="hint">Trumps: ${SYM[S.trumpSuit]} ${SUITNAME[S.trumpSuit]}${S.trumpTaken?'':` (${lbl(S.trump)} turned up)`}</div>
    ${S.log.length?`<div class="hint">${S.log.slice(-3).map(esc).join('<br>')}</div>`:''}
    ${online?`<div class="hint">Game ${esc(ON.data.code)}</div>`:''}</div>`;
}
function bScorecardHTML(){
  const R=S.result,U=units(),over=S.phase==='over';
  const title=over?(()=>{const l=unitLabel(R.winner);return (l==='Us'||l==='Me')?(S.teams?'We win!':'I win!'):unitName(R.winner)+(S.teams?' win!':' wins!')})():`Hand ${S.dealNo}`;
  return `<div class="overlay"><div class="scrapwrap"><div class="scrap">
    <div class="stain"></div>
    <h2>${esc(title)}</h2>
    <table><thead><tr><th></th>${U.map(u=>`<th>${esc(unitLabel(u))}</th>`).join('')}</tr></thead><tbody>
    <tr><td>Points</td>${R.pts.map(p=>`<td>${p}</td>`).join('')}</tr>
    <tr><td>Tricks</td>${U.map(u=>`<td>${S.tricks[u]}</td>`).join('')}</tr>
    <tr class="deal"><td>This hand</td>${R.awards.map(a=>`<td>${a?`+${a} game${a>1?'s':''}`:'–'}</td>`).join('')}</tr>
    <tr class="game"><td>Games</td>${U.map((u,i)=>{const now=S.games[u],prev=now-R.awards[i];const txt=R.awards[i]?`<s>${prev}</s>${now}`:`${now}`;return `<td>${u===R.winner?`<span class="circled">${txt}</span>`:txt}</td>`}).join('')}</tr>
    </tbody></table>
    <div class="note">${R.hand<0?'60 all, nobody scores.':over?'Good game.':`61 wins a game, 91 wins two. First to ${S.matchTo}.`}</div>
  </div>
  <div class="row">${over?`<button class="btn ghost" data-act="${online?'leave':'setup'}">${online?'Back':'Change setup'}</button><button class="btn primary big" data-act="rematch">Play again</button>`:`<button class="btn primary big" data-act="next" ${ON.busy?'disabled':''}>Deal again</button>`}</div>
  </div></div>`;
}
function bDeckHTML(){
  const st=bStock(),pos=relPos(S.dealer);
  const L=Math.min(10,Math.ceil(S.deck.length/3)),sh=[];
  for(let k=1;k<=L;k++)sh.push(`${-k*.45}px ${k*.9}px 0 0 var(--cardpaper)`,`${-k*.45}px ${k*.9}px 0 .6px rgba(0,0,0,.22)`);
  const trumpCard=S.trumpTaken?'':`<div class="btrump">${cardHTML(S.trump)}</div>`;
  const stack=S.deck.length?`<div class="stack" style="border-radius:5px;box-shadow:${sh.join(',')}">${backHTML()}</div>`:'';
  return `<div class="deck bdeck k-${pos}" title="${st} cards left to draw">${st?`<div class="bpile">${trumpCard}${stack}</div>`:''}<span class="lbl">${st?st+' left · ':''}trumps ${SYM[S.trumpSuit]}</span></div>`;
}
function bTrickHTML(){
  const v=viewerSeat();
  let cards=S.trick,done=null;
  if(S.pending&&S.pending.m.type==='play')cards=[...cards,{seat:S.pending.seat,card:S.pending.m.card,incoming:true}];
  if(!cards.length&&S.lastTrick){cards=S.lastTrick.cards;done=S.lastTrick}
  const slots=cards.map(t=>{const j=jit(t.card.id);const w=done&&t.seat===done.winner;
    return `<div class="tslot ts-${relPos(t.seat)} ${t.incoming?'incoming':''} ${done?'done':''} ${w?'won':''}" style="rotate:${j.r}deg">${cardHTML(t.card)}</div>`}).join('');
  const tag=done?`<span class="tag ttag ${unitOf(done.winner)===(v>=0?unitOf(v):-9)?'mine':''}">${esc(seatName(done.winner))} took it${done.pts?` · ${done.pts}`:''}</span>`:'';
  return `<div class="trick">${slots}${tag}</div>`;
}
function biscaHTML(){
  const v=viewerSeat(),pend=S.pending;
  const myTurn=v>=0&&S.turn===v&&S.phase==='play'&&!pend&&!ON.busy;
  let note='',say='',warn=false;
  if(S.phase==='play'){
    if(myTurn)note=`<div class="turnnote mine">${S.trick.length?'Your turn':'Your lead'}</div>`;
    else if(ON.busy)note=`<div class="turnnote">Sending…</div>`;
    else{
      const who=seatName(S.turn);
      note=`<div class="turnnote">${esc(who)}'s turn</div>`;
      if(online&&S.humans[S.turn]&&!ON.here.has(S.turn)&&S.turn!==v)say=`${who} doesn't have the game open right now.`;
    }
  }
  let acts='',handArea='';
  const H=online?[]:humanSeats();
  if(!online&&S.phase==='play'&&v<0&&H.length>1&&S.humans[S.turn]){
    handArea=`<div class="passbox"><div><b>${esc(seatName(S.turn))}'s turn.</b> Pass the phone over.</div><button class="btn primary big" data-act="reveal">Show ${esc(seatName(S.turn))}'s cards</button></div>`;
  }else if(v>=0){
    const hand=S.hands[v],ok=new Set(myTurn?bPlayable(v).map(c=>c.id):[]);
    const p=sel.card?hand.find(c=>c.id===sel.card):null;
    if(myTurn){
      if(hintNote)say=hintNote;
      else if(p&&!ok.has(p.id)){warn=true;say=`The deck's finished, so you must follow ${SUITNAME[S.trick[0].card.s]}.`}
      else if(p)say=`Tap it again or press Play to play the ${lbl(p)}.`;
      else if(S.follow&&bStock()===0&&S.trick.length&&hand.some(c=>c.s===S.trick[0].card.s))say=`Follow ${SUITNAME[S.trick[0].card.s]}: the deck's finished.`;
      else say=S.trick.length?'Pick a card to play.':'Pick a card to lead.';
    }
    const can2=myTurn&&bCanSwap(v);
    acts=`<div class="actions">
      <button class="btn primary" data-act="bplay" ${myTurn&&p&&ok.has(p.id)?'':'disabled'}>Play${p?' '+lbl(p):''}</button>
      ${can2?`<button class="btn" data-act="bswap">Swap 2 for ${lbl(S.trump)}</button>`:''}
      <button class="btn ghost" data-act="hint" ${myTurn?'':'disabled'}>Hint</button>
    </div>`;
    const k=hand.length;
    const handHTML=hand.map((c,i)=>{const off=i-(k-1)/2,isSel=sel.card===c.id,dim=myTurn&&!ok.has(c.id);
      return `<button class="hcard ${isSel?'sel':''} ${dim?'dim':''} ${c.s===S.trumpSuit?'trumpc':''}" style="rotate:${off*(k>5?3.5:5)}deg;translate:0 ${Math.abs(off)*(k>5?3:5)-(isSel?14:0)}px" data-hand="${c.id}" ${myTurn?'':'disabled'} aria-pressed="${isSel}">${cardHTML(c)}</button>`}).join('');
    handArea=`<div class="hand ${k>5?'wide':''}" aria-label="${esc(seatName(v))}'s hand">${handHTML||'<span class="status">No cards</span>'}</div>`;
  }else{
    handArea=`<div class="passbox"><div class="status">${esc(seatName(S.turn))} is playing…</div></div>`;
  }
  if(!say)say=S.log.length?S.log[S.log.length-1]:'';
  const stale=online&&ON.stale?`<div class="say warn" style="flex:none;text-align:center">Can't reach the game. What you see may be out of date.</div>`:'';
  return `<div class="top">${bScoreTabHTML()}
    <div class="menu"><button class="btn small ghost" data-act="skins">Look</button><button class="btn small ghost" data-act="rules">Rules</button><button class="btn small ghost" data-act="quit">${online?'Back':(quitArm?'Sure?':'Quit')}</button></div></div>
  ${stale}
  <div class="tabletop">
    <div class="cloth"></div><div class="lamp"></div>
    <div class="decor d-plate">${DECOR.plate}</div><div class="decor d-glass">${DECOR.glass}</div><div class="decor d-cup">${DECOR.cup}</div><div class="decor d-crumbs">${DECOR.crumbs}</div>
    ${[...Array(S.n).keys()].map(seatHTML).join('')}
    ${bDeckHTML()}
    <div class="felt bfelt ${S.n===4?'four':''}" aria-label="Table">${bTrickHTML()}</div>
  </div>
  <div class="dock">
    <div class="dockrow">${note}<div class="say ${warn?'warn':''}" aria-live="polite">${esc(say)}</div></div>
    ${acts}
    ${handArea}
  </div>
  ${S.phase==='dealEnd'||S.phase==='over'?bScorecardHTML():''}`;
}
