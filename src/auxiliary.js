import {distance,direction,segmentDistance} from './geometry.js';
import {area,dash,gregorStack} from './skills.js';
import {rectangle} from './reworks.js';
import {cleanse} from './debuffs.js';
import {harvestTrees} from './v06-champions.js';
import {settleBody,moveBody} from './collision.js';
import {maxLevel} from './golden-bough.js';
import {SANDWICH} from './ezra-data.js';
import {capacity as bloodCapacity} from './nosferatu.js';
import * as Moses from './moses.js';
import * as Jamila from './jamila.js';
import * as Yan from './yan.js';
import * as Sora from './sora.js';
import * as Ahab from './ahab-ego.js';
import * as Nikolai from './nikolai.js';
import * as Ppui from './ppui.js';
import * as Maxim from './maxim.js';
import * as Denis from './denis.js';
import {applyHarpoon} from './new-champions.js';
import {validate as validateTether} from './v08-champions.js';

export const moved=new Set(['meursault','honglu','rodya','ishmael','gubo','ahab','queequeg','marton','dongbaek','nikolai','ppui','denis']);
export const newTactical=e=>moved.has(e.key)&&!e.buffet&&!Ahab.active(e);
export const transformReady=e=>e.key==='gregor'&&e.state.mutations>=7;
const stockSlot=e=>e.key==='maxim'?'a':['marton','dongbaek'].includes(e.key)?'q':null;
export function charges(g,e,slot){
 if(slot!==stockSlot(e))return null;
 const s=e.state.reserve??={count:2,ready:Infinity};
 return {current:s.count,max:2,remaining:s.count===2?0:Math.max(0,s.ready-g.time)};
}
export function spend(g,e,slot){
 if(slot!==stockSlot(e))return;
 const s=e.state.reserve;
 if(s.count===2)s.ready=g.time+g.cooldown(e,slot);
 s.count--;e[slot+'Cd']=s.count?0:Math.max(0,s.ready-g.time);
}
export function recast(g,e){
 return Boolean(e.state.warpUntil>g.time||g.buff(e,'hateLight')||transformReady(e)||Nikolai.recast(g,e)||
  e.key==='honglu'&&e.state.insightUntil>g.time||
  e.key==='yan'&&e.goldenBough&&Yan.distorted(g,e));
}
export function available(g,e,slot){
 const s=e.state;
 if(slot==='q'){
  if(e.key==='denis')return e.ammo>=3&&!s.denisBurst;
  if(e.key==='nikolai')return e.goldenBough||!s.cuttingUntil&&Nikolai.inRange(g,e);
  return true;
 }
 if(slot!=='a')return true;
 switch(e.key){
 case 'alisa':return s.heat>0;
 case 'yi':return s.fragments>0;
 case 'ahab':return !Ahab.active(e);
 case 'sora':return !Sora.ego(g,e);
 case 'yan':return !Yan.distorted(g,e)||Boolean(e.goldenBough);
 case 'gregor':return !g.buff(e,'mutant')&&!(s.mutateReady>g.time);
 case 'sinclair':return !g.buff(e,'marks');
 case 'mei':return !s.heatUntil;
 case 'ppui':return e.buffet?!s.buffetQ:(s.ppuiCharges??2)>0;
 case 'nosferatu':return !s.bloodCharge;
 case 'jamila':return !Jamila.reloading(e)&&e.ammo<g.ammoCap(e);
 case 'denis':return !s.denisRound&&Denis.charges(g,e).current>0;
 default:return true;
 }
}
export function validate(g,e,slot,p,options){
 if(!available(g,e,slot)||charges(g,e,slot)?.current===0)return false;
 if(!(slot==='q'&&e.key==='nikolai'&&e.goldenBough)&&(slot==='a'?['maxim','starbuck']:['nikolai','rodya','queequeg']).includes(e.key)&&(g.stat(e,'root')||g.stat(e,'captured')))return false;
 if(slot==='a'&&e.key==='queequeg')return validateTether(g,e,'a',p);
 if(slot==='a'&&e.key==='denis')return Denis.validate(g,e,slot,p,options);
 return true;
}
const allyRange=(g,e,p,r)=>g.champions(e.team).filter(t=>t.alive&&!t.state.posthumous&&distance(p,t)<=r);
function ring(g,e,r,p=e,color='#b8ef7c'){
 g.effects.push({type:'ring',source:e.id,x:p.x,y:p.y,r,color,life:.45,maxLife:.45});
}
function push(g,e,t,d,n){g.startMotion(t,d,n,{kind:'knock',source:e,speed:18,forcedMaxSpeed:18});}
function endWarp(g,e){
 delete e.state.warpUntil;
 area(g,e,e,5.5,110,t=>push(g,e,t,direction(e,t),1.5));e.state.warpBurst={at:g.time,x:e.x,y:e.y};
 if(e.goldenBough)g.heal(e,e,(e.maxHp-e.hp)*.12,false);
}
export function tactical(g,e,p,d,options){
 const s=e.state,angle=Math.atan2(d.y,d.x);
 switch(e.key){
 case 'denis':return Denis.cast(g,e,'q',p,d,options);
 case 'nikolai':{
  if(e.goldenBough){
   if(s.cuttingUntil)delete s.cuttingUntil;
   else s.cuttingUntil=Infinity;
   break;
  }
  e.qCd=0;
  const start=()=>{s.cuttingUntil=g.time+10;};
  g.startMotion(e,d,Math.min(distance(e,p),3.5),{phaseEnemies:true,speed:18,maxSpeed:18,onComplete:start});break;
 }
 case 'meursault':
  s.punchUntil=g.time+.5;
  g.schedule(e,.5,()=>{s.punchPoint={x:e.x,y:e.y,at:g.time};rectangle(g,e,d,4.5,2.6,220,t=>g.status(t,'root',1,1,e));});break;
 case 'honglu':
  g.cone(e,d,5,Math.PI*2/3,180,t=>push(g,e,t,direction(e,t),2),{exact:true});
  g.zones.push({kind:'current',source:e,x:e.x,y:e.y,d,r:5,until:g.time+2});break;
 case 'ishmael':
  g.emitSound?.('detonation',e,{slot:'q',phase:'shield-shock',family:'shield',element:'metal'});
  s.bash={x:e.x,y:e.y,angle,at:g.time};
  g.cone(e,d,4.5,Math.PI*.75,170,t=>{
   g.status(t,'weak',.3,2,e);g.status(t,'stun',1,.8,e);
   if(t.kind==='champion')e.rCd=Math.max(0,e.rCd-5);
  },{exact:true});break;
 case 'rodya':g.addBuff(e,'sentence',5,{copy:false});dash(g,e,d,5,0,()=>{},{speed:22,maxSpeed:22,phaseEnemies:true});break;
 case 'gubo':
  g.bullet(e,d,120,9.5,{width:.2,color:'#a62c45',onHit:first=>{
   const spread=Math.PI*130/180;
   const origin={type:'guboBlast',source:e.id,x:first.x,y:first.y,anchorId:first.id,r:5,angle,spread,theme:'gubo',life:.8,maxLife:.8,windup:.35};
   g.effects.push(origin);
   g.schedule(e,.35,()=>{
    origin.x=first.x;origin.y=first.y;delete origin.anchorId;
    area(g,e,origin,5,0,t=>{
    const v=direction(origin,t);
    if(t!==first&&v.x*d.x+v.y*d.y>=Math.cos(spread/2))g.deal(e,t,165);
   });},{autonomous:true});
  }});break;
 case 'ahab':rectangle(g,e,d,4.5,3.5,180,t=>{applyHarpoon(g,e,t);push(g,e,t,d,3.5);});break;
 case 'queequeg':
  g.startMotion(e,d,4.5,{phaseEnemies:true,speed:17,maxSpeed:17,onStep:(from,to)=>{
   const t=g.units.find(t=>g.hostile(e,t)&&segmentDistance(t,from,to)<=t.radius+e.radius&&g.clearLine(e,t));
   if(t){delete e.motion;settleBody(g,e,from);g.deal(e,t,190);g.status(t,'slow',.5,2.5,e);g.status(t,'captured',1,2.5,e);}
  }});break;
 case 'dongbaek':{
  const buds=e.buds??=[];if(buds.length>=3)buds.shift();
  buds.push({x:p.x,y:p.y,until:g.time+30});break;
 }
 case 'ppui':
  for(const ally of allyRange(g,e,p,3.8))Ppui.cleanseAlly(g,e,ally);
  ring(g,e,3.8,p,'#ff9cac');break;
 case 'marton':
  g.emitSound('slam',e,{phase:'root-slam',family:'hammer',element:'wood',x:p.x,y:p.y});
  s.martonGroundStrike=e.attackSerial;s.rootHits??={};s.rootImmune??={};
  area(g,e,p,2.2,120,t=>{
   if(s.rootImmune[t.id]>g.time)return;
   if(s.rootHits[t.id]>=g.time){
    g.status(t,'root',1,1.2,e);
    if(g.stat(t,'root')){s.rootImmune[t.id]=g.time+5;delete s.rootHits[t.id];return;}
   }
   s.rootHits[t.id]=g.time+2;
  },{sound:{family:'spear',phase:'marton-root-hit'}});
  g.effects.push({source:e.id,damageKind:'skill',slot:'q',type:'burst',shape:{kind:'circle',range:2.2},x:p.x,y:p.y,r:2.2,angle,theme:e.key,life:.4,maxLife:.4});break;
 }
 return true;
}
export function releaseBlood(g,e){
 const s=e.state;
 if(!s?.bloodCharge||!e.alive)return false;
 const ratio=Math.min(1,Math.max(0,(g.time-s.bloodCharge.at)/2)),hp=e.hp;
 delete s.bloodCharge;
 g.selfDamage(e,e.maxHp*(.01+.19*ratio),{nonLethal:true});
 s.bloodFeast=Math.min(bloodCapacity(g,e),(s.bloodFeast||0)+Math.round(10+190*ratio));
 if(hp>e.hp)g.addShield(e,(hp-e.hp)*.5,'thirst-'+e.id,3);
 e.visuals.thirstAt=g.time;
 e.aCd=g.cooldown(e,'a');
 return true;
}
export function cast(g,e,p,d,options={}){
 const s=e.state;
 switch(e.key){
 case 'yi':{
  const count=e.goldenBough?s.fragments:1;s.fragments-=count;
  if(e.goldenBough){
   g.heal(e,e,(e.maxHp-e.hp)*count*.015,false);s.neutralSpeed=count*.03;g.addBuff(e,'neutralize',3,{copy:false});
  }else{
   for(const t of allyRange(g,e,e,7.5)){
    const id='yi-'+e.id,old=t.shields.find(v=>v.source===id&&v.until>g.time)?.value||0;
    g.addShield(t,Math.min(old+t.maxHp*.05,t.maxHp*.2),id,3);
    t.shields.find(v=>v.source===id).passive='yi';
   }
   ring(g,e,7.5,e,'#acdfed');g.support(e);
  }break;
 }
 case 'faust':
  e.visuals.observeAt=g.time;
  g.addBuff(e,'explore',5,{copy:false});
  if(e.level>=maxLevel(e))g.addShield(e,e.maxHp*.07,'observe-'+e.id,5);
  else for(let i=1;i<=5;i++)g.schedule(e,i,()=>g.award(e,e.level*3,0));break;
 case 'don':g.selfDamage(e,e.maxHp*.12,{nonLethal:true});cleanse(g,e);g.addBuff(e,'passion',2,{copy:false});break;
 case 'ryoshu':
  s.paintUntil=g.time+.35;s.paintSwing={angle:Math.atan2(d.y,d.x),at:g.time};
  g.schedule(e,.35,()=>{s.paintSwing.point={x:e.x,y:e.y};g.cone(e,d,4,Math.PI,240,undefined,{exact:true,visual:false});g.addShield(e,(e.maxHp-e.hp)*.12,'paint-'+e.id,3);});break;
 case 'heathcliff':{
  const flying=e.motion?.actionTag==='heathQ';
  if(flying){s.landSlam=true;break;}
  const pt={x:e.x+d.x*1.8,y:e.y+d.y*1.8};
  e.channelUntil=g.time+.5;
  g.schedule(e,.5,()=>{s.heathSlamAt=g.time;s.heathSlamFacing=Math.atan2(d.y,d.x);g.emitSound('slam',e,{phase:'heath-landing',family:'club'});area(g,e,pt,1.8,120,t=>g.status(t,'stun',1,1,e));ring(g,e,1.8,pt,'#c3a4ff');});break;
 }
 case 'sinclair':g.selfDamage(e,e.maxHp*.05,{nonLethal:true});g.changeAmmo(e,1,{external:false});g.addMark(e);break;
 case 'myo':case 'outis':if(e.key==='outis')s.strategyFlash=g.time+.45;e.ammo=g.ammoCap(e);e.reloadProgress=0;break;
 case 'gregor':
  if(transformReady(e)){
   s.mutations=0;s.mutateReady=g.time+(e.goldenBough?25:30);s.transformed=true;s.mutantExtension=0;
   e.ammo=Math.min(g.ammoCap(e),e.ammo+2);e.qCd=e.aCd=0;
   const hp=e.maxHp;g.addBuff(e,'mutant',5);e.maxHp=g.maxHp(e);e.hp=Math.max(1,e.hp+e.maxHp-hp);e.radius=.48*1.15;s.mutantTick=g.time+.5;
  }else{g.selfDamage(e,e.maxHp*.03);if(e.alive)gregorStack(g,e);}break;
 case 'gahwan':if(s.warpUntil)endWarp(g,e);else s.warpUntil=g.time+2.5;break;
 case 'nelly':g.changeAmmo(e,1,{external:false});s.bindUntil=g.time+3;break;
 case 'starbuck':dash(g,e,d,5.3,210,()=>{},{exactWidth:true,hitWidth:.75,speed:19,maxSpeed:19});break;
 case 'dongrang':{
  let total=0;s.harvestSwing={at:g.time,x:e.x,y:e.y,angle:e.facing};harvestTrees(g,e,4.5);area(g,e,e,4.5,0,t=>{total+=g.deal(e,t,160);});g.heal(e,e,total*.3,false,{lifesteal:true});break;
 }
 case 'kromer':
  g.emitSound('whistle',e,{phase:'kromer-whistle'});s.whistleWave={at:g.time,x:e.x,y:e.y};
  for(const t of g.champions(1-e.team))if(g.hostile(e,t)&&distance(e,t)<=7.5&&!g.debuffImmune(t)&&!(t.ccImmuneUntil>g.time)){
   g.status(t,'weak',.1,3,e);(t.state.whistles??={})[e.id]={until:g.time+3,checkUntil:g.time+1.5};
  }break;
 case 'moses':
  e.channelUntil=g.time+.5;s.mosesSmoking={at:g.time};g.emitSound('breath',e,{phase:'moses-inhale'});
  g.schedule(e,.5,()=>{s.mosesAir=Moses.airCap(g,e);delete s.mosesRecovering;delete s.mosesSmoking;g.addShield(e,e.maxHp*.05,'breathe-'+e.id,5);});break;
 case 'ezra':
  e.visuals.sandwichAt=g.time;
  for(let i=1;i<=SANDWICH.bites;i++)g.schedule(e,i*SANDWICH.interval,()=>g.heal(e,e,e.maxHp*.03,false));
  break;
 case 'ppui':{
  const form=s.buffetGeneration;
  for(let i=0;i<3;i++)g.schedule(e,.1*i,()=>{
   if(e.buffet&&e.state.buffetGeneration===form)area(g,e,e,5,70,t=>{if(i===2)g.status(t,'root',1,.3,e);});
  });
  break;
 }
 case 'hohenheim':g.addShield(e,e.maxHp*.3,'voltage-'+e.id,3);s.voltageRate=e.maxHp*.1;break;
 case 'alisa':g.heal(e,e,e.maxHp*(.05+(s.heat||0)*.035),false);s.heat=0;break;
 case 'rudolph':{
  const spend=Math.min(e.hp-1,e.hp*.1);e.hp-=spend;e.ammo=Math.min(g.ammoCap(e),e.ammo+35);g.addShield(e,spend,`focus-${e.id}`);break;
 }
 case 'maxim':return Maxim.crash(g,e,p);
 case 'kim':g.addBuff(e,'salju',2,{copy:false});e.attackCd=Math.min(e.attackCd,.5);break;
 case 'yan':
  if(Yan.distorted(g,e))return Yan.command(g,e,p,1);
  g.bullet(e,d,150,8,{color:'#27388d',width:.32,championsOnly:true,yanBrand:true,onHit:t=>{
   g.status(t,'weak',.3,2,e);g.status(t,'slow',.3,2,e);t.visuals.brandUntil=g.time+2;
  }});break;
 case 'sora':s.quietUntil=g.time+3;break;
 case 'jamila':Jamila.beginReload(g,e);e.state.lcaReload.manual=true;break;
 case 'mei':s.heatUntil=g.time+2.5;s.heatLimit=g.time+5;e.aCd=0;break;
 case 'queen':if(g.buff(e,'hateLight'))delete e.buffs.hateLight;else g.addBuff(e,'hateLight',5,{copy:false});break;
 case 'nosferatu':
  s.bloodCharge={at:g.time};e.aCd=0;
  if(!options.hold)releaseBlood(g,e);
  break;
 }
 return true;
}
export function onMove(g,e,from){
 if(!e.state?.whistles||e.motion?.forced||g.stat(e,'taunt'))return;
 for(const [id,w] of Object.entries(e.state.whistles)){
  if(w.checkUntil<=g.time)continue;
  const source=g.units.find(u=>u.id===Number(id));
  if(source&&(e.x-from.x)*(from.x-source.x)+(e.y-from.y)*(from.y-source.y)>1e-8){
   g.status(e,'slow',.5,1.5,source);w.checkUntil=0;
  }
 }
}
export function tick(g,e,dt){
 const s=e.state,slot=stockSlot(e);
 if(slot&&s.reserve){
  const r=s.reserve;
  while(r.count<2&&r.ready<=g.time+1e-8){r.count++;r.ready=r.count<2?r.ready+g.cooldown(e,slot):Infinity;}
  e[slot+'Cd']=r.count?0:Math.max(0,r.ready-g.time);
 }
 if(s.bloodCharge&&g.time+1e-8>=s.bloodCharge.at+2)releaseBlood(g,e);
 if(s.landSlam&&e.motion?.actionTag!=='heathQ')delete s.landSlam;
 if(s.whistles)for(const [id,w]of Object.entries(s.whistles))if(w.until<=g.time)delete s.whistles[id];
 if(s.warpUntil<=g.time)endWarp(g,e);
 if(s.heatUntil<=g.time){delete s.heatUntil;e.aCd=g.cooldown(e,'a');}
 if(s.cuttingUntil<=g.time){delete s.cuttingUntil;e.qCd=g.cooldown(e,'q');}
 if(s.voltageRate){
  const shield=e.shields.find(v=>v.source==='voltage-'+e.id&&v.until>g.time&&v.value>0);
  if(shield)shield.value=Math.max(0,shield.value-dt*s.voltageRate);else delete s.voltageRate;
 }
 if(e.buds?.length)e.buds=e.buds.filter(b=>{
  if(!b.trigger&&b.until<=g.time)return false;
  if(!b.trigger&&g.champions(1-e.team).some(t=>g.hostile(e,t)&&distance(b,t)<=2.5+t.radius))b.trigger=g.time+.8;
  if(!(b.trigger<=g.time))return true;
  g.action(e,'skill',()=>area(g,e,b,2.5,80,t=>{g.status(t,'root',1,1.1,e);t.exposedUntil=Math.max(t.exposedUntil||0,g.time+3);}));
  ring(g,e,2.5,b,'#ffe591');return false;
 });
}

// A stationary fan carries enemies forward without interrupting their own movement.
export function drift(g,z,dt){
 const {source,d,r}=z;
 for(const t of g.units){
  if(!g.hostile(source,t)||!['champion','minion','neutral','trooper'].includes(t.kind)||t.motion||t.ccImmuneUntil>g.time||g.debuffImmune(t)||t.state?.warpUntil>g.time)continue;
  const x=t.x-z.x,y=t.y-z.y,len=Math.hypot(x,y);
  if(len>r+t.radius||x*d.x+y*d.y<len*.5||!g.clearLine(z,t))continue;
  moveBody(g,t,d.x*3*dt,d.y*3*dt);
 }
}
