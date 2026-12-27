// Photoreal sprites (AI-generated, chroma-keyed) + real photo backgrounds (Wikimedia Commons, see CREDITS.md)
// Pseudo open-world: connected aquarium hall you walk through by dragging.
(function(){
const EXACT=['coral-0','coral-1','coral-11','coral-12','coral-13','coral-14','coral-16','coral-17','coral-19','coral-20',
'pacific-0','pacific-1','pacific-2','pacific-3','pacific-4','pacific-5','pacific-12','pacific-13','pacific-16','pacific-20',
'fresh-0','fresh-1','fresh-2','fresh-3','fresh-4','fresh-6','fresh-7','fresh-8','fresh-20',
'deep-0','deep-1','deep-2','deep-3','deep-4','deep-5','deep-6','deep-7','deep-8','deep-9','deep-10','deep-11','deep-12','deep-13','deep-14','deep-15','deep-16','deep-17','deep-18','deep-19','arctic-0','arctic-1','arctic-4','arctic-5','arctic-9','arctic-17',
'antarctic-17','river-4','river-18',
'river-0','river-1','river-2','river-3','river-6','river-7','river-14','river-20','fresh-5','fresh-9','fresh-11','fresh-15','fresh-18',
'coral-2','coral-3','coral-6','coral-9','coral-10','coral-21','pacific-6','pacific-8','pacific-9','pacific-10','pacific-11','pacific-19',
'arctic-2','arctic-3','arctic-7','arctic-8','arctic-10','arctic-11','arctic-12','arctic-14','antarctic-6','antarctic-7','antarctic-8','antarctic-9','antarctic-14','antarctic-15'];
const imgCache={};
const EXACT_SET=new Set(EXACT);
const spriteMemo=new Map();
const tintCache=new Map(); // pre-filtered sprite variants: ctx.filter per fish per frame is the #1 iOS cost
function tintedSprite(name,im,filter){
 const key=name+'|'+filter;
 let c=tintCache.get(key); if(c)return c;
 const maxW=512,sc=Math.min(1,maxW/im.naturalWidth);
 c=document.createElement('canvas');
 c.width=Math.max(1,Math.round(im.naturalWidth*sc));
 c.height=Math.max(1,Math.round(im.naturalHeight*sc));
 const g=c.getContext('2d'); g.filter=filter; g.drawImage(im,0,0,c.width,c.height);
 if(tintCache.size>140)tintCache.delete(tintCache.keys().next().value);
 tintCache.set(key,c); return c}
function img(src){if(!imgCache[src]){const i=new Image();i.decoding='async';i.src=src;imgCache[src]=i}return imgCache[src]}
function hash(s){let h=0;for(const c of s)h=(h*31+c.charCodeAt(0))%360;return h}
function spriteFor(sp,mode){
 const mk=sp.id+'|'+(mode||''); const memo=spriteMemo.get(mk);
 if(memo!==undefined)return memo;
 const r=spriteForRaw(sp,mode); spriteMemo.set(mk,r); return r}
function spriteForRaw(sp,mode){
 // All 143 species have a dedicated sprite (penguins land+swim).
 // No near-relative reuse: clione is a pteropod, not a jellyfish, and
 // every seal/penguin/whale keeps its own markings in every view.
 if(sp.type==='penguin')return sp.id+(mode==='land'?'-land':'-swim');
 return sp.id;
}
window.photoSpriteFor=spriteFor;
// Photoreal people (AI-generated, chroma-keyed): visitors + show trainer.
window.drawPersonSprite=function(name,x,baseY,heightPx,flip,alpha,opts){
 const im=img('assets/sprites/'+name+'.webp');
 if(!im.complete||!im.naturalWidth)return false;
 const ar=im.naturalWidth/im.naturalHeight,dh=heightPx,dw=dh*ar;
 ctx.save();ctx.globalAlpha=alpha==null?1:alpha;
 // cheap ellipse contact shadow instead of shadowBlur (very slow on iOS)
 ctx.fillStyle='rgba(0,0,0,.38)';ctx.beginPath();
 ctx.ellipse(x,baseY+dh*.012,dw*.34,Math.max(1.5,dh*.022),0,0,7);ctx.fill();
 const rot=opts&&opts.rot||0;
 ctx.translate(x,baseY);ctx.rotate(rot);
 if(flip)ctx.scale(-1,1);
 ctx.drawImage(im,-dw/2,-dh,dw,dh);
 ctx.restore();return true};
window.drawTrainerSprite=function(x,baseY,heightPx,pose,t){
 const name=pose==='ride'||pose==='fly'?'trainer-ride':pose==='swim'?'trainer-swim':pose==='kneel'?'trainer-kneel':'trainer-signal';
 const sway=pose==='wave'?Math.sin(t*4.5)*.03:Math.sin(t*1.8)*.012;
 ctx.save();ctx.translate(x,baseY);ctx.rotate(sway);ctx.translate(-x,-baseY);
 const ok=window.drawPersonSprite(name,x,baseY,heightPx,false,1);
 ctx.restore();return ok};
let peopleQueued=false;
window.preloadPeople=function(){if(peopleQueued)return;peopleQueued=true;
 const idle=window.requestIdleCallback||(f=>setTimeout(f,500));
 idle(()=>{for(let i=0;i<8;i++){img('assets/sprites/visitor-back-'+i+'.webp');img('assets/sprites/visitor-'+i+'.webp')}},{timeout:2000})};
window.preloadTrainers=function(){['trainer-signal','trainer-swim','trainer-ride','trainer-kneel']
 .forEach(n=>img('assets/sprites/'+n+'.webp'))};
window.drawPhotoSprite=function(e,w,h,t){
 const name=e.manpuku?'manpuku-orca':spriteFor(e.sp,e.mode);if(!name)return false;
 const im=img('assets/sprites/'+name+'.webp?v=62');
 if(!im.complete||!im.naturalWidth)return false;
 const exact=true; // dedicated sprite for every species
 const ar=im.naturalWidth/im.naturalHeight;
 // w/h already carry the strict linear real size; never inflate a small
 // species to a minimum. Only shrink if the sprite is far taller than the
 // species' real body height.
 let dw=w,dh=dw/ar;
 // w is the real reference length at this distance; do not shrink it just
 // because the sprite's fins/tentacles make it taller than the body core.
 const maxH=e.manpuku?Math.max(h*2.1,w*0.75):Math.max(h*1.80,w*0.78); // keep real length; only extreme fins shrink it
 if(dh>maxH){dh=maxH;dw=dh*ar}
 // Corridor projection: w is the foreshortened body length along the
 // tank axis and h the true body height. A side-profile plane seen
 // obliquely compresses in length only, so draw exactly w x h instead
 // of shrinking the height away with the length.
 if(e.flat){dw=w;dh=h}
 ctx.save();ctx.scale(e.dir,1);
 // Undulation matched to the animal: giants sway slowly, small fish flick.
 const wf=e.sp.size>300?1.1:e.sp.size>80?1.7:e.sp.size>25?2.4:3.2;
 const wp=e.wagPh!=null?e.wagPh:t*wf+e.ph; // tail beat follows swim speed
 const giant=e.sp.size>=500;
 const isBird=e.sp.type==='bird';
 ctx.rotate(Math.sin(wp*.7)*(e.manpuku?0.014:giant?0.010:isBird?0.006:0.035));
 const wag=Math.sin(wp);
 // birds do not undulate like fish: no body shear in any pose
 ctx.transform(1,0,wag*(e.manpuku?.005:giant?.004:isBird?0:e.sp.size>150?.014:.024),1,0,0);
 const depth=e.depth||0.75;
 // Water attenuation quantized to 4 depth buckets and baked into a cached
 // offscreen sprite once, instead of ctx.filter+blur on every fish/frame.
 const bucket=depth<.42?0:depth<.62?1:depth<.82?2:3;
 const att=[.68,.48,.28,.10][bucket];
 let f='';
 if(!exact)f+='hue-rotate('+(hash(e.sp.id)%56-28)+'deg) saturate(1.03) ';
 f+='saturate('+(1.12-att*.5).toFixed(2)+') brightness('+(1.02+att*.10).toFixed(2)+') contrast('+(1.04-att*.14).toFixed(2)+')';
 if(bucket===0)f+=' blur(1.2px)'; else if(bucket===1)f+=' blur(.5px)';
 const src=tintedSprite(name,im,f);
 // Body undulation: draw the sprite in vertical slices whose vertical
 // offset grows toward the tail, so the body visibly bends and the
 // tail/fins sweep instead of a flat picture sliding across. The head
 // stays nearly still, giants bend slowly and shallowly, land poses
 // and the manpuku plush do not bend, jellyfish pulse instead.
 const perf=window.__perfLevel||0;
 if(isBird&&!e.manpuku){
  // Perch / float / fly only -- never the swimming slice undulation.
  // Wings are drawn behind the body: flapping in flight, spread out
  // to dry while perched (cormorant behaviour), folded while floating.
  const pose=e.birdPose||'perch';
  const wing=(sx,sy,ex,ey,alpha)=>{
   ctx.save();ctx.globalAlpha=alpha;ctx.fillStyle='#18222c';
   ctx.beginPath();ctx.moveTo(sx,sy);
   ctx.quadraticCurveTo((sx+ex)/2,(sy+ey)/2-dh*.16,ex,ey);
   ctx.quadraticCurveTo((sx+ex)/2+dw*.06,(sy+ey)/2+dh*.20,
    sx+dw*.16,sy+dh*.24);
   ctx.closePath();ctx.fill();
   ctx.strokeStyle='rgba(190,215,230,.35)';ctx.lineWidth=1.1;
   for(let i=1;i<=3;i++){ctx.beginPath();ctx.moveTo(sx,sy+dh*.04*i);
    ctx.quadraticCurveTo((sx+ex)/2,(sy+ey)/2-dh*.10+dh*.05*i,
     ex+(sx-ex)*i*.14,ey+(sy-ey)*i*.10);ctx.stroke()}
   ctx.restore()};
  if(pose==='fly'){
   const flap=Math.sin(e.flapPh!=null?e.flapPh:wp);
   wing(-dw*.02,-dh*.10,-dw*.62,-dh*(.30+.52*flap),.72); // far wing
   ctx.drawImage(src,-dw/2,-dh/2,dw,dh);
   wing(dw*.02,-dh*.02,-dw*.78,-dh*(.02+.58*flap),.96); // near wing
  }else if(pose==='perch'&&(e.wingDry||0)>.03){
   const wd=e.wingDry;
   wing(-dw*.04,-dh*.06,-dw*(.30+.62*wd),dh*(.02+.10*wd),.9);
   wing(dw*.10,-dh*.04,dw*(.34+.52*wd),dh*(.06+.08*wd),.9);
   ctx.drawImage(src,-dw/2,-dh/2,dw,dh);
  }else if(pose==='float'){
   ctx.rotate(Math.sin(t*1.35+e.ph)*.018); // gentle roll on the ripple
   // crop the standing legs away: the belly sits in the waterline
   ctx.drawImage(src,0,0,src.width,src.height*.78,
    -dw/2,-dh/2,dw,dh*.78);
  }else{
   ctx.drawImage(src,-dw/2,-dh/2,dw,dh);
  }
 }else if(e.sp.type==='pteropod'&&!e.manpuku){
  // clione: two wing-like parapodia flap; the body bobs, never pulses
  // like a jellyfish bell and has no tentacles
  const flap=Math.sin(wp*2.2);
  ctx.translate(0,Math.sin(wp*2.2-.7)*dh*.05);ctx.rotate(flap*.06);
  ctx.scale(1+.10*flap,1-.04*flap);
  ctx.drawImage(src,-dw/2,-dh/2,dw,dh);
 }else if(e.sp.type==='jelly'&&!e.manpuku){
  const pulse=Math.sin(wp*1.4);
  ctx.scale(1-.05*pulse,1+.07*pulse);
  ctx.drawImage(src,-dw/2,-dh/2,dw,dh);
 }else if(e.mode==='land'&&!e.manpuku&&(e.gaitAmp||0)>.03&&perf<2){
  // Walking, not sliding: the body bobs/rolls with weight shift while
  // the leg band steps alternately front/back. gaitPh is tied to the
  // distance travelled by the caller, so feet do not skate.
  const gp=e.gaitPh||0,ga=Math.min(1,e.gaitAmp),kind=e.gaitKind||'quad';
  const bob=-Math.abs(Math.sin(gp))*(kind==='seal'?dh*.012:dh*.030)*ga;
  const roll=(kind==='penguin'?Math.sin(gp)*.075:Math.sin(gp)*.028)*ga;
  const pitch=(kind==='seal'?Math.sin(gp)*.05:Math.sin(gp*2)*.012)*ga;
  ctx.translate(0,bob);ctx.rotate(roll+pitch);
  const N=12,sw=src.width/N;
  const legBand=kind==='penguin'?.80:kind==='seal'?.62:.66;
  for(let i=0;i<N;i++){
   const u=(i+.5)/N;              // 0 tail .. 1 head (sprite faces right)
   const front=u>.5?1:-1;
   const step=Math.sin(gp+(front>0?0:Math.PI));
   const lift=Math.max(0,Math.cos(gp+(front>0?0:Math.PI)));
   const dx=(kind==='seal'?Math.sin(gp-u*3.2)*dw*.020:step*dw*.030)*ga;
   const dy=-(kind==='seal'?0:lift*dh*.045)*ga;
   ctx.drawImage(src,i*sw,0,sw+1,src.height*legBand,
    -dw/2+i*dw/N,-dh/2,dw/N+1,dh*legBand);
   ctx.drawImage(src,i*sw,src.height*legBand,sw+1,src.height*(1-legBand),
    -dw/2+i*dw/N+dx,-dh/2+dh*legBand+dy,dw/N+1,dh*(1-legBand));
  }
 }else if(e.manpuku||e.mode==='land'||dw<34||perf>=2){
  ctx.drawImage(src,-dw/2,-dh/2,dw,dh);
 }else{
  // Swimming body: vertical slices whose offset grows toward the tail,
  // so the body bends and the tail fin sweeps/beats; mid-body slices
  // carry the pectoral-fin flap. Small fish bend too (dw>=34).
  const N=dw<60?7:(perf>=1?9:13);
  const amp=dh*(giant?.026:e.sp.size>150?.040:.055)
   *(e.sp.land?.5:1);
  const flap=(e.flap||0)*dh*.10*Math.sin(wp*.5);
  const sw=src.width/N;
  for(let i=0;i<N;i++){
   const u=(i+.5)/N;              // 0 tail .. 1 head (sprite faces right)
   const tail=Math.pow(1-u,1.6);
   const oy=Math.sin(wp-u*2.4)*amp*tail+Math.sin(wp*.7)*amp*.18
    +flap*Math.sin(Math.PI*u);
   const hs=1+Math.sin(wp-2.4)*.13*tail*tail; // tail-fin height beat
   ctx.drawImage(src,i*sw,0,sw+1,src.height,
    -dw/2+i*dw/N,oy-dh*hs/2,dw/N+1,dh*hs);
  }
 }
 ctx.restore();return true;
};
const BG={river:'assets/bg/river.jpg',fresh:'assets/bg/fresh.jpg',coral:'assets/bg/coral.jpg',pacific:'assets/bg/pacific.jpg?v=32',deep:'assets/bg/deep.jpg',arctic:'assets/bg/arctic.jpg',antarctic:'assets/bg/antarctic.jpg?v=42'};
window.drawPhotoBg=function(W,H,waterY,t,cur,a,walkFrac,par){
 const im=img(BG[cur]);if(!im.complete||!im.naturalWidth)return false;
 // back wall plane: oversized so gaze/approach parallax never shows an edge;
 // it moves least of all layers, fish and foreground move more.
 const ap=par&&par.ap||0,yaw=par&&par.yaw||0;
 // compensate the tank transform so the back-wall photo is not stretched:
 // cover the visible glass area in screen px, then convert to tank coords
 const tx=par&&par.tx||1,ty=par&&par.ty||1;
 const scale=Math.max(W*1.3/im.naturalWidth,H*1.12/im.naturalHeight);
 const dw=im.naturalWidth*scale/tx,dh=im.naturalHeight*scale/ty;
 const px=W/2-dw/2-yaw*W*.05;
 if(cur==='fresh'||cur==='antarctic'||cur==='arctic'){
  // Align the photo's own waterline (fresh 37%, antarctic exhibit pool
  // 50% down the image) with the tank's
  // waterY, and cover the glass window (W*tx x H*ty screen px) instead of
  // the whole screen: otherwise the cover-crop puts the shore far above
  // waterY and land animals (capybara) float over grass/sky.
  const sc=Math.max(W*tx/im.naturalWidth,H*ty/im.naturalHeight)*1.10;
  const fw=im.naturalWidth*sc/tx,fh=im.naturalHeight*sc/ty;
  const fx=W/2-fw/2-yaw*W*.05+(cur==='arctic'?-W*.16:0); // arctic: iceberg to the side, dark open water centre-stage
  const fy=waterY-(im.naturalHeight*(cur==='antarctic'?.50:cur==='arctic'?.36:.37)*sc)/ty;
  ctx.drawImage(im,fx,fy,fw,fh);
 }else ctx.drawImage(im,px,(H-dh)/2,dw,dh);
 if(cur==='deep'){ctx.fillStyle='rgba(2,10,24,.10)';ctx.fillRect(0,0,W,H)}
 if(cur==='arctic'){ // tone the white ice down so white animals read against it
  const ag=ctx.createLinearGradient(0,0,0,waterY);
  ag.addColorStop(0,'rgba(70,120,165,.20)');ag.addColorStop(1,'rgba(40,90,140,.34)');
  ctx.fillStyle=ag;ctx.fillRect(0,0,W,waterY);
  ctx.fillStyle='rgba(8,44,84,.22)';ctx.fillRect(0,waterY,W,H-waterY)}
 // water tint so creatures sit in the same water
 const gk=cur+'|'+Math.round(waterY)+'|'+Math.round(H);
 if(drawPhotoBg._gk!==gk){drawPhotoBg._gk=gk;
  const g=ctx.createLinearGradient(0,waterY,0,H);
  g.addColorStop(0,cur==='deep'?'rgba(20,60,110,.10)':'rgba(90,190,230,.16)');g.addColorStop(1,cur==='deep'?'rgba(0,4,14,.38)':'rgba(4,40,80,.42)');
  drawPhotoBg._g=g;
  const g2=ctx.createLinearGradient(0,0,0,waterY);
  g2.addColorStop(0,'rgba(255,255,255,.05)');g2.addColorStop(1,'rgba(255,255,255,0)');
  drawPhotoBg._g2=g2}
 ctx.fillStyle=drawPhotoBg._g;ctx.fillRect(0,waterY,W,H-waterY);
 if(a.land){ctx.fillStyle=drawPhotoBg._g2;ctx.fillRect(0,0,W,waterY)}
 return true;
};
// All 22 decorations are generated photorealistic-style sprites
// (not real photographs; see CREDITS.md). Same sprite in the tank,
// the walking view and the decoration list.
const DECOR_PHOTO={'サンゴ':'decor-d0','岩':'decor-d1','流木':'decor-d2',
'水草':'decor-d3','貝殻':'decor-d4','宝箱':'decor-d5','沈没船':'decor-d6',
'トンネル':'decor-d7','アーチ':'decor-d8','イソギンチャク':'decor-d9',
'海藻':'decor-d10','砂山':'decor-d11','氷山':'decor-d12','雪だるま':'decor-d13',
'滝':'decor-d14','橋':'decor-d15','灯台':'decor-d16','気泡柱':'decor-d17',
'光の柱':'decor-d18','洞窟':'decor-d19','柱':'decor-d20','ボール':'decor-d21'};
window.drawPhotoDecor=function(name,t){
 const f=DECOR_PHOTO[name];if(!f)return false;
 const im=img('assets/sprites/'+f+'.webp');
 if(!im.complete||!im.naturalWidth)return false;
 const ar=im.naturalWidth/im.naturalHeight,dw=150,dh=dw/ar;
 ctx.save();
 if(name==='サンゴ'||name==='イソギンチャク'||name==='水草'||name==='海藻')
  ctx.rotate(Math.sin(t*.9)*.02); // flexible pieces sway in the current
 if(name==='ボール')ctx.translate(0,Math.sin(t*1.3)*2.5); // gentle bob
 ctx.fillStyle='rgba(2,16,30,.34)';ctx.beginPath();
 ctx.ellipse(3,-1,dw*.40,8,0,0,7);ctx.fill();
 ctx.fillStyle='rgba(2,16,30,.18)';ctx.beginPath();
 ctx.ellipse(5,1,dw*.50,10,0,0,7);ctx.fill();
 ctx.drawImage(im,-dw/2,-dh,dw,dh);
 // same water as the fish: top light, caustic dapples, depth tint
 const tl=ctx.createLinearGradient(0,-dh,0,0);
 tl.addColorStop(0,'rgba(210,245,255,.20)');
 tl.addColorStop(.55,'rgba(210,245,255,0)');
 tl.addColorStop(1,'rgba(4,30,55,.18)');
 ctx.fillStyle=tl;ctx.beginPath();
 ctx.ellipse(0,-dh/2,dw*.52,dh*.54,0,0,7);ctx.fill();
 if((window.__perfLevel||0)<2){
  ctx.globalAlpha=.13;ctx.strokeStyle='#fff8dc';
  ctx.lineWidth=2.2;ctx.lineCap='round';
  for(let i=0;i<3;i++){const yy=-dh*.78+i*dh*.30;
   ctx.beginPath();
   for(let x=-dw*.42;x<=dw*.42;x+=dw*.09)
    ctx.lineTo(x,yy+Math.sin(x*.06+t*2.1+i*1.9)*3.2);
   ctx.stroke()}
  ctx.globalAlpha=1}
 // living details so the pieces sit in the same water as the fish
 if(name==='気泡柱'){ctx.strokeStyle='rgba(230,250,255,.75)';ctx.lineWidth=1.2;
  for(let i=0;i<14;i++){const f=(t*.22+i/14)%1;
   ctx.beginPath();ctx.arc(Math.sin(i*7.3+t*2)*dw*.16,-dh*f,
    1.5+f*3.2,0,7);ctx.stroke()}}
 else if(name==='光の柱'){ctx.globalAlpha=.10+.05*Math.sin(t*2.3);
  const lg=ctx.createLinearGradient(0,-dh,0,0);
  lg.addColorStop(0,'rgba(255,236,180,.9)');lg.addColorStop(1,'rgba(255,236,180,0)');
  ctx.fillStyle=lg;ctx.beginPath();
  ctx.ellipse(0,-dh/2,dw*.42,dh*.52,0,0,7);ctx.fill();ctx.globalAlpha=1}
 else if(name==='滝'){ctx.strokeStyle='rgba(235,250,255,.4)';ctx.lineWidth=1.6;
  for(let i=0;i<5;i++){const xx=(i-2)*dw*.09;
   ctx.beginPath();ctx.moveTo(xx,-dh*.72);
   ctx.quadraticCurveTo(xx+Math.sin(t*6+i)*2,-dh*.4,xx*1.6,-dh*.06);ctx.stroke()}}
 else if(name==='灯台'){const pu=.5+.5*Math.sin(t*1.7);
  ctx.globalAlpha=.16+.14*pu;ctx.fillStyle='#ffe9a8';ctx.beginPath();
  ctx.arc(0,-dh*.93,dw*.30,0,7);ctx.fill();ctx.globalAlpha=1}
 else if(name==='氷山'||name==='雪だるま'){
  ctx.fillStyle='rgba(255,255,255,.8)';
  for(let i=0;i<7;i++){const sx=Math.sin(i*12.9)*dw*.36,
    sy=-dh*(.25+((i*37)%60)/100);
   ctx.globalAlpha=.25+.55*Math.abs(Math.sin(t*1.8+i*2.4));
   ctx.fillRect(sx-1,sy,2,2)}ctx.globalAlpha=1}
 ctx.restore();return true;
};
// dex / gacha thumbnails: real sprite photo
const origSpeciesArt=window.speciesArt;
window.speciesArt=function(sp,got){
 const name=spriteFor(sp,'water');
 if(name&&got)return '<img loading="lazy" decoding="async" src="assets/sprites/'+name+'.webp?v=62" alt="" style="width:100%;height:74px;object-fit:contain;background:linear-gradient(#7fd0ee,#146b9c);border-radius:11px;display:block">';
 if(name&&!got)return '<img loading="lazy" decoding="async" src="assets/sprites/'+name+'.webp?v=62" alt="" style="width:100%;height:74px;object-fit:contain;background:linear-gradient(#7fd0ee,#146b9c);border-radius:11px;display:block;filter:brightness(0) opacity(.55)">';
 return origSpeciesArt?origSpeciesArt(sp,got):'';
};
const origDecorIcon=window.decorIcon;
window.decorIcon=function(name){
 const f=DECOR_PHOTO[name];
 if(f)return '<img loading="lazy" decoding="async" src="assets/sprites/'+f+'.webp?v=62" alt="" style="width:100%;height:74px;object-fit:contain;background:radial-gradient(120% 90% at 50% 0%,#bfeafb 0%,#4aa8cc 45%,#0f5578 100%);border-radius:11px;display:block;filter:saturate(1.08) contrast(1.05) drop-shadow(0 5px 5px rgba(2,20,36,.45))">';
 return origDecorIcon?origDecorIcon(name):'';
};
window.tutorialArt=function(i){
 const src=['assets/bg/coral.jpg','assets/bg/pacific.jpg?v=32','assets/bg/antarctic.jpg?v=42','assets/bg/fresh.jpg'][i]||'assets/bg/coral.jpg';
 return '<img decoding="async" src="'+src+'" alt="" style="width:100%;height:190px;object-fit:cover;border-radius:16px;display:block;box-shadow:0 8px 24px #0004">';
};
// preload current + neighbour backgrounds/sprites lazily
window.areaBgImg=function(id){return BG[id]?img(BG[id]):null};
// Only what the corridor/tank actually shows: the background plus the
// sprites of species the player owns in that area. Unowned species load
// lazily from the field guide / gacha thumbnails instead of up front.
let decorQueued=false;
window.preloadDecor=function(){if(decorQueued)return;decorQueued=true;
 const load=()=>Object.values(DECOR_PHOTO).forEach(f=>
  img('assets/sprites/'+f+'.webp?v=62'));
 if(window.requestIdleCallback)requestIdleCallback(load,{timeout:4000});
 else setTimeout(load,2500)};
window.preloadArea=function(areaId){window.preloadPeople();window.preloadDecor();
 if(BG[areaId])img(BG[areaId]);
 let owned=window.__ownedForPreload||{};
 (window.SPECIES||[]).filter(s=>s.area===areaId&&owned[s.id]>0).forEach(s=>{
  const n=spriteFor(s,'water');if(n)img('assets/sprites/'+n+'.webp?v=62');
  const n2=spriteFor(s,'land');if(n2&&n2!==n)img('assets/sprites/'+n2+'.webp?v=62')});
};
})();
