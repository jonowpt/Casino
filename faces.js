// Faces: everyone draws their own little face for the table. Pure SVG, no photos.
// A face is a small object of option numbers, e.g. {k:1,h:3,c:0,e:0,m:0,b:0,g:3,t:1,x:0,bg:2}.

const FSKIN=['#f8d9c4','#f1c27d','#d8a06a','#b97a4b','#8d5524','#5c3a21','#9bd66f','#86b8ff','#c9a2ff'];
const FHAIRC=['#2b2220','#6b4226','#e3b94f','#c4562a','#b8b8b8','#f2f2f2','#ff6fae','#3d7bff','#2fbf71','#8e5bd8'];
const FBG=['#2f6f8f','#8f3a4a','#3d7a4a','#a8742a','#5b4b8a','#2b2b2b','#d06a3a','#1f8a8a'];
const FPARTS=[
  {k:'s',name:'Style',n:3},
  {k:'k',name:'Skin',n:FSKIN.length},
  {k:'h',name:'Hair',n:15},
  {k:'c',name:'Colour',n:FHAIRC.length},
  {k:'e',name:'Eyes',n:8},
  {k:'m',name:'Mouth',n:7},
  {k:'b',name:'Beard',n:6},
  {k:'g',name:'Glasses',n:9},
  {k:'t',name:'Hat',n:18},
  {k:'x',name:'Extras',n:5},
  {k:'bg',name:'Back',n:FBG.length},
];
const FSTYLES=['Drawn','Blocky','Cut-out'];
const FHATS=['None','Viking','Crown','Top hat','Cowboy','Beanie','Cap','Party','Chef','Pirate','Wizard','Flowers','Headphones','Santa','Graduate','Propeller','Antlers','Elf'];

function faceHash(s){let h=2166136261;for(const ch of String(s))h=Math.imul(h^ch.charCodeAt(0),16777619);return h>>>0}
// A made up face for anyone who hasn't made their own, the same every time for the same name.
function genFace(seed){
  let h=faceHash(seed||'?');const r=n=>{h=Math.imul(h^(h>>>15),2246822507)>>>0;return h%n};
  return {s:0,k:r(6),h:r(14)+1,c:r(5),e:r(3),m:r(4),b:r(5)===0?r(5)+1:0,g:r(4)===0?r(3)+1:0,t:0,x:r(3)===0?1:0,bg:r(FBG.length)};
}
// The three family bots get faces that suit them.
const BOT_FACES={
  'avó rosa':{k:0,h:8,c:4,e:1,m:0,b:0,g:1,t:0,x:1,bg:1},
  'tio zé':{k:2,h:1,c:0,e:0,m:3,b:1,g:0,t:6,x:0,bg:2},
  'tia lurdes':{k:1,h:3,c:3,e:5,m:1,b:0,g:0,t:11,x:3,bg:4},
};
function faceOK(f){return f&&typeof f==='object'?Object.fromEntries(FPARTS.map(p=>[p.k,Math.max(0,Math.min(p.n-1,(+f[p.k])|0))])):null}

function faceSVG(f0,o={}){
  const f=faceOK(f0)||genFace('?');
  const skin=FSKIN[f.k],hc=FHAIRC[f.c],bg=FBG[f.bg];
  const theme=o.theme??(document.documentElement.dataset.skin||'');
  const t=f.t||(theme==='xmas'&&!o.plain?13:0);
  // The Pixel look turns everyone blocky, like Christmas gives everyone a hat.
  if(f.s===1||(theme==='pixel'&&!o.plain&&!o.keep))return blockySVG(f,t);
  const cut=f.s===2;
  const dark=f.k>=4&&f.k<6;
  const line=dark?'#1a0f08':'#3a2418';
  const id='f'+(faceSVG.n=(faceSVG.n||0)+1);
  // Cut-out: same parts, rough paper edges and a flat shadow, no outlines.
  const fx=cut?`<filter id="${id}c" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="2" seed="${faceHash(JSON.stringify(f))%97}"/><feDisplacementMap in="SourceGraphic" scale="4.5"/><feDropShadow dx="1.6" dy="2" stdDeviation="0" flood-color="#000" flood-opacity=".35"/></filter>`:'';
  let back='',front='',hat='';
  // hair behind the head
  switch(f.h){
    case 4:back=`<circle cx="50" cy="46" r="33" fill="${hc}"/>`;break;
    case 5:back=`<path d="M22 50Q22 26 50 26Q78 26 78 50V78Q70 82 64 76V54H36V76Q30 82 22 78Z" fill="${hc}"/>`;break;
    case 6:back=`<path d="M23 50Q22 25 50 25Q78 25 77 50L80 100H20Z" fill="${hc}"/>`;break;
    case 7:back=`<ellipse cx="80" cy="62" rx="8" ry="16" fill="${hc}" transform="rotate(-18 80 62)"/>`;break;
    case 8:back=`<circle cx="50" cy="22" r="10" fill="${hc}"/>`;break;
    case 11:back=`<circle cx="20" cy="60" r="10" fill="${hc}"/><circle cx="80" cy="60" r="10" fill="${hc}"/>`;break;
  }
  // hair on top
  const cap=`M27 54C24 30 76 30 73 54C70 42 60 37 50 38C40 37 30 42 27 54Z`;
  switch(f.h){
    case 1:case 7:case 8:case 11:front=`<path d="${cap}" fill="${hc}"/>`;break;
    case 2:front=`<path d="${cap}" fill="${hc}" opacity=".55"/>`;break;
    case 3:front=[[28,46],[33,37],[41,32],[50,30],[59,32],[67,37],[72,46]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="7.5" fill="${hc}"/>`).join('');break;
    case 4:front=`<path d="M28 48Q36 36 50 38Q64 36 72 48Q72 30 50 29Q28 30 28 48Z" fill="${hc}"/>`;break;
    case 5:case 6:front=`<path d="M26 54C24 28 76 28 74 54C66 44 58 40 50 39C46 44 36 48 26 54Z" fill="${hc}"/>`;break;
    case 9:front=`<path d="M44 40L42 12L47 20L50 8L53 20L58 12L56 40Z" fill="${hc}"/><path d="${cap}" fill="${hc}" opacity=".35"/>`;break;
    case 10:front=`<path d="M27 52L24 34L33 38L34 24L42 33L47 19L52 32L59 20L62 34L70 26L69 40L77 36L73 52C66 42 58 38 50 38C42 38 33 42 27 52Z" fill="${hc}"/>`;break;
    case 12:front=`<path d="M27 54C24 34 40 30 46 32C44 20 60 12 72 22C64 22 60 26 62 32C72 34 76 44 73 54C68 42 58 38 48 39C38 40 31 46 27 54Z" fill="${hc}"/>`;break;
    case 13:front=`<path d="M27 54C25 32 74 30 73 52C66 40 52 38 40 42C34 44 30 48 27 54Z" fill="${hc}"/><path d="M40 42C44 34 54 32 62 33" stroke="${line}" stroke-width="1.2" fill="none" opacity=".4"/>`;break;
    case 14:front=`<path d="M27 54C24 30 76 30 73 54C70 42 60 37 50 38C40 37 30 42 27 54Z" fill="${hc}"/><circle cx="50" cy="30" r="5" fill="#ff5a8a"/><path d="M45 30l-6-4v8zM55 30l6-4v8z" fill="#ff5a8a"/>`;break;
  }
  // eyes and brows
  const br=(y,tilt=0)=>`<path d="M36 ${y+tilt}l10 ${-tilt}M64 ${y+tilt}l-10 ${-tilt}" stroke="${f.h===0?line:hc}" stroke-width="2.6" stroke-linecap="round" opacity=".9"/>`;
  let eyes='';
  switch(f.e){
    case 0:eyes=`<circle cx="41" cy="56" r="3.2" fill="#1d1d1d"/><circle cx="59" cy="56" r="3.2" fill="#1d1d1d"/>`+br(48);break;
    case 1:eyes=`<path d="M37 57q4-5 8 0M55 57q4-5 8 0" stroke="#1d1d1d" stroke-width="2.6" fill="none" stroke-linecap="round"/>`+br(47);break;
    case 2:eyes=`<path d="M37 56h8M55 56h8" stroke="#1d1d1d" stroke-width="2.6" stroke-linecap="round"/><path d="M37 55q4 3 8 0M55 55q4 3 8 0" stroke="#1d1d1d" stroke-width="1.6" fill="none"/>`+br(50);break;
    case 3:eyes=`<circle cx="41" cy="56" r="3.2" fill="#1d1d1d"/><path d="M55 57q4-4 8 0" stroke="#1d1d1d" stroke-width="2.6" fill="none" stroke-linecap="round"/>`+br(48);break;
    case 4:eyes=`<circle cx="41" cy="56" r="5.5" fill="#fff"/><circle cx="59" cy="56" r="5.5" fill="#fff"/><circle cx="42" cy="57" r="2.8" fill="#1d1d1d"/><circle cx="60" cy="57" r="2.8" fill="#1d1d1d"/>`+br(46,-2);break;
    case 5:eyes=`<circle cx="41" cy="56" r="3.2" fill="#1d1d1d"/><circle cx="59" cy="56" r="3.2" fill="#1d1d1d"/><path d="M37 53l-2-3M40 52l-1-3M63 53l2-3M60 52l1-3" stroke="#1d1d1d" stroke-width="1.6" stroke-linecap="round"/>`+br(47);break;
    case 6:eyes=`<circle cx="41" cy="56" r="3.2" fill="#1d1d1d"/><circle cx="59" cy="56" r="3.2" fill="#1d1d1d"/>`+br(50,3);break;
    case 7:eyes=[41,59].map(x=>`<path d="M${x} 51l1.6 3.3 3.6.5-2.6 2.5.6 3.6-3.2-1.7-3.2 1.7.6-3.6-2.6-2.5 3.6-.5z" fill="#ffc531" stroke="#a87400" stroke-width=".8"/>`).join('')+br(46);break;
  }
  let mouth='';
  switch(f.m){
    case 0:mouth=`<path d="M43 70q7 6 14 0" stroke="${line}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;break;
    case 1:mouth=`<path d="M41 68h18q-1 10-9 10t-9-10z" fill="#6b1d1d"/><path d="M42 68h16v3h-16z" fill="#fff"/>`;break;
    case 2:mouth=`<ellipse cx="50" cy="72" rx="4" ry="5" fill="#6b1d1d"/>`;break;
    case 3:mouth=`<path d="M44 72q8 1 12-4" stroke="${line}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;break;
    case 4:mouth=`<path d="M42 69q8 7 16 0" stroke="${line}" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M47 72q3 8 6 0" fill="#e0567a"/>`;break;
    case 5:mouth=`<path d="M44 71h12" stroke="${line}" stroke-width="2.6" stroke-linecap="round"/>`;break;
    case 6:mouth=`<path d="M44 72q6-5 12 0" stroke="${line}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;break;
  }
  let beard='';
  const bc=f.h===0?'#4a3a30':hc;
  switch(f.b){
    case 1:beard=`<path d="M40 67q10-6 20 0q-4 3-10 1q-6 2-10-1z" fill="${bc}"/>`;break;
    case 2:beard=`<path d="M50 66q-8-2-12 2q-4 4-8 0q4 6 10 4q6-2 10-4q4 2 10 4q6 2 10-4q-4 4-8 0q-4-4-12-2z" fill="${bc}"/>`;break;
    case 3:beard=`<path d="M28 60Q30 87 50 89Q70 87 72 60Q69 75 60 73Q50 70 40 73Q31 75 28 60Z" fill="${bc}"/><path d="M41 67q9-5 18 0q-4 3-9 1q-5 2-9-1z" fill="${bc}"/><path d="M44 72q6 4 12 0" stroke="#3a1d1d" stroke-width="2" fill="none" stroke-linecap="round"/>`;break;
    case 4:beard=`<path d="M44 76q6 12 12 0q-6 3-12 0z" fill="${bc}"/><path d="M42 67q8-4 16 0" stroke="${bc}" stroke-width="3" fill="none" stroke-linecap="round"/>`;break;
    case 5:beard=`<path d="M31 66Q34 84 50 85Q66 84 69 66Q60 76 50 76Q40 76 31 66Z" fill="${bc}" opacity=".3"/>`;break;
  }
  let gl='';
  switch(f.g){
    case 1:gl=`<g stroke="#2a2a2a" stroke-width="2" fill="rgba(255,255,255,.18)"><circle cx="41" cy="56" r="7"/><circle cx="59" cy="56" r="7"/><path d="M48 56h4M34 55l-7-2M66 55l7-2" fill="none"/></g>`;break;
    case 2:gl=`<g stroke="#2a2a2a" stroke-width="2.2" fill="rgba(255,255,255,.18)"><rect x="33" y="50" width="15" height="11" rx="2"/><rect x="52" y="50" width="15" height="11" rx="2"/><path d="M48 55h4M33 54l-6-2M67 54l6-2" fill="none"/></g>`;break;
    case 3:gl=`<path d="M31 51h38v4q-1 8-9 8t-8-8h-4q0 8-8 8t-9-8z" fill="#111"/><path d="M35 53h9M56 53h9" stroke="#fff" stroke-width="1.4" opacity=".5"/>`;break;
    case 4:gl=`<g fill="#5a3a12" opacity=".85"><path d="M32 51h15q1 10-7 11q-8-1-8-11z"/><path d="M53 51h15q0 10-8 11q-8-1-7-11z"/></g><path d="M32 51h36M47 53h6" stroke="#c9a227" stroke-width="1.8"/>`;break;
    case 5:gl=[41,59].map(x=>`<path d="M${x} 47l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z" fill="#ff5fb0" stroke="#b0206e" stroke-width="1"/>`).join('')+`<path d="M47 55h6" stroke="#b0206e" stroke-width="1.6"/>`;break;
    case 6:gl=[41,59].map(x=>`<path d="M${x} 62l-7-7a4 4 0 0 1 7-5a4 4 0 0 1 7 5z" fill="#e8364f"/>`).join('')+`<path d="M48 54h4" stroke="#8a1020" stroke-width="1.6"/>`;break;
    case 7:gl=`<circle cx="59" cy="56" r="7" fill="rgba(255,255,255,.2)" stroke="#c9a227" stroke-width="2"/><path d="M64 61q4 10 0 22" stroke="#c9a227" stroke-width="1" fill="none"/>`;break;
    case 8:gl=`<path d="M29 50h42v8q0 4-4 4H33q-4 0-4-4z" fill="#19d3ff" opacity=".85"/><path d="M31 53h38" stroke="#fff" stroke-width="1.4" opacity=".7"/>`;break;
  }
  let ex='';
  switch(f.x){
    case 1:ex=`<ellipse cx="35" cy="65" rx="5" ry="3" fill="#ff6b6b" opacity=".35"/><ellipse cx="65" cy="65" rx="5" ry="3" fill="#ff6b6b" opacity=".35"/>`;break;
    case 2:ex=[[36,63],[40,65],[34,66],[64,63],[60,65],[66,66]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="1" fill="#8a4a2a" opacity=".7"/>`).join('');break;
    case 3:ex=`<circle cx="26" cy="66" r="2.6" fill="#ffd34d"/><circle cx="74" cy="66" r="2.6" fill="#ffd34d"/>`;break;
    case 4:ex=`<path d="M31 62l8 2M31 66l8 0M69 62l-8 2M69 66l-8 0" stroke="#e33" stroke-width="2" stroke-linecap="round"/>`;break;
  }
  switch(t){
    case 1:hat=`<path d="M24 46Q24 18 50 18Q76 18 76 46Z" fill="#9aa3ad"/><path d="M22 46h56v6H22z" fill="#6f7882"/><circle cx="34" cy="49" r="1.6" fill="#ddd"/><circle cx="50" cy="49" r="1.6" fill="#ddd"/><circle cx="66" cy="49" r="1.6" fill="#ddd"/><path d="M26 36Q10 30 8 10Q18 26 30 28Z" fill="#f3ead2" stroke="#b9a87e" stroke-width="1"/><path d="M74 36Q90 30 92 10Q82 26 70 28Z" fill="#f3ead2" stroke="#b9a87e" stroke-width="1"/>`;break;
    case 2:hat=`<path d="M30 40L28 18L39 28L50 14L61 28L72 18L70 40Z" fill="#f2c230" stroke="#a87b00" stroke-width="1.4"/><circle cx="50" cy="31" r="3" fill="#e0304a"/><circle cx="38" cy="34" r="2" fill="#3a8ee6"/><circle cx="62" cy="34" r="2" fill="#3a8ee6"/>`;break;
    case 3:hat=`<rect x="20" y="38" width="60" height="6" rx="3" fill="#1b1b1b"/><rect x="32" y="8" width="36" height="32" rx="2" fill="#1b1b1b"/><rect x="32" y="31" width="36" height="5" fill="#a3202e"/>`;break;
    case 4:hat=`<path d="M12 40Q50 52 88 40Q80 46 50 47Q20 46 12 40Z" fill="#8a5a2b"/><path d="M28 42Q28 16 40 20Q50 26 60 20Q72 16 72 42Q50 46 28 42Z" fill="#a06a35"/><path d="M29 38Q50 42 71 38" stroke="#5a3415" stroke-width="3" fill="none"/>`;break;
    case 5:hat=`<path d="M25 46Q24 18 50 18Q76 18 75 46Z" fill="#e2455a"/><rect x="23" y="40" width="54" height="9" rx="4" fill="#b82d42"/><circle cx="50" cy="15" r="6" fill="#fff"/>`;break;
    case 6:hat=`<path d="M26 44Q26 20 50 20Q74 20 74 44Z" fill="#2f6fd6"/><path d="M50 40Q74 38 92 46Q72 48 50 46Z" fill="#2256a8"/><circle cx="50" cy="20" r="2.4" fill="#2256a8"/>`;break;
    case 7:hat=`<path d="M36 38L50 4L64 38Z" fill="#7c4dff"/><path d="M40 28l12 4M44 18l9 3" stroke="#ffd34d" stroke-width="3"/><circle cx="50" cy="5" r="4" fill="#ff5a8a"/>`;break;
    case 8:hat=`<rect x="30" y="34" width="40" height="10" fill="#fff" stroke="#ddd"/><circle cx="34" cy="26" r="10" fill="#fff"/><circle cx="50" cy="20" r="12" fill="#fff"/><circle cx="66" cy="26" r="10" fill="#fff"/>`;break;
    case 9:hat=`<path d="M14 40Q30 18 50 22Q70 18 86 40Q68 32 50 36Q32 32 14 40Z" fill="#1d1d1d"/><circle cx="50" cy="29" r="4" fill="#fff"/><path d="M46 34l8-3M46 31l8 3" stroke="#fff" stroke-width="1.4"/>`;break;
    case 10:hat=`<path d="M18 42Q50 50 82 42Q70 38 62 36L52 2Q46 18 38 36Q28 38 18 42Z" fill="#5b2fb0"/><path d="M50 20l1.6 3.4 3.7.5-2.7 2.6.7 3.7-3.3-1.8-3.3 1.8.7-3.7-2.7-2.6 3.7-.5z" fill="#ffd34d"/>`;break;
    case 11:hat=[[28,40,'#ff6f91'],[37,34,'#ffd34d'],[50,31,'#ff6f91'],[63,34,'#8fd16a'],[72,40,'#ffd34d']].map(([x,y,c])=>`<circle cx="${x}" cy="${y}" r="6" fill="${c}"/><circle cx="${x}" cy="${y}" r="2.2" fill="#fff8d0"/>`).join('');break;
    case 12:hat=`<path d="M24 56Q22 22 50 22Q78 22 76 56" stroke="#2a2a2a" stroke-width="5" fill="none"/><rect x="17" y="50" width="11" height="18" rx="5" fill="#e83e5c"/><rect x="72" y="50" width="11" height="18" rx="5" fill="#e83e5c"/>`;break;
    case 13:hat=`<path d="M26 42Q34 14 60 14Q78 16 84 34L76 36Q72 26 62 26Q70 34 74 42Z" fill="#d42a2a"/><rect x="22" y="38" width="56" height="10" rx="5" fill="#fff"/><circle cx="82" cy="36" r="6" fill="#fff"/>`;break;
    case 14:hat=`<path d="M50 14L90 26L50 38L10 26Z" fill="#1d1d1d"/><path d="M32 32V42Q50 48 68 42V32L50 38Z" fill="#2b2b2b"/><path d="M84 28v14" stroke="#ffd34d" stroke-width="2"/><circle cx="84" cy="44" r="2.6" fill="#ffd34d"/>`;break;
    case 15:hat=`<path d="M26 44Q26 20 50 20Q74 20 74 44Z" fill="#ffd34d"/><path d="M26 44Q26 20 50 20V44Z" fill="#e33"/><path d="M50 20Q74 20 74 44H50Z" fill="#2f6fd6" opacity=".9"/><path d="M50 20V10" stroke="#444" stroke-width="2.4"/><path d="M36 9q14-6 28 0q-14 4-28 0z" fill="#2fbf71"/>`;break;
    case 16:hat=`<path d="M34 38Q30 22 20 18M24 24l-8 0M28 30l-10 4M66 38Q70 22 80 18M76 24l8 0M72 30l10 4" stroke="#8a5a2b" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="50" cy="66" r="4" fill="#e33"/>`;break;
    case 17:hat=`<path d="M26 44Q30 16 52 10Q70 6 84 22Q66 18 62 26Q74 34 74 44Z" fill="#2fa24a"/><rect x="24" y="40" width="52" height="7" rx="3" fill="#d42a2a"/><circle cx="85" cy="22" r="5" fill="#ffd34d"/>`;break;
  }
  const paper=cut?`<rect width="100" height="100" fill="url(#${id}p)" opacity=".5"/>`:'';
  const ptex=cut?`<pattern id="${id}p" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M0 6L6 0" stroke="#fff" stroke-width=".6" opacity=".25"/></pattern>`:'';
  return `<svg class="facesvg" viewBox="0 0 100 100" aria-hidden="true"><defs><clipPath id="${id}"><circle cx="50" cy="50" r="50"/></clipPath>${fx}${ptex}</defs>
<g clip-path="url(#${id})"><rect width="100" height="100" fill="${bg}"/>${paper}<g ${cut?`filter="url(#${id}c)"`:''}>${back}
<path d="M43 76h14v14h-14z" fill="${skin}"/><path d="M16 104Q18 86 38 85Q50 92 62 85Q82 86 84 104Z" fill="${dark?'#e8e1d4':'#3b4a5c'}"/>
<circle cx="27" cy="58" r="5" fill="${skin}"/><circle cx="73" cy="58" r="5" fill="${skin}"/>
${cut?`<ellipse cx="50" cy="57" rx="27" ry="24" fill="${skin}"/>`:`<ellipse cx="50" cy="56" rx="23" ry="26" fill="${skin}"/>`}
${front}${ex}${eyes}${cut?'':`<path d="M49 60q-2 5 1 6" stroke="${line}" stroke-width="1.6" fill="none" opacity=".5" stroke-linecap="round"/>`}${beard}${mouth}${gl}</g></g>${cut?`<g filter="url(#${id}c)">${hat}</g>`:hat}</svg>`;
}

// Blocky: the same choices drawn as chunky pixels on a 10 by 10 grid.
function blockySVG(f,t){
  const skin=FSKIN[f.k],hc=FHAIRC[f.c],bg=FBG[f.bg],px=[];
  const P=(x,y,c,w=1,h=1,op)=>px.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"${op?` opacity="${op}"`:''}/>`);
  const shade='rgba(0,0,0,.18)';
  P(0,0,bg,10,10);P(2,9,f.k>=4&&f.k<6?'#e8e1d4':'#3b4a5c',6,1);
  // hair behind
  if(f.h===6){P(1,3,hc,1,6);P(8,3,hc,1,6)}
  if(f.h===4){P(1,1,hc,8,2);P(1,3,hc,1,3);P(8,3,hc,1,3)}
  P(2,2,skin,6,7);P(2,8,shade,6,1);
  // hair on top
  const top=()=>{P(2,2,hc,6,1);P(2,3,hc,1,1);P(7,3,hc,1,1)};
  switch(f.h){
    case 0:break;
    case 2:P(2,2,hc,6,1,.6);break;
    case 3:top();P(2,1,hc,1,1);P(4,1,hc,2,1);P(7,1,hc,1,1);break;
    case 4:P(2,2,hc,6,1);break;
    case 5:top();P(2,4,hc,1,3);P(7,4,hc,1,3);break;
    case 6:top();P(2,4,hc,1,4);P(7,4,hc,1,4);break;
    case 7:top();P(8,3,hc,1,4);break;
    case 8:top();P(4,0,hc,2,2);break;
    case 9:P(4,0,hc,2,3);break;
    case 10:top();P(2,1,hc,1,1);P(4,1,hc,1,1);P(6,1,hc,1,1);break;
    case 11:top();P(1,4,hc,1,2);P(8,4,hc,1,2);break;
    case 12:top();P(3,1,hc,4,1);P(5,0,hc,2,1);break;
    case 13:top();P(2,3,hc,3,1);break;
    case 14:top();P(4,1,'#ff5a8a',2,1);break;
    default:top();
  }
  // eyes
  const E=(x,y,c)=>P(x,y,c);
  switch(f.e){
    case 1:E(3,4,'#1d1d1d');E(6,4,'#1d1d1d');break;
    case 2:P(3,5,'#1d1d1d',1,1,.55);P(6,5,'#1d1d1d',1,1,.55);break;
    case 3:E(3,5,'#1d1d1d');P(6,5,'#1d1d1d',1,1,.4);break;
    case 4:E(3,5,'#fff');E(6,5,'#fff');P(3.5,5,'#1d1d1d',.5,1);P(6.5,5,'#1d1d1d',.5,1);break;
    case 5:E(3,5,'#1d1d1d');E(6,5,'#1d1d1d');P(2,4,'#1d1d1d',1,1,.6);P(7,4,'#1d1d1d',1,1,.6);break;
    case 7:E(3,5,'#ffc531');E(6,5,'#ffc531');break;
    default:E(3,5,'#1d1d1d');E(6,5,'#1d1d1d');
  }
  if(f.x===1){P(2,6,'#ff6b6b',1,1,.45);P(7,6,'#ff6b6b',1,1,.45)}
  if(f.x===2){P(3,6,'#8a4a2a',1,1,.4);P(6,6,'#8a4a2a',1,1,.4)}
  if(f.x===3){P(1,6,'#ffd34d');P(8,6,'#ffd34d')}
  if(f.x===4){P(2,5,'#e33',1,2,.8);P(7,5,'#e33',1,2,.8)}
  const bc=f.h===0?'#4a3a30':hc;
  if(f.b===3){P(2,6,bc,1,3);P(7,6,bc,1,3);P(3,7,bc,4,2)}
  if(f.b===5)P(2,7,bc,6,2,.35);
  if(f.b===1||f.b===2)P(3,6,bc,4,1);
  if(f.b===2){P(2,7,bc);P(7,7,bc)}
  if(f.b===4){P(4,8,bc,2,1);P(3,6,bc,4,1,.8)}
  // mouth
  const M='#5a1a1a';
  switch(f.m){
    case 1:P(3,7,M,4,1);P(4,7,'#fff',2,1);break;
    case 2:P(4,7,M,2,1);P(4,8,M,2,.6);break;
    case 3:P(4,7,M,2,1);P(6,6.5,M,1,.5);break;
    case 4:P(3,7,M,4,1);P(4,8,'#e0567a',1,1);break;
    case 5:P(3,7.3,M,4,.5);break;
    case 6:P(4,7,M,2,.6);P(3,7.5,M,1,.5);P(6,7.5,M,1,.5);break;
    default:P(4,7,M,2,1);P(3,6.5,M,1,.5);P(6,6.5,M,1,.5);
  }
  // glasses
  const G={1:['#bfe3ff',.5,'#2a2a2a'],2:['#bfe3ff',.5,'#2a2a2a'],3:['#111',1,'#111'],4:['#5a3a12',.85,'#c9a227'],5:['#ff5fb0',1,'#b0206e'],6:['#e8364f',1,'#8a1020'],8:['#19d3ff',.85,'#19d3ff']}[f.g];
  if(G){P(3,5,G[0],1,1,G[1]);P(6,5,G[0],1,1,G[1]);P(4,5,G[2],2,.35);P(2,5,G[2],1,.35);P(7,5,G[2],1,.35);if(f.g===8)P(2,5,G[0],6,1,.85)}
  if(f.g===7){P(6,5,'#fff',1,1,.4);P(6,6,'#c9a227',.3,2)}
  // hats
  const H={
    1:()=>{P(2,1,'#9aa3ad',6,2);P(2,2,'#6f7882',6,1);P(1,0,'#f3ead2',1,2);P(8,0,'#f3ead2',1,2)},
    2:()=>{P(2,1,'#f2c230',6,1);P(2,0,'#f2c230');P(4,0,'#f2c230',2,1);P(7,0,'#f2c230');P(4,1,'#e0304a',2,1)},
    3:()=>{P(3,0,'#1b1b1b',4,2);P(3,1,'#a3202e',4,.5);P(1,2,'#1b1b1b',8,1)},
    4:()=>{P(3,1,'#a06a35',4,1);P(0,2,'#8a5a2b',10,1)},
    5:()=>{P(2,1,'#e2455a',6,2);P(4,0,'#fff',2,1)},
    6:()=>{P(2,1,'#2f6fd6',6,2);P(8,2,'#2256a8',2,1)},
    7:()=>{P(4,0,'#7c4dff',2,1);P(3,1,'#7c4dff',4,1);P(5,0,'#ff5a8a')},
    8:()=>{P(2,0,'#fff',6,3)},
    9:()=>{P(1,1,'#1d1d1d',8,2);P(4,1,'#fff',2,1)},
    10:()=>{P(4,0,'#5b2fb0',2,1);P(3,1,'#5b2fb0',4,1);P(1,2,'#5b2fb0',8,1);P(5,1,'#ffd34d')},
    11:()=>{[2,3,4,5,6,7].forEach((x,i)=>P(x,2,['#ff6f91','#ffd34d','#8fd16a'][i%3]))},
    12:()=>{P(2,1,'#2a2a2a',6,1);P(1,4,'#e83e5c',1,2);P(8,4,'#e83e5c',1,2)},
    13:()=>{P(2,0,'#d42a2a',5,2);P(2,2,'#fff',6,1);P(7,0,'#fff')},
    14:()=>{P(1,1,'#1d1d1d',8,1);P(2,2,'#2b2b2b',6,1);P(8,2,'#ffd34d',1,2)},
    15:()=>{P(2,1,'#ffd34d',6,2);P(2,1,'#e33',3,2);P(3,0,'#2fbf71',4,1)},
    16:()=>{P(1,0,'#8a5a2b',1,2);P(8,0,'#8a5a2b',1,2);P(2,1,'#8a5a2b');P(7,1,'#8a5a2b');P(4,6,'#e33',2,1)},
    17:()=>{P(5,0,'#2fa24a',3,1);P(3,1,'#2fa24a',5,1);P(2,2,'#d42a2a',6,1);P(8,0,'#ffd34d')},
  }[t];
  if(H)H();
  return `<svg class="facesvg blocky" viewBox="0 0 10 10" shape-rendering="crispEdges" aria-hidden="true">${px.join('')}</svg>`;
}
