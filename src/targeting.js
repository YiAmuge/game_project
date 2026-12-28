import * as Buffet from './buffet.js';
import * as Nikolai from './nikolai.js';
import {NIKOLAI} from './nikolai-data.js';
import * as Yan from './yan.js';
import * as Effects from './bough-effects.js';
import {MAXIM} from './maxim-data.js';
import * as Mei from './mei.js';
import * as AhabEgo from './ahab-ego.js';
import * as Bough from './golden-bough.js';
import*as Ezra from'./ezra.js';
import{GAHWAN}from'./gahwan.js';
import{QUEEN,ARCANA_STAGES,stage}from'./queen.js';
import{NOSFERATU}from'./nosferatu.js';
import{FAN_ANGLE}from'./data.js';
import { HEATH } from './heathcliff.js';
import {ultGrowth,DONGBAEK_R} from './v06-champions.js';
import * as Kromer from './kromer.js';
import * as Hohenheim from './hohenheim.js';
import { WORLD,AHAB } from './data.js';
import { GREGOR } from './gregor.js';
import { distance, direction, clamp } from './geometry.js';
import { ego,ready,SORA } from './sora.js';
import { YAN,distorted as yanDistorted } from './yan.js';
import { STARBUCK } from './v10-champions.js';
import { KIM_COUNTER_HALF_WIDTH,projectileHitWidth } from './projectile-rules.js';
// Shared by the input controller, simulation and preview so the displayed range is the cast range.
export function skillTargeting(g,e,slot){
 if(slot==='a'){
  if(e.key==='yan'&&yanDistorted(g,e))return{kind:'circle',range:10,radius:3.5,confirm:false};
  if(e.key==='queequeg'&&!Effects.empowered(e))return{kind:'ally',range:8,radius:1,confirm:false};
  const [kind,range,radius]=({
   ryoshu:['cone',4,Math.PI],heathcliff:['quick',1.8,1.8],starbuck:['line',6.6,.75],
   maxim:['quick',5,.66],yan:['line',8,.32],rudolph:['cone',4.6,Math.PI]
  })[e.key]||['self',0,({yi:e.goldenBough?0:7.5,honglu:6,ishmael:4.5,gahwan:5.5,ahab:AHAB.orderRadius,queequeg:8,dongrang:4.8,kromer:7.5,ppui:e.buffet?5:7,marton:5.5,nikolai:8})[e.key]||0];
  return {kind,range,radius,confirm:false,championsOnly:e.key==='yan'};
 }
 if(slot==='q'&&!Buffet.active(e)&&!AhabEgo.active(e)){
  const spec=({
   meursault:['line',3.5,1.3],honglu:['cone',5,Math.PI*2/3],ishmael:['cone',4.5,Math.PI*.75],
   rodya:['quick',5,0],gubo:['line',5,.2],ahab:['line',4.5,1.75],queequeg:['quick',4.5,.5],
   starbuck:['cone',4,STARBUCK.qAngle],dongbaek:['circle',7.5,2.5],marton:['circle',5.5,2.2],
   ppui:['circle',7,3.8],nikolai:['quick',3.5,0],denis:['line',8.7,.11]
  })[e.key];
  if(spec)return{kind:spec[0],range:spec[1],radius:spec[2],confirm:spec[0]==='circle',offset:e.key==='starbuck'?1.5:0};
 }
 if(Buffet.active(e))return slot==='q'?{kind:'self',range:0,radius:7,confirm:false}:{kind:'cone',range:8,radius:Math.PI,confirm:false};
 if(e.key==='denis')return {kind:'line',range:10,radius:.336,confirm:false,championsOnly:true};
 if(e.key==='nikolai')return {kind:'target',range:NIKOLAI.rRange,radius:.35,championsOnly:true,confirm:false};
 if(e.key==='alisa'&&slot==='r'&&Effects.empowered(e))return{kind:'circle',range:8.6,radius:4,ignoreWalls:true,confirm:true};
 if(e.key==='maxim')return slot==='q'?{kind:'quick',range:0,radius:MAXIM.qRadius,confirm:false}:{kind:'cone',range:MAXIM.rRange,radius:MAXIM.rAngle,confirm:false};
 if(e.key==='mei')return slot==='q'?(Mei.recast(g,e)?{kind:'self',range:0,radius:3.6,confirm:false}:{kind:'quick',range:4.5,radius:.6,confirm:false}):{kind:'quick',range:Mei.quickR(g,e)?1.8:3.6,radius:.6,confirm:false};
 if(AhabEgo.empowered(e)){if(AhabEgo.active(e))return slot==='q'?{kind:'cone',range:10,radius:135*Math.PI/180,impact:0,confirm:false}:{kind:'line',range:Math.hypot(g.bounds?.w||100,g.bounds?.h||100),radius:.45,impact:0,confirm:false,ignoreWalls:true};if(slot==='r')return{kind:'self',range:0,radius:0,confirm:false};}
 if(slot==='r'&&Bough.active(e)&&e.key==='ryoshu')return Bough.storm(g,e)?{kind:'self',range:0,radius:3,confirm:false}:{kind:'circle',range:5.5,radius:3,confirm:true,ignoreWalls:true};
 if(slot==='r'&&Bough.active(e)&&e.key==='honglu')return {kind:'self',range:0,radius:3.5,confirm:false};
 if(e.key==='gahwan'&&slot==='r')return{kind:'cone',range:GAHWAN.range,radius:GAHWAN.angle,impact:0,confirm:false};
 if(e.key==='dongbaek'&&slot==='r')return{kind:'circle',range:DONGBAEK_R.range,radius:DONGBAEK_R.maxRadius,innerRadius:DONGBAEK_R.minRadius,impact:0,confirm:true};
 if(e.key==='ezra'){if(slot==='r')return{kind:'self',range:0,radius:3,impact:0,confirm:false};const index=e.state.ezraLastWeapon??0,w=Ezra.weapon(g,e,index),bonus=g.attackRange(e)-Ezra.weapon(g,e).range;return index===0?{kind:'quick',range:w.dash+bonus,radius:.6,impact:0,confirm:false}:index===1?{kind:'self',range:0,radius:Ezra.attackReach(g,e,index),impact:0,confirm:false}:index===2?{kind:'cone',range:w.range+bonus,radius:w.angle,impact:0,confirm:false}:{kind:'circle',range:w.dash,radius:w.range+bonus,impact:0,confirm:false};}
 if(e.key==='queen')return slot==='q'?{kind:'line',range:QUEEN.qRange,radius:QUEEN.qWidth/2,impact:0,confirm:false}:{kind:'line',range:ARCANA_STAGES[stage(g,e)].range,radius:ARCANA_STAGES[stage(g,e)].width/2,impact:0,confirm:false,ignoreWalls:true};
 if(e.key==='nosferatu')return slot==='q'?{kind:'circle',range:(NOSFERATU.qRange+(Effects.empowered(e)?1.7:0)),radius:.75,impact:0,confirm:false}:{kind:'circle',range:(NOSFERATU.rRange+(Effects.empowered(e)?1.5:0)),radius:0,impact:0,confirm:!e.state.bloodfiend,ignoreWalls:true};
 if(slot==='r'&&['nelly','sinclair'].includes(e.key))return{kind:'circle',range:e.key==='nelly'?7:6,radius:e.key==='nelly'?1.2:3.8,impact:0,ignoreWalls:true,confirm:true};
 if(e.key==='kromer')return slot==='q'?(Kromer.recast(g,e,slot)?{kind:'self',range:0,radius:1,impact:0,confirm:false}:{kind:'line',range:Kromer.KROMER.qRange+(Effects.empowered(e)?1:0),radius:.22,impact:0,confirm:false}):{kind:'quick',range:3,radius:1,impact:0,confirm:false};
 if(e.key==='dongrang'&&slot==='r')return{kind:'circle',range:8.5,radius:ultGrowth(e).radius,impact:0,confirm:true};
 if(e.key==='jamila')return slot==='q'?{kind:'quick',range:3.5,radius:Math.PI,impact:0,confirm:false}:{kind:'self',range:0,radius:2,impact:0,confirm:false};
 if(e.key==='don'&&slot==='q')return {kind:'quick',range:6.5,radius:1.05,impact:0,confirm:false};
 const q={faust:['cone',5,Math.PI],yi:['circle',7,5.6],sinclair:['quick',3.2],meursault:['self',0,2],don:['line',4.5,1.05],ryoshu:['quick',3.5],honglu:['self',0,6],heathcliff:['quick',7],ishmael:['self',0,4.5],rodya:['self',0,1.6],outis:['quick',3],gregor:['line',GREGOR.range+(g.buff(e,'mutant')?2.5:0),GREGOR.halfWidth],gubo:['self',0,1.6],gahwan:['circle',8.2,2.5],nelly:['cone',7,.65],ahab:['self',0,AHAB.orderRadius],alisa:['quick',3],rudolph:['self',0,1.5],moses:['self',0,1.5],myo:['cone',7,.2],dongbaek:['self',0,1.5],dongrang:['circle',7.5,3.8],hohenheim:['quick',3.5],marton:['self',0,5.5],queequeg:['ally',8,1],starbuck:['cone',STARBUCK.qRange,STARBUCK.qAngle],kim:['quick',2.8],ppui:['circle',8,3.5],sora:['circle',ego(g,e)?SORA.egoQRange:SORA.qRange,ego(g,e)?SORA.trailWidth:SORA.qWidth]};
 const r={faust:['circle',10,4.8],yi:['circle',6.4,5.5],sinclair:['circle',6,3.8],meursault:['cone',8,Math.PI*100/180],don:['quick',6.5,1],ryoshu:['circle',7,2.6],honglu:['circle',8.5,6.5],heathcliff:['self',0,HEATH.radius],ishmael:['line',16,.585],rodya:['line',8,.36,4.725],outis:['quick',4.5],gregor:['cone',7,3.6],gubo:['target',12,5.5],gahwan:['circle',10,5],nelly:['target',7,1.2],ahab:['circle',6.5,2.5],alisa:['self',0,4],rudolph:['circle',10.5,5.25],moses:['line',120,1],myo:['self',0,2],dongbaek:['circle',9.5,6.5],hohenheim:['circle',8,7.5],marton:['self',0,6.8],queequeg:['self',0,2],starbuck:['circle',8,1.8],dongrang:['circle',8.5,3.2],kim:['line',8,projectileHitWidth({width:KIM_COUNTER_HALF_WIDTH})],ppui:['cone',9,1.5],sora:['self',0,ready(g,e)||ego(g,e)?1.6:SORA.ultimateRange]};
 if(e.key==='honglu'&&slot==='r'&&g.zones.some(z=>z.kind==='waterfall'&&z.source===e&&z.until>g.time))return {kind:'self',range:0,radius:6.5,confirm:false};
 if(e.key==='sora'&&slot==='q'&&ego(g,e))return {kind:'quick',range:SORA.egoQRange,radius:SORA.egoHitWidth,impact:0,confirm:false};
 if(e.key==='yan')return slot==='q'?(yanDistorted(g,e)?{kind:'circle',range:YAN.distortedQRange,radius:YAN.distortedQRadius,innerRadius:YAN.distortedQInner,impact:0,confirm:false}:{kind:'cone',range:YAN.qRange,radius:Math.PI,impact:0,confirm:false}):{kind:'self',range:0,radius:YAN.radius,impact:0,confirm:false};
 const [kind,range,baseRadius=0,impact=0]=(slot==='q'?q:r)[e.key]||['self',0,2];const radius=kind==='cone'?FAN_ANGLE:baseRadius;return {kind,range,radius,impact,confirm:['circle','global'].includes(kind)||e.key==='nelly'&&slot==='r'};
}
export function castPoint(e,point,spec,bounds=WORLD){
 if(spec.kind==='self')return {x:e.x,y:e.y};
 if(!['circle','target'].includes(spec.kind))return {...point};
 const d=direction(e,point),len=Math.min(spec.range,distance(e,point));return {x:clamp(e.x+d.x*len,bounds.x+e.radius,bounds.x+bounds.w-e.radius),y:clamp(e.y+d.y*len,bounds.y+e.radius,bounds.y+bounds.h-e.radius)};
}
export function targetingPreview(r,g){
 if((!g.targeting&&!g.mobileAim)||!g.player.alive||g.mobileAim?.slot==='basic')return;
 const slot=g.mobileAim?.slot||g.targeting.slot,e=g.player,spec=skillTargeting(g,e,slot),p=castPoint(e,g.input.aim,spec,g.bounds),d=direction(e,p),color=slot==='r'?'#e4bbff':'#8ee5ed',c=r.ctx;
 c.save();c.setLineDash([.15,.15]);if(spec.range)r.circle(e.x,e.y,spec.range,color+'08',color+'aa',.045);c.setLineDash([]);
 if(e.key==='nikolai'&&slot==='r'){
  const targets=Nikolai.ultimateTargets(g,e),selected=Nikolai.ultimateTarget(g,e,g.input.aim,{targetId:g.mobileAim?.autoTarget??g.targeting?.targetId});
  for(const t of targets)r.circle(t.x,t.y,t.radius+.18,null,'#ffa44e88',.04);
  if(selected){r.circle(selected.x,selected.y,selected.radius+.32,'#ff9c4d28','#ffbd72',.07);r.line([{x:e.x,y:e.y},{x:selected.x,y:selected.y}],'#ffb35d88',.035);}
  if(!g.mobileAim)r.text('적 챔피언 지정 · 좌클릭 시전 · 우클릭 / Esc 취소',e.x,e.y+2.2,'#ffd1a0',.32);c.restore();return;
 }
 if(['circle','self','target'].includes(spec.kind)){r.circle(p.x,p.y,spec.radius,color+'25',color,.075);if(spec.innerRadius)r.circle(p.x,p.y,spec.innerRadius,'#f2bbec18','#f2bbec',.055);r.circle(p.x,p.y,.16,color);}
 if(spec.kind==='line'){
  const end={x:e.x+d.x*spec.range,y:e.y+d.y*spec.range},side={x:-d.y*spec.radius,y:d.x*spec.radius};
  r.polygon([[e.x+side.x,e.y+side.y],[end.x+side.x,end.y+side.y],[end.x-side.x,end.y-side.y],[e.x-side.x,e.y-side.y]],color+'20',color);if(spec.impact)r.circle(end.x,end.y,spec.impact,null,color+'77',.06);
 }
 if(spec.kind==='cone'){const angle=Math.atan2(d.y,d.x);const offset=spec.offset||0,x=e.x+d.x*offset,y=e.y+d.y*offset;c.beginPath();c.moveTo(x,y);c.arc(x,y,spec.range-offset,angle-spec.radius/2,angle+spec.radius/2);c.closePath();c.fillStyle=color+'22';c.fill();c.strokeStyle=color;c.lineWidth=.06;c.stroke();}
 if(!g.mobileAim)r.text('좌클릭 시전 · 우클릭 / Esc 취소',e.x,e.y+2.2,color,.32);c.restore();
}
