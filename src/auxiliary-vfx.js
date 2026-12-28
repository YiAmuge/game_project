import {FRAMES,loadAtlas} from './art.js';

const tau=Math.PI*2;
export function drawAuxBody(r,c,g,e,atlas,f,{left,top,w,h}){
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
 if(s.warpUntil>t){
  c.lineCap='round';c.shadowBlur=9;c.shadowColor='#ff5313';
  for(let i=0;i<4;i++){
   c.beginPath();c.strokeStyle=i%2?'#ffbd24':'#d22221';c.lineWidth=.075;
   for(let j=0;j<=72;j++){
    const a=t*6+j*.096+i*Math.PI/2,r=.08+j/59;
    c.lineTo(Math.cos(a)*r,Math.sin(a)*r);
   }c.stroke();
  }
 }
 const song=Object.values(s.whistles||{}).some(w=>w.until>t);
 for(const [active,text,color]of [[song,'♪♫♪','#a80f31'],[e.visuals?.brandUntil>t,'指令印','#172653']]){
  if(!active)continue;
  c.font='bold .44px sans-serif';c.textAlign='center';c.strokeStyle=song?'#320014':'#779aff';c.lineWidth=.045;c.fillStyle=color;
  for(let i=0;i<text.length;i++){
   const a=t*2+i*tau/3,x=Math.cos(a)*.93,y=Math.sin(a)*.75;
   c.strokeText(text[i],x,y);c.fillText(text[i],x,y);
  }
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
export function drawFields(c,cam,g){
 c.save();
 for(const e of g.champions()){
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
