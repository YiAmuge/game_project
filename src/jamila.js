import * as Effects from './bough-effects.js';
import{combatSeconds}from'./combat-timing.js';
import {RULES} from './data.js';
import {distance,direction} from './geometry.js';
import {canOccupy} from './collision.js';
import * as Infiltration from './infiltration.js';

export const JAMILA={ammo:16,range:6.6,damage:50,trooperDamage:15,interval:.2,idle:3,idlePerRound:.12,idleReductionCap:1.2,reload:1.5,powerRatio:.55,shield:.015,shieldEvery:4,shieldRoundBonus:10,shieldCap:.075,shieldTime:3,bonusDamage:.15,qRange:3.5,qDamage:225,qRetreat:4,qSpeed:20,qSlash:.2,qDebuff:.07,qDebuffTime:3,qAmmo:6,duration:10,infiltrationDuration:15,summonTime:.25,dropHeight:8,releaseTime:.35};
export const isTrooper=e=>Boolean(e.lcaTrooper);
export const army=(g,e)=>g.units.filter(t=>t.lcaTrooper&&t.owner===e.id&&t.alive&&t.until>g.time);
export const commander=(g,e)=>e.lcaTrooper?g.units.find(t=>t.id===e.owner):e;
export const squadBonus=(g,e)=>{const owner=commander(g,e);return owner?.key==='jamila'?army(g,owner).length*.05:0;};
export const reloadDuration=(g,e)=>combatSeconds(JAMILA.reload/Math.max(.2,1+1.5*(g.reloadMultiplier(e)-1)));
export const reloading=e=>Boolean(e.state?.lcaReload);
export const reloadFraction=e=>Math.min(1,(e.state?.lcaReload?.progress||0)/JAMILA.reload);
export const idleDelay=e=>JAMILA.idle-Math.min(JAMILA.idleReductionCap,Math.max(0,e.ammo)*JAMILA.idlePerRound);
export const shieldRounds=e=>Math.ceil(Math.max(0,e.ammo)/JAMILA.shieldEvery);
export function shareShield(g,e,gained,seconds,source){
 if(e.key!=='jamila'||e.kind!=='champion'||!e.alive)return;
 for(const u of army(g,e)){const id=`udjat-shared-${e.id}-${source}`,ward=u.shields.find(s=>s.source===id&&s.until>g.time);if(gained>0)g.addShield(u,(ward?.value||0)+gained*.5,id,seconds,false);else if(ward)ward.until=g.time+seconds;}
}
export function beginReload(g,e){if(!e.state.lcaReload&&e.ammo<g.ammoCap(e)){e.state.lcaReload={at:g.time,progress:0};e.reloadProgress=0;g.emitSound('reload',e,{phase:'lca-reload'});}}
export function tickReload(g,e,dt){
 // Avoid an extra simulation frame between rounds from floating-point residue.
 if(e.attackCd<1e-8)e.attackCd=0;
 const cap=g.ammoCap(e);if(e.ammo>=cap){delete e.state.lcaReload;e.reloadProgress=0;return;}
 if(e.ammo<1&&e.state.jamilaQ&&!reloading(e))return;
 if(!reloading(e)&&(e.ammo<1||g.time-(e.state.lcaShotAt??-Infinity)>=idleDelay(e)-1e-8))beginReload(g,e);
 const r=e.state.lcaReload;if(!r)return;
 r.progress+=dt*JAMILA.reload/reloadDuration(g,e);e.reloadProgress=reloadFraction(e)*reloadDuration(g,e);
 if(r.progress+1e-8>=JAMILA.reload){if(r.manual)g.addBuff(e,'tacticalReload',1,{copy:false});e.ammo=cap;delete e.state.lcaReload;e.reloadProgress=0;}
}
export function basic(g,e,p,d){
 if(e.key!=='jamila')return false;
 delete e.state.lcaReload;e.reloadProgress=0;e.state.lcaShotAt=g.time;
 // Carry at most one simulation frame of timing debt instead of slowing sustained fire.
 const due=e.state.lcaNextShot,at=due!==undefined&&due<=g.time+1e-8&&g.time-due<=1/30+1e-8?due:g.time;e.state.lcaNextShot=at+JAMILA.interval;e.attackCd=Math.max(0,e.state.lcaNextShot-g.time);
 const special=!e.lcaTrooper&&e.ammo%JAMILA.shieldEvery===0;
 g.emitSound('shot',e,{family:'rifle',phase:special?'lca-shield-round':'lca-rifle'});
 g.bullet(e,d,e.lcaTrooper?JAMILA.trooperDamage:JAMILA.damage+(special?JAMILA.shieldRoundBonus:0),g.attackRange(e),{speed:28,width:.11,color:special?'#59b8ff':'#e6cd77',theme:'jamila',lca:true,lcaShieldRound:special});
 if(special){const id=`udjat-${e.id}`,old=e.shields.find(s=>s.source===id&&s.until>g.time)?.value||0,increment=e.maxHp*JAMILA.shield,cap=e.maxHp*JAMILA.shieldCap,full=old>=cap-1e-8||g.shield(e)>=e.maxHp*.35-1e-8;g.addShield(e,Math.min(cap,old+increment),id,JAMILA.shieldTime);if(full)shareShield(g,e,increment,JAMILA.shieldTime,id);}
 if(e.ammo<1)beginReload(g,e);return true;
}
export function afterDamage(g,e,t,actual,proc,damageKind,absorbed){
 if(e.lcaTrooper){const owner=commander(g,e);if(owner&&actual+absorbed>0){owner.lastCombat=owner.lastAttackAt=g.time;owner.totalDamage=(owner.totalDamage||0)+actual;if(owner.player)g.damageDone+=actual;if(t.kind==='champion'){t.lastEnemyDamage={id:owner.id,at:g.time};t.contributors[owner.id]=g.time;}}return;}
 if(e.key!=='jamila'||e.kind!=='champion'||!proc||!(actual+absorbed>0)||e.team===t.team||!e.alive)return;
 e.state.lcaTarget=t.id;
 if(t.alive&&t.hp>0)g.deal(e,t,(actual+absorbed)*JAMILA.bonusDamage,{rawPower:true,proc:false,campBonus:false,damageKind});
}
export function validate(g,e,slot){return !e.state.jamilaQ&&!e.state.jamilaSummon&&(slot!=='q'||!g.stat(e,'root')&&!g.stat(e,'captured')&&!g.stat(e,'netCapture'));}
function endQ(e){delete e.state.jamilaQ;}
function retreat(g,e,q){
 if(e.state.jamilaQ!==q||!e.alive)return;
 q.phase='retreat';e.channelUntil=Math.min(e.channelUntil||0,g.time);
 if(!g.startMotion(e,{x:-q.d.x,y:-q.d.y},JAMILA.qRetreat,{speed:18,maxSpeed:18,actionTag:'jamila-retreat',onComplete:()=>endQ(e)}))endQ(e);
}
function slash(g,e,q){
 if(e.state.jamilaQ!==q||!e.alive)return;
 q.phase='slash';q.slashAt=g.time;e.channelUntil=g.time+JAMILA.qSlash;
 g.emitSound('swing',e,{slot:'q',phase:'kopis-cut',family:'blade'});
 let hit=false;g.cone(e,q.d,JAMILA.qRange,Math.PI,JAMILA.qDamage,t=>{hit=true;g.status(t,'weak',JAMILA.qDebuff,JAMILA.qDebuffTime,e);g.status(t,'armorWeak',JAMILA.qDebuff,JAMILA.qDebuffTime,e);});
 if(hit){e.ammo=Math.min(g.ammoCap(e),e.ammo+JAMILA.qAmmo);delete e.state.lcaReload;e.reloadProgress=0;e.state.lcaShotAt=g.time;}
 g.schedule(e,JAMILA.qSlash,()=>retreat(g,e,q));
}
export function tactical(g,e,d){
 const q=e.state.jamilaQ={at:g.time,phase:'dash',d:{...d},angle:Math.atan2(d.y,d.x)};let attack=true;
 if(!g.startMotion(e,d,JAMILA.qRange,{speed:JAMILA.qSpeed,maxSpeed:JAMILA.qSpeed,actionTag:'jamila-dash',onCollision:c=>{attack=c.kind==='unit'&&g.hostile(e,c.obstacle);},onComplete:()=>attack?slash(g,e,q):retreat(g,e,q)})){endQ(e);return false;}
 if(e.ammo<1){delete e.state.lcaReload;e.reloadProgress=0;}return true;
}
export function formationPoint(e,index){const side=index%2?1:-1,a=e.facing||0;return {x:e.x+Math.cos(a)*side*(1.7+Math.floor(index/2)*1.1)-Math.sin(a)*.9,y:e.y+Math.sin(a)*side*(1.7+Math.floor(index/2)*1.1)+Math.cos(a)*.9};}
function spawnPoint(g,e,index){
 const desired=formationPoint(e,index),dummy={...e,kind:'trooper',radius:.38};
 if(canOccupy(g,dummy,desired))return desired;
 for(let r=.65;r<=3;r+=.25)for(let i=0;i<16;i++){const a=i*Math.PI/8+index*Math.PI,p={x:e.x+Math.cos(a)*r,y:e.y+Math.sin(a)*r};if(canOccupy(g,dummy,p)&&g.clearLine(e,p,.38))return p;}
 return {x:e.x,y:e.y};
}
function deployArmy(g,e,{infiltrationBonus=false}={}){
 for(const u of army(g,e)){u.alive=false;u.hp=0;}
 const snapshot={maxHp:e.maxHp*.45,armor:g.armor(e)*.45,power:g.combatPower(e)*.2,damagePower:RULES.power[1]*.9*g.powerScale(e)*(1-g.powerWeak(e))*.2,reload:g.reloadMultiplier(e),speed:g.speed(e)},duration=infiltrationBonus?JAMILA.infiltrationDuration:JAMILA.duration;
 for(let i=0;i<(Effects.empowered(e)?4:2);i++){
  const u=g.entity({kind:'trooper',key:'jamila',name:'LCA 우제트 전투원',lcaTrooper:true,owner:e.id,formation:i,team:e.team,...spawnPoint(g,e,i),maxHp:snapshot.maxHp,armor:snapshot.armor,snapshot:{...snapshot},until:g.time+duration,range:JAMILA.range,radius:.38,ammo:16,level:e.level,path:[],facing:e.facing||0,attackSerial:0,attackAt:-99,lastAttackAt:-99,lastDamageAt:-99,state:{lcaShotAt:g.time},buffs:{},buffHistory:{},buffPotency:{},visuals:{},supporters:{},contributors:{},augments:[],upgrades:{power:0,health:0,speed:0,haste:0,reload:0},reloadProgress:0});
  u.visuals.deployment={at:g.time,until:g.time+JAMILA.releaseTime};g.effects.push({type:'ring',x:u.x,y:u.y,r:.9,color:'#e5c75d',life:.45,maxLife:.45});
 }e.state.udjatUntil=g.time+duration;return true;
}
export function ultimate(g,e,{infiltrationBonus=false,point}={}){
 if(e.state.jamilaSummon)return false;
 const at={x:point?.x??e.x,y:point?.y??e.y},ghostOwner={...e,...at};
 e.state.jamilaSummon={at:g.time,readyAt:g.time+JAMILA.summonTime,point:at,facing:e.facing||0,infiltrationBonus,cooldown:e.rCd,positions:Array.from({length:Effects.empowered(e)?4:2},(_,i)=>spawnPoint(g,ghostOwner,i))};
 e.channelUntil=Math.max(e.channelUntil||0,g.time+JAMILA.summonTime);return true;
}
export function tickDeployment(g,e){
 const cast=e.state?.jamilaSummon;if(!cast||!e.alive||g.time+1e-8<cast.readyAt)return false;
 if(cast.infiltrationBonus&&!Infiltration.arrive(g,e,cast.point)){delete e.state.jamilaSummon;e.rCd=0;e.channelUntil=0;if(e.state.infiltration)e.state.infiltration.phase='selecting';return false;}
 delete e.state.jamilaSummon;e.rCd=Math.max(0,cast.cooldown-Math.max(0,g.time-cast.readyAt));e.channelUntil=Math.min(e.channelUntil||0,g.time);
 if(cast.infiltrationBonus)e.visuals.deployment={at:g.time,until:g.time+JAMILA.releaseTime};
 const facing=e.facing;e.facing=cast.facing;try{return deployArmy(g,e,{infiltrationBonus:cast.infiltrationBonus});}finally{e.facing=facing;}
}
// Render-only actors: no collision, damage, lifetime or squad bonus before landing.
export function deploymentGhosts(g){
 const ghosts=[];
 for(const owner of g.champions()){
  const s=owner.alive&&owner.state.jamilaSummon;if(!s||g.time>=s.readyAt)continue;
  const progress=Math.max(0,Math.min(1,(g.time-s.at)/JAMILA.summonTime)),lift=JAMILA.dropHeight*(1-progress)**1.35,base={...owner,player:false,state:{},status:{},buffs:{},shields:[],visuals:{},attackAt:-99,untargetableUntil:0,deploymentGhost:true,dropProgress:progress,deploymentLift:lift,facing:s.facing};
  if(s.infiltrationBonus)ghosts.push({...base,...s.point,id:-owner.id*10-1});
  for(const[i,point]of s.positions.entries())ghosts.push({...base,...point,id:-owner.id*10-2-i,kind:'trooper',lcaTrooper:true,owner:owner.id});
 }
 return ghosts;
}
export function cast(g,e,slot,p,d,options){if(e.key!=='jamila')return false;return slot==='q'?tactical(g,e,d):ultimate(g,e,options);}
export function tick(g,e,dt){
 if(e.key!=='jamila')return;
 tickReload(g,e,dt);const q=e.state.jamilaQ;
 if(q&&(g.stat(e,'stun')||g.stat(e,'root')||g.time-q.at>2||q.phase!=='slash'&&!e.motion)){if(e.motion?.actionTag?.startsWith('jamila-'))delete e.motion;endQ(e);}
}
export function tickTrooper(g,e,dt,{moving=false}={}){
 if(g.time+1e-8>=e.until){e.alive=false;e.hp=0;return;}
 tickReload(g,e,dt);if(moving||g.stat(e,'stun')||g.stat(e,'captured')||g.stat(e,'netCapture'))return;
 const owner=commander(g,e);if(!owner){e.alive=false;return;}
 const valid=t=>t&&g.hostile(e,t)&&!g.locked(t)&&g.visibleTo(e.team,t)&&distance(owner,t)<=14;
 let target=g.stat(e,'taunt')?g.units.find(t=>t.id===e.state.tauntedBy&&g.hostile(e,t)):undefined;
 if(!target)target=g.units.find(t=>t.id===owner.state.lcaTarget&&valid(t));
 if(!target)target=g.units.filter(t=>valid(t)&&(t.team!==2||t.hostile)&&distance(e,t)<=9).sort((a,b)=>distance(e,a)-distance(e,b))[0];
 e.targetId=target?.id;
 if(target){
  if(distance(e,target)>g.attackRange(e)+target.radius||!g.clearLine(e,target)){if(!g.stat(e,'root'))g.moveToward(e,target,dt);}
  else if(e.ammo>0&&e.attackCd<=0&&!g.stat(e,'disarm')){
   const d=direction(e,target);e.facing=e.attackFacing=Math.atan2(d.y,d.x);e.attackAt=e.lastAttackAt=g.time;e.attackSerial++;e.ammo--;e.attackCd=JAMILA.interval;
   g.action(e,'basic',()=>basic(g,e,target,d));
  }
 }else if(owner.alive&&!g.stat(e,'root')){
  const point=formationPoint(owner,e.formation);if(distance(e,point)>.25&&!g.blocked(point.x,point.y,e.radius))g.moveToward(e,point,dt);
 }
}
export const infiltrationUltimate=(g,e,slot)=>e.key==='jamila'&&slot==='r'&&Infiltration.absent(e)&&e.augments.includes('highRisk');
export function deployFromInfiltration(g,e,slot){
 if(!infiltrationUltimate(g,e,slot)||!e.alive||e.rCd>0||e.state.jamilaSummon||g.winner!==null||!Infiltration.valid(g,e,e.state.infiltration.point))return false;
 const point={...e.state.infiltration.point};e.rCd=g.cooldown(e,'r');ultimate(g,e,{infiltrationBonus:true,point});
 e.state.infiltration.phase='deploying';e.state.infiltration.until=Infinity;g.emitSound('ultimate',e,{slot:'r'});return true;
}
