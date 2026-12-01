// Moments: small awards for things that happen during a game. The engines call momAdd(seat, key) for people (never bots).
// They live on S.moms so online games share them, and they are copied into the result record when the game ends.
// t is the tier: 1 bronze, 2 silver, 3 gold, 4 ruby. s is the short glyph on the medal.
const MOMS={
  sweep:   {g:'casino',  t:2,s:'5+', n:'Clean sweep',        h:'Clear the table while taking 5 or more cards'},
  stolen:  {g:'casino',  t:1,s:'×',  n:'Build snatcher',     h:'Take a build that belongs to the other side'},
  double:  {g:'casino',  t:1,s:'2×', n:'Double trouble',     h:'Take a multiple build'},
  menina:  {g:'casino',  t:2,s:'10♦',n:'Menina at the death',h:'Pick up the 10 of diamonds with the last cards on the table'},
  aces:    {g:'casino',  t:1,s:'A',  n:'Four aces',          h:'End a deal holding all four aces'},
  spades:  {g:'casino',  t:2,s:'♠',  n:'Spade storm',        h:'End a deal with 11 or more spades'},
  perfect: {g:'casino',  t:4,s:'11', n:'Perfect deal',       h:'Win all 11 points in a deal and clear the table twice'},
  shutout: {g:'casino',  t:2,s:'0',  n:'Whitewash',          h:'Win while everyone else is on a handful of points'},
  photo:   {g:'casino',  t:2,s:'1',  n:'Photo finish',       h:'Win a Casino game by 2 points or less'},
  tiny:    {g:'bisca',   t:2,s:'A7', n:'Ace takes the seven',h:'Beat the 7 of trumps with the ace of trumps'},
  rout:    {g:'bisca',   t:2,s:'100',n:'Rout',               h:'Win a hand with 100 points or more'},
  limpa:   {g:'bisca',   t:3,s:'4',  n:'Bisca limpa',        h:'Win every trick in a hand'},
  lucky7:  {g:'arrisca', t:2,s:'7',  n:'Lucky seven',        h:'Flip seven different numbers'},
  saved:   {g:'arrisca', t:1,s:'+',  n:'Saved by the card',  h:'Let a Second Chance rescue you from a bust'},
  nerves:  {g:'arrisca', t:2,s:'50', n:'Nerves of steel',    h:'Stay on 50 or more'},
  flames:  {g:'arrisca', t:1,s:'!',  n:'Crash and burn',     h:'Bust while holding 35 or more'},
  comeback:{g:'any',     t:3,s:'↑',  n:'Comeback',           h:'Win after trailing by nearly half the target'}
};
const MOM_TIER={
  1:{a:'#e0a060',b:'#8a5526',ring:'#f3c590',ink:'#3b2310'},
  2:{a:'#f1f3f7',b:'#8d97aa',ring:'#ffffff',ink:'#2a3140'},
  3:{a:'#ffe48f',b:'#c58a1c',ring:'#fff3c4',ink:'#4a3000'},
  4:{a:'#ff8596',b:'#a8102c',ring:'#ffc2cb',ink:'#ffffff'}
};
// A round medal with a ribbon. Locked ones are drawn flat and grey.
function medalSVG(k,size=44,locked=false){
  const m=MOMS[k];if(!m)return '';
  const T=MOM_TIER[m.t],id='mg'+k+(locked?'l':'');
  const fs=m.s.length>2?10:m.s.length>1?14:19;
  if(locked)return `<svg class="medal locked" width="${size}" height="${size}" viewBox="0 0 48 48" aria-hidden="true"><path d="M15 30 L10 46 L18 42 L22 47 L25 32Z M33 30 L38 46 L30 42 L26 47 L23 32Z" fill="currentColor" opacity=".25"/><circle cx="24" cy="21" r="16" fill="currentColor" opacity=".16"/><circle cx="24" cy="21" r="12" fill="none" stroke="currentColor" opacity=".3" stroke-width="2" stroke-dasharray="3 3"/><text x="24" y="${21+fs*.36}" text-anchor="middle" font-family="Barlow,system-ui,sans-serif" font-weight="800" font-size="${fs}" fill="currentColor" opacity=".4">${m.s}</text></svg>`;
  return `<svg class="medal" width="${size}" height="${size}" viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${T.a}"/><stop offset="1" stop-color="${T.b}"/></linearGradient></defs>
    <path d="M15 30 L10 46 L18 42 L22 47 L25 32Z" fill="#b3263b"/><path d="M33 30 L38 46 L30 42 L26 47 L23 32Z" fill="#8f1a2d"/>
    <circle cx="24" cy="21" r="17" fill="${T.b}"/><circle cx="24" cy="21" r="15" fill="url(#${id})"/><circle cx="24" cy="21" r="11.5" fill="none" stroke="${T.ring}" stroke-width="1.4" opacity=".8"/>
    <path d="M12 14 Q24 4 36 14" fill="none" stroke="#fff" stroke-width="2" opacity=".35" stroke-linecap="round"/>
    <text x="24" y="${21+fs*.36}" text-anchor="middle" font-family="Barlow,system-ui,sans-serif" font-weight="800" font-size="${fs}" fill="${T.ink}">${m.s}</text></svg>`;
}
// A trophy cup for seasons and the Christmas Cup.
function cupSVG(size=44){
  return `<svg class="cup" width="${size}" height="${size}" viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id="cupg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe48f"/><stop offset="1" stop-color="#c58a1c"/></linearGradient></defs>
    <path d="M12 8 H36 V20 C36 28 31 32 24 32 C17 32 12 28 12 20 Z" fill="url(#cupg)"/><path d="M12 11 H6 C6 20 9 23 14 24 M36 11 H42 C42 20 39 23 34 24" fill="none" stroke="#c58a1c" stroke-width="3" stroke-linecap="round"/>
    <rect x="21" y="32" width="6" height="7" fill="#c58a1c"/><rect x="14" y="39" width="20" height="5" rx="2" fill="url(#cupg)"/><path d="M16 11 Q16 22 21 26" fill="none" stroke="#fff" stroke-width="2" opacity=".45" stroke-linecap="round"/>
    <path d="M24 13 l1.8 3.7 4 .6 -2.9 2.8 .7 4 -3.6 -1.9 -3.6 1.9 .7 -4 -2.9 -2.8 4 -.6z" fill="#b3263b"/></svg>`;
}

/* ---------- hooks the engines call ---------- */
const momSeats=u=>S.teams?[u,u+2]:[u];
function momAdd(seat,k){
  if(!S||!S.humans||!S.humans[seat])return;
  (S.moms=S.moms||[]).push({k,seat,d:S.dealNo||0});
}
const momUnit=(u,k)=>momSeats(u).forEach(s=>momAdd(s,k));
const momScores=()=>S.game==='bisca'?S.games:S.scores;
const momTarget=()=>S.game==='bisca'?S.matchTo:S.target;
// After each deal: remember the worst deficit each side has been in.
function momTrack(){
  const sc=momScores(),U=units();S.low=S.low||{};
  U.forEach(u=>{const best=Math.max(...U.filter(o=>o!==u).map(o=>sc[o]));S.low[u]=Math.min(S.low[u]||0,sc[u]-best)});
}
// When a game is won.
function momFinish(w){
  const sc=momScores(),U=units(),target=momTarget();
  if((S.low&&S.low[w]||0)<=-Math.ceil(target*.45))momUnit(w,'comeback');
  if(S.game==='casino'||!S.game){
    const rest=U.filter(u=>u!==w).map(u=>sc[u]);
    if(rest.every(x=>x<=Math.floor(target*.25)))momUnit(w,'shutout');
    if(sc[w]-Math.max(...rest)<=2)momUnit(w,'photo');
  }
}
