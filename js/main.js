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
const slotSide=i=>i%2===0?-1:1; // areas alternate left / right along the route
const joy={x:0,y:0,mag:0,active:false};
const keys=new Set();
// ===== Real-life scale: ONE linear px-per-cm at each camera distance =====
// No compression curve and no minimum size: at the same distance a 120cm
// capybara is exactly 15x an 8cm clownfish, a 115cm emperor penguin is
// 115/170 of a 170cm visitor, and a 700cm orca is 700/170 of that visitor.
// Apparent size changes only through true perspective (distance / depth).
function realLengthPx(sizeCm,pxPerCm){return Math.max(0,sizeCm)*pxPerCm}
// Physical tank dimensions (cm): window width / height / water depth.
const TANK_DIM={river:{w:520,h:210,d:185},fresh:{w:760,h:240,d:225},
 coral:{w:820,h:260,d:245},pacific:{w:2600,h:400,d:540},deep:{w:900,h:300,d:285},
 arctic:{w:1500,h:330,d:390},antarctic:{w:1700,h:350,d:430}};
const tankDim=id=>TANK_DIM[id]||TANK_DIM.coral;
// ===== Museum route: entrance -> corridor A -> corner -> corridor B ->
// stairs -> corridor C (2F) -> corner -> antarctic hall. pos = route units.
const AREA_POS=[0,1,2.25,3.25,4.85,5.85,7.10], ROUTE_MIN=-.92, ROUTE_MAX=7.78;
const ZONES=[
 {id:'A',name:'入口・1F 日本の川／淡水',floor:1,floorY:0,from:ROUTE_MIN,to:1.62,areas:[0,1],turn:1,next:'サンゴ礁・太平洋へ'},
 {id:'B',name:'1F サンゴ礁／太平洋・ショープール',floor:1,floorY:0,from:1.62,to:3.82,areas:[2,3],turn:0,next:'階段で2Fへ'},
 {id:'S',name:'階段・2Fへ',floor:1,floorY:0,from:3.82,to:4.48,areas:[],stairs:true,next:'深海・北極へ'},
 {id:'C',name:'2F 深海／北極',floor:2,floorY:3.2,from:4.48,to:6.48,areas:[4,5],turn:-1,next:'南極ホールへ'},
 {id:'D',name:'2F 南極ホール',floor:2,floorY:3.2,from:6.48,to:ROUTE_MAX,areas:[6],turn:0,next:'出口・展望'}];
const zoneAt=s=>ZONES.find(z=>s>=z.from&&s<z.to)||ZONES[ZONES.length-1];
const stairFrac=s=>Math.max(0,Math.min(1,(s-3.82)/.66));
const camHeightM=s=>{const f=stairFrac(s);return f*f*(3-2*f)*3.2}; // smooth climb
let lastZoneId=zoneAt(pos).id, turnYaw=0, zoneToastAt=0;
let walkX=AREA_POS[Math.max(0,AREAS.findIndex(a=>a.id===cur))], walking=0;
pos=Math.max(ROUTE_MIN,Math.min(ROUTE_MAX,walkX-.45)); lat=slotSide(Math.max(0,AREAS.findIndex(a=>a.id===cur)))*.30;
yawTarget=slotSide(Math.max(0,AREAS.findIndex(a=>a.id===cur)))*.35; lastZoneId=zoneAt(pos).id;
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
 if(mode==='view'){setArea(b.dataset.id);walkX=AREA_POS[i];approachTarget=.5;yawTarget=0}
 else{autoZ=AREA_POS[i]-.15;yawTarget=slotSide(i)*.55;toast(areaById(b.dataset.id).name+'へ館内を歩くよ')}});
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
  const onStairs=zoneAt(pos).stairs;
  // stairs: slower climbing up, careful coming down; no running flat-out
  const stairMul=onStairs?(velZ>=0?.58:.72):1;
  let dz=-iy*(isRunning?1.45:.58)*Math.max(mag,.0)*stairMul, dl=ix*(isRunning?1.7:.95)*Math.max(mag,.0)*(onStairs?.45:1);
  if(autoZ!=null){const d=autoZ-pos;
   if(Math.abs(d)<.04){autoZ=null;dz=0}else dz=clamp(d*1.6,-1,1)*(isRunning?1.45:.58)*stairMul}
  velZ+=(dz-velZ)*accel; velLat+=(dl-velLat)*accel;
  pos=clamp(pos+velZ*dt,ROUTE_MIN,ROUTE_MAX);
  lat=clamp(lat+velLat*dt,onStairs?-.42:-.84,onStairs?.42:.84);
  if(pos<=ROUTE_MIN||pos>=ROUTE_MAX)velZ=0;
  walkX=pos;
  speedNorm=clamp(Math.hypot(velZ/1.45,velLat/1.7),0,1);
  // nearest tank along the route (not by index: bends/stairs sit between)
  let ni=0,nd=1e9;AREA_POS.forEach((p,i)=>{const d=Math.abs(pos-p);if(d<nd){nd=d;ni=i}});
  if(AREAS[ni].id!==cur&&nd<.62)setArea(AREAS[ni].id);
  // crossing a corner / stairs: head turns, sign toast, new space opens
  const z=zoneAt(pos);
  if(z.id!==lastZoneId){const prev=ZONES.find(x=>x.id===lastZoneId);
   turnYaw=(z.id==='S'||prev&&prev.id==='S')?0:(prev&&prev.turn?prev.turn*.9:-.9);
   lastZoneId=z.id;
   if(performance.now()-zoneToastAt>1200){zoneToastAt=performance.now();
    toast(z.stairs?(velZ>=0?'階段を登って2Fへ':'階段を降りて1Fへ'):z.name)}}
 }else{
  const da=-iy*(isRunning?.85:.42)*mag;
  velA+=(da-velA)*accel;
  if(mag>0){approach=clamp01(approach+velA*dt);approachTarget=approach}
  if(ix)yawTarget=clamp(yawTarget+ix*dt*1.6,-1.15,1.15);
  speedNorm=clamp(Math.abs(velA)/.85,0,1);
 }
 walking=speedNorm;
 if(speedNorm>.04){stepPhase+=dt*(isRunning?11.5:7.6)*(.45+speedNorm);
  const step=Math.floor(stepPhase/Math.PI);
  if(step!==lastStep){lastStep=step;footstep(isRunning)}}
 yaw+=(yawTarget-yaw)*Math.min(1,dt*8);
 pitch+=(pitchTarget-pitch)*Math.min(1,dt*8);
 turnYaw*=Math.pow(.22,dt); // corner turn settles into the new corridor
 if(mode==='walk'&&!joy.active&&Math.abs(yawTarget)>.02)yawTarget*=Math.pow(.82,dt);
}
function enterView(areaId){mode='view';setArea(areaId);walkX=AREA_POS[areaIndex(areaId)];
 approach=.06;approachTarget=.5;yawTarget=0;pitchTarget=0;autoZ=null;viewTrans=1;pendingTank=null;
 const bb=$('#backBtn');if(bb)bb.hidden=false;
 toast(areaById(areaId).name+'の水槽');sfx(660)}
function exitView(){mode='walk';const i=areaIndex(cur);
 pos=clamp(AREA_POS[i]-.55,ROUTE_MIN,ROUTE_MAX);lat=slotSide(i)*.34;
 yawTarget=slotSide(i)*.4;pitchTarget=0;lastZoneId=zoneAt(pos).id;
 velZ=0;velLat=0;const bb=$('#backBtn');if(bb)bb.hidden=true;sfx(440)}
// First-person museum: entrance lobby, separate corridors joined by corners,
// a staircase to 2F, benches / signs / lighting / columns, and bay-window
// tanks recessed into the walls. Everything is projected from 3D hall
// coordinates (metres) through a pinhole camera, so walking, turning a
// corner, climbing stairs and looking left/right/up/down all change the
// view with true parallax. Creature size is linear px-per-cm at the
// creature's own distance: no compression, no minimum size.
function drawCorridor(W,H,t){
 tankQuads=[];
 const zone=zoneAt(pos), SLOT=4.2;
 const camZ=pos*SLOT, camX=lat*1.55, eyeY=1.62+camHeightM(pos);
 const yawE=yaw+turnYaw, pitchE=pitch+(zone.stairs?(velZ>=0?.055:-.035):0);
 const F=Math.min(W*.74,H*.60), vx=W/2, vy=H*.47;
 const cy=Math.cos(yawE),sy=Math.sin(yawE),cp=Math.cos(pitchE),sp2=Math.sin(pitchE);
 const cam=P=>{const dx=P[0]-camX,dy=P[1]-eyeY,dz=P[2]-camZ;
  const rx=dx*cy-dz*sy, rz=dx*sy+dz*cy;
  return [rx,dy*cp-rz*sp2,dy*sp2+rz*cp]};
 const projC=c=>[vx+F*c[0]/c[2],vy-F*c[1]/c[2],F/c[2]]; // [x,y,pxPerMetre]
 const proj=P=>{const c=cam(P);return c[2]>.05?projC(c):null};
 const NEAR=.28;
 function clipCam(pts){let out=pts.map(cam);
  const clipped=[];
  for(let i=0;i<out.length;i++){const a=out[i],b=out[(i+1)%out.length];
   if(a[2]>=NEAR)clipped.push(a);
   if((a[2]>=NEAR)!==(b[2]>=NEAR)){const f=(NEAR-a[2])/(b[2]-a[2]);
    clipped.push([a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,NEAR])}}
  return clipped}
 function poly(pts,fill,stroke,lw){const c=clipCam(pts);if(c.length<3)return null;
  const s=c.map(projC);ctx.beginPath();ctx.moveTo(s[0][0],s[0][1]);
  s.slice(1).forEach(p=>ctx.lineTo(p[0],p[1]));ctx.closePath();
  if(fill){ctx.fillStyle=fill;ctx.fill()}
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lw||1.4;ctx.lineJoin='round';ctx.stroke()}
  return s}
 function line3(a,b,style,lw){let ca=cam(a),cb=cam(b);
  if(ca[2]<NEAR&&cb[2]<NEAR)return;
  if(ca[2]<NEAR){const f=(NEAR-ca[2])/(cb[2]-ca[2]);ca=[ca[0]+(cb[0]-ca[0])*f,ca[1]+(cb[1]-ca[1])*f,NEAR]}
  if(cb[2]<NEAR){const f=(NEAR-cb[2])/(ca[2]-cb[2]);cb=[cb[0]+(ca[0]-cb[0])*f,cb[1]+(ca[1]-cb[1])*f,NEAR]}
  const A=projC(ca),B=projC(cb);ctx.strokeStyle=style;ctx.lineWidth=lw||1.4;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(A[0],A[1]);ctx.lineTo(B[0],B[1]);ctx.stroke()}
 const lerp3=(A,B,f)=>[A[0]+(B[0]-A[0])*f,A[1]+(B[1]-A[1])*f,A[2]+(B[2]-A[2])*f];
 // hall shell
 let g=ctx.createLinearGradient(0,0,0,H);
 g.addColorStop(0,S.night?'#040c16':'#0a2236');g.addColorStop(.55,S.night?'#071627':'#10334e');g.addColorStop(1,'#050f1a');
 ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 const z0=zone.from*SLOT-.6, z1=zone.to*SLOT+.35, fy=zone.floorY, ceilY=fy+4.7;
 const wallX=zone.id==='A'?3.05:2.65;
 // ceiling, floor, side walls (real planes, not a backdrop)
 poly([[-wallX,ceilY,z0],[wallX,ceilY,z0],[wallX,ceilY,z1],[-wallX,ceilY,z1]],'rgba(4,16,28,.96)');
 poly([[-wallX,fy,z1],[wallX,fy,z1],[wallX,fy,z0],[-wallX,fy,z0]],null);
 const fg=ctx.createLinearGradient(0,vy,0,H);fg.addColorStop(0,'#1a425f');fg.addColorStop(1,'#040d18');
 poly([[-wallX,fy,z0],[wallX,fy,z0],[wallX,fy,z1],[-wallX,fy,z1]],fg);
 [-1,1].forEach(side=>{
  const wg=ctx.createLinearGradient(side<0?0:W,0,vx,0);
  wg.addColorStop(0,'#071a2c');wg.addColorStop(1,'#16405f');
  poly([[side*wallX,fy,z0],[side*wallX,ceilY,z0],[side*wallX,ceilY,z1],[side*wallX,fy,z1]],wg);
  // wainscot + brass rail line along each wall
  poly([[side*(wallX-.02),fy,z0],[side*(wallX-.02),fy+.92,z0],[side*(wallX-.02),fy+.92,z1],[side*(wallX-.02),fy,z1]],'rgba(8,34,54,.9)');
  line3([side*(wallX-.03),fy+.94,z0],[side*(wallX-.03),fy+.94,z1],'rgba(201,163,92,.65)',2.2);
  line3([side*(wallX-.03),fy+3.55,z0],[side*(wallX-.03),fy+3.55,z1],'rgba(170,215,245,.20)',1.6)});
 // floor tiles + tank-light spill, scrolling under your feet
 for(let z=Math.ceil((camZ-2)/1.05)*1.05;z<z1;z+=1.05){
  if(z<z0)continue;
  line3([-wallX,fy+.01,z],[wallX,fy+.01,z],'rgba(200,230,250,.20)',1.3)}
 [-1.8,-.9,0,.9,1.8].forEach(x=>line3([x,fy+.01,z0],[x,fy+.01,z1],'rgba(200,230,250,.13)',1.1));
 // ceiling beams + warm light strips
 for(let z=Math.ceil((camZ-2)/2.1)*2.1;z<z1;z+=2.1){
  if(z<z0)continue;
  poly([[-wallX,ceilY-.16,z-.14],[wallX,ceilY-.16,z-.14],[wallX,ceilY-.16,z+.14],[-wallX,ceilY-.16,z+.14]],'rgba(3,13,24,.92)');
  [-1.25,1.25].forEach(x=>{line3([x,ceilY-.20,z-.75],[x,ceilY-.20,z+.75],'rgba(255,228,175,.85)',3.2);
   const c=proj([x,ceilY-.25,z]);if(c){const halo=ctx.createRadialGradient(c[0],c[1],2,c[0],c[1],W*.30*c[2]/220);
    halo.addColorStop(0,'rgba(255,220,160,.15)');halo.addColorStop(1,'rgba(255,220,160,0)');
    ctx.fillStyle=halo;ctx.fillRect(c[0]-W*.3,c[1]-H*.16,W*.6,H*.32)}})}
 // end wall with a real opening: corner doorway / stair mouth / exit
 const openSide=zone.stairs?0:(zone.turn||0);
 const ow=zone.stairs?1.75:1.55, oc=openSide*1.05;
 poly([[-wallX,fy,z1],[oc-ow,fy,z1],[oc-ow,ceilY,z1],[-wallX,ceilY,z1]],'#0d2f4b');
 poly([[oc+ow,fy,z1],[wallX,fy,z1],[wallX,ceilY,z1],[oc+ow,ceilY,z1]],'#0d2f4b');
 poly([[oc-ow,fy+3.35,z1],[oc+ow,fy+3.35,z1],[oc+ow,ceilY,z1],[oc-ow,ceilY,z1]],'#0d2f4b');
 const glow=ctx.createRadialGradient(vx,vy,4,vx,vy,W*.55);
 glow.addColorStop(0,'rgba(140,215,250,.42)');glow.addColorStop(1,'rgba(140,215,250,0)');
 const openPts=poly([[oc-ow,fy,z1+.02],[oc+ow,fy,z1+.02],[oc+ow,fy+3.35,z1+.02],[oc-ow,fy+3.35,z1+.02]],glow);
 if(openPts){ctx.save();ctx.strokeStyle='rgba(201,163,92,.9)';ctx.lineWidth=3;ctx.lineJoin='round';
  ctx.beginPath();ctx.moveTo(openPts[0][0],openPts[0][1]);
  openPts.slice(1).forEach(p=>ctx.lineTo(p[0],p[1]));ctx.closePath();ctx.stroke();ctx.restore()}
 // hanging directory sign before the corner / stairs
 const signZ=z1-1.15, signC=proj([oc,fy+3.72,signZ]);
 if(signC&&signC[2]>28){const sw=Math.min(W*.82,3.1*signC[2]),sh=Math.max(30,.52*signC[2]);
  ctx.save();ctx.textAlign='center';
  ctx.strokeStyle='rgba(201,163,92,.8)';ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(signC[0]-sw*.36,signC[1]-sh/2);ctx.lineTo(signC[0]-sw*.36,signC[1]-sh/2-26);
  ctx.moveTo(signC[0]+sw*.36,signC[1]-sh/2);ctx.lineTo(signC[0]+sw*.36,signC[1]-sh/2-26);ctx.stroke();
  ctx.fillStyle='rgba(5,24,40,.95)';rr(signC[0]-sw/2,signC[1]-sh/2,sw,sh,10);ctx.fill();
  ctx.strokeStyle='rgba(201,163,92,.9)';ctx.lineWidth=1.6;ctx.stroke();
  ctx.fillStyle='#fdf6e3';ctx.font='600 '+Math.max(12,Math.min(20,sh*.34))+'px "Hiragino Mincho ProN","Yu Mincho",serif';
  const arrow=zone.stairs?'↑ ':openSide>0?'→ ':openSide<0?'← ':'';
  ctx.fillText(arrow+zone.next,signC[0],signC[1]+sh*.13);
  ctx.font=Math.max(9,Math.min(12,sh*.22))+'px sans-serif';ctx.fillStyle='#8fd8a8';
  ctx.fillText(zone.id==='D'?'出口 EXIT':zone.floor+'F',signC[0],signC[1]-sh*.22);
  ctx.restore()}
 // entrance lobby: arch, ticket counter, directory board, bench, plant
 if(zone.id==='A'){
  const az=-1.75;
  [-1,1].forEach(side=>{poly([[side*2.25,fy,az],[side*2.62,fy,az],[side*2.62,fy+3.7,az],[side*2.25,fy+3.7,az]],'#123650','rgba(201,163,92,.55)',1.6)});
  poly([[-2.62,fy+3.35,az],[2.62,fy+3.35,az],[2.62,fy+3.95,az],[-2.62,fy+3.95,az]],'#0d2f4b','rgba(201,163,92,.8)',2);
  const ec=proj([0,fy+3.65,az]);
  if(ec&&ec[2]>30){ctx.save();ctx.textAlign='center';ctx.fillStyle='#fdf6e3';
   ctx.font='600 '+Math.max(14,Math.min(30,.42*ec[2]))+'px "Hiragino Mincho ProN","Yu Mincho",serif';
   ctx.fillText(S.name,ec[0],ec[1]+8);ctx.restore()}
  // ticket counter (right) + directory board (left)
  poly([[1.55,fy,-3.1],[2.75,fy,-3.1],[2.75,fy+1.08,-3.1],[1.55,fy+1.08,-3.1]],'#16405f','rgba(201,163,92,.6)',1.5);
  poly([[1.55,fy+1.08,-3.1],[2.75,fy+1.08,-3.1],[2.75,fy+1.08,-2.15],[1.55,fy+1.08,-2.15]],'#e8cf96');
  const tc=proj([2.15,fy+1.45,-2.6]);
  if(tc&&tc[2]>34){ctx.save();ctx.textAlign='center';ctx.fillStyle='#fdf6e3';
   ctx.font='600 '+Math.max(11,Math.min(17,.24*tc[2]))+'px sans-serif';
   ctx.fillText('受付・チケット',tc[0],tc[1]);ctx.restore()}
  poly([[-2.78,fy+.55,-2.9],[-2.78,fy+2.35,-2.9],[-2.78,fy+2.35,-1.15],[-2.78,fy+.55,-1.15]],'rgba(6,28,46,.96)','rgba(201,163,92,.8)',1.8);
  const dc=proj([-2.72,fy+1.85,-2.0]);
  if(dc&&dc[2]>34){ctx.save();ctx.textAlign='center';ctx.fillStyle='#fdf6e3';
   ctx.font='600 '+Math.max(11,Math.min(17,.25*dc[2]))+'px sans-serif';
   ctx.fillText('館内案内',dc[0],dc[1]);
   ctx.font=Math.max(9,Math.min(13,.18*dc[2]))+'px sans-serif';ctx.fillStyle='#cfe8f8';
   ctx.fillText('1F 川・淡水・サンゴ礁・太平洋',dc[0],dc[1]+20);
   ctx.fillText('2F 深海・北極・南極',dc[0],dc[1]+40);ctx.restore()}
 }
 // staircase: real treads, risers, railings, landing light
 if(zone.stairs){
  const sz0=zone.from*SLOT,sz1=zone.to*SLOT,steps=14;
  for(let i=steps-1;i>=0;i--){const f0=i/steps,f1=(i+1)/steps;
   const za=lerp(sz0,sz1,f0),zb=lerp(sz0,sz1,f1),ya=f1*3.2;
   poly([[-1.62,ya,zb],[1.62,ya,zb],[1.62,ya,za],[-1.62,ya,za]],
    i%2?'#1d4a6a':'#24587c','rgba(210,235,250,.28)',1.2);
   poly([[-1.62,ya-f0*0-3.2/steps,za],[1.62,ya-3.2/steps,za],[1.62,ya,za],[-1.62,ya,za]],'#0d2f4b');
   line3([-1.62,ya,za],[1.62,ya,za],'rgba(232,207,150,.55)',2)}
  [-1,1].forEach(side=>{
   line3([side*1.72,.95,sz0],[side*1.72,4.15,sz1],'rgba(201,163,92,.95)',4);
   line3([side*1.72,.55,sz0],[side*1.72,3.75,sz1],'rgba(170,200,220,.65)',2.2);
   for(let i=0;i<=7;i++){const f=i/7,z=lerp(sz0,sz1,f),y=f*3.2;
    line3([side*1.72,y,z],[side*1.72,y+.95,z],'rgba(170,200,220,.75)',2.4)}
   poly([[side*wallX,0,sz0],[side*wallX,4.7,sz0],[side*wallX,7.9,sz1],[side*wallX,3.2,sz1]],'rgba(10,42,68,.55)')});
  const lc=proj([0,4.55,sz1+.4]);
  if(lc&&lc[2]>30){ctx.save();ctx.textAlign='center';ctx.fillStyle='#fdf6e3';
   ctx.font='600 '+Math.max(13,Math.min(22,.34*lc[2]))+'px "Hiragino Mincho ProN","Yu Mincho",serif';
   ctx.fillText('2F 深海・北極',lc[0],lc[1]);ctx.restore()}
 }
 // ===== tanks recessed into both walls (bay glass, deep interior) =====
 const tankOrder=[...zone.areas].sort((a,b)=>Math.abs(AREA_POS[b]-pos)-Math.abs(AREA_POS[a]-pos));
 tankOrder.forEach(i=>{const a=AREAS[i],side=slotSide(i),dim=tankDim(a.id);
  const zc=AREA_POS[i]*SLOT, baseY=fy+.55, topY=baseY+dim.h/100;
  // glass bay: near edge protrudes into the hall, far edge meets the wall
  const gN=[side*1.82,0,zc-2.0],gF=[side*wallX,0,zc+2.0];
  const glassPt=(u,v)=>{const x=lerp(gN[0],gF[0],u),z=lerp(gN[2],gF[2],u);
   return [x,lerp(topY,baseY,v),z]};
  const backPt=(u,v)=>{const p=glassPt(u,v);
   return [p[0]+side*dim.d/100,p[1]+(v<.5?.16:-.16),p[2]+.38]};
  const planePt=(u,v,f)=>lerp3(backPt(u,v),glassPt(u,v),f); // f:0 back .. 1 glass
  const glassQuad=[glassPt(0,0),glassPt(1,0),glassPt(1,1),glassPt(0,1)];
  const glassScreen=clipCam(glassQuad).map(projC);
  if(glassScreen.length>=3)tankQuads.push({areaId:a.id,pts:glassScreen.map(p=>[p[0],p[1]])});
  // wall reveal / jamb from hall wall to the protruding glass edge
  poly([[side*wallX,fy,zc-2.0],[side*1.82,fy,zc-2.0],[side*1.82,ceilY,zc-2.0],[side*wallX,ceilY,zc-2.0]],
   '#0a2a46','rgba(201,163,92,.35)',1.4);
  // interior, clipped to the glass opening
  ctx.save();
  const gc=clipCam(glassQuad);
  if(gc.length>=3){const gs=gc.map(projC);ctx.beginPath();ctx.moveTo(gs[0][0],gs[0][1]);
   gs.slice(1).forEach(p=>ctx.lineTo(p[0],p[1]));ctx.closePath();ctx.clip()}
  let wg2=ctx.createLinearGradient(0,0,0,H);wg2.addColorStop(0,a.water[0]);wg2.addColorStop(1,a.water[1]);
  ctx.fillStyle=wg2;ctx.fillRect(0,0,W,H);
  // back wall photo, slice-warped onto the back plane
  const im=window.areaBgImg?areaBgImg(a.id):null;
  if(im&&im.complete&&im.naturalWidth){
   const strips=16;ctx.filter='brightness(.95) saturate(.98)';
   for(let k=0;k<strips;k++){const u0=k/strips,u1=(k+1)/strips;
    const T0=proj(backPt(u0,0)),T1=proj(backPt(u1,0)),B0=proj(backPt(u0,1));
    if(!T0||!T1||!B0)continue;
    const srcW=im.naturalWidth*.92,srcX=im.naturalWidth*.04;
    ctx.drawImage(im,srcX+srcW*u0,0,srcW/strips+1,im.naturalHeight,
     Math.min(T0[0],T1[0])-.8,Math.min(T0[1],T1[1])-.8,
     Math.abs(T1[0]-T0[0])+1.6,Math.abs(B0[1]-T0[1])+1.6)}
   ctx.filter='none';
   ctx.fillStyle=a.id==='deep'?'rgba(4,20,44,.30)':'rgba(24,96,160,.24)';
   poly([backPt(0,0),backPt(1,0),backPt(1,1),backPt(0,1)],ctx.fillStyle)}
  // inner walls / ceiling / floor connecting glass to back wall
  poly([glassPt(0,0),glassPt(1,0),backPt(1,0),backPt(0,0)],'rgba(8,32,52,.62)');
  poly([glassPt(0,0),backPt(0,0),backPt(0,1),glassPt(0,1)],'rgba(3,22,40,.66)');
  poly([glassPt(1,0),glassPt(1,1),backPt(1,1),backPt(1,0)],'rgba(3,22,40,.48)');
  poly([glassPt(0,1),glassPt(1,1),backPt(1,1),backPt(0,1)],'rgba(150,124,80,.94)');
  // floor grid + caustics receding to the back wall
  for(let k=0;k<=6;k++){const u=k/6;
   line3(planePt(u,1,1),planePt(u,1,0),'rgba(255,240,200,.24)',1.2)}
  [.25,.5,.75].forEach(f=>line3(planePt(0,1,f),planePt(1,1,f),'rgba(255,240,200,.20)',1.1));
  if(a.id!=='deep'){ctx.strokeStyle='rgba(255,255,230,.30)';ctx.lineWidth=1.3;
   for(let k=0;k<4;k++){const f=.3+k*.18;ctx.beginPath();let started=false;
    for(let u=0;u<=1.001;u+=.1){const P=planePt(u,.985,f);P[1]+=.015;
     const s=proj(P);if(!s)continue;
     const yy=s[1]+Math.sin(u*14+t*2.4+k*1.7+i)*1.4;
     started?ctx.lineTo(s[0],yy):ctx.moveTo(s[0],yy);started=true}ctx.stroke()}}
  // water surface plane + shore for land areas
  const surfF=a.land?a.land:.07;
  poly([planePt(0,surfF,1),planePt(1,surfF,1),planePt(1,surfF,0),planePt(0,surfF,0)],
   a.land?'rgba(238,248,252,.88)':'rgba(205,242,255,.40)');
  ctx.strokeStyle='rgba(255,255,255,.6)';ctx.lineWidth=1.6;
  [.2,.55,.88].forEach(f=>{ctx.beginPath();let started=false;
   for(let u=0;u<=1.001;u+=.08){const s=proj(planePt(u,surfF,f));if(!s)continue;
    const yy=s[1]+Math.sin(u*16+t*2.6+f*7+i)*1.4;
    started?ctx.lineTo(s[0],yy):ctx.moveTo(s[0],yy);started=true}ctx.stroke()});
  if(a.id!=='deep'){ctx.fillStyle='rgba(255,255,255,.075)';
   for(let k=0;k<3;k++){const u=.24+k*.27+Math.sin(t*.3+k+i)*.02;
    poly([planePt(u,surfF,.92),planePt(u+.09,surfF,.92),
          planePt(u-.05,1,.25),planePt(u-.14,1,.25)],ctx.fillStyle)}}
  // midground rocks on the tank floor (own depth plane)
  [.35,.65].forEach((f,ri)=>{[.18,.52,.85].forEach((u,k)=>{
   const s=proj(planePt(u,.99,f));if(!s)return;
   const rw=(.55+((k*31+ri*17+i*13)%10)/22)*s[2],rh=.34*s[2];
   ctx.fillStyle=ri?'rgba(16,52,66,.82)':'rgba(22,66,78,.72)';
   ctx.beginPath();ctx.ellipse(s[0],s[1]-rh*.3,rw,rh,0,Math.PI,0);ctx.fill();
   ctx.fillStyle='rgba(190,235,250,.16)';
   ctx.beginPath();ctx.ellipse(s[0]-rw*.3,s[1]-rh*.75,rw*.55,rh*.4,-.3,Math.PI,0);ctx.fill()})});
  // inhabitants: linear real size at their own 3D distance
  const owned=ownedList().filter(s=>s.area===a.id).slice(0,6)
   .map((sp,k)=>({sp,k,depth:.30+((k*37)%62)/100})).sort((x,y)=>x.depth-y.depth);
  const axis=[gF[0]-gN[0],0,gF[2]-gN[2]],axisLen=Math.hypot(axis[0],axis[2]);
  const axisU=[axis[0]/axisLen,0,axis[2]/axisLen];
  let hazed=false;
  owned.forEach(({sp,k,depth})=>{
   if(depth>.60&&!hazed){hazed=true;
    ctx.fillStyle=a.id==='deep'?'rgba(6,30,66,.15)':'rgba(30,110,175,.12)';
    ctx.fillRect(0,0,W,H)}
   const swim=Math.sin(t*(.25+depth*.22)+k*2.1+i)*.16;
   const u=clamp(.32+((k*29)%40)/100+swim,.07,.93);
   const landMode=sp.land&&k%2===0;
   const v=landMode?surfF-.015:clamp(surfF+.18+((k*41)%44)/100,.14,.88);
   const P=planePt(u,v,depth);P[1]+=Math.sin(t*1.6+k*1.7)*.03;
   const c=cam(P);if(c[2]<.30)return;
   const s=projC(c),pxPerCm=s[2]/100;
   const len=realLengthPx(sp.size,pxPerCm); // strict linear real size
   const dir=Math.cos(t*(.25+depth*.22)+k*2.1+i)>=0?1:-1;
   // projected body length along the tank axis (automatic foreshortening)
   const half=sp.size/200;
   const eA=proj([P[0]-axisU[0]*half*dir,P[1],P[2]-axisU[2]*half*dir]);
   const eB=proj([P[0]+axisU[0]*half*dir,P[1],P[2]+axisU[2]*half*dir]);
   let bodyW=len*.55,ang=0;
   if(eA&&eB){bodyW=Math.max(1.5,Math.hypot(eB[0]-eA[0],eB[1]-eA[1]));
    ang=Math.atan2(eB[1]-eA[1],eB[0]-eA[0])}
   let w=bodyW,h=len*.5;
   if(sp.type==='penguin'){if(landMode){w=len*.58;h=len;ang=0}else{w=bodyW;h=len*.34}}
   else if(sp.type==='jelly')h=len*.92;
   else if(sp.type==='capybara')h=len*.52;
   // floor shadow directly beneath, on the tank floor plane
   const fl=proj(planePt(u,.995,depth));
   if(fl){ctx.save();ctx.fillStyle=`rgba(2,16,30,${.12+depth*.20})`;
    ctx.beginPath();ctx.ellipse(fl[0],fl[1],Math.max(2,bodyW*.44),Math.max(1.2,len*.045),0,0,7);
    ctx.fill();ctx.restore()}
   const e={sp,dir:1,ph:k*1.3,mode:landMode?'land':'water',depth};
   ctx.save();ctx.translate(s[0],s[1]);ctx.rotate(ang);
   ctx.shadowColor='rgba(0,0,0,.35)';ctx.shadowBlur=Math.min(12,len*.06);ctx.shadowOffsetY=Math.min(8,len*.04);
   fishShape(e,w,h,t);ctx.restore()});
  // foreground kelp / rock right behind the glass (strongest parallax)
  [.04,.96].forEach((u,k)=>{const s=proj(planePt(u,1,.97));if(!s)return;
   ctx.fillStyle='rgba(4,26,40,.58)';
   ctx.beginPath();ctx.ellipse(s[0],s[1],.42*s[2],.55*s[2],0,Math.PI,0);ctx.fill();
   ctx.strokeStyle='rgba(4,26,40,.52)';ctx.lineCap='round';
   for(let j=0;j<4;j++){ctx.lineWidth=Math.max(1.6,.035*s[2]);
    const bx=s[0]+(j-1.5)*.13*s[2];
    ctx.beginPath();ctx.moveTo(bx,s[1]);
    ctx.quadraticCurveTo(bx+Math.sin(t*1.3+j+k*3)*.05*s[2],s[1]-.8*s[2],
     bx+Math.sin(t*1.1+j*2)*.08*s[2],s[1]-1.25*s[2]);ctx.stroke()}});
  // glass sheen + reflected ceiling lights, sweeping as you walk / look
  const sheenX=W*(.30+((pos-AREA_POS[i])*.35-yawE*.55));
  const sg=ctx.createLinearGradient(sheenX,0,sheenX+W*.32,H);
  sg.addColorStop(0,'rgba(255,255,255,0)');sg.addColorStop(.42,'rgba(255,255,255,.18)');
  sg.addColorStop(.60,'rgba(255,255,255,.04)');sg.addColorStop(.80,'rgba(255,255,255,.10)');
  sg.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle=sg;ctx.fillRect(0,0,W,H);
  ctx.restore();
  // thick glass edge, brass frame, sill ledge, wall reveal shadow
  const frameW=p=>Math.max(2.2,.055*p);
  [[glassPt(0,0),glassPt(1,0)],[glassPt(1,0),glassPt(1,1)],
   [glassPt(1,1),glassPt(0,1)],[glassPt(0,1),glassPt(0,0)]].forEach(([A,B])=>{
   const sA=proj(A),sB=proj(B);if(!sA||!sB)return;
   line3(A,B,'rgba(4,18,32,.97)',frameW((sA[2]+sB[2])/2));
   line3(A,B,'rgba(201,163,92,.92)',Math.max(1.1,.016*(sA[2]+sB[2])/2))});
  // aqua glass-thickness line just inside the near vertical edge
  line3(glassPt(.012,0),glassPt(.012,1),'rgba(150,230,250,.85)',3.2);
  line3(glassPt(.035,0),glassPt(.035,1),'rgba(255,255,255,.45)',1.6);
  // sill ledge projecting from the wall under the glass
  const sillA=glassPt(0,1),sillB=glassPt(1,1);
  poly([[sillA[0]-side*.20,sillA[1]-.04,sillA[2]],[sillB[0]-side*.20,sillB[1]-.04,sillB[2]],
        [sillB[0],sillB[1]-.16,sillB[2]],[sillA[0],sillA[1]-.16,sillA[2]]],
   '#16405f','rgba(232,207,150,.55)',1.6);
  // brass handrail in front of the tank
  line3([side*1.55,fy+.98,zc-2.1],[side*1.55,fy+.98,zc+2.1],'rgba(201,163,92,.85)',3.4);
  [-1.9,0,1.9].forEach(dz=>line3([side*1.55,fy,zc+dz],[side*1.55,fy+.98,zc+dz],
   'rgba(160,190,215,.65)',2.2));
  // name plate on the wall beside the window
  const plate=proj([side*2.45,fy+1.02,zc+2.35]);
  if(plate&&plate[2]>42){const pw2=Math.min(W*.72,1.55*plate[2]),ph=Math.max(30,.42*plate[2]);
   ctx.save();ctx.textAlign='center';
   ctx.fillStyle='rgba(5,22,36,.94)';rr(plate[0]-pw2/2,plate[1]-ph/2,pw2,ph,9);ctx.fill();
   ctx.strokeStyle='rgba(201,163,92,.9)';ctx.lineWidth=1.4;ctx.stroke();
   ctx.fillStyle='#fdf6e3';
   ctx.font='600 '+Math.max(11,Math.min(20,.20*plate[2]))+'px "Hiragino Mincho ProN","Yu Mincho",serif';
   ctx.fillText(a.name+(a.id==='pacific'?' ・ ショープール':''),plate[0],plate[1]+2);
   ctx.font=Math.max(9,Math.min(12,.12*plate[2]))+'px sans-serif';ctx.fillStyle='#e8cf96';
   ctx.fillText(Math.abs(pos-AREA_POS[i])<1.2?'タップで水槽を見る':a.desc,plate[0],plate[1]+ph*.32);
   ctx.restore()}
  if(Math.abs(pos-AREA_POS[i])<1.15||pendingTank===a.id){
   const pulse=.55+.45*Math.sin(t*4.2);
   ctx.save();ctx.strokeStyle=`rgba(255,214,140,${pendingTank===a.id?.95:.32+.38*pulse})`;
   ctx.lineWidth=pendingTank===a.id?4.5:2.6;ctx.lineJoin='round';
   const gs=clipCam(glassQuad).map(projC);
   if(gs.length>=3){ctx.beginPath();ctx.moveTo(gs[0][0],gs[0][1]);
    gs.slice(1).forEach(p=>ctx.lineTo(p[0],p[1]));ctx.closePath();ctx.stroke()}
   ctx.restore()}
 });
 // columns with sconces between bays (occlusion as you pass)
 for(let z=Math.ceil((camZ-2)/2.1)*2.1;z<z1;z+=2.1){
  if(z<z0)continue;
  [-1,1].forEach(side=>{
   poly([[side*(wallX-.30),fy,z-.16],[side*wallX,fy,z-.16],[side*wallX,ceilY,z-.16],[side*(wallX-.30),ceilY,z-.16]],
    'rgba(10,40,64,.96)','rgba(201,163,92,.35)',1.2);
   const sc=proj([side*(wallX-.34),fy+2.65,z]);
   if(sc){const halo=ctx.createRadialGradient(sc[0],sc[1],1,sc[0],sc[1],.55*sc[2]);
    halo.addColorStop(0,'rgba(255,216,150,.42)');halo.addColorStop(1,'rgba(255,216,150,0)');
    ctx.fillStyle=halo;ctx.beginPath();ctx.arc(sc[0],sc[1],.55*sc[2],0,7);ctx.fill();
    ctx.fillStyle='rgba(255,226,170,.95)';ctx.beginPath();
    ctx.arc(sc[0],sc[1],Math.max(1.4,.035*sc[2]),0,7);ctx.fill()}})}
 // benches, plants, bins, info stands along the corridor
 const props=[];
 zone.areas.forEach(i=>{const side=slotSide(i);
  props.push({kind:'bench',x:-side*1.85,z:AREA_POS[i]*SLOT+2.75});
  props.push({kind:'plant',x:side*2.25,z:AREA_POS[i]*SLOT-2.55});
  props.push({kind:'info',x:side*1.95,z:AREA_POS[i]*SLOT+2.55})});
 if(zone.id==='A')props.push({kind:'bench',x:-1.7,z:-3.3},{kind:'plant',x:2.35,z:-.9});
 props.sort((a,b)=>Math.abs(b.z-camZ)-Math.abs(a.z-camZ)).forEach(pr=>{
  const base=proj([pr.x,fy,pr.z]);if(!base||base[2]<24)return;const s=base[2];
  ctx.save();
  if(pr.kind==='bench'){
   poly([[pr.x-.85,fy+.46,pr.z-.24],[pr.x+.85,fy+.46,pr.z-.24],[pr.x+.85,fy+.46,pr.z+.24],[pr.x-.85,fy+.46,pr.z+.24]],
    '#7a5c3e','rgba(232,207,150,.5)',1.4);
   poly([[pr.x-.85,fy+.46,pr.z+.24],[pr.x+.85,fy+.46,pr.z+.24],[pr.x+.85,fy+.86,pr.z+.34],[pr.x-.85,fy+.86,pr.z+.34]],'#5f4630');
   [-.7,.7].forEach(dx=>line3([pr.x+dx,fy,pr.z],[pr.x+dx,fy+.46,pr.z],'#26313c',Math.max(2,.05*s)));
  }else if(pr.kind==='plant'){
   ctx.fillStyle='#3a4a56';ctx.beginPath();
   ctx.ellipse(base[0],base[1]-.22*s,.26*s,.24*s,0,0,7);ctx.fill();
   ctx.strokeStyle='#2e7d4f';ctx.lineCap='round';
   for(let j=0;j<7;j++){ctx.lineWidth=Math.max(1.6,.035*s);
    const a2=(j/7)*Math.PI*2;
    ctx.beginPath();ctx.moveTo(base[0],base[1]-.42*s);
    ctx.quadraticCurveTo(base[0]+Math.cos(a2)*.34*s,base[1]-.95*s,
     base[0]+Math.cos(a2)*.48*s,base[1]-(1.05+((j*37)%40)/100)*s);ctx.stroke()}
  }else{
   line3([pr.x,fy,pr.z],[pr.x,fy+.95,pr.z],'#8aa8b8',Math.max(2,.04*s));
   const top=proj([pr.x,fy+1.18,pr.z]);
   if(top){ctx.fillStyle='rgba(6,28,46,.96)';
    rr(top[0]-.34*s,top[1]-.24*s,.68*s,.48*s,6);ctx.fill();
    ctx.strokeStyle='rgba(201,163,92,.85)';ctx.lineWidth=1.4;ctx.stroke();
    ctx.fillStyle='#cfe8f8';ctx.textAlign='center';
    ctx.font=Math.max(8,.13*s)+'px sans-serif';ctx.fillText('解説',top[0],top[1]+3)}}
  ctx.restore()});
 // other visitors ahead of you (back view, same linear scale as creatures)
 const visitorSpots=zone.stairs?[[.35,-.55,168,'#315a7a'],[.68,.5,152,'#e85a6a']]
  :zone.areas.flatMap((ai,k)=>[[AREA_POS[ai]+.55,slotSide(ai)*.52,170-k*6,['#315a7a','#e85a6a','#2e7d6b'][k%3]],
     [AREA_POS[ai]-.72,-slotSide(ai)*.48,148+k*8,['#f2b83a','#5a4a7a','#315a8a'][k%3]]]);
 visitorSpots.map(([rp,vx2,cm,top2],k)=>{
   const z=zone.stairs?lerp(zone.from,zone.to,rp)*SLOT:rp*SLOT;
   return{z,x:vx2*1.9,cm,top2,k}})
  .sort((a,b)=>Math.abs(b.z-camZ)-Math.abs(a.z-camZ))
  .forEach(({z,x,cm,top2,k})=>{
   const floorHere=zone.stairs?stairFrac(z/SLOT)*3.2:fy;
   const feet=proj([x+Math.sin(t*.5+k*2)*.06,floorHere,z]);
   if(!feet||feet[2]<26)return;
   const h=realLengthPx(cm,feet[2]/100),px=feet[0],py=feet[1];
   ctx.save();ctx.globalAlpha=.97;
   ctx.fillStyle='rgba(0,0,0,.42)';ctx.beginPath();
   ctx.ellipse(px,py,h*.20,h*.035,0,0,7);ctx.fill();
   ctx.strokeStyle='#26313c';ctx.lineWidth=h*.105;ctx.lineCap='round';
   const sway=Math.sin(t*2.2+k*1.9)*h*.03;
   ctx.beginPath();ctx.moveTo(px-h*.06,py-h*.44);ctx.lineTo(px-h*.08+sway,py-h*.02);
   ctx.moveTo(px+h*.06,py-h*.44);ctx.lineTo(px+h*.09-sway,py-h*.02);ctx.stroke();
   const tg=ctx.createLinearGradient(px-h*.2,0,px+h*.2,0);
   tg.addColorStop(0,'rgba(0,0,0,.35)');tg.addColorStop(.5,top2);tg.addColorStop(1,'rgba(0,0,0,.4)');
   ctx.fillStyle=tg;rr(px-h*.185,py-h*.80,h*.37,h*.40,h*.09);ctx.fill();
   ctx.strokeStyle=top2;ctx.lineWidth=h*.085;
   ctx.beginPath();ctx.moveTo(px-h*.17,py-h*.74);ctx.lineTo(px-h*.24,py-h*.42+sway);
   ctx.moveTo(px+h*.17,py-h*.74);ctx.lineTo(px+h*.24,py-h*.42-sway);ctx.stroke();
   ctx.fillStyle='#f2c49b';ctx.beginPath();ctx.arc(px,py-h*.885,h*.095,0,7);ctx.fill();
   ctx.fillStyle='#241a12';ctx.beginPath();ctx.arc(px,py-h*.905,h*.098,Math.PI*.95,Math.PI*2.05);ctx.fill();
   ctx.restore()});
 // route minimap: bends + stairs, current position interpolated on the path
 const mapPts=[[-1.15,0],[0,0],[1,0],[1,1],[2,1],[2.55,1.55],[2,2],[3,2],[3,3],[3.75,3]];
 const mapRoute=[ROUTE_MIN,0,1,1.62,3.25,3.82,4.85,5.85,7.10,ROUTE_MAX];
 const mapXY=rp=>{let i=0;while(i<mapRoute.length-2&&rp>mapRoute[i+1])i++;
  const f=clamp((rp-mapRoute[i])/Math.max(.01,mapRoute[i+1]-mapRoute[i]),0,1);
  return[lerp(mapPts[i][0],mapPts[i+1][0],f),lerp(mapPts[i][1],mapPts[i+1][1],f)]};
 ctx.save();ctx.textAlign='center';
 const mx0=W/2-34,my0=H-196,ms=21;
 ctx.fillStyle='rgba(5,22,36,.72)';rr(mx0-42,my0-24,150,96,14);ctx.fill();
 ctx.strokeStyle='rgba(201,163,92,.5)';ctx.lineWidth=1.2;ctx.stroke();
 ctx.strokeStyle='rgba(190,228,250,.75)';ctx.lineWidth=3;ctx.lineJoin='round';ctx.lineCap='round';
 ctx.beginPath();mapPts.forEach((p,i)=>{const x=mx0+p[0]*ms,y=my0+p[1]*ms;
  i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.stroke();
 AREA_POS.forEach((rp,i)=>{const p=mapXY(rp);
  ctx.fillStyle=i===areaIndex(cur)?'#ffb020':'rgba(255,255,255,.85)';
  ctx.beginPath();ctx.arc(mx0+p[0]*ms,my0+p[1]*ms,i===areaIndex(cur)?5:3.4,0,7);ctx.fill()});
 const me=mapXY(pos);
 ctx.fillStyle='#ff5a6a';ctx.beginPath();ctx.arc(mx0+me[0]*ms,my0+me[1]*ms,5.5,0,7);ctx.fill();
 ctx.strokeStyle='#fff';ctx.lineWidth=1.6;ctx.stroke();
 ctx.fillStyle='rgba(253,246,227,.92)';ctx.font='10px sans-serif';
 ctx.fillText('入口',mx0-1.15*ms,my0-10);ctx.fillText('1F',mx0+.5*ms,my0-10);
 ctx.fillText('階段',mx0+2.55*ms,my0+1.55*ms-10);ctx.fillText('2F',mx0+2.5*ms,my0+2*ms-10);
 ctx.fillText('南極',mx0+3*ms,my0+3*ms+16);
 // zone plate
 ctx.font='600 12px "Hiragino Mincho ProN","Yu Mincho",serif';
 const zw=Math.min(W-24,ctx.measureText(zone.name).width+34);
 ctx.fillStyle='rgba(5,22,36,.82)';rr(W/2-zw/2,10,zw,26,13);ctx.fill();
 ctx.strokeStyle='rgba(201,163,92,.6)';ctx.lineWidth=1.2;ctx.stroke();
 ctx.fillStyle='#fdf6e3';ctx.fillText(zone.name,W/2,27);
 if(speedNorm<.05){ctx.font='12px sans-serif';
  const hint='ドラッグで左右・上下を見る ・ スティックで歩く／走る ・ 水槽タップで正面';
  const hw=Math.min(W-24,(ctx.measureText(hint).width||hint.length*12)+28);
  ctx.fillStyle='rgba(5,22,36,.82)';rr(W*.5-hw/2,H-168,hw,25,12);ctx.fill();
  ctx.strokeStyle='rgba(201,163,92,.55)';ctx.lineWidth=1;ctx.stroke();
  ctx.fillStyle='rgba(253,246,227,.95)';ctx.fillText(hint,W*.5,H-151)}
 if(isRunning&&speedNorm>.25){ctx.font='700 12px sans-serif';ctx.fillStyle='rgba(232,207,150,.95)';
  ctx.fillText('走っています',W*.5,52)}
 ctx.restore();
 const vg=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*(.36-speedNorm*.07),W/2,H/2,Math.max(W,H)*.78);
 vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,10,24,'+(.36+speedNorm*.14)+')');
 ctx.fillStyle=vg;ctx.fillRect(0,0,W,H);
}
function drawHall(W,H,t,top,bot,tankX,tankW,ap){
 const vx=W/2-yaw*W*.34, vy=H*(.44+pitch*.20); // vanishing point follows your head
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
 const frac=clamp(yaw,-1,1)*.5, idx=areaIndex(cur);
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
 const scroll=(Math.abs(pos)*2.2+approach*1.6)%1;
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
// Frontal tank at strict linear real scale. pxPerCm is the SAME for every
// species, visitor, decor and food item at a given distance; approaching
// the glass raises pxPerCm and the physical tank window grows past the
// screen edges (you see a portion of a real tank, not a fitted picture).
const dim=tankDim(cur);
const pxPerCm=lerp(.52,1.42,ap)*(W/390);
const tankW=dim.w*pxPerCm, tankH=dim.h*pxPerCm;
const tankCY=H*(.50+pitch*.17),top=tankCY-tankH/2,bot=tankCY+tankH/2;
const tankX=W/2-tankW/2-yaw*tankW*.16;
const tScale=tankW/W, yScale=tankH/H, yComp=tScale/yScale;
const focalPx=W*.74, glassDistCm=focalPx/pxPerCm;
const depthPxPerCm=depth=>focalPx/(glassDistCm+(1-depth)*dim.d);
tankRect={x:tankX,y:top+bob,w:tankW,h:tankH};
ctx.save();ctx.translate(W/2,H/2+bob);ctx.rotate(roll);const tz=1+viewTrans*viewTrans*.16;ctx.scale(tz,tz);ctx.translate(-W/2,-H/2);
drawHall(W,H,t,top,bot,tankX,tankW,ap);
// tank window: everything inside is drawn in tank coordinates and clipped to the glass
ctx.save();rr(tankX,top,tankW,tankH,lerp(20,6,ap));ctx.clip();
ctx.translate(tankX,top);ctx.scale(tScale,yScale);
// sky / land
let g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,S.night?'#10243d':a.sky[0]);g.addColorStop(1,S.night?'#1b3a5c':a.sky[1]);ctx.fillStyle=g;ctx.fillRect(-W,-H,W*3,H*3);
const photoBg=window.drawPhotoBg&&drawPhotoBg(W,H,waterY,t,cur,a,0,{yaw,ap,tx:tScale,ty:yScale});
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
// decor at physical size (cm), same px-per-cm as the creatures
const DECOR_CM={'サンゴ':75,'岩':115,'流木':150,'水草':85,'貝殻':42,'宝箱':82,'沈没船':240,
 'トンネル':190,'アーチ':175,'イソギンチャク':48,'海藻':120,'砂山':150,'氷山':230,'雪だるま':105,
 '滝':180,'橋':210,'灯台':260,'気泡柱':70,'光の柱':70,'洞窟':200,'柱':150,'ボール':58};
S.decor.filter(d=>d.area===cur).forEach(d=>{const m=DECOR.find(x=>x.id===d.id);
 const cm=(DECOR_CM[m?m.name:'岩']||95)*(d.scale||1);
 const sc=(cm*depthPxPerCm(.45+d.y*.5)/135)/tScale; // decor art is ~135px wide
 ctx.save();ctx.translate(d.x*W-yaw*W*(.02+d.y*.14),d.y*H);
 ctx.scale(sc,sc*yComp);ctx.rotate(d.rot||0);
 if(!(window.drawPhotoDecor&&drawPhotoDecor(m?m.name:'岩',t)))drawDecorReal(m?m.name:'岩',t);
 ctx.restore()});
// bubbles only in water
ctx.strokeStyle='rgba(255,255,255,.65)';bubbles.forEach(b=>{b.y-=b.s*dt;if(b.y<0)b.y=1;const y=waterY+b.y*(H-waterY);ctx.beginPath();ctx.arc(b.x*W+Math.sin(t+b.x*9)*4,y,b.r,0,7);ctx.stroke()});
// food only in water
foods=foods.filter(f=>t-f.t<4);foods.forEach((f,i)=>{const sc=(4.5*depthPxPerCm(.8)/22)/tScale;
 ctx.save();ctx.translate(f.x*W-yaw*W*.12+Math.sin(t*2+i)*4,waterY+((t-f.t)*.08+f.y)*(H-waterY));
 ctx.scale(sc,sc*yComp);drawFoodReal(0,0,i,t);ctx.restore()});
// entities sorted by depth
entities.sort((x,y)=>x.depth-y.depth).forEach(e=>{const sp=e.sp;e.timer-=dt;
const depthForScale=sp.land&&e.mode==='land'?.82:e.depth;
const len=realLengthPx(sp.size,depthPxPerCm(depthForScale)); // screen px, linear
let w=len/tScale,h=len*.5/tScale;
if(sp.type==='penguin'){if(e.mode==='land'){h=len/tScale;w=h*.58}else{w=len/tScale;h=len*.34/tScale}}
else if(sp.type==='jelly')h=len*.92/tScale;
else if(sp.type==='capybara')h=len*.52/tScale;
const speed=(sp.size>300?.012:sp.size>80?.025:.05)*(.5+e.depth*.7);
if(sp.land){if(e.timer<0){e.mode=e.mode==='land'?'water':'land';e.timer=5+Math.random()*7;if(e.mode==='land')e.x=.25+Math.random()*.5}
 if(e.mode==='land'){e.x+=e.dir*speed*.35*dt*10;if(e.x<.08||e.x>.92)e.dir*=-1;e.y=(waterY-8)/H}
 else{e.x+=e.dir*speed*dt*10;if(e.x<.05||e.x>.95)e.dir*=-1;e.y=Math.min(.92,(waterY+55)/H+Math.sin(t+e.ph)*.02)}}
else if(sp.type==='garden_eel'){e.x=e.x;e.y=.96;e.dir=1}
else{e.x+=e.dir*speed*dt*10;if(e.x<.04||e.x>.96)e.dir*=-1;const minY=(waterY+42)/H;e.y+=Math.sin(t*.7+e.ph)*.0007;e.y=Math.max(minY,Math.min(.9,e.y))}
const x=e.x*W-yaw*W*(.02+e.depth*.16),y=e.y*H+(sp.land&&e.mode==='land'?-h*.45:Math.sin(t*2+e.ph)*3/yScale);
// cast shadow on the tank floor: grounds the fish in the volume
ctx.save();ctx.fillStyle=`rgba(2,16,30,${.08+e.depth*.20})`;
ctx.beginPath();ctx.ellipse(x+w*.05,H*.968,w*.46,Math.max(1.2/tScale,w*.05),0,0,7);ctx.fill();ctx.restore();
ctx.save();ctx.translate(x,y);ctx.scale(1,yComp);ctx.globalAlpha=1; // never translucent
ctx.shadowColor='rgba(0,0,0,.35)';ctx.shadowBlur=10*e.depth/tScale;ctx.shadowOffsetY=8*e.depth/tScale;
if(e.depth<.45)ctx.filter='blur(1.2px) saturate(.75) brightness(1.05)';else if(e.depth>.85)ctx.filter='saturate(1.15)';
fishShape(e,w,h,t);ctx.restore()});
if(!entities.length){ctx.fillStyle='#ffffffdd';ctx.font='bold 17px sans-serif';ctx.textAlign='center';ctx.fillText('このエリアは空きです。下のガチャで迎えよう',W/2,H*.55)}
ctx.restore(); // un-clip tank
// --- tank depth: inner side walls, floor, water surface, glass sheen ---
ctx.save();rr(tankX,top,tankW,tankH,lerp(20,6,ap));ctx.clip();
const inset=Math.min(tankW*.085,W*.14); // back-wall reveal, capped to the visible glass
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
for(let k=-2;k<=10;k++){const fx=W*k/8-yaw*W*.10,bx=fx+(W/2-fx)*.16;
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
const sheenX=W*(.34-yaw*.42);
const sg2=ctx.createLinearGradient(sheenX,top,sheenX+W*.32,bot);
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
// passing pillar between tanks (sweeps across your view as you look around)
const frac2=clamp(yaw,-1,1)*.42;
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
if(ap<.82){ctx.save();ctx.globalAlpha=Math.min(1,(.82-ap)/.5)*.97;
 // visitors stand between you and the glass: closer than the tank, so a
 // slightly larger px-per-cm, on the same linear scale as the creatures
 drawVisitorsReal(W,H,t,pxPerCm*lerp(1.5,.92,ap));ctx.restore()}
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
if(!moving){ctx.font='12px sans-serif';const hint='スティック上／ピンチで近づく ・ 下で離れる ・ ドラッグで左右上下を見る';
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
 // show pool: visible width ~12m, one linear scale for animal + trainer
 const showPxPerCm=W/1200;
 const showLen=realLengthPx(sp.size,showPxPerCm);
 const trainerH=realLengthPx(170,showPxPerCm);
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
 // drag = turn your head: right looks right, up looks up
 yawTarget=clamp(yawTarget+dx/cv.clientWidth*2.3,-1.18,1.18);
 pitchTarget=clamp(pitchTarget-dy/cv.clientHeight*1.5,-.72,.72);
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
 else pos=clamp(pos+(e.deltaY<0?.22:-.22),ROUTE_MIN,ROUTE_MAX)},{passive:false});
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
const tut=[['ようこそ','入口から一人称で館内を歩けます。左スティックで歩き、深く倒すか走るボタンで走れます。ドラッグで左右・上下を見回し、曲がり角と階段を通って2Fまで行けます。水槽をタップすると正面から見られます。'],['ガチャで集める','通常・エリア指定・プレミアムガチャで143種を集めよう。'],['来館者とコイン','来館者が増えるとコインが貯まります。飾りとショーで人気アップ。'],['餌とお世話','エリアごとに餌をあげて、水質と幸福を保とう。']];
function tutorial(i){S.tutorial=1;save();open(`<h2>${tut[i][0]}（${i+1}/4）</h2><div class="tutorialWrap">${tutorialArt(i)}</div><p>${tut[i][1]}</p>${i<3?`<button class="btn" onclick="tutorial(${i+1})">次へ</button>`:`<button class="btn" onclick="close()">はじめる</button>`}<button class="btn alt" onclick="close()">スキップ</button>`)}
// Bottom menu is bound by delegation near the top of this file.
$('#nameBtn').onclick=settingsUI;$('#dayBtn').onclick=()=>{S.night=!S.night;save()};
$('#soundBtn').onclick=()=>{audio();toggleMute();close()};
// visitors / economy tick + speech
const speeches=['ペンギンかわいい！','ジンベエザメ大きい！','チンアナゴいた！','また来たいね','ショー楽しみ！'];
setInterval(()=>{const gain=Math.round((S.admission/100)*(1+S.decor.length*.08)*(S.happy/70));S.coins+=gain;S.visitors+=Math.max(1,Math.round(gain/3));S.water=Math.max(35,S.water-.4);S.happy=Math.max(30,Math.min(100,S.happy+(S.water>70?.2:-.4)));$('#bubble').textContent=speeches[Math.floor(Math.random()*speeches.length)];save()},15000);
resize();renderHead();if(!S.tutorial)setTimeout(()=>tutorial(0),500);
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
