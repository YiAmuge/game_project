import {drawChargeFan} from './charge-telegraph.js';
import {flutterParticles} from './augment-effects.js';
import {FRAMES,loadAtlas} from './art.js';

const tau=Math.PI*2;
function bodyAura(e,g){
 const s=e.state,t=g.time,age=t-(e.visualCast?.slot==='a'?e.visualCast.at:-99);
 if(t-e.visuals?.thirstAt<.38)return ['#fc173d',1-(t-e.visuals.thirstAt)/.38,1,.86];
 if(s.warpUntil>t)return ['#ffde34',1,.5];
 if(e.key==='sinclair'&&(g.buff(e,'marks')||age<.62))return ['#baff51',1];
 if(e.key==='hohenheim'&&(s.posthumous||e.shields.some(v=>v.source==='voltage-'+e.id&&v.value>0&&v.until>t)))return ['#45baff',1];
 if(s.heatUntil>t)return ['#ff5319',1];
 const silence=t-e.visuals?.quietFlash;
 if(silence<.45)return ['#338dff',1-silence/.45,1,.72];
 if(e.key==='faust'&&t-e.visuals?.observeAt<.6)return ['#ffffff',1-(t-e.visuals.observeAt)/.6];
 if(e.key==='don'&&age<.5)return ['#ff2528',1-age/.5,1,.7];
}
export function drawAuxBody(r,c,g,e,atlas,f,rect,source=f){
 const {left,top,w,h}=rect;
 const aura=bodyAura(e,g);
 if(aura&&r.skillVfx){
  const [color,alpha,brightness=1,flash=0]=aura,tint=r.skillVfx.tintFrame(atlas,f,color);
  c.save();c.globalAlpha*=alpha;
  for(let i=0;i<8;i++)c.drawImage(tint,left+.052*Math.cos(i*tau/8),top+.052*Math.sin(i*tau/8),w,h);
  c.shadowColor=color;c.shadowBlur=11;c.drawImage(tint,left,top,w,h);c.restore();
  c.save();if(brightness<1)c.filter='brightness('+brightness+')';
  c.drawImage(atlas,f.x,f.y,f.w,f.h,left,top,w,h);
  if(flash){c.globalAlpha*=flash*alpha;c.drawImage(tint,left,top,w,h);}
  c.restore();
 }
 if(e.status?.vulnerable?.theme==='ryoshu'&&g.stat(e,'vulnerable')&&r.skillVfx){
  const tint=r.skillVfx.tintFrame(atlas,f,'#ff2619');
  c.save();c.shadowBlur=7;c.shadowColor='#ff2200';
  for(let i=0;i<8;i++)c.drawImage(tint,left+.045*Math.cos(i*tau/8),top+.045*Math.sin(i*tau/8),w,h);
  c.restore();c.drawImage(atlas,f.x,f.y,f.w,f.h,left,top,w,h);
 }
 if(!f.rear&&e.key==='queen'&&g.buff(e,'hateLight')){
  const face=rect.face||rect;
  c.save();c.translate(face.left,face.top);c.scale(face.w/source.w,face.h/source.h);
  const shadow=c.createLinearGradient(0,104,0,188);
  for(const [n,a]of [[0,0],[.27,.97],[.46,1],[.72,1],[1,0]])shadow.addColorStop(n,'rgba(6,3,13,'+a+')');
  c.fillStyle=shadow;c.beginPath();c.ellipse(181,146,63,44,0,0,tau);c.fill();
  c.shadowBlur=10;c.shadowColor='#ffad00';
  for(const x of [161,206]){
   c.fillStyle='#ffbc0c';c.beginPath();c.ellipse(x,147,7,10,.14,0,tau);c.fill();
   c.fillStyle='#fff999';c.beginPath();c.ellipse(x,147,3,7,.14,0,tau);c.fill();
  }c.restore();
 }
}
export function drawAuxActor(c,e,g){
 const s=e.state,t=g.time;
 c.save();c.translate(e.x,e.y-1);
 if(e.shields?.some(v=>v.value>0&&v.until>t&&/^(yi|neutralize)-/.test(v.source))){
  for(let i=0;i<7;i++){
   const a=t*2.8+tau*i/7;
   c.save();c.translate(Math.cos(a)*.91,Math.sin(a)*.5+Math.sin(i*8+t*3)*.45);
   c.rotate(a*.65);c.scale(.65+.26*Math.sin(4*a),1);
   c.beginPath();c.moveTo(0,-.24);c.lineTo(.15,.015);c.lineTo(-.04,.2);c.lineTo(-.14,-.08);c.closePath();
   c.fillStyle='#8bc9f1c9';c.strokeStyle='#e8ffff';c.lineWidth=.025;c.fill();c.stroke();
   c.beginPath();c.moveTo(0,-.24);c.lineTo(.08,.02);c.lineTo(-.04,.2);c.fillStyle='#fff';c.fill();c.restore();
  }
 }
 const thirst=(t-e.visuals?.thirstAt)/.55;
 if(thirst>=0&&thirst<1){
  c.save();c.globalAlpha*=1-thirst*thirst;
  for(let i=0;i<28;i++){
   const a=i*2.4,r=.31+thirst*(.54+i%6*.22);
   c.fillStyle=i%3?'#c20d34':'#ff526b';c.beginPath();
   c.ellipse(Math.cos(a)*r,Math.sin(a)*r+thirst*thirst*.84,.085,.035,a,0,tau);c.fill();
  }
  c.restore();
 }
 if(e.visuals?.brandUntil>t){
  const letters='ㄱZかㅅRひㄴAあ';
  flutterParticles(g,e,letters.length).forEach((p,i)=>{
   c.save();c.translate(p.x,p.y*.48+1-p.height);c.rotate(Math.sin(p.angle+t)*.55);
   c.scale(.01,.01);c.globalAlpha*=p.alpha;c.font='bold '+Math.round(p.size*115)+'px sans-serif';c.textAlign='center';
   c.lineWidth=5;c.strokeStyle='#8199e6';c.fillStyle='#101d54';
   c.strokeText(letters[i],0,0);c.fillText(letters[i],0,0);c.restore();
  });
 }
 const whistling=e.key==='kromer'&&e.visualCast?.slot==='a'&&t-e.visualCast.at<1;
 const song=whistling||Object.values(s.whistles||{}).some(w=>w.until>t);
 if(song){
  const text='♪♫♪',color='#a80f31';
  c.save();c.scale(.01,.01);c.font='bold 44px sans-serif';c.textAlign='center';c.strokeStyle='#320014';c.lineWidth=4.5;c.fillStyle=color;
  for(let i=0;i<text.length;i++){
   const a=t*2+i*tau/text.length,x=Math.cos(a)*.93,y=whistling?-1.17+Math.sin(a)*.22:Math.sin(a)*.75;
   c.strokeText(text[i],x*100,y*100);c.fillText(text[i],x*100,y*100);
  }
  c.restore();
 }
 c.restore();
}
export function drawBrandHand(c,e,g){
 const cast=e.visualCast,t=g.time;
 if(cast?.slot==='a'&&t-cast.at<.42&&!g.buff(e,'yanDistorted')){
  const f=FRAMES.yanHand,a=loadAtlas(f.sheet);
  if(a.complete&&a.naturalWidth){
   c.save();c.translate(e.x,e.y-1);
   c.globalAlpha*=Math.min(1,(cast.at+.42-t)*8);c.rotate(cast.angle);
   c.drawImage(a,f.x,f.y,f.w,f.h,-.45,-.56,1.6,1.6*f.h/f.w);
   c.restore();
  }
 }
}
function circle(c,cam,p,r,stroke,fill){
 c.beginPath();
 for(let i=0;i<=56;i++){
  const a=i*tau/56,q=cam.worldToScreen({x:p.x+Math.cos(a)*r,y:p.y+Math.sin(a)*r},.04);
  c.lineTo(q.x,q.y);
 }
 c.closePath();c.fillStyle=fill;c.fill();c.strokeStyle=stroke;c.lineWidth=1.6;c.stroke();
}
function sector(c,cam,p,r,angle,spread,color,alpha,arcOnly=false){
 const center=cam.worldToScreen(p,.04);
 c.beginPath();if(!arcOnly)c.moveTo(center.x,center.y);
 for(let i=0;i<=36;i++){
  const a=angle+spread*(i/36-.5),q=cam.worldToScreen({x:p.x+r*Math.cos(a),y:p.y+r*Math.sin(a)},.04);
  c.lineTo(q.x,q.y);
 }
 if(!arcOnly){c.closePath();c.fillStyle=color+alpha;c.fill();}
 c.strokeStyle=color+'be';c.lineWidth=arcOnly?3:1.5;c.stroke();
}
function ripple(c,cam,wave,time,r,duration,color){
 if(!wave)return;
 const phase=(time-wave.at)/duration;
 if(phase<0||phase>1.44)return;
 for(let i=0;i<3;i++){
  const v=phase-.16*i;
  if(v<0||v>1.12)continue;
  c.save();c.globalAlpha*=Math.min(1,(1.12-v)/.12)*(1-i*.21);
  circle(c,cam,wave,r*Math.min(1,v),color+'92',color+'07');c.restore();
 }
}
// Sweep a tapered crescent along the projected outer edge of the hit area.
function slashArc(c,cam,p,r,start,end,color,width){
 c.beginPath();
 for(let i=0;i<=64;i++){
  const u=i<=32?i/32:2-i/32,a=start+(end-start)*u;
  const d=r-(i<=32?0:width*Math.sin(u*Math.PI));
  const q=cam.worldToScreen({x:p.x+Math.cos(a)*d,y:p.y+Math.sin(a)*d},.08);
  c.lineTo(q.x,q.y);
 }
 c.fillStyle=color;c.closePath();c.fill();
}
function actionRange(c,cam,g,e){
 const v=e.visualCast,s=e.state;
 if(s.warpUntil>g.time)circle(c,cam,e,5.5,'#ffdf6740','#ffc32a08');
 ripple(c,cam,s.warpBurst,g.time,5.5,.36,'#ffbd44');
 ripple(c,cam,s.whistleWave,g.time,7.5,.57,'#981027');
 const bash=s.bash,b=(g.time-bash?.at)/.44;
 if(b>=0&&b<1){
  c.save();c.globalAlpha*=1-b*b;
  for(let i=0;i<3;i++){
   const r=Math.min(4.5,Math.max(0,4.5*(1-(1-b)**3)-.32*i+.09*Math.sin(110*b+i)));
   sector(c,cam,bash,r,bash.angle,Math.PI*.75,i?'#55c2dd':'#dcffff','',true);
  }
  c.restore();
 }
 const harvest=s.harvestSwing,h=(g.time-harvest?.at)/.28;
 if(h>=0&&h<1.6){
  c.save();c.globalAlpha*=Math.min(1,(1.6-h)/.6);
  circle(c,cam,harvest,4.5,'#d9f6729c','#bfc44a15');
  const a=harvest.angle+tau*Math.min(1,h),tail=harvest.angle+tau*Math.max(0,h-.6);
  slashArc(c,cam,harvest,4.5,tail,a,'#dae349a3',.58);
  slashArc(c,cam,harvest,4.48,tail,a,'#ffffca',.13);
  slashArc(c,cam,harvest,3.99,tail,a,'#f6eea8bc',.08);
  c.restore();
 }
 if(e.buffet&&g.buff(e,'buffetStride'))circle(c,cam,e,7,'#f1396077','#e21c4117');
 if(!v)return;
 const age=g.time-v.at,a=v.angle,dx=Math.cos(a),dy=Math.sin(a);
 if(v.slot==='a'){
  if(e.key==='yi'&&age<.5)circle(c,cam,v.origin,e.goldenBough?1.1:7.5,'#bcefffaa','#94ddff17');
  if(e.key==='heathcliff'&&(age<.72||s.landSlam||g.time-s.landSlamAt<.25)){
   const m=e.motion,air=m?.actionTag==='heathQ';
   const at=air?{x:e.x+m.dx*m.remaining,y:e.y+m.dy*m.remaining}:s.landSlamAt>=v.at?s.landPoint:{x:v.origin.x+dx*1.8,y:v.origin.y+dy*1.8};
   circle(c,cam,at,1.8,'#dcbfff','#bb82fd24');
  }
 }
 if(s.yanBarrage)drawChargeFan(c,cam,{x:e.x,y:e.y,angle:a,range:5,spread:Math.PI},age/1.5,{height:.04,fill:'#5363ce21',border:'#879affad',wave:'#bbdfff'});
 if(e.key==='meursault'&&v.slot==='q'&&age<.77){
  const origin=s.punchPoint?.at>=v.at?s.punchPoint:e;
  for(const reach of age<.5?[4.5,4.5*age/.5]:[4.5]){
   c.beginPath();
   for(const [l,w] of [[0,1.3],[reach,1.3],[reach,-1.3],[0,-1.3]]){
    const p=cam.worldToScreen({x:origin.x+dx*l-dy*w,y:origin.y+dy*l+dx*w},.04);c.lineTo(p.x,p.y);
   }
   c.closePath();c.fillStyle=age<.5?'#adcafa21':'#aacfff55';c.strokeStyle=reach===4.5&&age<.5?'#c0daff77':'#ddf6ff';c.lineWidth=1.7;c.fill();c.stroke();
  }
 }
}
export function drawFields(c,cam,g){
 c.save();
 for(const z of g.zones){
  if(z.kind!=='current'||!g.visibleTo(g.player.team,z))continue;
  const angle=Math.atan2(z.d.y,z.d.x);
  sector(c,cam,z,5,angle,tau/3,'#63dfeb','21');
  for(let i=0;i<3;i++){
   const r=((g.time-z.until+2)*3+i*5/3)%5;
   sector(c,cam,z,r,angle,tau/3,'#a4f6ff','',true);
  }
 }
 for(const f of g.effects){
  if(f.type!=='yanShock'||!g.visibleTo(g.player.team,f))continue;
  const t=1-f.life/f.maxLife;
  c.save();c.globalAlpha*=1-t*t;
  sector(c,cam,f,5,f.angle,Math.PI,'#5363ce','22');
  for(let i=0;i<3;i++)sector(c,cam,f,Math.max(0,5*(1-(1-t)**3)-i*.36),f.angle,Math.PI,i?'#506ce6':'#c2eaff','',true);
  c.restore();
 }
 for(const e of g.champions()){
  if(e.alive&&g.visibleTo(g.player.team,e)){
   actionRange(c,cam,g,e);
   const swing=e.state.paintSwing;
   if(swing&&g.time-swing.at<.75){
    const age=g.time-swing.at,u=Math.min(1,age/.35),p=swing.point||e;
    c.save();c.globalAlpha*=Math.min(1,(.75-age)/.28);
    drawChargeFan(c,cam,{x:p.x,y:p.y,range:4,angle:swing.angle,spread:Math.PI},u*u*(3-2*u),{height:.04,fill:u<1?'#fa49391b':'#ff534744',wave:'#ffafa0',border:'#ff957fc9'});
    if(age>.35){
     const a=swing.angle+(Math.min(1,(age-.35)/.15)-.5)*Math.PI;
     const tail=swing.angle+(Math.max(0,(age-.465)/.3)-.5)*Math.PI;
     const dir=Math.cos(swing.angle)<0?1:-1;
     for(const [r,w,col]of [[4,.33,'#fa331e'],[3.97,.15,'#ff9865'],[3.95,.06,'#ffffdf']])
      slashArc(c,cam,p,r,swing.angle+dir*(a-swing.angle),swing.angle+dir*(tail-swing.angle),col,w);
    }
    c.restore();
   }
  }
  if(e.key!=='dongbaek')continue;
  const z=e.state.bloom;
  if(z?.until>g.time)circle(c,cam,z,4.2+2.3*(g.time-z.at),'#fff492','#ffeb6b26');
  for(const b of e.buds||[]){
   const armed=Boolean(b.trigger);
   circle(c,cam,b,2.5,armed?'#ff5943':'#f6e68477',armed?'#ff7b3833':'#ffe0330d');
   const p=cam.worldToScreen(b,.1);
   c.save();c.translate(p.x,p.y);c.scale(cam.scale,cam.scale);c.lineWidth=.06;c.strokeStyle='#754216';
   for(let i=-2;i<=2;i++){
    c.fillStyle=i===0?'#ffeb93':armed?'#ff893c':'#edbd45';c.beginPath();c.ellipse(i*.115,-.37,.17,.37,i*.33,0,tau);c.stroke();c.fill();
   }c.restore();
  }
 }
 c.restore();
}
