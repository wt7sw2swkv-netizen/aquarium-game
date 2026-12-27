// Realism drawing helpers (generated/drawn, no external photo assets)
const _hexCache={},_mixCache=new Map(),_palCache=new Map(),_tintCache=new Map();
function hexRgb(h){let v=_hexCache[h];if(v)return v;const s=h.replace('#','');
 const e=s.length===3?[...s].map(c=>c+c).join(''):s;
 v=[parseInt(e.slice(0,2),16),parseInt(e.slice(2,4),16),parseInt(e.slice(4,6),16)];
 _hexCache[h]=v;return v}
function mix(c1,c2,a){const k=c1+'|'+c2+'|'+a.toFixed(2);let v=_mixCache.get(k);
 if(v)return v;const A=hexRgb(c1),B=hexRgb(c2);
 v=`rgb(${A.map((x,i)=>Math.round(x+(B[i]-x)*a)).join(',')})`;
 if(_mixCache.size>600)_mixCache.clear();_mixCache.set(k,v);return v}
function shade(c,a){return a>0?mix(c,'#ffffff',a):mix(c,'#000000',-a)}
function palette(sp){
 const hit=_palCache.get(sp.id||sp.name);if(hit)return hit;
 const n=sp.name;let p={top:'#7fb7c9',mid:'#b8d8e2',belly:'#f4fbff',fin:'#6aa8bd',pattern:'none',pc:'#ffffff'};
 const set=(top,mid,belly,fin,pattern='none',pc='#fff')=>p={top,mid,belly,fin,pattern,pc};
 if(/クマノミ/.test(n))set('#ff6a1a','#ff8a2a','#ffb347','#ff7a22','bands','#ffffff');
 else if(/ナンヨウハギ/.test(n))set('#123a9e','#2456e8','#ffe93a','#1a3fae','patch','#0a1a3a');
 else if(/キイロハギ/.test(n))set('#e8b400','#ffd21f','#fff3a0','#f0c000');
 else if(/テトラ|デバスズメ|ルリスズメ/.test(n))set('#0a6ea8','#22b8e8','#c8f4ff','#35c4e8','stripe','#ff4757');
 else if(/チョウチョウウオ|キンチャクダイ|ハタタテ/.test(n))set('#f2c230','#ffe27a','#ffffff','#f2d060','bands','#222222');
 else if(/ディスカス|エンゼル|ベタ|グラミー|アピスト|シクリッド|パロット/.test(n))set('#c65a1e','#f28c28','#ffd8a8','#e87820','bands','#7a2e0e');
 else if(/グッピー|ラスボラ|オイカワ|カワムツ/.test(n))set('#2a7ab8','#7fd4e8','#ffffff','#ff8a5a','spots','#ff6a3a');
 else if(/アロワナ|ピラルク|ガーパイク|ポリプテルス|シーラカンス/.test(n))set('#5a4a2a','#9a7a3a','#d8c090','#7a5f2a','scales','#3a2e16');
 else if(/コイ|フナ|ドジョウ|プレコ|コリドラス|クラウンローチ/.test(n))set('#6a5a3a','#a88a5a','#e8d8b8','#8a6f42','spots','#4a3a22');
 else if(/ニジマス|ヤマメ|イワナ|アユ|ワカサギ|ハス|ウグイ|タモロコ|メダカ|ヨシノボリ|カジカ|アカザ/.test(n))set('#3a6a5a','#8ab8a0','#f0f8f0','#5a8a72','spots','#224433');
 else if(/ジンベエ/.test(n))set('#3a5a72','#6a8aa8','#e8f2f8','#527a96','spots','#ffffff');
 else if(/シャチ/.test(n))set('#0a0f16','#1c2733','#ffffff','#141e28','patch','#ffffff');
 else if(/シロイルカ|クリオネ|コオリウオ/.test(n))set('#d8e6ee','#f2f8fb','#ffffff','#c8dce8');
 else if(/イルカ|イッカク/.test(n))set('#4a7a9e','#7fb3d5','#eef8ff','#5f96bd');
 else if(/クジラ|マッコウ|ザトウ|ミンク|ホッキョクグジラ/.test(n))set('#2e4a66','#527a96','#d8e8f2','#3d6484','patch','#ffffff');
 else if(/サメ|ラブカ|ミツクリ/.test(n))set('#5a6f7f','#8fa8b8','#f2f7fa','#718a9c');
 else if(/マグロ|カツオ|ブリ|サバ|アジ|イワシ|サンマ|ニシン|マダラ|マガレイ|オヒョウ|ホッキョクイワナ/.test(n))set('#1e4a72','#5a96bd','#eef8ff','#3a729e','stripe','#123a5a');
 else if(/マンボウ/.test(n))set('#7a8a96','#b8c4cc','#eef2f4','#96a8b2','spots','#5a6a74');
 else if(/タチウオ|リュウグウ|カジキ/.test(n))set('#8aa8b8','#d8e8f0','#ffffff','#b8ccd8','stripe','#5a7a8c');
 else if(/ウツボ|アナゴ|チンアナゴ|ニシキアナゴ|ヌタウナギ|フクロウナギ/.test(n))set('#8a6a3a','#c8a86a','#f2e4c0','#a88850','bands','#5a4020');
 else if(/アンコウ|ホウライ|ハダカ|デメニギス|ギンザメ|アカグツ|ホテイ|ミズウオ/.test(n))set('#1c2e42','#33475b','#7a96ac','#24384e','spots','#bfe9ff');
 else if(/クラゲ|ボヤ|ユメナマコ|カイロウドウケツ/.test(n))set('#e88ab0','#f4a7c3','#ffe4ef','#f0b8d0');
 else if(/タコ|イカ|メンダコ/.test(n))set('#9e3a5a','#c65d7b','#f2c4d2','#b04a68','spots','#6e243e');
 else if(/エビ|ロブスター|イセエビ|オキアミ|グソクムシ/.test(n))set('#a82e1e','#e85a3a','#ffb08a','#c8432a','bands','#7a1e12');
 else if(/カメ/.test(n))set('#2f6b33','#4e9a51','#c8e6a8','#3d7f42','scales','#1e4a22');
 else if(/ペンギン/.test(n))set('#10161e','#22303e','#ffffff','#18242f','patch','#ffffff');
 else if(/アザラシ|セイウチ/.test(n))set('#6f7f8c','#9aa7b1','#e8eef2','#7f8f9c','spots','#4a5864');
 else if(/カワウソ/.test(n))set('#4a2e18','#7a5230','#c8a87a','#5f3f22');
 else if(/カピバラ/.test(n))set('#6b4a2a','#9a7448','#d8bc90','#7f5c36');
 else if(/クマ/.test(n))set('#e8ecee','#f7f9f7','#ffffff','#d8dee2');
 else if(/キツネ/.test(n))set('#dfe8ee','#f4f8fb','#ffffff','#c8d6e0');
 else if(/カワウ/.test(n))set('#141a20','#26313c','#5a6a76','#1c262f');
 else if(/サンショウウオ|イモリ/.test(n))set('#4a3f2a','#7a6a4a','#c8b890','#5f5238','spots','#2e2618');
 else if(/ヒトデ|ウニ/.test(n))set('#c85a2a','#f28c4a','#ffd0a8','#d96f36','spots','#8a3a16');
 else if(sp.type==='discus')set('#c65a1e','#f28c28','#ffd8a8','#e87820','bands','#7a2e0e');
 else if(sp.type==='shark')set('#5a6f7f','#8fa8b8','#f2f7fa','#718a9c');
 else if(sp.type==='whale')set('#2e4a66','#527a96','#d8e8f2','#3d6484');
 else if(sp.type==='jelly')set('#e88ab0','#f4a7c3','#ffe4ef','#f0b8d0');
 _palCache.set(sp.id||sp.name,p);return p;
}
function depthTint(col,depth){ // depth .25 far .. 1 near, quantized + cached
 const a=Math.round(Math.max(0,(0.85-depth))*0.55*20)/20;
 if(!a||col.startsWith('rgb'))return col;
 const k=col+'|'+a;let v=_tintCache.get(k);
 if(!v){try{v=mix(col,'#2a6a9e',a)}catch(e){v=col}_tintCache.set(k,v)}
 return v;
}
function eye(x,y,r){ctx.fillStyle='#f8fbff';ctx.beginPath();ctx.arc(x,y,r*1.25,0,7);ctx.fill();
 ctx.fillStyle='#1a2a3a';ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill();
 ctx.fillStyle='#05090f';ctx.beginPath();ctx.arc(x+r*.15,y,r*.62,0,7);ctx.fill();
 ctx.fillStyle='rgba(255,255,255,.95)';ctx.beginPath();ctx.arc(x-r*.3,y-r*.35,r*.32,0,7);ctx.fill();
 ctx.fillStyle='rgba(255,255,255,.55)';ctx.beginPath();ctx.arc(x+r*.35,y+r*.4,r*.16,0,7);ctx.fill()}
function bodyGrad(p,h,depth){const g=ctx.createLinearGradient(0,-h*.55,0,h*.55);
 g.addColorStop(0,depthTint(p.top,depth));g.addColorStop(.42,depthTint(p.mid,depth));
 g.addColorStop(.78,depthTint(p.belly,depth));g.addColorStop(1,depthTint(p.belly,depth));return g}
function scales(w,h,p,depth){if((window.__perfLevel||0)>=2||w<26)return;ctx.save();ctx.globalAlpha=.20;ctx.strokeStyle=depthTint(p.top,depth);ctx.lineWidth=Math.max(.7,h*.018);
 const sx=Math.max(6,w*.075),sy=Math.max(4,h*.13);
 for(let row=0;row<7;row++){const y=-h*.42+row*sy;for(let x=-w*.52+((row%2)*sx/2);x<w*.55;x+=sx){
  ctx.beginPath();ctx.arc(x,y,sx*.62,Math.PI*.08,Math.PI*.92);ctx.stroke()}}
 ctx.globalAlpha=.12;ctx.strokeStyle='#ffffff';
 for(let row=0;row<7;row++){const y=-h*.44+row*sy;for(let x=-w*.52+((row%2)*sx/2);x<w*.55;x+=sx){
  ctx.beginPath();ctx.arc(x,y-1,sx*.62,Math.PI*.15,Math.PI*.6);ctx.stroke()}}
 ctx.restore()}
function patternDraw(w,h,p,sp){ctx.save();
 if(p.pattern==='bands'){ctx.fillStyle=p.pc;ctx.globalAlpha=.92;
  [-.34,-.05,.24].forEach((fx,i)=>{ctx.beginPath();ctx.ellipse(w*fx,0,w*(i===1?.075:.06),h*.52,.12,0,7);ctx.fill()});
  ctx.globalAlpha=.85;ctx.strokeStyle='#1a1a1a';ctx.lineWidth=Math.max(1,h*.025);
  [-.34,-.05,.24].forEach(fx=>{ctx.beginPath();ctx.ellipse(w*fx,0,w*.082,h*.52,.12,0,7);ctx.stroke()})}
 else if(p.pattern==='stripe'){ctx.fillStyle=p.pc;ctx.globalAlpha=.75;
  ctx.beginPath();ctx.ellipse(-w*.02,-h*.05,w*.52,h*.09,0,0,7);ctx.fill();
  ctx.globalAlpha=.35;ctx.fillStyle='#fff';ctx.beginPath();ctx.ellipse(-w*.02,-h*.16,w*.5,h*.05,0,0,7);ctx.fill()}
 else if(p.pattern==='spots'){ctx.fillStyle=p.pc;ctx.globalAlpha=.55;
  let seed=0;for(const ch of sp.name)seed+=ch.charCodeAt(0);
  for(let i=0;i<26;i++){const fx=((seed*(i+7)*37)%100)/100-.5,fy=((seed*(i+3)*53)%100)/100-.5;
   ctx.beginPath();ctx.ellipse(w*fx,h*fy*.8,Math.max(1.2,w*.022),Math.max(1,h*.035),fx,0,7);ctx.fill()}}
 else if(p.pattern==='patch'){ctx.fillStyle=p.pc;ctx.globalAlpha=.95;
  ctx.beginPath();ctx.ellipse(w*.28,-h*.14,w*.17,h*.15,-.2,0,7);ctx.fill();
  ctx.beginPath();ctx.ellipse(-w*.05,h*.28,w*.42,h*.22,0,0,7);ctx.fill()}
 ctx.restore()}
function finShape(x,y,w,h,ang,col,alpha=.72){ctx.save();ctx.translate(x,y);ctx.rotate(ang);ctx.globalAlpha=alpha;
 const g=ctx.createLinearGradient(0,0,w,0);g.addColorStop(0,col);g.addColorStop(1,shade(col.startsWith('#')?col:'#7fb3d5',.35));
 ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(w*.55,-h*.55,w,0);ctx.quadraticCurveTo(w*.55,h*.45,0,h*.28);ctx.closePath();ctx.fill();
 ctx.globalAlpha=alpha*.55;ctx.strokeStyle='rgba(255,255,255,.7)';ctx.lineWidth=1;
 for(let i=1;i<5;i++){ctx.beginPath();ctx.moveTo(0,h*.08);ctx.quadraticCurveTo(w*.5,-h*.3+i*h*.13,w*.96,-h*.05+i*h*.06);ctx.stroke()}
 ctx.restore()}
function fur(w,h,p,n=46){if((window.__perfLevel||0)>=1)n=Math.min(n,22);ctx.save();ctx.globalAlpha=.28;ctx.lineWidth=1.1;
 for(let i=0;i<n;i++){const fx=((i*47)%100)/100-.5,fy=((i*31)%100)/100-.5;
  ctx.strokeStyle=i%2?shade(p.top.startsWith('#')?p.top:'#888',-.25):shade(p.mid.startsWith('#')?p.mid:'#aaa',.25);
  ctx.beginPath();ctx.moveTo(w*fx,h*fy);ctx.quadraticCurveTo(w*fx+5,h*fy+3,w*fx+10,h*fy+7);ctx.stroke()}
 ctx.restore()}

function rock(x,y,w,h,col,seed=1){ctx.save();ctx.translate(x,y);const g=ctx.createLinearGradient(0,-h,0,h);
 g.addColorStop(0,shade(col,.28));g.addColorStop(.55,col);g.addColorStop(1,shade(col,-.38));ctx.fillStyle=g;
 ctx.beginPath();ctx.moveTo(-w/2,h/2);
 for(let i=0;i<=6;i++){const fx=-w/2+w*i/6,fy=-h/2+Math.sin(seed*3+i*1.7)*h*.22+(i%2?h*.12:0);ctx.lineTo(fx,fy)}
 ctx.lineTo(w/2,h/2);ctx.closePath();ctx.fill();
 // faceted faces: lit plane, shaded plane, cracks, mineral speckle,
 // algae film near the base -- stone, not a flat silhouette
 ctx.globalAlpha=.30;ctx.fillStyle='rgba(255,255,255,.55)';
 ctx.beginPath();ctx.moveTo(-w*.42,h*.30);ctx.lineTo(-w*.18,-h*.34);
 ctx.lineTo(w*.05,-h*.10);ctx.lineTo(-w*.05,h*.38);ctx.closePath();ctx.fill();
 ctx.globalAlpha=.34;ctx.fillStyle='rgba(0,10,20,.65)';
 ctx.beginPath();ctx.moveTo(w*.08,-h*.18);ctx.lineTo(w*.40,-h*.02);
 ctx.lineTo(w*.46,h*.42);ctx.lineTo(w*.02,h*.42);ctx.closePath();ctx.fill();
 ctx.globalAlpha=.5;ctx.strokeStyle='rgba(10,24,34,.55)';ctx.lineWidth=1.1;
 for(let i=0;i<4;i++){ctx.beginPath();
  ctx.moveTo(-w*.34+i*w*.2,h*.30);
  ctx.lineTo(-w*.26+i*w*.19,-h*.05);
  ctx.lineTo(-w*.32+i*w*.21,-h*.30);ctx.stroke()}
 const perfR=(window.__perfLevel||0);
 if(perfR<2){for(let i=0;i<26;i++){
   const fx=((i*37+seed*11)%100)/100-.5,fy=((i*53+seed*7)%100)/100-.5;
   ctx.globalAlpha=.10+((i*7)%10)/70;
   ctx.fillStyle=i%3?'#ffffff':'#0a1c28';
   ctx.beginPath();ctx.ellipse(w*fx,h*fy*.72,1.6,1.1,fx,0,7);ctx.fill()}}
 ctx.globalAlpha=.20;ctx.fillStyle='#3f8a5e';
 for(let i=0;i<5;i++){ctx.beginPath();
  ctx.ellipse(-w*.36+i*w*.18,h*.36,w*.10,h*.10,0,0,7);ctx.fill()}
 ctx.globalAlpha=.25;ctx.strokeStyle='#fff';ctx.lineWidth=1.4;
 for(let i=0;i<5;i++){ctx.beginPath();ctx.moveTo(-w*.35+i*w*.16,h*.25);ctx.lineTo(-w*.2+i*w*.15,-h*.22);ctx.stroke()}
 ctx.globalAlpha=.35;ctx.fillStyle='rgba(0,0,0,.5)';ctx.beginPath();ctx.ellipse(0,h*.52,w*.55,h*.14,0,0,7);ctx.fill();ctx.restore()}
function kelp(x,y,h,t,col,seed){ctx.save();ctx.lineCap='round';
 for(let i=-2;i<=2;i++){
  const sway=Math.sin(t*.8+seed+i*1.7);
  const bx=x+i*9,tx=x+i*16+sway*h*.10;
  // blade: a filled, tapered ribbon with a lit edge and centre vein,
  // not a uniform stroke
  const grd=ctx.createLinearGradient(bx,y,tx,y-h);
  grd.addColorStop(0,shade(col.startsWith('#')?col:'#2e8a54',-.30));
  grd.addColorStop(.6,col);
  grd.addColorStop(1,shade(col.startsWith('#')?col:'#2e8a54',.30));
  ctx.globalAlpha=.88-Math.abs(i)*.10;ctx.fillStyle=grd;
  const w0=4.6-Math.abs(i)*.7;
  ctx.beginPath();ctx.moveTo(bx-w0,y);
  ctx.bezierCurveTo(bx-w0+sway*h*.04,y-h*.38,
   tx-w0*.4+Math.sin(t+seed+i)*7,y-h*.72,tx,y-h);
  ctx.bezierCurveTo(tx+w0*.4+Math.sin(t+seed+i)*7,y-h*.72,
   bx+w0+sway*h*.04,y-h*.38,bx+w0,y);
  ctx.closePath();ctx.fill();
  ctx.globalAlpha=.45;ctx.strokeStyle='rgba(230,255,235,.8)';
  ctx.lineWidth=1.1;ctx.beginPath();ctx.moveTo(bx,y-2);
  ctx.bezierCurveTo(bx+sway*h*.04,y-h*.38,
   tx+Math.sin(t+seed+i)*7,y-h*.72,tx,y-h+3);ctx.stroke();
  // leaflets with vein + highlight
  for(let k=1;k<5;k++){const ly=y-h*k/5,
    lx=bx+(tx-bx)*k/5+Math.sin(t+seed+k+i)*6;
   const side=k%2?1:-1;
   ctx.globalAlpha=.80;ctx.fillStyle=grd;
   ctx.beginPath();ctx.ellipse(lx+side*8,ly,10,3.8,side*.55,0,7);ctx.fill();
   ctx.globalAlpha=.5;ctx.strokeStyle='rgba(235,255,240,.85)';
   ctx.beginPath();ctx.moveTo(lx,ly);
   ctx.lineTo(lx+side*16,ly-side*5);ctx.stroke()}}
 ctx.restore()}
function coralBranch(x,y,s,col,t,seed){ctx.save();ctx.translate(x,y);ctx.strokeStyle=col;ctx.lineCap='round';
 const branch=(bx,by,len,ang,wd,d)=>{if(d<=0||len<5)return;const ex=bx+Math.cos(ang)*len,ey=by+Math.sin(ang)*len;
  // shaded underside first, then the lit branch over it
  ctx.strokeStyle=shade(col.startsWith('#')?col:'#ff7f9e',-.34);
  ctx.lineWidth=wd*1.12;ctx.beginPath();
  ctx.moveTo(bx+1.6,by+2.2);
  ctx.quadraticCurveTo(bx+Math.cos(ang)*len*.5+Math.sin(t+seed+d)*2+1.6,
   by+Math.sin(ang)*len*.5+2.2,ex+1.6,ey+2.2);ctx.stroke();
  ctx.strokeStyle=col;
  ctx.lineWidth=wd;ctx.beginPath();ctx.moveTo(bx,by);ctx.quadraticCurveTo(bx+Math.cos(ang)*len*.5+Math.sin(t+seed+d)*2,by+Math.sin(ang)*len*.5,ex,ey);ctx.stroke();
  ctx.strokeStyle='rgba(255,255,255,.38)';ctx.lineWidth=Math.max(1,wd*.30);
  ctx.beginPath();ctx.moveTo(bx-wd*.22,by-wd*.22);
  ctx.quadraticCurveTo(bx+Math.cos(ang)*len*.5-wd*.22,
   by+Math.sin(ang)*len*.5-wd*.22,ex-wd*.2,ey-wd*.2);ctx.stroke();
  ctx.strokeStyle=col;
  ctx.fillStyle=shade(col.startsWith('#')?col:'#ff7f9e',.35);ctx.beginPath();ctx.arc(ex,ey,wd*.75,0,7);ctx.fill();
  branch(ex,ey,len*.72,ang-.45,wd*.72,d-1);branch(ex,ey,len*.72,ang+.4,wd*.72,d-1)};
 branch(0,0,s,-Math.PI/2,s*.16,4);ctx.restore()}
let _backdropCache=null;
function drawBackdropDetails(W,H,waterY,t,cur,a){
 // This layer (rocks/kelp/particles/caustics/coral) is ~200 path fills.
 // Render it to an offscreen canvas and refresh ~1.4x/sec for the shimmer,
 // instead of rebuilding every path on every frame.
 const key=cur+'|'+Math.round(W)+'|'+Math.round(H)+'|'+Math.round(waterY);
 const now=performance.now();
 if(!_backdropCache||_backdropCache.key!==key||now-_backdropCache.at>700){
  const sc=1.5,cv2=_backdropCache&&_backdropCache.cv||document.createElement('canvas');
  cv2.width=Math.max(1,Math.round(W*sc));cv2.height=Math.max(1,Math.round(H*sc));
  const mainCtx=ctx;ctx=cv2.getContext('2d');
  ctx.setTransform(sc,0,0,sc,0,0);ctx.clearRect(0,0,W,H);
  try{drawBackdropDetailsRaw(W,H,waterY,t,cur,a)}finally{ctx=mainCtx}
  _backdropCache={key,at:now,cv:cv2}}
 ctx.drawImage(_backdropCache.cv,0,0,W,H);
}
function drawBackdropDetailsRaw(W,H,waterY,t,cur,a){
 // distant silhouettes (parallax layer)
 ctx.save();ctx.globalAlpha=.34;
 if(cur==='coral'||cur==='pacific'){rock(W*.14,H-28,W*.42,120,'#2a5a72',2);rock(W*.88,H-20,W*.48,150,'#1e4a66',5);
  kelp(W*.06,H,190,t,'#1e6a5a',1);kelp(W*.95,H,220,t,'#175a4e',4)}
 if(cur==='river'||cur==='fresh'){kelp(W*.08,H,170,t,'#2e7d4f',2);kelp(W*.92,H,190,t,'#256b42',6);rock(W*.2,H-14,180,54,'#5a6a5e',3);rock(W*.82,H-10,210,62,'#4e5e54',7)}
 if(cur==='deep'){rock(W*.16,H-16,W*.5,110,'#101c2a',8);rock(W*.86,H-12,W*.44,130,'#0c1622',3)}
 if(cur==='arctic'){rock(W*.12,H-18,240,70,'#6f9cbd',4);rock(W*.88,H-14,260,80,'#5f8cb0',9)}
 if(cur==='antarctic'){rock(W*.12,H-18,240,70,'#b8d4e6',4);rock(W*.88,H-14,260,80,'#a8c8de',9)}
 ctx.restore();
 // suspended particles / plankton
 ctx.save();const pn=(window.__perfLevel||0)>=2?24:(window.__perfLevel||0)>=1?44:70;
 for(let i=0;i<pn;i++){const x=((i*173)%1000)/1000*W+Math.sin(t*.25+i)*7;
  const y=waterY+(((i*97)%1000)/1000)*(H-waterY)+Math.cos(t*.2+i*1.3)*5;
  ctx.fillStyle=`rgba(255,255,255,${.05+((i*7)%10)/90})`;ctx.beginPath();ctx.arc(x,y,.8+((i*13)%10)/6,0,7);ctx.fill()}
 ctx.restore();
 // caustics on sand / floor
 if(cur!=='deep'){ctx.save();ctx.globalAlpha=.16;ctx.strokeStyle='#fff';ctx.lineWidth=1.6;
  const cn=(window.__perfLevel||0)>=1?9:16;
  for(let i=0;i<cn;i++){ctx.beginPath();const y=H-12-((i*29)%58);
   for(let x=0;x<=W;x+=44)ctx.lineTo(x,y+Math.sin(x*.035+t*1.4+i)*4);ctx.stroke()}ctx.restore()}
 // mid layer: varied rock clusters, sand ripples, pebbles and plant
 // tufts per area so no two tanks read as the same flat backdrop.
 // Deterministic positions (seeded by area) keep the layout stable.
 ctx.save();
 const seedBase={river:3,fresh:7,coral:11,pacific:17,deep:23,arctic:29,antarctic:31}[cur]||5;
 const rockCol={river:'#5a6a5e',fresh:'#4e5e54',coral:'#7a6a58',pacific:'#2a5a72',
  deep:'#16222e',arctic:'#5f8cb0',antarctic:'#c8dce8'}[cur]||'#4e5e54';
 for(let i=0;i<5;i++){const fx=.10+((i*37+seedBase*13)%78)/100;
  const rw=W*(.10+((i*29+seedBase)%14)/100),rh=26+((i*41+seedBase)%46);
  ctx.globalAlpha=.55+((i*7)%10)/28;
  rock(W*fx,H-rh*.32,rw,rh,rockCol,seedBase+i*3)}
 ctx.globalAlpha=1;
 // sand ripples + pebbles + scattered shells on the floor
 if(cur!=='deep'){ctx.strokeStyle='rgba(255,248,225,.20)';ctx.lineWidth=1.4;
  for(let i=0;i<7;i++){ctx.beginPath();const y=H-8-i*7;
   for(let x=0;x<=W;x+=30)ctx.lineTo(x,y+Math.sin(x*.06+i*1.7+seedBase)*2.6);
   ctx.stroke()}}
 for(let i=0;i<34;i++){const px=((i*53+seedBase*17)%100)/100*W;
  const py=H-4-((i*31+seedBase)%44);
  ctx.globalAlpha=.35+((i*11)%10)/22;
  ctx.fillStyle=i%5===0?'#f2e4d2':i%2?'rgba(255,255,255,.8)':'rgba(10,26,38,.8)';
  ctx.beginPath();ctx.ellipse(px,py,2.4+(i%4),1.3+(i%3)*.6,i,0,7);ctx.fill()}
 ctx.globalAlpha=1;
 // plant tufts at varied heights (not only at the glass edges)
 const plantCol={river:'#2e8a54',fresh:'#2a7a4e',coral:'#2a9a72',
  pacific:'#1e7a66',deep:'#1e4a3e',arctic:'#3d7a8c',antarctic:'#9ac8d8'}[cur]||'#2e8a54';
 if(cur!=='antarctic')for(let i=0;i<4;i++){
  const fx=.18+((i*43+seedBase*7)%64)/100;
  kelp(W*fx,H,74+((i*37+seedBase)%80),t,plantCol,seedBase+i*5)}
 // back-wall panel seams: the far wall is a built tank wall, with
 // faint vertical joints and a top shadow line, not open ocean
 ctx.strokeStyle='rgba(220,242,255,.07)';ctx.lineWidth=2;
 for(let i=1;i<5;i++){ctx.beginPath();ctx.moveTo(W*i/5,waterY);
  ctx.lineTo(W*i/5,H);ctx.stroke()}
 ctx.fillStyle='rgba(2,14,26,.20)';ctx.fillRect(0,waterY,W,10);
 if(cur==='deep'){ // vent glow + tube-worm tufts on the black smokers
  const vg=ctx.createRadialGradient(W*.72,H-30,4,W*.72,H-30,W*.30);
  vg.addColorStop(0,'rgba(255,140,60,.30)');vg.addColorStop(1,'rgba(255,140,60,0)');
  ctx.fillStyle=vg;ctx.fillRect(0,waterY,W,H-waterY);
  ctx.strokeStyle='rgba(240,240,235,.75)';ctx.lineWidth=2;ctx.lineCap='round';
  for(let i=0;i<16;i++){const px=W*(.60+((i*37)%28)/100);
   ctx.beginPath();ctx.moveTo(px,H-6);ctx.lineTo(px+Math.sin(i*3+t)*3,H-22-(i%5)*5);ctx.stroke();
   ctx.fillStyle='#e85a4a';ctx.beginPath();ctx.arc(px+Math.sin(i*3+t)*3,H-24-(i%5)*5,2.6,0,7);ctx.fill()}}
 if(cur==='arctic'||cur==='antarctic'){ // ice cracks + snow sparkle
  ctx.strokeStyle='rgba(255,255,255,.35)';ctx.lineWidth=1.3;
  for(let i=0;i<6;i++){ctx.beginPath();let px=W*((i*29+seedBase)%90)/100,py=waterY+16;
   ctx.moveTo(px,py);
   for(let k=0;k<4;k++){px+=((i+k)%3-1)*16;py+=22;ctx.lineTo(px,py)}ctx.stroke()}}
 ctx.restore();
 // foreground coral / plants (near layer, slight blur via alpha)
 ctx.save();
 if(cur==='coral'){coralBranch(W*.07,H,74,'#ff7f9e',t,1);coralBranch(W*.93,H,88,'#ff9f43',t,3);
  coralBranch(W*.24,H,48,'#c56cf0',t,5);kelp(W*.82,H,130,t,'#2a9a72',8)}
 if(cur==='river'||cur==='fresh'){kelp(W*.05,H,150,t,'#2e8a54',3);kelp(W*.96,H,165,t,'#247048',7)}
 if(cur==='pacific'){kelp(W*.04,H,180,t,'#1e7a66',2);kelp(W*.97,H,200,t,'#176654',5)}
 ctx.restore();
 // water surface shimmer
 if(waterY>0){ctx.save();ctx.strokeStyle='rgba(255,255,255,.75)';ctx.lineWidth=2;
  ctx.beginPath();for(let x=0;x<=W;x+=16)ctx.lineTo(x,waterY+Math.sin(x*.05+t*2.2)*2.2);ctx.stroke();
  ctx.globalAlpha=.28;ctx.lineWidth=5;ctx.beginPath();
  for(let x=0;x<=W;x+=22)ctx.lineTo(x,waterY+5+Math.sin(x*.04+t*1.7)*3);ctx.stroke();ctx.restore()}
}
function decorSpeckle(n,seed,alpha){
 if((window.__perfLevel||0)>=2)return;
 for(let i=0;i<n;i++){
  const fx=((i*41+seed*13)%100)/100-.5,fy=((i*59+seed*7)%100)/100-.5;
  ctx.globalAlpha=alpha*(.5+((i*7)%10)/14);
  ctx.fillStyle=i%3?'#ffffff':'#08141f';
  ctx.beginPath();ctx.ellipse(fx*92,fy*66,1.7,1.15,fx*2,0,7);ctx.fill()}
 ctx.globalAlpha=1}
function decorDetail(name,t){
 // material detail over the base shape: grain, seams, rivets,
 // strata, shading -- the difference between an object and a pictogram
 ctx.save();ctx.lineCap='round';
 if(name==='流木'){
  ctx.strokeStyle='rgba(46,28,14,.55)';ctx.lineWidth=1.6;
  for(let i=0;i<4;i++){ctx.beginPath();
   ctx.moveTo(-40,14+i*3.4);ctx.quadraticCurveTo(-6,-12+i*3.4,42,-24+i*3.4);
   ctx.stroke()}
  ctx.strokeStyle='rgba(30,18,8,.7)';
  [[-18,2],[16,-14]].forEach(([kx,ky])=>{
   ctx.beginPath();ctx.ellipse(kx,ky,5,3.4,-.5,0,7);ctx.stroke();
   ctx.beginPath();ctx.ellipse(kx,ky,2.4,1.6,-.5,0,7);ctx.stroke()});
  ctx.fillStyle='rgba(70,150,90,.35)';
  [[-30,10],[4,-8],[30,-20]].forEach(([mx,my])=>{
   ctx.beginPath();ctx.ellipse(mx,my,9,3.6,-.5,0,7);ctx.fill()});
 }else if(name==='貝殻'){
  ctx.strokeStyle='rgba(190,120,85,.45)';ctx.lineWidth=1.5;
  [.38,.58,.78].forEach(f=>{ctx.beginPath();
   ctx.arc(0,24,38*f,Math.PI*1.06,Math.PI*1.94);ctx.stroke()});
  const pg=ctx.createRadialGradient(-14,-16,3,-8,-8,44);
  pg.addColorStop(0,'rgba(255,255,255,.75)');
  pg.addColorStop(.5,'rgba(255,220,235,.22)');
  pg.addColorStop(1,'rgba(160,90,120,0)');
  ctx.fillStyle=pg;ctx.beginPath();
  ctx.ellipse(-6,-8,34,26,-.4,0,7);ctx.fill();
 }else if(name==='宝箱'){
  ctx.strokeStyle='rgba(40,22,8,.6)';ctx.lineWidth=1.6;
  [-16,2,20].forEach(yy=>{ctx.beginPath();
   ctx.moveTo(-35,yy);ctx.lineTo(35,yy);ctx.stroke()});
  ctx.fillStyle='#8a5f16';
  [[-32,-4],[32,-4],[-32,26],[32,26],[-32,-20],[32,-20]]
   .forEach(([rx,ry])=>{ctx.beginPath();ctx.arc(rx,ry,2.2,0,7);ctx.fill()});
  ctx.fillStyle='rgba(255,255,255,.35)';
  ctx.fillRect(-35,-25,70,4);
  ctx.strokeStyle='rgba(120,80,10,.8)';ctx.lineWidth=1.4;
  ctx.beginPath();ctx.arc(0,2,5,0,7);ctx.stroke();
 }else if(name==='沈没船'){
  ctx.strokeStyle='rgba(28,18,10,.65)';ctx.lineWidth=1.7;
  [24,31].forEach(yy=>{ctx.beginPath();
   ctx.moveTo(-48,yy);ctx.lineTo(48,yy);ctx.stroke()});
  ctx.fillStyle='rgba(190,220,200,.5)';
  for(let i=0;i<10;i++){ctx.beginPath();
   ctx.arc(-42+i*9,36-((i*7)%5),2.1,0,7);ctx.fill()}
  ctx.strokeStyle='rgba(120,100,80,.8)';ctx.lineWidth=1.3;
  ctx.beginPath();ctx.moveTo(6,-44);ctx.lineTo(34,-14);
  ctx.moveTo(6,-30);ctx.lineTo(30,-24);ctx.stroke();
  ctx.fillStyle='rgba(90,110,90,.4)';
  ctx.beginPath();ctx.ellipse(-26,30,16,6,0,0,7);ctx.fill();
 }else if(name==='トンネル'||name==='アーチ'||name==='洞窟'){
  ctx.strokeStyle='rgba(20,34,46,.5)';ctx.lineWidth=2;
  for(let i=0;i<7;i++){const a=Math.PI*(.08+i*.14);
   ctx.beginPath();
   ctx.moveTo(Math.cos(a)*31,28-Math.sin(a)*31);
   ctx.lineTo(Math.cos(a)*49,28-Math.sin(a)*49);ctx.stroke()}
  ctx.fillStyle='rgba(70,150,90,.32)';
  [[-38,16],[30,-6],[42,22]].forEach(([mx,my])=>{
   ctx.beginPath();ctx.ellipse(mx,my,10,4.4,.4,0,7);ctx.fill()});
  if(name==='洞窟'){const dg=ctx.createRadialGradient(0,16,4,0,18,42);
   dg.addColorStop(0,'rgba(0,0,0,.88)');
   dg.addColorStop(1,'rgba(0,0,0,0)');
   ctx.fillStyle=dg;ctx.beginPath();
   ctx.ellipse(0,18,34,30,0,0,7);ctx.fill()}
 }else if(name==='砂山'){
  ctx.strokeStyle='rgba(190,155,95,.55)';ctx.lineWidth=1.6;
  [-16,-4,8].forEach(yy=>{ctx.beginPath();
   ctx.moveTo(-44,26+yy*.4);
   ctx.quadraticCurveTo(0,yy-8,44,26+yy*.4);ctx.stroke()});
  decorSpeckle(30,5,.16);
 }else if(name==='氷山'){
  ctx.fillStyle='rgba(255,255,255,.55)';
  ctx.beginPath();ctx.moveTo(-24,-28);ctx.lineTo(-4,-52);
  ctx.lineTo(4,-18);ctx.lineTo(-12,-4);ctx.closePath();ctx.fill();
  ctx.fillStyle='rgba(70,140,190,.35)';
  ctx.beginPath();ctx.moveTo(22,-30);ctx.lineTo(50,30);
  ctx.lineTo(14,30);ctx.lineTo(4,-18);ctx.closePath();ctx.fill();
  ctx.strokeStyle='rgba(255,255,255,.8)';ctx.lineWidth=1.6;
  ctx.beginPath();ctx.moveTo(-4,-52);ctx.lineTo(-12,-4);
  ctx.lineTo(-24,26);ctx.stroke();
 }else if(name==='雪だるま'){
  const sg=ctx.createRadialGradient(-10,-26,3,0,4,52);
  sg.addColorStop(0,'rgba(255,255,255,.9)');
  sg.addColorStop(.65,'rgba(210,230,248,.25)');
  sg.addColorStop(1,'rgba(140,175,215,.45)');
  ctx.fillStyle=sg;ctx.beginPath();ctx.arc(0,20,26,0,7);ctx.fill();
  ctx.beginPath();ctx.arc(0,-16,18,0,7);ctx.fill();
  ctx.fillStyle='#c83a44';ctx.fillRect(-13,-2,26,7);
  ctx.fillRect(4,4,8,16);
  ctx.fillStyle='#222';
  [12,24].forEach(yy=>{ctx.beginPath();
   ctx.arc(0,yy,2.4,0,7);ctx.fill()});
 }else if(name==='橋'){
  ctx.strokeStyle='rgba(60,36,16,.65)';ctx.lineWidth=1.8;
  for(let i=-5;i<=5;i++){const px=i*11,
    py=30-Math.abs(i)*1.6;
   ctx.beginPath();ctx.moveTo(px,py-7);ctx.lineTo(px,py+7);ctx.stroke()}
  ctx.strokeStyle='rgba(230,200,160,.5)';ctx.lineWidth=1.4;
  ctx.beginPath();ctx.arc(0,44,58,Math.PI*1.16,Math.PI*1.84);ctx.stroke();
 }else if(name==='灯台'){
  const lg=ctx.createLinearGradient(-15,0,15,0);
  lg.addColorStop(0,'rgba(20,40,60,.38)');
  lg.addColorStop(.45,'rgba(255,255,255,.10)');
  lg.addColorStop(1,'rgba(20,40,60,.30)');
  ctx.fillStyle=lg;ctx.beginPath();
  ctx.moveTo(-15,38);ctx.lineTo(-10,-34);ctx.lineTo(10,-34);
  ctx.lineTo(15,38);ctx.closePath();ctx.fill();
  ctx.fillStyle='#26313c';ctx.fillRect(-4,20,8,18);
  ctx.strokeStyle='rgba(120,90,20,.75)';ctx.lineWidth=1.5;
  ctx.beginPath();ctx.arc(0,-40,8.5,0,7);ctx.stroke();
 }else if(name==='柱'){
  const cg=ctx.createLinearGradient(-15,0,15,0);
  cg.addColorStop(0,'rgba(30,50,70,.42)');
  cg.addColorStop(.4,'rgba(255,255,255,.16)');
  cg.addColorStop(1,'rgba(30,50,70,.36)');
  ctx.fillStyle=cg;ctx.fillRect(-15,-34,30,72);
  ctx.strokeStyle='rgba(90,110,124,.65)';ctx.lineWidth=1.6;
  [-9,-3,3,9].forEach(xx=>{ctx.beginPath();
   ctx.moveTo(xx,-32);ctx.lineTo(xx,36);ctx.stroke()});
  decorSpeckle(16,9,.12);
 }else if(name==='ボール'){
  const bg2=ctx.createRadialGradient(-10,-12,3,0,0,30);
  bg2.addColorStop(0,'rgba(255,255,255,.85)');
  bg2.addColorStop(.55,'rgba(255,255,255,.08)');
  bg2.addColorStop(1,'rgba(30,60,90,.38)');
  ctx.fillStyle=bg2;ctx.beginPath();ctx.arc(0,0,27,0,7);ctx.fill();
 }else if(name==='岩'||name==='サンゴ'){
  decorSpeckle(22,name==='岩'?3:7,.13);
 }
 ctx.restore()}
function drawDecorReal(name,t){
 ctx.save();
 // contact shadow + gentle sway for the flexible pieces only
 const flexible=['水草','海藻','サンゴ','イソギンチャク'].includes(name);
 if(flexible)ctx.rotate(Math.sin(t*.9+name.length)*.018);
 ctx.fillStyle='rgba(2,16,30,.30)';ctx.beginPath();
 ctx.ellipse(2,42,46,8,0,0,7);ctx.fill();
 ctx.fillStyle='rgba(2,16,30,.18)';ctx.beginPath();
 ctx.ellipse(4,44,58,10,0,0,7);ctx.fill();
 if(name==='サンゴ')coralBranch(0,26,58,'#ff7f9e',t,2);
 else if(name==='岩')rock(0,8,86,54,'#6a7a84',4);
 else if(name==='流木'){ctx.strokeStyle='#6b4a2a';ctx.lineCap='round';ctx.lineWidth=13;
  ctx.beginPath();ctx.moveTo(-42,18);ctx.quadraticCurveTo(-8,-8,44,-18);ctx.stroke();
  ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(-8,-2);ctx.quadraticCurveTo(8,-24,30,-32);ctx.stroke();
  ctx.strokeStyle='rgba(255,235,200,.45)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-40,12);ctx.quadraticCurveTo(-6,-12,42,-22);ctx.stroke()}
 else if(name==='水草'||name==='海藻')kelp(0,30,96,t,name==='水草'?'#2e9a5a':'#1e8a72',3);
 else if(name==='貝殻'){const g=ctx.createRadialGradient(-8,-8,4,0,0,38);g.addColorStop(0,'#fff2e2');g.addColorStop(.6,'#f2c8a8');g.addColorStop(1,'#c88868');
  ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(0,24);for(let i=0;i<=8;i++){const ang=Math.PI*(i/8);ctx.lineTo(Math.cos(ang)*38,-Math.sin(ang)*34)}ctx.closePath();ctx.fill();
  ctx.strokeStyle='rgba(160,90,60,.55)';for(let i=0;i<=8;i++){const ang=Math.PI*(i/8);ctx.beginPath();ctx.moveTo(0,24);ctx.lineTo(Math.cos(ang)*38,-Math.sin(ang)*34);ctx.stroke()}}
 else if(name==='宝箱'){ctx.fillStyle='#7a4a22';rr(-36,-8,72,38,6);ctx.fill();ctx.fillStyle='#96602e';rr(-36,-26,72,24,12);ctx.fill();
  ctx.fillStyle='#d8a83a';ctx.fillRect(-36,-8,72,7);ctx.fillRect(-6,-26,12,56);ctx.beginPath();ctx.arc(0,2,9,0,7);ctx.fill();
  ctx.fillStyle='#ffe27a';for(let i=0;i<9;i++){ctx.beginPath();ctx.arc(-26+i*7,-24+((i*13)%7),4,0,7);ctx.fill()}}
 else if(name==='沈没船'){ctx.fillStyle='#5a4632';ctx.beginPath();ctx.moveTo(-52,18);ctx.lineTo(52,18);ctx.lineTo(34,40);ctx.lineTo(-34,40);ctx.closePath();ctx.fill();
  ctx.fillRect(-4,-48,7,68);ctx.fillStyle='rgba(240,235,220,.88)';ctx.beginPath();ctx.moveTo(4,-46);ctx.quadraticCurveTo(38,-28,4,-8);ctx.closePath();ctx.fill();
  ctx.strokeStyle='rgba(90,70,50,.7)';ctx.beginPath();ctx.moveTo(4,-46);ctx.lineTo(4,-8);ctx.stroke()}
 else if(name==='トンネル'||name==='アーチ'||name==='洞窟'){ctx.strokeStyle=name==='洞窟'?'#4a5864':'#8aa8b8';ctx.lineWidth=17;ctx.lineCap='round';
  ctx.beginPath();ctx.arc(0,28,40,Math.PI,0);ctx.stroke();ctx.strokeStyle='rgba(255,255,255,.4)';ctx.lineWidth=4;
  ctx.beginPath();ctx.arc(0,28,47,Math.PI*1.08,Math.PI*1.55);ctx.stroke()}
 else if(name==='イソギンチャク'){ctx.fillStyle='#c65a8a';ctx.beginPath();ctx.ellipse(0,22,34,16,0,0,7);ctx.fill();
  ctx.strokeStyle='#ff9ec4';ctx.lineCap='round';for(let i=-6;i<=6;i++){ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(i*5,16);
   ctx.quadraticCurveTo(i*7+Math.sin(t*2+i)*5,-8,i*8+Math.sin(t*2.4+i)*8,-24-Math.abs(i));ctx.stroke();
   ctx.fillStyle='#ffd6e8';ctx.beginPath();ctx.arc(i*8+Math.sin(t*2.4+i)*8,-26-Math.abs(i),4,0,7);ctx.fill()}}
 else if(name==='砂山'){const g=ctx.createLinearGradient(0,-30,0,34);g.addColorStop(0,'#f2e2b8');g.addColorStop(1,'#c8a86a');
  ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(0,26,54,34,0,Math.PI,0);ctx.fill();
  ctx.fillStyle='rgba(255,255,255,.5)';for(let i=0;i<18;i++){ctx.beginPath();ctx.arc(((i*37)%90)-45,24-((i*23)%30),1.4,0,7);ctx.fill()}}
 else if(name==='氷山'){const g=ctx.createLinearGradient(0,-52,0,34);g.addColorStop(0,'#ffffff');g.addColorStop(.6,'#cfeaff');g.addColorStop(1,'#7fb8dc');
  ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(-48,30);ctx.lineTo(-24,-28);ctx.lineTo(-4,-52);ctx.lineTo(22,-30);ctx.lineTo(50,30);ctx.closePath();ctx.fill();
  ctx.strokeStyle='rgba(120,180,220,.65)';ctx.beginPath();ctx.moveTo(-4,-52);ctx.lineTo(2,28);ctx.moveTo(-24,-28);ctx.lineTo(22,-30);ctx.stroke()}
 else if(name==='雪だるま'){ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(0,20,26,0,7);ctx.fill();ctx.beginPath();ctx.arc(0,-16,18,0,7);ctx.fill();
  ctx.fillStyle='#222';ctx.beginPath();ctx.arc(-6,-20,2.4,0,7);ctx.arc(6,-20,2.4,0,7);ctx.fill();
  ctx.fillStyle='#f28c28';ctx.beginPath();ctx.moveTo(0,-15);ctx.lineTo(15,-12);ctx.lineTo(0,-10);ctx.fill();
  ctx.strokeStyle='#7a4a22';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(-22,8);ctx.lineTo(-42,-8);ctx.moveTo(22,8);ctx.lineTo(42,-8);ctx.stroke()}
 else if(name==='滝'){const g=ctx.createLinearGradient(0,-56,0,40);g.addColorStop(0,'rgba(220,245,255,.95)');g.addColorStop(1,'rgba(120,200,240,.55)');
  ctx.fillStyle=g;rr(-17,-56,34,92,12);ctx.fill();ctx.strokeStyle='rgba(255,255,255,.8)';ctx.lineWidth=2;
  for(let i=-2;i<=2;i++){ctx.beginPath();ctx.moveTo(i*7,-52);ctx.quadraticCurveTo(i*7+Math.sin(t*5+i)*3,0,i*8,34);ctx.stroke()}
  ctx.fillStyle='rgba(255,255,255,.75)';ctx.beginPath();ctx.ellipse(0,38,34,10,0,0,7);ctx.fill()}
 else if(name==='橋'){ctx.strokeStyle='#8a5a34';ctx.lineWidth=9;ctx.beginPath();ctx.arc(0,44,58,Math.PI*1.12,Math.PI*1.88);ctx.stroke();
  ctx.lineWidth=4;for(let i=-4;i<=4;i++){ctx.beginPath();ctx.moveTo(i*13,20-Math.abs(i)*2);ctx.lineTo(i*13,38);ctx.stroke()}}
 else if(name==='灯台'){ctx.fillStyle='#f4f6f8';ctx.beginPath();ctx.moveTo(-15,38);ctx.lineTo(-10,-34);ctx.lineTo(10,-34);ctx.lineTo(15,38);ctx.closePath();ctx.fill();
  ctx.fillStyle='#d8434a';ctx.fillRect(-13,-16,26,13);ctx.fillRect(-14,12,28,13);ctx.fillStyle='#26313c';rr(-12,-48,24,15,3);ctx.fill();
  ctx.fillStyle='rgba(255,240,160,.85)';ctx.beginPath();ctx.arc(0,-40,6,0,7);ctx.fill();
  ctx.fillStyle='rgba(255,240,160,.20)';ctx.beginPath();ctx.moveTo(0,-40);ctx.lineTo(72,-58);ctx.lineTo(72,-22);ctx.closePath();ctx.fill()}
 else if(name==='気泡柱'||name==='光の柱'){const g=ctx.createLinearGradient(0,-70,0,40);
  g.addColorStop(0,name==='光の柱'?'rgba(255,245,180,.55)':'rgba(190,235,255,.35)');g.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle=g;rr(-16,-70,32,110,16);ctx.fill();
  ctx.strokeStyle='rgba(255,255,255,.85)';for(let i=0;i<12;i++){const y=34-((t*36+i*17)%104);
   ctx.beginPath();ctx.arc(Math.sin(i*2.4+t)*9,y,2.4+(i%4),0,7);ctx.stroke()}}
 else if(name==='柱'){const g=ctx.createLinearGradient(-18,0,18,0);g.addColorStop(0,'#b8c2ca');g.addColorStop(.5,'#f2f5f7');g.addColorStop(1,'#96a4ae');
  ctx.fillStyle=g;rr(-15,-42,30,80,4);ctx.fill();rr(-22,-52,44,12,3);ctx.fill();rr(-22,36,44,12,3);ctx.fill();
  ctx.strokeStyle='rgba(90,110,124,.5)';for(let i=-1;i<=1;i++){ctx.beginPath();ctx.moveTo(i*8,-40);ctx.lineTo(i*8,36);ctx.stroke()}}
 else if(name==='ボール'){const g=ctx.createRadialGradient(-9,-11,4,0,0,30);g.addColorStop(0,'#ffffff');g.addColorStop(.65,'#eef3f6');g.addColorStop(1,'#aebcc6');
  ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,27,0,7);ctx.fill();ctx.strokeStyle='#40566a';ctx.lineWidth=2;
  ctx.beginPath();ctx.arc(0,0,27,0,7);ctx.stroke();ctx.beginPath();ctx.moveTo(-27,0);ctx.quadraticCurveTo(0,-16,27,0);ctx.stroke();
  ctx.beginPath();ctx.moveTo(-27,0);ctx.quadraticCurveTo(0,16,27,0);ctx.stroke()}
 else rock(0,8,80,50,'#7a8a96',6);
 decorDetail(name,t);
 // caustic light from the surface dancing over the object, and a
 // soft top-light so it sits in the same water as the fish
 if((window.__perfLevel||0)<2){
  ctx.save();ctx.globalAlpha=.13;ctx.strokeStyle='#fff8dc';
  ctx.lineWidth=2.2;ctx.lineCap='round';
  for(let i=0;i<3;i++){const yy=-26+i*24;
   ctx.beginPath();
   for(let x=-44;x<=44;x+=11)
    ctx.lineTo(x,yy+Math.sin(x*.11+t*2.1+i*1.9)*3.4);
   ctx.stroke()}
  ctx.restore()}
 const tl=ctx.createLinearGradient(0,-58,0,44);
 tl.addColorStop(0,'rgba(210,245,255,.20)');
 tl.addColorStop(.5,'rgba(210,245,255,0)');
 tl.addColorStop(1,'rgba(4,30,55,.16)');
 ctx.fillStyle=tl;ctx.beginPath();
 ctx.ellipse(0,-4,54,52,0,0,7);ctx.fill();
 ctx.restore()}
function drawVisitorsReal(W,H,t,pxPerCm){
 // A crowd at the glass, not a picket line: family clusters with gaps,
 // children in front pointing/hopping, adults behind, count follows how
 // busy the hall is. Heights in cm on the same linear scale as creatures.
 const density=(typeof crowdLevel==='function')?crowdLevel():.7;
 const night=(typeof nightF!=='undefined')?nightF:0;
 const slots=[
  {x:.09,cm:168,row:1,skin:'#f2c49b',hair:'#2a2018',top:'#315a7a',bottom:'#26313c'},
  {x:.91,cm:171,row:1,skin:'#d99e6a',hair:'#0f1418',top:'#5a4a7a',bottom:'#1e2832'},
  {x:.24,cm:122,row:0,skin:'#f7cf9f',hair:'#17120e',top:'#e85a6a',bottom:'#f2d06b',child:1,point:1},
  {x:.75,cm:164,row:1,skin:'#f2c49b',hair:'#101418',top:'#2e7d6b',bottom:'#222c36',phone:1},
  {x:.335,cm:176,row:1,skin:'#e8b88a',hair:'#3a2a1c',top:'#e8ecee',bottom:'#3a4a5a'},
  {x:.665,cm:128,row:0,skin:'#f7cf9f',hair:'#241a12',top:'#f2b83a',bottom:'#315a8a',child:1,point:1},
  {x:.16,cm:158,row:1,skin:'#f2c49b',hair:'#3a2a1c',top:'#c0392b',bottom:'#26313c'},
  {x:.83,cm:118,row:0,skin:'#f7cf9f',hair:'#17120e',top:'#1b7fae',bottom:'#f2d06b',child:1}];
 const n=Math.max(4,Math.min(8,Math.round(3+density*5)));
 const people=slots.slice(0,n).sort((a,b)=>b.row-a.row||a.x-b.x);
 const scale=pxPerCm||.55;
 // sprite follows the slot's action: pointing children point INTO the
 // tank (arm toward tank centre), phone slot photographs it, the rest
 // stand naturally. Backs to camera, facing the tank.
 const naturalSpr=[3,4,5,6,7,3,4,5];
 people.forEach((p,i)=>{
  const rowScale=p.row?0.84:1, base=H+(p.row?-7:5);
  const hop=p.child?Math.pow(Math.max(0,Math.sin(t*2.7+i*2.3)),3)*7:0;
  const x=W*p.x+Math.sin(t*.42+i*1.7)*4,h=p.cm*scale*rowScale;
  const bob=Math.sin(t*1.6+i)*1.2-hop;
  const spr=p.point?2:p.phone?1:naturalSpr[i%naturalSpr.length];
  const flip=p.point?p.x>.5:i%2===0;
  if(window.drawPersonSprite&&drawPersonSprite('visitor-back-'+spr,x,base+bob,h,flip,p.row?.93:.97)){
   if(night>.05&&p.phone&&window.drawGlow)drawGlow(x+h*.20,base-h*.62,h*.17,.42*night);
   return}
  ctx.save();ctx.translate(x,base+bob);ctx.globalAlpha=p.row?.93:.96;
  ctx.fillStyle='rgba(0,0,0,.35)';ctx.beginPath();ctx.ellipse(0,2,h*.24,5,0,0,7);ctx.fill();
  ctx.strokeStyle=p.bottom;ctx.lineWidth=h*.11;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(-h*.07,-h*.42);ctx.lineTo(-h*.09,-h*.04);ctx.moveTo(h*.07,-h*.42);ctx.lineTo(h*.10,-h*.04);ctx.stroke();
  ctx.fillStyle='#161c22';ctx.beginPath();ctx.ellipse(-h*.10,-h*.015,h*.085,h*.03,0,0,7);ctx.ellipse(h*.11,-h*.015,h*.085,h*.03,0,0,7);ctx.fill();
  const g=ctx.createLinearGradient(-h*.2,0,h*.2,0);g.addColorStop(0,shade(p.top,-.28));g.addColorStop(.5,p.top);g.addColorStop(1,shade(p.top,-.34));
  ctx.fillStyle=g;rr(-h*.19,-h*.78,h*.38,h*.40,h*.10);ctx.fill();
  ctx.strokeStyle=shade(p.top,-.18);ctx.lineWidth=h*.085;
  ctx.beginPath();ctx.moveTo(-h*.17,-h*.70);ctx.quadraticCurveTo(-h*.27,-h*.52,-h*.22,-h*.36);ctx.stroke();
  ctx.beginPath();ctx.moveTo(h*.17,-h*.70);
  if(p.point)ctx.quadraticCurveTo(h*.32,-h*.74,h*.40,-h*.86);
  else if(p.phone)ctx.quadraticCurveTo(h*.30,-h*.58,h*.22,-h*.66);
  else ctx.quadraticCurveTo(h*.27,-h*.52,h*.22,-h*.36);
  ctx.stroke();
  ctx.fillStyle=p.skin;ctx.beginPath();ctx.ellipse(-h*.22,-h*.35,h*.036,h*.05,.3,0,7);ctx.fill();
  ctx.beginPath();ctx.ellipse(p.point?h*.41:h*.22,p.point?-h*.87:p.phone?-h*.67:-h*.35,h*.036,h*.05,-.3,0,7);ctx.fill();
  if(p.phone){ctx.fillStyle='#10161e';rr(h*.16,-h*.78,h*.13,h*.20,3);ctx.fill();
   ctx.fillStyle='rgba(170,225,255,.9)';rr(h*.175,-h*.765,h*.10,h*.17,2);ctx.fill()}
  ctx.fillStyle=p.skin;ctx.fillRect(-h*.045,-h*.80,h*.09,h*.07);
  ctx.fillStyle=p.hair;ctx.beginPath();ctx.arc(0,-h*.90,h*.14,0,7);ctx.fill();
  ctx.beginPath();ctx.ellipse(0,-h*.88,h*.145,h*.15,0,0,7);ctx.fill();
  if(i%2===0){ctx.fillRect(-h*.145,-h*.96,h*.29,h*.24)}
  ctx.fillStyle='rgba(255,255,255,.22)';ctx.beginPath();ctx.arc(-h*.05,-h*.95,h*.035,0,7);ctx.fill();
  ctx.restore()});
}
function drawFoodReal(x,y,i,t,kind){
 // Species-appropriate food, drawn at morsel scale: small fish for
 // dolphins/seals, shell/urchin for otters, greens for turtles and
 // capybara, flakes/pellets for tropical fish, plankton cloud for
 // jellyfish and filter feeders, krill, crab and squid where they fit.
 ctx.save();ctx.translate(x,y);ctx.rotate(Math.sin(t*2+i)*.5);
 ctx.fillStyle='rgba(0,0,0,.25)';ctx.beginPath();ctx.ellipse(1,4,6,2,0,0,7);ctx.fill();
 const k=kind||(i%5===0?'fish':i%3===0?'pellet':'flake');
 if(k==='fish'||k==='squid'){
  ctx.fillStyle=k==='squid'?'#e8c8d8':'#d8e6ee';
  ctx.beginPath();ctx.ellipse(0,0,7,2.6,0,0,7);ctx.fill();
  ctx.beginPath();ctx.moveTo(-6,0);ctx.lineTo(-11,-3.4);ctx.lineTo(-11,3.4);ctx.closePath();ctx.fill();
  ctx.fillStyle='#223';ctx.beginPath();ctx.arc(4.4,-.6,1,0,7);ctx.fill();
  ctx.fillStyle='rgba(255,255,255,.5)';ctx.beginPath();ctx.ellipse(1,-1,3.4,.8,-.2,0,7);ctx.fill()}
 else if(k==='shell'||k==='urchin'){
  if(k==='urchin'){ctx.strokeStyle='#2a2438';ctx.lineWidth=1.3;
   for(let a=0;a<10;a++){const th=a/10*6.283;
    ctx.beginPath();ctx.moveTo(Math.cos(th)*2.6,Math.sin(th)*2.6);
    ctx.lineTo(Math.cos(th)*6.4,Math.sin(th)*6.4);ctx.stroke()}
   ctx.fillStyle='#3a3048';ctx.beginPath();ctx.arc(0,0,3.4,0,7);ctx.fill()}
  else{ctx.fillStyle='#e8d8c8';ctx.beginPath();
   ctx.moveTo(-6,3);ctx.quadraticCurveTo(-6,-4,0,-5);
   ctx.quadraticCurveTo(6,-4,6,3);ctx.closePath();ctx.fill();
   ctx.strokeStyle='rgba(150,110,80,.7)';ctx.lineWidth=1;
   [-3.4,0,3.4].forEach(fx=>{ctx.beginPath();ctx.moveTo(fx,3);
    ctx.quadraticCurveTo(fx*.7,-1,fx*.4,-4.4);ctx.stroke()})}}
 else if(k==='greens'){
  ctx.fillStyle=i%2?'#57a84e':'#3f8a4e';
  ctx.beginPath();ctx.ellipse(0,0,7,3.2,-.4,0,7);ctx.fill();
  ctx.strokeStyle='rgba(230,255,220,.8)';ctx.lineWidth=1.1;
  ctx.beginPath();ctx.moveTo(-6,2.4);ctx.quadraticCurveTo(0,-1,6,-2.6);ctx.stroke();
  ctx.fillStyle='#7ab84a';ctx.beginPath();ctx.ellipse(2.4,2.2,4.6,2.2,.5,0,7);ctx.fill()}
 else if(k==='plankton'){
  for(let j=0;j<7;j++){const px=Math.sin(i*7+j*2.4)*5.4,py=Math.cos(i*5+j*1.9)*3.6;
   ctx.fillStyle='rgba(255,240,210,'+(.55+((j*13)%10)/24)+')';
   ctx.beginPath();ctx.arc(px,py,1.1+(j%3)*.55,0,7);ctx.fill()}}
 else if(k==='krill'||k==='crab'||k==='shrimp'){
  ctx.strokeStyle=k==='crab'?'#c8432a':'#e88a6a';ctx.lineWidth=2.2;ctx.lineCap='round';
  ctx.beginPath();ctx.arc(0,0,4.6,.5,4.6);ctx.stroke();
  ctx.lineWidth=1.2;
  for(let j=0;j<4;j++){ctx.beginPath();ctx.moveTo(-2+j*1.8,3.4);
   ctx.lineTo(-4+j*2.2,6.4);ctx.stroke()}
  ctx.fillStyle='#7a2e1e';ctx.beginPath();ctx.arc(4.4,-2.2,1.3,0,7);ctx.fill()}
 else if(k==='pellet'){
  const g=ctx.createRadialGradient(-1,-1,.5,0,0,4.4);g.addColorStop(0,'#ffe9b0');g.addColorStop(1,'#b87a2e');
  ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,3.6,0,7);ctx.fill()}
 else{ // flake
  ctx.fillStyle=['#e8a83a','#c86a2e','#7ab84a','#d84a3a'][i%4];
  ctx.beginPath();ctx.moveTo(-4,-2);ctx.quadraticCurveTo(0,-4.6,4.6,-1.6);ctx.quadraticCurveTo(3,2.6,-1,3.4);ctx.quadraticCurveTo(-4.6,2,-4,-2);ctx.fill();
  ctx.fillStyle='rgba(255,255,255,.45)';ctx.beginPath();ctx.ellipse(-1,-1.4,2.2,.9,-.4,0,7);ctx.fill()}
 ctx.restore()}
