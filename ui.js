const app=document.getElementById('app');
const APPV=(document.querySelector('script[src^="ui.js"]')?.getAttribute('src').split('v=')[1])||'?';
let renaming=false,sheet=null,installEvt=null,screen='setup',sel={card:null,items:[]},showRules=false,showSkins=false,peek=null,quitArm=false,timer=null,hintNote='',online=false;
const SKINS=[
  {id:'kitchen',name:'Kitchen table',note:'Late night, cream cloth, dishes still out',sw:'linear-gradient(135deg,#6d4024 0 22%,#e6dcc2 22% 100%)',c:['#f4f0e6','#9c2027']},
  {id:'xmas',name:'Christmas',note:'Fairy lights, bolo rei and snow',sw:'repeating-linear-gradient(90deg,rgba(20,70,40,.6) 0 8px,transparent 8px 22px),repeating-linear-gradient(0deg,rgba(20,70,40,.6) 0 8px,transparent 8px 22px),#9e1622',c:['#fbf6ea','#a3121f']},
  {id:'contrast',name:'High contrast',note:'Big, bold and easy to read',sw:'linear-gradient(135deg,#000 0 50%,#ffd400 50% 100%)',c:['#ffffff','#000000']},
  {id:'light',name:'Light',note:'Bright daytime kitchen',sw:'linear-gradient(135deg,#c8955f 0 22%,#f4eedd 22% 100%)',c:['#f4f0e6','#9c2027']},
  {id:'dark',name:'Dark',note:'Plain and easy on the eyes',sw:'#1c1f24',c:['#e9ebee','#2e3b52']},
  {id:'classic',name:'Casino',note:'Green felt and a brass rail',sw:'radial-gradient(#2f7d4c,#164428)',c:['#f4f0e6','#1d3e7a']},
  {id:'future',name:'Futuristic',note:'Neon on black glass',sw:'linear-gradient(135deg,#0d1a2e,#05070e)',c:['#eef6ff','#00e5ff']},
  {id:'oldtime',name:'Old-timey',note:'Velvet, mahogany, parchment',sw:'radial-gradient(#6e1a22,#3a150c)',c:['#efe4c8','#1f3b2a']},
  {id:'pixel',name:'Pixel',note:'Chunky blocks, grass, stone and planks',sw:'linear-gradient(180deg,#5fae3c 0 30%,#8b5a2b 30% 100%)',c:['#f2efe6','#3c8d2f']}];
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
  if(!c.on.res)c.on.res={};
  if(!c.mode)c.mode='local';
  if(typeof c.nick!=='string')c.nick='';
  if(!['bisca','arrisca'].includes(c.game))c.game='casino';
  if(!c.bisca)c.bisca={n:2,hs:3,swap2:true,follow:false,matchTo:4};
  if(!c.arrisca)c.arrisca={n:4,target:200};
  if(typeof c.buzz!=='boolean')c.buzz=true;
  if(typeof c.party!=='boolean')c.party=true;
  c.v=4;c.seats[0].human=true;
  return c;
}
try{cfg=migrate(JSON.parse(localStorage.getItem('casino-cfg')))}catch(e){cfg=migrate(null)}
if(cfg.cn===2){cfg.seats[1].off=cfg.seats[3].off=true;delete cfg.cn}
let prof=null;
try{prof=JSON.parse(localStorage.getItem('casino-profile'))}catch(e){}
if(!prof||typeof prof.name!=='string'||!prof.name)prof=null;
const blankStats=()=>({solo:{p:0,w:0},team:{p:0,w:0},pass:{p:0,w:0},online:{p:0,w:0},streak:0,best:0,done:[]});
if(prof&&!prof.stats)prof.stats=blankStats();
// Every person has a permanent player id. Names can change; the leaderboard follows the id.
const newPid=()=>'p'+Math.random().toString(36).slice(2,10)+Date.now().toString(36).slice(-4);
if(prof&&!prof.was)prof.was=[String(prof.name).trim().toLowerCase()];
if(prof&&!prof.pid){prof.pid=newPid();try{localStorage.setItem('casino-profile',JSON.stringify(prof))}catch(e){}}
// Ask the browser not to clear our storage (Safari wipes sites you haven't opened for a week unless they're installed).
function keepStorage(){try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist().catch(()=>{})}catch(e){}}
function saveProf(){
  try{localStorage.setItem('casino-profile',JSON.stringify(prof))}catch(e){}
  if(ON.db&&ON.db.saveProfile)ON.db.saveProfile({name:prof.name,pid:prof.pid,stats:prof.stats});
  if(ON.famOK&&ON.db.saveName)ON.db.saveName(prof.pid,prof.name,prof.was||[],prof.face);
  people=null;
}
// New profile (or a rename, which keeps the same id). Pass pid to take over an existing family profile on this phone.
function setName(n,pid){
  n=(n||'').trim().slice(0,12);if(!n)return false;
  if(!prof)prof={name:n,pid:pid||newPid(),stats:blankStats(),since:Date.now(),was:[]};
  else{if(nameKey(prof.name)!==nameKey(n))prof.was=[...new Set([...(prof.was||[]),nameKey(prof.name)])].slice(-10);prof.name=n}
  // a profile also owns every name it has used, so games saved under an old or typed-in name stay with it
  prof.was=prof.was||[];
  const prev=(nameOverrides||{})[prof.pid];if(prev&&prev.was)prof.was=[...new Set([...(prof.was||[]),...prev.was])].slice(-10);
  if(!prof.was.includes(nameKey(n)))prof.was=[...prof.was,nameKey(n)].slice(-10);
  if(nameOverrides)nameOverrides[prof.pid]={name:n,at:Date.now(),was:prof.was};
  cfg.nick=n;cfg.seats[0].name=n;saveCfg();saveProf();keepStorage();return true;
}
const hintCap=()=>typeof cfg.hints==='number'?cfg.hints:3; // 0 off, -1 unlimited, else per player per game
const botLvl=()=>[0,1,2].includes(cfg.bots)?cfg.bots:1;
const stamp=(cap=hintCap(),lvl=botLvl())=>{S.lvl=lvl;S.gid=Math.random().toString(36).slice(2,10);S.startedAt=Date.now();logStart();S.hintCap=cap;S.hintsUsed=Array(S.n).fill(0)};
const hintsLeft=v=>{const c=S.hintCap;if(c===undefined||c<0)return Infinity;return Math.max(0,c-((S.hintsUsed||[])[v]||0))};
function hintBtn(v,myTurn){
  if(S.hintCap===0)return '';
  const left=hintsLeft(v);
  return `<button class="ib hintib" data-act="hint" aria-label="Hint${left===Infinity?'':`, ${left} left`}" ${myTurn&&left>0?'':'disabled'}>${ICON.bulb}${left===Infinity?'':`<em>${left}</em>`}</button>`;
}
function botsPanel(){
  const l=botLvl(),b=(v,t)=>`<button data-act="bots" data-v="${v}" aria-pressed="${l===v}">${t}</button>`;
  const what=['Easy bots make plenty of mistakes. Good for little ones learning.','Normal bots play a fair, steady game.','Hard bots count cards and think a move ahead. Bring your A game.'][l];
  return `<div class="panel"><h3>Bots</h3><div class="seg">${b(0,'Easy')}${b(1,'Normal')}${b(2,'Hard')}</div>
    <div class="note">${what}${cfg.game==='arrisca'&&l===2?' Arrisca is mostly luck, so Hard plays like Normal there.':''}${cfg.mode==='online'?' Applies to bots in games you start.':''}</div></div>`;
}
const fxChip=(k,v,t)=>`<button data-act="fxPick" data-k="${k}" data-v="${v}" aria-pressed="${(cfg[k==='win'?'fxWin':'fxLose']||'mix')===v}">${t}</button>`;
function fxPickHTML(){
  return `<h4 class="fxh">When you win</h4><div class="chips">${fxChip('win','mix','Surprise me')}${Object.entries(FX_WIN).map(([k,t])=>fxChip('win',k,t)).join('')}</div>
    <h4 class="fxh">When you lose</h4><div class="chips">${fxChip('lose','mix','Surprise me')}${Object.entries(FX_LOSE).map(([k,t])=>fxChip('lose',k,t)).join('')}</div>
    <p class="note">Tap one to preview it.</p>`;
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
  const bk=isB()?(st.bisca||(st.bisca=blankStats())):isA()?(st.arrisca||(st.arrisca=blankStats())):st;
  bk[kind].p++;if(won)bk[kind].w++;
  if(!online&&humans===1&&!isA()&&!isB()){st.streak=won?st.streak+1:0;st.best=Math.max(st.best,st.streak)}
  st.done=[...st.done,S.gid].slice(-40);
  st.skins=st.skins||{};st.skins[skin]=(st.skins[skin]||0)+1;
  saveProf();shareSkin();postResult();
}
function saveCfg(){try{localStorage.setItem('casino-cfg',JSON.stringify(cfg))}catch(e){}}
const esc=s=>String(s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[ch]);
const clean=o=>JSON.parse(JSON.stringify(o));

/* ---------- drawing helpers ---------- */
function cardHTML(c){
  const f=isFace(c),x=skin==='xmas'&&(f||c.r===1);
  const mid=x?XFIG(c):f?`<span>${rn(c.r)}</span>`:SYM[c.s];
  return `<div class="card s-${c.s} ${isRed(c)?'red':''} ${f?'face':''} ${x?'xfig':''}" data-cid="${c.id}" aria-label="${rn(c.r)} of ${({S:'spades',H:'hearts',D:'diamonds',C:'clubs'})[c.s]}"><span class="tl">${rn(c.r)}<br>${SYM[c.s]}</span><span class="mid">${mid}</span><span class="br">${rn(c.r)}<br>${SYM[c.s]}</span></div>`;
}
// Christmas court cards: Santa (K), Mrs Claus (Q), an elf (J); aces are a bauble. Suit colour runs through each figure.
const XSKIN='#f6cba9',XCHEEK='#ef8f8f';
function XFIG(c){
  const red=isRed(c),k=red?'#c0122b':'#1d6b3a',k2=red?'#8e0d20':'#124a27';
  const eyes=`<circle cx="25.5" cy="43" r="1.7" fill="#2a1a12"/><circle cx="34.5" cy="43" r="1.7" fill="#2a1a12"/><circle cx="21.5" cy="48" r="3" fill="${XCHEEK}" opacity=".75"/><circle cx="38.5" cy="48" r="3" fill="${XCHEEK}" opacity=".75"/>`;
  let g='';
  if(c.r===13)g=`<path d="M11 36 C14 18 30 8 46 10 C52 11 54 16 52 20 C46 16 42 22 47 36 Z" fill="#c0122b"/><path d="M40 13 C46 11 50 14 50 18" stroke="#8e0d20" stroke-width="2" fill="none"/><circle cx="51" cy="20" r="5.5" fill="#fff"/>
    <circle cx="30" cy="44" r="12.5" fill="${XSKIN}"/>${eyes}<path d="M22 39.5q3.5-2.5 7 0M31 39.5q3.5-2.5 7 0" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round"/>
    <path d="M13 44 Q12 75 30 77 Q48 75 47 44 Q42 55 30 55 Q18 55 13 44 Z" fill="#fff"/><path d="M18 60q12 8 24 0M20 67q10 6 20 0" stroke="#e3e3e3" stroke-width="1.4" fill="none"/>
    <ellipse cx="25" cy="52.5" rx="6" ry="3.2" fill="#fff"/><ellipse cx="35" cy="52.5" rx="6" ry="3.2" fill="#fff"/><circle cx="30" cy="48.5" r="2.8" fill="#e8907e"/>
    <rect x="9" y="31" width="42" height="9" rx="4.5" fill="#fff"/><path d="M27 57q3 2 6 0" stroke="#b04040" stroke-width="1.4" fill="none" stroke-linecap="round"/>`;
  else if(c.r===12)g=`<circle cx="30" cy="22" r="8" fill="#f1efea"/><path d="M23 19q7-6 14 0" stroke="${k}" stroke-width="3.5" fill="none" stroke-linecap="round"/><circle cx="37" cy="17" r="2.4" fill="#c0122b"/><circle cx="34.5" cy="15.5" r="2" fill="#c0122b"/><path d="M38 20l5-2-2 4z" fill="#1d6b3a"/>
    <path d="M15 64 Q14 30 30 30 Q46 30 45 64 Z" fill="#ece9e2"/><circle cx="30" cy="44" r="12" fill="${XSKIN}"/>${eyes}
    <circle cx="25.5" cy="43" r="4.2" fill="none" stroke="#6a5a3a" stroke-width="1.3"/><circle cx="34.5" cy="43" r="4.2" fill="none" stroke="#6a5a3a" stroke-width="1.3"/><path d="M29.7 43h.6" stroke="#6a5a3a" stroke-width="1.3"/>
    <path d="M18 37 Q24 31 30 34 Q36 31 42 37 Q36 33 30 36 Q24 33 18 37 Z" fill="#fff"/><circle cx="30" cy="48" r="1.8" fill="#e8a088"/><path d="M26 51.5q4 3.5 8 0" stroke="#b03a4a" stroke-width="1.6" fill="none" stroke-linecap="round"/>
    <path d="M10 78 Q12 60 30 59 Q48 60 50 78 Z" fill="${k}"/><path d="M18 62 q4 5 8 1 q4 5 8 0 q4 5 8-1 L40 60 Q30 56 20 60 Z" fill="#fff"/><circle cx="30" cy="70" r="2" fill="#e9c46a"/>`;
  else if(c.r===11)g=`<path d="M8 42 L15 45 L14 51 Z" fill="${XSKIN}"/><path d="M52 42 L45 45 L46 51 Z" fill="${XSKIN}"/>
    <circle cx="30" cy="46" r="12" fill="${XSKIN}"/><path d="M19 40 q4-5 8-2 q3-4 7-1 q4-3 7 3" fill="#a0602c"/>${eyes.replace(/cy="43"/g,'cy="45"').replace(/cy="48"/g,'cy="50"')}
    <path d="M24 53q6 5 12 0" stroke="#9a3030" stroke-width="1.8" fill="none" stroke-linecap="round"/><circle cx="27" cy="49" r=".7" fill="#b0704a"/><circle cx="33" cy="49" r=".7" fill="#b0704a"/>
    <path d="M14 38 C18 24 30 16 40 10 C46 6 52 6 54 10 C46 12 44 20 46 38 Z" fill="#1d6b3a"/><path d="M14 38 C18 24 30 16 40 10" stroke="#124a27" stroke-width="1.4" fill="none"/>
    <path d="M12 34 l4 6 4-6 4 6 4-6 4 6 4-6 4 6 4-6 4 6v-4H12z" fill="${k===`#1d6b3a`?'#c0122b':k}"/><circle cx="55" cy="11" r="4" fill="#e9c46a" stroke="#a8841e" stroke-width="1"/><circle cx="55" cy="12.5" r="1" fill="#5a4410"/>
    <path d="M12 78 Q14 62 30 61 Q46 62 48 78 Z" fill="#1d6b3a"/><path d="M16 64 l5 6 4-6 5 6 5-6 4 6 5-6" stroke="#c0122b" stroke-width="3" fill="none" stroke-linejoin="round"/>`;
  else g=`<path d="M30 6v8" stroke="#a8841e" stroke-width="1.5"/><circle cx="30" cy="5" r="3" fill="none" stroke="#a8841e" stroke-width="1.5"/><rect x="24" y="13" width="12" height="7" rx="1.5" fill="#e9c46a" stroke="#a8841e"/>
    <circle cx="30" cy="44" r="24" fill="${k}"/><circle cx="30" cy="44" r="24" fill="url(#xbs)"/><path d="M7 38 Q30 30 53 38M7 50 Q30 58 53 50" stroke="#e9c46a" stroke-width="2.2" fill="none" opacity=".9"/>
    <text x="30" y="52" text-anchor="middle" font-size="22" fill="#fff" font-family="system-ui,sans-serif">${SYM[c.s]}</text>
    <defs><radialGradient id="xbs" cx=".32" cy=".3" r=".75"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset=".25" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></radialGradient></defs>`;
  return `<svg class="fig f${c.r}" viewBox="0 0 60 80" aria-hidden="true">${g}</svg>`;
}
const backHTML=(cls='')=>`<div class="card back ${cls}"></div>`;
function jit(id){let h=7;for(const ch of id)h=(h*31+ch.charCodeAt(0))>>>0;return{r:(h%11)-5,x:((h>>>4)%7)-3,y:((h>>>9)%7)-3}}

const DECOR={
  plate:`<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="48" fill="#f6f5f0"/><circle cx="50" cy="50" r="46" fill="none" stroke="#2a59a6" stroke-width="3"/><circle cx="50" cy="50" r="41" fill="none" stroke="#2a59a6" stroke-width="1.6" stroke-dasharray="2.5 3.5"/><circle cx="50" cy="50" r="30" fill="#eeece4"/><path d="M36 58c6-5 15-3 22 1s10 1 9-4" fill="none" stroke="#c98a3a" stroke-width="3" stroke-linecap="round" opacity=".55"/><circle cx="44" cy="44" r="1.6" fill="#b08a5c"/><circle cx="57" cy="47" r="1.2" fill="#b08a5c"/><circle cx="51" cy="40" r="1" fill="#b08a5c"/><rect x="58" y="20" width="3" height="56" rx="1.5" fill="#c8ccd2" transform="rotate(28 59 48)"/><rect x="64" y="22" width="3.5" height="52" rx="1.5" fill="#b9bec5" transform="rotate(28 66 48)"/></svg>`,
  glass:`<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44" fill="rgba(255,255,255,.18)" stroke="rgba(255,255,255,.75)" stroke-width="3"/><circle cx="50" cy="50" r="30" fill="rgba(120,10,35,.28)"/><circle cx="50" cy="50" r="12" fill="rgba(255,255,255,.35)"/><path d="M22 34a32 32 0 0 1 22-14" stroke="rgba(255,255,255,.9)" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`,
  cup:`<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="40" fill="#f4f3ee" stroke="#d9d6cc" stroke-width="1.5"/><rect x="66" y="44" width="20" height="12" rx="6" fill="#f4f3ee" stroke="#d9d6cc" stroke-width="1.5"/><circle cx="50" cy="50" r="22" fill="#fbfaf7" stroke="#d6d2c6" stroke-width="2"/><circle cx="50" cy="50" r="17" fill="#4a2c17"/><circle cx="50" cy="50" r="17" fill="none" stroke="#8a5a36" stroke-width="2"/><rect x="18" y="62" width="34" height="5" rx="2.5" fill="#c9cdd3" transform="rotate(-24 35 64)"/></svg>`,
  crumbs:`<svg viewBox="0 0 120 60" aria-hidden="true"><circle cx="20" cy="30" r="2.2" fill="#e9cf9c"/><circle cx="30" cy="22" r="1.4" fill="#e9cf9c"/><circle cx="46" cy="36" r="2.6" fill="#dcb97c"/><circle cx="60" cy="26" r="1.3" fill="#e9cf9c"/><circle cx="74" cy="40" r="1.8" fill="#dcb97c"/><circle cx="88" cy="30" r="5" fill="#c99b5a"/><circle cx="88" cy="30" r="3" fill="#b0824a"/><ellipse cx="104" cy="44" rx="6" ry="4" fill="#3f4a2a"/></svg>`
};

// Christmas table: bolo rei, a glass of port, hot chocolate, holly with a bauble
DECOR.bolo=`<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="49" fill="#f7f4ec"/><circle cx="50" cy="50" r="46" fill="none" stroke="#b8963c" stroke-width="2"/><path fill-rule="evenodd" fill="#c98a3a" d="M50 12a38 38 0 1 0 .01 0zM50 36a14 14 0 1 1-.01 0z"/><path fill-rule="evenodd" fill="#e2ad5c" opacity=".7" d="M50 17a33 33 0 1 0 .01 0zM50 33a17 17 0 1 1-.01 0z"/><g stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity=".85"><path d="M30 30l2 1M62 22l2-1M74 44l1 2M70 70l-2 1M40 76l-2-1M24 58l1-2M56 80l2 0M80 58l0 2"/></g><rect x="44" y="18" width="9" height="6" rx="2" fill="#c4142b"/><rect x="70" y="34" width="8" height="6" rx="2" fill="#3f8f3a" transform="rotate(40 74 37)"/><rect x="74" y="58" width="9" height="6" rx="2" fill="#f09a2a"/><rect x="56" y="74" width="8" height="6" rx="2" fill="#c4142b" transform="rotate(-20 60 77)"/><rect x="32" y="72" width="9" height="6" rx="2" fill="#3f8f3a"/><rect x="18" y="48" width="8" height="6" rx="2" fill="#f2cf3a" transform="rotate(70 22 51)"/><rect x="24" y="26" width="8" height="6" rx="2" fill="#f09a2a" transform="rotate(-35 28 29)"/><ellipse cx="60" cy="30" rx="3" ry="1.6" fill="#f3e3b8"/><ellipse cx="78" cy="48" rx="3" ry="1.6" fill="#f3e3b8" transform="rotate(60 78 48)"/><ellipse cx="44" cy="80" rx="3" ry="1.6" fill="#f3e3b8"/><ellipse cx="22" cy="40" rx="3" ry="1.6" fill="#f3e3b8" transform="rotate(80 22 40)"/></svg>`;
DECOR.port=`<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44" fill="rgba(255,255,255,.16)" stroke="rgba(255,240,210,.8)" stroke-width="3"/><circle cx="50" cy="50" r="32" fill="#6a0f1c"/><circle cx="50" cy="50" r="32" fill="none" stroke="#a3283a" stroke-width="3"/><path d="M28 40a24 24 0 0 1 16-14" stroke="rgba(255,255,255,.7)" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`;
DECOR.mug=`<svg viewBox="0 0 100 100" aria-hidden="true"><rect x="70" y="42" width="22" height="16" rx="8" fill="#b3172a"/><circle cx="50" cy="50" r="34" fill="#b3172a"/><circle cx="50" cy="50" r="34" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="1 7" stroke-linecap="round"/><circle cx="50" cy="50" r="26" fill="#5a3320"/><circle cx="50" cy="50" r="26" fill="none" stroke="#7a4a2e" stroke-width="2"/><rect x="38" y="40" width="10" height="10" rx="2.5" fill="#fff6f8" transform="rotate(15 43 45)"/><rect x="52" y="48" width="10" height="10" rx="2.5" fill="#fde4ea" transform="rotate(-20 57 53)"/><rect x="42" y="55" width="9" height="9" rx="2.5" fill="#fff" transform="rotate(35 46 59)"/></svg>`;
DECOR.holly=`<svg viewBox="0 0 120 80" aria-hidden="true"><ellipse cx="88" cy="46" rx="16" ry="22" fill="#7a4a24" transform="rotate(-30 88 46)"/><g fill="#5c3518"><path d="M78 30l8 4-8 3zM82 42l9 3-8 4zM86 54l9 2-7 5zM92 34l8 4-7 3zM96 46l8 3-7 4z"/></g><path d="M18 40c6-4 6-12 12-12-2 6 6 6 4 12 6-2 8 4 14 2-2 6 4 8 0 12-6-2-8 4-14 0 0 6-8 6-10 0-6 4-12-2-8-8-6-2-4-8 2-6z" fill="#1f6b33"/><path d="M22 46l26-6" stroke="#0f4a20" stroke-width="1.5"/><path d="M46 52c6-6 4-14 12-14-2 6 6 8 2 14 6 0 6 6 12 6-4 4 0 10-6 10-2-6-8-2-12-6-2 6-10 4-10-2-6 0-6-8 2-8z" fill="#2a8040"/><path d="M50 58l20 4" stroke="#145a28" stroke-width="1.5"/><circle cx="44" cy="44" r="5" fill="#c8102e"/><circle cx="52" cy="40" r="5" fill="#d61a38"/><circle cx="50" cy="49" r="5" fill="#b80d28"/><circle cx="43" cy="42" r="1.5" fill="#fff" opacity=".7"/><circle cx="51" cy="38" r="1.5" fill="#fff" opacity=".7"/><circle cx="24" cy="66" r="11" fill="#d4af37"/><circle cx="24" cy="66" r="11" fill="url(#bg)"/><defs><radialGradient id="bg" cx=".35" cy=".35" r=".7"><stop offset="0" stop-color="#fff6c8" stop-opacity=".9"/><stop offset=".4" stop-color="#e6c35a" stop-opacity="0"/><stop offset="1" stop-color="#7a5a10" stop-opacity=".6"/></radialGradient></defs><rect x="20" y="52" width="8" height="5" rx="1" fill="#b9b9b9"/></svg>`;
function lightsHTML(){
  const cols=['#ff3b3b','#ffd23f','#3bd16f','#4fb3ff','#ff8a3d','#ff5fd2'];let d='';
  for(let i=0;i<14;i++){const x=4+i*92/13,y=8+Math.sin(i*1.3)*3+(i%2?4:0);d+=`<i style="left:${x}%;top:${y}px;--c:${cols[i%6]};animation-delay:${(i*0.37)%2.2}s"></i>`}
  const swag='M0 4 Q12.5 22 25 6 Q37.5 22 50 6 Q62.5 22 75 6 Q87.5 22 100 4';
  const tin=(cls,path)=>`<svg class="${cls}" viewBox="0 0 100 24" preserveAspectRatio="none" aria-hidden="true"><path d="${path}" fill="none" stroke="#a8841e" stroke-width="9" stroke-linecap="round" vector-effect="non-scaling-stroke"/><path d="${path}" fill="none" stroke="#e9c46a" stroke-width="9" stroke-dasharray="1.2 2.2" vector-effect="non-scaling-stroke"/><path d="${path}" fill="none" stroke="#fff6c8" stroke-width="7" stroke-dasharray=".6 4.4" vector-effect="non-scaling-stroke" class="glint"/><path d="${path}" fill="none" stroke="#c0122b" stroke-width="5" stroke-dasharray=".8 5.2" stroke-dashoffset="2" vector-effect="non-scaling-stroke"/></svg>`;
  return `<div class="lights" aria-hidden="true">${tin('tinsel',swag)}<svg viewBox="0 0 100 20" preserveAspectRatio="none"><path d="M0 6 Q12 18 25 9 T50 10 T75 9 T100 6" fill="none" stroke="#1d3a26" stroke-width="1" vector-effect="non-scaling-stroke"/></svg>${d}</div><div class="tinsel-b" aria-hidden="true">${tin('tinsel',swag)}</div>`;
}
function decorHTML(){
  if(skin==='xmas')return `${lightsHTML()}<div class="decor d-plate">${DECOR.bolo}</div><div class="decor d-glass">${DECOR.port}</div><div class="decor d-cup">${DECOR.mug}</div><div class="decor d-crumbs d-holly">${DECOR.holly}</div>`;
  return `<div class="decor d-plate">${DECOR.plate}</div><div class="decor d-glass">${DECOR.glass}</div><div class="decor d-cup">${DECOR.cup}</div><div class="decor d-crumbs">${DECOR.crumbs}</div>`;
}

const isStandalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const isIOS=()=>/iphone|ipad|ipod/i.test(navigator.userAgent);
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvt=e;if(screen==='setup')softRender()});
window.addEventListener('appinstalled',()=>{installEvt=null;softRender()});
const isB=()=>!!(S&&S.game==='bisca');
const isA=()=>!!(S&&S.game==='arrisca');
const GNAME={casino:'Casino',bisca:'Bisca',arrisca:'Arrisca'};
const gBest=seat=>{const l=S.lvl??1;return isA()?aBot(seat,l):isB()?bBot(seat,l):casinoBot(seat,l)};
const gApply=(seat,m)=>isA()?aApply(seat,m):isB()?bApply(seat,m):applyMove(seat,m);
const gNext=()=>isA()?aNext():isB()?bNext():startDeal();
const humanSeats=()=>S.humans.map((h,i)=>h?i:-1).filter(i=>i>=0);
function viewerSeat(){
  if(online)return ON.seat;
  const H=humanSeats();
  if(H.length===1)return H[0];
  if(isA())return S.humans[S.turn]?S.turn:-1; // nothing is hidden in Arrisca, so no passing the phone face down
  if(S.phase==='play'&&S.humans[S.turn]&&S.revealed===S.turn)return S.turn;
  return -1;
}
function baseSeat(){const v=viewerSeat();if(v>=0)return v;if(!online&&humanSeats().length>1&&S.humans[S.turn])return S.turn;return 0}
function relPos(i){const n=S.n,r=(i-baseSeat()+n)%n;return n===2?(r?'t':'b'):n===3?['b','l','r'][r]:['b','l','t','r'][r]}
// In tight spots (score tab, score sheets with 3 or 4 players) drop family titles: Tia Lurdes reads as Lurdes.
const tightName=n=>String(n).replace(/^(Avó|Avô|Tio|Tia|Sr\.?|Sra\.?|Dona|Primo|Prima)\s+(?=\S)/i,'');
const shortLabel=u=>units().length>2?tightName(unitLabel(u)):unitLabel(u);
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
<li><b>Build</b>: add your card to table cards to make a total you can capture next turn. Playing a 3 onto a 5 makes a build of 8, so you must hold an 8. You can also raise someone else's build, or make a multiple build (two lots of 8) that stays at 8. With a partner, you can add to their build to make a multiple even without the card yourself: they built it, so they can take it.</li>
<li><b>Drop</b>: lay a card on the table. Not allowed while you own a build.</li>
</ul>
<h3>Scoring each deal</h3>
<ul>
<li>Most cards 3, most spades 1. If cards are tied, most spades takes the 3 too. Any other tie scores nothing</li>
<li>Menina 10♦ 2, 2♠ 1, each Ace 1</li>
<li>That's 11 points a deal before clarizas</li>
<li>Clariza (clearing the table) 1 each, on top of the 11. Doesn't count on the very last card of a deal</li>
</ul>
<p>Whoever captured last takes what's left on the table at the end of the deal. First to the target wins. The score sheet above the table shows who has captured the Menina, the 2♠ and the aces so far.</p>
<h3>Online</h3>
<p>One player starts a game for 2, or for 4 in two teams, and chooses which seats are people and which are bots. Everyone else opens this page, picks Online, and joins with the 4-letter code. Bots play from whichever player's phone is open. Nobody needs an account, just the app or the link.</p>
<h3>Controls</h3>
<p>Tap a card in your hand, tap the table cards you want, then press Take or Build. Hint picks a move for you, if hints are on.</p>`;

/* ---------- buzz on your turn (Android only: iPhones don't let web pages vibrate) ---------- */
const canBuzz=()=>typeof navigator.vibrate==='function';
function buzz(p){if(cfg.buzz===false||!canBuzz())return;try{navigator.vibrate(p)}catch(e){}}
let wasMine=false;
function turnBuzz(){
  const v=screen==='game'&&S?viewerSeat():-1;
  const mine=!!(v>=0&&S.phase==='play'&&!S.pending&&S.turn===v&&(online||humanSeats().length===1));
  if(mine&&!wasMine)buzz([45,70,45]);
  wasMine=mine;
}

/* ---------- turn alerts: a notification when it's your move in an online game ---------- */
const PUSHC=window.PUSH||{url:''};
const pushCan=()=>!!(PUSHC.url&&'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window);
const pushOn=()=>pushCan()&&cfg.alerts===true&&Notification.permission==='granted';
// You switched alerts on, but the phone has since taken the permission back (reinstalling the app does this on Android).
const pushLost=()=>pushCan()&&cfg.alerts===true&&Notification.permission!=='granted';
let pushMsg='';
const b64k=s=>{const p=(s+'='.repeat((4-s.length%4)%4)).replace(/-/g,'+').replace(/_/g,'/');return Uint8Array.from(atob(p),c=>c.charCodeAt(0))};
async function pushSubscribe(ask){
  if(!pushCan()||!ON.db||!ON.db.savePush)return false;
  if(!ON.famOK){if(ask)pushMsg='Join your family first. Turn alerts are sent through your family.';return false}
  if(ask){const p=await Notification.requestPermission();if(p!=='granted'){pushMsg=p==='denied'?'Notifications are blocked for Cartas. Allow them in your phone\'s settings, then try again.':'';return false}}
  else if(Notification.permission!=='granted')return false;
  const reg=await navigator.serviceWorker.ready;
  const sub=(await reg.pushManager.getSubscription())||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64k(PUSHC.key)});
  await ON.db.savePush(sub.toJSON(),prof&&prof.pid);return true;
}
async function alertsSet(on){
  pushMsg='';
  try{
    if(on){if(await pushSubscribe(true)){cfg.alerts=true;saveCfg()}else if(!pushMsg)pushMsg='Alerts did not switch on. Allow notifications for Cartas in your phone settings, then try again.'}
    else{cfg.alerts=false;saveCfg();if(ON.db&&ON.db.removePush)ON.db.removePush();const reg=await navigator.serviceWorker.ready;const sub=await reg.pushManager.getSubscription();if(sub)await sub.unsubscribe()}
  }catch(e){pushMsg='Couldn\'t switch alerts on ('+String((e&&(e.name||e.message))||'error').slice(0,40)+'). Check the internet and try again.'}
  render();
}
function alertsPanel(){
  if(!PUSHC.url)return '';
  let body;
  if(!pushCan())body=isIOS()&&!isStandalone()?'On iPhone, add Cartas to your home screen first (Share, then Add to Home Screen), then open it from there.':'This phone can\'t show alerts from web apps.';
  else body=pushOn()?'Your phone will ping you when it\'s your move in an online game, even with the app closed.':'Get a ping when it\'s your move in an online game, even with the app closed. Play a game over a whole day.';
  if(pushLost())body='Your phone switched alerts off (this happens if you reinstall Cartas). Tap On to turn them back on.';
  return `<div class="panel"><h3>Turn alerts</h3>${pushCan()?`<div class="seg"><button data-act="alerts" data-v="1" aria-pressed="${pushOn()}">On</button><button data-act="alerts" data-v="0" aria-pressed="${!pushOn()}">Off</button></div>`:''}
    <p class="note">${body}</p>${pushMsg?`<p class="note warn">${esc(pushMsg)}</p>`:''}</div>`;
}
// Ask the alerts worker to ping one phone. It builds the words from kind, names and game, and encrypts them for that phone.
function pokePhone(subJSON,o){
  const sub=JSON.parse(subJSON);
  return fetch(PUSHC.url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({endpoint:sub.endpoint,keys:sub.keys,...o})});
}
let lastPoke={k:'',at:0};
async function notifyTurn(){
  try{
    if(!PUSHC.url||!online||!S||!ON.data||S.phase!=='play')return;
    const t=S.turn;if(!S.humans[t]||t===ON.seat||ON.here.has(t))return;
    const u=(ON.data.seats[t]||{}).uid;if(!u)return;
    const k=ON.data.code+':'+t;if(lastPoke.k===k&&Date.now()-lastPoke.at<120000)return;
    lastPoke={k,at:Date.now()};
    const p=await ON.db.getPush(u);if(!p||!p.sub)return;
    const others=ON.data.seats.filter((x,i)=>i!==t&&!x.bot&&x.name).map(x=>x.name);
    const withs=others.length>1?others.slice(0,-1).join(', ')+' & '+others[others.length-1]:others[0]||'';
    await pokePhone(p.sub,{kind:'turn',game:GNAME[ON.data.game]||'Casino',with:withs});
  }catch(e){}
}

/* ---------- invites: ask a family member to your online game; their phone pings if alerts are on ---------- */
ON.invites=[];ON.invited={};
// Live: an invite shows up on the home screen the moment it's sent, no need to reopen the app.
let invWatch=null;
function watchInvites(){
  if(!ON.famOK||!prof||!ON.db.watchInvites||invWatch===prof.pid)return;
  invWatch=prof.pid;try{ON.db.watchInvites(prof.pid,()=>loadInvites())}catch(e){invWatch=null}
}
async function loadInvites(){
  if(!ON.famOK||!prof||!ON.db.myInvites)return;watchInvites();
  try{
    const all=await ON.db.myInvites(prof.pid),keep=[];
    await Promise.all(Object.entries(all).map(async([code,v])=>{
      const s=await ON.db.doc('games/'+code).get().catch(()=>null);
      const d=s&&s.exists?normalize(clean(s.data())):null;
      const open=d&&d.status==='waiting'&&!d.members.includes(ON.uid)&&d.seats.some(x=>!x.bot&&!x.uid);
      if(open&&Date.now()-(v.at||0)<86400000)keep.push({code,...v});else ON.db.dropInvite(prof.pid,code);
    }));
    ON.invites=keep.sort((a,b)=>b.at-a.at);if(screen==='setup'&&!online)softRender();
  }catch(e){}
}
function inviteBannerHTML(){
  if(!ON.invites.length)return '';
  return `<div class="turnbanner">${ON.invites.map(v=>`<div class="tbrow"><span><b>${esc(v.from)}</b> invited you to ${GNAME[v.game]||'Casino'}</span><span class="tbbtns"><button class="link" data-act="noInvite" data-code="${esc(v.code)}">No thanks</button><button class="tbgo" data-act="takeInvite" data-code="${esc(v.code)}">Join</button></span></div>`).join('')}</div>`;
}
// Family you can invite to the game you're waiting in: everyone the app knows, minus you and whoever's already sitting.
function invitePanelHTML(d){
  if(!d||!ON.famOK||!ON.db.sendInvite||!d.seats.some(x=>!x.bot&&!x.uid&&!x.res))return '';
  const seated=new Set(d.seats.map(x=>x.pid||x.res).filter(Boolean));
  const P=familyPeople().filter(p=>p.pid!==prof.pid&&!seated.has(p.pid)).sort((a,b)=>b.c-a.c||b.at-a.at).slice(0,10);
  if(!P.length)return '';
  const st=ON.invited[d.code]||{};
  return `<h3>Invite family</h3><p class="note">Tap Invite. If they have Turn alerts on, their phone pings. If not, they see it next time they open Cartas.</p><div class="seatlist invlist">${P.map(p=>{const s=st[p.pid];
    return `<div><span>${av(p.name)} ${esc(p.name)}</span>${s?`<small>${s==='ping'?'Invited, phone pinged':s==='sent'?'Invited, alerts off':s==='busy'?'Sending…':'Couldn\'t send'}${s==='ping'||s==='sent'?` <button class="link" data-act="uninvite" data-pid="${esc(p.pid)}">Cancel</button>`:''}</small>`:`<button class="chip" data-act="invite" data-pid="${esc(p.pid)}">Invite</button>`}</div>`}).join('')}</div>`;
}
let cancelArm=false;
// Host only, while waiting: free up a seat someone took by mistake. They can join again and pick another.
async function unseat(i){
  if(!ON.ref||ON.seat!==0)return;
  try{await ON.ref.transact(cur=>{const d=normalize(cur);if(d.status!=='waiting'||!d.seats[i]||!d.seats[i].uid||d.seats[i].bot)return undefined;
    const u=d.seats[i].uid;d.seats[i]={uid:null,name:'',bot:false};d.members=d.members.filter(m=>m!==u);d.rev=(d.rev||0)+1;d.updatedAt=Date.now();return d})}catch(e){}
}
async function uninvite(pid){
  const d=ON.data;if(!d)return;
  await ON.db.dropInvite(pid,d.code);const st=ON.invited[d.code]||{};delete st[pid];render();
}
// Host cancels a waiting game: invites go (everyone the family knows, in case this phone forgot who it asked), then the game.
async function cancelGame(){
  const d=ON.data;if(!d||ON.seat!==0)return;
  if(!cancelArm){cancelArm=true;render();setTimeout(()=>{if(cancelArm){cancelArm=false;render()}},2500);return}
  cancelArm=false;const code=d.code;
  try{
    await Promise.all(familyPeople().map(p=>ON.db.dropInvite(p.pid,code)));
    ON.keep=null;if(ON.db.deleteGame)await ON.db.deleteGame(code);
  }catch(e){}
  delete ON.invited[code];leaveOnline();
}
async function invite(pid,dd){
  const d=dd||ON.data;if(!d||!ON.db.sendInvite)return;
  const st=ON.invited[d.code]=ON.invited[d.code]||{};st[pid]='busy';render();
  try{
    await ON.db.sendInvite(pid,d.code,{from:prof.name,fpid:prof.pid,game:d.game,at:Date.now()});
    let pinged=false;
    if(PUSHC.url){const subs=await ON.db.pushFor(pid).catch(()=>[]);
      await Promise.all(subs.map(p=>pokePhone(p.sub,{kind:'invite',from:prof.name,game:GNAME[d.game]||'Casino'}).then(()=>{pinged=true}).catch(()=>{})));}
    st[pid]=pinged?'ping':'sent';
  }catch(e){st[pid]='fail'}
  render();
}

// Online games waiting on you, shown at the top of the home screen whatever tab you're on.
function myTurnGames(){
  if(!ON.ready||!ON.mine)return [];
  return ON.mine.map(normalize).filter(d=>{const seat=d.seats.findIndex(x=>x.uid===ON.uid);return d.status==='playing'&&d.state&&d.state.phase==='play'&&d.state.turn===seat});
}
function turnBannerHTML(){
  const g=myTurnGames();if(!g.length)return '';
  return `<div class="turnbanner">${g.map(d=>{const seat=d.seats.findIndex(x=>x.uid===ON.uid);const others=d.seats.filter((x,i)=>i!==seat&&!x.bot).map(x=>x.name).filter(Boolean).join(', ');
    return `<button class="tbrow" data-act="resume" data-code="${esc(d.code)}"><span><b>Your turn</b> in ${GNAME[d.game]||'Casino'}${others?' with '+esc(others):''}</span><em>Play</em></button>`}).join('')}</div>`;
}
/* ---------- several offline games at once, saved on this phone ---------- */
// Every offline game is saved after each render and listed on the home screen next to any online games.
const SAVEK='cartas-games';
let binArm=null,gamesAll=false;
function gamesLoad(){
  let a=[];try{a=JSON.parse(localStorage.getItem(SAVEK)||'[]')||[]}catch(e){}
  try{ // the single save from v45
    const old=JSON.parse(localStorage.getItem('cartas-game')||'null');
    if(old&&old.s){old.s.gid=old.s.gid||Math.random().toString(36).slice(2,10);a.push({id:old.s.gid,at:old.at,s:old.s})}
    if(old!==null||localStorage.getItem('cartas-game')!==null){localStorage.removeItem('cartas-game');gamesSave(a)}
  }catch(e){}
  return a.filter(g=>g&&g.s&&g.id&&g.s.phase!=='over'&&Date.now()-g.at<30*864e5);
}
function gamesSave(a){try{localStorage.setItem(SAVEK,JSON.stringify(a.slice(-8)))}catch(e){}}
function saveLocal(){
  if(online||screen!=='game'||!S||!prof||!S.gid)return;
  const a=gamesLoad().filter(g=>g.id!==S.gid);
  if(S.phase!=='over'){const o=clean(S);o.pending=null;delete o.revealed;a.push({id:S.gid,at:Date.now(),s:o})}
  gamesSave(a);
}
function dropLocal(id){gamesSave(gamesLoad().filter(g=>g.id!==id))}
function playLocal(id){
  const g=gamesLoad().find(x=>x.id===id);if(!g)return;
  S=g.s;S.pending=null;online=false;screen='game';resetSel();sheet=null;
  try{render();tick()}catch(e){dropLocal(id);S=null;screen='setup';render()}
}
const GGLYPH={casino:'♦',bisca:'♥',arrisca:'7'};
// One list for everything in progress: offline games on this phone and online games with the family.
function gamesHTML(){
  const rows=[];
  gamesLoad().forEach(g=>{
    const s=g.s,gm=s.game||'casino',others=(s.names||[]).filter((n,i)=>i&&s.humans&&s.humans[i]);
    const sc=gm==='bisca'?s.games:s.scores,vals=Object.keys(sc||{}).sort().map(k=>sc[k]);
    rows.push({k:1,at:g.at,h:`<div class="grow"><span class="gic g-${gm}">${GGLYPH[gm]}</span><span class="gt"><b>${GNAME[gm]} offline</b><small>${others.length?'with '+esc(others.join(', ')):'against the bots'} · deal ${s.dealNo} · ${vals.join(' to ')}</small></span><span class="gbt"><button class="link" data-act="binLocal" data-id="${esc(g.id)}">${binArm===g.id?'Sure?':'Bin'}</button><button class="tbgo" data-act="playLocal" data-id="${esc(g.id)}">Play</button></span></div>`});
  });
  if(ON.ready&&ON.mine)ON.mine.map(normalize).filter(d=>d.status==='playing'||d.status==='waiting').forEach(d=>{
    const seat=d.seats.findIndex(x=>x.uid===ON.uid),gm=d.game||'casino';
    const others=d.seats.filter((x,i)=>i!==seat&&!x.bot&&x.name).map(x=>x.name);
    const mine=d.status==='playing'&&d.state&&d.state.phase==='play'&&d.state.turn===seat;
    const t=d.status==='waiting'?`Waiting for players · code ${esc(d.code)}`:mine?'<i class="yt">Your turn</i>':`Waiting for ${esc((d.seats[d.state&&d.state.turn]||{}).name||'a player')}`;
    rows.push({k:mine?0:d.status==='waiting'?0.5:2,at:0,h:`<div class="grow ${mine?'yours':''}"><span class="gic g-${gm}">${GGLYPH[gm]}</span><span class="gt"><b>${GNAME[gm]} online${others.length?' with '+esc(others.join(', ')):''}</b><small>${t}</small></span><span class="gbt"><button class="tbgo" data-act="resume" data-code="${esc(d.code)}">${mine?'Play':'Open'}</button></span></div>`});
  });
  if(!rows.length)return ON.mineErr?`<section class="tcard games"><div class="tchead"><span class="kicker">Your games</span><button class="link" data-act="retryMine">Try again</button></div><p class="note">Couldn't load your online games (${esc(ON.mineErr)}).</p></section>`:'';
  rows.sort((a,b)=>a.k-b.k||b.at-a.at);
  const shown=gamesAll?rows:rows.slice(0,3),more=rows.length-3;
  return `<section class="tcard games"><div class="tchead"><span class="kicker">Your games</span>${more>0?`<button class="link" data-act="gamesAll">${gamesAll?'Show less':'Show all '+rows.length}</button>`:''}</div>${shown.map(r=>r.h).join('')}</section>`;
}

/* ---------- moments: toasts at the table ---------- */
let momSeen={gid:null,n:0},momQ=[],momBusy=false;
function momCheck(){
  if(screen!=='game'||!S||!S.gid)return;
  const n=(S.moms||[]).length;
  if(momSeen.gid!==S.gid){momSeen={gid:S.gid,n};return} // opening a game never replays old ones
  if(n>momSeen.n){momQ.push(...S.moms.slice(momSeen.n).map(m=>({k:m.k,who:seatName(m.seat),me:m.seat===viewerSeat()})));momSeen.n=n;momPump()}
  else momSeen.n=n;
}
function momPump(){
  if(momBusy||!momQ.length)return;
  const m=momQ.shift(),d=MOMS[m.k];if(!d)return momPump();
  momBusy=true;
  let el=document.getElementById('mom');
  if(!el){el=document.createElement('div');el.id='mom';el.setAttribute('role','status');document.body.appendChild(el)}
  el.className='momtoast t'+d.t;
  el.innerHTML=`${medalSVG(m.k,52)}<span><small>${esc(m.who)}</small><b>${d.n}</b><em>${d.h}</em></span>`;
  void el.offsetWidth;el.classList.add('show');
  setTimeout(()=>{el.classList.remove('show');setTimeout(()=>{momBusy=false;momPump()},400)},3400);
}
// Medals earned in this deal (or the whole game) for the score sheet.
function momStrip(all){
  const L=(S.moms||[]).filter(m=>all||m.d===S.dealNo);if(!L.length)return '';
  const by={};L.forEach(m=>{const k=m.k+'|'+m.seat;by[k]=(by[k]||{k:m.k,seat:m.seat,n:0});by[k].n++});
  return `<div class="momstrip">${Object.values(by).map(o=>`<span class="mchip t${MOMS[o.k].t}">${medalSVG(o.k,28)}<span><b>${MOMS[o.k].n}${o.n>1?' ×'+o.n:''}</b><small>${esc(seatName(o.seat))}</small></span></span>`).join('')}</div>`;
}

/* ---------- head to head, seasons, titles, trophies: all worked out from the results the family already shares ---------- */
const humanCount=r=>(r.players||[]).filter(p=>p.human).length;
function h2h(me,extra){
  const R=new Map(),rs=allResults();
  if(extra&&!rs.some(r=>r.gid===extra.gid))rs.push(extra);
  for(const r of rs){
    if(humanCount(r)<2)continue;
    const mine=r.players.find(p=>p.human&&personKey(p)===me);if(!mine)continue;
    for(const p of r.players){
      if(!p.human||p.unit===mine.unit)continue;const k=personKey(p);if(k===me)continue;
      const o=R.get(k)||{key:k,name:shownName(p),w:0,l:0,d:0};
      if(r.winner===mine.unit)o.w++;else if(r.winner===p.unit)o.l++;else o.d++;
      R.set(k,o);
    }
  }
  return [...R.values()].sort((a,b)=>(b.w+b.l+b.d)-(a.w+a.l+a.d));
}
function rivalLine(){
  if(!prof||!S||!S.result||humanCount({players:S.humans.map(h=>({human:h}))})<2)return '';
  const me=prof.pid,v=online?ON.seat:0;if(v<0)return '';
  const rec=h2h(me,resultRecord()),mine=unitOf(v);
  const seats=[...Array(S.n).keys()].filter(i=>S.humans[i]&&unitOf(i)!==mine).slice(0,2);
  const lines=seats.map(i=>{const o=rec.find(x=>x.key===seatPid(i)||x.key===('n:'+nameKey(seatName(i))));if(!o)return '';
    const n=esc(seatName(i));return o.w>o.l?`You lead ${n} ${o.w} to ${o.l}`:o.l>o.w?`${n} leads you ${o.l} to ${o.w}`:`All square with ${n}, ${o.w} each`}).filter(Boolean);
  return lines.length?`<div class="rival">${lines.join('<br>')}</div>`:'';
}
const seasonKey=t=>{const d=new Date(t);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')};
const seasonName=k=>{const [y,m]=k.split('-');return m==='12'?`Christmas Cup ${y}`:new Date(+y,+m-1,1).toLocaleDateString('en-GB',{month:'long',year:'numeric'})};
const seasonEnd=k=>{const [y,m]=k.split('-');return new Date(+y,+m,1).getTime()};
function seasonTable(key){
  const P=new Map();
  for(const r of allResults()){
    if(seasonKey(r.at)!==key||humanCount(r)<2)continue;
    for(const p of r.players){
      if(!p.human||!nameKey(p.name))continue;const k=personKey(p),g=r.game||'casino';
      const o=P.get(k)||{key:k,name:shownName(p),p:0,w:0,g:{}};o.p++;
      if(r.winner===p.unit){o.w++;o.g[g]=(o.g[g]||0)+1}
      P.set(k,o);
    }
  }
  return [...P.values()].sort((a,b)=>b.w-a.w||(b.w/b.p)-(a.w/a.p)||b.p-a.p);
}
const seasonChamp=T=>T.length&&T[0].p>=3&&T[0].w>=1?T[0]:null;
function pastSeasons(){
  const now=seasonKey(Date.now()),ks=new Set();
  allResults().forEach(r=>{const k=seasonKey(r.at);if(k<now&&humanCount(r)>=2)ks.add(k)});
  return [...ks].sort().reverse().map(k=>({key:k,champ:seasonChamp(seasonTable(k))})).filter(s=>s.champ);
}
function momCounts(season){
  const C=new Map();
  for(const r of allResults()){
    if(humanCount(r)<2||!r.mom||(season&&seasonKey(r.at)!==season))continue;
    for(const m of r.mom){const k=personKey(m),o=C.get(k)||{};o[m.k]=(o[m.k]||0)+1;C.set(k,o)}
  }
  return C;
}
// Titles you hold this month: a unique leader in each category.
function titleMap(){
  const key=seasonKey(Date.now()),T=seasonTable(key),out=new Map(),dec=key.endsWith('-12');
  const add=(k,t)=>{if(!out.has(k))out.set(k,[]);out.get(k).push(t)};
  const top=(arr,f,min,t)=>{const s=arr.map(o=>[o,f(o)]).filter(x=>x[1]>=min).sort((a,b)=>b[1]-a[1]);if(s.length&&(s.length===1||s[0][1]>s[1][1]))add(s[0][0].key,t)};
  top(T,o=>o.p>=3?o.w:0,2,dec?'Cup leader':'Table champion');
  top(T,o=>o.g.casino||0,2,'Casino boss');top(T,o=>o.g.bisca||0,2,'Rei da Bisca');top(T,o=>o.g.arrisca||0,2,'Arrisca gambler');
  const M=momCounts(key);top([...M].map(([k,v])=>({key:k,n:Object.values(v).reduce((a,b)=>a+b,0)})),o=>o.n,3,'Trophy hunter');
  const st=new Map();
  for(const r of allResults()){if(humanCount(r)<2)continue;for(const p of r.players){if(!p.human)continue;const k=personKey(p);st.set(k,r.winner===p.unit?(st.get(k)||0)+1:0)}}
  st.forEach((n,k)=>{if(n>=3)add(k,'On fire')});
  return out;
}
const titleChips=k=>{const t=(titleMap().get(k)||[]).slice(0,2);return t.length?`<span class="ttls">${t.map(x=>`<em class="ttl">${x}</em>`).join('')}</span>`:''};
function seasonCardHTML(){
  const key=seasonKey(Date.now()),T=seasonTable(key),dec=key.endsWith('-12'),me=prof&&prof.pid;
  const left=Math.max(0,Math.ceil((seasonEnd(key)-Date.now())/864e5));
  const rows=T.slice(0,3).map((o,i)=>`<li class="${o.key===me?'me-row':''}"><span class="rank">${i+1}</span>${av(o.name)}<span class="ln"><b>${esc(o.name)}</b><small>${o.p} played${o.p<3?' · needs 3 to count':''}</small></span><span class="wins"><b>${o.w}</b><small>won</small></span></li>`).join('');
  const past=pastSeasons().slice(0,6);
  return `<section class="tcard season ${dec?'cup':''}"><div class="seahead">${cupSVG(dec?54:44)}<div><span class="kicker">${dec?'Christmas special':'This month'}</span><h3>${esc(seasonName(key))}</h3><small>${left} day${left===1?'':'s'} left · wins against family only</small></div></div>
    ${rows?`<ol class="board">${rows}</ol>`:`<p class="note">${dec?'The Christmas Cup is on. Play the family, win games, and climb the table until the 31st.':'A new month, a clean table. Win games against the family to lead it.'}</p>`}
    ${past.length?`<div class="hof"><h4>Hall of fame</h4>${past.map(s=>`<div><span>${cupSVG(18)}${esc(seasonName(s.key))}</span><b>${esc(s.champ.name)}</b><small>${s.champ.w} wins</small></div>`).join('')}</div>`:''}</section>`;
}
// A slim banner on the home screen all December.
const TICON={
  phone:`<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><rect x="7" y="2.500" width="10" height="19" rx="2.500" fill="none" stroke="currentColor" stroke-width="2"/><path d="M10.500 18.500h3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
  globe:`<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/></g></svg>`,
  board:`<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M9 21V10h6v11M3 21v-6h6M15 21v-8h6v8M3 21h18"/></g></svg>`};
// December only: a trophy tab that opens the board (the season card sits at the top).
function cupTabHTML(){
  const key=seasonKey(Date.now());if(!key.endsWith('-12')||!prof)return '';
  return `<button role="tab" class="cuptab" data-act="board" aria-selected="false">${cupSVG(26)}<span>Christmas Cup 2026</span></button>`;
}
function cupBannerHTML(){
  const key=seasonKey(Date.now());if(!key.endsWith('-12')||!prof)return '';
  const T=seasonTable(key),i=T.findIndex(o=>o.key===prof.pid),left=Math.max(0,Math.ceil((seasonEnd(key)-Date.now())/864e5));
  const ord=n=>n+(['th','st','nd','rd'][(n%10>3||(n%100>10&&n%100<14))?0:n%10]);
  const line=!T.length?'Win games against the family to get on the table':i<0?'Play a game with the family to get on the table':i===0?(T.length>1?`You lead by ${T[0].w-T[1].w} win${T[0].w-T[1].w===1?'':'s'}`:'You lead'):`You are ${ord(i+1)}, ${T[0].w-T[i].w} win${T[0].w-T[i].w===1?'':'s'} behind ${esc(T[0].name)}`;
  return `<button class="cupbar" data-act="board">${cupSVG(40)}<span><b>Christmas Cup 2026</b><small>${line} · ${left} days left</small></span><em>Table</em></button>`;
}
function shelfHTML(){
  const me=prof&&prof.pid,mine=(momCounts().get(me))||{};
  const got=Object.keys(MOMS).filter(k=>mine[k]).length,cups=pastSeasons().filter(s=>s.champ.key===me).length;
  const grp=[['casino','Casino'],['bisca','Bisca'],['arrisca','Arrisca'],['any','Any game']];
  return `<section class="tcard shelf"><div class="tchead"><span class="kicker">Your trophies</span><span class="count">${got} of ${Object.keys(MOMS).length}</span></div>
    ${cups?`<p class="cups">${cupSVG(22)} ${cups} season${cups>1?'s':''} won</p>`:''}
    ${grp.map(([g,t])=>`<h4>${t}</h4><div class="medals">${Object.keys(MOMS).filter(k=>MOMS[k].g===g).map(k=>{const n=mine[k]||0;
      return `<div class="mtile ${n?'on':'off'} t${MOMS[k].t}">${medalSVG(k,46,!n)}<b>${MOMS[k].n}</b><small>${n?(n>1?'Earned ×'+n:'Earned'):MOMS[k].h}</small></div>`}).join('')}</div>`).join('')}
    <p class="note">Moments pop up in every game, but only count here when you play with at least one other person.</p></section>`;
}
function rivalsHTML(){
  const me=prof&&prof.pid,R=h2h(me);
  const rows=R.length?R.map(o=>{const t=o.w+o.l+o.d,pct=t?Math.round(100*o.w/t):0;
    return `<div class="rv"><div class="rvt"><b>${esc(o.name)}</b><span class="${o.w>o.l?'up':o.w<o.l?'down':''}">${o.w}–${o.l}${o.d?` · ${o.d} other`:''}</span></div><div class="rvbar"><i style="width:${pct}%"></i></div><small>${o.w>o.l?'You lead':o.w<o.l?'You trail':'All square'} · ${t} game${t>1?'s':''}</small></div>`}).join('')
    :'<p class="note">Nothing yet. Finish a game against someone in the family and your record shows up here.</p>';
  return `<section class="tcard"><div class="tchead"><span class="kicker">Head to head</span></div>${rows}<p class="note">Your wins against each person, all time.</p></section>`;
}

let autoTurn=/[?&]turn/.test(location.search);
if(autoTurn)try{history.replaceState(null,'',location.pathname)}catch(e){}
if('serviceWorker' in navigator)navigator.serviceWorker.addEventListener('message',e=>{if(e.data==='turn'){autoTurn=true;if(!online)loadMine()}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!online&&screen==='setup')loadMine()});
// Opened from a "Your turn" alert: go straight to the game if there's only one waiting.
function autoResume(){
  if(!autoTurn||online||screen!=='setup'||!prof)return;
  autoTurn=false;const g=myTurnGames();
  if(g.length===1)attach(ON.db.doc('games/'+g[0].code));
}

/* ---------- stats: family owners get a sheet, admins get the App usage screen ---------- */
let statsData=null,statsAll=false,usageHideMe=localStorage.getItem('cartas-usage-me')!=='0';
const famName=()=>fam&&ON.famOK?fam.name:'';
const statsOpen=()=>sheet==='stats'||screen==='usage';
// Real dates and times, never "today": "Tue 1 Dec, 18:42"
const when=t=>t?new Date(t).toLocaleString('en-GB',{weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):'·';
const clock=t=>new Date(t).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'});
const sameDay=(a,b)=>new Date(a).toDateString()===new Date(b).toDateString();
const span=(a,b)=>!b||b<=a?when(a):sameDay(a,b)?`${when(a)} to ${clock(b)}`:`${when(a)} to ${when(b)}`;
const hm=m=>m>=60?`${Math.floor(m/60)}h ${m%60}m`:`${m}m`;
function loadStats(){
  const all=statsAll&&isOwner();
  if(!ON.ready||(!all&&!ON.famOK)){statsData={err:1};return}
  statsData={loading:1};
  (all?Promise.all([ON.db.listAll('results','at').then(a=>a.map(r=>({...r,gid:r.id}))),ON.db.listAll('starts','at'),ON.db.listAll('sessions','start')])
   :Promise.all([ON.db.listResults(),ON.db.listRecent('starts','at'),ON.db.listRecent('sessions','start')]))
    .then(([res,starts,sess])=>{statsData={res:res.filter(Boolean),starts,sess,at:Date.now()};if(statsOpen())render()})
    .catch(()=>{statsData={err:1};if(statsOpen())render()});
}
function statsBody(full){
  if(statsData===null)loadStats();
  const all=statsAll&&isOwner();
  if(statsData.err)return `<p class="note">Couldn't load the numbers. Check the internet connection and that the latest Firebase rules are published.</p>`;
  if(statsData.loading)return `<p class="note">Counting…</p>`;
  let {res,starts,sess}=statsData;const now=Date.now(),D=864e5,wk=now-7*D,mo=now-30*D;
  // Leave out Jono's testing: his visits, and games where he was the only person (vs bots). Games with other people still count.
  const me=prof&&prof.pid,hideMe=isOwner()&&usageHideMe&&me;
  if(hideMe){
    const solo=r=>r.players?r.players.filter(x=>x.human).length<=1&&r.players.some(x=>x.human&&x.pid===me):r.pid===me&&(r.humans==null||r.humans<=1);
    sess=sess.filter(o=>o.pid!==me);starts=starts.filter(o=>!(o.pid===me&&(o.humans||0)<=1));res=res.filter(r=>!solo(r));
  }
  const done=new Set(res.map(r=>r.gid));
  const len=o=>Math.max(0,(o.end||0)-(o.start||0))/60000;
  const mins=a=>Math.round(a.reduce((x,o)=>x+len(o),0));
  const s7=sess.filter(o=>o.start>=wk),p7=new Set(s7.map(o=>o.pid)).size;
  const tile=(n,l)=>`<div class="stile"><b>${n}</b><span>${l}</span></div>`;
  const week=`<div class="panel"><h3>Last 7 days</h3><div class="stiles">${tile(p7,p7===1?'player':'players')}${tile(s7.length,'visits')}${tile(hm(mins(s7)),'in the app')}${tile(res.filter(r=>r.at>=wk).length,'games finished')}</div>
    <p class="note">Since ${when(wk)}. Loaded ${when(statsData.at)}.</p></div>`;
  const famOf=o=>all?` · ${o.fam?esc(o.fam):'no family'}`:'';
  const where=o=>o.screen&&o.screen!=='menu'?GNAME[o.screen]||o.screen:'menus';
  // Every visit, newest first, with start and end times
  const visits=full?`<div class="panel"><h3>Recent visits</h3>${sess.length?`<div class="rlist">${[...sess].sort((a,b)=>b.start-a.start).slice(0,40).map(o=>`<div class="rrow"><span>${esc(o.name||'Someone')}${famOf(o)}</span><small>${span(o.start,o.end)} · ${hm(Math.round(len(o)))} · ${esc(where(o))} · ${o.app?'installed':'browser'}</small></div>`).join('')}</div>`:'<p class="note">No visits yet.</p>'}</div>`:'';
  const rows=Object.keys(GNAME).map(g=>{
    const st=starts.filter(o=>(o.game||'casino')===g&&o.humans>0),fin=st.filter(o=>done.has(o.id)).length;
    const rs=res.filter(r=>(r.game||'casino')===g),ln=rs.filter(r=>r.mins!=null).map(r=>r.mins).sort((a,b)=>a-b);
    const med=ln.length?ln[Math.floor(ln.length/2)]:null;
    return `<tr><th>${GNAME[g]}</th><td>${st.length}</td><td>${st.length?Math.round(100*fin/st.length)+'%':'·'}</td><td>${med==null?'·':med+'m'}</td><td>${rs.filter(r=>r.online).length}</td></tr>`}).join('');
  const games=`<div class="panel"><h3>Games</h3><div class="stabwrap"><table class="stab"><tr><th></th><td>Started</td><td>Finished</td><td>Usual</td><td>Online</td></tr>${rows}</table></div>
    <p class="note">Finished under about 60% usually means people get bored or confused partway. Usual is the typical game length.</p></div>`;
  const recent=full?`<div class="panel"><h3>Recent games finished</h3>${res.length?`<div class="rlist">${[...res].sort((a,b)=>b.at-a.at).slice(0,20).map(r=>`<div class="rrow"><span>${GNAME[r.game||'casino']||r.game}${r.online?' · online':''}${famOf(r)}</span><small>${when(r.at)}${r.mins!=null?` · ${r.mins}m`:''}</small></div>`).join('')}</div>`:'<p class="note">None yet.</p>'}</div>`:'';
  const by={};sess.filter(o=>o.start>=mo).forEach(o=>{const k=o.pid||o.name;const b=by[k]||(by[k]={name:o.name,n:0,m:0,last:0});b.n++;b.m+=len(o);if(o.start>b.last){b.last=o.start;b.lastEnd=o.end;b.name=o.name}if(o.fam)b.fam=o.fam});
  const ppl=Object.values(by).sort((a,b)=>b.m-a.m);
  const who=`<div class="panel"><h3>Who plays most (30 days)</h3>${ppl.length?`<div class="rlist">${ppl.slice(0,all?40:99).map(b=>`<div class="rrow"><span>${esc(b.name||'Someone')}${famOf(b)}</span><small>${hm(Math.round(b.m))} over ${b.n} visit${b.n>1?'s':''} · last ${span(b.last,b.lastEnd)}</small></div>`).join('')}</div>`:'<p class="note">No visits yet.</p>'}</div>`;
  let fresh='';
  if(all){
    const first={};sess.forEach(o=>{const k=o.pid||o.uid;const f=first[k];if(!f||o.start<f.start)first[k]={start:o.start,name:o.name,fam:o.fam,n:0}});
    sess.forEach(o=>{const f=first[o.pid||o.uid];f.n++;if(o.fam)f.fam=o.fam;if(o.start>=(f.lastAt||0)){f.lastAt=o.start;f.name=o.name||f.name}});
    const nu=Object.values(first).filter(f=>f.start>=mo).sort((a,b)=>b.start-a.start);
    const fams=new Set(sess.filter(o=>o.start>=mo&&o.fam).map(o=>o.fam)).size;
    const solo=new Set(sess.filter(o=>o.start>=mo&&!o.fam).map(o=>o.pid||o.uid)).size;
    fresh=`<div class="panel"><h3>New players (30 days)</h3>${nu.length?`<div class="rlist">${nu.slice(0,40).map(f=>`<div class="rrow"><span>${esc(f.name||'Someone')}${famOf(f)}</span><small>first ${when(f.start)} · last ${when(f.lastAt)} · ${f.n} visit${f.n>1?'s':''}</small></div>`).join('')}</div>`:'<p class="note">Nobody new yet.</p>'}
      <p class="note">${fams} ${fams===1?'family':'families'} and ${solo} ${solo===1?'player':'players'} without a family used Cartas in the last 30 days. Counting started with version 42, so everyone before that shows up as new once.</p></div>`;
  }
  return week+fresh+visits+games+recent+who+`<p class="note">Counts games with at least one person playing. ${full?'Only you can see this.':'Only the family owner can see this.'}</p>`;
}
const statsScopeHTML=()=>`<div class="seg"><button data-act="statsScope" data-v="0" aria-pressed="${!(statsAll&&isOwner())}" ${ON.famOK?'':'disabled'}>My family</button><button data-act="statsScope" data-v="1" aria-pressed="${statsAll&&isOwner()}">Everyone</button></div>`;
// Family owners (not admins): a sheet over Settings
function statsSheetHTML(){
  return `<div class="overlay" data-act="closeSheet"><div class="sheet" data-stop><h2>Family stats</h2>${statsBody(false)}<div class="row"><button class="btn" data-act="statsReload">Refresh</button><button class="btn primary" data-act="closeSheet">Done</button></div></div></div>`;
}
// Admins: a screen of its own
function usageHTML(){
  if(!isOwner())return setupHTML();
  return `<div class="setup usage"><div class="hero"><div><h1>App usage</h1><p>${statsAll?'Everyone using Cartas':'Your family'}</p></div><button class="ib homeb" data-act="setup" aria-label="Home">${ICON.home}</button></div>
    <div class="panel">${statsScopeHTML()}<div class="seatrow"><span class="pos"><b>Leave out my testing</b>Your own visits and games you played alone against bots. Games with other people still count</span><button class="chip" data-act="usageMe">${usageHideMe?'On':'Off'}</button></div><button class="btn" data-act="statsReload">Refresh</button></div>
    ${statsBody(true)}</div>`;
}

/* ---------- what's new: pops up once on the home screen after an update ---------- */
const NEWS=[
  [63,['Turn alerts now tell you why when they will not switch on.']],
  [62,['Host: you can remove someone from a seat while the game is waiting. A saved seat now also finds its person by name.']],
  [61,['The waiting screen warns you when someone is still on an old version of the app.']],
  [60,['When you start an online game you can pick who sits where: a bot, anyone with the code, or a family member by name. They get an invite straight away.']],
  [59,['You can sign in with Google to save your progress. Wipe your phone, get a new one, sign in and everything comes back. Playing without signing in still works.','Families you joined are listed so you can rejoin in one tap.']],
  [58,['Settings shows your Phone ID at the bottom.']],
  [57,['If your phone ever gets wiped, joining your family again rebuilds your wins from the shared games.']],
  [56,['The home screen fits on one screen now, no more scrolling.']],
  [55,['Swiping back now steps back one screen instead of closing the app. It only closes from the home screen.']],
  [54,['Settings now has a Check for updates button, and the app tells you when a new version is waiting.']],
  [53,['Settings is tidier. Little switches, a Family menu, and the Look picker opens properly now.']],
  [52,['The Christmas Cup trophy sparkles. A game you are waiting on stays in Your games when you go Home.']],
  [51,['The tabs are icons now. In December the Christmas Cup trophy sits next to the Leaderboard.']],
  [50,['Online games you made or joined are found again even if the list is slow, and if it cannot load you see why.']],
  [49,['The little house at the top of the table now says Leave. Tap it to step away. Your game waits for you on the home screen.']],
  [48,['A game you are still waiting on now shows at the top of Your games.']],
  [47,['Nine new endings when a game finishes: end credits, a champion belt, a high score screen, a mic drop, and for losing a Continue countdown, a sad trombone, a storm cloud, a tumbleweed and a record scratch.','Pick your favourites in Settings, or leave it on Surprise me. Tap to skip any of them.']],
  [46,['Play as many games as you like at once. Everything you started shows under Your games on the home screen, offline and online.','Moments! Do something special in a game and a medal pops up. Collect them under Leaderboard, then Trophies.','The Christmas Cup 2026 is on. Win games against the family until the 31st.','See who is ahead of who under Leaderboard, then Rivals.']],
  [45,['Closed the app in the middle of a game? It waits for you now. Tap Play on the home screen to carry on.','Names don\'t get cut short at the top of the table any more.']],
  [42,['Cartas now counts how the app gets used (your name, visits and games played) so Jono can see what to fix. Only Jono can see it.']],
  [40,['Families! The leaderboard, invites and turn alerts are now private to your family. Join with the code your family sends you, under Settings or the Leaderboard tab.']],
  [39,['New face styles: Blocky (made of squares) and Cut-out (like paper). Find them under Style when you make your face.','New Pixel look for the whole app. Try it under Look in Settings.']],
  [38,['Make your own face! Tap your name at the top, then Make your face. Pick hair, glasses and hats, even a Viking helmet.','Everyone at the table now shows their face.']],
  [37,['Arrisca: tap Bot next to a player to switch them to Person, then Off. Play with 2, 3 or 4.','Casino with a partner: tap their build and the game tells you what to add.','Settings: tap the words on a row, not just the button.']],
  [36,['Casino: tap Bot next to a player to switch them to Person, then Off. Turn two off to play 1 on 1, or one off for 3 players.']],
  [34,['Casino with a partner: you can add to your partner\'s build even if you don\'t have the card to take it. They built it, so they can.','Casino: if both sides have the same number of cards, whoever has more spades gets the 3 points for cards too.']],
  [32,['Feedback now tells you if your note actually sent. If it\'s stuck on your phone, open Send feedback again to retry.']],
  [31,['If your phone switches Turn alerts off, Cartas tells you on the home screen. One tap turns them back on.']],
  [30,['Arrisca: when you turn up Freeze, Flip Three or a Second Chance, you see the card. Pick someone and it slams down on them!']],
  [28,['A home button (the little house) on every screen gets you back to the start.','Changed your mind? Cancel an invite, or cancel a game you started that nobody joined yet.']],
  [26,['Alerts now say what\'s going on: whose turn it is, or who invited you.','Settings is tidier. Change the look under Look.']],
  [24,['Invites now pop up straight away, even while Cartas is open.','Invite family sits at the top when you start an Online game.']],
  [23,['Invite family straight from the app: start an Online game and tap Invite next to their name.','If they have alerts on, their phone pings. Otherwise they see the invite next time they open Cartas.','Game codes still work too.']],
  [22,['Win a game and your cards bounce all over the screen. Lose and they fall off the table!','Not your thing? Switch it off in Settings.']],
  [21,['Your online games now show at the top of the home screen when it\'s your turn. Tap Play to jump back in.','Tapping a Your turn alert takes you straight to the game.']],
  [20,['Online games can ping your phone when it\'s your move, even with the app closed. A game can last all day!','Switch it on in Settings, under Turn alerts. On iPhone, add Cartas to your home screen first.']],
  [19,['Choose how good the bots are: Easy, Normal or Hard. Find it in Table & rules.','Hard bots count cards. Good luck!','Hints got smarter too.']],
  [18,['This card! It shows what changed after each update.','Find every update any time: ? then What\'s new.']],
  [17,['New game for the kids: Arrisca. Flip cards, push your luck, don\'t bust!','Throw an emoji: tap 😀 on the table. Online, everyone sees it fly.','Casino tells you when it\'s the last hand, so you can plan your last pick up.','Your phone buzzes when it\'s your turn (Android). Switch it off in Settings.','Tell Jono what you think: ? then Send feedback.']],
  [16,['Tidier tables: names, scores and the Bisca trump are easier to see on every look.']],
  [13,['Change your name and your leaderboard history stays with you.']],
  [12,['New phone? Just tap your name from the family list.']],
  [11,['Christmas look: Santa, Mrs Claus, elves, fairy lights and snow.','High contrast look with big bold four colour cards.','Family leaderboard across all phones.','Handy tips the first time you play.']],
  [9,['Cards slide around the table, and the bots slow down so you can follow them.','Hints live in the lightbulb at the top.']],
  [7,['New home screen with the games, players and settings in one place.']],
  [5,['Play one handed: the main button sits on the right.','Choose how many hints everyone gets.']],
  [4,['Bisca joins Casino, so the app is now called Cartas.']],
  [1,['Casino on your phone, against the bots, with the family, or online.']]];
let newsAll=false;
let newsSeen=+localStorage.getItem('cartas-seen')||0;
if(!newsSeen){newsSeen=localStorage.getItem('casino-profile')?16:+APPV||0;try{localStorage.setItem('cartas-seen',newsSeen)}catch(e){}}
const newsDue=()=>NEWS.some(([v])=>v>newsSeen&&v<=(+APPV||0));
function newsHTML(){
  const list=NEWS.filter(([v])=>newsAll||(v>newsSeen&&v<=(+APPV||0)));
  return `<div class="overlay" data-act="newsDone"><div class="sheet news" data-stop><h2>What's new</h2>
    ${list.map(([v,items])=>`<div class="newsv"><span class="newsn">Version ${v}</span><ul>${items.map(t=>`<li>${t}</li>`).join('')}</ul></div>`).join('')}
    <div class="row">${newsAll?'':`<button class="btn" data-act="newsAll">All updates</button>`}<button class="btn primary" data-act="newsDone">Lekker</button></div></div></div>`;
}

/* ---------- emoji reactions: thrown from your seat, seen on every phone in an online game ---------- */
const EMO=['👏','😂','😱','😭','🔥','🎉','😎','🙈'];
let emoOpen=false,emoAt=0;
const emoHTML=()=>`<div class="emo">${emoOpen?`<div class="emotray" role="menu">${EMO.map(e=>`<button data-act="emo" data-v="${e}" aria-label="Send ${e}">${e}</button>`).join('')}</div>`:''}<button class="emobtn ${emoOpen?'on':''}" data-act="emotog" aria-label="Send a reaction" aria-expanded="${emoOpen}">${emoOpen?'✕':'😀'}</button></div>`;
function throwEmo(e){
  if(!EMO.includes(e)||Date.now()-emoAt<1200)return;emoAt=Date.now();
  const v=viewerSeat(),seat=v>=0?v:online?ON.seat:0;
  fxReact(seat,e);
  if(online&&ON.chan&&ON.chan.react)ON.chan.react({e,seat:ON.seat,at:Date.now()});
}

/* ---------- feedback: a note to Jono from anyone in the family ---------- */
let fbNote='',fbSent=false,fbList=null,fbErr='',fbSendErr='';
function fbQueue(){try{return JSON.parse(localStorage.getItem('cartas-fb-q'))||[]}catch(e){return []}}
function flushFeedback(){
  if(!ON.db||!ON.db.sendFeedback)return Promise.resolve();
  const q=fbQueue();if(!q.length)return Promise.resolve();
  return Promise.all(q.map(o=>ON.db.sendFeedback(o.id,o.d).then(()=>o.id,e=>{fbSendErr=(e&&(e.code||e.message))||'error';return null}))).then(done=>{
    if(done.every(Boolean))fbSendErr='';
    const left=fbQueue().filter(o=>!done.includes(o.id));try{localStorage.setItem('cartas-fb-q',JSON.stringify(left))}catch(e){}
    if(sheet==='feedback')render();});
}
function sendFeedback(text){
  text=(text||'').trim().slice(0,1000);if(!text)return false;
  const id='f'+Math.random().toString(36).slice(2,10)+Date.now().toString(36);
  const d={at:Date.now(),text,name:prof?prof.name:'',pid:prof?prof.pid:'',game:S?(S.game||'casino'):cfg.game,screen,skin,v:APPV,fam:fam?fam.name:'',uid:ON.uid||''};
  const q=fbQueue();q.push({id,d});try{localStorage.setItem('cartas-fb-q',JSON.stringify(q.slice(-20)))}catch(e){}
  fbSendErr='';flushFeedback();return true;
}
// Feedback inbox: phones listed under admins/ in the console. Family stats: whoever started the family.
const isOwner=()=>!!ON.admin;
const famOwner=()=>!!(fam&&ON.famOK&&fam.owner===ON.uid);
function feedbackSheetHTML(){
  if(isOwner()&&fbList===null&&ON.db&&ON.db.listFeedback){fbList=[];fbErr='';ON.db.listFeedback().then(r=>{fbList=r.sort((a,b)=>b.at-a.at);if(sheet==='feedback')render()}).catch(e=>{fbErr=(e&&(e.code||e.message))||'error';if(sheet==='feedback')render()})}
  const inbox=isOwner()?`<div class="panel"><h3>What the family said</h3>${fbList&&fbList.length?`<div class="rlist">${fbList.map(f=>`<div class="rrow fbrow"><span>${esc(f.text)}</span><small>${esc(f.name||'Someone')} · ${GNAME[f.game]||''} · ${ago(f.at)}</small></div>`).join('')}</div>`:`<p class="note">${fbErr?`Couldn't read the notes (${esc(fbErr)}). Check the feedback rules are pasted in the Firebase console.`:ON.db?'Nothing yet.':'Connect to the internet to read the notes.'}</p>`}</div>`:'';
  const waiting=fbQueue().length;
  const status=waiting?`<p class="note warn">${waiting} note${waiting>1?'s':''} saved on this phone, not sent yet. ${ON.db?(fbSendErr?`Sending failed (${esc(fbSendErr)}).`:'Sending…'):'They go when you\'re online.'}</p>`:'';
  return `<div class="overlay" data-act="closeSheet"><div class="sheet" data-stop><h2>Send feedback</h2>
    ${fbSent?`<p class="note">${fbQueue().length?'Saved.':'Sent.'} Thanks${prof?', '+esc(prof.name):''}! Jono will read it.</p><div class="row"><button class="btn" data-act="fbagain">Send another</button><button class="btn primary" data-act="closeSheet">Done</button></div>`
      :`<p class="note">Something not working, a rule we play differently, or an idea? Jono reads every note.</p>
    <textarea class="txt fbtxt" id="fbtext" maxlength="1000" rows="5" placeholder="Type here…">${esc(fbNote)}</textarea>
    <div class="row"><button class="btn ghost" data-act="closeSheet">Cancel</button><button class="btn primary" data-act="fbsend">Send</button></div>`}
    ${status}${inbox}</div></div>`;
}

/* ---------- render ---------- */
/* ---------- usage tracking (for a dashboard later) ---------- */
// A session runs from opening the app to putting it away; a gap of 30+ minutes starts a new one.
let sess=null;
function sessionPing(){
  if(!prof||!ON.ready)return;
  const now=Date.now();
  if(!sess||now-sess.end>30*60000)sess={sid:'s'+Math.random().toString(36).slice(2,12)+now.toString(36),start:now,end:now};
  sess.end=now;
  const o={pid:prof.pid,name:prof.name,start:sess.start,end:sess.end,skin,app:isStandalone(),alerts:!!cfg.alerts,perm:('Notification' in window)?Notification.permission:'none',screen:screen==='game'&&S?(S.game||'casino'):'menu'};
  if(ON.famOK&&ON.db.logSession)ON.db.logSession(sess.sid,o);
  if(ON.db.logAll)ON.db.logAll('sessions',sess.sid,{...o,fam:famName()});
}
setInterval(()=>{if(!document.hidden)sessionPing()},60000);
document.addEventListener('visibilitychange',()=>sessionPing());
function logStart(){
  if(!prof||!S||!ON.ready)return;
  const o={at:Date.now(),game:S.game||'casino',pid:prof.pid,n:S.n,humans:S.humans.filter(Boolean).length,online:!!online};
  if(ON.famOK&&ON.db.logStart)ON.db.logStart(S.gid,o);
  if(ON.db.logAll)ON.db.logAll('starts',S.gid,{...o,fam:famName()});
}

/* ---------- family leaderboard ---------- */
// Every finished game is saved once (by game id) to results/{gid}. Online, every phone tries; the first write wins.
// Players are matched by name, so the family should keep using the same names. Bots are recorded but never ranked.
const nameKey=n=>String(n||'').trim().toLowerCase();
let board=null,boardAt=0,homeTab=null;
try{board=JSON.parse(localStorage.getItem('cartas-board'))}catch(e){}
// Player id for a seat: this phone's owner, an online player's own id, or a family member matched by the name typed in.
function seatPid(i){
  if(!S.humans[i])return null;
  const v=viewerSeat();
  if(online){if(i===v)return prof.pid;const st=ON.data&&ON.data.seats&&ON.data.seats[i];return (st&&st.pid)||pidByName(seatName(i))}
  if(i===0)return prof.pid;
  return pidByName(seatName(i));
}
function resultRecord(){
  const U=units(),bis=isB();
  return {gid:S.gid,at:Date.now(),game:S.game||'casino',teams:!!S.teams,n:S.n,to:bis?S.matchTo:S.target,
    players:[...Array(S.n).keys()].map(i=>({name:seatName(i),human:!!S.humans[i],unit:unitOf(i),pid:seatPid(i)})),
    scores:U.map(u=>bis?S.games[u]:S.scores[u]),winner:S.result.winner,online:!!online,by:prof?prof.name:'',
    mom:(S.moms||[]).map(m=>({k:m.k,name:seatName(m.seat),pid:seatPid(m.seat)})),startedAt:S.startedAt||null,mins:S.startedAt?Math.round((Date.now()-S.startedAt)/60000):null,skin};
}
function queueLoad(){try{return JSON.parse(localStorage.getItem('cartas-results-q'))||[]}catch(e){return []}}
function queueSave(q){try{localStorage.setItem('cartas-results-q',JSON.stringify(q.slice(-60)))}catch(e){}}
function postResult(){
  if(!S||!S.result||!S.gid)return;
  if(S.humans.filter(Boolean).length===0)return;
  const q=queueLoad();if(!q.some(r=>r.gid===S.gid))q.push(resultRecord());queueSave(q);
  if(ON.ready&&ON.db.logAll){const r=q.find(x=>x.gid===S.gid);ON.db.logAll('results',S.gid,{at:r.at,game:r.game,mins:r.mins,online:r.online,humans:r.players.filter(p=>p.human).length,pid:prof?prof.pid:'',fam:famName()})}
  // show it on the board straight away, even before it syncs
  board=board||[];if(!board.some(r=>r.gid===S.gid))board.push(q[q.length-1]);people=null;
  flushResults();
}
function flushResults(){
  if(!ON.famOK||!ON.db.postResult)return;
  const q=queueLoad();if(!q.length)return;
  Promise.all(q.map(r=>ON.db.postResult(r).then(()=>r.gid,()=>null))).then(done=>{
    const ok=new Set(done.filter(Boolean));queueSave(queueLoad().filter(r=>!ok.has(r.gid)));tallyAt=0;loadBoard(true);
  });
}
// Personal record is kept on the phone, so if the phone was wiped, rebuild it from the family's shared results.
function rebuildStats(){
  if(!prof||!prof.stats||!board)return;
  const fresh=()=>({solo:{p:0,w:0},team:{p:0,w:0},pass:{p:0,w:0},online:{p:0,w:0}});
  const B={casino:fresh(),bisca:fresh(),arrisca:fresh()};
  for(const r of allResults()){
    const me=(r.players||[]).find(p=>p.human&&p.pid===prof.pid);if(!me||!B[r.game||'casino'])continue;
    const humans=r.players.filter(p=>p.human).length,kind=r.online?'online':humans>1?'pass':r.teams?'team':'solo';
    const b=B[r.game||'casino'][kind];b.p++;if(r.winner===me.unit)b.w++;
  }
  const st=prof.stats;let changed=false;
  for(const g of ['casino','bisca','arrisca']){
    const bk=g==='casino'?st:(st[g]||(st[g]=blankStats()));
    for(const k of ['solo','team','pass','online']){
      const c=B[g][k];
      if(c.p>bk[k].p){bk[k].p=c.p;changed=true}
      if(c.w>bk[k].w){bk[k].w=c.w;changed=true}
    }
  }
  if(changed)saveProf();
}
function loadBoard(force){
  if(!ON.famOK||!ON.db.listResults||(!force&&Date.now()-boardAt<15000))return;boardAt=Date.now();loadNames();
  ON.db.listResults().then(rows=>{people=null;
    const m=new Map(rows.filter(Boolean).map(r=>[r.gid,r]));queueLoad().forEach(r=>{if(!m.has(r.gid))m.set(r.gid,r)});
    board=[...m.values()].sort((a,b)=>a.at-b.at);try{localStorage.setItem('cartas-board',JSON.stringify(board.slice(-400)))}catch(e){}
    try{rebuildStats()}catch(e){}
    if((homeTab==='board'&&screen==='setup')||!prof||screen==='setup')render();
  }).catch(()=>{});
}
let boardFilter='all',boardView='table';
let nameOverrides=null; // pid -> {name, at} from Firebase names/
try{nameOverrides=JSON.parse(localStorage.getItem('cartas-names'))||{}}catch(e){nameOverrides={}}
let people=null; // cache of familyPeople()
function loadNames(){
  if(!ON.famOK||!ON.db.listNames)return;
  ON.db.listNames().then(m=>{nameOverrides=m||{};try{localStorage.setItem('cartas-names',JSON.stringify(nameOverrides))}catch(e){}people=null;
    if((homeTab==='board'&&screen==='setup')||!prof)render()}).catch(()=>{});
}
// Everyone the family knows: pid, current name, games played. Current name comes from names/ (renames), else their latest game.
function familyPeople(){
  if(people)return people;
  const P=new Map();
  const add=(pid,name,at,count)=>{const o=P.get(pid)||{pid,name,at:0,c:0};if(at>=o.at){o.name=name;o.at=at}o.c+=count;P.set(pid,o)};
  allResults().forEach(r=>(r&&r.players||[]).forEach(p=>{if(p.human&&p.pid)add(p.pid,p.name,r.at,1)}));
  Object.entries(nameOverrides||{}).forEach(([pid,v])=>{if(v&&v.name)add(pid,v.name,v.at||0,0)});
  if(prof)add(prof.pid,prof.name,Infinity,0);
  people=[...P.values()];return people;
}
const pidByName=n=>{
  const k=nameKey(n);const m=familyPeople().filter(o=>nameKey(o.name)===k).sort((a,b)=>b.c-a.c);if(m.length)return m[0].pid;
  const w=Object.entries(nameOverrides||{}).filter(([,v])=>v&&(v.was||[]).includes(k)).sort((a,b)=>(b[1].at||0)-(a[1].at||0));
  if(w.length)return w[0][0];
  return prof&&(prof.was||[]).includes(k)?prof.pid:null;
};
const nameOf=pid=>{const o=familyPeople().find(x=>x.pid===pid);return o?o.name:null};
// Which leaderboard person a recorded player is: their id, else (old records, or a typed name on a shared phone) whoever has that name now.
const personKey=p=>p.pid||pidByName(p.name)||('n:'+nameKey(p.name));
const shownName=p=>(p.pid&&nameOf(p.pid))||p.name;
function allResults(){const m=new Map((board||[]).map(r=>[r.gid,r]));queueLoad().forEach(r=>{if(!m.has(r.gid))m.set(r.gid,r)});return [...m.values()].sort((a,b)=>a.at-b.at)}
function boardStats(){
  const P=new Map();
  for(const r of allResults()){
    if(boardFilter==='people'){
      const hu=new Set(r.players.filter(p=>p.human).map(p=>p.unit));if(hu.size<2)continue;
    }else if(boardFilter!=='all'&&r.game!==boardFilter)continue;
    for(const p of r.players){
      if(!p.human||!nameKey(p.name))continue;const k=personKey(p);
      const o=P.get(k)||{key:k,name:p.name,p:0,w:0,best:0,streak:0,bestStreak:0,last:0};
      o.name=k.startsWith('n:')?p.name:(nameOf(k)||p.name);o.p++;const won=r.winner===p.unit;if(won){o.w++;o.streak++;o.bestStreak=Math.max(o.bestStreak,o.streak)}else o.streak=0;
      const sc=(r.scores||[])[p.unit];if(r.game==='casino'&&typeof sc==='number')o.best=Math.max(o.best,sc);
      o.last=Math.max(o.last,r.at);P.set(k,o);
    }
  }
  return [...P.values()].sort((a,b)=>b.w-a.w||(b.w/b.p)-(a.w/a.p)||b.p-a.p);
}
const ago=t=>{const d=(Date.now()-t)/864e5;return d<1?'today':d<2?'yesterday':d<7?`${Math.floor(d)} days ago`:new Date(t).toLocaleDateString(undefined,{day:'numeric',month:'short'})};
function resultLine(r){
  const U=[...new Set(r.players.map(p=>p.unit))],nm=u=>r.players.filter(p=>p.unit===u).map(p=>(p.human?shownName(p):p.name+' (bot)')).join(' & ');
  const w=r.winner,others=U.filter(u=>u!==w);
  if(!U.includes(w))return `<div class="rrow"><span>${U.map(u=>esc(nm(u))).join(' and ')} drew</span><small>${GNAME[r.game]||'Casino'} · ${ago(r.at)}</small></div>`;
  return `<div class="rrow"><span><b>${esc(nm(w))}</b> beat ${others.map(u=>esc(nm(u))).join(', ')}</span><small>${GNAME[r.game]||'Casino'} · ${[w,...others].map(u=>(r.scores||[])[u]).join('–')} · ${ago(r.at)}</small></div>`;
}
function boardHTML(){
  loadBoard();
  const rows=boardStats(),me=prof&&prof.pid;
  const f=(v,t)=>`<button data-act="bfilter" data-v="${v}" aria-pressed="${boardFilter===v}">${t}</button>`;
  const vw=(v,t)=>`<button data-act="bview" data-v="${v}" aria-pressed="${boardView===v}">${t}</button>`;
  const table=rows.length?`<ol class="board">${rows.map((o,i)=>`<li class="${o.key===me?'me-row':''}"><span class="rank">${i===0&&o.w?'★':i+1}</span>${av(o.name)}<span class="ln"><b>${esc(o.name)}</b><small>${o.p} played · ${Math.round(100*o.w/o.p)}%${o.best?` · best ${o.best}`:''}${o.bestStreak>1?` · streak ${o.bestStreak}`:''}</small>${titleChips(o.key)}</span><span class="wins"><b>${o.w}</b><small>won</small></span></li>`).join('')}</ol>`
    :`<p class="note">No games here yet. Finish a game and it shows up for the whole family.</p>`;
  const recent=allResults().filter(r=>boardFilter==='all'||(boardFilter==='people'?new Set(r.players.filter(p=>p.human).map(p=>p.unit)).size>1:r.game===boardFilter)).slice(-8).reverse();
  const head=`${seasonCardHTML()}<div class="seg bview">${vw('table','Table')}${vw('trophies','Trophies')}${vw('rivals','Rivals')}</div>`;
  if(boardView==='trophies')return head+shelfHTML();
  if(boardView==='rivals')return head+rivalsHTML();
  return head+`<section class="tcard"><div class="tchead"><span class="kicker">All time</span></div>
    <div class="seg">${f('all','All')}${f('people','People')}${f('casino','Casino')}${f('bisca','Bisca')}${f('arrisca','Arrisca')}</div>
    ${table}
    <p class="note">Everyone's games count, on one phone or online. Change your name any time; your wins stay with you.${!ON.db&&!ON.unavailable?' Connecting…':ON.unavailable?' Offline: games sync when you are back online.':''}</p></section>
    ${recent.length?`<section class="tcard"><div class="tchead"><span class="kicker">Recent games</span></div><div class="rlist">${recent.map(resultLine).join('')}</div></section>`:''}`;
}

/* ---------- skin tracking: which looks the family actually uses ---------- */
// Each phone shares its current look and games finished per look under skins/{uid}. The picker shows the family tally.
let skinTally=null,tallyAt=0;
function shareSkin(){if(prof&&ON.famOK&&ON.db.saveSkin)ON.db.saveSkin({name:prof.name,skin,games:(prof.stats.skins||{}),at:Date.now()})}
function loadTally(){
  if(!ON.famOK||!ON.db.skinTally||Date.now()-tallyAt<20000)return;tallyAt=Date.now();
  ON.db.skinTally().then(rows=>{const t={};rows.forEach(r=>{if(!r)return;const o=t[r.skin]||(t[r.skin]={now:0,games:0});o.now++;
    Object.entries(r.games||{}).forEach(([k,n])=>{(t[k]||(t[k]={now:0,games:0})).games+=+n||0})});skinTally=t;if(showSkins||sheet==='settings')render()}).catch(()=>{});
}
function tallyLine(id){
  if(!skinTally)return '';const o=skinTally[id];if(!o||(!o.now&&!o.games))return '';
  const top=Object.entries(skinTally).sort((a,b)=>(b[1].games+b[1].now)-(a[1].games+a[1].now))[0][0]===id;
  return `<em class="tally">${top?'★ ':''}${o.now?`${o.now} using`:''}${o.now&&o.games?' · ':''}${o.games?`${o.games} game${o.games===1?'':'s'}`:''}</em>`;
}
function skinButtons(){
  loadTally();
  return `<div class="skins">${SKINS.map(k=>`<button class="skin" data-act="skin" data-v="${k.id}" aria-pressed="${skin===k.id}"><span class="sw" style="background:${k.sw}"><i style="left:16px;background:${k.c[0]};rotate:-8deg"></i><i style="left:30px;background:${k.c[1]};rotate:6deg;box-shadow:inset 0 0 0 2px ${k.c[0]},0 2px 4px rgba(0,0,0,.4)"></i></span><b>${k.name}</b><small>${k.note}</small>${tallyLine(k.id)}</button>`).join('')}</div>`;
}

/* ---------- first-time tips: one bubble at a time, on your turn, each shown once per phone ---------- */
const TIPS=[
  {id:'hand',game:'casino',sel:'.hand .hcard',at:'above',text:'Your turn. Tap a card in your hand, then tap cards on the table to take them or build. The buttons light up when a move works.'},
  {id:'bhand',game:'bisca',sel:'.hand .hcard',at:'above',text:'Your turn. Tap a card, then tap it again (or press Play) to play it. The card under the deck is trumps.'},
  {id:'ahand',game:'arrisca',sel:'.dock .act-flip',at:'above',text:'Your turn. Flip another card, or Stay to bank your row. Flip a number you already have and you lose the round.'},
  {id:'score',sel:'.top .scoretab',at:'below',text:'Hold the score tab to read the full score sheet. A quick tap keeps it open.'},
  {id:'hint',sel:'.top .hintib',at:'below',text:'Stuck? The lightbulb suggests a move. The number is how many hints you have left this game.'},
  {id:'look',sel:'.top [data-act="skins"]',at:'below',text:'Change the look of the table here. Try Christmas, or High contrast if the cards are hard to read.'},
];
let tipsSeen=[];try{tipsSeen=JSON.parse(localStorage.getItem('cartas-tips'))||[]}catch(e){}
function saveTips(){try{localStorage.setItem('cartas-tips',JSON.stringify(tipsSeen))}catch(e){}}
function placeTip(){
  const el=document.getElementById('tip');if(!el)return;
  const off=()=>{el.hidden=true;el.innerHTML=''};
  if(screen!=='game'||!S||S.phase!=='play'||showRules||showSkins||peek||sheet)return off();
  const v=viewerSeat();if(v<0||S.turn!==v||document.querySelector('.app .overlay'))return off();
  const g=S&&S.game||'casino';
  const tip=TIPS.find(t=>!tipsSeen.includes(t.id)&&(!t.game||t.game===g)&&document.querySelector('.app '+t.sel));
  if(!tip)return off();
  const a=document.querySelector('.app '+tip.sel).closest(tip.id.endsWith('hand')?'.dock':'*').getBoundingClientRect();
  const left=TIPS.filter(t=>!tipsSeen.includes(t.id)&&(!t.game||t.game===g)).length;
  el.hidden=false;el.dataset.at=tip.at;el.dataset.id=tip.id;
  el.innerHTML=`<div class="tipb" role="dialog" aria-label="Tip"><p>${tip.text}</p><div class="tiprow"><button data-tip="skip">Skip tips</button><button class="tipok" data-tip="ok">${left>1?'Next':'Got it'}</button></div><i class="tiparr"></i></div>`;
  const b=el.firstElementChild,W=innerWidth,bw=Math.min(300,W-24);b.style.width=bw+'px';
  const cx=a.left+a.width/2,x=Math.max(12,Math.min(W-bw-12,cx-bw/2));
  b.style.left=x+'px';b.querySelector('.tiparr').style.left=Math.max(14,Math.min(bw-26,cx-x-8))+'px';
  if(tip.at==='below')b.style.top=(a.bottom+12)+'px';else b.style.top=Math.max(8,a.top-12-b.offsetHeight)+'px';
}
document.getElementById('tip').addEventListener('click',e=>{
  const t=e.target.closest('[data-tip]');if(!t)return;
  const g=S&&S.game||'casino';
  if(t.dataset.tip==='skip')TIPS.forEach(x=>{if(!tipsSeen.includes(x.id))tipsSeen.push(x.id)});
  else tipsSeen.push(document.getElementById('tip').dataset.id);
  saveTips();placeTip();
});
addEventListener('resize',()=>placeTip());

// End of game: bouncing cards if you won, cards fall off the table if you lost. Only when the game ends while you watch,
// not when you open a game that was already over. The result card waits until it's done.
let endSeen=null;
// What the ending screens need to know: who won, who else played, the best moments.
function fxCtx(W){
  const U=units(),names=u=>S.teams?[seatName(u),seatName(u+2)].join(' & '):seatName(u);
  const sc=S.game==='bisca'?S.games:S.scores,wn=W>=0?names(W):'';
  const moments=(S.moms||[]).filter(m=>MOMS[m.k]).sort((a,b)=>MOMS[b.k].t-MOMS[a.k].t).slice(0,6).map(m=>({n:MOMS[m.k].n,who:seatName(m.seat)}));
  return {game:GNAME[S.game||'casino'],winner:wn,others:U.filter(u=>u!==W).map(names),moments,final:true,
    score:W>=0?U.map(u=>sc[u]).join(' to '):'',num:W>=0?sc[W]:31};
}
function fxSample(){return {game:'Casino',winner:prof?prof.name:'Jono',others:['Alzira','Francisca'],moments:[{n:'Clean sweep',who:prof?prof.name:'Jono'},{n:'Build snatcher',who:'Alzira'}],final:true,score:'31 to 24',num:31}}
function endFx(){
  const key=screen==='game'&&S?S.gid+'|'+S.phase+'|'+S.dealNo:null,prev=endSeen;endSeen=key;
  if(!key||S.phase!=='over'||!prev||prev===key||!prev.startsWith(S.gid+'|')||cfg.party===false||fxReduce())return;
  const W=S.result?S.result.winner:-1;if(W==null||W<0)return;
  const v=viewerSeat(),H=humanSeats();if(v<0&&!H.length)return;
  const won=v>=0?unitOf(v)===W:H.some(s=>unitOf(s)===W);
  const pile=S.piles&&S.piles[W];
  document.body.classList.add('fxend');
  const clear=()=>document.body.classList.remove('fxend');setTimeout(clear,15000);
  const ctx=fxCtx(W);
  const pool=(m,d)=>{const c=cfg[m];return c&&c!=='mix'?c:(cfg.fxClassic?d:null)};
  const wk=pool('fxWin','bounce')||Object.keys(FX_WIN)[Math.floor(Math.random()*Object.keys(FX_WIN).length)];
  const lk=pool('fxLose','collapse')||Object.keys(FX_LOSE)[Math.floor(Math.random()*Object.keys(FX_LOSE).length)];
  setTimeout(()=>{try{(won?(wk==='bounce'?fxWin(pile):fxWinStyle(wk,ctx)):fxLose(lk,ctx)).then(clear,clear)}catch(e){clear()}},650);
}
function render(){
  const fxp=fxSnap();
  let h='';
  if(!prof)h=welcomeHTML();
  else if(screen==='setup')h=setupHTML();
  else if(screen==='usage')h=usageHTML();
  else if(online&&!S)h=onlineWaitHTML();
  else h=gameHTML();
  if(sheet==='table'&&screen==='setup'&&prof)h+=tableSheetHTML();
  if(sheet==='settings'&&screen==='setup'&&prof)h+=settingsSheetHTML();
  if(sheet==='feedback'&&prof)h+=feedbackSheetHTML();
  if(sheet==='face'&&prof)h+=faceSheetHTML();
  if(sheet==='stats'&&prof)h+=statsSheetHTML();
  if(sheet==='oseat'&&prof&&screen==='setup')h+=oseatSheetHTML();
  if(sheet==='family'&&prof)h+=famSheetHTML();
  if(sheet==='fx'&&prof)h+=fxSheetHTML();
  if(showSkins)h+=skinsHTML();
  if(prof&&(sheet==='news'||(screen==='setup'&&!sheet&&!showRules&&!showSkins&&newsDue())))h+=newsHTML();
  if(showRules)h+=`<div class="overlay" data-act="closeRules"><div class="sheet" data-stop>${({bisca:BRULES,arrisca:ARULES})[S?(S.game||'casino'):cfg.game]||RULES}<div class="row"><button class="btn" data-act="tipsReset">${tipsSeen.length?'Show the tips again':'Tips are on'}</button><button class="btn" data-act="feedback">Send feedback</button><button class="btn" data-act="news">What's new</button><button class="btn primary" data-act="closeRules">Got it</button></div><p class="note" style="text-align:center">Cartas version ${APPV}</p></div></div>`;
  recordResult();
  if(prof&&screen==='game'&&S)h=h.replace('<div class="cloth"></div>','<div class="cloth"></div>'+emoHTML());
  app.className='app'+(prof&&screen==='game'&&S?' game'+(S.phase==='play'?'':' between'):' homeapp');
  app.innerHTML=h;
  saveLocal();momCheck();
  try{fxPlay(fxp)}catch(e){}
  fxRemember();
  try{endFx()}catch(e){document.body.classList.remove('fxend')}
  if(peek)drawPeek();
  updateTitle();
  placeTip();
  turnBuzz();
}
function softRender(){const a=document.activeElement;if(a&&(a.tagName==='INPUT'||a.tagName==='TEXTAREA'))return;render()}
function updateTitle(){document.title=(online&&S&&S.phase==='play'&&S.turn===ON.seat)?'Your turn · Cartas':'Cartas'}

// Names already on the family leaderboard, most played first, so a new phone is one tap and names stay consistent.
function familyNames(){
  if(!prof)loadBoard();
  const out=familyPeople().filter(o=>o.c>0||o.at>0).map(o=>({...o}));
  // people who only ever played on someone else's phone have no id yet: offer their name too
  const c=new Map();allResults().forEach(r=>r.players.forEach(p=>{if(!p.human||p.pid||pidByName(p.name))return;const k=nameKey(p.name);if(!k)return;const o=c.get(k)||{pid:'n:'+p.name,name:p.name,c:0};o.c++;c.set(k,o)}));
  return [...out,...c.values()].sort((a,b)=>b.c-a.c).slice(0,10);
}
let welcomeAsk=null;
// Typed name on a new phone: if it matches someone in the family, ask before splitting their history.
function welcomeName(v){
  const n=(v||'').trim().slice(0,12);if(!n)return false;
  const pid=pidByName(n);if(pid){welcomeAsk={name:nameOf(pid)||n,pid};return true}
  return setName(n);
} // {name, pid} when a typed name matches someone already in the family
function welcomeHTML(){
  return `<div class="home welcome">
    <div class="wfan">${cardHTML({r:10,s:'D'})}${cardHTML({r:1,s:'H'})}${cardHTML({r:7,s:'S'})}</div>
    <h1 class="brand big">Cartas</h1>
    <p class="wsub">Casino, Bisca and Arrisca, the way we play them at the kitchen table.</p>
    <section class="tcard">${welcomeAsk?`<span class="kicker">There's already a ${esc(welcomeAsk.name)}</span><p>Is that you? Then your wins and history come with you.</p>
      <div class="row" style="justify-content:flex-start"><button class="btn primary" data-act="iam" data-v="${esc(welcomeAsk.pid)}">Yes, that's me</button><button class="btn" data-act="iamnew">No, I'm someone new</button></div>`
    :`${familyNames().length?`<span class="kicker">Who's playing?</span><div class="namechips">${familyNames().map(o=>`<button class="chip" data-act="iam" data-v="${esc(o.pid)}">${av(o.name)}<span>${esc(o.name)}</span></button>`).join('')}</div><span class="kicker">Or someone new</span>`:'<span class="kicker">What do we call you?</span>'}
    <input class="txt" id="welcome-name" maxlength="12" placeholder="Your name" autocomplete="nickname" aria-label="Your name">`}
    <p class="note">No account needed. Only once per phone.</p>${ON.ready&&ACC.anon?`<button class="link" data-act="acct">Played before? Sign in to get your progress back</button>${ACC.msg?`<p class="note warn">${esc(ACC.msg)}</p>`:''}`:''}</section>
    <div class="dealbar"><span></span><button class="deal" data-act="welcome">Let's play</button></div></div>`;
}
function statsPanel(){
  const st=prof.stats,row=(l,x)=>x.p?`<div><span>${l}</span><small>${x.w} won of ${x.p} · ${Math.round(100*x.w/x.p)}%</small></div>`:'';
  const bs=st.bisca||blankStats(),as=st.arrisca||blankStats();
  const rows=row('Casino against bots',st.solo)+row('Casino with a bot partner',st.team)+row('Casino pass and play',st.pass)+row('Casino online',st.online)
    +row('Bisca against bots',bs.solo)+row('Bisca with a bot partner',bs.team)+row('Bisca pass and play',bs.pass)+row('Bisca online',bs.online)
    +row('Arrisca against bots',as.solo)+row('Arrisca pass and play',as.pass)+row('Arrisca online',as.online);
  return `<div class="panel"><h3>${esc(prof.name)}'s record</h3>${rows?`<div class="seatlist">${rows}</div>`:'<p class="note">No finished games yet.</p>'}
    ${st.best?`<p class="note">Best winning streak against bots: ${st.best}${st.streak?` · current ${st.streak}`:''}</p>`:''}
    <div class="seatrow"><span class="pos"><b>Name</b>Shown at the table</span><button class="btn" data-act="rename">Change</button></div>
    ${renaming?`<div class="joinrow"><input class="txt" id="rename" value="${esc(prof.name)}" maxlength="12"><button class="btn primary" data-act="saveName">Save</button></div>`:''}</div>`;
}
// Home screen nudge to install, until it's installed or waved off (comes back after two weeks).
function alertsLostHTML(){
  if(!pushLost()||Notification.permission==='denied')return '';
  return `<div class="instbar"><span><b>Turn alerts are off on this phone</b><small>Your phone switched them off. Turn them back on to get pinged for your turn and invites.</small></span><span class="tbbtns"><button class="tbgo" data-act="alerts" data-v="1">Turn on</button></span></div>`;
}
function installBannerHTML(){
  if(isStandalone())return '';
  try{if(Date.now()-(+localStorage.getItem('cartas-noinstall')||0)<14*864e5)return ''}catch(e){}
  const how=installEvt?'':isIOS()?'In Safari tap Share, then <b>Add to Home Screen</b>.':'In Chrome tap <b>⋮</b>, then <b>Add to Home screen</b> or <b>Install app</b>.';
  return `<div class="instbar"><span><b>Get Cartas on your home screen</b>${how?`<small>${how}</small>`:'<small>Opens like an app, alerts work, works offline.</small>'}</span><span class="tbbtns"><button class="link" data-act="noInstall">Not now</button>${installEvt?'<button class="tbgo" data-act="install">Install</button>':''}</span></div>`;
}
function installPanel(){
  if(isStandalone())return '';
  if(installEvt)return `<div class="panel"><h3>Install</h3><div class="seatrow"><span class="pos"><b>Add Cartas to your phone</b>Opens like an app</span><button class="btn primary" data-act="install">Install</button></div></div>`;
  if(isIOS())return `<div class="panel"><h3>Install</h3><p class="note">In Safari, tap the Share button, then <b>Add to Home Screen</b>. Cartas then opens like an app.</p></div>`;
  return `<div class="panel"><h3>Install</h3><p class="note">In Chrome, tap <b>⋮</b> then <b>Add to Home screen</b> or <b>Install app</b>. Cartas then opens like an app.</p></div>`;
}
function skinsHTML(){
  return `<div class="overlay" data-act="closeSkins"><div class="sheet" data-stop><h2>Pick a look</h2><p class="note">Just for this phone. Everyone picks their own.</p>
    ${skinButtons()}
    <div class="row"><button class="btn primary" data-act="closeSkins">Done</button></div></div></div>`;
}
function scoreTabHTML(){
  if(isA())return aScoreTabHTML();
  if(isB())return bScoreTabHTML();
  const U=units(),v=viewerSeat(),myU=v>=0?unitOf(v):-1;
  return `<button class="scoretab ${U.length>2?'many':''}" data-peek aria-label="Score sheet. Hold to read it, or tap to pin it open">${U.map(u=>`<span class="u"><i>${esc(shortLabel(u))}</i> <b>${S.scores[u]}</b></span>`).join('')}<small>to ${S.target}<br>hold</small></button>`;
}
function drawPeek(){
  const el=document.getElementById('peek');
  if(!peek||screen!=='game'||!S){el.hidden=true;el.innerHTML='';peek=null;return}
  el.hidden=false;
  el.innerHTML=`<div class="overlay peek" data-peekclose>${slipHTML()}</div>`;
  placeTip();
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
  home:`<svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" d="M4 11l8-7 8 7M6.5 9v10h4v-5h3v5h4V9"/></svg>`,
  look:`<svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true"><path fill="currentColor" d="M12 3a9 9 0 0 0 0 18c1.1 0 1.8-.8 1.8-1.7 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-1 .8-1.7 1.8-1.7H17a4 4 0 0 0 4-4C21 6.6 17 3 12 3zm-5.5 9a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm3-4a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm5 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm3 4a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3z"/></svg>`,
  rules:`<svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" d="M9.2 9a2.9 2.9 0 1 1 4.3 2.5c-.9.5-1.5 1.1-1.5 2.1v.6"/><circle cx="12" cy="17.6" r="1.3" fill="currentColor"/></svg>`,
  quit:`<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" d="M6 6l12 12M18 6L6 18"/></svg>`,
  back:`<svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" d="M15 5l-7 7 7 7"/></svg>`,
  bulb:`<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="currentColor" d="M12 2a7 7 0 0 0-4 12.7V17a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1v-2.3A7 7 0 0 0 12 2zm-2 18h4v1a1 1 0 0 1-1 1h-2a1 1 0 0 1-1-1z"/></svg>`};
function menuHTML(hint=''){
  return `<div class="menu">${hint}<button class="ib" data-act="skins" aria-label="Change the look">${ICON.look}</button><button class="ib" data-act="rules" aria-label="Rules">${ICON.rules}</button><button class="ib leave" data-act="quit" aria-label="${online?'Leave table':'Leave table, your game is saved'}">${ICON.home}<span>Leave</span></button></div>`;
}
const avColor=n=>{let h=0;for(const ch of n)h=(h*31+ch.charCodeAt(0))>>>0;return ['#b8432f','#2f6f8f','#6a8f2f','#8f5a2f','#7a3f8f','#2f8f6f','#8f2f52'][h%7]};
const avL=(n,cls='')=>`<span class="av ${cls}" style="background:${avColor(n||'?')}">${esc((n||'?').trim().charAt(0).toUpperCase())}</span>`;
// Whose face goes with a name: yours, a family member's saved face, a bot's, or a made up one.
function faceOf(n,pid){
  const k=nameKey(n);
  if(prof&&(pid===prof.pid||(!pid&&k===nameKey(prof.name))))return prof.face||genFace(prof.name);
  const id=pid||pidByName(n),o=id&&nameOverrides&&nameOverrides[id];
  if(o&&o.face)return o.face;
  return BOT_FACES[k]||genFace(n||'?');
}
const av=(n,cls='',pid)=>`<span class="av face ${cls}">${faceSVG(faceOf(n,pid))}</span>`;
function seatFace(i){const st=online&&ON.data&&ON.data.seats&&ON.data.seats[i];return faceOf(seatName(i),st&&st.pid)}
function wonTotal(){const st=prof.stats,b=st.bisca||blankStats(),x=st.arrisca||blankStats();return ['solo','team','pass','online'].reduce((a,k)=>a+st[k].w+b[k].w+x[k].w,0)}
function gameCardHTML(id){
  const on=cfg.game===id,c={bisca:{n:'Bisca',t:'Tricks and trumps',r:'A',s:'♥'},arrisca:{n:'Arrisca',t:'Push your luck',r:'7',s:'7'},casino:{n:'Casino',t:'Capture and build',r:'10',s:'♦'}}[id];
  return `<button class="gcard ${on?'on':''}" data-act="game" data-v="${id}" aria-pressed="${on}">
    <span class="gi tl">${c.r}${id==='arrisca'?'':`<i>${c.s}</i>`}</span><span class="gi br">${c.r}${id==='arrisca'?'':`<i>${c.s}</i>`}</span>
    <span class="gpip ${id==='arrisca'?'gnum':''}">${c.s}</span>
    <span class="gname">${c.n}</span><span class="gtag">${c.t}</span></button>`;
}
function lineupHTML(){
  const bis=cfg.game==='bisca',bo=bOpts();
  let idx,roles;
  if(cfg.game==='arrisca'){idx=[0,1,2,3];roles=idx.map((x,k)=>k?'Opponent':'You')}
  else if(bis&&bo.n===2){idx=[0,2];roles=['You','Opponent']}
  else if(bis){idx=[0,1,2,3];roles=['You','Opponent','Partner','Opponent']}
  else{idx=[0,1,2,3];const t=cTeams();roles=['You','Opponent',t?'Partner':'Opponent','Opponent']}
  const c=isC();
  return `<ul class="lineup">${idx.map((i,k)=>{const st=cfg.seats[i],off=c&&i&&st.off;
    const cur=off?'Off':st.human?'Person':'Bot';
    // Casino seats cycle Bot, Person, Off. Can't switch off the last other player.
    const next=!c?(st.human?'bot':'person'):cur==='Bot'?'person':cur==='Person'?(cIdx().length>2?'off':'bot'):'bot';
    return `<li class="${off?'off':roles[k]==='Partner'||k===0?'ours':''}">${av(st.name)}<span class="ln"><b>${esc(st.name)}</b><small>${off?'Not playing':roles[k]+(i?` · ${st.human?'person':'bot'}`:'')}</small></span>
      ${i?`<button class="chip" data-act="seat3" data-i="${i}" data-v="${next}" aria-label="Make ${esc(st.name)} ${next==='off'?'not play':'a '+next}">${cur}</button>`:''}</li>`}).join('')}</ul>`;
}
// Casino offline: any seat can be switched off, so 2, 3 or 4 play. Teams only with all four.
const cIdx=()=>[0,1,2,3].filter(i=>!i||!cfg.seats[i].off);
const cOne=()=>cIdx().length===2;
const cTeams=()=>cIdx().length===4&&cfg.teams;
const isC=()=>cfg.game!=='bisca';
function rulesLine(){
  const h=hintCap(),ht=(h===0?'no hints':h<0?'unlimited hints':`${h} hints`)+(botLvl()===1?'':botLvl()===0?' · easy bots':' · hard bots');
  if(cfg.game==='arrisca'){const o=aOpts(),n=cfg.mode==='online'?cfg.on.n:cIdx().length;return [`${n} players`,`first to ${o.target}`,ht].join(' · ')}
  if(cfg.game==='bisca'){const o=bOpts(),n=cfg.mode==='online'?cfg.on.n:o.n;
    return [n===4?'2 teams':'1 on 1',n===2?`${o.hs} cards`:'3 cards',o.swap2?'2 swaps trump':'no swapping',o.follow?'follow suit at the end':null,`first to ${o.matchTo}`,ht].filter(Boolean).join(' · ')}
  return [cfg.mode==='online'?null:cOne()?'1 on 1':cIdx().length===3?'3 players':(cfg.teams?'2 teams':'every player for themselves'),`to ${cfg.target}`,cfg.sweeps?'clarizas count':'no clariza points',ht].filter(Boolean).join(' · ');
}
function tableSheetHTML(){
  const bis=cfg.game==='bisca',bo=bOpts(),local=cfg.mode!=='online';
  let seats='';
  if(local){
    const arr=cfg.game==='arrisca';
    const idx=bis&&bo.n===2?[0,2]:[0,1,2,3];
    const L=bis&&bo.n===2?['You','Your opponent']:['You','On your left',(bis||(!arr&&cTeams()))?'Across (partner)':'Across','On your right'];
    const c=!bis,canOff=cIdx().length>2;
    seats=`<div class="panel"><h3>Names</h3>${idx.map((i,k)=>`<div class="seatrow"><label class="pos" for="seat-name-${i}"><b>${L[k]}</b>
        <input class="txt" id="seat-name-${i}" data-name="${i}" value="${esc(cfg.seats[i].name)}" maxlength="12" list="famnames"></label>
        ${i===0?'':(()=>{const st=cfg.seats[i],off=c&&st.off;return `<div class="seg"><button data-act="seat3" data-i="${i}" data-v="person" aria-pressed="${!off&&st.human}">Person</button><button data-act="seat3" data-i="${i}" data-v="bot" aria-pressed="${!off&&!st.human}">Bot</button>${c?`<button data-act="seat3" data-i="${i}" data-v="off" aria-pressed="${off}" ${off||canOff?'':'disabled'}>Off</button>`:''}</div>`})()}</div>`).join('')}
      <datalist id="famnames">${familyPeople().map(o=>`<option value="${esc(o.name)}">`).join('')}</datalist>
      <p class="note">Pick family names from the list so their wins land on the leaderboard. More than one person on this phone? Pass it round; each player's cards stay hidden until they tap to see them.</p></div>`;
  }
  const arr=cfg.game==='arrisca';
  const teams=!bis&&!arr&&local?`${cIdx().length===4?`<div class="panel"><h3>Teams</h3><div class="seg"><button data-act="teams" data-v="1" aria-pressed="${cfg.teams}">Two teams</button><button data-act="teams" data-v="0" aria-pressed="${!cfg.teams}">Every player for themselves</button></div></div>`:''}`:'';
  return `<div class="overlay" data-act="closeSheet"><div class="sheet" data-stop><h2>${GNAME[cfg.game]} table</h2>
    ${teams}${arr?aSetupPanel():bis?bSetupPanel():rulesPanel()}${hintsPanel()}${botsPanel()}${seats}
    <div class="row"><button class="btn primary" data-act="closeSheet">Done</button></div></div></div>`;
}
let faceDraft=null,faceTab='h';
function faceSheetHTML(){
  const f=faceDraft,part=FPARTS.find(p=>p.k===faceTab);
  const label=i=>faceTab==='t'?FHATS[i]:'';
  // colour parts show swatches; the rest show the face with that option
  const sw=faceTab==='k'?FSKIN:faceTab==='c'?FHAIRC:faceTab==='bg'?FBG:null;
  const opts=[...Array(part.n).keys()].map(i=>`<button class="fopt ${sw?'swatch':''}" data-act="fpick" data-v="${i}" aria-pressed="${f[faceTab]===i}" aria-label="${part.name} ${i+1}${label(i)?' '+label(i):''}">${sw?`<i style="background:${sw[i]}"></i>`:faceSVG(Object.assign({},f,{[faceTab]:i}),{plain:true})}</button>`).join('');
  const xmasNote=skin==='xmas'&&!f.t?'<p class="note">No hat picked, so you get a Santa hat while the Christmas look is on.</p>':skin==='pixel'&&f.s!==1?'<p class="note">While the Pixel look is on, everyone shows up Blocky at the table.</p>':'';
  return `<div class="overlay" data-act="closeSheet"><div class="sheet facesheet" data-stop>
    <div class="fhead"><div class="fbig">${faceSVG(f,{keep:true})}</div><div><h2>Your face</h2><button class="btn" data-act="fshuffle">Shuffle</button></div></div>
    <div class="ftabs">${FPARTS.map(p=>`<button data-act="ftab" data-v="${p.k}" aria-pressed="${p.k===faceTab}">${p.name}</button>`).join('')}</div>
    <div class="fgrid">${opts}</div>${xmasNote}
    <div class="row"><button class="btn ghost" data-act="settings">Cancel</button><button class="btn primary" data-act="fsave">Save</button></div></div></div>`;
}
let updMsg='';
async function checkUpd(){
  updMsg='Checking...';softRender();
  try{const n=await window.cartasLatest();if(n>+APPV){updMsg='Updating to '+n+'...';render();window.hardUpdate();return}updMsg='You are on the latest'}catch(e){updMsg='Could not check. Online?'}
  render();
}
const sw=(act,on,label,sub)=>`<button class="tg" role="switch" aria-checked="${on}" data-act="${act}" data-v="${on?0:1}"><span class="tgl"><b>${label}</b>${sub?`<small>${sub}</small>`:''}</span><i class="swt"><i></i></i></button>`;
const acctRow=()=>ON.ready?(ACC.anon?mrow('acct','Save my progress','Sign in'):mrow('acct',ACC.out?'Tap again to sign out':'Signed in',ACC.out?'':esc(ACC.email))):'';
const mrow=(act,label,val,extra='')=>`<button class="mrow" data-act="${act}"${extra}><span>${label}</span><em>${val||''}</em><b aria-hidden="true">&#8250;</b></button>`;
function settingsSheetHTML(){
  const toggles=sw('buzz',cfg.buzz!==false&&canBuzz(),'Buzz',canBuzz()?'':'Not on iPhone')+sw('party',cfg.party!==false,'Animations')+(PUSHC.url&&pushCan()?sw('alerts',pushOn(),'Turn alerts',pushLost()?'Switched off':''):'');
  return `<div class="overlay" data-act="closeSheet"><div class="sheet" data-stop>
    <div class="profilehead"><button class="facebtn" data-act="face" aria-label="Make your face">${av(prof.name,'lg')}<span class="pen">✎</span></button><div><h2>${esc(prof.name)}</h2><p class="note">${wonTotal()} games won</p>${titleChips(prof.pid)}</div></div>
    <div class="mlist">${acctRow()}${mrow('skins','Look',SKINS.find(k=>k.id===skin).name)}${mrow('face','Your face',prof.face?'':'Make one')}${mrow('fxsheet','Win and lose shows',cfg.party===false?'Off':'')}${mrow('famsheet','Family',fam&&ON.famOK?esc(fam.name):'Not joined')}</div>
    ${ACC.msg?`<p class="note warn">${esc(ACC.msg)}</p>`:''}
    <div class="tgrid">${toggles}</div>
    ${pushLost()?'<p class="note warn">Your phone switched alerts off. Flip Turn alerts back on.</p>':''}${pushMsg?`<p class="note warn">${esc(pushMsg)}</p>`:''}
    <div class="mlist">${isOwner()?mrow('usage','App usage'):famOwner()?mrow('stats','Family stats'):''}${mrow('feedback','Send feedback')}</div>
    ${statsPanel()}${installPanel()}
    <p class="note ver">Phone ID <span class="famcode">${esc(ON.uid||"...")}</span></p>
    <p class="note ver">Version ${APPV} · <button class="link" data-act="checkupd">${esc(updMsg||'Check for updates')}</button></p>
    <div class="row"><button class="btn primary" data-act="closeSheet">Done</button></div></div></div>`;
}
function oseatSheetHTML(){
  const i=ON.seatPick,n=cfg.on.n,arr=cfg.game==='arrisca';
  const label=n===2?'Opponent':['','On your left',arr?'Across':'Your partner','On your right'][i];
  const cur=cfg.on.res[i]?cfg.on.res[i].pid:cfg.on.person[i]||n===2?'any':'bot';
  const taken=new Set(Object.entries(cfg.on.res).filter(([k,v])=>+k!==i&&v).map(([k,v])=>v.pid));
  const P=ON.famOK?familyPeople().filter(p=>p.pid!==prof.pid&&!taken.has(p.pid)).sort((a,b)=>b.c-a.c||b.at-a.at).slice(0,12):[];
  const row=(v,name,sub,on)=>`<button class="mrow" data-act="oset" data-v="${esc(v)}" data-name="${esc(name)}"><span>${esc(name)}${sub?`<small class="mrs">${sub}</small>`:''}</span>${on?'<em>chosen</em>':''}</button>`;
  return `<div class="overlay" data-act="closeSheet"><div class="sheet" data-stop><h2>${label}</h2>
    <div class="mlist">${n===4?row('bot','Bot','The computer plays this seat',cur==='bot'):''}${row('any','Anyone','Whoever joins with the code',cur==='any')}${P.map(p=>row(p.pid,p.name,'Gets an invite when you start',cur===p.pid)).join('')}</div>
    ${ON.famOK?'':'<p class="note">Join a family to pick people by name.</p>'}
    <div class="row"><button class="btn primary" data-act="closeSheet">Done</button></div></div></div>`;
}
function famSheetHTML(){
  return `<div class="overlay" data-act="closeSheet"><div class="sheet" data-stop>
    <h2>Family</h2>${famPanelHTML()}
    <div class="row"><button class="btn ghost" data-act="settings">Back</button><button class="btn primary" data-act="closeSheet">Done</button></div></div></div>`;
}
function fxSheetHTML(){
  return `<div class="overlay" data-act="closeSheet"><div class="sheet" data-stop>
    <h2>Win and lose shows</h2><div class="tgrid">${sw('party',cfg.party!==false,'Animations')}</div>${cfg.party===false?'':fxPickHTML()}
    <div class="row"><button class="btn ghost" data-act="settings">Back</button><button class="btn primary" data-act="closeSheet">Done</button></div></div></div>`;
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
    if(ON.unavailable)inner=`<p class="note">Online play needs an internet connection. You can still play offline.</p><div class="actions left"><button class="btn" data-act="mode" data-v="local">Play offline</button></div>`;
    else if(!ON.ready)inner=`<p class="note">Connecting…</p>`;
    else if(ON.pick){
      const d=ON.pick.d,nm=i=>d.seats[i].bot?d.seats[i].name+' (bot)':(d.seats[i].name||'open seat');
      inner=`<div class="tchead"><span class="kicker">Pick your seat in ${esc(d.code)}</span></div><div class="pickseat">${ON.pick.open.map(i=>`<button data-act="pickseat" data-i="${i}"><b>Partner: ${esc(nm((i+2)%4))}</b><span class="note">Against ${esc(nm((i+1)%4))} and ${esc(nm((i+3)%4))}</span></button>`).join('')}</div>
        <div class="actions left"><button class="btn ghost" data-act="cancelpick">Cancel</button></div>`;
    }else{
      const n=cfg.on.n,arr=cfg.game==='arrisca';
      inner=`<div class="tchead"><span class="kicker">New game</span><button class="link" data-act="table">Rules</button></div>
        <div class="seg"><button data-act="onn" data-v="2" aria-pressed="${n===2}">${arr?'2 players':'1 on 1'}</button><button data-act="onn" data-v="4" aria-pressed="${n===4}">${arr?'4 players':'2 teams of 2'}</button></div>
        <div class="seats3 ${n===2?'one':''}">${(n===2?[1]:[2,1,3]).map(i=>{const r=cfg.on.res[i],bot=!cfg.on.person[i]&&n===4;
          return `<button class="seat3 ${i===2&&!arr&&n===4?'ours':''}" data-act="oseat" data-i="${i}"><small>${n===2?'Opponent':['','Left',arr?'Across':'Partner','Right'][i]}</small><b>${bot?'Bot':r?esc(r.name):'Anyone'}</b></button>`}).join('')}</div>
        <p class="rline">${esc(rulesLine())}</p>`;
      cta=`<button class="deal" data-act="create">Start a game</button>`;
    }
    const mine=ON.ready?ON.mine.map(raw=>{
      const d=normalize(raw);const seat=d.seats.findIndex(x=>x.uid===ON.uid);
      const others=d.seats.filter((x,i)=>i!==seat&&(x.uid||x.bot)).map(x=>x.name).join(', ');
      const st=d.status==='waiting'?'waiting':d.status==='over'?'finished':(d.state&&d.state.phase==='play'&&d.state.turn===seat?'your turn':'in play');
      return `<button class="gamerow" data-act="resume" data-code="${esc(d.code)}"><b>${esc(d.code)}</b><span>${GNAME[d.game]||'Casino'}${others?' with '+esc(others):''}</span><small class="${st==='your turn'?'hot':''}">${st}</small></button>`;
    }).join(''):'';
    body=`<section class="tcard">${inner}</section>
      ${ON.ready&&!ON.pick?`<section class="tcard joincard"><div class="joinrow"><input class="txt" id="join-code" placeholder="Code" maxlength="4" autocapitalize="characters" autocomplete="off" aria-label="Game code"><button class="btn" data-act="join">Join with code</button></div>
        ${ON.msg?`<p class="note warn">${esc(ON.msg)}</p>`:''}</section>`:''}
`;
  }
  return `<div class="home">
    <header class="hbar"><span class="brand">Cartas</span>
      <button class="me" data-act="settings" aria-label="Settings and profile">${av(prof.name)}<span class="mt"><b>${esc(prof.name)}</b><small>${wonTotal()} won</small></span><span class="gear">${GEAR}</span></button></header>
    ${homeTab==='board'?'':gamesHTML()}${famPromptHTML()}${inviteBannerHTML()}${alertsLostHTML()}${installBannerHTML()}
    <div class="decks three">${gameCardHTML('casino')}${gameCardHTML('bisca')}${gameCardHTML('arrisca')}</div>
    <div class="tabs" role="tablist"><button role="tab" data-act="mode" data-v="local" aria-selected="${local&&homeTab!=='board'}">${TICON.phone}<span>Play offline</span></button><button role="tab" data-act="mode" data-v="online" aria-selected="${!local&&homeTab!=='board'}">${TICON.globe}<span>Online</span></button><button role="tab" data-act="board" aria-selected="${homeTab==='board'}">${TICON.board}<span>Leaderboard</span></button>${cupTabHTML()}</div>
    ${homeTab==='board'?(ON.famOK?boardHTML():famCardHTML()):(!local&&ON.ready&&!ON.famOK?famCardHTML():'')+body}
    <div class="dealbar"><button class="link" data-act="rules">How to play</button>${homeTab==='board'?'':cta}</div>
  </div>`;
}
function onlineWaitHTML(){
  const d=ON.data;
  let inner;
  if(d&&d.status==='waiting'){
    const rows=d.seats.map((x,i)=>`<div><span>${x.bot?esc(x.name):x.uid?esc(x.name)+((+x.av||0)<60?' <i class="oldv">needs the new version</i>':''):x.res?esc(x.rname||'Invited')+' <i>invited</i>':'<i>waiting…</i>'}</span>${ON.seat===0&&i>0&&x.uid&&!x.bot?`<button class="link" data-act="unseat" data-i="${i}">Remove</button>`:''}<small>${i===ON.seat?'you':x.bot?'bot':d.n===4&&d.game!=='arrisca'?(i%2===ON.seat%2?'partner':'other team'):'opponent'}</small></div>`).join('');
    const fam=invitePanelHTML(d);
    inner=`${fam}
    <h3>${fam?'Or send the code':'Game code'}</h3><div class="code" id="game-code">${esc(d.code)}</div>
    <p>Send this code or link to the other ${d.seats.filter(x=>!x.bot&&!x.uid).length>1?'players':'player'}. They open the link (or the app, pick <b>Online</b> and type the code). The cards are dealt when every seat is filled.</p>
    <div class="actions left">${navigator.share?`<button class="btn" data-act="share">Share link</button>`:''}<button class="btn" data-act="copy">${ON.copied?'Copied':'Copy link'}</button></div>
    <h3>Seats</h3><div class="seatlist">${rows}</div>
    <div class="actions left"><button class="btn ghost" data-act="leave">Home</button>${ON.seat===0?`<button class="btn ${cancelArm?'danger':'ghost'}" data-act="cancelGame">${cancelArm?'Tap again to cancel':'Cancel game'}</button>`:''}</div>
    <p class="note">Home keeps the game open under Your games.${ON.seat===0?' Cancel game deletes it and its invites.':''}</p>`;
  }else if(d===null&&!ON.stale)inner=`<p>Connecting to the game…</p><div class="actions left"><button class="btn ghost" data-act="leave">Back</button></div>`;
  else inner=`<p>${ON.msg?esc(ON.msg):"Can't reach the game right now. Check your connection."}</p><div class="actions left"><button class="btn ghost" data-act="leave">Back</button></div>`;
  return `<div class="setup"><div class="hero"><div><h1>${GNAME[d&&d.game]||'Casino'}</h1></div><button class="ib homeb" data-act="leave" aria-label="Home">${ICON.home}</button></div><div class="panel">${inner}</div></div>`;
}

function seatHTML(i){
  const pos=relPos(i),v=viewerSeat(),me=i===v;
  const turn=S.phase==='play'&&S.turn===i;
  const meta=me?'you':(!S.humans[i]?'bot':'');
  const presence=online&&S.humans[i]&&!me?`<span class="dot ${ON.here.has(i)?'on':''}" title="${ON.here.has(i)?'Here':'Away'}"></span>`:'';
  return `<div class="seat p-${pos} ${turn?'turn':''}" data-seat="${i}">${S.dealer===i?'<span class="dealer" title="Dealer">D</span>':''}<span class="sface">${faceSVG(seatFace(i))}</span><span class="nm">${esc(seatName(i))}</span>
    <span class="cnt">${backHTML('mini')}${S.hands[i].length}</span>${presence}${meta?`<span class="meta">${meta}</span>`:''}</div>`;
}
function deckHTML(){
  if(!S.deck.length)return '';
  const L=Math.min(14,Math.ceil(S.deck.length/3)),sh=[];
  for(let k=1;k<=L;k++)sh.push(`${-k*.45}px ${k*.9}px 0 0 var(--cardpaper)`,`${-k*.45}px ${k*.9}px 0 .6px rgba(0,0,0,.22)`);
  return `<div class="deck k-${relPos(S.dealer)}" title="${S.deck.length} cards left to deal"><div class="stack" style="border-radius:5px;box-shadow:${sh.join(',')}">${backHTML()}</div><span class="lbl">${S.deck.length} left</span></div>`;
}
function slipHTML(){
  if(isA())return aSlipHTML();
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
  return `<div class="slip" aria-label="Score sheet"><h2>Deal ${S.dealNo} · to ${S.target}</h2><table><thead><tr><th></th>${U.map(u=>`<th><span class="${u===myU?'me':''}">${esc(shortLabel(u))}</span></th>`).join('')}</tr></thead>
    <tbody>${rows.map(([l,cells,cls])=>`<tr class="${cls||''}"><td>${l}</td>${cells.join('')}</tr>`).join('')}</tbody></table>
    ${S.log.length?`<div class="hint">${S.log.slice(-4).map(esc).join('<br>')}</div>`:''}
    ${online?`<div class="hint">Game ${esc(ON.data.code)}</div>`:''}</div>`;
}
function scorecardHTML(){
  if(isA())return aScorecardHTML();
  if(isB())return bScorecardHTML();
  const R=S.result,U=units(),v=viewerSeat(),myU=v>=0?unitOf(v):-1;
  const over=S.phase==='over';
  const title=over?`${esc(unitLabel(R.winner)==='Us'||unitLabel(R.winner)==='Me'?(S.teams?'We win!':'I win!'):unitName(R.winner)+(S.teams?' win!':' wins!'))}`:`Deal ${S.dealNo}`;
  const short=l=>l==='Most cards'?'Cards':l==='Most spades'?'Spades':l.startsWith('Menina')?'Menina':l;
  const body=R.rows.map(r=>`<tr><td>${short(r.label)}</td>${r.detail.map((d,i)=>{
    const p=r.pts[i];const show=r.label.startsWith('Most')?`${d}${p?` <b>+${p}</b>`:''}`:(p?`+${p}`:'');
    return `<td>${show||'–'}</td>`}).join('')}</tr>`).join('');
  return `<div class="overlay"><div class="scrapwrap"><div class="scrap">
    <div class="stain"></div>
    <h2>${title}</h2>
    <table><thead><tr><th></th>${U.map(u=>`<th>${esc(shortLabel(u))}</th>`).join('')}</tr></thead><tbody>
    ${body}
    <tr class="dealrow"><td>Deal</td>${R.totals.map(t=>`<td>+${t}</td>`).join('')}</tr>
    <tr class="game"><td>Total</td>${U.map((u,i)=>{const prev=S.scores[u]-R.totals[i];const now=S.scores[u];const txt=R.totals[i]?`<s>${prev}</s>${now}`:`${now}`;return `<td>${u===R.winner?`<span class="circled">${txt}</span>`:txt}</td>`}).join('')}</tr>
    </tbody></table>
    ${momStrip(over)}${over?rivalLine():''}<div class="note">${over?'Good game.':`First to ${S.target}.`}</div>
  </div>
  <div class="row">${over?`<button class="btn ghost homebtn" data-act="${online?'leave':'setup'}">${ICON.home}Home</button><button class="btn primary big" data-act="rematch">Play again</button>`:`<button class="btn primary big" data-act="next" ${ON.busy?'disabled':''}>Deal again</button>`}</div>
  </div></div>`;
}

function gameHTML(){
  if(isA())return arriscaHTML();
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
      builds=selItems.length?buildOptions(p,selItems,hand,v).filter(o=>postOK(v,{type:'build',card:p,items:sel.items,V:o.V,owner:o.owner})):[];
      const trailOK=postOK(v,{type:'trail',card:p,items:[]});
      canDrop=!selItems.length&&trailOK;
      const partnerBuild=()=>selItems.find(it=>it.type==='build'&&it.owner===partnerOf(v));
      if(hintNote)say=hintNote;
      else if(!selItems.length){
        say=trailOK?`Tap table cards to take or build with ${lbl(p)}, or drop it.`:`You own a build, so you can't drop. Take or build with ${lbl(p)}.`;
        if(!trailOK)warn=true;
      }else if(!canTake&&!builds.length&&!isFace(p)&&partnerBuild()){
        const b=partnerBuild();say=`Add cards that make ${b.value} to build on ${seatName(b.owner)}'s ${b.value}.`;
      }else if(!canTake&&!builds.length){
        warn=true;
        if(isFace(p))say=`${rn(p.r)}s only take other ${rn(p.r)}s.`;
        else{
          const own=S.table.filter(it=>it.type==='build'&&it.owner===v);
          const needKeep=own.some(b=>b.value===p.r)&&hand.filter(c=>c.r===p.r).length===1&&!sel.items.some(id=>own.find(b=>b.id===id&&b.value===p.r));
          say=needKeep?`Keep your ${rn(p.r)}: it's the card that takes your build.`:`Doesn't work. Takes must add up to ${p.r}; builds need a matching card in your hand.`;
        }
      }else{const fp=builds.find(o=>o.owner!=null);
        say=canTake?`Take ${selItems.length} with ${lbl(p)}${builds.length?', or build':''}.`:fp?`Build ${fp.V} for ${seatName(fp.owner)}. It stays theirs to take.`:`Build with ${lbl(p)}.`;}
    }
    const dis=myTurn?'':'disabled';
    acts=`<div class="actions">
      ${(sel.card||sel.items.length)&&myTurn?`<button class="act act-hint" data-act="clear">${ICON.quit}<span>Clear</span></button>`:''}
      <button class="act act-drop" data-act="drop" ${canDrop?'':'disabled'}><span>Drop</span></button>
      ${builds.length?builds.map(o=>`<button class="act act-build" data-act="build" data-v="${o.V}"><span>Build ${o.V}${o.multiple?' ×2':''}${o.owner!=null?' for '+esc(seatName(o.owner)):''}</span></button>`).join(''):`<button class="act act-build" disabled><span>Build</span></button>`}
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
    ${decorHTML()}
    ${seatsOrder.map(seatHTML).join('')}
    ${deckHTML()}
    ${S.phase==='play'&&!S.deck.length?`<div class="lastbadge" role="status">Last hand! Last to take gets the table</div>`:''}
    <div class="felt ${S.n===4?'four':''} ${S.phase==='play'&&!S.deck.length?'lasthand':''}" aria-label="Table">${cards}</div>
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
  const think=isA()?900+Math.min(3,S.steps||0)*380+(S.boom?1300:0):isB()&&!S.trick.length&&S.lastTrick?1700:1000;
  timer=setTimeout(()=>{
    const m=gBest(seat);
    if(m.type==='swap'||isA()){gApply(seat,m);render();tick();return}
    S.pending={seat,m};render();
    timer=setTimeout(()=>{S.pending=null;gApply(seat,m);render();tick()},isB()?(S.trick.length===S.n-1?1300:1000):m.type==='trail'?1000:1400);
  },think);
}
function humanMove(m){
  const v=viewerSeat();gApply(v,m);resetSel();render();
  if(online)pushState();else tick();
}
function localNewGame(){
  if(cfg.game==='arrisca'){aLocalNew();stamp();return}
  if(cfg.game==='bisca'){bLocalNew();stamp();return}
  const ix=cIdx(),st=ix.map(i=>cfg.seats[i]);
  newGame({n:ix.length,teams:cTeams(),sweeps:cfg.sweeps,target:cfg.target,names:st.map(s=>s.name),humans:st.map(s=>s.human)});stamp();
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
    ON.db=fb;ON.uid=fb.uid;ON.canWrite=true;ON.ready=true;flushFeedback();sessionPing();
    try{const a=fb.account();ACC.anon=a.anon;ACC.email=a.email}catch(e){}
    if(localStorage.getItem('cartas-restore')){try{localStorage.removeItem('cartas-restore')}catch(e){}await restoreAccount();render()}
    fb.isAdmin().then(v=>{ON.admin=v;if(v)softRender()});
    if(fam){fb.setFam(fam.id);
      try{const i=await fb.famInfo(fam.id);if(i){Object.assign(fam,i);saveFam();famListAdd(fam);ON.famOK=true}else famGone()}
      catch(e){if(/permission/i.test((e&&(e.code||e.message))||''))famGone();else ON.famOK=true}}
    if(ON.famOK)famStart();
    softRender();loadMine();
  }catch(e){ON.unavailable=true;softRender()}
}
// ---- Families: leaderboard, names, invites and alerts are private to your family ----
const ACC={anon:true,email:'',msg:'',busy:false,out:false};
let famList=[];try{famList=JSON.parse(localStorage.getItem('cartas-famlist')||'[]')}catch(e){}
function famListAdd(f){
  if(!f||!f.id)return;
  famList=[{id:f.id,name:f.name,code:f.code,at:Date.now()}].concat(famList.filter(x=>x.id!==f.id)).slice(0,6);
  try{localStorage.setItem('cartas-famlist',JSON.stringify(famList))}catch(e){}
  if(ON.db&&ON.db.saveFamList&&!ACC.anon)ON.db.saveFamList(famList);
}
async function acctSignIn(){
  if(ACC.busy||!ON.db)return;ACC.busy=true;ACC.msg='';softRender();
  try{
    const r=await ON.db.signIn();
    if(r==='switched'){try{localStorage.setItem('cartas-restore','1')}catch(e){}location.reload();return}
    const a=ON.db.account();ACC.anon=a.anon;ACC.email=a.email;
    if(prof)saveProf();if(ON.db.saveFamList)ON.db.saveFamList(famList);
  }catch(e){
    const c=(e&&e.code)||'';
    ACC.msg=c==='auth/popup-closed-by-user'||c==='auth/cancelled-popup-request'?'Sign in cancelled.':c==='auth/operation-not-allowed'?'Google sign in is not switched on yet in Firebase.':c==='auth/unauthorized-domain'?'This site is not allowed to sign in yet in Firebase.':c==='auth/popup-blocked'?'Your browser blocked the sign in window. Allow pop ups and try again.':'Could not sign in ('+(c||'error')+').';
  }
  ACC.busy=false;render();
}
async function acctSignOut(){try{await ON.db.signOutAcct()}catch(e){}try{localStorage.removeItem('cartas-fam')}catch(e){}location.reload()}
// After signing in on a wiped or new phone: bring the saved profile and family back.
async function restoreAccount(){
  try{
    const p=await ON.db.loadProfile();
    if(p&&p.pid){
      if(!prof)prof={name:p.name||'Player',pid:p.pid,stats:blankStats(),since:Date.now(),was:[]};
      prof.pid=p.pid;if(p.name)prof.name=p.name;prof.was=[...new Set([...(prof.was||[]),nameKey(prof.name)])];
      const a=p.stats,b=prof.stats||(prof.stats=blankStats());
      if(a){for(const g of [null,'bisca','arrisca']){const x=g?a[g]:a,y=g?(b[g]||(b[g]=blankStats())):b;if(!x)continue;
        for(const k of ['solo','team','pass','online']){if(x[k]){y[k].p=Math.max(y[k].p,x[k].p);y[k].w=Math.max(y[k].w,x[k].w)}}}
        b.best=Math.max(b.best||0,a.best||0);b.streak=a.streak||0;b.skins=Object.assign({},a.skins||{},b.skins||{})}
      try{localStorage.setItem('casino-profile',JSON.stringify(prof))}catch(e){}
    }
    const list=await ON.db.loadFamList();
    famList=[...list,...famList.filter(x=>!list.some(y=>y.id===x.id))].slice(0,6);
    try{localStorage.setItem('cartas-famlist',JSON.stringify(famList))}catch(e){}
    if(!fam)for(const f of famList){try{const i=await ON.db.famInfo(f.id);if(i){fam=i;saveFam();break}}catch(e){}}
  }catch(e){}
}
let fam=null;try{fam=JSON.parse(localStorage.getItem('cartas-fam')||'null')}catch(e){}
function saveFam(){try{if(fam)localStorage.setItem('cartas-fam',JSON.stringify(fam));else localStorage.removeItem('cartas-fam')}catch(e){}}
function famGone(){fam=null;saveFam();ON.famOK=false;if(ON.db)ON.db.setFam(null)}
const FAM={msg:'',busy:false,old:null,ask:null,leave:false};
function famStart(){
  if(prof&&ON.db.tagPush)ON.db.tagPush(prof.pid);if(prof)ON.db.famTag(prof.pid);
  watchInvites();shareSkin();flushResults();sessionPing();
  if(cfg.alerts)pushSubscribe(false).catch(()=>{});
  if(prof)saveProf();
  loadNames();loadBoard(true);loadInvites();
}
// Fresh family state: forget the old family's names and board.
function famReset(){nameOverrides={};try{localStorage.removeItem('cartas-names')}catch(e){}board=null;boardAt=0;people=null;statsData=null;invWatch=null;ON.invites=[]}
async function famCreate(){
  const n=((document.getElementById('fam-name')||{}).value||'').trim().slice(0,24);
  if(!n){FAM.msg='Give your family a name first.';render();return}
  FAM.busy=true;FAM.msg='';render();
  try{
    const f=await ON.db.famCreate(n,prof&&prof.pid);famReset();fam=f;saveFam();famListAdd(f);ON.db.setFam(f.id);ON.famOK=true;famStart();
    // first family on the old shared board: offer to bring the old games across
    const o=await ON.db.oldData();const games=Object.keys(o.results).length;
    if(games&&prof&&o.names[prof.pid])FAM.old={o,games};
  }catch(e){FAM.msg='Could not start the family ('+((e&&(e.code||e.message))||'error')+').'}
  FAM.busy=false;render();
}
async function famJoinCode(code){
  code=(code||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
  if(code.length!==6){FAM.msg='Family codes have 6 letters and numbers.';render();return false}
  FAM.busy=true;FAM.msg='';render();
  try{
    const f=await ON.db.famJoin(code,prof&&prof.pid);
    if(!f){FAM.msg='No family with that code. Check it and try again.';FAM.busy=false;render();return false}
    famReset();fam=f;saveFam();famListAdd(f);ON.db.setFam(f.id);ON.famOK=true;famStart();
    // same name already in this family under another id: ask before splitting their history
    const m=await ON.db.listNames().catch(()=>({}));nameOverrides=m||{};people=null;
    if(prof){const hit=Object.entries(nameOverrides).find(([id,v])=>id!==prof.pid&&v&&(nameKey(v.name)===nameKey(prof.name)||(v.was||[]).includes(nameKey(prof.name))));
      if(hit)FAM.ask={pid:hit[0],name:hit[1].name}}
  }catch(e){FAM.msg='Could not join ('+((e&&(e.code||e.message))||'error')+').'}
  FAM.busy=false;render();return true;
}
async function famLeave(){
  try{await ON.db.famLeave()}catch(e){}
  famGone();famReset();FAM.leave=false;render();
}
function famShare(){
  const url=location.origin+location.pathname+'?fam='+fam.code;
  const text=`Join our family on Cartas! Code: ${fam.code}`;
  if(navigator.share)navigator.share({title:'Cartas',text,url}).catch(()=>{});
  else{try{navigator.clipboard.writeText(text+' '+url)}catch(e){}FAM.msg='Copied. Paste it to your family.';render()}
}
// Card shown wherever a family is needed but you're not in one yet.
function famCardHTML(){
  if(!ON.ready)return `<section class="tcard"><p class="note">${ON.unavailable?'The leaderboard needs the internet. Games you finish now still count: they get added once you are back online.':'Connecting...'}</p>${ON.unavailable?'<div class="actions left"><button class="btn" data-act="mode" data-v="local">Play offline</button></div>':''}</section>`;
  return `<section class="tcard famcard"><div class="tchead"><span class="kicker">Your family</span></div>
    <p class="note">The leaderboard, invites and turn alerts are just for your family. Join with the code someone sent you, or start your own.</p>
    <div class="joinrow"><input class="txt" id="fam-code" placeholder="Family code" maxlength="6" autocapitalize="characters" autocomplete="off" aria-label="Family code"><button class="btn primary" data-act="famjoin" ${FAM.busy?'disabled':''}>Join</button></div>
    <div class="joinrow"><input class="txt" id="fam-name" placeholder="Family name, like The Williamses" maxlength="24" aria-label="Family name"><button class="btn" data-act="famnew" ${FAM.busy?'disabled':''}>Start</button></div>
    ${FAM.msg?`<p class="note warn">${esc(FAM.msg)}</p>`:''}</section>`;
}
// After joining or starting: bring old games across, or "is that you?"
function famPromptHTML(){
  if(FAM.old)return `<section class="tcard famcard"><span class="kicker">Old games found</span><p>${FAM.old.games} ${FAM.old.games===1?'game':'games'} from before families. Bring them into ${esc(fam.name)} so the leaderboard keeps everyone's wins?</p>
    <div class="row" style="justify-content:flex-start"><button class="btn primary" data-act="famold" data-v="1" ${FAM.busy?'disabled':''}>Bring them over</button><button class="btn" data-act="famold" data-v="0">No thanks</button></div></section>`;
  if(FAM.ask)return `<section class="tcard famcard"><span class="kicker">There's already a ${esc(FAM.ask.name)} in ${esc(fam.name)}</span><p>Is that you? Then your wins from other phones come with you.</p>
    <div class="row" style="justify-content:flex-start"><button class="btn primary" data-act="famme" data-v="1">Yes, that's me</button><button class="btn" data-act="famme" data-v="0">No, I'm someone else</button></div></section>`;
  return '';
}
function famPrevHTML(){
  const l=famList.filter(x=>!fam||x.id!==fam.id);if(!l.length)return '';
  return `<div class="mlist plain"><div class="seatrow"><span class="pos"><b>Your families</b>Tap to rejoin</span></div>${l.map(x=>`<div class="seatrow"><span class="pos"><b>${esc(x.name)}</b><small class="famcode">${esc(x.code)}</small></span><button class="btn" data-act="famrejoin" data-code="${esc(x.code)}" ${FAM.busy?'disabled':''}>Rejoin</button></div>`).join('')}</div>`;
}
function famPanelHTML(){
  if(!fam||!ON.famOK)return famPrevHTML()+famCardHTML();
  return `<div class="mlist plain"><div class="seatrow"><span class="pos"><b>${esc(fam.name)}</b>${fam.n||1} ${fam.n===1?'phone':'phones'}${famOwner()?' · you started it':''}</span></div>
    <div class="seatrow"><span class="pos"><b>Code <span class="famcode">${esc(fam.code)}</span></b></span><button class="btn" data-act="famshare">Share</button></div></div>
    ${FAM.msg?`<p class="note">${esc(FAM.msg)}</p>`:''}
    <div class="seatrow"><span class="pos"><b>Leave family</b>You lose the family board</span><button class="btn ${FAM.leave?'danger':''}" data-act="famleave">${FAM.leave?'Tap again':'Leave'}</button></div>
    <p class="note ver">Phone ID <span class="famcode">${esc(ON.uid||'')}</span>${ON.admin?' · feedback inbox on':''}</p>${famPrevHTML()}`;
}
function rememberCode(c){try{const a=JSON.parse(localStorage.getItem('cartas-oncodes')||'[]').filter(x=>x!==c);a.unshift(c);localStorage.setItem('cartas-oncodes',JSON.stringify(a.slice(0,8)))}catch(e){}}
async function loadMine(){
  if(!ON.ready)return;
  ON.mineErr='';
  let list=[];
  try{list=await ON.db.myGames()}catch(e){ON.mineErr=String(e&&e.message||e).slice(0,80)}
  // Backup: codes this phone made or joined, in case the server's list missed one.
  try{
    const have=new Set(list.map(d=>d.code)),codes=JSON.parse(localStorage.getItem('cartas-oncodes')||'[]').filter(c=>!have.has(c));
    const extra=await Promise.all(codes.map(c=>ON.db.doc('games/'+c).get().then(x=>x.exists?x.data():null).catch(()=>null)));
    extra.forEach(d=>{if(d&&(d.status==='waiting'||d.status==='playing')&&(d.members||[]).includes(ON.uid))list.push(d)});
    
  }catch(e){}
  if(ON.keep&&ON.keep.status==='waiting'&&!list.some(d=>d.code===ON.keep.code))list.push(ON.keep);
  ON.mine=list;if(screen==='setup'){softRender();autoResume()}
  loadInvites();
}
const CODE_CH='ABCDEFGHJKLMNPQRSTUVWXYZ';
function mkCode(){let s='';for(let i=0;i<4;i++)s+=CODE_CH[Math.floor(Math.random()*CODE_CH.length)];return s}
function needNick(){const n=(prof&&prof.name||'').trim();if(!n){ON.msg='Type your name first.';render();return null}return n}
function startIfFull(d){
  if(d.state||!d.seats.every(x=>x.bot||x.uid))return;
  if(d.game==='arrisca'){
    const a=d.settings.arrisca||{};
    aNew({n:d.n,names:d.seats.map((x,i)=>x.name||'Player '+(i+1)),humans:d.seats.map(x=>!x.bot),target:a.target||200});stamp(d.settings.hints??-1,d.settings.bots??1);
    d.state=clean(S);d.status='playing';S=null;return;
  }
  if(d.game==='bisca'){
    const b=d.settings.bisca||{};
    bNew({n:d.n,teams:d.n===4,names:d.seats.map((x,i)=>x.name||'Player '+(i+1)),humans:d.seats.map(x=>!x.bot),hs:d.n===2?b.hs:3,swap2:b.swap2,follow:b.follow,matchTo:b.matchTo});stamp(d.settings.hints??-1,d.settings.bots??1);
    d.state=clean(S);d.status='playing';S=null;return;
  }
  newGame({n:d.n,teams:d.n===4,sweeps:d.settings.sweeps,target:d.settings.target,names:d.seats.map((x,i)=>x.name||'Player '+(i+1)),humans:d.seats.map(x=>!x.bot)});stamp(d.settings.hints??-1,d.settings.bots??1);
  d.state=clean(S);d.status='playing';S=null;
}
async function createOnline(){
  const nick=needNick();if(!nick)return;
  ON.msg='';
  try{
    let code,ref;
    for(let t=0;t<6;t++){code=mkCode();ref=ON.db.doc('games/'+code);const s=await ref.get();if(!s.exists)break}
    const n=cfg.on.n;
    const rs=i=>{const r=cfg.on.res[i];return r&&ON.famOK?{res:r.pid,rname:r.name}:{}};
    const seats=n===2?[{uid:ON.uid,name:nick,pid:prof.pid,bot:false,av:+APPV||0},{uid:null,name:'',bot:false,...rs(1)}]
      :[0,1,2,3].map(i=>i===0?{uid:ON.uid,name:nick,pid:prof.pid,bot:false,av:+APPV||0}:cfg.on.person[i]?{uid:null,name:'',bot:false,...rs(i)}:{uid:null,name:BOTS[i-1],bot:true});
    const d={code,n,game:cfg.game,seats,members:[ON.uid],state:null,rev:0,status:'waiting',updatedAt:Date.now(),settings:{sweeps:cfg.sweeps,target:cfg.target,bisca:bOpts(),arrisca:aOpts(),hints:hintCap(),bots:botLvl()}};
    startIfFull(d);
    await ref.set(clean(d));ON.db.track(code);ON.mine=[clean(d)].concat((ON.mine||[]).filter(x=>x.code!==code));rememberCode(code);
    loadNames();
    seats.forEach(x=>{if(x.res)invite(x.res,{code,game:d.game})});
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
    const forMe=x=>x.res&&(x.res===prof.pid||(x.rname&&nameKey(x.rname)===nameKey(prof.name)));
    const mineSeat=d.seats.findIndex(x=>!x.bot&&!x.uid&&forMe(x));
    if(mineSeat>=0&&seatChoice==null)seatChoice=mineSeat;
    const open=d.seats.map((x,i)=>!x.bot&&!x.uid&&(!x.res||forMe(x))?i:-1).filter(i=>i>=0);
    if(!open.length){ON.msg=d.seats.some(x=>!x.bot&&!x.uid&&x.res)?'The open seats are saved for other people.':'That game is full.';ON.pick=null;render();return}
    if(seatChoice==null&&open.length>1&&d.n===4&&d.game!=='arrisca'){ON.pick={code,d,open};ON.msg='';render();return}
    const seat=seatChoice!=null?seatChoice:open[0];
    let fail='';
    const res=await ref.transact(cur=>{
      fail='';const d=normalize(cur);
      if(d.members.includes(ON.uid))return d;
      if(d.seats[seat].uid||d.seats[seat].bot||(d.seats[seat].res&&d.seats[seat].res!==prof.pid&&nameKey(d.seats[seat].rname||'')!==nameKey(prof.name))){fail='taken';return undefined}
      d.seats[seat]={uid:ON.uid,name:nick,pid:prof.pid,bot:false,av:+APPV||0};d.members=[...d.members,ON.uid];
      startIfFull(d);d.rev=(d.rev||0)+1;d.updatedAt=Date.now();return d;
    });
    if(!res.committed){ON.msg=fail==='taken'?'Someone just took that seat. Try again.':'Couldn\'t join. Try again.';ON.pick=null;render();return}
    ON.db.track(code);rememberCode(code);if(ON.famOK&&ON.db.dropInvite)ON.db.dropInvite(prof.pid,code);
    ON.pick=null;S=null;attach(ref);
    if(res.data&&res.data.state)setTimeout(notifyTurn,4000);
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
  },r=>{if(r&&typeof r.seat==='number'&&r.seat!==ON.seat&&EMO.includes(r.e))fxReact(r.seat,r.e)});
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
    else notifyTurn();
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
    if(m.type==='swap'||isA()){gApply(seat,m);render();pushState();return}
    S.pending={seat,m};render();
    ON.botTimer=setTimeout(()=>{
      if(!ON.data||ON.data.rev!==rev||!S){return}
      S.pending=null;gApply(seat,m);render();pushState();
    },isB()?1100:1300);
  },isA()?900+Math.min(3,S.steps||0)*380+(S.boom?1300:0):isB()&&S&&!S.trick.length&&S.lastTrick?1600:1000);
}
function leaveOnline(){
  const g=ON.data;if(g&&g.code&&g.status==='waiting'){ON.keep=g;ON.mine=[g].concat((ON.mine||[]).filter(x=>x.code!==g.code))}
  detach();screen='setup';S=null;render();loadMine()}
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
  if(t.id==='fbtext')fbNote=t.value;
});
app.addEventListener('keydown',e=>{
  if(e.key!=='Enter')return;
  if(e.target.id==='join-code')joinOnline(e.target.value);
  if(e.target.id==='welcome-name'){welcomeName(e.target.value);render()}
  if(e.target.id==='rename'&&setName(e.target.value)){renaming=false;render()}
});
const inviteURL=code=>location.origin+location.pathname+'?join='+encodeURIComponent(code||'');
app.addEventListener('click',e=>{
  const pr=e.target.closest('.seatrow>span.pos');
  if(pr){const b=pr.parentElement.querySelector(':scope>button[data-act]');if(b&&!b.disabled){b.click();return}}
  const t=e.target.closest('[data-act],[data-hand],[data-item]');
  if(!t)return;
  if(t.dataset.hand){const id=t.dataset.hand;
    if(isB()&&sel.card===id){const v=viewerSeat(),c=S.hands[v].find(x=>x.id===id);if(c&&bPlayable(v).some(x=>x.id===id)){humanMove({type:'play',card:c});return}}
    sel.card=sel.card===id&&!isB()?null:id;hintNote='';render();return}
  if(t.dataset.item){const id=t.dataset.item;sel.items=sel.items.includes(id)?sel.items.filter(x=>x!==id):[...sel.items,id];hintNote='';render();return}
  const a=t.dataset.act;
  if(a==='closeRules'&&e.target.closest('[data-stop]')&&!e.target.closest('button'))return;
  if(a!=='quit')quitArm=false;
  if(a!=='emotog'&&a!=='emo')emoOpen=false;
  const v=screen==='game'&&S?viewerSeat():-1;
  switch(a){
    case 'mode':cfg.mode=t.dataset.v;homeTab=null;ON.msg='';saveCfg();break;
    case 'board':homeTab='board';loadBoard(true);break;
    case 'bfilter':boardFilter=t.dataset.v;break;
    case 'teams':cfg.teams=t.dataset.v==='1';saveCfg();break;
    case 'seat3':{const st=cfg.seats[+t.dataset.i],v=t.dataset.v;if(v==='off'){if(cIdx().length>2||st.off)st.off=true}else{st.off=false;st.human=v==='person'}saveCfg();break}
    case 'human':cfg.seats[+t.dataset.i].human=t.dataset.v==='1';saveCfg();break;
    case 'onn':cfg.on.n=+t.dataset.v;saveCfg();break;
    case 'onperson':cfg.on.person[+t.dataset.i]=t.dataset.v==='1';saveCfg();break;
    case 'unseat':unseat(+t.dataset.i);return;
    case 'oseat':ON.seatPick=+t.dataset.i;sheet='oseat';break;
    case 'oset':{const i=ON.seatPick,v=t.dataset.v;
      if(v==='bot'){cfg.on.person[i]=false;delete cfg.on.res[i]}
      else if(v==='any'){cfg.on.person[i]=true;delete cfg.on.res[i]}
      else{cfg.on.person[i]=true;Object.keys(cfg.on.res).forEach(k=>{if(cfg.on.res[k]&&cfg.on.res[k].pid===v)delete cfg.on.res[k]});cfg.on.res[i]={pid:v,name:t.dataset.name}}
      saveCfg();sheet=null;break}
    case 'target':cfg.target=+t.dataset.v;saveCfg();break;
    case 'sweeps':cfg.sweeps=t.dataset.v==='1';saveCfg();break;
    case 'rules':showRules=true;break;
    case 'table':sheet='table';break;
    case 'settings':sheet='settings';FAM.leave=false;ACC.out=false;break;
    case 'checkupd':checkUpd();return;
    case 'acct':if(ACC.anon){acctSignIn();return}if(!ACC.out){ACC.out=true;break}acctSignOut();return;
    case 'famrejoin':famJoinCode(t.dataset.code);return;
    case 'famsheet':sheet='family';FAM.leave=false;break;
    case 'fxsheet':sheet='fx';break;
    case 'famjoin':famJoinCode((document.getElementById('fam-code')||{}).value);return;
    case 'famnew':famCreate();return;
    case 'famshare':famShare();return;
    case 'famleave':if(!FAM.leave){FAM.leave=true;break}famLeave();return;
    case 'famold':{const o=FAM.old;if(t.dataset.v==='1'&&o){FAM.busy=true;render();ON.db.bringOld(o.o).then(()=>{FAM.old=null;FAM.busy=false;loadNames();loadBoard(true);render()},e=>{FAM.busy=false;FAM.msg='Could not bring them over ('+((e&&(e.code||e.message))||'error')+').';render()});return}FAM.old=null;break}
    case 'famme':{const a=FAM.ask;FAM.ask=null;if(t.dataset.v==='1'&&a&&prof){prof.was=[...new Set([...(prof.was||[]),nameKey(prof.name)])].slice(-10);prof.pid=a.pid;saveProf();ON.db.famTag(a.pid);people=null;boardAt=0;loadBoard(true)}break}
    case 'face':faceDraft=Object.assign({},prof.face||genFace(prof.name));faceTab='h';sheet='face';break;
    case 'ftab':faceTab=t.dataset.v;break;
    case 'fpick':faceDraft[faceTab]=+t.dataset.v;break;
    case 'fshuffle':{const r=n=>Math.floor(Math.random()*n);faceDraft={s:faceDraft.s||0,k:r(6),h:r(15),c:r(FHAIRC.length),e:r(8),m:r(7),b:r(3)?0:r(6),g:r(3)?0:r(9),t:r(2)?0:r(18),x:r(5),bg:r(FBG.length)};break}
    case 'fsave':prof.face=faceOK(faceDraft);saveProf();sheet='settings';break;
    case 'closeSheet':if(e.target.closest('[data-stop]')&&!e.target.closest('button'))return;sheet=null;renaming=false;break;
    case 'game':cfg.game=t.dataset.v;saveCfg();break;
    case 'bn':cfg.bisca=Object.assign(bOpts(),{n:+t.dataset.v});saveCfg();break;
    case 'bhs':cfg.bisca=Object.assign(bOpts(),{hs:+t.dataset.v});saveCfg();break;
    case 'bswap2':cfg.bisca=Object.assign(bOpts(),{swap2:t.dataset.v==='1'});saveCfg();break;
    case 'bfollow':cfg.bisca=Object.assign(bOpts(),{follow:t.dataset.v==='1'});saveCfg();break;
    case 'bmatch':cfg.bisca=Object.assign(bOpts(),{matchTo:+t.dataset.v});saveCfg();break;
    case 'agoal':cfg.arrisca=Object.assign(aOpts(),{target:+t.dataset.v});saveCfg();break;
    case 'atarget':if(!isA()||S.need!=='target'||!S.choice.opts.includes(+t.dataset.v))return;humanMove({type:'target',to:+t.dataset.v});return;
    case 'aflip':if(!isA()||S.need!=='go')return;humanMove({type:'hit'});return;
    case 'astay':if(!isA()||S.need!=='go')return;humanMove({type:'stay'});return;
    case 'bplay':{const c=S.hands[v].find(x=>x.id===sel.card);if(c)humanMove({type:'play',card:c});return}
    case 'bswap':humanMove({type:'swap'});return;
    case 'iam':{const v=t.dataset.v;if(v.startsWith('n:')){if(!setName(v.slice(2)))return}else{const o=familyPeople().find(x=>x.pid===v);if(!o||!setName(o.name,o.pid))return}welcomeAsk=null;}if(pendingJoin&&ON.ready){const q=pendingJoin;pendingJoin=null;render();joinOnline(q);return}break;
    case 'iamnew':{const n=welcomeAsk&&welcomeAsk.name;welcomeAsk=null;if(!setName(n))return;if(pendingJoin&&ON.ready){const q=pendingJoin;pendingJoin=null;render();joinOnline(q);return}break}
    case 'welcome':if(welcomeAsk)return;if(!welcomeName((document.getElementById('welcome-name')||{}).value))return;if(welcomeAsk)break;if(pendingJoin&&ON.ready){const q=pendingJoin;pendingJoin=null;render();joinOnline(q);return}break;
    case 'rename':renaming=!renaming;break;
    case 'news':sheet='news';newsAll=true;showRules=false;break;
    case 'newsAll':sheet='news';newsAll=true;break;
    case 'newsDone':if(e.target.closest('[data-stop]')&&!e.target.closest('button'))return;sheet=null;newsAll=false;newsSeen=Math.max(newsSeen,+APPV||0);try{localStorage.setItem('cartas-seen',newsSeen)}catch(e){}break;
    case 'emotog':emoOpen=!emoOpen;break;
    case 'emo':emoOpen=false;throwEmo(t.dataset.v);break;
    case 'buzz':if(!canBuzz())break;cfg.buzz=t.dataset.v==='1';saveCfg();if(cfg.buzz)buzz(60);break;
    case 'party':cfg.party=t.dataset.v==='1';saveCfg();break;
    case 'feedback':sheet='feedback';showRules=false;fbSent=false;fbList=null;if(ON.db)ON.db.isAdmin().then(v=>{if(v!==!!ON.admin){ON.admin=v;fbList=null;if(sheet==='feedback')render()}});flushFeedback().then(()=>{if(isOwner()){fbList=null;if(sheet==='feedback')render()}});break;
    case 'fbsend':{const el=document.getElementById('fbtext');if(!sendFeedback(el&&el.value))return;fbNote='';fbSent=true;break}
    case 'fbagain':fbSent=false;break;
    case 'saveName':if(setName((document.getElementById('rename')||{}).value))renaming=false;break;
    case 'install':if(installEvt){installEvt.prompt();installEvt.userChoice.finally(()=>{installEvt=null;render()})}return;
    case 'share':{const code=ON.data&&ON.data.code;navigator.share({title:'Cartas',text:`Come play ${GNAME[ON.data&&ON.data.game]||'Casino'} with me. Game code ${code}`,url:inviteURL(code)}).catch(()=>{});return}
    case 'skins':showSkins=true;break;
    case 'closeSkins':if(e.target.closest('[data-stop]')&&!e.target.closest('button'))return;showSkins=false;break;
    case 'skin':skin=t.dataset.v;try{localStorage.setItem('casino-skin',skin)}catch(err){}applySkin();shareSkin();break;
    case 'closeRules':showRules=false;break;
    case 'tipsReset':tipsSeen=[];saveTips();showRules=false;break;
    case 'start':localNewGame();online=false;screen='game';resetSel();render();tick();return;
    case 'create':createOnline();return;
    case 'join':joinOnline((document.getElementById('join-code')||{}).value);return;
    case 'pickseat':joinOnline(ON.pick.code,+t.dataset.i);return;
    case 'cancelpick':ON.pick=null;break;
    case 'resume':attach(ON.db.doc('games/'+t.dataset.code));return;
    case 'invite':invite(t.dataset.pid);return;
    case 'uninvite':uninvite(t.dataset.pid);return;
    case 'cancelGame':cancelGame();return;
    case 'noInstall':try{localStorage.setItem('cartas-noinstall',Date.now())}catch(e){}break;
    case 'takeInvite':ON.invites=ON.invites.filter(v=>v.code!==t.dataset.code);joinOnline(t.dataset.code);return;
    case 'noInvite':ON.db.dropInvite(prof.pid,t.dataset.code);ON.invites=ON.invites.filter(v=>v.code!==t.dataset.code);break;
    case 'copy':{const code=inviteURL(ON.data&&ON.data.code);
      const done=()=>{ON.copied=true;render()};
      const fallback=()=>{const el=document.getElementById('game-code');if(el){const r=document.createRange();r.selectNodeContents(el);const s=getSelection();s.removeAllRanges();s.addRange(r)}};
      try{navigator.clipboard.writeText(code).then(done,fallback)}catch(err){fallback()}
      return}
    case 'leave':leaveOnline();return;
    case 'retryMine':loadMine();return;
    case 'reveal':S.revealed=S.turn;resetSel();break;
    case 'take':{const p=S.hands[v].find(c=>c.id===sel.card);humanMove({type:'capture',card:p,items:[...sel.items]});return}
    case 'build':{const p=S.hands[v].find(c=>c.id===sel.card);const V=+t.dataset.v;const o=buildOptions(p,sel.items.map(id=>S.table.find(x=>x.id===id)),S.hands[v],v).find(x=>x.V===V);const bm={type:'build',card:p,items:[...sel.items],V,multiple:o.multiple};if(o.owner!=null)bm.owner=o.owner;humanMove(bm);return}
    case 'drop':{const p=S.hands[v].find(c=>c.id===sel.card);humanMove({type:'trail',card:p,items:[]});return}
    case 'hints':cfg.hints=+t.dataset.v;saveCfg();break;
    case 'stats':sheet='stats';statsData=null;if(!ON.famOK)statsAll=true;break;
    case 'usage':sheet=null;screen='usage';statsData=null;if(!ON.famOK)statsAll=true;window.scrollTo(0,0);break;
    case 'gamesAll':gamesAll=!gamesAll;break;
    case 'fxPick':{const k=t.dataset.k,v=t.dataset.v;cfg[k==='win'?'fxWin':'fxLose']=v;saveCfg();render();
      if(v!=='mix'){const c=fxSample();try{(k==='win'?(v==='bounce'?fxWin():fxWinStyle(v,c)):fxLose(v,c))}catch(e){}}return}
    case 'bview':boardView=t.dataset.v;break;
    case 'statsReload':statsData=null;break;
    case 'usageMe':usageHideMe=!usageHideMe;try{localStorage.setItem('cartas-usage-me',usageHideMe?'1':'0')}catch(e){}break;
    case 'statsScope':statsAll=t.dataset.v==='1';statsData=null;break;
    case 'alerts':alertsSet(t.dataset.v==='1');return;
    case 'bots':cfg.bots=+t.dataset.v;saveCfg();break;
    case 'hint':if(!S||S.hintCap===0||hintsLeft(v)<=0)return;
      if(S.hintCap>0){S.hintsUsed=S.hintsUsed||Array(S.n).fill(0);S.hintsUsed[v]++}
      if(isA()){sel={card:null,items:[]};hintNote=aHintText(v);break}
      if(isB()){const m=bBot(v,2);if(m.type==='swap'){sel={card:null,items:[]};hintNote=`Hint: swap your 2 for the ${lbl(S.trump)}.`}else{sel={card:m.card.id,items:[]};hintNote=`Hint: play the ${lbl(m.card)}.`}break}
    {const m=casinoBot(v,2);sel={card:m.card.id,items:[...m.items]};
      hintNote=m.type==='capture'?`Hint: take with ${lbl(m.card)}.`:m.type==='build'?`Hint: build ${m.V} with ${lbl(m.card)}.`:`Hint: drop ${lbl(m.card)}.`;break}
    case 'clear':resetSel();break;
    case 'next':if(S.phase!=='dealEnd')return;gNext();resetSel();render();if(online)pushState();else tick();return;
    case 'rematch':
      if(online){const hc=S.hintCap??-1;if(isA())aNew({n:S.n,names:S.names,humans:S.humans,target:S.target});else if(isB())bNew({n:S.n,teams:S.teams,names:S.names,humans:S.humans,hs:S.hs,swap2:S.swap2,follow:S.follow,matchTo:S.matchTo});else newGame({n:S.n,teams:S.teams,sweeps:S.sweepsOn,target:S.target,names:S.names,humans:S.humans});stamp(hc);resetSel();render();pushState()}
      else{localNewGame();resetSel();render();tick()}
      return;
    case 'setup':screen='setup';S=null;clearTimeout(timer);break;
    case 'playLocal':playLocal(t.dataset.id);return;
    case 'binLocal':{const id=t.dataset.id;if(binArm===id){binArm=null;dropLocal(id)}else{binArm=id;setTimeout(()=>{if(binArm===id){binArm=null;if(screen==='setup')softRender()}},2500)}break}
    case 'quit':
      if(online){leaveOnline();return}
      saveLocal();screen='setup';S=null;clearTimeout(timer);break;
  }
  render();
});

function start(){
  if(prof){cfg.nick=prof.name;cfg.seats[0].name=prof.name}
  const q=new URLSearchParams(location.search).get('join');
  const fq=new URLSearchParams(location.search).get('fam');
  render();
  initOnline().then(async()=>{
    if(fq){history.replaceState(null,'',location.pathname);
      if(ON.ready&&(!fam||fam.code!==fq.toUpperCase())){homeTab='board';await famJoinCode(fq)}}
    if(!q)return;
    history.replaceState(null,'',location.pathname);
    cfg.mode='online';saveCfg();
    const go=()=>{if(ON.ready)joinOnline(q);else render()};
    if(prof)go();else pendingJoin=q;
  });
}
let pendingJoin=null;
/* Back gesture or button: step back one screen. Only leaves the app from the home screen. */
function goBack(){
  if(!prof)return false;
  if(showSkins){showSkins=false;render();return true}
  if(showRules){showRules=false;render();return true}
  if(sheet){sheet=(sheet==='family'||sheet==='fx'||sheet==='face')?'settings':null;renaming=false;render();return true}
  if(screen==='game'||(screen==='setup'&&online)){
    if(online){leaveOnline();return true}
    saveLocal();screen='setup';S=null;clearTimeout(timer);render();return true}
  if(screen==='usage'){screen='setup';render();return true}
  if(screen==='setup'&&homeTab==='board'){homeTab=null;render();return true}
  return false;
}
try{history.pushState({cartas:1},'',location.href)}catch(e){}
window.addEventListener('popstate',()=>{
  let ok=false;try{ok=goBack()}catch(e){}
  if(ok){try{history.pushState({cartas:1},'',location.href)}catch(e){}}
  else history.back();
});
start();
