// Arrisca screens. Uses helpers from ui.js (esc, menuHTML, hintBtn, viewerSeat, unitLabel, decorHTML, ON, online...).
const ARULES=`
<h2>How Arrisca works</h2>
<p>Push your luck. Every round you build a row of cards in front of you, one flip at a time. Stop in time and you bank the points. Flip a number you already have and you lose the lot.</p>
<h3>On your turn</h3>
<ul>
<li><b>Flip</b>: turn over the next card and add it to your row.</li>
<li><b>Stay</b>: bank what your row is worth and sit out the rest of the round.</li>
<li>A number you already have is a <b>bust</b>: nothing for you this round.</li>
<li>Seven different numbers in your row: <b>15 extra</b>, and the round ends for everyone.</li>
</ul>
<h3>The cards</h3>
<ul>
<li>Numbers 0 to 12. There are as many of each as its number says: twelve 12s, but only one 1. High numbers score more and come up more, so they're also the ones that bust you.</li>
<li><b>+2 to +10</b> add to your row. <b>x2</b> doubles your numbers (not the plus cards).</li>
<li><b>Freeze</b>: pick anyone still in, yourself included. They bank their points and are out for the round.</li>
<li><b>Flip Three</b>: pick anyone still in. They must flip three cards in a row.</li>
<li><b>Second Chance</b>: keep it. The next time you flip a repeat, both cards go and you carry on. Only one at a time; a spare one goes to someone else.</li>
</ul>
<h3>Scoring</h3>
<p>Numbers added up (doubled by x2), plus the plus cards, plus 15 for seven numbers. Rounds carry on until someone reaches the target, normally 200. Highest score then wins.</p>
<h3>Controls</h3>
<p>Press Flip or Stay. When you turn up Freeze, Flip Three or a spare Second Chance, choose who gets it. Hold the score tab to see everyone's score. Hint tells you your chance of busting.</p>`;

function aOpts(){return Object.assign({n:4,target:200},cfg.arrisca||{})}
const aSeatIdx=n=>n===2?[0,2]:n===3?[0,1,3]:[0,1,2,3];
function aSetupPanel(){
  const o=aOpts(),b=(act,v,t,on)=>`<button data-act="${act}" data-v="${v}" aria-pressed="${on}">${t}</button>`;
  return `<div class="panel"><h3>Arrisca rules</h3>
    ${cfg.mode!=='online'?`<div class="seg">${[2,3,4].map(n=>b('an',n,`${n} players`,o.n===n)).join('')}</div>`:''}
    <div class="seg">${b('agoal',200,'First to 200',o.target===200)}${b('agoal',100,'Quick game, to 100',o.target===100)}</div></div>`;
}
function aLocalNew(){
  const o=aOpts(),seats=aSeatIdx(o.n).map(i=>cfg.seats[i]);
  aNew({n:o.n,names:seats.map(s=>s.name),humans:seats.map(s=>s.human),target:o.target});
}

/* ---------- cards ---------- */
const AICON={
  fz:`<svg viewBox="0 0 40 40" aria-hidden="true"><g stroke="currentColor" stroke-width="3" stroke-linecap="round" fill="none"><path d="M20 4v32M6 12l28 16M6 28l28-16"/><path d="M15 6l5 4 5-4M15 34l5-4 5 4M5 18l6 2-1 6M35 22l-6-2 1-6M5 22l6-2-1-6M35 18l-6 2 1 6"/></g></svg>`,
  f3:`<svg viewBox="0 0 40 40" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.4"><rect x="5" y="9" width="15" height="22" rx="2.5" transform="rotate(-14 12 20)"/><rect x="13" y="7" width="15" height="22" rx="2.5"/><rect x="20" y="9" width="15" height="22" rx="2.5" transform="rotate(14 27 20)" fill="var(--cardpaper)"/></g><text x="27.5" y="25.5" text-anchor="middle" font-size="13" font-weight="800" fill="currentColor" font-family="system-ui,sans-serif" transform="rotate(14 27 20)">3</text></svg>`,
  sc:`<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 35C8 26 3 19 3 12.5 3 7.8 6.8 4 11.4 4c3.6 0 6.6 2.2 8.6 5.2C22 6.2 25 4 28.6 4 33.2 4 37 7.8 37 12.5 37 19 32 26 20 35z" fill="currentColor"/><path d="M20 13v12M14 19h12" stroke="var(--cardpaper)" stroke-width="3.2" stroke-linecap="round"/></svg>`,
  gift:`<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="5" y="15" width="30" height="21" rx="2" fill="#c0122b"/><rect x="3" y="10" width="34" height="7" rx="2" fill="#d8233c"/><rect x="17" y="10" width="6" height="26" fill="#e9c46a"/><path d="M20 10c-4-7-12-6-10-1 1 2 6 2 10 1zM20 10c4-7 12-6 10-1-1 2-6 2-10 1z" fill="none" stroke="#e9c46a" stroke-width="2.6"/></svg>`
};
const ASHORT={fz:'Freeze',f3:'Flip 3',sc:'Second chance'};
function aCardHTML(c,extra=''){
  if(c.k==='n')return `<div class="card acard an av${c.v} ${extra}" data-cid="${c.id}" aria-label="${c.v}"><span class="tl">${c.v}</span><span class="mid"><b class="${c.v===6||c.v===9?'ul':''}">${c.v}</b></span><span class="br">${c.v}</span></div>`;
  if(c.k==='m'||c.k==='x'){const t=c.k==='m'?'+'+c.v:'×2';return `<div class="card acard amod ${extra}" data-cid="${c.id}" aria-label="${c.k==='m'?'plus '+c.v:'times 2'}"><span class="mid"><b>${t}</b></span></div>`}
  const ic=c.a==='sc'&&skin==='xmas'?AICON.gift:AICON[c.a];
  return `<div class="card acard aact aa-${c.a} ${extra}" data-cid="${c.id}" aria-label="${A_ACT[c.a]}"><span class="mid">${ic}<i>${ASHORT[c.a]}</i></span></div>`;
}
// Numbers in order, then plus cards and x2, then action cards; a bust card sits at the end
function aSorted(r){
  const w=c=>c.id===r.dup?99:c.k==='n'?c.v:c.k==='x'?20:c.k==='m'?20+c.v:40;
  return r.cards.slice().sort((a,b)=>w(a)-w(b));
}

/* ---------- screens ---------- */
function aScoreTabHTML(){
  const U=units();
  return `<button class="scoretab ${U.length>2?'many':''}" data-peek aria-label="Score sheet. Hold to read it, or tap to pin it open">${U.map(u=>`<span class="u"><i>${esc(shortLabel(u))}</i> <b>${S.scores[u]}</b></span>`).join('')}<small>to ${S.target}<br>hold</small></button>`;
}
function aStatus(r){return r.st==='bust'?'Bust':r.st==='stay'?'Stayed':r.st==='frozen'?'Frozen':r.st==='seven'?'Seven!':''}
function aSlipHTML(){
  const U=units(),v=viewerSeat();
  return `<div class="slip aslip" aria-label="Score sheet"><h2>Round ${S.dealNo} · to ${S.target}</h2><table>
    <thead><tr><th></th>${U.map(u=>`<th><span class="${u===v?'me':''}">${esc(shortLabel(u))}</span></th>`).join('')}</tr></thead><tbody>
    <tr class="tot"><td>Score</td>${U.map(u=>`<td>${S.scores[u]}</td>`).join('')}</tr>
    <tr><td>Round</td>${U.map(u=>`<td>${S.rows[u].st==='bust'?'bust':aPts(S.rows[u])}</td>`).join('')}</tr>
    <tr><td>Numbers</td>${U.map(u=>`<td>${aUniq(S.rows[u])}/7</td>`).join('')}</tr>
    </tbody></table>
    ${S.log.length?`<div class="hint">${S.log.slice(-3).map(esc).join('<br>')}</div>`:''}
    <div class="hint">${S.deck.length} cards left in the deck</div>
    ${online?`<div class="hint">Game ${esc(ON.data.code)}</div>`:''}</div>`;
}
function aScorecardHTML(){
  const R=S.result,U=units(),over=S.phase==='over';
  const title=over?(()=>{const l=unitLabel(R.winner);return l==='Me'?'I win!':unitName(R.winner)+' wins!'})():`Round ${S.dealNo}`;
  const P=U.map(u=>aParts(S.rows[u]));
  return `<div class="overlay late"><div class="scrapwrap"><div class="scrap">
    <div class="stain"></div>
    <h2>${esc(title)}</h2>
    <table><thead><tr><th></th>${U.map(u=>`<th>${esc(shortLabel(u))}</th>`).join('')}</tr></thead><tbody>
    <tr><td>Numbers</td>${U.map((u,i)=>`<td>${S.rows[u].st==='bust'?'bust':P[i].n+(P[i].x?' ×2':'')}</td>`).join('')}</tr>
    <tr><td>Extras</td>${U.map((u,i)=>{const e=S.rows[u].st==='bust'?0:P[i].m+P[i].seven;return `<td>${e?'+'+e:'–'}</td>`}).join('')}</tr>
    <tr class="dealrow"><td>Round</td>${R.pts.map(p=>`<td>${p?'+'+p:'–'}</td>`).join('')}</tr>
    <tr class="game"><td>Total</td>${U.map((u,i)=>{const now=S.scores[u],prev=now-R.pts[i];const txt=R.pts[i]?`<s>${prev}</s>${now}`:`${now}`;return `<td>${u===R.winner?`<span class="circled">${txt}</span>`:txt}</td>`}).join('')}</tr>
    </tbody></table>
    <div class="note">${over?'Good game.':`First to ${S.target}.`}</div>
  </div>
  <div class="row">${over?`<button class="btn ghost homebtn" data-act="${online?'leave':'setup'}">${ICON.home}Home</button><button class="btn primary big" data-act="rematch">Play again</button>`:`<button class="btn primary big" data-act="next" ${ON.busy?'disabled':''}>Next round</button>`}</div>
  </div></div>`;
}
function aLaneHTML(i,v){
  const r=S.rows[i],turn=S.phase==='play'&&S.turn===i,me=i===v,st=aStatus(r),pts=aPts(r);
  const cards=aSorted(r),k=cards.length;
  const presence=online&&S.humans[i]&&!me?`<span class="dot ${ON.here.has(i)?'on':''}"></span>`:'';
  const meta=me?'you':(!S.humans[i]?'bot':'');
  return `<div class="alane ${me?'me':''} ${turn?'turn':''} st-${r.st} ${k>6?'tight':''} ${k>8?'tighter':''}" data-seat="${i}">
    <div class="atag"><span class="seat-tag">${S.dealer===i?'<span class="dealer" title="Dealer">D</span>':''}<span class="nm">${esc(seatName(i))}</span>${presence}${meta?`<span class="meta">${meta}</span>`:''}</span>
      ${st?`<span class="abadge b-${r.st}">${st}</span>`:''}<span class="apts" aria-label="${pts} points this round">${r.st==='bust'?'<s>0</s>':pts}</span><span class="atot">${S.scores[i]}</span></div>
    <div class="arow">${cards.map(c=>aCardHTML(c,c.id===r.dup?'dup':'')).join('')||`<span class="aempty">${r.st==='frozen'?'Frozen with nothing':'No cards yet'}</span>`}</div>
  </div>`;
}
function arriscaHTML(){
  const v=viewerSeat();
  const myTurn=v>=0&&S.turn===v&&S.phase==='play'&&!ON.busy;
  const ch=S.need==='target'?S.choice:null;
  const multi=!online&&humanSeats().length>1;
  let note='',say='',acts='';
  if(S.phase==='play'){
    if(myTurn)note=`<div class="turnnote mine">${multi?esc(seatName(v)):'Your turn'}</div>`;
    else if(ON.busy)note=`<div class="turnnote">Sending…</div>`;
    else{
      const who=seatName(S.turn);
      note=`<div class="turnnote">${esc(who)}${ch?' chooses':"'s turn"}</div>`;
      if(online&&S.humans[S.turn]&&!ON.here.has(S.turn)&&S.turn!==v)say=`${who} doesn't have the game open right now.`;
    }
  }
  if(myTurn&&ch){
    const what={fz:'Freeze',f3:'Flip Three',sc:'the spare Second Chance'}[ch.card.a];
    say=hintNote||`You turned up ${what}. Who gets it?`;
    acts=`<div class="actions apick">${ch.opts.map(i=>`<button class="act ${i===v?'act-build':'act-take'}" data-act="atarget" data-v="${i}"><span>${i===v?'Me':esc(ch.opts.length>2?tightName(seatName(i)):seatName(i))}</span></button>`).join('')}</div>`;
  }else{
    const r=v>=0?S.rows[v]:null,go=myTurn&&!ch;
    if(go){
      const u=aUniq(r);
      say=hintNote||(aHasSC(r)?'You have a Second Chance, so one repeat is safe.':u===6?'One more new number scores 15 extra!':!r.cards.length?'Flip your first card.':`Your row is worth ${aPts(r)}. Flip again or bank it?`);
    }
    acts=`<div class="actions">
      <button class="act act-build" data-act="astay" ${go?'':'disabled'}><span>Stay${go?' · '+aPts(r):''}</span></button>
      <button class="act act-take act-flip" data-act="aflip" ${go?'':'disabled'}><span>Flip</span></button></div>`;
  }
  if(!say)say=S.log.length?S.log[S.log.length-1]:'';
  // Your row sits nearest you; everyone else above, in playing order
  const base=v>=0?v:0,order=[...Array(S.n).keys()].map(k=>(base+1+k)%S.n);
  const stale=online&&ON.stale?`<div class="say warn" style="flex:none;text-align:center">Can't reach the game. What you see may be out of date.</div>`:'';
  return `<div class="top">${aScoreTabHTML()}
    ${menuHTML(hintBtn(v,myTurn))}</div>
  ${stale}
  <div class="tabletop atable n${S.n}">
    <div class="cloth"></div><div class="lamp"></div>
    ${decorHTML()}
    <div class="alanes">
      <div class="apile" title="${S.deck.length} cards left"><div class="stack">${backHTML()}</div><span class="lbl">${S.deck.length} left</span>${ch?aPendHTML(ch,v):''}</div>
      ${order.map(i=>aLaneHTML(i,v)).join('')}
    </div>
  </div>
  <div class="dock adock">
    <div class="dockrow">${note}<div class="say" aria-live="polite">${esc(say)}</div></div>
    ${acts}
  </div>
  ${S.phase==='dealEnd'||S.phase==='over'?aScorecardHTML():''}`;
}
// The action card that just turned up, face up beside the deck until someone picks who gets it.
function aPendHTML(ch,v){
  const who=ch.seat===v?'Who gets it?':esc(tightName(seatName(ch.seat)))+' is choosing';
  return `<div class="apend">${aCardHTML(ch.card,'pend')}<span class="lbl">${A_ACT[ch.card.a]}!<br><small>${who}</small></span></div>`;
}
function aHintText(v){
  if(S.need==='target'){const to=aPick(v);return `Hint: give it to ${to===v?'yourself':seatName(to)}.`}
  const m=aBest(v),p=aRisk(v),r=S.rows[v];
  if(aHasSC(r))return 'Hint: flip! Your Second Chance saves you once.';
  const odds=p<=0?'No card can bust you.':p>=.5?'About half the cards would bust you.':`About 1 in ${Math.round(1/p)} cards would bust you.`;
  return `Hint: ${odds} ${m.type==='hit'?'Flip!':'Stay and keep your points.'}`;
}
