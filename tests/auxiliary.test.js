import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/game.js';
import {CHAMPIONS} from '../src/data.js';
import {skillCharges} from '../src/skills.js';
import * as D from '../src/denis.js';
const near=(a,b,tol=1e-5)=>assert.ok(Math.abs(a-b)<tol,`${a} != ${b}`);
function arena(key='ppui'){const g=new Game(key,'top',{mode:'training',seed:731}),p=g.player;g.units=[p];g.map={bounds:{x:0,y:0,w:120,h:100},walls:[]};g.bounds=g.map.bounds;g.effects=[];g.projectiles=[];g.zones=[];Object.assign(g.practice,{lineStopped:true,pauseXp:true,noCooldown:false,invincible:false});Object.assign(p,{x:40,y:30,lastDamageAt:999,lastAttackAt:999});g.input.aim={x:46,y:30};g.aiChampion=g.aiMinion=g.aiNeutral=g.aiStructure=()=>{};return{g,p};}
function unit(g,x=44,y=30,team=1,key='faust'){const t=g.makeChampion(key,team,g.nextId);Object.assign(t,{x,y,hp:100000,maxHp:100000,armor:0,radius:.1,lastDamageAt:999,lastAttackAt:999});return t;}
const run=(g,s)=>{for(let i=0;i<Math.round(s*120);i++)g.step(1/120);};
for(const key of Object.keys(CHAMPIONS))test(key+' auxiliary casts independently and advances without invalid cooldowns',()=>{
 const {g,p}=arena(key),t=unit(g,42),ally=unit(g,41,32,0);
 if(key==='yi')p.state.fragments=1;
 if(key==='jamila')p.ammo=4;
 assert.ok(g.cast(p,'a',key==='queequeg'?ally:t,{direction:'up'}));
 assert.ok(Number.isFinite(p.aCd));assert.equal(p.qCd,0);
 run(g,1);
 assert.ok(Number.isFinite(p.aCd+p.qCd+p.rCd+p.hp+t.hp));
});

test('seven pests grant 21% maximum HP until manual transformation, even on auxiliary cooldown',()=>{
 const {g,p}=arena('gregor'),t=unit(g),base=p.maxHp;
 for(let i=0;i<6;i++)g.deal(t,p,10);
 assert.ok(g.cast(p,'a',p));near(p.maxHp,base*1.21);near(p.aCd,0);
 assert.equal(g.buff(p,'mutant'),false);assert.ok(g.cast(p,'a',p));
 near(p.maxHp,base*1.15);assert.equal(p.state.mutations,0);
 g.deal(t,p,50);assert.equal(p.state.mutations,0);assert.equal(g.cast(p,'a',p),false);
});
test('Yi receives one fragment per champion on the first and last field hits and consumes all with bough',()=>{
 const {g,p}=arena('yi'),t=unit(g,43);unit(g,44);
 assert.equal(g.cast(p,'a',p),false);assert.ok(g.cast(p,'q',t));run(g,2.8);
 assert.equal(p.state.fragments,2);run(g,.25);assert.equal(p.state.fragments,4);
 p.goldenBough=true;const speed=g.speed(p);assert.ok(g.cast(p,'a',p));near(p.state.fragments,0);
 near(g.shield(p),p.maxHp*.2);near(g.speed(p),speed+g.baseSpeed(p)*.12);near(p.aCd,g.cooldown(p,'a'));
});
test('recent ally killers are marked again after consumption while a normal mark is spent once',()=>{
 const {g,p}=arena('don'),t=unit(g),ally=unit(g,42,34,0);
 const hit=()=>{const before=t.hp;g.deal(p,t,1,{fixed:true});return before-t.hp;};
 p.state.villain=t.id;assert.ok(hit()>1);near(hit(),1);
 g.kill(ally,t);assert.ok(hit()>1);assert.ok(hit()>1);g.time+=10.1;near(hit(),1);
});
test('Don can cleanse a stun with one HP',()=>{
 const {g,p}=arena('don'),t=unit(g);p.hp=1;g.status(p,'stun',1,2,t);
 assert.ok(g.cast(p,'a',p));near(p.hp,1);near(g.stat(p,'stun'),0);
});
test('Gahwan blocks existing shots, area damage and other actions, and recasts once',()=>{
 const {g,p}=arena('gahwan'),t=unit(g);const hp=p.hp;
 g.bullet(t,{x:-1,y:0},200,10,{speed:18});assert.ok(g.cast(p,'a',p));
 g.input.x=1;run(g,.4);near(p.x,40);near(p.hp,hp);near(g.deal(t,p,100),0);
 assert.equal(g.attack(p,t),false);assert.equal(g.cast(p,'q',t),false);
 assert.ok(g.cast(p,'a',p));assert.ok(t.hp<100000);assert.equal(g.cast(p,'a',p),false);
});
test('Kromer checks the target’s own travel and ignores knockback and caster movement',()=>{
 const {g,p}=arena('kromer'),t=unit(g);
 assert.ok(g.cast(p,'a',p));near(g.powerWeak(t),.1);
 g.input.x=-1;g.startMotion(t,{x:1,y:0},1,{kind:'knock',source:p});run(g,.3);near(g.stat(t,'slow'),0);
 g.moveToward(t,{x:40,y:30},.1);near(g.stat(t,'slow'),0);
 g.moveToward(t,{x:50,y:30},.1);near(g.stat(t,'slow'),.5);
});
test('buds charge sequentially, replace the oldest and wait for a champion before detonating',()=>{
 const {g,p}=arena('dongbaek');
 const plant=x=>g.cast(p,'q',{x,y:30});
 assert.ok(plant(41));assert.ok(plant(42));assert.equal(plant(43),false);
 run(g,12.1);near(skillCharges(g,p,'q').current,1);assert.ok(plant(43));
 run(g,12.1);assert.ok(plant(44));assert.deepEqual(p.buds.map(b=>b.x),[42,43,44]);
 const t=unit(g,44);run(g,.77);near(t.hp,100000);run(g,.1);assert.ok(t.hp<100000);
 assert.ok(g.stat(t,'root'));assert.ok(t.exposedUntil>g.time+2.9);near(p.buds.length,0);
 const bush={id:'test'};g.bushAt=u=>u===t?bush:null;
 run(g,2);assert.ok(g.visibleTo(p.team,t));run(g,1.1);assert.equal(g.visibleTo(p.team,t),false);
});
test('Marton roots only on the second overlapping tactical hit',()=>{
 const {g,p}=arena('marton'),t=unit(g);
 assert.ok(g.cast(p,'q',t));near(g.stat(t,'root'),0);assert.ok(g.cast(p,'q',t));
 near(g.stat(t,'root'),1);near(t.status.root.until,1.2);assert.equal(g.cast(p,'q',t),false);
});
test('Mei extends to at most five seconds since activation and then starts her cooldown',()=>{
 const {g,p}=arena('mei'),t=unit(g);assert.ok(g.cast(p,'a',p));run(g,.75);
 for(let i=0;i<10;i++){g.deal(t,p,1);g.deal(p,t,1);}
 near(p.state.heatUntil,5);run(g,4.2);near(p.aCd,0);assert.equal(g.cast(p,'a',p),false);
 run(g,.1);near(p.aCd,11.95,.02);
});
test('Denis direct hits accelerate tactical, auxiliary and ultimate, burning ticks do not',()=>{
 const {g,p}=arena('denis'),t=unit(g);
 g.cast(p,'a',p,{direction:'left'});p.qCd=p.rCd=10;g.attack(p,t);run(g,.9);
 assert.ok(t.denisBurns[p.id]);near(p.qCd,8.6);near(p.rCd,8.6);near(D.charges(g,p).remaining,9.6);
});
test('Rudolph spends twenty for an 0.8 second stun and can use the auxiliary while exhausted',()=>{
 const {g,p}=arena('rudolph'),t=unit(g);p.ammo=20;assert.ok(g.cast(p,'a',t));near(t.status.stun.until,.8);
 run(g,.1);assert.ok(g.stat(p,'silence'));p.aCd=0;assert.ok(g.cast(p,'a',t));near(p.ammo,0);
});
test('Queen recast restores normal cooldown progression',()=>{
 const {g,p}=arena('queen');p.qCd=p.rCd=20;g.cast(p,'a',p);run(g,1);near(p.qCd,17);near(p.rCd,17);
 assert.ok(g.cast(p,'a',p));run(g,1);near(p.qCd,16);near(p.rCd,16);
});
