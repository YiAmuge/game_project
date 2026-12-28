import * as Nikolai from './nikolai.js';
import {dashBasic} from './skills.js';
import {DASH_ATTACK_REACH} from './dash-hit.js';
import * as Mei from './mei.js';
import*as Ezra from'./ezra.js';
import{distance,direction}from'./geometry.js';
import{skillTargeting,castPoint}from'./targeting.js';
import{YAN,distorted}from'./yan.js';

const healthOrder=e=>e.hp/Math.max(1,e.maxHp);
export const ATTACK_CATEGORIES={champion:'챔피언',minion:'미니언',structure:'건물',creep:'크립'};
export const autoAimReach=spec=>(spec.range||0)+(spec.kind==='circle'||spec.kind==='self'?(spec.radius||0):spec.kind==='line'?(spec.impact||0):0);
export const attackCategory=t=>t.kind==='champion'?'champion':['minion','trooper'].includes(t.kind)?'minion':['tower','core'].includes(t.kind)?'structure':t.kind==='neutral'?'creep':null;
// Endpoint areas extend target acquisition, never the actual cast/projectile range.
export const basicAimReach=(g,e)=>dashBasic(g,e)?(e.key==='ezra'?Ezra.attackReach(g,e):g.attackRange(e)+(e.key==='mei'?1.6:0))+DASH_ATTACK_REACH:e.key==='ezra'?Ezra.attackReach(g,e):e.key==='nosferatu'&&!e.state?.bloodfiend?6.8+(e.goldenBough?1.7:0)+g.attackRange(e)-1.7:distorted(g,e)?YAN.handLeash:g.attackRange(e)+(e.key==='rudolph'?2.1675:0);
export function mobileAttackTargets(g,e,range=basicAimReach(g,e),{ignoreWalls=false}={}){
 return g.units.filter(t=>t.alive&&g.hostile(e,t)&&!g.hidden(t)&&g.visibleTo(e.team,t)&&(ignoreWalls||g.clearLine(e,t))&&!g.locked(t)&&!t.returning&&!t.state?.posthumous&&!(t.invulnerableUntil>g.time)&&distance(e,t)<=range+(t.radius||0)+1e-8).sort((a,b)=>(b.kind==='champion')-(a.kind==='champion')||(a.kind==='champion'&&b.kind==='champion'?a.hp-b.hp:0)||distance(e,a)-distance(e,b)||a.id-b.id);
}
export function nearestMovementAim(g,e,slot){
 if(slot==='a')return ['maxim','starbuck'].includes(e.key);if(slot==='q'&&['nikolai','rodya','queequeg','maxim'].includes(e.key))return true;
 if(e.key==='mei')return slot==='basic'||slot==='r'||slot==='q'&&!Mei.recast(g,e);
 if(e.key==='ahab'&&e.goldenBough&&slot==='r')return false;
 if(e.key==='ezra')return slot==='basic'?Ezra.movementWeapon(g,e):slot==='q'&&e.state.ezraLastWeapon!=null&&Ezra.movementWeapon(g,e,e.state.ezraLastWeapon);
 const moves={nosferatu:['r'],kromer:['r'],don:['basic','r'],myo:['basic'],starbuck:['a','r'],jamila:['q'],ryoshu:['q','r'],sinclair:['q','r'],heathcliff:['q'],outis:['q','r'],alisa:['q','r'],nelly:['r'],ahab:['r'],dongrang:['r'],hohenheim:['q'],kim:['q'],sora:['q']};
 return Boolean(moves[e.key]?.includes(slot));
}
export const movementAim=(g,e,slot)=>nearestMovementAim(g,e,slot)||e.key==='yi'&&slot==='r';
export function dashSlidePriority(g,e,slot){
 if(slot==='a')return ['maxim','starbuck'].includes(e.key);
 if(slot==='q'&&['nikolai','rodya','queequeg'].includes(e.key))return true;
 if(e.key==='ezra')return nearestMovementAim(g,e,slot);
 if(slot==='basic')return ['mei','don','myo'].includes(e.key);
 if(e.key==='mei')return slot==='r'||slot==='q'&&!Mei.recast(g,e);
 return slot==='q'&&['sinclair','ryoshu','outis','jamila','heathcliff','hohenheim','kim','sora','alisa'].includes(e.key)||slot==='r'&&['kromer','don','outis','alisa'].includes(e.key);
}
export function rememberManualAim(e,slot,point){
 const x=point.x-e.x,y=point.y-e.y;if(Math.hypot(x,y)>.001)(e.mobileManualAim??={})[slot]={x,y};
}
export function mobileAutoAim(g,e,slot='basic',{category,targetId,movement}={}){
 const spec=slot==='basic'?{range:distorted(g,e)?YAN.handLeash:g.attackRange(e),radius:0,kind:'basic'}:skillTargeting(g,e,slot);
 const range=spec.range||0,visible=t=>t.alive&&!g.hidden(t)&&g.visibleTo(e.team,t)&&g.clearLine(e,t),inRange=(t,r=range)=>distance(e,t)<=r+(t.radius||0)+1e-8;
 const reach=slot==='basic'?basicAimReach(g,e):autoAimReach(spec),nearest=nearestMovementAim(g,e,slot),order=(a,b)=>distance(e,a)-distance(e,b)||a.id-b.id;
 const allEnemies=e.key==='yi'&&slot==='r'?[]:mobileAttackTargets(g,e,Infinity,{ignoreWalls:spec.ignoreWalls}).filter(t=>(!category||attackCategory(t)===category)&&(!(e.key==='nelly'&&slot==='r')||t.kind==='champion')&&(!spec.championsOnly||t.kind==='champion'));
 const prioritize=list=>[...list.filter(t=>inRange(t,reach)),...list.filter(t=>!inRange(t,reach))];
 const enemies=prioritize(nearest?allEnemies.sort(order):allEnemies);
 if(e.key==='nikolai'&&slot==='r'){const candidates=enemies.filter(t=>inRange(t,range)),target=candidates.find(t=>Nikolai.marked(g,e,t))||candidates.find(t=>t.id===targetId)||candidates[0];return{point:target?{x:target.x,y:target.y}:{x:e.x,y:e.y},target,mode:'auto',unavailable:!target};}
 if(e.key==='moses'&&slot==='basic'){
  const nearby=allEnemies.filter(t=>inRange(t,reach)),target=nearby.filter(t=>t.kind==='champion').sort((a,b)=>a.hp-b.hp||order(a,b))[0]||nearby[0];
  return{point:target?{x:target.x,y:target.y}:{x:e.x+Math.cos(e.facing||0)*range,y:e.y+Math.sin(e.facing||0)*range},target,manualFallback:false,mode:'auto',unavailable:Boolean(category&&!target)};
 }
 const allies=g.champions(e.team).filter(t=>t!==e&&visible(t)),wounded=prioritize(allies.filter(t=>t.hp<t.maxHp).sort((a,b)=>healthOrder(a)-healthOrder(b)||order(a,b)));
 const allyCandidates=[];
 if(e.key==='ppui'&&!e.buffet&&slot==='q'){
  const controlled=t=>t.motion?.forced||['stun','root','captured','slow','silence','taunt','disarm','netCapture'].some(k=>g.stat(t,k)>0);
  const candidates=[...allies,e].filter(t=>inRange(t));
  const priority=t=>(controlled(t)?0:4)+(t.hp<t.maxHp?0:2)+(t===e?1:0);
  const target=candidates.sort((a,b)=>priority(a)-priority(b)||healthOrder(a)-healthOrder(b)||order(a,b))[0]||e;
  return {point:castPoint(e,target,spec,g.bounds),target,mode:'auto'};
 }
 let target;

 if(!category&&e.key==='gubo'&&['basic','r'].includes(slot))allyCandidates.push(...prioritize(allies.filter(t=>g.canGuboHitAlly(e,t)).sort(order)));
 if(!category&&e.key==='queequeg'&&slot==='a')allyCandidates.push(...prioritize([...allies].sort((a,b)=>healthOrder(a)-healthOrder(b)||order(a,b))));
 if(e.key==='honglu'&&slot==='r'){
  allyCandidates.push(...prioritize(g.champions(e.team).filter(t=>visible(t)&&t.hp<t.maxHp).sort((a,b)=>healthOrder(a)-healthOrder(b)||order(a,b))));
 }
 if(e.key==='yi'&&slot==='r')allyCandidates.push(...prioritize(g.champions(e.team).filter(t=>visible(t)&&t.hp<t.maxHp).sort((a,b)=>healthOrder(a)-healthOrder(b)||order(a,b))));
 if(e.key==='yi'&&slot==='r'&&!allyCandidates.length)allyCandidates.push(...prioritize([...allies].sort(order)));
 target=[...allyCandidates,...enemies].find(t=>t.id===targetId)||allyCandidates[0]||enemies[0];
 if(e.key==='kromer'&&slot==='q'&&e.state.kromerQMark?.until>g.time){const marked=g.units.find(t=>t.id===e.state.kromerQMark.targetId&&t.alive);if(marked)return{point:{x:marked.x,y:marked.y},target:marked,mode:'auto'};}
 if(e.key==='marton'&&slot==='basic'){
  const melee=enemies.find(t=>distance(e,t)<2.5+t.radius);if(melee&&(!targetId||target===melee)){target=melee;const d=direction(e,target);return{point:{x:e.x+d.x*2.45,y:e.y+d.y*2.45},target,mode:'melee'};}
 }
 const move=movement||g.input||{},length=Math.hypot(move.x||0,move.y||0),travel=length>.01?{x:move.x/length,y:move.y/length}:e.mobileMoveDirection;
 const d=movementAim(g,e,slot)&&travel?travel:{x:Math.cos(e.facing||0),y:Math.sin(e.facing||0)};
 const memory=!movementAim(g,e,slot)&&e.mobileManualAim?.[slot],fallback=memory?{x:e.x+memory.x,y:e.y+memory.y}:{x:e.x+d.x*Math.max(1,range),y:e.y+d.y*Math.max(1,range)},point=target?{x:target.x,y:target.y}:fallback;
 return{point:slot==='basic'||nearest&&spec.kind==='self'?point:castPoint(e,point,spec,g.bounds),target,manualFallback:Boolean(!target&&memory&&!category),mode:'auto',unavailable:Boolean(category&&!target)};
}
export function mobileManualAim(g,e,slot,dx,dy,camera,{category}={}){
 const a=camera.screenToWorld(0,0),b=camera.screenToWorld(dx,dy),vx=b.x-a.x,vy=b.y-a.y,n=Math.hypot(vx,vy)||1;
 const spec=slot==='basic'?{range:distorted(g,e)?YAN.handLeash:g.attackRange(e)}:skillTargeting(g,e,slot),range=spec.range||spec.radius||3,magnitude=Math.min(1,Math.hypot(dx,dy)/60);
 const point={x:e.x+vx/n*range*magnitude,y:e.y+vy/n*range*magnitude};

 return point;
}
