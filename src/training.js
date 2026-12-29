import * as Buffet from './buffet.js';
import * as Ppui from './ppui.js';
import * as Mei from './mei.js';
import * as AhabEgo from './ahab-ego.js';
import * as Bough from './golden-bough.js';
import{initRivalries,refreshPracticeRivalries}from'./rivalries.js';
import * as Sewing from './sewing.js';
import * as Kromer from './kromer.js';
import * as Yan from './yan.js';
import * as V08 from './v08-champions.js';
import { onDeath as releaseReferences } from './v12-champions.js';
import * as BotAI from './bot-ai.js';
import { cancelCharge as cancelYan } from './yan.js';
import { cancelCharge as cancelHohen } from './hohenheim.js';
import * as Don from './don.js';
import { RULES,UPGRADES,RUNTIME_CHAMPIONS } from './data.js';
import { distance,direction } from './geometry.js';
import { canOccupy,settleBody } from './collision.js';
import * as Skills from './skills.js';
import * as Sora from './sora.js';
import { releaseGrab } from './v12-champions.js';
import { TRAINING_25D } from './training-25d-map.js';

export const SPAWN=TRAINING_25D.spawn;
export const HAZARD=TRAINING_25D.hazard;
export const HAZARD_RATE={min:1,max:50,step:.1,initial:3.3};
const HAZARD_INTERVAL=.25;
export function setHazardRate(g,value){
 if(!g.training||!Number.isFinite(value))return false;
 g.practice.hazardRate=Math.max(HAZARD_RATE.min,Math.min(HAZARD_RATE.max,Math.round(value*10)/10));
 return true;
}
export const AREAS=TRAINING_25D.areas;
export const MAP={bounds:TRAINING_25D.bounds,walls:TRAINING_25D.walls};
export const spawn=()=>SPAWN;
export const hazard=()=>HAZARD;
export const areas=()=>AREAS;
export const bushes=()=>TRAINING_25D.bushes;
export function lanePath(team){const p=TRAINING_25D.lane.map(p=>({...p}));return team?p.reverse():p;}
function dummy(g,team,x,y,{hp=3000,infinite=false,mode='still'}={}){
 const e=g.makeChampion('faust',team,10+g.champions().length,'bottom');
 Object.assign(e,{x,y,player:false,name:'교육용 오뚜기 토끼',maxHp:hp,hp,armor:0,range:10.5,damage:100,interval:1.3});
 e.trainingDummy={home:{x,y},hp,infinite,mode,leash:12,respawn:5};if(infinite)e.trainingDummy.meter={kind:team===0?'healing':'damage',total:0,last:0,samples:[],groups:{},lastStarted:-Infinity};return e;
}
export function init(g,key,position){
 g.practice={hazardRate:HAZARD_RATE.initial,autoHeal:true,invincible:false,noCooldown:false,infiniteAmmo:false,lineStopped:false,championAI:false};
 g.makeChampion(key,0,0,position);g.player=g.units.find(u=>u.player);Object.assign(g.player,spawn(g));
 const layout=TRAINING_25D;
 for(const p of layout?.infinite||[{team:0,x:23,y:40},{team:1,x:29,y:40}])dummy(g,p.team,p.x,p.y,{infinite:true,hp:10000});
 const [pa,pb]=layout?.duel||[{team:0,x:12,y:23},{team:1,x:22,y:23}];
 const a=dummy(g,0,pa.x,pa.y,{mode:'duel'}),b=dummy(g,1,pb.x,pb.y,{mode:'duel'});
 a.trainingDummy.opponent=b.id;b.trainingDummy.opponent=a.id;
 const patrol=layout?.patrol||{x:62,y:18,to:28};const moving=dummy(g,1,patrol.x,patrol.y,{hp:1000,mode:'patrol'});moving.trainingDummy.patrolTo=patrol.to;
 makeCreeps(g);
 resetLane(g);initRivalries(g);g.log('연습장 · 우측 상단 옵션 · G 무료 상점');
}
function makeCreeps(g){
 const layout=TRAINING_25D,center={x:56.5,y:36.5};
 for(const {x,y} of layout.central){const n=g.makeNeutral(x,y,'central');n.campCenter={...center};n.campId='training-central';}
 for(const {x,y,kind} of layout.camps){const n=g.makeNeutral(x,y,kind);n.respawnDelay=kind==='boss'?10:n.respawnDelay;}
 const king=g.makeNeutral(63,42,'sewingKing');king.campId='training-sewing-king';king.respawnDelay=Infinity;
 for(const [i,[x,y]]of [[50,41.5],[53,41.5],[50,44],[53,44]].entries()){const n=Sewing.makeNeedle(g,x,y,i);n.campId='training-needles';n.campCenter={x:51.5,y:42.75};}
}
export function resetCreeps(g){g.needleRespawnsScheduled=0;
 if(!g.training)return false;
 const ids=new Set(g.units.filter(e=>e.kind==='neutral').map(e=>e.id));
 g.units=g.units.filter(e=>!ids.has(e.id));g.events=g.events.filter(e=>!ids.has(e.source.id));g.pending=g.pending.filter(e=>!ids.has(e.source.id));g.zones=g.zones.filter(e=>!ids.has(e.source.id));g.projectiles=g.projectiles.filter(e=>!ids.has(e.source.id)&&!ids.has(e.target?.id));g.corpses=g.corpses.filter(e=>!ids.has(e.unitId));
 for(const e of g.units){if(ids.has(e.aggro))e.aggro=null;if(e.needleBleeds){for(const id of ids)delete e.needleBleeds[id];if(!Object.keys(e.needleBleeds).length)delete e.needleBleeds;}}
 g.sewingWinner=null;makeCreeps(g);return true;
}
export function resetLane(g){
 if(!g.training)return false;
 const removed=new Set(g.units.filter(u=>u.trainingLane).map(u=>u.id));
 g.units=g.units.filter(u=>!u.trainingLane);g.projectiles=g.projectiles.filter(p=>!removed.has(p.source.id)&&!removed.has(p.target?.id));
 g.events=g.events.filter(e=>!removed.has(e.source.id));g.minionQueue=[];g.wave=0;g.practice.lineStopped=false;g.practice.nextWave=g.time+3;
 for(const team of [0,1])g.entity({kind:'tower',trainingLane:true,team,lane:0,...lanePath(team,g)[0],maxHp:5000,armor:120,range:8.5,damage:280,interval:1.05,radius:.9,name:'연습 포탑'});
 return true;
}
export function tickDummy(g,e,dt){
 const d=e.trainingDummy;
 if(!e.alive){if(g.time>=e.respawnAt)respawnDummy(g,e);return;}
 if(distance(e,d.home)>d.leash)resetDummyPosition(g,e);
 if(d.infinite){e.hp=e.maxHp;if(g.buff(e,'mosesHeal'))g.heal(null,e,35*dt,false,{healingKey:'moses'});}
 if(e.motion)g.updateMotion(e,dt);
 if(g.stat(e,'stun')||g.stat(e,'root')||e.motion||e.state.swordHeldBy)return;
 if(d.mode==='patrol'){
  d.end??=d.patrolTo;if(distance(e,{x:d.home.x,y:d.end})<.4)d.end=d.end===d.patrolTo?d.home.y:d.patrolTo;
  g.moveToward(e,{x:d.home.x,y:d.end},dt,{speed:2.6});
 }
 if(d.mode==='duel'&&!g.stat(e,'disarm')&&e.attackCd<=0){
  const t=g.units.find(t=>t.id===d.opponent&&t.alive);
  if(t&&distance(e,t)<=e.range&&g.clearLine(e,t)){
   g.bullet(e,direction(e,t),100,e.range,{speed:10,width:.15,trainingShot:true,theme:'dummy',proc:false});e.attackCd=e.interval;e.lastAttackAt=g.time;
  }
 }
}
function resetDummyPosition(g,e){
 Kromer.onDeath(g,e);
 if(e.state.swordHeldBy){const owner=g.units.find(u=>u.id===e.state.swordHeldBy);if(owner)releaseGrab(g,owner);}
 delete e.motion;delete e.state.netTrap;delete e.status.netCapture;Object.assign(e,e.trainingDummy.home);settleBody(g,e,e.trainingDummy.home);e.path=[];
}
function respawnDummy(g,e){e.alive=true;e.maxHp=e.trainingDummy.hp;e.hp=e.maxHp;e.status={};e.buffs={};e.shields=[];e.state={};resetDummyPosition(g,e);}
export function onDeath(g,e){
 if(e.trainingLane&&e.kind==='tower'){
  g.practice.lineStopped=true;g.minionQueue=[];for(const u of g.units.filter(u=>u.trainingLane))delete u.motion;
  g.projectiles=g.projectiles.filter(p=>!p.source.trainingLane);g.log('라인 정지 · 연습장 옵션에서 미니언·포탑을 초기화하세요.');return true;
 }
 return false;
}
export function refreshOptions(g){
 const p=g.player,o=g.practice;if(!p?.alive)return;
 if(o.infiniteAmmo&&!AhabEgo.active(p)){p.ammo=g.ammoCap(p);p.reloadProgress=0;if(p.state.exhaustedUntil){delete p.state.exhaustedUntil;delete p.status.silence;}}
 if(o.noCooldown){
  if(p.key==='denis'&&p.state.boughStocks?.r){p.state.boughStocks.r.current=2;p.state.boughStocks.r.ready=Infinity;}
  if(p.key==='denis'){p.state.denisStocks=2;p.state.denisStockReady=Infinity;}
  if(p.key==='mei'&&p.goldenBough){p.state.meiRCharges=2;p.state.meiRReady=0;p.state.meiRQueue=[];}
  if(p.key==='yi'&&Bough.active(p)){p.state.yiCharges=2;p.state.yiReady=0;}
  p.aCd=p.qCd=p.rCd=0;delete p.state.reserve;
  if(p.key==='ppui'&&!p.buffet){p.state.ppuiCharges=2;p.state.ppuiReady=Infinity;}
  if(p.key==='nelly'){p.state.knifeCharges=2;p.state.knifeReady=Infinity;p.state.qDelayUntil=0;}
  if(p.key==='sora'&&Sora.ego(g,p)){p.state.egoQCharges=2;p.state.egoQReady=Infinity;}
 }
}
export function beforeStep(g,dt){
 refreshOptions(g);
 if(!g.practice.lineStopped&&g.time+1e-8>=g.practice.nextWave){g.spawnWave();g.practice.nextWave=g.time+RULES.waveEvery;}
 const p=g.player;
 const h=hazard(g);if(p.alive&&p.x>=h.x&&p.x<=h.x+h.w&&p.y>=h.y&&p.y<=h.y+h.h){
  p.hazardTime=(p.hazardTime||0)+dt;while(p.alive&&p.hazardTime+1e-8>=HAZARD_INTERVAL){
   p.hazardTime-=HAZARD_INTERVAL;
   const amount=p.maxHp*g.practice.hazardRate/100*HAZARD_INTERVAL;
   g.deal({kind:'training-floor',team:1,name:'피해 장판',x:p.x,y:p.y},p,amount,{fixed:true,proc:false});
  }
 }
}
export function afterStep(g){
 refreshOptions(g);
 for(const e of g.champions().filter(e=>e.trainingDummy&&e.alive)){if(e.trainingDummy.infinite)e.hp=e.maxHp;if(distance(e,e.trainingDummy.home)>e.trainingDummy.leash)resetDummyPosition(g,e);}
}
export function canSwitchBuffet(g){
 const p=g.player;
 return g.training&&p.key==='ppui'&&Boolean(p.goldenBough||p.buffet);
}
export function switchBuffet(g){
 if(!canSwitchBuffet(g)||!g.player.alive)return false;
 const p=g.player;
 g.input.fire=false;g.cancelRecall(p);
 if(!Buffet.active(p))Buffet.transform(g,p);
 else restorePpui(g,p);
 refreshOptions(g);
 return true;
}
function restorePpui(g,p){
 const ratio=p.hp/p.maxHp,c=RUNTIME_CHAMPIONS.ppui;
 delete p.buffet;delete p.buffetRescueReady;
 // Invalidate delayed strikes even if the player immediately transforms again.
 p.state.buffetGeneration=(p.state.buffetGeneration||0)+1;
 for(const key of ['buffetQ','buffetBurst','buffetR','buffetWhip'])delete p.state[key];
 if(g.buff(p,'buffetStride'))p.phaseEnemiesUntil=g.time;
 delete p.buffs.buffetStride;
 p.channelUntil=g.time;p.aCd=p.qCd=p.rCd=p.attackCd=0;
 p.name=c.name;p.armor=RULES.armor[c.armor];p.range=c.range;
 Ppui.init(g,p);
 p.maxHp=g.maxHp(p);p.hp=p.alive?Math.max(1,p.maxHp*ratio):0;
 p.ammo=g.ammoCap(p);p.reloadProgress=0;
 if(p.alive)settleBody(g,p,spawn(g));
}
export function sellAll(g){
 if(!g.training)return false;const p=g.player;Buffet.cancel(g,p);if(Buffet.active(p))restorePpui(g,p);AhabEgo.end(g,p);p.augments=[];delete p.absorbedCarrier;delete p.goldenBough;for(const z of g.zones)if(z.source===p&&z.kind==='arayashiki')z.until=g.time;delete p.state.yiCharges;delete p.state.yiReady;delete p.state.meiRCharges;delete p.state.meiRReady;delete p.state.meiRQueue;delete p.buffs.donLifesteal;p.level=Math.min(p.level,Bough.maxLevel(p));p.xp=Math.min(p.xp,Bough.levelXp(Bough.maxLevel(p)));p.shields=p.shields.filter(s=>s.source!==`battery-${p.id}`);for(const u of UPGRADES)p.upgrades[u.key]=0;
 for(const k of ['augReloadStacks','augCombatAt','maskStacks','orderStacks','antimatterNext','duelStacks','duelDecay','accelDistance','accelReady'])delete p.state[k];for(const k of ['augReload','augBattleHaste','maskBoost','writtenOrder'])delete p.buffs[k];
 g.refreshEquipment(p);return true;
}
export function deathOrRespawn(g){
 if(!g.training)return false;const p=g.player;
 if(p.alive){g.kill(p,p);p.respawnAt=Infinity;}
 else{p.alive=true;p.state={};p.status={};p.buffs={};p.shields=[];p.maxHp=g.maxHp(p);p.hp=p.maxHp;p.ammo=g.ammoCap(p);p.aCd=p.qCd=p.rCd=0;delete p.state.reserve;p.reloadProgress=0;p.ccImmuneUntil=p.invulnerableUntil=p.channelUntil=p.untargetableUntil=0;delete p.motion;delete p.recall;Object.assign(p,spawn(g));Skills.onRespawn(g,p);}
 return true;
}
export function teleport(g,p){
 if(!g.training||!g.player.alive||g.blocked(p.x,p.y,g.player.radius)||!canOccupy(g,g.player,p,{phaseEnemies:false,ignoreTrap:true}))return false;
 releaseGrab(g,g.player);g.cancelRecall(g.player);delete g.player.motion;delete g.player.state.netTrap;delete g.player.status.netCapture;Object.assign(g.player,p);g.player.path=[];return true;
}
export function changeChampion(g,key){
 if(!g.training||!RUNTIME_CHAMPIONS[key])return false;
 const old=g.player,point=old.alive?{x:old.x,y:old.y}:{...spawn(g)},saved={level:old.level,xp:old.xp,gold:old.gold,upgrades:{...old.upgrades},augments:[...old.augments],goldenBough:old.goldenBough,absorbedCarrier:old.absorbedCarrier};
 if(old.alive)g.kill(old,old);g.corpses=[];
 const army=new Set(g.units.filter(e=>(e.lcaTrooper||e.bloodBat)&&e.owner===old.id));g.units=g.units.filter(e=>e!==old&&!army.has(e));g.events=g.events.filter(e=>e.source!==old);g.pending=g.pending.filter(e=>e.source!==old);g.zones=g.zones.filter(e=>e.source!==old);g.projectiles=g.projectiles.filter(e=>e.source!==old&&e.target!==old&&!army.has(e.source));
 for(const unit of g.units)if(unit.meiBurns?.[old.id]){delete unit.meiBurns[old.id];if(!Object.keys(unit.meiBurns).length)delete unit.meiBurns;}
 g.makeChampion(key,0,0,old.position);g.player=g.units.find(e=>e.player);Object.assign(g.player,saved,point);
 g.player.level=Math.min(g.player.level,Bough.maxLevel(g.player));g.player.maxHp=g.maxHp(g.player);g.player.hp=g.player.maxHp;g.player.ammo=g.ammoCap(g.player);settleBody(g,g.player,spawn(g));refreshOptions(g);initRivalries(g);return true;
}

export function summon(g,key,team,point){
 if(!g.training||!RUNTIME_CHAMPIONS[key]||![0,1].includes(team)||!Number.isFinite(point?.x)||!Number.isFinite(point?.y))return false;
 const probe={kind:'champion',team,radius:.48,alive:true,state:{}};
 if(!canOccupy(g,probe,point,{phaseEnemies:false}))return false;
 const e=g.makeChampion(key,team,10+g.nextId,'top');
 g.practice.summonCounts??={};const number=g.practice.summonCounts[key]=(g.practice.summonCounts[key]||0)+1;Object.assign(e,point,{player:false,trainingSummoned:true,summonNumber:number,trainingHome:{...point}});e.path=[];refreshPracticeRivalries(g);return e;
}
export function setChampionAI(g,on){
 if(!g.training)return false;g.practice.championAI=Boolean(on);
 if(!on)for(const e of g.champions().filter(e=>e.trainingSummoned)){cancelYan(e);cancelHohen(e);Skills.cancelHeath(e);Don.cancel(g,e);e.path=[];}
 return true;
}
export function aiChampion(g,e,dt){
 if(!g.practice.championAI||!e.alive||g.stat(e,'stun')||e.channelUntil>g.time&&!e.state.gahwanR)return;
 const t=g.nearest(e,12,false);if(!t)return;
 if(distance(e,t)>g.attackRange(e)+t.radius||!g.clearLine(e,t))g.moveToward(e,t,dt);
 else g.attack(e,t);
 BotAI.combatSkills(g,e,t);
}

// A one-second rolling window remains useful even during an indefinitely long session.
export function recordMetric(g,e,kind,amount,{source,healingKey,startedAt}={}){
 const m=e.trainingDummy?.meter;if(!m||m.kind!==kind||!Number.isFinite(amount)||amount<=0)return;
 m.total+=amount;m.samples.push({at:g.time,amount});m.samples=m.samples.filter(s=>g.time-s.at<1);
 if(kind==='damage'){m.last=amount;return;}
 const key=healingKey||source?.healingEvent?.key||`heal-${source?.id||0}`,at=startedAt??source?.healingEvent?.at??g.time;
 m.groups[key]=(m.groups[key]||0)+amount;
 if(at>=m.lastStarted){m.lastStarted=at;m.lastKey=key;}
 m.last=m.groups[m.lastKey]||0;
 const names=Object.keys(m.groups);if(names.length>64)for(const k of names.slice(0,names.length-64))if(k!==m.lastKey)delete m.groups[k];
}
export function metric(g,e){
 const m=e.trainingDummy?.meter;if(!m)return null;m.samples=m.samples.filter(s=>g.time-s.at<1);
 return {kind:m.kind,total:m.total,last:m.last,perSecond:m.samples.reduce((n,s)=>n+s.amount,0)};
}
export function summoned(g){return g.training?g.champions().filter(e=>e.trainingSummoned).sort((a,b)=>a.id-b.id):[];}
export function summonLabel(e){return `${e.name} ${e.summonNumber} · ${e.team===0?'아군':'적군'}${e.alive?'':' · 사망'}`;}
export function removeSummoned(g,id=null){
 if(!g.training)return false;const targets=summoned(g).filter(e=>id===null||e.id===id);if(!targets.length)return false;
 const ids=new Set(targets.map(e=>e.id));
 for(const e of targets){releaseReferences(g,e);Kromer.onDeath(g,e);V08.detach(g,e);const owner=g.units.find(t=>t.id===e.state.tetherSource);if(owner)V08.detach(g,owner);Yan.removeHand(g,e);e.alive=false;delete e.motion;}
 for(const e of g.units){if(ids.has(e.owner))ids.add(e.id);if(e.motion?.follow&&ids.has(e.motion.follow.id)){delete e.motion;settleBody(g,e,e.bodySafe);}if(ids.has(e.state?.guboAim?.target?.id)){delete e.state.guboAim;e.channelUntil=g.time;}if(ids.has(e.state?.kromerGrab?.target?.id)){delete e.state.kromerGrab;}if(ids.has(e.state?.kromerQMark?.targetId))delete e.state.kromerQMark;}
 g.units=g.units.filter(e=>!ids.has(e.id));g.events=g.events.filter(e=>!ids.has(e.source.id));g.pending=g.pending.filter(e=>!ids.has(e.source.id));g.zones=g.zones.filter(e=>!ids.has(e.source.id));g.projectiles=g.projectiles.filter(p=>!ids.has(p.source.id)&&!ids.has(p.target?.id));
 for(const z of g.zones)if(ids.has(z.targetId))z.waitingForTarget=true;g.corpses=g.corpses.filter(c=>!ids.has(c.unitId));return true;
}

export function setLevel(g,level){
 if(!g.training||!Number.isInteger(level)||level<1||level>Bough.maxLevel(g.player))return false;
 const p=g.player,ratio=p.hp/p.maxHp;p.level=level;p.xp=Bough.levelXp(level);p.maxHp=g.maxHp(p);if(p.alive)p.hp=Math.max(1,p.maxHp*ratio);p.ammo=Math.min(p.ammo,g.ammoCap(p));return true;
}
export function procedures(g,buy){
 if(!g.training)return false;const p=g.player;for(const u of UPGRADES)p.upgrades[u.key]=buy?u.max:0;g.refreshEquipment(p);return true;
}
