import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/game.js';
import {visualForm,FRAMES,ATLAS_FILES} from '../src/art.js';
import {ONLINE_VERSION} from '../src/online-protocol.js';
import * as T from '../src/training.js';
import * as Buffet from '../src/buffet.js';
import {readFileSync} from 'node:fs';

const practice=(key='ppui')=>new Game(key,'top',{mode:'training',seed:105});
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} != ${b}`);
function run(g,seconds){for(let i=0;i<Math.round(seconds*60);i++)g.step(1/60);}

test('hazard setting is a percentage per second, applied every quarter second',()=>{
 const g=practice('faust'),e=g.player;
 Object.assign(e,{x:T.HAZARD.x+1,y:T.HAZARD.y+1,armor:999});
 assert.equal(g.practice.hazardRate,3.3);
 for(const [value,rate] of [[-2,1],[11.56,11.6],[50,50],[100,50]]){
  e.hp=e.maxHp;assert.ok(T.setHazardRate(g,value));assert.equal(g.practice.hazardRate,rate);
  run(g,.25);near(e.hp,e.maxHp*(1-rate/400));
  run(g,.75);near(e.hp,e.maxHp*(1-rate/100));
 }
 assert.equal(T.setHazardRate(g,NaN),false);assert.equal(g.practice.hazardRate,50);
 g.practice.invincible=true;const hp=e.hp;run(g,.5);near(e.hp,hp);
 assert.equal(T.setHazardRate(new Game('faust','top'),50),false);
});

test('automatic healing switch only affects the player and does not block skill healing',()=>{
 const g=practice('faust'),p=g.player;
 assert.ok(g.practice.autoHeal);g.practice.autoHeal=false;
 p.hp=500;run(g,1);near(p.hp,500);
 p.x=15;run(g,1);near(p.hp,500);g.heal(p,p,123,false,{skillHeal:true});near(p.hp,623);
 const ally=T.summon(g,'faust',0,{x:16,y:37});ally.hp=500;run(g,.5);assert.ok(ally.hp>500);
 g.practice.autoHeal=true;run(g,.5);assert.ok(p.hp>623);
});

test('Nosferatu preserves blood during disabled recovery and never catches up on skipped ticks',()=>{
 const g=practice('nosferatu'),p=g.player;
 p.x=15;p.hp=500;p.state.bloodFeast=1000;run(g,.6);
 near(p.hp,510);near(p.state.bloodFeast,990);
 g.practice.autoHeal=false;run(g,2);near(p.hp,510);near(p.state.bloodFeast,990);
 g.practice.autoHeal=true;run(g,.6);near(p.hp,519.9);near(p.state.bloodFeast,980.1);
});

test('golden bough training switch round-trips both forms without spending pulse or losing the build',()=>{
 const g=practice(),p=g.player;
 assert.ok(!T.canSwitchBuffet(g));assert.ok(!T.switchBuffet(g));
 assert.ok(g.buyAugment(p,'goldenBough'));assert.ok(T.setLevel(g,5));assert.ok(T.procedures(g,true));
 p.ppuiHealing=12345;p.hp=p.maxHp*.43;
 const {armor,range,maxHp}=p,ammo=g.ammoCap(p),build={...p.upgrades};
 assert.ok(!Buffet.eligible(g,p));assert.ok(T.canSwitchBuffet(g));assert.ok(T.switchBuffet(g));
 assert.ok(Buffet.active(p));assert.equal(p.name,'뷔페');near(p.hp/p.maxHp,.43);assert.equal(p.ammo,3);
 assert.ok(g.cast(p,'r',{x:14,y:40}));run(g,.1);
 const hpRatio=p.hp/p.maxHp;assert.ok(T.switchBuffet(g));near(p.hp/p.maxHp,hpRatio);
 assert.equal(p.name,'뿌이');assert.equal(visualForm(g,p),'ppui');near(p.maxHp,maxHp);
 assert.equal(p.armor,armor);assert.equal(p.range,range);assert.equal(p.ammo,ammo);
 assert.equal(p.state.ppuiCharges,2);assert.equal(p.ppuiHealing,12345);assert.equal(p.state.buffetR,undefined);
 assert.equal(p.level,5);assert.deepEqual(p.upgrades,build);assert.ok(p.goldenBough);
 assert.ok(T.switchBuffet(g));assert.ok(T.sellAll(g));assert.ok(!p.buffet);assert.ok(!T.canSwitchBuffet(g));
 assert.ok(T.changeChampion(g,'faust'));assert.ok(g.buyAugment(g.player,'goldenBough'));assert.ok(!T.canSwitchBuffet(g));
 const battle=new Game('ppui','top');battle.player.goldenBough=true;assert.ok(!T.switchBuffet(battle));
});

test('rapid form switches stop delayed Buffet hits from a prior transformation',()=>{
 const g=practice(),p=g.player;
 assert.ok(g.buyAugment(p,'goldenBough'));assert.ok(T.switchBuffet(g));
 const enemy=g.champions(1).find(e=>e.trainingDummy.infinite);
 Object.assign(p,{x:enemy.x-2,y:enemy.y});
 for(const [slot,delay] of [['q',.35],['a',.05]]){
  assert.ok(g.cast(p,slot,enemy));run(g,delay);
  const dealt=enemy.trainingDummy.meter.total;assert.ok(dealt>0);
  assert.ok(T.switchBuffet(g));assert.ok(T.switchBuffet(g));
  run(g,1.5);near(enemy.trainingDummy.meter.total,dealt);
 }
});

test('all practice targets use the rabbit frame and menu, package and online versions agree',()=>{
 const g=practice(),dummies=g.champions().filter(e=>e.trainingDummy);
 assert.equal(dummies.length,5);
 for(const d of dummies){assert.equal(d.name,'교육용 오뚜기 토끼');assert.equal(visualForm(g,d),'trainingRabbit');}
 const frame=FRAMES.trainingRabbit,image=readFileSync(new URL('../src/assets/'+ATLAS_FILES[frame.sheet]+'.png',import.meta.url));
 assert.equal(image.readUInt32BE(16),frame.w);assert.equal(image.readUInt32BE(20),frame.h);
 const version=JSON.parse(readFileSync(new URL('../package.json',import.meta.url))).version;
 assert.equal(ONLINE_VERSION,version);
 assert.ok(readFileSync(new URL('../index.html',import.meta.url),'utf8').includes('>v'+version+'</span>'));
});
