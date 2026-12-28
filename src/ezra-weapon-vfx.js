import{ATLAS_FILES,FRAMES,loadAtlas}from'./art.js';
import{SANDWICH}from'./ezra-data.js';
import{gripSourcePoint}from'./weapon-grips.js';

// These source anchors follow the blue bit, independently of the hammer's rotation.
export function ezraDrillAxis(m,pivot){
 return {base:gripSourcePoint([.87,.53],m,pivot),tip:gripSourcePoint([.87,.99],m,pivot)};
}
export function drawEzraDrillEffect(c,g,e,m,pivot){
 const attack=e.state.ezraAttack,age=g.time-(attack?.startedAt??-99);
 if(attack?.weapon!==2||age<0||age>=.55||!e.alive)return;
 const{base,tip}=ezraDrillAxis(m,pivot),dx=tip.x-base.x,dy=tip.y-base.y,len=Math.hypot(dx,dy),nx=-dy/len,ny=dx/len,fade=Math.min(1,age/.025)*Math.min(1,(.55-age)/.12);
 c.save();c.globalCompositeOperation='lighter';c.lineCap='round';c.shadowColor='#00dfff';c.shadowBlur=9;
 const point=(t,side)=>({x:base.x+dx*t+nx*side,y:base.y+dy*t+ny*side});
 // Opposite helical highlights slide down the cone to suggest a rotating bit.
 for(let thread=0;thread<2;thread++){
  c.beginPath();for(let i=0;i<=36;i++){const t=i/36,r=len*.22*(1-t)+.006,phase=age*65-t*15+thread*Math.PI,p=point(t,Math.sin(phase)*r);if(i)c.lineTo(p.x,p.y);else c.moveTo(p.x,p.y);}
  c.globalAlpha=fade*(thread?.65:.9);c.strokeStyle=thread?'#28a8ff':'#d9ffff';c.lineWidth=thread?.017:.023;c.stroke();
 }
 for(let bolt=0;bolt<3;bolt++){
  c.beginPath();for(let i=0;i<=7;i++){const t=i/7,side=Math.sin(i*8.7+bolt*11+Math.floor(age*35))*len*.20*(1-t),p=point(t,side);if(i)c.lineTo(p.x,p.y);else c.moveTo(p.x,p.y);}
  c.globalAlpha=fade*.6;c.strokeStyle=bolt?'#27dfff':'#f0ffff';c.lineWidth=.013;c.stroke();
 }
 c.restore();
}

const foodSheet=ATLAS_FILES.indexOf('ezra-sandwich');
const {bites,interval}=SANDWICH;
const duration=bites*interval,lowerTime=.18,crumbLife=.36;
const crumbs=['#fff4ce','#ffb633','#b4de39','#ffda28','#ffedb1','#82b819','#db7b23'];
const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
const eatingAge=(g,e)=>g.time-(e.visuals?.sandwichAt??-Infinity);

// The whole sprite dips into the bite, then bounces back with the crumbs.
export function sandwichBob(g,e){
 const age=eatingAge(g,e);
 if(age<0||age>=duration+.2)return 0;
 const t=age-Math.round(age/interval)*interval;
 return age<interval/2?0:.048*smooth((t+.14)/.14)*(1-smooth(t/.12))-.032*Math.sin(Math.PI*smooth((t-.04)/.16));
}

function drawCrumbs(c,bite,t){
 for(let i=0;i<crumbs.length;i++){
  const phase=i*2.4+bite*1.7,speed=.38+.09*(i%4),size=(.048+.013*(i%3))*(1-t*t);
  c.save();
  c.translate((.35+Math.cos(phase)*speed)*t,(-.59+.42*Math.sin(phase))*t+1.31*t*t);
  c.rotate(phase+t*(i%2?5:-5));
  c.globalAlpha*=1-smooth((t-.64)/.36);
  c.fillStyle='#693c22';
  c.fillRect(-size*.61,-size*.61,size*1.22,size*1.22);
  c.fillStyle=crumbs[i];
  c.fillRect(-size/2,-size/2,size,size);
  c.restore();
 }
}

// Coordinates are local to the right-facing body, in world units from its feet.
export function drawSandwich(c,g,e,p){
 const age=eatingAge(g,e);
 if(!e.alive||age<0||age>=duration+crumbLife)return false;
 const food=loadAtlas(foodSheet),f=FRAMES.ezraGlove,glove=loadAtlas(f.sheet);
 if(!food.naturalWidth||!glove.naturalWidth)return false;
 const count=Math.min(bites,Math.floor(age/interval)),since=age-count*interval;
 const holding=age<duration+lowerTime;
 const lift=smooth(age/.32)*(1-smooth((age-duration)/lowerTime));
 const recoil=Math.sin(Math.PI*smooth(since/interval));
 c.save();c.translate(p.origin.x,p.origin.y);c.scale(p.flip,1);
 c.translate(.178,-1.46); // mouth in ezra-v103
 if(holding){
  c.save();
  c.translate(-.59*(1-lift)+.075*recoil,.49*(1-lift)+.19*recoil);
  c.rotate(.5*lift-.16*recoil);
  // Move the remaining crust closer to the lips after each bite.
  const eaten=count ? .19*(count-1+smooth(since/.16)) : 0;
  const width=.84*(1-eaten*.35),height=width*food.naturalHeight/food.naturalWidth;
  const x=-width*(.14+eaten*.85),y=-height*(.82-eaten*.91);
  if(count<bites){
   c.save();
   c.globalAlpha*=smooth(age/.10);
   if(count){
    const edge=x+width*(.14+count*.19);
    c.beginPath();c.moveTo(edge,y);
    for(let i=0;i<5;i++)c.quadraticCurveTo(edge+.093,y+height*(i+.5)/5,edge,y+height*(i+1)/5);
    c.lineTo(x+width,y+height);c.lineTo(x+width,y);c.closePath();c.clip();
   }
   c.drawImage(food,x,y,width,height);
   c.restore();
  }
  c.translate(.32-.22*eaten,.148);
  c.rotate(-1.03*lift);c.scale(1,-1);
  c.drawImage(glove,f.x,f.y,f.w,f.h,-.21,-.174,.4,.4*f.h/f.w);
  c.restore();
 }
 if(count&&since<crumbLife)drawCrumbs(c,count,since/crumbLife);
 c.restore();
 return holding;
}
