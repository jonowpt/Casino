// End of game effects. fxWin: the old Windows Solitaire bouncing cards, leaving trails.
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

window.fxLose=function(style='collapse'){
  if(reduce())return Promise.resolve();
  return new Promise(done=>({collapse,lights,shatter})[style](done));
};
})();
