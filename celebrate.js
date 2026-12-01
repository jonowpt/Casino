// End of game effects. fxWin: the old Windows Solitaire bouncing cards, leaving trails.
// More endings (credits, belt, arcade, mic drop, continue, trombone, rain, tumbleweed, record scratch) are drawn further down.
// fxLose: the screen melts down in drips. Both return a promise that resolves when done; a tap skips.
// Both do nothing for phones set to reduce motion.
(function(){
const reduce=()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){return false}};
const tok=(n,d)=>{const v=getComputedStyle(document.documentElement).getPropertyValue(n).trim();return /^(#|rgb|hsl)/.test(v)?v:d};
const SYM={S:'♠',H:'♥',D:'♦',C:'♣'};
const RN=r=>({1:'A',11:'J',12:'Q',13:'K'})[r]||String(r);

function rr(x,c,w,h,r){x.beginPath();x.moveTo(c+r,0);x.lineTo(c+w-r,0);x.quadraticCurveTo(c+w,0,c+w,r);x.lineTo(c+w,h-r);
  x.quadraticCurveTo(c+w,h,c+w-r,h);x.lineTo(c+r,h);x.quadraticCurveTo(c,h,c,h-r);x.lineTo(c,r);x.quadraticCurveTo(c,0,c+r,0);x.closePath()}

// One card drawn once to its own small canvas, then stamped every frame.
function cardImg(c,w,dpr){
  const h=Math.round(w*1.4),cv=document.createElement('canvas');cv.width=(w+2)*dpr;cv.height=(h+2)*dpr;
  const x=cv.getContext('2d');x.scale(dpr,dpr);x.translate(1,1);
  rr(x,0,w,h,w*.09);x.fillStyle=tok('--cardpaper','#f4f0e6');x.fill();x.lineWidth=1;x.strokeStyle='rgba(0,0,0,.45)';x.stroke();
  const red=c.s==='H'||c.s==='D';x.fillStyle=red?tok('--red','#b8222a'):tok('--cardink','#151515');
  x.textAlign='center';x.textBaseline='middle';
  const f=s=>`700 ${Math.round(s)}px Georgia, 'Times New Roman', serif`;
  x.font=f(w*.27);x.fillText(RN(c.r),w*.17,h*.1);x.font=f(w*.24);x.fillText(SYM[c.s],w*.17,h*.25);
  x.save();x.translate(w,h);x.rotate(Math.PI);x.font=f(w*.27);x.fillText(RN(c.r),w*.17,h*.1);x.font=f(w*.24);x.fillText(SYM[c.s],w*.17,h*.25);x.restore();
  if(c.r>10){x.font=f(w*.4);x.fillText(RN(c.r),w/2,h/2);x.lineWidth=1.5;x.strokeStyle=x.fillStyle;x.strokeRect(w*.26,h*.3,w*.48,h*.4)}
  else{x.font=f(w*.58);x.fillText(SYM[c.s],w/2,h/2+w*.03)}
  return {cv,w:w+2,h:h+2};
}

function deck13(){const s=['S','H','D','C'],o=[];for(let i=0;i<12;i++)o.push({r:[1,13,12,11,10,9,8,7,1,13,12,11][i],s:s[i%4]});return o}

window.fxWin=function(cards,{max=12,gap=340}={}){
  if(reduce())return Promise.resolve();
  const list=(cards&&cards.length?cards.slice():deck13()).sort(()=>Math.random()-.5).slice(0,max);
  return new Promise(done=>{
    const dpr=Math.min(2,window.devicePixelRatio||1),W=innerWidth,H=innerHeight;
    const cv=document.createElement('canvas');cv.width=W*dpr;cv.height=H*dpr;
    cv.style.cssText=`position:fixed;inset:0;width:${W}px;height:${H}px;z-index:9999;touch-action:none;transition:opacity .5s`;
    document.body.appendChild(cv);const x=cv.getContext('2d');x.scale(dpr,dpr);
    const cw=Math.round(Math.min(W*.17,74));
    // Launch spots along the top, like the four foundation piles.
    const spots=[.2,.4,.6,.8].map(f=>W*f-cw/2),live=[];let n=0,next=0,t0=null,last=null,over=false;
    const finish=()=>{if(over)return;over=true;cv.style.opacity='0';setTimeout(()=>{cv.remove();done()},500)};
    cv.addEventListener('pointerdown',finish);
    function launch(){
      const c=list[n++],im=cardImg(c,cw,dpr);
      live.push({im,x:spots[(n-1)%4],y:H*.12,vx:(Math.random()*3+2.2)*(Math.random()<.5?-1:1),vy:-(Math.random()*5+1)});
    }
    function frame(t){
      if(over)return;if(t0===null){t0=t;last=t}
      const k=Math.min(3,(t-last)/16.67);last=t;
      if(n<list.length&&t-t0>=next){launch();next+=gap}
      for(const p of live){
        p.vy+=.55*k;p.x+=p.vx*k;p.y+=p.vy*k;
        const floor=H-p.im.h;if(p.y>floor){p.y=floor;p.vy=-p.vy*.78}
        x.drawImage(p.im.cv,p.x,p.y,p.im.w,p.im.h);
      }
      for(let i=live.length-1;i>=0;i--){const p=live[i];if(p.x<-p.im.w||p.x>W)live.splice(i,1)}
      if(n>=list.length&&!live.length){setTimeout(finish,700);return}
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  });
};

// Copies of the screen we can move around while the real one is hidden underneath.
function screenCopy(){
  const W=innerWidth,H=innerHeight,body=document.body,cs=getComputedStyle(body);
  const kids=[...body.children].filter(e=>!/^(SCRIPT|CANVAS|STYLE|LINK)$/.test(e.tagName)&&e.id!=='fx'&&!e.dataset.fxl);
  const wrap=document.createElement('div');
  wrap.style.cssText=`position:absolute;inset:0;width:${W}px;height:${H}px;transform:translateZ(0);overflow:hidden;background:${cs.background};color:${cs.color};font:${cs.font}`;
  kids.forEach(k=>{const c=k.cloneNode(true);c.removeAttribute('id');wrap.appendChild(c)});
  return wrap;
}
function layer(z,css){const d=document.createElement('div');d.dataset.fxl=1;d.style.cssText=`position:fixed;inset:0;z-index:${z};touch-action:none;${css||''}`;document.body.appendChild(d);return d}
const scorch='background:radial-gradient(ellipse at 50% 35%,#2a1c14,#0e0906 60%,#030202);transition:opacity .4s';

// Every card on the screen goes limp and drops off the bottom, the table sags.
function collapse(done){
  const H=innerHeight,anims=[];let over=false;
  const cards=[...document.querySelectorAll('#app .card')];
  const tab=document.querySelector('#app .tabletop');
  const clip=[...document.querySelectorAll('#app .tabletop,#app .felt,#app .dock,#app .hand')].map(e=>[e,e.style.overflow]);clip.forEach(([e])=>e.style.overflow='visible');
  const finish=()=>{if(over)return;over=true;anims.forEach(a=>a.cancel());clip.forEach(([e,o])=>e.style.overflow=o);cover.remove();done()};
  const cover=layer(9999,'background:transparent');cover.addEventListener('pointerdown',finish);
  if(tab)anims.push(tab.animate([{transform:'none'},{transform:'rotate(-2.5deg) translateY(6px)',offset:.3},{transform:'rotate(1.5deg) translateY(10px)',offset:.6},{transform:'rotate(-1deg) translateY(14px)'}],{duration:1400,delay:300,easing:'ease-in-out',fill:'forwards'}));
  let left=cards.length||1;
  cards.forEach((c,i)=>{
    const r=c.getBoundingClientRect(),dx=(Math.random()-.5)*160,rot=(Math.random()-.5)*540,dl=300+i*90+Math.random()*120;
    const a=c.animate([{transform:'none'},{transform:`translateY(-${18+Math.random()*20}px) rotate(${rot*.05}deg)`,offset:.18},
      {transform:`translate(${dx}px,${H-r.top+60}px) rotate(${rot}deg)`}],{duration:1100+Math.random()*300,delay:dl,easing:'cubic-bezier(.45,0,.9,.6)',fill:'forwards'});
    anims.push(a);a.onfinish=()=>{if(--left===0)setTimeout(finish,500)};
  });
  if(!cards.length)setTimeout(finish,1200);
}

// Power cut: the light flickers, dies, one sad candle.
function lights(done){
  let over=false;
  const d=layer(9999,'background:#000;opacity:0;display:grid;place-items:center;transition:opacity .45s');
  d.innerHTML=`<div style="text-align:center;font-family:'Permanent Marker','Marker Felt',cursive;color:#f4d9a0;opacity:0" id="fxlo">
    <div style="width:10px;height:22px;margin:0 auto;border-radius:50% 50% 45% 45%;background:radial-gradient(circle at 50% 70%,#fff6c8,#ffb52e 55%,rgba(255,120,20,0) 75%);box-shadow:0 0 30px 12px rgba(255,170,60,.35);animation:fxfl .18s infinite alternate"></div>
    <div style="width:16px;height:46px;margin:0 auto;background:linear-gradient(90deg,#e8e0cc,#fffaf0,#d9cfb8);border-radius:3px"></div>
    <div style="font-size:26px;margin-top:18px">Lights out.</div></div>
    <style>@keyframes fxfl{from{transform:scale(1,1) rotate(-3deg)}to{transform:scale(.9,1.08) rotate(3deg)}}</style>`;
  const t=d.querySelector('#fxlo');
  const finish=()=>{if(over)return;over=true;d.style.opacity='0';setTimeout(()=>{d.remove();done()},450)};
  d.addEventListener('pointerdown',finish);
  const f=d.animate([{opacity:0},{opacity:.85,offset:.12},{opacity:.1,offset:.2},{opacity:.95,offset:.32},{opacity:.3,offset:.4},{opacity:.9,offset:.55},{opacity:.55,offset:.62},{opacity:1}],{duration:1100,fill:'forwards'});
  f.onfinish=()=>{if(over)return;d.style.opacity='1';t.animate([{opacity:0},{opacity:1}],{duration:600,delay:250,fill:'forwards'});setTimeout(finish,2400)};
}

// The screen cracks from where you'd tap, then the pieces fall away.
function shatter(done){
  const W=innerWidth,H=innerHeight,cx=W*(.42+Math.random()*.16),cy=H*(.38+Math.random()*.14),D=Math.hypot(W,H)*1.2;
  const n=9,ang=[...Array(n)].map((_,i)=>(i+Math.random()*.6)/n*Math.PI*2),r1=ang.map(()=>Math.min(W,H)*(.12+Math.random()*.1));
  const P=(a,r)=>[cx+Math.cos(a)*r,cy+Math.sin(a)*r],poly=pts=>`polygon(${pts.map(p=>p[0].toFixed(1)+'px '+p[1].toFixed(1)+'px').join(',')})`;
  const back=layer(9998,scorch),box=layer(9999,'overflow:hidden');const anims=[];let over=false;
  const shards=[];
  for(let i=0;i<n;i++){const a=ang[i],b=ang[(i+1)%n],pa=P(a,r1[i]),pb=P(b,r1[(i+1)%n]);
    shards.push({pts:[[cx,cy],pa,pb],inner:1},{pts:[pa,P(a,D),P(b,D),pb],inner:0})}
  shards.forEach(s=>{const el=document.createElement('div');el.style.cssText=`position:absolute;inset:0;clip-path:${poly(s.pts)};will-change:transform`;
    el.appendChild(screenCopy());box.appendChild(el);s.el=el;
    const mx=s.pts.reduce((t,p)=>t+p[0],0)/s.pts.length,my=s.pts.reduce((t,p)=>t+p[1],0)/s.pts.length;s.o=`${mx}px ${my}px`});
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('width',W);svg.setAttribute('height',H);svg.style.cssText='position:absolute;inset:0;pointer-events:none';
  let dpath='';for(let i=0;i<n;i++){const pa=P(ang[i],r1[i]),pb=P(ang[(i+1)%n],r1[(i+1)%n]),pf=P(ang[i],D);dpath+=`M${cx},${cy}L${pa}M${pa}L${pf}M${pa}L${pb}`}
  svg.innerHTML=`<path d="${dpath}" stroke="rgba(255,255,255,.9)" stroke-width="1.6" fill="none" stroke-dasharray="3000" stroke-dashoffset="3000"><animate attributeName="stroke-dashoffset" to="0" dur=".35s" fill="freeze"/></path>
    <circle cx="${cx}" cy="${cy}" r="10" fill="rgba(255,255,255,.55)"/>`;
  box.appendChild(svg);
  const finish=()=>{if(over)return;over=true;anims.forEach(a=>a.cancel());box.remove();back.style.opacity='0';setTimeout(()=>back.remove(),400);done()};
  box.addEventListener('pointerdown',finish);
  anims.push(box.animate([{transform:'none'},{transform:'translate(-6px,3px)'},{transform:'translate(5px,-4px)'},{transform:'translate(-3px,2px)'},{transform:'none'}],{duration:260}));
  setTimeout(()=>{if(over)return;svg.style.transition='opacity .3s';svg.style.opacity='0';let left=shards.length;
    shards.forEach((s,i)=>{s.el.style.transformOrigin=s.o;
      const dx=(Math.random()-.5)*120,rot=(Math.random()-.5)*70,dl=(s.inner?0:250)+Math.random()*450;
      const a=s.el.animate([{transform:'none'},{transform:`translate(${dx*.1}px,-8px) rotate(${rot*.1}deg)`,offset:.15},{transform:`translate(${dx}px,${H*1.3}px) rotate(${rot}deg)`}],
        {duration:1300,delay:dl,easing:'cubic-bezier(.5,0,.9,.5)',fill:'forwards'});anims.push(a);a.onfinish=()=>{if(--left===0)setTimeout(finish,300)}})},700);
}


/* ---------- more endings: pop culture tropes, all our own drawing ---------- */
const esc2=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const PIX="'Silkscreen','Press Start 2P','Courier New',monospace";
// A full screen stage that fades out when done or tapped. build(d,finish) fills it.
function stage(css,ms,done,build){
  const d=layer(9999,css);let over=false;const timers=[];
  const finish=()=>{if(over)return;over=true;timers.forEach(clearTimeout);d.style.transition='opacity .45s';d.style.opacity='0';setTimeout(()=>{d.remove();done()},450)};
  const later=(f,t)=>{timers.push(setTimeout(()=>{if(!over)f()},t))};
  d.addEventListener('pointerdown',finish);
  try{build(d,finish,later)}catch(e){finish()}
  later(finish,ms);return d;
}
const css=(id,t)=>{if(document.getElementById(id))return;const s=document.createElement('style');s.id=id;s.textContent=t;document.head.appendChild(s)};
css('fx2css',`
@keyframes fxrise{from{transform:translateY(100vh)}to{transform:translateY(-130%)}}
@keyframes fxblink{50%{opacity:0}}
@keyframes fxbeam{0%,100%{transform:rotate(-24deg)}50%{transform:rotate(24deg)}}
@keyframes fxconf{0%{transform:translate(0,0) rotate(0);opacity:1}100%{transform:translate(var(--x),var(--y)) rotate(var(--r));opacity:.9}}
@keyframes fxshake{0%,100%{transform:none}20%{transform:translate(-8px,5px)}40%{transform:translate(7px,-6px)}60%{transform:translate(-5px,3px)}80%{transform:translate(3px,-2px)}}
@keyframes fxspin{to{transform:rotate(360deg)}}
@keyframes fxrain{to{transform:translateY(110vh)}}
@keyframes fxroll{from{transform:translateX(-30vw)}to{transform:translateX(130vw)}}
@keyframes fxhop{0%,100%{transform:translateY(0)}50%{transform:translateY(-34px)}}
.fx2 *{box-sizing:border-box}
`);

/* WIN: end credits roll, starring the winner */
function winCredits(c,done){
  const row=(a,b)=>`<div style="display:flex;gap:8px;align-items:baseline;margin:7px 0"><span style="flex:none;text-align:right;width:42%;font-size:11px;letter-spacing:.18em;color:#b9a77a">${a}</span><span style="flex:1;text-align:left;font-size:17px;color:#fff">${b}</span></div>`;
  const moms=(c.moments||[]).slice(0,6).map(m=>row(esc2(m.n).toUpperCase(),esc2(m.who))).join('');
  const others=(c.others||[]).map(n=>esc2(n)).join(' &amp; ');
  stage('background:#000;opacity:0;transition:opacity .5s;overflow:hidden',9000,done,(d,fin,later)=>{
    d.className='fx2';d.innerHTML=`<div style="position:absolute;left:0;right:0;top:0;height:9%;background:#000;z-index:2"></div><div style="position:absolute;left:0;right:0;bottom:0;height:9%;background:#000;z-index:2"></div>
    <div style="position:absolute;inset:0;background:radial-gradient(ellipse at 50% 40%,rgba(255,226,150,.14),transparent 65%)"></div>
    <div id="fxcr" style="position:absolute;left:0;right:0;top:0;padding:0 8%;text-align:center;font-family:Georgia,'Times New Roman',serif;color:#f1e6c8;animation:fxrise 8.6s linear forwards">
      <div style="font-size:11px;letter-spacing:.3em;color:#b9a77a;margin-bottom:22px">THE KITCHEN TABLE PICTURES PRESENT</div>
      <div style="font-size:42px;font-weight:700;letter-spacing:.08em;line-height:1.05;color:#ffe48f;text-shadow:0 0 24px rgba(255,200,80,.4)">${esc2(c.game||'Casino').toUpperCase()}</div>
      <div style="font-size:12px;letter-spacing:.2em;color:#b9a77a;margin:8px 0 34px">${c.final?'THE FINAL SCORE':'A FAMILY FEATURE'}${c.score?' · '+esc2(c.score):''}</div>
      <div style="font-size:11px;letter-spacing:.3em;color:#b9a77a">STARRING</div>
      <div style="font-size:34px;font-weight:700;margin:6px 0 28px;color:#fff">${esc2(c.winner||'You')}</div>
      ${others?`<div style="font-size:11px;letter-spacing:.3em;color:#b9a77a">ALSO STARRING</div><div style="font-size:21px;margin:6px 0 28px">${others}</div>`:''}
      ${moms?`<div style="font-size:11px;letter-spacing:.3em;color:#b9a77a;margin-bottom:8px">BEST MOMENTS</div>${moms}<div style="height:26px"></div>`:''}
      <div style="font-size:13px;color:#cfc3a3;line-height:1.7">Filmed on location at the kitchen table<br>No cards were harmed in the making of this game</div>
      <div style="font-size:12px;letter-spacing:.3em;color:#ffe48f;margin-top:40px">THE END</div></div>`;
    requestAnimationFrame(()=>d.style.opacity='1');
  });
}

/* WIN: champion, spotlights, a belt that slams down, confetti */
function winBelt(c,done){
  stage('background:radial-gradient(ellipse at 50% 60%,#1a1230,#05030c 70%);opacity:0;transition:opacity .4s;overflow:hidden',6200,done,(d,fin,later)=>{
    d.className='fx2';
    const confetti=Array.from({length:70},(_,i)=>{const L=i%2,cols=['#ffe48f','#ff5d73','#5ee1a5','#7aa7ff','#fff'];
      return `<i style="position:absolute;bottom:-10px;${L?'right':'left'}:-6px;width:8px;height:14px;background:${cols[i%5]};--x:${(L?-1:1)*(60+Math.random()*260)}px;--y:${-(300+Math.random()*420)}px;--r:${Math.random()*900-450}deg;opacity:0;animation:fxconf ${1.6+Math.random()*1.4}s ${2+Math.random()*1.3}s cubic-bezier(.2,.8,.4,1) forwards"></i>`}).join('');
    d.innerHTML=`<div style="position:absolute;left:50%;top:-6%;width:0;height:0"><div style="position:absolute;left:-90px;top:0;width:180px;height:130vh;transform-origin:50% 0;background:linear-gradient(180deg,rgba(255,240,190,.5),transparent 85%);clip-path:polygon(40% 0,60% 0,100% 100%,0 100%);animation:fxbeam 3.2s ease-in-out infinite"></div>
      <div style="position:absolute;left:-90px;top:0;width:180px;height:130vh;transform-origin:50% 0;background:linear-gradient(180deg,rgba(150,190,255,.4),transparent 85%);clip-path:polygon(40% 0,60% 0,100% 100%,0 100%);animation:fxbeam 3.2s ease-in-out infinite reverse"></div></div>
      <div id="fxbelt" style="position:absolute;left:50%;top:38%;width:min(86vw,360px);margin-left:calc(min(86vw,360px) / -2);transform:translateY(-120vh) scale(2.2) rotate(-8deg)">
      <svg viewBox="0 0 360 150" width="100%"><defs><linearGradient id="bg1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe48f"/><stop offset=".5" stop-color="#d79a1e"/><stop offset="1" stop-color="#8a5a08"/></linearGradient></defs>
        <rect x="6" y="38" width="348" height="74" rx="14" fill="#2a1a0c" stroke="#c58a1c" stroke-width="3"/><path d="M12 46H348M12 104H348" stroke="#c58a1c" stroke-width="2" stroke-dasharray="6 5"/>
        <ellipse cx="180" cy="75" rx="108" ry="64" fill="url(#bg1)" stroke="#6b4306" stroke-width="3"/><ellipse cx="180" cy="75" rx="90" ry="50" fill="none" stroke="#fff3c4" stroke-width="2" opacity=".7"/>
        <path d="M180 35l9.5 20 22 3-16 15.500 4 22L180 85l-19.500 11 4-22-16-15.500 22-3z" fill="#b3263b" stroke="#6b0f1d" stroke-width="2"/>
        <text x="180" y="124" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="17" fill="#3a2600" letter-spacing="3">CHAMPION</text>
        <circle cx="62" cy="75" r="18" fill="url(#bg1)" stroke="#6b4306" stroke-width="2"/><circle cx="298" cy="75" r="18" fill="url(#bg1)" stroke="#6b4306" stroke-width="2"/></svg></div>
      <div id="fxbn" style="position:absolute;left:0;right:0;top:63%;text-align:center;font-family:Georgia,serif;color:#fff;opacity:0"><div style="font-size:12px;letter-spacing:.35em;color:#ffe48f">YOUR NEW CHAMPION</div><div style="font-size:34px;font-weight:700;margin-top:6px;text-shadow:0 0 22px rgba(255,200,80,.6)">${esc2(c.winner||'You')}</div></div>
      <div style="position:absolute;inset:0;pointer-events:none">${confetti}</div>`;
    requestAnimationFrame(()=>d.style.opacity='1');
    const belt=d.querySelector('#fxbelt'),bn=d.querySelector('#fxbn');
    later(()=>{belt.animate([{transform:'translateY(-120vh) scale(2.2) rotate(-8deg)'},{transform:'translateY(0) scale(1) rotate(0)',offset:.6},{transform:'translateY(-18px) scale(1.04) rotate(1deg)',offset:.78},{transform:'translateY(0) scale(1) rotate(0)'}],{duration:900,fill:'forwards',easing:'cubic-bezier(.5,0,.8,.6)'});
      setTimeout(()=>{d.animate([{transform:'none'},{transform:'translate(-8px,6px)'},{transform:'translate(7px,-6px)'},{transform:'translate(-4px,3px)'},{transform:'none'}],{duration:320})},520);
      bn.animate([{opacity:0,transform:'translateY(20px)'},{opacity:1,transform:'none'}],{duration:600,delay:900,fill:'forwards'})},350);
  });
}

/* WIN: arcade high score */
function winArcade(c,done){
  const ini=(String(c.winner||'YOU').replace(/[^A-Za-z]/g,'').toUpperCase()+'AAA').slice(0,3);
  stage('background:#04030f;opacity:0;transition:opacity .3s;overflow:hidden',6500,done,(d,fin,later)=>{
    d.className='fx2';
    d.innerHTML=`<div style="position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(0,0,0,.35) 0 2px,transparent 2px 4px);z-index:3;pointer-events:none"></div>
    <div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:20px;font-family:${PIX};text-align:center;color:#fff">
      <div id="fxa1" style="font-size:40px;color:#ffe74a;text-shadow:3px 3px 0 #ff3d7f,6px 6px 0 #1f1b6b;animation:fxblink .6s steps(1) infinite">YOU WIN!</div>
      <div style="font-size:13px;color:#7df9ff;letter-spacing:.1em">NEW HIGH SCORE</div>
      <div id="fxa2" style="font-size:34px;color:#fff;letter-spacing:.08em">000000</div>
      <div style="font-size:12px;color:#ff9ad5;margin-top:10px">ENTER YOUR INITIALS</div>
      <div id="fxa3" style="font-size:44px;color:#7dff9a;letter-spacing:.3em;height:56px;padding-left:.3em"></div>
      <div id="fxa4" style="font-size:11px;color:#9aa;opacity:0">INSERT COIN TO PLAY AGAIN</div></div>
    <div id="fxfw" style="position:absolute;inset:0;z-index:1"></div>`;
    requestAnimationFrame(()=>d.style.opacity='1');
    const sc=Math.max(1000,(+String(c.num).replace(/\D/g,'')||31)*1000+Math.floor(Math.random()*999));
    const a2=d.querySelector('#fxa2');let n=0;const iv=setInterval(()=>{n=Math.min(sc,n+Math.ceil(sc/24));a2.textContent=String(n).padStart(6,'0');if(n>=sc)clearInterval(iv)},50);
    let i=0;const a3=d.querySelector('#fxa3');later(()=>{const t=setInterval(()=>{a3.textContent=ini.slice(0,++i)+(i<3?'_':'');if(i>=3)clearInterval(t)},420)},1700);
    later(()=>{d.querySelector('#fxa4').style.opacity='1'},4200);
    const fw=d.querySelector('#fxfw');const burst=()=>{const cx=15+Math.random()*70,cy=12+Math.random()*38,col=['#ffe74a','#ff3d7f','#7df9ff','#7dff9a'][Math.floor(Math.random()*4)];
      for(let k=0;k<14;k++){const a=k/14*Math.PI*2,r=40+Math.random()*30,e=document.createElement('i');e.style.cssText=`position:absolute;left:${cx}%;top:${cy}%;width:6px;height:6px;background:${col};--x:${Math.cos(a)*r}px;--y:${Math.sin(a)*r+20}px;--r:0deg;animation:fxconf .9s steps(6) forwards`;fw.appendChild(e)}};
    for(let k=0;k<7;k++)later(burst,600+k*650);
  });
}

/* WIN: mic drop */
function winMic(c,done){
  stage('background:radial-gradient(ellipse at 50% 55%,#2b2b34,#08080c 70%);opacity:0;transition:opacity .35s;overflow:hidden',4300,done,(d,fin,later)=>{
    d.className='fx2';
    d.innerHTML=`<div style="position:absolute;left:50%;top:0;width:0;height:0"><div style="position:absolute;left:-120px;top:0;width:240px;height:80vh;background:linear-gradient(180deg,rgba(255,255,255,.35),transparent);clip-path:polygon(38% 0,62% 0,100% 100%,0 100%)"></div></div>
    <svg id="fxmic" viewBox="0 0 60 160" width="64" style="position:absolute;left:calc(50% - 32px);top:-200px"><rect x="24" y="52" width="12" height="100" rx="5" fill="#9aa0ad"/><rect x="26" y="56" width="3" height="90" fill="#fff" opacity=".35"/><circle cx="30" cy="30" r="26" fill="#3a3d48"/><circle cx="30" cy="30" r="26" fill="none" stroke="#c9ced8" stroke-width="3" stroke-dasharray="3 3"/><path d="M12 22q18-14 36 0" stroke="#fff" stroke-width="3" fill="none" opacity=".4" stroke-linecap="round"/></svg>
    <div id="fxmt" style="position:absolute;left:0;right:0;top:34%;text-align:center;font-family:'Permanent Marker','Marker Felt',cursive;color:#fff;font-size:44px;opacity:0;transform:scale(.6)">Mic drop.<div style="font-size:19px;margin-top:6px;color:#ffe48f">${esc2(c.winner||'You')} wins</div></div>
    <div id="fxsm" style="position:absolute;left:50%;bottom:20%;width:0;height:0"></div>`;
    requestAnimationFrame(()=>d.style.opacity='1');
    const mic=d.querySelector('#fxmic');
    later(()=>{const H=innerHeight,fall=H*.74;
      mic.animate([{transform:'translateY(0) rotate(-20deg)'},{transform:`translateY(${fall}px) rotate(78deg)`,offset:.62,easing:'cubic-bezier(.6,0,1,.7)'},{transform:`translateY(${fall-70}px) rotate(96deg)`,offset:.76},{transform:`translateY(${fall}px) rotate(88deg)`,offset:.88},{transform:`translateY(${fall-14}px) rotate(90deg)`,offset:.94},{transform:`translateY(${fall}px) rotate(90deg)`}],{duration:1500,fill:'forwards',easing:'ease-in'});
      setTimeout(()=>{d.animate([{transform:'none'},{transform:'translate(-9px,7px)'},{transform:'translate(8px,-6px)'},{transform:'translate(-4px,3px)'},{transform:'none'}],{duration:360});
        const sm=d.querySelector('#fxsm');for(let k=0;k<9;k++){const e=document.createElement('i');e.style.cssText=`position:absolute;left:${(Math.random()-.5)*60}px;top:0;width:${24+Math.random()*30}px;height:${24+Math.random()*30}px;border-radius:50%;background:rgba(220,220,230,.4)`;sm.appendChild(e);e.animate([{transform:'scale(.3)',opacity:.7},{transform:`translate(${(Math.random()-.5)*160}px,${-40-Math.random()*90}px) scale(1.6)`,opacity:0}],{duration:1400,fill:'forwards'})}
        d.querySelector('#fxmt').animate([{opacity:0,transform:'scale(.6)'},{opacity:1,transform:'scale(1.08)',offset:.7},{opacity:1,transform:'scale(1)'}],{duration:500,fill:'forwards'})},1000)},300);
  });
}

/* LOSE: continue? 9 8 7 */
function loseContinue(c,done){
  stage('background:radial-gradient(ellipse at 50% 40%,#2b0a12,#07010a 75%);opacity:0;transition:opacity .35s;overflow:hidden',6600,done,(d,fin,later)=>{
    d.className='fx2';
    d.innerHTML=`<div style="position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(0,0,0,.3) 0 2px,transparent 2px 4px);z-index:2;pointer-events:none"></div>
    <div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;font-family:${PIX};text-align:center;color:#fff">
      <div id="fxc0" style="font-size:30px;color:#ff5d73;text-shadow:3px 3px 0 #3b0a14">CONTINUE?</div>
      <div id="fxcn" style="font-size:150px;line-height:1;color:#ffe74a;text-shadow:6px 6px 0 #6b3d00">9</div>
      <div id="fxc2" style="font-size:12px;color:#9aa;margin-top:8px;animation:fxblink 1s steps(1) infinite">TAP TO GIVE UP</div></div>`;
    requestAnimationFrame(()=>d.style.opacity='1');
    const n=d.querySelector('#fxcn');let k=9;
    const tick=()=>{k--;if(k<0){d.querySelector('#fxc0').textContent='GAME OVER';n.textContent='';d.querySelector('#fxc2').textContent=c.winner?esc2(c.winner).toUpperCase()+' TAKES IT':'BETTER LUCK NEXT TIME';return}
      n.textContent=k;n.animate([{transform:'scale(1.5)',opacity:.4},{transform:'scale(1)',opacity:1}],{duration:380});later(tick,560)};
    later(tick,900);
  });
}

/* LOSE: sad trombone */
function loseTrombone(c,done){
  stage('background:radial-gradient(ellipse at 50% 55%,#2a2216,#0b0805 75%);opacity:0;transition:opacity .35s;overflow:hidden',5200,done,(d,fin,later)=>{
    d.className='fx2';
    d.innerHTML=`<svg viewBox="0 0 300 160" width="min(84vw,330px)" style="position:absolute;left:50%;top:34%;margin-left:calc(min(84vw,330px) / -2)"><defs><linearGradient id="tb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe48f"/><stop offset="1" stop-color="#a8700f"/></linearGradient></defs>
      <path d="M30 70 Q30 40 60 40 H226 Q246 40 246 62 Q246 84 226 84 H60 Q40 84 40 100 Q40 116 60 116 H226" fill="none" stroke="url(#tb)" stroke-width="9" stroke-linecap="round"/>
      <g id="fxsl"><rect x="64" y="30" width="6" height="96" rx="3" fill="#d9a53a"/><rect x="128" y="30" width="6" height="96" rx="3" fill="#d9a53a"/><rect x="60" y="76" width="82" height="7" rx="3" fill="#ffe48f"/></g>
      <path d="M228 62 L292 20 Q300 80 292 140 L228 98 Z" fill="url(#tb)" stroke="#8a5a08" stroke-width="3"/><ellipse cx="292" cy="80" rx="8" ry="60" fill="#5b3a06" opacity=".55"/>
      <rect x="14" y="62" width="22" height="16" rx="4" fill="#c58a1c"/></svg>
    <div id="fxw" style="position:absolute;left:0;right:0;top:12%;height:26%"></div>
    <div id="fxwt" style="position:absolute;left:0;right:0;top:66%;text-align:center;font-family:'Permanent Marker','Marker Felt',cursive;color:#f4d9a0;font-size:26px;opacity:0">${c.winner?esc2(c.winner)+' takes it.':'Not this time.'}</div>`;
    requestAnimationFrame(()=>d.style.opacity='1');
    const sl=d.querySelector('#fxsl'),w=d.querySelector('#fxw');
    const words=[['wah',.28],['wah',.38],['wah',.5],['waaaaah...',.7]];
    words.forEach(([t,x],i)=>later(()=>{const e=document.createElement('div');e.textContent=t;
      e.style.cssText=`position:absolute;left:${10+i*20}%;top:${i*6}px;font-family:'Permanent Marker','Marker Felt',cursive;font-size:${i===3?44:30}px;color:#ffe48f;opacity:0;white-space:nowrap`;w.appendChild(e);
      e.animate([{opacity:0,transform:'translateY(-14px) scale(.8)'},{opacity:1,transform:'none',offset:.2},{opacity:1,transform:`translateY(${i===3?50:24}px)`,offset:.85},{opacity:0,transform:`translateY(${i===3?70:34}px)`}],{duration:i===3?1900:900,fill:'forwards'});
      sl.animate([{transform:`translateX(${-i*10}px)`},{transform:`translateX(${-(i+1)*22}px)`}],{duration:i===3?1800:700,fill:'forwards',easing:'ease-out'})},500+i*900+(i===3?250:0)));
    later(()=>d.querySelector('#fxwt').animate([{opacity:0},{opacity:1}],{duration:600,fill:'forwards'}),4000);
  });
}

/* LOSE: a storm cloud parks over the table */
function loseRain(c,done){
  stage('background:linear-gradient(180deg,#0c1424,#1a2438 60%,#0c111c);opacity:0;transition:opacity .6s;overflow:hidden',5200,done,(d,fin,later)=>{
    d.className='fx2';
    const drops=Array.from({length:90},()=>`<i style="position:absolute;left:${Math.random()*100}%;top:-40px;width:2px;height:${14+Math.random()*16}px;background:linear-gradient(transparent,#9fc3ff);opacity:.7;animation:fxrain ${.55+Math.random()*.4}s ${Math.random()*1.2}s linear infinite"></i>`).join('');
    d.innerHTML=`<div id="fxfl" style="position:absolute;inset:0;background:#fff;opacity:0"></div><div style="position:absolute;inset:0">${drops}</div>
    <svg id="fxcl" viewBox="0 0 220 120" width="min(78vw,300px)" style="position:absolute;left:50%;top:14%;margin-left:calc(min(78vw,300px) / -2);opacity:0"><g fill="#4a566b"><circle cx="70" cy="70" r="40"/><circle cx="118" cy="52" r="46"/><circle cx="162" cy="74" r="36"/><rect x="40" y="70" width="150" height="40" rx="20"/></g>
      <g fill="#2d3648"><circle cx="70" cy="76" r="34"/><circle cx="118" cy="62" r="38"/><circle cx="162" cy="80" r="30"/></g><path d="M80 92q-.5-12 6-12M150 92q-.5-12 6-12" stroke="#101622" stroke-width="3" fill="none" stroke-linecap="round" transform="translate(0 -4)"/>
      <circle cx="94" cy="68" r="4" fill="#fff"/><circle cx="136" cy="68" r="4" fill="#fff"/><path d="M96 92q16-14 32 0" stroke="#fff" stroke-width="3.500" fill="none" stroke-linecap="round"/></svg>
    <div id="fxrt" style="position:absolute;left:0;right:0;top:60%;text-align:center;font-family:'Permanent Marker','Marker Felt',cursive;color:#cfe0ff;font-size:30px;opacity:0">Not your day.<div style="font-size:16px;color:#8fa6cf;margin-top:4px">${c.winner?esc2(c.winner)+' is having a lovely one':'Stay dry'}</div></div>
    <svg id="fxbolt" viewBox="0 0 60 140" width="70" style="position:absolute;left:46%;top:30%;opacity:0"><path d="M36 0L8 74h20L16 140l40-80H34z" fill="#fff6b0" stroke="#ffd84a" stroke-width="3"/></svg>`;
    requestAnimationFrame(()=>d.style.opacity='1');
    d.querySelector('#fxcl').animate([{opacity:0,transform:'translateY(-60px)'},{opacity:1,transform:'none'}],{duration:900,fill:'forwards',easing:'ease-out'});
    const fl=()=>{const f=d.querySelector('#fxfl'),b=d.querySelector('#fxbolt');f.animate([{opacity:0},{opacity:.9,offset:.1},{opacity:.1,offset:.3},{opacity:.7,offset:.45},{opacity:0}],{duration:650});b.animate([{opacity:0},{opacity:1,offset:.1},{opacity:0,offset:.6}],{duration:650});d.animate([{transform:'none'},{transform:'translate(-4px,3px)'},{transform:'translate(3px,-2px)'},{transform:'none'}],{duration:300})};
    later(fl,1300);later(fl,3000);
    later(()=>d.querySelector('#fxrt').animate([{opacity:0},{opacity:1}],{duration:700,fill:'forwards'}),1900);
  });
}

/* LOSE: the quietest table in the world */
function loseTumble(c,done){
  stage('background:radial-gradient(ellipse at 50% 55%,rgba(110,72,26,.86),rgba(24,14,4,.96) 75%);opacity:0;transition:opacity .5s;overflow:hidden',5200,done,(d,fin,later)=>{
    d.className='fx2';
    const weed=`<svg viewBox="0 0 80 80" width="76" height="76"><g fill="none" stroke="#a9792f" stroke-width="2.200" stroke-linecap="round">${Array.from({length:14},(_,i)=>{const a=i/14*Math.PI*2;return `<path d="M40 40q${(Math.cos(a)*36).toFixed(1)} ${(Math.sin(a)*14).toFixed(1)} ${(Math.cos(a+.8)*34).toFixed(1)} ${(Math.sin(a+.8)*34).toFixed(1)}"/>`}).join('')}<circle cx="40" cy="40" r="30"/><circle cx="40" cy="40" r="19" stroke-width="1.600"/><path d="M12 30q28 22 56 0M14 52q26-16 52 0"/></g></svg>`;
    d.innerHTML=`<div id="fxtw" style="position:absolute;left:0;bottom:24%;animation:fxroll 3.6s .6s linear forwards;transform:translateX(-30vw)"><div id="fxtr" style="animation:fxspin 1.1s linear infinite"><div style="animation:fxhop .9s ease-in-out infinite">${weed}</div></div></div>
    <div id="fxtt" style="position:absolute;left:0;right:0;top:30%;text-align:center;font-family:'Permanent Marker','Marker Felt',cursive;color:#f1d9a6;font-size:30px;opacity:0">*crickets*<div style="font-size:16px;color:#c9ab74;margin-top:6px">${c.winner?'Even the room is quiet. '+esc2(c.winner)+' wins.':'Even the room is quiet.'}</div></div>`;
    requestAnimationFrame(()=>d.style.opacity='1');
    later(()=>d.querySelector('#fxtt').animate([{opacity:0},{opacity:1}],{duration:700,fill:'forwards'}),900);
  });
}

/* LOSE: freeze frame and a record scratch */
function loseScratch(c,done){
  const app=document.getElementById('app');const prev=app?app.style.cssText:'';
  const restore=()=>{if(app){app.style.transition='';app.style.filter='';app.style.transform=''}};
  if(app){app.style.transition='filter .5s, transform 3.5s ease-out';app.style.filter='sepia(1) contrast(1.15) brightness(.85)';app.style.transform='scale(1.05)'}
  stage('background:rgba(0,0,0,.35);opacity:0;transition:opacity .3s;overflow:hidden',4800,()=>{restore();done()},(d,fin,later)=>{
    d.className='fx2';
    d.innerHTML=`<div style="position:absolute;inset:0;background:radial-gradient(ellipse at 50% 50%,transparent 40%,rgba(0,0,0,.75))"></div>
    <svg id="fxrec" viewBox="0 0 120 120" width="150" style="position:absolute;left:calc(50% - 75px);top:20%"><g id="fxdisc"><circle cx="60" cy="60" r="56" fill="#15151a" stroke="#000" stroke-width="2"/><g fill="none" stroke="#2c2c35" stroke-width="1"><circle cx="60" cy="60" r="50"/><circle cx="60" cy="60" r="44"/><circle cx="60" cy="60" r="38"/><circle cx="60" cy="60" r="32"/></g><circle cx="60" cy="60" r="19" fill="#b3263b"/><circle cx="60" cy="60" r="3" fill="#15151a"/><path d="M60 20a40 40 0 0 1 40 40" stroke="#fff" stroke-width="2" opacity=".18" fill="none"/></g>
      <path d="M118 8L72 54" stroke="#c9ced8" stroke-width="5" stroke-linecap="round"/><circle cx="118" cy="8" r="6" fill="#8a909c"/></svg>
    <svg id="fxzz" viewBox="0 0 300 30" width="min(86vw,340px)" style="position:absolute;left:50%;top:50%;margin-left:calc(min(86vw,340px) / -2);opacity:0"><path d="M0 15L30 3 50 27 80 4 100 26 130 6 150 24 180 8 200 25 230 10 250 22 300 15" stroke="#fff" stroke-width="3" fill="none" stroke-linejoin="round"/></svg>
    <div id="fxst" style="position:absolute;left:6%;right:6%;top:60%;background:rgba(0,0,0,.72);border-radius:10px;padding:14px 10px;text-align:center;font-family:'Courier New',monospace;color:#fff;font-size:20px;opacity:0;text-shadow:0 2px 6px #000">So how did we end up here?<div style="font-size:13px;color:#e8d9b8;margin-top:8px">${c.winner?esc2(c.winner)+' was cooking.':'Hard to say.'}</div></div>`;
    requestAnimationFrame(()=>d.style.opacity='1');
    const disc=d.querySelector('#fxdisc');disc.style.transformOrigin='60px 60px';const sp=disc.animate([{transform:'rotate(0)'},{transform:'rotate(360deg)'}],{duration:500,iterations:3});
    later(()=>{sp.cancel();disc.animate([{transform:'rotate(0)'},{transform:'rotate(40deg)'},{transform:'rotate(-12deg)'},{transform:'rotate(0)'}],{duration:260});
      const z=d.querySelector('#fxzz');z.animate([{opacity:0,transform:'scaleX(.2)'},{opacity:1,transform:'scaleX(1)',offset:.3},{opacity:0}],{duration:900});
      d.animate([{transform:'none'},{transform:'translate(-6px,4px)'},{transform:'translate(5px,-4px)'},{transform:'none'}],{duration:240})},1500);
    later(()=>d.querySelector('#fxst').animate([{opacity:0},{opacity:1}],{duration:600,fill:'forwards'}),2100);
  });
}

window.FX_WIN={bounce:'Bouncing cards',credits:'End credits',belt:'Champion belt',arcade:'High score',mic:'Mic drop'};
window.FX_LOSE={collapse:'Cards fall',continue:'Continue?',trombone:'Sad trombone',rain:'Storm cloud',tumble:'Tumbleweed',scratch:'Record scratch'};
window.fxWinStyle=function(style,ctx){
  if(reduce())return Promise.resolve();
  const f={credits:winCredits,belt:winBelt,arcade:winArcade,mic:winMic}[style];
  if(!f)return window.fxWin(ctx&&ctx.cards);
  return new Promise(done=>f(ctx||{},done));
};

window.fxLose=function(style='collapse',ctx){
  if(reduce())return Promise.resolve();
  const m={collapse:d=>collapse(d),lights:d=>lights(d),shatter:d=>shatter(d),continue:d=>loseContinue(ctx||{},d),trombone:d=>loseTrombone(ctx||{},d),rain:d=>loseRain(ctx||{},d),tumble:d=>loseTumble(ctx||{},d),scratch:d=>loseScratch(ctx||{},d)};
  return new Promise(done=>(m[style]||m.collapse)(done));
};
})();
