const $=s=>document.querySelector(s), cv=$('#tank'), ctx=cv.getContext('2d');
const AREAS=window.AREAS, SPECIES=window.SPECIES, DECOR=window.DECOR;
const byId=id=>SPECIES.find(s=>s.id===id), areaById=id=>AREAS.find(a=>a.id===id);
let S; try{S=JSON.parse(localStorage.getItem('aquarium-save-v1'))}catch(e){}
if(!S||S.v!==1){S={v:1,name:'マイ水族館',coins:8000,area:'coral',owned:{},levels:{},discovered:[],decor:[],admission:800,staff:1,full:{},water:100,happy:70,visitors:0,last:Date.now(),night:false,volume:.8,muted:false,tutorial:0,pity:0,claimed:[]};
['coral-0','coral-6','pacific-10','antarctic-1','fresh-0'].forEach(id=>{S.owned[id]=1;S.discovered.push(id)});}
let cur=S.area, zoom=1, panX=0, panY=0, entities=[], foods=[], bubbles=[], showAnim=null, dragDecor=null;
const save=()=>{S.last=Date.now();localStorage.setItem('aquarium-save-v1',JSON.stringify(S));renderHead()};
const ownedList=()=>Object.keys(S.owned).filter(id=>S.owned[id]>0).map(byId).filter(Boolean);
const capacity=()=>30+S.staff*10+S.decor.length*2, totalCount=()=>Object.values(S.owned).reduce((a,b)=>a+b,0);
function toast(t){const e=$('#toast');e.textContent=t;e.style.opacity=1;setTimeout(()=>e.style.opacity=0,2200)}
function renderHead(){$('#nameBtn').textContent='✏️ '+S.name;$('#coins').textContent='🪙 '+Math.floor(S.coins).toLocaleString();$('#dayBtn').textContent=S.night?'昼':'夜';$('#soundBtn').textContent=S.muted?'🔇':'🔊';
$('#status').innerHTML=`<span>幸福 ${Math.round(S.happy)}%｜水質 ${Math.round(S.water)}%｜来館 ${S.visitors}</span><span>図鑑 ${S.discovered.length}/143｜${totalCount()}/${capacity()}匹</span>`;
document.querySelectorAll('#areas button').forEach(b=>b.classList.toggle('on',b.dataset.id===cur));}
$('#areas').innerHTML=AREAS.map(a=>`<button data-id="${a.id}">${a.name}</button>`).join('');
document.querySelectorAll('#areas button').forEach(b=>b.onclick=()=>{cur=b.dataset.id;S.area=cur;zoom=1;panX=panY=0;spawn();save();sfx(520)});
function resize(){const r=cv.parentElement.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);cv.width=r.width*d;cv.height=r.height*d;ctx.setTransform(d,0,0,d,0,0)}addEventListener('resize',resize);
// idle income
(function(){const sec=Math.min(8*3600,(Date.now()-(S.last||Date.now()))/1000),gain=Math.floor(sec/60)*(20+S.admission/40)*(1+S.decor.length*.05);if(gain>10){S.coins+=gain;setTimeout(()=>toast('放置収入 +'+gain+'コイン'),600)}})();
function spawn(){entities=[];const list=ownedList().filter(s=>s.area===cur);const a=areaById(cur);
list.forEach((sp,i)=>{const n=Math.min(S.owned[sp.id],sp.size<20?6:3);for(let k=0;k<n;k++){const depth=.25+Math.random()*.75;entities.push({sp,x:Math.random(),y:.25+Math.random()*.6,depth,dir:Math.random()<.5?-1:1,ph:Math.random()*9,mode:sp.land?'land':'water',timer:Math.random()*8})}});
if(!entities.length)entities=[];bubbles=Array.from({length:35},()=>({x:Math.random(),y:Math.random(),r:1+Math.random()*3,s:.02+Math.random()*.05}));}
spawn();
// audio: synth BGM + soft murmur noise + sfx, first tap enables
let AC,master;function audio(){if(AC)return;AC=new(window.AudioContext||window.webkitAudioContext)();master=AC.createGain();master.gain.value=S.muted?0:S.volume;master.connect(AC.destination);
const notes=[261.6,329.6,392,493.9,392,329.6];let i=0;setInterval(()=>{if(!AC||S.muted)return;const o=AC.createOscillator(),g=AC.createGain();o.type='sine';o.frequency.value=notes[i++%notes.length];g.gain.setValueAtTime(.035,AC.currentTime);g.gain.exponentialRampToValueAtTime(.0001,AC.currentTime+2.4);o.connect(g).connect(master);o.start();o.stop(AC.currentTime+2.5)},2400);
const len=AC.sampleRate*2,buf=AC.createBuffer(1,len,AC.sampleRate),d=buf.getChannelData(0);for(let j=0;j<len;j++)d[j]=(Math.random()*2-1)*.25;
const src=AC.createBufferSource();src.buffer=buf;src.loop=true;const f=AC.createBiquadFilter();f.type='bandpass';f.frequency.value=500;const g=AC.createGain();g.gain.value=.012;src.connect(f).connect(g).connect(master);src.start();}
addEventListener('pointerdown',()=>{audio();if(AC&&AC.state==='suspended')AC.resume()},{once:false});
function sfx(fr=660,dur=.15){if(!AC||S.muted)return;const o=AC.createOscillator(),g=AC.createGain();o.frequency.value=fr;g.gain.setValueAtTime(.08,AC.currentTime);g.gain.exponentialRampToValueAtTime(.0001,AC.currentTime+dur);o.connect(g).connect(master);o.start();o.stop(AC.currentTime+dur)}
function cheer(){[523,659,784,1046].forEach((f,i)=>setTimeout(()=>sfx(f,.35),i*130))}
// drawing helpers
function rr(x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r)}
function fishShape(e,w,h,t){const sp=e.sp,cols={fish:'#ffb347',shark:'#8fa8b8',ray:'#7d8fa3',whale:'#5b7fa6',dolphin:'#7fb3d5',orca:'#222',penguin:'#223',seal:'#9aa7b1',otter:'#7a5230',capybara:'#9a7448',turtle:'#4e9a51',jelly:'#f4a7c3',octopus:'#c65d7b',eel:'#6aa84f',garden_eel:'#e8d8b0',discus:'#f28c28',puffer:'#e8c85a',seahorse:'#e8a13a',bear:'#f4f4f0',fox:'#eef2f5',bird:'#334',salamander:'#7a6a4a',lobster:'#c0392b',shrimp:'#f2a65a',squid:'#d98cb3',angler:'#33475b',isopod:'#8d99ae',star:'#f2a65a',urchin:'#333',cucumber:'#c98ba6',sponge:'#e8dcc0',tunicate:'#b8d8e8'};
let c=cols[sp.type]||'#ffb347';if(sp.name.includes('クマノミ'))c='#ff7f2a';if(sp.name.includes('ナンヨウハギ'))c='#2456c8';if(sp.name.includes('キイロ'))c='#ffd21f';if(sp.name.includes('テトラ'))c='#35c4e8';if(sp.name.includes('シロイルカ'))c='#f2f6f8';if(sp.name.includes('クリオネ'))c='#ffd6e0';
ctx.save();ctx.scale(e.dir,1);const wag=Math.sin(t*4+e.ph)*h*.12;
if(['penguin'].includes(sp.type)){const swim=e.mode==='water';ctx.rotate(swim?0:Math.sin(t*6+e.ph)*.05);ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(0,0,w*.32,h*.62,swim?Math.PI/2.4:0,0,7);ctx.fill();ctx.fillStyle='#fff';ctx.beginPath();ctx.ellipse(w*.05,h*.08,w*.20,h*.42,swim?Math.PI/2.4:0,0,7);ctx.fill();ctx.fillStyle='#f59e0b';ctx.beginPath();ctx.moveTo(w*.30,-h*.38);ctx.lineTo(w*.48,-h*.30);ctx.lineTo(w*.30,-h*.22);ctx.fill();ctx.fillStyle='#111';ctx.beginPath();ctx.arc(w*.18,-h*.38,Math.max(2,h*.05),0,7);ctx.fill();if(!swim){ctx.fillStyle='#f59e0b';ctx.fillRect(-w*.22,h*.58,w*.18,h*.08);ctx.fillRect(w*.05,h*.58,w*.18,h*.08)}}
else if(['seal','otter','capybara','bear','fox'].includes(sp.type)){ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(0,0,w*.55,h*.34,0,0,7);ctx.fill();ctx.beginPath();ctx.arc(w*.48,-h*.18,h*.30,0,7);ctx.fill();ctx.fillStyle='#222';ctx.beginPath();ctx.arc(w*.58,-h*.24,Math.max(2,h*.05),0,7);ctx.fill();ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(-w*.55,h*.15,w*.22,h*.10,.5,0,7);ctx.fill();if(sp.type==='capybara'){ctx.fillRect(-w*.35,h*.25,w*.12,h*.35);ctx.fillRect(w*.25,h*.25,w*.12,h*.35);ctx.fillStyle='#6b4a2a';ctx.beginPath();ctx.ellipse(w*.62,-h*.05,h*.18,h*.14,0,0,7);ctx.fill()}}
else if(sp.type==='jelly'){ctx.fillStyle=c;ctx.globalAlpha=.85;ctx.beginPath();ctx.arc(0,0,w*.4,Math.PI,0);ctx.fill();ctx.strokeStyle=c;ctx.lineWidth=Math.max(2,w*.04);for(let i=-2;i<=2;i++){ctx.beginPath();ctx.moveTo(i*w*.14,0);ctx.quadraticCurveTo(i*w*.14+wag,h*.5,i*w*.12,h*.85);ctx.stroke()}ctx.globalAlpha=1}
else if(sp.type==='turtle'){ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(0,0,w*.5,h*.36,0,0,7);ctx.fill();ctx.strokeStyle='#2f6b33';for(let i=-1;i<=1;i++){ctx.beginPath();ctx.ellipse(i*w*.2,0,w*.14,h*.25,0,0,7);ctx.stroke()}ctx.fillStyle='#7fbf6a';ctx.beginPath();ctx.arc(w*.58,0,h*.18,0,7);ctx.fill()}
else if(sp.type==='octopus'||sp.type==='squid'){ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(0,-h*.15,w*.34,h*.42,0,0,7);ctx.fill();ctx.strokeStyle=c;ctx.lineWidth=Math.max(3,w*.07);for(let i=-3;i<=3;i++){ctx.beginPath();ctx.moveTo(i*w*.08,h*.2);ctx.quadraticCurveTo(i*w*.13+wag,h*.55,i*w*.16,h*.8);ctx.stroke()}}
else if(sp.type==='garden_eel'){ctx.fillStyle=c;rr(-w*.08,-h*.9,w*.16,h*.9,w*.08);ctx.fill();ctx.fillStyle='#8a6d3b';ctx.fillRect(-w*.08,-h*.55,w*.16,h*.08);ctx.fillStyle='#111';ctx.beginPath();ctx.arc(w*.03,-h*.82,2.5,0,7);ctx.fill()}
else if(sp.type==='ray'){ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(0,0,w*.62,h*.28,0,0,7);ctx.fill();ctx.strokeStyle=c;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-w*.6,0);ctx.quadraticCurveTo(-w*.95,wag,-w*1.15,h*.3);ctx.stroke()}
else{ // fish-like
ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(0,0,w*.55,h*.34,0,0,7);ctx.fill();
ctx.beginPath();ctx.moveTo(-w*.5,0);ctx.lineTo(-w*.82,-h*.38+wag);ctx.lineTo(-w*.82,h*.38+wag);ctx.closePath();ctx.fill();
ctx.globalAlpha=.35;ctx.fillStyle='#fff';ctx.beginPath();ctx.ellipse(w*.05,h*.13,w*.42,h*.16,0,0,7);ctx.fill();ctx.globalAlpha=1;
if(sp.type==='orca'){ctx.fillStyle='#fff';ctx.beginPath();ctx.ellipse(w*.25,-h*.12,w*.16,h*.12,0,0,7);ctx.fill()}
if(sp.type==='shark'||sp.type==='orca'||sp.type==='dolphin'){ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(-w*.05,-h*.3);ctx.lineTo(w*.12,-h*.62);ctx.lineTo(w*.25,-h*.28);ctx.fill()}
ctx.fillStyle='#111';ctx.beginPath();ctx.arc(w*.36,-h*.08,Math.max(2,h*.055),0,7);ctx.fill();}
ctx.restore()}
let lastT=0;
function draw(ts){requestAnimationFrame(draw);const t=ts/1000,dt=Math.min(.05,t-(lastT||t));lastT=t;const W=cv.clientWidth,H=cv.clientHeight;if(!W)return;if(cv.width!==W*Math.min(devicePixelRatio||1,2))resize();
const a=areaById(cur),landH=a.land?H*a.land:0,waterY=landH;
ctx.save();ctx.translate(W/2+panX,H/2+panY);ctx.scale(zoom,zoom);ctx.translate(-W/2,-H/2);
// sky / land
let g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,S.night?'#10243d':a.sky[0]);g.addColorStop(1,S.night?'#1b3a5c':a.sky[1]);ctx.fillStyle=g;ctx.fillRect(-W,-H,W*3,H*3);
if(a.land){ctx.fillStyle=a.ground;ctx.beginPath();ctx.moveTo(-W,waterY);for(let x=-W;x<=W*2;x+=40)ctx.lineTo(x,waterY-18-Math.sin(x*.01+cur.length)*14-(cur==='antarctic'?35:0));ctx.lineTo(W*2,waterY+8);ctx.lineTo(-W,waterY+8);ctx.fill();
if(cur==='antarctic'){ctx.fillStyle='#ffffff';for(let i=0;i<5;i++){ctx.beginPath();ctx.moveTo(W*i/4-80,waterY);ctx.lineTo(W*i/4+40,waterY-H*.34);ctx.lineTo(W*i/4+170,waterY);ctx.fill()}}
if(cur==='arctic'){ctx.fillStyle='#f4fbff';for(let i=0;i<7;i++){rr(W*i/6-30,waterY-16-(i%3)*8,110,24,12);ctx.fill()}}
if(cur==='river'||cur==='fresh'){ctx.fillStyle='#2e7d4f';for(let i=0;i<9;i++){const x=W*i/8;ctx.fillRect(x,waterY-H*.22,8,H*.22);ctx.beginPath();ctx.arc(x+4,waterY-H*.25,34,0,7);ctx.fill()}}}
// water
g=ctx.createLinearGradient(0,waterY,0,H);g.addColorStop(0,a.water[0]);g.addColorStop(1,S.night?'#04101f':a.water[1]);ctx.globalAlpha=.96;ctx.fillStyle=g;ctx.fillRect(-W,waterY,W*3,H-waterY+H);ctx.globalAlpha=1;
// light rays + depth haze
if(cur!=='deep'){ctx.fillStyle='rgba(255,255,255,.10)';for(let i=0;i<5;i++){ctx.beginPath();const x=W*(.12+i*.2)+Math.sin(t*.3+i)*12;ctx.moveTo(x,waterY);ctx.lineTo(x+46,waterY);ctx.lineTo(x-30,H);ctx.lineTo(x-90,H);ctx.fill()}}
else{for(let i=0;i<50;i++){ctx.fillStyle=`rgba(140,220,255,${.3+Math.sin(t*2+i)*.3})`;ctx.beginPath();ctx.arc((i*97)%W,waterY+((i*61)%Math.max(1,H-waterY)),1.8,0,7);ctx.fill()}}
// ground / coral silhouettes
ctx.fillStyle=cur==='coral'?'#d9b77c':a.ground;ctx.beginPath();ctx.ellipse(W/2,H+30,W*.75,90,0,Math.PI,0);ctx.fill();
if(cur==='coral'){['#ff7f9e','#ff9f43','#c56cf0'].forEach((c,i)=>{ctx.strokeStyle=c;ctx.lineWidth=7;for(let k=0;k<6;k++){const x=W*(.08+i*.35+k*.035);ctx.beginPath();ctx.moveTo(x,H);ctx.quadraticCurveTo(x+18,H-55,x-8,H-95-k*7);ctx.stroke()}})}
// decor (behind/front by y)
S.decor.filter(d=>d.area===cur).forEach(d=>{const m=DECOR.find(x=>x.id===d.id);ctx.save();ctx.translate(d.x*W,d.y*H);ctx.scale(d.scale||1,d.scale||1);ctx.rotate(d.rot||0);ctx.font='54px serif';ctx.textAlign='center';ctx.fillText(m?m.icon:'🪸',0,0);ctx.restore()});
// bubbles only in water
ctx.strokeStyle='rgba(255,255,255,.65)';bubbles.forEach(b=>{b.y-=b.s*dt;if(b.y<0)b.y=1;const y=waterY+b.y*(H-waterY);ctx.beginPath();ctx.arc(b.x*W+Math.sin(t+b.x*9)*4,y,b.r,0,7);ctx.stroke()});
// food only in water
foods=foods.filter(f=>t-f.t<4);foods.forEach(f=>{ctx.fillStyle='#ffe08a';ctx.beginPath();ctx.arc(f.x*W,waterY+((t-f.t)*.08+f.y)*(H-waterY),3,0,7);ctx.fill()});
// entities sorted by depth
entities.sort((x,y)=>x.depth-y.depth).forEach(e=>{const sp=e.sp;e.timer-=dt;
const base=Math.max(16,Math.min(210,Math.pow(sp.size,0.62)*4.2));const scale=(0.55+e.depth*.65);let w=base*scale,h=w*.55;
if(sp.type==='penguin'){h=base*scale;w=h*.62} // same body size land/swim
const speed=(sp.size>300?.012:sp.size>80?.025:.05)*(.5+e.depth*.7);
if(sp.land){if(e.timer<0){e.mode=e.mode==='land'?'water':'land';e.timer=5+Math.random()*7;if(e.mode==='land')e.x=.25+Math.random()*.5}
 if(e.mode==='land'){e.x+=e.dir*speed*.35*dt*10;if(e.x<.08||e.x>.92)e.dir*=-1;e.y=(waterY-8)/H}
 else{e.x+=e.dir*speed*dt*10;if(e.x<.05||e.x>.95)e.dir*=-1;e.y=Math.min(.92,(waterY+55)/H+Math.sin(t+e.ph)*.02)}}
else if(sp.type==='garden_eel'){e.x=e.x;e.y=.96;e.dir=1}
else{e.x+=e.dir*speed*dt*10;if(e.x<.04||e.x>.96)e.dir*=-1;const minY=(waterY+42)/H;e.y+=Math.sin(t*.7+e.ph)*.0007;e.y=Math.max(minY,Math.min(.9,e.y))}
const x=e.x*W,y=e.y*H+(sp.land&&e.mode==='land'?-h*.45:Math.sin(t*2+e.ph)*4);
ctx.save();ctx.translate(x,y);ctx.globalAlpha=1; // never translucent
ctx.shadowColor='rgba(0,0,0,.35)';ctx.shadowBlur=10*e.depth;ctx.shadowOffsetY=8*e.depth;
if(e.depth<.45)ctx.filter='blur(1.2px) saturate(.75) brightness(1.05)';else if(e.depth>.85)ctx.filter='saturate(1.15)';
fishShape(e,w,h,t);ctx.restore()});
if(!entities.length){ctx.fillStyle='#ffffffdd';ctx.font='bold 17px sans-serif';ctx.textAlign='center';ctx.fillText('このエリアは空きです。下のガチャで迎えよう',W/2,H*.55)}
// visitors silhouettes + speech
ctx.fillStyle='rgba(10,25,40,.55)';for(let i=0;i<6;i++){const x=W*(.08+i*.17)+Math.sin(t*.5+i)*5,y=H-8;ctx.beginPath();ctx.arc(x,y-42,11,0,7);ctx.fill();rr(x-13,y-32,26,34,10);ctx.fill()}
// glass reflection
const gg=ctx.createLinearGradient(0,0,W,H);gg.addColorStop(0,'rgba(255,255,255,.16)');gg.addColorStop(.35,'rgba(255,255,255,0)');gg.addColorStop(1,'rgba(255,255,255,.07)');ctx.fillStyle=gg;ctx.fillRect(0,0,W,H);
if(showAnim)drawShow(W,H,t);
ctx.restore();}
requestAnimationFrame(draw);
function drawShow(W,H,t){const p=(t-showAnim.t)/9;if(p>1){showAnim=null;return}const jump=Math.sin(Math.min(1,p)*Math.PI),x=W*(.15+.7*p),y=H*.72-jump*H*.52;
ctx.fillStyle='#bfe9ff';ctx.fillRect(0,0,W,H*.30);ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(W*.85,H*.12,28,0,7);ctx.fill();
ctx.strokeStyle='#888';ctx.beginPath();ctx.moveTo(W*.62,0);ctx.lineTo(W*.62,H*.18);ctx.stroke();ctx.fillStyle='#ff4757';ctx.beginPath();ctx.arc(W*.62,H*.21,17,0,7);ctx.fill();
const sp=showAnim.sp,e={sp,dir:1,ph:0,mode:'water'};ctx.save();ctx.translate(x,y);ctx.rotate(-.5+jump);fishShape(e,showAnim.big?230:170,90,t);ctx.restore();
// diver/instructor human size
ctx.save();ctx.translate(x-70,y+35);ctx.strokeStyle='#123';ctx.lineWidth=9;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-28,34);ctx.moveTo(0,0);ctx.lineTo(24,30);ctx.moveTo(0,-28);ctx.lineTo(0,2);ctx.moveTo(0,-18);ctx.lineTo(30,-34);ctx.stroke();ctx.fillStyle='#f2c49b';ctx.beginPath();ctx.arc(0,-40,13,0,7);ctx.fill();ctx.restore();
ctx.fillStyle='#fff';for(let i=0;i<28;i++){ctx.beginPath();ctx.arc(x+(Math.random()-.5)*150,H*.74-Math.random()*jump*70,3,0,7);ctx.fill()}
ctx.fillStyle='#123';ctx.font='bold 22px sans-serif';ctx.textAlign='center';ctx.fillText(showAnim.title,W/2,42)}
// pointer: pinch zoom (no zoom-out below 1), pan, decor drag
let pointers=new Map(),pinchD=0;
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
const r=cv.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
dragDecor=[...S.decor].reverse().find(d=>d.area===cur&&Math.abs(d.x-x)<.09&&Math.abs(d.y-y)<.09)||null});
cv.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId))return;const old=pointers.get(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
if(pointers.size===2){const p=[...pointers.values()],d=Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);if(pinchD)zoom=Math.max(1,Math.min(2.6,zoom*d/pinchD));pinchD=d;if(zoom===1)panX=panY=0}
else if(dragDecor){const r=cv.getBoundingClientRect();dragDecor.x=(e.clientX-r.left)/r.width;dragDecor.y=(e.clientY-r.top)/r.height}
else if(zoom>1){panX+=e.clientX-old.x;panY+=e.clientY-old.y}});
const endP=e=>{pointers.delete(e.pointerId);pinchD=0;if(dragDecor){dragDecor=null;save()}};
cv.addEventListener('pointerup',endP);cv.addEventListener('pointercancel',endP);
cv.addEventListener('wheel',e=>{e.preventDefault();zoom=Math.max(1,Math.min(2.6,zoom*(e.deltaY<0?1.08:.92)));if(zoom===1)panX=panY=0},{passive:false});
// modal UI
const modal=$('#modal'),body=$('#sheetBody');
function open(html){body.innerHTML=html;modal.hidden=false}function close(){modal.hidden=true}
$('#close').onclick=close;modal.addEventListener('click',e=>{if(e.target===modal)close()});
const rarityName=r=>['','★','★★','★★★','★★★★'][r];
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
open(`<h2>ガチャ結果</h2><div class="result">${results.map(s=>`<div class="rare${s.rarity}">${rarityName(s.rarity)} ${s.name} <span class="small">${areaById(s.area).name}</span></div>`).join('')}</div>${refund?`<p>重複変換 +${refund}コイン</p>`:''}<button class="btn" onclick="close()">水槽を見る</button>`)}
function gachaUI(){open(`<h2>ガチャ</h2><p>コイン ${Math.floor(S.coins).toLocaleString()}｜図鑑 ${S.discovered.length}/143</p>
<button class="btn" onclick="doGacha('normal',1)">通常 1回 250</button><button class="btn" onclick="doGacha('normal',10)">通常 10連 2,250（★★以上1体確定）</button>
<button class="btn alt" onclick="doGacha('area',1)">${areaById(cur).name}エリア指定 1回 250</button><button class="btn alt" onclick="doGacha('area',10)">${areaById(cur).name}エリア指定 10連 2,250</button>
<h3>プレミアムガチャ</h3><p class="small">★2 55% / ★3 33% / ★4 12%。10連は未所持1体＋★★★以上1体確定。</p>
<button class="btn" onclick="doGacha('premium',1)">プレミアム 1回 750</button><button class="btn" onclick="doGacha('premium',10)">プレミアム 10連 9,000（未所持確定）</button>`)}
function feedUI(){const list=ownedList().filter(s=>s.area===cur);open(`<h2>${areaById(cur).name}の餌やり</h2>${list.length?list.map(s=>`<div class="card"><b>${s.name}</b><span class="small">餌: ${s.food}｜満腹 ${Math.round(S.full[s.id]||50)}%</span><button class="btn" onclick="feedOne('${s.id}')">餌をあげる</button></div>`).join(''):'<p>このエリアに生き物がいないよ。</p>'}
<button class="btn alt" onclick="feedAll()">このエリア全員に餌（100コイン）</button>`)}
function feedOne(id){S.full[id]=100;S.happy=Math.min(100,S.happy+2);const sp=byId(id);for(let i=0;i<14;i++)foods.push({x:.2+Math.random()*.6,y:Math.random()*.25,t:performance.now()/1000});save();sfx(880);toast(sp.name+'に'+sp.food);close()}
function feedAll(){if(S.coins<100)return toast('コイン不足');S.coins-=100;ownedList().filter(s=>s.area===cur).forEach(s=>S.full[s.id]=100);for(let i=0;i<40;i++)foods.push({x:Math.random(),y:Math.random()*.3,t:performance.now()/1000});save();sfx(880);close();toast('餌やり完了')}
function dexUI(){open(`<h2>図鑑 ${S.discovered.length}/143</h2><div class="grid">${SPECIES.map(s=>{const got=S.discovered.includes(s.id);return `<div class="card"><b>${got?s.name:'？？？'}</b><span class="small">${areaById(s.area).name}｜${rarityName(s.rarity)}<br>${got?s.desc+'<br>大きさ約'+s.size+'cm｜餌 '+s.food:'未発見。エリア指定ガチャで狙える'}</span>${got&&S.owned[s.id]>=2?`<button class="btn" onclick="breed('${s.id}')">繁殖</button>`:''}${got?`<button class="btn alt" onclick="grow('${s.id}')">育てる Lv${S.levels[s.id]||1}</button>`:''}</div>`}).join('')}</div>`)}
function breed(id){if(totalCount()>=capacity())return toast('水槽がいっぱい（'+totalCount()+'/'+capacity()+'）。経営で容量を増やして');S.owned[id]++;save();spawn();toast(byId(id).name+'の赤ちゃん誕生');dexUI()}
function grow(id){const cost=200*((S.levels[id]||1));if(S.coins<cost)return toast('コイン不足');S.coins-=cost;S.levels[id]=(S.levels[id]||1)+1;S.happy=Math.min(100,S.happy+2);save();toast(byId(id).name+' Lv'+S.levels[id]+(S.levels[id]%5===0?' 進化！':''));dexUI()}
function showUI(){const dolphin=SPECIES.find(s=>s.name==='バンドウイルカ'),orca=SPECIES.find(s=>s.name==='シャチ');
const cap=SPECIES.filter(s=>S.owned[s.id]&&['dolphin','orca','seal','penguin','otter','whale'].includes(s.type));
open(`<h2>ショー</h2>
<button class="btn" ${S.owned[dolphin.id]?'':'disabled'} onclick="startShow('${dolphin.id}','イルカショー',false)">イルカショー ${S.owned[dolphin.id]?'':'（バンドウイルカが必要）'}</button>
<button class="btn" ${S.owned[orca.id]?'':'disabled'} onclick="startShow('${orca.id}','シャチショー',true)">シャチショー ${S.owned[orca.id]?'':'（シャチが必要）'}</button>
<button class="btn alt" ${cap.length?'':'disabled'} onclick="startShow('${cap.length?cap[Math.floor(Math.random()*cap.length)].id:''}','おまかせパフォーマンスショー',false)">おまかせパフォーマンス ${cap.length?'':'（ショーできる生き物が必要）'}</button>
<p class="small">インストラクターと一緒にジャンプして、吊りボールを鼻でタッチします。</p>`)}
function startShow(id,title,big){if(!id)return;close();showAnim={sp:byId(id),t:performance.now()/1000,title,big};S.coins+=big?1200:700;S.visitors+=big?300:180;S.happy=Math.min(100,S.happy+5);save();cheer();toast(title+'！ +'+(big?1200:700)+'コイン')}
function decorUI(){open(`<h2>飾り（22種）</h2><p class="small">買うと今のエリアに置きます。水槽でドラッグして移動できます。</p><div class="grid">${DECOR.map(d=>`<div class="card"><div style="font-size:34px">${d.icon}</div><b>${d.name}</b><span class="small">${d.price}コイン</span><button class="btn" onclick="buyDecor('${d.id}')">${areaById(cur).name}に置く</button></div>`).join('')}</div>
<h3>配置済み</h3>${S.decor.map((d,i)=>{const m=DECOR.find(x=>x.id===d.id);return `<div class="card">${m.icon} ${m.name}（${areaById(d.area).name}）<div class="row"><button class="btn" onclick="decorOp(${i},'big')">大きく</button><button class="btn" onclick="decorOp(${i},'small')">小さく</button><button class="btn" onclick="decorOp(${i},'rot')">回転</button><button class="btn" onclick="decorOp(${i},'del')">しまう</button></div></div>`}).join('')||'<p>まだないよ</p>'}`)}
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
const tut=[['ようこそ','下のボタンで7つのエリアを切り替えます。'],['ガチャで集める','通常・エリア指定・プレミアムガチャで143種を集めよう。'],['来館者とコイン','来館者が増えるとコインが貯まります。飾りとショーで人気アップ。'],['餌とお世話','エリアごとに餌をあげて、水質と幸福を保とう。']];
function tutorial(i){S.tutorial=1;save();open(`<h2>${tut[i][0]}（${i+1}/4）</h2><div style="font-size:64px;text-align:center">${['🐠','🎰','👨‍👩‍👧🪙','🍽️'][i]}</div><p>${tut[i][1]}</p>${i<3?`<button class="btn" onclick="tutorial(${i+1})">次へ</button>`:`<button class="btn" onclick="close()">はじめる</button>`}<button class="btn alt" onclick="close()">スキップ</button>`)}
document.querySelectorAll('#menu button').forEach(b=>b.onclick=()=>{audio();({gacha:gachaUI,feed:feedUI,dex:dexUI,show:showUI,decor:decorUI,manage:manageUI,photo:photoUI,settings:settingsUI})[b.dataset.act]()});
$('#nameBtn').onclick=settingsUI;$('#dayBtn').onclick=()=>{S.night=!S.night;save()};
$('#soundBtn').onclick=()=>{audio();toggleMute();close()};
// visitors / economy tick + speech
const speeches=['ペンギンかわいい！','ジンベエザメ大きい！','チンアナゴいた！','また来たいね','ショー楽しみ！'];
setInterval(()=>{const gain=Math.round((S.admission/100)*(1+S.decor.length*.08)*(S.happy/70));S.coins+=gain;S.visitors+=Math.max(1,Math.round(gain/3));S.water=Math.max(35,S.water-.4);S.happy=Math.max(30,Math.min(100,S.happy+(S.water>70?.2:-.4)));$('#bubble').textContent='💬 '+speeches[Math.floor(Math.random()*speeches.length)];save()},15000);
resize();renderHead();if(!S.tutorial)setTimeout(()=>tutorial(0),500);
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
