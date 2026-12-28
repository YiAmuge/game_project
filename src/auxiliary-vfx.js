import {FRAMES,loadAtlas} from './art.js';

const tau=Math.PI*2;
function bodyAura(e,g){
 const s=e.state,t=g.time,age=t-(e.visualCast?.slot==='a'?e.visualCast.at:-99);
 if(s.warpUntil>t)return ['#ffde34',1,.5];
 if(e.key==='sinclair'&&(g.buff(e,'marks')||age<.62))return ['#baff51',1];
 if(e.key==='hohenheim'&&(s.posthumous||e.shields.some(v=>v.source==='voltage-'+e.id&&v.value>0&&v.until>t)))return ['#45baff',1];
 if(s.heatUntil>t)return ['#ff5319',1];
 const silence=t-e.visuals?.quietFlash;
 if(silence<.45)return ['#338dff',1-silence/.45,1,.72];
 if(e.key==='faust'&&t-e.visuals?.observeAt<.6)return ['#ffffff',1-(t-e.visuals.observeAt)/.6];
 if(e.key==='don'&&age<.5)return ['#ff2528',1-age/.5,1,.7];
}
export function drawAuxBody(r,c,g,e,atlas,f,{left,top,w,h}){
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
 if(e.key==='queen'&&g.buff(e,'hateLight')){
  c.save();c.translate(left,top);c.scale(w/f.w,h/f.h);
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
 const whistling=e.key==='kromer'&&e.visualCast?.slot==='a'&&t-e.visualCast.at<1;
 const song=whistling||Object.values(s.whistles||{}).some(w=>w.until>t);
 for(const [active,text,color]of [[song,'♪♫♪','#a80f31'],[e.visuals?.brandUntil>t,'ㄱZかㅅRひㄴAあ','#172653']]){
  if(!active)continue;
  c.save();c.scale(.01,.01);c.font='bold 44px sans-serif';c.textAlign='center';c.strokeStyle=text[0]==='♪'?'#320014':'#779aff';c.lineWidth=4.5;c.fillStyle=color;
  for(let i=0;i<text.length;i++){
   const a=t*2+i*tau/text.length,x=Math.cos(a)*.93,y=whistling&&text[0]==='♪'?-1.17+Math.sin(a)*.22:Math.sin(a)*.75;
   c.strokeText(text[i],x*100,y*100);c.fillText(text[i],x*100,y*100);
  }
  c.restore();
 }
 const cast=e.visualCast;
 if(e.key==='yan'&&cast?.slot==='a'&&t-cast.at<.42&&!g.buff(e,'yanDistorted')){
  const f=FRAMES.yanHand,a=loadAtlas(f.sheet);
  if(a.complete&&a.naturalWidth){
   c.globalAlpha*=Math.min(1,(cast.at+.42-t)*8);c.rotate(cast.angle);
   c.drawImage(a,f.x,f.y,f.w,f.h,-.45,-.56,1.6,1.6*f.h/f.w);
  }
 }
 c.restore();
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
function actionRange(c,cam,g,e){
 const v=e.visualCast,s=e.state;
 if(s.warpUntil>g.time)circle(c,cam,e,5.5,'#ffdf6799','#ffc32a12');
 if(e.buffet&&g.buff(e,'buffetStride'))circle(c,cam,e,7,'#f1396077','#e21c4117');
 if(!v)return;
 const age=g.time-v.at,a=v.angle,dx=Math.cos(a),dy=Math.sin(a);
 if(v.slot==='a'){
  if(e.key==='yi'&&age<.5)circle(c,cam,v.origin,e.goldenBough?1.1:7.5,'#bcefffaa','#94ddff17');
  if(e.key==='kromer'&&age<.6)circle(c,cam,v.origin,7.5,'#d65c7088','#af123617');
  if(e.key==='dongrang'&&age<.3)circle(c,cam,v.origin,5.3,'#d9f672ae','#bfc44a1a');
  if(e.key==='heathcliff'&&(age<.72||s.landSlam||g.time-s.landSlamAt<.25)){
   const m=e.motion,air=m?.actionTag==='heathQ';
   const at=air?{x:e.x+m.dx*m.remaining,y:e.y+m.dy*m.remaining}:s.landSlamAt>=v.at?s.landPoint:{x:v.origin.x+dx*1.8,y:v.origin.y+dy*1.8};
   circle(c,cam,at,1.8,'#dcbfff','#bb82fd24');
  }
 }
 if(s.yanBarrage)sector(c,cam,e,5,a,Math.PI,'#879aff','19');
 if(e.key==='meursault'&&v.slot==='q'&&age<.77){
  const origin=s.punchPoint?.at>=v.at?s.punchPoint:e;
  c.beginPath();
  for(const [l,w] of [[0,1.3],[4.5,1.3],[4.5,-1.3],[0,-1.3]]){
   const p=cam.worldToScreen({x:origin.x+dx*l-dy*w,y:origin.y+dy*l+dx*w},.04);c.lineTo(p.x,p.y);
  }
  c.closePath();c.fillStyle=age<.5?'#adcafa21':'#aacfff55';c.strokeStyle='#c0daff';c.lineWidth=1.7;c.fill();c.stroke();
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
   if(swing&&g.time-swing.at<.62)sector(c,cam,swing.point||e,4,swing.angle,Math.PI,'#ff7861',swing.point?'44':'18');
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
