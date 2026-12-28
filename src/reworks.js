import * as Bough from './golden-bough.js';
import * as Debuffs from './debuffs.js';
import { RULES, WORLD } from './data.js';
import { clamp,distance,direction,segmentDistance } from './geometry.js';
import { settleBody } from './collision.js';
import { area } from './skills.js';
import { instantCharge } from './heathcliff.js';

// Shared rectangles use full width; circle/body intersection includes the target radius.
export function rectangle(g,e,d,range,width,damage,hit=()=>{}){
 const hits=[];
 g.effects.push({type:'strikeRect',source:e.id,theme:e.key,x:e.x,y:e.y,r:range,angle:Math.atan2(d.y,d.x),shape:{kind:'rect',range,width,angle:Math.atan2(d.y,d.x)},slot:e.actionKind==='skill'?e.castSlot:undefined,life:.24,maxLife:.24});
 for(const t of [...g.units])if(g.hostile(e,t)&&g.clearLine(e,t)){
  const x=t.x-e.x,y=t.y-e.y,along=x*d.x+y*d.y,side=Math.abs(y*d.x-x*d.y);
  if(Math.hypot(Math.max(0,-along,along-range),Math.max(0,side-width/2))<=t.radius){const shield=g.shield(t),actual=g.deal(e,t,damage);hit(t,actual,Math.max(0,shield-g.shield(t)));hits.push(t);}
 }
 return hits;
}
export function heathCharge(g,e,point){
 const elapsed=Math.max(0,g.time-(e.state.chargeAt??g.time)),progress=instantCharge(g,e)?1:clamp(elapsed/1.5,0,1),range=.5+6.5*progress,d=g.aim(e,point),len=Math.min(range,Math.max(.5,distance(e,point)));
 const landing=g.safeLanding(e,{x:e.x+d.x*len,y:e.y+d.y*len},len);
 return {elapsed,progress,range,ready:true,radius:1.8,damage:75+125*progress,stun:0,landing};
}
export function cancelHeath(e){if(e.key==='heathcliff'){delete e.state.chargeAt;delete e.state.chargeAim;}}
export function releaseHeath(g,e,p){
 if(e.key!=='heathcliff'||e.state.chargeAt===undefined)return false;
 if(!e.alive||g.stat(e,'stun')||g.stat(e,'silence')||g.stat(e,'root')||g.stat(e,'captured')||e.motion||g.hidden(e)){cancelHeath(e);return false;}
 const shape=heathCharge(g,e,p||e.state.chargeAim),d=direction(e,shape.landing);cancelHeath(e);e.qCd=g.cooldown(e,'q');e.lastAttackAt=g.time;
 const land=()=>{
  g.emitSound?.('slam',e,{phase:'heath-landing',family:'club'});e.state.heathSlamAt=g.time;e.state.heathSlamFacing=Math.atan2(d.y,d.x);
  if(e.state.landSlam){
   delete e.state.landSlam;e.state.landSlamAt=g.time;e.state.landPoint={x:e.x,y:e.y};
   area(g,e,e,1.8,120,t=>g.status(t,'stun',1,1,e));
   g.effects.push({type:'ring',x:e.x,y:e.y,r:1.8,color:'#c3a4ff',life:.45,maxLife:.45});
  }
  area(g,e,e,shape.radius,shape.damage,t=>{if(shape.stun)g.status(t,'stun',1,shape.stun,e);});g.effects.push({type:'burst',x:e.x,y:e.y,r:shape.radius,theme:'heathcliff',life:.5,maxLife:.5});
 };
 return g.action(e,'skill',()=>g.startMotion(e,d,distance(e,shape.landing),{kind:'leap',actionTag:'heathQ',ignoreWalls:true,arcHeight:3,minDuration:distance(e,shape.landing)/RULES.dashSpeed,phaseEnemies:true,onComplete:land}));
}
export function faust(g,e,slot,p,d){
 if(slot==='q'){
  g.cone(e,d,5,Math.PI,230,t=>{
   const away=direction(e,t),len=Math.max(0,5+t.radius+.18-distance(e,t));
   g.startMotion(t,away,len,{kind:'knock',source:e,speed:18,forcedMaxSpeed:18});
   if(e.level>=Bough.maxLevel(e))g.status(t,'slow',.2,1.5,e);
  });
 }else{
  const len=Math.min(10,distance(e,p)),delay=1.25;e.channelUntil=e.level>=Bough.maxLevel(e)?g.time:g.time+delay;
  g.pending.push({type:'burst',source:e,x:e.x+d.x*len,y:e.y+d.y*len,r:4.8,at:g.time+delay,windup:delay,autonomous:e.level>=Bough.maxLevel(e),damage:680});
 }
 return true;
}
export function outis(g,e,d){
 const s=e.state;s.outisRush=true;
 const finish=()=>{delete s.outisRush;};
 let victim=null,finished=false;
 const blast=()=>{
  if(finished)return;finished=true;
  g.emitSound?.('explosion',e,{phase:'outis-shotgun',family:'shotgun',element:'fire',slot:'r'});s.outisRecoilAt=g.time;s.outisRecoilFacing=Math.atan2(d.y,d.x);
  const backward={x:-d.x,y:-d.y};g.cone(e,d,6.5,Math.PI*2/3,220,t=>{if(!t.alive&&e.alive){g.addBuff(e,'outisReload',3,{copy:false});e.rCd=Math.max(0,e.rCd-g.cooldown(e,'r')*.3);}},{exclude:new Set(victim?[victim.id]:[]),sound:{family:'shotgun',phase:'outis-shotgun-hit',slot:'r'}});
  g.effects.push({type:'outisShotgun',source:e.id,slot:'r',x:e.x,y:e.y,angle:Math.atan2(d.y,d.x),r:6.5,spread:Math.PI*2/3,theme:'outis',life:.5,maxLife:.5});
  if(victim){if(!g.startMotion(e,backward,2.5,{speed:18,maxSpeed:18,phaseEnemies:true,onComplete:finish}))finish();}else finish();
 };
 const ok=g.startMotion(e,d,4.5,{speed:12,maxSpeed:12,phaseEnemies:true,onStep:(from,to)=>{
  if(victim)return;
  const t=g.units.filter(t=>g.hostile(e,t)&&segmentDistance(t,from,to)<=t.radius+e.radius+.06&&g.clearLine(e,t)).sort((a,b)=>distance(from,a)-distance(from,b))[0];
  if(t){victim=t;g.deal(e,t,450);if(!t.alive&&e.alive){g.addBuff(e,'outisReload',3,{copy:false});e.rCd=Math.max(0,e.rCd-g.cooldown(e,'r')*.3);}g.status(t,'stun',1,1,e);delete e.motion;settleBody(g,e,from);blast();}
 },onComplete:blast});if(!ok)finish();return true;
}
export function honglu(g,e,slot,p,d){
 if(slot==='q'){
  if(e.state.insightUntil>g.time){finishInsight(g,e);return true;}
  e.state.insightHealingEvent=e.healingEvent;e.state.insightUntil=g.time+1.2;e.state.insightOrigin={x:e.x,y:e.y};e.phaseEnemiesUntil=g.time+1.2;
  g.addShield(e,350,`insight-${e.id}`,1.2);g.addBuff(e,'insight',1.2,{copy:false});
 }else{
  if(Bough.active(e)){for(const ally of g.champions(e.team).filter(a=>a.alive&&!g.hidden(a))){Debuffs.cleanse(g,ally);const z={kind:'waterfall',source:e,anchor:ally,healingEvent:e.healingEvent,x:ally.x,y:ally.y,r:3.5,until:g.time+4,nextTick:g.time+.3,tickEvery:.3,cleanse:true,cleansed:new Set()};g.zones.push(z);g.emitSound?.('waterfall',e,{slot:'r',x:z.x,y:z.y,duration:4,phase:'waterfall-start'});waterfallPulse(g,z,true);}return true;}
  const z=g.zones.find(z=>z.kind==='waterfall'&&z.source===e&&z.until>g.time);
  if(z)z.moving=!z.moving;
  else {const zone={kind:'waterfall',source:e,healingEvent:e.healingEvent,x:p.x,y:p.y,d:{...d},moving:true,r:6.5,until:g.time+3,nextTick:g.time+.5,tickEvery:.5,cleanse:true,cleansed:new Set()};g.zones.push(zone);g.emitSound?.('waterfall',e,{slot:'r',x:zone.x,y:zone.y,duration:3,phase:'waterfall-start'});waterfallPulse(g,zone,true);}
 }
 return true;
}
export function waterfallPulse(g,z,first=false){
 z.damage=first?120:60;z.heal=first?120+20*g.bonusHealthPercent(z.source):75+7*g.bonusHealthPercent(z.source);
 let healed=0;
 if(first)g.effects.push({type:'hongluWaterfall',source:z.source.id,x:z.x,y:z.y,r:z.r,life:.7,maxLife:.7});
 for(const t of [...g.units].filter(t=>t.alive&&!g.hidden(t)&&distance(t,z)<=z.r&&g.clearLine(z,t))){
  if(t.team===z.source.team&&t.kind==='champion'){
   healed+=g.heal(z.source,t,z.heal,true,{skillHeal:true,healingKey:z.healingEvent?.key,startedAt:z.healingEvent?.at});
   if(!z.cleansed.has(t.id)){t.status={};z.cleansed.add(t.id);}
  }else if(g.hostile(z.source,t)){
   // The single start splash represents both first damage and first healing.
   const shield=g.shield(t),dealt=g.deal(z.source,t,z.damage,{sound:{slot:'r',element:'water',phase:'waterfall-pulse',silent:first}});
   if(first&&(dealt>0||g.shield(t)<shield))g.effects.push({type:'hongluSplash',source:z.source.id,x:t.x,y:t.y,r:1.2,life:.5,maxLife:.5});
  }
 }
 if(!first&&healed>0)g.emitSound?.('water',z.source,{slot:'r',phase:'waterfall-heal',x:z.x,y:z.y});
}
export function tick(g,e){
 const s=e.state;
 if(e.key==='heathcliff'&&s.chargeAt!==undefined){
  if(g.stat(e,'stun')||g.stat(e,'silence')||g.stat(e,'root')||g.hidden(e)||e.motion||e.recall)cancelHeath(e);
  else{e.lastAttackAt=g.time;if(!e.player&&g.time-s.chargeAt>=1.5)releaseHeath(g,e,s.chargeAim);}
 }
 if(s.outisRush&&!e.motion)delete s.outisRush;
 if(s.gregorPulls){s.gregorPulls=s.gregorPulls.filter(id=>g.units.some(t=>t.id===id&&t.alive&&t.motion?.follow===e));if(!s.gregorPulls.length)delete s.gregorPulls;}
 if(s.ishmaelCast&&!s.ishmaelCast.fired&&g.stat(e,'stun'))delete s.ishmaelCast;
 if(s.ishmaelCast?.fired){const active=g.projectiles.some(p=>p.ishmaelOwner===e.id&&p.remaining>0)||g.units.some(t=>t.alive&&t.motion?.ishmaelOwner===e.id);if(!active)delete s.ishmaelCast;}
 if(s.insightUntil!==undefined&&g.time+1e-8>=s.insightUntil)finishInsight(g,e);
}
export function finishInsight(g,e){
 const s=e.state;if(s.insightUntil===undefined)return;
 delete s.insightUntil;delete e.buffs.insight;e.shields=e.shields.filter(a=>a.source!==`insight-${e.id}`);e.phaseEnemiesUntil=0;settleBody(g,e,s.insightOrigin);delete s.insightOrigin;
 for(const t of g.champions(e.team).filter(t=>t.alive&&distance(t,e)<=6))g.heal(e,t,500+5*g.bonusHealthPercent(e),false,{skillHeal:true,healingKey:s.insightHealingEvent?.key,startedAt:s.insightHealingEvent?.at});

 g.emitSound?.('water',e,{slot:'q',phase:'healing-ripple'});
 g.effects.push({type:'hongluRipple',source:e.id,theme:'honglu',x:e.x,y:e.y,r:6,life:.8,maxLife:.8});
}
export function easterEggs(g,dt){
 g.easterEggs??=new Set();const phrases={queequeg:'자, 막아내라!',starbuck:'엄호해라!',ishmael:'네 탓이군, 이스마엘!'};
 for(const e of g.champions().filter(e=>phrases[e.key]&&!e.trainingDummy)){
  const key=`${e.team}-${e.key}`,near=e.alive&&g.champions(e.team).some(a=>a.key==='ahab'&&a.alive&&distance(a,e)<=8);
  e.state.captainDwell=near?(e.state.captainDwell||0)+dt:0;
  if(!g.easterEggs.has(key)&&e.state.captainDwell+1e-8>=3){g.easterEggs.add(key);e.easterText={text:phrases[e.key],until:g.time+2};}
 }
}

export function ishmael(g,e,d){
 const cast={d:{...d},windupUntil:g.time+.235};e.state.ishmaelCast=cast;e.channelUntil=cast.windupUntil;
 g.schedule(e,.235,()=>{
  if(e.state.ishmaelCast!==cast)return;cast.fired=true;
  g.bullet(e,d,300,16,{ishmaelOwner:e.id,speed:28,width:.585,pierce:Infinity,onHit:(t,p)=>{
   if(t.kind!=='champion')return;
   Bough.harpoonHit(g,e);
   p.remaining=0;p.hit=true;if(!t.alive)return;
   const front=e.radius+t.radius+.15;
   const pulled=g.startMotion(t,direction(t,e),Math.max(0,distance(t,e)-front),{kind:'knock',source:e,follow:e,stopDistance:front,speed:18,forcedMaxSpeed:18});
   if(pulled&&t.motion){t.motion.ishmaelOwner=e.id;t.state.harpoon={source:e.id,until:g.time+1.5};}
   g.status(t,'slow',.2,2,e);
  }});
 });return true;
}
