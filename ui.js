const app=document.getElementById('app');
let renaming=false,sheet=null,installEvt=null,screen='setup',sel={card:null,items:[]},showRules=false,showSkins=false,peek=null,quitArm=false,timer=null,hintNote='',online=false;
const SKINS=[
  {id:'kitchen',name:'Kitchen table',note:'Late night, cream cloth, dishes still out',sw:'linear-gradient(135deg,#6d4024 0 22%,#e6dcc2 22% 100%)',c:['#f4f0e6','#9c2027']},
  {id:'light',name:'Light',note:'Bright daytime kitchen',sw:'linear-gradient(135deg,#c8955f 0 22%,#f4eedd 22% 100%)',c:['#f4f0e6','#9c2027']},
  {id:'dark',name:'Dark',note:'Plain and easy on the eyes',sw:'#1c1f24',c:['#e9ebee','#2e3b52']},
  {id:'classic',name:'Casino',note:'Green felt and a brass rail',sw:'radial-gradient(#2f7d4c,#164428)',c:['#f4f0e6','#1d3e7a']},
  {id:'future',name:'Futuristic',note:'Neon on black glass',sw:'linear-gradient(135deg,#0d1a2e,#05070e)',c:['#eef6ff','#00e5ff']},
  {id:'oldtime',name:'Old-timey',note:'Velvet, mahogany, parchment',sw:'radial-gradient(#6e1a22,#3a150c)',c:['#efe4c8','#1f3b2a']}];
let skin='kitchen';
try{const k=localStorage.getItem('casino-skin');if(SKINS.some(x=>x.id===k))skin=k}catch(e){}
function applySkin(){if(skin==='kitchen')delete document.documentElement.dataset.skin;else document.documentElement.dataset.skin=skin}
applySkin();
const BOTS=['Avó Rosa','Tio Zé','Tia Lurdes','Sr. Manel','Dona Fátima','Primo Rui'];
const ON={db:null,user:null,uid:null,ready:false,unavailable:false,canWrite:null,ref:null,unsub:null,data:null,seat:-1,busy:false,msg:'',
  mine:[],loadTimer:null,stale:false,copied:false,chan:null,here:new Set(),poll:null,pick:null,botTimer:null};

function migrate(c){
  const d=defCfg();
  if(!c||!c.seats||c.seats.length!==4)return d;
  if(!c.v||c.v<2)c.target=31;
  if(c.v<4){
    const def=['You','Avó Rosa','Tio Zé','Tia Lurdes'];
    c.seats.forEach((s,i)=>{if(['West','North','East'].includes(s.name))s.name=def[i]});
  }
  if(!c.on)c.on={n:2,person:[true,true,true,true]};
  if(!c.mode)c.mode='local';
  if(typeof c.nick!=='string')c.nick='';
  if(c.game!=='bisca')c.game='casino';
  if(!c.bisca)c.bisca={n:2,hs:3,swap2:true,follow:false,matchTo:4};
  c.v=4;c.seats[0].human=true;
  return c;
}
try{cfg=migrate(JSON.parse(localStorage.getItem('casino-cfg')))}catch(e){cfg=migrate(null)}
let prof=null;
try{prof=JSON.parse(localStorage.getItem('casino-profile'))}catch(e){}
if(!prof||typeof prof.name!=='string'||!prof.name)prof=null;
const blankStats=()=>({solo:{p:0,w:0},team:{p:0,w:0},pass:{p:0,w:0},online:{p:0,w:0},streak:0,best:0,done:[]});
if(prof&&!prof.stats)prof.stats=blankStats();
function saveProf(){
  try{localStorage.setItem('casino-profile',JSON.stringify(prof))}catch(e){}
  if(ON.db&&ON.db.saveProfile)ON.db.saveProfile({name:prof.name,stats:prof.stats});
}
function setName(n){
  n=(n||'').trim().slice(0,12);if(!n)return false;
  if(!prof)prof={name:n,stats:blankStats(),since:Date.now()};else prof.name=n;
  cfg.nick=n;cfg.seats[0].name=n;saveCfg();saveProf();return true;
}
const hintCap=()=>typeof cfg.hints==='number'?cfg.hints:3; // 0 off, -1 unlimited, else per player per game
const stamp=(cap=hintCap())=>{S.gid=Math.random().toString(36).slice(2,10);S.hintCap=cap;S.hintsUsed=Array(S.n).fill(0)};
const hintsLeft=v=>{const c=S.hintCap;if(c===undefined||c<0)return Infinity;return Math.max(0,c-((S.hintsUsed||[])[v]||0))};
function hintBtn(v,myTurn){
  if(S.hintCap===0)return '';
  const left=hintsLeft(v);
  return `<button class="ib hintib" data-act="hint" aria-label="Hint${left===Infinity?'':`, ${left} left`}" ${myTurn&&left>0?'':'disabled'}>${ICON.bulb}${left===Infinity?'':`<em>${left}</em>`}</button>`;
}
function hintsPanel(){
  const h=hintCap(),b=(v,t)=>`<button data-act="hints" data-v="${v}" aria-pressed="${h===v}">${t}</button>`;
  return `<div class="panel"><h3>Hints</h3><div class="seg">${b(0,'Off')}${b(3,'3 a game')}${b(5,'5 a game')}${b(-1,'Unlimited')}</div>
    <div class="note">${h===0?'No hints for anyone.':h<0?'Ask for a hint any time.':`Each player gets ${h} hints per game.`}${cfg.mode==='online'?' Applies to everyone in games you start.':''}</div></div>`;
}
// Count each finished game once on this phone, from the point of view of the phone's owner.
function recordResult(){
  if(!prof||!S||S.phase!=='over'||!S.gid||!S.result||prof.stats.done.includes(S.gid))return;
  const st=prof.stats;
  let seat=online?ON.seat:0;if(seat<0)return;
  const humans=S.humans.filter(Boolean).length;
  const kind=online?'online':humans>1?'pass':S.teams?'team':'solo';
  const won=S.result.winner===unitOf(seat);
  const bk=isB()?(st.bisca||(st.bisca=blankStats())):st;
  bk[kind].p++;if(won)bk[kind].w++;
  if(!online&&humans===1&&!isB()){st.streak=won?st.streak+1:0;st.best=Math.max(st.best,st.streak)}
  st.done=[...st.done,S.gid].slice(-40);
  saveProf();
}
function saveCfg(){try{localStorage.setItem('casino-cfg',JSON.stringify(cfg))}catch(e){}}
const esc=s=>String(s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[ch]);
const clean=o=>JSON.parse(JSON.stringify(o));

/* ---------- drawing helpers ---------- */
function cardHTML(c){
  const f=isFace(c);
  return `<div class="card ${isRed(c)?'red':''} ${f?'face':''}" data-cid="${c.id}" aria-label="${rn(c.r)} of ${({S:'spades',H:'hearts',D:'diamonds',C:'clubs'})[c.s]}"><span class="tl">${rn(c.r)}<br>${SYM[c.s]}</span><span class="mid">${f?`<span>${rn(c.r)}</span>`:SYM[c.s]}</span><span class="br">${rn(c.r)}<br>${SYM[c.s]}</span></div>`;
}
const backHTML=(cls='')=>`<div class="card back ${cls}"></div>`;
function jit(id){let h=7;for(const ch of id)h=(h*31+ch.charCodeAt(0))>>>0;return{r:(h%11)-5,x:((h>>>4)%7)-3,y:((h>>>9)%7)-3}}

const DECOR={
  plate:`<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="48" fill="#f6f5f0"/><circle cx="50" cy="50" r="46" fill="none" stroke="#2a59a6" stroke-width="3"/><circle cx="50" cy="50" r="41" fill="none" stroke="#2a59a6" stroke-width="1.6" stroke-dasharray="2.5 3.5"/><circle cx="50" cy="50" r="30" fill="#eeece4"/><path d="M36 58c6-5 15-3 22 1s10 1 9-4" fill="none" stroke="#c98a3a" stroke-width="3" stroke-linecap="round" opacity=".55"/><circle cx="44" cy="44" r="1.6" fill="#b08a5c"/><circle cx="57" cy="47" r="1.2" fill="#b08a5c"/><circle cx="51" cy="40" r="1" fill="#b08a5c"/><rect x="58" y="20" width="3" height="56" rx="1.5" fill="#c8ccd2" transform="rotate(28 59 48)"/><rect x="64" y="22" width="3.5" height="52" rx="1.5" fill="#b9bec5" transform="rotate(28 66 48)"/></svg>`,
  glass:`<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44" fill="rgba(255,255,255,.18)" stroke="rgba(255,255,255,.75)" stroke-width="3"/><circle cx="50" cy="50" r="30" fill="rgba(120,10,35,.28)"/><circle cx="50" cy="50" r="12" fill="rgba(255,255,255,.35)"/><path d="M22 34a32 32 0 0 1 22-14" stroke="rgba(255,255,255,.9)" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`,
  cup:`<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="40" fill="#f4f3ee" stroke="#d9d6cc" stroke-width="1.5"/><rect x="66" y="44" width="20" height="12" rx="6" fill="#f4f3ee" stroke="#d9d6cc" stroke-width="1.5"/><circle cx="50" cy="50" r="22" fill="#fbfaf7" stroke="#d6d2c6" stroke-width="2"/><circle cx="50" cy="50" r="17" fill="#4a2c17"/><circle cx="50" cy="50" r="17" fill="none" stroke="#8a5a36" stroke-width="2"/><rect x="18" y="62" width="34" height="5" rx="2.5" fill="#c9cdd3" transform="rotate(-24 35 64)"/></svg>`,
  crumbs:`<svg viewBox="0 0 120 60" aria-hidden="true"><circle cx="20" cy="30" r="2.2" fill="#e9cf9c"/><circle cx="30" cy="22" r="1.4" fill="#e9cf9c"/><circle cx="46" cy="36" r="2.6" fill="#dcb97c"/><circle cx="60" cy="26" r="1.3" fill="#e9cf9c"/><circle cx="74" cy="40" r="1.8" fill="#dcb97c"/><circle cx="88" cy="30" r="5" fill="#c99b5a"/><circle cx="88" cy="30" r="3" fill="#b0824a"/><ellipse cx="104" cy="44" rx="6" ry="4" fill="#3f4a2a"/></svg>`
};

const isStandalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const isIOS=()=>/iphone|ipad|ipod/i.test(navigator.userAgent);
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvt=e;if(screen==='setup')softRender()});
window.addEventListener('appinstalled',()=>{installEvt=null;softRender()});
const isB=()=>!!(S&&S.game==='bisca');
const gBest=(seat,noise)=>isB()?bBest(seat):bestMove(seat,noise);
const gApply=(seat,m)=>isB()?bApply(seat,m):applyMove(seat,m);
const gNext=()=>isB()?bNext():startDeal();
const humanSeats=()=>S.humans.map((h,i)=>h?i:-1).filter(i=>i>=0);
function viewerSeat(){
  if(online)return ON.seat;
  const H=humanSeats();
  if(H.length===1)return H[0];
  if(S.phase==='play'&&S.humans[S.turn]&&S.revealed===S.turn)return S.turn;
  return -1;
}
function baseSeat(){const v=viewerSeat();if(v>=0)return v;if(!online&&humanSeats().length>1&&S.humans[S.turn])return S.turn;return 0}
function relPos(i){const n=S.n,r=(i-baseSeat()+n)%n;return n===2?(r?'t':'b'):['b','l','t','r'][r]}
function unitLabel(u){
  const v=viewerSeat();
  if(v>=0&&(online||humanSeats().length===1)){
    if(unitOf(v)===u)return S.teams?'Us':'Me';
    if(S.teams)return 'Them';
  }
  return unitName(u);
}

const RULES=`
<h2>How Casino works</h2>
<p>Four cards each, four face up on the table. Play one card per turn. When everyone is out, four more each until the deck runs out (three rounds per deal with four players, six with two).</p>
<h3>On your turn, do one of these</h3>
<ul>
<li><b>Take</b>: capture table cards that match your card, or that add up to it. A 9 takes a 9, or a 5 and 4, or 6+3 and 9 all at once. Jacks, Queens and Kings only take their own rank.</li>
<li><b>Build</b>: add your card to table cards to make a total you can capture next turn. Playing a 3 onto a 5 makes a build of 8, so you must hold an 8. You can also raise someone else's build, or make a multiple build (two lots of 8) that stays at 8.</li>
<li><b>Drop</b>: lay a card on the table. Not allowed while you own a build.</li>
</ul>
<h3>Scoring each deal</h3>
<ul>
<li>Most cards 3, most spades 1 (a tie scores nothing)</li>
<li>Menina 10♦ 2, 2♠ 1, each Ace 1</li>
<li>That's 11 points a deal before clarizas</li>
<li>Clariza (clearing the table) 1 each, on top of the 11. Doesn't count on the very last card of a deal</li>
</ul>
<p>Whoever captured last takes what's left on the table at the end of the deal. First to the target wins. The score sheet above the table shows who has captured the Menina, the 2♠ and the aces so far.</p>
<h3>Online</h3>
<p>One player starts a game for 2, or for 4 in two teams, and chooses which seats are people and which are bots. Everyone else opens this page, picks Online, and joins with the 4-letter code. Bots play from whichever player's phone is open. Nobody needs an account, just the app or the link.</p>
<h3>Controls</h3>
<p>Tap a card in your hand, tap the table cards you want, then press Take or Build. Hint picks a move for you, if hints are on./p>`;

/* ---------- render ---------- */
function render(){
  const fxp=fxSnap();
  let h='';
  if(!prof)h=welcomeHTML();
  else if(screen==='setup')h=setupHTML();
  else if(online&&!S)h=onlineWaitHTML();
  else h=gameHTML();
  if(showSkins)h+=skinsHTML();
  if(sheet==='table'&&screen==='setup'&&prof)h+=tableSheetHTML();
  if(sheet==='settings'&&screen==='setup'&&prof)h+=settingsSheetHTML();
  if(showRules)h+=`<div class="overlay" data-act="closeRules"><div class="sheet" data-stop>${(S?S.game:cfg.game)==='bisca'?BRULES:RULES}<div class="row"><button class="btn primary" data-act="closeRules">Got it</button></div></div></div>`;
  recordResult();
  app.className='app'+(prof&&screen==='game'&&S?' game':' homeapp');
  app.innerHTML=h;
  try{fxPlay(fxp)}catch(e){}
  fxRemember();
  if(peek)drawPeek();
  updateTitle();
}
function softRender(){const a=document.activeElement;if(a&&a.tagName==='INPUT')return;render()}
function updateTitle(){document.title=(online&&S&&S.phase==='play'&&S.turn===ON.seat)?'Your turn · Cartas':'Cartas'}

function welcomeHTML(){
  return `<div class="home welcome">
    <div class="wfan">${cardHTML({r:10,s:'D'})}${cardHTML({r:1,s:'H'})}${cardHTML({r:7,s:'S'})}</div>
    <h1 class="brand big">Cartas</h1>
    <p class="wsub">Casino and Bisca, the way we play them at the kitchen table.</p>
    <section class="tcard"><label class="field"><span class="kicker">What do we call you?</span><input class="txt" id="welcome-name" maxlength="12" placeholder="Your name" autocomplete="nickname"></label>
    <p class="note">No account needed. Your name and scores stay on this phone.</p></section>
    <div class="dealbar"><span></span><button class="deal" data-act="welcome">Let's play</button></div></div>`;
}
function statsPanel(){
  const st=prof.stats,row=(l,x)=>x.p?`<div><span>${l}</span><small>${x.w} won of ${x.p} · ${Math.round(100*x.w/x.p)}%</small></div>`:'';
  const bs=st.bisca||blankStats();
  const rows=row('Casino against bots',st.solo)+row('Casino with a bot partner',st.team)+row('Casino pass and play',st.pass)+row('Casino online',st.online)
    +row('Bisca against bots',bs.solo)+row('Bisca with a bot partner',bs.team)+row('Bisca pass and play',bs.pass)+row('Bisca online',bs.online);
  return `<div class="panel"><h3>${esc(prof.name)}'s record</h3>${rows?`<div class="seatlist">${rows}</div>`:'<p class="note">No finished games yet.</p>'}
    ${st.best?`<p class="note">Best winning streak against bots: ${st.best}${st.streak?` · current ${st.streak}`:''}</p>`:''}
    <div class="seatrow"><span class="pos"><b>Name</b>Shown to other players online</span><button class="btn" data-act="rename">Change</button></div>
    ${renaming?`<div class="joinrow"><input class="txt" id="rename" value="${esc(prof.name)}" maxlength="12"><button class="btn primary" data-act="saveName">Save</button></div>`:''}</div>`;
}
function installPanel(){
  if(isStandalone())return '';
  if(installEvt)return `<div class="panel"><h3>Install</h3><div class="seatrow"><span class="pos"><b>Add Cartas to your phone</b>Opens like an app, works offline</span><button class="btn primary" data-act="install">Install</button></div></div>`;
  if(isIOS())return `<div class="panel"><h3>Install</h3><p class="note">In Safari, tap the Share button, then <b>Add to Home Screen</b>. Cartas then opens like an app.</p></div>`;
  return '';
}
function skinsHTML(){
  return `<div class="overlay" data-act="closeSkins"><div class="sheet" data-stop><h2>Pick a look</h2><p class="note">Only changes this phone. Everyone else keeps their own.</p>
    <div class="skins">${SKINS.map(k=>`<button class="skin" data-act="skin" data-v="${k.id}" aria-pressed="${skin===k.id}"><span class="sw" style="background:${k.sw}"><i style="left:16px;background:${k.c[0]};rotate:-8deg"></i><i style="left:30px;background:${k.c[1]};rotate:6deg;box-shadow:inset 0 0 0 2px ${k.c[0]},0 2px 4px rgba(0,0,0,.4)"></i></span><b>${k.name}</b><small>${k.note}</small></button>`).join('')}</div>
    <div class="row"><button class="btn primary" data-act="closeSkins">Done</button></div></div></div>`;
}
function scoreTabHTML(){
  if(isB())return bScoreTabHTML();
  const U=units(),v=viewerSeat(),myU=v>=0?unitOf(v):-1;
  return `<button class="scoretab ${U.length>2?'many':''}" data-peek aria-label="Score sheet. Hold to read it, or tap to pin it open">${U.map(u=>`<span class="u"><i>${esc(unitLabel(u))}</i> <b>${S.scores[u]}</b></span>`).join('')}<small>to ${S.target}<br>hold</small></button>`;
}
function drawPeek(){
  const el=document.getElementById('peek');
  if(!peek||screen!=='game'||!S){el.hidden=true;el.innerHTML='';peek=null;return}
  el.hidden=false;
  el.innerHTML=`<div class="overlay peek" data-peekclose>${slipHTML()}</div>`;
}
function rulesPanel(){
  return `<div class="panel"><h3>House rules</h3>
    <div class="seg"><button data-act="target" data-v="21" aria-pressed="${cfg.target===21}">Play to 21</button><button data-act="target" data-v="31" aria-pressed="${cfg.target===31}">Play to 31</button></div>
    <div class="seg"><button data-act="sweeps" data-v="1" aria-pressed="${cfg.sweeps}">Clarizas score 1</button><button data-act="sweeps" data-v="0" aria-pressed="${!cfg.sweeps}">No clariza points</button></div>
  </div>`;
}
const lookPanel=()=>`<div class="panel"><h3>Look</h3><div class="seatrow"><span class="pos"><b>${SKINS.find(k=>k.id===skin).name}</b>Just for this phone</span><button class="btn" data-act="skins">Change</button></div></div>`;
const POS4=['You','Left','Partner','Right'];
const GEAR=`<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M19.4 13a7.6 7.6 0 0 0 0-2l2-1.6-2-3.4-2.4 1a7.4 7.4 0 0 0-1.7-1L15 3.5h-4l-.4 2.5a7.4 7.4 0 0 0-1.7 1l-2.4-1-2 3.4 2 1.6a7.6 7.6 0 0 0 0 2l-2 1.6 2 3.4 2.4-1a7.4 7.4 0 0 0 1.7 1l.4 2.5h4l.4-2.5a7.4 7.4 0 0 0 1.7-1l2.4 1 2-3.4zM13 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z" transform="translate(-1 0)"/></svg>`;
const ICON={
  look:`<svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true"><path fill="currentColor" d="M12 3a9 9 0 0 0 0 18c1.1 0 1.8-.8 1.8-1.7 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-1 .8-1.7 1.8-1.7H17a4 4 0 0 0 4-4C21 6.6 17 3 12 3zm-5.5 9a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm3-4a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm5 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm3 4a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3z"/></svg>`,
  rules:`<svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" d="M9.2 9a2.9 2.9 0 1 1 4.3 2.5c-.9.5-1.5 1.1-1.5 2.1v.6"/><circle cx="12" cy="17.6" r="1.3" fill="currentColor"/></svg>`,
  quit:`<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" d="M6 6l12 12M18 6L6 18"/></svg>`,
  back:`<svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" d="M15 5l-7 7 7 7"/></svg>`,
  bulb:`<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="currentColor" d="M12 2a7 7 0 0 0-4 12.7V17a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1v-2.3A7 7 0 0 0 12 2zm-2 18h4v1a1 1 0 0 1-1 1h-2a1 1 0 0 1-1-1z"/></svg>`};
function menuHTML(hint=''){
  return `<div class="menu">${hint}<button class="ib" data-act="skins" aria-label="Change the look">${ICON.look}</button><button class="ib" data-act="rules" aria-label="Rules">${ICON.rules}</button>${online?`<button class="ib" data-act="quit" aria-label="Back to menu">${ICON.back}</button>`:quitArm?`<button class="ib arm" data-act="quit">Quit?</button>`:`<button class="ib" data-act="quit" aria-label="Quit game">${ICON.quit}</button>`}</div>`;
}
const avColor=n=>{let h=0;for(const ch of n)h=(h*31+ch.charCodeAt(0))>>>0;return ['#b8432f','#2f6f8f','#6a8f2f','#8f5a2f','#7a3f8f','#2f8f6f','#8f2f52'][h%7]};
const av=(n,cls='')=>`<span class="av ${cls}" style="background:${avColor(n||'?')}">${esc((n||'?').trim().charAt(0).toUpperCase())}</span>`;
function wonTotal(){const st=prof.stats,b=st.bisca||blankStats();return ['solo','team','pass','online'].reduce((a,k)=>a+st[k].w+b[k].w,0)}
function gameCardHTML(id){
  const on=cfg.game===id,c=id==='bisca'?{n:'Bisca',t:'Tricks, trumps, aces and sevens',r:'A',s:'♥',r2:'7'}:{n:'Casino',t:'Capture and build, first to 31',r:'10',s:'♦'};
  return `<button class="gcard ${on?'on':''}" data-act="game" data-v="${id}" aria-pressed="${on}">
    <span class="gi tl">${c.r}<i>${c.s}</i></span><span class="gi br">${c.r}<i>${c.s}</i></span>
    <span class="gpip">${c.s}</span>
    <span class="gname">${c.n}</span><span class="gtag">${c.t}</span></button>`;
}
function lineupHTML(){
  const bis=cfg.game==='bisca',bo=bOpts();
  let idx,roles;
  if(bis&&bo.n===2){idx=[0,2];roles=['You','Opponent']}
  else{idx=[0,1,2,3];const t=bis||cfg.teams;roles=t?['You','Opponent','Partner','Opponent']:['You','Opponent','Opponent','Opponent']}
  return `<ul class="lineup">${idx.map((i,k)=>{const st=cfg.seats[i];
    return `<li class="${roles[k]==='Partner'||k===0?'ours':''}">${av(st.name)}<span class="ln"><b>${esc(st.name)}</b><small>${roles[k]}${i?` · ${st.human?'person':'bot'}`:''}</small></span>
      ${i?`<button class="chip" data-act="human" data-i="${i}" data-v="${st.human?0:1}" aria-label="Make ${esc(st.name)} a ${st.human?'bot':'person'}">${st.human?'Person':'Bot'}</button>`:''}</li>`}).join('')}</ul>`;
}
function rulesLine(){
  const h=hintCap(),ht=h===0?'no hints':h<0?'unlimited hints':`${h} hints`;
  if(cfg.game==='bisca'){const o=bOpts(),n=cfg.mode==='online'?cfg.on.n:o.n;
    return [n===4?'2 teams':'1 on 1',n===2?`${o.hs} cards`:'3 cards',o.swap2?'2 swaps trump':'no swapping',o.follow?'follow suit at the end':null,`first to ${o.matchTo}`,ht].filter(Boolean).join(' · ')}
  return [cfg.mode==='online'?null:(cfg.teams?'2 teams':'every player for themselves'),`to ${cfg.target}`,cfg.sweeps?'clarizas count':'no clariza points',ht].filter(Boolean).join(' · ');
}
function tableSheetHTML(){
  const bis=cfg.game==='bisca',bo=bOpts(),local=cfg.mode!=='online';
  let seats='';
  if(local){
    const idx=bis&&bo.n===2?[0,2]:[0,1,2,3];
    const L=bis&&bo.n===2?['You','Your opponent']:['You','On your left',(bis||cfg.teams)?'Across (partner)':'Across','On your right'];
    seats=`<div class="panel"><h3>Names</h3>${idx.map((i,k)=>`<div class="seatrow"><label class="pos" for="seat-name-${i}"><b>${L[k]}</b>
        <input class="txt" id="seat-name-${i}" data-name="${i}" value="${esc(cfg.seats[i].name)}" maxlength="12"></label>
        ${i===0?'':`<div class="seg"><button data-act="human" data-i="${i}" data-v="1" aria-pressed="${cfg.seats[i].human}">Person</button><button data-act="human" data-i="${i}" data-v="0" aria-pressed="${!cfg.seats[i].human}">Bot</button></div>`}</div>`).join('')}
      <p class="note">More than one person on this phone? Pass it round; each player's cards stay hidden until they tap to see them.</p></div>`;
  }
  const teams=!bis&&local?`<div class="panel"><h3>Teams</h3><div class="seg"><button data-act="teams" data-v="1" aria-pressed="${cfg.teams}">Two teams</button><button data-act="teams" data-v="0" aria-pressed="${!cfg.teams}">Every player for themselves</button></div></div>`:'';
  return `<div class="overlay" data-act="closeSheet"><div class="sheet" data-stop><h2>${bis?'Bisca':'Casino'} table</h2>
    ${teams}${bis?bSetupPanel():rulesPanel()}${hintsPanel()}${seats}
    <div class="row"><button class="btn primary" data-act="closeSheet">Done</button></div></div></div>`;
}
function settingsSheetHTML(){
  return `<div class="overlay" data-act="closeSheet"><div class="sheet" data-stop>
    <div class="profilehead">${av(prof.name,'lg')}<div><h2>${esc(prof.name)}</h2><p class="note">${wonTotal()} games won on this phone</p></div></div>
    <div class="panel"><h3>Look</h3><div class="skins">${SKINS.map(k=>`<button class="skin" data-act="skin" data-v="${k.id}" aria-pressed="${skin===k.id}"><span class="sw" style="background:${k.sw}"><i style="left:16px;background:${k.c[0]};rotate:-8deg"></i><i style="left:30px;background:${k.c[1]};rotate:6deg;box-shadow:inset 0 0 0 2px ${k.c[0]},0 2px 4px rgba(0,0,0,.4)"></i></span><b>${k.name}</b><small>${k.note}</small></button>`).join('')}</div></div>
    ${statsPanel()}${installPanel()}
    <div class="row"><button class="btn primary" data-act="closeSheet">Done</button></div></div></div>`;
}
function setupHTML(){
  const local=cfg.mode!=='online',bis=cfg.game==='bisca';
  let body='',cta='';
  if(local){
    body=`<section class="tcard"><div class="tchead"><span class="kicker">At the table</span><button class="link" data-act="table">Table &amp; rules</button></div>
      ${lineupHTML()}<p class="rline">${esc(rulesLine())}</p></section>`;
    cta=`<button class="deal" data-act="start">Deal the cards</button>`;
  }else{
    let inner='';
    if(ON.unavailable)inner=`<p class="note">Online play needs an internet connection. You can still play on this phone.</p>`;
    else if(!ON.ready)inner=`<p class="note">Connecting…</p>`;
    else if(ON.pick){
      const d=ON.pick.d,nm=i=>d.seats[i].bot?d.seats[i].name+' (bot)':(d.seats[i].name||'open seat');
      inner=`<div class="tchead"><span class="kicker">Pick your seat in ${esc(d.code)}</span></div><div class="pickseat">${ON.pick.open.map(i=>`<button data-act="pickseat" data-i="${i}"><b>Partner: ${esc(nm((i+2)%4))}</b><span class="note">Against ${esc(nm((i+1)%4))} and ${esc(nm((i+3)%4))}</span></button>`).join('')}</div>
        <div class="actions left"><button class="btn ghost" data-act="cancelpick">Cancel</button></div>`;
    }else{
      const n=cfg.on.n;
      inner=`<div class="tchead"><span class="kicker">New game</span><button class="link" data-act="table">Rules</button></div>
        <div class="seg"><button data-act="onn" data-v="2" aria-pressed="${n===2}">1 on 1</button><button data-act="onn" data-v="4" aria-pressed="${n===4}">2 teams of 2</button></div>
        ${n===4?`<ul class="lineup">${[2,1,3].map(i=>`<li class="${i===2?'ours':''}">${av(['','L','P','R'][i])}<span class="ln"><b>${['','On your left','Your partner','On your right'][i]}</b><small>${i===2?'Across from you':'Other team'}</small></span>
          <button class="chip" data-act="onperson" data-i="${i}" data-v="${cfg.on.person[i]?0:1}">${cfg.on.person[i]?'Person':'Bot'}</button></li>`).join('')}</ul>`:''}
        <p class="rline">${esc(rulesLine())}</p>`;
      cta=`<button class="deal" data-act="create">Start a game</button>`;
    }
    const mine=ON.ready?ON.mine.map(raw=>{
      const d=normalize(raw);const seat=d.seats.findIndex(x=>x.uid===ON.uid);
      const others=d.seats.filter((x,i)=>i!==seat&&(x.uid||x.bot)).map(x=>x.name).join(', ');
      const st=d.status==='waiting'?'waiting':d.status==='over'?'finished':(d.state&&d.state.phase==='play'&&d.state.turn===seat?'your turn':'in play');
      return `<button class="gamerow" data-act="resume" data-code="${esc(d.code)}"><b>${esc(d.code)}</b><span>${d.game==='bisca'?'Bisca':'Casino'}${others?' with '+esc(others):''}</span><small class="${st==='your turn'?'hot':''}">${st}</small></button>`;
    }).join(''):'';
    body=`<section class="tcard">${inner}</section>
      ${ON.ready&&!ON.pick?`<section class="tcard"><div class="tchead"><span class="kicker">Join with a code</span></div>
        <div class="joinrow"><input class="txt" id="join-code" placeholder="ABCD" maxlength="4" autocapitalize="characters" autocomplete="off" aria-label="Game code"><button class="btn" data-act="join">Join</button></div>
        ${ON.msg?`<p class="note warn">${esc(ON.msg)}</p>`:''}</section>`:''}
      ${mine?`<section class="tcard"><div class="tchead"><span class="kicker">Your games</span></div><div class="gamelist">${mine}</div></section>`:''}`;
  }
  return `<div class="home">
    <header class="hbar"><span class="brand">Cartas</span>
      <button class="me" data-act="settings" aria-label="Settings and profile">${av(prof.name)}<span class="mt"><b>${esc(prof.name)}</b><small>${wonTotal()} won</small></span><span class="gear">${GEAR}</span></button></header>
    <div class="decks">${gameCardHTML('casino')}${gameCardHTML('bisca')}</div>
    <div class="tabs" role="tablist"><button role="tab" data-act="mode" data-v="local" aria-selected="${local}">On this phone</button><button role="tab" data-act="mode" data-v="online" aria-selected="${!local}">Online</button></div>
    ${body}
    <div class="dealbar"><button class="link" data-act="rules">How to play</button>${cta}</div>
  </div>`;
}
function onlineWaitHTML(){
  const d=ON.data;
  let inner;
  if(d&&d.status==='waiting'){
    const rows=d.seats.map((x,i)=>`<div><span>${x.bot?esc(x.name):x.uid?esc(x.name):'<i>waiting…</i>'}</span><small>${i===ON.seat?'you':x.bot?'bot':d.n===4?(i%2===ON.seat%2?'partner':'other team'):'opponent'}</small></div>`).join('');
    inner=`<h3>Game code</h3><div class="code" id="game-code">${esc(d.code)}</div>
    <p>Send this code to the other ${d.seats.filter(x=>!x.bot&&!x.uid).length>1?'players':'player'}. They open the invite link (or the app, pick <b>Online</b> and type the code). The cards are dealt when every seat is filled.</p>
    <div class="seatlist">${rows}</div>
    <div class="actions left">${navigator.share?`<button class="btn primary" data-act="share">Send invite</button>`:''}<button class="btn ${navigator.share?'':'primary'}" data-act="copy">${ON.copied?'Copied':'Copy invite link'}</button><button class="btn ghost" data-act="leave">Back</button></div>`;
  }else if(d===null&&!ON.stale)inner=`<p>Connecting to the game…</p><div class="actions left"><button class="btn ghost" data-act="leave">Back</button></div>`;
  else inner=`<p>${ON.msg?esc(ON.msg):"Can't reach the game right now. Check your connection."}</p><div class="actions left"><button class="btn ghost" data-act="leave">Back</button></div>`;
  return `<div class="setup"><div class="hero"><div><h1>${d&&d.game==='bisca'?'Bisca':'Casino'}</h1></div></div><div class="panel">${inner}</div></div>`;
}

function seatHTML(i){
  const pos=relPos(i),v=viewerSeat(),me=i===v;
  const turn=S.phase==='play'&&S.turn===i;
  const meta=me?'you':(!S.humans[i]?'bot':'');
  const presence=online&&S.humans[i]&&!me?`<span class="dot ${ON.here.has(i)?'on':''}" title="${ON.here.has(i)?'Here':'Away'}"></span>`:'';
  return `<div class="seat p-${pos} ${turn?'turn':''}" data-seat="${i}">${S.dealer===i?'<span class="dealer" title="Dealer">D</span>':''}<span class="nm">${esc(seatName(i))}</span>
    <span class="cnt">${backHTML('mini')}${S.hands[i].length}</span>${presence}${meta?`<span class="meta">${meta}</span>`:''}</div>`;
}
function deckHTML(){
  if(!S.deck.length)return '';
  const L=Math.min(14,Math.ceil(S.deck.length/3)),sh=[];
  for(let k=1;k<=L;k++)sh.push(`${-k*.45}px ${k*.9}px 0 0 var(--cardpaper)`,`${-k*.45}px ${k*.9}px 0 .6px rgba(0,0,0,.22)`);
  return `<div class="deck k-${relPos(S.dealer)}" title="${S.deck.length} cards left to deal"><div class="stack" style="border-radius:5px;box-shadow:${sh.join(',')}">${backHTML()}</div><span class="lbl">${S.deck.length} left</span></div>`;
}
function slipHTML(){
  if(isB())return bSlipHTML();
  const U=units(),v=viewerSeat(),myU=v>=0?unitOf(v):-1,P=U.map(u=>S.piles[u]);
  const cnt=P.map(p=>p.length),sp=P.map(p=>p.filter(c=>c.s==='S').length);
  const lead=a=>{const m=Math.max(...a);return a.map(x=>m>0&&x===m&&a.filter(y=>y===m).length===1)};
  const lc=lead(cnt),ls=lead(sp);
  const has=(p,id)=>p.some(c=>c.id===id);
  const cell=(i,txt,cls='')=>`<td class="${cls}">${txt}</td>`;
  const rows=[
    ['Score',U.map((u,i)=>cell(i,S.scores[u])),'tot'],
    ['Cards',U.map((u,i)=>cell(i,cnt[i],lc[i]?'lead':''))],
    ['Spades',U.map((u,i)=>cell(i,sp[i],ls[i]?'lead':''))],
    ['10♦ 2♠ A',U.map((u,i)=>cell(i,[...(has(P[i],'D10')?['10♦']:[]),...(has(P[i],'S2')?['2♠']:[]),...P[i].filter(c=>c.r===1).map(c=>'A'+SYM[c.s])].join(' ')||'–'))]
  ];
  if(S.sweepsOn)rows.push(['Clarizas',U.map((u,i)=>cell(i,'|'.repeat(S.sweeps[u])))]);
  return `<div class="slip" aria-label="Score sheet"><h2>Deal ${S.dealNo} · to ${S.target}</h2><table><thead><tr><th></th>${U.map(u=>`<th><span class="${u===myU?'me':''}">${esc(unitLabel(u))}</span></th>`).join('')}</tr></thead>
    <tbody>${rows.map(([l,cells,cls])=>`<tr class="${cls||''}"><td>${l}</td>${cells.join('')}</tr>`).join('')}</tbody></table>
    ${S.log.length?`<div class="hint">${S.log.slice(-4).map(esc).join('<br>')}</div>`:''}
    ${online?`<div class="hint">Game ${esc(ON.data.code)}</div>`:''}</div>`;
}
function scorecardHTML(){
  if(isB())return bScorecardHTML();
  const R=S.result,U=units(),v=viewerSeat(),myU=v>=0?unitOf(v):-1;
  const over=S.phase==='over';
  const title=over?`${esc(unitLabel(R.winner)==='Us'||unitLabel(R.winner)==='Me'?(S.teams?'We win!':'I win!'):unitName(R.winner)+(S.teams?' win!':' wins!'))}`:`Deal ${S.dealNo}`;
  const body=R.rows.map(r=>`<tr><td>${r.label}</td>${r.detail.map((d,i)=>{
    const p=r.pts[i];const show=r.label.startsWith('Most')?`${d}${p?` <b>+${p}</b>`:''}`:(p?`+${p}`:'');
    return `<td>${show||'–'}</td>`}).join('')}</tr>`).join('');
  return `<div class="overlay"><div class="scrapwrap"><div class="scrap">
    <div class="stain"></div>
    <h2>${title}</h2>
    <table><thead><tr><th></th>${U.map(u=>`<th>${esc(unitLabel(u))}</th>`).join('')}</tr></thead><tbody>
    ${body}
    <tr class="deal"><td>This deal</td>${R.totals.map(t=>`<td>+${t}</td>`).join('')}</tr>
    <tr class="game"><td>Total</td>${U.map((u,i)=>{const prev=S.scores[u]-R.totals[i];const now=S.scores[u];const txt=R.totals[i]?`<s>${prev}</s>${now}`:`${now}`;return `<td>${u===R.winner?`<span class="circled">${txt}</span>`:txt}</td>`}).join('')}</tr>
    </tbody></table>
    <div class="note">${over?'Good game.':`First to ${S.target}. ${myU>=0?'':''}`}</div>
  </div>
  <div class="row">${over?`<button class="btn ghost" data-act="${online?'leave':'setup'}">${online?'Back':'Change setup'}</button><button class="btn primary big" data-act="rematch">Play again</button>`:`<button class="btn primary big" data-act="next" ${ON.busy?'disabled':''}>Deal again</button>`}</div>
  </div></div>`;
}

function gameHTML(){
  if(isB())return biscaHTML();
  const v=viewerSeat(),pend=S.pending;
  const myTurn=v>=0&&S.turn===v&&S.phase==='play'&&!pend&&!ON.busy;
  const taking=pend?pend.m.items:[];
  let cards=S.table.map(it=>{
    const j=jit(it.id);
    const cls=['titem',sel.items.includes(it.id)?'sel':'',taking.includes(it.id)?'taking':''].join(' ');
    const st=`rotate:${sel.items.includes(it.id)?0:j.r}deg;translate:${j.x}px ${j.y-(sel.items.includes(it.id)?6:0)}px`;
    const dis=myTurn?'':'disabled';
    if(it.type==='card')return `<button class="${cls}" style="${st}" data-item="${it.id}" ${dis} aria-pressed="${sel.items.includes(it.id)}">${cardHTML(it.card)}</button>`;
    const mine=v>=0&&it.owner===v;
    return `<button class="${cls}" style="${st}" data-item="${it.id}" ${dis} aria-pressed="${sel.items.includes(it.id)}" aria-label="Build of ${it.value} owned by ${esc(seatName(it.owner))}"><div class="fan">${it.cards.map(cardHTML).join('')}</div><span class="tag ${mine?'mine':''}">${it.multiple?'Multiple ':'Build '}${it.value} · ${esc(seatName(it.owner))}</span></button>`;
  }).join('');
  if(pend)cards+=`<div class="titem incoming">${cardHTML(pend.m.card)}</div>`;
  if(!cards)cards=`<div class="empty">Table's clear</div>`;
  const seatsOrder=[...Array(S.n).keys()];

  // Turn note (sticky) + one line of status under the table
  let note='',say='',warn=false;
  if(S.phase==='play'){
    if(myTurn)note=`<div class="turnnote mine">Your turn</div>`;
    else if(ON.busy)note=`<div class="turnnote">Sending…</div>`;
    else{
      const who=seatName(S.turn);
      const why=!S.humans[S.turn]?'bot':online&&!ON.here.has(S.turn)&&S.turn!==v?'away':'';
      note=`<div class="turnnote">${esc(who)}'s turn</div>`;
      if(why==='away')say=`${who} doesn't have the game open right now.`;
    }
  }
  const lastLog=S.log.length?S.log[S.log.length-1]:'';

  // Actions (always the same row, so nothing jumps) and the hand
  let acts='',handArea='';
  const H=online?[]:humanSeats();
  if(!online&&S.phase==='play'&&v<0&&H.length>1&&S.humans[S.turn]){
    handArea=`<div class="passbox"><div><b>${esc(seatName(S.turn))}'s turn.</b> Pass the phone over.</div><button class="btn primary big" data-act="reveal">Show ${esc(seatName(S.turn))}'s cards</button></div>`;
  }else if(v>=0){
    const hand=S.hands[v];
    const p=sel.card?hand.find(c=>c.id===sel.card):null;
    const selItems=sel.items.map(id=>S.table.find(t=>t.id===id)).filter(Boolean);
    let canTake=false,builds=[],canDrop=false;
    if(myTurn&&!p)say=hintNote||'Pick a card from your hand.';
    if(myTurn&&p){
      canTake=selItems.length>0&&checkCapture(p,selItems)&&postOK(v,{type:'capture',card:p,items:sel.items});
      builds=selItems.length?buildOptions(p,selItems,hand).filter(o=>postOK(v,{type:'build',card:p,items:sel.items,V:o.V})):[];
      const trailOK=postOK(v,{type:'trail',card:p,items:[]});
      canDrop=!selItems.length&&trailOK;
      if(hintNote)say=hintNote;
      else if(!selItems.length){
        say=trailOK?`Tap table cards to take or build with ${lbl(p)}, or drop it.`:`You own a build, so you can't drop. Take or build with ${lbl(p)}.`;
        if(!trailOK)warn=true;
      }else if(!canTake&&!builds.length){
        warn=true;
        if(isFace(p))say=`${rn(p.r)}s only take other ${rn(p.r)}s.`;
        else{
          const own=S.table.filter(it=>it.type==='build'&&it.owner===v);
          const needKeep=own.some(b=>b.value===p.r)&&hand.filter(c=>c.r===p.r).length===1&&!sel.items.some(id=>own.find(b=>b.id===id&&b.value===p.r));
          say=needKeep?`Keep your ${rn(p.r)}: it's the card that takes your build.`:`Doesn't work. Takes must add up to ${p.r}; builds need a matching card in your hand.`;
        }
      }else say=canTake?`Take ${selItems.length} with ${lbl(p)}${builds.length?', or build':''}.`:`Build with ${lbl(p)}.`;
    }
    const dis=myTurn?'':'disabled';
    acts=`<div class="actions">
      ${(sel.card||sel.items.length)&&myTurn?`<button class="act act-hint" data-act="clear">${ICON.quit}<span>Clear</span></button>`:''}
      <button class="act act-drop" data-act="drop" ${canDrop?'':'disabled'}><span>Drop</span></button>
      ${builds.length?builds.map(o=>`<button class="act act-build" data-act="build" data-v="${o.V}"><span>Build ${o.V}${o.multiple?' ×2':''}</span></button>`).join(''):`<button class="act act-build" disabled><span>Build</span></button>`}
      <button class="act act-take" data-act="take" ${canTake?'':'disabled'}><span>Take</span></button>
    </div>`;
    const k=hand.length;
    const handHTML=hand.map((c,i)=>{const off=i-(k-1)/2,isSel=sel.card===c.id;
      return `<button class="hcard ${isSel?'sel':''}" style="rotate:${off*5}deg;translate:0 ${Math.abs(off)*5-(isSel?14:0)}px" data-hand="${c.id}" ${myTurn?'':'disabled'} aria-pressed="${isSel}">${cardHTML(c)}</button>`}).join('');
    handArea=`<div class="hand" aria-label="${esc(seatName(v))}'s hand">${handHTML||'<span class="status">No cards</span>'}</div>`;
  }else{
    handArea=`<div class="passbox"><div class="status">${esc(seatName(S.turn))} is playing…</div></div>`;
  }
  if(!say)say=lastLog;

  const stale=online&&ON.stale?`<div class="say warn" style="flex:none;text-align:center">Can't reach the game. What you see may be out of date.</div>`:'';
  return `<div class="top">${scoreTabHTML()}
    ${menuHTML(hintBtn(v,myTurn))}</div>
  ${stale}
  <div class="tabletop">
    <div class="cloth"></div><div class="lamp"></div>
    <div class="decor d-plate">${DECOR.plate}</div><div class="decor d-glass">${DECOR.glass}</div><div class="decor d-cup">${DECOR.cup}</div><div class="decor d-crumbs">${DECOR.crumbs}</div>
    ${seatsOrder.map(seatHTML).join('')}
    ${deckHTML()}
    <div class="felt ${S.n===4?'four':''}" aria-label="Table">${cards}</div>
  </div>
  <div class="dock">
    <div class="dockrow">${note}<div class="say ${warn?'warn':''}" aria-live="polite">${esc(say)}</div></div>
    ${acts}
    ${handArea}
  </div>
  ${S.phase==='dealEnd'||S.phase==='over'?scorecardHTML():''}`;
}

/* ---------- local play ---------- */
function resetSel(){sel={card:null,items:[]};hintNote=''}
function tick(){
  clearTimeout(timer);
  if(online||screen!=='game'||!S||S.phase!=='play'||S.pending)return;
  const seat=S.turn;if(S.humans[seat])return;
  // Bots take a moment to think, show the card they're playing, then play it.
  const think=isB()&&!S.trick.length&&S.lastTrick?1700:1000;
  timer=setTimeout(()=>{
    const m=gBest(seat);
    if(m.type==='swap'){gApply(seat,m);render();tick();return}
    S.pending={seat,m};render();
    timer=setTimeout(()=>{S.pending=null;gApply(seat,m);render();tick()},isB()?(S.trick.length===S.n-1?1300:1000):m.type==='trail'?1000:1400);
  },think);
}
function humanMove(m){
  const v=viewerSeat();gApply(v,m);resetSel();render();
  if(online)pushState();else tick();
}
function localNewGame(){
  if(cfg.game==='bisca'){bLocalNew();stamp();return}
  newGame({n:4,teams:cfg.teams,sweeps:cfg.sweeps,target:cfg.target,names:cfg.seats.map(s=>s.name),humans:cfg.seats.map(s=>s.human)});stamp();
}

/* ---------- online ---------- */
function errMsg(e){
  const c=String((e&&(e.code||e.message))||'');
  if(/PERMISSION|permission/.test(c))return "The game server said no. Close the app, open it again and retry.";
  if(/network|offline|disconnect/i.test(c))return "Can't reach the game server. Check your connection.";
  return 'Something went wrong. Try again.';
}
function normalize(d){
  if(!d.seats){
    d.n=2;
    d.seats=[0,1].map(i=>({uid:(d.members||[])[i]||null,name:(d.names||[])[i]||'',bot:false}));
  }
  d.n=d.n||d.seats.length;
  return d;
}
async function initOnline(){
  try{
    const fb=await window.fbReady;
    if(!fb){ON.unavailable=true;softRender();return}
    ON.db=fb;ON.uid=fb.uid;ON.canWrite=true;ON.ready=true;
    if(prof)saveProf();
    softRender();loadMine();
  }catch(e){ON.unavailable=true;softRender()}
}
async function loadMine(){
  if(!ON.ready)return;
  try{ON.mine=await ON.db.myGames();if(screen==='setup')softRender()}catch(e){}
}
const CODE_CH='ABCDEFGHJKLMNPQRSTUVWXYZ';
function mkCode(){let s='';for(let i=0;i<4;i++)s+=CODE_CH[Math.floor(Math.random()*CODE_CH.length)];return s}
function needNick(){const n=(prof&&prof.name||'').trim();if(!n){ON.msg='Type your name first.';render();return null}return n}
function startIfFull(d){
  if(d.state||!d.seats.every(x=>x.bot||x.uid))return;
  if(d.game==='bisca'){
    const b=d.settings.bisca||{};
    bNew({n:d.n,teams:d.n===4,names:d.seats.map((x,i)=>x.name||'Player '+(i+1)),humans:d.seats.map(x=>!x.bot),hs:d.n===2?b.hs:3,swap2:b.swap2,follow:b.follow,matchTo:b.matchTo});stamp(d.settings.hints??-1);
    d.state=clean(S);d.status='playing';S=null;return;
  }
  newGame({n:d.n,teams:d.n===4,sweeps:d.settings.sweeps,target:d.settings.target,names:d.seats.map((x,i)=>x.name||'Player '+(i+1)),humans:d.seats.map(x=>!x.bot)});stamp(d.settings.hints??-1);
  d.state=clean(S);d.status='playing';S=null;
}
async function createOnline(){
  const nick=needNick();if(!nick)return;
  ON.msg='';
  try{
    let code,ref;
    for(let t=0;t<6;t++){code=mkCode();ref=ON.db.doc('games/'+code);const s=await ref.get();if(!s.exists)break}
    const n=cfg.on.n;
    const seats=n===2?[{uid:ON.uid,name:nick,bot:false},{uid:null,name:'',bot:false}]
      :[0,1,2,3].map(i=>i===0?{uid:ON.uid,name:nick,bot:false}:cfg.on.person[i]?{uid:null,name:'',bot:false}:{uid:null,name:BOTS[i-1],bot:true});
    const d={code,n,game:cfg.game,seats,members:[ON.uid],state:null,rev:0,status:'waiting',updatedAt:Date.now(),settings:{sweeps:cfg.sweeps,target:cfg.target,bisca:bOpts(),hints:hintCap()}};
    startIfFull(d);
    await ref.set(clean(d));ON.db.track(code);
    attach(ref);
  }catch(e){ON.msg=errMsg(e);render()}
}
async function joinOnline(raw,seatChoice){
  const code=(raw||'').toUpperCase().replace(/[^A-Z]/g,'');
  if(code.length!==4){ON.msg='Game codes are 4 letters.';render();return}
  try{
    const ref=ON.db.doc('games/'+code);let s=await ref.get();
    if(!s.exists){ON.msg=`No game with code ${code}. Check the letters.`;ON.pick=null;render();return}
    let d=normalize(clean(s.data()));
    if(d.members.includes(ON.uid)){ON.pick=null;attach(ref);return}
    const nick=needNick();if(!nick)return;
    const open=d.seats.map((x,i)=>!x.bot&&!x.uid?i:-1).filter(i=>i>=0);
    if(!open.length){ON.msg='That game is full.';ON.pick=null;render();return}
    if(seatChoice==null&&open.length>1&&d.n===4){ON.pick={code,d,open};ON.msg='';render();return}
    const seat=seatChoice!=null?seatChoice:open[0];
    let fail='';
    const res=await ref.transact(cur=>{
      fail='';const d=normalize(cur);
      if(d.members.includes(ON.uid))return d;
      if(d.seats[seat].uid||d.seats[seat].bot){fail='taken';return undefined}
      d.seats[seat]={uid:ON.uid,name:nick,bot:false};d.members=[...d.members,ON.uid];
      startIfFull(d);d.rev=(d.rev||0)+1;d.updatedAt=Date.now();return d;
    });
    if(!res.committed){ON.msg=fail==='taken'?'Someone just took that seat. Try again.':'Couldn\'t join. Try again.';ON.pick=null;render();return}
    ON.db.track(code);
    ON.pick=null;S=null;attach(ref);
  }catch(e){ON.msg=errMsg(e);ON.pick=null;render()}
}
function detach(){
  if(ON.unsub)ON.unsub();
  ON.unsub=null;clearTimeout(ON.loadTimer);clearInterval(ON.poll);clearTimeout(ON.botTimer);
  online=false;ON.ref=null;ON.data=null;ON.seat=-1;ON.busy=false;ON.stale=false;ON.copied=false;ON.here=new Set();
  if(ON.chan){const c=ON.chan;ON.chan=null;try{c.leave().catch(()=>{})}catch(e){}}
}
function applyDoc(snap){
  if(!snap.exists){ON.data=null;S=null;ON.msg='That game no longer exists.';ON.stale=true;render();return}
  const d=normalize(clean(snap.data()));
  const prevRev=ON.data?ON.data.rev:-1;
  if(ON.data&&d.rev<prevRev)return;
  if(ON.data&&d.rev===prevRev&&(S||!d.state))return;
  ON.data=d;ON.seat=d.seats.findIndex(x=>x.uid===ON.uid);
  if(d.state){S=d.state;resetSel()}else S=null;
  if(ON.chan)ON.chan.presence({seat:ON.seat}).catch(()=>{});
  render();botCheck();
}
let fetching=false;
async function fetchLatest(){
  if(!ON.ref||fetching||ON.busy)return;
  fetching=true;const ref=ON.ref;
  try{const s=await ref.get();if(ref===ON.ref){clearTimeout(ON.loadTimer);ON.stale=false;applyDoc(s)}}catch(e){}
  fetching=false;
}
function joinChannel(code){
  const ch=ON.db.channel(code,seats=>{
    const here=new Set(seats.filter(x=>typeof x==='number'));
    const changed=[...here].sort().join()!==[...ON.here].sort().join();
    ON.here=here;
    if(changed){render();botCheck()}
  });
  ON.chan=ch;
  if(ON.seat>=0)ch.presence({seat:ON.seat});
}
function attach(ref){
  detach();clearTimeout(timer);
  ON.ref=ref;online=true;screen='game';S=null;ON.msg='';resetSel();render();
  ON.loadTimer=setTimeout(()=>{ON.stale=true;render()},10000);
  ON.unsub=ref.onSnapshot(snap=>{
    if(!snap.metadata.fromCache){clearTimeout(ON.loadTimer);ON.stale=false}
    applyDoc(snap);
  },()=>{clearTimeout(ON.loadTimer);ON.stale=true;ON.msg='Lost the connection to this game. Go back and resume it.';render()});
  joinChannel(ref.id);
}
async function pushState(){
  const base=ON.data.rev||0;
  const next=Object.assign({},ON.data,{state:S,rev:base+1,updatedAt:Date.now(),status:S.phase==='over'?'over':'playing'});
  ON.data=next;ON.busy=true;render();
  try{
    const res=await ON.ref.transact(cur=>((cur.rev||0)===base?clean(next):undefined));
    if(!res.committed&&res.data){ON.data=null;ON.busy=false;applyDoc({exists:true,data:()=>res.data});return}
  }catch(e){ON.msg=errMsg(e);ON.stale=true}
  ON.busy=false;render();botCheck();
}
// Bots in online games are played by the lowest-numbered person's phone that currently has the game open.
function amBotDriver(){
  if(!S||!ON.data||ON.seat<0)return false;
  const humans=ON.data.seats.map((x,i)=>!x.bot?i:-1).filter(i=>i>=0);
  if(!ON.chan)return ON.seat===humans[0];
  const present=humans.filter(i=>i===ON.seat||ON.here.has(i));
  return present.length>0&&Math.min(...present)===ON.seat;
}
function botCheck(){
  clearTimeout(ON.botTimer);
  if(!online||!S||S.phase!=='play'||S.humans[S.turn]||ON.busy||S.pending)return;
  if(!amBotDriver())return;
  const rev=ON.data.rev;
  ON.botTimer=setTimeout(async()=>{
    if(!online||!ON.data||ON.data.rev!==rev||!S||S.humans[S.turn]||S.phase!=='play')return;
    const seat=S.turn,m=gBest(seat);
    if(m.type==='swap'){gApply(seat,m);render();pushState();return}
    S.pending={seat,m};render();
    ON.botTimer=setTimeout(()=>{
      if(!ON.data||ON.data.rev!==rev||!S){return}
      S.pending=null;gApply(seat,m);render();pushState();
    },isB()?1100:1300);
  },isB()&&S&&!S.trick.length&&S.lastTrick?1600:1000);
}
function leaveOnline(){detach();screen='setup';S=null;render();loadMine()}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&online)fetchLatest()});

/* ---------- events ---------- */
// Score sheet: hold the score tab to read it (lets go = closes); a quick tap pins it open until the next tap.
let peekT=0;
app.addEventListener('pointerdown',e=>{
  if(!e.target.closest('[data-peek]'))return;
  e.preventDefault();
  if(peek==='pin'){peek=null;drawPeek();return}
  peek='hold';peekT=Date.now();drawPeek();
});
document.addEventListener('pointerup',()=>{if(peek==='hold'){if(Date.now()-peekT<300)peek='pin';else peek=null;drawPeek()}});
document.addEventListener('pointercancel',()=>{if(peek==='hold'){peek=null;drawPeek()}});
document.getElementById('peek').addEventListener('click',()=>{if(peek==='pin'&&Date.now()-peekT>350){peek=null;drawPeek()}});
app.addEventListener('contextmenu',e=>{if(e.target.closest('[data-peek]'))e.preventDefault()});
app.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.closest('[data-peek]')){e.preventDefault();peek=peek?null:'pin';peekT=0;drawPeek()}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&peek){peek=null;drawPeek()}});
app.addEventListener('input',e=>{
  const t=e.target;
  if(t.dataset.name!==undefined){const i=+t.dataset.name;cfg.seats[i].name=t.value.trim()||['You','Avó Rosa','Tio Zé','Tia Lurdes'][i];saveCfg()}
  if(t.dataset.nick!==undefined){cfg.nick=t.value.trim();saveCfg()}
});
app.addEventListener('keydown',e=>{
  if(e.key!=='Enter')return;
  if(e.target.id==='join-code')joinOnline(e.target.value);
  if(e.target.id==='welcome-name'&&setName(e.target.value))render();
  if(e.target.id==='rename'&&setName(e.target.value)){renaming=false;render()}
});
const inviteURL=code=>location.origin+location.pathname+'?join='+encodeURIComponent(code||'');
app.addEventListener('click',e=>{
  const t=e.target.closest('[data-act],[data-hand],[data-item]');
  if(!t)return;
  if(t.dataset.hand){const id=t.dataset.hand;
    if(isB()&&sel.card===id){const v=viewerSeat(),c=S.hands[v].find(x=>x.id===id);if(c&&bPlayable(v).some(x=>x.id===id)){humanMove({type:'play',card:c});return}}
    sel.card=sel.card===id&&!isB()?null:id;hintNote='';render();return}
  if(t.dataset.item){const id=t.dataset.item;sel.items=sel.items.includes(id)?sel.items.filter(x=>x!==id):[...sel.items,id];hintNote='';render();return}
  const a=t.dataset.act;
  if(a==='closeRules'&&e.target.closest('[data-stop]')&&!e.target.closest('button'))return;
  if(a!=='quit')quitArm=false;
  const v=screen==='game'&&S?viewerSeat():-1;
  switch(a){
    case 'mode':cfg.mode=t.dataset.v;ON.msg='';saveCfg();break;
    case 'teams':cfg.teams=t.dataset.v==='1';saveCfg();break;
    case 'human':cfg.seats[+t.dataset.i].human=t.dataset.v==='1';saveCfg();break;
    case 'onn':cfg.on.n=+t.dataset.v;saveCfg();break;
    case 'onperson':cfg.on.person[+t.dataset.i]=t.dataset.v==='1';saveCfg();break;
    case 'target':cfg.target=+t.dataset.v;saveCfg();break;
    case 'sweeps':cfg.sweeps=t.dataset.v==='1';saveCfg();break;
    case 'rules':showRules=true;break;
    case 'table':sheet='table';break;
    case 'settings':sheet='settings';break;
    case 'closeSheet':if(e.target.closest('[data-stop]')&&!e.target.closest('button'))return;sheet=null;renaming=false;break;
    case 'game':cfg.game=t.dataset.v;saveCfg();break;
    case 'bn':cfg.bisca=Object.assign(bOpts(),{n:+t.dataset.v});saveCfg();break;
    case 'bhs':cfg.bisca=Object.assign(bOpts(),{hs:+t.dataset.v});saveCfg();break;
    case 'bswap2':cfg.bisca=Object.assign(bOpts(),{swap2:t.dataset.v==='1'});saveCfg();break;
    case 'bfollow':cfg.bisca=Object.assign(bOpts(),{follow:t.dataset.v==='1'});saveCfg();break;
    case 'bmatch':cfg.bisca=Object.assign(bOpts(),{matchTo:+t.dataset.v});saveCfg();break;
    case 'bplay':{const c=S.hands[v].find(x=>x.id===sel.card);if(c)humanMove({type:'play',card:c});return}
    case 'bswap':humanMove({type:'swap'});return;
    case 'welcome':if(!setName((document.getElementById('welcome-name')||{}).value))return;if(pendingJoin&&ON.ready){const q=pendingJoin;pendingJoin=null;render();joinOnline(q);return}break;
    case 'rename':renaming=!renaming;break;
    case 'saveName':if(setName((document.getElementById('rename')||{}).value))renaming=false;break;
    case 'install':if(installEvt){installEvt.prompt();installEvt.userChoice.finally(()=>{installEvt=null;render()})}return;
    case 'share':{const code=ON.data&&ON.data.code;navigator.share({title:'Cartas',text:`Come play ${ON.data&&ON.data.game==='bisca'?'Bisca':'Casino'} with me. Game code ${code}`,url:inviteURL(code)}).catch(()=>{});return}
    case 'skins':showSkins=true;break;
    case 'closeSkins':if(e.target.closest('[data-stop]')&&!e.target.closest('button'))return;showSkins=false;break;
    case 'skin':skin=t.dataset.v;try{localStorage.setItem('casino-skin',skin)}catch(err){}applySkin();break;
    case 'closeRules':showRules=false;break;
    case 'start':localNewGame();online=false;screen='game';resetSel();render();tick();return;
    case 'create':createOnline();return;
    case 'join':joinOnline((document.getElementById('join-code')||{}).value);return;
    case 'pickseat':joinOnline(ON.pick.code,+t.dataset.i);return;
    case 'cancelpick':ON.pick=null;break;
    case 'resume':attach(ON.db.doc('games/'+t.dataset.code));return;
    case 'copy':{const code=inviteURL(ON.data&&ON.data.code);
      const done=()=>{ON.copied=true;render()};
      const fallback=()=>{const el=document.getElementById('game-code');if(el){const r=document.createRange();r.selectNodeContents(el);const s=getSelection();s.removeAllRanges();s.addRange(r)}};
      try{navigator.clipboard.writeText(code).then(done,fallback)}catch(err){fallback()}
      return}
    case 'leave':leaveOnline();return;
    case 'reveal':S.revealed=S.turn;resetSel();break;
    case 'take':{const p=S.hands[v].find(c=>c.id===sel.card);humanMove({type:'capture',card:p,items:[...sel.items]});return}
    case 'build':{const p=S.hands[v].find(c=>c.id===sel.card);const V=+t.dataset.v;const o=buildOptions(p,sel.items.map(id=>S.table.find(x=>x.id===id)),S.hands[v]).find(x=>x.V===V);humanMove({type:'build',card:p,items:[...sel.items],V,multiple:o.multiple});return}
    case 'drop':{const p=S.hands[v].find(c=>c.id===sel.card);humanMove({type:'trail',card:p,items:[]});return}
    case 'hints':cfg.hints=+t.dataset.v;saveCfg();break;
    case 'hint':if(!S||S.hintCap===0||hintsLeft(v)<=0)return;
      if(S.hintCap>0){S.hintsUsed=S.hintsUsed||Array(S.n).fill(0);S.hintsUsed[v]++}
      if(isB()){const m=bBest(v);if(m.type==='swap'){sel={card:null,items:[]};hintNote=`Hint: swap your 2 for the ${lbl(S.trump)}.`}else{sel={card:m.card.id,items:[]};hintNote=`Hint: play the ${lbl(m.card)}.`}break}
    {const m=bestMove(v,0);sel={card:m.card.id,items:[...m.items]};
      hintNote=m.type==='capture'?`Hint: take with ${lbl(m.card)}.`:m.type==='build'?`Hint: build ${m.V} with ${lbl(m.card)}.`:`Hint: drop ${lbl(m.card)}.`;break}
    case 'clear':resetSel();break;
    case 'next':if(S.phase!=='dealEnd')return;gNext();resetSel();render();if(online)pushState();else tick();return;
    case 'rematch':
      if(online){const hc=S.hintCap??-1;if(isB())bNew({n:S.n,teams:S.teams,names:S.names,humans:S.humans,hs:S.hs,swap2:S.swap2,follow:S.follow,matchTo:S.matchTo});else newGame({n:S.n,teams:S.teams,sweeps:S.sweepsOn,target:S.target,names:S.names,humans:S.humans});stamp(hc);resetSel();render();pushState()}
      else{localNewGame();resetSel();render();tick()}
      return;
    case 'setup':screen='setup';S=null;clearTimeout(timer);break;
    case 'quit':
      if(online){leaveOnline();return}
      if(!quitArm){quitArm=true;render();setTimeout(()=>{if(quitArm){quitArm=false;if(screen==='game')render()}},2500);return}
      quitArm=false;screen='setup';S=null;clearTimeout(timer);break;
  }
  render();
});

function start(){
  if(prof){cfg.nick=prof.name;cfg.seats[0].name=prof.name}
  const q=new URLSearchParams(location.search).get('join');
  render();
  initOnline().then(()=>{
    if(!q)return;
    history.replaceState(null,'',location.pathname);
    cfg.mode='online';saveCfg();
    const go=()=>{if(ON.ready)joinOnline(q);else render()};
    if(prof)go();else pendingJoin=q;
  });
}
let pendingJoin=null;
start();
