import * as Effects from './bough-effects.js';
import{basicFanAngle}from'./data.js';
import { RUNTIME_CHAMPIONS as CHAMPIONS } from './data.js';
import { distance,direction } from './geometry.js';
import { area, dash } from './skills.js';
export const DONGBAEK_R={range:9.5,minRadius:4.2,maxRadius:6.5,hits:6,every:.2,damage:105};
export const dongbaekRadius=hit=>DONGBAEK_R.minRadius+(DONGBAEK_R.maxRadius-DONGBAEK_R.minRadius)*Math.max(0,Math.min(DONGBAEK_R.hits-1,hit))/(DONGBAEK_R.hits-1);

export function init(g,e){if(e.key==='dongbaek'){e.state.petals=3;e.state.petalReady=Infinity;}if(e.key==='dongrang'){e.totalHealingReceived=0;}}
export function ultGrowth(e){const n=Math.floor((e.totalHealingReceived||0)/1000);return {radius:3.2+Math.min(2,Math.floor(n/3)*.1),damage:180+n*25};}
export function validate(g,e,slot,p){
 if(e.key==='myo'&&slot==='q')return (Effects.empowered(e)?(e.state.myoTacticalAmmo??g.ammoCap(e)):e.ammo)>=1&&!g.buff(e,'rabbitFrenzy');
 if(e.key==='dongrang'&&slot==='r')return !g.stat(e,'root')&&!g.blocked(p.x,p.y,e.radius);
 if(e.key==='dongrang'&&slot==='q')return !g.blocked(p.x,p.y,.15);
 return true;
}
export function beforeBasic(g,e){
 if(e.key==='myo'&&g.stat(e,'root'))return false;
 if(e.key==='dongbaek'){
  e.state.usedPetal=false;
  if(e.ammo<1){if((e.state.petals??3)<1)return false;e.state.petals=(e.state.petals??3)-1;e.state.usedPetal=true;if(!Number.isFinite(e.state.petalReady))e.state.petalReady=g.time+(Effects.empowered(e)?3:10);e.ammo=1;e.aCd+=2.5;e.rCd+=2.5;}
 }
 return true;
}
export function basic(g,e,p,d){
 if(e.key==='myo'){
  dash(g,e,d,g.attackRange(e),t=>220*(g.buff(e,'rabbitFrenzy')?1.3:1)*(t.state?.rabbitMark?.[e.id]>g.time?1.25:1),()=>{},{speed:10.4,maxSpeed:10.4});return true;
 }
 if(e.key==='dongbaek'){
  let chain=e.state.flowerChain;if(!chain||chain.at<g.time-4)chain=e.state.flowerChain={n:0,at:g.time};
  const damage=165*(e.state.usedPetal?1.1:1)*(1+.12*chain.n);let hit=false;
  g.emitSound('petal',e,{damageKind:'basic',phase:'dongbaek-bloom'});
  for(const t of [...g.units])if(g.hostile(e,t)&&distance(e,t)<=g.attackRange(e)+t.radius&&g.clearLine(e,t)){
   const td=direction(e,t);if(td.x*d.x+td.y*d.y<Math.cos(basicFanAngle(e.key)/2))continue;
   const shield=g.shield(t),actual=g.deal(e,t,damage);if(actual>0||g.shield(t)<shield)hit=true;
  }
  if(hit){chain.n=Math.min(4,chain.n+1);chain.at=g.time;}
  if(e.state.usedPetal&&e.state.petals===0)e.status.disarm={amount:1,until:g.time+(Effects.empowered(e)?1.75:2.85),theme:e.key};
  g.effects.push({source:e.id,damageKind:'basic',type:'petalFan',x:e.x,y:e.y,angle:Math.atan2(d.y,d.x),spread:basicFanAngle(e.key),r:g.attackRange(e),shape:{kind:'cone',range:g.attackRange(e),spread:basicFanAngle(e.key),angle:Math.atan2(d.y,d.x)},theme:e.key,life:.48,maxLife:.48});return true;
 }
 if(e.key==='dongrang'){harvestTrees(g,e,g.attackRange(e),d);g.cone(e,d,g.attackRange(e),1.9,260);return true;}
 return false;
}
export function cast(g,e,slot,p,d){
 const s=e.state;
 if(e.key==='myo'){
  if(slot==='q'){
   e.qCd=Math.max(e.qCd,.15);if(Effects.empowered(e))e.state.myoTacticalAmmo=(e.state.myoTacticalAmmo??g.ammoCap(e))-1;else e.ammo-=1;e.attackCd=Math.max(e.attackCd,.35);e.lastAttackAt=g.time;
   for(let i=0;i<4;i++)g.schedule(e,i*.075,()=>{const a=Math.atan2(d.y,d.x)+(i-1.5)*.045;e.state.myoShotAt=g.time;e.state.myoShotFacing=a;g.bullet(e,{x:Math.cos(a),y:Math.sin(a)},65,7,{slot:'q',speed:24,width:.14,onHit:t=>{if(t.kind==='champion'&&!g.debuffImmune?.(t)){t.state.rabbitMark??={};t.state.rabbitMark[e.id]=g.time+3;t.visuals.rabbitMark={until:g.time+3,theme:'myo'};}}});});
  }else{g.addBuff(e,'rabbitFrenzy',4.5,{copy:false});s.frenzyWas=true;e.ammo=Math.min(g.ammoCap(e),e.ammo+1);}return true;
 }
 if(e.key==='dongbaek'){
  if(slot==='q'){g.addShield(e,e.maxHp*.08,`petals-${e.id}`,3);g.addBuff(e,'flowerStride',3);}
  else{const point={...p};e.state.bloom={x:p.x,y:p.y,at:g.time,until:g.time+1};g.emitSound('petal',e,{...point,slot:'r',phase:'dongbaek-bloom',duration:2.6});for(let i=0;i<DONGBAEK_R.hits;i++){const radius=dongbaekRadius(i),hit=()=>{area(g,e,point,radius,DONGBAEK_R.damage);g.effects.push({type:'petalFan',source:e.id,slot:'r',damageKind:'skill',...point,r:radius,angle:0,spread:Math.PI*2,shape:{kind:'circle',range:radius},theme:e.key,life:.3,maxLife:.3});if(i===DONGBAEK_R.hits-1)g.effects.push({type:'burst',source:e.id,slot:'r',...point,r:radius,theme:e.key,life:.5,maxLife:.5});};if(i===0)hit();else g.schedule(e,i*DONGBAEK_R.every,hit,{autonomous:true});}g.addBuff(e,'flowerReload',3,{copy:false});}
  return true;
 }
 if(e.key==='dongrang'){
  if(slot==='q'){
   g.zones.push({kind:'desireTree',source:e,...p,r:3.8,until:g.time+8,nextTick:g.time+.5,tickEvery:.5,damage:35,fixed:true,lifesteal:1,dealt:0,golden:false,slow:.2});
  }else{
   const strike=()=>{const ult=ultGrowth(e);
   let dealt=0;area(g,e,e,ult.radius,0,t=>{dealt+=g.deal(e,t,ult.damage);g.status(t,'root',1,1.2,e);});g.heal(e,e,dealt*.3,false);
   g.effects.push({type:'burst',x:e.x,y:e.y,r:ult.radius,theme:e.key,life:.7,maxLife:.7});};
   const landing=g.safeLanding(e,p,8.5),len=distance(e,landing);g.startMotion(e,direction(e,landing),len,{kind:'leap',ignoreWalls:true,phaseEnemies:true,arcHeight:3,minDuration:len/8,onComplete:strike});
  }return true;
 }
 return false;
}
export function takedown(g,e,victim,direct){
 if(e.key==='myo'&&victim.kind==='champion'&&direct&&e.team!==victim.team){e.state.rabbitStacks=g.buff(e,'rabbitHunt')?Math.min(2,(e.state.rabbitStacks||0)+1):1;g.addBuff(e,'rabbitHunt',4,{copy:false});e.ammo=Math.min(g.ammoCap(e),e.ammo+2);}
}
export function tick(g,e){
 if(e.key==='myo'){if(e.state.frenzyWas&&!g.buff(e,'rabbitFrenzy'))e.ammo=Math.min(e.ammo,g.ammoCap(e));e.state.frenzyWas=g.buff(e,'rabbitFrenzy');}
 if(e.key==='dongbaek'){const s=e.state;s.petals??=3;s.petalReady??=Infinity;if(Effects.empowered(e)){while(s.petals<3&&g.time+1e-8>=s.petalReady){s.petals++;s.petalReady=s.petals<3?s.petalReady+3:Infinity;}}else if(s.petals<3&&g.time+1e-8>=s.petalReady){s.petals=3;s.petalReady=Infinity;}}
}

export function harvestTrees(g,e,range,d){
 for(const z of g.zones){
  if(z.kind!=='desireTree'||z.source!==e||!z.golden||z.until<=g.time||distance(e,z)>range||!g.clearLine(e,z))continue;
  const v=direction(e,z);
  if(d&&v.x*d.x+v.y*d.y<Math.cos(basicFanAngle(e.key)/2))continue;
  z.until=g.time;g.heal(e,e,e.maxHp*.07,false);
 }
 g.zones=g.zones.filter(z=>z.until>g.time);
}
