import * as Aux from './auxiliary.js';
import {cleanse} from './debuffs.js';
import * as Buffet from './buffet.js';
import * as Denis from './denis.js';
import * as Nikolai from './nikolai.js';
import {forwardEnd,stationaryContact} from './dash-hit.js';
import * as Effects from './bough-effects.js';
import * as Maxim from './maxim.js';
import * as Mei from './mei.js';
import * as AhabEgo from './ahab-ego.js';
import * as Bough from './golden-bough.js';
import*as Moses from'./moses.js';
import{FAN_ANGLE}from'./data.js';
import*as Queen from'./queen.js';
import*as Ezra from'./ezra.js';
export{EZRA_WEAPONS}from'./ezra-data.js';
import*as Nosferatu from'./nosferatu.js';
import * as Kromer from './kromer.js';
import * as Ppui from './ppui.js';
import * as Jamila from './jamila.js';
import * as Reworks from './reworks.js';
import * as Don from './don.js';
import { HEATH,instantCharge } from './heathcliff.js';
import * as Infestation from './infestation.js';
import * as Gregor from './gregor.js';
import * as Sora from './sora.js';
import * as Yan from './yan.js';
import*as GuboUltimate from'./gubo-ultimate.js';
import * as Hohenheim from './hohenheim.js';
import * as V12 from './v12-champions.js';
import { trapPoint } from './confinement.js';
import * as V08 from './v08-champions.js';
import * as V10 from './v10-champions.js';
import * as V06 from './v06-champions.js';
import * as New from './new-champions.js';
import * as Augments from './augments.js';
import { has,rangeBonus } from './augments.js';
import { RULES, RUNTIME_CHAMPIONS as CHAMPIONS, WORLD, terrainContains } from './data.js';
import { distance,direction,segmentDistance,clamp } from './geometry.js';
import { startRudolphWeapon,tickRudolphWeapon } from './rudolph-weapon.js';

function pushTarget(g,t,dx,dy,options={}){const length=Math.hypot(dx,dy);return g.startMotion(t,{x:dx/(length||1),y:dy/(length||1)},length,{kind:'knock',...options});}

export const EXPERIMENTAL_KEYS=[];
export const DRAG_KEYS=['moses','denis'];
export function dragChoice(key,dx,dy,min=18){
 if(Math.hypot(dx,dy)<min)return null;
 const choice=Math.abs(dx)>Math.abs(dy)?(dx<0?'left':'right'):(dy<0?'up':'down');return key==='denis'&&choice==='down'?null:choice;
}
export function area(g,e,p,r,damage,hit=()=>{},options={}){
 const hits=[];
 for(const t of [...g.units])if(g.hostile(e,t)&&distance(p,t)<=r+t.radius&&(options.ignoreWalls||g.clearLine(p,t))){
  if(typeof damage==='function'||damage>0)g.deal(e,t,typeof damage==='function'?damage(t):damage,options);
  hit(t);hits.push(t);
 }
 return hits;
}
export const dashBasic=(g,e)=>['mei','don','myo'].includes(e.key)||e.key==='ezra'&&Ezra.movementWeapon(g,e)||e.key==='gregor'&&Bough.active(e)&&g.buff(e,'mutant');
export const dashLength=(e,n)=>n+(['don','starbuck'].includes(e.key)?rangeBonus(e):0);
function dashRectangleHit(t,origin,to,d,halfWidth){
 const dx=t.x-origin.x,dy=t.y-origin.y,along=dx*d.x+dy*d.y,side=Math.abs(dx*d.y-dy*d.x),covered=(to.x-origin.x)*d.x+(to.y-origin.y)*d.y;
 return Math.hypot(Math.max(0,-along,along-covered),Math.max(0,side-halfWidth))<=t.radius;
}
export function dash(g,e,d,len,damage=0,hit=()=>{},options={}){
 const hitIds=new Set(),origin={x:e.x,y:e.y};
 const strike=(from,to,extra=1.2)=>{if(typeof damage==='function'||damage>0)for(const t of [...g.units])if(g.hostile(e,t)&&!hitIds.has(t.id)&&(options.exactWidth?dashRectangleHit(t,origin,e.actionKind==='basic'?forwardEnd(to,d,extra):to,d,options.hitWidth??.6):segmentDistance(t,from,e.actionKind==='basic'?forwardEnd(to,d,extra):to)<t.radius+(options.hitWidth??.6)*(e.actionKind==='basic'?1.2:1))&&g.clearLine(e,t)){hitIds.add(t.id);const shield=g.shield(t),actual=g.deal(e,t,typeof damage==='function'?damage(t):damage);hit(t,actual,Math.max(0,shield-g.shield(t)));}};
 if(options.exactWidth)g.effects.push({type:'thrust',source:e.id,theme:e.key,damageKind:e.actionKind||'basic',x:e.x,y:e.y,r:len,angle:Math.atan2(d.y,d.x),shape:{kind:'rect',range:len,width:(options.hitWidth??.6)*2,angle:Math.atan2(d.y,d.x)},life:.25,maxLife:.25});
 return g.startMotion(e,d,len,{phaseEnemies:typeof damage==='function'||damage>0||Boolean(options.offensive),...options,onCollision:info=>{stationaryContact(g,e,origin,d,strike);options.onCollision?.(info);},onComplete:result=>options.onComplete?.({...result,hitIds}),onStep:(from,to)=>{strike(from,to);g.effects.push({type:options.swordTrail?'ryoshuTrail':'line',...from,to,theme:e.key,color:CHAMPIONS[e.key].color,life:.18,maxLife:.18});}});
}
export const heathCharge=Reworks.heathCharge;
export const releaseHeath=Reworks.releaseHeath;
export function skillCharges(g,e,slot){
 if(Buffet.active(e))return null;
 const stock=Aux.charges(g,e,slot);if(stock)return stock;
 if(slot==='a')return e.key==='denis'?Denis.charges(g,e):e.key==='ppui'?Ppui.charges(g,e):null;
 const enhanced=Effects.charges(g,e,slot);if(enhanced)return enhanced;if(AhabEgo.active(e)&&['q','r'].includes(slot))return{current:AhabEgo.available(e,slot)?1:0,max:1,remaining:0};
 if(slot==='r')return Bough.charges(g,e);if(slot!=='q')return null;if(e.key==='moses')return Moses.charges(g,e);if(e.key==='nosferatu')return Nosferatu.charges(g,e);
 const s=e.state||{},values=e.key==='nelly'?[s.knifeCharges??2,2,s.knifeReady]:e.key==='sora'&&Sora.ego(g,e)?[s.egoQCharges??2,2,s.egoQReady]:null;
 if(!values)return null;const [current,max,ready]=values;return {current,max,remaining:current<max&&Number.isFinite(ready)?Math.max(0,ready-g.time):0};
}
export const cancelHeath=Reworks.cancelHeath;
export function targetAt(g,e,p,r,team=1-e.team,eligible=()=>true){
 return g.champions(team).filter(t=>t.alive&&!(t.state?.warpUntil>g.time)&&!g.hidden(t)&&eligible(t)&&g.visibleTo(e.team,t)&&distance(e,t)<=r+t.radius&&distance(p,t)<2&&g.clearLine(e,t)).sort((a,b)=>distance(p,a)-distance(p,b))[0];
}
function guboTarget(g,e,p,allyOnly=false){
 const ally=targetAt(g,e,p,12,e.team,t=>g.canGuboHitAlly(e,t));if(allyOnly)return ally;
 return [ally,targetAt(g,e,p,12)].filter(Boolean).sort((a,b)=>distance(p,a)-distance(p,b))[0];
}
export function isOffensive(e,slot){
 if(slot==='a')return ['ryoshu','heathcliff','starbuck','dongrang','rudolph','maxim','yan'].includes(e.key)||e.buffet;
 return !(slot==='q'&&['rudolph','moses','rodya','ppui','dongbaek'].includes(e.key));
}
export function canRecast(g,e,slot){
 if(Buffet.active(e))return slot==='r'&&Buffet.storm(g,e);
 if(slot==='a')return Aux.recast(g,e);
 if(e.key==='mei'&&slot==='q')return Mei.recast(g,e);
 if(e.key==='mei'&&slot==='r'&&e.goldenBough)return Mei.charges(g,e).current>0;
 if(AhabEgo.empowered(e)&&slot==='r'||AhabEgo.active(e))return AhabEgo.available(e,slot);
 if(slot==='r'&&Bough.storm(g,e))return true;
 if(Queen.recast(g,e,slot)||Nosferatu.recast(g,e,slot))return true;
 if(Kromer.recast(g,e,slot))return true;

 if(e.key==='honglu'&&!Bough.active(e)&&slot==='r'&&g.zones.some(z=>z.kind==='waterfall'&&z.source===e&&z.until>g.time))return true;

 if(slot==='r'&&(Sora.ready(g,e)||Yan.ready(g,e)))return true;
 if(V12.recast(g,e,slot))return true;
 if(New.recast(g,e,slot))return true;
 return slot==='q'&&((e.key==='alisa'&&g.buff(e,'alisaReload')));
}
export function init(g,e){Denis.init(g,e);Maxim.init(g,e);Mei.init(g,e);Moses.init(g,e);Ezra.init(g,e);Ppui.init(g,e);New.init(g,e);V06.init(g,e);V08.init(g,e);Sora.init(g,e);Yan.init(g,e);}
export function onRespawn(g,e){Denis.init(g,e);Maxim.init(g,e);Mei.init(g,e);Moses.init(g,e);Ezra.init(g,e);New.onRespawn(g,e);Sora.onRespawn(g,e);Yan.init(g,e);}
export const coverMultiplier=New.coverMultiplier;
export const guardAlly=New.guardAlly;
export const transfer=New.transfer;
export const receivedMultiplier=New.receivedMultiplier;
export function validateSkill(g,e,slot,p,options={}){
 if(slot==='a'||slot==='q'&&Aux.newTactical(e))return Aux.validate(g,e,slot,p,options);
 if(Buffet.active(e))return Buffet.validate(g,e,slot);
 if(e.key==='denis')return Denis.validate(g,e,slot,p,options);
 if(e.key==='nikolai')return Nikolai.validate(g,e,slot,p,options);
 const stock=Effects.charges(g,e,slot);if(stock&&(!stock.current||e.key==='starbuck'&&e.boughStarbuckGate>g.time))return false;
 if(e.key==='maxim')return Maxim.validate(g,e,slot);
 if(e.key==='mei')return Mei.validate(g,e,slot);
 if(AhabEgo.empowered(e)&&(slot==='r'||AhabEgo.active(e)))return !AhabEgo.active(e)||AhabEgo.available(e,slot);
 if(e.key==='moses')return Moses.validate(g,e,slot,options);
 if(e.key==='ezra')return Ezra.validate(g,e,slot);
 if(e.key==='queen')return Queen.validate(g,e,slot);
 if(e.key==='nosferatu')return Nosferatu.validate(g,e,slot,p);
 if(e.key==='kromer')return Kromer.validate(g,e,slot);
 if(e.key==='jamila')return Jamila.validate(g,e,slot);
 if(e.state.donCharge)return false;
 if(!Hohenheim.validate(g,e,slot,p)||!Sora.validate(g,e,slot,p)||!Yan.validate(g,e,slot))return false;
 if(!V12.validate(g,e,slot,p))return false;
 if(!V10.validate(g,e,slot,p))return false;
 if(!V08.validate(g,e,slot,p))return false;
 if(!New.validate(g,e,slot,p)||!V06.validate(g,e,slot,p))return false;
 if(g.stat(e,'root')&&e.key==='ryoshu'&&slot==='r'&&Bough.active(e)&&!Bough.storm(g,e))return false;
 if(g.stat(e,'root')&&(['outis','sinclair'].includes(e.key)||e.key==='don'&&slot==='r'||(['ryoshu','heathcliff'].includes(e.key)||e.key==='alisa'&&!g.buff(e,'alisaReload'))&&slot==='q'))return false;
 if(e.key==='rudolph'&&slot==='r')return e.ammo>=ammoCap(g,e)*.5&&(g.training?!g.blocked(p.x,p.y,.05):terrainContains(p.x,p.y));
 if(e.key==='alisa'&&slot==='r')return e.state.heat>=5&&(!Effects.empowered(e)||!g.stat(e,'root')&&!g.stat(e,'captured'));
 if(e.key==='gubo'&&slot==='r'){
  return Boolean(guboTarget(g,e,p,options.executeAlly));
 }
 return true;
}
export function ammoCap(g,e){
 if(Buffet.active(e))return 3+(has(e,'magazine2')?2:0);
 if(Effects.soleil(e))return 1;if(AhabEgo.active(e))return AhabEgo.PARAMETERS.ammo;
 if(e.lcaTrooper)return 16;if(e.key==='jamila')return 16+(has(e,'magazine2')?8:0);
 const extra=(has(e,'magazine2')?2:0)+(e.key==='faust'&&e.level>=Bough.maxLevel(e)?1:0)+(e.key==='myo'&&g.buff(e,'rabbitFrenzy')?2:0);
 if(e.key==='ezra')return Ezra.EZRA.ammo;
 return CHAMPIONS[e.key].ammo+extra*(e.key==='rudolph'?15:1)+(e.key==='ppui'&&Ppui.pulse(e)>=Ppui.PPUI.ammoAt?1:0);
}
export function reloadGrade(e){return CHAMPIONS[e.key].reload;}
export function beforeBasic(g,e,point,options={}){
 if(e.key==='ezra')return Ezra.validateBasic(g,e);
 if(e.state.kromerGrab)return false;

 if(g.stat(e,'captured')&&['don','rodya','myo'].includes(e.key))return false;
 if(!V12.beforeBasic(g,e,point)||!V06.beforeBasic(g,e,point,options))return false;
 if(g.stat(e,'root')&&(['don','rodya'].includes(e.key)||e.key==='ezra'&&Ezra.movementWeapon(g,e)))return false;
 if(e.key==='rudolph'){if(e.state.exhaustedUntil>g.time)return false;if(g.time-e.lastAttackAt>.5)e.state.whipChainAt=undefined;if(e.state.whipChainAt!==undefined&&g.time-e.state.whipChainAt>=3)return false;}
 return true;
}
export function basic(g,e,p,d,options={}){
 if(e.key==='nikolai'){Nikolai.basic(g,e,d);return true;}
 if(e.key==='moses'){Moses.basic(g,e,d);return true;}
 if(e.key==='ezra'){Ezra.basic(g,e,p,d);return true;}
 if(e.key==='queen'){Queen.basic(g,e,d);return true;}
 if(e.key==='nosferatu'){Nosferatu.basic(g,e,d);return true;}
 if(e.key==='kromer'){Kromer.basic(g,e,d);return true;}
 if(Jamila.basic(g,e,p,d))return true;
 if(Sora.basic(g,e,p,d)||V12.basic(g,e,p,d,options)||V10.basic(g,e,p,d,options)||V08.basic(g,e,p,d,options)||New.basic(g,e,p,d,options)||V06.basic(g,e,p,d,options))return true;
 const cone=(r,a,v,h)=>g.cone(e,d,r,a,v,h);
 switch(e.key){
 case 'don':dash(g,e,d,dashLength(e,3.5),230,()=>{},{hitWidth:.75,exactWidth:true,speed:RULES.dashSpeed*2,maxSpeed:RULES.dashSpeed*2});return true;
 case 'ryoshu':cone(g.attackRange(e),Math.PI,220);return true;
 case 'honglu':for(const ally of g.champions(e.team))if(ally.alive&&distance(e,ally)<=6.5)g.addBuff(ally,'hongluAttackStride',1.85,{copy:false});area(g,e,e,g.attackRange(e),190);g.effects.push({type:'hongluSweep',x:e.x,y:e.y,r:g.attackRange(e),life:.4,maxLife:.4});return true;
 case 'heathcliff':cone(g.attackRange(e),1.7,200);return true;
 case 'ishmael':cone(g.attackRange(e),1.6,220);return true;
 case 'rodya':{let hits=0;g.bullet(e,d,220,g.attackRange(e),{swordWave:true,pierce:Infinity,speed:13,width:.75,beforeHit:(t,b)=>b.damage=220*(1-Math.min(.5,hits*.1)),onHit:t=>{hits++;g.status(t,'slow',.03,2.2,e);g.status(t,'weak',.035,2.2,e);}});return true;}
 case 'outis':g.bullet(e,d,215,g.attackRange(e),{width:.16});return true;
 case 'gregor':{const hit=()=>g.cone(e,d,g.attackRange(e)+(Bough.active(e)&&g.buff(e,'mutant')?1.2:0),1.8*(g.buff(e,'mutant')?1.3*1.2:1),210);if(Bough.active(e)&&g.buff(e,'mutant'))dash(g,e,d,2.5,0,()=>{},{onComplete:hit});else hit();return true;}
 case 'gubo':{
  const base=240*(g.buff(e,'guboReload')?1.2:1);let count=0;g.bullet(e,d,base,g.attackRange(e),{guboEmpowered:g.buff(e,'guboReload'),pierce:Infinity,ignoreTerrain:true,allowFriendly:true,beforeHit:(t,b)=>b.damage=base*(t.team===e.team?1:1-Math.min(.65,count*.15)),onHit:t=>{if(t.team!==e.team)count++;}});
  return true;
 }
 case 'alisa':e.state.heat=Math.min(5,(e.state.heat||0)+1);cone(g.attackRange(e),1.1,100*(1+.1*e.state.heat),t=>applyBurn(g,e,t));return true;
 case 'rudolph':
  // Preserve 10 SP/s after rounding the attack clock; basic already spends 1 SP.
  startRudolphWeapon(g,e);
  e.state.whipChainAt??=g.time;e.ammo=Math.max(0,e.ammo-(g.attackInterval(e)*10-1));const len=Math.min(g.attackRange(e),distance(e,p)),whipPoint={x:e.x+d.x*len,y:e.y+d.y*len};g.effects.push({type:'whipArc',source:e.id,x:e.x,y:e.y,to:whipPoint,theme:'rudolph',color:'#ffad58',life:.2,maxLife:.2},{type:'ring',...whipPoint,r:2.1675,color:'#ed883d',life:.2,maxLife:.2});g.effects.push({type:'rudolphField',source:e.id,theme:'rudolph',...whipPoint,r:2.1675,life:.3,maxLife:.3});area(g,e,whipPoint,2.1675,t=>{decayMentalWhip(g,t);return 57*(1+.15*(t.state?.mentalWhip?.[e.id]?.stage||0));},t=>mentalWhip(g,e,t));return true;
 default:return false;
 }
}
export function mentalWhip(g,e,t){
 if(t.kind!=='champion'||!t.alive||g.debuffImmune?.(t))return;
 t.state.mentalWhip??={};const mark=t.state.mentalWhip[e.id]??={hits:0,stage:0,at:-99};
 decayMentalWhip(g,t);if(g.time-mark.at>.5)mark.hits=0;mark.at=g.time;mark.decayAt=g.time+2;
 if(++mark.hits>=5){mark.hits=0;mark.stage=Math.min(3,mark.stage+1);}
}
function shockIshmael(g,e){
 g.emitSound?.('detonation',e,{slot:'q',phase:'shield-shock',family:'shield',element:'metal'});
 delete e.buffs.ishmaelShield;e.state.shockAt=0;area(g,e,e,4.5,200,t=>{g.status(t,'stun',1,.8,e);if(t.kind==='champion')e.rCd=Math.max(0,e.rCd-5);});g.effects.push({type:'ishmaelShock',source:e.id,x:e.x,y:e.y,r:4.5,theme:e.key,life:.6,maxLife:.6});
}
export function cast(g,e,slot,p,d,options={}){
 if(slot==='q'&&Aux.newTactical(e))return Aux.tactical(g,e,p,d,options);
 if(slot==='a'){
  if(!Aux.moved.has(e.key)||e.buffet)return Aux.cast(g,e,p,d);
  if(e.key==='meursault'){
   cleanse(g,e);g.addBuff(e,'resolve',4);e.ccImmuneUntil=Math.max(e.ccImmuneUntil||0,g.time+4);
   g.changeAmmo(e,1,{external:false});g.effects.push({type:'ring',x:e.x,y:e.y,r:2,color:'#a7d6e4',life:.5,maxLife:.5});return true;
  }
  if(e.key==='denis')return Denis.cast(g,e,slot,p,d,options);
  // Reuse the original tactical handlers without changing the public slot or cooldown.
  slot='q';
 }
 if(Buffet.active(e))return Buffet.cast(g,e,slot,p);
 if(e.key==='denis')return Denis.cast(g,e,slot,p,d,options);
 if(e.key==='nikolai')return Nikolai.cast(g,e,slot,p,d,options);
 if(e.key==='maxim'){Maxim.cast(g,e,slot,p,d);return true;}
 if(e.key==='mei'){Mei.cast(g,e,slot,p,d);return true;}
 if(AhabEgo.empowered(e)&&(slot==='r'||AhabEgo.active(e)))return AhabEgo.cast(g,e,slot,p);
 if(e.key==='moses'){Moses.cast(g,e,slot,d,options);return true;}
 if(e.key==='ezra'){Ezra.cast(g,e,slot,p,d);return true;}
 if(e.key==='queen'){Queen.cast(g,e,slot,p,d,options);return true;}
 if(e.key==='nosferatu'){Nosferatu.cast(g,e,slot,p);return true;}
 if(e.key==='kromer'){Kromer.cast(g,e,slot,p,d);return true;}
 if(e.key==='jamila')return Jamila.cast(g,e,slot,p,d,options);
 const state=e.state;
 if(e.key==='faust')return Reworks.faust(g,e,slot,p,d);
 if(Yan.cast(g,e,slot,p,d)||Sora.cast(g,e,slot,p,d)||V12.cast(g,e,slot,p,d,options)||V10.cast(g,e,slot,p,d,options)||V08.cast(g,e,slot,p,d,options)||New.cast(g,e,slot,p,d,options)||V06.cast(g,e,slot,p,d,options))return true;
 switch(e.key){
 case 'don':
  if(slot==='q')Don.start(g,e,p);
  else{e.qCd=0;if(!Bough.active(e))g.addBuff(e,'donLifesteal',7);const len=Math.min(6.5,distance(e,p));e.channelUntil=g.time+.75;g.schedule(e,.75,()=>dash(g,e,d,len,300,(t,actual)=>g.heal(e,e,actual*.4,false),{actionTag:'donR',speed:RULES.dashSpeed*3,maxSpeed:RULES.dashSpeed*3}));}
  return true;
 case 'ryoshu':
  if(slot==='q'){const len=3.5;e.invulnerableUntil=g.time+len/(RULES.dashSpeed*2);g.changeAmmo(e,1,{external:false});dash(g,e,d,len,160,()=>{},{speed:RULES.dashSpeed*2,maxSpeed:RULES.dashSpeed*2,swordTrail:true,onComplete:()=>e.invulnerableUntil=0});}
  else{
   if(Bough.active(e)){Bough.castStorm(g,e,p);return true;}
   const len=Math.min(7,distance(e,p)),rawDest={x:clamp(e.x+d.x*len,g.bounds.x+.6,g.bounds.x+g.bounds.w-.6),y:clamp(e.y+d.y*len,g.bounds.y+.6,g.bounds.y+g.bounds.h-.6)};
   const dest=trapPoint(g,e,rawDest);if(!g.blocked(dest.x,dest.y,e.radius))g.teleport(e,dest);
   g.effects.push({type:'ryoshuStorm',source:e.id,x:e.x,y:e.y,r:2.6,theme:e.key,life:.7,maxLife:.7});for(let i=0;i<4;i++)g.schedule(e,i*.12,()=>area(g,e,e,2.6,140,t=>g.status(t,'vulnerable',.2,5,e)));
   e.ammo=ammoCap(g,e);
  }return true;
 case 'honglu':return Reworks.honglu(g,e,slot,p,d);
 case 'heathcliff':
  if(slot==='q'){
   if(state.chargeAt!==undefined)return false;state.chargeAt=g.time;state.chargeAim={...p};
   if(instantCharge(g,e))return Reworks.releaseHeath(g,e,p);e.qCd=0;
  }else{
   state.heathExtensions=0;state.heathUltAt=g.time;state.heathSweepSerial=0;state.heathSweepFacing=e.facing;
   g.addBuff(e,'heathUlt',HEATH.duration+(Bough.active(e)?1.2:0));state.auraTick=g.time+HEATH.interval;
   if(state.chargeAt!==undefined)Reworks.releaseHeath(g,e,state.chargeAim);
  }return true;
 case 'ishmael':
  if(slot==='q'){if(g.buff(e,'ishmaelShield'))shockIshmael(g,e);else {g.addShield(e,e.maxHp*.12,`wreck-${e.id}`,2.5);g.addBuff(e,'ishmaelShield',2.5);state.shockAt=g.time+2.5;}}
  else{
   Reworks.ishmael(g,e,d);
  }return true;
 case 'rodya':
  if(slot==='q'){
   const headsChance=Math.min(1,.5+Math.floor(e.level/5)*.1+(Bough.active(e)?.25:0));state.coinChance=headsChance;const coins=[0,0,0].map(()=>g.random()<headsChance),heads=coins.filter(Boolean).length,tails=3-heads;state.jackpot=heads===3;state.coinHeads=heads;state.coinTails=tails;state.coinResults=coins;state.coinAt=g.time;
   if(heads)g.addBuff(e,'coins',4);e.rCd=Math.max(0,e.rCd-heads*(state.jackpot?4:2));e.aCd=Math.max(1,e.aCd-tails*2);
  }else{const ice=p=>g.zones.push({kind:'ice',source:e,...p,r:4.725,until:g.time+1.5,nextTick:g.time,tickEvery:.5,damage:50,slow:.5,reloadWeak:.5,weak:.5,firstDebuffOnly:true,debuffDuration:1.3,championsOnly:true});const sound={slot:'r',family:'ice',phase:'rodya-ice-hit'};g.bullet(e,d,200,8,{width:.36,visualScale:1.2,sound,onHit:(t,b)=>{if(b.lastHpRatio>=.5)g.deal(e,t,108,{sound});g.status(t,'stun',1,1,e);ice({x:t.x,y:t.y});},onEnd:ice});}
  return true;
 case 'outis':
  if(slot==='q')dash(g,e,d,3,0,()=>{},{offensive:true,onComplete:()=>{e.state.outisSpinAt=g.time;e.state.outisSpinFacing=Math.atan2(d.y,d.x);g.effects.push({type:'outisSpin',source:e.id,theme:'outis',slot:'q',x:e.x,y:e.y,r:2.5,shape:{kind:'circle',range:2.5},life:.4,maxLife:.4});area(g,e,e,2.5,180,t=>g.status(t,'slow',.2,1.5,e));}});
  else return Reworks.outis(g,e,d);
  return true;
 case 'gregor':return Gregor.cast(g,e,slot,d,()=>gregorStack(g,e,2));
 case 'rudolph':
  if(slot==='q'){const spend=Math.min(e.hp-1,e.hp*.1);e.hp-=spend;e.ammo=Math.min(ammoCap(g,e),e.ammo+35);g.addShield(e,spend,`focus-${e.id}`);}
  else{const spent=e.ammo;e.ammo=0;state.recoveryDuration=1.25;e.channelUntil=g.time+1.25;g.pending.push({type:'global',source:e,x:p.x,y:p.y,r:5.25,at:g.time+1.25,damage:8.5*spent,ignoreWalls:true,onHit:t=>{if(t.kind==='champion'&&!g.debuffImmune?.(t)){t.state.mentalWhip??={};t.state.mentalWhip[e.id]={hits:0,stage:3,at:g.time,decayAt:g.time+2};}g.status(t,'slow',.3,1.5,e);}});}
  return true;
 case 'alisa':
  if(slot==='q'){if(g.buff(e,'alisaReload'))endAlisaReload(g,e);else dash(g,e,d,3,0,()=>{},{onComplete:()=>{state.heat=Math.min(5,(state.heat||0)+3);state.alisaReloadActive=true;g.addBuff(e,'alisaReload',5,{copy:false});}});}
  else if(Effects.empowered(e)){state.blastArmed=true;state.heat=0;const landing=g.safeLanding(e,p,8.6),len=distance(e,landing),finish=()=>beginAlisaDetonation(g,e,e,{immediate:true});if(!g.startMotion(e,direction(e,landing),Math.max(.001,len),{kind:'leap',speed:24,maxSpeed:24,ignoreWalls:true,phaseEnemies:true,arcHeight:3,minDuration:len/24,onComplete:finish}))finish();}
  else{state.blastArmed=true;state.alisaUltimateChannel=true;e.ccImmuneUntil=Infinity;e.channelUntil=g.time+.8;g.schedule(e,.8,()=>{delete state.alisaUltimateChannel;state.heat=0;const aim=e.player?g.aim(e,g.input.aim):d;const finish=()=>beginAlisaDetonation(g,e,e);if(!dash(g,e,aim,2.5,0,()=>{},{offensive:true,onComplete:finish}))finish();});}
  return true;
 case 'gubo':
  if(slot==='q'){state.guboReloadAt=g.time;g.addBuff(e,'guboReload',4);}
  else {const t=guboTarget(g,e,p,options.executeAlly);if(t)return GuboUltimate.start(g,e,t);}
  return true;
 default:return false;
 }
}
export function damageBonus(g,e,t){
 if(!e.key)return 1;
 let b=1;
 if(e.key==='outis'&&distance(e,t)<=Bough.outisRadius(g,e))b*=1.25;
 if(e.key==='sora'&&e.actionKind==='basic'&&!Sora.ego(g,e)&&Sora.marked(g,e,t))b*=1.1;
 if(e.key==='heathcliff'&&t.hp/t.maxHp>e.hp/e.maxHp)b*=1.15;
 if(g.buff(e,'mutant'))b*=1.2;
 if(!['dongrang','moses'].includes(e.key)&&!Effects.convertsPower(e)&&g.buff(e,'power'))b*=1+g.buffValue(e,'power',.12);

 return b;
}
export function afterDamage(g,e,t,actual,proc=true,kind,absorbed=0){
 Mei.afterDamage(g,e,t,actual,proc,absorbed);
 Nosferatu.afterDamage(g,e,t,actual,kind);Kromer.afterDamage(g,e,t,actual,proc,kind,absorbed);
 Yan.afterDamage(g,e,t,actual,proc,absorbed);Sora.afterDamage(g,e,t,actual,absorbed);V12.afterDamage(g,e,t,actual,proc,kind,absorbed);
 New.afterDamage(g,e,t,actual,proc,kind);
 if(actual+absorbed>0){
  for(const u of [e,t])if(u.key==='mei'&&u.state?.heatUntil>g.time)u.state.heatUntil=Math.min(u.state.heatLimit,u.state.heatUntil+.5);
  if(proc&&e.key==='nelly'&&kind==='basic'&&e.state.bindUntil>g.time){
   delete e.state.bindUntil;g.status(t,'root',1,1,e);g.status(t,'disarm',1,1,e);
  }
  if(e.key==='don'&&!e.state.triggeringMark&&t.kind==='champion'&&t.team!==e.team&&(e.state.villain===t.id||recentKiller(g,e,t))){
   if(e.state.villain===t.id)delete e.state.villain;
   if(t.hp>0){
    e.state.triggeringMark=true;
    try{g.deal(e,t,15+g.combatPower(t)*.1,{fixed:true,proc:false});g.status(t,'root',1,.75,e);}
    finally{delete e.state.triggeringMark;}
   }
  }
 }
 if(!proc)return;
 if(e.kind==='champion'){
  if(g.buff(e,'donLifesteal'))g.heal(e,e,g.buffValue(e,'donLifesteal',actual*.25),false);
  if(g.buff(e,'heathUlt'))g.heal(e,e,actual*HEATH.lifesteal,false);

 }
 if(t.kind==='champion'){
  if(t.key==='gregor'&&actual+absorbed>0&&t.hp>0)gregorStack(g,t);
  if(t.key==='ishmael'&&t.alive&&t.hp/t.maxHp<.3&&t.passiveReady<=g.time){t.passiveReady=g.time+70;g.addShield(t,t.maxHp*.25,`survive-${t.id}`);g.addBuff(t,'ishmaelSurvive',3);}
 }
}
export function gregorStack(g,e,n=1){
 if(!e.alive||g.buff(e,'mutant')||(e.state.mutateReady||0)>g.time)return;
 const old=e.maxHp;e.state.mutations=Math.min(7,(e.state.mutations||0)+n);
 e.maxHp=g.maxHp(e);e.hp=Math.min(e.maxHp,e.hp+Math.max(0,e.maxHp-old));
 if(Aux.transformReady(e))e.aCd=0;
}
export function recentKiller(g,e,t){return t.alive&&t.lastChampionKill>g.time-10&&distance(e,t)<=7;}
export function takedown(g,e,victim,direct){
 if(!e||e.kind!=='champion')return;
 if(e.key==='ahab'&&!AhabEgo.active(e)&&direct&&victim.kind==='champion'&&victim.team!==e.team)e.ammo=g.ammoCap(e);
 V06.takedown(g,e,victim,direct);

 if(e.key==='gubo'&&victim.kind==='champion')e.aCd=0;
 if(e.key==='heathcliff'&&victim.kind==='champion'&&g.buff(e,'heathUlt')&&(e.state.heathExtensions||0)<4){e.state.heathExtensions++;e.buffs.heathUlt+=1+(direct?.5:0);}
}
export function guboBlast(g,e,victim){
 const origin={x:victim.x,y:victim.y},enemy=g.units.filter(t=>g.hostile(e,t)).sort((a,b)=>distance(a,origin)-distance(b,origin))[0],d=enemy?direction(origin,enemy):{x:Math.cos(e.facing||0),y:Math.sin(e.facing||0)},ultimate=Boolean(e.state.guboLaserFiring),base=ultimate?100:75,ratio=ultimate?.06:.04;
 g.effects.push({type:'guboBlast',source:e.id,...origin,r:14.7,angle:Math.atan2(d.y,d.x),spread:FAN_ANGLE,theme:'gubo',life:1,maxLife:1,windup:.5});
 for(let i=0;i<5;i++)g.schedule(e,.5+i*.1,()=>{for(const t of[...g.units])if(g.hostile(e,t)&&distance(origin,t)<=14.7+t.radius){const td=direction(origin,t);if(td.x*d.x+td.y*d.y>=Math.cos(FAN_ANGLE/2))g.deal(e,t,base+t.maxHp*ratio,{fixed:true,proc:false});}},{autonomous:true});
}
export function endAlisaReload(g,e){delete e.buffs.alisaReload;delete e.state.alisaReloadActive;}
export function beginAlisaDetonation(g,e,killer,{lethal=false,immediate=false}={}){
 if(e.state.detonating)return false;
 if(lethal)e.hp=1;e.state.detonating=true;e.state.detonationAt=g.time;e.state.detonatesAt=g.time+2;e.invulnerableUntil=g.time+2;e.phaseEnemiesUntil=g.time+2;
 g.emitSound?.('charge',e,{phase:'detonation-charge',duration:2,element:'fire'});
 const explode=()=>{g.emitSound?.('explosion',e,{phase:'alisa-detonation',element:'fire',weight:1.5});area(g,e,e,4,0,t=>{g.deal(e,t,600+(Effects.empowered(e)?150:0),{fixed:Effects.empowered(e)});if(t.alive)applyBurn(g,e,t,true);});g.effects.push({type:'burst',x:e.x,y:e.y,r:4,theme:e.key,life:.7,maxLife:.7});const armed=e.state.blastArmed;if(!Augments.interceptFatal(g,e,e.hp))g.kill(e,killer);else{delete e.state.detonating;delete e.state.detonationAt;delete e.state.detonatesAt;delete e.state.blastArmed;e.invulnerableUntil=g.time;e.ccImmuneUntil=g.time+1;e.phaseEnemiesUntil=g.time;}if(armed&&!e.alive){e.respawnAt=g.time+3;e.state.fastReturn=true;}};if(immediate)explode();else g.schedule(e,2,explode);
 return true;
}
export function interceptDeath(g,e,killer){
 if(V08.interceptDeath(g,e,killer))return true;
 if(e.key!=='alisa'||e.state.detonating||(!(e.state.heat>=5)&&!e.state.blastArmed))return false;
 return beginAlisaDetonation(g,e,killer,{lethal:true});
}
export function decayMentalWhip(g,t){for(const mark of Object.values(t.state?.mentalWhip||{})){if(mark.stage>0){mark.decayAt??=mark.at+2;while(mark.stage>0&&g.time+1e-8>=mark.decayAt){mark.stage--;mark.decayAt+=2;}}}}
export function tick(g,e,dt){
 Buffet.tick(g,e);if(e.state.starbuckChain?.until<=g.time)delete e.state.starbuckChain;
 Denis.tick(g,e);
 Nikolai.tick(g,e);
 Maxim.tick(g,e);
 Mei.tick(g,e);
 AhabEgo.tick(g,e);Bough.tick(g,e,dt);Moses.tick(g,e,dt);
 Queen.tick(g,e);Nosferatu.tick(g,e);Ezra.tick(g,e,dt);
 Ppui.tick(g,e);Kromer.tick(g,e,dt);
 const s=e.state;
 if(s.ishmaelWeak)for(const [id,mark]of Object.entries(s.ishmaelWeak))if(mark.until<=g.time)delete s.ishmaelWeak[id];
 decayMentalWhip(g,e);New.tick(g,e,dt);V06.tick(g,e,dt);V12.tick(g,e,dt);Sora.tick(g,e);Yan.tick(g,e,dt);Hohenheim.tick(g,e,dt);Reworks.tick(g,e);
 Don.tick(g,e);

 if(e.key==='alisa'){
  if(s.alisaReloadActive&&!g.buff(e,'alisaReload'))endAlisaReload(g,e);
  if(g.canNaturalHeal(e)){s.heat=0;}else if(s.heat>0)g.selfDamage(e,e.maxHp*.0013*s.heat*dt,{nonLethal:true,ignoreRegen:true});
 }
 if(e.key==='don'){
  const near=g.champions(1-e.team).filter(t=>t.alive&&distance(e,t)<=7);
  s.villains=near.filter(t=>recentKiller(g,e,t)).map(t=>t.id);
  if((s.villainAt||0)<=g.time){
   s.villainAt=g.time+6;s.villain=near.filter(t=>!s.villains.includes(t.id)).sort((a,b)=>distance(e,a)-distance(e,b))[0]?.id;
  }
 }
 if(e.key==='heathcliff'){

  while(g.buff(e,'heathUlt')&&s.auraTick<=g.time+1e-8){
   s.auraTick+=HEATH.interval;s.heathSweepSerial=(s.heathSweepSerial||0)+1;
   g.emitSound?.('swing',e,{slot:'r',phase:'heath-sweep',family:'club',weight:1.3});area(g,e,e,HEATH.radius,HEATH.damage);
  }
 }
 if(e.key==='ishmael'&&s.shockAt>0&&s.shockAt<=g.time)shockIshmael(g,e);
 if(e.key==='gregor'){
  if(s.transformed&&!g.buff(e,'mutant')){s.transformed=false;e.maxHp=g.maxHp(e);e.hp=Math.min(e.hp,e.maxHp);e.radius=.48;}
  if(g.buff(e,'mutant')&&s.mutantTick<=g.time){s.mutantTick+=.5;let dealt=0;area(g,e,e,5.5,0,t=>{const actual=g.deal(e,t,35,{proc:false});dealt+=actual;if(actual>0){Infestation.apply(g,t,e);if(t.kind==='champion'&&(s.mutantExtension||0)<15){s.mutantExtension=(s.mutantExtension||0)+1;e.buffs.mutant+=1;}}});g.heal(e,e,dealt*.35,false);}
 }
 if(e.key==='rudolph'){
  tickRudolphWeapon(g,e);
  if(s.exhaustedUntil){if(s.exhaustedUntil>g.time)return;delete s.exhaustedUntil;delete s.exhaustedAt;delete s.recoveryDuration;e.ammo=ammoCap(g,e);return;}
  if(e.ammo<=0){if(Effects.empowered(e,'rudolph'))e.rudolphReturns=Math.min(20,(e.rudolphReturns||0)+1);const duration=s.recoveryDuration||2.5;s.exhaustedAt=g.time;s.recoveryDuration=duration;s.exhaustedUntil=g.time+duration;g.status(e,'silence',1,duration,e);g.status(e,'disarm',1,duration,e);if(s.recoveryDuration===1.25){for(const key of ['silence','disarm'])if(e.status[key]?.theme==='rudolph')e.status[key].hideVisual=true;}return;}
  if(g.reloadRate(e)>0&&(g.time-e.lastAttackAt>.4||has(e,'reloadStacks')&&e.state.augReloadStacks>=5))e.ammo=Math.min(ammoCap(g,e),e.ammo+18*RULES.reload[reloadGrade(e)]/g.reloadInterval(e)*dt*g.reloadRate(e));
 }

}

export function applyBurn(g,source,target,explosion=false){
 if(!target.alive||target.hp<=0||target.returning||g.debuffImmune?.(target))return;
 if(target.burn?.explosion&&!explosion&&target.burn.until>g.time)return;
 const interval=explosion?.3:.5;target.burn={source,explosion,until:g.time+(explosion?3:2.5),next:g.time+interval,interval,damage:explosion?25+g.bonusHealth(source)*.025:12+g.bonusHealth(source)*.015};g.triggerDisrupt(source,target);
}
export function tickBurn(g,e){
 Denis.tickBurn(g,e);
 Mei.tickBurn(g,e);
 const b=e.burn;if(!b)return;if(!e.alive||e.returning){delete e.burn;return;}
 while(e.alive&&b.next<=Math.min(g.time,b.until)+1e-8){b.next+=b.interval;g.deal(b.source,e,b.damage,{fixed:true,proc:false});}
 if(!e.alive||b.next>b.until+1e-8)delete e.burn;
}
