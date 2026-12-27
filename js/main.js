const $=s=>document.querySelector(s), cv=$('#tank');
// alpha:false lets the compositor skip blending the full-screen canvas;
// desynchronized cuts input-to-photon latency on supporting browsers.
let ctx=cv.getContext('2d',{alpha:false,desynchronized:true});
ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
const AREAS=window.AREAS, SPECIES=window.SPECIES, DECOR=window.DECOR;
// Fallbacks so a stale/mixed cache can never leave the bottom menu dead.
window.realIcon=window.realIcon||(()=> '');window.starIcons=window.starIcons||(r=>'');
window.speciesArt=window.speciesArt||(()=> '');window.decorIcon=window.decorIcon||(()=> '');window.tutorialArt=window.tutorialArt||(()=> '');
if(typeof palette==='undefined')window.palette=()=>({top:'#2a6a9e',mid:'#5a96bd',belly:'#eef8ff',fin:'#3a729e'});
['drawBackdropDetails','drawVisitorsReal','drawFoodReal','drawDecorReal'].forEach(k=>{if(typeof window[k]!=='function')window[k]=()=>{}});
const _spMap=new Map(SPECIES.map(s=>[s.id,s])),_arMap=new Map(AREAS.map(a=>[a.id,a]));
const byId=id=>_spMap.get(id), areaById=id=>_arMap.get(id);
// Whales are far too large for a tank: they are never exhibited, fed or
// drawn from the gacha. They live in the sea and are met from the boat;
// the field guide keeps them as sea encounters (S.whaleSeen counts).
const SEA_WHALES=SPECIES.filter(sp=>sp.type==='whale');
const isSeaWhale=sp=>!!sp&&sp.type==='whale';
const whaleSeenCount=id=>Math.max(0,Math.round(+(S&&S.whaleSeen&&S.whaleSeen[id])||0));
// ===== Gift-shop catalogue (displayed in the walk-in shop at route end) =====
// manpukuPlush keeps its original save key; the rest are new in v36.
const SHOP_PRODUCTS=[
 {key:'manpukuPlush',name:'満腹シャチ',price:1980,happy:2,img:'assets/shop/manpuku-orca-plush.jpg',note:'丸いお腹・ハートのサドルパッチ'},
 {key:'mottoManpuku',name:'も〜っと満腹シャチ',price:3300,happy:3,img:'assets/shop/motto-manpuku.webp?v=40',note:'大きくなった、もっと満腹'},
 {key:'manpukuMini',name:'満腹シャチミニ ボールチェーン',price:1400,happy:2,img:'assets/shop/manpuku-mini-chain.webp?v=40',note:'即完売したミニマスコット'},
 {key:'penguinPlush',name:'ふわふわマゼランペンギンM',price:2240,happy:2,img:'assets/shop/magellan-penguin.webp?v=40',note:'目の周りのピンクが目印'},
 {key:'dolphinPlush',name:'バンドウイルカぬいぐるみ',price:2420,happy:2,img:'assets/shop/dolphin-plush.webp?v=40',note:'ドルフィンスタジアムの人気者'},
 {key:'sealPlush',name:'ゴマフアザラシぬいぐるみS',price:2640,happy:2,img:'assets/shop/seal-plush.webp?v=40',note:'ごま模様のもちもちボディ'},
 {key:'orcyPlush',name:'オルくんぬいぐるみ',price:2450,happy:3,img:'assets/shop/orcy-plush.webp?v=40',note:'マスコットキャラクター・オルくん'},
 {key:'shiagatteru',name:'ムキムキシャチ',price:770,happy:1,img:'assets/shop/shiagatteru-orca.webp?v=40',note:'ムキムキポーズのキーホルダー'},
 {key:'orcaSable',name:'オルカサブレ 6枚入',price:680,happy:1,img:'assets/shop/orca-sable.webp?v=40',note:'シャチ型サブレのお土産'}];
let shopSel='manpukuPlush';
// Cached product image for the souvenir displays (room 412 shelf and
// aquarium-lobby collection case). Bottom-aligned at (x, baseY).
const _productImgs={};
function drawProductImg(pr,x,baseY,heightPx){
 if(!pr||!(heightPx>2))return false;
 const src=pr.img;let im=_productImgs[src];
 if(!im){im=new Image();im.decoding='async';im.src=src;_productImgs[src]=im}
 if(!im.complete||!im.naturalWidth)return false;
 const w=heightPx*im.naturalWidth/im.naturalHeight;
 ctx.drawImage(im,x-w/2,baseY-heightPx,w,heightPx);return true}
const shopProduct=key=>SHOP_PRODUCTS.find(p=>p.key===key)||SHOP_PRODUCTS[0];
let S; try{S=JSON.parse(localStorage.getItem('aquarium-save-v1'))}catch(e){}
if(!S||S.v!==1){S={v:1,name:'マイ水族館',coins:8000,area:'coral',owned:{},levels:{},discovered:[],decor:[],admission:800,staff:1,full:{},water:100,happy:70,visitors:0,last:Date.now(),night:false,volume:.8,muted:false,tutorial:0,pity:0,claimed:[],shop:{manpukuPlush:0},manpukuShow:false};
['coral-0','coral-6','pacific-10','antarctic-1','fresh-0'].forEach(id=>{S.owned[id]=1;S.discovered.push(id)});}
// One tank holds at most two of the same species. A third or later
// individual (gacha, breeding, or an older save) is converted to coins.
const MAX_PER_SPECIES=2;
const duplicateCoinValue=sp=>Math.min(900,Math.floor(200+(sp?sp.rarity:1)*80));
let _capTrimmed=0,_capRefund=0,_whaleMigrated=0;
// Normalize older saves so a missing field cannot break a menu screen.
S=Object.assign({name:'マイ水族館',coins:8000,area:'coral',admission:800,staff:1,water:100,happy:70,visitors:0,night:false,volume:.8,muted:false,tutorial:0,pity:0,calm:false,motionLevel:1,textScale:1,collectionRewards:[],photoSouvenir:'',whaleSeen:{},lastShow:0,lastBreed:0,shop:{manpukuPlush:0},manpukuShow:false},S);
['owned','levels','full','shop','whaleSeen'].forEach(k=>{if(!S[k]||typeof S[k]!=='object')S[k]={}});
Object.keys(S.whaleSeen).forEach(id=>{const sp=byId(id),n=Math.round(+S.whaleSeen[id]);
 if(!isSeaWhale(sp)||!(n>0))delete S.whaleSeen[id];
 else S.whaleSeen[id]=Math.min(9999,n)});
[['whaleSharkPlush','dolphinPlush'],['jellyLamp','orcaSable'],
 ['toteBag','shiagatteru'],['postcardSet','manpukuMini']].forEach(([o,n])=>{
  if(S.shop[o]){S.shop[n]=(S.shop[n]||0)+S.shop[o];delete S.shop[o]}});
SHOP_PRODUCTS.forEach(p=>{S.shop[p.key]=Math.max(0,Math.min(9999,Math.round(+S.shop[p.key]||0)))});
S.manpukuShow=!!S.manpukuShow;
S.meals=Math.max(0,Math.round(+S.meals||0));S.lagoonTouches=Math.max(0,Math.round(+S.lagoonTouches||0));S.tripCount=Math.max(0,Math.round(+S.tripCount||0));
S.fishCaught=Math.max(0,Math.round(+S.fishCaught||0));S.dives=Math.max(0,Math.round(+S.dives||0));
S.townBuys=Math.max(0,Math.round(+S.townBuys||0));S.eventsSeen=Math.max(0,Math.round(+S.eventsSeen||0));
S.mornings=Math.max(0,Math.round(+S.mornings||0));
['lastMealAt','lastLagoonTouchAt','lastMorningBonusAt'].forEach(k=>{
 const v=+S[k];S[k]=isFinite(v)?Math.max(0,Math.min(Date.now()+864e5,v)):0});
['discovered','decor','claimed'].forEach(k=>{if(!Array.isArray(S[k]))S[k]=[]});
// Sanitize: a corrupted/edited save must never NaN the economy or break a screen.
const _num=(v,d,a,b)=>{v=+v;return isFinite(v)?Math.max(a,Math.min(b,v)):d};
S.name=String(S.name||'マイ水族館').slice(0,24);S.coins=_num(S.coins,8000,0,1e9);
S.admission=_num(S.admission,800,0,5000);S.staff=Math.round(_num(S.staff,1,0,99));
S.water=_num(S.water,100,0,100);S.happy=_num(S.happy,70,0,100);
S.visitors=Math.round(_num(S.visitors,0,0,1e9));S.volume=_num(S.volume,.8,0,1);
S.pity=Math.round(_num(S.pity,0,0,14));S.motionLevel=_num(S.motionLevel,S.calm?.55:1,.35,1.15);S.textScale=_num(S.textScale,1,.85,1.3);
if(!Array.isArray(S.collectionRewards))S.collectionRewards=[];S.collectionRewards=[...new Set(S.collectionRewards.filter(x=>typeof x==='string'))];
if(typeof S.photoSouvenir!=='string')S.photoSouvenir='';S.lastShow=_num(S.lastShow,0,0,Date.now()+864e5);
S.lastBreed=_num(S.lastBreed,0,0,Date.now()+864e5);
if(!AREAS.some(a=>a.id===S.area))S.area='coral';
S.discovered=[...new Set(S.discovered.filter(id=>SPECIES.some(x=>x.id===id)))];
Object.keys(S.owned).forEach(id=>{const sp=byId(id);
 if(!sp||!(S.owned[id]>0)){delete S.owned[id];return}
 const n=Math.round(S.owned[id]);
 if(isSeaWhale(sp)){ // old tank whales become sea-encounter records;
  // the count and discovery are kept, the purchase value is refunded
  S.whaleSeen[id]=Math.min(9999,(S.whaleSeen[id]||0)+n);
  if(!S.discovered.includes(id))S.discovered.push(id);
  _whaleMigrated+=n;_capRefund+=n*duplicateCoinValue(sp);
  delete S.owned[id];return}
 if(n>MAX_PER_SPECIES){const excess=n-MAX_PER_SPECIES;
  _capTrimmed+=excess;_capRefund+=excess*duplicateCoinValue(sp);
  S.owned[id]=MAX_PER_SPECIES}
 else S.owned[id]=n});
if(_capTrimmed||_whaleMigrated){S.coins=Math.min(1e9,S.coins+_capRefund);
 // Persist the migration at once so the same excess cannot be refunded
 // again on the next load.
 try{localStorage.setItem('aquarium-save-v1',JSON.stringify(S))}catch(e){}
 if(_whaleMigrated)setTimeout(()=>toast('クジラは水槽展示をやめて、海で出会える生き物になったよ。記録は図鑑に残っているよ',5200),1400)}
S.decor=S.decor.filter(d=>d&&DECOR.some(x=>x.id===d.id)&&AREAS.some(a=>a.id===d.area))
 .map(d=>({id:d.id,area:d.area,x:_num(d.x,.5,.03,.97),y:_num(d.y,.78,.05,.97),
  scale:_num(d.scale,1,.4,2),rot:_num(d.rot,0,-6.3,6.3)}));
const escHtml=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let _reducedMotion=false;
try{const _mq=matchMedia('(prefers-reduced-motion: reduce)');_reducedMotion=_mq.matches;
 _mq.addEventListener&&_mq.addEventListener('change',e=>_reducedMotion=e.matches)}catch(e){}
const calmMotion=()=>!!S.calm||_reducedMotion||S.motionLevel<.8;
const motionScale=()=>_reducedMotion?.55:clamp(S.motionLevel,.35,1.15);
function applyTextScale(){try{document.documentElement.style.setProperty('--textScale',String(clamp(S.textScale,.85,1.3)))}catch(e){}}
applyTextScale();
// Day/night follows Japan time (day 06:00-17:59, night 18:00-05:59),
// not whatever the saved toggle happened to be left on last night.
// The header button and waking from the bed still override it, but
// only until the next 06:00 / 18:00 boundary, then the clock wins.
function jstHourOf(now){return new Date(now+9*3600e3).getUTCHours()}
function isNightJST(now){const h=jstHourOf(now==null?Date.now():now);
 return h>=18||h<6}
function nextDayNightBoundary(now){now=now==null?Date.now():now;
 const j=new Date(now+9*3600e3);
 const base=Date.UTC(j.getUTCFullYear(),j.getUTCMonth(),j.getUTCDate());
 const cands=[base+6*3600e3,base+18*3600e3,base+30*3600e3];
 for(const c of cands)if(now+9*3600e3<c)return c-9*3600e3;
 return base+42*3600e3-9*3600e3}
S.nightOverrideUntil=_num(S.nightOverrideUntil,0,0,Date.now()+7*864e5);
function syncDayNight(){if(S.nightOverrideUntil>Date.now())return false;
 const night=isNightJST();
 if(S.night===night)return false;
 S.night=night;return true}
syncDayNight(); // correct before first paint: daytime in Japan is day
let nightF=S.night?1:0; // eased 0..1 so day/night cross-fades, never snaps
// How busy the hall feels: grows with total visitors + happiness, thins
// out at night. Drives how many people stand at the glass.
const crowdLevel=()=>clamp(.38+Math.log10(1+S.visitors)/4.2+S.happy/320-(S.night?.16:0),.32,1.12);
let cur=S.area, entities=[], foods=[], bubbles=[], showAnim=null, dragDecor=null, selectedDecor=null, dragDecorOff={x:0,y:0}, fureai=null;
// First-person state. Two modes:
//  'walk' = corridor with tanks on BOTH sides; pos = position along the corridor
//           (one unit per tank slot), lat = sideways offset (-1 left wall / +1 right wall)
//  'view' = frontal tank viewing (tap a tank in the corridor); approach = distance
//           to the glass (0 far / 1 nose to glass)
// yaw = look direction, pitch = look up/down. Joystick walks (no running);
// drag looks around 360 degrees.
let mode='walk';
let approach=.25, approachTarget=.25, yaw=0, yawTarget=0, pitch=0, pitchTarget=0, stepPhase=0, tankRect=null;
let pos=0, lat=0, velZ=0, velLat=0, velA=0, autoZ=null, speedNorm=0, lastStep=0;
let hotelFloor=1, hotelInside=false, inLagoon=false; // hotel lobby/4F + dolphin lagoon pool
let autoHotel=null, liftArm=true; // legacy auto-walk flags (kept null)
let autoPath=null; // BFS auto-walk: room/balcony/lagoon <-> areas/hotel/shop
let trip=null; // ordinary-car -> coast -> boat trip scene state
const CAR={x:-9.0,z:-15.2}; // ordinary hatchback parked by the hotel front
let tankQuads=[]; // screen-space tank windows in the corridor, for tap detection
let shopQuads=[],shopBuyAt=0; // end-of-route gift shop storefront + buy reaction
let plaqueQuads=[],pendingPlaque=null,pendingShop=null; // wall species plaques (tap = explanation)
let viewTrans=0,pendingTank=null; // frontal-view dolly-in transition + tapped tank highlight
const slotSide=i=>i%2===0?-1:1; // areas alternate left / right along the route
const joy={x:0,y:0,mag:0,active:false};
// Car controls are a real wheel + pedals, not the joystick: drag the
// wheel round to steer (it self-centres on release), hold the pedals.
const driveInput={wheel:0,dragging:false,pointerId:null,lastAngle:0,
 accel:false,brake:false,throttleF:0};
let safeBottomPx=0;
function paintWheel(){const r=$('#wheelRotor'),w=$('#steeringWheel');
 if(r)r.style.transform='rotate('+(driveInput.wheel*57.2958).toFixed(1)+'deg)';
 if(w)w.setAttribute('aria-valuenow',Math.round(driveInput.wheel/2.2*100))}
function resetDriveInput(){driveInput.wheel=0;driveInput.dragging=false;
 driveInput.pointerId=null;driveInput.accel=false;driveInput.brake=false;
 driveInput.throttleF=0;
 document.querySelectorAll('#pedals button.on').forEach(b=>b.classList.remove('on'));
 paintWheel()}
function syncDriveControls(){
 const driving=mode==='trip'&&!!trip&&trip.phase==='car';
 const dc=$('#driveControls'),joyEl=$('#joy');
 if(dc)dc.hidden=!driving;
 document.body.classList.toggle('driving',driving);
 if(joyEl&&!showAnim)joyEl.style.display=driving?'none':'';
 if(!driving&&(driveInput.accel||driveInput.brake||driveInput.dragging))
  resetDriveInput();
 if(driving)paintWheel()}
const keys=new Set();
// ===== Real-life scale: ONE linear px-per-cm at each camera distance =====
// No compression curve and no minimum size: at the same distance a 120cm
// capybara is exactly 15x an 8cm clownfish, a 115cm emperor penguin is
// 115/170 of a 170cm visitor, and a 520cm aquarium orca (like Suma's
// Stella/Ran, about 5.2m) is 520/170 of that visitor.
// Apparent size changes only through true perspective (distance / depth).
function realLengthPx(sizeCm,pxPerCm){return Math.max(0,sizeCm)*pxPerCm}
// Natural, unhurried movement: body-lengths per second by kind of animal.
function creaturePace(sp,mode){
 const ty=sp.type||'fish';
 if(ty==='garden_eel'||ty==='star'||ty==='urchin')return .012;
 if(ty==='jelly')return .07;
 if(ty==='pteropod')return .34; // wing-flap swimming, not jelly drift
 if(ty==='turtle')return .16;
 if(ty==='octopus'||ty==='squid')return .14;
 if(ty==='crab'||ty==='shrimp'||ty==='lobster')return .11;
 if(ty==='capybara')return mode==='land'?.20:.26;
 if(ty==='penguin')return mode==='land'?.30:.52;
 if(ty==='otter')return mode==='land'?.30:.42;
 if(ty==='seal'||ty==='sealion'||ty==='walrus')return mode==='land'?.16:.40;
 if(ty==='bird')return mode==='fly'?.85:mode==='float'?.10:.06;
 if(ty==='bear'||ty==='fox')return .24;
 if(ty==='whale')return .20;
 if(ty==='orca')return .34;
 if(ty==='dolphin')return .46;
 if(ty==='shark')return .30;
 if(ty==='ray')return .26;
 if(sp.size>300)return .24;
 if(sp.size>80)return .36;
 if(sp.size>25)return .48;
 return .58}
function creatureSpeedFrac(sp,mode,tankWidthCm){
 // fraction of tank width per second, capped so giants glide, not race
 const raw=sp.size*creaturePace(sp,mode)/Math.max(200,tankWidthCm);
 const cap=sp.size>500?.020:sp.size>150?.026:sp.size>50?.032:.040;
 return Math.max(.004,Math.min(cap,raw))}
function wagFreq(sp,mode){
 const ty=sp.type||'fish';
 if(ty==='jelly')return 1.25;
 if(ty==='pteropod')return 2.6;
 if(ty==='garden_eel')return .85;
 if(ty==='ray')return 1.15;
 if(ty==='penguin')return mode==='land'?3.0:1.9;
 if(ty==='bird')return mode==='fly'?5.2:mode==='float'?.8:1.1;
 if(ty==='turtle')return 1.1;
 if(sp.size>300)return 1.15;
 if(sp.size>80)return 1.65;
 if(sp.size>25)return 2.15;
 return 2.7}
// Physical tank dimensions (cm): window width / height / water depth.
const TANK_DIM={river:{w:520,h:210,d:185},fresh:{w:760,h:240,d:225},
 coral:{w:820,h:260,d:245},pacific:{w:2600,h:400,d:540},deep:{w:900,h:300,d:360},
 arctic:{w:1500,h:330,d:500},antarctic:{w:1700,h:350,d:540}};
const tankDim=id=>TANK_DIM[id]||TANK_DIM.coral;
const DECOR_CM={'サンゴ':75,'岩':115,'流木':150,'水草':85,'貝殻':42,'宝箱':82,'沈没船':240,
 'トンネル':190,'アーチ':175,'イソギンチャク':48,'海藻':120,'砂山':150,'氷山':230,'雪だるま':105,
 '滝':180,'橋':210,'灯台':260,'気泡柱':70,'光の柱':70,'洞窟':200,'柱':150,'ボール':58};
// Stable per-species pseudo-random (same layout every frame / visit).
function hash01(str){let h=2166136261;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619)}
 return ((h>>>0)%100000)/100000}
// Body proportions as fractions of the species' real length (size cm):
// [horizontal length, vertical height]. A 16m whale is long but not 8m
// tall; a garden eel is mostly height; a penguin on land is all height.
function creatureDims(sp,mode){
 const ty=sp.type;
 if(sp.id==='pacific-20')return[1,.10]; // oarfish: long, ribbon-thin
 if(sp.id==='deep-1')return[1,.44]; // giant squid (young): 3m fin-to-arm envelope, ~1.2m mantle
 if(sp.id==='pacific-4')return[.82,1.00]; // ocean sunfish: taller than long
 if(sp.id==='pacific-1')return[1,.38]; // manta: size is disc width, wings rise/fall
 if(ty==='penguin')return mode==='land'?[.58,1]:[1,.30];
 if(ty==='garden_eel')return[.18,.50]; // visible upper body; rest is in the sand
 if(ty==='seahorse')return[.48,.88];
 if(ty==='jelly')return[.96,1.45]; // size is bell diameter; tentacles hang below
 if(ty==='pteropod')return[.72,1.25]; // clione: tall translucent body, two wing feet
 if(ty==='octopus')return[1,.60];
 if(ty==='squid')return[1,.44];
 if(ty==='star')return[.95,.42];
 if(ty==='urchin')return[1,.58];
 if(ty==='discus')return[.82,.95];
 if(ty==='puffer')return[.92,.72];
 if(ty==='angler')return[.92,.60];
 if(ty==='ray')return[1,.18];
 if(ty==='eel')return[1,.12];
 if(ty==='whale')return[1,.20];
 if(ty==='orca')return[1,.34];
 if(ty==='dolphin')return[1,.30];
 if(ty==='shark')return[1,.30];
 if(ty==='turtle')return[.96,.38];
 if(ty==='capybara')return[1,.62];
 if(ty==='otter')return[1,.28];
 if(ty==='seal'||ty==='sealion'||ty==='walrus')return[1,mode==='land'?.32:.28];
 if(ty==='bear')return[.96,.56];
 if(ty==='fox')return[1,.58];
 // cormorant: standing height ~0.74 of its 80cm length; floating it
 // sits low and long on the surface; flying the wings widen the span
 if(ty==='bird')return mode==='fly'?[1.12,.52]:mode==='float'?[.98,.56]:[.80,.74];
 if(ty==='salamander')return[1,.24];
 if(ty==='crab'||ty==='lobster'||ty==='shrimp')return[.95,.42];
 if(ty==='isopod')return[.92,.34];
 if(ty==='sponge')return[.62,1.00];
 if(ty==='tunicate')return[.80,1.00];
 if(ty==='cucumber')return[.90,.38];
 return[1,.36]}
// ===== Museum route: entrance -> corridor A -> corner -> corridor B ->
// stairs -> corridor C (2F) -> corner -> antarctic hall -> gift shop.
// The shop is the last space on the route, after the final tank.
// pos = route units; world z = routeZ(pos) metres.
const AREA_POS=[0,1,2.25,3.25,4.85,5.85,7.10], ROUTE_MIN=-4.35, ROUTE_MAX=8.68;
const SHOP_ARCH_Z=36.2, SHOP_ENTER_POS=7.93, SHOP_STOP_POS=8.18;
const SHOP_ISLAND={z0:37.55,z1:38.55,x:.95};
const ZONES=[
 {id:'O',name:'館外・エントランスプラザ',floor:1,floorY:0,from:ROUTE_MIN,to:-.92,areas:[],turn:0,next:'入口・館内へ'},
 {id:'A',name:'入口・1F 日本の川／淡水',floor:1,floorY:0,from:-.92,to:1.62,areas:[0,1],turn:1,next:'サンゴ礁・太平洋へ'},
 {id:'B',name:'1F サンゴ礁／太平洋・ショープール',floor:1,floorY:0,from:1.62,to:3.82,areas:[2,3],turn:0,next:'階段で2Fへ'},
 {id:'S',name:'階段・2Fへ',floor:1,floorY:0,from:3.82,to:4.48,areas:[],stairs:true,next:'深海・北極へ'},
 {id:'C',name:'2F 深海／北極',floor:2,floorY:3.2,from:4.48,to:6.48,areas:[4,5],turn:-1,next:'南極ホールへ'},
 {id:'D',name:'2F 南極ホール・売店',floor:2,floorY:3.2,from:6.48,to:ROUTE_MAX,areas:[6],turn:0,next:'売店・出口'}];
const zoneAt=s=>ZONES.find(z=>s>=z.from&&s<z.to)||ZONES[ZONES.length-1];
const stairFrac=s=>Math.max(0,Math.min(1,(s-3.82)/.66));
// The stair run is physically longer than a tank slot: 9 treads (26cm) +
// a 99cm landing + 9 treads, 20 risers of 16cm = 3.20m floor-to-floor.
// routeZ expands that segment in world metres and shifts 2F accordingly.
const STAIR_RUN=5.67, STAIR_EXTRA=STAIR_RUN-.66*4.2;
const routeZ=s=>s*4.2+(s<=3.82?0:s>=4.48?STAIR_EXTRA:stairFrac(s)*STAIR_EXTRA);
const smooth01=f=>{f=Math.max(0,Math.min(1,f));return f*f*(3-2*f)};
// Foot height on the stairs: flat on each tread/landing, rising only as
// you step over the nosing, so eye height clearly steps up/down.
function stairFootHeight(s){
 const d=stairFrac(s)*STAIR_RUN, tread=.26, rise=.16;
 if(d<9*tread){const i=Math.floor(d/tread),f=(d-i*tread)/tread;
  return i*rise+rise*smooth01((f-.68)/.32)}
 if(d<9*tread+.99)return 10*rise; // landing plateau
 const d2=d-(9*tread+.99);
 if(d2<9*tread){const i=Math.floor(d2/tread),f=(d2-i*tread)/tread;
  return (10+i)*rise+rise*smooth01((f-.68)/.32)}
 return 3.2}
const camHeightM=s=>s<=3.82?0:s>=4.48?3.2:stairFootHeight(s);
const wrapYaw=a=>Math.atan2(Math.sin(a),Math.cos(a));
let lastZoneId=zoneAt(pos).id, turnYaw=0, zoneToastAt=0;
let walkX=AREA_POS[Math.max(0,AREAS.findIndex(a=>a.id===cur))], walking=0;
pos=Math.max(ROUTE_MIN,Math.min(ROUTE_MAX,walkX-.45)); lat=slotSide(Math.max(0,AREAS.findIndex(a=>a.id===cur)))*.30;
yawTarget=slotSide(Math.max(0,AREAS.findIndex(a=>a.id===cur)))*.35; lastZoneId=zoneAt(pos).id;
const areaIndex=id=>AREAS.findIndex(a=>a.id===id);
// ===== Benches you can sit on =====
// One bench opposite each tank (same spots the corridor drawing uses) plus
// a lobby bench. Sitting lowers the eye to seat height and turns you to
// face the tank; standing restores your exact previous spot and heading.
// Bench sits OPPOSITE the tank centre (same route position, other wall),
// so sitting faces the glass front-on with the fish in view. (It used to
// sit 2.75m past the tank, so you faced the wall and the name plate.)
const BENCHES=AREA_POS.map((rp,i)=>({area:i,rp,
 // Antarctic (i=6): its tank is on the LEFT (slotSide(6)=-1), so the
 // seat is a restaurant chair across from it in the orca-view restaurant on the opposite
 // (right, +x) side; others are corridor benches
 x:i===6?4.35:-slotSide(i)*1.85,
 z:i===6?routeZ(rp)-.77:routeZ(rp),side:slotSide(i),
 tx:slotSide(i)*2.1,tz:routeZ(rp)})); // target: centre of that tank's glass
// Room 412 balcony seats: two chairs + the low sofa, all facing WEST
// over the glass rail to the ocean, with the dolphin lagoon below.
// Sitting turns you to that view; standing restores your spot.
// (No person is ever drawn on the balcony -- the seats stay empty.)
const BALCONY_SEATS=[
 {x:-21.05,z:-12.55,tx:-30,tz:-12.55,balcony:true,name:'ベランダの椅子'},
 {x:-21.05,z:-8.45,tx:-30,tz:-8.45,balcony:true,name:'ベランダの椅子'},
 {x:-21.57,z:-10.50,tx:-30,tz:-10.50,balcony:true,name:'ベランダのソファ'}];
// ===== Free-walk geometry: move sideways everywhere, not just up/down =====
// lat is in units of 1.55m (camX = lat*1.55). The old limits (corridor
// lat .84 = 1.30m, stairs lat .46 = 0.71m plus a drift back to the stair
// centre) made the stairs feel like a lift shaft: up/down only. The real
// geometry is much wider -- tank glass sits at |x|=1.82m, the stair
// treads span |x|<=1.78m inside a balustrade at |x|=1.84m, and the
// entrance plaza is 26m wide -- so the player may now use almost all of
// it, with furniture collision (below) instead of a narrow invisible rail.
const WALK_LAT_MAX=1.04; // camX 1.61m: a body's width from glass/balustrade
function latLimitAt(p){
 if(p<-1.70)return 7.60;              // entrance plaza: x up to +/-11.8m
 if(p<-.92)return lerp(7.60,.82,smooth01((p+1.70)/.78)); // funnel to the doors
 if(p<-.30)return lerp(.82,WALK_LAT_MAX,smooth01((p+.92)/.62)); // lobby opens up
 return WALK_LAT_MAX}                 // corridors, stairs, shop alike
// Orca-view restaurant opposite the Antarctic tank. The Antarctic tank occupies
// the LEFT wall (slotSide(6)=-1, glass x=-1.82..-2.65, interior behind
// it), so the restaurant must be an alcove through the RIGHT wall (opening
// z 31.3..34.1, room x 2.65..5.35, z 30.7..34.7); putting it on the
// left placed it inside the Antarctic tank volume. The rightward
// limit opens up only while you are in front of / inside it.
const REST={x0:2.65,x1:5.35,z0:30.70,z1:34.70,open0:31.30,open1:34.10};
// Aquarium hotel on the east side of the entrance plaza: footprint
// x -19..-12, z -17..-7, wide entrance doors in the east wall (z -13.8..-10.2).
// The leftward walk limit opens up in front of / inside it (like the
// restaurant alcove on the right), with wall obstacles either side of
// the doors so you can only enter through the entrance.
const HOTEL={x0:-19,x1:-12,z0:-17,z1:-7,door0:-13.8,door1:-10.2};
// Dolphin lagoon: a big outdoor pool south of the lobby (NOT a tank).
// Deck x -17.8..-12.2 / z -6.45..-3.95, water inside it; the player
// enters through the gate in the east fence (z -5.55..-4.85) and can
// wade/swim in the water with the two dolphins.
const LAGOON={x0:-17.4,x1:-12.6,z0:-6.15,z1:-4.25,deckX0:-17.8,deckX1:-12.2,
 deckZ0:-6.45,deckZ1:-3.95,gate0:-5.55,gate1:-4.85};
function poolImmersion(x,z){ // 0 on deck -> 1 chest-deep in the lagoon
 if(x<LAGOON.x0||x>LAGOON.x1||z<LAGOON.z0||z>LAGOON.z1)return 0;
 const d=Math.min(x-LAGOON.x0,LAGOON.x1-x,z-LAGOON.z0,LAGOON.z1-z);
 return .25+.75*smooth01(d/.85)} // still wading at the pool edge
function latMinAt(p){
 const base=-latLimitAt(p);
 if(p<-4.25||p>-.88)return base;
 if(p<-4.00)return lerp(base,-13.95,smooth01((p+4.25)/.25));
 if(p>-1.02)return lerp(-13.95,base,smooth01((p+1.02)/.14));
 return -13.95} // hotel + lagoon pool + widened room balcony stay reachable
function latMaxAt(p){
 const base=latLimitAt(p);
 if(p<6.60||p>7.57)return base;
 if(p<6.82)return lerp(base,3.15,smooth01((p-6.60)/.22));
 if(p>7.36)return lerp(3.15,base,smooth01((p-7.36)/.21));
 return 3.15}                         // camX +4.88m, at the restaurant counter
const routeDeriv=p=>(p>3.82&&p<4.48)?STAIR_RUN/.66:4.2; // world metres per route unit
function routeZInv(z){const zA=3.82*4.2,zB=4.48*4.2+STAIR_EXTRA;
 if(z<=zA)return z/4.2;if(z>=zB)return (z-STAIR_EXTRA)/4.2;
 return 3.82+(z-zA)/(STAIR_RUN/.66)}
// Heading-relative input in metres: [along-route, sideways]. Facing +x
// (yaw=+90deg, looking at the right-hand tank) push-up must walk toward
// +x; the old sign convention rotated the input the wrong way, so looking
// sideways and pushing up walked you back toward the corridor centre.
function walkInputVector(fwd,strafe,yawA){
 return [fwd*Math.cos(yawA)-strafe*Math.sin(yawA),
         fwd*Math.sin(yawA)+strafe*Math.cos(yawA)]}
// Furniture you walk around, not through: [x0,x1,z0,z1] in hall metres.
// Walls/glass/balustrade are handled by latLimitAt; these are the pieces
// standing in the open floor. Push-out is along the smallest penetration
// axis, so you slide along a bench/shelf/island instead of sticking.
const WALK_OBSTACLES=[
 ...BENCHES.filter(b=>b.area!==6).map(b=>{const sd=b.x<0?-1:1;
  return [Math.min(sd*1.52,sd*2.22),Math.max(sd*1.52,sd*2.22),b.z-.88,b.z+.88]}),
 // orca-view restaurant (right wall, opposite the Antarctic tank): counter, two
 // tables, side walls, and the solid right-wall segments either side
 // of the restaurant opening (slide round the corners)
 [4.85,5.35,31.05,34.35],[3.45,4.05,31.85,32.45],[3.45,4.05,32.75,33.35], // tables leave a walkable gap to each menu board
 [4.58,4.85,31.15,34.25],[2.32,2.62,30.98,31.30], // booth bench + host stand (outside the opening, menu pocket stays reachable)
 [2.65,5.35,30.55,30.85],[2.65,5.35,34.55,34.85],
 [2.60,5.35,29.50,31.30],[2.60,5.35,34.10,36.20],
 [-2.22,-1.52,-4.18,-2.42],                       // lobby bench
 ...AREA_POS.flatMap((rp,i)=>{const sd=slotSide(i),z=routeZ(rp);return [
  [sd*2.25-.30,sd*2.25+.30,z-2.85,z-2.25],        // planters
  [-sd*2.25-.28,-sd*2.25+.28,z-2.73,z-2.17]]}),  // bins
 // gift shop: island, wall shelves, postcard rack, register, back shelf,
 // and the storefront piers either side of the opening
 [-1.03,1.03,SHOP_ISLAND.z0-.07,SHOP_ISLAND.z1+.07],
 [-2.65,-2.13,36.95,39.25],[2.34,2.65,36.95,38.05],
 [1.46,2.65,38.32,39.58],[-2.65,2.65,39.16,39.72],
 [-2.65,-1.66,SHOP_ARCH_Z-.12,SHOP_ARCH_Z+.14],
 [1.66,2.65,SHOP_ARCH_Z-.12,SHOP_ARCH_Z+.14],
 [-19.4,-14.4,-7.15,-6.75],[-13.2,-11.75,-7.15,-6.75], // hotel south wall (1.2m lagoon door)
 [-15.30,-15.10,-4.28,-4.08], // lagoon signpost pole (south deck)
 // lagoon pool fence: east side has the entry gate, other sides shut;
 // entrance facade either side of the doors so the funnel never jumps
 [-12.48,-12.12,-6.55,LAGOON.gate0],[-12.48,-12.12,LAGOON.gate1,-3.85],
 [-17.95,-12.05,-4.08,-3.80],[-17.98,-17.62,-6.55,-3.85],
 [-12.20,-1.45,-4.15,-3.65],[1.45,12.20,-4.15,-3.65],
 // entrance plaza: booths, orca monument, AQUA letters, pergola benches,
 // pines/palms/lamps/flags/signpost (ticket gates stay passable)
 [-7.10,-4.10,-4.75,-3.80],[4.10,7.10,-4.75,-3.80],
 [-4.50,-2.30,-8.95,-8.25],[3.20,8.00,-9.15,-8.45],
 [-6.90,-4.70,-16.35,-15.35],[4.70,6.90,-15.05,-14.05],
 [-4.18,-3.62,-17.48,-16.92],
 ...[[-6,-7],[-9,-10],[-6.5,-14],[-11,-15],[7,-13],[10.5,-9],[6,-16.5],
     [11.5,-16],[-11,-6],[12,-13.5],[-4.2,-6],[4.2,-6],[-4.2,-11],[4.2,-11],
     [-4.2,-16],[4.2,-16],[-3.7,-7.5],[3.7,-7.5],[-3.7,-12.5],[3.7,-12.5],
     [-3.7,-17],[3.7,-17],[-3.45,-14.5],[3.45,-14.5]]
   .map(([x,z])=>[x-.28,x+.28,z-.28,z+.28]),
 [-9.88,-8.12,-17.32,-13.08]]; // ordinary car by the hotel front (parking bay)
// Hotel interior furniture/walls, per floor. The 4F east wall is solid
// (no stepping out of the fourth floor onto the plaza); only room 412
// is open up there, the other doors are shut.
const HOTEL1_OBSTACLES=[
 [-19.4,-18.85,-17.2,-6.8],                               // lobby back wall (solid; 4F has balcony door)
 [-12.25,-11.75,-17.2,HOTEL.door0],[-12.25,-11.75,HOTEL.door1,-6.8],
 [-19.4,-14.6,-17.3,-16.85],[-13.2,-11.75,-17.3,-16.85], // north wall + elevator gap
 [-18.7,-17.25,-14.85,-9.15],                              // front desk
 [-15.9,-15.1,-14.9,-14.1],[-15.9,-15.1,-9.9,-9.1],        // blue pillars
 [-16.6,-14.4,-15.9,-15.0],[-16.1,-14.9,-14.4,-13.8],      // north lounge sofa/table (collision = drawing)
 [-16.6,-14.4,-8.95,-8.05],[-16.1,-14.9,-9.85,-9.25],     // south lounge sofa/table
 [-18.9,-18.2,-16.9,-16.2],[-12.9,-12.2,-16.9,-16.2],     // planters
 [-14.47,-13.63,-15.02,-14.18],[-14.47,-13.63,-9.82,-8.98], // armchairs (west, clear east aisle)
 [-12.91,-12.19,-14.91,-14.19],[-12.62,-12.28,-9.05,-8.72], // bell cart against east wall / concierge
 [-18.35,-17.85,-7.62,-7.18]];                              // towel basket
const HOTEL4_OBSTACLES=[
 [-12.25,-11.75,-17.2,-6.8],                               // solid east wall
 [-19.4,-14.6,-17.3,-16.85],[-13.2,-11.75,-17.3,-16.85], // north wall + elevator gap
 [-14.05,-13.65,-17.2,-11.2],[-14.05,-13.65,-9.8,-6.8],   // corridor west wall (412 door gap)
 [-20.4,-13.65,-13.7,-13.35],[-20.4,-13.65,-7.7,-7.35],   // room 412 north/south walls
 [-20.0,-18.6,-13.45,-11.2],[-17.7,-16.3,-13.45,-11.2], // large-twin beds (0.9m between)
 [-20.08,-19.08,-10.85,-8.75],[-18.4,-17.5,-10.15,-9.25], // manpuku-orca sofa / table (south lane to balcony kept wide)
 [-17.6,-16.35,-8.15,-7.55],                               // dresser + TV (wider gap to bathroom wall)
 [-15.62,-15.38,-10.2,-9.72],[-15.62,-15.38,-8.68,-7.35], // bathroom west wall (door gap, widened)
 [-15.62,-13.65,-10.22,-9.98],                             // bathroom north wall
 [-14.38,-13.82,-9.95,-8.95],[-14.35,-13.82,-8.85,-8.35], // double vanity / toilet
 [-15.45,-13.88,-8.25,-7.52],                              // bathtub across the south end
 [-14.05,-11.75,-7.3,-6.7],                                // 4F corridor south end closed (no plaza exit)
 [-20.35,-20.15,-13.5,-9.10],[-20.35,-20.15,-7.75,-7.5],  // room west wall (1.35m balcony door)
 [-22.05,-21.80,-13.9,-6.9],                               // balcony glass rail
 [-21.9,-20.1,-13.9,-13.35],[-21.9,-20.1,-7.65,-6.9],     // balcony ends (closed)
 [-21.82,-21.42,-11.35,-9.65],[-21.40,-20.94,-12.87,-12.23], // balcony low sofa / chair (east walkway kept clear)
 [-21.40,-20.94,-8.77,-8.13],[-21.58,-21.24,-10.85,-10.15], // chair / table
 [-19.12,-18.88,-11.12,-10.88]]; // floor lamp north of the sofa, out of the balcony lane
const HOTEL4_TAIL=[
 [-15.6,-14.5,-13.45,-12.9],[-18.32,-17.98,-13.45,-12.9],  // desk / nightstand between the beds
 [-14.55,-13.85,-13.45,-12.55],[-14.55,-13.9,-12.35,-11.75], // closet / luggage rack
 [-12.55,-12.05,-9.15,-8.35]]; // housekeeping cart (safe sits under the luggage rack, out of the doorway)
HOTEL4_OBSTACLES.push(...HOTEL4_TAIL);
const _obsHotel1=WALK_OBSTACLES.concat(HOTEL1_OBSTACLES),
 _obsHotel4=WALK_OBSTACLES.concat(HOTEL4_OBSTACLES);
function resolveWalkCollisions(x,z,r){
 r=r==null?.19:r; // body radius: doors/furniture gaps stay walkable
 let hitX=0,hitZ=0;
 const list=x<-11.4?(hotelFloor===4?_obsHotel4:_obsHotel1):WALK_OBSTACLES;
 // four passes: corners where two pieces meet (door frame + furniture)
 // used to leave the player wedged inside the second obstacle
 for(let pass=0;pass<4;pass++)for(const o of list){
  const x0=o[0]-r,x1=o[1]+r,z0=o[2]-r,z1=o[3]+r;
  if(x<=x0||x>=x1||z<=z0||z>=z1)continue;
  const dl=x-x0,dr=x1-x,db=z-z0,df=z1-z,m=Math.min(dl,dr,db,df);
  if(m===dl){x=x0;hitX=-1}else if(m===dr){x=x1;hitX=1}
  else if(m===db){z=z0;hitZ=-1}else{z=z1;hitZ=1}}
 return [x,z,hitX,hitZ]}
function applyWalkCollision(){
 lat=clamp(lat,latMinAt(pos),latMaxAt(pos));
 const r=resolveWalkCollisions(lat*1.55,routeZ(pos));
 lat=r[0]/1.55;pos=clamp(routeZInv(r[1]),ROUTE_MIN,ROUTE_MAX);
 if(r[2]&&Math.sign(velLat)===r[2])velLat=0; // slide along, don't stick
 if(r[3]&&Math.sign(velZ)===r[3])velZ=0;
 lat=clamp(lat,latMinAt(pos),latMaxAt(pos))}
// ===== Auto-walk pathfinding (area / hotel / shop buttons) =====
// BFS over world x/z on both hotel floors, using the same lat limits
// and obstacle rectangles as manual walking, with the elevator as a
// portal. This is what lets a button press in room 412, on the
// balcony, in the bathroom, in the lagoon or in the restaurant walk
// out through doors/corridor/elevator/lobby/entrance/plaza/entrance
// hall to the chosen area -- and back to the hotel lobby -- without
// wedging on walls or furniture. Manual stick/keys/wheel cancel it.
const AUTO_GRID={x0:-22,z0:-18.24,step:.16,nx:213,nz:361};
const _autoGridCache=new Map();
function autoBlockedSpecial(x,z,floor,allowSouthDoor){
 if(z<-16.72&&x<-11.4)return true; // elevator shaft / north exterior
 if(floor===4){if(x>=-11.35||x<-22.15||z<-17.05||z>=-6.65)return true}
 else{
  if(x<-18.55&&z<=-6.65)return true; // west of lobby back wall / under balcony
  if(x<-18.0&&z>-7.2)return true;    // west of lagoon deck fence
 }
 if(!allowSouthDoor&&x>-14.45&&x<-13.15&&z>-7.20&&z<-6.70)return true;
 return false}
function autoPassablePoint(x,z,floor,allowSouthDoor){
 const p=routeZInv(z);
 if(p<ROUTE_MIN+.01||p>ROUTE_MAX-.01)return false;
 if(x<latMinAt(p)*1.55+.02||x>latMaxAt(p)*1.55-.02)return false;
 if(autoBlockedSpecial(x,z,floor,allowSouthDoor))return false;
 const list=x<-11.4?(floor===4?_obsHotel4:_obsHotel1):WALK_OBSTACLES;
 const r=.20;
 for(const o of list)
  if(x>o[0]-r&&x<o[1]+r&&z>o[2]-r&&z<o[3]+r)return false;
 return true}
function autoGrid(floor,allowSouthDoor){
 const key=floor+'|'+(allowSouthDoor?1:0);
 let g=_autoGridCache.get(key);if(g)return g;
 const {x0,z0,step,nx,nz}=AUTO_GRID;
 g=new Uint8Array(nx*nz);
 for(let j=0;j<nz;j++){const z=z0+j*step,p=routeZInv(z);
  if(p<ROUTE_MIN+.01||p>ROUTE_MAX-.01)continue;
  const mn=latMinAt(p)*1.55+.02,mx=latMaxAt(p)*1.55-.02;
  for(let i=0;i<nx;i++){const x=x0+i*step;
   if(x>=mn&&x<=mx&&!autoBlockedSpecial(x,z,floor,allowSouthDoor))
    g[j*nx+i]=1}}
 const list=floor===4?_obsHotel4:_obsHotel1,r=.205;
 for(const o of list){
  const i0=Math.max(0,Math.ceil((o[0]-r-x0)/step)),
        i1=Math.min(nx-1,Math.floor((o[1]+r-x0)/step)),
        j0=Math.max(0,Math.ceil((o[2]-r-z0)/step)),
        j1=Math.min(nz-1,Math.floor((o[3]+r-z0)/step));
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++)g[j*nx+i]=0}
 _autoGridCache.set(key,g);return g}
function autoSnap(x,z,floor,allowSouthDoor){
 const {x0,z0,step,nx,nz}=AUTO_GRID,g=autoGrid(floor,allowSouthDoor);
 let best=null,bd=1e9;
 const ci=Math.round((x-x0)/step),cj=Math.round((z-z0)/step);
 for(let rad=0;rad<=10;rad++){
  for(let j=cj-rad;j<=cj+rad;j++)for(let i=ci-rad;i<=ci+rad;i++){
   if(Math.max(Math.abs(i-ci),Math.abs(j-cj))!==rad)continue;
   if(i<0||j<0||i>=nx||j>=nz||!g[j*nx+i])continue;
   const gx=x0+i*step,gz=z0+j*step,d=Math.hypot(gx-x,gz-z);
   if(d<bd){bd=d;best={i,j,x:gx,z:gz,f:floor}}}
  if(best&&rad*step>bd+.2)break}
 return bd<=1.7?best:null}
function autoLOS(a,b,allowSouthDoor){
 if(a.f!==b.f||a.portal||b.portal)return false;
 const d=Math.hypot(b.x-a.x,b.z-a.z),n=Math.max(1,Math.ceil(d/.07));
 for(let k=1;k<n;k++){const f=k/n;
  if(!autoPassablePoint(a.x+(b.x-a.x)*f,a.z+(b.z-a.z)*f,a.f,allowSouthDoor))
   return false}
 return true}
function findAutoPath(sx,sz,sFloor,dx,dz,dFloor,allowSouthDoor){
 const start=autoSnap(sx,sz,sFloor,allowSouthDoor),
       dest=autoSnap(dx,dz,dFloor,allowSouthDoor);
 if(!start||!dest)return null;
 const {x0,z0,step,nx,nz}=AUTO_GRID;
 const grids={1:autoGrid(1,allowSouthDoor),4:autoGrid(4,allowSouthDoor)};
 const idx=(i,j,f)=>(f===4?nx*nz:0)+j*nx+i;
 const prev=new Int32Array(nx*nz*2).fill(-2);
 const queue=new Int32Array(nx*nz*2);let qh=0,qt=0;
 const sIdx=idx(start.i,start.j,sFloor),dIdx=idx(dest.i,dest.j,dFloor);
 prev[sIdx]=-1;queue[qt++]=sIdx;
 const isTrigger=(x,z)=>z<-16.55&&x>-14.75&&x<-13.05;
 let found=sIdx===dIdx;
 while(qh<qt&&!found){
  const curI=queue[qh++],f=curI>=nx*nz?4:1,cell=curI%(nx*nz);
  const i=cell%nx,j=(cell/nx)|0,x=x0+i*step,z=z0+j*step;
  const push=(ni,nj,nf)=>{
   if(ni<0||nj<0||ni>=nx||nj>=nz)return;
   if(!grids[nf][nj*nx+ni])return;
   const id=idx(ni,nj,nf);
   if(prev[id]!==-2)return;
   prev[id]=curI;queue[qt++]=id;
   if(id===dIdx)found=true};
  if(isTrigger(x,z)&&x<-11.4){
   // elevator: only edge is to the exit spot on the other floor
   const ex=autoSnap(-13,-15.55,f===4?1:4,allowSouthDoor);
   if(ex)push(ex.i,ex.j,f===4?1:4);
   continue}
  for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){
   if(!di&&!dj)continue;
   if(di&&dj&&(!grids[f][j*nx+i+di]||!grids[f][(j+dj)*nx+i]))continue;
   push(i+di,j+dj,f)}}
 if(prev[dIdx]===-2)return null;
 const raw=[];let curI=dIdx;
 while(curI!==-1){
  const f=curI>=nx*nz?4:1,cell=curI%(nx*nz);
  raw.push({x:x0+(cell%nx)*step,z:z0+((cell/nx)|0)*step,f});
  curI=prev[curI]}
 raw.reverse();
 // replace the elevator crossing with entry/exit waypoints that match
 // the real lift trigger and landing spot
 const pts=[];
 for(let k=0;k<raw.length;k++){
  const a=raw[k],b=raw[k+1];
  if(b&&a.f!==b.f){
   pts.push({x:-13.9,z:-16.85,f:a.f,portal:true});
   pts.push({x:-13,z:-15.55,f:b.f});
   k++;continue}
  pts.push(a)}
 // line-of-sight smoothing within each floor segment
 const smooth=[];let anchorPt={x:sx,z:sz,f:sFloor};
 if(autoPassablePoint(sx,sz,sFloor,allowSouthDoor))smooth.push(anchorPt);
 else anchorPt=pts[0];
 let k=smooth.length?0:1;
 while(k<pts.length){
  let far=k;
  while(far+1<pts.length&&autoLOS(anchorPt,pts[far+1],allowSouthDoor))far++;
  smooth.push(pts[far]);anchorPt=pts[far];k=far+1}
 const exactDest={x:dx,z:dz,f:dFloor};
 if(autoPassablePoint(dx,dz,dFloor,allowSouthDoor)&&
    autoLOS(anchorPt,exactDest,allowSouthDoor))
  smooth.push(exactDest);
 return smooth}
function cancelAutoPath(){autoPath=null;autoZ=null;autoHotel=null}
function prepareWalkMode(){
 closeModal();
 if(trip)exitTripToPlaza(false);
 if(sitting)standUp();
 if(sleeping)wakeUp();
 showAnim=null;syncShowBtns();
 if(fureai){fureai=null;const fb=$('#fureaiBar');if(fb)fb.hidden=true}
 if(mode==='view'){
  const i=Math.max(0,areaIndex(cur));
  pos=clamp(AREA_POS[i]-.55,ROUTE_MIN,ROUTE_MAX);lat=slotSide(i)*.34;
  lastZoneId=zoneAt(pos).id}
 mode='walk';
 const bb=$('#backBtn');if(bb)bb.hidden=true;
 const sb=$('#sitBtn');if(sb)sb.hidden=true;
 syncShopBar()}
function startAutoPath(dx,dz,label,opts){
 opts=opts||{};
 prepareWalkMode();
 const sx=lat*1.55,sz=routeZ(pos);
 const sFloor=(hotelFloor===4&&sx<-11.4)?4:1;
 if(sFloor===1&&hotelFloor===4&&sx>=-11.4)hotelFloor=1;
 const allowSouth=!!opts.allowSouthDoor;
 if(sFloor===1&&Math.hypot(dx-sx,dz-sz)<.35){
  if(opts.finalYaw!=null)yawTarget=opts.finalYaw;
  pitchTarget=0;
  if(opts.areaId)setArea(opts.areaId);
  toast(opts.arriveToast||(label+'に着いた'));syncShopBar();return true}
 const pts=findAutoPath(sx,sz,sFloor,dx,dz,1,allowSouth);
 if(!pts||!pts.length){
  blockedToast(label+'までの歩ける経路が見つからなかったよ。少し場所を変えてから、もう一度押してね');
  return false}
 autoPath={pts,i:0,dx,dz,label,finalYaw:opts.finalYaw,areaId:opts.areaId,
  arriveToast:opts.arriveToast,allowSouthDoor:allowSouth,
  stuckT:0,lastX:sx,lastZ:sz,replans:0};
 autoZ=null;autoHotel=null;velZ=0;velLat=0;pitchTarget=0;
 resetInputs();syncShopBar();sfx(660);
 toast(opts.toast||(label+'へ歩いていくよ。スティックで止まれる'),3400);
 return true}
function arriveAutoPath(){
 const ap=autoPath;autoPath=null;velZ=0;velLat=0;
 if(ap.finalYaw!=null)yawTarget=ap.finalYaw;
 pitchTarget=0;
 if(ap.areaId)setArea(ap.areaId);
 toast(ap.arriveToast||(ap.label+'に着いた'));
 syncShopBar();syncContextBtn();renderHead()}
function goArea(id){
 const i=areaIndex(id);if(i<0)return blockedToast('そのエリアが見つからなかったよ');
 return startAutoPath(slotSide(i)*.55,routeZ(AREA_POS[i]-.15),AREAS[i].name,
  {finalYaw:slotSide(i)*.55,areaId:id,
   toast:AREAS[i].name+'へ歩いていくよ。スティックで止まれる'})}
const nearCar=()=>{
 if(mode!=='walk')return false;
 const cx=lat*1.55,cz=routeZ(pos);
 return zoneAt(pos).id==='O'&&Math.hypot(cx-(CAR.x+1.15),cz-CAR.z)<2.45};
const inLagoonArea=()=>{
 const cx=lat*1.55,cz=routeZ(pos);
 return cx<-11.7&&cz>-6.9&&cz<-3.7};
// ===== Open-world trip: drive / walk the shore / sail, all first-person =====
// World metres: x = east, z = south. Heading 0 = south, +PI/2 = east,
// PI = north. The town is a full road grid (every road drivable), the
// aquarium/hotel sit at the north end, the coast and harbour at the
// south end, and the sea beyond is freely navigable. Returning is the
// same journey in reverse under your own control -- no auto-drive,
// no warp. Look around freely with drag (360 degrees); the view eases
// back to the direction of travel a few seconds after you let go.
const TRIP_ROADS_X=[-60,-30,0,30,60];
const TRIP_ROADS_Z=[-70,-40,-10,20,50,68];
const TRIP_AQ_PARK={x0:-15,x1:15,z0:-79,z1:-61};   // aquarium/hotel parking
const TRIP_COAST_PARK={x0:-17,x1:17,z0:55,z1:77}; // coast parking by the pier
const TRIP_DOCK={x:12,z:92};                        // boat mooring
const TRIP_PIER={x0:3,x1:9,z0:74,z1:99};
const TRIP_ISLANDS=[[-72,152,19],[66,178,23],[-6,222,17],[118,120,14],[-122,112,15]];
const tripInRect=(x,z,r)=>x>=r.x0&&x<=r.x1&&z>=r.z0&&z<=r.z1;
// Town buildings are precomputed once so the renderer, on-foot collision
// and the enterable shops all agree on the same footprints.
const _tripHash0=n=>{const s=Math.sin(n*127.1)*43758.5453;return s-Math.floor(s)};
const TRIP_BUILDINGS=[];
[[-54,-36],[-24,-6],[6,24],[36,54]].forEach(([bx0,bx1],bi)=>
 [[-64,-46],[-34,-16],[-4,14],[26,44]].forEach(([bz0,bz1],bj)=>{
  for(let i=0;i<2;i++)for(let j=0;j<2;j++){
   const seed=bi*31+bj*17+i*7+j*3;
   const w=6.5+_tripHash0(seed)*2.4,d=6.5+_tripHash0(seed+1)*2.4;
   TRIP_BUILDINGS.push({x0:bx0+1.2+i*8.6,z0:bz0+1.2+j*8.6,w,d,
    h:7+_tripHash0(seed+2)*13,seed})}}));
// Enterable town shops: a door on the road-facing side of a real building.
// Fictional names only. Each sells one signature thing (happy up).
const TRIP_SHOPS=[
 {name:'パン屋',accent:'#c97a3a',item:'焼きたてパン',price:420,happy:2,bi:22,side:'E',
  note:'焼きたての匂いがした'},
 {name:'カフェ うみかぜ',accent:'#1b6e9e',item:'海の見える席でコーヒー',price:680,happy:3,bi:41,side:'W',
  note:'窓から海が見えた'},
 {name:'本屋',accent:'#5a6e8c',item:'海の生き物図鑑',price:1200,happy:3,bi:27,side:'E',
  note:'知らない魚がたくさん載っていた'},
 {name:'雑貨店',accent:'#8a6fc9',item:'貝殻のキーホルダー',price:560,happy:2,bi:36,side:'W',
  note:'波の音がしそうな貝殻だった'},
 {name:'港食堂',accent:'#c94a4a',item:'港の海鮮丼',price:980,happy:3,bi:44,side:'W',
  note:'港で揚がった魚がのっていた'},
 {name:'花屋',accent:'#d97a9e',item:'小さな花束',price:740,happy:2,bi:10,side:'E',
  note:'潮風に花の香りが混じった'}];
TRIP_SHOPS.forEach(sh=>{const b=TRIP_BUILDINGS[sh.bi%TRIP_BUILDINGS.length];
 sh.b=b;sh.doorX=sh.side==='E'?b.x0+b.w+.9:b.x0-.9;sh.doorZ=b.z0+b.d/2;
 sh.faceX=sh.side==='E'?b.x0+b.w:b.x0});
const tripShopNear=()=>{if(!trip||trip.phase!=='shore')return null;
 let best=null,bd=3.4;
 for(const sh of TRIP_SHOPS){const d=tripDistTo(sh.doorX,sh.doorZ);
  if(d<bd){bd=d;best=sh}}return best};
// Weather drifts on its own (sunny / cloudy / rain) and eases in, so the
// town, coast and sea change mood without snapping. Day/night still
// follows Japan time exactly as before.
let weather={kind:'sunny',f:0,timer:90+Math.random()*110,rainbow:0,wind:.25};
const WEATHER_LABEL={sunny:'晴れ',cloudy:'曇り',rain:'雨'};
function updateWeather(dt){
 const target=weather.kind==='rain'?1:weather.kind==='cloudy'?.55:0;
 weather.f+=(target-weather.f)*Math.min(1,dt*.18);
 const windTarget=weather.kind==='rain'?.85:weather.kind==='cloudy'?.5:.25;
 weather.wind=(weather.wind||.25)+(windTarget-(weather.wind||.25))*Math.min(1,dt*.12);
 weather.rainbow=Math.max(0,weather.rainbow-dt);
 weather.timer-=dt;
 if(weather.timer>0)return;
 weather.timer=130+Math.random()*150;
 const prev=weather.kind,r=Math.random();
 weather.kind=prev==='rain'?(r<.6?'cloudy':'sunny')
  :prev==='cloudy'?(r<.38?'rain':r<.72?'sunny':'cloudy')
  :(r<.30?'cloudy':r<.40?'rain':'sunny');
 if(prev==='rain'&&weather.kind==='sunny'&&!S.night)weather.rainbow=75;
 if(weather.kind!==prev&&mode==='trip')
  toast(weather.kind==='rain'?'雨が降ってきた'
   :weather.kind==='cloudy'?'雲が広がってきた'
   :weather.rainbow>0?'雨が上がって、虹が出た':'晴れてきた',3200)}
function tripDrivable(x,z){
 if(tripInRect(x,z,TRIP_AQ_PARK)||tripInRect(x,z,TRIP_COAST_PARK))return true;
 // full road + kerb width, so a turn at an intersection actually fits
 if(z>=-80&&z<=78&&TRIP_ROADS_X.some(rx=>Math.abs(x-rx)<=5.6))return true;
 if(x>=-65.6&&x<=65.6&&TRIP_ROADS_Z.some(rz=>Math.abs(z-rz)<=5.6))return true;
 return false}
function tripSailable(x,z){
 if(x<-175||x>175||z<72||z>255)return false;
 if(z<84&&!(x>-6&&x<32))return false; // harbour channel by the pier
 return !TRIP_ISLANDS.some(([ix,iz,ir])=>Math.hypot(x-ix,z-iz)<ir+1.6)}
// On foot you can go anywhere outdoors except through a building or
// into deep water: town streets, sidewalks, the beach, wading shallows.
function tripWalkable(x,z){
 if(x<-68||x>68||z<-80||z>88)return false;
 if(z>82&&!tripInRect(x,z,TRIP_PIER)&&Math.abs(x)>46)return false;
 for(const b of TRIP_BUILDINGS)
  if(x>b.x0+.3&&x<b.x0+b.w-.3&&z>b.z0+.3&&z<b.z0+b.d-.3)return false;
 return true}
const tripDistTo=(x,z)=>trip?Math.hypot(trip.x-x,trip.z-z):1e9;
// Where the boat can put you ashore: beside the pier, at the harbour
// mooring, or in the shallows off the beach. Null = too far from land.
function boatLandingSpot(){
 if(!trip||trip.phase!=='boat')return null;
 const pdx=Math.max(TRIP_PIER.x0-trip.x,0,trip.x-TRIP_PIER.x1);
 const pdz=Math.max(TRIP_PIER.z0-trip.z,0,trip.z-TRIP_PIER.z1);
 if(Math.hypot(pdx,pdz)<=7.5)
  return{name:'桟橋',label:'桟橋へ降りる',
   x:clamp(trip.x,TRIP_PIER.x0+.8,TRIP_PIER.x1-.8),
   z:clamp(trip.z,TRIP_PIER.z0+2,TRIP_PIER.z1-2)};
 if(tripDistTo(TRIP_DOCK.x,TRIP_DOCK.z)<16)
  return{name:'港',label:'港へ降りる',x:TRIP_PIER.x1-1.2,z:TRIP_DOCK.z};
 if(trip.z<=91&&Math.abs(trip.x)<=66)
  return{name:'砂浜',label:'砂浜へ降りる',
   x:clamp(trip.x,-60,60),z:81.5};
 return null}
function tripContextLabel(){
 if(!trip)return'';
 if(trip.phase==='car')return'車を降りる';
 if(trip.phase==='shop')return'店を出る';
 if(trip.phase==='dive')return'浮上する';
 if(trip.phase==='shore'){
  if(tripShopNear())return'店に入る';
  if(tripDistTo(TRIP_DOCK.x-5,TRIP_DOCK.z)<4.6||
   (trip.boatPos&&tripDistTo(trip.boatPos.x,trip.boatPos.z)<9))return'船に乗る';
  if(trip.carPos&&tripDistTo(trip.carPos.x,trip.carPos.z)<4.6)return'車に乗る';
  if(tripInRect(trip.x,trip.z,TRIP_AQ_PARK))return'水族館へ戻る';
  return'乗る'}
 const spot=boatLandingSpot();
 if(spot)return spot.label;
 return Math.abs(trip.speed)>.5?'陸へ降りる':'素潜り'}
function tripSecondaryLabel(){
 if(!trip)return'';
 if(trip.fishing){const fs=trip.fishing.state;
  return fs==='power'?'投げる！':fs==='bite'?'アワセ！'
   :fs==='fight'?'巻く（連打！）':'竿を上げる'}
 if(trip.phase==='shop'&&trip.shop)
  return trip.shop.item+' '+trip.shop.price.toLocaleString()+'で買う';
 if(trip.phase==='boat')return Math.abs(trip.speed)>.5?'釣りをする':'釣りをする';
 if(trip.phase==='shore'){
  if(trip.z>82.5&&!tripInRect(trip.x,trip.z,TRIP_PIER))return'素潜り';
  if(trip.z>74||tripInRect(trip.x,trip.z,TRIP_PIER))return'釣りをする';
  if(tripInRect(trip.x,trip.z,TRIP_AQ_PARK)&&trip.carPos&&
   tripDistTo(trip.carPos.x,trip.carPos.z)>=4.6)return'車に乗る';
  return''}
 return''}
function syncTripBtns(){
 const bb=$('#backBtn'),cb=$('#contextBtn'),sb=$('#sitBtn'),hb=$('#hypeBtn');
 if(!trip)return;
 if(bb)bb.hidden=true; // no warp-back button: you drive/sail back yourself
 if(hb)hb.hidden=true;
 syncDriveControls();
 const label=tripContextLabel(),sub=tripSecondaryLabel();
 if(cb){cb.hidden=false;if(cb.textContent!==label)cb.textContent=label}
 if(sb){sb.hidden=!sub;sb.style.left='';sb.style.right='';
  if(sub&&sb.textContent!==sub)sb.textContent=sub}
 _contextState='trip-'+trip.phase+'-'+label+'-'+sub}
function exitTripToPlaza(showToast){
 trip=null;mode='walk';hotelFloor=1;hotelInside=false;inLagoon=false;
 pos=routeZInv(CAR.z);lat=(CAR.x+1.35)/1.55;
 yawTarget=-Math.PI/2;pitchTarget=0;velZ=0;velLat=0;speedNorm=0;
 lastZoneId='O';syncDriveControls();
 const bb=$('#backBtn');if(bb){bb.hidden=true;bb.textContent='← 戻る'}
 _contextState='';
 resetInputs();syncShopBar();syncContextBtn();
 if(showToast)toast('水族館の前に戻った')}
function startTrip(){
 if(mode!=='walk'||!nearCar())
  return blockedToast('車はホテル前の駐車スペースにあるよ。車の横まで歩いてから押してね');
 closeModal();cancelAutoPath();
 if(sitting)standUp();if(sleeping)wakeUp();
 showAnim=null;syncShowBtns();
 mode='trip';
 pos=routeZInv(CAR.z);lat=(CAR.x+1.35)/1.55;hotelFloor=1;hotelInside=false;
 velZ=0;velLat=0;speedNorm=0;pitchTarget=0;
 // start in the aquarium parking, facing south into the town grid
 trip={phase:'car',x:1.9,z:-66,heading:0,speed:0,steer:0,lookHold:0,
  carPos:null,fish:[],fishTimer:5,dolphinTimer:14,whaleTimer:20+Math.random()*16,whale:null,blockToastAt:0,
  npc:makeTripNpc(),people:makeTripPeople(),event:makeTripEvent(),
  fishing:null,shop:null,diveFrom:null,air:45,depth:2};
 yawTarget=0;yaw=0;
 resetInputs();syncShopBar();syncTripBtns();preloadTripAssets();
 carDoorSound(false);setTimeout(()=>engineStartSound(false),260);
 toast('自分で運転して海岸へ。ハンドルを回して曲がり、アクセルとブレーキで進む。止まればどこでも降りて街を歩ける',5200)}
function startTripWalk(){
 if(mode!=='walk'||!nearCar())
  return blockedToast('街へは、ホテル前の駐車スペースから歩いて出られるよ。車の横まで来てね');
 closeModal();cancelAutoPath();
 if(sitting)standUp();if(sleeping)wakeUp();
 showAnim=null;syncShowBtns();mode='trip';
 pos=routeZInv(CAR.z);lat=(CAR.x+1.35)/1.55;hotelFloor=1;hotelInside=false;
 velZ=0;velLat=0;speedNorm=0;pitchTarget=0;
 trip={phase:'shore',x:4.6,z:-66,heading:0,speed:0,steer:0,lookHold:0,
  carPos:{x:1.9,z:-66,heading:0},fish:[],fishTimer:5,dolphinTimer:14,whaleTimer:20+Math.random()*16,whale:null,
  blockToastAt:0,npc:makeTripNpc(),people:makeTripPeople(),
  event:makeTripEvent(),fishing:null,shop:null,diveFrom:null,air:45,depth:2};
 yawTarget=0;yaw=0;
 resetInputs();syncShopBar();syncTripBtns();preloadTripAssets();sfx(587,.2);
 toast('街へ出た。店に入ったり、砂浜まで歩いたりできる。車は駐車場にあるよ',4800)}
function makeTripPeople(){
 const phrases=['今日は海がきれいだね','水族館、行ってきたよ','風が気持ちいい',
  '港の食堂、おいしかった','イルカが見えるかも','夕方の海もいいよ',
  'パン屋の匂いがする','船に乗るの？','砂浜を歩くの、好きなんだ'];
 const spots=[];
 for(let i=0;i<12;i++){ // townsfolk on sidewalks
  const rx=TRIP_ROADS_X[i%TRIP_ROADS_X.length];
  spots.push({x:rx+(i%2?5.9:-5.9),z:-58+i*10.5,heading:i%2?Math.PI:0,
   spr:i%8,phrase:phrases[i%phrases.length],ph:Math.random()*7,beach:false})}
 for(let i=0;i<5;i++) // beachgoers on the sand
  spots.push({x:-30+i*15,z:79.5+(i%2)*1.6,heading:0,spr:(i+3)%8,
   phrase:phrases[(i+4)%phrases.length],ph:Math.random()*7,beach:true});
 return spots}
function makeTripEvent(){
 const kinds=[
  {kind:'market',name:'海辺の朝市',x:-10,z:62},
  {kind:'music',name:'港の路上ライブ',x:16,z:58},
  {kind:'stalls',name:'海岸の屋台',x:-24,z:74},
  {kind:'market',name:'街の夕市',x:10,z:14}];
 // Morning market in the morning, evening market toward dusk, stalls
 // and music only when it is not raining; otherwise the market moves
 // under cover in town. Japan-time day/night (S.night) drives this.
 const hour=new Date().getHours();
 let pool=kinds;
 if(weather.kind==='rain')pool=[kinds[3],kinds[0]];
 else if(S.night)pool=[kinds[1],kinds[2]];
 else if(hour<11)pool=[kinds[0],kinds[2]];
 else if(hour>=16)pool=[kinds[3],kinds[1]];
 const e=pool[Math.floor(Math.random()*pool.length)];
 return {...e,t:180+Math.random()*140,seen:false}}
function makeTripNpc(){
 // a few ordinary cars driving the grid on their own
 const cols=['#c9c9c9','#7fa8c9','#a8b8a0','#c98a7f','#e2e2e2','#8a9ab0'];
 return cols.map((col,i)=>({col,
  x:TRIP_ROADS_X[i%TRIP_ROADS_X.length]+(i%2?1.9:-1.9),
  z:-55+i*19,heading:i%2?Math.PI:0,speed:4.2+(i%3)*.7,dmg:0,hitCd:0,shakeT:0}))}
function tripBack(){
 // Escape / back never warps: it only gets you out of the vehicle when
 // you have actually parked / moored, otherwise it explains why not.
 if(!trip)return;
 try{audio()}catch(e){}
 tripContext()}
function tripContext(){
 if(!trip)return;
 try{audio()}catch(e){}
 if(trip.phase==='car'){
  if(Math.abs(trip.speed)>.6)
   return blockedToast('走っている間は降りられないよ。ブレーキを踏んで止まってから押してね');
  if(tripInRect(trip.x,trip.z,TRIP_AQ_PARK)){exitTripToPlaza(true);return}
  // stop anywhere and get out: the town is walkable from any street
  trip.carPos={x:trip.x,z:trip.z,heading:trip.heading};
  trip.phase='shore';
  trip.x+=Math.cos(trip.heading)*2.6;trip.z-=Math.sin(trip.heading)*2.6;
  if(!tripWalkable(trip.x,trip.z)){trip.x=trip.carPos.x+2.6;trip.z=trip.carPos.z}
  trip.speed=0;yawTarget=trip.heading;syncTripBtns();carDoorSound(true);
  toast(tripInRect(trip.x,trip.z,TRIP_COAST_PARK)
   ?'海岸の駐車場に着いた。砂浜や桟橋の船まで歩いて行けるよ'
   :'車を降りた。街を歩いたり、店に入ったりできるよ',4200);return}
 if(trip.phase==='shop'){
  trip.phase='shore';trip.shop=null;
  trip.x=trip.shopReturn.x;trip.z=trip.shopReturn.z;
  yawTarget=trip.shopReturn.heading;syncTripBtns();shopBell();
  toast('店を出た');return}
 if(trip.phase==='dive'){surfaceDive(false);return}
 if(trip.phase==='shore'){
  const sh=tripShopNear();
  if(sh){trip.phase='shop';trip.shop=sh;
   trip.shopReturn={x:trip.x,z:trip.z,heading:yawTarget};
   trip.inX=0;trip.inZ=2.2;trip.speed=0;
   yawTarget=Math.PI;syncTripBtns();shopBell();
   toast(sh.name+'に入った',3000);return}
  if(tripDistTo(TRIP_DOCK.x-5,TRIP_DOCK.z)<4.6||
   (trip.boatPos&&tripDistTo(trip.boatPos.x,trip.boatPos.z)<9)){
   const bp=trip.boatPos||TRIP_DOCK;
   trip.phase='boat';trip.x=bp.x;trip.z=bp.z;
   trip.heading=bp.heading||0;trip.speed=0;yawTarget=trip.heading;
   S.tripCount=(S.tripCount||0)+1;S.happy=Math.min(100,S.happy+2);save();
   syncTripBtns();boatCreak();setTimeout(()=>engineStartSound(true),240);
   toast('船に乗った。スティック上前進・下後退・左右で舵。止まれば釣りや素潜りもできる',5200);return}
  if(trip.carPos&&tripDistTo(trip.carPos.x,trip.carPos.z)<4.6){
   trip.phase='car';trip.x=trip.carPos.x;trip.z=trip.carPos.z;
   trip.heading=trip.carPos.heading;trip.speed=0;
   yawTarget=trip.heading;syncTripBtns();
   carDoorSound(false);setTimeout(()=>engineStartSound(false),260);
   toast('車に乗った。自分で運転して水族館へ戻れるよ',4000);return}
  if(tripInRect(trip.x,trip.z,TRIP_AQ_PARK)){exitTripToPlaza(true);return}
  const db=tripDistTo(TRIP_DOCK.x-5,TRIP_DOCK.z);
  const dc=trip.carPos?tripDistTo(trip.carPos.x,trip.carPos.z):1e9;
  return blockedToast('近くに乗れるものがないよ。船まで約'+Math.max(1,Math.round(db))+
   'm、車まで約'+Math.max(1,Math.round(dc))+'m。店の入口に近づくと入れるよ')}
 if(trip.phase==='boat'){
  const spot=boatLandingSpot();
  if(Math.abs(trip.speed)>.5)
   return blockedToast(spot
    ?spot.name+'のそばだよ。スティックを下に倒して止まれば「'+spot.label+'」で降りられるよ'
    :'船が動いている間は降りられないよ。港・桟橋・砂浜に近づいて止まってね（港まで約'+
     Math.max(1,Math.round(tripDistTo(TRIP_DOCK.x,TRIP_DOCK.z)))+'m）');
  if(spot){
   trip.boatPos={x:trip.x,z:trip.z,heading:trip.heading};
   trip.phase='shore';trip.x=spot.x;trip.z=spot.z;
   trip.heading=Math.PI;trip.speed=0;yawTarget=Math.PI;trip.fishing=null;
   trip.landingHint=false;
   syncTripBtns();hullSlap(.35);boatCreak();
   toast(spot.name+'へ降りた。駐車場の車まで歩いて行けるよ。船はここに置いてあるよ',4600);
   return}
  startDive('boat');return}}
function startDive(from){
 if(!trip||trip.phase==='dive')return;
 if(weather.kind==='rain'&&weather.f>.7)
  return blockedToast('雨で海が荒れているよ。晴れてから素潜りしてね');
 trip.diveFrom=from;trip.phase='dive';trip.speed=0;trip.fishing=null;
 trip.air=45;trip.depth=from==='boat'?2.2:1.4;trip.swimVx=0;trip.swimVz=0;
 trip.fish=[];trip.fishTimer=0;trip.diveSpawns=0;updateTripFish(0);updateTripFish(0);
 S.dives=(S.dives||0)+1;S.happy=Math.min(100,S.happy+2);save();
 syncTripBtns();try{splashSound&&splashSound(true)}catch(e){}
 breathSound(true);setTimeout(()=>{bubbleSound(true);bubbleSound(false)},220);
 toast('素潜りした。スティックで泳ぎ、上下を見ると深さが変わる。息が続くうちに浮上してね',5200)}
function surfaceDive(auto){
 if(!trip||trip.phase!=='dive')return;
 trip.phase=trip.diveFrom==='boat'?'boat':'shore';
 trip.speed=0;syncTripBtns();
 try{splashSound&&splashSound(false)}catch(e){}breathSound(false);
 toast(auto?'息が限界で浮上した':'浮上した',3200)}
function tripSecondary(){
 if(!trip)return;try{audio()}catch(e){}
 if(trip.fishing){reelFishing();return}
 if(trip.phase==='shop'&&trip.shop){
  const sh=trip.shop;
  if(S.coins<sh.price)return blockedToast(coinShortageReason(sh.price,sh.item));
  S.coins-=sh.price;S.townBuys=(S.townBuys||0)+1;
  S.happy=Math.min(100,S.happy+sh.happy);save();sfx(880,.25);
  toast(sh.item+'を買った。'+sh.note,4200);syncTripBtns();return}
 if(trip.phase==='boat'){
  if(Math.abs(trip.speed)>.5)
   return blockedToast('船が動いている間は釣りができないよ。スティックを下に倒して止まってね');
  startFishing();return}
 if(trip.phase==='shore'){
  if(trip.z>82.5&&!tripInRect(trip.x,trip.z,TRIP_PIER)){startDive('shore');return}
  if(trip.z>74||tripInRect(trip.x,trip.z,TRIP_PIER)){startFishing();return}
  if(trip.carPos&&tripInRect(trip.x,trip.z,TRIP_AQ_PARK)){
   trip.phase='car';trip.x=trip.carPos.x;trip.z=trip.carPos.z;
   trip.heading=trip.carPos.heading;trip.speed=0;yawTarget=trip.heading;
   syncTripBtns();carDoorSound(false);
   setTimeout(()=>engineStartSound(false),260);toast('車に乗った');return}
  return blockedToast('釣りは砂浜・桟橋・船の上、素潜りは浅瀬か止まった船からできるよ')}
 if(trip.phase==='car')
  return blockedToast('運転中はスティック上アクセル・下ブレーキ・左右ハンドルだよ');
 if(trip.phase==='dive'){surfaceDive(false);return}}
// --- fishing: cast power -> float -> nibble -> hook-set -> fight ---
// Modelled on real fishing games: time the cast, watch the float for
// the nibble, set the hook inside a short window, then reel while
// managing line tension against a fish that runs, shakes and jumps.
// Mash the button to reel (each tap cranks the handle); stop mashing
// and ease off (stick down) when it runs, lean the stick to follow it.
const FISH_POOL=[ // [species id, weight shore, weight boat]
 ['pacific-10',22,14],['pacific-9',20,16],['pacific-8',16,16],
 ['pacific-11',12,10],['coral-10',10,6],['coral-1',8,4],
 ['coral-3',7,3],['coral-9',7,3],['pacific-17',6,8],
 ['pacific-6',5,12],['pacific-7',4,10],['pacific-18',3,7],
 ['coral-11',3,3],['pacific-14',2,6],['pacific-15',2,6],
 ['pacific-16',2,5],['coral-12',2,2],['coral-13',1.2,1],
 ['pacific-4',1,4],['pacific-5',1,5],['pacific-19',0,2],
 ['pacific-20',0,.35]]; // rarity 4: only far casts from the boat
function pickCatch(power){
 const boat=trip.phase==='boat';
 const p=clamp(power==null?.5:power,0,1);
 // A long cast, being offshore, rain and a dry streak all tilt the
 // pool toward rarity 3+; a short shore cast stays mostly common.
 // Shore rarity3 about 4% short / 8% long; boat about 10% / 17%,
 // with the rarity-4 oarfish only on long boat casts (about 1%).
 const dry=clamp((S.fishDry||0)-5,0,8);
 const rareK=(boat?1.05:1)*(0.55+p*1.0)*(weather.kind==='rain'?1.2:1)
  *(1+dry*.16);
 const weight=e=>{
  const sp=SPECIES.find(x=>x.id===e[0]);if(!sp)return 0;
  let w=boat?e[2]:e[1];
  if(sp.rarity>=3)w*=rareK;
  if(sp.rarity>=4)w*=boat&&p>.72?1:0;
  return w};
 let tot=0;for(const e of FISH_POOL)tot+=weight(e);
 let r=Math.random()*tot;
 for(const e of FISH_POOL){r-=weight(e);
  if(r<=0)return SPECIES.find(x=>x.id===e[0])}
 return SPECIES.find(x=>x.id==='pacific-9')}
function startFishing(){
 if(trip.fishing)return;
 trip.fishing={state:'power',t:0,power:0,dir:1,reelPulse:0,taps:0,tapAt:0};
 syncTripBtns();sfx(587,.2);
 toast('ゲージがいい所で「投げる！」を押してね。遠くへ投げるほど大物が来やすいよ',4200)}
function castFishing(){
 const f=trip.fishing;if(!f)return;
 f.state='castAnim';f.t=0;
 f.dist=9+f.power*22;              // metres of line out
 f.wait=(2.5+Math.random()*6.5)/(weather.kind==='rain'?1.45:1)
  *(1.15-f.power*.35);
 f.nibbles=1+Math.floor(Math.random()*3);
 syncTripBtns();sfx(740,.25);
 toast(Math.round(f.dist)+'m先へ投げた。浮きを見ていてね',3000)}
function hookSet(){
 const f=trip.fishing;if(!f)return;
 const sp=pickCatch(f.power);
 const sizeF=clamp(sp.size/100,.12,3);
 f.state='fight';f.t=0;f.sp=sp;
 f.fishDist=f.dist;f.tension=.45;
 f.stamina=clamp(2.2+sizeF*3.2,2.5,11);   // seconds of fight in it
 f.pull=clamp(.35+sizeF*.55,.4,1.6);      // how hard it runs
 f.phase='run';f.phaseT=.8+Math.random();f.lateral=0;f.latV=0;
 f.slackT=0;f.overT=0;f.jumpT=0;
 syncTripBtns();sfx(1180,.2);
 toast('かかった！ 連打で巻いて、走ったら連打を止めてスティック下で緩めてね',4200)}
function endFishing(msg){
 trip.fishing=null;syncTripBtns();if(msg)toast(msg,3600)}
function landFish(){
 const f=trip.fishing;if(!f||f.landed)return;f.landed=true;const sp=f.sp;if(!sp)return endFishing();
 S.fishCaught=(S.fishCaught||0)+1;
 S.fishDry=sp.rarity>=3?0:(S.fishDry||0)+1;
 if(!S.discovered.includes(sp.id))S.discovered.push(sp.id);
 const area=(AREAS.find(a=>a.id===sp.area)||{}).name||'水槽';
 let msg;
 if((S.owned[sp.id]||0)>=MAX_PER_SPECIES){
  const v=duplicateCoinValue(sp);S.coins+=v;
  msg=sp.name+'が釣れた！ '+area+'の水槽にはもう2匹いるので、'+v+'コインに換えたよ';
 }else{
  S.owned[sp.id]=(S.owned[sp.id]||0)+1;
  msg=sp.name+'が釣れた！ '+area+'の水槽に入れたよ（'+S.owned[sp.id]+'匹目）';
 }
 S.happy=Math.min(100,S.happy+3);spawn();save();sfx(988,.35);
 setTimeout(()=>sfx(1318,.3),140);setTimeout(()=>sfx(1568,.4),300);
 endFishing();
 const ownedNow=S.owned[sp.id]||0;
 trip.catchFx={at:performance.now(),name:sp.name};
 const cb=$('#contextBtn'),sb2=$('#sitBtn');if(cb)cb.hidden=true;if(sb2)sb2.hidden=true;
 setTimeout(()=>{window._catchModalAt=performance.now();syncTripBtns();
 openModal(`<div class="catchCard" style="text-align:center">
  <div style="font-size:15px;letter-spacing:.35em;color:#c98a2d;font-weight:800">おめでとう！</div>
  <h2 style="margin:.25em 0">${escHtml(sp.name)}が釣れた！</h2>
  <div class="detailArt">${speciesArt(sp,true)}</div>
  <p><b>${escHtml(msg)}</b></p>
  <div class="detailGrid">
   <div class="card"><b>レア度</b><span class="small">${starIcons(sp.rarity)} 星${sp.rarity}</span></div>
   <div class="card"><b>大きさ</b><span class="small">約${sp.size}cm</span></div>
   <div class="card"><b>餌</b><span class="small">${escHtml(sp.food)}</span></div>
   <div class="card"><b>所持数</b><span class="small">${ownedNow}匹（1水槽に2匹まで）</span></div>
   <div class="card"><b>水槽</b><span class="small">${escHtml(area)}エリア</span></div>
   <div class="card"><b>釣った数</b><span class="small">合計 ${S.fishCaught}匹</span></div>
  </div>
  <p>${escHtml(speciesTrait(sp))}</p>
  <button type="button" class="btn alt" data-close-modal>やった！</button>
 </div>`)},650)}
function reelFishing(){
 const f=trip.fishing;if(!f)return;
 if(f.state==='power'){castFishing();return}
 if(f.state==='bite'){hookSet();return}
 if(f.state==='fight'){ // mash to reel: each tap is one crank of the handle
  const nowMs=performance.now();
  if(f.tapAt&&nowMs-f.tapAt<65)return; // one finger, one crank
  f.taps=(f.taps||0)+1;f.tapAt=nowMs;
  f.reelPulse=Math.min(1,(f.reelPulse||0)+.55);
  sfx(f.taps%2?1320:1180,.05);
  try{if(navigator.vibrate)navigator.vibrate(7)}catch(e){}
  return}
 endFishing('竿を上げた')}
const TRIP_RARE_KINDS=[
 // [sprite, real length m, height/length, swim speed, min depth, offshore]
 ['coral-11',.45,.55,.8,2.5,0],['coral-12',.30,.60,.7,3,0],
 ['coral-9',.28,.62,.7,2,0],['pacific-17',.9,.34,1.4,3.5,20],
 ['pacific-14',1.6,.42,1.1,4,35],['pacific-15',1.5,.55,.9,3,25],
 ['pacific-16',2.2,.40,1.0,4.5,45],['pacific-19',1.1,.45,1.2,5,55],
 ['pacific-5',2.6,.38,1.3,5,60],['pacific-4',1.8,.85,.6,3,15],
 ['coral-19',1.05,.38,.8,2.5,10],['pacific-2',2.4,.34,2.6,2,30]];
const TRIP_FISH_KINDS=[
 // [sprite, real length m, height/length, swim speed m/s]
 ['pacific-9',.35,.30,1.6],['pacific-10',.20,.28,1.8],['pacific-8',.40,.30,1.7],
 ['pacific-6',.80,.30,2.4],['pacific-7',.90,.30,2.2],['coral-10',.55,.42,1.1],
 ['coral-1',.25,.55,.9],['coral-19',1.05,.38,.8],['pacific-4',1.8,.85,.6],
 ['pacific-15',1.5,.55,.9],['pacific-0',.7,.32,1.5],['coral-0',.12,.62,.7]];
function updateTripFish(dt){
 trip.fishTimer-=dt;
 const nearSea=trip.phase==='boat'||trip.phase==='dive'||
  (trip.phase==='shore'&&trip.z>70);
  if(nearSea&&trip.fishTimer<=0&&trip.fish.length<(trip.phase==='dive'?9:3)){
  trip.fishTimer=trip.phase==='dive'?1+Math.random()*1.7:6+Math.random()*9;
  if(trip.phase==='dive')trip.diveSpawns=(trip.diveSpawns||0)+1;
  // Rare fish favour deeper water and farther offshore while diving:
  // uncommon in the shallows, a real chance deep/offshore, and one is
  // guaranteed by the sixth spawn so a dive never feels empty.
  let kind=null;
  if(trip.phase==='dive'){
   const rareChance=clamp(.14+trip.depth*.045+
    Math.max(0,trip.z-92)*.0022,0,.52);
   if(Math.random()<rareChance||trip.diveSpawns%6===0){
    const pool=TRIP_RARE_KINDS.filter(k=>trip.depth>=k[4]-1.6&&trip.z>=84+k[5]*.3);
    if(pool.length)kind=pool[Math.floor(Math.random()*pool.length)]}}
  if(!kind)kind=TRIP_FISH_KINDS[Math.floor(Math.random()*TRIP_FISH_KINDS.length)];
  const bearing=(trip.phase==='shore'||trip.phase==='dive'?yawTarget:trip.heading)
   +(Math.random()*(trip.phase==='dive'?.95:1.7)-(trip.phase==='dive'?.475:.85));
  const dist=trip.phase==='dive'?5+Math.random()*8:15+Math.random()*24;
  const school=kind[1]<.3?5:1;
  for(let i=0;i<school;i++)
   trip.fish.push({id:kind[0],len:kind[1],hr:kind[2],
    x:trip.x+Math.sin(bearing)*dist+(Math.random()*3-1.5),
    z:trip.z+Math.cos(bearing)*dist+(Math.random()*3-1.5),
    heading:bearing+Math.PI/2+(Math.random()<.5?0:Math.PI),
    speed:kind[3]*(0.65+Math.random()*.4),depth:trip.phase==='dive'?clamp((kind.length>4?Math.max(trip.depth,kind[4]-.6):trip.depth)+(Math.random()*1.5-.75),.5,7.2):.5+Math.random()*1.1,rare:kind.length>4,
    ph:Math.random()*7})}
 trip.fish=trip.fish.filter(f=>{
  if(trip.phase==='dive'){ // circle slowly around the swimmer, staying in view
   const dx=trip.x-f.x,dz=trip.z-f.z,d=Math.hypot(dx,dz)||1;
   const want=Math.atan2(dx,dz)+(d<6?1.25:d>15?.35:.85)*(f.ph>3.5?1:-1);
   let dh=want-f.heading;while(dh>Math.PI)dh-=Math.PI*2;while(dh<-Math.PI)dh+=Math.PI*2;
   f.heading+=clamp(dh,-dt*.55,dt*.55);
   f.depth=clamp(f.depth+Math.sin(performance.now()/2400+f.ph)*dt*.12,.45,7.3)}
  f.x+=Math.sin(f.heading)*f.speed*dt;
  f.z+=Math.cos(f.heading)*f.speed*dt;
  return Math.hypot(f.x-trip.x,f.z-trip.z)<70&&f.z>78});
 trip.dolphinTimer-=dt;
 if((trip.phase==='boat'||(trip.phase==='shore'&&trip.z>72))&&trip.dolphinTimer<=0){
  trip.dolphinTimer=16+Math.random()*20;
  const bearing=trip.heading+(Math.random()*1.2-.6);
  trip.dolphin={t:0,x:trip.x+Math.sin(bearing)*26,
   z:trip.z+Math.cos(bearing)*26,heading:bearing+Math.PI/2}}
 if(trip.dolphin){trip.dolphin.t+=dt/2.6;
  trip.dolphin.x+=Math.sin(trip.dolphin.heading)*4.2*dt;
  trip.dolphin.z+=Math.cos(trip.dolphin.heading)*4.2*dt;
  if(trip.dolphin.t>=1)trip.dolphin=null}
 // Whales live out here, not in a tank. Well offshore from the boat,
 // one occasionally surfaces: spout, back, then the tail fluke as it
 // dives. Meeting one registers it in the field guide.
 if(trip.phase==='boat'&&trip.z>106&&!trip.whale){
  trip.whaleTimer=(trip.whaleTimer==null?24:trip.whaleTimer)-dt;
  if(trip.whaleTimer<=0){
   trip.whaleTimer=85+Math.random()*70;
   const weights={'antarctic-16':34,'antarctic-17':30,'antarctic-18':16,
    'arctic-6':12,'arctic-4':8};
   let total=0;const bag=SEA_WHALES.map(sp=>{
    const w=(weights[sp.id]||10)*(S.discovered.includes(sp.id)?1:2.2);
    total+=w;return[sp,w]});
   let roll=Math.random()*total,sp=bag[0][0];
   for(const [cand,w] of bag){roll-=w;if(roll<=0){sp=cand;break}}
   const lenM=sp.size/100;
   let wx=trip.x,wz=trip.z+52,bearing=trip.heading;
   for(let tries=0;tries<8;tries++){
    bearing=trip.heading+(Math.random()*1.7-.85);
    const dist=clamp(lenM*3.6,30,58)+Math.random()*14;
    wx=clamp(trip.x+Math.sin(bearing)*dist,-150,150);
    wz=clamp(trip.z+Math.cos(bearing)*dist,96,235);
    if(tripSailable(wx,wz))break}
   trip.whale={sp,x:wx,z:wz,t:0,
    heading:bearing+Math.PI/2+(Math.random()<.5?0:Math.PI)+(Math.random()*.5-.25),
    speed:1.4+Math.max(0,14-lenM)*.08};
   const first=!S.discovered.includes(sp.id);
   if(first)S.discovered.push(sp.id);
   S.whaleSeen[sp.id]=Math.min(9999,whaleSeenCount(sp.id)+1);
   const reward=first?800:120;
   S.coins+=reward;S.happy=Math.min(100,S.happy+(first?4:2));save();
   let rel=bearing-yawTarget;
   while(rel>Math.PI)rel-=Math.PI*2;while(rel<-Math.PI)rel+=Math.PI*2;
   const where=Math.abs(rel)<.45?'前方':rel>0?'右手':'左手';
   toast('クジラだ！ '+where+'で'+sp.name+'が潮を吹いた'+
    (first?'｜図鑑に登録 +'+reward+'コイン':' +'+reward+'コイン'),5600);
   noiseBurst({dur:.9,freq:1500,slideTo:500,peak:.030,q:.6,white:true});
   toneSlide({from:210,to:96,dur:1.5,peak:.035,delay:.25,attack:.25});
   toneSlide({from:150,to:82,dur:1.3,peak:.026,delay:1.5,attack:.3})}}
 if(trip.whale){const w=trip.whale;
  const dx=w.x-trip.x,dz=w.z-trip.z,dist=Math.hypot(dx,dz)||1;
  let speed=w.speed;
  if(dist<22){ // it keeps its distance and dives away from the boat
   const away=Math.atan2(dx,dz);
   let dh=away-w.heading;
   while(dh>Math.PI)dh-=Math.PI*2;while(dh<-Math.PI)dh+=Math.PI*2;
   w.heading+=clamp(dh,-dt*.5,dt*.5);speed*=1.45;w.t+=dt/26}
  w.t+=dt/20;
  w.x+=Math.sin(w.heading)*speed*dt;
  w.z+=Math.cos(w.heading)*speed*dt;
  if(w.t>=1||dist>160)trip.whale=null}}
function tripBlockedToast(msg){
 const now=performance.now();
 if(now-(trip.blockToastAt||0)>3600){trip.blockToastAt=now;blockedToast(msg)}}
function crashSound(strength){
 try{if(!AC||S.muted)return;
  const k=clamp(strength,.4,2.4);
  noiseBurst({dur:.30,freq:420,slideTo:140,type:'lowpass',peak:.10+k*.07,white:true});
  noiseBurst({dur:.20,freq:1900,slideTo:700,peak:.030+k*.022,q:1.1,white:true});
  noiseBurst({dur:.14,freq:2900,slideTo:1300,peak:.016+k*.012,q:1.6,delay:.045,white:true});
  toneSlide({from:96,to:44,dur:.34,peak:.06+k*.03});
  if(k>1.15)for(let i=0;i<5;i++) // glass tinkling after a hard hit
   toneSlide({from:3400+Math.random()*2200,to:3000,dur:.16,
    peak:.008,delay:.10+i*.07,attack:.005});
 }catch(e){}
 try{if(navigator.vibrate)navigator.vibrate([35,40,55])}catch(e){}}
function carBump(strength,msg){
 trip.shakeT=Math.max(trip.shakeT||0,.35+strength*.22);
 trip.carDmg=Math.min(3,(trip.carDmg||0)+(strength>1.15?1:.5));
 crashSound(strength);
 if(msg)tripBlockedToast(msg)}
const TRIP_PARKED_CARS=[
 {x:-8,z:-64,heading:Math.PI/2,col:'#c9c9c9',dmg:0,hitCd:0,shakeT:0},
 {x:11,z:-70,heading:-Math.PI/2,col:'#a8b8a0',dmg:0,hitCd:0,shakeT:0},
 {x:-11,z:62,heading:Math.PI/2,col:'#c98a7f',dmg:0,hitCd:0,shakeT:0},
 {x:13,z:60,heading:-Math.PI/2,col:'#e2e2e2',dmg:0,hitCd:0,shakeT:0},
 {x:33.9,z:-22,heading:0,col:'#8a9ab0',dmg:0,hitCd:0,shakeT:0},
 {x:-33.9,z:34,heading:Math.PI,col:'#7fa8c9',dmg:0,hitCd:0,shakeT:0}];
function updateTrip(dt,ix,iy){
 if(!trip)return;
 // Raw stick axes, not the corridor-normalised ones: pushing up-right
 // must give full throttle AND full steering at the same time.
 let ax=joy.active?joy.x:0, ay=joy.active?joy.y:0;
 if(keys.has('arrowleft')||keys.has('a'))ax-=1;
 if(keys.has('arrowright')||keys.has('d'))ax+=1;
 if(keys.has('arrowup')||keys.has('w'))ay-=1;
 if(keys.has('arrowdown')||keys.has('s'))ay+=1;
 const mag=clamp(Math.hypot(ax,ay),0,1);
 let throttle=clamp(-ay,-1,1), steerIn=clamp(ax,-1,1);
 trip.lookHold=Math.max(0,(trip.lookHold||0)-dt);
 if(trip.fishing){ // rod out: you stand / sit still and fish
  const f=trip.fishing;f.t+=dt;
  if(f.state==='power'){
   f.power+=f.dir*dt*.95;
   if(f.power>=1){f.power=1;f.dir=-1}
   if(f.power<=0){f.power=0;f.dir=1}}
  else if(f.state==='castAnim'&&f.t>.75){f.state='wait';f.t=0;syncTripBtns()}
  else if(f.state==='wait'){
   // little nibbles telegraph the real bite
   if(f.nibbles>0&&f.t>f.wait*.45){f.nibbles--;f.nibbleAt=f.t;sfx(880,.08)}
   if(f.t>f.wait){f.state='bite';f.t=0;sfx(1180,.18);syncTripBtns()}}
  else if(f.state==='bite'&&f.t>1.25){
   endFishing('逃げられた。浮きが沈んだらすぐアワセてね')}
  else if(f.state==='fight'){
   f.reelPulse=Math.max(0,(f.reelPulse||0)-dt*2.15); // one tap cranks briefly
   const reeling=f.reelPulse>.16;
   const easing=throttle<-.25;
   f.phaseT-=dt;
   if(f.phaseT<=0){ // fish cycles: run / shake / jump / rest
    const roll=Math.random();
    f.phase=f.stamina<1.2?'rest':roll<.42?'run':roll<.62?'shake'
     :roll<.78?'jump':'rest';
    f.phaseT=f.phase==='run'?.9+Math.random()*.9
     :f.phase==='jump'?.85:f.phase==='shake'?.7:1+Math.random()*.8;
    if(f.phase==='jump'){f.jumpT=.85;sfx(660,.15)}}
   f.jumpT=Math.max(0,(f.jumpT||0)-dt);
   const runF=f.phase==='run'?1:f.phase==='shake'?.75
    :f.phase==='jump'?.55:.22;
   // lateral: fish darts side to side; lean stick toward it to follow
   f.latV+=(Math.sin(f.t*1.7)*f.pull*.9-f.lateral*1.4)*dt*2.2;
   f.lateral=clamp(f.lateral+f.latV*dt,-1,1);
   const follow=1-Math.abs(clamp(steerIn,-1,1)-f.lateral)*.38;
   // tension: reeling into a run spikes it; easing lets line out
   const target=clamp(.30+runF*f.pull*.42
    +(reeling?.20+.26*f.reelPulse*follow:0)-(easing?.30:0)
    -(f.phase==='jump'?.22:0),0,1.25);
   f.tension+=(target-f.tension)*Math.min(1,dt*5);
   if(reeling&&f.tension<1.02){
    // drag slips while it runs; mash hard when it rests to gain line
    const phaseK=f.phase==='run'?.22:f.phase==='shake'?.75
     :f.phase==='jump'?.9:2.3;
    f.fishDist-=dt*(1.5+4.2*follow)*(.5+.8*f.reelPulse)*phaseK;
    f.stamina-=dt*(.9+.6*f.tension)}
   else if(f.phase==='run')f.fishDist+=dt*1.0*f.pull; // it takes line
   if(easing)f.fishDist+=dt*.35;
   f.fishDist=clamp(f.fishDist,0,46);
   if(f.tension>1.0){f.overT+=dt;
    if(f.overT>.45)endFishing('糸が切れた。魚が走ったら緩めてね')}
   else f.overT=Math.max(0,f.overT-dt*2);
   if(trip.fishing&&f.tension<.16){f.slackT+=dt;
    if(f.slackT>1.6)endFishing('針が外れた。糸を張りすぎず、緩めすぎず巻いてね')}
   else if(trip.fishing)f.slackT=Math.max(0,f.slackT-dt*2);
   if(trip.fishing&&f.fishDist<=1.1)landFish();
   else if(trip.fishing&&f.fishDist>=45)
    endFishing('遠くへ走られて逃げられた。休んだら巻いてね');
  }}
 if(trip.phase==='car'){
  // Wheel + pedals only (keyboard still works): the wheel self-centres
  // when released, like a real car, faster once rolling.
  if(!driveInput.dragging&&!keys.has('arrowleft')&&!keys.has('a')&&
   !keys.has('arrowright')&&!keys.has('d')){
   const back=(1.7+2.6*clamp(Math.abs(trip.speed)/12.5,0,1))*dt;
   driveInput.wheel=Math.abs(driveInput.wheel)<=back?0:
    driveInput.wheel-Math.sign(driveInput.wheel)*back}
  paintWheel();
  // Arcade driving feel (in the spirit of Asphalt 8, original tuning):
  // the wheel answers at once, acceleration is eager low down and keeps
  // pulling, braking while turning tucks the nose in (a light drift),
  // and the view widens with speed so velocity is felt, not just read.
  steerIn=clamp(driveInput.wheel/2.2+
   ((keys.has('arrowright')||keys.has('d'))?.75:0)-
   ((keys.has('arrowleft')||keys.has('a'))?.75:0),-1,1);
  // Brake wins over accelerator (real-car priority); pedal pressure
  // ramps instead of snapping, so pulling away is smooth, not a jump.
  const pedalTarget=driveInput.brake?(trip.speed>.35?-1:-.55)
   :driveInput.accel?1:0;
  const usingPedals=driveInput.accel||driveInput.brake||
   Math.abs(driveInput.throttleF)>.01;
  if(usingPedals){
   const rate=pedalTarget===0?4.2:pedalTarget<0?5:2.4;
   driveInput.throttleF+=clamp(pedalTarget-driveInput.throttleF,
    -rate*dt,rate*dt);
   throttle=driveInput.throttleF}
  const steerBoost=Math.sign(steerIn)*Math.pow(Math.abs(steerIn),1.2);
  trip.steer+=(steerBoost-trip.steer)*Math.min(1,dt*13);
  const thrBoost=Math.sign(throttle)*Math.pow(Math.abs(throttle),1.15);
  const braking=thrBoost<-.08&&trip.speed>.6;
  const accel=thrBoost>0?thrBoost*(7.2-3.4*clamp(trip.speed/12.5,0,1))
   :braking?thrBoost*15:thrBoost*7;
  trip.speed+=(accel-trip.speed*.30)*dt;
  if(thrBoost>.25&&trip.speed<0)trip.speed=Math.min(0,trip.speed+dt*16); // push up never keeps reversing
  if(Math.abs(throttle)<.05)trip.speed*=Math.pow(.55,dt); // gentle coast
  trip.speed=clamp(trip.speed,-4,12.5); // town pace: max about 45 km/h
  if(Math.abs(trip.speed)<.05&&Math.abs(throttle)<.05)trip.speed=0;
  const spdF=clamp(Math.abs(trip.speed)/12.5,0,1);
  trip.driftF=clamp(((braking&&Math.abs(trip.steer)>.55&&Math.abs(trip.speed)>7)
   ?1:0)-(trip.driftF||0),-dt*2.2,dt*3.2)+(trip.driftF||0);
  if(trip.driftF>.4)trip.speed*=Math.pow(.72,dt); // drift scrubs speed
  // Tight enough to turn at an intersection, steadier at speed;
  // reverse flips the wheel like a real car.
  const dir=trip.speed<-.1?-1:1;
  const rate=(1.38-.45*spdF)*(1+.4*(trip.driftF||0))*
   clamp(Math.abs(trip.speed)/1.1,Math.abs(throttle)>.08?.34:0,1);
  const dhCar=-trip.steer*dt*rate*dir;
  trip.heading+=dhCar;
  yawTarget=trip.heading;pitchTarget+=(0-pitchTarget)*Math.min(1,dt*7); // eyes front while driving
  const nx=trip.x+Math.sin(trip.heading)*trip.speed*dt;
  const nz=trip.z+Math.cos(trip.heading)*trip.speed*dt;
  if(tripDrivable(nx,nz)){trip.x=nx;trip.z=nz}
  else if(tripDrivable(nx,trip.z)){trip.x=nx;trip.speed*=.65;
   tripBlockedToast('ここは建物で進めないよ。道路か駐車場を走ってね')}
  else if(tripDrivable(trip.x,nz)){trip.z=nz;trip.speed*=.65;
   tripBlockedToast('ここは建物で進めないよ。道路か駐車場を走ってね')}
  else{if(Math.abs(trip.speed)>2.4&&(trip.bumpCd||0)<=0){
    trip.bumpCd=1.2;crashSound(clamp(Math.abs(trip.speed)/6,.4,1.1))}
   trip.speed*=.25;
   tripBlockedToast('ここは進めないよ。ハンドルを切るか、ブレーキ／バックで下がってね')}
  trip.bumpCd=Math.max(0,(trip.bumpCd||0)-dt);
  trip.shakeT=Math.max(0,(trip.shakeT||0)-dt);
  // hitting another car: both dent, shake and stop (no gore, just damage)
  for(const n of [...(trip.npc||[]),...TRIP_PARKED_CARS]){
   n.hitCd=Math.max(0,(n.hitCd||0)-dt);n.shakeT=Math.max(0,(n.shakeT||0)-dt);
   const dx=n.x-trip.x,dz=n.z-trip.z,d=Math.hypot(dx,dz);
   if(d<3.7&&Math.abs(trip.speed)>.7&&n.hitCd<=0){
    const strength=clamp(Math.abs(trip.speed)/4,.5,2.4);
    n.dmg=Math.min(3,(n.dmg||0)+1);n.hitCd=1.4;n.shakeT=.7;
    if(d>.01){n.x+=dx/d*strength*.8;n.z+=dz/d*strength*.8;
     trip.x-=dx/d*.35;trip.z-=dz/d*.35}
    if(n.speed!==undefined)n.speed*=.25;
    trip.speed*=.18;
    carBump(strength,n.dmg>=2
     ?'ぶつかった！相手の車がへこんで煙が出てる。離れてね'
     :'ぶつかった！車がへこんだよ。少し離れてね')}}
  // hitting a person: they leap aside, or tumble and sit up (unhurt)
  for(const p of trip.people||[]){
   p.hitCd=Math.max(0,(p.hitCd||0)-dt);
   const dx=p.x-trip.x,dz=p.z-trip.z,d=Math.hypot(dx,dz);
   if(d<2.5&&Math.abs(trip.speed)>.8&&p.hitCd<=0){
    const fx2=Math.sin(trip.heading),fz2=Math.cos(trip.heading);
    const rightDot=dx*-fz2+dz*fx2,side=rightDot>=0?1:-1;
    p.dodgeVx=-fz2*side*4.6;p.dodgeVz=fx2*side*4.6;
    p.dodgeT=.85;p.hitCd=2.5;if(!p.origPhrase)p.origPhrase=p.phrase;p.phrase='危ない！';
    const fell=d<1.55&&Math.abs(trip.speed)>3.4;
    if(fell)p.fallT=1.7;
    trip.speed*=fell?.3:.5;
    trip.shakeT=Math.max(trip.shakeT||0,.3);
    toneSlide({from:330,to:210,dur:.24,peak:.028,type:'sawtooth',
     flt:'bandpass',fltFreq:900}); // startled shout
    noiseBurst({dur:.18,freq:1300,slideTo:600,peak:.020,q:.8,white:true});
    try{if(navigator.vibrate)navigator.vibrate(45)}catch(e){}
    tripBlockedToast(fell
     ?'人が転んだ！大丈夫そうだけど、止まって様子を見てね'
     :'人が飛びのいた！気をつけて運転してね')}}
  speedNorm=clamp(Math.abs(trip.speed)/12.5,0,1);
 }else if(trip.phase==='shore'||trip.phase==='shop'||trip.phase==='dive'){
  // walk town / beach / pier / shop, or swim: gaze-relative, tilt-sized
  const _px=trip.x,_pz=trip.z,_pix=trip.inX||0,_piz=trip.inZ||0;
  const fwd=trip.fishing?0:throttle,strafe=trip.fishing?0:steerIn;
  const fx=Math.sin(yawTarget),fz=Math.cos(yawTarget);
  const rx=-fz,rz=fx;
  if(trip.phase==='shop'){
   trip.inX=clamp((trip.inX||0)+(fx*fwd+rx*strafe)*2.0*dt,-4.2,4.2);
   trip.inZ=clamp((trip.inZ||0)+(fz*fwd+rz*strafe)*2.0*dt,-2.6,2.8);
   speedNorm=mag*.45;
  }else if(trip.phase==='dive'){
   // Swim where you look; stick tilt sets pace. Velocity is smoothed
   // so starting/stopping feels like water, but full tilt is brisk.
   const mag2=clamp(Math.hypot(fwd,strafe),0,1);
   const inv=mag2>0?1/Math.max(1,Math.hypot(fwd,strafe)):0;
   const spd=3.7*mag2;
   const tvx=(fx*fwd+rx*strafe)*inv*spd,tvz=(fz*fwd+rz*strafe)*inv*spd;
   const kk=Math.min(1,dt*8);
   trip.swimVx=(trip.swimVx||0)+(tvx-(trip.swimVx||0))*kk;
   trip.swimVz=(trip.swimVz||0)+(tvz-(trip.swimVz||0))*kk;
   let nx=clamp(trip.x+trip.swimVx*dt,-150,150);
   let nz=clamp(trip.z+trip.swimVz*dt,80,240);
   if(TRIP_ISLANDS.some(([ix2,iz2,ir2])=>Math.hypot(nx-ix2,nz-iz2)<ir2)){
    trip.swimVx*=.4;trip.swimVz*=.4;
    tripBlockedToast('島の浅瀬だよ。向きを変えて泳いでね')}
   else{trip.x=nx;trip.z=nz}
   // looking down dives deeper, looking up rises toward the surface;
   // forward swimming along the gaze also carries you down/up
   trip.depth=clamp(trip.depth-pitchTarget*(1.1+2.4*clamp(Math.abs(fwd),0,1))*dt,.6,7.5);
   trip.air-=dt*(1+trip.depth*.12);
   if(trip.air<10&&trip.air+dt>=10)
    toast('息が苦しくなってきた。浮上してね',3200);
   if(trip.air<=0)surfaceDive(true);
   trip.heading=yawTarget;speedNorm=mag*.6;
  }else{
   const wading=trip.z>82.5&&!tripInRect(trip.x,trip.z,TRIP_PIER);
   const spd=wading?1.15:2.45; // slower wading in the shallows
   let nx=trip.x+(fx*fwd+rx*strafe)*spd*dt;
   let nz=trip.z+(fz*fwd+rz*strafe)*spd*dt;
   if(tripWalkable(nx,nz)){trip.x=nx;trip.z=nz}
   else if(tripWalkable(nx,trip.z))trip.x=nx;
   else if(tripWalkable(trip.x,nz))trip.z=nz;
   else if(mag>.15)tripBlockedToast(nz>86
    ?'ここから先は深いよ。素潜りするか、桟橋の船に乗ってね'
    :'建物の中には入れないよ。店は入口に近づくと入れるよ');
   trip.heading=yawTarget;
   speedNorm=mag*(wading?.3:.5);
  }
  if(trip.phase!=='dive'&&!trip.fishing){
   const moved=trip.phase==='shop'
    ?Math.hypot((trip.inX||0)-_pix,(trip.inZ||0)-_piz)
    :Math.hypot(trip.x-_px,trip.z-_pz);
   trip.stepAcc=(trip.stepAcc||0)+moved;
   if(trip.stepAcc>.72){trip.stepAcc=0;
    const surface=trip.phase==='shop'?'wood'
     :tripInRect(trip.x,trip.z,TRIP_PIER)?'pier'
     :trip.z>82.5?'shallow':trip.z>74?'sand':'asphalt';
    footstep(false,false,false,surface)}}
 }else if(trip.phase==='boat'){
  trip.steer+=(steerIn-trip.steer)*Math.min(1,dt*10);
  const accel=trip.fishing?0:throttle>0?throttle*5.2:throttle*7.5;
  trip.speed+=(accel-trip.speed*.30)*dt;
  if(throttle>.25&&trip.speed<0)trip.speed=Math.min(0,trip.speed+dt*9);
  if(Math.abs(throttle)<.05||trip.fishing)trip.speed*=Math.pow(.55,dt);
  trip.speed=clamp(trip.speed,-3.6,10.5);
  if(Math.abs(trip.speed)<.04&&Math.abs(throttle)<.05)trip.speed=0;
  // rudder answers even at low speed, stronger once under way
  const dir=trip.speed<-.1?-1:1;
  const dhBoat=trip.fishing?0:-trip.steer*dt*(.55+.85*clamp(Math.abs(trip.speed)/9,0,1))*
   clamp(Math.abs(trip.speed)/1.4,Math.abs(throttle)>.1?.5:0,1)*dir;
  trip.heading+=dhBoat;
  yawTarget=wrapYaw(yawTarget+dhBoat); // view turns with the boat
  const nx=trip.x+Math.sin(trip.heading)*trip.speed*dt;
  const nz=trip.z+Math.cos(trip.heading)*trip.speed*dt;
  if(tripSailable(nx,nz)){trip.x=nx;trip.z=nz}
  else if(tripSailable(nx,trip.z)){trip.x=nx;trip.speed*=.6;
   tripBlockedToast('浅瀬や島に当たるよ。舵を切って深い方へ進んでね')}
  else if(tripSailable(trip.x,nz)){trip.z=nz;trip.speed*=.6;
   tripBlockedToast('浅瀬や島に当たるよ。舵を切って深い方へ進んでね')}
  else{if(Math.abs(trip.speed)>2.2&&(trip.bumpCd||0)<=0){
    trip.bumpCd=1.4;hullSlap(.9);boatCreak();
    toneSlide({from:82,to:40,dur:.4,peak:.05})}
   trip.speed*=.3;
   tripBlockedToast('ここは進めないよ。舵を切るか、スティック下で下がってね')}
  trip.bumpCd=Math.max(0,(trip.bumpCd||0)-dt);
  speedNorm=clamp(Math.abs(trip.speed)/8.5,0,1);
  const spot2=boatLandingSpot();
  if(spot2&&!trip.landingHint){trip.landingHint=true;
   toast(spot2.name+'のそばに来た。止まれば「'+spot2.label+'」で陸へ降りられるよ',4600)}
  else if(!spot2)trip.landingHint=false;
 }
 // other cars keep driving the grid
 for(const n of trip.npc||[]){
  const aheadX=trip.x-n.x,aheadZ=trip.z-n.z;
  const ahead=aheadX*Math.sin(n.heading)+aheadZ*Math.cos(n.heading);
  const side=Math.abs(aheadX*Math.cos(n.heading)-aheadZ*Math.sin(n.heading));
  const cruise=4.2+((n.col||'').length%3)*.7;
  const want=(ahead>0&&ahead<11&&side<2.6)?Math.max(0,ahead-4.5)*.55:cruise;
  n.speed+=(want-n.speed)*Math.min(1,dt*2.2);
  n.x+=Math.sin(n.heading)*n.speed*dt;
  n.z+=Math.cos(n.heading)*n.speed*dt;
  const atCross=TRIP_ROADS_X.some(rx=>Math.abs(n.x-rx)<2.6)&&
   TRIP_ROADS_Z.some(rz=>Math.abs(n.z-rz)<2.6);
  if(atCross&&Math.random()<dt*.55){
   const opts=[0,Math.PI/2,Math.PI,-Math.PI/2]
    .filter(h=>Math.abs(((h-n.heading+Math.PI*3)%(Math.PI*2))-Math.PI)>.4);
   n.heading=opts[Math.floor(Math.random()*opts.length)]}
  if(n.x<-62||n.x>62||n.z<-72||n.z>70){
   n.heading+=Math.PI;n.x=clamp(n.x,-60,60);n.z=clamp(n.z,-70,68)}
  // keep to a lane side so they read as traffic, not ghosts
  if(Math.abs(Math.sin(n.heading))>.7)
   n.z+=((Math.round((n.z+10)/30)*30-10)+(Math.sin(n.heading)>0?-1.9:1.9)-n.z)*dt*.4;
  else
   n.x+=((Math.round(n.x/30)*30)+(Math.cos(n.heading)>0?1.9:-1.9)-n.x)*dt*.4}
 // townsfolk stroll the sidewalks; beachgoers wander the sand
 for(const p of trip.people||[]){
  p.fallT=Math.max(0,(p.fallT||0)-dt);
  if((p.dodgeT||0)>0){p.dodgeT-=dt;
   p.x=clamp(p.x+(p.dodgeVx||0)*dt,-66,66);
   p.z=clamp(p.z+(p.dodgeVz||0)*dt,-72,84);
   p.dodgeVx*=.86;p.dodgeVz*=.86;continue}
  if(p.fallT>0)continue; // sitting up again in a moment
  if(p.origPhrase&&p.phrase==='危ない！'){p.phrase=p.origPhrase;p.origPhrase=null}
  if(p.beach){p.x+=Math.sin(p.heading)*.55*dt;
   if(p.x<-42||p.x>42)p.heading+=Math.PI;
   p.z=79.5+Math.sin(performance.now()/9000+p.ph)*1.4}
  else{p.z+=Math.cos(p.heading)*1.05*dt;
   if(p.z>72||p.z<-66)p.heading+=Math.PI;
   p.z=clamp(p.z,-66,72)}}
 // town event rotates; joining it once gives a small reward
 if(trip.event){trip.event.t-=dt;
  if(trip.event.t<=0)trip.event=makeTripEvent();
  else if(!trip.event.seen&&trip.phase==='shore'&&
   tripDistTo(trip.event.x,trip.event.z)<7){
   trip.event.seen=true;S.eventsSeen=(S.eventsSeen||0)+1;
   S.happy=Math.min(100,S.happy+3);S.coins+=150;save();sfx(880,.3);
   toast(trip.event.name+'に来た。にぎわっていて楽しい +150コイン',4600)}}
 updateTripFish(dt);
 // No delayed gaze snap-back: where you dragged the view is where it
 // stays; steering carries the view around with the vehicle instead.
 if((updateMovement._f=(updateMovement._f||0)+1)%4===0)syncTripBtns()}
let sitting=false,sitF=0,sitReturn=null,sitBench=null;
let sleeping=false,sleepF=0,sleepReturn=null,sleepBed=null; // 412 bed
function nearestBed(){if(mode!=='walk'||hotelFloor!==4)return null;
 const camX=lat*1.55,camZ=routeZ(pos);
 if(camX<-20.4||camX>-13.6||camZ<-13.7||camZ>-7.3)return null;
 let best=null,bd=1e9;
 [[-19.3],[-17.0]].forEach(([bx])=>{ // large-twin beds, head at north wall
  const dx=Math.max(Math.abs(camX-bx)-.70,0),
   dz=camZ<-13.45?-13.45-camZ:camZ>-11.25?camZ+11.25:0,
   d=Math.hypot(dx,dz);if(d<bd){bd=d;best={x:bx,z:-12.35}}});
 return bd<1.05?best:null}
function sleepDown(b){if(!b||sleeping)return;sleeping=true;sleepBed=b;
 sleepReturn={pos,lat,yaw:yawTarget,pitch:pitchTarget};
 cancelAutoPath();velZ=0;velLat=0;turnYaw=0;
 yawTarget=-Math.PI/2;pitchTarget=.48; // lying, gazing up / toward the window
 sfx(330,.35);toast('ベッドで寝た');
 const sb=$('#sitBtn');if(sb)sb.textContent='起きる'}
function wakeUp(){if(!sleeping)return;sleeping=false;sleepBed=null;
 if(sleepReturn){pos=sleepReturn.pos;lat=sleepReturn.lat;
  yawTarget=sleepReturn.yaw;pitchTarget=sleepReturn.pitch}
 sleepReturn=null;velZ=0;velLat=0;sfx(520,.25);
 if(S.night){S.night=false;S.nightOverrideUntil=nextDayNightBoundary();
  S.happy=Math.min(100,S.happy+3);S.mornings=(S.mornings||0)+1;
  const bonusReady=Date.now()-(S.lastMorningBonusAt||0)>10*60*1000;
  if(bonusReady){S.lastMorningBonusAt=Date.now();S.coins+=300;S.visitors+=12;
   toast('朝になった。ドルフィンラグーンの朝の見学で来館者が増え、300コイン入った',4200)}
  else toast('朝になった。よく寝た');
  save();sfx(784,.35)}else toast('起きた');
 const sb=$('#sitBtn');if(sb)sb.textContent='寝る'}
const MANPUKU_SEAT={x:-19.42,z:-9.80,tx:-17.9,tz:-9.50,manpuku:true,
 name:'満腹シャチのお腹'};
function nearestBench(){if(mode!=='walk')return null;
 const camX=lat*1.55,camZ=routeZ(pos);let best=null,bd=1e9;
 // 412 manpuku-orca sofa: only from inside the room, beside the belly
 if(hotelFloor===4&&camX>-20.15&&camX<-17.6&&camZ>-11.4&&camZ<-7.8){
  const d=Math.hypot(MANPUKU_SEAT.x-camX,MANPUKU_SEAT.z-camZ);
  if(d<2.05)return MANPUKU_SEAT}
 BENCHES.forEach(b=>{const d=Math.hypot(b.x-camX,b.z-camZ);if(d<bd){bd=d;best=b}});
 // balcony seats only from ON the balcony (never through the window
 // from inside the room), and only when actually beside the seat
 if(camX<-20.15&&hotelFloor===4)BALCONY_SEATS.forEach(b=>{
  const d=Math.hypot(b.x-camX,b.z-camZ);if(d<bd){bd=d;best=b}});
 return best&&(best.balcony?bd<1.45:bd<2.1)?best:null}
function sitDown(b){if(!b||sitting)return;sitting=true;sitBench=b;
 sitReturn={pos,lat,yaw:yawTarget,pitch:pitchTarget};
 cancelAutoPath();velZ=0;velLat=0;turnYaw=0;
 // Face the tank centre exactly from the seated eye position.
 const seatX=b.x,seatZ=b.z;
 const dx=b.tx-seatX,dz=b.tz-seatZ;
 yawTarget=Math.atan2(dx,dz);
 if(b.manpuku){
  // seated on the round white belly, facing east into the room/table;
  // slight downward pitch keeps the fluffy belly in the lower view
  yawTarget=Math.PI/2;pitchTarget=-.17;
 }else if(b.balcony){
  // seated eye 1.12m, facing west: ocean horizon in the upper view,
  // dolphin lagoon pool below in the lower view
  pitchTarget=-.30;
 }else{
  const dim=tankDim(AREAS[b.area].id),floorY=zoneAt(b.rp).floorY;
  const tankCY=floorY+.55+dim.h/200,seatedEyeY=floorY+1.12;
  pitchTarget=Math.atan2(tankCY-seatedEyeY,Math.hypot(dx,dz));
 }
 sfx(392,.25);
 const sb=$('#sitBtn');if(sb)sb.textContent='立つ';
 toast(b.manpuku?'満腹シャチの白いお腹に座った。ふわふわだよ。立つときは「立つ」ボタン':b.balcony?b.name+'に座った。海とドルフィンラグーンが見える':'座った',b.manpuku?4200:2600)}
function standUp(){if(!sitting)return;sitting=false;
 if(sitReturn){pos=sitReturn.pos;lat=sitReturn.lat;yawTarget=sitReturn.yaw;pitchTarget=sitReturn.pitch}
 sitReturn=null;sitBench=null;velZ=0;velLat=0;sfx(520,.2);
 const sb=$('#sitBtn');if(sb)sb.textContent='座る'}
let _sitBtnState='';
let lagoonTouchFxUntil=0;
const RESTAURANT_MENU=[
 {key:'orcaPlate',name:'シャチプレート',price:1480,happy:3,note:'シャチを眺めながら'},
 {key:'seafoodBowl',name:'海鮮丼',price:1680,happy:3,note:'水族館らしい一杯'},
 {key:'pasta',name:'パスタ',price:1280,happy:2,note:'ゆっくり食事'},
 {key:'kidsPlate',name:'キッズプレート',price:880,happy:2,note:'小さめプレート'},
 {key:'manpukuCake',name:'満腹シャチケーキ',price:780,happy:2,note:'丸いお腹のケーキ'},
 {key:'drinkBar',name:'ドリンクバー',price:380,happy:1,note:'おかわり自由'}];
const inRestaurant=()=>mode==='walk'&&lat*1.55>REST.x0&&lat*1.55<REST.x1&&routeZ(pos)>REST.z0&&routeZ(pos)<REST.z1;
const lagoonDeckNear=()=>mode==='walk'&&lat*1.55>LAGOON.deckX0-1.2&&lat*1.55<LAGOON.deckX1+1.2&&routeZ(pos)>LAGOON.deckZ0-1.2&&routeZ(pos)<LAGOON.deckZ1+1.2;
function lagoonDolphinCentre(tSec){
 let pcx=-15+Math.sin(tSec*.17)*1.55,pcz=-5.18+Math.cos(tSec*.11)*.28;
 const camX=lat*1.55,camZ=routeZ(pos);
 if(inLagoon&&Math.hypot(pcx-camX,pcz-camZ)<2.3){
  pcx=clamp(camX+(pcx<camX?-2.3:2.3),LAGOON.x0+1.5,LAGOON.x1-1.5);
  pcz=clamp(camZ+(pcz<camZ?-.75:.75),LAGOON.z0+.75,LAGOON.z1-.75)}
 return [pcx,pcz]}
let _contextState='';
function syncContextBtn(){const b=$('#contextBtn');if(!b)return;
 if(mode==='trip'&&trip){syncTripBtns();return}
 const imm=mode==='walk'?poolImmersion(lat*1.55,routeZ(pos)):0;
 const st=mode!=='walk'||showAnim||fureai||sleeping?'hide'
  :nearCar()?'car':inRestaurant()?'order':imm>.18?'dolphin'
  :lagoonDeckNear()?'dolphinDeck':'hide';
 if(st===_contextState)return;_contextState=st;
 b.hidden=st==='hide';
 b.textContent=st==='car'?'車に乗る':st==='order'?'注文する':'イルカとふれあう'}
function contextAction(){try{audio()}catch(e){}
 if(mode==='trip'&&trip){tripContext();return}
 if(nearCar()){startTrip();return}
 if(inRestaurant()){orderRestaurantUI();return}
 const camX=lat*1.55,camZ=routeZ(pos),imm=poolImmersion(camX,camZ);
 if(imm<=.18)return blockedToast('イルカとふれあうには、ドルフィンラグーンのプールに入ってね。東側のゲートか、ロビーのプール入口から入れるよ');
 const waitMs=20000-(Date.now()-(S.lastLagoonTouchAt||0));
 if(waitMs>0)return blockedToast('イルカが少し休んでいるよ。あと約'+Math.ceil(waitMs/1000)+'秒待ってから、もう一度ふれあってね');
 const [dx,dz]=lagoonDolphinCentre(performance.now()/1000);
 const dist=Math.hypot(dx-camX,dz-camZ);
 if(dist>2.85)return blockedToast('イルカがまだ遠いよ。あと約'+Math.max(.1,dist-2.3).toFixed(1)+'m近づいてから押してね');
 S.lastLagoonTouchAt=Date.now();S.lagoonTouches=(S.lagoonTouches||0)+1;
 S.happy=Math.min(100,S.happy+2);save();
 lagoonTouchFxUntil=performance.now()+2600;
 try{splashSound(false)}catch(e){} sfx(880,.3);
 toast('イルカが寄ってきて、鼻先でそっと触れた',3400)}
function orderRestaurantUI(){
 if(!inRestaurant())return blockedToast('注文は、シャチが見えるレストランの中に入ってからできるよ');
 const waitMs=90000-(Date.now()-(S.lastMealAt||0));
 const waitReason=waitMs>0?'さっき食べたばかりでお腹いっぱいだよ。あと約'+Math.ceil(waitMs/1000)+'秒、館内を歩いてから注文してね':'';
 openModal('<h2>シャチが見えるレストラン</h2><p class="small">シャチを眺めながら食事できます。所持コイン '+coinText(S.coins)+'</p>'
  +RESTAURANT_MENU.map(m=>{const reason=waitReason||(S.coins<m.price?coinShortageReason(m.price,m.name):'');
   return '<button type="button" class="btn alt"'+blockedAttrs(reason)+' onclick="orderRestaurantItem(\''+m.key+'\')">'
    +escHtml(m.name)+' '+m.price.toLocaleString()+'｜'+escHtml(m.note)+'｜幸福+'+m.happy+'</button>'}).join('')
  +'<button type="button" class="btn" data-close-modal>閉じる</button>')}
function orderRestaurantItem(key){const m=RESTAURANT_MENU.find(x=>x.key===key);
 if(!m)return blockedToast('そのメニューが見つからなかったよ。注文画面を開き直してね');
 if(!inRestaurant())return blockedToast('注文は、シャチが見えるレストランの中に入ってからできるよ');
 const waitMs=90000-(Date.now()-(S.lastMealAt||0));
 if(waitMs>0)return blockedToast('さっき食べたばかりでお腹いっぱいだよ。あと約'+Math.ceil(waitMs/1000)+'秒待ってね');
 if(S.coins<m.price)return blockedToast(coinShortageReason(m.price,m.name));
 S.coins-=m.price;S.meals=(S.meals||0)+1;S.lastMealAt=Date.now();
 S.happy=Math.min(100,S.happy+m.happy);save();closeModal();sfx(784,.3);
 toast(m.name+'が来た。シャチを眺めながら食べた',3600);syncContextBtn()}
function syncSitBtn(){const sb=$('#sitBtn');if(!sb)return;
 if(mode==='trip'){_sitBtnState='trip';return} // syncTripBtns owns it outside
 sb.style.left='50%';
 const nb=sleeping||sitting?null:nearestBench();
 const st=sleeping?'wake':sitting?'stand':nearestBed()?'sleep'
  :nearCar()?'town':nb?(nb.manpuku?'manpuku':'sit'):'hide';
 if(st===_sitBtnState)return;_sitBtnState=st; // no DOM writes on steady frames
 sb.hidden=st==='hide';
 sb.textContent={wake:'起きる',stand:'立つ',sleep:'寝る',sit:'座る',
  town:'街へ歩く',manpuku:'満腹シャチに座る'}[st]||'座る'}
// Modal + bottom-menu binding first, before any drawing/audio code can fail.
const modal=$('#modal'),body=$('#sheetBody');
// NOTE: never name these open/close. Inline onclick="close()" resolves
// through the document scope first, so it called document.close() and the
// tutorial's はじめる/スキップ buttons silently did nothing.
function openModal(html){resetInputs();body.innerHTML=html;modal.hidden=false;body.scrollTop=0;const cb=$('#close');if(cb&&document.activeElement&&document.activeElement.tagName==='BODY')cb.focus({preventScroll:true})}
// Clear every in-flight touch/drag state. A pointerup that lands on the
// modal, a lost pointer capture, or switching apps mid-drag used to leave
// a stale pointer in the map, after which every drag was read as a pinch
// and look-around appeared dead. Called on modal open/close, blur and
// visibility change so view control can never stay stuck.
function resetInputs(){try{pointers.clear()}catch(e){}
 try{pinchD=0;tapStart=null;dragDecor=null;pendingTank=null;pendingPlaque=null;pendingShop=null}catch(e){}
 joy.x=0;joy.y=0;joy.mag=0;joy.active=false;resetDriveInput();
 if(window.__resetJoy)window.__resetJoy();
 const knob=$('#joyKnob');if(knob)knob.style.transform='translate(-50%,-50%)';
 keys.clear()}
let photoCapturing=false,hideRouteMap=false; // photo: no minimap in frame/photo
function closeModal(){modal.hidden=true;resetInputs();
 if(hideRouteMap&&!photoCapturing)hideRouteMap=false}
window.openModal=openModal;window.closeModal=closeModal;
// Bind modal dismissal + tutorial paging HERE, before any drawing/audio
// code can fail, via delegation so re-rendered sheet buttons always work.
(function(){const cb=$('#close');
 if(cb)cb.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();closeModal()});
 modal.addEventListener('click',e=>{
  if(e.target===modal){if(performance.now()-(window._catchModalAt||0)<1600)return;closeModal();return}
  const c=e.target.closest('[data-close-modal]');
  if(c){e.preventDefault();closeModal();return}
  const t=e.target.closest('[data-tutorial-next]');
  if(t){e.preventDefault();try{tutorial(+t.dataset.tutorialNext)}catch(err){console.error(err);closeModal()}}});
})();
let lastMenuTap=0,lastMenuAct='';
function menuAction(act){const now=Date.now();if(act===lastMenuAct&&now-lastMenuTap<450)return blockedToast('いま同じ画面を開いているところだよ。少し待ってからもう一度押してね');lastMenuTap=now;lastMenuAct=act;
try{audio()}catch(e){}
const fn={gacha:gachaUI,feed:feedUI,dex:dexUI,show:showUI,decor:decorUI,shop:shopUI,manage:manageUI,photo:photoUI,settings:settingsUI}[act];
if(!fn)return blockedToast('このメニューの開き先が見つからなかったよ。画面を再読み込みしてね');try{fn()}catch(e){console.error(e);blockedToast('画面を作る途中でエラーが起きたよ。もう一度押して、直らなければ再読み込みしてね')}}
$('#menu').addEventListener('click',e=>{const b=e.target.closest('#menu button[data-act]');if(!b)return;e.preventDefault();menuAction(b.dataset.act)});
function setArea(id,saveIt=true){if(cur===id)return;cur=id;S.area=cur;spawn();
 if(window.preloadArea)preloadArea(cur);
 const nx=AREAS[areaIndex(cur)+1],pv=AREAS[areaIndex(cur)-1];
 const idle=window.requestIdleCallback||(f=>setTimeout(f,600));
 idle(()=>{if(nx&&window.preloadArea)preloadArea(nx.id);if(pv&&window.preloadArea)preloadArea(pv.id)},{timeout:2500});
 if(saveIt)save();renderHead();setTimeout(()=>{if(cur===id)showVisitorSpeech()},900)}
let _ownedCache=null,_ownedByArea=null,_decorCache=null;
function invalidateOwned(){_ownedCache=null;_ownedByArea=null;_decorCache=null;
 window.__ownedForPreload=S.owned}
const save=()=>{S.last=Date.now();invalidateOwned();
 try{localStorage.setItem('aquarium-save-v1',JSON.stringify(S))}catch(e){}renderHead()};
const ownedList=()=>{if(!_ownedCache)_ownedCache=Object.keys(S.owned)
 .filter(id=>S.owned[id]>0).map(byId).filter(sp=>sp&&!isSeaWhale(sp));return _ownedCache};
const ownedInArea=id=>{if(!_ownedByArea){_ownedByArea={};
  ownedList().forEach(sp=>{(_ownedByArea[sp.area]=_ownedByArea[sp.area]||[]).push(sp)})}
 return _ownedByArea[id]||[]};
const decorInArea=id=>{if(!_decorCache||_decorCache.id!==id)
 _decorCache={id,list:S.decor.filter(d=>d.area===id)};return _decorCache.list};
const capacity=()=>30+S.staff*10+S.decor.length*2,
 totalCount=()=>Object.entries(S.owned).reduce((a,[id,n])=>
  a+(isSeaWhale(byId(id))?0:Math.max(0,+n||0)),0);
let _toastTimer=0;
function toast(t,ms=2600){const e=$('#toast');if(!e)return;e.textContent=t;
 e.classList.remove('reason');e.style.opacity=1;clearTimeout(_toastTimer);
 _toastTimer=setTimeout(()=>e.style.opacity=0,ms)}
function blockedToast(reason){const e=$('#toast');if(!e)return;
 e.textContent='できない理由：'+reason;e.classList.add('reason');
 e.style.opacity=1;clearTimeout(_toastTimer);
 _toastTimer=setTimeout(()=>{e.style.opacity=0;e.classList.remove('reason')},4400)}
const coinText=n=>Math.floor(n).toLocaleString();
function coinShortageReason(cost,label='この操作'){const short=Math.max(1,Math.ceil(cost-S.coins));
 return label+'には'+coinText(cost)+'コイン必要だよ。今は'+coinText(S.coins)+'コインで、あと'+short.toLocaleString()+'コイン足りない。来館者収入やショー報酬で貯めてね'}
function blockedAttrs(reason){return reason?' aria-disabled="true" data-blocked-reason="'+escHtml(reason)+'" title="'+escHtml(reason)+'"':''}
document.addEventListener('click',e=>{
 const b=e.target&&e.target.closest?e.target.closest('button[aria-disabled="true"]'):null;
 if(!b)return;e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
 b.classList.remove('blockedShake');void b.offsetWidth;b.classList.add('blockedShake');
 try{if(navigator.vibrate)navigator.vibrate(25)}catch(err){}
 blockedToast(b.dataset.blockedReason||'条件を満たしていないよ')},true);
let _headSig='';
function renderHead(){const sig=[S.name,Math.floor(S.coins),S.night,S.muted,
 Math.round(S.happy),Math.round(S.water),S.visitors,S.discovered.length,
 totalCount(),capacity(),cur].join('|');
 if(sig===_headSig)return;_headSig=sig; // skip innerHTML churn when unchanged
 $('#nameBtn').innerHTML=realIcon('pencil')+'<span></span>';$('#nameBtn span').textContent=S.name;$('#coins').innerHTML=realIcon('coin')+'<span>'+Math.floor(S.coins).toLocaleString()+'</span>';$('#dayBtn').textContent=S.night?'夜→昼':'昼→夜';$('#soundBtn').innerHTML=realIcon(S.muted?'mute':'sound');
 $('#status').innerHTML=`<span>幸福 ${Math.round(S.happy)}%｜水質 ${Math.round(S.water)}%｜来館 ${S.visitors}</span><span>図鑑 ${S.discovered.length}/143｜${totalCount()}/${capacity()}匹</span>`;
 document.querySelectorAll('#areas button').forEach(b=>b.classList.toggle('on',b.dataset.id===cur||(b.dataset.id==='hotel'&&hotelInside)));}
$('#areas').innerHTML=AREAS.map(a=>`<button data-id="${a.id}">${a.name}</button>`).join('')
 +'<button data-id="hotel">ホテル</button>';
document.querySelectorAll('#areas button').forEach(b=>b.onclick=()=>{
 sfx(520);
 if(b.dataset.id==='hotel'){goHotel();return}
 goArea(b.dataset.id)});
// Hotel button: like the shop button, arrive on the plaza in front of
// the hotel doors facing them, then walk in through the entrance to
// the lobby. Manual walking from the aquarium entrance also works:
// exit to the plaza, follow the brass floor line / signposts west.
function goHotel(){
 if(mode==='walk'&&hotelInside&&hotelFloor===1&&!trip){
  toast('うみかぜホテル ロビー');return}
 const allowSouth=inLagoonArea();
 startAutoPath(-13.7,-12,'ホテルロビー',
  {finalYaw:-Math.PI/2,allowSouthDoor:allowSouth,
   toast:'ホテルロビーへ歩いていくよ。スティックで止まれる',
   arriveToast:'うみかぜホテル ロビーに着いた'})}
// Adaptive quality: start a touch under full DPR (big pixel saving on
// iPhone, near-invisible), step down quickly if draw time runs long,
// recover slowly. __perfLevel also trims particles/detail in helpers.
let qualityDpr=Math.min(devicePixelRatio||1,1.75),drawMsAvg=8,frameCount=0,qualityHold=0;
window.__perfLevel=0;
let viewW=0,viewH=0;
function resize(){const r=cv.parentElement.getBoundingClientRect(),d=qualityDpr;
 viewW=r.width;viewH=r.height;
 safeBottomPx=parseFloat(getComputedStyle(document.documentElement)
  .getPropertyValue('--safe-bottom'))||0;
 const w=Math.max(1,Math.round(r.width*d)),h=Math.max(1,Math.round(r.height*d));
 if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
 ctx.setTransform(d,0,0,d,0,0);
 ctx.imageSmoothingEnabled=true;
 ctx.imageSmoothingQuality=window.__perfLevel>=2?'low':window.__perfLevel===1?'medium':'high'}
addEventListener('resize',resize);addEventListener('orientationchange',()=>setTimeout(resize,120));
let frameMsAvg=16;
function adaptQuality(drawMs,intervalMs){drawMsAvg=drawMsAvg*.88+Math.min(60,drawMs)*.12;
 if(intervalMs>0&&intervalMs<100)frameMsAvg=frameMsAvg*.9+intervalMs*.1;
 if(++frameCount<24||qualityHold>0){qualityHold--;return}
 frameCount=0;
 const maxDpr=Math.min(devicePixelRatio||1,2);
 if((drawMsAvg>13||(frameMsAvg>24&&drawMsAvg>7))&&qualityDpr>1){ // cannot hold 60fps: shed pixels first
  qualityDpr=Math.max(1,qualityDpr-.25);qualityHold=2;
  window.__perfLevel=qualityDpr<=1.25?2:1;resize()}
 else if(drawMsAvg<6.5&&frameMsAvg<19&&qualityDpr<maxDpr){
  qualityDpr=Math.min(maxDpr,qualityDpr+.25);qualityHold=6;
  window.__perfLevel=qualityDpr>=1.6?0:1;resize()}}
// idle income
(function(){const sec=Math.min(8*3600,(Date.now()-(S.last||Date.now()))/1000),gain=Math.round(Math.floor(sec/60)*(14+S.admission/55)*(1+Math.min(.4,S.decor.length*.045))*(.6+.4*(S.happy/100)));if(gain>10){S.coins+=gain;setTimeout(()=>toast('放置収入 +'+gain+'コイン'),600)}})();
function spawn(){invalidateOwned();entities=[];const list=ownedInArea(cur);const a=areaById(cur);
list.forEach((sp,i)=>{const n=Math.min(S.owned[sp.id]||0,MAX_PER_SPECIES);
 // Species-typical layer: bottom dwellers hug the sand, jellyfish drift
 // mid-water, small fish school at one shared depth/heading per species.
 const bottom=['crab','shrimp','lobster','octopus','star','urchin','isopod','cucumber','sponge','tunicate'].includes(sp.type);
 const _dim=tankDim(cur),_hd=creatureDims(sp,sp.land?'land':'water');
 const _halfH=Math.min(.46,sp.size*_hd[1]/(2*_dim.h));
 const _surf=a.land||0;
 const homeY=bottom?1-_halfH-.01:clamp(sp.type==='jelly'?.42+Math.random()*.25:.30+Math.random()*.45,
  _surf+_halfH+.015,Math.max(_surf+_halfH+.015,1-_halfH-.015));
 const schoolDir=Math.random()<.5?-1:1,schoolDepth=.45+Math.random()*.45;
 // golden-ratio spread per species so a full tank does not start as one
 // clump in the middle; each species keeps its own layer/depth band
 const schoolX=.14+((i*.61803)%0.72),homeBand=(hash01(sp.id)-.5)*.16;
 for(let k=0;k<n;k++){const schooling=sp.size<25&&n>1;
  const depthBase=(sp.size>=500||sp.id==='deep-1')?.16+Math.random()*.22
   :sp.size>250?.28+Math.random()*.24
   :sp.size>70?.40+Math.random()*.40:.45+Math.random()*.55;
  const _dir=schooling?schoolDir:(Math.random()<.5?-1:1);
  const _depth=schooling?schoolDepth+(k%3)*.04:depthBase;
  entities.push({sp,x:schooling?schoolX+(k-(n-1)/2)*.035:clamp(schoolX+(k?0.16:-0.05)+(Math.random()-.5)*.08,.06,.94),
   y:clamp(homeY+homeBand+(schooling?(k%2?.018:-.018):0),.06,.97),homeY:clamp(homeY+homeBand,.06,.97),feedUntil:0,feedX:.5,feedY:.5,eatFx:0,
   depth:_depth,depthHome:_depth,
   dir:_dir,ph:Math.random()*9,
   mode:sp.land?'land':'water',landF:sp.land?1:0,landTarget:sp.land?1:0,
   timer:4+Math.random()*8,
   // birds never swim like fish: perch -> low flight -> float -> flight
   birdState:'perch',birdT:0,birdDur:5+Math.random()*7,birdAlt:.37,
   birdFromX:0,birdToX:0,birdFromAlt:.37,birdToAlt:.37,birdNext:'float',
   wingDry:0,flapPh:Math.random()*9,
   // natural-swim state: smoothed velocity, eased turns, burst-and-glide
   // cycle, slow vertical/depth wander, tail-beat phase tied to speed
   vx:0,vy:0,turn:0,turnTo:_dir,turnF:1,pitch:0,
   cruise:.85+Math.random()*.3,glidePh:Math.random()*9,
   wanderT:2+Math.random()*6,targetY:homeY,wagPh:Math.random()*9,
   retract:0,retractTo:0})}});
entities.sort((x,y)=>x.depth-y.depth); // depth is static: sort once, not per frame
bubbles=Array.from({length:cur==='deep'?12:30},()=>({x:Math.random(),y:Math.random(),r:.8+Math.random()*2.6,s:.015+Math.random()*.04}));}
spawn();if(window.preloadArea)preloadArea(cur);
// audio: synth BGM + hall murmur + water + sfx, first tap enables.
// Mix architecture: four buses (bgm / ambience / sfx / crowd) into a
// master with a compressor, so cheers can duck the music instead of
// stacking on top of it and nothing clips when everything plays at once.
let AC,master,bgmBus,ambBus,sfxBus,crowdBus,ambGain,waterGain,ambFilter,waterFilter;
// Place-based ambience: each space has its own murmur / water / BGM
// balance instead of one hall mix everywhere.
function ambientScene(){const cx=lat*1.55,cz=routeZ(pos),night=S.night?.55:1;
 if(mode==='trip'&&trip){
  if(trip.phase==='dive')return{kind:'dive',murmur:0,water:.013,bgm:.16,band:300,low:230};
  if(trip.phase==='boat')return{kind:'boat',murmur:.0012,water:.009,bgm:.32,band:560,low:620};
  if(trip.phase==='shop')return{kind:'townShop',murmur:.006,water:.0006,bgm:.5,band:600,low:380,clink:1};
  if(trip.phase==='car')return{kind:'car',murmur:.0012,water:0,bgm:.30,band:420,low:320};
  if(trip.z>74)return{kind:'beach',murmur:.0022*night,water:.010,bgm:.42,band:700,low:560};
  const evD=trip.event?Math.hypot(trip.x-trip.event.x,trip.z-trip.event.z):99;
  return{kind:'town',murmur:(.010+Math.max(0,1-evD/24)*.008)*night,
   water:.0012,bgm:.48,band:760,low:520}}
 if(mode==='fureai')return{kind:'fureai',murmur:.004,water:.006,bgm:.55,band:520,low:460};
 if(mode==='view')return{kind:'view',murmur:.006*crowdLevel()*night,water:.012,bgm:.8,band:480,low:430};
 const imm=poolImmersion(cx,cz);
 if(imm>.05||lagoonDeckNear())return{kind:'pool',murmur:.004*night,water:.011+.013*imm,bgm:.42,band:620,low:720};
 if(hotelInside&&hotelFloor===4)return{murmur:.0011*night,water:.0014,bgm:.38,band:340,low:300};
 if(hotelInside)return{murmur:.0038*night,water:.0032,bgm:.6,band:390,low:340};
 if(inRestaurant())return{murmur:.0085*night,water:.0038,bgm:.7,band:660,low:380,clink:1};
 if(pos>=SHOP_ENTER_POS)return{murmur:.0055*night,water:.002,bgm:.75,band:560,low:360};
 if(zoneAt(pos).id==='O')return{murmur:.0048*night,water:.0022,bgm:.65,band:720,low:520};
 if(zoneAt(pos).stairs)return{murmur:.0045*crowdLevel()*night,water:.004,bgm:.7,band:440,low:380};
 return{murmur:.0075*crowdLevel()*night,water:.0075,bgm:1,band:500,low:420}}
const BUS_BASE={bgm:.55,amb:.75,sfx:.85,crowd:.9};
const masterLevel=()=>S.muted?0:Math.pow(S.volume,1.6)*.9; // perceptual taper
function applyVolume(){if(!AC||!master)return;
 try{master.gain.setTargetAtTime(masterLevel(),AC.currentTime,.06)}
 catch(e){master.gain.value=masterLevel()}}
function duckAudio(depth=.35,dur=2.2){if(!AC||!bgmBus)return;const t0=AC.currentTime;
 [[bgmBus,BUS_BASE.bgm],[ambBus,BUS_BASE.amb]].forEach(([b,base])=>{try{
  b.gain.cancelScheduledValues(t0);
  b.gain.setTargetAtTime(base*depth,t0,.08);
  b.gain.setTargetAtTime(base,t0+dur,.5)}catch(e){}})}
function audio(){if(AC)return;try{AC=new(window.AudioContext||window.webkitAudioContext)();
 master=AC.createGain();master.gain.value=masterLevel();
 const comp=AC.createDynamicsCompressor();
 comp.threshold.value=-20;comp.knee.value=20;comp.ratio.value=6;
 comp.attack.value=.003;comp.release.value=.25;
 master.connect(comp).connect(AC.destination);
 const mkBus=v=>{const g=AC.createGain();g.gain.value=v;g.connect(master);return g};
 bgmBus=mkBus(BUS_BASE.bgm);ambBus=mkBus(BUS_BASE.amb);
 sfxBus=mkBus(BUS_BASE.sfx);crowdBus=mkBus(BUS_BASE.crowd);
 const notes=[261.6,329.6,392,493.9,392,329.6];let i=0;
 setInterval(()=>{if(!AC||S.muted||document.hidden||showAnim)return;
  // BGM sits well under everything; quieter and sparser at night,
  // and silent during shows so the crowd owns the stadium.
  const f=notes[i++%notes.length],night=S.night,scene=ambientScene();
  const tone=(fr,peak)=>{const o=AC.createOscillator(),g=AC.createGain();
   o.type='sine';o.frequency.value=fr;
   g.gain.setValueAtTime(peak,AC.currentTime);
   g.gain.exponentialRampToValueAtTime(.0001,AC.currentTime+2.4);
   o.connect(g).connect(bgmBus);o.start();o.stop(AC.currentTime+2.5)};
  tone(f,(night?.011:.019)*scene.bgm);
  if(i%4===0)tone(f*1.5,(night?.003:.005)*scene.bgm); // soft fifth, now and then
  if(scene.clink&&Math.random()<.45)softTone(1560+Math.random()*500,.09,.006); // dishes
  if(scene.kind==='town'&&Math.random()<.75)townChatter();
  if(scene.kind==='town'&&Math.random()<.30)distantCarPass();
  if((scene.kind==='beach'||scene.kind==='boat')&&!S.night&&Math.random()<.22)gullCry();
  if(scene.kind==='pool'&&Math.random()<.35)poolLap();
  if(scene.water>.014&&Math.random()<.30)softTone(1180+Math.random()*420,.22,.007); // lagoon chirp
 },2400);
 const len=AC.sampleRate*2,buf=AC.createBuffer(1,len,AC.sampleRate),d=buf.getChannelData(0);
 for(let j=0;j<len;j++)d[j]=(Math.random()*2-1)*.25;
 const src=AC.createBufferSource();src.buffer=buf;src.loop=true;
 const f=AC.createBiquadFilter();f.type='bandpass';f.frequency.value=500;
 ambGain=AC.createGain();ambGain.gain.value=.0075;
 ambFilter=f;src.connect(f).connect(ambGain).connect(ambBus);src.start();
 const wsrc=AC.createBufferSource();wsrc.buffer=buf;wsrc.loop=true;wsrc.playbackRate.value=.42;
 const wf2=AC.createBiquadFilter();wf2.type='lowpass';wf2.frequency.value=420;
 waterGain=AC.createGain();waterGain.gain.value=.0075;
 waterFilter=wf2;wsrc.connect(wf2).connect(waterGain).connect(ambBus);wsrc.start();
 buildPlaceAudio(buf);
 }catch(e){AC=null}}

// ---- Place audio: synthesized (no recordings) continuous layers ----
// Engine / road / wake / underwater / waves / traffic / rain are looped
// WebAudio oscillators + filtered noise whose pitch and level follow
// speed, throttle, depth and distance in updatePlaceAudio(). One-shot
// helpers below cover doors, cranks, bubbles, breaths, gulls, chatter.
let placeAudio=null;
function buildPlaceAudio(whiteBuf){
 // pinkish loop: integrated white noise, far less hissy for water/road
 const len=AC.sampleRate*3,pbuf=AC.createBuffer(1,len,AC.sampleRate),
  pd=pbuf.getChannelData(0);let last=0;
 for(let j=0;j<len;j++){const w=Math.random()*2-1;
  last=(last+.035*w)/1.035;pd[j]=last*3.4}
 const noise=(rate,buf)=>{const n=AC.createBufferSource();
  n.buffer=buf||pbuf;n.loop=true;n.playbackRate.value=rate||1;return n};
 const layer=(src,type,freq,q,bus)=>{
  const flt=AC.createBiquadFilter();flt.type=type;
  flt.frequency.value=freq;flt.Q.value=q||.7;
  const g=AC.createGain();g.gain.value=0;
  src.connect(flt).connect(g).connect(bus||ambBus);src.start();
  return{src,flt,g}};
 const oscLayer=(type,freq,fltType,fltFreq,bus)=>{
  const o=AC.createOscillator();o.type=type;o.frequency.value=freq;
  const flt=AC.createBiquadFilter();flt.type=fltType;
  flt.frequency.value=fltFreq;
  const g=AC.createGain();g.gain.value=0;
  o.connect(flt).connect(g).connect(bus||sfxBus);o.start();
  return{src:o,flt,g}};
 placeAudio={
  buf:pbuf,white:whiteBuf,t:0,stepAcc:0,strokeAcc:0,bubbleT:1.2,
  slapT:2,creakT:4,brakeT:0,bumpT:0,prevSpeed:0,prevPhase:'',
  carOsc:oscLayer('sawtooth',52,'lowpass',380),
  carSub:oscLayer('sine',26,'lowpass',160),
  carExhaust:layer(noise(.7),'bandpass',240,1.1,sfxBus),
  road:layer(noise(1),'bandpass',620,.55),
  wind:layer(noise(.55),'bandpass',480,.45),
  boatOsc:oscLayer('triangle',40,'lowpass',240),
  boatSub:oscLayer('sine',20,'lowpass',120),
  wake:layer(noise(.8),'bandpass',520,.5),
  hull:layer(noise(.38),'lowpass',300,.6),
  dive:layer(noise(.30),'lowpass',340,.5),
  swim:layer(noise(.9),'bandpass',680,.6),
  waves:layer(noise(.45),'lowpass',560,.45),
  traffic:layer(noise(.65),'bandpass',360,.5),
  rain:layer(noise(1.5,whiteBuf),'bandpass',2300,.35),
 };
 // slow swell on the waves so the shore breathes instead of hissing
 const lfo=AC.createOscillator();lfo.frequency.value=.085;
 const lfoG=AC.createGain();lfoG.gain.value=0;
 lfo.connect(lfoG).connect(placeAudio.waves.g.gain);lfo.start();
 placeAudio.waveLfo=lfoG;
}
const _ramp=(param,v,tc)=>{try{
 param.setTargetAtTime(Math.max(0,v),AC.currentTime,tc||.16)}catch(e){}};
function noiseBurst(o){
 if(!AC||S.muted||!placeAudio)return;
 try{const t0=AC.currentTime+(o.delay||0),dur=o.dur||.25;
  const src=AC.createBufferSource();src.buffer=o.white?placeAudio.white:placeAudio.buf;
  src.loop=true;src.playbackRate.value=o.rate||1;
  const flt=AC.createBiquadFilter();flt.type=o.type||'bandpass';
  flt.frequency.setValueAtTime(o.freq||800,t0);
  if(o.slideTo)flt.frequency.exponentialRampToValueAtTime(o.slideTo,t0+dur);
  flt.Q.value=o.q||.8;
  const g=AC.createGain(),peak=o.peak||.03;
  g.gain.setValueAtTime(.0001,t0);
  g.gain.exponentialRampToValueAtTime(peak,t0+(o.attack||.02));
  g.gain.exponentialRampToValueAtTime(.0001,t0+dur);
  let out=g;
  if(o.pan&&AC.createStereoPanner){const pn=AC.createStereoPanner();
   pn.pan.value=clamp(o.pan,-.85,.85);g.connect(pn);out=pn}
  src.connect(flt).connect(g);out.connect(o.bus||sfxBus);
  src.start(t0);src.stop(t0+dur+.05)}catch(e){}}
function toneSlide(o){
 if(!AC||S.muted)return;
 try{const t0=AC.currentTime+(o.delay||0),dur=o.dur||.3;
  const osc=AC.createOscillator();osc.type=o.type||'sine';
  osc.frequency.setValueAtTime(o.from||660,t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30,o.to||o.from||660),t0+dur);
  const flt=AC.createBiquadFilter();flt.type=o.flt||'lowpass';
  flt.frequency.value=o.fltFreq||2400;
  const g=AC.createGain(),peak=o.peak||.02;
  g.gain.setValueAtTime(.0001,t0);
  g.gain.exponentialRampToValueAtTime(peak,t0+(o.attack||.03));
  g.gain.exponentialRampToValueAtTime(.0001,t0+dur);
  let out=g;
  if(o.pan&&AC.createStereoPanner){const pn=AC.createStereoPanner();
   pn.pan.value=clamp(o.pan,-.85,.85);g.connect(pn);out=pn}
  osc.connect(flt).connect(g);out.connect(o.bus||sfxBus);
  osc.start(t0);osc.stop(t0+dur+.05)}catch(e){}}
function carDoorSound(open){
 noiseBurst({dur:.10,freq:open?520:380,type:'lowpass',peak:.05});
 toneSlide({from:open?210:150,to:70,dur:.16,peak:.045});
 noiseBurst({dur:.05,freq:2600,type:'highpass',peak:.012,delay:open?.02:.07,white:true})}
function engineStartSound(boat){
 const n=boat?5:4;
 for(let i=0;i<n;i++){
  toneSlide({from:boat?46:58,to:boat?34:42,dur:.13,peak:.05,delay:i*.16,type:'sawtooth',fltFreq:300});
  noiseBurst({dur:.09,freq:300,type:'lowpass',peak:.028,delay:i*.16})}
 toneSlide({from:boat?38:52,to:boat?58:86,dur:.55,peak:.04,delay:n*.16,
  type:boat?'triangle':'sawtooth',fltFreq:boat?260:420})}
function brakeSqueal(){
 toneSlide({from:2250,to:1650,dur:.38,peak:.0075,attack:.06})}
function tireScrub(strength){
 noiseBurst({dur:.30,freq:1150,slideTo:760,peak:.010+.016*strength,q:2.2,white:true})}
function hullSlap(strength){
 noiseBurst({dur:.22,freq:640,slideTo:300,peak:.014+.03*strength,q:.7});
 noiseBurst({dur:.30,freq:1500,slideTo:700,peak:.006+.012*strength,delay:.03,white:true})}
function boatCreak(){
 toneSlide({from:118+Math.random()*40,to:82,dur:.5,peak:.010,type:'triangle',fltFreq:420})}
function bubbleSound(big){
 const f=520+Math.random()*520;
 toneSlide({from:f,to:f*(1.7+Math.random()*.5),dur:.10+Math.random()*.08,
  peak:big?.020:.011,attack:.012,bus:ambBus})}
function swimStrokeSound(strength){
 noiseBurst({dur:.42,freq:520,slideTo:240,peak:.016+.026*strength,q:.6,bus:ambBus});
 noiseBurst({dur:.30,freq:1300,slideTo:620,peak:.005+.010*strength,delay:.05,white:true,bus:ambBus});
 if(Math.random()<.7)bubbleSound(false)}
function breathSound(out){
 noiseBurst({dur:out?.55:.75,freq:out?900:620,slideTo:out?420:980,
  peak:.030,q:.55,attack:out?.05:.14,white:true})}
function gullCry(){
 const pan=Math.random()*1.4-.7,base=1180+Math.random()*260;
 for(let i=0;i<2;i++)
  toneSlide({from:base,to:base*.72,dur:.34,peak:.011,delay:i*.42,
   type:'triangle',fltFreq:2600,pan,bus:ambBus})}
function townChatter(){
 // a few muffled syllables: formant-filtered voice pitch, no words
 const pan=Math.random()*1.5-.75,base=105+Math.random()*85;
 let at=0;const n=3+Math.floor(Math.random()*3);
 for(let i=0;i<n;i++){const dur=.09+Math.random()*.10;
  toneSlide({from:base*(0.92+Math.random()*.22),to:base*(0.85+Math.random()*.2),
   dur,peak:.0065,delay:at,type:'sawtooth',flt:'bandpass',
   fltFreq:480+Math.random()*520,pan,bus:ambBus});
  at+=dur+.035+Math.random()*.06}}
function distantCarPass(){
 const pan=Math.random()<.5?-1:1;
 noiseBurst({dur:2.6,freq:420,slideTo:210,peak:.020,q:.7,attack:1.0,pan:pan*.7,bus:ambBus});
 toneSlide({from:92,to:64,dur:2.6,peak:.008,attack:1.0,type:'triangle',fltFreq:300,pan:pan*.7,bus:ambBus})}
function poolLap(){
 noiseBurst({dur:.7,freq:760,slideTo:380,peak:.012,q:.55,attack:.22,bus:ambBus})}
function shopBell(){
 toneSlide({from:1960,to:1930,dur:.5,peak:.014,attack:.008});
 toneSlide({from:2940,to:2900,dur:.34,peak:.007,attack:.008,delay:.02})}
function updatePlaceAudio(dt){
 if(!AC||!placeAudio)return;
 const P=placeAudio;P.t+=dt;
 if(P.t<.08)return;const step=P.t;P.t=0;
 const scene=ambientScene(),t0=AC.currentTime;
 const quiet=document.hidden||S.muted;
 if(ambGain)_ramp(ambGain.gain,quiet?0:scene.murmur,.35);
 if(waterGain)_ramp(waterGain.gain,quiet?0:scene.water,.35);
 if(ambFilter)_ramp(ambFilter.frequency,scene.band,.4);
 if(waterFilter)_ramp(waterFilter.frequency,scene.low,.4);
 const T={car:0,carF:52,road:0,roadF:620,wind:0,boat:0,boatF:40,
  wake:0,wakeF:520,hull:0,dive:0,diveF:340,swim:0,waves:0,waveLfo:0,
  traffic:0,rain:0};
 if(!quiet&&mode==='trip'&&trip){
  const spd=Math.abs(trip.speed||0);
  if(weather.kind==='rain')
   T.rain=.020*weather.f*(trip.phase==='car'?.65:1);
  if(trip.phase==='car'){
   const thr=clamp(driveInput.throttleF,-1,1);
   const spdK=clamp(spd/12.5,0,1);
   // pitch climbs through loose gear bands, lifts with the pedal,
   // and settles to a puttering idle at a standstill
   const gearF=(spdK*3)%1;
   T.carF=46+gearF*34+spdK*16+Math.max(0,thr)*17
    +Math.sin(t0*23)*1.6*(1-spdK);
   T.car=.030+Math.max(0,thr)*.030+spdK*.018;
   T.road=Math.pow(spdK,1.35)*.052;T.roadF=520+spdK*980;
   T.wind=Math.pow(spdK,2)*.030;
   P.brakeT-=step;
   if(driveInput.brake&&trip.speed>4.2&&P.brakeT<=0){
    P.brakeT=1.6;brakeSqueal()}
   if(Math.abs(driveInput.wheel)>1.35&&spd>4.5&&Math.random()<step*2.2)
    tireScrub(clamp(spd/12.5,0,1));
  }else if(trip.phase==='boat'){
   const spdK=clamp(spd/10.5,0,1);
   const thr=joy.active?clamp(-joy.y,-1,1):0;
   T.boatF=36+spdK*34+Math.max(0,thr)*9+Math.sin(t0*7)*1.2;
   T.boat=.030+spdK*.026+Math.max(0,thr)*.012;
   T.wake=Math.pow(spdK,1.5)*.062;T.wakeF=420+spdK*620;
   T.hull=.010+spdK*.020;T.wind=spdK*spdK*.020;
   T.waves=.010*(1-spdK*.5);T.waveLfo=.004;
   P.slapT-=step*(0.35+spdK*1.8);
   if(P.slapT<=0){P.slapT=.8+Math.random()*1.6;
    hullSlap(.25+spdK*.75)}
   P.creakT-=step;
   if(spd<.6&&P.creakT<=0){P.creakT=3.5+Math.random()*4;boatCreak()}
  }else if(trip.phase==='dive'){
   const swimSpd=Math.hypot(trip.swimVx||0,trip.swimVz||0);
   const swimK=clamp(swimSpd/3.7,0,1);
   T.dive=.040+clamp(trip.depth,0,7.5)*.0022;
   T.diveF=430-clamp(trip.depth,0,7.5)*26;
   T.swim=swimK*.038;
   P.strokeAcc+=swimSpd*step;
   if(P.strokeAcc>1.55){P.strokeAcc=0;swimStrokeSound(.35+swimK*.65)}
   P.bubbleT-=step*(0.7+swimK);
   if(P.bubbleT<=0){P.bubbleT=.7+Math.random()*1.5;bubbleSound(Math.random()<.25)}
   if(trip.air<12&&Math.random()<step*.8)breathSound(true);
  }else if(trip.phase==='shore'){
   if(trip.z>74){ // beach: waves swell with the shore, wind over sand
    const near=clamp((trip.z-72)/12,0,1);
    T.waves=.012+near*.020;T.waveLfo=.006+near*.009;
    T.wind=.006+(weather.wind||.25)*.010;
   }else{ // town: traffic bed follows the nearest passing car
    let nd=1e9;
    for(const n of trip.npc||[])
     nd=Math.min(nd,Math.hypot(n.x-trip.x,n.z-trip.z));
    T.traffic=clamp(1-nd/46,0,1)*.026;
    T.wind=(weather.wind||.25)*.005;
   }
  }else if(trip.phase==='shop'){
   T.traffic=.004; // muffled street through the shopfront
  }
 }else if(!quiet&&mode==='walk'){
  const imm=poolImmersion(lat*1.55,routeZ(pos));
  if(imm>.05||lagoonDeckNear()){
   T.waves=.006+imm*.010;T.waveLfo=.003+imm*.004;
  }
 }
 _ramp(P.carOsc.g.gain,T.car,.12);
 _ramp(P.carOsc.src.frequency,T.carF,.09);
 _ramp(P.carOsc.flt.frequency,320+T.carF*7,.15);
 _ramp(P.carSub.g.gain,T.car*.85,.12);
 _ramp(P.carSub.src.frequency,T.carF/2,.09);
 _ramp(P.carExhaust.g.gain,T.car*.55,.12);
 _ramp(P.carExhaust.flt.frequency,T.carF*4.4,.12);
 _ramp(P.road.g.gain,T.road,.18);_ramp(P.road.flt.frequency,T.roadF,.2);
 _ramp(P.wind.g.gain,T.wind,.3);
 _ramp(P.boatOsc.g.gain,T.boat,.16);
 _ramp(P.boatOsc.src.frequency,T.boatF,.12);
 _ramp(P.boatSub.g.gain,T.boat*.9,.16);
 _ramp(P.boatSub.src.frequency,T.boatF/2,.12);
 _ramp(P.wake.g.gain,T.wake,.22);_ramp(P.wake.flt.frequency,T.wakeF,.22);
 _ramp(P.hull.g.gain,T.hull,.25);
 _ramp(P.dive.g.gain,T.dive,.3);_ramp(P.dive.flt.frequency,T.diveF,.3);
 _ramp(P.swim.g.gain,T.swim,.18);
 _ramp(P.waves.g.gain,T.waves,.5);_ramp(P.waveLfo.gain,T.waveLfo,.5);
 _ramp(P.traffic.g.gain,T.traffic,.3);
 _ramp(P.rain.g.gain,T.rain,.4);
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden&&AC&&placeAudio){
  // draw() stops while hidden, so silence the loops explicitly
  const P=placeAudio;
  [P.carOsc,P.carSub,P.carExhaust,P.road,P.wind,P.boatOsc,P.boatSub,
   P.wake,P.hull,P.dive,P.swim,P.waves,P.traffic,P.rain]
   .forEach(l=>_ramp(l.g.gain,0,.08));
  _ramp(P.waveLfo.gain,0,.08);
  if(ambGain)_ramp(ambGain.gain,0,.08);
  if(waterGain)_ramp(waterGain.gain,0,.08);
 }});

addEventListener('pointerdown',()=>{try{audio();if(AC&&AC.state==='suspended')AC.resume()}catch(e){}},{once:false});
function sfx(fr=660,dur=.15){if(!AC||S.muted)return;const o=AC.createOscillator(),g=AC.createGain();o.frequency.value=fr;g.gain.setValueAtTime(.04,AC.currentTime);g.gain.exponentialRampToValueAtTime(.0001,AC.currentTime+dur);o.connect(g).connect(sfxBus||master);o.start();o.stop(AC.currentTime+dur)}
function softTone(fr=880,dur=.2,peak=.008){if(!AC||S.muted)return;try{
 const o=AC.createOscillator(),g=AC.createGain();o.type='sine';o.frequency.value=fr;
 g.gain.setValueAtTime(peak,AC.currentTime);
 g.gain.exponentialRampToValueAtTime(.0001,AC.currentTime+dur);
 o.connect(g).connect(ambBus||master);o.start();o.stop(AC.currentTime+dur)}catch(e){}}
function cheer(){[523,659,784,1046].forEach((f,i)=>setTimeout(()=>sfx(f,.35),i*130))}
// drawing helpers
function rr(x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r)}
// Fit sign text inside its board: measure at the intended size and only
// scale down when the line would cross the frame (boards themselves are
// sized/split so this is a safety net, not the whole fix).
function fitFontPx(text,maxW,base,weight,family){
 let size=Math.max(1,base);const wgt=weight||'700',fam=family||'sans-serif';
 ctx.font=wgt+' '+size+'px '+fam;
 const tw=ctx.measureText(text).width;
 if(tw>maxW&&tw>0)size=Math.max(1,base*maxW/tw);
 ctx.font=wgt+' '+size+'px '+fam;return size}
function fittedText(text,x,y,maxW,base,weight,family){
 fitFontPx(text,maxW,base,weight,family);ctx.fillText(text,x,y)}
let _glowCv=null;
function drawGlow(x,y,r,alpha){ // cached radial glow: no gradient alloc per light/frame
 if(!_glowCv){_glowCv=document.createElement('canvas');_glowCv.width=_glowCv.height=128;
  const g=_glowCv.getContext('2d'),gr=g.createRadialGradient(64,64,2,64,64,64);
  gr.addColorStop(0,'rgba(255,220,160,.55)');gr.addColorStop(1,'rgba(255,220,160,0)');
  g.fillStyle=gr;g.fillRect(0,0,128,128)}
 const pa=ctx.globalAlpha;ctx.globalAlpha=alpha;ctx.drawImage(_glowCv,x-r,y-r,r*2,r*2);ctx.globalAlpha=pa}
function gaitKindOf(sp){
 if(sp.type==='penguin')return 'penguin';
 if(sp.type==='seal')return 'seal';
 return 'quad'}
function gaitStrideCm(sp){ // one full gait cycle, in cm travelled
 const k=gaitKindOf(sp);
 return Math.max(14,sp.size*(k==='penguin'?.62:k==='seal'?.55:.78))}
function fishShape(e,w,h,t){if(window.drawPhotoSprite&&drawPhotoSprite(e,w,h,t))return;const sp=e.sp,p=palette(sp),depth=e.depth||.75;
ctx.save();ctx.scale(e.dir,1);const wf=wagFreq(sp,e.mode),wp=e.wagPh!=null?e.wagPh:t*wf+e.ph,wag=Math.sin(wp),wag2=Math.sin(wp-1.1);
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
if(sp.type==='penguin'){const swim=e.mode==='water';ctx.rotate(swim?-.12:Math.sin(t*3.0+e.ph)*.04);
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
 if(!swim){ctx.fillStyle='#e8871e';
  const pf1=Math.sin(e.gaitPh||0)*(e.gaitAmp||0),pf2=Math.sin((e.gaitPh||0)+Math.PI)*(e.gaitAmp||0);
  ctx.beginPath();
  ctx.ellipse(-w*.20+pf2*w*.16,h*.62-Math.max(0,-pf2)*h*.05,w*.20,h*.055,0,0,7);
  ctx.ellipse(w*.18+pf1*w*.16,h*.62-Math.max(0,-pf1)*h*.05,w*.20,h*.055,0,0,7);
  ctx.fill()}}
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
  const cs1=Math.sin(e.gaitPh||0)*(e.gaitAmp||0),cs2=Math.sin((e.gaitPh||0)+Math.PI)*(e.gaitAmp||0);
  rr(-w*.38+cs2*w*.09,h*.28-Math.max(0,-cs2)*h*.06,w*.13,h*.42,5);ctx.fill();
  rr(w*.22+cs1*w*.09,h*.28-Math.max(0,-cs1)*h*.06,w*.13,h*.42,5);ctx.fill();
  ctx.fillStyle='rgba(0,0,0,.25)';
  ctx.fillRect(-w*.38+cs2*w*.09,h*.62-Math.max(0,-cs2)*h*.06,w*.13,h*.08);
  ctx.fillRect(w*.22+cs1*w*.09,h*.62-Math.max(0,-cs1)*h*.06,w*.13,h*.08)}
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
else if(sp.type==='jelly'){const pulse=1+Math.sin(t*1.25+e.ph)*.06;ctx.scale(pulse,2-pulse>0?1/Math.sqrt(pulse):1);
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
else if(sp.type==='garden_eel'){const sway=Math.sin(t*.85+e.ph)*w*.14;
 const g=ctx.createLinearGradient(-w*.1,0,w*.1,0);g.addColorStop(0,depthTint(p.top,depth));g.addColorStop(.5,depthTint(p.belly,depth));g.addColorStop(1,depthTint(p.top,depth));
 ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(-w*.09,0);ctx.quadraticCurveTo(-w*.10+sway*.4,-h*.55,sway-w*.07,-h*.92);
 ctx.quadraticCurveTo(sway,-h*1.0,sway+w*.09,-h*.92);ctx.quadraticCurveTo(w*.10+sway*.4,-h*.5,w*.09,0);ctx.closePath();ctx.fill();
 ctx.fillStyle='rgba(120,84,40,.75)';[-.68,-.42,-.18].forEach(fy=>ctx.fillRect(-w*.085+sway*Math.abs(fy),h*fy,w*.17,h*.055));
 eye(sway+w*.025,-h*.86,Math.max(1.8,h*.035))}
else if(sp.type==='ray'){const flap=Math.sin(t*1.15+e.ph)*h*.28;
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
  ctx.quadraticCurveTo(w*.48,-h*.86,w*.72,-h*.72+Math.sin(t*1.5+e.ph)*2.4);ctx.stroke();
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
 else if(sp.type==='bird'){
  // perch / float / fly -- wings, legs and tail, never a fish wag
  const pose=e.birdPose||'perch';
  const flap=pose==='fly'?Math.sin(e.flapPh!=null?e.flapPh:t*9.5+e.ph):0;
  const spread=pose==='fly'?.55+.45*flap:(e.wingDry||0);
  if(spread>.03){ctx.fillStyle=depthTint(p.fin,depth);
   ctx.beginPath();ctx.moveTo(-w*.05,-h*.08);
   ctx.quadraticCurveTo(-w*.55,-h*(.10+.62*spread),
    -w*(.55+.45*spread),-h*(.02+.30*spread));
   ctx.quadraticCurveTo(-w*.40,h*.16,-w*.02,h*.20);
   ctx.closePath();ctx.fill();
   if(pose!=='fly'){ctx.beginPath();ctx.moveTo(w*.12,-h*.06);
    ctx.quadraticCurveTo(w*.55,-h*.02,w*(.45+.45*spread),h*.10);
    ctx.quadraticCurveTo(w*.35,h*.24,w*.10,h*.20);
    ctx.closePath();ctx.fill()}}
  // tail feathers trailing behind
  ctx.fillStyle=depthTint(p.top,depth);ctx.beginPath();
  ctx.moveTo(-w*.42,h*.08);ctx.lineTo(-w*.86,h*.34);
  ctx.lineTo(-w*.78,h*.44);ctx.lineTo(-w*.34,h*.26);
  ctx.closePath();ctx.fill();
  ctx.fillStyle=grad;ctx.beginPath();ctx.ellipse(0,0,w*.54,h*.38,-.12,0,7);ctx.fill();
  ctx.save();ctx.beginPath();ctx.ellipse(0,0,w*.54,h*.38,-.12,0,7);ctx.clip();fur(w,h*.8,p,30);ctx.restore();
  if(pose==='perch'){ctx.strokeStyle='#2c343c';ctx.lineWidth=Math.max(2,h*.045);
   ctx.lineCap='round';
   [[-.08],[.16]].forEach(([lx])=>{ctx.beginPath();
    ctx.moveTo(w*lx,h*.30);ctx.lineTo(w*lx,h*.52);
    ctx.lineTo(w*(lx+.14),h*.54);ctx.stroke()})}
  ctx.fillStyle=grad;ctx.beginPath();ctx.arc(w*.52,-h*.34,h*.25,0,7);ctx.fill();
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
 finShape(w*.16,hh*.18,w*.42,hh*.34,.72+Math.sin(t*2.2+e.ph)*.24,depthTint(p.fin,depth),.58);
 if(sp.type==='whale'||sp.type==='dolphin'||sp.type==='orca')
  finShape(-w*.42,hh*.30,w*.40,hh*.30,2.65+wag*.18,depthTint(p.top,depth),.92);
}
ctx.restore()}

let lastT=0;
const lerp=(x,y,f)=>x+(y-x)*f, clamp01=v=>Math.max(0,Math.min(1,v));
// Footsteps: heel thump + shoe noise. Stairs sound hollower and alternate
// pitch left/right; the landing and polished hall floor differ again.
let stepSide=1, noiseBuf=null;
function footstep(loud,onStairs,onLanding,surface){
 if(!AC||S.muted)return;stepSide*=-1;
 try{const t0=AC.currentTime;
  if(!noiseBuf){noiseBuf=AC.createBuffer(1,AC.sampleRate*.14,AC.sampleRate);
   const d=noiseBuf.getChannelData(0);
   for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,1.6)}
  const wet=surface==='water'||surface==='pool'||surface==='shallow';
  const src=AC.createBufferSource();src.buffer=noiseBuf;
  src.playbackRate.value=surface==='sand'?.62:wet?.8:1;
  const bp=AC.createBiquadFilter();bp.type='bandpass';
  bp.Q.value=onStairs?.8:surface==='pier'?.55:1.15;
  bp.frequency.value=(wet?840:surface==='sand'?560:surface==='deck'?980
   :surface==='pier'?430:surface==='asphalt'?760
   :surface==='carpet'?420:surface==='wood'?720:surface==='marble'?1150
   :onStairs?520:onLanding?760:980)*(stepSide>0?1:.88);
  const ng=AC.createGain();
  ng.gain.setValueAtTime(surface==='carpet'||surface==='sand'?.024
   :wet?.046:.055,t0);
  ng.gain.exponentialRampToValueAtTime(.0001,t0+
   (wet?.26:surface==='sand'?.17:onStairs||surface==='pier'?.18:.10));
  src.connect(bp).connect(ng).connect(sfxBus||master);src.start(t0);src.stop(t0+.30);
  const o=AC.createOscillator(),g=AC.createGain();o.type='sine';
  o.frequency.setValueAtTime((surface==='pier'?104:onStairs?118:92)*(stepSide>0?1:.94),t0);
  o.frequency.exponentialRampToValueAtTime(46,t0+.10);
  g.gain.setValueAtTime(surface==='carpet'||surface==='sand'||wet?.010
   :(loud?.042:.027),t0);
  g.gain.exponentialRampToValueAtTime(.0001,t0+.12);
  o.connect(g).connect(sfxBus||master);o.start(t0);o.stop(t0+.13);
  // the second half of the step: sand scuffs, water sloshes back,
  // a wet deck squeaks faintly under the sole
  if(surface==='sand')
   noiseBurst({dur:.16,freq:1500,slideTo:800,peak:.010,q:.7,delay:.045,white:true});
  else if(wet){
   noiseBurst({dur:.34,freq:1050,slideTo:420,peak:surface==='pool'?.030:.022,
    q:.6,delay:.05,white:true});
   noiseBurst({dur:.22,freq:620,slideTo:330,peak:.014,q:.6,delay:.17})}
  else if(surface==='deck')
   noiseBurst({dur:.20,freq:880,slideTo:520,peak:.012,q:.6,delay:.04,white:true});
 }catch(e){}}
// Walking only (no running). Joystick up = forward along the corridor,
// left/right = step toward the tank on that side; how far you push the
// stick only eases the walking pace up to a stroll. In frontal view the
// stick moves you to/from the glass.
function updateMovement(dt){
 if(!isFinite(yawTarget))yawTarget=0;if(!isFinite(yaw))yaw=yawTarget;
 if(!isFinite(pitchTarget))pitchTarget=0;if(!isFinite(pitch))pitch=pitchTarget;
 if(!isFinite(approachTarget))approachTarget=.25;if(!isFinite(approach))approach=approachTarget;
 if(!isFinite(pos))pos=0;if(!isFinite(lat))lat=0;
 sitF+= ((sitting?1:0)-sitF)*Math.min(1,dt*3.2);
 sleepF+= ((sleeping?1:0)-sleepF)*Math.min(1,dt*2.4);
 if(sleeping&&sleepBed){ // settle onto the bed, head on the pillow
  pos+=(routeZInv(sleepBed.z)-pos)*Math.min(1,dt*2.6);
  lat+=(sleepBed.x/1.55-lat)*Math.min(1,dt*2.6);
  if(joy.mag>.55||keys.size)wakeUp()} // push any direction to get up
 if(sitting&&sitBench){ // glide onto the seat, then rest
  pos+=(routeZInv(sitBench.z)-pos)*Math.min(1,dt*2.6);
  const seatLat=sitBench.x/1.55;
  lat+=(seatLat-lat)*Math.min(1,dt*2.6);
  if(joy.mag>.55||keys.size)standUp(); // push any direction to stand
 }
 let ix=joy.x, iy=joy.y;
 if(keys.has('arrowleft')||keys.has('a'))ix-=1;
 if(keys.has('arrowright')||keys.has('d'))ix+=1;
 if(keys.has('arrowup')||keys.has('w'))iy-=1;
 if(keys.has('arrowdown')||keys.has('s'))iy+=1;
 const mag=(sitting||sleeping)?0:Math.pow(Math.min(1,Math.hypot(ix,iy)),1.25); // fine control near centre
 if(mag>0){const h=Math.hypot(ix,iy);ix/=h;iy/=h;if(mode==='walk')cancelAutoPath()}
 const accel=Math.min(1,dt*6);
 if(mode==='trip'&&trip){updateTrip(dt,ix,iy)}
 else if(mode==='fureai'&&fureai){
  const fwd=-iy,strafe=ix;
  // walking together is capped at the animal's own comfortable pace,
  // eased in/out so neither of you lurches when the stick moves
  const animalSpd=clamp(fureai.sp.size/100*creaturePace(fureai.sp,'land')*3,.38,.95);
  const spd=(fureai.together?animalSpd:.95)*mag;
  const accelLim=(fureai.together?1.15:2.6)*dt;
  fureai.speedCur=(fureai.speedCur||0)+
   clamp(spd-(fureai.speedCur||0),-accelLim,accelLim);
  fureai.moving=mag;fureai.speed=fureai.speedCur;
  if(fureai.together){
   // heading turns gradually (a wide, slow turn for a big animal),
   // never an instant flip; it only sets off once mostly turned
   const wantHead=fwd<-.12?Math.PI:0;
   let dh=wantHead-(fureai.heading||0);
   while(dh>Math.PI)dh-=Math.PI*2;while(dh<-Math.PI)dh+=Math.PI*2;
   const turnRate=clamp(2.6-fureai.sp.size/160,.85,2.2);
   fureai.heading=(fureai.heading||0)+
    clamp(dh,-turnRate*dt,turnRate*dt);
   fureai.turning=Math.abs(dh)>.35?1:0;
   const aligned=Math.max(0,Math.cos(dh));
   const moveSpd=fureai.speedCur*aligned;
   const moveSign=Math.cos(fureai.heading)>=0?1:-1;
   fureai.dir=moveSign;
   fureai.walk+=fwd*fureai.speedCur*dt;      // path seams: your steps
   fureai.gaitDist=(fureai.gaitDist||0)+moveSpd*dt; // animal's own steps
   fureai.moveSpd=moveSpd;
   // beside you, sized to the animal: shoulder gap from its real body
   // width, head a little ahead so you can see its face; strafing
   // toward it makes it step aside, strafing away it follows closer
   const slot=fureaiTogetherSlot();
   const tDist=slot.dist-fwd*.07, tSide=slot.side+strafe*.20;
   // spring with velocity: the animal lags a touch, then settles,
   // instead of being glued to a fixed offset
   const k=6.5,c=4.4;
   fureai.velD=((fureai.velD||0)+((tDist-fureai.dist)*k-(fureai.velD||0)*c)*dt);
   fureai.velS=((fureai.velS||0)+((tSide-fureai.side)*k-(fureai.velS||0)*c)*dt);
   fureai.dist+=fureai.velD*dt;fureai.side+=fureai.velS*dt;
  }else{
   fureai.heading=0;fureai.turning=0;fureai.moveSpd=0;
   fureai.velD=0;fureai.velS=0;
   // heading-relative: push up to walk where you are looking
   const cy2=Math.cos(yaw),sy2=Math.sin(yaw);
   const mvD=fwd*cy2-strafe*sy2,mvS=fwd*sy2+strafe*cy2;
   fureai.dist=clamp(fureai.dist-mvD*fureai.speedCur*dt,-.6,5.5);
   fureai.side=clamp(fureai.side-mvS*fureai.speedCur*dt,-2.6,2.6);
   // you cannot walk through the animal: stop at its body surface
   const minC=fureaiMinDist(),d0=Math.hypot(fureai.dist,fureai.side);
   if(d0<minC&&d0>0){fureai.dist*=minC/d0;fureai.side*=minC/d0}
   fureai.walk+=fwd*fureai.speedCur*dt*.35;
  }
  speedNorm=mag;
 }else if(mode==='walk'){
  const onStairs=zoneAt(pos).stairs;
  // Joystick is heading-relative in every direction: push up to walk
  // where you are looking (at a side tank, up the stairs, back out to
  // the plaza), push sideways to step along the glass / across the
  // treads. Speeds are physical metres/second, the same in every
  // direction (brisk walk, still no running); stairs are slower and
  // there is NO drift back to the centre -- you may climb either side,
  // pause on the landing, or cross from one handrail to the other.
  const fwd=-iy, strafe=ix;
  const [routeIn,latIn]=walkInputVector(fwd,strafe,yaw);
  const wading=poolImmersion(lat*1.55,routeZ(pos));
  const walkSpeed=(onStairs?(routeIn>.2?1.35:1.55):2.05)*(1-.55*wading);
  let dzM=routeIn*walkSpeed*mag, dlM=latIn*walkSpeed*mag;
  if(autoPath){
   const cx0=lat*1.55,cz0=routeZ(pos);
   // elevator portal: after the lift teleports us, skip entry/other-floor pts
   while(autoPath&&autoPath.i<autoPath.pts.length&&
    (autoPath.pts[autoPath.i].portal&&hotelFloor!==autoPath.pts[autoPath.i].f||
     autoPath.pts[autoPath.i].f!==hotelFloor&&
     !(autoPath.pts[autoPath.i].f===4&&cx0>=-11.4)))
    autoPath.i++;
   if(!autoPath||autoPath.i>=autoPath.pts.length){arriveAutoPath();dzM=0;dlM=0}
   else{
    let wp=autoPath.pts[autoPath.i];
    let dxw=wp.x-cx0,dzw=wp.z-cz0,dw=Math.hypot(dxw,dzw);
    const last=autoPath.i===autoPath.pts.length-1;
    if(dw<(last?.14:wp.portal?.30:.24)){
     autoPath.i++;
     if(autoPath.i>=autoPath.pts.length){arriveAutoPath();dzM=0;dlM=0;wp=null}
     else{wp=autoPath.pts[autoPath.i];dxw=wp.x-cx0;dzw=wp.z-cz0;
      dw=Math.hypot(dxw,dzw)}}
    if(wp&&autoPath){
     const remain=Math.hypot(autoPath.dx-cx0,autoPath.dz-cz0);
     let spd=onStairs?1.35:2.0;
     spd*=1-.45*wading;
     if(remain<1.1)spd=Math.min(spd,.75+remain*.75);
     if(dw>.001){dzM=dzw/dw*spd;dlM=dxw/dw*spd;
      yawTarget=Math.atan2(dxw,dzw)}
     // stuck detection: replan twice, then stop with a clear reason
     autoPath.stuckT+=dt;
     if(autoPath.stuckT>1.25){
      const moved=Math.hypot(cx0-autoPath.lastX,cz0-autoPath.lastZ);
      autoPath.stuckT=0;autoPath.lastX=cx0;autoPath.lastZ=cz0;
      if(moved<.12&&remain>.35){
       if(autoPath.replans<2){
        const ap=autoPath;
        const pts=findAutoPath(cx0,cz0,hotelFloor===4&&cx0<-11.4?4:1,
         ap.dx,ap.dz,1,ap.allowSouthDoor);
        if(pts&&pts.length){ap.pts=pts;ap.i=0;ap.replans++}
        else{cancelAutoPath();dzM=0;dlM=0;
         blockedToast(ap.label+'までの経路が途中でふさがってしまったよ。少し場所を変えてから、もう一度押してね')}}
       else{const label=autoPath.label;cancelAutoPath();dzM=0;dlM=0;
        blockedToast(label+'まで歩く途中で引っかかってしまったよ。手動で少し動いてから、もう一度押してね')}}}}}}
  const deriv=routeDeriv(pos);
  // Fast, honest tracking: velocity follows the stick within a frame or
  // two, and reversing the stick brakes first instead of drifting on in
  // the old direction (the "push up, go backward" feeling).
  const blend=(cur,tgt)=>{const k=(tgt===0||Math.sign(tgt)!==Math.sign(cur)&&cur!==0)
   ?Math.min(1,dt*14):Math.min(1,dt*10);return cur+(tgt-cur)*k};
  velZ=blend(velZ,dzM/deriv);velLat=blend(velLat,dlM/1.55);
  // integrate in <=3.5cm steps with collision each step: one big frame
  // step used to jump into door frames and stick there
  const stepM=Math.hypot(velZ*deriv,velLat*1.55)*dt;
  const sub=Math.max(1,Math.min(5,Math.ceil(stepM/.035)));
  for(let si=0;si<sub;si++){
   pos=clamp(pos+velZ*dt/sub,ROUTE_MIN,ROUTE_MAX);
   lat+=velLat*dt/sub;
   if(!sleeping&&!(sitting&&sitBench&&(sitBench.balcony||sitBench.manpuku)))applyWalkCollision();
   else lat=clamp(lat,latMinAt(pos),latMaxAt(pos))} // on the bed / balcony seat: no push-out
  const hX=lat*1.55,hZ=routeZ(pos);
  // Hotel footprint only: the lagoon pool/deck south of the lobby
  // (z>-6.85, same x range) is OUTDOORS. Treating every x<-12.05 as
  // "inside the hotel" made entering the pool switch to the lobby
  // renderer from a camera south of the lobby, so nothing was visible.
  const inHotel=hX<-12.05&&hX>-22.2&&hZ<-6.85&&hZ>-17.4;
  if(inHotel&&!hotelInside){hotelInside=true;
   toast(hotelFloor===4?'4階・412号室':'うみかぜホテル ロビー')}
  if(!inHotel)hotelInside=false;
  const immNow=poolImmersion(hX,hZ);
  if(immNow>.45&&!inLagoon){inLagoon=true;
   try{splashSound(false)}catch(e){}sfx(392,.25);
   toast('ドルフィンラグーンに入った。ホテル入口は北側の扉',3600)}
  if(immNow<.08&&inLagoon){inLagoon=false;
   noiseBurst({dur:.5,freq:1200,slideTo:500,peak:.016,q:.6,white:true});
   toast('プールから上がった')}
  if(!(hZ<-16.55&&hX>-14.75&&hX<-13.05))liftArm=true;
  if(liftArm&&hX<-12.05&&hZ<-16.55&&hX>-14.75&&hX<-13.05){ // step into the elevator
   liftArm=false;hotelFloor=hotelFloor===4?1:4;
   pos=routeZInv(-15.55);lat=-13.0/1.55;velZ=0;velLat=0;yawTarget=0;pitchTarget=0;
   sfx(880,.3);toast(hotelFloor===4?'4階・412号室へ':'ロビーへ戻った')}
  if(pos<=ROUTE_MIN||pos>=ROUTE_MAX)velZ=0;
  walkX=pos;
  speedNorm=clamp(Math.hypot(velZ*deriv,velLat*1.55)/2.05,0,1);
  // nearest tank along the route (not by index: bends/stairs sit between)
  let ni=0,nd=1e9;AREA_POS.forEach((p,i)=>{const d=Math.abs(pos-p);if(d<nd){nd=d;ni=i}});
  if(AREAS[ni].id!==cur&&nd<.62)setArea(AREAS[ni].id);
  // crossing a corner / stairs: head turns, sign toast, new space opens
  const z=zoneAt(pos);
  if(z.id!==lastZoneId){const prev=ZONES.find(x=>x.id===lastZoneId);
   turnYaw=(z.id==='S'||prev&&prev.id==='S'||z.id==='O'||prev&&prev.id==='O')?0:(prev&&prev.turn?prev.turn*.9:-.9);
   lastZoneId=z.id;
   zoneToastAt=performance.now()}
 }else if(showAnim){speedNorm=0;velA=0; // shows are watch + hype only
 }else{
  const da=-iy*.42*mag;
  velA+=(da-velA)*accel;
  if(mag>0){approach=clamp01(approach+velA*dt);approachTarget=approach}
  if(ix)yawTarget=wrapYaw(yawTarget+ix*dt*1.9);
  speedNorm=clamp(Math.abs(velA)/.42,0,1);
 }
 walking=speedNorm;
 if(mode!=='trip'&&speedNorm>.04){const onSt=mode==='walk'&&zoneAt(pos).stairs;
  stepPhase+=dt*(onSt?6.4:7.6)*(.45+speedNorm);
  const step=Math.floor(stepPhase/Math.PI);
  if(step!==lastStep){lastStep=step;
   const sd=stairFrac(pos)*STAIR_RUN;
   const cx2=lat*1.55,cz2=routeZ(pos);
   const surface=poolImmersion(cx2,cz2)>.05?'pool'
    :lagoonDeckNear()?'deck'
    :hotelInside?(hotelFloor===4?'carpet':'marble')
    :inRestaurant()||pos>=SHOP_ENTER_POS?'wood'
    :zoneAt(pos).id==='O'?'stone':'hall';
   footstep(false,onSt,onSt&&sd>2.34&&sd<3.33,surface)}}
 if((updateMovement._f=(updateMovement._f||0)+1)%4===0||sitting||sleeping){syncSitBtn();syncShopBar();syncContextBtn()}
 yaw=wrapYaw(yaw+wrapYaw(yawTarget-yaw)*Math.min(1,dt*9));
 pitch+=(pitchTarget-pitch)*Math.min(1,dt*8);
 turnYaw*=Math.pow(.22,dt); // corner turn settles into the new corridor
}
function enterView(areaId){if(trip)exitTripToPlaza(false);cancelAutoPath();if(sleeping)wakeUp();if(sitting)standUp();mode='view';syncShopBar();setArea(areaId);walkX=AREA_POS[areaIndex(areaId)];
 approach=.06;approachTarget=.5;yawTarget=0;pitchTarget=0;viewTrans=1;pendingTank=null;
 const bb=$('#backBtn');if(bb)bb.hidden=false;const sb=$('#sitBtn');if(sb)sb.hidden=true;
 sfx(660)}
function exitView(){cancelAutoPath();showAnim=null;syncShowBtns();mode='walk';syncShopBar();const i=areaIndex(cur);
 pos=clamp(AREA_POS[i]-.55,ROUTE_MIN,ROUTE_MAX);lat=slotSide(i)*.34;
 yawTarget=slotSide(i)*.4;pitchTarget=0;lastZoneId=zoneAt(pos).id;
 velZ=0;velLat=0;const bb=$('#backBtn');if(bb)bb.hidden=true;sfx(440)}
// Wall plaque: ONE grouped button per tank. It shows the tank/area name
// (not an individual fish) and tapping it opens that tank's creature
// list with explanations, all together.
const PLAQUE_ICON={river:['river-18','river-0','river-4'],
 fresh:['fresh-0','fresh-1','fresh-3'],coral:['coral-0','coral-1','coral-19'],
 pacific:['pacific-3','pacific-2','pacific-0'],deep:['deep-0','deep-3','deep-7'],
 arctic:['arctic-0','arctic-1','arctic-5'],antarctic:['antarctic-0','antarctic-1','antarctic-7']};
function plaqueSpeciesList(areaId){
 const owned=ownedInArea(areaId);
 const picks=owned.slice(0,3);
 for(const id of (PLAQUE_ICON[areaId]||[])){
  if(picks.length>=3)break;
  const sp=byId(id);if(sp&&!picks.includes(sp))picks.push(sp)}
 return picks}
const _plaqueImgCache={};
function plaqueSpriteImg(sp){
 const name=window.photoSpriteFor?photoSpriteFor(sp,sp.land?'land':'water'):null;
 if(!name)return null;
 if(!_plaqueImgCache[name]){const i=new Image();i.decoding='async';
  i.src='assets/sprites/'+name+'.webp?v=62';_plaqueImgCache[name]=i}
 return _plaqueImgCache[name]}
function tankPlaqueUI(areaId){const a=areaById(areaId);if(!a)return;
 const list=SPECIES.filter(sp=>sp.area===areaId);
 const ownedN=list.filter(sp=>!isSeaWhale(sp)&&S.owned[sp.id]).length;
 sfx(720);
 openModal(`<h2>${escHtml(a.name)}の生き物一覧</h2>
 <p class="small">${escHtml(a.desc)}｜全${list.length}種｜この水槽に ${ownedN}種</p>
 <div class="grid">${list.map(sp=>{const whale=isSeaWhale(sp);
  const n=whale?whaleSeenCount(sp.id):(S.owned[sp.id]||0);
  return `<div class="card"><div class="decorThumb">${speciesArt(sp,true)}</div>
  <b>${escHtml(sp.name)}</b>${n?` <span class="small">${whale?'出会った '+n+'回':'×'+n}</span>`:''}
  <span class="small">${starIcons(sp.rarity)}｜大きさ約${sp.size}cm｜${whale?'海で出会える（水槽展示なし）':'餌 '+escHtml(sp.food)}<br>${escHtml(sp.desc)}</span></div>`}).join('')}</div>
 <button type="button" class="btn" onclick="plaqueToTank('${a.id}')">水槽を見る</button>
 <button type="button" class="btn alt" data-close-modal>閉じる</button>`)}
window.tankPlaqueUI=tankPlaqueUI;
window.plaqueToTank=areaId=>{closeModal();enterView(areaId)};
// First-person museum: entrance lobby, separate corridors joined by corners,
// a staircase to 2F, benches / signs / lighting / columns, and bay-window
// tanks recessed into the walls. Everything is projected from 3D hall
// coordinates (metres) through a pinhole camera, so walking, turning a
// corner, climbing stairs and looking left/right/up/down all change the
// view with true parallax. Creature size is linear px-per-cm at the
// creature's own distance: no compression, no minimum size.
function drawCorridor(W,H,t){
 tankQuads=[];plaqueQuads=[];shopQuads=[];
 const zone=zoneAt(pos);
 const camZ=routeZ(pos), camX=lat*1.55;
 const immersion=(zone.id==='O'&&camX<-11.7)?poolImmersion(camX,camZ):0;
 const eyeY=1.62+camHeightM(pos)-sitF*.50-sleepF*.78-immersion*.58
  +(immersion>0?Math.sin(t*1.7)*.035*immersion:0)
  +(sleepF>.02?Math.sin(t*1.1)*.012*sleepF:0); // pool chest / bed breathing
 const yawE=yaw+turnYaw, pitchE=pitch+(zone.stairs?(velZ>=0?.10:-.14)*Math.min(1,speedNorm*1.6):0);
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
  const s=c.map(projC);
  // frustum cull: skip rasterizing planes entirely off-screen
  let mnx=1e9,mxx=-1e9,mny=1e9,mxy=-1e9;
  for(const p of s){if(p[0]<mnx)mnx=p[0];if(p[0]>mxx)mxx=p[0];
   if(p[1]<mny)mny=p[1];if(p[1]>mxy)mxy=p[1]}
  if(mxx<-40||mnx>W+40||mxy<-40||mny>H+40)return s;
  ctx.beginPath();ctx.moveTo(s[0][0],s[0][1]);
  s.slice(1).forEach(p=>ctx.lineTo(p[0],p[1]));ctx.closePath();
  if(fill){ctx.fillStyle=fill;ctx.fill()}
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lw||1.4;ctx.lineJoin='round';ctx.stroke()}
  return s}
 function line3(a,b,style,lw){let ca=cam(a),cb=cam(b);
  if(ca[2]<NEAR&&cb[2]<NEAR)return;
  if(ca[2]<NEAR){const f=(NEAR-ca[2])/(cb[2]-ca[2]);ca=[ca[0]+(cb[0]-ca[0])*f,ca[1]+(cb[1]-ca[1])*f,NEAR]}
  if(cb[2]<NEAR){const f=(NEAR-cb[2])/(ca[2]-cb[2]);cb=[cb[0]+(ca[0]-cb[0])*f,cb[1]+(ca[1]-cb[1])*f,NEAR]}
  const A=projC(ca),B=projC(cb);
  if(Math.max(A[0],B[0])<-30||Math.min(A[0],B[0])>W+30||
     Math.max(A[1],B[1])<-30||Math.min(A[1],B[1])>H+30)return;
  ctx.strokeStyle=style;ctx.lineWidth=lw||1.4;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(A[0],A[1]);ctx.lineTo(B[0],B[1]);ctx.stroke()}
 const lerp3=(A,B,f)=>[A[0]+(B[0]-A[0])*f,A[1]+(B[1]-A[1])*f,A[2]+(B[2]-A[2])*f];
 // Text glued to a 3D plane (affine from its projected corners): signs
 // foreshorten with their board instead of floating screen-space.
 const planeText3=(origin,u,v,draw)=>{
  // Perspective-correct enough: large planes are split into tiles, each
  // with its own affine map from its true projected corners, so text
  // corners stay glued to the board at oblique angles instead of the
  // single-affine drift that made menu text look like it floated.
  const lu=Math.hypot(u[0],u[1],u[2]),lv=Math.hypot(v[0],v[1],v[2]);
  const NU=lu>1.15?6:1,NV=lv>.85?4:1;
  const P=(fu,fv)=>proj([origin[0]+u[0]*fu+v[0]*fv,
   origin[1]+u[1]*fu+v[1]*fv,origin[2]+u[2]*fu+v[2]*fv]);
  const o=P(0,0);if(!o)return;
  for(let iu=0;iu<NU;iu++)for(let iv=0;iv<NV;iv++){
   const fu0=iu/NU,fu1=(iu+1)/NU,fv0=iv/NV,fv1=(iv+1)/NV;
   const a=P(fu0,fv0),b=P(fu1,fv0),c=P(fu0,fv1);
   if(!a||!b||!c)continue;
   const tw=lu/NU,th=lv/NV;
   const ax=(b[0]-a[0])/tw,ay=(b[1]-a[1])/tw,
         bx=(c[0]-a[0])/th,by=(c[1]-a[1])/th;
   if(Math.abs(ax*by-ay*bx)<10)continue; // edge-on tile
   ctx.save();
   ctx.setTransform(ax,ay,bx,by,a[0]-ax*lu*fu0-bx*lv*fv0,
    a[1]-ay*lu*fu0-by*lv*fv0);
   ctx.beginPath();ctx.rect(lu*fu0-.004,lv*fv0-.004,tw+.008,th+.008);
   ctx.clip();draw();ctx.restore()}};
function drawRouteMap(){
 // route minimap: bends + stairs, current position interpolated on the path
 const mapPts=[[-1.95,0],[-1.15,0],[0,0],[1,0],[1,1],[2,1],[2.55,1.55],[2,2],[3,2],[3,3],[3.75,3],[4.45,3]];
 const mapRoute=[ROUTE_MIN,-.92,0,1,1.62,3.25,3.82,4.85,5.85,7.10,7.93,ROUTE_MAX];
 const mapXY=rp=>{let i=0;while(i<mapRoute.length-2&&rp>mapRoute[i+1])i++;
  const f=clamp((rp-mapRoute[i])/Math.max(.01,mapRoute[i+1]-mapRoute[i]),0,1);
  return[lerp(mapPts[i][0],mapPts[i+1][0],f),lerp(mapPts[i][1],mapPts[i+1][1],f)]};
 if(hideRouteMap){ // photo: vignette only, no minimap panel/labels
  const vg2=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*.36,
   W/2,H/2,Math.max(W,H)*.78);
  vg2.addColorStop(0,'rgba(0,0,0,0)');vg2.addColorStop(1,'rgba(0,10,24,.36)');
  ctx.fillStyle=vg2;ctx.fillRect(0,0,W,H);return}
 ctx.save();ctx.textAlign='center';
 const mx0=W-118,my0=108,ms=15;
 ctx.fillStyle='rgba(5,22,36,.55)';rr(mx0-46,my0-22,128,94,12);ctx.fill();
 ctx.strokeStyle='rgba(201,163,92,.5)';ctx.lineWidth=1.2;ctx.stroke();
 ctx.strokeStyle='rgba(190,228,250,.75)';ctx.lineWidth=3;ctx.lineJoin='round';ctx.lineCap='round';
 ctx.beginPath();mapPts.forEach((p,i)=>{const x=mx0+p[0]*ms,y=my0+p[1]*ms;
  i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.stroke();
 AREA_POS.forEach((rp,i)=>{const p=mapXY(rp);
  ctx.fillStyle=i===areaIndex(cur)?'#ffb020':'rgba(255,255,255,.85)';
  ctx.beginPath();ctx.arc(mx0+p[0]*ms,my0+p[1]*ms,i===areaIndex(cur)?5:3.4,0,7);ctx.fill()});
 const shopPt=mapXY(8.35);
 ctx.fillStyle='#c9a35c';ctx.fillRect(mx0+shopPt[0]*ms-4,my0+shopPt[1]*ms-4,8,8);
 ctx.strokeStyle='#fff2cf';ctx.lineWidth=1;ctx.strokeRect(mx0+shopPt[0]*ms-4,my0+shopPt[1]*ms-4,8,8);
 const me0=mapXY(pos),meA=mapXY(clamp(pos-.05,ROUTE_MIN,ROUTE_MAX)),
  meB=mapXY(clamp(pos+.05,ROUTE_MIN,ROUTE_MAX)),
  meD=Math.hypot(meB[0]-meA[0],meB[1]-meA[1])||1,
  meOff=clamp(lat,-9,1.2)*.07,
  me=[me0[0]-(meB[1]-meA[1])/meD*meOff,me0[1]+(meB[0]-meA[0])/meD*meOff];
 // heading tick: which way you are facing along the route
 const me2=mapXY(clamp(pos+Math.cos(yaw)*.35,ROUTE_MIN,ROUTE_MAX));
 ctx.strokeStyle='#ff5a6a';ctx.lineWidth=2.4;ctx.lineCap='round';
 ctx.beginPath();ctx.moveTo(mx0+me[0]*ms,my0+me[1]*ms);
 ctx.lineTo(mx0+me2[0]*ms,my0+me2[1]*ms);ctx.stroke();
 ctx.fillStyle='#ff5a6a';ctx.beginPath();ctx.arc(mx0+me[0]*ms,my0+me[1]*ms,5.5,0,7);ctx.fill();
 ctx.strokeStyle='#fff';ctx.lineWidth=1.6;ctx.stroke();
 ctx.fillStyle='rgba(253,246,227,.92)';ctx.font='700 9px sans-serif';
 ctx.fillText('1F',mx0-36,my0+3);ctx.fillText('2F',mx0-36,my0+2*ms+3);
 ctx.fillStyle='#e8cf96';ctx.fillText('売店',mx0+4.45*ms,my0+3*ms-9);
 const restPt=mapXY(7.10);ctx.fillStyle='#f2b83a';
 ctx.beginPath();ctx.arc(mx0+(restPt[0]-.34)*ms,my0+(restPt[1]+.30)*ms,3.6,0,7);ctx.fill();
 ctx.fillStyle='rgba(253,246,227,.85)';ctx.fillText('レストラン',mx0+(restPt[0]-.34)*ms,my0+(restPt[1]+.30)*ms-8);
 const hotelPt=mapXY(-2.86);ctx.fillStyle='#7fd4f2';
 ctx.fillRect(mx0+(hotelPt[0]-.48)*ms-4,my0+(hotelPt[1]+.34)*ms-4,8,8);
 ctx.strokeStyle='#e8f7ff';ctx.lineWidth=1;
 ctx.strokeRect(mx0+(hotelPt[0]-.48)*ms-4,my0+(hotelPt[1]+.34)*ms-4,8,8);
 ctx.fillStyle='rgba(253,246,227,.85)';
 ctx.fillText('ホテル',mx0+(hotelPt[0]-.48)*ms,my0+(hotelPt[1]+.34)*ms+14);
 ctx.fillStyle='rgba(253,246,227,.75)';ctx.font='9px sans-serif';
 ctx.fillText('入口',mx0-1.15*ms,my0-9);ctx.fillText('館外',mx0-36,my0+16);
 ctx.fillText('階段',mx0+2.55*ms,my0+1.55*ms-8);
 ctx.restore();
 const vg=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*(.36-speedNorm*.07),W/2,H/2,Math.max(W,H)*.78);
 vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,10,24,'+(.36+speedNorm*.14)+')');
 ctx.fillStyle=vg;ctx.fillRect(0,0,W,H);
 }


 if(zone.id==='O'){
  const nf=nightF, mix=(a,b)=>{const pa=[1,3,5].map(i=>parseInt(a.substr(i,2),16)),
    pb=[1,3,5].map(i=>parseInt(b.substr(i,2),16));
   return 'rgb('+pa.map((v,i)=>Math.round(v+(pb[i]-v)*nf)).join(',')+')'};

  // ===== Aquarium hotel interior (lobby + 4F room 412 only) =====
  // Researched feel, fictional name: blue whirlpool pillars and a wave
  // LED ceiling in the lobby, a dolphin lagoon swimming past the lobby
  // window, ocean-view room with a terrace low sofa looking down on the
  // lagoon. No real facility/place names anywhere.
  if(camX<-12.05&&camX>-22.2&&camZ<-6.85&&camZ>-17.4){ // hotel interior only (not the lagoon pool south of it)
   // Sign text glued to its board/wall plane (affine), never floating
   // screen-space: it foreshortens with the surface at any angle.
   // lines: [text, yLocal, sizeLocal, colour]; u runs left-to-right
   // for the intended viewer, v runs down the board.
   const signText=(origin,u,v,lines)=>{
    const wdt=Math.hypot(u[0],u[1],u[2]),hgt=Math.hypot(v[0],v[1],v[2]);
    planeText3(origin,u,v,()=>{ctx.textAlign='center';
     lines.forEach(([txt,ly,sz,col])=>{
      if(!txt)return;
      // keep a real margin inside the frame on both sides and top/bottom
      let fs=Math.min(sz,hgt*.60);
      ctx.font='700 '+fs+'px "Hiragino Sans",sans-serif';
      const tw=ctx.measureText(txt).width,maxW=wdt*.88;
      if(tw>maxW&&tw>0)fs*=maxW/tw;
      ctx.font='700 '+fs+'px "Hiragino Sans",sans-serif';
      const yy=clamp(ly,fs*.85,Math.max(fs*.85,hgt-fs*.16));
      ctx.fillStyle='rgba(6,14,20,.55)';ctx.fillText(txt,wdt/2+.006,yy+.006);
      ctx.fillStyle=col||'#fdf6e3';ctx.fillText(txt,wdt/2,yy)})})};
   const box3=(x0,x1,y0,y1,z0,z1,top,front,side)=>{
    poly([[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]],top);
    poly([[x1,y0,z0],[x1,y0,z1],[x1,y1,z1],[x1,y1,z0]],front);
    poly([[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0]],side||front);
    poly([[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],side||front);
    poly([[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0]],side||front);
    // bevel light on the top rim + softened vertical corners: flat
    // unlit boxes are what made the furniture look like cardboard
    line3([x0,y1,z0],[x1,y1,z0],'rgba(255,246,224,.34)',1.3);
    line3([x0,y1,z1],[x1,y1,z1],'rgba(255,246,224,.26)',1.3);
    line3([x0,y1,z0],[x0,y1,z1],'rgba(255,246,224,.22)',1.2);
    line3([x1,y1,z0],[x1,y1,z1],'rgba(255,246,224,.30)',1.3);
    line3([x1,y0,z1],[x1,y1,z1],'rgba(20,14,8,.28)',1.2);
    line3([x0,y0,z1],[x0,y1,z1],'rgba(20,14,8,.20)',1.1)};
   const person3=(name,x,z,cm,flip)=>{ // subtle weight shift / breathing
    const ph=x*1.7+z*2.3,sway=Math.sin(t*.85+ph)*.014;
    const c=proj([x+sway,0,z]);if(!c)return;
    shadow3(x,z,.30,.18,.20);
    if(window.drawPersonSprite)drawPersonSprite(name,c[0],c[1],
     cm/100*c[2]*(1+Math.sin(t*1.6+ph)*.004),flip,.97)};
   const sprite3=(name,x,y,z,hM,flip)=>{const c=proj([x,y,z]);
    if(c&&window.drawPersonSprite)drawPersonSprite(name,c[0],c[1]+hM/2*c[2],hM*c[2],flip,.98)};
   // small realism helpers: contact shadows, glow dots, ripples
   const shadow3=(x,z,rx,rz,alpha)=>{const c=proj([x,.03,z]);if(!c)return;
    ctx.save();ctx.fillStyle='rgba(24,16,8,'+(alpha==null?.22:alpha)+')';
    ctx.beginPath();ctx.ellipse(c[0],c[1],rx*c[2],rz*c[2],0,0,7);ctx.fill();ctx.restore()};
   const dot3=(x,y,z,r,col,glow)=>{const c=proj([x,y,z]);if(!c)return;
    if(glow)drawGlow(c[0],c[1],r*7*c[2],glow);
    ctx.fillStyle=col;ctx.beginPath();
    ctx.arc(c[0],c[1],Math.max(1.2,r*c[2]),0,7);ctx.fill()};
   const ripple3=(x,y,z,r,alpha)=>{const c=proj([x,y,z]);if(!c)return;
    ctx.save();ctx.strokeStyle='rgba(235,250,255,'+alpha+')';
    ctx.lineWidth=Math.max(1,.018*c[2]);
    ctx.beginPath();ctx.ellipse(c[0],c[1],r*c[2],r*.30*c[2],0,0,7);ctx.stroke();
    ctx.restore()};

   // ===== hotel finishing pass: materials, light, contact grounding =====
   // Flat fills read as cardboard; these layers add ambient occlusion at
   // wall bases, floor reflections, wood/fabric grain, light shafts and
   // dust, so lobby / corridor / room / bathroom sit in one light.
   const ao=(pts,a)=>poly(pts,'rgba(26,18,10,'+a+')');
   const sheen=(pts,a)=>poly(pts,'rgba(255,244,214,'+a+')');
   const grainV=(x,y0,y1,z0,z1,step,col)=>{for(let z=z0;z<=z1;z+=step){
     let prev=null;for(let y=y0;y<=y1;y+=.28){
      const pt=[x,y,z+Math.sin(y*3.1+z*7.3)*.012];
      if(prev)line3(prev,pt,col,1);prev=pt}}};
   const hotelLobbyFinish=()=>{
    // AO where walls meet floor + ceiling shadow line
    ao([[-18.96,0,-17],[-18.96,0,-7],[-18.96,.30,-7],[-18.96,.30,-17]],.20);
    ao([[-19,0,-16.96],[-12,0,-16.96],[-12,.30,-16.96],[-19,.30,-16.96]],.18);
    ao([[-19,0,-7.04],[-12,0,-7.04],[-12,.30,-7.04],[-19,.30,-7.04]],.18);
    ao([[-18.96,3.30,-17],[-18.96,3.30,-7],[-18.96,3.6,-7],[-18.96,3.6,-17]],.16);
    // daylight / lagoon light spilling across the marble from the south
    for(let i=0;i<5;i++){const x0=-18.3+i*1.25;
     sheen([[x0,.035,-6.98],[x0+.72,.035,-6.98],[x0+.30,.035,-8.75],[x0-.42,.035,-8.75]],
      .10*(1-nf)+.03)}
    // mullion shadows in that light
    for(let i=0;i<6;i++){const x0=-18.55+i*1.24;
     ao([[x0,.038,-6.98],[x0+.10,.038,-6.98],[x0-.32,.038,-8.7],[x0-.42,.038,-8.7]],.13*(1-nf)+.03)}
    // reflections: pillars, desk, lamps streaking on polished stone
    [[-14.5],[-9.5]].forEach(([pz])=>{
     sheen([[-15.12,.036,pz-.30],[-13.85,.036,pz-.16],[-13.85,.036,pz+.16],[-15.12,.036,pz+.30]],.13);
     shadow3(-15.5,pz,.62,.62,.26)});
    sheen([[-17.26,.036,-14.6],[-16.15,.036,-14.25],[-16.15,.036,-9.75],[-17.26,.036,-9.4]],.10);
    [[-16.8,-15.6],[-16.8,-8.4],[-14.2,-12]].forEach(([lx,lz])=>{
     const c=proj([lx,.045,lz]);if(c)drawGlow(c[0],c[1],.85*c[2],.22+.38*nf)});
    // desk: wood grain, brass kick plate, counter edge light
    grainV(-17.26,.16,1.02,-14.75,-9.25,.30,'rgba(46,28,12,.34)');
    poly([[-17.27,.03,-14.82],[-17.27,.03,-9.18],[-17.27,.17,-9.18],[-17.27,.17,-14.82]],
     'rgba(201,163,92,.55)');
    line3([-17.20,1.16,-14.92],[-17.20,1.16,-9.08],'rgba(255,246,224,.65)',1.8);
    // sofas / armchairs: piping, cushion seams, grounded shadows
    [[-15.45],[-8.5]].forEach(([sz])=>{
     shadow3(-15.5,sz,1.25,.62,.24);
     line3([-16.58,.56,sz-.44],[-14.42,.56,sz-.44],'rgba(220,245,255,.35)',1.4);
     line3([-16.58,.56,sz+.44],[-14.42,.56,sz+.44],'rgba(220,245,255,.35)',1.4);
     [-15.85,-15.05].forEach(cx2=>
      line3([cx2,.57,sz-.42],[cx2,.57,sz+.42],'rgba(10,34,48,.45)',1.3))});
    [[-14.05,-14.6],[-14.05,-9.4]].forEach(([ax,az])=>shadow3(ax,az,.58,.58,.24));
    // rugs: pile speckle + fringe
    for(let i=0;i<46;i++){const rx=-16.75+((i*1.93)%2.7),
      rz=(i%2?-15.95:-9.25)+((i*1.31)%1.25);
     dot3(rx,.042,rz,.022,i%3?'rgba(255,230,220,.35)':'rgba(140,220,250,.30)')}
    for(let x=-16.8;x<=-14.0;x+=.18){
     line3([x,.04,-14.55],[x,.04,-14.42],'rgba(232,207,150,.5)',1);
     line3([x,.04,-7.85],[x,.04,-7.72],'rgba(232,207,150,.5)',1)}
    // elevator thresholds + brushed-metal highlights + pulsing call light
    [[-14.6,-13.2],[-16.6,-15.4]].forEach(([ex0,ex1])=>{
     poly([[ex0,.03,-16.98],[ex1,.03,-16.98],[ex1,.03,-16.72],[ex0,.03,-16.72]],
      mix('#8a9aa2','#333e44'));
     line3([ex0+.18,.1,-16.93],[ex0+.18,2.5,-16.93],'rgba(255,255,255,.35)',1.6);
     line3([ex1-.18,.1,-16.93],[ex1-.18,2.5,-16.93],'rgba(255,255,255,.22)',1.4)});
    dot3(-12.88,1.30,-16.90,.038,'#7dff9a',.35+.3*Math.sin(t*3));
    // guests: soft reflection streaks underfoot on the marble
    [[-14.6,-12.6],[-15.2,-7.85],[-16.55,-11.2],[-13.6,-15.6]].forEach(([gx,gz])=>{
     sheen([[gx-.16,.034,gz+.05],[gx+.16,.034,gz+.05],[gx+.24,.034,gz+.85],[gx-.24,.034,gz+.85]],.09)});
    // dust motes drifting in the window light
    if(nf<.75)for(let i=0;i<22;i++){
     const dx=-18.2+((i*2.71+t*.05)%5.6),dy=.7+((i*1.37)%2.2),
      dz=-8.6+((i*.93)%1.5)+Math.sin(t*.4+i)*.08;
     dot3(dx,dy,dz,.016,'rgba(255,244,214,'+(.34*(1-nf))+')')}
    // warm practical-light halos at night over the lounge
    if(nf>.05)[[-15.5,-15.45],[-15.5,-8.5],[-17.9,-12]].forEach(([lx,lz])=>{
     const c=proj([lx,2.0,lz]);if(c)drawGlow(c[0],c[1],1.5*c[2],.34*nf)})};
   const hotelCorridorFinish=()=>{
    ao([[-13.77,0,-17],[-13.77,0,-7],[-13.77,.26,-7],[-13.77,.26,-17]],.20);
    ao([[-12.03,0,-17],[-12.03,0,-7],[-12.03,.26,-7],[-12.03,.26,-17]],.20);
    ao([[-13.77,2.62,-17],[-13.77,2.62,-7],[-13.77,2.9,-7],[-13.77,2.9,-17]],.14);
    // carpet pile + stitched runner edges
    for(let i=0;i<52;i++){const rx=-13.6+((i*1.71)%1.25),rz=-16.7+((i*2.33)%9.3);
     dot3(rx,.045,rz,.02,i%3?'rgba(190,235,250,.28)':'rgba(232,207,150,.30)')}
    for(let z=-16.8;z<=-7.3;z+=.32){
     line3([-13.62,.045,z],[-13.62,.045,z+.16],'rgba(232,207,150,.55)',1.2);
     line3([-12.38,.045,z],[-12.38,.045,z+.16],'rgba(232,207,150,.55)',1.2)}
    // sconce light cones washing the east wall + pools on the carpet
    [-15.2,-12.2,-9.2].forEach(zz=>{
     sheen([[-12.04,2.28,zz-.10],[-12.04,2.28,zz+.10],[-12.04,.55,zz+.62],[-12.04,.55,zz-.62]],
      .10+.12*nf);
     const c=proj([-12.75,.05,zz]);if(c)drawGlow(c[0],c[1],.72*c[2],.20+.34*nf)});
    // closed doors: grain, kick plate, peephole, plate screws
    [[-13.77,-15.6,1],[-13.77,-14.1,1],[-13.77,-8.5,1],
     [-12.03,-14.6,-1],[-12.03,-11.6,-1],[-12.03,-8.6,-1]].forEach(([dx,dz,sd])=>{
     grainV(dx+sd*.012,.18,2.05,dz-.40,dz+.40,.20,'rgba(40,24,10,.30)');
     poly([[dx+sd*.012,.02,dz-.46],[dx+sd*.012,.02,dz+.46],
           [dx+sd*.012,.20,dz+.46],[dx+sd*.012,.20,dz-.46]],'rgba(201,163,92,.42)');
     dot3(dx+sd*.03,1.58,dz,.024,'#2c363c');
     dot3(dx+sd*.03,1.92,dz-.20,.016,'#e8cf96');dot3(dx+sd*.03,1.92,dz+.20,.016,'#e8cf96');
     shadow3(dx+sd*.35,dz,.34,.55,.18)});
    // housekeeping cart bottles / handle, extinguisher label
    [[-8.95,'#2e8ab8'],[-8.78,'#e85a6a'],[-8.60,'#2e9e57']].forEach(([tz,col])=>
     box3(-12.42,-12.34,1.16,1.34,tz-.045,tz+.045,col,col,col));
    line3([-12.58,1.02,-8.75],[-12.72,1.02,-8.75],'#5a6a72',2.4);
    poly([[-12.10,.34,-13.13],[-12.10,.34,-12.97],[-12.10,.50,-12.97],[-12.10,.50,-13.13]],
     'rgba(253,246,227,.92)');
    poly([[-14.6,.03,-16.98],[-13.2,.03,-16.98],[-13.2,.03,-16.72],[-14.6,.03,-16.72]],
     mix('#8a9aa2','#333e44'))};
   const hotelRoomFinish=()=>{
    // wall-base AO + window mullion shadows across the wood floor
    ao([[-20.2,0,-13.46],[-13.8,0,-13.46],[-13.8,.24,-13.46],[-20.2,.24,-13.46]],.18);
    ao([[-20.2,0,-7.54],[-13.8,0,-7.54],[-13.8,.24,-7.54],[-20.2,.24,-7.54]],.18);
    for(let z=-12.9;z<=-8.1;z+=1.2)
     ao([[-20.15,.042,z-.05],[-18.55,.042,z-.28],[-18.55,.042,z-.12],[-20.15,.042,z+.05]],
      .13*(1-nf)+.02);
    // wood-floor grain running the length of the room
    for(let x=-19.95;x<=-14.05;x+=.42){let prev=null;
     for(let z=-13.35;z<=-7.65;z+=.55){
      const pt=[x+Math.sin(z*2.2+x*5)*.018,.024,z];
      if(prev)line3(prev,pt,'rgba(84,54,26,.30)',1);prev=pt}}
    // beds: duvet folds, pillow seams, throw fringe, skirt shadow
    [[-19.3],[-17.0]].forEach(([bx])=>{
     for(let i=0;i<4;i++){let prev=null;
      for(let x=bx-.62;x<=bx+.62;x+=.22){
       const pt=[x,.725+Math.sin(x*6+i*1.8)*.012,-12.05+i*.24];
       if(prev)line3(prev,pt,'rgba(120,150,170,.38)',1.2);prev=pt}}
     line3([bx-.52,.79,-13.28],[bx+.52,.79,-13.28],'rgba(160,175,185,.55)',1.2);
     line3([bx-.52,.79,-12.92],[bx+.52,.79,-12.92],'rgba(160,175,185,.45)',1.1);
     for(let x=bx-.52;x<=bx+.52;x+=.13)
      line3([x,.70,-11.34],[x,.63,-11.30],'rgba(232,207,150,.65)',1);
     ao([[bx-.72,.02,-11.28],[bx+.72,.02,-11.28],[bx+.72,.02,-10.95],[bx-.72,.02,-10.95]],.20)});
    // sofa seams, table sheen, desk/closet/dresser grain
    [-10.2,-9.6,-9.0].forEach(cz=>
     line3([-19.40,.83,cz-.26],[-19.40,.83,cz+.26],'rgba(10,34,48,.40)',1.2));
    sheen([[-18.35,.50,-9.77],[-17.58,.50,-9.77],[-17.58,.50,-9.23],[-18.35,.50,-9.23]],.12);
    grainV(-14.50,.80,2.08,-13.38,-12.62,.19,'rgba(40,24,10,.30)');
    for(let z=-8.08;z<=-7.62;z+=.16)
     line3([-17.58,.08,z],[-16.28,.08,z],'rgba(46,28,12,.26)',1);
    // TV: animated guide bars + moving glass highlight + standby light
    for(let i=0;i<2;i++){const bw=.30+.20*Math.sin(t*.7+i*2.1);
     poly([[-17.32,.80-i*.0,-7.56],[-17.32+bw,.80,-7.56],
           [-17.32+bw,.845,-7.56],[-17.32,.845,-7.56]],
      'rgba(140,220,250,'+(.35+.25*nf)+')')}
    {const hx=-17.35+((t*.12)%1)*.85;
     line3([hx,.78,-7.55],[hx+.18,1.62,-7.55],'rgba(255,255,255,'+(.16+.14*nf)+')',2.4)}
    dot3(-16.52,.80,-7.55,.018,'#e85a4a',.4);
    // sheer curtain sway + balcony glass reflections / wet deck sheen
    [[-12.55],[-7.68]].forEach(([cz],ci)=>{let prev=null;
     for(let y=.5;y<=2.7;y+=.3){
      const pt=[-20.06+Math.sin(t*.8+y*2+ci*2)*.018,y,cz+.16];
      if(prev)line3(prev,pt,'rgba(255,255,255,.42)',1.2);prev=pt}});
    line3([-21.86,.12,-12.7],[-21.86,.96,-11.4],'rgba(255,255,255,'+(.20+.16*nf)+')',2.2);
    line3([-21.86,.12,-9.6],[-21.86,.96,-8.5],'rgba(255,255,255,'+(.14+.12*nf)+')',1.8);
    sheen([[-21.82,.03,-12.9],[-20.35,.03,-12.9],[-20.35,.03,-11.9],[-21.82,.03,-11.9]],.08);
    // luggage handle/wheels, minibar seam + handle
    line3([-14.38,1.02,-12.05],[-14.08,1.02,-12.05],'#2c363c',2.4);
    dot3(-14.42,.05,-12.20,.045,'#2c363c');dot3(-14.04,.05,-12.20,.045,'#2c363c');
    line3([-15.32,.46,-12.83],[-14.68,.46,-12.83],'rgba(20,28,34,.65)',1.6);
    line3([-14.74,.55,-12.82],[-14.74,.78,-12.82],'#b9c6cc',2.2);
    if(nf>.05)[[-18.15,-13.15],[-19.0,-8.3],[-17.2,-10.5]].forEach(([lx,lz])=>{
     const c=proj([lx,1.5,lz]);if(c)drawGlow(c[0],c[1],1.15*c[2],.30*nf)})};
   const hotelBathFinish=()=>{
    // tile variation so the walls are not one flat colour
    for(let i=0;i<26;i++){const tz=-9.95+((i*1.73)%2.35),ty=.28+((i*1.13)%2.1);
     poly([[-13.805,ty,tz],[-13.805,ty,tz+.30],[-13.805,ty+.28,tz+.30],[-13.805,ty+.28,tz]],
      i%2?'rgba(255,255,255,.13)':'rgba(70,120,130,.12)')}
    ao([[-13.80,0,-10.1],[-13.80,0,-7.5],[-13.80,.22,-7.5],[-13.80,.22,-10.1]],.16);
    ao([[-15.5,0,-7.53],[-13.8,0,-7.53],[-13.8,.22,-7.53],[-15.5,.22,-7.53]],.16);
    // mirror fog creeping up from the bottom + a wiped clear arc
    poly([[-13.83,1.05,-9.90],[-13.83,1.05,-9.0],[-13.83,1.52,-9.0],[-13.83,1.52,-9.90]],
     'rgba(245,252,255,.34)');
    {const c=proj([-13.82,1.72,-9.45]);if(c){
     ctx.strokeStyle='rgba(255,255,255,.55)';ctx.lineWidth=Math.max(1.4,.03*c[2]);
     ctx.beginPath();ctx.arc(c[0],c[1],.30*c[2],Math.PI*.15,Math.PI*.85);ctx.stroke()}}
    // bath water caustics + foam, rim light, glass droplets
    for(let i=0;i<7;i++){const fx=-15.15+((i*1.37+t*.18)%1.05);
     line3([fx,.522,-8.05+(i%3)*.14],[fx+.30,.522,-8.0+(i%3)*.14],
      'rgba(255,255,255,.55)',1.4)}
    for(let i=0;i<14;i++)
     dot3(-15.2+((i*1.91)%1.15),.53,-8.08+((i*1.27)%.36),.028,'rgba(255,255,255,.85)');
    line3([-15.44,.59,-8.24],[-13.92,.59,-8.24],'rgba(255,255,255,.75)',1.8);
    for(let i=0;i<12;i++)
     dot3(-15.35+((i*1.63)%.75),.75+((i*1.19)%1.05),-8.225,.018,'rgba(230,248,255,.75)');
    // vanity drawer seams/handles, towel folds/fringe, robe belt
    line3([-14.46,.42,-9.93],[-14.46,.42,-8.97],'rgba(20,14,8,.5)',1.4);
    [[-9.70],[-9.20]].forEach(([bz])=>
     line3([-14.47,.68,bz-.13],[-14.47,.68,bz+.13],'#c9a35c',2.2));
    [[-15.13],[-14.77]].forEach(([tx])=>{
     line3([tx,.82,-10.02],[tx,1.42,-10.02],'rgba(120,150,160,.45)',1.2);
     for(let fx=tx-.13;fx<=tx+.13;fx+=.065)
      line3([fx,.78,-10.02],[fx,.71,-10.02],'rgba(180,205,215,.7)',1)});
    line3([-15.45,1.18,-8.62],[-15.45,1.18,-8.30],'rgba(201,163,92,.8)',2);
    line3([-15.45,1.70,-8.46],[-15.45,.82,-8.46],'rgba(160,175,185,.5)',1.2);
    // wet sheen by tub/vanity + floor drain + ceiling glow
    sheen([[-15.35,.04,-8.60],[-14.05,.04,-8.60],[-14.05,.04,-8.28],[-15.35,.04,-8.28]],.13);
    sheen([[-14.55,.04,-9.95],[-14.35,.04,-9.95],[-14.35,.04,-8.95],[-14.55,.04,-8.95]],.10);
    dot3(-14.95,.045,-8.78,.055,'#5a6a72');
    const c=proj([-14.65,2.5,-9.1]);if(c)drawGlow(c[0],c[1],.9*c[2],.35+.45*nf)};
   // Two dolphins swimming together as a pair in the big pool:
   // half-submerged bodies, floor shadows, wakes, spray at the tail.
   const dolphinPair=(cx,cz,dir,scale,yBase)=>{
    const bob=Math.sin(t*1.9)*.05;
    [[-.62,-.34,0],[.55,.38,.9]].forEach(([ox,oz,ph])=>{
     const dx=cx+ox*dir,dz=cz+oz,dy=yBase+bob+Math.sin(t*1.9+ph)*.045;
     shadow3(dx,dz,.95*scale,.34*scale,.20);
     ripple3(dx-dir*.85*scale,yBase+.02,dz,.55*scale,.55);
     ripple3(dx-dir*1.35*scale,yBase+.02,dz,.85*scale,.32);
     line3([dx-dir*.8*scale,yBase+.03,dz],[dx-dir*2.1*scale,yBase+.03,dz-.42*scale],
      'rgba(240,252,255,.5)',1.8);
     line3([dx-dir*.8*scale,yBase+.03,dz],[dx-dir*2.1*scale,yBase+.03,dz+.42*scale],
      'rgba(240,252,255,.5)',1.8);
     sprite3('pacific-2',dx,dy,dz,.88*scale,dir<0);
     poly([[dx-1.25*scale,yBase+.10,dz-.55*scale],[dx+1.25*scale,yBase+.10,dz-.55*scale],
           [dx+1.25*scale,yBase+.10,dz+.55*scale],[dx-1.25*scale,yBase+.10,dz+.55*scale]],
      'rgba(27,158,196,'+(.34-.10*nf)+')'); // water over the lower body
     for(let i=0;i<5;i++)dot3(dx-dir*(.75+i*.22)*scale,
      yBase+.16+Math.sin(t*7+i*1.7+ph)*.05,dz+Math.sin(i*2.3+ph)*.18*scale,
      .035,'rgba(245,253,255,.9)');
    })};
   // The lagoon seen from the lobby window: deck, coping, entry steps,
   // lane rope, loungers, umbrella -- a pool, not a tank.
   const dolphinLagoon=(wx0,wx1,wy0,wy1,wz,scale)=>{
    const quad=[[wx0,wy0,wz],[wx1,wy0,wz],[wx1,wy1,wz],[wx0,wy1,wz]];
    const qs=clipCam(quad).map(projC);if(qs.length<3)return;
    ctx.save();ctx.beginPath();
    qs.forEach((q,i)=>i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]));
    ctx.closePath();ctx.clip();
    const top=Math.min(...qs.map(q=>q[1])),bot=Math.max(...qs.map(q=>q[1]));
    const gr=ctx.createLinearGradient(0,top,0,bot);
    gr.addColorStop(0,mix('#7ec3e8','#06182a'));gr.addColorStop(.34,mix('#cfeaf6','#0d2c44'));
    gr.addColorStop(.40,mix('#3d9ec4','#07384e'));gr.addColorStop(1,mix('#0d6e9e','#052a3e'));
    ctx.fillStyle=gr;ctx.fillRect(0,top,W,bot-top);
    poly([[-19,.55,-3.2],[-11,.55,-3.2],[-11,1.05,-3.2],[-19,1.05,-3.2]],
     mix('#8fd0ee','#0a2c44')); // distant sea beyond the deck
    line3([-19,1.05,-3.18],[-11,1.05,-3.18],'rgba(255,255,255,.65)',1.6);
    [[-17.9],[-12.4]].forEach(([px])=>{
     line3([px,0,-3.55],[px+.25,2.6,-3.55],mix('#6b4a2a','#241a10'),3);
     const c=proj([px+.25,2.6,-3.55]);if(c){ctx.strokeStyle=mix('#2e7d4f','#0f2c1a');
      ctx.lineCap='round';for(let j=0;j<7;j++){ctx.lineWidth=Math.max(1.3,.035*c[2]);
       const a2=-.3-j*.42;ctx.beginPath();ctx.moveTo(c[0],c[1]);
       ctx.quadraticCurveTo(c[0]+Math.cos(a2)*1.1*c[2],c[1]+Math.sin(a2)*.8*c[2]-.3*c[2],
        c[0]+Math.cos(a2)*1.7*c[2],c[1]+Math.sin(a2)*1.15*c[2]+.35*c[2]);ctx.stroke()}}});
    poly([[LAGOON.deckX0,.02,LAGOON.deckZ0],[LAGOON.deckX1,.02,LAGOON.deckZ0],
          [LAGOON.deckX1,.02,LAGOON.deckZ1],[LAGOON.deckX0,.02,LAGOON.deckZ1]],
     mix('#cbbfa4','#3d382c')); // deck terrace
    for(let x=LAGOON.deckX0+.4;x<LAGOON.deckX1;x+=.55)
     line3([x,.03,LAGOON.deckZ0],[x,.03,LAGOON.deckZ1],'rgba(120,100,70,.35)',1.1);
    poly([[LAGOON.x0-.16,.10,LAGOON.z0-.16],[LAGOON.x1+.16,.10,LAGOON.z0-.16],
          [LAGOON.x1+.16,.10,LAGOON.z1+.16],[LAGOON.x0-.16,.10,LAGOON.z1+.16]],
     mix('#e8e2d2','#4a463c')); // pale stone coping
    poly([[LAGOON.x0,.13,LAGOON.z0],[LAGOON.x1,.13,LAGOON.z0],
          [LAGOON.x1,.13,LAGOON.z1],[LAGOON.x0,.13,LAGOON.z1]],
     mix('#1b9ec4','#07384e')); // pool water
    poly([[LAGOON.x0+.5,.135,LAGOON.z0+.35],[LAGOON.x1-.5,.135,LAGOON.z0+.35],
          [LAGOON.x1-.5,.135,LAGOON.z1-.35],[LAGOON.x0+.5,.135,LAGOON.z1-.35]],
     'rgba(13,110,158,'+(.45-.15*nf)+')'); // deeper centre
    for(let x=LAGOON.x0+.6;x<LAGOON.x1;x+=.6)
     line3([x,.14,LAGOON.z0],[x,.14,LAGOON.z1],'rgba(190,235,250,.28)',1.1);
    for(let z=LAGOON.z0+.45;z<LAGOON.z1;z+=.45)
     line3([LAGOON.x0,.14,z],[LAGOON.x1,.14,z],'rgba(190,235,250,.22)',1.1);
    for(let i=0;i<14;i++){const fx=LAGOON.x0+.4+((i*1.37+t*.25)%4.2),
      fz=LAGOON.z0+.25+(i%5)*.36;
     line3([fx,.15,fz],[fx+.42,.15,fz+.05],'rgba(255,255,255,'+(.42-.2*nf)+')',1.5)}
    for(let i=0;i<3;i++) // entry steps at the gate end
     poly([[LAGOON.x1-.28-i*.30,.12-i*.05,LAGOON.gate0+.12],
           [LAGOON.x1-i*.30,.12-i*.05,LAGOON.gate0+.12],
           [LAGOON.x1-i*.30,.12-i*.05,LAGOON.gate1-.12],
           [LAGOON.x1-.28-i*.30,.12-i*.05,LAGOON.gate1-.12]],
      mix('#bfe0ea','#2c4a56'));
    line3([LAGOON.x1+.05,.85,LAGOON.gate0+.15],[LAGOON.x1-.95,.30,LAGOON.gate0+.15],
     'rgba(210,225,232,.95)',2.4); // handrail into the water
    for(let i=0;i<=12;i++){const fx=lerp(LAGOON.x0+.25,LAGOON.x1-.25,i/12);
     dot3(fx,.20,-5.92,.075,i%2?'#e85a6a':'#f6f2e6')} // lane-rope floats
    line3([LAGOON.x0+.2,.18,-5.92],[LAGOON.x1-.2,.18,-5.92],'rgba(240,248,250,.6)',1.4);
    let pcx=-15+Math.sin(t*.17)*1.55;const pdir=Math.cos(t*.17)>=0?1:-1;
    let pcz=-5.18+Math.cos(t*.11)*.28;
    if(inLagoon){const px2=camX,pz2=camZ; // keep a polite distance
     if(Math.hypot(pcx-px2,pcz-pz2)<2.3){
      pcx=clamp(px2+(pcx<px2?-2.3:2.3),LAGOON.x0+1.5,LAGOON.x1-1.5);
      pcz=clamp(pz2+(pcz<pz2?-.75:.75),LAGOON.z0+.75,LAGOON.z1-.75)}}
    dolphinPair(pcx,pcz,pdir,scale,.20);
    person3('visitor-3',-16.7,-3.78,168,false); // trainer on far deck
    person3('visitor-back-6',-13.1,-3.82,116,false); // watching the dolphins
    [[-16.9],[-15.9]].forEach(([lx])=>{ // loungers with towels
     box3(lx-.32,lx+.32,.16,.34,-4.02,-3.62,mix('#eef1f1','#4a5258'),
      mix('#c7d4da','#39434a'),mix('#d8e2e6','#424c54'));
     poly([[lx-.32,.34,-4.02],[lx+.32,.34,-4.02],[lx+.32,.78,-4.22],[lx-.32,.78,-4.22]],
      mix('#2e8ab8','#12384c'))});
    line3([-15.1,0,-3.85],[-15.1,2.15,-3.85],'rgba(210,225,232,.9)',2.4);
    {const c=proj([-15.1,2.2,-3.85]);if(c){ctx.fillStyle=mix('#f2ece0','#4a463c');
     ctx.beginPath();ctx.ellipse(c[0],c[1],1.05*c[2],.24*c[2],0,0,7);ctx.fill();
     ctx.fillStyle=mix('#1b7fae','#0d3a5c');ctx.beginPath();
     ctx.ellipse(c[0],c[1]-.03*c[2],.55*c[2],.15*c[2],0,0,7);ctx.fill()}}
    {const c=proj([-12.32,.95,-6.25]);if(c){ctx.strokeStyle='#e85a4a'; // lifebuoy
     ctx.lineWidth=Math.max(2,.09*c[2]);ctx.beginPath();
     ctx.arc(c[0],c[1],.26*c[2],0,7);ctx.stroke();
     ctx.strokeStyle='#ffffff';
     [.6,2.2,3.8,5.4].forEach(a2=>{ctx.beginPath();
      ctx.arc(c[0],c[1],.26*c[2],a2,a2+.55);ctx.stroke()})}}
    ctx.restore();
    for(let x=wx0;x<=wx1+.01;x+=(wx1-wx0)/5) // mullions + reflections
     line3([x,wy0,wz],[x,wy1,wz],'rgba(70,90,100,.9)',2.4);
    line3([wx0,wy1,wz],[wx1,wy1,wz],'rgba(70,90,100,.9)',2.6);
    line3([wx0,wy0,wz],[wx1,wy0,wz],'rgba(70,90,100,.9)',2.6);
    line3([wx0+.7,wy1-.15,wz+.02],[wx0+2.0,wy0+.35,wz+.02],
     'rgba(255,255,255,'+(.16+.14*nf)+')',3.2);
    line3([wx1-1.9,wy1-.15,wz+.02],[wx1-.8,wy0+.55,wz+.02],
     'rgba(255,255,255,'+(.10+.10*nf)+')',2.4)};
   const elevatorDoors=(ex0,ex1,ez,label)=>{
    poly([[ex0-.16,0,ez-.02],[ex1+.16,0,ez-.02],[ex1+.16,2.78,ez-.02],[ex0-.16,2.78,ez-.02]],
     mix('#6b5a40','#2c2418')); // stone surround
    poly([[ex0,0,ez],[ex1,0,ez],[ex1,2.6,ez],[ex0,2.6,ez]],mix('#b9c6cc','#3a464c'));
    for(let i=1;i<7;i++){const fx=lerp(ex0,ex1,i/7);
     line3([fx,.06,ez+.012],[fx,2.54,ez+.012],'rgba(235,245,248,.30)',1.1)}
    line3([(ex0+ex1)/2,0,ez+.015],[(ex0+ex1)/2,2.6,ez+.015],'rgba(60,75,85,.9)',2.2);
    line3([ex0+.05,1.02,ez+.015],[ex1-.05,1.02,ez+.015],'rgba(201,163,92,.75)',1.8);
    poly([[ex0-.12,2.6,ez],[ex1+.12,2.6,ez],[ex1+.12,2.78,ez],[ex0-.12,2.78,ez]],
     mix('#8a9aa2','#2c363c'));
    poly([[(ex0+ex1)/2-.17,2.82,ez+.03],[(ex0+ex1)/2+.17,2.82,ez+.03],
          [(ex0+ex1)/2+.17,3.04,ez+.03],[(ex0+ex1)/2-.17,3.04,ez+.03]],
     mix('#0d2436','#050f18'),'rgba(201,163,92,.7)',1.2); // floor indicator
    signText([(ex0+ex1)/2+.15,3.02,ez+.06],[-.30,0,0],[0,-.20,0],
     [[hotelFloor===4?'4':'1',.155,.15,'#ffb020']]);
    poly([[ex1+.24,.95,ez+.03],[ex1+.40,.95,ez+.03],[ex1+.40,1.42,ez+.03],[ex1+.24,1.42,ez+.03]],
     mix('#8a9aa2','#2c363c')); // call-button panel
    dot3(ex1+.32,1.30,ez+.06,.035,'#7dff9a',.5);
    dot3(ex1+.32,1.10,ez+.06,.035,'#e8cf96');
    poly([[ex0-.16,3.06,ez+.03],[ex1+.16,3.06,ez+.03],[ex1+.16,3.54,ez+.03],[ex0-.16,3.54,ez+.03]],
     mix('#0d3a5c','#061e30'),'rgba(232,207,150,.85)',1.6); // sign board on the wall
    const labParts=label.split('｜');
    signText([ex1+.10,3.52,ez+.05],[-(ex1-ex0+.20),0,0],[0,-.44,0],
     [[labParts[0],.185,.175,'#e8cf96'],
      [labParts[1]||'',.385,.145,'#bfe6f7']])};
   if(hotelFloor===1){
    ctx.fillStyle=mix('#2a2018','#120e0a');ctx.fillRect(0,0,W,H);
    // marble floor + carpet runner from the doors to the desk
    poly([[-19,0,-17],[-12,0,-17],[-12,0,-7],[-19,0,-7]],mix('#d8d2c4','#4a463c'));
    for(let x=-18;x<-12;x+=1)line3([x,.012,-17],[x,.012,-7],'rgba(120,110,90,.35)',1.1);
    for(let z=-16;z<-7;z+=1)line3([-19,.012,z],[-12,.012,z],'rgba(120,110,90,.35)',1.1);
    poly([[-17.3,.02,-13.5],[-12,.02,-13.5],[-12,.02,-10.5],[-17.3,.02,-10.5]],
     mix('#14506e','#0a2c3e'));
    poly([[-17.3,.025,-13.5],[-12,.025,-13.5],[-12,.025,-13.32],[-17.3,.025,-13.32]],
     'rgba(201,163,92,.8)');
    poly([[-17.3,.025,-10.68],[-12,.025,-10.68],[-12,.025,-10.5],[-17.3,.025,-10.5]],
     'rgba(201,163,92,.8)');
    for(let i=0;i<26;i++){const vx=-18.7+(i*2.39)%6.4,vz=-16.6+(i*1.71)%9.2;
     line3([vx,.016,vz],[vx+.55+((i*37)%10)/14,.016,vz+.22*((i%3)-1)],
      'rgba(150,138,112,.30)',1)} // marble veining
    for(let r2=0;r2<5;r2++){let prev=null; // wave pattern woven in runner
     for(let x=-17.1;x<=-12.2;x+=.4){
      const pt=[x,.032,-13.05+r2*.55+Math.sin(x*2.2+r2*1.3)*.10];
      if(prev)line3(prev,pt,'rgba(140,220,250,.34)',1.4);prev=pt}}
    poly([[-12.95,.03,-13.55],[-12.05,.03,-13.55],[-12.05,.03,-10.45],[-12.95,.03,-10.45]],
     mix('#3d4a52','#181f24')); // entrance mat inside the doors
    for(let i=0;i<6;i++)
     line3([-12.9,.035,-13.3+i*.52],[-12.1,.035,-13.3+i*.52],'rgba(220,230,235,.25)',1.2);
    [[-16.8,-15.6],[-16.8,-8.4],[-14.2,-12]].forEach(([lx,lz])=>{
     const c=proj([lx,.04,lz]);if(c)drawGlow(c[0],c[1],1.15*c[2],.30+.45*nf)}); // light pools
    // ceiling with wave LED panel
    poly([[-19,3.6,-17],[-12,3.6,-17],[-12,3.6,-7],[-19,3.6,-7]],mix('#f2ece0','#3a362e'));
    poly([[-18.4,3.58,-16],[-12.6,3.58,-16],[-12.6,3.58,-8],[-18.4,3.58,-8]],
     mix('#0d3a5c','#061e30'));
    for(let r2=0;r2<4;r2++){const zz=-15.2+r2*2.1;let prev=null;
     for(let x=-18.2;x<=-12.8;x+=.45){
      const pt=[x,3.57,zz+Math.sin(x*1.4+t*.7+r2)*.22];
      if(prev)line3(prev,pt,'rgba(120,220,250,'+(.55+.3*Math.sin(t+r2))+')',2.2);
      prev=pt}}
    poly([[-18.55,3.585,-16.15],[-12.45,3.585,-16.15],[-12.45,3.585,-15.95],[-18.55,3.585,-15.95]],
     'rgba(255,225,170,'+(.35+.5*nf)+')'); // warm cove-light trim
    poly([[-18.55,3.585,-8.05],[-12.45,3.585,-8.05],[-12.45,3.585,-7.85],[-18.55,3.585,-7.85]],
     'rgba(255,225,170,'+(.35+.5*nf)+')');
    for(let x=-18.2;x<=-12.8;x+=1.35)for(let z=-15.6;z<=-8.4;z+=1.8)
     dot3(x,3.56,z,.055,'#ffe9b8',.35+.55*nf); // recessed downlights
    [[-17.6,-16.4],[-13.4,-16.4],[-17.6,-7.6],[-13.4,-7.6]].forEach(([vx,vz])=>{
     poly([[vx-.35,3.585,vz-.14],[vx+.35,3.585,vz-.14],[vx+.35,3.585,vz+.14],[vx-.35,3.585,vz+.14]],
      mix('#b9c6cc','#333e44'));
     for(let i=-2;i<=2;i++)line3([vx+i*.13,3.58,vz-.12],[vx+i*.13,3.58,vz+.12],
      'rgba(70,85,95,.7)',1)}); // air vents
    [[-15.5,-14.8],[-15.5,-9.2]].forEach(([vx,vz])=>{
     dot3(vx,3.55,vz,.05,'#e85a4a');dot3(vx+.5,3.55,vz,.09,mix('#8a9aa2','#333e44'))});
    // walls: back (desk), north (elevators), south (lagoon), east (doors)
    poly([[-19,0,-17],[-19,0,-7],[-19,3.6,-7],[-19,3.6,-17]],mix('#e9dfca','#403a30'));
    for(let z=-16.4;z<-7.4;z+=.55)
     line3([-18.97,0,z],[-18.97,3.6,z],'rgba(150,118,74,.45)',1.6); // wood slats
    poly([[-19,0,-17],[-12,0,-17],[-12,3.6,-17],[-19,3.6,-17]],mix('#e2d6bc','#38332a'));
    poly([[-19,0,-7],[-12,0,-7],[-12,3.6,-7],[-19,3.6,-7]],mix('#e2d6bc','#38332a'));
    [[-17,HOTEL.door0],[HOTEL.door1,-7]].forEach(([za,zb])=>{
     poly([[-12,0,za],[-12,0,zb],[-12,3.6,zb],[-12,3.6,za]],mix('#e9dfca','#403a30'));
     poly([[-12.02,.7,za+.5],[-12.02,.7,zb-.5],[-12.02,3.0,zb-.5],[-12.02,3.0,za+.5]],
      nf>.4?'rgba(255,214,140,.55)':mix('#a8d4ea','#16384c'))});
    poly([[-12,3.2,HOTEL.door0],[-12,3.2,HOTEL.door1],[-12,3.6,HOTEL.door1],[-12,3.6,HOTEL.door0]],
     mix('#e9dfca','#403a30'));
    // skirting boards + wall panel seams on every lobby wall
    poly([[-18.98,0,-17],[-18.98,0,-7],[-18.98,.14,-7],[-18.98,.14,-17]],mix('#5a4630','#241c12'));
    poly([[-19,0,-16.98],[-12,0,-16.98],[-12,.14,-16.98],[-19,.14,-16.98]],mix('#5a4630','#241c12'));
    poly([[-19,0,-7.02],[-12,0,-7.02],[-12,.14,-7.02],[-19,.14,-7.02]],mix('#5a4630','#241c12'));
    for(let z=-16;z<=-8;z+=2)line3([-18.96,.14,z],[-18.96,3.55,z],'rgba(150,118,74,.35)',1.2);
    for(let x=-18;x<=-13;x+=1.7){
     line3([x,.14,-16.96],[x,3.55,-16.96],'rgba(150,118,74,.30)',1.2);
     line3([x,.14,-7.04],[x,3.55,-7.04],'rgba(150,118,74,.30)',1.2)}
    line3([-18.96,2.62,-17],[-18.96,2.62,-7],'rgba(201,163,92,.55)',1.6); // brass picture rail
    // framed sea-gradient art on the north wall + wall clock
    poly([[-18.55,1.55,-16.95],[-17.15,1.55,-16.95],[-17.15,2.55,-16.95],[-18.55,2.55,-16.95]],
     mix('#1b8ab8','#06304a'),'rgba(232,207,150,.85)',2);
    for(let i=0;i<4;i++){let prev=null;
     for(let x=-18.45;x<=-17.25;x+=.2){
      const pt=[x,1.78+i*.20+Math.sin(x*3.4+i)*.05,-16.93];
      if(prev)line3(prev,pt,'rgba(220,245,255,.65)',1.5);prev=pt}}
    {const c=proj([-12.75,2.85,-16.93]);if(c){ctx.fillStyle='#fdf6e3';
     ctx.beginPath();ctx.arc(c[0],c[1],.21*c[2],0,7);ctx.fill();
     ctx.strokeStyle='#5a4630';ctx.lineWidth=Math.max(1.4,.025*c[2]);ctx.stroke();
     const hh=t*.02,mm=t*.24;
     ctx.strokeStyle='#2c363c';ctx.lineCap='round';
     ctx.beginPath();ctx.moveTo(c[0],c[1]);
     ctx.lineTo(c[0]+Math.sin(hh)*.11*c[2],c[1]-Math.cos(hh)*.11*c[2]);ctx.stroke();
     ctx.beginPath();ctx.moveTo(c[0],c[1]);
     ctx.lineTo(c[0]+Math.sin(mm)*.16*c[2],c[1]-Math.cos(mm)*.16*c[2]);ctx.stroke()}}
    [[-18.6,-7.06],[-12.6,-7.06]].forEach(([sx,sz])=>{ // sconces by lagoon window
     const c=proj([sx,2.5,sz]);if(c){drawGlow(c[0],c[1],.55*c[2],.45+.5*nf);
      ctx.fillStyle='#ffe9b8';ctx.beginPath();
      ctx.ellipse(c[0],c[1],.07*c[2],.13*c[2],0,0,7);ctx.fill()}});
    // dolphin lagoon swimming past the south lobby window
    dolphinLagoon(-18.6,-12.4,.55,3.25,-6.97,1);
    poly([[-18.15,3.28,-6.98],[-14.65,3.28,-6.98],[-14.65,3.58,-6.98],[-18.15,3.58,-6.98]],
     mix('#0d4a6e','#07293e'),'rgba(232,207,150,.9)',1.6);
    signText([-18.05,3.56,-6.96],[3.30,0,0],[0,-.28,0],
     [['ドルフィンラグーン（プール）',.205,.175,'#ffffff']]);
    // sliding glass door in the lobby south wall, straight out onto
    // the pool deck: the dolphins are in an outdoor pool, not a tank,
    // and you can walk out and get in with them
    poly([[-14.4,0,-6.96],[-13.2,0,-6.96],[-13.2,2.5,-6.96],[-14.4,2.5,-6.96]],
     'rgba(170,225,250,.28)');
    line3([-14.4,0,-6.95],[-14.4,2.5,-6.95],'rgba(70,90,100,.95)',3);
    line3([-13.2,0,-6.95],[-13.2,2.5,-6.95],'rgba(70,90,100,.95)',3);
    line3([-13.8,0,-6.95],[-13.8,2.5,-6.95],'rgba(70,90,100,.8)',2.2);
    line3([-14.4,2.5,-6.95],[-13.2,2.5,-6.95],'rgba(70,90,100,.95)',3);
    line3([-13.92,.95,-6.93],[-13.92,1.35,-6.93],'#c9a35c',3);
    line3([-13.68,.95,-6.93],[-13.68,1.35,-6.93],'#c9a35c',3);
    poly([[-14.48,2.58,-6.96],[-13.12,2.58,-6.96],[-13.12,2.92,-6.96],[-14.48,2.92,-6.96]],
     mix('#0d4a6e','#07293e'),'rgba(232,207,150,.9)',1.6);
    signText([-14.42,2.90,-6.94],[1.24,0,0],[0,-.30,0],
     [['プール入口',.215,.19,'#ffffff']]);
    poly([[-14.4,.02,-7.0],[-13.2,.02,-7.0],[-13.2,.02,-6.45],[-14.4,.02,-6.45]],
     mix('#8a9aa2','#333e44')); // threshold / wet deck strip
    for(let i=0;i<5;i++)dot3(-14.05+i*.16,.035,-6.72+((i*37)%3)*.12,.045,
     'rgba(190,228,250,.55)'); // wet footprints by the door
    elevatorDoors(-14.6,-13.2,-16.96,'エレベーター｜4階・412号室');
    elevatorDoors(-16.6,-15.4,-16.96,'エレベーター');
    poly([[-18.97,2.32,-14.25],[-18.97,2.32,-9.75],[-18.97,3.38,-9.75],[-18.97,3.38,-14.25]],
     mix('#f2ece0','#38342c'),'rgba(201,163,92,.9)',2); // wall panel behind the desk
    signText([-18.95,3.34,-14.15],[0,0,4.30],[0,-1.00,0],
     [['うみかぜホテル',.44,.40,'#0d4a6e'],['フロント',.84,.26,'#8a6a3a']]);
    // staff behind the desk (drawn first, counter occludes them)
    person3('visitor-1',-18.3,-13.3,165,false);
    person3('visitor-5',-18.3,-10.7,160,false);
    box3(-18.65,-17.3,0,1.08,-14.85,-9.15,'#8a653c','#5a3d22','#6b4a2a');
    box3(-18.75,-17.2,1.08,1.15,-14.95,-9.05,'#e8dfca','#cbbfa4','#d8cbb2');
    sprite3('manpuku-orca',-17.85,1.42,-12,.48,false);
    box3(-17.95,-17.55,1.15,1.5,-13.9,-13.55,'#2e4a5e','#1d3444','#26404f'); // desk terminal
    for(let z=-14.7;z<=-9.3;z+=.34) // vertical timber slats on desk front
     line3([-17.28,.10,z],[-17.28,1.04,z],'rgba(232,207,150,.38)',1.5);
    line3([-17.27,1.06,-14.85],[-17.27,1.06,-9.15],'rgba(232,207,150,.8)',2);
    dot3(-17.24,.62,-12,.16,'rgba(201,163,92,.95)'); // brass crest
    dot3(-17.24,.62,-12,.10,mix('#14506e','#0a2c3e'));
    box3(-17.95,-17.55,1.15,1.5,-10.45,-10.1,'#2e4a5e','#1d3444','#26404f'); // 2nd terminal
    [[-13.72],[-10.28]].forEach(([mz])=> // glowing monitor screens
     poly([[-17.53,1.20,mz-.15],[-17.53,1.20,mz+.15],[-17.53,1.46,mz+.15],[-17.53,1.46,mz-.15]],
      'rgba(140,220,250,'+(.55+.3*nf)+')'));
    box3(-17.85,-17.45,1.15,1.19,-12.55,-12.15,'#fdf6e3','#d8cbb2','#e8dfca'); // guest register
    for(let i=0;i<4;i++) // key cards fanned on the counter
     poly([[-17.75+i*.09,1.16,-11.55+i*.05],[-17.62+i*.09,1.16,-11.55+i*.05],
           [-17.62+i*.09,1.16,-11.38+i*.05],[-17.75+i*.09,1.16,-11.38+i*.05]],
      ['#14506e','#2e8ab8','#c9a35c','#e85a6a'][i]);
    {const c=proj([-17.6,1.22,-13.05]);if(c){ctx.fillStyle='#e8cf96'; // service bell
     ctx.beginPath();ctx.ellipse(c[0],c[1],.075*c[2],.05*c[2],0,0,7);ctx.fill();
     dot3(-17.6,1.30,-13.05,.022,'#8a6a3a')}}
    {const c=proj([-17.7,1.15,-14.35]);if(c){ // orchid in a ceramic pot
     ctx.fillStyle=mix('#fdf6e3','#4a463c');ctx.beginPath();
     ctx.ellipse(c[0],c[1]-.07*c[2],.11*c[2],.09*c[2],0,0,7);ctx.fill();
     ctx.strokeStyle='#2e7d4f';ctx.lineWidth=Math.max(1.2,.02*c[2]);
     ctx.beginPath();ctx.moveTo(c[0],c[1]-.12*c[2]);
     ctx.quadraticCurveTo(c[0]+.10*c[2],c[1]-.42*c[2],c[0]+.20*c[2],c[1]-.52*c[2]);ctx.stroke();
     for(let i=0;i<5;i++){ctx.fillStyle=i%2?'#f2c9dd':'#ffffff';ctx.beginPath();
      ctx.ellipse(c[0]+(.05+i*.045)*c[2],c[1]-(.34+i*.05)*c[2],
       .055*c[2],.04*c[2],.6,0,7);ctx.fill()}}}
    // two blue whirlpool pillars
    [[-14.5],[-9.5]].forEach(([pz])=>{
     box3(-15.85,-15.15,0,3.6,pz-.35,pz+.35,'#14506e','#1b6e9e','#0d4a6e');
     for(let i=0;i<6;i++)
      line3([-15.13,.3+i*.55,pz-.32],[-15.13,.62+i*.55,pz+.32],
       'rgba(170,230,250,.75)',2.4)});
    // lounge sofas, tables, lamps, planters, guests, luggage
    [[-15.45],[-8.5]].forEach(([sz])=>{
     box3(-16.6,-14.4,.18,.55,sz-.45,sz+.45,'#2e6e8c','#1d4a5e','#265e78');
     box3(-16.6,-14.4,.55,1.0,sz+(sz<-12?-.45:.18),sz+(sz<-12?-.18:.45),
      '#2e6e8c','#1d4a5e','#265e78');
     box3(-16.1,-14.9,.42,.5,sz+(sz<-12?1.05:-1.35),sz+(sz<-12?1.65:-.75),
      '#e8dfca','#cbbfa4','#d8cbb2')});
    [[-18.55,-16.55],[-12.55,-16.55],[-18.55,-7.45]].forEach(([px,pz])=>{
     box3(px-.32,px+.32,0,.5,pz-.32,pz+.32,'#546a78','#3d4f5a','#465c68');
     const c=proj([px,.5,pz]);if(c){ctx.strokeStyle='#2e7d4f';ctx.lineCap='round';
      for(let j=0;j<7;j++){ctx.lineWidth=Math.max(1.4,.03*c[2]);
       const a2=j/7*Math.PI*2;ctx.beginPath();ctx.moveTo(c[0],c[1]);
       ctx.quadraticCurveTo(c[0]+Math.cos(a2)*.3*c[2],c[1]-.5*c[2],
        c[0]+Math.cos(a2)*.44*c[2],c[1]-.72*c[2]);ctx.stroke()}}});
    [[-15.45],[-8.5]].forEach(([sz])=>{ // cushions + throw on the sofas
     [[-16.25,'#f2b83a'],[-15.45,'#e85a6a'],[-14.65,'#7fc8e8']].forEach(([cx2,col])=>
      box3(cx2-.24,cx2+.24,.55,.86,sz+(sz<-12?-.40:.14),sz+(sz<-12?-.16:.40),
       col,col,col));
     poly([[-16.45,.57,sz-.42],[-15.85,.57,sz-.42],[-15.85,.57,sz+.42],[-16.45,.57,sz+.42]],
      'rgba(253,246,227,.85)')});
    [[-14.05,-14.6],[-14.05,-9.4]].forEach(([ax,az])=>{ // armchairs facing in
     shadow3(ax,az,.55,.55,.20);
     box3(ax-.42,ax+.42,.18,.52,az-.42,az+.42,'#8a653c','#6b4a2a','#75522e');
     box3(ax+.18,ax+.42,.52,.98,az-.42,az+.42,'#8a653c','#6b4a2a','#75522e');
     box3(ax-.42,ax+.42,.52,.68,az-.42,az-.28,'#75522e','#5e4022','#6b4a2a');
     box3(ax-.42,ax+.42,.52,.68,az+.28,az+.42,'#75522e','#5e4022','#6b4a2a');
     box3(ax-.30,ax+.14,.52,.62,az-.28,az+.28,'#e8dfca','#d8cbb2','#e0d4bc')});
    poly([[-16.9,.028,-16.15],[-13.9,.028,-16.15],[-13.9,.028,-14.55],[-16.9,.028,-14.55]],
     mix('#7a4a5e','#2e1c24')); // lounge rugs
    poly([[-16.9,.028,-9.45],[-13.9,.028,-9.45],[-13.9,.028,-7.85],[-16.9,.028,-7.85]],
     mix('#7a4a5e','#2e1c24'));
    [[-15.5,-14.35],[-15.5,-9.65]].forEach(([tx,tz])=>{ // book + cup on tables
     box3(tx-.16,tx+.16,.50,.545,tz-.12,tz+.12,'#14506e','#0d3a5c','#124a66');
     dot3(tx+.34,.56,tz+.1,.055,'#ffffff');dot3(tx+.34,.585,tz+.1,.04,'#6b4a2a')});
    person3('visitor-back-1',-14.6,-12.6,168,false); // photographing the dolphins
    person3('visitor-back-6',-14.05,-12.45,116,false);
    person3('visitor-back-6',-15.2,-7.85,162,false); // watching the dolphins
    person3('visitor-back-7',-13.6,-15.6,170,false);
    [[-14.6,-12.6],[-14.05,-12.45],[-15.2,-7.85],[-13.6,-15.6],[-16.55,-11.2],[-16.15,-11.05]]
     .forEach(([gx,gz])=>shadow3(gx,gz,.34,.20,.24));
    person3('visitor-back-1',-16.55,-11.2,166,false); // checking in
    person3('visitor-back-6',-16.15,-11.05,112,false);
    person3('visitor-back-3',-14.35,-7.8,164,false); // watching dolphins together
    box3(-14.15,-13.75,0,.62,-12.15,-11.85,'#7a4a5e','#5e3848','#6b4254'); // suitcase
    box3(-14.1,-13.8,.62,.92,-12.1,-11.9,'#2e6e8c','#1d4a5e','#265e78');
    line3([-13.74,.06,-12.0],[-13.74,.56,-12.0],'rgba(240,248,250,.7)',1.6);
    line3([-13.79,.66,-12.0],[-13.79,.88,-12.0],'rgba(240,248,250,.7)',1.6);
    dot3(-13.72,.30,-11.92,.045,'#f2b83a'); // luggage tag
    {const c=proj([-12.55,0,-14.55]);if(c){const u=c[2]; // brass bell cart
     shadow3(-12.55,-14.55,.55,.4,.22);
     ctx.strokeStyle='#c9a35c';ctx.lineWidth=Math.max(1.6,.035*u);ctx.lineCap='round';
     ctx.beginPath();ctx.moveTo(c[0]-.36*u,c[1]);ctx.lineTo(c[0]-.36*u,c[1]-1.38*u);
     ctx.quadraticCurveTo(c[0],c[1]-1.76*u,c[0]+.36*u,c[1]-1.38*u);
     ctx.lineTo(c[0]+.36*u,c[1]);ctx.stroke();
     ctx.fillStyle=mix('#14506e','#0a2c3e');ctx.fillRect(c[0]-.29*u,c[1]-.66*u,.58*u,.62*u);
     ctx.fillStyle=mix('#8c2f3e','#3d141c');ctx.fillRect(c[0]-.24*u,c[1]-1.10*u,.48*u,.42*u);
     dot3(-12.55,1.62,-14.55,.05,'#e8cf96',.4)}}
    box3(-12.62,-12.28,0,1.08,-9.05,-8.72,'#5a3d22','#4a3018','#654626'); // concierge stand
    poly([[-12.64,.78,-9.0],[-12.64,.78,-8.77],[-12.64,1.02,-8.77],[-12.64,1.02,-9.0]],
     mix('#0d3a5c','#061e30'));
    line3([-12.78,0,-9.18],[-12.78,1.02,-9.18],'rgba(90,110,120,.95)',2.4);
    line3([-12.78,0,-8.58],[-12.78,1.02,-8.58],'rgba(90,110,120,.95)',2.4);
    poly([[-12.78,1.02,-9.44],[-12.78,1.02,-8.32],[-12.78,1.36,-8.32],[-12.78,1.36,-9.44]],
     mix('#0d3a5c','#061e30'),'rgba(232,207,150,.9)',1.6);
    signText([-12.80,1.34,-8.40],[0,0,-.98],[0,-.30,0],
     [['コンシェルジュ',.205,.105,'#fdf6e3']]);
    box3(-18.35,-17.85,0,.52,-7.62,-7.18,'#a9744a','#7a5632','#8a653c'); // towel basket
    [[-18.22],[-18.0]].forEach(([tx])=>
     box3(tx-.09,tx+.09,.52,.66,-7.55,-7.25,'#ffffff','#e8e4da','#f2eee4'));
    [[-16.8,-15.6],[-16.8,-8.4]].forEach(([lx,lz])=>{
     line3([lx,0,lz],[lx,1.55,lz],'#3a2c1c',2.6);
     const c=proj([lx,1.62,lz]);if(c){drawGlow(c[0],c[1],.7*c[2],.9);
      ctx.fillStyle='#ffe9b8';ctx.beginPath();
      ctx.ellipse(c[0],c[1],.16*c[2],.11*c[2],0,0,7);ctx.fill()}});
    // ceiling video: fish silhouettes drifting over the wave panel,
    // colour deepening at night like a real lobby installation
    for(let i=0;i<7;i++){const fx=-18.1+((t*.14+i*1.37)%5.4),
      fz=-15.4+(i%4)*1.9+Math.sin(t*.5+i)*.3;
     const c=proj([fx,3.55,fz]);if(!c)continue;const u=c[2];
     ctx.fillStyle='rgba(170,230,250,'+(.5+.3*Math.sin(t+i))+')';
     ctx.beginPath();ctx.ellipse(c[0],c[1],.30*u,.09*u,0,0,7);ctx.fill();
     ctx.beginPath();ctx.moveTo(c[0]-.30*u,c[1]);
     ctx.lineTo(c[0]-.48*u,c[1]-.13*u);ctx.lineTo(c[0]-.48*u,c[1]+.13*u);
     ctx.closePath();ctx.fill()}
    // check-in queue rope, brochure rack, floor guide, elevator lamps
    [[-16.9,-13.9],[-16.9,-12],[-16.9,-10.1]].forEach(([px,pz])=>{
     line3([px,0,pz],[px,.92,pz],'#c9a35c',2.6);
     const c=proj([px,.95,pz]);if(c){ctx.fillStyle='#e8cf96';ctx.beginPath();
      ctx.arc(c[0],c[1],Math.max(1.6,.045*c[2]),0,7);ctx.fill()}});
    line3([-16.9,.88,-13.9],[-16.9,.80,-12],'rgba(20,80,110,.9)',2.6);
    line3([-16.9,.80,-12],[-16.9,.88,-10.1],'rgba(20,80,110,.9)',2.6);
    box3(-12.55,-12.25,0,1.45,-15.9,-15.1,'#5a3d22','#4a3018','#654626');
    for(let r2=0;r2<3;r2++)for(let cI=0;cI<3;cI++)
     poly([[-12.57,.35+r2*.38,-15.82+cI*.26],[-12.57,.35+r2*.38,-15.60+cI*.26],
           [-12.57,.66+r2*.38,-15.60+cI*.26],[-12.57,.66+r2*.38,-15.82+cI*.26]],
      ['#e85a6a','#2e9e57','#f2b83a'][(r2+cI)%3]);
    poly([[-12.58,1.45,-16.00],[-12.58,1.45,-15.00],[-12.58,1.74,-15.00],[-12.58,1.74,-16.00]],
     mix('#0d3a5c','#061e30'),'rgba(232,207,150,.9)',1.6);
    signText([-12.60,1.72,-15.08],[0,0,-.84],[0,-.27,0],
     [['館内ガイド',.19,.14,'#fdf6e3']]);
    poly([[-12.06,1.15,-16.45],[-12.06,1.15,-14.55],[-12.06,2.35,-14.55],[-12.06,2.35,-16.45]],
     mix('#0d3a5c','#061e30'),'rgba(201,163,92,.8)',1.6);
    signText([-12.08,2.32,-14.63],[0,0,-1.74],[0,-1.14,0],
     [['フロアガイド',.27,.19,'#bfe6f7'],['4F 客室 412号室',.55,.175,'#fdf6e3'],
      ['1F ロビー',.81,.165,'#e8cf96'],['ドルフィンラグーン',1.06,.15,'#e8cf96']]);
    [[-13.9],[-16.0]].forEach(([ez],ei)=>{
     const c=proj([ez,2.86,-16.9]);if(!c)return;
     ctx.fillStyle=ei?'#3a4a52':'#7dff9a';ctx.beginPath();
     ctx.arc(c[0],c[1],Math.max(1.8,.05*c[2]),0,7);ctx.fill()});
    // ceiling-hung direction sign facing the entrance doors
    line3([-13.2,3.6,-13.1],[-13.2,3.22,-13.1],'rgba(90,110,120,.95)',2.4);
    line3([-13.2,3.6,-10.9],[-13.2,3.22,-10.9],'rgba(90,110,120,.95)',2.4);
    poly([[-13.2,2.58,-13.45],[-13.2,2.58,-10.55],[-13.2,3.22,-10.55],[-13.2,3.22,-13.45]],
     mix('#0d3a5c','#061e30'),'rgba(232,207,150,.9)',1.8);
    signText([-13.18,3.20,-13.35],[0,0,2.70],[0,-.60,0],
     [['フロント・エレベーター ←',.26,.17,'#fdf6e3'],
      ['ドルフィンラグーン →',.52,.17,'#bfe6f7']]);
    hotelLobbyFinish();
   }else{
    // ===== 4F: corridor, only room 412 open =====
    ctx.fillStyle=mix('#241c14','#100c08');ctx.fillRect(0,0,W,H);
    poly([[-20.2,0,-17],[-12,0,-17],[-12,0,-7],[-20.2,0,-7]],mix('#8a6a48','#33281c'));
    poly([[-13.75,.02,-17],[-12.25,.02,-17],[-12.25,.02,-7],[-13.75,.02,-7]],
     mix('#14506e','#0a2c3e')); // corridor carpet
    poly([[-20.2,2.9,-17],[-12,2.9,-17],[-12,2.9,-7],[-20.2,2.9,-7]],mix('#f2ece0','#38342c'));
    poly([[-12,0,-17],[-12,0,-7],[-12,2.9,-7],[-12,2.9,-17]],mix('#e9dfca','#403a30'));
    poly([[-20.2,0,-17],[-12,0,-17],[-12,2.9,-17],[-20.2,2.9,-17]],mix('#e2d6bc','#38332a'));
    [[-17,-11.2],[-9.8,-7]].forEach(([za,zb])=>
     poly([[-13.8,0,za],[-13.8,0,zb],[-13.8,2.9,zb],[-13.8,2.9,za]],mix('#e9dfca','#403a30')));
    poly([[-13.8,2.15,-11.2],[-13.8,2.15,-9.8],[-13.8,2.9,-9.8],[-13.8,2.9,-11.2]],
     mix('#e9dfca','#403a30'));
    elevatorDoors(-14.6,-13.2,-16.96,'エレベーター｜ロビーへ');
    const closedDoor=(x,zc,num)=>{
     poly([[x,0,zc-.48],[x,0,zc+.48],[x,2.12,zc+.48],[x,2.12,zc-.48]],
      mix('#7a5632','#3a2c1c'));
     poly([[x+(x<-13? .02:-.02),1.45,zc-.31],[x+(x<-13? .02:-.02),1.45,zc+.31],
           [x+(x<-13? .02:-.02),1.95,zc+.31],[x+(x<-13? .02:-.02),1.95,zc-.31]],
      mix('#14506e','#0a2c3e')); // sea-photo room plate
     if(x<-13)signText([x+.04,1.93,zc-.27],[0,0,.54],[0,-.46,0],
       [[num,.34,.24,'#ffffff']]);
     else signText([x-.04,1.93,zc+.27],[0,0,-.54],[0,-.46,0],
       [[num,.34,.24,'#ffffff']])};
    closedDoor(-13.79,-15.6,'410');closedDoor(-13.79,-14.1,'411');
    closedDoor(-13.79,-8.5,'413');
    closedDoor(-12.01,-14.6,'415');closedDoor(-12.01,-11.6,'416');
    closedDoor(-12.01,-8.6,'417');
    // 412 plate beside the open door
    poly([[-13.78,1.40,-11.78],[-13.78,1.40,-11.12],[-13.78,2.00,-11.12],[-13.78,2.00,-11.78]],
     mix('#14506e','#0a2c3e'),'rgba(232,207,150,.85)',1.6);
    signText([-13.76,1.97,-11.74],[0,0,.58],[0,-.54,0],
     [['412',.38,.27,'#ffffff']]);
    // corridor direction sign + carpet border + wall sconces
    poly([[-12.06,1.85,-13.4],[-12.06,1.85,-11.6],[-12.06,2.45,-11.6],[-12.06,2.45,-13.4]],
     mix('#0d3a5c','#061e30'),'rgba(201,163,92,.8)',1.4);
    signText([-12.08,2.43,-11.68],[0,0,-1.64],[0,-.56,0],
     [['410・411 北側',.24,.17,'#fdf6e3'],['412・413 南側',.48,.17,'#bfe6f7']]);
    // ceiling-hung sign by the elevator, pointing down the corridor
    line3([-13.55,2.9,-15.95],[-13.55,2.72,-15.95],'rgba(90,110,120,.95)',2.2);
    line3([-12.45,2.9,-15.95],[-12.45,2.72,-15.95],'rgba(90,110,120,.95)',2.2);
    poly([[-13.78,2.34,-15.95],[-12.22,2.34,-15.95],[-12.22,2.72,-15.95],[-13.78,2.72,-15.95]],
     mix('#0d3a5c','#061e30'),'rgba(232,207,150,.9)',1.6);
    signText([-13.70,2.70,-15.93],[1.40,0,0],[0,-.36,0],
     [['412号室 奥へ',.25,.18,'#fdf6e3']]);
    line3([-13.68,.035,-16.9],[-13.68,.035,-7.1],'rgba(232,207,150,.55)',1.6);
    line3([-12.32,.035,-16.9],[-12.32,.035,-7.1],'rgba(232,207,150,.55)',1.6);
    [-15.2,-12.2,-9.2].forEach(zz=>{const c=proj([-12.08,2.15,zz]);
     if(c){drawGlow(c[0],c[1],.5*c[2],.8);ctx.fillStyle='#ffe9b8';
      ctx.beginPath();ctx.ellipse(c[0],c[1],.05*c[2],.11*c[2],0,0,7);ctx.fill()}});
    [-15,-12,-9].forEach(zz=>{const c=proj([-13,2.82,zz]);
     if(c){drawGlow(c[0],c[1],.62*c[2],.85);
      ctx.fillStyle='#ffe9b8';ctx.beginPath();
      ctx.ellipse(c[0],c[1],.14*c[2],.045*c[2],0,0,7);ctx.fill()}});
    // carpet wave pattern, skirting, panel seams, ceiling vents
    for(let r2=0;r2<3;r2++){let prev=null;
     for(let z=-16.7;z<=-7.3;z+=.45){
      const pt=[-13.35+r2*.42+Math.sin(z*1.8+r2)*.07,.04,z];
      if(prev)line3(prev,pt,'rgba(140,220,250,.30)',1.3);prev=pt}}
    poly([[-13.79,0,-17],[-13.79,0,-7],[-13.79,.13,-7],[-13.79,.13,-17]],mix('#5a4630','#241c12'));
    poly([[-12.01,0,-17],[-12.01,0,-7],[-12.01,.13,-7],[-12.01,.13,-17]],mix('#5a4630','#241c12'));
    for(let z=-16;z<=-8;z+=1.6){
     line3([-12.02,.13,z],[-12.02,2.85,z],'rgba(150,118,74,.30)',1.1);
     if(z<-11.4||z>-9.6)line3([-13.78,.13,z],[-13.78,2.85,z],'rgba(150,118,74,.30)',1.1)}
    line3([-12.02,2.30,-17],[-12.02,2.30,-7],'rgba(201,163,92,.5)',1.5);
    [[-14.6],[-10.6]].forEach(([vz])=>{
     poly([[-13.35,2.885,vz-.32],[-12.65,2.885,vz-.32],[-12.65,2.885,vz+.32],[-13.35,2.885,vz+.32]],
      mix('#b9c6cc','#333e44'));
     for(let i=-2;i<=2;i++)line3([-13.28,2.88,vz+i*.12],[-12.72,2.88,vz+i*.12],
      'rgba(70,85,95,.7)',1)});
    // door frames, lever handles, key-card readers, DND signs
    [[-13.78,-15.6,1],[-13.78,-14.1,1],[-13.78,-8.5,1],
     [-12.02,-14.6,-1],[-12.02,-11.6,-1],[-12.02,-8.6,-1]].forEach(([dx,dz,sd])=>{
     line3([dx,0,dz-.52],[dx,2.16,dz-.52],'rgba(90,64,36,.85)',2.2);
     line3([dx,0,dz+.52],[dx,2.16,dz+.52],'rgba(90,64,36,.85)',2.2);
     line3([dx,2.16,dz-.52],[dx,2.16,dz+.52],'rgba(90,64,36,.85)',2.2);
     line3([dx+sd*.03,1.02,dz+.30],[dx+sd*.03,1.02,dz+.46],'#c9a35c',2.6);
     dot3(dx+sd*.04,1.02,dz+.30,.035,'#8a6a3a');
     poly([[dx+sd*.02,1.28,dz+.36],[dx+sd*.02,1.28,dz+.50],
           [dx+sd*.02,1.52,dz+.50],[dx+sd*.02,1.52,dz+.36]],mix('#2c363c','#141c22'));
     dot3(dx+sd*.045,1.46,dz+.43,.022,'#7dff9a',.4)});
    poly([[-13.76,1.02,-14.42],[-13.76,1.02,-14.24],[-13.76,1.34,-14.24],[-13.76,1.34,-14.42]],
     '#fdf6e3'); // do-not-disturb card on 411
    dot3(-13.74,1.26,-14.33,.03,'#e85a6a');
    // open 412 door: frame, handle, key reader, closer arm
    line3([-13.79,0,-11.24],[-13.79,2.18,-11.24],'rgba(90,64,36,.9)',2.4);
    line3([-13.79,0,-9.76],[-13.79,2.18,-9.76],'rgba(90,64,36,.9)',2.4);
    line3([-13.79,2.18,-11.24],[-13.79,2.18,-9.76],'rgba(90,64,36,.9)',2.4);
    line3([-13.76,1.02,-11.02],[-13.76,1.02,-10.86],'#c9a35c',2.6);
    poly([[-13.77,1.28,-11.12],[-13.77,1.28,-10.98],[-13.77,1.52,-10.98],[-13.77,1.52,-11.12]],
     mix('#2c363c','#141c22'));
    dot3(-13.75,1.46,-11.05,.022,'#7dff9a',.5);
    line3([-13.80,2.24,-10.9],[-13.55,2.10,-10.35],'rgba(120,140,150,.9)',2);
    // housekeeping cart with folded towels + linen bag, fire extinguisher,
    // exit sign, framed sea art, elevator-hall plant
    shadow3(-12.3,-8.75,.42,.55,.22);
    box3(-12.55,-12.05,.18,1.02,-9.15,-8.35,'#8a9aa2','#5a6a72','#72828c');
    [[-9.0],[-8.75],[-8.5]].forEach(([tz],i)=>
     box3(-12.50,-12.10,1.02,1.16,tz-.10,tz+.10,
      ['#ffffff','#bfe6f7','#f2c9dd'][i],'#d8e2e6','#e8eef0'));
    box3(-12.52,-12.08,.25,.78,-8.32,-8.12,'#e8dfca','#cbbfa4','#d8cbb2');
    [[-12.48,-9.05],[-12.12,-9.05],[-12.48,-8.45],[-12.12,-8.45]].forEach(([wx,wz])=>
     dot3(wx,.09,wz,.07,'#2c363c'));
    {const c=proj([-12.18,0,-13.05]);if(c){const u=c[2];
     shadow3(-12.18,-13.05,.18,.14,.25);
     ctx.fillStyle='#c93a30';ctx.beginPath();
     ctx.ellipse(c[0],c[1]-.26*u,.09*u,.26*u,0,0,7);ctx.fill();
     ctx.fillStyle='#2c363c';ctx.fillRect(c[0]-.025*u,c[1]-.60*u,.05*u,.10*u);
     ctx.strokeStyle='#2c363c';ctx.lineWidth=Math.max(1.2,.02*u);
     ctx.beginPath();ctx.moveTo(c[0],c[1]-.55*u);
     ctx.quadraticCurveTo(c[0]+.14*u,c[1]-.48*u,c[0]+.13*u,c[1]-.30*u);ctx.stroke()}}
    poly([[-12.04,2.42,-16.75],[-12.04,2.42,-15.83],[-12.04,2.72,-15.83],[-12.04,2.72,-16.75]],
     mix('#1d7a4a','#0d3a24'),'rgba(160,255,200,.6)',1.4);
    signText([-12.06,2.70,-15.90],[0,0,-.78],[0,-.28,0],
     [['非常口 →',.20,.15,'#ffffff']]);
    poly([[-12.03,1.45,-10.55],[-12.03,1.45,-9.55],[-12.03,2.25,-9.55],[-12.03,2.25,-10.55]],
     mix('#1b8ab8','#06304a'),'rgba(232,207,150,.85)',2);
    for(let i=0;i<3;i++){let prev=null;
     for(let z=-10.45;z<=-9.65;z+=.16){
      const pt=[-12.01,1.68+i*.20+Math.sin(z*4+i)*.04,z];
      if(prev)line3(prev,pt,'rgba(220,245,255,.65)',1.4);prev=pt}}
    box3(-12.62,-12.18,0,.48,-16.75,-16.31,'#546a78','#3d4f5a','#465c68');
    {const c=proj([-12.4,.48,-16.53]);if(c){ctx.strokeStyle='#2e7d4f';ctx.lineCap='round';
     for(let j=0;j<7;j++){ctx.lineWidth=Math.max(1.3,.028*c[2]);
      const a2=j/7*Math.PI*2;ctx.beginPath();ctx.moveTo(c[0],c[1]);
      ctx.quadraticCurveTo(c[0]+Math.cos(a2)*.28*c[2],c[1]-.46*c[2],
       c[0]+Math.cos(a2)*.40*c[2],c[1]-.66*c[2]);ctx.stroke()}}}
    hotelCorridorFinish();
    const drawRoom412=()=>{
     if(camX<-20.15){ // on the balcony: full ocean view backdrop
      const sky2=ctx.createLinearGradient(0,0,0,H*.62);
      sky2.addColorStop(0,mix('#3d8fd1','#04101f'));
      sky2.addColorStop(.7,mix('#9fd2ee','#0a2438'));
      sky2.addColorStop(1,mix('#e8f4f8','#12344a'));
      const hz2=clamp(H*(.52+pitchE*.30),H*.18,H*.78),par=-Math.sin(yawE)*W*.38;
      ctx.fillStyle=sky2;ctx.fillRect(0,0,W,hz2+H*.1);
      const sea=ctx.createLinearGradient(0,hz2,0,H);
      sea.addColorStop(0,mix('#2e9ec9','#06304a'));
      sea.addColorStop(1,mix('#0d5e8c','#04263c'));
      ctx.fillStyle=sea;ctx.fillRect(0,hz2,W,H-hz2);
      ctx.fillStyle=mix('#eaf7fd','#1d4a66');ctx.fillRect(0,hz2-2,W,3);
      const sunX2=W*.62-Math.sin(yawE)*W*.3;
      if(nf<.9){ctx.save();ctx.globalAlpha=1-nf;drawGlow(sunX2,H*.20,110,.85);
       ctx.fillStyle='#fff7dc';ctx.beginPath();ctx.arc(sunX2,H*.20,24,0,7);
       ctx.fill();ctx.restore()}
      if(nf>.05){ctx.save();ctx.globalAlpha=nf;
       for(let i=0;i<60;i++){ctx.fillStyle='rgba(255,255,255,.8)';
        ctx.fillRect(((i*137.5)%W+W)%W,(i*53.7)%(H*.4),1.6,1.6)}
       ctx.fillStyle='#f4f7e8';ctx.beginPath();ctx.arc(sunX2,H*.18,15,0,7);
       ctx.fill();ctx.restore()}
      ctx.fillStyle=mix('#5a7d8c','#0d2436');ctx.beginPath();
      ctx.ellipse(W*.84+par,hz2,W*.17,H*.035,0,Math.PI,0);ctx.fill(); // island
      ctx.fillStyle=mix('#fdf6e3','#8a9aa2');
      ctx.fillRect(W*.24+par,hz2-H*.02,W*.07,H*.018); // ship
      ctx.fillStyle=mix('#c93a30','#5e1c18');ctx.fillRect(W*.235+par,hz2-H*.003,W*.08,H*.008);
      for(let i=0;i<34;i++){const gy=hz2+H*.02+((i*53)%100)/100*(H-hz2-H*.04),
        gx=sunX2+Math.sin(i*7.3+t*.4)*W*.04*(0.4+(gy-hz2)/H);
       ctx.strokeStyle='rgba(255,244,200,'+(.2+.55*(1-nf))+')';ctx.lineWidth=1.8;
       ctx.beginPath();ctx.moveTo(gx-10-(gy-hz2)*.06,gy);
       ctx.lineTo(gx+10+(gy-hz2)*.06,gy);ctx.stroke()}
      ctx.strokeStyle='rgba(255,255,255,.55)';ctx.lineWidth=1.4;
      for(let i=0;i<26;i++){const wy=hz2+H*.03+((i*71)%100)/100*(H-hz2-H*.06),
        wx=(((i*173+t*14)%100)+100)%100/100*W;
       ctx.beginPath();ctx.moveTo(wx,wy);ctx.lineTo(wx+16,wy);ctx.stroke()}
      // lighthouse on the island, lit at night
      ctx.fillStyle=mix('#f2ece0','#4a463c');
      ctx.fillRect(W*.845+par,hz2-H*.075,W*.012,H*.075);
      ctx.fillStyle='#c93a30';ctx.fillRect(W*.845+par,hz2-H*.075,W*.012,H*.018);
      ctx.fillRect(W*.845+par,hz2-H*.045,W*.012,H*.016);
      if(nf>.15){ctx.save();ctx.globalAlpha=.55*nf;ctx.fillStyle='#ffe9b8';
       ctx.beginPath();ctx.moveTo(W*.851+par,hz2-H*.082);
       ctx.lineTo(W*.851+par+Math.cos(t*.5)*W*.30,hz2-H*.082+Math.sin(t*.5)*H*.05);
       ctx.lineTo(W*.851+par+Math.cos(t*.5+.12)*W*.30,hz2-H*.082+Math.sin(t*.5+.12)*H*.05);
       ctx.closePath();ctx.fill();ctx.restore()}
      // a whale breaching far out, on a slow cycle: spout, arched body,
      // tail fluke, splash ring -- the seated view's main event
      {const cyc=(t%16)/16,wx=W*.38+par+Math.sin(t*.05)*W*.03,wy=hz2+H*.055;
       const breach=cyc<.22?Math.sin(cyc/.22*Math.PI):0;
       ctx.strokeStyle='rgba(255,255,255,.75)';ctx.lineWidth=2;
       ctx.beginPath();ctx.ellipse(wx,wy,W*.055+breach*W*.02,H*.008,0,0,7);ctx.stroke();
       if(cyc>.30&&cyc<.48){ // spout before the next breach
        ctx.strokeStyle='rgba(240,252,255,.85)';ctx.lineWidth=2.4;
        for(let i=-2;i<=2;i++){ctx.beginPath();ctx.moveTo(wx,wy-2);
         ctx.quadraticCurveTo(wx+i*7,wy-H*.045,wx+i*13,wy-H*.012);ctx.stroke()}}
       if(breach>.02){const bh=breach*H*.085,bw=W*.11;
        ctx.save();ctx.translate(wx,wy-bh*.55);ctx.rotate(-.5+breach*.9);
        ctx.fillStyle=mix('#33566e','#0d2436');
        ctx.beginPath();ctx.ellipse(0,0,bw/2,bw*.16,0,0,7);ctx.fill();
        ctx.beginPath();ctx.moveTo(-bw/2,0);
        ctx.lineTo(-bw*.72,-bw*.20);ctx.lineTo(-bw*.62,0);ctx.lineTo(-bw*.72,bw*.20);
        ctx.closePath();ctx.fill();
        ctx.fillStyle='rgba(255,255,255,.85)';
        ctx.beginPath();ctx.ellipse(bw*.18,bw*.10,bw*.30,bw*.07,0,0,7);ctx.fill();
        ctx.restore();
        ctx.fillStyle='rgba(245,253,255,.9)';
        for(let i=0;i<16;i++){const a=i/16*Math.PI;
         ctx.beginPath();ctx.arc(wx+Math.cos(a)*bw*.55,wy-Math.sin(a)*bh*.5,
          1.6+(i%3),0,7);ctx.fill()}}
       // two wild dolphins arcing nearer in
       for(let i=0;i<2;i++){const ph=(t*.14+i*.37)%1,dx2=W*(.58+i*.09)+par,
         dy2=hz2+H*.10-Math.sin(ph*Math.PI)*H*.028;
        ctx.save();ctx.translate(dx2,dy2);ctx.rotate(-.7+ph*1.4);
        ctx.fillStyle=mix('#4a7d9e','#16384c');
        ctx.beginPath();ctx.ellipse(0,0,W*.026,W*.007,0,0,7);ctx.fill();
        ctx.beginPath();ctx.moveTo(-W*.026,0);ctx.lineTo(-W*.038,-W*.010);
        ctx.lineTo(-W*.034,0);ctx.lineTo(-W*.038,W*.010);ctx.closePath();ctx.fill();
        ctx.restore()}}
      ctx.strokeStyle='rgba(40,60,75,.8)';ctx.lineWidth=1.6; // gulls
      for(let i=0;i<5;i++){const gx2=((i*211+t*22)%(W+80))-40,
        gy2=H*.16+((i*47)%60)+Math.sin(t*2+i)*4;
       ctx.beginPath();ctx.moveTo(gx2-9,gy2);ctx.quadraticCurveTo(gx2-3,gy2-6,gx2,gy2);
       ctx.quadraticCurveTo(gx2+3,gy2-6,gx2+9,gy2);ctx.stroke()}}
     if(camX<-20.15){ // dolphin lagoon pool directly below the balcony
      poly([[-31.2,-3.62,-14.2],[-28.2,-3.62,-14.2],[-28.2,-3.62,-6.8],[-31.2,-3.62,-6.8]],
       mix('#e8d8a8','#4a4030')); // beach sand beyond the pool
      poly([[-28.2,-3.55,-13.4],[-21.95,-3.55,-13.4],[-21.95,-3.55,-7.6],[-28.2,-3.55,-7.6]],
       mix('#cbbfa4','#3d382c')); // pool deck
      for(let z=-12.9;z<=-8.1;z+=.55)
       line3([-28.2,-3.53,z],[-21.95,-3.53,z],'rgba(120,100,70,.35)',1.1);
      poly([[-27.75,-3.44,-13.05],[-22.35,-3.44,-13.05],[-22.35,-3.44,-7.95],[-27.75,-3.44,-7.95]],
       mix('#e8e2d2','#4a463c')); // coping
      poly([[-27.6,-3.42,-12.9],[-22.5,-3.42,-12.9],[-22.5,-3.42,-8.1],[-27.6,-3.42,-8.1]],
       mix('#1b9ec4','#07384e')); // pool water
      poly([[-27.1,-3.41,-12.4],[-23.0,-3.41,-12.4],[-23.0,-3.41,-8.6],[-27.1,-3.41,-8.6]],
       'rgba(13,110,158,'+(.45-.15*nf)+')');
      for(let z=-12.35;z<=-8.65;z+=.55)
       line3([-27.6,-3.40,z],[-22.5,-3.40,z],'rgba(190,235,250,.25)',1.1);
      for(let i=0;i<=10;i++)dot3(-27.1+i*.42,-3.32,-12.55,.07,i%2?'#e85a6a':'#f6f2e6');
      line3([-27.3,-3.34,-12.55],[-22.8,-3.34,-12.55],'rgba(240,248,250,.6)',1.4);
      [[-12.55],[-11.65],[-8.55]].forEach(([lz])=>{ // loungers on the deck
       box3(-22.45,-22.12,-3.42,-3.24,lz-.30,lz+.30,mix('#eef1f1','#4a5258'),
        mix('#c7d4da','#39434a'),mix('#d8e2e6','#424c54'));
       poly([[-22.45,-3.24,lz-.30],[-22.12,-3.24,lz-.30],[-22.12,-2.86,lz-.48],[-22.45,-2.86,lz-.48]],
        mix('#2e8ab8','#12384c'))});
      line3([-22.25,-3.55,-10.2],[-22.25,-1.6,-10.2],'rgba(210,225,232,.9)',2.2);
      {const c=proj([-22.25,-1.55,-10.2]);if(c){ctx.fillStyle=mix('#f2ece0','#4a463c');
       ctx.beginPath();ctx.ellipse(c[0],c[1],.95*c[2],.22*c[2],0,0,7);ctx.fill()}}
      {const pcx2=-25.05+Math.sin(t*.13)*.8,pcz2=-10.5+Math.sin(t*.17)*1.15;
       dolphinPair(pcx2,pcz2,Math.cos(t*.17)>=0?1:-1,.92,-3.30)}}
     // floor, rug, ceiling, walls
     poly([[-20.2,.012,-13.5],[-13.8,.012,-13.5],[-13.8,.012,-7.5],[-20.2,.012,-7.5]],
      mix('#b08a5e','#4a3826'));
     for(let x=-19.8;x<-13.9;x+=.55)
      line3([x,.018,-13.5],[x,.018,-7.5],'rgba(96,64,32,.35)',1.1);
     poly([[-18.9,.03,-11.3],[-14.7,.03,-11.3],[-14.7,.03,-8.5],[-18.9,.03,-8.5]],
      mix('#2e6e8c','#12384c'));
     poly([[-20.2,2.9,-13.5],[-13.8,2.9,-13.5],[-13.8,2.9,-7.5],[-20.2,2.9,-7.5]],
      mix('#f6f0e2','#3c382e'));
     poly([[-20.2,0,-13.5],[-13.8,0,-13.5],[-13.8,2.9,-13.5],[-20.2,2.9,-13.5]],
      mix('#e9dfca','#403a30')); // north wall (headboards)
     poly([[-20.2,0,-7.5],[-13.8,0,-7.5],[-13.8,2.9,-7.5],[-20.2,2.9,-7.5]],
      mix('#e9dfca','#403a30')); // south wall (TV / bathroom)
     [[-13.5,-11.2],[-9.8,-7.5]].forEach(([za,zb])=>
      poly([[-13.8,0,za],[-13.8,0,zb],[-13.8,2.9,zb],[-13.8,2.9,za]],mix('#e9dfca','#403a30')));
     // west window wall: ocean view, lagoon + dolphins below, terrace sofa
     poly([[-20.2,0,-13.5],[-20.2,0,-7.5],[-20.2,.45,-7.5],[-20.2,.45,-13.5]],mix('#e9dfca','#403a30'));
     poly([[-20.2,2.75,-13.5],[-20.2,2.75,-7.5],[-20.2,2.9,-7.5],[-20.2,2.9,-13.5]],mix('#e9dfca','#403a30'));
     const wq=[[-20.2,.45,-12.9],[-20.2,.45,-8.1],[-20.2,2.75,-8.1],[-20.2,2.75,-12.9]];
     const ws=clipCam(wq).map(projC);
     if(ws.length>=3){ctx.save();ctx.beginPath();
      ws.forEach((q,i)=>i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]));
      ctx.closePath();ctx.clip();
      const top=Math.min(...ws.map(q=>q[1])),bot=Math.max(...ws.map(q=>q[1]));
      const gr=ctx.createLinearGradient(0,top,0,bot);
      gr.addColorStop(0,mix('#8fc8ea','#081c2e'));gr.addColorStop(.45,mix('#cfeaf6','#10344c'));
      gr.addColorStop(.52,mix('#1b8ab8','#06304a'));gr.addColorStop(1,mix('#0d5e8c','#04263c'));
      ctx.fillStyle=gr;ctx.fillRect(0,top,W,bot-top);
      // ocean view: horizon, island, ship, sun-glitter path, whitecaps
      {const hz=top+(bot-top)*.50;
       ctx.fillStyle=mix('#eaf7fd','#12344a');ctx.fillRect(0,hz-1.5,W,3);
       ctx.fillStyle=mix('#5a7d8c','#0d2436');ctx.beginPath();
       ctx.ellipse(W*.78,hz,W*.16,(bot-top)*.045,0,Math.PI,0);ctx.fill();
       ctx.fillStyle=mix('#fdf6e3','#8a9aa2');
       ctx.fillRect(W*.30,hz-(bot-top)*.035,W*.075,(bot-top)*.03);
       ctx.fillStyle=mix('#c93a30','#5e1c18');
       ctx.fillRect(W*.295,hz-(bot-top)*.012,W*.085,(bot-top)*.014);
       for(let i=0;i<26;i++){const gy=hz+4+((i*53)%100)/100*(bot-hz-8),
         gx=W*.52+Math.sin(i*7.3)*W*.05*(0.4+(gy-hz)/(bot-hz));
        ctx.strokeStyle='rgba(255,244,200,'+(.25+.5*(1-nf))+')';ctx.lineWidth=1.6;
        ctx.beginPath();ctx.moveTo(gx-8-(gy-hz)*.05,gy);
        ctx.lineTo(gx+8+(gy-hz)*.05,gy);ctx.stroke()}
       ctx.strokeStyle='rgba(255,255,255,.5)';ctx.lineWidth=1.3;
       for(let i=0;i<18;i++){const wy=hz+6+((i*71)%100)/100*(bot-hz-12),
         wx=((i*173)%100)/100*W;
        ctx.beginPath();ctx.moveTo(wx,wy);ctx.lineTo(wx+14,wy);ctx.stroke()}}
      // the big lagoon POOL far below: deck, coping, steps, loungers,
      // umbrellas, lane rope, two dolphins swimming together
      poly([[-24.8,-3.55,-13.2],[-20.3,-3.55,-13.2],[-20.3,-3.55,-7.8],[-24.8,-3.55,-7.8]],
       mix('#cbbfa4','#3d382c')); // deck
      for(let z=-12.8;z<=-8.2;z+=.55)
       line3([-24.8,-3.53,z],[-20.3,-3.53,z],'rgba(120,100,70,.35)',1.1);
      poly([[-24.35,-3.42,-12.75],[-20.75,-3.42,-12.75],[-20.75,-3.42,-8.25],[-24.35,-3.42,-8.25]],
       mix('#e8e2d2','#4a463c')); // coping
      poly([[-24.2,-3.40,-12.6],[-20.9,-3.40,-12.6],[-20.9,-3.40,-8.4],[-24.2,-3.40,-8.4]],
       mix('#1b9ec4','#07384e')); // pool water
      poly([[-23.8,-3.39,-12.2],[-21.3,-3.39,-12.2],[-21.3,-3.39,-8.8],[-23.8,-3.39,-8.8]],
       'rgba(13,110,158,'+(.45-.15*nf)+')');
      for(let z=-12.1;z<=-8.9;z+=.55)
       line3([-24.2,-3.38,z],[-20.9,-3.38,z],'rgba(190,235,250,.25)',1.1);
      for(let i=0;i<=10;i++)dot3(-24.05,.0-3.30,-12.35+i*.37,.07,i%2?'#e85a6a':'#f6f2e6');
      [[-12.55],[-11.65]].forEach(([lz])=>{ // loungers + umbrella on deck
       box3(-20.65,-20.35,-3.38,-3.20,lz-.30,lz+.30,mix('#eef1f1','#4a5258'),
        mix('#c7d4da','#39434a'),mix('#d8e2e6','#424c54'));
       poly([[-20.65,-3.20,lz-.30],[-20.35,-3.20,lz-.30],[-20.35,-2.82,lz-.48],[-20.65,-2.82,lz-.48]],
        mix('#2e8ab8','#12384c'))});
      line3([-20.5,-3.55,-10.9],[-20.5,-1.55,-10.9],'rgba(210,225,232,.9)',2.2);
      {const c=proj([-20.5,-1.5,-10.9]);if(c){ctx.fillStyle=mix('#f2ece0','#4a463c');
       ctx.beginPath();ctx.ellipse(c[0],c[1],.95*c[2],.22*c[2],0,0,7);ctx.fill()}}
      {const pcx2=-22.55+Math.sin(t*.13)*.55,pcz2=-10.5+Math.sin(t*.17)*1.05;
       dolphinPair(pcx2,pcz2,Math.cos(t*.17)>=0?1:-1,.82,-3.32)}
      ctx.restore();
      for(let z=-12.9;z<=-8.05;z+=1.2)line3([-20.18,.45,z],[-20.18,2.75,z],
       'rgba(70,90,100,.9)',2.4);
      line3([-20.18,1.05,-12.9],[-20.18,1.05,-8.1],'rgba(90,110,120,.85)',2.2)} // terrace rail
     // sliding balcony door (south end of the window wall), panel slid open
     poly([[-20.18,.05,-9.10],[-20.18,.05,-7.75],[-20.18,2.45,-7.75],[-20.18,2.45,-9.10]],
      'rgba(170,225,250,.20)');
     line3([-20.17,0,-9.12],[-20.17,2.48,-9.12],'rgba(70,90,100,.95)',3);
     line3([-20.17,0,-7.73],[-20.17,2.48,-7.73],'rgba(70,90,100,.95)',3);
     line3([-20.17,2.48,-9.12],[-20.17,2.48,-7.73],'rgba(70,90,100,.95)',3);
     line3([-20.16,.95,-7.86],[-20.16,1.35,-7.86],'#c9a35c',3);
     poly([[-20.2,.02,-9.10],[-20.1,.02,-9.10],[-20.1,.02,-7.75],[-20.2,.02,-7.75]],
      mix('#8a9aa2','#333e44')); // threshold
     [[-13.15],[-7.66]].forEach(([cz])=> // curtains (stacked clear of the door)
      poly([[-20.12,.4,cz-.28],[-20.12,.4,cz+.28],[-20.12,2.8,cz+.28],[-20.12,2.8,cz-.28]],
       'rgba(46,110,140,.92)'));
     // twin beds with blue throws, pillows, plush on one bed
     [[-20.0,-18.6],[-17.7,-16.3]].forEach(([bx0,bx1],bi)=>{
      box3(bx0,bx1,0,.42,-13.45,-11.25,'#8a653c','#6b4a2a','#75522e');
      box3(bx0+.06,bx1-.06,.42,.62,-13.4,-11.3,'#ffffff','#e8e4da','#f2eee4');
      box3(bx0+.06,bx1-.06,.62,.70,-12.25,-11.3,'#2e8ab8','#1b6e9e','#257aa6');
      box3(bx0+.18,bx1-.18,.62,.78,-13.35,-12.85,'#ffffff','#e8e4da','#f2eee4');
      box3(bx0,bx1,.42,1.25,-13.5,-13.38,'#5a3d22','#4a3018','#654626')});
     sprite3('manpuku-orca',-19.3,1.02,-12.55,.46,false);
     box3(-18.32,-17.98,.42,.62,-13.45,-12.9,'#8a653c','#6b4a2a','#75522e'); // nightstand
     const nl=proj([-18.15,.95,-13.15]);
     if(nl){drawGlow(nl[0],nl[1],.5*nl[2],.9);ctx.fillStyle='#ffe9b8';
      ctx.beginPath();ctx.ellipse(nl[0],nl[1],.13*nl[2],.09*nl[2],0,0,7);ctx.fill()}
     // manpuku-orca sofa by the window: black back/head against the
     // glass, huge round white belly as the seat (sittable), flippers
     // at the sides, fluffy plush sprite on top for the material
     shadow3(-19.58,-9.80,.62,1.12,.22);
     box3(-20.08,-19.08,.10,.46,-10.85,-8.75,'#232a33','#171d24','#1d232b');
     box3(-20.08,-19.78,.46,1.02,-10.85,-8.75,'#232a33','#171d24','#1d232b');
     {const bc=proj([-19.42,.46,-9.80]);
      if(bc){ctx.fillStyle='#f7f4ec';ctx.beginPath();
       ctx.ellipse(bc[0],bc[1],.34*bc[2],.13*bc[2],0,0,7);ctx.fill();
       ctx.fillStyle='rgba(210,204,192,.6)';ctx.beginPath();
       ctx.ellipse(bc[0],bc[1]+.03*bc[2],.28*bc[2],.09*bc[2],0,0,7);ctx.fill()}}
     [[-10.62],[-8.98]].forEach(([fz])=>
      box3(-19.30,-18.98,.30,.52,fz-.22,fz+.22,'#232a33','#171d24','#1d232b'));
     sprite3('manpuku-orca',-19.62,1.06,-9.80,1.06,false);
     box3(-18.4,-17.5,.4,.48,-10.15,-9.25,'#e8dfca','#cbbfa4','#d8cbb2');
     box3(-15.6,-14.5,.72,.78,-13.45,-12.9,'#8a653c','#6b4a2a','#75522e');
     box3(-15.25,-14.85,.45,.52,-12.75,-12.35,'#5a3d22','#4a3018','#654626');
     // dresser + TV showing aquarium guide, bathroom door
     box3(-17.6,-16.25,0,.55,-8.15,-7.55,'#8a653c','#6b4a2a','#75522e');
     poly([[-17.55,.75,-7.58],[-16.32,.75,-7.58],[-16.32,1.65,-7.58],[-17.55,1.65,-7.58]],
      mix('#0d3a5c','#061e30'),'rgba(160,200,220,.7)',2);
     signText([-17.48,1.62,-7.56],[1.09,0,0],[0,-.84,0],
      [['水族館のご案内',.24,.14,'#bfe6f7'],
       ['ショー時間・混雑状況',.47,.095,'#e8cf96'],
       ['ラグーン 9:00-18:00',.68,.082,'#fdf6e3']]);
     box3(-16.15,-15.78,0,.6,-8.15,-7.75,'#7a4a5e','#5e3848','#6b4254'); // suitcase by the dresser end, out of the balcony lane
     // souvenir shelf above the TV: purchased kinds line up here,
     // duplicates queue behind; empty shelf still reads as a shelf
     box3(-17.62,-16.25,1.78,1.84,-7.92,-7.56,'#8a653c','#6b4a2a','#75522e');
     [-17.45,-16.42].forEach(sx=>line3([sx,1.62,-7.58],[sx,1.78,-7.86],
      'rgba(90,61,34,.98)',2.6));
     {const owned=SHOP_PRODUCTS.filter(pr=>(S.shop[pr.key]||0)>0);
      owned.forEach((pr,i)=>{
       const px=-17.48+i*.135,py=1.84;
       const c=proj([px,py,-7.72]);if(!c)return;
       ctx.fillStyle='rgba(0,0,0,.28)';ctx.beginPath();
       ctx.ellipse(c[0],c[1]+2,.055*c[2],.014*c[2],0,0,7);ctx.fill();
       drawProductImg(pr,c[0],c[1]+2,.30*c[2]);
       const dup=Math.min(3,(S.shop[pr.key]||1)-1);
       for(let d=1;d<=dup;d++){const c2=proj([px+.012*d,py,-7.80]);
        if(c2)drawProductImg(pr,c2[0],c2[1]+2,.24*c2[2])}});
      if(!owned.length){const c=proj([-16.94,2.02,-7.60]);
       if(c&&c[2]>26){ctx.save();ctx.textAlign='center';
        ctx.fillStyle='rgba(253,246,227,.75)';
        fittedText('土産を飾る棚',c[0],c[1],1.1*c[2],
         Math.max(8,Math.min(13,.10*c[2])),'600');ctx.restore()}}}
     // large-twin details: cushions, bed runners, headboard panels
     [[-19.3],[-17.0]].forEach(([bx])=>{
      box3(bx-.55,bx+.55,.70,.76,-11.85,-11.35,'#14506e','#0d4a6e','#124a66');
      box3(bx-.28,bx+.28,.66,.86,-12.72,-12.42,'#f2b83a','#d99a26','#e8ac34');
      poly([[bx-.68,.62,-13.47],[bx+.68,.62,-13.47],[bx+.68,1.85,-13.47],[bx-.68,1.85,-13.47]],
       mix('#2e6e8c','#12384c'),'rgba(232,207,150,.5)',1.2)});
     // balcony deck outside the window: slab, glass rail, chairs, table
     poly([[-21.9,-.02,-13.3],[-20.2,-.02,-13.3],[-20.2,-.02,-7.7],[-21.9,-.02,-7.7]],
      mix('#b9a888','#40382c'));
     poly([[-21.88,0,-13.3],[-21.88,1.02,-13.3],[-21.88,1.02,-7.7],[-21.88,0,-7.7]],
      'rgba(150,205,235,.40)');
     line3([-21.86,1.04,-13.3],[-21.86,1.04,-7.7],'rgba(220,240,250,.9)',2.4);
     // chairs face WEST to the ocean: backrest on the east (room) side,
     // seat reaching toward the glass rail; both are sittable
     [[-12.55],[-8.45]].forEach(([cz])=>{ // chairs tucked toward the room wall
      box3(-21.40,-20.94,.18,.48,cz-.32,cz+.32,'#e8ecec','#c7d4da','#d8e2e6');
      box3(-21.11,-20.94,.48,.88,cz-.32,cz+.32,'#e8ecec','#c7d4da','#d8e2e6');
      box3(-21.35,-21.11,.48,.56,cz-.26,cz+.26,'#2e8ab8','#1b6e9e','#257aa6')});
     box3(-21.58,-21.24,.5,.56,-10.85,-10.15,'#8a653c','#6b4a2a','#75522e');
     // entry zone: closet, minibar/fridge, kettle, safe, luggage rack,
     // slippers, air purifier -- the fittings of a real resort room
     box3(-14.55,-13.85,0,2.15,-13.45,-12.55,'#7a5632','#5e4022','#6b4a2a');
     line3([-14.2,0,-12.53],[-14.2,2.15,-12.53],'rgba(40,26,12,.7)',2);
     box3(-15.35,-14.65,0,.85,-13.45,-12.85,'#3d4f5a','#2c363c','#36444c');
     box3(-15.28,-14.72,.85,.92,-13.38,-12.92,'#e8ecec','#c7d4da','#d8e2e6');
     const kt=proj([-15.0,1.08,-13.15]);
     if(kt){ctx.fillStyle='#dfe9ec';ctx.beginPath();
      ctx.ellipse(kt[0],kt[1],.09*kt[2],.13*kt[2],0,0,7);ctx.fill()}
     box3(-14.45,-14.0,.08,.40,-12.28,-11.82,'#2c363c','#1d262c','#242e34'); // safe under luggage rack, not in the doorway
     box3(-14.55,-13.9,.42,.5,-12.35,-11.75,'#8a653c','#6b4a2a','#75522e');
     [[-12.9],[-12.45]].forEach(([sz])=>{
      poly([[-14.35,.035,sz],[-14.05,.035,sz],[-14.05,.035,sz+.28],[-14.35,.035,sz+.28]],
       mix('#f2ece0','#4a463c'))});
     box3(-18.45,-18.05,0,.72,-11.15,-10.80,'#eef1f1','#c7d4da','#d8e2e6'); // air purifier north of the sofa
     // sea-photo wall art + sheer curtains + desk lamp
     poly([[-19.3,1.45,-7.54],[-17.7,1.45,-7.54],[-17.7,2.25,-7.54],[-19.3,2.25,-7.54]],
      mix('#1b8ab8','#06304a'),'rgba(232,207,150,.85)',2);
     [[-12.55],[-7.68]].forEach(([cz])=>
      poly([[-20.08,.45,cz-.2],[-20.08,.45,cz+.2],[-20.08,2.72,cz+.2],[-20.08,2.72,cz-.2]],
       'rgba(245,250,252,.42)'));
     const dl=proj([-15.35,1.12,-13.2]);
     if(dl){drawGlow(dl[0],dl[1],.45*dl[2],.85);ctx.fillStyle='#ffe9b8';
      ctx.beginPath();ctx.ellipse(dl[0],dl[1],.11*dl[2],.08*dl[2],0,0,7);ctx.fill()}
     // --- large-twin finishing detail ---
     // skirting, cove light, AC vent, smoke detector, downlights
     poly([[-20.2,0,-13.48],[-13.8,0,-13.48],[-13.8,.12,-13.48],[-20.2,.12,-13.48]],mix('#5a4630','#241c12'));
     poly([[-20.2,0,-7.52],[-13.8,0,-7.52],[-13.8,.12,-7.52],[-20.2,.12,-7.52]],mix('#5a4630','#241c12'));
     poly([[-20.1,2.78,-13.42],[-13.9,2.78,-13.42],[-13.9,2.86,-13.42],[-20.1,2.86,-13.42]],
      'rgba(255,225,170,'+(.30+.55*nf)+')');
     poly([[-15.3,2.52,-13.47],[-14.3,2.52,-13.47],[-14.3,2.72,-13.47],[-15.3,2.72,-13.47]],
      mix('#dfe9ec','#3a464c'));
     for(let i=0;i<5;i++)line3([-15.22+i*.2,2.55,-13.45],[-15.22+i*.2,2.69,-13.45],
      'rgba(90,110,120,.7)',1.1);
     dot3(-17.0,2.87,-10.5,.07,'#fdf6e3');dot3(-17.0,2.87,-10.5,.025,'#e85a4a');
     [[-19.2,-12.3],[-14.8,-12.3],[-19.2,-8.7],[-14.8,-8.7]].forEach(([lx,lz])=>
      dot3(lx,2.87,lz,.05,'#ffe9b8',.30+.55*nf));
     // rug border + wave pattern, floor sheen by the window
     line3([-18.9,.04,-11.3],[-14.7,.04,-11.3],'rgba(232,207,150,.65)',1.6);
     line3([-18.9,.04,-8.5],[-14.7,.04,-8.5],'rgba(232,207,150,.65)',1.6);
     for(let r2=0;r2<3;r2++){let prev=null;
      for(let x=-18.7;x<=-14.9;x+=.4){
       const pt=[x,.04,-10.8+r2*.85+Math.sin(x*2+r2)*.09];
       if(prev)line3(prev,pt,'rgba(190,235,250,.35)',1.3);prev=pt}}
     poly([[-20.15,.025,-12.7],[-18.6,.025,-12.7],[-18.6,.025,-8.3],[-20.15,.025,-8.3]],
      'rgba(255,240,205,'+(.10+.16*(1-nf))+')'); // daylight pool on floor
     // beds: folded towels, bedside phone/clock/water, reading lights, outlets
     [[-19.3],[-17.0]].forEach(([bx])=>{
      box3(bx-.30,bx+.30,.76,.84,-11.72,-11.42,'#ffffff','#e8e4da','#f2eee4');
      line3([bx-.30,.845,-11.57],[bx+.30,.845,-11.57],'rgba(46,138,184,.8)',1.6);
      shadow3(bx,-12.35,.85,1.15,.16)});
     box3(-18.28,-18.06,.62,.70,-13.28,-13.02,'#2c363c','#1d262c','#242e34'); // phone
     poly([[-18.30,.78,-13.42],[-18.02,.78,-13.42],[-18.02,.92,-13.42],[-18.30,.92,-13.42]],
      mix('#0d2436','#050f18'));
     signText([-18.04,.92,-13.40],[-.24,0,0],[0,-.14,0],
      [['7:00',.105,.07,'#7dff9a']]);
     dot3(-18.14,.70,-12.98,.045,'rgba(190,228,250,.9)'); // water glass
     [[-19.85],[-16.5]].forEach(([lx])=>{
      line3([lx,1.55,-13.46],[lx,1.78,-13.30],'#8a6a3a',2);
      dot3(lx,1.82,-13.28,.06,'#ffe9b8',.45+.5*nf);
      poly([[lx-.09,.34,-13.47],[lx+.09,.34,-13.47],[lx+.09,.50,-13.47],[lx-.09,.50,-13.47]],
       '#fdf6e3');dot3(lx-.04,.42,-13.45,.018,'#5a6a72');dot3(lx+.04,.42,-13.45,.018,'#5a6a72')});
     poly([[-14.12,1.32,-13.47],[-13.92,1.32,-13.47],[-13.92,1.56,-13.47],[-14.12,1.56,-13.47]],
      '#fdf6e3'); // thermostat
     dot3(-14.02,1.47,-13.45,.035,'#2e8ab8');
     // curtains: folds + tiebacks, window handles, balcony deck planks/drain
     [[-13.15],[-7.66]].forEach(([cz])=>{
      for(let i=-2;i<=2;i++)
       line3([-20.10,.42,cz+i*.11],[-20.10,2.78,cz+i*.11],'rgba(13,58,92,.55)',1.5);
      line3([-20.08,1.25,cz-.28],[-20.08,1.25,cz+.28],'rgba(201,163,92,.9)',2.2)});
     [[-11.7],[-9.3]].forEach(([hz])=>{
      line3([-20.16,1.02,hz],[-20.16,1.30,hz],'#c9a35c',2.6);
      dot3(-20.15,1.02,hz,.035,'#8a6a3a')});
     for(let z=-13.1;z<=-7.9;z+=.5)
      line3([-21.9,.005,z],[-20.2,.005,z],'rgba(96,80,55,.4)',1.1);
     dot3(-21.65,.02,-8.05,.09,'#5a6a72'); // balcony drain
     for(let z=-13.2;z<=-7.8;z+=.68)
      line3([-21.87,0,z],[-21.87,1.02,z],'rgba(160,190,205,.55)',1.2);
     // window sofa cushions/throw/book, table cup, desk laptop + chair
     poly([[-19.95,.50,-10.70],[-19.30,.50,-10.70],[-19.30,.50,-10.30],[-19.95,.50,-10.30]],
      'rgba(253,246,227,.88)'); // throw folded on the belly edge
     box3(-18.2,-17.8,.48,.525,-9.9,-9.57,'#8c2f3e','#6e2430','#7c2a38');
     dot3(-17.67,.55,-9.5,.05,'#ffffff');
     box3(-15.42,-15.02,.78,.80,-13.32,-13.02,'#2c363c','#1d262c','#242e34'); // laptop base
     poly([[-15.42,.80,-13.32],[-15.02,.80,-13.32],[-15.02,1.10,-13.40],[-15.42,1.10,-13.40]],
      'rgba(140,220,250,'+(.5+.3*nf)+')');
     box3(-15.28,-14.82,.52,1.02,-12.42,-12.30,'#5a3d22','#4a3018','#654626'); // chair back
     [[-15.18,-12.68],[-14.92,-12.68],[-15.18,-12.42],[-14.92,-12.42]].forEach(([lx,lz])=>
      line3([lx,0,lz],[lx,.45,lz],'#3a2c1c',2.2));
     // TV bezel/stand/remote, dresser handles, bathroom handle + frosted stripes
     line3([-17.48,.72,-7.56],[-16.42,.72,-7.56],'#141c22',3);
     line3([-16.95,.55,-7.62],[-16.95,.75,-7.60],'#141c22',3);
     box3(-17.35,-17.15,.55,.58,-7.95,-7.72,'#141c22','#0d141a','#1d262c');
     [[-17.25],[-16.65]].forEach(([hx])=>
      line3([hx-.14,.38,-7.53],[hx+.14,.38,-7.53],'#c9a35c',2.4));
     box3(-16.75,-16.45,.55,.60,-8.02,-7.78,'#fdf6e3','#d8cbb2','#e8dfca'); // tissue box
     dot3(-16.60,.64,-7.90,.045,'#ffffff');
     // entry mirror + hooks + key-card slot, closet handles, minibar cups,
     // safe keypad, luggage-rack straps, purifier vents/display
     poly([[-13.83,1.15,-12.42],[-13.83,1.15,-11.78],[-13.83,2.15,-11.78],[-13.83,2.15,-12.42]],
      'rgba(190,228,250,.75)','rgba(201,163,92,.9)',2);
     line3([-13.82,2.05,-12.35],[-13.82,1.30,-11.90],'rgba(255,255,255,.65)',2.4);
     [[-12.32],[-12.10],[-11.88]].forEach(([hz])=>dot3(-13.81,1.08,hz,.03,'#c9a35c'));
     poly([[-13.83,1.28,-10.02],[-13.83,1.28,-9.90],[-13.83,1.46,-9.90],[-13.83,1.46,-10.02]],
      mix('#2c363c','#141c22'));
     dot3(-13.81,1.42,-9.96,.02,'#7dff9a',.5);
     line3([-14.28,.85,-12.52],[-14.28,1.45,-12.52],'#c9a35c',2.4);
     line3([-14.12,.85,-12.52],[-14.12,1.45,-12.52],'#c9a35c',2.4);
     [[-15.18],[-14.88]].forEach(([cx2])=>dot3(cx2,.96,-12.98,.05,'#ffffff'));
     box3(-15.30,-15.02,.92,.97,-13.36,-13.16,'#5a3d22','#4a3018','#654626'); // coffee set tray
     for(let r2=0;r2<3;r2++)for(let cI=0;cI<3;cI++)
      dot3(-14.32+cI*.11,.34-r2*.09,-11.80,.020,'#bfe6f7');
     line3([-14.52,.52,-12.30],[-13.93,.52,-11.80],'#3a2c1c',2.2);
     line3([-14.52,.52,-11.80],[-13.93,.52,-12.30],'#3a2c1c',2.2);
     for(let i=0;i<4;i++)
      line3([-18.40,.14+i*.13,-10.78],[-18.10,.14+i*.13,-10.78],'rgba(90,110,120,.65)',1.3);
     dot3(-18.25,.66,-10.78,.03,'#7dff9a',.4);
     // sea art: layered waves instead of a label
     for(let i=0;i<4;i++){let prev=null;
      for(let x=-19.2;x<=-17.8;x+=.18){
       const pt=[x,1.62+i*.17+Math.sin(x*3.2+i*1.2)*.045,-7.52];
       if(prev)line3(prev,pt,'rgba(220,245,255,.7)',1.5);prev=pt}}
     dot3(-19.05,2.08,-7.52,.07,'#ffe9b8',.35);
     const cl=proj([-17.0,2.8,-10.5]);
     if(cl){drawGlow(cl[0],cl[1],.66*cl[2],.9);ctx.fillStyle='#ffe9b8';
      ctx.beginPath();ctx.ellipse(cl[0],cl[1],.15*cl[2],.05*cl[2],0,0,7);ctx.fill()}
     // --- room finishing: panel moulding, sconces, runners, slippers,
     // floor lamp, balcony low sofa, tea set, suitcase on the rack ---
     [[-19.92,-18.68],[-17.62,-16.38]].forEach(([mx0,mx1])=>{
      line3([mx0,.25,-13.46],[mx1,.25,-13.46],'rgba(150,118,74,.55)',1.6);
      line3([mx0,2.55,-13.46],[mx1,2.55,-13.46],'rgba(150,118,74,.55)',1.6);
      line3([mx0,.25,-13.46],[mx0,2.55,-13.46],'rgba(150,118,74,.55)',1.6);
      line3([mx1,.25,-13.46],[mx1,2.55,-13.46],'rgba(150,118,74,.55)',1.6)});
     [[-18.15],[-14.32]].forEach(([sx])=>{const c=proj([sx,2.05,-13.44]);
      if(c){drawGlow(c[0],c[1],.5*c[2],.7+.4*nf);ctx.fillStyle='#ffe9b8';
       ctx.beginPath();ctx.ellipse(c[0],c[1],.06*c[2],.11*c[2],0,0,7);ctx.fill()}});
     [[-18.5],[-16.2]].forEach(([rx])=> // rug runners beside the beds
      poly([[rx,.028,-13.3],[rx+.42,.028,-13.3],[rx+.42,.028,-11.2],[rx,.028,-11.2]],
       mix('#7a4a5e','#2e1c24')));
     [[-18.45,-11.05],[-16.15,-11.05]].forEach(([sx,sz])=>{ // slipper pairs
      [[0],[.16]].forEach(([ox])=>
       poly([[sx+ox,.035,sz],[sx+ox+.11,.035,sz],[sx+ox+.11,.035,sz+.27],[sx+ox,.035,sz+.27]],
        mix('#f2ece0','#4a463c')))});
     line3([-19.0,0,-11.0],[-19.0,1.5,-11.0],'#3a2c1c',2.6); // floor lamp, clear of the balcony lane
     {const c=proj([-19.0,1.58,-11.0]);if(c){drawGlow(c[0],c[1],.65*c[2],.9);
      ctx.fillStyle='#ffe9b8';ctx.beginPath();
      ctx.ellipse(c[0],c[1],.15*c[2],.10*c[2],0,0,7);ctx.fill()}}
     // low sofa also faces west to the ocean (backrest east, sittable)
     box3(-21.82,-21.32,.14,.44,-11.35,-9.65,'#2e6e8c','#1d4a5e','#265e78'); // balcony low sofa (empty)
     box3(-21.66,-21.42,.44,.78,-11.35,-9.65,'#2e6e8c','#1d4a5e','#265e78');
     [[-10.95,'#f2b83a'],[-10.05,'#fdf6e3']].forEach(([cz,col])=>
      box3(-21.72,-21.50,.44,.70,cz-.24,cz+.24,col,col,col));
     box3(-17.05,-16.65,.55,.59,-8.10,-7.86,'#5a3d22','#4a3018','#654626'); // tea tray
     dot3(-16.92,.63,-7.98,.05,'#2c363c');dot3(-16.75,.62,-7.98,.04,'#ffffff');
     box3(-14.48,-13.98,.50,1.02,-12.28,-11.82,'#2e6e8c','#1d4a5e','#265e78'); // case on rack
     line3([-14.23,.52,-12.28],[-14.23,1.0,-12.28],'rgba(240,248,250,.6)',1.6);
     line3([-20.18,2.82,-13.2],[-20.18,2.82,-7.8],'#8a6a3a',2.6); // curtain rod
     hotelRoomFinish();
     if(camX>-19.0&&!(sitting&&sitBench&&sitBench.manpuku)){
      // opaque pass: balcony glass rail + sheer curtains are drawn after
      // the sofa in painter order and made it look transparent / behind
      // glass. From inside the room the sofa sits in front of the window.
      shadow3(-19.58,-9.80,.62,1.12,.26);
      box3(-20.08,-19.08,.10,.46,-10.85,-8.75,'#232a33','#171d24','#1d232b');
      box3(-20.08,-19.78,.46,1.02,-10.85,-8.75,'#232a33','#171d24','#1d232b');
      {const bc=proj([-19.42,.46,-9.80]);
       if(bc){ctx.fillStyle='#f7f4ec';ctx.beginPath();
        ctx.ellipse(bc[0],bc[1],.34*bc[2],.13*bc[2],0,0,7);ctx.fill();
        ctx.fillStyle='rgba(210,204,192,.6)';ctx.beginPath();
        ctx.ellipse(bc[0],bc[1]+.03*bc[2],.28*bc[2],.09*bc[2],0,0,7);ctx.fill()}}
      [[-10.62],[-8.98]].forEach(([fz])=>
       box3(-19.30,-18.98,.30,.52,fz-.22,fz+.22,'#232a33','#171d24','#1d232b'));
      {const mc=proj([-19.62,1.06,-9.80]);
       if(mc&&window.drawPersonSprite)
        drawPersonSprite('manpuku-orca',mc[0],mc[1]+.53*mc[2],1.06*mc[2],false,1)}
      poly([[-19.95,.50,-10.70],[-19.30,.50,-10.70],[-19.30,.50,-10.30],[-19.95,.50,-10.30]],
       'rgba(253,246,227,.95)');
      box3(-18.4,-17.5,.4,.48,-10.15,-9.25,'#e8dfca','#cbbfa4','#d8cbb2')}
     [[-13.25],[-7.75]].forEach(([cz])=>dot3(-20.18,2.82,cz,.05,'#c9a35c'));
     // ===== bathroom: a real enterable room (door in its west wall) =====
     // x -15.5..-13.8, z -10.1..-7.5: tub across the south end, double
     // vanity + toilet along the east wall, walkway down the west side.
     const inBath=camX>-15.5&&camX<-13.8&&camZ>-10.1&&camZ<-7.5;
     const drawBathroom=()=>{
      const tile=mix('#dcebe8','#33444a'),tile2=mix('#c8dedd','#2a3a42');
      poly([[-15.5,.02,-10.1],[-13.8,.02,-10.1],[-13.8,.02,-7.5],[-15.5,.02,-7.5]],
       mix('#9fb8bc','#2c3a40')); // floor tiles
      for(let x=-15.2;x<-13.85;x+=.34)line3([x,.03,-10.1],[x,.03,-7.5],'rgba(240,248,250,.35)',1.1);
      for(let z=-9.8;z<-7.55;z+=.34)line3([-15.5,.03,z],[-13.8,.03,z],'rgba(240,248,250,.35)',1.1);
      poly([[-15.5,2.6,-10.1],[-13.8,2.6,-10.1],[-13.8,2.6,-7.5],[-15.5,2.6,-7.5]],
       mix('#f6f0e2','#3c382e')); // ceiling
      poly([[-15.15,2.58,-9.6],[-14.15,2.58,-9.6],[-14.15,2.58,-8.6],[-15.15,2.58,-8.6]],
       'rgba(255,240,205,'+(.55+.4*nf)+')'); // ceiling light panel
      poly([[-13.82,0,-10.1],[-13.82,0,-7.5],[-13.82,2.6,-7.5],[-13.82,2.6,-10.1]],tile);
      poly([[-15.5,0,-7.52],[-13.8,0,-7.52],[-13.8,2.6,-7.52],[-15.5,2.6,-7.52]],tile2);
      poly([[-15.5,0,-10.08],[-13.8,0,-10.08],[-13.8,2.6,-10.08],[-15.5,2.6,-10.08]],tile);
      [[-10.1,-9.6],[-8.8,-7.5]].forEach(([za,zb])=>
       poly([[-15.5,0,za],[-15.5,0,zb],[-15.5,2.6,zb],[-15.5,2.6,za]],tile));
      poly([[-15.5,2.1,-9.6],[-15.5,2.1,-8.8],[-15.5,2.6,-8.8],[-15.5,2.6,-9.6]],tile);
      for(let y=.3;y<2.55;y+=.3){ // tile grout lines
       line3([-13.81,y,-10.1],[-13.81,y,-7.5],'rgba(120,150,155,.4)',1);
       line3([-15.5,y,-7.51],[-13.8,y,-7.51],'rgba(120,150,155,.4)',1);
       line3([-15.5,y,-10.07],[-13.8,y,-10.07],'rgba(120,150,155,.4)',1)}
      line3([-13.81,1.02,-10.1],[-13.81,1.02,-7.5],'rgba(46,138,184,.75)',2.4); // accent strip
      line3([-15.5,1.02,-7.51],[-13.8,1.02,-7.51],'rgba(46,138,184,.75)',2.4);
      // frosted window over the tub + sill plant
      poly([[-15.25,1.7,-7.50],[-14.15,1.7,-7.50],[-14.15,2.4,-7.50],[-15.25,2.4,-7.50]],
       nf>.4?'rgba(255,214,140,.5)':'rgba(190,228,250,.85)','rgba(120,150,155,.9)',2);
      line3([-14.7,1.7,-7.49],[-14.7,2.4,-7.49],'rgba(120,150,155,.8)',1.8);
      dot3(-14.35,1.76,-7.44,.07,'#2e7d4f');
      // bathtub across the south end: rim, water, faucet, shower, screen
      box3(-15.45,-13.9,0,.58,-8.25,-7.55,'#ffffff','#d8e2e6','#eef4f6');
      poly([[-15.32,.50,-8.14],[-14.03,.50,-8.14],[-14.03,.50,-7.66],[-15.32,.50,-7.66]],
       'rgba(90,190,230,'+(.75-.2*nf)+')'); // bath water
      for(let i=0;i<4;i++)ripple3(-15.05+i*.3,.515,-7.9+((i*37)%3)*.07,.11,.5);
      line3([-14.05,.58,-7.62],[-14.05,.82,-7.62],'#b9c6cc',3);
      line3([-14.05,.82,-7.62],[-14.05,.82,-7.86],'#b9c6cc',3);
      dot3(-14.05,.80,-7.90,.035,'#8a9aa2');
      line3([-15.38,.58,-7.62],[-15.38,2.05,-7.62],'#b9c6cc',2.6); // shower riser
      line3([-15.38,2.05,-7.62],[-15.38,2.12,-7.92],'#b9c6cc',2.6);
      {const c=proj([-15.38,2.10,-7.95]);if(c){ctx.fillStyle='#dfe9ec';ctx.beginPath();
       ctx.ellipse(c[0],c[1],.09*c[2],.035*c[2],0,0,7);ctx.fill();
       ctx.strokeStyle='rgba(190,228,250,.5)';ctx.lineWidth=1.1;
       for(let i=-2;i<=2;i++){ctx.beginPath();ctx.moveTo(c[0]+i*.03*c[2],c[1]+2);
        ctx.lineTo(c[0]+i*.05*c[2],c[1]+.55*c[2]);ctx.stroke()}}}
      poly([[-15.45,.58,-8.24],[-14.55,.58,-8.24],[-14.55,1.95,-8.24],[-15.45,1.95,-8.24]],
       'rgba(190,228,250,.30)'); // glass shower screen
      line3([-15.45,1.95,-8.24],[-14.55,1.95,-8.24],'rgba(220,245,255,.8)',2);
      for(let i=0;i<3;i++){const c=proj([-14.95+i*.32,.78+((t*.35+i*.3)%1)*.35,-7.9]);
       if(c){ctx.fillStyle='rgba(255,255,255,'+(.16*(1-((t*.35+i*.3)%1)))+')';
        ctx.beginPath();ctx.ellipse(c[0],c[1],.13*c[2],.07*c[2],0,0,7);ctx.fill()}} // steam
      // double vanity along the east wall: cabinet, counter, 2 basins,
      // faucets, big mirror with light bar, amenities, folded towels
      box3(-14.45,-13.85,0,.78,-9.95,-8.95,'#5a4630','#453522','#54402c');
      box3(-14.50,-13.82,.78,.86,-10.0,-8.90,'#ffffff','#d8e2e6','#eef4f6');
      [[-9.70],[-9.20]].forEach(([bz])=>{
       const c=proj([-14.16,.87,bz]);if(c){ctx.fillStyle='#eef4f6';ctx.beginPath();
        ctx.ellipse(c[0],c[1],.20*c[2],.075*c[2],0,0,7);ctx.fill();
        ctx.strokeStyle='rgba(140,165,175,.9)';ctx.lineWidth=1.2;ctx.stroke();
        ctx.fillStyle='#b9c6cc';ctx.beginPath();
        ctx.ellipse(c[0],c[1],.035*c[2],.016*c[2],0,0,7);ctx.fill()}
       line3([-13.92,.86,bz],[-13.92,1.08,bz],'#b9c6cc',2.8);
       line3([-13.92,1.08,bz],[-14.12,1.08,bz],'#b9c6cc',2.8);
       dot3(-14.14,1.05,bz,.028,'#8a9aa2')});
      poly([[-13.84,1.05,-9.92],[-13.84,1.05,-8.98],[-13.84,2.05,-8.98],[-13.84,2.05,-9.92]],
       'rgba(200,232,248,.92)','rgba(201,163,92,.9)',2); // mirror
      line3([-13.83,1.95,-9.85],[-13.83,1.25,-9.30],'rgba(255,255,255,.55)',3);
      line3([-13.86,2.14,-9.9],[-13.86,2.14,-9.0],'#c9a35c',2.6); // light bar
      [[-9.72],[-9.45],[-9.18]].forEach(([lz])=>dot3(-13.88,2.14,lz,.04,'#ffe9b8',.5+.5*nf));
      [[-9.88,'#2e8ab8'],[-9.80,'#e85a6a'],[-9.02,'#f2b83a']].forEach(([bz,col])=>
       box3(-14.02,-13.90,.86,1.02,bz-.035,bz+.035,col,col,col)); // amenity bottles
      box3(-14.42,-14.18,.86,.96,-9.02,-8.92,'#ffffff','#e8e4da','#f2eee4'); // folded towels
      // toilet: tank, bowl, seat, paper holder
      box3(-14.08,-13.85,.55,.92,-8.82,-8.38,'#ffffff','#d8e2e6','#eef4f6');
      box3(-14.35,-13.88,.12,.42,-8.80,-8.40,'#ffffff','#d8e2e6','#eef4f6');
      {const c=proj([-14.12,.44,-8.60]);if(c){ctx.fillStyle='#ffffff';ctx.beginPath();
       ctx.ellipse(c[0],c[1],.20*c[2],.085*c[2],0,0,7);ctx.fill();
       ctx.strokeStyle='rgba(140,165,175,.9)';ctx.lineWidth=1.2;ctx.stroke();
       ctx.fillStyle='rgba(190,228,250,.8)';ctx.beginPath();
       ctx.ellipse(c[0],c[1],.12*c[2],.045*c[2],0,0,7);ctx.fill()}}
      dot3(-13.84,.72,-8.98,.055,'#ffffff'); // paper roll
      // towel rail + towels on the north wall, bath mat, robe, basket
      line3([-15.35,1.45,-10.04],[-14.55,1.45,-10.04],'#b9c6cc',2.6);
      [[-15.28,-14.98,'#ffffff'],[-14.92,-14.62,'#bfe6f7']].forEach(([tx0,tx1,col])=>
       poly([[tx0,.78,-10.03],[tx1,.78,-10.03],[tx1,1.45,-10.03],[tx0,1.45,-10.03]],col));
      poly([[-15.35,.035,-8.62],[-14.55,.035,-8.62],[-14.55,.035,-8.28],[-15.35,.035,-8.28]],
       mix('#f2ece0','#4a463c')); // bath mat
      poly([[-15.46,.75,-8.62],[-15.46,.75,-8.30],[-15.46,1.75,-8.30],[-15.46,1.75,-8.62]],
       'rgba(253,246,227,.95)'); // bathrobe on the west wall
      dot3(-15.47,1.82,-8.46,.03,'#c9a35c');
      box3(-14.30,-13.92,0,.42,-10.02,-9.68,'#a9744a','#7a5632','#8a653c'); // laundry basket
      box3(-14.24,-13.98,.42,.52,-9.96,-9.74,'#bfe6f7','#9cc8de','#a8d4ea');
      hotelBathFinish()};
     if(inBath)drawBathroom();
     else{ // glimpse through the open door, then the exterior wall
      const dq=[[-15.5,0,-9.6],[-15.5,0,-8.8],[-15.5,2.1,-8.8],[-15.5,2.1,-9.6]];
      const ds=clipCam(dq).map(projC);
      if(ds.length>=3){ctx.save();ctx.beginPath();
       ds.forEach((q,i)=>i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]));
       ctx.closePath();ctx.clip();drawBathroom();ctx.restore()}
      [[-10.1,-9.6],[-8.8,-7.5]].forEach(([za,zb])=>
       poly([[-15.52,0,za],[-15.52,0,zb],[-15.52,2.9,zb],[-15.52,2.9,za]],
        mix('#e9dfca','#403a30')));
      poly([[-15.52,2.1,-9.6],[-15.52,2.1,-8.8],[-15.52,2.9,-8.8],[-15.52,2.9,-9.6]],
       mix('#e9dfca','#403a30'));
      line3([-15.53,0,-9.62],[-15.53,2.12,-9.62],'rgba(90,64,36,.9)',2.4);
      line3([-15.53,0,-8.78],[-15.53,2.12,-8.78],'rgba(90,64,36,.9)',2.4);
      line3([-15.53,2.12,-9.62],[-15.53,2.12,-8.78],'rgba(90,64,36,.9)',2.4);
      poly([[-15.52,0,-8.8],[-15.95,0,-8.35],[-15.95,2.1,-8.35],[-15.52,2.1,-8.8]],
       mix('#a8c8d8','#33444c')); // open door leaf
      line3([-15.88,1.0,-8.42],[-15.80,1.0,-8.50],'#c9a35c',2.6);
      poly([[-15.54,2.22,-9.68],[-15.54,2.22,-8.72],[-15.54,2.52,-8.72],[-15.54,2.52,-9.68]],
       mix('#0d4a6e','#07293e'),'rgba(232,207,150,.9)',1.6);
      signText([-15.56,2.50,-8.80],[0,0,-.80],[0,-.26,0],
       [['バスルーム',.185,.14,'#ffffff']])}};
    if(camX<-13.85)drawRoom412();
    else{ // glimpse through the open 412 door from the corridor
     const dq=[[-13.8,0,-11.2],[-13.8,0,-9.8],[-13.8,2.15,-9.8],[-13.8,2.15,-11.2]];
     const ds=clipCam(dq).map(projC);
     if(ds.length>=3){ctx.save();ctx.beginPath();
      ds.forEach((q,i)=>i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]));
      ctx.closePath();ctx.clip();drawRoom412();ctx.restore()}
     poly([[-13.82,0,-9.8],[-13.82,0,-9.35],[-13.82,2.15,-9.35],[-13.82,2.15,-9.8]],
      mix('#7a5632','#3a2c1c'))} // open door leaf
   }
   if(nf>.01){ctx.fillStyle='rgba(20,12,4,'+(.10*nf)+')';ctx.fillRect(0,0,W,H)}
   if(sleepF>.02){ // eyelids: soft darkening top/bottom, slow breathing
    const lid=H*.30*sleepF*(0.92+0.08*Math.sin(t*.55));
    const lg=ctx.createLinearGradient(0,0,0,lid+70);
    lg.addColorStop(0,'rgba(4,6,14,'+(.88*sleepF)+')');lg.addColorStop(1,'rgba(4,6,14,0)');
    ctx.fillStyle=lg;ctx.fillRect(0,0,W,lid+70);
    const lg2=ctx.createLinearGradient(0,H,0,H-lid-70);
    lg2.addColorStop(0,'rgba(4,6,14,'+(.88*sleepF)+')');lg2.addColorStop(1,'rgba(4,6,14,0)');
    ctx.fillStyle=lg2;ctx.fillRect(0,H-lid-70,W,lid+70);
    ctx.fillStyle='rgba(6,10,22,'+(.22*sleepF)+')';ctx.fillRect(0,0,W,H);
    ctx.save();ctx.textAlign='center';ctx.fillStyle='rgba(230,242,255,'+(.85*sleepF)+')';
    ctx.font='700 26px sans-serif';
    for(let i=0;i<3;i++){const ph=((t*.35+i/3)%1);
     ctx.globalAlpha=sleepF*(1-ph)*.9;
     ctx.fillText('Z',W*.62+ph*36+Math.sin(t+i*2)*6,H*.42-ph*90)}
    ctx.restore()}
   drawRouteMap();return}
  // sky, sun/moon, clouds, stars, gulls (screen space, yaw-parallaxed)
  const sky=ctx.createLinearGradient(0,0,0,H*.72);
  sky.addColorStop(0,mix('#3d8fd1','#04101f'));sky.addColorStop(.62,mix('#9fd2ee','#0a2438'));
  sky.addColorStop(1,mix('#e8f4f8','#12344a'));
  ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
  const sunX=vx-Math.sin(yawE-.65)*W*.85,sunY=H*.16+Math.sin(pitchE)*H*.4;
  if(nf<.9){ctx.save();ctx.globalAlpha=1-nf;drawGlow(sunX,sunY,120,.85);
   ctx.fillStyle='#fff7dc';ctx.beginPath();ctx.arc(sunX,sunY,26,0,7);ctx.fill();ctx.restore()}
  if(nf>.05){ctx.save();ctx.globalAlpha=nf;
   for(let i=0;i<70;i++){const sx=((i*137.5-yawE*180)%W+W)%W,sy=(i*53.7)%(H*.42);
    ctx.fillStyle='rgba(255,255,255,'+(.35+.6*((i*29)%10)/10)+')';
    ctx.fillRect(sx,sy,1.6,1.6)}
   drawGlow(sunX+W*.22,sunY-14,64,.5*nf);
   ctx.fillStyle='#f4f7e8';ctx.beginPath();ctx.arc(sunX+W*.22,sunY-14,16,0,7);ctx.fill();
   ctx.fillStyle=mix('#9fd2ee','#0a2438');ctx.beginPath();
   ctx.arc(sunX+W*.22+7,sunY-19,13,0,7);ctx.fill();ctx.restore()}
  for(let i=0;i<6;i++){
   const cw=(54+i*13)*2.1;
   const im=tripImg(i%2?'assets/sprites/cloud-wispy.webp?v=68'
    :'assets/sprites/cloud-big.webp?v=68');
   const ch=im?cw*im.naturalHeight/im.naturalWidth:cw*.22;
   const span=W+cw;
   const cx=(((i*263+t*(4+i)-yawE*260)%span)+span)%span-cw/2,
    cy=clamp(H*(.07+.05*(i%3))+Math.sin(pitchE)*H*.35,ch/2+4,H*.5);
   const edgeFade=clamp(Math.min(cx+cw/2,W-(cx-cw/2))/(cw*.55),0,1);
   if(edgeFade<=.01)continue;
   ctx.save();ctx.globalAlpha=(nf>.5?.5:.9)*(.15+.85*edgeFade);
   if(im)ctx.drawImage(im,cx-cw/2,cy-ch/2,cw,ch);
   else{ctx.fillStyle=nf>.5?'rgba(20,40,60,.55)':'rgba(255,255,255,.88)';
    ctx.beginPath();ctx.ellipse(cx,cy,cw/2,cw*.11,0,0,7);
    ctx.ellipse(cx+cw*.22,cy+4,cw*.31,cw*.08,0,0,7);
    ctx.ellipse(cx-cw*.22,cy+5,cw*.27,cw*.075,0,0,7);ctx.fill()}
   ctx.restore()}
  if(nf<.6){ctx.strokeStyle='rgba(40,70,95,'+(.75-nf)+')';ctx.lineWidth=1.8;ctx.lineCap='round';
   for(let i=0;i<5;i++){const gx=((i*191+t*22-yawE*300)%(W+160)+(W+160))%(W+160)-80,
      gy=H*(.14+.045*i)+Math.sin(t*1.3+i)*5,fl=Math.sin(t*6+i*2)*4;
    ctx.beginPath();ctx.moveTo(gx-9,gy+fl);ctx.quadraticCurveTo(gx-3,gy-4,gx,gy);
    ctx.quadraticCurveTo(gx+3,gy-4,gx+9,gy+fl);ctx.stroke()}}
  // mountains to the north (behind you as you arrive)
  const mOff=-Math.sin(yawE-Math.PI)*W*.9,mBase=H*.60+Math.sin(pitchE)*H*.5;
  ctx.fillStyle=mix('#5d84a0','#0a1e30');ctx.beginPath();ctx.moveTo(mOff-W*.7,mBase);
  [[-.55,.20],[-.34,.30],[-.12,.22],[.08,.34],[.30,.24],[.52,.31],[.72,.20]]
   .forEach(([fx,fh])=>ctx.lineTo(mOff+fx*W,mBase-fh*H));
  ctx.lineTo(mOff+W*.75,mBase);ctx.closePath();ctx.fill();
  ctx.fillStyle=mix('#476b86','#071626');ctx.beginPath();ctx.moveTo(mOff-W*.7,mBase);
  [[-.45,.13],[-.2,.19],[.02,.12],[.24,.20],[.48,.13],[.72,.17]]
   .forEach(([fx,fh])=>ctx.lineTo(mOff+fx*W,mBase-fh*H));
  ctx.lineTo(mOff+W*.75,mBase);ctx.closePath();ctx.fill();
  // ground: plaza paving, white-gravel pine beds, lawn, beach + sea sides
  poly([[-70,0,-40],[70,0,-40],[70,0,70],[-70,0,70]],mix('#7d9b6a','#12261e'));
  [-1,1].forEach(sd=>{ // sea beyond the buildings, south
   poly([[sd*15,-.15,3],[sd*80,-.15,3],[sd*80,-.15,90],[sd*15,-.15,90]],
    mix('#1b7fae','#06283e'));
   poly([[sd*13.5,-.05,.5],[sd*17,-.05,.5],[sd*17,-.05,4.5],[sd*13.5,-.05,4.5]],
    mix('#e8d9ae','#4a4230')); // sand strip
   for(let i=0;i<7;i++){const zz=6+i*4.5; // wave sparkle lines
    line3([sd*(16+i*1.3),-.08,zz],[sd*(30+i*2),-.08,zz+.8],
     'rgba(255,255,255,'+(.34-nf*.2)+')',1.6)}});
  poly([[-13,0,-19],[13,0,-19],[13,0,-3.8],[-13,0,-3.8]],mix('#c9c2b2','#3a3f42'));
  for(let x=-12;x<=12;x+=2)line3([x,.012,-19],[x,.012,-3.8],'rgba(90,84,70,.35)',1.1);
  for(let z=-18;z<=-4;z+=2)line3([-13,.012,z],[13,.012,z],'rgba(90,84,70,.35)',1.1);
  poly([[-3.2,.016,-19],[3.2,.016,-19],[3.2,.016,-3.8],[-3.2,.016,-3.8]],
   mix('#b7ab92','#33302a')); // approach carpet of stone
  [-1,1].forEach(sd=>{ // white gravel beds (白砂青松) with pines
   const gx=sd<0?11.85:12.6; // east bed stops at the hotel frontage
   poly([[sd*4.6,.02,-18],[sd*gx,.02,-18],[sd*gx,.02,-5],[sd*4.6,.02,-5]],
    mix('#e9e4d4','#4c4a40'));
   poly([[sd*4.6,.03,-18],[sd*gx,.03,-18],[sd*gx,.03,-16.8],[sd*4.6,.03,-16.8]],
    mix('#8fae6d','#1d3324'))});
  const pine=(x,z,h)=>{const c=proj([x,0,z]);if(!c)return;const u=c[2];
   const im=tripImg('assets/sprites/tree-street.webp?v=68');
   if(im){const hh=h*u,ww=hh*im.naturalWidth/im.naturalHeight;
    ctx.fillStyle='rgba(0,0,0,.20)';ctx.beginPath();
    ctx.ellipse(c[0]+.3*u,c[1]+2,1.4*u,.2*u,0,0,7);ctx.fill();
    ctx.save();ctx.globalAlpha=.98-nf*.25;ctx.drawImage(im,c[0]-ww/2,c[1]-hh,ww,hh);ctx.restore();return}
   ctx.strokeStyle=mix('#5a4632','#241a12');ctx.lineWidth=Math.max(1.4,.16*u);ctx.lineCap='round';
   ctx.beginPath();ctx.moveTo(c[0],c[1]);
   ctx.quadraticCurveTo(c[0]+.3*u,c[1]-h*.55*u,c[0]+.55*u,c[1]-h*.82*u);ctx.stroke();
   ctx.fillStyle=mix('#2e5d3a','#0e2a1a');
   [[.55,.95,1.5],[.1,.82,1.15],[1.0,.80,1.05],[.55,.68,.85]].forEach(([ox,oy,r])=>{
    ctx.beginPath();ctx.ellipse(c[0]+ox*u,c[1]-h*oy*u,r*u,r*.30*u,0,0,7);ctx.fill()});
   ctx.fillStyle='rgba(0,0,0,.20)';ctx.beginPath();
   ctx.ellipse(c[0]+.4*u,c[1]+2,1.5*u,.22*u,0,0,7);ctx.fill()};
  const palm=(x,z,h)=>{const c=proj([x,0,z]);if(!c)return;const u=c[2];
   const im=tripImg('assets/sprites/tree-palm.webp?v=68');
   if(im){const hh=h*u,ww=hh*im.naturalWidth/im.naturalHeight;
    ctx.fillStyle='rgba(0,0,0,.18)';ctx.beginPath();
    ctx.ellipse(c[0]+.3*u,c[1]+2,1.1*u,.18*u,0,0,7);ctx.fill();
    ctx.save();ctx.globalAlpha=.98-nf*.25;ctx.drawImage(im,c[0]-ww/2,c[1]-hh,ww,hh);ctx.restore();return}
   ctx.strokeStyle=mix('#8a7355','#33291c');ctx.lineWidth=Math.max(1.2,.13*u);ctx.lineCap='round';
   ctx.beginPath();ctx.moveTo(c[0],c[1]);
   ctx.quadraticCurveTo(c[0]+.25*u,c[1]-h*.6*u,c[0]+.6*u,c[1]-h*u);ctx.stroke();
   ctx.strokeStyle=mix('#3d7d46','#12301c');ctx.lineWidth=Math.max(1,.07*u);
   for(let i=0;i<7;i++){const a=-.25-i*.42,ex=c[0]+.6*u+Math.cos(a)*1.7*u,
     ey=c[1]-h*u+Math.sin(a)*1.1*u+.55*u;
    ctx.beginPath();ctx.moveTo(c[0]+.6*u,c[1]-h*u);
    ctx.quadraticCurveTo(c[0]+.6*u+Math.cos(a)*1.2*u,c[1]-h*u+Math.sin(a)*1.2*u-.35*u,ex,ey);
    ctx.stroke()}
   ctx.fillStyle='rgba(0,0,0,.18)';ctx.beginPath();
   ctx.ellipse(c[0]+.3*u,c[1]+2,1.1*u,.18*u,0,0,7);ctx.fill()};
  // buildings: stadium masses, pergola roofs, hotel, entrance facade
  // All six faces, far-to-near by centroid depth. The south (z1) face
  // used to be missing entirely, so from the dolphin lagoon the hotel
  // read as a white blank with lawn showing through its footprint and
  // no visible entrance wall at all.
  const block=(x0,x1,z0,z1,h,fill)=>{
   const faces=[
    {pts:[[x0,0,z0],[x1,0,z0],[x1,h,z0],[x0,h,z0]],fill},
    {pts:[[x0,0,z1],[x1,0,z1],[x1,h,z1],[x0,h,z1]],fill},
    {pts:[[x0,0,z0],[x0,h,z0],[x0,h,z1],[x0,0,z1]],fill},
    {pts:[[x1,0,z0],[x1,h,z0],[x1,h,z1],[x1,0,z1]],fill},
    {pts:[[x0,h,z0],[x1,h,z0],[x1,h,z1],[x0,h,z1]],fill:mix('#8fa3ad','#1c2a33')}];
   faces.forEach(f=>{const c=f.pts.reduce((a,q)=>[a[0]+q[0]/4,a[1]+q[1]/4,a[2]+q[2]/4],[0,0,0]);
    f.d=cam(c)[2]});
   faces.sort((a,b)=>b.d-a.d).forEach(f=>poly(f.pts,f.fill))};
  const label=(txt,x,y,z,size,col,maxWm)=>{const c=proj([x,y,z]);if(!c||camZ>z)return;
   ctx.save();ctx.textAlign='center';ctx.fillStyle=col;
   if(nf>.05){ctx.shadowColor='rgba(140,220,255,.9)';ctx.shadowBlur=14*nf}
   fittedText(txt,c[0],c[1],(maxWm||9)*c[2],Math.max(8,size*c[2]),
    '700','"Hiragino Sans",sans-serif');ctx.restore()};
  block(-17,-7.5,-3.8,9,11.5,mix('#dfe6e8','#2a3438')); // orca stadium (east)
  block(7.5,17,-3.8,9,10.5,mix('#dfe6e8','#2a3438'));  // dolphin stadium (west)
  block(17,27,-3.8,8,9,mix('#cfdadd','#242e33'));      // aqua hall
  [-1,1].forEach(sd=>{for(let i=0;i<6;i++) // reciprocal pergola beams
    line3([sd*(8+i*1.5),11.6,-3.9],[sd*(8.8+i*1.5),12.3,2.5],
     mix('#f2f4f4','#3d4a50'),3)});
  [[-17,-7.5],[7.5,17],[17,27]].forEach(([bx0,bx1])=>{ // north facade detail
   for(let x=bx0+1.2;x<bx1;x+=1.9)line3([x,0,-3.84],[x,8.6,-3.84],'rgba(120,140,150,.35)',1.2);
   line3([bx0,3.1,-3.84],[bx1,3.1,-3.84],'rgba(120,140,150,.45)',1.6);
   for(let x=bx0+.8;x<bx1-.6;x+=1.9)
    poly([[x,4.1,-3.83],[x+1.15,4.1,-3.83],[x+1.15,6.0,-3.83],[x,6.0,-3.83]],
     nf>.4?'rgba(255,214,140,.55)':'rgba(90,140,170,.72)','rgba(240,248,250,.5)',1.1)});
  label('オルカスタジアム',-12.2,7.4,-3.85,.62,mix('#17506e','#bfe6f7'),8.6);
  label('ドルフィンスタジアム',12.2,7.0,-3.85,.58,mix('#17506e','#bfe6f7'),8.6);
  label('アクアホール',21.5,6.6,-3.85,.62,mix('#17506e','#bfe6f7'),9);
  // aquarium hotel (east side of the plaza, fictional name): you can
  // walk in through the glass doors under the canopy
  block(-21.9,-12,-17.5,-6.5,18,mix('#eef1f1','#2c3438'));
  for(let r=0;r<6;r++)for(let cI=0;cI<6;cI++){
   const c=proj([-11.97,3.6+r*2.45,-16.4+cI*1.62]);if(!c)continue;
   ctx.fillStyle=nf>.4?'rgba(255,214,140,'+(.35+.6*((r*6+cI)%3)/2)+')'
    :'rgba(90,140,170,.78)';
   ctx.fillRect(c[0]-.42*c[2],c[1]-.65*c[2],.84*c[2],1.3*c[2])}
  poly([[-11.96,0,HOTEL.door0],[-11.96,0,HOTEL.door1],
        [-11.96,3.2,HOTEL.door1],[-11.96,3.2,HOTEL.door0]],
   nf>.4?'rgba(255,216,150,.92)':'rgba(46,110,140,.92)'); // entrance glass
  [-13.8,-12.9,-12,-11.1,-10.2].forEach(zz=>
   line3([-11.94,0,zz],[-11.94,3.2,zz],'rgba(240,248,250,.85)',1.8));
  poly([[-13.1,3.35,-14.2],[-10.35,3.35,-14.2],[-10.35,3.35,-9.8],[-13.1,3.35,-9.8]],
   mix('#0d4a6e','#07293e')); // canopy
  poly([[-13.1,3.02,-14.2],[-10.35,3.02,-14.2],[-10.35,3.35,-14.2],[-13.1,3.35,-14.2]],
   mix('#0a3a56','#051e2e'));
  const hSign=proj([-11.9,4.35,-12]);
  if(hSign){ctx.save();ctx.textAlign='center';
   ctx.fillStyle=mix('#0d4a6e','#bfe6f7');
   ctx.font='700 '+Math.max(11,.52*hSign[2])+'px "Hiragino Mincho ProN","Yu Mincho",serif';
   if(nf>.05){ctx.shadowColor='rgba(140,220,255,.9)';ctx.shadowBlur=14*nf}
   ctx.fillText('うみかぜホテル',hSign[0],hSign[1]);ctx.restore()}
  poly([[-12.6,.018,-13.9],[-8.4,.018,-13.9],[-8.4,.018,-10.1],[-12.6,.018,-10.1]],
   mix('#a89a7e','#37332a')); // approach to the doors
  // balcony decks on every guest floor (ocean-view rooms), ship-like
  // white slabs with glass rails and a few lit windows behind them
  for(let r=0;r<6;r++){const by=3.05+r*2.45;
   poly([[-11.98,by,-16.9],[-11.35,by,-16.9],[-11.35,by,-7.1],[-11.98,by,-7.1]],
    mix('#e8ecec','#39434a'));
   poly([[-11.38,by,-16.9],[-11.38,by+1.02,-16.9],[-11.38,by+1.02,-7.1],[-11.38,by,-7.1]],
    nf>.4?'rgba(170,220,245,.30)':'rgba(150,205,235,.42)');
   line3([-11.36,by+1.04,-16.9],[-11.36,by+1.04,-7.1],mix('#8fa3ad','#4a565e'),2.4);
   for(let zz=-16.5;zz<=-7.4;zz+=1.62)
    line3([-11.36,by,zz],[-11.36,by+1.02,zz],'rgba(120,145,155,.55)',1.3)}
  // porte-cochere columns, red carpet, planters, brass bell cart
  [[-10.55,-13.75],[-10.55,-10.25]].forEach(([px,pz])=>{
   poly([[px-.14,0,pz-.14],[px+.14,0,pz-.14],[px+.14,3.35,pz-.14],[px-.14,3.35,pz-.14]],
    mix('#eef1f1','#3a444a'));
   poly([[px-.2,3.35,pz-.2],[px+.2,3.35,pz-.2],[px+.2,3.52,pz-.2],[px-.2,3.52,pz-.2]],
    mix('#0d4a6e','#07293e'))});
  poly([[-12.4,.03,-12.75],[-9.6,.03,-12.75],[-9.6,.03,-11.25],[-12.4,.03,-11.25]],
   mix('#8c2f3e','#3d141c'));
  line3([-12.4,.035,-12.75],[-9.6,.035,-12.75],'rgba(232,207,150,.8)',1.6);
  line3([-12.4,.035,-11.25],[-9.6,.035,-11.25],'rgba(232,207,150,.8)',1.6);
  [[-11.5,-14.35],[-11.5,-9.65]].forEach(([px,pz])=>{
   poly([[px-.42,0,pz-.42],[px+.42,0,pz-.42],[px+.42,.55,pz-.42],[px-.42,.55,pz-.42]],
    mix('#546a78','#2c363c'));
   const c=proj([px,.55,pz]);if(c){ctx.strokeStyle=mix('#2e7d4f','#12301c');
    ctx.lineCap='round';for(let j=0;j<7;j++){ctx.lineWidth=Math.max(1.3,.03*c[2]);
     const a2=j/7*Math.PI*2;ctx.beginPath();ctx.moveTo(c[0],c[1]);
     ctx.quadraticCurveTo(c[0]+Math.cos(a2)*.3*c[2],c[1]-.5*c[2],
      c[0]+Math.cos(a2)*.44*c[2],c[1]-.72*c[2]);ctx.stroke()}}});
  {const bc=proj([-10.9,0,-14.6]);if(bc){const u=bc[2];
   ctx.strokeStyle='#c9a35c';ctx.lineWidth=Math.max(1.6,.035*u);ctx.lineCap='round';
   ctx.beginPath();ctx.moveTo(bc[0]-.34*u,bc[1]);ctx.lineTo(bc[0]-.34*u,bc[1]-1.35*u);
   ctx.quadraticCurveTo(bc[0],bc[1]-1.72*u,bc[0]+.34*u,bc[1]-1.35*u);
   ctx.lineTo(bc[0]+.34*u,bc[1]);ctx.stroke();
   ctx.fillStyle=mix('#7a4a5e','#33202a');
   ctx.fillRect(bc[0]-.27*u,bc[1]-.62*u,.54*u,.58*u);
   ctx.fillStyle=mix('#2e6e8c','#14303e');
   ctx.fillRect(bc[0]-.22*u,bc[1]-1.08*u,.44*u,.42*u)}}
  // automatic doors slide open as you approach the entrance
  {const doorD=Math.hypot(camX+11.4,camZ+12);
   const open=clamp(1-(doorD-1.2)/3.2,0,1)*1.55;
   [[HOTEL.door0,-12-open],[-12+open,HOTEL.door1]].forEach(([za,zb])=>{
    if(zb-za<.05)return;
    poly([[-11.92,.06,za],[-11.92,.06,zb],[-11.92,3.14,zb],[-11.92,3.14,za]],
     nf>.4?'rgba(255,224,170,.55)':'rgba(140,205,235,.55)')});
   if(open>.25)planeText3([-11.82,3.58,-12.85],[0,0,1.7],[0,-.30,0],()=>{
    ctx.textAlign='center';ctx.fillStyle=mix('#0d4a6e','#bfe6f7');
    ctx.font='700 .21px sans-serif';ctx.fillText('自動ドア',.85,.22)})}
  // Dolphin lagoon beside the lobby: a big outdoor POOL you can enter
  // through the east gate and wade in with the two dolphins.
  poly([[LAGOON.deckX0,.03,LAGOON.deckZ0],[LAGOON.deckX1,.03,LAGOON.deckZ0],
        [LAGOON.deckX1,.03,LAGOON.deckZ1],[LAGOON.deckX0,.03,LAGOON.deckZ1]],
   mix('#cbbfa4','#3d382c')); // deck
  for(let x=LAGOON.deckX0+.4;x<LAGOON.deckX1;x+=.55)
   line3([x,.04,LAGOON.deckZ0],[x,.04,LAGOON.deckZ1],'rgba(120,100,70,.35)',1.1);
  for(let z=LAGOON.deckZ0+.45;z<LAGOON.deckZ1;z+=.45)
   line3([LAGOON.deckX0,.04,z],[LAGOON.deckX1,.04,z],'rgba(120,100,70,.22)',1);
  poly([[LAGOON.x0-.16,.10,LAGOON.z0-.16],[LAGOON.x1+.16,.10,LAGOON.z0-.16],
        [LAGOON.x1+.16,.10,LAGOON.z1+.16],[LAGOON.x0-.16,.10,LAGOON.z1+.16]],
   mix('#e8e2d2','#4a463c')); // stone coping
  poly([[LAGOON.x0,.13,LAGOON.z0],[LAGOON.x1,.13,LAGOON.z0],
        [LAGOON.x1,.13,LAGOON.z1],[LAGOON.x0,.13,LAGOON.z1]],
   mix('#1b9ec4','#07384e')); // pool water
  poly([[LAGOON.x0+.5,.135,LAGOON.z0+.35],[LAGOON.x1-.5,.135,LAGOON.z0+.35],
        [LAGOON.x1-.5,.135,LAGOON.z1-.35],[LAGOON.x0+.5,.135,LAGOON.z1-.35]],
   'rgba(13,110,158,'+(.45-.15*nf)+')'); // deeper centre
  for(let x=LAGOON.x0+.6;x<LAGOON.x1;x+=.6)
   line3([x,.14,LAGOON.z0],[x,.14,LAGOON.z1],'rgba(190,235,250,.28)',1.1);
  for(let z=LAGOON.z0+.45;z<LAGOON.z1;z+=.45)
   line3([LAGOON.x0,.14,z],[LAGOON.x1,.14,z],'rgba(190,235,250,.22)',1.1);
  for(let i=0;i<16;i++){const fx=LAGOON.x0+.4+((i*1.37+t*.25)%4.2),
    fz=LAGOON.z0+.25+(i%5)*.36;
   line3([fx,.15,fz],[fx+.42,.15,fz+.05],'rgba(255,255,255,'+(.42-.2*nf)+')',1.5)}
  for(let i=0;i<3;i++) // entry steps inside the gate
   poly([[LAGOON.x1-.28-i*.30,.12-i*.05,LAGOON.gate0+.12],
         [LAGOON.x1-i*.30,.12-i*.05,LAGOON.gate0+.12],
         [LAGOON.x1-i*.30,.12-i*.05,LAGOON.gate1-.12],
         [LAGOON.x1-.28-i*.30,.12-i*.05,LAGOON.gate1-.12]],
    mix('#bfe0ea','#2c4a56'));
  line3([LAGOON.x1+.05,.85,LAGOON.gate0+.15],[LAGOON.x1-.95,.30,LAGOON.gate0+.15],
   'rgba(210,225,232,.95)',2.4); // handrail into the water
  for(let i=0;i<=12;i++){const fx=lerp(LAGOON.x0+.25,LAGOON.x1-.25,i/12);
   const c=proj([fx,.20,-5.92]);if(c){ctx.fillStyle=i%2?'#e85a6a':'#f6f2e6';
    ctx.beginPath();ctx.arc(c[0],c[1],Math.max(1.4,.075*c[2]),0,7);ctx.fill()}}
  line3([LAGOON.x0+.2,.18,-5.92],[LAGOON.x1-.2,.18,-5.92],'rgba(240,248,250,.6)',1.4);
  // two dolphins swimming together; they keep clear of a wading player
  {let pcx=-15+Math.sin(t*.17)*1.55;const pdir=Math.cos(t*.17)>=0?1:-1;
   let pcz=-5.18+Math.cos(t*.11)*.28;
   if(inLagoon&&Math.hypot(pcx-camX,pcz-camZ)<2.3){
    pcx=clamp(camX+(pcx<camX?-2.3:2.3),LAGOON.x0+1.5,LAGOON.x1-1.5);
    pcz=clamp(camZ+(pcz<camZ?-.75:.75),LAGOON.z0+.75,LAGOON.z1-.75)}
   [[-.62,-.34,0],[.55,.38,.9]].forEach(([ox,oz,ph])=>{
    const dx=pcx+ox*pdir,dz=pcz+oz,dy=.20+Math.sin(t*1.9+ph)*.05;
    const sc2=proj([dx,.16,dz]);
    if(sc2){ctx.fillStyle='rgba(6,48,74,.30)';ctx.beginPath();
     ctx.ellipse(sc2[0],sc2[1],.95*sc2[2],.30*sc2[2],0,0,7);ctx.fill();
     ctx.strokeStyle='rgba(235,250,255,.55)';ctx.lineWidth=Math.max(1,.018*sc2[2]);
     ctx.beginPath();ctx.ellipse(sc2[0]-pdir*.85*sc2[2],sc2[1],.55*sc2[2],.17*sc2[2],0,0,7);
     ctx.stroke()}
    line3([dx-pdir*.8,.17,dz],[dx-pdir*2.1,.17,dz-.42],'rgba(240,252,255,.5)',1.8);
    line3([dx-pdir*.8,.17,dz],[dx-pdir*2.1,.17,dz+.42],'rgba(240,252,255,.5)',1.8);
    const dc=proj([dx,dy,dz]);
    if(dc&&window.drawPersonSprite)drawPersonSprite('pacific-2',dc[0],
     dc[1]+.44*dc[2],.88*dc[2],pdir<0,.97);
    poly([[dx-1.25,.24,dz-.55],[dx+1.25,.24,dz-.55],
          [dx+1.25,.24,dz+.55],[dx-1.25,.24,dz+.55]],
     'rgba(27,158,196,'+(.34-.10*nf)+')'); // water over lower body
    for(let i=0;i<5;i++){const c=proj([dx-pdir*(.75+i*.22),
      .32+Math.sin(t*7+i*1.7+ph)*.05,dz+Math.sin(i*2.3+ph)*.18]);
     if(c){ctx.fillStyle='rgba(245,253,255,.9)';ctx.beginPath();
      ctx.arc(c[0],c[1],Math.max(1.1,.035*c[2]),0,7);ctx.fill()}}})}
  // ripples around the wading player
  if(immersion>.05){for(let i=0;i<3;i++){
   const rr2=.45+i*.38+((t*.55+i*.33)%1)*.30;
   const c=proj([camX,.17,camZ]);if(c){ctx.strokeStyle=
    'rgba(235,250,255,'+(.55*immersion*(1-i*.25))+')';
    ctx.lineWidth=Math.max(1.2,.02*c[2]);ctx.beginPath();
    ctx.ellipse(c[0],c[1],rr2*c[2],rr2*.30*c[2],0,0,7);ctx.stroke()}}}
  // fence with a real gate gap on the east side + gate sign + lifebuoy
  for(let zz=-6.3;zz<=-4.05;zz+=.42){
   if(zz>LAGOON.gate0-.1&&zz<LAGOON.gate1+.1)continue;
   line3([-12.3,0,zz],[-12.3,.85,zz],'rgba(120,150,160,.8)',1.6)}
  line3([-12.3,.85,-6.35],[-12.3,.85,LAGOON.gate0],'rgba(120,150,160,.85)',2.2);
  line3([-12.3,.85,LAGOON.gate1],[-12.3,.85,-4.0],'rgba(120,150,160,.85)',2.2);
  line3([-12.3,.45,-6.35],[-12.3,.45,LAGOON.gate0],'rgba(120,150,160,.6)',1.5);
  line3([-12.3,.45,LAGOON.gate1],[-12.3,.45,-4.0],'rgba(120,150,160,.6)',1.5);
  [[LAGOON.gate0],[LAGOON.gate1]].forEach(([gz])=>
   line3([-12.3,0,gz],[-12.3,1.05,gz],'rgba(90,110,120,.95)',2.8));
  poly([[-12.34,.88,-5.98],[-12.34,.88,-4.42],
        [-12.34,1.42,-4.42],[-12.34,1.42,-5.98]],
   mix('#0d4a6e','#07293e'),'rgba(232,207,150,.9)',1.8);
  // gate sign readable from BOTH sides (pool side and plaza side):
  // each face's text runs the correct way for its viewer, never mirrored
  planeText3([-12.38,1.40,-4.50],[0,0,-1.40],[0,-.50,0],()=>{
   ctx.textAlign='center';ctx.fillStyle='#ffffff';
   fittedText('ドルフィンラグーン',.70,.22,1.24,.14);
   ctx.fillStyle='#bfe6f7';
   fittedText('ホテル入口は北側の扉',.70,.41,1.24,.105,'600')});
  planeText3([-12.26,1.40,-5.90],[0,0,1.40],[0,-.50,0],()=>{
   ctx.textAlign='center';ctx.fillStyle='#ffffff';
   fittedText('ドルフィンラグーン',.70,.22,1.24,.14);
   ctx.fillStyle='#bfe6f7';
   fittedText('入って泳げます',.70,.41,1.24,.105,'600')});
  // ===== hotel entrance from the lagoon side =====
  // The pool sits against the hotel's south wall, and the lobby door
  // in that wall (x -14.4..-13.2) is the way back inside -- but the
  // exterior south face used to be blank, so from the water, the deck
  // or the gate there was no visible door at all. Now the south facade
  // carries the hotel name, lit windows, a warm glass door with canopy
  // and sconces, direction signs on the wall pointing along the north
  // deck strip to the door, and floor chevrons + a carpet strip on
  // the deck. All signs face south toward the pool (text runs -x in
  // world space so it reads correctly looking north).
  {const fz=-6.44; // just south of the hotel block's south face (-6.5)
   // lit guest-room windows on the south facade
   for(let r=0;r<3;r++)for(let cI=0;cI<5;cI++){
    const wx=-18.6+cI*1.55,wy=3.9+r*2.45;
    poly([[wx-.42,wy-.65,fz],[wx+.42,wy-.65,fz],[wx+.42,wy+.65,fz],[wx-.42,wy+.65,fz]],
     nf>.4?'rgba(255,214,140,'+(.4+.5*((r*5+cI)%3)/2)+')':'rgba(90,140,170,.75)',
     'rgba(240,248,250,.55)',1.2)}
   // hotel name high on the south facade, visible from anywhere in the pool
   planeText3([-13.55,5.55,fz],[-4.6,0,0],[0,-.72,0],()=>{
    ctx.textAlign='center';
    ctx.fillStyle=mix('#0d4a6e','#bfe6f7');
    ctx.font='700 .52px "Hiragino Mincho ProN","Yu Mincho",serif';
    ctx.fillText('うみかぜホテル',2.3,.52)});
   // warm glass door into the lobby + frame + handles
   poly([[-14.4,0,fz],[-13.2,0,fz],[-13.2,2.5,fz],[-14.4,2.5,fz]],
    nf>.4?'rgba(255,216,150,.92)':'rgba(120,195,228,.88)');
   [[-14.4],[-13.8],[-13.2]].forEach(([dx])=>
    line3([dx,0,fz+.01],[dx,2.5,fz+.01],'rgba(240,248,250,.9)',2.6));
   line3([-14.4,2.5,fz+.01],[-13.2,2.5,fz+.01],'rgba(240,248,250,.9)',2.6);
   line3([-13.92,.95,fz+.02],[-13.92,1.35,fz+.02],'#c9a35c',3.2);
   line3([-13.68,.95,fz+.02],[-13.68,1.35,fz+.02],'#c9a35c',3.2);
   // canopy over the door + sign band on its face
   poly([[-14.75,2.62,-6.02],[-12.85,2.62,-6.02],[-12.85,2.62,fz],[-14.75,2.62,fz]],
    mix('#0d4a6e','#07293e'));
   poly([[-14.75,2.30,-6.02],[-12.85,2.30,-6.02],[-12.85,2.62,-6.02],[-14.75,2.62,-6.02]],
    mix('#0a3a56','#051e2e'));
   planeText3([-12.92,2.60,-6.00],[-1.76,0,0],[0,-.28,0],()=>{
    ctx.textAlign='center';ctx.fillStyle='#ffffff';
    ctx.font='700 .20px sans-serif';ctx.fillText('ホテル入口',.88,.20)});
   // sconces flanking the door + warm light pool on the deck
   [[-14.85],[-12.75]].forEach(([sx])=>{
    const c=proj([sx,2.05,fz+.05]);
    if(c){drawGlow(c[0],c[1],.62*c[2],.55+.45*nf);
     ctx.fillStyle='#ffe9b8';ctx.beginPath();
     ctx.ellipse(c[0],c[1],.07*c[2],.13*c[2],0,0,7);ctx.fill()}});
   poly([[-14.55,.045,-6.42],[-13.05,.045,-6.42],[-13.05,.045,-5.95],[-14.55,.045,-5.95]],
    'rgba(255,225,170,'+(.16+.30*nf)+')');
   // carpet strip from the door to the pool edge
   poly([[-14.12,.04,-6.45],[-13.48,.04,-6.45],[-13.48,.04,-6.08],[-14.12,.04,-6.08]],
    mix('#8c2f3e','#3d141c'));
   line3([-14.12,.045,-6.45],[-14.12,.045,-6.08],'rgba(232,207,150,.8)',1.4);
   line3([-13.48,.045,-6.45],[-13.48,.045,-6.08],'rgba(232,207,150,.8)',1.4);
   // direction sign on the south wall facing the pool centre, so
   // looking north from the water the entrance is signed even though
   // the door itself sits at the north-east corner, off to the right
   poly([[-16.55,2.38,fz],[-14.70,2.38,fz],[-14.70,2.80,fz],[-16.55,2.80,fz]],
    mix('#0d4a6e','#07293e'),'rgba(232,207,150,.9)',1.8);
   planeText3([-14.76,2.78,fz+.01],[-1.73,0,0],[0,-.38,0],()=>{
    ctx.textAlign='center';ctx.fillStyle='#ffffff';
    fittedText('ホテル入口 →',.865,.27,1.52,.205)});
   // wall direction sign west of the door, arrow pointing east along
   // the north deck strip (the gate sign covers the east approach)
   [[-16.55,'ホテル入口 →']].forEach(([sx,txt])=>{
    poly([[sx-.95,1.72,fz],[sx+.95,1.72,fz],[sx+.95,2.24,fz],[sx-.95,2.24,fz]],
     mix('#0d4a6e','#07293e'),'rgba(232,207,150,.9)',1.8);
    planeText3([sx+.88,2.20,fz+.01],[-1.76,0,0],[0,-.44,0],()=>{
     ctx.textAlign='center';ctx.fillStyle='#ffffff';
     fittedText(txt,.88,.30,1.56,.21)})});
   // ground-floor windows + planters along the south facade, so the
   // wall reads as the hotel's ground floor from the water
   for(let i=0;i<3;i++){const wx=-17.9+i*1.55;
    poly([[wx-.55,.75,fz],[wx+.55,.75,fz],[wx+.55,2.35,fz],[wx-.55,2.35,fz]],
     nf>.4?'rgba(255,214,140,.80)':'rgba(120,195,228,.85)','rgba(240,248,250,.8)',1.6);
    line3([wx,.75,fz+.01],[wx,2.35,fz+.01],'rgba(240,248,250,.7)',1.6);
    poly([[wx-.62,0,fz+.02],[wx+.62,0,fz+.02],[wx+.62,.42,fz+.30],[wx-.62,.42,fz+.30]],
     mix('#546a78','#2c363c'));
    const pc=proj([wx,.42,fz+.16]);
    if(pc){ctx.strokeStyle=mix('#2e7d4f','#12301c');ctx.lineCap='round';
     for(let j=0;j<6;j++){ctx.lineWidth=Math.max(1.2,.028*pc[2]);
      const a2=j/6*Math.PI*2;ctx.beginPath();ctx.moveTo(pc[0],pc[1]);
      ctx.quadraticCurveTo(pc[0]+Math.cos(a2)*.26*pc[2],pc[1]-.42*pc[2],
       pc[0]+Math.cos(a2)*.38*pc[2],pc[1]-.58*pc[2]);ctx.stroke()}}}
   line3([-19.6,2.62,fz],[-12.2,2.62,fz],'rgba(13,74,110,.55)',3); // facade band
   // projecting blade sign beside the door, perpendicular to the wall:
   // readable from the gate and the east deck, where the flat door sign
   // is edge-on and invisible
   line3([-12.95,3.22,fz],[-12.95,3.22,-5.30],'rgba(90,110,120,.95)',2.6);
   poly([[-12.95,2.38,fz],[-12.95,2.38,-5.26],[-12.95,3.18,-5.26],[-12.95,3.18,fz]],
    mix('#0d4a6e','#07293e'),'rgba(232,207,150,.95)',2);
   planeText3([-12.93,3.14,-6.38],[0,0,1.06],[0,-.72,0],()=>{ // east face
    ctx.textAlign='center';ctx.fillStyle='#ffffff';
    fittedText('ホテル入口',.53,.30,.94,.19);
    ctx.fillStyle='#bfe6f7';
    fittedText('ロビー →',.53,.57,.94,.155)});
   planeText3([-12.97,3.14,-5.32],[0,0,-1.06],[0,-.72,0],()=>{ // west face
    ctx.textAlign='center';ctx.fillStyle='#ffffff';
    fittedText('ホテル入口',.53,.30,.94,.19);
    ctx.fillStyle='#bfe6f7';
    fittedText('← ロビー',.53,.57,.94,.155)});
   // tall signpost at the centre of the south deck strip: from the water or the
   // south deck (looking south/east, hotel behind you) this is the cue
   // that turns you back toward the entrance
   line3([-15.2,0,-4.18],[-15.2,2.72,-4.18],'rgba(90,110,120,.95)',3.2);
   poly([[-16.0,2.02,-4.16],[-14.4,2.02,-4.16],[-14.4,2.66,-4.16],[-16.0,2.66,-4.16]],
    mix('#0d4a6e','#07293e'),'rgba(232,207,150,.95)',2);
   planeText3([-14.46,2.62,-4.14],[-1.48,0,0],[0,-.56,0],()=>{ // south face
    ctx.textAlign='center';ctx.fillStyle='#ffffff';
    fittedText('ホテル入口',.74,.26,1.30,.225);
    ctx.fillStyle='#bfe6f7';
    fittedText('北側の扉へ ↑',.74,.50,1.30,.175)});
   planeText3([-15.94,2.62,-4.18],[1.48,0,0],[0,-.56,0],()=>{ // north face
    ctx.textAlign='center';ctx.fillStyle='#ffffff';
    fittedText('ホテル入口',.74,.26,1.30,.225);
    ctx.fillStyle='#bfe6f7';
    fittedText('← 北側の扉',.74,.50,1.30,.175)});
   {const c=proj([-15.2,2.86,-4.18]);
    if(c){drawGlow(c[0],c[1],.55*c[2],.5+.5*nf);
     ctx.fillStyle='#ffe9b8';ctx.beginPath();
     ctx.ellipse(c[0],c[1],.08*c[2],.11*c[2],0,0,7);ctx.fill()}}
   // floor chevrons on the north deck strip, converging on the door
   [[-16.6,1],[-15.7,1],[-14.9,1],[-12.55,-1]].forEach(([cx2,dir])=>{
    poly([[cx2,.05,-6.48],[cx2+dir*.34,.05,-6.32],[cx2,.05,-6.16],
          [cx2+dir*.14,.05,-6.32]],
     'rgba(140,225,250,'+(.55+.35*nf)+')')});
   line3([-17.2,.045,-6.32],[-14.55,.045,-6.32],
    'rgba(201,163,92,'+(.4+.35*nf)+')',2.2);
   line3([-13.05,.045,-6.32],[-12.35,.045,-6.32],
    'rgba(201,163,92,'+(.4+.35*nf)+')',2.2);
   // south deck strip: line + east-pointing chevrons from the signpost
   // to the gate strip, then north to the door
   line3([-15.2,.045,-4.10],[-12.48,.045,-4.10],
    'rgba(201,163,92,'+(.4+.35*nf)+')',2.2);
   [-14.4,-13.6].forEach(cx2=>{
    poly([[cx2,.05,-4.24],[cx2+.34,.05,-4.10],[cx2,.05,-3.96],
          [cx2+.14,.05,-4.10]],
     'rgba(140,225,250,'+(.55+.35*nf)+')')});
   // east deck strip: line + north-pointing chevrons from the signpost
   // corner up to the gate / north strip, joining the door route
   line3([-12.48,.045,-4.18],[-12.48,.045,-6.32],
    'rgba(201,163,92,'+(.4+.35*nf)+')',2.2);
   [-4.55,-5.25,-5.95].forEach(cz2=>{
    poly([[-12.62,.05,cz2],[-12.48,.05,cz2-.34],[-12.34,.05,cz2],
          [-12.48,.05,cz2-.14]],
     'rgba(140,225,250,'+(.55+.35*nf)+')')});
   // chevrons on the pool's north coping, pointing at the door
   [-16.2,-15.2,-12.9].forEach(cx2=>{
    const dir=cx2<-13.8?1:-1;
    poly([[cx2,.16,-6.24],[cx2+dir*.30,.16,-6.13],[cx2,.16,-6.02],
          [cx2+dir*.12,.16,-6.13]],
     'rgba(140,225,250,'+(.5+.35*nf)+')')})}
  {const c=proj([-12.32,.95,-6.25]);if(c){ctx.strokeStyle='#e85a4a';
   ctx.lineWidth=Math.max(2,.09*c[2]);ctx.beginPath();
   ctx.arc(c[0],c[1],.26*c[2],0,7);ctx.stroke();
   ctx.strokeStyle='#ffffff';
   [.6,2.2,3.8,5.4].forEach(a2=>{ctx.beginPath();
    ctx.arc(c[0],c[1],.26*c[2],a2,a2+.55);ctx.stroke()})}}
  // far-deck loungers, umbrella, trainer, shower, towel rack
  [[-16.9],[-15.9]].forEach(([lx])=>{
   poly([[lx-.32,.16,-4.02],[lx+.32,.16,-4.02],[lx+.32,.34,-3.62],[lx-.32,.34,-3.62]],
    mix('#eef1f1','#4a5258'));
   poly([[lx-.32,.34,-4.02],[lx+.32,.34,-4.02],[lx+.32,.78,-4.22],[lx-.32,.78,-4.22]],
    mix('#2e8ab8','#12384c'))});
  line3([-15.1,0,-3.85],[-15.1,2.15,-3.85],'rgba(210,225,232,.9)',2.4);
  {const c=proj([-15.1,2.2,-3.85]);if(c){ctx.fillStyle=mix('#f2ece0','#4a463c');
   ctx.beginPath();ctx.ellipse(c[0],c[1],1.05*c[2],.24*c[2],0,0,7);ctx.fill();
   ctx.fillStyle=mix('#1b7fae','#0d3a5c');ctx.beginPath();
   ctx.ellipse(c[0],c[1]-.03*c[2],.55*c[2],.15*c[2],0,0,7);ctx.fill()}}
  {const tc2=proj([-16.7,0,-3.78]);
   if(tc2&&window.drawPersonSprite)drawPersonSprite('visitor-3',tc2[0],tc2[1],1.68*tc2[2],false,.97)}
  line3([-17.55,0,-4.05],[-17.55,2.05,-4.05],'rgba(210,225,232,.9)',2.4);
  line3([-17.55,2.05,-4.05],[-17.25,2.05,-4.05],'rgba(210,225,232,.9)',2.2);
  for(let i=0;i<6;i++){const c=proj([-17.25+Math.sin(t*9+i)*.03,
    1.95-((t*1.4+i*.17)%1)*1.5,-4.05+Math.cos(i*2.1)*.05]);
   if(c){ctx.fillStyle='rgba(200,240,255,.75)';ctx.beginPath();
    ctx.arc(c[0],c[1],Math.max(1,.02*c[2]),0,7);ctx.fill()}} // deck shower
  poly([[-13.35,.55,-6.38],[-12.75,.55,-6.38],[-12.75,1.25,-6.38],[-13.35,1.25,-6.38]],
   mix('#a9744a','#3a2c1e')); // towel rack by the gate
  [[-13.22],[-13.02],[-12.82]].forEach(([tx],i)=>
   poly([[tx-.08,.62,-6.36],[tx+.08,.62,-6.36],[tx+.08,1.18,-6.36],[tx-.08,1.18,-6.36]],
    ['#ffffff','#bfe6f7','#f2c9dd'][i]));
  // entrance building: white facade, glass curtain, sign band
  poly([[-7.5,0,-3.86],[7.5,0,-3.86],[7.5,8.6,-3.86],[-7.5,8.6,-3.86]],
   mix('#f0f3f3','#30383c'));
  for(let x=-7;x<=7;x+=1.75)line3([x,0,-3.88],[x,8.6,-3.88],'rgba(120,140,150,.35)',1.2);
  poly([[-3.6,.0,-3.90],[3.6,0,-3.90],[3.6,5.4,-3.90],[-3.6,5.4,-3.90]],
   nf>.4?'rgba(255,196,110,'+(.35+.4*nf)+')':mix('#7fb8cf','#1d3d4d'));
  for(let x=-3.6;x<=3.61;x+=.9)line3([x,0,-3.92],[x,5.4,-3.92],
   'rgba(240,248,250,.75)',1.6);
  line3([-3.6,2.7,-3.92],[3.6,2.7,-3.92],'rgba(240,248,250,.6)',1.4);
  poly([[-1.35,0,-3.94],[1.35,0,-3.94],[1.35,3.1,-3.94],[-1.35,3.1,-3.94]],
   nf>.4?'rgba(255,220,160,.85)':'rgba(30,80,105,.88)'); // doors
  line3([0,0,-3.96],[0,3.1,-3.96],'rgba(240,248,250,.8)',2);
  poly([[-5.6,5.9,-3.92],[5.6,5.9,-3.92],[5.6,7.7,-3.92],[-5.6,7.7,-3.92]],
   mix('#0d4a6e','#07293e'));
  planeText3([-5.6,7.7,-3.95],[11.2,0,0],[0,-1.8,0],()=>{
   ctx.textAlign='center';ctx.fillStyle='#ffffff';
   ctx.font='700 .78px "Hiragino Mincho ProN","Yu Mincho",serif';
   ctx.fillText('うみかぜ水族館',5.6,.82);
   ctx.fillStyle='#bfe6f7';ctx.font='600 .30px sans-serif';
   ctx.fillText('UMIKAZE AQUARIUM',5.6,1.42)});
  // ticket gates, info centre, shop booth
  for(let i=-2;i<=2;i++){const gx=i*1.15;
   poly([[gx-.32,0,-5.6],[gx+.32,0,-5.6],[gx+.32,1.02,-5.6],[gx-.32,1.02,-5.6]],
    mix('#9fb4bc','#333e44'));
   poly([[gx-.32,1.02,-5.6],[gx+.32,1.02,-5.6],[gx+.32,1.02,-4.7],[gx-.32,1.02,-4.7]],
    mix('#c7d4da','#414e55'));
   line3([gx,1.02,-5.15],[gx+.62,.78,-5.15],'rgba(220,90,90,.9)',3);
   const c=proj([gx,1.14,-5.15]);if(c){ctx.fillStyle=nf>.3?'#7dff9a':'#2e9e57';
    ctx.beginPath();ctx.arc(c[0],c[1],Math.max(1.6,.05*c[2]),0,7);ctx.fill()}}
  [[-5.6,'チケット・インフォメーション'],[5.6,'ショップ']].forEach(([bx,txt])=>{
   poly([[bx-1.5,0,-4.6],[bx+1.5,0,-4.6],[bx+1.5,2.9,-4.6],[bx-1.5,2.9,-4.6]],
    mix('#e8eeee','#2e363a'));
   poly([[bx-1.7,2.9,-4.6],[bx+1.7,2.9,-4.6],[bx+1.7,2.9,-3.9],[bx-1.7,2.9,-3.9]],
    mix('#0d6e8c','#0a3444'));
   poly([[bx-1.1,.5,-4.62],[bx+1.1,.5,-4.62],[bx+1.1,2.1,-4.62],[bx-1.1,2.1,-4.62]],
    nf>.4?'rgba(255,205,130,.8)':mix('#8fc3d6','#1d3d4d'));
   label(txt,bx,2.55,-4.65,.30,mix('#0d4a6e','#bfe6f7'),2.8)});
  // orca monument + AQUA letters (colourful acrylic blocks, lit at night)
  poly([[-4.5,0,-8.6],[-2.3,0,-8.6],[-2.3,.75,-8.6],[-4.5,.75,-8.6]],
   mix('#b9c4c8','#39434a'));
  const oc=proj([-3.4,.75,-8.6]);
  if(oc&&window.drawPersonSprite)drawPersonSprite('pacific-3',oc[0],oc[1]-1.15*oc[2],
   1.5*oc[2],false,.98);
  label('シャチのモニュメント',-3.4,.42,-8.65,.26,mix('#33505e','#cfe8f2'),2.0);
  const bek=proj([5.6,0,-8.8]);
  if(bek){const u=bek[2],cols=['#e85a6a','#f2b83a','#2e9e57','#1b7fae','#7a4a9e','#e87ab0'];
   ctx.save();ctx.textAlign='center';
   'AQUA'.split('').forEach((ch,i)=>{if(ch===' ')return;
    ctx.fillStyle=cols[i%cols.length];
    ctx.font='900 '+Math.max(9,1.05*u)+'px sans-serif';
    if(nf>.05){ctx.shadowColor=cols[i%cols.length];ctx.shadowBlur=16*nf}
    ctx.fillText(ch,bek[0]+(i-1.5)*.78*u,bek[1]-.15*u)});
   ctx.restore()}
  // ordinary hatchback in its parking bay by the hotel front:
  // ride it to the coast, then take the boat out to see the fish
  {const cx2=CAR.x,cz2=CAR.z;
   const boxP=(x0,x1,y0,y1,z0,z1,top,front,side)=>{
    poly([[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]],top);
    poly([[x1,y0,z0],[x1,y0,z1],[x1,y1,z1],[x1,y1,z0]],front);
    poly([[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0]],side||front);
    poly([[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],side||front);
    poly([[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0]],side||front)};
   poly([[cx2-1.15,.03,cz2-2.45],[cx2+1.15,.03,cz2-2.45],
         [cx2+1.15,.03,cz2+2.45],[cx2-1.15,.03,cz2+2.45]],
    mix('#6a7078','#2c3138')); // asphalt bay
   line3([cx2-1.15,.045,cz2-2.45],[cx2-1.15,.045,cz2+2.45],
    'rgba(255,255,255,.8)',2.2);
   line3([cx2+1.15,.045,cz2-2.45],[cx2+1.15,.045,cz2+2.45],
    'rgba(255,255,255,.8)',2.2);
   line3([cx2-1.15,.045,cz2+2.45],[cx2+1.15,.045,cz2+2.45],
    'rgba(255,255,255,.8)',2.2);
   poly([[cx2-.95,.04,cz2-2.15],[cx2+.95,.04,cz2-2.15],
         [cx2+.95,.04,cz2+2.15],[cx2-.95,.04,cz2+2.15]],
    'rgba(20,16,10,.22)'); // contact shadow under the car
   // generated photorealistic-style hatchback sprite, view chosen by
   // where the camera stands (front / rear / side), never a flat box
   {const gp=proj([cx2,0,cz2]);
    if(gp){const u=gp[2],dx=camX-cx2,dz=camZ-cz2;
     let src='assets/sprites/car-blue-side.webp?v=68',wm=4.35,flip=dx>0;
     if(Math.abs(dz)>Math.abs(dx)){src=dz>0?'assets/sprites/car-blue-front.webp?v=68'
       :'assets/sprites/car-blue-rear.webp?v=68';wm=1.9;flip=false}
     const im=tripImg(src);
     if(im){const ww=wm*u,hh=ww*im.naturalHeight/im.naturalWidth;
      ctx.save();ctx.globalAlpha=.99-nf*.18;
      if(flip){ctx.translate(gp[0],0);ctx.scale(-1,1);
       ctx.drawImage(im,-ww/2,gp[1]-hh,ww,hh)}
      else ctx.drawImage(im,gp[0]-ww/2,gp[1]-hh,ww,hh);
      ctx.restore()}
     if(nf>.3){const hc=proj([cx2,0.62,cz2+2.06]);
      if(hc)drawGlow(hc[0],hc[1],.7*hc[2],.55)}}}
   // small sign so the ride is findable
   line3([cx2+1.45,0,cz2+1.9],[cx2+1.45,1.55,cz2+1.9],'#5a6a72',2.6);
   poly([[cx2+1.47,.95,cz2+1.28],[cx2+1.47,.95,cz2+2.52],
         [cx2+1.47,1.55,cz2+2.52],[cx2+1.47,1.55,cz2+1.28]],
    mix('#0d4a6e','#07293e'),'rgba(232,207,150,.9)',1.6);
   label('海岸へ 車',cx2+1.50,1.36,cz2+1.90,.24,'#ffffff',1.1);
   label('船着き場まで',cx2+1.50,1.10,cz2+1.90,.16,'#bfe6f7',1.1)}
  // trees, lamps, benches with pergola, flags, signpost, kitchen car
  [[-6,-7,5.2],[-9,-10,6],[-6.5,-14,5.6],[-11,-15,6.4],[7,-13,5.8],[10.5,-9,6.2],
   [6,-16.5,5.4],[11.5,-16,6],[-11,-6,5],[12,-13.5,5.6]].forEach(([x,z,h])=>pine(x,z,h));
  [[-4.2,-6],[4.2,-6],[-4.2,-11],[4.2,-11],[-4.2,-16],[4.2,-16]]
   .forEach(([x,z])=>palm(x,z,4.6));
  [-1,1].forEach(sd=>[-7.5,-12.5,-17].forEach(z=>{
   line3([sd*3.7,0,z],[sd*3.7,3.6,z],mix('#5a6a72','#222a2e'),3);
   const c=proj([sd*3.7,3.7,z]);if(c){if(nf>.05)drawGlow(c[0],c[1],.9*c[2],.8*nf);
    ctx.fillStyle=nf>.3?'#ffe9b8':'#dfe9ec';ctx.beginPath();
    ctx.arc(c[0],c[1],Math.max(2,.11*c[2]),0,7);ctx.fill()}}));
  [[-5.8,-15.8],[5.8,-14.5]].forEach(([x,z])=>{
   poly([[x-1.1,.45,z],[x+1.1,.45,z],[x+1.1,.45,z-.55],[x-1.1,.45,z-.55]],
    mix('#a9744a','#3a2c1e'));
   [-1,1].forEach(sd=>line3([x+sd*1.15,0,z-.28],[x+sd*1.15,2.5,z-.28],
    mix('#7a5c3e','#2c2115'),3));
   poly([[x-1.45,2.5,z+.35],[x+1.45,2.5,z+.35],[x+1.45,2.5,z-.9],[x-1.45,2.5,z-.9]],
    nf>.4?'rgba(240,235,220,.35)':'rgba(250,246,235,.92)')});
  [-1,1].forEach(sd=>[-9.5,-14.5].forEach((z,i)=>{
   line3([sd*3.45,0,z],[sd*3.45,4.6,z],'#8a9aa2',2.6);
   const c=proj([sd*3.45,4.55,z]);if(!c)return;const u=c[2];
   ctx.fillStyle=['#1b7fae','#e85a6a','#f2b83a','#2e9e57'][(i+(sd>0?2:0))%4];
   ctx.beginPath();ctx.moveTo(c[0],c[1]);
   ctx.quadraticCurveTo(c[0]+sd*.55*u,c[1]+.12*u+Math.sin(t*3+z)*.05*u,
    c[0]+sd*1.05*u,c[1]+.30*u+Math.sin(t*3.4+z)*.08*u);
   ctx.lineTo(c[0]+sd*1.05*u,c[1]+1.15*u);ctx.lineTo(c[0],c[1]+1.05*u);
   ctx.closePath();ctx.fill()}));
  const sp=proj([-3.9,0,-17.2]);
  if(sp){line3([-3.9,0,-17.2],[-3.9,2.3,-17.2],'#5a6a72',3);
   ctx.save();ctx.textAlign='center';
   [['最寄り駅',2.05],['海岸・ひろば',1.62]].forEach(([txt,hy])=>{
    const bw=1.55*sp[2],bh=.40*sp[2],cy=sp[1]-hy*sp[2];
    ctx.fillStyle=mix('#0d4a6e','#0a2c3e');
    rr(sp[0]-bw/2,cy-bh/2,bw,bh,Math.max(3,.06*sp[2]));ctx.fill();
    ctx.strokeStyle='rgba(232,207,150,.85)';ctx.lineWidth=1.2;ctx.stroke();
    ctx.fillStyle='#fdf6e3';
    fittedText(txt,sp[0],cy+.105*sp[2],bw*.86,Math.max(8,.27*sp[2]))});
   ctx.restore()}
  // wayfinding from the aquarium entrance to the hotel: brass floor
  // ribbon with chevrons, plus signposts, so the route reads at a glance
  {const path=[[0,-6.2],[-2.6,-8.6],[-5.6,-10.6],[-8.6,-11.7],[-11.3,-12]];
   for(let i=0;i<path.length-1;i++){
    const [ax,az]=path[i],[bx,bz]=path[i+1];
    const dx=bx-ax,dz=bz-az,L=Math.hypot(dx,dz),nx=-dz/L*.17,nz=dx/L*.17;
    poly([[ax+nx,.028,az+nz],[bx+nx,.028,bz+nz],[bx-nx,.028,bz-nz],[ax-nx,.028,az-nz]],
     'rgba(201,163,92,'+(.34+.3*nf)+')');
    for(let f=.22;f<1;f+=.34){const cx2=ax+dx*f,cz2=az+dz*f;
     poly([[cx2+nx*1.5,.032,cz2+nz*1.5],[cx2+dx/L*.34,.032,cz2+dz/L*.34],
           [cx2-nx*1.5,.032,cz2-nz*1.5]],
      'rgba(140,225,250,'+(.5+.35*nf)+')')}}}
  [[-2.9,-8.2],[-7.6,-10.9]].forEach(([px,pz])=>{
   line3([px,0,pz],[px,2.35,pz],mix('#5a6a72','#222a2e'),3);
   const c=proj([px,2.02,pz]);if(!c)return;const u=c[2];
   ctx.save();ctx.textAlign='center';
   ctx.fillStyle=mix('#0d4a6e','#0a2c3e');
   rr(c[0]-1.05*u,c[1]-.34*u,2.1*u,.68*u,Math.max(4,.09*u));ctx.fill();
   ctx.strokeStyle='rgba(232,207,150,.85)';ctx.lineWidth=Math.max(1,.02*u);ctx.stroke();
   ctx.fillStyle='#fdf6e3';ctx.font='700 '+Math.max(9,.34*u)+'px sans-serif';
   ctx.fillText('ホテル',c[0],c[1]+.12*u);ctx.restore()});
  // people: queue at the gates, families on the plaza (backs to camera)
  const dense=crowdLevel(),spots=[];
  for(let i=0;i<Math.round(2+dense*3);i++)
   spots.push([-.6+(i%2)*1.15,-6.6-Math.floor(i/2)*1.15,166-i*4,
    [3,4,5,6,7][i%5],i%2===0]);
  spots.push([1.9,-9.5,170,3,false],[2.45,-9.4,118,2,false], // child -> AQUA letters
   [-2.1,-12.5,162,1,true],[-1.55,-12.4,112,6,true], // photo of the entrance
   [3.1,-15,168,5,false],[-3.3,-15.5,158,7,true]);
  if(dense>.75)spots.push([.4,-13.8,172,4,false],[.95,-13.7,120,6,false],
   [-.9,-10.8,160,3,true]);
  spots.sort((a,b)=>a[1]-b[1]).forEach(([x,z,cm,spr,flipO],k)=>{
   const c=proj([x,0,z]);if(!c)return;
   const hop=cm<140?Math.pow(Math.max(0,Math.sin(t*2.6+k*2.1)),3)*.09*c[2]:0;
   if(window.drawPersonSprite)drawPersonSprite('visitor-back-'+spr,
    c[0]+Math.sin(t*.4+k)*.03*c[2],c[1]-hop,cm/100*c[2],flipO,.97)});
  if(immersion>.03){const wg=ctx.createLinearGradient(0,H*.78,0,H);
   wg.addColorStop(0,'rgba(27,158,196,0)');
   wg.addColorStop(1,'rgba(13,110,158,'+(.42*immersion)+')');
   ctx.fillStyle=wg;ctx.fillRect(0,H*.78,W,H*.22);
   ctx.strokeStyle='rgba(235,250,255,'+(.5*immersion)+')';ctx.lineWidth=2;
   ctx.beginPath();
   for(let x=0;x<=W;x+=18){const y=H*.845+Math.sin(x*.045+t*3.2)*3.2*immersion;
    x?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.stroke();
   for(let i=0;i<10;i++){const dx2=((i*173+t*36*(1+i%3))%(W+40))-20,
     dy2=H*.80+((i*67)%Math.max(20,H*.16));
    ctx.fillStyle='rgba(220,245,255,'+(.35*immersion)+')';ctx.beginPath();
    ctx.arc(dx2,dy2,1.6+(i%3),0,7);ctx.fill()}}
  if(nf>.01){ctx.fillStyle='rgba(3,10,26,'+(.16*nf)+')';ctx.fillRect(0,0,W,H)}
  drawRouteMap();return}
 // ===== hall shell: real planes/materials, both directions (360 view) =====
 let g=ctx.createLinearGradient(0,0,0,H);
 g.addColorStop(0,S.night?'#040c16':'#0a2236');g.addColorStop(.55,S.night?'#071627':'#10334e');g.addColorStop(1,'#050f1a');
 ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 const z0=routeZ(zone.from)-.6, z1=routeZ(zone.to)+.35, fy=zone.floorY, ceilY=fy+4.7;
 const wallX=zone.id==='A'?3.05:2.65;
 const sz0=routeZ(3.82), sz1=routeZ(4.48);
 // stair tread layout shared by geometry below
 const stairSegs=drawCorridor._segs||(drawCorridor._segs=(()=>{const a=[];
  for(let i=0;i<9;i++)a.push({z:sz0+i*.26,d:.26,h:(i+1)*.16,flight:1});
  a.push({z:sz0+2.34,d:.99,h:1.6,landing:true});
  for(let i=0;i<9;i++)a.push({z:sz0+3.33+i*.26,d:.26,h:(11+i)*.16,flight:2});
  return a})());
 const stairProfileY=z=>{ // foot height of the stair surface at world z
  if(z<=sz0)return 0;if(z>=sz1)return 3.2;
  const seg=stairSegs.find(q=>z>=q.z&&z<q.z+q.d);return seg?seg.h:3.2};
 function wallPanel(side,za,zb,ya,yb,fill){
  poly([[side*wallX,ya,za],[side*wallX,yb,za],[side*wallX,yb,zb],[side*wallX,ya,zb]],fill)}
 function floorSlab(za,zb,y,fill){
  poly([[-wallX,y,za],[wallX,y,za],[wallX,y,zb],[-wallX,y,zb]],fill)}
 function routeGuide(za,zb,y){ // brass route line + chevrons on the floor
  // A quiet wayfinding ribbon down the middle of the hall: follow the
  // chevrons and you pass every tank, climb to 2F, and end at the shop.
  const gz0=Math.max(za,camZ-11),gz1=Math.min(zb,camZ+11);
  if(gz1<=gz0)return;
  poly([[-.055,y+.017,gz0],[.055,y+.017,gz0],[.055,y+.017,gz1],[-.055,y+.017,gz1]],
   'rgba(201,163,92,.30)');
  line3([-.075,y+.018,gz0],[-.075,y+.018,gz1],'rgba(232,207,150,.45)',1.2);
  line3([.075,y+.018,gz0],[.075,y+.018,gz1],'rgba(232,207,150,.45)',1.2);
  for(let z=Math.ceil(gz0/1.4)*1.4;z<gz1;z+=1.4){
   // chevron arrowhead lying in the floor plane, pointing forward (+z)
   poly([[-.20,y+.019,z-.16],[0,y+.019,z+.14],[.20,y+.019,z-.16],
         [.20,y+.019,z-.30],[0,y+.019,z-.02],[-.20,y+.019,z-.30]],
    'rgba(140,225,250,'+(.45+.38*nightF)+')','rgba(220,248,255,.35)',1)}}
 function tactile(za,zb,y){ // yellow tactile paving dots before/after stairs
  for(let z=za;z<zb;z+=.16)for(let x=-1.2;x<=1.21;x+=.24){
   const c=proj([x,y+.012,z]);if(!c||c[2]<20)continue;
   ctx.fillStyle='rgba(242,197,66,.92)';ctx.beginPath();
   ctx.ellipse(c[0],c[1],Math.max(1,.035*c[2]),Math.max(.7,.016*c[2]),0,0,7);ctx.fill()}}
 // Material detail shared by flat halls and stair landings. Everything is
 // projected in hall metres, so grout, stone grain and reflections stay
 // glued to the floor while walking and looking back.
 const hallDetail=(window.__perfLevel||0)<2;
 function floorTexture(za,zb,y){
  [-1,1].forEach(side=>{
   poly([[side*(wallX-.30),y+.008,za],[side*wallX,y+.008,za],
         [side*wallX,y+.008,zb],[side*(wallX-.30),y+.008,zb]],
    'rgba(3,16,28,.34)');
   line3([side*(wallX-.32),y+.014,za],[side*(wallX-.32),y+.014,zb],
    'rgba(201,163,92,.42)',1.5);
   // long polished reflections under the ceiling-light rows
   for(let z=Math.floor(Math.max(za,camZ-10)/2.1)*2.1;z<Math.min(zb,camZ+10);z+=2.1)
    poly([[side*1.17,y+.011,Math.max(za,z+.18)],[side*1.33,y+.011,Math.max(za,z+.18)],
          [side*1.33,y+.011,Math.min(zb,z+1.92)],[side*1.17,y+.011,Math.min(zb,z+1.92)]],
     'rgba(255,232,190,.055)')});
  [-.66,-.33,0,.33,.66].forEach(f=>{
   line3([f*wallX,y+.013,za],[f*wallX,y+.013,zb],'rgba(205,235,252,.13)',1.1);
   line3([f*wallX+.014,y+.014,za],[f*wallX+.014,y+.014,zb],'rgba(255,255,255,.045)',.8)});
  const vz0=Math.max(za,camZ-11),vz1=Math.min(zb,camZ+11);
  for(let z=Math.ceil(vz0/1.05)*1.05;z<vz1;z+=1.05){
   line3([-wallX,y+.015,z],[wallX,y+.015,z],'rgba(2,12,22,.42)',1.5);
   line3([-wallX,y+.016,z+.02],[wallX,y+.016,z+.02],'rgba(230,248,255,.16)',1)}
  if(!hallDetail)return;
  // stone aggregate + short mineral veins, deterministic per tile
  for(let z=Math.floor(vz0/.52)*.52;z<vz1;z+=.52){
   for(let k=0;k<4;k++){const h=hash01('floor'+z.toFixed(2)+':'+k);
    const x=(h*2-1)*(wallX-.38),zz=z+.08+hash01('floorz'+z+':'+k)*.36;
    const c=proj([x,y+.017,zz]);if(!c||c[2]<18)continue;
    ctx.fillStyle=k%2?'rgba(225,244,255,.13)':'rgba(0,10,20,.20)';
    ctx.beginPath();ctx.ellipse(c[0],c[1],Math.max(.7,.018*c[2]),
     Math.max(.45,.008*c[2]),h*3,0,7);ctx.fill()}
   const vx=(hash01('vein'+z.toFixed(2))*2-1)*(wallX-.55);
   line3([vx,y+.018,z+.08],[vx+.34,y+.018,z+.34],'rgba(215,238,250,.10)',1);
   line3([vx+.34,y+.018,z+.34],[vx+.52,y+.018,z+.42],'rgba(215,238,250,.07)',.8)}}
 function wallGrain(side,za,zb,ya,yb){
  if(!hallDetail)return;
  const vz0=Math.max(za,camZ-10),vz1=Math.min(zb,camZ+10);
  for(let z=Math.floor(vz0/.46)*.46;z<vz1;z+=.46){
   for(let k=0;k<3;k++){const h=hash01('wall'+side+':'+z.toFixed(2)+':'+k);
    const c=proj([side*(wallX-.035),ya+.18+h*Math.max(.2,yb-ya-.36),
     z+.06+hash01('wallz'+side+z+':'+k)*.34]);
    if(!c||c[2]<18)continue;
    ctx.fillStyle=k%2?'rgba(220,242,255,.075)':'rgba(0,10,20,.13)';
    ctx.beginPath();ctx.ellipse(c[0],c[1],Math.max(.6,.014*c[2]),
     Math.max(.8,.022*c[2]),0,0,7);ctx.fill()}}}
 if(zone.stairs){
  // sloped stair hall: walls/ceiling follow the flight, not a flat box
  const prof=[[z0,0],[sz0,0],[sz0+2.34,1.6],[sz0+3.33,1.6],[sz1,3.2],[z1,3.2]];
  [-1,1].forEach(side=>{
   for(let i=0;i<prof.length-1;i++){
    const [za,ya]=prof[i],[zb,yb]=prof[i+1];
    const wg=ctx.createLinearGradient(side<0?0:W,0,vx,0);
    wg.addColorStop(0,'#071a2c');wg.addColorStop(1,'#1a4668');
    poly([[side*wallX,ya,za],[side*wallX,ya+3.15,za],
          [side*wallX,yb+3.15,zb],[side*wallX,yb,zb]],wg);
    // inset upper panel following the slope, with bevel edges
    poly([[side*(wallX-.025),ya+1.10,za+.08],[side*(wallX-.025),ya+2.92,za+.08],
          [side*(wallX-.025),yb+2.92,zb-.08],[side*(wallX-.025),yb+1.10,zb-.08]],
     i%2?'rgba(210,238,255,.026)':'rgba(0,10,22,.10)','rgba(170,215,245,.15)',1.1);
    // wainscot + skirting following the slope
    poly([[side*(wallX-.02),ya,za],[side*(wallX-.02),ya+.92,za],
          [side*(wallX-.02),yb+.92,zb],[side*(wallX-.02),yb,zb]],'rgba(8,34,54,.92)');
    poly([[side*(wallX-.03),ya,za],[side*(wallX-.03),ya+.16,za],
          [side*(wallX-.03),yb+.16,zb],[side*(wallX-.03),yb,zb]],'rgba(4,18,30,.96)');
    line3([side*(wallX-.04),ya+.94,za],[side*(wallX-.04),yb+.94,zb],'rgba(201,163,92,.72)',2.4);
    line3([side*(wallX-.045),ya+.975,za],[side*(wallX-.045),yb+.975,zb],'rgba(255,240,205,.32)',1);
    line3([side*(wallX-.04),ya+.16,za],[side*(wallX-.04),yb+.16,zb],'rgba(215,240,255,.22)',1.3);
    // sloped ceiling soffit segment + panel seams and cove shadow
    poly([[-wallX,ya+3.15,za],[wallX,ya+3.15,za],[wallX,yb+3.15,zb],[-wallX,yb+3.15,zb]],
     'rgba(5,20,34,.97)');
    [-.66,-.33,0,.33,.66].forEach(f=>
     line3([f*wallX,ya+3.135,za],[f*wallX,yb+3.135,zb],'rgba(170,215,245,.10)',1));
    line3([side*(wallX-.46),ya+3.02,za],[side*(wallX-.46),yb+3.02,zb],
     'rgba(255,232,180,.50)',2);
   }
   // vertical panel joints measured from the tread profile
   for(let z=sz0+.52;z<sz1;z+=1.04){const y=stairProfileY(z);
    line3([side*(wallX-.035),y+.98,z],[side*(wallX-.035),y+2.92,z],
     'rgba(160,205,235,.15)',1.2)}
   // wall handrail: shadow, timber/brass body, top highlight, brackets
   const railPts=prof.map(([z,y])=>[side*(wallX-.34),y+.92,z]);
   for(let i=0;i<railPts.length-1;i++){
    const A=railPts[i],B=railPts[i+1];
    line3([A[0],A[1]-.035,A[2]],[B[0],B[1]-.035,B[2]],'rgba(0,8,18,.62)',4.6);
    line3(A,B,'rgba(154,104,58,.98)',4.4);
    line3([A[0],A[1]+.028,A[2]],[B[0],B[1]+.028,B[2]],'rgba(255,240,205,.88)',1.5)}
   for(let z=sz0+.3;z<sz1;z+=.78){
    const y=stairProfileY(z);
    line3([side*wallX,y+1.02,z],[side*(wallX-.34),y+.92,z],'rgba(170,200,220,.85)',2.2);
    const bp=proj([side*(wallX-.05),y+1.02,z]);
    if(bp){ctx.fillStyle='rgba(190,215,232,.9)';ctx.beginPath();
     ctx.ellipse(bp[0],bp[1],Math.max(1.2,.026*bp[2]),Math.max(1.8,.052*bp[2]),0,0,7);ctx.fill()}}
   // wall lights: backplate, shade, bulb and a wash down the wall
   for(let z=sz0+.65;z<sz1;z+=1.3){
    const y=stairProfileY(z),c=proj([side*(wallX-.10),y+2.05,z]);
    poly([[side*(wallX-.045),y+2.02,z-.34],[side*(wallX-.045),y+2.02,z+.34],
          [side*(wallX-.045),y+1.18,z+.58],[side*(wallX-.045),y+1.18,z-.58]],
     'rgba(255,226,170,.055)');
    if(c){drawGlow(c[0],c[1],.62*c[2],.8+.2*nightF);
     ctx.fillStyle='rgba(10,28,42,.96)';
     rr(c[0]-.055*c[2],c[1]-.11*c[2],.11*c[2],.22*c[2],3);ctx.fill();
     ctx.strokeStyle='rgba(201,163,92,.75)';ctx.lineWidth=1.2;ctx.stroke();
     ctx.fillStyle='rgba(255,232,180,.98)';ctx.beginPath();
     ctx.ellipse(c[0],c[1],Math.max(1.4,.038*c[2]),Math.max(2,.065*c[2]),0,0,7);ctx.fill()}}
  });
  floorSlab(z0,sz0,0,'#173d5c');           // approach floor (1F)
  floorTexture(z0,sz0,0);routeGuide(z0,sz0-.55,0);
  floorSlab(sz1,z1,3.2,'#173d5c');         // top landing floor (2F)
  floorTexture(sz1,z1,3.2);routeGuide(sz1+.55,z1,3.2);
  tactile(sz0-.52,sz0-.08,.0);tactile(sz1+.06,sz1+.5,3.2);
  // recessed downlights in the sloped soffit + pools on the treads
  for(let z=sz0+.4;z<sz1;z+=1.05){const y=stairProfileY(z);
   [-1.05,1.05].forEach(x=>{const c=proj([x,y+3.08,z]);
    if(c){ctx.fillStyle='rgba(8,22,34,.96)';ctx.beginPath();
     ctx.ellipse(c[0],c[1],Math.max(2.4,.14*c[2]),Math.max(1.2,.048*c[2]),0,0,7);ctx.fill();
     ctx.strokeStyle='rgba(205,228,242,.5)';ctx.lineWidth=1;ctx.stroke();
     ctx.fillStyle='rgba(255,236,195,.96)';ctx.beginPath();
     ctx.ellipse(c[0],c[1],Math.max(1.8,.105*c[2]),Math.max(1,.034*c[2]),0,0,7);ctx.fill();
     drawGlow(c[0],c[1],.38*c[2],.45)}});
   const pool=proj([0,y+.015,z]);
   if(pool){const pg=ctx.createRadialGradient(pool[0],pool[1],2,pool[0],pool[1],1.15*pool[2]);
    pg.addColorStop(0,'rgba(255,226,170,.17)');pg.addColorStop(1,'rgba(255,226,170,0)');
    ctx.fillStyle=pg;ctx.beginPath();
    ctx.ellipse(pool[0],pool[1],1.15*pool[2],.30*pool[2],0,0,7);ctx.fill()}}
 }else{
  // ceiling coffers, polished stone floor, panelled walls
  poly([[-wallX,ceilY,z0],[wallX,ceilY,z0],[wallX,ceilY,z1],[-wallX,ceilY,z1]],'rgba(4,16,28,.96)');
  const fg=ctx.createLinearGradient(0,vy,0,H);fg.addColorStop(0,'#1d4a6a');fg.addColorStop(1,'#040d18');
  floorSlab(z0,z1,fy,fg);
  // checker stone tiles (subtle) + grout, scrolling under your feet
  const tileZ0=Math.max(z0,camZ-13),tileZ1=Math.min(z1,camZ+13);
  for(let z=Math.floor(tileZ0/1.05)*1.05,row=Math.floor(tileZ0/1.05);z<tileZ1;z+=1.05,row++){
   for(let col=0;col<6;col++){if((row+col)%2)continue;
    const x0=-wallX+col*(wallX*2/6),x1=x0+wallX*2/6;
    poly([[x0,fy+.006,Math.max(z,tileZ0)],[x1,fy+.006,Math.max(z,tileZ0)],
          [x1,fy+.006,Math.min(z+1.05,tileZ1)],[x0,fy+.006,Math.min(z+1.05,tileZ1)]],
     'rgba(190,225,250,.055)')}}
  for(let z=Math.ceil(z0/1.05)*1.05;z<z1;z+=1.05)
   line3([-wallX,fy+.012,z],[wallX,fy+.012,z],'rgba(205,235,252,.20)',1.3);
  [-1.8,-.9,0,.9,1.8].forEach(x=>line3([x,fy+.012,z0],[x,fy+.012,z1],'rgba(205,235,252,.13)',1.1));
  // tank-light reflections streaking across the polished floor
  zone.areas.forEach(i=>{const side=slotSide(i),zc=routeZ(AREA_POS[i]);
   poly([[side*2.45,fy+.014,zc-1.7],[side*.35,fy+.014,zc-1.15],
         [side*.35,fy+.014,zc+1.15],[side*2.45,fy+.014,zc+1.7]],
    'rgba(110,205,250,.13)')});
  floorTexture(z0,z1,fy);
  // route ribbon stops at the shop threshold; inside, wood floor takes over
  routeGuide(z0,zone.id==='D'?SHOP_ARCH_Z-.15:z1,fy);
  const wallSegs=side=>(zone.id==='D'&&side>0)
   ?[[z0,REST.open0],[REST.open1,z1]]:[[z0,z1]]; // restaurant opening, right wall
  const inRestOpen=(side,za,zb)=>zone.id==='D'&&side>0&&za<REST.open1&&zb>REST.open0;
  [-1,1].forEach(side=>{
   const wg=ctx.createLinearGradient(side<0?0:W,0,vx,0);
   wg.addColorStop(0,'#071a2c');wg.addColorStop(1,'#184263');
   wallSegs(side).forEach(([za,zb])=>wallPanel(side,za,zb,fy,ceilY,wg));
   if(zone.id==='D'&&side>0)wallPanel(side,REST.open0,REST.open1,fy+3.05,ceilY,wg);
   // recessed upper panels with bevel light/shadow, alternating very
   // slightly so the wall reads as fitted stone/metal panels, not paint
   for(let z=Math.floor(z0/2.1)*2.1,bay=0;z<z1;z+=2.1,bay++){
    const za=Math.max(z0,z+.10),zb=Math.min(z1,z+2.0);
    if(zb<=za||inRestOpen(side,za,zb))continue;
    poly([[side*(wallX-.025),fy+1.08,za],[side*(wallX-.025),fy+3.38,za],
          [side*(wallX-.025),fy+3.38,zb],[side*(wallX-.025),fy+1.08,zb]],
     bay%2?'rgba(210,238,255,.028)':'rgba(0,10,22,.10)',
     'rgba(170,215,245,.16)',1.1);
    line3([side*(wallX-.035),fy+3.38,za],[side*(wallX-.035),fy+3.38,zb],
     'rgba(235,250,255,.20)',1.2);
    line3([side*(wallX-.035),fy+1.08,za],[side*(wallX-.035),fy+1.08,zb],
     'rgba(0,8,18,.48)',1.5);
    // warm wash spilling down from the ceiling cove at each bay
    poly([[side*(wallX-.04),fy+3.52,z+.35],[side*(wallX-.04),fy+3.52,z+1.75],
          [side*(wallX-.04),fy+2.55,z+1.45],[side*(wallX-.04),fy+2.55,z+.65]],
     'rgba(255,226,170,.045)')}
   wallSegs(side).forEach(([za,zb])=>wallGrain(side,za,zb,fy+.98,fy+3.5));
   // wainscot: darker lower panels, chair rail, stone skirting
   wallSegs(side).forEach(([za,zb])=>wallPanel(side,za,zb,fy,fy+.92,'rgba(8,34,54,.92)'));
   for(let z=Math.floor(z0/1.05)*1.05;z<z1;z+=1.05){
    const za=Math.max(z0,z+.07),zb=Math.min(z1,z+.98);
    if(zb<=za||inRestOpen(side,za,zb))continue;
    poly([[side*(wallX-.03),fy+.20,za],[side*(wallX-.03),fy+.80,za],
          [side*(wallX-.03),fy+.80,zb],[side*(wallX-.03),fy+.20,zb]],
     'rgba(190,230,255,.035)','rgba(150,205,240,.14)',1)}
   wallSegs(side).forEach(([za,zb])=>{
    wallPanel(side,za,zb,fy,fy+.16,'rgba(4,18,30,.96)');
    line3([side*(wallX-.04),fy+.94,za],[side*(wallX-.04),fy+.94,zb],'rgba(201,163,92,.72)',2.4);
    line3([side*(wallX-.045),fy+.975,za],[side*(wallX-.045),fy+.975,zb],'rgba(255,240,205,.34)',1);
    line3([side*(wallX-.04),fy+.16,za],[side*(wallX-.04),fy+.16,zb],'rgba(215,240,255,.24)',1.4);
    line3([side*(wallX-.04),fy+.035,za],[side*(wallX-.04),fy+.035,zb],'rgba(0,6,14,.92)',2.6);
    // shadow gap under the ceiling + picture rail
    wallPanel(side,za,zb,fy+3.55,ceilY,'rgba(2,12,22,.34)');
    line3([side*(wallX-.035),fy+3.55,za],[side*(wallX-.035),fy+3.55,zb],'rgba(170,215,245,.22)',1.6);
    line3([side*(wallX-.035),fy+3.48,za],[side*(wallX-.035),fy+3.48,zb],'rgba(0,8,18,.42)',1.2)})});
  // ceiling panel seams + concealed cove channels along both walls
  [-.66,-.33,0,.33,.66].forEach(f=>
   line3([f*wallX,ceilY-.018,z0],[f*wallX,ceilY-.018,z1],'rgba(170,215,245,.10)',1));
  [-1,1].forEach(side=>{
   poly([[side*(wallX-.42),ceilY-.10,z0],[side*wallX,ceilY-.10,z0],
         [side*wallX,ceilY-.10,z1],[side*(wallX-.42),ceilY-.10,z1]],
    'rgba(2,12,22,.72)');
   line3([side*(wallX-.46),ceilY-.13,z0],[side*(wallX-.46),ceilY-.13,z1],
    'rgba(255,232,180,.58)',2.2);
   line3([side*(wallX-.50),ceilY-.15,z0],[side*(wallX-.50),ceilY-.15,z1],
    'rgba(255,248,225,.28)',1)});
  // ceiling beams, coffers, warm light strips with floor pools
  for(let z=Math.ceil(z0/2.1)*2.1;z<z1;z+=2.1){
   // beam underside + both vertical faces, so it has thickness overhead
   poly([[-wallX,ceilY-.16,z-.14],[wallX,ceilY-.16,z-.14],[wallX,ceilY-.16,z+.14],[-wallX,ceilY-.16,z+.14]],'rgba(3,13,24,.94)');
   poly([[-wallX,ceilY-.16,z-.14],[wallX,ceilY-.16,z-.14],[wallX,ceilY,z-.14],[-wallX,ceilY,z-.14]],'rgba(14,44,68,.92)');
   poly([[-wallX,ceilY-.16,z+.14],[wallX,ceilY-.16,z+.14],[wallX,ceilY,z+.14],[-wallX,ceilY,z+.14]],'rgba(5,20,34,.94)');
   line3([-wallX,ceilY-.17,z-.14],[wallX,ceilY-.17,z-.14],'rgba(220,242,255,.20)',1.2);
   line3([-wallX,ceilY-.17,z+.14],[wallX,ceilY-.17,z+.14],'rgba(201,163,92,.30)',1.2);
   [-1.25,1.25].forEach(x=>{
    // coffer tray, inner step, then a housed linear diffuser
    poly([[x-.55,ceilY-.05,z-.85],[x+.55,ceilY-.05,z-.85],[x+.55,ceilY-.05,z+.85],[x-.55,ceilY-.05,z+.85]],
     'rgba(10,36,56,.92)','rgba(201,163,92,.30)',1.1);
    poly([[x-.43,ceilY-.075,z-.72],[x+.43,ceilY-.075,z-.72],[x+.43,ceilY-.075,z+.72],[x-.43,ceilY-.075,z+.72]],
     'rgba(4,20,36,.88)','rgba(190,228,250,.16)',1);
    poly([[x-.09,ceilY-.19,z-.78],[x+.09,ceilY-.19,z-.78],[x+.09,ceilY-.19,z+.78],[x-.09,ceilY-.19,z+.78]],
     'rgba(28,42,52,.96)');
    line3([x,ceilY-.21,z-.75],[x,ceilY-.21,z+.75],'rgba(255,232,180,.94)',3.6);
    line3([x,ceilY-.225,z-.75],[x,ceilY-.225,z+.75],'rgba(255,252,238,.82)',1.3);
    const c=proj([x,ceilY-.25,z]);
    if(c){drawGlow(c[0],c[1],W*.30*c[2]/220,.32+.38*nightF)}
    const pool=proj([x,fy+.015,z]);
    if(pool){const pg=ctx.createRadialGradient(pool[0],pool[1],2,pool[0],pool[1],1.05*pool[2]);
     pg.addColorStop(0,'rgba(255,226,170,'+(.13+.11*nightF)+')');pg.addColorStop(1,'rgba(255,226,170,0)');
     ctx.fillStyle=pg;ctx.beginPath();
     ctx.ellipse(pool[0],pool[1],1.05*pool[2],.28*pool[2],0,0,7);ctx.fill()}});
   // recessed downlights + a slatted air vent between beam bays
   [-.62,.62].forEach(x=>{const c=proj([x,ceilY-.06,z+1.05]);if(!c)return;
    ctx.fillStyle='rgba(8,22,34,.96)';ctx.beginPath();
    ctx.ellipse(c[0],c[1],Math.max(2,.105*c[2]),Math.max(1,.038*c[2]),0,0,7);ctx.fill();
    ctx.strokeStyle='rgba(205,228,242,.55)';ctx.lineWidth=1;ctx.stroke();
    ctx.fillStyle='rgba(255,238,200,.96)';ctx.beginPath();
    ctx.ellipse(c[0],c[1],Math.max(1.4,.072*c[2]),Math.max(.8,.025*c[2]),0,0,7);ctx.fill();
    drawGlow(c[0],c[1],.34*c[2],.42+.40*nightF)});
   poly([[-.42,ceilY-.035,z+.62],[.42,ceilY-.035,z+.62],
         [.42,ceilY-.035,z+1.48],[-.42,ceilY-.035,z+1.48]],
    'rgba(5,20,34,.90)','rgba(170,215,245,.22)',1);
   for(let k=0;k<6;k++){const zz=z+.72+k*.13;
    line3([-.36,ceilY-.045,zz],[.36,ceilY-.045,zz],'rgba(190,228,250,.24)',1)}}
 }
 // end walls BOTH ways (looking back shows the doorway you came through)
 function endWall(zz,baseY,openC,openW,openH){
  const topY2=baseY+4.7;
  poly([[-wallX,baseY,zz],[openC-openW,baseY,zz],[openC-openW,topY2,zz],[-wallX,topY2,zz]],'#0d2f4b');
  poly([[openC+openW,baseY,zz],[wallX,baseY,zz],[wallX,topY2,zz],[openC+openW,topY2,zz]],'#0d2f4b');
  poly([[openC-openW,baseY+openH,zz],[openC+openW,baseY+openH,zz],[openC+openW,topY2,zz],[openC-openW,topY2,zz]],'#0d2f4b');
  // end-wall panelling, chair rail and skirting continue around the corner
  const faceZ=zz-(zz>camZ?.025:-.025);
  [[-wallX,openC-openW],[openC+openW,wallX]].forEach(([x0,x1])=>{
   if(x1-x0<.25)return;
   poly([[x0+.08,baseY+1.08,faceZ],[x1-.08,baseY+1.08,faceZ],
         [x1-.08,baseY+3.38,faceZ],[x0+.08,baseY+3.38,faceZ]],
    'rgba(210,238,255,.026)','rgba(170,215,245,.15)',1.1);
   poly([[x0,baseY,faceZ],[x1,baseY,faceZ],[x1,baseY+.92,faceZ],[x0,baseY+.92,faceZ]],
    'rgba(8,34,54,.88)');
   poly([[x0,baseY,faceZ],[x1,baseY,faceZ],[x1,baseY+.16,faceZ],[x0,baseY+.16,faceZ]],
    'rgba(4,18,30,.30)'); // kick plate, kept light
   line3([x0,baseY+.94,faceZ],[x1,baseY+.94,faceZ],'rgba(201,163,92,.66)',2.2);
   line3([x0,baseY+.16,faceZ],[x1,baseY+.16,faceZ],'rgba(215,240,255,.20)',1.2)});
  // lit space beyond the opening (not a flat glow screen: floor + far wall)
  const dir=zz>camZ?1:-1, bz=zz+dir*3.4;
  poly([[openC-openW,baseY,zz],[openC+openW,baseY,zz],[openC+openW,baseY,bz],[openC-openW,baseY,bz]],'#1a4a6e');
  // threshold strip + floor joints continuing through the doorway
  poly([[openC-openW,baseY+.012,zz],[openC+openW,baseY+.012,zz],
        [openC+openW,baseY+.012,zz+dir*.22],[openC-openW,baseY+.012,zz+dir*.22]],
   'rgba(201,163,92,.38)');
  [-.66,-.33,0,.33,.66].forEach(f=>
   line3([openC+f*openW,baseY+.014,zz],[openC+f*openW,baseY+.014,bz],
    'rgba(205,235,252,.14)',1));
  for(let k=1;k<4;k++){const z2=zz+dir*k*.85;
   line3([openC-openW,baseY+.014,z2],[openC+openW,baseY+.014,z2],
    'rgba(205,235,252,.16)',1)}
  if(zone.id==='A'&&zz<camZ){ // through the entrance: plaza, pines, sky
   const nf2=nightF,sky2=ctx.createLinearGradient(0,0,0,H);
   sky2.addColorStop(0,nf2>.5?'#0a2438':'#9fd2ee');
   sky2.addColorStop(1,nf2>.5?'#12344a':'#e8f4f8');
   const far=poly([[openC-openW*3.2,baseY,bz-3],[openC+openW*3.2,baseY,bz-3],
    [openC+openW*3.2,baseY+openH*2.2,bz-3],[openC-openW*3.2,baseY+openH*2.2,bz-3]],null);
   if(far){ctx.save();ctx.beginPath();
    far.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));
    ctx.closePath();ctx.clip();ctx.fillStyle=sky2;ctx.fillRect(0,0,W,H);
    ctx.fillStyle=nf2>.5?'#0e2a1a':'#2e5d3a';
    [-2.2,-1.2,1.4,2.3].forEach(ox=>{const c=proj([openC+ox,0,bz-2.6]);if(!c)return;
     ctx.beginPath();ctx.ellipse(c[0],c[1]-3.4*c[2],1.3*c[2],.42*c[2],0,0,7);ctx.fill();
     ctx.fillRect(c[0]-.06*c[2],c[1]-3.3*c[2],.12*c[2],3.3*c[2])});
    ctx.restore()}
   poly([[openC-openW,baseY,zz],[openC+openW,baseY,zz],[openC+openW*2.4,baseY,bz-2.8],
    [openC-openW*2.4,baseY,bz-2.8]],nf2>.5?'#3a3f42':'#c9c2b2');
  }else
  poly([[openC-openW,baseY,bz],[openC+openW,baseY,bz],[openC+openW,baseY+openH,bz],[openC-openW,baseY+openH,bz]],'#123c5e');
  // doorway jambs have real wall thickness on both sides
  [-1,1].forEach(s=>poly([[openC+s*openW,baseY,zz],[openC+s*openW,baseY+openH,zz],
   [openC+s*openW,baseY+openH,bz],[openC+s*openW,baseY,bz]],
   s<0?'rgba(10,42,66,.96)':'rgba(6,28,46,.96)'));
  poly([[openC-openW,baseY+openH,zz],[openC+openW,baseY+openH,zz],[openC+openW,baseY+openH,bz],[openC-openW,baseY+openH,bz]],'rgba(6,26,44,.95)');
  // a warm light strip and panel seam in the space beyond
  line3([openC-openW*.72,baseY+openH-.22,bz-dir*.04],
        [openC+openW*.72,baseY+openH-.22,bz-dir*.04],'rgba(255,232,180,.72)',2.6);
  line3([openC,baseY+.94,bz-dir*.04],[openC,baseY+openH-.42,bz-dir*.04],
   'rgba(170,215,245,.16)',1.2);
  line3([openC-openW,baseY+openH,zz],[openC+openW,baseY+openH,zz],'rgba(232,207,150,.92)',3);
  line3([openC-openW,baseY+openH-.07,faceZ],[openC+openW,baseY+openH-.07,faceZ],'rgba(0,8,18,.55)',1.6);
  line3([openC-openW,baseY,zz],[openC-openW,baseY+openH,zz],'rgba(201,163,92,.88)',2.7);
  line3([openC+openW,baseY,zz],[openC+openW,baseY+openH,zz],'rgba(201,163,92,.88)',2.7);
  // green exit sign over the opening
  const ec=proj([openC,baseY+openH+.28,zz-dir*.06]);
  if(ec&&ec[2]>30){const ew=Math.min(W*.4,.72*ec[2]),eh=Math.max(14,.24*ec[2]);
   ctx.save();drawGlow(ec[0],ec[1],ew*.72,.34+.42*nightF);
   ctx.fillStyle='rgba(0,20,12,.72)';rr(ec[0]-ew/2+3,ec[1]-eh/2+4,ew,eh,5);ctx.fill();
   const eg=ctx.createLinearGradient(ec[0],ec[1]-eh/2,ec[0],ec[1]+eh/2);
   eg.addColorStop(0,'#12a866');eg.addColorStop(.55,'#087a4c');eg.addColorStop(1,'#055c39');
   ctx.fillStyle=eg;rr(ec[0]-ew/2,ec[1]-eh/2,ew,eh,5);ctx.fill();
   ctx.strokeStyle='rgba(220,255,235,.92)';ctx.lineWidth=1.4;ctx.stroke();
   ctx.strokeStyle='rgba(235,255,245,.42)';ctx.lineWidth=1;
   rr(ec[0]-ew/2+3,ec[1]-eh/2+3,ew-6,eh-6,4);ctx.stroke();
   ctx.fillStyle='rgba(235,255,245,.9)';
   [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([sx,sy])=>{ctx.beginPath();
    ctx.arc(ec[0]+sx*(ew/2-6),ec[1]+sy*(eh/2-5),1.5,0,7);ctx.fill()});
   ctx.fillStyle='#eafff2';ctx.textAlign='center';
   fittedText('EXIT →',ec[0],ec[1]+eh*.24,ew-14,Math.max(10,eh*.62));
   ctx.restore()}}
 const openSide=zone.stairs?0:(zone.turn||0);
 if(zone.stairs){endWall(z0,0,0,1.75,3.1);endWall(z1,3.2,0,1.75,3.1)}
 else{endWall(z1,fy,openSide*1.05,1.55,3.35);
      endWall(z0,fy,zone.id==='A'?0:-openSide*1.05,1.55,3.35)}
 // hanging wayfinding sign: where you are (small) + where the route
 // goes next (large, with arrow). Two lines, no paragraphs.
 const signZ=zone.id==='D'?SHOP_ARCH_Z-.55:z1-1.15, signBaseY=zone.stairs?3.2:fy, signC=proj([openSide*1.05,signBaseY+3.72,signZ]);
 if(signC&&signC[2]>28){const sw=Math.min(W*.66,2.15*signC[2]),sh=Math.max(40,.62*signC[2]);
  ctx.save();ctx.textAlign='center';
  // suspension rods, ceiling mounts and the sign's own drop shadow
  ctx.strokeStyle='rgba(190,215,232,.82)';ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(signC[0]-sw*.36,signC[1]-sh/2);ctx.lineTo(signC[0]-sw*.36,signC[1]-sh/2-30);
  ctx.moveTo(signC[0]+sw*.36,signC[1]-sh/2);ctx.lineTo(signC[0]+sw*.36,signC[1]-sh/2-30);ctx.stroke();
  ctx.fillStyle='rgba(201,163,92,.92)';
  [-.36,.36].forEach(f=>{ctx.beginPath();
   ctx.ellipse(signC[0]+sw*f,signC[1]-sh/2-30,7,2.6,0,0,7);ctx.fill()});
  ctx.fillStyle='rgba(0,8,18,.58)';rr(signC[0]-sw/2+4,signC[1]-sh/2+6,sw,sh,10);ctx.fill();
  const sgnG=ctx.createLinearGradient(signC[0],signC[1]-sh/2,signC[0],signC[1]+sh/2);
  sgnG.addColorStop(0,'#123650');sgnG.addColorStop(.52,'#071f34');sgnG.addColorStop(1,'#041525');
  ctx.fillStyle=sgnG;rr(signC[0]-sw/2,signC[1]-sh/2,sw,sh,10);ctx.fill();
  ctx.strokeStyle='rgba(201,163,92,.94)';ctx.lineWidth=1.7;ctx.stroke();
  ctx.strokeStyle='rgba(255,240,205,.30)';ctx.lineWidth=1;
  rr(signC[0]-sw/2+4,signC[1]-sh/2+4,sw-8,sh-8,8);ctx.stroke();
  ctx.fillStyle='rgba(232,207,150,.92)';
  [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([sx,sy])=>{ctx.beginPath();
   ctx.arc(signC[0]+sx*(sw/2-8),signC[1]+sy*(sh/2-7),1.7,0,7);ctx.fill()});
  // glassy diagonal sheen across the sign face
  ctx.save();rr(signC[0]-sw/2,signC[1]-sh/2,sw,sh,10);ctx.clip();
  ctx.fillStyle='rgba(220,244,255,.07)';ctx.beginPath();
  ctx.moveTo(signC[0]-sw*.42,signC[1]+sh/2);ctx.lineTo(signC[0]-sw*.08,signC[1]-sh/2);
  ctx.lineTo(signC[0]+sw*.16,signC[1]-sh/2);ctx.lineTo(signC[0]-sw*.18,signC[1]+sh/2);
  ctx.closePath();ctx.fill();ctx.restore();
  const signHere={A:'1F 日本の川・淡水',B:'1F サンゴ礁・太平洋',S:'階段',
   C:'2F 深海・北極',D:'2F 南極'}[zone.id]||'';
  const signNext={A:'サンゴ礁・太平洋 →',B:'階段で2Fへ ↑',S:'深海・北極 2F',
   C:'南極ホール →',D:'売店・出口 →'}[zone.id]||'';
  ctx.fillStyle='#c9a35c';
  fittedText(signHere,signC[0],signC[1]-sh*.13,sw-24,
   Math.max(9,Math.min(13,sh*.24)),'600');
  ctx.fillStyle='#fdf6e3';
  fittedText(signNext,signC[0],signC[1]+sh*.30,sw-24,
   Math.max(13,Math.min(22,sh*.38)),'600',
   '"Hiragino Mincho ProN","Yu Mincho",serif');
  ctx.restore()}
 // entrance lobby: arch, counter, queue rope, turnstile, directory, clock
 if(zone.id==='A'){
  const az=-1.75;
  [-1,1].forEach(side=>{
   poly([[side*2.25,fy,az],[side*2.62,fy,az],[side*2.62,fy+3.7,az],[side*2.25,fy+3.7,az]],'#123650','rgba(201,163,92,.55)',1.6);
   // arch pier: recessed panel, capital, base and a vertical brass inlay
   poly([[side*2.31,fy+.55,az-.025],[side*2.56,fy+.55,az-.025],
         [side*2.56,fy+3.05,az-.025],[side*2.31,fy+3.05,az-.025]],
    'rgba(210,238,255,.035)','rgba(170,215,245,.18)',1.1);
   poly([[side*2.20,fy+3.18,az-.03],[side*2.67,fy+3.18,az-.03],
         [side*2.67,fy+3.42,az-.03],[side*2.20,fy+3.42,az-.03]],'#17415f','rgba(201,163,92,.55)',1.3);
   poly([[side*2.20,fy,az-.03],[side*2.67,fy,az-.03],
         [side*2.67,fy+.34,az-.03],[side*2.20,fy+.34,az-.03]],'#081f34','rgba(201,163,92,.42)',1.2);
   line3([side*2.435,fy+.42,az-.04],[side*2.435,fy+3.12,az-.04],
    'rgba(232,207,150,.55)',1.6)});
  poly([[-2.62,fy+3.35,az],[2.62,fy+3.35,az],[2.62,fy+3.95,az],[-2.62,fy+3.95,az]],'#0d2f4b','rgba(201,163,92,.8)',2);
  poly([[-2.50,fy+3.44,az-.025],[2.50,fy+3.44,az-.025],
        [2.50,fy+3.86,az-.025],[-2.50,fy+3.86,az-.025]],
   'rgba(210,238,255,.030)','rgba(255,240,205,.24)',1.1);
  line3([-2.62,fy+3.35,az-.035],[2.62,fy+3.35,az-.035],'rgba(0,8,18,.62)',2);
  const ec=proj([0,fy+3.65,az]);
  if(ec&&ec[2]>30){ctx.save();ctx.textAlign='center';ctx.fillStyle='#fdf6e3';
   fittedText(S.name,ec[0],ec[1]+8,Math.min(W*.92,4.85*ec[2]),
    Math.max(14,Math.min(30,.42*ec[2])),'600',
    '"Hiragino Mincho ProN","Yu Mincho",serif');ctx.restore()}
  // ticket counter with glass screen + queue rope + turnstile
  poly([[1.55,fy,-3.1],[2.75,fy,-3.1],[2.75,fy+1.08,-3.1],[1.55,fy+1.08,-3.1]],'#16405f','rgba(201,163,92,.6)',1.5);
  // counter front panels + kick plate; stone top with a lit front edge
  [1.68,2.02,2.36].forEach(x=>poly([[x,fy+.18,-3.125],[x+.26,fy+.18,-3.125],
   [x+.26,fy+.88,-3.125],[x,fy+.88,-3.125]],
   'rgba(210,238,255,.035)','rgba(170,215,245,.18)',1));
  poly([[1.55,fy,-3.13],[2.75,fy,-3.13],[2.75,fy+.13,-3.13],[1.55,fy+.13,-3.13]],
   'rgba(4,18,30,.94)');
  poly([[1.55,fy+1.08,-3.1],[2.75,fy+1.08,-3.1],[2.75,fy+1.08,-2.15],[1.55,fy+1.08,-2.15]],'#e8cf96');
  line3([1.55,fy+1.075,-3.12],[2.75,fy+1.075,-3.12],'rgba(255,248,225,.9)',2);
  line3([1.55,fy+1.02,-3.12],[2.75,fy+1.02,-3.12],'rgba(0,8,18,.42)',1.4);
  // counter glass: posts, top rail, diagonal reflection and a speaking gap
  poly([[1.62,fy+1.12,-2.95],[2.68,fy+1.12,-2.95],[2.68,fy+1.95,-2.95],[1.62,fy+1.95,-2.95]],
   'rgba(170,225,250,.18)','rgba(200,240,255,.55)',1.4);
  poly([[1.78,fy+1.12,-2.965],[2.02,fy+1.95,-2.965],[2.22,fy+1.95,-2.965],[1.98,fy+1.12,-2.965]],
   'rgba(235,250,255,.13)');
  [1.62,2.15,2.68].forEach(x=>line3([x,fy+1.10,-2.97],[x,fy+1.97,-2.97],
   'rgba(190,215,232,.82)',2.2));
  line3([1.60,fy+1.97,-2.97],[2.70,fy+1.97,-2.97],'rgba(232,207,150,.88)',2.6);
  line3([1.92,fy+1.28,-2.97],[2.38,fy+1.28,-2.97],'rgba(235,250,255,.62)',1.6);
  [[.9,-1.2],[.9,-2.2]].forEach(([x,z])=>{
   const b=proj([x,fy+.01,z]);
   if(b){ctx.fillStyle='rgba(0,8,18,.16)';ctx.beginPath();
    ctx.ellipse(b[0],b[1],.17*b[2],.045*b[2],0,0,7);ctx.fill();
    ctx.fillStyle='rgba(201,163,92,.92)';ctx.beginPath();
    ctx.ellipse(b[0],b[1]-2,.13*b[2],.032*b[2],0,0,7);ctx.fill()}
   line3([x,fy,z],[x,fy+.92,z],'rgba(154,116,62,.98)',4);
   line3([x-.018,fy+.04,z],[x-.018,fy+.90,z],'rgba(255,240,205,.72)',1.3);
   const c=proj([x,fy+.95,z]);if(c){ctx.fillStyle='#e8cf96';ctx.beginPath();
    ctx.arc(c[0],c[1],Math.max(2,.05*c[2]),0,7);ctx.fill();
    ctx.fillStyle='rgba(255,255,255,.75)';ctx.beginPath();
    ctx.arc(c[0]-.018*c[2],c[1]-.018*c[2],Math.max(1,.016*c[2]),0,7);ctx.fill()}});
  line3([.9,fy+.865,-1.2],[.9,fy+.705,-1.7],'rgba(70,12,28,.96)',4.4);
  line3([.9,fy+.705,-1.7],[.9,fy+.865,-2.2],'rgba(70,12,28,.96)',4.4);
  line3([.9,fy+.885,-1.2],[.9,fy+.725,-1.7],'rgba(190,55,82,.96)',3.2);
  line3([.9,fy+.725,-1.7],[.9,fy+.885,-2.2],'rgba(190,55,82,.96)',3.2);
  // turnstile cabinet: side face, top reader and a three-arm rotor hint
  poly([[.05,fy,-2.55],[.05,fy,-1.92],[.05,fy+1.02,-1.92],[.05,fy+1.02,-2.55]],
   '#173650','rgba(201,163,92,.45)',1.2);
  poly([[-.55,fy,-2.55],[.05,fy,-2.55],[.05,fy+1.02,-2.55],[-.55,fy+1.02,-2.55]],'#2a4a62','rgba(201,163,92,.6)',1.5);
  poly([[-.55,fy+1.02,-2.55],[.05,fy+1.02,-2.55],[.05,fy+1.02,-1.92],[-.55,fy+1.02,-1.92]],
   '#3d647e','rgba(220,242,255,.35)',1.1);
  poly([[-.43,fy+.22,-2.575],[-.07,fy+.22,-2.575],[-.07,fy+.78,-2.575],[-.43,fy+.78,-2.575]],
   'rgba(210,238,255,.04)','rgba(170,215,245,.18)',1);
  line3([-.25,fy+.92,-2.55],[-.25,fy+.92,-1.95],'rgba(220,240,255,.92)',3);
  line3([-.25,fy+.92,-2.25],[-.58,fy+.72,-2.25],'rgba(190,215,232,.78)',2.4);
  line3([-.25,fy+.92,-2.25],[.08,fy+.72,-2.25],'rgba(190,215,232,.62)',2.4);
  const gl=proj([-.25,fy+1.12,-2.55]);
  if(gl){ctx.fillStyle='#39d98a';ctx.beginPath();ctx.arc(gl[0],gl[1],Math.max(2,.045*gl[2]),0,7);ctx.fill()}
  // directory board: floor numbers + coloured dots, no paragraphs
  poly([[-2.78,fy+.55,-2.9],[-2.78,fy+2.35,-2.9],[-2.78,fy+2.35,-1.15],[-2.78,fy+.55,-1.15]],'rgba(6,28,46,.96)','rgba(201,163,92,.8)',1.8);
  poly([[-2.755,fy+.66,-2.78],[-2.755,fy+2.24,-2.78],
        [-2.755,fy+2.24,-1.27],[-2.755,fy+.66,-1.27]],
   'rgba(210,238,255,.035)','rgba(255,240,205,.26)',1.1);
  // directory rows and a diagonal glass reflection over the board
  [1.62,1.28,.94].forEach(hy=>line3([-2.745,fy+hy,-2.68],[-2.745,fy+hy,-1.37],
   'rgba(170,215,245,.20)',1.1));
  poly([[-2.74,fy+.66,-2.48],[-2.74,fy+2.24,-1.78],
        [-2.74,fy+2.24,-1.48],[-2.74,fy+.66,-2.18]],
   'rgba(235,250,255,.075)');
  const dc=proj([-2.72,fy+1.95,-2.0]);
  if(dc&&dc[2]>34){ctx.save();ctx.textAlign='center';
   // floor directory: follow the brass floor line, tanks in order
   ctx.fillStyle='#c9a35c';
   fittedText('館内案内',dc[0],dc[1]-.30*dc[2],1.42*dc[2],
    Math.max(10,Math.min(15,.22*dc[2])));
   ctx.fillStyle='#fdf6e3';
   const dirFs=Math.max(9,Math.min(14,.20*dc[2]));
   fittedText('1F 日本の川・淡水',dc[0],dc[1]-.02*dc[2],1.42*dc[2],dirFs,'600');
   fittedText('1F サンゴ礁・太平洋',dc[0],dc[1]+.26*dc[2],1.42*dc[2],dirFs,'600');
   fittedText('2F 深海・北極',dc[0],dc[1]+.54*dc[2],1.42*dc[2],dirFs,'600');
   fittedText('2F 南極・売店 →',dc[0],dc[1]+.82*dc[2],1.42*dc[2],dirFs,'600');
   ['#7fd4a8','#4ab8e8','#f2b83a','#b48ce8'].forEach((c2,k)=>{
    ctx.fillStyle=c2;ctx.beginPath();
    ctx.arc(dc[0]-.78*dc[2],dc[1]+(-.08+k*.28)*dc[2],Math.max(2.2,.05*dc[2]),0,7);ctx.fill()});
   ctx.restore()}
  // souvenir collection case on the lobby right wall: shelves fill as
  // kinds are bought; duplicates stack behind the front piece
  {const owned=SHOP_PRODUCTS.filter(pr=>(S.shop[pr.key]||0)>0);
   poly([[2.60,fy,-1.35],[2.60,fy,.55],[2.60,fy+2.42,.55],[2.60,fy+2.42,-1.35]],
    'rgba(10,36,58,.97)','rgba(201,163,92,.85)',2);
   [.52,1.12,1.72].forEach(hy=>
    poly([[2.56,fy+hy,-1.30],[3.02,fy+hy,-1.30],[3.02,fy+hy,.50],[2.56,fy+hy,.50]],
     '#8a653c'));
   poly([[2.56,fy+2.42,-1.30],[3.02,fy+2.42,-1.30],[3.02,fy+2.42,.50],[2.56,fy+2.42,.50]],
    '#6b4a2a');
   planeText3([2.585,fy+2.36,.48],[0,0,-1.76],[0,-.34,0],()=>{
    ctx.textAlign='center';ctx.fillStyle='#fdf6e3';
    ctx.font='700 .17px "Hiragino Mincho ProN","Yu Mincho",serif';
    ctx.fillText('土産コレクション',.88,.24)});
   owned.forEach((pr,i)=>{
    const shelf=Math.floor(i/3),col=i%3;
    const pz=-1.02+col*.58,py=fy+.52+shelf*.60;
    const c=proj([2.80,py,pz]);if(!c)return;
    ctx.fillStyle='rgba(0,0,0,.30)';ctx.beginPath();
    ctx.ellipse(c[0],c[1]+2,.16*c[2],.04*c[2],0,0,7);ctx.fill();
    drawProductImg(pr,c[0],c[1]+2,.52*c[2]);
    const dup=Math.min(3,(S.shop[pr.key]||1)-1);
    for(let d=1;d<=dup;d++){const c2=proj([2.90,py,pz+.10*d]);
     if(c2)drawProductImg(pr,c2[0],c2[1]+2,.42*c2[2])}});
   // glass front + brass uprights
   poly([[2.545,fy+.06,-1.32],[2.545,fy+.06,.52],[2.545,fy+2.38,.52],[2.545,fy+2.38,-1.32]],
    'rgba(170,225,250,.10)','rgba(201,163,92,.55)',1.4);
   poly([[2.54,fy+.30,-.95],[2.54,fy+2.10,-.30],[2.54,fy+2.10,.02],[2.54,fy+.30,-.63]],
    'rgba(235,250,255,.07)');
   [-1.32,-.40,.52].forEach(pz=>line3([2.54,fy+.04,pz],[2.54,fy+2.40,pz],
    'rgba(201,163,92,.8)',2.2))}
  // wall clock
  const ck=proj([2.9,fy+3.05,-.4]);
  if(ck&&ck[2]>34){const r=.30*ck[2];ctx.save();
   ctx.fillStyle='rgba(0,8,18,.52)';ctx.beginPath();ctx.arc(ck[0]+3,ck[1]+5,r,0,7);ctx.fill();
   const cg=ctx.createRadialGradient(ck[0]-r*.35,ck[1]-r*.4,r*.1,ck[0],ck[1],r);
   cg.addColorStop(0,'#ffffff');cg.addColorStop(.72,'#eef5f8');cg.addColorStop(1,'#c7d6df');
   ctx.fillStyle=cg;ctx.beginPath();ctx.arc(ck[0],ck[1],r,0,7);ctx.fill();
   ctx.strokeStyle='#c9a35c';ctx.lineWidth=Math.max(2.4,r*.10);ctx.stroke();
   ctx.strokeStyle='rgba(70,90,105,.55)';ctx.lineWidth=1;
   ctx.beginPath();ctx.arc(ck[0],ck[1],r*.90,0,7);ctx.stroke();
   ctx.strokeStyle='#29465c';ctx.lineCap='round';
   for(let k=0;k<12;k++){const a2=k*Math.PI/6;
    ctx.lineWidth=k%3?1:Math.max(1.6,r*.045);ctx.beginPath();
    ctx.moveTo(ck[0]+Math.cos(a2)*r*.78,ck[1]+Math.sin(a2)*r*.78);
    ctx.lineTo(ck[0]+Math.cos(a2)*r*.87,ck[1]+Math.sin(a2)*r*.87);ctx.stroke()}
   ctx.strokeStyle='#123';
   ctx.lineWidth=Math.max(2,r*.09);ctx.beginPath();ctx.moveTo(ck[0],ck[1]);
   ctx.lineTo(ck[0]+r*.42,ck[1]-r*.30);ctx.stroke();
   ctx.lineWidth=Math.max(1.4,r*.06);ctx.beginPath();ctx.moveTo(ck[0],ck[1]);
   ctx.lineTo(ck[0]-r*.18,ck[1]-r*.66);ctx.stroke();
   ctx.fillStyle='#c9a35c';ctx.beginPath();ctx.arc(ck[0],ck[1],Math.max(2,r*.07),0,7);ctx.fill();
   ctx.fillStyle='rgba(255,255,255,.20)';ctx.beginPath();
   ctx.ellipse(ck[0]-r*.34,ck[1]-r*.42,r*.34,r*.16,-.65,0,7);ctx.fill();ctx.restore()}
 }
 // ===== staircase: treads, risers, nosings, landing, glass balustrade =====
 if(zone.stairs){
  // side stringers (closed profile under the flight) + under-stair panel
  [-1,1].forEach(side=>{
   const profPts=[[sz0,0]];
   stairSegs.forEach(q=>{profPts.push([q.z,q.h]);profPts.push([q.z+q.d,q.h])});
   profPts.push([sz1,0]);
   poly(profPts.map(([z,y])=>[side*1.78,y,z]),'rgba(9,36,58,.98)','rgba(201,163,92,.4)',1.4);
   poly(profPts.map(([z,y])=>[side*wallX,Math.max(0,y-.02),z]),'rgba(7,28,46,.65)');
   // stringer panel joints + a brass shadow line under the tread nosings
   for(let z=sz0+.52;z<sz1;z+=1.04){const y=stairProfileY(z);
    line3([side*1.765,Math.max(0,y-.72),z],[side*1.765,y-.04,z],
     'rgba(170,215,245,.16)',1.1)}
   const profLine=profPts.slice(1,-1);
   for(let i=0;i<profLine.length-1;i++)
    line3([side*1.765,profLine[i][1]-.045,profLine[i][0]],
          [side*1.765,profLine[i+1][1]-.045,profLine[i+1][0]],
     'rgba(201,163,92,.34)',1.2)});
  // treads far-to-near so looking up or down both occlude correctly
  [...stairSegs].sort((a,b)=>Math.abs(b.z-camZ)-Math.abs(a.z-camZ)).forEach(q=>{
   const za=q.z,zb=q.z+q.d,ya=q.h;
   // riser (vertical face, shadowed under the nosing)
   if(!q.landing||true){
    const prevH=ya-.16;
    poly([[-1.78,prevH,za],[1.78,prevH,za],[1.78,ya,za],[-1.78,ya,za]],
     q.landing?'#123c5e':'#0e3352');
    line3([-1.78,ya-.035,za],[1.78,ya-.035,za],'rgba(0,8,18,.75)',2.6)}
   // tread top: stone with a lighter worn centre
   poly([[-1.78,ya,zb],[1.78,ya,zb],[1.78,ya,za],[-1.78,ya,za]],
    q.landing?'#2a5f86':'#24587c','rgba(215,238,252,.30)',1.2);
   poly([[-.95,ya+.004,zb-.02],[.95,ya+.004,zb-.02],[.95,ya+.004,za+.05],[-.95,ya+.004,za+.05]],
    'rgba(220,240,252,.10)');
   // stone joints across each tread/landing + aggregate speckle
   [-1.19,-.59,0,.59,1.19].forEach(x=>
    line3([x,ya+.007,za+.02],[x,ya+.007,zb-.02],'rgba(205,235,252,.15)',1));
   if(hallDetail)for(let k=0;k<5;k++){
    const h=hash01('tread'+za.toFixed(2)+':'+k);
    const c=proj([(h*2-1)*1.55,ya+.009,za+.05+hash01('treadz'+za+k)*Math.max(.04,zb-za-.1)]);
    if(c&&c[2]>18){ctx.fillStyle=k%2?'rgba(230,248,255,.14)':'rgba(0,10,20,.18)';
     ctx.beginPath();ctx.ellipse(c[0],c[1],Math.max(.7,.016*c[2]),
      Math.max(.45,.007*c[2]),h*3,0,7);ctx.fill()}}
   // anti-slip nosing strip with a worn highlight and shadow groove
   line3([-1.78,ya+.006,za+.028],[1.78,ya+.006,za+.028],'rgba(255,248,225,.72)',1.2);
   line3([-1.78,ya+.006,za+.045],[1.78,ya+.006,za+.045],'rgba(201,163,92,.92)',2.6);
   line3([-1.78,ya+.006,za+.082],[1.78,ya+.006,za+.082],'rgba(10,30,48,.82)',1.8)});
  // glass balustrade + timber handrail, segmented by flight/landing
  const railSegs=[{za:sz0,zb:sz0+2.34,ya:0,yb:1.6},
                  {za:sz0+2.34,zb:sz0+3.33,ya:1.6,yb:1.6},
                  {za:sz0+3.33,zb:sz1,ya:1.6,yb:3.2}];
  [-1,1].forEach(side=>{
   railSegs.forEach(r=>{
    poly([[side*1.84,r.ya+.10,r.za],[side*1.84,r.ya+.88,r.za],
          [side*1.84,r.yb+.88,r.zb],[side*1.84,r.yb+.10,r.zb]],
     'rgba(150,220,248,.15)','rgba(200,242,255,.52)',1.3);
    // individual glass panels, bottom channel, clamps and a moving sheen
    const panels=Math.max(2,Math.round((r.zb-r.za)/.78));
    for(let k=1;k<panels;k++){const f=k/panels,z=lerp(r.za,r.zb,f),
      y=lerp(r.ya,r.yb,f);
     line3([side*1.835,y+.11,z],[side*1.835,y+.87,z],'rgba(220,248,255,.48)',1.5);
     line3([side*1.845,y+.11,z+.018],[side*1.845,y+.87,z+.018],'rgba(20,70,105,.42)',1)}
    line3([side*1.84,r.ya+.10,r.za],[side*1.84,r.yb+.10,r.zb],
     'rgba(24,48,64,.96)',4.2);
    line3([side*1.835,r.ya+.145,r.za],[side*1.835,r.yb+.145,r.zb],
     'rgba(220,248,255,.42)',1.2);
    const sheenF=.28+.18*Math.sin(t*.35+side);
    poly([[side*1.832,lerp(r.ya,r.yb,sheenF)+.12,lerp(r.za,r.zb,sheenF)],
          [side*1.832,lerp(r.ya,r.yb,sheenF+.16)+.86,lerp(r.za,r.zb,sheenF+.16)],
          [side*1.832,lerp(r.ya,r.yb,sheenF+.25)+.86,lerp(r.za,r.zb,sheenF+.25)],
          [side*1.832,lerp(r.ya,r.yb,sheenF+.09)+.12,lerp(r.za,r.zb,sheenF+.09)]],
     'rgba(235,250,255,.10)');
    // timber handrail with shadow underside and polished top highlight
    line3([side*1.84,r.ya+.885,r.za],[side*1.84,r.yb+.885,r.zb],'rgba(0,8,18,.58)',5.4);
    line3([side*1.84,r.ya+.92,r.za],[side*1.84,r.yb+.92,r.zb],'rgba(122,84,50,.98)',5);
    line3([side*1.84,r.ya+.962,r.za],[side*1.84,r.yb+.962,r.zb],'rgba(255,240,205,.82)',1.6)});
   [sz0,sz0+2.34,sz0+3.33,sz1].forEach(z=>{
    const y=stairProfileY(z);
    line3([side*1.84,y,z],[side*1.84,y+.96,z],'rgba(120,150,170,.96)',3.6);
    line3([side*1.825,y+.04,z],[side*1.825,y+.92,z],'rgba(235,250,255,.66)',1.2);
    const bp=proj([side*1.84,y+.02,z]);
    if(bp){ctx.fillStyle='rgba(24,48,64,.96)';ctx.beginPath();
     ctx.ellipse(bp[0],bp[1],.085*bp[2],.026*bp[2],0,0,7);ctx.fill()}});
   // newel caps
   [sz0,sz1].forEach(z=>{const y=stairProfileY(z),c=proj([side*1.84,y+1.0,z]);
    if(c){ctx.fillStyle='#e8cf96';ctx.beginPath();
     ctx.arc(c[0],c[1],Math.max(2.4,.06*c[2]),0,7);ctx.fill()}})});
  // landing: frosted window (left) + big floor sign (right)
  poly([[-wallX+.03,1.95,sz0+2.45],[-wallX+.03,4.05,sz0+2.45],
        [-wallX+.03,4.05,sz0+3.22],[-wallX+.03,1.95,sz0+3.22]],
   'rgba(190,232,252,.32)','rgba(220,245,255,.72)',1.8);
  // frosted panes: mullions, sill, outer frame shadow and daylight sheen
  poly([[-wallX+.045,2.02,sz0+2.52],[-wallX+.045,3.98,sz0+2.52],
        [-wallX+.045,3.98,sz0+3.15],[-wallX+.045,2.02,sz0+3.15]],
   'rgba(235,250,255,.10)','rgba(255,255,255,.34)',1.1);
  poly([[-wallX+.055,1.98,sz0+2.62],[-wallX+.055,4.02,sz0+2.92],
        [-wallX+.055,4.02,sz0+3.05],[-wallX+.055,1.98,sz0+2.75]],
   'rgba(255,255,255,.13)');
  [.25,.5,.75].forEach(f=>line3([-wallX+.06,1.95,sz0+2.45+.77*f],
   [-wallX+.06,4.05,sz0+2.45+.77*f],'rgba(220,245,255,.58)',1.7));
  line3([-wallX+.06,3.0,sz0+2.45],[-wallX+.06,3.0,sz0+3.22],'rgba(220,245,255,.58)',1.7);
  line3([-wallX+.07,1.90,sz0+2.40],[-wallX+.07,1.90,sz0+3.27],'rgba(232,207,150,.72)',2.4);
  const fs=proj([wallX-.06,3.05,sz0+2.84]);
  if(fs&&fs[2]>30){ctx.save();ctx.textAlign='center';
   ctx.fillStyle='rgba(0,8,18,.58)';
   rr(fs[0]-.62*fs[2]+4,fs[1]-.42*fs[2]+6,1.24*fs[2],.84*fs[2],10);ctx.fill();
   const fg2=ctx.createLinearGradient(fs[0],fs[1]-.42*fs[2],fs[0],fs[1]+.42*fs[2]);
   fg2.addColorStop(0,'#123650');fg2.addColorStop(.55,'#071f34');fg2.addColorStop(1,'#041525');
   ctx.fillStyle=fg2;rr(fs[0]-.62*fs[2],fs[1]-.42*fs[2],1.24*fs[2],.84*fs[2],10);ctx.fill();
   ctx.strokeStyle='rgba(201,163,92,.92)';ctx.lineWidth=1.7;ctx.stroke();
   ctx.strokeStyle='rgba(255,240,205,.30)';ctx.lineWidth=1;
   rr(fs[0]-.56*fs[2],fs[1]-.36*fs[2],1.12*fs[2],.72*fs[2],8);ctx.stroke();
   ctx.fillStyle='rgba(232,207,150,.92)';
   [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([sx,sy])=>{ctx.beginPath();
    ctx.arc(fs[0]+sx*.54*fs[2],fs[1]+sy*.34*fs[2],1.7,0,7);ctx.fill()});
   ctx.fillStyle='#fdf6e3';
   fittedText('2F',fs[0],fs[1]+.19*fs[2],1.02*fs[2],Math.max(18,.52*fs[2]));
   ctx.restore()}
  // plant on the top landing corner
  const pl=proj([-2.15,3.2,sz1+.1]);
  if(pl&&pl[2]>26){const s2=pl[2];ctx.save();
   ctx.fillStyle='#3a4a56';ctx.beginPath();ctx.ellipse(pl[0],pl[1]-.2*s2,.24*s2,.22*s2,0,0,7);ctx.fill();
   ctx.strokeStyle='#2e7d4f';ctx.lineCap='round';
   for(let j=0;j<7;j++){ctx.lineWidth=Math.max(1.6,.032*s2);const a2=j/7*Math.PI*2;
    ctx.beginPath();ctx.moveTo(pl[0],pl[1]-.4*s2);
    ctx.quadraticCurveTo(pl[0]+Math.cos(a2)*.32*s2,pl[1]-.9*s2,
     pl[0]+Math.cos(a2)*.46*s2,pl[1]-(1.0+((j*37)%40)/100)*s2);ctx.stroke()}
   ctx.restore()}
 }
 // ===== small stair tank: manpuku orca beside the flight =====
 // A little tank set into the right-hand stair wall, its bottom and
 // waterline following the stair slope, with the manpuku orca drifting
 // inside. Drawn ONLY while in the stair hall itself: from the 1F
 // approach corridor and the 2F corridor the end wall and the 2F floor
 // slab occlude it, and this block paints after the shell, so drawing
 // it there showed the tank, orca and name plate through wall/floor.
 if(zone.stairs){
  const tx=2.62,tz0=sz0+.55,tz1=sz0+3.25;
  const botY=z=>stairProfileY(z)+.52, topY2=z=>botY(z)+1.42;
  const seg=8,back=[],glass=[],sand=[],surf=[];
  for(let i=0;i<=seg;i++){const z=lerp(tz0,tz1,i/seg);
   back.push([tx+.42,botY(z),z]);glass.push([tx,botY(z),z]);
   sand.push([tx+.02,botY(z)+.10,z]);surf.push([tx+.02,topY2(z)-.16,z])}
  // back wall + water body + sandy floor + surface, all slope-following
  poly(back.concat(back.slice().reverse().map(([x,y,z])=>[x,topY2(z),z])),
   nightF>.5?'#0a3049':'#14608c');
  poly(glass.concat(glass.slice().reverse().map(([x,y,z])=>[x,topY2(z),z])),
   'rgba(70,170,220,'+(.30+.18*nightF)+')');
  poly(sand.concat(sand.slice().reverse().map(([x,y,z])=>[x,botY(z),z])),
   'rgba(232,217,174,.85)');
  poly(surf.concat(surf.slice().reverse().map(([x,y,z])=>[x,topY2(z)-.05,z])),
   'rgba(220,248,255,.35)');
  // end caps + frame rails along the slope
  [tz0,tz1].forEach(z=>poly([[tx,botY(z),z],[tx+.42,botY(z),z],
   [tx+.42,topY2(z),z],[tx,topY2(z),z]],'rgba(10,44,70,.9)',
   'rgba(201,163,92,.6)',1.4));
  line3([tx-.02,botY(tz0)-.03,tz0],[tx-.02,botY(tz1)-.03,tz1],'#c9a35c',3.4);
  line3([tx-.02,topY2(tz0)+.03,tz0],[tx-.02,topY2(tz1)+.03,tz1],'#c9a35c',3.4);
  [tz0,(tz0+tz1)/2,tz1].forEach(z=>
   line3([tx-.02,botY(z),z],[tx-.02,topY2(z),z],'rgba(220,242,255,.55)',2));
  // rocks + seaweed inside
  [[.25,.30],[.62,.22],[.85,.36]].forEach(([f,r])=>{const z=lerp(tz0,tz1,f),
    c=proj([tx+.16,botY(z)+.10,z]);if(!c)return;
   ctx.fillStyle='rgba(70,88,96,.95)';ctx.beginPath();
   ctx.ellipse(c[0],c[1],r*c[2],r*.55*c[2],0,0,7);ctx.fill();
   ctx.strokeStyle='rgba(46,140,90,.9)';ctx.lineWidth=Math.max(1.2,.03*c[2]);
   ctx.lineCap='round';for(let j=-1;j<=1;j++){ctx.beginPath();
    ctx.moveTo(c[0]+j*.08*c[2],c[1]);
    ctx.quadraticCurveTo(c[0]+j*.14*c[2]+Math.sin(t*1.6+f*9+j)*.05*c[2],
     c[1]-.34*c[2],c[0]+j*.10*c[2]+Math.sin(t*1.9+f*7+j)*.08*c[2],c[1]-.58*c[2]);
    ctx.stroke()}});
  // the manpuku orca: slow drift along the tank, gentle bob, turns round
  const swimF=.5+.34*Math.sin(t*.22),mz=lerp(tz0+.35,tz1-.35,swimF);
  const my=botY(mz)+.62+Math.sin(t*1.15)*.07,mc=proj([tx+.14,my,mz]);
  if(mc&&window.drawPersonSprite){
   if(nightF>.05)drawGlow(mc[0],mc[1]-.4*mc[2],.85*mc[2],.55*nightF);
   drawPersonSprite('manpuku-orca',mc[0],mc[1]+.42*mc[2],.92*mc[2],
    Math.cos(t*.22)<0,.98)}
  // bubbles from the little orca
  for(let i=0;i<6;i++){const bf=((t*.16+i/6)%1),bz2=mz+.18*Math.sin(i*2.4),
    by=botY(bz2)+.85+bf*.5,c=proj([tx+.10,by,bz2]);if(!c)continue;
   ctx.strokeStyle='rgba(225,248,255,.75)';ctx.lineWidth=1.1;ctx.beginPath();
   ctx.arc(c[0],c[1],Math.max(1.2,(.018+bf*.02)*c[2]),0,7);ctx.stroke()}
  // glass sheen + name plate
  poly([[tx-.015,botY(tz0+.5),tz0+.5],[tx-.015,topY2(tz0+1.15),tz0+1.15],
        [tx-.015,topY2(tz0+1.55),tz0+1.55],[tx-.015,botY(tz0+.9),tz0+.9]],
   'rgba(235,250,255,.12)');
  const np=proj([tx-.04,botY((tz0+tz1)/2)-.30,(tz0+tz1)/2]);
  if(np&&np[2]>26){ctx.save();ctx.textAlign='center';
   ctx.fillStyle='rgba(6,26,44,.88)';
   rr(np[0]-.52*np[2],np[1]-.17*np[2],1.04*np[2],.34*np[2],6);ctx.fill();
   ctx.strokeStyle='rgba(201,163,92,.9)';ctx.lineWidth=1.3;ctx.stroke();
   ctx.fillStyle='#fdf6e3';
   fittedText('満腹シャチ',np[0],np[1]+.075*np[2],.90*np[2],Math.max(10,.21*np[2]));
   ctx.restore()}
 }
 // ===== tanks recessed into both walls (bay glass, deep interior) =====
 // The interior is ONE rectangular volume in hall metres: a glass plane
 // angled along the corridor, a parallel back wall exactly dim.d behind
 // it, floor / ceiling / water surface as horizontal planes. Every
 // creature, rock, decor item and bubble is placed by (u along glass,
 // v down from tank top, f glass->back) inside that volume and sized by
 // the same linear px-per-cm at its own 3D distance, so size, position,
 // depth, surface and floor all agree while you walk past.
 const tankOrder=[...zone.areas].sort((a,b)=>Math.abs(AREA_POS[b]-pos)-Math.abs(AREA_POS[a]-pos));
 tankOrder.forEach(i=>{const a=AREAS[i],side=slotSide(i),dim=tankDim(a.id);
  const zc=routeZ(AREA_POS[i]), baseY=fy+.55, topY=baseY+dim.h/100;
  const depthM=dim.d/100;
  // Land exhibits: put the physical waterline/shore at eye level
  // (1.65m above the hall floor), not at a.land of a very tall window.
  // The old fraction put Antarctic/Arctic shores ~2.5m up, so penguins
  // and seals stood near the top of the glass while walking past.
  // Fully aquatic tanks keep their surface near the top of the window.
  const surfF=a.land?clamp((topY-(fy+1.65))/(dim.h/100),.30,.82):.07;
  // wider window for bigger tanks, but never past the hall end walls
  const halfLen=Math.max(1.55,Math.min(clamp(dim.w/100*.32,1.9,2.5),
   zc-(z0+.25),(z1-.25)-zc));
  const gN=[side*1.82,0,zc-halfLen],gF=[side*wallX,0,zc+halfLen];
  const glassPt=(u,v)=>[lerp(gN[0],gF[0],u),lerp(topY,baseY,v),lerp(zc-halfLen,zc+halfLen,u)];
  const backPt=(u,v)=>{const p=glassPt(u,v);return[p[0]+side*depthM,p[1],p[2]]};
  const planePt=(u,v,f)=>{const p=glassPt(u,v);
   return[p[0]+side*(1-f)*depthM,p[1],p[2]]}; // f:1 glass .. 0 back wall
  const glassQuad=[glassPt(0,0),glassPt(1,0),glassPt(1,1),glassPt(0,1)];
  const glassScreen=clipCam(glassQuad).map(projC);
  if(glassScreen.length>=3)tankQuads.push({areaId:a.id,pts:glassScreen.map(p=>[p[0],p[1]])});
  const gxs=glassScreen.map(p=>p[0]),gys=glassScreen.map(p=>p[1]);
  const gb={x0:Math.min(...gxs),x1:Math.max(...gxs),y0:Math.min(...gys),y1:Math.max(...gys)};
  if(glassScreen.length<3||gb.x1<-30||gb.x0>W+30||gb.y1<-30||gb.y0>H+30)return;
  // wall reveal / jamb from hall wall to the protruding glass edge
  poly([[side*wallX,fy,zc-halfLen],[side*1.82,fy,zc-halfLen],
        [side*1.82,ceilY,zc-halfLen],[side*wallX,ceilY,zc-halfLen]],
   '#0a2a46','rgba(201,163,92,.35)',1.4);
  ctx.save();
  const gc=clipCam(glassQuad);
  if(gc.length>=3){const gs=gc.map(projC);ctx.beginPath();ctx.moveTo(gs[0][0],gs[0][1]);
   gs.slice(1).forEach(p=>ctx.lineTo(p[0],p[1]));ctx.closePath();ctx.clip()}
  ctx.fillStyle=a.water[1];ctx.fillRect(gb.x0,gb.y0,gb.x1-gb.x0,gb.y1-gb.y0);
  // back wall photo, affine-warped strip by strip onto the back plane so
  // it stays glued to the wall (no swimming rectangles) while walking.
  const im=window.areaBgImg?areaBgImg(a.id):null;
  if(im&&im.complete&&im.naturalWidth){
   const strips=(window.__perfLevel||0)>=2?8:(window.__perfLevel||0)>=1?11:16;
   // align the photo's own waterline with the tank surface where known
   const wl={river:.42,fresh:.34,arctic:.36,antarctic:.50}[a.id]; // antarctic: indoor exhibit pool surface
   let srcY=0,srcH=im.naturalHeight;
   if(wl){const r=Math.min(1,wl/surfF,(1-wl)/(1-surfF));
    srcH=im.naturalHeight*r;srcY=wl*im.naturalHeight-surfF*srcH}
   const srcW=im.naturalWidth*.92,srcX=im.naturalWidth*.04;
   for(let k=0;k<strips;k++){const u0=k/strips,u1=(k+1)/strips;
    const T0=proj(backPt(u0,0)),T1=proj(backPt(u1,0)),
          B0=proj(backPt(u0,1)),B1=proj(backPt(u1,1));
    if(!T0||!T1||!B0||!B1)continue;
    if(Math.max(T0[0],T1[0],B0[0],B1[0])<-20||
       Math.min(T0[0],T1[0],B0[0],B1[0])>W+20)continue;
    ctx.save();ctx.beginPath();
    ctx.moveTo(T0[0],T0[1]);ctx.lineTo(T1[0],T1[1]);
    ctx.lineTo(B1[0],B1[1]);ctx.lineTo(B0[0],B0[1]);ctx.closePath();ctx.clip();
    ctx.transform(T1[0]-T0[0],T1[1]-T0[1],B0[0]-T0[0],B0[1]-T0[1],T0[0],T0[1]);
    ctx.drawImage(im,srcX+srcW*u0,srcY,srcW/strips+1,srcH,-.02,-.01,1.04,1.02);
    ctx.restore()}
   // underwater part of the back wall sits in the same water
   poly([backPt(0,surfF),backPt(1,surfF),backPt(1,1),backPt(0,1)],
    a.id==='deep'?'rgba(4,20,44,.34)':a.id==='antarctic'?'rgba(18,84,140,.34)'
    :a.id==='arctic'?'rgba(10,58,108,.40)':a.id==='river'?'rgba(16,92,96,.30)':'rgba(24,96,160,.24)')}
  // inner ceiling / side walls / floor connecting glass to back wall
  poly([glassPt(0,0),glassPt(1,0),backPt(1,0),backPt(0,0)],'rgba(8,32,52,.62)');
  poly([glassPt(0,0),backPt(0,0),backPt(0,1),glassPt(0,1)],'rgba(3,22,40,.66)');
  poly([glassPt(1,0),glassPt(1,1),backPt(1,1),backPt(1,0)],'rgba(3,22,40,.48)');
  const floorCol={river:'rgba(122,110,82,.96)',fresh:'rgba(168,144,100,.96)',
   coral:'rgba(216,190,138,.96)',pacific:'rgba(96,110,116,.96)',
   deep:'rgba(38,44,52,.98)',arctic:'rgba(110,152,182,.96)',
   antarctic:'rgba(220,238,248,.96)'}[a.id]||'rgba(150,124,80,.94)';
  poly([glassPt(0,1),glassPt(1,1),backPt(1,1),backPt(0,1)],floorCol);
  // floor seams receding to the back wall + caustic shimmer (shallow only)
  for(let k=0;k<=6;k++){const u=k/6;
   line3(planePt(u,1,1),planePt(u,1,0),'rgba(60,50,30,.28)',1.1)}
  [.25,.5,.75].forEach(f=>line3(planePt(0,1,f),planePt(1,1,f),'rgba(60,50,30,.22)',1));
  if(a.id!=='deep'&&a.id!=='antarctic'&&a.id!=='arctic'){
   ctx.strokeStyle='rgba(255,255,230,.30)';ctx.lineWidth=1.3;
   for(let k=0;k<4;k++){const f=.3+k*.18;ctx.beginPath();let started=false;
    for(let u=0;u<=1.001;u+=.1){const P=planePt(u,.995,f);
     const s=proj(P);if(!s)continue;
     const yy=s[1]+Math.sin(u*14+t*2.4+k*1.7+i)*1.4;
     started?ctx.lineTo(s[0],yy):ctx.moveTo(s[0],yy);started=true}ctx.stroke()}}
  if(a.id!=='deep'){for(let k=0;k<5;k++){const u=.14+k*.18+Math.sin(t*.7+k*2.2+i)*.015;
   const s=proj(planePt(u,.995,.42+(k%3)*.2));if(!s)continue;
   ctx.fillStyle='rgba(255,248,210,.13)';ctx.beginPath();
   ctx.ellipse(s[0],s[1],.34*s[2],.055*s[2],0,0,7);ctx.fill()}}
  // water surface / shore. Land exhibits: shore occupies the BACK of the
  // volume (f<.58), open water in front of it, with a bank edge between.
  const shoreF=.58;
  if(a.land){
   const shoreCol=a.id==='fresh'?'rgba(122,156,92,.96)'
    :a.id==='river'?'rgba(104,128,84,.96)':a.id==='arctic'?'rgba(196,222,238,.97)':'rgba(240,250,253,.97)';
   poly([planePt(0,surfF,shoreF),planePt(1,surfF,shoreF),
         planePt(1,surfF,0),planePt(0,surfF,0)],shoreCol);
   // bank / ice-shelf face down into the water
   poly([planePt(0,surfF,shoreF),planePt(1,surfF,shoreF),
         planePt(1,Math.min(1,surfF+.13),shoreF),
         planePt(0,Math.min(1,surfF+.13),shoreF)],
    a.id==='fresh'||a.id==='river'?'rgba(92,74,48,.96)':a.id==='arctic'?'rgba(96,150,196,.96)':'rgba(168,208,232,.96)');
   line3(planePt(0,surfF,shoreF),planePt(1,surfF,shoreF),
    'rgba(255,255,255,.85)',1.8);
   poly([planePt(0,surfF,1),planePt(1,surfF,1),
         planePt(1,surfF,shoreF),planePt(0,surfF,shoreF)],
    'rgba(150,220,248,.34)');
  }else{
   poly([planePt(0,surfF,1),planePt(1,surfF,1),
         planePt(1,surfF,0),planePt(0,surfF,0)],
    a.id==='deep'?'rgba(90,150,200,.20)':'rgba(205,242,255,.40)');
  }
  // surface ripples lying in the surface plane (front, mid, back)
  ctx.strokeStyle='rgba(255,255,255,.55)';ctx.lineWidth=1.5;
  (a.land?[.98,.80]:[.95,.62,.30]).forEach(f=>{ctx.beginPath();let started=false;
   for(let u=0;u<=1.001;u+=.08){const s=proj(planePt(u,surfF,f));if(!s)continue;
    const yy=s[1]+Math.sin(u*16+t*2.6+f*7+i)*1.3;
    started?ctx.lineTo(s[0],yy):ctx.moveTo(s[0],yy);started=true}ctx.stroke()});
  line3(glassPt(0,surfF),glassPt(1,surfF),'rgba(255,255,255,.75)',1.8);
  // light shafts: vertical planes inside the water, not on the glass
  if(a.id!=='deep'){ctx.fillStyle='rgba(255,255,255,.07)';
   for(let k=0;k<3;k++){const u=.24+k*.27+Math.sin(t*.3+k+i)*.02;
    poly([planePt(u,surfF,.72),planePt(u+.07,surfF,.72),
          planePt(u+.02,1,.72),planePt(u-.05,1,.72)],ctx.fillStyle)}}
  // caustic light patches lying IN the tank floor plane, drifting with
  // the surface ripple above them (not screen-space decoration)
  if(a.id!=='deep')for(let k=0;k<6;k++){
   const cu=.10+k*.16+Math.sin(t*.45+k*1.9)*.018,cf=.30+(k%3)*.24;
   poly([planePt(cu-.055,.995,cf-.10),planePt(cu+.055,.995,cf-.10),
         planePt(cu+.075,.995,cf+.10),planePt(cu-.075,.995,cf+.10)],
    'rgba(255,248,210,'+(.10+.05*Math.sin(t*1.6+k*2.3))+')')}
  // ===== depth-sorted interior: rocks, decor, creatures, bubbles =====
  const axis=[gF[0]-gN[0],0,gF[2]-gN[2]],axisLen=Math.hypot(axis[0],axis[2]);
  const axisU=[axis[0]/axisLen,0,axis[2]/axisLen];
  const items=[];
  // midground rocks / ice blocks resting on the floor at real size
  [[.16,.30,.85],[.48,.52,1.15],[.82,.38,.95],[.30,.78,.65],[.68,.84,.75]]
   .forEach(([u,f,wm],ri)=>{
    const hm=wm*(a.id==='arctic'||a.id==='antarctic'?.42:.34);
    items.push({f,draw:()=>{const s=proj(planePt(u,1,f));if(!s)return;
     const eA=proj([planePt(u,1,f)[0]-axisU[0]*wm/2,baseY,
                    planePt(u,1,f)[2]-axisU[2]*wm/2]);
     const eB=proj([planePt(u,1,f)[0]+axisU[0]*wm/2,baseY,
                    planePt(u,1,f)[2]+axisU[2]*wm/2]);
     const rw=eA&&eB?Math.min(wm*s[2]*.56,Math.max(3,Math.hypot(eB[0]-eA[0],eB[1]-eA[1])/2)):wm*s[2]/2;
     const rh=hm*s[2];
     ctx.fillStyle=a.id==='arctic'?'rgba(150,192,222,.94)':a.id==='antarctic'?'rgba(214,236,248,.92)'
      :a.id==='deep'?'rgba(16,26,36,.92)':ri%2?'rgba(16,52,66,.85)':'rgba(24,68,80,.78)';
     ctx.beginPath();ctx.ellipse(s[0],s[1]-rh*.42,rw,rh*.58,0,Math.PI,0);ctx.fill();
     ctx.fillStyle='rgba(220,245,255,.20)';
     ctx.beginPath();ctx.ellipse(s[0]-rw*.3,s[1]-rh*.78,rw*.52,rh*.30,-.3,Math.PI,0);ctx.fill()}})});
  // placed decorations, at the position/size the player set, in volume
  decorInArea(a.id).forEach(d=>{const m=DECOR.find(x=>x.id===d.id);
   const cm=(DECOR_CM[m?m.name:'岩']||95)*(d.scale||1);
   const u=clamp(d.x,.04,.96),f=clamp(.42+d.y*.48,.42,.92);
   const botV=clamp(d.y+.14,surfF+.16,1);
   items.push({f,draw:()=>{const P=planePt(u,botV,f),s=proj(P);if(!s)return;
    const pxPerCm=s[2]/100,len=cm*pxPerCm;
    const eA=proj([P[0]-axisU[0]*cm/200,P[1],P[2]-axisU[2]*cm/200]);
    const eB=proj([P[0]+axisU[0]*cm/200,P[1],P[2]+axisU[2]*cm/200]);
    const bw=eA&&eB?Math.min(len*1.12,Math.max(2,Math.hypot(eB[0]-eA[0],eB[1]-eA[1]))):len;
    const fl=proj(planePt(u,botV>=.97?1:botV,f));
    if(fl){ctx.fillStyle='rgba(2,16,30,.28)';ctx.beginPath();
     ctx.ellipse(fl[0],fl[1],bw*.42,Math.max(1.2,len*.04),0,0,7);ctx.fill()}
    ctx.save();ctx.translate(s[0],s[1]);ctx.rotate(d.rot||0);
    ctx.scale(Math.max(.12,bw/150),Math.max(.12,len*.82/150));
    if(!(window.drawPhotoDecor&&drawPhotoDecor(m?m.name:'岩',t)))
     drawDecorReal(m?m.name:'岩',t);
    ctx.restore()}})});
  // inhabitants: a spread of the owned species (not just the first six),
  // small species in a little school, each at its habitat layer/depth.
  const ownedAll=ownedInArea(a.id);
  const pickN=Math.min(ownedAll.length,8);
  const picked=[];
  for(let k=0;k<pickN;k++)
   picked.push(ownedAll[Math.round(k*(ownedAll.length-1)/Math.max(1,pickN-1))]);
  const bottomTypes=['crab','shrimp','lobster','octopus','star','urchin',
   'isopod','cucumber','sponge','tunicate','garden_eel'];
  let indiv=0;
  picked.forEach((sp,si)=>{
   const n=Math.min(MAX_PER_SPECIES,S.owned[sp.id]||1);
   for(let k=0;k<n&&indiv<18;k++,indiv++){
    const h1=hash01(sp.id+'u'),h2=hash01(sp.id+'f'),h3=hash01(sp.id+'v');
    const phase=h1*6.28+k*.9;
    // land animals ease between shore and water instead of popping
    const landOnly=sp.type==='bear'||sp.type==='fox';
    let landF=0;
    if(sp.land)landF=landOnly?1
     :smooth01(.5+.5*Math.cos(t*.34+h2*6.28+k*2.1));
    let landMode=!!sp.land&&landF>.5;
    let mode=landMode?'land':'water';
    // Birds follow the same perch -> low flight -> float -> flight
    // cycle as the frontal view (deterministic here, from t), and
    // never cruise underwater like a fish.
    let birdPose=null,birdAlt=.37,birdTilt=0,wingDryC=0,birdU=0,birdF=.34,birdDir=1;
    if(sp.type==='bird'){
     landF=1;landMode=true;mode='land';
     const cyc=(t+h2*34+k*17)%34;
     let uP=.28+h1*.18,uF=.66-h1*.12;
     if(k%2){const tmp=uP;uP=1-uF;uF=1-tmp}
     const flyDir=uF>=uP?1:-1;
     const smooth=p=>p*p*(3-2*p);
     if(cyc<11){birdPose='perch';birdU=uP+Math.sin(t*.8+phase)*.004;
      birdF=.34;birdAlt=.37;birdDir=flyDir;
      wingDryC=(cyc>6&&cyc<9.2)?Math.sin((cyc-6)/3.2*Math.PI):0}
     else if(cyc<15){const p=smooth((cyc-11)/4);birdPose='fly';
      birdU=lerp(uP,uF,p);birdF=lerp(.34,.74,p);
      birdAlt=lerp(.37,.20,p)+Math.sin(Math.PI*p)*.42;
      birdDir=flyDir;birdTilt=-Math.cos(Math.PI*p)*.34}
     else if(cyc<26){birdPose='float';
      birdU=uF+Math.sin((cyc-15)*.35+phase)*.07;birdF=.74;
      birdAlt=.20+Math.sin(t*1.35+phase)*.012;
      birdDir=Math.cos((cyc-15)*.35+phase)>=0?1:-1;
      const dip=(t+phase*2)%7;
      birdTilt=(dip>5.2&&dip<6.1)?.20*Math.sin((dip-5.2)/.9*Math.PI):0}
     else if(cyc<30){const p=smooth((cyc-26)/4);birdPose='fly';
      birdU=lerp(uF,uP,p);birdF=lerp(.74,.34,p);
      birdAlt=lerp(.20,.37,p)+Math.sin(Math.PI*p)*.42;
      birdDir=-flyDir;birdTilt=-Math.cos(Math.PI*p)*.34}
     else{birdPose='perch';birdU=uP;birdF=.34;birdAlt=.37;birdDir=flyDir}
    }
    const [wRatio,hRatio]=sp.type==='bird'
     ?creatureDims(sp,birdPose==='perch'?'land':birdPose)
     :sp.type==='penguin'
     ?[lerp(1,.58,landF),lerp(.30,1,landF)]
     :creatureDims(sp,mode);
    const hCm=sp.size*hRatio;
    // depth: giants stay back where the volume fits them, small fish
    // nearer the glass; body thickness keeps them off glass/back wall
    const thickCm=sp.size*clamp(hRatio*.6,.08,.6);
    const fMin=clamp(thickCm/(2*dim.d)+.04,.05,.5),
          fMax=clamp(1-thickCm/(2*dim.d)-.04,.5,.95);
    let fBase=(sp.size>=500||sp.id==='deep-1')?.26+h2*.16:sp.size>250?.34+h2*.20:sp.size>70?.44+h2*.30:.54+h2*.34;
    if(bottomTypes.includes(sp.type))fBase=.34+h2*.44;
    // Shore is the back strip (f<shoreF), open water in front of it.
    // Cross the bank edge only around the middle of the land/water
    // transition, so the body is not standing on the shore plane while
    // its height is still down in the water (or vice versa).
    if(sp.land)fBase=lerp(.68+h2*.18,.34+h2*.16,smooth01(landF));
    // slow depth wander (two incommensurate drifts, never a metronome)
    let f=clamp(fBase+(sp.land||bottomTypes.includes(sp.type)?0
     :Math.sin(t*.11+phase)*.030+Math.sin(t*.043+phase*2.7)*.022)
     +(k%3-1)*.028,fMin,fMax);
    // Vertical layer by habitat. v is measured down the glass, so a
    // larger v is lower. Fish used to be spread over the WHOLE column
    // including right under the surface, which read as "everything is
    // up at the top" in tall windows. Keep each type in its natural
    // band of the water column (0 = surface, 1 = floor): big cruisers
    // upper-middle but fully submerged, ordinary fish middle-to-lower,
    // eels lower, rays just over the floor, bottom types on the floor.
    const halfHV=hCm/(2*dim.h), waterSpan=1-surfF;
    const layerV=layer=>surfF+waterSpan*layer;
    let vBase;
    const landV=surfF-halfHV; // feet exactly on the shore plane
    // Swimming land animals: back/head break the surface, most of the
    // body below it (capybara sits a little higher than penguins/seals).
    const swimV=surfF+(hCm/dim.h)*(sp.type==='capybara'?.22:.30);
    if(sp.land)vBase=lerp(swimV,landV,landF);
    else if(bottomTypes.includes(sp.type))vBase=1-halfHV; // on the floor
    else if(sp.type==='ray')vBase=layerV(.86)-halfHV*.4;
    else{
     // Band by real centre height above the hall floor, not only by
     // fraction of the water column: in the 4m Pacific window a
     // "middle" fraction still put most fish well above eye level.
     // Ordinary fish now cruise around/below eye height (1.62m),
     // big cruisers a little higher, eels low. The clamp below still
     // keeps the whole body under the surface and off the floor.
     const yBand=(sp.type==='jelly')?[1.55,2.05]
      :(sp.type==='dolphin'||sp.type==='orca'||sp.type==='whale'
        ||sp.type==='shark'||sp.type==='turtle')?[1.75,2.35]
      :(sp.type==='eel'||sp.type==='salamander')?[.85,1.15]
      :(sp.type==='discus'||sp.type==='seahorse')?[1.15,1.65]
      :sp.size<25?[1.05,1.55]:[1.15,1.80];
     // In shallow land exhibits, also stay a clear margin under the
     // 1.65m waterline instead of crowding just beneath the surface.
     const surfY=topY-surfF*(dim.h/100);
     const centreY=Math.min(fy+lerp(yBand[0],yBand[1],h3),surfY-.30);
     vBase=(topY-centreY)/(dim.h/100)}
    const bobV=sp.land||bottomTypes.includes(sp.type)?0
     :Math.sin(t*.6+phase)*.006;
    let v=vBase+bobV+(sp.land||bottomTypes.includes(sp.type)?0
     :(k%2?.010:-.010));
    if(sp.land){
     // Never sink through the shore or float above it in land mode;
     // in swim mode keep the belly off the floor where the body fits.
     const floorV=1-halfHV-.01;
     v=landF>=.98?landV:clamp(v,Math.min(swimV,landV)-.01,
       Math.max(floorV,swimV));
    }else if(bottomTypes.includes(sp.type)){
     v=1-halfHV; // exact floor contact, no bob/offset
    }else{
     // Whole body inside the water: top below the surface, belly
     // above the floor. Bodies taller than the water column centre
     // in it instead of poking out of the top of the tank.
     const minV=surfF+halfHV+.015,maxV=1-halfHV-.015;
     v=maxV>minV?clamp(v,minV,maxV):(surfF+1)/2;
    }
    // swim along the tank axis at a natural pace; centre range leaves
    // room for the whole body, and the body foreshortens while turning
    const winCm=halfLen*200;
    const giant=sp.size>=500;
    const margin=(sp.size*wRatio/2)/winCm+.015;
    const uLo=Math.min(.5,margin),uHi=Math.max(.5,1-margin);
    // A whale longer than the window must still TRAVERSE slowly past the
    // glass (body clipped by the window ends, like a real giant passing).
    // The old body-fit margin collapsed its amplitude to .025 while omega
    // hit the .7 cap, so it flipped/foreshortened in place every ~4.5s
    // and looked as if it were rotating.
    const amp=giant?.20:Math.min(.24,Math.max(.025,(uHi-uLo)/2*.82));
    const u0=giant?.5+(k-(n-1)/2)*.05
     :lerp(uLo+amp,uHi-amp,h1)+(k-(n-1)/2)*.034;
    const pace=creatureSpeedFrac(sp,mode,winCm);
    const omega=(giant?clamp(pace/Math.max(amp,.02),.12,.18)
     :clamp(pace/Math.max(amp,.02),.07,.7))*(calmMotion()?.65:1);
    const theta=t*omega+phase;
    // Burst-and-glide: warp the phase so speed surges and eases within
    // each pass instead of a perfect sine cruise. Small fish dart more,
    // giants barely; bottom dwellers and jellyfish keep their own rhythm.
    const warpAmp=(landMode||bottomTypes.includes(sp.type)||sp.type==='jelly')?0
     :sp.size<25?.22:sp.size>=500?.03:sp.size>250?.08:.15;
    const thetaW=theta+warpAmp*Math.sin(2*theta+phase);
    let u=clamp(u0+Math.sin(thetaW)*amp,.02,.98);
    const velRaw=Math.cos(thetaW)*(1+2*warpAmp*Math.cos(2*theta+phase));
    const vel=clamp(velRaw/1.44,-1,1);
    let dir=velRaw>=0?1:-1;
    let turnScale=landMode?.34+.66*Math.abs(vel)
     :giant?.55+.45*Math.abs(vel):.30+.70*Math.abs(vel);
    if(!sp.land&&!bottomTypes.includes(sp.type)){
     // glide arc: rises a touch at speed, settles as it turns; and the
     // turn itself swings a little toward the glass, like a real fish
     // coming around instead of flipping on a rail.
     const arc=(.45-Math.abs(vel))*.011;
     const loV=surfF+halfHV+.015,hiV=1-halfHV-.015;
     if(hiV>loV)v=clamp(v+arc,loV,hiV);
     f=clamp(f+(1-Math.abs(vel))*.030,fMin,fMax)}
    // tail-beat phase tied to distance travelled along the tank, so it
    // speeds up in the surge and eases in the glide/turn
    let wagPhC=phase*3+u*winCm/Math.max(16,sp.size*.55)*Math.PI*2
     +t*wagFreq(sp,mode)*.22;
    const gaitPhC=u*winCm/gaitStrideCm(sp)*Math.PI*2;
    let gaitAmpC=landMode
     ?clamp(Math.abs(vel)*pace*winCm/(sp.size*.20),0,1)
      *clamp(turnScale*1.7,0,1):0;
    if(sp.type==='bird'){ // perch / float / fly placement, above surface
     u=birdU;f=birdF;dir=birdDir;turnScale=1;gaitAmpC=0;
     v=surfF-birdAlt*sp.size/dim.h;
     wagPhC=t*9.5+phase; // wingbeat phase while flying
    }
    items.push({f,draw:()=>{
     const P=planePt(u,v,f),c=cam(P);if(c[2]<.30)return;
     const s=projC(c),pxPerCm=s[2]/100;
     const len=realLengthPx(sp.size,pxPerCm); // strict linear real size
     const half=sp.size*wRatio/200;
     const cA=cam([P[0]-axisU[0]*half*dir,P[1],P[2]-axisU[2]*half*dir]);
     const cB=cam([P[0]+axisU[0]*half*dir,P[1],P[2]+axisU[2]*half*dir]);
     const eA=cA[2]>.45?projC(cA):null,eB=cB[2]>.45?projC(cB):null;
     let bodyW=len*wRatio*turnScale,flip=dir,tilt=0;
     if(eA&&eB){const dx=eB[0]-eA[0],dy=eB[1]-eA[1];
      // Aspect guard for every species, every tank, both sides, screen
      // edges, close range and looking back: when one end of the body
      // is much nearer the camera than the other, raw endpoint
      // projection explodes the width while the height (from centre
      // distance) stays put, stretching the animal sideways into a
      // ribbon. A sprite rectangle cannot show that trapezoid, so the
      // width is capped at the true length at centre distance: the
      // body foreshortens naturally at an angle and never stretches
      // past its real length/height ratio.
      bodyW=Math.min(len*wRatio*1.12,
       Math.max(len*.10,Math.hypot(dx,dy)*turnScale));
      flip=dx<0?-1:1;
      const depthRatio=Math.max(cA[2],cB[2])/Math.max(.45,Math.min(cA[2],cB[2]));
      // heading as flip + small tilt: rotating by the full axis angle
      // put right-side tanks' fish upside down
      tilt=landMode?0:clamp(Math.atan2(dy,Math.abs(dx)),giant?-.10:-.38,giant?.10:.38)
       *(depthRatio>2.4?.4:1)}
     const bodyH=len*hRatio; // height never foreshortens away
     if(s[0]<-len||s[0]>W+len||s[1]<-len||s[1]>H+len)return;
     // contact shadow on shore/floor, fainter the higher it swims
     const floorV=landMode?surfF:1;
     const fl=proj(planePt(u,floorV,f));
     if(fl){const aboveCm=Math.max(0,(floorV-v)*dim.h);
      const shA=clamp(.34-aboveCm/520,.06,.34);
      ctx.fillStyle=`rgba(2,16,30,${shA*.45})`;
      ctx.beginPath();
      ctx.ellipse(fl[0]+bodyW*.06,fl[1],Math.max(3,bodyW*.58),
       Math.max(1.6,len*.055),0,0,7);ctx.fill();
      ctx.fillStyle=`rgba(2,16,30,${shA})`;
      ctx.beginPath();
      ctx.ellipse(fl[0],fl[1],Math.max(2,bodyW*.44),
       Math.max(1.2,len*.038),0,0,7);ctx.fill()}
     const e={sp,dir:1,ph:phase,mode,depth:f,flat:true,wagPh:wagPhC,
      gaitPh:gaitPhC,gaitAmp:gaitAmpC,gaitKind:gaitKindOf(sp),
      birdPose,wingDry:wingDryC,flapPh:wagPhC,
      flap:(sp.type==='ray'||sp.type==='turtle')?1:0};
     if(sp.type==='bird')tilt=birdTilt;
     ctx.save();ctx.translate(s[0],s[1]);
     ctx.rotate(flip*tilt);ctx.scale(flip,1);
     fishShape(e,bodyW,bodyH,t);ctx.restore();
     // ripple rings where a floating bird / swimming land animal
     // breaks the surface, lying in the surface plane
     if((sp.type==='bird'&&birdPose==='float')
      ||(sp.land&&sp.type!=='bird'&&landF<.5)){
      const sp2=proj(planePt(u,surfF,f));
      if(sp2){ctx.save();ctx.strokeStyle='rgba(255,255,255,.55)';
       ctx.lineWidth=1.3;
       for(let i=0;i<3;i++){const rp=((t*.45+i/3+phase)%1);
        ctx.globalAlpha=.55*(1-rp);ctx.beginPath();
        ctx.ellipse(sp2[0],sp2[1],bodyW*(.34+rp*.42),
         Math.max(1.2,len*(.02+rp*.03)),0,0,7);ctx.stroke()}
       ctx.restore()}}}});
   }});
  // bubbles rising through the water column only, at real 1-3cm size
  for(let k=0;k<14;k++){const h1=hash01(a.id+'b'+k),h2=hash01(a.id+'c'+k);
   const f=a.land?.64+h2*.30:.38+h2*.48;
   const rise=(t*(.05+h1*.05)+h2)%1;
   const v=surfF+(1-surfF)*(1-rise);
   if(v<surfF+.035)continue;
   // bubble streams rise from three floor vents, wobbling as they climb
   const u=[.24,.52,.80][k%3]+(h1-.5)*.055+Math.sin(t*2.1+k*2.1+rise*7)*.008;
   items.push({f,draw:()=>{const s=proj(planePt(u,v,f));if(!s)return;
    const r=Math.max(.7,(1.0+h1*1.5)*(0.75+rise*.55)*s[2]/100);
    ctx.strokeStyle='rgba(235,250,255,.60)';ctx.lineWidth=1;
    ctx.beginPath();ctx.arc(s[0],s[1],r,0,7);ctx.stroke();
    ctx.fillStyle='rgba(255,255,255,.65)';
    ctx.beginPath();ctx.arc(s[0]-r*.35,s[1]-r*.38,r*.26,0,7);ctx.fill()}})}
  // suspended particles for depth cueing
  for(let k=0;k<18;k++){const h1=hash01(a.id+'p'+k),h2=hash01(a.id+'q'+k);
   const f=.18+h2*.76,u=(h1+t*.004*(k%2?1:-1)+1)%1;
   const v=surfF+.06+h2*(1-surfF-.12);
   items.push({f,draw:()=>{const s=proj(planePt(u,v,f));if(!s)return;
    ctx.fillStyle='rgba(255,255,255,.20)';
    ctx.beginPath();ctx.arc(s[0],s[1],Math.max(.6,s[2]*.004),0,7);ctx.fill()}})}
  items.sort((x,y)=>x.f-y.f); // back to glass
  let hazeStage=0;
  items.forEach(it=>{
   // water haze veils BETWEEN depth groups: back animals sit in deeper
   // water, near-glass animals stay crisp -- the volume reads in layers
   while(hazeStage<3&&it.f>[.42,.62,.82][hazeStage]){hazeStage++;
    ctx.fillStyle=a.id==='deep'?'rgba(6,30,66,.11)':'rgba(30,110,175,.085)';
    ctx.fillRect(gb.x0,gb.y0,gb.x1-gb.x0,gb.y1-gb.y0)}
   it.draw()});
  // foreground rock / kelp / ice right behind the glass (most parallax)
  [.035,.965].forEach((u,k)=>{const s=proj(planePt(u,1,.97));if(!s)return;
   const ice=a.id==='arctic'||a.id==='antarctic';
   ctx.fillStyle=ice?'rgba(226,244,252,.88)':'rgba(4,26,40,.58)';
   ctx.beginPath();ctx.ellipse(s[0],s[1],.40*s[2],(ice?.34:.52)*s[2],0,Math.PI,0);ctx.fill();
   if(!ice&&a.id!=='deep'){ctx.strokeStyle='rgba(4,26,40,.52)';ctx.lineCap='round';
    // kelp stays below the surface even in the shallower land exhibits
    const kelpH=Math.min(1.25,(1-surfF)*(dim.h/100)*.82);
    for(let j=0;j<4;j++){ctx.lineWidth=Math.max(1.6,.035*s[2]);
     const bx=s[0]+(j-1.5)*.13*s[2];
     ctx.beginPath();ctx.moveTo(bx,s[1]);
     ctx.quadraticCurveTo(bx+Math.sin(t*1.3+j+k*3)*.05*s[2],s[1]-kelpH*.64*s[2],
      bx+Math.sin(t*1.1+j*2)*.08*s[2],s[1]-kelpH*s[2]);ctx.stroke()}}});
  // glass sheen + reflected ceiling lights, sweeping as you walk / look
  const sheenX=W*(.30+((pos-AREA_POS[i])*.35-yawE*.55));
  const sg=ctx.createLinearGradient(sheenX,0,sheenX+W*.32,H);
  sg.addColorStop(0,'rgba(255,255,255,0)');sg.addColorStop(.42,'rgba(255,255,255,.13)');
  sg.addColorStop(.60,'rgba(255,255,255,.03)');sg.addColorStop(.80,'rgba(255,255,255,.07)');
  sg.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle=sg;ctx.fillRect(gb.x0,gb.y0,gb.x1-gb.x0,gb.y1-gb.y0);
  ctx.strokeStyle='rgba(255,240,205,.20)';ctx.lineCap='round';
  [.16,.30].forEach((fv,k)=>{const y0=lerp(gb.y0,gb.y1,fv);
   ctx.lineWidth=3-k;ctx.beginPath();
   ctx.moveTo(gb.x0+(gb.x1-gb.x0)*(.18+k*.14)-yawE*W*.10,y0);
   ctx.lineTo(gb.x0+(gb.x1-gb.x0)*(.52+k*.14)-yawE*W*.10,y0-(gb.y1-gb.y0)*.05);
   ctx.stroke()});
  // Reflection bands lying IN the glass plane (they foreshorten with it),
  // silicone panel joints on wide panes, and faint visitor reflections.
  const reflU=clamp(.30+((pos-AREA_POS[i])*.16-yawE*.22),.04,.72);
  poly([glassPt(reflU,1),glassPt(reflU+.10,0),glassPt(reflU+.19,0),glassPt(reflU+.09,1)],
   'rgba(235,250,255,.075)');
  poly([glassPt(reflU+.24,1),glassPt(reflU+.31,0),glassPt(reflU+.35,0),glassPt(reflU+.28,1)],
   'rgba(235,250,255,.045)');
  if(halfLen>1.9)[.34,.67].forEach(u=>{
   line3(glassPt(u,.012),glassPt(u,.988),'rgba(8,34,52,.52)',2.2);
   line3(glassPt(u+.004,.012),glassPt(u+.004,.988),'rgba(220,248,255,.34)',1)});
  if(hallDetail){
   ctx.fillStyle='rgba(235,250,255,.16)';
   for(let k=0;k<16;k++){const h1=hash01(a.id+'drop'+k),h2=hash01(a.id+'dropy'+k);
    const s=proj(glassPt(.04+h1*.92,.72+h2*.25));if(!s)continue;
    ctx.beginPath();ctx.ellipse(s[0],s[1],Math.max(.7,.008*s[2]),
     Math.max(1,.014*s[2]),0,0,7);ctx.fill()}
   // soft reflected heads/shoulders, kept very faint so fish stay readable
   ctx.fillStyle='rgba(225,242,250,.055)';
   [.24,.68].forEach((u,k)=>{const s=proj(glassPt(u,.94));if(!s)return;
    ctx.beginPath();ctx.arc(s[0],s[1]-.52*s[2],.105*s[2],0,7);ctx.fill();
    ctx.beginPath();ctx.ellipse(s[0],s[1]-.10*s[2],.20*s[2],.34*s[2],0,Math.PI,0);ctx.fill()})}
  ctx.restore();
  // thick glass edge, brass frame, sill ledge, wall reveal shadow
  const frameW=p=>Math.max(2.2,.055*p);
  [[glassPt(0,0),glassPt(1,0)],[glassPt(1,0),glassPt(1,1)],
   [glassPt(1,1),glassPt(0,1)],[glassPt(0,1),glassPt(0,0)]].forEach(([A,B])=>{
   const sA=proj(A),sB=proj(B);if(!sA||!sB)return;
   line3(A,B,'rgba(4,18,32,.97)',frameW((sA[2]+sB[2])/2));
   line3(A,B,'rgba(201,163,92,.92)',Math.max(1.1,.016*(sA[2]+sB[2])/2))});
  line3(glassPt(.012,0),glassPt(.012,1),'rgba(150,230,250,.85)',3.2);
  line3(glassPt(.035,0),glassPt(.035,1),'rgba(255,255,255,.45)',1.6);
  // inner rubber gasket + aqua glass thickness on every edge
  [[glassPt(.018,.018),glassPt(.982,.018)],[glassPt(.982,.018),glassPt(.982,.982)],
   [glassPt(.982,.982),glassPt(.018,.982)],[glassPt(.018,.982),glassPt(.018,.018)]]
   .forEach(([A,B])=>line3(A,B,'rgba(5,28,42,.78)',2.4));
  [[glassPt(.030,.030),glassPt(.970,.030)],[glassPt(.970,.030),glassPt(.970,.970)],
   [glassPt(.970,.970),glassPt(.030,.970)],[glassPt(.030,.970),glassPt(.030,.030)]]
   .forEach(([A,B])=>line3(A,B,'rgba(150,230,250,.42)',1.4));
  // frame clamps/bolts along the top and bottom rails
  for(let k=0;k<=6;k++){const u=.04+k*.153;
   [glassPt(u,.006),glassPt(u,.994)].forEach(P=>{const s=proj(P);if(!s)return;
    ctx.fillStyle='rgba(232,207,150,.92)';ctx.beginPath();
    ctx.arc(s[0],s[1],Math.max(1.3,.014*s[2]),0,7);ctx.fill();
    ctx.fillStyle='rgba(255,255,255,.65)';ctx.beginPath();
    ctx.arc(s[0]-1,s[1]-1,Math.max(.7,.006*s[2]),0,7);ctx.fill()})}
  const sillA=glassPt(0,1),sillB=glassPt(1,1);
  // stone sill: top surface catching tank light, front face, shadow under
  poly([[sillA[0]-side*.24,sillA[1]-.035,sillA[2]],[sillB[0]-side*.24,sillB[1]-.035,sillB[2]],
        [sillB[0],sillB[1]-.035,sillB[2]],[sillA[0],sillA[1]-.035,sillA[2]]],
   'rgba(120,190,225,.42)');
  poly([[sillA[0]-side*.20,sillA[1]-.04,sillA[2]],[sillB[0]-side*.20,sillB[1]-.04,sillB[2]],
        [sillB[0],sillB[1]-.16,sillB[2]],[sillA[0],sillA[1]-.16,sillA[2]]],
   '#16405f','rgba(232,207,150,.55)',1.6);
  line3([sillA[0]-side*.21,sillA[1]-.17,sillA[2]],
        [sillB[0]-side*.21,sillB[1]-.17,sillB[2]],'rgba(0,8,18,.62)',2.2);
  // double handrail in front of the tank: timber top, steel lower rail,
  // posts with floor flanges, end returns and a soft floor shadow
  line3([side*1.55,fy+.012,zc-halfLen-.02],[side*1.55,fy+.012,zc+halfLen+.02],
   'rgba(0,8,18,.42)',3);
  line3([side*1.55,fy+.925,zc-halfLen-.08],[side*1.55,fy+.925,zc+halfLen+.08],
   'rgba(0,8,18,.58)',4.6);
  line3([side*1.55,fy+.98,zc-halfLen-.08],[side*1.55,fy+.98,zc+halfLen+.08],
   'rgba(154,104,58,.98)',4.2);
  line3([side*1.55,fy+1.012,zc-halfLen-.08],[side*1.55,fy+1.012,zc+halfLen+.08],
   'rgba(255,240,205,.82)',1.4);
  line3([side*1.55,fy+.62,zc-halfLen-.04],[side*1.55,fy+.62,zc+halfLen+.04],
   'rgba(190,215,232,.72)',2.2);
  [-halfLen+.25,0,halfLen-.25].forEach(dz=>{
   line3([side*1.55,fy,zc+dz],[side*1.55,fy+.98,zc+dz],
    'rgba(120,150,170,.92)',2.8);
   line3([side*1.535,fy+.05,zc+dz],[side*1.535,fy+.94,zc+dz],
    'rgba(235,250,255,.55)',1);
   const bp=proj([side*1.55,fy+.012,zc+dz]);
   if(bp){ctx.fillStyle='rgba(24,48,64,.96)';ctx.beginPath();
    ctx.ellipse(bp[0],bp[1],.085*bp[2],.026*bp[2],0,0,7);ctx.fill();
    ctx.strokeStyle='rgba(201,163,92,.55)';ctx.lineWidth=1;ctx.stroke()}});
  [-halfLen-.08,halfLen+.08].forEach(dz=>{
   line3([side*1.55,fy+.98,zc+dz],[side*1.78,fy+.98,zc+dz],
    'rgba(154,104,58,.94)',3.6);
   line3([side*1.78,fy+.98,zc+dz],[side*1.78,fy+.84,zc+dz],
    'rgba(154,104,58,.88)',3)});
  // name plate on the wall beside the window (whichever side has room)
  const plateZ=zc+halfLen+.42<z1-.15?zc+halfLen+.42:zc-halfLen-.42;
  const plate=proj([side*2.45,fy+1.02,plateZ]);
  if(plate&&plate[2]>42){const pw2=Math.min(W*.72,1.55*plate[2]),ph=Math.max(30,.42*plate[2]);
   ctx.save();ctx.textAlign='center';
   ctx.fillStyle='rgba(0,8,18,.58)';rr(plate[0]-pw2/2+3,plate[1]-ph/2+5,pw2,ph,9);ctx.fill();
   const pg3=ctx.createLinearGradient(plate[0],plate[1]-ph/2,plate[0],plate[1]+ph/2);
   pg3.addColorStop(0,'#123650');pg3.addColorStop(.55,'#071f34');pg3.addColorStop(1,'#041525');
   ctx.fillStyle=pg3;rr(plate[0]-pw2/2,plate[1]-ph/2,pw2,ph,9);ctx.fill();
   ctx.strokeStyle='rgba(201,163,92,.92)';ctx.lineWidth=1.5;ctx.stroke();
   ctx.strokeStyle='rgba(255,240,205,.28)';ctx.lineWidth=1;
   rr(plate[0]-pw2/2+4,plate[1]-ph/2+4,pw2-8,ph-8,7);ctx.stroke();
   ctx.save();rr(plate[0]-pw2/2,plate[1]-ph/2,pw2,ph,9);ctx.clip();
   ctx.fillStyle='rgba(220,244,255,.07)';ctx.beginPath();
   ctx.moveTo(plate[0]-pw2*.38,plate[1]+ph/2);ctx.lineTo(plate[0]-pw2*.05,plate[1]-ph/2);
   ctx.lineTo(plate[0]+pw2*.14,plate[1]-ph/2);ctx.lineTo(plate[0]-pw2*.19,plate[1]+ph/2);
   ctx.closePath();ctx.fill();ctx.restore();
   ctx.fillStyle='rgba(232,207,150,.92)';
   [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([sx,sy])=>{ctx.beginPath();
    ctx.arc(plate[0]+sx*(pw2/2-8),plate[1]+sy*(ph/2-7),1.6,0,7);ctx.fill()});
   ctx.fillStyle='#fdf6e3';
   fittedText(a.name+(a.id==='pacific'?' ・ ショープール':''),plate[0],plate[1]+2,
    pw2-20,Math.max(11,Math.min(20,.20*plate[2])),'600',
    '"Hiragino Mincho ProN","Yu Mincho",serif');
   ctx.fillStyle='#e8cf96';
   fittedText(a.desc,plate[0],plate[1]+ph*.32,pw2-20,
    Math.max(9,Math.min(12,.12*plate[2])),'400');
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
 // ===== 売店: a real gift shop at the very end of the route =====
 // After the Arctic tank the corridor opens into a walk-in shop:
 // storefront arch + glass, warm wood floor, wall shelves, a central
 // display island, postcard rack and a register counter. Only four
 // manpuku plushies are displayed (island hero, two back-shelf, one side).
 if(zone.id==='D'){
  const az=SHOP_ARCH_Z,bz=39.68;
  const box=(x0,x1,y0,y1,z0,z1,front,side,top)=>{
   const faces=[
    {pts:[[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0]],c:front},
    {pts:[[x1,y0,z1],[x0,y0,z1],[x0,y1,z1],[x1,y1,z1]],c:side},
    {pts:[[x0,y0,z1],[x0,y0,z0],[x0,y1,z0],[x0,y1,z1]],c:side},
    {pts:[[x1,y0,z0],[x1,y0,z1],[x1,y1,z1],[x1,y1,z0]],c:side},
    {pts:[[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]],c:top},
    {pts:[[x0,y0,z1],[x1,y0,z1],[x1,y0,z0],[x0,y0,z0]],c:side}];
   faces.map(f=>{const c=f.pts.reduce((a,q)=>[a[0]+q[0]/4,a[1]+q[1]/4,a[2]+q[2]/4],[0,0,0]);
     return{...f,d:Math.hypot(c[0]-camX,c[1]-eyeY,c[2]-camZ)}})
    .sort((a,b)=>b.d-a.d).forEach(f=>poly(f.pts,f.c,'rgba(70,45,20,.28)',1))};
  const shopImgs={};
  const shopImg=src=>{if(!shopImgs[src]){const i=new Image();
    i.decoding='async';i.src=src;shopImgs[src]=i}return shopImgs[src]};
  const productSprite=(src,x,y,z,hgt,price)=>{
   const base=proj([x,y,z]);if(!base)return;
   const img=shopImg(src),ph=hgt*base[2];
   ctx.save();ctx.fillStyle='rgba(35,20,8,.38)';ctx.beginPath();
   ctx.ellipse(base[0],base[1],ph*.34,ph*.055,0,0,7);ctx.fill();
   if(img&&img.complete&&img.naturalWidth){
    const pw=ph*img.naturalWidth/img.naturalHeight;
    ctx.drawImage(img,base[0]-pw/2,base[1]-ph,pw,ph);
    // small cream price tag at the feet
    ctx.fillStyle='#fff6df';ctx.strokeStyle='rgba(150,110,55,.8)';ctx.lineWidth=1;
    const th=Math.max(11,ph*.15);
    ctx.font='700 '+Math.max(8,th*.52)+'px sans-serif';
    const tw=Math.max(26,ph*.30,ctx.measureText(price).width+10);
    rr(base[0]+pw*.20,base[1]-th*.72,tw,th,3);ctx.fill();ctx.stroke();
    if(tw>30){ctx.fillStyle='#6b4a18';ctx.textAlign='center';
     fittedText(price,base[0]+pw*.20+tw/2,base[1]-th*.72+th*.72,tw-8,
      Math.max(8,th*.52))}}
   ctx.restore()};
  const plush=(x,y,z,hgt)=>productSprite(
   'assets/sprites/manpuku-orca.webp?v=28',x,y,z,hgt,'1,980');
  const shelfLabel=(x,y,z,text)=>{
   const c=proj([x,y,z]);if(!c||c[2]<48)return;
   ctx.save();ctx.textAlign='center';
   const lh=Math.max(15,.20*c[2]);
   const baseFs=Math.max(8,Math.min(13,lh*.62));
   ctx.font='700 '+baseFs+'px sans-serif';
   const lw=Math.min(252,Math.max(54,ctx.measureText(text).width+18));
   ctx.fillStyle='rgba(255,246,223,.96)';rr(c[0]-lw/2,c[1]-lh/2,lw,lh,4);ctx.fill();
   ctx.strokeStyle='rgba(150,110,55,.85)';ctx.lineWidth=1;ctx.stroke();
   ctx.fillStyle='#6b4a18';
   fittedText(text,c[0],c[1]+lh*.23,lw-14,baseFs);ctx.restore()};
  const giftBox=(x,y,z,w,h,d,c1,c2)=>box(x-w/2,x+w/2,y,y+h,z-d/2,z+d/2,c1,c2,c1);
  const paperBag=(x,y,z,w,h,d)=>{
   box(x-w/2,x+w/2,y,y+h,z-d/2,z+d/2,'#e8dcc2','#cbb98f','#f4ead2');
   line3([x-w*.28,y+h,z-d/2-.012],[x-w*.28,y+h+.10,z-d/2-.012],'rgba(110,80,40,.75)',1.6);
   line3([x+w*.28,y+h,z-d/2-.012],[x+w*.28,y+h+.10,z-d/2-.012],'rgba(110,80,40,.75)',1.6);
   line3([x-w*.28,y+h+.10,z-d/2-.012],[x+w*.28,y+h+.10,z-d/2-.012],'rgba(110,80,40,.75)',1.6)};
  // warm interior shell over the blue hall: floor, side walls, back wall
  poly([[-wallX,fy+.012,az],[wallX,fy+.012,az],[wallX,fy+.012,bz],[-wallX,fy+.012,bz]],
   'rgba(146,104,62,.97)');
  for(let x=-2.2;x<=2.21;x+=.44)line3([x,fy+.016,az],[x,fy+.016,bz],'rgba(90,58,28,.42)',1.2);
  for(let z=az+.7;z<bz;z+=.7)line3([-wallX,fy+.016,z],[wallX,fy+.016,z],'rgba(90,58,28,.26)',1);
  [-1,1].forEach(side=>poly([[side*(wallX-.015),fy,az],[side*(wallX-.015),fy,bz],
   [side*(wallX-.015),ceilY,bz],[side*(wallX-.015),ceilY,az]],
   side<0?'rgba(238,226,205,.96)':'rgba(232,216,190,.96)'));
  poly([[-wallX,fy,bz],[wallX,fy,bz],[wallX,ceilY,bz],[-wallX,ceilY,bz]],
   'rgba(226,208,178,.97)');
  // back-wall shelf unit (two plushies only; the rest is boxed goods)
  box(-2.30,2.30,fy+.34,fy+2.78,bz-.16,bz,'#5a3d22','#4a3018','#6b4a2a');
  poly([[-2.16,fy+.48,bz-.17],[2.16,fy+.48,bz-.17],[2.16,fy+2.64,bz-.17],[-2.16,fy+2.64,bz-.17]],
   'rgba(250,240,218,.96)');
  [.58,1.24,1.90].forEach(hy=>box(-2.18,2.18,fy+hy,fy+hy+.055,bz-.52,bz-.15,
   '#7a5632','#654626','#8a653c'));
  productSprite('assets/shop/motto-manpuku.webp?v=40',
   -1.45,fy+1.955,bz-.34,.54,'3,300');
  shelfLabel(-1.45,fy+1.90,bz-.55,'も〜っと満腹シャチ 3,300');
  plush(1.42,fy+1.295,bz-.34,.46);
  productSprite('assets/shop/magellan-penguin.webp?v=40',
   -.55,fy+1.955,bz-.34,.46,'2,240');
  shelfLabel(-.55,fy+1.90,bz-.55,'ふわふわマゼランペンギン 2,240');
  productSprite('assets/shop/orcy-plush.webp?v=40',
   .18,fy+1.955,bz-.34,.46,'2,450');
  shelfLabel(.18,fy+1.90,bz-.55,'オルくんぬいぐるみ 2,450');
  paperBag(.82,fy+1.955,bz-.34,.30,.42,.20);
  productSprite('assets/shop/seal-plush.webp?v=40',
   -1.72,fy+1.295,bz-.34,.34,'2,640');
  shelfLabel(-1.72,fy+1.24,bz-.55,'ゴマフアザラシ 2,640');
  productSprite('assets/shop/dolphin-plush.webp?v=40',
   -.92,fy+1.295,bz-.34,.36,'2,420');
  shelfLabel(-.92,fy+1.24,bz-.55,'バンドウイルカ 2,420');
  giftBox(-.18,fy+1.295,bz-.34,.34,.26,.26,'#7a5a9e','#654a86');
  paperBag(.58,fy+1.295,bz-.34,.28,.40,.19);
  [-1.75,-1.05,-.35,.35,1.05,1.75].forEach((x,k)=>
   giftBox(x,fy+.635,bz-.34,.46,.38,.30,
    ['#315a7a','#b84a5e','#2e7d6b','#d9a441','#7a5a9e','#4a7a9e'][k],
    ['#274a66','#9c3c4e','#256857','#bd8a32','#654a86','#3c6886'][k]));
  // left wall shelves (one plushie + bags/boxes)
  box(-2.60,-2.16,fy+.42,fy+2.30,36.95,39.25,'#5a3d22','#4a3018','#6b4a2a');
  poly([[-2.17,fy+.56,37.08],[-2.17,fy+.56,39.12],[-2.17,fy+2.16,39.12],[-2.17,fy+2.16,37.08]],
   'rgba(250,240,218,.95)');
  [.66,1.28,1.90].forEach(hy=>box(-2.58,-2.13,fy+hy,fy+hy+.05,37.05,39.15,
   '#7a5632','#654626','#8a653c'));
  plush(-2.36,fy+1.335,38.05,.42);
  paperBag(-2.36,fy+1.335,37.42,.30,.40,.24);
  giftBox(-2.36,fy+1.335,38.72,.34,.34,.36,'#315a7a','#274a66');
  giftBox(-2.36,fy+1.955,37.55,.36,.30,.42,'#b84a5e','#9c3c4e');
  paperBag(-2.36,fy+1.955,38.25,.28,.38,.24);
  giftBox(-2.36,fy+1.955,38.85,.32,.28,.34,'#2e7d6b','#256857');
  [37.45,38.05,38.65].forEach((z,k)=>
   giftBox(-2.36,fy+.715,z,.36,.36,.40,
    ['#d9a441','#7a5a9e','#4a7a9e'][k],['#bd8a32','#654a86','#3c6886'][k]));
  // right wall: postcard rack + hanging tote bags
  box(2.34,2.60,fy+.72,fy+2.05,36.95,38.05,'#6b4a2a','#573a20','#7a5632');
  for(let r=0;r<4;r++)for(let c=0;c<3;c++){
   const z=37.12+c*.30,y=fy+.88+r*.30;
   poly([[2.325,y,z],[2.325,y,z+.22],[2.325,y+.22,z+.22],[2.325,y+.22,z]],
    ['#bfe3f2','#f6d9a8','#f2c4ce','#cde8d8'][(r+c)%4],'rgba(120,90,50,.45)',1)}
  shelfLabel(2.30,fy+2.16,37.55,'オルカサブレ 680');
  shelfLabel(2.30,fy+1.16,38.45,'ムキムキシャチ 770');
  [38.28,38.62].forEach((z,k)=>{
   poly([[2.48,fy+1.28,z],[2.48,fy+1.28,z+.26],[2.48,fy+1.78,z+.26],[2.48,fy+1.78,z]],
    k?'#e8e2d2':'#315a7a','rgba(90,70,40,.5)',1.2);
   line3([2.47,fy+1.78,z+.04],[2.47,fy+2.02,z+.13],'rgba(90,70,40,.8)',2);
   line3([2.47,fy+1.78,z+.22],[2.47,fy+2.02,z+.13],'rgba(90,70,40,.8)',2)});
  // register counter (right, near the back)
  box(1.52,2.58,fy,fy+1.00,38.38,39.52,'#4e3820','#3e2c18','#6b4a2a');
  box(1.46,2.62,fy+1.00,fy+1.07,38.32,39.58,'#8a653c','#75522e','#a37a48');
  [.52,.78].forEach(hy=>line3([1.505,fy+hy,38.46],[1.505,fy+hy,39.44],
   'rgba(232,207,150,.42)',1.6));
  box(1.86,2.30,fy+1.07,fy+1.20,39.02,39.34,'#22262c','#191d22','#2c3138');
  poly([[1.88,fy+1.20,39.05],[2.28,fy+1.20,39.05],[2.28,fy+1.58,39.16],[1.88,fy+1.58,39.16]],
   'rgba(24,34,44,.98)','rgba(201,163,92,.55)',1.4);
  poly([[1.93,fy+1.25,39.045],[2.23,fy+1.25,39.045],[2.23,fy+1.52,39.135],[1.93,fy+1.52,39.135]],
   'rgba(150,220,240,.88)');
  const reg=proj([2.08,fy+1.38,39.02]);
  if(reg&&reg[2]>42){ctx.save();ctx.textAlign='center';ctx.fillStyle='#0d2a3c';
   fittedText(shopProduct(shopSel).price.toLocaleString(),reg[0],reg[1],
    .25*reg[2],Math.max(9,.16*reg[2]),'800');ctx.restore()}
  paperBag(1.78,fy+1.07,38.72,.30,.42,.22);
  giftBox(2.34,fy+1.07,38.70,.34,.26,.30,'#b84a5e','#9c3c4e');
  // central display island with the hero plushie
  box(-SHOP_ISLAND.x,SHOP_ISLAND.x,fy,fy+.82,SHOP_ISLAND.z0,SHOP_ISLAND.z1,
   '#5a3d22','#4a3018','#6b4a2a');
  box(-1.03,1.03,fy+.82,fy+.89,SHOP_ISLAND.z0-.07,SHOP_ISLAND.z1+.07,
   '#8a653c','#75522e','#a37a48');
  [.30,.56].forEach(hy=>line3([-.88,fy+hy,SHOP_ISLAND.z0-.012],
   [.88,fy+hy,SHOP_ISLAND.z0-.012],'rgba(232,207,150,.38)',1.5));
  plush(0,fy+.89,38.05,.54);
  const jc=proj([-.68,fy+1.22,38.02]);
  if(jc)drawGlow(jc[0],jc[1],.55*jc[2],1.15);
  productSprite('assets/shop/orca-sable.webp?v=40',
   -.68,fy+.89,38.02,.42,'680');
  shelfLabel(-.68,fy+.84,37.72,'オルカサブレ 6枚入 680');
  productSprite('assets/shop/manpuku-mini-chain.webp?v=40',
   .68,fy+.89,38.02,.38,'1,400');
  shelfLabel(.68,fy+.84,37.72,'満腹シャチミニ 1,400');

  const plaque=proj([0,fy+.60,SHOP_ISLAND.z0-.03]);
  if(plaque&&plaque[2]>30){ctx.save();ctx.textAlign='center';
   const pw2=Math.min(210,.92*plaque[2]),ph2=Math.max(24,.24*plaque[2]);
   ctx.fillStyle='rgba(20,36,52,.96)';rr(plaque[0]-pw2/2,plaque[1]-ph2/2,pw2,ph2,8);ctx.fill();
   ctx.strokeStyle='rgba(232,207,150,.85)';ctx.lineWidth=1.4;ctx.stroke();
   const selP=shopProduct(shopSel);
   const plaqueTxt=selP.name.replace('ぬいぐるみ','')+' '+selP.price.toLocaleString();
   ctx.fillStyle='#fdf6e3';
   fittedText(plaqueTxt,plaque[0],plaque[1]+.05*plaque[2],pw2-18,
    Math.max(10,.145*plaque[2]));ctx.restore()}
  const buyAge=t-shopBuyAt;
  if(buyAge>=0&&buyAge<1.6){const hc=proj([0,fy+1.28,38.05]);
   if(hc)for(let i=0;i<12;i++){const a=i/12*Math.PI*2,
     d=buyAge*(42+(i%4)*20),hx=hc[0]+Math.cos(a)*d,
     hy=hc[1]+Math.sin(a)*d*.55-buyAge*38,hs=6+(i%3)*3;
    ctx.save();ctx.globalAlpha=Math.max(0,1-buyAge/1.6);
    ctx.fillStyle='#ff8fab';ctx.beginPath();ctx.moveTo(hx,hy+hs*.9);
    ctx.bezierCurveTo(hx-hs*1.3,hy,hx-hs*.7,hy-hs*1.1,hx,hy-hs*.35);
    ctx.bezierCurveTo(hx+hs*.7,hy-hs*1.1,hx+hs*1.3,hy,hx,hy+hs*.9);
    ctx.fill();ctx.restore()}}
  // pendant lights over the island and counter
  [[0,37.15],[0,38.05],[0,38.95],[2.0,38.95]].forEach(([x,z])=>{
   line3([x,ceilY,z],[x,fy+3.28,z],'rgba(60,45,25,.85)',2);
   const lp=proj([x,fy+3.18,z]);
   if(lp){drawGlow(lp[0],lp[1],.72*lp[2],.95);
    ctx.save();ctx.fillStyle='#3a2c18';ctx.beginPath();
    ctx.moveTo(lp[0]-.17*lp[2],lp[1]);ctx.lineTo(lp[0]+.17*lp[2],lp[1]);
    ctx.lineTo(lp[0]+.07*lp[2],lp[1]-.20*lp[2]);ctx.lineTo(lp[0]-.07*lp[2],lp[1]-.20*lp[2]);
    ctx.closePath();ctx.fill();ctx.fillStyle='#ffe9b8';ctx.beginPath();
    ctx.ellipse(lp[0],lp[1]+1,.15*lp[2],.035*lp[2],0,0,7);ctx.fill();ctx.restore()}});
  // storefront: piers, glass side panels, header and sign (drawn last of
  // the shop so the opening frames the interior as you approach)
  [-1,1].forEach(side=>{
   box(Math.min(side*1.72,side*wallX),Math.max(side*1.72,side*wallX),
    fy,fy+.42,az-.10,az+.12,'#4e3820','#3e2c18','#6b4a2a');
   poly([[side*1.74,fy+.42,az],[side*2.62,fy+.42,az],
         [side*2.62,fy+3.02,az],[side*1.74,fy+3.02,az]],
    'rgba(190,228,250,.16)','rgba(201,163,92,.75)',2);
   poly([[side*1.86,fy+.55,az-.015],[side*2.18,fy+.55,az-.015],
         [side*2.48,fy+2.90,az-.015],[side*2.16,fy+2.90,az-.015]],
    'rgba(255,255,255,.13)');
   line3([side*2.18,fy+.42,az-.01],[side*2.18,fy+3.02,az-.01],
    'rgba(201,163,92,.65)',2.2);
   box(Math.min(side*1.66,side*1.80),Math.max(side*1.66,side*1.80),
    fy,fy+3.10,az-.12,az+.14,'#5a3d22','#4a3018','#6b4a2a')});
  box(-wallX,wallX,fy+3.02,ceilY,az-.12,az+.14,'#4e3820','#3e2c18','#6b4a2a');
  line3([-1.72,fy+3.00,az-.13],[1.72,fy+3.00,az-.13],'rgba(255,226,160,.95)',3);
  const sign=proj([0,fy+3.42,az-.14]);
  if(sign&&sign[2]>24){ctx.save();ctx.textAlign='center';
   const sw2=Math.min(300,1.55*sign[2]),sh2=Math.max(34,.52*sign[2]);
   ctx.fillStyle='rgba(24,42,60,.97)';rr(sign[0]-sw2/2,sign[1]-sh2/2,sw2,sh2,10);ctx.fill();
   ctx.strokeStyle='rgba(232,207,150,.95)';ctx.lineWidth=2;ctx.stroke();
   ctx.fillStyle='#fdf6e3';
   fittedText('売　店',sign[0],sign[1]+.12*sign[2],sw2-24,.34*sign[2],
    '700','"Hiragino Mincho ProN","Yu Mincho",serif');ctx.restore()}
  if(pos<SHOP_ENTER_POS){
   const opening=[[-1.72,fy,az],[1.72,fy,az],[1.72,fy+3.02,az],[-1.72,fy+3.02,az]];
   const os=clipCam(opening).map(projC);
   if(os.length>=3)shopQuads.push({pts:os.map(q=>[q[0],q[1]])})}

  // ===== シャチが見えるレストラン: orca-view restaurant opposite the Antarctic tank =====
  // Alcove through the RIGHT wall (tank is on the left): warm wood
  // floor, counter with cake
  // display and menu board, two round tables with chairs (the near
  // chair is sittable, facing the penguins), pendant lights, a manpuku
  // plush on the counter. From the corridor the interior is clipped to
  // the opening so the back wall never paints over the hall wall; from
  // inside, the opening is a real hole and the tank shows through it.
  {
   const cOpen=[[2.65,fy,REST.open0],[2.65,fy,REST.open1],
                [2.65,fy+3.05,REST.open1],[2.65,fy+3.05,REST.open0]];
   const cOs=clipCam(cOpen).map(projC);
   const fromCorridor=camX<2.55;
   ctx.save();
   if(fromCorridor&&cOs.length>=3){ctx.beginPath();
    cOs.forEach((q,i)=>i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]));
    ctx.closePath();ctx.clip()}
   // shell: wood floor, warm walls, ceiling
   poly([[REST.x0,fy+.012,REST.z0],[REST.x1,fy+.012,REST.z0],
         [REST.x1,fy+.012,REST.z1],[REST.x0,fy+.012,REST.z1]],'rgba(158,116,72,.98)');
   for(let x=2.9;x<5.35;x+=.42)
    line3([x,fy+.016,REST.z0],[x,fy+.016,REST.z1],'rgba(96,64,32,.40)',1.1);
   poly([[REST.x1,fy,REST.z0],[REST.x1,fy,REST.z1],
         [REST.x1,fy+3.30,REST.z1],[REST.x1,fy+3.30,REST.z0]],'rgba(240,228,206,.98)');
   [REST.z0,REST.z1].forEach(zz=>poly(
    [[REST.x0,fy,zz],[REST.x1,fy,zz],[REST.x1,fy+3.30,zz],[REST.x0,fy+3.30,zz]],
    'rgba(232,216,190,.98)'));
   poly([[REST.x0,fy+3.30,REST.z0],[REST.x1,fy+3.30,REST.z0],
         [REST.x1,fy+3.30,REST.z1],[REST.x0,fy+3.30,REST.z1]],'rgba(250,244,230,.98)');
   // wainscot + picture rail on the back wall
   poly([[REST.x1-.02,fy,REST.z0],[REST.x1-.02,fy,REST.z1],
         [REST.x1-.02,fy+.92,REST.z1],[REST.x1-.02,fy+.92,REST.z0]],'rgba(122,86,50,.95)');
   line3([REST.x1-.03,fy+.94,REST.z0],[REST.x1-.03,fy+.94,REST.z1],'rgba(201,163,92,.8)',2.2);
   // big orca tank window in the back wall: an orca swims past the
   // tables while you eat (the whole point of this restaurant)
   {const tq=[[REST.x1-.03,fy+1.18,30.95],[REST.x1-.03,fy+1.18,34.45],
              [REST.x1-.03,fy+3.18,34.45],[REST.x1-.03,fy+3.18,30.95]];
    const ts=clipCam(tq).map(projC);
    if(ts.length>=3){ctx.save();ctx.beginPath();
     ts.forEach((q,i)=>i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]));
     ctx.closePath();ctx.clip();
     const top=Math.min(...ts.map(q=>q[1])),bot=Math.max(...ts.map(q=>q[1]));
     const gr=ctx.createLinearGradient(0,top,0,bot);
     gr.addColorStop(0,'#2e9ec9');gr.addColorStop(.55,'#146a96');gr.addColorStop(1,'#0a4468');
     ctx.fillStyle=gr;ctx.fillRect(0,top,W,bot-top);
     for(let i=0;i<5;i++){const rz=31.3+i*.72; // light rays + bubbles
      line3([REST.x1-.05,fy+3.18,rz],[REST.x1-.05,fy+1.18,rz+.55],
       'rgba(200,240,255,.20)',5);
      for(let j=0;j<3;j++){const bf=((t*.14+i*.23+j*.31)%1);
       const bc=proj([REST.x1-.06,fy+1.3+bf*1.7,rz+.2]);
       if(bc){ctx.strokeStyle='rgba(225,248,255,.7)';ctx.lineWidth=1.1;
        ctx.beginPath();ctx.arc(bc[0],bc[1],Math.max(1.2,(.016+bf*.02)*bc[2]),0,7);ctx.stroke()}}}
     // sand floor, rocks and surface line inside the tank window
     poly([[REST.x1-.07,fy+1.18,30.95],[REST.x1-.07,fy+1.18,34.45],
           [REST.x1-.07,fy+1.42,34.45],[REST.x1-.07,fy+1.42,30.95]],
      'rgba(216,199,160,.95)');
     [[31.5,.30],[33.9,.38]].forEach(([rz,rh])=>{
      const rc=proj([REST.x1-.07,fy+1.42,rz]);if(!rc)return;
      ctx.fillStyle='rgba(70,84,92,.95)';ctx.beginPath();
      ctx.ellipse(rc[0],rc[1],rh*rc[2],rh*.45*rc[2],0,Math.PI,0);ctx.fill()});
     line3([REST.x1-.06,fy+3.02,30.95],[REST.x1-.06,fy+3.02,34.45],
      'rgba(230,250,255,.65)',2.2);
     // one orca only in the restaurant tank window
     const of=.5+.36*Math.sin(t*.13),oz=lerp(31.75,33.65,of);
     const oc2=proj([REST.x1-.08,fy+2.30+Math.sin(t*.7)*.10,oz]);
     if(oc2&&window.drawPersonSprite)drawPersonSprite('pacific-3',oc2[0],
      oc2[1]+.78*oc2[2],1.62*oc2[2],Math.cos(t*.13)<0,.98);
     ctx.restore();
     line3([REST.x1-.04,fy+3.18,30.95],[REST.x1-.04,fy+3.18,34.45],'rgba(201,163,92,.95)',3);
     line3([REST.x1-.04,fy+1.18,30.95],[REST.x1-.04,fy+1.18,34.45],'rgba(201,163,92,.95)',3);
     [30.95,34.45].forEach(zz=>line3([REST.x1-.04,fy+1.18,zz],
      [REST.x1-.04,fy+3.18,zz],'rgba(201,163,92,.95)',3))}}
   // staff behind the counter (counter occludes their lower half)
   {const sc=proj([5.18,fy,33.75]);
    if(sc&&window.drawPersonSprite)drawPersonSprite('visitor-3',sc[0],sc[1],1.62*sc[2],false,.97)}
   // counter along the back wall + top slab + cake display case
   box(4.85,5.35,fy,fy+1.02,31.05,34.35,'#5a3d22','#4a3018','#6b4a2a');
   box(4.78,5.40,fy+1.02,fy+1.09,30.98,34.42,'#8a653c','#75522e','#a37a48');
   [.45,.72].forEach(hy=>line3([4.83,fy+hy,31.15],[4.83,fy+hy,34.25],
    'rgba(232,207,150,.45)',1.6));
   box(4.92,5.28,fy+1.09,fy+1.58,31.2,32.05,'rgba(190,228,250,.30)',
    'rgba(160,210,240,.22)','rgba(220,245,255,.35)');
   [[31.42,'#f2c4ce'],[31.64,'#f6d9a8'],[31.86,'#cde8d8']].forEach(([zz,c])=>
    giftBox(5.10,fy+1.12,zz,.26,.20,.24,c,c));
   plush(5.08,fy+1.09,33.85,.40); // manpuku plush watching the counter
   paperBag(5.08,fy+1.09,31.45,.28,.38,.22);
   // Text painted ON a wall plane via an affine map from the plane's
   // projected corners, so letters foreshorten with the board and can
   // never float off it or overflow it (the old screen-space text did
   // both). Draw callback works in metres from the top-left corner.
   const planeText=(origin,u,v,draw)=>{
    // subdivided affine tiles = perspective-true text on the board
    const lu=Math.hypot(u[0],u[1],u[2]),lv=Math.hypot(v[0],v[1],v[2]);
    const NU=lu>1.15?8:1,NV=lv>.85?6:1;
    const P=(fu,fv)=>proj([origin[0]+u[0]*fu+v[0]*fv,
     origin[1]+u[1]*fu+v[1]*fv,origin[2]+u[2]*fu+v[2]*fv]);
    if(!P(0,0))return;
    for(let iu=0;iu<NU;iu++)for(let iv=0;iv<NV;iv++){
     const fu0=iu/NU,fu1=(iu+1)/NU,fv0=iv/NV,fv1=(iv+1)/NV;
     const a=P(fu0,fv0),b=P(fu1,fv0),c=P(fu0,fv1);
     if(!a||!b||!c)continue;
     const tw=lu/NU,th=lv/NV;
     const ax=(b[0]-a[0])/tw,ay=(b[1]-a[1])/tw,
           bx=(c[0]-a[0])/th,by=(c[1]-a[1])/th;
     if(Math.abs(ax*by-ay*bx)<9)continue;
     ctx.save();
     ctx.setTransform(ax,ay,bx,by,a[0]-ax*lu*fu0-bx*lv*fv0,
      a[1]-ay*lu*fu0-by*lv*fv0);
     ctx.beginPath();ctx.rect(lu*fu0-.003,lv*fv0-.003,tw+.006,th+.006);
     ctx.clip();draw();ctx.restore()}};
   // Menu boards on BOTH side walls, physically mounted ON the wall
   // plane: a framed board with real thickness (front face 7cm off the
   // wall, edge returns running back to the wall), a contact shadow on
   // the wall behind it, mounting screws, and a picture light on arms
   // fixed to the wall. Board, inner face and text all share the same
   // z plane, so from the front, at an angle, or while walking past,
   // the board can never detach from the wall or float above it.
   // Eye-level height (centre 1.90m) and wall margins on both sides so
   // the surrounding wall stays visible around the frame.
   const menuBoard=(wz,flip)=>{
    const sgn=flip?-1:1;               // inward normal of this wall
    const zWall=wz, zFront=wz+sgn*.035, zFace=wz+sgn*.040;
    const bx0=3.02,bx1=4.78,by0=fy+1.05,by1=fy+2.75; // clear of the counter volume
    // side-wall wainscot + picture rail: the wall surface the board
    // hangs on, running the full depth so the board reads as attached
    poly([[REST.x0,fy,zWall+sgn*.012],[REST.x1,fy,zWall+sgn*.012],
          [REST.x1,fy+.92,zWall+sgn*.012],[REST.x0,fy+.92,zWall+sgn*.012]],
     'rgba(122,86,50,.95)');
    line3([REST.x0,fy+.94,zWall+sgn*.02],[REST.x1,fy+.94,zWall+sgn*.02],
     'rgba(201,163,92,.8)',2.2);
    // contact shadow cast on the wall, offset down-inward from the frame
    poly([[bx0+.015,by0-.028,zWall+sgn*.008],[bx1+.015,by0-.028,zWall+sgn*.008],
          [bx1+.015,by1-.028,zWall+sgn*.008],[bx0+.015,by1-.028,zWall+sgn*.008]],
     'rgba(40,26,12,.42)');
    // frame edge returns: top / bottom / both sides, wall -> front face
    poly([[bx0,by1,zWall],[bx1,by1,zWall],[bx1,by1,zFront],[bx0,by1,zFront]],
     'rgba(112,78,42,.98)');
    poly([[bx0,by0,zWall],[bx1,by0,zWall],[bx1,by0,zFront],[bx0,by0,zFront]],
     'rgba(64,42,22,.98)');
    poly([[bx0,by0,zWall],[bx0,by1,zWall],[bx0,by1,zFront],[bx0,by0,zFront]],
     'rgba(84,58,32,.98)');
    poly([[bx1,by0,zWall],[bx1,by1,zWall],[bx1,by1,zFront],[bx1,by0,zFront]],
     'rgba(84,58,32,.98)');
    // frame front + recessed inner face, both on the front plane
    poly([[bx0,by0,zFront],[bx1,by0,zFront],[bx1,by1,zFront],[bx0,by1,zFront]],
     'rgba(90,61,34,.98)','rgba(58,38,20,.95)',2);
    poly([[bx0+.08,by0+.08,zFace],[bx1-.08,by0+.08,zFace],
          [bx1-.08,by1-.08,zFace],[bx0+.08,by1-.08,zFace]],
     'rgba(18,34,52,.99)');
    // mounting screws through the frame front into the wall
    [[bx0+.04,by0+.04],[bx1-.04,by0+.04],[bx0+.04,by1-.04],[bx1-.04,by1-.04],
     [(bx0+bx1)/2,by1-.04],[(bx0+bx1)/2,by0+.04]].forEach(([sx2,sy2])=>{
     const c=proj([sx2,sy2,zFront+sgn*.004]);if(!c)return;
     ctx.fillStyle='#c9a35c';ctx.beginPath();
     ctx.arc(c[0],c[1],Math.max(1.4,.020*c[2]),0,7);ctx.fill();
     ctx.strokeStyle='rgba(60,40,16,.85)';ctx.lineWidth=1;
     ctx.beginPath();ctx.moveTo(c[0]-.014*c[2],c[1]);
     ctx.lineTo(c[0]+.014*c[2],c[1]);ctx.stroke()});
    // text painted on the inner-face plane itself (2.00m x 1.70m area
    // inside the frame is bx0+.08..bx1-.08 = 1.84m wide; the affine
    // map below uses that exact rectangle, top edge first)
    planeText(flip?[bx0+.08,by1-.08,zFace+.004]:[bx1-.08,by1-.08,zFace+.004],
     [flip?1.60:-1.60,0,0],[0,-1.54,0],()=>{
     ctx.strokeStyle='rgba(201,163,92,.85)';ctx.lineWidth=.014;
     ctx.strokeRect(.05,.05,1.50,1.44);
     ctx.textAlign='center';ctx.fillStyle='#fdf6e3';
     ctx.font='700 .168px "Hiragino Mincho ProN","Yu Mincho",serif';
     ctx.fillText('レストランメニュー',.80,.27);
     ctx.font='600 .078px sans-serif';ctx.fillStyle='#bfe6f7';
     ctx.fillText('シャチを眺めながら、ゆっくりどうぞ',.80,.40);
     ctx.strokeStyle='rgba(232,207,150,.9)';ctx.lineWidth=.012;
     ctx.beginPath();ctx.moveTo(.12,.48);ctx.lineTo(1.48,.48);ctx.stroke();
     const items=[['シャチプレート','1,480'],['海鮮丼','1,680'],['パスタ','1,280'],
      ['キッズプレート','880'],['満腹シャチケーキ','780'],['ドリンクバー','380']];
     items.forEach(([name,price],i)=>{
      const y=.68+i*.148;
      ctx.textAlign='left';ctx.fillStyle='#ffffff';
      ctx.font='700 .112px sans-serif';ctx.fillText(name,.14,y);
      const nw=ctx.measureText(name).width;
      ctx.textAlign='right';ctx.fillStyle='#ffd98a';
      ctx.font='700 .112px sans-serif';ctx.fillText(price,1.46,y);
      const pw=ctx.measureText(price).width;
      ctx.strokeStyle='rgba(253,246,227,.55)';ctx.lineWidth=.009;
      ctx.setLineDash([.02,.02]);ctx.beginPath();
      const lx0=.18+nw,lx1=1.42-pw;if(lx1>lx0+.04){ctx.moveTo(lx0,y-.032);ctx.lineTo(lx1,y-.032);ctx.stroke()}
      ctx.setLineDash([])});
     [[.08,.08],[1.52,.08],[.08,1.46],[1.52,1.46]].forEach(([sx,sy])=>{
      ctx.fillStyle='#c9a35c';ctx.beginPath();ctx.arc(sx,sy,.018,0,7);ctx.fill()})});
    // picture light: wall plate + two arms out to the light bar, so the
    // bar is visibly fixed to the wall above the frame, not floating
    const lz=zWall+sgn*.20;
    poly([[3.43,by1+.10,zWall+sgn*.015],[4.37,by1+.10,zWall+sgn*.015],
          [4.37,by1+.26,zWall+sgn*.015],[3.43,by1+.26,zWall+sgn*.015]],
     'rgba(90,61,34,.98)','rgba(201,163,92,.7)',1.4);
    [3.58,4.22].forEach(ax2=>{
     line3([ax2,by1+.20,zWall+sgn*.02],[ax2,by1+.13,lz],'rgba(120,90,45,.98)',2.6);
     const c=proj([ax2,by1+.20,zWall+sgn*.03]);
     if(c){ctx.fillStyle='#c9a35c';ctx.beginPath();
      ctx.arc(c[0],c[1],Math.max(1.6,.022*c[2]),0,7);ctx.fill()}});
    line3([3.30,by1+.12,lz],[4.50,by1+.12,lz],'rgba(201,163,92,.98)',3.4);
    [3.56,3.90,4.24].forEach(lx=>{
     const c=proj([lx,by1+.06,lz]);
     if(c)drawGlow(c[0],c[1],.5*c[2],.55)});};
   menuBoard(REST.z0,false);
   menuBoard(REST.z1,true);
   // table menu cards: readable up close at each table
   [[3.75,32.15],[3.75,33.05]].forEach(([tx,tz])=>{
    const tc=proj([tx,fy+.74,tz]);if(!tc)return;const u=tc[2];
    ctx.save();ctx.translate(tc[0]+.02*u,tc[1]-.02*u);
    ctx.fillStyle='rgba(18,34,52,.97)';
    rr(-.17*u,-.27*u,.34*u,.27*u,Math.max(2,.02*u));ctx.fill();
    ctx.strokeStyle='rgba(201,163,92,.9)';ctx.lineWidth=1.2;ctx.stroke();
    ctx.strokeStyle='rgba(201,163,92,.45)';
    ctx.beginPath();ctx.moveTo(-.17*u,-.135*u);ctx.lineTo(.17*u,-.135*u);ctx.stroke();
    // stand: foot + back leg so the card sits on the table
    ctx.fillStyle='rgba(90,61,34,.98)';
    ctx.beginPath();ctx.ellipse(0,.012*u,.15*u,.028*u,0,0,7);ctx.fill();
    ctx.strokeStyle='rgba(90,61,34,.98)';ctx.lineWidth=Math.max(1.4,.018*u);
    ctx.beginPath();ctx.moveTo(.10*u,-.24*u);ctx.lineTo(.15*u,0);ctx.stroke();
    ctx.fillStyle='#fdf6e3';ctx.textAlign='center';
    fittedText('メニュー',0,-.185*u,.29*u,Math.max(7,.055*u));
    ctx.fillStyle='#ffd98a';
    fittedText('シャチプレート',0,-.085*u,.29*u,Math.max(6,.040*u),'600');
    fittedText('1,480',0,-.028*u,.29*u,Math.max(6,.042*u),'600');
    ctx.restore()});
   // two round tables with chairs, cups and a small cake
   [[3.75,32.15],[3.75,33.05]].forEach(([tx,tz],ti)=>{
    const tc=proj([tx,fy+.74,tz]);
    line3([tx,fy,tz],[tx,fy+.72,tz],'#3a2c1c',3.4);
    if(tc){ctx.save();ctx.fillStyle='rgba(0,0,0,.35)';ctx.beginPath();
     ctx.ellipse(tc[0],tc[1]+.74*tc[2],.42*tc[2],.07*tc[2],0,0,7);ctx.fill();
     ctx.fillStyle='#f4ead2';ctx.beginPath();
     ctx.ellipse(tc[0],tc[1],.40*tc[2],.13*tc[2],0,0,7);ctx.fill();
     ctx.strokeStyle='rgba(150,110,55,.85)';ctx.lineWidth=1.6;ctx.stroke();
     // cup + saucer + cake slice on the table
     ctx.fillStyle='#ffffff';ctx.beginPath();
     ctx.ellipse(tc[0]-.14*tc[2],tc[1]-.035*tc[2],.075*tc[2],.045*tc[2],0,0,7);ctx.fill();
     ctx.fillStyle='#8a5a34';ctx.beginPath();
     ctx.ellipse(tc[0]-.14*tc[2],tc[1]-.055*tc[2],.058*tc[2],.030*tc[2],0,0,7);ctx.fill();
     ctx.fillStyle='#f2c4ce';ctx.beginPath();
     ctx.moveTo(tc[0]+.08*tc[2],tc[1]-.01*tc[2]);
     ctx.lineTo(tc[0]+.22*tc[2],tc[1]-.01*tc[2]);
     ctx.lineTo(tc[0]+.15*tc[2],tc[1]-.13*tc[2]);ctx.closePath();ctx.fill();
     ctx.restore()}
    // chairs east (near table's east chair is the sittable one, facing
    // the penguins across the corridor) and west of each table
    [[tx+.60,tz,1],[tx-.60,tz,-1]].forEach(([cx,cz,dir])=>{
     box(cx-.21,cx+.21,fy+.44,fy+.50,cz-.21,cz+.21,'#7a5632','#654626','#8a653c');
     box(cx+dir*.17,cx+dir*.23,fy+.50,fy+1.02,cz-.21,cz+.21,
      '#6b4a2a','#573a20','#7a5632');
     [[-.17,-.17],[.17,-.17],[-.17,.17],[.17,.17]].forEach(([ox,oz])=>
      line3([cx+ox,fy,cz+oz],[cx+ox,fy+.44,cz+oz],'#3a2c1c',2.4))})});
   // place settings: plates, glasses, cutlery on every table
   [[3.75,32.15],[3.75,33.05]].forEach(([tx,tz])=>{
    const tc=proj([tx,fy+.74,tz]);if(!tc)return;const u=tc[2];
    [[-.20,-.05],[.20,.06]].forEach(([ox,oy])=>{
     ctx.fillStyle='#ffffff';ctx.beginPath();
     ctx.ellipse(tc[0]+ox*u,tc[1]+oy*u,.13*u,.05*u,0,0,7);ctx.fill();
     ctx.strokeStyle='rgba(150,170,185,.9)';ctx.lineWidth=1;ctx.stroke();
     ctx.fillStyle='rgba(190,228,250,.85)';ctx.beginPath();
     ctx.ellipse(tc[0]+(ox+.17)*u,tc[1]+(oy-.07)*u,.035*u,.06*u,0,0,7);ctx.fill()})});
   // booth bench facing the orca tank window, host stand at the door,
   // waiter with a tray, buffet + drink-bar signs over the counter
   box(4.42,4.78,fy+.16,fy+.52,31.15,34.25,'#2e6e8c','#1d4a5e','#265e78');
   box(4.62,4.80,fy+.52,fy+1.02,31.15,34.25,'#2e6e8c','#1d4a5e','#265e78');
   box(2.32,2.62,fy,fy+1.12,30.98,31.30,'#5a3d22','#4a3018','#6b4a2a');
   poly([[2.31,fy+.62,30.88],[2.31,fy+.62,31.40],[2.31,fy+1.02,31.40],[2.31,fy+1.02,30.88]],
    'rgba(24,42,60,.97)','rgba(201,163,92,.9)',1.6);
   planeText([2.30,fy+1.02,31.40],[0,0,-.52],[0,-.40,0],()=>{
    ctx.textAlign='center';ctx.fillStyle='#fdf6e3';
    fittedText('ご案内',.26,.17,.44,.12);
    ctx.fillStyle='#bfe6f7';
    fittedText('お席へご案内します',.26,.30,.44,.052,'400')});
   {const wc=proj([4.15,fy,32.75]);
    if(wc&&window.drawPersonSprite){drawPersonSprite('visitor-6',wc[0],wc[1],
     1.68*wc[2],true,.97);
     ctx.fillStyle='#c7d4da';ctx.beginPath();
     ctx.ellipse(wc[0]-.34*wc[2],wc[1]-1.06*wc[2],.24*wc[2],.045*wc[2],0,0,7);
     ctx.fill();
     ctx.fillStyle='#f2c4ce';ctx.beginPath();
     ctx.ellipse(wc[0]-.34*wc[2],wc[1]-1.13*wc[2],.10*wc[2],.06*wc[2],0,0,7);
     ctx.fill()}}
   line3([4.80,fy+3.30,31.62],[4.80,fy+2.06,31.62],'rgba(60,45,25,.85)',1.8);
   line3([4.80,fy+3.30,32.38],[4.80,fy+2.06,32.38],'rgba(60,45,25,.85)',1.8);
   poly([[4.80,fy+1.68,31.45],[4.80,fy+1.68,32.55],[4.80,fy+2.06,32.55],[4.80,fy+2.06,31.45]],
    'rgba(90,61,34,.98)','rgba(201,163,92,.9)',1.8);
   poly([[4.79,fy+1.72,31.49],[4.79,fy+1.72,32.51],[4.79,fy+2.02,32.51],[4.79,fy+2.02,31.49]],
    'rgba(24,42,60,.98)');
   planeText([4.78,fy+2.02,32.51],[0,0,-1.02],[0,-.30,0],()=>{
    ctx.textAlign='center';ctx.fillStyle='#fdf6e3';
    fittedText('ドリンクバー',.51,.14,.90,.13);
    ctx.fillStyle='#e8cf96';
    fittedText('おかわり自由 380',.51,.245,.90,.065,'400')});
   // diners watching the orca tank from their tables
   [[3.05,32.15,'visitor-back-1'],[4.45,33.05,'visitor-back-5'],
    [3.05,33.05,'visitor-back-7']].forEach(([dx,dz,nm])=>{
    const dc=proj([dx,fy,dz]);
    if(dc&&window.drawPersonSprite)drawPersonSprite(nm,dc[0],dc[1],1.22*dc[2],dx>3.75,.97)});
   // pendant lights over the tables + counter
   [[3.75,31.95],[3.75,33.55],[5.0,32.70]].forEach(([x,z])=>{
    line3([x,fy+3.30,z],[x,fy+2.42,z],'rgba(60,45,25,.85)',2);
    const lp=proj([x,fy+2.34,z]);
    if(lp){drawGlow(lp[0],lp[1],.66*lp[2],.95);
     ctx.save();ctx.fillStyle='#3a2c18';ctx.beginPath();
     ctx.moveTo(lp[0]-.16*lp[2],lp[1]);ctx.lineTo(lp[0]+.16*lp[2],lp[1]);
     ctx.lineTo(lp[0]+.07*lp[2],lp[1]-.19*lp[2]);ctx.lineTo(lp[0]-.07*lp[2],lp[1]-.19*lp[2]);
     ctx.closePath();ctx.fill();ctx.fillStyle='#ffe9b8';ctx.beginPath();
     ctx.ellipse(lp[0],lp[1]+1,.14*lp[2],.033*lp[2],0,0,7);ctx.fill();ctx.restore()}});
   // plant in the far corner
   const cpl=proj([3.05,fy,34.35]);
   if(cpl&&cpl[2]>24){const s2=cpl[2];ctx.save();
    ctx.fillStyle='#546a78';ctx.beginPath();
    ctx.moveTo(cpl[0]-.20*s2,cpl[1]-.40*s2);ctx.lineTo(cpl[0]+.20*s2,cpl[1]-.40*s2);
    ctx.lineTo(cpl[0]+.14*s2,cpl[1]);ctx.lineTo(cpl[0]-.14*s2,cpl[1]);
    ctx.closePath();ctx.fill();
    ctx.strokeStyle='#2e7d4f';ctx.lineCap='round';
    for(let j=0;j<7;j++){ctx.lineWidth=Math.max(1.4,.030*s2);
     const a2=j/7*Math.PI*2;ctx.beginPath();
     ctx.moveTo(cpl[0],cpl[1]-.38*s2);
     ctx.quadraticCurveTo(cpl[0]+Math.cos(a2)*.30*s2,cpl[1]-.85*s2,
      cpl[0]+Math.cos(a2)*.42*s2,cpl[1]-(.95+((j*37)%35)/100)*s2);ctx.stroke()}
    ctx.restore()}
   ctx.restore();
   // opening frame + sign (corridor side)
   [REST.open0,REST.open1].forEach(zz=>box(2.58,2.78,fy,fy+3.05,zz-.09,zz+.09,
    '#5a3d22','#4a3018','#6b4a2a'));
   box(2.58,2.78,fy+3.05,fy+3.30,REST.open0-.09,REST.open1+.09,
    '#5a3d22','#4a3018','#6b4a2a');
   if(fromCorridor){
    poly([[2.60,fy+3.16,31.05],[2.60,fy+3.16,34.35],[2.60,fy+3.78,34.35],[2.60,fy+3.78,31.05]],
     'rgba(58,38,20,.98)','rgba(232,207,150,.95)',2);
    poly([[2.59,fy+3.21,31.12],[2.59,fy+3.21,34.28],[2.59,fy+3.73,34.28],[2.59,fy+3.73,31.12]],
     'rgba(24,42,60,.98)');
    const csO=proj([2.58,fy+3.73,34.28]),csU=proj([2.58,fy+3.73,31.12]),
     csV=proj([2.58,fy+3.21,34.28]);
    if(csO&&csU&&csV){const ax=(csU[0]-csO[0])/3.16,ay=(csU[1]-csO[1])/3.16,
      bx=(csV[0]-csO[0])/.52,by=(csV[1]-csO[1])/.52;
     if(Math.abs(ax*by-ay*bx)>=120){ctx.save();
      ctx.setTransform(ax,ay,bx,by,csO[0],csO[1]);
      ctx.beginPath();ctx.rect(0,0,3.16,.52);ctx.clip();
      ctx.textAlign='center';ctx.fillStyle='#fdf6e3';
      fittedText('シャチが見えるレストラン',1.58,.25,2.92,.225,
       '700','"Hiragino Mincho ProN","Yu Mincho",serif');
      ctx.fillStyle='#e8cf96';
      fittedText('食事しながらシャチを眺められます',1.58,.425,2.92,.10,'600');
      ctx.restore()}}}
  }
 }
 // columns with sconces between bays (occlusion as you pass)
 for(let z=Math.ceil((camZ-11)/2.1)*2.1;z<Math.min(z1,camZ+11);z+=2.1){
  if(z<z0||zone.stairs||(zone.id==='D'&&z>SHOP_ARCH_Z-.4))continue;
  [-1,1].forEach(side=>{
   if(zone.id==='D'&&side>0&&z>30.9&&z<34.5)return; // restaurant opening
   const cx=side*(wallX-.30);
   // side faces first, then the corridor-facing front: a real pilaster
   poly([[cx,fy,z-.16],[side*wallX,fy,z-.16],[side*wallX,ceilY,z-.16],[cx,ceilY,z-.16]],
    'rgba(8,32,52,.96)','rgba(201,163,92,.30)',1.1);
   poly([[cx,fy,z+.16],[side*wallX,fy,z+.16],[side*wallX,ceilY,z+.16],[cx,ceilY,z+.16]],
    'rgba(5,24,40,.96)','rgba(201,163,92,.24)',1.1);
   poly([[cx,fy,z-.16],[cx,fy,z+.16],[cx,ceilY,z+.16],[cx,ceilY,z-.16]],
    'rgba(16,52,80,.97)','rgba(201,163,92,.42)',1.3);
   // recessed front panel, vertical brass inlay, capital and base
   poly([[cx-side*.018,fy+.62,z-.105],[cx-side*.018,fy+.62,z+.105],
         [cx-side*.018,fy+3.62,z+.105],[cx-side*.018,fy+3.62,z-.105]],
    'rgba(210,238,255,.032)','rgba(170,215,245,.17)',1.1);
   line3([cx-side*.028,fy+.55,z],[cx-side*.028,fy+3.70,z],
    'rgba(232,207,150,.50)',1.5);
   poly([[cx-side*.055,fy+3.82,z-.21],[cx-side*.055,fy+3.82,z+.21],
         [cx-side*.055,ceilY,z+.21],[cx-side*.055,ceilY,z-.21]],
    'rgba(23,65,95,.97)','rgba(201,163,92,.55)',1.3);
   poly([[cx-side*.055,fy,z-.21],[cx-side*.055,fy,z+.21],
         [cx-side*.055,fy+.42,z+.21],[cx-side*.055,fy+.42,z-.21]],
    'rgba(6,24,40,.97)','rgba(201,163,92,.48)',1.3);
   line3([cx-side*.065,fy+.42,z-.21],[cx-side*.065,fy+.42,z+.21],
    'rgba(255,240,205,.42)',1.3);
   // sconce: wall wash, backplate, arm, shade and warm bulb
   poly([[cx-side*.025,fy+2.62,z-.42],[cx-side*.025,fy+2.62,z+.42],
         [cx-side*.025,fy+1.72,z+.68],[cx-side*.025,fy+1.72,z-.68]],
    'rgba(255,226,170,.045)');
   poly([[cx-side*.025,fy+2.72,z-.30],[cx-side*.025,fy+2.72,z+.30],
         [cx-side*.025,ceilY-.25,z+.52],[cx-side*.025,ceilY-.25,z-.52]],
    'rgba(255,226,170,.035)');
   const sc=proj([side*(wallX-.42),fy+2.65,z]);
   if(sc){drawGlow(sc[0],sc[1],.58*sc[2],.85+.15*nightF);
    ctx.fillStyle='rgba(10,28,42,.96)';
    rr(sc[0]-.045*sc[2],sc[1]-.13*sc[2],.09*sc[2],.26*sc[2],3);ctx.fill();
    ctx.strokeStyle='rgba(201,163,92,.78)';ctx.lineWidth=1.2;ctx.stroke();
    ctx.strokeStyle='rgba(190,215,232,.88)';ctx.lineWidth=Math.max(1.4,.018*sc[2]);
    ctx.beginPath();ctx.moveTo(sc[0],sc[1]-.05*sc[2]);
    ctx.lineTo(sc[0]-side*.10*sc[2],sc[1]-.10*sc[2]);ctx.stroke();
    ctx.fillStyle='rgba(38,52,62,.97)';ctx.beginPath();
    ctx.moveTo(sc[0]-side*.17*sc[2],sc[1]-.02*sc[2]);
    ctx.lineTo(sc[0]-side*.035*sc[2],sc[1]-.16*sc[2]);
    ctx.lineTo(sc[0]+side*.035*sc[2],sc[1]-.16*sc[2]);
    ctx.lineTo(sc[0]+side*.10*sc[2],sc[1]-.02*sc[2]);ctx.closePath();ctx.fill();
    ctx.fillStyle='rgba(255,232,180,.98)';ctx.beginPath();
    ctx.ellipse(sc[0]-side*.035*sc[2],sc[1]+.015*sc[2],
     Math.max(1.6,.045*sc[2]),Math.max(2.2,.072*sc[2]),0,0,7);ctx.fill()}})}
 // benches, plants, bins along the corridor
 const props=drawCorridor._props?.[zone.id]||(()=>{const arr=[];
  zone.areas.forEach(i=>{const side=slotSide(i);
   if(i!==6)arr.push({kind:'bench',x:-side*1.85,z:routeZ(AREA_POS[i]),side});
   arr.push({kind:'plant',x:side*2.25,z:routeZ(AREA_POS[i])-2.55});
   arr.push({kind:'bin',x:-side*2.25,z:routeZ(AREA_POS[i])-2.45});
   arr.push({kind:'plaque',areaId:AREAS[i].id,x:-side*(wallX-.06),
    z:i===6?30.72:routeZ(AREA_POS[i])-.4,side:-side})}); // Antarctic plaque beside restaurant opening
  if(zone.id==='A')arr.push({kind:'bench',x:-1.7,z:-3.3,side:1},{kind:'plant',x:2.35,z:-.9});
  (drawCorridor._props=drawCorridor._props||{})[zone.id]=arr;return arr})();
 [...props].sort((a,b)=>Math.abs(b.z-camZ)-Math.abs(a.z-camZ)).forEach(pr=>{
  const base=proj([pr.x,fy,pr.z]);if(!base||base[2]<24)return;
  if(base[0]<-220||base[0]>W+220||base[1]<-220||base[1]>H+220)return;const s=base[2];
  ctx.save();
  if(pr.kind==='bench'){
   // Oriented facing the tank: seat runs along the corridor (z), backrest
   // against the opposite wall, front edge toward the glass.
   const sd=pr.side||1,backX=pr.x-sd*.30,frontX=pr.x+sd*.28;
   ctx.fillStyle='rgba(0,0,0,.4)';ctx.beginPath();ctx.ellipse(base[0],base[1],.62*s,.10*s,0,0,7);ctx.fill();
   [-.18,0,.18].forEach((off,si)=>{const sx=pr.x+sd*off;
    poly([[sx-.055,fy+.46,pr.z-.85],[sx+.055,fy+.46,pr.z-.85],
     [sx+.055,fy+.46,pr.z+.85],[sx-.055,fy+.46,pr.z+.85]],
     si===1?'#96734c':'#84603c','rgba(40,24,12,.62)',1.1);
    // wood grain + polished front edge on each seat slat
    line3([sx,fy+.466,pr.z-.78],[sx,fy+.466,pr.z+.78],
     'rgba(58,36,18,.42)',1);
    line3([sx+sd*.045,fy+.468,pr.z-.82],[sx+sd*.045,fy+.468,pr.z+.82],
     'rgba(255,226,180,.30)',1)});
   [.58,.74,.90].forEach((hy,si)=>{const bx=backX-sd*(hy-.58)*.18;
    poly([[bx,fy+hy,pr.z-.85],[bx,fy+hy,pr.z+.85],
     [bx,fy+hy+.09,pr.z+.85],[bx,fy+hy+.09,pr.z-.85]],
     si===1?'#82613a':'#75552f','rgba(40,24,12,.45)',1);
    line3([bx+sd*.012,fy+hy+.045,pr.z-.78],[bx+sd*.012,fy+hy+.045,pr.z+.78],
     'rgba(58,36,18,.38)',1)});
   [-.72,.72].forEach(dz=>{
    line3([frontX,fy,pr.z+dz],[frontX,fy+.46,pr.z+dz],'#26313c',Math.max(2,.05*s));
    line3([backX,fy,pr.z+dz],[backX-sd*.07,fy+.94,pr.z+dz],'#26313c',Math.max(2,.05*s));
    // armrest + foot pads
    line3([backX-sd*.035,fy+.66,pr.z+dz],[frontX,fy+.66,pr.z+dz],
     '#33424f',Math.max(2,.045*s));
    line3([backX-sd*.035,fy+.685,pr.z+dz],[frontX,fy+.685,pr.z+dz],
     'rgba(220,242,255,.42)',1.1);
    [frontX,backX].forEach(x=>{const bp=proj([x,fy+.01,pr.z+dz]);
     if(bp){ctx.fillStyle='rgba(18,30,40,.96)';ctx.beginPath();
      ctx.ellipse(bp[0],bp[1],.075*bp[2],.022*bp[2],0,0,7);ctx.fill()}})});
  }else if(pr.kind==='plant'){
   ctx.fillStyle='rgba(0,0,0,.4)';ctx.beginPath();ctx.ellipse(base[0],base[1],.34*s,.07*s,0,0,7);ctx.fill();
   const potG=ctx.createLinearGradient(base[0]-.28*s,0,base[0]+.28*s,0);
   potG.addColorStop(0,'#2c3a44');potG.addColorStop(.5,'#546a78');potG.addColorStop(1,'#24313a');
   ctx.fillStyle=potG;ctx.beginPath();
   ctx.moveTo(base[0]-.28*s,base[1]-.46*s);ctx.lineTo(base[0]+.28*s,base[1]-.46*s);
   ctx.lineTo(base[0]+.20*s,base[1]);ctx.lineTo(base[0]-.20*s,base[1]);ctx.closePath();ctx.fill();
   ctx.fillStyle='#1d2a20';ctx.beginPath();ctx.ellipse(base[0],base[1]-.46*s,.28*s,.06*s,0,0,7);ctx.fill();
   ctx.strokeStyle='rgba(201,163,92,.75)';ctx.lineWidth=Math.max(1.2,.028*s);
   ctx.beginPath();ctx.ellipse(base[0],base[1]-.46*s,.28*s,.06*s,0,0,7);ctx.stroke();
   ctx.fillStyle='rgba(220,242,255,.20)';ctx.fillRect(base[0]-.10*s,base[1]-.44*s,.07*s,.42*s);
   if(hallDetail>0){ctx.fillStyle='rgba(190,170,140,.8)';
    for(let j=0;j<9;j++){ctx.beginPath();
     ctx.arc(base[0]+(((j*53)%41)-20)/100*s,base[1]-.46*s+(((j*29)%11)-5)/220*s,Math.max(.8,.016*s),0,7);ctx.fill()}}
   ctx.strokeStyle='#2e7d4f';ctx.lineCap='round';
   for(let j=0;j<7;j++){ctx.lineWidth=Math.max(1.6,.035*s);
    const a2=(j/7)*Math.PI*2;
    ctx.beginPath();ctx.moveTo(base[0],base[1]-.42*s);
    ctx.quadraticCurveTo(base[0]+Math.cos(a2)*.34*s,base[1]-.95*s,
     base[0]+Math.cos(a2)*.48*s,base[1]-(1.05+((j*37)%40)/100)*s);ctx.stroke();
    if(hallDetail>0){ctx.strokeStyle='rgba(140,220,170,.55)';ctx.lineWidth=Math.max(.8,.014*s);
     ctx.beginPath();ctx.moveTo(base[0],base[1]-.44*s);
     ctx.quadraticCurveTo(base[0]+Math.cos(a2)*.32*s,base[1]-.94*s,
      base[0]+Math.cos(a2)*.46*s,base[1]-(1.03+((j*37)%40)/100)*s);ctx.stroke();
     ctx.strokeStyle='#2e7d4f'}}
  }else if(pr.kind==='bin'){
   ctx.fillStyle='rgba(0,0,0,.4)';ctx.beginPath();ctx.ellipse(base[0],base[1],.30*s,.06*s,0,0,7);ctx.fill();
   const bg2=ctx.createLinearGradient(base[0]-.24*s,0,base[0]+.24*s,0);
   bg2.addColorStop(0,'#22333f');bg2.addColorStop(.5,'#4a6274');bg2.addColorStop(1,'#1c2a34');
   ctx.fillStyle=bg2;rr(base[0]-.24*s,base[1]-.72*s,.48*s,.72*s,.06*s);ctx.fill();
   ctx.fillStyle='#101c26';ctx.beginPath();ctx.ellipse(base[0],base[1]-.72*s,.24*s,.055*s,0,0,7);ctx.fill();
   ctx.strokeStyle='rgba(201,163,92,.7)';ctx.lineWidth=Math.max(1.2,.025*s);
   ctx.beginPath();ctx.moveTo(base[0]-.24*s,base[1]-.58*s);ctx.lineTo(base[0]+.24*s,base[1]-.58*s);ctx.stroke();
   ctx.fillStyle='rgba(220,242,255,.18)';ctx.fillRect(base[0]-.09*s,base[1]-.70*s,.07*s,.66*s);
   ctx.fillStyle='rgba(5,14,22,.9)';rr(base[0]-.13*s,base[1]-.50*s,.26*s,.055*s,.02*s);ctx.fill();
   ctx.strokeStyle='rgba(201,163,92,.55)';ctx.lineWidth=Math.max(1,.02*s);
   ctx.beginPath();ctx.ellipse(base[0],base[1]-.72*s,.24*s,.055*s,0,0,7);ctx.stroke();
   ctx.fillStyle='#16242f';ctx.beginPath();ctx.ellipse(base[0],base[1]-.01*s,.25*s,.045*s,0,0,7);ctx.fill();
  }else if(pr.kind==='plaque'){
   // Grouped tank plaque mounted flat on the opposite wall: one framed
   // printed plate per tank (area name + creature collage), drawn IN the
   // wall plane so it foreshortens instead of floating like a sticker.
   // Tapping it opens that tank's creature list (see plaqueQuads).
   const area=areaById(pr.areaId),picks=plaqueSpeciesList(pr.areaId);
   const total=SPECIES.filter(sp=>sp.area===pr.areaId).length;
   const y0=fy+1.30,y1=fy+2.42,hw=.52;
   // Text must run toward the viewer's right on EITHER wall. In this
   // camera (x right, z forward) facing the right wall puts +z on the
   // viewer's LEFT, so the run direction is -side; using +z on both
   // walls mirrored every right-wall plaque (reversed text/photos).
   const dir=-(pr.side||1);
   const quad3=[[pr.x,y1,pr.z-dir*hw],[pr.x,y1,pr.z+dir*hw],
    [pr.x,y0,pr.z+dir*hw],[pr.x,y0,pr.z-dir*hw]];
   const qs=clipCam(quad3).map(projC);
   if(qs.length>=3){
    // mount shadow + brass frame plate on the wall
    poly(quad3.map(q=>[q[0]+pr.side*.012,q[1]-.035,q[2]+.035]),'rgba(0,0,0,.45)');
    poly(quad3,'#0a2c48',pendingPlaque===pr.areaId?'rgba(255,214,140,.98)':'rgba(201,163,92,.9)',
     pendingPlaque===pr.areaId?3:1.8);
    plaqueQuads.push({areaId:pr.areaId,pts:qs.map(q=>[q[0],q[1]])});
    // Map plaque-local coords (0..104 x 0..112) onto the projected quad
    // with an affine basis, so photo/text sit in the wall plane.
    // Use the true projected corners, not the clipped polygon (clipping
    // reorders points and could flip the affine basis near the screen
    // edge). det<=0 means we see the plaque's back: never draw text then.
    const tl=proj(quad3[0]),tr=proj(quad3[1]),bl=proj(quad3[3]);
    const ux=tl&&tr?(tr[0]-tl[0])/104:0,uy=tl&&tr?(tr[1]-tl[1])/104:0;
    const vx2=tl&&bl?(bl[0]-tl[0])/112:0,vy2=tl&&bl?(bl[1]-tl[1])/112:0;
    const scalePx=Math.hypot(ux,uy),det=ux*vy2-uy*vx2;
    if(tl&&tr&&bl&&scalePx>.55&&det>0){ctx.save();
     ctx.beginPath();ctx.moveTo(qs[0][0],qs[0][1]);
     qs.slice(1).forEach(q=>ctx.lineTo(q[0],q[1]));ctx.closePath();ctx.clip();
     ctx.transform(ux,uy,vx2,vy2,tl[0],tl[1]);
     // plate face: deep navy with a soft top light, inner brass rule
     const pg2=ctx.createLinearGradient(0,0,0,112);
     pg2.addColorStop(0,'#16405f');pg2.addColorStop(.55,'#0d304e');pg2.addColorStop(1,'#082238');
     ctx.fillStyle=pg2;ctx.fillRect(0,0,104,112);
     ctx.strokeStyle='rgba(201,163,92,.75)';ctx.lineWidth=1.1;
     ctx.strokeRect(4.5,4.5,95,103);
     // corner screws
     [[9,9],[95,9],[9,103],[95,103]].forEach(([sx,sy])=>{
      ctx.fillStyle='#c9a35c';ctx.beginPath();ctx.arc(sx,sy,1.9,0,7);ctx.fill();
      ctx.strokeStyle='rgba(60,42,14,.9)';ctx.lineWidth=.7;
      ctx.beginPath();ctx.moveTo(sx-1.2,sy);ctx.lineTo(sx+1.2,sy);ctx.stroke()});
     // printed photo window: a small collage of this tank's creatures
     const phx=12,phy=11,phw=80,phh=52;
     const wg=ctx.createLinearGradient(0,phy,0,phy+phh);
     wg.addColorStop(0,'#2a7ab8');wg.addColorStop(1,'#0a3a62');
     ctx.fillStyle=wg;ctx.fillRect(phx,phy,phw,phh);
     picks.forEach((sp,k)=>{
      const im=plaqueSpriteImg(sp);
      if(!im||!im.complete||!im.naturalWidth)return;
      const cellW=phw/Math.max(1,picks.length),ar=im.naturalWidth/im.naturalHeight;
      let dw=cellW*.96,dh=dw/ar;if(dh>phh*.88){dh=phh*.88;dw=dh*ar}
      ctx.drawImage(im,phx+cellW*k+(cellW-dw)/2,phy+(phh-dh)/2,dw,dh)});
     ctx.strokeStyle='rgba(232,207,150,.85)';ctx.lineWidth=1.2;
     ctx.strokeRect(phx,phy,phw,phh);
     // grouped title (tank/area, not one fish) + list affordance
     ctx.textAlign='center';ctx.fillStyle='#fdf6e3';
     const title=area.name;
     const nameFs=title.length>9?11.5:title.length>6?13.5:16;
     fittedText(title,52,82,88,nameFs,'600',
      '"Hiragino Mincho ProN","Yu Mincho",serif');
     ctx.fillStyle='#e8cf96';
     fittedText('生き物一覧・説明｜全'+total+'種',52,94,88,8.5,'400');
     ctx.fillStyle='rgba(201,163,92,.92)';
     rr(31,98.5,42,9.5,4.5);ctx.fill();
     ctx.fillStyle='#12283c';
     fittedText('説明を見る',52,105.6,37,7.5);
     ctx.restore()}}}
  ctx.restore()});
 // other visitors ahead of you (back view, same linear scale as creatures)
 const dense=crowdLevel();
 // Pointing sprites (back-0 adult, back-2 child) are used ONLY at the
 // glass of a tank that actually holds creatures, arm toward that tank.
 // Everywhere else: natural standing/walking/phone poses, backs to camera.
 const visitorSpots=zone.stairs?[[.35,-.55,168,'#315a7a',0,0,5],
    [.68,.5,152,'#e85a6a',0,0,4]]
   .concat(dense>.6?[[.52,-.42,118,'#f2b83a',0,0,2,false]]:[]) // at the stair tank
  :zone.areas.flatMap((ai,k)=>{
    const side=slotSide(ai);
    const hasFish=ownedInArea(AREAS[ai].id).length>0;
    const natural=[3,4,5,6,7][k%5];
    const arr=[
     [AREA_POS[ai]+.55,side*.52,170-k*6,['#315a7a','#e85a6a','#2e7d6b'][k%3],
      0,0,hasFish?0:natural,side<0],
     [AREA_POS[ai]-.72,-side*.48,148+k*8,['#f2b83a','#5a4a7a','#315a8a'][k%3],
      0,0,hasFish&&k%2===0?1:[4,6,3,7,5][k%5],side>0]];
    // a child next to the adult at the glass (family cluster), and one
    // more adult when the hall is busy: groups, not an even picket line
    if(dense>.5)arr.push([AREA_POS[ai]+.86,side*.50,116+k*5,'#e85a6a',
     0,0,hasFish?2:6,side<0]);
    if(dense>.85)arr.push([AREA_POS[ai]-.05,-side*.54,164,'#2e7d6b',
     0,0,[7,3,5,4,6][k%5],side>0]);
    return arr})
   .concat(zone.id==='D'?[[8.28,-.78,162,'#8a2e3e',0,0,4],
    [8.52,.72,156,'#2e7d6b',0,0,7]]:[]);
 // one visitor strolling the route ahead of you, back to camera
 if(!zone.stairs&&dense>.45){
  const ph=(t*.026+zone.id.charCodeAt(0)*.37)%1;
  visitorSpots.push([lerp(zone.from,zone.to,ph),.34,166,'#315a8a',1,ph,5,false])}
 visitorSpots.map(([rp,vx2,cm,top2,walk,ph,spr,flipO],k)=>{
   const z=zone.stairs?routeZ(lerp(zone.from,zone.to,rp)):routeZ(rp);
   return{z,x:vx2*1.9,cm,top2,k,rp,walk,ph,spr,flipO}})
  .sort((a,b)=>Math.abs(b.z-camZ)-Math.abs(a.z-camZ))
  .forEach(({z,x,cm,top2,k,rp,walk,ph,spr,flipO})=>{
   const floorHere=zone.stairs?stairFootHeight(lerp(zone.from,zone.to,rp)):fy;
   // standing visitors shuffle slowly along the glass; the stroller walks
   const shuffle=walk?0:Math.sin(t*.11+k*2.3)*.16;
   const feet=proj([x+Math.sin(t*.35+k*2)*.06,floorHere,z+shuffle]);
   if(!feet||feet[2]<26)return;
   const h=realLengthPx(cm,feet[2]/100),px=feet[0],py=feet[1];
   ctx.save();ctx.globalAlpha=.97*(walk?Math.pow(Math.sin(Math.PI*(ph||0)),.35):1);
   ctx.fillStyle='rgba(0,0,0,.42)';ctx.beginPath();
   ctx.ellipse(px,py,h*.20,h*.035,0,0,7);ctx.fill();
   const hop=cm<140?Math.pow(Math.max(0,Math.sin(t*2.6+k*2.1)),3)*h*.028:0;
   const bobY=walk?Math.abs(Math.sin(t*4.6+k))*h*.014
    :Math.sin(t*1.15+k*1.9)*h*.008-hop;
   if(window.drawPersonSprite&&drawPersonSprite('visitor-back-'+(spr??3),px+Math.sin(t*.5+k*1.7)*h*.012,py+bobY,h,flipO??(x<0),.97,{rot:walk?Math.sin(t*4.6+k)*.035:Math.sin(t*.85+k*1.9)*.012})){
    if(nightF>.05&&spr===1)drawGlow(px+h*.20,py-h*.60,h*.17,.38*nightF); // phone glow
    ctx.restore();return}
   ctx.strokeStyle=['#26313c','#3a3f4a','#4a3a30'][k%3];ctx.lineWidth=h*.105;ctx.lineCap='round';
   const sway=Math.sin(t*1.15+k*1.9)*h*.022;
   const stepUp=zone.stairs?Math.max(0,Math.sin(t*2.4+k*2.2))*h*.085:0;
   const stepUp2=zone.stairs?Math.max(0,Math.sin(t*2.4+k*2.2+Math.PI))*h*.085:0;
   ctx.beginPath();ctx.moveTo(px-h*.06,py-h*.44);
   ctx.quadraticCurveTo(px-h*.10,py-h*.24-stepUp*.5,px-h*.08+sway,py-h*.02-stepUp);
   ctx.moveTo(px+h*.06,py-h*.44);
   ctx.quadraticCurveTo(px+h*.10,py-h*.24-stepUp2*.5,px+h*.09-sway,py-h*.02-stepUp2);ctx.stroke();
   // shoes
   ctx.fillStyle=k%2?'#e8e8e8':'#22262c';
   ctx.beginPath();ctx.ellipse(px-h*.08+sway,py-h*.015-stepUp,h*.075,h*.028,0,0,7);
   ctx.ellipse(px+h*.09-sway,py-h*.015-stepUp2,h*.075,h*.028,0,0,7);ctx.fill();
   const tg=ctx.createLinearGradient(px-h*.2,0,px+h*.2,0);
   tg.addColorStop(0,'rgba(0,0,0,.35)');tg.addColorStop(.5,top2);tg.addColorStop(1,'rgba(0,0,0,.4)');
   ctx.fillStyle=tg;rr(px-h*.185,py-h*.80,h*.37,h*.40,h*.09);ctx.fill();
   ctx.strokeStyle=top2;ctx.lineWidth=h*.085;
   const railHand=zone.stairs?(x<0?-1:1):0;
   ctx.beginPath();ctx.moveTo(px-h*.17,py-h*.74);
   ctx.lineTo(px-h*.24-(railHand<0?h*.10:0),py-h*.42+sway-(railHand<0?h*.10:0));
   ctx.moveTo(px+h*.17,py-h*.74);
   ctx.lineTo(px+h*.24+(railHand>0?h*.10:0),py-h*.42-sway-(railHand>0?h*.10:0));ctx.stroke();
   // hands + shoulder bag / phone for some visitors
   ctx.fillStyle='#f2c49b';
   ctx.beginPath();ctx.arc(px-h*.24-(railHand<0?h*.10:0),py-h*.42+sway-(railHand<0?h*.10:0),h*.038,0,7);
   ctx.arc(px+h*.24+(railHand>0?h*.10:0),py-h*.42-sway-(railHand>0?h*.10:0),h*.038,0,7);ctx.fill();
   if(k%2===0){ctx.strokeStyle='rgba(30,24,18,.85)';ctx.lineWidth=h*.028;
    ctx.beginPath();ctx.moveTo(px-h*.14,py-h*.78);ctx.lineTo(px+h*.22,py-h*.48);ctx.stroke();
    ctx.fillStyle=['#7a4a2e','#315a7a','#8a2e3e'][k%3];
    rr(px+h*.13,py-h*.52,h*.20,h*.17,h*.03);ctx.fill()}
   else{ctx.fillStyle='#141a20';rr(px+h*.20,py-h*.50,h*.075,h*.13,h*.015);ctx.fill();
    ctx.fillStyle='rgba(170,225,255,.9)';rr(px+h*.212,py-h*.488,h*.05,h*.105,h*.01);ctx.fill()}
   ctx.fillStyle='#f2c49b';ctx.fillRect(px-h*.035,py-h*.82,h*.07,h*.06); // neck
   ctx.fillStyle=['#241a12','#3a2a1a','#14100c','#5a4632'][k%4];
   ctx.beginPath();ctx.arc(px,py-h*.89,h*.10,0,7);ctx.fill(); // back of head, no face
   if(k%3===1){ctx.fillRect(px-h*.098,py-h*.91,h*.045,h*.24);
    ctx.fillRect(px+h*.053,py-h*.91,h*.045,h*.24)} // long hair
   if(k%4===2){ctx.fillStyle='#c9a35c';ctx.beginPath();
    ctx.ellipse(px,py-h*.955,h*.13,h*.035,0,0,7);ctx.fill()} // cap brim
   ctx.restore()});
 // night: the hall dims, tanks become the light source, signs glow
 if(nightF>.01){ctx.save();
  const ng2=ctx.createLinearGradient(0,0,0,H);
  ng2.addColorStop(0,'rgba(2,8,22,'+(.30*nightF)+')');
  ng2.addColorStop(.55,'rgba(3,12,30,'+(.17*nightF)+')');
  ng2.addColorStop(1,'rgba(2,8,20,'+(.26*nightF)+')');
  ctx.fillStyle=ng2;ctx.fillRect(0,0,W,H);
  tankQuads.forEach(q=>{const cx=q.pts.reduce((a,p)=>a+p[0],0)/q.pts.length,
    cy=q.pts.reduce((a,p)=>a+p[1],0)/q.pts.length;
   const rw=Math.max(...q.pts.map(p=>p[0]))-Math.min(...q.pts.map(p=>p[0]));
   const tg=ctx.createRadialGradient(cx,cy,8,cx,cy,Math.max(60,rw*.75));
   tg.addColorStop(0,'rgba(110,210,250,'+(.15*nightF)+')');
   tg.addColorStop(1,'rgba(110,210,250,0)');
   ctx.fillStyle=tg;ctx.fillRect(cx-rw,cy-rw*.8,rw*2,rw*1.6);
   // aqua reflection streaking from the glass across the floor
   ctx.fillStyle='rgba(110,210,250,'+(.10*nightF)+')';ctx.beginPath();
   ctx.ellipse(cx,Math.min(H-8,cy+rw*.55),rw*.42,rw*.10,0,0,7);ctx.fill()});
  ctx.restore()}
 drawRouteMap();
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
  ctx.fillStyle=`rgba(255,232,190,${.22-.12*f+.30*nightF})`;rr(vx-lw/2,ly,lw,3.5,2);ctx.fill()}
 // neighbouring tanks glimpsed at the edges while walking between areas
 const frac=clamp(yaw,-1,1)*.5, idx=areaIndex(cur);
 [[frac>.14?idx+1:-1,1],[frac<-.14?idx-1:-1,-1]].forEach(([ni,side])=>{
  if(ni<0||ni>=AREAS.length||!window.areaBgImg)return;
  const im=areaBgImg(AREAS[ni].id);if(!im.complete||!im.naturalWidth)return;
  const sw=Math.abs(frac)*W*.42,sx=side>0?W-sw:0;
  ctx.save();ctx.beginPath();ctx.rect(sx,top+8,sw,bot-top-16);ctx.clip();
  const sc=Math.max(sw/im.naturalWidth,(bot-top)/im.naturalHeight);
  ctx.drawImage(im,sx+(sw-im.naturalWidth*sc)/2,top,im.naturalWidth*sc,im.naturalHeight*sc);
  ctx.fillStyle='rgba(4,24,44,.42)';ctx.fillRect(sx,top+8,sw,bot-top-16);
  ctx.restore();
  ctx.fillStyle='rgba(255,255,255,.75)';ctx.font='bold 11px sans-serif';ctx.textAlign='center';
  ctx.fillText(AREAS[ni].name,sx+sw/2,top+24)});
 // side walls: recessed panels, chair rail, stone skirting, sconces
 const detail=(window.__perfLevel||0)<2;
 [-1,1].forEach(sd=>{
  const ex=sd<0?0:W, ix=vx+sd*W*.30;
  const wg4=ctx.createLinearGradient(ex,0,ix,0);
  wg4.addColorStop(0,'rgba(4,16,28,.88)');wg4.addColorStop(1,'rgba(16,48,72,.55)');
  ctx.fillStyle=wg4;ctx.beginPath();
  ctx.moveTo(ex,0);ctx.lineTo(ix,top);ctx.lineTo(ix,bot);ctx.lineTo(ex,H);
  ctx.closePath();ctx.fill();
  if(detail){for(let i=0;i<3;i++){const f0=i/3,f1=(i+1)/3;
    const x0=lerp(ex,ix,f0),x1=lerp(ex,ix,f1);
    const yt0=lerp(0,top,f0),yt1=lerp(0,top,f1),yb0=lerp(H,bot,f0),yb1=lerp(H,bot,f1);
    ctx.strokeStyle='rgba(190,220,240,.20)';ctx.lineWidth=1.2;
    ctx.beginPath();
    ctx.moveTo(x0,lerp(yt0,yb0,.16));ctx.lineTo(x1,lerp(yt1,yb1,.16));
    ctx.lineTo(x1,lerp(yt1,yb1,.62));ctx.lineTo(x0,lerp(yt0,yb0,.62));
    ctx.closePath();ctx.stroke();
    ctx.strokeStyle='rgba(0,0,0,.35)';
    ctx.beginPath();ctx.moveTo(x0,lerp(yt0,yb0,.64));ctx.lineTo(x1,lerp(yt1,yb1,.64));ctx.stroke()}}
  // chair rail + skirting converging to the tank wall
  ctx.strokeStyle='rgba(201,163,92,.55)';ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(ex,H*.66);ctx.lineTo(ix,lerp(top,bot,.66));ctx.stroke();
  ctx.fillStyle='rgba(8,24,40,.85)';ctx.beginPath();
  ctx.moveTo(ex,H*.94);ctx.lineTo(ix,lerp(top,bot,.94));
  ctx.lineTo(ix,bot);ctx.lineTo(ex,H);ctx.closePath();ctx.fill();
  // sconce: backplate, shade, warm wash
  const sx=lerp(ex,ix,.42),sy=lerp(0,top,.42)+H*.20;
  const wash=ctx.createRadialGradient(sx,sy,2,sx,sy,74);
  wash.addColorStop(0,'rgba(255,226,170,'+(.42+.36*nightF)+')');wash.addColorStop(1,'rgba(255,226,170,0)');
  ctx.fillStyle=wash;ctx.fillRect(sx-74,sy-74,148,148);
  ctx.fillStyle='#22384c';rr(sx-4,sy-16,8,32,3);ctx.fill();
  ctx.fillStyle='rgba(38,52,62,.97)';ctx.beginPath();
  ctx.moveTo(sx-13,sy-4);ctx.lineTo(sx-5,sy-18);ctx.lineTo(sx+5,sy-18);ctx.lineTo(sx+13,sy-4);
  ctx.closePath();ctx.fill();
  ctx.fillStyle='rgba(255,232,180,.98)';ctx.beginPath();
  ctx.ellipse(sx,sy+1,5,7,0,0,7);ctx.fill()});
 // ceiling coffers, recessed downlights and slatted vents in perspective
 if(detail){for(let i=0;i<3;i++){const f=i/3,f2=(i+1)/3;
   const y0=lerp(2,top,f*f),y1=lerp(2,top,f2*f2);
   const w0=lerp(W*.86,W*.34,f),w1=lerp(W*.86,W*.34,f2);
   ctx.strokeStyle='rgba(190,220,240,.18)';ctx.lineWidth=1.2;
   ctx.beginPath();ctx.moveTo(vx-w0/2,y0);ctx.lineTo(vx+w0/2,y0);
   ctx.lineTo(vx+w1/2,y1);ctx.lineTo(vx-w1/2,y1);ctx.closePath();ctx.stroke();
   [-.30,0,.30].forEach(fx=>{const dx=vx+fx*w0,dy=(y0+y1)/2,r=lerp(7,3.4,f);
     ctx.fillStyle='#101e2c';ctx.beginPath();ctx.ellipse(dx,dy,r,r*.42,0,0,7);ctx.fill();
     ctx.fillStyle='rgba(255,232,190,.95)';ctx.beginPath();
     ctx.ellipse(dx,dy,r*.62,r*.26,0,0,7);ctx.fill();
     const gl=ctx.createRadialGradient(dx,dy,1,dx,dy,r*4.2);
     gl.addColorStop(0,'rgba(255,226,170,.30)');gl.addColorStop(1,'rgba(255,226,170,0)');
     ctx.fillStyle=gl;ctx.fillRect(dx-r*4.2,dy-r*4.2,r*8.4,r*8.4)})}
  [-.44,.44].forEach(fx=>{const vx2=vx+fx*W*.8;
   ctx.strokeStyle='rgba(160,195,220,.35)';ctx.lineWidth=1.4;
   for(let k=0;k<4;k++){ctx.beginPath();
    ctx.moveTo(vx2-16,10+k*6);ctx.lineTo(vx2+16,10+k*6);ctx.stroke()}})}
 // perspective floor from the tank sill to your feet
 const fg=ctx.createLinearGradient(0,bot,0,H);
 fg.addColorStop(0,'#123650');fg.addColorStop(1,'#050f1a');
 ctx.fillStyle=fg;ctx.beginPath();ctx.moveTo(0,H);ctx.lineTo(W,H);ctx.lineTo(tankX+tankW,bot);ctx.lineTo(tankX,bot);ctx.closePath();ctx.fill();
 // tank light spilling on the floor
 const spill=ctx.createRadialGradient(W/2,bot,8,W/2,bot,W*.62);
 spill.addColorStop(0,`rgba(120,205,245,${(.34+.34*nightF)*(1-ap*.55)})`);spill.addColorStop(1,'rgba(120,205,245,0)');
 ctx.fillStyle=spill;ctx.fillRect(0,bot,W,H-bot);
 ctx.strokeStyle='rgba(200,230,250,.22)';ctx.lineWidth=1.2;
 for(let i=-4;i<=4;i++){ctx.beginPath();ctx.moveTo(W/2+i*W*.30,H);ctx.lineTo(vx+i*W*.085,bot);ctx.stroke()}
 const scroll=(Math.abs(pos)*2.2+approach*1.6)%1;
 for(let i=0;i<5;i++){const f=((i+scroll)/5),y=lerp(H,bot,Math.pow(f,1.7));
  ctx.strokeStyle=`rgba(200,230,250,${.05+.20*f})`;ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke()}
 // checker tiles, dark border inlay, stone speckle, light reflections
 if(detail){ctx.save();ctx.beginPath();
  ctx.moveTo(0,H);ctx.lineTo(W,H);ctx.lineTo(tankX+tankW,bot);ctx.lineTo(tankX,bot);
  ctx.closePath();ctx.clip();
  for(let r2=0;r2<5;r2++){const f0=((r2+scroll)/5),f1=((r2+1+scroll)/5);
   const y0=lerp(H,bot,Math.pow(f0,1.7)),y1=lerp(H,bot,Math.pow(Math.min(1,f1),1.7));
   for(let c2=-4;c2<4;c2++){if((c2+r2)%2)continue;
    const xa0=W/2+c2*W*.30*(1-f0*.72),xb0=W/2+(c2+1)*W*.30*(1-f0*.72);
    const xa1=W/2+c2*W*.30*(1-f1*.72),xb1=W/2+(c2+1)*W*.30*(1-f1*.72);
    ctx.fillStyle='rgba(190,225,250,.055)';ctx.beginPath();
    ctx.moveTo(xa0,y0);ctx.lineTo(xb0,y0);ctx.lineTo(xb1,y1);ctx.lineTo(xa1,y1);
    ctx.closePath();ctx.fill()}}
  ctx.strokeStyle='rgba(201,163,92,.5)';ctx.lineWidth=2;
  [-1,1].forEach(sd=>{ctx.beginPath();
   ctx.moveTo(W/2+sd*W*.46,H);ctx.lineTo(vx+sd*W*.30,bot);ctx.stroke()});
  for(let i=0;i<90;i++){const sx2=((i*173)%1000)/1000*W;
   const sy2=bot+((i*97)%1000)/1000*(H-bot);
   ctx.fillStyle=`rgba(220,240,255,${.05+((i*13)%10)/90})`;
   ctx.fillRect(sx2,sy2,1.6,1.6)}
  [-.22,.22].forEach(fx=>{const rx=W/2+fx*W;
   const rg=ctx.createLinearGradient(0,bot,0,H);
   rg.addColorStop(0,'rgba(255,232,190,.16)');rg.addColorStop(1,'rgba(255,232,190,0)');
   ctx.fillStyle=rg;ctx.beginPath();
   ctx.moveTo(rx-7,bot);ctx.lineTo(rx+7,bot);ctx.lineTo(rx+30,H);ctx.lineTo(rx-30,H);
   ctx.closePath();ctx.fill()});
  ctx.restore()}
}
let lastDrawTs=0;
// Photographic finishing pass for every scene: split-tone light,
// soft vignette and a whisper of film grain, so flat canvas colour
// reads closer to a photograph. Kept very light for iPhone speed.
function photoGrade(W,H,t,k){
 k=k==null?1:k;
 const wg=ctx.createLinearGradient(0,0,W,H);
 wg.addColorStop(0,'rgba(255,232,190,'+(.07*k*(1-nightF))+')');
 wg.addColorStop(.5,'rgba(255,255,255,0)');
 wg.addColorStop(1,'rgba(8,38,68,'+(.09*k+nightF*.06)+')');
 ctx.fillStyle=wg;ctx.fillRect(0,0,W,H);
 const vg=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*.44,W/2,H/2,
  Math.max(W,H)*.84);
 vg.addColorStop(0,'rgba(0,0,0,0)');
 vg.addColorStop(1,'rgba(2,10,22,'+(.15*k+nightF*.10)+')');
 ctx.fillStyle=vg;ctx.fillRect(0,0,W,H);
 if(!calmMotion()){
  ctx.fillStyle='rgba(255,255,255,.05)';
  const seed=Math.floor(t*12);
  for(let i=0;i<70;i++){
   const gx=((i*173+seed*37)%997)/997*W;
   const gy=((i*311+seed*53)%991)/991*H;
   ctx.fillRect(gx,gy,1.1,1.1)}
 }
}
function draw(ts){requestAnimationFrame(draw);
 // Behind a modal sheet (or hidden tab) the hall only needs a slow refresh:
 // saves battery and keeps the sheet itself buttery on iPhone.
 if(document.hidden)return;
 if(!modal.hidden&&ts-lastDrawTs<90)return;
 const intervalMs=lastDrawTs?ts-lastDrawTs:16;lastDrawTs=ts;
 const drawStart=performance.now();
 const t=ts/1000,dt=Math.min(.05,t-(lastT||t));lastT=t;
 // re-check the Japan clock a few times a minute; nightF below eases
 // the change over ~1s so dawn/dusk never snap
 if(ts-(draw._dnT||0)>15000){draw._dnT=ts;if(syncDayNight())save()}
 updateWeather(dt);
 nightF+=((S.night?1:0)-nightF)*Math.min(1,dt*1.3);
 if(Math.abs(nightF-(S.night?1:0))<.002)nightF=S.night?1:0;
 if(!viewW)resize();
 const W=viewW,H=viewH;if(!W)return;
// first-person: joystick walks/runs the corridor; frontal view steps to the glass
updateMovement(dt);
try{updatePlaceAudio(dt)}catch(e){}
if(mode==='view')approach+=(approachTarget-approach)*Math.min(1,dt*3.4);
viewTrans=Math.max(0,viewTrans-dt*1.7);
const moving=speedNorm>.04;
const bobAmp=3.4;
const bob=(calmMotion()?0:(moving?Math.sin(stepPhase)*bobAmp*(.4+speedNorm):Math.sin(t*1.4)*.8))*(1-sitF*.85); // head bob / breathing, calm when seated
const roll=(moving&&!calmMotion())?Math.sin(stepPhase*.5)*.006:0;
if(mode==='trip'&&trip){drawTrip(W,H,t);if(window.drawFriendsTrip)drawFriendsTrip(W,H,t);adaptQuality(performance.now()-drawStart,intervalMs);return}
if(mode==='fureai'&&fureai){drawFureai(W,H,t,bob);photoGrade(W,H,t,.8);adaptQuality(performance.now()-drawStart,intervalMs);return}
if(mode==='walk'){ctx.save();ctx.translate(W/2,H/2+bob);ctx.rotate(roll);ctx.translate(-W/2,-H/2);
 drawCorridor(W,H,t);if(window.drawFriendsWalk)drawFriendsWalk(W,H,t);ctx.restore();
 photoGrade(W,H,t,.9);
 if(sitting&&sitBench&&sitBench.manpuku)drawManpukuBellySeat(W,H,t);
 if(performance.now()<lagoonTouchFxUntil){ // dolphin touch: reaching hand + hearts
  const f=1-(lagoonTouchFxUntil-performance.now())/2600;
  const hx=W*.72,hy=H*.78-Math.sin(Math.min(1,f*1.6)*Math.PI)*H*.10;
  drawHand(hx,hy,Math.min(86,W*.22),-2.25,'#315a7a',
   {originX:W*1.04,originY:H*1.02,maxArm:Math.min(300,W*.72),spread:.25,curl:.42});
  ctx.save();ctx.fillStyle='rgba(255,140,170,.92)';
  for(let i=0;i<6;i++){const px2=hx-40+i*17+Math.sin(t*3+i*2.1)*7,
    py2=hy-54-((f*90+i*23)%90),r=5+((i*7)%5);
   ctx.beginPath();ctx.moveTo(px2,py2+r*.9);
   ctx.bezierCurveTo(px2-r*1.3,py2-r*.2,px2-r*.55,py2-r*1.25,px2,py2-r*.35);
   ctx.bezierCurveTo(px2+r*.55,py2-r*1.25,px2+r*1.3,py2-r*.2,px2,py2+r*.9);
   ctx.fill()}
  ctx.restore()}
 adaptQuality(performance.now()-drawStart,intervalMs);return}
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
if(cur==='arctic'){ctx.fillStyle='#c3dcee';for(let i=0;i<7;i++){rr(W*i/6-30,waterY-16-(i%3)*8,110,24,12);ctx.fill()}}
if(cur==='river'||cur==='fresh'){ctx.fillStyle='#2e7d4f';for(let i=0;i<9;i++){const x=W*i/8;ctx.fillRect(x,waterY-H*.22,8,H*.22);ctx.beginPath();ctx.arc(x+4,waterY-H*.25,34,0,7);ctx.fill()}}}
// water
if(!photoBg){g=ctx.createLinearGradient(0,waterY,0,H);g.addColorStop(0,a.water[0]);g.addColorStop(1,S.night?'#04101f':a.water[1]);ctx.globalAlpha=.96;ctx.fillStyle=g;ctx.fillRect(-W,waterY,W*3,H-waterY+H);ctx.globalAlpha=1;}
// light rays + depth haze
if(cur!=='deep'){ctx.fillStyle='rgba(255,255,255,.10)';for(let i=0;i<5;i++){ctx.beginPath();const x=W*(.12+i*.2)+Math.sin(t*.3+i)*12;ctx.moveTo(x,waterY);ctx.lineTo(x+46,waterY);ctx.lineTo(x-30,H);ctx.lineTo(x-90,H);ctx.fill()}}
else{const dn=(window.__perfLevel||0)>=1?26:50;for(let i=0;i<dn;i++){ctx.fillStyle=`rgba(140,220,255,${.3+Math.sin(t*2+i)*.3})`;ctx.beginPath();ctx.arc((i*97)%W,waterY+((i*61)%Math.max(1,H-waterY)),1.8,0,7);ctx.fill()}}
// ground / coral silhouettes
if(!photoBg){ctx.fillStyle=cur==='coral'?'#d9b77c':a.ground;ctx.beginPath();ctx.ellipse(W/2,H+30,W*.75,90,0,Math.PI,0);ctx.fill();}
if(cur==='coral'&&!photoBg){['#ff7f9e','#ff9f43','#c56cf0'].forEach((c,i)=>{ctx.strokeStyle=c;ctx.lineWidth=7;for(let k=0;k<6;k++){const x=W*(.08+i*.35+k*.035);ctx.beginPath();ctx.moveTo(x,H);ctx.quadraticCurveTo(x+18,H-55,x-8,H-95-k*7);ctx.stroke()}})}
drawBackdropDetails(W,H,waterY,t,cur,a);
// caustic light dancing on the tank floor (moves, so the volume reads)
if(cur!=='deep'){ctx.save();ctx.strokeStyle='rgba(255,248,210,.20)';ctx.lineWidth=1.6;
 for(let i=0;i<7;i++){const cy2=H*.90+((i*37)%Math.max(20,H*.09));
  ctx.beginPath();for(let x=-20;x<=W+20;x+=22){
   const yy=cy2+Math.sin(x*.045+t*2.2+i*1.9)*3;
   x<=-20?ctx.moveTo(x,yy):ctx.lineTo(x,yy)}ctx.stroke()}ctx.restore()}
// night in the tank: deeper blue water, one pale shaft from above;
// creatures are drawn after this, lit like a night-aquarium exhibit
if(nightF>.01){ctx.fillStyle='rgba(3,16,44,'+(.17*nightF)+')';
 ctx.fillRect(-W,-H,W*3,H*3);
 ctx.fillStyle='rgba(190,230,255,'+(.055*nightF)+')';ctx.beginPath();
 ctx.moveTo(W*.38,waterY);ctx.lineTo(W*.56,waterY);
 ctx.lineTo(W*.74,H);ctx.lineTo(W*.30,H);ctx.closePath();ctx.fill()}
// decor at physical size (cm), same px-per-cm as the creatures
decorInArea(cur).forEach(d=>{const m=DECOR.find(x=>x.id===d.id);
 const cm=(DECOR_CM[m?m.name:'岩']||95)*(d.scale||1);
 const sc=(cm*depthPxPerCm(.45+d.y*.5)/135)/tScale; // decor art is ~135px wide
 ctx.save();ctx.translate(d.x*W-yaw*W*(.02+d.y*.14),d.y*H);
 ctx.scale(sc,sc*yComp);ctx.rotate(d.rot||0);
 if(!(window.drawPhotoDecor&&drawPhotoDecor(m?m.name:'岩',t)))drawDecorReal(m?m.name:'岩',t);
 ctx.restore();
 if(d===selectedDecor||d===dragDecor){ // gold ring: this decor can be dragged now
  const cx2=d.x*W-yaw*W*(.02+d.y*.14),cy2=d.y*H;
  const rx=Math.max(34,cm*depthPxPerCm(.45+d.y*.5)/tScale*.58);
  ctx.save();ctx.strokeStyle='rgba(255,196,64,.95)';ctx.lineWidth=2.4/Math.max(.35,tScale);
  ctx.setLineDash([9/Math.max(.35,tScale),7/Math.max(.35,tScale)]);
  ctx.beginPath();ctx.ellipse(cx2,cy2,rx,rx*.72*yComp,0,0,7);ctx.stroke();ctx.setLineDash([]);
  ctx.fillStyle='rgba(255,196,64,.95)';ctx.beginPath();
  ctx.arc(cx2,cy2-rx*.72*yComp,5/Math.max(.35,tScale),0,7);ctx.fill();ctx.restore()}});
// bubbles only in water: streams from three floor vents, wobbling and
// swelling as they rise, with a specular highlight
bubbles.forEach((b,bi)=>{if((window.__perfLevel||0)>=2&&bi%2)return;
 b.y-=b.s*dt;if(b.y<0)b.y=1;
 const vent=[.18,.5,.82][bi%3]+((bi*37)%11-5)*.006;
 const y=waterY+b.y*(H-waterY);
 const bx=(vent+(b.x-vent)*.25)*W-yaw*W*.10+Math.sin(t*2.2+bi*1.7+b.y*9)*4;
 const br=b.r*(1.30-b.y*.5);
 ctx.strokeStyle='rgba(235,250,255,.60)';ctx.lineWidth=1;
 ctx.beginPath();ctx.arc(bx,y,br,0,7);ctx.stroke();
 ctx.fillStyle='rgba(255,255,255,.65)';
 ctx.beginPath();ctx.arc(bx-br*.35,y-br*.38,br*.26,0,7);ctx.fill()});
// marine snow, back layer: slow specks drifting with the current,
// parallax-shifting least (they sit deep in the tank)
if(cur!=='antarctic'){ctx.fillStyle='rgba(235,248,255,.30)';
 for(let i=0;i<26;i++){const px=((i*.173+t*.0045*(1+(i%3)*.4))%1)*W-yaw*W*.05;
  const py=waterY+(((i*.317+t*.006)%1))*(H-waterY);
  ctx.beginPath();ctx.arc(px,py,.8+(i%3)*.45,0,7);ctx.fill()}}
// food only in water
foods=foods.filter(f=>t-f.t<7);foods.forEach((f,i)=>{const age=t-f.t;
 const sc=(4.5*depthPxPerCm(.8)/22)/tScale*Math.max(.25,1-age/9);
 ctx.save();ctx.globalAlpha=clamp(1.15-age/7,0,1);
 ctx.translate(f.x*W-yaw*W*.12+Math.sin(t*2+i*1.7)*5,
  waterY+clamp(f.y+age*(f.sink==null?.035:f.sink),0,.97)*(H-waterY));
 ctx.scale(sc,sc*yComp);drawFoodReal(0,0,i,t,f.kind);ctx.restore()});
// entities sorted by depth (re-sorted occasionally: depth now drifts)
const _calm=calmMotion();
if(!draw._sortT||t-draw._sortT>2){draw._sortT=t;entities.sort((a,b)=>a.depth-b.depth)}
let _veilStage=0;
entities.forEach(e=>{const sp=e.sp;e.timer-=dt;
// water veils between depth groups (entities draw back-to-front):
// far animals are seen through more water than near-glass ones
while(_veilStage<2&&e.depth>[.48,.72][_veilStage]){_veilStage++;
 ctx.fillStyle=cur==='deep'?'rgba(6,30,66,.12)':'rgba(28,105,170,.09)';
 ctx.fillRect(-W,waterY,W*3,H-waterY)}
const depthForScale=sp.land&&e.mode==='land'?.82:e.depth;
const len=realLengthPx(sp.size,depthPxPerCm(depthForScale)); // screen px, linear
// penguins morph between upright land pose and horizontal swim pose as
// landF eases, instead of snapping shape at the water's edge; birds use
// their perch / float / fly proportions
const [wRatio,hRatio]=sp.type==='bird'
 ?creatureDims(sp,e.birdState==='perch'?'land':e.birdState)
 :sp.type==='penguin'
 ?[lerp(1,.58,e.landF),lerp(.30,1,e.landF)]
 :creatureDims(sp,e.mode);
let w=len*wRatio/tScale,h=len*hRatio/tScale;
const speed=creatureSpeedFrac(sp,e.mode,dim.w)*(.55+e.depth*.45)*motionScale()
 *(e.cruise||1);
// Fresh food draws nearby fish in (gentle steering, no teleporting).
const feedingNow=e.feedUntil&&t<e.feedUntil;
const foodPull=feedingNow?e.feedX:(foods.length&&!sp.land&&sp.size<160?foods[0].x:null);
const halfXF=Math.min(.46,sp.size*wRatio/(2*dim.w));
const xLo=halfXF+.015,xHi=Math.max(xLo,1-halfXF-.015);
// --- natural swim helpers -------------------------------------------
// A turn is a manoeuvre, not a flip: decelerate, foreshorten as the
// body comes around (dir flips mid-turn), then accelerate away.
// Bigger animals take longer and turn wider.
const giant=sp.size>=500;
const startTurn=to=>{if(e.turn>0||to===e.dir)return;
 e.turn=.0001;e.turnTo=to;
 // giants come around in one slow wide manoeuvre, never a quick flip
 e.turnDur=(giant?clamp(2.2+sp.size/600,2.2,4.6)
  :clamp(.38+sp.size/420,.38,1.5))*(_calm?1.25:1)};
const stepTurn=()=>{ // returns speed multiplier while turning
 if(!(e.turn>0)){e.turnF+=(1-e.turnF)*Math.min(1,dt*6);return 1}
 e.turn+=dt/(e.turnDur||.6);
 if(e.turn>=.5&&e.dir!==e.turnTo)e.dir=e.turnTo;
 const minF=giant?.55:.28; // a whale never collapses to 28% of its length
 e.turnF=minF+(1-minF)*Math.abs(Math.cos(Math.PI*Math.min(1,e.turn)));
 if(e.turn>=1){e.turn=0;e.turnF=1;return 1}
 return .18+.82*Math.abs(Math.cos(Math.PI*e.turn))};
// Burst-and-glide: tail thrust comes in pulses; between them the fish
// coasts. Small fish dart, sharks/whales cruise almost steadily,
// jellyfish pulse, bottom dwellers creep then pause.
const glideMul=()=>{
 const ty=sp.type;
 if(ty==='jelly')return .35+.95*Math.pow(Math.max(0,Math.sin(t*1.25+e.ph)),1.5);
 if(['crab','shrimp','lobster','octopus','star','urchin','isopod',
     'cucumber','sponge','tunicate'].includes(ty))
  return Math.pow(.5+.5*Math.sin(t*.32+e.glidePh),2)*1.5;
 if(ty==='shark'||ty==='whale'||ty==='orca'||ty==='dolphin')
  return .88+.20*Math.sin(t*.55+e.glidePh);
 if(ty==='ray'||ty==='turtle')return .55+.70*Math.pow(.5+.5*Math.sin(t*.8+e.glidePh),1.4);
 const f=sp.size<25?1.15:sp.size>150?.5:.8;
 return .42+.95*Math.pow(.5+.5*Math.sin(t*f+e.glidePh),1.6)};
if(sp.type==='bird'){
 // A cormorant is not a fish: it perches on the shore (wings spread to
 // dry, as cormorants do), flies low across the water, floats ON the
 // surface paddling, then flies back. It never cruises underwater.
 e.mode='land';e.landF=1;e.gaitAmp=0;e.turn=0;e.turnF=1;
 e.birdT=(e.birdT||0)+dt;
 const altPerch=.37,altFloat=.20; // centre height, in body lengths
 const startFlight=next=>{e.birdState='fly';e.birdNext=next;e.birdT=0;
  e.birdFromX=e.x;
  e.birdToX=next==='float'
   ?(e.x<.5?.64+Math.random()*.16:.20+Math.random()*.16)
   :(e.x<.5?.16+Math.random()*.14:.70+Math.random()*.14);
  e.dir=e.birdToX>=e.birdFromX?1:-1;
  e.birdFromAlt=e.birdAlt;e.birdToAlt=next==='float'?altFloat:altPerch;
  e.birdDur=3.4+Math.abs(e.birdToX-e.birdFromX)*2.4};
 if(e.birdState==='fly'){
  const p=clamp(e.birdT/e.birdDur,0,1),es=p*p*(3-2*p);
  e.x=lerp(e.birdFromX,e.birdToX,es);
  e.birdAlt=lerp(e.birdFromAlt,e.birdToAlt,es)+Math.sin(Math.PI*p)*.42;
  e.flapPh=(e.flapPh||0)+dt*9.5;
  e.pitch=Math.cos(Math.PI*p)*.34; // climb, level, descend
  e.vx=(e.birdToX-e.birdFromX)/e.birdDur;e.wingDry=0;
  if(p>=1){e.birdState=e.birdNext;e.birdT=0;e.birdAlt=e.birdToAlt;
   e.pitch=0;e.vx=0;
   e.birdDur=e.birdState==='float'?9+Math.random()*6:7+Math.random()*6}
 }else if(e.birdState==='float'){
  const turnMul=stepTurn();
  const want=e.dir*speed*1.15*turnMul; // slow paddling on the surface
  e.vx+=(want-e.vx)*Math.min(1,dt*1.8);e.x+=e.vx*dt;
  if(e.x<=xLo){e.x=xLo;startTurn(1)}
  if(e.x>=xHi){e.x=xHi;startTurn(-1)}
  e.birdAlt=altFloat+Math.sin(t*1.35+e.ph)*.012; // riding the ripple
  const dip=(t+e.ph*2)%7; // now and then it dips its head, body stays up
  e.pitch=(dip>5.2&&dip<6.1)?-.20*Math.sin((dip-5.2)/.9*Math.PI):0;
  e.wingDry=0;
  if(e.birdT>e.birdDur)startFlight('perch');
 }else{ // perch
  e.birdAlt=altPerch;
  e.x=clamp(e.x+Math.sin(t*.8+e.ph)*dt*.0035,.10,.90); // tiny shuffle
  e.vx=0;e.pitch=Math.sin(t*.6+e.ph)*.05;
  const cyc=(t+e.ph*3)%11; // wing-drying spread, a cormorant signature
  e.wingDry=(cyc>6&&cyc<9.2)?Math.sin((cyc-6)/3.2*Math.PI):0;
  if(e.birdT>e.birdDur)startFlight('float');
 }
 e.birdPose=e.birdState;e.y=waterY/H}
else if(sp.land){
 const landOnly=sp.type==='bear'||sp.type==='fox';
 if(landOnly)e.landTarget=1;
 else if(e.timer<0){e.landTarget=e.landTarget?0:1;e.timer=6+Math.random()*8}
 // landF eases 0..1 so animals climb in/out instead of popping between
 // poses; the pose itself follows landF, so a penguin is only drawn
 // swimming once it is actually in the water (and upright on shore)
 e.landF+=(e.landTarget-e.landF)*Math.min(1,dt*1.6);
 e.mode=e.landF>.5?'land':'water';
 if(feedingNow&&Math.abs(e.feedX-e.x)>.04)startTurn(e.feedX>e.x?1:-1);
 const turnMul=stepTurn();
  // steps pulse the speed (push, then settle) instead of a time sine
 const want=e.dir*speed*(feedingNow?1.5:1)*lerp(1,.5,e.landF)*turnMul
  *lerp(glideMul(),.78+.42*Math.sin((e.gaitPh||0)*2),e.landF);
 e.vx+=(want-e.vx)*Math.min(1,dt*2.4);
 e.x+=e.vx*dt;
 if(e.landF>.5){
  e.gaitPh=(e.gaitPh||e.ph)+Math.abs(e.vx)*dim.w/gaitStrideCm(sp)*Math.PI*2*dt;
  e.gaitAmp=clamp(Math.abs(e.vx)*dim.w/(sp.size*.20),0,1)*e.landF;
  e.gaitKind=gaitKindOf(sp)}else e.gaitAmp=0;
 if(e.x<=xLo){e.x=xLo;startTurn(1)}
 if(e.x>=xHi){e.x=xHi;startTurn(-1)}
 e.pitch+=(0-e.pitch)*Math.min(1,dt*3);
 e.y=waterY/H} // centre computed below from the shore/waterline, not e.y
else if(sp.type==='garden_eel'){e.y=.96;e.dir=1;e.turnF=1;
 // mostly up and swaying; now and then one ducks into the sand,
 // and all of them retract when you press close to the glass
 if(e.timer<0){e.retractTo=Math.random()<.35?.55+Math.random()*.45:0;
  e.timer=4+Math.random()*7}
 const wantR=ap>.72?1:(e.retractTo||0);
 e.retract=(e.retract||0)+(wantR-(e.retract||0))*Math.min(1,dt*3)}
else{
 const halfYF=Math.min(.46,sp.size*hRatio/(2*dim.h));
 const minY=waterY/H+halfYF+.015,maxY=Math.max(minY,1-halfYF-.015);
 // steering: food first, then school cohesion for small fish
 let spMul=1;
 if(foodPull!=null){const dx=foodPull-e.x;
  if(Math.abs(dx)>.03){startTurn(dx>0?1:-1);spMul=1.55}}
 else if(sp.size<25){const leader=entities.find(o=>o!==e&&o.sp===sp);
  if(leader&&leader.dir!==e.dir&&Math.random()<dt*.6)startTurn(leader.dir)}
 // Anticipate the glass: begin the turn before touching it. The trigger
 // zone is measured from the centre's actual travel range -- the old
 // size/dim.w term exceeded the whole range for a whale nearly as long
 // as the tank, so BOTH directions triggered forever and the whale
 // turned perpetually in place (it looked like rotation).
 const travel=Math.max(0,xHi-xLo);
 const lookAhead=xLo+Math.min(.06,travel*.25)+Math.abs(e.vx)*.9;
 if(e.dir<0&&e.x<lookAhead)startTurn(1);
 if(e.dir>0&&e.x>1-lookAhead)startTurn(-1);
 const turnMul=stepTurn();
 const want=e.dir*speed*spMul*glideMul()*turnMul;
 // acceleration: small fish dart, giants build speed slowly
 const accel=sp.size<25?3.6:sp.size>250?.75:1.7;
 e.vx+=(want-e.vx)*Math.min(1,dt*accel);
 e.x+=e.vx*dt;
 if(e.x<xLo){e.x=xLo;e.vx=Math.max(0,e.vx);startTurn(1)}
 if(e.x>xHi){e.x=xHi;e.vx=Math.min(0,e.vx);startTurn(-1)}
 // vertical wander inside the species' own layer
 e.wanderT-=dt;
 const bottom=['crab','shrimp','lobster','octopus','star','urchin',
  'isopod','cucumber','sponge','tunicate'].includes(sp.type);
 if(e.wanderT<0){e.wanderT=4+Math.random()*6;
  const band=bottom?0:sp.type==='jelly'?.16:sp.type==='ray'?.035:.11;
  e.targetY=clamp(e.homeY+(Math.random()*2-1)*band,minY,maxY)}
 let targetY=feedingNow?clamp(e.feedY,minY,maxY):foodPull!=null?clamp(e.homeY-.12,minY,maxY):e.targetY;
 if(sp.size<25){const leader=entities.find(o=>o!==e&&o.sp===sp);
  if(leader)targetY=clamp(leader.y+(e.ph%1-.5)*.05,minY,maxY)}
 const wantVy=clamp((targetY-e.y)*.30,-.035,.035);
 e.vy+=(wantVy-e.vy)*Math.min(1,dt*1.1);
 e.y+=e.vy*dt+Math.sin(t*.4+e.ph)*.00022;
 if(sp.type==='jelly')e.y+=Math.sin(t*1.25+e.ph)*.00085; // pulse drift
 e.y=clamp(e.y,minY,maxY);
 // nose pitches with the climb/sink, eases back to level
 const wantPitch=clamp(-e.vy*5.2,giant?-.08:-.30,giant?.08:.30);
 e.pitch+=(wantPitch-e.pitch)*Math.min(1,dt*2.6);
 // slow depth drift around the home depth (parallax + size breathe)
 const depthWant=clamp(e.depthHome+Math.sin(t*.07+e.glidePh)*.055
  +Math.sin(t*.023+e.ph)*.035,.08,1);
 e.depth+=(depthWant-e.depth)*Math.min(1,dt*.35)}
// tail beat follows actual speed: fast surge = fast wag, glide = slow
const speedRatio=clamp(Math.abs(e.vx)/Math.max(.0001,speed),0,1.7);
e.wagPh=(e.wagPh||e.ph)+dt*wagFreq(sp,e.mode)*(.30+.85*speedRatio)
 *(_calm?.8:1);
const x=e.x*W-yaw*W*(.02+e.depth*.16);
// Land animals are grounded by their feet: sprite bottom rests on the
// shore at the waterline (waterY, where the fresh backdrop's own waterline
// is aligned). Swimming, the waterline cuts the body instead of the whole
// animal hovering above the surface. Offsets are half sprite heights in
// body-lengths (screen px = offset*len, tank units = that / yScale).
const gOff={capybara:.32,penguin:.48,otter:.14,seal:.14,bear:.27,fox:.32,salamander:.13,bird:.37}[sp.type]||.25;
const landCentreY=waterY+(3-gOff*len)/yScale;
const swimCentreY=waterY+(sp.type==='capybara'?.10:.06)*len/yScale
 +Math.sin(t*.55+e.ph)*2/yScale;
// bird centre rides birdAlt body-lengths above the waterline: feet on
// the shore when perched, belly in the surface when floating, clear
// of the water when flying -- never below the surface like a fish
const y=sp.type==='bird'?waterY-(e.birdAlt||.37)*len/yScale
 :sp.land?swimCentreY+(landCentreY-swimCentreY)*e.landF
 :e.y*H+Math.sin(t*.9+e.ph)*2/yScale
  +(sp.type==='garden_eel'?(e.retract||0)*h*.45:0);
if(x<-w||x>W+w||y<-h||y>H+h)return; // off-glass cull
// cast shadow on the tank floor: grounds the fish in the volume.
// Back animals shadow higher on the floor plane, near ones lower and
// darker; the higher the animal swims, the softer and fainter it gets.
{const shY=sp.land?waterY+5/yScale:lerp(H*.905,H*.975,e.depth);
 const above=clamp((shY-y)/H,0,.8);
 // a flying bird's shadow on the water spreads out and fades
 const birdSh=sp.type==='bird'?clamp(1.15-(e.birdAlt||.37)*.85,.32,1):1;
 const shA=(sp.land?.30:clamp(.30-above*.34,.05,.30)*(.55+e.depth*.45))*birdSh;
 const shW=w*(.38+e.depth*.16)*(sp.type==='bird'?1+(e.birdAlt||.37)*.35:1);
 const shG=ctx.createRadialGradient(x+w*.05,shY,1,x+w*.05,shY,Math.max(4,shW));
 shG.addColorStop(0,`rgba(2,16,30,${shA})`);shG.addColorStop(1,'rgba(2,16,30,0)');
 ctx.save();ctx.fillStyle=shG;ctx.beginPath();
 ctx.ellipse(x+w*.05,shY,Math.max(4,shW),Math.max(1.4/tScale,w*.055),0,0,7);
 ctx.fill();ctx.restore()}
ctx.save();ctx.translate(x,y);ctx.scale(1,yComp);ctx.globalAlpha=1; // never translucent
ctx.rotate(-e.dir*(e.pitch||0)+(e.turn>0?Math.sin(Math.PI*e.turn)*.045*(e.turnTo||e.dir):0));
ctx.scale(e.turnF==null?1:e.turnF,1);
e.flap=(sp.type==='ray'||sp.type==='turtle')?1:0;
fishShape(e,w,h,t);ctx.restore();
// surface contact: a floating bird (and land animals swimming with
// their backs out) sits IN the waterline -- translucent water over
// the submerged belly/legs plus expanding ripple rings, so nothing
// reads as hovering over, or cruising under, the surface
if((sp.type==='bird'&&e.birdState==='float')
 ||(sp.land&&sp.type!=='bird'&&e.landF<.5)){
 ctx.save();
 if(sp.type==='bird'){ctx.fillStyle='rgba(70,160,190,.38)';
  ctx.beginPath();
  ctx.ellipse(x,waterY+4/yScale,w*.54,h*.30/yComp,0,0,Math.PI);
  ctx.fill()}
 ctx.strokeStyle='rgba(255,255,255,.55)';ctx.lineWidth=1.4/tScale;
 for(let i=0;i<3;i++){const rp=((t*.45+i/3+e.ph)%1);
  ctx.globalAlpha=.55*(1-rp);
  ctx.beginPath();
  ctx.ellipse(x,waterY+3/yScale,w*(.34+rp*.42),(3+rp*5)/yScale,0,0,7);
  ctx.stroke()}
 ctx.restore()}});
// caustic light dancing on the floor in FRONT of the back animals +
// a sparse front layer of marine snow (strongest parallax specks)
if(cur!=='deep'&&cur!=='antarctic'){ctx.save();
 ctx.strokeStyle='rgba(255,248,210,.16)';ctx.lineCap='round';
 for(let i=0;i<5;i++){ctx.lineWidth=2.2;ctx.beginPath();
  const cy3=H*(.90+i*.022);
  for(let x2=-20;x2<=W+20;x2+=24)
   ctx.lineTo(x2-yaw*W*.18,cy3+Math.sin(x2*.05+t*2.6+i*2.1)*3.2);
  ctx.stroke()}
 ctx.restore()}
if(cur!=='antarctic'){ctx.fillStyle=cur==='arctic'?'rgba(200,232,250,.22)':'rgba(240,252,255,.38)';
 for(let i=0;i<12;i++){const px=((i*.271+t*.009)%1)*W-yaw*W*.22;
  const py=waterY+(((i*.419+t*.010)%1))*(H-waterY);
  ctx.beginPath();ctx.arc(px,py,1.1+(i%2)*.7,0,7);ctx.fill()}}
// foreground rock/kelp right behind the glass: strongest parallax layer,
// kept to the edges so it frames the tank instead of hiding the fish
{ctx.save();const fgX=yaw*W*.24;
 [[-.02,1],[1.02,-1]].forEach(([fx,dir])=>{
  const bx=fx*W-fgX;
  ctx.fillStyle=cur==='arctic'?'rgba(120,168,205,.50)':cur==='antarctic'?'rgba(226,244,252,.55)':'rgba(3,22,36,.42)';
  ctx.beginPath();ctx.ellipse(bx,H*1.02,W*.17,H*.20,0,Math.PI,0);ctx.fill();
  if(cur!=='deep'&&cur!=='arctic'&&cur!=='antarctic'){
   ctx.strokeStyle='rgba(3,30,34,.40)';ctx.lineCap='round';
   for(let j=0;j<4;j++){ctx.lineWidth=5-j*.7;
    const kx=bx+dir*(6+j*13);
    ctx.beginPath();ctx.moveTo(kx,H);
    ctx.quadraticCurveTo(kx+Math.sin(t*1.2+j*2)*10,H*.78,
     kx+Math.sin(t*.9+j*1.7)*16,H*.60-j*H*.035);ctx.stroke()}}});
 ctx.restore()}
if(!entities.length){ctx.save();ctx.textAlign='center';
 ctx.fillStyle='rgba(5,22,36,.82)';rr(W/2-104,H*.52,208,46,12);ctx.fill();
 ctx.strokeStyle='rgba(201,163,92,.75)';ctx.lineWidth=1.3;ctx.stroke();
 ctx.fillStyle='#fdf6e3';ctx.font='600 16px "Hiragino Mincho ProN","Yu Mincho",serif';
 ctx.fillText('この水槽は準備中',W/2,H*.52+29);ctx.restore()}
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
// silicone panel seams + faint reflected hanging sign on the glass
ctx.globalAlpha=1;ctx.strokeStyle='rgba(190,235,250,.28)';ctx.lineWidth=2;
[.25,.5,.75].forEach(f=>{const sx=tankX+tankW*f;
 ctx.beginPath();ctx.moveTo(sx,top+12);ctx.lineTo(sx,bot-12);ctx.stroke();
 ctx.strokeStyle='rgba(10,40,60,.35)';ctx.lineWidth=1;
 ctx.beginPath();ctx.moveTo(sx+2,top+12);ctx.lineTo(sx+2,bot-12);ctx.stroke();
 ctx.strokeStyle='rgba(190,235,250,.28)';ctx.lineWidth=2});
ctx.globalAlpha=.10-ap*.04;ctx.fillStyle='#e8f4fb';
rr(W*.5-74-yaw*W*.14,top+tankH*.10,148,30,8);ctx.fill();
ctx.globalAlpha=.16-ap*.06;ctx.fillStyle='#c9a35c';
rr(W*.5-58-yaw*W*.14,top+tankH*.10+12,116,4,2);ctx.fill();
ctx.globalAlpha=1;
// condensation droplets low on the glass
if((window.__perfLevel||0)<2){for(let i=0;i<46;i++){
 const dx=tankX+((i*173)%1000)/1000*tankW;
 const dy=bot-6-((i*97)%1000)/1000*tankH*.20;
 const dr=1+((i*13)%10)/6;
 ctx.fillStyle='rgba(225,248,255,.5)';ctx.beginPath();ctx.arc(dx,dy,dr,0,7);ctx.fill();
 ctx.fillStyle='rgba(255,255,255,.85)';ctx.beginPath();
 ctx.arc(dx-dr*.35,dy-dr*.35,dr*.38,0,7);ctx.fill()}}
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
// frame clamps + bolts along top and bottom rails
for(let i=0;i<9;i++){const fx=tankX+tankW*(i+.5)/9;
 [top+8,bot-8].forEach(fy=>{if(fx<-20||fx>W+20)return;
  ctx.fillStyle='#2c465c';rr(fx-9,fy-5,18,10,3);ctx.fill();
  ctx.fillStyle='#c9d8e2';ctx.beginPath();ctx.arc(fx,fy,2.6,0,7);ctx.fill();
  ctx.fillStyle='rgba(255,255,255,.9)';ctx.beginPath();ctx.arc(fx-.8,fy-.8,1,0,7);ctx.fill()})}
// sill ledge below the glass, catching tank light
const sillG=ctx.createLinearGradient(0,bot,0,bot+26);
sillG.addColorStop(0,'#3d647e');sillG.addColorStop(.22,'#1d4a6a');
sillG.addColorStop(.55,'#123650');sillG.addColorStop(1,'#050f1a');
ctx.fillStyle='rgba(0,0,0,.5)';rr(tankX-8,bot+24,tankW+16,10,6);ctx.fill();
ctx.fillStyle=sillG;rr(tankX-10,bot+5,tankW+20,24,8);ctx.fill();
ctx.fillStyle='rgba(190,235,255,.5)';rr(tankX-10,bot+5,tankW+20,3.4,2);ctx.fill();
ctx.strokeStyle='rgba(201,163,92,.45)';ctx.lineWidth=1.2;
ctx.beginPath();ctx.moveTo(tankX-6,bot+17);ctx.lineTo(tankX+tankW+6,bot+17);ctx.stroke();
ctx.restore();
// double handrail in front of the glass (only when not pressed close)
if(ap<.55){ctx.save();ctx.globalAlpha=Math.min(1,(.55-ap)/.3);
 const railY=bot+64,railY2=bot+96;
 ctx.fillStyle='rgba(0,0,0,.38)';ctx.beginPath();
 ctx.ellipse(W/2,railY2+34,W*.46,10,0,0,7);ctx.fill();
 for(let i=0;i<7;i++){const px=W*(.08+i*.14);
  ctx.strokeStyle='#33424f';ctx.lineWidth=5;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(px,railY);ctx.lineTo(px,railY2+30);ctx.stroke();
  ctx.strokeStyle='rgba(220,242,255,.5)';ctx.lineWidth=1.6;
  ctx.beginPath();ctx.moveTo(px-1.6,railY);ctx.lineTo(px-1.6,railY2+30);ctx.stroke();
  ctx.fillStyle='#1a2a38';ctx.beginPath();ctx.ellipse(px,railY2+32,13,4,0,0,7);ctx.fill()}
 ctx.strokeStyle='rgba(0,0,0,.45)';ctx.lineWidth=11;ctx.lineCap='round';
 ctx.beginPath();ctx.moveTo(W*.04,railY+4);ctx.lineTo(W*.96,railY+4);ctx.stroke();
 ctx.strokeStyle='#7a5636';ctx.lineWidth=10;
 ctx.beginPath();ctx.moveTo(W*.04,railY);ctx.lineTo(W*.96,railY);ctx.stroke();
 ctx.strokeStyle='rgba(255,226,180,.75)';ctx.lineWidth=2.6;
 ctx.beginPath();ctx.moveTo(W*.04,railY-3.4);ctx.lineTo(W*.96,railY-3.4);ctx.stroke();
 ctx.strokeStyle='#8aa8b8';ctx.lineWidth=4;
 ctx.beginPath();ctx.moveTo(W*.04,railY2);ctx.lineTo(W*.96,railY2);ctx.stroke();
 ctx.strokeStyle='rgba(255,255,255,.7)';ctx.lineWidth=1.4;
 ctx.beginPath();ctx.moveTo(W*.04,railY2-1.4);ctx.lineTo(W*.96,railY2-1.4);ctx.stroke();
 ctx.restore()}
// passing pillar between tanks (sweeps across your view as you look around)
const frac2=clamp(yaw,-1,1)*.42;
if(Math.abs(frac2)>.13){const px=W/2-frac2*W*1.18,pw=W*(.055+Math.abs(frac2)*.13);
 const pg=ctx.createLinearGradient(px-pw/2,0,px+pw/2,0);
 pg.addColorStop(0,'#07182a');pg.addColorStop(.5,'#17415f');pg.addColorStop(1,'#051222');
 ctx.fillStyle=pg;ctx.beginPath();ctx.moveTo(px-pw*.62,0);ctx.lineTo(px+pw*.62,0);
 ctx.lineTo(px+pw*.5,H);ctx.lineTo(px-pw*.5,H);ctx.closePath();ctx.fill();
 // recessed panel + brass inlay
 ctx.strokeStyle='rgba(190,220,240,.28)';ctx.lineWidth=1.4;
 ctx.strokeRect(px-pw*.34,H*.16,pw*.68,H*.62);
 ctx.strokeStyle='rgba(201,163,92,.75)';ctx.lineWidth=2;
 ctx.beginPath();ctx.moveTo(px,H*.18);ctx.lineTo(px,H*.76);ctx.stroke();
 // capital and base
 ctx.fillStyle='#1d425f';ctx.fillRect(px-pw*.72,H*.055,pw*1.44,16);
 ctx.fillStyle='rgba(201,163,92,.85)';ctx.fillRect(px-pw*.72,H*.055+16,pw*1.44,3);
 ctx.fillStyle='#122c42';ctx.fillRect(px-pw*.66,H*.90,pw*1.32,H*.10);
 ctx.fillStyle='rgba(201,163,92,.7)';ctx.fillRect(px-pw*.66,H*.90,pw*1.32,3);
 // sconce fixture with wall wash
 const wash2=ctx.createRadialGradient(px,H*.20,2,px,H*.20,86);
 wash2.addColorStop(0,'rgba(255,226,170,.45)');wash2.addColorStop(1,'rgba(255,226,170,0)');
 ctx.fillStyle=wash2;ctx.fillRect(px-86,H*.20-86,172,172);
 ctx.fillStyle='#22384c';rr(px-4,H*.20-18,8,36,3);ctx.fill();
 ctx.fillStyle='rgba(38,52,62,.97)';ctx.beginPath();
 ctx.moveTo(px-15,H*.20-4);ctx.lineTo(px-6,H*.20-20);ctx.lineTo(px+6,H*.20-20);ctx.lineTo(px+15,H*.20-4);
 ctx.closePath();ctx.fill();
 ctx.fillStyle='rgba(255,232,180,.98)';ctx.beginPath();
 ctx.ellipse(px,H*.20+2,5.6,7.6,0,0,7);ctx.fill();
 drawGlow(px,H*.20,38,.85)}
// other visitors in front of you; you walk past them as you approach the glass
if(ap<.82){ctx.save();ctx.globalAlpha=Math.min(1,(.82-ap)/.5)*.97;
 // visitors stand between you and the glass: closer than the tank, so a
 // slightly larger px-per-cm, on the same linear scale as the creatures
 drawVisitorsReal(W,H,t,pxPerCm*lerp(1.5,.92,ap));ctx.restore()}
// sign plate above the tank + hall minimap + controls hint
ctx.save();ctx.textAlign='center';
if(ap<.86){ctx.globalAlpha=Math.min(1,(.86-ap)/.3);
 const signY=Math.max(92,top-52);
 // suspension rods + ceiling mounts + drop shadow
 ctx.strokeStyle='#5a7688';ctx.lineWidth=3;
 [-84,84].forEach(dx=>{ctx.beginPath();
  ctx.moveTo(W*.5+dx,signY-34);ctx.lineTo(W*.5+dx,signY);ctx.stroke();
  ctx.fillStyle='#2c465c';ctx.beginPath();ctx.ellipse(W*.5+dx,signY-34,9,3.4,0,0,7);ctx.fill();
  ctx.fillStyle='#c9d8e2';ctx.beginPath();ctx.arc(W*.5+dx,signY-2,2.6,0,7);ctx.fill()});
 ctx.fillStyle='rgba(0,0,0,.45)';rr(W*.5-114,signY+6,236,44,12);ctx.fill();
 const signG=ctx.createLinearGradient(0,signY,0,signY+44);
 signG.addColorStop(0,'#16405f');signG.addColorStop(.55,'#0d304e');signG.addColorStop(1,'#082238');
 ctx.fillStyle=signG;rr(W*.5-118,signY,236,44,12);ctx.fill();
 ctx.strokeStyle='rgba(201,163,92,.9)';ctx.lineWidth=1.6;ctx.stroke();
 ctx.strokeStyle='rgba(232,207,150,.4)';ctx.lineWidth=1;rr(W*.5-113,signY+5,226,34,9);ctx.stroke();
 ctx.save();rr(W*.5-118,signY,236,44,12);ctx.clip();
 ctx.fillStyle='rgba(255,255,255,.12)';ctx.beginPath();
 ctx.moveTo(W*.5-118,signY+44);ctx.lineTo(W*.5-30,signY);
 ctx.lineTo(W*.5+6,signY);ctx.lineTo(W*.5-82,signY+44);ctx.closePath();ctx.fill();
 ctx.restore();
 [[-108,8],[108,8],[-108,36],[108,36]].forEach(([dx,dy])=>{
  ctx.fillStyle='#c9a35c';ctx.beginPath();ctx.arc(W*.5+dx,signY+dy,2,0,7);ctx.fill()});
 ctx.fillStyle='#fdf6e3';ctx.font='600 19px "Hiragino Mincho ProN","Yu Mincho",serif';
 ctx.fillText(a.name+(cur==='pacific'?' ・ ショープール':''),W*.5,Math.max(92,top-52)+24);
 ctx.font='11px sans-serif';ctx.fillStyle='#c9a35c';ctx.fillText(a.desc,W*.5,Math.max(92,top-52)+38);
 ctx.globalAlpha=1}
AREAS.forEach((ar,i)=>{const mx2=W*.5+(i-(AREAS.length-1)/2)*30,my=H-196;
 ctx.fillStyle=i===areaIndex(cur)?'#ffb020':'rgba(255,255,255,.45)';
 ctx.beginPath();ctx.arc(mx2,my,i===areaIndex(cur)?6.5:4.2,0,7);ctx.fill()});

ctx.restore();
// night rim: the glass edge itself glows aqua in the dark hall
if(nightF>.01){ctx.save();
 ctx.strokeStyle='rgba(110,215,250,'+(.13*nightF)+')';ctx.lineWidth=15;
 rr(tankX,top,tankW,tankH,lerp(20,6,ap));ctx.stroke();
 ctx.strokeStyle='rgba(150,230,255,'+(.30*nightF)+')';ctx.lineWidth=4;
 rr(tankX,top,tankW,tankH,lerp(20,6,ap));ctx.stroke();ctx.restore()}
// glass reflection
const gg=ctx.createLinearGradient(0,0,W,H);gg.addColorStop(0,'rgba(255,255,255,.16)');gg.addColorStop(.35,'rgba(255,255,255,0)');gg.addColorStop(1,'rgba(255,255,255,.07)');ctx.save();rr(tankX,top,tankW,tankH,lerp(20,6,ap));ctx.clip();ctx.fillStyle=gg;ctx.fillRect(0,0,W,H);ctx.restore();const vg=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*.34,W/2,H/2,Math.max(W,H)*.78);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,12,28,.34)');ctx.fillStyle=vg;ctx.fillRect(0,0,W,H);ctx.fillStyle='rgba(255,255,255,.10)';ctx.beginPath();ctx.moveTo(W*.08,0);ctx.lineTo(W*.30,0);ctx.lineTo(W*.10,H);ctx.lineTo(-W*.04,H);ctx.closePath();ctx.fill();
if(viewTrans>0){ctx.fillStyle=`rgba(3,14,26,${viewTrans*.42})`;ctx.fillRect(0,0,W,H)}
photoGrade(W,H,t,.7);
if(showAnim)drawShow(W,H,t);
ctx.restore();adaptQuality(performance.now()-drawStart,intervalMs)}
requestAnimationFrame(draw);
// --- Show: stadium pool ringed by stands, trainer signals, real repertoire ---
// Dolphin: hurdle jump / spin jump / ball-touch high jump / trainer ride.
// Orca: sky rocket / tail splash on the audience / high jump / rostrum ride.
function whistle(){if(!AC||S.muted)return;try{const o=AC.createOscillator(),g=AC.createGain();
 o.type='sine';o.frequency.setValueAtTime(2350,AC.currentTime);
 o.frequency.exponentialRampToValueAtTime(2900,AC.currentTime+.09);
 g.gain.setValueAtTime(.032,AC.currentTime);g.gain.exponentialRampToValueAtTime(.0001,AC.currentTime+.16);
 o.connect(g).connect(sfxBus||master);o.start();o.stop(AC.currentTime+.18)}catch(e){}}
function splashSound(big){if(!AC||S.muted)return;try{
 const len=AC.sampleRate*.5,buf=AC.createBuffer(1,len,AC.sampleRate),d=buf.getChannelData(0);
 for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,1.6);
 const src=AC.createBufferSource();src.buffer=buf;
 const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=big?900:1400;
 const g=AC.createGain(),t0=AC.currentTime,peak=big?.16:.09;
 g.gain.setValueAtTime(.0001,t0);
 g.gain.exponentialRampToValueAtTime(peak,t0+.025);
 g.gain.exponentialRampToValueAtTime(.0001,t0+.45);
 src.connect(f).connect(g).connect(sfxBus||master);src.start(t0);
 if(big)duckAudio(.55,.7)}catch(e){}}
function drawTrainer(x,y,h,pose,t){
 if(window.drawTrainerSprite&&drawTrainerSprite(x,y,h,pose,t))return;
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
  wave:[[-9,-72,-17,-46],[9,-72,22,-94+Math.sin(t*4.5)*4]]}[pose]||[[-9,-72,-17,-46],[9,-72,17,-46]];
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
 // Nearest stand rows: photoreal visitor sprites over the drawn crowd,
 // CLIPPED at the seat front (H*.435). They are seated in the stand, so
 // their legs/feet must never dangle below it over the pool deck.
 if(window.drawPersonSprite){ctx.save();ctx.beginPath();
  ctx.rect(0,0,W,H*.435);ctx.clip();
  const crowdSpr=[3,4,1,5,6,7,3]; // watching / photographing the show
  for(let i=0;i<7;i++){const x=W*(i+.5)/7+Math.sin(i*7)*8;
   const bob=Math.abs(Math.sin(t*(1.6+excite*1.8)+i*2.1))*(3+excite*7);
   drawPersonSprite('visitor-'+crowdSpr[i],x,H*.455-bob,H*.30,i%2===0,.96)}
  ctx.restore()}
 // tiered stands wrapping the pool: rows of people, arms up when excited
 const skins=['#f2c49b','#e8b88a','#d99e6a','#f7cf9f'],tops=['#315a7a','#e85a6a','#2e7d6b','#f2b83a','#5a4a7a','#e8ecee','#c0392b','#1b7fae'];
 for(let row=0;row<5;row++){const y=H*(.155+row*.052),n=26-row*2,sc=.62+row*.17;
  ctx.fillStyle=row%2?'rgba(16,44,68,.92)':'rgba(22,58,86,.92)';
  ctx.fillRect(0,y+13*sc,W,15*sc);
  for(let i=0;i<n;i++){const seed=(row*31+i*17)%97;
   const x=W*(i+.5)/n+Math.sin(seed)*4,bob=Math.abs(Math.sin(t*(1.5+excite*1.7)+seed))*2.8*sc*(0.4+excite);
   const hy=y-bob;
   ctx.fillStyle=tops[seed%tops.length];
   rr(x-6.4*sc,hy,12.8*sc,15*sc,4*sc);ctx.fill();
   ctx.fillStyle=skins[seed%skins.length];
   ctx.beginPath();ctx.arc(x,hy-4.6*sc,4.9*sc,0,7);ctx.fill();
   ctx.fillStyle='rgba(30,22,16,.9)';
   ctx.beginPath();ctx.arc(x,hy-6.2*sc,4.9*sc,Math.PI,0);ctx.fill();
   if(excite>.45&&(seed%3!==0)){ctx.strokeStyle=tops[seed%tops.length];ctx.lineWidth=3.4*sc;ctx.lineCap='round';
    const wv=Math.sin(t*5+seed)*2.4*sc;
    ctx.beginPath();ctx.moveTo(x-5*sc,hy+3*sc);ctx.lineTo(x-10*sc,hy-9*sc+wv);
    ctx.moveTo(x+5*sc,hy+3*sc);ctx.lineTo(x+10*sc,hy-9*sc-wv);ctx.stroke()}}}
 // stand front wall below the seats: covers every leg/foot, with a brass
 // handrail and panel seams, down to the poncho soak-zone band
 const fy0=H*.435,fy1=H*.548;
 const fg2=ctx.createLinearGradient(0,fy0,0,fy1);
 fg2.addColorStop(0,'#16405f');fg2.addColorStop(.18,'#0d304e');fg2.addColorStop(1,'#071f34');
 ctx.fillStyle=fg2;ctx.fillRect(0,fy0,W,fy1-fy0);
 ctx.fillStyle='rgba(255,240,205,.85)';ctx.fillRect(0,fy0,W,2.4);
 ctx.strokeStyle='rgba(201,163,92,.75)';ctx.lineWidth=2.2;ctx.lineCap='round';
 ctx.beginPath();ctx.moveTo(0,fy0+7);ctx.lineTo(W,fy0+7);ctx.stroke();
 ctx.strokeStyle='rgba(170,215,245,.20)';ctx.lineWidth=1.2;
 for(let i=0;i<=8;i++){ctx.beginPath();ctx.moveTo(W*i/8,fy0+12);
  ctx.lineTo(W*i/8,fy1-6);ctx.stroke()}
 ctx.strokeStyle='rgba(170,215,245,.14)';
 ctx.beginPath();ctx.moveTo(0,(fy0+fy1)/2);ctx.lineTo(W,(fy0+fy1)/2);ctx.stroke()}

function splashBurst(x,y,scale,phase,big){
 // deterministic droplets with gravity + mist + expanding ripples
 if(phase<0||phase>1)return;
 const n=(window.__perfLevel||0)>=1?(big?54:34):(big?90:56);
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
// --- Stadium crowd: synthesized murmur / gasps / cheers / applause ---
// Dozens of detuned formant-filtered voices (adults + excited kids),
// a filtered-noise swell for the whole stand, and individually timed
// hand claps spread across the stereo field. No musical jingle.
let _noiseBuf=null,_crowdTimers=[],_lastCrowdAt=0;
function noiseBuffer(){if(_noiseBuf)return _noiseBuf;
 const len=AC.sampleRate*2;_noiseBuf=AC.createBuffer(1,len,AC.sampleRate);
 const d=_noiseBuf.getChannelData(0);let lp=0;
 for(let j=0;j<len;j++){const w=Math.random()*2-1;lp=lp*.72+w*.28;d[j]=lp*1.7}
 return _noiseBuf}
function crowdOut(node,pan){try{if(AC.createStereoPanner){const p=AC.createStereoPanner();
  p.pan.value=pan;node.connect(p).connect(crowdBus||master);return}}catch(e){}
 node.connect(crowdBus||master)}
function crowdSwell(t0,dur,peak,freq,q){ // the whole stand breathing as one
 const src=AC.createBufferSource();src.buffer=noiseBuffer();src.loop=true;
 src.playbackRate.value=.85+Math.random()*.3;
 const f=AC.createBiquadFilter();f.type='bandpass';f.Q.value=q||.55;
 f.frequency.setValueAtTime(freq*.8,t0);
 f.frequency.exponentialRampToValueAtTime(freq*1.25,t0+dur*.35);
 f.frequency.exponentialRampToValueAtTime(freq*.85,t0+dur);
 const g=AC.createGain();g.gain.setValueAtTime(.0001,t0);
 g.gain.exponentialRampToValueAtTime(Math.max(.0002,peak),t0+dur*.28);
 g.gain.setValueAtTime(Math.max(.0002,peak),t0+dur*.55);
 g.gain.exponentialRampToValueAtTime(.0001,t0+dur);
 src.connect(f).connect(g);crowdOut(g,0);
 src.start(t0,Math.random()*1.4);src.stop(t0+dur+.05)}
function crowdVoices(t0,count,dur,intensity,kind){
 for(let i=0;i<count;i++){const kid=Math.random()<.34;
  const base=kid?430+Math.random()*330:150+Math.random()*190;
  const st=t0+Math.random()*Math.min(.38,dur*.3); // voices don't start in unison
  const vd=dur*(.55+Math.random()*.55);
  const o=AC.createOscillator();o.type=Math.random()<.6?'sawtooth':'triangle';
  o.detune.value=(Math.random()-.5)*70;
  const up=kind==='gasp'?1.38:kind==='murmur'?1.06:1.22+Math.random()*.16;
  o.frequency.setValueAtTime(base*(.92+Math.random()*.12),st);
  o.frequency.exponentialRampToValueAtTime(base*up,st+vd*.38);
  o.frequency.exponentialRampToValueAtTime(base*(kind==='gasp'?1.18:.94),st+vd);
  // vowel formant sweep ("waa!") keeps it voice-like, not a synth note
  const f=AC.createBiquadFilter();f.type='bandpass';f.Q.value=1.15;
  const f0=kid?850+Math.random()*450:520+Math.random()*380;
  f.frequency.setValueAtTime(f0*.75,st);
  f.frequency.exponentialRampToValueAtTime(f0*1.3,st+vd*.4);
  f.frequency.exponentialRampToValueAtTime(f0*.9,st+vd);
  const g=AC.createGain(),peak=(kid?.0105:.0085)*intensity*(.6+Math.random()*.7);
  g.gain.setValueAtTime(.0001,st);
  g.gain.exponentialRampToValueAtTime(peak,st+vd*.22);
  g.gain.setValueAtTime(peak*.85,st+vd*.6);
  g.gain.exponentialRampToValueAtTime(.0001,st+vd);
  o.connect(f).connect(g);crowdOut(g,Math.random()*1.7-.85);
  o.start(st);o.stop(st+vd+.05)}}
function crowdClaps(t0,count,dur,intensity){
 for(let i=0;i<count;i++){const st=t0+Math.pow(Math.random(),1.35)*dur;
  const src=AC.createBufferSource();src.buffer=noiseBuffer();
  src.playbackRate.value=1.5+Math.random()*1.1;
  const f=AC.createBiquadFilter();f.type='bandpass';f.Q.value=.8;
  f.frequency.value=1250+Math.random()*1250;
  const g=AC.createGain(),peak=.020*intensity*(.55+Math.random()*.8);
  g.gain.setValueAtTime(peak,st);
  g.gain.exponentialRampToValueAtTime(.0001,st+.045+Math.random()*.03);
  src.connect(f).connect(g);crowdOut(g,Math.random()*1.8-.9);
  src.start(st,Math.random()*1.6);src.stop(st+.1)}}
function crowdCheer(intensity=1,kind='cheer'){if(!AC||S.muted)return;try{
 const now=performance.now();
 // rapid repeats (hype mashing) still answer, but don't stack to clipping
 const damp=now-_lastCrowdAt<260?.55:1;_lastCrowdAt=now;
 const k=Math.min(1.6,intensity)*damp,t0=AC.currentTime+.01;
 if(kind==='finale')duckAudio(.28,3.6);
 else if(kind==='big')duckAudio(.35,2.2);
 else if(kind==='cheer'||kind==='applause')duckAudio(.6,1.2);
 if(kind==='murmur'){crowdSwell(t0,1.7,.026*k,620,.5);
  crowdVoices(t0,9,1.5,.45*k,'murmur');crowdClaps(t0+.5,10,1.0,.5*k)}
 else if(kind==='gasp'){crowdSwell(t0,.75,.046*k,1750,.7);
  crowdVoices(t0,17,.72,.8*k,'gasp')}
 else if(kind==='applause'){crowdSwell(t0,1.8,.034*k,900,.55);
  crowdVoices(t0,12,1.5,.55*k,'cheer');crowdClaps(t0,72,1.55,k)}
 else if(kind==='finale'){ // closing ovation: three swelling waves, ~4s
  crowdSwell(t0,3.9,.095*k,1050,.5);
  crowdSwell(t0+.14,3.1,.050*k,2300,.65);
  crowdVoices(t0,38,2.35,k,'cheer');crowdClaps(t0+.16,94,2.45,k);
  crowdVoices(t0+.9,28,2.0,.88*k,'cheer');crowdClaps(t0+.95,80,2.2,.95*k);
  crowdVoices(t0+1.85,18,1.7,.72*k,'cheer');crowdClaps(t0+1.9,68,1.85,.85*k)}
 else if(kind==='big'){crowdSwell(t0,2.3,.090*k,1050,.5);
  crowdSwell(t0+.12,1.9,.048*k,2300,.65);
  crowdVoices(t0,36,1.9,k,'cheer');crowdClaps(t0+.18,88,1.85,k)}
 else{crowdSwell(t0,1.7,.070*k,980,.5);
  crowdVoices(t0,28,1.45,k,'cheer');crowdClaps(t0+.15,58,1.35,k)}
}catch(e){}}
function clapSound(){crowdCheer(.8,'applause')}
function clearCrowdTimers(){_crowdTimers.forEach(clearTimeout);_crowdTimers=[]}
function scheduleCrowd(show,delayMs,kind,intensity){
 const id=setTimeout(()=>{if(showAnim===show)
  crowdCheer(intensity,kind)},delayMs);_crowdTimers.push(id)}
// Crowd arc per act: anticipatory murmur -> gasp as it leaves the water
// -> cheer at the peak / soak -> applause on the landing. Orca = louder.
// One cue table per act, in fractions of the act, shared by the
// trainer signal (whistle), emergence gasp, apex cheer, landing splash
// sound and applause -- so signal, jump, splash and crowd land together
// with the visuals (jump apex at ap=.5, landing splash from ap=.72,
// ball touch at ap=.53, tail splash sheet at ap~.38).
const SHOW_CUES={
 signal:{signal:.06,emerge:.30,apex:.52,land:.80},
 skyrocket:{signal:.05,emerge:.24,apex:.50,land:.78},
 tailburst:{signal:.05,emerge:.20,apex:.38,land:.72},
 tailsplash:{signal:.05,emerge:.20,apex:.38,land:.72},
 ball:{signal:.05,emerge:.26,apex:.53,land:.78},
 ride:{signal:.05,emerge:.30,apex:.58,land:.86},
 syncjump:{signal:.05,emerge:.24,apex:.50,land:.78},
 spin:{signal:.05,emerge:.24,apex:.50,land:.78},
 hurdle:{signal:.05,emerge:.24,apex:.50,land:.78},
 highjump:{signal:.05,emerge:.24,apex:.50,land:.78},
 mpBelly:{signal:.05,emerge:.30,apex:.55,land:.84},
 mpHeart:{signal:.05,emerge:.26,apex:.52,land:.78},
 mpSplash:{signal:.05,emerge:.20,apex:.38,land:.72},
 mpFinale:{signal:.05,emerge:.34,apex:.60,land:.88}};

// ---- Show animal voices: all synthesized, no recordings ----
// Dolphin whistles + click trains, orca pulsed calls + blowhole
// exhales, the manpuku plush's yawns/munches/burps/hiccups/snores, and
// a voice per omakase species. Scheduled on the same act cues as the
// crowd so signal, emergence, apex and landing land together.
function blowExhale(big){
 noiseBurst({dur:big?.55:.38,freq:big?520:760,slideTo:240,
  peak:big?.045:.028,q:.55,attack:.05,white:true})}
function dolphinVoice(kind){
 if(!AC||S.muted)return;
 const pan=Math.random()*1.1-.55;
 if(kind==='clicks'){const n=7+Math.floor(Math.random()*6);
  for(let i=0;i<n;i++)
   toneSlide({from:2100+Math.random()*700,to:1500,dur:.03,peak:.012,
    delay:i*(.045+Math.random()*.03),attack:.004,pan});
  return}
 // signature whistle: up-sweep, hold with a wobble, fall away
 const base=4600+Math.random()*1400;
 toneSlide({from:base,to:base*1.55,dur:.22,peak:.020,attack:.04,pan});
 toneSlide({from:base*1.55,to:base*1.42,dur:.20,peak:.018,delay:.20,pan});
 toneSlide({from:base*1.42,to:base*.86,dur:.30,peak:.016,delay:.38,pan});
 if(Math.random()<.6)dolphinVoice('clicks')}
function orcaVoice(kind){
 if(!AC||S.muted)return;
 const pan=Math.random()*.9-.45;
 if(kind==='blow'){blowExhale(true);return}
 // pulsed call: a low carrier chopped into pulses through a formant
 const base=520+Math.random()*220,n=9+Math.floor(Math.random()*6);
 for(let i=0;i<n;i++){
  const f=base*(1+Math.sin(i/n*Math.PI)*.45);
  toneSlide({from:f,to:f*.92,dur:.055,peak:.030,delay:i*.062,
   attack:.008,type:'sawtooth',flt:'bandpass',fltFreq:950,pan})}
 toneSlide({from:base*2.1,to:base*1.7,dur:.4,peak:.008,attack:.08,pan})}
function manpukuVoice(act){
 if(!AC||S.muted)return;
 const pan=Math.random()*.7-.35;
 if(act==='mpGreet'){ // big sleepy yawn
  toneSlide({from:430,to:250,dur:.55,peak:.026,attack:.14,type:'triangle',pan});
  toneSlide({from:250,to:390,dur:.4,peak:.018,delay:.5,attack:.08,type:'triangle',pan});
  noiseBurst({dur:.7,freq:700,slideTo:340,peak:.014,q:.6,attack:.2,white:true,pan});
 }else if(act==='mpSnack'){ // happy munching, then a burp heart
  for(let i=0;i<4;i++)
   noiseBurst({dur:.09,freq:520,slideTo:260,peak:.026,q:.9,delay:i*.19,white:true,pan});
  toneSlide({from:660,to:880,dur:.22,peak:.016,delay:.8,type:'triangle',pan});
  toneSlide({from:150,to:72,dur:.30,peak:.034,delay:1.25,attack:.03,
   type:'sawtooth',flt:'bandpass',fltFreq:520,pan});
 }else if(act==='mpBelly'){
  toneSlide({from:740,to:990,dur:.28,peak:.018,type:'triangle',pan});
  for(let i=0;i<3;i++)
   noiseBurst({dur:.09,freq:520,slideTo:260,peak:.022,q:.9,delay:.45+i*.2,white:true,pan});
 }else if(act==='mpHeart'){
  toneSlide({from:820,to:1240,dur:.34,peak:.020,attack:.05,type:'triangle',pan});
  toneSlide({from:1240,to:980,dur:.3,peak:.014,delay:.32,type:'triangle',pan});
 }else if(act==='mpSplash'){ // hiccup, then the tail splash
  toneSlide({from:620,to:1150,dur:.13,peak:.028,attack:.015,type:'triangle',pan});
  toneSlide({from:560,to:1040,dur:.13,peak:.024,delay:.55,attack:.015,type:'triangle',pan});
 }else{ // mpFinale / ovation: contented snore, then a happy squeak
  for(let i=0;i<3;i++)
   noiseBurst({dur:.42,freq:300,slideTo:170,peak:.020,q:.6,
    delay:i*.85,attack:.16,pan});
  toneSlide({from:700,to:1050,dur:.36,peak:.018,delay:2.6,type:'triangle',pan})}}
function omakaseVoice(type,group){
 if(!AC||S.muted)return;
 const pan=Math.random()*1.2-.6;
 const again=group?2+Math.floor(Math.random()*2):1;
 for(let g=0;g<again;g++){
  const at=g*(.28+Math.random()*.3),gp=clamp(pan+(g-.5)*.45,-.85,.85);
  if(type==='penguin'){ // braying honk, in pulses
   for(let i=0;i<5;i++)
    toneSlide({from:760,to:520,dur:.09,peak:.020,delay:at+i*.11,
     attack:.015,type:'sawtooth',flt:'bandpass',fltFreq:1150,pan:gp});
  }else if(type==='seal'){ // short bark
   toneSlide({from:340,to:190,dur:.16,peak:.034,delay:at,attack:.012,
    type:'sawtooth',flt:'bandpass',fltFreq:640,pan:gp});
   noiseBurst({dur:.12,freq:900,slideTo:420,peak:.014,delay:at,white:true,pan:gp});
  }else if(type==='otter'){ // bright chirp
   toneSlide({from:1350,to:1950,dur:.16,peak:.018,delay:at,type:'triangle',pan:gp});
   toneSlide({from:1500,to:1100,dur:.14,peak:.013,delay:at+.2,type:'triangle',pan:gp});
  }else if(type==='capybara'){ // low grunt-purr
   for(let i=0;i<6;i++)
    toneSlide({from:118,to:96,dur:.07,peak:.026,delay:at+i*.085,
     attack:.012,type:'triangle',fltFreq:340,pan:gp});
  }else if(type==='turtle'){ // slow breath hiss
   noiseBurst({dur:.8,freq:1500,slideTo:800,peak:.010,q:.5,
    delay:at,attack:.25,white:true,pan:gp});
  }else if(type==='bear'){ // huff
   noiseBurst({dur:.34,freq:340,slideTo:170,peak:.034,q:.6,delay:at,white:true,pan:gp});
   toneSlide({from:150,to:95,dur:.3,peak:.020,delay:at,type:'triangle',fltFreq:320,pan:gp});
  }else if(type==='fox'){ // yip
   toneSlide({from:980,to:1420,dur:.13,peak:.020,delay:at,type:'triangle',pan:gp});
   toneSlide({from:900,to:620,dur:.16,peak:.014,delay:at+.18,type:'triangle',pan:gp});
  }else if(type==='bird'){ // caw / chirp
   toneSlide({from:1150,to:780,dur:.20,peak:.018,delay:at,attack:.02,
    type:'sawtooth',flt:'bandpass',fltFreq:1500,pan:gp});
  }else{
   toneSlide({from:700,to:980,dur:.22,peak:.014,delay:at,type:'triangle',pan:gp})}}}
function scheduleVoice(show,delayMs,fn){
 const id=setTimeout(()=>{if(showAnim===show)try{fn()}catch(e){}},delayMs);
 _crowdTimers.push(id)}

function scheduleShowCrowd(act,big,isLast,actDur){const show=showAnim,k=big?1.22:1;
 const dur=(actDur||2.5)*1000;
 const cue=SHOW_CUES[act]||SHOW_CUES.syncjump;
 const S2=(frac,kind,f)=>scheduleCrowd(show,Math.round(dur*frac),kind,k*f);
 const splashActs=['skyrocket','tailburst','tailsplash','ball','syncjump',
  'spin','hurdle','highjump','mpHeart','mpSplash'];
 // trainer signal first: whistle + anticipatory murmur
 _crowdTimers.push(setTimeout(()=>{if(showAnim===show)whistle()},
  Math.round(dur*cue.signal)));
 S2(0,'murmur',.8);
 // the animal answers: voice on the signal, blow on emergence,
 // a call at the apex -- premium manpuku has its own act sounds
 if(show.premium){
  scheduleVoice(show,Math.round(dur*.16),()=>manpukuVoice(act));
  if(act==='mpSplash'||act==='mpHeart')
   scheduleVoice(show,Math.round(dur*cue.emerge),()=>blowExhale(false));
 }else if(show.sp&&show.sp.type==='orca'){
  scheduleVoice(show,Math.round(dur*(cue.signal+.10)),()=>orcaVoice('call'));
  scheduleVoice(show,Math.round(dur*cue.emerge),()=>orcaVoice('blow'));
  scheduleVoice(show,Math.round(dur*(cue.apex+.06)),()=>orcaVoice('call'));
 }else{
  scheduleVoice(show,Math.round(dur*(cue.signal+.10)),()=>dolphinVoice('whistle'));
  scheduleVoice(show,Math.round(dur*cue.emerge),()=>blowExhale(false));
  scheduleVoice(show,Math.round(dur*(cue.apex+.05)),
   ()=>dolphinVoice(Math.random()<.5?'whistle':'clicks'));
 }
 S2(cue.emerge,'gasp',act==='tailburst'||act==='tailsplash'?1:.95);
 const apexKind=(act==='skyrocket'||act==='tailburst'||act==='tailsplash'
  ||act==='ball'||act==='highjump')?'big':'cheer';
 S2(cue.apex,apexKind,apexKind==='big'?1.15:1.0);
 if(splashActs.includes(act))
  _crowdTimers.push(setTimeout(()=>{if(showAnim===show)splashSound(big)},
   Math.round(dur*cue.land)));
 S2(cue.land+.03,'applause',.92);
 if(act==='ride')S2(.96,isLast?'big':'finale',1.1)}
function spawnShowConfetti(n,nowSec){
 const conf=showAnim.confetti=showAnim.confetti||[];
 for(let i=0;i<n;i++)conf.push({x:Math.random(),y:.14+Math.random()*.16,
  vx:(Math.random()-.5)*.22,vy:.10+Math.random()*.22,
  rot:Math.random()*6.3,vr:(Math.random()-.5)*9,
  c:['#ffb020','#ff6b8a','#57c8e8','#8fe3b0','#fdf6e3'][i%5],
  born:nowSec,life:2.2+Math.random()*1.2});
 if(conf.length>340)conf.splice(0,conf.length-340)}
// Curtain call after the last act: the stand erupts in waves of cheers
// and applause (visuals fire even when muted), confetti rains, and the
// hype button stays live so the player can join in.
function startShowOvation(t){
 if(!showAnim||showAnim.ovationStarted)return;
 showAnim.ovationStarted=true;showAnim.ovationAt=t;
 showAnim.hype=Math.max(showAnim.hype||0,showAnim.omakase?.95:1.35);
 showAnim.hypeCombo=Math.max(showAnim.hypeCombo||0,4);
 showAnim.hypeBurstAt=t;
 showAnim.hypeText=showAnim.premium?'満腹シャチー！！'
  :showAnim.omakase?'みんな大喜び！':'大歓声！！';
 spawnShowConfetti(showAnim.omakase?90:150,t);
 const show=showAnim;
 scheduleCrowd(show,0,show.omakase?'cheer':'finale',
  show.omakase?.9:show.premium?1.38:show.big?1.42:1.22);
 scheduleCrowd(show,950,'applause',show.omakase?1.0:1.18);
 scheduleCrowd(show,1950,show.omakase?'applause':'cheer',
  show.omakase?.92:1.12);
 scheduleCrowd(show,2700,'applause',show.omakase?.82:1.0);
 scheduleVoice(show,350,()=>{
  if(show.premium)manpukuVoice('mpFinale');
  else if(show.omakase)omakaseVoice(show.sp?show.sp.type:'penguin',true);
  else if(show.sp&&show.sp.type==='orca'){orcaVoice('blow');orcaVoice('call')}
  else{dolphinVoice('whistle');dolphinVoice('clicks')}});
 const hb=$('#hypeBtn');
 if(hb){hb.classList.remove('pop');void hb.offsetWidth;hb.classList.add('pop');
  const sub=hb.querySelector('.hypeSub');
  if(sub)sub.textContent='観客が大歓声！'}}
function syncShowBtns(){
 const hype=$('#hypeBtn'),joyEl=$('#joy');
 if(!showAnim)clearCrowdTimers(); // no stray cheers after leaving the show
 const inShow=!!showAnim;
 if(hype){hype.hidden=!inShow;
  const sub=hype.querySelector('.hypeSub');
  if(sub&&inShow)sub.textContent='押すと観客が盛り上がる'}
 if(joyEl)joyEl.style.display=inShow?'none':''; // no stick in ANY show
 syncDriveControls(); // and no stick in the car either (wheel+pedals)
}
function hypeShow(){if(!showAnim)return;
 const now=performance.now();
 // pressing in rhythm builds the stand up: each quick press cheers louder
 showAnim.hypeCombo=(now-(showAnim.hypeAt||0)<2000)?
  Math.min(5,(showAnim.hypeCombo||0)+1):1;
 showAnim.hypeAt=now;
 // Visual reaction FIRST and unconditionally (even if muted / audio is
 // still waking up): the stand jumps, confetti bursts, a cheer caption
 // pops. One press must be obvious; mashing builds to a roar.
 showAnim.hype=Math.min(1.5,(showAnim.hype||0)+.9);
 showAnim.hypeBurstAt=now/1000;
 showAnim.hypeText=showAnim.premium
  ?(showAnim.hypeCombo>=4?'満腹シャチー！！':showAnim.hypeCombo>=2?'かわいいー！':'拍手・歓声！')
  :showAnim.omakase
  ?(showAnim.hypeCombo>=3?'みんな大喜び！':'拍手！')
  :(showAnim.hypeCombo>=4?'大歓声！！':showAnim.hypeCombo>=2?'わあー！':'拍手・歓声！');
 spawnShowConfetti(70,now/1000);
 const hb=$('#hypeBtn');
 if(hb){hb.classList.remove('pop');void hb.offsetWidth;hb.classList.add('pop');
  const sub=hb.querySelector('.hypeSub');
  if(sub)sub.textContent=showAnim.hypeCombo>=4?'観客が大歓声！'
   :showAnim.hypeCombo>=2?'観客が盛り上がってる！':'押すと観客が盛り上がる'}
 // Sound: wake the context inside this very tap, then cheer + clap.
 const cheerNow=()=>{if(showAnim.omakase){ // warm applause, hands reach
   crowdCheer(.7+showAnim.hypeCombo*.14,
    showAnim.hypeCombo>=2?'cheer':'applause');return}
  const k=(showAnim.premium?1.45:showAnim.big?1.25:1.05)+showAnim.hypeCombo*.18;
  crowdCheer(k,showAnim.hypeCombo>=2?'big':'cheer');
  crowdCheer(.75,'applause');
  const nowMs=performance.now();
  if(showAnim.hypeCombo>=2&&nowMs-(showAnim.voiceAt||0)>2600){
   showAnim.voiceAt=nowMs;
   setTimeout(()=>{if(!showAnim)return;
    if(showAnim.premium)manpukuVoice('mpHeart');
    else if(showAnim.sp&&showAnim.sp.type==='orca')orcaVoice('call');
    else dolphinVoice('whistle')},420)}};
 try{audio();
  if(AC&&AC.state==='suspended')AC.resume().then(cheerNow).catch(cheerNow);
  else cheerNow()}catch(e){}}
// A real first-person hand: sleeve + cuff, tapered forearm with an elbow
// bend, palm with thenar mound and creases, four jointed fingers with
// nails, and a thumb. (x,y) is the palm centre, len the hand length in
// px, ang where the fingers point. The arm is capped at maxArm px: the
// elbow comes into frame instead of the arm stretching across the screen
// like a rope (the old "long hand").
function drawHand(x,y,len,ang,sleeve,opts){
 // Relaxed hand seen from the back, fingers together and gently curved
 // (stroking / reaching). No splayed stick fingers, nails or palm
 // creases -- those read as creepy at phone size. Short, thick, simple.
 opts=opts||{};
 const skin=opts.skin||'#e9b58d',skinD=opts.skinD||'#c98d5f',
       skinL=opts.skinL||'#f6cfa8';
 const dirX=Math.cos(ang),dirY=Math.sin(ang);
 const wristX=x-dirX*len*.44,wristY=y-dirY*len*.44;
 let ox=opts.originX!=null?opts.originX:x+len*2.6,
     oy=opts.originY!=null?opts.originY:y+len*2.2;
 const maxArm=opts.maxArm||len*4.2;
 const od=Math.hypot(wristX-ox,wristY-oy);
 if(od>maxArm){ox=wristX+(ox-wristX)*maxArm/od;oy=wristY+(oy-wristY)*maxArm/od}
 const mx=(ox+wristX)/2,my=(oy+wristY)/2;
 const pxn=-(wristY-oy)/(od||1),pyn=(wristX-ox)/(od||1);
 const bend=(opts.bend!=null?opts.bend:.13)*Math.min(od,len*3);
 const ex=mx+pxn*bend,ey=my+pyn*bend+len*.08;
 const cuffX=lerp(ex,wristX,.55),cuffY=lerp(ey,wristY,.55);
 const limb=(x0,y0,x1,y1,w0,w1,fill)=>{
  const dx=x1-x0,dy=y1-y0,d=Math.hypot(dx,dy)||1,nx=-dy/d,ny=dx/d;
  ctx.fillStyle=fill;ctx.beginPath();
  ctx.moveTo(x0+nx*w0/2,y0+ny*w0/2);ctx.lineTo(x1+nx*w1/2,y1+ny*w1/2);
  ctx.lineTo(x1-nx*w1/2,y1-ny*w1/2);ctx.lineTo(x0-nx*w0/2,y0-ny*w0/2);
  ctx.closePath();ctx.fill();
  ctx.beginPath();ctx.arc(x0,y0,w0/2,0,7);ctx.arc(x1,y1,w1/2,0,7);ctx.fill()};
 ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
 ctx.save();ctx.globalAlpha=.18;ctx.translate(3,6);
 limb(ox,oy,ex,ey,len*.46,len*.36,'#10202e');
 limb(ex,ey,wristX,wristY,len*.36,len*.23,'#10202e');ctx.restore();
 // plain sleeve to a simple cuff, then bare forearm
 limb(ox,oy,ex,ey,len*.48,len*.38,sleeve);
 limb(ex,ey,cuffX,cuffY,len*.38,len*.31,sleeve);
 ctx.strokeStyle='rgba(255,255,255,.16)';ctx.lineWidth=Math.max(1.2,len*.03);
 ctx.beginPath();ctx.moveTo(ox,oy-len*.14);
 ctx.quadraticCurveTo(ex,ey-len*.12,cuffX,cuffY-len*.10);ctx.stroke();
 limb(cuffX,cuffY,lerp(cuffX,wristX,.30),lerp(cuffY,wristY,.30),
  len*.33,len*.29,'#e9e2d2');
 const fg=ctx.createLinearGradient(cuffX,cuffY-len*.16,wristX,wristY+len*.16);
 fg.addColorStop(0,skinL);fg.addColorStop(.55,skin);fg.addColorStop(1,skinD);
 limb(lerp(cuffX,wristX,.26),lerp(cuffY,wristY,.26),wristX,wristY,
  len*.28,len*.215,fg);
 // hand proper, local coords: fingers +x, back of hand to camera
 ctx.translate(x,y);ctx.rotate(ang);
 const pw=len*.47; // palm width
 const palmG=ctx.createLinearGradient(0,-pw/2,0,pw/2);
 palmG.addColorStop(0,skinL);palmG.addColorStop(.55,skin);palmG.addColorStop(1,skinD);
 const spread=Math.min(.55,opts.spread!=null?opts.spread:.4);
 const curl=opts.curl!=null?opts.curl:.30;
 // four fingers together, thick and short, tips gently curving down;
 // drawn as one soft mass with faint separations only at the tips
 const fingers=[[-.33,.26],[-.11,.31],[.11,.29],[.33,.22]];
 fingers.forEach(([fy,fl])=>{
  const bx=len*.10,by=fy*pw;
  const a1=fy*spread*.38,a2=a1+curl*.55;
  const jx=bx+Math.cos(a1)*len*fl*.62,jy=by+Math.sin(a1)*len*fl*.62;
  const tx=jx+Math.cos(a2)*len*fl*.38,ty=jy+Math.sin(a2)*len*fl*.38;
  ctx.strokeStyle=skin;ctx.lineWidth=len*.128;
  ctx.beginPath();ctx.moveTo(bx,by);
  ctx.quadraticCurveTo(jx,jy,tx,ty);ctx.stroke()});
 // palm over the finger bases
 ctx.fillStyle=palmG;ctx.beginPath();
 ctx.moveTo(-len*.46,-pw*.30);
 ctx.quadraticCurveTo(-len*.48,0,-len*.46,pw*.30);
 ctx.quadraticCurveTo(-len*.18,pw*.50,len*.08,pw*.46);
 ctx.quadraticCurveTo(len*.20,pw*.30,len*.19,0);
 ctx.quadraticCurveTo(len*.20,-pw*.30,len*.08,-pw*.46);
 ctx.quadraticCurveTo(-len*.18,-pw*.50,-len*.46,-pw*.30);
 ctx.closePath();ctx.fill();
 // soft highlight along the back of the hand, no creases
 ctx.fillStyle='rgba(255,224,196,.35)';
 ctx.beginPath();ctx.ellipse(-len*.14,-pw*.10,len*.24,pw*.20,-.25,0,7);ctx.fill();
 // thumb resting at the side, tip beside the palm (never across it)
 const thSide=opts.thumbSide||1;
 const tbx=-len*.20,tby=thSide*pw*.38;
 const ttx=tbx+len*.21,tty=tby+thSide*pw*.27;
 ctx.strokeStyle=skin;ctx.lineWidth=len*.14;
 ctx.beginPath();ctx.moveTo(tbx,tby);
 ctx.quadraticCurveTo(tbx+len*.16,tby+thSide*pw*.30,ttx,tty);ctx.stroke();
 ctx.restore();
 return{wristX,wristY,elbowX:ex,elbowY:ey}}
function drawShow(W,H,t){
 const premium=!!showAnim.premium;
 // Every show runs longer: 10 acts each, keeping the per-act pace
 // (2.5s, premium 3s) so jumps don't turn slow-motion.
 // Dolphin/orca/omakase 25s, manpuku premium 30s, then a 4.6s curtain
 // call of cheers/applause so the ending doesn't cut off abruptly.
 const ACT_DUR=premium?3:2.5,DUR=ACT_DUR*10,ENCORE=4.6;
 const elapsed=t-showAnim.t;
 if(elapsed>DUR+ENCORE){showAnim=null;syncShowBtns();return}
 const encore=elapsed>=DUR,encoreP=encore?Math.min(1,(elapsed-DUR)/ENCORE):0;
 const sp=showAnim.sp,big=showAnim.big,omakase=!!showAnim.omakase;
 const _dt=Math.min(.1,Math.max(0,t-(showAnim._lastT??t)));showAnim._lastT=t;
 showAnim.hype=(showAnim.hype||0)*Math.exp(-_dt/2.4); // cools over seconds
 const acts=premium?['mpGreet','mpSnack','mpBelly','mpHeart','mpSplash','mpSnack','mpHeart','mpSplash','mpSnack','mpFinale']
  :omakase?['greet','feeding','stroll','touch','feeding','stroll','photo','touch','stroll','bye']
  :sp.type==='orca'?['signal','skyrocket','tailburst','tailsplash','highjump','ball','tailburst','skyrocket','ball','ride']
  :['signal','syncjump','spin','ball','hurdle','highjump','spin','syncjump','ball','ride'];
 const actDur=ACT_DUR,ai=encore?acts.length-1
  :Math.min(acts.length-1,Math.floor(elapsed/actDur));
 const act=acts[ai];
 let ap=encore?1:(elapsed-ai*actDur)/actDur;
 if(encore){startShowOvation(t);
  // second confetti/caption wave halfway through the ovation
  if(encoreP>.45&&!showAnim.ovationWave2){showAnim.ovationWave2=true;
   showAnim.hype=Math.max(showAnim.hype||0,showAnim.omakase?.85:1.15);
   showAnim.hypeBurstAt=t;
   showAnim.hypeText=premium?'かわいいー！':showAnim.omakase?'ありがとう！':'拍手喝采！';
   spawnShowConfetti(showAnim.omakase?70:110,t)}
  // dolphin/orca ride and the omakase farewell ease back toward centre
  // stage for the bow; the manpuku tableau already ends centre-right
  if(!premium){const e=encoreP*encoreP*(3-2*encoreP);
   ap=1-(showAnim.omakase?.38:.48)*e}}
 if(showAnim.actIdx!==ai){showAnim.actIdx=ai;
  if(omakase){ // gentle audience: applause and soft cheers, no stadium roar
   const S2=(ms,kind,f)=>scheduleCrowd(showAnim,ms,kind,f);
   const vType=showAnim.sp?showAnim.sp.type:'penguin';
   const V2=(ms,group)=>scheduleVoice(showAnim,ms,()=>omakaseVoice(vType,group));
   if(act==='greet'){S2(120,'murmur',.55);S2(1100,'applause',.55);V2(420,true)}
   else if(act==='feeding'){S2(200,'murmur',.5);S2(1500,'applause',.6);
    V2(520,true);V2(1450,false)}
   else if(act==='stroll'){S2(200,'murmur',.5);S2(1600,'applause',.55);V2(800,false)}
   else if(act==='touch'){S2(150,'cheer',.55);S2(1500,'applause',.7);
    V2(480,false);V2(1550,true)}
   else if(act==='photo'){S2(500,'applause',.65);S2(1700,'cheer',.6);V2(950,true)}
   else{S2(150,'applause',.7);S2(1400,'cheer',.65);V2(520,true);V2(1650,false)}}
  else scheduleShowCrowd(act,big,ai===acts.length-1,actDur)}
 let actName={signal:'トレーナーの合図',hurdle:'ハードルジャンプ',spin:'スピンジャンプ',
  syncjump:'複数頭のシンクロジャンプ',tailburst:'テールバースト！',
  ball:'ワイヤーボール・タッチ',ride:big?'トレーナーを乗せて回遊':'トレーナーを背に乗せて',
  skyrocket:'スカイロケット',tailsplash:'前列ずぶ濡れテールスプラッシュ！',highjump:'ハイジャンプ',
  greet:'みんなで入場行進',feeding:'餌やりタイム',stroll:'みんなでお散歩',
  touch:'順番にふれあいタッチ',photo:'記念撮影タイム',bye:'おやつでお別れ',
  mpGreet:'満腹シャチ登場！（あくび）',mpSnack:'おやつキャッチ＆げっぷハート',mpBelly:'お腹ライドでごはんタイム',
  mpHeart:'ハート・ハイジャンプ',mpSplash:'しゃっくり・テールスプラッシュ',
  mpFinale:'お腹ライドで回遊＆うたた寝'}[act];
 if(premium&&act==='mpSnack'&&ai===5)actName='おかわりおやつキャッチ';
 if(premium&&act==='mpSnack'&&ai===8)actName='もう一回おやつキャッチ';
 if(omakase&&act==='stroll'&&ai===5)actName='もうひと回りお散歩';
 if(omakase&&act==='stroll'&&ai===8)actName='みんなでお散歩';
 if(omakase&&act==='feeding'&&ai===4)actName='おかわり餌やりタイム';
 if(omakase&&act==='touch'&&ai===7)actName='もう一度ふれあい';
 if(encore)actName=premium?'フィナーレ｜満腹シャチに大歓声！'
  :omakase?'フィナーレ｜みんなで拍手':'フィナーレ｜大歓声と拍手';
 const encoreBoost=encore?Math.sin(Math.min(1,encoreP*1.12)*Math.PI)
  *(omakase?.75:1.15):0;
 const excite=Math.min(2.4,(omakase?.35:act==='signal'?.25:.55+Math.sin(Math.min(1,ap)*Math.PI)*.45)+(showAnim.hype||0)*1.25+encoreBoost);
 // --- stadium: sky, stands, pool ---
 const sky=ctx.createLinearGradient(0,0,0,H*.5);
 sky.addColorStop(0,S.night?'#0a1e38':'#7ec8ee');sky.addColorStop(1,S.night?'#16365a':'#d8f2fd');
 ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
 if(nightF>.05){ // moon + stadium floodlights for night shows
  ctx.save();ctx.globalAlpha=nightF;
  ctx.fillStyle='#f4f7e8';ctx.beginPath();ctx.arc(W*.86,H*.075,17,0,7);ctx.fill();
  ctx.fillStyle='rgba(10,30,56,.9)';ctx.beginPath();ctx.arc(W*.86+8,H*.075-5,14,0,7);ctx.fill();
  drawGlow(W*.86,H*.075,64,.5*nightF);
  [.08,.92].forEach(fx=>{drawGlow(W*fx,H*.13,90,.85*nightF);
   ctx.fillStyle='rgba(255,246,220,.95)';ctx.beginPath();
   ctx.ellipse(W*fx,H*.13,13,6,0,0,7);ctx.fill()});
  ctx.restore()}
 if(!S.night){ctx.fillStyle='rgba(255,250,220,.95)';ctx.beginPath();ctx.arc(W*.86,H*.075,24,0,7);ctx.fill();
  const sun=ctx.createRadialGradient(W*.86,H*.075,8,W*.86,H*.075,86);
  sun.addColorStop(0,'rgba(255,244,190,.55)');sun.addColorStop(1,'rgba(255,244,190,0)');
  ctx.fillStyle=sun;ctx.fillRect(W*.86-86,H*.075-86,172,172);
  [[.16,.06,52],[.42,.045,38],[.66,.08,44]].forEach(([fx,fy,r],ci)=>{
   const im=tripImg(ci%2?'assets/sprites/cloud-wispy.webp?v=68'
    :'assets/sprites/cloud-big.webp?v=68');
   const cw=r*2.6,ch=im?cw*im.naturalHeight/im.naturalWidth:r*.68;
   const cx=clamp(W*fx,cw/2+4,W-cw/2-4),cy=Math.max(ch/2+4,H*fy);
   ctx.save();ctx.globalAlpha=.88;
   if(im)ctx.drawImage(im,cx-cw/2,cy-ch/2,cw,ch);
   else{ctx.fillStyle='rgba(255,255,255,.85)';ctx.beginPath();
    ctx.ellipse(cx,cy,r,r*.34,0,0,7);
    ctx.ellipse(cx+r*.5,cy+4,r*.62,r*.28,0,0,7);ctx.fill()}
   ctx.restore()})}
 // Roofed stadium (Suma-style): big canopy over the stands, truss ribs,
 // support columns, fascia sign; sea/sky glimpsed at both open sides.
 const stadiumName=premium?'満腹シャチ スタジアム':omakase?'ふれあいステージ':sp.type==='orca'?'オルカスタジアム':'ドルフィンスタジアム';
 ctx.fillStyle='rgba(8,34,56,.55)';ctx.fillRect(0,H*.10,W,H*.40); // shaded stands
 ctx.save();
 const roofG=ctx.createLinearGradient(0,0,0,H*.16);
 roofG.addColorStop(0,'#eef4f8');roofG.addColorStop(.7,'#b9cdd9');roofG.addColorStop(1,'#7e9db2');
 ctx.fillStyle=roofG;ctx.beginPath();
 ctx.moveTo(-W*.04,H*.155);ctx.quadraticCurveTo(W/2,-H*.055,W*1.04,H*.155);
 ctx.lineTo(W*1.04,H*.185);ctx.quadraticCurveTo(W/2,-H*.02,-W*.04,H*.185);
 ctx.closePath();ctx.fill();
 ctx.strokeStyle='rgba(70,105,130,.55)';ctx.lineWidth=2;
 for(let i=0;i<=8;i++){const fx=i/8;
  ctx.beginPath();ctx.moveTo(W*fx,H*(.155-.19*Math.sin(fx*Math.PI)));
  ctx.lineTo(W*fx,H*(.185-.19*Math.sin(fx*Math.PI)));ctx.stroke()}
 ctx.strokeStyle='rgba(201,163,92,.9)';ctx.lineWidth=2.6;
 ctx.beginPath();ctx.moveTo(-W*.04,H*.185);
 ctx.quadraticCurveTo(W/2,-H*.02,W*1.04,H*.185);ctx.stroke();
 // fascia sign under the canopy
 ctx.fillStyle='rgba(6,34,58,.94)';rr(W*.5-118,H*.028,236,34,9);ctx.fill();
 ctx.strokeStyle='rgba(201,163,92,.9)';ctx.lineWidth=1.5;ctx.stroke();
 ctx.fillStyle='#fdf6e3';ctx.textAlign='center';
 ctx.font='600 17px "Hiragino Mincho ProN","Yu Mincho",serif';
 ctx.fillText(stadiumName,W*.5,H*.028+23);
 // support columns at both ends of the roof
 [-1,1].forEach(sd=>{const cx=W/2+sd*W*.485;
  const cg=ctx.createLinearGradient(cx-9,0,cx+9,0);
  cg.addColorStop(0,'#5a7688');cg.addColorStop(.5,'#d5e4ec');cg.addColorStop(1,'#4a6478');
  ctx.fillStyle=cg;ctx.fillRect(cx-8,H*.14,16,H*.46);
  ctx.fillStyle='rgba(201,163,92,.85)';ctx.fillRect(cx-10,H*.14,20,5)});
 ctx.restore();
 drawCrowd(W,H,t,excite);
 const poolY=H*.60;
 // Front rows in ponchos: the famous soak zone, right at the pool edge.
 ctx.save();
 ctx.fillStyle='rgba(10,70,120,.88)';ctx.fillRect(0,poolY-H*.052,W,H*.052);
 ctx.fillStyle='rgba(255,255,255,.85)';ctx.font='700 10px sans-serif';ctx.textAlign='left';
 ctx.fillText(premium?'満腹シャチ プレミアム席':omakase?'ふれあいエリア':'前列は濡れます',10,poolY-H*.056);
 for(let i=0;i<14;i++){const x=W*(i+.5)/14,bob2=Math.abs(Math.sin(t*2.2+i*1.9))*(2+excite*4);
  const py=poolY-bob2,pon=omakase?['#e85a6a','#2e7d6b','#f2b83a','#315a7a'][i%4]:['#ffd94a','#7fd4ee','#f2f6f8','#ffb3c8'][i%4];
  ctx.fillStyle=pon;ctx.beginPath();
  ctx.moveTo(x-11,py);ctx.quadraticCurveTo(x,py-H*.052,x+11,py);ctx.closePath();ctx.fill();
  ctx.fillStyle='#f2c49b';ctx.beginPath();ctx.arc(x,py-H*.040,5.2,0,7);ctx.fill();
  ctx.fillStyle=pon;ctx.beginPath();ctx.arc(x,py-H*.044,6.4,Math.PI,0);ctx.fill()}
 ctx.restore();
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
 if(!omakase&&ai===acts.length-1){ctx.strokeStyle='rgba(210,245,255,.65)';ctx.lineCap='round';
  for(let i=0;i<9;i++){const jx=W*(.10+i*.10),jh=H*(.20+.07*Math.sin(t*3+i));
   ctx.lineWidth=3.2;ctx.beginPath();ctx.moveTo(jx,poolY+6);
   ctx.quadraticCurveTo(jx+8,poolY-jh,jx+22,poolY+10);ctx.stroke()}}
 // show pool: one linear scale for animal + trainer. The orca stadium is
 // seen from farther back (~16m across) so a real 5.2m orca does not fill
 // the screen; dolphin ~11m, the close-up omakase stage ~9m. The manpuku
 // premium show sits a little closer (~12.8m across, 25% larger) so the
 // seated round-belly plush form reads clearly on a phone.
 const showPxPerCm=W/(omakase?900:premium?1280:big?1600:1100);
 const showLen=realLengthPx(sp.size,showPxPerCm);
 const trainerH=realLengthPx(170,showPxPerCm);
 const e={sp,dir:1,ph:0,mode:'water',depth:.92,manpuku:premium};
 const arc=(x0,x1,hgt)=>{const x=lerp(x0,x1,ap),y=poolY-Math.sin(ap*Math.PI)*hgt;
  const rot=Math.atan2(-Math.cos(ap*Math.PI)*hgt*Math.PI,(x1-x0))*0.9;return[x,y,rot]};
 let trainerPose='signal',trainerX=W*.5,trainerY=poolY-H*.028;
 // Companion animals: the troupe performs together, not solo.
 const drawCompanion=(cx,cy,rot,scale,alpha,flip)=>{
  ctx.save();ctx.globalAlpha=alpha;ctx.translate(cx,cy);ctx.rotate(rot);
  if(flip)ctx.scale(-1,1);
  fishShape({sp,dir:1,ph:2.2,mode:'water',depth:.8},showLen*scale,showLen*.36*scale,t);
  ctx.restore()};
 const jumpActs=['hurdle','spin','highjump','ball','syncjump'];
 if(!omakase&&!premium&&jumpActs.includes(act)){
  [-1,1].forEach(sd=>{const ph=clamp(ap+sd*.10,0,1);
   const cx=lerp(W*.14,W*.86,ph)+sd*W*.055;
   const cy=poolY-Math.sin(ph*Math.PI)*H*(big?.36:.30);
   const rot=Math.atan2(-Math.cos(ph*Math.PI)*H*.3*Math.PI,W*.72)*.85;
   drawCompanion(cx,cy,rot,.80,.88,false);
   if(ph>.02&&ph<.2)splashBurst(lerp(W*.14,W*.86,0)+sd*W*.055,poolY+4,.7,ph*3,big)});
 }else if(!omakase&&!premium&&(act==='signal'||act==='ride')){
  [-1,1].forEach(sd=>{const cx=act==='ride'?lerp(W*.12,W*.88,ap)+sd*W*.17:W*.5+sd*W*.24;
   const cy=poolY+Math.sin(t*2.2+sd*2)*3+showLen*.10;
   drawCompanion(cx,cy,0,.82,.92,sd<0&&act==='signal')});
 }
 // second trainer with the fish bucket, signalling from stage left
 if(!omakase)drawTrainer(W*.36,trainerY,trainerH*.96,act==='signal'?'signal':'wave',t+1.3);
 if(!omakase){ctx.fillStyle='#e8f2f6';rr(W*.36+trainerH*.16,trainerY-trainerH*.30,trainerH*.20,trainerH*.24,4);ctx.fill();
 ctx.strokeStyle='rgba(20,90,140,.6)';ctx.lineWidth=2;
 ctx.beginPath();ctx.arc(W*.36+trainerH*.26,trainerY-trainerH*.30,trainerH*.10,Math.PI,0);ctx.stroke()}
 if(omakase){
  // Omakase = feeding / stroll / audience interaction on a wide stage,
  // deliberately unlike the dolphin/orca jump shows.
  const groundY=poolY-H*.028;
  ctx.fillStyle='#eef3ee';rr(W*.06,groundY,W*.88,H*.040,10);ctx.fill();
  ctx.fillStyle='rgba(70,130,90,.35)';rr(W*.06,groundY+H*.030,W*.88,6,3);ctx.fill();
  const bodyH=sp.type==='penguin'?showLen:sp.type==='capybara'?showLen*.63
   :sp.type==='bear'?showLen*.55:sp.type==='fox'?showLen*.63
   :sp.type==='bird'?showLen*.93:showLen*.30;
  const aw=sp.type==='penguin'?showLen*.58:showLen;
  const ah=sp.type==='penguin'?showLen:sp.type==='capybara'?showLen*.52:showLen*.36;
  let ax=W*.5,dir=1,bobA=0,lean=0;
  if(act==='greet'){ax=lerp(W*.16,W*.42,ap);bobA=Math.abs(Math.sin(t*6))*4}
  else if(act==='feeding'){ax=W*.42;bobA=Math.sin(t*7)*2.2;lean=Math.sin(t*7)*.04}
  else if(act==='stroll'){ax=lerp(W*.24,W*.74,ap);bobA=Math.abs(Math.sin(t*5.2))*4}
  else if(act==='touch'){ax=W*.5;lean=Math.sin(t*2.2)*.05}
  else if(act==='photo'){ax=W*.46}
  else{ax=lerp(W*.52,W*.80,ap);bobA=Math.abs(Math.sin(t*5.6))*3.4}
  // The troupe, not a solo animal: real feeding / walk events have a
  // whole group following the keeper, gathering for food, with one or
  // two indifferent ones doing their own thing (Suma / Nagasaki style).
  const compN={penguin:6,seal:4,otter:4,capybara:3,turtle:3,bear:2,
   fox:3,bird:5}[sp.type]||4;
  const spacing=Math.min(aw*.85,W*.115);
  for(let i=0;i<compN;i++){
   const sc=.80+((i*37)%20)/100,indiff=i===compN-1&&act==='feeding';
   let cx2,cy2=groundY+(i%2)*7,dir2=1,bob2=0;
   if(indiff){cx2=W*.15;dir2=-1} // one always ignores the food
   else if(act==='feeding'||act==='bye'){
    cx2=ax+[-1.9,-1.0,1.15,1.95,-2.8,2.7][i%6]*spacing;
    dir2=cx2<W*.64?1:-1;bob2=Math.abs(Math.sin(t*6.4+i*1.8))*3.4}
   else if(act==='touch'||act==='photo'){
    cx2=ax+[-2.1,-1.15,1.25,2.2,-3.1,3.1][i%6]*spacing;
    bob2=Math.sin(t*2+i*1.6)*1.6}
   else{ // greet / stroll: parade line following the keeper
    cx2=ax-(i+1)*spacing;bob2=Math.abs(Math.sin(t*5.4+i*1.35))*3.6}
   if(cx2<W*.05||cx2>W*.95)continue;
   ctx.fillStyle='rgba(10,40,30,.26)';ctx.beginPath();
   ctx.ellipse(cx2,cy2+4,aw*sc*.44,Math.max(2.5,showLen*.04),0,0,7);ctx.fill();
   ctx.save();ctx.translate(cx2,cy2-bodyH*sc/2-bob2);
   ctx.rotate(Math.sin(t*2.2+i*2.1)*.025);
   fishShape({sp,dir:dir2,ph:1.1+i*.7,mode:'land',depth:.9},aw*sc,ah*sc,t);
   ctx.restore()}
  // contact shadow on the stage
  ctx.fillStyle='rgba(10,40,30,.30)';ctx.beginPath();
  ctx.ellipse(ax,groundY+4,aw*.46,Math.max(3,showLen*.045),0,0,7);ctx.fill();
  ctx.save();ctx.translate(ax,groundY-bodyH/2-bobA);ctx.rotate(lean);
  fishShape({sp,dir,ph:1.1,mode:'land',depth:.92},aw,ah,t);ctx.restore();
  const heart=(hx,hy,hs,al)=>{ctx.save();ctx.globalAlpha=al;ctx.fillStyle='#ff6b8a';
   ctx.beginPath();ctx.moveTo(hx,hy+hs*.9);
   ctx.bezierCurveTo(hx-hs*1.3,hy, hx-hs*.7,hy-hs*1.1, hx,hy-hs*.35);
   ctx.bezierCurveTo(hx+hs*.7,hy-hs*1.1, hx+hs*1.3,hy, hx,hy+hs*.9);ctx.fill();ctx.restore()};
  if(act==='feeding'||act==='bye'){
   // trainer kneels with the bucket; food arcs to the animal's mouth
   const tx2=act==='feeding'?W*.64:ax+W*.17;
   drawTrainer(tx2,groundY,trainerH,'kneel',t);
   ctx.fillStyle='#e8f2f6';rr(tx2-trainerH*.30,groundY-trainerH*.26,trainerH*.22,trainerH*.24,4);ctx.fill();
   ctx.strokeStyle='rgba(20,90,140,.6)';ctx.lineWidth=2;
   ctx.beginPath();ctx.arc(tx2-trainerH*.19,groundY-trainerH*.26,trainerH*.11,Math.PI,0);ctx.stroke();
   // tongs holding one fish out, like the real feeding experience
   ctx.strokeStyle='#8a97a2';ctx.lineWidth=3;ctx.lineCap='round';
   ctx.beginPath();ctx.moveTo(tx2-trainerH*.20,groundY-trainerH*.48);
   ctx.lineTo(tx2-trainerH*.42,groundY-trainerH*.40);ctx.stroke();
   ctx.save();ctx.translate(tx2-trainerH*.46,groundY-trainerH*.38);
   ctx.rotate(.5);ctx.fillStyle='#c9d6dd';ctx.beginPath();
   ctx.ellipse(0,0,10,4.6,0,0,7);ctx.fill();
   ctx.beginPath();ctx.moveTo(-10,0);ctx.lineTo(-16,-5);ctx.lineTo(-16,5);
   ctx.closePath();ctx.fill();ctx.restore();
   for(let i=0;i<3;i++){const fp=((ap*2.2+i/3)%1);
    const fx=lerp(tx2-trainerH*.25,ax+aw*.42,fp);
    const fy=lerp(groundY-trainerH*.42,groundY-bodyH*.72,fp)-Math.sin(fp*Math.PI)*34;
    ctx.save();ctx.translate(fx,fy);ctx.rotate(fp*5+i);
    ctx.fillStyle=sp.food.includes('野菜')||sp.food.includes('海藻')?'#57a84e':'#c9d6dd';
    ctx.beginPath();ctx.ellipse(0,0,9,4.4,0,0,7);ctx.fill();
    ctx.beginPath();ctx.moveTo(-9,0);ctx.lineTo(-15,-5);ctx.lineTo(-15,5);ctx.closePath();ctx.fill();
    ctx.restore()}
   if(act==='bye')for(let i=0;i<4;i++)heart(ax+Math.sin(i*2.4+t)*26,groundY-bodyH-14-((t*22+i*17)%44),6,.75);
  }else if(act==='stroll'){
   // keeper leads, troupe follows in line -- the real penguin-walk shape
   drawTrainer(Math.min(W*.92,ax+aw*.95),groundY,trainerH,'wave',t);
  }else if(act==='touch'){
   drawTrainer(W*.72,groundY,trainerH,'signal',t);
   // audience hands reaching in from the front row: short forearms with
   // elbows and fingers, reaching toward the animal (never stretching
   // across the stage to it); hype makes the reach keener
   const hypeReach=1+(showAnim.hype||0)*.55;
   for(let i=0;i<7;i++){const hx=W*(.18+i*.11);
    const bobH=Math.sin(t*2.6+i*1.7)*5;
    const handX=hx+(ax-hx)*.10*hypeReach,handY=groundY+30-bobH*hypeReach;
    drawHand(handX,handY,26,Math.atan2(groundY-bodyH*.5-handY,ax-handX),
     ['#e85a6a','#2e7d6b','#f2b83a','#315a7a'][i%4],
     {originX:hx,originY:H*.72,spread:.4,curl:.35})}
   for(let i=0;i<6;i++)heart(ax+Math.sin(i*2.1+t*1.4)*34,groundY-bodyH-10-((t*26+i*19)%58),6.5,.8);
  }else if(act==='photo'){
   drawTrainer(W*.66,groundY,trainerH,'wave',t);
   for(let i=0;i<6;i++){const cx=W*(.16+i*.14),cy=H*.50+Math.sin(i*3)*8;
    ctx.fillStyle='#18242e';rr(cx-13,cy-8,26,16,3);ctx.fill();
    ctx.fillStyle='#9fd8f2';ctx.beginPath();ctx.arc(cx,cy,4.6,0,7);ctx.fill()}
   const flash=Math.max(0,1-Math.min(Math.abs(ap-.30),Math.abs(ap-.60),Math.abs(ap-.86))*22);
   if(flash>0){ctx.fillStyle=`rgba(255,255,255,${flash*.55})`;ctx.fillRect(0,0,W,H)}
   heart(ax+aw*.34,groundY-bodyH-16,7,.85);
  }else{ // greet
   drawTrainer(W*.64,groundY,trainerH,'signal',t);
  }
  // assistant keeper at stage left (events always run with two staff)
  drawTrainer(W*.13,groundY,trainerH*.94,
   act==='feeding'||act==='bye'?'kneel':'wave',t+2.1);
  if(act==='feeding'||act==='bye'){
   ctx.fillStyle='#e8f2f6';rr(W*.13-trainerH*.30,groundY-trainerH*.26,
    trainerH*.22,trainerH*.24,4);ctx.fill()}
  // visitors lining the rope in front of the stage: adults, crouching
  // children pointing, phones up -- the real event crowd, close in
  const deckY=groundY+H*.105;
  ctx.fillStyle='rgba(233,240,238,.96)';ctx.fillRect(0,groundY+H*.038,W,H*.075);
  ctx.fillStyle='rgba(70,130,90,.30)';ctx.fillRect(0,groundY+H*.038,W,5);
  const ropeSpr=[3,2,4,5,2,6,7,1,3]; // children point at the animals
  for(let i=0;i<9;i++){
   const vx2=W*(i+.5)/9+Math.sin(i*5.3)*6,child=i%3===1;
   const vh=trainerH*(child?.58:.98)*(0.94+((i*29)%12)/100);
   const vbob=Math.abs(Math.sin(t*2.4+i*1.9))*(child?3.2:1.4);
   if(window.drawPersonSprite)
    drawPersonSprite('visitor-'+ropeSpr[i],vx2,deckY-vbob,vh,
     child?(vx2<W/2):i%2===0,.98)}
  // rope barrier between visitors and animals, sagging between posts
  const ropeY=groundY+H*.052;
  ctx.strokeStyle='#c0392b';ctx.lineWidth=3.4;ctx.lineCap='round';
  for(let i=0;i<6;i++){const x0=W*i/6,x1=W*(i+1)/6;
   ctx.beginPath();ctx.moveTo(x0,ropeY);
   ctx.quadraticCurveTo((x0+x1)/2,ropeY+9,x1,ropeY);ctx.stroke()}
  for(let i=0;i<=6;i++){const px2=W*i/6;
   ctx.strokeStyle='#5a6a74';ctx.lineWidth=3.6;
   ctx.beginPath();ctx.moveTo(px2,ropeY-4);ctx.lineTo(px2,deckY);ctx.stroke();
   ctx.fillStyle='#c9a35c';ctx.beginPath();ctx.arc(px2,ropeY-6,4.4,0,7);ctx.fill()}
 }else if(premium){
  const heart2=(hx,hy,hs,al)=>{ctx.save();ctx.globalAlpha=al;ctx.fillStyle='#ff7fa5';
   ctx.beginPath();ctx.moveTo(hx,hy+hs*.9);
   ctx.bezierCurveTo(hx-hs*1.3,hy,hx-hs*.7,hy-hs*1.1,hx,hy-hs*.35);
   ctx.bezierCurveTo(hx+hs*.7,hy-hs*1.1,hx+hs*1.3,hy,hx,hy+hs*.9);ctx.fill();
   ctx.fillStyle='rgba(255,255,255,.55)';ctx.beginPath();
   ctx.ellipse(hx-hs*.35,hy-hs*.25,hs*.28,hs*.16,-.6,0,7);ctx.fill();ctx.restore()};
  const heartsAround=(cx,cy,n,spread)=>{for(let i=0;i<n;i++)
   heart2(cx+Math.sin(i*2.3+t*1.6)*spread,cy-((t*30+i*23)%70),7+(i%3)*2,.82)};
  // --- Belly ride: the trainer stands ON the round white belly ---
  // Sprite geometry (760x600, drawn showLen wide x .789*showLen tall,
  // centred on (cx,cy)): the white chin merges into the belly around
  // x=55-60%, so anchoring there read as standing on her head. Put the
  // feet further right and a touch lower -- x=72% of the sprite, where
  // the broad white belly dome is unmistakable and clear of the head --
  // sunk 3px into the fluff, following bob, squash and rotation.
  const bellyPoint=(cx,cy,rot=0,squash=1,sc=1)=>{
   const lx=showLen*.22*sc,ly=-showLen*.052*squash*sc;
   return[cx+lx*Math.cos(rot)-ly*Math.sin(rot),
    cy+lx*Math.sin(rot)+ly*Math.cos(rot)+3]};
  const drawBellyTrainer=(cx,cy,rot=0,squash=1,pose='ride',sc=1)=>{
   const [fx,fy]=bellyPoint(cx,cy,rot,squash,sc);
   ctx.save();ctx.translate(fx,fy);ctx.rotate(rot*.65);
   ctx.fillStyle='rgba(122,92,78,.30)';ctx.beginPath(); // dent in the fluff
   ctx.ellipse(0,2,trainerH*.32,trainerH*.075,0,0,7);ctx.fill();ctx.restore();
   ctx.save();ctx.translate(fx,fy);
   ctx.rotate(rot*.65+Math.sin(t*5.2)*.035); // balancing wobble
   ctx.translate(-fx,-fy);
   drawTrainer(fx,fy,trainerH,pose,t);ctx.restore();
   return[fx,fy]};
  const drawSnackFish=(fx,fy,rot,sc=1)=>{
   ctx.save();ctx.translate(fx,fy);ctx.rotate(rot);ctx.scale(sc,sc);
   const fg=ctx.createLinearGradient(0,-6,0,6);
   fg.addColorStop(0,'#eef6fa');fg.addColorStop(.55,'#b9cfdd');fg.addColorStop(1,'#7fa3ba');
   ctx.fillStyle=fg;ctx.beginPath();ctx.ellipse(0,0,11,5,0,0,7);ctx.fill();
   ctx.beginPath();ctx.moveTo(-10,0);ctx.lineTo(-17,-6);ctx.lineTo(-17,6);ctx.closePath();ctx.fill();
   ctx.fillStyle='#223';ctx.beginPath();ctx.arc(6,-1,1.6,0,7);ctx.fill();
   ctx.strokeStyle='rgba(70,110,140,.6)';ctx.lineWidth=1.2;
   ctx.beginPath();ctx.arc(2,0,4.4,-1.1,1.1);ctx.stroke();ctx.restore()};
  // Fish bucket perched on the belly slope, tails sticking out.
  const drawSnackBucket=(bx,by,rot=0)=>{
   const bw=trainerH*.46,bh=trainerH*.38;
   ctx.save();ctx.translate(bx,by);ctx.rotate(rot);
   drawSnackFish(-bw*.20,-bh*.92,-2.25,.72);
   drawSnackFish(bw*.16,-bh*.98,-.85,.78);
   const bg3=ctx.createLinearGradient(-bw/2,0,bw/2,0);
   bg3.addColorStop(0,'#c7d8e2');bg3.addColorStop(.45,'#f4fafc');bg3.addColorStop(1,'#9db8c8');
   ctx.fillStyle=bg3;ctx.beginPath();
   ctx.moveTo(-bw/2,-bh);ctx.lineTo(bw/2,-bh);ctx.lineTo(bw*.40,0);ctx.lineTo(-bw*.40,0);
   ctx.closePath();ctx.fill();
   ctx.fillStyle='#e8f2f6';rr(-bw*.54,-bh-4,bw*1.08,7,3);ctx.fill();
   ctx.strokeStyle='rgba(20,90,140,.55)';ctx.lineWidth=1.8;
   ctx.beginPath();ctx.arc(0,-bh-3,bw*.40,Math.PI*1.08,Math.PI*1.92);ctx.stroke();
   ctx.fillStyle='rgba(20,90,140,.20)';ctx.fillRect(-bw*.40,-bh*.42,bw*.80,3);
   ctx.restore()};
  // One fish at a time: bucket -> mouth, then chewing crumbs + hearts.
  // Returns the chew pulse (0..1) so the belly can bounce with each bite.
  const bellyMeal=(bx,by,mx,my,cycles)=>{
   const cyc=ap*cycles,fp=cyc-Math.floor(cyc);
   if(fp<.68){const q=fp/.68;
    drawSnackFish(lerp(bx,mx,q),lerp(by,my,q)-Math.sin(q*Math.PI)*46,
     lerp(-.5,.9,q)+Math.sin(t*9)*.18,1)}
   else{const chew=(fp-.68)/.32;
    for(let i=0;i<6;i++){const seed=(i*37)%97/97;
     ctx.fillStyle=`rgba(255,214,150,${.9*(1-chew)})`;
     ctx.beginPath();ctx.arc(mx+Math.cos(seed*6.3)*16*chew,
      my+Math.sin(seed*6.3)*10*chew+chew*12,1.6+seed*1.8,0,7);ctx.fill()}
    heart2(mx+10,my-16-chew*22,6+chew*4,.9*(1-chew*.6));
    return Math.sin(chew*Math.PI)}
   return 0};
  if(act==='mpGreet'){ // surfaces, satisfied face to the crowd
   const bobY=poolY+Math.sin(t*2.0)*3;
   ctx.save();ctx.translate(W*.5,bobY+showLen*.10);ctx.rotate(Math.sin(t*1.4)*.04);
   fishShape(e,showLen,showLen*.44,t);ctx.restore();
   ctx.strokeStyle='rgba(255,255,255,.65)';ctx.lineWidth=2;
   ctx.beginPath();ctx.ellipse(W*.5,poolY+4,showLen*.58,9,0,0,7);ctx.stroke();
   heartsAround(W*.5,poolY-showLen*.22,6,showLen*.42);
   // big satisfied yawn: bubble ring + sleepy Zzz drifting up
   const yawn=Math.sin(clamp(ap*1.4,0,1)*Math.PI);
   ctx.strokeStyle=`rgba(220,245,255,${.75*yawn})`;ctx.lineWidth=3;
   ctx.beginPath();ctx.ellipse(W*.5+showLen*.46,bobY-showLen*.10,
    10+yawn*20,7+yawn*13,0,0,7);ctx.stroke();
   ctx.fillStyle='rgba(253,246,227,.92)';ctx.textAlign='center';
   for(let i=0;i<3;i++){const zp=((t*.45+i/3)%1);
    ctx.globalAlpha=1-zp;ctx.font='700 '+(15+zp*15)+'px sans-serif';
    ctx.fillText('Z',W*.5+showLen*.30+zp*26,poolY-showLen*.30-zp*54)}
   ctx.globalAlpha=1;
   drawTrainer(trainerX,trainerY,trainerH,'signal',t);
  }else if(act==='mpSnack'){ // trainer tosses fish; round belly bounce catch
   const bounce=Math.abs(Math.sin(ap*Math.PI*2));
   const x=W*.46,y=poolY-showLen*.10-bounce*H*.10;
   ctx.save();ctx.translate(x,y);ctx.rotate(-.28+ap*.5);
   fishShape(e,showLen,showLen*.44,t);ctx.restore();
   splashBurst(x,poolY+6,1.15,ap*2.2,true);
   drawTrainer(W*.72,trainerY,trainerH,'signal',t);
   for(let i=0;i<3;i++){const fp=((ap*1.6+i/3)%1);
    const fx=lerp(W*.70,x+showLen*.42,fp);
    const fy=lerp(trainerY-trainerH*.72,y-showLen*.16,fp)-Math.sin(fp*Math.PI)*54;
    ctx.save();ctx.translate(fx,fy);ctx.rotate(fp*6+i);
    ctx.fillStyle='#d7e6ee';ctx.beginPath();ctx.ellipse(0,0,11,5,0,0,7);ctx.fill();
    ctx.beginPath();ctx.moveTo(-11,0);ctx.lineTo(-18,-6);ctx.lineTo(-18,6);ctx.closePath();ctx.fill();
    ctx.fillStyle='#223';ctx.beginPath();ctx.arc(6,-1,1.6,0,7);ctx.fill();ctx.restore()}
   if(ap>.55){heartsAround(x+showLen*.25,y-showLen*.25,5,44);
    // polite burp: heart bubbles pop from the mouth
    for(let i=0;i<4;i++){const bp=((ap*2.4+i/4)%1);
     heart2(x+showLen*.48+bp*34,y-showLen*.18-bp*46,5+bp*6,.9*(1-bp))}}
   if(ai===1&&ap>.78){ // last fish balances on the nose, trainer applauds
    ctx.save();ctx.translate(x+showLen*.50,y-showLen*.30);ctx.rotate(Math.sin(t*7)*.16);
    ctx.fillStyle='#d7e6ee';ctx.beginPath();ctx.ellipse(0,0,13,6,0,0,7);ctx.fill();
    ctx.beginPath();ctx.moveTo(-13,0);ctx.lineTo(-20,-7);ctx.lineTo(-20,7);ctx.closePath();ctx.fill();
    ctx.fillStyle='#223';ctx.beginPath();ctx.arc(7,-1,1.8,0,7);ctx.fill();ctx.restore()}
  }else if(act==='mpBelly'){ // belly ride #1: she swims across the pool
   // with the trainer on her round white belly, feeding her on the way
   const cx=lerp(W*.27,W*.61,ap);
   const grow=1+ap*.035; // belly swells a little as she eats
   const chewPhase=(ap*3)%1,chew=chewPhase>.68?Math.sin((chewPhase-.68)/.32*Math.PI):0;
   const sq=Math.sin(t*5.0)*.022+chew*.030; // belly squash under the trainer
   const rot=Math.sin(t*1.8)*.03+chew*.02;
   const cy=poolY+showLen*.04+Math.sin(t*3.4)*3;
   ctx.strokeStyle='rgba(255,255,255,.65)';ctx.lineWidth=2;
   ctx.beginPath();ctx.ellipse(cx,poolY+6,showLen*.60,10,0,0,7);ctx.stroke();
   splashBurst(cx-showLen*.42,poolY+6,.8,.30+Math.sin(t*4.2)*.10,true);
   ctx.save();ctx.translate(cx,cy);ctx.rotate(rot);
   ctx.scale(grow*(1+sq),grow*(1-sq));
   fishShape(e,showLen,showLen*.44,t);ctx.restore();
   // belly-drum rings ripple off the round belly with each chew
   for(let i=0;i<3;i++){const rp=((ap*3+i/3)%1);
    ctx.strokeStyle=`rgba(255,183,205,${.60*(1-rp)})`;ctx.lineWidth=3;
    ctx.beginPath();ctx.ellipse(cx+showLen*.13,cy+showLen*.10,
     showLen*(.17+rp*.28),showLen*(.11+rp*.17),0,0,7);ctx.stroke()}
   // Belly ride #1 of two: hop on early (about 12% in, from the stage
   // left where she starts), ride the whole swim across the pool
   // (about 2s), then hop off onto the stage right at 84%.
   const rideMix=ap<.12?clamp((ap-.05)/.07,0,1):ap>.84?clamp(1-(ap-.84)/.07,0,1):1;
   const rideEase=rideMix*rideMix*(3-2*rideMix);
   const stageX=ap<.5?W*.44:W*.72; // waits left (clear of 2nd trainer), lands right
   const [bellyFx,bellyFy]=bellyPoint(cx,cy,rot,1-sq,grow);
   const fx=lerp(stageX,bellyFx,rideEase);
   const fy=lerp(trainerY,bellyFy,rideEase)-Math.sin(rideEase*Math.PI)*trainerH*.16;
   if(rideEase>=.99)drawBellyTrainer(cx,cy,rot,1-sq,'ride',grow);
   else drawTrainer(fx,fy,trainerH,rideEase>.05?'ride':'signal',t);
   const bx=lerp(stageX+trainerH*.58,bellyFx+trainerH*.58,rideEase);
   const by=lerp(trainerY+trainerH*.16,bellyFy+trainerH*.16,rideEase);
   drawSnackBucket(bx,by,.06);
   bellyMeal(bx,by-trainerH*.42,cx+showLen*.02,cy-showLen*.10,3);
   heartsAround(cx,cy-showLen*.30,6,showLen*.42);
   if(ap>.84)for(let i=0;i<4;i++){const bp=((ap*2.6+i/4)%1);
    heart2(cx+showLen*.06+bp*32,cy-showLen*.16-bp*46,5+bp*6,.9*(1-bp))} // satisfied burp
  }else if(act==='mpHeart'){ // highest jump, heart burst at the peak
   const [x,y,rot]=arc(W*.14,W*.86,H*.46);
   splashBurst(W*.14,poolY+4,1.45,ap*2.0,true);
   ctx.save();ctx.translate(x,y);ctx.rotate(rot);
   fishShape(e,showLen,showLen*.44,t);ctx.restore();
   for(let i=0;i<22;i++){const seed=(i*41)%97/97;
    ctx.fillStyle=`rgba(240,252,255,${.8*(1-ap*.55)})`;
    ctx.beginPath();ctx.arc(x-showLen*.42+seed*showLen*.84,y+showLen*.20+seed*42*ap,1.8+seed*2.6,0,7);ctx.fill()}
   if(ap>.34&&ap<.78){const pk=1-Math.abs(ap-.56)/.22;
    heart2(x-showLen*.10,y-showLen*.34,16+pk*15,.95);
    heartsAround(x,y-showLen*.22,8,showLen*.55)}
   splashBurst(W*.86,poolY+4,1.6,(ap-.72)*3.4,true);
   drawTrainer(W*.72,trainerY,trainerH,ap>.34&&ap<.78?'wave':'signal',t);
  }else if(act==='mpSplash'){ // happy tail splash over the premium seats
   const slap=Math.sin(clamp(ap*1.25,0,1)*Math.PI);
   ctx.save();ctx.translate(W*.5,poolY+showLen*.16);ctx.rotate(Math.PI*.86-slap*.5);
   fishShape(e,showLen,showLen*.44,t);ctx.restore();
   splashBurst(W*.5,poolY+4,1.8,ap*1.5,true);
   if(ap>.32){const f=clamp((ap-.32)/.5,0,1);
    for(let i=0;i<80;i++){const seed=(i*47)%101/101,seed2=(i*31)%89/89;
     const px=W*(.5+(seed-.5)*1.2*f),py=poolY-H*.06-f*H*.36+seed2*H*.32*f+165*f*f;
     ctx.fillStyle=i%9===0?`rgba(255,150,185,${.85*(1-f*.5)})`:`rgba(238,250,255,${.88*(1-f*.55)})`;
     ctx.beginPath();ctx.arc(px,py,1.8+seed2*3.8,0,7);ctx.fill()}
    for(let i=0;i<16;i++){const seed=(i*61)%101/101,seed2=(i*43)%97/97;
     ctx.fillStyle=`rgba(220,245,255,${.34*f})`;
     ctx.beginPath();ctx.arc(seed*W,H*(.25+seed2*.7),3+seed2*7,0,7);ctx.fill()}}
   heartsAround(W*.5,poolY-H*.18,5,showLen*.5);
   // hiccup rings timed with each tail slap
   for(let i=0;i<3;i++){const hp=((ap*2.5+i/3)%1);
    ctx.strokeStyle=`rgba(255,220,235,${.7*(1-hp)})`;ctx.lineWidth=2.6;
    ctx.beginPath();ctx.ellipse(W*.5,poolY-H*.10,hp*W*.34,hp*H*.10,0,0,7);ctx.stroke()}
   drawTrainer(W*.30,trainerY,trainerH,'wave',t);
  }else{ // mpFinale: belly ride #2 -- cruise across the pool on her
   // belly, nap mid-ride, wake up still riding, then hop off and wave
   const x=lerp(W*.18,W*.76,ap),y=poolY+Math.sin(t*2.6)*3;
   ctx.strokeStyle='rgba(255,255,255,.78)';ctx.lineWidth=3;ctx.lineCap='round';
   for(let k=0;k<3;k++){ctx.beginPath();
    ctx.moveTo(x-showLen*.45,y+8+k*7);
    ctx.quadraticCurveTo(x-showLen*.85,y+14+k*10,x-showLen*1.25,y+6+k*13);ctx.stroke()}
   splashBurst(x-showLen*.5,poolY+6,.95,.35+Math.sin(t*5)*.12,true);
   const nap=ap>.44&&ap<.66;
   const sq=(nap?.012:.026)*Math.sin(t*(nap?2.2:5.2)); // belly bounce / slow breathing
   const cy=y+showLen*.06,rot=Math.sin(t*1.9)*.025;
   ctx.save();ctx.translate(x,cy);ctx.rotate(rot);ctx.scale(1+sq,1-sq);
   fishShape(e,showLen,showLen*.44,t);ctx.restore();
   // Belly ride #2 of two: hop on at about 12% (stage left), ride the
   // cruise across the pool through the nap (about 2s of travel), wake
   // up on the belly, hop off at 82% and wave from the stage.
   const rideMix=ap<.12?clamp((ap-.05)/.07,0,1):ap>.82?clamp(1-(ap-.82)/.07,0,1):1;
   const rideEase=rideMix*rideMix*(3-2*rideMix);
   const stageX=ap<.5?W*.43:W*.72; // waits left (clear of 2nd trainer), lands right
   const [bellyFx,bellyFy]=bellyPoint(x,cy,rot,1-sq);
   const fx=lerp(stageX,bellyFx,rideEase);
   const fy=lerp(trainerY,bellyFy,rideEase)-Math.sin(rideEase*Math.PI)*trainerH*.16;
   if(rideEase>=.99)drawBellyTrainer(x,cy,rot,1-sq,'ride');
   else drawTrainer(fx,fy,trainerH,ap>.89?'wave':rideEase>.05?'ride':'signal',t);
   heartsAround(x,y-showLen*.34,9,showLen*.6);
   if(nap){ // food coma: nap mid-ride, trainer perched on the belly
    ctx.fillStyle='rgba(253,246,227,.94)';ctx.textAlign='center';
    for(let i=0;i<3;i++){const zp=((t*.5+i/3)%1);
     ctx.globalAlpha=1-zp;ctx.font='700 '+(14+zp*16)+'px sans-serif';
     ctx.fillText('Z',x+showLen*.30+zp*24,y-showLen*.36-zp*50)}
    ctx.globalAlpha=1}
   if(ap>.86)heart2(x,H*.34,20,.95); // awake and happy; trainer hops off and waves
  }
 }else if(act==='signal'){
  // animal surfaces in front of the stage, trainer gives the hand signal
  const bobY=poolY+Math.sin(t*2.2)*3;
  ctx.save();ctx.translate(W*.5,bobY+showLen*.10);
  ctx.globalAlpha=.96;fishShape(e,showLen,showLen*.36,t);ctx.restore();
  ctx.strokeStyle='rgba(255,255,255,.6)';ctx.lineWidth=2;
  ctx.beginPath();ctx.ellipse(W*.5,poolY+4,showLen*.55,9,0,0,7);ctx.stroke();
  drawTrainer(trainerX,trainerY,trainerH,'signal',t);
 }else if(act==='syncjump'){
  // three abreast, same arc, noses up together (companions drawn above)
  const [x,y,rot]=arc(W*.14,W*.86,H*.34);
  splashBurst(W*.14,poolY+4,.95,ap*2.1,false);
  ctx.save();ctx.translate(x,y);ctx.rotate(rot);
  fishShape(e,showLen,showLen*.36,t);ctx.restore();
  splashBurst(W*.86,poolY+4,1.1,(ap-.72)*3.4,false);
  drawTrainer(trainerX,trainerY,trainerH,ap>.75?'wave':'signal',t);
 }else if(act==='tailburst'){
  // Orca breaches sideways and bursts a fan of spray off its tail fluke
  // toward the front rows.
  const breach=Math.sin(clamp(ap*1.15,0,1)*Math.PI);
  const x=lerp(W*.34,W*.62,ap),y=poolY-breach*H*.24;
  ctx.save();ctx.translate(x,y);ctx.rotate(-.55+ap*1.15);
  fishShape(e,showLen,showLen*.36,t);ctx.restore();
  splashBurst(W*.34,poolY+6,1.5,ap*1.9,true);
  if(ap>.30){const f=clamp((ap-.30)/.55,0,1);
   for(let i=0;i<80;i++){const seed=(i*53)%101/101,seed2=(i*37)%89/89;
    const ang=-Math.PI*(.15+seed*.75),v=(240+seed2*260)*f;
    const px=x-showLen*.42+Math.cos(ang)*v*.9;
    const py=y+Math.sin(ang)*v*.55+300*f*f;
    if(py>poolY+8)continue;
    ctx.fillStyle=`rgba(240,252,255,${.9*(1-f*.5)})`;
    ctx.beginPath();ctx.arc(px,py,1.6+seed2*3.4,0,7);ctx.fill()}
   // sheet of water reaching the poncho front row
   ctx.fillStyle=`rgba(190,235,255,${.20*f})`;
   ctx.beginPath();ctx.moveTo(x-showLen*.4,y);
   ctx.quadraticCurveTo(W*.5,poolY-H*.30*f,W*.92,poolY-H*.02);
   ctx.lineTo(W*.08,poolY-H*.02);
   ctx.quadraticCurveTo(W*.4,poolY-H*.22*f,x-showLen*.4,y);ctx.fill()}
  splashBurst(x+showLen*.3,poolY+6,1.45,(ap-.68)*3.2,true);
  drawTrainer(trainerX,trainerY,trainerH,ap>.7?'wave':'signal',t);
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
  // ball hangs from a wire strung across the stadium roof
  ctx.strokeStyle='rgba(40,60,80,.9)';ctx.lineWidth=2.2;
  ctx.beginPath();ctx.moveTo(W*.03,H*.10);ctx.lineTo(ballX+Math.sin(swing)*44,ballY-17);
  ctx.lineTo(W*.97,H*.10);ctx.stroke();
  ctx.strokeStyle='rgba(40,60,80,.55)';ctx.lineWidth=1.4;
  ctx.beginPath();ctx.moveTo(ballX+Math.sin(swing)*44,ballY-17);
  ctx.lineTo(ballX+Math.sin(swing)*44,H*.06);ctx.stroke();
  const bx=ballX+Math.sin(swing)*44,by=ballY+Math.abs(Math.sin(swing))*8;
  const bg2=ctx.createRadialGradient(bx-6,by-7,3,bx,by,19);
  bg2.addColorStop(0,'#ffb3ab');bg2.addColorStop(.5,'#ff4757');bg2.addColorStop(1,'#c81e3a');
  ctx.fillStyle=bg2;ctx.beginPath();ctx.arc(bx,by,17,0,7);ctx.fill();
  ctx.fillStyle='rgba(255,255,255,.75)';ctx.beginPath();ctx.ellipse(bx-6,by-7,5,3.4,-.6,0,7);ctx.fill();
  const [x,y,rot]=arc(W*.20,W*.80,H*.40);
  splashBurst(W*.20,poolY+4,.95,ap*2.1,false);
  ctx.save();ctx.translate(x,y);ctx.rotate(rot*.82);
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
  fishShape(e,showLen,showLen*.36,t);ctx.restore();
  drawTrainer(x+showLen*.06,y-showLen*.10,trainerH,'ride',t);
 }
 if((showAnim.hype||0)>.08){ // hype: audience on its feet, confetti rain
  for(let i=0;i<56;i++){const seed=(i*47)%101/101,seed2=(i*31)%89/89;
   const cx=seed*W,cy=H*.16+((t*(46+seed2*60)+i*37)%(H*.42));
   ctx.save();ctx.translate(cx,cy);ctx.rotate(t*3+i);
   ctx.globalAlpha=Math.min(.95,(showAnim.hype||0))* (1-(cy-H*.16)/(H*.42));
   ctx.fillStyle=['#ffb020','#ff6b8a','#57c8e8','#8fe3b0'][i%4];
   ctx.fillRect(-4,-2,8,4);ctx.restore()}}
 // confetti burst spawned by each hype press (falls from the stands)
 if(showAnim.confetti&&showAnim.confetti.length){
  showAnim.confetti=showAnim.confetti.filter(c=>t-c.born<c.life);
  showAnim.confetti.forEach(c=>{const age=t-c.born;
   const cx=(c.x+c.vx*age)*W,cy=(c.y+c.vy*age+.055*age*age)*H;
   ctx.save();ctx.translate(cx,cy);ctx.rotate(c.rot+c.vr*age);
   ctx.globalAlpha=Math.max(0,Math.min(1,(c.life-age)/.6));
   ctx.fillStyle=c.c;ctx.fillRect(-5,-2.5,10,5);ctx.restore()})}
 // cheer caption popping over the stands right after a press
 if(showAnim.hypeBurstAt&&t-showAnim.hypeBurstAt<1.6){
  const age=t-showAnim.hypeBurstAt,pop=age<.18?age/.18:1;
  const fs=(30+Math.min(3,showAnim.hypeCombo||1)*5)*(.6+.4*pop);
  ctx.save();ctx.textAlign='center';
  ctx.globalAlpha=age>1.1?Math.max(0,1-(age-1.1)/.5):1;
  ctx.font='900 '+fs+'px "Hiragino Sans","Noto Sans JP",sans-serif';
  ctx.lineWidth=6;ctx.strokeStyle='rgba(120,40,10,.85)';
  const cy=H*.30-age*H*.045;
  ctx.strokeText(showAnim.hypeText||'拍手・歓声！',W*.5,cy);
  ctx.fillStyle='#ffe9a8';
  ctx.fillText(showAnim.hypeText||'拍手・歓声！',W*.5,cy);ctx.restore()}
 // title plate + act name + progress dots
 ctx.save();ctx.textAlign='center';
 const plateW=Math.min(W*.88,320);
 ctx.fillStyle='rgba(5,22,36,.78)';rr(W*.5-plateW/2,H*.135,plateW,46,13);ctx.fill();
 ctx.strokeStyle='rgba(201,163,92,.85)';ctx.lineWidth=1.4;ctx.stroke();
 ctx.fillStyle='#fdf6e3';ctx.font='600 16px "Hiragino Mincho ProN","Yu Mincho",serif';
 ctx.fillText(actName,W*.5,H*.135+21);
 ctx.font='11px sans-serif';ctx.fillStyle='#e8cf96';ctx.fillText(showAnim.title,W*.5,H*.135+38);
 acts.forEach((_,i)=>{ctx.fillStyle=(encore||i===ai)?'#ffb020':'rgba(255,255,255,.5)';
  ctx.beginPath();ctx.arc(W*.5+(i-(acts.length-1)/2)*16,H*.135+58,(encore||i===ai)?5:3.4,0,7);ctx.fill()});
 ctx.restore();
 const vg=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*.42,W/2,H/2,Math.max(W,H)*.82);
 vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,16,36,.30)');
 ctx.fillStyle=vg;ctx.fillRect(0,0,W,H);
 if(encore&&encoreP>.84){ // soft curtain fade instead of a hard cut
  ctx.fillStyle='rgba(4,18,32,'+((encoreP-.84)/.16*.38)+')';
  ctx.fillRect(0,0,W,H)}
}
// pointer: drag = look around (yaw/pitch). Tap a corridor tank = frontal view.
// Pinch / wheel in frontal view = step to/from the glass.
// Decor can be dragged once you are close to the glass (approach > .45).
let pointers=new Map(),pinchD=0,tapStart=null;const resyncPtr=new Set();
function pointInQuad(x,y,pts){let inside=false;
 for(let i=0,j=pts.length-1;i<pts.length;j=i++){
  const xi=pts[i][0],yi=pts[i][1],xj=pts[j][0],yj=pts[j][1];
  if(((yi>y)!==(yj>y))&&(x<(xj-xi)*(y-yi)/(yj-yi)+xi))inside=!inside}
 return inside}
cv.addEventListener('pointerdown',e=>{try{cv.setPointerCapture(e.pointerId)}catch(err){}
pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
if(pointers.size===1){tapStart={x:e.clientX,y:e.clientY,t:Date.now()};
 if(mode==='walk'){const r=cv.getBoundingClientRect();
  const px2=e.clientX-r.left,py2=e.clientY-r.top;
  pendingShop=shopQuads.some(q=>pointInQuad(px2,py2,q));
  const phit=pendingShop?null:[...plaqueQuads].reverse().find(q=>pointInQuad(px2,py2,q.pts));
  pendingPlaque=phit?phit.areaId:null;
  const hit=(phit||pendingShop)?null:[...tankQuads].reverse().find(q=>pointInQuad(px2,py2,q.pts));
  pendingTank=hit?hit.areaId:null}}
dragDecor=null;
if(mode==='view'&&tankRect&&pointers.size===1){const r=cv.getBoundingClientRect();
 const x=(e.clientX-r.left-tankRect.x)/tankRect.w,y=(e.clientY-r.top-tankRect.y)/tankRect.h;
 dragDecor=[...S.decor].reverse().find(d=>{if(d.area!==cur)return false;
  const cx2=d.x-yaw*(.02+d.y*.14); // drawn centre, incl. look-around parallax
  const rad=Math.max(46,54*(d.scale||1)); // finger-sized, grows with the decor
  return Math.hypot((x-cx2)*tankRect.w,(y-d.y)*tankRect.h)<rad})||null;
 if(dragDecor){selectedDecor=dragDecor;dragDecorOff={x:dragDecor.x-x,y:dragDecor.y-y};
  tapStart=null}}});
cv.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId))return;
if(resyncPtr.has(e.pointerId)){resyncPtr.delete(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});return}
const old=pointers.get(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
if(pointers.size===2){const p=[...pointers.values()],d=Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);
 if(dragDecor){const dd=dragDecor;dragDecor=null;save();
  const dm=DECOR.find(x=>x.id===dd.id);toast((dm?dm.name:'飾り')+'の位置を保存したよ')}
 if(pinchD&&mode==='view')approachTarget=clamp01(approachTarget+(d-pinchD)/230);pinchD=d;tapStart=null}
else if(dragDecor&&tankRect){const r=cv.getBoundingClientRect();
 dragDecor.x=Math.max(.03,Math.min(.97,(e.clientX-r.left-tankRect.x)/tankRect.w+dragDecorOff.x));
 dragDecor.y=Math.max(.05,Math.min(.97,(e.clientY-r.top-tankRect.y)/tankRect.h+dragDecorOff.y))}
else{const dx=e.clientX-old.x,dy=e.clientY-old.y;
 // Drag = turn your head the way you drag, everywhere. Corridor yaw is
 // right-positive; trip heading is bearing-style (south 0, east +90deg),
 // where turning right DECREASES the angle -- so the sign flips there.
 // (This was the "drag right, view goes left" bug outside.)
 const vw=Math.max(1,cv.clientWidth),vh=Math.max(1,cv.clientHeight);
 if(mode==='trip'&&trip&&trip.phase==='car'){
  yawTarget=trip.heading;pitchTarget=0} // front only: steer with the wheel
 else if(mode==='trip'){yawTarget=wrapYaw(yawTarget-dx/vw*2.35);
  if(trip)trip.lookHold=5}
 else if(mode==='walk')yawTarget=wrapYaw(yawTarget+dx/vw*2.6);
 else yawTarget=clamp(yawTarget+dx/vw*1.9,-1.15,1.15); // at the glass
 if(!(mode==='trip'&&trip&&trip.phase==='car'))
  pitchTarget=clamp(pitchTarget-dy/vh*1.30,-1.22,1.22); // up looks up
 if(mode==='view'&&Math.abs(dy)>Math.abs(dx)*1.6)
  approachTarget=clamp01(approachTarget-dy/Math.max(1,cv.clientHeight)*1.15)}});
const endP=e=>{const wasTap=tapStart&&pointers.size===1&&Date.now()-tapStart.t<560&&
 Math.hypot(e.clientX-tapStart.x,e.clientY-tapStart.y)<20;
 pointers.delete(e.pointerId);resyncPtr.delete(e.pointerId);
 if(pointers.size<2)pinchD=0;
 pointers.forEach((v,id)=>resyncPtr.add(id)); // remaining finger: no jump
 if(dragDecor){dragDecor=null;save()}
 else if(wasTap&&mode==='walk'){const r=cv.getBoundingClientRect();
  const x=e.clientX-r.left,y=e.clientY-r.top;
  if(shopQuads.some(q=>pointInQuad(x,y,q))){pendingShop=null;enterShop();tapStart=null;return}
  const phit=[...plaqueQuads].reverse().find(q=>pointInQuad(x,y,q.pts));
  if(phit){pendingPlaque=null;tankPlaqueUI(phit.areaId);tapStart=null;return}
  let hit=[...tankQuads].reverse().find(q=>pointInQuad(x,y,q.pts));
  if(!hit){ // forgiving fallback: nearest tank centre within reach
   let best=1e9;for(const q of tankQuads){const cx=q.pts.reduce((s,p)=>s+p[0],0)/4,cy=q.pts.reduce((s,p)=>s+p[1],0)/4;
    const d=Math.hypot(x-cx,y-cy);if(d<best){best=d;hit=q}}
   if(best>Math.max(120,cv.clientWidth*.42))hit=null}
  if(hit)enterView(hit.areaId);else pendingTank=null}
 tapStart=null};
cv.addEventListener('pointerup',endP);
const cancelP=e=>{pointers.delete(e.pointerId);resyncPtr.delete(e.pointerId);
 if(pointers.size<2)pinchD=0;pointers.forEach((v,id)=>resyncPtr.add(id));
 tapStart=null;if(dragDecor){dragDecor=null;save()}};
cv.addEventListener('pointercancel',cancelP);
cv.addEventListener('lostpointercapture',cancelP);
// A pointerup/cancel that lands outside the canvas (modal, system UI)
// must still release the drag, or look-around dies on the next touch.
addEventListener('pointerup',e=>{if(pointers.has(e.pointerId))cancelP(e)});
addEventListener('pointercancel',e=>{if(pointers.has(e.pointerId))cancelP(e)});
addEventListener('blur',resetInputs);
document.addEventListener('contextmenu',e=>e.preventDefault());
let _lastPointerAt=0;
addEventListener('pointerdown',()=>_lastPointerAt=Date.now(),true);
addEventListener('pointermove',()=>_lastPointerAt=Date.now(),true);
setInterval(()=>{ // a pointerup lost to system UI must not kill look-around
 if(pointers.size&&Date.now()-_lastPointerAt>4000)resetInputs()},1000);
document.addEventListener('visibilitychange',()=>{if(document.hidden){resetInputs();
  if(AC&&AC.state==='running')AC.suspend().catch(()=>{})}
 else if(AC&&AC.state==='suspended'&&!S.muted)AC.resume().catch(()=>{})});
cv.addEventListener('wheel',e=>{e.preventDefault();
 if(mode==='view')approachTarget=clamp01(approachTarget+(e.deltaY<0?.13:-.13));
  else if(mode==='walk'&&!sitting){const step=e.deltaY<0?.85:-.85;cancelAutoPath();
  pos=clamp(pos+step*Math.cos(yaw)/routeDeriv(pos),ROUTE_MIN,ROUTE_MAX);
  lat+=step*Math.sin(yaw)/1.55;applyWalkCollision()}},{passive:false});
// --- joystick: left thumb walks/drives/sails; knob follows the finger ---
// Axes are screen-true and never inverted anywhere: joy.x>0 = pushed
// right, joy.y<0 = pushed up. Every consumer (walk, car, boat) reads the
// same convention, so up always means forward.
(function(){const joyEl=$('#joy'),knob=$('#joyKnob'),label=$('#joyLabel');
 if(!joyEl)return;let joyId=null;
 function setKnob(dx,dy){knob.style.transform=`translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px))`}
 const joyWord=()=>mode!=='trip'||!trip?'歩く'
  :trip.phase==='boat'?'船':trip.phase==='car'?'運転'
  :trip.phase==='dive'?'泳ぐ':'歩く';
 function update(e){const r=joyEl.getBoundingClientRect();
  let dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2);
  const max=r.width/2-4,d=Math.hypot(dx,dy);
  if(d>max){dx=dx/d*max;dy=dy/d*max}
  // Direction preserved exactly; magnitude past a tiny dead zone with a
  // gentle curve: small tilt = slow/precise, full tilt = full input.
  const raw=Math.min(1,Math.hypot(dx,dy)/max);
  const shaped=raw<.045?0:Math.pow((raw-.045)/.955,1.12);
  if(raw>0&&shaped>0){joy.x=dx/max/raw*shaped;joy.y=dy/max/raw*shaped}
  else{joy.x=0;joy.y=0}
  joy.mag=shaped;joy.active=true;
  setKnob(dx,dy);
  if(label)label.textContent=joyWord()}
 function endJoy(e){
  if(e&&joyId!==null&&e.pointerId!==joyId)return;
  joyId=null;joy.active=false;joy.x=0;joy.y=0;joy.mag=0;
  setKnob(0,0);if(label)label.textContent=joyWord()}
 window.__resetJoy=()=>endJoy(null);
 // A fresh touch always adopts the stick, even if an earlier pointerup
 // was lost (app switch, capture loss) -- the stick can never stay dead
 // or keep a stale direction from a previous touch.
 joyEl.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();
  try{joyEl.setPointerCapture(e.pointerId)}catch(err){}
  joyId=e.pointerId;joy.active=true;try{audio()}catch(err){}update(e)});
 joyEl.addEventListener('pointermove',e=>{e.stopPropagation();
  if(e.pointerId===joyId)update(e)});
 joyEl.addEventListener('pointerup',endJoy);
 joyEl.addEventListener('pointercancel',endJoy);
 joyEl.addEventListener('lostpointercapture',endJoy);
 addEventListener('pointerup',endJoy);addEventListener('pointercancel',endJoy);
 addEventListener('blur',()=>endJoy(null))})();
// --- steering wheel (drag round) + pedals (hold) ---
(function(){const wheel=$('#steeringWheel');if(!wheel)return;
 const angleOf=e=>{const r=wheel.getBoundingClientRect();
  return Math.atan2(e.clientY-(r.top+r.height/2),
   e.clientX-(r.left+r.width/2))};
 const radiusOf=e=>{const r=wheel.getBoundingClientRect();
  return Math.hypot(e.clientX-(r.left+r.width/2),
   e.clientY-(r.top+r.height/2))};
 wheel.addEventListener('pointerdown',e=>{
  if(!(mode==='trip'&&trip&&trip.phase==='car'))return;
  e.preventDefault();e.stopPropagation();
  try{wheel.setPointerCapture(e.pointerId)}catch(err){}
  driveInput.dragging=true;driveInput.pointerId=e.pointerId;
  driveInput.lastAngle=angleOf(e);try{audio()}catch(err){}});
 wheel.addEventListener('pointermove',e=>{
  if(!driveInput.dragging||e.pointerId!==driveInput.pointerId)return;
  e.preventDefault();e.stopPropagation();
  if(radiusOf(e)<16){driveInput.lastAngle=angleOf(e);return} // hub
  const a=angleOf(e);let d=a-driveInput.lastAngle;
  while(d>Math.PI)d-=Math.PI*2;while(d<-Math.PI)d+=Math.PI*2;
  driveInput.lastAngle=a;
  driveInput.wheel=clamp(driveInput.wheel+d*1.08,-2.2,2.2);paintWheel()});
 const endWheel=e=>{if(e&&driveInput.pointerId!==null&&
   e.pointerId!==driveInput.pointerId)return;
  driveInput.dragging=false;driveInput.pointerId=null};
 wheel.addEventListener('pointerup',endWheel);
 wheel.addEventListener('pointercancel',endWheel);
 wheel.addEventListener('lostpointercapture',endWheel);
 const pedal=(id,key)=>{const b=$(id);if(!b)return;
  const on=e=>{if(!(mode==='trip'&&trip&&trip.phase==='car'))return;
   e.preventDefault();e.stopPropagation();
   try{b.setPointerCapture(e.pointerId)}catch(err){}
   driveInput[key]=true;b.classList.add('on');try{audio()}catch(err){}};
  const off=e=>{driveInput[key]=false;b.classList.remove('on')};
  b.addEventListener('pointerdown',on);
  b.addEventListener('pointerup',off);
  b.addEventListener('pointercancel',off);
  b.addEventListener('lostpointercapture',off);
  b.addEventListener('contextmenu',e=>e.preventDefault())};
 pedal('#accelBtn','accel');pedal('#brakeBtn','brake');
 addEventListener('blur',resetDriveInput)})();
// --- back to corridor + bench + keyboard (WASD/arrows, walking only) ---
(function(){
 const bb=$('#backBtn');if(bb)bb.addEventListener('click',()=>{if(mode==='trip')tripBack();else if(mode==='fureai')exitFureai();else exitView()});
 const hb=$('#hypeBtn');
 if(hb){let lastHypePress=0;
  hb.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();
   lastHypePress=performance.now();hypeShow()});
  hb.addEventListener('click',e=>{e.stopPropagation();
   if(performance.now()-lastHypePress>450)hypeShow()})}
 const cb2=$('#contextBtn');if(cb2)cb2.addEventListener('click',()=>contextAction());
 const sb=$('#sitBtn');
 let lastFishingTap=0;
 if(sb){ // fishing actions fire on pointerdown so mashing feels instant
  sb.addEventListener('pointerdown',e=>{
   if(mode==='trip'&&trip&&trip.fishing){
    e.preventDefault();e.stopPropagation();
    lastFishingTap=performance.now();try{audio()}catch(err){}
    tripSecondary()}})}
 if(sb)sb.addEventListener('click',()=>{try{audio()}catch(e){}
  if(performance.now()-lastFishingTap<450)return; // already handled on tap
  if(mode==='trip'&&trip){tripSecondary();return}
  if(sleeping)wakeUp();else if(sitting)standUp();
  else if(nearestBed())sleepDown(nearestBed());
  else if(nearCar())startTripWalk();else sitDown(nearestBench())});
 addEventListener('keydown',e=>{const k=e.key.toLowerCase();
  if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k))e.preventDefault();
  if(k!=='shift')keys.add(k);
  if(k===' '&&!e.repeat&&mode==='trip'&&trip&&trip.fishing)tripSecondary();
  if(k==='escape'){if(!modal.hidden)closeModal();else if(mode==='trip')tripBack();else if(mode==='fureai')exitFureai();else if(mode==='view')exitView()}
  if(k==='e'&&mode==='walk'){if(sleeping)wakeUp();else if(sitting)standUp();
   else if(nearestBed())sleepDown(nearestBed());else sitDown(nearestBench())}});
 addEventListener('keyup',e=>{const k=e.key.toLowerCase();
  keys.delete(k)});
 addEventListener('blur',()=>keys.clear())})();
// Modal open/close, the X button, backdrop tap and tutorial paging are
// bound by delegation near the top of this file (see openModal).
const rarityName=r=>starIcons(r);document.querySelectorAll('[data-icon]').forEach(e=>e.innerHTML=realIcon(e.dataset.icon));$('#close').innerHTML=realIcon('close');
function pick(pool,premium){let r=Math.random(),rar;if(premium){rar=r<.12?4:r<.45?3:2}else{rar=r<.03?4:r<.15?3:r<.45?2:1}
let c=pool.filter(s=>s.rarity===rar);if(!c.length)c=pool;return c[Math.floor(Math.random()*c.length)]}
// Premium 10-pull one-week discount campaign: 9,000 -> 2,500 coins until
// 2027-01-02 23:59 JST. Guarantees (unowned + rarity 3+) are unchanged,
// and the price returns to 9,000 automatically after the campaign ends.
const PREMIUM10_BASE_PRICE=9000,PREMIUM10_CAMPAIGN_PRICE=2500;
const PREMIUM10_CAMPAIGN_END=Date.parse('2027-01-02T23:59:59+09:00');
const premium10CampaignActive=()=>Date.now()<=PREMIUM10_CAMPAIGN_END;
const premium10Price=()=>premium10CampaignActive()?PREMIUM10_CAMPAIGN_PRICE:PREMIUM10_BASE_PRICE;
function doGacha(kind,count){const cost=kind==='premium'?(count===10?premium10Price():750):(count===10?2250:250);
if(S.coins<cost){const label=(kind==='premium'?'プレミアム':kind==='area'?areaById(cur).name+'エリア指定':'通常')+(count===10?'10連':'1回');
 return blockedToast(coinShortageReason(cost,label)+(kind==='premium'&&count===10?'。容量が原因ではないよ':''))}
let pool=(kind==='area'?SPECIES.filter(s=>s.area===cur):SPECIES)
 .filter(s=>!isSeaWhale(s)); // whales are met at sea, never drawn
// Capacity is a management/display figure only: it must never block a
// gacha pull. (It used to stop premium 10-pulls from about the 4th pull
// once totalCount passed capacity+20.) Same-species duplicates past the
// two-per-tank cap convert to coins below, so pulls stay safe to repeat.
S.coins-=cost;let results=[];
for(let i=0;i<count;i++){let sp=pick(pool,kind==='premium');
 // Premium pity: a rarity-4 is guaranteed by the 15th premium pull.
 if(kind==='premium'){S.pity++;if(S.pity>=15&&sp.rarity<4)sp=pick(SPECIES.filter(x=>x.rarity===4&&!isSeaWhale(x)),true);
  if(sp.rarity===4)S.pity=0}
 results.push(sp)}
if(kind==='premium'&&count===10){const un=SPECIES.filter(s=>!S.owned[s.id]&&!isSeaWhale(s));
 if(un.length){const g=un[Math.floor(Math.random()*un.length)];results[0]=g;
  // the guaranteed unowned species must not also appear as a duplicate slot
  for(let i=1;i<results.length;i++)if(results[i].id===g.id)results[i]=pick(pool.filter(x=>x.id!==g.id),true)}
 if(!results.some(s=>s.rarity>=3))results[1]=pick(SPECIES.filter(s=>s.rarity>=3&&!isSeaWhale(s)),true)}
if(count===10&&kind!=='premium'&&!results.some(s=>s.rarity>=2))results[0]=pick(pool.filter(s=>s.rarity>=2),false);
const before=new Set(S.discovered);let refund=0;const converted=new Map();
results.forEach((sp,i)=>{if(!S.discovered.includes(sp.id))S.discovered.push(sp.id);
 if((S.owned[sp.id]||0)>=MAX_PER_SPECIES){const v=duplicateCoinValue(sp);
  refund+=v;converted.set(i,v)}
 else S.owned[sp.id]=(S.owned[sp.id]||0)+1});
S.coins+=refund;S.happy=Math.min(100,S.happy+3);spawn();save();cheer();
_gachaResultHtml=`<h2>ガチャ結果</h2><p class="small">生き物の画像や名前をタップすると詳細が見られます</p><div class="gachaAgain"><button type="button" class="btn" onclick="doGacha('${kind}',${count})">同じガチャをもう一度</button><button type="button" class="btn alt" onclick="gachaUI()">ガチャに戻る</button></div><div class="result">${results.map((s,i)=>`<button type="button" class="rare${s.rarity} resultRow" onclick="speciesDetailUI('${s.id}','gacha')" aria-label="${escHtml(s.name)}の詳細"><span class="speciesMini">${speciesArt(s,true)}</span><span>${before.has(s.id)?'':'<b class="newBadge">NEW</b> '}${rarityName(s.rarity)} ${escHtml(s.name)} <span class="small">${escHtml(areaById(s.area).name)}｜約${s.size}cm｜所持${S.owned[s.id]||0}匹${converted.has(i)?`｜同種2匹上限のため +${converted.get(i)}コイン変換`:''}</span></span><span class="tapHint">詳細</span></button>`).join('')}</div>${refund?`<p>重複変換 合計 +${refund}コイン</p>`:''}<button type="button" class="btn" onclick="doGacha('${kind}',${count})">同じガチャをもう一度</button><button type="button" class="btn" data-close-modal>水槽を見る</button>`;
openModal(_gachaResultHtml)}
function gachaUI(){const campaign=premium10CampaignActive(),p10=premium10Price();
const btn=(cls,kind,count,cost,label)=>`<button type="button" class="btn${cls}"${blockedAttrs(S.coins<cost?coinShortageReason(cost,label)+(kind==='premium'&&count===10?'。容量が原因ではないよ':''):'')} onclick="doGacha('${kind}',${count})">${label} ${cost.toLocaleString()}${S.coins<cost?'（あと'+Math.ceil(cost-S.coins).toLocaleString()+'不足）':''}</button>`;
openModal(`<h2>ガチャ</h2><p>コイン ${Math.floor(S.coins).toLocaleString()}｜図鑑 ${S.discovered.length}/143</p><p class="small">同じ種類は1水槽に2匹まで。3匹目以降はコインに変換されます。クジラはガチャでは出ず、船で海へ出ると出会えます。容量 ${totalCount()}/${capacity()}匹は表示用で、ガチャを止めません。</p>
${btn('','normal',1,250,'通常 1回')}${btn('','normal',10,2250,'通常 10連（星2以上1体確定）')}
${btn(' alt','area',1,250,areaById(cur).name+'エリア指定 1回')}${btn(' alt','area',10,2250,areaById(cur).name+'エリア指定 10連')}
<h3>プレミアムガチャ</h3>${campaign?`<div class="campaignBox"><b>1週間限定 値下げキャンペーン中！</b><span>プレミアム10連 <s>9,000</s> → <strong>2,500コイン</strong>（6,500コインOFF）</span><span>2027年1月2日 23:59まで｜未所持1体＋星3以上1体確定はそのまま</span></div>`:''}<p class="small">星2 55% / 星3 33% / 星4 12%。10連は未所持1体＋星3以上1体確定。星4は15回以内に確定（あと${15-S.pity}回）。</p>
${btn('','premium',1,750,'プレミアム 1回')}<button type="button" class="btn${campaign?' campaignBtn':''}"${blockedAttrs(S.coins<p10?coinShortageReason(p10,'プレミアム10連')+'。容量が原因ではないよ':'')} onclick="doGacha('premium',10)">プレミアム 10連 ${campaign?'<s>9,000</s> ':''}${p10.toLocaleString()}（未所持確定）${campaign?'｜キャンペーン中':''}${S.coins<p10?'（あと'+Math.ceil(p10-S.coins).toLocaleString()+'不足）':''}</button>`)}

// Species detail: one shared card for gacha results, dex and plaque.
const SPECIES_TRAITS={
 'arctic-16':'翼のような足（翼足）を羽ばたかせて泳ぐ翼足類。透き通る体と橙色の内臓が見え、クラゲとは別の生き物。餌は小さな巻貝の仲間。',
 'arctic-3':'灰色の体に淡い輪模様があるアザラシ。後ろのひれと尻尾まで全身が見える。',
 'antarctic-7':'長く流線型の体と大きな頭が特徴のヒョウアザラシ。斑点模様と後ろひれが目印。',
 'pacific-3':'白い目の横の模様と大きな背びれが目印。泳ぐ速さとジャンプの迫力が魅力。',
 'pacific-2':'くちばしのような口先と滑らかな体。群れで泳ぎ、ジャンプも得意。',
 'fresh-2':'アマゾンの巨大魚。大きなうろこの縁が赤く染まるのがピラルクの目印。',
 'deep-13':'深海を漂うユメナマコ。半透明の体と周りのひれのような膜でゆっくり泳ぐ。'};
function speciesTrait(sp){
 if(isSeaWhale(sp))return sp.name+'は大きすぎて水槽では展示せず、海で暮らしている。'+
  '船で沖へ出ると、潮吹きや背中、尾びれが見られることがある。';
 if(SPECIES_TRAITS[sp.id])return SPECIES_TRAITS[sp.id];
 const byType={penguin:'陸では直立して歩き、水中では翼を羽ばたかせて速く泳ぐ。',
  seal:'陸では体をくねらせ、水中では後ろひれで力強く泳ぐ。',
  jelly:'傘を伸縮させてゆっくり漂う。触手の下に餌を運ぶ。',
  turtle:'ひれを羽ばたかせてゆったり泳ぎ、ときどき水面で呼吸する。',
  octopus:'腕を器用に使い、岩陰や砂底を移動する。',
  squid:'外套膜から水を噴いて後ろ向きに泳ぐ。',
  shark:'尾びれを左右に振って泳ぎ続ける。',
  ray:'大きな胸びれを波打たせて滑るように泳ぐ。',
  whale:'大きな体でゆっくり回遊し、水面で潮を吹く。',
  dolphin:'群れで泳ぎ、ジャンプや回転が得意。',
  orca:'白黒模様と高い背びれが目印の大きなイルカの仲間。',
  garden_eel:'砂から体を出してゆらゆら揺れ、驚くと砂に引っ込む。',
  bird:'止まり木で羽を広げて乾かしたり、水面に浮いて休んだりする。',
  crab:'横歩きで砂底を移動し、はさみで餌をつまむ。',
  shrimp:'長い触角を揺らしながら岩陰を歩く。',
  lobster:'長い触角と硬い殻が目印。岩陰に隠れるのが好き。',
  star:'腕の裏の管足でゆっくり移動する。',
  urchin:'とげに覆われた丸い体で岩場に張り付く。',
  eel:'細長い体をくねらせて泳ぐ。',
  seahorse:'尾で海藻につかまり、背びれを細かく動かして泳ぐ。',
  puffer:'驚くと体を膨らませ、とげを立てる。',
  capybara:'陸と水辺を行き来し、水中では鼻だけ出して泳ぐ。',
  otter:'陸と水を行き来し、貝やウニを割って食べる。',
  bear:'大きな体で氷の上を歩く。',
  fox:'厚い毛皮で寒さに耐え、雪の上を歩く。',
  salamander:'湿った岩陰や水辺でゆっくり過ごす。',
  cucumber:'砂底をゆっくり移動しながら餌を集める。',
  sponge:'岩に張り付き、水をろ過して餌を集める。',
  tunicate:'岩に張り付き、水中のプランクトンを集める。',
  isopod:'深海の砂底を歩く大きな等脚類。',
  angler:'頭の疑似餌を光らせて獲物を誘う深海魚。',
  discus:'丸く平たい体でゆったり泳ぐ淡水魚。',
  pteropod:'翼のような足を羽ばたかせて泳ぐ翼足類。'};
 const base=byType[sp.type]||'水槽の中を泳ぎ回る姿を観察できる。';
 const area=areaById(sp.area);
 return (area?area.name+'の水槽で見られる。':'')+base}
let _gachaResultHtml='';
function speciesDetailUI(id,backTo){
 const sp=byId(id);if(!sp)return blockedToast('その生き物が見つからなかったよ。画面を開き直してね');
 const owned=S.owned[sp.id]||0,got=S.discovered.includes(sp.id);
 const back=backTo==='gacha'
  ?'<button type="button" class="btn" onclick="backToGachaResult()">結果に戻る</button>'
  :'<button type="button" class="btn" onclick="dexUI()">図鑑に戻る</button>';
 openModal(`<h2>${escHtml(sp.name)}</h2>
 <div class="detailArt">${speciesArt(sp,true)}</div>
 <div class="detailGrid">
  <div class="card"><b>レア度</b><span class="small">${rarityName(sp.rarity)} 星${sp.rarity}</span></div>
  <div class="card"><b>大きさ</b><span class="small">約${sp.size}cm</span></div>
  <div class="card"><b>餌</b><span class="small">${escHtml(sp.food)}</span></div>
  ${isSeaWhale(sp)
   ?`<div class="card"><b>出会った回数</b><span class="small">${whaleSeenCount(sp.id)}回${got?'':'｜未発見'}</span></div>
  <div class="card"><b>出会える場所</b><span class="small">海（船で沖へ）</span></div>
  <div class="card"><b>展示</b><span class="small">水槽展示なし</span></div>`
   :`<div class="card"><b>所持数</b><span class="small">${owned}匹${got?'':'｜未発見'}（1水槽に2匹まで）</span></div>
  <div class="card"><b>エリア</b><span class="small">${escHtml(areaById(sp.area).name)}</span></div>
  <div class="card"><b>満腹度</b><span class="small">${owned?Math.round(S.full[sp.id]==null?50:S.full[sp.id])+'%':'まだいない'}</span></div>`}
 </div>
 <p>${escHtml(speciesTrait(sp))}</p>
 ${back}
 <button type="button" class="btn alt" data-close-modal>閉じる</button>`)}
function backToGachaResult(){
 if(_gachaResultHtml)openModal(_gachaResultHtml);
 else gachaUI()}
window.speciesDetailUI=speciesDetailUI;window.backToGachaResult=backToGachaResult;
// Feeding is per TANK, not per creature: one tap spreads each
// species' own food (small fish / shell / greens / flakes / pellets /
// plankton / krill ...), the animals gather to their food and eat,
// and fullness visibly rises. Full animals are never forced to eat.
function foodKindOf(sp){
 const f=sp.food||'';
 if(/プランクトン|ミジンウキマイマイ/.test(f))return'plankton';
 if(/海藻|野菜/.test(f))return'greens';
 if(/ウニ/.test(f))return'urchin';
 if(/貝/.test(f))return'shell';
 if(/オキアミ/.test(f))return'krill';
 if(/カニ/.test(f))return'crab';
 if(/イカ/.test(f))return'squid';
 if(/小魚|魚/.test(f))return'fish';
 if(/ペレット|ミミズ/.test(f))return'pellet';
 return'flake'}
function tankFeedCost(hungry){
 if(!hungry.length)return 0;
 const individuals=hungry.reduce((a,sp)=>a+(S.owned[sp.id]||0),0);
 return Math.min(300,Math.max(60,40+hungry.length*18+individuals*8))}
function feedUI(){const list=ownedList().filter(s=>s.area===cur);
const hungry=list.filter(s=>(S.full[s.id]==null?50:S.full[s.id])<95);
const cost=tankFeedCost(hungry);
const avg=list.length?Math.round(list.reduce((a,sp)=>a+(S.full[sp.id]==null?50:S.full[sp.id]),0)/list.length):0;
const reason=!list.length?areaById(cur).name+'に生き物がいないから、餌をあげる相手がいないよ。ガチャで迎えてね'
 :!hungry.length?'この水槽の生き物は全員満腹だよ。満腹度が下がってからあげてね'
 :S.coins<cost?coinShortageReason(cost,'この水槽への餌やり'):'';
openModal(`<h2>${escHtml(areaById(cur).name)}の水槽に餌やり</h2>
<p class="small">水槽ごとに餌をあげます。それぞれの生き物に合った餌が水中に広がり、寄ってきて食べます。満腹の生き物には無理に食べさせません。平均満腹度 ${avg}%</p>
${list.length?list.map(sp=>{const full=Math.round(S.full[sp.id]==null?50:S.full[sp.id]);
 return `<div class="card feedRow"><span class="speciesMini">${speciesArt(sp,true)}</span><span class="feedMain"><b>${escHtml(sp.name)}</b><span class="small">餌: ${escHtml(sp.food)}｜満腹 ${full}%${full>=95?'（満腹なので食べない）':''}</span><span class="feedBar"><i style="width:${full}%"></i></span></span></div>`}).join('')
 :'<p>この水槽に生き物がいないよ。</p>'}
<button type="button" class="btn"${blockedAttrs(reason)} onclick="feedTank()">この水槽に餌をあげる（${cost}コイン）${S.coins<cost&&hungry.length?'（あと'+Math.ceil(cost-S.coins).toLocaleString()+'不足）':''}</button>`)}
function feedTank(){
 const list=ownedList().filter(s=>s.area===cur);
 const hungry=list.filter(s=>(S.full[s.id]==null?50:S.full[s.id])<95);
 if(!list.length)return blockedToast(areaById(cur).name+'に生き物がいないから、餌をあげる相手がいないよ。ガチャで迎えてね');
 if(!hungry.length)return blockedToast('この水槽の生き物は全員満腹だよ。満腹度が下がってからあげてね');
 const cost=tankFeedCost(hungry);
 if(S.coins<cost)return blockedToast(coinShortageReason(cost,'この水槽への餌やり'));
 const beforeAvg=Math.round(list.reduce((a,sp)=>a+(S.full[sp.id]==null?50:S.full[sp.id]),0)/list.length);
 S.coins-=cost;
 const now=performance.now()/1000;
 // one feeding spot per hungry species, spread across the tank so the
 // animals gather in separate groups instead of one clump
 hungry.forEach((sp,i)=>{
  S.full[sp.id]=100;
  const fx=.16+((i*.61803)%0.68),fy=sp.land?.30:.34+((i*.37)%0.30);
  const kind=foodKindOf(sp);
  const n=kind==='plankton'?16:10;
  for(let j=0;j<n;j++)foods.push({x:clamp(fx+(Math.random()-.5)*.16,.04,.96),
   y:clamp(fy+(Math.random()-.5)*.14,.05,.9),t:now+Math.random()*.5,
   kind,sink:kind==='plankton'?.012:kind==='greens'?.02:.045});
  entities.filter(e=>e.sp===sp).forEach((e,k)=>{
   e.feedUntil=now+6.5;e.feedX=clamp(fx+(k?.05:-.05),.06,.94);
   e.feedY=clamp(fy+(k?.04:-.02),.12,.92);e.eatFx=now+1.2})});
 const fullNames=list.filter(sp=>!hungry.includes(sp)).map(sp=>sp.name);
 S.happy=Math.min(100,S.happy+Math.min(5,2+hungry.length));
 save();sfx(880);cheer();
 closeModal();enterView(cur); // watch the feeding in front of the tank
 toast(areaById(cur).name+'の水槽に餌やり｜平均満腹 '+beforeAvg+'% → 100%'
  +(fullNames.length?'｜満腹の'+fullNames.join('・')+'は食べなかった':''),4200)}
window.feedTank=feedTank;
// Breeding needs a pair, and a pair is already the two-per-tank cap, so
// the baby is converted to coins. A shared interval keeps that from
// becoming a free coin button.
const BREED_INTERVAL_MS=6*60*60*1000;
const breedWaitMs=()=>Math.max(0,S.lastBreed+BREED_INTERVAL_MS-Date.now());
const breedWaitText=()=>{const m=Math.ceil(breedWaitMs()/60000);
 return m>=60?Math.ceil(m/60)+'時間':m+'分'};
let dexFilter='all',dexQuery='';
function dexUI(){const list=SPECIES.filter(sp=>(dexFilter==='all'||sp.area===dexFilter)&&
 (!dexQuery||sp.name.includes(dexQuery)));
 const chips=[['all','全部'],...AREAS.map(a=>[a.id,a.name])].map(([id,n])=>
  `<button type="button" class="chip${dexFilter===id?' on':''}" onclick="dexFilter='${id}';dexUI()">${n}</button>`).join('');
 openModal(`<h2>図鑑 ${S.discovered.length}/143</h2>
 <div class="chips">${chips}</div>
 <input id="dexQ" type="search" placeholder="名前で探す" value="${escHtml(dexQuery)}" oninput="dexQuery=this.value.trim();dexUI();const q=document.querySelector('#dexQ');q.focus();q.setSelectionRange(q.value.length,q.value.length)">
 <div class="grid">${list.map(sp=>{const got=S.discovered.includes(sp.id);return `<div class="card"><button type="button" class="resultRow" style="background:none;border:0;padding:0" onclick="speciesDetailUI('${sp.id}','dex')" aria-label="${escHtml(sp.name)}の詳細"><span class="speciesMini">${speciesArt(sp,got)}</span><span><b>${got?escHtml(sp.name):'？？？'}</b><span class="small">詳細を見る</span></span></button><span class="small">${isSeaWhale(sp)?'海で出会える':areaById(sp.area).name}｜${rarityName(sp.rarity)}<br>${got?sp.desc+'<br>大きさ約'+sp.size+'cm'+(isSeaWhale(sp)?'｜出会った '+whaleSeenCount(sp.id)+'回':'｜餌 '+sp.food):isSeaWhale(sp)?'未発見。船で沖へ出ると出会えるかも':'未発見。エリア指定ガチャで狙える'}</span>${got&&!isSeaWhale(sp)&&(S.owned[sp.id]||0)>=MAX_PER_SPECIES?`<button type="button" class="btn"${blockedAttrs(breedWaitMs()?'繁殖は6時間に1回までだよ。あと'+breedWaitText()+'待ってね':'')} onclick="breed('${sp.id}')">${breedWaitMs()?'繁殖（あと'+breedWaitText()+'）':'繁殖（3匹目はコイン変換）'}</button>`:''}${got&&!isSeaWhale(sp)?`<button type="button" class="btn alt"${blockedAttrs(S.coins<200*(S.levels[sp.id]||1)?coinShortageReason(200*(S.levels[sp.id]||1),sp.name+'を育てる'):'')} onclick="grow('${sp.id}')">育てる Lv${S.levels[sp.id]||1}（${(200*(S.levels[sp.id]||1)).toLocaleString()}コイン）</button>`:''}</div>`}).join('')||'<p>見つからなかったよ。</p>'}</div>`)}
function breed(id){const sp=byId(id);if(!sp)return blockedToast('その生き物が見つからなかったよ。図鑑を開き直してね');
 if(isSeaWhale(sp))return blockedToast(sp.name+'は海で暮らしているから、繁殖はできないよ。船で沖へ出ると出会えるよ');
 if((S.owned[id]||0)<MAX_PER_SPECIES)return blockedToast('繁殖には'+sp.name+'が2匹必要だよ。今は'+(S.owned[id]||0)+'匹だよ');
 if(breedWaitMs())return blockedToast('繁殖は6時間に1回までだよ。あと'+breedWaitText()+'待ってね');
 const v=duplicateCoinValue(sp);S.lastBreed=Date.now();S.coins+=v;
 S.happy=Math.min(100,S.happy+1);save();spawn();
 toast(sp.name+'の赤ちゃん誕生｜同種2匹上限のため +'+v+'コイン変換');dexUI()}
function grow(id){const sp=byId(id);if(!sp)return blockedToast('その生き物が見つからなかったよ。図鑑を開き直してね');
 if(isSeaWhale(sp))return blockedToast(sp.name+'は海で暮らしているから、育てることはできないよ。船で沖へ出ると出会えるよ');const cost=200*((S.levels[id]||1));if(S.coins<cost)return blockedToast(coinShortageReason(cost,sp.name+'を育てる'));S.coins-=cost;S.levels[id]=(S.levels[id]||1)+1;S.happy=Math.min(100,S.happy+2);save();toast(sp.name+' Lv'+S.levels[id]+(S.levels[id]%5===0?' 進化！':''));dexUI()}
function startFureai(id){if(!id)return blockedToast('ふれあい散歩できる生き物がまだいないよ。ペンギン・アザラシ・カワウソ・カピバラなどをガチャで迎えてね');const sp=byId(id);if(!sp)return blockedToast('その生き物が見つからなかったよ。ショー画面を開き直してね');
 closeModal();if(trip)exitTripToPlaza(false);cancelAutoPath();if(sitting)standUp();showAnim=null;syncShowBtns();
 mode='fureai';syncShopBar();setArea(sp.area);yawTarget=0;pitchTarget=-.10;
 fureai={sp,dist:clamp(sp.size/70,2.2,4.2),side:.70,together:false,
  anim:null,animT:0,walk:0,gaitDist:0,dir:1,moving:0,speed:0,
  speedCur:0,moveSpd:0,heading:0,turning:0,velD:0,velS:0};
 const bb=$('#backBtn');if(bb)bb.hidden=false;
 const sb=$('#sitBtn');if(sb)sb.hidden=true;
 const bar=$('#fureaiBar');if(bar)bar.hidden=false;
 syncFureaiBtns();sfx(720);toast(sp.name+'に近づいてみよう')}
function exitFureai(){fureai=null;mode='walk';const i=areaIndex(cur);
 pos=clamp(AREA_POS[i]-.55,ROUTE_MIN,ROUTE_MAX);lat=slotSide(i)*.34;
 yawTarget=slotSide(i)*.4;pitchTarget=0;lastZoneId=zoneAt(pos).id;velZ=0;velLat=0;
 const bb=$('#backBtn');if(bb)bb.hidden=true;
 const bar=$('#fureaiBar');if(bar)bar.hidden=true;sfx(440)}
function fureaiDist(){return fureai?Math.hypot(fureai.dist,fureai.side):99}
// The animal is an ellipse, not a circle of half its body length:
// semi-axis a along its body, b across it. Approaching a capybara
// from the side you meet its flank at ~0.24m from centre, not 0.60m,
// so the hand no longer reaches across a phantom gap.
function fureaiBodyAxes(){
 const sp=fureai.sp,[wR,hR]=creatureDims(sp,'land');
 return{a:Math.max(.14,sp.size/100*wR/2),
        b:clamp(sp.size/100*hR*.32,.11,.52)}}
function fureaiSurfaceDist(){
 if(!fureai)return 99;
 const{a,b}=fureaiBodyAxes();
 const bearing=Math.atan2(fureai.side,Math.max(.05,fureai.dist));
 // long-axis direction: walking together = along the path, idle =
 // side-on to you; blend by how far the turn has progressed
 const axis=fureai.together?(fureai.heading||0):Math.PI/2;
 const diff=bearing-axis;
 const r=1/Math.sqrt((Math.cos(diff)/a)**2+(Math.sin(diff)/b)**2);
 return Math.max(0,fureaiDist()-r)}
// centre distance where your body meets the animal's body surface
function fureaiMinDist(){
 if(!fureai)return 99;
 return fureaiDist()-fureaiSurfaceDist()+.24}
// arm's reach past that surface: touch/feed only inside this
function fureaiTouchRange(){return fureaiMinDist()+.58}
// where the animal walks beside you: centre offset from your shoulder
function fureaiTogetherSlot(){
 const{a,b}=fureaiBodyAxes();
 return{dist:clamp(.55+a*.45,.65,1.15),
        side:.28+b+clamp(.16+a*.10,.18,.30)}}
function syncFureaiBtns(){const b=$('#togetherBtn');if(!b||!fureai)return;
 b.textContent=fureai.together?'並んで歩いてる':'並んで歩く';
 b.classList.toggle('on',!!fureai.together)}
function fureaiBusy(){
 return fureai&&fureai.anim&&
  performance.now()/1000-fureai.animT<1.9}
function touchFureai(){if(!fureai)return blockedToast('ふれあい散歩が始まっていないよ。ショーから入り直してね');try{audio()}catch(e){}
 if(fureaiBusy())return blockedToast('いま触っているところだよ。少し待ってね');
 if(fureai.together&&(fureai.moveSpd||0)>.12)return blockedToast('歩きながらは触れないよ。スティックを戻して止まってね');
 if(fureaiDist()>fureaiTouchRange())return blockedToast('まだ手が届かないよ。あと約'+Math.max(.1,fureaiDist()-fureaiTouchRange()).toFixed(1)+'m近づいてね');
 fureai.anim='touch';fureai.animT=performance.now()/1000;
 S.happy=Math.min(100,S.happy+1);save();sfx(980,.18);
 toast(fureai.sp.name+'、気持ちよさそう')}
function feedFureai(){if(!fureai)return blockedToast('ふれあい散歩が始まっていないよ。ショーから入り直してね');try{audio()}catch(e){}
 if(fureaiBusy())return blockedToast('いま食べているところだよ。少し待ってね');
 if(fureai.together&&(fureai.moveSpd||0)>.12)return blockedToast('歩きながらは餌をあげられないよ。スティックを戻して止まってね');
 if(fureaiDist()>fureaiTouchRange())return blockedToast('まだ餌が届かないよ。あと約'+Math.max(.1,fureaiDist()-fureaiTouchRange()).toFixed(1)+'m近づいてね');
 if((S.full[fureai.sp.id]||50)>=97)return blockedToast(fureai.sp.name+'は満腹'+Math.round(S.full[fureai.sp.id]||50)+'%で、もう食べられないよ');
 fureai.anim='feed';fureai.animT=performance.now()/1000;
 S.full[fureai.sp.id]=Math.min(100,(S.full[fureai.sp.id]||50)+38);
 S.happy=Math.min(100,S.happy+2);save();sfx(880,.2);
 toast(fureai.sp.name+'に'+fureai.sp.food+'をあげた')}
function toggleTogether(){if(!fureai)return blockedToast('ふれあい散歩が始まっていないよ。ショーから入り直してね');try{audio()}catch(e){}
 if(!fureai.together&&fureaiDist()>fureaiTouchRange()+.55)return blockedToast('まだ並んで歩ける距離じゃないよ。あと約'+Math.max(.1,fureaiDist()-fureaiTouchRange()-.55).toFixed(1)+'m近づいてね');
 fureai.together=!fureai.together;
 fureai.heading=fureai.together?0:(fureai.heading||0);
 fureai.velD=0;fureai.velS=0;syncFureaiBtns();
 toast(fureai.together?fureai.sp.name+'と並んで歩くよ。スティックで進んでね':'並んで歩くのをやめた')}
function drawFureai(W,H,t,bob){
 const sp=fureai.sp;
 // Same pinhole camera as the corridor: focal F, eye 1.62m. The animal
 // is a point (dist ahead, side right) in metres; its feet, head, size,
 // shadow, the path and the pond all project from that one geometry.
 const F=Math.min(W*.74,H*.60),cx=W/2,cy=H*.47+bob,eye=1.62;
 const projPt=(d,s,hgt)=>{const dd=Math.max(.25,d);
  return[cx+F*Math.tan(Math.atan2(s,dd)-yaw),
         cy+F*Math.tan(Math.atan2(eye-(hgt||0),dd)+pitch)]};
 const horizon=cy+F*Math.tan(pitch);
 const im=window.areaBgImg?areaBgImg(sp.area):null;
 if(im&&im.complete&&im.naturalWidth){
  const sc=Math.max(W*1.3/im.naturalWidth,H*1.12/im.naturalHeight);
  const dw=im.naturalWidth*sc,dh=im.naturalHeight*sc;
  ctx.drawImage(im,cx-dw/2-Math.tan(yaw)*F*.38,horizon-dh*.46,dw,dh);
 }else{ctx.fillStyle='#2e7d6b';ctx.fillRect(0,0,W,H)}
 // ground plane from the horizon down
 const gg=ctx.createLinearGradient(0,horizon,0,H);
 gg.addColorStop(0,'rgba(92,130,78,.90)');gg.addColorStop(1,'rgba(44,72,42,.97)');
 ctx.fillStyle=gg;ctx.fillRect(0,horizon,W,H-horizon);
 // pond on the left, as a ground-plane quad (not a screen sticker)
 const pond=[[.8,-2.6],[7,-2.6],[7,-1.15],[.8,-1.15]].map(([d,s])=>projPt(d,s,0));
 ctx.fillStyle='rgba(84,178,216,.55)';ctx.beginPath();
 pond.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));
 ctx.closePath();ctx.fill();
 ctx.strokeStyle='rgba(255,255,255,.5)';ctx.lineWidth=1.6;
 for(let i=0;i<3;i++){const d=1.4+i*1.7+Math.sin(t*.8+i)*.08;
  const A=projPt(d,-2.5,0),B=projPt(d,-1.25,0);
  ctx.beginPath();ctx.moveTo(A[0],A[1]);ctx.lineTo(B[0],B[1]);ctx.stroke()}
 // walking path: ground quad 1.8m wide, cross seams every 0.9m scrolling
 // with your actual walked distance
 const pathQuad=[[.45,-.9],[9,-.9],[9,.9],[.45,.9]].map(([d,s])=>projPt(d,s,0));
 ctx.fillStyle='rgba(216,196,150,.94)';ctx.beginPath();
 pathQuad.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));
 ctx.closePath();ctx.fill();
 ctx.strokeStyle='rgba(150,124,80,.6)';ctx.lineWidth=2;
 const seam0=((fureai.walk%.9)+.9)%.9;
 for(let d=.6-seam0;d<9;d+=.9){if(d<.45)continue;
  const A=projPt(d,-.9,0),B=projPt(d,.9,0);
  ctx.beginPath();ctx.moveTo(A[0],A[1]);ctx.lineTo(B[0],B[1]);ctx.stroke()}
 [-.9,.9].forEach(s=>{const A=projPt(.45,s,0),B=projPt(9,s,0);
  ctx.strokeStyle='rgba(140,116,74,.8)';
  ctx.beginPath();ctx.moveTo(A[0],A[1]);ctx.lineTo(B[0],B[1]);ctx.stroke()});
 // grass tufts at fixed ground spots, sized by distance
 for(let k=0;k<26;k++){const d=.7+hash01('g'+k)*6.5;
  const s=(hash01('h'+k)-.5)*5.4;if(Math.abs(s)<1.05)continue;
  const p=projPt(d,s,0),gh=F*.16/d;
  if(p[0]<-20||p[0]>W+20||p[1]>H+10)continue;
  ctx.strokeStyle='rgba(46,110,58,.85)';ctx.lineCap='round';
  for(let j=-1;j<=1;j++){ctx.lineWidth=Math.max(1,gh*.07);
   ctx.beginPath();ctx.moveTo(p[0]+j*gh*.16,p[1]);
   ctx.quadraticCurveTo(p[0]+j*gh*.24,p[1]-gh*.6,
    p[0]+j*gh*.34+Math.sin(t*1.6+k+j)*gh*.05,p[1]-gh);ctx.stroke()}}
 // --- other people: visitors behind a rope on the right, like the
 // real event (queue / viewing line), children crouching in front ---
 const personAt=(d,s,hM,name,flip)=>{
  const feetP=projPt(d,s,0),topP=projPt(d,s,hM);
  const hPx=feetP[1]-topP[1];
  if(hPx<14||feetP[0]<-70||feetP[0]>W+70)return;
  if(window.drawPersonSprite)drawPersonSprite(name,feetP[0],feetP[1],hPx,flip,.97)};
 const naturalSpr=[3,4,5,6,7,1,4];
 for(let i=0;i<7;i++){
  const d=1.6+i*1.15+Math.sin(i*4.7)*.3,s=2.35+((i*31)%10)/22;
  const child=i%3===1;
  // a child points only when the animal is genuinely in front of
  // them across the rope; otherwise everyone stands naturally
  const animalInFront=Math.abs(fureai.dist-d)<1.7&&fureai.side<1.55;
  const pointing=child&&animalInFront;
  personAt(d,s,child?1.05:1.68,
   'visitor-'+(pointing?2:naturalSpr[i]),pointing)}
 // rope line between you and the viewing visitors
 ctx.strokeStyle='#c0392b';ctx.lineWidth=3;ctx.lineCap='round';
 for(let d=.7;d<8.4;d+=1.1){
  const A=projPt(d,1.92,.78),B=projPt(d+1.1,1.92,.78);
  const M=projPt(d+.55,1.92,.70);
  ctx.beginPath();ctx.moveTo(A[0],A[1]);
  ctx.quadraticCurveTo(M[0],M[1],B[0],B[1]);ctx.stroke();
  const post=projPt(d,1.92,0),postT=projPt(d,1.92,.82);
  ctx.strokeStyle='#5a6a74';ctx.lineWidth=3;
  ctx.beginPath();ctx.moveTo(post[0],post[1]);ctx.lineTo(postT[0],postT[1]);ctx.stroke();
  ctx.strokeStyle='#c0392b';ctx.lineWidth=3}
 // small event sign by the rope
 const signP=projPt(2.1,1.98,0),signT=projPt(2.1,1.98,1.05);
 if(signP[0]>-40&&signP[0]<W+40){
  ctx.strokeStyle='#5a4632';ctx.lineWidth=3.4;
  ctx.beginPath();ctx.moveTo(signP[0],signP[1]);ctx.lineTo(signT[0],signT[1]);ctx.stroke();
  const sw3=Math.max(34,F*.62/2.1);
  ctx.fillStyle='rgba(253,246,227,.97)';
  rr(signT[0]-sw3/2,signT[1]-sw3*.62,sw3,sw3*.62,5);ctx.fill();
  ctx.strokeStyle='rgba(201,163,92,.95)';ctx.lineWidth=1.6;ctx.stroke();
  ctx.fillStyle='#274b66';ctx.textAlign='center';
  fittedText('ふれあい',signT[0],signT[1]-sw3*.24,sw3-8,Math.max(10,sw3*.24))}
 // --- companion animals: the group, not one alone ---
 const compN2={penguin:5,seal:3,otter:3,capybara:2,turtle:2,bear:1,
  fox:2,bird:4}[sp.type]||3;
 const [wR2,hR2]=creatureDims(sp,'land');
 // together: a loose file trailing beside/behind the leader;
 // idle: scattered on the grass and path edge, never in the pond
 // (side<-1.05) or across the rope (side>1.55)
 const compOff=fureai.together
  ?[[-.95,.72],[-1.75,-.55],[.55,1.02],[-2.55,.30],[.10,-1.02]]
  :[[1.15,1.05],[2.05,-.85],[2.95,.45],[.55,-1.0],[3.7,-.35]];
 const comps=[];
 for(let i=0;i<compN2;i++){
  const [od,os]=compOff[i%compOff.length];
  const wander=fureai.together?Math.sin(t*.9+i*2.3)*.07
   :Math.sin(t*.30+i*2.3)*.22;
  const cd=Math.max(.75,fureai.dist+od+wander);
  const cs=clamp(fureai.side+os+Math.cos(t*.24+i*1.9)*.10,-1.02,1.50);
  comps.push({d:cd,s:cs,i})}
 comps.sort((a,b)=>b.d-a.d).forEach(({d,s:cs,i})=>{
  const feetC=projPt(d,cs,0),topC=projPt(d,cs,sp.size*hR2/100);
  const hPx=Math.max(5,feetC[1]-topC[1]);
  const lenPxC=sp.size*F/(Math.max(.4,Math.hypot(d,cs))*100);
  const compGait=(fureai.gaitDist||0)*(0.90+i*.06)*100/
   gaitStrideCm(sp)*Math.PI*2+i*1.7;
  const compAmp=fureai.together
   ?clamp((fureai.moveSpd||0)/.55,0,1):.16;
  const bobC=Math.abs(Math.sin(compGait))*compAmp*
   Math.min(4,hPx*.03);
  ctx.fillStyle='rgba(20,40,24,.32)';ctx.beginPath();
  ctx.ellipse(feetC[0],feetC[1]+2,lenPxC*wR2*.42,Math.max(2,hPx*.045),0,0,7);ctx.fill();
  ctx.save();ctx.translate(feetC[0],feetC[1]-hPx/2-bobC);
  fishShape({sp,dir:fureai.together?fureai.dir:(cs>fureai.side?-1:1),
   ph:1.4+i*.8,mode:'land',depth:.92,flat:true,
   gaitPh:compGait,gaitAmp:compAmp,
   gaitKind:gaitKindOf(sp)},lenPxC*wR2*.92,hPx,t);
  ctx.restore()});
 // keeper just behind the animal's head, on the far side from you,
 // kneeling down while you touch/feed; assistant on the grass edge
 const axesK=fureaiBodyAxes();
 const keeperD=fureai.dist+axesK.a+.62;
 const keeperS=clamp(fureai.side+.30,-.92,1.45);
 const kFeet=projPt(keeperD,keeperS,0),kTop=projPt(keeperD,keeperS,1.68);
 const animNow=fureai.anim&&t-fureai.animT<1.9;
 if(kFeet[1]-kTop[1]>20)drawTrainer(kFeet[0],kFeet[1],kFeet[1]-kTop[1],
  animNow?'kneel':'stand',t);
 personAt(fureai.dist+2.6,-.92,1.68,'visitor-4',true);
 // --- the animal, at its real size and distance ---
 const distTot=fureaiDist();
 const [wRatio,hRatio]=creatureDims(sp,'land');
 const bodyHm=sp.size*hRatio/100;
 const feet=projPt(fureai.dist,fureai.side,0);
 const top=projPt(fureai.dist,fureai.side,bodyHm);
 const bodyHpx=Math.max(6,feet[1]-top[1]);
 const lenPx=sp.size*F/(Math.max(.4,distTot)*100);
 const paceFull=clamp(sp.size/100*creaturePace(sp,'land')*3,.38,.95);
 const gaitAmp=clamp((fureai.moveSpd||0)/paceFull,0,1);
 const walking=gaitAmp>.06;
 const gaitPh=(fureai.gaitDist||0)*100/gaitStrideCm(sp)*Math.PI*2;
 // body rise matches the leg cycle drawn by the sprite gait
 const bobA=walking?Math.abs(Math.sin(gaitPh))*gaitAmp*
   Math.min(6,bodyHpx*.035)
  :Math.sin(t*1.6)*Math.min(1.6,bodyHpx*.008);
 const animAge=fureai.anim?t-fureai.animT:99;
 // phased reach: out (ease-out) -> dwell in contact -> withdraw
 const easeOut=u=>1-(1-u)*(1-u),easeIn=u=>u*u;
 const reach=animAge>=1.9?0:animAge<.45?easeOut(animAge/.45)
  :animAge<1.45?1:1-easeIn((animAge-1.45)/.45);
 const contact=animAge>=.45&&animAge<1.45
  ?Math.min(1,(animAge-.45)/.18,(1.45-animAge)/.18+.35):0;
 // heading: together = walking direction; idle = side profile to you,
 // turning its head/body a little toward your hand when you reach out
 const bearing=Math.atan2(fureai.side,Math.max(.25,fureai.dist));
 let heading,flip;
 if(fureai.together){heading=fureai.heading||0;
  flip=Math.cos(heading)>=0?1:-1}
 else{flip=fureai.side>0?-1:1;heading=bearing+flip*Math.PI/2}
 const profile=.42+.58*Math.abs(Math.sin(heading-yaw));
 const aw=lenPx*wRatio*profile,ah=bodyHpx;
 let ax=feet[0],groundY=feet[1];
 // idle weight shift; lean in toward the hand while touched / fed
 if(!walking)ax+=Math.sin(t*.7)*Math.min(3,bodyHpx*.012);
 const lean=contact*.07;
 ax+=(cx-ax)*contact*.09;
 ctx.fillStyle='rgba(20,40,24,.38)';ctx.beginPath();
 ctx.ellipse(ax,groundY+Math.max(2,bodyHpx*.02),aw*.46,
  Math.max(2.5,bodyHpx*.05),0,0,7);ctx.fill();
 ctx.save();ctx.translate(ax,groundY-bodyHpx/2-bobA);
 // weight-shift roll in step with the legs + lean into the hand;
 // feeding dips the head end down toward the palm
 const feedDip=fureai.anim==='feed'?contact*.055*flip:0;
 ctx.rotate(lean*flip+feedDip+
  Math.sin(gaitPh)*.020*gaitAmp);
 fishShape({sp,dir:flip,ph:2.0,mode:'land',depth:.95,flat:true,
  gaitPh,gaitAmp:walking?gaitAmp:.10,gaitKind:gaitKindOf(sp)},
  aw*(1+contact*.02),ah,t);
 ctx.restore();
 // dust puffs at the feet while strolling together
 if(walking){for(let i=0;i<3;i++){const f=((gaitPh/Math.PI+i/3)%1);
  ctx.fillStyle=`rgba(216,196,150,${.35*(1-f)})`;ctx.beginPath();
  ctx.ellipse(ax-flip*aw*.3-f*aw*.25,groundY-2-f*6,
   4+f*11,2.4+f*4,0,0,7);ctx.fill()}}
 // --- your hand: phased reach, dwell, withdraw ---
 if(reach>0){
  const feed=fureai.anim==='feed';
  const handLen=clamp(F*.20/Math.max(.72,distTot),46,96);
  let tx,ty;
  if(feed){
   // present the food just under the mouth; the animal dips to it
   const mouthH=sp.type==='penguin'||sp.type==='bird'?.74
    :sp.type==='seal'?.40:.54;
   tx=ax+flip*aw*.40;
   ty=groundY-bodyHpx*mouthH-bobA+handLen*.16;
  }else{
   // stroke along the back only while in contact
   const stroke=contact>0?Math.sin((animAge-.45)*3.6)*aw*.15:0;
   tx=ax+flip*aw*.16+stroke;
   ty=groundY-bodyHpx*.84-bobA;
  }
  const restX=W*.86,restY=H*.94;
  const hx=lerp(restX,tx,reach),hy=lerp(restY,ty,reach);
  const ang=Math.atan2(ty-hy,tx-hx)+(feed?-.18:.12);
  drawHand(hx,hy,handLen,ang,'#274b66',{
   originX:W*1.06,originY:H*1.10,maxArm:W*.58,
   spread:feed?.22:.42,curl:feed?.18:.38,thumbSide:1});
  if(feed&&reach>.35){
   // food on the open palm, eaten bite by bite during the dwell
   const bite=clamp((animAge-.55)/.85,0,1);
   const foodScale=Math.max(0,1-bite*.92);
   if(foodScale>.04){ctx.save();
    ctx.translate(hx+handLen*.20,hy-handLen*.17+
     Math.sin(bite*Math.PI*4)*contact*2.2);
    ctx.rotate(.35);ctx.scale(foodScale,foodScale);
    ctx.fillStyle=sp.food.includes('野菜')||sp.food.includes('海藻')
     ?'#57a84e':'#c9d6dd';
    ctx.beginPath();ctx.ellipse(0,0,handLen*.17,handLen*.075,0,0,7);ctx.fill();
    ctx.beginPath();ctx.moveTo(-handLen*.16,0);
    ctx.lineTo(-handLen*.27,-handLen*.09);
    ctx.lineTo(-handLen*.27,handLen*.09);ctx.closePath();ctx.fill();
    ctx.restore()}
   // crumbs drop as it nibbles
   if(contact>0)for(let i=0;i<3;i++){
    const cf=((animAge*1.6+i/3)%1);
    ctx.fillStyle=`rgba(220,200,160,${.8*(1-cf)})`;
    ctx.beginPath();
    ctx.arc(tx+(i-1)*7,ty+cf*34,2.2,0,7);ctx.fill()}}
  if(contact>0)for(let i=0;i<4;i++){
   const rise=((animAge-.45)*30+i*14)%46;
   const hy2=ty-14-rise;
   ctx.save();ctx.globalAlpha=.85*contact*(1-rise/60);
   ctx.fillStyle='#ff6b8a';
   const hs=5.5,hx2=tx+Math.sin(i*2.3+t*2)*22;
   ctx.beginPath();ctx.moveTo(hx2,hy2+hs*.9);
   ctx.bezierCurveTo(hx2-hs*1.3,hy2,hx2-hs*.7,hy2-hs*1.1,hx2,hy2-hs*.35);
   ctx.bezierCurveTo(hx2+hs*.7,hy2-hs*1.1,hx2+hs*1.3,hy2,hx2,hy2+hs*.9);
   ctx.fill();ctx.restore()}
 }
 // status plate: name, surface distance, what to do next (kept short)
 const surfDist=fureaiSurfaceDist();
 const canTouch=distTot<=fureaiTouchRange();
 ctx.save();ctx.textAlign='center';
 const plateW=Math.min(W*.88,330);
 ctx.fillStyle='rgba(5,22,36,.78)';rr(W*.5-plateW/2,H*.115,plateW,46,13);ctx.fill();
 ctx.strokeStyle='rgba(201,163,92,.85)';ctx.lineWidth=1.4;ctx.stroke();
 ctx.fillStyle='#fdf6e3';
 fittedText(sp.name+'とふれあい散歩',W*.5,H*.115+21,plateW-20,16,'600',
  '"Hiragino Mincho ProN","Yu Mincho",serif');
 ctx.fillStyle='#e8cf96';
 fittedText(fureai.together?(walking?'並んで歩いてるよ':'並んで立ってるよ。スティックで進んでね')
  :canTouch?'触れる距離だよ':'あと'+surfDist.toFixed(1)+'m、近づいてみよう',
  W*.5,H*.115+38,plateW-20,11,'400');
 ctx.restore();
 // dim touch/feed buttons until in reach (DOM write only on change)
 const btnState=canTouch?'on':'off';
 if(drawFureai._btnState!==btnState){drawFureai._btnState=btnState;
  document.querySelectorAll('#fureaiBar button').forEach((b,i)=>{
   if(i<2)b.style.opacity=canTouch?'1':'.55'})}
}
function showUI(){if(window.preloadTrainers)preloadTrainers();const dolphin=SPECIES.find(s=>s.name==='バンドウイルカ'),orca=SPECIES.find(s=>s.name==='シャチ');
const cap=SPECIES.filter(s=>S.owned[s.id]&&['seal','penguin','otter','capybara','turtle','bear','fox','bird'].includes(s.type));
const oma=cap.length?cap[Math.floor(Math.random()*cap.length)]:null;
const needReason=sp=>S.owned[sp.id]?'':sp.name+'がまだいないから開催できないよ。'+areaById(sp.area).name+'エリア指定ガチャ・通常ガチャ・プレミアムガチャで迎えてね';
const omaReason=oma?'':'出演できる生き物がまだいないよ。ペンギン・アザラシ・カワウソ・カピバラ・カメなどをガチャで迎えてね';
openModal(`<h2>ショー</h2>
<button type="button" class="btn"${blockedAttrs(needReason(dolphin))} onclick="startShow('${dolphin.id}','ドルフィンスタジアム',false)">ドルフィンスタジアム｜イルカパフォーマンス ${S.owned[dolphin.id]?'':'（バンドウイルカが必要）'}</button>
<button type="button" class="btn"${blockedAttrs(needReason(orca))} onclick="startShow('${orca.id}','オルカスタジアム',true)">オルカスタジアム｜シャチパフォーマンス ${S.owned[orca.id]?'':'（シャチが必要）'}</button>
<button type="button" class="btn alt"${blockedAttrs(omaReason)} onclick="startShow('${oma?oma.id:''}','おまかせパフォーマンス',false)">おまかせパフォーマンス（餌やり・お散歩・ふれあい）${oma?'｜'+oma.name:'（ペンギン・アザラシ・カワウソ・カピバラなどが必要）'}</button>
<button type="button" class="btn alt"${blockedAttrs(omaReason)} onclick="startFureai('${oma?oma.id:''}')">自分もふれあい散歩（一人称）${oma?'｜'+oma.name:'（出演できる生き物が必要）'}</button>
<button type="button" class="btn premiumShow"${blockedAttrs(S.manpukuShow?'':'満腹シャチ プレミアムショーはまだ解放されていないよ。設定の「合言葉入力」で解放してね')} onclick="startManpukuShow()">満腹シャチ プレミアムショー${S.manpukuShow?'｜合言葉解放済み':'（設定の合言葉で解放）'}</button>
`)}
function startShow(id,title,big,premium){if(!id)return blockedToast('出演できる生き物がまだいないよ。ガチャで迎えてから開催してね');const sp0=byId(id);if(!sp0)return blockedToast('出演する生き物が見つからなかったよ。ショー画面を開き直してね');if(!premium&&!S.owned[id])return blockedToast(sp0.name+'がまだいないから開催できないよ。ガチャで迎えてね');closeModal();enterView('pacific');approach=.3;approachTarget=.3;
 clearCrowdTimers();
 showAnim={sp:byId(id),t:performance.now()/1000,title,big,premium:!!premium,actIdx:-1,
  omakase:title.includes('おまかせ'),hype:0};syncShowBtns();
 const reward=premium?2000:big?1200:700;
 const now=Date.now(),rewarded=now-(S.lastShow||0)>180000;
 if(rewarded){S.lastShow=now;S.coins+=reward;S.visitors+=premium?500:big?300:180;S.happy=Math.min(100,S.happy+(premium?8:5))}
 save();try{audio()}catch(e){}
 crowdCheer(showAnim.omakase?.55:premium?1.15:big?.95:.8,'murmur');
 toast(rewarded?title+'！ +'+reward+'コイン':title+'！')}
function startManpukuShow(){if(!S.manpukuShow)return blockedToast('満腹シャチ プレミアムショーはまだ解放されていないよ。設定の「合言葉入力」で解放してね');
 const orca=SPECIES.find(s=>s.name==='シャチ');if(!orca)return blockedToast('満腹シャチの出演データが見つからなかったよ。画面を再読み込みしてね');
 if(window.preloadTrainers)preloadTrainers();
 startShow(orca.id,'満腹シャチ プレミアムショー',true,true)}
const DECOR_AREAS={'氷山':['arctic','antarctic'],'雪だるま':['arctic','antarctic'],
 'サンゴ':['coral','pacific'],'イソギンチャク':['coral','pacific'],'貝殻':['coral','pacific','river','fresh'],
 '流木':['river','fresh'],'滝':['river','fresh'],'橋':['river','fresh'],
 '水草':['river','fresh','coral'],'海藻':['coral','pacific','arctic'],
 '洞窟':['deep','pacific','coral'],'気泡柱':['coral','pacific','deep','fresh'],
 '光の柱':['deep','coral','pacific']};
const decorFits=(name,area)=>!DECOR_AREAS[name]||DECOR_AREAS[name].includes(area);
function decorUI(){openModal(`<h2>飾り（22種）</h2><div class="grid">${DECOR.map(d=>{const fit=decorFits(d.name,cur);
 const areas=(DECOR_AREAS[d.name]||AREAS.map(a=>a.id)).map(id=>areaById(id).name).join('・');
 const reason=!fit?d.name+'は'+areaById(cur).name+'には置けないよ。置けるのは'+areas+'だよ。エリアを移動してから置いてね':S.coins<d.price?coinShortageReason(d.price,d.name):'';
 return `<div class="card"><div class="decorThumb">${decorIcon(d.name)}</div><b>${d.name}</b><span class="small">${d.price}コイン${fit?'':'｜このエリアには合わない'}</span><button type="button" class="btn"${blockedAttrs(reason)} onclick="buyDecor('${d.id}')">${areaById(cur).name}に置く${fit&&S.coins<d.price?'（あと'+Math.ceil(d.price-S.coins).toLocaleString()+'不足）':''}</button></div>`}).join('')}</div>
<h3>配置済み</h3><p class="small">「位置を変える」で水槽を開いて、飾りをドラッグして動かせるよ。矢印・大きさ・向き・エリアもここで変えられるよ。</p>${S.decor.map((d,i)=>{const m=DECOR.find(x=>x.id===d.id);if(!m)return'';
 const fitAreas=AREAS.filter(a=>decorFits(m.name,a.id));
 const deg=Math.round(((d.rot||0)*180/Math.PI%360+360)%360);
 return `<div class="card decorCard"><span class="decorMini">${decorIcon(m.name)}</span> <b style="display:inline">${m.name}</b>（${areaById(d.area).name}）<span class="small">大きさ${Math.round((d.scale||1)*100)}％｜向き${deg}度</span>
 <button type="button" class="btn" onclick="decorEdit(${i})">位置を変える（ドラッグ）</button>
 <div class="row decorCtl"><button type="button" class="btn" aria-label="左へ動かす" onclick="decorOp(${i},'left')">←</button><button type="button" class="btn" aria-label="上へ動かす" onclick="decorOp(${i},'up')">↑</button><button type="button" class="btn" aria-label="下へ動かす" onclick="decorOp(${i},'down')">↓</button><button type="button" class="btn" aria-label="右へ動かす" onclick="decorOp(${i},'right')">→</button></div>
 <div class="row decorCtl"><button type="button" class="btn" onclick="decorOp(${i},'small')">小さく</button><button type="button" class="btn" onclick="decorOp(${i},'big')">大きく</button><button type="button" class="btn" onclick="decorOp(${i},'rotL')">左回転</button><button type="button" class="btn" onclick="decorOp(${i},'rotR')">右回転</button></div>
 <label class="small">置くエリア<select aria-label="${m.name}を置くエリア" onchange="decorArea(${i},this.value)">${fitAreas.map(a=>`<option value="${a.id}"${a.id===d.area?' selected':''}>${a.name}</option>`).join('')}</select></label>
 <button type="button" class="btn" onclick="decorOp(${i},'del')">しまう</button></div>`}).join('')||'<p>まだないよ</p>'}`)}
function decorAt(i){const d=S.decor[i];
 if(!d){blockedToast('その飾りはもう配置されていないよ。飾り画面を開き直してね');return null}
 const m=DECOR.find(x=>x.id===d.id);
 if(!m){blockedToast('その飾りのデータが見つからなかったよ。飾り画面を開き直してね');return null}
 return{d,m}}
function decorEdit(i){const got=decorAt(i);if(!got)return;const{d,m}=got;
 selectedDecor=d;closeModal();enterView(d.area);
 approach=.55;approachTarget=.55;yawTarget=0;pitchTarget=0;
 toast(m.name+'をドラッグして動かしてね',3600)}
function decorArea(i,areaId){const got=decorAt(i);if(!got)return;const{d,m}=got;
 if(d.area===areaId)return;
 if(!AREAS.some(a=>a.id===areaId)||!decorFits(m.name,areaId)){
  const areas=AREAS.filter(a=>decorFits(m.name,a.id)).map(a=>a.name).join('・');
  decorUI();return blockedToast(m.name+'はそのエリアには置けないよ。置けるのは'+areas+'だよ')}
 d.area=areaId;selectedDecor=d;save();toast(m.name+'を'+areaById(areaId).name+'へ移したよ');
 const sh=document.querySelector('#sheet'),st=sh?sh.scrollTop:0;decorUI();
 const sh2=document.querySelector('#sheet');if(sh2)sh2.scrollTop=st}
function buyDecor(id){const d=DECOR.find(x=>x.id===id);if(!d)return blockedToast('その飾りが見つからなかったよ。飾り画面を開き直してね');
 if(!decorFits(d.name,cur)){const areas=(DECOR_AREAS[d.name]||AREAS.map(a=>a.id)).map(x=>areaById(x).name).join('・');return blockedToast(d.name+'は'+areaById(cur).name+'には置けないよ。置けるのは'+areas+'だよ')}
 if(S.coins<d.price)return blockedToast(coinShortageReason(d.price,d.name));
 S.coins-=d.price;const placed={id,area:cur,x:.5,y:.78,scale:1,rot:0};
 S.decor.push(placed);selectedDecor=placed;S.happy=Math.min(100,S.happy+2);save();
 toast(d.name+'を置いたよ。「位置を変える」で動かせるよ');decorUI()}
function decorOp(i,op){const got=decorAt(i);if(!got)return;const{d,m}=got;
 const step=.045;
 if(op==='left'||op==='right'||op==='up'||op==='down'){
  const nx=Math.max(.03,Math.min(.97,d.x+(op==='left'?-step:op==='right'?step:0)));
  const ny=Math.max(.05,Math.min(.97,d.y+(op==='up'?-step:op==='down'?step:0)));
  if(nx===d.x&&ny===d.y)return blockedToast(m.name+'は水槽の端まで来ているよ。これ以上その向きへは動かせないよ');
  d.x=nx;d.y=ny}
 else if(op==='big'){if((d.scale||1)>=2)return blockedToast(m.name+'はこれ以上大きくできないよ（最大200％）');
  d.scale=Math.min(2,(d.scale||1)*1.15)}
 else if(op==='small'){if((d.scale||1)<=.4)return blockedToast(m.name+'はこれ以上小さくできないよ（最小40％）');
  d.scale=Math.max(.4,(d.scale||1)/1.15)}
 else if(op==='rotL'||op==='rotR'||op==='rot'){
  d.rot=(d.rot||0)+(op==='rotL'?-Math.PI/12:Math.PI/12);
  while(d.rot>Math.PI)d.rot-=Math.PI*2;while(d.rot<-Math.PI)d.rot+=Math.PI*2}
 else if(op==='area'){ // legacy: cycle to the next fitting area
  const ok=AREAS.filter(a=>decorFits(m.name,a.id));
  if(ok.length<2)return blockedToast(m.name+'は'+areaById(d.area).name+'にしか置けないよ');
  const nx=ok[(ok.findIndex(a=>a.id===d.area)+1)%ok.length];
  d.area=nx.id;save();toast(nx.name+'へ移したよ');decorUI();return}
 else if(op==='del'){S.decor.splice(i,1);if(selectedDecor===d)selectedDecor=null;
  save();toast(m.name+'をしまったよ');decorUI();return}
 else return blockedToast('その操作が見つからなかったよ。飾り画面を開き直してね');
 selectedDecor=d;save();
 const sh=document.querySelector('#sheet'),st=sh?sh.scrollTop:0;decorUI();
 const sh2=document.querySelector('#sheet');if(sh2)sh2.scrollTop=st}
// ===== 売店: walk-in gift shop after the final (Arctic) tank =====
// Drawn in drawCorridor as a real shop interior; purchase bar shows
// only while the player is inside, joystick stays available.
let _manpukuImg=null;
function manpukuImg(){if(!_manpukuImg){_manpukuImg=new Image();
 _manpukuImg.decoding='async';_manpukuImg.src='assets/sprites/manpuku-orca.webp?v=28'}
 return _manpukuImg}
let _shopBarSig='',_shopChipSig='';
function selectShopProduct(key){if(!SHOP_PRODUCTS.some(p=>p.key===key))return;
 shopSel=key;_shopBarSig='';syncShopBar();sfx(760,.08)}
function syncShopBar(){const bar=$('#shopBar');if(!bar)return;
 // Purchase bar appears only once you have walked into the shop; the
 // joystick stays visible so you can keep walking around the shelves.
 const show=mode==='walk'&&pos>=SHOP_ENTER_POS;
 const counts=SHOP_PRODUCTS.map(p=>S.shop[p.key]||0).join(',');
 const sig=[show,shopSel,Math.floor(S.coins),counts].join('|');
 if(sig===_shopBarSig)return;_shopBarSig=sig;
 bar.hidden=!show;
 if(!show)return;
 // product chips rebuild only when selection/counts change, so coin
 // income ticking up never interrupts a sideways swipe or a tap
 const chipSig=shopSel+'|'+counts;
 if(chipSig!==_shopChipSig){_shopChipSig=chipSig;
  $('#shopProducts').innerHTML=SHOP_PRODUCTS.map(p=>{
   const owned=S.shop[p.key]||0;
   const short=p.name.replace('ぬいぐるみ','').replace('セット','');
   return '<button type="button" role="option" aria-selected="'+(p.key===shopSel)+'"'
    +' class="shopItem'+(p.key===shopSel?' sel':'')+'"'
    +' onclick="selectShopProduct(\''+p.key+'\')">'
    +'<img loading="lazy" decoding="async" src="'+p.img+'" alt="">'
    +'<b>'+escHtml(short)+'</b><span>'+p.price.toLocaleString()
    +(owned?'｜所持'+owned:'')+'</span></button>'}).join('')}
 const p=shopProduct(shopSel),owned=S.shop[p.key]||0;
 $('#shopName').textContent=p.name;
 $('#shopMeta').textContent=p.note+'｜'+p.price.toLocaleString()
  +'｜所持 '+owned+'個｜幸福+'+p.happy;
 const btn=$('#shopBuyBtn');
 btn.disabled=false;
 if(S.coins<p.price){
  const reason=coinShortageReason(p.price,p.name);
  btn.setAttribute('aria-disabled','true');btn.dataset.blockedReason=reason;btn.title=reason;
  btn.textContent='不足 あと'+Math.ceil(p.price-S.coins).toLocaleString()}
 else{btn.removeAttribute('aria-disabled');delete btn.dataset.blockedReason;
  btn.removeAttribute('title');btn.textContent='買う '+p.price.toLocaleString()}}
function enterShop(){
 closeModal();
 if(mode==='walk'&&pos>=SHOP_ENTER_POS&&!trip){
  toast('売店の中だよ');syncShopBar();return}
 startAutoPath(0,routeZ(SHOP_STOP_POS),'売店',
  {finalYaw:0,toast:'売店へ歩いていくよ。スティックで止まれる',
   arriveToast:'売店に着いた'})}
function exitShop(){goArea('antarctic')}
function shopUI(){enterShop()}
function buyShopProduct(){const p=shopProduct(shopSel);
 if(mode!=='walk'||pos<SHOP_ENTER_POS)return blockedToast('売店は南極水槽の先にあるよ。中に入ってから買ってね');
 if(S.coins<p.price){blockedToast(coinShortageReason(p.price,p.name));syncShopBar();return}
 S.coins-=p.price;S.shop[p.key]=(S.shop[p.key]||0)+1;
 S.happy=Math.min(100,S.happy+p.happy);save();cheer();shopBuyAt=performance.now()/1000;
 toast(p.name+'を買った（'+S.shop[p.key]+'個目）｜412号室とロビーに飾った');
 setTimeout(()=>checkCollectionRewards(true),900);
 _shopBarSig='';syncShopBar()}
function buyManpukuPlush(){shopSel='manpukuPlush';buyShopProduct()}

// Souvenir collection: purchased goods are displayed in room 412 and
// the aquarium lobby (drawn in the corridor/hotel renderers), progress
// is shown here and in management, and completing milestones gives a
// modest happiness / visitor reward, once each.
function collectionStats(){
 const kinds=SHOP_PRODUCTS.filter(p=>(S.shop[p.key]||0)>0).length;
 const total=SHOP_PRODUCTS.reduce((a,p)=>a+(S.shop[p.key]||0),0);
 const manpuku=['manpukuPlush','mottoManpuku','manpukuMini']
  .filter(k=>(S.shop[k]||0)>0).length;
 return{kinds,total,manpuku,all:SHOP_PRODUCTS.length}}
const COLLECTION_REWARDS=[
 {id:'kinds3',label:'土産3種',test:c=>c.kinds>=3,happy:3,visitors:30},
 {id:'kinds6',label:'土産6種',test:c=>c.kinds>=6,happy:5,visitors:80},
 {id:'kinds9',label:'土産全9種コンプリート',test:c=>c.kinds>=9,happy:8,visitors:150},
 {id:'total10',label:'土産10個',test:c=>c.total>=10,happy:3,visitors:40},
 {id:'total25',label:'土産25個',test:c=>c.total>=25,happy:5,visitors:100}];
function checkCollectionRewards(announce){
 const c=collectionStats();let gained=[];
 COLLECTION_REWARDS.forEach(r=>{
  if(r.test(c)&&!S.collectionRewards.includes(r.id)){
   S.collectionRewards.push(r.id);
   S.happy=Math.min(100,S.happy+r.happy);S.visitors+=r.visitors;
   gained.push(r)}});
 if(gained.length){save();
  if(announce!==false)toast('コレクション達成：'+gained.map(r=>r.label).join('・')
   +'｜幸福と来館者が少し上がった',4600)}
 return gained}
function collectionHtml(){
 const c=collectionStats();
 const pct=Math.round(c.kinds/c.all*100);
 return `<h3>土産コレクション</h3>
 <p class="small">${c.kinds}/${c.all}種｜合計${c.total}個｜満腹シャチ系 ${c.manpuku}/3種。買った土産は412号室と水族館ロビーに飾られます。そろうと幸福度と来館者が少し上がります。</p>
 <div class="collectionBar"><i style="width:${pct}%"></i></div>
 <div class="grid">${SHOP_PRODUCTS.map(p=>{const n=S.shop[p.key]||0;
  return `<div class="card"><div class="decorThumb"><img loading="lazy" decoding="async" src="${p.img}" alt="" style="width:100%;height:74px;object-fit:contain;background:linear-gradient(#7fd0ee,#146b9c);border-radius:11px;display:block;${n?'':'filter:brightness(0) opacity(.45)'}"></div><b>${escHtml(p.name)}</b><span class="small">${n?'所持 '+n+'個｜飾ってある':'まだ買っていない'}</span></div>`}).join('')}</div>`}
window.collectionStats=collectionStats;
const MISSIONS=[
 {name:'図鑑30種',cur:()=>S.discovered.length,target:30,unit:'種',reward:1000},
 {name:'図鑑80種',cur:()=>S.discovered.length,target:80,unit:'種',reward:3000},
 {name:'図鑑143種',cur:()=>S.discovered.length,target:143,unit:'種',reward:10000},
 {name:'飾り5個',cur:()=>S.decor.length,target:5,unit:'個',reward:1000},
 {name:'来館1000人',cur:()=>S.visitors,target:1000,unit:'人',reward:2000},
 {name:'土産3種',cur:()=>collectionStats().kinds,target:3,unit:'種',reward:800},
 {name:'土産全9種',cur:()=>collectionStats().kinds,target:9,unit:'種',reward:4000},
 {name:'レストランで食事3回',cur:()=>S.meals||0,target:3,unit:'回',reward:900},
 {name:'ドルフィンラグーンふれあい3回',cur:()=>S.lagoonTouches||0,target:3,unit:'回',reward:900},
 {name:'ホテルで朝を迎える2回',cur:()=>S.mornings||0,target:2,unit:'回',reward:1200}];
function missionReason(m,i){if(S.claimed.includes(i))return m.name+'の報酬はすでに受け取り済みだよ。同じ報酬は2回受け取れないよ';
 const cur=m.cur();if(cur<m.target)return m.name+'はまだ未達成だよ。今は'+cur.toLocaleString()+'/'+m.target.toLocaleString()+m.unit+'で、あと'+(m.target-cur).toLocaleString()+m.unit+'必要だよ';return ''}
function manageUI(){checkCollectionRewards(false);const score=S.discovered.length*100+totalCount()*10+Math.floor(S.coins/100);
openModal(`<h2>経営</h2><p>来館者 ${S.visitors}｜幸福 ${Math.round(S.happy)}%｜水質 ${Math.round(S.water)}%<br>容量 ${totalCount()}/${capacity()}匹（表示用でガチャは止まりません）｜スコア ${score.toLocaleString()}</p>
<label>入館料（円）<input id="adm" type="number" value="${S.admission}" min="0" max="5000" step="100"></label><button type="button" class="btn" onclick="setAdmission()">入館料を設定</button>
<button type="button" class="btn"${blockedAttrs(S.coins<3000?coinShortageReason(3000,'スタッフを増やす'):'')} onclick="hire()">スタッフを増やす（3,000コイン）現在${S.staff}人・容量+10${S.coins<3000?'（あと'+Math.ceil(3000-S.coins).toLocaleString()+'不足）':''}</button>
<button type="button" class="btn alt"${blockedAttrs(S.coins<200?coinShortageReason(200,'掃除・水質回復'):'')} onclick="clean()">掃除・水質回復（200コイン）${S.coins<200?'（あと'+Math.ceil(200-S.coins).toLocaleString()+'不足）':''}</button>
<h3>ミッション</h3>${MISSIONS.map((m,i)=>{const done=m.cur()>=m.target,reason=missionReason(m,i);return `<div class="card">${m.name}：${done?'達成':'未達成'}（${m.cur().toLocaleString()}/${m.target.toLocaleString()}${m.unit}） <button type="button" class="btn"${blockedAttrs(reason)} onclick="claim(${i})">${S.claimed.includes(i)?'受取済':'報酬 '+m.reward.toLocaleString()}</button></div>`}).join('')}
${collectionHtml()}
<h3>自分の記録（ランキング）</h3><p>${escHtml(S.name)}｜図鑑 ${S.discovered.length}/143｜${totalCount()}匹｜${Math.floor(S.coins).toLocaleString()}コイン｜${score.toLocaleString()}点｜売店グッズ ${SHOP_PRODUCTS.filter(p=>S.shop[p.key]).map(p=>p.name.replace('ぬいぐるみ','')+'×'+S.shop[p.key]).join('・')||'なし'}</p>
<p class="small">記録はこの端末の中だけに保存されます。別の端末へは設定の「セーブの引き継ぎ」で移せます。個人情報は外部に送りません。</p>`)}
function setAdmission(){const v=+$('#adm').value;if(!isFinite(v))return blockedToast('入館料が数字になっていないよ。0〜5,000円の数字を入れてね');
 S.admission=Math.max(0,Math.min(5000,v));save();toast('入館料 '+S.admission+'円')}
function hire(){if(S.coins<3000)return blockedToast(coinShortageReason(3000,'スタッフを増やす'));S.coins-=3000;S.staff++;save();manageUI()}
function clean(){if(S.coins<200)return blockedToast(coinShortageReason(200,'掃除・水質回復'));S.coins-=200;S.water=100;S.happy=Math.min(100,S.happy+3);save();manageUI()}
function claim(i){const m=MISSIONS[i];if(!m)return blockedToast('そのミッションが見つからなかったよ。経営画面を開き直してね');
 const reason=missionReason(m,i);if(reason)return blockedToast(reason);
 S.claimed.push(i);S.coins+=m.reward;save();toast(m.name+'の報酬 +'+m.reward.toLocaleString()+'コイン');manageUI()}
function photoUI(){hideRouteMap=true; // shooting screen: no minimap
 const owned=SHOP_PRODUCTS.filter(p=>(S.shop[p.key]||0)>0);
 if(S.photoSouvenir&&!(S.shop[S.photoSouvenir]>0))S.photoSouvenir='';
 openModal(`<h2>写真モード</h2>
 <p class="small">買った土産と一緒に写真が撮れます。土産を選ぶと画面の手前に写り込み、保存される写真にも写ります。飾られた土産の近く（412号室・水族館ロビー）で撮ると、その土産も写り込みます。写真のときはマップを消します。</p>
 ${owned.length?`<div class="souvenirChips">
  <button type="button" class="souvenirChip${!S.photoSouvenir?' on':''}" onclick="selectPhotoSouvenir('')"><b>土産なし</b><span class="small">そのまま撮る</span></button>
  ${owned.map(p=>`<button type="button" class="souvenirChip${S.photoSouvenir===p.key?' on':''}" onclick="selectPhotoSouvenir('${p.key}')"><img src="${p.img}" alt=""><b>${escHtml(p.name.replace('ぬいぐるみ',''))}</b></button>`).join('')}
 </div>`:'<p>まだ土産を持っていないよ。売店で買うと、一緒に写真が撮れるようになるよ。</p>'}
 <button type="button" class="btn" onclick="takePhoto()">写真を撮る</button>`) }
function selectPhotoSouvenir(key){
 if(key&&!(S.shop[key]>0))return blockedToast('その土産はまだ買っていないよ。売店で買ってね');
 S.photoSouvenir=key;save();sfx(760,.08);photoUI()}
window.selectPhotoSouvenir=selectPhotoSouvenir;
// Which souvenir appears in the photo: the chosen one, or (near the
// room-412 shelf / aquarium-lobby display case) a displayed one.
function photoSouvenirProduct(){
 if(S.photoSouvenir&&(S.shop[S.photoSouvenir]>0))
  return shopProduct(S.photoSouvenir);
 const cx=lat*1.55,cz=routeZ(pos);
 const nearRoom=hotelFloor===4&&cx<-15.2&&cx>-18.8&&cz>-9.8&&cz<-6.7; // by the 412 shelf
 const nearLobby=mode==='walk'&&cx>0.6&&cz>-2.2&&cz<1.4; // by the lobby collection case
 if(nearRoom||nearLobby){
  const owned=SHOP_PRODUCTS.filter(p=>(S.shop[p.key]||0)>0);
  if(owned.length)return owned[0]}
 return null}
// Photo plate location: derive it from where the player actually is
// (mode + world coordinates), never from `cur` alone -- `cur` is the
// last tank area visited, so a photo taken in the hotel used to be
// stamped with that tank's name (e.g. 日本の川).
function photoLocationLabel(){
 if(mode==='trip'&&trip){
  if(trip.phase==='dive')return'海・素潜り中';
  if(trip.phase==='boat')return tripDistTo(TRIP_DOCK.x,TRIP_DOCK.z)<16?'港・船の上':'海・船の上';
  if(trip.phase==='shop')return trip.shop?trip.shop.name:'街のお店';
  if(trip.phase==='car')return tripInRect(trip.x,trip.z,TRIP_COAST_PARK)?'海岸駐車場・車の中'
   :tripInRect(trip.x,trip.z,TRIP_AQ_PARK)?'水族館前駐車場・車の中':'街・車の中';
  // on foot outdoors (phase 'shore')
  if(tripInRect(trip.x,trip.z,TRIP_PIER))return'桟橋';
  if(trip.z>82)return'海岸・浅瀬';
  if(trip.z>74)return'砂浜';
  if(trip.z>55)return'海岸';
  if(tripInRect(trip.x,trip.z,TRIP_AQ_PARK))return'水族館前';
  return'街'}
 if(showAnim&&showAnim.title)return showAnim.title;
 if(mode==='fureai')return areaById(cur).name+'・ふれあい';
 if(mode==='view')return areaById(cur).name;
 const cx=lat*1.55,cz=routeZ(pos);
 // hotel footprint (same bounds the walk update uses for hotelInside)
 if(cx<-12.05&&cx>-22.2&&cz<-6.85&&cz>-17.4){
  if(hotelFloor!==4)return'うみかぜホテル ロビー';
  if(cx<-20.15)return'うみかぜホテル 412号室ベランダ';
  if(cx>-15.55&&cx<-13.8&&cz>-10.1&&cz<-7.4)return'うみかぜホテル 412号室バスルーム';
  if(cx<-13.85&&cz>-13.4&&cz<-7.6)return'うみかぜホテル 412号室';
  return'うみかぜホテル 4階'}
 if(cx>LAGOON.deckX0-.4&&cx<LAGOON.deckX1+.4&&cz>LAGOON.deckZ0-.4&&cz<LAGOON.deckZ1+.4)
  return'ドルフィンラグーン';
 if(cx>REST.x0&&cx<REST.x1&&cz>REST.z0&&cz<REST.z1)
  return'シャチが見えるレストラン';
 if(pos>=SHOP_ENTER_POS)return'売店';
 if(pos>7.65)return'売店前';
 if(zoneAt(pos).id==='O')return'水族館前広場';
 if(zoneAt(pos).stairs)return'階段';
 if(pos<-.35)return'水族館ロビー';
 let ni=0,nd=1e9;AREA_POS.forEach((p,i)=>{const d=Math.abs(pos-p);if(d<nd){nd=d;ni=i}});
 return AREAS[ni].name}
async function takePhoto(){hideRouteMap=true;photoCapturing=true;
 const souvenir=photoSouvenirProduct();
 const placeLabel=photoLocationLabel();
 closeModal();await new Promise(r=>setTimeout(r,140));
 // guarantee frames without the minimap are on the canvas before capture
 await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
 sfx(1320,.06);setTimeout(()=>sfx(880,.08),70);
 const flash=document.createElement('div');flash.className='photoFlash';document.body.appendChild(flash);
 requestAnimationFrame(()=>{flash.style.opacity='0'});setTimeout(()=>flash.remove(),420);
 const out=document.createElement('canvas');out.width=cv.width;out.height=cv.height;
 const octx=out.getContext('2d');octx.drawImage(cv,0,0);
 hideRouteMap=false;photoCapturing=false; // captured: minimap returns
 const d=qualityDpr,plateH=54*d;
 // souvenir held up in the foreground, lower-right, with a soft shadow
 // so it reads as part of the scene; drawn into the saved photo itself
 if(souvenir){
  const im=new Image();im.src=souvenir.img;
  try{await im.decode()}catch(e){}
  if(im.naturalWidth){
   const sw=Math.min(out.width*.34,240*d),sh=sw*im.naturalHeight/im.naturalWidth;
   const sx=out.width-sw-18*d,sy=out.height-plateH-sh-14*d;
   octx.save();
   octx.fillStyle='rgba(3,16,28,.38)';
   octx.beginPath();octx.ellipse(sx+sw/2,sy+sh-4*d,sw*.42,10*d,0,0,7);octx.fill();
   octx.shadowColor='rgba(0,0,0,.45)';octx.shadowBlur=18*d;octx.shadowOffsetY=6*d;
   octx.drawImage(im,sx,sy,sw,sh);
   octx.restore();
   octx.fillStyle='rgba(253,246,227,.95)';octx.textAlign='right';
   octx.font=`600 ${13*d}px sans-serif`;
   octx.fillText(souvenir.name,out.width-18*d,sy-8*d)}}
 octx.fillStyle='rgba(5,22,36,.88)';octx.fillRect(0,out.height-plateH,out.width,plateH);
 octx.fillStyle='#c9a35c';octx.fillRect(0,out.height-plateH,out.width,2*d);
 octx.fillStyle='#fdf6e3';octx.textAlign='left';
 octx.font=`600 ${19*d}px "Hiragino Mincho ProN","Yu Mincho",serif`;
 octx.fillText(S.name,18*d,out.height-20*d);
 octx.textAlign='right';octx.font=`${13*d}px sans-serif`;octx.fillStyle='#c9a35c';
 octx.fillText(placeLabel+'　'+new Date().toLocaleDateString('ja-JP'),out.width-18*d,out.height-20*d);
 out.toBlob(async b=>{if(!b)return blockedToast('ブラウザが写真画像を作れなかったよ。もう一度撮ってみてね');
  const name='aquarium-'+new Date().toISOString().slice(0,10)+'.png';
  const f=new File([b],name,{type:'image/png'});
  if(navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f],title:S.name});return}catch(e){if(e&&e.name==='AbortError')return}}
  const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name;a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),4000)},'image/png')}
function settingsUI(){openModal(`<h2>設定</h2>
<section class="showCodeBox" aria-label="合言葉入力"><h3>合言葉入力</h3>
<input id="showCode" type="text" aria-label="合言葉入力" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="done" placeholder="合言葉入力">
<button type="button" class="btn alt" onclick="addShowStars()">使う</button></section>${window.friendSettingsHTML?friendSettingsHTML():''}
<label>水族館名<input id="aqname" maxlength="24" value="${escHtml(S.name)}"></label><button type="button" class="btn" onclick="setName()">名前を変更</button>
<div class="settingRow"><label>音量 <span id="volVal">${Math.round(S.volume*100)}%</span></label>
<input id="vol" type="range" min="0" max="100" value="${Math.round(S.volume*100)}" oninput="setVol()"></div>
<button type="button" class="btn alt" onclick="toggleMute()">${S.muted?'音を出す':'ミュート'}</button>
<div class="settingRow"><label>動きの穏やかさ <span id="motionVal">${motionLabel()}</span></label>
<input id="motion" type="range" min="35" max="115" step="5" value="${Math.round(S.motionLevel*100)}" oninput="setMotion()">
<p class="small">左ほど穏やか、右ほど活発。生き物の泳ぎ・歩きと画面の揺れに効きます。</p></div>
<div class="settingRow"><label>文字の大きさ <span id="textVal">${Math.round(S.textScale*100)}%</span></label>
<input id="textScale" type="range" min="85" max="130" step="5" value="${Math.round(S.textScale*100)}" oninput="setTextScale()">
<p class="small">メニュー画面の文字が大きくなります。下のボタンはそのままです。</p></div>
<h3>セーブの引き継ぎ・バックアップ</h3>
<p class="small">セーブはこの端末の中だけにあります。引き継ぎコードを作って別の端末で読み込むと、同じ水族館を続けられます。個人情報は外部に送りません。コードは自分だけが持ってください。</p>
<button type="button" class="btn" onclick="exportSave()">引き継ぎコードを作る</button>
<textarea id="saveCode" class="saveCode" placeholder="引き継ぎコードをここに貼る" aria-label="引き継ぎコード"></textarea>
<button type="button" class="btn alt" onclick="importSave()">コードを読み込む（今のセーブと置き換え）</button>
<button type="button" class="btn" onclick="downloadSave()">バックアップファイルを保存</button>
<button type="button" class="btn" onclick="tutorial(0)">チュートリアルを見る</button>
<button type="button" class="btn" style="background:#c0392b" onclick="resetGame()">セーブをリセット</button>`)}
function motionLabel(){
 const v=S.motionLevel;
 return v<.6?'とても穏やか':v<.85?'穏やか':v<1.05?'通常':'活発'}
function setMotion(){
 const el=$('#motion');if(!el)return;
 S.motionLevel=clamp(el.value/100,.35,1.15);
 S.calm=S.motionLevel<.8;save();
 const lab=$('#motionVal');if(lab)lab.textContent=motionLabel()}
function setTextScale(){
 const el=$('#textScale');if(!el)return;
 S.textScale=clamp(el.value/100,.85,1.3);applyTextScale();save();
 const lab=$('#textVal');if(lab)lab.textContent=Math.round(S.textScale*100)+'%'}
window.setMotion=setMotion;window.setTextScale=setTextScale;
// Save transfer stays entirely on-device: a base64 code the player
// copies themselves, or a JSON file download. Nothing is uploaded.
function saveCodeText(){
 const payload={app:'umikaze-aquarium',v:1,at:new Date().toISOString(),save:S};
 const json=JSON.stringify(payload);
 return 'UMIKAZE1.'+btoa(unescape(encodeURIComponent(json)))}
function exportSave(){
 const code=saveCodeText();
 const ta=$('#saveCode');if(ta){ta.value=code;ta.focus();ta.select()}
 if(navigator.clipboard&&navigator.clipboard.writeText)
  navigator.clipboard.writeText(code)
   .then(()=>toast('引き継ぎコードをコピーしたよ。別の端末の設定で貼ってね',4200))
   .catch(()=>toast('引き継ぎコードを作ったよ。長押しでコピーしてね',4200));
 else toast('引き継ぎコードを作ったよ。長押しでコピーしてね',4200)}
function downloadSave(){
 try{const blob=new Blob([JSON.stringify({app:'umikaze-aquarium',v:1,
   at:new Date().toISOString(),save:S},null,2)],{type:'application/json'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);
  a.download='aquarium-save-'+new Date().toISOString().slice(0,10)+'.json';
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);
  toast('バックアップファイルを保存したよ')}
 catch(e){blockedToast('バックアップファイルを作れなかったよ。引き継ぎコードを使ってね')}}
function importSave(){
 const ta=$('#saveCode');const raw=ta?ta.value.trim():'';
 if(!raw)return blockedToast('引き継ぎコードが貼られていないよ。コードを貼ってから押してね');
 let parsed=null;
 try{
  const body=raw.startsWith('UMIKAZE1.')?raw.slice(9):raw;
  parsed=JSON.parse(decodeURIComponent(escape(atob(body.replace(/\s+/g,'')))));
 }catch(e){
  try{parsed=JSON.parse(raw)}catch(e2){}}
 const incoming=parsed&&(parsed.save||parsed);
 if(!incoming||incoming.v!==1||typeof incoming!=='object')
  return blockedToast('このコードは水族館ゲームのセーブではないみたい。コード全体を貼り直してね');
 if(!confirm('今のセーブを引き継ぎコードの内容と置き換えます。よろしいですか？'))return;
 try{localStorage.setItem('aquarium-save-v1',JSON.stringify(incoming))}
 catch(e){return blockedToast('この端末にセーブを書き込めなかったよ。空き容量を確認してね')}
 toast('引き継ぎ完了。再読み込みします',3000);
 setTimeout(()=>location.reload(),700)}
window.exportSave=exportSave;window.importSave=importSave;
window.downloadSave=downloadSave;
function addShowStars(){const raw=($('#showCode')?.value||'').trim();if(!raw)return blockedToast('合言葉が入力されていないよ。入力してから「使う」を押してね');
 const code=raw.toLowerCase().replace(/[\s_-]+/g,'');
 let h=5381;for(let i=0;i<code.length;i++)h=((h*33)+code.charCodeAt(i))>>>0;
 // hayato-show / manpuku-orca / manpuku (hashes of the normalized codes)
 const manpukuCode=(h===3601032587||h===3029717606||h===363962198);
 if(h===3014640645){S.coins+=10000;save();
  toast('コインが10,000増えたよ（'+S.coins.toLocaleString()+'コイン）',3600);
  settingsUI();return}
 if(h!==3921554220&&!manpukuCode)return blockedToast('入力した合言葉が合っていないよ。スペルを確認してね');
 const wasUnlocked=!!S.manpukuShow;S.manpukuShow=true;
 const added=[];
 ['バンドウイルカ','シャチ'].forEach(name=>{const sp=SPECIES.find(s=>s.name===name);if(!sp)return;
  if(!S.owned[sp.id]){S.owned[sp.id]=1;added.push(name)}
  if(!S.discovered.includes(sp.id))S.discovered.push(sp.id);
  if(S.full[sp.id]==null)S.full[sp.id]=80});
 if(window.preloadArea)preloadArea('pacific');if(window.preloadTrainers)preloadTrainers();
 spawn();save();
 if(manpukuCode){toast(wasUnlocked?'満腹シャチ プレミアムショー！':'満腹シャチ プレミアムショーを解放！');
  startManpukuShow();return}
 toast((added.length?added.join('と')+'を追加したよ':'もう両方いるよ')+'｜満腹シャチ解放');
 showUI()}
function setName(){const name=$('#aqname').value.trim();if(!name)return blockedToast('水族館名が空欄だよ。名前を入れてから押してね');
 S.name=name.slice(0,24);save();toast('名前を変更した')}
function setVol(){S.volume=$('#vol').value/100;applyVolume();save();const lab=$('#volVal');if(lab)lab.textContent=Math.round(S.volume*100)+'%'}
function toggleCalm(){S.calm=!S.calm;S.motionLevel=S.calm?.55:1;save();settingsUI();toast(S.calm?'動きを穏やかにした':'動きを通常に戻した')}
function toggleMute(){S.muted=!S.muted;applyVolume();save();settingsUI()}
function resetGame(){if(confirm('本当にリセットしますか？')){localStorage.removeItem('aquarium-save-v1');location.reload()}}
const tut=[['ようこそ','館内を歩いて、水槽を眺めよう。'],['ガチャで集める','通常・エリア指定・プレミアムガチャで143種を集めよう。'],['来館者とコイン','来館者が増えるとコインが貯まります。飾りとショーで人気アップ。'],['餌とお世話','エリアごとに餌をあげて、水質と幸福を保とう。']];
function tutorial(i){S.tutorial=1;save();openModal(`<h2>${tut[i][0]}（${i+1}/4）</h2><div class="tutorialWrap">${tutorialArt(i)}</div><p>${tut[i][1]}</p>${i<3?`<button type="button" class="btn" data-tutorial-next="${i+1}">次へ</button>`:`<button type="button" class="btn" data-close-modal>はじめる</button>`}<button type="button" class="btn alt" data-close-modal>スキップ</button>`)}
// Bottom menu is bound by delegation near the top of this file.
$('#nameBtn').onclick=settingsUI;
$('#dayBtn').onclick=()=>{S.night=!S.night;
 S.nightOverrideUntil=nextDayNightBoundary();save();renderHead()};
// Reopening from the background (iPhone home-screen app) must not keep
// last night's darkness into the Japanese daytime: resync immediately
// and snap the fade when the clock state has moved on.
const resyncDayNight=()=>{if(syncDayNight()){nightF=S.night?1:0;save()}
 renderHead()};
document.addEventListener('visibilitychange',()=>{
 if(!document.hidden)resyncDayNight()});
window.addEventListener('pageshow',resyncDayNight);
window.addEventListener('focus',resyncDayNight);
$('#soundBtn').onclick=()=>{audio();toggleMute();closeModal()};
// visitors / economy tick + speech
// Visitor comments matched to the area the player is in: atmosphere lines
// per area, plus lines naming a creature that is actually in that tank.
const AREA_SPEECHES={
 river:['清流の音、落ち着くね','水が透き通ってる！','川の魚って、すばやいね','石の陰に何かいるかも','森の匂いがしそう','渓流みたいで涼しいね','小さい魚、群れてる！','ここ、ずっと見てられる'],
 fresh:['熱帯の水辺みたい！','水草の緑がきれいだね','カラフルな魚が多いね','ゆったり泳いでるね','岸辺で休んでる子がいる','暖かい国の川みたい','小さい魚がきらきらしてる','流木の陰、落ち着くのかな'],
 coral:['サンゴ礁、色がすごい！','海の中にいるみたい','小さい魚がたくさん！','イソギンチャク、ゆらゆらしてる','青い海、気持ちいいね','砂の上にも何かいるかも','隠れてる子を探そう','写真撮りたくなるね'],
 pacific:['大きな海だね…！','青が深くて吸い込まれそう','大きい魚、迫力あるね','群れで泳ぐとすごいね','水面の光がきれい','こんなに広い水槽、初めて','遠くまで見渡せるね','ゆったり回遊してる'],
 deep:['真っ暗でドキドキする…','光ってる！発光してるね','深海の生き物、形が不思議','静かで神秘的だね','目が光って見えた！','こんな深い海に住んでるんだ','ゆっくり漂ってるね','ちょっと怖いけど見ちゃう'],
 arctic:['流氷の海だ、寒そう！','氷の上でのんびりしてる','白い世界がまぶしいね','冷たい海の生き物だね','氷の割れ目から顔出してる','北極ってこんな感じなんだ','もふもふで暖かそう','水の中、冷たそう…'],
 antarctic:['雪の斜面を滑ってるね','展示の氷壁がきれいだね','白と青のコントラストがきれい','氷の上でくつろいでるね','プールを泳ぐとすごく速いね','水が冷たそうだね','ぽてぽて歩いてる、かわいい','ここだけ冬みたいだね']};
let _lastSpeech='',_lastSpeechAt=0;
function visitorSpeech(){const pool=[...(AREA_SPEECHES[cur]||[])];
 const owned=ownedInArea(cur);
 if(owned.length){const sp=owned[Math.floor(Math.random()*owned.length)];
  pool.push('あ、'+sp.name+'だ！',sp.name+'見つけた！',sp.name+'、こっち来た！',sp.name+'、かわいいね')}
 else pool.push('この水槽、次は何が来るのかな','早く生き物が見たいね');
 if(S.night)pool.push('夜の水槽、雰囲気あるね');
 let i=Math.floor(Math.random()*pool.length);
 if(pool[i]===_lastSpeech&&pool.length>1)i=(i+1)%pool.length;
 _lastSpeech=pool[i];return _lastSpeech}
function showVisitorSpeech(){const bb=$('#bubble');if(!bb||showAnim||fureai)return;
 if(Date.now()-_lastSpeechAt<8000)return;_lastSpeechAt=Date.now();
 bb.textContent=visitorSpeech();bb.style.opacity=1;
 clearTimeout(showVisitorSpeech._t);showVisitorSpeech._t=setTimeout(()=>bb.style.opacity=0,4200)}
setInterval(()=>{if(document.hidden)return;
 // Balanced loop: admission has elasticity (too high thins the crowd),
 // decor/collection bonuses cap out, and care quality (water, fullness,
 // happiness) drives income -- feeding and cleaning pay for themselves,
 // while gacha/shop/restaurant/hotel remain the coin sinks.
 const avgFull0=ownedList().length?ownedList().reduce((a,sp)=>a+(S.full[sp.id]==null?50:S.full[sp.id]),0)/ownedList().length:70;
 const priceF=Math.pow(800/Math.max(100,S.admission),.45); // crowd size
 const careF=.55+.45*(S.happy/100)*(.6+.4*(S.water/100))*(.7+.3*(avgFull0/100));
 const decorF=1+Math.min(.45,S.decor.length*.05);
 const collF=1+collectionStats().kinds*.012;
 const visitorsGain=Math.max(1,Math.round(6*priceF*careF*decorF*collF*(S.night?.45:1)));
 const gain=Math.max(1,Math.round(visitorsGain*(S.admission/100)*.55));
 S.coins+=gain;S.visitors+=visitorsGain;
 S.water=Math.max(35,S.water-Math.max(.12,.42-S.staff*.035));
 Object.keys(S.full).forEach(id=>{S.full[id]=Math.max(0,(S.full[id]==null?50:S.full[id])-1.0)});
 const avgFull=ownedList().length?ownedList().reduce((a,sp)=>a+(S.full[sp.id]==null?50:S.full[sp.id]),0)/ownedList().length:70;
 S.happy=Math.max(30,Math.min(100,S.happy+(S.water>70?.2:-.4)+(avgFull>60?.15:avgFull<35?-.3:0)
  +(S.admission>2400?-.12:S.admission<500?.06:0)));
 if(Math.random()<.4)showVisitorSpeech();save()},15000);
resize();renderHead();
if(_capTrimmed)setTimeout(()=>toast('同種2匹上限：超過'+_capTrimmed+'匹を +'+_capRefund+'コイン変換'),1400);
if(!S.tutorial)setTimeout(()=>tutorial(0),500);
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});

// ===== Open-world town / coast / sea renderer (first person) =====
// One projected world for driving, walking the shore and sailing.
// Fish appear occasionally at real size and distance under the surface
// -- never as giant overlapping cutouts, and with no name labels.
const _tripMix=(a,b)=>{const pa=[1,3,5].map(i=>parseInt(a.substr(i,2),16)),
 pb=[1,3,5].map(i=>parseInt(b.substr(i,2),16));
 return 'rgb('+pa.map((v,i)=>Math.round(v+(pb[i]-v)*nightF)).join(',')+')'};
const _tripHash=n=>{const s=Math.sin(n*127.1)*43758.5453;return s-Math.floor(s)};
const _tripImgs={};
function tripImg(src){let im=_tripImgs[src];
 if(!im){im=new Image();im.decoding='async';im.src=src;_tripImgs[src]=im}
 return im.complete&&im.naturalWidth?im:null}
let _tripPreloaded=false;
function preloadTripAssets(){
 if(_tripPreloaded)return;_tripPreloaded=true;
 const list=['assets/sprites/car-cockpit.webp?v=71',
  'assets/sprites/boat-helm.webp?v=68','assets/sprites/fishing-rod.webp?v=71',
  'assets/bg/dive-reef.webp?v=68','assets/sprites/tex-sea.webp?v=68',
  'assets/sprites/tex-asphalt.webp?v=68','assets/sprites/tex-sand.webp?v=68',
  'assets/sprites/tex-facade-0.webp?v=68','assets/sprites/tex-facade-1.webp?v=68',
  'assets/sprites/tex-facade-2.webp?v=68','assets/sprites/tex-facade-3.webp?v=68',
  'assets/sprites/car-blue-side.webp?v=68','assets/sprites/car-blue-front.webp?v=68',
  'assets/sprites/car-blue-rear.webp?v=68','assets/sprites/car-white-side.webp?v=68',
  'assets/sprites/car-silver-side.webp?v=68','assets/sprites/car-red-side.webp?v=68',
  'assets/sprites/boat-side.webp?v=68','assets/sprites/boat-front.webp?v=68',
  'assets/sprites/boat-rear.webp?v=68','assets/sprites/tree-street.webp?v=68',
  'assets/sprites/tree-palm.webp?v=68','assets/sprites/cloud-big.webp?v=68',
  'assets/sprites/cloud-wispy.webp?v=68','assets/sprites/street-lamp.webp?v=68',
  'assets/sprites/beach-parasol.webp?v=68',
  'assets/sprites/arctic-4.webp','assets/sprites/arctic-6.webp',
  'assets/sprites/antarctic-16.webp','assets/sprites/antarctic-17.webp',
  'assets/sprites/antarctic-18.webp'];
 let i=0;
 const idleCall=window.requestIdleCallback||(f=>setTimeout(f,400));
 const step=()=>{ // a few per idle slice: never block a frame
  for(let k=0;k<3&&i<list.length;k++,i++){
   let im=_tripImgs[list[i]];
   if(!im){im=new Image();im.decoding='async';im.src=list[i];
    _tripImgs[list[i]]=im}
   if(im.decode)im.decode().catch(()=>{})}
  if(i<list.length)idleCall(step,{timeout:2500})};
 idleCall(step,{timeout:2500})}
// Cover-fit a generated photorealistic foreground/background plate.
// focusX (0..1) chooses which part of a wide plate stays on a portrait
// screen (e.g. the steering wheel side of the cockpit).
function drawTripPlate(src,W,H,focusX,alpha,dy,scale){
 const im=tripImg(src);if(!im)return false;
 const sc=Math.max(W/im.naturalWidth,H/im.naturalHeight)*(scale||1);
 const dw=im.naturalWidth*sc,dh=im.naturalHeight*sc;
 const dx=clamp(W*(focusX==null?.5:focusX)-dw*(focusX==null?.5:focusX),
  W-dw,0);
 ctx.save();ctx.globalAlpha=alpha==null?1:alpha;
 ctx.drawImage(im,dx,(H-dh)/2+(dy||0),dw,dh);ctx.restore();return true}
function drawTripPlateBottom(src,W,H,widthK,focusX,dy){
 const im=tripImg(src);if(!im)return false;
 const dw=W*widthK,dh=dw*im.naturalHeight/im.naturalWidth;
 const dx=W*(focusX==null?.5:focusX)-dw*(focusX==null?.5:focusX);
 ctx.drawImage(im,dx,H-dh+(dy||0),dw,dh);return true}
function drawTrip(W,H,t){
 if(!trip)return;
 if(trip.phase==='shop'){drawTripShop(W,H,t);return}
 if(trip.phase==='dive'){drawTripDive(W,H,t);return}
 const look=yaw, pitchNow=pitch;
 const eyeY=trip.phase==='boat'?2.3:trip.phase==='car'?1.25:1.62;
 const spdK=trip.phase==='car'?clamp(Math.abs(trip.speed)/12.5,0,1)
  :trip.phase==='boat'?clamp(Math.abs(trip.speed)/10.5,0,1):0;
 const focal=W*(.95-.07*spdK); // slight widening with speed
 const shake=calmMotion()?0:spdK*spdK*1.2+((trip.shakeT||0)>0?Math.sin(t*68)*5*trip.shakeT:0);
 const horizon=H*.46+pitchNow*H*.45+Math.sin(t*31)*shake*.4;
 const fx=Math.sin(look),fz=Math.cos(look),rx=-fz,rz=fx;
 const proj=(x,y,z)=>{
  const dx=x-trip.x,dz=z-trip.z;
  const f=dx*fx+dz*fz,r=dx*rx+dz*rz;
  if(f<.6)return null;
  return[W/2+r/f*focal,horizon+(eyeY-y)/f*focal,focal/f,f]};
 // Clip a world polygon against the near plane (f >= .55m) so ground,
 // roads and facades that pass beside/behind the camera still fill the
 // foreground correctly instead of vanishing and leaving sea/base colour.
 const clipNear=(pts,uvs)=>{
  const out=[],outUv=[];
  const fOf=q=>(q[0]-trip.x)*fx+(q[2]-trip.z)*fz;
  for(let i=0;i<pts.length;i++){
   const a=pts[i],b=pts[(i+1)%pts.length],fa=fOf(a),fb=fOf(b);
   const ua=uvs?uvs[i]:null,ub=uvs?uvs[(i+1)%pts.length]:null;
   if(fa>=.55){out.push(a);if(uvs)outUv.push(ua)}
   if((fa>=.55)!==(fb>=.55)){
    const k=(.55-fa)/(fb-fa);
    out.push([a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k]);
    if(uvs)outUv.push([ua[0]+(ub[0]-ua[0])*k,ua[1]+(ub[1]-ua[1])*k])}}
  return{pts:out,uvs:outUv}};
 const poly3=(pts,fill,stroke,lw)=>{
  const clipped=clipNear(pts).pts;
  if(clipped.length<3)return false;
  const ps=clipped.map(q=>proj(q[0],q[1],q[2]));
  if(ps.some(q=>!q))return false;
  ctx.beginPath();ps.forEach((q,i)=>i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]));
  ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill()}
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lw||1.2;ctx.stroke()}
  return true};
 // Texture a quad with subdivided affine triangles. The old version
 // stretched the whole image over the quad's screen bounding box, which
 // smeared facades/sea across the road when seen at an angle.
 const drawTexTri=(im,src,dst)=>{
  const [x0,y0]=src[0],[x1,y1]=src[1],[x2,y2]=src[2];
  const [u0,v0]=dst[0],[u1,v1]=dst[1],[u2,v2]=dst[2];
  const den=(y1-y2)*(x0-x2)+(x2-x1)*(y0-y2);
  if(!den)return;
  const m11=((y1-y2)*(u0-u2)-(y0-y2)*(u1-u2))/den;
  const m12=(-(x1-x2)*(u0-u2)+(x0-x2)*(u1-u2))/den;
  const m21=((y1-y2)*(v0-v2)-(y0-y2)*(v1-v2))/den;
  const m22=(-(x1-x2)*(v0-v2)+(x0-x2)*(v1-v2))/den;
  ctx.save();
  ctx.beginPath();ctx.moveTo(u0,v0);ctx.lineTo(u1,v1);ctx.lineTo(u2,v2);
  ctx.closePath();ctx.clip();
  ctx.transform(m11,m21,m12,m22,
   u2-m11*x2-m12*y2,v2-m21*x2-m22*y2);
  ctx.drawImage(im,0,0);
  ctx.restore()};
 const polyTex=(pts,src,alpha,repX,repY)=>{
  let im=tripImg(src);if(!im)return false;
  if(repX>1||repY>1){ // pre-tiled copy so windows keep a real scale
   const key=src+'#'+repX+'x'+repY;
   if(!_tripImgs[key]){
    const c=document.createElement('canvas');
    c.width=im.naturalWidth*repX;c.height=im.naturalHeight*repY;
    const g2=c.getContext('2d');
    for(let a=0;a<repX;a++)for(let b=0;b<repY;b++)
     g2.drawImage(im,a*im.naturalWidth,b*im.naturalHeight);
    _tripImgs[key]=c}
   im=_tripImgs[key]}
  const ps0=pts.map(q=>proj(q[0],q[1],q[2]));
  const vis=ps0.filter(Boolean);
  if(!vis.length)return false;
  const minX=Math.min(...vis.map(q=>q[0])),maxX=Math.max(...vis.map(q=>q[0]));
  const minY=Math.min(...vis.map(q=>q[1])),maxY=Math.max(...vis.map(q=>q[1]));
  if(maxX<-40||minX>W+40||maxY<-40||minY>H+40)return false;
  const bw=maxX-minX,bh=maxY-minY;
  const cap=window.__perfLevel>=2?3:window.__perfLevel===1?4:6;
  const nx=clamp(Math.round(bw/120),1,cap),ny=clamp(Math.round(bh/120),1,cap);
  const at=(u,v)=>{ // bilinear world point + uv
   const top=pts[3].map((c,i)=>c+(pts[2][i]-c)*u);
   const bot=pts[0].map((c,i)=>c+(pts[1][i]-c)*u);
   return{pt:bot.map((c,i)=>c+(top[i]-c)*v),uv:[u,1-v]}};
  ctx.save();ctx.globalAlpha=alpha;
  for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
   const cs=[at(i/nx,j/ny),at((i+1)/nx,j/ny),
    at((i+1)/nx,(j+1)/ny),at(i/nx,(j+1)/ny)];
   const clipped=clipNear(cs.map(c=>c.pt),cs.map(c=>c.uv));
   if(clipped.pts.length<3)continue;
   const dst=clipped.pts.map(q=>proj(q[0],q[1],q[2]));
   if(dst.some(q=>!q))continue;
   const srcPx=clipped.uvs.map(([u,v])=>[u*im.naturalWidth,v*im.naturalHeight]);
   for(let k=1;k<dst.length-1;k++)
    drawTexTri(im,[srcPx[0],srcPx[k],srcPx[k+1]],
     [dst[0],dst[k],dst[k+1]])}
  ctx.restore();return true};
 const spriteBill=(src,x,z,widthM,flip,alpha,yBase,filter)=>{
  const im=tripImg(src);if(!im)return false;
  const q=proj(x,yBase||0,z);if(!q||q[3]>135)return false;
  if(q[0]<-W*.4||q[0]>W*1.4)return false;
  const ww=widthM*q[2],hh=ww*im.naturalHeight/im.naturalWidth;
  if(ww<3)return false;
  ctx.save();ctx.globalAlpha=alpha==null?1:alpha;
  if(filter)ctx.filter=filter;
  if(flip){ctx.translate(q[0],0);ctx.scale(-1,1);
   ctx.drawImage(im,-ww/2,q[1]-hh,ww,hh)}
  else ctx.drawImage(im,q[0]-ww/2,q[1]-hh,ww,hh);
  ctx.restore();return true};
 const groundTex=(x0,z0,x1,z1,src,alpha,tile)=>{
  const step=tile||16;
  const maxD=window.__perfLevel>=2?95:window.__perfLevel===1?120:150;
  for(let a=x0;a<x1;a+=step)for(let b=z0;b<z1;b+=step){
   const cx=a+step/2,cz=b+step/2;
   if(Math.hypot(cx-trip.x,cz-trip.z)>maxD)continue;
   if((cx-trip.x)*fx+(cz-trip.z)*fz<-step)continue; // behind camera
   polyTex([[a,0,b],[Math.min(a+step,x1),0,b],
    [Math.min(a+step,x1),0,Math.min(b+step,z1)],[a,0,Math.min(b+step,z1)]],
    src,alpha)}};
 const groundQuad=(x0,z0,x1,z1,fill,maxD)=>{
  // grid-subdivide so near ground still draws when a corner is behind us
  const sx=Math.max(1,Math.ceil(Math.abs(x1-x0)/16));
  const sz=Math.max(1,Math.ceil(Math.abs(z1-z0)/16));
  for(let i=0;i<sx;i++)for(let j=0;j<sz;j++){
   const a0=x0+(x1-x0)*i/sx,a1=x0+(x1-x0)*(i+1)/sx;
   const b0=z0+(z1-z0)*j/sz,b1=z0+(z1-z0)*(j+1)/sz;
   const cx=(a0+a1)/2,cz=(b0+b1)/2;
   if(Math.hypot(cx-trip.x,cz-trip.z)>(maxD||132))continue;
   poly3([[a0,0,b0],[a1,0,b0],[a1,0,b1],[a0,0,b1]],fill)}};
 // ---- sky, sun/moon, clouds, distant hills/islands (bearing parallax) ----
 const wf=weather.f; // 0 clear .. 1 rain: grey sky, dim sun, wet ground
 const greyMix=(hex,grey)=>{const pa=[1,3,5].map(i=>parseInt(hex.substr(i,2),16)),
  pb=[1,3,5].map(i=>parseInt(grey.substr(i,2),16));
  const dim=1-nightF*.72;
  return 'rgb('+pa.map((v,i)=>Math.round((v+(pb[i]-v)*wf)*dim)).join(',')+')'};
 const sg=ctx.createLinearGradient(0,0,0,Math.max(2,horizon));
 sg.addColorStop(0,greyMix(_tripMix('#5aa9e0','#081a30').startsWith('rgb')?'#5aa9e0':'#5aa9e0','#6d7c88'));
 sg.addColorStop(1,greyMix('#d9f1fc','#9aa7b0'));
 if(nightF>.05){const ng=ctx.createLinearGradient(0,0,0,Math.max(2,horizon));
  ng.addColorStop(0,'rgba(6,18,36,'+nightF+')');
  ng.addColorStop(1,'rgba(18,44,74,'+nightF+')');
  ctx.fillStyle=sg;ctx.fillRect(0,0,W,Math.max(0,horizon)+2);
  ctx.fillStyle=ng;ctx.fillRect(0,0,W,Math.max(0,horizon)+2)}
 else{ctx.fillStyle=sg;ctx.fillRect(0,0,W,Math.max(0,horizon)+2)}
 // rainbow after rain, opposite the sun
 if(weather.rainbow>0&&nightF<.3){
  const ra=clamp(weather.rainbow/75,0,1)*.5*(1-wf);
  ['#e85a4a','#f2b83a','#f7e26b','#5cb85c','#4a90d9','#8a6fc9'].forEach((c,i)=>{
   ctx.strokeStyle=c;ctx.globalAlpha=ra;ctx.lineWidth=5;
   ctx.beginPath();ctx.arc(W*.72,horizon,W*.42-i*6,Math.PI*1.08,Math.PI*1.92);
   ctx.stroke()});ctx.globalAlpha=1}
 const sunBearing=2.2;let sunDiff=sunBearing-look;
 while(sunDiff>Math.PI)sunDiff-=Math.PI*2;while(sunDiff<-Math.PI)sunDiff+=Math.PI*2;
 if(Math.abs(sunDiff)<1.4){
  const sx=W/2+Math.tan(sunDiff)*focal,sy=horizon-H*.30;
  if(nightF>.4){ctx.fillStyle='rgba(245,248,255,'+nightF+')';
   ctx.beginPath();ctx.arc(sx,sy,15,0,7);ctx.fill()}
  else{drawGlow(sx,sy,74,.55*(1-wf*.85));
   ctx.fillStyle='rgba(255,250,220,'+(.95-wf*.75)+')';
   ctx.beginPath();ctx.arc(sx,sy,21,0,7);ctx.fill()}}
 if(nightF>.35&&wf<.6){ctx.fillStyle='rgba(255,255,240,'+(.8*nightF*(1-wf))+')';
  for(let i=0;i<46;i++){const sx=((i*97+look*160)%W+W)%W,sy=(i*53)%Math.max(40,horizon*.75);
   ctx.fillRect(sx,sy,1.6,1.6)}}
 {const nCloud=5+Math.round(wf*7);
  for(let i=0;i<nCloud;i++){
   const r=(52+(i%5)*17)*(1+wf*.45),cw=r*2;
   const im=tripImg(i%2?'assets/sprites/cloud-wispy.webp?v=68'
    :'assets/sprites/cloud-big.webp?v=68');
   const ch=im?cw*im.naturalHeight/im.naturalWidth:r*.6;
   // drift across a span wider than the screen, fading at the edges
   // so a cloud is never sliced by the frame (or hard against a tree)
   const span=W+cw;
   const cx=(((i*.23+look*.14+t*(.0012+(weather.wind||.25)*.004))*span)%span+span)%span-cw/2;
   const cy=clamp(horizon*(.10+(i%6)*.095),ch/2+4,
    Math.max(ch/2+4,horizon-30-ch/2));
   const edgeFade=clamp(Math.min(cx+cw/2,W-(cx-cw/2))/(cw*.55),0,1);
   if(edgeFade<=.01)continue;
   if(im){ctx.save();
    ctx.globalAlpha=(.82+wf*.16)*(1-nightF*.72)*(1-wf*.22)*(.15+.85*edgeFade);
    ctx.drawImage(im,cx-r,cy-ch/2,cw,ch);ctx.restore()}
   else{ctx.save();ctx.globalAlpha=.75*edgeFade;
    ctx.fillStyle='rgba(255,255,255,.75)';ctx.beginPath();
    ctx.ellipse(cx,cy,r,r*.3,0,0,7);ctx.fill();ctx.restore()}}}
 // hills to the north/west/east, open sea to the south: silhouette by bearing
 ctx.fillStyle=_tripMix('#8fb8a8','#14283a');ctx.beginPath();ctx.moveTo(0,horizon);
 for(let sx=0;sx<=W;sx+=16){
  const b=look+Math.atan((sx-W/2)/focal);
  const south=Math.max(0,Math.cos(b)); // 1 facing the sea: no hills
  const hgt=(1-south)*(16+22*Math.abs(Math.sin(b*2.3+1.2)));
  ctx.lineTo(sx,horizon-hgt)}
 ctx.lineTo(W,horizon);ctx.closePath();ctx.fill();
 // ---- ground base, sea, beach ----
 ctx.fillStyle=_tripMix('#93b39b','#16241f');
 ctx.fillRect(0,Math.max(0,horizon),W,H);
 groundQuad(-190,84,190,250,greyMix('#1b8ab8','#3d6a80'),175); // sea
 groundTex(-190,84,190,250,'assets/sprites/tex-sea.webp?v=68',.84*(1-nightF*.5)*(1-wf*.3),42);
 groundQuad(-190,76,190,84.5,greyMix('#e6d3a8','#b09a76')); // beach
 groundTex(-190,76,190,84.5,'assets/sprites/tex-sand.webp?v=68',.82*(1-nightF*.45),22);
 // wet sand band + foam line where waves reach
 groundQuad(-190,82.6,190,84.6,'rgba(190,170,135,.55)',120);
 ctx.strokeStyle='rgba(255,255,255,'+(.5-wf*.2)+')';ctx.lineWidth=2;
 for(let i=0;i<26;i++){const gx=-120+i*9.5+Math.sin(t*.8+i)*1.6;
  const p=proj(gx,0,84.3+Math.sin(t*1.1+i*1.7)*.5);
  if(p&&p[1]<H){ctx.beginPath();
   ctx.moveTo(p[0]-p[2]*2.2,p[1]);ctx.lineTo(p[0]+p[2]*2.2,p[1]);ctx.stroke()}}
 // sea sparkle (deterministic points drifting with time)
 ctx.lineWidth=1.4;
 for(let i=0;i<(window.__perfLevel>=2?34:70);i++){
  const gx=-150+_tripHash(i*3+1)*300,gz=86+_tripHash(i*3+2)*130;
  const p=proj(gx+Math.sin(t*.7+i)*1.2,0,gz);
  if(!p||p[1]>H)continue;
  ctx.strokeStyle='rgba(255,255,255,'+
   Math.max(.03,.14+.3*Math.min(1,p[2]/26)-.12*nightF-wf*.16)+')';
  ctx.beginPath();ctx.moveTo(p[0]-p[2]*.7,p[1]);ctx.lineTo(p[0]+p[2]*.7,p[1]);ctx.stroke()}
 // rolling wave bands toward the shore
 ctx.lineWidth=1.8;
 for(let i=0;i<9;i++){const wz=88+i*13+Math.sin(t*.7+i)*1.4;
  ctx.strokeStyle='rgba(255,255,255,'+(.10+.05*Math.sin(t*1.2+i)-wf*.03)+')';
  ctx.beginPath();let started=false;
  for(let gx=-140;gx<=140;gx+=14){
   const p=proj(gx,0,wz+Math.sin(gx*.05+t)*1.1);
   if(!p){started=false;continue}
   if(!started){ctx.moveTo(p[0],p[1]);started=true}
   else ctx.lineTo(p[0],p[1])}
  ctx.stroke()}
 // sea colour deepens offshore; sun glitter path on the water
 for(let i=0;i<5;i++)
  groundQuad(-190,92+i*26,190,118+i*26,
   'rgba(6,60,110,'+(.10+i*.07)+')',175);
 if(nightF<.6&&wf<.7){const gp=proj(trip.x+Math.sin(2.2)*60,0,trip.z+Math.cos(2.2)*60);
  if(gp)for(let i=0;i<26;i++){
   const gy2=horizon+8+i*(H-horizon)/30;
   ctx.strokeStyle='rgba(255,244,200,'+(.30-i*.009)*(1-wf)+')';
   ctx.lineWidth=2;ctx.beginPath();
   const gw2=8+i*4.4+Math.sin(t*2.4+i*1.7)*7;
   ctx.moveTo(gp[0]-gw2,gy2);ctx.lineTo(gp[0]+gw2,gy2);ctx.stroke()}}
 // (Sea texture lives on the sea ground quad only. A screen-space
 // strip layer used to paint water across the road/bonnet in town.)
 // ---- parking lots, sidewalks, roads (the whole grid) ----
 const asphalt=greyMix('#454c54','#2e343a'),pave=greyMix('#c9cdd0','#8b939a');
 groundQuad(TRIP_AQ_PARK.x0,TRIP_AQ_PARK.z0,TRIP_AQ_PARK.x1,TRIP_AQ_PARK.z1,_tripMix('#5c646c','#2a2f36'));
 groundQuad(TRIP_COAST_PARK.x0,TRIP_COAST_PARK.z0,TRIP_COAST_PARK.x1,TRIP_COAST_PARK.z1,_tripMix('#5c646c','#2a2f36'));
 for(const rx0 of TRIP_ROADS_X){
  groundQuad(rx0-5.7,-80,rx0+5.7,74,pave,88);
  groundQuad(rx0-4.3,-80,rx0+4.3,74,asphalt)}
 for(const rz0 of TRIP_ROADS_Z){
  groundQuad(-66,rz0-5.7,66,rz0+5.7,pave,88);
  groundQuad(-66,rz0-4.3,66,rz0+4.3,asphalt)}
 for(const rx0 of TRIP_ROADS_X)
  groundTex(rx0-4.3,-80,rx0+4.3,74,'assets/sprites/tex-asphalt.webp?v=68',.74*(1-nightF*.35),24);
 for(const rz0 of TRIP_ROADS_Z)
  groundTex(-66,rz0-4.3,66,rz0+4.3,'assets/sprites/tex-asphalt.webp?v=68',.74*(1-nightF*.35),24);
 // parking bay lines + P markers
 ctx.strokeStyle='rgba(255,255,255,.65)';ctx.lineWidth=1.6;
 [TRIP_AQ_PARK,TRIP_COAST_PARK].forEach(r=>{
  for(let x=r.x0+3;x<r.x1-2;x+=5){
   const a=proj(x,0,r.z0+2),b=proj(x,0,r.z0+7);
   if(a&&b){ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke()}}});
 // centre dashes
 ctx.fillStyle='rgba(255,255,255,.8)';
 for(const rx0 of TRIP_ROADS_X)for(let z=-76;z<72;z+=7){
  if(Math.hypot(rx0-trip.x,z-trip.z)>72)continue;
  poly3([[rx0-.14,0,z],[rx0+.14,0,z],[rx0+.14,0,z+3],[rx0-.14,0,z+3]],
   'rgba(255,255,255,.75)')}
 for(const rz0 of TRIP_ROADS_Z)for(let x=-63;x<63;x+=7){
  if(Math.hypot(x-trip.x,rz0-trip.z)>72)continue;
  poly3([[x,0,rz0-.14],[x+3,0,rz0-.14],[x+3,0,rz0+.14],[x,0,rz0+.14]],
   'rgba(255,255,255,.75)')}
 // solid edge lines define the carriageway like a real street
 ctx.fillStyle='rgba(255,255,255,.55)';
 for(const rx0 of TRIP_ROADS_X)for(const sd of[-1,1])
  groundQuad(rx0+sd*4.05-.09,-80,rx0+sd*4.05+.09,74,'rgba(255,255,255,.5)',80);
 for(const rz0 of TRIP_ROADS_Z)for(const sd of[-1,1])
  groundQuad(-66,rz0+sd*4.05-.09,66,rz0+sd*4.05+.09,'rgba(255,255,255,.5)',80);
 // crosswalks at intersections + asphalt grain + wet-road sheen
 ctx.fillStyle='rgba(255,255,255,'+(.72-wf*.25)+')';
 for(const rx0 of TRIP_ROADS_X)for(const rz0 of TRIP_ROADS_Z){
  if(Math.hypot(rx0-trip.x,rz0-trip.z)>64)continue;
  for(let i=-2;i<=2;i++){
   poly3([[rx0+i*1.7-.55,0,rz0+5.9],[rx0+i*1.7+.55,0,rz0+5.9],
    [rx0+i*1.7+.55,0,rz0+8.1],[rx0+i*1.7-.55,0,rz0+8.1]],
    'rgba(255,255,255,'+(.66-wf*.22)+')');
   poly3([[rx0+5.9,0,rz0+i*1.7-.55],[rx0+8.1,0,rz0+i*1.7-.55],
    [rx0+8.1,0,rz0+i*1.7+.55],[rx0+5.9,0,rz0+i*1.7+.55]],
    'rgba(255,255,255,'+(.66-wf*.22)+')')}}
 for(let i=0;i<(window.__perfLevel>=2?56:130);i++){
  const gx=-64+_tripHash(i*13+1)*128,gz=-76+_tripHash(i*13+2)*148;
  if(!tripDrivable(gx,gz))continue;
  const p=proj(gx,0,gz);if(!p||p[3]>60||p[1]>H)continue;
  ctx.fillStyle=i%3?'rgba(255,255,255,.10)':'rgba(0,0,0,.16)';
  ctx.fillRect(p[0],p[1],Math.max(1,p[2]*.16),Math.max(1,p[2]*.07))}
 if(wf>.3){ // lamp / sign reflections smeared on wet asphalt
  ctx.save();ctx.globalAlpha=(wf-.3)*.5;
  for(const rx0 of TRIP_ROADS_X)for(let z=-64;z<=64;z+=17){
   const p=proj(rx0+(z%34===0?4.4:-4.4),0,z+4);
   if(!p||p[3]>55)continue;
   const rg2=ctx.createLinearGradient(0,p[1],0,p[1]+p[2]*3.2);
   rg2.addColorStop(0,nightF>.3?'rgba(255,220,150,.8)':'rgba(210,230,245,.7)');
   rg2.addColorStop(1,'rgba(210,230,245,0)');
   ctx.fillStyle=rg2;
   ctx.fillRect(p[0]-p[2]*.32,p[1],p[2]*.64,p[2]*3.2)}
  ctx.restore()}
 // pier deck + posts
 groundQuad(TRIP_PIER.x0,TRIP_PIER.z0,TRIP_PIER.x1,TRIP_PIER.z1,
  _tripMix('#a9825c','#3a2c1c'));
 groundTex(TRIP_PIER.x0,TRIP_PIER.z0,TRIP_PIER.x1,TRIP_PIER.z1,
  'assets/sprites/tex-sand.webp?v=68',.35,9);
 for(let z=TRIP_PIER.z0+2;z<TRIP_PIER.z1;z+=5)
  [TRIP_PIER.x0+.3,TRIP_PIER.x1-.3].forEach(px=>{
   const a=proj(px,0,z),b=proj(px,-1.2,z);
   if(a&&b){ctx.strokeStyle='#5a4630';ctx.lineWidth=Math.max(1.4,a[2]*.16);
    ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke()}});
 // ---- collect standing objects, draw far -> near ----
 const items=[];
 const addItem=(x,z,fn)=>{const d=Math.hypot(x-trip.x,z-trip.z);
  if(d>=132)return;
  if(d>26&&(x-trip.x)*fx+(z-trip.z)*fz<-30)return; // behind, out of view
  items.push({d,fn})};
 const box=(x0,x1,h,z0,z1,cols,y0)=>{
  y0=y0||0;
  const faces=[
   {n:[0,1],pts:[[x0,y0,z1],[x1,y0,z1],[x1,h,z1],[x0,h,z1]],c:cols[0]},
   {n:[0,-1],pts:[[x1,y0,z0],[x0,y0,z0],[x0,h,z0],[x1,h,z0]],c:cols[1]},
   {n:[1,0],pts:[[x1,y0,z1],[x1,y0,z0],[x1,h,z0],[x1,h,z1]],c:cols[2]},
   {n:[-1,0],pts:[[x0,y0,z0],[x0,y0,z1],[x0,h,z1],[x0,h,z0]],c:cols[2]}];
  const cx=(x0+x1)/2,cz=(z0+z1)/2;
  faces.forEach(f=>{
   if((trip.x-cx)*f.n[0]+(trip.z-cz)*f.n[1]<=0)return;
   poly3(f.pts,f.c,'rgba(20,30,40,.18)',1)});
  poly3([[x0,h,z0],[x1,h,z0],[x1,h,z1],[x0,h,z1]],cols[3]||cols[0])};
 const windows=(x0,x1,h,z0,z1,seed)=>{
  // lit window grid on the two faces toward the camera, near only
  const cx=(x0+x1)/2,cz=(z0+z1)/2;
  if(Math.hypot(cx-trip.x,cz-trip.z)>78)return;
  const floors=Math.min(4,Math.max(1,Math.floor(h/3.1)));
  const face=(fixed,vertical,from,to)=>{
   // generated photorealistic facade texture under the window grid
   const fpts=vertical
    ?[[fixed,0,from],[fixed,0,to],[fixed,h,to],[fixed,h,from]]
    :[[from,0,fixed],[to,0,fixed],[to,h,fixed],[from,h,fixed]];
   const faceW=Math.abs(to-from);
   polyTex(fpts,'assets/sprites/tex-facade-'+(Math.abs(seed)%4)+'.webp?v=68',
    .97*(1-nightF*.42)*(1-wf*.18),
    clamp(Math.round(faceW/8),1,2),clamp(Math.round(h/9),1,3));
   if(nightF<=.3)return;
   for(let fl=0;fl<floors;fl++)for(let i=0;i<3;i++){
    const u0=from+(to-from)*(.12+i*.28),u1=from+(to-from)*(.30+i*.28);
    const y0=1.1+fl*3.1,y1=y0+1.5;if(y1>h-.4)continue;
    const lit=_tripHash(seed+fl*7+i*13)>.35;
    const col=nightF>.35&&lit?'rgba(255,214,140,.95)':_tripMix('#8fb6c9','#141c26');
    if(vertical)poly3([[fixed,y0,u0],[fixed,y0,u1],[fixed,y1,u1],[fixed,y1,u0]],col);
    else poly3([[u0,y0,fixed],[u1,y0,fixed],[u1,y1,fixed],[u0,y1,fixed]],col)}};
  // both faces the camera can see get the facade (corner buildings
  // used to show one textured wall and one huge blank wall)
  if(trip.z>cz)face(z1,false,x0,x1);else face(z0,false,x0,x1);
  if(trip.x>cx)face(x1,true,z0,z1);else face(x0,true,z0,z1);
  // floor slab lines + balcony rails break up the flat facade
  for(let fl=1;fl<floors;fl++){const y=fl*3.1;
   poly3([[x0,y,z1+.02],[x1,y,z1+.02],[x1,y+.16,z1+.02],[x0,y+.16,z1+.02]],
    'rgba(60,70,80,.28)');
   poly3([[x1+.02,y,z0],[x1+.02,y,z1],[x1+.02,y+.16,z1],[x1+.02,y+.16,z0]],
    'rgba(60,70,80,.28)')}};
 const sign=(x,y,z,text,scale)=>{
  const p=proj(x,y,z);if(!p||p[3]>85)return;
  const fs=clamp(p[2]*(scale||1.05),8,21);
  ctx.save();ctx.textAlign='center';ctx.font='700 '+fs+'px sans-serif';
  const tw=ctx.measureText(text).width+fs*.9;
  ctx.fillStyle=_tripMix('#0d4a6e','#07293e');
  rr(p[0]-tw/2,p[1]-fs*.78,tw,fs*1.42,fs*.3);ctx.fill();
  ctx.strokeStyle='rgba(232,207,150,.85)';ctx.lineWidth=1.2;ctx.stroke();
  ctx.fillStyle='#fdf6e3';ctx.fillText(text,p[0],p[1]+fs*.34);ctx.restore()};
 // town blocks: buildings between the roads, enterable shops marked
 const cols=['#e8dcc8','#d8e4ea','#f2e2d2','#dce8d8','#ead8e0','#e2e8f2'];
 TRIP_BUILDINGS.forEach(b=>{
  const {x0,z0,w,d,h,seed}=b;
  const c=cols[Math.floor(_tripHash(seed+3)*cols.length)];
  const shop=TRIP_SHOPS.find(s=>s.b===b);
  addItem(x0+w/2,z0+d/2,()=>{
   // soft contact shadow + sun-side falloff keep it from looking flat
   poly3([[x0-.6,0,z0+d+.6],[x0+w+1.8,0,z0+d+.6],
    [x0+w+3.4,0,z0+d+2.6],[x0+.8,0,z0+d+2.6]],
    'rgba(10,25,35,'+(.20-nightF*.08-wf*.07)+')');
   box(x0,x0+w,h,z0,z0+d,[greyMix(c,'#a8a29a'),greyMix(c,'#8f8a82'),
    greyMix(c,'#9b968e'),greyMix('#7d6a52','#5c554c')]);
   // parapet cap + ground-floor band
   box(x0-.18,x0+w+.18,h+.35,z0-.18,z0+d+.18,
    [greyMix('#6e6257','#55504a'),greyMix('#5d5349','#4a453f'),
     greyMix('#655a4f','#504a44'),greyMix('#8a7a66','#665e54')],h-.05);
   windows(x0,x0+w,h,z0,z0+d,seed);
   if(shop){ // door, glass, awning and sign on the road-facing side
    const fx=shop.faceX,dir=shop.side==='E'?1:-1,cz=z0+d/2;
    poly3([[fx+.03*dir,0,cz-1.5],[fx+.03*dir,0,cz+1.5],
     [fx+.03*dir,2.7,cz+1.5],[fx+.03*dir,2.7,cz-1.5]],
     nightF>.3?'rgba(255,214,140,.92)':greyMix('#9fc6d8','#7d929e'));
    poly3([[fx+.05*dir,0,cz-.55],[fx+.05*dir,0,cz+.55],
     [fx+.05*dir,2.3,cz+.55],[fx+.05*dir,2.3,cz-.55]],
     greyMix('#4a3a2a','#33291e'));
    poly3([[fx,2.85,cz-1.9],[fx+dir*1.5,2.55,cz-1.9],
     [fx+dir*1.5,2.55,cz+1.9],[fx,2.85,cz+1.9]],
     greyMix(shop.accent||'#1b6e9e','#175a80'));
    if(nightF>.25){const gp=proj(fx+dir*1.2,2.2,cz);
     if(gp)drawGlow(gp[0],gp[1],42,.75*nightF)}
    sign(fx+dir*.25,3.6,cz,shop.name,1.0)}})});
 // landmarks: aquarium + hotel (north), harbour booth (south)
 addItem(0,-92,()=>{box(-17,17,15,-102,-83,
   [_tripMix('#bfe0ee','#1c3040'),_tripMix('#a8c8d8','#16242f'),
    _tripMix('#b4d4e4','#1a2c3a'),_tripMix('#0d6e8c','#0a3444')]);
  windows(-17,17,15,-102,-83,99);sign(0,12.4,-82.7,'うみかぜ水族館',1.7)});
 addItem(-34,-92,()=>{box(-46,-22,21,-101,-84,
   [_tripMix('#e8e2d2','#33302a'),_tripMix('#d8d2c2','#2a2822'),
    _tripMix('#e0dacb','#2e2c26'),_tripMix('#0d6e8c','#0a3444')]);
  windows(-46,-22,21,-101,-84,77);sign(-34,17.5,-83.7,'うみかぜホテル',1.45)});
 addItem(-8,74,()=>{box(-13,-3,3.6,71,77,
   [_tripMix('#e8dcc8','#33302a'),_tripMix('#dccdb2','#2a241c'),
    _tripMix('#e2d4ba','#2e2a22'),_tripMix('#0d6e8c','#0a3444')]);
  sign(-8,3.1,77.2,'船着き場',1.05)});
 // islands with a lighthouse
 TRIP_ISLANDS.forEach(([ix,iz,ir],i)=>addItem(ix,iz,()=>{
  const p=proj(ix,0,iz);if(!p)return;
  ctx.fillStyle=_tripMix('#6a8a7d','#14242f');ctx.beginPath();
  ctx.ellipse(p[0],p[1],ir*p[2],ir*p[2]*.20,0,Math.PI,0);ctx.fill();
  if(i===1){const top=proj(ix,9,iz);
   if(top){ctx.fillStyle=_tripMix('#f2ece0','#3c424a');
    ctx.fillRect(top[0]-p[2]*.5,top[1],p[2],p[1]-top[1]);
    ctx.fillStyle='#c94a4a';
    ctx.fillRect(top[0]-p[2]*.5,top[1]+(p[1]-top[1])*.35,p[2],(p[1]-top[1])*.16);
    if(nightF>.25)drawGlow(top[0],top[1],46,.9*nightF)}}}) );
 // trees + streetlights along every road
 const tree=(x,z,seed)=>{const q=proj(x,0,z);if(!q||q[3]>95)return;
  ctx.fillStyle='rgba(0,0,0,.24)';ctx.beginPath();
  ctx.ellipse(q[0]+q[2]*.4,q[1]+2,1.5*q[2],.3*q[2],0,0,7);ctx.fill();
  const palm=z>66||_tripHash(seed)>.78;
  if(!spriteBill(palm?'assets/sprites/tree-palm.webp?v=68'
    :'assets/sprites/tree-street.webp?v=68',x,z,palm?3.4:4.6,
    _tripHash(seed+9)>.5,.99-nightF*.3)){
   ctx.fillStyle=_tripMix('#3e7d4f','#12261a');ctx.beginPath();
   ctx.arc(q[0],q[1]-3.4*q[2],1.6*q[2],0,7);ctx.fill()}};
 const lamp=(x,z)=>{const q=proj(x,0,z);if(!q||q[3]>95)return;
  const top=proj(x,5.2,z);
  if(nightF>.15&&top)drawGlow(top[0],top[1],Math.max(8,2.4*q[2]),.85*nightF);
  spriteBill('assets/sprites/street-lamp.webp?v=68',x,z,1.55,false,.99-nightF*.15)};
 for(const rx0 of TRIP_ROADS_X)for(let z=-72;z<=70;z+=17){
  const sd=((z/17)%2===0)?1:-1;
  addItem(rx0+sd*6.6,z,()=>tree(rx0+sd*6.6,z,rx0+z));
  addItem(rx0-sd*6.2,z+8,()=>lamp(rx0-sd*6.2,z+8))}
 for(const rz0 of TRIP_ROADS_Z)for(let x=-58;x<=58;x+=19){
  const sd=((x/19)%2===0)?1:-1;
  addItem(x,rz0+sd*6.6,()=>tree(x,rz0+sd*6.6,x+rz0))}
 // traffic lights at a few intersections
 [[0,-10],[0,20],[30,20],[-30,-10],[0,50]].forEach(([tx,tz],i)=>
  addItem(tx+5.6,tz+5.6,()=>{
   const p=proj(tx+5.6,0,tz+5.6),top=proj(tx+5.6,5.6,tz+5.6);
   if(!p||!top||p[3]>95)return;const s=p[2];
   ctx.strokeStyle='#4a565e';ctx.lineWidth=Math.max(1.2,.15*s);
   ctx.beginPath();ctx.moveTo(p[0],p[1]);ctx.lineTo(top[0],top[1]);ctx.stroke();
   const bw=Math.max(5,.42*s),bh=bw*2.6;
   ctx.fillStyle='#22262c';rr(top[0]-bw/2,top[1]-bh,bw,bh,2);ctx.fill();
   const cyc=Math.floor(t/4+i)%3;
   ['#e85a4a','#f2b83a','#39d98a'].forEach((c,k)=>{
    ctx.fillStyle=k===cyc?c:'rgba(255,255,255,.16)';ctx.beginPath();
    ctx.arc(top[0],top[1]-bh+bh*(.2+k*.3),bw*.30,0,7);ctx.fill()})}));
 // road signs (fictional, generic)
 [[5.8,44,'海岸・港 →'],[5.8,-58,'← 水族館・ホテル'],[-24.2,63,'港・駐車場 →'],
  [24.2,-34,'← 海岸']].forEach(([sx,sz,txt])=>
  addItem(sx,sz,()=>{const p=proj(sx,0,sz),top=proj(sx,3.1,sz);
   if(!p||!top)return;
   ctx.strokeStyle='#5a6a72';ctx.lineWidth=Math.max(1.2,.14*p[2]);
   ctx.beginPath();ctx.moveTo(p[0],p[1]);ctx.lineTo(top[0],top[1]);ctx.stroke();
   sign(sx,3.35,sz,txt,.95)}));
 // parked + moving ordinary cars (billboards at real size)
 const carBill=(x,z,heading,col,dmg,shakeT)=>{
  const q=proj(x,0,z);if(!q||q[3]>125)return;const sc=q[2];
  let rel=heading-look;while(rel>Math.PI)rel-=Math.PI*2;
  while(rel<-Math.PI)rel+=Math.PI*2;
  const sideCol={'#7fa8c9':'blue','#c9c9c9':'silver','#e2e2e2':'white',
   '#c98a7f':'red','#a8b8a0':'white','#8a9ab0':'silver'}[col]||'white';
  let src,wm,flip=false;
  if(Math.cos(rel)>.55){src='assets/sprites/car-blue-rear.webp?v=68';wm=1.9}
  else if(Math.cos(rel)<-.55){src='assets/sprites/car-blue-front.webp?v=68';wm=1.9}
  else{src='assets/sprites/car-'+sideCol+'-side.webp?v=68';wm=4.35;flip=Math.sin(rel)>0}
  ctx.fillStyle='rgba(0,0,0,.30)';ctx.beginPath();
  ctx.ellipse(q[0],q[1]+2,wm*.52*sc,.16*sc,0,0,7);ctx.fill();
  const shX=(shakeT||0)>0?Math.sin(t*64+x)*3*shakeT:0;
  ctx.save();ctx.translate(shX,0);
  const carFilter=wm>3?null:sideCol==='red'?'hue-rotate(148deg) saturate(1.15)'
   :sideCol==='white'?'saturate(.12) brightness(1.55)'
   :sideCol==='silver'?'saturate(.18) brightness(1.28)':null;
  if(!spriteBill(src,x,z,wm,flip,.99-nightF*.18,0,carFilter)){
   ctx.fillStyle=_tripMix(col,'#2a323c');
   rr(q[0]-wm*sc/2,q[1]-1.45*sc,wm*sc,1.45*sc,6);ctx.fill()}
  if(nightF>.3&&Math.cos(rel)<-.55)drawGlow(q[0],q[1]-.62*sc,1.5*sc,.65);
  if(dmg>0){ // dents, scratches, a bent panel; smoke when badly hit
   const cw2=wm*sc,ch2=cw2*(wm>3?.40:.72),cy2=q[1]-ch2*.52;
   for(let i=0;i<dmg;i++){
    const dx2=q[0]+(i-(dmg-1)/2)*cw2*.24,dy2=cy2+((i%2)*ch2*.16);
    const dg2=ctx.createRadialGradient(dx2,dy2,1,dx2,dy2,cw2*.17);
    dg2.addColorStop(0,'rgba(18,22,28,.78)');
    dg2.addColorStop(.65,'rgba(40,46,54,.42)');
    dg2.addColorStop(1,'rgba(40,46,54,0)');
    ctx.fillStyle=dg2;ctx.beginPath();
    ctx.ellipse(dx2,dy2,cw2*.17,ch2*.30,.4,0,7);ctx.fill();
    ctx.strokeStyle='rgba(235,240,245,.75)';
    ctx.lineWidth=Math.max(1,sc*.035);
    for(let k=0;k<3;k++){ctx.beginPath();
     ctx.moveTo(dx2-cw2*.11,dy2-ch2*.10+k*ch2*.09);
     ctx.lineTo(dx2+cw2*.10,dy2-ch2*.02+k*ch2*.09);ctx.stroke()}}
   if(dmg>=2)for(let i=0;i<4;i++){ // thin smoke from the bonnet
    const u=((t*.55+i*.27)%1);
    ctx.fillStyle='rgba(120,128,136,'+(.34*(1-u))+')';
    ctx.beginPath();
    ctx.arc(q[0]+cw2*.18+Math.sin(t*3+i)*4,q[1]-ch2-u*ch2*.85,
     ch2*(.10+u*.20),0,7);ctx.fill()}
   if(Math.floor(t*2.4)%2===0){ // hazard blinkers after a crash
    ctx.fillStyle='rgba(255,170,40,.95)';
    [-1,1].forEach(sd=>{ctx.beginPath();
     ctx.arc(q[0]+sd*cw2*.44,q[1]-ch2*.30,Math.max(2,sc*.09),0,7);
     ctx.fill()})}}
  ctx.restore()};
 for(const pc of TRIP_PARKED_CARS)
  addItem(pc.x,pc.z,()=>carBill(pc.x,pc.z,pc.heading,pc.col,pc.dmg,pc.shakeT));
 for(const n of trip.npc||[])
  addItem(n.x,n.z,()=>carBill(n.x,n.z,n.heading,n.col,n.dmg,n.shakeT));
 // your parked car (seen while walking the shore)
 if(trip.phase==='shore'&&trip.carPos)
  addItem(trip.carPos.x,trip.carPos.z,
   ()=>carBill(trip.carPos.x,trip.carPos.z,trip.carPos.heading,'#7fa8c9'));
 // the boat at its mooring (seen from shore / car)
 if(trip.phase!=='boat'){const bp2=trip.boatPos||TRIP_DOCK;
  addItem(bp2.x,bp2.z,()=>{
  const bobY=Math.sin(t*1.6)*.10;
  const q=proj(bp2.x,0,bp2.z);if(!q)return;const sc=q[2];
  let rel=(bp2.heading||0)-look;while(rel>Math.PI)rel-=Math.PI*2;
  while(rel<-Math.PI)rel+=Math.PI*2;
  let src,wm,flip=false;
  if(Math.cos(rel)>.55){src='assets/sprites/boat-rear.webp?v=68';wm=3.6}
  else if(Math.cos(rel)<-.55){src='assets/sprites/boat-front.webp?v=68';wm=3.8}
  else{src='assets/sprites/boat-side.webp?v=68';wm=8.8;flip=Math.sin(rel)>0}
  ctx.fillStyle='rgba(255,255,255,.38)';ctx.beginPath();
  ctx.ellipse(q[0],q[1]+.28*sc,wm*.52*sc,.42*sc,0,0,7);ctx.fill();
  spriteBill(src,bp2.x,bp2.z,wm,flip,.99-nightF*.18,bobY-.25);
  ctx.strokeStyle='rgba(255,255,255,.55)';ctx.lineWidth=Math.max(1.2,.09*sc);
  ctx.beginPath();ctx.moveTo(q[0]-wm*.44*sc,q[1]+.5*sc);
  ctx.quadraticCurveTo(q[0],q[1]+.8*sc,q[0]+wm*.44*sc,q[1]+.5*sc);ctx.stroke();
  sign(bp2.x,3.4,bp2.z-2,'うみかぜ丸',.8)})}
 // people you meet on the street and the sand (real height, with shadow)
 if(window.drawPersonSprite)for(const p of trip.people||[]){
  addItem(p.x,p.z,()=>{
   const gp=proj(p.x,0,p.z);if(!gp||gp[3]>95)return;
   const hPx=1.66*gp[2];
   const leaping=(p.dodgeT||0)>.25;
   const bob=leaping?Math.sin((.85-p.dodgeT)/.85*Math.PI)*hPx*.16
    :Math.abs(Math.sin(t*4.4+p.ph))*hPx*.02;
   const fallK=(p.fallT||0)>0
    ?Math.sin(clamp((1.7-p.fallT)/1.7,0,1)*Math.PI)*1.18:0;
   ctx.fillStyle='rgba(10,25,35,'+(.28-nightF*.1)+')';ctx.beginPath();
   ctx.ellipse(gp[0]+hPx*.12,gp[1]+2,hPx*.20,hPx*.045,0,0,7);ctx.fill();
   let rel=p.heading-look;while(rel>Math.PI)rel-=Math.PI*2;
   while(rel<-Math.PI)rel+=Math.PI*2;
   const back=Math.cos(rel)>.35;
   drawPersonSprite(back?'visitor-back-'+(p.spr%8):'visitor-'+(p.spr%8),
    gp[0],gp[1]-bob,hPx,Math.sin(rel)<0,.97,{rot:fallK});
   if((gp[3]<7&&trip.phase==='shore')||
    ((p.dodgeT||0)>0||(p.fallT||0)>0)&&gp[3]<26){ // a word when you pass close
    ctx.save();ctx.textAlign='center';ctx.font='600 12px sans-serif';
    const phrase=(p.dodgeT||0)>0||(p.fallT||0)>0?p.phrase
     :weather.kind==='rain'?'雨だね。気をつけて'
     :S.night?(p.beach?'夜の海、静かだね':'街の明かりがきれい')
     :p.phrase;
    const tw2=ctx.measureText(phrase).width+18;
    ctx.fillStyle='rgba(8,28,44,.78)';
    rr(gp[0]-tw2/2,gp[1]-hPx-34,tw2,24,12);ctx.fill();
    ctx.fillStyle='#fdf6e3';ctx.fillText(phrase,gp[0],gp[1]-hPx-18);
    ctx.restore()}})}
 // beach umbrellas + towels
 [[-26,79],[-8,80.5],[20,79.4],[34,80.8]]
 .forEach(([ux,uz])=>addItem(ux,uz,()=>{
  const q=proj(ux,0,uz);if(!q)return;const sc=q[2];
  ctx.fillStyle='rgba(10,25,35,.22)';ctx.beginPath();
  ctx.ellipse(q[0]+sc*.7,q[1]+2,1.7*sc,.34*sc,0,0,7);ctx.fill();
  spriteBill('assets/sprites/beach-parasol.webp?v=68',ux,uz,3.6,false,.99-nightF*.25);
  poly3([[ux-1,0,uz+1.2],[ux+1,0,uz+1.2],[ux+1,0,uz+2.6],[ux-1,0,uz+2.6]],
   greyMix('#f2e8d8','#b8b0a0'))}));
 // town event: stalls, bunting, lanterns; fireworks over the sea at night
 if(trip.event){const ev=trip.event;
  addItem(ev.x,ev.z,()=>{
   for(let i=-1;i<=1;i++){const sx=ev.x+i*5.2,sz=ev.z;
    box(sx-1.9,sx+1.9,2.3,sz-1.1,sz+1.1,
     [greyMix('#e8dcc8','#a8a29a'),greyMix('#d8ccb8','#98928a'),
      greyMix('#e0d4c0','#a09a92'),greyMix('#c94a4a','#8a4a4a')]);
    poly3([[sx-2.3,2.3,sz-1.5],[sx+2.3,2.3,sz-1.5],
     [sx+2.3,2.95,sz],[sx-2.3,2.95,sz]],greyMix('#1b6e9e','#175a80'));
    poly3([[sx-2.3,2.3,sz+1.5],[sx+2.3,2.3,sz+1.5],
     [sx+2.3,2.95,sz],[sx-2.3,2.95,sz]],greyMix('#e85a6a','#9e4a52'))}
   const a=proj(ev.x-8,4.4,ev.z),b=proj(ev.x+8,4.4,ev.z);
   if(a&&b){ctx.strokeStyle='rgba(60,50,40,.8)';ctx.lineWidth=1.6;
    ctx.beginPath();ctx.moveTo(a[0],a[1]);
    ctx.quadraticCurveTo((a[0]+b[0])/2,Math.max(a[1],b[1])+26,b[0],b[1]);ctx.stroke();
    const cols2=['#e85a6a','#f2b83a','#5cb85c','#4a90d9','#f2e8d8'];
    for(let i=0;i<11;i++){const u=i/10;
     const x=a[0]+(b[0]-a[0])*u,
      y=a[1]+(b[1]-a[1])*u+Math.sin(u*Math.PI)*26;
     ctx.fillStyle=cols2[i%5];ctx.beginPath();
     ctx.moveTo(x-7,y);ctx.lineTo(x+7,y);ctx.lineTo(x,y+15);
     ctx.closePath();ctx.fill();
     if(nightF>.25)drawGlow(x,y+8,20,.7*nightF)}}
   if(window.drawPersonSprite)for(let i=0;i<5;i++){
    const gx2=ev.x-6+i*3,gz2=ev.z+4.2+(i%2)*1.1;
    const gp2=proj(gx2,0,gz2);if(!gp2||gp2[3]>80)continue;
    ctx.fillStyle='rgba(10,25,35,.24)';ctx.beginPath();
    ctx.ellipse(gp2[0],gp2[1]+2,gp2[2]*.34,gp2[2]*.08,0,0,7);ctx.fill();
    drawPersonSprite('visitor-back-'+(i%8),gp2[0],
     gp2[1]-Math.abs(Math.sin(t*3.4+i*1.7))*gp2[2]*.03,
     1.66*gp2[2],i%2===0,.97)}
   sign(ev.x,5.1,ev.z,ev.name,1.05)})}
 if(nightF>.55&&wf<.5){ // occasional fireworks over the harbour
  const cyc=(t%26)/26;
  if(cyc<.16){const fx2=W*.68,fy2=horizon-H*.34,fr=cyc/.16;
   const cols3=['#ffd97a','#ff8ab0','#8ad4ff','#b0ffb0'];
   for(let i=0;i<26;i++){const ang=i/26*Math.PI*2;
    const rr2=fr*Math.min(W,H)*.20;
    ctx.fillStyle=cols3[i%4];ctx.globalAlpha=(1-fr)*.95;
    ctx.beginPath();
    ctx.arc(fx2+Math.cos(ang)*rr2,fy2+Math.sin(ang)*rr2+fr*fr*36,2.4,0,7);
    ctx.fill()}ctx.globalAlpha=1}}
 items.sort((a,b)=>b.d-a.d).forEach(it=>it.fn());
 // ---- fish: occasional, real size, under the surface, no labels ----
 if(window.drawPersonSprite){
  const sorted=[...(trip.fish||[])].sort((a,b)=>
   Math.hypot(b.x-trip.x,b.z-trip.z)-Math.hypot(a.x-trip.x,a.z-trip.z));
  for(const f of sorted){
   const p=proj(f.x,-f.depth,f.z);if(!p)continue;
   const dist=p[3];
   const wPx=Math.min(120,f.len*p[2]);       // real length at this distance
   const hPx=Math.max(5,Math.min(64,wPx*f.hr*1.9));
   const alpha=clamp(.92-dist/85,.30,.88);
   ctx.save();ctx.globalAlpha=alpha*.55;      // soft shadow under it
   ctx.fillStyle='rgba(8,45,70,.5)';ctx.beginPath();
   ctx.ellipse(p[0],p[1]+hPx*.55,wPx*.52,Math.max(2,hPx*.16),0,0,7);ctx.fill();
   ctx.restore();
   let rel=f.heading-look;while(rel>Math.PI)rel-=Math.PI*2;
   while(rel<-Math.PI)rel+=Math.PI*2;
   const flip=Math.sin(rel)<0;
   drawPersonSprite(f.id,p[0],p[1]+hPx/2,hPx,flip,alpha,
    {rot:Math.sin(t*2.1+f.ph)*.04});
   // faint ripple where it nears the surface
   if(f.depth<.85){ctx.strokeStyle='rgba(255,255,255,.35)';ctx.lineWidth=1.4;
    ctx.beginPath();ctx.ellipse(p[0],p[1]-hPx*.4,wPx*.4,Math.max(2,hPx*.14),0,0,7);
    ctx.stroke()}}
  if(trip.dolphin){ // one dolphin arcs beside the boat, now and then
   const d=trip.dolphin,arc=Math.sin(Math.min(1,d.t)*Math.PI);
   const p=proj(d.x,arc*1.7-.4,d.z);
   if(p){const hPx=Math.min(58,2.4*p[2]*.42);
    drawPersonSprite('pacific-2',p[0],p[1]+hPx/2,hPx,d.t>.5,.96,
     {rot:(d.t-.5)*1.5});
    if(d.t<.18||d.t>.82){ctx.strokeStyle='rgba(255,255,255,.7)';ctx.lineWidth=2;
     for(let i=0;i<5;i++){ctx.beginPath();
      ctx.arc(p[0]-26+i*13,p[1]+hPx*.7,4+((t*22+i*7)%8),Math.PI,0);ctx.stroke()}}}}
  if(trip.whale){ // spout, back, then the fluke as it dives -- real size
   const w=trip.whale,sp=w.sp,lenM=sp.size/100;
   const p=proj(w.x,0,w.z);
   if(p){const sc=p[2],wPx=lenM*sc; // real length at this distance
    // sprite aspect per species, so the drawn width is the real length
    const ar={'arctic-4':3.24,'arctic-6':1.98,'antarctic-16':2.93,
     'antarctic-17':2.31,'antarctic-18':2.61}[sp.id]||2.6;
    const hPx=wPx/ar;
    const surf=w.t<.16?w.t/.16*.45
     :w.t<.58?.45+Math.sin((w.t-.16)/.42*Math.PI)*.35
     :Math.max(0,.8*(1-(w.t-.58)/.34));
    let rel=w.heading-look;while(rel>Math.PI)rel-=Math.PI*2;
    while(rel<-Math.PI)rel+=Math.PI*2;
    const flip=Math.sin(rel)<0;
    const dive=w.t>.58?Math.min(1,(w.t-.58)/.30):0;
    const rot=(flip?-1:1)*dive*.38; // head down, tail fluke rises
    const baseY=p[1]+hPx*(1-surf*.50)+dive*hPx*.35;
    ctx.strokeStyle='rgba(255,255,255,'+(.22+.34*surf)+')';
    ctx.lineWidth=Math.max(1.2,.05*sc);
    ctx.beginPath();
    ctx.ellipse(p[0],p[1]+2,wPx*(.40+w.t*.20),Math.max(2,wPx*.055),0,0,7);
    ctx.stroke();
    ctx.strokeStyle='rgba(255,255,255,'+(.14+.22*surf)+')';
    ctx.beginPath();
    ctx.ellipse(p[0],p[1]+2,wPx*.30,Math.max(1.5,wPx*.04),0,0,7);
    ctx.stroke();
    // dim body under the surface, then the part above it, clipped
    // exactly at the waterline so it never looks pasted on top
    drawPersonSprite(sp.id,p[0],baseY,hPx,flip,.30*(1-nightF*.4),{rot});
    ctx.save();ctx.beginPath();ctx.rect(0,0,W,p[1]+2);ctx.clip();
    drawPersonSprite(sp.id,p[0],baseY,hPx,flip,.97-nightF*.25,{rot});
    ctx.restore();
    const spoutK=w.t<.20?Math.sin(w.t/.20*Math.PI):0;
    if(spoutK>.03){ // blow: a misty column from the head end
     const headX=p[0]+(flip?-1:1)*wPx*.36;
     const headY=p[1]-hPx*surf*.42,spH=2.3*sc*spoutK;
     ctx.strokeStyle='rgba(242,252,255,'+(.55*spoutK)+')';
     ctx.lineWidth=Math.max(1.4,.07*sc);ctx.lineCap='round';
     for(let i=-3;i<=3;i++){ctx.beginPath();
      ctx.moveTo(headX,headY);
      ctx.quadraticCurveTo(headX+i*.16*sc,headY-spH,
       headX+i*.34*sc,headY-spH*.42);ctx.stroke()}
     ctx.fillStyle='rgba(242,252,255,'+(.5*spoutK)+')';
     for(let i=0;i<12;i++){const a=i/12*Math.PI;
      ctx.beginPath();
      ctx.arc(headX+Math.cos(a)*1.1*sc,headY-spH*.72-Math.sin(a)*.5*sc,
       Math.max(1,.09*sc),0,7);ctx.fill()}}
    if(surf>.3){ // foam sliding along the back
     ctx.strokeStyle='rgba(255,255,255,'+(.30*surf)+')';
     ctx.lineWidth=Math.max(1.2,.06*sc);
     ctx.beginPath();
     ctx.ellipse(p[0],p[1]+1,wPx*.46,Math.max(2,wPx*.05),0,Math.PI*.08,Math.PI*.92);
     ctx.stroke()}}}}
 // gulls
 ctx.strokeStyle=_tripMix('#5a6a72','#aebac2');ctx.lineWidth=2;
 for(let i=0;i<4;i++){const gx=((i*173+t*24*(i%2+1)+look*120)%(W+80)+(W+80))%(W+80)-40,
   gy=H*(.13+i*.05)+Math.sin(t*2+i)*5;
  if(gy>horizon-14)continue;
  ctx.beginPath();ctx.moveTo(gx-11,gy);
  ctx.quadraticCurveTo(gx-4,gy-6,gx,gy);
  ctx.quadraticCurveTo(gx+4,gy-6,gx+11,gy);ctx.stroke()}
 // ---- vehicle interior, fading as you look away from travel ----
 let viewOff=look-trip.heading;
 while(viewOff>Math.PI)viewOff-=Math.PI*2;
 while(viewOff<-Math.PI)viewOff+=Math.PI*2;
 const interiorA=trip.phase==='car'?1:clamp(Math.cos(viewOff),0,1);
 const interiorX=trip.phase==='car'?0:-Math.sin(viewOff)*W*.85;
 if(trip.phase==='car'&&interiorA>.03){
  const cockpitIm=tripImg('assets/sprites/car-cockpit.webp?v=71');
  if(cockpitIm){
   // Portrait phone, landscape cockpit plate: draw it as two crops so
   // the mirror sits at the TOP and the dash/wheel above the bottom
   // menu. (Bottom-aligning the whole plate put the mirror mid-screen
   // and buried the wheel under the area/menu bars.)
   ctx.save();ctx.globalAlpha=interiorA;
   const shakeY2=calmMotion()?0:Math.sin(t*29)*spdK*1.4;
   const navTop=H-120-safeBottomPx; // top edge of area+menu bars
   if(nightF>.05)ctx.filter='brightness('+(1-nightF*.45)+')';
   // roof + rear-view mirror + A-pillar tops (source y 0..360)
   {const dw=W*1.30,dh=dw*360/1280,dx=W/2-dw*(532/1280);
    ctx.drawImage(cockpitIm,0,0,1280,360,dx,64+shakeY2*.4,dw,dh)}
   // dash + wheel (source y 330..720), bottom resting on the menu bars;
   // wheel centre lands at x=.67W, y=navTop-79, under the DOM wheel
   const dw2=W*1.18,dh2=dw2*390/1280,dx2=W*.63-dw2*.63;
   const dashTop=navTop-dh2+shakeY2;
   ctx.drawImage(cockpitIm,0,330,1280,390,dx2,dashTop,dw2,dh2);
   ctx.filter='none';
   // live speed on the nav screen, distance under it
   const navX=dx2+dw2*(540/1280),navY=dashTop+dh2*(75/390);
   ctx.fillStyle='rgba(255,255,255,'+(.05*(1-wf))+')';
   ctx.beginPath();ctx.moveTo(W*.16,H*.10);ctx.lineTo(W*.30,H*.10);
   ctx.lineTo(W*.14,dashTop);ctx.lineTo(W*.02,dashTop);ctx.closePath();ctx.fill();
   ctx.fillStyle='rgba(6,16,26,.82)';
   rr(navX-34,navY-15,68,30,8);ctx.fill();
   ctx.fillStyle='#bfe6f7';ctx.textAlign='center';
   ctx.font='800 15px sans-serif';
   ctx.fillText(Math.round(Math.abs(trip.speed)*3.6)+' km/h',navX,navY+5);
   ctx.fillStyle='rgba(253,246,227,.92)';ctx.font='700 11px sans-serif';
   ctx.fillText('港まで '+Math.round(tripDistTo(6,68))+'m',navX,navY+30);
   if((trip.carDmg||0)>0){ // crack + scratches on your windshield
    const cx3=W*.16,cy3=H*.42;
    ctx.strokeStyle='rgba(235,245,250,.55)';ctx.lineWidth=1.3;
    for(let i=0;i<Math.ceil(trip.carDmg)*3;i++){
     const a=-.4+i*.42;ctx.beginPath();ctx.moveTo(cx3,cy3);
     ctx.lineTo(cx3+Math.cos(a)*W*.13,cy3+Math.sin(a)*H*.07);ctx.stroke()}
    ctx.beginPath();ctx.arc(cx3,cy3,W*.045,0,7);ctx.stroke();
    ctx.beginPath();ctx.arc(cx3,cy3,W*.09,.4,2.6);ctx.stroke()}
   if(wf>.35){const wa=Math.sin(t*2.6)*.85;
    ctx.strokeStyle='rgba(20,26,32,.85)';ctx.lineWidth=4;ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(W*.42,dashTop+6);
    ctx.lineTo(W*.42+Math.sin(wa)*W*.34,dashTop+6-Math.cos(wa)*H*.30);ctx.stroke()}
   ctx.restore();
  }else{
  // A real-feeling cockpit, right-hand drive: roof edge, A-pillars,
  // mirrors, layered dash with stitching and vents, twin dials, nav
  // screen and a wheel that turns with your steering. Original drawing.
  ctx.save();ctx.globalAlpha=interiorA;ctx.translate(interiorX,0);
  const dashY=H-252-safeBottomPx,shakeY=calmMotion()?0:Math.sin(t*29)*spdK*1.6;
  ctx.translate(0,shakeY);
  const trim=_tripMix('#434a54','#171c23'),trimD=_tripMix('#2c323b','#0e1218'),
   trimL=_tripMix('#59626e','#232a33');
  // roof + sun visors
  ctx.fillStyle=trim;ctx.beginPath();
  ctx.moveTo(-W*.2,0);ctx.lineTo(W*1.2,0);ctx.lineTo(W*1.2,H*.045);
  ctx.quadraticCurveTo(W/2,H*.085,-W*.2,H*.045);ctx.closePath();ctx.fill();
  ctx.fillStyle=trimD;
  rr(W*.06,H*.045,W*.30,H*.045,7);ctx.fill();
  rr(W*.64,H*.045,W*.30,H*.045,7);ctx.fill();
  // A-pillars with a lighter inner edge
  [[-W*.02,1],[W*1.02,-1]].forEach(([px,sd])=>{
   ctx.fillStyle=trim;ctx.beginPath();
   ctx.moveTo(px,-4);ctx.lineTo(px+sd*W*.105,-4);
   ctx.lineTo(px+sd*W*.045,dashY+H*.05);ctx.lineTo(px-sd*W*.02,dashY+H*.05);
   ctx.closePath();ctx.fill();
   ctx.strokeStyle='rgba(255,255,255,.14)';ctx.lineWidth=2;
   ctx.beginPath();ctx.moveTo(px+sd*W*.105,0);
   ctx.lineTo(px+sd*W*.045,dashY+H*.05);ctx.stroke()});
  // rear-view mirror: sky, road behind, a following car when close
  ctx.fillStyle='#14181e';rr(W/2-56,86,112,34,9);ctx.fill();
  const mg=ctx.createLinearGradient(0,90,0,116);
  mg.addColorStop(0,nightF>.4?'#0c1c30':'#9fd0ea');
  mg.addColorStop(.62,nightF>.4?'#14263c':'#cfe8f4');
  mg.addColorStop(.64,'#4a5158');mg.addColorStop(1,'#333a42');
  ctx.fillStyle=mg;rr(W/2-51,90,102,26,7);ctx.fill();
  ctx.strokeStyle='rgba(255,255,255,.75)';ctx.lineWidth=1.6;
  ctx.beginPath();ctx.moveTo(W/2-4,116);ctx.lineTo(W/2-1,107);
  ctx.moveTo(W/2+4,116);ctx.lineTo(W/2+1,107);ctx.stroke();
  const follower=(trip.npc||[]).some(n=>
   Math.hypot(n.x-trip.x,n.z-trip.z)<17);
  if(follower){ctx.fillStyle=nightF>.3?'#ffe9b8':'#7fa8c9';
   rr(W/2-11,102,22,11,3);ctx.fill()}
  ctx.fillStyle=trimD;ctx.fillRect(W/2-3,74,6,14);
  // side mirrors
  [[W*.015,1],[W*.985,-1]].forEach(([px,sd])=>{
   ctx.fillStyle='#14181e';
   rr(sd>0?px:px-W*.11,H*.40,W*.11,H*.075,8);ctx.fill();
   const sg2=ctx.createLinearGradient(0,H*.40,0,H*.475);
   sg2.addColorStop(0,nightF>.4?'#102238':'#a8d4ec');
   sg2.addColorStop(1,'#3d454e');ctx.fillStyle=sg2;
   rr((sd>0?px:px-W*.11)+4,H*.40+4,W*.11-8,H*.075-8,6);ctx.fill()});
  // dashboard: layered, stitched, with a soft top highlight
  const dg=ctx.createLinearGradient(0,dashY-H*.03,0,H);
  dg.addColorStop(0,trimL);dg.addColorStop(.25,trim);
  dg.addColorStop(1,trimD);
  ctx.fillStyle=dg;ctx.beginPath();
  ctx.moveTo(-W*.2,H);ctx.lineTo(-W*.2,dashY+H*.045);
  ctx.quadraticCurveTo(W/2,dashY-H*.045,W*1.2,dashY+H*.045);
  ctx.lineTo(W*1.2,H);ctx.closePath();ctx.fill();
  ctx.strokeStyle='rgba(255,220,170,.35)';ctx.lineWidth=1.4;
  ctx.setLineDash([6,5]);ctx.beginPath();
  ctx.moveTo(-W*.1,dashY+H*.075);
  ctx.quadraticCurveTo(W/2,dashY-H*.005,W*1.1,dashY+H*.075);
  ctx.stroke();ctx.setLineDash([]);
  // air vents
  [[W*.10],[W*.86]].forEach(([vx])=>{
   ctx.fillStyle=trimD;rr(vx,dashY+H*.055,W*.085,H*.038,6);ctx.fill();
   ctx.strokeStyle='rgba(255,255,255,.22)';ctx.lineWidth=1.4;
   for(let i=0;i<3;i++){ctx.beginPath();
    ctx.moveTo(vx+5,dashY+H*(.065+i*.011));
    ctx.lineTo(vx+W*.085-5,dashY+H*(.065+i*.011));ctx.stroke()}});
  // centre nav screen with the road grid and harbour arrow
  const nvX=W*.335,nvY=dashY+H*.085;
  ctx.fillStyle='#0a141f';rr(nvX-W*.105,nvY-H*.052,W*.21,H*.104,9);ctx.fill();
  ctx.strokeStyle='rgba(140,210,245,.5)';ctx.lineWidth=1.4;
  rr(nvX-W*.105,nvY-H*.052,W*.21,H*.104,9);ctx.stroke();
  ctx.strokeStyle='rgba(150,220,250,.5)';ctx.lineWidth=2;
  for(let i=-2;i<=2;i++){ctx.beginPath();
   ctx.moveTo(nvX+i*W*.036,nvY-H*.045);ctx.lineTo(nvX+i*W*.036,nvY+H*.045);
   ctx.stroke();ctx.beginPath();
   ctx.moveTo(nvX-W*.095,nvY+i*H*.020);ctx.lineTo(nvX+W*.095,nvY+i*H*.020);
   ctx.stroke()}
  const destB=Math.atan2(TRIP_DOCK.x-trip.x,TRIP_DOCK.z-trip.z)-trip.heading;
  ctx.save();ctx.translate(nvX,nvY);ctx.rotate(-destB);
  ctx.fillStyle='#39d98a';ctx.beginPath();
  ctx.moveTo(0,-14);ctx.lineTo(6.5,8);ctx.lineTo(0,3);ctx.lineTo(-6.5,8);
  ctx.closePath();ctx.fill();ctx.restore();
  ctx.fillStyle='#fdf6e3';ctx.textAlign='center';
  ctx.font='700 10px sans-serif';
  ctx.fillText('港まで '+Math.round(tripDistTo(6,68))+'m',nvX,nvY+H*.072);
  // twin dials in a hooded cluster (right-hand drive)
  const clX=W*.68,clY=dashY+H*.082;
  ctx.fillStyle=trimD;ctx.beginPath();
  ctx.ellipse(clX,clY,W*.155,H*.062,0,Math.PI,0);ctx.fill();
  ctx.fillStyle='#10151c';rr(clX-W*.15,clY-H*.045,W*.30,H*.095,14);ctx.fill();
  const dial=(cx,label,frac,unit)=>{
   ctx.strokeStyle='rgba(190,230,250,.85)';ctx.lineWidth=2.2;
   ctx.beginPath();ctx.arc(cx,clY,21,0,7);ctx.stroke();
   for(let i=0;i<=8;i++){const a=-2.25+i*.56;
    ctx.strokeStyle='rgba(230,245,255,.7)';ctx.lineWidth=1.4;
    ctx.beginPath();
    ctx.moveTo(cx+Math.cos(a)*16,clY+Math.sin(a)*16);
    ctx.lineTo(cx+Math.cos(a)*20,clY+Math.sin(a)*20);ctx.stroke()}
   const a=-2.25+clamp(frac,0,1)*4.5;
   ctx.strokeStyle='#e85a4a';ctx.lineWidth=2.6;ctx.beginPath();
   ctx.moveTo(cx,clY);ctx.lineTo(cx+Math.cos(a)*17,clY+Math.sin(a)*17);
   ctx.stroke();
   ctx.fillStyle='#bfe6f7';ctx.textAlign='center';
   ctx.font='700 10px sans-serif';ctx.fillText(label,cx,clY+33);
   if(unit){ctx.font='700 11px sans-serif';ctx.fillText(unit,cx,clY+13)}};
  dial(clX-W*.072,'',spdK,
   Math.round(Math.abs(trip.speed)*3.6)+' km/h');
  dial(clX+W*.072,'回転',clamp(.18+spdK*.75+
   (Math.abs(trip.steer)>.5?.08:0),0,1),'');
  // steering wheel: rim, spokes, hub, turning with your input
  const whX=W*.671,whY=H-199-safeBottomPx,whR=68;
  ctx.save();ctx.translate(whX,whY);ctx.rotate(driveInput.wheel);
  ctx.strokeStyle=trimD;ctx.lineWidth=11;
  ctx.beginPath();ctx.arc(0,0,whR,0,7);ctx.stroke();
  ctx.strokeStyle='rgba(255,255,255,.16)';ctx.lineWidth=3;
  ctx.beginPath();ctx.arc(0,0,whR-5,Math.PI*1.15,Math.PI*1.75);ctx.stroke();
  ctx.strokeStyle=trim;ctx.lineWidth=11;ctx.beginPath();
  ctx.moveTo(-whR,6);ctx.lineTo(-whR*.30,2);
  ctx.moveTo(whR,6);ctx.lineTo(whR*.30,2);
  ctx.moveTo(0,whR*.30);ctx.lineTo(0,whR);ctx.stroke();
  ctx.fillStyle=trim;ctx.beginPath();
  ctx.ellipse(0,0,whR*.34,whR*.30,0,0,7);ctx.fill();
  ctx.strokeStyle='rgba(232,207,150,.8)';ctx.lineWidth=2;
  ctx.beginPath();ctx.arc(0,0,whR*.15,0,7);ctx.stroke();
  ctx.restore();
  // windshield reflection + rain wiper sweep
  ctx.fillStyle='rgba(255,255,255,'+(.045*(1-wf))+')';
  ctx.beginPath();ctx.moveTo(W*.18,H*.06);ctx.lineTo(W*.34,H*.06);
  ctx.lineTo(W*.16,dashY);ctx.lineTo(W*.02,dashY);ctx.closePath();ctx.fill();
  if(wf>.35){const wa=Math.sin(t*2.6)*.85;
   ctx.strokeStyle='rgba(20,26,32,.85)';ctx.lineWidth=4;ctx.lineCap='round';
   ctx.beginPath();ctx.moveTo(W*.30,dashY+H*.02);
   ctx.lineTo(W*.30+Math.sin(wa)*W*.34,dashY+H*.02-Math.cos(wa)*H*.34);
   ctx.stroke()}
  // speed streaks at the edges when you are really moving
  if(spdK>.55&&!calmMotion()){
   ctx.strokeStyle='rgba(255,255,255,'+(.20*(spdK-.55))+')';
   ctx.lineWidth=2;
   for(let i=0;i<10;i++){const side=i%2?1:-1;
    const sy=H*(.18+((i*37+t*260)%55)/100);
    ctx.beginPath();
    ctx.moveTo(side>0?W:0,sy);
    ctx.lineTo(side>0?W-W*.13:W*.13,sy+H*.02);ctx.stroke()}}
  ctx.restore()}}
 if(trip.phase==='boat'&&interiorA>.03&&tripImg('assets/sprites/boat-helm.webp?v=68')){
  ctx.save();ctx.globalAlpha=interiorA;ctx.translate(interiorX,0);
  const bobY2=calmMotion()?0:Math.sin(t*1.7)*3+Math.sin(t*2.9)*1.4;
  const roll2=calmMotion()?0:Math.sin(t*1.3)*.006*(1+spdK);
  ctx.translate(W/2,H);ctx.rotate(roll2);ctx.translate(-W/2,-H);
  // wake foam either side of the photographed hull
  ctx.fillStyle='rgba(255,255,255,'+(.10+.30*spdK)+')';
  [[.02,.34],[.98,.66]].forEach(([x0,x1])=>{
   ctx.beginPath();ctx.moveTo(W*x0,H);
   ctx.lineTo(W*x1,H*.80+bobY2);ctx.lineTo(W*(x1+(x0<x1?.06:-.06)),H*.80+bobY2);
   ctx.lineTo(W*(x0+(x0<.5?.18:-.18)),H);ctx.closePath();ctx.fill()});
  drawTripPlateBottom('assets/sprites/boat-helm.webp?v=68',W,H,1.45,.5,bobY2+H*.02);
  if(nightF>.05){ctx.fillStyle='rgba(4,10,22,'+(nightF*.40)+')';
   ctx.fillRect(-W*.2,0,W*1.4,H)}
  ctx.fillStyle='rgba(6,16,26,.78)';
  rr(12,124,86,28,9);ctx.fill();
  ctx.fillStyle='#7fd4f7';ctx.textAlign='center';
  ctx.font='800 14px sans-serif';
  ctx.fillText(Math.round(Math.abs(trip.speed)*1.94)+' ノット',55,143);
  ctx.restore();
 }else if(trip.phase==='boat'&&interiorA>.03){
  ctx.save();ctx.globalAlpha=interiorA;ctx.translate(interiorX,0);
  const bobY=calmMotion()?0:Math.sin(t*1.7)*3+Math.sin(t*2.9)*1.4;
  const roll=calmMotion()?0:Math.sin(t*1.3)*.006*(1+spdK);
  ctx.translate(W/2,H);ctx.rotate(roll);ctx.translate(-W/2,-H);
  // V-wake foam streaming past the hull
  ctx.fillStyle='rgba(255,255,255,'+(.10+.30*spdK)+')';
  [[.06,.40],[.94,.60]].forEach(([x0,x1])=>{
   ctx.beginPath();ctx.moveTo(W*x0,H);
   ctx.lineTo(W*x1,H*.83+bobY);ctx.lineTo(W*(x1+(x0<x1?.05:-.05)),H*.83+bobY);
   ctx.lineTo(W*(x0+(x0<.5?.16:-.16)),H);ctx.closePath();ctx.fill()});
  for(let i=0;i<14;i++){ // spray flecks along the wake
   const u=((i*53+t*140*(.4+spdK))%100)/100,side=i%2?1:-1;
   const sx=W/2+side*(W*.10+u*W*.30),sy=H*.84+u*H*.15+bobY;
   ctx.fillStyle='rgba(255,255,255,'+(.5-u*.4)*spdK+')';
   ctx.beginPath();ctx.arc(sx,sy,1.6+u*3.4,0,7);ctx.fill()}
  // bow deck with non-slip strips, hatch and cleats
  const deckG=ctx.createLinearGradient(0,H*.80,0,H);
  deckG.addColorStop(0,_tripMix('#f0f3f3','#454f58'));
  deckG.addColorStop(1,_tripMix('#c9d6dc','#2e363f'));
  ctx.fillStyle=deckG;ctx.beginPath();
  ctx.moveTo(W*.12,H);ctx.lineTo(W*.40,H*.805+bobY);
  ctx.lineTo(W*.60,H*.805+bobY);ctx.lineTo(W*.88,H);ctx.closePath();ctx.fill();
  ctx.strokeStyle='rgba(70,90,105,.45)';ctx.lineWidth=2;
  for(let i=0;i<4;i++){const u=i/4;
   ctx.beginPath();
   ctx.moveTo(W*(.16+u*.20),H*(.985-u*.16)+bobY*u);
   ctx.lineTo(W*(.84-u*.20),H*(.985-u*.16)+bobY*u);ctx.stroke()}
  ctx.fillStyle=_tripMix('#b9c9d2','#39434c');
  ctx.beginPath();ctx.moveTo(W*.435,H*.845+bobY);ctx.lineTo(W*.565,H*.845+bobY);
  ctx.lineTo(W*.60,H*.905+bobY);ctx.lineTo(W*.40,H*.905+bobY);
  ctx.closePath();ctx.fill();
  ctx.strokeStyle='rgba(60,80,95,.6)';ctx.lineWidth=1.6;ctx.stroke();
  // stainless bow rails with stanchions
  ctx.strokeStyle='#aebac2';ctx.lineCap='round';
  [[.14,.40],[.86,.60]].forEach(([x0,x1])=>{
   ctx.lineWidth=3.6;ctx.beginPath();
   ctx.moveTo(W*x0,H*.96+bobY);ctx.lineTo(W*x1,H*.795+bobY);ctx.stroke();
   ctx.lineWidth=2.2;ctx.beginPath();
   ctx.moveTo(W*x0,H*1.0+bobY);ctx.lineTo(W*x1,H*.845+bobY);ctx.stroke();
   for(let i=0;i<=2;i++){const u=i/2;
    ctx.beginPath();
    ctx.moveTo(W*(x0+(x1-x0)*u),H*(.99-.155*u)+bobY);
    ctx.lineTo(W*(x0+(x1-x0)*u),H*(.955-.16*u)+bobY);ctx.stroke()}});
  // console: windshield frame, wheel, gauges, name plate
  ctx.fillStyle=_tripMix('#39424c','#141a21');
  rr(W*.36,H*.925+bobY,W*.28,H*.075,9);ctx.fill();
  ctx.strokeStyle='rgba(160,205,230,.55)';ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(W*.375,H*.925+bobY);
  ctx.lineTo(W*.40,H*.865+bobY);ctx.lineTo(W*.60,H*.865+bobY);
  ctx.lineTo(W*.625,H*.925+bobY);ctx.stroke();
  ctx.fillStyle='rgba(190,225,245,'+(.10+.10*(1-wf))+')';
  ctx.beginPath();ctx.moveTo(W*.375,H*.925+bobY);
  ctx.lineTo(W*.40,H*.865+bobY);ctx.lineTo(W*.60,H*.865+bobY);
  ctx.lineTo(W*.625,H*.925+bobY);ctx.closePath();ctx.fill();
  const bwX=W*.585,bwY=H*.975+bobY,bwR=Math.min(W,H)*.085;
  ctx.save();ctx.translate(bwX,bwY);ctx.rotate(trip.steer*1.3);
  ctx.strokeStyle='#22262c';ctx.lineWidth=6;
  ctx.beginPath();ctx.arc(0,0,bwR,0,7);ctx.stroke();
  ctx.lineWidth=4;for(let i=0;i<3;i++){const a=i*2.09;
   ctx.beginPath();ctx.moveTo(0,0);
   ctx.lineTo(Math.cos(a)*bwR,Math.sin(a)*bwR);ctx.stroke()}
  ctx.fillStyle='#39424c';ctx.beginPath();ctx.arc(0,0,bwR*.26,0,7);ctx.fill();
  ctx.restore();
  ctx.fillStyle='#0d2436';rr(W*.395,H*.945+bobY,W*.115,H*.042,6);ctx.fill();
  ctx.fillStyle='#7fd4f7';ctx.textAlign='center';
  ctx.font='700 11px sans-serif';
  ctx.fillText(Math.round(Math.abs(trip.speed)*1.94)+' ノット',
   W*.452,H*.972+bobY);
  ctx.fillStyle='#fdf6e3';ctx.font='700 10px sans-serif';
  ctx.fillText('うみかぜ丸',W/2,H*.918+bobY);
  ctx.restore()}
 // fishing: rod, line, float and (in a fight) the fish itself
 if(trip.fishing){const f=trip.fishing;
  const bite=f.state==='bite',fight=f.state==='fight';
  const nibbling=f.state==='wait'&&f.nibbleAt!==undefined&&f.t-f.nibbleAt<.45;
  const castK=f.state==='castAnim'?Math.min(1,f.t/.75):1;
  const baseX=W*.62+(fight?f.lateral*W*.16:0);
  const distK=fight?clamp(f.fishDist/34,0,1):clamp((f.dist||16)/34,0,1);
  const bobX=W/2+(baseX-W/2)*(.35+.65*castK);
  const bobY=H*(.66-.14*distK)*castK+H*.30*(1-castK)
   +Math.sin(t*3.2)*3+(bite?9:nibbling?4:0)
   -(fight&&f.jumpT>0?Math.sin((.85-f.jumpT)/.85*Math.PI)*H*.10:0);
  const bend=fight?clamp(f.tension+(f.reelPulse||0)*.16,0,1.25):bite?.55:.18;
  const tipX=W*.80-bend*W*.07,tipY=H*.60+bend*H*.05;
  // line from rod tip to float/fish, sagging when slack
  ctx.strokeStyle='rgba(240,248,255,.8)';ctx.lineWidth=1.3;
  ctx.beginPath();ctx.moveTo(tipX,tipY);
  ctx.quadraticCurveTo((tipX+bobX)/2,
   (tipY+bobY)/2+(fight&&f.tension<.25?26:6),bobX,bobY);ctx.stroke();
  // rod + hands: generated photorealistic plate, anchored at its tip,
  // leaning with the fish and dipping under load
  const rodIm=tripImg('assets/sprites/fishing-rod.webp?v=71');
  if(rodIm){
   const dw=W*.98,dh=dw*rodIm.naturalHeight/rodIm.naturalWidth;
   const tapAge=f.tapAt?(performance.now()-f.tapAt)/1000:9;
   const jerk=tapAge<.18?Math.sin(tapAge/.18*Math.PI)*.045:0;
   ctx.save();
   ctx.shadowColor='rgba(0,20,40,.45)';ctx.shadowBlur=16;
   ctx.shadowOffsetY=8;
   ctx.translate(tipX,tipY);
   ctx.rotate((fight?f.lateral*.10:0)+bend*.06+jerk+
    (f.state==='castAnim'?Math.sin(castK*Math.PI)*-.35:0));
   ctx.drawImage(rodIm,-dw*.345,-dh*.015,dw,dh);
   ctx.restore();
   if(fight&&tapAge<.3){ // reel-handle flash at each crank
    ctx.save();ctx.strokeStyle='rgba(255,240,200,'+(.8-tapAge*2.4)+')';
    ctx.lineWidth=3;ctx.beginPath();
    ctx.arc(W*.845,tipY+dh*.69,20+tapAge*46,0,7);ctx.stroke();ctx.restore()}
  }else{
   ctx.strokeStyle='#4a3826';ctx.lineWidth=5;ctx.lineCap='round';
   ctx.beginPath();ctx.moveTo(W*.90,H*1.0);
   ctx.quadraticCurveTo(W*.86,H*.78,tipX,tipY);ctx.stroke();
   ctx.fillStyle='#22262c';ctx.beginPath();
   ctx.arc(W*.875,H*.90,11,0,7);ctx.fill();
  }
  if(fight&&f.sp&&window.drawPersonSprite){
   // the fish at the end of the line, real-ish size for its distance
   const hPx=clamp(f.sp.size/100*46*(1.25-distK),16,86);
   ctx.strokeStyle='rgba(255,255,255,.65)';ctx.lineWidth=2;
   ctx.beginPath();ctx.ellipse(bobX,bobY+hPx*.34,hPx*.75,hPx*.16,0,0,7);
   ctx.stroke();
   drawPersonSprite(f.sp.id,bobX,bobY+hPx*.42,hPx,f.lateral<0,.96,
    {rot:f.jumpT>0?-.5:Math.sin(t*6)*.10*(f.phase==='shake'?2:1)});
   // tension + distance gauges, clear of header and buttons
   const gx=W-34,gy=H*.24,gh=H*.24;
   ctx.fillStyle='rgba(8,28,44,.72)';rr(gx-13,gy-26,40,gh+58,12);ctx.fill();
   ctx.fillStyle='rgba(255,255,255,.18)';rr(gx-5,gy,10,gh,5);ctx.fill();
   const tn=clamp(f.tension,0,1.15)/1.15;
   ctx.fillStyle=f.tension>.92?'#e83a3a':f.tension>.68?'#f2b83a':'#39d98a';
   rr(gx-5,gy+gh*(1-tn),10,gh*tn,5);ctx.fill();
   ctx.fillStyle='#fdf6e3';ctx.textAlign='center';
   ctx.font='700 10px sans-serif';ctx.fillText('張り',gx,gy-12);
   ctx.font='700 11px sans-serif';
   ctx.fillText(Math.max(0,f.fishDist).toFixed(0)+'m',gx,gy+gh+20);
   ctx.font='900 15px sans-serif';ctx.textAlign='center';
   const hint=f.tension>.9?'緩めて！':f.phase==='run'?'走ってる！':'連打！';
   ctx.fillStyle=f.tension>.9?'#ffb0a0':'#ffe9a8';
   ctx.strokeStyle='rgba(90,40,0,.8)';ctx.lineWidth=3.4;
   ctx.strokeText(hint,bobX,bobY-44);ctx.fillText(hint,bobX,bobY-44);
   if(false){ctx.font='900 17px sans-serif';
    ctx.fillStyle='#ffe9a8';ctx.strokeStyle='rgba(90,40,0,.8)';
    ctx.lineWidth=3.4;ctx.strokeText('走ってる！',bobX,bobY-44);
    ctx.fillText('走ってる！',bobX,bobY-44)}
  }else{
   ctx.strokeStyle='rgba(255,255,255,.55)';ctx.lineWidth=1.6;
   ctx.beginPath();ctx.ellipse(bobX,bobY+4,bite?27:16,bite?6:4,0,0,7);
   ctx.stroke();
   ctx.fillStyle=bite?'#e83a3a':'#f2f4f4';ctx.beginPath();
   ctx.arc(bobX,bobY,bite?7:5.5,0,7);ctx.fill();
   ctx.fillStyle='#e83a3a';ctx.fillRect(bobX-1.6,bobY-14,3.2,10);
   if(bite){ctx.save();ctx.textAlign='center';
    ctx.font='900 25px sans-serif';ctx.fillStyle='#ffe9a8';
    ctx.strokeStyle='rgba(90,40,0,.8)';ctx.lineWidth=4;
    ctx.strokeText('アワセ！',bobX,bobY-32);
    ctx.fillText('アワセ！',bobX,bobY-32);ctx.restore()}}
  if(f.state==='power'){ // cast power gauge
   const gx=W*.24,gw=W*.52,gy=H*.30;
   ctx.fillStyle='rgba(8,28,44,.72)';rr(gx-14,gy-34,gw+28,66,14);ctx.fill();
   const pg=ctx.createLinearGradient(gx,0,gx+gw,0);
   pg.addColorStop(0,'#39d98a');pg.addColorStop(.65,'#f2b83a');
   pg.addColorStop(1,'#e85a4a');
   ctx.fillStyle='rgba(255,255,255,.18)';rr(gx,gy,gw,16,8);ctx.fill();
   ctx.fillStyle=pg;rr(gx,gy,gw*f.power,16,8);ctx.fill();
   ctx.fillStyle='#fdf6e3';ctx.textAlign='center';
   ctx.font='700 12px sans-serif';
   ctx.fillText('投げる力',W/2,gy-12)}}
 // rain streaks + splashes, and a soft distance haze in bad weather
 if(wf>.25&&trip.phase!=='dive'){
  const n=Math.round((window.__perfLevel>=2?48:90)*(wf-.2));
  ctx.strokeStyle='rgba(200,225,245,'+(.34*wf)+')';ctx.lineWidth=1.3;
  ctx.beginPath();
  for(let i=0;i<n;i++){
   const rx2=((i*137+t*620)%(W+60))-30,ry2=((i*89+t*880)%(H+40))-20;
   ctx.moveTo(rx2,ry2);ctx.lineTo(rx2-(3+(weather.wind||.25)*9),ry2+17)}
  ctx.stroke();
  ctx.strokeStyle='rgba(220,240,255,'+(.4*wf)+')';
  for(let i=0;i<22;i++){const sx2=(i*173+t*90)%W,sy2=H*.62+((i*61)%(H*.3));
   const rr3=2+((t*14+i*3)%7);
   ctx.beginPath();ctx.ellipse(sx2,sy2,rr3,rr3*.32,0,0,7);ctx.stroke()}}
 if(wf>.1){const hz=ctx.createLinearGradient(0,horizon-H*.22,0,horizon+H*.1);
  hz.addColorStop(0,'rgba(190,202,212,0)');
  hz.addColorStop(1,'rgba(190,202,212,'+(.34*wf*(1-nightF*.5))+')');
  ctx.fillStyle=hz;ctx.fillRect(0,horizon-H*.22,W,H*.32)}
 // photographic grade: warm sun wash, soft vignette, fine grain
 if(nightF<.7){const wg=ctx.createLinearGradient(0,0,W,H);
  wg.addColorStop(0,'rgba(255,226,170,'+(.10*(1-wf)*(1-nightF))+')');
  wg.addColorStop(.55,'rgba(255,255,255,0)');
  wg.addColorStop(1,'rgba(10,40,70,'+(.10+nightF*.10)+')');
  ctx.fillStyle=wg;ctx.fillRect(0,0,W,H)}
 const vg2=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*.42,W/2,H/2,
  Math.max(W,H)*.82);
 vg2.addColorStop(0,'rgba(0,0,0,0)');
 vg2.addColorStop(1,'rgba(2,12,24,'+(.16+nightF*.14)+')');
 ctx.fillStyle=vg2;ctx.fillRect(0,0,W,H);
 if(trip.catchFx){const age=(performance.now()-trip.catchFx.at)/1000;
  if(age<1.4){ctx.save();ctx.textAlign='center';
   const pop=age<.25?age/.25:1;
   ctx.font='900 '+Math.round((30+18*pop))+'px sans-serif';
   ctx.fillStyle='#ffe9a8';ctx.strokeStyle='rgba(90,40,0,.85)';ctx.lineWidth=5;
   ctx.strokeText('おめでとう！',W/2,H*.34);ctx.fillText('おめでとう！',W/2,H*.34);
   const cols4=['#ffd97a','#ff8ab0','#8ad4ff','#b0ffb0','#fff3d6'];
   for(let i=0;i<46;i++){const a=i*2.4,rr4=age*(90+((i*37)%90));
    ctx.fillStyle=cols4[i%5];ctx.globalAlpha=Math.max(0,1-age/1.4);
    ctx.fillRect(W/2+Math.cos(a)*rr4,H*.34+Math.sin(a)*rr4*.62+age*age*70,5,8)}
   ctx.restore()}else trip.catchFx=null}
 drawTripMap(W,H);
 // small destination chip, clear of the header / status / map
 const landSpot=trip.phase==='boat'?boatLandingSpot():null;
 const chip=WEATHER_LABEL[weather.kind]+'｜'+(trip.phase==='boat'
  ?(landSpot?(Math.abs(trip.speed)>.5
     ?landSpot.name+'のそば｜止まれば降りられる'
     :landSpot.label+'が押せるよ')
    :'港まで '+Math.round(tripDistTo(TRIP_DOCK.x,TRIP_DOCK.z))+
     'm｜陸へは桟橋・砂浜で止まる')
  :trip.phase==='shore'
   ?(trip.z>74?'海岸・船着き場':'街')+
    (trip.event&&!trip.event.seen?'｜'+trip.event.name+' 開催中':'')
  :'港 '+Math.round(tripDistTo(6,68))+'m｜水族館 '+Math.round(tripDistTo(2,-66))+'m');
 ctx.save();ctx.textAlign='left';ctx.font='700 12px sans-serif';
 const chipMax=W-126-34; // map occupies the top-right 126px
 let chipTxt=chip;
 while(chipTxt.length>4&&ctx.measureText(chipTxt).width+24>chipMax)
  chipTxt=chipTxt.slice(0,-2);
 if(chipTxt!==chip)chipTxt=chipTxt.trim()+'…';
 const cw=Math.min(chipMax,ctx.measureText(chipTxt).width+24);
 ctx.fillStyle='rgba(8,28,44,.72)';rr(12,88,cw,28,14);ctx.fill();
 ctx.strokeStyle='rgba(190,230,250,.45)';ctx.lineWidth=1.1;ctx.stroke();
 ctx.fillStyle='#fdf6e3';ctx.fillText(chipTxt,24,106);ctx.restore();
 if(hideRouteMap){const vg=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*.36,
   W/2,H/2,Math.max(W,H)*.78);
  vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,10,24,.36)');
  ctx.fillStyle=vg;ctx.fillRect(0,0,W,H)}}
function drawTripMap(W,H){
 // town / sea map, swapped in for the aquarium route map while outside
 if(hideRouteMap)return;
 const mw=126,mh=104,mx=W-mw-10,my=86;
 ctx.save();
 ctx.fillStyle='rgba(5,22,36,.62)';rr(mx,my,mw,mh,12);ctx.fill();
 ctx.strokeStyle='rgba(201,163,92,.55)';ctx.lineWidth=1.2;ctx.stroke();
 const px=x=>mx+8+(clamp(x,-78,78)+78)/156*(mw-16);
 const pz=z=>my+16+(clamp(z,-104,150)+104)/254*(mh-24);
 // sea band + beach
 ctx.fillStyle='rgba(46,158,201,.75)';
 ctx.fillRect(mx+4,pz(84),mw-8,my+mh-4-pz(84));
 ctx.fillStyle='rgba(230,211,168,.9)';
 ctx.fillRect(mx+4,pz(76),mw-8,Math.max(2,pz(84)-pz(76)));
 // road grid
 ctx.strokeStyle='rgba(230,240,248,.8)';ctx.lineWidth=2.4;ctx.lineCap='round';
 for(const rx0 of TRIP_ROADS_X){ctx.beginPath();
  ctx.moveTo(px(rx0),pz(-79));ctx.lineTo(px(rx0),pz(74));ctx.stroke()}
 for(const rz0 of TRIP_ROADS_Z){ctx.beginPath();
  ctx.moveTo(px(-64),pz(rz0));ctx.lineTo(px(64),pz(rz0));ctx.stroke()}
 // parking markers + your car + shops + event
 ctx.fillStyle='#f2b83a';ctx.font='700 9px sans-serif';ctx.textAlign='center';
 [[2,-70],[2,66]].forEach(([x,z])=>ctx.fillText('P',px(x)+8,pz(z)+3));
 if(trip.carPos&&trip.phase!=='car'){
  ctx.fillStyle='#7fd4f2';ctx.beginPath();
  ctx.arc(px(trip.carPos.x),pz(trip.carPos.z),3.2,0,7);ctx.fill();
  ctx.fillStyle='rgba(253,246,227,.95)';ctx.fillText('車',px(trip.carPos.x),pz(trip.carPos.z)-5)}
 ctx.fillStyle='rgba(255,220,150,.95)';
 for(const sh of TRIP_SHOPS){ctx.beginPath();
  ctx.arc(px(sh.doorX),pz(sh.doorZ),2.1,0,7);ctx.fill()}
 if(trip.event){ctx.fillStyle='#ff8ab0';ctx.beginPath();
  ctx.arc(px(trip.event.x),pz(trip.event.z),3.6+Math.sin(performance.now()/300)*.8,0,7);
  ctx.fill();ctx.fillStyle='rgba(253,246,227,.95)';
  ctx.fillText('催',px(trip.event.x),pz(trip.event.z)-6)}
 // landmarks + labels (fixed spots, never overlapping)
 ctx.fillStyle='#7fd4f2';ctx.fillRect(px(0)-4,pz(-92)-3,8,6);
 ctx.fillStyle='rgba(253,246,227,.92)';ctx.font='700 9px sans-serif';
 ctx.fillText('水族館',px(0),pz(-92)-6);
 ctx.fillStyle='#e8cf96';ctx.beginPath();
 ctx.arc(px(TRIP_DOCK.x),pz(TRIP_DOCK.z),3.4,0,7);ctx.fill();
 ctx.fillStyle='rgba(253,246,227,.92)';
 ctx.fillText('港',px(TRIP_DOCK.x)+11,pz(TRIP_DOCK.z)+3);
 ctx.fillText('海',mx+mw-16,my+mh-8);
 ctx.fillText('街',mx+15,my+13);
 // player arrow (heading, north up)
 const ax=px(trip.x),ay=pz(trip.z);
 ctx.save();ctx.translate(ax,ay);ctx.rotate(-trip.heading);
 ctx.fillStyle='#ff5a6a';ctx.beginPath();
 ctx.moveTo(0,7);ctx.lineTo(4.6,-5);ctx.lineTo(0,-2.4);ctx.lineTo(-4.6,-5);
 ctx.closePath();ctx.fill();
 ctx.strokeStyle='#fff';ctx.lineWidth=1.2;ctx.stroke();ctx.restore();
 ctx.restore()}
// ---- inside a town shop: warm light, shelves, counter, clerk ----
function drawTripShop(W,H,t){
 const sh=trip.shop||TRIP_SHOPS[0];
 const look=yaw,pitchNow=pitch,focal=W*.95;
 const horizon=H*.46+pitchNow*H*.45;
 const fx=Math.sin(look),fz=Math.cos(look),rx=-fz,rz=fx;
 const px0=trip.inX||0,pz0=trip.inZ||0,eyeY=1.62;
 const proj=(x,y,z)=>{const dx=x-px0,dz=z-pz0;
  const f=dx*fx+dz*fz,r=dx*rx+dz*rz;
  if(f<.5)return null;
  return[W/2+r/f*focal,horizon+(eyeY-y)/f*focal,focal/f,f]};
 const poly=(pts,fill)=>{const ps=pts.map(p=>proj(p[0],p[1],p[2]));
  if(ps.some(p=>!p))return;ctx.beginPath();
  ps.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));
  ctx.closePath();ctx.fillStyle=fill;ctx.fill()};
 const night=nightF;
 // walls / floor / ceiling with warm interior light and wood grain lines
 poly([[-5,0,-3.4],[5,0,-3.4],[5,3.4,-3.4],[-5,3.4,-3.4]],
  night>.4?'#4a4038':'#e8dcc8');
 poly([[-5,0,3.4],[5,0,3.4],[5,3.4,3.4],[-5,3.4,3.4]],night>.4?'#3c342c':'#dccdb2');
 poly([[-5,0,-3.4],[-5,0,3.4],[-5,3.4,3.4],[-5,3.4,-3.4]],night>.4?'#443a30':'#e0d2ba');
 poly([[5,0,-3.4],[5,0,3.4],[5,3.4,3.4],[5,3.4,-3.4]],night>.4?'#443a30':'#e0d2ba');
 poly([[-5,0,-3.4],[5,0,-3.4],[5,0,3.4],[-5,0,3.4]],night>.4?'#4c3a28':'#a9825c');
 for(let i=-4;i<=4;i++){const a=proj(i,0,-3.4),b=proj(i,0,3.4);
  if(a&&b){ctx.strokeStyle='rgba(90,64,40,.45)';ctx.lineWidth=1.4;
   ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke()}}
 poly([[-5,3.4,-3.4],[5,3.4,-3.4],[5,3.4,3.4],[-5,3.4,3.4]],
  night>.4?'#332c24':'#f2ead8');
 // pendant lights with warm pools
 [-2.6,0,2.6].forEach(lx=>{const p=proj(lx,3.0,-.6);
  if(!p)return;drawGlow(p[0],p[1],64,.55);
  ctx.fillStyle='#3a4048';ctx.beginPath();
  ctx.moveTo(p[0]-16,p[1]);ctx.lineTo(p[0]+16,p[1]);
  ctx.lineTo(p[0]+7,p[1]-17);ctx.lineTo(p[0]-7,p[1]-17);
  ctx.closePath();ctx.fill();
  ctx.fillStyle='#ffe9b8';ctx.beginPath();
  ctx.ellipse(p[0],p[1]+2,13,4.5,0,0,7);ctx.fill()});
 // shelves along both walls with goods (coloured, shaded, varied)
 const goods=['#c94a4a','#e8a13a','#5cb85c','#4a90d9','#e8dcc8','#8a6fc9','#d97a9e'];
 [-1,1].forEach(sd=>{
  for(let lvl=0;lvl<3;lvl++){const y=.75+lvl*.72;
   poly([[sd*4.85,y,-3],[sd*4.85,y,2.6],[sd*4.15,y,2.6],[sd*4.15,y,-3]],
    night>.4?'#4c3a28':'#8a6a4a');
   for(let i=0;i<7;i++){const gz=-2.7+i*.78;
    const c=goods[(i+lvl*3+(sd>0?2:0))%goods.length];
    poly([[sd*4.8,y,gz],[sd*4.8,y,gz+.55],[sd*4.8,y+.5,gz+.55],
     [sd*4.8,y+.5,gz]],c);
    poly([[sd*4.8,y+.5,gz],[sd*4.8,y+.5,gz+.55],[sd*4.25,y+.5,gz+.55],
     [sd*4.25,y+.5,gz]],'rgba(255,255,255,.28)')}}});
 // counter + clerk + signature item on display
 poly([[-2.2,0,-2.2],[2.2,0,-2.2],[2.2,1.05,-2.2],[-2.2,1.05,-2.2]],
  night>.4?'#4c3a28':'#7d5c3e');
 poly([[-2.35,1.05,-2.45],[2.35,1.05,-2.45],[2.35,1.05,-1.95],[-2.35,1.05,-1.95]],
  night>.4?'#6b5138':'#a9825c');
 if(window.drawPersonSprite){const cp=proj(0,0,-2.85);
  if(cp)drawPersonSprite('visitor-2',cp[0],cp[1],1.66*cp[2],false,.98)}
 const ip=proj(0,1.05,-2.2);
 if(ip){const s=ip[2];
  ctx.fillStyle='rgba(0,0,0,.25)';ctx.beginPath();
  ctx.ellipse(ip[0],ip[1]+3,.5*s,.09*s,0,0,7);ctx.fill();
  ctx.fillStyle='#c94a4a';rr(ip[0]-.34*s,ip[1]-.62*s,.68*s,.62*s,.09*s);ctx.fill();
  ctx.fillStyle='rgba(255,255,255,.35)';
  ctx.fillRect(ip[0]-.30*s,ip[1]-.58*s,.16*s,.5*s);
  ctx.strokeStyle='#e8cf96';ctx.lineWidth=2.4;
  ctx.beginPath();ctx.moveTo(ip[0]-.34*s,ip[1]-.34*s);
  ctx.lineTo(ip[0]+.34*s,ip[1]-.34*s);ctx.stroke()}
 // shop name sign on the back wall + price card (no overlap)
 const sp=proj(0,2.75,-3.35);
 if(sp){ctx.save();ctx.textAlign='center';
  ctx.font='700 '+clamp(sp[2]*.34,13,24)+'px sans-serif';
  const tw=ctx.measureText(sh.name).width+34;
  ctx.fillStyle=sh.accent||'#0d4a6e';rr(sp[0]-tw/2,sp[1]-20,tw,40,10);ctx.fill();
  ctx.strokeStyle='rgba(232,207,150,.9)';ctx.lineWidth=1.4;ctx.stroke();
  ctx.fillStyle='#fdf6e3';ctx.fillText(sh.name,sp[0],sp[1]+7);ctx.restore()}
 const pp=proj(0,1.55,-2.2);
 if(pp){ctx.save();ctx.textAlign='center';ctx.font='700 13px sans-serif';
  const txt=sh.item+' '+sh.price.toLocaleString()+'コイン';
  const tw=ctx.measureText(txt).width+22;
  ctx.fillStyle='rgba(8,28,44,.82)';rr(pp[0]-tw/2,pp[1]-14,tw,28,14);ctx.fill();
  ctx.fillStyle='#fdf6e3';ctx.fillText(txt,pp[0],pp[1]+5);ctx.restore()}
 // window light from the door behind you / rain on the glass at night
 if(weather.kind==='rain'){ctx.strokeStyle='rgba(200,225,245,.35)';
  ctx.lineWidth=1.2;ctx.beginPath();
  for(let i=0;i<26;i++){const rx2=(i*149+t*260)%W,ry2=(i*97+t*420)%H;
   ctx.moveTo(rx2,ry2);ctx.lineTo(rx2-3,ry2+11)}ctx.stroke()}
 drawTripMap(W,H);
 ctx.save();ctx.textAlign='left';ctx.font='700 12px sans-serif';
 const chip=sh.name+'｜所持 '+Math.floor(S.coins).toLocaleString()+'コイン';
 const cw=Math.min(W-160,ctx.measureText(chip).width+24);
 ctx.fillStyle='rgba(8,28,44,.72)';rr(12,88,cw,28,14);ctx.fill();
 ctx.fillStyle='#fdf6e3';ctx.fillText(chip,24,106);
 ctx.restore()}
// ---- skin diving: underwater first person, fish at real size ----
function drawTripDive(W,H,t){
 const look=yaw,pitchNow=pitch,focal=W*.95;
 const horizon=H*.46+pitchNow*H*.45;
 const fx=Math.sin(look),fz=Math.cos(look),rx=-fz,rz=fx;
 const eyeY=-trip.depth;
 const proj=(x,y,z)=>{const dx=x-trip.x,dz=z-trip.z;
  const f=dx*fx+dz*fz,r=dx*rx+dz*rz;
  if(f<.6)return null;
  return[W/2+r/f*focal,horizon+(eyeY-y)/f*focal,focal/f,f]};
 const wf=weather.f,dim=1-nightF*.75-wf*.25;
 const g=ctx.createLinearGradient(0,0,0,H);
 g.addColorStop(0,'rgb('+Math.round(64*dim)+','+Math.round(168*dim)+','+
  Math.round(205*dim)+')');
 g.addColorStop(.55,'rgb('+Math.round(22*dim)+','+Math.round(112*dim)+','+
  Math.round(165*dim)+')');
 g.addColorStop(1,'rgb('+Math.round(8*dim)+','+Math.round(58*dim)+','+
  Math.round(105*dim)+')');
 ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 // generated photorealistic reef plate with parallax from yaw, swim
 // position and depth, so moving visibly travels through the scene
 const diveIm=tripImg('assets/bg/dive-reef.webp?v=68');
 if(diveIm){
  const sc=Math.max(W/diveIm.naturalWidth,H/diveIm.naturalHeight)*1.5;
  const dw=diveIm.naturalWidth*sc,dh=diveIm.naturalHeight*sc;
  const px=clamp((W-dw)/2-Math.sin(look)*W*.16-clamp(trip.x,-45,45)/45*W*.07,W-dw,0);
  const py=clamp((H-dh)/2+pitchNow*H*.14-(trip.depth-2)*H*.030-clamp(trip.z-90,-40,90)*H*.0008,H-dh,0);
  ctx.save();ctx.globalAlpha=.96*(1-nightF*.45);
  ctx.drawImage(diveIm,px,py,dw,dh);ctx.restore();
  ctx.fillStyle='rgba(4,42,78,'+(.10+trip.depth*.035+nightF*.38+wf*.12)+')';
  ctx.fillRect(0,0,W,H);
 }

 // surface shimmer above, light rays slanting down
 if(nightF<.6){ctx.save();ctx.globalAlpha=(.20-wf*.1)*(1-nightF);
  for(let i=0;i<6;i++){const x0=W*(.08+i*.16)+Math.sin(t*.6+i)*14;
   const rg=ctx.createLinearGradient(x0,0,x0+70,H);
   rg.addColorStop(0,'rgba(255,252,220,.85)');
   rg.addColorStop(1,'rgba(255,252,220,0)');
   ctx.fillStyle=rg;ctx.beginPath();
   ctx.moveTo(x0,0);ctx.lineTo(x0+34,0);
   ctx.lineTo(x0+120,H);ctx.lineTo(x0+40,H);ctx.closePath();ctx.fill()}
  ctx.restore()}
 // seabed with sand ripples, rocks and seaweed silhouettes
 const ground=(x0,z0,x1,z1,fill)=>{const sx=8,sz=8;
  for(let i=0;i<sx;i++)for(let j=0;j<sz;j++){
   const a0=x0+(x1-x0)*i/sx,a1=x0+(x1-x0)*(i+1)/sx;
   const b0=z0+(z1-z0)*j/sz,b1=z0+(z1-z0)*(j+1)/sz;
   const pts=[[a0,-8,b0],[a1,-8,b0],[a1,-8,b1],[a0,-8,b1]]
    .map(p=>proj(p[0],p[1],p[2]));
   if(pts.some(p=>!p))continue;
   ctx.beginPath();pts.forEach((p,k)=>k?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));
   ctx.closePath();ctx.fillStyle=fill;ctx.fill()}};
 if(!diveIm)ground(trip.x-90,trip.z-20,trip.x+90,trip.z+110,
  'rgb('+Math.round(196*dim)+','+Math.round(178*dim)+','+Math.round(138*dim)+')');
 const items=[];
 const add=(x,z,fn)=>{const d=Math.hypot(x-trip.x,z-trip.z);
  if(d<80)items.push({d,fn})};
 for(let ci=-5;ci<=5;ci++)for(let cj=-1;cj<=7;cj++){
  const cellX=Math.floor(trip.x/14)+ci,cellZ=Math.floor(trip.z/14)+cj;
  const gx=cellX*14+_tripHash(cellX*31+cellZ*7+1)*12,
   gz=cellZ*14+_tripHash(cellX*17+cellZ*13+2)*12;
  if(gz<82)continue;
  const i=cellX*7+cellZ;
  add(gx,gz,()=>{const p=proj(gx,-8,gz);if(!p)return;const s=p[2];
   ctx.fillStyle='rgba(38,66,66,'+(.75*dim+.2)+')';ctx.beginPath();
   ctx.ellipse(p[0],p[1],(1.2+_tripHash(i)*1.8)*s,(.6+_tripHash(i+3)*.8)*s,
    0,Math.PI,0);ctx.fill();
   ctx.fillStyle='rgba(255,255,255,'+(.13*dim)+')';ctx.beginPath();
   ctx.ellipse(p[0]-.4*s,p[1]-.5*s,.8*s,.3*s,-.4,0,7);ctx.fill()})}
 for(let ci=-4;ci<=4;ci++)for(let cj=0;cj<=6;cj++){
  const cellX=Math.floor(trip.x/17)+ci,cellZ=Math.floor(trip.z/17)+cj;
  const gx=cellX*17+_tripHash(cellX*23+cellZ*11+4)*14,
   gz=cellZ*17+_tripHash(cellX*19+cellZ*29+5)*14;
  if(gz<84)continue;
  const i=cellX*11+cellZ;
  add(gx,gz,()=>{const p=proj(gx,-8,gz);if(!p)return;const s=p[2];
   ctx.strokeStyle='rgba(30,110,80,'+(.8*dim+.15)+')';
   ctx.lineWidth=Math.max(1.6,.16*s);ctx.lineCap='round';
   for(let k=-1;k<=1;k++){ctx.beginPath();ctx.moveTo(p[0]+k*.3*s,p[1]);
     ctx.quadraticCurveTo(p[0]+k*.5*s+Math.sin(t*1.3+i+k)*.3*s,p[1]-1.1*s,
     p[0]+k*.35*s+Math.sin(t*1.6+i*2+k)*.55*s,p[1]-2.1*s);ctx.stroke()}})}
 items.sort((a,b)=>b.d-a.d).forEach(it=>it.fn());
 // fish around you, real size and distance, soft blue haze with depth
 if(window.drawPersonSprite){
  const sorted=[...(trip.fish||[])].sort((a,b)=>
   Math.hypot(b.x-trip.x,b.z-trip.z)-Math.hypot(a.x-trip.x,a.z-trip.z));
  for(const f of sorted){
   const p=proj(f.x,-f.depth,f.z);if(!p)continue;
   const wPx=Math.min(150,f.len*p[2]);
   const hPx=Math.max(5,Math.min(80,wPx*f.hr*1.9));
   const alpha=clamp(.96-p[3]/70,.35,.96);
   let rel=f.heading-look;while(rel>Math.PI)rel-=Math.PI*2;
   while(rel<-Math.PI)rel+=Math.PI*2;
   drawPersonSprite(f.id,p[0],p[1]+hPx/2,hPx,Math.sin(rel)<0,alpha,
    {rot:Math.sin(t*2.1+f.ph)*.05})}}
 // marine snow + your bubbles rising
 ctx.fillStyle='rgba(255,255,255,.5)';
 for(let i=0;i<36;i++){const bx=((i*131+t*9)%W+W)%W,
   by=((i*83+t*14)%H+H)%H;ctx.fillRect(bx,by,1.8,1.8)}
 ctx.strokeStyle='rgba(255,255,255,.65)';ctx.lineWidth=1.4;
 for(let i=0;i<7;i++){const bx=W*.56+Math.sin(t*3+i*2)*10,
   by=H-((t*90+i*57)%(H*.75));
  ctx.beginPath();ctx.arc(bx,by,2.5+(i%3),0,7);ctx.stroke()}
 // blue depth vignette + air gauge (one small chip, no text pile-up)
 const vg=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*.34,W/2,H/2,
  Math.max(W,H)*.78);
 vg.addColorStop(0,'rgba(0,30,60,0)');
 vg.addColorStop(1,'rgba(0,24,52,'+(.34+trip.depth*.03)+')');
 ctx.fillStyle=vg;ctx.fillRect(0,0,W,H);
 drawTripMap(W,H);
 ctx.save();ctx.textAlign='left';ctx.font='700 12px sans-serif';
 const chip='深さ '+trip.depth.toFixed(1)+'m｜息 '+Math.max(0,Math.ceil(trip.air))+'秒';
 const cw=ctx.measureText(chip).width+24;
 ctx.fillStyle=trip.air<10?'rgba(120,30,20,.82)':'rgba(8,28,44,.72)';
 rr(12,88,cw,28,14);ctx.fill();
 ctx.fillStyle='#fdf6e3';ctx.fillText(chip,24,106);
 ctx.fillStyle='rgba(255,255,255,.22)';rr(12,122,150,10,5);ctx.fill();
 ctx.fillStyle=trip.air<10?'#e85a4a':'#7fd4f7';
 rr(12,122,150*clamp(trip.air/45,0,1),10,5);ctx.fill();
 ctx.fillStyle='rgba(255,255,255,.22)';rr(12,138,150,8,4);ctx.fill();
 ctx.fillStyle='#bfe6f7';rr(12,138,150*clamp(trip.depth/7.5,0,1),8,4);ctx.fill();
 ctx.restore()}
// Seated on the manpuku-orca sofa: the round white belly fills the
// lower view, black flippers at the sides, so it reads as sitting ON
// the belly. Drawn over the room view, never blocking the table.
function drawManpukuBellySeat(W,H,t){
 const breathe=Math.sin(t*1.5)*H*.004;
 ctx.save();
 const belly=ctx.createRadialGradient(W/2,H*1.12,H*.10,W/2,H*1.12,H*.78);
 belly.addColorStop(0,'#ffffff');belly.addColorStop(.72,'#f4f1ea');
 belly.addColorStop(1,'#d9d4c8');
 ctx.fillStyle=belly;ctx.beginPath();
 ctx.ellipse(W/2,H*1.10+breathe,W*.62,H*.34,0,Math.PI,0);ctx.fill();
 ctx.strokeStyle='rgba(190,182,168,.55)';ctx.lineWidth=2;
 [.86,.93].forEach(f=>{ctx.beginPath();
  ctx.ellipse(W/2,H*1.10+breathe,W*.62*f,H*.34*f,0,Math.PI*1.08,Math.PI*1.92);
  ctx.stroke()});
 // plush fuzz speckle
 ctx.fillStyle='rgba(210,204,192,.5)';
 for(let i=0;i<26;i++){const fx=((i*73)%100)/100,
   fy=.84+((i*41)%100)/100*.14;
  ctx.fillRect(W*fx,H*fy+breathe,2.4,1.6)}
 // black flippers resting at both sides
 [-1,1].forEach(sd=>{ctx.fillStyle='#1d232b';ctx.beginPath();
  ctx.ellipse(W/2+sd*W*.44,H*.94+breathe,W*.13,H*.055,sd*.5,0,7);ctx.fill();
  ctx.fillStyle='rgba(255,255,255,.14)';ctx.beginPath();
  ctx.ellipse(W/2+sd*W*.42,H*.925+breathe,W*.09,H*.028,sd*.5,0,7);ctx.fill()});
 ctx.restore()}
