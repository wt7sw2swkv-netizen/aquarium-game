const $=s=>document.querySelector(s), cv=$('#tank'), ctx=cv.getContext('2d');
const AREAS=window.AREAS, SPECIES=window.SPECIES, DECOR=window.DECOR;
// Fallbacks so a stale/mixed cache can never leave the bottom menu dead.
window.realIcon=window.realIcon||(()=> '');window.starIcons=window.starIcons||(r=>'');
window.speciesArt=window.speciesArt||(()=> '');window.decorIcon=window.decorIcon||(()=> '');window.tutorialArt=window.tutorialArt||(()=> '');
if(typeof palette==='undefined')window.palette=()=>({top:'#2a6a9e',mid:'#5a96bd',belly:'#eef8ff',fin:'#3a729e'});
['drawBackdropDetails','drawVisitorsReal','drawFoodReal','drawDecorReal'].forEach(k=>{if(typeof window[k]!=='function')window[k]=()=>{}});
const byId=id=>SPECIES.find(s=>s.id===id), areaById=id=>AREAS.find(a=>a.id===id);
let S; try{S=JSON.parse(localStorage.getItem('aquarium-save-v1'))}catch(e){}
if(!S||S.v!==1){S={v:1,name:'マイ水族館',coins:8000,area:'coral',owned:{},levels:{},discovered:[],decor:[],admission:800,staff:1,full:{},water:100,happy:70,visitors:0,last:Date.now(),night:false,volume:.8,muted:false,tutorial:0,pity:0,claimed:[]};
['coral-0','coral-6','pacific-10','antarctic-1','fresh-0'].forEach(id=>{S.owned[id]=1;S.discovered.push(id)});}
// Normalize older saves so a missing field cannot break a menu screen.
S=Object.assign({name:'マイ水族館',coins:8000,area:'coral',admission:800,staff:1,water:100,happy:70,visitors:0,night:false,volume:.8,muted:false,tutorial:0,pity:0},S);
['owned','levels','full'].forEach(k=>{if(!S[k]||typeof S[k]!=='object')S[k]={}});
['discovered','decor','claimed'].forEach(k=>{if(!Array.isArray(S[k]))S[k]=[]});
let cur=S.area, entities=[], foods=[], bubbles=[], showAnim=null, dragDecor=null;
// First-person state. Two modes:
//  'walk' = corridor with tanks on BOTH sides; pos = position along the corridor
//           (one unit per tank slot), lat = sideways offset (-1 left wall / +1 right wall)
//  'view' = frontal tank viewing (tap a tank in the corridor); approach = distance
//           to the glass (0 far / 1 nose to glass)
// yaw = look direction, pitch = look up/down. Joystick walks/runs; drag looks around.
let mode='walk';
let approach=.25, approachTarget=.25, yaw=0, yawTarget=0, pitch=0, pitchTarget=0, stepPhase=0, tankRect=null;
let pos=0, lat=0, velZ=0, velLat=0, velA=0, autoZ=null, runMode=false, speedNorm=0, isRunning=false, lastStep=0;
let tankQuads=[]; // screen-space tank windows in the corridor, for tap detection
let viewTrans=0,pendingTank=null; // frontal-view dolly-in transition + tapped tank highlight
const slotSide=i=>i%2===0?-1:1; // areas alternate left / right along the corridor
const joy={x:0,y:0,mag:0,active:false};
const keys=new Set();
// Unified real-life size scale (compressed, but one formula for every species):
// body length px from real length cm. e.g. clownfish 8cm~24px, capybara 120cm~81px,
// emperor penguin 115cm~80px tall, orca 700cm~179px, whale 1600cm~259px (at W=390, depth .9).
function realLengthPx(sizeCm,depth,W){const d=.74+(depth==null?.85:depth)*.36;
 return Math.max(9,Math.min(W*.94,25*Math.pow(Math.max(1,sizeCm)/10,.45)*(W/390)*d))}
let walkX=Math.max(0,AREAS.findIndex(a=>a.id===cur)), walking=0;
pos=Math.max(-.7,walkX-.45); lat=slotSide(walkX)*.30; yawTarget=slotSide(walkX)*.35;
const areaIndex=id=>AREAS.findIndex(a=>a.id===id);
// Modal + bottom-menu binding first, before any drawing/audio code can fail.
const modal=$('#modal'),body=$('#sheetBody');
function open(html){body.innerHTML=html;modal.hidden=false}function close(){modal.hidden=true}
let lastMenuTap=0,lastMenuAct='';
function menuAction(act){const now=Date.now();if(act===lastMenuAct&&now-lastMenuTap<450)return;lastMenuTap=now;lastMenuAct=act;
try{audio()}catch(e){}
const fn={gacha:gachaUI,feed:feedUI,dex:dexUI,show:showUI,decor:decorUI,manage:manageUI,photo:photoUI,settings:settingsUI}[act];
if(fn)try{fn()}catch(e){console.error(e);toast('開けなかった。もう一度押してね')}}
$('#menu').addEventListener('click',e=>{const b=e.target.closest('#menu button[data-act]');if(!b)return;e.preventDefault();menuAction(b.dataset.act)});
function setArea(id,saveIt=true){if(cur===id)return;cur=id;S.area=cur;spawn();if(window.preloadArea)preloadArea(cur);const nx=AREAS[areaIndex(cur)+1],pv=AREAS[areaIndex(cur)-1];if(nx&&window.preloadArea)preloadArea(nx.id);if(pv&&window.preloadArea)preloadArea(pv.id);if(saveIt)save();renderHead()}
const save=()=>{S.last=Date.now();localStorage.setItem('aquarium-save-v1',JSON.stringify(S));renderHead()};
const ownedList=()=>Object.keys(S.owned).filter(id=>S.owned[id]>0).map(byId).filter(Boolean);
const capacity=()=>30+S.staff*10+S.decor.length*2, totalCount=()=>Object.values(S.owned).reduce((a,b)=>a+b,0);
function toast(t){const e=$('#toast');e.textContent=t;e.style.opacity=1;setTimeout(()=>e.style.opacity=0,2200)}
function renderHead(){$('#nameBtn').innerHTML=realIcon('pencil')+'<span></span>';$('#nameBtn span').textContent=S.name;$('#coins').innerHTML=realIcon('coin')+'<span>'+Math.floor(S.coins).toLocaleString()+'</span>';$('#dayBtn').textContent=S.night?'昼':'夜';$('#soundBtn').innerHTML=realIcon(S.muted?'mute':'sound');
$('#status').innerHTML=`<span>幸福 ${Math.round(S.happy)}%｜水質 ${Math.round(S.water)}%｜来館 ${S.visitors}</span><span>図鑑 ${S.discovered.length}/143｜${totalCount()}/${capacity()}匹</span>`;
document.querySelectorAll('#areas button').forEach(b=>b.classList.toggle('on',b.dataset.id===cur));}
$('#areas').innerHTML=AREAS.map(a=>`<button data-id="${a.id}">${a.name}</button>`).join('');
document.querySelectorAll('#areas button').forEach(b=>b.onclick=()=>{const i=areaIndex(b.dataset.id);sfx(520);
 if(mode==='view'){setArea(b.dataset.id);walkX=i;approachTarget=.55;yawTarget=0}
 else{autoZ=i-.15;yawTarget=slotSide(i)*.55;toast(areaById(b.dataset.id).name+'の水槽へ歩くよ')}});
function resize(){const r=cv.parentElement.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);cv.width=r.width*d;cv.height=r.height*d;ctx.setTransform(d,0,0,d,0,0)}addEventListener('resize',resize);
// idle income
(function(){const sec=Math.min(8*3600,(Date.now()-(S.last||Date.now()))/1000),gain=Math.floor(sec/60)*(20+S.admission/40)*(1+S.decor.length*.05);if(gain>10){S.coins+=gain;setTimeout(()=>toast('放置収入 +'+gain+'コイン'),600)}})();
function spawn(){entities=[];const list=ownedList().filter(s=>s.area===cur);const a=areaById(cur);
list.forEach((sp,i)=>{const n=Math.min(S.owned[sp.id],sp.size<20?6:3);for(let k=0;k<n;k++){const depth=.25+Math.random()*.75;entities.push({sp,x:Math.random(),y:.25+Math.random()*.6,depth,dir:Math.random()<.5?-1:1,ph:Math.random()*9,mode:sp.land?'land':'water',timer:Math.random()*8})}});
if(!entities.length)entities=[];bubbles=Array.from({length:35},()=>({x:Math.random(),y:Math.random(),r:1+Math.random()*3,s:.02+Math.random()*.05}));}
spawn();if(window.preloadArea)preloadArea(cur);
// audio: synth BGM + soft murmur noise + sfx, first tap enables
let AC,master;function audio(){if(AC)return;try{AC=new(window.AudioContext||window.webkitAudioContext)();master=AC.createGain();master.gain.value=S.muted?0:S.volume;master.connect(AC.destination);
const notes=[261.6,329.6,392,493.9,392,329.6];let i=0;setInterval(()=>{if(!AC||S.muted)return;const o=AC.createOscillator(),g=AC.createGain();o.type='sine';o.frequency.value=notes[i++%notes.length];g.gain.setValueAtTime(.035,AC.currentTime);g.gain.exponentialRampToValueAtTime(.0001,AC.currentTime+2.4);o.connect(g).connect(master);o.start();o.stop(AC.currentTime+2.5)},2400);
const len=AC.sampleRate*2,buf=AC.createBuffer(1,len,AC.sampleRate),d=buf.getChannelData(0);for(let j=0;j<len;j++)d[j]=(Math.random()*2-1)*.25;
const src=AC.createBufferSource();src.buffer=buf;src.loop=true;const f=AC.createBiquadFilter();f.type='bandpass';f.frequency.value=500;const g=AC.createGain();g.gain.value=.012;src.connect(f).connect(g).connect(master);src.start();}catch(e){AC=null}}
addEventListener('pointerdown',()=>{try{audio();if(AC&&AC.state==='suspended')AC.resume()}catch(e){}},{once:false});
function sfx(fr=660,dur=.15){if(!AC||S.muted)return;const o=AC.createOscillator(),g=AC.createGain();o.frequency.value=fr;g.gain.setValueAtTime(.08,AC.currentTime);g.gain.exponentialRampToValueAtTime(.0001,AC.currentTime+dur);o.connect(g).connect(master);o.start();o.stop(AC.currentTime+dur)}
function cheer(){[523,659,784,1046].forEach((f,i)=>setTimeout(()=>sfx(f,.35),i*130))}
// drawing helpers
function rr(x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r)}
function fishShape(e,w,h,t){if(window.drawPhotoSprite&&drawPhotoSprite(e,w,h,t))return;const sp=e.sp,p=palette(sp),depth=e.depth||.75;
ctx.save();ctx.scale(e.dir,1);const wag=Math.sin(t*4.2+e.ph),wag2=Math.sin(t*4.2+e.ph-1.1);
const grad=bodyGrad(p,h,depth);
function bodyPath(hh,pointed=0){ctx.beginPath();
 ctx.moveTo(w*.58,0);
 ctx.bezierCurveTo(w*.42,-hh*.52,w*.05,-hh*.62,-w*.28,-hh*.46);
 ctx.bezierCurveTo(-w*.48,-hh*.32,-w*.56,-hh*.10,-w*.56,wag2*hh*.05);
 ctx.bezierCurveTo(-w*.56,hh*.14,-w*.44,hh*.38,-w*.20,hh*.50);
 ctx.bezierCurveTo(w*.08,hh*.62,w*.42,hh*.44,w*.58,0);ctx.closePath()}
function shadeBody(hh){ // top light, belly shade, rim light -> thickness
 ctx.save();bodyPath(hh);ctx.clip();
 let g=ctx.createLinearGradient(0,-hh*.65,0,hh*.65);
 g.addColorStop(0,'rgba(255,255,255,.42)');g.addColorStop(.28,'rgba(255,255,255,.06)');
 g.addColorStop(.62,'rgba(0,20,40,.10)');g.addColorStop(1,'rgba(0,15,35,.38)');
 ctx.fillStyle=g;ctx.fillRect(-w*.65,-hh*.7,w*1.35,hh*1.4);
 g=ctx.createRadialGradient(w*.18,-hh*.34,2,w*.05,0,w*.72);
 g.addColorStop(0,'rgba(255,255,255,.38)');g.addColorStop(.45,'rgba(255,255,255,0)');
 ctx.fillStyle=g;ctx.fillRect(-w*.65,-hh*.7,w*1.35,hh*1.4);
 ctx.strokeStyle='rgba(255,255,255,.55)';ctx.lineWidth=Math.max(1,h*.035);
 ctx.beginPath();ctx.moveTo(w*.50,-hh*.16);ctx.bezierCurveTo(w*.30,-hh*.50,-w*.05,-hh*.58,-w*.34,-hh*.40);ctx.stroke();
 ctx.restore()}
if(sp.type==='penguin'){const swim=e.mode==='water';ctx.rotate(swim?-.12:Math.sin(t*6+e.ph)*.045);
 // flipper behind
 finShape(-w*.08,-h*.05,w*.62,h*.30,swim?.55:1.15,depthTint(p.top,depth),.95);
 ctx.fillStyle=grad;ctx.beginPath();ctx.ellipse(0,0,swim?w*.62:w*.36,swim?h*.30:h*.60,swim?-.08:0,0,7);ctx.fill();
 ctx.save();ctx.beginPath();ctx.ellipse(0,0,swim?w*.62:w*.36,swim?h*.30:h*.60,swim?-.08:0,0,7);ctx.clip();
 let g=ctx.createLinearGradient(0,-h*.65,0,h*.65);g.addColorStop(0,'rgba(255,255,255,.34)');g.addColorStop(.55,'rgba(255,255,255,0)');g.addColorStop(1,'rgba(0,0,0,.34)');
 ctx.fillStyle=g;ctx.fillRect(-w,-h,w*2,h*2);fur(w*1.1,h*1.15,p,34);ctx.restore();
 ctx.fillStyle='#ffffff';ctx.beginPath();ctx.ellipse(swim?w*.10:w*.04,swim?h*.07:h*.10,swim?w*.44:w*.23,swim?h*.20:h*.43,swim?-.08:0,0,7);ctx.fill();
 ctx.fillStyle='rgba(180,205,225,.55)';ctx.beginPath();ctx.ellipse(swim?w*.10:w*.04,swim?h*.16:h*.34,swim?w*.40:w*.20,swim?h*.10:h*.20,0,0,7);ctx.fill();
 finShape(swim?-w*.05:-w*.30,swim?h*.02:-h*.08,w*.58,h*.26,swim?.75:1.25,depthTint(p.mid,depth),.98);
 const hx=swim?w*.55:w*.20,hy=swim?-h*.10:-h*.50;
 ctx.fillStyle=grad;ctx.beginPath();ctx.arc(hx,hy,h*.20,0,7);ctx.fill();
 ctx.fillStyle='#f59e0b';ctx.beginPath();ctx.moveTo(hx+h*.16,hy-h*.02);ctx.lineTo(hx+h*.38,hy+h*.05);ctx.lineTo(hx+h*.15,hy+h*.11);ctx.closePath();ctx.fill();
 if(/コウテイ|キング/.test(sp.name)){ctx.fillStyle='#f6c453';ctx.beginPath();ctx.ellipse(hx-h*.10,hy+h*.13,h*.11,h*.17,.4,0,7);ctx.fill()}
 eye(hx+h*.06,hy-h*.05,Math.max(2,h*.045));
 if(!swim){ctx.fillStyle='#e8871e';ctx.beginPath();ctx.ellipse(-w*.20,h*.62,w*.20,h*.055,0,0,7);ctx.ellipse(w*.18,h*.62,w*.20,h*.055,0,0,7);ctx.fill()}}
else if(['seal','otter','capybara','bear','fox'].includes(sp.type)){
 const swim=e.mode==='water';
 // tail / hind flipper
 finShape(-w*.48,h*.08,w*.42,h*.30,.45+wag*.12,depthTint(p.fin,depth),.95);
 ctx.fillStyle=grad;ctx.beginPath();ctx.ellipse(0,0,w*.58,h*.40,swim?-.05:0,0,7);ctx.fill();
 ctx.save();ctx.beginPath();ctx.ellipse(0,0,w*.58,h*.40,0,0,7);ctx.clip();
 let g=ctx.createLinearGradient(0,-h*.5,0,h*.5);g.addColorStop(0,'rgba(255,255,255,.36)');g.addColorStop(.6,'rgba(255,255,255,0)');g.addColorStop(1,'rgba(0,0,0,.32)');
 ctx.fillStyle=g;ctx.fillRect(-w,-h,w*2,h*2);fur(w*1.15,h*.85,p,sp.type==='bear'||sp.type==='fox'?64:44);
 if(p.pattern==='spots')patternDraw(w,h,p,sp);ctx.restore();
 // front leg / flipper
 finShape(w*.18,h*.22,w*.40,h*.24,.85+wag*.15,depthTint(p.mid,depth),.97);
 if(sp.type==='capybara'&&e.mode==='land'){ctx.fillStyle=depthTint(p.mid,depth);
  rr(-w*.38,h*.28,w*.13,h*.42,5);ctx.fill();rr(w*.22,h*.28,w*.13,h*.42,5);ctx.fill();
  ctx.fillStyle='rgba(0,0,0,.25)';ctx.fillRect(-w*.38,h*.62,w*.13,h*.08);ctx.fillRect(w*.22,h*.62,w*.13,h*.08)}
 if(sp.type==='otter'&&swim){ctx.fillStyle=depthTint(p.belly,depth);ctx.beginPath();ctx.ellipse(w*.02,h*.16,w*.40,h*.20,0,0,7);ctx.fill()}
 // head
 const hx=w*.54,hy=-h*.22;ctx.fillStyle=grad;ctx.beginPath();ctx.arc(hx,hy,h*.34,0,7);ctx.fill();
 ctx.fillStyle=depthTint(p.belly,depth);ctx.beginPath();ctx.ellipse(hx+h*.20,hy+h*.12,h*.22,h*.16,0,0,7);ctx.fill();
 if(sp.type==='bear'||sp.type==='fox'||sp.type==='capybara'){ctx.fillStyle=depthTint(p.mid,depth);
  ctx.beginPath();ctx.arc(hx-h*.14,hy-h*.30,h*.11,0,7);ctx.arc(hx+h*.16,hy-h*.30,h*.11,0,7);ctx.fill();
  ctx.fillStyle='rgba(90,60,50,.65)';ctx.beginPath();ctx.arc(hx-h*.14,hy-h*.30,h*.055,0,7);ctx.arc(hx+h*.16,hy-h*.30,h*.055,0,7);ctx.fill()}
 if(/セイウチ/.test(sp.name)){ctx.fillStyle='#fff8ea';ctx.beginPath();ctx.moveTo(hx+h*.18,hy+h*.18);ctx.lineTo(hx+h*.24,hy+h*.62);ctx.lineTo(hx+h*.30,hy+h*.18);ctx.fill();
  ctx.beginPath();ctx.moveTo(hx+h*.02,hy+h*.20);ctx.lineTo(hx+h*.07,hy+h*.55);ctx.lineTo(hx+h*.13,hy+h*.20);ctx.fill()}
 ctx.fillStyle='#1c2228';ctx.beginPath();ctx.ellipse(hx+h*.34,hy+h*.06,h*.07,h*.05,0,0,7);ctx.fill();
 eye(hx+h*.10,hy-h*.10,Math.max(2,h*.05));
 ctx.strokeStyle='rgba(40,30,25,.55)';ctx.lineWidth=1;
 for(let i=-1;i<=1;i++){ctx.beginPath();ctx.moveTo(hx+h*.30,hy+h*.14+i*2);ctx.lineTo(hx+h*.58,hy+h*.10+i*h*.07);ctx.stroke()}}
else if(sp.type==='jelly'){const pulse=1+Math.sin(t*2.6+e.ph)*.07;ctx.scale(pulse,2-pulse>0?1/Math.sqrt(pulse):1);
 const g=ctx.createRadialGradient(-w*.12,-h*.28,3,0,0,w*.52);
 g.addColorStop(0,'rgba(255,255,255,.92)');g.addColorStop(.35,depthTint(p.mid,depth));g.addColorStop(1,depthTint(p.top,depth));
 ctx.globalAlpha=.88;ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,w*.44,Math.PI,0);
 ctx.quadraticCurveTo(w*.30,h*.16,0,h*.10);ctx.quadraticCurveTo(-w*.30,h*.16,-w*.44,0);ctx.fill();
 ctx.globalAlpha=.5;ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.beginPath();ctx.arc(-w*.08,-h*.06,w*.30,Math.PI*1.12,Math.PI*1.62);ctx.stroke();
 ctx.globalAlpha=.78;ctx.strokeStyle=depthTint(p.mid,depth);ctx.lineCap='round';
 for(let i=-3;i<=3;i++){ctx.lineWidth=Math.max(2,w*.035);ctx.beginPath();ctx.moveTo(i*w*.11,h*.08);
  ctx.bezierCurveTo(i*w*.13+wag*h*.16,h*.38,i*w*.08-wag*h*.12,h*.62,i*w*.12+wag*h*.18,h*.92);ctx.stroke()}
 ctx.globalAlpha=.55;ctx.strokeStyle='#fff';ctx.lineWidth=1.2;
 for(let i=-2;i<=2;i++){ctx.beginPath();ctx.moveTo(i*w*.11,h*.10);ctx.quadraticCurveTo(i*w*.14+wag*h*.14,h*.5,i*w*.10,h*.88);ctx.stroke()}
 ctx.globalAlpha=1}
else if(sp.type==='turtle'){
 finShape(-w*.34,h*.24,w*.42,h*.26,2.55+wag*.2,depthTint('#7fbf6a',depth),.95);
 finShape(w*.30,h*.26,w*.48,h*.28,.65-wag*.2,depthTint('#7fbf6a',depth),.97);
 const g=ctx.createRadialGradient(-w*.16,-h*.30,4,0,0,w*.62);
 g.addColorStop(0,depthTint('#8fd07a',depth));g.addColorStop(.55,depthTint(p.mid,depth));g.addColorStop(1,depthTint(p.top,depth));
 ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(0,0,w*.56,h*.44,0,0,7);ctx.fill();
 ctx.save();ctx.beginPath();ctx.ellipse(0,0,w*.56,h*.44,0,0,7);ctx.clip();
 ctx.strokeStyle='rgba(24,64,30,.72)';ctx.lineWidth=Math.max(1.4,h*.035);
 for(let i=-2;i<=2;i++){ctx.beginPath();ctx.ellipse(i*w*.20,0,w*.13,h*.34,0,0,7);ctx.stroke()}
 ctx.beginPath();ctx.ellipse(0,0,w*.50,h*.20,0,0,7);ctx.stroke();
 let lg=ctx.createLinearGradient(0,-h*.5,0,h*.5);lg.addColorStop(0,'rgba(255,255,255,.42)');lg.addColorStop(.6,'rgba(255,255,255,0)');lg.addColorStop(1,'rgba(0,0,0,.34)');
 ctx.fillStyle=lg;ctx.fillRect(-w,-h,w*2,h*2);ctx.restore();
 ctx.fillStyle=depthTint('#8fc47a',depth);ctx.beginPath();ctx.arc(w*.62,-h*.04,h*.20,0,7);ctx.fill();
 eye(w*.68,-h*.10,Math.max(2,h*.045))}
else if(sp.type==='octopus'||sp.type==='squid'){
 ctx.strokeStyle=depthTint(p.mid,depth);ctx.lineCap='round';
 for(let i=-3;i<=3;i++){ctx.lineWidth=Math.max(3,w*.075);ctx.beginPath();ctx.moveTo(i*w*.08,h*.22);
  ctx.bezierCurveTo(i*w*.15+wag*h*.14,h*.48,i*w*.05-wag*h*.10,h*.68,i*w*.17+wag*h*.16,h*.88);ctx.stroke();
  ctx.strokeStyle='rgba(255,255,255,.5)';ctx.lineWidth=1.3;ctx.beginPath();ctx.moveTo(i*w*.08,h*.24);
  ctx.quadraticCurveTo(i*w*.13+wag*h*.12,h*.52,i*w*.15,h*.84);ctx.stroke();ctx.strokeStyle=depthTint(p.mid,depth)}
 const g=ctx.createRadialGradient(-w*.14,-h*.42,4,0,-h*.12,w*.55);
 g.addColorStop(0,depthTint(p.belly,depth));g.addColorStop(.5,depthTint(p.mid,depth));g.addColorStop(1,depthTint(p.top,depth));
 ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(0,-h*.16,w*.38,h*.48,0,0,7);ctx.fill();
 ctx.save();ctx.beginPath();ctx.ellipse(0,-h*.16,w*.38,h*.48,0,0,7);ctx.clip();patternDraw(w,h,p,sp);
 let lg=ctx.createLinearGradient(0,-h*.65,0,h*.35);lg.addColorStop(0,'rgba(255,255,255,.4)');lg.addColorStop(1,'rgba(0,0,0,.3)');
 ctx.fillStyle=lg;ctx.fillRect(-w,-h,w*2,h*1.4);ctx.restore();
 eye(w*.16,-h*.18,Math.max(2.4,h*.06))}
else if(sp.type==='garden_eel'){const sway=Math.sin(t*1.8+e.ph)*w*.16;
 const g=ctx.createLinearGradient(-w*.1,0,w*.1,0);g.addColorStop(0,depthTint(p.top,depth));g.addColorStop(.5,depthTint(p.belly,depth));g.addColorStop(1,depthTint(p.top,depth));
 ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(-w*.09,0);ctx.quadraticCurveTo(-w*.10+sway*.4,-h*.55,sway-w*.07,-h*.92);
 ctx.quadraticCurveTo(sway,-h*1.0,sway+w*.09,-h*.92);ctx.quadraticCurveTo(w*.10+sway*.4,-h*.5,w*.09,0);ctx.closePath();ctx.fill();
 ctx.fillStyle='rgba(120,84,40,.75)';[-.68,-.42,-.18].forEach(fy=>ctx.fillRect(-w*.085+sway*Math.abs(fy),h*fy,w*.17,h*.055));
 eye(sway+w*.025,-h*.86,Math.max(1.8,h*.035))}
else if(sp.type==='ray'){const flap=Math.sin(t*2.4+e.ph)*h*.30;
 const g=ctx.createRadialGradient(0,-h*.2,4,0,0,w*.72);
 g.addColorStop(0,depthTint(p.mid,depth));g.addColorStop(.65,depthTint(p.top,depth));g.addColorStop(1,depthTint(p.top,depth));
 ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(w*.58,0);
 ctx.bezierCurveTo(w*.28,-h*.42-flap,-w*.18,-h*.58-flap,-w*.62,-h*.10-flap*.4);
 ctx.bezierCurveTo(-w*.30,h*.10,-w*.05,h*.30,w*.22,h*.34);
 ctx.bezierCurveTo(w*.42,h*.30,w*.54,h*.14,w*.58,0);ctx.fill();
 ctx.fillStyle='rgba(255,255,255,.30)';ctx.beginPath();ctx.ellipse(w*.08,-h*.10-flap*.35,w*.38,h*.16,-.08,0,7);ctx.fill();
 ctx.strokeStyle=depthTint(p.top,depth);ctx.lineWidth=Math.max(2,h*.05);ctx.lineCap='round';
 ctx.beginPath();ctx.moveTo(-w*.58,-flap*.3);ctx.bezierCurveTo(-w*.88,wag*h*.2,-w*1.05,h*.22,-w*1.28,h*.42+wag*h*.12);ctx.stroke();
 eye(w*.40,-h*.10,Math.max(2,h*.05))}
else if(sp.type==='seahorse'||sp.type==='puffer'||sp.type==='angler'||sp.type==='isopod'||sp.type==='star'||sp.type==='urchin'||sp.type==='cucumber'||sp.type==='sponge'||sp.type==='tunicate'||sp.type==='shrimp'||sp.type==='lobster'||sp.type==='salamander'||sp.type==='bird'){
 if(sp.type==='seahorse'){ctx.strokeStyle=depthTint(p.mid,depth);ctx.lineCap='round';ctx.lineWidth=w*.20;
  ctx.beginPath();ctx.moveTo(w*.10,-h*.52);ctx.bezierCurveTo(-w*.28,-h*.30,-w*.30,h*.18,w*.02,h*.34);
  ctx.bezierCurveTo(w*.34,h*.48,w*.30,h*.78,-w*.02,h*.76);ctx.stroke();
  ctx.strokeStyle='rgba(255,255,255,.45)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(w*.02,-h*.48);ctx.quadraticCurveTo(-w*.24,-h*.1,-w*.08,h*.3);ctx.stroke();
  finShape(-w*.18,-h*.05,w*.42,h*.30,2.8+wag*.4,depthTint(p.fin,depth),.55);
  ctx.fillStyle=depthTint(p.mid,depth);ctx.beginPath();ctx.ellipse(w*.22,-h*.56,w*.24,h*.17,-.25,0,7);ctx.fill();
  rr(w*.38,-h*.62,w*.30,h*.10,5);ctx.fill();eye(w*.24,-h*.60,Math.max(2,h*.05))}
 else if(sp.type==='puffer'){const g=ctx.createRadialGradient(-w*.16,-h*.3,4,0,0,w*.6);
  g.addColorStop(0,depthTint(p.belly,depth));g.addColorStop(.6,depthTint(p.mid,depth));g.addColorStop(1,depthTint(p.top,depth));
  ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,w*.48,0,7);ctx.fill();
  ctx.strokeStyle=depthTint(p.top,depth);ctx.lineWidth=1.6;
  for(let i=0;i<34;i++){const ang=i/34*Math.PI*2,r1=w*.46,r2=w*.56;
   ctx.beginPath();ctx.moveTo(Math.cos(ang)*r1,Math.sin(ang)*r1);ctx.lineTo(Math.cos(ang)*r2,Math.sin(ang)*r2);ctx.stroke()}
  finShape(-w*.42,0,w*.34,h*.30,3.0+wag*.3,depthTint(p.fin,depth),.6);
  eye(w*.28,-h*.16,Math.max(2.4,h*.06));
  ctx.fillStyle='rgba(120,70,30,.8)';ctx.beginPath();ctx.ellipse(w*.46,h*.08,w*.07,h*.05,0,0,7);ctx.fill()}
 else if(sp.type==='angler'){bodyPath(h*1.05);ctx.fillStyle=grad;ctx.fill();shadeBody(h*1.05);
  ctx.save();bodyPath(h*1.05);ctx.clip();scales(w,h,p,depth);patternDraw(w,h,p,sp);ctx.restore();
  finShape(-w*.48,0,w*.40,h*.52,3.05+wag*.25,depthTint(p.fin,depth),.65);
  ctx.strokeStyle=depthTint(p.top,depth);ctx.lineWidth=2.4;ctx.beginPath();ctx.moveTo(w*.28,-h*.48);
  ctx.quadraticCurveTo(w*.48,-h*.86,w*.72,-h*.72+Math.sin(t*3+e.ph)*3);ctx.stroke();
  const glow=ctx.createRadialGradient(w*.74,-h*.70,1,w*.74,-h*.70,20);
  glow.addColorStop(0,'rgba(255,255,210,.98)');glow.addColorStop(.35,'rgba(160,230,255,.75)');glow.addColorStop(1,'rgba(120,200,255,0)');
  ctx.fillStyle=glow;ctx.beginPath();ctx.arc(w*.74,-h*.70,20,0,7);ctx.fill();
  ctx.fillStyle='#fff';for(let i=0;i<7;i++){ctx.beginPath();ctx.moveTo(w*(.30+i*.045),h*.20);ctx.lineTo(w*(.325+i*.045),h*.34);ctx.lineTo(w*(.35+i*.045),h*.20);ctx.fill()}
  eye(w*.34,-h*.18,Math.max(2,h*.05))}
 else if(sp.type==='shrimp'||sp.type==='lobster'){ctx.strokeStyle=depthTint(p.mid,depth);ctx.lineCap='round';
  for(let i=0;i<5;i++){ctx.lineWidth=Math.max(2.4,w*.055);ctx.beginPath();ctx.moveTo(w*(.22-i*.13),h*.18);
   ctx.quadraticCurveTo(w*(.10-i*.13),h*.48,w*(-.02-i*.10),h*.66+Math.sin(t*5+i)*2);ctx.stroke()}
  const g=ctx.createLinearGradient(0,-h*.45,0,h*.45);g.addColorStop(0,depthTint(p.belly,depth));g.addColorStop(.5,depthTint(p.mid,depth));g.addColorStop(1,depthTint(p.top,depth));
  ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(-w*.05,0,w*.58,h*.34,-.12,0,7);ctx.fill();
  ctx.strokeStyle='rgba(110,30,18,.65)';ctx.lineWidth=2;
  for(let i=-3;i<=3;i++){ctx.beginPath();ctx.ellipse(i*w*.14,0,w*.07,h*.32,-.12,0,7);ctx.stroke()}
  finShape(-w*.52,0,w*.36,h*.44,3.05+wag*.25,depthTint(p.fin,depth),.8);
  ctx.strokeStyle=depthTint(p.top,depth);ctx.lineWidth=1.8;
  ctx.beginPath();ctx.moveTo(w*.48,-h*.16);ctx.quadraticCurveTo(w*.86,-h*.52,w*1.05,-h*.34);ctx.stroke();
  ctx.beginPath();ctx.moveTo(w*.48,-h*.08);ctx.quadraticCurveTo(w*.82,h*.02,w*1.0,h*.26);ctx.stroke();
  if(sp.type==='lobster'){ctx.fillStyle=depthTint(p.mid,depth);
   ctx.beginPath();ctx.ellipse(w*.66,-h*.28,w*.20,h*.13,-.5,0,7);ctx.fill();
   ctx.beginPath();ctx.ellipse(w*.62,h*.30,w*.17,h*.11,.5,0,7);ctx.fill()}
  eye(w*.42,-h*.18,Math.max(2,h*.05))}
 else if(sp.type==='star'){const g=ctx.createRadialGradient(-w*.1,-h*.16,3,0,0,w*.58);
  g.addColorStop(0,depthTint(p.belly,depth));g.addColorStop(.6,depthTint(p.mid,depth));g.addColorStop(1,depthTint(p.top,depth));
  ctx.fillStyle=g;ctx.beginPath();
  for(let i=0;i<10;i++){const ang=-Math.PI/2+i*Math.PI/5,r=i%2?w*.24:w*.56;
   const x=Math.cos(ang)*r,y=Math.sin(ang)*r*.82;i?ctx.lineTo(x,y):ctx.moveTo(x,y)}
  ctx.closePath();ctx.fill();ctx.fillStyle='rgba(255,255,255,.55)';
  for(let i=0;i<22;i++){ctx.beginPath();ctx.arc(((i*37)%80-40)/100*w,((i*29)%64-32)/100*h,1.7,0,7);ctx.fill()}}
 else if(sp.type==='urchin'){const g=ctx.createRadialGradient(-w*.12,-h*.2,3,0,0,w*.5);
  g.addColorStop(0,'#4a5866');g.addColorStop(1,'#10161e');ctx.fillStyle=g;
  ctx.beginPath();ctx.arc(0,0,w*.36,0,7);ctx.fill();ctx.strokeStyle='#1c262f';ctx.lineWidth=1.7;
  for(let i=0;i<44;i++){const ang=i/44*Math.PI*2;
   ctx.beginPath();ctx.moveTo(Math.cos(ang)*w*.34,Math.sin(ang)*w*.34);
   ctx.lineTo(Math.cos(ang)*w*.58,Math.sin(ang)*w*.58);ctx.stroke()}}
 else if(sp.type==='salamander'){ctx.strokeStyle=depthTint(p.mid,depth);ctx.lineCap='round';ctx.lineWidth=h*.30;
  ctx.beginPath();ctx.moveTo(w*.48,-h*.05);ctx.bezierCurveTo(w*.05,-h*.22,-w*.35,h*.08,-w*.78,h*.28+wag*h*.10);ctx.stroke();
  ctx.strokeStyle='rgba(255,255,255,.35)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(w*.42,-h*.16);ctx.quadraticCurveTo(0,-h*.30,-w*.5,h*.10);ctx.stroke();
  ctx.fillStyle=depthTint(p.mid,depth);[[-.28,.24],[.28,.24]].forEach(([fx,fy])=>{ctx.beginPath();ctx.ellipse(w*fx,h*fy,w*.16,h*.09,.5,0,7);ctx.fill()});
  ctx.beginPath();ctx.arc(w*.52,-h*.08,h*.24,0,7);ctx.fill();eye(w*.60,-h*.16,Math.max(2,h*.05))}
 else if(sp.type==='bird'){finShape(-w*.10,-h*.05,w*.72,h*.34,2.75+wag*.35,depthTint(p.fin,depth),.96);
  ctx.fillStyle=grad;ctx.beginPath();ctx.ellipse(0,0,w*.54,h*.38,-.12,0,7);ctx.fill();
  ctx.save();ctx.beginPath();ctx.ellipse(0,0,w*.54,h*.38,-.12,0,7);ctx.clip();fur(w,h*.8,p,30);ctx.restore();
  ctx.beginPath();ctx.arc(w*.52,-h*.34,h*.25,0,7);ctx.fill();
  ctx.fillStyle='#e8a83a';ctx.beginPath();ctx.moveTo(w*.68,-h*.36);ctx.lineTo(w*.96,-h*.28);ctx.lineTo(w*.68,-h*.20);ctx.closePath();ctx.fill();
  eye(w*.58,-h*.40,Math.max(2,h*.05))}
 else{ // cucumber / sponge / tunicate
  const g=ctx.createRadialGradient(-w*.14,-h*.3,3,0,0,w*.6);
  g.addColorStop(0,depthTint(p.belly,depth));g.addColorStop(.6,depthTint(p.mid,depth));g.addColorStop(1,depthTint(p.top,depth));
  ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(0,0,w*.52,h*.42,0,0,7);ctx.fill();
  ctx.fillStyle='rgba(90,60,80,.35)';
  for(let i=0;i<18;i++){ctx.beginPath();ctx.arc(((i*41)%84-42)/100*w,((i*31)%62-31)/100*h,2+((i*7)%4),0,7);ctx.fill()}
  ctx.fillStyle='rgba(255,255,255,.4)';ctx.beginPath();ctx.ellipse(-w*.16,-h*.20,w*.26,h*.12,-.3,0,7);ctx.fill()}}
else{ // fish / shark / whale / dolphin / orca / eel / discus
 const eel=sp.type==='eel',discus=sp.type==='discus';
 const hh=discus?h*1.55:eel?h*.62:h;
 const bend=wag*h*.10;
 // tail fin (translucent, rays, undulating)
 ctx.save();ctx.translate(-w*.50,bend*.55);ctx.rotate(wag*.22);
 const tg=ctx.createLinearGradient(0,0,-w*.42,0);
 tg.addColorStop(0,depthTint(p.fin,depth));tg.addColorStop(1,depthTint(p.belly,depth));
 ctx.globalAlpha=.78;ctx.fillStyle=tg;ctx.beginPath();ctx.moveTo(0,0);
 ctx.bezierCurveTo(-w*.20,-hh*.30,-w*.34,-hh*.52,-w*.44,-hh*.58);
 ctx.bezierCurveTo(-w*.34,-hh*.18,-w*.34,hh*.18,-w*.44,hh*.58);
 ctx.bezierCurveTo(-w*.30,hh*.42,-w*.16,hh*.18,0,0);ctx.fill();
 ctx.globalAlpha=.5;ctx.strokeStyle='rgba(255,255,255,.75)';ctx.lineWidth=1.1;
 for(let i=-3;i<=3;i++){ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(-w*.24,i*hh*.11,-w*.42,i*hh*.16);ctx.stroke()}
 ctx.restore();
 // dorsal fin
 if(!eel)finShape(-w*.12,-hh*.42,w*.46,hh*.42,-2.75+wag*.06,depthTint(p.fin,depth),.66);
 if(sp.type==='shark'||sp.type==='orca'||sp.type==='dolphin'){
  ctx.fillStyle=depthTint(p.top,depth);ctx.beginPath();ctx.moveTo(-w*.08,-hh*.42);
  ctx.quadraticCurveTo(w*.02,-hh*.86,w*.16,-hh*.88);ctx.quadraticCurveTo(w*.20,-hh*.60,w*.28,-hh*.40);ctx.closePath();ctx.fill();
  ctx.fillStyle='rgba(255,255,255,.28)';ctx.beginPath();ctx.moveTo(-w*.02,-hh*.48);ctx.quadraticCurveTo(w*.06,-hh*.78,w*.15,-hh*.84);ctx.quadraticCurveTo(w*.10,-hh*.60,w*.14,-hh*.46);ctx.fill()}
 // body with undulation offset
 ctx.save();ctx.translate(0,bend*.18);ctx.rotate(wag*.035);
 bodyPath(hh);ctx.fillStyle=grad;ctx.fill();
 ctx.save();bodyPath(hh);ctx.clip();
 if(!['whale','dolphin','orca'].includes(sp.type))scales(w,hh,p,depth);
 patternDraw(w,hh,p,sp);
 // lateral line
 ctx.strokeStyle='rgba(30,60,80,.35)';ctx.lineWidth=Math.max(1,h*.028);
 ctx.beginPath();ctx.moveTo(-w*.50,hh*.02);ctx.bezierCurveTo(-w*.15,-hh*.05,w*.18,-hh*.04,w*.44,-hh*.02);ctx.stroke();
 ctx.strokeStyle='rgba(255,255,255,.4)';ctx.lineWidth=1;
 ctx.beginPath();ctx.moveTo(-w*.50,-hh*.015);ctx.bezierCurveTo(-w*.15,-hh*.085,w*.18,-hh*.075,w*.44,-hh*.055);ctx.stroke();
 ctx.restore();
 shadeBody(hh);
 // gill curve + mouth
 ctx.strokeStyle='rgba(25,50,70,.55)';ctx.lineWidth=Math.max(1.2,h*.04);
 ctx.beginPath();ctx.arc(w*.30,0,hh*.34,-1.05,1.05);ctx.stroke();
 ctx.strokeStyle='rgba(255,255,255,.4)';ctx.lineWidth=1;
 ctx.beginPath();ctx.arc(w*.325,0,hh*.34,-1.0,1.0);ctx.stroke();
 ctx.strokeStyle='rgba(25,45,65,.7)';ctx.lineWidth=Math.max(1.1,h*.035);
 ctx.beginPath();ctx.moveTo(w*.56,hh*.05);ctx.quadraticCurveTo(w*.50,hh*.12,w*.43,hh*.11);ctx.stroke();
 if(sp.type==='shark'){ctx.fillStyle='#fff';
  for(let i=0;i<6;i++){ctx.beginPath();ctx.moveTo(w*(.38+i*.032),hh*.13);ctx.lineTo(w*(.395+i*.032),hh*.22);ctx.lineTo(w*(.41+i*.032),hh*.13);ctx.fill()}}
 if(/ジンベエ|マンタ/.test(sp.name)){ctx.strokeStyle='rgba(25,50,70,.5)';
  for(let i=0;i<4;i++){ctx.beginPath();ctx.arc(w*(.18-i*.07),hh*.10,hh*.20,-.7,.9);ctx.stroke()}}
 eye(w*.38,-hh*.14,Math.max(2.2,h*.062));
 ctx.restore();
 // pectoral fin in front, translucent, flapping
 finShape(w*.16,hh*.18,w*.42,hh*.34,.72+Math.sin(t*5+e.ph)*.28,depthTint(p.fin,depth),.58);
 if(sp.type==='whale'||sp.type==='dolphin'||sp.type==='orca')
  finShape(-w*.42,hh*.30,w*.40,hh*.30,2.65+wag*.18,depthTint(p.top,depth),.92);
}
ctx.restore()}

let lastT=0;
const lerp=(x,y,f)=>x+(y-x)*f, clamp01=v=>Math.max(0,Math.min(1,v));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// soft footstep on the hall floor; quicker + firmer when running
function footstep(run){if(!AC||S.muted)return;try{const o=AC.createOscillator(),g=AC.createGain();
 o.type='sine';o.frequency.setValueAtTime(run?96:82,AC.currentTime);
 o.frequency.exponentialRampToValueAtTime(48,AC.currentTime+.09);
 g.gain.setValueAtTime(run?.055:.034,AC.currentTime);
 g.gain.exponentialRampToValueAtTime(.0001,AC.currentTime+.11);
 o.connect(g).connect(master);o.start();o.stop(AC.currentTime+.12)}catch(e){}}
// Walk / run movement. Joystick up = forward along the corridor, left/right =
// step toward the tank on that side. Push the stick fully (or toggle 走る, or
// hold Shift) to run. In frontal view the stick moves you to/from the glass.
function updateMovement(dt){
 let ix=joy.x, iy=joy.y;
 if(keys.has('arrowleft')||keys.has('a'))ix-=1;
 if(keys.has('arrowright')||keys.has('d'))ix+=1;
 if(keys.has('arrowup')||keys.has('w'))iy-=1;
 if(keys.has('arrowdown')||keys.has('s'))iy+=1;
 const mag=Math.min(1,Math.hypot(ix,iy));
 if(mag>0){const h=Math.hypot(ix,iy);ix/=h;iy/=h;autoZ=null}
 isRunning=runMode||mag>.92||keys.has('shift');
 const accel=Math.min(1,dt*(isRunning?4.2:6));
 if(mode==='walk'){
  let dz=-iy*(isRunning?1.45:.58)*Math.max(mag,.0), dl=ix*(isRunning?1.7:.95)*Math.max(mag,.0);
  if(autoZ!=null){const d=autoZ-pos;
   if(Math.abs(d)<.04){autoZ=null;dz=0}else dz=clamp(d*1.6,-1,1)*(isRunning?1.45:.58)}
  velZ+=(dz-velZ)*accel; velLat+=(dl-velLat)*accel;
  pos=clamp(pos+velZ*dt,-.85,AREAS.length-.15);
  lat=clamp(lat+velLat*dt,-.84,.84);
  if(pos<=-.85||pos>=AREAS.length-.15)velZ=0;
  walkX=pos;
  speedNorm=clamp(Math.hypot(velZ/1.45,velLat/1.7),0,1);
  const near=AREAS[clamp(Math.round(pos),0,AREAS.length-1)];
  if(near.id!==cur&&Math.abs(pos-areaIndex(near.id))<.62)setArea(near.id);
 }else{
  const da=-iy*(isRunning?.85:.42)*mag;
  velA+=(da-velA)*accel;
  if(mag>0){approach=clamp01(approach+velA*dt);approachTarget=approach}
  if(ix)yawTarget=clamp(yawTarget+ix*dt*1.4,-1,1);
  speedNorm=clamp(Math.abs(velA)/.85,0,1);
 }
 walking=speedNorm;
 if(speedNorm>.04){stepPhase+=dt*(isRunning?11.5:7.6)*(.45+speedNorm);
  const step=Math.floor(stepPhase/Math.PI);
  if(step!==lastStep){lastStep=step;footstep(isRunning)}}
 yaw+=(yawTarget-yaw)*Math.min(1,dt*7);
 pitch+=(pitchTarget-pitch)*Math.min(1,dt*7);
 if(mode==='walk'&&!joy.active)yawTarget*=Math.pow(.55,dt); // gaze settles forward
}
function enterView(areaId){mode='view';setArea(areaId);walkX=areaIndex(areaId);
 approach=.06;approachTarget=.60;yawTarget=0;pitchTarget=0;autoZ=null;viewTrans=1;pendingTank=null;
 const bb=$('#backBtn');if(bb)bb.hidden=false;
 toast(areaById(areaId).name+'の水槽');sfx(660)}
function exitView(){mode='walk';const i=areaIndex(cur);
 pos=clamp(i-.55,-.85,AREAS.length-.15);lat=slotSide(i)*.34;yawTarget=slotSide(i)*.4;pitchTarget=0;
 velZ=0;velLat=0;const bb=$('#backBtn');if(bb)bb.hidden=true;sfx(440)}
// First-person hall: wall, ceiling lights, perspective floor, neighbour tanks.
// Lightweight pseudo-3D (a true 3D hall with 143 photoreal species would be too
// heavy for phones); the tank itself is a window you walk up to.
// Corridor first-person view: you face down the hall, wide horizontal tanks
// line BOTH walls with real depth — thick glass, inner side wall, tank floor,
// water surface, layered parallax inside, and light reflecting on the glass.
// Tap a tank window to step up to the frontal viewing screen.
function drawCorridor(W,H,t){
 tankQuads=[];
 const vx=W/2-yaw*W*.30, vy=H*.455+pitch*H*.12;
 const persp=dz=>1/(1+Math.max(dz,-.92)*.78);
 // project a point on a side wall: z along corridor, h = height factor (-1 floor..1 ceiling)
 const proj=(z,side,h)=>{const p=persp(z-pos);
  const wallX=vx+side*(W*.54)*(1-side*lat*.42)*p - lat*W*.10*p;
  return [wallX, vy-h*H*.46*p, p]};
 // hall shell
 let g=ctx.createLinearGradient(0,0,0,H);
 g.addColorStop(0,S.night?'#040c16':'#0a2236');g.addColorStop(.5,S.night?'#071627':'#0f3049');g.addColorStop(1,'#050f1a');
 ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 const endZ=AREAS.length+.4;
 const cL=proj(endZ,-1,1),cR=proj(endZ,1,1),fL=proj(endZ,-1,-1),fR=proj(endZ,1,-1);
 // end wall with glowing arch sign
 ctx.fillStyle='#0c2a42';ctx.beginPath();
 ctx.moveTo(cL[0],cL[1]);ctx.lineTo(cR[0],cR[1]);ctx.lineTo(fR[0],fR[1]);ctx.lineTo(fL[0],fL[1]);ctx.closePath();ctx.fill();
 const ew=cR[0]-cL[0];
 if(ew>26){const ag=ctx.createRadialGradient(vx,vy,4,vx,vy,ew*.75);
  ag.addColorStop(0,'rgba(140,215,250,.5)');ag.addColorStop(1,'rgba(140,215,250,0)');
  ctx.fillStyle=ag;ctx.fillRect(cL[0]-ew*.4,cL[1]-ew*.2,ew*1.8,(fL[1]-cL[1])*1.3);
  ctx.strokeStyle='rgba(201,163,92,.85)';ctx.lineWidth=Math.max(1,ew*.02);
  ctx.beginPath();ctx.arc(vx,fL[1],ew*.36,Math.PI,0);ctx.stroke();
  ctx.fillStyle='#fdf6e3';ctx.textAlign='center';
  ctx.font='600 '+Math.max(9,ew*.15)+'px "Hiragino Mincho ProN","Yu Mincho",serif';
  ctx.fillText('水族館',vx,vy-ew*.06)}
 // ceiling + warm light strips
 ctx.fillStyle='rgba(3,12,22,.72)';ctx.beginPath();
 ctx.moveTo(-W*.2,-H*.1);ctx.lineTo(W*1.2,-H*.1);ctx.lineTo(cR[0],cR[1]);ctx.lineTo(cL[0],cL[1]);ctx.closePath();ctx.fill();
 for(let i=0;i<9;i++){const z=i-.5;if(z<pos-.6)continue;
  const a=proj(z,-.55,1),b=proj(z,.55,1);
  ctx.strokeStyle=`rgba(255,226,170,${.55*a[2]})`;ctx.lineWidth=Math.max(1,5*a[2]);ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(a[0],a[1]+4*a[2]);ctx.lineTo(b[0],b[1]+4*b[2]);ctx.stroke();
  const halo=ctx.createRadialGradient(vx,a[1],2,vx,a[1],W*.34*a[2]);
  halo.addColorStop(0,`rgba(255,220,160,${.13*a[2]})`);halo.addColorStop(1,'rgba(255,220,160,0)');
  ctx.fillStyle=halo;ctx.fillRect(0,a[1]-H*.2*a[2],W,H*.42*a[2])}
 // side walls (dark, so the lit tanks stand out)
 [-1,1].forEach(side=>{const t0=proj(pos-.9,side,1),t1=proj(endZ,side,1),b1=proj(endZ,side,-1),b0=proj(pos-.9,side,-1);
  const wg=ctx.createLinearGradient(side<0?0:W,vx,0,vx);
  wg.addColorStop(0,'#050f1a');wg.addColorStop(1,'#123650');
  ctx.fillStyle=wg;ctx.beginPath();ctx.moveTo(t0[0],t0[1]);ctx.lineTo(t1[0],t1[1]);ctx.lineTo(b1[0],b1[1]);ctx.lineTo(b0[0],b0[1]);ctx.closePath();ctx.fill()});
 // floor with perspective boards + tank light spill, scrolling as you walk
 const fg=ctx.createLinearGradient(0,vy,0,H);
 fg.addColorStop(0,'#173d5c');fg.addColorStop(1,'#040d18');
 ctx.fillStyle=fg;ctx.beginPath();
 const fl0=proj(pos-.9,-1,-1),fr0=proj(pos-.9,1,-1);
 ctx.moveTo(fl0[0],fl0[1]);ctx.lineTo(fr0[0],fr0[1]);ctx.lineTo(fR[0],fR[1]);ctx.lineTo(fL[0],fL[1]);ctx.closePath();ctx.fill();
 ctx.lineWidth=1.2;
 for(let i=0;i<10;i++){const z=Math.floor(pos)+i-.5;if(z<pos-.7)continue;
  const a=proj(z,-1,-1),b=proj(z,1,-1);
  ctx.strokeStyle=`rgba(200,230,250,${.30*a[2]})`;
  ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();
  [-1,1].forEach(side=>{const s=proj(z+.25,side,-1);
   const spill=ctx.createRadialGradient(s[0],s[1],2,s[0],s[1],W*.30*s[2]);
   spill.addColorStop(0,`rgba(110,205,245,${.20*s[2]})`);spill.addColorStop(1,'rgba(110,205,245,0)');
   ctx.fillStyle=spill;ctx.fillRect(s[0]-W*.3*s[2],s[1]-H*.12*s[2],W*.6*s[2],H*.24*s[2])})}
 [-.66,-.33,0,.33,.66].forEach(f=>{const a=proj(pos-.9,f,-1),b=proj(endZ,f,-1);
  ctx.strokeStyle='rgba(200,230,250,.16)';ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke()});
 // tanks on both walls, far to near. Wide horizontal windows (never square):
 // each spans most of its wall segment, with depth inside the glass.
 const order=AREAS.map((a,i)=>i).sort((x,y)=>Math.abs(y-pos)-Math.abs(x-pos));
 order.forEach(i=>{const a=AREAS[i],side=slotSide(i),dz=i-pos;
  if(dz<-1.35||dz>6.4)return;
  // Angled bay windows: wide horizontal tanks on both walls, converging
  // toward the vanishing point ahead; near edge taller than the far edge.
  let pp=1/(1+Math.max(dz,0)*.55);
  pp*=1+side*lat*.16; // stepping toward a tank makes it loom larger
  const cx=vx+side*W*.40*pp-lat*W*.10*pp, cy=vy+H*.015*pp;
  const qw0=W*.64*pp, qh0=H*.305*pp;
  const nearX=cx+side*qw0/2, farX=cx-side*qw0/2;
  const nT=[nearX,cy-qh0*.54,pp],fT=[farX,cy-qh0*.42,pp],
        fB=[farX,cy+qh0*.42,pp],nB=[nearX,cy+qh0*.54,pp];
  const quad=[nT,fT,fB,nB];
  tankQuads.push({areaId:a.id,pts:[[nT[0]-14,nT[1]-14],[fT[0]+14,fT[1]-14],[fB[0]+14,fB[1]+64*pp+18],[nB[0]-14,nB[1]+64*pp+18]]});
  const minX=Math.min(nT[0],fT[0]),maxX=Math.max(nT[0],fT[0]);
  const minY=Math.min(nT[1],fT[1]),maxY=Math.max(nB[1],fB[1]);
  const qw=maxX-minX,qh=maxY-minY,pN=nT[2];
  // ===== Tank interior with real depth (never a flat screen) =====
  // Front glass quad -> back wall quad (smaller, pulled toward the vanishing
  // point). Everything inside lives on planes between them: back wall photo,
  // inner side/top/floor walls, midground rocks, fish by depth, foreground
  // silhouettes at the glass, then glass reflections. Walking shifts each
  // plane by a different amount (parallax), so the tank reads as a volume.
  const lerp2=(A,B,f)=>[A[0]+(B[0]-A[0])*f,A[1]+(B[1]-A[1])*f];
  const ccx=(nT[0]+fT[0]+fB[0]+nB[0])/4, ccy=(nT[1]+fT[1]+fB[1]+nB[1])/4;
  const backOf=P=>[ccx+(P[0]-ccx)*.78+(vx-ccx)*.055, ccy+(P[1]-ccy)*.78+(vy-ccy)*.055];
  const bnT=backOf(nT),bfT=backOf(fT),bfB=backOf(fB),bnB=backOf(nB);
  const plane=f=>({nT:lerp2(bnT,nT,f),fT:lerp2(bfT,fT,f),fB:lerp2(bfB,fB,f),nB:lerp2(bnB,nB,f)});
  const quadPath=q=>{ctx.beginPath();ctx.moveTo(q.nT[0],q.nT[1]);ctx.lineTo(q.fT[0],q.fT[1]);
   ctx.lineTo(q.fB[0],q.fB[1]);ctx.lineTo(q.nB[0],q.nB[1]);ctx.closePath()};
  const par=clamp((pos-i)*.55+lat*side*.35,-1,1); // walk-past parallax driver
  ctx.save();
  quadPath({nT,fT,fB,nB});ctx.clip();
  // deep water base behind everything
  let wg2=ctx.createLinearGradient(0,minY,0,maxY);
  wg2.addColorStop(0,a.water[0]);wg2.addColorStop(1,a.water[1]);
  ctx.fillStyle=wg2;ctx.fillRect(minX-4,minY-4,qw+8,qh+8);
  // --- back wall: photo slice-warped into the back quad (perspective) ---
  const im=window.areaBgImg?areaBgImg(a.id):null;
  if(im&&im.complete&&im.naturalWidth){
   const strips=dz<2.6?18:10;
   ctx.filter=dz>2.2?'brightness(.72) saturate(.8)':'brightness(.94) saturate(.96)';
   for(let k=0;k<strips;k++){const u0=k/strips,u1=(k+1)/strips;
    const t0=lerp2(bnT,bfT,u0),t1=lerp2(bnT,bfT,u1),b0=lerp2(bnB,bfB,u0);
    // source window slides opposite your walk (far plane moves least)
    const srcW=im.naturalWidth*.86,srcX=im.naturalWidth*.07+par*im.naturalWidth*.035;
    ctx.drawImage(im,srcX+srcW*u0,0,srcW/strips+1,im.naturalHeight,
     Math.min(t0[0],t1[0])-.6,t0[1]-.6,Math.abs(t1[0]-t0[0])+1.4,(b0[1]-t0[1])+1.2)}
   ctx.filter='none';
   // blue distance haze over the back wall
   ctx.fillStyle=a.id==='deep'?'rgba(4,20,44,.30)':'rgba(24,96,160,.26)';
   quadPath({nT:bnT,fT:bfT,fB:bfB,nB:bnB});ctx.fill();
  }
  // --- inner walls connecting glass to back wall ---
  const wall=(pts,c0,c1)=>{const gr=ctx.createLinearGradient(pts[0][0],pts[0][1],pts[2][0],pts[2][1]);
   gr.addColorStop(0,c0);gr.addColorStop(1,c1);ctx.fillStyle=gr;
   ctx.beginPath();ctx.moveTo(pts[0][0],pts[0][1]);pts.slice(1).forEach(P=>ctx.lineTo(P[0],P[1]));
   ctx.closePath();ctx.fill()};
  const surfF=a.land?a.land:.07;
  const surfPt=(T,B)=>lerp2(T,B,surfF);
  // ceiling / above-water inner wall
  wall([nT,fT,bfT,bnT],'rgba(10,34,54,.55)','rgba(10,34,54,.12)');
  // near + far jamb walls (the tank's side walls, seen edge-on)
  wall([nT,bnT,bnB,nB],'rgba(3,22,40,.72)','rgba(3,22,40,.18)');
  wall([fT,fB,bfB,bfT],'rgba(3,22,40,.30)','rgba(3,22,40,.62)');
  // converging seams on the jamb walls
  ctx.strokeStyle='rgba(170,225,250,.20)';ctx.lineWidth=Math.max(.8,1.4*pN);
  [.25,.5,.75].forEach(f=>{const A=lerp2(nT,nB,f),B=lerp2(bnT,bnB,f);
   ctx.beginPath();ctx.moveTo(A[0],A[1]);ctx.lineTo(B[0],B[1]);ctx.stroke();
   const C=lerp2(fT,fB,f),D=lerp2(bfT,bfB,f);
   ctx.beginPath();ctx.moveTo(C[0],C[1]);ctx.lineTo(D[0],D[1]);ctx.stroke()});
  // --- tank floor: sand plane receding to the back wall ---
  wall([nB,fB,bfB,bnB],'rgba(96,78,48,.92)','rgba(196,172,124,.55)');
  ctx.strokeStyle='rgba(255,240,200,.22)';ctx.lineWidth=Math.max(.8,1.3*pN);
  for(let k=0;k<=6;k++){const u=k/6,A=lerp2(nB,fB,u),B=lerp2(bnB,bfB,u);
   ctx.beginPath();ctx.moveTo(A[0],A[1]);ctx.lineTo(B[0],B[1]);ctx.stroke()}
  // caustic light dancing on the floor plane
  if(a.id!=='deep'){ctx.strokeStyle='rgba(255,255,230,.30)';
   for(let k=0;k<5;k++){const f=.25+k*.16,pl=plane(f);
    ctx.beginPath();for(let u=0;u<=1.001;u+=.1){const P=lerp2(pl.nB,pl.fB,u);
     const yy=P[1]-qh*.012+Math.sin(u*14+t*2.4+k*1.7+i)*1.6*pN;
     u===0?ctx.moveTo(P[0],yy):ctx.lineTo(P[0],yy)}ctx.stroke()}}
  // --- water surface plane (front edge -> back edge) with ripples ---
  const sN=surfPt(nT,nB),sF=surfPt(fT,fB),sbF=surfPt(bfT,bfB),sbN=surfPt(bnT,bnB);
  wall([sN,sF,sbF,sbN],'rgba(205,242,255,.42)','rgba(205,242,255,.10)');
  ctx.strokeStyle='rgba(255,255,255,.55)';ctx.lineWidth=Math.max(.9,1.8*pN);
  [.15,.45,.8].forEach(f=>{const A=lerp2(sN,sbN,f),B=lerp2(sF,sbF,f);
   ctx.beginPath();for(let u=0;u<=1.001;u+=.08){const P=lerp2(A,B,u);
    const yy=P[1]+Math.sin(u*16+t*2.6+f*7+i)*1.5*pN;
    u===0?ctx.moveTo(P[0],yy):ctx.lineTo(P[0],yy)}ctx.stroke()});
  // light rays slanting through the volume
  if(a.id!=='deep'){ctx.fillStyle='rgba(255,255,255,.08)';
   for(let k=0;k<3;k++){const u=.22+k*.28+Math.sin(t*.3+k+i)*.02;
    const T=lerp2(sN,sF,u),B=lerp2(nB,fB,Math.max(0,u-.14));
    ctx.beginPath();ctx.moveTo(T[0],T[1]);ctx.lineTo(T[0]+qw*.07,T[1]);
    ctx.lineTo(B[0]+qw*.05,B[1]);ctx.lineTo(B[0]-qw*.03,B[1]);ctx.closePath();ctx.fill()}}
  // --- midground rocks / coral mounds on the floor (own parallax plane) ---
  [.38,.62].forEach((f,ri)=>{const pl=plane(f);
   ctx.fillStyle=ri?'rgba(16,52,66,.78)':'rgba(22,66,78,.66)';
   [.16,.52,.86].forEach((u,k)=>{const base=lerp2(pl.nB,pl.fB,u);
    const rw=qw*(.10+((k*31+ri*17+i*13)%10)/90)*pN+8*pN,rh=qw*.075*pN+5*pN;
    const ox=par*qw*.035*f;
    ctx.beginPath();ctx.ellipse(base[0]+ox,base[1]-rh*.32,rw,rh,0,Math.PI,0);ctx.fill();
    ctx.fillStyle='rgba(190,235,250,.16)';
    ctx.beginPath();ctx.ellipse(base[0]+ox-rw*.3,base[1]-rh*.78,rw*.55,rh*.4,-.3,Math.PI,0);ctx.fill();
    ctx.fillStyle=ri?'rgba(16,52,66,.78)':'rgba(22,66,78,.66)'})});
  // --- inhabitants by depth plane, far -> near, with floor shadows ---
  const owned=ownedList().filter(s=>s.area===a.id).slice(0,5)
   .map((sp,k)=>({sp,k,depth:.28+((k*37)%64)/100})).sort((x,y)=>x.depth-y.depth);
  let hazed=false;
  owned.forEach(({sp,k,depth})=>{
   if(depth>.58&&!hazed){hazed=true; // water layer between far and near fish
    ctx.fillStyle=a.id==='deep'?'rgba(6,30,66,.16)':'rgba(30,110,175,.13)';
    quadPath({nT,fT,fB,nB});ctx.fill()}
   const pl=plane(depth);
   const swim=Math.sin(t*(.25+depth*.22)+k*2.1+i)*.17;
   const u=clamp(.30+((k*29)%44)/100+swim+par*.05*depth,.06,.94);
   const v=sp.land&&k%2===0?surfF-.02:clamp(surfF+.16+((k*41)%46)/100,.12,.9);
   const topP=lerp2(pl.nT,pl.fT,u),botP=lerp2(pl.nB,pl.fB,u);
   const P=lerp2(topP,botP,v);P[1]+=Math.sin(t*1.6+k*1.7)*3*pN;
   const len=realLengthPx(sp.size,depth,W)*pN*(.62+depth*.62);
   // cast shadow on the tank floor beneath the fish
   const fl=lerp2(pl.nB,pl.fB,u);
   ctx.save();ctx.fillStyle=`rgba(2,16,30,${.10+depth*.22})`;
   ctx.beginPath();ctx.ellipse(fl[0]+len*.06,fl[1]-qh*.012,len*.42,Math.max(1.6,len*.055),0,0,7);ctx.fill();ctx.restore();
   const e={sp,dir:Math.cos(t*(.25+depth*.22)+k*2.1+i)>=0?1:-1,ph:k*1.3,
    mode:sp.land&&k%2===0?'land':'water',depth};
   // foreshorten: seen at an angle while walking past, never a flat cutout
   const sq=clamp(1-Math.abs(dz)*.10-(side*lat<0?.07:0),.66,1);
   ctx.save();ctx.translate(P[0],P[1]);ctx.scale(sq,1);
   ctx.shadowColor='rgba(0,0,0,.35)';ctx.shadowBlur=7*pN*depth;ctx.shadowOffsetY=5*pN;
   fishShape(e,len,len*.55,t);ctx.restore()});
  // --- foreground silhouettes right behind the glass (strongest parallax) ---
  ctx.fillStyle='rgba(4,26,40,.55)';
  [.03,.97].forEach((u,k)=>{const base=lerp2(nB,fB,u),ox=par*qw*.07;
   const rw=qw*.13,rh=qh*(.20+k*.05);
   ctx.beginPath();ctx.ellipse(base[0]+ox,base[1],rw,rh,0,Math.PI,0);ctx.fill();
   ctx.strokeStyle='rgba(4,26,40,.5)';ctx.lineCap='round';
   for(let j=0;j<4;j++){ctx.lineWidth=Math.max(1.6,3.4*pN);
    const bx=base[0]+ox+(j-1.5)*rw*.4;
    ctx.beginPath();ctx.moveTo(bx,base[1]);
    ctx.quadraticCurveTo(bx+Math.sin(t*1.3+j+k*3)*5*pN,base[1]-rh*1.15,
     bx+Math.sin(t*1.1+j*2)*8*pN,base[1]-rh*1.7);ctx.stroke()}});
  // --- glass: double sheen + reflected ceiling lights, shifting as you walk ---
  const sheenX=minX+qw*(.28+par*.42);
  const sg=ctx.createLinearGradient(sheenX,minY,sheenX+qw*.30,maxY);
  sg.addColorStop(0,'rgba(255,255,255,0)');sg.addColorStop(.42,'rgba(255,255,255,.19)');
  sg.addColorStop(.58,'rgba(255,255,255,.04)');sg.addColorStop(.78,'rgba(255,255,255,.11)');
  sg.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle=sg;ctx.fillRect(minX,minY,qw,qh);
  ctx.strokeStyle='rgba(255,236,190,.20)';ctx.lineWidth=Math.max(1,2.6*pN);ctx.lineCap='round';
  [.16,.30].forEach(f=>{const yy=minY+qh*f,ox=par*qw*.10;
   ctx.beginPath();ctx.moveTo(minX+qw*.14+ox,yy);ctx.lineTo(minX+qw*.52+ox,yy-qh*.035);ctx.stroke()});
  // inner edge vignette so the window feels recessed into the wall
  const iv=ctx.createRadialGradient(ccx,ccy,Math.min(qw,qh)*.34,ccx,ccy,Math.max(qw,qh)*.72);
  iv.addColorStop(0,'rgba(0,10,24,0)');iv.addColorStop(1,'rgba(0,10,24,.34)');
  ctx.fillStyle=iv;ctx.fillRect(minX,minY,qw,qh);
  ctx.restore();
  // --- thick glass edge + brass frame with bevel (not a flat screen) ---
  const ft=Math.max(2.5,13*pN); // frame thickness
  ctx.save();
  ctx.lineJoin='round';
  ctx.strokeStyle='rgba(4,18,32,.96)';ctx.lineWidth=ft;
  ctx.beginPath();ctx.moveTo(nT[0],nT[1]);ctx.lineTo(fT[0],fT[1]);ctx.lineTo(fB[0],fB[1]);ctx.lineTo(nB[0],nB[1]);ctx.closePath();ctx.stroke();
  ctx.strokeStyle='rgba(201,163,92,.9)';ctx.lineWidth=Math.max(1.2,3.2*pN);
  ctx.stroke();
  // glass thickness: bright aqua edge on the near vertical side
  ctx.strokeStyle='rgba(150,230,250,.85)';ctx.lineWidth=Math.max(1.5,5*pN);ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(nT[0],nT[1]);ctx.lineTo(nB[0],nB[1]);ctx.stroke();
  ctx.strokeStyle='rgba(255,255,255,.5)';ctx.lineWidth=Math.max(1,2*pN);
  ctx.beginPath();ctx.moveTo(nT[0]+side*ft*.35,nT[1]);ctx.lineTo(nB[0]+side*ft*.35,nB[1]);ctx.stroke();
  // sill / ledge under the window
  ctx.strokeStyle='rgba(16,44,68,.95)';ctx.lineWidth=Math.max(3,16*pN);
  ctx.beginPath();ctx.moveTo(nB[0],nB[1]+ft*.55);ctx.lineTo(fB[0],fB[1]+ft*.55);ctx.stroke();
  ctx.strokeStyle='rgba(232,207,150,.55)';ctx.lineWidth=Math.max(1,2.4*pN);
  ctx.beginPath();ctx.moveTo(nB[0],nB[1]+ft*.18);ctx.lineTo(fB[0],fB[1]+ft*.18);ctx.stroke();
  ctx.restore();
  // nearest / tapped tank: pulsing brass outline so the tap target is obvious
  if(Math.abs(dz)<1.15||pendingTank===a.id){const pulse=.55+.45*Math.sin(t*4.2);
   ctx.save();ctx.strokeStyle=`rgba(255,214,140,${pendingTank===a.id?.95:.35+.4*pulse})`;
   ctx.lineWidth=pendingTank===a.id?4.5:2.6;ctx.lineJoin='round';
   ctx.beginPath();ctx.moveTo(nT[0],nT[1]);ctx.lineTo(fT[0],fT[1]);ctx.lineTo(fB[0],fB[1]);ctx.lineTo(nB[0],nB[1]);ctx.closePath();ctx.stroke();ctx.restore()}
  // name plate on the wall beside the window
  if(pN>.30){const px=(nB[0]+fB[0])/2,py=(nB[1]+fB[1])/2+Math.max(14,30*pN);
   const pw2=Math.min(qw*.92,190*pN+44);
   ctx.save();ctx.textAlign='center';
   ctx.fillStyle='rgba(5,22,36,.92)';rr(px-pw2/2,py-13*pN-6,pw2,30*pN+14,9);ctx.fill();
   ctx.strokeStyle='rgba(201,163,92,.85)';ctx.lineWidth=1.3;ctx.stroke();
   ctx.fillStyle='#fdf6e3';ctx.font='600 '+Math.max(11,19*pN)+'px "Hiragino Mincho ProN","Yu Mincho",serif';
   ctx.fillText(a.name+(a.id==='pacific'?' ・ ショープール':''),px,py+6*pN);
   if(Math.abs(dz)<1.15){ctx.font=Math.max(9,11.5*pN)+'px sans-serif';ctx.fillStyle='#e8cf96';
    ctx.fillText('タップで水槽を見る',px,py+6*pN+Math.max(13,17*pN))}
   ctx.restore()}
 });
 // structural columns between tanks + ceiling beams: solid hall geometry
 // sweeping past you as you walk (occlusion = depth, not a screen)
 for(let zi=Math.floor(pos)-1;zi<AREAS.length+1;zi++){const z=zi+.5;
  if(z<pos-.55||z>pos+6.6)continue;
  const p=persp(z-pos),cw=Math.max(3,W*.052*p);
  [-1,1].forEach(side=>{const top2=proj(z,side,1),bot2=proj(z,side,-1),cx2=top2[0];
   const cg=ctx.createLinearGradient(cx2-cw/2,0,cx2+cw/2,0);
   cg.addColorStop(0,'rgba(3,13,24,.96)');cg.addColorStop(.5,'rgba(22,58,88,.96)');cg.addColorStop(1,'rgba(3,13,24,.96)');
   ctx.fillStyle=cg;ctx.beginPath();
   ctx.moveTo(cx2-cw*.62,top2[1]);ctx.lineTo(cx2+cw*.62,top2[1]);
   ctx.lineTo(cx2+cw*.5,bot2[1]);ctx.lineTo(cx2-cw*.5,bot2[1]);ctx.closePath();ctx.fill();
   ctx.fillStyle='rgba(201,163,92,.55)';
   ctx.fillRect(cx2+(side<0?cw*.5-1.6:-cw*.5),top2[1],1.6,bot2[1]-top2[1]);
   // wall sconce glow on each column
   const sy=lerp(top2[1],bot2[1],.30);
   const halo2=ctx.createRadialGradient(cx2,sy,1,cx2,sy,34*p+6);
   halo2.addColorStop(0,`rgba(255,216,150,${.5*p})`);halo2.addColorStop(1,'rgba(255,216,150,0)');
   ctx.fillStyle=halo2;ctx.beginPath();ctx.arc(cx2,sy,34*p+6,0,7);ctx.fill();
   ctx.fillStyle='rgba(255,226,170,.9)';ctx.beginPath();ctx.arc(cx2,sy,Math.max(1.2,2.6*p),0,7);ctx.fill()});
  // ceiling beam across the hall at this bay
  const bL=proj(z,-1,1),bR=proj(z,1,1);
  ctx.strokeStyle=`rgba(2,10,20,${.75*p})`;ctx.lineWidth=Math.max(1.5,15*p);ctx.lineCap='butt';
  ctx.beginPath();ctx.moveTo(bL[0],bL[1]+6*p);ctx.lineTo(bR[0],bR[1]+6*p);ctx.stroke();
  ctx.strokeStyle=`rgba(255,228,175,${.35*p})`;ctx.lineWidth=Math.max(.8,2.2*p);
  ctx.beginPath();ctx.moveTo(bL[0],bL[1]+13*p);ctx.lineTo(bR[0],bR[1]+13*p);ctx.stroke()}
 // brass handrails in front of both tank walls + spotlight cones from ceiling
 [-1,1].forEach(side=>{ctx.save();ctx.lineCap='round';
  ctx.strokeStyle='rgba(201,163,92,.75)';ctx.lineWidth=3.4;
  ctx.beginPath();for(let z=pos-.4;z<=endZ;z+=.25){const q=proj(z,side,-.42);z===pos-.4?ctx.moveTo(q[0],q[1]):ctx.lineTo(q[0],q[1])}ctx.stroke();
  ctx.strokeStyle='rgba(160,190,215,.5)';ctx.lineWidth=2;
  for(let i=0;i<8;i++){const z=Math.floor(pos)+i;if(z<pos-.3)continue;
   const a2=proj(z,side,-.42),b2=proj(z,side,-1);
   ctx.beginPath();ctx.moveTo(a2[0],a2[1]);ctx.lineTo(b2[0],b2[1]);ctx.stroke()}
  ctx.restore()});
 for(let i=0;i<6;i++){const z=Math.floor(pos)+i+.5;if(z<pos+.2)continue;
  const c=proj(z,0,1),p=c[2];
  const cone=ctx.createLinearGradient(0,c[1],0,c[1]+H*.52*p);
  cone.addColorStop(0,`rgba(255,228,175,${.14*p})`);cone.addColorStop(1,'rgba(255,228,175,0)');
  ctx.fillStyle=cone;ctx.beginPath();
  ctx.moveTo(c[0]-W*.05*p,c[1]);ctx.lineTo(c[0]+W*.05*p,c[1]);
  ctx.lineTo(c[0]+W*.30*p,c[1]+H*.52*p);ctx.lineTo(c[0]-W*.30*p,c[1]+H*.52*p);ctx.closePath();ctx.fill()}
 // foreground pillars sweeping past at the edges (parallax depth)
 [-1,1].forEach(side=>{const fr=((pos%1)+1)%1,px=side<0?-W*.06+fr*W*.05:W*1.06-fr*W*.05,pw=W*.075;
  const pg2=ctx.createLinearGradient(px-pw/2,0,px+pw/2,0);
  pg2.addColorStop(0,'rgba(3,12,22,.92)');pg2.addColorStop(.55,'rgba(18,52,80,.88)');pg2.addColorStop(1,'rgba(3,12,22,.92)');
  ctx.fillStyle=pg2;ctx.fillRect(px-pw/2,0,pw,H);
  ctx.fillStyle='rgba(201,163,92,.5)';ctx.fillRect(px+(side<0?pw/2-2:-pw/2),0,2,H)});
 // other visitors ahead of you in the corridor (back view, real scale)
 [[1.6,-.45,'#315a7a',170],[2.7,.42,'#e85a6a',150],[4.1,-.3,'#2e7d6b',172],[5.3,.38,'#5a4a7a',165]].forEach(([vz,vl,top2,cm],k)=>{
  const z=pos+((vz-pos)%7+7)%7;if(z<pos+.55)return;
  const feet=proj(z,vl,-1),p=feet[2],h=realLengthPx(cm,.9,W)*p*1.55;
  const x=feet[0]+Math.sin(t*.6+k*2)*3*p,y=feet[1];
  ctx.save();ctx.globalAlpha=clamp(p*1.6,0,.96);
  ctx.fillStyle='rgba(0,0,0,.4)';ctx.beginPath();ctx.ellipse(x,y,h*.20,h*.035,0,0,7);ctx.fill();
  ctx.strokeStyle='#26313c';ctx.lineWidth=h*.105;ctx.lineCap='round';
  const sway=Math.sin(t*2.2+k*1.9)*h*.03;
  ctx.beginPath();ctx.moveTo(x-h*.06,y-h*.44);ctx.lineTo(x-h*.08+sway,y-h*.02);
  ctx.moveTo(x+h*.06,y-h*.44);ctx.lineTo(x+h*.09-sway,y-h*.02);ctx.stroke();
  const tg=ctx.createLinearGradient(x-h*.2,0,x+h*.2,0);
  tg.addColorStop(0,'rgba(0,0,0,.35)');tg.addColorStop(.5,top2);tg.addColorStop(1,'rgba(0,0,0,.4)');
  ctx.fillStyle=tg;rr(x-h*.185,y-h*.80,h*.37,h*.40,h*.09);ctx.fill();
  ctx.strokeStyle=top2;ctx.lineWidth=h*.085;
  ctx.beginPath();ctx.moveTo(x-h*.17,y-h*.74);ctx.lineTo(x-h*.24,y-h*.42+sway);
  ctx.moveTo(x+h*.17,y-h*.74);ctx.lineTo(x+h*.24,y-h*.42-sway);ctx.stroke();
  ctx.fillStyle='#f2c49b';ctx.beginPath();ctx.arc(x,y-h*.885,h*.095,0,7);ctx.fill();
  ctx.fillStyle='#241a12';ctx.beginPath();ctx.arc(x,y-h*.905,h*.098,Math.PI*.95,Math.PI*2.05);ctx.fill();
  ctx.restore()});
 // minimap + hint
 ctx.save();ctx.textAlign='center';
 AREAS.forEach((ar,i)=>{const mx2=W*.5+(i-(AREAS.length-1)/2)*30,my=H-176;
  ctx.fillStyle=i===areaIndex(cur)?'#ffb020':'rgba(255,255,255,.45)';
  ctx.beginPath();ctx.arc(mx2,my,i===areaIndex(cur)?6.5:4.2,0,7);ctx.fill();
  ctx.fillStyle='rgba(255,255,255,.75)';ctx.font='9px sans-serif';
  ctx.fillText(slotSide(i)<0?'左':'右',mx2,my-11)});
 if(speedNorm<.05){ctx.font='12px sans-serif';
  const hint='左スティックで歩く ・ 深く倒す／走るボタンで走る ・ 水槽タップで正面から見る';
  const hw=Math.min(W-24,((ctx.measureText&&ctx.measureText(hint)&&ctx.measureText(hint).width)||hint.length*12)+28);
  ctx.fillStyle='rgba(5,22,36,.82)';rr(W*.5-hw/2,H-168,hw,25,12);ctx.fill();
  ctx.strokeStyle='rgba(201,163,92,.55)';ctx.lineWidth=1;ctx.stroke();
  ctx.fillStyle='rgba(253,246,227,.95)';ctx.fillText(hint,W*.5,H-151)}
 if(isRunning&&speedNorm>.25){ctx.font='700 12px sans-serif';ctx.fillStyle='rgba(232,207,150,.95)';
  ctx.fillText('走っています',W*.5,26)}
 ctx.restore();
 // vignette; edges darken slightly at running speed (sense of motion)
 const vg=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*(.36-speedNorm*.07),W/2,H/2,Math.max(W,H)*.78);
 vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,10,24,'+(.36+speedNorm*.14)+')');
 ctx.fillStyle=vg;ctx.fillRect(0,0,W,H);
}
function drawHall(W,H,t,top,bot,tankX,tankW,ap){
 const vx=W/2-yaw*W*.20, vy=H*.44; // vanishing point follows look direction
 let g=ctx.createLinearGradient(0,0,0,H);
 g.addColorStop(0,S.night?'#050d18':'#0a2236');g.addColorStop(.55,S.night?'#081826':'#10334e');g.addColorStop(1,'#061626');
 ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 // ceiling with light strips converging ahead
 ctx.fillStyle='rgba(0,0,0,.42)';ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(W,0);ctx.lineTo(vx+W*.30,top);ctx.lineTo(vx-W*.30,top);ctx.closePath();ctx.fill();
 ctx.strokeStyle='rgba(232,207,150,.42)';ctx.lineWidth=2;
 [-.42,-.18,.18,.42].forEach(f=>{ctx.beginPath();ctx.moveTo(W/2+f*W*1.5,0);ctx.lineTo(vx+f*W*.55,top);ctx.stroke()});
 for(let i=0;i<3;i++){const f=i/3,ly=lerp(6,top,f*f),lw=lerp(W*.8,W*.34,f);
  ctx.fillStyle=`rgba(255,232,190,${.22-.12*f})`;rr(vx-lw/2,ly,lw,3.5,2);ctx.fill()}
 // neighbouring tanks glimpsed at the edges while walking between areas
 const frac=walkX-Math.round(walkX), idx=areaIndex(cur);
 [[frac>.14?idx+1:-1,1],[frac<-.14?idx-1:-1,-1]].forEach(([ni,side])=>{
  if(ni<0||ni>=AREAS.length||!window.areaBgImg)return;
  const im=areaBgImg(AREAS[ni].id);if(!im.complete||!im.naturalWidth)return;
  const sw=Math.abs(frac)*W*.42,sx=side>0?W-sw:0;
  ctx.save();ctx.beginPath();ctx.rect(sx,top+8,sw,bot-top-16);ctx.clip();
  ctx.filter='brightness(.62) saturate(.85)';
  const sc=Math.max(sw/im.naturalWidth,(bot-top)/im.naturalHeight);
  ctx.drawImage(im,sx+(sw-im.naturalWidth*sc)/2,top,im.naturalWidth*sc,im.naturalHeight*sc);
  ctx.restore();
  ctx.fillStyle='rgba(255,255,255,.75)';ctx.font='bold 11px sans-serif';ctx.textAlign='center';
  ctx.fillText(AREAS[ni].name,sx+sw/2,top+24)});
 // perspective floor from the tank sill to your feet
 const fg=ctx.createLinearGradient(0,bot,0,H);
 fg.addColorStop(0,'#123650');fg.addColorStop(1,'#050f1a');
 ctx.fillStyle=fg;ctx.beginPath();ctx.moveTo(0,H);ctx.lineTo(W,H);ctx.lineTo(tankX+tankW,bot);ctx.lineTo(tankX,bot);ctx.closePath();ctx.fill();
 // tank light spilling on the floor
 const spill=ctx.createRadialGradient(W/2,bot,8,W/2,bot,W*.62);
 spill.addColorStop(0,`rgba(120,205,245,${.34*(1-ap*.55)})`);spill.addColorStop(1,'rgba(120,205,245,0)');
 ctx.fillStyle=spill;ctx.fillRect(0,bot,W,H-bot);
 ctx.strokeStyle='rgba(200,230,250,.22)';ctx.lineWidth=1.2;
 for(let i=-4;i<=4;i++){ctx.beginPath();ctx.moveTo(W/2+i*W*.30,H);ctx.lineTo(vx+i*W*.085,bot);ctx.stroke()}
 const scroll=(Math.abs(walkX)*2.2+approach*1.6)%1;
 for(let i=0;i<5;i++){const f=((i+scroll)/5),y=lerp(H,bot,Math.pow(f,1.7));
  ctx.strokeStyle=`rgba(200,230,250,${.05+.20*f})`;ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke()}
}
function draw(ts){requestAnimationFrame(draw);const t=ts/1000,dt=Math.min(.05,t-(lastT||t));lastT=t;const W=cv.clientWidth,H=cv.clientHeight;if(!W)return;if(cv.width!==W*Math.min(devicePixelRatio||1,2))resize();
// first-person: joystick walks/runs the corridor; frontal view steps to the glass
updateMovement(dt);
if(mode==='view')approach+=(approachTarget-approach)*Math.min(1,dt*3.4);
viewTrans=Math.max(0,viewTrans-dt*1.7);
const moving=speedNorm>.04;
const bobAmp=isRunning?5.6:3.4;
const bob=moving?Math.sin(stepPhase)*bobAmp*(.4+speedNorm):Math.sin(t*1.4)*.8; // head bob / breathing
const roll=moving?Math.sin(stepPhase*.5)*(isRunning?.011:.006):0;
if(mode==='walk'){ctx.save();ctx.translate(W/2,H/2+bob);ctx.rotate(roll);ctx.translate(-W/2,-H/2);
 drawCorridor(W,H,t);ctx.restore();return}
const a=areaById(cur),landH=a.land?H*a.land:0,waterY=landH;
const ap=approach;
// Wide horizontal great-tank window (never square / screen-like), uniform
// internal scale so fish keep their real proportions.
const mx=lerp(W*.045,0,ap),tankW=W-2*mx;
const tankH=tankW*lerp(.64,.90,ap); // wide horizontal great tank, never square
const tankCY=H*lerp(.495,.515,ap),top=tankCY-tankH/2,bot=tankCY+tankH/2;
const tankX=mx-yaw*W*.028;
const tScale=tankW/W, yScale=tankH/H, yComp=tScale/yScale;
tankRect={x:tankX,y:top+bob,w:tankW,h:tankH};
ctx.save();ctx.translate(W/2,H/2+bob);ctx.rotate(roll);const tz=1+viewTrans*viewTrans*.16;ctx.scale(tz,tz);ctx.translate(-W/2,-H/2);
drawHall(W,H,t,top,bot,tankX,tankW,ap);
// tank window: everything inside is drawn in tank coordinates and clipped to the glass
ctx.save();rr(tankX,top,tankW,tankH,lerp(20,6,ap));ctx.clip();
ctx.translate(tankX-yaw*W*.02,top);ctx.scale(tScale,yScale);
// sky / land
let g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,S.night?'#10243d':a.sky[0]);g.addColorStop(1,S.night?'#1b3a5c':a.sky[1]);ctx.fillStyle=g;ctx.fillRect(-W,-H,W*3,H*3);
const photoBg=window.drawPhotoBg&&drawPhotoBg(W,H,waterY,t,cur,a,walkX-Math.round(walkX),{yaw,ap});
if(a.land&&!photoBg){ctx.fillStyle=a.ground;ctx.beginPath();ctx.moveTo(-W,waterY);for(let x=-W;x<=W*2;x+=40)ctx.lineTo(x,waterY-18-Math.sin(x*.01+cur.length)*14-(cur==='antarctic'?35:0));ctx.lineTo(W*2,waterY+8);ctx.lineTo(-W,waterY+8);ctx.fill();
if(cur==='antarctic'){ctx.fillStyle='#ffffff';for(let i=0;i<5;i++){ctx.beginPath();ctx.moveTo(W*i/4-80,waterY);ctx.lineTo(W*i/4+40,waterY-H*.34);ctx.lineTo(W*i/4+170,waterY);ctx.fill()}}
if(cur==='arctic'){ctx.fillStyle='#f4fbff';for(let i=0;i<7;i++){rr(W*i/6-30,waterY-16-(i%3)*8,110,24,12);ctx.fill()}}
if(cur==='river'||cur==='fresh'){ctx.fillStyle='#2e7d4f';for(let i=0;i<9;i++){const x=W*i/8;ctx.fillRect(x,waterY-H*.22,8,H*.22);ctx.beginPath();ctx.arc(x+4,waterY-H*.25,34,0,7);ctx.fill()}}}
// water
if(!photoBg){g=ctx.createLinearGradient(0,waterY,0,H);g.addColorStop(0,a.water[0]);g.addColorStop(1,S.night?'#04101f':a.water[1]);ctx.globalAlpha=.96;ctx.fillStyle=g;ctx.fillRect(-W,waterY,W*3,H-waterY+H);ctx.globalAlpha=1;}
// light rays + depth haze
if(cur!=='deep'){ctx.fillStyle='rgba(255,255,255,.10)';for(let i=0;i<5;i++){ctx.beginPath();const x=W*(.12+i*.2)+Math.sin(t*.3+i)*12;ctx.moveTo(x,waterY);ctx.lineTo(x+46,waterY);ctx.lineTo(x-30,H);ctx.lineTo(x-90,H);ctx.fill()}}
else{for(let i=0;i<50;i++){ctx.fillStyle=`rgba(140,220,255,${.3+Math.sin(t*2+i)*.3})`;ctx.beginPath();ctx.arc((i*97)%W,waterY+((i*61)%Math.max(1,H-waterY)),1.8,0,7);ctx.fill()}}
// ground / coral silhouettes
if(!photoBg){ctx.fillStyle=cur==='coral'?'#d9b77c':a.ground;ctx.beginPath();ctx.ellipse(W/2,H+30,W*.75,90,0,Math.PI,0);ctx.fill();}
if(cur==='coral'&&!photoBg){['#ff7f9e','#ff9f43','#c56cf0'].forEach((c,i)=>{ctx.strokeStyle=c;ctx.lineWidth=7;for(let k=0;k<6;k++){const x=W*(.08+i*.35+k*.035);ctx.beginPath();ctx.moveTo(x,H);ctx.quadraticCurveTo(x+18,H-55,x-8,H-95-k*7);ctx.stroke()}})}
drawBackdropDetails(W,H,waterY,t,cur,a);
// decor (behind/front by y)
S.decor.filter(d=>d.area===cur).forEach(d=>{const m=DECOR.find(x=>x.id===d.id);ctx.save();ctx.translate(d.x*W-yaw*W*(.015+d.y*.075),d.y*H);ctx.scale(d.scale||1,(d.scale||1)*yComp);ctx.rotate(d.rot||0);if(!(window.drawPhotoDecor&&drawPhotoDecor(m?m.name:'岩',t)))drawDecorReal(m?m.name:'岩',t);ctx.restore()});
// bubbles only in water
ctx.strokeStyle='rgba(255,255,255,.65)';bubbles.forEach(b=>{b.y-=b.s*dt;if(b.y<0)b.y=1;const y=waterY+b.y*(H-waterY);ctx.beginPath();ctx.arc(b.x*W+Math.sin(t+b.x*9)*4,y,b.r,0,7);ctx.stroke()});
// food only in water
foods=foods.filter(f=>t-f.t<4);foods.forEach((f,i)=>{ctx.save();ctx.translate(f.x*W+Math.sin(t*2+i)*4,waterY+((t-f.t)*.08+f.y)*(H-waterY));ctx.scale(1,yComp);drawFoodReal(0,0,i,t);ctx.restore()});
// entities sorted by depth
entities.sort((x,y)=>x.depth-y.depth).forEach(e=>{const sp=e.sp;e.timer-=dt;
const len=realLengthPx(sp.size,sp.land&&e.mode==='land'?.88:e.depth,W);
let w=len,h=w*.55;
if(sp.type==='penguin'){if(e.mode==='land'){h=len;w=h*.58}else{w=len*1.08;h=w*.34}} // height = body length, same size land/swim
const speed=(sp.size>300?.012:sp.size>80?.025:.05)*(.5+e.depth*.7);
if(sp.land){if(e.timer<0){e.mode=e.mode==='land'?'water':'land';e.timer=5+Math.random()*7;if(e.mode==='land')e.x=.25+Math.random()*.5}
 if(e.mode==='land'){e.x+=e.dir*speed*.35*dt*10;if(e.x<.08||e.x>.92)e.dir*=-1;e.y=(waterY-8)/H}
 else{e.x+=e.dir*speed*dt*10;if(e.x<.05||e.x>.95)e.dir*=-1;e.y=Math.min(.92,(waterY+55)/H+Math.sin(t+e.ph)*.02)}}
else if(sp.type==='garden_eel'){e.x=e.x;e.y=.96;e.dir=1}
else{e.x+=e.dir*speed*dt*10;if(e.x<.04||e.x>.96)e.dir*=-1;const minY=(waterY+42)/H;e.y+=Math.sin(t*.7+e.ph)*.0007;e.y=Math.max(minY,Math.min(.9,e.y))}
const x=e.x*W-(walkX-areaIndex(cur))*W*.55-yaw*W*(.018+e.depth*.105),y=e.y*H+(sp.land&&e.mode==='land'?-h*.45:Math.sin(t*2+e.ph)*4);
// cast shadow on the tank floor: grounds the fish in the volume
ctx.save();ctx.fillStyle=`rgba(2,16,30,${.08+e.depth*.20})`;
ctx.beginPath();ctx.ellipse(x+w*.05,H*.968,w*.46,Math.max(2,w*.05),0,0,7);ctx.fill();ctx.restore();
ctx.save();ctx.translate(x,y);ctx.scale(.92+e.depth*.14,yComp*(.92+e.depth*.14));ctx.globalAlpha=1; // never translucent
ctx.shadowColor='rgba(0,0,0,.35)';ctx.shadowBlur=10*e.depth;ctx.shadowOffsetY=8*e.depth;
if(e.depth<.45)ctx.filter='blur(1.2px) saturate(.75) brightness(1.05)';else if(e.depth>.85)ctx.filter='saturate(1.15)';
fishShape(e,w,h,t);ctx.restore()});
if(!entities.length){ctx.fillStyle='#ffffffdd';ctx.font='bold 17px sans-serif';ctx.textAlign='center';ctx.fillText('このエリアは空きです。下のガチャで迎えよう',W/2,H*.55)}
ctx.restore(); // un-clip tank
// --- tank depth: inner side walls, floor, water surface, glass sheen ---
ctx.save();rr(tankX,top,tankW,tankH,lerp(20,6,ap));ctx.clip();
const inset=tankW*.085; // how far the back wall sits behind the glass
// left / right inner walls (trapezoids receding to the back wall)
[[tankX,1],[tankX+tankW,-1]].forEach(([ex,dir])=>{
 const wg3=ctx.createLinearGradient(ex,0,ex+dir*inset*1.7,0);
 wg3.addColorStop(0,'rgba(2,20,38,.66)');wg3.addColorStop(1,'rgba(2,20,38,0)');
 ctx.fillStyle=wg3;ctx.beginPath();
 ctx.moveTo(ex,top);ctx.lineTo(ex+dir*inset,top+tankH*.075);
 ctx.lineTo(ex+dir*inset,bot-tankH*.11);ctx.lineTo(ex,bot);ctx.closePath();ctx.fill()});
// tank floor / sand bed receding to the back
const flg=ctx.createLinearGradient(0,bot-tankH*.16,0,bot);
flg.addColorStop(0,'rgba(196,172,124,.18)');flg.addColorStop(.55,'rgba(176,150,104,.5)');flg.addColorStop(1,'rgba(74,60,38,.88)');
ctx.fillStyle=flg;ctx.beginPath();
ctx.moveTo(tankX,bot);ctx.lineTo(tankX+inset,bot-tankH*.11);
ctx.lineTo(tankX+tankW-inset,bot-tankH*.11);ctx.lineTo(tankX+tankW,bot);ctx.closePath();ctx.fill();
ctx.strokeStyle='rgba(255,240,200,.28)';ctx.lineWidth=1.2;
ctx.beginPath();ctx.moveTo(tankX+inset,bot-tankH*.11);ctx.lineTo(tankX+tankW-inset,bot-tankH*.11);ctx.stroke();
// water surface seen from slightly below + top inner wall
const tpg=ctx.createLinearGradient(0,top,0,top+tankH*.14);
tpg.addColorStop(0,'rgba(190,235,255,.5)');tpg.addColorStop(1,'rgba(190,235,255,0)');
ctx.fillStyle=tpg;ctx.beginPath();
ctx.moveTo(tankX,top);ctx.lineTo(tankX+tankW,top);
ctx.lineTo(tankX+tankW-inset,top+tankH*.075);ctx.lineTo(tankX+inset,top+tankH*.075);ctx.closePath();ctx.fill();
ctx.strokeStyle='rgba(255,255,255,.65)';ctx.lineWidth=1.6;
ctx.beginPath();for(let x=tankX+inset;x<=tankX+tankW-inset;x+=16)
 ctx.lineTo(x,top+tankH*.075+Math.sin(x*.05+t*2.2)*1.8);ctx.stroke();
// floor perspective grid + side-wall seams converging to the back wall
ctx.strokeStyle='rgba(255,240,200,.20)';ctx.lineWidth=1.1;
for(let k=0;k<=8;k++){const fx=tankX+tankW*k/8,bx=tankX+inset+(tankW-2*inset)*k/8;
 ctx.beginPath();ctx.moveTo(fx,bot);ctx.lineTo(bx,bot-tankH*.11);ctx.stroke()}
[.3,.55,.8].forEach(f=>{ctx.beginPath();
 ctx.moveTo(lerp(tankX,tankX+inset,f),lerp(bot,bot-tankH*.11,f));
 ctx.lineTo(lerp(tankX+tankW,tankX+tankW-inset,f),lerp(bot,bot-tankH*.11,f));ctx.stroke()});
ctx.strokeStyle='rgba(170,225,250,.16)';
[.22,.45,.68].forEach(f=>{ctx.beginPath();
 ctx.moveTo(tankX,top+tankH*f);ctx.lineTo(tankX+inset,top+tankH*(.075+f*.815));ctx.stroke();
 ctx.beginPath();ctx.moveTo(tankX+tankW,top+tankH*f);
 ctx.lineTo(tankX+tankW-inset,top+tankH*(.075+f*.815));ctx.stroke()});
// depth haze toward the back + diagonal glass sheen that shifts with your gaze
const hz2=ctx.createRadialGradient(W/2,(top+bot)/2,tankW*.18,W/2,(top+bot)/2,tankW*.72);
hz2.addColorStop(0,'rgba(40,130,190,0)');hz2.addColorStop(1,'rgba(16,80,140,.30)');
ctx.fillStyle=hz2;ctx.fillRect(tankX,top,tankW,tankH);
const sheenX=tankX+tankW*(.34-yaw*.30);
const sg2=ctx.createLinearGradient(sheenX,top,sheenX+tankW*.30,bot);
sg2.addColorStop(0,'rgba(255,255,255,0)');sg2.addColorStop(.45,'rgba(255,255,255,.17)');
sg2.addColorStop(.65,'rgba(255,255,255,.04)');sg2.addColorStop(1,'rgba(255,255,255,0)');
ctx.fillStyle=sg2;ctx.fillRect(tankX,top,tankW,tankH);
ctx.restore();
// faint reflection of visitors + ceiling lights ON the glass (sells the glass)
ctx.save();rr(tankX,top,tankW,tankH,lerp(20,6,ap));ctx.clip();
ctx.globalAlpha=.10-ap*.045;ctx.fillStyle='#dfeef8';
[-.26,.30].forEach((f,k)=>{const rx=W/2+f*W-yaw*W*.16,ry=bot-tankH*.02,rh=tankH*(.34+k*.05);
 ctx.beginPath();ctx.arc(rx,ry-rh*.86,rh*.11,0,7);ctx.fill();
 ctx.beginPath();ctx.ellipse(rx,ry-rh*.34,rh*.20,rh*.42,0,Math.PI,0);ctx.fill()});
ctx.globalAlpha=.16-ap*.07;ctx.strokeStyle='#ffe9bd';ctx.lineCap='round';
[.10,.19].forEach(f=>{ctx.lineWidth=3;ctx.beginPath();
 ctx.moveTo(tankX+tankW*.16-yaw*W*.12,top+tankH*f);
 ctx.lineTo(tankX+tankW*.58-yaw*W*.12,top+tankH*(f-.025));ctx.stroke()});
ctx.restore();
// thick glass + brass frame with bevel and sill ledge
ctx.save();ctx.lineJoin='round';
ctx.strokeStyle='rgba(6,24,40,.97)';ctx.lineWidth=lerp(17,9,ap);
rr(tankX,top,tankW,tankH,lerp(20,6,ap));ctx.stroke();
ctx.strokeStyle='rgba(201,163,92,.9)';ctx.lineWidth=2.2;
rr(tankX+4,top+4,tankW-8,tankH-8,lerp(17,5,ap));ctx.stroke();
// aqua glass-thickness edge inside the frame
ctx.strokeStyle='rgba(150,230,250,.75)';ctx.lineWidth=lerp(5,3.4,ap);
rr(tankX+9,top+9,tankW-18,tankH-18,lerp(14,4,ap));ctx.stroke();
ctx.strokeStyle='rgba(255,255,255,.45)';ctx.lineWidth=1.4;
rr(tankX+13,top+13,tankW-26,tankH-26,lerp(12,4,ap));ctx.stroke();
// sill ledge below the glass, catching tank light
const sillG=ctx.createLinearGradient(0,bot,0,bot+26);
sillG.addColorStop(0,'#1d4a6a');sillG.addColorStop(.25,'#123650');sillG.addColorStop(1,'#050f1a');
ctx.fillStyle=sillG;rr(tankX-10,bot+5,tankW+20,24,8);ctx.fill();
ctx.fillStyle='rgba(140,215,250,.35)';rr(tankX-10,bot+5,tankW+20,4,2);ctx.fill();
ctx.restore();
// passing pillar between tanks (sweeps across your view as you walk)
const frac2=walkX-Math.round(walkX);
if(Math.abs(frac2)>.13){const px=W/2-frac2*W*1.18,pw=W*(.055+Math.abs(frac2)*.13);
 const pg=ctx.createLinearGradient(px-pw/2,0,px+pw/2,0);
 pg.addColorStop(0,'#07182a');pg.addColorStop(.5,'#17415f');pg.addColorStop(1,'#051222');
 ctx.fillStyle=pg;ctx.beginPath();ctx.moveTo(px-pw*.62,0);ctx.lineTo(px+pw*.62,0);
 ctx.lineTo(px+pw*.5,H);ctx.lineTo(px-pw*.5,H);ctx.closePath();ctx.fill();
 ctx.fillStyle='rgba(255,214,140,.85)';ctx.beginPath();ctx.arc(px,H*.20,3.2,0,7);ctx.fill();
 const halo=ctx.createRadialGradient(px,H*.20,2,px,H*.20,34);
 halo.addColorStop(0,'rgba(255,214,140,.4)');halo.addColorStop(1,'rgba(255,214,140,0)');
 ctx.fillStyle=halo;ctx.beginPath();ctx.arc(px,H*.20,34,0,7);ctx.fill()}
// other visitors in front of you; you walk past them as you approach the glass
if(ap<.78){ctx.save();ctx.globalAlpha=Math.min(1,(.78-ap)/.5)*.97;
 const vs=1-ap*.34;ctx.translate(W/2,H);ctx.scale(vs,vs);ctx.translate(-W/2,-H);
 drawVisitorsReal(W,H,t);ctx.restore()}
// sign plate above the tank + hall minimap + controls hint
ctx.save();ctx.textAlign='center';
if(ap<.86){ctx.globalAlpha=Math.min(1,(.86-ap)/.3);
 ctx.fillStyle='rgba(5,22,36,.9)';rr(W*.5-118,Math.max(4,top-52),236,44,12);ctx.fill();
 ctx.strokeStyle='rgba(201,163,92,.8)';ctx.lineWidth=1.4;ctx.stroke();
 ctx.strokeStyle='rgba(232,207,150,.35)';ctx.lineWidth=1;rr(W*.5-113,Math.max(4,top-52)+5,226,34,9);ctx.stroke();
 ctx.fillStyle='#fdf6e3';ctx.font='600 19px "Hiragino Mincho ProN","Yu Mincho",serif';
 ctx.fillText(a.name+(cur==='pacific'?' ・ ショープール':''),W*.5,Math.max(4,top-52)+24);
 ctx.font='11px sans-serif';ctx.fillStyle='#c9a35c';ctx.fillText(a.desc,W*.5,Math.max(4,top-52)+38);
 ctx.globalAlpha=1}
AREAS.forEach((ar,i)=>{const mx2=W*.5+(i-(AREAS.length-1)/2)*30,my=H-176;
 ctx.fillStyle=i===areaIndex(cur)?'#ffb020':'rgba(255,255,255,.45)';
 ctx.beginPath();ctx.arc(mx2,my,i===areaIndex(cur)?6.5:4.2,0,7);ctx.fill()});
if(!moving){ctx.font='12px sans-serif';const hint='スティック上／ピンチでガラスに近づく ・ ドラッグで見回す';
 const hw=Math.min(W-24,((ctx.measureText&&ctx.measureText(hint)&&ctx.measureText(hint).width)||hint.length*12)+28);ctx.fillStyle='rgba(5,22,36,.78)';
 rr(W*.5-hw/2,H-168,hw,24,12);ctx.fill();ctx.strokeStyle='rgba(201,163,92,.55)';ctx.lineWidth=1;ctx.stroke();
 ctx.fillStyle='rgba(253,246,227,.95)';ctx.fillText(hint,W*.5,H-152)}
ctx.restore();
// glass reflection
const gg=ctx.createLinearGradient(0,0,W,H);gg.addColorStop(0,'rgba(255,255,255,.16)');gg.addColorStop(.35,'rgba(255,255,255,0)');gg.addColorStop(1,'rgba(255,255,255,.07)');ctx.save();rr(tankX,top,tankW,tankH,lerp(20,6,ap));ctx.clip();ctx.fillStyle=gg;ctx.fillRect(0,0,W,H);ctx.restore();const vg=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*.34,W/2,H/2,Math.max(W,H)*.78);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,12,28,.34)');ctx.fillStyle=vg;ctx.fillRect(0,0,W,H);ctx.fillStyle='rgba(255,255,255,.10)';ctx.beginPath();ctx.moveTo(W*.08,0);ctx.lineTo(W*.30,0);ctx.lineTo(W*.10,H);ctx.lineTo(-W*.04,H);ctx.closePath();ctx.fill();
if(viewTrans>0){ctx.fillStyle=`rgba(3,14,26,${viewTrans*.42})`;ctx.fillRect(0,0,W,H)}
if(showAnim)drawShow(W,H,t);
ctx.restore();}
requestAnimationFrame(draw);
// --- Show: stadium pool ringed by stands, trainer signals, real repertoire ---
// Dolphin: hurdle jump / spin jump / ball-touch high jump / trainer ride.
// Orca: sky rocket / tail splash on the audience / high jump / rostrum ride.
function whistle(){if(!AC||S.muted)return;try{const o=AC.createOscillator(),g=AC.createGain();
 o.type='sine';o.frequency.setValueAtTime(2350,AC.currentTime);
 o.frequency.exponentialRampToValueAtTime(2900,AC.currentTime+.09);
 g.gain.setValueAtTime(.045,AC.currentTime);g.gain.exponentialRampToValueAtTime(.0001,AC.currentTime+.16);
 o.connect(g).connect(master);o.start();o.stop(AC.currentTime+.18)}catch(e){}}
function splashSound(big){if(!AC||S.muted)return;try{
 const len=AC.sampleRate*.5,buf=AC.createBuffer(1,len,AC.sampleRate),d=buf.getChannelData(0);
 for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,1.6);
 const src=AC.createBufferSource();src.buffer=buf;
 const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=big?900:1400;
 const g=AC.createGain();g.gain.value=big?.22:.13;
 src.connect(f).connect(g).connect(master);src.start()}catch(e){}}
function drawTrainer(x,y,h,pose,t){
 // photoreal-leaning trainer: wetsuit shading, skin, hair bun, posed arms/legs
 ctx.save();ctx.translate(x,y);const u=h/100;
 ctx.fillStyle='rgba(0,0,0,.35)';ctx.beginPath();ctx.ellipse(0,2,u*17,u*3.4,0,0,7);ctx.fill();
 const suit=ctx.createLinearGradient(-u*11,0,u*11,0);
 suit.addColorStop(0,'#0d1b28');suit.addColorStop(.45,'#274b66');suit.addColorStop(.72,'#16344c');suit.addColorStop(1,'#08141f');
 const skin=ctx.createRadialGradient(-u*2,-u*86,u*2,0,-u*84,u*11);
 skin.addColorStop(0,'#ffd9b8');skin.addColorStop(.6,'#f2c49b');skin.addColorStop(1,'#d99e6a');
 ctx.lineCap='round';
 // legs (pose: stand / ride / fly / swim)
 const legPose={stand:[[-6,-44,-8,-3],[6,-44,9,-3]],signal:[[-6,-44,-9,-3],[6,-44,9,-3]],
  ride:[[-5,-46,-13,-6],[6,-46,14,-8]],fly:[[-5,-46,-16,-14],[6,-46,18,-20]],
  wave:[[-6,-44,-8,-3],[6,-44,9,-3]]}[pose]||[[-6,-44,-8,-3],[6,-44,9,-3]];
 legPose.forEach(([x1,y1,x2,y2])=>{ctx.strokeStyle=suit;ctx.lineWidth=u*9.5;
  ctx.beginPath();ctx.moveTo(x1*u,y1*u);ctx.lineTo(x2*u,y2*u);ctx.stroke();
  ctx.fillStyle='#10161e';ctx.beginPath();ctx.ellipse(x2*u,y2*u,u*6.5,u*2.6,0,0,7);ctx.fill()});
 // torso with chest shading + team stripe
 ctx.fillStyle=suit;ctx.beginPath();
 ctx.moveTo(-u*10,-u*76);ctx.quadraticCurveTo(0,-u*82,u*10,-u*76);
 ctx.lineTo(u*8,-u*42);ctx.quadraticCurveTo(0,-u*38,-u*8,-u*42);ctx.closePath();ctx.fill();
 ctx.fillStyle='rgba(64,180,230,.85)';ctx.fillRect(-u*9.4,-u*68,u*18.8,u*4.6);
 ctx.fillStyle='rgba(255,255,255,.20)';ctx.beginPath();ctx.ellipse(-u*4,-u*62,u*3.4,u*13,.15,0,7);ctx.fill();
 // arms by pose: signal = one arm up with whistle hand; fly = spread; wave = waving
 const armPose={stand:[[-9,-72,-17,-46],[9,-72,17,-46]],
  signal:[[-9,-72,-18,-50],[9,-72,20,-96]],
  ride:[[-9,-72,-24,-62],[9,-72,24,-64]],
  fly:[[-9,-72,-30,-84],[9,-72,30,-88]],
  wave:[[-9,-72,-17,-46],[9,-72,22,-94+Math.sin(t*7)*5]]}[pose]||[[-9,-72,-17,-46],[9,-72,17,-46]];
 armPose.forEach(([x1,y1,x2,y2])=>{ctx.strokeStyle=suit;ctx.lineWidth=u*8;
  ctx.beginPath();ctx.moveTo(x1*u,y1*u);ctx.lineTo(x2*u,y2*u);ctx.stroke();
  ctx.fillStyle=skin;ctx.beginPath();ctx.arc(x2*u,y2*u,u*4.2,0,7);ctx.fill()});
 // head: face, hair with bun, goggles pushed up
 ctx.fillStyle=skin;ctx.beginPath();ctx.arc(0,-u*86,u*10.5,0,7);ctx.fill();
 ctx.fillStyle='#2a1c12';ctx.beginPath();ctx.arc(0,-u*90,u*10.8,Math.PI*.92,Math.PI*2.08);ctx.fill();
 ctx.beginPath();ctx.arc(u*8,-u*97,u*4.6,0,7);ctx.fill(); // bun
 ctx.strokeStyle='rgba(20,50,80,.9)';ctx.lineWidth=u*3.4;
 ctx.beginPath();ctx.moveTo(-u*9,-u*93);ctx.quadraticCurveTo(0,-u*97,u*9,-u*93);ctx.stroke();
 ctx.fillStyle='rgba(30,30,36,.85)';
 ctx.beginPath();ctx.arc(-u*3.6,-u*86,u*1.25,0,7);ctx.arc(u*3.6,-u*86,u*1.25,0,7);ctx.fill();
 ctx.strokeStyle='rgba(150,80,60,.8)';ctx.lineWidth=u*1.5;
 ctx.beginPath();ctx.arc(0,-u*81.5,u*3.4,.15*Math.PI,.85*Math.PI);ctx.stroke();
 ctx.restore()}
function drawCrowd(W,H,t,excite){
 // tiered stands wrapping the pool: rows of people, arms up when excited
 const skins=['#f2c49b','#e8b88a','#d99e6a','#f7cf9f'],tops=['#315a7a','#e85a6a','#2e7d6b','#f2b83a','#5a4a7a','#e8ecee','#c0392b','#1b7fae'];
 for(let row=0;row<5;row++){const y=H*(.155+row*.052),n=26-row*2,sc=.62+row*.17;
  ctx.fillStyle=row%2?'rgba(16,44,68,.92)':'rgba(22,58,86,.92)';
  ctx.fillRect(0,y+13*sc,W,15*sc);
  for(let i=0;i<n;i++){const seed=(row*31+i*17)%97;
   const x=W*(i+.5)/n+Math.sin(seed)*4,bob=Math.abs(Math.sin(t*(2.2+excite*2.4)+seed))*3.4*sc*(0.4+excite);
   const hy=y-bob;
   ctx.fillStyle=tops[seed%tops.length];
   rr(x-6.4*sc,hy,12.8*sc,15*sc,4*sc);ctx.fill();
   ctx.fillStyle=skins[seed%skins.length];
   ctx.beginPath();ctx.arc(x,hy-4.6*sc,4.9*sc,0,7);ctx.fill();
   ctx.fillStyle='rgba(30,22,16,.9)';
   ctx.beginPath();ctx.arc(x,hy-6.2*sc,4.9*sc,Math.PI,0);ctx.fill();
   if(excite>.45&&(seed%3!==0)){ctx.strokeStyle=tops[seed%tops.length];ctx.lineWidth=3.4*sc;ctx.lineCap='round';
    const wv=Math.sin(t*8+seed)*3*sc;
    ctx.beginPath();ctx.moveTo(x-5*sc,hy+3*sc);ctx.lineTo(x-10*sc,hy-9*sc+wv);
    ctx.moveTo(x+5*sc,hy+3*sc);ctx.lineTo(x+10*sc,hy-9*sc-wv);ctx.stroke()}}}}
function splashBurst(x,y,scale,phase,big){
 // deterministic droplets with gravity + mist + expanding ripples
 if(phase<0||phase>1)return;
 const n=big?90:56;
 for(let i=0;i<n;i++){const seed=(i*37)%101/101,ang=-Math.PI*(.12+seed*.76);
  const v=(big?230:165)*scale*(0.45+((i*53)%97)/97*.85);
  const px=x+Math.cos(ang)*v*phase,py=y+Math.sin(ang)*v*phase+330*scale*phase*phase;
  if(py>y+6)continue;
  ctx.fillStyle=`rgba(235,250,255,${.9*(1-phase)})`;
  ctx.beginPath();ctx.arc(px,py,(1.4+seed*3.2)*scale*(1-phase*.5),0,7);ctx.fill()}
 const mist=ctx.createRadialGradient(x,y-14*scale,2,x,y-14*scale,86*scale*(0.4+phase));
 mist.addColorStop(0,`rgba(255,255,255,${.5*(1-phase)})`);mist.addColorStop(1,'rgba(255,255,255,0)');
 ctx.fillStyle=mist;ctx.beginPath();ctx.arc(x,y-14*scale,86*scale*(0.4+phase),0,7);ctx.fill();
 ctx.strokeStyle=`rgba(255,255,255,${.65*(1-phase)})`;ctx.lineWidth=2.4*scale;
 [0.5,0.85,1.25].forEach((f,k)=>{ctx.beginPath();
  ctx.ellipse(x,y,(26+phase*150*f)*scale,(6+phase*30*f)*scale,0,0,7);ctx.stroke()})}
function drawShow(W,H,t){
 const DUR=12.6,p=(t-showAnim.t)/DUR;
 if(p>1){showAnim=null;return}
 const sp=showAnim.sp,big=showAnim.big;
 const acts=sp.type==='orca'?['signal','skyrocket','tailsplash','highjump','ride']
  :sp.type==='dolphin'?['signal','hurdle','spin','ball','ride']
  :['signal','hurdle','spin','ball','ride'];
 const actDur=DUR/acts.length,ai=Math.min(acts.length-1,Math.floor((t-showAnim.t)/actDur));
 const act=acts[ai],ap=((t-showAnim.t)-ai*actDur)/actDur;
 if(showAnim.actIdx!==ai){showAnim.actIdx=ai;
  if(act==='signal')whistle();else{whistle();setTimeout(()=>splashSound(big),act==='tailsplash'?650:420);cheer()}}
 const actName={signal:'トレーナーの合図',hurdle:'ハードルジャンプ',spin:'スピンジャンプ',
  ball:'ボールタッチ・ハイジャンプ',ride:big?'トレーナーを乗せて回遊':'トレーナーを背に乗せて',
  skyrocket:'スカイロケット',tailsplash:'テールスプラッシュ！',highjump:'ハイジャンプ'}[act];
 const excite=act==='signal'?.25:.55+Math.sin(Math.min(1,ap)*Math.PI)*.45;
 // --- stadium: sky, stands, pool ---
 const sky=ctx.createLinearGradient(0,0,0,H*.5);
 sky.addColorStop(0,S.night?'#0a1e38':'#7ec8ee');sky.addColorStop(1,S.night?'#16365a':'#d8f2fd');
 ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
 if(!S.night){ctx.fillStyle='rgba(255,250,220,.95)';ctx.beginPath();ctx.arc(W*.86,H*.075,24,0,7);ctx.fill();
  const sun=ctx.createRadialGradient(W*.86,H*.075,8,W*.86,H*.075,86);
  sun.addColorStop(0,'rgba(255,244,190,.55)');sun.addColorStop(1,'rgba(255,244,190,0)');
  ctx.fillStyle=sun;ctx.fillRect(W*.86-86,H*.075-86,172,172);
  ctx.fillStyle='rgba(255,255,255,.85)';
  [[.16,.06,52],[.42,.045,38],[.66,.08,44]].forEach(([fx,fy,r])=>{
   ctx.beginPath();ctx.ellipse(W*fx,H*fy,r,r*.34,0,0,7);ctx.ellipse(W*fx+r*.5,H*fy+4,r*.62,r*.28,0,0,7);ctx.fill()})}
 // roof arc + banners + light beams
 ctx.strokeStyle='rgba(10,42,68,.85)';ctx.lineWidth=13;
 ctx.beginPath();ctx.arc(W/2,H*.52,W*.72,Math.PI*1.12,Math.PI*1.88);ctx.stroke();
 ctx.strokeStyle='rgba(201,163,92,.8)';ctx.lineWidth=2.4;
 ctx.beginPath();ctx.arc(W/2,H*.52,W*.72,Math.PI*1.12,Math.PI*1.88);ctx.stroke();
 drawCrowd(W,H,t,excite);
 const poolY=H*.60;
 // stage platform at the back of the pool
 ctx.fillStyle='#e8f2f6';rr(W*.30,poolY-H*.028,W*.40,H*.034,8);ctx.fill();
 ctx.fillStyle='rgba(20,90,140,.35)';rr(W*.30,poolY+H*.002,W*.40,5,3);ctx.fill();
 // pool water with perspective, lane sheen, caustic sparkle
 const wg=ctx.createLinearGradient(0,poolY,0,H);
 wg.addColorStop(0,'#3fb6e8');wg.addColorStop(.35,'#1593cf');wg.addColorStop(1,'#075a94');
 ctx.fillStyle=wg;ctx.beginPath();
 ctx.moveTo(-W*.06,H);ctx.lineTo(W*.06,poolY);ctx.lineTo(W*.94,poolY);ctx.lineTo(W*1.06,H);ctx.closePath();ctx.fill();
 ctx.strokeStyle='rgba(255,255,255,.5)';ctx.lineWidth=2;
 ctx.beginPath();for(let x=0;x<=W;x+=16)ctx.lineTo(x,poolY+Math.sin(x*.05+t*2.6)*2);ctx.stroke();
 for(let i=0;i<46;i++){const sx=((i*173)%1000)/1000*W,sy=poolY+((i*97)%1000)/1000*(H-poolY);
  ctx.fillStyle=`rgba(255,255,255,${.10+.22*Math.abs(Math.sin(t*2.4+i))})`;
  ctx.beginPath();ctx.ellipse(sx,sy,7+((i*13)%16),1.8,0,0,7);ctx.fill()}
 // water curtain jets at the finale
 if(ai===acts.length-1){ctx.strokeStyle='rgba(210,245,255,.65)';ctx.lineCap='round';
  for(let i=0;i<9;i++){const jx=W*(.10+i*.10),jh=H*(.20+.07*Math.sin(t*3+i));
   ctx.lineWidth=3.2;ctx.beginPath();ctx.moveTo(jx,poolY+6);
   ctx.quadraticCurveTo(jx+8,poolY-jh,jx+22,poolY+10);ctx.stroke()}}
 const showLen=realLengthPx(sp.size,.94,W)*(big?1.22:1.14);
 const trainerH=realLengthPx(170,.94,W)*1.14;
 const e={sp,dir:1,ph:0,mode:'water',depth:.92};
 const arc=(x0,x1,hgt)=>{const x=lerp(x0,x1,ap),y=poolY-Math.sin(ap*Math.PI)*hgt;
  const rot=Math.atan2(-Math.cos(ap*Math.PI)*hgt*Math.PI,(x1-x0))*0.9;return[x,y,rot]};
 let trainerPose='signal',trainerX=W*.5,trainerY=poolY-H*.028;
 if(act==='signal'){
  // animal surfaces in front of the stage, trainer gives the hand signal
  const bobY=poolY+Math.sin(t*2.2)*3;
  ctx.save();ctx.translate(W*.5,bobY+showLen*.10);
  ctx.globalAlpha=.96;fishShape(e,showLen,showLen*.36,t);ctx.restore();
  ctx.strokeStyle='rgba(255,255,255,.6)';ctx.lineWidth=2;
  ctx.beginPath();ctx.ellipse(W*.5,poolY+4,showLen*.55,9,0,0,7);ctx.stroke();
  drawTrainer(trainerX,trainerY,trainerH,'signal',t);
 }else if(act==='hurdle'||act==='spin'||act==='highjump'){
  // hurdle bar across the pool
  if(act==='hurdle'){ctx.strokeStyle='#e8ecee';ctx.lineWidth=5;ctx.lineCap='round';
   ctx.beginPath();ctx.moveTo(W*.5,poolY+8);ctx.lineTo(W*.5,poolY-H*.17);ctx.stroke();
   ctx.strokeStyle='#ff4757';ctx.lineWidth=7;
   ctx.beginPath();ctx.moveTo(W*.34,poolY-H*.17);ctx.lineTo(W*.66,poolY-H*.17);ctx.stroke();
   ctx.fillStyle='#fff';for(let i=0;i<5;i++)ctx.fillRect(W*(.365+i*.062),poolY-H*.17-3.5,12,7)}
  const hgt=H*(act==='highjump'?.40:act==='spin'?.34:.30)*(big?1.12:1);
  const [x,y,rot]=arc(W*.14,W*.86,hgt);
  splashBurst(W*.14,poolY+4,big?1.25:.9,ap*2.1,big);
  ctx.save();ctx.translate(x,y);ctx.rotate(rot);
  if(act==='spin')ctx.scale(Math.cos(ap*Math.PI*4)*.92+.08,1); // barrel roll
  ctx.shadowColor='rgba(0,30,60,.4)';ctx.shadowBlur=14;ctx.shadowOffsetY=12;
  fishShape(e,showLen,showLen*.36,t);ctx.restore();
  // droplets trailing off the body
  for(let i=0;i<22;i++){const seed=(i*41)%97/97;
   ctx.fillStyle=`rgba(240,252,255,${.75*(1-ap*.6)})`;
   ctx.beginPath();ctx.arc(x-showLen*.4+seed*showLen*.8,y+showLen*.16+seed*36*ap+((i*29)%23),1.6+seed*2.4,0,7);ctx.fill()}
  splashBurst(W*.86,poolY+4,big?1.45:1.05,(ap-.72)*3.4,big);
  drawTrainer(trainerX,trainerY,trainerH,ap>.75?'wave':'signal',t);
 }else if(act==='ball'){
  // hanging ball on a long bar; nose touches it at the peak, ball swings
  const ballX=W*.56,ballY=poolY-H*.415,swing=ap>.5?Math.sin((ap-.5)*Math.PI*3)*.5*(1-ap):0;
  ctx.strokeStyle='rgba(40,60,80,.9)';ctx.lineWidth=3.4;
  ctx.beginPath();ctx.moveTo(W*.5,H*.045);ctx.lineTo(ballX+Math.sin(swing)*44,ballY-17);ctx.stroke();
  const bx=ballX+Math.sin(swing)*44,by=ballY+Math.abs(Math.sin(swing))*8;
  const bg2=ctx.createRadialGradient(bx-6,by-7,3,bx,by,19);
  bg2.addColorStop(0,'#ffb3ab');bg2.addColorStop(.5,'#ff4757');bg2.addColorStop(1,'#c81e3a');
  ctx.fillStyle=bg2;ctx.beginPath();ctx.arc(bx,by,17,0,7);ctx.fill();
  ctx.fillStyle='rgba(255,255,255,.75)';ctx.beginPath();ctx.ellipse(bx-6,by-7,5,3.4,-.6,0,7);ctx.fill();
  const [x,y,rot]=arc(W*.20,W*.80,H*.40);
  splashBurst(W*.20,poolY+4,.95,ap*2.1,false);
  ctx.save();ctx.translate(x,y);ctx.rotate(rot*.82);
  ctx.shadowColor='rgba(0,30,60,.4)';ctx.shadowBlur=14;ctx.shadowOffsetY=12;
  fishShape(e,showLen,showLen*.36,t);ctx.restore();
  if(ap>.44&&ap<.62){ctx.strokeStyle=`rgba(255,230,150,${1-Math.abs(ap-.53)*9})`;ctx.lineWidth=3;
   ctx.beginPath();ctx.arc(bx,by,26+Math.abs(ap-.53)*160,0,7);ctx.stroke()}
  splashBurst(W*.80,poolY+4,1.1,(ap-.74)*3.6,false);
  drawTrainer(trainerX,trainerY,trainerH,ap>.7?'wave':'signal',t);
 }else if(act==='skyrocket'){
  // orca rises vertically and launches the trainer off its rostrum
  const rise=Math.sin(Math.min(1,ap*1.15)*Math.PI*.5);
  const oy=poolY+showLen*.30-rise*showLen*.78;
  ctx.save();ctx.translate(W*.5,oy);ctx.rotate(-Math.PI/2+Math.sin(ap*Math.PI)*.35);
  ctx.shadowColor='rgba(0,30,60,.45)';ctx.shadowBlur=16;ctx.shadowOffsetY=14;
  fishShape(e,showLen,showLen*.36,t);ctx.restore();
  splashBurst(W*.5,poolY+6,1.5,ap*1.7,true);
  const launch=clamp((ap-.30)/.62,0,1);
  const tx=W*.5+launch*W*.20,ty=oy-showLen*.52-Math.sin(launch*Math.PI)*H*.30+launch*launch*H*.16;
  drawTrainer(tx,ty,trainerH,launch<.85?'fly':'wave',t);
  if(launch>.9)splashBurst(tx,poolY+8,1.0,(launch-.9)*9,false);
 }else if(act==='tailsplash'){
  // tail slaps the surface and sheets water over the front rows (and camera)
  const slap=Math.sin(clamp(ap*1.25,0,1)*Math.PI);
  ctx.save();ctx.translate(W*.5,poolY+showLen*.16);ctx.rotate(Math.PI*.86-slap*.5);
  fishShape(e,showLen,showLen*.36,t);ctx.restore();
  splashBurst(W*.5,poolY+4,1.65,ap*1.5,true);
  if(ap>.34){const f=clamp((ap-.34)/.5,0,1);
   for(let i=0;i<70;i++){const seed=(i*47)%101/101,seed2=(i*31)%89/89;
    const px=W*(.5+(seed-.5)*1.15*f),py=poolY-H*.06-f*H*.34+seed2*H*.30*f+160*f*f;
    ctx.fillStyle=`rgba(238,250,255,${.85*(1-f*.55)})`;
    ctx.beginPath();ctx.arc(px,py,1.8+seed2*3.6,0,7);ctx.fill()}
   // droplets on the camera lens
   for(let i=0;i<16;i++){const seed=(i*61)%101/101,seed2=(i*43)%97/97;
    ctx.fillStyle=`rgba(220,245,255,${.34*f})`;
    ctx.beginPath();ctx.arc(seed*W,H*(.25+seed2*.7),3+seed2*7,0,7);ctx.fill();
    ctx.fillStyle=`rgba(255,255,255,${.5*f})`;
    ctx.beginPath();ctx.arc(seed*W-2,H*(.25+seed2*.7)-2,1.4,0,7);ctx.fill()}}
  drawTrainer(W*.30,trainerY,trainerH,'wave',t);
 }else if(act==='ride'){
  // trainer rides the back / rostrum across the pool, wake trailing
  const x=lerp(W*.12,W*.88,ap),y=poolY+Math.sin(t*2.6)*3;
  ctx.strokeStyle='rgba(255,255,255,.75)';ctx.lineWidth=3;ctx.lineCap='round';
  for(let k=0;k<3;k++){ctx.beginPath();
   ctx.moveTo(x-showLen*.45,y+8+k*7);
   ctx.quadraticCurveTo(x-showLen*.85,y+14+k*10,x-showLen*1.25,y+6+k*13);ctx.stroke()}
  splashBurst(x-showLen*.5,poolY+6,.8,.35+Math.sin(t*5)*.12,big);
  ctx.save();ctx.translate(x,y+showLen*.10);
  ctx.shadowColor='rgba(0,30,60,.4)';ctx.shadowBlur=12;ctx.shadowOffsetY=10;
  fishShape(e,showLen,showLen*.36,t);ctx.restore();
  drawTrainer(x+showLen*.06,y-showLen*.10,trainerH,'ride',t);
 }
 // title plate + act name + progress dots
 ctx.save();ctx.textAlign='center';
 ctx.fillStyle='rgba(5,22,36,.88)';rr(W*.5-132,14,264,58,14);ctx.fill();
 ctx.strokeStyle='rgba(201,163,92,.85)';ctx.lineWidth=1.4;ctx.stroke();
 ctx.fillStyle='#fdf6e3';ctx.font='600 20px "Hiragino Mincho ProN","Yu Mincho",serif';
 ctx.fillText(showAnim.title,W*.5,40);
 ctx.font='13px sans-serif';ctx.fillStyle='#e8cf96';ctx.fillText(actName,W*.5,61);
 acts.forEach((_,i)=>{ctx.fillStyle=i===ai?'#ffb020':'rgba(255,255,255,.5)';
  ctx.beginPath();ctx.arc(W*.5+(i-(acts.length-1)/2)*18,84,i===ai?5:3.4,0,7);ctx.fill()});
 ctx.restore();
 const vg=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*.42,W/2,H/2,Math.max(W,H)*.82);
 vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,16,36,.30)');
 ctx.fillStyle=vg;ctx.fillRect(0,0,W,H);
}
// pointer: drag = look around (yaw/pitch). Tap a corridor tank = frontal view.
// Pinch / wheel in frontal view = step to/from the glass.
// Decor can be dragged once you are close to the glass (approach > .45).
let pointers=new Map(),pinchD=0,tapStart=null;
function pointInQuad(x,y,pts){let inside=false;
 for(let i=0,j=pts.length-1;i<pts.length;j=i++){
  const xi=pts[i][0],yi=pts[i][1],xj=pts[j][0],yj=pts[j][1];
  if(((yi>y)!==(yj>y))&&(x<(xj-xi)*(y-yi)/(yj-yi)+xi))inside=!inside}
 return inside}
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);
pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
if(pointers.size===1){tapStart={x:e.clientX,y:e.clientY,t:Date.now()};
 if(mode==='walk'){const r=cv.getBoundingClientRect();
  const hit=[...tankQuads].reverse().find(q=>pointInQuad(e.clientX-r.left,e.clientY-r.top,q.pts));
  pendingTank=hit?hit.areaId:null}}
dragDecor=null;
if(mode==='view'&&approach>.45&&tankRect){const r=cv.getBoundingClientRect();
 const x=(e.clientX-r.left-tankRect.x)/tankRect.w,y=(e.clientY-r.top-tankRect.y)/tankRect.h;
 dragDecor=[...S.decor].reverse().find(d=>d.area===cur&&Math.abs(d.x-x)<.09&&Math.abs(d.y-y)<.09)||null}});
cv.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId))return;const old=pointers.get(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
if(pointers.size===2){const p=[...pointers.values()],d=Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);
 if(pinchD&&mode==='view')approachTarget=clamp01(approachTarget+(d-pinchD)/230);pinchD=d;tapStart=null}
else if(dragDecor&&tankRect){const r=cv.getBoundingClientRect();
 dragDecor.x=Math.max(.03,Math.min(.97,(e.clientX-r.left-tankRect.x)/tankRect.w));
 dragDecor.y=Math.max(.05,Math.min(.97,(e.clientY-r.top-tankRect.y)/tankRect.h))}
else{const dx=e.clientX-old.x,dy=e.clientY-old.y;
 yawTarget=clamp(yawTarget-dx/cv.clientWidth*1.7,-1,1);
 pitchTarget=clamp(pitchTarget+dy/cv.clientHeight*1.1,-.7,.7);
 if(mode==='view'&&Math.abs(dy)>Math.abs(dx)*1.6)
  approachTarget=clamp01(approachTarget-dy/cv.clientHeight*1.15)}});
const endP=e=>{const wasTap=tapStart&&pointers.size===1&&Date.now()-tapStart.t<560&&
 Math.hypot(e.clientX-tapStart.x,e.clientY-tapStart.y)<20;
 pointers.delete(e.pointerId);pinchD=0;
 if(dragDecor){dragDecor=null;save()}
 else if(wasTap&&mode==='walk'){const r=cv.getBoundingClientRect();
  const x=e.clientX-r.left,y=e.clientY-r.top;
  let hit=[...tankQuads].reverse().find(q=>pointInQuad(x,y,q.pts));
  if(!hit){ // forgiving fallback: nearest tank centre within reach
   let best=1e9;for(const q of tankQuads){const cx=q.pts.reduce((s,p)=>s+p[0],0)/4,cy=q.pts.reduce((s,p)=>s+p[1],0)/4;
    const d=Math.hypot(x-cx,y-cy);if(d<best){best=d;hit=q}}
   if(best>Math.max(120,cv.clientWidth*.42))hit=null}
  if(hit)enterView(hit.areaId);else pendingTank=null}
 tapStart=null};
cv.addEventListener('pointerup',endP);
cv.addEventListener('pointercancel',e=>{pointers.delete(e.pointerId);pinchD=0;tapStart=null;dragDecor=null});
cv.addEventListener('wheel',e=>{e.preventDefault();
 if(mode==='view')approachTarget=clamp01(approachTarget+(e.deltaY<0?.13:-.13));
 else pos=clamp(pos+(e.deltaY<0?.22:-.22),-.85,AREAS.length-.15)},{passive:false});
// --- joystick: left thumb walks/runs; knob follows the finger, springs back ---
(function(){const joyEl=$('#joy'),knob=$('#joyKnob'),label=$('#joyLabel');
 if(!joyEl)return;let joyId=null;
 function setKnob(dx,dy){knob.style.transform=`translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px))`}
 function update(e){const r=joyEl.getBoundingClientRect();
  let dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2);
  const max=r.width/2-8,d=Math.hypot(dx,dy);
  if(d>max){dx=dx/d*max;dy=dy/d*max}
  joy.x=dx/max;joy.y=dy/max;joy.mag=Math.min(1,Math.hypot(joy.x,joy.y));
  if(joy.mag<.14){joy.x=0;joy.y=0;joy.mag=0}
  setKnob(dx,dy);
  if(label)label.textContent=joy.mag>.92||runMode?'走る':'歩く'}
 joyEl.addEventListener('pointerdown',e=>{e.preventDefault();joyEl.setPointerCapture(e.pointerId);
  joyId=e.pointerId;joy.active=true;try{audio()}catch(err){}update(e)});
 joyEl.addEventListener('pointermove',e=>{if(e.pointerId===joyId)update(e)});
 const endJoy=e=>{if(e.pointerId!==joyId)return;joyId=null;joy.active=false;
  joy.x=0;joy.y=0;joy.mag=0;setKnob(0,0);if(label)label.textContent=runMode?'走る':'歩く'};
 joyEl.addEventListener('pointerup',endJoy);joyEl.addEventListener('pointercancel',endJoy)})();
// --- run toggle + back to corridor + keyboard (WASD/arrows, Shift = run) ---
(function(){const rb=$('#runBtn');
 function syncRun(){if(!rb)return;rb.classList.toggle('on',runMode);
  rb.setAttribute('aria-pressed',runMode?'true':'false');
  const st=$('#runState');if(st)st.textContent=runMode?'走る':'歩く';
  const small=rb.querySelector('small');if(small)small.textContent=runMode?'タップで歩く':'タップで走る';
  const label=$('#joyLabel');if(label&&!joy.active)label.textContent=runMode?'走る':'歩く'}
 if(rb)rb.addEventListener('click',()=>{runMode=!runMode;syncRun();sfx(runMode?760:520)});
 syncRun();
 const bb=$('#backBtn');if(bb)bb.addEventListener('click',exitView);
 addEventListener('keydown',e=>{const k=e.key.toLowerCase();
  if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k))e.preventDefault();
  if(k==='shift')keys.add('shift');else keys.add(k);
  if(k==='escape'&&mode==='view')exitView()});
 addEventListener('keyup',e=>{const k=e.key.toLowerCase();
  keys.delete(k==='shift'?'shift':k)});
 addEventListener('blur',()=>keys.clear())})();
// modal UI (open/close and menu binding are defined near the top)
$('#close').onclick=close;modal.addEventListener('click',e=>{if(e.target===modal)close()});
const rarityName=r=>starIcons(r);document.querySelectorAll('[data-icon]').forEach(e=>e.innerHTML=realIcon(e.dataset.icon));$('#close').innerHTML=realIcon('close');
function pick(pool,premium){let r=Math.random(),rar;if(premium){rar=r<.12?4:r<.45?3:2}else{rar=r<.03?4:r<.15?3:r<.45?2:1}
let c=pool.filter(s=>s.rarity===rar);if(!c.length)c=pool;return c[Math.floor(Math.random()*c.length)]}
function doGacha(kind,count){const cost=kind==='premium'?(count===10?9000:750):(count===10?2250:250);
if(S.coins<cost)return toast('コインが足りない（あと'+(cost-S.coins)+'）');
if(totalCount()+count>capacity()+20)return toast('水槽がいっぱい。経営でスタッフを増やして容量アップ');
S.coins-=cost;let pool=kind==='area'?SPECIES.filter(s=>s.area===cur):SPECIES;let results=[];
for(let i=0;i<count;i++){let sp=pick(pool,kind==='premium');results.push(sp)}
if(kind==='premium'&&count===10){const un=SPECIES.filter(s=>!S.owned[s.id]);if(un.length)results[0]=un[Math.floor(Math.random()*un.length)];
if(!results.some(s=>s.rarity>=3))results[1]=pick(SPECIES.filter(s=>s.rarity>=3),true)}
if(count===10&&kind!=='premium'&&!results.some(s=>s.rarity>=2))results[0]=pick(pool.filter(s=>s.rarity>=2),false);
let refund=0;results.forEach(sp=>{if(S.owned[sp.id]&&Math.random()<0){} if(!S.discovered.includes(sp.id))S.discovered.push(sp.id);
if(S.owned[sp.id]>=3){const v=Math.min(900,Math.floor(200+sp.rarity*80));refund+=v}else S.owned[sp.id]=(S.owned[sp.id]||0)+1});
S.coins+=refund;S.happy=Math.min(100,S.happy+3);spawn();save();cheer();
open(`<h2>ガチャ結果</h2><div class="result">${results.map(s=>`<div class="rare${s.rarity} resultRow"><span class="speciesMini">${speciesArt(s,true)}</span><span>${rarityName(s.rarity)} ${s.name} <span class="small">${areaById(s.area).name}</span></span></div>`).join('')}</div>${refund?`<p>重複変換 +${refund}コイン</p>`:''}<button class="btn" onclick="close()">水槽を見る</button>`)}
function gachaUI(){open(`<h2>ガチャ</h2><p>コイン ${Math.floor(S.coins).toLocaleString()}｜図鑑 ${S.discovered.length}/143</p>
<button class="btn" onclick="doGacha('normal',1)">通常 1回 250</button><button class="btn" onclick="doGacha('normal',10)">通常 10連 2,250（星2以上1体確定）</button>
<button class="btn alt" onclick="doGacha('area',1)">${areaById(cur).name}エリア指定 1回 250</button><button class="btn alt" onclick="doGacha('area',10)">${areaById(cur).name}エリア指定 10連 2,250</button>
<h3>プレミアムガチャ</h3><p class="small">星2 55% / 星3 33% / 星4 12%。10連は未所持1体＋星3以上1体確定。</p>
<button class="btn" onclick="doGacha('premium',1)">プレミアム 1回 750</button><button class="btn" onclick="doGacha('premium',10)">プレミアム 10連 9,000（未所持確定）</button>`)}
function feedUI(){const list=ownedList().filter(s=>s.area===cur);open(`<h2>${areaById(cur).name}の餌やり</h2>${list.length?list.map(s=>`<div class="card"><div class="decorThumb">${speciesArt(s,true)}</div><b>${s.name}</b><span class="small">餌: ${s.food}｜満腹 ${Math.round(S.full[s.id]||50)}%</span><button class="btn" onclick="feedOne('${s.id}')">餌をあげる</button></div>`).join(''):'<p>このエリアに生き物がいないよ。</p>'}
<button class="btn alt" onclick="feedAll()">このエリア全員に餌（100コイン）</button>`)}
function feedOne(id){S.full[id]=100;S.happy=Math.min(100,S.happy+2);const sp=byId(id);for(let i=0;i<14;i++)foods.push({x:.2+Math.random()*.6,y:Math.random()*.25,t:performance.now()/1000});save();sfx(880);toast(sp.name+'に'+sp.food);close()}
function feedAll(){if(S.coins<100)return toast('コイン不足');S.coins-=100;ownedList().filter(s=>s.area===cur).forEach(s=>S.full[s.id]=100);for(let i=0;i<40;i++)foods.push({x:Math.random(),y:Math.random()*.3,t:performance.now()/1000});save();sfx(880);close();toast('餌やり完了')}
function dexUI(){open(`<h2>図鑑 ${S.discovered.length}/143</h2><div class="grid">${SPECIES.map(s=>{const got=S.discovered.includes(s.id);return `<div class="card"><div class="decorThumb">${speciesArt(s,got)}</div><b>${got?s.name:'？？？'}</b><span class="small">${areaById(s.area).name}｜${rarityName(s.rarity)}<br>${got?s.desc+'<br>大きさ約'+s.size+'cm｜餌 '+s.food:'未発見。エリア指定ガチャで狙える'}</span>${got&&S.owned[s.id]>=2?`<button class="btn" onclick="breed('${s.id}')">繁殖</button>`:''}${got?`<button class="btn alt" onclick="grow('${s.id}')">育てる Lv${S.levels[s.id]||1}</button>`:''}</div>`}).join('')}</div>`)}
function breed(id){if(totalCount()>=capacity())return toast('水槽がいっぱい（'+totalCount()+'/'+capacity()+'）。経営で容量を増やして');S.owned[id]++;save();spawn();toast(byId(id).name+'の赤ちゃん誕生');dexUI()}
function grow(id){const cost=200*((S.levels[id]||1));if(S.coins<cost)return toast('コイン不足');S.coins-=cost;S.levels[id]=(S.levels[id]||1)+1;S.happy=Math.min(100,S.happy+2);save();toast(byId(id).name+' Lv'+S.levels[id]+(S.levels[id]%5===0?' 進化！':''));dexUI()}
function showUI(){const dolphin=SPECIES.find(s=>s.name==='バンドウイルカ'),orca=SPECIES.find(s=>s.name==='シャチ');
const cap=SPECIES.filter(s=>S.owned[s.id]&&['dolphin','orca','seal','penguin','otter','whale'].includes(s.type));
open(`<h2>ショー</h2>
<button class="btn" ${S.owned[dolphin.id]?'':'disabled'} onclick="startShow('${dolphin.id}','イルカショー',false)">イルカショー ${S.owned[dolphin.id]?'':'（バンドウイルカが必要）'}</button>
<button class="btn" ${S.owned[orca.id]?'':'disabled'} onclick="startShow('${orca.id}','シャチショー',true)">シャチショー ${S.owned[orca.id]?'':'（シャチが必要）'}</button>
<button class="btn alt" ${cap.length?'':'disabled'} onclick="startShow('${cap.length?cap[Math.floor(Math.random()*cap.length)].id:''}','おまかせパフォーマンスショー',false)">おまかせパフォーマンス ${cap.length?'':'（ショーできる生き物が必要）'}</button>
<p class="small">インストラクターと一緒にジャンプして、吊りボールを鼻でタッチします。</p>`)}
function startShow(id,title,big){if(!id)return;close();enterView('pacific');approach=.3;approachTarget=.3;showAnim={sp:byId(id),t:performance.now()/1000,title,big,actIdx:-1};S.coins+=big?1200:700;S.visitors+=big?300:180;S.happy=Math.min(100,S.happy+5);save();cheer();toast(title+'！ +'+(big?1200:700)+'コイン')}
function decorUI(){open(`<h2>飾り（22種）</h2><p class="small">買うと今のエリアに置きます。水槽でドラッグして移動できます。</p><div class="grid">${DECOR.map(d=>`<div class="card"><div class="decorThumb">${decorIcon(d.name)}</div><b>${d.name}</b><span class="small">${d.price}コイン</span><button class="btn" onclick="buyDecor('${d.id}')">${areaById(cur).name}に置く</button></div>`).join('')}</div>
<h3>配置済み</h3>${S.decor.map((d,i)=>{const m=DECOR.find(x=>x.id===d.id);return `<div class="card"><span class="decorMini">${decorIcon(m.name)}</span> ${m.name}（${areaById(d.area).name}）<div class="row"><button class="btn" onclick="decorOp(${i},'big')">大きく</button><button class="btn" onclick="decorOp(${i},'small')">小さく</button><button class="btn" onclick="decorOp(${i},'rot')">回転</button><button class="btn" onclick="decorOp(${i},'del')">しまう</button></div></div>`}).join('')||'<p>まだないよ</p>'}`)}
function buyDecor(id){const d=DECOR.find(x=>x.id===id);if(S.coins<d.price)return toast('コイン不足');S.coins-=d.price;S.decor.push({id,area:cur,x:.5,y:.78,scale:1,rot:0});S.happy=Math.min(100,S.happy+2);save();toast(d.name+'を置いた');decorUI()}
function decorOp(i,op){const d=S.decor[i];if(op==='big')d.scale=Math.min(2,(d.scale||1)*1.2);if(op==='small')d.scale=Math.max(.4,(d.scale||1)*.85);if(op==='rot')d.rot=(d.rot||0)+.3;if(op==='del')S.decor.splice(i,1);save();decorUI()}
function manageUI(){const score=S.discovered.length*100+totalCount()*10+Math.floor(S.coins/100);
open(`<h2>経営</h2><p>来館者 ${S.visitors}｜幸福 ${Math.round(S.happy)}%｜水質 ${Math.round(S.water)}%<br>容量 ${totalCount()}/${capacity()}匹｜スコア ${score.toLocaleString()}</p>
<label>入館料（円）<input id="adm" type="number" value="${S.admission}" min="0" max="5000" step="100"></label><button class="btn" onclick="setAdmission()">入館料を設定</button>
<button class="btn" onclick="hire()">スタッフを増やす（3,000コイン）現在${S.staff}人・容量+10</button>
<button class="btn alt" onclick="clean()">掃除・水質回復（200コイン）</button>
<h3>ミッション</h3>${[['図鑑30種',S.discovered.length>=30,1000],['図鑑80種',S.discovered.length>=80,3000],['図鑑143種',S.discovered.length>=143,10000],['飾り5個',S.decor.length>=5,1000],['来館1000人',S.visitors>=1000,2000]].map((m,i)=>`<div class="card">${m[0]}：${m[1]?'達成':'未達成'} <button class="btn" ${m[1]&&!S.claimed.includes(i)?'':'disabled'} onclick="claim(${i},${m[2]})">${S.claimed.includes(i)?'受取済':'報酬 '+m[2]}</button></div>`).join('')}
<h3>自分の記録</h3><p>${S.name}｜図鑑 ${S.discovered.length}/143｜${totalCount()}匹｜${Math.floor(S.coins).toLocaleString()}コイン｜${score.toLocaleString()}点</p><p class="small">外版は端末ごとのセーブのため、共通ランキングはできません。</p>`)}
function setAdmission(){S.admission=Math.max(0,Math.min(5000,+$('#adm').value||0));save();toast('入館料 '+S.admission+'円')}
function hire(){if(S.coins<3000)return toast('コイン不足');S.coins-=3000;S.staff++;save();manageUI()}
function clean(){if(S.coins<200)return toast('コイン不足');S.coins-=200;S.water=100;S.happy=Math.min(100,S.happy+3);save();manageUI()}
function claim(i,v){S.claimed.push(i);S.coins+=v;save();manageUI()}
function photoUI(){open(`<h2>写真モード</h2><p>今の水槽を画像として保存・共有できます。</p><button class="btn" onclick="takePhoto()">写真を撮る</button>`)}
async function takePhoto(){close();await new Promise(r=>setTimeout(r,80));cv.toBlob(async b=>{const f=new File([b],'aquarium.png',{type:'image/png'});if(navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f],title:S.name});return}catch(e){}}
const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='aquarium.png';a.click()},'image/png')}
function settingsUI(){open(`<h2>設定</h2><label>水族館名<input id="aqname" value="${S.name}"></label><button class="btn" onclick="setName()">名前を変更</button>
<label>音量<input id="vol" type="range" min="0" max="100" value="${S.volume*100}"></label><button class="btn" onclick="setVol()">音量を設定</button>
<button class="btn alt" onclick="toggleMute()">${S.muted?'音を出す':'ミュート'}</button>
<p class="small">音は最初のタップで有効化されます。iPhoneの消音スイッチがオンだと鳴らないことがあります。</p>
<button class="btn" onclick="tutorial(0)">チュートリアルを見る</button>
<button class="btn" style="background:#c0392b" onclick="resetGame()">セーブをリセット</button>`)}
function setName(){S.name=$('#aqname').value.trim()||S.name;save();toast('名前を変更した')}
function setVol(){S.volume=$('#vol').value/100;if(master)master.gain.value=S.muted?0:S.volume;save()}
function toggleMute(){S.muted=!S.muted;if(master)master.gain.value=S.muted?0:S.volume;save();settingsUI()}
function resetGame(){if(confirm('本当にリセットしますか？')){localStorage.removeItem('aquarium-save-v1');location.reload()}}
const tut=[['ようこそ','一人称で館内を歩けます。左スティックで歩き、深く倒すか走るボタンで走れます。通路の左右の水槽をタップすると正面から見られます。'],['ガチャで集める','通常・エリア指定・プレミアムガチャで143種を集めよう。'],['来館者とコイン','来館者が増えるとコインが貯まります。飾りとショーで人気アップ。'],['餌とお世話','エリアごとに餌をあげて、水質と幸福を保とう。']];
function tutorial(i){S.tutorial=1;save();open(`<h2>${tut[i][0]}（${i+1}/4）</h2><div class="tutorialWrap">${tutorialArt(i)}</div><p>${tut[i][1]}</p>${i<3?`<button class="btn" onclick="tutorial(${i+1})">次へ</button>`:`<button class="btn" onclick="close()">はじめる</button>`}<button class="btn alt" onclick="close()">スキップ</button>`)}
// Bottom menu is bound by delegation near the top of this file.
$('#nameBtn').onclick=settingsUI;$('#dayBtn').onclick=()=>{S.night=!S.night;save()};
$('#soundBtn').onclick=()=>{audio();toggleMute();close()};
// visitors / economy tick + speech
const speeches=['ペンギンかわいい！','ジンベエザメ大きい！','チンアナゴいた！','また来たいね','ショー楽しみ！'];
setInterval(()=>{const gain=Math.round((S.admission/100)*(1+S.decor.length*.08)*(S.happy/70));S.coins+=gain;S.visitors+=Math.max(1,Math.round(gain/3));S.water=Math.max(35,S.water-.4);S.happy=Math.max(30,Math.min(100,S.happy+(S.water>70?.2:-.4)));$('#bubble').textContent=speeches[Math.floor(Math.random()*speeches.length)];save()},15000);
resize();renderHead();if(!S.tutorial)setTimeout(()=>tutorial(0),500);
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
