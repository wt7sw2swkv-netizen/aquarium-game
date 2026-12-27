// Friends in the same room code: PeerJS public signalling (no account)
// + WebRTC data channels between devices. Only the display name, avatar
// choice, place/position/heading and short stamps are sent. The room
// code itself is hashed before it becomes the host peer id, so the
// code text is never sent to the signalling server.
(function(){
'use strict';
const $q=s=>document.querySelector(s);
const STAMPS=[
 {id:'wave',label:'手を振る'},{id:'clap',label:'拍手'},
 {id:'surprise',label:'驚く'},{id:'point',label:'指さす'},
 {id:'jump',label:'ジャンプ'}];
const stampLabel=id=>(STAMPS.find(s=>s.id===id)||{}).label||'';
let profile={name:'',gender:'male',room:''};
try{const p=JSON.parse(localStorage.getItem('aquarium-friend-profile')||'{}');
 if(p&&typeof p==='object')profile={name:String(p.name||'').slice(0,12),
  gender:p.gender==='female'?'female':'male',room:String(p.room||'').slice(0,24)}}catch(e){}
const myId='p'+Math.random().toString(36).slice(2,10);
let peer=null,hostConn=null,isHost=false,joining=false,joined=false;
let hostId='',roomHash='',sendTimer=0,staleTimer=0,reconnectTimer=0;
const conns=new Map();   // host side: peerId -> DataConnection
const friends=new Map(); // playerId -> state (smoothed for drawing)
let statusText='友達とはまだつながっていないよ';
let peerLibPromise=null;

function saveProfile(){try{localStorage.setItem('aquarium-friend-profile',
 JSON.stringify(profile))}catch(e){}}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,
 c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function setStatus(t){statusText=t;const el=$q('#friendStatus');
 if(el)el.textContent=t;syncChip()}
function friendCount(){return friends.size}
function syncChip(){
 let chip=$q('#friendChip'),bar=$q('#stampBar');
 if(!chip){chip=document.createElement('div');chip.id='friendChip';
  chip.setAttribute('role','status');
  const wrap=$q('#tankWrap');if(wrap)wrap.appendChild(chip)}
 if(!bar){bar=document.createElement('div');bar.id='stampBar';
  bar.setAttribute('aria-label','友達へのスタンプ');
  bar.innerHTML=STAMPS.map(s=>'<button type="button" data-stamp="'+s.id+'">'
   +s.label+'</button>').join('');
  bar.addEventListener('click',e=>{const b=e.target.closest('[data-stamp]');
   if(b)sendStamp(b.dataset.stamp)});
  const wrap=$q('#tankWrap');if(wrap)wrap.appendChild(bar)}
 const on=joined||joining;
 chip.hidden=!on;bar.hidden=!joined;
 if(on)chip.textContent=joined
  ?(friendCount()?'友達 '+friendCount()+'人と一緒':'友達を待っているよ')
  :'友達とつないでいるよ';
}
function loadPeerLib(){
 if(window.Peer)return Promise.resolve();
 if(peerLibPromise)return peerLibPromise;
 const urls=['https://unpkg.com/peerjs@1.5.2/dist/peerjs.min.js',
  'https://cdn.jsdelivr.net/npm/peerjs@1.5.2/dist/peerjs.min.js'];
 peerLibPromise=new Promise((resolve,reject)=>{
  const tryUrl=i=>{if(i>=urls.length)return reject(new Error('load'));
   const s=document.createElement('script');s.src=urls[i];s.async=true;
   s.onload=()=>window.Peer?resolve():tryUrl(i+1);
   s.onerror=()=>tryUrl(i+1);document.head.appendChild(s)};
  tryUrl(0)});
 return peerLibPromise}
async function hashRoom(code){
 const text='umikaze-aquarium-room:'+code;
 try{if(crypto&&crypto.subtle){
  const buf=await crypto.subtle.digest('SHA-256',
   new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,'0'))
   .join('').slice(0,28)}}catch(e){}
 let h1=0x811c9dc5,h2=0x01000193;
 for(let i=0;i<text.length;i++){h1=Math.imul(h1^text.charCodeAt(i),0x01000193)>>>0;
  h2=Math.imul(h2+text.charCodeAt(i)*31,0x85ebca6b)>>>0}
 return (h1.toString(16).padStart(8,'0')+h2.toString(16).padStart(8,'0')
  +h1.toString(16).padStart(8,'0')).slice(0,28)}
function myState(){
 const base={t:'state',id:myId,name:profile.name||'ゲスト',
  gender:profile.gender,at:Date.now()};
 try{base.place=(typeof photoLocationLabel==='function')
  ?photoLocationLabel():''}catch(e){base.place=''}
 if(mode==='trip'&&trip){base.world='trip';base.x=trip.x;base.z=trip.z;
  base.heading=(trip.phase==='car'||trip.phase==='boat')?trip.heading:yaw;
  base.phase=trip.phase;base.moving=Math.abs(trip.speed||0)>.2?1:0}
 else if(mode==='walk'){base.world='walk';base.x=lat*1.55;
  base.z=routeZ(pos);base.heading=yaw+(typeof turnYaw==='number'?turnYaw:0);
  base.floor=hotelFloor;base.moving=speedNorm>.04?1:0;
  base.sitting=(sitting||sleeping)?1:0}
 else{base.world=mode;base.x=0;base.z=0;base.heading=yaw;base.moving=0}
 return base}
function broadcast(msg,exceptPeerId){
 if(isHost){conns.forEach((c,pid)=>{if(pid!==exceptPeerId&&c.open)
  try{c.send(msg)}catch(e){}})}
 else if(hostConn&&hostConn.open){try{hostConn.send(msg)}catch(e){}}}
function applyState(m){
 if(!m||m.id===myId||typeof m.id!=='string')return;
 const prev=friends.get(m.id);
 const st={id:m.id,name:String(m.name||'ゲスト').slice(0,12),
  gender:m.gender==='female'?'female':'male',
  place:String(m.place||'').slice(0,32),world:m.world||'walk',
  x:+m.x||0,z:+m.z||0,heading:+m.heading||0,floor:m.floor||1,
  phase:m.phase||'',moving:m.moving?1:0,sitting:m.sitting?1:0,
  stamp:prev?prev.stamp:null,stampAt:prev?prev.stampAt:0,
  seenAt:Date.now(),
  dx:prev?prev.dx:(+m.x||0),dz:prev?prev.dz:(+m.z||0),
  dh:prev?prev.dh:(+m.heading||0)};
 friends.set(m.id,st);syncChip()}
function applyStamp(m){
 if(!m||m.id===myId)return;
 const f=friends.get(m.id);
 if(f){f.stamp=m.stamp;f.stampAt=Date.now();f.seenAt=Date.now()}
 else friends.set(m.id,{id:m.id,name:String(m.name||'ゲスト').slice(0,12),
  gender:m.gender==='female'?'female':'male',place:'',world:'away',
  x:0,z:0,heading:0,dx:0,dz:0,dh:0,stamp:m.stamp,stampAt:Date.now(),
  seenAt:Date.now()});
 syncChip()}
function handleMessage(m,fromPeerId){
 if(!m||typeof m!=='object')return;
 if(m.t==='state'){applyState(m);
  if(isHost)broadcast(m,fromPeerId)}
 else if(m.t==='stamp'){applyStamp(m);
  if(isHost)broadcast(m,fromPeerId)}
 else if(m.t==='bye'){if(m.id&&friends.delete(m.id))syncChip();
  if(isHost)broadcast(m,fromPeerId)}
 else if(m.t==='roster'&&Array.isArray(m.states))
  m.states.forEach(applyState)}
function sendStamp(id){
 if(!joined)return blockedToast('まだ友達とつながっていないよ。設定の「友達と出会う」で同じ合言葉を入れてね');
 const msg={t:'stamp',id:myId,name:profile.name||'ゲスト',
  gender:profile.gender,stamp:id,at:Date.now()};
 broadcast(msg);
 toast(stampLabel(id)+'のスタンプを送ったよ',1800)}
function startLoops(){
 stopLoops();
 sendTimer=setInterval(()=>{if(!joined)return;
  broadcast(myState())},140);
 staleTimer=setInterval(()=>{const now=Date.now();let changed=false;
  friends.forEach((f,id)=>{if(now-f.seenAt>7000){friends.delete(id);
   changed=true}});
  if(changed)syncChip()},1000)}
function stopLoops(){if(sendTimer)clearInterval(sendTimer);
 if(staleTimer)clearInterval(staleTimer);sendTimer=staleTimer=0}
function cleanupPeer(){
 stopLoops();
 conns.forEach(c=>{try{c.close()}catch(e){}});conns.clear();
 if(hostConn){try{hostConn.close()}catch(e){}hostConn=null}
 if(peer){try{peer.destroy()}catch(e){}peer=null}
 isHost=false;joined=false;friends.clear();syncChip()}
function failJoin(reason){
 joining=false;cleanupPeer();
 setStatus(reason);blockedToast(reason,5200);
 const el=$q('#friendSettings');if(el&&typeof settingsUI==='function')settingsUI()}
function becomeHost(){
 isHost=true;
 peer=new Peer(hostId,{debug:0});
 let opened=false;
 peer.on('open',()=>{opened=true;joining=false;joined=true;
  setStatus('つながったよ。同じ合言葉の友達を待っているよ');
  toast('友達の部屋に入ったよ。同じ合言葉の友達が来ると姿が見えるよ',4200);
  startLoops();broadcast(myState());syncChip();
  if($q('#friendSettings'))settingsUI()});
 peer.on('connection',conn=>{
  if(conns.size>=8){conn.on('open',()=>{try{conn.send({t:'full'});
   conn.close()}catch(e){}});return}
  conns.set(conn.peer,conn);
  conn.on('open',()=>{
   try{conn.send({t:'roster',states:[myState(),
    ...[...friends.values()].map(f=>({t:'state',id:f.id,name:f.name,
     gender:f.gender,place:f.place,world:f.world,x:f.x,z:f.z,
     heading:f.heading,floor:f.floor,phase:f.phase,moving:f.moving,
     sitting:f.sitting}))]})}catch(e){}
   broadcast(myState())});
  conn.on('data',m=>handleMessage(m,conn.peer));
  const drop=()=>{conns.delete(conn.peer)};
  conn.on('close',drop);conn.on('error',drop)});
 peer.on('error',err=>{
  if(!opened&&err&&err.type==='unavailable-id'){ // room already has a host
   try{peer.destroy()}catch(e){}peer=null;isHost=false;becomeGuest();return}
  if(joining)failJoin('友達とつながれなかったよ。通信環境を確認して、もう一度試してね');
  else if(joined)setStatus('友達との接続が不安定だよ。姿が見えなくなったら入り直してね')});
 peer.on('disconnected',()=>{if(peer&&!peer.destroyed)
  try{peer.reconnect()}catch(e){}})}
function becomeGuest(){
 isHost=false;
 peer=new Peer({debug:0});
 let opened=false,connected=false;
 const timeout=setTimeout(()=>{if(!connected&&joining){
  // host may have just left: try to take over the room
  try{peer.destroy()}catch(e){}peer=null;becomeHost()}},9000);
 peer.on('open',()=>{opened=true;
  hostConn=peer.connect(hostId,{reliable:true,
   metadata:{app:'umikaze-aquarium'}});
  hostConn.on('open',()=>{connected=true;clearTimeout(timeout);
   joining=false;joined=true;
   setStatus('友達の部屋につながったよ');
   toast('友達の部屋につながったよ。一緒に歩けるよ',3600);
   startLoops();broadcast(myState());syncChip();
   if($q('#friendSettings'))settingsUI()});
  hostConn.on('data',m=>{if(m&&m.t==='full'){
    failJoin('この部屋は友達がいっぱいだよ。別の合言葉を使ってね');return}
   handleMessage(m,null)});
  const drop=()=>{if(!joined)return;
   // host left: keep the room alive by becoming the new host
   joined=false;joining=true;friends.clear();syncChip();
   setStatus('友達との接続が切れたよ。部屋をつなぎ直しているよ');
   clearTimeout(reconnectTimer);
   reconnectTimer=setTimeout(()=>{cleanupPeer();joining=true;
    becomeHost()},600+Math.random()*900)};
  hostConn.on('close',drop);hostConn.on('error',drop)});
 peer.on('error',err=>{
  if(joining&&!connected&&err&&err.type==='peer-unavailable'){
   clearTimeout(timeout);
   try{peer.destroy()}catch(e){}peer=null;becomeHost();return}
  if(joining&&!opened)
   failJoin('友達とつながれなかったよ。通信環境を確認して、もう一度試してね')});
 peer.on('disconnected',()=>{if(peer&&!peer.destroyed)
  try{peer.reconnect()}catch(e){}})}
async function joinFriends(){
 const nameEl=$q('#friendName'),roomEl=$q('#friendRoom');
 if(nameEl)profile.name=nameEl.value.trim().slice(0,12);
 if(roomEl)profile.room=roomEl.value.trim().slice(0,24);
 saveProfile();
 if(!profile.name)return blockedToast('友達に見える名前を入れてね');
 if(profile.room.length<3)
  return blockedToast('友達と同じ合言葉を3文字以上入れてね');
 if(joined||joining)return blockedToast('もう友達の部屋に入っているよ');
 joining=true;setStatus('友達とつないでいるよ');syncChip();
 try{await loadPeerLib()}
 catch(e){joining=false;
  return failJoin('友達機能の読み込みに失敗したよ。通信環境を確認して、もう一度試してね')}
 roomHash=await hashRoom(profile.room);
 hostId='umikaze-aqua-'+roomHash;
 if(window.preloadPeople)preloadPeople();
 becomeHost()}
function leaveFriends(){
 if(joined)broadcast({t:'bye',id:myId});
 joining=false;cleanupPeer();
 setStatus('友達の部屋から出たよ');
 toast('友達の部屋から出たよ',2400);
 if($q('#friendSettings'))settingsUI()}
function setGender(g){
 profile.gender=g==='female'?'female':'male';saveProfile();
 if(joined)broadcast(myState());
 if($q('#friendSettings'))settingsUI();
 toast(profile.gender==='female'?'女性のアバターにしたよ':'男性のアバターにしたよ',2000)}
window.friendSettingsHTML=function(){
 const male=profile.gender!=='female';
 return '<section class="showCodeBox friendBox" id="friendSettings" aria-label="友達と出会う">'
 +'<h3>友達と出会う</h3>'
 +'<p class="small">同じ合言葉を入れた友達同士が、水族館や街で姿が見えて一緒に歩けます。名前・姿・いる場所だけを友達へ送ります。</p>'
 +'<label>友達に見える名前<input id="friendName" maxlength="12" value="'+esc(profile.name)+'" placeholder="名前" autocomplete="off"></label>'
 +'<div class="friendGender" role="group" aria-label="自分のアバター">'
 +'<button type="button" class="btn'+(male?' alt':'')+'" onclick="setFriendGender(\'male\')" aria-pressed="'+male+'">男性</button>'
 +'<button type="button" class="btn'+(!male?' alt':'')+'" onclick="setFriendGender(\'female\')" aria-pressed="'+(!male)+'">女性</button></div>'
 +'<label>友達と同じ合言葉<input id="friendRoom" maxlength="24" value="'+esc(profile.room)+'" placeholder="友達と同じ合言葉" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false"></label>'
 +(joined||joining
   ?'<button type="button" class="btn" onclick="leaveFriends()">友達の部屋から出る</button>'
   :'<button type="button" class="btn alt" onclick="joinFriends()">友達と出会う</button>')
 +'<p class="small" id="friendStatus">'+esc(statusText)
 +(joined?'｜友達 '+friendCount()+'人':'')+'</p></section>'};
window.joinFriends=joinFriends;window.leaveFriends=leaveFriends;
window.setFriendGender=setGender;window.sendFriendStamp=sendStamp;

// ---- drawing friends (name plate + stamp bubble over the avatar) ----
function wrapPi(a){while(a>Math.PI)a-=Math.PI*2;
 while(a<-Math.PI)a+=Math.PI*2;return a}
function smooth(f){
 f.dx+=(f.x-f.dx)*.22;f.dz+=(f.z-f.dz)*.22;
 f.dh+=wrapPi(f.heading-f.dh)*.25}
function drawFriendAt(f,sx,feetY,hPx,look,t,body){
 const age=(Date.now()-(f.stampAt||0))/1000;
 const stamping=f.stamp&&age<2.4;
 let lift=0,rot=0;
 if(stamping){const k=Math.sin(Math.min(1,age/2.4)*Math.PI);
  if(f.stamp==='jump')lift=Math.sin(Math.min(1,age/1.1)*Math.PI)*hPx*.34;
  else if(f.stamp==='surprise')lift=k*hPx*.10;
  else if(f.stamp==='wave')rot=Math.sin(age*10)*.07*k;
  else if(f.stamp==='clap')lift=Math.abs(Math.sin(age*9))*hPx*.045*k}
 else if(f.moving)lift=Math.abs(Math.sin(t*4.6+f.id.length))*hPx*.018;
 if(body&&window.drawPersonSprite){
  const rel=wrapPi(f.dh-look),back=Math.cos(rel)>.35;
  const spr=f.gender==='female'?(back?'visitor-back-1':'visitor-1')
   :(back?'visitor-back-0':'visitor-0');
  drawPersonSprite(spr,sx,feetY-lift,hPx,Math.sin(rel)<0,.98,{rot})}
 const topY=feetY-lift-hPx;
 ctx.save();ctx.textAlign='center';
 ctx.font='700 12px sans-serif';
 const label=f.name+(f.place&&!body?'｜'+f.place:'');
 const tw=Math.min(190,ctx.measureText(label).width+18);
 ctx.fillStyle='rgba(8,28,44,.80)';
 rr(sx-tw/2,topY-30,tw,22,11);ctx.fill();
 ctx.strokeStyle='rgba(232,207,150,.65)';ctx.lineWidth=1;ctx.stroke();
 ctx.fillStyle='#fdf6e3';ctx.fillText(label,sx,topY-15,tw-8);
 if(stamping){const txt=stampLabel(f.stamp);
  ctx.font='800 14px sans-serif';
  const bw=ctx.measureText(txt).width+24;
  const by=topY-62-Math.sin(Math.min(1,age/2.4)*Math.PI)*8;
  ctx.fillStyle='rgba(253,246,227,.96)';
  rr(sx-bw/2,by,bw,28,14);ctx.fill();
  ctx.beginPath();ctx.moveTo(sx-6,by+27);ctx.lineTo(sx+6,by+27);
  ctx.lineTo(sx,by+36);ctx.closePath();ctx.fill();
  ctx.fillStyle='#173a52';ctx.fillText(txt,sx,by+19)}
 ctx.restore()}
window.drawFriendsWalk=function(W,H,t){
 if(!friends.size)return;
 const camX=lat*1.55,camZ=routeZ(pos),zone=zoneAt(pos);
 const eyeY=1.62+(typeof camHeightM==='function'?camHeightM(pos):0)
  -sitF*.50-sleepF*.78;
 const yawE=yaw+(typeof turnYaw==='number'?turnYaw:0),pitchE=pitch;
 const F=Math.min(W*.74,H*.60),vx=W/2,vy=H*.47;
 const cy=Math.cos(yawE),sy=Math.sin(yawE),
  cp=Math.cos(pitchE),sp=Math.sin(pitchE);
 const list=[...friends.values()].filter(f=>f.world==='walk'
  &&(f.floor||1)===hotelFloor);
 list.sort((a,b)=>Math.hypot(b.dx-camX,b.dz-camZ)
  -Math.hypot(a.dx-camX,a.dz-camZ));
 for(const f of list){smooth(f);
  let feetY=0;
  try{feetY=zoneAt(routeZInv(f.dz)).floorY||0}catch(e){}
  if(hotelFloor===4)feetY=Math.max(feetY,3.2);
  const dx=f.dx-camX,dy=feetY-eyeY,dz=f.dz-camZ;
  const rx=dx*cy-dz*sy,rz=dx*sy+dz*cy;
  const cz=dy*sp+rz*cp,cyy=dy*cp-rz*sp;
  if(cz<.45||cz>70)continue;
  const sx=vx+F*rx/cz,sy2=vy-F*cyy/cz,ppm=F/cz;
  if(sx<-90||sx>W+90)continue;
  const hPx=(f.gender==='female'?1.62:1.72)*ppm*(f.sitting?.72:1);
  drawFriendAt(f,sx,sy2,hPx,yawE,t,true)}};
window.drawFriendsTrip=function(W,H,t){
 if(!friends.size||!trip)return;
 const look=yaw,pitchNow=pitch;
 const eyeY=trip.phase==='boat'?2.3:trip.phase==='car'?1.25:1.62;
 const focal=W*.95,horizon=H*.46+pitchNow*H*.45;
 const fx=Math.sin(look),fz=Math.cos(look),rx=-fz,rz=fx;
 const list=[...friends.values()].filter(f=>f.world==='trip');
 list.sort((a,b)=>Math.hypot(b.dx-trip.x,b.dz-trip.z)
  -Math.hypot(a.dx-trip.x,a.dz-trip.z));
 for(const f of list){smooth(f);
  const dx=f.dx-trip.x,dz=f.dz-trip.z;
  const fwd=dx*fx+dz*fz,right=dx*rx+dz*rz;
  if(fwd<.7||fwd>130)continue;
  const sx=W/2+right/fwd*focal,ppm=focal/fwd;
  if(sx<-90||sx>W+90)continue;
  const feetY=horizon+eyeY/fwd*focal;
  const inVehicle=f.phase==='car'||f.phase==='boat';
  const hPx=(f.gender==='female'?1.62:1.72)*ppm;
  drawFriendAt(f,sx,inVehicle?feetY-hPx*.55:feetY,hPx,look,t,!inVehicle)}};
window.addEventListener('beforeunload',()=>{
 if(joined)broadcast({t:'bye',id:myId})});
document.addEventListener('visibilitychange',()=>{
 if(document.visibilityState==='visible'&&joined)broadcast(myState())});
syncChip();
})();
